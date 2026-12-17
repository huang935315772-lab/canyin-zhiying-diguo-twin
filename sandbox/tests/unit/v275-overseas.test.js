/* twin v2.75 · 海外留档上限与历史店本地口碑自愈：
 * 整家留档只留最近 12 家，更早的合起来留底（逐家一行
 * 店名/市场/关店日子/关键数，最近 48 家；再早只剩合
 * 起来的关键数），界面与合并明细明说，不静默丢，店号
 * 不重号，导出轮数逐家对平、单店按店号抄得到留底那
 * 一行。历史店口碑字段缺失/损坏（NaN、越界、非数）
 * 自愈：越界收回界内标已修正，分数本身对不上标暂无
 * 按中性收、不编精确数，没记下的标暂无不补键；合并
 * 导出与归档列表不崩。旧档兼容、开局零变化。加载同
 * v273。 */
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
const snap = g => ev(g, 'JSON.stringify(GAME.state.overseas)');

function overseasGame(cashYuan = 5000000) {
  const g = createGame(); // 开局第 214 天
  load(g, 'overseas.js');
  ev(g, `GAME.state.money.cash = ${cashYuan}; GAME.state.money.loan = 0;`);
  return g;
}
const episode = (startDay) => ({
  id: `ep-${startDay}-1`, startDay, fromBand: 1, reason: 'cleared',
  snapshotKnown: true, originalFullDay: startDay + 14,
  currentFullDay: startDay + 7, totalCny: 30000, advancedDays: 7,
  boostCount: 1, completedDay: startDay + 7, interruptedDay: null,
  boosts: [{ day: startDay, kind: 'charity', amountCny: 30000,
    advanceDays: 7, bandBefore: 1, bandAfter: 0 }],
});
const boosts30 = () => ({
  totalCny: 900000, count: 30, lastDayByKind: {}, records: [],
  episodes: Array.from({ length: 30 }, (_, i) => episode(10 + i * 5)),
});
const MARKETS = ['singapore', 'bangkok', 'kualalumpur', 'sydney'];
function makeStore(no, extra = {}) {
  return { id: `ov-store-${no}`, storeNo: no,
    marketId: MARKETS[(no - 1) % 4], status: 'closed',
    openedDay: 10 + no, closedDay: 100 + no,
    openCost: 150000, rentMonth: 98000, laborMonth: 26000,
    debtCny: no * 1000, debtTranches: [], receivableCny: 0,
    lastSettledDay: 100 + no, regionSetupAllocCny: 0,
    workingCashCny: 0, advanceOutstandingCny: 0,
    advanceGivenCny: 0, advanceRecalledCny: 0,
    advanceAutoRepaidCny: 0, advanceRecords: [],
    localSupply: null, ledger: [],
    totals: { days: 10, revenueCny: 100000, costCny: 60000,
      netCny: 40000, cashDeltaCny: 40000 },
    debtReputationBoosts: boosts30(), ...extra };
}
function inject(g, stores, storeHistory, extra = {}) {
  const o = { stores, storeHistory, supplies: [], prep: null,
    prepHistory: [], store: stores[0] || null, supply: null,
    log: [], lastTickDay: 214, seq: 3, ...extra };
  ev(g, `GAME.state.overseas = ${JSON.stringify(o)};`);
}
const allCsv = g => J(g, `overseasStoresArchiveExport('csv')`);
const allText = g => J(g, `overseasStoresArchiveExport('text')`);
const oneCsv = (g, id) => J(g, `overseasStoreArchiveExport('${id}', 'csv')`);
function parseCsv(content) {
  const rows = [];
  let row = [], cell = '', quoted = false;
  for (let i = 0; i < content.length; i++) {
    const ch = content[i];
    if (quoted) {
      if (ch === '"') {
        if (content[i + 1] === '"') { cell += '"'; i++; }
        else quoted = false;
      } else cell += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === ',') { row.push(cell); cell = ''; }
    else if (ch === '\n') { row.push(cell); rows.push(row); row = []; cell = ''; }
    else cell += ch;
  }
  row.push(cell); rows.push(row);
  return rows;
}
const rowsOf = (rows, label) => rows.slice(1)
  .filter(r => r[0] === label)
  .map(r => [r[0], ...r.slice(2)]);

test('留档上限：整家只留最近12家，更早合起来留底，导出逐家对平', () => {
  const g = overseasGame();
  const history = Array.from({ length: 15 }, (_, i) => makeStore(i + 1));
  history[0].localStanding = { score: 72, updatedDay: 101, history: [] };
  history[1].localStanding = { score: 150, updatedDay: 102, history: [] };
  history[2].localStanding = { score: 'x', updatedDay: 103, history: [] };
  history[14].localStanding = { score: -5, updatedDay: 115, history: [] };
  inject(g, [makeStore(16, { status: 'open', closedDay: null })], history);
  expect(ev(g, 'overseasRestore()')).toBe(true);

  // 整家留档最近 12 家（第4..15家），最早 3 家合起来留底逐家一行
  const st = J(g, 'GAME.state.overseas');
  expect(st.storeHistory.map(s => s.storeNo))
    .toEqual([4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15]);
  expect(st.storeHistorySummary.entries.map(e =>
    [e.storeNo, e.label, e.marketName, e.closedDay,
     e.totals.days, e.totals.netCny, e.debtCny,
     e.archiveCount, e.archiveTotalCny, e.standingStatus,
     e.standingScore])).toEqual([
    [1, '新加坡首店', '新加坡', 101, 10, 40000, 1000, 6, 180000, 'known', 72],
    [2, '曼谷第2家店', '曼谷', 102, 10, 40000, 2000, 6, 180000, 'corrected', 100],
    [3, '吉隆坡第3家店', '吉隆坡', 103, 10, 40000, 3000, 6, 180000, 'unknown', null],
  ]);
  expect(st.storeHistorySummary.older.count).toBe(0);
  // 留下来的历史店口碑越界也收好标注
  expect(st.storeHistory[11].localStanding)
    .toMatchObject({ score: 0, healed: 'corrected' });

  const ov = J(g, 'overseasOverview()');
  expect(ov).toMatchObject({ storeHistoryCount: 12,
    storeHistoryCap: 12, storeHistoryTotalCount: 15 });
  expect(ov.storeHistorySummary).toMatchObject({ count: 3,
    entryCount: 3, olderCount: 0, archiveCount: 18,
    archiveTotalCny: 540000, standingUnknownCount: 1,
    standingCorrectedCount: 1 });
  expect(ov.storeHistorySummary.totals)
    .toMatchObject({ days: 30, revenueCny: 300000, netCny: 120000 });
  expect(ov.storeHistorySummary.text).toContain('合起来留底');

  // 界面明示上限与合起来留底、口碑对不上几家
  const html = ev(g, 'overseasHTML()');
  expect(html).toContain('整家账只留最近 12 家');
  expect(html).toContain('更早关了的 3 家整家账没再逐家留着，已经合起来留底');
  expect(html).toContain('不会悄悄没掉');
  expect(html).toContain('新加坡首店（新加坡，已经关店，更早合起来留底，2026年8月12日关店）');
  expect(html).toContain('有 3 家早先留档的店，本地口碑分记下的对不上');

  // 合并导出：留底 3 家算在里面，轮数逐家加总对平
  const s0 = snap(g), cash0 = cash(g);
  const csv = allCsv(g);
  expect(csv).toMatchObject({ ok: true, storeCount: 16,
    segmentCount: 16, historyCount: 15, summaryCount: 3,
    standingIssueCount: 3, count: 96 });
  expect(csv.stores.reduce((a, s) => a + s.count, 0)).toBe(csv.count);
  expect(csv.stores.slice(0, 3).map(s =>
    [s.storeLabel, s.summary, s.count, s.standingStatus])).toEqual([
    ['新加坡首店', true, 6, 'known'],
    ['曼谷第2家店', true, 6, 'corrected'],
    ['吉隆坡第3家店', true, 6, 'unknown'],
  ]);
  expect(csv.note).toContain('更早关了的 3 家整家账没再逐家留着，已经合起来留底');
  expect(csv.note).toContain('有 3 家早先留档的店本地口碑分对不上');
  const rows = parseCsv(csv.content);
  rows.forEach(r => expect(r).toHaveLength(17));
  // 留底那一行与单店按店号抄到的逐行一致（去掉市场列）
  expect(rowsOf(rows, '曼谷第2家店'))
    .toEqual(parseCsv(oneCsv(g, 'ov-store-2').content).slice(1));
  const one = oneCsv(g, 'ov-store-2');
  expect(one).toMatchObject({ ok: true, summary: true, count: 6,
    rowCount: 1, standingStatus: 'corrected', standingScore: 100 });
  expect(one.note).toContain('整家账已经合起来留底');
  expect(one.content).toContain('本地口碑分已修正为 100 分');
  expect(one.content).toContain('2026年8月13日关店');
  // 文字版同样明说
  const txt = allText(g).content;
  expect(txt).toContain('共 16 家、合起来 96 轮');
  expect(txt).toContain('整家账没再逐家留着，只剩这一行关键数');
  expect(txt).toContain('本地口碑分暂无');
  // 口碑出口查留底那家：暂无不编精确数
  const standing3 = J(g, `overseasStoreStanding('ov-store-3')`);
  expect(standing3).toMatchObject({ available: true, summary: true,
    standingStatus: 'unknown', recordedScore: null });
  expect(standing3.text).toContain('本地口碑分暂无');
  expect(standing3.text).toContain('不拿编的分数顶替');
  // 存文件与存不了退路都明说留底
  const file = J(g, `overseasStoresArchiveDownloadFile('csv', '2026-12-14')`);
  expect(file).toMatchObject({ summaryCount: 3, count: 96 });
  expect(file.note).toContain('已经合起来留底');
  const fail = J(g, `overseasDownloadStoresArchive('csv')`);
  expect(fail.ok).toBe(false);
  expect(fail.reason).toContain('整段复制留底');
  expect(fail.reason).toContain('已经合起来留底');
  expect(snap(g)).toBe(s0);
  expect(cash(g)).toBe(cash0);
});

test('历史店口碑自愈：NaN/越界/非数/缺日子收好标注，导出列表不崩', () => {
  const g = overseasGame();
  const history = [
    makeStore(1, { localStanding: { score: 72, updatedDay: 101, history: [] } }),
    makeStore(2, { localStanding: { score: 150, updatedDay: 102, history: [] } }),
    makeStore(3, { localStanding: { score: -5, updatedDay: 103, history: [] } }),
    makeStore(4, { localStanding: { score: '72', updatedDay: 104, history: [] } }),
    makeStore(5, { localStanding: { score: 66, history: [] } }),
    makeStore(6, { localStanding: 'bad' }),
    makeStore(7), // 没记下分数
    makeStore(8, { localStanding: { score: 70, updatedDay: 108,
      history: [{ day: 100, kind: 'charity', label: 'x', delta: 10, scoreAfter: 999 },
        { day: 'x', kind: 'charity', delta: 1, scoreAfter: 71 }, null] } }),
  ];
  inject(g, [], history);
  ev(g, `GAME.state.overseas.storeHistory[0].localStanding.score = NaN;
    GAME.state.overseas.storeHistory[3].localStanding.score = Infinity;`);
  // 自愈前导出与列表也不崩、照判定标注，且只读不动记录
  const sPre = snap(g);
  const pre = allCsv(g);
  expect(pre.ok).toBe(true);
  expect(pre.standingIssueCount).toBe(7); // 除没记下的第7家
  expect(pre.note).toContain('本地口碑分对不上');
  expect(ev(g, 'overseasHTML()')).toContain('本地口碑分记下的对不上');
  expect(snap(g)).toBe(sPre);

  expect(ev(g, 'overseasRestore()')).toBe(true);
  const st = J(g, 'GAME.state.overseas');
  expect(st.storeHistory).toHaveLength(8); // 没超上限不折叠
  expect('storeHistorySummary' in st).toBe(false);
  const ls = st.storeHistory.map(s => s.localStanding || null);
  expect(ls[0]).toMatchObject({ score: 50, healed: 'unknown' });
  expect(ls[1]).toMatchObject({ score: 100, healed: 'corrected' });
  expect(ls[2]).toMatchObject({ score: 0, healed: 'corrected' });
  expect(ls[3]).toMatchObject({ score: 50, healed: 'unknown' });
  expect(ls[4]).toMatchObject({ score: 66, updatedDay: 105, healed: 'corrected' });
  expect(ls[5]).toMatchObject({ score: 50, healed: 'unknown' });
  expect(ls[6]).toBeNull(); // 没记下不补键
  expect(ls[7].score).toBe(70);
  expect(ls[7].healed).toBe('corrected');
  expect(ls[7].history).toHaveLength(1);
  expect(ls[7].history[0].scoreAfter).toBe(100);

  const csv = allCsv(g);
  expect(csv.stores.map(s => s.standingStatus)).toEqual(
    ['unknown', 'corrected', 'corrected', 'unknown',
     'corrected', 'unknown', 'none', 'corrected']);
  expect(csv.stores.map(s => s.standingScore)).toEqual(
    [null, 100, 0, null, 66, null, null, 70]);
  expect(csv.count).toBe(48); // 8 家各收进累计 6 轮，对平
  expect(csv.stores.reduce((a, s) => a + s.count, 0)).toBe(48);
  const txt = allText(g).content;
  expect(txt).toContain('本地口碑分暂无：早先记下的分数对不上');
  expect(txt).toContain('本地口碑分已修正为 100 分');
  // 单店与口碑出口标注一致
  expect(oneCsv(g, 'ov-store-1')).toMatchObject(
    { standingStatus: 'unknown', standingScore: null });
  expect(oneCsv(g, 'ov-store-1').note).toContain('本地口碑分暂无');
  const standing1 = J(g, `overseasStoreStanding('ov-store-1')`);
  expect(standing1).toMatchObject({ standingStatus: 'unknown',
    recordedScore: null, score: 50 });
  expect(standing1.text).toContain('不拿编的分数顶替');
  const standing7 = J(g, `overseasStoreStanding('ov-store-7')`);
  expect(standing7.standingStatus).toBe('none');
  // 再读档一遍样子不变（自愈幂等，标注不丢）
  const s1 = snap(g);
  expect(ev(g, 'overseasRestore()')).toBe(true);
  expect(snap(g)).toBe(s1);
});

test('留底行也加界：逐家一行最近48家，再早只剩合计数；店号不重号', () => {
  const g = overseasGame();
  const entries = Array.from({ length: 48 }, (_, i) => ({
    id: `ov-store-${i + 1}`, storeNo: i + 1,
    label: `新加坡第${i + 1}家店`, marketId: 'singapore',
    marketName: '新加坡', status: 'closed',
    openedDay: 10 + i, closedDay: 50 + i,
    totals: { days: 10, revenueCny: 100000, costCny: 60000,
      netCny: 40000, cashDeltaCny: 40000 },
    debtCny: 0, receivableCny: 0, boostTotalCny: 900000,
    boostCount: 30, episodeCount: 30, archiveCount: 6,
    archiveTotalCny: 180000, archiveAdvancedDays: 42,
    archiveBoostCount: 6, standingScore: null,
    standingStatus: 'none',
  }));
  const history = Array.from({ length: 13 }, (_, i) => makeStore(54 + i));
  inject(g, [], history, {
    storeHistorySummary: { entries, older: {
      count: 5, totals: { days: 50, revenueCny: 500000,
        costCny: 300000, netCny: 200000, cashDeltaCny: 200000 },
      totalsUnknownCount: 0, debtCny: 0, receivableCny: 0,
      boostTotalCny: 4500000, boostCount: 150, episodeCount: 150,
      archiveCount: 30, archiveTotalCny: 900000,
      archiveAdvancedDays: 210, archiveBoostCount: 30,
      earliestOpenedDay: 5, latestClosedDay: 40,
      unknownClosedDayCount: 0, standingUnknownCount: 1,
      standingCorrectedCount: 1, standingNoneCount: 3 } },
    research: { singapore: { status: 'done', startedDay: 100,
      doneDay: 130, cycle: 0, lastDoneDay: 130,
      report: { marketId: 'singapore' } } },
  });
  expect(ev(g, 'overseasRestore()')).toBe(true);
  const st = J(g, 'GAME.state.overseas');
  expect(st.storeHistory).toHaveLength(12);
  expect(st.storeHistorySummary.entries).toHaveLength(48);
  expect(st.storeHistorySummary.older.count).toBe(6);
  // 最早那行折进合计数，新折进来的第54家排在留底行最后
  expect(st.storeHistorySummary.entries[0].storeNo).toBe(2);
  expect(st.storeHistorySummary.entries[47].storeNo).toBe(54);
  expect(J(g, 'overseasOverview()').storeHistoryTotalCount).toBe(66);

  const csv = allCsv(g);
  expect(csv).toMatchObject({ summaryCount: 54, historyCount: 66,
    storeCount: 66, standingIssueCount: 2 });
  expect(csv.stores[0]).toMatchObject({
    storeLabel: '更早关了的 6 家店', summary: true,
    summaryStoreCount: 6, count: 36 });
  expect(csv.stores.reduce((a, s) => a + s.count, 0)).toBe(csv.count);
  expect(allText(g).content).toContain('逐家店名没再留，只剩合起来的关键数');
  const html = ev(g, 'overseasHTML()');
  expect(html).toContain('更早关了的 54 家');
  expect(html).toContain('其中最早的 6 家逐家店名没再留');

  // 重新筹备：店号把留底家数算在内接着数，不重号
  const res = J(g, `GAME.mut.overseas.startPrep('singapore')`);
  expect(res.ok).toBe(true);
  expect(J(g, 'GAME.state.overseas.prep.ordinal')).toBe(67);
  expect(ev(g, 'overseasHTML()')).toContain('新加坡第67家店');
});

test('旧档兼容与开局零变化：没超上限不落新键，空档照旧', () => {
  const g = createGame();
  load(g, 'overseas.js');
  const cash0 = cash(g);
  expect(ev(g, 'overseasRestore()')).toBe(false);
  expect(ev(g, `'overseas' in GAME.state`)).toBe(false);
  const csv = allCsv(g);
  expect(csv).toMatchObject({ ok: true, storeCount: 0,
    historyCount: 0, summaryCount: 0, standingIssueCount: 0,
    count: 0, rowCount: 0 });
  expect(csv.content.split('\n')).toHaveLength(1);
  expect(ev(g, 'overseasHTML()')).not.toContain('合起来留底');
  expect(J(g, 'overseasOverview()').storeHistorySummary).toBeNull();
  expect(cash(g)).toBe(cash0);

  // 早先留档 2 家、口碑正常：读档不落留底键，导出照旧对平
  const g2 = overseasGame();
  const history = [makeStore(1, {
      localStanding: { score: 72, updatedDay: 101, history: [] } }),
    makeStore(2)];
  inject(g2, [makeStore(3, { status: 'open', closedDay: null })], history);
  expect(ev(g2, 'overseasRestore()')).toBe(true);
  expect(ev(g2, `'storeHistorySummary' in GAME.state.overseas`)).toBe(false);
  const csv2 = allCsv(g2);
  expect(csv2).toMatchObject({ storeCount: 3, historyCount: 2,
    summaryCount: 0, standingIssueCount: 0, count: 18 });
  expect(csv2.note).not.toContain('合起来留底');
  expect(ev(g2, 'overseasHTML()')).not.toContain('整家账只留最近');
});

test('经营总览海外累计把合起来留底的算进去，不静默少算', () => {
  const g = createGame();
  load(g, 'databoard.js');
  load(g, 'overseas.js');
  ev(g, 'GAME.state.money.cash = 5000000; GAME.state.money.loan = 0;');
  const history = Array.from({ length: 15 }, (_, i) => makeStore(i + 1));
  inject(g, [makeStore(16, { status: 'open', closedDay: null })], history);
  expect(ev(g, 'overseasRestore()')).toBe(true);
  const sum = J(g, 'dbOverseasSummary()');
  expect(sum).toMatchObject({ hasStore: true, operatingCount: 1,
    closedCount: 15, summaryCount: 3 });
  // 16 家各经营 10 天、营收 10 万、净额 4 万，留底 3 家也在里面
  expect(sum.totals).toMatchObject({ days: 160,
    revenueCny: 1600000, netCny: 640000 });
  expect(sum.debtCny).toBe(136000); // 1..16 家欠账合计
});
