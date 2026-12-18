import { chromium } from 'playwright';
const URL = 'http://127.0.0.1:8896/twin.html';
const browser = await chromium.launch({ channel: 'chromium', args: ['--no-sandbox', '--disable-dev-shm-usage'] });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
page.on('pageerror', e => console.log('PAGEERR:', e.message.slice(0, 150)));
await page.route(/\.pmtiles|tiles?\/|tilejson/, r => r.abort().catch(() => {}));
await page.goto(URL, { waitUntil: 'domcontentloaded', timeout: 60000 });
await page.waitForFunction(() => !!document.querySelector('#rail button[data-k="hq"]'), null, { timeout: 30000 });
await page.waitForTimeout(5000);
await page.evaluate(() => document.querySelector('#rail button[data-k="hq"]').click());
for (let i = 0; i < 18; i++) {
  await page.waitForTimeout(10000);
  const s = await page.evaluate(() => ({
    rows: document.querySelectorAll('#deptTbl .tabulator-row').length,
    tblHtml: (document.querySelector('#deptTbl') || {}).innerHTML.length,
    tblText: (document.querySelector('#deptTbl') || {}).innerText.slice(0, 200),
    bodyLen: (document.querySelector('#sheetBody') || {}).innerText.length,
    tabulator: typeof window.Tabulator,
  }));
  console.log(`t+${(i + 1) * 10}s rows=${s.rows} tblHtml=${s.tblHtml} bodyLen=${s.bodyLen} Tabulator=${s.tabulator} tblText=${JSON.stringify(s.tblText.slice(0, 120))}`);
  if (s.rows > 0) break;
}
await browser.close();
