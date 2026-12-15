/* twin v2.59 · 税务申报深化：
 * 代缴个税按月申报缴清（只读 capops 代缴账、逾期滞纳金、
 * 已缴台账防双扣、capops 账不被改动）、增值税/企税估算
 * 预缴与汇算（真实月账估算明示、已申报单抵减不双扣、
 * 多退少补真动现金）、税务筹划顾问（真扣费、建议落地
 * 真省记账、风险提示）；默认开局零变化、旧档懒补齐。 */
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

/* 开局第 214 天（2026-12-03），现金 ¥500万。 */
function newGame(cashYuan = 5000000) {
  const g = createGame();
  load(g, 'taxfile.js');
  ev(g, `GAME.state.money.cash = ${cashYuan};`);
  return g;
}
/* 代缴账样本：2026年10月代扣 ¥10万（期限 11月15日，已逾期）、
 * 11月代扣 ¥20万（期限 12月15日，未逾期）；资本账代缴合计
 * ¥35万（含创始人等代扣 ¥5万）。 */
function injectWithholding(g) {
  ev(g, `GAME.state.capops = { newHolderDiv: {
      payableYuan: 0, paidYuan: 800000, owedNotedYuan: 0,
      grossAccruedYuan: 2300000, taxWithheldYuan: 300000,
      taxPayableYuan: 300000,
      entries: [
        { day: 170, kind: '计提', amountYuan: 400000, grossYuan: 500000,
          taxYuan: 100000, netYuan: 400000, balanceAfterYuan: 400000, holders: [], note: '' },
        { day: 201, kind: '计提', amountYuan: 800000, grossYuan: 1000000,
          taxYuan: 200000, netYuan: 800000, balanceAfterYuan: 800000, holders: [], note: '' },
        { day: 205, kind: '支付', amountYuan: 800000, grossYuan: 800000,
          taxYuan: 0, netYuan: 800000, balanceAfterYuan: 0, holders: [], note: '' }] },
    log: [], lastDay: 214, lastTickDay: 214, seq: 3 };
    GAME.state.capital = { taxPayableC: 35000000 };`);
}
/* 月账样本：2026 年营收 ¥1,060万、食材 ¥545万、净利润 ¥100万
 * （已扣税费 ¥10万，税前 ¥110万）；2025 年营收 ¥530万、食材
 * ¥272.5万、净利润 ¥40万（税前 ¥45万）。 */
function injectMonths(g) {
  ev(g, `finLedgerMonths = function (year) {
    if (year === 2026) return [{ ym: '2026-12', revC: 1060000000,
      netC: 100000000, foodC: 545000000, taxC: 10000000, days: 30 }];
    if (year === 2025) return [{ ym: '2025-12', revC: 530000000,
      netC: 40000000, foodC: 272500000, taxC: 5000000, days: 30 }];
    return [];
  };
  SIM = { tax: {
    history: [
      { day: 210, period: '2026年11月', freq: '月报', title: '增值税及附加',
        taxDue: 100000, lateFee: 0, totalPaid: 100000 },
      { day: 100, period: '2025年11月', freq: '月报', title: '增值税及附加',
        taxDue: 300000, lateFee: 0, totalPaid: 300000 }],
    pendingReturns: [
      { id: 'CIT-2026年Q3', kind: 'cit', freq: '季报', title: '企业所得税预缴',
        period: '2026年Q3', dueDay: 230, taxDue: 50000, status: '待申报' }] } };`);
}

test('零变化：没办过不落新键，只读/渲染/tick 不动现金；读不到标暂无不编数', () => {
  const g = newGame();
  const ov = J(g, 'taxfileOverview()');
  expect(ov.started).toBe(false);
  expect(ov.withholding.available).toBe(false);
  expect(ov.withholding.outstandingYuan).toBeNull();
  expect(ov.withholding.note).toContain('暂无');
  expect(ov.estimate.available).toBe(false);
  expect(ov.estimate.totalYuan).toBeNull();
  expect(ov.estimate.note).toContain('暂无');
  expect(ov.advisor.hired).toBe(false);
  expect(ov.suggestions.every(s => s.savingYuan === null)).toBe(true);
  ev(g, 'taxfileHTML()');
  expect(J(g, 'taxfileV259Tick(400)').changed).toBe(false);
  expect(ev(g, 'GAME.state.taxfile')).toBeUndefined();
  expect(cash(g)).toBe(5000000);
  // 读不到账时办事全部拒绝、零副作用、不落键
  for (const code of ['GAME.mut.taxfile.fileWithholding()',
      'GAME.mut.taxfile.prepayQuarter()',
      'GAME.mut.taxfile.annualSettle(2025)',
      `GAME.mut.taxfile.applySuggestion('invoice')`]) {
    expect(J(g, code).ok, code).toBe(false);
    expect(cash(g)).toBe(5000000);
    expect(ev(g, 'GAME.state.taxfile')).toBeUndefined();
  }
});

test('代缴个税：按月申报、逾期滞纳金真扣、缴清归零不双扣、capops 账不被改', () => {
  const g = newGame();
  injectWithholding(g);
  const capopsBefore = ev(g, 'JSON.stringify(GAME.state.capops)');
  let ov = J(g, 'taxfileOverview()');
  expect(ov.withholding).toMatchObject({ available: true, withheldYuan: 300000,
    paidYuan: 0, outstandingYuan: 300000, capitalTaxPayableYuan: 350000 });
  expect(ov.withholding.buckets.map(b => [b.ym, b.outstandingYuan, b.overdueDays, b.lateFeeYuan]))
    .toEqual([['2026-10', 100000, 18, 900], ['2026-11', 200000, 0, 0]]);
  expect(ev(g, 'GAME.state.taxfile')).toBeUndefined(); // 只读不落键
  // 跳过先到期的月份先缴后面的：拒绝、零副作用
  const skip = J(g, `GAME.mut.taxfile.fileWithholding('2026-11')`);
  expect(skip.ok).toBe(false);
  expect(skip.reason).toContain('先把2026年10月');
  expect(cash(g)).toBe(5000000);
  // 缴 10 月：本金 10万 + 滞纳金 900 真扣
  const f1 = J(g, `GAME.mut.taxfile.fileWithholding('2026-10')`);
  expect(f1).toMatchObject({ ok: true, principalYuan: 100000, lateFeeYuan: 900,
    amountYuan: 100900, outstandingYuan: 200000 });
  expect(cash(g)).toBe(4899100);
  expect(ev(g, 'taxfileWithholdingPaidYuan()')).toBe(100000);
  // 同月再缴：拒绝不双扣
  const again = J(g, `GAME.mut.taxfile.fileWithholding('2026-10')`);
  expect(again.ok).toBe(false);
  expect(again.reason).toContain('已经缴清');
  expect(cash(g)).toBe(4899100);
  // 缴 11 月：期限内无滞纳金，待缴归零
  const f2 = J(g, 'GAME.mut.taxfile.fileWithholding()');
  expect(f2).toMatchObject({ ok: true, principalYuan: 200000, lateFeeYuan: 0,
    outstandingYuan: 0 });
  expect(cash(g)).toBe(4699100);
  ov = J(g, 'taxfileOverview()');
  expect(ov.withholding).toMatchObject({ paidYuan: 300000, outstandingYuan: 0 });
  expect(ov.withholding.note).toContain('待缴归零');
  expect(ov.filings.length).toBe(2);
  expect(ev(g, 'taxfileWithholdingPaidYuan()')).toBe(300000);
  expect(ev(g, 'JSON.stringify(GAME.state.capops)')).toBe(capopsBefore);
  expect(J(g, 'GAME.mut.taxfile.fileWithholding()').ok).toBe(false);
  expect(cash(g)).toBe(4699100);
});

test('代缴个税：月份读不到的那截单列此前累计、现金不够整笔拒绝', () => {
  const g = newGame(50000);
  ev(g, `GAME.state.capops = { newHolderDiv: { payableYuan: 0, paidYuan: 0,
    grossAccruedYuan: 400000, taxWithheldYuan: 80000, taxPayableYuan: 80000,
    entries: [] }, log: [] };`);
  const ov = J(g, 'taxfileOverview()');
  expect(ov.withholding.buckets).toEqual([expect.objectContaining({
    ym: null, label: '此前累计（代扣月份暂无）', outstandingYuan: 80000,
    dueDay: null, lateFeeYuan: 0 })]);
  const r = J(g, 'GAME.mut.taxfile.fileWithholding()');
  expect(r.ok).toBe(false);
  expect(r.reason).toContain('现金不够');
  expect(cash(g)).toBe(50000);
  expect(ev(g, 'GAME.state.taxfile')).toBeUndefined();
  ev(g, 'GAME.state.money.cash = 100000;');
  expect(J(g, 'GAME.mut.taxfile.fileWithholding()'))
    .toMatchObject({ ok: true, principalYuan: 80000, lateFeeYuan: 0, outstandingYuan: 0 });
  expect(cash(g)).toBe(20000);
});

test('增值税/企税：估算明示、季度预缴抵减已申报真扣、一季一次', () => {
  const g = newGame();
  injectMonths(g);
  const ov = J(g, 'taxfileOverview()');
  // 增值税 60万销项-36万进项=24万，附加 2.88万，企税 110万×25%=27.5万
  expect(ov.estimate).toMatchObject({ available: true, revYuan: 10600000,
    preTaxProfitYuan: 1100000, vatYuan: 240000, surtaxYuan: 28800,
    citYuan: 275000, totalYuan: 543800, complete: false });
  expect(ov.estimate.note).toContain('这是估算');
  expect(ov.estimate.note).toContain('还不全');
  expect(ov).toMatchObject({ simPaidYuan: 100000, simPendingYuan: 50000,
    prepaidYuan: 0, balanceYuan: 393800 });
  expect(ev(g, 'GAME.state.taxfile')).toBeUndefined();
  const pre = J(g, 'GAME.mut.taxfile.prepayQuarter()');
  expect(pre).toMatchObject({ ok: true, amountYuan: 393800 });
  expect(cash(g)).toBe(4606200);
  const again = J(g, 'GAME.mut.taxfile.prepayQuarter()');
  expect(again.ok).toBe(false);
  expect(again.reason).toContain('已经预缴过');
  expect(cash(g)).toBe(4606200);
  expect(J(g, 'taxfileOverview()')).toMatchObject({ prepaidYuan: 393800, balanceYuan: 0 });
});

test('年度汇算：多退真进现金、少补真扣、一年一次、未到年底拒绝', () => {
  const g = newGame();
  injectMonths(g);
  // 2025 估算 24.69万，已申报缴 30万，多退 5.31万
  const st = J(g, 'GAME.mut.taxfile.annualSettle(2025)');
  expect(st).toMatchObject({ ok: true, balanceYuan: -53100, refundYuan: 53100, payYuan: 0 });
  expect(cash(g)).toBe(5053100);
  const again = J(g, 'GAME.mut.taxfile.annualSettle(2025)');
  expect(again.ok).toBe(false);
  expect(again.reason).toContain('已经汇算过');
  expect(cash(g)).toBe(5053100);
  // 不填年份默认上一年；未来年份拒绝
  expect(J(g, 'GAME.mut.taxfile.annualSettle()').ok).toBe(false);
  expect(J(g, 'GAME.mut.taxfile.annualSettle(2027)').ok).toBe(false);
  // 2026 年 12 月可汇算：估算 54.38万扣已申报 15万，补缴 39.38万
  const st2 = J(g, 'GAME.mut.taxfile.annualSettle(2026)');
  expect(st2).toMatchObject({ ok: true, balanceYuan: 393800, payYuan: 393800 });
  expect(cash(g)).toBe(4659300);
  expect(J(g, 'taxfileOverview()').settlements.length).toBe(2);
});

test('顾问：真扣费、建议按真实账算省多少、落地记账抵减预缴、风险提示', () => {
  const g = newGame();
  injectMonths(g);
  expect(J(g, `GAME.mut.taxfile.applySuggestion('invoice')`).ok).toBe(false);
  const hire = J(g, 'GAME.mut.taxfile.hireAdvisor()');
  expect(hire).toMatchObject({ ok: true, feeYuan: 60000 });
  expect(hire.advisor).toMatchObject({ active: true, untilDay: 574, feesPaidYuan: 60000 });
  expect(cash(g)).toBe(4940000);
  const ov = J(g, 'taxfileOverview()');
  const byId = Object.fromEntries(ov.suggestions.map(s => [s.id, s]));
  expect(byId.invoice.savingYuan).toBe(75600);
  expect(byId.smallmicro.savingYuan).toBe(220000);
  expect(byId.surtaxhalf.savingYuan).toBe(14400);
  expect(byId.smallmicro.risk).toContain('从业人数');
  // 落地发票建议：省 7.56万记账，预缴相应少缴
  const ap = J(g, `GAME.mut.taxfile.applySuggestion('invoice')`);
  expect(ap).toMatchObject({ ok: true, savingYuan: 75600, savingsYuan: 75600 });
  expect(J(g, `GAME.mut.taxfile.applySuggestion('invoice')`).ok).toBe(false);
  const pre = J(g, 'GAME.mut.taxfile.prepayQuarter()');
  expect(pre.amountYuan).toBe(318200); // 393800 - 75600
  expect(cash(g)).toBe(4940000 - 318200);
  // 再落地小微：已省 29.56万超估算两成，风险提示出现
  J(g, `GAME.mut.taxfile.applySuggestion('smallmicro')`);
  const ov2 = J(g, 'taxfileOverview()');
  expect(ov2.savingsYuan).toBe(295600);
  expect(ov2.savingsRiskNote).toContain('核查');
  expect(ov2.netBenefitYuan).toBe(295600 - 60000);
  // 续聘真扣费、聘期顺延
  const renew = J(g, 'GAME.mut.taxfile.hireAdvisor()');
  expect(renew.advisor).toMatchObject({ untilDay: 934, feesPaidYuan: 120000, renewals: 1 });
});

test('拒绝零副作用与 tick：现金不够不聘不预缴；逾期提醒幂等、顾问到期提醒', () => {
  const g = newGame(50000);
  injectMonths(g); injectWithholding(g);
  const cases = ['GAME.mut.taxfile.hireAdvisor()', 'GAME.mut.taxfile.prepayQuarter()',
    'GAME.mut.taxfile.annualSettle(2026)'];
  for (const code of cases) {
    expect(J(g, code).ok, code).toBe(false);
    expect(cash(g)).toBe(50000);
    expect(ev(g, 'GAME.state.taxfile')).toBeUndefined();
  }
  // 缴清一笔落键后 tick 提醒逾期（11月那笔到期后），重复 tick 不重报
  ev(g, 'GAME.state.money.cash = 5000000;');
  J(g, `GAME.mut.taxfile.fileWithholding('2026-10')`);
  const t1 = J(g, 'taxfileV259Tick(230)');
  expect(t1.changed).toBe(true);
  const logLen = J(g, 'taxfileOverview()').log.length;
  expect(J(g, 'taxfileV259Tick(230)').changed).toBe(false);
  expect(J(g, 'taxfileV259Tick(231)').changed).toBe(false);
  expect(J(g, 'taxfileOverview()').log.length).toBe(logLen);
  expect(J(g, 'taxfileOverview()').log.some(e => e.text.includes('已过申报期限'))).toBe(true);
  // 顾问到期提醒一次
  J(g, 'GAME.mut.taxfile.hireAdvisor()');
  expect(J(g, 'taxfileV259Tick(600)').changed).toBe(true);
  expect(J(g, 'taxfileV259Tick(601)').changed).toBe(false);
  expect(J(g, 'taxfileOverview()').log.some(e => e.text.includes('聘期已到'))).toBe(true);
  ev(g, 'GAME.state.time.day = 600;');
  expect(J(g, `GAME.mut.taxfile.applySuggestion('invoice')`).reason).toContain('续聘');
});

test('旧档懒补齐：残缺 taxfile 自愈，已缴台账与已省记录不丢', () => {
  const g = newGame();
  injectWithholding(g); injectMonths(g);
  ev(g, `GAME.state.taxfile = {
    filings: [{ kind: '代缴个税', ym: '2026-10', day: 214,
      principalYuan: 100000, lateFeeYuan: 900, amountYuan: 100900, note: '旧记录' },
      { kind: '乱写的', principalYuan: 999 }],
    suggestionsApplied: [{ id: 'invoice', year: 2026, day: 214, savingYuan: 75600 }],
    advisor: { untilDay: 574 } };`);
  expect(ev(g, 'taxfileRestore()')).toBe(true);
  const ov = J(g, 'taxfileOverview()');
  expect(ov.withholding).toMatchObject({ paidYuan: 100000, outstandingYuan: 200000 });
  expect(ov.savingsYuan).toBe(75600);
  expect(ov.advisor).toMatchObject({ active: true, feesPaidYuan: 0 });
  expect(ov.filings.length).toBe(1);
  const f = J(g, 'GAME.mut.taxfile.fileWithholding()');
  expect(f).toMatchObject({ ok: true, principalYuan: 200000, outstandingYuan: 0 });
});

test('界面：三件事按钮齐全，无禁词', () => {
  const g = newGame();
  injectWithholding(g); injectMonths(g);
  J(g, 'GAME.mut.taxfile.hireAdvisor()');
  const html = ev(g, 'taxfileHTML()');
  const banned = ['架构', '引擎', '模型口径', '内部模型', '指挥中心', '工作台皮肤',
    '三层架构', 'GOAP', 'Utility', 'LLM', '状态机', '决策引擎', '规则引擎',
    '算法', '权重', '系数', '模拟', '口径', '指标', '看板', '驾驶舱', '中台',
    '数字化', '数据治理', '归因', '对标', '系统', 'Agent', 'AI', 'ESG'];
  for (const w of banned) expect(html, '禁词：' + w).not.toContain(w);
  expect(html).toContain('税务申报');
  expect(html).toContain('新股东分红代缴个税');
  expect(html).toContain(`GAME.mut.taxfile.fileWithholding('2026-10')`);
  expect(html).toContain('GAME.mut.taxfile.prepayQuarter()');
  expect(html).toContain('GAME.mut.taxfile.annualSettle(2025)');
  expect(html).toContain('GAME.mut.taxfile.hireAdvisor()');
  expect(html).toContain(`GAME.mut.taxfile.applySuggestion('invoice')`);
  expect(html).toContain('这是估算');
  expect(html).toContain('不会重复缴');
  expect(ev(g, 'typeof GAME.mut.taxfile.fileWithholding')).toBe('function');
  expect(ev(g, 'typeof GAME.mut.taxfile.prepayQuarter')).toBe('function');
  expect(ev(g, 'typeof GAME.mut.taxfile.annualSettle')).toBe('function');
  expect(ev(g, 'typeof GAME.mut.taxfile.hireAdvisor')).toBe('function');
  expect(ev(g, 'typeof GAME.mut.taxfile.applySuggestion')).toBe('function');
  expect(ev(g, 'typeof taxfileV259Tick')).toBe('function');
  expect(ev(g, 'typeof taxfileWithholdingPaidYuan')).toBe('function');
});
