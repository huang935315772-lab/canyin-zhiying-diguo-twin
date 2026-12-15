/* twin v2.72 · 海外归档导出扩围，三店合并导出：
 * 现有至多三家海外店（关了留档的也在里面）加正在
 * 筹备还没开业的那家，赶信誉归档可合起来下载表格
 * 与文字两份，逐店分段、带店名与市场；每家行与话
 * 走单店同一口径、逐行对平，表格只多一列市场。还
 * 没收进累计的空店与还没开业的那家占一行/一段明
 * 说空着，旧档没记下日子的标暂无不反推，一家都没
 * 有时只有表头并明示。文件名带游戏内日子，表格带
 * 防乱码头；存不了明说、整段复制退路。只读：不扣
 * 钱、不改档、不落新键。加载同 v271。 */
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
function inject(g, stores, prep) {
  const o = { stores, supplies: [],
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

test('三店合并：逐店分段带市场，数与单店导出逐行对平，空店占一行明示', () => {
  const g = overseasGame();
  inject(g, [
    makeStore('ov-store-1', 1, 'singapore',
      boostsOf(Array.from({ length: 100 }, (_, i) => episode(10 + i * 10)))),
    // 曼谷暂停营业，旧档归档没记下日子：暂无不反推
    makeStore('ov-store-2', 2, 'bangkok',
      boostsOf([episode(200)], { totalCny: 90000, count: 3,
        episodeArchive: { count: 2, totalCny: 60000, advancedDays: 14,
          boostCount: 2, completedCount: 2, interruptedCount: 0,
          unfinishedCount: 0, firstStartDay: 10, lastStartDay: 20,
          coveredBoosts: [] } }),
      { status: 'paused' }),
    // 悉尼做过活动但还没收进累计：空店
    makeStore('ov-store-3', 3, 'sydney',
      boostsOf([episode(100), episode(200)])),
  ]);
  const s0 = snap(g), cash0 = cash(g);

  const csv = allCsv(g);
  expect(csv).toMatchObject({ ok: true, format: 'csv', storeCount: 3,
    segmentCount: 3, unopenedCount: 0, emptyCount: 1, count: 78,
    archiveRowCount: 52, rowCount: 53,
    filename: '海外店-赶信誉归档明细.csv' });
  expect(csv.stores.map(s => [s.storeLabel, s.marketName, s.statusText,
    s.count, s.archiveRowCount])).toEqual([
    ['新加坡首店', '新加坡', '正在营业', 76, 50],
    ['曼谷第2家店', '曼谷', '暂停营业', 2, 2],
    ['悉尼第3家店', '悉尼', '正在营业', 0, 0]]);
  const rows = parseCsv(csv.content);
  expect(rows).toHaveLength(54); // 表头 + 52 归档行 + 1 空店行
  rows.forEach(r => expect(r).toHaveLength(17));
  expect(rows[0].slice(0, 3)).toEqual(['店', '市场', '段']);
  // 每家去掉市场列后与单店导出逐行一致，顺序逐店分段
  expect(rowsOf(rows, '新加坡首店'))
    .toEqual(parseCsv(oneCsv(g, 'ov-store-1').content).slice(1));
  expect(rowsOf(rows, '曼谷第2家店'))
    .toEqual(parseCsv(oneCsv(g, 'ov-store-2').content).slice(1));
  expect(rows[1][1]).toBe('新加坡');
  expect(rows[51][1]).toBe('曼谷');
  // 旧档暂无照单店口径，不拿现在的样子往回推
  expect(rows[51][2]).toBe('早先没记下日子的');
  expect(rows[51].slice(4, 7)).toEqual(['暂无', '暂无', '']);
  expect(rows[51].slice(7, 16)).toEqual(Array(9).fill('暂无'));
  expect(rows[51][16]).toContain('不拿现在的样子往回推');
  // 空店占一行明示，不跳过
  const emptyRow = rows[53];
  expect(emptyRow.slice(0, 4)).toEqual(
    ['悉尼第3家店', '悉尼', '还没有收进累计', '暂无']);
  expect(emptyRow[16]).toContain('还没有收进累计的赶信誉轮次');
  expect(emptyRow[16]).toContain('这一段是空的');
  expect(csv.note).toContain('共 78 轮');
  expect(csv.note).toContain('其中 1 家还没有收进累计或还没开业');
  expect(csv.note).toContain('记录本身不动');

  const txt = allText(g);
  expect(txt.filename).toBe('海外店-赶信誉归档明细.txt');
  expect(txt.content).toContain(
    '海外店赶信誉收进累计的明细（共 3 家、合起来 78 轮）');
  expect(txt.content).toContain(
    '新加坡首店（新加坡，正在营业）赶信誉收进累计的明细（共 76 轮）');
  expect(txt.content).toContain(
    '第 29 轮：2027年2月17日开始，2027年2月24日走完，花了 ¥30,000，完全恢复提前了 7 天');
  expect(txt.content).toContain(
    '曼谷第2家店（曼谷，暂停营业）赶信誉收进累计的明细（共 2 轮）');
  expect(txt.content).toContain('另有 2 轮是早先收进来的');
  expect(txt.content).toContain(
    '悉尼第3家店（悉尼，正在营业）赶信誉收进累计的明细');
  expect(txt.content).toContain(
    '这家店还没有收进累计的赶信誉轮次，这一段是空的。');

  // 存成文件的样子：防乱码头、文件名带游戏内日子
  const file = J(g, `overseasStoresArchiveDownloadFile('csv', '2026-12-14')`);
  expect(file).toMatchObject({ ok: true, count: 78, rowCount: 53,
    filename: '海外店-赶信誉归档明细-2026-12-14.csv',
    mimeType: 'text/csv;charset=utf-8' });
  expect(file.content.charCodeAt(0)).toBe(0xfeff);
  expect(file.content.slice(1)).toBe(csv.content);
  const fileToday = J(g, `overseasStoresArchiveDownloadFile('text')`);
  expect(fileToday.filename).toMatch(
    /^海外店-赶信誉归档明细-\d{4}-\d{2}-\d{2}\.txt$/);
  expect(fileToday.content).toBe(txt.content);
  expect(J(g, `GAME.sel.overseasStoresArchiveExport('csv')`).count).toBe(78);

  // 界面：合并入口逐家列明，摆出来整段复制、再收起
  const html = ev(g, 'overseasHTML()');
  expect(html).toContain('三家海外店的归档明细合起来带走');
  expect(html).toContain('新加坡首店（新加坡，正在营业）');
  expect(html).toContain('曼谷第2家店（曼谷，暂停营业）');
  expect(html).toContain('数与逐家下载的那份对得上');
  expect(html).toContain(`GAME.mut.overseas.downloadStoresArchive('csv')`);
  expect(html).toContain('下载几家店归档明细（表格）');
  expect(html).toContain('下载几家店归档明细（文字）');
  expect(html).toContain('导出几家店归档明细（表格）');
  const shown = J(g, `GAME.mut.overseas.showStoresArchiveExport('text')`);
  expect(shown.ok).toBe(true);
  const html2 = ev(g, 'overseasHTML()');
  expect(html2).toContain('下面这份整段复制就能留底');
  expect(html2).toContain('海外店赶信誉收进累计的明细（共 3 家');
  J(g, `GAME.mut.overseas.showStoresArchiveExport('hide')`);
  expect(ev(g, 'overseasHTML()')).not.toContain('收起这一份');

  expect(snap(g)).toBe(s0);
  expect(cash(g)).toBe(cash0);
  expect(ev(g,
    `'episodeArchive' in GAME.state.overseas.stores[2].debtReputationBoosts`))
    .toBe(false);
});

test('未开业与空店：筹备完成待择日开业占一段明示，放弃的筹备不算一家', () => {
  const g = overseasGame();
  inject(g, [
    makeStore('ov-store-1', 1, 'singapore',
      boostsOf([episode(100), episode(200)])),
  ], { marketId: 'bangkok', ordinal: 2, status: 'ready',
    spent: 800000, openedStoreId: null, history: [] });
  const s0 = snap(g), cash0 = cash(g);

  const csv = allCsv(g);
  expect(csv).toMatchObject({ ok: true, storeCount: 1, segmentCount: 2,
    unopenedCount: 1, emptyCount: 2, count: 0,
    archiveRowCount: 0, rowCount: 2 });
  const rows = parseCsv(csv.content);
  expect(rows).toHaveLength(3); // 表头 + 空店行 + 未开业行
  expect(rows[1].slice(0, 3)).toEqual(
    ['新加坡首店', '新加坡', '还没有收进累计']);
  expect(rows[2].slice(0, 3)).toEqual(
    ['曼谷第2家店', '曼谷', '还没开业']);
  expect(rows[2][16]).toContain('筹备完成，待择日开业');
  expect(rows[2][16]).toContain('没有赶信誉的轮次');
  expect(csv.note).toContain('哪家还没开业');
  const txt = allText(g).content;
  expect(txt).toContain(
    '曼谷第2家店（曼谷，筹备完成，待择日开业）赶信誉收进累计的明细');
  expect(txt).toContain('这一段是空的');

  const html = ev(g, 'overseasHTML()');
  expect(html).toContain('两家海外店的归档明细合起来带走');
  expect(html).toContain('曼谷第2家店（曼谷，筹备完成，待择日开业）');
  expect(html).toContain('会逐家列明哪家还空着、哪家还没开业');
  expect(snap(g)).toBe(s0);
  expect(cash(g)).toBe(cash0);

  // 正在筹备的说法照实；放弃的筹备不再算一家
  const g2 = overseasGame();
  inject(g2, [makeStore('ov-store-1', 1, 'singapore', boostsOf([]))],
    { marketId: 'sydney', ordinal: 2, status: 'doing', stageIndex: 1,
      spent: 300000, openedStoreId: null, history: [] });
  expect(allCsv(g2).stores[1]).toMatchObject({
    storeLabel: '悉尼第2家店', marketName: '悉尼',
    statusText: '正在筹备，还没开业', unopened: true });
  const g3 = overseasGame();
  inject(g3, [makeStore('ov-store-1', 1, 'singapore', boostsOf([]))],
    { marketId: 'sydney', ordinal: 2, status: 'abandoned',
      spent: 300000, openedStoreId: null, history: [] });
  expect(allCsv(g3)).toMatchObject({ segmentCount: 1, unopenedCount: 0 });
});

test('空档、一家与关了的店：只有表头明示，一家不摆合并入口，关店留档照抄', () => {
  const g = createGame();
  load(g, 'overseas.js');
  const cash0 = cash(g);
  const csv = allCsv(g);
  expect(csv).toMatchObject({ ok: true, storeCount: 0, segmentCount: 0,
    count: 0, rowCount: 0, archiveRowCount: 0 });
  expect(csv.content.split('\n')).toHaveLength(1); // 只有表头
  expect(parseCsv(csv.content)[0]).toHaveLength(17);
  expect(csv.note).toContain('还没有海外店');
  expect(csv.note).toContain('只有表头');
  expect(allText(g).content).toContain('这份是空的');
  const badFmt = J(g, `overseasStoresArchiveExport('pdf')`);
  expect(badFmt.ok).toBe(false);
  expect(badFmt.reason).toContain('表格还是文字');
  expect(ev(g, `'overseas' in GAME.state`)).toBe(false);
  expect(cash(g)).toBe(cash0);
  expect(ev(g, 'overseasHTML()')).not.toContain('几家店归档明细');

  // 只有一家：合并抄照样能抄，界面只摆单店入口
  const g2 = overseasGame();
  inject(g2, [makeStore('ov-store-1', 1, 'singapore',
    boostsOf(Array.from({ length: 30 }, (_, i) => episode(10 + i * 10))))]);
  expect(allCsv(g2)).toMatchObject({ segmentCount: 1, count: 6,
    archiveRowCount: 7, rowCount: 7 });
  const html2 = ev(g2, 'overseasHTML()');
  expect(html2).not.toContain('几家店归档明细');
  expect(html2).toContain('下载归档明细（表格）');

  // 关了的店留档也在合并里，状态照实，数与单店对平
  const g3 = overseasGame();
  inject(g3, [
    makeStore('ov-store-1', 1, 'singapore',
      boostsOf(Array.from({ length: 30 }, (_, i) => episode(10 + i * 10))),
      { status: 'closed', closedDay: 200 }),
    makeStore('ov-store-2', 2, 'bangkok', boostsOf([])),
  ]);
  const rows3 = parseCsv(allCsv(g3).content);
  expect(rowsOf(rows3, '新加坡首店'))
    .toEqual(parseCsv(oneCsv(g3, 'ov-store-1').content).slice(1));
  expect(allText(g3).content).toContain(
    '新加坡首店（新加坡，已经关店，账留档）');
  expect(ev(g3, 'overseasHTML()'))
    .toContain('新加坡首店（新加坡，已经关店，账留档）');
});

test('真存成文件与存不了退路：带日子文件名存出去，失败整段复制，记录不动', () => {
  const g = overseasGame();
  inject(g, [
    makeStore('ov-store-1', 1, 'singapore',
      boostsOf(Array.from({ length: 30 }, (_, i) => episode(10 + i * 10)))),
    makeStore('ov-store-2', 2, 'bangkok', boostsOf([])),
  ]);
  const s0 = snap(g), cash0 = cash(g);

  // 沙箱里没有存文件的本事：明说存不了、请整段复制
  const fail = J(g, `overseasDownloadStoresArchive('csv')`);
  expect(fail.ok).toBe(false);
  expect(fail.reason).toContain('存不了文件');
  expect(fail.reason).toContain('整段复制留底');
  expect(fail.reason).toContain('记录本身不动');
  expect(fail.content.charCodeAt(0)).toBe(0xfeff);
  expect(fail.filename).toMatch(/^海外店-赶信誉归档明细-\d{4}-\d{2}-\d{2}\.csv$/);
  expect(fail).toMatchObject({ segmentCount: 2, count: 6, rowCount: 8 });

  ev(g, `globalThis.__dl = { clicked: 0, appended: 0,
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
        createObjectURL: function () { return 'blob:ov-archives'; },
        revokeObjectURL: function () {},
      },
    };`);
  const r = J(g, `overseasDownloadStoresArchive('csv', globalThis.__opts)`);
  expect(r).toMatchObject({ ok: true, segmentCount: 2, count: 6,
    rowCount: 8, filename: '海外店-赶信誉归档明细-2026-12-14.csv' });
  expect(r.note).toContain('存好了');
  expect(r.note).toContain('逐家分开列');
  expect(r.note).toContain('记录本身不动');
  const dl = J(g, `({ clicked: globalThis.__dl.clicked,
    appended: globalThis.__dl.appended,
    download: globalThis.__dl.link.download,
    blobType: globalThis.__dl.blobType,
    head: globalThis.__dl.blobParts[0].charCodeAt(0),
    lines: globalThis.__dl.blobParts[0].split('\\n').length })`);
  expect(dl).toMatchObject({ clicked: 1, appended: 1,
    download: '海外店-赶信誉归档明细-2026-12-14.csv',
    blobType: 'text/csv;charset=utf-8', head: 0xfeff, lines: 9 });

  // 单店与合并摆出来的只留一份，不叠两段
  J(g, `GAME.mut.overseas.showStoresArchiveExport('text')`);
  J(g, `GAME.mut.overseas.showStoreArchiveExport('ov-store-1', 'text')`);
  expect(ev(g, 'overseasHTML()').split('收起这一份')).toHaveLength(2);
  J(g, `GAME.mut.overseas.showStoresArchiveExport('text')`);
  expect(ev(g, 'overseasHTML()').split('收起这一份')).toHaveLength(2);

  expect(snap(g)).toBe(s0);
  expect(cash(g)).toBe(cash0);
});
