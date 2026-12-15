/* v2.97 全面深查 B 组（3D 门店装修）：缩略图/人物/材质/墙面地面风格
 * 与扣款、坏档、原型键、释放、因果单出口。先探针复现、确认真问题
 * 才修；本文件是修复后的回归（修复前多条为红）。 */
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
      status: '营业中', rating: 4.4, revenue: 4600 },
  ]; GAME.mut.money.earn(10000000, 'v297注资');`);
  return g;
}
const items0 = g => ev(g, 'decor3dDefaultLayout(GAME.state.stores.list[0])');
const cash = g => ev(g, 'GAME.sel.cash()');
const apply = (g, items, style, idx = 0) => {
  put(g, '__items', items); put(g, '__style', style);
  return ev(g, `decor3dApply(GAME.state.stores.list[${idx}], __items, __style)`);
};
function loadModels(withCanvas = true) {
  const made = { canvases: 0 };
  const grad = { addColorStop() {} };
  const fakeCtx = () => new Proxy({}, {
    get: (t, k) => {
      if (k === 'createRadialGradient') return () => grad;
      if (k === 'measureText') return () => ({ width: 10 });
      return () => {};
    },
    set: () => true,
  });
  const sandbox = { console, window: {} };
  if (withCanvas) {
    sandbox.document = {
      createElement: () => {
        made.canvases += 1;
        return { width: 0, height: 0, getContext: () => fakeCtx() };
      },
    };
  }
  createContext(sandbox);
  runInContext(MODELS_SRC, sandbox, { filename: 'decor3d-models.js' });
  return { M: sandbox.Decor3DModels, made };
}
const meshCount = o => { let n = 0; o.traverse(x => { if (x.isMesh) n += 1; }); return n; };

test('B1 原型键不冒充材质/风格/家具：配方回空、重复有限、房间回开局、占位盒建得出', () => {
  const { M } = loadModels();
  for (const k of ['__proto__', 'constructor', 'toString', 'hasOwnProperty']) {
    expect(M.materialRecipe(k), k).toBeNull();
    expect(M.textureCacheKey(k), k).toBeNull();
    const rep = M.textureRepeat(k, 2, 3);
    expect(Number.isFinite(rep.x) && Number.isFinite(rep.y), k + ' 重复有限').toBe(true);
    const plan = M.roomStylePlan(k, k);
    expect(plan.wall.id, k).toBe('warmPlaster');
    expect(plan.floor.id, k).toBe('oakFloor');
    expect(plan.wall.kind).toBeTruthy();
    expect(plan.floor.kind).toBeTruthy();
    const piece = M.build(THREE, { id: k, w: 2, d: 2 });
    expect(meshCount(piece), k + ' 占位').toBeGreaterThan(0);
    const room = M.buildRoom(THREE, { cols: 14, rows: 10, wallStyle: k, floorStyle: k });
    expect(room.userData.wallStyle).toBe('warmPlaster');
    expect(room.userData.floorStyle).toBe('oakFloor');
  }
  // 原型键 uid 照常应用、来客照常算，不污染
  const g = newGame();
  const items = items0(g);
  items[0].uid = '__proto__';
  items[1].uid = 'constructor';
  expect(apply(g, items, { wall: '__proto__', floor: 'oakFloor' }).ok).toBe(false);
  expect(apply(g, items, null).ok).toBe(true);
  expect(ev(g, 'decor3dTrafficFactor(GAME.state.stores.list[0])')).toBeGreaterThan(0.9);
  expect({}.polluted).toBeUndefined();
});

test('B2 人物坏输入不炸：variant 无穷/字符串/对象都建得出，房间尺寸有界', () => {
  const { M } = loadModels();
  for (const v of [Infinity, -Infinity, NaN, 'x', {}, [], 1e21, -7]) {
    const p = M.buildPerson(THREE, { role: 'customer', variant: v });
    expect(meshCount(p), 'variant=' + String(v)).toBeGreaterThan(25);
    expect(p.userData.parts.head).toBeTruthy();
  }
  for (const opts of [{ cols: 500, rows: 500 }, { cols: -5, rows: 0 },
    { cols: 2.5, rows: 3.7 }, { cols: 'x', rows: null }, { cols: NaN, rows: Infinity }]) {
    const room = M.buildRoom(THREE, opts);
    expect(meshCount(room)).toBeGreaterThan(80);
    const size = new THREE.Vector3();
    new THREE.Box3().setFromObject(room).getSize(size);
    expect(size.x, JSON.stringify(opts)).toBeLessThanOrEqual(100);
    expect(size.z, JSON.stringify(opts)).toBeLessThanOrEqual(100);
    expect(Number.isFinite(size.x) && Number.isFinite(size.z)).toBe(true);
  }
  // 未知家具占位尺寸坏数不造无穷几何
  const piece = M.build(THREE, { id: 'nope', w: Infinity, d: NaN });
  const size = new THREE.Vector3();
  new THREE.Box3().setFromObject(piece).getSize(size);
  expect(Number.isFinite(size.x) && Number.isFinite(size.z)).toBe(true);
  expect(size.x).toBeLessThanOrEqual(12);
});

test('B3 店里的人站位：坏坐标不上人、店员不站到店外、重叠摆法不双份上人', () => {
  const g = newGame();
  const plan = items => { put(g, '__p', items); return ev(g, 'decor3dPeoplePlan(__p)'); };
  // NaN / 小数坐标的家具整件不认（与校验、测算同一口径）
  expect(plan([{ uid: 'a', id: 'cashier', x: NaN, z: 9, rot: 0 }])).toEqual([]);
  expect(plan([{ uid: 'a', id: 'cashier', x: 0.5, z: 9, rot: 0 }])).toEqual([]);
  expect(plan([{ uid: 'a', id: 'booth4', x: 1, z: Infinity, rot: 0 }])).toEqual([]);
  // 收银台贴后墙 / 转向店门：当班位置落到店外就不上这个人，其余人照常
  for (const it of [
    { uid: 'a', id: 'cashier', x: 0, z: 0, rot: 0 },
    { uid: 'a', id: 'cashier', x: 0, z: 9, rot: 180 },
    { uid: 'a', id: 'stove', x: 0, z: 9, rot: 0 },
  ]) {
    for (const p of plan([it])) {
      expect(Math.abs(p.x), JSON.stringify(it)).toBeLessThan(7);
      expect(Math.abs(p.z), JSON.stringify(it)).toBeLessThan(5);
      expect(Number.isFinite(p.x) && Number.isFinite(p.z)).toBe(true);
    }
  }
  // 两件家具叠在同一格：只认先摆的那件，座位与人都不双份
  const one = plan([{ uid: 'a', id: 'booth4', x: 0, z: 0, rot: 0 }]);
  const dup = plan([
    { uid: 'a', id: 'booth4', x: 0, z: 0, rot: 0 },
    { uid: 'b', id: 'booth4', x: 0, z: 0, rot: 0 },
  ]);
  expect(dup.length).toBe(one.length);
  // 默认摆法人数与封顶照旧，人不进存档
  const items = items0(g);
  const people = plan(items);
  expect(people.length).toBeGreaterThanOrEqual(8);
  expect(people.length).toBeLessThanOrEqual(15);
  expect(apply(g, items, null).ok).toBe(true);
  const saved = JSON.parse(ev(g, 'JSON.stringify(GAME.state.stores.list[0].decor3d)'));
  expect(Object.keys(saved).sort()).toEqual(['appliedCost', 'appliedDay', 'items', 'metrics']);
});

test('B4 测算不双计：重叠的坏件只算先摆的那件，风格舒适封顶不突破', () => {
  const g = newGame();
  put(g, '__dup', [
    { uid: 'a', id: 'booth4', x: 0, z: 0, rot: 0 },
    { uid: 'b', id: 'booth4', x: 0, z: 0, rot: 0 },
    { uid: 'c', id: 'booth4', x: 1, z: 1, rot: 0 },
  ]);
  const m = ev(g, 'decor3dMetrics(__dup, GAME.state.stores.list[0], null)');
  expect(m.furnitureCost).toBe(2400);
  expect(m.seats).toBe(4);
  // 软装拉满再配最贵风格：舒适度封顶 5、来客封顶不突破
  const plants = [];
  for (let z = 0; z < 10; z++) for (let x = 0; x < 14; x++) {
    plants.push({ uid: 'p' + x + '_' + z, id: 'plant', x, z, rot: 0 });
  }
  put(g, '__plants', plants);
  const full = ev(g, `decor3dMetrics(__plants, GAME.state.stores.list[0],
    { wall: 'woodSlat', floor: 'greyStone' })`);
  expect(full.comfort).toBeLessThanOrEqual(5);
  expect(full.trafficFactor).toBeGreaterThanOrEqual(0.92);
  expect(full.trafficFactor).toBeLessThanOrEqual(1.10);
});

test('B5 已付造价坏数不双扣：负数/NaN/字符串按店里现摆法对齐，差额照真扣', () => {
  for (const bad of [-5000, NaN, '118800', null, {}]) {
    const g = newGame();
    const items = items0(g);
    expect(apply(g, items, null).charged).toBe(118800);
    put(g, '__bad', bad);
    ev(g, 'GAME.state.stores.list[0].decor3d.appliedCost = __bad');
    const cash0 = cash(g);
    const again = apply(g, items, null);
    expect(again.ok, String(bad)).toBe(true);
    expect(again.charged, '坏已付造价 ' + String(bad)).toBe(0);
    expect(cash(g)).toBe(cash0);
    // 换贵风格只补风格差额，不把家具钱再收一遍
    put(g, '__bad', bad);
    ev(g, 'GAME.state.stores.list[0].decor3d.appliedCost = __bad');
    const up = apply(g, items, { wall: 'greenPanel', floor: 'checkerTile' });
    expect(up.charged, '坏已付造价升级 ' + String(bad)).toBe(12800 + 15800);
  }
});

test('B6 只换一面风格不丢另一面：部分风格沿用店里现用的那一面', () => {
  const g = newGame();
  const items = items0(g);
  expect(apply(g, items, { wall: 'greenPanel', floor: 'checkerTile' }).ok).toBe(true);
  const cash0 = cash(g);
  const r = apply(g, items, { wall: 'brandBrick' });
  expect(r.ok).toBe(true);
  expect(r.style).toEqual({ wall: 'brandBrick', floor: 'checkerTile' });
  expect(r.charged).toBe(14800 + 15800 - (12800 + 15800));
  expect(cash(g)).toBe(cash0 - r.charged);
  const saved = JSON.parse(ev(g, 'JSON.stringify(GAME.state.stores.list[0].decor3d)'));
  expect(saved.style).toEqual({ wall: 'brandBrick', floor: 'checkerTile' });
  // 预览测算同样沿用，空对象等于不换风格，null 才是明确回开局样子
  put(g, '__items', items);
  expect(ev(g, 'decor3dMetrics(__items, GAME.state.stores.list[0], {}).style'))
    .toEqual({ wall: 'brandBrick', floor: 'checkerTile' });
  expect(ev(g, 'decor3dMetrics(__items, GAME.state.stores.list[0], null).style'))
    .toEqual({ wall: 'warmPlaster', floor: 'oakFloor' });
});

test('B7 已关店来客恒 1、假店与关店换风格不扣钱，现金刚够才放行', () => {
  const g = newGame();
  const items = items0(g);
  expect(apply(g, items, { wall: 'woodSlat', floor: 'greyStone' }).ok).toBe(true);
  expect(ev(g, 'decor3dTrafficFactor(GAME.state.stores.list[0])')).toBeGreaterThan(1);
  ev(g, 'GAME.state.stores.list[0].status = "已关店"');
  expect(ev(g, 'decor3dTrafficFactor(GAME.state.stores.list[0])')).toBe(1);
  const cash0 = cash(g);
  expect(apply(g, items, { wall: 'brandBrick', floor: 'darkWood' }).ok).toBe(false);
  put(g, '__items', items);
  expect(ev(g, `decor3dApply({ id: 999, name: '假店', area: 9999, status: '营业中' },
    __items, { wall: 'woodSlat', floor: 'greyStone' })`).ok).toBe(false);
  expect(cash(g)).toBe(cash0);
  // 现金刚好等于差额放行，差一元整笔拒绝零副作用
  const g2 = newGame();
  const items2 = items0(g2);
  expect(apply(g2, items2, null).ok).toBe(true);
  ev(g2, 'GAME.state.money.cash = 28599');
  expect(apply(g2, items2, { wall: 'greenPanel', floor: 'checkerTile' }).ok).toBe(false);
  expect(cash(g2)).toBe(28599);
  ev(g2, 'GAME.state.money.cash = 28600');
  const r = apply(g2, items2, { wall: 'greenPanel', floor: 'checkerTile' });
  expect(r.ok).toBe(true);
  expect(r.charged).toBe(28600);
  expect(cash(g2)).toBe(0);
});

test('B8 扣款重入换风格只扣一次，清洗后测算快照形状与应用一致', () => {
  const g = newGame();
  const items = items0(g);
  expect(apply(g, items, null).ok).toBe(true);
  put(g, '__items', items);
  ev(g, `__origSpend = GAME.mut.money.spend; __nested = null; __done = false;
    GAME.mut.money.spend = function (n, why) {
      var r = __origSpend(n, why);
      if (!__done) {
        __done = true;
        __nested = decor3dApply(GAME.state.stores.list[0], __items,
          { wall: 'woodSlat', floor: 'greyStone' });
      }
      return r;
    };`);
  const cash0 = cash(g);
  const r = apply(g, items, { wall: 'greenPanel', floor: 'checkerTile' });
  expect(r.ok).toBe(true);
  expect(r.charged).toBe(28600);
  expect(ev(g, '__nested.ok')).toBe(false);
  expect(cash(g)).toBe(cash0 - 28600);
  // 清洗不给旧档测算快照另塞字段，默认风格零价零增量
  const g2 = newGame();
  const items2 = items0(g2);
  expect(apply(g2, items2, null).ok).toBe(true);
  ev(g2, 'decor3dEnsure(GAME.state.stores.list[0])');
  const saved = JSON.parse(ev(g2, 'JSON.stringify(GAME.state.stores.list[0].decor3d)'));
  expect(Object.keys(saved).sort()).toEqual(['appliedCost', 'appliedDay', 'items', 'metrics']);
  expect(saved.metrics.style).toBeUndefined();
  expect(saved.metrics.styleCost).toBe(0);
  expect(saved.appliedCost).toBe(118800);
});

test('B9 缩略图/材质缓存与关闭释放：上限内、重开不重画、关界面放离屏画布', () => {
  const { M, made } = loadModels();
  for (const id of M.ids) M.build(THREE, { id, w: 2, d: 2 });
  for (const wallStyle of ['warmPlaster', 'greenPanel', 'woodSlat', 'brandBrick']) {
    for (const floorStyle of ['oakFloor', 'greyStone', 'checkerTile', 'darkWood']) {
      M.buildRoom(THREE, { cols: 14, rows: 10, wallStyle, floorStyle });
    }
  }
  const info = M.textureCacheInfo();
  expect(info.canvases).toBeLessThanOrEqual(8);
  expect(info.canvases).toBeLessThanOrEqual(info.maxCanvases);
  const painted = made.canvases;
  for (const id of M.ids) M.build(THREE, { id, w: 2, d: 2 });
  expect(made.canvases).toBe(painted);
  M.clearTextureCache();
  expect(M.textureCacheInfo().canvases).toBe(0);
  // 界面接线：缩略图缓存命中不重画；关闭时离屏缩略图画布也一并放掉
  // （画到一半关界面不能把离屏上下文攒着）；人物自适应降帧与关闭释放都在。
  for (const needle of [
    '_d3ThumbCache[c.id]', 'missing.length', 'if (thumbCleanup) thumbCleanup();',
    'forceContextLoss', 'clearTextureCache', 'idleStopped', 'idleFps = 8',
    'peopleGroup', 'intersectObjects(furniture.children',
  ]) {
    expect(DECOR_SRC, '缺接线 ' + needle).toContain(needle);
  }
  // 无画布降级：各风格房间与人物照样建
  const bare = loadModels(false).M;
  expect(meshCount(bare.buildRoom(THREE,
    { cols: 14, rows: 10, wallStyle: 'brandBrick', floorStyle: 'checkerTile' })))
    .toBeGreaterThan(80);
  expect(meshCount(bare.buildPerson(THREE, { role: 'staff', duty: 'kitchen', variant: 3 })))
    .toBeGreaterThan(25);
});

test('B10 模板上限与不串档、因果单出口、文案禁令', () => {
  const g = newGame();
  const items = items0(g);
  put(g, '__items', items);
  ev(g, 'GAME.state.decorTemplates = [{ name: "甲店摆法", items: __items, savedDay: 1 }]');
  ev(g, '_d3Templates()');
  expect(ev(g, 'GAME.state.decorTemplates[0].items === __items')).toBe(false);
  ev(g, '__items[0].x = 13');
  expect(ev(g, 'GAME.state.decorTemplates[0].items[0].x')).not.toBe(13);
  // 塞 20 套只留 12 套
  ev(g, `GAME.state.decorTemplates = Array.from({ length: 20 }, function (_, i) {
    return { name: '模板' + i, items: decor3dDefaultLayout(null), savedDay: 1 };
  });`);
  expect(ev(g, '_d3Templates().length')).toBe(12);
  // 因果单出口：经营来客里装修那一截只乘一次，与装修出口同数
  const g2 = newGame();
  const items2 = items0(g2);
  expect(apply(g2, items2, { wall: 'woodSlat', floor: 'greyStone' }).ok).toBe(true);
  const decorF = ev(g2, 'decor3dTrafficFactor(GAME.state.stores.list[0])');
  const opsF = ev(g2, 'storeOpsTrafficFactor(GAME.state.stores.list[0])');
  expect(Math.abs(opsF - decorF)).toBeLessThanOrEqual(0.0002);
  expect(decorF).toBeLessThanOrEqual(1.10);
  // 撤销重做退风格的接线在，界面文案无实现词、不用裸「第X天」
  for (const needle of ['pushUndo()', 'restoreSnapshot', 'sceneApi.setStyle(S.style)']) {
    expect(DECOR_SRC, '缺接线 ' + needle).toContain(needle);
  }
  for (const src of [DECOR_SRC, MODELS_SRC]) {
    for (const banned of ['引擎', '状态机', '模型口径', '工作台皮肤', 'LLM', '内部模型']) {
      expect(src.includes(banned), '出现禁词 ' + banned).toBe(false);
    }
    expect(/第\s*\d+\s*天/.test(src), '裸第X天').toBe(false);
  }
});
