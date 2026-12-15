/* twin v2.32 · 菜品组合工程：菜单矩阵 / 价格带 / 套餐 / 四季菜单。
 * 套餐进结账客流分配、按套餐价一次并账，组件销量与食材展开记，
 * 不重复进现金；含专享菜的套餐只卖金卡黑金。加载顺序同 twin：
 * customers → member → dishes → dish-ui。 */
import { test, expect } from 'vitest';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createGame, ev } from './harness.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const INV = [
  ['五花肉（冷鲜）', '50,000 斤', '120 斤'], ['鸡蛋', '80,000 个', '300 个'],
  ['食用油（大豆）', '20,000 升', '60 升'], ['面粉（高筋）', '30,000 斤', '90 斤'],
  ['大米（东北）', '40,000 斤', '150 斤'], ['青菜（时令）', '20,000 斤', '200 斤'],
  ['辣椒（干）', '5,000 斤', '10 斤'], ['花椒', '2,000 斤', '4 斤'],
  ['鸡精/调味包', '60,000 包', '200 包'], ['冻品虾仁', '8,000 斤', '20 斤'],
];
function fresh() {
  const g = createGame();
  for (const f of ['customer/customers.js', 'member/member.js', 'dish/dishes.js', 'dish/dish-ui.js']) {
    runInContext(fs.readFileSync(path.join(SB, f), 'utf8'), g, { filename: f });
  }
  ev(g, 'seedTalent()'); ev(g, 'enrichEMP()');
  ev(g, 'GAME.state.inventory.items = ' + JSON.stringify(INV));
  ev(g, `GAME.state.stores.list = [
    { id: 1, name: '行无疆·广州1店', city: '广州', health: 88, todayCust: 0 },
    { id: 2, name: '行无疆·深圳1店', city: '深圳', health: 87, todayCust: 0 }
  ]; GAME.state.money.cash = 500000;`);
  ev(g, 'custState()'); ev(g, 'memberState()'); ev(g, 'dishState()');
  return g;
}
function J(g, code) { return JSON.parse(ev(g, `JSON.stringify(${code})`)); }
function snap(g) { return ev(g, 'JSON.stringify(GAME.state.dishes)'); }
function alloc(g, paid) {
  return J(g, `dishAttributeStoreDay(dishState(), GAME.state.stores.list[0], ${paid}, GAME.state.time.day)`);
}
function sumAlloc(a) { return Object.values(a).reduce((n, v) => n + v, 0); }

test('菜单矩阵：按真实销量与每份毛利分明星/金牛/问题/瘦狗', () => {
  const g = fresh();
  // 种子菜：麻辣烫 1280 份/¥32、回锅肉饭 964/¥28、米线 857/¥24、烤鱼 743/¥68、小炒 512/¥36
  const m = J(g, 'dishMenuMatrix()');
  expect(m.rows.length).toBe(5);
  const kinds = new Set(m.rows.map(r => r.kind));
  for (const k of kinds) expect(['明星菜', '金牛菜', '问题菜', '瘦狗菜']).toContain(k);
  for (const r of m.rows) {
    expect(r.unitMargin).toBeCloseTo(r.price - r.unitCost, 2);
    expect(r.dayMargin).toBe(Math.round(r.avgSold * r.unitMargin));
    expect(r.advice.length).toBeGreaterThan(4);
  }
  // 人为拉开：把小炒销量压到极低 → 瘦狗或问题；烤鱼每份赚最多
  const fish = m.rows.find(r => r.name.includes('烤鱼'));
  expect(fish.unitMargin).toBe(Math.max(...m.rows.map(r => r.unitMargin)));
  ev(g, 'dishById("dish5").soldToday = 1; dishById("dish5").hist = []');
  const m2 = J(g, 'dishMenuMatrix()');
  expect(['瘦狗菜', '问题菜']).toContain(m2.rows.find(r => r.dishId === 'dish5').kind);
  expect(ev(g, 'dishMatrixHTML()')).toContain('明星菜');
});

test('价格带：各价位菜数/卖出与进账占比、空带提示与调价动作', () => {
  const g = fresh();
  const v = J(g, 'dishPriceBands()');
  expect(v.dishCount).toBe(5);
  expect(v.bands.reduce((s, b) => s + b.count, 0)).toBe(5);
  expect(v.bands.reduce((s, b) => s + b.soldShare, 0)).toBeCloseTo(1, 2);
  expect(v.bands.reduce((s, b) => s + b.revShare, 0)).toBeCloseTo(1, 2);
  const empty = v.bands.filter(b => b.empty);
  expect(empty.length).toBeGreaterThan(0); // ¥20 以下与 ¥90 以上空着
  for (const b of empty) {
    expect(b.suggestion).toBeTruthy();
    expect(b.suggestion.toPrice).toBe(b.mid);
  }
  const html = ev(g, 'dishPriceBandsHTML(true)');
  expect(html).toContain('data-dish-act="band-price"');
  // 调价动作真改价（走既有改价路）
  const sug = empty[0].suggestion;
  const r = J(g, `dishUIAction("band-price", { id: "${sug.dishId}", price: ${sug.toPrice} })`);
  expect(r.ok).toBe(true);
  expect(ev(g, `dishById("${sug.dishId}").price`)).toBe(sug.toPrice);
});

test('套餐创建闸门：菜数/在卖/价格带，拒绝零副作用', () => {
  const g = fresh();
  const before = snap(g);
  for (const code of [
    'GAME.mut.dishes.comboCreate({ name: "x", dishIds: ["dish1"] })',
    'GAME.mut.dishes.comboCreate({ name: "x", dishIds: ["dish1","dish2","dish3","dish4","dish5"] })',
    'GAME.mut.dishes.comboCreate({ name: "x", dishIds: ["dish1","不存在"] })',
    'GAME.mut.dishes.comboCreate({ name: "", dishIds: ["dish1","dish2"] })',
    'GAME.mut.dishes.comboCreate({ name: "x", dishIds: ["dish1","dish2"], price: 60 })', // 单买 32+28=60，不便宜
    'GAME.mut.dishes.comboCreate({ name: "x", dishIds: ["dish1","dish2"], price: 30 })', // 低于六成 36
  ]) {
    expect(J(g, code).ok, code).toBe(false);
  }
  expect(snap(g)).toBe(before);
  const ok = J(g, 'GAME.mut.dishes.comboCreate({ name: "招牌双拼", dishIds: ["dish1","dish2"] })');
  expect(ok.ok).toBe(true);
  expect(ok.combo.price).toBe(51); // 60 × 八五折
  expect(ok.sumPrice).toBe(60);
  const view = J(g, 'dishComboView()');
  expect(view[0].save).toBe(9);
  expect(view[0].unitMargin).toBeCloseTo(view[0].price - view[0].unitCost, 2);
  // 改价/停卖/撤下
  expect(J(g, `GAME.mut.dishes.comboSetPrice("${ok.combo.id}", 55)`).ok).toBe(true);
  expect(J(g, `GAME.mut.dishes.comboSetPrice("${ok.combo.id}", 60)`).ok).toBe(false);
  expect(J(g, `GAME.mut.dishes.comboToggle("${ok.combo.id}")`).combo.active).toBe(false);
  expect(sumAlloc(alloc(g, 1000))).toBe(1000);
  expect(alloc(g, 1000)[ok.combo.id] || 0).toBe(0); // 停卖不进分配
  expect(J(g, `GAME.mut.dishes.comboRemove("${ok.combo.id}")`).ok).toBe(true);
  expect(J(g, 'dishComboView()').length).toBe(0);
});

test('套餐真账：进客流分配人数守恒、组件展开、一次并账、不进现金', () => {
  const g = fresh();
  const c = J(g, 'GAME.mut.dishes.comboCreate({ name: "招牌双拼", dishIds: ["dish1","dish2"], price: 51 })').combo;
  const a = alloc(g, 1000);
  expect(sumAlloc(a)).toBe(1000); // 点套餐仍算一位客人
  expect(a[c.id]).toBeGreaterThan(0);
  const cashBefore = ev(g, 'GAME.state.money.cash');
  ev(g, 'dishState().library.forEach(d => { d.soldToday = 0; d.soldTotal = 0; }); dishState()._foodDelta = {}; dishState().stockUse = {};');
  const stockBefore = ev(g, 'dishState().stock["鸡精/调味包"].qty');
  ev(g, `var _st = dishState(); _dishBookStoreDay(_st, GAME.state.stores.list[0], ${JSON.stringify(a)}, GAME.state.time.day);`);
  // 组件销量 = 单菜份数 + 套餐份数
  expect(ev(g, 'dishById("dish1").soldToday')).toBe((a.dish1 || 0) + a[c.id]);
  expect(ev(g, 'dishById("dish2").soldToday')).toBe((a.dish2 || 0) + a[c.id]);
  const view = J(g, 'dishComboView()')[0];
  expect(view.soldToday).toBe(a[c.id]);
  expect(view.revToday).toBe(a[c.id] * 51);
  // 食材展开扣：鸡精每道组件各 1 包
  const used = stockBefore - ev(g, 'dishState().stock["鸡精/调味包"].qty');
  const expectUsed = (a.dish1 || 0) + (a.dish2 || 0) + (a.dish3 || 0) + (a.dish4 || 0) + 2 * a[c.id];
  expect(used).toBeCloseTo(expectUsed, 2);
  // 差额一次并账：手算全部分配的实际配方钱 − 38% 计提
  const delta = ev(g, 'dishTakeFoodDeltaC(1)');
  const hand = ev(g, `(function(){ var alloc = ${JSON.stringify(a)}; var total = 0;
    Object.keys(alloc).forEach(function(id){ var sold = alloc[id]; if (!sold) return;
      var combo = dishComboById(id);
      if (combo) { total += Math.round(sold * dishComboView()[0].unitCost * 100) - Math.round(Math.round(sold * combo.price * 100) * 38 / 100); return; }
      var d = dishById(id);
      total += Math.round(sold * dishUnitCost(d, GAME.state.time.day) * 100) - Math.round(Math.round(sold * d.price * 100) * 38 / 100);
    }); return total; })()`);
  expect(delta).toBe(hand);
  expect(ev(g, 'dishTakeFoodDeltaC(1)')).toBe(0); // 一次取清，不双计
  expect(ev(g, 'GAME.state.money.cash')).toBe(cashBefore); // 不重复进现金
  // 有套餐可选，来客略多
  expect(ev(g, 'dishMenuFactor(GAME.state.stores.list[0], GAME.state.time.day)')).toBeGreaterThan(1);
});

test('含专享菜的套餐只卖金卡黑金，专享归属账照记', () => {
  const g = fresh();
  // 把 dish5 撤下菜单放进专享位（走 member 既有路若可用，否则直接挂标记模拟存档带入）
  expect(J(g, 'GAME.mut.member.exclusiveDishSet("dish5")').ok).toBe(true);
  const c = J(g, 'GAME.mut.dishes.comboCreate({ name: "专享双拼", dishIds: ["dish1","dish5"], price: 55 })');
  expect(c.ok).toBe(true);
  expect(J(g, 'dishComboView()')[0].memberOnly).toBe(true);
  const a = alloc(g, 10000);
  expect(sumAlloc(a)).toBe(10000);
  const share = ev(g, '_dishMemberEligibleShare()');
  expect(a[c.combo.id]).toBeGreaterThan(0);
  expect(a[c.combo.id]).toBeLessThanOrEqual(Math.round(10000 * share)); // 只从金卡黑金那份人里分
  ev(g, 'dishState().library.forEach(d => { d.soldToday = 0; });');
  ev(g, `var _st = dishState(); _dishBookStoreDay(_st, GAME.state.stores.list[0], ${JSON.stringify(a)}, GAME.state.time.day);`);
  const ex = J(g, 'GAME.state.member.exclusiveDishes.stats.dish5');
  expect(ex.sold).toBe((a.dish5 || 0) + a[c.combo.id]); // 单菜专享 + 套餐组件都记
});

test('四季菜单：标季节、应季更好卖、存菜单一键轮换、换季提醒', () => {
  const g = fresh();
  // 第 214 天 = 2026-12-03，冬季
  expect(ev(g, 'dishSeasonOfDay(214)')).toBe('winter');
  const v = J(g, 'dishSeasonView()');
  expect(v.season).toBe('winter');
  expect(v.nextSeason).toBe('spring');
  expect(v.daysToNext).toBeGreaterThan(80);
  // 应季 vs 过季权重
  ev(g, 'GAME.mut.dishes.setSeasonTag("dish1", "winter"); GAME.mut.dishes.setSeasonTag("dish2", "summer");');
  const wIn = ev(g, 'dishWeight(dishState(), dishById("dish1"), false, 1, 214)');
  const wOff = ev(g, 'dishWeight(dishState(), dishById("dish2"), false, 1, 214)');
  ev(g, 'GAME.mut.dishes.setSeasonTag("dish1", ""); GAME.mut.dishes.setSeasonTag("dish2", "");');
  const wIn0 = ev(g, 'dishWeight(dishState(), dishById("dish1"), false, 1, 214)');
  const wOff0 = ev(g, 'dishWeight(dishState(), dishById("dish2"), false, 1, 214)');
  expect(wIn / wIn0).toBeCloseTo(1.18, 5);
  expect(wOff / wOff0).toBeCloseTo(0.88, 5);
  // 存冬季菜单 → 撤一道 → 一键换回
  expect(J(g, 'GAME.mut.dishes.seasonMenuSave("winter")').count).toBe(5);
  ev(g, 'dishRetire("dish5")');
  expect(ev(g, 'dishState().menu.length')).toBe(4);
  const r = J(g, 'GAME.mut.dishes.seasonRotate({})');
  expect(r.ok).toBe(true);
  expect(r.added.length).toBe(1);
  expect(ev(g, 'dishState().menu.length')).toBe(5);
  expect(ev(g, 'dishState().menu.indexOf("dish5") >= 0')).toBe(true);
  // 没存菜单时按季节标记自动轮换：夏菜撤下、冬菜请回
  const g2 = fresh();
  ev(g2, 'GAME.mut.dishes.setSeasonTag("dish2", "summer"); dishRetire("dish5"); GAME.mut.dishes.setSeasonTag("dish5", "winter");');
  const r2 = J(g2, 'GAME.mut.dishes.seasonRotate({})');
  expect(r2.ok).toBe(true);
  expect(ev(g2, 'dishState().menu.indexOf("dish2")')).toBe(-1);
  expect(ev(g2, 'dishState().menu.indexOf("dish5") >= 0')).toBe(true);
  // 什么都没标没存：拒绝零副作用
  const g3 = fresh();
  const before3 = snap(g3);
  expect(J(g3, 'GAME.mut.dishes.seasonRotate({})').ok).toBe(false);
  expect(snap(g3)).toBe(before3);
  // 换季提醒：推进到入春（2027-03-01 = 第 214+88 天）
  ev(g3, 'GAME.state.stores.list.forEach(s => s.todayCust = 100); dishDayTick(214 + 88);');
  expect(ev(g3, 'dishState().combo.seasonPending')).toBe('spring');
  expect(ev(g3, 'dishState().combo.lastSeason')).toBe('spring');
});

test('旧档自愈与界面：缺 combo 补齐、工作台四张卡、文案无系统词', () => {
  const g = fresh();
  ev(g, `var st = dishState(); delete st.combo; dishRestore();`);
  const c = J(g, 'dishState().combo');
  expect(c.combos).toEqual([]);
  expect(Object.keys(c.seasonMenus).sort()).toEqual(['autumn', 'spring', 'summer', 'winter']);
  // 坏记录修掉
  ev(g, `GAME.state.dishes.combo = { combos: [{ id: "x", items: [{ dishId: "dish1" }], price: -5 }, null], seasonMenus: { winter: ["dish1", 42] }, seq: "bad" };
    dishRestore();`);
  expect(J(g, 'dishState().combo.combos')).toEqual([]);
  expect(J(g, 'dishState().combo.seasonMenus.winter')).toEqual(['dish1']);
  const html = ev(g, 'dishWorkbenchHTML()');
  for (const t of ['菜单搭配', '价位摆得匀不匀', '套餐', '四季菜单']) expect(html).toContain(t);
  const panel = ev(g, 'dishPanelHTML()');
  for (const t of ['菜单搭配', '套餐', '四季菜单']) expect(panel).toContain(t);
  for (const bad of ['模型口径', '状态机', '权重', '系数', '归属', '管线', '指挥中心', '工作台皮肤', '内部模型']) {
    expect(html, bad).not.toContain(bad);
    expect(panel, bad).not.toContain(bad);
  }
  // 门店菜单卡摆套餐
  J(g, 'GAME.mut.dishes.comboCreate({ name: "招牌双拼", dishIds: ["dish1","dish2"] })');
  ev(g, 'GAME.state.stores.list[0].todayCust = 500;');
  const card = ev(g, 'dishStoreMenuHTML(GAME.state.stores.list[0])');
  expect(card).toContain('招牌双拼');
  expect(card).toContain('套餐省');
});
