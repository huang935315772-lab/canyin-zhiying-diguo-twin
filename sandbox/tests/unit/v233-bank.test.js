/* twin v2.33 · 银行深水区：银团贷款 / 公司债券 / 借款约定。
 * 全部真账：银团进既有 bankLoans 台账按份额占用各行额度，债券余额并入
 * 债务总额；债务恒等式 money.loan = 180万旧贷 + op385 + bankLoanBalance()
 * 在组团、发债、付息、还本、违约全程成立。 */
import { test, expect } from 'vitest';
import { createGameWithNewMods } from './newmods-harness.js';
import { ev } from './harness.js';

function fresh() { return createGameWithNewMods(); }
function J(g, code) { return JSON.parse(ev(g, `JSON.stringify(${code})`)); }
function adv(g, n) { ev(g, `GAME.state.time.day += ${n}`); ev(g, 'bankDailyTick()'); }
function identity(g) {
  return ev(g, 'GAME.state.money.loan === 1800000 + GAME.sel.op385Balance() + bankLoanBalance()');
}
function signSynd(g, amount = 5000000, years = 3) {
  return J(g, `bankSyndicateSign({ amount: ${amount}, leadId: 'icbc', years: ${years}, purpose: '扩店' })`);
}
function issueBond(g, amount = 3000000, years = 3) {
  return J(g, `bankBondIssue({ amount: ${amount}, years: ${years}, underwriterId: 'icbc' })`);
}

test('组团份额：按各行可借额度分、牵头行担得最多、合计恒等于金额、利率按份额折算', () => {
  const g = fresh();
  const plan = J(g, "bankSyndicatePlan(5000000, 'icbc')");
  expect(plan.ok).toBe(true);
  expect(plan.members.length).toBeGreaterThanOrEqual(3);
  expect(plan.members.reduce((n, m) => n + m.amount, 0)).toBe(5000000);
  expect(plan.members.reduce((n, m) => n + m.share, 0)).toBeCloseTo(1, 10);
  for (const m of plan.members) {
    expect(m.amount).toBeLessThanOrEqual(m.cap); // 不超过该行当前可借额度
    expect(m.amount % 10000).toBe(0);
    expect(m.share).toBeCloseTo(m.amount / 5000000, 10);
  }
  const lead = plan.members.find(m => m.bankId === 'icbc');
  expect(lead.amount).toBe(Math.max(...plan.members.map(m => m.amount)));
  const weighted = plan.members.reduce((n, m) => n + m.share * m.rate, 0);
  expect(plan.rate).toBeCloseTo(weighted, 4);
  expect(plan.fee).toBe(10000); // 组团费 0.2%
  // 同日同参测算结果一致；指定成员组团也成立
  expect(J(g, "bankSyndicatePlan(5000000, 'icbc')")).toEqual(plan);
  const custom = J(g, "bankSyndicatePlan(4000000, 'gzcb', ['gzcb', 'icbc', 'ccb', 'boc'])");
  expect(custom.ok).toBe(true);
  expect(custom.members.map(m => m.bankId).sort()).toEqual(['boc', 'ccb', 'gzcb', 'icbc']);
  expect(custom.members.reduce((n, m) => n + m.amount, 0)).toBe(4000000);
});

test('组团拒绝零副作用：金额太小、额度凑不齐、信用太低都不动钱不动账', () => {
  const g = fresh();
  const cash0 = ev(g, 'GAME.state.money.cash'), loan0 = ev(g, 'GAME.state.money.loan');
  expect(J(g, "bankSyndicatePlan(1000000, 'icbc')").ok).toBe(false);
  expect(J(g, "bankSyndicatePlan(200000000, 'icbc')").ok).toBe(false);
  expect(J(g, "bankSyndicateSign({ amount: 5000000, leadId: 'icbc', years: 9 })").ok).toBe(false);
  ev(g, 'bankStateData().credit.score = 40; bankStateData().credit.lastCalcDay = GAME.state.time.day;');
  expect(J(g, "bankSyndicatePlan(5000000, 'icbc')").ok).toBe(false);
  expect(ev(g, 'GAME.state.money.cash')).toBe(cash0);
  expect(ev(g, 'GAME.state.money.loan')).toBe(loan0);
  expect(ev(g, 'bankStateData().bankLoans.length')).toBe(0);
});

test('统一签约放款真账：现金净入账=金额−组团费、债务同额、份额占用各行额度', () => {
  const g = fresh();
  const cash0 = ev(g, 'GAME.state.money.cash');
  const r = signSynd(g);
  expect(r.ok).toBe(true);
  expect(r.fee).toBe(10000);
  expect(ev(g, 'GAME.state.money.cash')).toBe(cash0 + 5000000 - 10000);
  expect(ev(g, 'GAME.state.money.loan')).toBe(1800000 + 5000000);
  expect(identity(g)).toBe(true);
  const ln = J(g, "bankStateData().bankLoans.find(l => l.kind === 'synd')");
  expect(ln.balance).toBe(5000000);
  expect(ln.members.reduce((n, m) => n + m.balance, 0)).toBe(5000000);
  expect(ln.schedule.length).toBe(12); // 3 年按季还本
  expect(ln.schedule.reduce((n, i) => n + i.amt, 0)).toBe(5000000);
  expect(ln.dueDay).toBe(214 + 90 * 12);
  // 各行额度按份额占用，牵头行不独占整笔
  for (const m of ln.members) {
    expect(ev(g, `bankUsedLine('${m.bankId}')`)).toBe(m.balance);
  }
  expect(ev(g, "bankUsedLine('icbc')")).toBeLessThan(5000000);
});

test('银团按季还本与计息：到期自动扣本金、份额同步、利息按日真扣', () => {
  const g = fresh();
  const r = signSynd(g);
  ev(g, 'GAME.state.money.cash = 20000000');
  adv(g, 90);
  const ln = J(g, "bankStateData().bankLoans.find(l => l.kind === 'synd')");
  expect(ln.schedule[0].status).toBe('已付');
  expect(ln.balance).toBe(5000000 - Math.floor(5000000 / 12));
  expect(ln.members.reduce((n, m) => n + m.balance, 0)).toBe(ln.balance);
  for (const m of ln.members) {
    expect(Math.abs(m.balance - ln.balance * m.share)).toBeLessThanOrEqual(2);
  }
  expect(identity(g)).toBe(true);
  // 利息确实从现金扣了（90 天利息量级 + 第一期本金，活期结息只会小幅回补）
  const spent = 20000000 - ev(g, 'GAME.state.money.cash');
  expect(spent).toBeGreaterThan(Math.floor(5000000 / 12));
  expect(spent).toBeLessThan(Math.floor(5000000 / 12) + Math.round(5000000 * r.loan.rate * 90 / 365) + 5000);
});

test('银团提前还款与逾期罚息：一年内收 0.5%、逾期利率上浮一次', () => {
  const g = fresh();
  const r = signSynd(g);
  ev(g, 'GAME.state.money.cash = 20000000');
  const cash0 = ev(g, 'GAME.state.money.cash');
  const repay = J(g, `bankRepayLoan('${r.loan.id}', 1000000)`);
  expect(repay).toMatchObject({ ok: true, paid: 1000000, fee: 5000, closed: false });
  expect(ev(g, 'GAME.state.money.cash')).toBe(cash0 - 1005000);
  const ln = J(g, "bankStateData().bankLoans.find(l => l.kind === 'synd')");
  expect(ln.balance).toBe(4000000);
  expect(ln.members.reduce((n, m) => n + m.balance, 0)).toBe(4000000);
  expect(identity(g)).toBe(true);
  // 还清余款结清
  expect(J(g, `bankRepayLoan('${r.loan.id}', 0)`).closed).toBe(true);
  expect(ev(g, 'bankLoanBalance()')).toBe(0);
  expect(identity(g)).toBe(true);

  const g2 = fresh();
  const r2 = signSynd(g2);
  ev(g2, 'GAME.state.money.cash = 0'); // 没钱还第一期
  adv(g2, 95);
  const ln2 = J(g2, "bankStateData().bankLoans.find(l => l.kind === 'synd')");
  expect(ln2.status).toBe('overdue');
  expect(ln2.rate).toBeCloseTo(Math.round(r2.loan.rate * 1.5 * 10000) / 10000, 10);
  expect(identity(g2)).toBe(true); // 滚入的利息与债务同步
});

test('债券评级定价单调性：信用评分越高票面利率越低，期限越长略高', () => {
  const g = fresh();
  const scores = [95, 85, 75, 65, 55, 45];
  const rates = scores.map(s => ev(g, `bankBondQuote(3000000, 3, { score: ${s} }).couponRate`));
  for (let i = 1; i < rates.length; i++) expect(rates[i]).toBeGreaterThan(rates[i - 1]);
  const grades = scores.map(s => ev(g, `bankBondQuote(3000000, 3, { score: ${s} }).grade`));
  expect(grades).toEqual(['AAA', 'AAA', 'AA', 'A', 'BBB', 'BB']);
  expect(ev(g, 'bankBondQuote(3000000, 5, { score: 72 }).couponRate'))
    .toBeGreaterThan(ev(g, 'bankBondQuote(3000000, 2, { score: 72 }).couponRate'));
  // 当前信用（72 分 A 级）定价与发行一致
  const q = J(g, 'bankBondQuote(3000000, 3)');
  expect(q.score).toBe(72);
  expect(q.fee).toBe(24000); // 承销费 0.8%
  expect(q.annualCoupon).toBe(Math.round(3000000 * q.couponRate));
});

test('债券发行真账：承销费真扣、余额并入债务、拒绝零副作用', () => {
  const g = fresh();
  expect(J(g, "bankBondIssue({ amount: 1000000, years: 3 })").ok).toBe(false); // 规模太小
  expect(J(g, "bankBondIssue({ amount: 3000000, years: 9 })").ok).toBe(false);
  const cash0 = ev(g, 'GAME.state.money.cash');
  const r = issueBond(g);
  expect(r.ok).toBe(true);
  expect(r.fee).toBe(24000);
  expect(ev(g, 'GAME.state.money.cash')).toBe(cash0 + 3000000 - 24000);
  expect(ev(g, 'bankBondBalance()')).toBe(3000000);
  expect(ev(g, 'bankLoanBalance()')).toBe(3000000);
  expect(ev(g, 'GAME.state.money.loan')).toBe(1800000 + 3000000);
  expect(identity(g)).toBe(true);
  expect(r.bond.dueDay).toBe(214 + 3 * 365);
  expect(r.bond.nextCouponDay).toBe(214 + 365);
});

test('债券到期还本付息：按年付息、到期本息一次还清、债务归位', () => {
  const g = fresh();
  const r = issueBond(g, 2000000, 2);
  const annual = Math.round(2000000 * r.bond.couponRate);
  ev(g, 'GAME.state.money.cash = 20000000');
  adv(g, 365);
  let bond = J(g, 'bankDeepState().bonds[0]');
  expect(bond.status).toBe('active');
  expect(bond.couponPaid).toBe(annual); // 第一年利息已付
  expect(bond.balance).toBe(2000000);
  adv(g, 365);
  bond = J(g, 'bankDeepState().bonds[0]');
  expect(bond.status).toBe('closed');
  expect(bond.balance).toBe(0);
  expect(bond.couponPaid).toBe(annual * 2); // 两年利息都付了，最后一期随本金
  expect(ev(g, 'bankBondBalance()')).toBe(0);
  expect(ev(g, 'GAME.state.money.loan')).toBe(1800000);
  expect(identity(g)).toBe(true);
});

test('债券到期还不上：转逾期、利息滚入总额、罚息按日真扣、补还结清', () => {
  const g = fresh();
  const r = issueBond(g, 2000000, 2);
  ev(g, 'GAME.state.money.cash = 0');
  adv(g, 2 * 365 + 10);
  const bond = J(g, 'bankDeepState().bonds[0]');
  expect(bond.status).toBe('overdue');
  expect(bond.balance).toBeGreaterThan(2000000); // 付不出的利息滚入
  expect(identity(g)).toBe(true);
  expect(ev(g, "bankStateData().credit.events.some(e => e.why.includes('债券'))")).toBe(true);
  ev(g, 'GAME.state.money.cash = 20000000');
  const redeem = J(g, `bankBondRedeem('${r.bond.id}', 0)`);
  expect(redeem.ok).toBe(true);
  expect(redeem.premium).toBe(0); // 逾期补还不收溢价
  expect(redeem.closed).toBe(true);
  expect(ev(g, 'bankBondBalance()')).toBe(0);
  expect(identity(g)).toBe(true);
});

test('债券二级价格随信用与市场利率波动，提前赎回收溢价', () => {
  const g = fresh();
  const r = issueBond(g);
  const p0 = ev(g, 'bankBondPrice(bankDeepState().bonds[0])');
  expect(p0).toBeGreaterThan(99);
  expect(p0).toBeLessThan(101);
  // 信用变差 → 价格跌
  ev(g, 'bankStateData().credit.score = 45; bankStateData().credit.lastCalcDay = GAME.state.time.day;');
  const p1 = ev(g, 'bankBondPrice(bankDeepState().bonds[0])');
  expect(p1).toBeLessThan(p0 - 2);
  // 信用恢复但市场利率走高 → 价格也跌
  ev(g, 'bankStateData().credit.score = 72; bankStateData().lpr.y5 += 0.01;');
  const p2 = ev(g, 'bankBondPrice(bankDeepState().bonds[0])');
  expect(p2).toBeLessThan(p0);
  ev(g, 'bankStateData().lpr.y5 -= 0.01;');
  // 距到期一年以上提前赎回付 1% 溢价
  ev(g, 'GAME.state.money.cash = 20000000');
  const cash0 = ev(g, 'GAME.state.money.cash');
  const redeem = J(g, `bankBondRedeem('${r.bond.id}', 1000000)`);
  expect(redeem).toMatchObject({ ok: true, paid: 1000000, premium: 10000, closed: false });
  expect(ev(g, 'GAME.state.money.cash')).toBe(cash0 - 1010000);
  expect(ev(g, 'bankBondBalance()')).toBe(2000000);
  expect(identity(g)).toBe(true);
});

test('借款约定违约（资产负债率越线）：利率上浮、冻结新融资、信用落账、复核通过后恢复', () => {
  const g = fresh();
  const s = signSynd(g, 8000000);
  const b = issueBond(g, 5000000);
  const syndRate0 = s.loan.rate, coupon0 = b.bond.couponRate;
  ev(g, 'GAME.state.money.cash = 100000'); // 钱花出去了，负债占比冲过六成
  expect(ev(g, 'bankDebtRatio()')).toBeGreaterThan(0.60);
  const check = J(g, 'bankCovenantCheck(GAME.state.time.day, { force: true })');
  expect(check.breach).toBe(true);
  expect(check.breaches.join('')).toContain('资产负债率');
  expect(ev(g, "bankDeepState().covenant.status")).toBe('违约');
  expect(ev(g, "bankStateData().bankLoans.find(l => l.kind === 'synd').rate")).toBeCloseTo(syndRate0 + 0.005, 10);
  expect(ev(g, 'bankDeepState().bonds[0].couponRate')).toBeCloseTo(coupon0 + 0.005, 10);
  // 新融资全冻结：普通贷款、银团、债券都不批
  expect(J(g, "bankApplyLoan('gzcb', 'op', 100000, 'fixed', 365, {})").ok).toBe(false);
  expect(signSynd(g, 3000000).ok).toBe(false);
  expect(issueBond(g, 2000000).ok).toBe(false);
  expect(ev(g, "bankStateData().credit.events.some(e => e.why.includes('借款约定'))")).toBe(true);
  // 重复复核不重复上浮
  J(g, 'bankCovenantCheck(GAME.state.time.day, { force: true })');
  expect(ev(g, "bankStateData().bankLoans.find(l => l.kind === 'synd').rate")).toBeCloseTo(syndRate0 + 0.005, 10);
  // 把钱赚回来、负债占比降回去 → 复核通过，利率恢复、解冻
  ev(g, 'GAME.state.money.cash = 30000000');
  const cure = J(g, 'bankCovenantCheck(GAME.state.time.day, { force: true })');
  expect(cure.breach).toBe(false);
  expect(ev(g, "bankDeepState().covenant.status")).toBe('正常');
  expect(ev(g, "bankStateData().bankLoans.find(l => l.kind === 'synd').rate")).toBeCloseTo(syndRate0, 10);
  expect(ev(g, 'bankDeepState().bonds[0].couponRate')).toBeCloseTo(coupon0, 10);
  expect(J(g, "bankApplyLoan('gzcb', 'op', 100000, 'fixed', 365, {})").ok).toBe(true);
});

test('借款约定违约（利息覆盖不足）：当月损益撑不起利息也算越线', () => {
  const g = fresh();
  signSynd(g);
  // 当月净亏，赚的钱不够付利息的一倍半
  ev(g, 'finMonthPL = function () { return { netC: -50000000, days: 30 }; }');
  const m = J(g, 'bankCovenantMetrics()');
  expect(m.coverage).toBeLessThan(1.5);
  const check = J(g, 'bankCovenantCheck(GAME.state.time.day, { force: true })');
  expect(check.breach).toBe(true);
  expect(check.breaches.join('')).toContain('利息');
  // 经营转好后复核通过
  ev(g, 'finMonthPL = function () { return { netC: 200000000, days: 30 }; }');
  expect(J(g, 'bankCovenantCheck(GAME.state.time.day, { force: true })').breach).toBe(false);
});

test('违约后申请宽限与提前到期：宽限费真扣解冻一季，提前到期改 30 天后还', () => {
  const g = fresh();
  signSynd(g);
  issueBond(g);
  ev(g, 'GAME.state.money.cash = 5000000');
  // 先制造越线再把现金补回付宽限费（现金本身计入资产，靠损益越线更稳）
  ev(g, 'finMonthPL = function () { return { netC: -50000000, days: 30 }; }');
  expect(J(g, 'bankCovenantCheck(GAME.state.time.day, { force: true })').breach).toBe(true);
  const cash0 = ev(g, 'GAME.state.money.cash');
  const waiver = J(g, 'bankCovenantWaiver()');
  expect(waiver.ok).toBe(true);
  expect(waiver.fee).toBe(Math.max(10000, Math.round(8000000 * 0.002)));
  expect(ev(g, 'GAME.state.money.cash')).toBe(cash0 - waiver.fee);
  expect(ev(g, "bankDeepState().covenant.status")).toBe('豁免中');
  expect(J(g, "bankApplyLoan('gzcb', 'op', 100000, 'fixed', 365, {})").ok).toBe(true);

  const g2 = fresh();
  signSynd(g2);
  const b2 = issueBond(g2);
  ev(g2, 'finMonthPL = function () { return { netC: -50000000, days: 30 }; }');
  J(g2, 'bankCovenantCheck(GAME.state.time.day, { force: true })');
  const day = ev(g2, 'GAME.state.time.day');
  const accel = J(g2, 'bankCovenantAccelerate()');
  expect(accel.ok).toBe(true);
  expect(accel.dueDay).toBe(day + 30);
  expect(ev(g2, "bankStateData().bankLoans.find(l => l.kind === 'synd').dueDay")).toBe(day + 30);
  expect(ev(g2, 'bankDeepState().bonds[0].dueDay')).toBe(day + 30);
  // 30 天内筹足现金：债券到期还本付息自动结清
  ev(g2, 'GAME.state.money.cash = 30000000');
  adv(g2, 31);
  expect(ev(g2, 'bankDeepState().bonds[0].status')).toBe('closed');
  expect(identity(g2)).toBe(true);
  expect(b2.ok).toBe(true);
});

test('约定每季自动复核：日推进到复核日自动检核并留记录', () => {
  const g = fresh();
  signSynd(g);
  expect(ev(g, 'bankDeepState().covenant.nextCheckDay')).toBe(214 + 90);
  ev(g, 'GAME.state.money.cash = 20000000');
  adv(g, 89);
  expect(ev(g, 'bankDeepState().covenant.checks.length')).toBe(0);
  adv(g, 1);
  const checks = J(g, 'bankDeepState().covenant.checks');
  expect(checks.length).toBe(1);
  expect(checks[0].day).toBe(304);
  expect(checks[0].breaches).toEqual([]);
  expect(ev(g, 'bankDeepState().covenant.nextCheckDay')).toBe(304 + 90);
});

test('旧档自愈：没有 deep 域、债券记录损坏、银团份额表丢失都能补齐', () => {
  const g = fresh();
  signSynd(g);
  issueBond(g);
  ev(g, 'delete GAME.state.bank.deep; delete bankStateData().bankLoans[0].members;');
  const st = J(g, 'bankStateData()');
  expect(st.deep.bonds).toEqual([]);
  expect(st.deep.covenant.status).toBe('正常');
  expect(st.bankLoans[0].members.length).toBe(1);
  expect(st.bankLoans[0].members[0].balance).toBe(5000000);
  ev(g, `GAME.state.bank.deep = { bonds: [{ id: 'x', balance: '坏', principal: 1, couponRate: 0.05, dueDay: 999 }, null,
    { id: 'bond-ok', principal: 1000000, balance: 1000000, couponRate: 0.05, dueDay: 9999, status: 'active' }],
    covenant: { status: '怪状态', checks: '坏' } }; bankStateData();`);
  const bonds = J(g, 'bankDeepState().bonds');
  expect(bonds.length).toBe(1);
  expect(bonds[0].id).toBe('bond-ok');
  expect(ev(g, "bankDeepState().covenant.status")).toBe('正常');
  expect(ev(g, 'bankBondBalance()')).toBe(1000000);
});

test('界面：银团与债券页签进银行与融资，按钮齐全，文案只写游戏世界的事', () => {
  const g = fresh();
  signSynd(g);
  issueBond(g);
  const html = ev(g, 'bankFinanceDeepHtml(bankReport())');
  for (const t of ['银团贷款', '牵头行', '统一签约放款', '公司债券', '发行债券', '票面利率',
    '与银行的借款约定', '资产负债率', 'data-bank-synd-repay', 'data-bank-bond-redeem', 'bkSyndGo', 'bkBondGo']) {
    expect(html, t).toContain(t);
  }
  for (const bad of ['模型口径', '内部模型', '状态机', '权重', '系数', '归属', '管线', '指挥中心', '工作台皮肤', '决策引擎', '规则引擎']) {
    expect(html, bad).not.toContain(bad);
  }
  // 页签体系里能切到这一页并渲染
  ev(g, "bankFinTab = 'deep'");
  const rendered = ev(g, `(function () {
    var el = { innerHTML: '', querySelectorAll: function () { return []; }, querySelector: function () { return null; } };
    bankFinanceHome(el, null, null);
    return el.innerHTML;
  })()`);
  expect(rendered).toContain('银团与债券');
  expect(rendered).toContain('统一签约放款');
  // mut 入口齐全
  for (const fn of ['syndicatePlan', 'signSyndicate', 'bondQuote', 'issueBond', 'redeemBond', 'covenantCheck', 'covenantWaiver', 'covenantAccelerate']) {
    expect(ev(g, `typeof GAME.mut.bank.${fn}`), fn).toBe('function');
  }
});
