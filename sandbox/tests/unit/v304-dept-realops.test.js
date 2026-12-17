/* v3.04 供应链中心按真实连锁餐饮逻辑校准：供应商准入索证（证照
 * 有效期、临期催办续证、过期拒收）、到货验收（随货送货单/检疫证/
 * 发票与到仓温度、严格抽检真扣费、短少变质退货冲应付或退现金、
 * 供应商补货车、常规验收问题批次记过）、中央仓盘点（双人盲盘、
 * 差异挂账、核销满线老板亲手拍板与董事会门、追查追回赔付、库存
 * 按实盘改）。采购下单与账期付款仍走中央厨房那本账，这里不另起
 * 采购账、不重复扣钱。默认开局零变化、拒绝零副作用、坏数据清洗。 */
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
  load(g, 'dish/dishes.js');
  load(g, 'kitchen/kitchen.js');
  return g;
}
const J = (g, code) => JSON.parse(ev(g, `JSON.stringify(${code})`));
const snap = g => J(g, `({cash:GAME.state.money.cash,
  pay:kitchenState().supply.payables,
  del:kitchenState().supply.deliveries,
  inv:GAME.state.inventory.items,
  ops:GAME.state.inventory.scmOps || null,
  sup:kitchenState().suppliers.map(s=>({id:s.id,rel:s.rel,strikes:s.strikes,qualityScore:s.qualityScore,totalPaid:s.totalPaid}))})`);
function orderAndArrive(g, supId, qty) {
  const r = J(g, `kitchenPlaceOrder(${JSON.stringify(supId)}, ${qty})`);
  expect(r.ok).toBe(true);
  ev(g, `GAME.state.time.day = ${r.order.arriveDay};
    kitchenSupplyAdvance(kitchenState(), GAME.state.time.day);`);
  return r.order;
}
function seedInv(g) {
  ev(g, `GAME.state.inventory.items = [
    ['五花肉（冷鲜）','1,240 斤','186 斤',6.7,'正常'],
    ['青菜（时令）','390 斤','260 斤',1.5,'告急'],
    ['冻品虾仁','160 斤','34 斤',4.7,'正常'],
    ['大米（东北）','2,150 斤','480 斤',4.5,'正常']];`);
}

test('默认开局零变化：证照懒种子只摆台账，现金/库存/应付都不动', () => {
  const g = newGame();
  seedInv(g);
  const cash0 = ev(g, 'GAME.state.money.cash');
  const inv0 = J(g, 'GAME.state.inventory.items');
  const info = J(g, 'scmOpsInfo()');
  expect(info.ok).toBe(true);
  expect(info.certs).toHaveLength(6);
  const frozen = info.certs.find(c => c.id === 'sup-frozen');
  expect(frozen.name).toBe('大旺冻品');
  expect(frozen.status).toBe('临期'); // 备选供应商证照先临期，要盯紧
  expect(frozen.canRenew).toBe(true);
  expect(frozen.certName).toContain('检疫合格证');
  expect(info.pendingAccept).toBe(0);
  expect(info.pendingCount).toBe(null);
  expect(ev(g, 'GAME.state.money.cash')).toBe(cash0);
  expect(J(g, 'GAME.state.inventory.items')).toEqual(inv0);
  expect(ev(g, 'kitchenState().supply.payables.length')).toBe(0);
  // 供应链中心「供应商管理」不再是静态行，进的是这页真账
  const mod = J(g, `deptById('scm').mods.find(m=>m.t==='供应商管理')`);
  expect(mod.sp).toBe('scmops');
});

test('准入索证：临期催办续证、手续期间明示、到期新证生效一年；还早的拒绝零副作用', () => {
  const g = newGame();
  J(g, 'scmOpsInfo()');
  const before = snap(g);
  const early = ev(g, `scmOpsRenewCert('sup-meat')`);
  expect(early.ok).toBe(false);
  expect(early.reason).toContain('还早');
  expect(snap(g)).toEqual(before);
  const r = J(g, `scmOpsRenewCert('sup-frozen')`);
  expect(r.ok).toBe(true);
  expect(r.docNo).toMatch(/^ZZ-\d{8}-\d{3}$/);
  const mid = J(g, 'scmOpsInfo()').certs.find(c => c.id === 'sup-frozen');
  expect(mid.status).toBe('续证中');
  expect(ev(g, `scmOpsRenewCert('sup-frozen').ok`)).toBe(false); // 不重复催
  ev(g, `GAME.state.time.day = ${r.renewingUntilDay}; scmOpsTick();`);
  const after = J(g, 'scmOpsInfo()').certs.find(c => c.id === 'sup-frozen');
  expect(after.status).toBe('有效');
  expect(after.expireDay).toBe(r.renewingUntilDay + 365);
  expect(after.expireText).toMatch(/^\d{4}年\d{1,2}月\d{1,2}日$/);
});

test('到货严格验收：抽检真扣费、退货冲应付、库存扣回、供应商补货车到仓', () => {
  const g = newGame();
  seedInv(g);
  const order = orderAndArrive(g, 'sup-frozen', 1000);
  const cash0 = ev(g, 'GAME.state.money.cash');
  const pay0 = J(g, 'kitchenState().supply.payables')[0];
  const stock0 = ev(g, `parseFloat(GAME.state.inventory.items.find(r=>r[0]==='冻品虾仁')[1].replace(/,/g,''))`);
  const info = J(g, 'scmOpsInfo()');
  const dlv = info.deliveries.find(d => d.id === order.id);
  expect(dlv.canAccept).toBe(true);
  expect(dlv.docs.deliveryNote).toBe(true);
  expect(dlv.docs.tempC).not.toBe(null); // 冷链到仓温度摆在验收单上
  const r = J(g, `scmOpsAcceptDelivery(${JSON.stringify(order.id)}, 'strict')`);
  expect(r.ok).toBe(true);
  expect(r.docNo).toMatch(/^YS-\d{8}-\d{3}$/);
  expect(r.rejectQty).toBeGreaterThan(0);
  expect(r.rejectValue).toBe(Math.min(order.amount, Math.round(r.rejectQty * order.unitPrice)));
  expect(r.offset).toBe(r.rejectValue); // 还没付的货款直接少付，不退现金
  expect(r.refunded).toBe(0);
  expect(ev(g, 'GAME.state.money.cash')).toBe(cash0 - 300); // 只出抽检费
  const pay1 = J(g, 'kitchenState().supply.payables')[0];
  expect(pay1.amount).toBe(pay0.amount - r.rejectValue);
  expect(pay1.note).toContain('验收退货冲');
  const stock1 = ev(g, `parseFloat(GAME.state.inventory.items.find(r=>r[0]==='冻品虾仁')[1].replace(/,/g,''))`);
  expect(stock1).toBe(stock0 - r.rejectQty);
  // 补货车：不另收钱，两天后到仓把退掉的量补回来
  expect(r.replacement.qty).toBe(r.rejectQty);
  const repl = J(g, 'kitchenState().supply.deliveries').find(d => d.id === r.replacement.id);
  expect(repl.amount).toBe(0);
  expect(repl.state).toBe('在途');
  ev(g, `GAME.state.time.day = ${repl.arriveDay};
    kitchenSupplyAdvance(kitchenState(), GAME.state.time.day);`);
  const stock2 = ev(g, `parseFloat(GAME.state.inventory.items.find(r=>r[0]==='冻品虾仁')[1].replace(/,/g,''))`);
  expect(stock2).toBe(stock0);
  // 同一批不能重复验、重复退
  const before = snap(g);
  const again = ev(g, `scmOpsAcceptDelivery(${JSON.stringify(order.id)}, 'strict')`);
  expect(again.ok).toBe(false);
  expect(again.reason).toContain('已经验过了');
  expect(snap(g)).toEqual(before);
});

test('证照过期拒收：常规/严格都不能收，整批退货冲掉全部应付且不补货', () => {
  const g = newGame();
  seedInv(g);
  J(g, 'scmOpsInfo()');
  // v3.05 新口径：证照过期下单口就整笔拒绝
  ev(g, `GAME.state.inventory.scmOps.certs['sup-frozen'].expireDay = GAME.state.time.day - 1;`);
  const blocked = J(g, `kitchenPlaceOrder('sup-frozen', 500)`);
  expect(blocked.ok).toBe(false);
  // 下单时证照有效、到货前过期：验收仍拒收
  ev(g, `GAME.state.inventory.scmOps.certs['sup-frozen'].expireDay = GAME.state.time.day + 30;`);
  const placed = J(g, `kitchenPlaceOrder('sup-frozen', 500)`);
  expect(placed.ok).toBe(true);
  const order = placed.order;
  ev(g, `GAME.state.inventory.scmOps.certs['sup-frozen'].expireDay = GAME.state.time.day - 1;
    GAME.state.time.day = ${order.arriveDay};
    kitchenSupplyAdvance(kitchenState(), GAME.state.time.day);`);
  const before = snap(g);
  const no = ev(g, `scmOpsAcceptDelivery(${JSON.stringify(order.id)}, 'normal')`);
  expect(no.ok).toBe(false);
  expect(no.certExpired).toBe(true);
  expect(no.reason).toContain('已经过期');
  expect(snap(g)).toEqual(before); // 拒绝零副作用
  const r = J(g, `scmOpsAcceptDelivery(${JSON.stringify(order.id)}, 'rejectAll')`);
  expect(r.ok).toBe(true);
  expect(r.rejectQty).toBe(500);
  expect(r.offset).toBe(order.amount);
  expect(r.replacement).toBe(null); // 证没续下来之前不谈补货
  const pay = J(g, 'kitchenState().supply.payables')[0];
  expect(pay.amount).toBe(0);
  expect(pay.state).toBe('已付'); // 冲销完毕，不会到期再扣一遍
});

test('常规验收问题批次记过；已付货款整批退货退现金、不双冲应付', () => {
  const g = newGame();
  seedInv(g);
  ev(g, `kitchenState().suppliers.find(s=>s.id==='sup-frozen').qualityScore = 70;`);
  const order = orderAndArrive(g, 'sup-frozen', 400);
  const cash0 = ev(g, 'GAME.state.money.cash');
  const r = J(g, `scmOpsAcceptDelivery(${JSON.stringify(order.id)}, 'normal')`);
  expect(r.ok).toBe(true);
  expect(r.fee).toBe(0);
  expect(r.strike).toBe(true); // 成色明显不行，记供应商一笔
  const sup = J(g, `kitchenState().suppliers.find(s=>s.id==='sup-frozen')`);
  expect(sup.strikes).toBe(1);
  expect(sup.qualityScore).toBe(68);
  expect(ev(g, 'GAME.state.money.cash')).toBe(cash0);
  expect(J(g, 'kitchenState().supply.payables')[0].amount).toBe(order.amount);

  const g2 = newGame();
  seedInv(g2);
  const o2 = orderAndArrive(g2, 'sup-meat', 300);
  ev(g2, `var p = kitchenState().supply.payables[0];
    p.state = '已付'; p.paidDay = GAME.state.time.day;
    kitchenState().suppliers.find(s=>s.id==='sup-meat').totalPaid = p.amount;`);
  const cash2 = ev(g2, 'GAME.state.money.cash');
  const r2 = J(g2, `scmOpsAcceptDelivery(${JSON.stringify(o2.id)}, 'rejectAll')`);
  expect(r2.ok).toBe(true);
  expect(r2.offset).toBe(0);
  expect(r2.refunded).toBe(o2.amount); // 钱已付出去，退货退现金
  expect(ev(g2, 'GAME.state.money.cash')).toBe(cash2 + o2.amount);
  expect(J(g2, 'kitchenState().supply.payables')[0].amount).toBe(o2.amount); // 应付不重复冲
});

test('中央仓盘点：双人盲盘挂差异、追查追回四成、库存按实盘改、间隔内不重盘', () => {
  const g = newGame();
  seedInv(g);
  const cash0 = ev(g, 'GAME.state.money.cash');
  const inv0 = J(g, 'GAME.state.inventory.items');
  const r = J(g, 'scmOpsStocktake()');
  expect(r.ok).toBe(true);
  expect(r.docNo).toMatch(/^PD-\d{8}-\d{3}$/);
  expect(r.text).toContain('监盘');
  expect(r.totalDiffValue).toBe(r.lines.reduce((n, l) => n + l.diffValue, 0));
  expect(r.totalDiffValue).toBeGreaterThan(0);
  expect(ev(g, 'GAME.state.money.cash')).toBe(cash0 - 800); // 盘点人工真扣
  expect(J(g, 'GAME.state.inventory.items')).toEqual(inv0); // 处理前库存不动
  expect(ev(g, 'scmOpsStocktake().ok')).toBe(false); // 差异没结不能再盘
  const done = J(g, `scmOpsResolveStocktake('investigate')`);
  expect(done.ok).toBe(true);
  expect(done.recovered).toBe(Math.round(r.totalDiffValue * 0.4));
  expect(ev(g, 'GAME.state.money.cash')).toBe(cash0 - 800 - 1500 + done.recovered);
  for (const l of r.lines) {
    const row = J(g, `GAME.state.inventory.items.find(x=>x[0]===${JSON.stringify(l.inv)})`);
    expect(parseFloat(row[1].replace(/,/g, ''))).toBeCloseTo(l.actual, 1);
  }
  const again = ev(g, 'scmOpsStocktake()');
  expect(again.ok).toBe(false);
  expect(again.reason).toContain('隔得太近');
});

test('盘点差异核销满线：老板亲手拍板与董事会门该过的过，没确认零副作用', () => {
  const g = newGame();
  ev(g, `GAME.state.inventory.items = [
    ['冻品虾仁','100,000 斤','34 斤',99,'正常'],
    ['五花肉（冷鲜）','50,000 斤','186 斤',99,'正常']];`);
  const r = J(g, 'scmOpsStocktake()');
  expect(r.ok).toBe(true);
  expect(r.totalDiffValue).toBeGreaterThanOrEqual(10000);
  const before = snap(g);
  const no = ev(g, `scmOpsResolveStocktake('writeoff')`);
  expect(no.ok).toBe(false);
  expect(no.needFounderConfirm).toBe(true);
  expect(snap(g)).toEqual(before);
  // 董事会没表决：探查就拦下明说，差异账原样挂着
  ev(g, `globalThis.governanceMajorExecuteGate = function () {
    return { ok: false, blockedBy: ['board'],
      reason: '这笔核销是重大事项，须先上董事会表决通过才能执行' }; };`);
  const board = ev(g, `scmOpsResolveStocktake('writeoff', { founderConfirmed: true })`);
  expect(board.ok).toBe(false);
  expect(board.reason).toContain('董事会');
  expect(snap(g)).toEqual(before);
  ev(g, 'globalThis.governanceMajorExecuteGate = undefined;');
  const done = J(g, `scmOpsResolveStocktake('writeoff', { founderConfirmed: true })`);
  expect(done.ok).toBe(true);
  expect(done.recovered).toBe(0);
  expect(J(g, 'scmOpsInfo()').pendingCount).toBe(null);
});

test('假类型与坏数据：全拒绝零副作用，写坏的账清洗后照常打开', () => {
  const g = newGame();
  seedInv(g);
  J(g, 'scmOpsInfo()');
  const before = snap(g);
  const cases = [
    `scmOpsRenewCert(123)`, `scmOpsRenewCert(null)`, `scmOpsRenewCert('不存在')`,
    `scmOpsAcceptDelivery(123, 'strict')`, `scmOpsAcceptDelivery('po-x', '随便验')`,
    `scmOpsAcceptDelivery('po-x', null)`, `scmOpsResolveStocktake('抹掉')`,
    `scmOpsResolveStocktake('writeoff', 'yes')`, `scmOpsResolveStocktake(null, null)`,
  ];
  for (const c of cases) {
    const r = ev(g, c);
    expect(r.ok).toBe(false);
    expect(typeof r.reason).toBe('string');
  }
  expect(snap(g)).toEqual(before);
  // 旧档/坏档：证照、验收记录、盘点差异写坏，清洗后不判过期、不编差异
  ev(g, `GAME.state.inventory.scmOps = {
    certs: { 'sup-frozen': { expireDay: '昨天' }, 'sup-meat': null },
    accepted: { po1: 'x', po2: { day: 'x' } },
    ledger: [null, { day: 214, text: '旧记录' }, { day: 'x', text: 1 }],
    pendingCount: { day: 'x', lines: 'x', totalDiffValue: -5 },
    lastCountDay: 'x', seq: 'x' };`);
  const cash0 = ev(g, 'GAME.state.money.cash');
  const info = J(g, 'scmOpsInfo()');
  expect(info.ok).toBe(true);
  expect(info.certs).toHaveLength(6);
  expect(info.certs.every(c => c.status !== '已过期')).toBe(true);
  expect(info.pendingCount).toBe(null);
  expect(info.ledger).toHaveLength(1);
  expect(ev(g, 'GAME.state.money.cash')).toBe(cash0);
});

test('界面：供应商管理页摆证照/验收/盘点真账，文案无实现词无裸天数', () => {
  const g = newGame();
  seedInv(g);
  const order = orderAndArrive(g, 'sup-frozen', 600);
  const html = ev(g, `var el = { innerHTML: '', querySelector: function () { return null; },
      querySelectorAll: function () { return []; } };
    renderMod(el, deptById('scm'), deptById('scm').mods.find(m=>m.sp==='scmops'));
    el.innerHTML`);
  for (const t of ['供应商管理', '准入证照', '大旺冻品', '催办续证', '到货验收',
    '严格抽检', '常规验收', '整批退货', '中央仓盘点', '盘点全仓',
    '采购经理王磊', '检疫证', '发票']) {
    expect(html).toContain(t);
  }
  expect(html).toContain(order.supName);
  for (const bad of ['引擎', '状态机', '模型口径', '工作台皮肤', '先进先出']) {
    expect(html).not.toContain(bad);
  }
  expect(html).not.toMatch(/第\d+天/);
});
