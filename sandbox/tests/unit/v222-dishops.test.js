/* twin v2.22 · 单菜经营（sandbox/dish/dishes.js dishStoreOp*）深测。
 * 本店单独调价（±¥1/±10%/恢复全网价）、本店下架/重新上架、招牌每店至多
 * 一道、滞销 8 折 3 天清库存。后果链：本店价/招牌/折扣进该店销量归属与
 * 食材消耗、结账价进配方成本差额、招牌/折扣/下架/价位进 dishMenuFactor
 * 来客、招牌/折扣/价差进顾客打分。渲染与点击都在 dishes.js（手机端只
 * 加载 dishes.js 不加载 dish-ui.js，inline onclick 调 dishStoreOpClick）。 */
import { test, expect } from 'vitest';
import { ev } from './harness.js';
import { createGameWithNewMods } from './newmods-harness.js';

const INV = [
  ['五花肉（冷鲜）', '5,000 斤', '120 斤'], ['鸡蛋', '8,000 个', '300 个'],
  ['食用油（大豆）', '2,000 升', '60 升'], ['面粉（高筋）', '3,000 斤', '90 斤'],
  ['大米（东北）', '4,000 斤', '150 斤'], ['青菜（时令）', '2,000 斤', '200 斤'],
  ['辣椒（干）', '500 斤', '10 斤'], ['花椒', '200 斤', '4 斤'],
  ['鸡精/调味包', '6,000 包', '200 包'], ['冻品虾仁', '800 斤', '20 斤'],
];
function fresh() {
  const g = createGameWithNewMods();
  ev(g, 'seedTalent()'); ev(g, 'enrichEMP()');
  ev(g, 'GAME.state.inventory.items = ' + JSON.stringify(INV));
  ev(g, `(function(){
    GAME.state.stores.list = [
      { id: 1, name: '行无疆·广州1店', city: '广州', zone: '珠江新城', kind: '粤菜', health: 88, revenue: 9000, seats: 80, todayCust: 0 },
      { id: 2, name: '行无疆·客村店', city: '广州', zone: '客村商圈', kind: '快餐', health: 86, revenue: 7000, seats: 60, todayCust: 0 }
    ];
    GAME.state.money.cash = 500000;
  })()`);
  ev(g, 'dishState()');
  return g;
}
function J(g, code) { return JSON.parse(ev(g, `JSON.stringify(${code})`)); }
function snap(g) { return ev(g, 'JSON.stringify({ d: GAME.state.dishes, cash: GAME.state.money.cash })'); }
function alloc(g, storeId, paid) {
  return J(g, `dishAttributeStoreDay(dishState(), GAME.sel.storeById(${storeId}), ${paid || 1000}, GAME.state.time.day)`);
}
function entry(g, storeId, dishId) {
  return J(g, `(dishState().storeOps['${storeId}'] || {})['${dishId}'] || null`);
}

test('预检只读 + 点击取消零副作用；确认文案写清新价与只改本店', () => {
  const g = fresh();
  const before = snap(g);
  const pre = J(g, `dishStoreOpPreview(1, 'dish1', 'price+10')`); // dish1 全网价 ¥32
  expect(pre.ok).toBe(true);
  expect(pre.newBasePrice).toBe(35); // 32×1.1=35.2→35
  expect(pre.confirmText).toContain('¥32');
  expect(pre.confirmText).toContain('¥35');
  expect(pre.confirmText).toContain('只改这一家店');
  expect(snap(g)).toBe(before); // 预检不建记录
  // 点击但取消确认：零副作用
  ev(g, 'window.confirm = function(){ return false; }');
  const r = J(g, `(function(){ var el = { getAttribute: function(n){ return { 'data-dish-store': '1', 'data-dish-id': 'dish1', 'data-dish-op': 'price+10' }[n]; }, closest: function(){ return null; } };
    return dishStoreOpClick(el); })()`);
  expect(r.ok).toBe(false); expect(r.cancelled).toBe(true);
  expect(snap(g)).toBe(before);
});

test('本店调价按店隔离：本店销量与来客变、他店与全网价不变；恢复全网价', () => {
  const g = fresh();
  const base1 = alloc(g, 1), base2 = alloc(g, 2);
  expect(ev(g, 'dishMenuFactor(GAME.sel.storeById(1), 214)')).toBe(1);
  const r = J(g, `GAME.mut.dishes.storeOp(1, 'dish1', 'price+10')`);
  expect(r.ok).toBe(true); expect(r.price).toBe(35);
  expect(ev(g, `dishStorePriceOf(1, 'dish1')`)).toBe(35);
  expect(ev(g, `dishStorePriceOf(2, 'dish1')`)).toBe(32);
  expect(ev(g, `dishById('dish1').price`)).toBe(32);
  const after1 = alloc(g, 1), after2 = alloc(g, 2);
  expect(after1.dish1).toBeLessThan(base1.dish1); // 卖贵了点的人少
  expect(after2).toEqual(base2); // 他店分法逐份不变
  expect(ev(g, 'dishMenuFactor(GAME.sel.storeById(1), 214)')).toBeLessThan(1); // 整店价位高赶客
  expect(ev(g, 'dishMenuFactor(GAME.sel.storeById(2), 214)')).toBe(1);
  // ±¥1 与恢复
  expect(J(g, `dishStoreOpDo(1, 'dish1', 'price-1')`).price).toBe(34);
  expect(J(g, `dishStoreOpDo(1, 'dish1', 'price+1')`).price).toBe(35);
  expect(J(g, `dishStoreOpDo(1, 'dish1', 'price-reset')`).price).toBe(32);
  expect(entry(g, 1, 'dish1').price).toBeNull();
  expect(J(g, `dishStoreOpPreview(1, 'dish1', 'price-reset')`).ok).toBe(false);
});

test('调价边界与非法操作拒绝且零副作用', () => {
  const g = fresh();
  // 反复涨一成到全网价 200% 上限 ¥64 后再涨被拒
  for (let i = 0; i < 12; i++) ev(g, `dishStoreOpDo(1, 'dish1', 'price+10')`);
  expect(ev(g, `dishStorePriceOf(1, 'dish1')`)).toBe(64);
  const before = snap(g);
  expect(J(g, `dishStoreOpDo(1, 'dish1', 'price+1')`).ok).toBe(false);
  expect(J(g, `dishStoreOpDo(1, 'dish1', '乱来')`).ok).toBe(false);
  expect(J(g, `dishStoreOpDo(99, 'dish1', 'price+1')`).ok).toBe(false);
  expect(J(g, `dishStoreOpDo(1, 'dish999', 'price+1')`).ok).toBe(false);
  expect(snap(g)).toBe(before);
});

test('本店下架：不再售卖/不进前五、他店照常、招牌一并撤；重新上架恢复；最后一道不许下', () => {
  const g = fresh();
  ev(g, `dishStoreOpDo(1, 'dish1', 'hero')`);
  const pre = J(g, `dishStoreOpPreview(1, 'dish1', 'off')`);
  expect(pre.confirmText).toContain('招牌也一并撤下');
  expect(J(g, `dishStoreOpDo(1, 'dish1', 'off')`).ok).toBe(true);
  expect(entry(g, 1, 'dish1').hero).toBe(false);
  const a1 = alloc(g, 1), a2 = alloc(g, 2);
  expect(a1.dish1).toBeUndefined();
  expect(Object.values(a1).reduce((s, n) => s + n, 0)).toBe(1000); // 份数转给其他菜
  expect(a2.dish1).toBeGreaterThan(0);
  const html = ev(g, 'dishStoreMenuHTML(GAME.sel.storeById(1))');
  const topPart = html.split('本店其他菜品')[0];
  expect(topPart).not.toContain('招牌麻辣烫'); // 前五里没有它
  expect(html).toContain('本店已下架');
  expect(html).toContain('data-dish-op="on"');
  expect(ev(g, 'dishMenuFactor(GAME.sel.storeById(1), 214)')).toBeCloseTo(1 - 0.008, 6); // 少一道菜少来客
  // 重复下架拒绝；重新上架后回来
  expect(J(g, `dishStoreOpDo(1, 'dish1', 'off')`).ok).toBe(false);
  expect(J(g, `dishStoreOpDo(1, 'dish1', 'on')`).ok).toBe(true);
  expect(alloc(g, 1).dish1).toBeGreaterThan(0);
  // 下到只剩一道时最后一道拒绝
  ['dish1', 'dish2', 'dish3', 'dish4'].forEach(id => ev(g, `dishStoreOpDo(1, '${id}', 'off')`));
  const before = snap(g);
  const last = J(g, `dishStoreOpDo(1, 'dish5', 'off')`);
  expect(last.ok).toBe(false); expect(last.reason).toContain('只剩这一道');
  expect(snap(g)).toBe(before);
});

test('招牌每店至多一道：换招牌顶掉旧的，销量/来客/打分都真实变；撤下恢复', () => {
  const g = fresh();
  const base = alloc(g, 1);
  const ratingBase = ev(g, `_dishRatingFor(dishById('dish2'), GAME.sel.storeById(1), 214)`);
  expect(J(g, `dishStoreOpDo(1, 'dish1', 'hero')`).ok).toBe(true);
  const pre = J(g, `dishStoreOpPreview(1, 'dish2', 'hero')`);
  expect(pre.confirmText).toContain('招牌麻辣烫'); // 写清会被换下来
  expect(J(g, `dishStoreOpDo(1, 'dish2', 'hero')`).ok).toBe(true);
  expect(entry(g, 1, 'dish1').hero).toBe(false);
  expect(entry(g, 1, 'dish2').hero).toBe(true);
  expect(entry(g, 2, 'dish2')).toBeNull(); // 他店无招牌记录
  expect(alloc(g, 1).dish2).toBeGreaterThan(base.dish2);
  expect(ev(g, 'dishMenuFactor(GAME.sel.storeById(1), 214)')).toBeCloseTo(1.02, 6);
  expect(ev(g, 'dishMenuFactor(GAME.sel.storeById(2), 214)')).toBe(1);
  expect(ev(g, `_dishRatingFor(dishById('dish2'), GAME.sel.storeById(1), 214)`)).toBeCloseTo(ratingBase + 0.08, 6);
  expect(J(g, `dishStoreOpDo(1, 'dish2', 'hero')`).ok).toBe(false); // 已是招牌
  expect(J(g, `dishStoreOpDo(1, 'dish2', 'hero-off')`).ok).toBe(true);
  expect(ev(g, 'dishMenuFactor(GAME.sel.storeById(1), 214)')).toBe(1);
});

test('滞销 8 折：真实让利进结账对账、销量与库存消耗变、到期恢复、冷却拦截', () => {
  const g = fresh();
  const base = alloc(g, 1);
  const pre = J(g, `dishStoreOpPreview(1, 'dish5', 'promo')`); // dish5 全网价 ¥36
  expect(pre.ok).toBe(true);
  expect(pre.newPrice).toBe(29); // 36×0.8=28.8→29
  expect(pre.confirmText).toContain('8 折');
  expect(pre.confirmText).toContain('连打 3 天');
  expect(pre.confirmText).toContain('每卖一份少收 ¥7');
  expect(J(g, `dishStoreOpDo(1, 'dish5', 'promo')`).ok).toBe(true);
  expect(ev(g, `dishStorePriceOf(1, 'dish5')`)).toBe(29);
  expect(ev(g, `dishStorePriceOf(2, 'dish5')`)).toBe(36);
  expect(alloc(g, 1).dish5).toBeGreaterThan(base.dish5); // 便宜了点的人多
  expect(J(g, `dishStoreOpDo(1, 'dish5', 'promo')`).ok).toBe(false); // 折扣中重复点拒绝
  // 日结：本店 1000 份结账，折扣少收与本店进账逐分对账，食材真消耗
  ev(g, `GAME.state.time.day = 215; GAME.state.stores.list[0].todayCust = 1000; GAME.state.stores.list[1].todayCust = 0; dishDayTick(215);`);
  const e = entry(g, 1, 'dish5');
  expect(e.promoSold).toBeGreaterThan(0);
  expect(e.promoGiven).toBe(e.promoSold * 7);
  expect(e.revStore).toBe(e.soldStore * 29);
  expect(ev(g, `dishState().stockUse['青菜（时令）'] || 0`)).toBeGreaterThan(0);
  expect(ev(g, 'dishTakeFoodDeltaC(1)')).not.toBe(0); // 配方成本差额已并账待取
  // 到期（214+2=216 结束）恢复原价，冷却 3 天内拒绝，满后可再打
  ev(g, 'GAME.state.time.day = 217');
  expect(ev(g, `dishStorePriceOf(1, 'dish5')`)).toBe(36);
  const cd = J(g, `dishStoreOpPreview(1, 'dish5', 'promo')`);
  expect(cd.ok).toBe(false); expect(cd.reason).toContain('隔 3 天');
  ev(g, 'GAME.state.time.day = 220');
  expect(J(g, `dishStoreOpDo(1, 'dish5', 'promo')`).ok).toBe(true);
  expect(entry(g, 1, 'dish5').promoRuns).toBe(2);
});

test('本店价进日结对账：涨价店按新价记进账，他店无记录不受影响', () => {
  const g = fresh();
  ev(g, `dishStoreOpDo(1, 'dish2', 'price+10')`); // ¥28→¥31
  expect(ev(g, `dishStorePriceOf(1, 'dish2')`)).toBe(31);
  ev(g, `GAME.state.time.day = 215; GAME.state.stores.list[0].todayCust = 800; GAME.state.stores.list[1].todayCust = 800; dishDayTick(215);`);
  const e = entry(g, 1, 'dish2');
  expect(e.soldStore).toBeGreaterThan(0);
  expect(e.revStore).toBe(e.soldStore * 31);
  expect(entry(g, 2, 'dish2')).toBeNull();
});

test('存档往返与旧档自愈：缺 storeOps 补齐、坏记录修好、招牌唯一恢复', () => {
  const g = fresh();
  ev(g, `dishStoreOpDo(1, 'dish1', 'price+1'); dishStoreOpDo(1, 'dish2', 'hero'); dishStoreOpDo(1, 'dish3', 'promo');`);
  // JSON 往返（存档格式仍 1，storeOps 随 dishes 域走）
  ev(g, 'GAME.state.dishes = JSON.parse(JSON.stringify(GAME.state.dishes)); dishRestore();');
  expect(ev(g, `dishStorePriceOf(1, 'dish1')`)).toBe(33);
  expect(entry(g, 1, 'dish2').hero).toBe(true);
  expect(ev(g, `dishStorePriceOf(1, 'dish3')`)).toBe(19); // ¥24×0.8=19.2→19
  // 旧档：整域没有 storeOps
  ev(g, `(function(){ var c = JSON.parse(JSON.stringify(GAME.state.dishes)); delete c.storeOps; GAME.state.dishes = c; dishRestore(); })()`);
  expect(J(g, 'dishState().storeOps')).toEqual({});
  expect(ev(g, `dishStorePriceOf(1, 'dish1')`)).toBe(32);
  expect(J(g, `dishStoreOpDo(1, 'dish1', 'hero')`).ok).toBe(true); // 自愈后照常经营
  // 坏记录：双招牌 + 下架招牌 + 坏价
  ev(g, `(function(){ var c = JSON.parse(JSON.stringify(GAME.state.dishes));
    c.storeOps = { '1': { dish1: { hero: true, price: '贵' }, dish2: { hero: true }, dish3: { hero: true, off: true }, dish4: '坏' } };
    GAME.state.dishes = c; dishRestore(); })()`);
  const heroes = J(g, `Object.keys(dishState().storeOps['1']).filter(function(id){ return dishState().storeOps['1'][id].hero; })`);
  expect(heroes).toEqual(['dish1']);
  expect(entry(g, 1, 'dish1').price).toBeNull();
  expect(entry(g, 1, 'dish4')).toBeNull();
});

test('菜单卡按钮齐全且处理函数在 dishes.js 内（手机端同路），文案无禁词', () => {
  const g = fresh();
  const html = ev(g, 'dishStoreMenuHTML(GAME.sel.storeById(1))');
  for (const op of ['price-1', 'price+1', 'price-10', 'price+10', 'hero', 'promo', 'off']) {
    expect(html, op).toContain(`data-dish-op="${op}"`);
  }
  expect(html).toContain('onclick="dishStoreOpClick(this)"');
  expect(html).toContain('data-dish-store-menu="1"');
  expect(html).toContain('去研发新菜');
  expect(ev(g, 'typeof dishStoreOpClick')).toBe('function');
  for (const w of ['状态机', '权重', '系数', '归属', '管线', '模型口径', '指挥中心', '工作台皮肤', 'Agent', '模拟', '效用', '客层', '系统']) {
    expect(html, '禁词：' + w).not.toContain(w);
  }
  // 确认后点击就地刷新本卡（容器 outerHTML 被新卡替换）
  ev(g, 'window.confirm = function(){ return true; }');
  const refreshed = ev(g, `(function(){ var box = { outerHTML: '' };
    var el = { getAttribute: function(n){ return { 'data-dish-store': '1', 'data-dish-id': 'dish1', 'data-dish-op': 'hero' }[n]; },
      closest: function(){ return box; } };
    var r = dishStoreOpClick(el);
    return r.ok && box.outerHTML.indexOf('本店招牌') >= 0; })()`);
  expect(refreshed).toBe(true);
});
