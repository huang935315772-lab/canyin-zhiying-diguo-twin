/* v2.28 中央厨房深水区：产能规划预警 / 扩产决策结算 / 送货排班时效损耗。
 * 加载方式同 v15-kitchen.test.js（createGame + vm 直载模块）。 */
import { test, expect } from 'vitest';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createGame, ev } from './harness.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const load = (g, f) => runInContext(fs.readFileSync(path.join(SB, f), 'utf8'), g, { filename: f });
function newGame() { const g = createGame(); load(g, 'geobase.js'); load(g, 'kitchen/kitchen.js'); return g; }
function manualKitchen(g, extra) {
  ev(g, `kitchenState().kitchens.push(Object.assign({ id: 'kT', name: '测试厂', city: '广州', park: '广州番禺食品产业园', parkId: 'panyu',
    rentMonthly: 112000, area: 4000, capacityPerDay: 6000, shifts: 1, radiusKm: 150, lat: 22.940, lng: 113.360,
    state: '投产', projectId: null, approvalId: null, approvalStatus: '已批准', proposeDay: 214, buildStartDay: 214,
    buildEndDay: 269, buildDaysDone: 55, buildDays: 55, buildBudget: 2200000, buildPaid: 2200000, openDay: 214,
    lastRentDay: 214, fleetMode: null, franchiseReservePct: 0 }, ${JSON.stringify(extra || {})}));`);
}
/* 在厂北边一字排开几家店（约 33 / 67 / 100 / 118 公里），排班迟到才看得出来 */
function farStores(g) {
  ev(g, `GAME.state.stores.list = [23.24, 23.54, 23.84, 24.00].map(function (lat, i) {
    return { id: 101 + i, name: '远店' + (i + 1), city: '广州', lat: lat, lng: 113.360, rating: 4.5, health: 85 };
  });`);
}
function approveAll(g, approvalId) {
  for (let i = 0; i < 8; i++) {
    if (ev(g, `(APPR.find(a => a.id === ${approvalId}) || {}).status`) === '已批准') break;
    ev(g, `apprAct(${approvalId}, 'approve', '同意')`);
  }
  expect(ev(g, `(APPR.find(a => a.id === ${approvalId}) || {}).status`)).toBe('已批准');
}

test('产能规划：负荷到线报警并点名卡住的产线，日结落预警记录', () => {
  const g = newGame(); manualKitchen(g, { capacityPerDay: 700 });
  // 1 家在供店订 650 份 / 产能 700 = 93% 负荷；净菜线订 325 / 上限 315 已超
  const plan = ev(g, `GAME.sel.kitchenCapacityPlan('kT')`);
  expect(plan.demand).toBe(650);
  expect(plan.load).toBeGreaterThan(0.85);
  expect(['warn', 'crit']).toContain(plan.level);
  expect(plan.bottleneck.kind).toBe('净菜');
  expect(plan.bottleneck.load).toBeGreaterThan(0.9);
  expect(plan.warnText).toContain('净菜线');
  expect(plan.forecast.map(f => f.days)).toEqual([7, 14, 30]);
  ev(g, 'GAME.mut.money.borrowOp385(3000000)');
  ev(g, 'kitchenDayTick(GAME.state.time.day + 1)');
  const warn = ev(g, `kitchenState().incidents.filter(e => e.kind === '产能预警').slice(-1)[0]`);
  expect(warn).toBeTruthy();
  expect(warn.bottleneck).toBe('净菜');
  // 同级 7 天内不重复喊
  ev(g, 'kitchenDayTick(GAME.state.time.day + 2)');
  expect(ev(g, `kitchenState().incidents.filter(e => e.kind === '产能预警').length`)).toBe(1);
});

test('产能规划：照订货走势两周内排满，提前预警（今天负荷还没到线）', () => {
  const g = newGame(); manualKitchen(g, { capacityPerDay: 1000 });
  // 最近 14 天订货从 400 一路涨到 640，今天 650 / 1000 = 65% 还不紧
  ev(g, `for (var d = 0; d < 14; d++) kitchenState().usage.push({ day: 200 + d, kitchenId: 'kT', demand: 400 + d * 18, output: 400 + d * 18, waste: 0, capacity: 1000 });`);
  const plan = ev(g, `GAME.sel.kitchenCapacityPlan('kT')`);
  expect(plan.load).toBeLessThan(0.85);
  expect(plan.slopePerDay).toBeGreaterThan(0);
  const f14 = plan.forecast.find(f => f.days === 14);
  expect(f14.demand).toBeGreaterThan(plan.demand);
  expect(f14.load).toBeGreaterThanOrEqual(0.9);
  expect(plan.level).toBe('watch');
  expect(plan.daysToWarn).toBeGreaterThan(0);
  expect(plan.daysToWarn).toBeLessThanOrEqual(14);
});

test('扩产加产线：报价真实、走审批、首款+摊付=造价、完工产能落地', () => {
  const g = newGame(); manualKitchen(g);
  ev(g, 'GAME.mut.money.borrowOp385(6000000)');
  const opts = ev(g, `GAME.sel.kitchenExpandOptions('kT')`);
  expect(opts.line.cost).toBe(900000);            // +3000 份/日 × ¥300
  expect(opts.line.days).toBe(20);
  expect(opts.line.capacityAfter).toBe(9000);
  expect(opts.workshop.rentDeltaMonthly).toBe(28000); // 番禺 ¥28/㎡ × 1000㎡
  expect(opts.newKitchen.parks.length).toBe(3);   // 新开厂报价摆候选园区
  const e = ev(g, `GAME.mut.kitchen.proposeExpansion('kT', 'line')`);
  expect(e.state).toBe('待审批');
  expect(ev(g, `GAME.mut.kitchen.startExpansion('${e.id}').ok`)).toBe(false); // 没批开不了工
  expect(ev(g, `GAME.mut.kitchen.proposeExpansion('kT', 'workshop').ok`)).toBe(false); // 同时只办一件
  approveAll(g, e.approvalId);
  const cash0 = ev(g, 'GAME.state.money.cash');
  const started = ev(g, `GAME.mut.kitchen.startExpansion('${e.id}')`);
  expect(started.state).toBe('施工中');
  expect(started.paid).toBe(270000);              // 首款三成
  expect(cash0 - ev(g, 'GAME.state.money.cash')).toBe(270000);
  ev(g, `kitchenDayTick(GAME.state.time.day + ${e.days})`);
  const done = ev(g, `kitchenExpansionById('${e.id}')`);
  expect(done.state).toBe('已完工');
  expect(done.paid).toBe(e.cost);
  expect(ev(g, `kitchenById('kT').capacityPerDay`)).toBe(9000);
  expect(ev(g, `kitchenEffectiveCapacity(kitchenById('kT'))`)).toBe(9000);
  const ledgerSum = ev(g, `kitchenState().ledger.filter(x => x.expansionId === '${e.id}' && x.amount > 0).reduce((n, x) => n + x.amount, 0)`);
  expect(ledgerSum).toBe(e.cost);                 // 台账与造价对得上
});

test('扩产扩车间：完工后面积、月租、产能一起变；园区没地时不给办', () => {
  const g = newGame(); manualKitchen(g);
  ev(g, 'GAME.mut.money.borrowOp385(6000000)');
  const e = ev(g, `GAME.mut.kitchen.proposeExpansion('kT', 'workshop')`);
  approveAll(g, e.approvalId);
  ev(g, `GAME.mut.kitchen.startExpansion('${e.id}')`);
  ev(g, `kitchenDayTick(GAME.state.time.day + ${e.days})`);
  expect(ev(g, `kitchenExpansionById('${e.id}').state`)).toBe('已完工');
  expect(ev(g, `kitchenById('kT').area`)).toBe(5000);
  expect(ev(g, `kitchenById('kT').rentMonthly`)).toBe(140000);
  expect(ev(g, `kitchenById('kT').capacityPerDay`)).toBe(10800);
  // 面积已经顶到园区上限的厂，扩车间不可用
  const g2 = newGame(); manualKitchen(g2, { area: 9000 });
  expect(ev(g2, `GAME.sel.kitchenExpandOptions('kT').workshop.available`)).toBe(false);
  expect(ev(g2, `GAME.mut.kitchen.proposeExpansion('kT', 'workshop').ok`)).toBe(false);
});

test('送货排班：赶早运费贵但损耗低，省钱拼车迟到损耗缺货都涨', () => {
  const g = newGame(); manualKitchen(g); farStores(g);
  const fast = ev(g, `GAME.sel.kitchenDeliveryPlan('kT', '时效优先')`);
  const cheap = ev(g, `GAME.sel.kitchenDeliveryPlan('kT', '成本优先')`);
  expect(fast.totals.demand).toBe(2600);
  expect(fast.totals.trips).toBeGreaterThan(cheap.totals.trips);
  expect(fast.totals.freight).toBeGreaterThan(cheap.totals.freight);
  expect(cheap.totals.lateStores).toBeGreaterThan(fast.totals.lateStores);
  expect(cheap.totals.wastePortions).toBeGreaterThan(fast.totals.wastePortions);
  expect(cheap.totals.wasteCost).toBeGreaterThan(fast.totals.wasteCost);
  expect(cheap.totals.stockoutPortions).toBeGreaterThan(fast.totals.stockoutPortions);
  // 迟到损耗率真实抬升：最晚到的店损耗率高于半成品基础损耗 2.5%
  const stops = cheap.routes.flatMap(r => r.stops);
  const worst = stops.reduce((a, b) => (b.lateMin > a.lateMin ? b : a));
  expect(worst.lateMin).toBeGreaterThan(60);
  expect(worst.lossRate).toBeGreaterThan(0.025);
  expect(worst.arriveMin).toBeGreaterThan(600);   // 晚过 10:00，午市缺货
});

test('送货排班日结：损耗钱与运费同账、迟到伤评分、切排法次日生效', () => {
  const g = newGame(); manualKitchen(g); farStores(g);
  ev(g, 'GAME.mut.money.borrowOp385(3000000)');
  expect(ev(g, `GAME.mut.kitchen.setScheduleStrategy('成本优先')`)).toBe(true);
  expect(ev(g, `GAME.mut.kitchen.setScheduleStrategy('乱排')`)).toBe(false);
  expect(ev(g, `GAME.sel.kitchenScheduleStrategy()`)).toBe('成本优先');
  const cash0 = ev(g, 'GAME.state.money.cash');
  ev(g, 'kitchenDayTick(GAME.state.time.day + 1)');
  const trip = ev(g, `kitchenState().ledger.filter(e => e.kind === '趟次成本').slice(-1)[0]`);
  expect(trip.strategy).toBe('成本优先');
  expect(trip.lateStores).toBeGreaterThan(0);
  expect(trip.wasteCost).toBeGreaterThan(0);
  expect(trip.amount).toBe(trip.freight + trip.wasteCost);
  expect(cash0 - ev(g, 'GAME.state.money.cash')).toBe(trip.amount); // 现金差 == 台账额
  const usage = ev(g, `kitchenState().usage.slice(-1)[0]`);
  expect(usage.waste).toBe(trip.wastePortions);
  expect(usage.stockout).toBeGreaterThan(0);
  const rec = ev(g, `GAME.sel.kitchenReconcile('kT', ${usage.day})`);
  expect(rec.ok).toBe(true);
  // 迟到严重的店评分被扣
  const ratings = ev(g, `GAME.state.stores.list.map(s => s.rating)`);
  expect(Math.min(...ratings)).toBeLessThan(4.5);
  expect(ev(g, `kitchenState().routes.some(r => r.lateMin > 60)`)).toBe(true);
  expect(ev(g, `kitchenState().incidents.some(e => e.kind === '送货迟到')`)).toBe(true);
});

test('老档恢复：扩产与排班字段补齐，不造历史', () => {
  const g = newGame();
  ev(g, 'GAME.state.kitchen = { kitchens: [] }');
  const st = ev(g, 'kitchenRestore()');
  expect(st.expansions).toEqual([]);
  expect(st.schedule.strategy).toBe('均衡');
  expect(st.ledger).toEqual([]);
});
