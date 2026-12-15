/* v2.72 性能二期语义等价测试：200 店与全栈继续优化，预算一字不动
 * （lean 68 店 ≤150ms / 200 店 ≤550ms / 全栈 ≤1200ms 在 sim-perf.test.js）。
 * 本轮手法（全在 sim.js）：切片环境扩展到逐客/配送/emp3 钩子与 Tier B
 * 落点数组；_aggGenDay 整日共用一份切片环境 + RNG 内联；_flowAll 环境
 * 先行、门店表走环境解析；V1 管线本地变量算完整步再写回（外部调用前
 * 先写回、调用后重读）；_consumeByEvents 键表/分母/行缓存提循环外；
 * SIM.data 每方法单次解析 GAME。本文件只锁语义：
 * ① 优化前实测锚点逐分不变（lean 200 店、聚合批次、库存扣减）；
 * ② 聚合批次的事件路由随模块在生成之间出现/消失即时切换、环境不残留；
 * ③ 价格系数函数在聚合生成之间出现即生效（不吃旧环境结论）；
 * ④ V1 管线外部配送回调改 flow 字段不被本地写回覆盖；
 * ⑤ SIM.data 适配层形状口径不变（state 优先、扁平其次、非对象 GAME 回退）。 */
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

test('语义锚点：200 店经营数字与优化前逐分不变', () => {
  const g = mkLean(200);
  ev(g, 'SIM.setSeed(7); SIM.tick(1440); SIM.tick(1440);');
  const ls = ev(g, 'SIM.lastSettle');
  expect(ls.day).toBe(215);
  expect(ls.rev).toBe(1504305);
  expect(ls.profit).toBe(726925);
  expect(ls.orders).toBe(45585);
  expect(ev(g, 'GAME_CASH')).toBe(1521598);
  expect(ev(g, 'SIM._sliceEnv')).toBe(null);
}, 120000);

test('语义锚点：聚合批次逐批不变（RNG 内联 + 环境共用）', () => {
  const g = mkLean(8);
  ev(g, 'SIM._aggGenDay(214)');
  expect(ev(g, 'SIM._aggBatches.length')).toBe(840);
  expect(ev(g, 'SIM._aggBatches.reduce((a, e) => a + e.payload.orders, 0)')).toBe(8907);
  expect(ev(g, 'SIM._aggBatches.reduce((a, e) => a + e.payload.amountC, 0)')).toBe(29393100);
  expect(ev(g, 'SIM._aggBatches.reduce((a, e, i) => a + e.payload.orders * (i + 1) + e.payload.amountC * 3 + e.payload.lost * 7 + e.payload.bad * 11, 0)')).toBe(91961147);
  expect(ev(g, 'Object.values(SIM._aggDayIndex[214]).reduce((a, x) => a + x.n, 0)')).toBe(8907);
  expect(ev(g, 'Object.values(SIM._aggDayIndex[214]).reduce((a, x) => a + x.amtC, 0)')).toBe(29393100);
  expect(ev(g, 'SIM._sliceEnv')).toBe(null);
});

test('聚合批次路由随 EVLOG 出现/消失即时切换，环境不残留', () => {
  const g = mkLean(8);
  ev(g, 'SIM._aggGenDay(214)');
  const tierB0 = ev(g, 'SIM._tierB.length');
  expect(tierB0).toBe(840); // 无 EVLOG 时批次进 SIM._tierB 回退缓冲
  ev(g, `globalThis.__tierB = 0;
    globalThis.EVLOG = { record: function () {}, recordTierB: function () { __tierB++; } };`);
  ev(g, 'SIM._aggGenDay(215)');
  expect(ev(g, '__tierB')).toBe(840);
  expect(ev(g, 'SIM._tierB.length')).toBe(tierB0);
  expect(ev(g, 'SIM._sliceEnv')).toBe(null);
  ev(g, 'globalThis.EVLOG = undefined;');
  ev(g, 'SIM._aggGenDay(216)');
  expect(ev(g, 'SIM._tierB.length')).toBe(tierB0 + 840);
  expect(ev(g, 'SIM._sliceEnv')).toBe(null);
});

test('价格系数函数在聚合生成之间出现即生效', () => {
  const control = mkLean(8);
  ev(control, 'SIM._aggGenDay(214)');
  const amtControl = ev(control, 'SIM._aggBatches.reduce((a, e) => a + e.payload.amountC, 0)');
  const g = mkLean(8);
  ev(g, 'globalThis.RIVALS_READY = true; globalThis.rivalGetPriceFactor = function () { return 2; };');
  ev(g, 'SIM._aggGenDay(214)');
  /* 订单数同口径（RIVALS 本体不在场，竞争系数不变），金额恰翻倍 */
  expect(ev(g, 'SIM._aggBatches.reduce((a, e) => a + e.payload.orders, 0)'))
    .toBe(ev(control, 'SIM._aggBatches.reduce((a, e) => a + e.payload.orders, 0)'));
  expect(ev(g, 'SIM._aggBatches.reduce((a, e) => a + e.payload.amountC, 0)')).toBe(amtControl * 2);
});

test('语义锚点：库存按事件扣减结果不变（行缓存/键表外提）', () => {
  const g = mkLean(68);
  ev(g, 'SIM.tick(1440); SIM.tick(1440);');
  expect(ev(g, 'JSON.stringify(BIZ.inv)')).toBe(
    JSON.stringify([['青菜（时令）', '0 斤', '260 斤', 0.1, '告急'], ['五花肉（冷鲜）', '0 斤', '186 斤', 0.1, '告急']]));
  expect(ev(g, 'SIM._invEvents.length')).toBe(1224);
}, 120000);

test('V1 管线：外部配送回调改 flow 字段不被本地写回覆盖', () => {
  const g = mkLean(8);
  ev(g, `globalThis.DELIV_READY = true;
    globalThis.delivDemandFactor = function () { return 1; };
    globalThis.delivFromFlow = function (store, d) { SIM.flows[store.id].served += 100; };`);
  const st = ev(g, 'BIZ.storesX[1]');
  ev(g, 'SIM.flows[2].ready = 6;');
  ev(g, 'SIM._flowStep(BIZ.storesX[1], 5, 12, true, 1, 0, 5 / 3, 5 / 8, 5 / 20, 5 / 35);');
  expect(st.id).toBe(2);
  /* served 被外部 +100 后再加堂食份、减用餐结账份，量级仍在百位 */
  expect(ev(g, 'SIM.flows[2].served')).toBe(90);
});

test('SIM.data 适配层形状口径不变', () => {
  const g = mkLean(8);
  expect(ev(g, 'SIM.data.stores().length')).toBe(8); // 无 GAME 走 BIZ
  ev(g, 'globalThis.GAME = { stores: [{ id: 99 }], time: { day: 300, min: 60 }, money: { cash: 5, loan: 6 } };');
  expect(ev(g, 'SIM.data.stores()[0].id')).toBe(99); // 扁平形状
  expect(ev(g, 'SIM.data.day()')).toBe(300);
  expect(ev(g, 'SIM.data.cash()')).toBe(5);
  ev(g, `globalThis.GAME = { stores: [{ id: 99 }], state: {
    stores: { list: [{ id: 7 }] }, time: { day: 301, min: 61 }, money: { cash: 8, loan: 9 } } };`);
  expect(ev(g, 'SIM.data.stores()[0].id')).toBe(7); // state 优先于扁平
  expect(ev(g, 'SIM.data.day()')).toBe(301);
  expect(ev(g, 'SIM.data.cash()')).toBe(8);
  ev(g, 'globalThis.GAME = function () {}; GAME.stores = [{ id: 55 }];');
  expect(ev(g, 'SIM.data.stores().length')).toBe(8); // 非对象 GAME 回退 BIZ
  ev(g, 'globalThis.GAME = undefined;');
  expect(ev(g, 'SIM.data.stores().length')).toBe(8);
});
