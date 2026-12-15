/* twin v2.59 · 海外预拨周转金与子公司融资：
 * 海外店周转金预拨（真扣现金进店里口袋、额度上限三个月租金
 * 工资、亏损先花口袋、盈利先还欠账再自动归还预拨、亲手收回、
 * 关店口袋先抵遣散退租余下自动收回、贡献对平不双计）；
 * 子公司独立授信（按净贡献核额、担保/不担保额度利息与风险
 * 明示、提款进子公司账上记它自己的借款、利息真扣欠息留账、
 * 还款先欠息后本金、到期担保替还/不担保逾期、与母公司贷款
 * 分开列合并相加）；默认零变化、旧档懒补齐、拒绝零副作用。 */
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

/* 开局第 214 天，现金 ¥500万，母公司贷款 ¥180万。 */
function newGame(cashYuan = 5000000) {
  const g = createGame();
  load(g, 'overseas.js');
  load(g, 'groupfin.js');
  ev(g, `GAME.state.money.cash = ${cashYuan};
    GAME.state.money.loan = 1800000;
    finMonthPL = function () {
      return { ym: '2026-12', revC: 123456700, netC: 23456700, partial: false };
    };`);
  return g;
}
/* 海外样本：新加坡店，月租 9.8万、工资 2.6万（周转金上限
 * 三个月 = 37.2万）；累计净额 130万，筹备 80万 + 开业 15万。
 * receivable 4万时已进现金 126万；receivable 0 时全进了现金。 */
function injectOverseas(g, receivable = 40000) {
  ev(g, `GAME.state.overseas = {
    stores: [{ id: 'ov-store-1', storeNo: 1, marketId: 'singapore', status: 'open',
      openedDay: 150, openCost: 150000, rentMonth: 98000, laborMonth: 26000,
      debtCny: 0, receivableCny: ${receivable}, lastSettledDay: 214,
      ledger: [],
      totals: { days: 64, revenueCny: 2600000, costCny: 1300000,
        netCny: 1300000, cashDeltaCny: ${1300000 - receivable} } }],
    prep: { marketId: 'singapore', status: 'ready', spent: 800000,
      openedStoreId: 'ov-store-1', history: [] },
    prepHistory: [], store: null, log: [], lastTickDay: 214, seq: 3 };`);
}
function injectRegion(g) {
  ev(g, `GAME.state.region = {
    clusters: { gba: { active: true, synergy: true, sinceDay: 160,
      closedDay: null, nextBillDay: 250, arrears: 0,
      feesPaid: 80000, savingsGot: 192000 } },
    log: [
      { id: 'region1', day: 160, amount: -300000,
        text: '粤港澳大湾区区域总部设立了，设立费 ¥300,000 已付清（含头一个月），往后每满 30 天运营费 ¥40,000。' }],
    lastDay: 214, lastTickDay: 214, seq: 1 };`);
}

test('零变化：没店没登记不落新键，只读/渲染不动现金，入口全拒绝', () => {
  const g = newGame();
  expect(J(g, 'overseasWorkingCapital()').available).toBe(false);
  ev(g, 'overseasHTML(); groupfinHTML(); groupfinOverview(); overseasOverview()');
  expect(J(g, 'overseasV259Tick(400)').changed).toBe(false);
  expect(J(g, 'groupfinV259Tick(400)').changed).toBe(false);
  for (const code of [
    `GAME.mut.overseas.advanceWorkingCapital('ov-store-1', 50000)`,
    `GAME.mut.overseas.recallWorkingCapital('ov-store-1', 50000)`,
    `GAME.mut.groupfin.applyCredit('sub-1', true)`,
    `GAME.mut.groupfin.drawCredit('sub-1', 50000)`,
    `GAME.mut.groupfin.repayCredit('sub-1', 50000)`,
  ]) expect(J(g, code).ok, code).toBe(false);
  expect(ev(g, 'GAME.state.overseas')).toBeUndefined();
  expect(ev(g, 'GAME.state.groupfin')).toBeUndefined();
  expect(cash(g)).toBe(5000000);
});

test('周转金预拨与收回：真扣现金进店里口袋、额度上限、贡献对平', () => {
  const g = newGame();
  injectOverseas(g);
  const w0 = J(g, `overseasWorkingCapital('ov-store-1')`);
  expect(w0).toMatchObject({ available: true, capCny: 372000,
    headroomCny: 372000, outstandingCny: 0, cashCny: 0 });
  const adv = J(g, `GAME.mut.overseas.advanceWorkingCapital('ov-store-1', 100000)`);
  expect(adv).toMatchObject({ ok: true, amountCny: 100000,
    workingCashCny: 100000, advanceOutstandingCny: 100000, headroomCny: 272000 });
  expect(cash(g)).toBe(4900000);
  let c = J(g, `overseasStoreContribution('ov-store-1')`);
  // 贡献 35万 = 已进出 21万 + 尚未结清 14万（待收4万+口袋10万）
  expect(c).toMatchObject({ contributionCny: 350000, settledCashCny: 210000,
    unsettledCny: 140000, unsettledCheckCny: 140000, balanced: true,
    workingCashCny: 100000, advanceOutstandingCny: 100000 });
  const rec = J(g, `GAME.mut.overseas.recallWorkingCapital('ov-store-1', 30000)`);
  expect(rec).toMatchObject({ ok: true, workingCashCny: 70000,
    advanceOutstandingCny: 70000 });
  expect(cash(g)).toBe(4930000);
  c = J(g, `overseasStoreContribution('ov-store-1')`);
  expect(c).toMatchObject({ settledCashCny: 240000, unsettledCny: 110000,
    balanced: true });
  // 超上限、收回超口袋、金额不对：整笔拒绝零副作用
  const snap = ev(g, 'JSON.stringify(GAME.state.overseas)');
  for (const code of [
    `GAME.mut.overseas.advanceWorkingCapital('ov-store-1', 302001)`,
    `GAME.mut.overseas.recallWorkingCapital('ov-store-1', 70001)`,
    `GAME.mut.overseas.advanceWorkingCapital('ov-store-1', 0)`,
    `GAME.mut.overseas.advanceWorkingCapital('ov-store-9', 10000)`,
  ]) {
    expect(J(g, code).ok, code).toBe(false);
    expect(cash(g)).toBe(4930000);
    expect(ev(g, 'JSON.stringify(GAME.state.overseas)')).toBe(snap);
  }
  expect(J(g, `GAME.mut.overseas.advanceWorkingCapital('ov-store-1', 302001)`).reason)
    .toContain('最多还能预拨 ¥302,000');
  // 现金不够整笔拒绝
  ev(g, 'GAME.state.money.cash = 1000');
  const noCash = J(g, `GAME.mut.overseas.advanceWorkingCapital('ov-store-1', 2000)`);
  expect(noCash.ok).toBe(false);
  expect(noCash.reason).toContain('现金不够');
  expect(ev(g, 'JSON.stringify(GAME.state.overseas)')).toBe(snap);
});

test('抵扣顺序：亏损先花口袋，盈利先还欠账、再自动归还预拨', () => {
  // 暂停营业只有租金亏：预拨 2000 先抵，余下公司现金付
  const g1 = newGame();
  injectOverseas(g1, 0);
  ev(g1, `GAME.state.overseas.stores[0].status = 'paused'`);
  J(g1, `GAME.mut.overseas.advanceWorkingCapital('ov-store-1', 2000)`);
  expect(cash(g1)).toBe(4998000);
  J(g1, 'overseasV259Tick(215)');
  const e1 = J(g1, 'GAME.state.overseas.stores[0].ledger.slice(-1)[0]');
  expect(e1.netCny).toBeLessThan(-2000);
  expect(e1.pocketUsedCny).toBe(2000);
  expect(e1.cashDeltaCny).toBe(e1.netCny + 2000); // 公司现金只付余下
  expect(e1.debtAddedCny).toBe(0);
  expect(J(g1, `overseasWorkingCapital('ov-store-1')`))
    .toMatchObject({ cashCny: 0, outstandingCny: 2000 });
  expect(cash(g1)).toBe(4998000 + e1.cashDeltaCny);
  const c1 = J(g1, `overseasStoreContribution('ov-store-1')`);
  expect(c1.balanced).toBe(true);

  // 营业盈利且欠着账：先还欠账 500，再自动归还预拨，余下进现金
  const g2 = newGame();
  injectOverseas(g2, 0);
  ev(g2, 'GAME.state.overseas.stores[0].debtCny = 500');
  J(g2, `GAME.mut.overseas.advanceWorkingCapital('ov-store-1', 50000)`);
  J(g2, 'overseasV259Tick(215)');
  const e2 = J(g2, 'GAME.state.overseas.stores[0].ledger.slice(-1)[0]');
  expect(e2.netCny).toBeGreaterThan(500);
  expect(e2.debtRepaidCny).toBe(500);
  expect(e2.advanceRepaidCny).toBe(e2.netCny - 500);
  expect(e2.cashDeltaCny).toBe(e2.netCny - 500);
  expect(J(g2, `overseasWorkingCapital('ov-store-1')`))
    .toMatchObject({ cashCny: 50000, outstandingCny: 50000 - (e2.netCny - 500),
      autoRepaidCny: e2.netCny - 500 });
  expect(cash(g2)).toBe(4950000 + e2.cashDeltaCny);
});

test('关店：口袋先抵遣散退租，剩下的自动收回母公司，还欠预拨明示', () => {
  const g = newGame();
  injectOverseas(g);
  J(g, `GAME.mut.overseas.advanceWorkingCapital('ov-store-1', 372000)`);
  expect(cash(g)).toBe(4628000);
  const r = J(g, `GAME.mut.overseas.closeStore('ov-store-1')`);
  // 遣散 5.2万 + 退租 9.8万 = 15万全由口袋抵，剩 22.2万收回
  expect(r).toMatchObject({ ok: true, closeCost: 150000, pocketUsed: 150000,
    paid: 0, workingCashReturnedCny: 222000, advanceOutstandingCny: 150000 });
  expect(cash(g)).toBe(4850000);
  const c = J(g, `overseasStoreContribution('ov-store-1')`);
  expect(c).toMatchObject({ contributionCny: 200000, settledCashCny: 160000,
    unsettledCny: 40000, balanced: true, workingCashCny: 0 });
  expect(J(g, `GAME.mut.overseas.advanceWorkingCapital('ov-store-1', 10000)`).ok)
    .toBe(false);
});

test('集团账并入周转金：合并现金含口袋，预拨抵消，贡献对平', () => {
  const g = newGame();
  injectOverseas(g);
  const r = J(g, `GAME.mut.groupfin.register('overseas:ov-store-1')`);
  J(g, `GAME.mut.overseas.advanceWorkingCapital('ov-store-1', 100000)`);
  expect(cash(g)).toBe(4800000);
  const ov = J(g, 'groupfinOverview()');
  const sub = ov.subs[0];
  expect(sub).toMatchObject({ standaloneYuan: 250000, settledYuan: 110000,
    unsettledYuan: 140000, overseasWorkingCashYuan: 100000,
    advanceOutstandingYuan: 100000, cashYuan: 0 });
  expect(ov.consolidated).toMatchObject({ cashYuan: 4900000,
    parentCashYuan: 4800000, subCashYuan: 100000,
    contributionBalanced: true, loanYuan: 1800000,
    subCreditDebtYuan: 0, totalLoanYuan: 1800000 });
  expect(ov.consolidated.cashReconciliation.balanced).toBe(true);
  expect(ov.consolidated.eliminations.map(e => e.amountYuan)).toContain(100000);
  expect(r.sub.id).toBe(sub.id);
});

test('子公司授信（担保）：按净贡献核额、提款进账上、利息真扣、还款', () => {
  const g = newGame();
  injectOverseas(g, 0);
  const r = J(g, `GAME.mut.groupfin.register('overseas:ov-store-1')`);
  expect(cash(g)).toBe(4900000);
  let ov = J(g, 'groupfinOverview()');
  expect(ov.subs[0].credit).toBeNull();
  expect(ov.subs[0].creditPreview).toMatchObject({ standaloneYuan: 250000,
    limitGuaranteedYuan: 200000, limitPlainYuan: 125000, canApply: true });
  const app = J(g, `GAME.mut.groupfin.applyCredit('${r.sub.id}', true)`);
  expect(app).toMatchObject({ ok: true, limitYuan: 200000, guaranteed: true,
    dueDay: 394 });
  expect(app.text).toContain('母公司要替它还');
  expect(cash(g)).toBe(4900000); // 申请本身不动现金
  const draw = J(g, `GAME.mut.groupfin.drawCredit('${r.sub.id}', 100000)`);
  expect(draw).toMatchObject({ ok: true, debtYuan: 100000, subCashYuan: 100000,
    headroomYuan: 100000 });
  expect(cash(g)).toBe(4900000); // 提款进子公司账上，不进母公司现金
  ov = J(g, 'groupfinOverview()');
  expect(ov.consolidated).toMatchObject({ cashYuan: 5000000, subCashYuan: 100000,
    loanYuan: 1800000, subCreditDebtYuan: 100000, totalLoanYuan: 1900000,
    contributionBalanced: true });
  expect(ov.consolidated.cashReconciliation.balanced).toBe(true);
  // 超额度提款、借款没结清重新申请、撤销登记：全拒绝零副作用
  const snap = ev(g, 'JSON.stringify(GAME.state.groupfin)');
  for (const code of [
    `GAME.mut.groupfin.drawCredit('${r.sub.id}', 100001)`,
    `GAME.mut.groupfin.applyCredit('${r.sub.id}', false)`,
    `GAME.mut.groupfin.revoke('${r.sub.id}')`,
    `GAME.mut.groupfin.repayCredit('${r.sub.id}', 100001)`,
  ]) {
    expect(J(g, code).ok, code).toBe(false);
    expect(cash(g)).toBe(4900000);
    expect(ev(g, 'JSON.stringify(GAME.state.groupfin)')).toBe(snap);
  }
  // 满 30 天：管理费 1.2万母公司付，利息 400 从子公司账上真扣
  const tick = J(g, 'groupfinV259Tick(244)');
  expect(tick).toMatchObject({ creditInterestPaidYuan: 400,
    creditInterestArrearsAddedYuan: 0 });
  expect(cash(g)).toBe(4888000);
  ov = J(g, 'groupfinOverview()');
  expect(ov.subs[0]).toMatchObject({ cashYuan: 99600, standaloneYuan: 237600 });
  expect(ov.subs[0].credit).toMatchObject({ debtYuan: 100000,
    interestPaidYuan: 400, interestArrearsYuan: 0 });
  expect(ov.consolidated.contributionBalanced).toBe(true);
  // 还款一键 5万全是本金
  const repay = J(g, `GAME.mut.groupfin.repayCredit('${r.sub.id}')`);
  expect(repay).toMatchObject({ ok: true, amountYuan: 50000,
    interestPaidYuan: 0, principalPaidYuan: 50000, debtYuan: 50000,
    subCashYuan: 49600 });
  expect(cash(g)).toBe(4888000);
});

test('子公司授信（不担保）：额度低利息高，到期逾期欠息先还、不能提款分红', () => {
  const g = newGame();
  injectOverseas(g, 0);
  const r = J(g, `GAME.mut.groupfin.register('overseas:ov-store-1')`);
  const app = J(g, `GAME.mut.groupfin.applyCredit('${r.sub.id}', false)`);
  expect(app).toMatchObject({ ok: true, limitYuan: 125000, guaranteed: false });
  expect(app.text).toContain('银行只找它');
  J(g, `GAME.mut.groupfin.drawCredit('${r.sub.id}', 125000)`);
  J(g, `GAME.mut.groupfin.transfer('${r.sub.id}', 'up', 125000)`); // 账上掏空
  expect(cash(g)).toBe(5025000);
  // 到期第 394 天：利息六期每期 688 全欠息，管理费六期母公司付
  J(g, 'groupfinV259Tick(394)');
  expect(cash(g)).toBe(5025000 - 72000);
  let ov = J(g, 'groupfinOverview()');
  expect(ov.subs[0].credit).toMatchObject({ debtYuan: 125000,
    interestArrearsYuan: 4128, overdue: true, guaranteeOwedYuan: 0 });
  expect(ov.consolidated).toMatchObject({ subCreditDebtYuan: 125000,
    subCreditInterestArrearsYuan: 4128, totalLoanYuan: 1925000,
    contributionBalanced: true });
  // 逾期不能提款、不能分红、考核待改进
  expect(J(g, `GAME.mut.groupfin.drawCredit('${r.sub.id}', 10000)`).ok).toBe(false);
  const assess = J(g, `GAME.mut.groupfin.assess('${r.sub.id}')`);
  expect(assess.grade).toBe('待改进');
  expect(assess.text).toContain('授信借款还没结清');
  const div = J(g, `GAME.mut.groupfin.dividend('${r.sub.id}', 10000)`);
  expect(div.ok).toBe(false);
  // 往它账上拨钱后还款：先欠息 4128、再本金 125000
  J(g, `GAME.mut.groupfin.transfer('${r.sub.id}', 'down', 200000)`);
  const repay = J(g, `GAME.mut.groupfin.repayCredit('${r.sub.id}', 129128)`);
  expect(repay).toMatchObject({ ok: true, interestPaidYuan: 4128,
    principalPaidYuan: 125000, debtYuan: 0, interestArrearsYuan: 0,
    subCashYuan: 70872 });
  ov = J(g, 'groupfinOverview()');
  expect(ov.subs[0].credit.overdue).toBe(false);
  expect(ov.consolidated).toMatchObject({ subCreditDebtYuan: 0,
    totalLoanYuan: 1800000, contributionBalanced: true });
});

test('担保到期替还：母公司真出钱，子公司上划先还替还的钱', () => {
  const g = newGame();
  injectOverseas(g, 0);
  const r = J(g, `GAME.mut.groupfin.register('overseas:ov-store-1')`);
  J(g, `GAME.mut.groupfin.applyCredit('${r.sub.id}', true)`);
  J(g, `GAME.mut.groupfin.drawCredit('${r.sub.id}', 100000)`);
  J(g, `GAME.mut.groupfin.transfer('${r.sub.id}', 'up', 100000)`);
  expect(cash(g)).toBe(5000000);
  // 到期：欠息六期 2400 + 本金 10万，母公司替还；管理费六期
  const tick = J(g, 'groupfinV259Tick(394)');
  expect(tick.guaranteePaidYuan).toBe(102400);
  expect(cash(g)).toBe(5000000 - 72000 - 102400);
  let ov = J(g, 'groupfinOverview()');
  expect(ov.subs[0].credit).toMatchObject({ debtYuan: 0,
    interestArrearsYuan: 0, guaranteePaidYuan: 102400,
    guaranteeOwedYuan: 102400, overdue: false });
  expect(ov.subs[0]).toMatchObject({ standaloneYuan: 175600,
    settledYuan: 175600, unsettledYuan: 0 });
  expect(ov.consolidated).toMatchObject({ subCreditDebtYuan: 0,
    guaranteeOwedYuan: 102400, contributionBalanced: true });
  expect(ov.consolidated.cashReconciliation.balanced).toBe(true);
  // 欠着替还的钱不能分红、不能申请新授信
  expect(J(g, `GAME.mut.groupfin.applyCredit('${r.sub.id}', true)`).ok).toBe(false);
  // 下拨再上划：上划先还母公司替还的 102400
  J(g, `GAME.mut.groupfin.transfer('${r.sub.id}', 'down', 102400)`);
  const up = J(g, `GAME.mut.groupfin.transfer('${r.sub.id}', 'up', 102400)`);
  expect(up).toMatchObject({ ok: true, guaranteeRecoveredYuan: 102400 });
  ov = J(g, 'groupfinOverview()');
  expect(ov.subs[0].credit.guaranteeOwedYuan).toBe(0);
  expect(ov.consolidated.contributionBalanced).toBe(true);
});

test('授信拒绝：净贡献没回正不给额度，还差多少明示', () => {
  const g = newGame();
  injectRegion(g);
  const r = J(g, `GAME.mut.groupfin.register('region:gba')`);
  const app = J(g, `GAME.mut.groupfin.applyCredit('${r.sub.id}', true)`);
  expect(app.ok).toBe(false);
  expect(app.reason).toContain('还差 ¥288,000');
  expect(J(g, 'groupfinOverview()').subs[0].credit).toBeNull();
  expect(cash(g)).toBe(4900000);
});

test('旧档懒补齐：没有周转金与授信字段，Restore 后照常办', () => {
  const g = newGame();
  injectOverseas(g, 0);
  ev(g, `GAME.state.groupfin = { subs: [
      { id: 'sub-1', sourceId: 'overseas:ov-store-1', kind: 'overseas',
        name: '行无疆·新加坡子公司', active: true, registeredDay: 214,
        nextBillDay: 244, setupFeesPaidYuan: 100000, mgmtFeesPaidYuan: 0,
        arrearsYuan: 0, registerCount: 1 }],
    log: [], lastDay: 214, lastTickDay: 214, seq: 1 };`);
  expect(ev(g, 'overseasRestore()')).toBe(true);
  expect(ev(g, 'groupfinRestore()')).toBe(true);
  const ov = J(g, 'groupfinOverview()');
  expect(ov.subs[0].credit).toBeNull();
  expect(ov.subs[0]).toMatchObject({ standaloneYuan: 250000, cashYuan: 0,
    overseasWorkingCashYuan: 0 });
  const adv = J(g, `GAME.mut.overseas.advanceWorkingCapital('ov-store-1')`);
  expect(adv).toMatchObject({ ok: true, amountCny: 50000 });
  const app = J(g, `GAME.mut.groupfin.applyCredit('sub-1', false)`);
  expect(app).toMatchObject({ ok: true, limitYuan: 125000 });
  const draw = J(g, `GAME.mut.groupfin.drawCredit('sub-1')`);
  expect(draw).toMatchObject({ ok: true, amountYuan: 50000, subCashYuan: 50000 });
});

test('界面：周转金与授信按钮齐全、风险明示，无禁词', () => {
  const g = newGame();
  injectOverseas(g, 0);
  const r = J(g, `GAME.mut.groupfin.register('overseas:ov-store-1')`);
  J(g, `GAME.mut.overseas.advanceWorkingCapital('ov-store-1', 100000)`);
  const banned = ['架构', '引擎', '模型口径', '内部模型', '指挥中心', '工作台皮肤',
    '三层架构', 'GOAP', 'Utility', 'LLM', '状态机', '决策引擎', '规则引擎',
    '算法', '权重', '系数', '模拟', '口径', '指标', '看板', '驾驶舱', '中台',
    '数字化', '数据治理', '归因', '对标', '系统', 'Agent', 'AI', 'ESG'];
  const ovHtml = ev(g, 'overseasHTML()');
  const gfHtml = ev(g, 'groupfinHTML()');
  for (const w of banned) {
    expect(ovHtml, '海外禁词：' + w).not.toContain(w);
    expect(gfHtml, '集团禁词：' + w).not.toContain(w);
  }
  expect(ovHtml).toContain('周转金');
  expect(ovHtml).toContain(`GAME.mut.overseas.advanceWorkingCapital('ov-store-1',50000)`);
  expect(ovHtml).toContain(`GAME.mut.overseas.recallWorkingCapital('ov-store-1',50000)`);
  expect(ovHtml).toContain('盈利先还欠账');
  expect(gfHtml).toContain('子公司独立授信');
  expect(gfHtml).toContain(`GAME.mut.groupfin.applyCredit('${r.sub.id}',true)`);
  expect(gfHtml).toContain(`GAME.mut.groupfin.applyCredit('${r.sub.id}',false)`);
  expect(gfHtml).toContain('到期它还不上母公司要替它还');
  expect(gfHtml).toContain('子公司自己的授信借款');
  expect(gfHtml).toContain('合并借款');
  J(g, `GAME.mut.groupfin.applyCredit('${r.sub.id}', true)`);
  J(g, `GAME.mut.groupfin.drawCredit('${r.sub.id}', 100000)`);
  const gfHtml2 = ev(g, 'groupfinHTML()');
  for (const w of banned) expect(gfHtml2, '集团禁词：' + w).not.toContain(w);
  expect(gfHtml2).toContain(`GAME.mut.groupfin.drawCredit('${r.sub.id}',50000)`);
  expect(gfHtml2).toContain(`GAME.mut.groupfin.repayCredit('${r.sub.id}',50000)`);
  expect(gfHtml2).toContain('母公司担保在先');
  expect(ev(g, 'typeof GAME.mut.overseas.advanceWorkingCapital')).toBe('function');
  expect(ev(g, 'typeof GAME.mut.overseas.recallWorkingCapital')).toBe('function');
  expect(ev(g, 'typeof GAME.mut.groupfin.applyCredit')).toBe('function');
  expect(ev(g, 'typeof GAME.mut.groupfin.drawCredit')).toBe('function');
  expect(ev(g, 'typeof GAME.mut.groupfin.repayCredit')).toBe('function');
  expect(ev(g, 'typeof overseasV259Tick')).toBe('function');
  expect(ev(g, 'typeof groupfinV259Tick')).toBe('function');
});
