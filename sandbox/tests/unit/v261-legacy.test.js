/* twin v2.61 · 遗留收尾（4/4）：
 * 1) 海外欠账催收：欠账逐笔记日子、账龄 30/60/90 天分档明示
 *    与自动提醒；母公司注资补欠（真扣现金、记往来不双计）、
 *    谈判展期（真扣谈判费、冻结罚息与信誉收紧）、暂停营业
 *    止损联动提示；欠满 30 天逐日罚息，本地信誉受损走单一
 *    出口封顶（来客最多少 15%），还清恢复。现金不够整笔
 *    拒绝零副作用，没欠账零变化。
 * 2) 聚合店保险估算校准：同城详细店真实日营收均值回锚
 *    （没有同城用全部详细店均值，都读不到维持城市规模估算
 *    并明示），聚合店出险理赔记录够三起参一截；估算值与
 *    依据在报价/保单界面明示，旧保单不回改、续保才重算；
 *    校准前后各档期望赔付率测算，校准后落在 55%–85%。
 * 默认开局零变化、旧档可读。加载方式同 v260。 */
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

/* ================= 1) 海外欠账催收 ================= */
function overseasGame(cashYuan = 5000000) {
  const g = createGame(); // 开局第 214 天
  load(g, 'overseas.js');
  ev(g, `GAME.state.money.cash = ${cashYuan}; GAME.state.money.loan = 0;`);
  return g;
}
/* 新加坡店样本：筹备 80 万 + 开业 15 万。欠账 debt 视为亏损
 * 没付出去的那截：经营净额 130 万减欠账、现金变化 130 万，
 * 贡献对平（尚未结清 = −欠账）。tranches 为逐笔欠账日子。 */
function injectOverseas(g, { debt = 0, tranches = [], status = 'open',
  lastSettledDay = 214, lastTickDay = 214 } = {}) {
  ev(g, `GAME.state.overseas = {
    stores: [{ id: 'ov-store-1', storeNo: 1, marketId: 'singapore',
      status: ${JSON.stringify(status)},
      openedDay: 100, openCost: 150000, rentMonth: 98000, laborMonth: 26000,
      debtCny: ${debt}, debtTranches: ${JSON.stringify(tranches)},
      receivableCny: 0, lastSettledDay: ${lastSettledDay},
      regionSetupAllocCny: 0,
      workingCashCny: 0, advanceOutstandingCny: 0, advanceGivenCny: 0,
      advanceRecalledCny: 0, advanceAutoRepaidCny: 0, advanceRecords: [],
      localSupply: null, ledger: [],
      totals: { days: 64, revenueCny: 2600000, costCny: ${1300000 + debt},
        netCny: ${1300000 - debt}, cashDeltaCny: 1300000 } }],
    supplies: [],
    prep: { marketId: 'singapore', status: 'ready', spent: 800000,
      openedStoreId: 'ov-store-1', history: [] },
    prepHistory: [], store: null, supply: null, log: [],
    lastTickDay: ${lastTickDay}, seq: 3 };`);
}
const store1 = g => J(g, 'overseasOverview()').stores[0];
const debtInfo = g => J(g, `overseasStoreDebt('ov-store-1')`);

test('欠账账龄：30/60/90 天分档明示，信誉出口封顶少 15%', () => {
  const g = overseasGame();
  injectOverseas(g, { debt: 40000, tranches: [
    { day: 214, amountCny: 10000 }, { day: 184, amountCny: 10000 },
    { day: 154, amountCny: 10000 }, { day: 124, amountCny: 10000 } ] });
  const di = debtInfo(g);
  expect(di).toMatchObject({ available: true, debtCny: 40000, sinceDay: 124,
    ageDays: 90, band: 3, bandLabel: '欠满 90 天', agedCny: 30000,
    trafficFactor: 0.85, premiumUpliftRate: 0.075 });
  expect(di.buckets).toEqual({ under30Cny: 10000, d30Cny: 10000,
    d60Cny: 10000, d90Cny: 10000 });
  expect(di.reminder).toContain('来客约少 15%');
  expect(di.reminder).toContain('逐日添罚息');
  expect(ev(g, `GAME.sel.overseasDebtTrafficFactor('ov-store-1')`)).toBe(0.85);
  expect(store1(g).debt.band).toBe(3);
  const html = ev(g, 'overseasHTML()');
  expect(html).toContain('欠账催收');
  expect(html).toContain('还没满 30 天 ¥10,000');
  expect(html).toContain('欠满 90 天 ¥10,000');
  expect(html).toContain(`GAME.mut.overseas.injectDebtCapital('ov-store-1')`);
  expect(html).toContain(`GAME.mut.overseas.negotiateDebtExtension('ov-store-1')`);
  expect(html).toContain('暂停营业止损');
  // 只读不落新键、不动现金
  expect(cash(g)).toBe(5000000);
  // 边界：欠了 29 天还没进档，来客不受影响
  const g2 = overseasGame();
  injectOverseas(g2, { debt: 10000, tranches: [{ day: 185, amountCny: 10000 }] });
  expect(debtInfo(g2)).toMatchObject({ ageDays: 29, band: 0, trafficFactor: 1 });
  expect(debtInfo(g2).reminder).toContain('拖满 30 天起');
});

test('注资补欠：部分清先还最久的、全清恢复信誉，往来不双计贡献对平', () => {
  const g = overseasGame();
  injectOverseas(g, { debt: 40000, tranches: [
    { day: 124, amountCny: 10000 }, { day: 154, amountCny: 30000 } ] });
  expect(J(g, `overseasStoreContribution('ov-store-1')`).balanced).toBe(true);
  const part = J(g, `GAME.mut.overseas.injectDebtCapital('ov-store-1', 15000)`);
  expect(part).toMatchObject({ ok: true, amountCny: 15000, debtCny: 25000,
    cleared: false, trafficFactor: 0.9 }); // 最久一笔清掉，剩下欠满 60 天档
  expect(cash(g)).toBe(5000000 - 15000);
  expect(debtInfo(g)).toMatchObject({ sinceDay: 154, ageDays: 60, band: 2 });
  const contrib = J(g, `overseasStoreContribution('ov-store-1')`);
  expect(contrib.transfers.inCny).toBe(15000);
  expect(contrib.balanced).toBe(true);
  expect(contrib.unsettledCny).toBe(-25000);
  const full = J(g, `GAME.mut.overseas.injectDebtCapital('ov-store-1')`);
  // v2.62 起还清后信誉每 7 天缓一档：还清时是欠满 60 天档，
  // 来客先仍少 10%，还差 14 天完全回到平常，不再立即全恢复
  expect(full).toMatchObject({ ok: true, amountCny: 25000, debtCny: 0,
    cleared: true, trafficFactor: 0.9, recoveryActive: true,
    recoveryDaysRemaining: 14 });
  expect(cash(g)).toBe(5000000 - 40000);
  expect(debtInfo(g)).toMatchObject({ debtCny: 0, ageDays: null, band: 0,
    reputationBand: 2, recoveryActive: true });
  expect(J(g, `overseasStoreContribution('ov-store-1')`).balanced).toBe(true);
  expect(ev(g, 'overseasHTML()')).not.toContain('欠账催收');
  expect(ev(g, 'overseasHTML()')).toContain('还差 14 天');
  // 没欠账再注资：拒绝、零变化
  const snap = ev(g, 'JSON.stringify(GAME.state.overseas)');
  expect(J(g, `GAME.mut.overseas.injectDebtCapital('ov-store-1')`).ok).toBe(false);
  expect(ev(g, 'JSON.stringify(GAME.state.overseas)')).toBe(snap);
  expect(cash(g)).toBe(5000000 - 40000);
});

test('注资与谈判：现金不够整笔拒绝、零副作用；超欠账也拒绝', () => {
  const g = overseasGame(5000);
  // v2.62 谈判费分档后 10 万欠账谈判费降到 ¥3,900，改用
  // 30 万欠账（谈判费 ¥8,650）保持现金不够的场景
  injectOverseas(g, { debt: 300000, tranches: [{ day: 124, amountCny: 300000 }] });
  const snap = ev(g, 'JSON.stringify(GAME.state.overseas)');
  const inj = J(g, `GAME.mut.overseas.injectDebtCapital('ov-store-1', 6000)`);
  expect(inj.ok).toBe(false);
  expect(inj.reason).toContain('什么都没动');
  const neg = J(g, `GAME.mut.overseas.negotiateDebtExtension('ov-store-1')`);
  expect(neg.ok).toBe(false); // 谈判费 8650 > 现金 5000
  expect(ev(g, 'JSON.stringify(GAME.state.overseas)')).toBe(snap);
  expect(cash(g)).toBe(5000);
  const g2 = overseasGame();
  injectOverseas(g2, { debt: 10000, tranches: [{ day: 200, amountCny: 10000 }] });
  const snap2 = ev(g2, 'JSON.stringify(GAME.state.overseas)');
  expect(J(g2, `GAME.mut.overseas.injectDebtCapital('ov-store-1', 10001)`).ok)
    .toBe(false);
  expect(ev(g2, 'JSON.stringify(GAME.state.overseas)')).toBe(snap2);
  expect(cash(g2)).toBe(5000000);
});

test('谈判展期：真扣谈判费、冻结罚息与信誉，展期中不重复谈，到期恢复催收', () => {
  const g = overseasGame();
  injectOverseas(g, { debt: 100000, status: 'paused',
    tranches: [{ day: 124, amountCny: 100000 }] });
  // v2.62 谈判费分档：底数 1000 + 头 2 万 5% + 接着 3 万 3%
  // + 余下 5 万 2% = 3900；谈妥后信誉每 7 天缓一档不立即全回
  expect(debtInfo(g).negotiationFeeCny).toBe(3900);
  const neg = J(g, `GAME.mut.overseas.negotiateDebtExtension('ov-store-1')`);
  expect(neg).toMatchObject({ ok: true, feeCny: 3900, debtCny: 100000,
    extensionUntilDay: 259, extensionDays: 45, trafficFactor: 0.85,
    recoveryActive: true, recoveryDaysRemaining: 21,
    nextNegotiationFeeCny: 5850 });
  expect(cash(g)).toBe(5000000 - 3900);
  expect(debtInfo(g)).toMatchObject({ extensionActive: true, trafficFactor: 0.85,
    penaltyPerDayCny: 0 });
  expect(debtInfo(g).reminder).toContain('谈妥展期');
  const contrib = J(g, `overseasStoreContribution('ov-store-1')`);
  expect(contrib.debtNegotiationFeesCny).toBe(3900);
  expect(contrib.balanced).toBe(true);
  // 展期中重复谈：拒绝不扣钱
  expect(J(g, `GAME.mut.overseas.negotiateDebtExtension('ov-store-1')`).ok)
    .toBe(false);
  expect(cash(g)).toBe(5000000 - 3900);
  // 展期里过一天：不添罚息（暂停日只付租金）
  const tick = J(g, 'overseasV256Tick(215)');
  expect(tick.debtPenaltyCny).toBe(0);
  expect(store1(g).debtCny).toBe(100000);
  // 展期到期后：罚息接着添（欠满部分 10 万 × 万分之五 = 50/天），记录提醒
  ev(g, `GAME.state.time.day = 260;
    GAME.state.overseas.lastTickDay = 259;
    GAME.state.overseas.stores[0].lastSettledDay = 259;`);
  const tick2 = J(g, 'overseasV256Tick(260)');
  expect(tick2.debtPenaltyCny).toBe(50);
  expect(store1(g).debtCny).toBe(100050);
  expect(debtInfo(g).trafficFactor).toBe(0.85);
  const log = J(g, 'overseasOverview()').log.map(e => e.text).join('\n');
  expect(log).toContain('展期到期了');
  // 再谈一轮谈判费更贵（第二回乘 1.5 倍，欠账添了罚息基数也涨：
  // (1000+1000+900+1001)×1.5=5852）
  const neg2 = J(g, `GAME.mut.overseas.negotiateDebtExtension('ov-store-1')`);
  expect(neg2).toMatchObject({ ok: true, feeCny: 5852 });
  expect(J(g, `overseasStoreContribution('ov-store-1')`).balanced).toBe(true);
});

test('罚息：欠满 30 天起逐日添、跨档自动提醒，贡献对平', () => {
  const g = overseasGame();
  injectOverseas(g, { debt: 100000, status: 'paused',
    tranches: [{ day: 185, amountCny: 100000 }] }); // 第 214 天欠了 29 天
  ev(g, 'GAME.state.time.day = 215;');
  const tick = J(g, 'overseasV256Tick(215)'); // 满 30 天
  expect(tick.debtPenaltyCny).toBe(50);
  const so = store1(g);
  expect(so.debtCny).toBe(100050);
  expect(so.debt.buckets).toMatchObject({ under30Cny: 50, d30Cny: 100000 });
  expect(so.debt.penaltyTotalCny).toBe(50);
  expect(so.ledger[so.ledger.length - 1]).toMatchObject({
    day: 215, debtPenaltyCny: 50, debtBand: 1, debtTrafficFactor: 0.95 });
  const log = J(g, 'overseasOverview()').log.map(e => e.text).join('\n');
  expect(log).toContain('欠账拖进新一档');
  const contrib = J(g, `overseasStoreContribution('ov-store-1')`);
  expect(contrib.debtPenaltyCny).toBe(50);
  expect(contrib.balanced).toBe(true);
  // 幂等：同一天再 tick 不重复添罚息
  expect(J(g, 'overseasV256Tick(215)').debtPenaltyCny).toBe(0);
  expect(store1(g).debtCny).toBe(100050);
});

test('信誉收紧真进逐日账：来客少 15%、当地采购差价抬高；没欠账零变化', () => {
  const aged = overseasGame();
  injectOverseas(aged, { debt: 100000, tranches: [{ day: 124, amountCny: 100000 }] });
  J(aged, 'overseasV256Tick(215)');
  const agedEntry = store1(aged).ledger.at(-1);
  expect(agedEntry).toMatchObject({ debtTrafficFactor: 0.85,
    localPremiumRate: 0.325 }); // 25% + 7.5 个百分点
  const clean = overseasGame();
  injectOverseas(clean, { debt: 0 });
  J(clean, 'overseasV256Tick(215)');
  const cleanEntry = store1(clean).ledger.at(-1);
  expect(cleanEntry).toMatchObject({ debtTrafficFactor: 1,
    localPremiumRate: 0.25, debtPenaltyCny: 0 });
  expect(agedEntry.revenueCny / cleanEntry.revenueCny).toBeCloseTo(0.85, 2);
  // 没欠账时注资/谈判都拒绝且零变化
  const snap = ev(clean, 'JSON.stringify(GAME.state.overseas)');
  expect(J(clean, `GAME.mut.overseas.injectDebtCapital('ov-store-1')`).ok).toBe(false);
  expect(J(clean, `GAME.mut.overseas.negotiateDebtExtension('ov-store-1')`).ok).toBe(false);
  expect(ev(clean, 'JSON.stringify(GAME.state.overseas)')).toBe(snap);
});

test('暂停营业止损联动：欠账时提示租金与账龄照走', () => {
  const g = overseasGame();
  injectOverseas(g, { debt: 50000, tranches: [{ day: 154, amountCny: 50000 }] });
  expect(debtInfo(g).pauseHint).toContain('暂停营业止损');
  const r = J(g, `GAME.mut.overseas.pauseStore('ov-store-1')`);
  expect(r.ok).toBe(true);
  expect(r.text).toContain('欠账账龄照样往前走');
  expect(debtInfo(g).pauseHint).toContain('已经暂停营业止损');
  expect(ev(g, 'overseasHTML()')).toContain('铺面租金照付');
});

test('旧档欠账没记日子：账龄从记账那天起算并明示，不回头编日子', () => {
  const g = overseasGame();
  injectOverseas(g, { debt: 50000, tranches: [] });
  ev(g, 'delete GAME.state.overseas.stores[0].debtTranches;');
  const di = debtInfo(g);
  expect(di).toMatchObject({ debtCny: 50000, ageDays: 0, band: 0,
    legacyCny: 50000, trafficFactor: 1 });
  expect(di.reminder).toContain('旧账，没记下欠下的日子');
  expect(ev(g, 'overseasRestore()')).toBe(true);
  const so = store1(g);
  expect(so.debt.tranches).toEqual([{ day: 214, amountCny: 50000,
    kind: 'debt', legacy: true }]);
  expect(J(g, `overseasStoreContribution('ov-store-1')`).balanced).toBe(true);
});

/* ================= 2) 聚合店保险估算校准 ================= */
function riskGame(cashYuan = 5000000) {
  const g = createGame();
  load(g, 'riskmgmt.js');
  ev(g, `GAME.state.money.cash = ${cashYuan}; GAME.state.money.loan = 0;`);
  return g;
}
const quote = (g, kind) => J(g, 'riskmgmtOverview()').policies[kind].quote;

test('保险校准：同城详细店真实日营收均值回锚，估算值与依据明示', () => {
  const g = riskGame();
  ev(g, `GAME.state.stores = { total: 4, list: [
      { id: 1, name: '广州1店', city: '广州', revenue: 8000 },
      { id: 2, name: '广州2店', city: '广州', revenue: 10000 } ] };
    GAME.state.sim2 = { aggStores: [
      { id: 'agg_1', name: '广州聚合1店', city: '广州', seats: 50, area: 180, staff: 12 },
      { id: 'agg_2', name: '成都聚合2店', city: '成都', seats: 20, area: 60, staff: 5 } ] };`);
  const pq = quote(g, 'property');
  // 广州聚合店按同城均值 9000 回锚落高档（校准前 6000 中档）；
  // 成都同城没详细店，按全部均值 9000×成都系数×规模 0.45=3645 落低档
  expect(pq.estimatedRevenueDetails.map(d =>
    [d.city, d.estimatedDailyRevenueYuan, d.previousEstimatedDailyRevenueYuan, d.basis]))
    .toEqual([['广州', 9000, 6000, 'same-city'], ['成都', 3645, 2430, 'overall']]);
  expect(pq.estimatedRevenueDetails[0].basisLabel)
    .toContain('广州 2 家逐店记账门店的真实日营收均值 ¥9,000 对照');
  expect(pq.tierBreakdown.map(e => [e.tier, e.storeCount]))
    .toEqual([['low', 1], ['mid', 0], ['high', 3]]);
  expect(pq.premiumYuan).toBe(1900 + 3 * 2300);
  expect(pq.estimatedRevenueBasis).toMatchObject({ count: 2,
    estimatedAvgDailyRevenueYuan: 6323, previousAvgDailyRevenueYuan: 4215,
    detailedStoreCount: 2 });
  const html = ev(g, 'riskmgmtHTML()');
  expect(html).toContain('2 家没逐店记账的店估算日营收平均 ¥6,323（校准前平均 ¥4,215）');
  expect(html).toContain('1 家按同城逐店记账门店的真实日营收均值对照估算');
  expect(ev(g, `'riskmgmt' in GAME.state`)).toBe(false); // 只读不落键
  // 投保把估算依据记进保单
  const buy = J(g, `GAME.mut.riskmgmt.buyInsurance('property')`);
  expect(buy.ok).toBe(true);
  expect(buy.policy.estimatedRevenueBasis).toMatchObject({ count: 2,
    estimatedAvgDailyRevenueYuan: 6323 });
  expect(buy.text).toContain('估算日营收平均 ¥6,323');
  expect(cash(g)).toBe(5000000 - 8800);
  // 校准只读出口
  const cal = J(g, 'GAME.sel.riskmgmtAggregateCalibration()');
  expect(cal.anchors).toMatchObject({ detailedStoreCount: 2,
    overallMeanDailyRevenueYuan: 9000 });
  expect(cal.estimate.count).toBe(2);
});

test('保险校准：读不到真实数维持城市规模估算并明示，估算值不变', () => {
  const g = riskGame();
  ev(g, `GAME.state.stores = { total: 2, list: [
      { id: 1, name: '广州1店', city: '广州' } ] };
    GAME.state.sim2 = { aggStores: [
      { id: 'agg_1', name: '广州聚合1店', city: '广州', seats: 50, area: 180, staff: 12 } ] };`);
  const pq = quote(g, 'property');
  expect(pq.estimatedRevenueDetails[0]).toMatchObject({
    estimatedDailyRevenueYuan: 6000, previousEstimatedDailyRevenueYuan: 6000,
    basis: 'fallback' });
  expect(pq.estimatedRevenueDetails[0].basisLabel)
    .toContain('读不到逐店记账门店的真实日营收，维持按所在城市与店面规模估算');
  expect(pq).toMatchObject({ estimatedRevenueCount: 1, unknownRevenueCount: 1,
    premiumYuan: 2 * 2100 });
  expect(ev(g, 'riskmgmtHTML()')).toContain('维持按所在城市与店面规模估算');
});

test('保险校准：聚合店出险理赔记录够三起参一截实际停业损失', () => {
  const g = riskGame();
  ev(g, `GAME.state.stores = { total: 2, list: [
      { id: 1, name: '广州1店', city: '广州', revenue: 6000 } ] };
    GAME.state.sim2 = { aggStores: [
      { id: 'agg_1', name: '广州聚合1店', city: '广州', seats: 50, area: 180, staff: 12 } ] };
    GAME.state.riskmgmt = { policies: {}, drills: {}, log: [],
      incidents: [1, 2, 3].map(function (i) {
        return { id: 'INCAGG-' + i, day: 200, type: 'equipment',
          storeName: '广州聚合1店', city: '广州', aggregate: true,
          propertyLossYuan: 20000, interruptionLossYuan: 14400,
          totalLossYuan: 34400, paidYuan: 34400, arrearsYuan: 0,
          affectedDays: 2, untilDay: 202, trafficFactor: 0.5,
          claimEventIds: ['INCAGG-' + i + '-interruption'], text: '' };
      }),
      claims: [1, 2, 3].map(function (i) {
        return { eventId: 'INCAGG-' + i + '-interruption', kind: 'interruption',
          eventKind: '停业', lossYuan: 14400, payoutYuan: 11400, day: 200,
          status: '已赔', paidDay: 207, dueDay: 207 };
      }),
      incidentArrears: [], lastDay: 214, lastTickDay: 214, seq: 1 };`);
  // 实际停业损失折回日营收 14400÷(2×0.6)=12000；锚点 6000×0.7+12000×0.3=7800
  const pq = quote(g, 'interruption');
  expect(pq.estimatedRevenueDetails[0]).toMatchObject({
    estimatedDailyRevenueYuan: 7800, previousEstimatedDailyRevenueYuan: 6000,
    claimsBlended: true, claimsIncidentCount: 3 });
  expect(pq.estimatedRevenueDetails[0].basisLabel)
    .toContain('参了这些店以往 3 起出险理赔记录');
  expect(pq.estimatedRevenueBasis).toMatchObject({ claimsIncidentCount: 3,
    claimsPayoutYuan: 34200 });
  expect(pq.estimatedRevenueBasis.text).toContain('已经参进估算');
});

test('保险校准：旧保单不回改，续保才按眼下真实数重算', () => {
  const g = riskGame();
  ev(g, `GAME.state.stores = { total: 2, list: [
      { id: 1, name: '广州1店', city: '广州', revenue: 9000 } ] };
    GAME.state.sim2 = { aggStores: [
      { id: 'agg_1', name: '广州聚合1店', city: '广州', seats: 50, area: 180, staff: 12 } ] };
    GAME.state.riskmgmt = { policies: { property: {
        kind: 'property', premiumYuan: 4200, coverYuan: 1000000,
        deductibleYuan: 5000, storeCount: 2, startDay: 100, endDay: 240,
        status: '生效中', paidTotalYuan: 0,
        premiumTierBreakdown: [
          { tier: 'low', storeCount: 0, premiumPerStoreYuan: 1900 },
          { tier: 'mid', storeCount: 2, premiumPerStoreYuan: 2100 },
          { tier: 'high', storeCount: 0, premiumPerStoreYuan: 2300 }],
        unknownRevenueCount: 0, estimatedRevenueCount: 1 } },
      claims: [], drills: {}, log: [], incidents: [], incidentArrears: [],
      lastDay: 214, lastTickDay: 214, seq: 1 };`);
  const ov = J(g, 'riskmgmtOverview()');
  // 旧单保费与依据不回改（依据旧档没记作暂无），眼下报价已校准到高档
  expect(ov.policies.property.policy).toMatchObject({ premiumYuan: 4200,
    estimatedRevenueBasis: null });
  expect(ov.policies.property.quote).toMatchObject({ premiumYuan: 4600 });
  expect(ev(g, 'riskmgmtHTML()')).toContain('这份保单投保时保费 ¥4,200');
  expect(cash(g)).toBe(5000000);
  // 续保按校准估算重算并记下依据
  const renew = J(g, `GAME.mut.riskmgmt.buyInsurance('property')`);
  expect(renew).toMatchObject({ ok: true, renewed: true });
  expect(renew.policy).toMatchObject({ premiumYuan: 4600, endDay: 605 });
  expect(renew.policy.estimatedRevenueBasis).toMatchObject({ count: 1,
    estimatedAvgDailyRevenueYuan: 9000, previousAvgDailyRevenueYuan: 6000 });
  expect(cash(g)).toBe(5000000 - 4600);
});

test('保险校准：校准前后各档期望赔付率测算，校准后落在 55%–85%', () => {
  const g = riskGame();
  const e = J(g, 'riskmgmtExpectedPayout()');
  expect(e.payoutRatioBand).toEqual([0.55, 0.85]);
  const before = e.aggregateTiers.map(t => t.before.payoutRatio);
  const after = e.aggregateTiers.map(t => t.after.payoutRatio);
  // 校准前：保费按估算分档、停业损失一律按 ¥6,000 折算，低档冲高、高档偏低
  expect(before[0]).toBeGreaterThan(0.85);
  expect(before[2]).toBeLessThan(0.55);
  expect(before[0]).toBeCloseTo(0.894, 2);
  expect(before[1]).toBeCloseTo(0.677, 2);
  expect(before[2]).toBeCloseTo(0.474, 2);
  // 校准后：停业损失按同一份估算折算，三档大致均衡
  for (const r of after) {
    expect(r).toBeGreaterThanOrEqual(0.55);
    expect(r).toBeLessThanOrEqual(0.85);
  }
  expect(after[0]).toBeCloseTo(0.75, 2);
  expect(after[1]).toBeCloseTo(0.677, 2);
  expect(after[2]).toBeCloseTo(0.637, 2);
  expect(e.aggregateTiers.map(t => t.after.dailyRevenueBasisYuan))
    .toEqual([3000, 6000, 12000]);
  expect(ev(g, `'riskmgmt' in GAME.state`)).toBe(false);
});

test('保险校准：聚合店出事停业损失按校准估算日营收折算并明示', () => {
  const g = riskGame();
  ev(g, `GAME.state.stores = { total: 7, list: [
      { id: 1, name: '广州1店', city: '广州', revenue: 9000 } ] };
    GAME.state.sim2 = { aggStores: [] };
    for (var i = 0; i < 6; i++) {
      GAME.state.sim2.aggStores.push(i === 5
        ? { id: 'agg_6', name: '成都聚合6店', city: '成都', seats: 20, area: 60, staff: 5 }
        : { id: 'agg_' + (i + 1), name: '广州聚合' + (i + 1) + '店', city: '广州',
            seats: 50, area: 180, staff: 12 });
    }
    Object.keys(RISK_PARAMS.incidents).forEach(function (k) {
      RISK_PARAMS.incidents[k].dailyProbPerStore = k === 'equipment' ? 1 : 0;
    });`);
  // 第 215 天轮到名册第 6 家（成都小店）：估算 9000×0.9×0.45=3645
  const planned = J(g, 'riskmgmtAggregateIncidentsForDay(215)');
  expect(planned.length).toBe(1);
  expect(planned[0]).toMatchObject({ aggregate: true, city: '成都',
    dailyRevenueYuan: 3645, dailyRevenueEstimated: true });
  expect(planned[0].interruptionLossYuan).toBe(
    Math.round(planned[0].affectedDays * 3645 * 0.6 / 100) * 100);
  ev(g, 'GAME.state.time.day = 215;');
  const r = J(g, 'riskmgmtV255Tick(215)');
  const aggInc = r.incidents.filter(x => x.aggregate);
  expect(aggInc.length).toBe(1);
  expect(aggInc[0].text).toContain('停业损失按校准估算日营收 ¥3,645 折算');
  expect(J(g, 'riskmgmtOverview()').incidents.find(x => x.aggregate))
    .toMatchObject({ dailyRevenueYuan: 3645, dailyRevenueEstimated: true });
});

/* ================= 默认开局零变化 ================= */
test('默认开局零变化：两域只读总览与界面不落键、不动现金', () => {
  const g = createGame();
  load(g, 'overseas.js');
  load(g, 'riskmgmt.js');
  const before = cash(g);
  J(g, 'overseasOverview()');
  J(g, 'riskmgmtOverview()');
  J(g, 'riskmgmtAggregateCalibration()');
  expect(ev(g, `overseasDebtTrafficFactor('ov-store-1')`)).toBe(1);
  expect(ev(g, 'overseasHTML()')).not.toContain('欠账催收');
  ev(g, 'riskmgmtHTML()');
  expect(ev(g, `'overseas' in GAME.state`)).toBe(false);
  expect(ev(g, `'riskmgmt' in GAME.state`)).toBe(false);
  expect(cash(g)).toBe(before);
  // 新增入口注册齐全
  for (const k of ['injectDebtCapital', 'negotiateDebtExtension']) {
    expect(ev(g, `typeof GAME.mut.overseas.${k}`)).toBe('function');
  }
  for (const k of ['overseasStoreDebt', 'overseasDebtTrafficFactor',
    'riskmgmtAggregateCalibration']) {
    expect(ev(g, `typeof GAME.sel.${k}`)).toBe('function');
  }
});
