/* v3.13 深查 C 组（全域巡检 + 3D 门店营业高峰 + 因果联动）：
 * 1) 高峰后厨工位只认测算认下的家具：重叠/越界/朝向不对的
 *    坏件不许把出餐口算宽裕，与造价/座位同一口径。
 * 2) 建模细节层坏数据有界：超长点位数组先截断再清洗，
 *    件数硬上限照旧，不被坏档拖慢。
 * 3) 因果联动：后厨出餐能力（灶台/明档/烤箱/切配）与座位
 *    相称程度进翻台率这一个出口，再顺翻台进到客意愿与
 *    日客流上限；四档默认摆法逐项零变化，封顶 ±3 个百分点，
 *    界面底部与高峰卡明说原因。不另开来客通道、不双计。 */
import { test, expect } from 'vitest';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as THREE from 'three';
import { createGame, ev, put } from './harness.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const SO_SRC = fs.readFileSync(path.join(SB, 'storeops', 'storeops.js'), 'utf8');
const DECOR_SRC = fs.readFileSync(path.join(SB, 'storeops', 'decor3d.js'), 'utf8');
const MODELS_SRC = fs.readFileSync(path.join(SB, 'storeops', 'decor3d-models.js'), 'utf8');

function newGame(area = 180) {
  const g = createGame();
  runInContext(SO_SRC, g, { filename: 'storeops.js' });
  runInContext(DECOR_SRC, g, { filename: 'decor3d.js' });
  runInContext(MODELS_SRC, g, { filename: 'decor3d-models.js' });
  ev(g, `GAME.state.stores.list = [
    { id: 1, name: '行无疆·广州1店', city: '广州', area: ${area}, seats: 48,
      status: '营业中', rating: 4.5, revenue: 5800 },
  ];`);
  return g;
}
const json = (g, code) => JSON.parse(ev(g, `JSON.stringify(${code})`));
const defaults = g => json(g, 'decor3dDefaultLayout(GAME.state.stores.list[0])');
function metricsOf(g, items) {
  put(g, '__items', items);
  return json(g, 'decor3dMetrics(__items, GAME.state.stores.list[0])');
}
function peakOf(g, items, opts) {
  put(g, '__items', items);
  put(g, '__opts', opts || {});
  return json(g, 'decor3dPeakOf(__items, GAME.state.stores.list[0], __opts)');
}

test('高峰工位坏数据：重叠/越界/朝向不对的灶台不算出餐口', () => {
  const g = newGame();
  const items = defaults(g);
  const base = peakOf(g, items, { dailyCustomers: 300 });
  const bad = items.concat([
    { uid: 'b1', id: 'stove', x: 0, z: 0, rot: 45 },   // 朝向不对
    { uid: 'b2', id: 'stove', x: 99, z: 99, rot: 0 },  // 摆到店外
    { uid: 'b3', id: 'stove', x: 0, z: 0, rot: 0 },    // 与真灶台重叠
    { uid: 'b4', id: 'mingdang', x: 1.5, z: 1, rot: 0 }, // 没落在格子上
  ]);
  const p = peakOf(g, bad, { dailyCustomers: 300 });
  expect(p.kitchenStations).toEqual(base.kitchenStations);
  expect(p.kitchenBusy).toBe(base.kitchenBusy);
  // 测算与高峰同一口径：坏件不计价、不计工位
  const m = metricsOf(g, bad);
  expect(m.cost).toBe(metricsOf(g, items).cost);
  expect(m.kitchenStations).toEqual(base.kitchenStations);
  // 界面预览传进来的测算带工位时直接用，不重算出另一份
  const viaMetrics = peakOf(g, bad, {
    dailyCustomers: 300,
    metrics: { seats: 49, flow: 87, turnover: 0.1,
      kitchenStations: { stove: 1, oven: 1, mingdang: 0, prep: 1 } },
  });
  expect(viaMetrics.kitchenStations.stove).toBe(1);
  // 传进来的工位读数本身是坏数也清洗封顶
  const dirty = peakOf(g, items, {
    dailyCustomers: 300,
    metrics: { seats: 49, flow: 87, turnover: 0.1,
      kitchenStations: { stove: 99999, oven: NaN, mingdang: -3, prep: '多' } },
  });
  expect(dirty.kitchenStations.stove).toBeLessThanOrEqual(64);
  expect(dirty.kitchenStations.oven).toBe(0);
  expect(dirty.kitchenStations.mingdang).toBe(0);
  expect(dirty.kitchenStations.prep).toBe(0);
  expect(Number.isFinite(dirty.kitchenBusy)).toBe(true);
});

test('建模细节层超长坏数组：先截断再清洗，件数封顶照旧', () => {
  const g = newGame();
  put(g, '__THREE', THREE);
  // 十万个坏点位后面才藏一个真点位：不许为了找它扫完整条数组
  put(g, '__huge', Array(100000).fill(null)
    .concat([{ x: 0, y: 0.8, z: 0, ry: 0 }]));
  const counts = json(g, `Decor3DModels.buildStoreDetails(__THREE, {
    settings: __huge, menuStands: __huge, steam: __huge, flames: __huge,
    streetPeople: 999, streetCars: 999, budgetScale: 1,
  }).userData.d3Detail.counts`);
  expect(counts.settings).toBe(0);
  expect(counts.menuStands).toBe(0);
  expect(counts.steam).toBe(0);
  expect(counts.flames).toBe(0);
  expect(counts.streetPeople).toBeLessThanOrEqual(8);
  expect(counts.streetCars).toBeLessThanOrEqual(5);
  // 正常点位照常摆满到上限
  put(g, '__pts', Array.from({ length: 40 }, (_, i) =>
    ({ x: i * 0.1, y: 0.8, z: 0, ry: 0 })));
  const full = json(g, `Decor3DModels.buildStoreDetails(__THREE, {
    settings: __pts, steam: __pts, budgetScale: 1,
  }).userData.d3Detail.counts`);
  expect(full.settings).toBe(16);
  expect(full.steam).toBe(14);
});

test('因果零变化：四档默认摆法后厨与座位正相称，翻台/来客逐项不变', () => {
  const want = {
    80: { seats: 25, flow: 87, turnover: 0.1, trafficFactor: 1 },
    180: { seats: 49, flow: 87, turnover: 0.1032, trafficFactor: 0.9999 },
    260: { seats: 80, flow: 85, turnover: 0.0911, trafficFactor: 1.0002 },
    360: { seats: 110, flow: 91, turnover: 0.1187, trafficFactor: 0.9999 },
  };
  for (const area of [80, 180, 260, 360]) {
    const g = newGame(area);
    const m = metricsOf(g, defaults(g));
    expect(m.seats, `${area} seats`).toBe(want[area].seats);
    expect(m.flow, `${area} flow`).toBe(want[area].flow);
    expect(m.turnover, `${area} turnover`).toBe(want[area].turnover);
    expect(m.trafficFactor, `${area} tf`).toBe(want[area].trafficFactor);
    expect(m.kitchenTurnDelta, `${area} delta`).toBe(0);
    expect(m.kitchenRatio, `${area} ratio`).toBe(1);
    expect(m.kitchenReason).toContain('正相称');
  }
  // 没应用过摆法的店来客恒 1，旧档零变化
  const g = newGame();
  expect(ev(g, 'decor3dTrafficFactor(GAME.state.stores.list[0])')).toBe(1);
});

test('因果真咬合：撤灶台翻台被拖住、添明档翻台回升，只走翻台一个出口', () => {
  const g = newGame();
  const items = defaults(g);
  const base = metricsOf(g, items);
  // 撤掉唯一的灶台：出餐口只剩烤箱与切配，翻台与来客一起往下
  const noStove = items.filter(i => i.id !== 'stove');
  const hurt = metricsOf(g, noStove);
  expect(hurt.kitchenTurnDelta).toBeLessThan(-0.01);
  expect(hurt.turnover).toBeLessThan(base.turnover);
  expect(hurt.trafficFactor).toBeLessThan(base.trafficFactor);
  expect(hurt.dailyCap).toBeLessThan(base.dailyCap);
  expect(hurt.kitchenReason).toContain('菜上得慢');
  // 在空出来的后厨位置添明档：出餐回升，翻台跟着回升
  const withMing = noStove.concat([{ uid: 'md1', id: 'mingdang', x: 0, z: 0, rot: 0 }]);
  const eased = metricsOf(g, withMing);
  expect(eased.kitchenTurnDelta).toBeGreaterThan(hurt.kitchenTurnDelta);
  expect(eased.turnover).toBeGreaterThan(hurt.turnover);
  // 只加座位不加后厨：座位越多出餐越吃紧，翻台被座位稀释
  const moreSeats = items
    .filter(i => i.id !== 'plant' && i.id !== 'pendant')
    .concat([
      { uid: 's1', id: 'table2', x: 12, z: 1, rot: 0 },
      { uid: 's2', id: 'stool', x: 13, z: 6, rot: 0 },
    ]);
  const diluted = metricsOf(g, moreSeats);
  expect(diluted.seats).toBeGreaterThan(base.seats);
  expect(diluted.kitchenTurnDelta).toBeLessThan(0);
  // 高峰卡明说原因：后厨吃紧时原因里写清添灶台/明档
  const peak = peakOf(g, noStove, { dailyCustomers: 420 });
  expect(peak.reasons.join('')).toContain('后厨出餐口跟不上座位');
  // 界面底部数据条报后厨出餐与翻台影响
  expect(DECOR_SRC).toContain('后厨出餐');
  expect(DECOR_SRC).toContain('kitchenReason');
});

test('因果封顶与坏数据：灶台摆满也只加 3 个百分点，没座位不翻台', () => {
  const g = newGame();
  const items = defaults(g);
  // 把堂食全换成灶台/明档：出餐拉满，翻台加成封顶不飞
  const kitchenOnly = [];
  let n = 0;
  for (let z = 0; z < 10; z++) {
    for (let x = 0; x + 3 <= 14; x += 3) {
      kitchenOnly.push({ uid: 'k' + (n++), id: n % 2 ? 'stove' : 'mingdang', x, z, rot: 0 });
    }
  }
  kitchenOnly.push({ uid: 'seat1', id: 'stool', x: 13, z: 9, rot: 0 });
  const maxed = metricsOf(g, kitchenOnly);
  expect(maxed.kitchenTurnDelta).toBeLessThanOrEqual(0.03);
  expect(maxed.turnover).toBeLessThanOrEqual(0.2);
  expect(maxed.trafficFactor).toBeLessThanOrEqual(1.1);
  const noSeats = metricsOf(g, kitchenOnly.filter(i => i.id !== 'stool'));
  expect(noSeats.seats).toBe(0);
  expect(noSeats.turnover).toBe(0);
  expect(noSeats.kitchenTurnDelta).toBe(0);
  expect(noSeats.dailyCap).toBe(0);
  // 坏件不进出餐能力：重叠灶台不双计
  const dup = metricsOf(g, items.concat([
    { uid: 'dup', id: 'stove', x: 0, z: 0, rot: 0 },
    { uid: 'out', id: 'stove', x: 50, z: 50, rot: 0 },
  ]));
  expect(dup.kitchenTurnDelta).toBe(0);
  expect(dup.turnover).toBe(metricsOf(g, items).turnover);
});

test('因果不进存档快照：应用后存档形状与从前一致，来客现算', () => {
  const g = newGame();
  ev(g, "GAME.mut.money.earn(10000000, 'v313注资')");
  const items = defaults(g).filter(i => i.id !== 'stove');
  put(g, '__items', items);
  const r = ev(g, 'decor3dApply(GAME.state.stores.list[0], __items)');
  expect(r.ok).toBe(true);
  const saved = json(g, 'GAME.state.stores.list[0].decor3d');
  expect(Object.keys(saved).sort())
    .toEqual(['appliedCost', 'appliedDay', 'items', 'metrics']);
  expect(Object.keys(saved.metrics).sort()).toEqual([
    'budgetLimit', 'comfort', 'cost', 'dailyCap', 'flow', 'furnitureCost',
    'seats', 'signCost', 'styleCost', 'trafficFactor', 'turnover',
  ]);
  // 来客系数按真摆法现算：撤了灶台的店比默认摆法来客少一截
  const tf = ev(g, 'decor3dTrafficFactor(GAME.state.stores.list[0])');
  expect(tf).toBeLessThan(0.9999);
  expect(tf).toBeGreaterThanOrEqual(0.92);
});
