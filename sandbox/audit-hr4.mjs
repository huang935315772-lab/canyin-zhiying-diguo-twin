/* 收尾探针2：行内加薪（全局选择器）→ 是否生成调薪审批 */
import { chromium } from 'playwright';
import fs from 'node:fs';
const URL = 'http://127.0.0.1:8896/twin.html';
const OUT = 'audit-hr4.jsonl';
const sleep = ms => new Promise(r => setTimeout(r, ms));
const browser = await chromium.launch({ channel: 'chromium', args: ['--no-sandbox', '--disable-dev-shm-usage'] });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
const errs = [];
page.on('pageerror', e => errs.push(e.message.slice(0, 150)));
page.on('dialog', d => d.dismiss().catch(() => {}));
function log(tag, obj) { const r = { tag, ...obj }; fs.appendFileSync(OUT, JSON.stringify(r) + '\n'); console.log(tag, JSON.stringify(obj).slice(0, 600)); }

try {
  await page.goto(URL, { waitUntil: 'domcontentloaded', timeout: 60000 });
  await page.waitForFunction(() => !!document.querySelector('#rail button[data-k="hr"]'), null, { timeout: 30000 });
  await page.waitForTimeout(6000);
  await page.evaluate(() => document.querySelector('#rail button[data-k="hr"]').click());
  await sleep(2500);
  await page.evaluate(() => { const b = [...document.querySelectorAll('#sheetTabs button')].find(x => x.textContent.trim() === '员工档案'); if (b) b.click(); });
  await page.waitForFunction(() => document.querySelectorAll('#sheetBody .tabulator-row').length > 5, null, { timeout: 60000 });
  await sleep(3000);
  // 找到第一行员工姓名与月薪
  const target = await page.evaluate(() => {
    const row = document.querySelector('#sheetBody .tabulator-row');
    const cells = [...row.querySelectorAll('.tabulator-cell')].map(c => c.textContent.trim());
    return { name: cells[0], salary: cells[6] || '' };
  });
  log('TARGET', target);
  const raise = await page.evaluate(() => {
    const btn = [...document.querySelectorAll('#sheetBody button')].find(b => b.textContent.trim() === '加薪');
    if (!btn) return { found: false };
    btn.click();
    return { found: true };
  });
  await sleep(2000);
  const after = await page.evaluate(() => ({
    toast: [...document.querySelectorAll('.toast, [class*=toast]')].map(e => e.textContent.trim()).filter(Boolean).slice(-3),
    modal: !!document.querySelector('.modal.on, [class*=modal].on, .dlg.on, #modalWrap.on'),
    rowNow: (document.querySelector('#sheetBody .tabulator-row') || {}).textContent?.replace(/\s+/g, ' ').slice(0, 80) || '',
  }));
  log('RAISE_CLICK2', { ...raise, ...after });
  // 去审批中心查
  await page.evaluate(() => document.querySelector('#rail button[data-k="hq"]').click());
  await sleep(2000);
  await page.evaluate(() => { const b = [...document.querySelectorAll('#sheetTabs button')].find(x => x.textContent.trim().includes('审批中心')); if (b) b.click(); });
  await sleep(2000);
  const apprCheck = await page.evaluate((name) => {
    const cards = [...document.querySelectorAll('#apprList .miniCard')].map(c => c.textContent.replace(/\s+/g, ' ').slice(0, 150));
    const mine = cards.filter(c => c.includes('薪资调整') && c.includes(name));
    return { pend: cards.length, mine, salTotal: cards.filter(c => c.includes('薪资调整')).length };
  }, target.name);
  log('RAISE_APPR_CHECK2', apprCheck);
  log('ERRORS', { errs });
} catch (e) {
  console.log('[hr4] 异常：' + e.message.slice(0, 400));
} finally {
  await browser.close();
}
