/* v3.07 A 组（财务管理中心按真实餐饮公司经营逻辑校准）：
 * 供应商付款审核（三单匹配）——到期付款前采购单/验收单/发票
 * 三张对齐才放行；缺发票、票面多开少开、验收退货冲了应付票
 * 却没重开的，到期挂账顺延不算逾期不罚息，财务催票/退回重开，
 * 票到齐次日付；可提前催票保账期与早付折扣，可按票面先付一截
 * 余款等补票，可按验收金额付清差额作废；提前付图折扣票须先齐；
 * 亲手放行满 ¥10,000 过大事门。钱只走中央厨房应付账与公司现金，
 * 拒绝零副作用，默认开局零变化，坏数据清洗。 */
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
const cash = g => ev(g, 'GAME.state.money.cash');
const rowOf = (g, id) => J(g, 'finPayInfo()').rows.find(r => r.id === id);
const ARCH_WORDS = /状态机|决策引擎|规则引擎|模型口径|内部模型|工作台皮肤|指挥中心|LLM|GOAP|模块|接口|数据库|缓存|渲染|组件|引擎|算法|系数|因子/;
function orderN(g, n, qty) {
  for (let i = 0; i < n; i++) {
    expect(J(g, `kitchenPlaceOrder('sup-meat', ${qty})`).ok).toBe(true);
  }
}
function arriveAndAccept(g, day, ids) {
  ev(g, `GAME.state.time.day = ${day}; kitchenSupplyAdvance(kitchenState(), ${day});`);
  ids.forEach(id => expect(J(g, `scmOpsAcceptDelivery('${id}', 'normal')`).ok).toBe(true));
}

test('默认开局零变化：只看付款审核不动现金、不落新账，财务中心有这页真账', () => {
  const g = newGame();
  const cash0 = cash(g);
  const info = J(g, 'finPayInfo()');
  expect(info.ok).toBe(true);
  expect(info.rows).toEqual([]);
  expect(info.totalDue).toBe(0);
  expect(info.dateText).toMatch(/^\d{4}年\d{1,2}月\d{1,2}日$/);
  expect(cash(g)).toBe(cash0);
  expect(ev(g, `'finPayReview' in GAME.state.money`)).toBe(false);
  const mod = J(g, `deptById('fin').mods.find(m => m.t === '供应商付款审核')`);
  expect(mod.sp).toBe('finpay');
  const html = ev(g, 'finPayHTML()');
  expect(html).toContain('三张对齐才放行付款');
  expect(html).toContain('不算逾期、不罚息');
  expect(html).not.toMatch(ARCH_WORDS);
  expect(html).not.toMatch(/第\s*\d+\s*天/);
});

test('三单齐才放行：等验收单时拒绝零副作用，齐了满线先拍板再真付真销账', () => {
  const g = newGame();
  orderN(g, 1, 1000); // po1 / pay1，发票随货到、票面与应付一致
  ev(g, 'GAME.state.time.day = 216; kitchenSupplyAdvance(kitchenState(), 216);');
  const cash0 = cash(g);
  const early = J(g, `finPayApprove('pay1', { founderConfirmed: true })`);
  expect(early.ok).toBe(false);
  expect(early.reason).toContain('等验收单');
  expect(cash(g)).toBe(cash0);
  expect(ev(g, `kitchenState().supply.payables[0].state`)).toBe('待付');

  expect(J(g, `scmOpsAcceptDelivery('po1', 'normal')`).ok).toBe(true);
  const row = rowOf(g, 'pay1');
  expect(row).toMatchObject({ status: '三单齐，可付款', matched: true, amount: 17850 });
  expect(row.acceptText).toContain('验收单 YS-');
  // 满 ¥10,000 亲手放行须拍板：没确认一分不动
  const gate = J(g, `finPayApprove('pay1')`);
  expect(gate.ok).toBe(false);
  expect(gate.needFounderConfirm).toBe(true);
  expect(cash(g)).toBe(cash0);
  const r = J(g, `finPayApprove('pay1', { founderConfirmed: true })`);
  expect(r.ok).toBe(true);
  expect(r.docNo).toMatch(/^FK-\d{8}-\d{3}$/);
  expect(r.paid).toBe(17850);
  expect(cash(g)).toBe(cash0 - 17850);
  expect(ev(g, `kitchenState().supply.payables[0].state`)).toBe('已付');
  expect(J(g, `finPayApprove('pay1', { founderConfirmed: true })`).ok).toBe(false);
  expect(cash(g)).toBe(cash0 - 17850); // 不重复付
});

test('缺发票：提前付被拦零副作用，提前催票两天到票，齐了放行', () => {
  const g = newGame();
  orderN(g, 4, 100); // pay4 发票没随货到
  expect(rowOf(g, 'pay4')).toMatchObject({ status: '缺发票', canChase: true });
  const cash0 = cash(g);
  const blocked = J(g, `kitchenPayPayableEarly('pay4')`);
  expect(blocked.ok).toBe(false);
  expect(blocked.reason).toContain('催票');
  expect(cash(g)).toBe(cash0);
  expect(ev(g, `kitchenState().supply.payables.find(p => p.id === 'pay4').state`)).toBe('待付');

  const chase = J(g, `finPayChaseInvoice('pay4')`);
  expect(chase.ok).toBe(true);
  expect(chase.etaDay).toBe(216);
  expect(chase.etaText).toMatch(/^\d{4}年\d{1,2}月\d{1,2}日$/);
  expect(J(g, `finPayChaseInvoice('pay4')`).ok).toBe(false); // 不重复催
  arriveAndAccept(g, 216, ['po4']);
  expect(rowOf(g, 'pay4')).toMatchObject({ status: '三单齐，可付款', matched: true });
  const r = J(g, `finPayApprove('pay4')`); // ¥1,785 没满线，不用拍板
  expect(r.ok).toBe(true);
  expect(r.paid).toBe(1785);
  expect(cash(g)).toBe(cash0 - 1785);
  expect(r.text).toContain('提前催齐');
});

test('到期三单不齐挂账顺延：不逾期不罚息，自动催票/退票，票到齐次日照常付', () => {
  const g = newGame();
  orderN(g, 4, 100); // pay3 票面多开、pay4 缺发票，pay1/pay2 三单齐
  const cash0 = cash(g);
  const rel0 = ev(g, `kitchenSupplierById('sup-meat').rel`);
  ev(g, 'GAME.state.time.day = 252; kitchenSupplyAdvance(kitchenState(), 252);');
  const pays = J(g, 'kitchenState().supply.payables');
  expect(pays.find(p => p.id === 'pay1').state).toBe('已付');
  expect(pays.find(p => p.id === 'pay2').state).toBe('已付');
  for (const id of ['pay3', 'pay4']) {
    const p = pays.find(x => x.id === id);
    expect(p.state).toBe('待付'); // 挂账顺延，不是逾期
    expect(p.lateFee).toBe(0);
  }
  expect(cash(g)).toBe(cash0 - 1785 * 2); // 只付了三单齐的两笔
  const info = J(g, 'finPayInfo()');
  expect(info.heldCount).toBe(2);
  expect(info.heldSum).toBe(1785 * 2);
  // 催票两天到、退票重开三天到，到日子日推进照常付清，仍无罚息
  ev(g, 'GAME.state.time.day = 254; kitchenSupplyAdvance(kitchenState(), 254);');
  expect(ev(g, `kitchenState().supply.payables.find(p => p.id === 'pay4').state`)).toBe('已付');
  expect(ev(g, `kitchenState().supply.payables.find(p => p.id === 'pay3').state`)).toBe('待付');
  ev(g, 'GAME.state.time.day = 255; kitchenSupplyAdvance(kitchenState(), 255);');
  const done = J(g, 'kitchenState().supply.payables');
  expect(done.every(p => p.state === '已付' && p.lateFee === 0)).toBe(true);
  expect(cash(g)).toBe(cash0 - 1785 * 4); // 四笔各付一次，不多扣
  expect(ev(g, `kitchenSupplierById('sup-meat').rel`)).toBeGreaterThanOrEqual(rel0);
});

test('票面少开：按票面先付一截、余款挂账等补票，补票到齐付余款，总额不双扣', () => {
  const g = newGame();
  orderN(g, 7, 100); // pay7 票面 ¥1,678，应付 ¥1,785
  arriveAndAccept(g, 216, ['po7']);
  const row = rowOf(g, 'pay7');
  expect(row).toMatchObject({ status: '票面金额对不上', diff: -107, canPartial: true });
  const cash0 = cash(g);
  const part = J(g, `finPayPartial('pay7')`);
  expect(part.ok).toBe(true);
  expect(part).toMatchObject({ paid: 1678, rest: 107, etaDay: 219 });
  expect(cash(g)).toBe(cash0 - 1678);
  expect(ev(g, `kitchenState().supply.payables.find(p => p.id === 'pay7').amount`)).toBe(107);
  expect(J(g, `finPayApprove('pay7')`).ok).toBe(false); // 补票没到，余款不放行
  expect(cash(g)).toBe(cash0 - 1678);
  ev(g, 'GAME.state.time.day = 219;');
  expect(rowOf(g, 'pay7')).toMatchObject({ status: '三单齐，可付款', amount: 107 });
  const rest = J(g, `finPayApprove('pay7')`);
  expect(rest.ok).toBe(true);
  expect(rest.paid).toBe(107);
  expect(cash(g)).toBe(cash0 - 1785);
  expect(ev(g, `kitchenSupplierById('sup-meat').totalPaid`)).toBe(1785);
});

test('票面多开：退回重开三天新票到；或按验收金额付清、差额一分不付', () => {
  const g = newGame();
  orderN(g, 3, 100); // pay3 票面 ¥1,856，应付 ¥1,785
  arriveAndAccept(g, 216, ['po3']);
  expect(rowOf(g, 'pay3')).toMatchObject({ diff: 71, canReissue: true, canWaivePay: true });
  const cash0 = cash(g);
  const re = J(g, `finPayReissueInvoice('pay3')`);
  expect(re.ok).toBe(true);
  expect(re.etaDay).toBe(219);
  expect(J(g, `finPayReissueInvoice('pay3')`).ok).toBe(false);
  ev(g, 'GAME.state.time.day = 219;');
  expect(rowOf(g, 'pay3').matched).toBe(true);
  expect(J(g, `finPayApprove('pay3')`).paid).toBe(1785);
  expect(cash(g)).toBe(cash0 - 1785);

  const g2 = newGame();
  orderN(g2, 3, 100);
  arriveAndAccept(g2, 216, ['po3']);
  const cash2 = cash(g2);
  const waive = J(g2, `finPayWaiveAndPay('pay3')`);
  expect(waive.ok).toBe(true);
  expect(waive.paid).toBe(1785); // 多开的 ¥71 一分不付
  expect(waive.waivedDiff).toBe(71);
  expect(cash(g2)).toBe(cash2 - 1785);
});

test('验收退货咬合：退货冲了应付、原票面变多开，财务退票重开后才放行', () => {
  const g = newGame();
  orderN(g, 1, 1000);
  ev(g, 'GAME.state.time.day = 216; kitchenSupplyAdvance(kitchenState(), 216);');
  const acc = J(g, `scmOpsAcceptDelivery('po1', 'strict')`);
  expect(acc.ok).toBe(true);
  expect(acc.rejectValue).toBeGreaterThan(0);
  const row = rowOf(g, 'pay1');
  expect(row.amount).toBe(17850 - acc.rejectValue);
  expect(row.invoiceAmount).toBe(17850);
  expect(row.diff).toBe(acc.rejectValue);
  expect(row.canReissue).toBe(true);
  const cash0 = cash(g);
  expect(J(g, `finPayApprove('pay1', { founderConfirmed: true })`).ok).toBe(false);
  expect(cash(g)).toBe(cash0);
  expect(J(g, `finPayReissueInvoice('pay1')`).ok).toBe(true);
  ev(g, 'GAME.state.time.day = 219;');
  expect(rowOf(g, 'pay1').matched).toBe(true);
  const r = J(g, `finPayApprove('pay1', { founderConfirmed: true })`);
  expect(r.ok).toBe(true);
  expect(r.paid).toBe(row.amount);
  expect(cash(g)).toBe(cash0 - row.amount);
});

test('现金不够整笔拒绝零副作用；非采购应付不走三单、到期照旧付', () => {
  const g = newGame();
  orderN(g, 3, 100);
  arriveAndAccept(g, 216, ['po3']);
  ev(g, 'GAME.state.money.cash = 100;');
  const waive = J(g, `finPayWaiveAndPay('pay3')`);
  expect(waive.ok).toBe(false);
  expect(cash(g)).toBe(100);
  expect(ev(g, `kitchenState().supply.payables.find(p => p.id === 'pay3').state`)).toBe('待付');
  expect(rowOf(g, 'pay3').canWaivePay).toBe(true); // 差额作废已撤回，还能再办

  const g2 = newGame();
  ev(g2, `kitchenState().supply.payables.push({ id: 'pay-lock', supId: '',
    supName: '锁价结算', orderId: 'lock1', amount: 5000, dueDay: 214,
    state: '待付', lateFee: 0, note: '五花肉锁价差额' });`);
  expect(rowOf(g2, 'pay-lock')).toMatchObject({ gated: false, status: '照旧到期付' });
  expect(J(g2, `finPayApprove('pay-lock')`).ok).toBe(false);
  const cash0 = cash(g2);
  ev(g2, 'kitchenSupplyAdvance(kitchenState(), 214);');
  expect(cash(g2)).toBe(cash0 - 5000);
  expect(ev(g2, `kitchenState().supply.payables[0].state`)).toBe('已付');
});

test('坏数据清洗：写坏的催票记录不造票、不堵付款，页面照常打开', () => {
  const g = newGame();
  orderN(g, 4, 100);
  ev(g, `GAME.state.money.finPayReview = { seq: 'x', ledger: '坏',
    docs: { pay4: { etaDay: '明天', fixed: 'yes', partialPaid: -50, docNo: 7 },
      pay1: '坏', ['x'.repeat(80)]: { etaDay: 99999 } } };`);
  const info = J(g, 'finPayInfo()');
  expect(info.ok).toBe(true);
  expect(rowOf(g, 'pay4')).toMatchObject({ status: '缺发票', canChase: true });
  expect(J(g, `finPayChaseInvoice('pay4')`).ok).toBe(true);
  const html = ev(g, 'finPayHTML()');
  expect(html).toContain('已催票');
  expect(html).not.toMatch(ARCH_WORDS);
  // 工作台分发到这一页
  const out = ev(g, `var el = { innerHTML: '', querySelectorAll: () => [], querySelector: () => null };
    renderMod(el, deptById('fin'), deptById('fin').mods.find(m => m.sp === 'finpay'));
    el.innerHTML;`);
  expect(out).toContain('供应商付款审核');
  expect(out).toContain('白云肉联食品');
});
