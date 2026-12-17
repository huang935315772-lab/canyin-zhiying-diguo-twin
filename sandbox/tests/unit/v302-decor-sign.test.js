/* v3.02 3D 装修深化深测（建模组+美术组）：门头招牌四种
 * （品牌发光字默认零价/原木雕刻字/霓虹灯管字/金属立体字），
 * 招牌上写这家店自己的店名、离线程序画字；造价与家具+墙面
 * 地面合并按差额真扣现金，超预算/现金不足/认不出的招牌整笔
 * 拒绝零副作用；各店独立存档，默认零价零增量、旧档零变化；
 * 模板一并带招牌、旧模板无字段按默认零增量；招牌档次只进
 * 环境舒适度一处、顺来客系数同一出口封顶 0.92–1.10；时段
 * 氛围下招牌亮度随档变化、夜宵最亮；关场景释放贴图画布。 */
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
const metrics = (g, items, style, sign, idx = 0) => {
  put(g, '__items', items); put(g, '__style', style); put(g, '__sign', sign);
  return ev(g, `decor3dMetrics(__items, GAME.state.stores.list[${idx}], __style, __sign)`);
};
const apply = (g, items, style, sign, idx = 0) => {
  put(g, '__items', items); put(g, '__style', style); put(g, '__sign', sign);
  return ev(g, `decor3dApply(GAME.state.stores.list[${idx}], __items, __style, __sign)`);
};
const cash = g => ev(g, 'GAME.sel.cash()');
const json = (g, code) => JSON.parse(ev(g, `JSON.stringify(${code})`));
const savedDecor = (g, idx = 0) => json(g, `GAME.state.stores.list[${idx}].decor3d || null`);
const templates = g => json(g, 'GAME.state.decorTemplates || null');

function loadModels(withCanvas = true) {
  const grad = { addColorStop() {} };
  const fakeCtx = () => new Proxy({}, {
    get: (t, k) => {
      if (k === 'createRadialGradient' || k === 'createLinearGradient') return () => grad;
      if (k === 'measureText') return s => ({ width: String(s).length * 60 });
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
const signFaceMat = room => {
  let found = null;
  room.traverse(x => {
    if (x.name === 'decor3d_store_sign') found = x.material;
  });
  return found;
};

test('招牌目录：四种，默认零价零加分，其余带造价与舒适分', () => {
  const g = newGame();
  const signs = ev(g, 'DECOR3D_SIGN_STYLES');
  expect(signs.map(s => s.name)).toEqual(
    ['品牌发光字', '原木雕刻字', '霓虹灯管字', '金属立体字']);
  expect(new Set(signs.map(s => s.id)).size).toBe(4);
  expect(signs[0].price).toBe(0);
  expect(signs[0].comfort).toBe(0);
  for (const s of signs.slice(1)) {
    expect(s.price, s.name).toBeGreaterThan(0);
    expect(s.comfort, s.name).toBeGreaterThan(0);
    expect(s.comfort, s.name).toBeLessThanOrEqual(0.25);
  }
  for (const s of signs) {
    expect(s.swatch.length, s.name + ' 材质小样').toBeGreaterThan(10);
    expect(s.desc.length, s.name + ' 说明').toBeGreaterThan(5);
  }
  expect(new Set(signs.map(s => s.swatch)).size).toBe(4);
  expect(ev(g, 'DECOR3D_DEFAULT_SIGN')).toBe('brandGlow');
  expect(ev(g, 'decor3dSignCost(null)')).toBe(0);
  expect(ev(g, "decor3dSignCost('neonTube')")).toBe(12800);
  // 认招牌：没给沿用店里的，null 是开局样子，认不出回开局样子
  ev(g, "GAME.state.stores.list[0].decor3d = { items: [], sign: 'metal3d' }");
  expect(ev(g, 'decor3dSignOf(undefined, GAME.state.stores.list[0])')).toBe('metal3d');
  expect(ev(g, 'decor3dSignOf(null, GAME.state.stores.list[0])')).toBe('brandGlow');
  expect(ev(g, "decor3dSignOf('nope', GAME.state.stores.list[0])")).toBe('brandGlow');
  expect(ev(g, "decor3dSignOf('__proto__')")).toBe('brandGlow');
});

test('默认招牌零扰动：开局数字一模一样，存档不另加字段', () => {
  const g = newGame();
  ev(g, 'GAME.mut.money.earn(10000000, "v302注资")');
  const items = defaultItems(g);
  const m = metrics(g, items, null, null);
  expect(m.cost).toBe(118800);
  expect(m.furnitureCost).toBe(118800);
  expect(m.styleCost).toBe(0);
  expect(m.signCost).toBe(0);
  expect(m.sign).toBe('brandGlow');
  expect(m.seats).toBe(49);
  expect(m.flow).toBe(87);
  expect(m.comfort).toBe(4.68);
  expect(m.trafficFactor).toBeGreaterThanOrEqual(0.99);
  expect(m.trafficFactor).toBeLessThanOrEqual(1.01);
  // 不给招牌与给默认招牌算出来一样（旧调用形状不变）
  put(g, '__items', items);
  expect(ev(g, 'decor3dMetrics(__items, GAME.state.stores.list[0])').cost).toBe(m.cost);
  const cash0 = cash(g);
  const r = apply(g, items, null, null);
  expect(r.ok).toBe(true);
  expect(r.charged).toBe(m.cost);
  expect(r.sign).toBe('brandGlow');
  expect(cash(g)).toBe(cash0 - m.cost);
  expect(Object.keys(savedDecor(g)).sort())
    .toEqual(['appliedCost', 'appliedDay', 'items', 'metrics']);
  expect(savedDecor(g).metrics.signCost).toBe(0);
});

test('因果一处：招牌只抬舒适度与来客意愿，座位动线翻台不动，封顶不突破', () => {
  const g = newGame();
  const items = defaultItems(g);
  const base = metrics(g, items, null, null);
  for (const sign of ['brandGlow', 'woodCarved', 'neonTube', 'metal3d']) {
    const m = metrics(g, items, null, sign);
    expect(m.seats).toBe(base.seats);
    expect(m.flow).toBe(base.flow);
    expect(m.turnover).toBe(base.turnover);
    expect(m.dailyCap).toBe(base.dailyCap);
    expect(m.cost).toBe(base.cost + m.signCost);
    expect(m.comfort).toBeGreaterThanOrEqual(base.comfort);
    expect(m.trafficFactor).toBeGreaterThanOrEqual(0.92);
    expect(m.trafficFactor).toBeLessThanOrEqual(1.10);
    if (m.signCost > 0) {
      expect(m.comfort, sign).toBeGreaterThan(base.comfort);
      expect(m.trafficFactor).toBeGreaterThan(base.trafficFactor);
    }
  }
  // 墙面地面 + 招牌全上最贵也冲不破封顶（同一出口防双计）
  const maxed = metrics(g, items, { wall: 'woodSlat', floor: 'greyStone' }, 'metal3d');
  expect(maxed.cost).toBe(base.cost + 16800 + 18800 + 16800);
  expect(maxed.comfort).toBeLessThanOrEqual(5);
  expect(maxed.trafficFactor).toBeLessThanOrEqual(1.10);
  const empty = metrics(g, [], { wall: 'woodSlat', floor: 'greyStone' }, 'metal3d');
  expect(empty.trafficFactor).toBeLessThanOrEqual(1.10);
});

test('造价合并真扣：换招牌只补差额，各店各存各的，换回默认不退钱', () => {
  const g = newGame();
  ev(g, 'GAME.mut.money.earn(10000000, "v302注资")');
  const items = defaultItems(g);
  expect(apply(g, items, null, null).ok).toBe(true);
  const cash1 = cash(g);
  // 家具 + 墙面地面 + 招牌一起换：差额合并一笔扣
  const r1 = apply(g, items, { wall: 'greenPanel', floor: 'checkerTile' }, 'neonTube');
  expect(r1.ok).toBe(true);
  expect(r1.charged).toBe(12800 + 15800 + 12800);
  expect(cash(g)).toBe(cash1 - r1.charged);
  expect(savedDecor(g).style).toEqual({ wall: 'greenPanel', floor: 'checkerTile' });
  expect(savedDecor(g).sign).toBe('neonTube');
  expect(savedDecor(g).metrics.signCost).toBe(12800);
  const tf = ev(g, 'decor3dTrafficFactor(GAME.state.stores.list[0])');
  expect(Math.abs(tf - r1.metrics.trafficFactor)).toBeLessThanOrEqual(0.0001);
  // 另一家店没换过，来客恒 1、不带招牌字段
  expect(ev(g, 'decor3dTrafficFactor(GAME.state.stores.list[1])')).toBe(1);
  expect(savedDecor(g, 1)).toBeNull();

  // 不给招牌再应用：沿用已应用的招牌，不悄悄换回默认、不重复收费
  put(g, '__items', items);
  const rKeep = ev(g, 'decor3dApply(GAME.state.stores.list[0], __items)');
  expect(rKeep.ok).toBe(true);
  expect(rKeep.charged).toBe(0);
  expect(savedDecor(g).sign).toBe('neonTube');

  // 换回默认招牌：不退钱，字段收起，再换回去重新补差额
  const cash2 = cash(g);
  const r2 = apply(g, items, { wall: 'greenPanel', floor: 'checkerTile' }, null);
  expect(r2.ok).toBe(true);
  expect(r2.charged).toBe(0);
  expect(cash(g)).toBe(cash2);
  expect(savedDecor(g).sign).toBeUndefined();
  const r3 = apply(g, items, { wall: 'greenPanel', floor: 'checkerTile' }, 'neonTube');
  expect(r3.charged).toBe(12800);
  expect(cash(g)).toBe(cash2 - 12800);
});

test('整笔拒绝零副作用：超预算、现金不足、认不出的招牌都不动钱不动店', () => {
  const g = newGame();
  ev(g, 'GAME.mut.money.earn(10000000, "v302注资")');
  const items = defaultItems(g);
  expect(apply(g, items, null, 'woodCarved').ok).toBe(true);
  const before = savedDecor(g);
  const cash0 = cash(g);
  for (const bad of ['nope', 42, {}, ['neonTube'], '__proto__']) {
    const r = apply(g, items, null, bad);
    expect(r.ok, JSON.stringify(bad)).toBe(false);
    expect(r.reason).toContain('招牌');
    expect(cash(g)).toBe(cash0);
    expect(savedDecor(g)).toEqual(before);
  }
  ev(g, 'GAME.state.money.cash = 1000');
  const rCash = apply(g, items, null, 'metal3d');
  expect(rCash.ok).toBe(false);
  expect(rCash.reason).toContain('现金');
  expect(cash(g)).toBe(1000);
  expect(savedDecor(g)).toEqual(before);
  ev(g, 'GAME.mut.money.earn(10000000, "v302再注资")');

  // 小店预算装不下默认摆法 + 最贵风格 + 金属招牌：整笔拒绝
  ev(g, 'GAME.state.stores.list.push({ id: 3, name: "行无疆·小店", area: 1, status: "营业中" })');
  const cash1 = cash(g);
  const rBudget = apply(g, items, { wall: 'woodSlat', floor: 'greyStone' }, 'metal3d', 2);
  expect(rBudget.ok).toBe(false);
  expect(rBudget.reason).toContain('预算');
  expect(rBudget.reason).toContain('门头招牌');
  expect(cash(g)).toBe(cash1);
  expect(savedDecor(g, 2)).toBeNull();
  // 同一家小店用开局样子装得下
  expect(apply(g, items, null, null, 2).ok).toBe(true);
});

test('存档清洗：坏招牌回开局样子、杂字段不留、往返不丢、旧档零变化', () => {
  const g = newGame();
  ev(g, 'GAME.mut.money.earn(10000000, "v302注资")');
  const items = defaultItems(g);
  expect(apply(g, items, null, 'metal3d').ok).toBe(true);
  const round = JSON.parse(JSON.stringify(savedDecor(g)));
  expect(round.sign).toBe('metal3d');

  ev(g, `GAME.state.stores.list[0].decor3d.sign = 'nope';
         GAME.state.stores.list[0].decor3d.extra = 'x';`);
  ev(g, 'decor3dEnsure(GAME.state.stores.list[0])');
  expect(savedDecor(g).sign).toBeUndefined();
  expect(savedDecor(g).extra).toBeUndefined();
  expect(savedDecor(g).metrics.signCost).toBe(0);

  ev(g, "GAME.state.stores.list[0].decor3d.sign = 'neonTube'");
  ev(g, 'decor3dEnsure(GAME.state.stores.list[0])');
  expect(savedDecor(g).sign).toBe('neonTube');
  expect(savedDecor(g).metrics.signCost).toBe(12800);

  ev(g, 'decor3dEnsure(GAME.state.stores.list[1])');
  expect(savedDecor(g, 1)).toBeNull();
  expect(ev(g, 'decor3dTrafficFactor(GAME.state.stores.list[1])')).toBe(1);
});

test('模板带招牌：保存记下、套到另一家店合并真扣，旧模板零增量', () => {
  const g = newGame();
  ev(g, 'GAME.mut.money.earn(10000000, "v302注资")');
  const items = defaultItems(g);
  put(g, '__items', items);
  const saved = ev(g, "decor3dSaveTemplate('霓虹店', __items, { wall: 'greenPanel', floor: 'checkerTile' }, 'neonTube')");
  expect(saved.ok).toBe(true);
  expect(saved.sign).toBe('neonTube');
  const tpls = templates(g);
  expect(tpls).toHaveLength(1);
  expect(tpls[0].sign).toBe('neonTube');
  expect(Object.keys(tpls[0]).sort()).toEqual(['items', 'name', 'savedDay', 'sign', 'style']);
  ev(g, '_d3Templates()');
  expect(templates(g)[0].sign).toBe('neonTube');
  put(g, '__tpl', templates(g)[0]);
  expect(ev(g, 'decor3dTemplateSign(__tpl)')).toBe('neonTube');

  // 套用到深圳店：家具 + 风格 + 招牌合并一次真扣，广州店不受影响
  const cash0 = cash(g);
  const applied = ev(g, 'decor3dApplyTemplate(GAME.state.stores.list[1], __tpl)');
  expect(applied.ok).toBe(true);
  expect(applied.charged).toBe(118800 + 12800 + 15800 + 12800);
  expect(cash(g)).toBe(cash0 - applied.charged);
  expect(savedDecor(g, 1).sign).toBe('neonTube');
  expect(savedDecor(g, 0)).toBeNull();

  // 旧模板没记招牌：按开局样子套用，招牌造价 0、不另存字段
  put(g, '__old', { name: '旧摆法', items, savedDay: 200 });
  expect(ev(g, 'decor3dTemplateSign(__old)')).toBe('brandGlow');
  const cash1 = cash(g);
  const back = ev(g, 'decor3dApplyTemplate(GAME.state.stores.list[1], __old)');
  expect(back.ok).toBe(true);
  expect(back.charged).toBe(0);
  expect(back.metrics.signCost).toBe(0);
  expect(cash(g)).toBe(cash1);
  expect(savedDecor(g, 1).sign).toBeUndefined();
  expect(savedDecor(g, 1).style).toBeUndefined();

  // 默认招牌模板不另存字段；认不出的招牌存不进去
  const dft = ev(g, "decor3dSaveTemplate('开局招牌', __items, null, null)");
  expect(dft.ok).toBe(true);
  expect(templates(g).find(t => t.name === '开局招牌').sign).toBeUndefined();
  const n0 = templates(g).length;
  expect(ev(g, "decor3dSaveTemplate('假招牌', __items, null, 'nope')").ok).toBe(false);
  expect(templates(g)).toHaveLength(n0);

  // 坏模板清洗：假招牌/原型键/超长名字都回开局样子且不留字段
  ev(g, `GAME.state.decorTemplates = JSON.parse(JSON.stringify([
    { name: '假招牌', items: __items, savedDay: 1, sign: 'nope', junk: 1 },
    { name: '真招牌', items: __items, savedDay: 1, sign: 'woodCarved' },
  ]));
  GAME.state.decorTemplates.push(JSON.parse(
    '{"name":"长","items":' + JSON.stringify(__items) +
    ',"sign":"' + '假'.repeat(300) + '","__proto__":{"polluted":1}}'));`);
  ev(g, '_d3Templates()');
  const cleaned = templates(g);
  expect(cleaned).toHaveLength(3);
  expect(cleaned[0].sign).toBeUndefined();
  expect(cleaned[1].sign).toBe('woodCarved');
  expect(cleaned[2].sign).toBeUndefined();
  expect({}.polluted).toBeUndefined();
  expect(ev(g, '({}).polluted')).toBeUndefined();
});

test('房间真换招牌：四种都建得出、写店名、亮度随档且夜宵最亮', () => {
  const g = newGame();
  const moods = Object.fromEntries(json(g, 'DECOR3D_MOODS').map(m => [m.id, m]));
  const M = loadModels();
  const bases = {};
  for (const signStyle of ['brandGlow', 'woodCarved', 'neonTube', 'metal3d']) {
    const room = M.buildRoom(THREE, {
      cols: 14, rows: 10, signStyle, storeName: '行无疆·广州1店',
    });
    expect(room.userData.signStyle).toBe(signStyle);
    expect(room.userData.storeName).toBe('行无疆·广州1店');
    const n = meshCount(room);
    expect(n, signStyle).toBeGreaterThan(80);
    expect(n, signStyle).toBeLessThan(340);
    const face = signFaceMat(room);
    expect(face, signStyle + ' 字面').toBeTruthy();
    expect(face.map, signStyle + ' 店名字面').toBeTruthy();
    expect(face.userData.d3Glow).toBe('neon');
    expect(face.emissiveIntensity).toBeCloseTo(face.userData.d3GlowBase, 6);
    bases[signStyle] = face.userData.d3GlowBase;
    // 时段倍率下夜宵最亮、清晨最暗（沿用 v2.99 招牌倍率）
    const lit = id => bases[signStyle] * moods[id].neonBoost;
    expect(lit('night')).toBeGreaterThan(lit('dusk'));
    expect(lit('dusk')).toBeGreaterThan(lit('lunch'));
    expect(lit('lunch')).toBeGreaterThan(lit('morning'));
  }
  // 亮度随招牌档次：霓虹最亮、原木雕刻最暗
  expect(bases.neonTube).toBeGreaterThan(bases.brandGlow);
  expect(bases.brandGlow).toBeGreaterThan(bases.metal3d);
  expect(bases.metal3d).toBeGreaterThan(bases.woodCarved);
  // 不给招牌/店名是开局样子；认不出的回开局样子，不炸
  const dft = M.buildRoom(THREE, { cols: 14, rows: 10 });
  expect(dft.userData).toMatchObject({ signStyle: 'brandGlow', storeName: '行无疆' });
  const bad = M.buildRoom(THREE, { cols: 14, rows: 10, signStyle: 'nope', storeName: 42 });
  expect(bad.userData).toMatchObject({ signStyle: 'brandGlow', storeName: '行无疆' });
  // 配方是副本、店名清洗、板宽随店名走
  const plan = M.signStylePlan('neonTube', '  行无疆·广州1店  ');
  expect(plan.storeName).toBe('行无疆·广州1店');
  plan.glowBase = 99;
  expect(M.signStylePlan('neonTube', '行无疆·广州1店').glowBase).not.toBe(99);
  expect(M.signStylePlan('metal3d', '行无疆·上海浦东陆家嘴旗舰店').boardWidth)
    .toBeGreaterThan(M.signStylePlan('metal3d', '行无疆').boardWidth);
  expect(M.signStylePlan(null, '长'.repeat(60)).storeName).toHaveLength(20);
});

test('无 canvas 照样建、关场景放干净、界面接线与文案都在', () => {
  const M = loadModels(false);
  for (const signStyle of ['brandGlow', 'woodCarved', 'neonTube', 'metal3d']) {
    expect(meshCount(M.buildRoom(THREE, {
      cols: 14, rows: 10, signStyle, storeName: '行无疆·广州1店',
    }))).toBeGreaterThan(80);
  }
  const M2 = loadModels();
  for (const signStyle of ['brandGlow', 'woodCarved', 'neonTube', 'metal3d']) {
    M2.buildRoom(THREE, { cols: 14, rows: 10, signStyle, storeName: '行无疆·广州1店' });
  }
  expect(M2.textureCacheInfo().canvases).toBeLessThanOrEqual(M2.textureCacheInfo().maxCanvases);
  M2.clearTextureCache();
  expect(M2.textureCacheInfo().canvases).toBe(0);
  for (const needle of ['signStyle', '门头招牌', 'd3-signpic', 'renderSignCards',
    'setSign', '店里正用这一块', 'decor3dTemplateSign(t)',
    'decor3dSaveTemplate(name, S.items, S.style, S.sign)',
    'decor3dApply(S.store, S.items, S.style, S.sign)',
    'JSON.stringify({ items: S.items, style: S.style, sign: S.sign })',
    'S.sign = decor3dTemplateSign(t)', 'signStyle: S.sign',
    "storeName: (S.store && S.store.name)"]) {
    expect(DECOR_SRC, '缺接线 ' + needle).toContain(needle);
  }
  expect(MODELS_SRC).toContain('signStylePlan');
  expect(MODELS_SRC).toContain('decor3d_store_sign');
  for (const src of [DECOR_SRC, MODELS_SRC]) {
    for (const banned of ['引擎', '状态机', '模型口径', '工作台皮肤', 'LLM']) {
      expect(src.includes(banned), '出现禁词 ' + banned).toBe(false);
    }
  }
  expect(/第\s*\d+\s*天/.test(DECOR_SRC), '裸第X天').toBe(false);
});
