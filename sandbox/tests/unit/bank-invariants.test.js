/* 银行与金融系统（sandbox/bank/bank.js）模块级深测 —— 不变量测试。
* 依据：BANK-DESIGN.md（§2.2 恒等式 / §4 产品 / §5 信用 / §6 利率引擎 / §10 闸门）、
* team-prep/testing/invariants-checklist.md 的 F1–F6 与 H2、bank/BANK-SPLICE.md §4 自检清单。
* 加载：newmods-harness 的 createGameWithNewMods()（credit → bank 顺序）；
* 「credit 缺席降级」用例单独只加载 bank.js。
* 只新建本文件，未改任何现有测试文件。 */
import { test, expect, beforeEach} from 'vitest';
import fc from 'fast-check';
import fs from 'node:fs';
import path from 'node:path';
import { runInContext} from 'node:vm';
import { fileURLToPath} from 'node:url';
import { createGame, ev} from './harness.js';
import { createGameWithNewMods} from './newmods-harness.js';

const SANDBOX = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const BANK_SRC = fs.readFileSync(path.join(SANDBOX, 'bank', 'bank.js'), 'utf8');

let g;
beforeEach(() => { g = createGameWithNewMods();});

/* ---------- 工具 ---------- */
function advDays(game, n) { // 逐日推进（每天触发一次 bankDailyTick）
for (let i = 0; i < n; i++) { ev(game, 'GAME.state.time.day++'); ev(game, 'bankDailyTick()');}
}
function jumpDays(game, n) { // 一次跳 N 天后只触发一次 tick（模块内部逐日补跑）
ev(game, `GAME.state.time.day += ${n}`); ev(game, 'bankDailyTick()');
}
function disburseFixture(game, over) {
const o = Object.assign({ id: 'app-fx', bankId: 'icbc', kind: 'op', amount: 200000, rateType: 'fixed', termDays: 365, collateral: null, rate: 0.045, spread: 150, applyDay: 214, approveDay: 214, approveDays: 0, status: '审批中'}, over || {});
return ev(game, `(function(){ var app = ${JSON.stringify(o)}; var ln = _bankDisburse(app); return ln? JSON.parse(JSON.stringify(ln)): null;})()`);
}
function loanIdentity(game) {
return ev(game, 'GAME.state.money.loan === 1800000 + GAME.sel.op385Balance() + bankLoanBalance()');
}

/* ================= 报价引擎（§6） ================= */

test('报价确定性：两个全新游戏同日行情逐字段一致；同日重复重算同值', () => {
const g2 = createGameWithNewMods();
expect(ev(g, 'JSON.stringify(bankQuotes())')).toBe(ev(g2, 'JSON.stringify(bankQuotes())'));
const a = ev(g, 'JSON.stringify(bankRefreshQuotes(230, true))');
const b = ev(g, 'JSON.stringify(bankRefreshQuotes(230, true))');
expect(a).toBe(b);
});

test('报价公式：经营贷报价 = LPR + 产品基准 60bp + 银行状态加点 + 信用调整（±噪声 3bp 内）', () => {
ev(g, 'bankRefreshQuotes(214, true)');
const rows = ev(g, `(function(){
var st = bankStateData(); var tier = bankCreditTier(st.credit.score);
return BANK_PARAMS.banks.map(function(p){
var q = bankQuoteOf(p.id); var bs = st.bankState[p.id];
var expectOp = st.lpr.y1 + (BANK_PARAMS.products.op.baseSpreadBp + bs.spreadAdj + tier.adjBp) / 10000;
var expectCr = Math.max(st.lpr.y1, st.lpr.y1 + (BANK_PARAMS.products.credit.baseSpreadBp + bs.spreadAdj + tier.adjBp + (p.id==='ccb'?25:0)) / 10000);
return { id: p.id, opDiff: Math.abs(q.loanOp - expectOp), crDiff: Math.abs(q.loanCredit - expectCr)};
});
})()`);
for (const r of rows) { expect(r.opDiff, r.id).toBeLessThanOrEqual(0.0004); expect(r.crDiff, r.id).toBeLessThanOrEqual(0.0004);}
});

test('银行状态加点钳制 −40~+80bp；hunger/quota 恒在 [0,1]（60 天逐日断言）', () => {
for (let d = 214; d <= 274; d++) {
ev(g, `bankRefreshQuotes(${d}, true)`);
const bad = ev(g, `(function(){ var s = bankStateData(); return BANK_PARAMS.banks.some(function(p){ var b = s.bankState[p.id]; return!b || b.spreadAdj < -40 || b.spreadAdj > 80 || b.hunger < 0 || b.hunger > 1 || b.quota < 0 || b.quota > 1;});})()`);
expect(bad, 'day ' + d).toBe(false);
}
});

test('日变动钳制 ±8bp：40 天内 15 行 × 7 个利率字段无一超限', () => {
let prev = ev(g, 'bankRefreshQuotes(214, true)');
for (let d = 215; d <= 254; d++) {
const cur = ev(g, `bankRefreshQuotes(${d}, true)`);
for (const b of Object.keys(cur)) for (const f of ['depDemand', 'depNotice', 'depTerm1y', 'wealth', 'loanCredit', 'loanOp', 'loanMortgage']) {
expect(Math.abs(Math.round((cur[b][f] - prev[b][f]) * 10000)), `${b}.${f}@${d}`).toBeLessThanOrEqual(8);
}
prev = cur;
}
});

test('状态平滑：hunger/quota 单日变化 ≤ 平滑系数 0.25（不跳变）', () => {
let prev = ev(g, '(function(){ bankRefreshQuotes(214, true); var s = bankStateData(); var o = {}; BANK_PARAMS.banks.forEach(function(p){ o[p.id] = [s.bankState[p.id].hunger, s.bankState[p.id].quota];}); return o;})()');
for (let d = 215; d <= 244; d++) {
const cur = ev(g, `(function(){ bankRefreshQuotes(${d}, true); var s = bankStateData(); var o = {}; BANK_PARAMS.banks.forEach(function(p){ o[p.id] = [s.bankState[p.id].hunger, s.bankState[p.id].quota];}); return o;})()`);
for (const id of Object.keys(cur)) {
expect(Math.abs(cur[id][0] - prev[id][0])).toBeLessThanOrEqual(0.251);
expect(Math.abs(cur[id][1] - prev[id][1])).toBeLessThanOrEqual(0.251);
}
prev = cur;
}
});

test('属性：任意天数下报价恒在合法区间（贷款 ≥ LPR、存款 > 0、理财 ≤ 2.30%+40bp 量级）', () => {
fc.assert(fc.property(fc.integer({ min: 214, max: 1200}), (day) => {
const gg = createGameWithNewMods();
const qs = ev(gg, `bankRefreshQuotes(${day}, true)`);
const lpr = ev(gg, 'bankStateData().lpr.y1');
return Object.values(qs).every(q => q.loanOp >= lpr && q.loanCredit >= lpr && q.loanMortgage >= lpr
&& q.depDemand > 0 && q.depTerm1y > 0 && q.wealth <= 0.0271 && q.wealth > 0);
}), { numRuns: 25});
});

/* ================= 合同锁定（§6.5） ================= */

test('固定利率合同：90 天行情与 LPR 变动都改不了 rate', () => {
ev(g, "GAME.state.money.cash = 5000000");
const ln = disburseFixture(g, { rateType: 'fixed', rate: 0.045});
ev(g, 'bankStateData().lpr.y1 = 0.02'); // 假想 LPR 大动
advDays(g, 90);
const now = ev(g, 'bankStateData().bankLoans[0]');
expect(now.id).toBe(ln.id); expect(now.rate).toBe(0.045); expect(now.nextRepriceDay).toBe(null);
});

test('浮动合同：重定价日前 LPR 变了 rate 不变；到重定价日 rate = 新 LPR + 原 spread，spread 终身不变且留流水', () => {
ev(g, "GAME.state.money.cash = 5000000");
const ln = disburseFixture(g, { rateType: 'float', rate: 0.04, spread: 100});
expect(ln.nextRepriceDay).toBe(214 + 90);
ev(g, 'bankStateData().lpr.y1 = 0.028');
advDays(g, 89); // 到第 303 天，未到重定价日 304
let now = ev(g, 'bankStateData().bankLoans[0]');
expect(now.rate).toBe(0.04);
advDays(g, 1); // 第 304 天 = 重定价日
now = ev(g, 'bankStateData().bankLoans[0]');
expect(now.rate).toBe(0.038); // 0.028 + 100bp
expect(now.spread).toBe(100);
expect(now.nextRepriceDay).toBe(304 + 90);
expect(ev(g, "bankStateData().ledger.filter(l => l.kind === '重定价').length")).toBe(1);
advDays(g, 30); // 非重定价日不再改
expect(ev(g, 'bankStateData().bankLoans[0].rate')).toBe(0.038);
});

test('行情重算永不改写任何合同 rate（30 天逐日断言，F5）', () => {
ev(g, "GAME.state.money.cash = 5000000");
disburseFixture(g, { id: 'a-fx1', rateType: 'fixed', rate: 0.045});
disburseFixture(g, { id: 'a-fx2', bankId: 'gzcb', rateType: 'float', rate: 0.042, spread: 120});
for (let d = 215; d <= 244; d++) {
ev(g, `bankRefreshQuotes(${d}, true)`);
const rates = ev(g, 'bankStateData().bankLoans.map(l => l.rate)');
expect(rates).toEqual([0.045, 0.042]); // 浮动合同首个重定价日在 304 天，期间不变
}
});

/* ================= 计息结构（§2.2，与 op385 同构） ================= */

test('银行计息 = round(余额 × 合同 rate / 365 × 天数)，逐元相等；同日重入去重为 0（F4）', () => {
ev(g, "GAME.state.money.cash = 5000000");
const ln = disburseFixture(g, { amount: 300000, rate: 0.045});
const expectInterest = Math.round(ln.balance * ln.rate / 365 * 10);
const cash0 = ev(g, 'GAME.state.money.cash');
const got = ev(g, 'bankAccrueLoanInterest(224)');
expect(got).toBe(expectInterest);
expect(cash0 - ev(g, 'GAME.state.money.cash')).toBe(expectInterest);
expect(ev(g, 'bankAccrueLoanInterest(224)')).toBe(0); // 同日重入
expect(ev(g, 'bankStateData().bankLoans[0].lastInterestDay')).toBe(224);
});

test('计息现金不足：先扣光现金，差额滚入余额且债务总额同步增加（与 op385 同规则）', () => {
const ln = disburseFixture(g, { amount: 300000, rate: 0.045});
ev(g, "GAME.state.money.cash = 100"); // 放款后再压现金：放款本身会把本金打进现金
const interest = Math.round(ln.balance * ln.rate / 365 * 10);
const loan0 = ev(g, 'GAME.state.money.loan');
ev(g, 'bankAccrueLoanInterest(224)');
expect(ev(g, 'GAME.state.money.cash')).toBe(0);
expect(ev(g, 'bankStateData().bankLoans[0].balance')).toBe(ln.balance + (interest - 100));
expect(ev(g, 'GAME.state.money.loan')).toBe(loan0 + (interest - 100));
expect(ev(g, 'bankStateData().bankLoans[0]._rolls')).toBe(1);
expect(loanIdentity(g)).toBe(true);
});

test('属性：任意余额/利率/天数的跨度计息恒等于公式重算', () => {
fc.assert(fc.property(
fc.integer({ min: 10000, max: 2000000}), fc.integer({ min: 100, max: 800}), fc.integer({ min: 1, max: 90}),
(bal, rateBp, days) => {
const gg = createGameWithNewMods();
ev(gg, 'GAME.state.money.cash = 100000000');
const ln = disburseFixture(gg, { amount: bal, rate: rateBp / 10000});
const got = ev(gg, `bankAccrueLoanInterest(${214 + days})`);
return got === Math.round(ln.balance * ln.rate / 365 * days);
}), { numRuns: 40});
});

test('快进 ≡ 逐日推进：含待放款申请时两种推进方式 bank 域与现金逐项一致（F6 模块级）', () => {
function scenario(mode) {
const gg = createGameWithNewMods();
ev(gg, "GAME.state.money.cash = 5000000");
ev(gg, "bankPlaceDeposit('term', 'gzcb', 50000, 365)");
const a = ev(gg, "bankApplyLoan('gzcb', 'op', 200000, 'float', 365, {})");
expect(a.ok).toBe(true);
if (mode === 'step') advDays(gg, 40); else jumpDays(gg, 40);
return ev(gg, 'JSON.stringify({ loans: bankStateData().bankLoans, apps: bankStateData().applications.map(a=>[a.status, a.loanId]), cash: GAME.state.money.cash, loan: GAME.state.money.loan, dep: bankTotalDeposits(), demand: bankStateData().demand})');
}
expect(scenario('jump')).toBe(scenario('step'));
});

/* ================= 资金恒等式（§2.2，F1–F3） ================= */

test('GAME_LOAN 恒等式：开局 / 借 op385 / 银行放款 / 还款 四点恒成立（F1）', () => {
expect(loanIdentity(g)).toBe(true);
expect(ev(g, 'GAME.state.money.loan')).toBe(1800000);
ev(g, 'GAME.mut.money.borrowOp385(200000)');
expect(loanIdentity(g)).toBe(true);
ev(g, "GAME.state.money.cash = 5000000");
disburseFixture(g, { amount: 300000});
expect(loanIdentity(g)).toBe(true);
const ln = ev(g, 'bankStateData().bankLoans[0]');
ev(g, `bankRepayLoan('${ln.id}', 100000)`);
expect(loanIdentity(g)).toBe(true);
});

test('总资金恒等式：存/取只在 cash 与 deposits 间移动，总资金不变；利息入账才增加（F2）', () => {
const funds0 = ev(g, 'bankTotalFunds()');
const dep = ev(g, "bankPlaceDeposit('term', 'gzrcb', 50000, 365)").deposit;
expect(ev(g, 'bankTotalFunds()')).toBe(funds0);
expect(ev(g, 'bankTotalDeposits()')).toBe(50000);
const r = ev(g, `bankRedeemDeposit('${dep.id}', { day: ${214 + 365}})`);
expect(r.ok).toBe(true);
expect(ev(g, 'bankTotalFunds()')).toBe(funds0 + r.interest); // 本金回到 cash，总资金只多利息
});

test('放款只动一次：money.loan 与 money.cash 各 += 放款额（按万取整后的 got），不多不少（F3）', () => {
ev(g, "GAME.state.money.cash = 1000000");
const c0 = ev(g, 'GAME.state.money.cash'), l0 = ev(g, 'GAME.state.money.loan');
const ln = disburseFixture(g, { amount: 200001}); // 非整万：borrow 按万向上取整
expect(ln.balance).toBe(210000);
expect(ev(g, 'GAME.state.money.cash') - c0).toBe(210000);
expect(ev(g, 'GAME.state.money.loan') - l0).toBe(210000);
});

test('属性：随机存/借/还序列下两条恒等式每步成立', () => {
fc.assert(fc.property(fc.array(fc.record({
op: fc.constantFrom('dep', 'apply', 'repay', 'accrue'),
amt: fc.integer({ min: 10000, max: 300000}),
}), { minLength: 3, maxLength: 10}), (seq) => {
const gg = createGameWithNewMods();
ev(gg, 'GAME.state.money.cash = 3000000');
for (const s of seq) {
if (s.op === 'dep') ev(gg, `bankPlaceDeposit('term', 'gzcb', ${s.amt}, 365)`);
else if (s.op === 'apply') { const a = ev(gg, `bankApplyLoan('gzcb', 'op', ${s.amt}, 'fixed', 365, {})`); if (a.ok) { ev(gg, `GAME.state.time.day = ${a.application.approveDay}`); ev(gg, 'bankDailyTick()');}}
else if (s.op === 'repay') { const ln = ev(gg, 'bankStateData().bankLoans.find(l => l.status === "active")'); if (ln) ev(gg, `bankRepayLoan('${ln.id}', ${s.amt})`);}
else ev(gg, 'bankAccrueLoanInterest(GAME.state.time.day + 5)');
if (!loanIdentity(gg)) return false;
if (ev(gg, 'bankTotalFunds()!== GAME.state.money.cash + bankTotalDeposits()')) return false;
}
return true;
}), { numRuns: 25});
});

/* ================= op385 零触碰（§2.3 红线） ================= */

test('源码 grep：bank.js 无 borrowOp385/accrueOp385Interest 调用、无 money.loans 读写', () => {
const code = BANK_SRC.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, ''); // 去注释后查
expect(code).not.toMatch(/borrowOp385\s*\(/);
expect(code).not.toMatch(/accrueOp385Interest\s*\(/);
expect(code).not.toMatch(/money\.loans/);
expect(code).not.toMatch(/money\.repay\s*\(/);
});

test('运行前后深比较：全套银行操作 + 40 天推进后 money.loans 与旧贷逐字节不变', () => {
ev(g, 'GAME.mut.money.borrowOp385(150000)');
const before = ev(g, 'JSON.stringify(GAME.state.money.loans)');
ev(g, "bankPlaceDeposit('term', 'icbc', 50000, 365)");
ev(g, "bankApplyLoan('gzcb', 'op', 100000, 'fixed', 365, {})");
advDays(g, 40);
const ln = ev(g, 'bankStateData().bankLoans[0]');
if (ln) ev(g, `bankRepayLoan('${ln.id}', 0)`);
expect(ev(g, 'JSON.stringify(GAME.state.money.loans)')).toBe(before);
});

/* ================= 信用分 v1（§5，权重/慢升/快跌/降级） ================= */

test('四因子权重 40/25/20/15 且 raw = 四因子加权取整（公式复算）', () => {
const w = ev(g, 'BANK_PARAMS.creditWeights');
expect(w).toEqual({ repay: 0.40, tax: 0.25, flow: 0.20, scale: 0.15});
const f = ev(g, 'bankCreditFactors()');
expect(f.raw).toBe(Math.round(f.repay * 0.40 + f.tax * 0.25 + f.flow * 0.20 + f.scale * 0.15));
expect(f.feedPresent).toBe(true); // credit 在场：读事实层（§13 换源）
});

test('初始分 72 / A 级；评级带与变现档位边界正确', () => {
expect(ev(g, 'bankCreditScore()')).toBe(72);
expect(ev(g, "bankGradeOf(85)")).toBe('AAA'); expect(ev(g, "bankGradeOf(84)")).toBe('AA');
expect(ev(g, "bankGradeOf(65)")).toBe('A'); expect(ev(g, "bankGradeOf(55)")).toBe('BBB');
expect(ev(g, "bankGradeOf(44)")).toBe('B');
expect(ev(g, 'bankCreditTier(85).adjBp')).toBe(-30); expect(ev(g, 'bankCreditTier(85).coeff')).toBe(1.5);
expect(ev(g, 'bankCreditTier(60).adjBp')).toBe(60); expect(ev(g, 'bankCreditTier(60).coeff')).toBe(0.6);
});

test('慢升：30 天涨幅封顶 +2，60 天累计封顶 +4（raw 高于现分时）', () => {
expect(ev(g, 'bankCreditFactors().raw')).toBeGreaterThan(72); // 前提：现算 raw 高于初始分
ev(g, 'GAME.state.time.day = 244'); ev(g, 'bankRecalcCredit(true)');
expect(ev(g, 'GAME.state.bank.credit.score')).toBe(74);
ev(g, 'GAME.state.time.day = 274'); ev(g, 'bankRecalcCredit(true)');
expect(ev(g, 'GAME.state.bank.credit.score')).toBe(76);
});

test('快跌：银行贷款逾期被计入还款因子，信用分即时下调（不被慢升封顶吞掉）', () => {
ev(g, "GAME.state.money.cash = 5000000");
const ln = disburseFixture(g, { amount: 100000, rate: 0.05, termDays: 365});
// 直接构造逾期事实：转 overdue 并把到期日放到 20 天前
ev(g, `(function(){ var l = bankStateData().bankLoans[0]; l.status = 'overdue'; l.dueDay = 214 - 20; l.overdueDay = 215;})()`);
const f = ev(g, 'bankCreditFactors()');
expect(f.overdueCount).toBeGreaterThanOrEqual(1);
ev(g, 'bankRecalcCredit(true)');
expect(ev(g, 'GAME.state.bank.credit.score')).toBeLessThan(72);
});

test('逾期罚息：到期未还转 overdue 且 rate ×罚息倍数（平安 1.8 / 一般 1.5），只转一次不重复乘', () => {
ev(g, "GAME.state.money.cash = 5000000");
disburseFixture(g, { bankId: 'pab', amount: 100000, rate: 0.05, termDays: 30});
disburseFixture(g, { id: 'a-fx3', bankId: 'icbc', amount: 100000, rate: 0.04, termDays: 30});
advDays(g, 31);
let loans = ev(g, 'bankStateData().bankLoans');
expect(loans[0].status).toBe('overdue'); expect(loans[0].rate).toBe(0.09); // 0.05 × 1.8
expect(loans[1].status).toBe('overdue'); expect(loans[1].rate).toBe(0.06); // 0.04 × 1.5
advDays(g, 10);
loans = ev(g, 'bankStateData().bankLoans');
expect(loans[0].rate).toBe(0.09); expect(loans[1].rate).toBe(0.06); // 不重复上浮
});

test('credit 域缺失时降级不崩：只加载 bank.js 时评分/报价/存借全可用', () => {
const gg = createGame(); // 旧九文件，无 credit
runInContext(BANK_SRC, gg, { filename: 'bank.js'});
expect(ev(gg, 'bankCreditFactors().feedPresent')).toBe(false);
expect(ev(gg, 'bankCreditScore()')).toBe(72);
expect(ev(gg, "bankQuoteOf('icbc').loanOp")).toBeGreaterThan(0);
expect(ev(gg, "bankPlaceDeposit('term', 'gzcb', 10000, 365).ok")).toBe(true);
});

/* 已知缺口（二期范围，BANK-SPLICE.md §5 明示未做）：逾期 >15 天全行额度 ×0.7 收紧。
* 用 test.fails 固化设计稿 §5.3 的期望行为：二期实现后本条会反转为失败，提醒改回普通 test。 */
test.fails('逾期超 15 天：全行授信额度 ×0.7 收紧', () => {
ev(g, "GAME.state.money.cash = 5000000");
const line0 = ev(g, "bankCreditLine('icbc').line");
disburseFixture(g, { amount: 100000, rate: 0.05, termDays: 30});
advDays(g, 31 + 16); // 到期 + 逾期 16 天
const line1 = ev(g, "bankCreditLine('icbc').line");
expect(line1).toBeLessThanOrEqual(Math.round(line0 * 0.7) + 1);
});

/* ================= 贷款双闸与审批（§4.4/§8.2） ================= */

test('杠杆率闸：负债率 >65% 时任何银行不得新增贷款', () => {
ev(g, 'GAME.state.money.loan = 20000000');
expect(ev(g, 'bankDebtRatio()')).toBeGreaterThan(0.65);
const r = ev(g, "bankApplyLoan('icbc', 'op', 100000, 'fixed', 365, {})");
expect(r.ok).toBe(false); expect(r.reason).toContain('负债');
});

test('授信额度闸：超过产品可批上限必拒；上限内可批', () => {
const line = ev(g, "bankCreditLine('gzrcb')");
const capOp = Math.floor(line.left * 0.60);
expect(ev(g, `bankApplyLoan('gzrcb', 'op', ${capOp + 10000}, 'fixed', 365, {})`).ok).toBe(false);
expect(ev(g, `bankApplyLoan('gzrcb', 'op', ${Math.min(capOp, 100000)}, 'fixed', 365, {})`).ok).toBe(true);
});

test('批准 ≠ 放款：申请当日无贷款、现金债务不动；审批天数走完才放款', () => {
ev(g, "GAME.state.money.cash = 1000000");
const c0 = ev(g, 'GAME.state.money.cash'), l0 = ev(g, 'GAME.state.money.loan');
const a = ev(g, "bankApplyLoan('gzcb', 'op', 200000, 'fixed', 365, {})");
expect(a.ok).toBe(true); expect(a.approveDays).toBeGreaterThanOrEqual(1);
expect(ev(g, 'bankStateData().bankLoans.length')).toBe(0);
expect(ev(g, 'GAME.state.money.cash')).toBe(c0); expect(ev(g, 'GAME.state.money.loan')).toBe(l0);
advDays(g, a.approveDays);
expect(ev(g, 'bankStateData().bankLoans.length')).toBe(1);
expect(ev(g, 'bankStateData().bankLoans[0].takenDay')).toBe(214 + a.approveDays);
});

test('信用 <55 门槛：普通行拒贷，低门槛通道行（农商行）可受理', () => {
// 用同日缓存把评分钉在 50（bankRecalcCredit 同日不重算），只验门槛分支
ev(g, '(function(){ var c = bankStateData().credit; c.score = 50; c.lastCalcDay = GAME.state.time.day;})()');
expect(ev(g, "bankApplyLoan('icbc', 'op', 50000, 'fixed', 365, {})").ok).toBe(false);
expect(ev(g, "bankApplyLoan('gzrcb', 'op', 50000, 'fixed', 365, {})").ok).toBe(true);
});

/* ================= 存款（§4.1/§4.2/§10） ================= */

test('定期按存入日利率锁定：存入后行情大变，合同 rate 与到期利息都不变', () => {
const dep = ev(g, "bankPlaceDeposit('term', 'gzrcb', 100000, 365)").deposit;
ev(g, 'bankRefreshQuotes(320, true)');
expect(ev(g, 'bankStateData().deposits[0].rate')).toBe(dep.rate);
const r = ev(g, `bankRedeemDeposit('${dep.id}', { day: ${214 + 365}})`);
expect(r.interest).toBe(Math.round(100000 * dep.rate * 365 / 365));
});

test('定期提前支取按活期利率计息（可重算）；通知存款按存入日牌价锁定 7 天', () => {
const dep = ev(g, "bankPlaceDeposit('term', 'gzcb', 100000, 365)").deposit;
const demand = ev(g, "bankQuoteOf('gzcb').depDemand");
const r = ev(g, `bankRedeemDeposit('${dep.id}', { day: ${214 + 100}})`);
expect(r.matured).toBe(false);
expect(r.interest).toBe(Math.round(100000 * demand * 100 / 365));
const n = ev(g, "bankPlaceDeposit('notice7', 'gzcb', 50000)").deposit;
expect(n.rate).toBe(ev(g, "bankQuoteOf('gzcb').depNotice"));
expect(n.maturityDay).toBe(214 + 7);
});

test('活期跟当日行情按日计息、30 天结息：结息额 = 逐日（现金 × 当日活期牌价 / 365）之和取整', () => {
ev(g, 'GAME.state.money.cash = 365000');
let expectAccrued = 0;
for (let d = 215; d <= 244; d++) {
ev(g, `GAME.state.time.day = ${d}`);
const rate = ev(g, "bankQuoteOf(bankStateData().mainBankId).depDemand"); // 当日牌价（tick 前刷新到当日）
expectAccrued += 365000 * rate / 365;
ev(g, 'bankDailyTick()');
}
const settled = ev(g, 'GAME.state.money.cash') - 365000;
expect(Math.abs(settled - Math.round(expectAccrued))).toBeLessThanOrEqual(2); // 活期利息本身进现金后次日微增计息，容差 2 元
expect(settled).toBeGreaterThan(0);
});

test('理财一期未售卖：placeDeposit 拒绝 wealth（单行理财 ≤50% 闸在一期恒成立）', () => {
const r = ev(g, "bankPlaceDeposit('wealth', 'cmb', 10000, 365)");
expect(r.ok).toBe(false);
expect(ev(g, 'bankTotalDeposits()')).toBe(0);
});

test('存款收益上限口径：任何银行任何一天的理财/定期报价 ≤ 开局上限 +40bp（§10 躺赢闸）', () => {
for (let d = 214; d <= 304; d += 15) {
const qs = ev(g, `bankRefreshQuotes(${d}, true)`);
for (const q of Object.values(qs)) {
expect(q.wealth).toBeLessThanOrEqual(0.0230 + 0.0040 + 1e-9);
expect(q.depTerm1y).toBeLessThanOrEqual(0.0125 + 0.0040 + 0.0021); // 1 年定期开局上限 1.25% + 上浮 40bp + 行风格偏移上限量级
}
}
});

/* ================= 提前还款（§4.3） ================= */

test('提前还款金额可重算：部分还款余额与债务同步减；全额还款结清', () => {
ev(g, "GAME.state.money.cash = 5000000");
const ln = disburseFixture(g, { amount: 300000, rate: 0.045});
const loan0 = ev(g, 'GAME.state.money.loan');
const r1 = ev(g, `bankRepayLoan('${ln.id}', 120000)`);
expect(r1).toMatchObject({ ok: true, paid: 120000, fee: 0, closed: false});
expect(ev(g, 'bankStateData().bankLoans[0].balance')).toBe(180000);
expect(ev(g, 'GAME.state.money.loan')).toBe(loan0 - 120000);
const r2 = ev(g, `bankRepayLoan('${ln.id}', 0)`); // 0 = 还清余款
expect(r2.closed).toBe(true);
expect(ev(g, 'bankLoanBalance()')).toBe(0);
expect(loanIdentity(g)).toBe(true);
});

test('抵押贷 1 年内提前还款收 0.5% 费用；满 1 年后不收', () => {
ev(g, "GAME.state.money.cash = 5000000");
const ln = disburseFixture(g, { kind: 'mortgage', amount: 200000, rate: 0.035, collateral: { type: 'equip', value: 500000}});
const r = ev(g, `bankRepayLoan('${ln.id}', 100000)`);
expect(r.fee).toBe(Math.round(100000 * 0.005));
const ln2 = disburseFixture(g, { id: 'a-fx4', kind: 'mortgage', amount: 200000, rate: 0.035, takenDayNote: 1});
ev(g, '(function(){ bankStateData().bankLoans.forEach(function(l){ if (l.id === "' + ln2.id + '") l.takenDay = 214 - 400;});})()');
const r2 = ev(g, `bankRepayLoan('${ln2.id}', 100000)`);
expect(r2.fee).toBe(0);
});

/* ================= 存档往返（§11 / H2） ================= */

test('bank 域 serialize/restore 后状态等价：存款/贷款/行情日/信用分逐项一致，且不重复计息', () => {
ev(g, "GAME.state.money.cash = 5000000");
ev(g, "bankPlaceDeposit('term', 'gzcb', 50000, 365)");
disburseFixture(g, { amount: 200000, rate: 0.045});
advDays(g, 10);
const snap = ev(g, 'JSON.stringify(GAME.state.bank)');
const before = ev(g, 'JSON.stringify({ dep: bankTotalDeposits(), bal: bankLoanBalance(), score: GAME.state.bank.credit.score, mday: GAME.state.bank.market.day, cash: GAME.state.money.cash})');
const g2 = createGameWithNewMods();
ev(g2, 'GAME.state.bank = JSON.parse(' + JSON.stringify(snap) + ')');
ev(g2, `GAME.state.money.cash = ${ev(g, 'GAME.state.money.cash')}`);
const after = ev(g2, 'JSON.stringify({ dep: bankTotalDeposits(), bal: bankLoanBalance(), score: GAME.state.bank.credit.score, mday: GAME.state.bank.market.day, cash: GAME.state.money.cash})');
expect(after).toBe(before);
// 恢复后同日 tick 不重跑历史计息
ev(g2, 'bankDailyTick()');
expect(ev(g2, 'GAME.state.money.cash')).toBe(ev(g, 'GAME.state.money.cash'));
});

test('旧档无 bank 域：懒种子补齐（LPR 3.00%/3.50%、基本户工行、信用 72、无存贷款）', () => {
ev(g, 'GAME.state.bank = null');
const st = ev(g, 'bankStateData()');
expect(st.lpr).toMatchObject({ y1: 0.03, y5: 0.035});
expect(st.mainBankId).toBe('icbc');
expect(st.credit.score).toBe(72);
expect(st.deposits).toEqual([]); expect(st.bankLoans).toEqual([]);
});

/* ================= SPLICE §4 冒烟（沙箱版） ================= */

test('SPLICE §4 冒烟链：bankReport / 报价 / 存入 / 申请放款 / 还款全链对账', () => {
const rep = ev(g, 'bankReport()');
expect(rep.rows.length).toBe(15);
expect(rep.lpr).toMatchObject({ y1: 0.03, y5: 0.035});
expect(rep.credit.score).toBe(72);
expect(rep.totalLoan).toBe(1800000);
const q = ev(g, "bankQuoteOf('gzrcb')");
expect(typeof q.loanOp).toBe('number');
expect(Object.values(q.dir).every(v => Number.isInteger(v))).toBe(true);
expect(ev(g, "bankPlaceDeposit('term', 'gzrcb', 50000, 365).ok")).toBe(true);
expect(ev(g, 'GAME.state.money.cash')).toBe(12665700 - 50000);
expect(ev(g, 'bankTotalDeposits()')).toBe(50000);
const a = ev(g, "bankApplyLoan('gzcb', 'op', 200000, 'fixed', 365, {})");
expect(a.ok).toBe(true); expect(a.approveDays).toBeGreaterThanOrEqual(1);
advDays(g, a.approveDays + 1);
const loans = ev(g, 'bankStateData().bankLoans');
expect(loans.length).toBe(1); expect(loans[0].status).toBe('active');
expect(loanIdentity(g)).toBe(true);
const rr = ev(g, `bankRepayLoan('${loans[0].id}', 0)`);
expect(rr.ok).toBe(true); expect(rr.closed).toBe(true);
expect(loanIdentity(g)).toBe(true);
});

test('LPR 实际字段确认（供估值侧对齐）：GAME.state.bank.lpr = { y1, y5} 小数利率，无 macro 子域', () => {
const lpr = ev(g, 'bankStateData().lpr');
expect(lpr.y1).toBe(0.03); expect(lpr.y5).toBe(0.035);
expect(ev(g, 'bankStateData().macro')).toBeUndefined();
expect(ev(g, 'BANK_PARAMS.lprY5')).toBe(0.035);
});
