/* v2.96 3D 装修深化深测（建模组+美术组+代码开发）：墙面四种
 * （暖白抹灰/墨绿墙板/原木格栅/品牌砖墙）与地面四种（原木地板/
 * 浅灰石材/黑白拼砖/深色木纹）程序材质真接进房间、切换即时预览；
 * 风格造价与家具造价合并按差额真扣现金，超预算/现金不足/认不出
 * 的风格整笔拒绝零副作用；每店风格各自存档，旧档默认现风格零
 * 变化、坏数据清洗；风格档次只进环境舒适度一处、顺来客系数同一
 * 出口、总封顶 0.92–1.10 不突破，默认风格开局数字一模一样。 */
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
  ];`);
  return g;
}
const defaultItems = g => ev(g, 'decor3dDefaultLayout(GAME.state.stores.list[0])');
const metrics = (g, items, style, idx = 0) => {
  put(g, '__items', items); put(g, '__style', style);
  return ev(g, `decor3dMetrics(__items, GAME.state.stores.list[${idx}], __style)`);
};
const apply = (g, items, style, idx = 0) => {
  put(g, '__items', items); put(g, '__style', style);
  return ev(g, `decor3dApply(GAME.state.stores.list[${idx}], __items, __style)`);
};
const cash = g => ev(g, 'GAME.sel.cash()');
const savedDecor = (g, idx = 0) =>
  JSON.parse(ev(g, `JSON.stringify(GAME.state.stores.list[${idx}].decor3d || null)`));

function loadModels(withCanvas = true) {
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
      createElement: () => ({ width: 0, height: 0, getContext: () => fakeCtx() }),
    };
  }
  createContext(sandbox);
  runInContext(MODELS_SRC, sandbox, { filename: 'decor3d-models.js' });
  return sandbox.Decor3DModels;
}
const meshCount = o => { let n = 0; o.traverse(x => { if (x.isMesh) n += 1; }); return n; };

test('风格目录：墙面地面各四种，默认零价零加分，其余带造价与舒适分', () => {
  const g = newGame();
  const walls = ev(g, 'DECOR3D_WALL_STYLES');
  const floors = ev(g, 'DECOR3D_FLOOR_STYLES');
  expect(walls.map(s => s.name)).toEqual(['暖白抹灰', '墨绿墙板', '原木格栅', '品牌砖墙']);
  expect(floors.map(s => s.name)).toEqual(['原木地板', '浅灰石材', '黑白拼砖', '深色木纹']);
  for (const list of [walls, floors]) {
    expect(new Set(list.map(s => s.id)).size).toBe(4);
    expect(list[0].price).toBe(0);
    expect(list[0].comfort).toBe(0);
    for (const s of list.slice(1)) {
      expect(s.price, s.name).toBeGreaterThan(0);
      expect(s.comfort, s.name).toBeGreaterThan(0);
      expect(s.comfort, s.name).toBeLessThanOrEqual(0.25);
    }
    for (const s of list) {
      expect(s.swatch.length, s.name + ' 材质小样').toBeGreaterThan(10);
      expect(s.desc.length, s.name + ' 说明').toBeGreaterThan(5);
    }
    expect(new Set(list.map(s => s.swatch)).size).toBe(4);
  }
  expect(ev(g, 'DECOR3D_DEFAULT_STYLE')).toEqual({ wall: 'warmPlaster', floor: 'oakFloor' });
  expect(ev(g, 'decor3dStyleCost(null)')).toBe(0);
  put(g, '__s', { wall: 'woodSlat', floor: 'greyStone' });
  expect(ev(g, 'decor3dStyleCost(__s)')).toBe(16800 + 18800);
});

test('默认风格零扰动：开局数字与从前一模一样，存档不另加字段', () => {
  const g = newGame();
  ev(g, 'GAME.mut.money.earn(10000000, "v296注资")');
  const items = defaultItems(g);
  const m = metrics(g, items, null);
  expect(m.cost).toBe(118800);
  expect(m.furnitureCost).toBe(118800);
  expect(m.styleCost).toBe(0);
  expect(m.seats).toBe(49);
  expect(m.flow).toBe(87);
  expect(m.comfort).toBe(4.68);
  expect(m.trafficFactor).toBeGreaterThanOrEqual(0.99);
  expect(m.trafficFactor).toBeLessThanOrEqual(1.01);
  // 不给风格与给默认风格算出来一样
  put(g, '__items', items);
  expect(ev(g, 'decor3dMetrics(__items, GAME.state.stores.list[0])').cost).toBe(m.cost);
  const cash0 = cash(g);
  const r = apply(g, items, null);
  expect(r.ok).toBe(true);
  expect(r.charged).toBe(m.cost);
  expect(cash(g)).toBe(cash0 - m.cost);
  expect(Object.keys(savedDecor(g)).sort()).toEqual(['appliedCost', 'appliedDay', 'items', 'metrics']);
});

test('因果一处：风格只抬舒适度与来客意愿，座位动线翻台不动，封顶不突破', () => {
  const g = newGame();
  const items = defaultItems(g);
  const base = metrics(g, items, null);
  const walls = ev(g, 'DECOR3D_WALL_STYLES').map(s => s.id);
  const floors = ev(g, 'DECOR3D_FLOOR_STYLES').map(s => s.id);
  for (const wall of walls) {
    for (const floor of floors) {
      const m = metrics(g, items, { wall, floor });
      expect(m.seats).toBe(base.seats);
      expect(m.flow).toBe(base.flow);
      expect(m.turnover).toBe(base.turnover);
      expect(m.dailyCap).toBe(base.dailyCap);
      expect(m.cost).toBe(base.cost + m.styleCost);
      expect(m.comfort).toBeGreaterThanOrEqual(base.comfort);
      expect(m.trafficFactor).toBeGreaterThanOrEqual(0.92);
      expect(m.trafficFactor).toBeLessThanOrEqual(1.10);
      if (m.styleCost > 0) {
        expect(m.comfort, wall + '/' + floor).toBeGreaterThan(base.comfort);
        expect(m.trafficFactor).toBeGreaterThan(base.trafficFactor);
      }
    }
  }
  // 空店配最贵风格也冲不破封顶
  const empty = metrics(g, [], { wall: 'woodSlat', floor: 'greyStone' });
  expect(empty.trafficFactor).toBeLessThanOrEqual(1.10);
  expect(empty.comfort).toBeLessThanOrEqual(5);
});

test('造价合并真扣：换风格只补差额，各店各存各的，换回默认不退钱', () => {
  const g = newGame();
  ev(g, 'GAME.mut.money.earn(10000000, "v296注资")');
  const items = defaultItems(g);
  const premium = { wall: 'greenPanel', floor: 'checkerTile' };
  const styleCost = 12800 + 15800;

  const r0 = apply(g, items, null);
  expect(r0.ok).toBe(true);
  const cash1 = cash(g);
  const r1 = apply(g, items, premium);
  expect(r1.ok).toBe(true);
  expect(r1.charged).toBe(styleCost);
  expect(cash(g)).toBe(cash1 - styleCost);
  expect(savedDecor(g).style).toEqual(premium);
  expect(savedDecor(g).appliedCost).toBe(r0.metrics.cost + styleCost);
  expect(savedDecor(g).metrics.styleCost).toBe(styleCost);
  // 来客系数走同一出口，认存下的风格
  const tf = ev(g, 'decor3dTrafficFactor(GAME.state.stores.list[0])');
  expect(Math.abs(tf - r1.metrics.trafficFactor)).toBeLessThanOrEqual(0.0001);
  expect(tf).toBeGreaterThan(r0.metrics.trafficFactor);
  // 另一家店没换过，来客恒 1、不带风格字段
  expect(ev(g, 'decor3dTrafficFactor(GAME.state.stores.list[1])')).toBe(1);
  expect(savedDecor(g, 1)).toBeNull();

  // 不给风格再应用：沿用已应用的风格，不悄悄换回默认、不重复收费
  put(g, '__items', items);
  const rKeep = ev(g, 'decor3dApply(GAME.state.stores.list[0], __items)');
  expect(rKeep.ok).toBe(true);
  expect(rKeep.charged).toBe(0);
  expect(savedDecor(g).style).toEqual(premium);

  // 换回默认：不退钱，风格字段收起，再换回去重新补差额
  const cash2 = cash(g);
  const r2 = apply(g, items, null);
  expect(r2.ok).toBe(true);
  expect(r2.charged).toBe(0);
  expect(cash(g)).toBe(cash2);
  expect(savedDecor(g).style).toBeUndefined();
  const r3 = apply(g, items, premium);
  expect(r3.charged).toBe(styleCost);
  expect(cash(g)).toBe(cash2 - styleCost);
});

test('整笔拒绝零副作用：超预算、现金不足、认不出的风格都不动钱不动店', () => {
  const g = newGame();
  ev(g, 'GAME.mut.money.earn(10000000, "v296注资")');
  const items = defaultItems(g);
  expect(apply(g, items, null).ok).toBe(true);
  const before = savedDecor(g);
  const cash0 = cash(g);

  // 认不出的风格
  for (const bad of [{ wall: 'nope' }, { floor: 42 }, 'greenPanel', [1, 2]]) {
    const r = apply(g, items, bad);
    expect(r.ok, JSON.stringify(bad)).toBe(false);
    expect(cash(g)).toBe(cash0);
    expect(savedDecor(g)).toEqual(before);
  }
  // 现金不足补风格差额
  ev(g, 'GAME.state.money.cash = 1000');
  const rCash = apply(g, items, { wall: 'woodSlat', floor: 'greyStone' });
  expect(rCash.ok).toBe(false);
  expect(rCash.reason).toContain('现金');
  expect(cash(g)).toBe(1000);
  expect(savedDecor(g)).toEqual(before);
  ev(g, 'GAME.mut.money.earn(10000000, "v296再注资")');

  // 小店预算装不下默认摆法 + 最贵风格：整笔拒绝，店里照旧未应用
  ev(g, 'GAME.state.stores.list.push({ id: 3, name: "行无疆·小店", area: 1, status: "营业中" })');
  const cash1 = cash(g);
  const rBudget = apply(g, items, { wall: 'woodSlat', floor: 'greyStone' }, 2);
  expect(rBudget.ok).toBe(false);
  expect(rBudget.reason).toContain('预算');
  expect(rBudget.reason).toContain('墙面地面');
  expect(cash(g)).toBe(cash1);
  expect(savedDecor(g, 2)).toBeNull();
  // 同一家小店用默认风格则装得下
  expect(apply(g, items, null, 2).ok).toBe(true);
});

test('存档清洗：坏风格各自回退、杂字段不留、往返不丢、旧档零变化', () => {
  const g = newGame();
  ev(g, 'GAME.mut.money.earn(10000000, "v296注资")');
  const items = defaultItems(g);
  expect(apply(g, items, { wall: 'brandBrick', floor: 'darkWood' }).ok).toBe(true);
  // 往返一圈风格还在
  const round = JSON.parse(JSON.stringify(savedDecor(g)));
  expect(round.style).toEqual({ wall: 'brandBrick', floor: 'darkWood' });

  // 坏档：一边认不出、一边认得出、还塞了杂字段
  ev(g, `GAME.state.stores.list[0].decor3d.style = { wall: 'nope', floor: 'checkerTile', junk: 1 };
         GAME.state.stores.list[0].decor3d.extra = 'x';`);
  ev(g, 'decor3dEnsure(GAME.state.stores.list[0])');
  const cleaned = savedDecor(g);
  expect(cleaned.style).toEqual({ wall: 'warmPlaster', floor: 'checkerTile' });
  expect(cleaned.extra).toBeUndefined();
  expect(cleaned.metrics.styleCost).toBe(15800);

  // 全坏风格洗回默认且不留字段
  ev(g, 'GAME.state.stores.list[0].decor3d.style = "坏数据"');
  ev(g, 'decor3dEnsure(GAME.state.stores.list[0])');
  expect(savedDecor(g).style).toBeUndefined();
  expect(savedDecor(g).metrics.styleCost).toBe(0);

  // 旧档没有 decor3d：清洗不动它
  ev(g, 'decor3dEnsure(GAME.state.stores.list[1])');
  expect(savedDecor(g, 1)).toBeNull();
  expect(ev(g, 'decor3dTrafficFactor(GAME.state.stores.list[1])')).toBe(1);
});

test('房间真换风格：十六种组合都建得出、带贴图、网格有上限', () => {
  const M = loadModels();
  const walls = ['warmPlaster', 'greenPanel', 'woodSlat', 'brandBrick'];
  const floors = ['oakFloor', 'greyStone', 'checkerTile', 'darkWood'];
  for (const wallStyle of walls) {
    for (const floorStyle of floors) {
      const room = M.buildRoom(THREE, { cols: 14, rows: 10, wallStyle, floorStyle });
      expect(room.userData.wallStyle).toBe(wallStyle);
      expect(room.userData.floorStyle).toBe(floorStyle);
      const n = meshCount(room);
      expect(n, wallStyle + '/' + floorStyle).toBeGreaterThan(80);
      expect(n, wallStyle + '/' + floorStyle).toBeLessThan(320);
      let texMats = 0;
      const set = new Set();
      room.traverse(x => { if (x.isMesh && x.material && x.material.map) set.add(x.material); });
      texMats = set.size;
      expect(texMats, wallStyle + '/' + floorStyle + ' 带贴图材质').toBeGreaterThanOrEqual(5);
    }
  }
  // 认不出的风格回开局样子，不炸
  const room = M.buildRoom(THREE, { cols: 14, rows: 10, wallStyle: 'nope', floorStyle: 42 });
  expect(room.userData).toMatchObject({ wallStyle: 'warmPlaster', floorStyle: 'oakFloor' });
  // 配方是副本，改它不动原件；坏输入回默认
  const plan = M.roomStylePlan('brandBrick', 'checkerTile');
  expect(plan.wall.kind).toBe('brick');
  expect(plan.floor.kind).toBe('checker');
  plan.wall.kind = 'x';
  expect(M.roomStylePlan('brandBrick', 'checkerTile').wall.kind).toBe('brick');
  expect(M.roomStylePlan(null, undefined).wall.id).toBe('warmPlaster');
  expect(M.roomStylePlan('greenPanel', 'greyStone').floor.kind).toBe('marble');
  expect(M.roomStylePlan('woodSlat', 'darkWood').wall.kind).toBe('wood');
});

test('材质缓存不回退：全风格切换画布不超上限，关场景放干净', () => {
  const M = loadModels();
  for (const id of M.ids) M.build(THREE, { id, w: 2, d: 2 });
  for (const wallStyle of ['warmPlaster', 'greenPanel', 'woodSlat', 'brandBrick']) {
    for (const floorStyle of ['oakFloor', 'greyStone', 'checkerTile', 'darkWood']) {
      M.buildRoom(THREE, { cols: 14, rows: 10, wallStyle, floorStyle });
    }
  }
  const info = M.textureCacheInfo();
  expect(info.canvases).toBeLessThanOrEqual(info.maxCanvases);
  expect(info.kinds.sort()).toEqual(
    ['brick', 'checker', 'fabric', 'floor', 'leather', 'marble', 'wall', 'wood']);
  M.clearTextureCache();
  expect(M.textureCacheInfo().canvases).toBe(0);
  // 默认房间不预画砖墙/拼砖画布
  M.buildRoom(THREE, { cols: 14, rows: 10 });
  expect(M.textureCacheInfo().kinds).not.toContain('brick');
  expect(M.textureCacheInfo().kinds).not.toContain('checker');
});

test('无 canvas 时各风格房间照样建，界面接线与文案都在', () => {
  const M = loadModels(false);
  for (const wallStyle of ['warmPlaster', 'greenPanel', 'woodSlat', 'brandBrick']) {
    for (const floorStyle of ['oakFloor', 'greyStone', 'checkerTile', 'darkWood']) {
      expect(meshCount(M.buildRoom(THREE, { cols: 14, rows: 10, wallStyle, floorStyle })))
        .toBeGreaterThan(80);
    }
  }
  // 界面：风格页签、材质小样卡、选中高亮、即时预览、底部预算与来客意愿
  for (const needle of ['wallStyle', 'floorStyle', '墙面风格', '地面风格', 'd3-stylepic',
    'renderStyleCards', 'setStyle', '店里正用这一套', '墙面地面', '来客意愿',
    'decor3dApply(S.store, S.items, S.style, S.sign)']) {
    expect(DECOR_SRC, '缺接线 ' + needle).toContain(needle);
  }
  for (const src of [DECOR_SRC, MODELS_SRC]) {
    for (const banned of ['引擎', '状态机', '模型口径', '工作台皮肤', 'LLM']) {
      expect(src.includes(banned), '出现禁词 ' + banned).toBe(false);
    }
  }
});
