const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(), p = await b.newPage();
  for (const s of [192, 512]) {
    await p.setViewportSize({ width: s, height: s });
    await p.setContent(`<body style="margin:0;background:#16325C"><svg width="${s}" height="${s}" viewBox="-8 -8 56 56"><g fill="none" stroke="#E7C16A" stroke-width="2"><rect x="8" y="8" width="24" height="24"/><rect x="8" y="8" width="24" height="24" transform="rotate(45 20 20)"/><circle cx="20" cy="20" r="6"/></g></svg>`);
    await p.screenshot({ path: `public/icon-${s}.png` });
  }
  await b.close();
})();
