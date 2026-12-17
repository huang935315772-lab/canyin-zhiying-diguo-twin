/* twin v3.63 · 集团税务台账（tax363.js）：纳税主体总部
 * 统一、门店独立核算不等于独立纳税；本期应缴已缴欠缴、
 * 发票销项进项、纳税信用、代扣待缴、申报期限全读现账
 * （SIM.tax 申报单 / credit.taxGrade 原格 / capital 代
 * 扣账 / 总账 tax 流水），账缺明说暂缺、不写税率不另算
 * 税；亲手提交申报材料、缴纳已计提税款（钱只经原申报
 * 单缴款一处出口、带凭证、冷却、大额核对、拒绝零副作
 * 用），风险提示不等于违法，只看不落键、开局零变化。 */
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
 * 业所得税预缴 ¥50,000、期限第 190 天已过（欠缴）；2026
 * 年11月增值税及附加 ¥180,000、期限第 226 天，单上写明
 * 销项 ¥300,000、进项 ¥120,000。已缴合计 ¥100,000。 */
function fresh() {
  const g = createGameWithNewMods();
  load(g, 'ledger.js'); /* 总账在场时缴款落 journal，与正式拼版一致 */
  load(g, 'sim.js'); /* 待申报单与缴款读财务现账 */
  load(g, 'tax363.js');
  ev(g, `
  GAME.state.stores.list = [
    { id: 1, name: '行无疆·广州1店', city: '广州', kind: '快餐',
      area: 150, seats: 60, staff: 8, status: '营业中' },
    { id: 2, name: '行无疆·深圳1店', city: '深圳', kind: '烘焙',
      area: 80, seats: 24, staff: 12, status: '营业中' }
  ];
  GAME.state.money.cash = 500000;
  GAME.state.money.journal = [
    { day: 213, acct: 'tax', amountC: -10000000,
      bizRef: { type: 'tax', id: 'VAT-2026-10' }, memo: '2026年10月 增值税及附加' },
    { day: 180, acct: 'tax', amountC: -7770000,
      bizRef: { type: 'tax', id: 'VAT-2026-09' }, memo: '上月缴税不认进本月' }
  ];
  GAME.state.credit = { taxGrade: { grade: 'B', sinceDay: 100,
    lastEvalDay: 100, nextEvalDay: 333, hist: [] } };
  GAME.state.capital = { taxPayableC: 35000000 };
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
  tax: { pending: SIM.tax.pendingReturns, history: SIM.tax.history,
    paidTotal: SIM.tax.paidTotal } })`);

test('台账照现账摆：主体应缴已缴欠缴发票信用代扣期限，风险不等于违法', () => {
  const g = fresh();
  const v = J(g, `tax363View()`);
  expect(v.known).toBe(true);
  expect(v.dateTxt).toMatch(/^\d{4}年\d{1,2}月\d{1,2}日$/);
  expect(v.subjectTxt).toContain('总部统一申报缴纳');
  expect(v.subjectTxt).toContain('门店独立核算不等于每家店单独去报税');
  expect(v.taxpayerTxt).toBe('一般纳税人');
  expect(v.dueYuan).toBe(230000);
  expect(v.paidYuan).toBe(100000);
  expect(v.overdueYuan).toBe(50000);
  expect(v.overdueCount).toBe(1);
  expect(v.pending[0].id).toBe('CIT-2026年Q3'); /* 期限最靠前在先 */
  expect(v.pending[0].overdue).toBe(true);
  expect(v.pending[1].dueTxt).toMatch(/^\d{4}年\d{1,2}月\d{1,2}日$/);
  expect(v.invoice.known).toBe(true);
  expect(v.invoice.outputYuan).toBe(300000);
  expect(v.invoice.inputYuan).toBe(120000);
  expect(v.invoice.carryoverYuan).toBe(20000);
  expect(v.grade.grade).toBe('B');
  expect(v.withholding.payableYuan).toBe(350000);
  expect(v.withholding.text).toContain('不加进应缴合计');
  expect(v.journalPaid.monthYuan).toBe(100000); /* 上月流水不认 */
  expect(v.journalPaid.text).toContain('不相加');
  expect(v.accrued.month.revYuan).toBe(900000);
  expect(v.deadlineTxt).toContain('已经过了 24 天');
  expect(v.level).toBe(3);
  expect(v.riskTxt).toContain('风险提示不等于违法');
  expect(v.actions.submit.returnId).toBe('CIT-2026年Q3');
  expect(v.actions.pay.can).toBe(false); /* 材料还没交 */
  const html = ev(g, `tax363CardHTML()`);
  expect(html).toContain('提交申报材料');
  expect(html).toContain('min-height:44px');
  expect(html).toContain('rgba(16,37,30'); /* 深玻璃 */
  expect(html).toContain('#fbf6ea'); /* 暖象牙 */
  expect(html).toContain('#14532d'); /* 墨绿 */
  expect(html).toContain('#b08d3e'); /* 黄铜金 */
  expect(html).not.toMatch(/引擎|模型|状态机|工作台|口径|LLM|税率|%/);
});

test('只看不落键、开局零变化：看卡不动账也不替信用落键', () => {
  const g = fresh();
  const before = snap(g);
  ev(g, `tax363CardHTML(); tax363View(); tax363CardHTML();`);
  expect(snap(g)).toEqual(before);
  expect(ev(g, `!!(GAME.state.cross && GAME.state.cross.tax363)`))
    .toBe(false);
});

test('提交材料再缴款：凭证留档、钱只经原单出口、逾期滞纳金照原单', () => {
  const g = fresh();
  const s = J(g, `tax363Submit('CIT-2026年Q3')`);
  expect(s.ok).toBe(true);
  expect(s.docNo).toMatch(/^SB-\d{8}-001$/);
  expect(ev(g, `GAME.state.money.cash`)).toBe(500000); /* 交材料不花钱 */
  const again = J(g, `tax363Submit('CIT-2026年Q3')`);
  expect(again.ok).toBe(false);
  expect(again.reason).toBe('already');
  const r = J(g, `tax363Pay('CIT-2026年Q3')`);
  expect(r.ok).toBe(true);
  expect(r.docNo).toMatch(/^JS-\d{8}-002$/);
  expect(r.lateFeeYuan).toBe(600); /* 逾期 24 天，照原单结算 */
  expect(r.paidYuan).toBe(50600);
  expect(ev(g, `GAME.state.money.cash`)).toBe(500000 - 50600);
  const journal = J(g, `GAME.state.money.journal`);
  const entry = journal.find(e => e.bizRef && e.bizRef.id === 'CIT-2026年Q3');
  expect(entry.acct).toBe('tax');
  expect(entry.amountC).toBe(-50600 * 100);
  expect(journal.filter(e => e.bizRef && e.bizRef.id === 'CIT-2026年Q3'))
    .toHaveLength(1); /* 只经一处出口 */
  const after = J(g, `tax363View()`);
  expect(after.dueYuan).toBe(180000);
  expect(after.overdueYuan).toBe(0);
  expect(after.paidYuan).toBe(150600);
  expect(after.entries[0].docNo).toBe(r.docNo);
  expect(after.entries[1].docNo).toBe(s.docNo);
  /* 同一笔不会再缴第二遍 */
  const before = snap(g);
  expect(J(g, `tax363Pay('CIT-2026年Q3')`).reason).toBe('return');
  expect(snap(g)).toEqual(before);
});

test('冷却防刷、期限临近不受挡：隔两天再交下一张', () => {
  const g = fresh();
  expect(J(g, `tax363Submit('CIT-2026年Q3')`).ok).toBe(true);
  expect(J(g, `tax363Pay('CIT-2026年Q3')`).ok).toBe(true);
  /* 增值税单期限还有 12 天，不算赶期限，提交冷却挡住 */
  const before = snap(g);
  const blocked = J(g, `tax363Submit('VAT-2026-11')`);
  expect(blocked.ok).toBe(false);
  expect(blocked.reason).toBe('cooldown');
  expect(snap(g)).toEqual(before);
  ev(g, `GAME.state.time.day += 2; SIM.day = GAME.state.time.day;`);
  expect(J(g, `tax363Submit('VAT-2026-11')`).ok).toBe(true);
  const r = J(g, `tax363Pay('VAT-2026-11')`);
  expect(r.ok).toBe(true);
  expect(r.paidYuan).toBe(180000);
  expect(J(g, `tax363View()`).dueYuan).toBe(0);
  expect(J(g, `tax363View()`).deadlineTxt).toContain('没有待申报单');
});

test('拒绝零副作用：假单、原型键、没交材料、现金不够、大额被门拦', () => {
  const g = fresh();
  const before = snap(g);
  expect(J(g, `tax363Submit('VAT-1999-01')`).reason).toBe('return');
  expect(J(g, `tax363Pay('__proto__')`).reason).toBe('return');
  expect(J(g, `tax363Submit('constructor')`).reason).toBe('return');
  expect(J(g, `tax363Pay('VAT-2026-11')`).reason).toBe('notsubmitted');
  expect(snap(g)).toEqual(before);
  expect(J(g, `tax363Submit('VAT-2026-11')`).ok).toBe(true);
  ev(g, `GAME.state.money.cash = 10;`);
  const poor = snap(g);
  expect(J(g, `tax363Pay('VAT-2026-11')`).reason).toBe('cash');
  expect(snap(g)).toEqual(poor);
  ev(g, `GAME.state.money.cash = 500000;
    governanceMajorExecuteGate = function () {
      return { needFounderConfirm: true, reason: '这件大事须你亲手拍板' };
    };`);
  const gated = snap(g);
  const blocked = J(g, `tax363Pay('VAT-2026-11')`);
  expect(blocked.ok).toBe(false);
  expect(blocked.reason).toBe('gate');
  expect(blocked.needFounderConfirm).toBe(true);
  expect(snap(g)).toEqual(gated);
});

test('应缴为零的单子照样办完，不动现金', () => {
  const g = fresh();
  ev(g, `SIM.tax.pendingReturns = [
    { id: 'CIT-2026年Q3', kind: 'cit', freq: '季报',
      title: '企业所得税预缴', period: '2026年Q3', dueDay: 226,
      taxDue: 0, detail: '季度亏损，零申报', status: '待申报' }];`);
  expect(J(g, `tax363Submit()`).ok).toBe(true);
  const r = J(g, `tax363Pay()`);
  expect(r.ok).toBe(true);
  expect(r.paidYuan).toBe(0);
  expect(ev(g, `GAME.state.money.cash`)).toBe(500000);
  expect(J(g, `tax363View()`).pending).toEqual([]);
});

test('读不到明说暂缺不编：申报单信用代扣流水都不在场时不办事', () => {
  const g = fresh();
  ev(g, `SIM.tax = null; delete GAME.state.credit;
    delete GAME.state.capital; GAME.state.money.journal = null;`);
  const v = J(g, `tax363View()`);
  expect(v.known).toBe(false);
  expect(v.dueYuan).toBe(null);
  expect(v.paidYuan).toBe(null);
  expect(v.overdueYuan).toBe(null);
  expect(v.invoice.known).toBe(false);
  expect(v.grade.known).toBe(false);
  expect(v.withholding.known).toBe(false);
  expect(v.level).toBe(null);
  expect(v.missing.join('')).toContain('暂缺');
  expect(v.text).toContain('先不编应缴已缴');
  const before = J(g, `({ cash: GAME.state.money.cash,
    cross: GAME.state.cross || null })`);
  expect(J(g, `tax363Submit()`).reason).toBe('missing');
  expect(J(g, `tax363Pay()`).reason).toBe('missing');
  expect(J(g, `({ cash: GAME.state.money.cash,
    cross: GAME.state.cross || null })`)).toEqual(before);
  const html = ev(g, `tax363CardHTML()`);
  expect(html).toContain('暂缺');
  expect(html).not.toContain('提交申报材料 ·');
  expect(html).not.toContain('缴纳已计提税款 ·');
});

test('按钮绑定真办事：点提交材料只办一回', () => {
  const g = fresh();
  ev(g, `
  var _btn = { getAttribute: function () { return 'CIT-2026年Q3'; },
    addEventListener: function (e, fn) { this.click = fn; } };
  var _box = { innerHTML: '', querySelectorAll: function (sel) {
    return sel.indexOf('tax363-submit') >= 0 ? [_btn] : [];
  } };
  tax363Bind(_box, function () {});
  tax363Bind(_box, function () {}); /* 重绑不叠 */
  _btn.click();`);
  expect(J(g, `GAME.state.cross.tax363.entries`)).toHaveLength(1);
  expect(ev(g, `GAME.state.money.cash`)).toBe(500000);
  expect(ev(g, `typeof tax363Mount`)).toBe('function');
  expect(ev(g, `tax363Mount(null)`)).toBe(false);
});

test('读档清洗：白名单、原型键丢弃、未来日子收回、旧档清残留', () => {
  const g = fresh();
  ev(g, `tax363Submit('CIT-2026年Q3');`);
  expect(ev(g, `!!GAME.state.cross.tax363`)).toBe(true);
  ev(g, `tax363Restore({
    v: 9, seq: 5, engagedDay: 99999, evil: 'x',
    lastSubmitDay: 99999, lastPayDay: 200,
    submitCount: 3, payCount: 999999,
    filings: {
      'VAT-2026-11': { returnId: 'VAT-2026-11', period: '2026年11月',
        title: '增值税及附加', submittedDay: 99999,
        submitDocNo: 'SB-20261203-005', paidDay: 210,
        paidYuan: 180000, payDocNo: 'JS-20261203-006', extra: 'drop' },
      '__proto__': { returnId: '__proto__', submittedDay: 1 }
    },
    entries: [
      { docNo: 'SB-20261203-005', kind: 'submit',
        returnId: 'VAT-2026-11', period: '2026年11月',
        title: '增值税及附加', amountYuan: 180000, day: 99999,
        basis: '提交材料', __proto__: { polluted: 1 }, extra: 'drop' },
      { docNo: 'XX-1', kind: 'hack', returnId: 'VAT-2026-11',
        amountYuan: 10, day: 214 },
      { docNo: 'SB-20261203-005', kind: 'submit',
        returnId: 'VAT-2026-11', amountYuan: 180000, day: 214 }
    ] });`);
  const st = J(g, `GAME.state.cross.tax363`);
  expect(st.v).toBe(1);
  expect(st.evil).toBeUndefined();
  expect(Object.keys(st.filings)).toEqual(['VAT-2026-11']);
  expect(st.filings['VAT-2026-11'].extra).toBeUndefined();
  expect(st.filings['VAT-2026-11'].submittedDay).toBe(0); /* 未来日子收回 */
  expect(st.lastSubmitDay).toBe(0);
  expect(st.lastPayDay).toBe(200);
  expect(st.payCount).toBeLessThanOrEqual(10000);
  expect(st.entries).toHaveLength(1);
  expect(st.entries[0].extra).toBeUndefined();
  expect(st.entries[0].day).toBeLessThanOrEqual(214);
  expect(ev(g, `({}).polluted`)).toBeUndefined();
  ev(g, `tax363Restore(undefined);`);
  expect(ev(g, `!!(GAME.state.cross && GAME.state.cross.tax363)`))
    .toBe(false);
});
