/* v2.31 财务深水区：预算编制与滚动预测 / 偏差归因 / 资金池归集 / 理财。
 * 加载方式同 v230-supply.test.js（createGame + vm 直载模块）。
 * 基线账目：往总账 journalDaily 注入 2026 年 11 月整月真实科目行。 */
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
  load(g, 'bank/bank.js');
  load(g, 'finance/accounting.js');
  load(g, 'finance/ledger.js');
  load(g, 'finance/statements.js');
  load(g, 'finance/forecast.js');
  // 2026-11 整月账目（第 182–211 天）：日营收 ¥10,000，食材 38%，人工 ¥2,000/日，
  // 租金 ¥1,000/日，水电 ¥600/日，其他 ¥100/日，税费 ¥200/日
  ev(g, `for (var d = 182; d <= 211; d++) {
    GAME.state.money.journalDaily[d] = { byAcct: {
      rev_store: { inC: 1000000, outC: 0 }, food: { inC: 0, outC: 380000 },
      labor: { inC: 0, outC: 200000 }, rent: { inC: 0, outC: 100000 },
      util: { inC: 0, outC: 60000 }, misc: { inC: 0, outC: 10000 }, tax: { inC: 0, outC: 20000 } } };
  }`);
  return g;
}
const cash = g => ev(g, 'GAME.state.money.cash');

test('默认开局零变化：未下达预算、未动资金池时不种子、现金不动', () => {
  const g = newGame();
  const before = cash(g);
  ev(g, 'finBudgetDayTick(215)');
  expect(cash(g)).toBe(before);
  expect(ev(g, 'GAME.state.valuation && GAME.state.valuation.finBudget')).toBeFalsy();
});

test('预算下达：基线读近月账目，三档与自定比例，12 个月逐月利润对得上', () => {
  const g = newGame();
  const base = ev(g, 'finBudgetBaseline()');
  expect(base.revC).toBe(30000000);   // ¥30 万/月
  expect(base.foodC).toBe(11400000);
  expect(base.netC).toBe(6900000);    // 30万 − 23.1万成本
  const r = ev(g, `GAME.mut.finBudget.issue('steady')`);
  expect(r.ok).toBe(true);
  expect(r.budget.months.length).toBe(12);
  expect(r.budget.months[0].ym).toBe('2026-12');
  expect(r.budget.months[11].ym).toBe('2027-11');
  for (const m of r.budget.months) {
    expect(m.revC - m.foodC - m.laborC - m.rentC - m.utilC - m.otherC - m.taxC).toBe(m.netC);
    expect(m.orders).toBe(Math.round(m.revC / 3300));
  }
  const steadyRev = r.budget.totalRevC;
  const up = ev(g, `GAME.mut.finBudget.issue('enterprising')`);
  expect(up.budget.totalRevC).toBeGreaterThan(steadyRev);
  const down = ev(g, `GAME.mut.finBudget.issue('conservative')`);
  expect(down.budget.totalRevC).toBeLessThan(steadyRev);
  const custom = ev(g, 'GAME.mut.finBudget.issue(1.05)');
  expect(custom.budget.revBp).toBe(10500);
  expect(custom.budget.totalRevC).toBeGreaterThan(steadyRev);
  // 比例钳制 80%–130%
  expect(ev(g, 'GAME.mut.finBudget.issue(2)').budget.revBp).toBe(13000);
});

test('偏差归因：客流/客单/食材/人工/租金等逐项之和等于利润偏差', () => {
  const g = newGame();
  ev(g, `GAME.mut.finBudget.issue('steady')`);
  const bm = ev(g, 'finBudgetState().budget.months[0]');
  ev(g, `finBudgetState().actuals['2026-12'] = { ym: '2026-12', days: 30, orders: 8000,
    revC: 28000000, foodC: 11000000, laborC: 6200000, rentC: 3000000, utilC: 1700000, otherC: 300000, taxC: 500000 }`);
  const v = ev(g, `GAME.sel.finBudgetVariance('2026-12')`);
  expect(v.ok).toBe(true);
  expect(v.reconciled).toBe(true);
  expect(v.rows.reduce((n, r) => n + r.amtC, 0)).toBe(v.profitVarC);
  expect(v.actual.netC).toBe(5300000);
  const traffic = v.rows.find(r => r.key === 'traffic');
  const ticket = v.rows.find(r => r.key === 'ticket');
  expect(traffic.amtC).toBe((8000 - bm.orders) * 3300);
  expect(traffic.amtC + ticket.amtC).toBe(v.revVarC);
  expect(v.rows.find(r => r.key === 'labor').amtC).toBe(-(6200000 - bm.laborC));
  expect(v.rows.find(r => r.key === 'rent').amtC).toBe(-(3000000 - bm.rentC));
  expect(v.completionBp).toBe(Math.round(28000000 / bm.revC * 10000));
});

test('滚动预测：按已过月份完成率修正剩余月份预计', () => {
  const g = newGame();
  ev(g, `GAME.mut.finBudget.issue('steady')`);
  const dec = ev(g, 'finBudgetState().budget.months[0]');
  const jan = ev(g, 'finBudgetState().budget.months[1]');
  // 12 月实际只完成 80%
  ev(g, `finBudgetState().actuals['2026-12'] = { ym: '2026-12', days: 30, orders: 0,
    revC: ${Math.round(dec.revC * 0.8)}, foodC: 9000000, laborC: 6000000, rentC: 3000000, utilC: 1500000, otherC: 300000, taxC: 400000 }`);
  ev(g, 'GAME.state.time.day = 243'); // 2027-01-01
  const r = ev(g, 'GAME.mut.finBudget.rolling()');
  expect(r.ok).toBe(true);
  expect(r.elapsedMonths).toBe(1);
  expect(r.completionBp).toBe(8000);
  expect(r.factorBp).toBe(9000); // 完成率影响权重 50%
  const janAfter = ev(g, 'finBudgetState().budget.months[1]');
  expect(janAfter.forecast.revC).toBe(Math.round(jan.revC * 0.9));
  expect(janAfter.forecast.rentC).toBe(jan.rentC); // 租金不随营收缩
  expect(r.forecastRevC).toBeLessThan(ev(g, 'finBudgetState().budget.totalRevC'));
});

test('资金池归集：各户留足安全垫，闲置全进基本户，总额恒等于现金', () => {
  const g = newGame();
  ev(g, 'GAME.mut.money.borrowOp385(1000000)');
  const ov = ev(g, 'GAME.sel.finPoolOverview()');
  expect(ov.accounts.reduce((n, a) => n + a.balance, 0)).toBe(cash(g));
  expect(ov.collectable).toBeGreaterThan(0);
  const before = cash(g);
  const r = ev(g, 'GAME.mut.finBudget.collect()');
  expect(r.ok).toBe(true);
  expect(r.moved).toBe(ov.collectable);
  expect(cash(g)).toBe(before); // 内部划转，现金总额不变
  const after = ev(g, 'GAME.sel.finPoolOverview()');
  for (const a of after.accounts) if (a.id !== 'main') expect(a.balance).toBe(a.safety);
  expect(after.accounts.reduce((n, a) => n + a.balance, 0)).toBe(cash(g));
  // 改安全垫后再归集只动超出部分；下拨受基本户安全垫约束
  ev(g, `GAME.mut.finBudget.allocate('store', 50000)`);
  ev(g, `GAME.mut.finBudget.setSafety('store', 60000)`);
  const r2 = ev(g, 'GAME.mut.finBudget.collect()');
  expect(r2.moved).toBe(590000); // v4.15 安全垫60万 + 下拨5万 = 65万，留6万，归集59万
  expect(ev(g, `GAME.mut.finBudget.allocate('store', 99999999).ok`)).toBe(false);
});

test('理财买入与到期入账：收益读银行报价，到期本息真入现金', () => {
  const g = newGame();
  ev(g, 'GAME.mut.money.borrowOp385(1000000)');
  ev(g, 'GAME.mut.finBudget.collect()');
  const q = ev(g, 'GAME.sel.finWealthQuote(null, 30)');
  expect(q.bankName).toBe('工商银行');
  expect(q.rateBp).toBeGreaterThan(0);
  const before = cash(g);
  const r = ev(g, 'GAME.mut.finBudget.buyWealth(200000, 30)');
  expect(r.ok).toBe(true);
  expect(r.wealth.rateBp).toBe(q.rateBp);
  expect(r.expectedInterest).toBe(Math.round(200000 * q.rateBp / 10000 * 30 / 365));
  expect(cash(g)).toBe(before - 200000);
  ev(g, 'GAME.state.time.day = 244; finBudgetDayTick(244)');
  expect(cash(g)).toBe(before + r.expectedInterest);
  const w = ev(g, 'finBudgetState().pool.wealth[0]');
  expect(w.status).toBe('已到期');
  expect(w.interestPaid).toBe(r.expectedInterest);
  // 到期钱回基本户，账户总额仍等于现金
  const ov = ev(g, 'GAME.sel.finPoolOverview()');
  expect(ov.accounts.reduce((n, a) => n + a.balance, 0)).toBe(cash(g));
});

test('理财提前赎回：按活期计息并扣 0.30% 费用', () => {
  const g = newGame();
  ev(g, 'GAME.mut.money.borrowOp385(1000000)');
  ev(g, 'GAME.mut.finBudget.collect()');
  const before = cash(g);
  const r = ev(g, 'GAME.mut.finBudget.buyWealth(200000, 180)');
  expect(r.ok).toBe(true);
  ev(g, 'GAME.state.time.day = 224'); // 持有 10 天
  const out = ev(g, `GAME.mut.finBudget.redeemWealth('${r.wealth.id}')`);
  expect(out.ok).toBe(true);
  expect(out.matured).toBe(false);
  expect(out.fee).toBe(600); // 20万 × 0.30%
  expect(out.interest).toBe(Math.round(200000 * r.wealth.demandBp / 10000 * 10 / 365));
  expect(out.total).toBe(200000 + out.interest - 600);
  expect(cash(g)).toBe(before - 200000 + out.total);
  expect(ev(g, `GAME.mut.finBudget.redeemWealth('${r.wealth.id}').ok`)).toBe(false);
});

test('现金不足与安全垫：理财拒绝且不扣钱', () => {
  const g = newGame();
  const before = cash(g);
  expect(ev(g, 'GAME.mut.finBudget.buyWealth(99999999, 90).ok')).toBe(false);
  expect(ev(g, 'GAME.mut.finBudget.buyWealth(5000, 90).ok')).toBe(false); // 低于起购
  // 现金够但基本户留不住安全垫（未归集时基本户只有一半现金）
  const r = ev(g, 'GAME.mut.finBudget.buyWealth(6300000, 90)'); // v4.15 现金量级：基本户约633万，买630万留不住160万安全垫
  expect(r.ok).toBe(false);
  expect(r.reason).toContain('安全垫');
  expect(cash(g)).toBe(before);
});

test('旧档补齐与存档往返：缺字段自动补，预算/资金池/理财整仓进出', () => {
  const g = newGame();
  ev(g, 'GAME.mut.money.borrowOp385(500000)');
  ev(g, `GAME.mut.finBudget.issue('steady')`);
  ev(g, 'GAME.mut.finBudget.collect()');
  ev(g, 'GAME.mut.finBudget.buyWealth(100000, 90)');
  const round = ev(g, 'JSON.parse(JSON.stringify(GAME.state.valuation.finBudget))');
  expect(round.budget.months.length).toBe(12);
  expect(round.pool.accounts.length).toBe(4);
  expect(round.pool.wealth[0].status).toBe('持有中');
  // 旧档：finBudget 字段残缺
  ev(g, `GAME.state.valuation.finBudget = { budget: { months: 'x' }, pool: {} };`);
  const fb = ev(g, 'finBudgetState()');
  expect(fb.budget).toBeNull();
  expect(fb.actuals).toEqual({});
  expect(ev(g, 'GAME.sel.finPoolOverview().accounts.length')).toBe(4);
  ev(g, 'delete GAME.state.valuation.finBudget;');
  expect(ev(g, `GAME.mut.finBudget.issue('steady').ok`)).toBe(true);
});

test('界面入口：财务页三级财务核算下方有预算与资金池，按钮齐全无禁用词', () => {
  const g = newGame();
  ev(g, `GAME.mut.finBudget.issue('steady')`);
  const html = ev(g, `var _el = { innerHTML: '', dataset: {}, querySelector: function () { return null; }, querySelectorAll: function () { return []; } };
    renderMod(_el, { id: 'fin' }, { t: '三级财务核算', rows: [['总部汇总', '—', '']] }); _el.innerHTML;`);
  expect(html).toContain('预算与资金池');
  expect(html).toContain('下达稳健档');
  expect(html).toContain('归集闲置资金到基本户');
  expect(html).toContain('买入理财');
  expect(html).toContain('各账户的钱');
  for (const banned of ['状态机', '模型口径', '内部模型', '决策引擎', '指挥中心', '工作台皮肤']) expect(html).not.toContain(banned);
});
