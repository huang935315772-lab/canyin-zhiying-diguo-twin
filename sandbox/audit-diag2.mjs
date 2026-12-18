import { chromium } from 'playwright';
const URL = 'http://127.0.0.1:8896/twin.html';
const browser = await chromium.launch({ channel: 'chromium', args: ['--no-sandbox', '--disable-dev-shm-usage'] });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
page.on('pageerror', e => console.log('PAGEERR:', e.message.slice(0, 150)));
await page.route(/\.pmtiles|tiles?\/|tilejson/, r => r.abort().catch(() => {}));
await page.goto(URL, { waitUntil: 'domcontentloaded', timeout: 60000 });
await page.waitForFunction(() => !!document.querySelector('#rail button[data-k="hq"]'), null, { timeout: 30000 });
await page.waitForTimeout(5000);
console.log('pre-click sheetOn:', await page.evaluate(() => document.querySelector('#sheetWrap')?.className));
await page.evaluate(() => document.querySelector('#rail button[data-k="hq"]').click());
for (let i = 0; i < 20; i++) {
  await page.waitForTimeout(10000);
  const s = await page.evaluate(() => ({
    sheetOn: document.querySelector('#sheetWrap')?.classList.contains('on'),
    title: document.querySelector('#sheetTitle')?.textContent,
    rows: document.querySelectorAll('#deptTbl .tabulator-row').length,
    tblHtml: (document.querySelector('#deptTbl') || {}).innerHTML.length,
    bodyLen: (document.querySelector('#sheetBody') || {}).innerText.length,
  }));
  console.log(`t+${(i + 1) * 10}s`, JSON.stringify(s));
  if (s.rows > 0) break;
}
await browser.close();
