/* twin v2.60 · 遗留收尾（4/4）：
 * 1) 税务估算口径标注统一：估算应缴总额与分项、还差、预缴
 *    金额、顾问预计省多少与已省下统一标注「估算」，
 *    已申报/已预缴等实缴数不带标注，计算数字不变。
 * 2) 海外月费走店里口袋：本地供应链/跨境线路月费（含恢复
 *    先付的一个月）从海外店周转金口袋付，口袋不够记欠账
 *    明示，不再直接扣公司现金、不再因付不起停下；跨境共用
 *    只收一次平摊各店，店没开业先记线路账、开业转店欠账；
 *    月费累计进贡献对平，与预拨/归还不双计。
 * 3) 聚合店营收估算分档：聚合店无日营收时按城市/规模估算
 *    分档并明示估算家数，替代一律中档；有真实日营收按真实
 *    数，详细店读不到仍中档，旧保单不回改。
 * 默认开局零变化、旧档可读。加载方式同 v259。 */
import { test, expect } from 'vitest';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createGame, ev } from './harness.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const load = (g, f) => runInContext(fs.readFileSync(path.join(SB, f), 'utf8'), g, { filename: f });
const J = (g, code) => JSON.parse(ev(g, `JSON.stringify(${code})`));
const cash = g => ev(g, 'GAME.state.money.cash');

/* ================= 1) 税务估算口径标注 ================= */
function taxGame(cashYuan = 5000000) {
  const g = createGame(); // 开局第 214 天（2026-12-03）
  load(g, 'taxfile.js');
  ev(g, `GAME.state.money.cash = ${cashYuan};
    finLedgerMonths = function (year) {
      if (year === 2026) return [{ ym: '2026-12', revC: 1060000000,
        netC: 100000000, foodC: 545000000, taxC: 10000000, days: 30 }];
      if (year === 2025) return [{ ym: '2025-12', revC: 530000000,
        netC: 40000000, foodC: 272500000, taxC: 5000000, days: 30 }];
      return [];
    };
    SIM = { tax: {
      history: [{ day: 210, period: '2026年11月', taxDue: 100000 },
        { day: 100, period: '2025年11月', taxDue: 300000 }],
      pendingReturns: [{ id: 'CIT-2026年Q3', period: '2026年Q3', taxDue: 50000 }] } };`);
  return g;
}

test('税务：估算总额与分项统一标注估算口径，计算不变，实缴数不带标注', () => {
  const g = taxGame();
  const ov = J(g, 'taxfileOverview()');
  // 计算与 v2.59 一字不变：增值税 24万、附加 2.88万、企税 27.5万
  expect(ov.estimate).toMatchObject({ vatYuan: 240000, surtaxYuan: 28800,
    citYuan: 275000, totalYuan: 543800, basisLabel: '估算' });
  expect(ov.estimateLabel).toBe('估算');
  expect(ov.estimate.note).toContain('这是估算');
  expect(ov.balanceYuan).toBe(393800);
  const html = ev(g, 'taxfileHTML()');
  expect(html).toContain('估算应缴（估算）¥543,800');
  expect(html).toContain('增值税（估算）¥240,000');
  expect(html).toContain('附加（估算）¥28,800');
  expect(html).toContain('企业所得税（估算）¥275,000');
  expect(html).toContain('按估算还差 ¥393,800');
  expect(html).toContain('季度预缴（按估算）¥393,800');
  expect(html).toContain('汇算多退少补（按全年估算）');
  // 已申报是实缴数，不带估算标注
  expect(html).toContain('已申报 ¥150,000（已缴 ¥100,000、申报单待缴 ¥50,000）');
  expect(html).not.toContain('已申报（估算）');
  expect(cash(g)).toBe(5000000);
  expect(ev(g, 'GAME.state.taxfile')).toBeUndefined();
});

test('税务：预缴与汇算记录、顾问预计省多少都带估算口径', () => {
  const g = taxGame();
  const pre = J(g, 'GAME.mut.taxfile.prepayQuarter()');
  expect(pre).toMatchObject({ ok: true, amountYuan: 393800 });
  expect(pre.text).toContain('按估算算：今年以来估算应缴 ¥543,800');
  expect(pre.text).toContain('现金已真扣');
  const settle = J(g, 'GAME.mut.taxfile.annualSettle(2025)');
  expect(settle).toMatchObject({ ok: true, refundYuan: 53100 });
  expect(settle.text).toContain('全年估算应缴（估算）¥246,900');

  const g2 = taxGame();
  const hire = J(g2, 'GAME.mut.taxfile.hireAdvisor()');
  expect(hire.text).toContain('省下的按估算记台账');
  const ov = J(g2, 'taxfileOverview()');
  for (const sg of ov.suggestions) {
    expect(sg.basisLabel).toBe('估算');
    expect(sg.desc).toContain('预计省（估算）');
  }
  const html = ev(g2, 'taxfileHTML()');
  expect(html).toContain('落地这条，预计省（估算）¥75,600');
  const ap = J(g2, `GAME.mut.taxfile.applySuggestion('invoice')`);
  expect(ap.text).toContain('预计省下（估算）¥75,600');
  const again = J(g2, `GAME.mut.taxfile.applySuggestion('invoice')`);
  expect(again.reason).toContain('按估算省下的 ¥75,600');
  expect(ev(g2, 'taxfileHTML()')).toContain('今年建议已按估算省下 ¥75,600');
  // 已省超估算两成的风险提示两边都带标注
  J(g2, `GAME.mut.taxfile.applySuggestion('smallmicro')`);
  expect(J(g2, 'taxfileOverview()').savingsRiskNote)
    .toContain('已按估算省下的 ¥295,600 超过估算应缴（估算）两成');
});

/* ================= 2) 海外月费走店里口袋 ================= */
function overseasGame(cashYuan = 5000000) {
  const g = createGame();
  load(g, 'overseas.js');
  ev(g, `GAME.state.money.cash = ${cashYuan}; GAME.state.money.loan = 0;`);
  return g;
}
/* 新加坡店样本：筹备 80万 + 开业 15万，经营净额 130万全进现金；
 * 口袋/预拨按参数注入，跨境海运月费 ¥18,000 与本地供应商
 * 月费 ¥9,000 都在第 215 天到期，逐日结算水位已到 215 天，
 * tick(215) 只走月费、不混逐日结算。 */
function injectOverseas(g, pocket = 50000) {
  ev(g, `GAME.state.overseas = {
    stores: [{ id: 'ov-store-1', storeNo: 1, marketId: 'singapore', status: 'open',
      openedDay: 150, openCost: 150000, rentMonth: 98000, laborMonth: 26000,
      debtCny: 0, receivableCny: 0, lastSettledDay: 215, regionSetupAllocCny: 0,
      workingCashCny: ${pocket}, advanceOutstandingCny: ${pocket},
      advanceGivenCny: ${pocket}, advanceRecalledCny: 0, advanceAutoRepaidCny: 0,
      advanceRecords: [],
      localSupply: { kind: 'supplier', status: 'active', builtDay: 185,
        buildCost: 90000, monthlyFee: 9000, nextChargeDay: 215,
        totalPaid: 90000, stoppedReason: '', stoppedDay: null },
      ledger: [],
      totals: { days: 64, revenueCny: 2600000, costCny: 1300000,
        netCny: 1300000, cashDeltaCny: 1300000 } }],
    supplies: [{ marketId: 'singapore', mode: 'sea', status: 'active',
      builtDay: 185, buildCost: 260000, monthlyFee: 18000,
      nextChargeDay: 215, totalPaid: 260000, stoppedReason: '', stoppedDay: null }],
    prep: { marketId: 'singapore', status: 'ready', spent: 800000,
      openedStoreId: 'ov-store-1', history: [] },
    prepHistory: [], store: null, supply: null, log: [], lastTickDay: 214, seq: 3 };`);
}
const store1 = g => J(g, 'overseasOverview()').stores[0];

test('海外月费：口袋够时全从口袋付，公司现金不动，贡献对平', () => {
  const g = overseasGame();
  injectOverseas(g, 50000);
  const before = J(g, `overseasStoreContribution('ov-store-1')`);
  expect(before).toMatchObject({ monthlyFeesCny: 0, balanced: true });
  const tick = J(g, 'overseasV259Tick(215)');
  // charged 只记真扣公司现金的：月费一分不进
  expect(tick).toMatchObject({ ok: true, charged: 0,
    monthlyFeePocketUsed: 27000, monthlyFeeDebtAdded: 0 });
  expect(cash(g)).toBe(5000000);
  const so = store1(g);
  expect(so.workingCapital.cashCny).toBe(23000);
  expect(so.workingCapital.outstandingCny).toBe(50000); // 预拨欠账不因花口袋变少
  expect(so.debtCny).toBe(0);
  expect(so.monthlyFeesCny).toBe(27000);
  expect(so.localSupply.status).toBe('active');
  expect(J(g, 'overseasOverview()').supply.status).toBe('active');
  const contrib = J(g, `overseasStoreContribution('ov-store-1')`);
  expect(contrib.monthlyFeesCny).toBe(27000);
  expect(contrib.contributionCny).toBe(before.contributionCny - 27000);
  expect(contrib.balanced).toBe(true);
  expect(contrib.unsettledCny).toBe(23000); // = 口袋剩余
  const log = J(g, 'overseasOverview()').log.map(e => e.text).join('\n');
  expect(log).toContain('没扣公司现金');
  expect(ev(g, 'overseasHTML()')).toContain('月维护费也从口袋付');
  // 幂等：同一天再 tick 不重复扣月费
  expect(J(g, 'overseasV259Tick(215)').monthlyFeePocketUsed).toBe(0);
  expect(store1(g).workingCapital.cashCny).toBe(23000);
});

test('海外月费：口袋不够记欠账明示，供应链不停，公司现金不动', () => {
  const g = overseasGame(1000); // 公司现金见底也不影响月费走口袋/欠账
  injectOverseas(g, 10000);
  const tick = J(g, 'overseasV259Tick(215)');
  expect(tick).toMatchObject({ charged: 0,
    monthlyFeePocketUsed: 10000, monthlyFeeDebtAdded: 17000 });
  expect(cash(g)).toBe(1000);
  const so = store1(g);
  expect(so.workingCapital.cashCny).toBe(0);
  expect(so.debtCny).toBe(17000);
  expect(so.monthlyFeesCny).toBe(27000);
  // 付不起不再停下：两条供应链都照常走着，下回照常扣
  expect(so.localSupply.status).toBe('active');
  expect(so.localSupply.nextChargeDay).toBe(245);
  expect(J(g, 'overseasOverview()').supply.status).toBe('active');
  const contrib = J(g, `overseasStoreContribution('ov-store-1')`);
  expect(contrib.balanced).toBe(true);
  expect(contrib.unsettledCny).toBe(-17000); // = −欠账
  const log = J(g, 'overseasOverview()').log.map(e => e.text).join('\n');
  expect(log).toContain('记成这家店的欠账');
  expect(log).not.toContain('先停下了');
});

test('海外月费：恢复先付的一个月也走口袋/欠账，现金不够照样恢复', () => {
  const g = overseasGame(0);
  injectOverseas(g, 5000);
  ev(g, `GAME.state.overseas.stores[0].localSupply.status = 'stopped';
    GAME.state.overseas.supplies[0].status = 'stopped';`);
  const local = J(g, `GAME.mut.overseas.resumeLocalSupply('ov-store-1')`);
  expect(local).toMatchObject({ ok: true, pocketUsed: 5000, debtAdded: 4000 });
  expect(local.text).toContain('没扣公司现金');
  const line = J(g, `GAME.mut.overseas.resumeSupply('singapore')`);
  expect(line).toMatchObject({ ok: true, pocketUsed: 0, debtAdded: 18000 });
  expect(cash(g)).toBe(0);
  const so = store1(g);
  expect(so.debtCny).toBe(22000);
  expect(so.monthlyFeesCny).toBe(27000);
  expect(J(g, `overseasStoreContribution('ov-store-1')`).balanced).toBe(true);
});

test('海外月费：跨境同市场两家共用只收一次、平摊各店口袋欠账', () => {
  const g = overseasGame();
  injectOverseas(g, 0);
  ev(g, `var s2 = JSON.parse(JSON.stringify(GAME.state.overseas.stores[0]));
    s2.id = 'ov-store-2'; s2.storeNo = 2; s2.localSupply = null;
    s2.prepSpentCny = 800000;
    s2.workingCashCny = 20000; s2.advanceOutstandingCny = 20000;
    s2.advanceGivenCny = 20000;
    GAME.state.overseas.stores.push(s2);
    GAME.state.overseas.stores[0].localSupply = null;
    GAME.state.overseas.supplies[0].monthlyFee = 18001;`);
  const tick = J(g, 'overseasV259Tick(215)');
  // 18001 平摊：第一家 9001（余数记第一家）记欠账，第二家 9000 口袋付
  expect(tick).toMatchObject({ charged: 0,
    monthlyFeePocketUsed: 9000, monthlyFeeDebtAdded: 9001 });
  expect(cash(g)).toBe(5000000);
  const stores = J(g, 'overseasOverview()').stores;
  expect(stores[0]).toMatchObject({ debtCny: 9001, monthlyFeesCny: 9001 });
  expect(stores[1].workingCapital.cashCny).toBe(11000);
  expect(stores[1].monthlyFeesCny).toBe(9000);
  for (const id of ['ov-store-1', 'ov-store-2']) {
    expect(J(g, `overseasStoreContribution('${id}')`).balanced).toBe(true);
  }
});

test('海外月费：店没开业先记线路账，开业整笔转店欠账', () => {
  const g = overseasGame();
  ev(g, `GAME.state.overseas = {
    stores: [], prepHistory: [], store: null, supply: null,
    supplies: [{ marketId: 'singapore', mode: 'sea', status: 'active',
      builtDay: 185, buildCost: 260000, monthlyFee: 18000,
      nextChargeDay: 215, totalPaid: 260000, stoppedReason: '', stoppedDay: null }],
    prep: { marketId: 'singapore', status: 'ready', ordinal: 1, spent: 940000,
      openedStoreId: null, history: [], readyDay: 214 },
    log: [], lastTickDay: 214, seq: 1 };`);
  const tick = J(g, 'overseasV259Tick(215)');
  expect(tick).toMatchObject({ charged: 0, monthlyFeeDebtAdded: 18000 });
  expect(cash(g)).toBe(5000000);
  expect(J(g, 'overseasOverview()').supply.feeDebtCny).toBe(18000);
  expect(ev(g, 'overseasHTML()')).toContain('线路账上还欠着月费 ¥18,000');
  const open = J(g, 'GAME.mut.overseas.openStore()');
  expect(open).toMatchObject({ ok: true, transferredFeeDebtCny: 18000, debtCny: 18000 });
  expect(J(g, 'overseasOverview()').supply.feeDebtCny).toBe(0);
  expect(store1(g).monthlyFeesCny).toBe(18000);
  expect(J(g, `overseasStoreContribution('ov-store-1')`).balanced).toBe(true);
});

/* ================= 3) 聚合店营收估算分档 ================= */
function riskGame(cashYuan = 5000000) {
  const g = createGame();
  load(g, 'riskmgmt.js');
  ev(g, `GAME.state.money.cash = ${cashYuan}; GAME.state.money.loan = 0;`);
  return g;
}
const quote = (g, kind) => J(g, 'riskmgmtOverview()').policies[kind].quote;

test('保险：聚合店无日营收按城市/规模估算分档并明示估算家数', () => {
  const g = riskGame();
  ev(g, `GAME.state.stores = { total: 5, list: [
      { id: 1, name: '广州1店', city: '广州', revenue: 6000 },
      { id: 2, name: '广州2店', city: '广州', revenue: 2000 } ] };
    GAME.state.sim2 = { aggStores: [
      { id: 'agg_1', name: '成都聚合1店', city: '成都', seats: 20, area: 60, staff: 5, status: '营业中' },
      { id: 'agg_2', name: '上海聚合2店', city: '上海', seats: 120, area: 240, staff: 14, status: '营业中' },
      { id: 'agg_3', name: '广州聚合3店', city: '广州', seats: 50, area: 180, staff: 12, status: '营业中' } ] };`);
  // 估算日营收：成都小店低档、上海大店高档、广州参照店中档
  expect(ev(g, `RISK_PARAMS.aggregatePremiumEstimate.baseDailyRevenueYuan`)).toBe(6000);
  const pq = quote(g, 'property');
  expect(pq.tierBreakdown.map(e => [e.tier, e.storeCount]))
    .toEqual([['low', 2], ['mid', 2], ['high', 1]]);
  expect(pq).toMatchObject({ estimatedRevenueCount: 3, unknownRevenueCount: 0,
    premiumYuan: 2 * 1900 + 2 * 2100 + 2300 });
  expect(quote(g, 'interruption').premiumYuan).toBe(2 * 220 + 2 * 700 + 1700);
  expect(quote(g, 'public')).toMatchObject({ premiumYuan: 5 * 1200,
    estimatedRevenueCount: null }); // 公众责任险照旧一口价
  const html = ev(g, 'riskmgmtHTML()');
  expect(html).toContain('其中 3 家聚合店没有日营收账，按所在城市与店面规模估算分档');
  expect(html).not.toContain('先按中档算');
  expect(ev(g, `'riskmgmt' in GAME.state`)).toBe(false); // 只读不落键
  // 投保把估算家数记进保单，日志明示
  const buy = J(g, `GAME.mut.riskmgmt.buyInsurance('property')`);
  expect(buy.ok).toBe(true);
  expect(buy.policy).toMatchObject({ premiumYuan: 10300, estimatedRevenueCount: 3 });
  expect(buy.text).toContain('3 家聚合店没有日营收账');
  expect(cash(g)).toBe(5000000 - 10300);
});

test('保险：聚合店有真实日营收按真实数，详细店读不到仍中档，两边不重复算', () => {
  const g = riskGame();
  ev(g, `GAME.state.stores = { total: 4, list: [
      { id: 1, name: '广州1店', city: '广州', revenue: 6000 },
      { id: 2, name: '广州2店', city: '广州' } ] };
    GAME.state.sim2 = { aggStores: [
      { id: 'agg_1', name: '上海聚合1店', city: '上海', revenue: 12000, seats: 20, area: 60, staff: 5 },
      { id: 'agg_2', name: '成都聚合2店', city: '成都', seats: 20, area: 60, staff: 5 },
      { id: 'agg_3', name: '成都聚合3店', city: '成都', seats: 20, area: 60, staff: 5, status: '已关闭' },
      { id: 'agg_4', name: '成都聚合4店', city: '成都', seats: 20, area: 60, staff: 5 } ] };`);
  const pq = quote(g, 'property');
  // 详细中档 1 + 聚合真实高档 1 + 聚合估算低档 1 + 详细读不到中档 1
  // （已关闭的聚合店不算，名册多出的店不超过总数 4 家）
  expect(pq.tierBreakdown.map(e => [e.tier, e.storeCount]))
    .toEqual([['low', 1], ['mid', 2], ['high', 1]]);
  expect(pq).toMatchObject({ estimatedRevenueCount: 1, unknownRevenueCount: 1 });
  expect(ev(g, 'riskmgmtHTML()')).toContain(
    '其中 1 家聚合店没有日营收账，按所在城市与店面规模估算分档，另有 1 家店的日营收读不到，先按中档算');
  // 没有聚合名册时照旧：读不到全按中档、估算家数 0
  ev(g, 'delete GAME.state.sim2;');
  expect(quote(g, 'property')).toMatchObject({ estimatedRevenueCount: 0,
    unknownRevenueCount: 3 });
});

test('保险：旧保单不回改，估算变了只影响续保报价', () => {
  const g = riskGame();
  ev(g, `GAME.state.stores = { total: 2, list: [
      { id: 1, name: '广州1店', city: '广州', revenue: 6000 } ] };
    GAME.state.sim2 = { aggStores: [
      { id: 'agg_1', name: '成都聚合1店', city: '成都', seats: 20, area: 60, staff: 5 } ] };
    GAME.state.riskmgmt = { policies: { property: {
        kind: 'property', premiumYuan: 4200, coverYuan: 1000000,
        deductibleYuan: 5000, storeCount: 2, startDay: 100, endDay: 464,
        status: '生效中', paidTotalYuan: 0,
        premiumTierBreakdown: [
          { tier: 'low', storeCount: 0, premiumPerStoreYuan: 1900 },
          { tier: 'mid', storeCount: 2, premiumPerStoreYuan: 2100 },
          { tier: 'high', storeCount: 0, premiumPerStoreYuan: 2300 }],
        unknownRevenueCount: 1 } },
      claims: [], drills: {}, log: [], incidents: [], incidentArrears: [],
      lastDay: 214, lastTickDay: 214, seq: 1 };`);
  const ov = J(g, 'riskmgmtOverview()');
  // 旧保单按投保时保费走，估算家数旧档没有记作暂无
  expect(ov.policies.property.policy).toMatchObject({ premiumYuan: 4200,
    estimatedRevenueCount: null, unknownRevenueCount: 1 });
  // 眼下报价已按估算分档（中 1 + 低 1），与旧单不同也不回改旧单
  expect(ov.policies.property.quote).toMatchObject({ premiumYuan: 2100 + 1900,
    estimatedRevenueCount: 1 });
  expect(ev(g, 'riskmgmtHTML()')).toContain('这份保单投保时保费 ¥4,200');
  expect(cash(g)).toBe(5000000);
});
