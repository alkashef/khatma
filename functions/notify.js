// Decides who is told what. `send` receives [{ uid, fid, data }]; index.js passes the real one, the tests a fake.

const ar = n => Number(n).toLocaleString('ar-EG');
const DAY = 864e5;
const dayNumber = date => Date.parse(date + 'T00:00:00Z') / DAY;
const dateOf = ms => new Date(ms).toISOString().slice(0, 10);
const RESULT_HOUR = 9; // The morning after the end date, once its last day is over.

// The date and hour on the person's own clock.
export function localTime(now, zone) {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-CA', { timeZone: zone, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', hourCycle: 'h23' })
    .formatToParts(now).map(({ type, value }) => [type, value]));
  return { date: `${p.year}-${p.month}-${p.day}`, hour: Number(p.hour) };
}

const doneCount = juz => juz.docs.filter(d => d.data().status === 'done').length;

// Settings of the khatma's members who can be reached.
async function reachable(db, khatma) {
  const members = await khatma.collection('members').get();
  if (members.empty) return [];
  const settings = await db.getAll(...members.docs.map(m => db.doc('settings/' + m.id)));
  return settings.filter(s => s.data()?.fid).map(s => ({ uid: s.id, ...s.data() }));
}

// Someone finished a part: tell the others. The last part brings the result instead.
export async function partRead(db, send, code, n, reader) {
  const ref = db.doc('khatmas/' + code);
  const [khatma, juz] = await Promise.all([ref.get(), ref.collection('juz').get()]);
  if (!khatma.exists) return;
  const { title } = khatma.data();
  const done = doneCount(juz);
  const messages = [];
  for (const s of await reachable(db, ref)) {
    if (s.uid === reader) continue;
    if (done === 30 && s.due) messages.push({ uid: s.uid, fid: s.fid, data: { title: `اكتملت «${title}»`, body: 'قُرئت الأجزاء الثلاثون كلها، تقبّل الله منكم.', tag: 'result-' + code, url: `/#/k/${code}/done` } });
    else if (s.progress) messages.push({ uid: s.uid, fid: s.fid, data: { title: `«${title}»`, body: `قُرئ الجزء ${ar(n)}. اكتمل ${ar(done)} من ٣٠.`, tag: 'progress-' + code, url: '/#/k/' + code } });
  }
  await send(messages);
}

async function reminders(db, now) {
  const messages = [];
  for (const doc of (await db.collection('settings').where('reminder', '==', true).get()).docs) {
    const s = doc.data();
    if (!s.fid) continue;
    try {
      const { date, hour } = localTime(now, s.zone);
      if (hour !== s.hour || (dayNumber(date) - dayNumber(s.from)) % s.every) continue;
      const waiting = {};
      for (const j of (await db.collectionGroup('juz').where('uid', '==', doc.id).get()).docs) {
        if (j.data().status === 'taken') (waiting[j.ref.parent.parent.path] ||= []).push(Number(j.id));
      }
      const lines = [];
      let url = '/';
      for (const [path, parts] of Object.entries(waiting)) {
        const khatma = (await db.doc(path).get()).data();
        if (khatma?.status !== 'open') continue;
        lines.push(`«${khatma.title}»: ${parts.length === 1 ? 'الجزء' : parts.length === 2 ? 'الجزآن' : 'الأجزاء'} ${parts.sort((a, b) => a - b).map(ar).join('، ')}`);
        url = '/#/k/' + path.split('/')[1];
      }
      if (lines.length) messages.push({ uid: doc.id, fid: s.fid, data: { title: 'تذكير بقراءة ما حجزته', body: lines.join('\n'), tag: 'reminder', url: lines.length === 1 ? url : '/' } });
    } catch (e) { console.warn('reminder skipped', doc.id, e.message); } // One bad record must not stop the rest.
  }
  return messages;
}

async function results(db, now) {
  const messages = [];
  // Wide enough for every time zone; the exact moment is checked per person below.
  const ended = await db.collection('khatmas').where('endDate', '>=', dateOf(now - 3 * DAY)).where('endDate', '<=', dateOf(+now)).get();
  for (const k of ended.docs) {
    const { title, endDate, status } = k.data();
    if (status !== 'open') continue;
    const done = doneCount(await k.ref.collection('juz').get());
    if (done === 30) continue; // Already announced when the last part was read.
    for (const s of await reachable(db, k.ref)) {
      try {
        const { date, hour } = localTime(now, s.zone);
        if (!s.due || hour !== RESULT_HOUR || dayNumber(date) !== dayNumber(endDate) + 1) continue;
        messages.push({ uid: s.uid, fid: s.fid, data: { title: `انتهى موعد «${title}»`, body: `لم تكتمل بعد: قُرئ ${ar(done)} من ٣٠.`, tag: 'result-' + k.id, url: '/#/k/' + k.id } });
      } catch (e) { console.warn('result skipped', s.uid, e.message); }
    }
  }
  return messages;
}

// Runs at the start of every hour.
export async function hourly(db, send, now = new Date()) {
  await send([...await reminders(db, now), ...await results(db, now)]);
}
