// Who is told what, and when. Uses the Firestore emulator; nothing is sent.
import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { localTime, partRead, hourly } from '../functions/notify.js';

const require = createRequire(new URL('../functions/index.js', import.meta.url));
const { initializeApp } = require('firebase-admin/app');
const { getFirestore } = require('firebase-admin/firestore');
process.env.FIRESTORE_EMULATOR_HOST ||= 'localhost:8080';
const db = getFirestore(initializeApp({ projectId: 'demo-notify' }));

const K = 'khatmas/ABCD2345';
let sent;
const send = async list => { sent.push(...list); };
const choose = (uid, values) => db.doc('settings/' + uid).set({ progress: false, reminder: false, due: false, every: 1, hour: 20, from: '2027-03-01', zone: 'Africa/Cairo', fid: 'f-' + uid, ...values });
const part = (n, uid, status) => db.doc(`${K}/juz/${n}`).set({ uid, status });
const to = () => sent.map(m => m.uid).sort();

beforeEach(async () => {
  sent = [];
  await Promise.all(['settings', 'khatmas'].map(c => db.recursiveDelete(db.collection(c))));
  await db.doc(K).set({ title: 'العائلة', endDate: '2027-03-09', status: 'open' });
  await Promise.all(['ann', 'bob', 'cat'].map(u => db.doc(`${K}/members/${u}`).set({ name: u })));
});

test('nothing is sent to anyone who has not asked', async () => {
  await choose('ann', {});
  await part(1, 'bob', 'done'); await part(2, 'ann', 'taken');
  await partRead(db, send, 'ABCD2345', '1', 'bob');
  await hourly(db, send, new Date('2027-03-10T07:00:00Z'));
  await hourly(db, send, new Date('2027-03-10T18:00:00Z'));
  assert.deepEqual(sent, []);
});

test('progress goes to members who chose it, not to the reader or an unreachable device', async () => {
  await choose('ann', { progress: true }); await choose('bob', { progress: true });
  await choose('cat', { progress: true }); await db.doc('settings/cat').update({ fid: '' });
  await choose('stranger', { progress: true });
  await part(7, 'bob', 'done'); await part(8, 'ann', 'taken');
  await partRead(db, send, 'ABCD2345', '7', 'bob');
  assert.deepEqual(to(), ['ann']);
  assert.equal(sent[0].data.body, 'قُرئ الجزء ٧. اكتمل ١ من ٣٠.');
});

test('the last part brings the result once to each person', async () => {
  await choose('ann', { progress: true, due: true }); await choose('cat', { progress: true });
  await Promise.all(Array.from({ length: 30 }, (_, i) => part(i + 1, 'bob', 'done')));
  await partRead(db, send, 'ABCD2345', '30', 'bob');
  assert.deepEqual(to(), ['ann', 'cat']);
  assert.match(sent.find(m => m.uid === 'ann').data.title, /اكتملت/);
  sent = [];
  await hourly(db, send, new Date('2027-03-10T07:00:00Z'));
  assert.deepEqual(sent, []);
});

test('reminders follow the chosen hour, interval and time zone, and list unread parts only', async () => {
  await choose('ann', { reminder: true, every: 2 });
  await part(12, 'ann', 'taken'); await part(5, 'ann', 'taken'); await part(6, 'ann', 'done'); await part(9, 'bob', 'taken');
  const at = async time => { sent = []; await hourly(db, send, new Date(time)); return sent.length; };
  assert.equal(await at('2027-03-01T17:00:00Z'), 0); // 19:00 in Cairo
  assert.equal(await at('2027-03-01T18:00:00Z'), 1); // 20:00
  assert.equal(sent[0].data.body, '«العائلة»: الجزآن ٥، ١٢');
  assert.equal(await at('2027-03-02T18:00:00Z'), 0); // Every second day
  assert.equal(await at('2027-03-03T18:00:00Z'), 1);
  await db.doc(K).update({ status: 'closed' });
  assert.equal(await at('2027-03-03T18:00:00Z'), 0);
});

test('one bad record does not stop the others', async () => {
  await choose('bob', { reminder: true, zone: 'Nowhere/None' }); await choose('ann', { reminder: true });
  await part(1, 'ann', 'taken'); await part(2, 'bob', 'taken');
  await hourly(db, send, new Date('2027-03-01T18:00:00Z'));
  assert.deepEqual(to(), ['ann']);
});

test('an unfinished khatma reports its result the morning after its end date', async () => {
  await choose('ann', { due: true }); await choose('bob', { due: true, zone: 'America/New_York' });
  await part(1, 'bob', 'done');
  const at = async time => { sent = []; await hourly(db, send, new Date(time)); return to(); };
  assert.deepEqual(await at('2027-03-09T07:00:00Z'), []); // Its last day
  assert.deepEqual(await at('2027-03-10T07:00:00Z'), ['ann']); // 9:00 in Cairo
  assert.equal(sent[0].data.body, 'لم تكتمل بعد: قُرئ ١ من ٣٠.');
  assert.deepEqual(await at('2027-03-10T14:00:00Z'), ['bob']); // 9:00 in New York
  assert.deepEqual(await at('2027-03-11T07:00:00Z'), []);
});

test('midnight is hour 0 of the new day', () => assert.deepEqual(localTime(new Date('2027-03-01T22:00:00Z'), 'Africa/Cairo'), { date: '2027-03-02', hour: 0 }));
