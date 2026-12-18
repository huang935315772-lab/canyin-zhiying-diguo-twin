/* twin v2.81 全面深查 B 组修复回归（组3：存档/核心清洗/导出）。
 * B1 12 域+storeops 整域类型损坏自愈（恢复入口统一只认普通对象 +
 * 各域 State 入口照 brands 口径重建种子，双层防御）；
 * B4 核心标量校验封顶（天数/分钟/现金/贷款/门店数/SIM 时钟与序号，
 * 补跑基线跨度封顶对齐，防逐日循环挂死）；
 * B5 核心域缺失/损坏回种子不串上一局（twin-only 档同理，partial 明说）；
 * B6 超长数组恢复截断（SIM 队列/日志、evlog、门店表、资金总账折叠淘汰）；
 * B9 CSV 公式注入（前导空白/全角空格/BOM 后 = + - @ | % 打头）与
 * 海外导出文件名清洗、汇总 label / 创始人说明限长；
 * B10 超长日志/历史清洗一次截断（不再逐条 shift 的 O(n²)）。
 * 存档 format 仍 1、旧档可读、默认开局零变化一并锁住。 */
import { test, expect } from 'vitest';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createGame, ev, put } from './harness.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const load = (g, f) => runInContext(fs.readFileSync(path.join(SB, f), 'utf8'), g, { filename: f });
const J = (g, code) => JSON.parse(ev(g, `JSON.stringify(${code})`));

/* save.js 只加载库部分（启动尾行是页面引导，同 save.test.js 口径） */
const SAVE_LIB_SRC = fs.readFileSync(path.join(SB, 'save.js'), 'utf8')
  .split('/* v2.5：以下启动尾行')[0];
function saveGame() {
  const g = createGame();
  load(g, 'sim.js');
  load(g, 'twinsave.js');
  runInContext(SAVE_LIB_SRC, g, { filename: 'save.js' });
  return g;
}
function memStorage() {
  const m = {};
  return {
    _map: m,
    getItem(k) { return k in m ? m[k] : null; },
    setItem(k, v) { m[k] = String(v); },
    removeItem(k) { delete m[k]; },
  };
}
/* 先正常开局存一份，再在 Node 侧改坏 payload，喂回沙箱恢复 */
function bootPayload(g) {
  const st = memStorage();
  put(g, '__st', st);
  ev(g, 'twinSaveBoot(__st)');
  return JSON.parse(st._map['twin_save_v1']);
}
function restore(g, payload) {
  put(g, '__raw', JSON.stringify(payload));
  return J(g, 'twinSaveRestorePayload(JSON.parse(__raw))');
}

/* ---------------- B1：整域损坏自愈 ---------------- */
const BAD_DOMAINS = [
  ['member/member.js', 'member', 'memberState'],
  ['kitchen/kitchen.js', 'kitchen', 'kitchenState'],
  ['crisis/crisis.js', 'crisis', 'crisisState'],
  ['acquire/acquire.js', 'acquire', 'acqState'],
  ['franchise/franchise.js', 'franchise', 'franchiseState'],
  ['platform/platforms.js', 'platforms', 'platformState'],
  ['delivery.js', 'delivery', 'delivState'],
  ['credit/credit.js', 'credit', 'creditState'],
  ['competition/rivals.js', 'rivals', 'rivalState'],
  ['customer/customers.js', 'customers', 'custState'],
  ['dish/dishes.js', 'dishes', 'dishState'],
  ['immersion.js', 'immersion', 'immState'],
  ['storeops/storeops.js', 'storeops', 'storeOpsState'],
];

test('B1 各域 State 入口：整域字符串/数字/布尔/数组损坏都重建为普通对象种子', () => {
  for (const [file, key, fn] of BAD_DOMAINS) {
    for (const bad of ['"corrupt"', '123', 'true', '[1,2]']) {
      const g = createGame();
      load(g, file);
      ev(g, `GAME.state.${key} = ${bad}`);
      const r = J(g, `(function () {
        var st = ${fn}();
        return { isObj: !!st && typeof st === 'object' && !Array.isArray(st),
          same: GAME.state.${key} === st,
          roundTripIsObj: (function () {
            var v = JSON.parse(JSON.stringify(GAME.state.${key}));
            return !!v && typeof v === 'object' && !Array.isArray(v);
          })() };
      })()`);
      expect(r, `${key} <- ${bad}`).toEqual({ isObj: true, same: true, roundTripIsObj: true });
    }
  }
});

test('B1 恢复入口：12 域+storeops 整域损坏读档不抛错、不把毒档写回', () => {
  const g = saveGame();
  const p = bootPayload(g);
  const bads = ['corrupt', 123, true, [1, 2]];
  BAD_DOMAINS.forEach(([, key], i) => { p.game[key] = bads[i % bads.length]; });
  const r = restore(g, p);
  expect(r.ok).toBe(true);
  const after = J(g, `(function () {
    var out = {};
    ${JSON.stringify(BAD_DOMAINS.map(([, k]) => k))}.forEach(function (k) {
      var v = GAME.state[k];
      out[k] = v === undefined ? 'absent'
        : (v && typeof v === 'object' && !Array.isArray(v) ? 'object' : typeof v);
    });
    return out;
  })()`);
  for (const [, key] of BAD_DOMAINS) {
    expect(['absent', 'object'], key).toContain(after[key]);
  }
  const rebuilt = J(g, 'twinSaveBuildPayload().game');
  for (const [, key] of BAD_DOMAINS) {
    const v = rebuilt[key];
    expect(v === undefined || (v && typeof v === 'object' && !Array.isArray(v)), key).toBe(true);
  }
});

/* ---------------- B4：核心标量校验封顶 ---------------- */
test('B4 天数/分钟/速度封顶：1e9 天、负数、小数、99999 分钟不原样落档', () => {
  const g = saveGame();
  const p = bootPayload(g);
  p.game.time = { day: 1e9, min: 99999, speed: 99 };
  p.savedDay = 1e9;
  p.sim.day = 1e9; p.sim.min = 99999; p.sim.seq = 1e15;
  const r = restore(g, p);
  expect(r.ok).toBe(true);
  expect(r.partial).toBe(true);
  const t = J(g, '({ day: GAME.state.time.day, min: GAME.state.time.min, speed: GAME.state.time.speed, simDay: SIM.day, simMin: SIM.min, simSeq: SIM.seq })');
  expect(Number.isInteger(t.day)).toBe(true);
  expect(t.day).toBeGreaterThanOrEqual(1);
  expect(t.day).toBeLessThanOrEqual(36500);
  expect(t.min).toBeGreaterThanOrEqual(0);
  expect(t.min).toBeLessThanOrEqual(1439);
  expect([0, 1, 2, 4]).toContain(t.speed);
  expect(t.simDay).toBe(t.day);
  expect(t.simMin).toBeLessThanOrEqual(1439);
  expect(t.simSeq).toBeLessThanOrEqual(1e12);
});

test('B4 负天数/小数天数/字符串天数清洗为合法整数天', () => {
  for (const [day, want] of [[-999, 1], [214.7, 214], ['300', 300]]) {
    const g = saveGame();
    const p = bootPayload(g);
    p.game.time.day = day;
    p.sim.day = day;
    expect(restore(g, p).ok).toBe(true);
    expect(ev(g, 'GAME.state.time.day')).toBe(want);
    expect(ev(g, 'SIM.day')).toBe(want);
  }
});

test('B4 现金字符串转数、null 按总账复算、极端值封顶，贷款同理', () => {
  const g = saveGame();
  const p = bootPayload(g);
  p.game.money.cash = '999999';
  p.game.money.loan = '12345';
  expect(restore(g, p).ok).toBe(true);
  expect(ev(g, 'GAME.state.money.cash')).toBe(999999);
  expect(ev(g, 'typeof GAME.sel.cash()')).toBe('number');
  expect(ev(g, 'GAME.state.money.loan')).toBe(12345);

  const g2 = saveGame();
  const p2 = bootPayload(g2);
  /* 总账在场时现金写坏：按 openingC + 淘汰累计 + Σ流水复算，不回种子不串档 */
  p2.game.money.openingC = 26570000;
  p2.game.money.journalDroppedC = 10000;
  p2.game.money.journal = [
    { seq: 1, day: 214, amountC: 500000, balanceAfterC: 27070000 },
    { seq: 2, day: 214, amountC: -200000, balanceAfterC: 26870000 },
  ];
  p2.game.money.cash = null;
  p2.game.money.loan = null;
  expect(restore(g2, p2).ok).toBe(true);
  expect(ev(g2, 'GAME.state.money.cash')).toBe(268800); /* 12665700+100+5000-2000 */
  expect(Number.isFinite(ev(g2, 'GAME.state.money.loan'))).toBe(true);
  expect(ev(g2, 'GAME.state.money.loan')).toBeGreaterThanOrEqual(0);

  const g3 = saveGame();
  const p3 = bootPayload(g3);
  p3.game.money.cash = 1e308;
  p3.game.money.loan = -1e12;
  expect(restore(g3, p3).ok).toBe(true);
  expect(Math.abs(ev(g3, 'GAME.state.money.cash'))).toBeLessThanOrEqual(1e12);
  expect(ev(g3, 'GAME.state.money.loan')).toBeGreaterThanOrEqual(0);
  expect(ev(g3, 'GAME.state.money.loan')).toBeLessThanOrEqual(1e12);
});

test('B4 补跑基线跨度封顶：域 _day 远古/远未来时读档对齐今天，不逐日重放挂死', () => {
  const g = saveGame();
  const p = bootPayload(g);
  p.game.member = { _day: 1 };
  p.game.customers = { _day: 1 };
  p.game.rivals = { _day: 999999 };
  expect(restore(g, p).ok).toBe(true);
  const day = ev(g, 'GAME.state.time.day');
  for (const k of ['member', 'customers', 'rivals']) {
    const v = ev(g, `GAME.state.${k} && GAME.state.${k}._day`);
    if (typeof v === 'number') expect(Math.abs(day - v), k).toBeLessThanOrEqual(370);
  }
});

/* ---------------- B5：核心域缺失不串档 ---------------- */
test('B5 核心域缺失/损坏回种子：上一局现金/门店/库存不串进来', () => {
  const g = saveGame();
  const p = bootPayload(g);
  delete p.game.money;
  delete p.game.stores;
  delete p.game.inventory;
  delete p.game.time;
  p.savedDay = 300;
  ev(g, `GAME.state.money.cash = 777777;
    GAME.state.stores.list = [{ id: 99, name: '上一局的店', city: '广州' }];
    GAME.state.stores.total = 999;
    GAME.state.inventory = { items: [{ name: '上一局库存' }], orders: [], candidates: {}, __old: 1 };`);
  const r = restore(g, p);
  expect(r.ok).toBe(true);
  expect(r.partial).toBe(true);
  expect(ev(g, 'GAME.state.money.cash')).toBe(12665700);
  expect(ev(g, 'GAME.state.money.loan')).toBe(1800000);
  expect(ev(g, 'GAME.state.stores.total')).toBe(68);
  expect(ev(g, 'GAME.state.stores.list.length')).toBe(0);
  expect(ev(g, 'GAME.state.inventory.__old')).toBeUndefined();
  expect(ev(g, 'GAME.state.inventory.items.length')).toBe(0);
  expect(ev(g, 'GAME.state.time.day')).toBe(300);
});

test('B5 核心域整域损坏与 twin-only 档同样回种子并标 partial', () => {
  const g = saveGame();
  const p = bootPayload(g);
  p.game.money = 'corrupt';
  p.game.stores = null;
  p.game.inventory = [1, 2];
  ev(g, 'GAME.state.money.cash = 777777;');
  const r = restore(g, p);
  expect(r.ok).toBe(true);
  expect(r.partial).toBe(true);
  expect(ev(g, 'GAME.state.money.cash')).toBe(12665700);
  expect(ev(g, 'GAME.state.stores.total')).toBe(68);
  expect(J(g, 'GAME.state.inventory')).toEqual({ items: [], orders: [], candidates: {} });

  const g2 = saveGame();
  const p2 = bootPayload(g2);
  const twinOnly = { format: 1, savedAt: p2.savedAt, savedDay: 260, twin: p2.twin };
  ev(g2, 'GAME.state.money.cash = 777777; GAME.state.stores.total = 999;');
  const r2 = restore(g2, twinOnly);
  expect(r2.ok).toBe(true);
  expect(r2.partial).toBe(true);
  expect(ev(g2, 'GAME.state.money.cash')).toBe(12665700);
  expect(ev(g2, 'GAME.state.stores.total')).toBe(68);
  expect(ev(g2, 'GAME.state.time.day')).toBe(260);
});

/* ---------------- B6：超长数组截断 ---------------- */
test('B6 超长数组恢复截断：SIM 队列/日志、evlog、门店表、总账（淘汰折叠对账）', () => {
  const g = saveGame();
  const p = bootPayload(g);
  const day = p.game.time.day;
  p.sim.logArr = Array.from({ length: 5000 }, (_, i) => ({ day, kind: 'x', text: 'log' + i }));
  p.sim.queue = Array.from({ length: 20000 }, (_, i) => ({
    id: i, day: day + 1 + (i % 30), min: 600, kind: 'noop', label: 'e' + i,
  }));
  p.game.evlog = Array.from({ length: 60000 }, (_, i) => ({ seq: i + 1, day, type: 'x' }));
  p.game.stores.list = Array.from({ length: 20000 }, (_, i) => (
    { id: i + 1, name: '店' + i, city: '广州', health: 80, revenue: 1000 }));
  p.game.money.openingC = 0;
  p.game.money.journalDroppedC = 0;
  p.game.money.journal = Array.from({ length: 9000 }, (_, i) => (
    { seq: i + 1, day, amountC: 100, balanceAfterC: (i + 1) * 100 }));
  p.game.money.cash = 9000;
  const r = restore(g, p);
  expect(r.ok).toBe(true);
  expect(r.partial).toBe(true);
  expect(ev(g, 'SIM.logArr.length')).toBeLessThanOrEqual(100);
  expect(ev(g, 'SIM.queue.length')).toBeLessThanOrEqual(5000);
  expect(ev(g, 'GAME.state.evlog.length')).toBeLessThanOrEqual(20000);
  expect(ev(g, 'GAME.state.stores.list.length')).toBeLessThanOrEqual(5000);
  expect(ev(g, 'GAME.state.money.journal.length')).toBeLessThanOrEqual(4000);
  /* 总账截断把淘汰流水折进 journalDroppedC：openingC+淘汰+Σ在册 仍等于现金分 */
  const recon = J(g, `(function () {
    var m = GAME.state.money;
    var sum = m.journal.reduce(function (n, e) { return n + (e.amountC || 0); }, 0);
    return { total: m.openingC + m.journalDroppedC + sum, cashC: Math.round(m.cash * 100) };
  })()`);
  expect(recon.total).toBe(recon.cashC);
  /* 截断后下一次保存不再把超长数组原样写回 */
  const rebuilt = J(g, 'twinSaveBuildPayload()');
  expect(rebuilt.sim.logArr.length).toBeLessThanOrEqual(100);
  expect(rebuilt.game.evlog.length).toBeLessThanOrEqual(20000);
  expect(rebuilt.game.stores.list.length).toBeLessThanOrEqual(5000);
});

test('B6 SIM 队列坏条目/远古远未来事件清洗，只留近未来合法事件', () => {
  const g = saveGame();
  const p = bootPayload(g);
  const day = p.game.time.day;
  p.sim.queue = [
    null, { kind: 42, day: day + 1, min: 0 },
    { id: 1, kind: 'noop', day: day - 10000, min: 0, label: '远古' },
    { id: 2, kind: 'noop', day: day + 100000, min: 0, label: '远未来' },
    { id: 3, kind: 'noop', day: day + 1, min: 99999, label: '合法但分钟坏' },
    { id: 4, kind: 'noop', day: 'x', min: 0, label: '天数坏' },
  ];
  expect(restore(g, p).ok).toBe(true);
  const q = J(g, 'SIM.queue');
  expect(q).toHaveLength(1);
  expect(q[0].id).toBe(3);
  expect(q[0].min).toBeLessThanOrEqual(1439);
});

/* ---------------- B9：CSV 公式注入 + 文件名清洗 ---------------- */
const CSV_CELLS = [
  ['overseas.js', '_ovCsvCell'],
  ['governance.js', '_gvCsvCell'],
  ['founder/founder2.js', '_fdr2CsvCell'],
];
test('B9 CSV 单元格：前导空白/全角空格/BOM 后公式符与 | % 打头都加记号', () => {
  const bad = [' =2+2', '  +2+2', '\t@SUM(A1)', '　=2+2', '\ufeff=2+2',
    '|2+2', '%2+2', ' |2+2', ' %2+2', '=2+2', '@SUM(A1)'];
  for (const [file, fn] of CSV_CELLS) {
    const g = createGame();
    load(g, file);
    for (const s of bad) {
      put(g, '__s', s);
      const out = ev(g, `${fn}(__s)`);
      expect(out.startsWith("'"), `${fn} ${JSON.stringify(s)} -> ${JSON.stringify(out)}`).toBe(true);
    }
    /* 数字本身（含负数）与普通文字照旧 */
    expect(ev(g, `${fn}(-5)`)).toBe('-5');
    expect(ev(g, `${fn}('普通文字')`)).toBe('普通文字');
    expect(ev(g, `${fn}('a,b')`)).toBe('"a,b"');
  }
});

test('B9 海外汇总 label 限长，导出文件名清洗非法字符并截断', () => {
  const g = createGame();
  load(g, 'overseas.js');
  const evil = ' =2+2/../../x:y*z?' + '长'.repeat(300);
  put(g, '__label', evil);
  ev(g, `GAME.state.overseas = {
    stores: [], supplies: [], prep: null, prepHistory: [],
    store: null, supply: null, log: [], storeHistory: [],
    storeHistorySummary: { entries: [{
      id: 'ov-sum-1', storeNo: 1, label: __label, marketId: 'singapore',
      status: 'closed', openedDay: 10, closedDay: 100,
      totals: { days: 90, revenueCny: 100, costCny: 50, netCny: 50, cashDeltaCny: 50 },
      archiveCount: 2, archiveTotalCny: 1000, archiveAdvancedDays: 3,
    }], older: { count: 0 } },
    lastTickDay: 214, seq: 1 };`);
  const exp = J(g, `overseasStoreArchiveExport('ov-sum-1', 'csv')`);
  expect(exp.ok).toBe(true);
  expect(exp.storeLabel.length).toBeLessThanOrEqual(64);
  expect(exp.filename.length).toBeLessThanOrEqual(120);
  expect(exp.filename).not.toMatch(/[/\\:*?"<>|]/);
  /* 公式格已被记号中和：行首是 ' = 而非裸空格加公式符 */
  expect(exp.content).toContain("' =2+2");
  expect(exp.content).not.toMatch(/(^|,)\s*[=+\-@|%]/m);
  const file = J(g, `overseasStoreArchiveDownloadFile('ov-sum-1', 'csv', '2026-12-14')`);
  expect(file.filename.length).toBeLessThanOrEqual(140);
  expect(file.filename).not.toMatch(/[/\\:*?"<>|]/);
});

test('B9 创始人确认记录 label/note 限长，导出不再原样吐超长说明', () => {
  const g = createGame();
  load(g, 'founder/founder.js');
  load(g, 'founder/founder2.js');
  /* 合法大事类别 acquire，塞超长 label/note 进留档再导出 */
  ev(g, `GAME.state.founderLife = { legacy: { succession: {
    majorConfirmLog: [{ day: 214, kind: 'acquire',
      label: ' =2+2' + '长'.repeat(300), amountYuan: 100,
      note: ' @SUM(A1)' + '说'.repeat(100000), mode: 'backstage' }] } } };`);
  const exp = J(g, `fdr2MajorConfirmExport('csv')`);
  expect(exp.ok).toBe(true);
  expect(exp.content.length).toBeLessThan(2000);
  expect(exp.content).toContain("' =2+2");
  expect(exp.content).toContain("' @SUM(A1)");
  expect(exp.content).not.toMatch(/(^|,)\s*[=+\-@|%]/m);
});

/* ---------------- B10：超长日志一次截断 ---------------- */
test('B10 storeops/member 超长日志与历史一次截断到上限且保留最新', () => {
  const g = createGame();
  load(g, 'storeops/storeops.js');
  ev(g, `GAME.state.storeops = { seq: 0, _day: 214,
    log: Array.from({ length: 100000 }, function (_, i) { return { id: i, kind: 'old' }; }),
    anniv: { active: {}, lastStart: {}, history:
      Array.from({ length: 100000 }, function (_, i) { return { id: i }; }) },
    banquet: { active: {}, lastBook: {}, history:
      Array.from({ length: 100000 }, function (_, i) { return { id: i }; }) } };`);
  const t0 = Date.now();
  ev(g, `_soLog('probe', null, 'x'); _soAnnivClean(true); _soBanquetClean(true);`);
  const elapsed = Date.now() - t0;
  const caps = J(g, `({ log: GAME.state.storeops.log.length,
    logCap: STOREOPS_PARAMS.logCap,
    anniv: GAME.state.storeops.anniv.history.length,
    annivCap: STOREOPS_PARAMS.annivHistoryCap,
    banquet: GAME.state.storeops.banquet.history.length,
    banquetCap: STOREOPS_PARAMS.banquetHistoryCap,
    lastLogKind: GAME.state.storeops.log[GAME.state.storeops.log.length - 1].kind,
    lastAnnivId: GAME.state.storeops.anniv.history[GAME.state.storeops.anniv.history.length - 1].id })`);
  expect(caps.log).toBeLessThanOrEqual(caps.logCap);
  expect(caps.anniv).toBeLessThanOrEqual(caps.annivCap);
  expect(caps.banquet).toBeLessThanOrEqual(caps.banquetCap);
  expect(caps.lastLogKind).toBe('probe');
  expect(caps.lastAnnivId).toBe(99999);
  /* O(n²) 逐条 shift 在 10 万条量级要秒级；一次 splice 应远低于此 */
  expect(elapsed).toBeLessThan(1000);

  const g2 = createGame();
  load(g2, 'customer/customers.js');
  load(g2, 'member/member.js');
  ev(g2, 'memberState()');
  ev(g2, `memberState().log = Array.from({ length: 100000 },
    function (_, i) { return { day: 214, kind: 'old', note: '' + i }; });`);
  const t1 = Date.now();
  ev(g2, `membLog(memberState(), 'probe', 'x');`);
  expect(Date.now() - t1).toBeLessThan(1000);
  const ml = J(g2, `({ n: memberState().log.length, cap: MEMB_PARAMS.logCap,
    last: memberState().log[memberState().log.length - 1].kind })`);
  expect(ml.n).toBeLessThanOrEqual(ml.cap);
  expect(ml.last).toBe('probe');
});

/* ---------------- 干净面：默认开局零变化 / 旧档可读 ---------------- */
test('干净面：默认开局数值不变，正常档往返不标 partial、不改核心值', () => {
  const g = saveGame();
  const p = bootPayload(g);
  expect(p.format).toBe(1);
  expect(p.game.time).toEqual({ day: 214, min: 630, speed: 1 });
  expect(p.game.money.cash).toBe(12665700);
  expect(p.game.money.loan).toBe(1800000);
  expect(p.game.stores.total).toBe(68);
  expect(p.game.stores.gz).toBe(8);
  const g2 = saveGame();
  const r = restore(g2, p);
  expect(r.ok).toBe(true);
  expect(r.partial).toBeFalsy();
  expect(ev(g2, 'GAME.state.money.cash')).toBe(12665700);
  expect(ev(g2, 'GAME.state.time.day')).toBe(214);
  expect(ev(g2, 'GAME.state.stores.total')).toBe(68);
});
