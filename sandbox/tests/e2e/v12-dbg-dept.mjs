/* 调试：打印总部总览 deptTbl 全部行的文本（滚动前后） */
import { chromium } from 'playwright';
const URL = 'http://127.0.0.1:8898/mobile.html';
const browser = await chromium.launch({ args: ['--disable-gpu-vsync'] });
const ctx = await browser.newContext({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true });
const page = await ctx.newPage();
page.on('pageerror', e => console.log('pageerror: ' + e.message.slice(0, 200)));
await page.goto(URL, { waitUntil: 'load', timeout: 120000 });
await page.waitForFunction(() => window.__mobileReady === true, null, { timeout: 90000 });
await page.waitForTimeout(2000);
await page.evaluate(() => { const b = document.querySelector('.spd button[data-spd="0"]'); if (b) b.click(); });
const dump = async (label) => {
  const rows = await page.evaluate(() => [...document.querySelectorAll('#deptTbl .tabulator-row')].map(r => (r.innerText || '').replace(/\n/g, ' | ').slice(0, 120)));
  console.log('--- ' + label + ' rows=' + rows.length);
  rows.forEach((t, i) => console.log(i + ': ' + t));
};
async function tapSel(sel) {
  const loc = page.locator(sel).first();
  const box = await loc.boundingBox({ timeout: 10000 });
  await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2);
}
// 开总部
await page.evaluate(() => { document.querySelector('#btnMenu').click(); });
await page.waitForTimeout(400);
await tapSel('#rail button[data-k="hq"]');
await page.waitForFunction(() => document.querySelector('#sheetWrap').classList.contains('on'), null, { timeout: 15000 });
await page.waitForTimeout(800);
await dump('初始');
await page.evaluate(() => { const h = document.querySelector('#deptTbl .tabulator-tableholder'); if (h) h.scrollTop = h.scrollHeight; });
await page.waitForTimeout(600);
await dump('滚到底后');
await browser.close();
process.exit(0);
