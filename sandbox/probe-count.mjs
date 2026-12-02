/* 探查门店计数仍为 0 的原因：打开门店总览，逐秒读数 + 读 Tabulator 内部计数 + 控制台错误 */
import { chromium } from 'playwright';
const browser = await chromium.launch({ args: ['--disable-frame-rate-limit', '--disable-gpu-vsync'] });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
const cErrs = [], pErrs = [];
page.on('console', m => { if (m.type() === 'error') cErrs.push(m.text().slice(0, 200)); });
page.on('pageerror', e => pErrs.push(e.message.slice(0, 200)));
await page.goto('http://127.0.0.1:8896/twin.html', { waitUntil: 'load', timeout: 90000 });
await page.waitForTimeout(12000);
await page.evaluate(() => document.querySelectorAll('#rail button')[1].click());
for (let i = 0; i < 6; i++) {
  await page.waitForTimeout(1000);
  const r = await page.evaluate(() => ({
    cnt: (document.querySelector('#stCount') || {}).textContent,
    active: window.sheetTable ? sheetTable.getDataCount('active') : 'no-table',
    total: window.sheetTable ? sheetTable.getDataCount() : 'no-table',
    rows: document.querySelectorAll('#storeTbl .tabulator-row').length,
  }));
  console.log(`t+${i + 1}s`, JSON.stringify(r));
}
const unmatched = await page.evaluate(() => {
  if (typeof APPR === 'undefined' || APPR === null) { if (typeof seedAppr === 'function') seedAppr(); } if (typeof APPR === 'undefined' || APPR === null || typeof DEPTS === 'undefined') return 'n/a';
  return APPR.filter(a => a.status === '待审批' && !DEPTS.some(d => d.name === a.dept)).map(a => a.no + '|' + a.dept + '|' + a.type);
});
console.log('待审批但无对应部门的审批：', JSON.stringify(unmatched));
console.log('console errors:', JSON.stringify(cErrs.slice(0, 5)));
console.log('pageerrors:', JSON.stringify(pErrs.slice(0, 5)));
await browser.close();
