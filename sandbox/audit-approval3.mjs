/* 补测2：审批执行/重提——改 #afStatus 筛选后找卡片（上一轮漏了筛选是 select 不是按钮） */
import { chromium } from 'playwright';
import fs from 'node:fs';
const URL = 'http://127.0.0.1:8896/twin.html';
const OUT = 'audit-approval3.jsonl';
const sleep = ms => new Promise(r => setTimeout(r, ms));
const browser = await chromium.launch({ channel: 'chromium', args: ['--no-sandbox', '--disable-dev-shm-usage'] });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
const errs = [];
page.on('pageerror', e => errs.push(e.message.slice(0, 150)));
page.on('dialog', d => d.dismiss().catch(() => {}));
function log(tag, obj) { const r = { tag, ...obj }; fs.appendFileSync(OUT, JSON.stringify(r) + '\n'); console.log(tag, JSON.stringify(obj).slice(0, 700)); }
const cash = () => page.evaluate(() => (document.querySelector('#stCash') || {}).textContent || '');
async function openAppr() {
  await page.evaluate(() => document.querySelector('#rail button[data-k="hq"]').click());
  await sleep(2500);
  await page.evaluate(() => { const b = [...document.querySelectorAll('#sheetTabs button')].find(x => x.textContent.trim().includes('审批中心')); if (b) b.click(); });
  await sleep(2000);
}
async function budget() {
  return await page.evaluate(() => {
    const B = document.querySelector('#sheetBody');
    const m = (B.textContent.match(/预算占用合计¥[\d,]+/) || [''])[0];
    const kpi = [...B.querySelectorAll('.kpiRow *')].map(e => e.textContent.trim()).filter(Boolean).slice(0, 8);
    return { budget: m, kpi };
  });
}
async function setStatusFilter(v) {
  return await page.evaluate((v) => {
    const sel = document.querySelector('#afStatus');
    if (!sel) return { found: false };
    sel.value = v;
    sel.dispatchEvent(new Event('change', { bubbles: true }));
    return { found: true, options: [...sel.options].map(o => o.value) };
  }, v);
}
async function locate(no) {
  return await page.evaluate((no) => {
    const card = [...document.querySelectorAll('#apprList .miniCard')].find(x => x.textContent.includes(no));
    if (!card) return { found: false };
    return { found: true, ctx: card.textContent.replace(/\s+/g, ' ').slice(0, 320),
      btns: [...card.querySelectorAll('button')].map(b => b.textContent.trim()) };
  }, no);
}
async function submitAppr(title, amt) {
  await page.evaluate(({ title, amt }) => {
    const set = (sel, v) => { const el = document.querySelector(sel); if (!el) return false; el.value = v; el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true })); return true; };
    set('#naType', '采购申请'); set('#naDept', '供应链中心');
    set('#naWho', '审计测试员'); set('#naAmt', String(amt));
    set('#naTitle', title); set('#naDetail', '审计全链路测试3');
    document.querySelector('#naGo').click();
  }, { title, amt });
  await sleep(1500);
  return await page.evaluate((title) => {
    const c = [...document.querySelectorAll('#apprList .miniCard')].find(x => x.textContent.includes(title));
    const m = c ? c.textContent.match(/SP-2026-\d+/) : null;
    return m ? m[0] : null;
  }, title);
}
async function actOn(no, action, opinion) {
  return await page.evaluate(({ no, action, opinion }) => {
    const card = [...document.querySelectorAll('#apprList .miniCard')].find(x => x.textContent.includes(no));
    if (!card) return { found: false };
    const btn = card.querySelector(`[data-${action}]`);
    if (!btn) return { found: true, btn: false };
    const id = btn.dataset[action];
    if (opinion) { const inp = card.querySelector('#op' + id); if (inp) { inp.value = opinion; inp.dispatchEvent(new Event('input', { bubbles: true })); } }
    btn.click();
    return { found: true, btn: true };
  }, { no, action, opinion });
}

try {
  await page.goto(URL, { waitUntil: 'domcontentloaded', timeout: 60000 });
  await page.waitForFunction(() => !!document.querySelector('#rail button[data-k="hq"]'), null, { timeout: 30000 });
  await page.waitForTimeout(5000);
  console.log('VERSION:', await page.evaluate(() => window.TWIN_GAME_VERSION));
  await openAppr();
  log('BUDGET_INIT', { ...(await budget()), cash: await cash() });

  // A: 提交 ¥10,000 → 两级批准 → 筛选“已批准”→ 执行
  const noA = await submitAppr('审计测试采购A3', 10000);
  log('SUBMIT_A3', { no: noA, ...(await budget()) });
  if (noA) {
    log('APPROVE_A3_L1', await actOn(noA, 'ok'));
    await sleep(1200);
    log('APPROVE_A3_L2', await actOn(noA, 'ok'));
    await sleep(1200);
    log('BUDGET_AFTER_APPROVE', { ...(await budget()), cash: await cash() });
    log('SET_FILTER_APPROVED', await setStatusFilter('已批准'));
    await sleep(1500);
    log('LOCATE_A_APPROVED', await locate(noA));
    const c0 = await cash();
    const b0 = await budget();
    log('EXEC_A3', { ...(await actOn(noA, 'ex')), cashBefore: c0, cashAfter: await cash() });
    await sleep(1500);
    log('BUDGET_AFTER_EXEC', { before: b0, after: await budget(), cash: await cash() });
    log('LOCATE_A_AFTER_EXEC', await locate(noA));
    // 再切到“已执行”看它是否在那
    log('SET_FILTER_EXECUTED', await setStatusFilter('已执行'));
    await sleep(1500);
    log('LOCATE_A_EXECUTED', await locate(noA));
  }

  // C: 提交 ¥5,000 → 退回 → 筛选“退回修改”→ 重新提交
  await setStatusFilter('待审批');
  await sleep(1200);
  const noC = await submitAppr('审计测试采购C3', 5000);
  log('SUBMIT_C3', { no: noC });
  if (noC) {
    log('RETURN_C3', await actOn(noC, 'rt', '请补充三家比价'));
    await sleep(1200);
    log('SET_FILTER_RETURNED', await setStatusFilter('退回修改'));
    await sleep(1500);
    log('LOCATE_C_RETURNED', await locate(noC));
    log('RESUBMIT_C3', await actOn(noC, 'rs'));
    await sleep(1500);
    await setStatusFilter('待审批');
    await sleep(1500);
    log('LOCATE_C_BACK_PENDING', await locate(noC));
  }
  log('ERRORS', { errs });
} catch (e) {
  console.log('[approval3] 异常：' + e.message.slice(0, 400));
} finally {
  await browser.close();
}
