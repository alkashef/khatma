import { test, before, after } from 'node:test';
import { readFileSync } from 'node:fs';
import { initializeTestEnvironment, assertFails, assertSucceeds } from '@firebase/rules-unit-testing';
import { doc, setDoc, getDoc, getDocs, updateDoc, deleteDoc, collection, serverTimestamp, writeBatch } from 'firebase/firestore';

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
});

test('only the organizer deletes a khatma', async () => {
  await assertFails(deleteDoc(doc(ann, K)));
  const batch = writeBatch(owner);
  for (const p of ['juz/5', 'members/ann', 'members/owner', 'banned/bob']) batch.delete(doc(owner, K + '/' + p));
  batch.delete(doc(owner, K));
  await assertSucceeds(batch.commit());
  await assertFails(getDocs(collection(ann, K + '/juz')));
});
