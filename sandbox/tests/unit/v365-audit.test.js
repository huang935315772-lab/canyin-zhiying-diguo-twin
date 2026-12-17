/* twin v3.65 全面深查回归：资金公司级冷却/状态白名单/展期
 * 上限、税务扣款失败不销单、婚姻退款流水、市监案件先过滤
 * 后截断、扩张爬坡不算新店、分项单认、坏日子不失效。 */
import { test, expect } from 'vitest';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ev } from './harness.js';
import { createGameWithNewMods } from './newmods-harness.js';
const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const load = (g, f) => runInContext(fs.readFileSync(path.join(SB, f), 'utf8'), g, { filename: f });
const J = (g, code) => JSON.parse(ev(g, `JSON.stringify(${code})`));

function fundsGame() {
  const g = createGameWithNewMods();
  load(g, 'ledger.js'); load(g, 'funds363.js');
  ev(g, `
  GAME.state.stores.list = [
    { id: 1, name: '行无疆·广州1店', city: '广州', status: '营业中', staff: 8, health: 80, rating: 4.2 },
    { id: 2, name: '行无疆·深圳1店', city: '深圳', status: '营业中', staff: 8, health: 80, rating: 4.2 }];
  GAME.state.money.cash = 500000;
  var _d = GAME.state.time.day;
  GAME.state.scfinance = { payTerms: { entries: [
    { id: 'p1', supName: '甲', amount: 8000, dueDay: _d - 1, status: '逾期', penaltyOwed: 0, bookedDay: _d - 31 },
    { id: 'p2', supName: '乙', amount: 9000, dueDay: _d + 5, status: '待付', penaltyOwed: 0, bookedDay: _d - 25 },
    { id: 'p3', supName: '丙', amount: 7000, dueDay: _d - 3, status: '已作废', penaltyOwed: 0, bookedDay: _d - 33 },
    { id: 'p4', supName: '丁', amount: 99999999, dueDay: _d - 2, status: '待付', penaltyOwed: 0, bookedDay: _d - 32 }
  ] } };
  GAME.state.money.journal = [];`);
  return g;
}

test('资金：作废与超大应付不认，换店绕不过公司级冷却', () => {
  const g = fundsGame();
  const v = J(g, 'funds363View(1)');
  expect(v.payable.count).toBe(2);
  expect(J(g, 'funds363Settle(1)').ok).toBe(true);
  const r2 = J(g, 'funds363Settle(2)');
  expect(r2.ok).toBe(false);
  expect(r2.reason).toBe('cooldown');
});

test('资金：展期到账期上限明说不收费', () => {
  const g = fundsGame();
  ev(g, `GAME.state.scfinance.payTerms.entries[1].bookedDay = GAME.state.time.day - 80;
    GAME.state.scfinance.payTerms.entries[1].dueDay = GAME.state.time.day + 5;`);
  const cash = ev(g, 'GAME.state.money.cash');
  const r = J(g, 'funds363Extend(1)');
  expect(r.ok).toBe(false);
  expect(r.reason).toBe('extendcap');
  expect(ev(g, 'GAME.state.money.cash')).toBe(cash);
});

test('资金分项：一笔流水只认一类、别类 bizRef 不认', () => {
  const g = fundsGame();
  ev(g, `var _d = GAME.state.time.day;
  GAME.state.money.journal = [
    { day: _d - 1, acct: 'misc', amountC: -10000, bizRef: { type: 'store', id: 1 }, memo: '支付手续费与银行费用' },
    { day: _d - 1, acct: 'misc', amountC: -20000, bizRef: { type: 'hq', id: 1 }, memo: '支付手续费' }];`);
  const v = J(g, 'funds363View(1)');
  const rows = Object.fromEntries(v.rows.map(r => [r.key, r]));
  const total = ['payfee', 'bankfee', 'refund', 'baddebt']
    .reduce((s, k) => s + (rows[k].amountYuan || 0), 0);
  expect(total).toBe(100);
});

test('税务：扣款失败不销单、负税额不办', () => {
  const g = createGameWithNewMods();
  load(g, 'sim.js');
  ev(g, `
  GAME.state.money.cash = 500000;
  SIM.tax = { pendingReturns: [
    { id: 'VAT-1', kind: 'vat', freq: '月报', title: '增值税', period: '2026-11', dueDay: GAME.state.time.day + 5, taxDue: 10000, status: '待申报' },
    { id: 'VAT-2', kind: 'vat', freq: '月报', title: '增值税', period: '2026-10', dueDay: GAME.state.time.day + 5, taxDue: -500, status: '待申报' }],
    paidTotal: 0, history: [] };
  GAME.mut.money.spend = function () { return false; };`);
  const r = J(g, `SIM.fileReturn('VAT-1')`);
  expect(r.ok).toBe(false);
  expect(ev(g, 'SIM.tax.pendingReturns.length')).toBe(2);
  expect(ev(g, 'SIM.tax.paidTotal')).toBe(0);
  const r2 = J(g, `SIM.fileReturn('VAT-2')`);
  expect(r2.ok).toBe(false);
  expect(ev(g, 'SIM.tax.paidTotal')).toBe(0);
});

test('市监：在办案件不被已结案截断藏起', () => {
  const g = createGameWithNewMods();
  load(g, 'reg364.js');
  const cases = [];
  for (let i = 0; i < 25; i++) cases.push({ id: 'c' + i, storeId: 1, kind: 'food', status: 'closed', severity: 'general', fine: 0, orderedDay: 200, closedDay: 205 });
  cases.push({ id: 'open1', storeId: 1, kind: 'food', status: 'ordered', severity: 'general', fine: 0, orderedDay: 210 });
  ev(g, `GAME.state.stores.list = [{ id: 1, name: '行无疆·广州1店', city: '广州', status: '营业中' }];
    GAME.state.cross = GAME.state.cross || {};
    GAME.state.cross.gov352 = { cases: ${JSON.stringify(cases)} };`);
  const v = J(g, 'reg364View(1)');
  const ids = (v.cases || []).map(c => c.id);
  expect(ids).toContain('open1');
  expect(ids[0]).toBe('open1');
});

test('扩张：爬坡跟踪不算新店在路上', () => {
  const g = createGameWithNewMods();
  load(g, 'causal364.js');
  ev(g, `GAME.state.stores.list = [{ id: 1, name: '行无疆·广州1店', city: '广州', status: '营业中', staff: 8 }];
    GAME.state.stores.total = 1; GAME.state.plans = [];
    GAME.state.cross = GAME.state.cross || {};
    GAME.state.cross.expPrep = { projects: [
      { stage: '爬坡跟踪', city: '广州', spent: 1000 },
      { stage: '装修工程', city: '深圳', spent: 2000 }] };`);
  const v = J(g, 'causal364View(1)');
  expect(v.expansion.expandingStores).toBe(1);
});

test('坏日子：NaN 不让冷却与单号失效', () => {
  const g = fundsGame();
  ev(g, 'GAME.state.time.day = NaN;');
  const d = ev(g, '_funds363Day()');
  expect(Number.isFinite(d)).toBe(true);
  expect(d).toBeGreaterThan(0);
});

test('婚姻退款：退回个人账户并留反向流水', () => {
  const src = fs.readFileSync(path.join(SB, 'marry364.js'), 'utf8');
  expect(src).toContain('amountC: costYuan * 100');
  expect(src).toContain('退回个人账户');
});

test('核对门：三卡按钮带确认重办入口', () => {
  for (const f of ['employee362.js', 'funds363.js', 'tax363.js']) {
    const src = fs.readFileSync(path.join(SB, f), 'utf8');
    expect(src).toContain('needFounderConfirm');
    expect(src).toContain('founderConfirmed: true');
  }
  const hq = fs.readFileSync(path.join(SB, 'hq.js'), 'utf8');
  expect(hq).toContain('tax363Pay(btn.dataset.fileRet)');
});
