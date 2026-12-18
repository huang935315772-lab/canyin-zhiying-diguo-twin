/* 靶向补测3：申请贷款（默认 ¥20 万工行经营贷）→ 到账/审批？→ 还款入口 */
import { chromium } from 'playwright';
import fs from 'node:fs';
const URL = 'http://127.0.0.1:8896/twin.html';
const OUT = 'audit-loan.jsonl';
const sleep = ms => new Promise(r => setTimeout(r, ms));
const browser = await chromium.launch({ channel: 'chromium', args: ['--no-sandbox', '--disable-dev-shm-usage'] });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
const errs = [];
page.on('pageerror', e => errs.push(e.message.slice(0, 150)));
page.on('dialog', d => d.dismiss().catch(() => {}));
function log(tag, obj) { const r = { tag, ...obj }; fs.appendFileSync(OUT, JSON.stringify(r) + '\n'); console.log(tag, JSON.stringify(obj).slice(0, 800)); }
const cash = () => page.evaluate(() => (document.querySelector('#stCash') || {}).textContent || '');
const modText = () => page.evaluate(() => (document.querySelector('#modBody') || {}).textContent.replace(/\s+/g, ' ').slice(0, 1500));
const modBtns = () => page.evaluate(() => [...document.querySelectorAll('#modBody button')].filter(b => b.offsetParent !== null).map(b => b.textContent.trim().slice(0, 40)));

try {
  await page.goto(URL, { waitUntil: 'domcontentloaded', timeout: 60000 });
  await page.waitForFunction(() => !!document.querySelector('#rail button[data-k="hq"]'), null, { timeout: 30000 });
  await page.waitForTimeout(5000);
  console.log('VERSION:', await page.evaluate(() => window.TWIN_GAME_VERSION));
  await page.evaluate(() => document.querySelector('#rail button[data-k="hq"]').click());
  await sleep(1500);
  await page.evaluate(() => { const dept = DEPTS.find(x => x.id === 'fin'); curDept = dept; renderSection('hq', ''); });
  await sleep(1500);
  await page.evaluate(() => { const b = [...document.querySelectorAll('#sheetBody .wbNav button')].find(x => x.textContent.trim() === '部门工作台'); if (b) b.click(); });
  await sleep(1200);
  await page.evaluate(() => { const b = [...document.querySelectorAll('#sheetBody [data-mod]')].find(x => x.textContent.trim() === '银行与融资'); if (b) b.click(); });
  await sleep(1500);
  await page.evaluate(() => { const b = [...document.querySelectorAll('#modBody button')].find(x => x.textContent.trim() === '贷款'); if (b) b.click(); });
  await sleep(1500);
  log('LOAN_BEFORE', { cash: await cash(), btns: await modBtns(), text: await modText() });
  // 点“申请贷款”（默认表单：工行/经营贷/固定/365天/¥200,000）
  const c0 = await cash();
  const apply = await page.evaluate(() => {
    const mb = document.querySelector('#modBody');
    const b = [...mb.querySelectorAll('button')].find(x => x.textContent.trim() === '申请贷款');
    if (!b) return { found: false };
    b.click(); return { found: true };
  });
  await sleep(2000);
  log('LOAN_APPLY', { ...apply, cashBefore: c0, cashAfter: await cash(), btns: await modBtns(), text: await modText() });
  // 还款入口：找“还款/提前还款/还本/还息”按钮
  const repayBtns = (await modBtns()).filter(t => /还款|还本|还息|结清/.test(t));
  log('REPAY_BTNS', { repayBtns });
  for (const rb of repayBtns) {
    const cb = await cash();
    const r = await page.evaluate((rb) => {
      const mb = document.querySelector('#modBody');
      const b = [...mb.querySelectorAll('button')].find(x => x.textContent.trim().includes(rb));
      if (!b) return { found: false };
      b.click(); return { found: true };
    }, rb);
    await sleep(2000);
    log('REPAY_CLICK', { btn: rb, ...r, cashBefore: cb, cashAfter: await cash(), text: await modText() });
  }
  // 贷款是否进了审批中心？（有的贷款要审批）
  await page.evaluate(() => { const b = [...document.querySelectorAll('#sheetTabs button')].find(x => x.textContent.trim().includes('审批中心')); if (b) b.click(); });
  await sleep(2000);
  const appr = await page.evaluate(() => {
    const txt = (document.querySelector('#sheetBody') || {}).textContent || '';
    return { hasLoanAppr: /贷款/.test(txt), snippet: (txt.match(/.{0,40}贷款.{0,60}/) || [''])[0] };
  });
  log('LOAN_IN_APPROVAL', appr);
  log('ERRORS', { errs });
} catch (e) {
  console.log('[loan] 异常：' + e.message.slice(0, 400));
} finally {
  await browser.close();
}
