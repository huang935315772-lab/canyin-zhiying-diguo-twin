/* RUN-7（v1.8 财务口径组）：配送费用口径与复购率锚点。
 * 定案值：
 *  ① 菜品收入只计已签收单；取消 / 丢失单的菜品与配送费收入为 0，
 *     只剩退款 / 赔偿成本；三处求和共用 delivLedgerSum，恒等式
 *     收入 − 成本 = 毛利逐笔成立。
 *  ② 复购率锚点 41%：起点 = 需求因子基准（41% 时因子恰为 1）=
 *     各处展示初值，三者同一值（DELIV_REPURCHASE_BASE）。
 * 跑法：cd sandbox && npx vitest run tests/unit/run58-delivery-caliber.test.js */
import { test, expect, beforeEach } from 'vitest';
import fc from 'fast-check';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createGame, ev, put } from './harness.js';

const DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const SIM_SRC = fs.readFileSync(path.join(DIR, 'sim.js'), 'utf8');
const DELIV_SRC = fs.readFileSync(path.join(DIR, 'delivery.js'), 'utf8');
const UI_SRC = fs.readFileSync(path.join(DIR, 'delivery-ui.js'), 'utf8');

let g;
beforeEach(() => {
  g = createGame();
  runInContext(SIM_SRC, g, { filename: 'sim.js' });
  runInContext(DELIV_SRC, g, { filename: 'delivery.js' });
  runInContext(UI_SRC, g, { filename: 'delivery-ui.js' });
  ev(g, 'delivSetSeed(7)');
  ev(g, 'delivState()');
});

/* 已知答案：1 单已签收（菜品 40 + 配送费 8）、1 单取消全额退款
 * （菜品 50 + 配送费 11，赔偿 61）、1 单丢失（菜品 30，赔偿 41，
 * 含配送费 11）、1 笔投诉赔偿 20（金额 0）。 */
function mixedLedger() {
  return [
    { id: 'D1', state: 'signed', amount: 40, fee: 8, providerFee: 0, subsidy: 0, compensation: 0, total: 0, profit: 48 },
    { id: 'D2', state: 'cancelled', amount: 50, fee: 11, providerFee: 0, subsidy: 0, compensation: 61, total: 61, profit: -61 },
    { id: 'D3', state: 'lost', amount: 30, fee: 11, providerFee: 0, subsidy: 0, compensation: 41, total: 41, profit: -41 },
    { id: 'D1-赔', state: 'signed', amount: 0, fee: 0, providerFee: 0, subsidy: 0, compensation: 20, total: 20, profit: -20 },
  ];
}

test('菜品收入口径：取消 / 丢失单不计收入，只剩赔偿成本', () => {
  const t = ev(g, `globalThis.__list = ${JSON.stringify(mixedLedger())}; delivLedgerSum(globalThis.__list);`);
  expect(t.amount).toBe(40); // 只计已签收单；取消单 50 与丢失单 30 都不算
  expect(t.fee).toBe(8);
  expect(t.compensation).toBe(122);
  expect(t.income).toBe(48);
  expect(t.costs).toBe(122);
  expect(t.profit).toBe(-74);
  expect(t.income - t.costs).toBe(t.profit);
  expect(t.balanced).toBe(true);
});

test('属性：任意台账（含取消 / 丢失），收入只计已签收且恒等式成立', () => {
  fc.assert(fc.property(
    fc.array(fc.record({
      amount: fc.integer({ min: 0, max: 200 }),
      fee: fc.integer({ min: 0, max: 15 }),
      providerFee: fc.integer({ min: 0, max: 30 }),
      subsidy: fc.integer({ min: 0, max: 3 }),
      compensation: fc.integer({ min: 0, max: 60 }),
      state: fc.constantFrom('signed', 'cancelled', 'lost'),
    }), { minLength: 0, maxLength: 20 }),
    (rows) => {
      const list = rows.map((r, i) => ({
        id: 'T' + i, state: r.state, amount: r.amount, fee: r.fee,
        providerFee: r.providerFee, subsidy: r.subsidy, compensation: r.compensation,
        total: r.providerFee + r.subsidy + r.compensation,
        // 取消 / 丢失单：收入 0，毛利 = −成本；已签收单：毛利 = 收入 − 成本
        profit: (r.state === 'signed' ? r.amount + r.fee : 0) - (r.providerFee + r.subsidy + r.compensation),
      }));
      const t = ev(g, `globalThis.__list = ${JSON.stringify(list)}; delivLedgerSum(globalThis.__list);`);
      const signed = list.filter(l => l.state === 'signed');
      const sum = (k, arr) => arr.reduce((s, l) => s + l[k], 0);
      return t.amount === sum('amount', signed) && t.fee === sum('fee', signed)
        && t.income === t.amount + t.fee
        && t.costs === t.providerFee + t.subsidy + t.compensation
        && t.income - t.costs === t.profit && t.balanced === true;
    }), { numRuns: 100 });
});

test('费用结算渲染：取消单的菜品金额不进 KPI，文案写明只计已签收', () => {
  ev(g, `GAME.state.delivery.ledger = ${JSON.stringify(mixedLedger())};`);
  ev(g, `setTabs = function () {};`); // secDelivery 调 suite.js 的 setTabs，测试里打桩
  ev(g, `globalThis.__B = { innerHTML: '', querySelectorAll: function () { return []; } };`);
  ev(g, `secDelivery(globalThis.__B, '费用结算')`);
  const html = ev(g, `globalThis.__B.innerHTML`);
  expect(html).toContain('只计已签收的单；取消的单没收到钱');
  // KPI 菜品收入 ¥40（不是 40+50+30=120）
  expect(html).toContain('¥40');
  expect(html).not.toContain('¥120');
});

test('真实链路：下一单并取消，现金只出退款、台账收入为 0', () => {
  const cash0 = ev(g, 'GAME_CASH');
  const id = ev(g, `GAME.mut.delivery.placeOrder({ storeId: 1, type: 'delivery', amount: 50, distKm: 2 }).id`);
  ev(g, `GAME.mut.delivery.cancelOrder('${id}', 'timeout')`);
  const t = ev(g, `delivLedgerSum(GAME.state.delivery.ledger)`);
  expect(t.amount).toBe(0);
  expect(t.fee).toBe(0);
  expect(t.compensation).toBe(10); // 超时取消赔 ¥10
  expect(ev(g, 'GAME_CASH')).toBe(cash0 - 10); // 只出退款，未收菜品与配送费
  expect(ev(g, `GAME.state.delivery.ledger.find(x => x.id === '${id}').state`)).toBe('cancelled');
});

test('复购率锚点：起点、因子基准、sel 回退三者同一值 41', () => {
  expect(ev(g, 'DELIV_REPURCHASE_BASE')).toBe(41);
  expect(ev(g, 'GAME.state.delivery.stats.repurchase')).toBe(41);
  expect(ev(g, 'GAME.sel.delivRepurchase()')).toBe(41);
  expect(ev(g, 'GAME.sel.delivStats().repurchase')).toBe(41);
  // 41% 时需求因子恰为 1（基准点）；低于 41% 则需求跟着降
  expect(ev(g, 'delivDemandFactor()')).toBe(1);
  ev(g, `GAME.state.delivery.stats.repurchase = 20.5;`);
  expect(ev(g, 'delivDemandFactor()')).toBeCloseTo(0.5, 10);
  ev(g, `GAME.state.delivery.stats.repurchase = 41;`);
  expect(ev(g, 'delivDemandFactor()')).toBe(1);
});

test('来一单默认店：本城无店回退广州店，无广州店回退第一家（v2.4 切城缺省）', () => {
  // 假按钮：secDelivery('今日订单') 会给 #dvNew / #dvNewPick 绑点击
  function fakeBtn() {
    const b = { textContent: '', _h: {}, addEventListener(t, fn) { b._h[t] = fn; }, click() { if (b._h.click) b._h.click(); } };
    return b;
  }
  const dvNew = fakeBtn(), dvPick = fakeBtn();
  const dvMsg = { textContent: '' };
  const sheetSub = { textContent: '' };
  put(g, '$', sel => (sel === '#dvNew' ? dvNew : sel === '#dvNewPick' ? dvPick : sel === '#dvMsg' ? dvMsg : sel === '#sheetSub' ? sheetSub : { textContent: '', innerHTML: '', addEventListener() {} }));
  ev(g, `setTabs = function () {};`);
  ev(g, `globalThis.__B = { innerHTML: '' };`);
  // 生产口径门店表：广州 1 家 + 深圳 1 家，成都 0 家（生产种子成都 0 家）
  ev(g, `GAME.state.stores.list = [
    { id: 3, name: '行无疆·广州1店', city: '广州', zone: '写字楼区域', lat: 23.125, lng: 113.319 },
    { id: 4, name: '行无疆·深圳1店', city: '深圳', zone: '居民区', lat: 22.518, lng: 113.937 }
  ];`);
  put(g, 'DeliveryMap', { city: () => '成都' }); // 当前城市成都，本城无店
  ev(g, `secDelivery(globalThis.__B, '今日订单')`);
  dvNew.click();
  expect(ev(g, `GAME.state.delivery.orders[GAME.state.delivery.orders.length - 1].storeId`)).toBe(3); // 回退广州店（总部所在城市）
  expect(dvMsg.textContent).toContain('行无疆·广州1店');
  // 列表里没有广州店：回退第一家（深圳店）
  ev(g, `GAME.state.stores.list = [
    { id: 4, name: '行无疆·深圳1店', city: '深圳', zone: '居民区', lat: 22.518, lng: 113.937 },
    { id: 1, name: '行无疆·上海1店', city: '上海', zone: '交通枢纽', lat: 31.204, lng: 121.4263 }
  ];`);
  dvNew.click();
  expect(ev(g, `GAME.state.delivery.orders[GAME.state.delivery.orders.length - 1].storeId`)).toBe(4); // 回退 stores[0]
  expect(dvMsg.textContent).toContain('行无疆·深圳1店');
  // 对照：本城有店时直接取本城店（自提按钮同款逻辑）
  put(g, 'DeliveryMap', { city: () => '深圳' });
  dvPick.click();
  const last = ev(g, `GAME.state.delivery.orders[GAME.state.delivery.orders.length - 1]`);
  expect(last.storeId).toBe(4);
  expect(last.type).toBe('pickup');
  expect(dvMsg.textContent).toContain('行无疆·深圳1店');
});
