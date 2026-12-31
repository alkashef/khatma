import { test, before, after } from 'node:test';
import { readFileSync } from 'node:fs';
import { initializeTestEnvironment, assertFails, assertSucceeds } from '@firebase/rules-unit-testing';
import { doc, setDoc, getDoc, getDocs, updateDoc, deleteDoc, collection, serverTimestamp, writeBatch, deleteField } from 'firebase/firestore';

const K = 'khatmas/ABCD2345';
let env, owner, ann, bob, stranger;
before(async () => {
  env = await initializeTestEnvironment({ projectId: 'demo-khatma', firestore: { rules: readFileSync('firestore.rules', 'utf8'), host: 'localhost', port: 8080 } });
  await env.clearFirestore();
  [owner, ann, bob, stranger] = ['owner', 'ann', 'bob', 'stranger'].map(u => env.authenticatedContext(u).firestore());
});
after(() => env.cleanup());

const member = name => ({ name, joinedAt: serverTimestamp() });
const claim = (uid, name) => ({ uid, name, status: 'taken', claimedAt: serverTimestamp() });

test('create and join', async () => {
  const batch = writeBatch(owner);
  batch.set(doc(owner, K), { title: 'ت', dedication: '', endDate: '', owner: 'owner', status: 'open', createdAt: serverTimestamp() });
  batch.set(doc(owner, K + '/members/owner'), member('المنظم'));
  await assertSucceeds(batch.commit());
  await assertSucceeds(getDoc(doc(ann, K)));
  await assertFails(getDocs(collection(ann, 'khatmas')));
  await assertFails(getDocs(collection(ann, K + '/juz')));
  await assertFails(getDoc(doc(env.unauthenticatedContext().firestore(), K)));
  await assertSucceeds(setDoc(doc(ann, K + '/members/ann'), member('آن')));
  await assertSucceeds(setDoc(doc(bob, K + '/members/bob'), member('بوب')));
  await assertFails(setDoc(doc(ann, K + '/members/other'), member('x')));
});

test('one holder per juz', async () => {
  await assertSucceeds(setDoc(doc(ann, K + '/juz/5'), claim('ann', 'آن')));
  await assertFails(setDoc(doc(bob, K + '/juz/5'), claim('bob', 'بوب')));
  await assertFails(updateDoc(doc(bob, K + '/juz/5'), { status: 'done' }));
  await assertFails(deleteDoc(doc(bob, K + '/juz/5')));
  await assertFails(setDoc(doc(bob, K + '/juz/31'), claim('bob', 'بوب')));
  await assertFails(setDoc(doc(bob, K + '/juz/6'), claim('bob', 'آن')));
  await assertFails(setDoc(doc(stranger, K + '/juz/6'), claim('stranger', 'x')));
  await assertFails(updateDoc(doc(ann, K + '/juz/5'), { status: 'done' }));
  // The organizer may mark it read and correct that, but not hand it to someone else.
  await assertSucceeds(updateDoc(doc(owner, K + '/juz/5'), { status: 'done', doneAt: serverTimestamp() }));
  await assertFails(updateDoc(doc(bob, K + '/juz/5'), { status: 'taken', doneAt: deleteField() }));
  await assertSucceeds(updateDoc(doc(owner, K + '/juz/5'), { status: 'taken', doneAt: deleteField() }));
  await assertFails(updateDoc(doc(owner, K + '/juz/5'), { uid: 'owner' }));
  await assertFails(updateDoc(doc(owner, K + '/juz/5'), { status: 'done', doneAt: serverTimestamp(), name: 'x' }));
  await assertFails(updateDoc(doc(ann, K + '/juz/5'), { status: 'done', doneAt: 'x' }));
  await assertFails(updateDoc(doc(ann, K + '/juz/5'), { status: 'taken', doneAt: serverTimestamp() }));
  await assertSucceeds(updateDoc(doc(ann, K + '/juz/5'), { status: 'done', doneAt: serverTimestamp() }));
});

test('phone numbers are private to their owner and the organizer', async () => {
  const phone = (db, id) => doc(db, K + '/phones/' + id);
  await assertSucceeds(setDoc(phone(ann, 'ann'), { phone: '+447700900123' }));
  await assertSucceeds(getDoc(phone(ann, 'ann')));
  await assertSucceeds(getDoc(phone(owner, 'ann')));
  await assertSucceeds(getDocs(collection(owner, K + '/phones')));
  await assertFails(getDoc(phone(bob, 'ann')));
  await assertFails(getDocs(collection(bob, K + '/phones')));
  await assertFails(getDocs(collection(ann, K + '/phones')));
  await assertFails(getDoc(phone(stranger, 'ann')));
  await assertFails(setDoc(phone(bob, 'ann'), { phone: '+447700900999' }));
  await assertFails(deleteDoc(phone(bob, 'ann')));
  await assertFails(setDoc(phone(stranger, 'stranger'), { phone: '+447700900999' }));
  await assertFails(setDoc(phone(ann, 'ann'), { phone: '01012345678' }));
  await assertFails(setDoc(phone(ann, 'ann'), { phone: '+447700900123', note: 'x' }));
  await assertSucceeds(deleteDoc(phone(ann, 'ann')));
  const cat = env.authenticatedContext('cat').firestore();
  const batch = writeBatch(cat);
  batch.set(doc(cat, K + '/members/cat'), member('قط'));
  batch.set(phone(cat, 'cat'), { phone: '+447700900456' });
  await assertSucceeds(batch.commit());
  await assertSucceeds(deleteDoc(phone(owner, 'cat')));
});

test('organizer powers', async () => {
  await assertSucceeds(setDoc(doc(bob, K + '/juz/7'), claim('bob', 'بوب')));
  await assertFails(updateDoc(doc(ann, K), { status: 'closed' }));
  await assertFails(updateDoc(doc(owner, K), { owner: 'ann' }));
  await assertSucceeds(deleteDoc(doc(owner, K + '/juz/7')));
  await assertFails(deleteDoc(doc(ann, K + '/members/bob')));
  await assertSucceeds(setDoc(doc(owner, K + '/banned/bob'), { at: serverTimestamp() }));
  await assertSucceeds(deleteDoc(doc(owner, K + '/members/bob')));
  await assertFails(setDoc(doc(bob, K + '/members/bob'), member('بوب')));
  await assertFails(getDocs(collection(bob, K + '/juz')));
  await assertSucceeds(updateDoc(doc(owner, K), { status: 'closed' }));
  await assertFails(setDoc(doc(ann, K + '/juz/8'), claim('ann', 'آن')));
  await assertFails(updateDoc(doc(ann, K + '/juz/5'), { status: 'taken' }));
  await assertFails(updateDoc(doc(owner, K + '/juz/5'), { status: 'taken', doneAt: deleteField() }));
});

test('only the organizer deletes a khatma', async () => {
  await assertFails(deleteDoc(doc(ann, K)));
  const batch = writeBatch(owner);
  for (const p of ['juz/5', 'members/ann', 'members/owner', 'banned/bob']) batch.delete(doc(owner, K + '/' + p));
  batch.delete(doc(owner, K));
  await assertSucceeds(batch.commit());
  await assertFails(getDocs(collection(ann, K + '/juz')));
});

test('only a listed app owner can see every khatma, and only to look', async () => {
  const L = 'khatmas/EFGH2345';
  const batch = writeBatch(owner);
  batch.set(doc(owner, L), { title: 'ت', dedication: '', endDate: '', owner: 'owner', status: 'open', createdAt: serverTimestamp() });
  batch.set(doc(owner, L + '/members/owner'), member('المنظم'));
  await assertSucceeds(batch.commit());
  await env.withSecurityRulesDisabled(ctx => setDoc(doc(ctx.firestore(), 'admins/boss'), { name: 'me' }));
  const boss = env.authenticatedContext('boss').firestore();
  await assertSucceeds(getDocs(collection(boss, 'khatmas')));
  await assertSucceeds(getDocs(collection(boss, L + '/juz')));
  await assertSucceeds(getDocs(collection(boss, L + '/members')));
  await assertFails(getDocs(collection(boss, L + '/phones')));
  await assertFails(updateDoc(doc(boss, L), { status: 'closed' }));
  await assertFails(deleteDoc(doc(boss, L)));
  await assertFails(setDoc(doc(boss, L + '/juz/9'), claim('boss', 'x')));
  await assertFails(deleteDoc(doc(boss, L + '/members/owner')));
  await assertFails(getDocs(collection(ann, 'khatmas')));
  await assertSucceeds(getDoc(doc(boss, 'admins/boss')));
  await assertFails(getDoc(doc(ann, 'admins/boss')));
  await assertFails(getDocs(collection(boss, 'admins')));
  await assertFails(setDoc(doc(ann, 'admins/ann'), { name: 'x' }));
});

test('anyone sends feedback; only the app owner reads it', async () => {
  const note = { kind: 'bug', text: 'x', name: '', version: '1.2.0', uid: 'ann', agent: 'a', at: serverTimestamp() };
  const at = (db, id) => doc(db, 'feedback/' + id);
  await assertSucceeds(setDoc(at(ann, '1'), note));
  await assertFails(setDoc(at(ann, '1'), note));
  await assertFails(setDoc(at(bob, '2'), note));
  for (const bad of [{ text: '' }, { text: 'x'.repeat(1001) }, { kind: 'other' }, { extra: 1 }, { name: 'x'.repeat(31) }]) await assertFails(setDoc(at(ann, '3'), { ...note, ...bad }));
  await assertFails(setDoc(at(env.unauthenticatedContext().firestore(), '4'), note));
  await assertFails(getDoc(at(ann, '1')));
  await assertFails(getDocs(collection(ann, 'feedback')));
  await assertFails(deleteDoc(at(ann, '1')));
  await env.withSecurityRulesDisabled(ctx => setDoc(doc(ctx.firestore(), 'admins/boss'), { name: 'me' }));
  const boss = env.authenticatedContext('boss').firestore();
  await assertSucceeds(getDocs(collection(boss, 'feedback')));
  await assertFails(updateDoc(at(boss, '1'), { text: 'y' }));
  await assertSucceeds(deleteDoc(at(boss, '1')));
});

test('notification choices are private and well formed', async () => {
  const at = (db, id) => doc(db, 'settings/' + id);
  const mine = { progress: true, reminder: false, due: false, every: 1, hour: 20, from: '2027-03-01', zone: 'Africa/Cairo', fid: 'x' };
  await assertSucceeds(getDoc(at(ann, 'ann')));
  await assertSucceeds(setDoc(at(ann, 'ann'), mine));
  await assertFails(getDoc(at(bob, 'ann')));
  await assertFails(getDocs(collection(ann, 'settings')));
  await assertFails(setDoc(at(bob, 'ann'), mine));
  await assertFails(setDoc(at(env.unauthenticatedContext().firestore(), 'ann'), mine));
  for (const bad of [{ every: 5 }, { hour: 24 }, { hour: '8' }, { progress: 'yes' }, { from: 'x' }, { extra: 1 }]) await assertFails(setDoc(at(ann, 'ann'), { ...mine, ...bad }));
  const { fid, ...off } = mine;
  await assertSucceeds(setDoc(at(ann, 'ann'), off));
  await assertSucceeds(deleteDoc(at(ann, 'ann')));
});
