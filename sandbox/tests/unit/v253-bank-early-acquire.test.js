/* twin v2.53 · 早付折扣与收单签约开放（开发组 C）。
 * 早付：跟供应商谈条款（等级定档 A 2% / B 1.5% / C 1%，关系够铁
 * +0.5 个点封顶 2.5%），下单起 10 天内付清真省真销账；经银行付
 * 用自己的现金、不欠银行，与付款融资分清。收单：须先有户，各行
 * 费率表集中常量，营收按现金 15% / 扫码 60% / 刷卡 25% 拆分，
 * 手续费按日真扣，换行改签旧约作废。默认不开零变化。 */
import { test, expect } from 'vitest';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createGameWithNewMods } from './newmods-harness.js';
import { ev } from './harness.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
function fresh() {
  const g = createGameWithNewMods();
  runInContext(fs.readFileSync(path.join(SB, 'geobase.js'), 'utf8'), g, { filename: 'geobase.js' });
  runInContext(fs.readFileSync(path.join(SB, 'kitchen/kitchen.js'), 'utf8'), g, { filename: 'kitchen/kitchen.js' });
  return g;
}
function J(g, code) { return JSON.parse(ev(g, `JSON.stringify(${code})`)); }
const cash = g => ev(g, 'GAME.state.money.cash');
const loan = g => ev(g, 'GAME.state.money.loan');

test('零变化：没谈早付、没签收单，开局数字与推进都不动钱', () => {
  const g = fresh();
  expect(cash(g)).toBe(12665700);
  expect(J(g, 'bankAcquireView()').signed).toBe(false);
  expect(ev(g, 'kitchenState().suppliers.every(s => !s.earlyPay)')).toBe(true);
  expect(J(g, 'kitchenPayablesView()').length).toBe(0);
  ev(g, 'GAME.state.stores.list.forEach(s => s.revenue = 20000)');
  ev(g, 'GAME.state.time.day = 217; bankDailyTick()');
  expect(cash(g)).toBe(12665700); // 没签收单不扣手续费
  expect(loan(g)).toBe(1800000);
});

test('早付折扣：谈条款按等级定档，10 天内付清真省真销账，重复付拦截', () => {
  const g = fresh();
  const nego = J(g, "kitchenNegotiateEarlyPay('sup-meat')");
  expect(nego.ok).toBe(true);
  expect(nego.grade).toBe('A');
  expect(nego.rate).toBe(0.02);
  // 冷却期内重谈被拒
  expect(J(g, "kitchenNegotiateEarlyPay('sup-meat')").ok).toBe(false);
  const ord = J(g, "kitchenPlaceOrder('sup-meat', 1000)");
  expect(ord.ok).toBe(true);
  const pay = J(g, 'kitchenState().supply.payables[0]');
  expect(pay.amount).toBe(17850);
  expect(pay.createdDay).toBe(214);
  const q = J(g, `kitchenEarlyPayQuote('${pay.id}')`);
  expect(q.inWindow).toBe(true);
  expect(q.discount).toBe(357);
  expect(q.payAmount).toBe(17493);
  const cash0 = cash(g);
  const rel0 = ev(g, "kitchenSupplierById('sup-meat').rel");
  const res = J(g, `kitchenPayPayableEarly('${pay.id}')`);
  expect(res.ok).toBe(true);
  expect(res.discount).toBe(357);
  expect(res.paid).toBe(17493);
  expect(cash(g)).toBe(cash0 - 17493); // 只出折后额，折扣不另进账
  const after = J(g, 'kitchenState().supply.payables[0]');
  expect(after.state).toBe('已付');
  expect(after.earlyDiscount).toBe(357);
  expect(ev(g, "kitchenSupplierById('sup-meat').totalPaid")).toBe(17493);
  expect(ev(g, "kitchenSupplierById('sup-meat').rel")).toBe(rel0 + 2);
  // 重复付拦截，钱不动
  expect(J(g, `kitchenPayPayableEarly('${pay.id}')`).ok).toBe(false);
  expect(cash(g)).toBe(cash0 - 17493);
  // 已销账的应付到期日推进不再扣第二次
  ev(g, 'GAME.state.time.day = 260; kitchenSupplyAdvance(kitchenState(), 260)');
  expect(cash(g)).toBe(cash0 - 17493);
});

test('早付档位：关系够铁加半个点封顶 2.5%，C 级只给 1%，关系太僵不谈', () => {
  const g = fresh();
  ev(g, "kitchenSupplierById('sup-meat').rel = 85"); // A 级 + 关系够铁
  const veg = J(g, "kitchenNegotiateEarlyPay('sup-meat')");
  expect(veg.rate).toBe(0.025);
  // 把一家打到 C 级再谈
  ev(g, "var s = kitchenSupplierById('sup-frozen'); s.qualityScore = 50; s.onTime = 80; s.rel = 50; kitchenRegradeSupplier('sup-frozen')");
  expect(ev(g, "kitchenGradeRec(kitchenSupplierById('sup-frozen')).grade")).toBe('C');
  expect(J(g, "kitchenNegotiateEarlyPay('sup-frozen')").rate).toBe(0.01);
  ev(g, "kitchenSupplierById('sup-sea').rel = 40");
  expect(J(g, "kitchenNegotiateEarlyPay('sup-sea')").ok).toBe(false);
  expect(ev(g, "kitchenSupplierById('sup-sea').earlyPay || null")).toBeNull();
});

test('过了 10 天窗口提前付付全额；到期/逾期不走提前付', () => {
  const g = fresh();
  J(g, "kitchenNegotiateEarlyPay('sup-meat')");
  J(g, "kitchenPlaceOrder('sup-meat', 1000)");
  const payId = ev(g, 'kitchenState().supply.payables[0].id');
  ev(g, 'GAME.state.time.day = 225'); // 下单后第 11 天，窗口过了、还没到期
  const q = J(g, `kitchenEarlyPayQuote('${payId}')`);
  expect(q.inWindow).toBe(false);
  expect(q.discount).toBe(0);
  const cash0 = cash(g);
  const res = J(g, `kitchenPayPayableEarly('${payId}')`);
  expect(res.ok).toBe(true);
  expect(res.paid).toBe(17850);
  expect(cash(g)).toBe(cash0 - 17850);

  const g2 = fresh();
  J(g2, "kitchenPlaceOrder('sup-meat', 1000)");
  const pid2 = ev(g2, 'kitchenState().supply.payables[0].id');
  ev(g2, 'GAME.state.time.day = 253'); // 已过 38 天账期
  expect(J(g2, `kitchenPayPayableEarly('${pid2}')`).ok).toBe(false);
  ev(g2, "kitchenState().supply.payables[0].state = '逾期'");
  expect(J(g2, `kitchenPayPayableEarly('${pid2}')`).ok).toBe(false);
  expect(cash(g2)).toBe(12665700);
});

test('现金不够提前付：整笔拒绝零副作用', () => {
  const g = fresh();
  J(g, "kitchenNegotiateEarlyPay('sup-meat')");
  J(g, "kitchenPlaceOrder('sup-meat', 1000)");
  const payId = ev(g, 'kitchenState().supply.payables[0].id');
  ev(g, 'GAME.state.money.cash = 1000');
  const res = J(g, `kitchenPayPayableEarly('${payId}')`);
  expect(res.ok).toBe(false);
  expect(cash(g)).toBe(1000);
  expect(ev(g, 'kitchenState().supply.payables[0].state')).toBe('待付');
  expect(ev(g, "kitchenSupplierById('sup-meat').totalPaid")).toBe(0);
  expect(ev(g, 'kitchenState().ledger.filter(e => e.kind === "提前付货款").length')).toBe(0);
});

test('经银行早付：须先有户，用自己的现金不欠银行，与付款融资不双扣', () => {
  const g = fresh();
  J(g, "kitchenNegotiateEarlyPay('sup-meat')");
  J(g, "kitchenPlaceOrder('sup-meat', 1000)");
  const payId = ev(g, 'kitchenState().supply.payables[0].id');
  // 没户的行付不了，钱不动
  expect(J(g, `bankPaySupplierEarly({payableId:'${payId}', bankId:'cmb'})`).ok).toBe(false);
  expect(cash(g)).toBe(12665700);
  const loan0 = loan(g);
  const res = J(g, `bankPaySupplierEarly({payableId:'${payId}'})`); // 缺省基本户工行
  expect(res.ok).toBe(true);
  expect(res.bankId).toBe('icbc');
  expect(res.discount).toBe(357);
  expect(cash(g)).toBe(12665700 - 17493);
  expect(loan(g)).toBe(loan0); // 不是借款，债务一分不涨
  expect(ev(g, 'bankStateData().bankLoans.length')).toBe(0);
  expect(ev(g, 'kitchenState().supply.payables[0].state')).toBe('已付');
  // 没选应付被拒
  expect(J(g, 'bankPaySupplierEarly({})').ok).toBe(false);
});

test('收单签约：须先有户，手续费按营收拆分按日真扣，同日不重复扣', () => {
  const g = fresh();
  expect(J(g, "bankSignAcquire('cmb')").ok).toBe(false); // 招行还没户
  expect(J(g, 'bankAcquireView()').signed).toBe(false);
  const sign = J(g, "bankSignAcquire('icbc')");
  expect(sign.ok).toBe(true);
  expect(sign.rate).toEqual({ scan: 0.003, card: 0.005 });
  // 同行重复签幂等
  expect(J(g, "bankSignAcquire('icbc')").ok).toBe(true);
  ev(g, 'GAME.state.stores.list.forEach((s, i) => s.revenue = i === 0 ? 100000 : 0)');
  ev(g, 'GAME.state.time.day = 215; bankDailyTick()');
  // 营收 10 万：扫码 6 万×0.30% + 刷卡 2.5 万×0.50% = 180+125=305
  expect(cash(g)).toBe(12665700 - 305);
  const view = J(g, 'bankAcquireView()');
  expect(view.signed).toBe(true);
  expect(view.totalFee).toBe(305);
  expect(view.last.scanAmt).toBe(60000);
  expect(view.last.cardAmt).toBe(25000);
  expect(view.last.cashAmt).toBe(15000);
  // 同一天再结算不重复扣
  expect(J(g, 'bankAcquireSettle(215)').skipped).toBe(true);
  expect(cash(g)).toBe(12665700 - 305);
});

test('收单换行改签：旧约作废按新行费率扣；现金不够手续费记欠往后一起扣', () => {
  const g = fresh();
  J(g, "bankSignAcquire('icbc')");
  ev(g, 'GAME.state.stores.list.forEach((s, i) => s.revenue = i === 0 ? 100000 : 0)');
  ev(g, 'GAME.state.time.day = 215; bankDailyTick()');
  expect(cash(g)).toBe(12665700 - 305);
  J(g, "bankOpenAccount('gzrcb', 'general')");
  const sign2 = J(g, "bankSignAcquire('gzrcb')");
  expect(sign2.ok).toBe(true);
  expect(sign2.rate).toEqual({ scan: 0.0023, card: 0.0043 });
  ev(g, 'GAME.state.time.day = 216; bankDailyTick()');
  // 广州农商行：6 万×0.23% + 2.5 万×0.43% = 138+107.5 → 246
  expect(cash(g)).toBe(12665700 - 305 - 246);
  expect(J(g, 'bankAcquireView()').bankId).toBe('gzrcb');
  // 现金不够：手续费记欠，不丢账
  ev(g, 'GAME.state.money.cash = 0');
  ev(g, 'GAME.state.time.day = 217; bankDailyTick()');
  expect(cash(g)).toBe(0);
  expect(J(g, 'bankAcquireView()').feeDue).toBe(246);
  ev(g, 'GAME.state.money.cash = 10000');
  ev(g, 'GAME.state.time.day = 218; bankDailyTick()');
  expect(cash(g)).toBe(10000 - 492); // 欠的 + 当天的，一起扣清
  expect(J(g, 'bankAcquireView()').feeDue).toBe(0);
});

test('收单费率表：15 家行齐全，本地行最便宜；旧档懒补齐不回放历史', () => {
  const g = fresh();
  const rates = J(g, 'bankAcquireView()').rates;
  expect(rates.length).toBe(15);
  expect(rates.every(r => r.scan > 0 && r.card > r.scan)).toBe(true);
  const cheapest = rates.reduce((a, b) => (b.scan < a.scan ? b : a));
  expect(cheapest.bankId).toBe('gzrcb');
  // 旧档只有 acquireBankId：补齐结算账，基线对齐今天不追扣
  ev(g, "bankStateData().acquire = null; bankStateData().acquireBankId = 'icbc'");
  ev(g, 'GAME.state.stores.list.forEach((s, i) => s.revenue = i === 0 ? 100000 : 0)');
  expect(J(g, 'bankAcquireView()').signed).toBe(true);
  expect(cash(g)).toBe(12665700);
  ev(g, 'GAME.state.time.day = 215; bankDailyTick()');
  expect(cash(g)).toBe(12665700 - 305); // 只扣签约基线之后的一天
  // 损坏的收单状态自愈为未签，不动钱
  ev(g, "GAME.state.bank.acquire = { bankId: 'nosuchbank' }; GAME.state.bank.acquireBankId = 'nosuchbank'");
  expect(J(g, 'bankAcquireView()').signed).toBe(false);
  expect(cash(g)).toBe(12665700 - 305);
});

test('界面与入口：银行页有收单与早付，供应链页有谈折扣与提前付，文案干净', () => {
  const g = fresh();
  J(g, "kitchenNegotiateEarlyPay('sup-meat')");
  J(g, "kitchenPlaceOrder('sup-meat', 1000)");
  const supply = ev(g, 'bankFinanceSupplyHtml(bankReport())');
  expect(supply).toContain('提前付供应商货款');
  expect(supply).toContain('白云肉联食品');
  expect(supply).toContain('早付折扣省');
  expect(supply).toContain('data-bank-earlypay');
  expect(ev(g, 'typeof GAME.mut.bank.signAcquire')).toBe('function');
  expect(ev(g, 'typeof GAME.mut.bank.paySupplierEarly')).toBe('function');
  expect(ev(g, 'typeof GAME.sel.bankAcquire')).toBe('function');
  expect(ev(g, 'typeof GAME.mut.kitchen.negotiateEarlyPay')).toBe('function');
  expect(ev(g, 'typeof GAME.mut.kitchen.payPayableEarly')).toBe('function');
  expect(ev(g, 'typeof GAME.sel.kitchenPayables')).toBe('function');
  const kHtml = ev(g, `(function(){ var body = { innerHTML: '', querySelectorAll: function(){ return []; }, querySelector: function(){ return null; } };
    kitchenTabSupply(body, null, null, null); return body.innerHTML; })()`);
  expect(kHtml).toContain('早付折扣');
  expect(kHtml).toContain('data-ksearlypay');
  expect(kHtml).toContain('现在付赶得上早付折扣');
  for (const banned of ['状态机', '决策引擎', '规则引擎', '内部模型', '模型口径', '工作台皮肤', 'LLM', 'GOAP']) {
    expect(supply).not.toContain(banned);
    expect(kHtml).not.toContain(banned);
  }
});
