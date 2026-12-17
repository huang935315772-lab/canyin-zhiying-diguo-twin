/* v2.94 3D 装修深化深测（建模组+美术组）：家具卡缩略图取景测算、
 * 店里的人（当班店员/坐着的客人/排队/进门/端托盘）按摆法现算
 * 且确定性、封顶、不站家具格子；人物简模站高/坐高/部件齐全；
 * 材质光影参数在合理范围；玩法数字与 v2.90 一模一样（默认摆法
 * 座位/动线/来客系数不变，应用仍真扣差额），存档不带人物与缩略图。 */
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
  ];`);
  return g;
}
const plan = (g, items) => { put(g, '__items', items); return ev(g, 'decor3dPeoplePlan(__items)'); };
const defaultItems = g => ev(g, 'decor3dDefaultLayout(GAME.state.stores.list[0])');

test('美术参数：缩略图/人数/光影都在合理范围', () => {
  const g = newGame();
  const art = ev(g, 'DECOR3D_ART');
  expect(art.thumbW).toBeGreaterThanOrEqual(160);
  expect(art.thumbH).toBeGreaterThanOrEqual(120);
  expect(art.thumbW / art.thumbH).toBeGreaterThan(1.1);
  expect(art.peopleMax).toBeGreaterThanOrEqual(8);
  expect(art.peopleMax).toBeLessThanOrEqual(20);
  expect(art.staffMax + art.customerMax).toBeGreaterThanOrEqual(art.peopleMax);
  expect(art.exposure).toBeGreaterThan(0.8);
  expect(art.exposure).toBeLessThan(1.4);
  expect(art.envIntensity).toBeGreaterThan(0);
  expect(art.envIntensity).toBeLessThanOrEqual(1);
  expect(art.idleFps).toBeGreaterThanOrEqual(8);
  expect(art.idleFps).toBeLessThanOrEqual(30);
  expect(ev(g, 'typeof decor3dPeoplePlan')).toBe('function');
  expect(ev(g, 'typeof decor3dThumbFrame')).toBe('function');
});

test('缩略图取景：家具越大镜头越远，吊灯只取灯头，距离有界', () => {
  const g = newGame();
  const frame = (size, id) => { put(g, '__s', size); put(g, '__id', id); return ev(g, 'decor3dThumbFrame(__s, __id)'); };
  const stool = frame({ x: 0.45, y: 1.17, z: 0.45 }, 'stool');
  const booth = frame({ x: 2.9, y: 1.15, z: 1.9 }, 'booth6');
  const fridge = frame({ x: 1.95, y: 2.05, z: 0.9 }, 'fridge');
  expect(booth.dist).toBeGreaterThan(stool.dist);
  expect(fridge.dist).toBeGreaterThan(stool.dist);
  for (const f of [stool, booth, fridge]) {
    expect(f.dist).toBeGreaterThanOrEqual(1.9);
    expect(f.dist).toBeLessThanOrEqual(7.5);
    expect(Number.isFinite(f.targetY)).toBe(true);
  }
  // 吊灯总高 3.45 米，取景只看灯头一段，镜头中心抬到灯头附近
  const pendant = frame({ x: 0.85, y: 3.45, z: 0.85 }, 'pendant');
  expect(pendant.fitH).toBeLessThanOrEqual(1.6);
  expect(pendant.targetY).toBeGreaterThan(1.9);
  expect(pendant.dist).toBeLessThan(frame({ x: 0.85, y: 3.45, z: 0.85 }, 'plant').dist);
  // 坏尺寸不炸
  const bad = frame(null, 'stool');
  expect(Number.isFinite(bad.dist)).toBe(true);
  expect(bad.dist).toBeGreaterThan(0);
});

test('店里的人：默认摆法有人当班有人坐，确定性且封顶', () => {
  const g = newGame();
  const items = defaultItems(g);
  const people = plan(g, items);
  const again = plan(g, items);
  expect(people).toEqual(again);
  expect(people.length).toBeGreaterThanOrEqual(8);
  expect(people.length).toBeLessThanOrEqual(ev(g, 'DECOR3D_ART.peopleMax'));
  const staff = people.filter(p => p.role === 'staff');
  const customers = people.filter(p => p.role === 'customer');
  expect(staff.length).toBeGreaterThanOrEqual(3);
  expect(staff.length).toBeLessThanOrEqual(ev(g, 'DECOR3D_ART.staffMax') + 1);
  expect(customers.length).toBeGreaterThanOrEqual(4);
  expect(customers.length).toBeLessThanOrEqual(ev(g, 'DECOR3D_ART.customerMax'));
  expect(people.some(p => p.pose === 'sit')).toBe(true);
  expect(people.some(p => p.pose === 'stand')).toBe(true);
  expect(staff.some(p => p.duty === 'kitchen')).toBe(true);
  expect(staff.some(p => p.duty === 'counter')).toBe(true);
  for (const p of people) {
    expect(Number.isFinite(p.x) && Number.isFinite(p.z) && Number.isFinite(p.rotY)).toBe(true);
    expect(Math.abs(p.x)).toBeLessThanOrEqual(7);
    expect(Math.abs(p.z)).toBeLessThanOrEqual(5);
    expect(Number.isInteger(p.variant)).toBe(true);
  }
  // 算人不动摆法本身
  const before = JSON.stringify(items);
  plan(g, items);
  expect(JSON.stringify(items)).toBe(before);
});

test('店里的人：站着的不站家具格子，空店没人，坏摆法不炸', () => {
  const g = newGame();
  const items = defaultItems(g);
  const catalog = ev(g, 'DECOR3D_CATALOG');
  const byId = {};
  catalog.forEach(c => { byId[c.id] = c; });
  const occ = new Set();
  items.forEach(it => {
    const c = byId[it.id];
    const swap = it.rot === 90 || it.rot === 270;
    const w = swap ? c.d : c.w, d = swap ? c.w : c.d;
    for (let x = it.x; x < it.x + w; x++) for (let z = it.z; z < it.z + d; z++) occ.add(x + ',' + z);
  });
  for (const p of plan(g, items)) {
    if (p.pose !== 'stand' || p.duty === 'counter') continue;
    const cx = Math.floor(p.x + 7), cz = Math.floor(p.z + 5);
    expect(occ.has(cx + ',' + cz), `站着的人站在家具上 ${p.role} ${cx},${cz}`).toBe(false);
  }
  expect(plan(g, [])).toEqual([]);
  expect(plan(g, null)).toEqual([]);
  expect(plan(g, [{ uid: 'x', id: 'nope', x: 0, z: 0, rot: 0 }])).toEqual([]);
  expect(plan(g, [{ uid: 'x', id: 'booth4', x: 99, z: 99, rot: 0 }])).toEqual([]);
  // 只有一张桌子：至多坐两位客人加门口一位，没店员
  const small = plan(g, [{ uid: 'a', id: 'table2', x: 6, z: 4, rot: 0 }]);
  expect(small.filter(p => p.role === 'staff')).toEqual([]);
  expect(small.length).toBeLessThanOrEqual(3);
  // 旋转过的卡座，坐着的人跟着转
  const rot = plan(g, [{ uid: 'a', id: 'booth6', x: 5, z: 4, rot: 90 }]);
  for (const p of rot) expect(Number.isFinite(p.rotY)).toBe(true);
});

test('人物简模：站高自然、坐姿更低、部件齐全、店员顾客样子不同', () => {
  const sandbox = { console, window: {} };
  createContext(sandbox);
  runInContext(MODELS_SRC, sandbox, { filename: 'decor3d-models.js' });
  const M = sandbox.Decor3DModels;
  expect(M).toBeTruthy();
  expect(typeof M.buildPerson).toBe('function');
  expect(typeof M.build).toBe('function');
  expect(typeof M.buildRoom).toBe('function');

  const bbox = obj => {
    const box = new THREE.Box3().setFromObject(obj);
    const size = new THREE.Vector3();
    box.getSize(size);
    return { box, size };
  };
  const staff = M.buildPerson(THREE, { role: 'staff', duty: 'counter', pose: 'stand', variant: 3 });
  const chef = M.buildPerson(THREE, { role: 'staff', duty: 'kitchen', pose: 'stand', variant: 5 });
  const guest = M.buildPerson(THREE, { role: 'customer', pose: 'stand', variant: 7, hold: 'phone' });
  const seated = M.buildPerson(THREE, { role: 'customer', pose: 'sit', variant: 9 });
  const tray = M.buildPerson(THREE, { role: 'staff', duty: 'floor', pose: 'stand', variant: 1, hold: 'tray' });

  for (const person of [staff, chef, guest, seated, tray]) {
    expect(person.isObject3D).toBe(true);
    expect(person.userData.isPerson).toBe(true);
    const parts = person.userData.parts;
    for (const k of ['head', 'torso', 'armL', 'armR', 'foreL', 'foreR']) {
      expect(parts[k], '缺部件 ' + k).toBeTruthy();
    }
    let meshes = 0;
    person.traverse(n => { if (n.isMesh) meshes += 1; });
    expect(meshes).toBeGreaterThanOrEqual(25);
    expect(meshes).toBeLessThanOrEqual(90);
  }
  const staffBox = bbox(staff);
  expect(staffBox.size.y).toBeGreaterThan(1.55);
  expect(staffBox.size.y).toBeLessThan(1.9);
  expect(staffBox.box.min.y).toBeGreaterThanOrEqual(-0.02);
  expect(bbox(chef).size.y).toBeGreaterThan(bbox(guest).size.y);   // 厨师帽更高
  expect(bbox(seated).size.y).toBeLessThan(1.55);
  expect(bbox(seated).size.y).toBeGreaterThan(1.15);
  // 同 variant 样子确定（网格数一致）
  const count = o => { let n = 0; o.traverse(x => { if (x.isMesh) n += 1; }); return n; };
  expect(count(M.buildPerson(THREE, { role: 'customer', pose: 'stand', variant: 7 })))
    .toBe(count(M.buildPerson(THREE, { role: 'customer', pose: 'stand', variant: 7 })));
  // 每件家具仍能建出来且非空
  const g = newGame();
  for (const c of ev(g, 'DECOR3D_CATALOG')) {
    const piece = M.build(THREE, c);
    expect(count(piece), c.id).toBeGreaterThan(3);
    const { size } = bbox(piece);
    expect(size.x, c.id + ' 宽').toBeGreaterThan(0.1);
    expect(size.y, c.id + ' 高').toBeGreaterThan(0.1);
  }
  // 房间仍能建（地面/玻璃/吊灯都在）
  expect(count(M.buildRoom(THREE, { cols: 14, rows: 10 }))).toBeGreaterThan(80);
});

test('玩法不变：默认摆法数字照旧，应用仍真扣差额，存档不带人物', () => {
  const g = newGame();
  ev(g, 'GAME.mut.money.earn(10000000, "v294注资")');
  const items = defaultItems(g);
  put(g, '__items', items);
  const m = ev(g, 'decor3dMetrics(__items, GAME.state.stores.list[0])');
  expect(m.seats).toBe(49);
  expect(m.flow).toBe(87);
  expect(m.trafficFactor).toBeGreaterThanOrEqual(0.99);
  expect(m.trafficFactor).toBeLessThanOrEqual(1.01);
  expect(ev(g, 'decor3dTrafficFactor(GAME.state.stores.list[0])')).toBe(1);

  const cash0 = ev(g, 'GAME.sel.cash()');
  const r = ev(g, 'decor3dApply(GAME.state.stores.list[0], __items)');
  expect(r.ok).toBe(true);
  expect(r.charged).toBe(m.cost);
  expect(ev(g, 'GAME.sel.cash()')).toBe(cash0 - m.cost);
  // 存档里只有摆法那几样，没有人物/缩略图混进去
  const saved = JSON.parse(ev(g, 'JSON.stringify(GAME.state.stores.list[0].decor3d)'));
  expect(Object.keys(saved).sort()).toEqual(['appliedCost', 'appliedDay', 'items', 'metrics']);
  for (const it of saved.items) {
    expect(Object.keys(it).sort()).toEqual(['id', 'rot', 'uid', 'x', 'z']);
  }
  // 旧档清洗照常（没有 decor3d 字段的店不动）
  ev(g, 'GAME.state.stores.list.push({ id: 2, name: "行无疆·深圳1店", area: 140, status: "营业中" })');
  ev(g, 'decor3dEnsure(GAME.state.stores.list[1])');
  expect(ev(g, 'GAME.state.stores.list[1].decor3d')).toBeUndefined();
  expect(ev(g, 'decor3dTrafficFactor(GAME.state.stores.list[1])')).toBe(1);
});

test('界面接线：缩略图/人物/光影/离开释放都在，文案不带实现术语', () => {
  // 缩略图：离屏画、缓存、卡片换图
  expect(DECOR_SRC).toContain('d3-thumb');
  expect(DECOR_SRC).toContain('makeThumbs');
  expect(DECOR_SRC).toContain('toDataURL');
  expect(DECOR_SRC).toContain('_d3ThumbCache');
  // 人物：建模入口 + 动作节拍 + 离开停掉
  expect(MODELS_SRC).toContain('buildPerson');
  expect(DECOR_SRC).toContain('buildPeople');
  expect(DECOR_SRC).toContain('idleTick');
  expect(DECOR_SRC).toContain('clearTimeout(idleTimer)');
  expect(DECOR_SRC).toContain('clearGroup(peopleGroup)');
  // 光影：色调映射、环境反射、暖光、吊灯光
  expect(DECOR_SRC).toContain('ACESFilmicToneMapping');
  expect(DECOR_SRC).toContain('PMREMGenerator');
  expect(DECOR_SRC).toContain('PointLight');
  expect(DECOR_SRC).toContain('refreshPendantLights');
  expect(MODELS_SRC).toContain('MeshPhysicalMaterial');
  expect(MODELS_SRC).toContain('clearcoat');
  // 界面文案禁令
  for (const src of [DECOR_SRC, MODELS_SRC]) {
    for (const banned of ['引擎', '状态机', '模型口径', '工作台皮肤', 'LLM']) {
      expect(src.includes(banned), '出现禁词 ' + banned).toBe(false);
    }
  }
});
