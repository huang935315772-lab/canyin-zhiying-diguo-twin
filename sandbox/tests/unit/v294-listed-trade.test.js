/* v2.94 减持成交与授信提款接真单：预披露窗口内真卖出（90日额度/
 * 董监高年25%/限售/窗口期/税费/持股真扣/所得进个人账户/公告冲击）、
 * 大宗折价与受让方锁定；授信提款（可用额扣占用、LPR+信用等级加点、
 * 每月付息真扣、逾期罚息降级、追加担保因果链）；拒绝零副作用、
 * 旧档懒补齐与坏数据清洗、未上市恒不触发。 */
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
const snap = g => J(g, `({ bankC: capState().accounts.founder.bankC, cash: GAME.state.money.cash,
  founderPct: capState().equityStruct.founderPct, disclosures: ((capState().listed || {}).disclosures || []).length,
  reductions: ((capState().listed || {}).reductions || []).length, loans: ((capState().listed || {}).creditLoans || []).length })`);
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
  expect(ev(g, 'capIsTradingDay(capDay())')).toBe(true);
}

test('未上市与限售期：成交/提款拒绝、零副作用', () => {
  const g = newGame();
  const s0 = snap(g);
  expect(ev(g, 'capFounderReduceExecute(1000).ok')).toBe(false);
  expect(ev(g, 'capFounderCreditDraw(1000000, 12).ok')).toBe(false);
  expect(ev(g, 'capFounderCreditRepay(null, 1000).ok')).toBe(false);
  expect(snap(g)).toEqual(s0);

  driveToListed(g);
  ev(g, 'GAME.state.time.day += 60; capListedTick();');
  const s1 = snap(g);
  const r = ev(g, 'capFounderReduceExecute(1000)');
  expect(r.ok).toBe(false);
  expect(r.reason).toContain('限售');
  const d = ev(g, 'capFounderCreditDraw(1000000, 12)');
  expect(d.ok).toBe(false);
  expect(d.reason).toContain('授信');
  expect(snap(g)).toEqual(s1);
});

test('集中竞价成交：预披露期满才卖、税费明示、持股真扣、所得进个人账户、公告冲击股价', () => {
  const g = driveToListed(newGame());
  gotoUnlockWindow(g);
  const quota = ev(g, 'capFounderBank().reduceWindow.quotaShares');
  const planShares = Math.floor(quota / 2 / 100) * 100;
  expect(ev(g, `capFounderReducePreclose(${planShares}, 'auction').ok`)).toBe(true);
  // 预披露期未满拒绝、零副作用
  const s0 = snap(g);
  const early = ev(g, 'capFounderReduceExecute(1000)');
  expect(early.ok).toBe(false);
  expect(early.reason).toContain('预披露期还没满');
  expect(snap(g)).toEqual(s0);
  gotoSellDay(g);
  // 超计划剩余 / 非100股整数倍拒绝
  expect(ev(g, `capFounderReduceExecute(${planShares + 100}).ok`)).toBe(false);
  expect(ev(g, 'capFounderReduceExecute(150).ok')).toBe(false);
  const before = snap(g);
  const floatBefore = ev(g, 'capState().listed.sharesFloat');
  const publicBefore = ev(g, 'capState().equityStruct.publicPct');
  const sell = Math.floor(planShares / 2 / 100) * 100;
  const r = J(g, `capFounderReduceExecute(${sell})`);
  expect(r.ok).toBe(true);
  expect(r.priceC).toBeGreaterThan(0);
  expect(r.grossC).toBe(r.priceC * sell);
  expect(r.commissionC).toBeGreaterThan(0);
  expect(r.stampC).toBeGreaterThan(0);
  expect(r.taxC).toBeGreaterThan(0); // 限售股转让所得 20%
  expect(r.netC).toBe(r.grossC - r.feeC - r.taxC);
  expect(r.reason).toContain('印花税');
  expect(r.reason).toContain('个人所得税');
  const after = snap(g);
  expect(after.bankC).toBe(before.bankC + r.netC); // 进个人账户
  expect(after.cash).toBe(before.cash); // 公司现金不动，账户隔离
  expect(after.founderPct).toBeLessThan(before.founderPct);
  expect(ev(g, 'capState().equityStruct.publicPct')).toBeGreaterThan(publicBefore);
  expect(ev(g, 'capState().listed.sharesFloat')).toBe(floatBefore + sell);
  expect(after.disclosures).toBe(before.disclosures + 1);
  expect(ev(g, 'capListedDisclosures()[0].kind')).toBe('减持');
  expect(ev(g, 'capListedDisclosures()[0].title')).toContain('进展');
  // 因果：进展公告冲击进次一交易日股价
  const shocks = J(g, 'capState().listed.shocks');
  expect(shocks.some(x => x.ret < 0 && x.effDay > ev(g, 'capDay()'))).toBe(true);
  // 计划进度与剩余
  const plan = J(g, 'capFounderBank().reduction.plan');
  expect(plan.soldShares).toBe(sell);
  expect(plan.remainingShares).toBe(planShares - sell);
  // 卖清计划：实施完毕公告、计划关闭
  const r2 = J(g, `capFounderReduceExecute(${planShares - sell})`);
  expect(r2.ok).toBe(true);
  expect(r2.planDone).toBe(true);
  expect(ev(g, 'capState().listed.reducePlan')).toBe(null);
  expect(ev(g, 'capListedDisclosures()[0].title')).toContain('实施完毕');
  expect(ev(g, 'capFounderBank().reduction.sold90dShares')).toBe(planShares);
});

test('董监高年25%：超年度额度拒绝零副作用', () => {
  const g = driveToListed(newGame());
  gotoUnlockWindow(g);
  const quota = ev(g, 'capFounderBank().reduceWindow.quotaShares');
  const planShares = Math.floor(quota / 2 / 100) * 100;
  expect(ev(g, `capFounderReducePreclose(${planShares}, 'auction').ok`)).toBe(true);
  gotoSellDay(g);
  // 今年已以大宗方式减掉年度额度（不占集中竞价90日额度），再卖应被年度上限拦
  const annual = ev(g, 'capFounderBank().reduction.annualQuotaShares');
  expect(annual).toBeGreaterThan(planShares);
  // 今年已减满年度 25%：已减 = 年初持股 25%，年初持股 = 现持股 + 已减
  const soldFull = Math.ceil(ev(g, 'capFounderBank().holding.shares') / 3);
  ev(g, `capState().listed.reductions.push({ day: capDay() - 5, shares: ${soldFull}, method: 'block' });`);
  expect(ev(g, 'capFounderBank().reduction.annualRemainingShares')).toBeLessThan(1000);
  const s0 = snap(g);
  const r = ev(g, 'capFounderReduceExecute(1000)');
  expect(r.ok).toBe(false);
  expect(r.reason).toContain('25%');
  expect(snap(g)).toEqual(s0);
});

test('大宗交易成交：2%额度、折价、受让方6个月锁定明示', () => {
  const g = driveToListed(newGame());
  gotoUnlockWindow(g);
  const blockQuota = ev(g, 'capFounderBank().reduceWindow.blockQuotaShares');
  const auctionQuota = ev(g, 'capFounderBank().reduceWindow.quotaShares');
  expect(blockQuota).toBeGreaterThan(auctionQuota);
  const planShares = Math.floor(blockQuota / 2 / 100) * 100;
  expect(ev(g, `capFounderReducePreclose(${planShares}, 'block').ok`)).toBe(true);
  gotoSellDay(g);
  const r = J(g, `capFounderReduceExecute(${planShares})`);
  expect(r.ok).toBe(true);
  expect(r.method).toBe('block');
  expect(r.discountPct).toBeGreaterThan(0);
  expect(r.buyerLockDays).toBe(180);
  expect(r.reason).toContain('6 个月内不得转让');
  expect(ev(g, 'capListedDisclosures()[0].body')).toContain('6 个月内不得转让');
  expect(ev(g, 'capFounderBank().reduction.soldBlock90dShares')).toBe(planShares);
  expect(ev(g, 'capFounderBank().reduction.soldAuction90dShares')).toBe(0);
});

test('授信提款：可用额扣占用、LPR+等级加点、身家不双计、超额与期限拒绝、还款', () => {
  const g = driveToListed(newGame());
  ev(g, 'GAME.state.time.day += 60; capListedTick();');
  expect(ev(g, 'capFounderCreditApply().ok')).toBe(true);
  const bank0 = J(g, 'capFounderBank()');
  expect(bank0.credit.rateQuote.ratePct)
    .toBeCloseTo(bank0.credit.rateQuote.lprPct + bank0.credit.rateQuote.spreadPct, 2);
  const avail = bank0.credit.creditLineC;
  expect(avail).toBeGreaterThan(100000000);
  // 超可用额 / 期限越过额度到期 拒绝零副作用
  const s0 = snap(g);
  expect(ev(g, `capFounderCreditDraw(${avail + 100}, 6).ok`)).toBe(false);
  const longTerm = ev(g, 'capFounderCreditDraw(1000000, 24)');
  expect(longTerm.ok).toBe(false);
  expect(longTerm.reason).toContain('授信额度到期');
  expect(snap(g)).toEqual(s0);
  const amount = 100000000; // ¥100 万
  const r = J(g, `capFounderCreditDraw(${amount}, 12)`);
  expect(r.ok).toBe(true);
  expect(r.ratePct).toBeCloseTo(r.lprPct + r.spreadPct, 2);
  expect(r.monthlyInterestC).toBeGreaterThan(0);
  expect(snap(g).bankC).toBe(s0.bankC + amount);
  expect(snap(g).cash).toBe(s0.cash);
  const bank1 = J(g, 'capFounderBank()');
  expect(bank1.credit.drawnC).toBe(amount);
  expect(bank1.credit.usedC).toBe(bank1.credit.pledgeUsedC + amount);
  expect(bank1.credit.creditLineC).toBeLessThanOrEqual(avail - amount + 1);
  expect(bank1.credit.loans.length).toBe(1);
  expect(bank1.credit.loans[0].status).toBe('正常');
  // 借来的钱进账同时记负债，身家不虚增（容忍股价同日读数不变下的取整）
  expect(Math.abs(bank1.totalNetWorthC - bank0.totalNetWorthC)).toBeLessThan(10000);
  // 还款：超欠款拒绝、部分还、还清
  expect(ev(g, `capFounderCreditRepay('${r.loanId}', ${amount + 100}).ok`)).toBe(false);
  const repay1 = J(g, `capFounderCreditRepay('${r.loanId}', 40000000)`);
  expect(repay1.ok).toBe(true);
  expect(repay1.remainC).toBe(amount - 40000000);
  const repay2 = J(g, `capFounderCreditRepay('${r.loanId}')`);
  expect(repay2.ok).toBe(true);
  expect(repay2.status).toBe('已还清');
  expect(ev(g, 'capFounderBank().credit.drawnC')).toBe(0);
});

test('提款利息真扣与逾期后果：每月付息扣个人账户、逾期罚息降级冻结新提款', () => {
  const g = driveToListed(newGame());
  ev(g, 'GAME.state.time.day += 60; capListedTick();');
  expect(ev(g, 'capFounderCreditApply().ok')).toBe(true);
  const r = J(g, 'capFounderCreditDraw(100000000, 12)');
  expect(r.ok).toBe(true);
  const bankAfterDraw = snap(g).bankC;
  ev(g, 'GAME.state.time.day += 31; capListedTick();');
  const loan1 = J(g, 'capFounderBank().credit.loans[0]');
  expect(loan1.paidC).toBeGreaterThan(0); // 利息真扣
  expect(snap(g).bankC).toBe(bankAfterDraw - loan1.paidC);
  expect(loan1.status).toBe('正常');
  // 个人账户没钱时下一期利息逾期
  ev(g, 'capState().accounts.founder.bankC = 0; GAME.state.time.day += 31; capListedTick();');
  const loan2 = J(g, 'capFounderBank().credit.loans[0]');
  expect(loan2.status).toBe('逾期');
  expect(loan2.dueC).toBeGreaterThan(0);
  expect(ev(g, 'capFounderBank().credit.rateQuote.grade')).toBe('D');
  expect(ev(g, 'capFounderBank().credit.note')).toContain('逾期');
  const s0 = snap(g);
  const frozen = ev(g, 'capFounderCreditDraw(1000000, 3)');
  expect(frozen.ok).toBe(false);
  expect(frozen.reason).toContain('逾期');
  expect(snap(g)).toEqual(s0);
  // 罚息随日增长
  ev(g, 'GAME.state.time.day += 10; capListedTick();');
  expect(ev(g, 'capFounderBank().credit.loans[0].dueC')).toBeGreaterThan(loan2.dueC);
  // 还清逾期后恢复正常
  ev(g, 'capState().accounts.founder.bankC += 200000000;');
  const owed = ev(g, 'capFounderBank().credit.loans[0].owedC');
  const repay = J(g, `capFounderCreditRepay(null, ${owed})`);
  expect(repay.ok).toBe(true);
  expect(repay.status).toBe('已还清');
});

test('追加担保因果链：股价大跌使占用超额度，银行催补担保', () => {
  const g = driveToListed(newGame());
  ev(g, 'GAME.state.time.day += 60; capListedTick();');
  expect(ev(g, 'capFounderCreditApply().ok')).toBe(true);
  const avail = ev(g, 'capFounderBank().credit.creditLineC');
  const r = J(g, `capFounderCreditDraw(${Math.floor(avail * 0.9)}, 6)`);
  expect(r.ok).toBe(true);
  expect(ev(g, 'capFounderBank().credit.marginCallC')).toBe(0);
  // 股价整体跌到一成（整段行情同比例下移，涨跌停口径仍自洽）
  ev(g, `var L = capState().listed;
    L.issuePriceC = Math.max(1, Math.round(L.issuePriceC / 10));
    L.bars.forEach(function (b) { ['o','h','l','c','prevCloseC','limitUpC','limitDownC']
      .forEach(function (k) { b[k] = Math.max(1, Math.round(b[k] / 10)); }); });
    capListedTick();`);
  const bank = J(g, 'capFounderBank()');
  expect(bank.credit.marginCallC).toBeGreaterThan(0);
  expect(bank.credit.note).toContain('追加担保');
  expect(ev(g, 'capState().listed.creditMarginWarn')).toBe(true);
});

test('旧档懒补齐与坏数据清洗；界面明示成交与提款入口', () => {
  const g = driveToListed(newGame());
  ev(g, 'GAME.state.time.day += 60; capListedTick();');
  ev(g, 'delete capState().listed.creditLoans;');
  expect(ev(g, 'capFounderBank().credit.drawnC')).toBe(0);
  ev(g, `capState().listed.creditLoans = [{ id: 'x', day: 'bad', principalC: -5 },
    null, { id: 'CL9', day: capDay() + 99, principalC: 1000, balanceC: 1000,
      rateAnnual: 0.05, maturityDay: capDay() + 200, nextInterestDay: capDay() + 130 }];`);
  expect(ev(g, 'capFounderBank().credit.loans.length')).toBe(0);
  // 界面：有计划与批复时出现成交/提款/还款入口与利率、税费明示
  gotoUnlockWindow(g);
  expect(ev(g, 'capFounderCreditApply().ok')).toBe(true);
  const quota = ev(g, 'capFounderBank().reduceWindow.quotaShares');
  expect(ev(g, `capFounderReducePreclose(${Math.floor(quota / 4 / 100) * 100}, 'auction').ok`)).toBe(true);
  const reduceHtml = ev(g, '_lstReduceHtml(capFounderBank())');
  expect(reduceHtml).toContain('卖出成交');
  expect(reduceHtml).toContain('印花税');
  expect(reduceHtml).toContain('今年董监高额度还剩');
  const creditHtml = ev(g, '_lstCreditHtml(capFounderBank())');
  expect(creditHtml).toContain('提款到个人账户');
  expect(creditHtml).toContain('提款年利率');
  expect(creditHtml).toContain('LPR');
  for (const html of [reduceHtml, creditHtml]) {
    expect(html).not.toContain('引擎');
    expect(html).not.toContain('状态机');
    expect(html).not.toContain('模型口径');
  }
});

test('提款到期还本：本息自动从个人账户扣除、占用清零', () => {
  const g = driveToListed(newGame());
  ev(g, 'GAME.state.time.day += 60; capListedTick();');
  expect(ev(g, 'capFounderCreditApply().ok')).toBe(true);
  const r = J(g, 'capFounderCreditDraw(50000000, 1)');
  expect(r.ok).toBe(true);
  const bankAfterDraw = snap(g).bankC;
  ev(g, 'GAME.state.time.day += 31; capListedTick();');
  const loan = J(g, 'capFounderBank().credit.loans[0]');
  expect(loan.status).toBe('已还清');
  expect(loan.paidC).toBeGreaterThan(50000000); // 本金+利息
  expect(snap(g).bankC).toBe(bankAfterDraw - loan.paidC);
  expect(ev(g, 'capFounderBank().credit.drawnC')).toBe(0);
});
