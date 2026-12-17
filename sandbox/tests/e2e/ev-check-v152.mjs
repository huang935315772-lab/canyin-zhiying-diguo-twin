import { chromium } from 'playwright';
const browser = await chromium.launch({ args: ['--disable-gpu-vsync'] });
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
const page = await ctx.newPage();
const errs = [];
page.on('pageerror', e => errs.push(e.message.slice(0, 200)));
await page.goto('http://127.0.0.1:8896/twin.html', { waitUntil: 'domcontentloaded', timeout: 180000 });
await page.waitForFunction(() => { const el = document.querySelector('#stCash'); return el && el.textContent.includes('¥'); }, null, { timeout: 90000 });
await page.waitForTimeout(2000);
const hasEvents = await page.evaluate(() => typeof EVENTS !== 'undefined' && typeof evUnread !== 'undefined');
console.log('EVENTS accessible by name:', JSON.stringify(hasEvents));
await page.evaluate(() => {
  const b = [...document.querySelectorAll('button, a, [role=button]')].find(x => x.textContent.trim() === '资本市场');
  if (b) b.click();
});
await page.waitForTimeout(1200);
const before = await page.evaluate(() => ({ n: EVENTS.length, unread: evUnread }));
console.log('before wait:', JSON.stringify(before));
// 等 50 秒：覆盖 45 秒间隔的一轮 pushEvent
await page.waitForTimeout(50000);
const after = await page.evaluate(() => ({ n: EVENTS.length, unread: evUnread, sheetOpen: document.querySelector('#sheetWrap').classList.contains('on'), toastOn: document.querySelector('#toast').classList.contains('on') }));
console.log('after 50s:', JSON.stringify(after));
console.log('events grew:', after.n > before.n, '| toast stayed off:', !after.toastOn);
console.log('pageerrors:', errs.length, JSON.stringify(errs));
await browser.close();
