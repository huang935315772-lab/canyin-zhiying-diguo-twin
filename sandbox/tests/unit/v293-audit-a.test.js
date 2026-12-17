/* v2.93 全面深查 A 组回归（3D 装修域）：
 * 假店/已关店/原型键店号、扣款重入与连点、拆除不退款刷钱、
 * 坏档清洗（超量家具/越界/负数与天价造价/模板上限）、
 * 来客系数不认坏快照且与活动只叠乘一次、指标边界、
 * 关闭场景资源释放。确认问题先红后绿。
 * 加载方式同 v290：harness 建局后 vm 加载 storeops.js + decor3d.js。 */
import { test, expect } from 'vitest';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createGame, ev, put } from './harness.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const SO_SRC = fs.readFileSync(path.join(SB, 'storeops', 'storeops.js'), 'utf8');
const DECOR_SRC = fs.readFileSync(path.join(SB, 'storeops', 'decor3d.js'), 'utf8');

function newGame() {
  const g = createGame();
  runInContext(SO_SRC, g, { filename: 'storeops.js' });
  runInContext(DECOR_SRC, g, { filename: 'decor3d.js' });
  return g;
}
function seedStores(g) {
  ev(g, `GAME.state.stores.list = [
    { id: 1, name: '行无疆·广州1店', city: '广州', area: 180, seats: 48,
      health: 88, rating: 4.5, status: '营业中', cert: '齐全', revenue: 5800 },
    { id: 2, name: '行无疆·深圳1店', city: '深圳', area: 140, seats: 40,
      health: 84, rating: 4.4, status: '营业中', cert: '齐全', revenue: 4200 },
  ];`);
}
function richGame() {
  const g = newGame();
  seedStores(g);
  ev(g, 'GAME.mut.money.earn(10000000, "v293 A组深测注资")');
  return g;
}
const cash = g => ev(g, 'GAME.sel.cash()');
const def = (g, i = 0) => ev(g, `decor3dDefaultLayout(GAME.state.stores.list[${i}])`);
function callItems(g, expr, items) { put(g, '__items', items); return ev(g, expr); }
const metrics = (g, items, i = 0) =>
  callItems(g, `decor3dMetrics(__items, GAME.state.stores.list[${i}])`, items);
const apply = (g, items, i = 0) =>
  callItems(g, `decor3dApply(GAME.state.stores.list[${i}], __items)`, items);
const traffic = (g, i = 0) => ev(g, `decor3dTrafficFactor(GAME.state.stores.list[${i}])`);
const storeJSON = (g, i = 0) => ev(g, `JSON.stringify(GAME.state.stores.list[${i}])`);

test('A1 假店对象绕不过门店表：不存在的店不扣钱，同 id 假对象按真店算', () => {
  const g = richGame();
  const items = def(g);
  const m = metrics(g, items);
  const cash0 = cash(g);
  // 不存在的店：真扣钱挂假摆法必须拦下
  put(g, '__items', items);
  const rFake = ev(g, `decor3dApply({ id: 777, name: '假店', area: 99999, status: '营业中' }, __items)`);
  expect(rFake.ok).toBe(false);
  expect(cash(g)).toBe(cash0);
  // 同 id 假对象：面积天价 + 已付造价天价，仍按真店预算与真店已付算
  const rSame = ev(g, `decor3dApply({ id: 1, name: '假广州店', area: 99999, status: '营业中',
    decor3d: { items: [], appliedCost: 99999999 } }, __items)`);
  expect(rSame.ok).toBe(true);
  expect(rSame.charged).toBe(m.cost);
  expect(cash(g)).toBe(cash0 - m.cost);
  // 摆法落在真店上，假对象不算数
  expect(ev(g, 'GAME.state.stores.list[0].decor3d.items.length')).toBe(items.length);
  expect(traffic(g)).toBeGreaterThanOrEqual(0.99);
  expect(traffic(g)).toBeLessThanOrEqual(1.01);
  // 同 id 假对象来客系数读真店那份，不认假摆法
  expect(ev(g, `decor3dTrafficFactor({ id: 1, decor3d: { items: [], metrics: { trafficFactor: 1.10 } } })`))
    .toBe(traffic(g));
  expect(ev(g, `decor3dTrafficFactor({ id: 777, decor3d: { items: [], metrics: { trafficFactor: 1.10 } } })`))
    .toBe(1);
});

test('A2 已关店不能装修：真店关了、假对象说营业中也拦，零副作用', () => {
  for (const status of ['已关店', '已关闭']) {
    const g = richGame();
    ev(g, `GAME.state.stores.list[0].status = '${status}';`);
    const items = def(g);
    const cash0 = cash(g);
    const before = storeJSON(g);
    expect(apply(g, items).ok).toBe(false);
    put(g, '__items', items);
    expect(ev(g, `decor3dApply({ id: 1, name: 'x', area: 180, status: '营业中' }, __items).ok`)).toBe(false);
    expect(cash(g)).toBe(cash0);
    expect(storeJSON(g)).toBe(before);
    // 入口也不打开关了的店
    expect(ev(g, 'openDecor3D(GAME.state.stores.list[0])')).toBe(false);
    expect(ev(g, `openDecor3D({ id: 777, name: '假店', status: '营业中' })`)).toBe(false);
  }
});

test('A3 原型键店号与家具号不污染、不重号', () => {
  const g = richGame();
  ev(g, `GAME.state.stores.list.push({ id: '__proto__', name: '原型店', area: 160, seats: 40,
    status: '营业中', revenue: 1000 });`);
  const items = [{ uid: 'a', id: 'table2', x: 0, z: 0, rot: 0 }];
  put(g, '__items', items);
  const r = ev(g, `decor3dApply(GAME.state.stores.list[2], __items)`);
  expect(r.ok).toBe(true);
  expect(ev(g, `({}).polluted`)).toBeUndefined();
  expect(ev(g, `decor3dTrafficFactor(GAME.state.stores.list[2])`)).toBeGreaterThanOrEqual(0.92);
  // 清洗时两件家具同用 __proto__ 号：必须改到不重号
  ev(g, `GAME.state.stores.list[0].decor3d = { items: [
      { uid: '__proto__', id: 'stool', x: 0, z: 0, rot: 0 },
      { uid: '__proto__', id: 'stool', x: 2, z: 0, rot: 0 },
      { uid: 'constructor', id: 'stool', x: 4, z: 0, rot: 0 },
      { uid: { evil: 1 }, id: 'stool', x: 6, z: 0, rot: 0 },
    ], appliedCost: 1800, appliedDay: 214 };
    decor3dEnsure(GAME.state.stores.list[0]);`);
  const uids = ev(g, 'GAME.state.stores.list[0].decor3d.items.map(it => String(it.uid))');
  expect(new Set(uids).size).toBe(uids.length);
  expect(ev(g, 'GAME.state.stores.list[0].decor3d.items.every(it => typeof it.uid === "string" || typeof it.uid === "number")')).toBe(true);
  expect(ev(g, `({}).polluted`)).toBeUndefined();
});

test('A4 扣款重入/连点只扣一次，扣款中改摆法不混进店里', () => {
  const g = richGame();
  const items = def(g);
  const m = metrics(g, items);
  put(g, '__items', items);
  ev(g, `window.__re = 0; window.__r2 = null;
    GAME.on('money', function () {
      if (!window.__re) { window.__re = 1;
        window.__r2 = decor3dApply(GAME.state.stores.list[0], __items); }
    });`);
  const cash0 = cash(g);
  const r = ev(g, 'decor3dApply(GAME.state.stores.list[0], __items)');
  expect(r.ok).toBe(true);
  expect(ev(g, 'window.__r2.ok')).toBe(false);
  expect(cash0 - cash(g)).toBe(m.cost);
  // 连点原样再应用不重复扣
  expect(apply(g, items).charged).toBe(0);
  expect(cash0 - cash(g)).toBe(m.cost);

  // 扣款事件里往摆法数组塞贵家具：店里只落应用前那套
  const g2 = richGame();
  const small = [{ uid: 's1', id: 'table2', x: 0, z: 0, rot: 0 }];
  put(g2, '__items', small);
  ev(g2, `window.__re = 0;
    GAME.on('money', function () {
      if (!window.__re) { window.__re = 1;
        __items.push({ uid: 'evil', id: 'stove', x: 5, z: 5, rot: 0 }); }
    });`);
  const r2 = ev(g2, 'decor3dApply(GAME.state.stores.list[0], __items)');
  expect(r2.ok).toBe(true);
  expect(ev(g2, 'GAME.state.stores.list[0].decor3d.items.length')).toBe(1);
  expect(ev(g2, 'GAME.state.stores.list[0].decor3d.appliedCost')).toBe(r2.metrics.cost);
});

test('A5 拆除不退款、拆了再装照付：现金只出不进', () => {
  const g = richGame();
  const items = def(g);
  const m = metrics(g, items);
  const cash0 = cash(g);
  expect(apply(g, items).charged).toBe(m.cost);
  expect(apply(g, []).charged).toBe(0);            // 全拆不退钱
  expect(cash(g)).toBe(cash0 - m.cost);
  expect(apply(g, items).charged).toBe(m.cost);    // 再装回来照付整套
  expect(cash(g)).toBe(cash0 - 2 * m.cost);
  // 已付造价写成小数/负数/天价，差额都按整数且封顶预算算
  const g2 = richGame();
  ev(g2, `GAME.state.stores.list[0].decor3d = { items: [], appliedCost: 100.9, appliedDay: 214 };`);
  const r = apply(g2, items);
  expect(Number.isInteger(r.charged)).toBe(true);
  const g3 = richGame();
  ev(g3, `GAME.state.stores.list[0].decor3d = { items: [], appliedCost: -5000, appliedDay: 214 };`);
  expect(apply(g3, items).charged).toBe(m.cost);
});

test('A6 坏档清洗：超量/越界/坏造价/坏字段洗净，往返存档不走样', () => {
  const g = richGame();
  // 超量家具：5000 件同格高脚椅 + 越界 + 未知 + 小数坐标，清洗后不超格数
  ev(g, `var raw = [];
    for (var i = 0; i < 5000; i++) raw.push({ uid: 'u' + i, id: 'stool', x: i % 14, z: Math.floor(i / 14) % 10, rot: 0, junk: 'x'.repeat(50) });
    raw.push({ uid: 'oob', id: 'stool', x: 99, z: 99, rot: 0 });
    raw.push({ uid: 'unk', id: '__proto__', x: 0, z: 0, rot: 0 });
    GAME.state.stores.list[0].decor3d = { items: raw, appliedCost: 99999999,
      appliedDay: 99999999, metrics: { trafficFactor: 1.10 }, evil: 'y'.repeat(1000) };
    decor3dEnsure(GAME.state.stores.list[0]);`);
  const cleanLen = ev(g, 'GAME.state.stores.list[0].decor3d.items.length');
  expect(cleanLen).toBeLessThanOrEqual(140);
  expect(ev(g, 'decor3dValidate(GAME.state.stores.list[0].decor3d.items).ok')).toBe(true);
  expect(ev(g, 'GAME.state.stores.list[0].decor3d.items.every(it => !("junk" in it))')).toBe(true);
  expect(ev(g, '"evil" in GAME.state.stores.list[0].decor3d')).toBe(false);
  // 天价已付造价封顶到预算限额，应用日子封顶
  const budget = ev(g, 'GAME.state.stores.list[0].decor3d.metrics.budgetLimit');
  expect(ev(g, 'GAME.state.stores.list[0].decor3d.appliedCost')).toBeLessThanOrEqual(budget);
  expect(ev(g, 'GAME.state.stores.list[0].decor3d.appliedDay')).toBeLessThanOrEqual(36500);
  // 负数造价清洗后与当前摆法对齐，不凭空多出抵扣
  ev(g, `GAME.state.stores.list[1].decor3d = { items: [
      { uid: 'a', id: 'table2', x: 0, z: 0, rot: 0 }], appliedCost: -100, appliedDay: 214 };
    decor3dEnsure(GAME.state.stores.list[1]);`);
  expect(ev(g, 'GAME.state.stores.list[1].decor3d.appliedCost'))
    .toBe(ev(g, 'GAME.state.stores.list[1].decor3d.metrics.cost'));
  // items 不是数组的坏档：整段丢弃回未应用，来客恒 1
  const g2 = richGame();
  ev(g2, `GAME.state.stores.list[0].decor3d = { items: '坏了', appliedCost: 99999 };
    decor3dEnsure(GAME.state.stores.list[0]);`);
  expect(ev(g2, 'GAME.state.stores.list[0].decor3d')).toBeUndefined();
  expect(traffic(g2)).toBe(1);
  // 存档往返：应用默认摆法 -> JSON -> 读回清洗 -> 系数/已付不变，再应用不扣
  const g3 = richGame();
  const items = def(g3);
  apply(g3, items);
  const tf0 = traffic(g3);
  ev(g3, `GAME.state.stores.list[0] = JSON.parse(JSON.stringify(GAME.state.stores.list[0]));
    decor3dEnsure(GAME.state.stores.list[0]);`);
  expect(traffic(g3)).toBe(tf0);
  expect(apply(g3, items).charged).toBe(0);
});

test('A7 模板上限与坏模板清洗：最多 12 套，坏的丢、名字截断', () => {
  const g = richGame();
  ev(g, `GAME.state.decorTemplates = [];
    for (var i = 0; i < 30; i++) GAME.state.decorTemplates.push({
      name: '模板' + i + 'x'.repeat(100),
      items: [{ uid: 't' + i, id: 'table2', x: 0, z: 0, rot: 0, junk: 1 }],
      savedDay: 214, evil: 'z'.repeat(500) });
    GAME.state.decorTemplates.push({ name: '坏模板', items: [{ uid: 'b', id: 'nope', x: 0, z: 0, rot: 0 }] });
    GAME.state.decorTemplates.push('不是对象');
    GAME.state.decorTemplates.push({ name: '超量', items: Array.from({length: 500}, (_, i) =>
      ({ uid: 'q' + i, id: 'stool', x: 0, z: 0, rot: 0 })) });`);
  const tpls = ev(g, '_d3Templates()');
  expect(tpls.length).toBeLessThanOrEqual(12);
  expect(tpls.every(t => typeof t.name === 'string' && t.name.length <= 24)).toBe(true);
  for (const t of tpls) {
    put(g, '__t', t.items);
    expect(ev(g, 'decor3dValidate(__t).ok')).toBe(true);
    expect(t.items.every(it => !('junk' in it))).toBe(true);
    expect('evil' in t).toBe(false);
  }
  expect(ev(g, 'GAME.state.decorTemplates.length')).toBe(tpls.length);
});

test('A8 来客系数不认坏快照：按店里真摆法算，封顶 0.92–1.10，未应用恒 1', () => {
  const g = richGame();
  expect(traffic(g)).toBe(1);
  // 应用空摆法后把快照改成 1.10：系数仍是空摆法的数
  apply(g, []);
  const emptyTf = traffic(g);
  expect(emptyTf).toBeGreaterThanOrEqual(0.92);
  expect(emptyTf).toBeLessThan(1);
  ev(g, 'GAME.state.stores.list[0].decor3d.metrics.trafficFactor = 1.10;');
  expect(traffic(g)).toBe(emptyTf);
  // 摆法换成堵满、快照还写 1.10：按堵满算并封底 0.92
  ev(g, `var packed = [];
    for (var z = 0; z < 10; z++) for (var x = 0; x < 14; x++)
      packed.push({ uid: 'p' + x + '_' + z, id: 'stool', x: x, z: z, rot: 0 });
    GAME.state.stores.list[0].decor3d.items = packed;`);
  expect(traffic(g)).toBe(0.92);
  // 摆法本身不合法（重叠）：不给系数，回 1 等清洗
  ev(g, `GAME.state.stores.list[0].decor3d.items = [
    { uid: 'a', id: 'table2', x: 0, z: 0, rot: 0 },
    { uid: 'b', id: 'table2', x: 0, z: 0, rot: 0 }];`);
  expect(traffic(g)).toBe(1);
  // 默认摆法校准约 1.00
  const g2 = richGame();
  apply(g2, def(g2));
  expect(traffic(g2)).toBeGreaterThanOrEqual(0.99);
  expect(traffic(g2)).toBeLessThanOrEqual(1.01);
});

test('A9 与活动来客叠乘只乘一次：装修那一截不超 0.92–1.10', () => {
  const g = richGame();
  ev(g, "storeAnnivStart(1, 'lively')");
  const before = ev(g, 'storeOpsTrafficFactor(GAME.state.stores.list[0], 215)');
  expect(before).toBeGreaterThan(1);
  apply(g, []);
  const after = ev(g, 'storeOpsTrafficFactor(GAME.state.stores.list[0], 215)');
  const ratio = after / before;
  expect(ratio).toBeGreaterThanOrEqual(0.92);
  expect(ratio).toBeLessThanOrEqual(1.10);
  expect(Math.abs(ratio - traffic(g))).toBeLessThan(0.001);
  expect(Number.isFinite(after)).toBe(true);
});

test('A10 指标边界：座位/动线/翻台/客流上限演算不越界，坏件不计', () => {
  const g = richGame();
  const empty = metrics(g, []);
  expect(empty).toMatchObject({ cost: 0, seats: 0, dailyCap: 0, flow: 100 });
  const defM = metrics(g, def(g));
  expect(defM.flow).toBeGreaterThanOrEqual(80);
  expect(defM.flow).toBeLessThanOrEqual(95);
  // 堵门：店门两格放家具，动线明显变差
  const doorBlocked = metrics(g, [
    { uid: 'd1', id: 'stool', x: 6, z: 9, rot: 0 },
    { uid: 'd2', id: 'stool', x: 7, z: 9, rot: 0 },
  ]);
  expect(doorBlocked.flow).toBeLessThan(empty.flow);
  // 一道墙横断店堂（后厨走不到）：动线比默认差
  const wall = [];
  for (let x = 0; x < 14; x += 2) wall.push({ uid: 'w' + x, id: 'planter', x, z: 5, rot: 0 });
  expect(metrics(g, wall).flow).toBeLessThan(defM.flow);
  // 翻台/舒适/系数处处封顶，日客流上限与座位公式对得上
  const packed = [];
  for (let z = 0; z < 10; z++) for (let x = 0; x < 14; x++) {
    packed.push({ uid: `p${x}_${z}`, id: 'stool', x, z, rot: 0 });
  }
  for (const items of [[], def(g), packed, wall]) {
    const m = metrics(g, items);
    expect(m.flow).toBeGreaterThanOrEqual(0);
    expect(m.flow).toBeLessThanOrEqual(100);
    expect(m.turnover).toBeGreaterThanOrEqual(-0.05);
    expect(m.turnover).toBeLessThanOrEqual(0.20);
    expect(m.comfort).toBeGreaterThanOrEqual(3);
    expect(m.comfort).toBeLessThanOrEqual(5);
    expect(m.trafficFactor).toBeGreaterThanOrEqual(0.92);
    expect(m.trafficFactor).toBeLessThanOrEqual(1.10);
    if (m.seats > 0) {
      expect(Math.abs(m.dailyCap - Math.round(m.seats * 5.8 * (1 + m.turnover)))).toBeLessThanOrEqual(1);
    }
  }
  // 坏件（小数坐标/越界/未知/朝向不对）不计价不计座
  const bad = metrics(g, [
    { uid: 'b1', id: 'table2', x: 0.5, z: 0, rot: 0 },
    { uid: 'b2', id: 'table2', x: 99, z: 0, rot: 0 },
    { uid: 'b3', id: 'nope', x: 0, z: 0, rot: 0 },
    { uid: 'b4', id: 'table2', x: 0, z: 2, rot: 45 },
    { uid: 'b5', id: 'table2', x: NaN, z: 0, rot: 0 },
  ]);
  expect(bad.cost).toBe(0);
  expect(bad.seats).toBe(0);
  // 超量输入测算有界：5000 件不把座位/造价算到天上
  const huge = metrics(g, Array.from({ length: 5000 }, (_, i) =>
    ({ uid: 'h' + i, id: 'stool', x: i % 14, z: Math.floor(i / 14) % 10, rot: 0 })));
  expect(huge.seats).toBeLessThanOrEqual(1000);
  expect(Number.isFinite(huge.dailyCap)).toBe(true);
});

test('A11 关闭场景释放资源：画布上下文与阴影贴图都放掉', () => {
  // 无 WebGL 环境跑不了真场景，锁住释放路径的源码口径
  expect(DECOR_SRC).toContain('forceContextLoss');
  expect(DECOR_SRC).toMatch(/shadow\.map/);
  expect(DECOR_SRC).toContain('cancelAnimationFrame');
  expect(DECOR_SRC).toContain('removeEventListener');
});
