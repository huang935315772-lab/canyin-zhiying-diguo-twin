/* v2.71 性能优化语义等价测试：68 店快进贴线优化（切片环境 _mkSliceEnv）。
 * 优化手法：模块就绪检查（CUST2/DELIV/RIVALS/STOREOPS/EVLOG/SIM2/GAME 等
 * typeof 缺失全局检查）从每店每切片提到每切片一次，函数本体仍现调；
 * flowState/_storeCfg 缓存命中内联。预算一字不动（lean 68 店 ≤150ms 在
 * sim-perf.test.js），本文件只锁语义：
 * ① 优化前实测锚点逐分不变（lean 世界多规模/多种子，数字取自优化前
 *    同夹具快照，见下）；
 * ② 切片环境不残留：tick 外恒 null、reset 清空、模块在切片之间出现/
 *    消失下一切片即生效（防串档：环境每切片新建、从不入存档）；
 * ③ 切片外直调路径（flowTick/_ev）走原逐次检查、行为不变。 */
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

function snap(g) {
  const ls = ev(g, 'SIM.lastSettle');
  return {
    day: ls.day, rev: ls.rev, profit: ls.profit, orders: ls.orders,
    perStoreHash: ls.perStore.reduce((a, x) => a + x.revC * 3 + x.profitC * 5 + x.traffic * 7, 0),
    cash: ev(g, 'GAME_CASH'), today: ev(g, 'SIM.today'),
  };
}

test('语义锚点：优化前后经营数字逐分不变（多规模/多种子）', () => {
  /* 锚点为 v2.71 优化前同夹具实测快照；任一数字漂移即优化改了语义。 */
  const cases = [
    { n: 8, seed: 0, days: 3, day: 216, rev: 526548, profit: 254588, orders: 15956, hash: 285369972, cash: 872351 },
    { n: 8, seed: 42, days: 3, day: 216, rev: 523908, profit: 252595, orders: 15876, hash: 283583012, cash: 919744 },
    { n: 68, seed: 0, days: 3, day: 216, rev: 572781, profit: 284913, orders: 17357, hash: 314411909, cash: 904786 },
    { n: 68, seed: 42, days: 2, day: 215, rev: 469227, profit: 220706, orders: 14219, hash: 251222003, cash: 665110 },
    { n: 200, seed: 7, days: 2, day: 215, rev: 1504305, profit: 726925, orders: 45585, hash: 815075145, cash: 1521598 },
  ];
  for (const c of cases) {
    const g = mkLean(c.n);
    if (c.seed) ev(g, `SIM.setSeed(${c.seed})`);
    for (let d = 0; d < c.days; d++) ev(g, 'SIM.tick(1440)');
    const s = snap(g);
    expect(s.day, `n=${c.n} seed=${c.seed}`).toBe(c.day);
    expect(s.rev).toBe(c.rev);
    expect(s.profit).toBe(c.profit);
    expect(s.orders).toBe(c.orders);
    expect(s.perStoreHash).toBe(c.hash);
    expect(s.cash).toBe(c.cash);
  }
}, 120000);

test('切片环境不残留：tick 外恒 null，reset 清空', () => {
  const g = mkLean(68);
  expect(ev(g, 'SIM._sliceEnv')).toBe(null);
  ev(g, 'SIM.tick(1440)');
  expect(ev(g, 'SIM._sliceEnv')).toBe(null);
  ev(g, 'SIM._sliceEnv = { stale: true }; SIM.reset();');
  expect(ev(g, 'SIM._sliceEnv')).toBe(null);
});

test('模块切片间出现/消失下一切片即生效（EVLOG 路由不串档）', () => {
  const g = mkLean(8);
  ev(g, 'SIM.tick(720)');
  const tierB0 = ev(g, 'SIM._tierB.length');
  expect(tierB0).toBeGreaterThan(0); // 无 EVLOG 时走 SIM._tierB 回退
  /* EVLOG 在切片之间出现：下一切片的结账事件应改走 EVLOG，不再进回退缓冲 */
  ev(g, `globalThis.__rec = 0; globalThis.__tierB = 0;
    globalThis.EVLOG = { record: function () { __rec++; }, recordTierB: function () { __tierB++; } };`);
  ev(g, 'SIM.tick(720)');
  expect(ev(g, '__rec')).toBeGreaterThan(0);
  expect(ev(g, '__tierB')).toBeGreaterThan(0);
  expect(ev(g, 'SIM._tierB.length')).toBe(tierB0);
  /* EVLOG 消失：再下一切片回到回退缓冲 */
  ev(g, 'globalThis.EVLOG = undefined;');
  ev(g, 'SIM.tick(720)');
  expect(ev(g, 'SIM._tierB.length')).toBeGreaterThan(tierB0);
});

test('价格系数函数切片间出现即生效（不吃旧切片的存在性结论）', () => {
  const control = mkLean(68);
  ev(control, 'SIM.tick(1440); SIM.tick(1440);');
  const g = mkLean(68);
  ev(g, 'SIM.tick(1440);');
  /* 只置就绪旗 + 价格函数（不置 RIVALS 本体，竞争系数口径不变）：
   * 结账单价翻倍，次日营收应明显高于对照组同日。 */
  ev(g, 'globalThis.RIVALS_READY = true; globalThis.rivalGetPriceFactor = function () { return 2; };');
  ev(g, 'SIM.tick(1440);');
  const revControl = ev(control, 'SIM.lastSettle.rev');
  const revPriced = ev(g, 'SIM.lastSettle.rev');
  expect(revPriced).toBeGreaterThan(revControl * 1.5);
  /* 撤掉后恢复原口径：再跑一天与对照组同节奏（订单数同量级、营收回落） */
  ev(g, 'globalThis.RIVALS_READY = false;');
  ev(g, 'SIM.tick(1440);');
  expect(ev(g, 'SIM.lastSettle.rev')).toBeLessThan(revPriced * 0.75);
}, 120000);

test('切片外直调走原路径：flowTick 与 _ev 行为不变', () => {
  const g = mkLean(8);
  expect(ev(g, 'SIM._sliceEnv')).toBe(null);
  ev(g, 'SIM.flowTick(BIZ.storesX[1], 600);');
  expect(ev(g, 'SIM.flows[2].todayPaid')).toBeGreaterThan(0);
  expect(ev(g, 'SIM.today.orders')).toBeGreaterThan(0);
  const before = ev(g, 'SIM._tierB.length');
  const e = ev(g, `SIM._ev('store.pay', 2, { count: 1, amountC: 3300 })`);
  expect(e.kind).toBe('store.pay');
  expect(ev(g, 'SIM._tierB.length')).toBe(before + 1);
  /* expectedTraffic 切片外直调与切片内同值（GAME 出现前后不变） */
  const t0 = ev(g, 'SIM.expectedTraffic(BIZ.storesX[1], 214)');
  ev(g, 'globalThis.GAME = { version: function () { return 7; }, state: { dishes: { menuVer: 3 } } }; globalThis.DISH_READY = true;');
  expect(ev(g, 'SIM.expectedTraffic(BIZ.storesX[1], 214)')).toBe(t0);
});
