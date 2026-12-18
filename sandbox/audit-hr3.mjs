/* 收尾探针：员工档案点人名（openProfile？）+ 行内加薪是否真生成调薪审批 */
import { chromium } from 'playwright';
import fs from 'node:fs';
const URL = 'http://127.0.0.1:8896/twin.html';
const OUT = 'audit-hr3.jsonl';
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
  console.log('VERSION:', await page.evaluate(() => window.TWIN_GAME_VERSION));
  await page.evaluate(() => document.querySelector('#rail button[data-k="hr"]').click());
  await sleep(2500);
  await page.evaluate(() => { const b = [...document.querySelectorAll('#sheetTabs button')].find(x => x.textContent.trim() === '员工档案'); if (b) b.click(); });
  try {
    await page.waitForFunction(() => document.querySelectorAll('#sheetBody .tabulator-row').length > 5, null, { timeout: 60000 });
    console.log('ROWS_READY');
  } catch (e) { console.log('ROWS_TIMEOUT'); }

  // 1) 点第一行姓名格
  const nameClick = await page.evaluate(() => {
    const row = document.querySelector('#sheetBody .tabulator-row');
    if (!row) return { found: false };
    const cell = row.querySelector('.tabulator-cell');
    const name = row.textContent.replace(/\s+/g, ' ').slice(0, 40);
    cell.click();
    return { found: true, name };
  });
  await sleep(1500);
  const modalInfo = await page.evaluate(() => ({
    modal: !!document.querySelector('.modal.on, [class*=modal].on, .dlg.on, #modalWrap.on, .popup.on'),
    modalText: (document.querySelector('.modal.on, #modalWrap.on, .dlg.on, .popup.on') || {}).textContent?.replace(/\s+/g, ' ').slice(0, 250) || '',
    toast: [...document.querySelectorAll('.toast, [class*=toast]')].map(e => e.textContent.trim()).filter(Boolean).slice(-2),
  }));
  log('NAME_CLICK', { ...nameClick, ...modalInfo });
  await page.evaluate(() => { const c = document.querySelector('.modal.on [class*=close], #modalWrap.on [class*=close], .dlg.on [class*=close], .popup.on [class*=close]'); if (c) c.click(); }).catch(() => {});
  await sleep(600);

  // 2) 点第一行“加薪”，再去审批中心查是否多了调薪审批
  const pendBefore = await page.evaluate(() => (document.body.textContent.match(/待审批(\d+) 件/) || [])[1] || null);
  const raise = await page.evaluate(() => {
    const row = document.querySelector('#sheetBody .tabulator-row');
    if (!row) return { found: false };
    const btn = [...row.querySelectorAll('button')].find(b => b.textContent.trim() === '加薪');
    if (!btn) return { found: false };
    const name = row.textContent.replace(/\s+/g, ' ').slice(0, 20);
    const salBefore = row.textContent.match(/¥[\d,]+/)?.[0] || '';
    btn.click();
    return { found: true, name, salBefore };
  });
  await sleep(1500);
  const raiseAfter = await page.evaluate(() => ({
    toast: [...document.querySelectorAll('.toast, [class*=toast]')].map(e => e.textContent.trim()).filter(Boolean).slice(-2),
    modal: !!document.querySelector('.modal.on, [class*=modal].on, .dlg.on, #modalWrap.on'),
  }));
  log('RAISE_CLICK', { ...raise, ...raiseAfter });
  // 去审批中心查
  await page.evaluate(() => { const b = [...document.querySelectorAll('#sheetTabs button')].find(x => x.textContent.trim().includes('审批中心')); if (b) b.click(); }).catch(() => {});
  await page.evaluate(() => document.querySelector('#rail button[data-k="hq"]').click());
  await sleep(2000);
  await page.evaluate(() => { const b = [...document.querySelectorAll('#sheetTabs button')].find(x => x.textContent.trim().includes('审批中心')); if (b) b.click(); });
  await sleep(2000);
  const apprCheck = await page.evaluate(() => {
    const txt = (document.querySelector('#sheetBody') || {}).textContent || '';
    const m = txt.match(/待审批(\d+) 件/);
    const salAppr = (txt.match(/.{0,30}(调薪|加薪|薪资调整).{0,40}/g) || []).slice(0, 3);
    return { pend: m ? +m[1] : null, salAppr };
  });
  log('RAISE_APPR_CHECK', { pendBefore, ...apprCheck });
  log('ERRORS', { errs });
} catch (e) {
  console.log('[hr3] 异常：' + e.message.slice(0, 400));
} finally {
  await browser.close();
}
