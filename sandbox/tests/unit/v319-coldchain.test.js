/* twin v3.19 B组 · 中央厨房日配冷链容积率与损耗耦合（delivery-center.js）：
 * 按各店订货量 / 菜单半成品品类 / 卫星厨房备货算日配体积与装载率，
 * 超容自动分车真扣额外运费过大事聚合门，装得太满温控损耗只经
 * 食材损耗钱一处传导封顶，装载率过低拼车省钱明说；老板定发车
 * 档（拼车省钱 / 准时优先默认 / 满载直达）真实动作后果，开局
 * 默认档零变化、只读不落键、坏数据清洗、存档格式仍为 1。 */
import { test, expect } from 'vitest';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createGame, ev } from './harness.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const load = (g, f) => runInContext(fs.readFileSync(path.join(SB, f), 'utf8'), g, { filename: f });
function newGame() {
  const g = createGame();
  load(g, 'geobase.js'); load(g, 'delivery.js'); load(g, 'kitchen/kitchen.js'); load(g, 'delivery-center.js');
  ev(g, 'GAME.mut.money.borrowOp385(3000000); seedTalent();');
  return g;
}
const cash = g => ev(g, 'GAME.state.money.cash');
function J(g, code) { return JSON.parse(ev(g, `JSON.stringify(${code})`)); }
function snap(g) {
  return J(g, `({ cash: GAME.state.money.cash,
    cc: (GAME.state.delivery && GAME.state.delivery.coldChainLoad) || null,
    sd: (GAME.state.delivery && GAME.state.delivery.storeDispatch) || null,
    health: GAME.state.stores.list.map(s => s.health) })`);
}
/* n 家近店 + 一座投产中央厨房（同 v3.14 场景）。 */
function kitchenGame(nStores) {
  const g = newGame();
  ev(g, `GAME.state.stores.list.length = 0;
    for (let i = 1; i <= ${nStores}; i++) GAME.state.stores.list.push({ id: i, name: '行无疆·广州' + i + '店', city: '广州', health: 80, rating: 4.3, revenue: 5000, lat: 22.94 + i * 0.01, lng: 113.36 + i * 0.01 });
    kitchenState().kitchens.push({ id: 'kT', name: '行无疆中央厨房·广州番禺厂', city: '广州', parkId: 'panyu',
      rentMonthly: 112000, area: 4000, capacityPerDay: 9000, shifts: 1, radiusKm: 150,
      lat: 22.940, lng: 113.360, state: '投产', projectId: null, approvalId: null, approvalStatus: '已批准',
      proposeDay: 214, buildStartDay: 214, buildEndDay: 214, buildDaysDone: 55, buildDays: 55,
      buildBudget: 2200000, buildPaid: 2200000, openDay: 214, lastRentDay: 214, fleetMode: null, franchiseReservePct: 0 });`);
  return g;
}
/* 用菜单销量定各店订货量：每道菜配方一段半成品，预处理占比为 1，
 * 单店订货 = 总销量 / 店数；skuCount 道菜即多少种半成品品类。 */
function setMenu(g, totalSold, skuCount) {
  ev(g, `GAME.state.dishes = { library: [], menu: [] };
    for (let i = 0; i < ${skuCount}; i++) {
      GAME.state.dishes.library.push({ id: 'd' + i, name: '菜' + i,
        soldToday: Math.round(${totalSold} / ${skuCount}),
        recipe: [{ pre: 'semi-' + i }] });
      GAME.state.dishes.menu.push('d' + i);
    }`);
}

test('开局零变化：没中央厨房看装载卡不落键不动账，默认档准时优先，结算被拒零副作用', () => {
  const g = newGame();
  const before = snap(g);
  const v = J(g, 'dlvColdChainView()');
  expect(v.strategy).toBe('准时优先');
  expect(v.tripCount).toBe(0);
  expect(v.net).toBe(0);
  const html = ev(g, 'dlvColdChainHTML()');
  expect(html).toContain('冷链车装载');
  expect(html).toContain('拼车省钱');
  expect(html).toContain('满载直达');
  expect(J(g, 'dlvColdChainDailySettle(null, {})').ok).toBe(false);
  expect(J(g, `dlvColdChainSetStrategy('准时优先')`).already).toBe(true);
  expect(J(g, `dlvColdChainSetStrategy('乱来档')`).ok).toBe(false);
  expect(snap(g)).toEqual(before);
  expect(ev(g, 'GAME.state.delivery && GAME.state.delivery.coldChainLoad')).toBeFalsy();
});

test('常规装载默认档零变化：3 店订货装载率在合适带，结算不多扣一分不落键', () => {
  const g = kitchenGame(3);
  const before = snap(g);
  const v = J(g, 'dlvColdChainView()');
  expect(v.tripCount).toBeGreaterThan(0);
  expect(v.demand).toBe(1950); // 3 店 × 650 份兜底订货
  expect(v.skuCount).toBe(6); // 半成品目录六品类
  expect(v.avgLoad).toBeGreaterThan(0.4);
  expect(v.avgLoad).toBeLessThan(0.88);
  expect(v.extraVehicles).toBe(0);
  expect(v.lossMoney).toBe(0);
  expect(v.net).toBe(0);
  const r = J(g, 'dlvColdChainDailySettle(null, {})');
  expect(r.ok).toBe(true);
  expect(r.zero).toBe(true);
  expect(snap(g)).toEqual(before); // 只看与零额结算都不落键
});

test('体积按订货量、品类丰富度、卫星厨房备货三处涨：品类越多周转箱越占地，暗厨备货搭车', () => {
  const g = kitchenGame(3);
  const base = J(g, 'dlvColdChainView()');
  setMenu(g, 0, 12); // 无销量订货走兜底，品类从 6 种涨到 12 种
  const rich = J(g, 'dlvColdChainView()');
  expect(rich.skuCount).toBe(12);
  expect(rich.demand).toBe(base.demand);
  expect(rich.totalM3).toBeGreaterThan(base.totalM3);
  ev(g, `GAME.state.cross = GAME.state.cross || {};
    GAME.state.cross.satKitchen = { v: 1, seq: 1, list: [
      { id: 'sat-1', city: '广州', area: '天河', status: '营业中', areaSqm: 40, anchorId: 1, anchorName: '行无疆·广州1店' },
      { id: 'sat-2', city: '广州', area: '越秀', status: '已关停', areaSqm: 40, anchorId: 2 }] };`);
  const dark = J(g, 'dlvColdChainView()');
  expect(dark.darkKitchens).toBe(1); // 关停的不备货
  expect(dark.darkPortions).toBe(180); // 40㎡ × 4.5 份
  expect(dark.totalM3).toBeGreaterThan(rich.totalM3);
  expect(ev(g, 'GAME.state.delivery && GAME.state.delivery.coldChainLoad')).toBeFalsy(); // 全程只读
});

test('超容自动分车真扣额外运费，装得太满损耗只走食材损耗钱一处，健康不动，重复结不重复扣', () => {
  const g = kitchenGame(3);
  setMenu(g, 21000, 6); // 单店订 7000 份，分车后每辆仍装得太满
  const v = J(g, 'dlvColdChainView()');
  expect(v.extraVehicles).toBeGreaterThan(0);
  expect(v.extraFee).toBeGreaterThan(0);
  expect(v.lossMoney).toBeGreaterThan(0); // 分车后每辆仍装得太满
  expect(v.net).toBe(v.extraFee + v.lossMoney);
  const cash0 = cash(g);
  const health0 = J(g, 'GAME.state.stores.list.map(s => s.health)');
  const r = J(g, 'dlvColdChainDailySettle(null, {})');
  expect(r.ok).toBe(true);
  expect(cash(g)).toBe(cash0 - r.net); // 净额一笔真扣
  expect(J(g, 'GAME.state.stores.list.map(s => s.health)')).toEqual(health0); // 单一出口：不动健康
  expect(r.msg).toContain('分');
  expect(r.msg).toContain('温控损耗');
  const before = snap(g);
  const again = J(g, 'dlvColdChainDailySettle(null, {})');
  expect(again.already).toBe(true);
  expect(snap(g)).toEqual(before);
  // 换档后今日不重结，新档明日生效
  expect(J(g, `dlvColdChainSetStrategy('拼车省钱')`).settledToday).toBe(true);
  expect(J(g, 'dlvColdChainDailySettle(null, {})').already).toBe(true);
  expect(cash(g)).toBe(before.cash);
});

test('装载账过大额聚合门：被拦零副作用，老板确认后才扣；现金不够整笔不结', () => {
  const g = kitchenGame(3);
  setMenu(g, 15000, 6);
  ev(g, `governanceMajorExecuteGate = function (kind, cost, opts) {
    if (!(opts && opts.founderConfirmed)) return { ok: false, needFounderConfirm: true, founderMustDecide: true, blockedBy: ['founder'], reason: '这件大事须你亲手拍板' };
    return null;
  };`);
  const before = snap(g);
  const blocked = J(g, 'dlvColdChainDailySettle(null, {})');
  expect(blocked.ok).toBe(false);
  expect(blocked.needFounderConfirm).toBe(true);
  expect(blocked.cost).toBeGreaterThan(0);
  expect(snap(g)).toEqual(before); // 一分没动、不留记录
  const cash0 = cash(g);
  const ok = J(g, 'dlvColdChainDailySettle(null, { founderConfirmed: true })');
  expect(ok.ok).toBe(true);
  expect(cash(g)).toBe(cash0 - ok.net);

  const g2 = kitchenGame(3);
  setMenu(g2, 15000, 6);
  ev(g2, 'GAME.state.money.cash = 10');
  const before2 = snap(g2);
  const poor = J(g2, 'dlvColdChainDailySettle(null, {})');
  expect(poor.ok).toBe(false);
  expect(poor.reason).toBe('cash');
  expect(snap(g2)).toEqual(before2);
});

test('装载率过低拼车省钱明说：默认档只报可省不真省，拼车档串车省运费冲回现金', () => {
  const g = kitchenGame(8);
  setMenu(g, 1600, 6); // 单店订 200 份，两趟车都装得太空
  const v = J(g, 'dlvColdChainView()');
  expect(v.tripCount).toBeGreaterThanOrEqual(2);
  expect(v.lowTrips).toBeGreaterThanOrEqual(2);
  expect(v.mergeOpportunity).toBeGreaterThan(0); // 明说能省多少
  expect(v.saving).toBe(0); // 默认档不真省
  const zero = J(g, 'dlvColdChainDailySettle(null, {})');
  expect(zero.zero).toBe(true);
  expect(zero.msg).toContain('拼车省钱');
  expect(zero.msg).toContain('能省');
  const set = J(g, `dlvColdChainSetStrategy('拼车省钱')`);
  expect(set.ok).toBe(true);
  const v2 = J(g, 'dlvColdChainView()');
  expect(v2.mergedTrips).toBeGreaterThan(0);
  expect(v2.saving).toBeGreaterThan(0);
  expect(v2.net).toBeLessThan(0);
  const cash0 = cash(g);
  const r = J(g, 'dlvColdChainDailySettle(null, {})');
  expect(r.ok).toBe(true);
  expect(cash(g)).toBe(cash0 - r.net); // 省下的冲回现金
  expect(r.msg).toContain('拼车省下运费');
});

test('满载直达档：分车更早、损耗更少，与默认档对照明说；定档落键且可定回', () => {
  const g = kitchenGame(3);
  setMenu(g, 21000, 6);
  const v = J(g, 'dlvColdChainView()');
  const full = v.options.find(o => o.strategy === '满载直达');
  const ontime = v.options.find(o => o.strategy === '准时优先');
  const merge = v.options.find(o => o.strategy === '拼车省钱');
  expect(full.extraVehicles).toBeGreaterThanOrEqual(ontime.extraVehicles);
  expect(full.lossMoney).toBeLessThanOrEqual(ontime.lossMoney);
  expect(merge.lossMoney).toBeGreaterThanOrEqual(ontime.lossMoney); // 拼车装得满损耗门槛更低
  expect(J(g, `dlvColdChainSetStrategy('满载直达')`).ok).toBe(true);
  expect(ev(g, 'dlvColdChainStrategy()')).toBe('满载直达');
  expect(ev(g, 'GAME.state.delivery.coldChainLoad.strategy')).toBe('满载直达');
  const cash0 = cash(g);
  const r = J(g, 'dlvColdChainDailySettle(null, {})');
  expect(r.ok).toBe(true);
  expect(r.record.strategy).toBe('满载直达');
  expect(cash(g)).toBe(cash0 - r.net);
  expect(J(g, `dlvColdChainSetStrategy('准时优先')`).ok).toBe(true);
  expect(ev(g, 'dlvColdChainStrategy()')).toBe('准时优先');
});

test('损耗与分车费双封顶：订货再大损耗钱不超每日封顶，分车费不超封顶', () => {
  const g = kitchenGame(8);
  setMenu(g, 400000, 12);
  const v = J(g, 'dlvColdChainView()');
  expect(v.lossMoney).toBeLessThanOrEqual(3000);
  expect(v.extraFee).toBeLessThanOrEqual(6000);
  v.vehicles.forEach(x => expect(x.lossRate).toBeLessThanOrEqual(0.05));
  const cash0 = cash(g);
  const r = J(g, 'dlvColdChainDailySettle(null, {})');
  expect(r.ok).toBe(true);
  expect(cash(g)).toBe(cash0 - r.net);
});

test('日结钩子：dlvColdChainTick 与结算同一处，非今日车次拒绝零副作用', () => {
  const g = kitchenGame(3);
  setMenu(g, 15000, 6);
  const before = snap(g);
  expect(J(g, 'dlvColdChainTick(999, {})').ok).toBe(false);
  expect(snap(g)).toEqual(before);
  const day = ev(g, 'GAME.state.time.day');
  const r = J(g, `dlvColdChainTick(${day}, {})`);
  expect(r.ok).toBe(true);
  expect(r.net).toBeGreaterThan(0);
  expect(J(g, `dlvColdChainDailySettle(${day}, {})`).already).toBe(true);
});

test('坏档清洗：原型键与天文数收回界内，旧档无这一格照常算装载', () => {
  const g = kitchenGame(3);
  ev(g, `delivState().coldChainLoad = JSON.parse(JSON.stringify({
    strategy: '乱来档', seq: 1e12,
    records: [{ day: 214, strategy: '拼车省钱', extraFee: 1e12, lossMoney: 1e12, saving: 1e12, net: 1e12 },
              { day: 214, strategy: '满载直达', net: 5 },
              { day: -3, net: 5 }, 'junk', null],
    '__proto__': { polluted: true } }));`);
  const v = J(g, 'dlvColdChainView()');
  expect(ev(g, '({}).polluted')).toBeUndefined();
  expect(v.strategy).toBe('准时优先'); // 坏档位收回默认
  const cc = J(g, 'GAME.state.delivery.coldChainLoad');
  expect(cc.records.length).toBe(1); // 同日只留一笔
  expect(cc.records[0].extraFee).toBeLessThanOrEqual(6000);
  expect(cc.records[0].lossMoney).toBeLessThanOrEqual(3000);
  expect(cc.records[0].saving).toBeLessThanOrEqual(2500);
  expect(v.settled).toBeTruthy(); // 今日已结记录认清洗后的
  ev(g, 'delete GAME.state.delivery.coldChainLoad');
  expect(J(g, 'dlvColdChainView()').tripCount).toBeGreaterThan(0); // 旧档懒种子
  ev(g, `delivState().coldChainLoad = 'junk';`);
  expect(ev(g, 'dlvColdChainStrategy()')).toBe('准时优先');
  expect(J(g, `dlvColdChainSetStrategy('拼车省钱')`).ok).toBe(true); // 坏格被新账替换
});

test('界面：装载卡有容积条损耗预估三档选择器，文案无实现词无裸天数，配送中心首页挂卡', () => {
  const g = kitchenGame(8);
  setMenu(g, 1600, 6);
  const html = ev(g, 'dlvColdChainHTML()');
  ['冷链车装载', '装载率', '损耗预估', '拼车省钱', '准时优先', '满载直达',
   '立方米', '装得太空', '结今日装载账', '中央厨房日结']
    .forEach(t => expect(html).toContain(t));
  ['引擎', '模型', '状态机', '工作台', '口径', 'LLM', 'coldChainLoad', '容积率模型']
    .forEach(w => expect(html).not.toContain(w));
  expect(html).not.toMatch(/第\s*\d+\s*天/);
  expect(html).toMatch(/\d{4}年\d{1,2}月\d{1,2}日/);
  ev(g, `GAME.state.uiHtml = '';
    dlvCenterHome({ querySelectorAll: function () { return []; }, querySelector: function () { return null; },
      set innerHTML(v) { GAME.state.uiHtml = v; }, get innerHTML() { return GAME.state.uiHtml; } },
      null, { name: '配送管理中心', mods: [], proj: [] });`);
  expect(ev(g, 'GAME.state.uiHtml')).toContain('冷链车装载 · 今日日配');
  expect(ev(g, 'GAME.state.uiHtml')).toContain('中央厨房到门店 · 今日车次');
});
