/* v2.97 全面深查 A 组（上市后资本/私人银行）：减持成交、授信提款/还款、
 * 持股成本批次、送转股的刷钱/绕过/坏数据/拒绝零副作用回归。
 * 先探针复现确认真问题，再修 listed.js / listed-ui.js。 */
import { test, expect } from 'vitest';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createGameWithNewMods } from './newmods-harness.js';
import { ev } from './harness.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const load = (g, f) => runInContext(fs.readFileSync(path.join(SB, f), 'utf8'), g, { filename: f });
function newGame() {
  const g = createGameWithNewMods();
  load(g, 'capital/listed.js');
  load(g, 'capital/listed-ui.js');
  return g;
}
const J = (g, code) => JSON.parse(ev(g, `JSON.stringify(${code})`));
function driveToListed(g) {
  ev(g, `GAME.state.stores.total = 90;
    GAME.mut.money.borrowOp385(20000000);
    GAME.state.valuation = { finHistory: [], adjustments: [], paramSets: [], reports: [], compTx: [], openingBS: null };
    var yms = ['2025-12','2026-01','2026-02','2026-03','2026-04','2026-05','2026-06','2026-07','2026-08','2026-09','2026-10','2026-11'];
    yms.forEach(function (ym) { GAME.state.valuation.finHistory.push({ ym: ym, source: 'snapshot', days: 30,
      group: { revC: 3000000000, foodC: 1050000000, laborStoreC: 600000000, laborHqC: 0, rentC: 300000000, delivCostC: 0, taxPaidC: 100000000 } }); });`);
  expect(ev(g, `GAME.mut.capital.ipoStart('SH', 'huanan').ok`)).toBe(true);
  ev(g, `CAP_IPO_PARAMS.rectify.forEach(function (r) { GAME.mut.capital.ipoFixRectify(r.id); });`);
  ev(g, 'GAME.state.time.day += 60; capIpoDaily(capState(), capDay());');
  expect(ev(g, 'GAME.mut.capital.ipoCompleteCoach().ok')).toBe(true);
  ev(g, `CAP_IPO_PARAMS.docs.forEach(function (r) { GAME.mut.capital.ipoPrepareDoc(r.id); });`);
  ev(g, 'GAME.state.time.day += 25; capIpoDaily(capState(), capDay());');
  expect(ev(g, 'GAME.mut.capital.ipoSubmit().ok')).toBe(true);
  ev(g, 'GAME.state.time.day += 10; capIpoDaily(capState(), capDay());');
  for (let i = 0; i < 3; i++) {
    expect(ev(g, `GAME.mut.capital.ipoReply('honest').ok`)).toBe(true);
    ev(g, 'GAME.state.time.day += 10; capIpoDaily(capState(), capDay());');
  }
  const pr = ev(g, 'capIpoPricing()');
  expect(pr.ok).toBe(true);
  expect(ev(g, `capIpoSetPrice(${pr.lowC}).ok`)).toBe(true);
  expect(ev(g, 'capIpoGoListed().ok')).toBe(true);
  return g;
}
function gotoUnlockWindow(g) {
  ev(g, `GAME.state.time.day = capState().listed.listDay + CAP_LISTED_PARAMS.founderLockDays + 1; capListedTick();`);
  let guard = 0;
  while (!ev(g, 'capFounderBank().reduceWindow.open') && guard++ < 160) {
    ev(g, 'GAME.state.time.day += 1; capListedTick();');
  }
  expect(ev(g, 'capFounderBank().reduceWindow.open')).toBe(true);
}
function gotoSellDay(g) {
  let guard = 0;
  while (!(ev(g, 'capFounderBank().reduction.plan.canSellNow') && ev(g, 'capIsTradingDay(capDay())')) && guard++ < 200) {
    ev(g, 'GAME.state.time.day += 1; capListedTick();');
  }
  expect(ev(g, 'capFounderBank().reduction.plan.canSellNow')).toBe(true);
}
function gotoBonusWindow(g) {
  let guard = 0;
  while (!ev(g, 'capListedBonusInfo().canPropose') && guard++ < 400) {
    ev(g, 'GAME.state.time.day += 1; capListedTick();');
  }
  expect(ev(g, 'capListedBonusInfo().canPropose')).toBe(true);
}
const snap = g => J(g, `({bankC:capState().accounts.founder.bankC, cash:GAME.state.money.cash,
  founderPct:capState().equityStruct.founderPct,
  plan:(capState().listed||{}).reducePlan||null, bonusPlan:(capState().listed||{}).bonusPlan||null,
  pledgeShares:((capState().listed||{}).pledge||{}).shares||0,
  pledgeLoanC:((capState().listed||{}).pledge||{}).loanC||0,
  loans:((capState().listed||{}).creditLoans||[]).length,
  reductions:((capState().listed||{}).reductions||[]).length,
  disc:((capState().listed||{}).disclosures||[]).length,
  lots:(capState().listed||{}).costLots||null, sharesTotal:(capState().listed||{}).sharesTotal||0})`);

test('授信提款笔数上限不能把未还清的大额提款挤掉（债务不蒸发）', () => {
  const g = driveToListed(newGame());
  ev(g, 'GAME.state.time.day += 60; capListedTick();');
  expect(ev(g, 'capFounderCreditApply().ok')).toBe(true);
  const avail = ev(g, 'capFounderBank().credit.creditLineC');
  const big = Math.floor(avail * 0.5);
  const r = J(g, `capFounderCreditDraw(${big}, 12)`);
  expect(r.ok).toBe(true);
  // 连提 45 笔小额：旧实现超过 40 笔上限时把最早的大额提款挤出账本
  for (let i = 0; i < 45; i++) ev(g, 'capFounderCreditDraw(100, 3)');
  const bank = J(g, 'capFounderBank()');
  expect(bank.credit.loans.some(x => x.id === r.loanId)).toBe(true);
  expect(bank.credit.drawnC).toBeGreaterThanOrEqual(big);
  expect(ev(g, 'capState().listed.creditLoans.filter(function(x){return x.balanceC+x.dueC>0;}).length'))
    .toBeLessThanOrEqual(40);
});

test('质押预警收紧一半：分多次提款也不能把收紧的可用额提穿', () => {
  const g = driveToListed(newGame());
  ev(g, 'GAME.state.time.day += 60; capListedTick();');
  expect(ev(g, 'capFounderCreditApply().ok')).toBe(true);
  expect(ev(g, 'capFounderPledge(10).ok')).toBe(true);
  ev(g, `var L = capState().listed, b = L.bars[L.bars.length - 1];
    L.pledge.loanC = Math.round(L.pledge.shares * b.c / 1.45);`);
  const warn = J(g, 'capFounderBank()');
  expect(warn.pledgeRisk.level).toBe('warn');
  const avail0 = warn.credit.creditLineC;
  expect(avail0).toBeGreaterThan(0);
  expect(ev(g, `capFounderCreditDraw(${avail0}, 6).ok`)).toBe(true);
  // 提满收紧后的可用额后，可用额应为零，不能再提一半的剩余头寸
  expect(ev(g, 'capFounderBank().credit.creditLineC')).toBe(0);
  const s0 = snap(g);
  expect(ev(g, 'capFounderCreditDraw(1000000, 6).ok')).toBe(false);
  expect(snap(g)).toEqual(s0);
});

test('授信已提款后新质押不能把占用顶穿额度（顺序不能绕过可用额）', () => {
  const g = driveToListed(newGame());
  ev(g, 'GAME.state.time.day += 60; capListedTick();');
  expect(ev(g, 'capFounderCreditApply().ok')).toBe(true);
  const avail = ev(g, 'capFounderBank().credit.creditLineC');
  expect(ev(g, `capFounderCreditDraw(${Math.floor(avail * 0.9)}, 6).ok`)).toBe(true);
  const s0 = snap(g);
  const r = ev(g, 'capFounderPledge(50)');
  expect(r.ok).toBe(false);
  expect(r.reason).toContain('授信');
  expect(snap(g)).toEqual(s0);
  const bank = J(g, 'capFounderBank()');
  expect(bank.credit.usedC).toBeLessThanOrEqual(bank.credit.limitC);
});

test('减持预披露先拦：超董监高年度额度、卖后质押超剩余一半、方式非法；零股不能绕100股下单', () => {
  const g = driveToListed(newGame());
  gotoUnlockWindow(g);
  const s0 = snap(g);
  expect(ev(g, "capFounderReducePreclose(1000, '__proto__').ok")).toBe(false);
  expect(ev(g, "capFounderReducePreclose(1000, {toString:function(){return 'block';}}).ok")).toBe(false);
  expect(snap(g)).toEqual(s0);
  // 计划写150股也不能一笔150股成交：先卖100，剩余50零股才可一次卖清
  expect(ev(g, "capFounderReducePreclose(150, 'auction').ok")).toBe(true);
  gotoSellDay(g);
  expect(ev(g, 'capFounderReduceExecute(150).ok')).toBe(false);
  expect(ev(g, 'capFounderReduceExecute(100).ok')).toBe(true);
  expect(ev(g, 'capFounderReduceExecute(50).ok')).toBe(true);
  let guard = 0;
  while (!ev(g, 'capFounderBank().reduceWindow.open') && guard++ < 160) {
    ev(g, 'GAME.state.time.day += 1; capListedTick();');
  }
  expect(ev(g, 'capFounderBank().reduceWindow.open')).toBe(true);
  // 今年已减到接近年度 25% 上限：预披露就应拦下，而不是披露了卖不掉
  const soldFull = Math.ceil(ev(g, 'capFounderBank().holding.shares') / 3);
  ev(g, `capState().listed.reductions.push({ day: capDay() - 5, shares: ${soldFull}, method: 'block' });`);
  const r = ev(g, "capFounderReducePreclose(10000, 'auction')");
  expect(r.ok).toBe(false);
  expect(r.reason).toContain('25%');
  ev(g, 'capState().listed.reductions.pop();');
  // 质押接近一半：计划股数虽未押，但卖完质押会超剩余持股一半，预披露先拦
  expect(ev(g, 'capFounderPledge(49.9).ok')).toBe(true);
  const quota = ev(g, 'capFounderBank().reduceWindow.quotaShares');
  const planShares = Math.floor(quota / 100) * 100;
  const r2 = ev(g, `capFounderReducePreclose(${planShares}, 'auction')`);
  expect(r2.ok).toBe(false);
  expect(r2.reason).toContain('一半');
});

test('减持记录上限不能吞掉90日已减股数（分61笔卖，额度账仍完整）', () => {
  const g = driveToListed(newGame());
  gotoUnlockWindow(g);
  const quota = ev(g, 'capFounderBank().reduceWindow.quotaShares');
  const planShares = Math.floor(quota / 100) * 100;
  expect(ev(g, `capFounderReducePreclose(${planShares}, 'auction').ok`)).toBe(true);
  gotoSellDay(g);
  const holding0 = ev(g, 'capFounderBank().holding.shares');
  const chunk = Math.floor(planShares / 61 / 100) * 100;
  expect(chunk).toBeGreaterThanOrEqual(100);
  let sold = 0;
  for (let i = 0; i < 61; i++) {
    const r = ev(g, `capFounderReduceExecute(${chunk})`);
    expect(r.ok).toBe(true);
    sold += chunk;
  }
  expect(ev(g, 'capFounderBank().reduction.sold90dShares')).toBe(sold);
  expect(ev(g, 'capFounderBank().reduction.soldYearShares')).toBe(sold);
  // 持股与成本批次精确扣减，比例取整不能把卖掉的股份算回来
  expect(ev(g, 'capFounderBank().holding.shares')).toBe(holding0 - sold);
  expect(ev(g, 'capFounderBank().costBasis.shares')).toBe(holding0 - sold);
});

test('假类型输入全拒绝零副作用：布尔/对象/NaN 不能冒充股数、金额、比例、期限', () => {
  const g = driveToListed(newGame());
  ev(g, 'GAME.state.time.day += 60; capListedTick();');
  expect(ev(g, 'capFounderCreditApply().ok')).toBe(true);
  gotoBonusWindow(g);
  const s0 = snap(g);
  expect(ev(g, 'capFounderPledge(true).ok')).toBe(false);
  expect(ev(g, 'capFounderCreditDraw(true, 6).ok')).toBe(false);
  expect(ev(g, 'capFounderCreditDraw(1000000, NaN).ok')).toBe(false);
  expect(ev(g, 'capFounderCreditDraw(1000000, Infinity).ok')).toBe(false);
  expect(ev(g, 'capFounderCreditDraw({valueOf:function(){return 1000000;}}, 6).ok')).toBe(false);
  expect(ev(g, 'capFounderCreditRepay(null, true).ok')).toBe(false);
  expect(ev(g, 'capFounderCreditRepay("__proto__", 1000).ok')).toBe(false);
  expect(ev(g, "capListedBonusPreview('x', 0.5).ok")).toBe(false);
  expect(ev(g, 'capListedBonusPreview(NaN, 0.5).ok')).toBe(false);
  expect(ev(g, 'capListedBonusPreview(null, 0.5).ok')).toBe(false);
  expect(ev(g, 'capListedBonusPropose({}, 0.5).ok')).toBe(false);
  expect(ev(g, 'capListedBonusPropose(true, 0).ok')).toBe(false);
  expect(snap(g)).toEqual(s0);
});

test('公告原型键/NaN冲击不能污染股价：冲击恒为有限数，次日K线正常', () => {
  const g = driveToListed(newGame());
  ev(g, 'GAME.state.time.day += 60; capListedTick();');
  ev(g, "capListedDisclose('__proto__', '测试公告', '正文')");
  ev(g, "capListedDisclose('constructor', '测试公告二', '正文')");
  ev(g, "capListedDisclose('其他', '测试公告三', '正文', { shock: NaN })");
  ev(g, "capListedDisclose('其他', '未来公告', '正文', { day: capDay() + 999 })");
  expect(ev(g, 'capState().listed.shocks.every(function(x){return isFinite(x.ret);})')).toBe(true);
  expect(ev(g, 'capListedDisclosures().every(function(x){return x.day <= capDay();})')).toBe(true);
  ev(g, 'GAME.state.time.day += 5; capListedTick();');
  const q = J(g, 'capListedQuote()');
  expect(isFinite(q.priceC) && q.priceC > 0).toBe(true);
});

test('还款顺序：先逾期、再已计利息、最后本金；公司钱不能还', () => {
  const g = driveToListed(newGame());
  ev(g, 'GAME.state.time.day += 60; capListedTick();');
  expect(ev(g, 'capFounderCreditApply().ok')).toBe(true);
  const r = J(g, 'capFounderCreditDraw(100000000, 12)');
  expect(r.ok).toBe(true);
  // 已计利息也占用授信、也扣身家，只扣一次不双计
  ev(g, 'GAME.state.time.day += 10; capListedTick();');
  const mid = J(g, 'capFounderBank()');
  expect(mid.credit.accruedC).toBeGreaterThan(0);
  expect(mid.credit.drawnC).toBe(100000000 + mid.credit.accruedC);
  ev(g, 'capState().accounts.founder.bankC = 0; GAME.state.time.day += 21; capListedTick();');
  const loan = J(g, 'capFounderBank().credit.loans[0]');
  expect(loan.dueC).toBeGreaterThan(0);
  expect(loan.status).toBe('逾期');
  // 个人账户没钱：拒绝且公司现金不动
  const cash0 = ev(g, 'GAME.state.money.cash');
  expect(ev(g, `capFounderCreditRepay('${r.loanId}', ${loan.dueC}).ok`)).toBe(false);
  expect(ev(g, 'GAME.state.money.cash')).toBe(cash0);
  ev(g, `capState().accounts.founder.bankC = ${loan.dueC};`);
  const repay = J(g, `capFounderCreditRepay('${r.loanId}', ${loan.dueC})`);
  expect(repay.ok).toBe(true);
  const after = J(g, 'capFounderBank().credit.loans[0]');
  expect(after.dueC).toBe(0);
  expect(after.balanceC).toBe(loan.balanceC); // 本金未动，先还逾期
  expect(after.status).toBe('正常');
});

test('送转后减持额度/年度账同比例、成本摊薄后卖出个税手算、身家不虚增', () => {
  const g = driveToListed(newGame());
  gotoUnlockWindow(g);
  const quota = ev(g, 'capFounderBank().reduceWindow.quotaShares');
  const planShares = Math.floor(quota / 2 / 100) * 100;
  expect(ev(g, `capFounderReducePreclose(${planShares}, 'auction').ok`)).toBe(true);
  gotoSellDay(g);
  const sell = Math.floor(planShares / 2 / 100) * 100;
  expect(ev(g, `capFounderReduceExecute(${sell}).ok`)).toBe(true);
  gotoBonusWindow(g);
  const pre = J(g, `({bank:capFounderBank(), total:capState().listed.sharesTotal,
    sold90:capFounderBank().reduction.sold90dShares})`);
  const conv = Math.min(5, Math.floor(ev(g, 'capListedBonusInfo().maxConvPer10') * 2) / 2);
  expect(conv).toBeGreaterThan(0);
  expect(ev(g, `capListedBonusPropose(${conv}, 0).ok`)).toBe(true);
  const plan = J(g, 'capState().listed.bonusPlan');
  ev(g, `GAME.state.time.day = ${plan.exDay} + 10; capListedTick();`);
  const post = J(g, `({bank:capFounderBank(), total:capState().listed.sharesTotal,
    sold90:capFounderBank().reduction.sold90dShares,
    plan:capState().listed.reducePlan})`);
  expect(post.total).toBeGreaterThan(pre.total);
  // 已减股数与计划剩余同比例放大，90日额度占比不变（不能靠送转洗掉已减记录）
  expect(post.sold90).toBe(Math.round(sell * post.total / pre.total));
  if (post.plan) {
    expect(post.plan.shares).toBe(Math.round(planShares * post.total / pre.total));
    expect(post.plan.soldShares).toBe(Math.round(sell * post.total / pre.total));
  }
  // 成本批次合计仍等于持股、总成本不变
  expect(post.bank.costBasis.shares).toBe(post.bank.holding.shares);
  expect(post.bank.costBasis.totalCostC).toBe(pre.bank.costBasis.totalCostC);
  expect(post.bank.holding.marketValueC)
    .toBe(post.bank.holding.shares * post.bank.holding.priceC);
});

test('未上市零变化与界面文案：无实现词、无裸第X天、入口齐全', () => {
  const g = newGame();
  const s0 = snap(g);
  expect(ev(g, 'capFounderReduceExecute(1000).ok')).toBe(false);
  expect(ev(g, 'capFounderCreditDraw(1000000, 6).ok')).toBe(false);
  expect(ev(g, 'capListedBonusPropose(5, 0).ok')).toBe(false);
  expect(ev(g, 'capFounderPledge(10).ok')).toBe(false);
  expect(snap(g)).toEqual(s0);
  driveToListed(g);
  ev(g, 'GAME.state.time.day += 60; capListedTick();');
  const page = ev(g, `var body = { innerHTML: '', querySelector: function () { return null; },
      querySelectorAll: function () { return []; } };
    capRenderFounderBank(body, null, null, null, null); body.innerHTML`);
  expect(page).toContain('私人银行');
  for (const w of ['引擎', '状态机', '模型口径', '先进先出', '工作台皮肤', 'LLM']) {
    expect(page).not.toContain(w);
  }
  expect(page).not.toMatch(/第\d+天/);
});
