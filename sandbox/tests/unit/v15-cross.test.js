/* v1.5 跨系统咬合深测（测试组）：
 * ① kitchen prepFactor 在 delivery 出餐行只乘一次（place 与 accept 两处均为
 *    「重算基数 × 因子」，accept 覆盖 place、不叠乘）；
 * ② platform 履约分读 delivery 实测 _cookMin（已含因子，不二次换算）；
 * ③ money 守卫：钱不够 spend 拒绝且现金未动（全系统共用出口）；
 * ④ 关域回归：不加载任何 v1.5 模块时基线 sel/mut 不存在这些注入口、行为不变；
 * ⑤ backend 拼装后确认：save-cloud 既有 28 项由 save-cloud.test.js 覆盖，
 *    本文件只验拼装环境下 TwinCloud 接口形状与槽位注册表不回归。 */
import { test, expect } from 'vitest';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createGame, ev, put } from './harness.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const load = (g, f) => runInContext(fs.readFileSync(path.join(SB, f), 'utf8'), g, { filename: f });

test('prepFactor 只乘一次：place 后 _cookMin = round(基数×因子)，accept 重算后仍是单乘结果', () => {
  const g = createGame();
  load(g, 'delivery.js');
  ev(g, 'delivState()');
  // 桩因子 0.5：若叠乘两次结果会是基数×0.25
  ev(g, 'GAME.sel.kitchenPrepFactor = function () { return 0.5; }');
  ev(g, 'GAME.state.time.min = 12 * 60'); // 营业时段内（接单查 7:00–22:00）
  const o = ev(g, `GAME.mut.delivery.placeOrder({ storeId: 1, type: 'delivery', amount: 50, distKm: 2 })`);
  expect(o).toBeTruthy();
  expect(o._cookMin).toBe(4); // 基数 8（无排队）× 0.5
  const acc = ev(g, `GAME.mut.delivery.acceptOrder('${o.id}')`);
  expect(acc).toBe(true);
  const o2 = ev(g, `delivOrderById('${o.id}')`);
  // accept 时队列里已有本单：基数 = 8 + min(10, 1×2) = 10，单乘 0.5 → 5；若叠乘两次会是 round(10×0.25)=3
  expect(o2._cookMin).toBe(5);
  expect(o2._cookMin).toBe(Math.round((8 + Math.min(10, ev(g, `delivCookingCount(1)`) * 2)) * 0.5));
});

test('prepFactor 守卫：无厨房模块时 _cookMin 为原始基数（关域不改变基线）', () => {
  const g = createGame();
  load(g, 'delivery.js');
  ev(g, 'delivState()');
  const o = ev(g, `GAME.mut.delivery.placeOrder({ storeId: 1, type: 'delivery', amount: 50, distKm: 2 })`);
  expect(o._cookMin).toBe(8);
});

test('platform 读实测 _cookMin：delivery 订单（经因子缩短后）均值直接进 platCookAvg，无二次缩短', () => {
  const g = createGame();
  load(g, 'delivery.js'); load(g, 'competition/rivals.js'); load(g, 'platform/platforms.js');
  ev(g, 'delivState()');
  ev(g, 'GAME.sel.kitchenPrepFactor = function () { return 0.5; }');
  const o = ev(g, `GAME.mut.delivery.placeOrder({ storeId: 1, type: 'delivery', amount: 50, distKm: 2 })`);
  expect(o._cookMin).toBe(4);
  const avg = ev(g, 'platCookAvg(1, GAME.state.time.day)');
  expect(avg).toBe(4); // 若 platform 再乘一次因子会变 2
});

test('money 守卫（全系统共用出口）：spend 超现金被拒、现金未动、不留负数流水', () => {
  const g = createGame();
  const cash0 = ev(g, 'GAME.sel.cash()');
  const j0 = ev(g, 'GAME.state.money.journal.length');
  const r = ev(g, `GAME.mut.money.spend(${cash0 + 100000}, "深测超额支出")`);
  expect(r === false || (r && r.ok === false)).toBe(true);
  expect(ev(g, 'GAME.sel.cash()')).toBe(cash0);
  expect(ev(g, 'GAME.state.money.journal.length')).toBe(j0);
  // 恰好花完合法
  ev(g, `GAME.mut.money.spend(${cash0}, "深测花完")`);
  expect(ev(g, 'GAME.sel.cash()')).toBe(0);
});

test('关域回归：不加载 v1.5 模块时七系统注入口均不存在，advance 7 天现金/营收走基线', () => {
  const g = createGame();
  for (const k of ['kitchenPrepFactor', 'kitchenCoverage', 'franchisePressure', 'platExposureFactor', 'memberShare', 'acqMarketList', 'brandList', 'crisisActive']) {
    expect(ev(g, `typeof GAME.sel.${k}`)).toBe('undefined');
  }
  const cash0 = ev(g, 'GAME.sel.cash()');
  ev(g, 'GAME.mut.time.advanceDays(7)');
  expect(ev(g, 'GAME.sel.cash()')).toBe(cash0); // 无任何新系统在暗处动钱
});

test('backend 拼装后接口形状：window.TwinCloud 存在、status 含 slots 槽位注册表', () => {
  const g = createGame();
  load(g, 'sim.js'); load(g, 'twinsave.js'); load(g, 'save.js'); load(g, 'save-cloud.js');
  put(g, '__atob', (s) => Buffer.from(String(s), 'base64').toString('binary'));
  ev(g, `
    globalThis.__mem = {};
    globalThis.localStorage = {
      getItem: function (k) { return (k in globalThis.__mem) ? globalThis.__mem[k] : null; },
      setItem: function (k, v) { globalThis.__mem[k] = String(v); },
      removeItem: function (k) { delete globalThis.__mem[k]; }
    };
    globalThis.atob = globalThis.__atob;
  `);
  expect(ev(g, 'typeof window.TwinCloud')).toBe('object');
  expect(ev(g, 'typeof window.TwinCloud.syncNow')).toBe('function');
  const st = ev(g, 'window.TwinCloud.status()');
  expect(st).toBeTruthy();
  expect(JSON.stringify(st)).toContain('twin-main'); // 槽位注册表：主槽
  expect(JSON.stringify(st)).toContain('slot-1');
  expect(JSON.stringify(st)).toContain('settings');
});
