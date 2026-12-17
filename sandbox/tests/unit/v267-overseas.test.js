/* twin v2.67 · 海外归档明细：
 * 被挤进累计归档的轮次，来客对照（恢复期来客平均约少
 * 几成、不做活动对照约少几成）一并归档保留。定案用汇
 * 总口径、不逐轮精简保留（逐轮留存档无界，再设上限超
 * 了照样丢）：记下有对照的几轮恢复/原定总天数、来客
 * 少丢的总天数与各轮成数最低最高，平均约少几成按天
 * 加权（少丢总天数 ÷ 总天数），店卡归档折叠区明示。
 * 旧档早先已挤掉、当时没记下对照的标暂无不反推；没记
 * 下当时档位、作罢与没走完的轮次对照照旧暂无；没挤
 * 出时零变化、不落归档键。加载同 v266。 */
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
/* 简单一轮：第一档、公益提前 7 天走完。恢复 7 天来客约少
 * 0%，不做活动要等 14 天、平均约少 2.5%，少丢 0.35 天。 */
const episode = (startDay) => ({
  id: `ep-${startDay}-1`, startDay, fromBand: 1, reason: 'cleared',
  snapshotKnown: true, originalFullDay: startDay + 14,
  currentFullDay: startDay + 7, totalCny: 30000, advancedDays: 7,
  boostCount: 1, completedDay: startDay + 7, interruptedDay: null,
  boosts: [{ day: startDay, kind: 'charity', amountCny: 30000,
    advanceDays: 7, bandBefore: 1, bandAfter: 0 }],
});
/* 甲轮：第三档、三类活动一共提前 14 天，恢复 7 天来客平
 * 均约少 5%（少丢 0.35 天），不做活动等 21 天约少 10%
 * （少丢 2.1 天），相当于少丢 1.75 天。 */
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
/* 乙轮：第二档、品控提前 4 天，恢复 10 天来客平均约少
 * 6.5%（少丢 0.65 天），不做活动等 14 天约少 7.5%
 * （少丢 1.05 天），相当于少丢 0.4 天。 */
const epB = (s) => ({
  id: `ep-${s}-2`, startDay: s, fromBand: 2, reason: 'cleared',
  snapshotKnown: true, originalFullDay: s + 14, currentFullDay: s + 10,
  totalCny: 20000, advancedDays: 4, boostCount: 1,
  completedDay: s + 10, interruptedDay: null,
  boosts: [{ day: s, kind: 'quality', amountCny: 20000,
    advanceDays: 4, bandBefore: 2, bandAfter: 1 }],
});
/* 没记下当时样子的走完轮次：对照暂无，不进汇总。 */
const epUnknown = (s) => ({
  id: `ep-${s}-old`, startDay: s, fromBand: 2, reason: 'cleared',
  snapshotKnown: false, originalFullDay: null, currentFullDay: s + 7,
  totalCny: 30000, advancedDays: 7, boostCount: 1,
  completedDay: s + 7, interruptedDay: null,
  boosts: [{ day: s, kind: 'charity', amountCny: 30000,
    advanceDays: 7, bandBefore: null, bandAfter: null }],
});
/* 作罢轮次：对照暂无，不进汇总。 */
const epInterrupted = (s) => ({
  id: `ep-${s}-stop`, startDay: s, fromBand: 2, reason: 'cleared',
  snapshotKnown: true, originalFullDay: s + 14, currentFullDay: s + 7,
  totalCny: 30000, advancedDays: 7, boostCount: 1,
  completedDay: null, interruptedDay: s + 3,
  boosts: [{ day: s, kind: 'charity', amountCny: 30000,
    advanceDays: 7, bandBefore: 2, bandAfter: 1 }],
});
const recordsOf = eps => eps.flatMap(e => e.boosts.map(b => ({
  day: b.day, kind: b.kind, amountCny: b.amountCny,
  advanceDays: b.advanceDays })));

test('没挤出时零变化：逐轮对照照旧、不落归档键', () => {
  const g = createGame();
  load(g, 'overseas.js');
  const before = cash(g);
  expect(review(g)).toMatchObject({ available: false, episodeCount: 0,
    episodeArchive: null });
  expect(ev(g, `'overseas' in GAME.state`)).toBe(false);
  expect(cash(g)).toBe(before);

  const clean = overseasGame();
  injectOverseas(clean);
  const eps = [epA(100), epB(200)];
  setBoosts(clean, { totalCny: 85000, count: 4,
    lastDayByKind: { charity: 100, quality: 200 },
    records: recordsOf(eps), episodes: eps });
  expect(ev(clean, 'overseasRestore()')).toBe(true);
  expect(ev(clean,
    `'episodeArchive' in GAME.state.overseas.stores[0].debtReputationBoosts`))
    .toBe(false);
  const s0 = snap(clean);
  const rev = review(clean);
  expect(rev).toMatchObject({ episodeCount: 2,
    retainedEpisodeCount: 2, archivedEpisodeCount: 0,
    episodeArchive: null });
  expect(rev.episodes.map(e => [e.actualShortfallPct,
    e.counterfactualShortfallPct])).toEqual([[5, 10], [6.5, 7.5]]);
  const html = ev(clean, 'overseasHTML()');
  expect(html).not.toContain('收进累计里');
  expect(snap(clean)).toBe(s0);
});

test('挤出归档后对照仍可查：按天加权汇总与逐轮数字对平', () => {
  // 先看这四轮没被挤出时逐轮念的对照，归档后拿它对平
  const pre = overseasGame();
  injectOverseas(pre);
  const four = [epA(100), epB(200), epUnknown(300), epInterrupted(400)];
  setBoosts(pre, { totalCny: 145000, count: 6, lastDayByKind: {},
    records: recordsOf(four), episodes: four });
  const preRev = review(pre);
  expect(preRev.episodes[0].comparison).toMatchObject({
    actualDays: 7, counterfactualDays: 21, actualShortfallPct: 5,
    counterfactualShortfallPct: 10, actualGuestDaysLost: 0.35,
    counterfactualGuestDaysLost: 2.1, savedGuestDays: 1.75 });
  expect(preRev.episodes[1].comparison).toMatchObject({
    actualDays: 10, counterfactualDays: 14, actualShortfallPct: 6.5,
    counterfactualShortfallPct: 7.5, actualGuestDaysLost: 0.65,
    counterfactualGuestDaysLost: 1.05, savedGuestDays: 0.4 });
  expect(preRev.episodes[2]).toMatchObject({ comparisonKnown: false,
    actualShortfallPct: null });
  expect(preRev.episodes[3]).toMatchObject({ status: 'interrupted',
    comparisonKnown: false });

  const g = overseasGame();
  injectOverseas(g);
  const retained = Array.from({ length: 24 }, (_, i) => episode(500 + i * 10));
  setBoosts(g, { totalCny: 865000, count: 30, lastDayByKind: {},
    records: recordsOf(four), episodes: [...four, ...retained] });
  expect(ev(g, 'overseasRestore()')).toBe(true);
  const st = store(g);
  expect(st.debtReputationBoosts.episodes).toHaveLength(24);
  expect(st.debtReputationBoosts.episodeArchive).toMatchObject({
    count: 4, totalCny: 145000, advancedDays: 32, boostCount: 6,
    completedCount: 3, interruptedCount: 1, unfinishedCount: 0,
    firstStartDay: 100, lastStartDay: 400,
    comparisonCount: 2, comparisonActualDays: 17,
    comparisonCounterfactualDays: 35,
    comparisonActualGuestDaysLostX100: 100,
    comparisonCounterfactualGuestDaysLostX100: 315,
    comparisonActualShortfallPctMin: 5,
    comparisonActualShortfallPctMax: 6.5,
    comparisonCounterfactualShortfallPctMin: 7.5,
    comparisonCounterfactualShortfallPctMax: 10 });
  expect(st.debtReputationBoosts.totalCny).toBe(865000);

  const s0 = snap(g), cash0 = cash(g);
  const rev = review(g);
  expect(rev).toMatchObject({ episodeCount: 28,
    retainedEpisodeCount: 24, archivedEpisodeCount: 4,
    completedCount: 27, interruptedCount: 1, legacy: null });
  expect(rev.latest.roundNo).toBe(28);
  const arc = rev.episodeArchive;
  // 按天加权：少丢 1 天 ÷ 恢复 17 天约少 5.9%，不是各轮
  // 成数简单平均的 5.8%；不做活动 3.15 ÷ 35 约少 9%，
  // 不是简单平均的 8.8%。天数与少丢天数和逐轮逐项对平。
  expect(arc).toMatchObject({ comparisonCount: 2,
    comparisonUnknownCompletedCount: 1, comparisonKnown: true,
    comparisonActualDays: 17, comparisonCounterfactualDays: 35,
    comparisonActualGuestDaysLost: 1,
    comparisonCounterfactualGuestDaysLost: 3.15,
    comparisonSavedGuestDays: 2.15,
    comparisonActualShortfallPct: 5.9,
    comparisonCounterfactualShortfallPct: 9 });
  expect(arc.comparison).toMatchObject({ count: 2,
    unknownCompletedCount: 1, actualDays: 17,
    counterfactualDays: 35, actualGuestDaysLost: 1,
    counterfactualGuestDaysLost: 3.15, savedGuestDays: 2.15,
    actualShortfallPct: 5.9, counterfactualShortfallPct: 9,
    actualShortfallPctMin: 5, actualShortfallPctMax: 6.5,
    counterfactualShortfallPctMin: 7.5,
    counterfactualShortfallPctMax: 10 });
  const preCmp = preRev.episodes.slice(0, 2).map(e => e.comparison);
  expect(arc.comparison.actualDays)
    .toBe(preCmp[0].actualDays + preCmp[1].actualDays);
  // 少丢天数按百分之一天对平（归档存整数，小数直接相加会飘）
  const x100 = v => Math.round(v * 100);
  expect(x100(arc.comparison.actualGuestDaysLost))
    .toBe(x100(preCmp[0].actualGuestDaysLost) +
      x100(preCmp[1].actualGuestDaysLost));
  expect(x100(arc.comparison.counterfactualGuestDaysLost))
    .toBe(x100(preCmp[0].counterfactualGuestDaysLost) +
      x100(preCmp[1].counterfactualGuestDaysLost));
  expect(x100(arc.comparison.savedGuestDays))
    .toBe(x100(preCmp[0].savedGuestDays) +
      x100(preCmp[1].savedGuestDays));
  // 店卡归档折叠区明示对照、区间，没记下与作罢的标暂无
  expect(arc.text).toContain('有 2 轮记下了来客对照');
  expect(arc.text).toContain('合起来一共 17 天');
  expect(arc.text).toContain('来客平均约少 5.9%');
  expect(arc.text).toContain('各轮约少 5% 到 6.5%');
  expect(arc.text).toContain('合起来一共要等 35 天');
  expect(arc.text).toContain('平均约少 9%');
  expect(arc.text).toContain('各轮约少 7.5% 到 10%');
  expect(arc.text).toContain('少丢了约 2.15 天的平常来客');
  expect(arc.text).toContain(
    '另有 1 轮走完了，可当时没记下开始时的样子，来客对照暂无');
  expect(arc.text).toContain('作罢的 1 轮来客对照暂无');
  const html = ev(g, 'overseasHTML()');
  expect(html).toContain('前面几轮赶信誉，点开回头看');
  expect(html).toContain('有 2 轮记下了来客对照');
  expect(html).toContain('来客平均约少 5.9%');
  review(g); ev(g, 'overseasHTML()');
  expect(snap(g)).toBe(s0);
  expect(cash(g)).toBe(cash0);

  // 存档往返 + 再次自愈：汇总不重复折、不丢
  const g2 = overseasGame();
  ev(g2, `GAME.state.overseas = JSON.parse(${JSON.stringify(s0)});`);
  expect(ev(g2, 'overseasRestore()')).toBe(true);
  expect(review(g2).episodeArchive.comparison).toMatchObject({
    count: 2, actualDays: 17, savedGuestDays: 2.15,
    actualShortfallPct: 5.9 });
  expect(store(g2).debtReputationBoosts.episodes).toHaveLength(24);
});

test('动手做活动挤出最旧一轮：对照当场折进归档', () => {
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
    count: 1, totalCny: 65000, advancedDays: 14, completedCount: 1,
    comparisonCount: 1, comparisonActualDays: 7,
    comparisonCounterfactualDays: 21,
    comparisonActualGuestDaysLostX100: 35,
    comparisonCounterfactualGuestDaysLostX100: 210,
    comparisonActualShortfallPctMin: 5,
    comparisonActualShortfallPctMax: 5 });
  const rev = review(g);
  expect(rev.latest.roundNo).toBe(25);
  expect(rev.episodeArchive.comparison).toMatchObject({ count: 1,
    actualShortfallPct: 5, counterfactualShortfallPct: 10,
    savedGuestDays: 1.75 });
  expect(rev.episodeArchive.text).toContain('有 1 轮记下了来客对照');
  expect(rev.episodeArchive.text).toContain('来客平均约少 5%');
  expect(rev.episodeArchive.text).not.toContain('各轮约少');
  expect(rev.legacy).toBeNull();
});

test('旧档归档没记下对照：标暂无不反推，接着折新轮也不洗掉', () => {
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
  expect(arc).toMatchObject({ count: 4, comparisonCount: 0,
    comparisonUnknownCompletedCount: 2, comparisonKnown: false,
    comparison: null, comparisonActualShortfallPct: null,
    comparisonCounterfactualShortfallPct: null,
    comparisonSavedGuestDays: null });
  expect(arc.text).toContain(
    '走完的 2 轮当时没记下开始时的样子，来客对照暂无');
  expect(arc.text).toContain(
    '作罢的 1 轮和没走完的 1 轮来客对照暂无');
  expect(arc.text).not.toContain('记下了来客对照');
  expect(arc.text).not.toContain('平均约少');
  expect(ev(g, 'overseasHTML()')).toContain('来客对照暂无');
  expect(store(g).debtReputationBoosts.episodeArchive)
    .toMatchObject({ comparisonCount: 0, comparisonActualDays: 0 });

  // 旧归档接着折进一轮有对照的：新对照记下，旧的 2 轮
  // 仍标暂无，不拿新轮的数替旧轮编对照
  const g2 = overseasGame();
  injectOverseas(g2);
  const eps = [epA(100),
    ...Array.from({ length: 24 }, (_, i) => episode(500 + i * 10))];
  setBoosts(g2, { totalCny: 845000, count: 29, lastDayByKind: {},
    records: [], episodes: eps, episodeArchive: oldArchive });
  expect(ev(g2, 'overseasRestore()')).toBe(true);
  const arc2 = review(g2).episodeArchive;
  expect(arc2).toMatchObject({ count: 3, completedCount: 3,
    comparisonCount: 1, comparisonUnknownCompletedCount: 2 });
  expect(arc2.comparison).toMatchObject({ count: 1,
    unknownCompletedCount: 2, actualShortfallPct: 5,
    counterfactualShortfallPct: 10, savedGuestDays: 1.75 });
  expect(arc2.text).toContain('有 1 轮记下了来客对照');
  expect(arc2.text).toContain(
    '另有 2 轮走完了，可当时没记下开始时的样子，来客对照暂无');
});

test('归档体积有界：挤出 76 轮累计数与逐轮日子都有界（v2.68）', () => {
  const g = overseasGame();
  injectOverseas(g);
  const eps = Array.from({ length: 100 }, (_, i) => episode(10 + i * 10));
  setBoosts(g, { totalCny: 3000000, count: 100, lastDayByKind: {},
    records: [], episodes: eps });
  expect(ev(g, 'overseasRestore()')).toBe(true);
  const st = store(g);
  expect(st.debtReputationBoosts.episodes).toHaveLength(24);
  const arc = st.debtReputationBoosts.episodeArchive;
  expect(arc).toMatchObject({ count: 76, completedCount: 76,
    comparisonCount: 76, comparisonActualDays: 532,
    comparisonCounterfactualDays: 1064,
    comparisonActualGuestDaysLostX100: 0,
    comparisonCounterfactualGuestDaysLostX100: 2660,
    comparisonActualShortfallPctMin: 0,
    comparisonActualShortfallPctMax: 0,
    comparisonCounterfactualShortfallPctMin: 2.5,
    comparisonCounterfactualShortfallPctMax: 2.5 });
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
  expect(JSON.stringify(arc).length).toBeLessThan(3000) /* v2.70 总区间明细 */; // v2.69 逐轮日子上限 48 轮
  const view = review(g).episodeArchive;
  expect(view.comparison).toMatchObject({ count: 76,
    actualShortfallPct: 0, counterfactualShortfallPct: 2.5,
    savedGuestDays: 26.6 });
  expect(view.text).toContain('每一轮都是约少 0%');
  expect(view.text).toContain('每一轮都是约少 2.5%');
});
