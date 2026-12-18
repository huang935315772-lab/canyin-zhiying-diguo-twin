/* 靶向补测2：贷款申请/还款/存款/换基本户/薪酬核发——带填表、读现金与贷款余额 */
import { chromium } from 'playwright';
import fs from 'node:fs';
const URL = 'http://127.0.0.1:8896/twin.html';
const OUT = 'audit-bank2.jsonl';
const sleep = ms => new Promise(r => setTimeout(r, ms));
const browser = await chromium.launch({ channel: 'chromium', args: ['--no-sandbox', '--disable-dev-shm-usage'] });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
const errs = [];
page.on('pageerror', e => errs.push(e.message.slice(0, 150)));
page.on('dialog', d => d.dismiss().catch(() => {}));
function log(tag, obj) { const r = { tag, ...obj }; fs.appendFileSync(OUT, JSON.stringify(r) + '\n'); console.log(tag, JSON.stringify(obj).slice(0, 700)); }
const cash = () => page.evaluate(() => (document.querySelector('#stCash') || {}).textContent || '');
const modText = () => page.evaluate(() => (document.querySelector('#modBody') || {}).textContent || '');

async function openFinHome() {
  await page.evaluate(() => document.querySelector('#rail button[data-k="hq"]').click());
  await sleep(1500);
  await page.evaluate(() => { const dept = DEPTS.find(x => x.id === 'fin'); curDept = dept; renderSection('hq', ''); });
  await sleep(1500);
  await page.evaluate(() => { const b = [...document.querySelectorAll('#sheetBody .wbNav button')].find(x => x.textContent.trim() === '部门工作台'); if (b) b.click(); });
  await sleep(1200);
}
async function openMod(name) {
  await openFinHome();
  const ok = await page.evaluate((name) => {
    const b = [...document.querySelectorAll('#sheetBody [data-mod]')].find(x => x.textContent.trim() === name);
    if (!b) return false; b.click(); return true;
  }, name);
  await sleep(1500);
  return ok;
}
async function clickBankTab(tabName) {
  const ok = await page.evaluate((tabName) => {
    const b = [...document.querySelectorAll('#modBody button')].find(x => x.textContent.trim() === tabName);
    if (!b) return false; b.click(); return true;
  }, tabName);
  await sleep(1200);
  return ok;
}
async function listModButtons() {
  return await page.evaluate(() => {
    const mb = document.querySelector('#modBody');
    if (!mb) return { buttons: [], inputs: [], text: '' };
    return {
      buttons: [...mb.querySelectorAll('button')].filter(b => b.offsetParent !== null).map(b => b.textContent.trim().slice(0, 40)),
      inputs: [...mb.querySelectorAll('input, select')].map(i => (i.id || i.name || i.type) + '=' + String(i.value || '').slice(0, 25)),
      text: mb.textContent.replace(/\s+/g, ' ').slice(0, 900),
    };
  });
}
async function clickBtnByText(text, fill) {
  const before = { cash: await cash(), text: await modText() };
  const r = await page.evaluate(({ text, fill }) => {
    const mb = document.querySelector('#modBody');
    if (!mb) return { found: false };
    if (fill) {
      for (const [sel, v] of Object.entries(fill)) {
        const el = mb.querySelector(sel);
        if (el) { el.value = v; el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true })); }
      }
    }
    const b = [...mb.querySelectorAll('button')].find(x => x.textContent.trim().includes(text));
    if (!b) return { found: false };
    b.click();
    return { found: true };
  }, { text, fill });
  await sleep(1500);
  const after = { cash: await cash(), text: await modText() };
  return { ...r, before, after };
}

try {
  await page.goto(URL, { waitUntil: 'domcontentloaded', timeout: 60000 });
  await page.waitForFunction(() => !!document.querySelector('#rail button[data-k="hq"]'), null, { timeout: 30000 });
  await page.waitForTimeout(5000);
  console.log('VERSION:', await page.evaluate(() => window.TWIN_GAME_VERSION));

  // ---- 1) 薪酬核发：点前/点后全文 + 现金 ----
  await openMod('薪酬与五险一金核发');
  log('PAYROLL_BEFORE', { ...(await listModButtons()), cash: await cash() });
  const pr = await clickBtnByText('提前核发本月薪酬');
  log('PAYROLL_CLICK', pr);

  // ---- 2) 银行与融资 → 贷款页：列出全部按钮/输入，逐个点 ----
  await openMod('银行与融资');
  log('BANK_HOME', await listModButtons());
  log('BANK_TAB_LOAN', { ok: await clickBankTab('贷款'), ...(await listModButtons()) });
  // 贷款页内按钮逐个点（先填金额类输入的默认值不动，只点按钮；申请类按钮如需金额，单独处理）
  const loanBtns = (await listModButtons()).buttons;
  for (const b of loanBtns) {
    if (/今日行情|存款|贷款|企业信用/.test(b)) continue; // tab 切换已测
    const r = await clickBtnByText(b);
    log('LOAN_BTN', { btn: b, ...r });
  }

  // ---- 3) 存款页 ----
  await openMod('银行与融资');
  log('BANK_TAB_DEPOSIT', { ok: await clickBankTab('存款'), ...(await listModButtons()) });
  const depBtns = (await listModButtons()).buttons;
  for (const b of depBtns) {
    if (/今日行情|存款|贷款|企业信用/.test(b)) continue;
    const r = await clickBtnByText(b);
    log('DEPOSIT_BTN', { btn: b, ...r });
  }

  // ---- 4) 更换基本户：先把下拉改成建设银行再点 ----
  await openMod('银行与融资');
  const chg = await page.evaluate(() => {
    const mb = document.querySelector('#modBody');
    const sel = mb.querySelector('#bkMainBank');
    if (!sel) return { sel: false };
    sel.value = 'ccb';
    sel.dispatchEvent(new Event('change', { bubbles: true }));
    const b = [...mb.querySelectorAll('button')].find(x => x.textContent.trim() === '更换基本户');
    if (!b) return { sel: true, btn: false };
    const before = mb.textContent;
    b.click();
    return { sel: true, btn: true, beforeLen: before.length };
  });
  await sleep(1500);
  log('CHANGE_MAIN_BANK', { ...chg, after: await listModButtons(), cash: await cash() });

  // ---- 5) 资本市场 → 银行与资产管理 ----
  await page.evaluate(() => document.querySelector('#rail button[data-k="capital"]').click());
  await sleep(2000);
  const capBtn = await page.evaluate(() => {
    const b = [...document.querySelectorAll('#sheetBody button')].find(x => x.textContent.trim() === '银行与资产管理');
    if (!b) return false; b.click(); return true;
  });
  await sleep(1500);
  const capInfo = await page.evaluate(() => ({
    buttons: [...document.querySelectorAll('#sheetBody button')].filter(b => b.offsetParent !== null).map(b => b.textContent.trim().slice(0, 30)).slice(0, 40),
    text: (document.querySelector('#sheetBody') || {}).textContent.replace(/\s+/g, ' ').slice(0, 800)
  }));
  log('CAPITAL_BANK', { clicked: capBtn, ...capInfo });
  log('ERRORS', { errs });
} catch (e) {
  console.log('[bank2] 异常：' + e.message.slice(0, 400));
} finally {
  await browser.close();
}
