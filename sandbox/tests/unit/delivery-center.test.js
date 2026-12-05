/* 总部配送管理中心（sandbox/delivery-center.js）单元 + 属性测试：
 * 中心聚合指标现算正确、区域调整审批流、服务商账单核对、排班调拨、
 * 出餐催单、投诉赔偿；fast-check：费用分列求和恒等于台账、异常订单不丢。
 * 用法：npx vitest run tests/unit/delivery-center.test.js */
import { test, expect, beforeEach } from 'vitest';
import fc from 'fast-check';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createGame, ev } from './harness.js';

const DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const SIM_SRC = fs.readFileSync(path.join(DIR, 'sim.js'), 'utf8');
const DELIV_SRC = fs.readFileSync(path.join(DIR, 'delivery.js'), 'utf8');
const CENTER_SRC = fs.readFileSync(path.join(DIR, 'delivery-center.js'), 'utf8');

let g;
beforeEach(() => {
  g = createGame();
  runInContext(SIM_SRC, g, { filename: 'sim.js' });
  runInContext(DELIV_SRC, g, { filename: 'delivery.js' });
  runInContext(CENTER_SRC, g, { filename: 'delivery-center.js' });
  ev(g, 'delivSetSeed(7)');
  ev(g, 'delivState()'); // 先懒种子一次，否则 GAME.state.delivery 还是 null
  ev(g, 'seedAppr()');
});

function approveAll(id) {
  for (let i = 0; i < 10; i++) {
    const st = ev(g, `APPR.find(a => a.id === ${id}).status`);
    if (st !== '待审批') return st;
    ev(g, `apprAct(${id}, 'approve')`);
  }
  return ev(g, `APPR.find(a => a.id === ${id}).status`);
}
/* 下几单并跑到完结；返回订单 id 列表。 */
function runOrders(n, opts) {
  const ids = [];
  for (let i = 0; i < n; i++) {
    const id = ev(g, `GAME.mut.delivery.placeOrder({ storeId: 1, type: 'delivery', amount: ${30 + i * 5}, distKm: ${1 + (i % 4)} }).id`);
    ids.push(id);
  }
  ev(g, 'deliveryTick(240)');
  return ids;
}

test('总部 13 → 14 大中心：DEPTS 有 dlv，10 个模块（v1.5 平台运营入口并入），常量补齐', () => {
  expect(ev(g, 'DEPTS.length')).toBe(14);
  const d = ev(g, `DEPTS.find(x => x.id === 'dlv')`);
  expect(d.name).toBe('配送管理中心');
  expect(d.lead).toContain('配送总监');
  expect(d.hc).toBe(16);
  expect(d.mods.map(m => m.t)).toEqual(['实时配送地图', '订单调度', '运力管理', '配送区域', '配送时效', '配送费用', '配送质量', '服务商管理', '数据分析', '平台运营']);
  expect(ev(g, `DEPT_POS['dlv'].reduce((n, p) => n + p[1], 0)`)).toBe(16); // 岗位编制之和 = 部门编制
  expect(ev(g, `DEPT_POS['dlv'].length`)).toBe(7);
  expect(ev(g, `DEPT_VP['dlv']`)).toBeTruthy();
  expect(ev(g, `DEPT_AVG_SAL['dlv']`)).toBeGreaterThan(0);
  expect(ev(g, `DEPT_ASSETS['dlv'].length`)).toBeGreaterThan(0);
  expect(ev(g, `DEPT_MISSION['dlv']`)).toContain('准时');
  expect(ev(g, `deptX(DEPTS.find(x => x.id === 'dlv')).staffed`)).toBeGreaterThan(0); // 工作台不报 ReferenceError
  expect(ev(g, `DEPTS.find(x => x.id === 'dlv').mods.map(m => m.sp)`)).toEqual(['dlvmap', 'dlvorders', 'dlvcapacity', 'dlvzones', 'dlvtimeliness', 'dlvfees', 'dlvquality', 'dlvproviders', 'dlvanalysis', 'dlvplatform']); // 模块 sp 与渲染分发一致
});

test('中心聚合指标：今日单量/准时率/台账分列求和现算正确', () => {
  runOrders(6);
  const a = ev(g, 'delivCenterAgg()');
  expect(a.todayDeliv).toBeGreaterThan(0);
  expect(a.todayDeliv).toBe(ev(g, 'GAME.sel.delivToday()'));
  expect(a.onTimeRate).toBe(ev(g, 'GAME.sel.delivOnTimeRate()'));
  expect(a.onTimeRate).toBeGreaterThanOrEqual(0);
  expect(a.onTimeRate).toBeLessThanOrEqual(100);
  expect(a.repurchase).toBe(ev(g, 'GAME.sel.delivRepurchase()'));
  expect(a.active).toBe(0); // 240 分钟后全部完结
  expect(a.ledger.balanced).toBe(true); // 收入 − 成本 = 毛利
  expect(a.ledger.income - a.ledger.costs).toBe(a.ledger.profit);
  expect(a.ledger.count).toBe(a.ledgerSigned + a.cancelCount);
  // 取消单也进台账：收入不算它（没收到钱），只剩成本，恒等式仍成立
  const cid = ev(g, `GAME.mut.delivery.placeOrder({ storeId: 1, type: 'delivery', amount: 60, distKm: 2 }).id`);
  ev(g, `GAME.mut.delivery.cancelOrder('${cid}', 'timeout')`);
  const a2 = ev(g, 'delivCenterAgg()');
  expect(a2.ledger.balanced).toBe(true);
  expect(a2.ledger.income - a2.ledger.costs).toBe(a2.ledger.profit);
  expect(a2.cancelCount).toBe(a.cancelCount + 1);
  expect(a2.ledger.amount).toBe(a.ledger.amount); // 取消单的菜品不进收入
  expect(a.cancelRate).toBeGreaterThanOrEqual(0);
  expect(a.damageRate).toBeGreaterThanOrEqual(0);
  expect(a.badRate).toBeGreaterThanOrEqual(0);
  expect(a.riders).toBeGreaterThan(0);
  const kpis = ev(g, 'dlvKpis()');
  expect(kpis[0][0]).toBe('今日配送');
  expect(kpis[1][1]).toBe(a.onTimeRate + '%');
  expect(kpis[3][1]).toBe(a.repurchase + '%');
});

test('单店聚合：订单、台账、范围、本店骑手都对得上', () => {
  runOrders(4);
  const sa = ev(g, 'delivStoreAgg(1)');
  expect(sa.storeId).toBe(1);
  expect(sa.zone).not.toBeNull();
  expect(sa.zone.radiusKm).toBeGreaterThanOrEqual(3);
  expect(sa.riders.length).toBeGreaterThan(0);
  expect(sa.ledger.balanced).toBe(true);
  expect(sa.signed).toBe(sa.ledger.count - ev(g, `GAME.state.delivery.ledger.filter(l => l.storeId === 1 && (l.state === 'cancelled' || l.state === 'lost')).length`));
  expect(sa.onTimeRate).toBeGreaterThanOrEqual(0);
  expect(sa.onTimeRate).toBeLessThanOrEqual(100);
});

test('区域调整审批流：申请只建单不改范围，批准并执行后才生效', () => {
  const oldR = ev(g, `GAME.state.delivery.zones.find(z => z.storeId === 1).radiusKm`);
  expect(ev(g, `delivZoneRequest(1, 0, ['天河区'])`)).toBeNull(); // 半径越界
  expect(ev(g, `delivZoneRequest(1, 9, ['天河区'])`)).toBeNull();
  expect(ev(g, `delivZoneRequest(999, 5, ['天河区'])`)).toBeNull(); // 没有这家店
  expect(ev(g, `delivZoneRequest(1, ${oldR}, GAME.state.delivery.zones.find(z => z.storeId === 1).districts)`)).toBeNull(); // 没变化
  const newR = oldR === 5 ? 4 : 5;
  const a = ev(g, `delivZoneRequest(1, ${newR}, ['天河区', '海珠区'])`);
  expect(a).not.toBeNull();
  expect(a.type).toBe('配送区域调整');
  expect(a.dept).toBe('配送管理中心');
  expect(a.status).toBe('待审批');
  expect(a.zoneChange).toEqual({ storeId: 1, radiusKm: newR, districts: ['天河区', '海珠区'] });
  expect(ev(g, `GAME.state.delivery.zones.find(z => z.storeId === 1).radiusKm`)).toBe(oldR); // 申请后范围还没变
  expect(approveAll(a.id)).toBe('已批准');
  ev(g, `execAppr(${a.id})`);
  expect(ev(g, `APPR.find(x => x.id === ${a.id}).status`)).toBe('已执行');
  const zone = ev(g, `GAME.state.delivery.zones.find(z => z.storeId === 1)`);
  expect(zone.radiusKm).toBe(newR);
  expect(zone.districts).toEqual(['天河区', '海珠区']);
});

test('区域调整审批流：驳回后范围不动', () => {
  const oldR = ev(g, `GAME.state.delivery.zones.find(z => z.storeId === 1).radiusKm`);
  const a = ev(g, `delivZoneRequest(1, ${oldR === 5 ? 4 : 5}, ['天河区'])`);
  expect(a).not.toBeNull();
  ev(g, `apprAct(${a.id}, 'reject', '不同意')`);
  expect(ev(g, `APPR.find(x => x.id === ${a.id}).status`)).toBe('已驳回');
  expect(ev(g, `GAME.state.delivery.zones.find(z => z.storeId === 1).radiusKm`)).toBe(oldR);
});

test('服务商账单核对：应付 = 台账第三方费 + 补贴，核对后记下已对账', () => {
  // 自营骑手全满，逼单子走第三方
  ev(g, `GAME.state.delivery.riders.filter(r => r.provider === 'self').forEach(r => { r.load = 3; r.status = 'busy'; });`);
  runOrders(6);
  const bills = ['sf', 'dada', 'ss'].map(p => ev(g, `delivProviderBill('${p}')`));
  expect(bills.every(b => b !== null)).toBe(true);
  expect(bills.some(b => b.orders > 0 && b.payable > 0)).toBe(true);
  for (const p of ['sf', 'dada', 'ss']) {
    const b = ev(g, `delivProviderBill('${p}')`);
    const expectPay = ev(g, `GAME.state.delivery.ledger.filter(l => l.provider === '${p}').reduce((s, l) => s + (l.providerFee || 0) + (l.subsidy || 0), 0)`);
    expect(b.payable).toBe(expectPay);
    expect(b.fee + b.subsidy).toBe(b.payable);
    expect(b.reconciled).toBeNull();
  }
  const paid = bills.find(b => b.payable > 0);
  const rec = ev(g, `delivMarkReconciled('${paid.provider.id}')`);
  expect(rec).not.toBeNull();
  expect(rec.amount).toBe(paid.payable);
  expect(rec.orders).toBe(paid.orders);
  expect(ev(g, `delivProviderBill('${paid.provider.id}').reconciled.amount`)).toBe(paid.payable);
  expect(ev(g, `delivProviderBill('self')`)).toBeNull(); // 自营不走第三方账单
  expect(ev(g, `delivProviderBill('nope')`)).toBeNull();
  expect(ev(g, `delivMarkReconciled('nope')`)).toBeNull();
});

test('排班与调拨：休息骑手不接单，手头有单不能休；自营可调拨，第三方不可', () => {
  const r = ev(g, `GAME.state.delivery.riders.find(x => x.provider === 'self')`);
  expect(ev(g, `delivSetRiderShift('${r.id}', '夜班')`)).toBe(false); // 没有这个班次
  expect(ev(g, `delivSetRiderShift('${r.id}', '晚班')`)).toBe(true);
  expect(ev(g, `GAME.state.delivery.riders.find(x => x.id === '${r.id}').shift`)).toBe('晚班');
  expect(ev(g, `delivSetRiderShift('${r.id}', '休息')`)).toBe(true);
  expect(ev(g, `GAME.state.delivery.riders.find(x => x.id === '${r.id}').status`)).toBe('off');
  expect(ev(g, `delivSetRiderShift('${r.id}', '早班')`)).toBe(true);
  expect(ev(g, `GAME.state.delivery.riders.find(x => x.id === '${r.id}').status`)).toBe('idle');
  // 手头有单不能休
  ev(g, `GAME.state.delivery.riders.find(x => x.id === '${r.id}').load = 2;`);
  expect(ev(g, `delivSetRiderShift('${r.id}', '休息')`)).toBe(false);
  ev(g, `GAME.state.delivery.riders.find(x => x.id === '${r.id}').load = 0;`);
  expect(ev(g, `delivMoveRider('${r.id}', 1)`)).toBe(true);
  expect(ev(g, `delivMoveRider('${r.id}', 999)`)).toBe(false);
  const tp = ev(g, `GAME.state.delivery.riders.find(x => x.provider !== 'self')`);
  expect(ev(g, `delivMoveRider('${tp.id}', 1)`)).toBe(false); // 第三方是全市池
  expect(ev(g, `delivSetRiderShift('r999', '早班')`)).toBe(false);
});

test('出餐催单：正在做的单各快 5 分钟；投诉赔偿走现金、记进成本', () => {
  const id = ev(g, `GAME.mut.delivery.placeOrder({ storeId: 1, type: 'delivery', amount: 40, distKm: 2 }).id`);
  ev(g, 'deliveryTick(10)'); // 接单进厨房
  const before = ev(g, `GAME.state.delivery.orders.find(x => x.id === '${id}')._t`);
  expect(ev(g, `GAME.state.delivery.orders.find(x => x.id === '${id}').state`)).toBe('cooking');
  const n = ev(g, 'delivUrgeCooking(1)');
  expect(n).toBeGreaterThanOrEqual(1);
  const after = ev(g, `GAME.state.delivery.orders.find(x => x.id === '${id}')._t`);
  expect(after).toBe(Math.max(1, before - 5));
  // 投诉：进行中的单赔偿记进该单成本，签收时随单结算
  const cash0 = ev(g, 'GAME_CASH');
  const r = ev(g, `delivComplaint('${id}', 'compensate', 20)`);
  expect(r.ok).toBe(true);
  expect(r.amount).toBe(20);
  expect(ev(g, 'GAME_CASH')).toBe(cash0 - 20);
  expect(ev(g, `GAME.state.delivery.ledger.filter(l => l.id === '${id}-赔').length`)).toBe(1); // 赔偿单独一笔台账
  expect(ev(g, `GAME.state.delivery.ledger.find(l => l.id === '${id}-赔').compensation`)).toBe(20);
  expect(ev(g, `GAME.state.delivery.orders.find(x => x.id === '${id}').cost.compensation`)).toBe(0); // 不改该单成本，签收时不重复记
  expect(ev(g, `delivComplaint('${id}', 'compensate', 0)`)).toEqual({ ok: false, reason: 'amount' });
  expect(ev(g, `delivComplaint('${id}', 'compensate', 201)`)).toEqual({ ok: false, reason: 'amount' });
  const r2 = ev(g, `delivComplaint('${id}', 'apologize')`);
  expect(r2).toEqual({ ok: true, kind: 'apologize' });
  expect(ev(g, `delivComplaint('D99999', 'apologize')`)).toBeNull();
  // 已完结的单再赔偿：又记一笔台账，原台账不动，费用分列仍对得上
  ev(g, 'deliveryTick(240)');
  const signed = ev(g, `GAME.state.delivery.orders.find(x => x.id === '${id}')`);
  expect(['signed', 'cancelled', 'lost']).toContain(signed.state);
  if (signed.state === 'signed') {
    const led0 = ev(g, `GAME.state.delivery.ledger.filter(l => l.id === '${id}').length`);
    const cash1 = ev(g, 'GAME_CASH');
    const r3 = ev(g, `delivComplaint('${id}', 'compensate', 10)`);
    expect(r3.ok).toBe(true);
    expect(ev(g, 'GAME_CASH')).toBe(cash1 - 10);
    expect(ev(g, `GAME.state.delivery.ledger.filter(l => l.id === '${id}-赔').length`)).toBe(2);
    expect(ev(g, `GAME.state.delivery.ledger.filter(l => l.id === '${id}').length`)).toBe(led0); // 原台账不动
    const agg = ev(g, 'delivCenterAgg()');
    expect(agg.ledger.balanced).toBe(true);
  }
});

test('属性：费用分列求和恒等于台账', () => {
  fc.assert(fc.property(
    fc.array(fc.record({
      amount: fc.integer({ min: 0, max: 200 }),
      fee: fc.integer({ min: 0, max: 15 }),
      providerFee: fc.integer({ min: 0, max: 30 }),
      subsidy: fc.integer({ min: 0, max: 3 }),
      compensation: fc.integer({ min: 0, max: 50 }),
    }), { minLength: 0, maxLength: 20 }),
    (rows) => {
      const list = rows.map((r, i) => ({
        id: 'T' + i, state: 'signed', amount: r.amount, fee: r.fee, providerFee: r.providerFee,
        subsidy: r.subsidy, compensation: r.compensation,
        total: r.providerFee + r.subsidy + r.compensation,
        profit: r.amount + r.fee - (r.providerFee + r.subsidy + r.compensation),
      }));
      const t = ev(g, `globalThis.__list = ${JSON.stringify(list)}; delivLedgerSum(globalThis.__list);`);
      const sum = (k) => list.reduce((s, l) => s + l[k], 0);
      return t.count === list.length
        && t.amount === sum('amount') && t.fee === sum('fee')
        && t.providerFee === sum('providerFee') && t.subsidy === sum('subsidy')
        && t.compensation === sum('compensation') && t.total === sum('total')
        && t.profit === sum('profit')
        && t.income === t.amount + t.fee
        && t.costs === t.providerFee + t.subsidy + t.compensation
        && t.income - t.costs === t.profit && t.balanced === true;
    }), { numRuns: 100 });
});

test('属性：异常订单不丢（下单后无论取消、超时还是签收，单号总能在订单表或台账里找到）', () => {
  fc.assert(fc.property(
    fc.integer({ min: 1, max: 9999 }),
    fc.integer({ min: 20, max: 80 }),
    fc.integer({ min: 1, max: 5 }),
    fc.integer({ min: 0, max: 2 }),
    (seed, amount, distKm, mode) => {
      ev(g, `delivSetSeed(${seed});`);
      const id = ev(g, `GAME.mut.delivery.placeOrder({ storeId: 1, type: 'delivery', amount: ${amount}, distKm: ${distKm} }).id`);
      if (mode === 0) ev(g, `GAME.mut.delivery.cancelOrder('${id}', 'timeout');`);
      else if (mode === 1) { ev(g, `GAME.state.delivery.orders.find(x => x.id === '${id}').etaMin = 1;`); ev(g, 'deliveryTick(1440);'); }
      else ev(g, 'deliveryTick(240);');
      const inOrders = ev(g, `GAME.state.delivery.orders.some(x => x.id === '${id}')`);
      const inLedger = ev(g, `GAME.state.delivery.ledger.some(x => x.id === '${id}')`);
      return inOrders || inLedger;
    }), { numRuns: 30 });
});
