/* 精确复核：更新进度看百分比数字 / CEO 模块按钮看视图切换 / 扩编看审批中心 */
import { chromium } from 'playwright';
import fs from 'node:fs';
const URL = 'http://127.0.0.1:8896/twin.html';
const OUT = 'audit-verify2.jsonl';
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
const bodyTxt = () => page.evaluate(() => (document.querySelector('#sheetBody') || {}).textContent.replace(/\s+/g, ' '));

try {
  await page.goto(URL, { waitUntil: 'domcontentloaded', timeout: 60000 });
  await page.waitForFunction(() => !!document.querySelector('#rail button[data-k="hq"]'), null, { timeout: 30000 });
  await page.waitForTimeout(6000);

  // 1) 更新进度：读进度条数字前后
  await enterDept('ops');
  await clickWbNav('项目管理');
  await sleep(1500);
  const progBefore = await page.evaluate(() => {
    const rows = [...document.querySelectorAll('#sheetBody [style*=width], #sheetBody .prog, #sheetBody progress')].map(e => e.style.width || e.value || e.textContent.trim());
    return { text: (document.querySelector('#sheetBody') || {}).textContent.replace(/\s+/g, ' ').slice(0, 400), bars: rows.slice(0, 6) };
  });
  await page.evaluate(() => { const b = [...document.querySelectorAll('#sheetBody button')].find(x => x.textContent.trim() === '更新进度'); if (b) b.click(); });
  await sleep(1500);
  const progAfter = await page.evaluate(() => ({
    text: (document.querySelector('#sheetBody') || {}).textContent.replace(/\s+/g, ' ').slice(0, 400),
    bars: [...document.querySelectorAll('#sheetBody [style*=width], #sheetBody .prog, #sheetBody progress')].map(e => e.style.width || e.value || e.textContent.trim()).slice(0, 6),
  }));
  log('PROG_CHECK', { before: progBefore, after: progAfter });

  // 2) CEO 模块按钮：点后读视图标题/第一屏
  await enterDept('ceo');
  await clickWbNav('部门工作台');
  await sleep(1500);
  const homeHead = await bodyTxt();
  await page.evaluate(() => { const b = [...document.querySelectorAll('#sheetBody button')].find(x => x.textContent.trim() === 'CEO 经营指挥中枢'); if (b) b.click(); });
  await sleep(1500);
  const modHead = await bodyTxt();
  log('CEO_MOD_CHECK', { homeLen: homeHead.length, modLen: modHead.length, homeHead: homeHead.slice(0, 150), modHead: modHead.slice(0, 300) });

  // 3) 扩编 +2：点后去审批中心查新单
  await page.evaluate(() => document.querySelector('#rail button[data-k="hr"]').click());
  await sleep(2500);
  await page.evaluate(() => { const b = [...document.querySelectorAll('#sheetTabs button')].find(x => x.textContent.trim() === '组织编制'); if (b) b.click(); });
  await sleep(2500);
  const exp = await page.evaluate(() => {
    const btn = [...document.querySelectorAll('#sheetBody button')].find(b => b.textContent.trim() === '扩编 +2');
    if (!btn) return { found: false };
    btn.click(); return { found: true };
  });
  await sleep(1500);
  const expAfter = await page.evaluate(() => ({
    toast: [...document.querySelectorAll('.toast, [class*=toast]')].map(e => e.textContent.trim()).filter(Boolean).slice(-2),
  }));
  log('EXPAND_CLICK2', { ...exp, ...expAfter });
  await page.evaluate(() => document.querySelector('#rail button[data-k="hq"]').click());
  await sleep(2000);
  await page.evaluate(() => { const b = [...document.querySelectorAll('#sheetTabs button')].find(x => x.textContent.trim().includes('审批中心')); if (b) b.click(); });
  await sleep(2000);
  const apprCheck = await page.evaluate(() => {
    const cards = [...document.querySelectorAll('#apprList .miniCard')].map(c => c.textContent.replace(/\s+/g, ' ').slice(0, 130));
    return { pend: cards.length, expandCards: cards.filter(c => /扩编|编制/.test(c)) };
  });
  log('EXPAND_APPR_CHECK', apprCheck);
  log('ERRORS', { errs });
} catch (e) {
  console.log('[verify2] 异常：' + e.message.slice(0, 400));
} finally {
  await browser.close();
}
