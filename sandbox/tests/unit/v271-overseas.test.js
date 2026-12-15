/* twin v2.71 · 海外归档明细存成文件：
 * 每家海外店收进累计的赶信誉明细可导出为表格（CSV，
 * 带防乱码头、逗号/引号/换行转义）与文字版，文件名
 * 带店名与游戏内日子；逐轮起止/走完作罢没走完/花费/
 * 提前天数/来客对照、更早合起来的一段（轮数/起止/
 * 总花费/总提前/各状态轮数/对照汇总）、早先没记下
 * 日子的几轮、全部轮次总数各列一行，数与归档只读
 * 出口对平。旧档没记下的标暂无不反推；空档只有表
 * 头并明示。只读导出：不扣钱、不改档、不落新键；
 * 存不了文件明说、请整段复制，记录不动。按店抄，
 * 与店卡逐店结构一致。加载同 v269。 */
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
function injectOverseas(g) {
  ev(g, `GAME.state.overseas = {
    stores: [{ id: 'ov-store-1', storeNo: 1, marketId: 'singapore',
      status: 'open', openedDay: 100, openCost: 150000,
      rentMonth: 98000, laborMonth: 26000,
      debtCny: 0, debtTranches: [],
      receivableCny: 0, lastSettledDay: 214, regionSetupAllocCny: 0,
      workingCashCny: 0, advanceOutstandingCny: 0,
      advanceGivenCny: 0, advanceRecalledCny: 0,
      advanceAutoRepaidCny: 0, advanceRecords: [], localSupply: null,
      ledger: [],
      totals: { days: 64, revenueCny: 2600000, costCny: 1300000,
        netCny: 1300000, cashDeltaCny: 1300000 } }],
    supplies: [],
    prep: { marketId: 'singapore', status: 'ready', spent: 800000,
      openedStoreId: 'ov-store-1', history: [] },
    prepHistory: [], store: null, supply: null, log: [],
    lastTickDay: 214, seq: 3 };`);
}
const review = g => J(g, `overseasStoreReputationReview('ov-store-1')`);
const snap = g => ev(g, 'JSON.stringify(GAME.state.overseas)');
const setBoosts = (g, boosts) => ev(g,
  `GAME.state.overseas.stores[0].debtReputationBoosts = ${JSON.stringify(boosts)};`);
const expCsv = g => J(g, `overseasStoreArchiveExport('ov-store-1', 'csv')`);
const expText = g => J(g, `overseasStoreArchiveExport('ov-store-1', 'text')`);
/* 简单一轮：第 s 天开始、第 s+7 天走完。 */
const episode = (startDay) => ({
  id: `ep-${startDay}-1`, startDay, fromBand: 1, reason: 'cleared',
  snapshotKnown: true, originalFullDay: startDay + 14,
  currentFullDay: startDay + 7, totalCny: 30000, advancedDays: 7,
  boostCount: 1, completedDay: startDay + 7, interruptedDay: null,
  boosts: [{ day: startDay, kind: 'charity', amountCny: 30000,
    advanceDays: 7, bandBefore: 1, bandAfter: 0 }],
});
const epInterrupted = (s) => ({
  id: `ep-${s}-stop`, startDay: s, fromBand: 2, reason: 'cleared',
  snapshotKnown: true, originalFullDay: s + 14, currentFullDay: s + 7,
  totalCny: 30000, advancedDays: 7, boostCount: 1,
  completedDay: null, interruptedDay: s + 3,
  boosts: [{ day: s, kind: 'charity', amountCny: 30000,
    advanceDays: 7, bandBefore: 2, bandAfter: 1 }],
});
const epUnfinished = (s) => ({
  id: `ep-${s}-open`, startDay: s, fromBand: 1, reason: 'cleared',
  snapshotKnown: true, originalFullDay: s + 14, currentFullDay: s + 7,
  totalCny: 30000, advancedDays: 7, boostCount: 1,
  completedDay: null, interruptedDay: null,
  boosts: [{ day: s, kind: 'charity', amountCny: 30000,
    advanceDays: 7, bandBefore: 1, bandAfter: 0 }],
});
/* 走完但当时没记下开始时的样子：对照暂无。 */
const epNoSnapshot = (s) => ({
  id: `ep-${s}-old`, startDay: s, fromBand: 1, reason: 'cleared',
  snapshotKnown: false, originalFullDay: null,
  currentFullDay: s + 7, totalCny: 15000, advancedDays: 3,
  boostCount: 1, completedDay: s + 7, interruptedDay: null,
  boosts: [{ day: s, kind: 'community', amountCny: 15000,
    advanceDays: 3, bandBefore: null, bandAfter: null }],
});
const retained24 = (from = 500) =>
  Array.from({ length: 24 }, (_, i) => episode(from + i * 10));
/* 把表格内容按引号规则拆回行列，验转义后列数不乱。 */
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

test('空档：还没海外店/还没收进累计，表格只有表头并明示，零变化不落键', () => {
  const g = createGame();
  load(g, 'overseas.js');
  const cash0 = cash(g);
  const csv = J(g, `overseasStoreArchiveExport(null, 'csv')`);
  expect(csv).toMatchObject({ ok: true, format: 'csv', count: 0,
    rowCount: 0, storeId: null });
  expect(csv.content.split('\n')).toHaveLength(1); // 只有表头
  expect(parseCsv(csv.content)[0]).toHaveLength(16);
  expect(csv.note).toContain('眼下还没有海外店');
  expect(csv.note).toContain('只有表头');
  const txt = J(g, `overseasStoreArchiveExport(null, 'text')`);
  expect(txt.content).toContain('这份是空的');
  expect(txt.note).toContain('是空的');
  expect(ev(g, `'overseas' in GAME.state`)).toBe(false);
  expect(cash(g)).toBe(cash0);
  expect(ev(g, 'overseasHTML()')).not.toContain('下载归档明细');

  // 有店、做过活动但还没挤进累计：同样只有表头，
  // 店卡明说眼下存出来只有表头，入口挂在回头看旁
  const g2 = overseasGame();
  injectOverseas(g2);
  setBoosts(g2, { totalCny: 60000, count: 2, lastDayByKind: {},
    records: [], episodes: [episode(100), episode(200)] });
  expect(ev(g2, 'overseasRestore()')).toBe(true);
  const s0 = snap(g2), cash2 = cash(g2);
  const csv2 = expCsv(g2);
  expect(csv2).toMatchObject({ ok: true, count: 0, rowCount: 0,
    storeLabel: '新加坡首店' });
  expect(csv2.content.split('\n')).toHaveLength(1);
  expect(csv2.note).toContain('还没有收进累计');
  expect(csv2.note).toContain('只有表头');
  expect(expText(g2).content).toContain('还没有收进累计');
  const html = ev(g2, 'overseasHTML()');
  expect(html).toContain('眼下存出来只有表头');
  expect(html).toContain(
    `GAME.mut.overseas.downloadStoreArchive('ov-store-1','csv')`);
  expect(html).toContain('下载归档明细（表格）');
  expect(html).toContain('下载归档明细（文字）');
  expect(html).toContain('导出归档明细（表格）');
  expect(snap(g2)).toBe(s0);
  expect(cash(g2)).toBe(cash2);
  expect(ev(g2,
    `'episodeArchive' in GAME.state.overseas.stores[0].debtReputationBoosts`))
    .toBe(false);
});

test('导出内容对平归档数据：逐轮48轮+总区间明细+全部总数，表格与文字一致', () => {
  const g = overseasGame();
  injectOverseas(g);
  const eps = Array.from({ length: 100 }, (_, i) => episode(10 + i * 10));
  setBoosts(g, { totalCny: 100 * 30000, count: 100, lastDayByKind: {},
    records: [], episodes: eps });
  expect(ev(g, 'overseasRestore()')).toBe(true);
  const view = review(g).episodeArchive;
  expect(view).toMatchObject({ count: 76, olderRangeCount: 28,
    rangeCount: 48 });
  const s0 = snap(g), cash0 = cash(g);

  const csv = expCsv(g);
  expect(csv).toMatchObject({ ok: true, count: 76, rowCount: 50,
    storeLabel: '新加坡首店',
    filename: '新加坡首店-赶信誉归档明细.csv' });
  const rows = parseCsv(csv.content);
  expect(rows).toHaveLength(51); // 表头 + 48 逐轮 + 总区间 + 全部
  rows.forEach(r => expect(r).toHaveLength(16));
  expect(rows[0]).toEqual(['店', '段', '第几轮', '开始日子', '结束日子',
    '原定回到平常日子', '这一轮怎么样', '花费（元）', '提前天数',
    '恢复一共多少天', '来客平均约少（%）', '少丢了多少天的平常来客',
    '要是不做活动一共要等多少天', '要是不做活动来客平均约少（%）',
    '要是不做活动会少丢多少天的平常来客', '说明']);
  // 逐轮第一行是第 29 轮（76 轮里最近 48 轮的头一轮）
  expect(rows[1].slice(0, 9)).toEqual(['新加坡首店', '逐轮', '29',
    '2027年2月17日', '2027年2月24日', '', '走完', '30000', '7']);
  expect(rows[1].slice(9, 15)).toEqual(['7', '0', '0', '14', '2.5', '0.35']);
  expect(rows[48].slice(0, 9)).toEqual(['新加坡首店', '逐轮', '76',
    '2028年6月1日', '2028年6月8日', '', '走完', '30000', '7']);
  // 更早合起来的一段：28 轮明细与只读出口对平
  const older = rows[49];
  expect(older[1]).toBe('更早合起来的一段');
  expect(older[2]).toBe('共 28 轮');
  expect(older[3]).toBe('2026年5月13日');
  expect(older[4]).toBe('2027年2月14日');
  expect(older[6]).toBe('走完 28 轮');
  expect(Number(older[7])).toBe(view.olderRange.totalCny);
  expect(Number(older[8])).toBe(view.olderRange.advancedDays);
  expect(Number(older[9])).toBe(view.olderRange.comparison.actualDays);
  expect(Number(older[10])).toBe(view.olderRange.comparison.actualShortfallPct);
  expect(Number(older[12])).toBe(view.olderRange.comparison.counterfactualDays);
  expect(Number(older[13])).toBe(
    view.olderRange.comparison.counterfactualShortfallPct);
  expect(older[15]).toContain('有 28 轮记下了来客对照');
  // 全部轮次总数行与只读出口对平，两笔数不混
  const total = rows[50];
  expect(total[1]).toBe('收进累计的全部轮次');
  expect(total[2]).toBe('共 76 轮');
  expect(total[3]).toBe('2026年5月13日');
  expect(total[4]).toBe('2028年6月8日');
  expect(total[6]).toBe('走完 76 轮');
  expect(Number(total[7])).toBe(view.totalCny);
  expect(Number(total[8])).toBe(view.advancedDays);
  expect(Number(total[9])).toBe(view.comparison.actualDays);
  expect(Number(total[11])).toBe(view.comparison.actualGuestDaysLost);
  expect(Number(total[14])).toBe(view.comparison.counterfactualGuestDaysLost);
  expect(total[15]).toContain('一共做了 76 回');
  expect(total[15]).toContain('有 76 轮记下了来客对照');
  // 逐轮花费合起来加总区间花费 = 全部总花费
  const roundSum = rows.slice(1, 49)
    .reduce((a, r) => a + Number(r[7]), 0);
  expect(roundSum + Number(older[7])).toBe(Number(total[7]));

  const txt = expText(g);
  expect(txt.filename).toBe('新加坡首店-赶信誉归档明细.txt');
  expect(txt.content).toContain('新加坡首店赶信誉收进累计的明细（共 76 轮）');
  expect(txt.content).toContain(
    '第 29 轮：2027年2月17日开始，2027年2月24日走完，花了 ¥30,000，完全恢复提前了 7 天');
  expect(txt.content).toContain('更早的 28 轮只留合起来的日子');
  expect(txt.content).toContain('全部合起来：共 76 轮');
  expect(txt.note).toContain('76 轮');
  expect(txt.note).toContain('记录本身不动');

  // 存成文件的样子：表格带防乱码头、文件名带日子
  const file = J(g,
    `overseasStoreArchiveDownloadFile('ov-store-1', 'csv', '2026-12-14')`);
  expect(file).toMatchObject({ ok: true, count: 76, rowCount: 50,
    filename: '新加坡首店-赶信誉归档明细-2026-12-14.csv',
    mimeType: 'text/csv;charset=utf-8' });
  expect(file.content.charCodeAt(0)).toBe(0xfeff);
  expect(file.content.slice(1)).toBe(csv.content);
  const fileTxt = J(g,
    `overseasStoreArchiveDownloadFile('ov-store-1', 'text', '2026-12-14')`);
  expect(fileTxt.filename).toBe('新加坡首店-赶信誉归档明细-2026-12-14.txt');
  expect(fileTxt.content).toBe(txt.content);
  // 不给日子就带游戏内今天的日子（第 214 天）
  const fileToday = J(g,
    `overseasStoreArchiveDownloadFile('ov-store-1', 'csv')`);
  expect(fileToday.filename).toMatch(
    /^新加坡首店-赶信誉归档明细-\d{4}-\d{2}-\d{2}\.csv$/);
  // sel 出口同名可达
  expect(J(g, `GAME.sel.overseasStoreArchiveExport('ov-store-1', 'csv')`)
    .count).toBe(76);

  expect(snap(g)).toBe(s0);
  expect(cash(g)).toBe(cash0);
});

test('逐轮走完/作罢/没走完与对照暂无：状态、日子、说明逐行对', () => {
  const g = overseasGame();
  injectOverseas(g);
  const folded = [episode(10), epInterrupted(20), epNoSnapshot(30),
    ...Array.from({ length: 36 }, (_, i) => episode(40 + i * 10)),
    epUnfinished(400)];
  setBoosts(g, { totalCny: 64 * 30000, count: 64, lastDayByKind: {},
    records: [], episodes: [...folded, ...retained24()] });
  expect(ev(g, 'overseasRestore()')).toBe(true);
  const rows = parseCsv(expCsv(g).content);
  expect(rows).toHaveLength(1 + 40 + 1); // 无总区间，末尾全部行
  // 作罢轮：结束日子是作罢那天，对照暂无
  expect(rows[2].slice(0, 9)).toEqual(['新加坡首店', '逐轮', '2',
    '2026年5月23日', '2026年5月26日', '', '作罢', '30000', '7']);
  expect(rows[2].slice(9, 15)).toEqual(
    ['暂无', '暂无', '暂无', '暂无', '暂无', '暂无']);
  expect(rows[2][15]).toContain('作罢的这一轮来客对照暂无');
  // 走完没记下开始样子：花费提前照记，对照暂无
  expect(rows[3][6]).toBe('走完');
  expect(rows[3][7]).toBe('15000');
  expect(rows[3][8]).toBe('3');
  expect(rows[3][9]).toBe('暂无');
  expect(rows[3][15]).toContain('没记下开始时的样子');
  // 没走完轮：结束日子暂无，原定日子单列
  const last = rows[40];
  expect(last.slice(0, 9)).toEqual(['新加坡首店', '逐轮', '40',
    '2027年6月7日', '暂无', '2027年6月14日', '没走完', '30000', '7']);
  expect(last[15]).toContain('没走完的这一轮来客对照暂无');
  const total = rows[41];
  expect(total[6]).toBe('走完 38 轮、作罢 1 轮、没走完 1 轮');
  expect(total[15]).toContain('另有 1 轮当时没记下开始时的样子');
  expect(total[15]).toContain('作罢的 1 轮和没走完的 1 轮来客对照暂无');
  const txt = expText(g).content;
  expect(txt).toContain('第 2 轮：2026年5月23日开始，2026年5月26日作罢');
  expect(txt).toContain(
    '第 40 轮：2027年6月7日开始，没走完（原定2027年6月14日回到平常，结束日子暂无）');
});

test('旧档暂无不反推：没记下日子的几轮、旧条目只有起止、总区间没记下花费', () => {
  // 更旧归档：没记下结束日子
  const g = overseasGame();
  injectOverseas(g);
  setBoosts(g, { totalCny: 90000, count: 3, lastDayByKind: {},
    records: [], episodes: [episode(200)],
    episodeArchive: { count: 2, totalCny: 60000, advancedDays: 14,
      boostCount: 2, completedCount: 2, interruptedCount: 0,
      unfinishedCount: 0, firstStartDay: 10, lastStartDay: 20,
      coveredBoosts: [] } });
  expect(ev(g, 'overseasRestore()')).toBe(true);
  const rows = parseCsv(expCsv(g).content);
  expect(rows).toHaveLength(3); // 表头 + 没记下日子行 + 全部行
  expect(rows[1][1]).toBe('早先没记下日子的');
  expect(rows[1][2]).toBe('共 2 轮');
  expect(rows[1].slice(3, 15)).toEqual(
    ['暂无', '暂无', '', '暂无', '暂无', '暂无',
     '暂无', '暂无', '暂无', '暂无', '暂无', '暂无']);
  expect(rows[1][15]).toContain('不拿现在的样子往回推');
  expect(rows[2][1]).toBe('收进累计的全部轮次');
  expect(rows[2][3]).toBe('2026年5月13日');
  expect(rows[2][4]).toBe('暂无'); // 结束日子不拿开始往回推
  expect(rows[2][7]).toBe('60000');
  expect(rows[2][9]).toBe('暂无');
  expect(rows[2][15]).toContain('走完的 2 轮当时没记下开始时的样子');
  expect(expText(g).content).toContain('另有 2 轮是早先收进来的');

  // v2.68 口径旧档：逐轮只有起止三格、总区间没记下花费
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
  const g2 = overseasGame();
  injectOverseas(g2);
  setBoosts(g2, { totalCny: 100 * 30000, count: 100, lastDayByKind: {},
    records: [], episodes: retained24(770),
    episodeArchive: oldArchive });
  expect(ev(g2, 'overseasRestore()')).toBe(true);
  const s0 = snap(g2);
  const rows2 = parseCsv(expCsv(g2).content);
  expect(rows2).toHaveLength(1 + 24 + 1 + 1);
  // 旧条目逐轮：日子照记，花费/提前/对照暂无
  expect(rows2[1].slice(0, 9)).toEqual(['新加坡首店', '逐轮', '53',
    '2027年10月15日', '2027年10月22日', '', '走完', '暂无', '暂无']);
  expect(rows2[1][15]).toContain('只记下起止日子');
  // 总区间没记下花费：整段暂无，不拿全部总数往回推
  const older = rows2[25];
  expect(older[1]).toBe('更早合起来的一段');
  expect(older[2]).toBe('共 52 轮');
  expect(older[3]).toBe('2026年5月13日');
  expect(older[4]).toBe('2027年10月12日');
  expect(older.slice(6, 15)).toEqual(
    ['暂无', '暂无', '暂无', '暂无', '暂无', '暂无',
     '暂无', '暂无', '暂无']);
  expect(older[15]).toContain('不拿收进累计的全部轮次往回推');
  // 全部总数照旧是真数，与总区间暂无分开
  const total = rows2[26];
  expect(total[2]).toBe('共 76 轮');
  expect(total[7]).toBe(String(76 * 30000));
  expect(total[9]).toBe('532');
  expect(snap(g2)).toBe(s0);
});

test('转义：逗号、引号、换行都包好，空值不乱列', () => {
  const g = overseasGame();
  expect(ev(g, `_ovCsvCell('平常一格')`)).toBe('平常一格');
  expect(ev(g, `_ovCsvCell('有,逗号')`)).toBe('"有,逗号"');
  expect(ev(g, `_ovCsvCell('有"引号"')`)).toBe('"有""引号"""');
  expect(ev(g, `_ovCsvCell('两\\n行')`)).toBe('"两\n行"');
  expect(ev(g, `_ovCsvCell(null)`)).toBe('');
  expect(ev(g, `_ovCsvCell(30000)`)).toBe('30000');
  expect(parseCsv('"有,逗号","有""引号""","两\n行",尾'))
    .toEqual([['有,逗号', '有"引号"', '两\n行', '尾']]);
});

test('只读不改档：导出/摆出来/存不了/说不清格式都不动钱不动记录', () => {
  const g = overseasGame();
  injectOverseas(g);
  const eps = Array.from({ length: 100 }, (_, i) => episode(10 + i * 10));
  setBoosts(g, { totalCny: 100 * 30000, count: 100, lastDayByKind: {},
    records: [], episodes: eps });
  expect(ev(g, 'overseasRestore()')).toBe(true);
  const s0 = snap(g), cash0 = cash(g);

  expCsv(g); expText(g);
  J(g, `overseasStoreArchiveDownloadFile('ov-store-1', 'csv')`);
  // 沙箱里没有存文件的本事：明说存不了、请整段复制
  const fail = J(g, `overseasDownloadStoreArchive('ov-store-1', 'csv')`);
  expect(fail.ok).toBe(false);
  expect(fail.reason).toContain('存不了文件');
  expect(fail.reason).toContain('整段复制留底');
  expect(fail.reason).toContain('记录本身不动');
  expect(fail.content.charCodeAt(0)).toBe(0xfeff);
  expect(fail.filename).toMatch(/\.csv$/);
  // 说不清格式、找不到店：拒绝且明说
  const badFmt = J(g, `overseasStoreArchiveExport('ov-store-1', 'pdf')`);
  expect(badFmt.ok).toBe(false);
  expect(badFmt.reason).toContain('表格还是文字');
  const badStore = J(g, `overseasStoreArchiveExport('ov-store-9', 'csv')`);
  expect(badStore.ok).toBe(false);
  expect(badStore.reason).toContain('没找到这家海外店');
  // 摆出来整段复制、再收起：店卡有内容，存档不动
  const shown = J(g,
    `GAME.mut.overseas.showStoreArchiveExport('ov-store-1', 'text')`);
  expect(shown.ok).toBe(true);
  const html = ev(g, 'overseasHTML()');
  expect(html).toContain('下面这份整段复制就能留底');
  expect(html).toContain('收起这一份');
  expect(html).toContain('新加坡首店赶信誉收进累计的明细（共 76 轮）');
  expect(html).toContain('这家店收进累计的赶信誉明细可以存成一份文件带走');
  J(g, `GAME.mut.overseas.showStoreArchiveExport('ov-store-1', 'hide')`);
  expect(ev(g, 'overseasHTML()')).not.toContain('收起这一份');

  expect(snap(g)).toBe(s0);
  expect(cash(g)).toBe(cash0);
});

test('真存成文件：带防乱码头与日子文件名存出去，记录不动', () => {
  const g = overseasGame();
  injectOverseas(g);
  const eps = Array.from({ length: 30 }, (_, i) => episode(10 + i * 10));
  setBoosts(g, { totalCny: 30 * 30000, count: 30, lastDayByKind: {},
    records: [], episodes: eps });
  expect(ev(g, 'overseasRestore()')).toBe(true);
  const s0 = snap(g), cash0 = cash(g);
  ev(g, `globalThis.__dl = { clicked: 0, appended: 0, revoked: null,
    blobParts: null, blobType: null, link: null };
    globalThis.__opts = {
      date: '2026-12-14',
      document: {
        createElement: function () {
          var el = { href: '', download: '', style: {},
            click: function () { globalThis.__dl.clicked += 1; },
            remove: function () {} };
          globalThis.__dl.link = el;
          return el;
        },
        body: { appendChild: function () {
          globalThis.__dl.appended += 1; } },
      },
      Blob: function (parts, o) {
        globalThis.__dl.blobParts = parts;
        globalThis.__dl.blobType = o && o.type;
      },
      URL: {
        createObjectURL: function () { return 'blob:ov-archive'; },
        revokeObjectURL: function (u) { globalThis.__dl.revoked = u; },
      },
    };`);
  const r = J(g,
    `overseasDownloadStoreArchive('ov-store-1', 'csv', globalThis.__opts)`);
  expect(r).toMatchObject({ ok: true, count: 6, rowCount: 7,
    filename: '新加坡首店-赶信誉归档明细-2026-12-14.csv' });
  expect(r.note).toContain('存好了');
  expect(r.note).toContain('记录本身不动');
  const dl = J(g, `({ clicked: globalThis.__dl.clicked,
    appended: globalThis.__dl.appended,
    href: globalThis.__dl.link.href,
    download: globalThis.__dl.link.download,
    blobType: globalThis.__dl.blobType,
    head: globalThis.__dl.blobParts[0].charCodeAt(0),
    lines: globalThis.__dl.blobParts[0].split('\\n').length })`);
  expect(dl).toMatchObject({ clicked: 1, appended: 1,
    href: 'blob:ov-archive',
    download: '新加坡首店-赶信誉归档明细-2026-12-14.csv',
    blobType: 'text/csv;charset=utf-8', head: 0xfeff, lines: 8 });
  expect(snap(g)).toBe(s0);
  expect(cash(g)).toBe(cash0);
});
