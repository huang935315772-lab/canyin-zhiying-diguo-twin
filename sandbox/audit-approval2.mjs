/* 补测：审批 A 单全批准后去哪了（执行入口在哪、是否真扣款）+ C 退回后重提入口 */
import { chromium } from 'playwright';
import fs from 'node:fs';
const URL = 'http://127.0.0.1:8896/twin.html';
const OUT = 'audit-approval2.jsonl';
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
// 全页搜单号，返回所在区域与前后文
async function locate(no) {
  return await page.evaluate((no) => {
    const body = document.querySelector('#sheetBody') || document.body;
    const txt = body.textContent || '';
    const idx = txt.indexOf(no);
    if (idx < 0) return { found: false };
    // 找到卡片与它上面的按钮
    const card = [...document.querySelectorAll('.miniCard')].find(x => x.textContent.includes(no));
    const btns = card ? [...card.querySelectorAll('button')].map(b => (b.textContent.trim() || b.dataset ? b.textContent.trim() : '') + Object.keys(b.dataset).map(k => '[data-' + k + ']').join('')).filter(Boolean) : [];
    return { found: true, ctx: txt.slice(Math.max(0, idx - 60), idx + 260).replace(/\s+/g, ' '), btns,
      section: (document.querySelector('#sheetSub') || {}).textContent || '' };
  }, no);
}
async function apprTabs() {
  return await page.evaluate(() => {
    const body = document.querySelector('#sheetBody');
    return {
      sheetTabs: [...document.querySelectorAll('#sheetTabs button')].map(b => b.textContent.trim()),
      // 审批区内的筛选/页签按钮
      filters: [...body.querySelectorAll('button')].filter(b => b.offsetParent !== null).map(b => b.textContent.trim()).filter(t => /待审批|已批准|已执行|已驳回|已退回|全部|我的/.test(t)),
      budget: (body.textContent.match(/预算占用合计[^¥]*¥[\d,]+/) || [''])[0],
    };
  });
}
async function submitAppr(title, amt) {
  await page.evaluate(({ title, amt }) => {
    const set = (sel, v) => { const el = document.querySelector(sel); if (!el) return false; el.value = v; el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true })); return true; };
    set('#naType', '采购申请'); set('#naDept', '供应链中心');
    set('#naWho', '审计测试员'); set('#naAmt', String(amt));
    set('#naTitle', title); set('#naDetail', '审计全链路测试2');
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
    const card = [...document.querySelectorAll('#apprList .miniCard, .miniCard')].find(x => x.textContent.includes(no));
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
  log('TABS', await apprTabs());
  // A: 提交 ¥10,000 → 两级批准
  const noA = await submitAppr('审计测试采购A2', 10000);
  log('SUBMIT_A2', { no: noA, cash: await cash() });
  if (noA) {
    log('APPROVE_A2_L1', await actOn(noA, 'ok'));
    await sleep(1500);
    log('APPROVE_A2_L2', await actOn(noA, 'ok'));
    await sleep(1500);
    log('LOCATE_A_AFTER_APPROVE', await locate(noA));
    log('TABS_AFTER', await apprTabs());
    // 若卡片上有执行按钮就点
    const c0 = await cash();
    const ex = await actOn(noA, 'ex');
    log('EXEC_A2', { ...ex, cashBefore: c0, cashAfter: await cash() });
    await sleep(1500);
    log('LOCATE_A_AFTER_EXEC', await locate(noA));
    log('BUDGET_AFTER_A', await apprTabs());
  }
  // C: 提交 ¥5,000 → 退回 → 找重提入口
  const noC = await submitAppr('审计测试采购C2', 5000);
  log('SUBMIT_C2', { no: noC });
  if (noC) {
    log('RETURN_C2', await actOn(noC, 'rt', '请补充三家比价'));
    await sleep(1500);
    log('LOCATE_C_AFTER_RETURN', await locate(noC));
    // 找 data-rs 重提按钮（全页）
    const rs = await page.evaluate((no) => {
      const card = [...document.querySelectorAll('.miniCard')].find(x => x.textContent.includes(no));
      if (!card) return { found: false };
      const btn = card.querySelector('[data-rs]');
      if (!btn) return { found: true, btn: false, cardBtns: [...card.querySelectorAll('button')].map(b => b.textContent.trim()) };
      btn.click(); return { found: true, btn: true };
    }, noC);
    await sleep(1500);
    log('RESUBMIT_C2', { ...rs, locate: await locate(noC) });
  }
  log('ERRORS', { errs });
} catch (e) {
  console.log('[approval2] 异常：' + e.message.slice(0, 400));
} finally {
  await browser.close();
}
