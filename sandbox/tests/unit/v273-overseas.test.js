/* twin v2.73 · 海外合并导出扩围，历史关店纳入：
 * 早先关了、已经移入 storeHistory 留档的那几家也
 * 进几家合起来抄的那一份，排在现有几家前面，逐店
 * 分段带店名/市场/状态（已关店明示，关店日子记下
 * 的写明、没记下的标暂无不反推）；每家行数与单店
 * 导出逐行对平（单店按店号也能抄到留档那家，只
 * 读）。还没收进累计的留档店占一行/一段明说空
 * 着，不跳过；同店号与现有几家重了的只抄现有那
 * 家，不双计；一家都没有时只有表头并明示。只读：
 * 不扣钱、不改档、不落新键；存不了明说、整段复制
 * 退路。加载同 v272。 */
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
function makeStore(id, storeNo, marketId, boosts, extra = {}) {
  return { id, storeNo, marketId, status: 'open', openedDay: 100,
    openCost: 150000, rentMonth: 98000, laborMonth: 26000,
    debtCny: 0, debtTranches: [], receivableCny: 0,
    lastSettledDay: 214, regionSetupAllocCny: 0, workingCashCny: 0,
    advanceOutstandingCny: 0, advanceGivenCny: 0,
    advanceRecalledCny: 0, advanceAutoRepaidCny: 0,
    advanceRecords: [], localSupply: null, ledger: [],
    totals: { days: 64, revenueCny: 2600000, costCny: 1300000,
      netCny: 1300000, cashDeltaCny: 1300000 },
    debtReputationBoosts: boosts, ...extra };
}
function inject(g, stores, storeHistory, prep) {
  const o = { stores, storeHistory, supplies: [],
    prep: prep === undefined
      ? { marketId: 'singapore', status: 'ready', spent: 800000,
          openedStoreId: stores[0] && stores[0].id, history: [] }
      : prep,
    prepHistory: [], store: null, supply: null, log: [],
    lastTickDay: 214, seq: 3 };
  ev(g, `GAME.state.overseas = ${JSON.stringify(o)};`);
  expect(ev(g, 'overseasRestore()')).toBe(true);
}
const boostsOf = (eps, extra = {}) => ({
  totalCny: eps.length * 30000, count: eps.length,
  lastDayByKind: {}, records: [], episodes: eps, ...extra });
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
/* 合并表格里某家店的行，去掉多出的市场列后应与单店逐行一致。 */
const rowsOf = (rows, label) => rows.slice(1)
  .filter(r => r[0] === label)
  .map(r => [r[0], ...r.slice(2)]);

test('历史关店纳入合并：排在前面逐店分段，行数与单店逐行对平', () => {
  const g = overseasGame();
  inject(g, [
    // 现有吉隆坡第3家店正在营业，还没收进累计
    makeStore('ov-store-3', 3, 'kualalumpur',
      boostsOf([episode(100), episode(200)])),
  ], [
    // 早先新加坡首店已关店留档，关店日子记下了
    makeStore('ov-store-1', 1, 'singapore',
      boostsOf(Array.from({ length: 30 }, (_, i) => episode(10 + i * 10))),
      { status: 'closed', closedDay: 180 }),
    // 早先曼谷第2家店已关店留档，关店日子没记下，
    // 归档也是旧样子没记下逐轮日子
    makeStore('ov-store-2', 2, 'bangkok',
      boostsOf([episode(200)], { totalCny: 90000, count: 3,
        episodeArchive: { count: 2, totalCny: 60000, advancedDays: 14,
          boostCount: 2, completedCount: 2, interruptedCount: 0,
          unfinishedCount: 0, firstStartDay: 10, lastStartDay: 20,
          coveredBoosts: [] } }),
      { status: 'closed' }),
  ], { marketId: 'sydney', ordinal: 4, status: 'ready',
    spent: 800000, openedStoreId: null, history: [] });
  const s0 = snap(g), cash0 = cash(g);

  const csv = allCsv(g);
  expect(csv).toMatchObject({ ok: true, format: 'csv', storeCount: 3,
    segmentCount: 4, unopenedCount: 1, emptyCount: 2,
    historyCount: 2, count: 8, archiveRowCount: 9, rowCount: 11 });
  expect(csv.stores.map(s => [s.storeLabel, s.marketName, s.statusText,
    s.history, s.closedDay, s.count, s.archiveRowCount])).toEqual([
    ['新加坡首店', '新加坡', '已经关店，账留档，2026年10月30日关店',
      true, 180, 6, 7],
    ['曼谷第2家店', '曼谷', '已经关店，账留档，关店日子暂无',
      true, null, 2, 2],
    ['吉隆坡第3家店', '吉隆坡', '正在营业', false, null, 0, 0],
    ['悉尼第4家店', '悉尼', '筹备完成，待择日开业',
      false, null, 0, 0]]);
  const rows = parseCsv(csv.content);
  expect(rows).toHaveLength(12); // 表头 + 9 归档行 + 空店行 + 未开业行
  rows.forEach(r => expect(r).toHaveLength(17));
  // 早先的排前面，逐店分段；每家去掉市场列后与单店逐行一致
  expect(rows[1][0]).toBe('新加坡首店');
  expect(rows[1][1]).toBe('新加坡');
  expect(rowsOf(rows, '新加坡首店'))
    .toEqual(parseCsv(oneCsv(g, 'ov-store-1').content).slice(1));
  expect(rowsOf(rows, '曼谷第2家店'))
    .toEqual(parseCsv(oneCsv(g, 'ov-store-2').content).slice(1));
  expect(rowsOf(rows, '吉隆坡第3家店')).toHaveLength(1);
  // 单店按店号抄留档那家，数与合并里那段对平
  expect(oneCsv(g, 'ov-store-1')).toMatchObject(
    { ok: true, count: 6, rowCount: 7, storeLabel: '新加坡首店' });
  // 没记下日子的占位明说暂无，不跳过不反推
  const unknownRow = rows[8];
  expect(unknownRow[0]).toBe('曼谷第2家店');
  expect(unknownRow[2]).toBe('早先没记下日子的');
  expect(unknownRow.slice(4, 7)).toEqual(['暂无', '暂无', '']);
  expect(unknownRow[16]).toContain('不拿现在的样子往回推');
  expect(csv.note).toContain('共 8 轮');
  expect(csv.note).toContain('早先关了留档的 2 家也算在里面');
  expect(csv.note).toContain('记录本身不动');

  const txt = allText(g).content;
  expect(txt).toContain(
    '海外店赶信誉收进累计的明细（共 4 家、合起来 8 轮）');
  expect(txt).toContain(
    '新加坡首店（新加坡，已经关店，账留档，2026年10月30日关店）' +
    '赶信誉收进累计的明细（共 6 轮）');
  expect(txt).toContain(
    '曼谷第2家店（曼谷，已经关店，账留档，关店日子暂无）' +
    '赶信誉收进累计的明细（共 2 轮）');
  expect(txt).toContain('另有 2 轮是早先收进来的');

  // 界面入口逐家列明，早先留档的算在里面、已关店写明
  const html = ev(g, 'overseasHTML()');
  expect(html).toContain('4家海外店的归档明细合起来带走');
  expect(html).toContain(
    '新加坡首店（新加坡，已经关店，账留档，2026年10月30日关店）');
  expect(html).toContain(
    '曼谷第2家店（曼谷，已经关店，账留档，关店日子暂无）');
  expect(html).toContain('早先关了留档的 2 家也算在里面，已关店的逐家写明');
  expect(html).toContain('下载几家店归档明细（表格）');
  expect(html).toContain('导出几家店归档明细（文字）');

  expect(snap(g)).toBe(s0);
  expect(cash(g)).toBe(cash0);
});

test('空档与只剩留档一家：只有表头明示，留档空店占一行，入口照摆', () => {
  const g = createGame();
  load(g, 'overseas.js');
  const cash0 = cash(g);
  const csv = allCsv(g);
  expect(csv).toMatchObject({ ok: true, storeCount: 0, segmentCount: 0,
    historyCount: 0, count: 0, rowCount: 0, archiveRowCount: 0 });
  expect(csv.content.split('\n')).toHaveLength(1); // 只有表头
  expect(csv.note).toContain('早先也没有关了留档的海外店');
  expect(csv.note).toContain('只有表头');
  expect(allText(g).content).toContain('这份是空的');
  expect(ev(g, `'overseas' in GAME.state`)).toBe(false);
  expect(cash(g)).toBe(cash0);
  expect(ev(g, 'overseasHTML()')).not.toContain('几家店归档明细');

  // 只剩早先留档的一家、还没收进累计、关店日子没记下：
  // 合并里占一行明说空着，界面入口照摆，单店也抄得到
  const g2 = overseasGame();
  inject(g2, [], [
    makeStore('ov-store-1', 1, 'singapore', boostsOf([episode(100)]),
      { status: 'closed' }),
  ], null);
  const s0 = snap(g2), cash2 = cash(g2);
  const csv2 = allCsv(g2);
  expect(csv2).toMatchObject({ ok: true, storeCount: 1,
    segmentCount: 1, historyCount: 1, emptyCount: 1,
    count: 0, archiveRowCount: 0, rowCount: 1 });
  const rows2 = parseCsv(csv2.content);
  expect(rows2).toHaveLength(2); // 表头 + 留档空店行
  expect(rows2[1].slice(0, 4)).toEqual(
    ['新加坡首店', '新加坡', '还没有收进累计', '暂无']);
  expect(rows2[1][16]).toContain('这家店早先已经关了，账留档');
  expect(rows2[1][16]).toContain('关店日子暂无');
  expect(rows2[1][16]).toContain('这一段是空的');
  expect(csv2.note).toContain('早先关了留档的 1 家也算在里面');
  expect(allText(g2).content).toContain(
    '新加坡首店（新加坡，已经关店，账留档，关店日子暂无）');
  expect(oneCsv(g2, 'ov-store-1')).toMatchObject(
    { ok: true, count: 0, rowCount: 0 });
  const html2 = ev(g2, 'overseasHTML()');
  expect(html2).toContain('早先关了的海外店归档明细带走');
  expect(html2).toContain('下载几家店归档明细（表格）');
  expect(snap(g2)).toBe(s0);
  expect(cash(g2)).toBe(cash2);
});

test('移入历史前后行数不变、重号不双计、存不了整段复制退路', () => {
  const g = overseasGame();
  inject(g, [
    makeStore('ov-store-1', 1, 'singapore',
      boostsOf(Array.from({ length: 30 }, (_, i) => episode(10 + i * 10))),
      { status: 'closed', closedDay: 200 }),
    makeStore('ov-store-2', 2, 'bangkok', boostsOf([])),
  ], []);
  const before = allCsv(g);
  expect(before).toMatchObject({ segmentCount: 2, historyCount: 0,
    count: 6, archiveRowCount: 7, rowCount: 8 });
  const rowsBefore = rowsOf(parseCsv(before.content), '新加坡首店');

  // 照重新筹备时的做法：关了的旧店整家移入历史留档
  ev(g, `GAME.state.overseas.storeHistory.push(
      GAME.state.overseas.stores[0]);
    GAME.state.overseas.stores =
      GAME.state.overseas.stores.slice(1);
    GAME.state.overseas.store = GAME.state.overseas.stores[0];`);
  const s0 = snap(g), cash0 = cash(g);
  const after = allCsv(g);
  expect(after).toMatchObject({ segmentCount: 2, historyCount: 1,
    count: 6, archiveRowCount: 7, rowCount: 8 });
  expect(rowsOf(parseCsv(after.content), '新加坡首店'))
    .toEqual(rowsBefore);
  expect(after.stores[0]).toMatchObject({ storeLabel: '新加坡首店',
    history: true, closedDay: 200,
    statusText: '已经关店，账留档，2026年11月19日关店' });

  // 存成文件的样子与存不了退路：回话明示留档的算在里面
  const file = J(g, `overseasStoresArchiveDownloadFile('csv', '2026-12-14')`);
  expect(file).toMatchObject({ ok: true, historyCount: 1, count: 6,
    rowCount: 8, filename: '海外店-赶信誉归档明细-2026-12-14.csv' });
  expect(file.content.slice(1)).toBe(after.content);
  expect(file.note).toContain('早先关了留档的 1 家也算在里面');
  const fail = J(g, `overseasDownloadStoresArchive('csv')`);
  expect(fail.ok).toBe(false);
  expect(fail.reason).toContain('存不了文件');
  expect(fail.reason).toContain('整段复制留底');
  expect(fail.reason).toContain('记录本身不动');
  expect(fail).toMatchObject({ segmentCount: 2, historyCount: 1,
    count: 6, rowCount: 8 });
  expect(snap(g)).toBe(s0);
  expect(cash(g)).toBe(cash0);

  // 同店号在留档与现有几家里都有：只抄现有那家，不双计
  const g2 = overseasGame();
  inject(g2, [
    makeStore('ov-store-1', 1, 'singapore',
      boostsOf(Array.from({ length: 30 }, (_, i) => episode(10 + i * 10)))),
  ], [
    makeStore('ov-store-1', 1, 'singapore',
      boostsOf(Array.from({ length: 30 }, (_, i) => episode(10 + i * 10))),
      { status: 'closed', closedDay: 150 }),
  ]);
  expect(allCsv(g2)).toMatchObject({ segmentCount: 1, historyCount: 0,
    count: 6, archiveRowCount: 7, rowCount: 7 });
});
