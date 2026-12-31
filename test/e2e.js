const { chromium, devices } = require('playwright');
const { version } = require('../package.json');
const shot = process.env.SHOTS;
(async () => {
  const browser = await chromium.launch();
  const errors = [];
  const open = async () => {
    const context = await browser.newContext({ ...devices['Pixel 7'], locale: 'ar-EG' });
    const page = await context.newPage();
    page.on('pageerror', e => errors.push(e.message));
    page.on('dialog', d => d.accept());
    await page.goto('http://localhost:5000/');
    return page;
  };
  const snap = (p, n) => shot && p.screenshot({ path: `${shot}/${n}.png` });
  const juz = (p, n) => p.locator(`.juz[data-arg="${n}"]`);
  const press = (p, name) => p.getByRole('button', { name, exact: true }).click();
  const state = async (p, n, cls) => p.waitForSelector(`.juz.${cls}[data-arg="${n}"]`);

  const a = await open(), b = await open();
  const home = a.locator('.hero').getByRole('link', { name: 'localhost:5000' });
  if (await home.getAttribute('href') !== 'http://localhost:5000/' || await home.getAttribute('target') !== '_blank') throw new Error('home address link');
  await a.getByRole('link', { name: 'عن التطبيق' }).click();
  await a.waitForSelector('text=الإصدار ' + version);
  if (await a.getByRole('link', { name: 'الشيفرة المصدرية على GitHub' }).getAttribute('href') !== 'https://github.com/alkashef/khatma') throw new Error('source link');
  if (await a.locator('.code a.url').getAttribute('href') !== 'http://localhost:5000/') throw new Error('app link');
  await a.getByRole('link', { name: 'اقتراح أو إبلاغ عن خلل' }).click();
  await a.getByRole('radio', { name: 'إبلاغ عن خلل' }).check();
  await a.fill('#text', '<i>الزر</i> لا يعمل');
  await press(a, 'إرسال');
  await a.waitForSelector('text=وصلت ملاحظتك');
  await a.getByRole('link', { name: 'رجوع' }).click(); await a.waitForSelector('.hero');
  await snap(a, '1-home');
  // Notifications: all off at first; a choice is saved only once the browser allows it.
  await a.getByRole('link', { name: 'الإشعارات' }).click();
  const choice = name => a.getByRole('switch', { name });
  await choice('تقدّم الختمة').waitFor();
  if (await a.locator('.switch input:checked').count()) throw new Error('a notification is on by default');
  if (await a.getByLabel('الساعة').isVisible()) throw new Error('reminder times shown while off');
  await choice('تذكير بأجزائي').click();
  await a.waitForSelector('text=الإشعارات محظورة');
  if (await choice('تذكير بأجزائي').isChecked()) throw new Error('switch on without permission');
  await a.context().grantPermissions(['notifications']);
  await choice('تذكير بأجزائي').click();
  await a.getByLabel('الساعة').waitFor();
  await a.waitForSelector('#toast:has-text("حُفظ")');
  await a.getByLabel('التكرار').selectOption('3');
  await a.waitForFunction(() => !document.querySelector('[name=every]').disabled);
  await a.reload();
  await choice('تذكير بأجزائي').waitFor();
  if (!await choice('تذكير بأجزائي').isChecked() || await choice('تقدّم الختمة').isChecked() || await a.getByLabel('التكرار').inputValue() !== '3') throw new Error('choices not kept');
  await snap(a, '1-settings');
  await a.getByRole('link', { name: 'رجوع' }).click(); await a.waitForSelector('.hero');
  await a.getByText('إنشاء ختمة جديدة').click();
  await a.fill('#title', 'ختمة العائلة');
  await a.fill('#dedication', 'روح الوالد');
  await a.fill('#endDate', '2027-03-09');
  await a.fill('#name', 'المنظم');
  await press(a, 'إنشاء الختمة');
  await a.waitForURL(/share/);
  const code = a.url().match(/k\/(\w+)/)[1];
  await snap(a, '2-share');
  await a.getByRole('link', { name: 'لوحة الأجزاء' }).click();

  await b.goto('http://localhost:5000/#/join/' + code);
  await b.fill('#name', '<b>مريم</b>');
  await press(b, 'انضمام');
  await state(b, 1, 'free');
  await juz(b, 5).click(); await press(b, 'أحجز هذا الجزء');
  await state(a, 5, 'taken');
  // The board shows status only; the holder's name appears when the juz is tapped (and stays escaped).
  const tile = await juz(a, 5).innerText();
  if (tile.includes('مريم') || !tile.includes('محجوز')) throw new Error('board tile: ' + tile);
  await juz(a, 5).click();
  await a.locator('.sheet').getByText('<b>مريم</b>').waitFor();
  if (await a.getByRole('button', { name: 'أحجز هذا الجزء' }).count()) throw new Error('taken juz offered');
  await press(a, 'إغلاق');
  await juz(a, 7).click(); await press(a, 'أحجز هذا الجزء');
  await state(a, 7, 'taken');
  await juz(a, 7).click(); await press(a, 'أتممت القراءة');
  await state(b, 7, 'done');
  if (!(await juz(b, 7).innerText()).includes('✓ مكتمل')) throw new Error('done tile text');
  // Your own parts have their own fill, reserved or read, unlike anyone else's.
  const fill = (p, n) => juz(p, n).evaluate(e => getComputedStyle(e).backgroundColor);
  const fills = [await fill(a, 1), await fill(a, 5), await fill(b, 5), await fill(b, 7), await fill(a, 7)];
  if (new Set(fills).size !== 5) throw new Error('tile fills: ' + fills);
  await snap(a, '3-board');
  await juz(a, 5).click(); await a.waitForSelector('text=الحالة: لم يكتمل بعد'); await snap(a, '4-sheet'); await press(a, 'إغلاق');
  await a.getByText('تذكير عبر واتساب').click();
  const reminder = await a.locator('.bubble').innerText();
  const groupText = `السلام عليكم ورحمة الله\n«ختمة العائلة»، وموعدها ٩ مارس:\n• قُرئ: ١ من ٣٠\n• محجوز ولم يُقرأ: ١\n• متاح: ٢٨\nمن حجز جزءًا فلا ينسَ قراءته، ومن تيسّر له فليختر جزءًا متاحًا:\nhttp://localhost:5000/#/join/${code}\nتقبّل الله منكم.`;
  if (reminder !== groupText) throw new Error('group reminder: ' + reminder);
  await snap(a, '5-remind');
  await a.goBack();
  await a.getByText('إدارة').click(); const person = name => a.locator('.manage .card', { hasText: name });
  await person('مريم').waitFor(); await snap(a, '6-manage');
  // Without a saved number the reminder still opens, and WhatsApp asks whom to send it to.
  await a.evaluate(() => { window.open = u => { window.sent = u; }; });
  await person('مريم').getByRole('button', { name: 'تذكير' }).click();
  if (!(await a.evaluate(() => window.sent)).startsWith('https://wa.me/?text=')) throw new Error('reminder without a number');
  // The organizer marks a part read, corrects it, then makes it available again.
  await person('مريم').getByRole('button', { name: 'تعديل' }).click();
  await press(a, 'مكتمل'); await state(b, 5, 'done'); await snap(a, '6-panel');
  await press(a, 'تراجع'); await state(b, 5, 'taken');
  await press(a, 'إتاحة');
  await a.waitForSelector('text=لم يحجز أحد غيرك جزءًا بعد'); // Only people with parts are listed.
  await a.goto(`http://localhost:5000/#/k/${code}`);
  await state(b, 5, 'free');

  // Optional phone number: rejected without a country code, accepted in Arabic digits, seen by the organizer only.
  const m = await open();
  await m.goto('http://localhost:5000/#/join/' + code);
  await m.fill('#name', 'خالد');
  await m.fill('#phone', '01012345678');
  await press(m, 'انضمام');
  await m.waitForSelector('text=اكتب الرقم مع رمز الدولة');
  await m.fill('#phone', '+٤٤ ٠٧٧٠٠ ٩٠٠-١٢٣');
  await press(m, 'انضمام');
  await state(m, 1, 'free');
  await a.getByText('إدارة').click();
  await a.waitForSelector('text=لم يحجز أحد غيرك جزءًا بعد');
  await juz(m, 9).click(); await press(m, 'أحجز هذا الجزء');
  await person('خالد').getByRole('button', { name: 'تعديل' }).click();
  await a.waitForSelector('text=+447700900123');
  await press(a, 'إغلاق');
  await a.evaluate(() => { window.open = u => { window.sent = u; }; });
  await press(a, 'تذكير');
  const sent = await a.evaluate(() => window.sent);
  if (!sent.startsWith('https://wa.me/447700900123?text=')) throw new Error('bad reminder link ' + sent);
  const personText = `السلام عليكم خالد\nبقي لك في «ختمة العائلة»: الجزء ٩.\nموعد الختمة: ٩ مارس.\nبعد القراءة، يُسجَّل الإتمام من هنا:\nhttp://localhost:5000/#/join/${code}\nتقبّل الله منك.`;
  if (decodeURIComponent(sent.split('text=')[1]) !== personText) throw new Error('personal reminder: ' + decodeURIComponent(sent));
  await person('خالد').getByRole('button', { name: 'تعديل' }).click();
  await m.getByText('رقم هاتفك').click();
  await m.waitForSelector('#phone');
  if (await m.inputValue('#phone') !== '+447700900123') throw new Error('number not prefilled');
  await press(m, 'حذف الرقم');
  await a.waitForSelector('text=+447700900123', { state: 'detached' });
  await juz(m, 9).click(); await press(m, 'التخلي عن الجزء');
  await state(m, 9, 'free');
  await a.locator('.sheet').waitFor({ state: 'detached' });
  await a.goto(`http://localhost:5000/#/k/${code}`);
  await state(a, 5, 'free');

  for (let n = 1; n <= 30; n++) {
    if (n === 7) continue;
    if (n === 12) {
      await juz(b, n).click(); await press(b, 'أحجز هذا الجزء'); await state(b, n, 'taken');
      await juz(b, n).click(); await press(b, 'أتممت القراءة'); await state(a, n, 'done');
      continue;
    }
    await juz(a, n).click(); await press(a, 'أحجز هذا الجزء'); await state(a, n, 'taken');
    await juz(a, n).click(); await press(a, 'أتممت القراءة');
    if (n < 30) await state(a, n, 'done');
  }
  await a.waitForURL(/done/);
  await snap(a, '7-done');
  await a.getByRole('link', { name: 'الصفحة الرئيسية' }).click();
  await a.waitForSelector('.hero');
  for (const page of ['', '/share', '/remind', '/manage', '/done']) {
    await a.goto(`http://localhost:5000/#/k/${code}${page}`);
    await a.getByRole('link', { name: 'الصفحة الرئيسية' }).click();
    await a.waitForSelector('.hero');
  }
  for (const path of ['create', 'join', 'about']) {
    await a.goto(`http://localhost:5000/#/${path}`);
    await a.getByRole('link', { name: 'الصفحة الرئيسية' }).click();
    await a.waitForSelector('.hero');
  }

  await a.goto(`http://localhost:5000/#/k/${code}/manage`);
  await person('مريم').getByRole('button', { name: 'تعديل' }).click(); await press(a, 'إزالة من الختمة');
  await b.waitForURL(/join/);
  await b.fill('#name', 'مريم'); await press(b, 'انضمام');
  await b.waitForSelector('text=هذا الإجراء غير مسموح');
  await a.goto('http://localhost:5000/'); await a.waitForSelector('.card'); await snap(a, '8-home');
  // App owner: a phone approved in the console sees every khatma, read-only, without joining.
  if (await a.getByRole('link', { name: 'كل الختمات' }).count()) throw new Error('list offered to a normal user');
  const z = await open();
  await z.goto('http://localhost:5000/#/all');
  const id = (await z.locator('.code b.id').innerText()).trim();
  const added = await fetch(`http://localhost:8080/v1/projects/demo-khatma/databases/(default)/documents/admins?documentId=${id}`, { method: 'POST', headers: { Authorization: 'Bearer owner' }, body: JSON.stringify({ fields: { name: { stringValue: 'me' } } }) });
  if (!added.ok) throw new Error('admin doc: ' + added.status);
  await z.goto('http://localhost:5000/'); await z.reload();
  await z.getByRole('link', { name: 'كل الختمات' }).click();
  await z.locator('.card', { hasText: 'ختمة العائلة' }).locator('a').first().click();
  await state(z, 1, 'done');
  await juz(z, 2).click(); await z.locator('.sheet').waitFor();
  if (await z.locator('.sheet button').count() !== 1) throw new Error('viewer offered an action');
  await press(z, 'إغلاق');
  await z.getByRole('link', { name: 'الانضمام إلى هذه الختمة' }).waitFor();
  await snap(z, '9-viewer');
  await z.goto('http://localhost:5000/#/all');
  await z.getByRole('link', { name: 'الملاحظات الواردة' }).click();
  const note = z.locator('.note', { hasText: '<i>الزر</i> لا يعمل' });
  await note.waitFor();
  if (!(await note.innerText()).includes('خلل')) throw new Error('feedback kind');
  await snap(z, '10-inbox');
  await note.getByRole('button', { name: 'حذف' }).click();
  await z.waitForSelector('text=لا ملاحظات بعد');
  await z.goto('http://localhost:5000/'); await z.waitForSelector('text=لا ختمات بعد');

  // Delete: the organizer only, and everyone's screen follows.
  await a.waitForSelector('text=المشاركون: ٢');
  await m.goto('http://localhost:5000/'); await m.waitForSelector('text=المشاركون: ٢');
  if (await m.getByRole('button', { name: /^حذف/ }).count()) throw new Error('member offered delete');
  await m.goto(`http://localhost:5000/#/k/${code}`); await state(m, 1, 'done');
  await a.getByRole('button', { name: /^حذف/ }).click();
  await a.waitForSelector('text=لا ختمات بعد');
  await m.waitForSelector('text=حُذفت هذه الختمة');
  await m.waitForSelector('text=لا ختمات بعد');
  await b.goto('http://localhost:5000/#/join/ZZZZZZZZ');
  await b.waitForSelector('text=لا توجد ختمة بهذا الرمز');
  await browser.close();
  if (errors.length) throw new Error(errors.join('\n'));
  console.log('E2E PASS');
})().catch(e => { console.error(e); process.exit(1); });
