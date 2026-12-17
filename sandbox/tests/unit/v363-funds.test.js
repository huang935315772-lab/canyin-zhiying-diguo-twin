/* twin v3.63 · 门店资金结算（funds363.js）：选店看应付账
 * 款（读日常货款 scfinance.payTerms 原账，全公司共用不硬
 * 摊到店）、工资应付与税款计提暂缺明说只摆已发已缴对
 * 照、本月支付手续费银行费用退款赔付坏账（读总账流水挂
 * 店号认项），账缺明说暂缺不编；资金只看已知应付分档不
 * 另造系数，到期提醒同现金退款摆一起不改原账；亲手提前
 * 结清一笔应付 / 申请账期真扣现金经一处挂店号带凭证，
 * 结清在原账销账、展期挪原账到期日，同一笔只付一回防双
 * 计，冷却防刷、拒绝零副作用，只看不落键、开局零变化。 */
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

/* 游戏日 214（2026年12月3日）。日常货款账三笔：甲逾期
 * 8000 另罚息 40，乙五天后到期 20000，丙已付不算。本月
 * 流水挂 1 店：已发工资、支付手续费、银行利息、退款、
 * 坏账核销；税款已缴挂全公司；另有别店与上月流水不该
 * 认进来。 */
function fresh() {
  const g = createGameWithNewMods();
  load(g, 'ledger.js'); /* 总账在场时 spend 落 journal，与正式拼版一致 */
  load(g, 'funds363.js');
  ev(g, `
  GAME.state.stores.list = [
    { id: 1, name: '行无疆·广州1店', city: '广州', kind: '快餐',
      area: 150, seats: 60, staff: 8, status: '营业中',
      revenue: 9900, health: 62, rating: 3.9 },
    { id: 2, name: '行无疆·深圳1店', city: '深圳', kind: '烘焙',
      area: 80, seats: 24, staff: 12, status: '营业中',
      revenue: 4200, health: 90, rating: 4.6 }
  ];
  GAME.state.money.cash = 500000;
  var _d = GAME.state.time.day;
  GAME.state.scfinance = { payTerms: { tier: 'standard', lastChangeDay: 0,
    entries: [
      { id: 'pay-1', supName: '甲食材', amount: 8000, dueDay: _d - 2,
        status: '逾期', penaltyOwed: 40, penaltyPaid: 0 },
      { id: 'pay-2', supName: '乙粮油', amount: 20000, dueDay: _d + 5,
        status: '待付', penaltyOwed: 0, penaltyPaid: 0 },
      { id: 'pay-3', supName: '丙冻品', amount: 5000, dueDay: _d - 10,
        status: '已付', penaltyOwed: 0, penaltyPaid: 0, paidDay: _d - 10 }
    ] } };
  GAME.state.money.journal = [
    { day: _d - 1, acct: 'labor', amountC: -3840000,
      bizRef: { type: 'store', id: 1 }, memo: '广州1店11月工资' },
    { day: _d - 1, acct: 'misc', amountC: -12300,
      bizRef: { type: 'store', id: 1 }, memo: '外卖支付手续费' },
    { day: _d - 2, acct: 'interest', amountC: -50000,
      bizRef: { type: 'store', id: 1 }, memo: '经营贷利息' },
    { day: _d - 2, acct: 'refund', amountC: -3300,
      bizRef: { type: 'store', id: 1 }, memo: '客人退款' },
    { day: _d - 2, acct: 'misc', amountC: -200000,
      bizRef: { type: 'store', id: 1 }, memo: '团餐坏账核销' },
    { day: _d - 1, acct: 'tax', amountC: -900000,
      bizRef: { type: 'taxfile' }, memo: '申报缴税' },
    { day: _d - 1, acct: 'misc', amountC: -99900,
      bizRef: { type: 'store', id: 2 }, memo: '深圳1店支付手续费' },
    { day: _d - 40, acct: 'misc', amountC: -77700,
      bizRef: { type: 'store', id: 1 }, memo: '上月支付手续费' }
  ];`);
  return g;
}
const snap = g => J(g, `({ cash: GAME.state.money.cash,
  journal: GAME.state.money.journal, stores: GAME.state.stores.list,
  scfinance: GAME.state.scfinance || null,
  cross: GAME.state.cross || null })`);

test('应付与本月分项：照现账摆、计提暂缺只摆对照、别店上月不认', () => {
  const g = fresh();
  const v = J(g, `funds363View(1)`);
  expect(v.known).toBe(true);
  expect(v.dateTxt).toMatch(/^\d{4}年\d{1,2}月\d{1,2}日$/);
  expect(v.payable.count).toBe(2); /* 已付那笔不算 */
  expect(v.payable.totalYuan).toBe(28040);
  expect(v.payable.overdueCount).toBe(1);
  expect(v.payable.overdueYuan).toBe(8040);
  expect(v.payable.earliest.supName).toBe('甲食材');
  expect(v.payable.nextOpen.supName).toBe('乙粮油');
  expect(v.level).toBe(3);
  expect(v.levelTxt).toContain('✕');
  const rows = Object.fromEntries(v.rows.map(r => [r.key, r]));
  expect(rows.payable.amountYuan).toBe(28040);
  expect(rows.payable.note).toContain('没分到店');
  expect(rows.wage.known).toBe(false); /* 计提暂缺不编 */
  expect(rows.wage.amountYuan).toBe(null);
  expect(rows.wage.note).toContain('已发工资 ¥38,400');
  expect(rows.tax.known).toBe(false);
  expect(rows.tax.note).toContain('已缴税款 ¥9,000');
  expect(rows.payfee.amountYuan).toBe(123);
  expect(rows.bankfee.amountYuan).toBe(500);
  expect(rows.refund.amountYuan).toBe(33);
  expect(rows.baddebt.amountYuan).toBe(2000);
  expect(v.missing.join('')).toContain('暂缺');
  expect(v.text).toContain('同一笔只付一回');
  const html = ev(g, `funds363CardHTML(1)`);
  expect(html).toContain('提前结清一笔应付');
  expect(html).toContain('申请账期');
  expect(html).toContain('min-height:44px');
  expect(html).toContain('rgba(16,37,30'); /* 深玻璃 */
  expect(html).toContain('#fbf6ea'); /* 暖象牙 */
  expect(html).toContain('#14532d'); /* 墨绿 */
  expect(html).toContain('#b08d3e'); /* 黄铜金 */
  expect(html).not.toMatch(/引擎|模型|状态机|工作台|口径|LLM/);
});

test('跨系统只读传导：逾期提醒随现金摆、原账一分不改', () => {
  const g = fresh();
  const before = snap(g);
  const v = J(g, `funds363View(1)`);
  expect(v.remindTxt).toContain('已经逾期');
  expect(v.remindTxt).toContain('罚息与关系仍走日常货款账');
  expect(snap(g)).toEqual(before);
});

test('只看不落键、开局零变化：看卡选店都不动账', () => {
  const g = fresh();
  const before = snap(g);
  ev(g, `funds363CardHTML(1); funds363View(2);
    _funds363SelStore = 2; funds363CardHTML()`);
  expect(snap(g)).toEqual(before);
  expect(ev(g, `!!(GAME.state.cross && GAME.state.cross.funds363)`))
    .toBe(false);
});

test('提前结清一笔应付：真扣现金挂店号带凭证、原账销账不双付', () => {
  const g = fresh();
  const v = J(g, `funds363View(1)`);
  const r = J(g, `funds363Settle(1)`);
  expect(r.ok).toBe(true);
  expect(r.docNo).toMatch(/^ZJ-\d{8}-001$/);
  expect(r.cost).toBe(v.actions.settle.cost);
  expect(r.cost).toBe(8040); /* 货款 8000 + 罚息 40 */
  expect(r.basis).toContain('不再扣第二遍');
  expect(ev(g, `GAME.state.money.cash`)).toBe(500000 - r.cost);
  const journal = J(g, `GAME.state.money.journal`);
  const entry = journal.find(e => e.memo && e.memo.includes(r.docNo));
  expect(entry.acct).toBe('misc');
  expect(entry.amountC).toBe(-r.cost * 100);
  expect(entry.bizRef).toEqual({ type: 'store', id: 1 });
  expect(journal.filter(e => e.memo && e.memo.includes(r.docNo)))
    .toHaveLength(1); /* 只经一处出口 */
  /* 原账那一笔销掉：到期日不会再扣第二遍，应付只剩乙 */
  const pay1 = J(g, `GAME.state.scfinance.payTerms.entries[0]`);
  expect(pay1.status).toBe('已付');
  expect(pay1.penaltyOwed).toBe(0);
  expect(pay1.penaltyPaid).toBe(40);
  const after = J(g, `funds363View(1)`);
  expect(after.payable.count).toBe(1);
  expect(after.payable.totalYuan).toBe(20000);
  expect(after.level).toBe(1); /* 七天内到期、现金够付 */
  /* 本卡结清的钱不在分项里重复认 */
  expect(after.rows.find(x => x.key === 'payfee').amountYuan).toBe(123);
  expect(after.entries[0].docNo).toBe(r.docNo);
  const before = snap(g);
  const again = J(g, `funds363Settle(1)`);
  expect(again.ok).toBe(false);
  expect(again.reason).toBe('cooldown');
  expect(snap(g)).toEqual(before);
});

test('申请账期：付展期费、原账到期日往后挪十五天、仍是同一笔', () => {
  const g = fresh();
  const dueBefore = ev(g, `GAME.state.scfinance.payTerms.entries[1].dueDay`);
  const r = J(g, `funds363Extend(1)`);
  expect(r.ok).toBe(true);
  expect(r.docNo).toMatch(/^ZQ-\d{8}-001$/);
  expect(r.cost).toBe(100); /* 20000 × 千分之五 */
  expect(r.basis).toContain('仍是同一笔应付');
  expect(ev(g, `GAME.state.money.cash`)).toBe(500000 - r.cost);
  const journal = J(g, `GAME.state.money.journal`);
  const entry = journal.find(e => e.memo && e.memo.includes(r.docNo));
  expect(entry.acct).toBe('misc');
  expect(entry.amountC).toBe(-r.cost * 100);
  expect(entry.bizRef).toEqual({ type: 'store', id: 1 });
  expect(journal.filter(e => e.memo && e.memo.includes(r.docNo)))
    .toHaveLength(1);
  expect(ev(g, `GAME.state.scfinance.payTerms.entries[1].dueDay`))
    .toBe(dueBefore + 15);
  const after = J(g, `funds363View(1)`);
  expect(after.payable.totalYuan).toBe(28040); /* 应付没多记一笔 */
  expect(after.rows.find(x => x.key === 'bankfee').amountYuan).toBe(500);
  const before = snap(g);
  const again = J(g, `funds363Extend(1)`);
  expect(again.ok).toBe(false);
  expect(again.reason).toBe('cooldown');
  expect(snap(g)).toEqual(before);
});

test('还没到期不重复花钱：展期冷却过了但周期没到、这笔又不急', () => {
  const g = fresh();
  ev(g, `GAME.state.scfinance.payTerms.entries[1].dueDay =
    GAME.state.time.day + 20;
    funds363Restore({ v: 1, seq: 0, engagedDay: 1,
      stores: { '1': { storeId: 1, lastSettleDay: 0,
        lastExtendDay: GAME.state.time.day - 31,
        settleCount: 0, extendCount: 1, settledYuan: 0 } },
      entries: [] });`);
  const before = snap(g);
  const r = J(g, `funds363Extend(1)`);
  expect(r.ok).toBe(false);
  expect(r.reason).toBe('notdue');
  expect(snap(g)).toEqual(before);
});

test('拒绝零副作用：假店、原型键、没营业、没应付、现金不够、大额被门拦', () => {
  const g = fresh();
  const before = snap(g);
  expect(J(g, `funds363Settle(999)`).reason).toBe('store');
  expect(J(g, `funds363Extend('__proto__')`).reason).toBe('store');
  expect(J(g, `funds363Settle('constructor')`).reason).toBe('store');
  expect(snap(g)).toEqual(before);
  ev(g, `GAME.state.stores.list[0].status = '停业整顿中';`);
  const closed = snap(g);
  expect(J(g, `funds363Settle(1)`).reason).toBe('closed');
  expect(J(g, `funds363Extend(1)`).reason).toBe('closed');
  expect(snap(g)).toEqual(closed);
  ev(g, `GAME.state.stores.list[0].status = '营业中';
    GAME.state.scfinance.payTerms.entries.forEach(function (e) {
      e.status = '已付'; });`);
  const none = snap(g);
  expect(J(g, `funds363Settle(1)`).reason).toBe('noentry');
  expect(J(g, `funds363Extend(1)`).reason).toBe('noentry');
  expect(snap(g)).toEqual(none);
  ev(g, `GAME.state.scfinance.payTerms.entries[0].status = '逾期';
    GAME.state.scfinance.payTerms.entries[1].status = '待付';
    GAME.state.money.cash = 10;`);
  const poor = snap(g);
  expect(J(g, `funds363Settle(1)`).reason).toBe('cash');
  expect(J(g, `funds363Extend(1)`).reason).toBe('cash');
  expect(snap(g)).toEqual(poor);
  ev(g, `GAME.state.money.cash = 500000;
    governanceMajorExecuteGate = function () {
      return { needFounderConfirm: true, reason: '这件大事须你亲手拍板' };
    };`);
  const gated = snap(g);
  const blocked = J(g, `funds363Settle(1)`);
  expect(blocked.ok).toBe(false);
  expect(blocked.reason).toBe('gate');
  expect(blocked.needFounderConfirm).toBe(true);
  expect(snap(g)).toEqual(gated); /* 原账到期日与状态一分没改 */
  expect(ev(g, `!!(GAME.state.cross && GAME.state.cross.funds363)`))
    .toBe(false);
});

test('读不到明说暂缺不编：应付与流水都不在场时不办事', () => {
  const g = fresh();
  ev(g, `delete GAME.state.scfinance;
    GAME.state.money.journal = null;`);
  const v = J(g, `funds363View(1)`);
  expect(v.known).toBe(false);
  expect(v.payable).toBe(null);
  expect(v.level).toBe(null);
  expect(v.rows.every(x => !x.known && x.amountYuan === null)).toBe(true);
  expect(v.missing.join('')).toContain('暂缺');
  expect(v.text).toContain('先不编欠款');
  const before = snap(g);
  expect(J(g, `funds363Settle(1)`).reason).toBe('missing');
  expect(J(g, `funds363Extend(1)`).reason).toBe('missing');
  expect(snap(g)).toEqual(before);
  expect(ev(g, `!!(GAME.state.cross && GAME.state.cross.funds363)`))
    .toBe(false);
  const html = ev(g, `funds363CardHTML(1)`);
  expect(html).toContain('暂缺');
  expect(html).not.toContain('提前结清一笔应付 ·');
});

test('按钮绑定真办事：点提前结清只办一回', () => {
  const g = fresh();
  ev(g, `
  var _btn = { getAttribute: function () { return '1'; },
    addEventListener: function (e, fn) { this.click = fn; } };
  var _box = { innerHTML: '', querySelectorAll: function (sel) {
    return sel.indexOf('funds363-settle') >= 0 ? [_btn] : [];
  } };
  funds363Bind(_box, function () {});
  funds363Bind(_box, function () {}); /* 重绑不叠 */
  _btn.click();`);
  expect(ev(g, `GAME.state.money.cash`)).toBe(500000 - 8040);
  expect(J(g, `GAME.state.cross.funds363.entries`)).toHaveLength(1);
  expect(ev(g, `typeof funds363Mount`)).toBe('function');
  expect(ev(g, `funds363Mount(null)`)).toBe(false);
});

test('读档清洗：白名单、原型键丢弃、未来日子收回、旧档清残留', () => {
  const g = fresh();
  ev(g, `funds363Settle(1);`);
  expect(ev(g, `!!GAME.state.cross.funds363`)).toBe(true);
  ev(g, `funds363Restore({
    v: 9, seq: 5, engagedDay: 99999, evil: 'x',
    stores: {
      '1': { storeId: 1, lastSettleDay: 99999, lastExtendDay: 200,
        settleCount: 3, extendCount: 999999, settledYuan: 8040,
        extra: 'drop' },
      '__proto__': { storeId: '__proto__', lastSettleDay: 1 },
      '2': { storeId: 2, lastSettleDay: 210, lastExtendDay: 0,
        settleCount: 1, extendCount: 0, settledYuan: 100 }
    },
    entries: [
      { docNo: 'JS-20261203-005', kind: 'settle', storeId: 1,
        storeName: '行无疆·广州1店', amountYuan: 8040,
        refTxt: '甲食材', day: 99999, nextDay: 304, basis: '提前结清',
        __proto__: { polluted: 1 }, extra: 'drop' },
      { docNo: 'XX-1', kind: 'hack', storeId: 1, amountYuan: 10, day: 214 },
      { docNo: 'JS-20261203-005', kind: 'settle', storeId: 1,
        amountYuan: 8040, day: 214 }
    ] });`);
  const st = J(g, `GAME.state.cross.funds363`);
  expect(st.v).toBe(1);
  expect(st.evil).toBeUndefined();
  expect(Object.keys(st.stores).sort()).toEqual(['1', '2']);
  expect(st.stores['1'].extra).toBeUndefined();
  expect(st.stores['1'].lastSettleDay).toBe(0); /* 未来日子收回 */
  expect(st.stores['1'].lastExtendDay).toBe(200);
  expect(st.stores['1'].extendCount).toBeLessThanOrEqual(10000);
  expect(st.entries).toHaveLength(1);
  expect(st.entries[0].extra).toBeUndefined();
  expect(st.entries[0].day).toBeLessThanOrEqual(214);
  expect(ev(g, `({}).polluted`)).toBeUndefined();
  /* 旧档没有这一格：清残留不串档 */
  ev(g, `funds363Restore(undefined);`);
  expect(ev(g, `!!(GAME.state.cross && GAME.state.cross.funds363)`))
    .toBe(false);
});
