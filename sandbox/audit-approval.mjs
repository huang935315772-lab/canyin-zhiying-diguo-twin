/* 靶向补测：审批流全链路（带填表）——提交→多级批准→执行付款→驳回→退回→重提 */
import { chromium } from 'playwright';
import fs from 'node:fs';
const URL = 'http://127.0.0.1:8896/twin.html';
const OUT = 'audit-approval.jsonl';
const sleep = ms => new Promise(r => setTimeout(r, ms));
const browser = await chromium.launch({ channel: 'chromium', args: ['--no-sandbox', '--disable-dev-shm-usage'] });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
const errs = [];
page.on('pageerror', e => errs.push(e.message.slice(0, 150)));
page.on('dialog', d => d.dismiss().catch(() => {}));
function log(tag, obj) { const r = { tag, ...obj }; fs.appendFileSync(OUT, JSON.stringify(r) + '\n'); console.log(tag, JSON.stringify(obj).slice(0, 500)); }
const cash = () => page.evaluate(() => (document.querySelector('#stCash') || {}).textContent || '');
// 读审批中心 KPI 与指定编号审批的状态
async function apprState(no) {
  return await page.evaluate((no) => {
    const txt = document.body.textContent || '';
    const m = txt.match(/待审批(\d+) 件/);
    const cards = [...document.querySelectorAll('#apprList .miniCard')].map(c => c.textContent.replace(/\s+/g, ' ').slice(0, 120));
    const mine = no ? cards.find(c => c.includes(no)) : null;
    return { pend: m ? +m[1] : null, total: cards.length, mine };
  }, no);
}
async function openAppr() {
  await page.evaluate(() => document.querySelector('#rail button[data-k="hq"]').click());
  await sleep(2500);
  await page.evaluate(() => { const b = [...document.querySelectorAll('#sheetTabs button')].find(x => x.textContent.trim().includes('审批中心')); if (b) b.click(); });
  await sleep(2000);
}
async function submitAppr(title, amt) {
  const before = await apprState();
  await page.evaluate(({ title, amt }) => {
    const set = (sel, v) => { const el = document.querySelector(sel); if (!el) return false; el.value = v; el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true })); return true; };
    set('#naType', '采购申请'); set('#naDept', '供应链中心');
    set('#naWho', '审计测试员'); set('#naAmt', String(amt));
    set('#naTitle', title); set('#naDetail', '审计全链路测试');
    document.querySelector('#naGo').click();
  }, { title, amt });
  await sleep(1500);
  const after = await apprState();
  // 找到新单号
  const no = await page.evaluate((title) => {
    const c = [...document.querySelectorAll('#apprList .miniCard')].find(x => x.textContent.includes(title));
    const m = c ? c.textContent.match(/SP-2026-\d+/) : null;
    return m ? m[0] : null;
  }, title);
  return { before, after, no };
}
async function actOn(no, action, opinion) {
  // action: ok/no/rt/ex ; opinion 填入对应输入框
  const r = await page.evaluate(({ no, action, opinion }) => {
    const card = [...document.querySelectorAll('#apprList .miniCard')].find(x => x.textContent.includes(no));
    if (!card) return { found: false };
    const btn = card.querySelector(`[data-${action}]`);
    if (!btn) return { found: true, btn: false, status: card.textContent.slice(0, 80) };
    const id = btn.dataset[action];
    if (opinion) { const inp = card.querySelector('#op' + id); if (inp) { inp.value = opinion; inp.dispatchEvent(new Event('input', { bubbles: true })); } }
    btn.click();
    return { found: true, btn: true };
  }, { no, action, opinion });
  await sleep(1500);
  const st = await apprState(no);
  return { ...r, state: st };
}
try {
  await page.goto(URL, { waitUntil: 'domcontentloaded', timeout: 60000 });
  await page.waitForFunction(() => !!document.querySelector('#rail button[data-k="hq"]'), null, { timeout: 30000 });
  await page.waitForTimeout(5000);
  console.log('VERSION:', await page.evaluate(() => window.TWIN_GAME_VERSION));
  await openAppr();
  const init = await apprState();
  log('INIT', { ...init, cash: await cash() });

  // 1) 空表单提交应被拦
  await page.evaluate(() => document.querySelector('#naGo').click());
  await sleep(1000);
  log('SUBMIT_EMPTY', await apprState());

  // 2) 提交 A：¥10,000 采购（两级）→ 逐级批准 → 执行付款（走真实现金）
  const A = await submitAppr('审计测试采购A', 10000);
  log('SUBMIT_A', { ...A, cash: await cash() });
  if (A.no) {
    const a1 = await actOn(A.no, 'ok');
    log('APPROVE_A_L1', a1);
    const a2 = await actOn(A.no, 'ok');
    log('APPROVE_A_L2', a2);
    const cashBefore = await cash();
    const ex = await actOn(A.no, 'ex');
    log('EXEC_A', { ...ex, cashBefore, cashAfter: await cash() });
  }

  // 3) 提交 B：驳回（先空意见应被拦，再填意见驳回，预算应释放）
  const B = await submitAppr('审计测试采购B', 20000);
  log('SUBMIT_B', B);
  if (B.no) {
    const r0 = await actOn(B.no, 'no', '');
    log('REJECT_B_EMPTY_OPINION', r0);
    const r1 = await actOn(B.no, 'no', '价格偏高，暂缓采购');
    log('REJECT_B_WITH_OPINION', { ...r1, cash: await cash() });
  }

  // 4) 提交 C：退回修改 → 重新提交 → 回到待审批
  const C = await submitAppr('审计测试采购C', 5000);
  log('SUBMIT_C', C);
  if (C.no) {
    const t1 = await actOn(C.no, 'rt', '请补充三家比价');
    log('RETURN_C', t1);
    const rs = await page.evaluate((no) => {
      const card = [...document.querySelectorAll('#apprList .miniCard')].find(x => x.textContent.includes(no));
      if (!card) return { found: false };
      const btn = card.querySelector('[data-rs]');
      if (!btn) return { found: true, btn: false };
      btn.click(); return { found: true, btn: true };
    }, C.no);
    await sleep(1500);
    log('RESUBMIT_C', { ...rs, state: await apprState(C.no) });
  }

  // 5) 沉浸探针：审批是按钮还是仪式？卡片上有无头像/签字元素
  const ritual = await page.evaluate(() => {
    const txt = document.body.textContent || '';
    return { hasSignWord: /签字|签署|盖章|递交|呈报/.test(txt),
      snippet: (txt.match(/.{0,20}(签字|签署|盖章|递交|呈报).{0,30}/) || [''])[0],
      portraits: document.querySelectorAll('#apprList img').length };
  });
  log('RITUAL_PROBE', ritual);
  log('ERRORS', { errs });
} catch (e) {
  console.log('[approval] 异常：' + e.message.slice(0, 400));
} finally {
  await browser.close();
}
