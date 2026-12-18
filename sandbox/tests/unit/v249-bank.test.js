/* twin v2.49 · 银行深化二期：授信组合 / 供应链金融 / 绿色信贷与 ESG 评级。
 * 全部真账：批复增额真实进可用额度并收安排费；保理只收真实应收、债权
 * 转让后原批次不再付款、坏账按有无追索处理；付款融资进既有贷款台账；
 * ESG 参加评级后才影响报价与额度，绿色贷款优惠封顶、项目投用进评级。
 * 默认不开任何新业务时，开局报价与额度与旧版逐位一致。 */
import { test, expect } from 'vitest';
import { createGameWithNewMods } from './newmods-harness.js';
import { ev } from './harness.js';

function fresh() { return createGameWithNewMods(); }
function J(g, code) { return JSON.parse(ev(g, `JSON.stringify(${code})`)); }
function cash(g) { return ev(g, 'GAME.state.money.cash'); }
function loan(g) { return ev(g, 'GAME.state.money.loan'); }
function identity(g) {
  return ev(g, 'GAME.state.money.loan === 1800000 + GAME.sel.op385Balance() + bankLoanBalance()');
}
function seedPlatform(g, settlements) {
  ev(g, `GAME.state.platforms = { settlements: ${JSON.stringify(settlements)}, seq: 99 }`);
}
function tickTo(g, day) {
  ev(g, `GAME.state.time.day = ${day}`);
  return J(g, `bankV249Tick(${day})`);
}

test('零变化：不开启新业务，开局报价/额度/现金与旧版逐位一致，tick 不动钱', () => {
  const g = fresh();
  const q = J(g, "bankQuoteOf('icbc')");
  expect(q.loanOp).toBe(0.0359);
  expect(q.loanCredit).toBe(0.0449);
  expect(q.esgBp).toBe(0);
  const line = J(g, "bankCreditLine('icbc')");
  expect(line.line).toBe(13440000);
  expect(line.lineAdj).toBe(0);
  expect(line.esgLineTilt).toBe(1);
  expect(cash(g)).toBe(12665700);
  expect(loan(g)).toBe(1800000);
  // 评级能算出来但没参加，不影响任何数字
  const esg = J(g, 'bankEsgRating()');
  expect(esg.enrolled).toBe(false);
  expect(esg.score).toBe(83);
  tickTo(g, 244);
  expect(cash(g)).toBe(12665700);
  expect(loan(g)).toBe(1800000);
  expect(J(g, "bankQuoteOf('icbc')").esgBp).toBe(0);
  // tick 幂等：同一天重复调不重复处理
  expect(tickTo(g, 244).skipped).toBe(true);
});

test('ESG 评级：读不到的项标暂无不编数，权重按有数据的项分配', () => {
  const g = fresh();
  const esg = J(g, 'bankEsgRating()');
  const byKey = Object.fromEntries(esg.parts.map(p => [p.key, p]));
  expect(byKey.food.score).toBe(80);        // 门店健康分
  expect(byKey.compliance.score).toBe(92);  // 纳税记录
  expect(byKey.staff.score).toBeNull();
  expect(byKey.energy.score).toBeNull();
  expect(byKey.charity.score).toBeNull();
  expect(byKey.staff.note).toContain('暂无');
  expect(esg.partsWithData).toBe(2);
  expect(esg.grade).toBe('AA');
});

test('授信组合总览：各行额度/占用率/到期分布与台账一致', () => {
  const g = fresh();
  ev(g, 'GAME.state.money.cash = 20000000');
  const app = J(g, "bankApplyLoan('icbc','op',1000000,'fixed',365,{})");
  expect(app.ok).toBe(true);
  ev(g, `GAME.state.time.day += ${app.approveDays + 1}`);
  ev(g, 'bankDailyTick()');
  const pf = J(g, 'bankLinePortfolio()');
  const icbc = pf.rows.find(r => r.bankId === 'icbc');
  expect(icbc.used).toBe(1000000);
  expect(icbc.usedRatio).toBeCloseTo(1000000 / icbc.line, 3);
  expect(icbc.left).toBe(icbc.line - 1000000);
  expect(icbc.dueBuckets.d365).toBe(1000000); // 一年内到期
  expect(pf.totals.used).toBe(1000000);
  expect(pf.rows.length).toBe(15);
});

test('增额申请：按信用批复、生效收安排费、可用额度真实增加、到期失效', () => {
  const g = fresh();
  const line0 = ev(g, "bankCreditLine('icbc').line");
  const cash0 = cash(g);
  const r = J(g, "bankLineAdjustApply('icbc', 1000000, 365)");
  expect(r.ok).toBe(true);
  expect(r.application.approvedYuan).toBe(800000); // 信用 72 分批八成
  expect(r.application.fee).toBe(800);
  // 审批中额度不变、钱不动
  expect(ev(g, "bankCreditLine('icbc').line")).toBe(line0);
  expect(cash(g)).toBe(cash0);
  tickTo(g, 214 + r.approveDays);
  expect(ev(g, "bankCreditLine('icbc').line")).toBe(line0 + 800000);
  expect(cash(g)).toBe(cash0 - 800);
  // 到期失效，额度回平常
  tickTo(g, 214 + r.approveDays + 366);
  expect(ev(g, "bankCreditLine('icbc').lineAdj")).toBe(0);
});

test('减额与拒绝零副作用：减额不压占用、低信用增额被拒、重复申请被拒', () => {
  const g = fresh();
  const r = J(g, "bankLineAdjustApply('gzcb', -1000000, 365)");
  expect(r.ok).toBe(true);
  expect(r.application.approvedYuan).toBe(-1000000);
  expect(J(g, "bankLineAdjustApply('gzcb', 500000, 365)").ok).toBe(false); // 审批中重复申请
  tickTo(g, 214 + r.approveDays);
  expect(ev(g, "bankCreditLine('gzcb').lineAdj")).toBe(-1000000);
  // 低信用增额拒绝且不动钱
  ev(g, 'bankStateData().credit.score = 40; bankStateData().credit.lastCalcDay = GAME.state.time.day;');
  const cash0 = cash(g);
  expect(J(g, "bankLineAdjustApply('icbc', 1000000, 365)").ok).toBe(false);
  expect(cash(g)).toBe(cash0);
  expect(ev(g, "bankCreditLine('icbc').lineAdj")).toBe(0);
});

test('保理报价：有追索预付九成价低、无追索预付八成二价高，折价手续费真扣', () => {
  const g = fresh();
  seedPlatform(g, [{ id: 'PS1', platformId: 'meituan', orderDay: 214, dueDay: 221, amount: 100000, status: '待结', orderIds: [] }]);
  const rec = J(g, "bankFactorQuote('plat:PS1','icbc',true)");
  const non = J(g, "bankFactorQuote('plat:PS1','icbc',false)");
  expect(rec.advance).toBe(90000);
  expect(non.advance).toBe(82000);
  expect(non.rate).toBeGreaterThan(rec.rate);
  expect(non.fee).toBeGreaterThan(rec.fee);
  expect(rec.payout).toBe(rec.advance - rec.discount - rec.fee);
  expect(non.payout).toBeLessThan(rec.payout);
  const cash0 = cash(g);
  const sell = J(g, "bankFactorSell('plat:PS1','icbc',true)");
  expect(sell.ok).toBe(true);
  expect(cash(g)).toBe(cash0 + rec.payout);
  // 债权已转让：原批次不再向公司结算，有追索预付占用授信
  expect(ev(g, 'GAME.state.platforms.settlements[0].status')).toBe('已转让');
  expect(ev(g, "bankUsedLine('icbc')")).toBe(90000);
  expect(J(g, 'bankFactorableReceivables()').length).toBe(0);
  // 到期付款方付清：银行收回，公司不再进账、占用释放
  const cash1 = cash(g);
  tickTo(g, 221);
  expect(J(g, 'bankV249State().factors[0].status')).toBe('已收回');
  expect(cash(g)).toBe(cash1);
  expect(ev(g, "bankUsedLine('icbc')")).toBe(0);
  expect(identity(g)).toBe(true);
});

test('保理坏账：有追索被追回预付加罚、无追索银行自己担', () => {
  // 找一笔注定坏账的加盟欠款（结果按单号定，同一笔永远一样）
  function findDefaultRef(g) {
    const stores = [];
    for (let i = 0; i < 200; i++) stores.push({ id: 'fr' + i, name: '加盟店' + i, arrears: 100000, arrearsSinceDay: 200 });
    ev(g, `GAME.state.franchise = { stores: ${JSON.stringify(stores)} }`);
    return ev(g, `(function(){ for (var i=0;i<200;i++){ var f={ref:'fran:fr'+i,source:'franchise',dueDay:274}; if(_bankFactorWillDefault(f)) return f.ref; } return null; })()`);
  }
  const g = fresh();
  const ref = findDefaultRef(g);
  expect(ref).toBeTruthy();
  ev(g, 'GAME.state.money.cash = 1000000');
  const sell = J(g, `bankFactorSell('${ref}','icbc',true,60)`);
  expect(sell.ok).toBe(true);
  expect(sell.factor.dueDay).toBe(274);
  const cashAfterSell = cash(g);
  tickTo(g, 274);
  const f = J(g, 'bankV249State().factors[0]');
  expect(f.status).toBe('已追索');
  expect(f.repayYuan).toBe(sell.factor.advance + Math.round(sell.factor.advance * 0.015));
  expect(cash(g)).toBe(cashAfterSell - f.repayYuan);
  expect(identity(g)).toBe(true);

  const g2 = fresh();
  const ref2 = findDefaultRef(g2);
  ev(g2, 'GAME.state.money.cash = 1000000');
  const sell2 = J(g2, `bankFactorSell('${ref2}','icbc',false,60)`);
  expect(sell2.ok).toBe(true);
  const cash2 = cash(g2);
  tickTo(g2, 274);
  expect(J(g2, 'bankV249State().factors[0].status')).toBe('坏账（银行承担）');
  expect(cash(g2)).toBe(cash2); // 预付不用退
  expect(ev(g2, "bankUsedLine('icbc')")).toBe(0); // 无追索不占额度
});

test('保理追索现金不够：转成 30 天贷款进台账，债务恒等式成立', () => {
  const g = fresh();
  const stores = [];
  for (let i = 0; i < 200; i++) stores.push({ id: 'fr' + i, name: '加盟店' + i, arrears: 100000, arrearsSinceDay: 200 });
  ev(g, `GAME.state.franchise = { stores: ${JSON.stringify(stores)} }`);
  const ref = ev(g, `(function(){ for (var i=0;i<200;i++){ var f={ref:'fran:fr'+i,source:'franchise',dueDay:274}; if(_bankFactorWillDefault(f)) return f.ref; } return null; })()`);
  const sell = J(g, `bankFactorSell('${ref}','icbc',true,60)`);
  expect(sell.ok).toBe(true);
  ev(g, 'GAME.state.money.cash = 0');
  tickTo(g, 274);
  const f = J(g, 'bankV249State().factors[0]');
  expect(f.status).toBe('已追索（转贷款）');
  expect(ev(g, 'bankLoanBalance()')).toBe(f.repayYuan);
  expect(loan(g)).toBe(1800000 + f.repayYuan);
  expect(identity(g)).toBe(true);
});

test('供应商付款融资：银行先付、手续费真扣、进台账计息、到期自动还本', () => {
  const g = fresh();
  const cash0 = cash(g);
  const r = J(g, "bankSupplierPayFinance({bankId:'icbc',supplierName:'鲜肉供应商',amount:200000,deferDays:90})");
  expect(r.ok).toBe(true);
  expect(r.fee).toBe(400);
  expect(cash(g)).toBe(cash0 - 400); // 货款不经公司账户，只扣手续费
  expect(loan(g)).toBe(2000000);
  expect(ev(g, 'bankLoanBalance()')).toBe(200000);
  expect(ev(g, "bankUsedLine('icbc')")).toBe(200000);
  expect(identity(g)).toBe(true);
  // 拒绝零副作用：没填供应商、超额度
  expect(J(g, "bankSupplierPayFinance({bankId:'icbc',amount:100000,deferDays:90})").ok).toBe(false);
  expect(J(g, "bankSupplierPayFinance({bankId:'gzrcb',supplierName:'x',amount:99999999,deferDays:90})").ok).toBe(false);
  expect(loan(g)).toBe(2000000);
  // 到期自动扣本金，利息按日真扣
  ev(g, 'GAME.state.money.cash = 5000000');
  ev(g, 'GAME.state.time.day += 90');
  ev(g, 'bankDailyTick()');
  expect(ev(g, 'bankLoanBalance()')).toBe(0);
  expect(loan(g)).toBe(1800000);
  const spent = 5000000 - cash(g);
  expect(spent).toBeGreaterThan(200000);
  expect(spent).toBeLessThan(200000 + Math.round(200000 * r.rate * 90 / 365) + 100);
  expect(identity(g)).toBe(true);
});

test('参加 ESG 评级：参加行新报价便宜、额度倾斜、非参加行不变、已签合同不回改', () => {
  const g = fresh();
  ev(g, 'GAME.state.money.cash = 20000000');
  // 先签一笔贷款，记下合同利率
  const app = J(g, "bankApplyLoan('icbc','op',500000,'fixed',365,{})");
  ev(g, `GAME.state.time.day += ${app.approveDays + 1}`);
  ev(g, 'bankDailyTick()');
  const contractRate = ev(g, 'bankStateData().bankLoans[0].rate');
  const quoteBefore = J(g, "bankQuoteOf('icbc')");
  const cmbBefore = J(g, "bankQuoteOf('cmb')");
  const lineBefore = ev(g, "bankCreditLine('icbc').line");
  const enroll = J(g, 'bankEsgEnroll()');
  expect(enroll.ok).toBe(true);
  expect(enroll.rating.grade).toBe('AA');
  const quoteAfter = J(g, "bankQuoteOf('icbc')");
  expect(quoteAfter.esgBp).toBe(-12);
  expect(Math.round((quoteBefore.loanOp - quoteAfter.loanOp) * 10000)).toBe(12);
  expect(Math.round((quoteBefore.loanCredit - quoteAfter.loanCredit) * 10000)).toBe(12);
  // 招商银行不参加评级，报价不动
  expect(J(g, "bankQuoteOf('cmb')").loanOp).toBe(cmbBefore.loanOp);
  expect(J(g, "bankQuoteOf('cmb')").esgBp).toBe(0);
  // 额度倾斜 5%（AA）
  expect(ev(g, "bankCreditLine('icbc').line")).toBe(Math.round(lineBefore * 1.05));
  // 已签合同利率不回改
  expect(ev(g, 'bankStateData().bankLoans[0].rate')).toBe(contractRate);
});

test('绿色专项贷款：优惠封顶不双计、放款进台账、项目投用进评级能耗项', () => {
  const g = fresh();
  // 没参加评级不能申请
  expect(J(g, "bankApplyGreenLoan('icbc','retrofit',500000,730)").ok).toBe(false);
  J(g, 'bankEsgEnroll()');
  const q = J(g, "bankGreenQuote('icbc','retrofit',500000,730)");
  expect(q.ok).toBe(true);
  expect(q.esgBp).toBe(-12);
  expect(q.discountBp).toBe(35); // AA 专项优惠，与评级优惠合计 47 ≤ 封顶 65
  expect(Math.round((q.quotedRate - q.rate) * 10000)).toBe(35);
  expect(q.cap).toBe(Math.floor(ev(g, "bankCreditLine('icbc').left") * 1.10)); // 额度倾斜
  const r = J(g, "bankApplyGreenLoan('icbc','retrofit',500000,730)");
  expect(r.ok).toBe(true);
  ev(g, `GAME.state.time.day += ${r.approveDays + 1}`);
  ev(g, 'bankDailyTick()');
  const ln = J(g, "bankStateData().bankLoans.find(l => l.kind === 'green')");
  expect(ln.balance).toBe(500000);
  expect(ln.rate).toBe(q.rate);
  expect(identity(g)).toBe(true);
  // 项目建设中，能耗项有了数据；建成投用后分数再涨
  let esg = J(g, 'bankEsgRating()');
  expect(esg.parts.find(p => p.key === 'energy').score).toBe(65);
  tickTo(g, ev(g, 'GAME.state.time.day') + 91);
  expect(J(g, 'bankV249State().greenProjects[0].status')).toBe('已投用');
  esg = J(g, 'bankEsgRating()');
  expect(esg.parts.find(p => p.key === 'energy').score).toBe(70);
});

test('旧档懒补齐与防串档：无 v249 域、损坏记录都能自愈且不动钱', () => {
  const g = fresh();
  ev(g, 'delete GAME.state.bank.v249');
  expect(J(g, 'bankV249State().esg.enrolled')).toBe(false);
  ev(g, `GAME.state.bank.v249 = { lines: { icbc: '坏数据', nosuchbank: { adjYuan: 5 } },
    factors: [{ id: 'x' }, null], greenProjects: '坏', esg: { enrolled: 'yes' }, _lastTickDay: '坏' }`);
  const v = J(g, 'bankV249State()');
  expect(v.lines).toEqual({});
  expect(v.factors).toEqual([]);
  expect(v.greenProjects).toEqual([]);
  expect(v.esg.enrolled).toBe(false);
  expect(cash(g)).toBe(12665700);
  expect(ev(g, "bankCreditLine('icbc').line")).toBe(13440000);
  // 存档往返：状态挂在 state.bank 下，整仓序列化带得走
  J(g, 'bankEsgEnroll()');
  const saved = ev(g, 'JSON.stringify(GAME.state.bank)');
  const g2 = fresh();
  ev(g2, `GAME.state.bank = JSON.parse(${JSON.stringify(saved)})`);
  expect(J(g2, 'bankEsgRating()').enrolled).toBe(true);
  expect(J(g2, "bankQuoteOf('icbc')").esgBp).toBe(-12);
});

test('界面页签：三页都能渲染，文案只写游戏世界的事', () => {
  const g = fresh();
  seedPlatform(g, [{ id: 'PS1', platformId: 'meituan', orderDay: 214, dueDay: 221, amount: 100000, status: '待结', orderIds: [] }]);
  const lines = ev(g, 'bankFinanceLinesHtml(bankReport())');
  const supply = ev(g, 'bankFinanceSupplyHtml(bankReport())');
  const esg = ev(g, 'bankFinanceEsgHtml(bankReport())');
  expect(lines).toContain('授信组合');
  expect(lines).toContain('占用率');
  expect(supply).toContain('应收账款保理');
  expect(supply).toContain('美团外卖待结款');
  expect(supply).toContain('供应商付款融资');
  expect(esg).toContain('绿色评级');
  expect(esg).toContain('暂无');
  for (const html of [lines, supply, esg]) {
    for (const banned of ['状态机', '决策引擎', '规则引擎', '内部模型', '模型口径', '工作台皮肤', 'LLM', 'GOAP']) {
      expect(html).not.toContain(banned);
    }
  }
  // mut/sel 入口已挂
  expect(ev(g, 'typeof GAME.mut.bank.lineAdjustApply')).toBe('function');
  expect(ev(g, 'typeof GAME.mut.bank.factorSell')).toBe('function');
  expect(ev(g, 'typeof GAME.mut.bank.applyGreenLoan')).toBe('function');
  expect(ev(g, 'typeof GAME.sel.bankLinePortfolio')).toBe('function');
  expect(ev(g, 'typeof GAME.sel.bankEsgRating')).toBe('function');
});
