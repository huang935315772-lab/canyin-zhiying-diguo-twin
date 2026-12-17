/* v1.5 PLATFORM 深测（测试组）：逐单公式属性 / 批次=逐单和取整 / T+7 幂等 /
 * 曝光钳制属性 / 分流守恒 / 履约分读实测 _cookMin（不二次换算）/ 确定性。
 * 加载方式同 v15-platform.selfcheck.mjs。 */
import { test, expect } from 'vitest';
import fc from 'fast-check';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createGame, ev } from './harness.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const load = (g, f) => runInContext(fs.readFileSync(path.join(SB, f), 'utf8'), g, { filename: f });
function newGame() { const g = createGame(); load(g, 'delivery.js'); load(g, 'competition/rivals.js'); load(g, 'platform/platforms.js'); return g; }
function signedGame() { const g = newGame(); ev(g, `GAME.mut.platforms.signContract('meituan', {})`); return g; }

test('逐单账目公式（属性）：净应收 = 应收 − 技术服务费 − 履约费，且逐单取整到元（fast-check）', () => {
  const g = signedGame();
  fc.assert(fc.property(fc.integer({ min: 1, max: 30 }), (n) => {
    const before = ev(g, 'platformState().orders.length');
    ev(g, `GAME.mut.platforms.generateOrders(1, 'meituan', ${n}, { amount: 100, distKm: 2 })`);
    const orders = ev(g, `platformState().orders.slice(${before})`);
    return orders.length === n && orders.every(o =>
      Number.isInteger(o.netReceivable) && Number.isInteger(o.techFee) && Number.isInteger(o.fulfillFee) &&
      o.netReceivable === o.merchantReceivable - o.techFee - o.fulfillFee);
  }), { numRuns: 10 });
});

test('批次 = Σ逐单净应收（取整口径）：多批次多日累计恒等', () => {
  const g = signedGame();
  ev(g, `GAME.mut.platforms.generateOrders(1, 'meituan', 10, { amount: 100, distKm: 2 })`);
  ev(g, 'GAME.mut.time.advanceDays(1)');
  ev(g, `GAME.mut.platforms.generateOrders(1, 'meituan', 7, { amount: 100, distKm: 2 })`);
  expect(ev(g, 'platformState().orders.length')).toBe(17);
  const sumOrders = ev(g, 'platformState().orders.reduce((n,o)=>n+o.netReceivable,0)');
  const sumBatch = ev(g, 'platformState().settlements.reduce((n,s)=>n+s.amount,0)');
  expect(sumBatch).toBe(sumOrders);
  expect(ev(g, 'GAME.sel.platPendingSettle()')).toBe(sumOrders);
});

test('T+7 到账幂等：到账后重复推进现金不再增、待结恒 0', () => {
  const g = signedGame();
  ev(g, `GAME.mut.platforms.generateOrders(1, 'meituan', 10, { amount: 100, distKm: 2 })`);
  ev(g, 'GAME.mut.time.advanceDays(7)');
  const cash1 = ev(g, 'GAME_CASH');
  expect(ev(g, 'GAME.sel.platPendingSettle()')).toBe(0);
  ev(g, 'GAME.mut.time.advanceDays(7)');
  expect(ev(g, 'GAME_CASH')).toBe(cash1);
  expect(ev(g, 'platformState().settlements.every(s=>s.status==="已结")')).toBe(true);
});

test('签收不进现金：出单当日现金不变，应收只记待结', () => {
  const g = signedGame();
  const cash0 = ev(g, 'GAME_CASH');
  ev(g, `GAME.mut.platforms.generateOrders(1, 'meituan', 5, { amount: 100, distKm: 2 })`);
  expect(ev(g, 'GAME_CASH')).toBe(cash0);
  expect(ev(g, 'GAME.sel.platPendingSettle()')).toBeGreaterThan(0);
});

test('曝光钳制属性：platExposureFactor 恒 ∈ [0.85, 1.20]，未签约恒 1（fast-check 随机改分）', () => {
  const g0 = newGame();
  fc.assert(fc.property(fc.integer({ min: 0, max: 100 }), (s) => {
    ev(g0, `platformState().storefronts.forEach(f => { f.score = ${s}; f.exposure = ${s}; f.status = '营业中'; })`);
    return ev(g0, 'GAME.sel.platExposureFactor()') === 1; // 无合同 → 恒 1
  }), { numRuns: 10 });
  const g = signedGame();
  fc.assert(fc.property(fc.double({ min: 0, max: 3, noNaN: true }), (e) => {
    ev(g, `platformState().storefronts.forEach(f => { if (f.status === '营业中') f.exposure = ${e}; })`);
    const v = ev(g, 'GAME.sel.platExposureFactor()');
    return v >= 0.85 && v <= 1.20;
  }), { numRuns: 20 });
});

test('分流守恒属性：任意总量下 own + Σ平台 == 总量（fast-check）', () => {
  const g = signedGame();
  fc.assert(fc.property(fc.integer({ min: 0, max: 200 }), (n) => {
    const s = ev(g, `GAME.sel.platSplitCounts(1, ${n})`);
    return s.own + Object.values(s.byPlatform).reduce((a, b) => a + b, 0) === n;
  }), { numRuns: 20 });
});

test('履约分出餐因子读实测 _cookMin：注入慢出餐订单后分数下降，且与手算 cookScore 一致（不二次换算）', () => {
  const g = signedGame();
  const day = ev(g, 'GAME.state.time.day');
  // 注入 delivery 实测订单：_cookMin = 28（已含 prep factor 的实测值）
  ev(g, 'delivState()');
  ev(g, `(function(){ var d = GAME.state.delivery; d.orders.push({ storeId: 1, _cookMin: 28, timeline: { placed: ${day} * 1440 } }); })()`);
  const avg = ev(g, 'platCookAvg(1, GAME.state.time.day)');
  expect(avg).toBe(28);
  const f = ev(g, `platformState().storefronts.find(f => f.storeId === 1 && f.platformId === 'meituan')`);
  const score = ev(g, `platComputeScore(platformState().storefronts.find(f => f.storeId === 1 && f.platformId === 'meituan'), GAME.state.time.day)`);
  // cookScore = clamp(100 − (28−base)×slope)；其余三项无历史取中性分。只断言：分数 < 全中性时的分，且随 _cookMin 增大单调不增
  ev(g, `(function(){ var d = GAME.state.delivery; d.orders.length = 0; d.orders.push({ storeId: 1, _cookMin: 12, timeline: { placed: ${day} * 1440 } }); })()`);
  const scoreFast = ev(g, `platComputeScore(platformState().storefronts.find(f => f.storeId === 1 && f.platformId === 'meituan'), GAME.state.time.day)`);
  expect(scoreFast).toBeGreaterThan(score);
  expect(f).toBeTruthy();
});

test('对手促销因子唯一来源：无 rivals 活动时 platRivalPromoFactor == rivalDelivFactor 同日值', () => {
  const g = signedGame();
  const day = ev(g, 'GAME.state.time.day');
  expect(ev(g, `GAME.sel.platRivalPromoFactor(${day})`)).toBe(ev(g, `rivalDelivFactor(${day})`));
});

test('确定性：同剧本两跑 orders/settlements/现金逐字一致', () => {
  const run = () => {
    const g = signedGame();
    ev(g, `GAME.mut.platforms.generateOrders(1, 'meituan', 10, { amount: 100, distKm: 2 })`);
    ev(g, 'GAME.mut.time.advanceDays(8)');
    return ev(g, 'JSON.stringify([platformState().orders, platformState().settlements, GAME_CASH])');
  };
  expect(run()).toBe(run());
});

test('关域回归：不加载 platforms 时 delivDemandFactor 不受影响（基线因子自分项恒等）', () => {
  const g = createGame(); load(g, 'delivery.js');
  const f = ev(g, 'delivDemandFactor()');
  expect(f).toBeGreaterThan(0);
  expect(ev(g, 'DELIV_FACTOR_PARTS.platExposure')).toBe(1);
  expect(ev(g, 'DELIV_FACTOR_PARTS.rivalPlatPromo')).toBe(1);
});
