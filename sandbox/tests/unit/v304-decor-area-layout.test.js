/* v3.04 3D 门店面积分档布局深测（建模组+美术组）：照真实连锁
 * 门店分小店/标准店/大店/旗舰店四档，店面大小、分区占比、
 * 默认摆法座位与造价都随面积走，后厨占比小店高大店低，
 * 大店旗舰店有包间与临街橱窗外摆，品牌样子四档一致。
 * 标准店与从前一字不改（49 座/动线 87），没应用过摆法的
 * 店来客恒 1、开局零变化；已应用旧摆法不冲掉；模板大店
 * 存小店套不下整笔拒绝；店里的人按进门等位、收银点单、
 * 取餐上菜、堂食就餐活动，沿走得通的路走、堵死走不过去。 */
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
    { id: 2, name: '行无疆·深圳2店', city: '深圳', area: 80, seats: 26,
      status: '营业中', rating: 4.4, revenue: 3200 },
    { id: 3, name: '行无疆·上海1店', city: '上海', area: 260, seats: 78,
      status: '营业中', rating: 4.6, revenue: 9200 },
    { id: 4, name: '行无疆·北京1店', city: '北京', area: 360, seats: 108,
      status: '营业中', rating: 4.7, revenue: 12800 },
  ];`);
  return g;
}
const json = (g, code) => JSON.parse(ev(g, `JSON.stringify(${code})`));
const planOf = (g, i) => json(g, `decor3dPlanOf(GAME.state.stores.list[${i}])`);
const defaultOf = (g, i) => json(g, `decor3dDefaultLayout(GAME.state.stores.list[${i}])`);
const metrics = (g, items, i) => {
  put(g, '__items', items);
  return json(g, `decor3dMetrics(__items, GAME.state.stores.list[${i}])`);
};
const validate = (g, items, i) => {
  put(g, '__items', items);
  return json(g, i == null
    ? 'decor3dValidate(__items)'
    : `decor3dValidate(__items, GAME.state.stores.list[${i}])`);
};
const apply = (g, items, i, style, sign) => {
  put(g, '__items', items);
  put(g, '__style', style === undefined ? null : style);
  put(g, '__sign', sign === undefined ? null : sign);
  return json(g, `decor3dApply(GAME.state.stores.list[${i}], __items, __style, __sign)`);
};
const cash = g => ev(g, 'GAME.sel.cash()');
const savedDecor = (g, i = 0) => json(g, `GAME.state.stores.list[${i}].decor3d || null`);

test('面积分档贴着现有门店数据：边界、店面大小与长宽各档不同', () => {
  const g = newGame();
  const tierAt = area => {
    put(g, '__area', area);
    return json(g, 'decor3dPlanOf({ area: __area })');
  };
  expect(tierAt(40).tier).toBe('small');
  expect(tierAt(80).tier).toBe('small');       // 茶饮/粉面小店
  expect(tierAt(119).tier).toBe('small');
  expect(tierAt(120).tier).toBe('standard');
  expect(tierAt(180).tier).toBe('standard');   // 开局 180㎡ 的店
  expect(tierAt(199).tier).toBe('standard');
  expect(tierAt(200).tier).toBe('large');      // 快餐上段/烧烤酒馆
  expect(tierAt(328).tier).toBe('flagship');   // 开局最大的一家
  expect(tierAt(360).tier).toBe('flagship');   // 扩面到顶
  // 面积读不出或小得不合常理按标准店，不把店面缩没了
  for (const bad of [0, 1, -50, NaN, '大', null, undefined]) {
    expect(tierAt(bad).tier, String(bad)).toBe('standard');
  }
  const dims = [1, 0, 2, 3].map(i => planOf(g, i));
  expect(dims.map(p => [p.cols, p.rows])).toEqual(
    [[10, 8], [14, 10], [18, 12], [22, 14]]);
  // 长宽比随档变化，不是同一张平面等比放大
  const ratios = dims.map(p => p.cols / p.rows);
  expect(new Set(ratios.map(r => r.toFixed(2))).size).toBeGreaterThanOrEqual(3);
  expect(dims.map(p => p.tierName)).toEqual(['小店', '标准店', '大店', '旗舰店']);
});

test('功能分区随面积变化：后厨占比小店高大店低，包间只在大店旗舰店', () => {
  const g = newGame();
  const plans = [1, 0, 2, 3].map(i => planOf(g, i));
  const kitchenShare = plans.map(p => p.zones.find(z => z.id === 'kitchen').share);
  expect(kitchenShare[0]).toBeCloseTo(0.25, 3);
  expect(kitchenShare[1]).toBeCloseTo(0.20, 3);
  expect(kitchenShare[2]).toBeCloseTo(1 / 6, 3);
  expect(kitchenShare[3]).toBeCloseTo(1 / 7, 3);
  for (let i = 1; i < 4; i++) expect(kitchenShare[i]).toBeLessThan(kitchenShare[i - 1]);
  for (const p of plans) {
    const ids = p.zones.map(z => z.id);
    expect(ids).toContain('kitchen');
    expect(ids).toContain('dining');
    expect(ids).toContain('front');
    const sum = p.zones.filter(z => z.id !== 'private')
      .reduce((s, z) => s + z.share, 0);
    expect(sum).toBeCloseTo(1, 3);
  }
  expect(plans[0].privateZone).toBeNull();
  expect(plans[1].privateZone).toBeNull();
  expect(plans[2].privateZone).toBeTruthy();
  expect(plans[3].privateZone).toBeTruthy();
  expect(plans[2].zones.some(z => z.id === 'private')).toBe(true);
  expect(plans[3].zones.some(z => z.id === 'private')).toBe(true);
});

test('默认摆法随面积生成：座位与面积挂钩、动线通畅、来客约 1.00', () => {
  const g = newGame();
  const want = [
    { i: 1, seats: 25, flow: 87, areaRep: 80 },
    { i: 0, seats: 49, flow: 87, areaRep: 160 },
    { i: 2, seats: 80, flow: 85, areaRep: 260 },
    { i: 3, seats: 110, flow: 91, areaRep: 360 },
  ];
  let prevCost = 0;
  for (const w of want) {
    const items = defaultOf(g, w.i);
    expect(validate(g, items, w.i).ok, '摆得进本店').toBe(true);
    const m = metrics(g, items, w.i);
    expect(m.seats).toBe(w.seats);
    expect(m.flow).toBe(w.flow);
    expect(m.flow).toBeGreaterThanOrEqual(85);
    // 约 3.2–3.3㎡ 一座，与真实连锁门店相称
    expect(w.areaRep / m.seats).toBeGreaterThanOrEqual(3.1);
    expect(w.areaRep / m.seats).toBeLessThanOrEqual(3.4);
    // 本档默认摆法就是来客原点，店面大不白送来客
    expect(m.trafficFactor).toBeGreaterThanOrEqual(0.99);
    expect(m.trafficFactor).toBeLessThanOrEqual(1.01);
    // 造价与预算都随面积真实变大，默认摆法装得进预算
    expect(m.cost).toBeGreaterThan(prevCost);
    prevCost = m.cost;
    expect(m.cost).toBeLessThan(m.budgetLimit);
    expect(m.dailyCap).toBeGreaterThan(m.seats * 5);
  }
  // 大店临街有橱窗，旗舰店另有外摆座位真实计入总座位
  const large = metrics(g, defaultOf(g, 2), 2);
  expect(large.windowCount).toBeGreaterThanOrEqual(2);
  const flag = metrics(g, defaultOf(g, 3), 3);
  expect(flag.windowCount).toBeGreaterThanOrEqual(3);
  expect(flag.outdoorSeats).toBe(4);
  // 旗舰店摆法搬进小店就是摆到店外
  expect(validate(g, defaultOf(g, 3), 1).ok).toBe(false);
  expect(validate(g, defaultOf(g, 3), 1).reason).toContain('小店');
  // 不给店校验仍是标准店大小，与从前一致
  expect(validate(g, [{ uid: 'a', id: 'stool', x: 14, z: 0, rot: 0 }]).ok).toBe(false);
  expect(validate(g, [{ uid: 'a', id: 'stool', x: 21, z: 13, rot: 0 }], 3).ok).toBe(true);
});

test('默认开局零变化：标准店 49 座/动线 87，未应用恒 1、不写字段', () => {
  const g = newGame();
  const items = defaultOf(g, 0);
  const m = metrics(g, items, 0);
  expect(m.seats).toBe(49);
  expect(m.flow).toBe(87);
  expect(m.cost).toBe(118800);
  expect(m.trafficFactor).toBe(0.9999);
  for (let i = 0; i < 4; i++) {
    expect(ev(g, `decor3dTrafficFactor(GAME.state.stores.list[${i}])`)).toBe(1);
    ev(g, `decor3dEnsure(GAME.state.stores.list[${i}])`);
    expect(savedDecor(g, i)).toBeNull();
  }
});

test('应用差额真扣随面积走：四档默认摆法、风格招牌造价按店面大小', () => {
  const g = newGame();
  ev(g, 'GAME.mut.money.earn(10000000, "v304注资")');
  // 墙面地面与招牌整店造价：标准店与从前一分不差，其余随大小
  const styleCost = i => json(g,
    `decor3dStyleCost({ wall: 'woodSlat', floor: 'greyStone' }, GAME.state.stores.list[${i}])`);
  expect(styleCost(1)).toBe(19600);
  expect(styleCost(0)).toBe(35600);
  expect(styleCost(2)).toBe(55200);
  expect(styleCost(3)).toBe(76500);
  const signCost = i => json(g,
    `decor3dSignCost('metal3d', GAME.state.stores.list[${i}])`);
  expect(signCost(1)).toBe(12600);
  expect(signCost(0)).toBe(16800);
  expect(signCost(2)).toBe(21800);
  expect(signCost(3)).toBe(26000);

  for (const i of [1, 0, 2, 3]) {
    const items = defaultOf(g, i);
    const m = metrics(g, items, i);
    const cash0 = cash(g);
    const r = apply(g, items, i);
    expect(r.ok, '档位 ' + i).toBe(true);
    expect(r.charged).toBe(m.cost);
    expect(cash(g)).toBe(cash0 - m.cost);
    expect(Object.keys(savedDecor(g, i)).sort())
      .toEqual(['appliedCost', 'appliedDay', 'items', 'metrics']);
    const tf = ev(g, `decor3dTrafficFactor(GAME.state.stores.list[${i}])`);
    expect(tf).toBeGreaterThanOrEqual(0.99);
    expect(tf).toBeLessThanOrEqual(1.01);
    // 原样再应用不重复扣钱
    const cash1 = cash(g);
    expect(apply(g, items, i).charged).toBe(0);
    expect(cash(g)).toBe(cash1);
  }
  // 大店换贵风格只补差额，差额按大店造价算
  const cash2 = cash(g);
  const r2 = apply(g, defaultOf(g, 2), 2,
    { wall: 'woodSlat', floor: 'greyStone' }, 'metal3d');
  expect(r2.ok).toBe(true);
  expect(r2.charged).toBe(55200 + 21800);
  expect(cash(g)).toBe(cash2 - r2.charged);
  // 摆便宜了不退钱
  const cash3 = cash(g);
  expect(apply(g, [], 2, null, null).charged).toBe(0);
  expect(cash(g)).toBe(cash3);
});

test('超预算与现金不足整笔拒绝零副作用（大店口径）', () => {
  const g = newGame();
  ev(g, 'GAME.mut.money.earn(10000000, "v304注资")');
  // 旗舰店塞满贵件超预算
  const pricey = [];
  let uid = 0;
  for (let z = 0; z < 14; z += 2) {
    for (let x = 0; x + 3 <= 22; x += 3) {
      pricey.push({ uid: 'p' + (uid++), id: 'mingdang', x, z, rot: 0 });
    }
  }
  const m = metrics(g, pricey, 3);
  expect(m.cost).toBeGreaterThan(m.budgetLimit);
  const cash0 = cash(g);
  const r = apply(g, pricey, 3);
  expect(r.ok).toBe(false);
  expect(r.reason).toContain('预算');
  expect(cash(g)).toBe(cash0);
  expect(savedDecor(g, 3)).toBeNull();
  // 现金不足：大店默认摆法也应用不上，店里照旧
  ev(g, 'GAME.state.money.cash = 1000');
  const r2 = apply(g, defaultOf(g, 2), 2);
  expect(r2.ok).toBe(false);
  expect(r2.reason).toContain('现金');
  expect(cash(g)).toBe(1000);
  expect(savedDecor(g, 2)).toBeNull();
});

test('已有存档布局不被冲掉：小店老格局保留，重新摆过回真实大小', () => {
  const g = newGame();
  ev(g, 'GAME.mut.money.earn(10000000, "v304注资")');
  // 从前所有店都摆在 14×10 里：小店已应用标准摆法
  const stdItems = defaultOf(g, 0);
  put(g, '__items', stdItems);
  ev(g, `GAME.state.stores.list[1].decor3d = {
    items: __items, appliedCost: 118800, appliedDay: 200,
    metrics: { cost: 118800 } };`);
  ev(g, 'decor3dEnsure(GAME.state.stores.list[1])');
  const kept = savedDecor(g, 1);
  expect(kept.items).toHaveLength(stdItems.length);
  expect(kept.items.map(it => it.id)).toEqual(stdItems.map(it => it.id));
  const plan = planOf(g, 1);
  expect(plan.tier).toBe('small');
  expect(plan.legacyFit).toBe(true);
  expect([plan.cols, plan.rows]).toEqual([14, 10]);
  const tf = ev(g, 'decor3dTrafficFactor(GAME.state.stores.list[1])');
  expect(tf).toBeGreaterThanOrEqual(0.99);
  expect(tf).toBeLessThanOrEqual(1.01);
  // 清洗幂等
  const once = ev(g, 'JSON.stringify(GAME.state.stores.list[1].decor3d)');
  ev(g, 'decor3dEnsure(GAME.state.stores.list[1])');
  expect(ev(g, 'JSON.stringify(GAME.state.stores.list[1].decor3d)')).toBe(once);
  // 重新应用小店自己的摆法后回到真实大小，不再收费（更便宜）
  const cash0 = cash(g);
  const r = apply(g, defaultOf(g, 1), 1);
  expect(r.ok).toBe(true);
  expect(r.charged).toBe(0);
  expect(cash(g)).toBe(cash0);
  const plan2 = planOf(g, 1);
  expect(plan2.legacyFit).toBe(false);
  expect([plan2.cols, plan2.rows]).toEqual([10, 8]);
  // 大店里的旧标准摆法同样保留，来客不跳出封顶
  put(g, '__items', stdItems);
  ev(g, `GAME.state.stores.list[2].decor3d = {
    items: __items, appliedCost: 118800, appliedDay: 200,
    metrics: { cost: 118800 } };`);
  ev(g, 'decor3dEnsure(GAME.state.stores.list[2])');
  expect(savedDecor(g, 2).items).toHaveLength(stdItems.length);
  const tf2 = ev(g, 'decor3dTrafficFactor(GAME.state.stores.list[2])');
  expect(tf2).toBeGreaterThanOrEqual(0.92);
  expect(tf2).toBeLessThanOrEqual(1.10);
});

test('模板跨档：旗舰店模板存得下、小店套不下整笔拒绝、旗舰店套得上', () => {
  const g = newGame();
  ev(g, 'GAME.mut.money.earn(10000000, "v304注资")');
  const flagItems = defaultOf(g, 3);
  put(g, '__items', flagItems);
  const saved = json(g, "decor3dSaveTemplate('旗舰摆法', __items, null, null)");
  expect(saved.ok).toBe(true);
  // 清洗不把大店模板当坏模板丢掉
  const tpls = json(g, 'GAME.state.decorTemplates');
  expect(tpls).toHaveLength(1);
  put(g, '__tpl', tpls[0]);
  const cash0 = cash(g);
  const rSmall = json(g, 'decor3dApplyTemplate(GAME.state.stores.list[1], __tpl)');
  expect(rSmall.ok).toBe(false);
  expect(cash(g)).toBe(cash0);
  expect(savedDecor(g, 1)).toBeNull();
  const rFlag = json(g, 'decor3dApplyTemplate(GAME.state.stores.list[3], __tpl)');
  expect(rFlag.ok).toBe(true);
  expect(rFlag.charged).toBe(metrics(g, flagItems, 3).cost);
  expect(cash(g)).toBe(cash0 - rFlag.charged);
});

test('店里的人按分区动线活动：等位点单取餐就餐，沿空地走', () => {
  const g = newGame();
  for (const i of [1, 0, 2, 3]) {
    const items = defaultOf(g, i);
    put(g, '__items', items);
    const people = json(g,
      `decor3dPeoplePlan(__items, 'lunch', GAME.state.stores.list[${i}])`);
    expect(people.length).toBeLessThanOrEqual(15);
    expect(people.length).toBeGreaterThanOrEqual(10);
    const acts = people.map(p => p.activity);
    expect(acts).toContain('entering');
    expect(acts).toContain('serving');
    expect(acts).toContain('dining');
    expect(acts).toContain('ordering');
    const plan = planOf(g, i);
    for (const p of people) {
      expect(Math.abs(p.x)).toBeLessThanOrEqual(plan.cols / 2);
      expect(Math.abs(p.z)).toBeLessThanOrEqual(plan.rows / 2);
      expect(['kitchen', 'dining', 'front', 'private']).toContain(p.zone);
      expect(p.activityName.length).toBeGreaterThanOrEqual(2);
      if (p.route) {
        expect(p.route.length).toBeGreaterThanOrEqual(2);
        for (const pt of p.route) {
          expect(Math.abs(pt.x)).toBeLessThan(plan.cols / 2);
          expect(Math.abs(pt.z)).toBeLessThan(plan.rows / 2);
        }
      }
    }
    // 端托盘与进门的客人都有一条走得通的路
    const walkers = people.filter(p => p.route);
    expect(walkers.map(p => p.activity).sort()).toEqual(['entering', 'serving']);
  }
  // 大店包间里坐着包间客人
  put(g, '__items', defaultOf(g, 2));
  const largePeople = json(g,
    "decor3dPeoplePlan(__items, 'lunch', GAME.state.stores.list[2])");
  expect(largePeople.some(p => p.zone === 'private')).toBe(true);
  // 时段变样子：清晨备料吃早餐，夜宵调饮吃夜宵
  const morning = json(g,
    "decor3dPeoplePlan(__items, 'morning', GAME.state.stores.list[2])");
  expect(morning.some(p => p.activityName === '吃早餐')).toBe(true);
  const night = json(g,
    "decor3dPeoplePlan(__items, 'night', GAME.state.stores.list[2])");
  expect(night.some(p => p.activityName === '吃夜宵')).toBe(true);
  expect(night.length).toBeLessThanOrEqual(15);
});

test('摆法把出品口堵死：端托盘的店员走不过去，动线也跟着差', () => {
  const g = newGame();
  const items = [
    { uid: 'a', id: 'stove', x: 0, z: 0, rot: 0 },
    { uid: 'b', id: 'mingdang', x: 4, z: 1, rot: 0 },
    { uid: 'c', id: 'cashier', x: 11, z: 9, rot: 0 },
    { uid: 'd', id: 'booth4', x: 0, z: 6, rot: 0 },
  ];
  // 一排高脚椅横在出品口与堂食之间，整排堵死
  for (let x = 0; x < 14; x++) {
    items.push({ uid: 'w' + x, id: 'stool', x, z: 3, rot: 0 });
  }
  put(g, '__items', items);
  const people = json(g,
    "decor3dPeoplePlan(__items, 'lunch', GAME.state.stores.list[0])");
  const tray = people.find(p => p.activity === 'serving');
  if (tray) expect(tray.route).toBeUndefined();
  const m = metrics(g, items, 0);
  expect(m.flow).toBeLessThan(87);
});

test('房间随店面大小建：四档尺寸、分区细节与品牌样子一致', () => {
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
  const counts = [];
  for (const i of [1, 0, 2, 3]) {
    const plan = planOf(g, i);
    const room = M.buildRoom(THREE, {
      cols: plan.cols, rows: plan.rows, tier: plan.tier,
      kitchenRows: plan.kitchenRows, frontRows: plan.frontRows,
      privateZone: plan.privateZone, storeName: '行无疆·测试店',
    });
    expect(room.userData.tier).toBe(plan.tier);
    expect(room.userData.cols).toBe(plan.cols);
    expect(room.userData.rows).toBe(plan.rows);
    // 招牌与墙面地面默认样子四档一致，只变布局不变品牌识别
    expect(room.userData.signStyle).toBe('brandGlow');
    expect(room.userData.wallStyle).toBe('warmPlaster');
    expect(room.userData.floorStyle).toBe('oakFloor');
    let meshes = 0;
    room.traverse(n => { if (n.isMesh) meshes += 1; });
    expect(meshes).toBeGreaterThan(80);
    counts.push(meshes);
    const box = new THREE.Box3().setFromObject(room);
    const size = new THREE.Vector3();
    box.getSize(size);
    expect(size.x).toBeGreaterThanOrEqual(plan.cols);
    expect(size.z).toBeGreaterThanOrEqual(plan.rows);
  }
  // 店面越大细节越多（吊灯排、包间、外摆平台），不是空放大
  expect(counts[3]).toBeGreaterThan(counts[1]);
  expect(counts[2]).toBeGreaterThan(counts[0]);
  // 坏尺寸回标准店，不抛错
  const bad = M.buildRoom(THREE, { cols: '大', rows: -3, tier: 42 });
  expect(bad.userData.cols).toBe(14);
  expect(bad.userData.rows).toBe(10);
});

test('文案只写店里的事：分档分区与动线说明无实现词', () => {
  const g = newGame();
  const visible = [1, 0, 2, 3].map(i => {
    const p = planOf(g, i);
    return p.tierName + p.desc + p.zones.map(z => z.name + z.desc).join('');
  }).join('') +
    '这家店是㎡的客人进门先在等位区落脚到收银台点单取餐的去取餐台' +
    '堂食的由店员从出品口端菜上桌门头墨绿招牌原木桌椅暖白墙面与黄铜灯具' +
    '各家店都是一副样子本店分区总座位数临街面橱窗处外摆座';
  for (const banned of ['引擎', '模型', '状态机', 'LLM', '口径', '工作台皮肤',
    '参数', '倍率', '材质', '渲染', '存档', '系数', '贴图', '网格']) {
    expect(visible).not.toContain(banned);
  }
  expect(DECOR_SRC).toContain('本店');
  expect(DECOR_SRC).toContain('分区');
  expect(DECOR_SRC).not.toMatch(/第\s*\d+\s*天/);
});
