import { initializeApp } from 'firebase/app';
import { getAuth, signInAnonymously, connectAuthEmulator } from 'firebase/auth';
import { getMessaging, register, onRegistered } from 'firebase/messaging';
import {
  initializeFirestore, persistentLocalCache, connectFirestoreEmulator, doc, collection, getDoc, getDocs, getDocsFromServer,
  setDoc, updateDoc, deleteDoc, onSnapshot, runTransaction, writeBatch, serverTimestamp, deleteField
} from 'firebase/firestore';

const local = location.hostname === 'localhost';
const config = local ? { apiKey: 'demo', projectId: 'demo-khatma', authDomain: 'localhost', appId: 'demo' } : window.FIREBASE_CONFIG;
const app = initializeApp(config);
const auth = getAuth(app);
const db = initializeFirestore(app, local ? {} : { localCache: persistentLocalCache() });
if (local) {
  connectAuthEmulator(auth, 'http://localhost:9099', { disableWarnings: true });
  connectFirestoreEmulator(db, 'localhost', 8080);
}

export let uid = null;
export async function signIn() {
  await auth.authStateReady();
  if (!auth.currentUser) await signInAnonymously(auth);
  uid = auth.currentUser.uid;
}

// Notifications. One record per person covers all their khatmas; no record means everything is off.
export const canNotify = local || !!window.PUSH_KEY;
export const mySettings = async () => { const s = await getDoc(doc(db, 'settings', uid)); return s.exists() ? s.data() : null; };
export const saveSettings = values => setDoc(doc(db, 'settings', uid), values);
// This device's address for messages. The browser must already have allowed notifications.
let address;
export const pushAddress = () => address ??= (local ? Promise.resolve('local') : new Promise((resolve, reject) => {
  const messaging = getMessaging(app);
  onRegistered(messaging, resolve);
  setTimeout(() => reject(new Error('push registration timed out')), 20000);
  navigator.serviceWorker.ready.then(serviceWorkerRegistration => register(messaging, { vapidKey: window.PUSH_KEY, serviceWorkerRegistration })).catch(reject);
})).catch(e => { address = undefined; throw e; });

const kRef = c => doc(db, 'khatmas', c);
const sub = (c, ...p) => doc(db, 'khatmas', c, ...p);
const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const newCode = () => Array.from(crypto.getRandomValues(new Uint32Array(8)), n => ALPHABET[n % ALPHABET.length]).join('');

export async function createKhatma({ title, dedication, endDate, name }) {
  const code = newCode();
  const batch = writeBatch(db);
  batch.set(kRef(code), { title, dedication, endDate, owner: uid, status: 'open', createdAt: serverTimestamp() });
  batch.set(sub(code, 'members', uid), { name, joinedAt: serverTimestamp() });
  await batch.commit();
  return code;
}
// The app owner is a device listed by hand in the Firebase console (collection `admins`). Asked once per visit.
let adminCheck;
export const amAdmin = () => adminCheck ??= getDoc(doc(db, 'admins', uid)).then(s => s.exists(), () => { adminCheck = undefined; return false; });
export const allKhatmas = async () => (await getDocsFromServer(collection(db, 'khatmas'))).docs.map(d => ({ code: d.id, ...d.data({ serverTimestamps: 'estimate' }) }));
// Suggestions and bug reports. Anyone sends; the rules let only the app owner read.
export const sendFeedback = entry => setDoc(doc(collection(db, 'feedback')), { ...entry, uid, agent: navigator.userAgent.slice(0, 300), at: serverTimestamp() });
export const allFeedback = async () => (await getDocsFromServer(collection(db, 'feedback'))).docs.map(d => ({ id: d.id, ...d.data({ serverTimestamps: 'estimate' }) }));
export const deleteFeedback = id => deleteDoc(doc(db, 'feedback', id));
export const getKhatma = async c => { const s = await getDoc(kRef(c)); return s.exists() ? s.data() : null; };
export const myName = async c => { const s = await getDoc(sub(c, 'members', uid)); return s.exists() ? s.data().name : null; };
export function join(c, name, phone) {
  const batch = writeBatch(db);
  batch.set(sub(c, 'members', uid), { name, joinedAt: serverTimestamp() });
  if (phone) batch.set(sub(c, 'phones', uid), { phone });
  return batch.commit();
}
// Phone numbers live apart from members: the rules show them to their owner and the organizer only.
export const myPhone = async c => { const s = await getDoc(sub(c, 'phones', uid)); return s.exists() ? s.data().phone : ''; };
export const setPhone = (c, phone) => phone ? setDoc(sub(c, 'phones', uid), { phone }) : deleteDoc(sub(c, 'phones', uid));
export const juzOf = async c => toMap(await getDocs(collection(db, 'khatmas', c, 'juz')));
export const membersOf = async c => toMap(await getDocs(collection(db, 'khatmas', c, 'members')));
// Firestore does not cascade, so every record goes with the khatma, all or nothing.
// The lists come from the server: a partial offline copy would leave phone numbers behind.
export async function deleteKhatma(c) {
  const batch = writeBatch(db);
  for (const name of ['juz', 'members', 'phones', 'banned']) (await getDocsFromServer(collection(db, 'khatmas', c, name))).forEach(d => batch.delete(d.ref));
  batch.delete(kRef(c));
  await batch.commit();
}
const toMap = s => Object.fromEntries(s.docs.map(d => [d.id, d.data({ serverTimestamps: 'estimate' })]));

export function watch(c, onData, onError) {
  const state = {};
  const emit = (key, value) => { state[key] = value; if ('khatma' in state && state.juz && state.members) onData(state); };
  let phones = null;
  const stops = [
    onSnapshot(kRef(c), s => {
      if (!phones && s.data()?.owner === uid) phones = onSnapshot(collection(db, 'khatmas', c, 'phones'), p => emit('phones', toMap(p)), onError);
      // null means deleted; an empty offline cache is not proof of that.
      emit('khatma', s.exists() ? s.data() : s.metadata.fromCache ? undefined : null);
    }, onError),
    onSnapshot(collection(db, 'khatmas', c, 'juz'), s => emit('juz', toMap(s)), onError),
    onSnapshot(collection(db, 'khatmas', c, 'members'), s => emit('members', toMap(s)), onError)
  ];
  return () => { stops.forEach(stop => stop()); phones?.(); };
}

export const claim = (c, n, name) => runTransaction(db, async t => {
  const ref = sub(c, 'juz', String(n));
  if ((await t.get(ref)).exists()) throw Object.assign(new Error('taken'), { code: 'taken' });
  t.set(ref, { uid, name, status: 'taken', claimedAt: serverTimestamp() });
});
export const finish = (c, n) => updateDoc(sub(c, 'juz', String(n)), { status: 'done', doneAt: serverTimestamp() });
export const undo = (c, n) => updateDoc(sub(c, 'juz', String(n)), { status: 'taken', doneAt: deleteField() });
export const release = (c, n) => deleteDoc(sub(c, 'juz', String(n)));
export const closeKhatma = c => updateDoc(kRef(c), { status: 'closed' });
export async function removeMember(c, memberId, juz) {
  const batch = writeBatch(db);
  batch.set(sub(c, 'banned', memberId), { at: serverTimestamp() });
  batch.delete(sub(c, 'members', memberId));
  batch.delete(sub(c, 'phones', memberId));
  for (const [n, j] of Object.entries(juz)) if (j.uid === memberId && j.status !== 'done') batch.delete(sub(c, 'juz', n));
  await batch.commit();
}
