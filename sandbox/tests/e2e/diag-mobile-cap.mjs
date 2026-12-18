import { chromium } from 'playwright';
const browser = await chromium.launch({ args: ['--disable-gpu-vsync'] });
const ctx = await browser.newContext({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true });
const page = await ctx.newPage();
page.on('pageerror', e => console.log('[pageerror]', e.message.slice(0, 200)));
await page.goto('http://127.0.0.1:8898/mobile.html', { waitUntil: 'load', timeout: 120000 });
await page.waitForFunction(() => window.__mobileReady === true, null, { timeout: 60000 });
await page.waitForTimeout(2500);
async function tap(selector) {
  const box = await page.evaluate(sel => {
    const el = document.querySelector(sel);
    if (!el) return null;
    const r = el.getBoundingClientRect();
    return { x: r.x, y: r.y, w: r.width, h: r.height, visible: r.width > 0 && r.height > 0 };
  }, selector);
  console.log('[tap]', selector, JSON.stringify(box));
  if (!box) return 'missing';
  await page.touchscreen.tap(box.x + box.w / 2, box.y + box.h / 2);
  return 'touch';
}
await tap('.spd button[data-spd="0"]');
await page.waitForTimeout(300);
await tap('#btnMenu');
await page.waitForTimeout(500);
console.log('[rail visible]', await page.evaluate(() => {
  const r = document.querySelector('#rail');
  if (!r) return 'no #rail';
  const cs = getComputedStyle(r);
  return { display: cs.display, rect: r.getBoundingClientRect().toJSON() };
}));
console.log('[rail buttons]', await page.evaluate(() => [...document.querySelectorAll('#rail button')].map(b => b.dataset.k + ':' + b.textContent.trim()).join(' | ')));
await tap('#rail button[data-k="capital"]');
await page.waitForTimeout(1000);
console.log('[after capital]', await page.evaluate(() => ({
  sheetOn: document.querySelector('#sheetWrap')?.classList.contains('on'),
  sheetTitle: document.querySelector('#sheetTitle')?.textContent,
  captabCount: document.querySelectorAll('[data-captab]').length,
  capBodyLen: (document.querySelector('#capBody')?.textContent || '').length,
  sheetTextHead: (document.querySelector('#sheetBody')?.textContent || '').slice(0, 120)
})));
await browser.close();
