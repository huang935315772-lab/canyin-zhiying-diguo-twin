/* v3.01 全面深查 B 组（3D 门店装修）：v2.99 昼夜灯光氛围、v3.00
 * 家具库扩充六件与摆放/旋转拆除/模板带风格/应用差额/来客封顶/
 * 人物站位/缩略图/材质缓存/关闭释放的咬合。先探针复现、确认真
 * 问题才修；本文件是修复后的回归（修复前多条为红）。 */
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
  ]; GAME.mut.money.earn(10000000, 'v301注资');`);
  return g;
}
const json = (g, code) => JSON.parse(ev(g, `JSON.stringify(${code})`));
const cash = g => ev(g, 'GAME.sel.cash()');
const apply = (g, items, style, idx = 0) => {
  put(g, '__items', items); put(g, '__style', style);
  return ev(g, `decor3dApply(GAME.state.stores.list[${idx}], __items, __style)`);
};
const plan = (g, items, mood) => {
  put(g, '__p', items); put(g, '__mood', mood);
  return json(g, 'decor3dPeoplePlan(__p, __mood)');
};
function loadModels() {
  const grad = { addColorStop() {} };
  const sandbox = {
    console, window: {},
    document: {
      createElement: () => ({
        width: 0, height: 0,
        getContext: () => new Proxy({}, {
          get: (t, k) => {
            if (k === 'createRadialGradient') return () => grad;
            if (k === 'measureText') return () => ({ width: 10 });
            return () => {};
          },
          set: () => true,
        }),
      }),
    },
  };
  createContext(sandbox);
  runInContext(MODELS_SRC, sandbox, { filename: 'decor3d-models.js' });
  return sandbox.Decor3DModels;
}
const sixLayout = () => [
  { uid: 'n1', id: 'boothScreen', x: 0, z: 0, rot: 0 },
  { uid: 'n2', id: 'kidsCorner', x: 3, z: 0, rot: 0 },
  { uid: 'n3', id: 'sauceBar', x: 6, z: 0, rot: 0 },
  { uid: 'n4', id: 'waitBench', x: 9, z: 0, rot: 0 },
  { uid: 'n5', id: 'mingdang', x: 0, z: 3, rot: 0 },
  { uid: 'n6', id: 'greenWall', x: 4, z: 3, rot: 0 },
];
function minPairDist(people) {
  let min = Infinity;
  for (let i = 0; i < people.length; i++) {
    for (let j = i + 1; j < people.length; j++) {
      min = Math.min(min, Math.hypot(people[i].x - people[j].x, people[i].z - people[j].z));
    }
  }
  return min;
}

test('假店：门店表已建但为空时，表外店不扣钱、来客恒 1', () => {
  const g = newGame();
  const items = sixLayout();
  put(g, '__items', items);
  ev(g, 'GAME.state.stores.list = [];');
  const cash0 = cash(g);
  const r = ev(g, `decor3dApply({ id: 777, name: '假店', area: 99999,
    status: '营业中' }, __items)`);
  expect(r.ok).toBe(false);
  expect(cash(g)).toBe(cash0);
  // 假店自带一套摆法也不能凭空拿到来客加成
  put(g, '__fake', { id: 777, name: '假店', status: '营业中',
    decor3d: { items, appliedCost: 28400 } });
  expect(ev(g, 'decor3dTrafficFactor(__fake)')).toBe(1);
  expect(ev(g, 'openDecor3D(__fake)')).toBe(false);
});

test('已付造价坏数 + 现摆法混坏件：按清洗后造价对齐，不双扣', () => {
  const g = newGame();
  const items = ev(g, 'decor3dDefaultLayout(GAME.state.stores.list[0])');
  const premium = { wall: 'greenPanel', floor: 'checkerTile' };
  const r0 = apply(g, items, premium);
  expect(r0.ok).toBe(true);
  // 坏档：已付造价读不出，现摆法里又混进重叠件与不认识的件
  ev(g, `GAME.state.stores.list[0].decor3d.appliedCost = NaN;
    GAME.state.stores.list[0].decor3d.items.push(
      { uid: 'dup', id: 'booth4', x: 0, z: 3, rot: 0 },
      { uid: '__proto__', id: 'noSuchThing', x: 0, z: 0, rot: 0 });`);
  const cash0 = cash(g);
  const again = apply(g, items, premium);
  expect(again.ok).toBe(true);
  expect(again.charged).toBe(0);
  expect(cash(g)).toBe(cash0);
  // 再添一件新家具只补这一件的钱
  ev(g, `GAME.state.stores.list[0].decor3d.appliedCost = '坏了';
    GAME.state.stores.list[0].decor3d.items.push(
      { uid: 'dup2', id: 'booth4', x: 0, z: 3, rot: 0 },
      { uid: 'dup3', id: 'greenWall', x: 0, z: 3, rot: 0 });`);
  const more = items.concat([{ uid: 'wb', id: 'waitBench', x: 8, z: 9, rot: 0 }]);
  const cash1 = cash(g);
  const up = apply(g, more, premium);
  expect(up.ok).toBe(true);
  expect(up.charged).toBe(2800);
  expect(cash(g)).toBe(cash1 - 2800);
});

test('人物站位不重叠：托盘/门口/当班的人不站到同一个人身上', () => {
  const g = newGame();
  const cases = [
    [{ uid: 'a', id: 'prep', x: 6, z: 4, rot: 0 }],        // 后厨当班 vs 端托盘
    [{ uid: 'a', id: 'prep', x: 6, z: 8, rot: 0 }],        // 后厨当班 vs 门口客人
    [{ uid: 'a', id: 'display', x: 6, z: 6, rot: 0 }],     // 柜台当班 vs 端托盘
    [{ uid: 'a', id: 'display', x: 6, z: 8, rot: 90 }],    // 柜台当班 vs 门口客人
    [{ uid: 'a', id: 'cashier', x: 5, z: 5, rot: 0 },
     { uid: 'b', id: 'prep', x: 5, z: 3, rot: 0 }],        // 两位当班挨太近
    [{ uid: 'a', id: 'mingdang', x: 5, z: 6, rot: 0 }],    // 明档师傅 vs 端托盘一带
    sixLayout(),
  ];
  for (const items of cases) {
    for (const mood of ['morning', 'lunch', 'dusk', 'night']) {
      const people = plan(g, items, mood);
      expect(minPairDist(people), JSON.stringify(items) + mood)
        .toBeGreaterThanOrEqual(0.45);
      for (const p of people) {
        expect(Number.isFinite(p.x) && Number.isFinite(p.z)).toBe(true);
        expect(Math.abs(p.x)).toBeLessThan(7);
        expect(Math.abs(p.z)).toBeLessThan(5);
      }
    }
  }
  // 默认摆法四档人样子不变：人数与当班差事照旧
  const items = ev(g, 'decor3dDefaultLayout(GAME.state.stores.list[0])');
  const lunch = plan(g, items, 'lunch');
  expect(lunch).toHaveLength(14);
  expect(lunch.filter(p => p.role === 'staff' && p.hold !== 'tray').map(p => p.duty))
    .toEqual(['counter', 'counter', 'kitchen', 'counter', 'counter']);
  expect(plan(g, items, 'night')).toHaveLength(15);
  expect(minPairDist(lunch)).toBeGreaterThanOrEqual(0.45);
});

test('缩略图与关闭释放：画失败也移走家具，一处释放抛错不拦其余', () => {
  // 缩略图某件画失败时，这件家具必须离开离屏场景，
  // 免得叠进下一张缩略图；释放走统一兜底，一处抛错其余照放。
  expect(DECOR_SRC).toMatch(/finally\s*\{[^}]*tScene\.remove\(piece\)/);
  expect(DECOR_SRC).toContain('function safeDispose(');
  expect(DECOR_SRC).toContain('safeDispose(function () { renderer.dispose(); })');
  expect(DECOR_SRC).toContain('safeDispose(function () { tr.dispose(); })');
  expect(DECOR_SRC).toContain('if (renderer.forceContextLoss) renderer.forceContextLoss();');
  expect(DECOR_SRC).toContain('Decor3DModels.clearTextureCache()');
});

test('原型键不冒充家具/风格/时段/材质：全线回退不抛错不造 NaN', () => {
  const g = newGame();
  for (const k of ['__proto__', 'constructor', 'toString', 'hasOwnProperty']) {
    put(g, '__k', k);
    expect(ev(g, 'decor3dMoodOf(__k).id'), k).toBe('lunch');
    expect(ev(g, 'decor3dValidate([{ uid: "a", id: __k, x: 0, z: 0, rot: 0 }]).ok'), k)
      .toBe(false);
    const m = json(g, 'decor3dMetrics([{ uid: "a", id: __k, x: 0, z: 0, rot: 0 }], GAME.state.stores.list[0], { wall: __k, floor: __k })');
    expect(m.cost, k).toBe(0);
    expect(Number.isFinite(m.trafficFactor), k).toBe(true);
    expect(plan(g, [{ uid: 'a', id: k, x: 0, z: 0, rot: 0 }], k)).toEqual([]);
    expect(apply(g, sixLayout(), { wall: k, floor: 'oakFloor' }).ok, k).toBe(false);
  }
  const M = loadModels();
  for (const k of ['__proto__', 'constructor', 'toString']) {
    expect(M.materialRecipe(k)).toBeNull();
    expect(M.roomStylePlan(k, k).wall.id).toBe('warmPlaster');
    const piece = M.build(THREE, { id: k, w: 2, d: 1 });
    let meshes = 0;
    piece.traverse(n => { if (n.isMesh) meshes += 1; });
    expect(meshes, k).toBeGreaterThan(0);
  }
  expect({}.polluted).toBeUndefined();
});

test('六件新家具与灯光模板咬合：套模板差额真扣、夜宵人气、封顶不变', () => {
  const g = newGame();
  const premium = { wall: 'woodSlat', floor: 'greyStone' };
  put(g, '__items', sixLayout()); put(g, '__style', premium);
  const saved = json(g, "decor3dSaveTemplate('新件夜宵店', __items, __style)");
  expect(saved.ok).toBe(true);
  // 模板 JSON 往返不串档：摆法与墙面地面都在
  const tplJson = ev(g, 'JSON.stringify(GAME.state.decorTemplates[0])');
  const g2 = newGame();
  ev(g2, `GAME.state.decorTemplates = [${tplJson}];`);
  const cash0 = cash(g2);
  const r = json(g2, 'decor3dApplyTemplate(GAME.state.stores.list[1], GAME.state.decorTemplates[0])');
  expect(r.ok).toBe(true);
  expect(r.charged).toBe(28400 + 16800 + 18800);
  expect(cash(g2)).toBe(cash0 - r.charged);
  expect(json(g2, 'GAME.state.stores.list[1].decor3d.style')).toEqual(premium);
  expect(json(g2, 'GAME.state.stores.list[1].decor3d.items')).toHaveLength(6);
  const tf = ev(g2, 'decor3dTrafficFactor(GAME.state.stores.list[1])');
  expect(tf).toBeGreaterThanOrEqual(0.92);
  expect(tf).toBeLessThanOrEqual(1.10);
  // 夜宵档：等位长椅有人坐、明档有人当班，人数封顶
  const night = plan(g2, sixLayout(), 'night');
  expect(night.length).toBeLessThanOrEqual(15);
  expect(night.some(p => p.role === 'staff' && p.duty === 'kitchen')).toBe(true);
  // 已关店套模板不扣钱
  ev(g2, 'GAME.state.stores.list[1].status = "已关店"');
  const cash1 = cash(g2);
  const rClosed = json(g2, 'decor3dApplyTemplate(GAME.state.stores.list[1], GAME.state.decorTemplates[0])');
  expect(rClosed.ok).toBe(false);
  expect(cash(g2)).toBe(cash1);
});

test('扣款重入不双扣：扣款消息里再应用同一家店被拦下', () => {
  const g = newGame();
  ev(g, `__origSpend = GAME.mut.money.spend;
    __inner = null;
    GAME.mut.money.spend = function (n, why) {
      __inner = decor3dApply(GAME.state.stores.list[0],
        [{ uid: 'x', id: 'greenWall', x: 0, z: 0, rot: 0 }]);
      return __origSpend(n, why);
    };`);
  const cash0 = cash(g);
  const r = apply(g, sixLayout(), null);
  expect(r.ok).toBe(true);
  expect(r.charged).toBe(28400);
  expect(cash(g)).toBe(cash0 - 28400);
  expect(json(g, '__inner').ok).toBe(false);
  expect(json(g, 'GAME.state.stores.list[0].decor3d.items')).toHaveLength(6);
});

test('开局零变化与旧档清洗：49 座动线 87、坏件剔除、清洗幂等', () => {
  const g = newGame();
  const items = ev(g, 'decor3dDefaultLayout(GAME.state.stores.list[0])');
  put(g, '__items', items);
  const m = json(g, 'decor3dMetrics(__items, GAME.state.stores.list[0])');
  expect(m.seats).toBe(49);
  expect(m.flow).toBe(87);
  expect(ev(g, 'decor3dTrafficFactor(GAME.state.stores.list[0])')).toBe(1);
  expect(json(g, 'GAME.state.stores.list[0].decor3d || null')).toBeNull();
  expect(ev(g, 'DECOR3D_DEFAULT_MOOD')).toBe('lunch');
  // 坏档：新件留、坏件剔、时段与杂字段不进存档
  put(g, '__bad', {
    items: [
      { uid: 'a', id: 'waitBench', x: 5, z: 4, rot: 90 },
      { uid: 'b', id: 'greenWall', x: 5, z: 4, rot: 0 },
      { uid: 'c', id: '__proto__', x: 0, z: 0, rot: 0 },
      { uid: 'd', id: 'kidsCorner', x: NaN, z: 0, rot: 0 },
    ],
    appliedCost: Infinity, mood: 'night', style: { wall: '__proto__', floor: 'greyStone' },
    junk: 1,
  });
  ev(g, 'GAME.state.stores.list[0].decor3d = __bad; decor3dEnsure(GAME.state.stores.list[0])');
  const d = json(g, 'GAME.state.stores.list[0].decor3d');
  expect(d.items.map(it => it.id)).toEqual(['waitBench']);
  expect(d.style).toEqual({ wall: 'warmPlaster', floor: 'greyStone' });
  expect('mood' in d).toBe(false);
  expect('junk' in d).toBe(false);
  expect(Number.isFinite(d.appliedCost)).toBe(true);
  const once = ev(g, 'JSON.stringify(GAME.state.stores.list[0].decor3d)');
  ev(g, 'decor3dEnsure(GAME.state.stores.list[0])');
  expect(ev(g, 'JSON.stringify(GAME.state.stores.list[0].decor3d)')).toBe(once);
});

test('材质缓存与缩略图取景：新件记号齐全、画布可清、坏尺寸有限', () => {
  const M = loadModels();
  const g = newGame();
  const catalog = json(g, 'DECOR3D_CATALOG');
  for (const c of catalog) {
    const piece = M.build(THREE, c);
    const size = new THREE.Vector3();
    new THREE.Box3().setFromObject(piece).getSize(size);
    put(g, '__size', { x: size.x, y: size.y, z: size.z });
    put(g, '__id', c.id);
    const frame = json(g, 'decor3dThumbFrame(__size, __id)');
    expect(Number.isFinite(frame.dist), c.id).toBe(true);
    expect(frame.dist, c.id).toBeGreaterThanOrEqual(1.9);
    expect(frame.dist, c.id).toBeLessThanOrEqual(7.5);
  }
  for (const bad of [{ x: NaN, y: Infinity, z: -5 }, null, { x: 1e9, y: 1e9, z: 1e9 }]) {
    put(g, '__size', bad);
    const frame = json(g, "decor3dThumbFrame(__size, '__proto__')");
    expect(Number.isFinite(frame.dist)).toBe(true);
    expect(frame.dist).toBeLessThanOrEqual(7.5);
  }
  const room = M.buildRoom(THREE, { cols: 14, rows: 10, wallStyle: 'greenPanel', floorStyle: 'checkerTile' });
  expect(room).toBeTruthy();
  expect(M.textureCacheInfo().canvases).toBeLessThanOrEqual(8);
  M.clearTextureCache();
  expect(M.textureCacheInfo().canvases).toBe(0);
});

test('文案只写店里的事：家具/时段/风格说明无实现词', () => {
  const g = newGame();
  const visible = json(g, 'DECOR3D_CATALOG').map(c => c.name + c.desc).join('')
    + json(g, 'DECOR3D_MOODS').map(m => m.name + m.desc).join('')
    + json(g, 'DECOR3D_WALL_STYLES').map(s => s.name + s.desc).join('')
    + json(g, 'DECOR3D_FLOOR_STYLES').map(s => s.name + s.desc).join('');
  for (const banned of ['引擎', '模型', '状态机', 'LLM', '口径', '工作台皮肤',
    '参数', '倍率', '渲染', '存档', '系数', '贴图', '缓存', '上下文']) {
    expect(visible).not.toContain(banned);
  }
});
