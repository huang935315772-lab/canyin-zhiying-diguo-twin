/* twin v2.69 · 海外归档扩容：
 * 归档里逐轮留起止日子的最近轮数由 24 轮扩到 48 轮
 * （reputationArchiveRangeCap 24→48；历轮小账留最近
 * 24 轮的 reputationEpisodeCap 不动）。起止日子与走
 * 完/作罢/没走完标注口径不变，超过 48 轮的更早轮次
 * 仍折累计归档总区间、累计数口径不变，店卡折叠区照
 * 实际记下的轮数列示最近逐轮起止、更早明示总区间，
 * 归档体积仍有界。旧档已有归档读档不丢、不重号：早
 * 先已折进总区间的轮次不展开反推，早先没记下日子的
 * 仍标暂无，接着折新轮次时逐轮日子先长到 48 轮才再
 * 往总区间折；没挤出时零变化、不落归档键。
 * 本文件按新口径覆盖 v268 体积用例里按 24 轮写死的
 * 断言（归档 76 轮时 ranges 24→48、olderRangeCount
 * 52→28、总区间与文案随之变；挤出 176 轮时 ranges
 * 24→48、olderRangeCount 152→128）与 v267 体积用例
 * 的上限注释（体积界 1400 不变）；旧测试文件由集成
 * 组统一同步，本文件不改旧文件。加载同 v268。 */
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
function injectOverseas(g, { debt = 0, tranches = [], pocket = 0 } = {}) {
  ev(g, `GAME.state.overseas = {
    stores: [{ id: 'ov-store-1', storeNo: 1, marketId: 'singapore',
      status: 'open', openedDay: 100, openCost: 150000,
      rentMonth: 98000, laborMonth: 26000,
      debtCny: ${debt}, debtTranches: ${JSON.stringify(tranches)},
      receivableCny: 0, lastSettledDay: 214, regionSetupAllocCny: 0,
      workingCashCny: ${pocket}, advanceOutstandingCny: ${pocket},
      advanceGivenCny: ${pocket}, advanceRecalledCny: 0,
      advanceAutoRepaidCny: 0, advanceRecords: [], localSupply: null,
      ledger: [],
      totals: { days: 64, revenueCny: 2600000, costCny: ${1300000 + debt},
        netCny: ${1300000 - debt}, cashDeltaCny: 1300000 } }],
    supplies: [],
    prep: { marketId: 'singapore', status: 'ready', spent: 800000,
      openedStoreId: 'ov-store-1', history: [] },
    prepHistory: [], store: null, supply: null, log: [],
    lastTickDay: 214, seq: 3 };`);
}
const review = g => J(g, `overseasStoreReputationReview('ov-store-1')`);
const snap = g => ev(g, 'JSON.stringify(GAME.state.overseas)');
const store = g => J(g, 'GAME.state.overseas.stores[0]');
const setBoosts = (g, boosts) => ev(g,
  `GAME.state.overseas.stores[0].debtReputationBoosts = ${JSON.stringify(boosts)};`);
/* 简单一轮：第 s 天开始、第 s+7 天走完。 */
const episode = (startDay) => ({
  id: `ep-${startDay}-1`, startDay, fromBand: 1, reason: 'cleared',
  snapshotKnown: true, originalFullDay: startDay + 14,
  currentFullDay: startDay + 7, totalCny: 30000, advancedDays: 7,
  boostCount: 1, completedDay: startDay + 7, interruptedDay: null,
  boosts: [{ day: startDay, kind: 'charity', amountCny: 30000,
    advanceDays: 7, bandBefore: 1, bandAfter: 0 }],
});
/* 作罢轮次：第 s 天开始、第 s+3 天作罢。 */
const epInterrupted = (s) => ({
  id: `ep-${s}-stop`, startDay: s, fromBand: 2, reason: 'cleared',
  snapshotKnown: true, originalFullDay: s + 14, currentFullDay: s + 7,
  totalCny: 30000, advancedDays: 7, boostCount: 1,
  completedDay: null, interruptedDay: s + 3,
  boosts: [{ day: s, kind: 'charity', amountCny: 30000,
    advanceDays: 7, bandBefore: 2, bandAfter: 1 }],
});
/* 没走完轮次：第 s 天开始，原定第 s+7 天回到平常。 */
const epUnfinished = (s) => ({
  id: `ep-${s}-open`, startDay: s, fromBand: 1, reason: 'cleared',
  snapshotKnown: true, originalFullDay: s + 14, currentFullDay: s + 7,
  totalCny: 30000, advancedDays: 7, boostCount: 1,
  completedDay: null, interruptedDay: null,
  boosts: [{ day: s, kind: 'charity', amountCny: 30000,
    advanceDays: 7, bandBefore: 1, bandAfter: 0 }],
});
const retained24 = (from = 500) =>
  Array.from({ length: 24 }, (_, i) => episode(from + i * 10));

test('没挤出时零变化：不落归档键，上限新数值 48、历轮小账仍 24', () => {
  const g = createGame();
  load(g, 'overseas.js');
  const before = cash(g);
  expect(ev(g, 'OVERSEAS_DEBT_PARAMS.reputationArchiveRangeCap')).toBe(48);
  expect(ev(g, 'OVERSEAS_DEBT_PARAMS.reputationEpisodeCap')).toBe(24);
  expect(review(g)).toMatchObject({ available: false, episodeCount: 0,
    episodeArchive: null });
  expect(ev(g, `'overseas' in GAME.state`)).toBe(false);
  expect(cash(g)).toBe(before);

  const clean = overseasGame();
  injectOverseas(clean);
  setBoosts(clean, { totalCny: 60000, count: 2, lastDayByKind: {},
    records: [], episodes: [episode(100), episode(200)] });
  expect(ev(clean, 'overseasRestore()')).toBe(true);
  expect(ev(clean,
    `'episodeArchive' in GAME.state.overseas.stores[0].debtReputationBoosts`))
    .toBe(false);
  const s0 = snap(clean);
  expect(review(clean)).toMatchObject({ episodeCount: 2,
    retainedEpisodeCount: 2, archivedEpisodeCount: 0,
    episodeArchive: null });
  expect(ev(clean, 'overseasHTML()')).not.toContain('收进累计里');
  expect(snap(clean)).toBe(s0);
});

test('归档 40 轮逐轮日子全留：走完/作罢/没走完标注口径不变', () => {
  const g = overseasGame();
  injectOverseas(g);
  // 折进归档的 40 轮：第 10 天走完、第 20 天作罢、
  // 第 30 天到第 390 天逐轮走完，第 400 天开始没走完
  // （原定第 407 天回到平常，眼下第 214 天还没到）
  const folded = [episode(10), epInterrupted(20), episode(30),
    ...Array.from({ length: 36 }, (_, i) => episode(40 + i * 10)),
    epUnfinished(400)];
  setBoosts(g, { totalCny: 64 * 30000, count: 64, lastDayByKind: {},
    records: [], episodes: [...folded, ...retained24()] });
  expect(ev(g, 'overseasRestore()')).toBe(true);
  const st = store(g);
  expect(st.debtReputationBoosts.episodes).toHaveLength(24);
  // 40 轮在 48 轮上限内逐轮全留，一轮都不折总区间
  const arc = st.debtReputationBoosts.episodeArchive;
  expect(arc).toMatchObject({ count: 40, completedCount: 38,
    interruptedCount: 1, unfinishedCount: 1,
    firstStartDay: 10, lastStartDay: 400, lastEndDay: 397,
    olderRangeCount: 0, olderFirstStartDay: null,
    olderLastEndDay: null });
  expect(arc.ranges).toHaveLength(40);
  expect(arc.ranges[0].slice(0,3)).toEqual([10, 17, 0]);
  expect(arc.ranges[1].slice(0,3)).toEqual([20, 23, 1]);
  expect(arc.ranges[38].slice(0,3)).toEqual([390, 397, 0]);
  expect(arc.ranges[39].slice(0,3)).toEqual([400, 407, 2]);

  const s0 = snap(g), cash0 = cash(g);
  const rev = review(g);
  expect(rev).toMatchObject({ episodeCount: 64,
    retainedEpisodeCount: 24, archivedEpisodeCount: 40 });
  expect(rev.latest.roundNo).toBe(64);
  const view = rev.episodeArchive;
  // 最晚结束只算真结束的，没走完的原定日子不冒充结束日
  expect(view).toMatchObject({ earliestStartDay: 10,
    latestEndDay: 397, rangeCount: 40, knownRangeCount: 40,
    unknownRangeCount: 0, daysKnown: true,
    olderRangeCount: 0, olderRange: null });
  expect(view.ranges[1]).toMatchObject({ startDay: 20, endDay: 23,
    expectedEndDay: null, status: 'interrupted' });
  expect(view.ranges[39]).toMatchObject({ startDay: 400, endDay: null,
    expectedEndDay: 407, status: 'unfinished' });
  expect(view.text).toContain('最早2026年5月13日开始、最晚2027年6月4日结束');
  expect(view.text).toContain('逐轮起止是2026年5月13日开始、2026年5月20日走完');
  expect(view.text).toContain('2026年5月23日开始、2026年5月26日作罢');
  expect(view.text).toContain('2027年5月28日开始、2027年6月4日走完');
  expect(view.text).toContain(
    '2027年6月7日开始、没走完（原定2027年6月14日回到平常，结束日子暂无）');
  expect(view.text).not.toContain('2027年6月14日走完');
  expect(view.text).not.toContain('不再逐轮列');
  const html = ev(g, 'overseasHTML()');
  expect(html).toContain('前面几轮赶信誉，点开回头看');
  expect(html).toContain('2027年6月7日开始、没走完');
  review(g); ev(g, 'overseasHTML()');
  expect(snap(g)).toBe(s0);
  expect(cash(g)).toBe(cash0);

  // 存档往返 + 再次自愈：40 轮逐轮日子不重复折、不丢
  const g2 = overseasGame();
  ev(g2, `GAME.state.overseas = JSON.parse(${JSON.stringify(s0)});`);
  expect(ev(g2, 'overseasRestore()')).toBe(true);
  expect(store(g2).debtReputationBoosts.episodeArchive.ranges)
    .toHaveLength(40);
  expect(review(g2).latest.roundNo).toBe(64);
});

test('恰好 48 轮全留，第 49 轮起更早的折总区间', () => {
  const build = (n) => {
    const g = overseasGame();
    injectOverseas(g);
    const eps = Array.from({ length: n }, (_, i) => episode(10 + i * 10));
    setBoosts(g, { totalCny: n * 30000, count: n, lastDayByKind: {},
      records: [], episodes: eps });
    expect(ev(g, 'overseasRestore()')).toBe(true);
    return g;
  };
  // 72 轮：归档恰好 48 轮，逐轮全留、无总区间
  const g48 = build(72);
  const arc48 = store(g48).debtReputationBoosts.episodeArchive;
  expect(arc48).toMatchObject({ count: 48, olderRangeCount: 0,
    firstStartDay: 10, lastStartDay: 480, lastEndDay: 487 });
  expect(arc48.ranges).toHaveLength(48);
  expect(arc48.ranges[0].slice(0,3)).toEqual([10, 17, 0]);
  expect(arc48.ranges[47].slice(0,3)).toEqual([480, 487, 0]);
  const view48 = review(g48).episodeArchive;
  expect(view48).toMatchObject({ rangeCount: 48,
    knownRangeCount: 48, unknownRangeCount: 0, olderRange: null });
  expect(view48.text).toContain('逐轮起止是2026年5月13日开始、2026年5月20日走完');
  expect(view48.text).toContain('2027年8月26日开始、2027年9月2日走完');
  expect(view48.text).not.toContain('不再逐轮列');

  // 73 轮：归档 49 轮，最近 48 轮逐轮留、最旧 1 轮折总区间
  const g49 = build(73);
  const arc49 = store(g49).debtReputationBoosts.episodeArchive;
  expect(arc49).toMatchObject({ count: 49, olderRangeCount: 1,
    olderFirstStartDay: 10, olderLastEndDay: 17,
    firstStartDay: 10, lastStartDay: 490, lastEndDay: 497 });
  expect(arc49.ranges).toHaveLength(48);
  expect(arc49.ranges[0].slice(0,3)).toEqual([20, 27, 0]);
  expect(arc49.ranges[47].slice(0,3)).toEqual([490, 497, 0]);
  const view49 = review(g49).episodeArchive;
  expect(view49).toMatchObject({ earliestStartDay: 10,
    latestEndDay: 497, rangeCount: 48, knownRangeCount: 49,
    unknownRangeCount: 0, olderRangeCount: 1,
    olderRange: { count: 1, earliestStartDay: 10, latestEndDay: 17 } });
  expect(view49.text).toContain('记下日子的最近 48 轮逐轮起止是');
  expect(view49.text).toContain('2026年5月23日开始、2026年5月30日走完');
  expect(view49.text).toContain('2027年9月5日开始、2027年9月12日走完');
  expect(view49.text).toContain(
    '更早的 1 轮只留合起来的日子：从2026年5月13日开始、到2026年5月20日结束，不再逐轮列');
  expect(ev(g49, 'overseasHTML()'))
    .toContain('记下日子的最近 48 轮逐轮起止是');
});

test('旧档 v2.68 归档读档不丢不重号，总区间不展开，接着折先长到 48 轮', () => {
  // v2.68 口径的归档：76 轮里最近 24 轮逐轮留（第 530
  // 天开始那轮起），更早 52 轮已折总区间
  const oldArchive = { count: 76, totalCny: 76 * 30000,
    advancedDays: 532, boostCount: 76, completedCount: 76,
    interruptedCount: 0, unfinishedCount: 0,
    firstStartDay: 10, lastStartDay: 760, lastEndDay: 767,
    ranges: Array.from({ length: 24 }, (_, i) =>
      [530 + i * 10, 537 + i * 10, 0]),
    olderRangeCount: 52, olderFirstStartDay: 10,
    olderLastEndDay: 527, coveredBoosts: [],
    comparisonCount: 76, comparisonActualDays: 532,
    comparisonCounterfactualDays: 1064,
    comparisonActualGuestDaysLostX100: 0,
    comparisonCounterfactualGuestDaysLostX100: 2660,
    comparisonActualShortfallPctMin: 0,
    comparisonActualShortfallPctMax: 0,
    comparisonCounterfactualShortfallPctMin: 2.5,
    comparisonCounterfactualShortfallPctMax: 2.5 };
  const g = overseasGame();
  injectOverseas(g);
  setBoosts(g, { totalCny: 100 * 30000, count: 100, lastDayByKind: {},
    records: [], episodes: retained24(770),
    episodeArchive: oldArchive });
  expect(ev(g, 'overseasRestore()')).toBe(true);
  const arc = store(g).debtReputationBoosts.episodeArchive;
  expect(arc).toMatchObject({ count: 76, olderRangeCount: 52,
    olderFirstStartDay: 10, olderLastEndDay: 527,
    firstStartDay: 10, lastStartDay: 760, lastEndDay: 767 });
  expect(arc.ranges).toHaveLength(24);
  expect(arc.ranges[0].slice(0,3)).toEqual([530, 537, 0]);
  const rev = review(g);
  expect(rev).toMatchObject({ episodeCount: 100,
    archivedEpisodeCount: 76, retainedEpisodeCount: 24 });
  expect(rev.latest.roundNo).toBe(100);
  const view = rev.episodeArchive;
  expect(view).toMatchObject({ rangeCount: 24, knownRangeCount: 76,
    unknownRangeCount: 0, daysKnown: true, olderRangeCount: 52 });
  // 照实际记下的轮数念：旧档只记下 24 轮就念 24 轮，
  // 已折总区间的轮次不展开成逐轮日子
  expect(view.text).toContain('记下日子的最近 24 轮逐轮起止是');
  expect(view.text).not.toContain('最近 48 轮');
  expect(view.text).not.toContain('2027年10月5日开始、2027年10月12日走完');
  expect(view.text).toContain(
    '更早的 52 轮只留合起来的日子：从2026年5月13日开始、到2027年10月12日结束，不再逐轮列');

  // 接着折进 24 轮：逐轮日子由 24 长到 48 轮，
  // 总区间的 52 轮一轮不涨，编号接着往下数不重号
  const g2 = overseasGame();
  injectOverseas(g2);
  const folded24 = Array.from({ length: 24 },
    (_, i) => episode(1010 + i * 10));
  setBoosts(g2, { totalCny: 124 * 30000, count: 124, lastDayByKind: {},
    records: [], episodes: [...folded24, ...retained24(1250)],
    episodeArchive: oldArchive });
  expect(ev(g2, 'overseasRestore()')).toBe(true);
  const arc2 = store(g2).debtReputationBoosts.episodeArchive;
  expect(arc2).toMatchObject({ count: 100, olderRangeCount: 52,
    olderFirstStartDay: 10, olderLastEndDay: 527,
    firstStartDay: 10, lastStartDay: 1240, lastEndDay: 1247 });
  expect(arc2.ranges).toHaveLength(48);
  expect(arc2.ranges[0].slice(0,3)).toEqual([530, 537, 0]);
  expect(arc2.ranges[47].slice(0,3)).toEqual([1240, 1247, 0]);
  const rev2 = review(g2);
  expect(rev2.episodeCount).toBe(124);
  expect(rev2.latest.roundNo).toBe(124);
  expect(rev2.episodeArchive).toMatchObject({ rangeCount: 48,
    knownRangeCount: 100, unknownRangeCount: 0 });
  expect(rev2.episodeArchive.text)
    .toContain('记下日子的最近 48 轮逐轮起止是');
  expect(rev2.episodeArchive.text).toContain('更早的 52 轮');

  // 再多折 1 轮（共折 25 轮）：逐轮满 48 轮后，
  // 最旧的逐轮日子才折进总区间（52→53 轮）
  const g3 = overseasGame();
  injectOverseas(g3);
  const folded25 = Array.from({ length: 25 },
    (_, i) => episode(1010 + i * 10));
  setBoosts(g3, { totalCny: 125 * 30000, count: 125, lastDayByKind: {},
    records: [], episodes: [...folded25, ...retained24(1260)],
    episodeArchive: oldArchive });
  expect(ev(g3, 'overseasRestore()')).toBe(true);
  const arc3 = store(g3).debtReputationBoosts.episodeArchive;
  expect(arc3).toMatchObject({ count: 101, olderRangeCount: 53,
    olderFirstStartDay: 10, olderLastEndDay: 537,
    lastStartDay: 1250, lastEndDay: 1257 });
  expect(arc3.ranges).toHaveLength(48);
  expect(arc3.ranges[0].slice(0,3)).toEqual([540, 547, 0]);
  expect(arc3.ranges[47].slice(0,3)).toEqual([1250, 1257, 0]);
  expect(review(g3).latest.roundNo).toBe(125);
});

test('更旧归档没记下日子仍暂无不反推；逐轮超 48 轮读档折总区间', () => {
  // v2.68 之前的归档：没记下结束日子，扩容后仍标暂无
  const oldArchive = { count: 2, totalCny: 60000, advancedDays: 14,
    boostCount: 2, completedCount: 2, interruptedCount: 0,
    unfinishedCount: 0, firstStartDay: 10, lastStartDay: 20,
    coveredBoosts: [] };
  const g = overseasGame();
  injectOverseas(g);
  setBoosts(g, { totalCny: 90000, count: 3, lastDayByKind: {},
    records: [], episodes: [episode(200)],
    episodeArchive: oldArchive });
  expect(ev(g, 'overseasRestore()')).toBe(true);
  const view = review(g).episodeArchive;
  expect(view).toMatchObject({ count: 2, earliestStartDay: 10,
    latestEndDay: null, ranges: [], rangeCount: 0,
    knownRangeCount: 0, unknownRangeCount: 2, daysKnown: false });
  expect(view.text).toContain(
    '只记下是2026年5月13日到2026年5月23日开始的那几轮，结束日子当时没记下，暂无');

  // 接着折进一轮记下日子的：新轮起止记下，旧的 2 轮仍暂无
  const g2 = overseasGame();
  injectOverseas(g2);
  setBoosts(g2, { totalCny: 27 * 30000, count: 27, lastDayByKind: {},
    records: [], episodes: [episode(100), ...retained24()],
    episodeArchive: oldArchive });
  expect(ev(g2, 'overseasRestore()')).toBe(true);
  const view2 = review(g2).episodeArchive;
  expect(view2).toMatchObject({ count: 3, earliestStartDay: 10,
    latestEndDay: null, latestKnownEndDay: 107,
    knownRangeCount: 1, unknownRangeCount: 2, daysKnown: false });
  expect(view2.text).toContain('2026年8月11日开始、2026年8月18日走完');
  expect(view2.text).toContain(
    '另有 2 轮是早先收进来的，当时没记下起止日子，暂无');

  // 残缺/超上限的逐轮日子读档自愈：60 轮逐轮只留最近
  // 48 轮，更早 12 轮折总区间，总轮数与已知轮数对平
  const g3 = overseasGame();
  injectOverseas(g3);
  setBoosts(g3, { totalCny: 60 * 30000, count: 60, lastDayByKind: {},
    records: [], episodes: [],
    episodeArchive: { count: 60, totalCny: 60 * 30000,
      advancedDays: 420, boostCount: 60, completedCount: 60,
      interruptedCount: 0, unfinishedCount: 0,
      firstStartDay: 10, lastStartDay: 600, lastEndDay: 607,
      ranges: Array.from({ length: 60 }, (_, i) =>
        [10 + i * 10, 17 + i * 10, 0]),
      olderRangeCount: 0, olderFirstStartDay: null,
      olderLastEndDay: null, coveredBoosts: [] } });
  expect(ev(g3, 'overseasRestore()')).toBe(true);
  const arc3 = store(g3).debtReputationBoosts.episodeArchive;
  expect(arc3).toMatchObject({ count: 60, olderRangeCount: 12,
    olderFirstStartDay: 10, olderLastEndDay: 127 });
  expect(arc3.ranges).toHaveLength(48);
  expect(arc3.ranges[0].slice(0,3)).toEqual([130, 137, 0]);
  expect(review(g3).episodeArchive).toMatchObject({
    knownRangeCount: 60, unknownRangeCount: 0, rangeCount: 48 });
});

test('动手做活动挤出最旧一轮：归档逐轮由 47 长到 48 轮不折总区间', () => {
  const g = overseasGame();
  injectOverseas(g, { debt: 100000, pocket: 50000,
    tranches: [{ day: 124, amountCny: 100000 }] });
  const full = J(g, `GAME.mut.overseas.injectDebtCapital('ov-store-1')`);
  expect(full).toMatchObject({ ok: true, cleared: true,
    recoveryFullDay: 235 });
  const eps = [episode(600),
    ...Array.from({ length: 23 }, (_, i) => episode(700 + i * 10))];
  setBoosts(g, { totalCny: 71 * 30000, count: 71, lastDayByKind: {},
    records: [], episodes: eps,
    episodeArchive: { count: 47, totalCny: 47 * 30000,
      advancedDays: 329, boostCount: 47, completedCount: 47,
      interruptedCount: 0, unfinishedCount: 0,
      firstStartDay: 100, lastStartDay: 560, lastEndDay: 567,
      ranges: Array.from({ length: 47 }, (_, i) =>
        [100 + i * 10, 107 + i * 10, 0]),
      olderRangeCount: 0, olderFirstStartDay: null,
      olderLastEndDay: null, coveredBoosts: [] } });
  const r = J(g, `GAME.mut.overseas.boostReputation('ov-store-1', 'charity')`);
  expect(r.ok).toBe(true);
  const st = store(g);
  expect(st.debtReputationBoosts.episodes).toHaveLength(24);
  const arc = st.debtReputationBoosts.episodeArchive;
  expect(arc).toMatchObject({ count: 48, olderRangeCount: 0,
    firstStartDay: 100, lastStartDay: 600, lastEndDay: 607 });
  expect(arc.ranges).toHaveLength(48);
  expect(arc.ranges[47].slice(0,3)).toEqual([600, 607, 0]);
  const rev = review(g);
  expect(rev.episodeCount).toBe(72);
  expect(rev.latest.roundNo).toBe(72);
  expect(rev.episodeArchive).toMatchObject({ rangeCount: 48,
    knownRangeCount: 48, unknownRangeCount: 0, olderRange: null });
  expect(rev.episodeArchive.text)
    .toContain('2027年12月24日开始、2027年12月31日走完');
  expect(rev.episodeArchive.text).not.toContain('不再逐轮列');
});

test('归档体积有界：挤出 76 轮与 976 轮逐轮都封顶 48 轮、键数不变', () => {
  const build = (n) => {
    const g = overseasGame();
    injectOverseas(g);
    const eps = Array.from({ length: n }, (_, i) => episode(10 + i * 10));
    setBoosts(g, { totalCny: n * 30000, count: n, lastDayByKind: {},
      records: [], episodes: eps });
    expect(ev(g, 'overseasRestore()')).toBe(true);
    return g;
  };
  // 归档 76 轮：最近 48 轮逐轮留（第 290 天开始那轮
  // 起），更早 28 轮折总区间（第 10 天开始、最晚第
  // 287 天结束）。v268 同场景按 24 轮写死为 ranges 24
  // 轮、olderRangeCount 52，本文件按新口径覆盖。
  const g = build(100);
  const st = store(g);
  expect(st.debtReputationBoosts.episodes).toHaveLength(24);
  const arc = st.debtReputationBoosts.episodeArchive;
  expect(arc).toMatchObject({ count: 76, completedCount: 76,
    comparisonCount: 76, firstStartDay: 10, lastStartDay: 760,
    lastEndDay: 767, olderRangeCount: 28,
    olderFirstStartDay: 10, olderLastEndDay: 287 });
  expect(arc.ranges).toHaveLength(48);
  expect(arc.ranges[0].slice(0,3)).toEqual([290, 297, 0]);
  expect(arc.ranges[47].slice(0,3)).toEqual([760, 767, 0]);
  expect(Object.keys(arc).sort()).toEqual([
    'advancedDays', 'boostCount', 'comparisonActualDays',
    'comparisonActualGuestDaysLostX100',
    'comparisonActualShortfallPctMax',
    'comparisonActualShortfallPctMin', 'comparisonCount',
    'comparisonCounterfactualDays',
    'comparisonCounterfactualGuestDaysLostX100',
    'comparisonCounterfactualShortfallPctMax',
    'comparisonCounterfactualShortfallPctMin', 'completedCount',
    'count', 'coveredBoosts', 'firstStartDay', 'interruptedCount',
    'lastEndDay', 'lastStartDay', 'olderDetail', 'olderFirstStartDay', 'olderLastEndDay', 'olderRangeCount', 'ranges', 'totalCny',
    'unfinishedCount']);
  expect(arc.coveredBoosts).toHaveLength(0);
  expect(JSON.stringify(arc).length).toBeLessThan(3000) /* v2.70 总区间明细 */;
  const view = review(g).episodeArchive;
  expect(view).toMatchObject({ earliestStartDay: 10,
    latestEndDay: 767, knownRangeCount: 76,
    unknownRangeCount: 0, daysKnown: true, rangeCount: 48,
    olderRangeCount: 28,
    olderRange: { count: 28, earliestStartDay: 10,
      latestEndDay: 287 } });
  expect(view.text).toContain('最早2026年5月13日开始、最晚2028年6月8日结束');
  expect(view.text).toContain('记下日子的最近 48 轮逐轮起止是');
  expect(view.text).toContain('2027年2月17日开始、2027年2月24日走完');
  expect(view.text).toContain('2028年6月1日开始、2028年6月8日走完');
  expect(view.text).toContain(
    '更早的 28 轮只留合起来的日子：从2026年5月13日开始、到2027年2月14日结束，不再逐轮列');

  // 挤出多得多（归档 976 轮）：逐轮条数、键数与体积
  // 仍封顶，只总区间轮数与累计数涨
  const g2 = build(1000);
  const arc2 = store(g2).debtReputationBoosts.episodeArchive;
  expect(arc2).toMatchObject({ count: 976, completedCount: 976,
    olderRangeCount: 928, olderFirstStartDay: 10,
    olderLastEndDay: 9287, lastStartDay: 9760,
    lastEndDay: 9767 });
  expect(arc2.ranges).toHaveLength(48);
  expect(arc2.ranges[0].slice(0,3)).toEqual([9290, 9297, 0]);
  expect(arc2.ranges[47].slice(0,3)).toEqual([9760, 9767, 0]);
  expect(Object.keys(arc2)).toHaveLength(25) /* v2.70 olderDetail */;
  expect(JSON.stringify(arc2).length).toBeLessThan(3000) /* v2.70 总区间明细 */;
  const view2 = review(g2).episodeArchive;
  expect(view2).toMatchObject({ earliestStartDay: 10,
    latestEndDay: 9767, knownRangeCount: 976,
    unknownRangeCount: 0, rangeCount: 48, olderRangeCount: 928 });
  expect(view2.text).toContain('记下日子的最近 48 轮逐轮起止是');
  expect(view2.text).toContain(
    '更早的 928 轮只留合起来的日子：从2026年5月13日开始、到2051年10月6日结束，不再逐轮列');
});
