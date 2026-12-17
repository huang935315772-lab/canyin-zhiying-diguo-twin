/* v2.73 性能锚点扩充：语义锚点从 v2.71/v2.72 的 lean 多规模扩到
 * ① 更多店数档位（1/20/120 店、68 店长跑 5 天、新种子）；
 * ② 新系统开启状态下的快进数字（代行/出险保险/数字化/品牌/世界事件/
 *    运营装修/营销实验/竞争价格等系数钩子单开与全开，含海外店名单）；
 * ③ 聚合批次扩充（新种子新日、全开系数下生成、连生 3 天、总量 200 店）；
 * ④ 切片环境不串档回归（reset/模拟读档后系数恒定、环境捕获身份、
 *    函数换人/消失下一切片即生效、重入恢复旧环境、环境不入快照）。
 * 预算一字不动（lean 68 店 ≤150ms / 200 店 ≤550ms / 全栈 ≤1200ms 在
 * sim-perf.test.js），本文件只锁语义、不设墙钟门禁（仅打印实测耗时）。
 * 锚点来源：2026-12-14 以本文件同夹具（mkLean + 下方系数桩）在 v2.73
 * 当前 sim.js 上真实运行实测后固化；此后任一数字漂移即语义变化，须查清
 * 是真回归还是有意改口径，不要直接改锚点迁就。
 * 海外口径说明：海外来客系数（overseasStoreGuestFactor /
 * overseasDebtTrafficFactor）在 overseas.js 日结侧乘算，不进 sim 切片
 * 环境；本文件锁两件事——含海外店名单时 sim 快进数字、以及这两个函数
 * 仅存在于全局时 sim 数字不变（若日后有意把海外系数接进 sim，须同步
 * 改此处锚点并注明口径变更）。 */
import { test, expect } from 'vitest';
import { createContext, runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const SIM_SRC = fs.readFileSync(path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', 'sim.js'), 'utf8');
function ev(ctx, code) { return runInContext(code, ctx); }

/* 与 sim-perf.test.js mkLean 同构的确定性精简世界 */
function mkLean(n) {
  const stores = [];
  for (let i = 1; i <= n; i++) {
    stores.push({
      id: i, name: i === 1 ? '天河城店' : '门店' + i, city: '广州', zone: '天河区',
      seats: 32 + ((i * 37) % 33), staff: 6 + ((i * 53) % 8),
      area: 180 + ((i * 91) % 161), health: 75 + ((i * 29) % 21), mgr: '陈晨',
    });
  }
  const ctx = {
    console, gDay: 214, gMin: 630, GAME_CASH: 265700, GAME_LOAN: 1800000,
    BIZ: {
      storesX: stores,
      inv: [['青菜（时令）', '390 斤', '260 斤', 1.5, '告急'], ['五花肉（冷鲜）', '1,240 斤', '186 斤', 6.7, '正常']],
      pos: [['PO-2026-0901', '白云肉联食品', '肉类', 28600, '已发货']],
    },
    DEPTS: [], EMP: [], XTASK: [], APPR: [],
  };
  createContext(ctx);
  runInContext(SIM_SRC, ctx, { filename: 'sim.js' });
  ev(ctx, 'SIM_V1_FALLBACK = true; SIM.reset(); SIM.bind();');
  return ctx;
}

/* 新系统系数桩：函数名/就绪旗与真实模块出口逐字一致（founder2 代行、
 * riskmgmt 出险、digital 数字化、brands 品牌、world 世界事件、
 * storeops 运营/装修、营销实验、竞争价格），量级取各系统封顶内
 * 的真实值（代行 ±2% 内取 0.98、出险店来客 0.6、数字化出餐 +10%/+25% 等）。
 * 切片环境只捕获存在性与函数引用、函数本体逐店现调，故桩的逐店差异
 * （id 取模）能锁住「系数逐店现算」不被缓存串店。 */
const HOOKS = {
  dlg: 'globalThis.fdr2DelegatedOpsFactor = function (day) { return 0.98; };',
  risk: 'globalThis.riskmgmtStoreTrafficFactor = function (id, day) { return (id % 17 === 0) ? 0.6 : 1; };',
  digital: 'globalThis.digitalStoreEffect = function (id) { return { speedPct: (id % 5 === 0) ? 25 : 10, laborSavePct: 5 }; };',
  brand: 'globalThis.BRANDS_READY = true; globalThis.brandDailyFlowFactor = function (store) { return (store.id % 3 === 0) ? 1.08 : 1.02; };',
  wev: 'globalThis.WEV_READY = true; globalThis.wevFactors = function (store) { return { traffic: (store.id % 7 === 0) ? 0.9 : 1.05 }; };',
  ops: 'globalThis.STOREOPS_READY = true; globalThis.storeOpsTrafficFactor = function (store, day) { return (store.id % 4 === 0) ? 1.06 : 1; }; globalThis.storeDesignTicketFactor = function (store) { return (store.id % 6 === 0) ? 1.1 : 1; };',
  ab: 'globalThis.ABTEST_READY = true; globalThis.abTrafficFactor = function (store, day) { return (store.id % 2 === 0) ? 1.04 : 0.99; };',
  price: 'globalThis.RIVALS_READY = true; globalThis.rivalGetPriceFactor = function (store) { return (store.id % 5 === 0) ? 0.95 : 1.03; };',
};
const ALL_HOOKS = Object.values(HOOKS).join('\n');

/* 整数口径快照：价格/设计系数开启时 rev/profit/cash 带小数分，
 * 锚点一律锁整数分字段（revC/profitC 合计、cashC 四舍五入到分）。 */
function snapInt(g) {
  const ls = ev(g, 'SIM.lastSettle');
  return {
    day: ls.day, orders: ls.orders,
    revC: ls.perStore.reduce((a, x) => a + x.revC, 0),
    profitC: ls.perStore.reduce((a, x) => a + x.profitC, 0),
    hash: ls.perStore.reduce((a, x) => a + x.revC * 3 + x.profitC * 5 + x.traffic * 7, 0),
    cashC: Math.round(ev(g, 'GAME_CASH') * 100),
  };
}
function runDays(n, seed, days, setup) {
  const g = mkLean(n);
  if (setup) ev(g, setup);
  if (seed) ev(g, `SIM.setSeed(${seed})`);
  const t0 = Date.now();
  for (let d = 0; d < days; d++) ev(g, 'SIM.tick(1440)');
  return { g, ms: Date.now() - t0 };
}

test('语义锚点扩充：更多店数档位/长跑/新种子逐分不变', () => {
  /* n=1 时结算仍含聚合店（总量口径 68），数字大是既有口径、非异常。 */
  const cases = [
    { n: 1, seed: 0, days: 3, day: 216, rev: 371547, profit: 157061, orders: 11259, hash: 190072483, cash: 629036 },
    { n: 20, seed: 3, days: 3, day: 216, rev: 486288, profit: 231449, orders: 14736, hash: 261712832, cash: 845650 },
    { n: 120, seed: 11, days: 2, day: 215, rev: 903276, profit: 436615, orders: 27372, hash: 489481964, cash: 1019935 },
    { n: 68, seed: 99, days: 5, day: 218, rev: 514206, profit: 248602, orders: 15582, hash: 278668734, cash: 1481348 },
    { n: 8, seed: 123, days: 3, day: 216, rev: 487740, profit: 229938, orders: 14780, hash: 261392860, cash: 849564 },
  ];
  for (const c of cases) {
    const { g, ms } = runDays(c.n, c.seed, c.days);
    const ls = ev(g, 'SIM.lastSettle');
    console.log(`[v273-perf] n=${c.n} seed=${c.seed} ${c.days}天快进 ${ms}ms`);
    expect(ls.day, `n=${c.n} seed=${c.seed}`).toBe(c.day);
    expect(ls.rev).toBe(c.rev);
    expect(ls.profit).toBe(c.profit);
    expect(ls.orders).toBe(c.orders);
    expect(snapInt(g).hash).toBe(c.hash);
    expect(ev(g, 'GAME_CASH')).toBe(c.cash);
    expect(ev(g, 'SIM._sliceEnv')).toBe(null);
  }
}, 120000);

test('语义锚点扩充：代行/出险保险单开时快进数字不变', () => {
  const dlg = runDays(68, 42, 3, HOOKS.dlg);
  expect(snapInt(dlg.g)).toEqual(
    { day: 216, orders: 17340, revC: 57222000, profitC: 28456440, hash: 314069580, cashC: 94955500 });
  const risk = runDays(68, 42, 3, HOOKS.risk);
  expect(snapInt(risk.g)).toEqual(
    { day: 216, orders: 17343, revC: 57231900, profitC: 28462578, hash: 314129991, cashC: 94973900 });
  /* 单开系数须真的改变经营数字（锚点不是空转世界）：
   * 与 v2.71 同规模无钩子锚点（68 店 seed0 3 天 rev 572781）不同种子，
   * 这里改与同种子无钩子对照组比订单数。 */
  const base = runDays(68, 42, 3);
  expect(snapInt(dlg.g).orders).not.toBe(snapInt(base.g).orders);
  expect(snapInt(risk.g).orders).not.toBe(snapInt(base.g).orders);
}, 120000);

test('语义锚点扩充：新系统系数全开时快进数字不变（68/20 店）', () => {
  const a = runDays(68, 42, 3, ALL_HOOKS);
  console.log(`[v273-perf] 全开系数 68 店 3 天快进 ${a.ms}ms`);
  expect(snapInt(a.g)).toEqual(
    { day: 216, orders: 17359, revC: 59002738, profitC: 29560495, hash: 324932202, cashC: 97735362 });
  expect(ev(a.g, 'SIM._sliceEnv')).toBe(null);
  const b = runDays(20, 7, 2, ALL_HOOKS);
  expect(snapInt(b.g)).toEqual(
    { day: 215, orders: 14887, revC: 50563348, profitC: 24284077, hash: 273214638, cashC: 72994503 });
}, 120000);

test('语义锚点扩充：含海外店名单快进不变，海外系数函数在场不进 sim', () => {
  const overseasSetup = `(() => { const c = ['新加坡', '吉隆坡', '曼谷', '雅加达', '胡志明市', '马尼拉', '金边', '仰光'];
    for (let i = 12; i < 20; i++) { BIZ.storesX[i].city = c[i - 12]; BIZ.storesX[i].zone = '海外'; BIZ.storesX[i].name = '行无疆·' + c[i - 12] + '店'; } })();`;
  const mix = runDays(20, 7, 3, overseasSetup);
  expect(snapInt(mix.g)).toEqual(
    { day: 216, orders: 15998, revC: 52793400, profitC: 25666708, hash: 286825726, cashC: 94534500 });
  /* 海外来客系数只在 overseas.js 日结侧乘算（见文件头）：函数仅存在于
   * 全局时 sim 数字须逐位不变；若被误接进 sim 切片，此断言先红。 */
  const withFn = runDays(20, 7, 3, overseasSetup +
    'globalThis.overseasStoreGuestFactor = function (id, day) { return 0.85; };' +
    'globalThis.overseasDebtTrafficFactor = function (id, day) { return 0.9; };');
  expect(snapInt(withFn.g)).toEqual(snapInt(mix.g));
  /* 海外名单 + 新系统全开 */
  const all = runDays(20, 7, 3, overseasSetup + ALL_HOOKS);
  expect(snapInt(all.g)).toEqual(
    { day: 216, orders: 16673, revC: 56653707, profitC: 28060097, hash: 310378317, cashC: 101054610 });
}, 120000);

test('语义锚点扩充：聚合批次新种子/全开系数/连生 3 天/总量 200 店', () => {
  function aggSnap(g) {
    return ev(g, `({ len: SIM._aggBatches.length,
      orders: SIM._aggBatches.reduce((a, e) => a + e.payload.orders, 0),
      amtC: SIM._aggBatches.reduce((a, e) => a + e.payload.amountC, 0),
      hash: SIM._aggBatches.reduce((a, e, i) => a + e.payload.orders * (i + 1) + e.payload.amountC * 3 + e.payload.lost * 7 + e.payload.bad * 11, 0),
      idxN: Object.values(SIM._aggDayIndex).reduce((a, d) => a + Object.values(d).reduce((b, x) => b + x.n, 0), 0),
      envNull: SIM._sliceEnv === null })`);
  }
  let g = mkLean(8);
  ev(g, 'SIM.setSeed(42); SIM._aggGenDay(215);');
  expect(aggSnap(g)).toEqual({ len: 840, orders: 11246, amtC: 37111800, hash: 116151834, idxN: 11246, envNull: true });

  g = mkLean(8);
  ev(g, ALL_HOOKS);
  ev(g, 'SIM._aggGenDay(214);');
  expect(aggSnap(g)).toEqual({ len: 840, orders: 9419, amtC: 32015181, hash: 100039743, idxN: 9419, envNull: true });

  g = mkLean(8);
  ev(g, 'SIM._aggGenDay(214); SIM._aggGenDay(215); SIM._aggGenDay(216);');
  expect(aggSnap(g)).toEqual({ len: 2520, orders: 35095, amtC: 115813500, hash: 395996861, idxN: 35095, envNull: true });

  /* 总量 200 店（8 详细 + 192 聚合）：GAME.state.stores.total 口径 */
  g = mkLean(8);
  ev(g, `globalThis.GAME = { state: { stores: { total: 200, list: BIZ.storesX },
    time: { day: 214, min: 630 }, money: { cash: GAME_CASH, loan: GAME_LOAN } } };`);
  ev(g, 'SIM._aggGenDay(214);');
  expect(aggSnap(g)).toEqual({ len: 2688, orders: 28920, amtC: 95436000, hash: 325418269, idxN: 28920, envNull: true });
});

test('切片环境不串档：reset/模拟读档后系数恒定，快进数字与对照组逐位一致', () => {
  const control = runDays(20, 5, 2);
  const expected = { day: 215, orders: 14024, revC: 46279200, profitC: 21664304, hash: 247257288, cashC: 68010100 };
  expect(snapInt(control.g)).toEqual(expected);

  const g = mkLean(20);
  ev(g, HOOKS.dlg + HOOKS.risk);
  ev(g, 'SIM.setSeed(5); SIM.tick(1440);');
  expect(ev(g, 'SIM._sliceEnv')).toBe(null);
  /* 模拟读档：系数函数随旧档消失、塞入陈旧切片环境（价格×2/代行×0.5），
   * 再走读档同款 reset({keepCust2DayStats, keepEmp3DayStats})。
   * 门店健康/库存/现金/日期是存档侧状态、由读档恢复（reset 本身不清，
   * 实测健康演化是 reset 后数字差异的唯一来源），此处按存档口径恢复；
   * 切片环境不在恢复清单内，须被 reset 清空且不影响后续系数。 */
  ev(g, `globalThis.fdr2DelegatedOpsFactor = undefined;
    globalThis.riskmgmtStoreTrafficFactor = undefined;
    SIM._sliceEnv = { priceFn: function () { return 2; }, dlgFn: function () { return 0.5; } };
    gDay = 214; gMin = 630; GAME_CASH = 265700; GAME_LOAN = 1800000;
    BIZ.inv = [['青菜（时令）', '390 斤', '260 斤', 1.5, '告急'], ['五花肉（冷鲜）', '1,240 斤', '186 斤', 6.7, '正常']];
    BIZ.storesX.forEach((s, i) => { s.health = 75 + (((i + 1) * 29) % 21);
      delete s.revTotal; delete s.profitTotal; delete s.revenue; delete s.profit; });
    SIM.reset({ keepCust2DayStats: true, keepEmp3DayStats: true });
    SIM.bind(); SIM.setSeed(5);`);
  expect(ev(g, 'SIM._sliceEnv')).toBe(null);
  ev(g, 'SIM.tick(1440); SIM.tick(1440);');
  expect(snapInt(g)).toEqual(expected);
  expect(ev(g, 'SIM._sliceEnv')).toBe(null);
}, 120000);

test('切片环境不串档：系数恒定/换人/消失逐切片生效，环境捕获身份正确', () => {
  const g = mkLean(8);
  const probe = 'SIM.expectedTraffic({ id: 999, seats: 69, staff: 10, health: 80 }, 214)';
  expect(ev(g, probe)).toBe(229);
  ev(g, HOOKS.dlg);
  expect(ev(g, probe)).toBe(224); // 代行 0.98
  ev(g, 'globalThis.riskmgmtStoreTrafficFactor = function (id) { return id === 999 ? 0.6 : 1; };');
  expect(ev(g, probe)).toBe(135); // 代行 × 出险 0.6
  /* 函数换人：下一切片吃新函数，不吃旧环境捕获的引用 */
  ev(g, 'globalThis.fdr2DelegatedOpsFactor = function () { return 1.02; };' +
        'globalThis.riskmgmtStoreTrafficFactor = undefined;');
  expect(ev(g, probe)).toBeGreaterThan(229);
  /* 全部消失 + reset：系数回到无钩子恒定值 */
  ev(g, 'globalThis.fdr2DelegatedOpsFactor = undefined; SIM.reset(); SIM.bind();');
  expect(ev(g, 'SIM._sliceEnv')).toBe(null);
  expect(ev(g, probe)).toBe(229);

  /* _mkSliceEnv 捕获的是当前函数本体；调用它本身不落 SIM._sliceEnv */
  ev(g, HOOKS.dlg + HOOKS.risk + HOOKS.digital);
  expect(ev(g, `(() => { const e = SIM._mkSliceEnv(); return {
    dlg: e.dlgFn === fdr2DelegatedOpsFactor,
    risk: e.riskFn === riskmgmtStoreTrafficFactor,
    digital: e.digitalFn === digitalStoreEffect,
    price: e.priceFn, envStillNull: SIM._sliceEnv === null }; })()`))
    .toEqual({ dlg: true, risk: true, digital: true, price: null, envStillNull: true });
  ev(g, 'globalThis.fdr2DelegatedOpsFactor = undefined;' +
        'globalThis.riskmgmtStoreTrafficFactor = undefined;' +
        'globalThis.digitalStoreEffect = undefined;');
  expect(ev(g, `(() => { const e = SIM._mkSliceEnv();
    return { dlg: e.dlgFn, risk: e.riskFn, digital: e.digitalFn }; })()`))
    .toEqual({ dlg: null, risk: null, digital: null });
});

test('切片环境不串档：聚合生成重入恢复旧环境，环境不进快照', () => {
  const g = mkLean(8);
  expect(ev(g, `(() => { const prev = { marker: 1 }; SIM._sliceEnv = prev;
    SIM._aggGenDay(214); const ok = SIM._sliceEnv === prev;
    SIM._sliceEnv = null; return ok; })()`)).toBe(true);
  ev(g, 'SIM.tick(1440);');
  expect(ev(g, 'SIM._sliceEnv')).toBe(null);
  const keys = ev(g, 'Object.keys(SIM.snapshot())');
  expect(keys).not.toContain('_sliceEnv');
  expect(JSON.stringify(ev(g, 'SIM.snapshot()'))).not.toContain('priceFn');
}, 120000);
