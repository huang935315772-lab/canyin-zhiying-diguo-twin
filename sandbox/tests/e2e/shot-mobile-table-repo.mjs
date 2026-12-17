import { chromium } from 'playwright';
import fs from 'node:fs';
const SHOTS = '/home/hatch/workspace/game-dev/team-prep/v152/shots';
const browser = await chromium.launch({ args: ['--disable-gpu-vsync'] });
const ctx = await browser.newContext({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true });
const page = await ctx.newPage();
const errs = [];
page.on('pageerror', e => errs.push(e.message.slice(0, 200)));
await page.goto('http://127.0.0.1:8898/mobile.html', { waitUntil: 'load', timeout: 120000 });
await page.waitForFunction(() => window.__mobileReady === true, null, { timeout: 60000 });
await page.waitForTimeout(2500);
async function tap(selector) {
  const box = await page.evaluate(sel => {
    const el = document.querySelector(sel);
    if (!el) return null;
    el.scrollIntoView({ block: 'center', behavior: 'instant' });
    const r = el.getBoundingClientRect();
    return { x: r.x, y: r.y, w: r.width, h: r.height };
  }, selector);
  if (!box) throw new Error('no element: ' + selector);
  await page.touchscreen.tap(box.x + box.w / 2, box.y + box.h / 2);
}
await tap('.spd button[data-spd="0"]');
await page.waitForTimeout(300);
await tap('#btnMenu');
await page.waitForTimeout(500);
await tap('#rail button[data-k="capital"]');
await page.waitForTimeout(1000);
await tap('[data-captab="stocks"]');
await page.waitForTimeout(1200);
const info = await page.evaluate(() => {
  const t = document.querySelector('#capBody table.tbl.cap-stocks');
  if (!t) return null;
  t.scrollIntoView({ block: 'start', behavior: 'instant' });
  const r = t.getBoundingClientRect();
  const firstTd = document.querySelector('#capBody table.tbl.cap-stocks tr[data-capsym] td');
  const fr = firstTd.getBoundingClientRect();
  return { tableRect: r.toJSON(), firstCell: { text: firstTd.textContent.trim(), x: fr.x, w: fr.width },
    headers: [...document.querySelectorAll('#capBody table.tbl.cap-stocks tr:first-child th')].map(th => th.textContent.trim()) };
});
console.log(JSON.stringify(info));
await page.waitForTimeout(500);
const cdp = await ctx.newCDPSession(page);
const { data } = await cdp.send('Page.captureScreenshot', { format: 'png' });
fs.writeFileSync(SHOTS + '/v152-repo-mobile-cap-table.png', Buffer.from(data, 'base64'));
console.log('[shot] ok, pageerrors:', errs.length, JSON.stringify(errs));
await browser.close();
