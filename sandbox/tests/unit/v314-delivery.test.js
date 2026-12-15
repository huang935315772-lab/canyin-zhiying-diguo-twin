/* twin v3.14 · 中央厨房到门店配送调度签收闭环（delivery-center.js）：
 * 今日车次读中央厨房既有排班、门店签收量温度点短少、超温降级/
 * 整批拒收、索赔冲账、增派补送真扣过大事门；日常运费只在中央
 * 厨房日结扣一处，这里不双计；因果只经门店健康一处封顶。 */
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
  return J(g, `({ cash: GAME.state.money.cash, sd: (GAME.state.delivery && GAME.state.delivery.storeDispatch) || null,
    health: GAME.state.stores.list.map(s => s.health) })`);
}
/* 一座投产中央厨房 + 近店若干；far=true 时加一家远店（迟到/缺货）。 */
function kitchenGame(far) {
  const g = newGame();
  ev(g, `GAME.state.stores.list.length = 0;
    for (let i = 1; i <= 3; i++) GAME.state.stores.list.push({ id: i, name: '行无疆·广州' + i + '店', city: '广州', health: 80, rating: 4.3, revenue: 5000, lat: 22.94 + i * 0.01, lng: 113.36 + i * 0.01 });
    ${far ? `GAME.state.stores.list.push({ id: 9, name: '行无疆·远郊店', city: '广州', health: 80, rating: 4.3, revenue: 5000, lat: 23.85, lng: 113.36 });` : ''}
    kitchenState().kitchens.push({ id: 'kT', name: '行无疆中央厨房·广州番禺厂', city: '广州', parkId: 'panyu',
      rentMonthly: 112000, area: 4000, capacityPerDay: 9000, shifts: 1, radiusKm: 150,
      lat: 22.940, lng: 113.360, state: '投产', projectId: null, approvalId: null, approvalStatus: '已批准',
      proposeDay: 214, buildStartDay: 214, buildEndDay: 214, buildDaysDone: 55, buildDays: 55,
      buildBudget: 2200000, buildPaid: 2200000, openDay: 214, lastRentDay: 214, fleetMode: null, franchiseReservePct: 0 });`);
  return g;
}
function firstStop(g) {
  const v = J(g, 'dlvStoreDispatchView()');
  return { view: v, trip: v.trips[0], stop: v.trips[0].stops[0] };
}

test('开局零变化：没中央厨房看调度卡不落键不动账，确认发车被拒零副作用', () => {
  const g = newGame();
  const before = snap(g);
  const v = J(g, 'dlvStoreDispatchView()');
  expect(v.hasKitchen).toBe(false);
  expect(v.tripCount).toBe(0);
  const html = ev(g, 'dlvStoreDispatchHTML()');
  expect(html).toContain('今日车次');
  expect(html).toContain('还没有投产的中央厨房');
  expect(J(g, 'dlvStoreDispatchConfirm()').ok).toBe(false);
  expect(J(g, `dlvStoreDispatchSign('x', 1, {})`).ok).toBe(false);
  expect(J(g, `dlvStoreDispatchExtra(1, {})`).ok).toBe(false);
  expect(snap(g)).toEqual(before);
  expect(ev(g, 'GAME.state.delivery && GAME.state.delivery.storeDispatch')).toBeFalsy();
});

test('今日车次预览只读：按订货量距离时窗排车，司机调度读真实编制，不落键不扣钱', () => {
  const g = kitchenGame(false);
  const before = snap(g);
  const v = J(g, 'dlvStoreDispatchView()');
  expect(v.hasKitchen).toBe(true);
  expect(v.tripCount).toBeGreaterThan(0);
  expect(v.confirmed).toBe(false);
  expect(v.pendingSign).toBe(3);
  expect(v.freight).toBeGreaterThan(0);
  const t = v.trips[0];
  expect(t.dueMin).toBe(540); // 9:00 前到店备午市
  expect(t.stops[0].demand).toBeGreaterThan(0);
  expect(t.driver.length).toBeGreaterThan(0); // 供应链中心冷链/物流调度在册名单
  expect(t.dispatcher.length).toBeGreaterThan(0); // 配送管理中心调度在册名单
  expect(v.driverSeats).toBeGreaterThan(0);
  expect(snap(g)).toEqual(before);
});

test('确认发车不另扣运费、重复确认不重复建单；签收足量准时健康只走一处', () => {
  const g = kitchenGame(false);
  const cash0 = cash(g);
  const r = J(g, 'dlvStoreDispatchConfirm()');
  expect(r.ok).toBe(true);
  expect(cash(g)).toBe(cash0); // 运费随中央厨房日结，这里不双计
  const again = J(g, 'dlvStoreDispatchConfirm()');
  expect(again.already).toBe(true);
  expect(J(g, 'dlvStoreDispatchView()').tripCount).toBe(r.trips);
  const { trip, stop } = firstStop(g);
  const health0 = ev(g, `GAME.state.stores.list.find(s => s.id === ${stop.storeId}).health`);
  const sign = J(g, `dlvStoreDispatchSign('${trip.id}', ${stop.storeId}, {})`);
  expect(sign.ok).toBe(true);
  expect(sign.accepted).toBe(stop.demand);
  expect(sign.onTime).toBe(true);
  expect(cash(g)).toBe(cash0); // 签收不扣钱
  expect(ev(g, `GAME.state.stores.list.find(s => s.id === ${stop.storeId}).health`)).toBe(health0 + 1);
  const before = snap(g);
  expect(J(g, `dlvStoreDispatchSign('${trip.id}', ${stop.storeId}, {})`).ok).toBe(false); // 重复签拒绝
  expect(snap(g)).toEqual(before);
});

test('签收短少破损登记索赔、冲账进钱只冲一次，金额封顶在货值内', () => {
  const g = kitchenGame(false);
  ev(g, 'dlvStoreDispatchConfirm()');
  const { trip, stop } = firstStop(g);
  const sign = J(g, `dlvStoreDispatchSign('${trip.id}', ${stop.storeId}, { shortQty: 10, damagedQty: 5 })`);
  expect(sign.ok).toBe(true);
  expect(sign.claimQty).toBe(15);
  expect(sign.accepted).toBe(stop.demand - 15);
  expect(sign.claimAmount).toBeGreaterThan(0);
  expect(sign.claimAmount).toBeLessThanOrEqual(6000);
  const cash0 = cash(g);
  const claim = J(g, `dlvStoreDispatchClaim('${sign.claimId}')`);
  expect(claim.ok).toBe(true);
  expect(cash(g)).toBe(cash0 + claim.amount); // 第三方承运赔回，冲掉已付损耗
  const before = snap(g);
  expect(J(g, `dlvStoreDispatchClaim('${sign.claimId}')`).ok).toBe(false);
  expect(J(g, `dlvStoreDispatchClaim('__proto__')`).ok).toBe(false);
  expect(snap(g)).toEqual(before);
  expect(ev(g, '({}).polluted')).toBeUndefined();
});

test('冷链温度：超温降级登记索赔，严重超温整批拒收不上桌', () => {
  const g = kitchenGame(false);
  ev(g, 'dlvStoreDispatchConfirm()');
  const v = J(g, 'dlvStoreDispatchView()');
  const stops = v.trips.flatMap(t => t.stops.map(s => ({ trip: t, stop: s })));
  const warm = J(g, `dlvStoreDispatchSign('${stops[0].trip.id}', ${stops[0].stop.storeId}, { tempC: 10 })`);
  expect(warm.ok).toBe(true);
  expect(warm.rejected).toBe(false);
  expect(warm.claimQty).toBe(Math.round(stops[0].stop.demand * 0.1)); // 高 2℃ 降级一成
  expect(warm.accepted).toBe(stops[0].stop.demand - warm.claimQty);
  const hot = J(g, `dlvStoreDispatchSign('${stops[1].trip.id}', ${stops[1].stop.storeId}, { tempC: 13.5 })`);
  expect(hot.rejected).toBe(true);
  expect(hot.accepted).toBe(0);
  expect(hot.claimQty).toBe(stops[1].stop.demand);
  const view = J(g, 'dlvStoreDispatchView()');
  expect(view.anomalies.join('')).toContain('整批拒收');
  expect(view.claims.length).toBe(2);
});

test('增派补送：远店迟到真扣补送费并赶回时窗，重复增派与无须增派拒绝零副作用', () => {
  const g = kitchenGame(true);
  ev(g, 'dlvStoreDispatchConfirm()');
  const v = J(g, 'dlvStoreDispatchView()');
  const far = v.lateStores.find(x => x.storeId === 9);
  expect(far).toBeTruthy();
  expect(far.fee).toBeGreaterThan(260);
  expect(far.fee).toBeLessThanOrEqual(2400);
  const cash0 = cash(g);
  const r = J(g, 'dlvStoreDispatchExtra(9, {})');
  expect(r.ok).toBe(true);
  expect(cash(g)).toBe(cash0 - r.fee);
  const stop = J(g, 'dlvStoreDispatchView()').trips.flatMap(t => t.stops).find(s => s.storeId === 9);
  expect(stop.lateMin).toBe(0);
  expect(stop.stockoutPortions).toBe(0);
  const before = snap(g);
  expect(J(g, 'dlvStoreDispatchExtra(9, {})').ok).toBe(false);
  expect(J(g, 'dlvStoreDispatchExtra(1, {})').ok).toBe(false); // 近店按时足量不用增派
  expect(snap(g)).toEqual(before);
});

test('增派补送过大事聚合门：被拦零副作用，老板确认后才扣钱派车', () => {
  const g = kitchenGame(true);
  ev(g, 'dlvStoreDispatchConfirm()');
  ev(g, `governanceMajorExecuteGate = function (kind, cost, opts) {
    if (!(opts && opts.founderConfirmed)) return { ok: false, needFounderConfirm: true, founderMustDecide: true, blockedBy: ['founder'], reason: '这件大事须你亲手拍板' };
    return null;
  };`);
  const before = snap(g);
  const blocked = J(g, 'dlvStoreDispatchExtra(9, {})');
  expect(blocked.ok).toBe(false);
  expect(blocked.needFounderConfirm).toBe(true);
  expect(blocked.cost).toBeGreaterThan(0);
  expect(snap(g)).toEqual(before);
  const cash0 = cash(g);
  const ok = J(g, 'dlvStoreDispatchExtra(9, { founderConfirmed: true })');
  expect(ok.ok).toBe(true);
  expect(cash(g)).toBe(cash0 - ok.fee);
});

test('现金不够增派拒绝零副作用；拒收后增派补回整批且索赔自动取消防双得', () => {
  const g = kitchenGame(false);
  ev(g, 'dlvStoreDispatchConfirm()');
  const { trip, stop } = firstStop(g);
  const sign = J(g, `dlvStoreDispatchSign('${trip.id}', ${stop.storeId}, { tempC: 14 })`);
  expect(sign.rejected).toBe(true);
  ev(g, 'GAME.state.money.cash = 10');
  const before = snap(g);
  expect(J(g, `dlvStoreDispatchExtra(${stop.storeId}, {})`).ok).toBe(false);
  expect(snap(g)).toEqual(before);
  ev(g, 'GAME.mut.money.borrowOp385(100000)');
  const cash0 = cash(g);
  const extra = J(g, `dlvStoreDispatchExtra(${stop.storeId}, {})`);
  expect(extra.ok).toBe(true);
  expect(extra.restored).toBe(stop.demand);
  expect(cash(g)).toBe(cash0 - extra.fee);
  const view = J(g, 'dlvStoreDispatchView()');
  expect(view.claims.length).toBe(0); // 货补上了不再赔钱
  expect(J(g, `dlvStoreDispatchClaim('${sign.claimId}')`).ok).toBe(false);
});

test('因果封顶：同一店一天签收加增派健康净变化不超过 2 分，迟到拒收只扣一处', () => {
  const g = kitchenGame(true);
  ev(g, 'dlvStoreDispatchConfirm()');
  const health0 = ev(g, 'GAME.state.stores.list.find(s => s.id === 9).health');
  const v = J(g, 'dlvStoreDispatchView()');
  const farTrip = v.trips.find(t => t.stops.some(s => s.storeId === 9));
  const sign = J(g, `dlvStoreDispatchSign('${farTrip.id}', 9, { tempC: 14 })`); // 拒收扣 1
  expect(sign.healthDelta).toBe(-1);
  const extra = J(g, 'dlvStoreDispatchExtra(9, {})'); // 补送补 1
  expect(extra.healthDelta).toBe(1);
  const health = ev(g, 'GAME.state.stores.list.find(s => s.id === 9).health');
  expect(Math.abs(health - health0)).toBeLessThanOrEqual(2);
  expect(health).toBe(health0);
  // 准时率只认已签收站
  const view = J(g, 'dlvStoreDispatchView()');
  expect(view.signedStops).toBe(1);
  expect(view.onTimeRate).toBe(0); // 远店迟到签收
});

test('坏档清洗：原型键与天文数收回界内，旧档无这一格照常排车', () => {
  const g = kitchenGame(false);
  ev(g, `delivState().storeDispatch = JSON.parse(JSON.stringify({
    seq: 1e12,
    trips: [{ id: '__proto__', day: 214, stops: [{ storeId: 1, demand: 10 }] },
            { id: 'SD-bad', day: 1e12, kitchenName: 'x', routeNo: 99, departMin: 99999, dueMin: -5,
              mode: '乱来', tempC: 999, freight: 1e12,
              stops: [{ storeId: '__proto__', demand: 10 }, { storeId: 1, storeName: '店', demand: 1e12, distKm: 1e9, arriveMin: 99999, lateMin: 99999, status: '乱来' }] }],
    claims: [{ id: '__proto__', amount: 5 }, { id: 'C1', storeId: 1, qty: 1e12, amount: 1e12, status: '待索赔', mode: '第三方' }],
    causal: { day: 214, byStore: { '__proto__': { polluted: true }, '1': 999 } },
    '__proto__': { polluted: true } }));`);
  const v = J(g, 'dlvStoreDispatchView()');
  expect(ev(g, '({}).polluted')).toBeUndefined();
  const sd = J(g, 'GAME.state.delivery.storeDispatch');
  expect(sd.trips.length).toBe(1);
  expect(sd.trips[0].stops.length).toBe(1);
  expect(sd.trips[0].stops[0].demand).toBeLessThanOrEqual(100000);
  expect(sd.trips[0].freight).toBeLessThanOrEqual(1000000);
  expect(sd.claims[0].amount).toBeLessThanOrEqual(6000);
  expect(sd.causal.byStore['1']).toBeLessThanOrEqual(2);
  expect(v.tripCount).toBeGreaterThan(0);
  ev(g, 'delete GAME.state.delivery.storeDispatch');
  expect(J(g, 'dlvStoreDispatchConfirm()').ok).toBe(true); // 旧档懒种子
});

test('界面：调度卡有今日车次准时率待签收异常与可办动作，文案无实现词无裸天数', () => {
  const g = kitchenGame(true);
  ev(g, 'dlvStoreDispatchConfirm()');
  const html = ev(g, 'dlvStoreDispatchHTML()');
  ['今日车次', '到店准时率', '待签收', '异常清单', '签收', '增派冷链车', '中央厨房', '9:00']
    .forEach(t => expect(html).toContain(t));
  ['引擎', '模型', '状态机', '工作台', '口径', 'LLM', 'storeDispatch'].forEach(w => expect(html).not.toContain(w));
  expect(html).not.toMatch(/第\s*\d+\s*天/);
  expect(html).toMatch(/\d{4}年\d{1,2}月\d{1,2}日/);
  ev(g, `GAME.state.uiHtml = '';
    dlvCenterHome({ querySelectorAll: function () { return []; }, querySelector: function () { return null; },
      set innerHTML(v) { GAME.state.uiHtml = v; }, get innerHTML() { return GAME.state.uiHtml; } },
      null, { name: '配送管理中心', mods: [], proj: [] });`);
  expect(ev(g, 'GAME.state.uiHtml')).toContain('中央厨房到门店 · 今日车次');
});
