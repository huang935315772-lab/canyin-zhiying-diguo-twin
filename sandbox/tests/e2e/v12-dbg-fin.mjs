/* 调试：打开财务管理中心工作台，打印 sheet 文本与 [data-mod] 按钮 */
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
await tapBox(page.locator('#rail button[data-k="hq"]'));
await page.waitForFunction(() => document.querySelector('#sheetWrap').classList.contains('on'), null, { timeout: 15000 });
await page.waitForTimeout(800);
const row = page.locator('#deptTbl .tabulator-row').nth(4).locator('.tabulator-cell').first();
await tapBox(row);
await page.waitForTimeout(1000);
const info = await page.evaluate(() => ({
  sheetText: (document.querySelector('#sheetBody') || {}).innerText || '',
  modBtns: [...document.querySelectorAll('#sheetBody [data-mod]')].map(b => b.dataset.mod + ':' + (b.textContent || '').trim()),
  wbNav: [...document.querySelectorAll('#sheetBody .wbNav button')].map(b => (b.textContent || '').trim()),
  title: (document.querySelector('#sheetTitle') || {}).textContent || '',
  sub: (document.querySelector('#sheetSub') || {}).textContent || '',
}));
console.log('title=' + info.title + ' | sub=' + info.sub);
console.log('wbNav(' + info.wbNav.length + ')=' + JSON.stringify(info.wbNav));
console.log('modBtns(' + info.modBtns.length + ')=' + JSON.stringify(info.modBtns));
console.log('--- sheetText ---');
console.log(info.sheetText.slice(0, 1500));
await browser.close();
process.exit(0);
