/* 调试：门店管理点第一行后，打印 sheet 文本 */
import { chromium } from 'playwright';
const URL = 'http://127.0.0.1:8898/mobile.html';
const browser = await chromium.launch({ args: ['--disable-gpu-vsync'] });
const ctx = await browser.newContext({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true });
const page = await ctx.newPage();
page.on('pageerror', e => console.log('pageerror: ' + e.message.slice(0, 300)));
await page.goto(URL, { waitUntil: 'load', timeout: 120000 });
await page.waitForFunction(() => window.__mobileReady === true, null, { timeout: 90000 });
await page.waitForTimeout(2000);
async function tapBox(loc) {
  await loc.evaluate(el => el.scrollIntoView({ block: 'center', behavior: 'instant' })).catch(() => {});
  await page.waitForTimeout(350);
  const box = await loc.boundingBox({ timeout: 10000 });
  await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2);
}
await page.evaluate(() => { const b = document.querySelector('.spd button[data-spd="0"]'); if (b) b.click(); });
await page.waitForTimeout(300);
await tapBox(page.locator('#btnMenu'));
await page.waitForTimeout(400);
await tapBox(page.locator('#rail button[data-k="stores"]'));
await page.waitForFunction(() => document.querySelector('#sheetWrap').classList.contains('on'), null, { timeout: 15000 });
await page.waitForTimeout(800);
const before = await page.evaluate(() => ({
  rows: document.querySelectorAll('#storeTbl .tabulator-row').length,
  first: ((document.querySelector('#storeTbl .tabulator-row') || {}).innerText || '').replace(/\n/g, ' | ').slice(0, 150),
  title: (document.querySelector('#sheetTitle') || {}).textContent || '',
}));
console.log('stores rows=' + before.rows + ' first=' + before.first + ' title=' + before.title);
const cell = page.locator('#storeTbl .tabulator-row').nth(0).locator('.tabulator-cell').first();
await tapBox(cell);
await page.waitForTimeout(1000);
const after = await page.evaluate(() => ({
  title: (document.querySelector('#sheetTitle') || {}).textContent || '',
  sub: (document.querySelector('#sheetSub') || {}).textContent || '',
  text: ((document.querySelector('#sheetBody') || {}).innerText || '').slice(0, 900),
}));
console.log('after title=' + after.title + ' | sub=' + after.sub);
console.log('--- sheetText ---');
console.log(after.text);
await browser.close();
process.exit(0);
