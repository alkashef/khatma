import { initializeApp } from 'firebase-admin/app';
import { getFirestore, FieldValue } from 'firebase-admin/firestore';
import { getMessaging } from 'firebase-admin/messaging';
import { setGlobalOptions } from 'firebase-functions';
import { onDocumentUpdated } from 'firebase-functions/firestore';
import { onSchedule } from 'firebase-functions/scheduler';
import { partRead, hourly } from './notify.js';

initializeApp();
const db = getFirestore();
setGlobalOptions({ maxInstances: 2 }); // Limits the cost if something runs away.

async function send(messages) {
  for (let i = 0; i < messages.length; i += 500) {
    const batch = messages.slice(i, i + 500);
    const { responses } = await getMessaging().sendEach(batch.map(({ fid, data }) => ({ fid, data, webpush: { headers: { TTL: '86400', Urgency: 'normal' } } })));
    await Promise.all(responses.map((r, n) => {
      if (r.success) return;
      console.warn('not delivered', r.error.code);
      // The app was removed or notifications were blocked there: stop trying until it registers again.
      if (r.error.code === 'messaging/installation-id-not-registered') return db.doc('settings/' + batch[n].uid).update({ fid: FieldValue.delete() });
    }));
  }
}

export const partread = onDocumentUpdated('khatmas/{code}/juz/{n}', e => {
  const before = e.data.before.data(), after = e.data.after.data();
  if (before.status !== 'done' && after.status === 'done') return partRead(db, send, e.params.code, e.params.n, after.uid);
});
export const everyhour = onSchedule('0 * * * *', () => hourly(db, send));
