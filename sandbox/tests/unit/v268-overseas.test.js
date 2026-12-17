/* twin v2.68 · 海外归档逐轮日子：
 * 被挤进累计归档的轮次起止日子一并留下来——最近归档
 * 24 轮逐轮留紧凑起止（走完/作罢记结束那天，没走完
 * 记原定回到平常那天、结束日子暂无），更早的折成总
 * 区间，另明示最早开始日与最晚结束日，店卡归档折叠
 * 区念出来，体积有界。旧档早先挤掉、当时没记下结束
 * 日子的标暂无不反推，接着折新轮次旧的仍暂无；数字
 * 与挤出前逐轮念的对平；没挤出时零变化、不落归档键。
 * 加载同 v267。 */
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
/* 甲轮：第 s 天开始、第 s+7 天走完（第三档）。 */
const epA = (s) => ({
  id: `ep-${s}-3`, startDay: s, fromBand: 3, reason: 'cleared',
  snapshotKnown: true, originalFullDay: s + 21, currentFullDay: s + 7,
  totalCny: 65000, advancedDays: 14, boostCount: 3,
  completedDay: s + 7, interruptedDay: null,
  boosts: [
    { day: s, kind: 'charity', amountCny: 30000, advanceDays: 7,
      bandBefore: 3, bandAfter: 2 },
    { day: s, kind: 'quality', amountCny: 20000, advanceDays: 4,
      bandBefore: 2, bandAfter: 1 },
    { day: s, kind: 'community', amountCny: 15000, advanceDays: 3,
      bandBefore: 1, bandAfter: 1 }],
});
/* 乙轮：第 s 天开始、第 s+10 天走完。 */
const epB = (s) => ({
  id: `ep-${s}-2`, startDay: s, fromBand: 2, reason: 'cleared',
  snapshotKnown: true, originalFullDay: s + 14, currentFullDay: s + 10,
  totalCny: 20000, advancedDays: 4, boostCount: 1,
  completedDay: s + 10, interruptedDay: null,
  boosts: [{ day: s, kind: 'quality', amountCny: 20000,
    advanceDays: 4, bandBefore: 2, bandAfter: 1 }],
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

test('没挤出时零变化：逐轮日子照旧、不落归档键', () => {
  const g = createGame();
  load(g, 'overseas.js');
  const before = cash(g);
  expect(review(g)).toMatchObject({ available: false, episodeCount: 0,
    episodeArchive: null });
  expect(ev(g, `'overseas' in GAME.state`)).toBe(false);
  expect(cash(g)).toBe(before);

  const clean = overseasGame();
  injectOverseas(clean);
  setBoosts(clean, { totalCny: 85000, count: 4, lastDayByKind: {},
    records: [], episodes: [epA(100), epB(200)] });
  expect(ev(clean, 'overseasRestore()')).toBe(true);
  expect(ev(clean,
    `'episodeArchive' in GAME.state.overseas.stores[0].debtReputationBoosts`))
    .toBe(false);
  const s0 = snap(clean);
  const rev = review(clean);
  expect(rev).toMatchObject({ episodeCount: 2,
    retainedEpisodeCount: 2, archivedEpisodeCount: 0,
    episodeArchive: null });
  expect(rev.episodes.map(e => [e.startDay, e.endDay, e.status]))
    .toEqual([[100, 107, 'completed'], [200, 210, 'completed']]);
  expect(ev(clean, 'overseasHTML()')).not.toContain('收进累计里');
  expect(snap(clean)).toBe(s0);
});

test('挤出归档后逐轮日子仍可查：起止与挤出前对平', () => {
  // 先看这四轮没被挤出时逐轮念的起止，归档后拿它对平
  const four = [epA(100), epB(200), episode(300), epInterrupted(400)];
  const pre = overseasGame();
  injectOverseas(pre);
  setBoosts(pre, { totalCny: 145000, count: 6, lastDayByKind: {},
    records: [], episodes: four });
  const preDays = review(pre).episodes
    .map(e => [e.startDay, e.endDay, e.status]);
  expect(preDays).toEqual([[100, 107, 'completed'],
    [200, 210, 'completed'], [300, 307, 'completed'],
    [400, 403, 'interrupted']]);

  const g = overseasGame();
  injectOverseas(g);
  setBoosts(g, { totalCny: 865000, count: 30, lastDayByKind: {},
    records: [], episodes: [...four, ...retained24()] });
  expect(ev(g, 'overseasRestore()')).toBe(true);
  const st = store(g);
  expect(st.debtReputationBoosts.episodes).toHaveLength(24);
  // 存档里逐轮紧凑起止 [开始, 结束, 状态码]，与挤出前对平
  expect(st.debtReputationBoosts.episodeArchive).toMatchObject({
    count: 4, firstStartDay: 100, lastStartDay: 400, lastEndDay: 403,
    olderRangeCount: 0, olderFirstStartDay: null, olderLastEndDay: null });
  expect(st.debtReputationBoosts.episodeArchive.ranges.map(r => r.slice(0, 3)))
    .toEqual([[100, 107, 0], [200, 210, 0], [300, 307, 0], [400, 403, 1]]); /* v2.70 条目扩为 11 格 */

  const s0 = snap(g), cash0 = cash(g);
  const arc = review(g).episodeArchive;
  expect(arc).toMatchObject({ count: 4,
    earliestStartDay: 100, latestEndDay: 403,
    latestKnownEndDay: 403, lastEndDay: 403,
    rangeCount: 4, knownRangeCount: 4, unknownRangeCount: 0,
    daysKnown: true, olderRangeCount: 0, olderRange: null });
  expect(arc.ranges.map(r => [r.startDay, r.endDay, r.status]))
    .toEqual(preDays);
  expect(arc.ranges.every(r => r.expectedEndDay === null)).toBe(true);
  // 店卡归档折叠区明示最早开始、最晚结束与逐轮起止
  expect(arc.text).toContain('最早2026年8月11日开始');
  expect(arc.text).toContain('最晚2027年6月10日结束');
  expect(arc.text).toContain('逐轮起止是2026年8月11日开始、2026年8月18日走完');
  expect(arc.text).toContain('2026年11月19日开始、2026年11月29日走完');
  expect(arc.text).toContain('2027年2月27日开始、2027年3月6日走完');
  expect(arc.text).toContain('2027年6月7日开始、2027年6月10日作罢');
  expect(arc.text).not.toContain('逐轮日子不再逐条列');
  expect(arc.daysText).toContain('最早2026年8月11日开始');
  const html = ev(g, 'overseasHTML()');
  expect(html).toContain('前面几轮赶信誉，点开回头看');
  expect(html).toContain('最早2026年8月11日开始');
  expect(html).toContain('2027年6月7日开始、2027年6月10日作罢');
  review(g); ev(g, 'overseasHTML()');
  expect(snap(g)).toBe(s0);
  expect(cash(g)).toBe(cash0);

  // 存档往返 + 再次自愈：逐轮日子不重复折、不丢
  const g2 = overseasGame();
  ev(g2, `GAME.state.overseas = JSON.parse(${JSON.stringify(s0)});`);
  expect(ev(g2, 'overseasRestore()')).toBe(true);
  const arc2 = review(g2).episodeArchive;
  expect(arc2.ranges.map(r => [r.startDay, r.endDay, r.status]))
    .toEqual(preDays);
  expect(arc2).toMatchObject({ earliestStartDay: 100, latestEndDay: 403,
    unknownRangeCount: 0 });
  expect(store(g2).debtReputationBoosts.episodes).toHaveLength(24);
});

test('动手做活动挤出最旧一轮：起止当场记进归档', () => {
  const g = overseasGame();
  injectOverseas(g, { debt: 100000, pocket: 50000,
    tranches: [{ day: 124, amountCny: 100000 }] });
  const full = J(g, `GAME.mut.overseas.injectDebtCapital('ov-store-1')`);
  expect(full).toMatchObject({ ok: true, cleared: true,
    recoveryFullDay: 235 });
  const eps = [epA(10),
    ...Array.from({ length: 23 }, (_, i) => episode(100 + i * 10))];
  setBoosts(g, { totalCny: 755000, count: 26, lastDayByKind: {},
    records: [], episodes: eps });
  const r = J(g, `GAME.mut.overseas.boostReputation('ov-store-1', 'charity')`);
  expect(r.ok).toBe(true);
  const st = store(g);
  expect(st.debtReputationBoosts.episodes).toHaveLength(24);
  expect(st.debtReputationBoosts.episodeArchive).toMatchObject({
    count: 1, firstStartDay: 10, lastStartDay: 10, lastEndDay: 17,
    olderRangeCount: 0 });
  expect(st.debtReputationBoosts.episodeArchive.ranges.map(r => r.slice(0, 3)))
    .toEqual([[10, 17, 0]]);
  const arc = review(g).episodeArchive;
  expect(arc).toMatchObject({ earliestStartDay: 10, latestEndDay: 17,
    unknownRangeCount: 0, daysKnown: true });
  expect(arc.text).toContain('2026年5月13日开始、2026年5月20日走完');
});

test('没走完的轮次：结束日子暂无，只念原定回到平常那天', () => {
  const g = overseasGame();
  injectOverseas(g); // 眼下第 214 天
  // 第 100 天走完（第 107 天结束）、第 400 天开始没走完
  // （原定第 407 天回到平常，还没到）
  const folded = [episode(100), epUnfinished(400)];
  setBoosts(g, { totalCny: 780000, count: 26, lastDayByKind: {},
    records: [], episodes: [...folded, ...retained24(500)] });
  expect(ev(g, 'overseasRestore()')).toBe(true);
  const st = store(g);
  expect(st.debtReputationBoosts.episodeArchive).toMatchObject({
    count: 2, completedCount: 1, unfinishedCount: 1,
    firstStartDay: 100, lastEndDay: 107 });
  expect(st.debtReputationBoosts.episodeArchive.ranges.map(r => r.slice(0, 3)))
    .toEqual([[100, 107, 0], [400, 407, 2]]);
  const arc = review(g).episodeArchive;
  // 最晚结束只算真结束的，没走完的原定日子不冒充结束日
  expect(arc).toMatchObject({ earliestStartDay: 100,
    latestEndDay: 107, unknownRangeCount: 0, daysKnown: true });
  expect(arc.ranges[1]).toMatchObject({ startDay: 400, endDay: null,
    expectedEndDay: 407, status: 'unfinished' });
  expect(arc.text).toContain('最晚2026年8月18日结束');
  expect(arc.text).toContain(
    '2027年6月7日开始、没走完（原定2027年6月14日回到平常，结束日子暂无）');
  expect(arc.text).not.toContain('2027年6月14日走完');
});

test('旧档归档没记下结束日子：标暂无不反推，接着折新轮也不洗掉', () => {
  const oldArchive = { count: 2, totalCny: 60000, advancedDays: 14,
    boostCount: 2, completedCount: 2, interruptedCount: 0,
    unfinishedCount: 0, firstStartDay: 10, lastStartDay: 20,
    coveredBoosts: [] };
  const g = overseasGame();
  injectOverseas(g);
  setBoosts(g, { totalCny: 90000, count: 3, lastDayByKind: {},
    records: [], episodes: [episode(200)],
    episodeArchive: { ...oldArchive, count: 4, interruptedCount: 1,
      unfinishedCount: 1 } });
  expect(ev(g, 'overseasRestore()')).toBe(true);
  const arc = review(g).episodeArchive;
  // 只记下开始的日子，结束日子暂无，不拿开始往回推
  expect(arc).toMatchObject({ count: 4, earliestStartDay: 10,
    latestEndDay: null, latestKnownEndDay: null, lastEndDay: null,
    ranges: [], rangeCount: 0, knownRangeCount: 0,
    unknownRangeCount: 4, daysKnown: false, olderRange: null });
  expect(arc.text).toContain(
    '只记下是2026年5月13日到2026年5月23日开始的那几轮，结束日子当时没记下，暂无');
  expect(arc.text).not.toContain('最晚第');
  expect(ev(g, 'overseasHTML()')).toContain('结束日子当时没记下，暂无');
  expect(store(g).debtReputationBoosts.episodeArchive)
    .toMatchObject({ ranges: [], lastEndDay: null, olderRangeCount: 0 });

  // 连开始日子都没记下的更旧归档：起止都暂无
  const g0 = overseasGame();
  injectOverseas(g0);
  setBoosts(g0, { totalCny: 60000, count: 2, lastDayByKind: {},
    records: [], episodes: [],
    episodeArchive: { count: 2, totalCny: 60000, advancedDays: 14,
      boostCount: 2, completedCount: 2, interruptedCount: 0,
      unfinishedCount: 0, coveredBoosts: [] } });
  expect(ev(g0, 'overseasRestore()')).toBe(true);
  const arc0 = review(g0).episodeArchive;
  expect(arc0).toMatchObject({ earliestStartDay: null,
    latestEndDay: null, unknownRangeCount: 2, daysKnown: false });
  expect(arc0.text).toContain('起止日子当时没记下，暂无');

  // 旧归档接着折进一轮记下日子的：新轮起止记下，旧的
  // 2 轮仍标暂无，最晚结束不拿新轮的数冒充全部
  const g2 = overseasGame();
  injectOverseas(g2);
  setBoosts(g2, { totalCny: 845000, count: 29, lastDayByKind: {},
    records: [], episodes: [epA(100), ...retained24()],
    episodeArchive: oldArchive });
  expect(ev(g2, 'overseasRestore()')).toBe(true);
  const arc2 = review(g2).episodeArchive;
  expect(arc2).toMatchObject({ count: 3, earliestStartDay: 10,
    latestEndDay: null, latestKnownEndDay: 107, lastEndDay: 107,
    knownRangeCount: 1, unknownRangeCount: 2, daysKnown: false });
  expect(arc2.ranges.map(r => [r.startDay, r.endDay, r.status]))
    .toEqual([[100, 107, 'completed']]);
  expect(arc2.text).toContain('最早2026年5月13日开始');
  expect(arc2.text).toContain('记下日子的几轮最晚2026年8月18日结束');
  expect(arc2.text).toContain('2026年8月11日开始、2026年8月18日走完');
  expect(arc2.text).toContain(
    '另有 2 轮是早先收进来的，当时没记下起止日子，暂无');
});

test('归档体积有界：挤出 76 轮逐轮只留最近 48 轮、更早折总区间（v2.69 扩容）', () => {
  const build = (n) => {
    const g = overseasGame();
    injectOverseas(g);
    const eps = Array.from({ length: n }, (_, i) => episode(10 + i * 10));
    setBoosts(g, { totalCny: n * 30000, count: n, lastDayByKind: {},
      records: [], episodes: eps });
    expect(ev(g, 'overseasRestore()')).toBe(true);
    return g;
  };
  const g = build(100);
  const st = store(g);
  expect(st.debtReputationBoosts.episodes).toHaveLength(24);
  const arc = st.debtReputationBoosts.episodeArchive;
  // 归档 76 轮：最近 48 轮逐轮留（第 290 天开始那轮起），
  // 更早 28 轮折成总区间（第 10 天开始、最晚第 287 天结束）
  expect(arc).toMatchObject({ count: 76, completedCount: 76,
    firstStartDay: 10, lastStartDay: 760, lastEndDay: 767,
    olderRangeCount: 28, olderFirstStartDay: 10, olderLastEndDay: 287 });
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
  expect(JSON.stringify(arc).length).toBeLessThan(3000) /* v2.70 总区间明细 */;
  const view = review(g).episodeArchive;
  expect(view).toMatchObject({ earliestStartDay: 10, latestEndDay: 767,
    knownRangeCount: 76, unknownRangeCount: 0, daysKnown: true,
    rangeCount: 48, olderRangeCount: 28,
    olderRange: { count: 28, earliestStartDay: 10, latestEndDay: 287 } });
  expect(view.text).toContain('最早2026年5月13日开始、最晚2028年6月8日结束');
  expect(view.text).toContain('记下日子的最近 48 轮逐轮起止是');
  expect(view.text).toContain('2027年2月17日开始、2027年2月24日走完');
  expect(view.text).toContain('2028年6月1日开始、2028年6月8日走完');
  expect(view.text).toContain(
    '更早的 28 轮只留合起来的日子：从2026年5月13日开始、到2027年2月14日结束，不再逐轮列');

  // 再挤出更多轮次，逐轮条数与体积仍封顶，只总区间轮数涨
  const g2 = build(200);
  const arc2 = store(g2).debtReputationBoosts.episodeArchive;
  expect(arc2.count).toBe(176);
  expect(arc2.ranges).toHaveLength(48);
  expect(arc2.olderRangeCount).toBe(128);
  expect(JSON.stringify(arc2).length).toBeLessThan(3000) /* v2.70 总区间明细 */;
  const view2 = review(g2).episodeArchive;
  expect(view2).toMatchObject({ earliestStartDay: 10,
    latestEndDay: 1767, unknownRangeCount: 0 });
});
