/* twin v3.67 · 申报对账台账（tax367.js）：纳税主体总部/
 * 分公司/子公司分开摆、门店独立核算不等于单独报税；本
 * 期申报五步对账（销售开票→采购进项→应缴计提→申报提
 * 交→缴款凭证）读 tax363/财务现账，政策版本可追溯明说
 * 以现行政策账为准、不写死政策；发票销项进项红冲对平
 * 检查，个税代扣与社保企业承担分开摆，风险提示不等于
 * 违法；补齐申报材料/缴纳已计提税款透传 tax363 现有出
 * 口（现金只扣一次、本卡只记追踪台账），发票对平自查
 * 只记台账不扣钱，拒绝零副作用，只看不落键。 */
import { test, expect } from 'vitest';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ev } from './harness.js';
import { createGameWithNewMods } from './newmods-harness.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const load = (g, f) => runInContext(fs.readFileSync(path.join(SB, f), 'utf8'), g, { filename: f });
function J(g, code) { return JSON.parse(ev(g, `JSON.stringify(${code})`)); }

/* 游戏日 214（2026年12月3日）。待申报两张：2026年Q3 企
 * 业所得税预缴 ¥50,000、期限第 190 天已过；2026年11月
 * 增值税及附加 ¥180,000、期限第 226 天，单上写明销项
 * ¥300,000、进项 ¥120,000（差额与应缴对平）。已缴合计
 * ¥100,000，代扣待缴 ¥350,000，登记着一家子公司。 */
function fresh(withTax363 = true) {
  const g = createGameWithNewMods();
  load(g, 'ledger.js'); /* 总账在场时缴款落 journal，与正式拼版一致 */
  load(g, 'sim.js'); /* 待申报单、缴款与薪酬读财务现账 */
  if (withTax363) load(g, 'tax363.js');
  load(g, 'tax367.js');
  ev(g, `
  GAME.state.stores.list = [
    { id: 1, name: '行无疆·广州1店', city: '广州', kind: '快餐',
      area: 150, seats: 60, staff: 8, status: '营业中' },
    { id: 2, name: '行无疆·深圳1店', city: '深圳', kind: '烘焙',
      area: 80, seats: 24, staff: 12, status: '营业中' }
  ];
  GAME.state.employees = { list: [
    { id: 1, name: '财务甲', salary: 12000 },
    { id: 2, name: '运营乙', salary: 9000 },
    { id: 3, name: '店长丙', salary: 15000 }
  ] };
  GAME.state.money.cash = 500000;
  GAME.state.money.journal = [
    { day: 213, acct: 'tax', amountC: -10000000,
      bizRef: { type: 'tax', id: 'VAT-2026-10' }, memo: '2026年10月 增值税及附加' }
  ];
  GAME.state.credit = { taxGrade: { grade: 'B', sinceDay: 100,
    lastEvalDay: 100, nextEvalDay: 333, hist: [] } };
  GAME.state.capital = { taxPayableC: 35000000 };
  GAME.state.groupfin = { subs: [
    { id: 'sub-east', kind: 'region', sourceId: 'east',
      name: '行无疆·华东子公司', active: true, registeredDay: 100 }
  ], log: [], seq: 1 };
  SIM.day = GAME.state.time.day;
  SIM.tax.taxpayerType = 'general';
  SIM.tax.carryoverCredit = 20000;
  SIM.tax.paidTotal = 100000;
  SIM.tax.history = [
    { day: 213, period: '2026年10月', freq: '月报',
      title: '增值税及附加', taxDue: 100000, lateFee: 0,
      totalPaid: 100000 }];
  SIM.tax.accruedMonth = { rev: 900000, food: 300000, rent: 80000,
    labor: 150000, util: 50000, days: 3 };
  SIM.tax.accruedQuarter = { rev: 2700000, food: 900000, rent: 240000,
    labor: 450000, util: 150000, days: 64 };
  SIM.tax.pendingReturns = [
    { id: 'VAT-2026-11', kind: 'vat', freq: '月报',
      title: '增值税及附加', period: '2026年11月', dueDay: 226,
      taxDue: 180000, vatDue: 180000, surtaxTotal: 0,
      detail: '销项 300,000 − 进项 120,000 + 附加 0',
      status: '待申报', base: {} },
    { id: 'CIT-2026年Q3', kind: 'cit', freq: '季报',
      title: '企业所得税预缴', period: '2026年Q3', dueDay: 190,
      taxDue: 50000, vatDue: 0, surtaxTotal: 0,
      detail: '应纳税所得额照原单', status: '逾期', base: {} }
  ];`);
  return g;
}
const snap = g => J(g, `({ cash: GAME.state.money.cash,
  journal: GAME.state.money.journal, stores: GAME.state.stores.list,
  cross: GAME.state.cross || null, credit: GAME.state.credit || null,
  capital: GAME.state.capital || null,
  groupfin: GAME.state.groupfin || null,
  tax: SIM.tax ? { pending: SIM.tax.pendingReturns,
    history: SIM.tax.history, paidTotal: SIM.tax.paidTotal } : null })`);

test('主体分开摆、五步对账、发票对平、个税社保分开，风险不等于违法', () => {
  const g = fresh();
  const v = J(g, `tax367View()`);
  expect(v.known).toBe(true);
  expect(v.source).toBe('tax363');
  expect(v.dateTxt).toMatch(/^\d{4}年\d{1,2}月\d{1,2}日$/);
  const kinds = v.subjects.map(s => s.kind);
  expect(kinds).toEqual(['hq', 'branch', 'sub', 'stores']);
  expect(v.subjects[0].detailTxt).toContain('汇到总部');
  expect(v.subjects[1].known).toBe(false); /* 分公司登记账暂缺不编 */
  expect(v.subjects[1].detailTxt).toContain('暂缺');
  expect(v.subjects[2].name).toBe('行无疆·华东子公司');
  expect(v.subjects[2].detailTxt).toContain('自己的税自己申报缴纳');
  expect(v.subjects[3].detailTxt).toContain('门店独立核算不等于每家店单独去报税');
  expect(v.steps.map(s => s.name)).toEqual(
    ['销售开票', '采购进项', '应缴计提', '申报提交', '缴款凭证']);
  expect(v.steps[0].amountYuan).toBe(300000);
  expect(v.steps[1].amountYuan).toBe(120000);
  expect(v.steps[2].amountYuan).toBe(230000);
  expect(v.steps[2].text).toContain('已过期限');
  expect(v.steps[3].text).toContain('还没交 2 张');
  expect(v.steps[4].amountYuan).toBe(100000);
  expect(v.steps[4].text).toContain('不相加');
  expect(v.policy.known).toBe(false);
  expect(v.policy.text).toContain('以现行政策账为准');
  expect(v.policy.text).toContain('不写死政策');
  expect(v.invoiceCheck.known).toBe(true);
  expect(v.invoiceCheck.balanced).toBe(true);
  expect(v.invoiceCheck.diffYuan).toBe(0);
  expect(v.invoiceCheck.redKnown).toBe(false); /* 红冲没写明不编 */
  expect(v.missing.join('')).toContain('红冲账暂缺');
  expect(v.payroll.withholdingYuan).toBe(350000);
  expect(v.payroll.known).toBe(true);
  expect(v.payroll.empDeductYuan).toBeGreaterThan(0);
  expect(v.payroll.corpExtraYuan).toBeGreaterThan(0);
  expect(v.payroll.empDeductYuan).not.toBe(v.payroll.corpExtraYuan);
  expect(v.payroll.text).toContain('个人代扣');
  expect(v.payroll.text).toContain('企业承担');
  expect(v.payroll.text).toContain('不拿工资倒推');
  expect(v.level).toBe(3);
  expect(v.riskTxt).toContain('风险提示不等于违法');
  expect(v.actions.materials.can).toBe(true);
  expect(v.actions.materials.returnId).toBe('CIT-2026年Q3');
  expect(v.actions.pay.can).toBe(false); /* 材料还没交 */
  expect(v.actions.check.can).toBe(true);
  const html = ev(g, `tax367CardHTML()`);
  expect(html).toContain('补齐申报材料');
  expect(html).toContain('发票对平自查');
  expect(html).toContain('min-height:44px');
  expect(html).toContain('rgba(16,37,30'); /* 深玻璃 */
  expect(html).toContain('#fbf6ea'); /* 暖象牙 */
  expect(html).toContain('#14532d'); /* 墨绿 */
  expect(html).toContain('#b08d3e'); /* 黄铜金 */
  expect(html).not.toMatch(/引擎|模型|状态机|工作台|口径|LLM|税率|%/);
});

test('政策版本现账记了就照摆，可追溯', () => {
  const g = fresh();
  ev(g, `SIM.tax.policyVersion = '2026年现行政策账';`);
  const v = J(g, `tax367View()`);
  expect(v.policy.known).toBe(true);
  expect(v.policy.versionTxt).toBe('2026年现行政策账');
  expect(v.policy.text).toContain('版本可追溯');
});

test('只看不落键、开局零变化：看卡不动账也不替子公司落键', () => {
  const g = fresh();
  const before = snap(g);
  ev(g, `tax367CardHTML(); tax367View(); tax367CardHTML();`);
  expect(snap(g)).toEqual(before);
  expect(ev(g, `!!(GAME.state.cross && GAME.state.cross.tax367)`))
    .toBe(false);
  expect(ev(g, `!!(GAME.state.cross && GAME.state.cross.tax363)`))
    .toBe(false);
});

test('补材料再缴款透传原出口：现金只扣一次、本卡只记追踪', () => {
  const g = fresh();
  const s = J(g, `tax367Materials('CIT-2026年Q3')`);
  expect(s.ok).toBe(true);
  expect(s.upstreamDocNo).toMatch(/^SB-\d{8}-001$/);
  expect(s.docNo).toMatch(/^DZ-\d{8}-001$/);
  expect(ev(g, `GAME.state.money.cash`)).toBe(500000); /* 补材料不花钱 */
  const again = J(g, `tax367Materials('CIT-2026年Q3')`);
  expect(again.ok).toBe(false);
  expect(again.reason).toBe('already');
  const r = J(g, `tax367Pay('CIT-2026年Q3')`);
  expect(r.ok).toBe(true);
  expect(r.upstreamDocNo).toMatch(/^JS-\d{8}-002$/);
  expect(r.docNo).toMatch(/^DZ-\d{8}-002$/);
  expect(r.lateFeeYuan).toBe(600); /* 逾期滞纳金照原单结算 */
  expect(r.paidYuan).toBe(50600);
  expect(ev(g, `GAME.state.money.cash`)).toBe(500000 - 50600);
  const journal = J(g, `GAME.state.money.journal`);
  expect(journal.filter(e => e.bizRef && e.bizRef.id === 'CIT-2026年Q3'))
    .toHaveLength(1); /* 只经一处出口扣一次 */
  const after = J(g, `tax367View()`);
  expect(after.dueYuan).toBe(180000);
  expect(after.paidYuan).toBe(150600);
  expect(after.steps[3].text).toContain('还没交 1 张');
  expect(after.entries[0].docNo).toBe(r.docNo);
  expect(after.entries[0].upstreamDocNo).toBe(r.upstreamDocNo);
  expect(after.entries[1].docNo).toBe(s.docNo);
  /* 同一笔不会再缴第二遍，拒绝零副作用 */
  const before = snap(g);
  expect(J(g, `tax367Pay('CIT-2026年Q3')`).reason).toBe('return');
  expect(snap(g)).toEqual(before);
});

test('发票对平自查只记台账不扣钱：冷却、对不平摆差额', () => {
  const g = fresh();
  const c = J(g, `tax367InvoiceCheck()`);
  expect(c.ok).toBe(true);
  expect(c.docNo).toMatch(/^FP-\d{8}-001$/);
  expect(c.balanced).toBe(true);
  expect(ev(g, `GAME.state.money.cash`)).toBe(500000);
  const before = snap(g);
  const blocked = J(g, `tax367InvoiceCheck()`);
  expect(blocked.ok).toBe(false);
  expect(blocked.reason).toBe('cooldown');
  expect(snap(g)).toEqual(before);
  /* 进项改成单上写明 100,000 后差 20,000 对不平 */
  ev(g, `GAME.state.time.day += 2; SIM.day = GAME.state.time.day;
    SIM.tax.pendingReturns[0].detail = '销项 300,000 − 进项 100,000 + 附加 0';`);
  const v = J(g, `tax367View()`);
  expect(v.invoiceCheck.balanced).toBe(false);
  expect(v.invoiceCheck.diffYuan).toBe(20000);
  expect(v.invoiceCheck.text).toContain('对不平');
  expect(v.riskTxt).toContain('风险提示不等于违法');
  const c2 = J(g, `tax367InvoiceCheck()`);
  expect(c2.ok).toBe(true);
  expect(c2.balanced).toBe(false);
  expect(ev(g, `GAME.state.money.cash`)).toBe(500000);
  expect(J(g, `tax367View()`).entries[0].diffYuan).toBe(20000);
});

test('红冲照单上写明的摆并参与对平', () => {
  const g = fresh();
  ev(g, `SIM.tax.pendingReturns[0].taxDue = 160000;
    SIM.tax.pendingReturns[0].detail =
      '销项 300,000 − 进项 120,000 − 红冲 20,000 + 附加 0';`);
  const v = J(g, `tax367View()`);
  expect(v.invoiceCheck.redKnown).toBe(true);
  expect(v.invoiceCheck.redYuan).toBe(20000);
  expect(v.invoiceCheck.netYuan).toBe(160000);
  expect(v.invoiceCheck.balanced).toBe(true);
  expect(v.missing.join('')).not.toContain('红冲账暂缺');
});

test('拒绝零副作用：假单、原型键、没交材料、现金不够、大额被门拦', () => {
  const g = fresh();
  const before = snap(g);
  expect(J(g, `tax367Materials('VAT-1999-01')`).reason).toBe('return');
  expect(J(g, `tax367Pay('__proto__')`).reason).toBe('return');
  expect(J(g, `tax367Materials('constructor')`).reason).toBe('return');
  expect(J(g, `tax367Pay('VAT-2026-11')`).reason).toBe('notsubmitted');
  expect(snap(g)).toEqual(before);
  expect(J(g, `tax367Materials('VAT-2026-11')`).ok).toBe(true);
  ev(g, `GAME.state.money.cash = 10;`);
  const poor = snap(g);
  expect(J(g, `tax367Pay('VAT-2026-11')`).reason).toBe('cash');
  expect(snap(g)).toEqual(poor);
  ev(g, `GAME.state.money.cash = 500000;
    governanceMajorExecuteGate = function () {
      return { needFounderConfirm: true, reason: '这件大事须你亲手拍板' };
    };`);
  const gated = snap(g);
  const blocked = J(g, `tax367Pay('VAT-2026-11')`);
  expect(blocked.ok).toBe(false);
  expect(blocked.reason).toBe('gate');
  expect(blocked.needFounderConfirm).toBe(true);
  expect(snap(g)).toEqual(gated);
});

test('账都暂缺明说不编：申报单发票薪酬不在场时不办事', () => {
  const g = fresh();
  ev(g, `SIM.tax = null; SIM.calcPayrollSummary = null;
    delete GAME.state.credit; delete GAME.state.capital;
    delete GAME.state.groupfin; GAME.state.money.journal = null;`);
  const v = J(g, `tax367View()`);
  expect(v.known).toBe(false);
  expect(v.dueYuan).toBe(null);
  expect(v.paidYuan).toBe(null);
  expect(v.invoiceCheck.known).toBe(false);
  expect(v.payroll.known).toBe(false);
  expect(v.payroll.withholdingKnown).toBe(false);
  expect(v.steps.every(s => s.status === 'missing')).toBe(true);
  expect(v.missing.join('')).toContain('暂缺');
  expect(v.text).toContain('先不编应缴已缴');
  const before = J(g, `({ cash: GAME.state.money.cash,
    cross: GAME.state.cross || null })`);
  expect(J(g, `tax367Materials()`).ok).toBe(false);
  expect(J(g, `tax367Pay()`).ok).toBe(false);
  expect(J(g, `tax367InvoiceCheck()`).reason).toBe('missing');
  expect(J(g, `({ cash: GAME.state.money.cash,
    cross: GAME.state.cross || null })`)).toEqual(before);
  const html = ev(g, `tax367CardHTML()`);
  expect(html).toContain('暂缺');
  expect(html).not.toContain('补齐申报材料 ·');
  expect(html).not.toContain('缴纳已计提税款 ·');
  expect(html).not.toContain('data-tax367-check');
});

test('集团税务台账不在场：照财务现账摆数，补材料缴款办不了、自查照办', () => {
  const g = fresh(false);
  const v = J(g, `tax367View()`);
  expect(v.source).toBe('sim');
  expect(v.dueYuan).toBe(230000);
  expect(v.invoiceCheck.balanced).toBe(true);
  expect(v.steps[3].status).toBe('missing'); /* 材料交没交暂缺 */
  expect(v.actions.materials.can).toBe(false);
  expect(v.actions.pay.can).toBe(false);
  expect(v.missing.join('')).toContain('集团税务台账的账暂缺');
  const before = snap(g);
  expect(J(g, `tax367Materials('CIT-2026年Q3')`).reason).toBe('missing');
  expect(J(g, `tax367Pay('CIT-2026年Q3')`).reason).toBe('missing');
  expect(snap(g)).toEqual(before);
  const c = J(g, `tax367InvoiceCheck()`);
  expect(c.ok).toBe(true);
  expect(ev(g, `GAME.state.money.cash`)).toBe(500000);
});

test('按钮绑定真办事：点补材料与自查各只办一回', () => {
  const g = fresh();
  ev(g, `
  var _btnM = { getAttribute: function () { return 'CIT-2026年Q3'; },
    addEventListener: function (e, fn) { this.click = fn; } };
  var _btnC = { getAttribute: function () { return '1'; },
    addEventListener: function (e, fn) { this.click = fn; } };
  var _box = { innerHTML: '', querySelectorAll: function (sel) {
    if (sel.indexOf('tax367-materials') >= 0) return [_btnM];
    if (sel.indexOf('tax367-check') >= 0) return [_btnC];
    return [];
  } };
  tax367Bind(_box, function () {});
  tax367Bind(_box, function () {}); /* 重绑不叠 */
  _btnM.click();
  _btnC.click();`);
  expect(J(g, `GAME.state.cross.tax367.entries`)).toHaveLength(2);
  expect(ev(g, `GAME.state.money.cash`)).toBe(500000);
  expect(ev(g, `typeof tax367Mount`)).toBe('function');
  expect(ev(g, `tax367Mount(null)`)).toBe(false);
});

test('读档清洗：白名单、原型键丢弃、未来日子收回、旧档清残留', () => {
  const g = fresh();
  ev(g, `tax367InvoiceCheck();`);
  expect(ev(g, `!!GAME.state.cross.tax367`)).toBe(true);
  ev(g, `tax367Restore({
    v: 9, seq: 5, engagedDay: 99999, evil: 'x',
    lastCheckDay: 99999, checkCount: 3,
    materialsCount: 999999, payCount: 2,
    entries: [
      { docNo: 'FP-20261203-005', kind: 'check', returnId: null,
        title: '增值税发票', amountYuan: 180000, diffYuan: 0,
        balanced: true, day: 99999, basis: '对平自查',
        __proto__: { polluted: 1 }, extra: 'drop' },
      { docNo: 'XX-1', kind: 'hack', amountYuan: 10, day: 214 },
      { docNo: 'FP-20261203-005', kind: 'check',
        amountYuan: 180000, day: 214 },
      { docNo: 'DZ-20261203-006', kind: 'pay',
        returnId: '__proto__', amountYuan: 10, day: 214 }
    ] });`);
  const st = J(g, `GAME.state.cross.tax367`);
  expect(st.v).toBe(1);
  expect(st.evil).toBeUndefined();
  expect(st.lastCheckDay).toBe(0); /* 未来日子收回 */
  expect(st.materialsCount).toBeLessThanOrEqual(10000);
  expect(st.entries).toHaveLength(1);
  expect(st.entries[0].extra).toBeUndefined();
  expect(st.entries[0].day).toBeLessThanOrEqual(214);
  expect(ev(g, `({}).polluted`)).toBeUndefined();
  ev(g, `tax367Restore(undefined);`);
  expect(ev(g, `!!(GAME.state.cross && GAME.state.cross.tax367)`))
    .toBe(false);
});
