/* v2.90 3D 门店装修深测（测试组）：家具设备目录五分类齐全、
 * 价格/座位/占地为正；默认布局在 14×10 网格内合法不重叠、
 * 座位 40–56、来客影响约等于没改（0.99–1.01）；空布局与
 * 堵满布局动线通畅度拉开、日客流上限随座位涨；越界/重叠/
 * 未知家具一律拦下并说清原因；应用装修真走现金出口，只收
 * 与已应用布局的差额（charged = max(0, 新造价 − 已应用造价)），
 * 重复应用不重复扣、改便宜了不退款，超预算限额/现金不足整笔
 * 拒绝零副作用；没应用过装修的店来客影响恒为 1，应用后
 * 封顶在 0.92–1.10，且各店互不串档。
 * 加载方式同 v288：harness 建局后 vm 加载 storeops.js，
 * 再加载被测的 storeops/decor3d.js。 */
import { test, expect } from 'vitest';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createGame, ev, put } from './harness.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const SO_SRC = fs.readFileSync(path.join(SB, 'storeops', 'storeops.js'), 'utf8');
const DECOR_SRC = fs.readFileSync(path.join(SB, 'storeops', 'decor3d.js'), 'utf8');

const CATS = ['seats', 'kitchen', 'counter', 'green', 'light', 'storefront'];
const IDS = [
  'booth4', 'table2', 'boothRound', 'stool', 'booth6', 'table4',
  'stove', 'fridge', 'prep', 'sink', 'oven',
  'cashier', 'bar', 'display', 'pickup', 'shelf',
  'plant', 'planter', 'sofa',
  'pendant', 'brandwall', 'neon',
];

function newGame() {
  const g = createGame();
  runInContext(SO_SRC, g, { filename: 'storeops.js' });
  runInContext(DECOR_SRC, g, { filename: 'decor3d.js' });
  return g;
}
/* 两家详细店（同 v288 写法）：装修按店各自存档，互不串档 */
function seedStores(g) {
  ev(g, `GAME.state.stores.list = [
    { id: 1, name: '行无疆·广州1店', city: '广州', mgr: '马俊杰', area: 180, seats: 48,
      health: 88, rating: 4.5, status: '营业中', cert: '齐全', revenue: 5800 },
    { id: 2, name: '行无疆·深圳1店', city: '深圳', mgr: '朱晓燕', area: 140, seats: 40,
      health: 84, rating: 4.4, status: '营业中', cert: '齐全', revenue: 4200 },
  ];`);
}
function richGame() {
  const g = newGame();
  seedStores(g);
  ev(g, 'GAME.mut.money.earn(10000000, "3D装修深测注资")');
  return g;
}
/* 目录归一：数组或以 id 为键的对象都认，逐项字段照契约验 */
function catalog(g) {
  const raw = ev(g, 'DECOR3D_CATALOG');
  const list = Array.isArray(raw) ? raw : Object.values(raw || {});
  return list;
}
function byId(g) {
  const m = {};
  for (const c of catalog(g)) m[c.id] = c;
  return m;
}
/* 占地：rot 转 90°/270°（或四分之一圈记法 1/3）时宽深互换 */
function footprint(cat, rot) {
  const swapped = rot === 90 || rot === 270 || rot === 1 || rot === 3;
  return swapped ? { w: cat.d, d: cat.w } : { w: cat.w, d: cat.d };
}
function cellsOf(g, item) {
  const cat = byId(g)[item.id];
  const { w, d } = footprint(cat, item.rot || 0);
  const cells = [];
  for (let x = item.x; x < item.x + w; x++) {
    for (let z = item.z; z < item.z + d; z++) cells.push(x + ',' + z);
  }
  return cells;
}
/* 在沙箱里调契约函数：items 经 put 传入，store 取花名册里的真对象 */
function callItems(g, expr, items) {
  put(g, '__items', items);
  return ev(g, expr);
}
const defaultLayout = (g, i = 0) =>
  ev(g, `decor3dDefaultLayout(GAME.state.stores.list[${i}])`);
const metrics = (g, items, i = 0) =>
  callItems(g, `decor3dMetrics(__items, GAME.state.stores.list[${i}])`, items);
const validate = (g, items) => callItems(g, 'decor3dValidate(__items)', items);
const apply = (g, items, i = 0) =>
  callItems(g, `decor3dApply(GAME.state.stores.list[${i}], __items)`, items);
const traffic = (g, i = 0) =>
  ev(g, `decor3dTrafficFactor(GAME.state.stores.list[${i}])`);
const cash = g => ev(g, 'GAME.sel.cash()');
const storeJSON = (g, i = 0) =>
  ev(g, `JSON.stringify(GAME.state.stores.list[${i}])`);
const journalLen = g => ev(g, '(GAME.state.money.journal || []).length');

/* 首适摆放：按给定 id 顺序逐个找第一个不重叠的格子（rot=0），
 * 摆不下就抛错——测试自己构造的布局必须先自洽 */
function firstFitLayout(g, ids) {
  const cols = ev(g, 'DECOR3D_COLS');
  const rows = ev(g, 'DECOR3D_ROWS');
  const map = byId(g);
  const used = new Set();
  const items = [];
  ids.forEach((id, n) => {
    const cat = map[id];
    let placed = null;
    for (let z = 0; z + cat.d <= rows && !placed; z++) {
      for (let x = 0; x + cat.w <= cols && !placed; x++) {
        const cells = [];
        for (let cx = x; cx < x + cat.w; cx++) {
          for (let cz = z; cz < z + cat.d; cz++) cells.push(cx + ',' + cz);
        }
        if (cells.every(c => !used.has(c))) placed = { x, z, cells };
      }
    }
    if (!placed) throw new Error('firstFitLayout 摆不下 ' + id);
    placed.cells.forEach(c => used.add(c));
    items.push({ uid: 't' + n, id, x: placed.x, z: placed.z, rot: 0 });
  });
  return items;
}
/* 堵满布局：拿占地最小的座位家具把整块地面铺满，动线应最差
 * （不用吊灯绿植铺——那些不挡道，铺满了动线也未必差） */
function packedLayout(g) {
  const cols = ev(g, 'DECOR3D_COLS');
  const rows = ev(g, 'DECOR3D_ROWS');
  const smallest = catalog(g).filter(c => c.cat === 'seats').slice()
    .sort((a, b) => (a.w * a.d) - (b.w * b.d) || a.price - b.price)[0];
  const items = [];
  let n = 0;
  for (let z = 0; z + smallest.d <= rows; z += smallest.d) {
    for (let x = 0; x + smallest.w <= cols; x += smallest.w) {
      items.push({ uid: 'p' + (n++), id: smallest.id, x, z, rot: 0 });
    }
  }
  return items;
}
/* 最贵铺法：按每格造价从高到低贪心铺满（只用 rot=0，
 * 不猜 rot 是角度还是四分之一圈记法），用来把造价顶过
 * 预算限额——限额若连最贵铺法都顶不过，「超限额拒绝」
 * 就是一条永远走不到的死路，测试应当报出来 */
function priciestLayout(g) {
  const cols = ev(g, 'DECOR3D_COLS');
  const rows = ev(g, 'DECOR3D_ROWS');
  const used = new Set();
  const items = [];
  const sorted = catalog(g).slice()
    .sort((a, b) => (b.price / (b.w * b.d)) - (a.price / (a.w * a.d)));
  let n = 0;
  for (const cat of sorted) {
    const { w, d } = cat;
    for (let z = 0; z + d <= rows; z++) {
      for (let x = 0; x + w <= cols; x++) {
        const cells = [];
        for (let cx = x; cx < x + w; cx++) {
          for (let cz = z; cz < z + d; cz++) cells.push(cx + ',' + cz);
        }
        if (cells.every(c => !used.has(c))) {
          cells.forEach(c => used.add(c));
          items.push({ uid: 'x' + (n++), id: cat.id, x, z, rot: 0 });
        }
      }
    }
  }
  return items;
}

test('目录完整性：六分类都有、原 22 件齐全，价格/座位/占地为正，网格 14×10', () => {
  const g = newGame();
  seedStores(g);
  expect(ev(g, 'DECOR3D_COLS')).toBe(14);
  expect(ev(g, 'DECOR3D_ROWS')).toBe(10);
  for (const fn of ['decor3dDefaultLayout', 'decor3dMetrics', 'decor3dValidate',
    'decor3dApply', 'decor3dTrafficFactor', 'decor3dEnsure']) {
    expect(ev(g, `typeof ${fn}`), fn).toBe('function');
  }
  const list = catalog(g);
  const map = byId(g);
  for (const id of IDS) expect(map[id], '目录缺 ' + id).toBeTruthy();
  // id 不重复
  expect(new Set(list.map(c => c.id)).size).toBe(list.length);
  for (const cat of CATS) {
    expect(list.some(c => c.cat === cat), '分类 ' + cat + ' 为空').toBe(true);
  }
  for (const c of list) {
    expect(CATS, c.id + ' 分类').toContain(c.cat);
    expect(typeof c.name, c.id + ' 名称').toBe('string');
    expect(c.name.length, c.id + ' 名称').toBeGreaterThan(0);
    expect(c.price, c.id + ' 价格').toBeGreaterThan(0);
    expect(Number.isFinite(c.price), c.id + ' 价格').toBe(true);
    expect(c.seats, c.id + ' 座位').toBeGreaterThanOrEqual(0);
    if (c.cat === 'seats') expect(c.seats, c.id + ' 座位').toBeGreaterThan(0);
    expect(Number.isInteger(c.w) && c.w > 0, c.id + ' 宽').toBe(true);
    expect(Number.isInteger(c.d) && c.d > 0, c.id + ' 深').toBe(true);
    expect(c.w, c.id + ' 宽不超网格').toBeLessThanOrEqual(14);
    expect(c.d, c.id + ' 深不超网格').toBeLessThanOrEqual(10);
    expect(Number.isFinite(c.comfort), c.id + ' 舒适度').toBe(true);
    expect(c.comfort, c.id + ' 舒适度').toBeGreaterThanOrEqual(0);
  }
  // 名字里写明的座位数对得上
  expect(map.stool.seats).toBe(1);
  expect(map.table2.seats).toBe(2);
  expect(map.table4.seats).toBe(4);
  expect(map.booth4.seats).toBe(4);
  expect(map.booth6.seats).toBe(6);
  expect(map.boothRound.seats).toBeGreaterThan(0);
});

test('默认布局：合法不重叠、座位 40–56、造价在预算内、来客影响 0.99–1.01', () => {
  const g = richGame();
  const items = defaultLayout(g);
  expect(Array.isArray(items)).toBe(true);
  expect(items.length).toBeGreaterThan(0);
  const map = byId(g);
  const seenCells = new Set();
  const seenUids = new Set();
  for (const it of items) {
    expect(map[it.id], '默认布局未知家具 ' + it.id).toBeTruthy();
    expect(it.uid, '默认布局缺 uid').toBeTruthy();
    expect(seenUids.has(it.uid), 'uid 重复 ' + it.uid).toBe(false);
    seenUids.add(it.uid);
    expect(Number.isInteger(it.x) && Number.isInteger(it.z)).toBe(true);
    expect([0, 1, 2, 3, 90, 180, 270]).toContain(it.rot || 0);
    const { w, d } = footprint(map[it.id], it.rot || 0);
    expect(it.x).toBeGreaterThanOrEqual(0);
    expect(it.z).toBeGreaterThanOrEqual(0);
    expect(it.x + w).toBeLessThanOrEqual(14);
    expect(it.z + d).toBeLessThanOrEqual(10);
    for (const c of cellsOf(g, it)) {
      expect(seenCells.has(c), '默认布局格子重叠 ' + c).toBe(false);
      seenCells.add(c);
    }
  }
  expect(validate(g, items).ok).toBe(true);
  const m = metrics(g, items);
  expect(m.seats).toBeGreaterThanOrEqual(40);
  expect(m.seats).toBeLessThanOrEqual(56);
  // 造价/座位与目录逐项加总对得上
  expect(m.cost).toBe(items.reduce((s, it) => s + map[it.id].price, 0));
  expect(m.seats).toBe(items.reduce((s, it) => s + map[it.id].seats, 0));
  expect(m.budgetLimit).toBeGreaterThan(0);
  expect(m.cost).toBeLessThanOrEqual(m.budgetLimit);
  expect(m.flow).toBeGreaterThan(0);
  expect(m.turnover).toBeGreaterThan(0);
  expect(m.comfort).toBeGreaterThan(0);
  expect(m.dailyCap).toBeGreaterThan(0);
  expect(m.trafficFactor).toBeGreaterThanOrEqual(0.99);
  expect(m.trafficFactor).toBeLessThanOrEqual(1.01);
  // 同一家店两次拿默认布局，摆法一致（uid 可以不同）
  const again = defaultLayout(g);
  const shape = arr => arr.map(it => [it.id, it.x, it.z, it.rot || 0].join(':')).sort();
  expect(shape(again)).toEqual(shape(items));
  // 光看默认布局/算指标不动钱、不算已应用
  const cash0 = cash(g);
  metrics(g, items); validate(g, items); defaultLayout(g);
  expect(cash(g)).toBe(cash0);
  expect(traffic(g)).toBe(1);
});

test('指标：空布局零造价零座位，堵满动线明显更差，日客流上限随座位涨', () => {
  const g = richGame();
  const empty = metrics(g, []);
  expect(empty.cost).toBe(0);
  expect(empty.seats).toBe(0);
  expect(empty.dailyCap).toBe(0);
  expect(Number.isFinite(empty.flow)).toBe(true);
  expect(empty.budgetLimit).toBeGreaterThan(0);
  expect(empty.trafficFactor).toBeGreaterThanOrEqual(0.92);
  expect(empty.trafficFactor).toBeLessThanOrEqual(1.10);

  const packedItems = packedLayout(g);
  expect(validate(g, packedItems).ok).toBe(true);
  const packed = metrics(g, packedItems);
  const def = metrics(g, defaultLayout(g));
  // 动线：空店最通畅，默认布局居中，堵满最差
  expect(packed.flow).toBeLessThan(def.flow);
  expect(def.flow).toBeLessThanOrEqual(empty.flow);
  expect(packed.trafficFactor).toBeGreaterThanOrEqual(0.92);
  expect(packed.trafficFactor).toBeLessThanOrEqual(1.10);

  // 小布局造价/座位逐项对账
  const map = byId(g);
  const small = firstFitLayout(g, ['booth4', 'table2', 'plant']);
  const sm = metrics(g, small);
  expect(sm.cost).toBe(map.booth4.price + map.table2.price + map.plant.price);
  expect(sm.seats).toBe(map.booth4.seats + map.table2.seats + map.plant.seats);

  // 座位越多日客流上限越高：2 张双人桌 < 6 张 < 12 张
  const caps = [2, 6, 12].map(n => {
    const layout = firstFitLayout(g, Array(n).fill('table2'));
    const mm = metrics(g, layout);
    expect(mm.seats).toBe(n * map.table2.seats);
    return mm.dailyCap;
  });
  expect(caps[0]).toBeGreaterThan(0);
  expect(caps[1]).toBeGreaterThan(caps[0]);
  expect(caps[2]).toBeGreaterThan(caps[1]);
});

test('校验：越界/重叠/未知家具都拦下并说清原因，合法与空布局放行', () => {
  const g = richGame();
  expect(validate(g, []).ok).toBe(true);
  expect(validate(g, defaultLayout(g)).ok).toBe(true);
  expect(validate(g, firstFitLayout(g, ['table2', 'stove', 'cashier'])).ok).toBe(true);

  const bad = [
    ['右越界', [{ uid: 'b1', id: 'stool', x: 14, z: 0, rot: 0 }]],
    ['下越界', [{ uid: 'b2', id: 'stool', x: 0, z: 10, rot: 0 }]],
    ['负坐标', [{ uid: 'b3', id: 'stool', x: -1, z: 0, rot: 0 }]],
    ['负坐标z', [{ uid: 'b4', id: 'stool', x: 0, z: -1, rot: 0 }]],
    // 占地伸出网格：贴右下角放一件宽或深大于 1 的家具
    ['占地伸出', (() => {
      const big = catalog(g).find(c => c.w > 1 || c.d > 1);
      return [{ uid: 'b5', id: big.id, x: 14 - big.w + 1, z: 10 - big.d + 1, rot: 0 }];
    })()],
    ['完全重叠', [
      { uid: 'b6', id: 'table2', x: 3, z: 3, rot: 0 },
      { uid: 'b7', id: 'table2', x: 3, z: 3, rot: 0 },
    ]],
    ['部分重叠', (() => {
      const a = firstFitLayout(g, ['booth4'])[0];
      return [a, { uid: 'b8', id: 'stool', x: a.x, z: a.z, rot: 0 }];
    })()],
    ['未知家具', [{ uid: 'b9', id: 'nope_xyz', x: 0, z: 0, rot: 0 }]],
    ['未知家具混在合法里', [
      ...firstFitLayout(g, ['table2']),
      { uid: 'b10', id: '__proto__', x: 12, z: 8, rot: 0 },
    ]],
  ];
  for (const [name, items] of bad) {
    const r = validate(g, items);
    expect(r.ok, name + ' 应被拦下').toBe(false);
    expect(typeof r.reason, name + ' 应给原因').toBe('string');
    expect(r.reason.length, name + ' 原因不能为空').toBeGreaterThan(0);
  }
  // 校验只读：不动钱、不算已应用
  const cash0 = cash(g);
  bad.forEach(([, items]) => validate(g, items));
  expect(cash(g)).toBe(cash0);
  expect(traffic(g)).toBe(1);
});

test('应用扣款：真扣现金走差额，重复应用不重复扣，改便宜不退款', () => {
  const g = richGame();
  const full = defaultLayout(g);
  const half = full.slice(0, Math.max(1, Math.floor(full.length / 2)));
  const mHalf = metrics(g, half);
  const mFull = metrics(g, full);
  expect(mHalf.cost).toBeGreaterThan(0);
  expect(mHalf.cost).toBeLessThan(mFull.cost);

  // 先应用半套：按半套造价全额扣
  let cash0 = cash(g);
  let r = apply(g, half);
  expect(r.ok).toBe(true);
  expect(r.charged).toBe(mHalf.cost);
  expect(cash(g)).toBe(cash0 - mHalf.cost);
  expect(r.metrics.cost).toBe(mHalf.cost);
  expect(r.metrics.seats).toBe(mHalf.seats);
  expect(traffic(g)).toBeGreaterThanOrEqual(0.92);
  expect(traffic(g)).toBeLessThanOrEqual(1.10);
  expect(Math.abs(traffic(g) - r.metrics.trafficFactor)).toBeLessThanOrEqual(0.01);
  // 另一家没应用的店不受影响
  expect(traffic(g, 1)).toBe(1);

  // 再应用整套默认布局：只收差额
  cash0 = cash(g);
  r = apply(g, full);
  expect(r.ok).toBe(true);
  expect(r.charged).toBe(mFull.cost - mHalf.cost);
  expect(cash(g)).toBe(cash0 - (mFull.cost - mHalf.cost));
  expect(r.metrics.cost).toBe(mFull.cost);
  expect(traffic(g)).toBeGreaterThanOrEqual(0.99);
  expect(traffic(g)).toBeLessThanOrEqual(1.01);

  // 原样重复应用：不重复扣
  cash0 = cash(g);
  r = apply(g, full);
  expect(r.ok).toBe(true);
  expect(r.charged).toBe(0);
  expect(cash(g)).toBe(cash0);

  // 改回便宜的半套：charged 封底 0，不退款
  r = apply(g, half);
  expect(r.ok).toBe(true);
  expect(r.charged).toBe(0);
  expect(cash(g)).toBe(cash0);
  expect(traffic(g)).toBeGreaterThanOrEqual(0.92);
  expect(traffic(g)).toBeLessThanOrEqual(1.10);
});

test('超预算限额：整笔拒绝零副作用，现金/门店/来客影响都不动', () => {
  const g = richGame();
  const items = priciestLayout(g);
  expect(validate(g, items).ok).toBe(true);
  const m = metrics(g, items);
  expect(m.cost, '最贵铺法应能顶过预算限额').toBeGreaterThan(m.budgetLimit);

  ev(g, 'decor3dEnsure(GAME.state.stores.list[0])');
  const cash0 = cash(g);
  const before = storeJSON(g);
  const traffic0 = traffic(g);
  const journal0 = journalLen(g);
  const r = apply(g, items);
  expect(r.ok).toBe(false);
  expect(r.reason).toMatch(/预算|限额/);
  expect(cash(g)).toBe(cash0);
  expect(storeJSON(g)).toBe(before);
  expect(traffic(g)).toBe(traffic0);
  expect(journalLen(g)).toBe(journal0);
});

test('现金不足：整笔拒绝零副作用，原因说清钱不够', () => {
  const g = newGame();
  seedStores(g);
  const items = defaultLayout(g);
  const m = metrics(g, items);
  expect(m.cost).toBeGreaterThan(1);
  expect(m.cost).toBeLessThanOrEqual(m.budgetLimit);
  ev(g, 'decor3dEnsure(GAME.state.stores.list[0])');
  ev(g, `GAME.state.money.cash = ${m.cost - 1}`);
  const before = storeJSON(g);
  const traffic0 = traffic(g);
  const journal0 = journalLen(g);
  const r = apply(g, items);
  expect(r.ok).toBe(false);
  expect(r.reason).toMatch(/现金|余额|不够|不足/);
  expect(cash(g)).toBe(m.cost - 1);
  expect(storeJSON(g)).toBe(before);
  expect(traffic(g)).toBe(traffic0);
  expect(journalLen(g)).toBe(journal0);
  // 补足现金后同一布局能应用，扣款正好是造价
  ev(g, `GAME.state.money.cash = ${m.cost}`);
  const r2 = apply(g, items);
  expect(r2.ok).toBe(true);
  expect(r2.charged).toBe(m.cost);
  expect(cash(g)).toBe(0);
});

test('来客影响与 ensure：未应用恒 1，ensure 幂等不动钱，应用后封顶 0.92–1.10', () => {
  const g = richGame();
  expect(traffic(g)).toBe(1);
  expect(traffic(g, 1)).toBe(1);
  const cash0 = cash(g);
  ev(g, 'decor3dEnsure(GAME.state.stores.list[0])');
  const afterFirst = storeJSON(g);
  ev(g, 'decor3dEnsure(GAME.state.stores.list[0])');
  ev(g, 'decor3dEnsure(GAME.state.stores.list[0])');
  expect(storeJSON(g)).toBe(afterFirst);
  expect(cash(g)).toBe(cash0);
  // ensure 只是备档，没应用前来客影响仍是 1（或默认布局的约 1）
  expect(traffic(g)).toBeGreaterThanOrEqual(0.99);
  expect(traffic(g)).toBeLessThanOrEqual(1.01);
  expect(traffic(g, 1)).toBe(1);

  // 堵满应用（造价在限额内才谈得上；超限额则先验拒绝不串档）
  const packedItems = packedLayout(g);
  const pm = metrics(g, packedItems);
  if (pm.cost <= pm.budgetLimit) {
    const r = apply(g, packedItems);
    expect(r.ok).toBe(true);
    expect(traffic(g)).toBeGreaterThanOrEqual(0.92);
    expect(traffic(g)).toBeLessThanOrEqual(1.10);
  } else {
    expect(apply(g, packedItems).ok).toBe(false);
    expect(traffic(g)).toBeGreaterThanOrEqual(0.99);
    expect(traffic(g)).toBeLessThanOrEqual(1.01);
  }
  expect(traffic(g, 1)).toBe(1);
});
