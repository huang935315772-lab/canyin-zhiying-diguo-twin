/* twin v2.65 · 海外口碑历轮复盘：
 * 店卡可看历轮恢复复盘列表（每一轮起止日子、花了多少、
 * 提前多少天、恢复期来客平均少几成、对照不做活动约少
 * 几成），最近一轮默认展开、往轮折叠；旧档没记下当时
 * 档位的轮次只报花费与提前、对照标暂无不反推。本地口
 * 碑长期分逐店走势按活动涨分/欠账跌分/久不维护回落的
 * 事件点列示，界面明示眼下分数、近来涨跌来历、距中性
 * 多远；没做过活动的店恒中性零变化不落键。只读现算不
 * 扣钱不落键；收紧/恢复中来客只按档位不叠加长期分，
 * 高分洗不掉收紧，回到平常后长期分封顶约 ±3% 不变。
 * 加载同 v264。 */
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

function overseasGame(cashYuan = 5000000) {
  const g = createGame(); // 开局第 214 天
  load(g, 'overseas.js');
  ev(g, `GAME.state.money.cash = ${cashYuan}; GAME.state.money.loan = 0;`);
  return g;
}
function injectOverseas(g, { debt = 0, tranches = [], status = 'open',
  pocket = 0 } = {}) {
  ev(g, `GAME.state.overseas = {
    stores: [{ id: 'ov-store-1', storeNo: 1, marketId: 'singapore',
      status: ${JSON.stringify(status)},
      openedDay: 100, openCost: 150000, rentMonth: 98000, laborMonth: 26000,
      debtCny: ${debt}, debtTranches: ${JSON.stringify(tranches)},
      receivableCny: 0, lastSettledDay: 214,
      regionSetupAllocCny: 0,
      workingCashCny: ${pocket}, advanceOutstandingCny: ${pocket},
      advanceGivenCny: ${pocket},
      advanceRecalledCny: 0, advanceAutoRepaidCny: 0, advanceRecords: [],
      localSupply: null, ledger: [],
      totals: { days: 64, revenueCny: 2600000, costCny: ${1300000 + debt},
        netCny: ${1300000 - debt}, cashDeltaCny: 1300000 } }],
    supplies: [],
    prep: { marketId: 'singapore', status: 'ready', spent: 800000,
      openedStoreId: 'ov-store-1', history: [] },
    prepHistory: [], store: null, supply: null, log: [],
    lastTickDay: 214, seq: 3 };`);
}
function clearedBand3(g) {
  injectOverseas(g, { debt: 100000, pocket: 50000,
    tranches: [{ day: 124, amountCny: 100000 }] });
  const full = J(g, `GAME.mut.overseas.injectDebtCapital('ov-store-1')`);
  expect(full).toMatchObject({ ok: true, cleared: true,
    reputationBand: 3, recoveryDaysRemaining: 21, recoveryFullDay: 235 });
}
const debtInfo = (g, day) => J(g, day == null
  ? `overseasStoreDebt('ov-store-1')`
  : `overseasStoreDebt('ov-store-1', ${day})`);
const boost = (g, kind) =>
  J(g, `GAME.mut.overseas.boostReputation('ov-store-1', '${kind}')`);
const standing = (g, day) => J(g, day == null
  ? `overseasStoreStanding('ov-store-1')`
  : `overseasStoreStanding('ov-store-1', ${day})`);
const review = (g, day) => J(g, day == null
  ? `overseasStoreReputationReview('ov-store-1')`
  : `overseasStoreReputationReview('ov-store-1', ${day})`);
const snap = g => ev(g, 'JSON.stringify(GAME.state.overseas)');
const hasKey = (g, k) =>
  ev(g, `'${k}' in GAME.state.overseas.stores[0]`);

test('默认与没做过活动：历轮为空、走势为空恒中性，只读不落键', () => {
  const g = createGame();
  load(g, 'overseas.js');
  const before = cash(g);
  expect(review(g)).toMatchObject({ available: false, episodes: [],
    rounds: [], earlier: [], episodeCount: 0, completedCount: 0,
    totalAdvancedDays: 0, legacy: null, latest: null });
  expect(standing(g)).toMatchObject({ available: false, tracked: false,
    score: 50, distanceFromNeutral: 0, distanceText: '正好中性' });
  expect(standing(g).trend).toMatchObject({ tracked: false, points: [],
    recentEvents: [], recentNetDelta: 0, decaySinceLastEvent: null });
  expect(ev(g, `'overseas' in GAME.state`)).toBe(false);
  expect(cash(g)).toBe(before);

  const clean = overseasGame();
  injectOverseas(clean, { debt: 0 });
  const s0 = snap(clean);
  expect(review(clean)).toMatchObject({ episodes: [], rounds: [],
    earlier: [], episodeCount: 0, legacy: null });
  expect(standing(clean).trend.points).toEqual([]);
  expect(standing(clean).trend.text).toContain('分数没动过');
  expect(debtInfo(clean)).toMatchObject({ standingScore: 50,
    standingDistanceFromNeutral: 0, guestFactor: 1 });
  expect(debtInfo(clean).standingTrend.points).toEqual([]);
  const html = ev(clean, 'overseasHTML()');
  expect(html).toContain('本地口碑分 50 分（中性）');
  expect(html).not.toContain('怎么走的');
  expect(html).not.toContain('前面几轮赶信誉');
  expect(snap(clean)).toBe(s0);
  expect(hasKey(clean, 'localStanding')).toBe(false);
  expect(hasKey(clean, 'debtReputationBoosts')).toBe(false);
});

test('两轮都走完：历轮列示起止/花费/提前/对照，往轮折叠、走势逐点', () => {
  const g = overseasGame();
  clearedBand3(g);
  boost(g, 'charity'); boost(g, 'quality'); boost(g, 'community');
  // 第 221 天第一轮走完（口碑分 72）；当天又欠上新账，拖满 90 天再还清
  ev(g, `GAME.state.time.day = 221;
    _ovAddDebt(GAME.state.overseas.stores[0], 100000, 221, 'debt');
    GAME.state.time.day = 311;`);
  const clear2 = J(g, `GAME.mut.overseas.injectDebtCapital('ov-store-1')`);
  expect(clear2).toMatchObject({ ok: true, cleared: true,
    reputationBand: 3, recoveryFullDay: 332 });
  // 口碑分：72 久不维护回落 3 分到 69，再按第三档跌 12 分到 57
  expect(standing(g).score).toBe(57);
  boost(g, 'charity'); boost(g, 'quality');
  const c = boost(g, 'community');
  expect(c).toMatchObject({ ok: true, standingScore: 79,
    recoveryFullDay: 318 });
  ev(g, 'GAME.state.time.day = 318;');
  const s0 = snap(g), cash0 = cash(g);
  const rev = review(g);
  expect(rev).toMatchObject({ episodeCount: 2, completedCount: 2,
    interruptedCount: 0, recoveringCount: 0,
    totalCny: 130000, totalAdvancedDays: 28, legacy: null });
  expect(rev.episodes.map(e => [e.roundNo, e.startDay, e.endDay,
    e.totalCny, e.advancedDays, e.actualShortfallPct,
    e.counterfactualShortfallPct, e.comparisonKnown, e.isLatest]))
    .toEqual([[1, 214, 221, 65000, 14, 5, 10, true, false],
      [2, 311, 318, 65000, 14, 5, 10, true, true]]);
  expect(rev.rounds.map(e => e.roundNo)).toEqual([2, 1]);
  expect(rev.earlier.map(e => e.roundNo)).toEqual([1]);
  expect(rev.earlier[0].summaryText).toContain('第 1 轮：2026年12月3日');
  expect(rev.earlier[0].summaryText).toContain('2026年12月10日完全回到平常');
  expect(rev.earlier[0].summaryText).toContain('一共花了 ¥65,000');
  expect(rev.earlier[0].summaryText).toContain('一共提前了 14 天');
  expect(rev.earlier[0].summaryText).toContain('来客平均约少 5%');
  expect(rev.earlier[0].summaryText).toContain('慢慢缓约少 10%');
  // 长期分走势：活动涨、回落、欠账跌、再涨，逐点对得上
  const st = standing(g);
  expect(st).toMatchObject({ tracked: true, score: 79,
    distanceFromNeutral: 29, distanceText: '高出中性 29 分',
    guestFactor: 1.029 });
  expect(st.trend.points.map(p => [p.day, p.kind, p.delta, p.scoreAfter]))
    .toEqual([[214, 'charity', 10, 60], [214, 'quality', 7, 67],
      [214, 'community', 5, 72], [311, 'decay', -3, 69],
      [311, 'debt', -12, 57], [311, 'charity', 10, 67],
      [311, 'quality', 7, 74], [311, 'community', 5, 79]]);
  expect(st.trend.recentEvents.map(e => [e.kind, e.delta]))
    .toEqual([['charity', 10], ['quality', 7], ['community', 5]]);
  expect(st.trend.recentNetDelta).toBe(22);
  expect(st.trend.text).toContain('高出中性 29 分');
  expect(st.trend.text).toContain('做了本地公益投入涨 10 分');
  expect(debtInfo(g).standingTrend.score).toBe(79);
  expect(J(g, 'overseasOverview()').stores[0].standingTrend.score).toBe(79);
  // 店卡：最近一轮展开，往轮与走势折叠
  const html = ev(g, 'overseasHTML()');
  expect(html).toContain('回头看这回赶信誉');
  expect(html).toContain('<details');
  expect(html).toContain('前面几轮赶信誉，点开回头看');
  expect(html).toContain('第 1 轮：2026年12月3日');
  expect(html).toContain('本地口碑分这些日子怎么走的，点开看（共 8 笔）');
  expect(html).toContain('眼下高出中性 29 分');
  expect(html).toContain('久不维护，本地口碑分回落 3 分');
  // 只读：状态与现金一分不动
  review(g); standing(g); debtInfo(g); ev(g, 'overseasHTML()');
  expect(snap(g)).toBe(s0);
  expect(cash(g)).toBe(cash0);
  // 存档往返不串店：第二家没做过活动恒中性、历轮为空
  ev(g, `var s2 = JSON.parse(JSON.stringify(
      GAME.state.overseas.stores[0]));
    s2.id = 'ov-store-2'; s2.storeNo = 2; s2.marketId = 'bangkok';
    delete s2.localStanding; delete s2.debtReputationBoosts;
    delete s2.debtReputationRecovery;
    GAME.state.overseas.stores.push(s2);`);
  const saved = snap(g);
  const g2 = overseasGame();
  ev(g2, `GAME.state.overseas = JSON.parse(${JSON.stringify(saved)});
    GAME.state.time.day = 318;`);
  expect(ev(g2, 'overseasRestore()')).toBe(true);
  expect(review(g2)).toMatchObject({ episodeCount: 2,
    totalAdvancedDays: 28 });
  expect(standing(g2).trend.points).toHaveLength(8);
  const other = J(g2, `overseasStoreStanding('ov-store-2')`);
  expect(other).toMatchObject({ tracked: false, score: 50,
    distanceFromNeutral: 0, guestFactor: 1 });
  expect(other.trend.points).toEqual([]);
  expect(J(g2, `overseasStoreReputationReview('ov-store-2')`))
    .toMatchObject({ episodes: [], rounds: [], legacy: null });
});

test('作罢一轮加恢复中一轮：起止与暂无对照照实列，不编对照', () => {
  const g = overseasGame();
  clearedBand3(g);
  boost(g, 'charity'); // 口碑分 60
  ev(g, `_ovAddDebt(GAME.state.overseas.stores[0], 100000, 214, 'debt');
    GAME.state.time.day = 274;`);
  const neg = J(g, `GAME.mut.overseas.negotiateDebtExtension('ov-store-1')`);
  expect(neg).toMatchObject({ ok: true, reputationBand: 2 });
  J(g, `GAME.mut.overseas.injectDebtCapital('ov-store-1')`);
  const b = boost(g, 'charity');
  expect(b).toMatchObject({ ok: true, standingScore: 56,
    recoveryFullDay: 281 });
  const rev = review(g);
  expect(rev).toMatchObject({ episodeCount: 2, completedCount: 0,
    interruptedCount: 1, recoveringCount: 1, totalAdvancedDays: 14 });
  expect(rev.earlier[0]).toMatchObject({ roundNo: 1, status: 'interrupted',
    startDay: 214, endDay: 214, totalCny: 30000, advancedDays: 7,
    comparison: null, comparisonKnown: false,
    actualShortfallPct: null, counterfactualShortfallPct: null });
  expect(rev.earlier[0].summaryText).toContain('这一轮作罢');
  expect(rev.earlier[0].summaryText).toContain('来客对照暂无');
  expect(rev.latest).toMatchObject({ roundNo: 2, status: 'recovering',
    startDay: 274, endDay: 281, totalCny: 30000, advancedDays: 7,
    comparisonKnown: false });
  expect(rev.latest.summaryText).toContain('预计2027年2月8日完全回到平常');
  expect(rev.latest.summaryText).toContain('来客对照暂无');
  // 恢复中来客只按档位（第一档少 5%），长期分 56 不叠加
  expect(debtInfo(g)).toMatchObject({ reputationBand: 1,
    trafficFactor: 0.95, standingScore: 56,
    standingGuestDelta: 0, guestFactor: 0.95 });
  const html = ev(g, 'overseasHTML()');
  expect(html).toContain('前面几轮赶信誉，点开回头看');
  expect(html).toContain('第 1 轮：2026年12月3日');
  expect(html).toContain('眼下高出中性 6 分');
});

test('旧档没记下当时档位：只报花费与提前，对照暂无不反推、不补分', () => {
  const g = overseasGame();
  injectOverseas(g, { debt: 0 });
  ev(g, `GAME.state.overseas.stores[0].debtReputationBoosts =
    { totalCny: 80000, count: 3,
      lastDayByKind: { charity: 200, quality: 180 },
      records: [{ day: 180, kind: 'charity', amountCny: 30000, advanceDays: 7 },
        { day: 180, kind: 'quality', amountCny: 20000, advanceDays: 4 },
        { day: 200, kind: 'charity', amountCny: 30000, advanceDays: 7 }],
      episodes: [{ id: 'ep-old', startDay: 200, fromBand: 2,
        reason: 'cleared', snapshotKnown: false, originalFullDay: null,
        currentFullDay: 207, totalCny: 30000, advancedDays: 7,
        boostCount: 1, completedDay: 207, interruptedDay: null,
        boosts: [{ day: 200, kind: 'charity', amountCny: 30000,
          advanceDays: 7, bandBefore: null, bandAfter: null }] }] };`);
  expect(ev(g, 'overseasRestore()')).toBe(true);
  const s0 = snap(g), cash0 = cash(g);
  const rev = review(g);
  expect(rev.latest).toMatchObject({ roundNo: 1, status: 'completed',
    startDay: 200, endDay: 207, totalCny: 30000, advancedDays: 7,
    snapshotKnown: false, comparison: null, comparisonKnown: false,
    actualShortfallPct: null, counterfactualShortfallPct: null });
  expect(rev.latest.summaryText).toContain('一共花了 ¥30,000');
  expect(rev.latest.summaryText).toContain('一共提前了 7 天');
  expect(rev.latest.summaryText).toContain('来客对照暂无');
  expect(rev.latest.summaryText).not.toContain('约少');
  expect(rev.legacy).toMatchObject({ count: 2, startDay: 180, endDay: 180,
    totalCny: 50000, advancedDays: 11, comparisonKnown: false });
  expect(rev.totalAdvancedDays).toBe(18);
  // 旧档活动不回头补分：恒中性、走势为空、不落长期分键
  expect(standing(g)).toMatchObject({ tracked: false, score: 50,
    distanceFromNeutral: 0, guestFactor: 1 });
  expect(standing(g).trend.points).toEqual([]);
  expect(hasKey(g, 'localStanding')).toBe(false);
  const html = ev(g, 'overseasHTML()');
  expect(html).toContain('回头看这回赶信誉');
  expect(html).toContain('前面几轮赶信誉，点开回头看');
  expect(html).toContain('来客对照暂无');
  expect(snap(g)).toBe(s0);
  expect(cash(g)).toBe(cash0);
});

test('走势回落接到眼下、低分距中性；封顶与收紧不叠加口径不变', () => {
  const g = overseasGame();
  injectOverseas(g, { debt: 0 });
  ev(g, `GAME.state.overseas.stores[0].localStanding =
    { score: 38, updatedDay: 214,
      history: [{ day: 214, kind: 'debt',
        label: '欠账拖久了，本地人心里记了一笔',
        delta: -12, scoreAfter: 38 }] };`);
  const s0 = snap(g);
  // 180 天久不维护回升 6 分到 44，低于中性 6 分，来客约少 0.6%
  const st = standing(g, 394);
  expect(st).toMatchObject({ score: 44, distanceFromNeutral: -6,
    distanceText: '低于中性 6 分', guestFactor: 0.994 });
  expect(st.trend.points.map(p => [p.kind, p.delta, p.scoreAfter]))
    .toEqual([['debt', -12, 38], ['decay', 6, 44]]);
  expect(st.trend.decaySinceLastEvent).toMatchObject({ fromDay: 214,
    toDay: 394, days: 180, delta: 6 });
  expect(st.trend.recentNetDelta).toBe(-12);
  expect(st.trend.text).toContain('低于中性 6 分');
  expect(st.trend.text).toContain('久不维护，本地口碑分回升 6 分');
  expect(snap(g)).toBe(s0); // 只读现算不改存档
  // 满分封顶约多 3%、零分约少 3%
  ev(g, `GAME.state.overseas.stores[0].localStanding =
    { score: 100, updatedDay: 214, history: [] };`);
  expect(debtInfo(g)).toMatchObject({ standingScore: 100,
    standingDistanceFromNeutral: 50, guestFactor: 1.03 });
  expect(standing(g).trend.recentText).toContain('来历没记下');
  ev(g, `GAME.state.overseas.stores[0].localStanding.score = 0;`);
  expect(debtInfo(g).guestFactor).toBe(0.97);
  // 收紧到第三档时高分也洗不掉收紧、低分也不叠加
  const owing = overseasGame();
  injectOverseas(owing, { debt: 100000,
    tranches: [{ day: 124, amountCny: 100000 }] });
  ev(owing, `GAME.state.overseas.stores[0].localStanding =
    { score: 100, updatedDay: 214, history: [] };`);
  expect(debtInfo(owing)).toMatchObject({ reputationBand: 3,
    trafficFactor: 0.85, standingGuestDelta: 0, guestFactor: 0.85 });
  ev(owing, `GAME.state.overseas.stores[0].localStanding.score = 0;`);
  expect(debtInfo(owing).guestFactor).toBe(0.85);
});
