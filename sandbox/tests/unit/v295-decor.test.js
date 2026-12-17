/* v2.95 3D 装修深化深测（建模组+美术组）：木纹/大理石/皮革/织物/墙面/
 * 地板六类程序材质真接到桌面、卡座、沙发、台面与墙面，画布缓存有上限、
 * 关场景能放干净、缩略图反复建不重复画；人物发型/衣领袖口/鞋履/包/
 * 眼镜手表咖啡等细节构成确定且有上限，店员/厨师/客人一眼可辨；
 * 玩法数字与存档口径一模一样。 */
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

/* 假 canvas：记录建了几张画布，2d 操作全部吞掉（只验缓存与接线，不验像素）。 */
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
const texMaterials = o => {
  const set = new Set();
  o.traverse(x => { if (x.isMesh && x.material && x.material.map) set.add(x.material); });
  return [...set];
};

test('材质配方：六类齐全，尺寸/粗糙/凹凸/重复都在合理范围，坏种类不炸', () => {
  const { M } = loadModels();
  for (const kind of ['wood', 'marble', 'leather', 'fabric', 'wall', 'floor']) {
    expect(M.materialKinds).toContain(kind);
    const r = M.materialRecipe(kind);
    expect(r.kind).toBe(kind);
    expect([256, 512]).toContain(r.size);
    expect(r.roughness).toBeGreaterThan(0.05);
    expect(r.roughness).toBeLessThanOrEqual(1);
    expect(r.bump).toBeGreaterThanOrEqual(0);
    expect(r.bump).toBeLessThanOrEqual(0.03);
    expect(r.repeatPerMeter).toBeGreaterThan(0.2);
    expect(r.repeatPerMeter).toBeLessThanOrEqual(4);
    expect(M.textureCacheKey(kind)).toContain(kind);
  }
  // 大理石比皮革光滑，织物比木纹粗糙，皮革颗粒比墙面密
  expect(M.materialRecipe('marble').roughness).toBeLessThan(M.materialRecipe('leather').roughness);
  expect(M.materialRecipe('fabric').roughness).toBeGreaterThan(M.materialRecipe('wood').roughness);
  expect(M.materialRecipe('leather').repeatPerMeter).toBeGreaterThan(M.materialRecipe('wall').repeatPerMeter);
  expect(M.materialRecipe('nope')).toBeNull();
  expect(M.materialRecipe(null)).toBeNull();
  expect(M.textureCacheKey('nope')).toBeNull();
  // 配方是副本，改它不动原件
  const r = M.materialRecipe('wood');
  r.roughness = 9;
  expect(M.materialRecipe('wood').roughness).not.toBe(9);
});

test('纹理重复尺度：表面越大重复越多，有钳位，坏尺寸按一米算', () => {
  const { M } = loadModels();
  const small = M.textureRepeat('leather', 0.5, 0.5);
  const big = M.textureRepeat('leather', 2.6, 0.55);
  expect(big.x).toBeGreaterThan(small.x);
  expect(big.y).toBeGreaterThanOrEqual(small.y);
  for (const rep of [small, big]) {
    expect(rep.x).toBeGreaterThanOrEqual(0.25);
    expect(rep.x).toBeLessThanOrEqual(24);
  }
  expect(M.textureRepeat('wood', 1000, 1000).x).toBe(24);
  expect(M.textureRepeat('wood', 0.01, 0.01).x).toBe(0.25);
  for (const bad of [0, -3, NaN, Infinity, null, undefined, 'x']) {
    const rep = M.textureRepeat('wood', bad, bad);
    expect(Number.isFinite(rep.x) && rep.x > 0).toBe(true);
    expect(rep).toEqual(M.textureRepeat('wood', 1, 1));
  }
  expect(Number.isFinite(M.textureRepeat('nope', 2, 3).x)).toBe(true);
});

test('材质真接进场景：桌面木纹、卡座皮革、台面大理石、沙发织物、墙面地板都有贴图', () => {
  const { M } = loadModels();
  const cases = [
    ['booth6', 3], ['table4', 2], ['cashier', 1], ['display', 1],
    ['pickup', 1], ['bar', 1], ['sofa', 3], ['stool', 1], ['brandwall', 1], ['shelf', 1],
  ];
  for (const [id, minTex] of cases) {
    const piece = M.build(THREE, { id, w: 2, d: 2 });
    expect(texMaterials(piece).length, id + ' 带贴图材质数').toBeGreaterThanOrEqual(minTex);
  }
  // 带贴图的材质同时带凹凸层，重复尺度合理
  const booth = M.build(THREE, { id: 'booth4', w: 2, d: 2 });
  for (const m of texMaterials(booth)) {
    expect(m.bumpMap, '凹凸层').toBeTruthy();
    expect(m.map.repeat.x).toBeGreaterThanOrEqual(0.25);
    expect(m.map.repeat.x).toBeLessThanOrEqual(24);
    expect(m.bumpMap.repeat.x).toBe(m.map.repeat.x);
  }
  const room = M.buildRoom(THREE, { cols: 14, rows: 10 });
  expect(texMaterials(room).length).toBeGreaterThanOrEqual(6);
  const info = M.textureCacheInfo();
  expect(info.kinds.sort()).toEqual(['fabric', 'floor', 'leather', 'marble', 'wall', 'wood']);
});

test('画布缓存：每类只画一次，缩略图反复建不重画，释放后按需重画', () => {
  const { M, made } = loadModels();
  for (const id of M.ids) M.build(THREE, { id, w: 2, d: 2 });
  M.buildRoom(THREE, { cols: 14, rows: 10 });
  const info = M.textureCacheInfo();
  expect(info.canvases).toBeLessThanOrEqual(6);
  expect(info.canvases).toBeLessThanOrEqual(info.maxCanvases);
  expect(info.bytes).toBeLessThanOrEqual(4.5 * 1024 * 1024);
  const paintedOnce = made.canvases;
  // 模拟缩略图离屏反复建同一批家具：材质与招牌/光晕小图都不再新建画布
  for (let round = 0; round < 3; round++) {
    for (const id of M.ids) {
      const piece = M.build(THREE, { id, w: 2, d: 2 });
      piece.traverse(n => {
        if (n.geometry) n.geometry.dispose();
        if (n.material) {
          if (n.material.map) n.material.map.dispose();
          if (n.material.bumpMap) n.material.bumpMap.dispose();
          n.material.dispose();
        }
      });
    }
  }
  expect(M.textureCacheInfo().canvases).toBe(info.canvases);
  expect(made.canvases - paintedOnce).toBe(0);
  // 关场景释放：缓存清零，再建只重画用到的种类
  M.clearTextureCache();
  expect(M.textureCacheInfo()).toEqual({ canvases: 0, maxCanvases: info.maxCanvases, kinds: [], bytes: 0 });
  M.build(THREE, { id: 'booth4', w: 2, d: 2 });
  expect(M.textureCacheInfo().kinds.sort()).toEqual(['leather', 'wood']);
  M.clearTextureCache();
  M.clearTextureCache();   // 重复释放不炸
  expect(M.textureCacheInfo().canvases).toBe(0);
});

test('无 canvas 时降级纯色：家具房间人物照样建得出来', () => {
  const { M } = loadModels(false);
  for (const id of M.ids) expect(meshCount(M.build(THREE, { id, w: 2, d: 2 })), id).toBeGreaterThan(3);
  expect(meshCount(M.buildRoom(THREE, { cols: 14, rows: 10 }))).toBeGreaterThan(80);
  expect(meshCount(M.buildPerson(THREE, { role: 'customer', variant: 2 }))).toBeGreaterThan(25);
  expect(M.textureCacheInfo().canvases).toBe(0);
});

test('人物细节构成：发型六样、身份可辨、随身小物有上限、坏输入不炸', () => {
  const { M } = loadModels();
  const hairs = new Set();
  for (let v = 0; v < 12; v++) hairs.add(M.personDetailPlan({ role: 'customer', variant: v }).hair);
  expect(hairs.size).toBe(6);
  const staff = M.personDetailPlan({ role: 'staff', duty: 'counter', variant: 3 });
  expect(staff.hair).toBe('cap');
  expect(staff.apron).toBe('green');
  expect(staff.badge).toBe(true);
  expect(staff.bag).toBeNull();
  const chef = M.personDetailPlan({ role: 'staff', duty: 'kitchen', variant: 5 });
  expect(chef.hair).toBe('chefhat');
  expect(chef.apron).toBe('cream');
  expect(chef.neckerchief).toBe(true);
  for (let v = 0; v < 24; v++) {
    for (const opts of [
      { role: 'staff', duty: 'counter' }, { role: 'staff', duty: 'kitchen' },
      { role: 'customer', pose: 'stand' }, { role: 'customer', pose: 'sit' },
      { role: 'customer', pose: 'stand', hold: 'phone' },
    ]) {
      const plan = M.personDetailPlan({ ...opts, variant: v });
      expect(plan.accessories).toBeLessThanOrEqual(4);
      expect(plan.cuff).toBe(true);
      expect(['sneaker', 'loafer', 'heel', 'work']).toContain(plan.shoe);
      if (plan.coffee) expect(plan.role).toBe('customer');
    }
  }
  // 确定性 + 坏输入
  expect(M.personDetailPlan({ role: 'customer', variant: 7 }))
    .toEqual(M.personDetailPlan({ role: 'customer', variant: 7 }));
  for (const bad of [null, undefined, 42, 'x', { variant: NaN }, { variant: -9 }, { role: 'alien' }]) {
    const plan = M.personDetailPlan(bad);
    expect(['staff', 'customer']).toContain(plan.role);
    expect(Number.isInteger(plan.variant)).toBe(true);
  }
});

test('人物简模：细节变多但网格有上限，站高坐高照旧，脚不陷地', () => {
  const { M } = loadModels();
  let maxMeshes = 0;
  for (let v = 0; v < 24; v++) {
    for (const opts of [
      { role: 'staff', duty: 'counter', pose: 'stand' },
      { role: 'staff', duty: 'kitchen', pose: 'stand' },
      { role: 'staff', duty: 'floor', pose: 'stand', hold: 'tray' },
      { role: 'customer', pose: 'stand' },
      { role: 'customer', pose: 'stand', hold: 'phone' },
      { role: 'customer', pose: 'sit' },
    ]) {
      const person = M.buildPerson(THREE, { ...opts, variant: v });
      const n = meshCount(person);
      maxMeshes = Math.max(maxMeshes, n);
      expect(n).toBeGreaterThanOrEqual(35);
      expect(n).toBeLessThanOrEqual(85);
      const box = new THREE.Box3().setFromObject(person);
      expect(box.min.y).toBeGreaterThanOrEqual(-0.02);
      for (const k of ['head', 'torso', 'armL', 'armR', 'foreL', 'foreR']) {
        expect(person.userData.parts[k]).toBeTruthy();
      }
    }
  }
  expect(maxMeshes).toBeGreaterThan(55);   // 细节确实加上了
  const size = o => { const s = new THREE.Vector3(); new THREE.Box3().setFromObject(o).getSize(s); return s; };
  const guest = M.buildPerson(THREE, { role: 'customer', pose: 'stand', variant: 7 });
  expect(size(guest).y).toBeGreaterThan(1.55);
  expect(size(guest).y).toBeLessThan(1.9);
  expect(size(M.buildPerson(THREE, { role: 'customer', pose: 'sit', variant: 9 })).y).toBeLessThan(1.55);
  expect(size(M.buildPerson(THREE, { role: 'staff', duty: 'kitchen', variant: 5 })).y)
    .toBeGreaterThan(size(guest).y);
});

test('玩法不变：默认摆法/人数上限/存档口径照旧，释放接线在', () => {
  const g = createGame();
  runInContext(SO_SRC, g, { filename: 'storeops.js' });
  runInContext(DECOR_SRC, g, { filename: 'decor3d.js' });
  ev(g, `GAME.state.stores.list = [
    { id: 1, name: '行无疆·广州1店', city: '广州', area: 180, seats: 48,
      status: '营业中', rating: 4.5, revenue: 5800 },
  ];`);
  const items = ev(g, 'decor3dDefaultLayout(GAME.state.stores.list[0])');
  put(g, '__items', items);
  const m = ev(g, 'decor3dMetrics(__items, GAME.state.stores.list[0])');
  expect(m.seats).toBe(49);
  expect(m.flow).toBe(87);
  expect(ev(g, 'DECOR3D_ART.peopleMax')).toBe(15);
  const people = ev(g, 'decor3dPeoplePlan(__items)');
  expect(people.length).toBeLessThanOrEqual(15);
  ev(g, 'GAME.mut.money.earn(10000000, "v295注资")');
  const cash0 = ev(g, 'GAME.sel.cash()');
  const r = ev(g, 'decor3dApply(GAME.state.stores.list[0], __items)');
  expect(r.ok).toBe(true);
  expect(r.charged).toBe(m.cost);
  expect(ev(g, 'GAME.sel.cash()')).toBe(cash0 - m.cost);
  const saved = JSON.parse(ev(g, 'JSON.stringify(GAME.state.stores.list[0].decor3d)'));
  expect(Object.keys(saved).sort()).toEqual(['appliedCost', 'appliedDay', 'items', 'metrics']);
  for (const it of saved.items) expect(Object.keys(it).sort()).toEqual(['id', 'rot', 'uid', 'x', 'z']);
  // 释放接线：凹凸层随贴图一起放，关场景清画布缓存
  expect(DECOR_SRC).toContain("'bumpMap'");
  expect(DECOR_SRC).toContain('clearTextureCache');
  expect(DECOR_SRC).toContain('disposeObj(piece)');
  // 界面文案禁令
  for (const src of [DECOR_SRC, MODELS_SRC]) {
    for (const banned of ['引擎', '状态机', '模型口径', '工作台皮肤', 'LLM']) {
      expect(src.includes(banned), '出现禁词 ' + banned).toBe(false);
    }
  }
});
