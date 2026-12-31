import * as data from './data.js';
import { version } from '../package.json';

const SOURCE = 'https://github.com/alkashef/khatma';

const root = document.getElementById('app');
const DUA = 'اللَّهُمَّ اغْفِرْ لِحَيِّنَا وَمَيِّتِنَا، وَصَغِيرِنَا وَكَبِيرِنَا، وَذَكَرِنَا وَأُنْثَانَا، وَشَاهِدِنَا وَغَائِبِنَا، اللَّهُمَّ مَنْ أَحْيَيْتَهُ مِنَّا فَأَحْيِهِ عَلَى الْإِيمَانِ، وَمَنْ تَوَفَّيْتَهُ مِنَّا فَتَوَفَّهُ عَلَى الْإِسْلَامِ';
const ar = n => Number(n).toLocaleString('ar-EG');
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const cleanCode = s => String(s || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8);
const showCode = c => c.slice(0, 4) + '-' + c.slice(4);
const link = c => `${location.origin}/#/join/${c}`;
const appLink = (cls = '') => `<a class="${cls}" href="${location.origin}/" target="_blank" rel="noopener" dir="ltr">${location.host}</a>`;
const whatsapp = (text, phone = '') => window.open(`https://wa.me/${phone.slice(1)}?text=` + encodeURIComponent(text), '_blank', 'noopener');
// Optional. Accepts Arabic digits and spacing; the country code is required so WhatsApp can open the chat.
// Returns '' when left empty and null when it is not a usable number.
const cleanPhone = s => {
  const t = String(s || '').replace(/[٠-٩۰-۹]/g, d => d.charCodeAt(0) & 15).replace(/[\s().\-\u200e\u200f\u202a-\u202e]/g, '').replace(/^00/, '+');
  // Drop the local leading zero (+20 010… → +20 10…) where it is never dialled from abroad.
  const n = t.replace(/^\+(2[07]|3[1-3]|4[13469]|6[0-2]|9[0-28]|21[238]|249|353|96[1-467]|97[0-2])0/, '+$1');
  return !n ? '' : /^\+[1-9]\d{7,14}$/.test(n) ? n : null;
};
const BAD_PHONE = 'اكتب الرقم مع رمز الدولة، مثل ‎+20';
const phoneField = (label, value = '') => field('phone', label, `type="tel" inputmode="tel" autocomplete="tel" dir="ltr" maxlength="22" placeholder="+20 1XX XXX XXXX" value="${esc(value)}"`, 'لا يراه إلا منظِّم الختمة للتذكير. اكتبه مع رمز الدولة.');
const since = t => { const d = t?.toMillis ? Math.floor((Date.now() - t.toMillis()) / 864e5) : 0; return d < 1 ? 'منذ اليوم' : d === 1 ? 'منذ يوم' : d === 2 ? 'منذ يومين' : d <= 10 ? `منذ ${ar(d)} أيام` : `منذ ${ar(d)} يومًا`; };
const dateText = d => d ? new Intl.DateTimeFormat('ar-EG', { day: 'numeric', month: 'long' }).format(new Date(d + 'T12:00:00')) : '';
const dedicated = k => k.dedication ? 'إهداء إلى ' + k.dedication : '';
const dates = k => [k.endDate && 'تنتهي ' + dateText(k.endDate), k.status === 'closed' && 'مغلقة'].filter(Boolean).join(' · ');
const subtitle = k => [dedicated(k), dates(k)].filter(Boolean).join(' · ');

const mine = {
  all: () => { try { return JSON.parse(localStorage.getItem('khatmas')) || []; } catch { return []; } },
  add: c => localStorage.setItem('khatmas', JSON.stringify([c, ...mine.all().filter(x => x !== c)])),
  remove: c => localStorage.setItem('khatmas', JSON.stringify(mine.all().filter(x => x !== c)))
};

const star = (size, color = '#E7C16A') => `<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 40 40"><g fill="none" stroke="${color}" stroke-width="1.6"><rect x="8" y="8" width="24" height="24"/><rect x="8" y="8" width="24" height="24" transform="rotate(45 20 20)"/><circle cx="20" cy="20" r="6"/></g></svg>`;
// The star is the way home from every screen.
const homeStar = (size, cls = 'home', href = '#/') => `<a class="${cls}" href="${href}" aria-label="الصفحة الرئيسية">${star(size)}</a>`;
const header = (title, sub, back) => `<header><a class="back" href="${back}" aria-label="رجوع">›</a><div class="grow"><h1>${esc(title)}</h1>${sub ? `<p>${esc(sub)}</p>` : ''}</div>${homeStar(40)}</header>`;
const field = (id, label, attrs, note = '') => `<div class="field"><label for="${id}">${label}</label><input id="${id}" name="${id}" ${attrs}>${note && `<small>${note}</small>`}</div>`;

let toastTimer;
function toast(message) {
  const el = document.getElementById('toast');
  el.textContent = message;
  el.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => (el.hidden = true), 3500);
}
function explain(error) {
  console.warn(error);
  if (!navigator.onLine || error.code === 'unavailable') return 'لا يوجد اتصال بالإنترنت';
  if (error.code === 'taken') return 'سبقك غيرك إلى هذا الجزء';
  if (error.code === 'permission-denied') return 'هذا الإجراء غير مسموح';
  return 'تعذّر تنفيذ الطلب، حاول مرة أخرى';
}
async function act(work) {
  if (!navigator.onLine) return toast('لا يوجد اتصال بالإنترنت'), false;
  try { await work(); return true; } catch (e) { toast(explain(e)); return false; }
}

// Each render replaces the screen; handlers are attached by data-act.
function screen(html, actions = {}) {
  root.innerHTML = html;
  root.querySelectorAll('[data-act]').forEach(el => {
    const run = () => actions[el.dataset.act](el.dataset.arg, el);
    if (el.tagName === 'FORM') el.onsubmit = async e => {
      e.preventDefault();
      const button = el.querySelector('button[type=submit]');
      button.disabled = true;
      await actions[el.dataset.act](Object.fromEntries([...new FormData(el)].map(([k, v]) => [k, v.trim()])));
      button.disabled = false;
    };
    else el.onclick = run;
  });
}

let generation = 0;
let stop = () => {};

const ring = done => `<svg aria-hidden="true" width="64" height="64" viewBox="0 0 64 64"><circle cx="32" cy="32" r="27" fill="none" stroke="#35405F" stroke-width="6"/><circle cx="32" cy="32" r="27" fill="none" stroke="#E7C16A" stroke-width="6" pathLength="30" stroke-dasharray="${done} 30" transform="rotate(-90 32 32)"/></svg>`;

async function home(alive) {
  const codes = mine.all();
  const titles = {};
  const remove = async c => {
    if (!confirm(`حذف «${titles[c]}» نهائيًا لجميع المشاركين؟ لا يمكن التراجع.`)) return;
    if (await act(() => data.deleteKhatma(c))) { mine.remove(c); toast('حُذفت الختمة'); route(); }
  };
  let admin = false;
  const draw = cards => screen(`<div class="hero"><a class="about" href="#/about" aria-label="عن التطبيق"><span>i</span></a>${data.canNotify ? '<a class="about bell" href="#/settings" aria-label="الإشعارات"><span><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15z"/><path d="M10 21h4"/></svg></span></a>' : ''}${star(96)}<h1>ختمة</h1><p>${appLink()}</p></div>
    <div class="body">${admin ? '<a class="btn small" href="#/all">كل الختمات</a>' : ''}${cards}</div>
    <footer><a class="btn primary" href="#/create">إنشاء ختمة جديدة</a><a class="btn" href="#/join">الانضمام برمز</a></footer>`, { del: remove });
  draw(codes.length ? '<p class="muted center">جارٍ التحميل…</p>' : '<p class="muted center">لا ختمات بعد</p>');
  const loaded = Promise.all(codes.map(async c => {
    try {
      const k = await data.getKhatma(c);
      if (!k) return mine.remove(c), '';
      const [all, people] = await Promise.all([data.juzOf(c), data.membersOf(c)]);
      titles[c] = k.title;
      const juz = Object.values(all);
      const done = juz.filter(j => j.status === 'done').length;
      const my = Object.entries(all).filter(([, j]) => j.uid === data.uid).map(([n]) => ar(n));
      return `<div class="card row"><a class="row grow" href="#/k/${c}">${ring(done)}<div class="grow"><b class="title">${esc(k.title)}</b><small>اكتمل ${ar(done)} من ٣٠</small>${my.length ? `<small>أجزاؤك: ${my.length > 3 ? ar(my.length) : my.join('، ')}</small>` : ''}<small>المشاركون: ${ar(Object.keys(people).length)}</small></div></a>${k.owner === data.uid ? `<button class="btn small del" data-act="del" data-arg="${c}" aria-label="حذف «${esc(k.title)}»">حذف</button>` : ''}</div>`;
    } catch (e) {
      if (e.code === 'permission-denied') mine.remove(c);
      return '';
    }
  }));
  const [isAdmin, cards] = await Promise.all([data.amAdmin(), loaded]);
  admin = isAdmin;
  if (!codes.length && !admin) return;
  // Deleted khatmas drop off the list above, so an empty result is not always a failure.
  if (alive()) draw(cards.join('') || `<p class="muted center">${mine.all().length ? 'تعذّر تحميل الختمات' : 'لا ختمات بعد'}</p>`);
}

// Every khatma in the database, for the app owner only. Opening #/all on a new phone shows the ID to approve.
async function allPage(alive) {
  const page = (note, body, footer = '', actions) => screen(header('كل الختمات', note, '#/') + `<div class="body">${body}</div>${footer}`, actions);
  page('', '<p class="muted center">جارٍ التحميل…</p>');
  const admin = await data.amAdmin();
  if (!alive()) return;
  if (!admin) {
    page('لمشرف التطبيق فقط', `<p>لعرض كل الختمات، أضِف معرّف هذا الجهاز في لوحة Firebase ضمن المجموعة <bdi>admins</bdi>، ثم أعد فتح التطبيق.</p><div class="code"><small>معرّف هذا الجهاز</small><b class="id" dir="ltr">${data.uid}</b></div>`,
      '<footer><button class="btn primary" data-act="copy">نسخ المعرّف</button></footer>',
      { copy: () => navigator.clipboard.writeText(data.uid).then(() => toast('نُسخ المعرّف'), () => toast(data.uid)) });
    return;
  }
  let cards = null;
  await act(async () => {
    const list = await data.allKhatmas();
    list.sort((a, b) => (b.createdAt?.toMillis() || 0) - (a.createdAt?.toMillis() || 0));
    cards = await Promise.all(list.map(async k => {
      const [all, people] = await Promise.all([data.juzOf(k.code), data.membersOf(k.code)]);
      const done = Object.values(all).filter(j => j.status === 'done').length;
      return `<div class="card row"><a class="row grow" href="#/k/${k.code}">${ring(done)}<div class="grow"><b class="title">${esc(k.title)}</b>${subtitle(k) ? `<small>${esc(subtitle(k))}</small>` : ''}<small>اكتمل ${ar(done)} من ٣٠ · المشاركون: ${ar(Object.keys(people).length)}${people[data.uid] ? ' · أنت مشارك' : ''}</small></div></a></div>`;
    }));
  });
  if (!alive()) return;
  if (!cards) return page('', '<p class="muted center">تعذّر تحميل الختمات</p>');
  page(`العدد: ${ar(cards.length)}`, '<a class="btn small" href="#/inbox">الملاحظات الواردة</a>' + (cards.join('') || '<p class="muted center">لا ختمات بعد</p>'));
}

function about() {
  const app = location.origin + '/';
  const built = new Intl.DateTimeFormat('ar-EG', { day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(BUILT + 'T12:00:00'));
  screen(header('عن التطبيق', '', '#/') + `<div class="body center">${star(96)}<p>ختمة: نختم القرآن مع الأهل والأصدقاء.</p>
    <div class="code wide"><small>لمن يريد أن يبدأ ختمة</small>${appLink('url')}</div>
    <div class="actions stack wide"><a class="btn" href="#/feedback">اقتراح أو إبلاغ عن خلل</a><a class="btn" href="${SOURCE}" target="_blank" rel="noopener">الشيفرة المصدرية على GitHub</a></div>
    <small class="muted">الإصدار <bdi dir="ltr">${version}</bdi> · ${built}</small></div>
    <footer><button class="btn whatsapp" data-act="send">إرسال عبر واتساب</button><button class="btn" data-act="copy">نسخ رابط التطبيق</button></footer>`, {
    send: () => whatsapp(`ختمة: نختم القرآن معًا. ابدأ ختمتك من هنا:\n${app}`),
    copy: () => navigator.clipboard.writeText(app).then(() => toast('نُسخ الرابط'), () => toast(app))
  });
}

// One page for the person's notifications, across all their khatmas. Each change saves at once.
const today = () => new Date().toLocaleDateString('en-CA');
const pushSupported = () => 'Notification' in window && 'PushManager' in window && 'serviceWorker' in navigator;
async function settings(alive) {
  const page = body => screen(header('الإشعارات', 'كلها اختيارية', '#/') + `<div class="body">${body}</div>`);
  page('<p class="muted center">جارٍ التحميل…</p>');
  if (!data.canNotify) return void location.replace('#/');
  let saved = { progress: false, reminder: false, due: false, every: 1, hour: 20 };
  const loaded = await act(async () => { saved = { ...saved, ...await data.mySettings() }; });
  if (!alive()) return;
  if (!loaded) return page('<p class="muted center">تعذّر تحميل الإعدادات</p>');
  const supported = pushSupported();
  const toggle = (key, title, note) => `<label class="card row switch"><span class="grow"><b>${title}</b><small>${note}</small></span><input type="checkbox" role="switch" name="${key}" ${saved[key] ? 'checked' : ''} ${supported ? '' : 'disabled'}></label>`;
  const pick = (key, label, options) => `<label class="field grow">${label}<select name="${key}">${options.map(([value, text]) => `<option value="${value}" ${value === saved[key] ? 'selected' : ''}>${text}</option>`).join('')}</select></label>`;
  const hourText = h => new Intl.DateTimeFormat('ar-EG', { hour: 'numeric', hour12: true, dayPeriod: 'short' }).format(new Date(2020, 0, 1, h));
  page(`${toggle('progress', 'تقدّم الختمة', 'عندما يُتمّ مشارك آخر قراءة جزء')}
    ${toggle('reminder', 'تذكير بأجزائي', 'ما حجزته ولم تُتمّ قراءته')}
    <div class="row when" ${saved.reminder ? '' : 'hidden'}>${pick('every', 'التكرار', [[1, 'كل يوم'], [2, 'كل يومين'], [3, 'كل ٣ أيام'], [7, 'كل أسبوع']])}${pick('hour', 'الساعة', Array.from({ length: 24 }, (_, h) => [h, hourText(h)]))}</div>
    ${toggle('due', 'موعد الختمة ونتيجتها', 'عند اكتمالها، أو صباح اليوم التالي لموعدها إن لم تكتمل')}
    <p class="muted" id="push-note">${!supported ? 'هذا المتصفح لا يدعم الإشعارات. على iPhone: أضِف التطبيق إلى الشاشة الرئيسية، ثم افتحه من هناك.' : 'تشمل كل ختماتك، وتصل إلى هذا الجهاز وحده.'}</p>`);
  const inputs = root.querySelectorAll('.body input, .body select');
  const store = async (key, value) => {
    const next = { ...saved, [key]: value };
    // A new schedule counts its days from today.
    if (!saved.from || key === 'reminder' || key === 'every') next.from = today();
    next.zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
    const any = next.progress || next.reminder || next.due;
    delete next.fid;
    if (any) {
      if (await Notification.requestPermission() !== 'granted') return toast('الإشعارات محظورة. اسمح بها من إعدادات المتصفح لهذا الموقع.'), false;
      next.fid = await data.pushAddress();
    }
    await data.saveSettings(next);
    saved = next;
    localStorage.setItem('notify', any ? '1' : '');
    return true;
  };
  inputs.forEach(el => el.onchange = async () => {
    const isSwitch = el.type === 'checkbox', before = saved[el.name];
    inputs.forEach(i => { i.disabled = true; });
    let ok = false;
    await act(async () => { ok = await store(el.name, isSwitch ? el.checked : Number(el.value)); });
    inputs.forEach(i => { i.disabled = false; });
    if (ok) toast('حُفظ');
    else if (isSwitch) el.checked = before; else el.value = before;
    root.querySelector('.when')?.toggleAttribute('hidden', !saved.reminder);
  });
}
// The device's address can change over time, so it is checked at each start while notifications are on.
async function refreshPush() {
  if (!data.canNotify || !localStorage.getItem('notify') || !pushSupported() || Notification.permission !== 'granted') return;
  const [saved, fid] = await Promise.all([data.mySettings(), data.pushAddress()]);
  if (saved && saved.fid !== fid) await data.saveSettings({ ...saved, fid });
}

function feedback() {
  const choice = (value, label, checked = '') => `<label><input type="radio" name="kind" value="${value}" ${checked}><span>${label}</span></label>`;
  screen(header('اقتراحات وملاحظات', '', '#/about') + `<form class="fill" data-act="send"><div class="body">
    <div class="choice">${choice('suggestion', 'اقتراح', 'checked')}${choice('bug', 'إبلاغ عن خلل')}</div>
    <div class="field tall"><label for="text">ملاحظتك</label><textarea id="text" name="text" required maxlength="1000" placeholder="ما الذي تقترحه؟ أو ماذا حدث؟"></textarea></div>
    ${field('name', 'اسمك (اختياري)', 'maxlength="30" autocomplete="name"')}
    <small>تصل إلى مشرف التطبيق وحده، ومعها رقم الإصدار ونوع المتصفح.</small>
    </div><footer><button class="btn primary" type="submit">إرسال</button></footer></form>`, {
    send: async ({ kind, text, name }) => {
      if (!text) return toast('اكتب ملاحظتك أولًا');
      if (await act(() => data.sendFeedback({ kind, text, name, version }))) { toast('وصلت ملاحظتك، جزاك الله خيرًا'); location.hash = '#/about'; }
    }
  });
}

// What people sent, newest first, for the app owner only.
async function inbox(alive) {
  const page = (note, body, actions) => screen(header('الملاحظات الواردة', note, '#/all') + `<div class="body">${body}</div>`, actions);
  page('', '<p class="muted center">جارٍ التحميل…</p>');
  if (!await data.amAdmin()) { if (alive()) location.hash = '#/all'; return; }
  let list = null;
  await act(async () => { list = await data.allFeedback(); });
  if (!alive()) return;
  if (!list) return page('', '<p class="muted center">تعذّر تحميل الملاحظات</p>');
  list.sort((a, b) => (b.at?.toMillis() || 0) - (a.at?.toMillis() || 0));
  const device = agent => [agent.match(/\(([^)]*)\)/)?.[1], agent.match(/(?:Chrome|Firefox|Version)\/\d+/)?.[0]].filter(Boolean).join(' · ');
  page(`العدد: ${ar(list.length)}`, list.map(f => `<div class="card note"><b>${f.kind === 'bug' ? 'خلل' : 'اقتراح'}</b> <small class="num">${since(f.at)}</small><p>${esc(f.text)}</p><div class="row"><small class="grow">${f.name ? esc(f.name) + ' · ' : ''}<bdi dir="ltr">${esc(f.version)} · ${esc(device(f.agent))}</bdi></small><button class="btn small del" data-act="del" data-arg="${esc(f.id)}">حذف</button></div></div>`).join('') || '<p class="muted center">لا ملاحظات بعد</p>', {
    del: async id => { if (confirm('حذف هذه الملاحظة؟') && await act(() => data.deleteFeedback(id))) route(); }
  });
}

function create() {
  screen(header('ختمة جديدة', 'أنت منظِّم هذه الختمة', '#/') + `<form class="fill" data-act="save"><div class="body">
    ${field('title', 'اسم الختمة', 'required maxlength="60" placeholder="ختمة العائلة"')}
    ${field('dedication', 'الإهداء إلى (اختياري)', 'maxlength="75" placeholder="روح الوالد"')}
    ${field('endDate', 'تاريخ الانتهاء (اختياري)', 'type="date"')}
    ${field('name', 'اسمك', 'required maxlength="30" placeholder="الاسم الذي يراه المشاركون"')}
    </div><footer><button class="btn primary" type="submit">إنشاء الختمة</button></footer></form>`, {
    save: values => act(async () => {
      const code = await data.createKhatma(values);
      mine.add(code);
      location.hash = `#/k/${code}/share`;
    })
  });
}

async function join(alive, code) {
  if (!code) {
    screen(header('الانضمام', 'بلا حساب ولا كلمة مرور', '#/') + `<form class="fill" data-act="find"><div class="body">
      ${field('code', 'رمز الختمة', 'required dir="ltr" autocomplete="off" placeholder="XXXX-XXXX"')}
      </div><footer><button class="btn primary" type="submit">متابعة</button></footer></form>`, {
      find: ({ code }) => { location.hash = '#/join/' + cleanCode(code); }
    });
    return;
  }
  let khatma = null, name = null;
  const ok = await act(async () => {
    khatma = code.length === 8 ? await data.getKhatma(code) : null;
    if (khatma) name = await data.myName(code);
  });
  if (!alive()) return;
  if (!ok || !khatma) {
    if (ok) mine.remove(code), toast('لا توجد ختمة بهذا الرمز');
    location.replace('#/join');
    return;
  }
  if (name) { mine.add(code); location.replace('#/k/' + code); return; }
  screen(header('الانضمام', 'بلا حساب ولا كلمة مرور', '#/') + `<form class="fill" data-act="join"><div class="body">
    <div class="card row">${star(44)}<div><b>${esc(khatma.title)}</b><small>${esc(subtitle(khatma))}</small></div></div>
    ${field('name', 'اسمك', 'required maxlength="30" placeholder="الاسم الذي يعرفك به أهلك"')}
    ${phoneField('رقم هاتفك (اختياري)')}
    </div><footer><button class="btn primary" type="submit">انضمام</button></footer></form>`, {
    join: ({ name, phone }) => {
      const number = cleanPhone(phone);
      if (number === null) return toast(BAD_PHONE);
      return act(async () => { await data.join(code, name, number); mine.add(code); location.hash = '#/k/' + code; });
    }
  });
}

// Rendered once, not on every live update, so typing is never wiped.
async function phonePage(alive, code) {
  let name = null, current = '';
  const ok = await act(async () => { name = await data.myName(code); if (name) current = await data.myPhone(code); });
  if (!alive()) return;
  if (!ok) return void location.replace('#/k/' + code);
  if (!name) return void location.replace('#/join/' + code);
  const done = (number, message) => act(async () => { await data.setPhone(code, number); location.hash = '#/k/' + code; toast(message); });
  screen(header('رقم هاتفك', 'اختياري', '#/k/' + code) + `<form class="fill" data-act="save"><div class="body">
    ${phoneField('رقم الهاتف', current)}
    </div><footer><button class="btn primary" type="submit">حفظ</button>${current ? '<button class="btn plain" type="button" data-act="drop">حذف الرقم</button>' : ''}</footer></form>`, {
    save: ({ phone }) => {
      const number = cleanPhone(phone);
      if (number === null) return toast(BAD_PHONE);
      return done(number, number ? 'حُفظ رقمك' : 'حُذف رقمك');
    },
    drop: () => done('', 'حُذف رقمك')
  });
}

function share(code, k) {
  const message = `السلام عليكم ورحمة الله\nانضم إلى «${k.title}» واختر جزءك:\n${link(code)}`;
  screen(header('دعوة المشاركين', '', '#/') + `<div class="body center">${star(120)}<p>«${esc(k.title)}»</p>
    <div class="code"><small>رمز الختمة</small><b dir="ltr">${showCode(code)}</b></div>
    <p class="muted">من يملك الرابط يستطيع الانضمام، فأرسله لمن تعرف.</p></div>
    <footer><button class="btn whatsapp" data-act="send">إرسال بواتساب</button><button class="btn" data-act="copy">نسخ الرابط</button><a class="btn plain" href="#/k/${code}">لوحة الأجزاء</a></footer>`, {
    send: () => whatsapp(message),
    copy: () => navigator.clipboard.writeText(link(code)).then(() => toast('نُسخ الرابط'), () => toast(link(code)))
  });
}

// `viewer`: the app owner looking at a khatma they have not joined. Nothing can be changed from here.
function board(code, s, ui, viewer = false) {
  const { khatma: k, juz, members } = s;
  const open = k.status === 'open';
  const entries = Object.entries(juz);
  const done = entries.filter(([, j]) => j.status === 'done').length;
  const tiles = Array.from({ length: 30 }, (_, i) => {
    const n = i + 1, j = juz[n];
    const state = !j ? 'free' : j.status;
    const own = j?.uid === data.uid ? ' own' : '';
    const label = !j ? 'متاح' : (j.status === 'done' ? 'أتمّه ' : 'محجوز لدى ') + j.name;
    const who = !j ? 'متاح' : j.status === 'done' ? '✓ مكتمل' : 'محجوز'; // No names on the board.
    return `<button class="juz ${state}${own}" data-act="select" data-arg="${n}" aria-label="الجزء ${ar(n)}، ${esc(label)}"><b>${ar(n)}</b><span>${who}</span></button>`;
  }).join('');
  let sheet = '';
  if (ui.selected) {
    const j = juz[ui.selected], own = j?.uid === data.uid;
    const holder = !j ? '' : (j.status === 'done' ? 'أتمّ قراءته: ' : 'محجوز لدى: ') + j.name;
    const status = !j ? 'متاح للقراءة' : j.status === 'done' ? `مكتمل ${since(j.doneAt)}` : `لم يكتمل بعد · ${since(j.claimedAt)}`;
    const change = open && !viewer;
    sheet = `<div class="shade" data-act="close"></div><div class="sheet" role="dialog" aria-label="تفاصيل الجزء"><h2>الجزء ${ar(ui.selected)}</h2>${holder ? `<p>${esc(holder)}</p>` : ''}<p class="status"><i class="${j ? j.status : 'free'}${own ? ' own' : ''}"></i>الحالة: ${status}</p>
      <div class="actions">${change && !j ? '<button class="btn primary" data-act="claim">أحجز هذا الجزء</button>' : ''}
      ${change && own && j.status === 'taken' ? '<button class="btn primary" data-act="finish">أتممت القراءة</button><button class="btn" data-act="free">التخلي عن الجزء</button>' : ''}
      ${change && own && j.status === 'done' ? '<button class="btn" data-act="undo">تراجع عن الإتمام</button>' : ''}
      <button class="btn plain" data-act="close">إغلاق</button></div></div>`;
  }
  const run = work => async () => { const n = ui.selected; ui.selected = null; ui.redraw(); await act(() => work(n)); };
  screen(`<header><a class="back" href="${viewer ? '#/all' : '#/'}" aria-label="رجوع">›</a><div class="grow"><h1>${esc(k.title)}</h1>${[dedicated(k), dates(k)].filter(Boolean).map(line => `<p>${esc(line)}</p>`).join('')}</div>${homeStar(40)}</header>
    <div class="body board"><div class="progress-head"><b>اكتمل ${ar(done)} من ٣٠</b><span>المتاح ${ar(30 - entries.length)}</span></div>
    <div class="progress"><i style="width:${Math.round(done / 30 * 100)}%"></i></div>
    <div class="grid">${tiles}</div>
    <div class="legend"><span><i class="free"></i>متاح</span><span><i class="taken"></i>محجوز</span><span><i class="done"></i>مكتمل</span><span><i class="own"></i>جزؤك</span></div>
    ${done === 30 && !viewer ? `<a class="btn primary" href="#/k/${code}/done">دعاء الختم</a>` : ''}</div>
    ${viewer ? `<footer><a class="btn primary" href="#/join/${code}">الانضمام إلى هذه الختمة</a></footer>` : `<footer>${open ? `<a class="btn primary grow2" href="#/k/${code}/remind">تذكير عبر واتساب</a>` : ''}${k.owner === data.uid ? `<a class="btn grow" href="#/k/${code}/manage">إدارة</a>` : `<a class="btn grow" href="#/k/${code}/phone">رقم هاتفك</a>`}</footer>`}${sheet}`, {
    select: n => { ui.selected = Number(n); ui.redraw(); },
    close: () => { ui.selected = null; ui.redraw(); },
    claim: run(n => data.claim(code, n, members[data.uid].name)),
    finish: run(n => data.finish(code, n)),
    free: run(n => data.release(code, n)),
    undo: run(n => data.undo(code, n))
  });
}

// Whoever holds a part, most overdue first; details and changes open in a panel.
function manage(code, s, ui) {
  const { khatma: k, juz, members } = s;
  if (k.owner !== data.uid) return void location.replace('#/k/' + code);
  const open = k.status === 'open', phones = s.phones || {};
  const holders = {};
  for (const [n, j] of Object.entries(juz)) if (j.uid !== data.uid) {
    const h = holders[j.uid] ||= { name: members[j.uid]?.name || j.name, unread: [], read: [] };
    h[j.status === 'done' ? 'read' : 'unread'].push({ n, ...j });
  }
  const oldest = h => h.unread.length ? Math.min(...h.unread.map(j => j.claimedAt.toMillis())) : Infinity;
  const people = Object.entries(holders).sort(([, a], [, b]) => { const x = oldest(a), y = oldest(b); return x === y ? 0 : x - y; });
  const numbers = parts => parts.map(j => ar(j.n)).join('، ');
  const card = ([id, h]) => `<div class="card row"><div class="grow"><b>${esc(h.name)}</b><small>${[h.unread.length && 'لم يكتمل: ' + numbers(h.unread), h.read.length && 'مكتمل: ' + numbers(h.read)].filter(Boolean).join(' · ')}</small></div>
    ${open && h.unread.length ? `<button class="btn small nudge" data-act="nudge" data-arg="${esc(id)}">تذكير</button>` : ''}<button class="btn small" data-act="select" data-arg="${esc(id)}">تعديل</button></div>`;

  if (!holders[ui.selected]) ui.selected = null; // Their last part was just made available.
  let sheet = '';
  if (ui.selected) {
    const id = ui.selected, h = holders[id], phone = phones[id]?.phone;
    const part = (j, note, buttons) => `<div class="row part"><div class="grow"><b>الجزء ${ar(j.n)}</b><small>${note}</small></div>${open ? buttons : ''}</div>`;
    const button = (act, n, label, cls = '') => `<button class="btn small ${cls}" data-act="${act}" data-arg="${n}">${label}</button>`;
    sheet = `<div class="shade" data-act="close"></div><div class="sheet" role="dialog" aria-label="أجزاء ${esc(h.name)}"><h2>${esc(h.name)}</h2><p class="muted">${phone ? `<bdi dir="ltr">${esc(phone)}</bdi>` : 'بلا رقم هاتف'}</p>
      ${h.unread.map(j => part(j, 'محجوز ' + since(j.claimedAt), button('finish', j.n, 'مكتمل', 'primary') + button('release', j.n, 'إتاحة'))).join('')}
      ${h.read.map(j => part(j, 'مكتمل ' + since(j.doneAt), button('undo', j.n, 'تراجع'))).join('')}
      <div class="actions">${members[id] ? '<button class="btn danger" data-act="remove">إزالة من الختمة</button>' : ''}<button class="btn plain" data-act="close">إغلاق</button></div></div>`;
  }
  const scrolled = root.querySelector('.sheet')?.scrollTop;
  screen(header('إدارة الختمة', 'للمنظِّم فقط', '#/k/' + code) + `<div class="body manage">${people.map(card).join('') || '<p class="muted center">لم يحجز أحد غيرك جزءًا بعد</p>'}</div>
    ${open ? '<footer><button class="btn danger" data-act="shut">إغلاق الختمة</button></footer>' : ''}${sheet}`, {
    select: id => { ui.selected = id; ui.redraw(); },
    close: () => { ui.selected = null; ui.redraw(); },
    nudge: id => {
      const n = holders[id].unread;
      const left = n.length === 1 ? 'الجزء ' + ar(n[0].n) : n.length === 2 ? `الجزآن ${ar(n[0].n)} و${ar(n[1].n)}` : 'الأجزاء ' + numbers(n);
      const message = `السلام عليكم ${holders[id].name}\nبقي لك في «${k.title}»: ${left}.\n${k.endDate ? `موعد الختمة: ${dateText(k.endDate)}.\n` : ''}بعد القراءة، يُسجَّل الإتمام من هنا:\n${link(code)}\nتقبّل الله منك.`;
      whatsapp(message, phones[id]?.phone); // Without a number, WhatsApp asks whom to send it to.
    },
    finish: n => act(() => data.finish(code, n)),
    undo: n => act(() => data.undo(code, n)),
    release: n => confirm(`إتاحة الجزء ${ar(n)} لغير صاحبه؟`) && act(() => data.release(code, n)),
    remove: () => confirm(`إزالة ${holders[ui.selected].name}؟ لن يستطيع العودة من هذا الجهاز.`) && act(() => data.removeMember(code, ui.selected, juz)),
    shut: () => confirm('إغلاق الختمة؟ لا يمكن التراجع.') && act(() => data.closeKhatma(code))
  });
  if (scrolled) root.querySelector('.sheet')?.scrollTo(0, scrolled);
}

function remind(code, s) {
  const { khatma: k, juz } = s;
  const booked = Object.keys(juz).length; // Everyone's parts, read or not.
  const done = Object.values(juz).filter(j => j.status === 'done').length;
  const unread = booked - done, free = 30 - booked;
  const ask = [unread && 'من حجز جزءًا فلا ينسَ قراءته', free && 'من تيسّر له فليختر جزءًا متاحًا'].filter(Boolean).join('، و');
  const message = `السلام عليكم ورحمة الله\n«${k.title}»${k.endDate ? `، وموعدها ${dateText(k.endDate)}` : ''}:\n• قُرئ: ${ar(done)} من ٣٠\n• محجوز ولم يُقرأ: ${ar(unread)}\n• متاح: ${ar(free)}\n${ask ? ask + ':\n' : ''}${link(code)}\nتقبّل الله منكم.`;
  screen(header('تذكير', 'راجِع الرسالة قبل إرسالها', '#/k/' + code) + `<div class="body"><div class="bubble">${esc(message)}</div><p class="muted">لا تَذكر الرسالة أسماء المتأخرين.</p></div>
    <footer><button class="btn whatsapp" data-act="send">فتح واتساب</button></footer>`, { send: () => whatsapp(message) });
}

function finished(code, s) {
  const { khatma: k } = s;
  screen(`<div class="body center">${homeStar(96, 'home-big')}<h1>اكتملت الختمة</h1><p class="muted">${esc([k.title, k.dedication && 'إهداء إلى ' + k.dedication].filter(Boolean).join(' · '))}</p>
    <div class="dua">${DUA}</div><small class="muted">رواه أبو داود (٣٢٠١)</small></div>
    <footer><a class="btn primary" href="#/create">ابدأ ختمة جديدة</a><a class="btn plain" href="#/k/${code}">لوحة الأجزاء</a></footer>`);
}

function khatmaRoute(alive, code, page) {
  const ui = { selected: null, redraw: () => {} };
  let wasComplete = null, latest = null;
  screen('<p class="muted center body">جارٍ التحميل…</p>');
  stop = data.watch(code, s => {
    if (s.khatma === null) return gone(alive, code);
    if (!alive() || !s.khatma) return;
    latest = s;
    if (!s.members[data.uid]) {
      // Only the app owner can read a khatma without joining it. For anyone else this is a removal taking effect.
      data.amAdmin().then(admin => {
        if (!admin || !alive() || latest !== s) return;
        ui.redraw = () => board(code, s, ui, true);
        ui.redraw();
      });
      return;
    }
    mine.add(code);
    const complete = Object.values(s.juz).filter(j => j.status === 'done').length === 30;
    // Open the completion screen once, at the moment the last juz' is finished.
    if (!page && complete && wasComplete === false) return void (location.hash = `#/k/${code}/done`);
    wasComplete = complete;
    const views = { undefined: () => board(code, s, ui), share: () => share(code, s.khatma), manage: () => manage(code, s, ui), remind: () => remind(code, s), done: () => finished(code, s) };
    ui.redraw = views[page] || views.undefined;
    ui.redraw();
  }, async error => {
    if (!alive()) return;
    stop();
    if (error.code === 'permission-denied' && (await data.getKhatma(code).catch(() => undefined)) === null) return gone(alive, code);
    if (!alive()) return;
    if (error.code === 'permission-denied' && !(await data.myName(code).catch(() => null))) location.replace('#/join/' + code);
    else toast(explain(error));
  });
}

// Several listeners can report the same deletion; only the first one acts.
function gone(alive, code) {
  if (!alive()) return;
  generation++;
  stop();
  toast(mine.all().includes(code) ? 'حُذفت هذه الختمة' : 'لا توجد ختمة بهذا الرمز');
  mine.remove(code);
  location.replace('#/');
}

async function route() {
  const id = ++generation;
  const alive = () => id === generation;
  stop();
  stop = () => {};
  const [, view, arg, page] = location.hash.split('/');
  if (view === 'create') create();
  else if (view === 'join') join(alive, cleanCode(arg));
  else if (view === 'all') allPage(alive);
  else if (view === 'about') about();
  else if (view === 'feedback') feedback();
  else if (view === 'settings') settings(alive);
  else if (view === 'inbox') inbox(alive);
  else if (view === 'k' && page === 'phone') phonePage(alive, cleanCode(arg));
  else if (view === 'k') khatmaRoute(alive, cleanCode(arg), page);
  else home(alive);
}

async function start() {
  try {
    await data.signIn();
  } catch (e) {
    console.warn(e);
    screen('<div class="body center">' + homeStar(96, 'home-big', '/') + '<p>تعذّر الاتصال بالخدمة. تحقّق من الإنترنت ثم أعد المحاولة.</p><button class="btn primary" data-act="retry">إعادة المحاولة</button></div>', { retry: () => location.reload() });
    return;
  }
  window.addEventListener('hashchange', route);
  route();
  refreshPush().catch(console.warn);
}

// Size the app to what is really visible: the address bar and the keyboard both take space away.
const view = window.visualViewport;
function fitScreen() {
  if (Math.abs(view.scale - 1) > 0.01 || !view.height) return; // Leave the layout alone while pinch-zoomed.
  document.documentElement.style.setProperty('--visible', view.height + 'px');
  document.documentElement.style.setProperty('--top', view.offsetTop + 'px');
}
if (view) {
  view.addEventListener('resize', fitScreen);
  view.addEventListener('scroll', fitScreen);
  fitScreen();
}

if ('serviceWorker' in navigator && location.hostname !== 'localhost') navigator.serviceWorker.register('/sw.js');
start();
