/* v3.00 3D 装修家具库扩充深测（建模组+美术组）：新增包间隔断、
 * 儿童游乐角、自助调料台、等位长椅、明档玻璃柜、绿植墙六件，
 * 归进原有五类；真模型非色块，造价/座位/舒适照旧口径进整店
 * 造价与来客系数同一出口封顶 0.92–1.10；默认摆法 49 座/动线
 * 87/来客约 1.00 不变，开局零变化，旧档可读、坏数据清洗；
 * 摆放校验、旋转、模板、应用差额真扣、超预算/现金不足整笔
 * 拒绝零副作用全部兼容。 */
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
  boothScreen: { cat: 'green', name: '包间隔断', price: 2200, seats: 0, w: 2, d: 1, comfort: 0.09 },
  kidsCorner: { cat: 'green', name: '儿童游乐角', price: 4200, seats: 0, w: 2, d: 2, comfort: 0.14 },
  sauceBar: { cat: 'counter', name: '自助调料台', price: 3800, seats: 0, w: 2, d: 1, comfort: 0.04 },
  waitBench: { cat: 'green', name: '等位长椅', price: 2800, seats: 3, w: 3, d: 1, comfort: 0.09 },
  mingdang: { cat: 'counter', name: '明档玻璃柜', price: 9800, seats: 0, w: 3, d: 1, comfort: 0.07 },
  greenWall: { cat: 'light', name: '绿植墙', price: 5600, seats: 0, w: 3, d: 1, comfort: 0.13 },
};
const NEW_IDS = Object.keys(NEW);
/* 六件新家具同摆一套（互不重叠、都在店堂里） */
const sixLayout = () => [
  { uid: 'n1', id: 'boothScreen', x: 0, z: 0, rot: 0 },
  { uid: 'n2', id: 'kidsCorner', x: 3, z: 0, rot: 0 },
  { uid: 'n3', id: 'sauceBar', x: 6, z: 0, rot: 0 },
  { uid: 'n4', id: 'waitBench', x: 9, z: 0, rot: 0 },
  { uid: 'n5', id: 'mingdang', x: 0, z: 3, rot: 0 },
  { uid: 'n6', id: 'greenWall', x: 4, z: 3, rot: 0 },
];

test('六件新家具入册：造价座位占地舒适齐全、id 不重名（v3.03 后共六类 34 件）', () => {
  const g = newGame();
  const list = catalog(g);
  const cats = json(g, 'DECOR3D_CATS');
  expect(cats.map(c => c.id)).toEqual(['seats', 'kitchen', 'counter', 'green', 'light', 'storefront']);
  expect(list).toHaveLength(34);
  expect(new Set(list.map(c => c.id)).size).toBe(34);
  expect(new Set(list.map(c => c.name)).size).toBe(34);
  const map = byId(g);
  for (const id of NEW_IDS) {
    const c = map[id];
    expect(c, id).toBeTruthy();
    for (const k of ['cat', 'name', 'price', 'seats', 'w', 'd', 'comfort']) {
      expect(c[k], `${id}.${k}`).toBe(NEW[id][k]);
    }
    expect(cats.some(x => x.id === c.cat), id).toBe(true);
    expect(c.desc.length).toBeGreaterThan(6);
    expect(c.price).toBeGreaterThan(0);
    expect(c.w).toBeGreaterThanOrEqual(1);
    expect(c.d).toBeGreaterThanOrEqual(1);
  }
  // 每类都有货可摆，新件让收银吧台/软装绿植/灯光墙面都更厚
  for (const cat of cats) {
    expect(list.filter(c => c.cat === cat.id).length, cat.id).toBeGreaterThanOrEqual(4);
  }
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
  expect(m.trafficFactor).toBeGreaterThanOrEqual(0.99);
  expect(m.trafficFactor).toBeLessThanOrEqual(1.01);
  expect(ev(g, 'decor3dTrafficFactor(GAME.state.stores.list[0])')).toBe(1);
  expect(json(g, 'GAME.state.stores.list[0].decor3d || null')).toBeNull();
  // 店里当班的人与从前一致（明档排在最后，默认摆法轮不到）
  put(g, '__items', items);
  const staff = json(g, 'decor3dPeoplePlan(__items)').filter(p => p.role === 'staff' && p.hold !== 'tray');
  expect(staff.map(p => p.duty)).toEqual(['counter', 'counter', 'kitchen', 'counter', 'counter']);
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
    // 缩略图取景：通用测算给出有限距离，镜头不贴脸也不太远
    put(g, '__size', { x: size.x, y: size.y, z: size.z });
    put(g, '__id', id);
    const frame = json(g, 'decor3dThumbFrame(__size, __id)');
    expect(Number.isFinite(frame.dist), id).toBe(true);
    expect(frame.dist).toBeGreaterThanOrEqual(1.9);
    expect(frame.dist).toBeLessThanOrEqual(7.5);
    expect(frame.targetY).toBeGreaterThan(0);
  }
  // 明档有玻璃与暖光记号，绿植墙/调料台有灯光记号，时段氛围照常调得动
  const kindsOf = id => {
    const kinds = new Set();
    let glass = 0;
    M.build(THREE, map[id]).traverse(n => {
      if (!n.material) return;
      (Array.isArray(n.material) ? n.material : [n.material]).forEach(m => {
        if (m.userData && m.userData.d3Glow) kinds.add(m.userData.d3Glow);
        if (m.userData && typeof m.userData.d3GlassBase === 'number') glass += 1;
      });
    });
    return { kinds, glass };
  };
  expect(kindsOf('mingdang').glass).toBeGreaterThan(0);
  expect(kindsOf('mingdang').kinds.has('bulb')).toBe(true);
  expect(kindsOf('boothScreen').glass).toBeGreaterThan(0);
  expect(kindsOf('greenWall').kinds.has('bulb')).toBe(true);
  expect(kindsOf('sauceBar').kinds.has('bulb')).toBe(true);
});

test('摆放兼容：逐件可摆可转，重叠/越界/坏朝向照常拦下', () => {
  const g = newGame();
  for (const id of NEW_IDS) {
    for (const rot of [0, 90, 180, 270]) {
      expect(validate(g, [{ uid: 'a', id, x: 5, z: 4, rot }]).ok, `${id} rot${rot}`).toBe(true);
    }
    // 转 90° 后宽深互换：贴右墙摆不下要拦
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
  // 界面通用路子：家具卡按类过滤、缩略图按家具库补齐、预览绿/红、撤销重做
  expect(DECOR_SRC).toContain('DECOR3D_CATALOG.filter');
  expect(DECOR_SRC).toContain('DECOR3D_CATALOG.filter(function (c) { return !_d3ThumbCache[c.id]; })');
  expect(DECOR_SRC).toContain('S.ghostOk ? 0x35e0a1 : 0xff5a4e');
  expect(DECOR_SRC).toContain('function pushUndo()');
  expect(DECOR_SRC).toContain('function rotateSelected()');
  expect(DECOR_SRC).toContain('function removeSelected()');
});

test('数值同一出口：座位/舒适进测算，来客系数封顶 0.92–1.10 不另开通道', () => {
  const g = newGame();
  const empty = metrics(g, []);
  const six = metrics(g, sixLayout());
  expect(six.furnitureCost).toBe(28400);
  expect(six.cost).toBe(28400);
  expect(six.seats).toBe(3);                       // 只有等位长椅带座
  expect(six.comfort).toBeGreaterThan(empty.comfort);
  expect(six.dailyCap).toBeGreaterThan(0);
  expect(six.trafficFactor).toBeGreaterThanOrEqual(0.92);
  expect(six.trafficFactor).toBeLessThanOrEqual(1.10);
  // 逐件单独摆：造价=单价、座位照册、舒适不低于空店
  for (const id of NEW_IDS) {
    const m = metrics(g, [{ uid: 'a', id, x: 5, z: 4, rot: 0 }]);
    expect(m.furnitureCost, id).toBe(NEW[id].price);
    expect(m.seats, id).toBe(NEW[id].seats);
    expect(m.comfort, id).toBeGreaterThanOrEqual(empty.comfort);
  }
  // 极端铺满绿植墙/明档：舒适再高来客也封顶，堵满也不跌破下限
  const packed = [];
  for (let z = 0; z < 10; z++) {
    for (let x = 0; x + 3 <= 14; x += 3) {
      packed.push({ uid: `p${z}_${x}`, id: z % 2 ? 'greenWall' : 'mingdang', x, z, rot: 0 });
    }
  }
  const pm = metrics(g, packed);
  expect(pm.trafficFactor).toBeLessThanOrEqual(1.10);
  expect(pm.trafficFactor).toBeGreaterThanOrEqual(0.92);
  expect(pm.comfort).toBeLessThanOrEqual(5);
  // 重叠的坏件不双计造价/座位/舒适
  const dup = metrics(g, [
    { uid: 'a', id: 'waitBench', x: 5, z: 4, rot: 0 },
    { uid: 'b', id: 'waitBench', x: 5, z: 4, rot: 0 },
    { uid: 'c', id: 'greenWall', x: 5, z: 4, rot: 0 },
  ]);
  expect(dup.furnitureCost).toBe(NEW.waitBench.price);
  expect(dup.seats).toBe(3);
});

test('应用差额真扣：六件一起应用、再添一件只补差额、改便宜不退款', () => {
  const g = newGame();
  ev(g, 'GAME.mut.money.earn(10000000, "v300注资")');
  const cash0 = cash(g);
  const r1 = apply(g, sixLayout());
  expect(r1.ok).toBe(true);
  expect(r1.charged).toBe(28400);
  expect(cash(g)).toBe(cash0 - 28400);
  expect(ev(g, 'decor3dTrafficFactor(GAME.state.stores.list[0])'))
    .toBeGreaterThanOrEqual(0.92);
  expect(ev(g, 'decor3dTrafficFactor(GAME.state.stores.list[0])'))
    .toBeLessThanOrEqual(1.10);
  const saved = json(g, 'GAME.state.stores.list[0].decor3d');
  expect(saved.items.map(it => it.id).sort()).toEqual([...NEW_IDS].sort());
  expect(saved.appliedCost).toBe(28400);
  expect(saved.metrics.seats).toBe(3);
  // 再添一张双人桌：只补这张桌的钱
  const more = sixLayout().concat([{ uid: 'n7', id: 'table2', x: 11, z: 3, rot: 0 }]);
  const r2 = apply(g, more);
  expect(r2.ok).toBe(true);
  expect(r2.charged).toBe(1200);
  expect(cash(g)).toBe(cash0 - 28400 - 1200);
  // 撤掉新件改便宜：不退款，重复应用不重复扣
  const r3 = apply(g, sixLayout());
  expect(r3.ok).toBe(true);
  expect(r3.charged).toBe(0);
  expect(cash(g)).toBe(cash0 - 28400 - 1200);
  const r4 = apply(g, sixLayout());
  expect(r4.charged).toBe(0);
  expect(cash(g)).toBe(cash0 - 28400 - 1200);
});

test('超预算/现金不足整笔拒绝零副作用，补足后照常应用', () => {
  const g = newGame();
  ev(g, 'GAME.mut.money.earn(10000000, "v300注资")');
  expect(apply(g, sixLayout()).ok).toBe(true);
  const storeBefore = ev(g, 'JSON.stringify(GAME.state.stores.list[0])');
  const cashBefore = cash(g);
  // 明档铺满顶过预算限额
  const pricey = [];
  for (let z = 0; z < 10; z++) {
    for (let x = 0; x + 3 <= 14; x += 3) {
      pricey.push({ uid: `m${z}_${x}`, id: 'mingdang', x, z, rot: 0 });
    }
  }
  const pm = metrics(g, pricey);
  expect(pm.cost).toBeGreaterThan(pm.budgetLimit);
  const rOver = apply(g, pricey);
  expect(rOver.ok).toBe(false);
  expect(rOver.reason).toContain('预算');
  expect(cash(g)).toBe(cashBefore);
  expect(ev(g, 'JSON.stringify(GAME.state.stores.list[0])')).toBe(storeBefore);
  // 现金差一元补不上新件差额
  const g2 = newGame();
  ev(g2, 'GAME.state.money.cash = 28399');
  const rCash = apply(g2, sixLayout());
  expect(rCash.ok).toBe(false);
  expect(rCash.reason).toContain('现金');
  expect(cash(g2)).toBe(28399);
  expect(json(g2, 'GAME.state.stores.list[0].decor3d || null')).toBeNull();
  ev(g2, 'GAME.state.money.cash = 28400');
  const rOk = apply(g2, sixLayout());
  expect(rOk.ok).toBe(true);
  expect(rOk.charged).toBe(28400);
  expect(cash(g2)).toBe(0);
});

test('模板兼容：含新件的摆法存模板、套到另一家店差额真扣', () => {
  const g = newGame();
  ev(g, 'GAME.mut.money.earn(10000000, "v300注资")');
  put(g, '__items', sixLayout());
  const saved = json(g, "decor3dSaveTemplate('新件一套', __items)");
  expect(saved.ok).toBe(true);
  const tpls = json(g, 'GAME.state.decorTemplates');
  expect(tpls).toHaveLength(1);
  expect(tpls[0].items.map(it => it.id).sort()).toEqual([...NEW_IDS].sort());
  const cash0 = cash(g);
  put(g, '__tpl', tpls[0]);
  const r = json(g, 'decor3dApplyTemplate(GAME.state.stores.list[1], __tpl)');
  expect(r.ok).toBe(true);
  expect(r.charged).toBe(28400);
  expect(cash(g)).toBe(cash0 - 28400);
  expect(json(g, 'GAME.state.stores.list[1].decor3d.items')).toHaveLength(6);
});

test('旧档可读、坏数据清洗：新件照常留，坏件逐件剔除不造钱', () => {
  const g = newGame();
  // 没装修字段的旧店：清洗不写字段，来客恒 1
  ev(g, 'decor3dEnsure(GAME.state.stores.list[0])');
  expect(json(g, 'GAME.state.stores.list[0].decor3d || null')).toBeNull();
  expect(ev(g, 'decor3dTrafficFactor(GAME.state.stores.list[0])')).toBe(1);
  // 摆了新件又混进坏件的档：认得出的留、坏的剔、杂字段清
  put(g, '__bad', {
    items: [
      { uid: 'a', id: 'waitBench', x: 5, z: 4, rot: 0 },
      { uid: 'b', id: 'greenWall', x: 12, z: 0, rot: 0 },       // 越界
      { uid: 'c', id: 'waitBench', x: 5, z: 4, rot: 0 },       // 重叠
      { uid: 'd', id: 'noSuchThing', x: 0, z: 0, rot: 0 },     // 不认识
      { uid: 'e', id: 'sauceBar', x: 0, z: 8, rot: 45 },       // 朝向洗回 0
      { uid: 'f', id: 'kidsCorner', x: 10, z: 7, rot: 90 },
      'junk', null,
    ],
    appliedCost: 999999999,
    mood: 'night',
    junk: 1,
  });
  ev(g, 'GAME.state.stores.list[0].decor3d = __bad; decor3dEnsure(GAME.state.stores.list[0])');
  const d = json(g, 'GAME.state.stores.list[0].decor3d');
  expect(d.items.map(it => it.id)).toEqual(['waitBench', 'sauceBar', 'kidsCorner']);
  expect(d.items[1].rot).toBe(0);
  expect('junk' in d).toBe(false);
  expect('mood' in d).toBe(false);
  expect(d.metrics.seats).toBe(3);
  expect(d.appliedCost).toBeLessThanOrEqual(Math.max(d.metrics.cost, d.metrics.budgetLimit));
  const tf = ev(g, 'decor3dTrafficFactor(GAME.state.stores.list[0])');
  expect(tf).toBeGreaterThanOrEqual(0.92);
  expect(tf).toBeLessThanOrEqual(1.10);
  // 清洗幂等：再洗一遍一模一样
  const once = ev(g, 'JSON.stringify(GAME.state.stores.list[0].decor3d)');
  ev(g, 'decor3dEnsure(GAME.state.stores.list[0])');
  expect(ev(g, 'JSON.stringify(GAME.state.stores.list[0].decor3d)')).toBe(once);
});

test('店里的人跟得上新件：等位长椅有人坐、明档有人当班', () => {
  const g = newGame();
  put(g, '__items', [{ uid: 'a', id: 'waitBench', x: 5, z: 8, rot: 0 }]);
  const benchPlan = json(g, 'decor3dPeoplePlan(__items)');
  const seated = benchPlan.filter(p => p.role === 'customer' && p.pose === 'sit');
  expect(seated.length).toBeGreaterThanOrEqual(1);
  for (const p of seated) {
    expect(Math.abs(p.x - (5 + 1.5 - 7))).toBeLessThanOrEqual(1.5);
    expect(Math.abs(p.z - (8 + 0.5 - 5))).toBeLessThanOrEqual(0.5);
  }
  put(g, '__items', [{ uid: 'a', id: 'mingdang', x: 5, z: 2, rot: 0 }]);
  const mingPlan = json(g, 'decor3dPeoplePlan(__items)');
  const chef = mingPlan.filter(p => p.role === 'staff' && p.duty === 'kitchen');
  expect(chef).toHaveLength(1);
  expect(chef[0].z).toBeLessThan(2 + 0.5 - 5);   // 站在玻璃柜后
  // 六件同摆人数封顶不超
  put(g, '__items', sixLayout());
  expect(json(g, 'decor3dPeoplePlan(__items)').length).toBeLessThanOrEqual(15);
});

test('文案只写店里的事：新件名字与说明无实现词', () => {
  const g = newGame();
  const map = byId(g);
  const visible = NEW_IDS.map(id => map[id].name + map[id].desc).join('');
  for (const banned of ['引擎', '模型', '状态机', 'LLM', '口径', '工作台皮肤',
    '参数', '倍率', '材质', '渲染', '存档', '系数', '网格', '贴图']) {
    expect(visible).not.toContain(banned);
  }
});
