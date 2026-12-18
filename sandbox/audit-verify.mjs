/* 核实：工作台 home 模块按钮 / 更新进度 / 工作台内批准 是否真无反应（扫测疑似A级复核） */
import { chromium } from 'playwright';
import fs from 'node:fs';
const URL = 'http://127.0.0.1:8896/twin.html';
const OUT = 'audit-verify.jsonl';
const sleep = ms => new Promise(r => setTimeout(r, ms));
const browser = await chromium.launch({ channel: 'chromium', args: ['--no-sandbox', '--disable-dev-shm-usage'] });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
const errs = [];
page.on('pageerror', e => errs.push(e.message.slice(0, 150)));
page.on('dialog', d => d.dismiss().catch(() => {}));
function log(tag, obj) { const r = { tag, ...obj }; fs.appendFileSync(OUT, JSON.stringify(r) + '\n'); console.log(tag, JSON.stringify(obj).slice(0, 600)); }
async function enterDept(deptId) {
  await page.evaluate(() => document.querySelector('#rail button[data-k="hq"]').click());
  await sleep(2000);
  await page.evaluate((deptId) => { const dept = DEPTS.find(x => x.id === deptId); curDept = dept; renderSection('hq', ''); }, deptId);
  await sleep(2500);
}
async function clickWbNav(name) {
  return await page.evaluate((name) => {
    const b = [...document.querySelectorAll('#sheetBody .wbNav button')].find(x => x.textContent.trim() === name);
    if (!b) return false; b.click(); return true;
  }, name);
}
async function clickBtn(text) {
  const before = await page.evaluate(() => (document.querySelector('#sheetBody') || {}).textContent.length);
  const r = await page.evaluate((text) => {
    const b = [...document.querySelectorAll('#sheetBody button')].find(x => x.textContent.trim() === text);
    if (!b) return { found: false };
    b.click(); return { found: true, hasHandler: !!b.onclick };
  }, text);
  await sleep(1500);
  const after = await page.evaluate(() => ({
    len: (document.querySelector('#sheetBody') || {}).textContent.length,
    head: (document.querySelector('#sheetBody') || {}).textContent.replace(/\s+/g, ' ').slice(0, 120),
    toast: [...document.querySelectorAll('.toast, [class*=toast]')].map(e => e.textContent.trim()).filter(Boolean).slice(-2),
    modal: !!document.querySelector('.modal.on, [class*=modal].on, .dlg.on, #modalWrap.on'),
  }));
  return { ...r, lenBefore: before, ...after };
}

try {
  await page.goto(URL, { waitUntil: 'domcontentloaded', timeout: 60000 });
  await page.waitForFunction(() => !!document.querySelector('#rail button[data-k="hq"]'), null, { timeout: 30000 });
  await page.waitForTimeout(6000);
  console.log('VERSION:', await page.evaluate(() => window.TWIN_GAME_VERSION));

  // 1) CEO 工作台 home → “CEO 经营指挥中枢”模块按钮
  await enterDept('ceo');
  await clickWbNav('部门工作台');
  await sleep(1500);
  log('CEO_MODULE', await clickBtn('CEO 经营指挥中枢'));

  // 2) 运营中心 → 项目管理 → “更新进度”
  await enterDept('ops');
  await clickWbNav('项目管理');
  await sleep(1500);
  const projInv = await page.evaluate(() => ({
    btns: [...document.querySelectorAll('#sheetBody button')].filter(b => b.offsetParent !== null).map(b => b.textContent.trim().slice(0, 30)),
    prog: ((document.querySelector('#sheetBody') || {}).textContent.match(/\d+%/g) || []).slice(0, 8),
  }));
  log('PROJ_INV', projInv);
  log('PROJ_UPDATE', await clickBtn('更新进度'));

  // 3) 运营中心 → 审批管理 → “批准”
  await clickWbNav('审批管理');
  await sleep(1500);
  const apprInv = await page.evaluate(() => ({
    btns: [...document.querySelectorAll('#sheetBody button')].filter(b => b.offsetParent !== null).map(b => b.textContent.trim().slice(0, 30)).slice(0, 10),
    pend: ((document.querySelector('#sheetBody') || {}).textContent.match(/待审批\d+/) || [''])[0],
  }));
  log('APPR_INV', apprInv);
  log('WB_APPROVE', await clickBtn('批准'));

  // 4) 人力 → 组织编制 → “扩编 +2”
  await page.evaluate(() => document.querySelector('#rail button[data-k="hr"]').click());
  await sleep(2500);
  await page.evaluate(() => { const b = [...document.querySelectorAll('#sheetTabs button')].find(x => x.textContent.trim() === '组织编制'); if (b) b.click(); });
  await sleep(2500);
  log('EXPAND', await clickBtn('扩编 +2'));
  log('ERRORS', { errs });
} catch (e) {
  console.log('[verify] 异常：' + e.message.slice(0, 400));
} finally {
  await browser.close();
}
