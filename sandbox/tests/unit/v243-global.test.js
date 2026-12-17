/* v2.43 全球采购与进口原料：海外外币报价 / 关税配额内低税率超配额加征 /
 * 配额按年刷新 / 清关耗时 / 汇率按日演算 / 锁汇与敞口汇兑损益 /
 * 海外仓与保税仓租仓囤货提货损耗 / 国内断供涨价波及进口链。
 * 全部真账，不重复扣款；默认开局零变化，旧档自动补齐。 */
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
const setDay = (g, d) => ev(g, `GAME.state.time.day = ${d}; gDay = ${d};`);

test('默认开局零变化：无进口单无仓库，国内价与现金不变，报价与国内价可比', () => {
  const g = newGame();
  const ov = ev(g, 'GAME.sel.kitchenGlobalOverview()');
  expect(ov.orders.length + ov.warehouses.length + ov.withdrawals.length).toBe(0);
  expect(ov.fxPnl).toBe(0);
  expect(ov.totalDuty).toBe(0);
  expect(ov.items.length).toBe(3);
  const beef = ov.items.find(i => i.itemId === 'imp-beef');
  expect(beef.currency).toBe('AUD');
  expect(beef.domesticUnit).toBe(17.85); // 白云肉联到手价，同屏可比
  expect(beef.landedUnit).toBeLessThan(beef.domesticUnit); // 配额内进口更便宜
  expect(beef.quotaRemaining).toBe(6000);
  expect(ov.items.find(i => i.itemId === 'imp-shrimp').landedUnit)
    .toBeLessThan(ov.items.find(i => i.itemId === 'imp-shrimp').domesticUnit);
  expect(ev(g, `GAME.sel.kitchenSupplyUnitPrice('sup-meat')`)).toBe(17.85);
  const before = cash(g);
  ev(g, 'kitchenDayTick(220)');
  expect(cash(g)).toBe(before);
  expect(ev(g, 'GAME.sel.kitchenFraudFlags().length')).toBe(0);
});

test('汇率按日确定性演算：同一天同一个价，跨天会动且不离谱', () => {
  const g = newGame();
  const r214 = ev(g, `GAME.sel.kitchenFxRate('AUD', 214)`);
  expect(ev(g, `GAME.sel.kitchenFxRate('AUD', 214)`)).toBe(r214);
  expect(ev(g, `GAME.sel.kitchenFxRate('AUD', 235)`)).not.toBe(r214);
  for (const code of ['AUD', 'USD', 'EUR']) {
    for (let d = 214; d < 580; d += 17) {
      const base = ev(g, `KITCHEN_PARAMS.supply.global.currencies['${code}'].base`);
      const r = ev(g, `GAME.sel.kitchenFxRate('${code}', ${d})`);
      expect(Math.abs(r / base - 1)).toBeLessThan(0.04);
    }
  }
  expect(ev(g, `GAME.sel.kitchenFxRate('XXX', 214)`)).toBe(0);
});

test('锁汇直达：下单付清货款+手续费+运费，海运清关后缴税入库，配额真实累计', () => {
  const g = newGame();
  ev(g, `GAME.state.inventory.items = [['五花肉（冷鲜）', '1,000 kg', '100 kg/天', 10, '正常']]`);
  const before = cash(g);
  const r = ev(g, `GAME.mut.kitchen.placeImportOrder('imp-beef', 300, { fxMode: '锁汇' })`);
  expect(r.ok).toBe(true);
  expect(r.order.shipArriveDay).toBe(232); // 海运 18 天
  expect(r.order.clearDay).toBe(235);      // 清关 3 天
  expect(r.order.hedgeFee).toBe(Math.round(r.order.goodsCnyAtOrder * 0.003));
  expect(cash(g)).toBe(before - r.order.upfrontPaid);
  ev(g, 'kitchenDayTick(234)');
  expect(ev(g, 'GAME.state.inventory.items[0][1]')).toBe('1,000 kg'); // 还没清关完
  ev(g, 'kitchenDayTick(235)');
  const o = ev(g, `kitchenState().supply.global.orders[0]`);
  expect(o.state).toBe('已入库');
  const rateClear = ev(g, `GAME.sel.kitchenFxRate('AUD', 235)`);
  const duty = Math.round((o.foreignTotal * rateClear + o.freight) * 0.12); // 全在配额内
  expect(o.duty).toBe(duty);
  expect(o.inQty).toBe(300);
  expect(o.overQty).toBe(0);
  expect(o.fxPnl).toBe(0); // 锁汇没有汇兑损益
  expect(cash(g)).toBe(before - r.order.upfrontPaid - duty);
  expect(ev(g, 'GAME.state.inventory.items[0][1]')).toBe('1,300 kg'); // 按五花肉入库可用
  expect(ev(g, `GAME.sel.kitchenImportQuote('imp-beef', 300).quotaUsed`)).toBe(300);
});

test('敞口结算：两成定金先付，尾款按清关日汇率结，汇兑损益真入账不双计', () => {
  const g = newGame();
  const before = cash(g);
  const r = ev(g, `GAME.mut.kitchen.placeImportOrder('imp-shrimp', 300, { fxMode: '敞口' })`);
  expect(r.ok).toBe(true);
  expect(r.order.depositPaid).toBe(Math.round(r.order.goodsCnyAtOrder * 0.2));
  expect(cash(g)).toBe(before - r.order.depositPaid - r.order.freight);
  ev(g, 'kitchenDayTick(232)'); // 海运 16 + 清关 2
  const o = ev(g, `kitchenState().supply.global.orders[0]`);
  expect(o.state).toBe('已入库');
  const rateClear = ev(g, `GAME.sel.kitchenFxRate('USD', 232)`);
  const tail = Math.round(o.foreignTail * rateClear);
  const pnl = Math.round(o.foreignTail * (o.rateAtOrder - rateClear));
  expect(o.tailPaid).toBe(tail);
  expect(o.fxPnl).toBe(pnl);
  expect(pnl).not.toBe(0); // 汇率真动了
  expect(ev(g, 'GAME.sel.kitchenGlobalOverview().fxPnl')).toBe(pnl);
  // 现金只走定金+运费+尾款+关税，汇兑损益已含在尾款里不另收付
  expect(cash(g)).toBe(before - r.order.depositPaid - r.order.freight - tail - o.duty);
});

test('配额拆段：配额内低税率、超配额加征，超配额进舞弊监控视野', () => {
  const g = newGame();
  ev(g, `kitchenState().supply.global.quota.used['imp-beef'] = 5900`); // 今年只剩 100 配额
  const q = ev(g, `GAME.sel.kitchenImportQuote('imp-beef', 300)`);
  expect(q.inQty).toBe(100);
  expect(q.overQty).toBe(200);
  expect(q.landedUnit).toBeGreaterThan(q.domesticUnit); // 超配额后贵过国内
  const r = ev(g, `GAME.mut.kitchen.placeImportOrder('imp-beef', 300, { fxMode: '锁汇' })`);
  expect(r.ok).toBe(true);
  ev(g, 'kitchenDayTick(235)');
  const o = ev(g, `kitchenState().supply.global.orders[0]`);
  const rateClear = ev(g, `GAME.sel.kitchenFxRate('AUD', 235)`);
  const dutyBase = o.foreignTotal * rateClear + o.freight;
  expect(o.duty).toBe(Math.round(dutyBase * (100 * 0.12 + 200 * 0.45) / 300));
  expect(o.inQty).toBe(100);
  expect(o.overQty).toBe(200);
  expect(ev(g, `GAME.sel.kitchenImportQuote('imp-beef', 300).quotaUsed`)).toBe(6200);
  expect(ev(g, 'GAME.sel.kitchenFraudFlags()').some(f => f.kind === '超配额进口')).toBe(true);
});

test('配额按年刷新：跨到 2027 年用量清零', () => {
  const g = newGame();
  ev(g, `kitchenState().supply.global.quota.used['imp-beef'] = 6000`);
  expect(ev(g, `GAME.sel.kitchenImportQuote('imp-beef', 300).quotaRemaining`)).toBe(0);
  ev(g, 'kitchenDayTick(243)'); // 2027-01-01
  const q = ev(g, `GAME.sel.kitchenImportQuote('imp-beef', 300)`);
  expect(q.quotaYear).toBe(2027);
  expect(q.quotaUsed).toBe(0);
  expect(q.quotaRemaining).toBe(6000);
});

test('关税付不出货扣海关：不放货不扣配额，凑上钱次日清关入库', () => {
  const g = newGame();
  ev(g, `GAME.state.inventory.items = [['五花肉（冷鲜）', '1,000 kg', '100 kg/天', 10, '正常']]`);
  ev(g, `GAME.mut.kitchen.placeImportOrder('imp-beef', 300, { fxMode: '锁汇' })`);
  ev(g, 'GAME.state.money.cash = 0');
  ev(g, 'kitchenDayTick(235)');
  expect(ev(g, `kitchenState().supply.global.orders[0].state`)).toBe('待缴税');
  expect(ev(g, 'GAME.state.inventory.items[0][1]')).toBe('1,000 kg');
  expect(ev(g, `GAME.sel.kitchenImportQuote('imp-beef', 300).quotaUsed`)).toBe(0);
  ev(g, 'GAME.mut.money.borrowOp385(100000)');
  ev(g, 'kitchenDayTick(236)');
  expect(ev(g, `kitchenState().supply.global.orders[0].state`)).toBe('已入库');
  expect(ev(g, 'GAME.state.inventory.items[0][1]')).toBe('1,300 kg');
  expect(ev(g, `GAME.sel.kitchenImportQuote('imp-beef', 300).quotaUsed`)).toBe(300);
});

test('保税仓：租仓囤货占用资金，提货时才缴关税，损耗真实扣量', () => {
  const g = newGame();
  ev(g, `GAME.state.inventory.items = [['冻品虾仁', '100 kg', '20 kg/天', 5, '正常']]`);
  const before = cash(g);
  const rent = ev(g, `GAME.mut.kitchen.rentWarehouse('wh-bonded-gz')`);
  expect(rent.ok).toBe(true);
  expect(cash(g)).toBe(before - 18000);
  const r = ev(g, `GAME.mut.kitchen.placeImportOrder('imp-shrimp', 300, { fxMode: '锁汇', warehouseId: '${rent.warehouse.id}' })`);
  expect(r.ok).toBe(true);
  ev(g, 'kitchenDayTick(230)'); // 海运 16 天到保税仓，不清关
  let ov = ev(g, 'GAME.sel.kitchenGlobalOverview()');
  expect(ov.warehouses[0].stockTotal).toBe(300);
  expect(ov.warehouses[0].stockValue).toBe(r.order.upfrontPaid); // 占用资金摆明
  expect(ov.totalDuty).toBe(0); // 还没缴税
  expect(ev(g, `GAME.sel.kitchenImportQuote('imp-shrimp', 300).quotaUsed`)).toBe(0);
  expect(ev(g, 'GAME.state.inventory.items[0][1]')).toBe('100 kg');
  setDay(g, 230);
  const cashBeforeWd = cash(g);
  const wd = ev(g, `GAME.mut.kitchen.withdrawWarehouse('${rent.warehouse.id}', 'imp-shrimp', 200)`);
  expect(wd.ok).toBe(true);
  const portion = Math.round(r.order.upfrontPaid * 200 / 300);
  expect(wd.duty).toBe(Math.round(portion * 0.08)); // 提货缴税，配额内 8%
  expect(wd.lossQty).toBe(1);                        // 200 × 0.5% 损耗
  expect(wd.netQty).toBe(199);
  expect(cash(g)).toBe(cashBeforeWd - wd.duty - 70); // 关税 + 提货费 200×0.35
  expect(ev(g, `GAME.sel.kitchenImportQuote('imp-shrimp', 300).quotaUsed`)).toBe(200);
  ev(g, 'kitchenDayTick(231)');
  expect(ev(g, 'GAME.state.inventory.items[0][1]')).toBe('299 kg'); // 净量入中央厨房
  ov = ev(g, 'GAME.sel.kitchenGlobalOverview()');
  expect(ov.warehouses[0].stockTotal).toBe(100);
  expect(ov.warehouses[0].stockValue).toBe(r.order.upfrontPaid - portion); // 占用资金随提货释放
  expect(ev(g, `GAME.mut.kitchen.endWarehouse('${rent.warehouse.id}').ok`)).toBe(false); // 还有货不能退
});

test('海外仓：产地边囤货，提货付回运费、整船发回清关缴税后入库', () => {
  const g = newGame();
  ev(g, `GAME.state.inventory.items = [['五花肉（冷鲜）', '1,000 kg', '100 kg/天', 10, '正常']]`);
  const rent = ev(g, `GAME.mut.kitchen.rentWarehouse('wh-overseas-au')`);
  expect(rent.ok).toBe(true);
  const r = ev(g, `GAME.mut.kitchen.placeImportOrder('imp-beef', 300, { fxMode: '锁汇', warehouseId: '${rent.warehouse.id}' })`);
  expect(r.order.shipArriveDay).toBe(219); // 供应商到海外仓近，5 天
  ev(g, 'kitchenDayTick(219)');
  expect(ev(g, 'GAME.sel.kitchenGlobalOverview().warehouses[0].stockTotal')).toBe(300);
  setDay(g, 219);
  const cashBeforeWd = cash(g);
  const wd = ev(g, `GAME.mut.kitchen.withdrawWarehouse('${rent.warehouse.id}', 'imp-beef', 100)`);
  expect(wd.ok).toBe(true);
  expect(wd.fee).toBe(144 + 35);  // 回运费 100×1.6×0.9 + 操作费 100×0.35
  expect(wd.lossQty).toBe(1);     // 海外仓损耗 1%
  expect(wd.netQty).toBe(99);
  expect(wd.duty).toBe(0);        // 关税清关时再缴
  expect(cash(g)).toBe(cashBeforeWd - 179);
  expect(wd.withdrawal.clearDay).toBe(240); // 回运 18 + 清关 3
  ev(g, 'kitchenDayTick(240)');
  const w = ev(g, `kitchenState().supply.global.withdrawals[0]`);
  expect(w.state).toBe('已入中央厨房');
  const rateClear = ev(g, `GAME.sel.kitchenFxRate('AUD', 240)`);
  expect(w.duty).toBe(Math.round((100 * 2.82 * rateClear + 144) * 0.12));
  expect(ev(g, 'GAME.state.inventory.items[0][1]')).toBe('1,099 kg');
  expect(ev(g, `GAME.sel.kitchenImportQuote('imp-beef', 300).quotaUsed`)).toBe(100);
});

test('仓租续付与仓储损耗；空仓可退租，退了的仓接不了进口单', () => {
  const g = newGame();
  const rent = ev(g, `GAME.mut.kitchen.rentWarehouse('wh-bonded-gz')`);
  ev(g, `GAME.mut.kitchen.placeImportOrder('imp-shrimp', 1000, { fxMode: '锁汇', warehouseId: '${rent.warehouse.id}' })`);
  ev(g, 'kitchenDayTick(230)');
  expect(ev(g, 'GAME.sel.kitchenGlobalOverview().warehouses[0].stockTotal')).toBe(1000);
  const before = cash(g);
  ev(g, 'kitchenDayTick(244)'); // 租仓满 30 天续付
  expect(cash(g)).toBe(before - 18000);
  expect(ev(g, 'GAME.sel.kitchenGlobalOverview().warehouses[0].stockTotal')).toBe(997); // 月损耗 0.3%

  const g2 = newGame();
  const rent2 = ev(g2, `GAME.mut.kitchen.rentWarehouse('wh-overseas-eu')`);
  expect(ev(g2, `GAME.mut.kitchen.rentWarehouse('wh-overseas-eu').ok`)).toBe(false); // 不能重复租
  expect(ev(g2, `GAME.mut.kitchen.endWarehouse('${rent2.warehouse.id}').ok`)).toBe(true);
  expect(ev(g2, `GAME.mut.kitchen.placeImportOrder('imp-spice', 100, { warehouseId: '${rent2.warehouse.id}' }).ok`)).toBe(false);
  expect(ev(g2, `GAME.mut.kitchen.withdrawWarehouse('${rent2.warehouse.id}', 'imp-spice', 10).ok`)).toBe(false);
});

test('国内联动：断供抢舱波及在途进口单、国内涨价海外跟涨、独家期内不能改走进口', () => {
  const g = newGame();
  ev(g, `GAME.mut.kitchen.triggerOutage('sup-meat', 3, '冷库检修')`);
  const r = ev(g, `GAME.mut.kitchen.placeImportOrder('imp-beef', 300, { fxMode: '锁汇' })`);
  expect(r.ok).toBe(true); // 断供时进口正是出路
  expect(r.order.shipArriveDay).toBe(232);
  ev(g, 'kitchenDayTick(215)');
  const o = ev(g, `kitchenState().supply.global.orders[0]`);
  expect(o.shipArriveDay).toBe(234); // 抢舱顺延 2 天
  expect(o.clearDay).toBe(237);
  ev(g, 'kitchenDayTick(216)');
  expect(ev(g, `kitchenState().supply.global.orders[0].shipArriveDay`)).toBe(234); // 同一次断供不重复顺延

  const g2 = newGame();
  ev(g2, `kitchenState().supply.priceHist['五花肉（冷鲜）'] = [{ day: 207, spot: 15 }]`);
  const q = ev(g2, `GAME.sel.kitchenImportQuote('imp-beef', 300)`);
  expect(q.surcharge).toBe(0.04); // 国内一周涨 16.7%，海外跟涨 4%
  expect(q.unitFx).toBe(2.9328);

  const g3 = newGame();
  ev(g3, `GAME.mut.kitchen.signExclusive('sup-spice', 90)`);
  const blocked = ev(g3, `GAME.mut.kitchen.placeImportOrder('imp-spice', 100, {})`);
  expect(blocked.ok).toBe(false);
  expect(blocked.reason).toContain('独家');
});

test('旧档补齐与存档往返：无 global 域补空账，进口单与仓库随 kitchen 域进出', () => {
  const g = newGame();
  ev(g, 'kitchenState(); delete GAME.state.kitchen.supply.global;');
  let ov = ev(g, 'GAME.sel.kitchenGlobalOverview()');
  expect(ov.orders.length + ov.warehouses.length).toBe(0);
  expect(ov.items[0].quotaRemaining).toBe(6000);
  ev(g, 'GAME.state.kitchen.supply = {};');
  ov = ev(g, 'GAME.sel.kitchenGlobalOverview()');
  expect(ov.fx.length).toBe(3);
  expect(ev(g, 'GAME.sel.kitchenSupplyOverview().suppliers.length')).toBe(6); // 旧域照常补齐
  const rent = ev(g, `GAME.mut.kitchen.rentWarehouse('wh-bonded-gz')`);
  ev(g, `GAME.mut.kitchen.placeImportOrder('imp-beef', 300, { fxMode: '敞口', warehouseId: '${rent.warehouse.id}' })`);
  const round = ev(g, 'JSON.parse(JSON.stringify(GAME.state.kitchen))');
  expect(round.supply.global.orders.length).toBe(1);
  expect(round.supply.global.orders[0].fxMode).toBe('敞口');
  expect(round.supply.global.warehouses[0].name).toBe('南沙保税仓');
  expect(round.supply.global.quota.year).toBe(2026);
});

test('供应链中心界面有全球采购可操作入口，文案只写买卖上的事', () => {
  const g = newGame();
  ev(g, `GAME.mut.kitchen.rentWarehouse('wh-bonded-gz')`);
  const html = ev(g, `var _b = { innerHTML: '', querySelector: function () { return null; }, querySelectorAll: function () { return []; } };
    kitchenTabSupply(_b, null, null, null); _b.innerHTML;`);
  for (const t of ['全球采购与进口原料', '锁汇下单订进口牛腩', '敞口下单', '租悉尼海外仓', '南沙保税仓',
    '配额还剩', '到岸约', '白云肉联食品到手价', '直达中央厨房']) {
    expect(html).toContain(t);
  }
  for (const bad of ['状态机', '决策引擎', '模型口径', '工作台皮肤', '指挥中心']) expect(html).not.toContain(bad);
});
