/* v3.10 3D 门店营业高峰与细节密度深测（建模组+美术组）：
 * 顶栏「营业高峰」默认关、开局零变化；打开后按真实日客流、
 * 座位数与动线分演算叫号/等位/翻台/出餐口忙碌/端菜频率，
 * 客流越大排队越长、动线越差排队越长出餐口越堵、座位越多
 * 排得越短，全部封顶，坏数据清洗。纯视觉只读派生：不改
 * 经营数值、不扣钱、不进存档。细节层件数硬上限、预算只降
 * 不升，建模那边再封一次顶。 */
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

function newGame() {
  const g = createGame();
  runInContext(SO_SRC, g, { filename: 'storeops.js' });
  runInContext(DECOR_SRC, g, { filename: 'decor3d.js' });
  runInContext(MODELS_SRC, g, { filename: 'decor3d-models.js' });
  ev(g, `GAME.state.stores.list = [
    { id: 1, name: '行无疆·广州1店', city: '广州', area: 180, seats: 48,
      status: '营业中', rating: 4.5, revenue: 5800 },
  ];`);
  return g;
}
const json = (g, code) => JSON.parse(ev(g, `JSON.stringify(${code})`));
const defaultItems = g => json(g, 'decor3dDefaultLayout(GAME.state.stores.list[0])');
function peakOf(g, items, opts) {
  put(g, '__items', items);
  put(g, '__opts', opts || {});
  return json(g, 'decor3dPeakOf(__items, GAME.state.stores.list[0], __opts)');
}
const nonDecreasing = arr => arr.every((v, i) => i === 0 || v >= arr[i - 1]);
const nonIncreasing = arr => arr.every((v, i) => i === 0 || v <= arr[i - 1]);

test('开局零变化：默认摆法 49 座/动线 87，高峰默认关、人物样子不变', () => {
  const g = newGame();
  const items = defaultItems(g);
  put(g, '__items', items);
  const m = json(g, 'decor3dMetrics(__items, GAME.state.stores.list[0])');
  expect(m.seats).toBe(49);
  expect(m.flow).toBe(87);
  expect(ev(g, 'decor3dTrafficFactor(GAME.state.stores.list[0])')).toBe(1);
  // 不给高峰读数与给午市，人物样子与从前一模一样
  expect(json(g, 'decor3dPeoplePlan(__items)'))
    .toEqual(json(g, "decor3dPeoplePlan(__items, 'lunch', GAME.state.stores.list[0])"));
  expect(json(g, "decor3dPeoplePlan(__items, 'lunch', GAME.state.stores.list[0], null)"))
    .toEqual(json(g, "decor3dPeoplePlan(__items, 'lunch', GAME.state.stores.list[0])"));
  // 界面默认关着高峰开关
  expect(DECOR_SRC).toContain('peak: false');
  expect(DECOR_SRC).toContain('data-peak');
  expect(DECOR_SRC).toContain('营业高峰');
});

test('高峰读真实日客流：经营预计优先，读不到按座位估并标明来源', () => {
  const g = newGame();
  const items = defaultItems(g);
  const fallback = peakOf(g, items, {});
  expect(fallback.source).toBe('seats');
  expect(fallback.dailyCustomers).toBe(216); // 店里 48 座 × 4.5
  expect(fallback.waitingPeople).toBe(0);
  expect(fallback.level).toBe('平稳');
  ev(g, 'SIM = { expectedTraffic: function () { return 333; } };');
  const today = peakOf(g, items, {});
  expect(today.source).toBe('today');
  expect(today.dailyCustomers).toBe(333);
  expect(today.waitingPeople).toBeGreaterThan(0);
  const given = peakOf(g, items, { dailyCustomers: 320 });
  expect(given.source).toBe('given');
  expect(given.callNumber).toMatch(/^A\d+$/);
  expect(given.waitingParties).toBeGreaterThan(0);
  expect(given.waitMinutes).toBeGreaterThan(0);
});

test('客流单调性：日客流越大，等位/排队/后厨忙碌/端菜趟数只升不降', () => {
  const g = newGame();
  const items = defaultItems(g);
  const rows = [0, 100, 220, 320, 450, 800].map(d =>
    peakOf(g, items, { dailyCustomers: d }));
  for (const k of ['waitingPeople', 'orderingQueue', 'kitchenBusy',
    'passCongestion', 'serverTripsPerHour', 'occupancy']) {
    expect(nonDecreasing(rows.map(r => r[k])), k).toBe(true);
  }
  expect(rows[0].waitingPeople).toBe(0);
  expect(rows[3].waitingPeople).toBeGreaterThan(0);
  expect(rows[5].waitingPeople).toBeGreaterThan(rows[3].waitingPeople);
  expect(rows[5].level).toBe('排长队');
});

test('动线单调性：动线越差等位越长、出餐口越堵、端菜步子越慢，原因明说', () => {
  const g = newGame();
  const items = defaultItems(g);
  const rows = [95, 87, 65, 40].map(flow => peakOf(g, items, {
    dailyCustomers: 340, metrics: { seats: 49, flow, turnover: 0.1 },
  }));
  expect(nonDecreasing(rows.map(r => r.waitingPeople))).toBe(true);
  expect(nonDecreasing(rows.map(r => r.passCongestion))).toBe(true);
  expect(nonDecreasing(rows.map(r => r.waitMinutes))).toBe(true);
  expect(nonIncreasing(rows.map(r => r.traySpeedFactor))).toBe(true);
  expect(rows[3].waitingPeople).toBeGreaterThan(rows[0].waitingPeople);
  expect(rows[3].reasons.join('')).toContain('动线通畅度只有 40');
  expect(rows[3].reasons.join('')).toContain('等位排得更长');
});

test('座位单调性：同样的客流，座位越多排得越短；灶台越多后厨越不忙', () => {
  const g = newGame();
  const items = defaultItems(g);
  const rows = [25, 49, 80, 110].map(seats => peakOf(g, items, {
    dailyCustomers: 340, metrics: { seats, flow: 87, turnover: 0.1 },
  }));
  expect(nonIncreasing(rows.map(r => r.waitingPeople))).toBe(true);
  expect(rows[0].waitingPeople).toBeGreaterThan(rows[1].waitingPeople);
  expect(rows[3].waitingPeople).toBe(0);
  const same = { seats: 49, flow: 87, turnover: 0.1 };
  const base = peakOf(g, items, { dailyCustomers: 260, metrics: same });
  const moreStove = items.concat([
    { uid: 'x1', id: 'stove', x: 0, z: 5, rot: 0 },
    { uid: 'x2', id: 'mingdang', x: 4, z: 5, rot: 0 },
  ]);
  const eased = peakOf(g, moreStove, { dailyCustomers: 260, metrics: same });
  expect(eased.kitchenBusy).toBeLessThan(base.kitchenBusy);
  expect(eased.kitchenStations.stove).toBe(base.kitchenStations.stove + 1);
});

test('时段份额：午市高峰最集中，清晨最分散，坏时段回午市', () => {
  const g = newGame();
  const items = defaultItems(g);
  const at = mood => peakOf(g, items, { dailyCustomers: 300, mood });
  expect(at('lunch').peakArrivalsPerHour)
    .toBeGreaterThan(at('dusk').peakArrivalsPerHour);
  expect(at('dusk').peakArrivalsPerHour)
    .toBeGreaterThan(at('night').peakArrivalsPerHour);
  expect(at('night').peakArrivalsPerHour)
    .toBeGreaterThan(at('morning').peakArrivalsPerHour);
  expect(at('不存在的时段').mood).toBe('lunch');
});

test('封顶与坏数据清洗：天价客流、坏数、没座位都不把读数算飞', () => {
  const g = newGame();
  const items = defaultItems(g);
  const huge = peakOf(g, items, { dailyCustomers: 100000000 });
  expect(huge.dailyCustomers).toBeLessThanOrEqual(20000);
  expect(huge.waitingPeople).toBeLessThanOrEqual(24);
  expect(huge.orderingQueue).toBeLessThanOrEqual(8);
  expect(huge.kitchenBusy).toBeLessThanOrEqual(1);
  expect(huge.passCongestion).toBeLessThanOrEqual(1);
  expect(huge.waitMinutes).toBeLessThanOrEqual(90);
  for (const bad of [NaN, Infinity, -50, '很多', null, undefined, {}]) {
    const p = peakOf(g, items, { dailyCustomers: bad });
    for (const k of ['waitingPeople', 'kitchenBusy', 'occupancy', 'waitMinutes']) {
      expect(Number.isFinite(p[k]), `${String(bad)}.${k}`).toBe(true);
      expect(p[k]).toBeGreaterThanOrEqual(0);
    }
  }
  put(g, '__bad', null);
  const empty = json(g, 'decor3dPeakOf(__bad, __bad, __bad)');
  expect(Number.isFinite(empty.waitingPeople)).toBe(true);
  expect(empty.seats).toBe(0);
  const noSeats = peakOf(g, [], {
    dailyCustomers: 400, metrics: { seats: 0, flow: 50, turnover: 0 },
  });
  expect(noSeats.waitingPeople).toBeGreaterThan(0);
  expect(noSeats.waitingPeople).toBeLessThanOrEqual(24);
  expect(noSeats.reasons.join('')).toContain('还没摆出座位');
  const tiny = peakOf(g, items, {
    dailyCustomers: 5000, metrics: { seats: 8, flow: 5, turnover: -0.05 },
  });
  expect(tiny.waitMinutes).toBeLessThanOrEqual(90);
});

test('纯视觉不改经营数：演算前后摆法、门店、现金、来客系数一模一样', () => {
  const g = newGame();
  const items = defaultItems(g);
  put(g, '__items', items);
  const before = {
    items: JSON.stringify(items),
    store: ev(g, 'JSON.stringify(GAME.state.stores.list[0])'),
    cash: ev(g, 'GAME.sel.cash()'),
    metrics: json(g, 'decor3dMetrics(__items, GAME.state.stores.list[0])'),
    traffic: ev(g, 'decor3dTrafficFactor(GAME.state.stores.list[0])'),
  };
  peakOf(g, items, { dailyCustomers: 600 });
  json(g, "decor3dPeoplePlan(__items, 'lunch', GAME.state.stores.list[0], true)");
  expect(JSON.stringify(items)).toBe(before.items);
  expect(ev(g, 'JSON.stringify(GAME.state.stores.list[0])')).toBe(before.store);
  expect(ev(g, 'GAME.sel.cash()')).toBe(before.cash);
  expect(json(g, 'decor3dMetrics(__items, GAME.state.stores.list[0])'))
    .toEqual(before.metrics);
  expect(ev(g, 'decor3dTrafficFactor(GAME.state.stores.list[0])'))
    .toBe(before.traffic);
  expect(ev(g, 'GAME.state.stores.list[0].decor3d === undefined')).toBe(true);
});

test('高峰人物样子：等位站得出人、端菜跑得更快，人数封顶不挤没店员', () => {
  const g = newGame();
  const items = defaultItems(g);
  put(g, '__items', items);
  const base = json(g, "decor3dPeoplePlan(__items, 'lunch', GAME.state.stores.list[0])");
  put(g, '__peak', peakOf(g, items, { dailyCustomers: 520 }));
  const peak = json(g,
    "decor3dPeoplePlan(__items, 'lunch', GAME.state.stores.list[0], __peak)");
  expect(peak.length).toBeLessThanOrEqual(15);
  expect(peak.filter(p => p.activity === 'waiting').length)
    .toBeGreaterThan(base.filter(p => p.activity === 'waiting').length);
  const tray = peak.find(p => p.activity === 'serving');
  const baseTray = base.find(p => p.activity === 'serving');
  expect(tray).toBeTruthy();
  expect(tray.speed).toBeGreaterThan(baseTray.speed);
  // 坏高峰读数按平常样子上人
  put(g, '__peak', { waitingPeople: '很多', occupancy: NaN });
  expect(json(g, "decor3dPeoplePlan(__items, 'lunch', GAME.state.stores.list[0], __peak)"))
    .toEqual(base);
});

test('细节预算：硬上限封顶，降档只降不升，降到零只剩叫号屏', () => {
  const g = newGame();
  const items = defaultItems(g);
  put(g, '__peak', peakOf(g, items, { dailyCustomers: 900 }));
  const budget = scale => {
    put(g, '__scale', scale);
    return json(g, 'decor3dPeakDetailBudget(__peak, __scale)');
  };
  const caps = json(g, 'DECOR3D_PEAK.detailCaps');
  const full = budget(1);
  for (const k of Object.keys(caps)) {
    expect(full[k], k).toBeLessThanOrEqual(caps[k]);
  }
  const half = budget(0.5);
  for (const k of ['settings', 'menuStands', 'steam', 'flames',
    'streetPeople', 'streetCars']) {
    expect(half[k], k).toBeLessThanOrEqual(full[k]);
  }
  expect(budget(99)).toEqual(full);          // 超界钳回 1，不放大
  const zero = budget(0);
  expect(zero.settings).toBe(0);
  expect(zero.steam).toBe(0);
  expect(zero.queueScreen).toBe(1);
  expect(budget(NaN).scale).toBe(1);
});

test('建模细节层：摆台/立牌/叫号屏/蒸汽灶火/街景齐全且件数封顶', () => {
  const g = newGame();
  put(g, '__THREE', THREE);
  const pts = n => Array.from({ length: n }, (_, i) =>
    ({ x: (i % 5) - 2, z: 0, y: 0.8, ry: 0 }));
  put(g, '__detailOpts', {
    cols: 14, rows: 10,
    settings: pts(99), menuStands: pts(99), steam: pts(99), flames: pts(99),
    queueScreen: { x: 2, z: 4.5, ry: 0, callNumber: 'A12', waitingParties: 4 },
    streetPeople: 99, streetCars: 99, night: true,
  });
  const counts = json(g,
    'Decor3DModels.buildStoreDetails(__THREE, __detailOpts).userData.d3Detail.counts');
  expect(counts).toEqual({
    settings: 16, menuStands: 6, queueScreen: 1, steam: 14,
    flames: 6, streetPeople: 8, streetCars: 5,
  });
  const animLens = json(g, `(() => {
    const d = Decor3DModels.buildStoreDetails(__THREE, __detailOpts).userData.d3Detail;
    return { steam: d.steam.length, flames: d.flames.length, movers: d.movers.length };
  })()`);
  expect(animLens.steam).toBe(14);
  expect(animLens.flames).toBe(6);
  expect(animLens.movers).toBe(13);
  // 降档只降不升
  put(g, '__detailOpts', {
    cols: 14, rows: 10, settings: pts(16), menuStands: pts(6),
    steam: pts(14), flames: pts(6), streetPeople: 8, streetCars: 5,
    budgetScale: 0.5,
  });
  const half = json(g,
    'Decor3DModels.buildStoreDetails(__THREE, __detailOpts).userData.d3Detail.counts');
  expect(half.settings).toBe(8);
  expect(half.steam).toBe(7);
  expect(half.streetCars).toBe(2);
  // 坏输入不抛错、不放大
  put(g, '__detailOpts', {
    settings: '坏', steam: [null, { x: NaN }], streetPeople: -3,
    streetCars: NaN, budgetScale: 99,
  });
  const bad = json(g,
    'Decor3DModels.buildStoreDetails(__THREE, __detailOpts).userData.d3Detail.counts');
  expect(bad.settings).toBe(0);
  expect(bad.streetPeople).toBe(0);
  expect(bad.streetCars).toBe(0);
  expect(bad.steam).toBeLessThanOrEqual(1);
});

test('叫号小卡文案只写店里的事：叫号等位出餐口齐全，无实现说法', () => {
  const start = DECOR_SRC.indexOf('营业高峰小卡');
  const end = DECOR_SRC.indexOf('时段氛围切换钮', start);
  expect(start).toBeGreaterThan(-1);
  expect(end).toBeGreaterThan(start);
  const card = DECOR_SRC.slice(start, end);
  for (const word of ['叫号', '等位', '收银台前', '翻台', '后厨出餐口', '服务员端菜']) {
    expect(card, word).toContain(word);
  }
  for (const banned of ['模型', '引擎', '状态机', 'LLM', '系数', '演算',
    '工作台', '口径', '派生']) {
    expect(card, banned).not.toContain(banned);
  }
});
