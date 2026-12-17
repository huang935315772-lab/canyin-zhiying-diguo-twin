/* v2.93 全面深查 B 组（上市后资本/私人银行域）回归：
 * 发行防重复/防篡改定价、挂牌日前不可质押授信、坏数据清洗、停牌防覆盖、
 * 定期报告跨年补齐、减持计划有效期内防重复、授信/质押预警、身家不双计、
 * 上市后股权转让不绕限售、分红公告同步、界面字段契约、快进与逐日一致。 */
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
  load(g, 'founder/founder.js');
  load(g, 'founder/founder2.js');
  load(g, 'capital/listed.js');
  load(g, 'capital/listed-ui.js');
  return g;
}
const J = (g, code) => JSON.parse(ev(g, `JSON.stringify(${code})`));
function eligible(g) {
  ev(g, `GAME.state.stores.total = 90;
    GAME.mut.money.borrowOp385(20000000);
    GAME.state.valuation = { finHistory: [], adjustments: [], paramSets: [], reports: [], compTx: [], openingBS: null };
    var yms = ['2025-12','2026-01','2026-02','2026-03','2026-04','2026-05','2026-06','2026-07','2026-08','2026-09','2026-10','2026-11'];
    yms.forEach(function (ym) { GAME.state.valuation.finHistory.push({ ym: ym, source: 'snapshot', days: 30,
      group: { revC: 3000000000, foodC: 1050000000, laborStoreC: 600000000, laborHqC: 0, rentC: 300000000, delivCostC: 0, taxPaidC: 100000000 } }); });`);
}
function advance(g, days) { ev(g, `GAME.state.time.day += ${days}; capIpoDaily(capState(), capDay());`); }
function driveToPriced(g) {
  eligible(g);
  expect(ev(g, `GAME.mut.capital.ipoStart('SH', 'huanan').ok`)).toBe(true);
  ev(g, `CAP_IPO_PARAMS.rectify.forEach(function (r) { GAME.mut.capital.ipoFixRectify(r.id); });`);
  advance(g, 60);
  expect(ev(g, 'GAME.mut.capital.ipoCompleteCoach().ok')).toBe(true);
  ev(g, `CAP_IPO_PARAMS.docs.forEach(function (r) { GAME.mut.capital.ipoPrepareDoc(r.id); });`);
  advance(g, 25);
  expect(ev(g, 'GAME.mut.capital.ipoSubmit().ok')).toBe(true);
  advance(g, 10);
  for (let i = 0; i < 3; i++) { expect(ev(g, `GAME.mut.capital.ipoReply('honest').ok`)).toBe(true); advance(g, 10); }
  const pr = ev(g, 'capIpoPricing()');
  expect(pr.ok).toBe(true);
  expect(ev(g, `capIpoSetPrice(${pr.lowC}).ok`)).toBe(true);
  return g;
}
function driveToListed(g) {
  driveToPriced(g);
  expect(ev(g, 'capIpoGoListed().ok')).toBe(true);
  return g;
}
const cash = g => ev(g, 'GAME.state.money.cash');

test('发行：定价记录被篡改（新股数翻倍/价超区间）拒绝且零副作用；残缺上市标记不许重发', () => {
  const g = driveToPriced(newGame());
  const before = cash(g);
  ev(g, 'capState().ipo.pricing.newShares *= 2;');
  expect(ev(g, 'capIpoGoListed().ok')).toBe(false);
  expect(cash(g)).toBe(before);
  expect(ev(g, 'capState().ipo.stage')).toBe('定价完成');
  ev(g, 'capState().ipo.pricing.newShares /= 2; capState().ipo.pricing.priceC = capState().ipo.pricing.highC * 3;');
  expect(ev(g, 'capIpoGoListed().ok')).toBe(false);
  expect(cash(g)).toBe(before);

  const g2 = driveToPriced(newGame());
  const before2 = cash(g2);
  ev(g2, `capState().listed = { listed: true, code: '601111.SH', sharesTotal: 0 };`);
  expect(ev(g2, 'capIpoGoListed().ok')).toBe(false);
  expect(cash(g2)).toBe(before2);
});

test('挂牌日之前：质押/授信/停牌都拒绝，行情明说待挂牌且首日涨跌停为+44%/-36%', () => {
  const g = driveToPriced(newGame());
  ev(g, `while (capIsTradingDay(capDay())) GAME.state.time.day += 1;`);
  expect(ev(g, 'capIpoGoListed().ok')).toBe(true);
  expect(ev(g, 'capState().listed.listDay')).toBeGreaterThan(ev(g, 'capDay()'));
  const bankBefore = ev(g, 'capState().accounts.founder.bankC');
  expect(ev(g, 'capFounderPledge(10).ok')).toBe(false);
  expect(ev(g, 'capFounderCreditApply().ok')).toBe(false);
  expect(ev(g, `capListedHalt('重大事项', 1).ok`)).toBe(false);
  expect(ev(g, 'capState().accounts.founder.bankC')).toBe(bankBefore);
  const q = J(g, 'capListedQuote()');
  expect(q.tradingState).toContain('待挂牌');
  expect(q.limitUpC).toBe(Math.round(q.issuePriceC * 1.44));
  expect(q.limitDownC).toBe(Math.round(q.issuePriceC * 0.64));
});

test('坏数据清洗：未来K线/NaN减持/超限冲击/过早可卖计划/过期授信/超持股质押', () => {
  const g = driveToListed(newGame());
  ev(g, 'GAME.state.time.day += 60; capListedTick();');
  ev(g, `var L = capState().listed, today = capDay();
    L.bars.push({ d: today + 30, o: 99999, h: 99999, l: 99999, c: 99999, v: 100 });
    L.reductions = [{ day: 'x', shares: NaN }, { day: today + 10, shares: 99999999 }, null];
    L.shocks = [{ effDay: today + 1, ret: 99, kind: 'x' }];
    L.reducePlan = { shares: 1000, method: 'auction', day: today, sellFromDay: today + 1 };
    L.creditApp = { day: today - 400, limitC: 1000000, expireDay: today - 1 };
    L.pledge.shares = 999999999; L.pledge.loanC = 1000;
    L.divHist = [{ day: today + 5, dpsC: 500, exDay: today + 15 }];`);
  const bank = J(g, 'capFounderBank()');
  expect(ev(g, 'capState().listed.bars.every(function (b) { return b.d <= capDay(); })')).toBe(true);
  expect(bank.reduction.sold90dShares).toBe(0);
  expect(bank.reduction.plan).toBe(null);
  expect(bank.credit.approved).toBe(false);
  expect(ev(g, 'capState().listed.shocks[0].ret')).toBeLessThanOrEqual(0.09);
  expect(ev(g, 'capState().listed.pledge.shares')).toBeLessThanOrEqual(bank.holding.shares);
  expect(ev(g, 'capListedQuote().dps12C')).toBe(0);
});

test('停牌防覆盖、未来日不生成K线、定期报告跨年补齐', () => {
  const g = driveToListed(newGame());
  ev(g, 'GAME.state.time.day += 30; capListedTick();');
  const h1 = J(g, `capListedHalt('重大事项待披露', 3)`);
  expect(h1.ok).toBe(true);
  expect(ev(g, `capListedHalt('另一件事', 1).ok`)).toBe(false);
  expect(ev(g, 'capState().listed.halt.untilDay')).toBe(h1.untilDay);
  const barsBefore = ev(g, 'capState().listed.bars.length');
  expect(ev(g, 'capListedDaily(capState(), capDay() + 60)')).toBe(null);
  expect(ev(g, 'capState().listed.bars.length')).toBe(barsBefore);
  ev(g, 'GAME.state.time.day += 500; capListedTick();');
  const keys = J(g, 'capState().listed.reportedKeys');
  expect(keys.length).toBeGreaterThanOrEqual(4);
  expect(keys.some(k => k.includes('半年报'))).toBe(true);
  expect(keys.some(k => k.includes('三季报'))).toBe(true);
});

test('首日与日常涨跌幅边界、分时量能合计等于日成交量', () => {
  const g = driveToListed(newGame());
  ev(g, 'GAME.state.time.day += 90; capListedTick();');
  const bars = J(g, `capListedBars('day')`);
  const issue = ev(g, 'capState().listed.issuePriceC');
  expect(bars[0].c / issue - 1).toBeLessThanOrEqual(0.4401);
  expect(bars[0].c / issue - 1).toBeGreaterThanOrEqual(-0.3601);
  for (let i = 1; i < bars.length; i++) {
    expect(bars[i].c / bars[i - 1].c - 1).toBeLessThanOrEqual(0.1001);
    expect(bars[i].c / bars[i - 1].c - 1).toBeGreaterThanOrEqual(-0.1001);
    expect(bars[i].h).toBeLessThanOrEqual(bars[i].limitUpC);
    expect(bars[i].l).toBeGreaterThanOrEqual(bars[i].limitDownC);
  }
  const mins = J(g, `capListedBars('fenshi')`);
  expect(mins.reduce((s, p) => s + p.v, 0)).toBe(bars[bars.length - 1].v);
  expect(mins[mins.length - 1].priceC).toBe(bars[bars.length - 1].c);
});

test('减持：计划有效期内不可重复预披露，过期后可再发；大宗额度不占集中竞价额度', () => {
  const g = driveToListed(newGame());
  ev(g, `GAME.state.time.day = capState().listed.listDay + CAP_LISTED_PARAMS.founderLockDays + 1; capListedTick();`);
  let guard = 0;
  while (!ev(g, 'capFounderBank().reduceWindow.open') && guard++ < 120) ev(g, 'GAME.state.time.day += 1; capListedTick();');
  const quota = ev(g, 'capFounderBank().reduceWindow.quotaShares');
  ev(g, `capState().listed.reductions = [{ day: capDay() - 10, shares: ${quota}, method: 'block' }];`);
  expect(ev(g, 'capFounderBank().reduceWindow.quotaShares')).toBe(quota);
  expect(Math.abs(ev(g, 'capFounderBank().reduceWindow.blockQuotaShares') - quota)).toBeLessThanOrEqual(1); // 2%额度减已用1% ≈ 剩1%（取整差1股）
  const r = J(g, `capFounderReducePreclose(${Math.floor(quota / 2)})`);
  expect(r.ok).toBe(true);
  ev(g, `GAME.state.time.day = ${r.sellFromDay} + 30; capListedTick();`);
  let g2 = 0;
  while (ev(g, 'capFounderBank().reduceWindow.open') === false && g2++ < 60) ev(g, 'GAME.state.time.day += 1; capListedTick();');
  expect(ev(g, 'capFounderReducePreclose(1000).ok')).toBe(false); // 上一份计划还在有效期
  ev(g, 'GAME.state.time.day += 200; capListedTick();');
  let g3 = 0;
  while (!ev(g, 'capFounderBank().reduceWindow.open') && g3++ < 120) ev(g, 'GAME.state.time.day += 1; capListedTick();');
  expect(ev(g, 'capFounderBank().reduction.plan')).toBe(null);
  expect(ev(g, 'capFounderReducePreclose(1000).ok')).toBe(true);
});

test('授信：停牌中与质押占用已满时拒绝；市值跌破后额度随之收紧、可用不为负', () => {
  const g = driveToListed(newGame());
  ev(g, 'GAME.state.time.day += 60; capListedTick();');
  expect(ev(g, `capListedHalt('重大事项', 2).ok`)).toBe(true);
  ev(g, 'GAME.state.time.day = capState().listed.halt.fromDay;');
  expect(ev(g, 'capFounderCreditApply().ok')).toBe(false);
  ev(g, 'GAME.state.time.day = capState().listed.halt.untilDay + 10; capListedTick();');
  const c = J(g, 'capFounderCreditApply()');
  expect(c.ok).toBe(true);
  ev(g, `var L = capState().listed; L.bars[L.bars.length - 1].c = Math.max(1, Math.round(L.bars[L.bars.length - 1].c / 10));`);
  const bank = J(g, 'capFounderBank()');
  expect(bank.credit.limitC).toBeLessThan(c.limitC);
  expect(bank.credit.creditLineC).toBeGreaterThanOrEqual(0);

  const g2 = driveToListed(newGame());
  ev(g2, 'GAME.state.time.day += 60; capListedTick();');
  ev(g2, 'capState().listed.pledge.loanC = 999999999999; capState().listed.pledge.shares = 1000;');
  expect(ev(g2, 'capFounderCreditApply().ok')).toBe(false);
  expect(ev(g2, 'capState().listed.creditApp')).toBe(null);
});

test('身家不双计：质押融资进账同时记负债，已售/租入资产不计，个人欠款扣除', () => {
  const g = driveToListed(newGame());
  ev(g, 'GAME.state.time.day += 60; capListedTick();');
  ev(g, `GAME.state.founderLife = { assets: [
      { id: 'a1', kind: 'house', name: '自住房', status: '持有', valueC: 100000000 },
      { id: 'a2', kind: 'car', name: '卖掉的车', status: '已售', valueC: 50000000 },
      { id: 'a3', kind: 'car', name: '租的车', status: '租赁中', valueC: 40000000 }],
    debts: [{ id: 'd1', kind: 'mortgage', name: '房贷', balanceC: 30000000 }],
    legacy: { trust: null } };`);
  const before = J(g, 'capFounderBank()');
  expect(before.otherAssetsC).toBe(100000000);
  expect(before.personalDebtC).toBe(30000000);
  const allocSum = before.allocation.reduce((s, a) => s + (a.amountC || 0), 0);
  expect(Math.abs(allocSum - before.netWorthC)).toBeLessThanOrEqual(2);
  const companyBefore = cash(g);
  const p = J(g, 'capFounderPledge(10)');
  expect(p.ok).toBe(true);
  expect(cash(g)).toBe(companyBefore); // 质押钱进个人、不进公司
  const after = J(g, 'capFounderBank()');
  expect(Math.abs(after.netWorthC - before.netWorthC)).toBeLessThanOrEqual(2);
  expect(after.pledgeRisk.level).toBe('safe');
});

test('质押预警：股价跌破预警/平仓线有状态与公告，同档不重复刷公告', () => {
  const g = driveToListed(newGame());
  ev(g, 'GAME.state.time.day += 60; capListedTick();');
  expect(ev(g, 'capFounderPledge(20).ok')).toBe(true);
  ev(g, `var L = capState().listed, b = L.bars[L.bars.length - 1];
    L.pledge.loanC = Math.round(L.pledge.shares * b.c / 1.2);`); // 质押市值/融资 = 1.2，跌破平仓线
  ev(g, 'capListedTick();');
  const bank = J(g, 'capFounderBank()');
  expect(bank.pledgeRisk.level).toBe('liquid');
  const n1 = ev(g, `capListedDisclosures().filter(function (x) { return x.title.indexOf('质押') >= 0 && (x.title.indexOf('预警') >= 0 || x.title.indexOf('平仓线') >= 0); }).length`);
  expect(n1).toBe(1);
  ev(g, 'capListedTick(); capListedTick();');
  const n2 = ev(g, `capListedDisclosures().filter(function (x) { return x.title.indexOf('质押') >= 0 && (x.title.indexOf('预警') >= 0 || x.title.indexOf('平仓线') >= 0); }).length`);
  expect(n2).toBe(1);
});

test('上市后股权转让不绕限售：卖给投资人/转家族都拒绝且零副作用', () => {
  const g = driveToListed(newGame());
  ev(g, 'GAME.state.time.day += 30; capListedTick();');
  const pctBefore = ev(g, 'capState().equityStruct.founderPct');
  const bankBefore = ev(g, 'capState().accounts.founder.bankC');
  expect(ev(g, 'fdrSellEquity(1).ok')).toBe(false);
  expect(ev(g, 'fdr2TransferFamilyEquity(1).ok')).toBe(false);
  expect(ev(g, 'capState().equityStruct.founderPct')).toBe(pctBefore);
  expect(ev(g, 'capState().accounts.founder.bankC')).toBe(bankBefore);
});

test('分红同步：上市后分红生成公告与每股派息记录，到账按税后计', () => {
  const g = driveToListed(newGame());
  ev(g, 'GAME.state.time.day += 60; capListedTick();');
  const r = J(g, `capTransfer('dividend', 100000000, { approved: true, profitC: 500000000 })`);
  expect(r.ok).toBe(true);
  ev(g, 'capListedTick();');
  expect(ev(g, `capListedDisclosures().some(function (x) { return x.kind === '分红'; })`)).toBe(true);
  expect(ev(g, 'capState().listed.divHist.length')).toBeGreaterThan(0);
  expect(ev(g, 'capListedQuote().dps12C')).toBeGreaterThan(0);
  ev(g, 'capListedTick();');
  expect(ev(g, `capListedDisclosures().filter(function (x) { return x.kind === '分红'; }).length`)).toBe(1);
  ev(g, `capState().accounts.founder.divTaxHist.push({ day: capDay(), grossC: 10000, taxC: 2000, kind: '公司分红' });`);
  const bank = J(g, 'capFounderBank()');
  const last = bank.dividends[bank.dividends.length - 1];
  expect(last.amtC).toBe(8000);
  expect(last.grossC).toBe(10000);
});

test('界面字段契约：资产配置/资金流/大宗/股东增减都读得到真数', () => {
  const g = driveToListed(newGame());
  ev(g, 'GAME.state.time.day += 60; capListedTick();');
  const allocHtml = ev(g, '_lstAllocationHtml(capFounderBank())');
  expect(allocHtml).toContain('行无疆股权');
  expect(allocHtml).not.toContain('明细还没送到');
  const flowHtml = ev(g, '_lstFlowHtml()');
  expect(flowHtml).toContain('超大单净流入');
  expect(flowHtml).not.toContain('融资余额');
  const holdersHtml = ev(g, '_lstHoldersHtml()');
  expect(holdersHtml).not.toContain('—</td>');
  const bankHtml = ev(g, `_lstCreditHtml(capFounderBank())`);
  expect(bankHtml).toContain('再质押');
  expect(bankHtml).not.toContain('质押率调到');
});

test('快进与逐日推进K线一致（含定期报告冲击）', () => {
  const gFast = driveToListed(newGame());
  const gSlow = driveToListed(newGame());
  const start = ev(gFast, 'capDay()');
  ev(gFast, `GAME.state.time.day = ${start} + 220; capListedTick();`);
  ev(gSlow, `for (var d = ${start} + 1; d <= ${start} + 220; d++) { GAME.state.time.day = d; capListedTick(); }`);
  const fast = J(gFast, `capListedBars('day').map(function (b) { return [b.d, b.o, b.h, b.l, b.c, b.v]; })`);
  const slow = J(gSlow, `capListedBars('day').map(function (b) { return [b.d, b.o, b.h, b.l, b.c, b.v]; })`);
  expect(fast).toEqual(slow);
});
