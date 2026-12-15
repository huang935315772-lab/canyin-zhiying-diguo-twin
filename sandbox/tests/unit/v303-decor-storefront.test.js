/* v3.03 3D 装修橱窗陈列与外摆区深测（建模组+美术组）：家具库
 * 新添「橱窗外摆」一类，菜品/烘焙/绿植花艺三种橱窗与外摆
 * 餐桌椅、遮阳伞、隔离花箱围栏六件真模型；外摆座位真实计
 * 入总座位，橱窗与外摆档次只进环境舒适度一处，顺来客系数
 * 同一出口封顶 0.92–1.10 防双计；默认摆法 49 座/动线 87
 * 不变，旧档可读、坏数据清洗、假店/已关店防护沿用；昼夜
 * 四档下橱窗灯带与外摆串灯随档变化；摆放预览绿红、旋转
 * 拆除、撤销重做、模板、应用差额真扣全部兼容。 */
import { test, expect } from 'vitest';
import { createContext, runInContext } from 'node:vm';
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
  ev(g, `GAME.state.stores.list = [
    { id: 1, name: '行无疆·广州1店', city: '广州', area: 180, seats: 48,
      status: '营业中', rating: 4.5, revenue: 5800 },
    { id: 2, name: '行无疆·深圳1店', city: '深圳', area: 140, seats: 40,
      status: '营业中', rating: 4.4, revenue: 4200 },
  ];`);
  return g;
}
const json = (g, code) => JSON.parse(ev(g, `JSON.stringify(${code})`));
const catalog = g => json(g, 'DECOR3D_CATALOG');
const byId = g => Object.fromEntries(catalog(g).map(c => [c.id, c]));
const metrics = (g, items, i = 0) => {
  put(g, '__items', items);
  return json(g, `decor3dMetrics(__items, GAME.state.stores.list[${i}])`);
};
const validate = (g, items) => {
  put(g, '__items', items);
  return json(g, 'decor3dValidate(__items)');
};
const apply = (g, items, i = 0) => {
  put(g, '__items', items);
  return json(g, `decor3dApply(GAME.state.stores.list[${i}], __items)`);
};
const cash = g => ev(g, 'GAME.sel.cash()');

const NEW = {
  dishWindow: { zone: 'window', name: '菜品展示橱窗', price: 8600, seats: 0, w: 3, d: 1, comfort: 0.11 },
  bakeryWindow: { zone: 'window', name: '烘焙面包橱窗', price: 7200, seats: 0, w: 3, d: 1, comfort: 0.10 },
  greenWindow: { zone: 'window', name: '绿植花艺橱窗', price: 5800, seats: 0, w: 2, d: 1, comfort: 0.12 },
  outdoorSet: { zone: 'outdoor', name: '外摆餐桌椅', price: 3200, seats: 4, w: 2, d: 2, comfort: 0.09 },
  shadeUmbrella: { zone: 'outdoor', name: '遮阳伞', price: 2600, seats: 0, w: 2, d: 2, comfort: 0.08 },
  flowerFence: { zone: 'outdoor', name: '隔离花箱围栏', price: 2400, seats: 0, w: 3, d: 1, comfort: 0.10 },
};
const NEW_IDS = Object.keys(NEW);
const SIX_COST = 29800;
/* 六件同摆一套临街面（互不重叠、都在店堂里） */
const sixLayout = () => [
  { uid: 's1', id: 'dishWindow', x: 0, z: 0, rot: 0 },
  { uid: 's2', id: 'bakeryWindow', x: 4, z: 0, rot: 0 },
  { uid: 's3', id: 'greenWindow', x: 8, z: 0, rot: 0 },
  { uid: 's4', id: 'outdoorSet', x: 11, z: 0, rot: 0 },
  { uid: 's5', id: 'shadeUmbrella', x: 0, z: 2, rot: 0 },
  { uid: 's6', id: 'flowerFence', x: 3, z: 2, rot: 0 },
];

test('六件入册新分类：橱窗三种+外摆三件，造价座位占地舒适齐全、id 不重名', () => {
  const g = newGame();
  const list = catalog(g);
  const cats = json(g, 'DECOR3D_CATS');
  expect(cats.map(c => c.id)).toEqual(
    ['seats', 'kitchen', 'counter', 'green', 'light', 'storefront']);
  expect(cats[5].name).toBe('橱窗外摆');
  expect(list).toHaveLength(34);
  expect(new Set(list.map(c => c.id)).size).toBe(34);
  expect(new Set(list.map(c => c.name)).size).toBe(34);
  const map = byId(g);
  for (const id of NEW_IDS) {
    const c = map[id];
    expect(c, id).toBeTruthy();
    expect(c.cat, id).toBe('storefront');
    for (const k of ['zone', 'name', 'price', 'seats', 'w', 'd', 'comfort']) {
      expect(c[k], `${id}.${k}`).toBe(NEW[id][k]);
    }
    expect(c.desc.length).toBeGreaterThan(6);
    expect(c.price).toBeGreaterThan(0);
  }
  expect(list.filter(c => c.cat === 'storefront')).toHaveLength(6);
  expect(list.filter(c => c.zone === 'window')).toHaveLength(3);
  expect(list.filter(c => c.zone === 'outdoor')).toHaveLength(3);
  // 不出碾压件：舒适/造价不超落地绿植，座位/造价不超高脚吧台椅
  for (const id of NEW_IDS) {
    const c = map[id];
    expect(c.comfort / c.price, id).toBeLessThanOrEqual(map.plant.comfort / map.plant.price);
    if (c.seats > 0) {
      expect(c.seats / c.price, id).toBeLessThanOrEqual(map.stool.seats / map.stool.price);
    }
  }
});

test('开局零变化：默认摆法不含新件，49 座/动线 87/来客约 1.00，未应用恒 1', () => {
  const g = newGame();
  const items = json(g, 'decor3dDefaultLayout(GAME.state.stores.list[0])');
  expect(items.some(it => NEW_IDS.includes(it.id))).toBe(false);
  expect(validate(g, items).ok).toBe(true);
  const m = metrics(g, items);
  expect(m.seats).toBe(49);
  expect(m.flow).toBe(87);
  expect(m.windowCount).toBe(0);
  expect(m.outdoorCount).toBe(0);
  expect(m.outdoorSeats).toBe(0);
  expect(m.trafficFactor).toBeGreaterThanOrEqual(0.99);
  expect(m.trafficFactor).toBeLessThanOrEqual(1.01);
  expect(ev(g, 'decor3dTrafficFactor(GAME.state.stores.list[0])')).toBe(1);
  expect(json(g, 'GAME.state.stores.list[0].decor3d || null')).toBeNull();
});

test('真模型非色块：六件网格与材质充足、尺寸贴占地、缩略图取景兼容', () => {
  const grad = { addColorStop() {} };
  const sandbox = {
    console, window: {},
    document: {
      createElement: () => ({
        width: 0, height: 0,
        getContext: () => new Proxy({}, {
          get: (t, k) => (k === 'createRadialGradient' ? () => grad : () => {}),
          set: () => true,
        }),
      }),
    },
  };
  createContext(sandbox);
  runInContext(MODELS_SRC, sandbox, { filename: 'decor3d-models.js' });
  const M = sandbox.Decor3DModels;
  for (const id of NEW_IDS) expect(M.ids).toContain(id);
  expect(M.ids).toHaveLength(34);

  const g = newGame();
  const map = byId(g);
  for (const id of NEW_IDS) {
    const c = map[id];
    const piece = M.build(THREE, c);
    expect(piece.name).toBe('decor3d_' + id);
    let meshes = 0;
    const mats = new Set();
    piece.traverse(n => {
      if (n.isMesh) {
        meshes += 1;
        (Array.isArray(n.material) ? n.material : [n.material]).forEach(m => mats.add(m));
      }
    });
    expect(meshes, id + ' 网格').toBeGreaterThanOrEqual(40);
    expect(mats.size, id + ' 材质').toBeGreaterThanOrEqual(10);
    const box = new THREE.Box3().setFromObject(piece);
    const size = new THREE.Vector3();
    box.getSize(size);
    expect(size.x, id + ' 宽').toBeGreaterThan(c.w * 0.8);
    expect(size.x, id + ' 宽').toBeLessThanOrEqual(c.w * 1.12);
    expect(size.z, id + ' 深').toBeLessThanOrEqual(Math.max(c.d, 1) * 1.05);
    expect(size.y, id + ' 高').toBeGreaterThan(0.9);
    expect(size.y, id + ' 高').toBeLessThan(2.6);
    expect(box.min.y, id + ' 落地').toBeGreaterThanOrEqual(-0.02);
    put(g, '__size', { x: size.x, y: size.y, z: size.z });
    put(g, '__id', id);
    const frame = json(g, 'decor3dThumbFrame(__size, __id)');
    expect(Number.isFinite(frame.dist), id).toBe(true);
    expect(frame.dist).toBeGreaterThanOrEqual(1.9);
    expect(frame.dist).toBeLessThanOrEqual(7.5);
    expect(frame.targetY).toBeGreaterThan(0);
  }
});

test('昼夜四档：橱窗玻璃与灯带、外摆串灯都挂记号，夜宵最亮清晨最暗', () => {
  const grad = { addColorStop() {} };
  const sandbox = {
    console, window: {},
    document: {
      createElement: () => ({
        width: 0, height: 0,
        getContext: () => new Proxy({}, {
          get: (t, k) => (k === 'createRadialGradient' ? () => grad : () => {}),
          set: () => true,
        }),
      }),
    },
  };
  createContext(sandbox);
  runInContext(MODELS_SRC, sandbox, { filename: 'decor3d-models.js' });
  const M = sandbox.Decor3DModels;
  const g = newGame();
  const map = byId(g);
  const marksOf = id => {
    const kinds = new Set();
    let glass = 0;
    const bases = [];
    M.build(THREE, map[id]).traverse(n => {
      if (!n.material) return;
      (Array.isArray(n.material) ? n.material : [n.material]).forEach(m => {
        if (m.userData && m.userData.d3Glow) {
          kinds.add(m.userData.d3Glow);
          if (typeof m.userData.d3GlowBase === 'number') bases.push(m.userData.d3GlowBase);
        }
        if (m.userData && typeof m.userData.d3GlassBase === 'number') glass += 1;
      });
    });
    return { kinds, glass, bases };
  };
  // 三种橱窗都有玻璃与柜内灯，遮阳伞/花箱围栏/外摆桌都有串灯或提灯
  for (const id of ['dishWindow', 'bakeryWindow', 'greenWindow']) {
    expect(marksOf(id).glass, id).toBeGreaterThan(0);
    expect(marksOf(id).kinds.has('bulb'), id).toBe(true);
  }
  for (const id of ['outdoorSet', 'shadeUmbrella', 'flowerFence']) {
    expect(marksOf(id).kinds.has('bulb'), id).toBe(true);
  }
  // 四档倍率：清晨 < 午市 = 1 < 黄昏 < 夜宵，同一盏灯亮度随档走
  const moods = json(g, 'DECOR3D_MOODS');
  expect(moods.map(m => m.id)).toEqual(['morning', 'lunch', 'dusk', 'night']);
  const boost = Object.fromEntries(moods.map(m => [m.id, m.bulbBoost]));
  expect(boost.morning).toBeLessThan(boost.lunch);
  expect(boost.lunch).toBe(1);
  expect(boost.dusk).toBeGreaterThan(boost.lunch);
  expect(boost.night).toBeGreaterThan(boost.dusk);
  const base = Math.max(...marksOf('dishWindow').bases);
  expect(base * boost.night).toBeGreaterThan(base * boost.lunch);
  expect(base * boost.morning).toBeLessThan(base * boost.lunch);
  // 界面切档走已有材质调亮度、关界面释放贴图与上下文的路子不变
  expect(DECOR_SRC).toContain('function applyMoodMaterials()');
  expect(DECOR_SRC).toContain('function disposeObj(o)');
  expect(DECOR_SRC).toContain('forceContextLoss');
});

test('摆放兼容：逐件可摆可转，重叠/越界/坏朝向照常拦下', () => {
  const g = newGame();
  for (const id of NEW_IDS) {
    for (const rot of [0, 90, 180, 270]) {
      expect(validate(g, [{ uid: 'a', id, x: 5, z: 4, rot }]).ok, `${id} rot${rot}`).toBe(true);
    }
    const c = NEW[id];
    if (c.w !== c.d) {
      expect(validate(g, [{ uid: 'a', id, x: 14 - c.d, z: 4, rot: 90 }]).ok, id).toBe(true);
      expect(validate(g, [{ uid: 'a', id, x: 15 - c.d, z: 4, rot: 90 }]).ok, id).toBe(false);
    }
    expect(validate(g, [{ uid: 'a', id, x: -1, z: 0, rot: 0 }]).ok, id).toBe(false);
    expect(validate(g, [{ uid: 'a', id, x: 5, z: 4, rot: 45 }]).ok, id).toBe(false);
    const overlap = validate(g, [
      { uid: 'a', id, x: 5, z: 4, rot: 0 },
      { uid: 'b', id, x: 5, z: 4, rot: 0 },
    ]);
    expect(overlap.ok, id).toBe(false);
    expect(overlap.reason).toContain(NEW[id].name);
  }
  expect(validate(g, sixLayout()).ok).toBe(true);
  // 界面通用路子：按类过滤出卡、缩略图补齐、预览绿/红、旋转拆除、撤销重做
  expect(DECOR_SRC).toContain('DECOR3D_CATALOG.filter');
  expect(DECOR_SRC).toContain('DECOR3D_CATALOG.filter(function (c) { return !_d3ThumbCache[c.id]; })');
  expect(DECOR_SRC).toContain('S.ghostOk ? 0x35e0a1 : 0xff5a4e');
  expect(DECOR_SRC).toContain('function pushUndo()');
  expect(DECOR_SRC).toContain('function rotateSelected()');
  expect(DECOR_SRC).toContain('function removeSelected()');
  expect(DECOR_SRC).toContain('店里店外，一起布置');
  expect(DECOR_SRC).toContain('临街面 <b>橱窗');
});

test('数值同一出口：外摆座位进总座位，档次只进舒适度，来客封顶防双计', () => {
  const g = newGame();
  const empty = metrics(g, []);
  const six = metrics(g, sixLayout());
  expect(six.furnitureCost).toBe(SIX_COST);
  expect(six.cost).toBe(SIX_COST);
  expect(six.seats).toBe(4);                       // 只有外摆餐桌椅带座
  expect(six.windowCount).toBe(3);
  expect(six.outdoorCount).toBe(3);
  expect(six.outdoorSeats).toBe(4);
  expect(six.comfort).toBeGreaterThan(empty.comfort);
  expect(six.dailyCap).toBeGreaterThan(0);
  expect(six.trafficFactor).toBeGreaterThanOrEqual(0.92);
  expect(six.trafficFactor).toBeLessThanOrEqual(1.10);
  // 撤掉外摆桌：总座位与日客流上限实打实少一截，不是只报样子
  const noOutdoor = metrics(g, sixLayout().filter(it => it.id !== 'outdoorSet'));
  expect(noOutdoor.seats).toBe(0);
  expect(noOutdoor.outdoorSeats).toBe(0);
  expect(noOutdoor.dailyCap).toBe(0);
  // 逐件单独摆：造价=单价、座位照册、舒适不低于空店
  for (const id of NEW_IDS) {
    const m = metrics(g, [{ uid: 'a', id, x: 5, z: 4, rot: 0 }]);
    expect(m.furnitureCost, id).toBe(NEW[id].price);
    expect(m.seats, id).toBe(NEW[id].seats);
    expect(m.comfort, id).toBeGreaterThanOrEqual(empty.comfort);
    expect(m.windowCount, id).toBe(NEW[id].zone === 'window' ? 1 : 0);
    expect(m.outdoorSeats, id).toBe(NEW[id].zone === 'outdoor' ? NEW[id].seats : 0);
  }
  // 极端铺满橱窗：舒适再高来客也封顶，堵满也不跌破下限
  const packed = [];
  for (let z = 0; z < 10; z++) {
    for (let x = 0; x + 3 <= 14; x += 3) {
      packed.push({ uid: `p${z}_${x}`, id: z % 2 ? 'bakeryWindow' : 'dishWindow', x, z, rot: 0 });
    }
  }
  const pm = metrics(g, packed);
  expect(pm.windowCount).toBe(40);
  expect(pm.trafficFactor).toBeLessThanOrEqual(1.10);
  expect(pm.trafficFactor).toBeGreaterThanOrEqual(0.92);
  expect(pm.comfort).toBeLessThanOrEqual(5);
  // 重叠的坏件不双计造价/座位/橱窗处数
  const dup = metrics(g, [
    { uid: 'a', id: 'outdoorSet', x: 5, z: 4, rot: 0 },
    { uid: 'b', id: 'outdoorSet', x: 5, z: 4, rot: 0 },
    { uid: 'c', id: 'dishWindow', x: 5, z: 4, rot: 0 },
  ]);
  expect(dup.furnitureCost).toBe(NEW.outdoorSet.price);
  expect(dup.seats).toBe(4);
  expect(dup.windowCount).toBe(0);
});

test('应用差额真扣：六件一起应用、再添一件只补差额、改便宜不退款', () => {
  const g = newGame();
  ev(g, 'GAME.mut.money.earn(10000000, "v303注资")');
  const cash0 = cash(g);
  const r1 = apply(g, sixLayout());
  expect(r1.ok).toBe(true);
  expect(r1.charged).toBe(SIX_COST);
  expect(cash(g)).toBe(cash0 - SIX_COST);
  expect(r1.metrics.seats).toBe(4);
  expect(r1.metrics.windowCount).toBe(3);
  expect(ev(g, 'decor3dTrafficFactor(GAME.state.stores.list[0])'))
    .toBeGreaterThanOrEqual(0.92);
  expect(ev(g, 'decor3dTrafficFactor(GAME.state.stores.list[0])'))
    .toBeLessThanOrEqual(1.10);
  const saved = json(g, 'GAME.state.stores.list[0].decor3d');
  expect(saved.items.map(it => it.id).sort()).toEqual([...NEW_IDS].sort());
  expect(saved.appliedCost).toBe(SIX_COST);
  expect(saved.metrics.seats).toBe(4);
  // 再添一张双人桌：只补这张桌的钱
  const more = sixLayout().concat([{ uid: 's7', id: 'table2', x: 11, z: 3, rot: 0 }]);
  const r2 = apply(g, more);
  expect(r2.ok).toBe(true);
  expect(r2.charged).toBe(1200);
  expect(cash(g)).toBe(cash0 - SIX_COST - 1200);
  // 撤掉新件改便宜：不退款，重复应用不重复扣
  expect(apply(g, sixLayout()).charged).toBe(0);
  expect(apply(g, sixLayout()).charged).toBe(0);
  expect(cash(g)).toBe(cash0 - SIX_COST - 1200);
});

test('超预算/现金不足/假店/已关店整笔拒绝零副作用', () => {
  const g = newGame();
  ev(g, 'GAME.mut.money.earn(10000000, "v303注资")');
  expect(apply(g, sixLayout()).ok).toBe(true);
  const storeBefore = ev(g, 'JSON.stringify(GAME.state.stores.list[0])');
  const cashBefore = cash(g);
  const pricey = [];
  for (let z = 0; z < 10; z++) {
    for (let x = 0; x + 3 <= 14; x += 3) {
      pricey.push({ uid: `m${z}_${x}`, id: 'dishWindow', x, z, rot: 0 });
    }
  }
  expect(metrics(g, pricey).cost).toBeGreaterThan(metrics(g, pricey).budgetLimit);
  const rOver = apply(g, pricey);
  expect(rOver.ok).toBe(false);
  expect(rOver.reason).toContain('预算');
  expect(cash(g)).toBe(cashBefore);
  expect(ev(g, 'JSON.stringify(GAME.state.stores.list[0])')).toBe(storeBefore);
  // 现金差一元补不上
  const g2 = newGame();
  ev(g2, `GAME.state.money.cash = ${SIX_COST - 1}`);
  const rCash = apply(g2, sixLayout());
  expect(rCash.ok).toBe(false);
  expect(rCash.reason).toContain('现金');
  expect(cash(g2)).toBe(SIX_COST - 1);
  expect(json(g2, 'GAME.state.stores.list[0].decor3d || null')).toBeNull();
  ev(g2, `GAME.state.money.cash = ${SIX_COST}`);
  expect(apply(g2, sixLayout()).charged).toBe(SIX_COST);
  expect(cash(g2)).toBe(0);
  // 假店（不在门店表里）不扣钱不挂摆法；已关店不应用
  const g3 = newGame();
  ev(g3, 'GAME.mut.money.earn(10000000, "v303注资")');
  const cash3 = cash(g3);
  put(g3, '__items', sixLayout());
  const rFake = json(g3, "decor3dApply({ id: 999, name: '假店', area: 180 }, __items)");
  expect(rFake.ok).toBe(false);
  expect(cash(g3)).toBe(cash3);
  ev(g3, "GAME.state.stores.list[1].status = '已关店'");
  const rClosed = apply(g3, sixLayout(), 1);
  expect(rClosed.ok).toBe(false);
  expect(cash(g3)).toBe(cash3);
  expect(json(g3, 'GAME.state.stores.list[1].decor3d || null')).toBeNull();
  expect(ev(g3, 'decor3dTrafficFactor(GAME.state.stores.list[1])')).toBe(1);
});

test('模板兼容：含橱窗外摆的摆法存模板、套到另一家店差额真扣', () => {
  const g = newGame();
  ev(g, 'GAME.mut.money.earn(10000000, "v303注资")');
  put(g, '__items', sixLayout());
  const saved = json(g, "decor3dSaveTemplate('临街面一套', __items)");
  expect(saved.ok).toBe(true);
  const tpls = json(g, 'GAME.state.decorTemplates');
  expect(tpls).toHaveLength(1);
  expect(tpls[0].items.map(it => it.id).sort()).toEqual([...NEW_IDS].sort());
  const cash0 = cash(g);
  put(g, '__tpl', tpls[0]);
  const r = json(g, 'decor3dApplyTemplate(GAME.state.stores.list[1], __tpl)');
  expect(r.ok).toBe(true);
  expect(r.charged).toBe(SIX_COST);
  expect(cash(g)).toBe(cash0 - SIX_COST);
  expect(json(g, 'GAME.state.stores.list[1].decor3d.items')).toHaveLength(6);
  expect(json(g, 'GAME.state.stores.list[1].decor3d.metrics.seats')).toBe(4);
});

test('旧档可读、坏数据清洗：新件照常留，坏件逐件剔除不造钱', () => {
  const g = newGame();
  ev(g, 'decor3dEnsure(GAME.state.stores.list[0])');
  expect(json(g, 'GAME.state.stores.list[0].decor3d || null')).toBeNull();
  expect(ev(g, 'decor3dTrafficFactor(GAME.state.stores.list[0])')).toBe(1);
  put(g, '__bad', {
    items: [
      { uid: 'a', id: 'outdoorSet', x: 5, z: 4, rot: 0 },
      { uid: 'b', id: 'dishWindow', x: 12, z: 0, rot: 0 },       // 越界
      { uid: 'c', id: 'outdoorSet', x: 5, z: 4, rot: 0 },       // 重叠
      { uid: 'd', id: 'noSuchThing', x: 0, z: 0, rot: 0 },      // 不认识
      { uid: 'e', id: 'flowerFence', x: 0, z: 8, rot: 45 },     // 朝向洗回 0
      { uid: 'f', id: 'greenWindow', x: 10, z: 7, rot: 90 },
      'junk', null,
    ],
    appliedCost: 999999999,
    mood: 'night',
    junk: 1,
  });
  ev(g, 'GAME.state.stores.list[0].decor3d = __bad; decor3dEnsure(GAME.state.stores.list[0])');
  const d = json(g, 'GAME.state.stores.list[0].decor3d');
  expect(d.items.map(it => it.id)).toEqual(['outdoorSet', 'flowerFence', 'greenWindow']);
  expect(d.items[1].rot).toBe(0);
  expect('junk' in d).toBe(false);
  expect('mood' in d).toBe(false);
  expect(d.metrics.seats).toBe(4);
  expect(d.appliedCost).toBeLessThanOrEqual(Math.max(d.metrics.cost, d.metrics.budgetLimit));
  const tf = ev(g, 'decor3dTrafficFactor(GAME.state.stores.list[0])');
  expect(tf).toBeGreaterThanOrEqual(0.92);
  expect(tf).toBeLessThanOrEqual(1.10);
  const once = ev(g, 'JSON.stringify(GAME.state.stores.list[0].decor3d)');
  ev(g, 'decor3dEnsure(GAME.state.stores.list[0])');
  expect(ev(g, 'JSON.stringify(GAME.state.stores.list[0].decor3d)')).toBe(once);
});

test('店里的人跟得上外摆：外摆桌有人坐，六件同摆人数封顶', () => {
  const g = newGame();
  put(g, '__items', [{ uid: 'a', id: 'outdoorSet', x: 5, z: 8, rot: 0 }]);
  const plan = json(g, 'decor3dPeoplePlan(__items)');
  const seated = plan.filter(p => p.role === 'customer' && p.pose === 'sit');
  expect(seated.length).toBeGreaterThanOrEqual(1);
  for (const p of seated) {
    expect(Math.abs(p.x - (5 + 1 - 7))).toBeLessThanOrEqual(1);
    expect(Math.abs(p.z - (8 + 1 - 5))).toBeLessThanOrEqual(1);
  }
  put(g, '__items', sixLayout());
  expect(json(g, 'decor3dPeoplePlan(__items)').length).toBeLessThanOrEqual(15);
});

test('文案只写店里的事：新分类与新件名字说明无实现词', () => {
  const g = newGame();
  const map = byId(g);
  const visible = '橱窗外摆店里店外一起布置临街面橱窗处外摆座' +
    NEW_IDS.map(id => map[id].name + map[id].desc).join('');
  for (const banned of ['引擎', '模型', '状态机', 'LLM', '口径', '工作台皮肤',
    '参数', '倍率', '材质', '渲染', '存档', '系数', '网格', '贴图']) {
    expect(visible).not.toContain(banned);
  }
});
