/* v3.09 深查 B 组（财务三单 + 质量安全 + 全域抽查）：
 * 负罚息/假类型金额/重复单据不得绕三单刷钱或绕大事门；
 * 原型键与写坏的票据标记不得污染或凭空造票；按票面先付后
 * 余款等补票期间不得改走差额作废提前付清；到期挂账快进与
 * 逐日推进结果一致；复巡合并问题单不得顺延整改期限。
 * 另抽查文案禁令、死按钮与 68 店性能预算（只测不改预算）。 */
import { test, expect } from 'vitest';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createGame, ev } from './harness.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const load = (g, f) => runInContext(fs.readFileSync(path.join(SB, f), 'utf8'), g, { filename: f });
const J = (g, code) => JSON.parse(ev(g, `JSON.stringify(${code})`));
const cash = g => ev(g, 'GAME.state.money.cash');
const ARCH_WORDS = /状态机|决策引擎|规则引擎|模型口径|内部模型|工作台皮肤|指挥中心|LLM|GOAP|模块|接口|数据库|缓存|渲染|组件|引擎|算法|系数|因子/;

function finGame() {
  const g = createGame();
  load(g, 'dish/dishes.js');
  load(g, 'kitchen/kitchen.js');
  return g;
}
function orderN(g, n, qty) {
  for (let i = 0; i < n; i++) expect(J(g, `kitchenPlaceOrder('sup-meat', ${qty})`).ok).toBe(true);
}
const rowOf = (g, id) => J(g, 'finPayInfo()').rows.find(r => r.id === id);

function qaGame() {
  const g = createGame();
  ev(g, 'seedTalent(); seedAppr(); seedCross();');
  ev(g, `GAME.state.money.cash = 500000;
    GAME.state.stores.list = [
      { id: 2, name: '行无疆·北京1店', city: '北京', zone: '朝阳', kind: '粤菜',
        revenue: 8000, health: 70, rating: 4.1, mgr: '李店长', status: '营业中' },
      { id: 3, name: '行无疆·广州1店', city: '广州', zone: '天河', kind: '粤菜',
        revenue: 9000, health: 55, rating: 3.8, mgr: '王店长', status: '营业中' },
    ];`);
  return g;
}

test('财务：负罚息不得把大额货款打成小额绕大事门、少付刷钱', () => {
  const g = finGame();
  orderN(g, 1, 1000); // 应付 ¥17,850
  ev(g, `GAME.state.time.day = 216; kitchenSupplyAdvance(kitchenState(), 216);
    scmOpsAcceptDelivery('po1', 'normal');
    GAME.state.time.day = 252;
    kitchenState().supply.payables[0].lateFee = -17000;`);
  const row = rowOf(g, 'pay1');
  expect(row.lateFee).toBe(0);
  const cash0 = cash(g);
  const gate = J(g, `finPayApprove('pay1')`);
  expect(gate.ok).toBe(false);
  expect(gate.needFounderConfirm).toBe(true);
  expect(cash(g)).toBe(cash0);
  const r = J(g, `finPayApprove('pay1', { founderConfirmed: true })`);
  expect(r.ok).toBe(true);
  expect(r.paid).toBe(17850);
  expect(cash(g)).toBe(cash0 - 17850);
});

test('财务：金额写成字符串/重复采购单，缺发票的货款到期仍挂账不照旧付', () => {
  const g = finGame();
  orderN(g, 4, 100); // pay4 缺发票
  ev(g, `kitchenState().supply.payables[3].amount = '1785';
    kitchenState().supply.deliveries.push(
      JSON.parse(JSON.stringify(kitchenState().supply.deliveries[3])));`);
  const cash0 = cash(g);
  ev(g, 'GAME.state.time.day = 252; kitchenSupplyAdvance(kitchenState(), 252);');
  const pays = J(g, 'kitchenState().supply.payables');
  expect(pays.find(p => p.id === 'pay4').state).toBe('待付'); // 三单没齐，挂账
  expect(cash(g)).toBe(cash0 - 1785 * 2); // 只付三单齐的 pay1/pay2，pay3 票面不符也挂账
});

test('财务：应付金额坏成 NaN 不得零元销账', () => {
  const g = finGame();
  orderN(g, 1, 100);
  ev(g, 'kitchenState().supply.payables[0].amount = NaN;');
  const cash0 = cash(g);
  ev(g, 'GAME.state.time.day = 252; kitchenSupplyAdvance(kitchenState(), 252);');
  expect(cash(g)).toBe(cash0);
  expect(ev(g, 'kitchenState().supply.payables[0].state')).not.toBe('已付');
});

test('财务：原型键应付编号催票不污染全局，写坏的造票标记不凭空造票', () => {
  const g = finGame();
  orderN(g, 4, 100); // pay4 缺发票
  ev(g, `kitchenState().supply.payables[3].id = '__proto__';`);
  const r = J(g, `finPayChaseInvoice('__proto__')`);
  expect(r.ok).toBe(true);
  expect(ev(g, '({}).etaDay')).toBeUndefined();
  expect(ev(g, 'Object.prototype.docNo')).toBeUndefined();
  expect(rowOf(g, '__proto__').status).toBe('挂账等发票');

  const g2 = finGame();
  orderN(g2, 4, 100);
  ev(g2, `GAME.state.money.finPayReview = { seq: 0, ledger: [],
      docs: { pay4: { fixed: true, waived: true } } };
    GAME.state.time.day = 216; kitchenSupplyAdvance(kitchenState(), 216);
    scmOpsAcceptDelivery('po4', 'normal');`);
  const row = rowOf(g2, 'pay4');
  expect(row.matched).toBe(false);
  expect(row.status).toBe('缺发票');
  expect(row.canChase).toBe(true);
});

test('财务：按票面先付后余款等补票，期间不得差额作废提前付清、文案不说票面多开', () => {
  const g = finGame();
  orderN(g, 7, 100); // pay7 票面少开
  ev(g, `GAME.state.time.day = 216; kitchenSupplyAdvance(kitchenState(), 216);
    scmOpsAcceptDelivery('po7', 'normal');`);
  expect(J(g, `finPayPartial('pay7')`).ok).toBe(true);
  const row = rowOf(g, 'pay7');
  expect(row.status).toBe('等补票');
  expect(row.canWaivePay).toBe(false);
  expect(row.canReissue).toBe(false);
  expect(row.invoiceText).toContain('补票');
  expect(row.invoiceText).not.toContain('比应付多');
  const cash0 = cash(g);
  expect(J(g, `finPayWaiveAndPay('pay7')`).ok).toBe(false);
  expect(cash(g)).toBe(cash0);
  // 补票到齐照常付余款，总额不双扣
  ev(g, 'GAME.state.time.day = 219;');
  expect(rowOf(g, 'pay7').matched).toBe(true);
  expect(J(g, `finPayApprove('pay7')`).paid).toBe(107);
});

test('财务：退回重开票在途时不得改走差额作废，须等新票', () => {
  const g = finGame();
  orderN(g, 3, 100); // pay3 票面多开
  ev(g, `GAME.state.time.day = 216; kitchenSupplyAdvance(kitchenState(), 216);
    scmOpsAcceptDelivery('po3', 'normal');`);
  expect(J(g, `finPayReissueInvoice('pay3')`).ok).toBe(true);
  expect(rowOf(g, 'pay3').canWaivePay).toBe(false);
  const cash0 = cash(g);
  expect(J(g, `finPayWaiveAndPay('pay3')`).ok).toBe(false);
  expect(cash(g)).toBe(cash0);
  ev(g, 'GAME.state.time.day = 219;');
  expect(J(g, `finPayApprove('pay3')`).paid).toBe(1785);
});

test('财务快进一致：一次跳到账期后与逐日推进，挂账货款付清结果一致', () => {
  const run = jump => {
    const g = finGame();
    orderN(g, 4, 100);
    const cash0 = cash(g);
    if (jump) {
      ev(g, 'GAME.state.time.day = 260; kitchenSupplyAdvance(kitchenState(), 260);');
    } else {
      for (let d = 215; d <= 260; d++) {
        ev(g, `GAME.state.time.day = ${d}; kitchenSupplyAdvance(kitchenState(), ${d});`);
      }
    }
    return {
      delta: cash(g) - cash0,
      states: J(g, 'kitchenState().supply.payables.map(p => p.state + ":" + p.lateFee)'),
    };
  };
  expect(run(true)).toEqual(run(false));
});

test('质量：逾期问题单复巡合并不得顺延整改期限、不得抹掉逾期与停业建议', () => {
  const g = qaGame();
  const r = J(g, 'qaInspDispatch(2)'); // 严重，限 214+3
  expect(r.issue.dueDay).toBe(217);
  ev(g, 'GAME.state.time.day = 219; gDay = 219;'); // 逾期 2 天
  let issue = J(g, 'qaInspInfo()').issues.find(x => x.storeId === 2);
  expect(issue).toMatchObject({ overdueDays: 2, canStop: true });
  expect(ev(g, 'GAME.state.stores.list[0].health')).toBe(68); // 逾期扣 2 分
  const cash0 = cash(g);
  const again = J(g, 'qaInspDispatch(2)'); // 复巡合并到原单
  expect(again.ok).toBe(true);
  expect(cash(g)).toBe(cash0 - 1200);
  issue = J(g, 'qaInspInfo()').issues.find(x => x.storeId === 2);
  expect(issue.dueDay).toBe(217); // 期限不顺延
  expect(issue.overdueDays).toBe(2);
  expect(issue.canStop).toBe(true);
  expect(ev(g, 'GAME.state.stores.list[0].health')).toBe(68); // 不重复扣
});

test('全域抽查：两页文案无实现词无裸第X天，按钮都有绑定动作', () => {
  const g = finGame();
  orderN(g, 7, 100);
  ev(g, `GAME.state.time.day = 216; kitchenSupplyAdvance(kitchenState(), 216);
    scmOpsAcceptDelivery('po7', 'normal');`);
  const finHtml = ev(g, 'finPayHTML()');
  expect(finHtml).not.toMatch(ARCH_WORDS);
  expect(finHtml).not.toMatch(/第\s*\d+\s*天/);
  expect(finHtml).toContain('data-finpay=');
  const bound = ev(g, `var n = 0;
    var btns = ['chase:pay4', 'partial:pay7'].map(function (v) {
      return { dataset: { finpay: v }, addEventListener: function () { n++; } };
    });
    finPayBind({ querySelectorAll: function () { return btns; },
      querySelector: function () { return null; } }, function () {});
    n;`);
  expect(bound).toBe(2);

  const q = qaGame();
  J(q, 'qaInspDispatch(2)');
  const qaHtml = ev(q, 'qaInspHTML()');
  expect(qaHtml).not.toMatch(ARCH_WORDS);
  expect(qaHtml).not.toMatch(/第\s*\d+\s*天/);
  expect(qaHtml).toContain('data-qainsp=');
});

test('全域抽查：68 店巡检计划与财务三单页读数在 150ms 预算内', () => {
  const g = qaGame();
  ev(g, `GAME.state.stores.list = [];
    for (var i = 0; i < 68; i++) {
      GAME.state.stores.list.push({ id: i + 1, name: '行无疆·店' + i, city: '上海',
        health: 60 + (i % 40), mgr: '店长' + i, status: '营业中', revenue: 5000 });
    }`);
  let t0 = Date.now();
  const info = J(g, 'qaInspInfo()');
  ev(g, 'qaInspHTML()');
  const qaMs = Date.now() - t0;
  expect(info.plan.length).toBe(68);
  expect(qaMs).toBeLessThan(150);

  const f = finGame();
  orderN(f, 68, 10);
  t0 = Date.now();
  const fin = J(f, 'finPayInfo()');
  ev(f, 'finPayHTML()');
  const finMs = Date.now() - t0;
  expect(fin.rows.length).toBe(68);
  expect(finMs).toBeLessThan(150);
  // 实测数留痕（汇报引用）
  console.log(`v309 perf: qa68=${qaMs}ms fin68=${finMs}ms`);
});
