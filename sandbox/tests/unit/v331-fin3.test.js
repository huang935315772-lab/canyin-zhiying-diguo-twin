/* twin v3.31 金融组 · 企业三表与融资菜单（fin3-ops.js）：
 * 资产负债表只读真实账推导、暂缺明说不编、权益倒算配平；
 * 利润表只读 finMonthPL 唯一口径；现金流量表只汇总已有流水
 * 分经营/投资/筹资；融资菜单七条明示成本条件风险与可用性，
 * 公司债一笔真单（银行通道优先、无通道记本卡债单付息兑付）；
 * 健康度与借钱预览；负债率越线新授信打折、封顶九折、开局恒
 * 不打折；拒绝零副作用、坏档清洗、只看不落键、文案无实现词。 */
import { test, expect } from 'vitest';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createGame, ev } from './harness.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const load = (g, f) => runInContext(fs.readFileSync(path.join(SB, f), 'utf8'), g, { filename: f });
function J(g, code) { return JSON.parse(ev(g, `JSON.stringify(${code})`)); }
function fresh() {
  const g = createGame();
  load(g, 'fin3-ops.js');
  return g;
}
function setDay(g, day) { ev(g, `GAME.state.time.day = ${day}; gDay = ${day};`); }
const snap = g => J(g, `({ cash: GAME.state.money.cash, loan: GAME.state.money.loan,
  fin331: GAME.state.cross.fin331 || null })`);

test('开局只看不落键：三表/菜单/健康/预览/卡片都不落键、不动钱，新授信恒不打折', () => {
  const g = fresh();
  const before = snap(g);
  const bs = J(g, 'fin3BalanceSheet()');
  expect(bs.check.balanced).toBe(true);
  expect(bs.check.diff).toBe(0);
  expect(bs.assets).toBe(bs.liabilities + bs.equity);
  expect(bs.assetRows.find(r => r.key === 'cash').amount).toBe(12665700);
  expect(bs.liabRows.find(r => r.key === 'debt').amount).toBe(1800000);
  /* 还没建账的行明说暂缺，不编数 */
  expect(bs.assetRows.find(r => r.key === 'deposits').amount).toBeNull();
  expect(bs.assetRows.find(r => r.key === 'receivables').amount).toBeNull();
  expect(bs.missing).toContain('银行存款');
  expect(bs.check.note).toContain('差额藏在倒算的权益里');
  expect(J(g, 'fin3Profit()').available).toBe(false);
  expect(J(g, 'fin3Profit()').msg).toContain('暂缺');
  expect(J(g, 'fin3CashFlow()').available).toBe(false);
  expect(J(g, 'fin3CashFlow()').msg).toContain('没有流水就不编表');
  const h = J(g, 'fin3Health()');
  expect(h.debtRatio).toBeLessThanOrEqual(0.55);
  expect(h.creditFactor).toBe(1);
  expect(ev(g, 'fin3CreditFactor()')).toBe(1);
  expect(J(g, 'fin3PreviewBorrow(2000000)').ok).toBe(true);
  expect(J(g, 'fin3FinancingMenu()').menu.length).toBe(7);
  expect(J(g, 'fin3Tick()')).toEqual({ paid: 0, settled: 0, changed: false });
  /* 日界落锚：只记开局负债率作打折基准，不动钱 */
  expect(ev(g, 'GAME.state.cross.fin331.anchorRatio')).toBeGreaterThan(0);
  const html = ev(g, 'fin3CardHTML()');
  expect(html).toContain('公司三表与融资');
  expect(html).toContain('资产负债表');
  expect(html).toContain('暂缺');
  expect(ev(g, 'GAME.state.money.cash')).toBe(before.cash);
  expect(ev(g, 'GAME.state.money.loan')).toBe(before.loan);
});

test('资产负债表读真实账：存款应收存货固定资产应付储值税费逐行对上，权益倒算配平', () => {
  const g = fresh();
  ev(g, `GAME.state.money.cash = 1000000;
    GAME.state.money.loan = 2600000;
    GAME.state.money.loans = [{ id: 'op1', kind: 'op385', principal: 400000, balance: 400000, rate: 0.0385, takenDay: 100 }];
    GAME.state.stores.total = 2;
    GAME.state.stores.list = [
      { id: 1, name: '天河城店', area: 200, open: '2024-12', status: '营业中' },
      { id: 2, name: '陆家嘴店', area: 100, open: '2026-12', status: '营业中' }];
    GAME.state.bank = { credit: { score: 80 }, lpr: { y1: 0.031, y5: 0.035 },
      deposits: [{ id: 'd1', bankId: 'icbc', principal: 300000, status: 'active' },
        { id: 'd2', bankId: 'icbc', principal: 999999, status: 'closed' }],
      bankLoans: [{ id: 'bl1', bankId: 'icbc', balance: 1000000, rate: 0.04, status: 'active', dueDay: 400 }],
      deep: { bonds: [{ id: 'bond-1', principal: 500000, balance: 500000, couponRate: 0.045, status: 'active', dueDay: 900 }],
        covenant: { status: '正常', frozen: false } } };
    GAME.state.platforms = { settlements: [
      { id: 'PS1', amount: 120000, status: '待结' }, { id: 'PS2', amount: 80000, status: '已结' }] };
    GAME.state.franchise = { stores: [{ id: 'f1', arrears: 60000 }, { id: 'f2', arrears: 0 }],
      deposits: { p1: 50000 } };
    GAME.state.inventory.items = [['五花肉（冷鲜）', 1000, 100, 10, '正常'], ['鸡蛋', 2000, 200, 10, '正常']];
    GAME.state.inventory.orders = [['PO1', '白云肉联', '五花肉', 70000, '已发货'],
      ['PO2', '江南果菜', '青菜', 30000, '待审批']];
    GAME.state.member = { stored: { balance: 200000 } };
    GAME.state.capital = { payablesC: 10000000, taxPayableC: 5000000,
      accounts: { corp: { bondLiabC: 0, sec: { availC: 0, frozenC: 0, unsettledC: 0 }, pos: {} } },
      equityStruct: { founderPct: 78, regCapitalC: 100000000 }, listed: null, ipo: null };`);
  const bs = J(g, 'fin3BalanceSheet()');
  const row = (rows, k) => rows.find(r => r.key === k);
  expect(row(bs.assetRows, 'deposits').amount).toBe(300000);
  expect(row(bs.assetRows, 'receivables').amount).toBe(180000); /* 外卖待结 12 万 + 加盟欠款 6 万 */
  expect(row(bs.assetRows, 'inventory').amount).toBe(27600); /* 1000×17.5 + 2000×5.05 */
  /* 固定资产：老店 24 个月龄净值 116000×36/60=69600，新店 116000 */
  expect(row(bs.assetRows, 'fixedNet').amount).toBe(185600);
  expect(row(bs.assetRows, 'leaseDeposit').amount).toBe(72000); /* (200+100)×120×2 */
  expect(bs.assets).toBe(1000000 + 300000 + 180000 + 27600 + 185600 + 72000);
  expect(row(bs.liabRows, 'debt').amount).toBe(2600000);
  expect(bs.debt.bankLoans).toBe(1000000);
  expect(bs.debt.deepBonds).toBe(500000);
  expect(bs.debt.op385).toBe(400000);
  expect(bs.debt.residual).toBe(700000); /* 早年借款及其他，差额明示 */
  expect(row(bs.liabRows, 'debt').note).toContain('早年借款及其他');
  expect(row(bs.liabRows, 'payables').amount).toBe(70000); /* 待审批单不算应付 */
  expect(row(bs.liabRows, 'stored').amount).toBe(200000);
  expect(row(bs.liabRows, 'franchiseDeposit').amount).toBe(50000);
  expect(row(bs.liabRows, 'dividendPayable').amount).toBe(100000);
  expect(row(bs.liabRows, 'withholdTax').amount).toBe(50000);
  expect(bs.liabilities).toBe(2600000 + 70000 + 200000 + 50000 + 100000 + 50000);
  expect(bs.equity).toBe(bs.assets - bs.liabilities);
  expect(row(bs.equityRows, 'regCapital').amount).toBe(1000000);
  expect(row(bs.equityRows, 'retained').amount).toBe(bs.equity - 1000000);
  expect(bs.check.balanced).toBe(true);
  /* 一年内到期银行贷款进流动负债，流动比现算 */
  expect(bs.currentAssets).toBe(1000000 + 300000 + 180000 + 27600);
  expect(bs.currentLiabilities).toBe(70000 + 200000 + 50000 + 100000 + 50000 + 1000000);
  const h = J(g, 'fin3Health()');
  expect(h.currentRatio).toBe(Math.round(bs.currentAssets / bs.currentLiabilities * 100) / 100);
  expect(h.annualInterest).toBe(40000 + 22500 + 15400);
});

test('利润表只读当月损益账：有账逐项摆、没账暂缺，绝不另算', () => {
  const g = fresh();
  ev(g, `finMonthPL = function (year, ym) {
    if (year !== 2026 || ym !== '2026-12') return null;
    return { ym: ym, partial: false, days: 3, revC: 90000000, costC: 72000000, netC: 18000000, rate: 20,
      rows: [{ key: 'food', label: '食材成本', amtC: 30000000 },
        { key: 'labor', label: '人力成本', amtC: 25000000 },
        { key: 'rent', label: '租金物业', amtC: 10000000 },
        { key: 'util', label: '水电燃气', amtC: 4000000 },
        { key: 'other', label: '其他运营', amtC: 2000000 },
        { key: 'tax', label: '税费', amtC: 1000000 }] };
  };`);
  const pl = J(g, 'fin3Profit()');
  expect(pl.available).toBe(true);
  expect(pl.revenue).toBe(900000);
  expect(pl.cost).toBe(720000);
  expect(pl.net).toBe(180000);
  expect(pl.rows.length).toBe(6);
  /* 利息覆盖读同一份利润：借一笔有息债后现算 */
  ev(g, `GAME.state.bank = { deposits: [], bankLoans: [
    { id: 'bl1', balance: 1000000, rate: 0.06, status: 'active', dueDay: 900 }] };`);
  const h = J(g, 'fin3Health()');
  expect(h.annualInterest).toBe(60000);
  expect(h.interestCoverage).toBe(Math.round((180000 * 12 + 60000) / 60000 * 100) / 100);
  ev(g, 'finMonthPL = function () { return null; };');
  expect(J(g, 'fin3Profit()').available).toBe(false);
  expect(J(g, 'fin3Health()').interestCoverage).toBeNull();
  expect(J(g, 'fin3Health()').coverageNote).toContain('不编数');
});

test('现金流量表只汇总已有流水：经营投资筹资三段分开，上月流水不混进来', () => {
  const g = fresh();
  ev(g, `GAME.state.money.journalDaily = {
    211: { inC: 99900000, outC: 0, byAcct: { rev_store: { inC: 99900000, outC: 0 } } },
    212: { inC: 50000000, outC: 20000000, byAcct: {
      rev_store: { inC: 45000000, outC: 0 }, rev_dlv: { inC: 5000000, outC: 0 },
      food: { inC: 0, outC: 15000000 }, labor: { inC: 0, outC: 5000000 } } },
    214: { inC: 200000000, outC: 30000000, byAcct: {
      loan_in: { inC: 200000000, outC: 0 }, capex: { inC: 0, outC: 25000000 },
      interest: { inC: 0, outC: 5000000 } } } };`);
  const cf = J(g, 'fin3CashFlow()');
  expect(cf.available).toBe(true);
  expect(cf.days).toBe(2);
  const sec = k => cf.sections.find(s => s.key === k);
  expect(sec('operating').net).toBe(500000 - 200000 - 50000);
  expect(sec('investing').net).toBe(-250000);
  expect(sec('financing').net).toBe(2000000);
  expect(cf.net).toBe(250000 - 250000 + 2000000);
  expect(cf.msg).toContain('只汇总这个月已经落下的 2 天流水');
  const html = ev(g, 'fin3CardHTML()');
  expect(html).toContain('经营活动');
  expect(html).toContain('筹资活动');
  expect(ev(g, 'GAME.state.cross.fin331')).toBeUndefined();
});

test('融资菜单可用性随真实状态变：未上市与已上市两副面孔，每条都有成本条件风险', () => {
  const g = fresh();
  let menu = J(g, 'fin3FinancingMenu()').menu;
  const by = k => menu.find(m => m.key === k);
  expect(menu.map(m => m.key)).toEqual(
    ['bankLoan', 'privateEquity', 'ipo', 'placement', 'rights', 'corpBond', 'convertible']);
  expect(by('bankLoan').available).toBe(true);
  expect(by('privateEquity').available).toBe(true);
  expect(by('ipo').available).toBe(true);
  expect(by('placement').available).toBe(false);
  expect(by('placement').reason).toContain('还没上市');
  expect(by('rights').available).toBe(false);
  expect(by('corpBond').available).toBe(true);
  expect(by('corpBond').action).toBe('bond');
  expect(by('convertible').available).toBe(false);
  for (const m of menu) {
    expect(m.cost.length).toBeGreaterThan(5);
    expect(m.condition.length).toBeGreaterThan(5);
    expect(m.risk.length).toBeGreaterThan(5);
    expect(m.guide.length).toBeGreaterThan(5);
    expect(m.reason.length).toBeGreaterThan(5);
  }
  /* 上市之后：定增与可转债开通，私下引股东与上市筹备关闭，配股仍无通道明说 */
  ev(g, `GAME.state.capital = { listed: { listed: true, code: '603001', sharesTotal: 100000000 },
    equityStruct: { founderPct: 58.5, regCapitalC: 10000000000 }, ipo: { stage: '已上市' },
    accounts: { corp: { bondLiabC: 0, sec: { availC: 0, frozenC: 0, unsettledC: 0 }, pos: {} } } };`);
  menu = J(g, 'fin3FinancingMenu()').menu;
  expect(by('privateEquity').available).toBe(false);
  expect(by('ipo').available).toBe(false);
  expect(by('ipo').reason).toContain('603001');
  expect(by('placement').available).toBe(true);
  expect(by('convertible').available).toBe(true);
  expect(by('rights').available).toBe(false);
  expect(by('rights').reason).toContain('还没有配股通道');
  expect(ev(g, 'GAME.state.cross.fin331')).toBeUndefined();
});

test('公司债真单（无银行通道记本卡债单）：真进现金真记债扣承销费，冷却内再发拒绝零副作用', () => {
  const g = fresh();
  ev(g, 'GAME.state.money.cash = 1000000;');
  const before = snap(g);
  const r = J(g, 'fin3IssueBond({ amount: 2000000, years: 3 })');
  expect(r.ok).toBe(true);
  expect(r.via).toBe('fin3');
  expect(r.fee).toBe(16000);
  expect(r.netCash).toBe(1984000);
  expect(ev(g, 'GAME.state.money.cash')).toBe(before.cash + 1984000);
  expect(ev(g, 'GAME.state.money.loan')).toBe(before.loan + 2000000);
  const bs = J(g, 'fin3BalanceSheet()');
  expect(bs.debt.fin3Bonds).toBe(2000000);
  expect(bs.debt.residual).toBe(1800000); /* 早年旧贷仍单列，不与新债混 */
  expect(r.preview.ratioAfter).toBeGreaterThan(r.preview.ratioBefore);
  expect(r.msg).toContain('到期还本');
  /* 冷却内再发、金额太小、期限不对：全拒绝且零副作用 */
  const mid = snap(g);
  expect(J(g, 'fin3IssueBond({ amount: 2000000, years: 3 })').ok).toBe(false);
  expect(J(g, 'fin3IssueBond({ amount: 1000000, years: 3 })').reason).toBe('amount');
  expect(J(g, 'fin3IssueBond({ amount: 2000000, years: 9 })').reason).toBe('years');
  expect(snap(g)).toEqual(mid);
  const menu = J(g, 'fin3FinancingMenu()').menu.find(m => m.key === 'corpBond');
  expect(menu.available).toBe(false);
  expect(menu.reason).toContain('刚发过一期');
});

test('公司债走银行已有通道：委托银行发债、本卡只记冷却，银行拒绝零副作用', () => {
  const g = fresh();
  ev(g, `GAME.state.money.cash = 1000000;
    bankBondIssue = function (opts) {
      GAME.state.money.cash += opts.amount - 16000;
      GAME.state.money.loan += opts.amount;
      return { ok: true, fee: 16000, netCash: opts.amount - 16000,
        quote: { couponRate: 0.043 } };
    };`);
  const r = J(g, 'fin3IssueBond({ amount: 3000000, years: 4 })');
  expect(r.ok).toBe(true);
  expect(r.via).toBe('bank');
  expect(r.couponRate).toBe(0.043);
  expect(ev(g, 'GAME.state.money.cash')).toBe(1000000 + 2984000);
  expect(J(g, 'GAME.state.cross.fin331').bonds).toEqual([]); /* 同一笔债不在两处记 */
  const g2 = fresh();
  ev(g2, `bankBondIssue = function () { return { ok: false, reason: '信用不够' }; };`);
  const before = snap(g2);
  const denied = J(g2, 'fin3IssueBond({ amount: 2000000, years: 3 })');
  expect(denied.ok).toBe(false);
  expect(denied.msg).toContain('信用不够');
  expect(snap(g2)).toEqual(before);
  expect(ev(g2, 'GAME.state.cross.fin331')).toBeUndefined();
});

test('发债拒绝零副作用：逾期/负债率过高/大事门拦下都不动钱不落键', () => {
  const g = fresh();
  ev(g, `GAME.state.bank = { deposits: [], bankLoans: [
    { id: 'bl1', balance: 500000, rate: 0.05, status: 'overdue', dueDay: 200 }] };`);
  let before = snap(g);
  const overdue = J(g, 'fin3IssueBond({ amount: 2000000, years: 3 })');
  expect(overdue.ok).toBe(false);
  expect(overdue.msg).toContain('逾期');
  expect(snap(g)).toEqual(before);

  const g2 = fresh();
  ev(g2, 'GAME.state.money.loan = 60000000;'); /* v4.15 现金量级后资产约1600万，负债率越过七成五须6000万债 */
  before = snap(g2);
  const levered = J(g2, 'fin3IssueBond({ amount: 2000000, years: 3 })');
  expect(levered.ok).toBe(false);
  expect(levered.msg).toContain('承销商不接新债');
  expect(snap(g2)).toEqual(before);

  const g3 = fresh();
  ev(g3, `governanceMajorExecuteGate = function (kind, fee, opts) {
    return opts && opts.founderConfirmed ? null
      : { needFounderConfirm: true, reason: '这件大事须你亲手拍板' };
  };`);
  before = snap(g3);
  const gated = J(g3, 'fin3IssueBond({ amount: 2000000, years: 3 })');
  expect(gated.ok).toBe(false);
  expect(gated.reason).toBe('gate');
  expect(gated.needFounderConfirm).toBe(true);
  expect(snap(g3)).toEqual(before);
  expect(ev(g3, 'GAME.state.cross.fin331')).toBeUndefined();
  const ok = J(g3, 'fin3IssueBond({ amount: 2000000, years: 3, founderConfirmed: true })');
  expect(ok.ok).toBe(true);
});

test('健康度预览与新授信打折：借钱负债率上升、引股东钱下降，越线打折封顶九折', () => {
  const g = fresh();
  const debt = J(g, 'fin3PreviewBorrow(20000000, { rate: 0.041 })'); /* v4.15 资产量级下借2000万才越五成五 */
  expect(debt.ok).toBe(true);
  expect(debt.ratioBefore).toBeLessThanOrEqual(0.55);
  expect(debt.ratioAfter).toBeGreaterThan(debt.ratioBefore);
  expect(debt.factorBefore).toBe(1);
  expect(debt.factorAfter).toBeLessThan(1);
  expect(debt.factorAfter).toBeGreaterThanOrEqual(0.9);
  expect(debt.annualInterestAdd).toBe(820000);
  expect(debt.msg).toContain('越过五成五');
  const equity = J(g, "fin3PreviewBorrow(20000000, { kind: 'equity' })");
  expect(equity.ratioAfter).toBeLessThan(equity.ratioBefore);
  expect(equity.liabilitiesAfter).toBe(equity.liabilitiesBefore);
  expect(J(g, 'fin3PreviewBorrow(0)').ok).toBe(false);
  expect(ev(g, 'GAME.state.cross.fin331')).toBeUndefined();
  /* 先日界落锚（开局恒1），再把负债率推到八成五以上：打满九折 */
  ev(g, 'fin3Tick()');
  expect(ev(g, 'fin3CreditFactor()')).toBe(1);
  ev(g, 'GAME.state.money.loan = 100000000;');
  expect(J(g, 'fin3Health()').debtRatio).toBeGreaterThan(0.85);
  expect(ev(g, 'fin3CreditFactor()')).toBe(0.9);
  ev(g, 'GAME.state.money.loan = 200000000;');
  expect(ev(g, 'fin3CreditFactor()')).toBe(0.9);
  /* 还回五成五以内：立刻不打折 */
  ev(g, 'GAME.state.money.loan = 1000000;');
  expect(ev(g, 'fin3CreditFactor()')).toBe(1);
});

test('本卡公司债付息兑付：快进与逐日结果一致，重复调不重复付', () => {
  const jump = fresh();
  const step = fresh();
  for (const g of [jump, step]) {
    ev(g, 'GAME.state.money.cash = 5000000;');
    expect(J(g, 'fin3IssueBond({ amount: 2000000, years: 3 })').ok).toBe(true);
  }
  const endDay = 214 + 365 * 3;
  setDay(jump, endDay);
  const ticked = J(jump, 'fin3Tick()');
  expect(ticked.settled).toBe(1);
  expect(J(jump, 'fin3Tick()')).toEqual({ paid: 0, settled: 0, changed: false });
  for (let d = 215; d <= endDay; d++) { setDay(step, d); ev(step, 'fin3Tick()'); }
  const a = snap(jump);
  const b = snap(step);
  expect(a.cash).toBe(b.cash);
  expect(a.loan).toBe(b.loan);
  expect(a.fin331.bonds).toEqual(b.fin331.bonds);
  expect(a.fin331.log.map(x => x.text)).toEqual(b.fin331.log.map(x => x.text));
  const bond = a.fin331.bonds[0];
  expect(bond.status).toBe('closed');
  expect(bond.balance).toBe(0);
  /* 三年利息逐年付清：现金厚、负债率低，票面 3.7%，每年 74000 */
  expect(bond.couponRate).toBe(0.037);
  expect(bond.couponPaid).toBe(74000 * 3);
  expect(a.loan).toBe(1800000); /* 只剩早年旧贷 */
  expect(a.cash).toBe(5000000 + 1984000 - 74000 * 3 - 2000000);
});

test('付息现金不够滚进债里记逾期，菜单随之关上发债', () => {
  const g = fresh();
  ev(g, 'GAME.state.money.cash = 1000000;');
  expect(J(g, 'fin3IssueBond({ amount: 2000000, years: 3 })').ok).toBe(true);
  ev(g, 'GAME.state.money.cash = 1000;');
  setDay(g, 214 + 365);
  ev(g, 'fin3Tick()');
  const bond = J(g, 'GAME.state.cross.fin331').bonds[0];
  expect(bond.status).toBe('overdue');
  expect(bond.balance).toBe(2000000 + 82000);
  expect(ev(g, 'GAME.state.money.loan')).toBe(1800000 + 2000000 + 82000);
  const menu = J(g, 'fin3FinancingMenu()').menu.find(m => m.key === 'corpBond');
  expect(menu.available).toBe(false);
  expect(menu.reason).toContain('逾期');
});

test('坏档清洗与读档：原型键/天文数/假债单收回界内，旧档删残留', () => {
  const g = fresh();
  ev(g, `GAME.state.cross.fin331 = JSON.parse(JSON.stringify({
    v: 9, seq: 1e12, engagedDay: 99999, evil: 'x',
    cooldownUntil: { bond: 1e12, hack: 1 },
    bonds: [
      { id: '__proto__', principal: 2000000, balance: 2000000, status: 'active' },
      { id: 'fin3bond-1', principal: 1e12, balance: 1e12, couponRate: 9,
        issueDay: 200, years: 99, dueDay: 99999, nextCouponDay: 1, fee: -5, status: '假状态' },
      { id: 'fin3bond-1', principal: 2000000, balance: 2000000, status: 'active' },
      { id: 'fin3bond-2', principal: 0, balance: 100, status: 'active' }],
    log: [{ day: 214, text: '旧记录' }, { nope: true }] }));
    GAME.state.cross.fin331['__proto__'] = { polluted: true };`);
  const v = J(g, 'fin3View()');
  expect(v.bonds.length).toBe(1);
  expect(v.bonds[0].principal).toBe(50000000);
  expect(v.bonds[0].couponRate).toBe(0.3);
  expect(v.bonds[0].years).toBe(5);
  expect(v.cooldownUntil.bond).toBeLessThanOrEqual(214 + 180);
  expect({}.polluted).toBeUndefined();
  expect(J(g, 'GAME.state.cross.fin331').evil).toBeUndefined();
  const saved = J(g, 'GAME.state.cross.fin331');
  ev(g, 'fin3Restore(undefined);');
  expect(ev(g, 'GAME.state.cross.fin331')).toBeUndefined();
  expect(ev(g, 'fin3CreditFactor()')).toBe(1);
  ev(g, `fin3Restore(${JSON.stringify(saved)});`);
  expect(J(g, 'fin3View()').bonds.length).toBe(1);
});

test('卡片文案只写游戏世界的事：无实现词、日期年月日、按钮够大', () => {
  const g = fresh();
  ev(g, 'GAME.state.money.cash = 1000000;');
  expect(J(g, 'fin3IssueBond({ amount: 2000000, years: 3 })').ok).toBe(true);
  const html = ev(g, 'fin3CardHTML()');
  expect(html).toContain('公司三表与融资');
  expect(html).toContain('资产负债表');
  expect(html).toContain('利润表');
  expect(html).toContain('现金流量表');
  expect(html).toContain('融资菜单');
  expect(html).toContain('公司债');
  expect(html).toContain('data-fin3-act="bond"');
  expect(html).toContain('min-height:44px');
  expect(html).toMatch(/\d{4}年\d{1,2}月\d{1,2}日/);
  for (const bad of ['引擎', '模型', '状态机', 'LLM', '工作台', '系数', '封顶', '出口', '口径', '归因', '因子']) {
    expect(html).not.toContain(bad);
  }
  const src = fs.readFileSync(path.join(SB, 'fin3-ops.js'), 'utf8');
  const visible = src.split('\n').filter(l => !l.trim().startsWith('*') && !l.trim().startsWith('/*')).join('\n');
  for (const bad of ['决策引擎', '规则引擎', '状态机', '工作台皮肤', '模型口径']) {
    expect(visible).not.toContain(bad);
  }
});
