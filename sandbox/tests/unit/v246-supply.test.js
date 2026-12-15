/* v2.46 供应链深化二期：排产分配与门店自制补缺 / 冷链温控追溯 /
 * 供应商 A/B/C 分级。全部真账、不双计；默认开局零变化、老档懒补齐。 */
import { test, expect } from 'vitest';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createGame, ev } from './harness.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const load = (g, f) => runInContext(fs.readFileSync(path.join(SB, f), 'utf8'), g, { filename: f });
function newGame() {
  const g = createGame(); load(g, 'geobase.js'); load(g, 'kitchen/kitchen.js');
  ev(g, 'GAME.mut.money.borrowOp385(3000000)');
  return g;
}
const cash = g => ev(g, 'GAME.state.money.cash');
function manualKitchen(g, capacity) {
  ev(g, `for(let i=2;i<=4;i++) GAME.state.stores.list.push({id:i,name:'测试店'+i,city:'广州',health:80,revenue:5000}); GAME.state.stores.list.forEach((s,i)=>{ s.city='广州'; s.lat=22.94+i*0.01; s.lng=113.36+i*0.01; })`);
  ev(g, `kitchenState().kitchens.push({ id: 'kT', name: '测试厂', city: '广州', parkId: 'panyu',
    rentMonthly: 112000, area: 4000, capacityPerDay: ${capacity}, shifts: 1, radiusKm: 150,
    lat: 22.940, lng: 113.360, state: '投产', projectId: null, approvalId: null, approvalStatus: '已批准',
    proposeDay: 214, buildStartDay: 214, buildEndDay: 214, buildDaysDone: 55, buildDays: 55,
    buildBudget: 2200000, buildPaid: 2200000, openDay: 214, lastRentDay: 214, fleetMode: null, franchiseReservePct: 0 })`);
}

test('默认开局零变化：价格账期到货不变、无 C 级、温控 0 档、推进不动现金', () => {
  const g = newGame();
  const ov = ev(g, 'GAME.sel.kitchenSupplyOverview()');
  expect(ov.suppliers.find(s => s.id === 'sup-meat').unitPrice).toBe(17.85);
  expect(ov.suppliers.every(s => s.effectiveTerms === 38)).toBe(true);
  const grades = ev(g, 'GAME.sel.kitchenSupplierGrades()');
  expect(grades.length).toBe(6);
  // v2.47 绝对待遇：A 级账期多 7 天/到货快 1 天写在等级上，
  // 但打底数预先扣掉加成，开局实际账期仍全是 38 天、到货仍 2 天
  expect(grades.every(x => x.grade === x.baseGrade)).toBe(true);
  expect(grades.filter(x => x.grade === 'A').every(x => x.termsDelta === 7 && x.leadDelta === -1)).toBe(true);
  expect(grades.every(x => x.effectiveTerms === 38 && x.leadDays === 2)).toBe(true);
  expect(grades.some(x => x.grade === 'C')).toBe(false);
  expect(ev(g, 'GAME.sel.kitchenColdEquip().level')).toBe(0);
  const order = ev(g, `GAME.mut.kitchen.placeOrder('sup-meat', 100)`);
  expect(order.order.arriveDay).toBe(216); // 到货仍 2 天
  const before = cash(g);
  ev(g, 'kitchenDayTick(220)');
  expect(cash(g)).toBe(before);
});

test('排产均衡：利用率、缺口与各店分配，分到总和恒等于产能', () => {
  const g = newGame(); manualKitchen(g, 1000);
  const plan = ev(g, `GAME.sel.kitchenProdPlan('kT')`);
  expect(plan.capacity).toBe(1000);
  expect(plan.demand).toBeGreaterThan(1000);
  expect(plan.utilization).toBe(Math.round(plan.demand / 1000 * 1000) / 1000);
  expect(plan.shortfall).toBe(plan.demand - 1000);
  expect(plan.stores.reduce((n, s) => n + s.allocated, 0)).toBe(1000);
  expect(plan.stores.every(s => s.allocated + s.shortfall === s.demand)).toBe(true);
  expect(plan.expand.line.cost).toBeGreaterThan(0); // 扩产沿用既有报价
});

test('重点门店优先：重点店分满，余下各店再分，总和仍等于产能', () => {
  const g = newGame(); manualKitchen(g, 1000);
  const first = ev(g, `GAME.sel.kitchenProdPlan('kT').stores[0]`);
  const r = ev(g, `GAME.mut.kitchen.setProdPlan('kT', '重点门店优先', [${JSON.stringify(first.storeId)}])`);
  expect(r.ok).toBe(true);
  const plan = r.plan;
  const prio = plan.stores.find(s => s.storeId === first.storeId);
  expect(prio.priority).toBe(true);
  expect(prio.allocated).toBe(prio.demand);
  expect(plan.stores.reduce((n, s) => n + s.allocated, 0)).toBe(1000);
  expect(ev(g, `GAME.mut.kitchen.setProdPlan('kT', '乱排').ok`)).toBe(false);
});

test('缺口自制补缺：开了真扣加价并留痕，同日重复 tick 不重复扣', () => {
  const g = newGame(); manualKitchen(g, 1000);
  ev(g, `GAME.mut.kitchen.setProdPlan('kT', '均衡排产', [], true)`);
  const plan = ev(g, `GAME.sel.kitchenProdPlan('kT')`);
  const expectCost = Math.round(plan.shortfall * plan.selfMakeUnitCost);
  ev(g, 'kitchenDayTick(215)');
  const rec = ev(g, `kitchenState().v246.prodRecords.find(r => r.day === 215)`);
  expect(rec.selfMade).toBe(plan.shortfall);
  expect(rec.selfMakeCost).toBe(expectCost);
  const ledger = ev(g, `kitchenState().ledger.filter(e => e.kind === '门店自制补缺')`);
  expect(ledger.length).toBe(1);
  expect(ledger[0].amount).toBe(expectCost);
  const before = cash(g);
  ev(g, 'kitchenV246Tick(kitchenState(), 215)');
  ev(g, 'kitchenDayTick(215)');
  expect(cash(g)).toBe(before);
});

test('缺口默认不开自制：照旧缺货，不产生自制账', () => {
  const g = newGame(); manualKitchen(g, 1000);
  ev(g, 'kitchenDayTick(215)');
  const rec = ev(g, `kitchenState().v246.prodRecords.find(r => r.day === 215)`);
  expect(rec.shortfall).toBeGreaterThan(0);
  expect(rec.selfMade).toBe(0);
  expect(ev(g, `kitchenState().ledger.some(e => e.kind === '门店自制补缺')`)).toBe(false);
  expect(ev(g, `kitchenState().usage.find(u => u.day === 215).stockout`)).toBeGreaterThan(0);
});

test('超温报警与损耗真扣：扣批次余量、同批同日不重复扣、未超温不扣', () => {
  const g = newGame();
  ev(g, `kitchenState().batches.push({ id: 'PROC-T1', kind: 'PROC', lots: [], sku: 'semi-veg', qty: 1000, leftQty: 1000,
    day: 214, expiresDay: 216, status: '正常', qa: '合格', deliveries: [{ storeId: GAME.state.stores.list[0].id, qty: 1000, day: 214 }] })`);
  const before = cash(g);
  const okRec = ev(g, `GAME.mut.kitchen.recordTemp('PROC-T1', 6)`);
  expect(okRec.record.over).toBe(false);
  expect(cash(g)).toBe(before);
  const hot = ev(g, `GAME.mut.kitchen.recordTemp('PROC-T1', 11)`); // 超 3℃ → 损耗率 6% → 60 份
  expect(hot.record.over).toBe(true);
  expect(hot.record.lossPortions).toBe(60);
  expect(hot.record.lossCost).toBeGreaterThan(0);
  expect(cash(g)).toBe(before - hot.record.lossCost);
  expect(ev(g, `kitchenBatchById('PROC-T1').leftQty`)).toBe(940);
  expect(ev(g, 'GAME.sel.kitchenColdEquip().alarms.length')).toBe(1);
  const again = ev(g, `GAME.mut.kitchen.recordTemp('PROC-T1', 12)`);
  expect(again.record.charged).toBe(false);
  expect(cash(g)).toBe(before - hot.record.lossCost);
});

test('温控追溯：哪批货去了哪家店、温度多少；按店反查批次', () => {
  const g = newGame(); manualKitchen(g, 6000);
  ev(g, 'kitchenDayTick(215)');
  const batchId = ev(g, `kitchenState().batches.find(b => b.kind === 'PROC' && b.day === 215).id`);
  const trace = ev(g, `GAME.sel.kitchenColdTrace(${JSON.stringify(batchId)})`);
  expect(trace.stores.length).toBeGreaterThan(0);
  expect(trace.stores[0].storeName).toBeTruthy();
  expect(trace.temps.length).toBe(1); // 当日随车温度已记
  expect(trace.temps[0].over).toBe(false); // 正常车程不超温、不报警
  const byStore = ev(g, `GAME.sel.kitchenColdTraceStore(${JSON.stringify(trace.stores[0].storeId)})`);
  expect(byStore.some(x => x.batchId === batchId)).toBe(true);
});

test('温控设备投入：真扣、损耗率下降、月维护真扣、满档拒绝', () => {
  const g = newGame();
  const loss0 = ev(g, 'kitchenLossRate(60, 300)');
  const before = cash(g);
  const r = ev(g, 'GAME.mut.kitchen.investColdEquip()');
  expect(r.ok).toBe(true);
  expect(cash(g)).toBe(before - 80000);
  expect(ev(g, 'kitchenLossRate(60, 300)')).toBeLessThan(loss0);
  ev(g, 'kitchenDayTick(244)'); // 满 30 天维护
  const upkeep = ev(g, `kitchenState().ledger.filter(e => e.kind === '温控维护')`);
  expect(upkeep.length).toBe(1);
  expect(upkeep[0].amount).toBe(2000);
  ev(g, 'GAME.mut.kitchen.investColdEquip()');
  ev(g, 'GAME.mut.kitchen.investColdEquip()');
  expect(ev(g, 'GAME.sel.kitchenColdEquip().level')).toBe(3);
  expect(ev(g, 'GAME.mut.kitchen.investColdEquip().ok')).toBe(false);
});

test('降到 C 级：账期收紧、到货变慢、升降留痕、C 级整改与审核费真扣', () => {
  const g = newGame();
  ev(g, `var s = kitchenSupplierById('sup-veg'); s.qualityScore = 30; s.onTime = 70; s.rel = 40; s.strikes = 3;`);
  const r = ev(g, `GAME.mut.kitchen.regradeSupplier('sup-veg', '到货屡次不合格')`);
  expect(r.changed).toBe(true);
  expect(r.grade).toBe('C');
  const g1 = ev(g, `GAME.sel.kitchenSupplierGrades().find(x => x.id === 'sup-veg')`);
  expect(g1.baseGrade).toBe('B');
  expect(g1.termsDelta).toBe(-7);
  expect(g1.effectiveTerms).toBe(31);
  expect(g1.leadDelta).toBe(1);
  expect(g1.auditDays).toBe(30);
  expect(g1.history[g1.history.length - 1].why).toContain('不合格');
  const order = ev(g, `GAME.mut.kitchen.placeOrder('sup-veg', 100)`);
  expect(order.order.arriveDay).toBe(217); // 排后面慢 1 天
  const before = cash(g);
  const rect = ev(g, `GAME.mut.kitchen.gradeRectify('sup-veg')`);
  expect(rect.ok).toBe(true);
  expect(cash(g)).toBe(before - 3000); // 既有整改验收费
  ev(g, `kitchenState().v246.grades['sup-veg'].nextAuditDay = 215`);
  ev(g, 'kitchenV246Tick(kitchenState(), 215)');
  const audit = ev(g, `kitchenState().ledger.filter(e => e.kind === '供应商审核')`);
  expect(audit.length).toBe(1);
  expect(audit[0].amount).toBe(2000);
});

test('升到 A 级：账期放宽、优先排产快 1 天、审核间隔拉长', () => {
  const g = newGame();
  ev(g, `var s = kitchenSupplierById('sup-veg'); s.qualityScore = 99; s.onTime = 99; s.rel = 100; s.strikes = 0;`);
  const r = ev(g, `GAME.mut.kitchen.regradeSupplier('sup-veg')`);
  expect(r.grade).toBe('A');
  const g1 = ev(g, `GAME.sel.kitchenSupplierGrades().find(x => x.id === 'sup-veg')`);
  expect(g1.termsDelta).toBe(7);
  expect(g1.effectiveTerms).toBe(45);
  expect(g1.auditDays).toBe(90);
  const order = ev(g, `GAME.mut.kitchen.placeOrder('sup-veg', 100)`);
  expect(order.order.arriveDay).toBe(215);
  expect(ev(g, `GAME.mut.kitchen.gradeRectify('sup-veg').ok`)).toBe(false); // A 级不整改
});

test('分级每月自动重评：分数跌了到期自动降级并留痕', () => {
  const g = newGame();
  ev(g, `var s = kitchenSupplierById('sup-spice'); s.qualityScore = 50; s.rel = 40; s.strikes = 1;`);
  ev(g, 'kitchenDayTick(245)'); // 过 30 天重评点
  const g1 = ev(g, `GAME.sel.kitchenSupplierGrades().find(x => x.id === 'sup-spice')`);
  expect(g1.grade).toBe('C');
  expect(g1.history.some(h => h.to === 'C')).toBe(true);
});

test('老档懒补齐：删掉 v246 域后补空与基准，不动现金不造历史', () => {
  const g = newGame();
  ev(g, 'GAME.sel.kitchenSupplyOverview()');
  const before = cash(g);
  ev(g, 'delete GAME.state.kitchen.v246');
  const ov = ev(g, 'GAME.sel.kitchenV246Overview()');
  expect(ov.cold.level).toBe(0);
  expect(ov.cold.records.length).toBe(0);
  expect(ov.grades.every(x => x.grade === x.baseGrade && x.history.length === 1)).toBe(true);
  expect(cash(g)).toBe(before);
});
