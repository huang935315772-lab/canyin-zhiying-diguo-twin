/* twin v2.66 · 海外历轮扩容与累计归档：
 * 每一轮恢复的小账每家店留最近 24 轮（原 12）、本地口
 * 碑分涨跌来历留最近 60 笔（原 30）；被挤出去的轮次/
 * 来历折进累计归档（轮数、总花费、总提前天数、走完/
 * 作罢几轮；来历笔数、净涨跌、最高最低），只读出口与
 * 店卡折叠区明示，轮次编号接着归档往下数。旧档已有累
 * 计花费/回数不丢，早先挤掉的明细不反推；没挤过的店
 * 不落归档键、默认开局零变化。加载同 v265。 */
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
const standing = g => J(g, `overseasStoreStanding('ov-store-1')`);
const snap = g => ev(g, 'JSON.stringify(GAME.state.overseas)');
const store = g => J(g, 'GAME.state.overseas.stores[0]');
const episode = (startDay) => ({
  id: `ep-${startDay}-1`, startDay, fromBand: 1, reason: 'cleared',
  snapshotKnown: true, originalFullDay: startDay + 14,
  currentFullDay: startDay + 7, totalCny: 30000, advancedDays: 7,
  boostCount: 1, completedDay: startDay + 7, interruptedDay: null,
  boosts: [{ day: startDay, kind: 'charity', amountCny: 30000,
    advanceDays: 7, bandBefore: 1, bandAfter: 0 }],
});

test('上限扩容：历轮 24 轮、来历 60 笔，默认开局零变化不落键', () => {
  const g = createGame();
  load(g, 'overseas.js');
  expect(ev(g, 'OVERSEAS_DEBT_PARAMS.reputationEpisodeCap')).toBe(24);
  expect(ev(g, 'OVERSEAS_DEBT_PARAMS.standing.historyCap')).toBe(60);
  const before = cash(g);
  expect(review(g)).toMatchObject({ available: false, episodeCount: 0,
    retainedEpisodeCount: 0, archivedEpisodeCount: 0,
    episodeArchive: null });
  expect(standing(g)).toMatchObject({ available: false, score: 50,
    historyArchive: null, archivedHistoryCount: 0,
    retainedHistoryCount: 0 });
  expect(standing(g).trend).toMatchObject({ historyArchive: null,
    archivedHistoryCount: 0, retainedHistoryCount: 0 });
  expect(ev(g, `'overseas' in GAME.state`)).toBe(false);
  expect(cash(g)).toBe(before);

  const clean = overseasGame();
  injectOverseas(clean);
  const s0 = snap(clean);
  expect(review(clean)).toMatchObject({ episodeArchive: null,
    archivedEpisodeCount: 0 });
  expect(ev(clean, 'overseasHTML()')).not.toContain('收进累计里');
  expect(snap(clean)).toBe(s0);
  expect(ev(clean, `'debtReputationBoosts' in GAME.state.overseas.stores[0]`))
    .toBe(false);
  expect(ev(clean, `'localStanding' in GAME.state.overseas.stores[0]`))
    .toBe(false);
});

test('旧档 26 轮自愈：留 24 轮、最早 2 轮折进归档，编号与总数接着算', () => {
  const g = overseasGame();
  injectOverseas(g);
  const episodes = Array.from({ length: 26 }, (_, i) => episode(10 + i * 10));
  ev(g, `GAME.state.overseas.stores[0].debtReputationBoosts = {
    totalCny: 800000, count: 27, lastDayByKind: { charity: 260 },
    records: [
      { day: 5, kind: 'quality', amountCny: 20000, advanceDays: 4 },
      { day: 10, kind: 'charity', amountCny: 30000, advanceDays: 7 },
      { day: 20, kind: 'charity', amountCny: 30000, advanceDays: 7 }],
    episodes: ${JSON.stringify(episodes)} };`);
  expect(ev(g, 'overseasRestore()')).toBe(true);
  const st = store(g);
  expect(st.debtReputationBoosts.episodes).toHaveLength(24);
  expect(st.debtReputationBoosts.episodeArchive).toMatchObject({
    count: 2, totalCny: 60000, advancedDays: 14, boostCount: 2,
    completedCount: 2, interruptedCount: 0, unfinishedCount: 0,
    firstStartDay: 10, lastStartDay: 20 });
  // 旧档累计花费与回数原样保留，不因归档重算
  expect(st.debtReputationBoosts.totalCny).toBe(800000);
  expect(st.debtReputationBoosts.count).toBe(27);

  const s0 = snap(g), cash0 = cash(g);
  const rev = review(g);
  expect(rev).toMatchObject({ episodeCount: 26,
    retainedEpisodeCount: 24, archivedEpisodeCount: 2,
    completedCount: 26, interruptedCount: 0,
    totalCny: 800000, count: 27, totalAdvancedDays: 186 });
  expect(rev.episodeArchive).toMatchObject({ count: 2, totalCny: 60000,
    advancedDays: 14, boostCount: 2, completedCount: 2 });
  expect(rev.episodeArchive.text).toContain('更早的 2 轮赶信誉已经收进累计里');
  expect(rev.episodeArchive.text).toContain('一共花了 ¥60,000');
  expect(rev.episodeArchive.text).toContain('一共提前了 14 天');
  // 留下的第一轮接着归档编号，不从 1 重号
  expect(rev.episodes[0]).toMatchObject({ roundNo: 3, startDay: 30 });
  expect(rev.latest).toMatchObject({ roundNo: 26, startDay: 260 });
  expect(rev.earlier[rev.earlier.length - 1].summaryText)
    .toContain('第 3 轮：2026年6月2日');
  // 归档轮次的活动不冒充早先活动重复算，只有真早先那一笔
  expect(rev.legacy).toMatchObject({ count: 1, totalCny: 20000,
    advancedDays: 4 });
  const html = ev(g, 'overseasHTML()');
  expect(html).toContain('前面几轮赶信誉，点开回头看');
  expect(html).toContain('更早的 2 轮赶信誉已经收进累计里');
  expect(html).toContain('第 3 轮：2026年6月2日');
  // 只读不落键不动现金
  review(g); ev(g, 'overseasHTML()');
  expect(snap(g)).toBe(s0);
  expect(cash(g)).toBe(cash0);

  // 存档往返 + 再次自愈：归档不重复折、不丢
  const g2 = overseasGame();
  ev(g2, `GAME.state.overseas = JSON.parse(${JSON.stringify(s0)});`);
  expect(ev(g2, 'overseasRestore()')).toBe(true);
  expect(review(g2)).toMatchObject({ episodeCount: 26,
    archivedEpisodeCount: 2, totalAdvancedDays: 186 });
  expect(store(g2).debtReputationBoosts.episodeArchive.count).toBe(2);
  expect(store(g2).debtReputationBoosts.episodes).toHaveLength(24);
});

test('动手做活动挤出第 25 轮：最旧一轮当场折进归档', () => {
  const g = overseasGame();
  injectOverseas(g, { debt: 100000, pocket: 50000,
    tranches: [{ day: 124, amountCny: 100000 }] });
  const full = J(g, `GAME.mut.overseas.injectDebtCapital('ov-store-1')`);
  expect(full).toMatchObject({ ok: true, cleared: true,
    recoveryFullDay: 235 });
  const episodes = Array.from({ length: 24 }, (_, i) => episode(10 + i * 7));
  ev(g, `GAME.state.overseas.stores[0].debtReputationBoosts = {
    totalCny: 720000, count: 24, lastDayByKind: {},
    records: [], episodes: ${JSON.stringify(episodes)} };`);
  const r = J(g, `GAME.mut.overseas.boostReputation('ov-store-1', 'charity')`);
  expect(r.ok).toBe(true);
  const st = store(g);
  expect(st.debtReputationBoosts.episodes).toHaveLength(24);
  expect(st.debtReputationBoosts.episodeArchive).toMatchObject({
    count: 1, totalCny: 30000, advancedDays: 7, completedCount: 1,
    firstStartDay: 10, lastStartDay: 10 });
  expect(st.debtReputationBoosts.totalCny).toBe(750000);
  const rev = review(g);
  expect(rev).toMatchObject({ episodeCount: 25,
    retainedEpisodeCount: 24, archivedEpisodeCount: 1,
    totalAdvancedDays: 24 * 7 + 7 });
  expect(rev.latest.roundNo).toBe(25);
  expect(rev.legacy).toBeNull();
  // 这一回只涨了一笔分，来历没挤过就不落归档键
  expect(ev(g, `'historyArchive' in GAME.state.overseas.stores[0].localStanding`))
    .toBe(false);
});

test('没挤过的店做活动不落归档键，旧累计不反推轮数', () => {
  const g = overseasGame();
  injectOverseas(g);
  ev(g, `GAME.state.overseas.stores[0].debtReputationBoosts =
    { totalCny: 80000, count: 3, lastDayByKind: { charity: 200 },
      records: [{ day: 200, kind: 'charity', amountCny: 30000,
        advanceDays: 7 }],
      episodes: [${JSON.stringify(episode(200))}] };`);
  expect(ev(g, 'overseasRestore()')).toBe(true);
  expect(ev(g, `'episodeArchive' in GAME.state.overseas.stores[0].debtReputationBoosts`))
    .toBe(false);
  const rev = review(g);
  // 累计 ¥80,000/3 回照旧，归档为空，不拿累计反推挤掉过几轮
  expect(rev).toMatchObject({ episodeCount: 1, archivedEpisodeCount: 0,
    episodeArchive: null, totalCny: 80000, count: 3 });
  expect(rev.latest.roundNo).toBe(1);
});

test('旧档 65 笔来历自愈：留 60 笔、最早 5 笔折进归档，走势接着算', () => {
  const g = overseasGame();
  injectOverseas(g);
  const history = Array.from({ length: 65 }, (_, i) => ({
    day: 100 + i, kind: i % 2 ? 'debt' : 'charity',
    label: i % 2 ? '欠账拖久了，本地人心里记了一笔' : '做了本地公益投入',
    delta: i % 2 ? -1 : 1, scoreAfter: i % 2 ? 50 : 51,
  }));
  ev(g, `GAME.state.overseas.stores[0].localStanding =
    { score: 51, updatedDay: 164, history: ${JSON.stringify(history)} };`);
  expect(ev(g, 'overseasRestore()')).toBe(true);
  const st = store(g);
  expect(st.localStanding.history).toHaveLength(60);
  expect(st.localStanding.historyArchive).toMatchObject({
    count: 5, netDelta: 1, gainPoints: 3, dropPoints: 2,
    firstDay: 100, lastDay: 104, lastScoreAfter: 51,
    peakScore: 51, troughScore: 50 });

  const s0 = snap(g);
  const view = standing(g); // 第 214 天，久不维护回落 1 分到 50
  expect(view).toMatchObject({ score: 50, archivedHistoryCount: 5,
    retainedHistoryCount: 60 });
  expect(view.historyArchive).toMatchObject({ count: 5, netDelta: 1,
    gainPoints: 3, dropPoints: 2, peakScore: 51, troughScore: 50 });
  expect(view.historyArchive.text).toContain('更早的 5 笔涨跌已经收进累计里');
  expect(view.historyArchive.text).toContain('净涨 1 分');
  expect(view.trend.points).toHaveLength(61); // 留下 60 笔 + 眼下回落 1 点
  expect(view.trend.peakScore).toBe(51);
  expect(view.trend.troughScore).toBe(50);
  expect(view.trend.text).toContain('更早的 5 笔涨跌已经收进累计里');
  const html = ev(g, 'overseasHTML()');
  expect(html).toContain('更早 5 笔收在累计里');
  expect(html).toContain('更早的 5 笔涨跌已经收进累计里');
  expect(snap(g)).toBe(s0); // 只读现算不改存档

  // 往返后再自愈不重复折
  const g2 = overseasGame();
  ev(g2, `GAME.state.overseas = JSON.parse(${JSON.stringify(s0)});`);
  expect(ev(g2, 'overseasRestore()')).toBe(true);
  expect(standing(g2)).toMatchObject({ archivedHistoryCount: 5,
    retainedHistoryCount: 60 });
  expect(store(g2).localStanding.history).toHaveLength(60);
});

test('新涨一笔挤出第 61 笔来历：当场折进归档，旧归档接着折', () => {
  const g = overseasGame();
  injectOverseas(g);
  const history = Array.from({ length: 60 }, (_, i) => ({
    day: 154 + i, kind: 'charity', label: '做了本地公益投入',
    delta: 0, scoreAfter: 50,
  }));
  ev(g, `GAME.state.overseas.stores[0].localStanding = {
    score: 50, updatedDay: 213,
    history: ${JSON.stringify(history)},
    historyArchive: { count: 2, netDelta: 3, gainPoints: 5,
      dropPoints: 2, firstDay: 100, lastDay: 120, lastScoreAfter: 53,
      peakScore: 55, troughScore: 48 } };`);
  ev(g, `_ovStandingApply(GAME.state.overseas.stores[0], 214, 10,
    'charity', '做了本地公益投入', true);`);
  const st = store(g);
  expect(st.localStanding.history).toHaveLength(60);
  expect(st.localStanding.score).toBe(60);
  // 旧归档 2 笔 + 新挤出的 1 笔，净涨跌与最高分接着算不丢
  expect(st.localStanding.historyArchive).toMatchObject({
    count: 3, netDelta: 3, gainPoints: 5, dropPoints: 2,
    firstDay: 100, lastDay: 154, peakScore: 55, troughScore: 48 });
  expect(standing(g)).toMatchObject({ score: 60,
    archivedHistoryCount: 3, retainedHistoryCount: 60 });
});
