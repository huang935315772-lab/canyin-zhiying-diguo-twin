/* twin v3.38 B组 · 融资融券与监管（margin-ops.js）：
 * 信用账户融资买入同业二十八家：保证金真扣集团现金、杠杆
 * 至多两倍、利率逐日计息真扣、持仓独立账不与同业持仓双计、
 * 卖出先还融资余款回现金；维持担保比例预警/平仓线摆明，
 * 跌破平仓线逐日强平真卖真还、不足记欠款；融券暂未开通
 * 不造假单；监管问询由大额挂单/举牌临近披露线等真实行为
 * 触发，回复真扣合规费用、逾期罚款真扣并限制融资；拒绝
 * 零副作用、开局零变化只看不落键、坏档清洗、快进一致。 */
import { test, expect } from 'vitest';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createGame, ev, put } from './harness.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const load = (g, f) => runInContext(fs.readFileSync(path.join(SB, f), 'utf8'), g, { filename: f });
function J(g, code) { return JSON.parse(ev(g, `JSON.stringify(${code})`)); }
const cash = g => ev(g, 'GAME.state.money.cash');
const SYM = '002512.SZ'; // 城配快运
function fresh(cashAmt = 10000000) {
  const g = createGame();
  load(g, 'capital/capital.js');
  load(g, 'sector-index-ops.js');
  load(g, 'sector-invest-ops.js');
  load(g, 'orderbook-ops.js');
  load(g, 'takeover-ops.js');
  load(g, 'margin-ops.js');
  ev(g, `capState();
    GAME.state.capital.accounts.founder.sec.availC = 100000000;
    GAME.state.capital.accounts.corp.sec.availC = 500000000;
    GAME.state.money.cash = ${cashAmt};
    capUiAcct = 'corp';`);
  put(g, 'confirm', () => true);
  return g;
}
function setDay(g, day) { ev(g, `GAME.state.time.day = ${day}; gDay = ${day};`); }
const snap = g => J(g, `({ cash: GAME.state.money.cash,
  mg: (GAME.state.cross && GAME.state.cross.margin338) || null,
  sinv: (GAME.state.cross && GAME.state.cross.sectorinv331) || null })`);
const buy = (g, sym = SYM, qty = 10000, margin = null, opts = {}) =>
  J(g, `marginBuy(${JSON.stringify(sym)}, ${JSON.stringify(qty)}, ${JSON.stringify(margin)}, ${JSON.stringify(opts)})`);
const view = g => J(g, 'marginView()');

test('开局零变化只看不落键：零持仓零欠款、融券暂未开通、一分不动', () => {
  const g = fresh(265700);
  const before = snap(g);
  const v = view(g);
  expect(v.engaged).toBe(false);
  expect(v.companies.length).toBe(28);
  expect(v.holdings).toEqual([]);
  expect(v.debt).toBe(0);
  expect(v.ratioPct).toBeNull();
  expect(v.shortOpen).toBe(false);
  expect(v.shortTxt).toContain('暂未开通');
  expect(J(g, 'marginSummary()').debt).toBe(0);
  expect(J(g, 'marginKpis()').length).toBe(4);
  const html = ev(g, 'marginCardHTML()');
  expect(html).toContain('融资融券与监管');
  expect(html).toContain('维持担保比例');
  expect(html).toContain('融券暂未开通');
  expect(J(g, 'marginTick()').inquiriesIssued).toBe(0);
  const short = J(g, `marginShortSell("${SYM}", 1000)`);
  expect(short.ok).toBe(false);
  expect(short.reason).toBe('notopen');
  expect(snap(g)).toEqual(before);
  expect(ev(g, 'GAME.state.cross.margin338')).toBeUndefined();
});

test('融资买入真扣保证金：杠杆至多两倍、借入记欠款、独立账不双计', () => {
  const g = fresh();
  // 同业投资账先买一笔，信用账户再买，两本账各记各的
  expect(J(g, `sectorInvBuy("${SYM}", 10000, { acct: 'corp' })`).ok).toBe(true);
  const q = J(g, `marginQuoteBuy("${SYM}", 10000)`);
  expect(q.ok).toBe(true);
  expect(q.can).toBe(true);
  expect(q.margin).toBe(Math.ceil(q.total / 2));
  expect(q.borrow).toBe(q.total - q.margin);
  expect(q.leverage).toBeLessThanOrEqual(2);
  expect(q.ratioAfterPct).toBeGreaterThan(190);
  expect(snap(g).mg).toBeNull(); // 报价只看不落键
  const cash0 = cash(g);
  const r = buy(g);
  expect(r.ok).toBe(true);
  expect(cash(g)).toBe(cash0 - q.margin); // 只真扣保证金
  expect(r.debtAfter).toBe(q.borrow);
  expect(r.msg).toContain('保证金真扣集团现金');
  expect(r.msg).toContain('逐日计息');
  const v = view(g);
  expect(v.holdings[0].qty).toBe(10000);
  expect(v.holdings[0].cost).toBe(q.total);
  expect(v.debt).toBe(q.borrow);
  expect(v.ratioPct).toBeCloseTo(q.ratioAfterPct, 0);
  // 同业投资汇总只含它那一万股，信用汇总只含信用账户这一万股
  expect(J(g, 'sectorInvSummary("corp")').posValueC).toBe(10000 * q.priceC);
  expect(J(g, 'marginSummary()').posValue).toBe(Math.round(10000 * q.priceC / 100));
  // 今天买的今天卖不了（T+1），拒绝零副作用
  const before = snap(g);
  const sellToday = J(g, `marginSell("${SYM}", 10000)`);
  expect(sellToday.ok).toBe(false);
  expect(snap(g)).toEqual(before);
});

test('逐日计息真扣集团现金：利率摆明、重复调不重复扣', () => {
  const g = fresh();
  const r = buy(g);
  expect(r.ok).toBe(true);
  const v = view(g);
  expect(v.ratePct).toBe(8.1); // 基准 3.10 + 5
  const daily = Math.max(1, Math.round(v.debt * 8.1 / 100 / 365));
  expect(v.dailyInterest).toBe(daily);
  const cash0 = cash(g);
  setDay(g, 215);
  const t1 = J(g, 'marginTick()');
  expect(t1.interestPaid).toBe(daily);
  expect(cash(g)).toBe(cash0 - daily);
  const t2 = J(g, 'marginTick()'); // 幂等
  expect(t2.settledDays).toBe(0);
  expect(cash(g)).toBe(cash0 - daily);
  setDay(g, 218);
  const t3 = J(g, 'marginTick()');
  expect(t3.settledDays).toBe(3);
  expect(t3.interestPaid).toBe(daily * 3);
  expect(cash(g)).toBe(cash0 - daily * 4);
  expect(view(g).debt).toBe(v.debt); // 利息真扣了，不滚进欠款
});

test('卖出先还融资余款回现金：还清欠款、余款分毫不差落袋', () => {
  const g = fresh();
  expect(buy(g).ok).toBe(true);
  setDay(g, 215);
  J(g, 'marginTick()');
  const q = J(g, `marginQuoteSell("${SYM}", 10000)`);
  expect(q.can).toBe(true);
  expect(q.repay).toBe(q.debtBefore);
  expect(q.backToCash).toBe(q.net - q.repay);
  const cash0 = cash(g);
  const r = J(g, `marginSell("${SYM}", 10000)`);
  expect(r.ok).toBe(true);
  expect(r.repay).toBe(q.repay);
  expect(cash(g)).toBe(cash0 + q.backToCash);
  expect(view(g).debt).toBe(0);
  expect(view(g).holdings).toEqual([]);
  expect(r.msg).toContain('先还融资欠款');
  expect(r.msg).toContain('余款');
  expect(r.msg).toContain('回集团现金');
});

test('部分卖出与亲手还款：欠款一截截变少，比例抬回来', () => {
  const g = fresh();
  expect(buy(g).ok).toBe(true);
  setDay(g, 215);
  const debt0 = view(g).debt;
  const r = J(g, `marginSell("${SYM}", 5000)`);
  expect(r.ok).toBe(true);
  expect(r.backToCash).toBe(0); // 卖得的钱全先还融资
  expect(view(g).debt).toBe(debt0 - r.repay);
  const cash0 = cash(g);
  const repayAmt = view(g).debt;
  const rp = J(g, `marginRepay(${repayAmt})`);
  expect(rp.ok).toBe(true);
  expect(cash(g)).toBe(cash0 - repayAmt);
  expect(view(g).debt).toBe(0);
  expect(J(g, 'marginRepay(100)').ok).toBe(false); // 没欠款不用还
});

test('担保比例预警与强平：跌破预警线明示，跌破平仓线真卖真还', () => {
  const g = fresh();
  // 摆一副比例偏低的信用账户（股票市值约 ¥96,700）
  ev(g, `marginRestore({ v: 1, engagedDay: 214, lastTickDay: 214,
    holdings: { "${SYM}": { qty: 10000, cost: 96729, buyDayLast: 214, availQty: 0, lastBuyDay: 214 } },
    debt: 70000, creditCash: 0, inquiries: [], seen: {}, trades: [], log: [] })`);
  let v = view(g);
  expect(v.status).toBe('warn');
  expect(v.ratioPct).toBeLessThan(150);
  expect(v.ratioPct).toBeGreaterThanOrEqual(130);
  expect(v.ratioTxt).toContain('预警线');
  expect(ev(g, 'marginCardHTML()')).toContain('预警线');
  // 欠款再重一截，跌破平仓线：逐日强平
  ev(g, `marginRestore({ v: 1, engagedDay: 214, lastTickDay: 214,
    holdings: { "${SYM}": { qty: 10000, cost: 96729, buyDayLast: 214, availQty: 0, lastBuyDay: 214 } },
    debt: 90000, creditCash: 0, inquiries: [], seen: {}, trades: [], log: [] })`);
  v = view(g);
  expect(v.status).toBe('liquidate');
  expect(v.ratioTxt).toContain('平仓线');
  const cash0 = cash(g);
  setDay(g, 215);
  const t = J(g, 'marginTick()');
  expect(t.forced.length).toBeGreaterThan(0);
  expect(t.forced[0].repay).toBeGreaterThan(0);
  v = view(g);
  expect(v.debt).toBeLessThan(90000); // 强平卖得的钱真还了融资
  expect(v.holdings[0].qty).toBeLessThan(10000);
  expect(v.ratioPct).toBeGreaterThanOrEqual(130); // 卖到比例回到平仓线以上
  expect(cash(g)).toBeLessThan(cash0); // 只扣了利息，强平款先还欠款没回现金
  expect(t.msgs.join('')).toContain('强行卖出');
});

test('强平卖光仍不足：差额记欠款明说，利息照算可亲手还清', () => {
  const g = fresh();
  ev(g, `marginRestore({ v: 1, engagedDay: 214, lastTickDay: 214,
    holdings: { "${SYM}": { qty: 10000, cost: 96729, buyDayLast: 214, availQty: 0, lastBuyDay: 214 } },
    debt: 200000, creditCash: 0, inquiries: [], seen: {}, trades: [], log: [] })`);
  setDay(g, 215);
  const t = J(g, 'marginTick()');
  expect(t.forced.length).toBeGreaterThan(0);
  const v = view(g);
  expect(v.holdings).toEqual([]);
  expect(v.debt).toBeGreaterThan(0);
  expect(v.status).toBe('debtOnly');
  expect(v.ratioTxt).toContain('欠款');
  expect(t.msgs.join('')).toContain('记成欠款');
  const cash0 = cash(g);
  expect(J(g, `marginRepay(${v.debt})`).ok).toBe(true);
  expect(cash(g)).toBe(cash0 - v.debt);
  expect(view(g).debt).toBe(0);
});

test('现金不够扣利息：利息并入欠款明说，不假装扣了', () => {
  const g = fresh(100000);
  expect(buy(g).ok).toBe(true);
  ev(g, 'GAME.state.money.cash = 0;');
  const debt0 = view(g).debt;
  setDay(g, 215);
  const t = J(g, 'marginTick()');
  expect(t.interestPaid).toBe(0);
  expect(t.interestOwed).toBeGreaterThan(0);
  expect(view(g).debt).toBe(debt0 + t.interestOwed);
  expect(t.msgs.join('')).toContain('并入融资欠款');
});

test('监管问询由大额挂单触发：回复真扣合规费用，函了结不受罚', () => {
  const g = fresh();
  const priceC = J(g, `sectorInvPriceOf("${SYM}").priceC`);
  const lo = Math.ceil(priceC * 0.9);
  const placed = J(g, `orderBookPlace({ sym: "${SYM}", side: "buy",
    priceC: ${lo}, qty: 60000, acct: "corp" })`);
  expect(placed.ok).toBe(true); // 挂单金额约 ¥52 万，单笔大额
  const t = J(g, 'marginTick()');
  expect(t.inquiriesIssued).toBe(1);
  const v = view(g);
  expect(v.openInquiries.length).toBe(1);
  const inq = v.openInquiries[0];
  expect(inq.kind).toBe('bigorder');
  expect(inq.detail).toContain('挂单');
  expect(inq.dueDay).toBe(214 + 5);
  // 同一行为只问一次
  expect(J(g, 'marginTick()').inquiriesIssued).toBe(0);
  const fee = Math.round(Math.min(50000, Math.max(2000, inq.amount * 0.002)));
  const cash0 = cash(g);
  const r = J(g, `marginReplyInquiry(${JSON.stringify(inq.id)})`);
  expect(r.ok).toBe(true);
  expect(r.fee).toBe(fee);
  expect(cash(g)).toBe(cash0 - fee); // 合规费用真扣
  expect(view(g).openInquiries).toEqual([]);
  expect(J(g, `marginReplyInquiry(${JSON.stringify(inq.id)})`).ok).toBe(false);
});

test('监管问询由举牌临近披露线触发：持股 4.6% 招来问询函', () => {
  const g = fresh(3000000000);
  expect(J(g, `takeoverBlockBuy("${SYM}", 4.6)`).ok).toBe(true);
  const t = J(g, 'marginTick()');
  expect(t.inquiriesIssued).toBe(1);
  const inq = view(g).openInquiries[0];
  expect(inq.kind).toBe('stake');
  expect(inq.detail).toContain('临近 5% 举牌披露线');
});

test('问询逾期受罚：罚款真扣、限制融资三十天，卖股还欠款不受限', () => {
  const g = fresh();
  expect(buy(g, SYM, 60000).ok).toBe(true); // 信用账户单笔大额买入约 ¥58 万
  setDay(g, 215);
  const t1 = J(g, 'marginTick()');
  expect(t1.inquiriesIssued).toBe(1);
  const inq = view(g).openInquiries[0];
  expect(inq.kind).toBe('margin');
  const fine = Math.round(Math.min(100000, Math.max(5000, inq.amount * 0.01)));
  setDay(g, inq.dueDay + 1);
  const cash0 = cash(g);
  const debt0 = view(g).debt;
  const t2 = J(g, 'marginTick()');
  expect(t2.penalized).toBe(1);
  // 罚款真扣（另有逐日利息一并扣）
  expect(cash0 - cash(g)).toBeGreaterThanOrEqual(fine);
  expect(view(g).debt).toBe(debt0);
  const v = view(g);
  expect(v.restricted).toBe(true);
  expect(v.restrictedTxt).toContain('限制融资买入');
  expect(v.inquiries[0].status).toBe('penalized');
  expect(v.inquiries[0].fine).toBe(fine);
  // 限制期内融资买入拒绝零副作用，卖股照常
  const before = snap(g);
  const blocked = buy(g, '603901.SH', 1000);
  expect(blocked.ok).toBe(false);
  expect(blocked.reason).toBe('restricted');
  expect(snap(g)).toEqual(before);
  expect(J(g, `marginSell("${SYM}", 10000)`).ok).toBe(true);
  // 逾期后回复也晚了
  expect(J(g, `marginReplyInquiry(${JSON.stringify(inq.id)})`).ok).toBe(false);
});

test('拒绝零副作用：股数/保证金/现金/上限/冷却不对都不动钱不落键', () => {
  const poor = fresh(265700);
  const poorBefore = snap(poor);
  for (const [sym, qty, margin] of [
    [SYM, 150, null], [SYM, 0, null], [SYM, 'abc', null],
    ['999999.SH', 1000, null], ['__proto__', 1000, null],
    [SYM, 10000, 1000],        // 保证金不到一半
    [SYM, 10000, 999999999],   // 保证金超过成交额
    [SYM, 200000, null],       // 保证金超过现金
  ]) {
    expect(buy(poor, sym, qty, margin).ok).toBe(false);
  }
  expect(snap(poor)).toEqual(poorBefore);
  expect(ev(poor, 'GAME.state.cross.margin338')).toBeUndefined();
  expect(ev(poor, '({}).polluted')).toBeUndefined();

  const g = fresh();
  expect(buy(g).ok).toBe(true);
  const before = snap(g);
  const again = buy(g, SYM, 1000); // 同一家一天一笔
  expect(again.ok).toBe(false);
  expect(again.reason).toBe('cooldown');
  expect(J(g, `marginSell("${SYM}", 150)`).ok).toBe(false);
  expect(J(g, 'marginReplyInquiry("MG-nope")').ok).toBe(false);
  expect(snap(g)).toEqual(before);
});

test('大额融资买入过大事门：没确认一分不动，确认后照常买', () => {
  const g = fresh();
  ev(g, `governanceMajorExecuteGate = function (kind, amount, opts) {
    return opts && opts.founderConfirmed ? null
      : { needFounderConfirm: true, reason: '这件大事须你亲手拍板' };
  };`);
  const before = snap(g);
  const blocked = buy(g);
  expect(blocked.ok).toBe(false);
  expect(blocked.reason).toBe('gate');
  expect(snap(g)).toEqual(before);
  const q = J(g, `marginQuoteBuy("${SYM}", 10000)`);
  const r = buy(g, SYM, 10000, null, { founderConfirmed: true });
  expect(r.ok).toBe(true);
  expect(cash(g)).toBe(before.cash - q.margin);
});

test('股价涨不给集团加现金：浮盈只动账面，看卡看报价一分不动', () => {
  const g = fresh();
  expect(buy(g).ok).toBe(true);
  const cash0 = cash(g);
  setDay(g, 500);
  const v = view(g);
  expect(v.posValue).toBe(Math.round(v.holdings[0].qty * v.holdings[0].priceC / 100));
  expect(v.floatPnl).toBe(v.posValue - v.totalCost);
  ev(g, `marginCardHTML(); marginQuoteBuy("${SYM}", 1000);
    marginQuoteSell("${SYM}", 1000); marginSummary(); marginKpis();`);
  expect(cash(g)).toBe(cash0);
});

test('快进与逐日一致：一次补十天与逐日调结果分毫不差', () => {
  const a = fresh();
  const b = fresh();
  expect(buy(a).ok).toBe(true);
  expect(buy(b).ok).toBe(true);
  for (let d = 215; d <= 224; d++) { setDay(a, d); J(a, 'marginTick()'); }
  setDay(b, 224);
  const tb = J(b, 'marginTick()');
  expect(tb.settledDays).toBe(10);
  expect(cash(b)).toBe(cash(a));
  expect(snap(b).mg).toEqual(snap(a).mg);
});

test('坏档清洗与旧档兼容：原型键/无成本股/天文欠款/假问询都收回界内', () => {
  const g = fresh();
  ev(g, `marginRestore(JSON.parse('{"v":9,"__proto__":{"polluted":1},' +
    '"engagedDay":99999,"lastTickDay":99999,"debt":1e15,"creditCash":-5,' +
    '"restrictedUntilDay":99999,' +
    '"holdings":{"${SYM}":{"qty":1e12,"cost":1e15,"buyDayLast":99999},' +
    '"603901.SH":{"qty":100000,"cost":0},' +
    '"__proto__":{"qty":1,"cost":1},"999999.SH":{"qty":1,"cost":1}},' +
    '"inquiries":[{"id":"MG1","kind":"bigorder","sym":"${SYM}","day":214,' +
    '"dueDay":99999,"amount":1e15,"status":"open","detail":"大额挂单"},' +
    '{"id":"MG1","kind":"bigorder","day":214,"amount":1,"status":"open"},' +
    '{"id":"MG2","kind":"evil","day":214,"amount":1,"status":"open"}],' +
    '"seen":{"__proto__":1},"stats":{"bought":1e15},"log":"坏","evil":1}'));`);
  const st = J(g, 'GAME.state.cross.margin338');
  expect(st.debt).toBeLessThanOrEqual(6000000);
  expect(st.creditCash).toBe(0);
  expect(st.restrictedUntilDay).toBeLessThanOrEqual(214 + 365);
  expect(st.lastTickDay).toBeLessThanOrEqual(214);
  expect(st.holdings[SYM].qty).toBeLessThanOrEqual(200000);
  expect(st.holdings[SYM].cost).toBeLessThanOrEqual(3000000);
  expect(st.holdings['603901.SH']).toBeUndefined(); // 无成本股收回
  expect(st.holdings['999999.SH']).toBeUndefined();
  expect(st.inquiries.length).toBe(1); // 重号与假种类收回
  expect(st.inquiries[0].dueDay).toBeLessThanOrEqual(214 + 30);
  expect(st.evil).toBeUndefined();
  expect(ev(g, '({}).polluted')).toBeUndefined();
  ev(g, 'marginRestore(undefined)'); // 旧档没有这一格
  expect(ev(g, 'GAME.state.cross.margin338')).toBeUndefined();
  expect(ev(g, 'marginCardHTML()')).toContain('融资融券与监管');
});

test('marginRestore 强制覆盖：上一局持仓欠款不串档，存档为准', () => {
  const g = fresh();
  expect(buy(g).ok).toBe(true);
  const saved = J(g, 'GAME.state.cross.margin338');
  setDay(g, 215);
  expect(buy(g, '603901.SH', 1000).ok).toBe(true);
  expect(view(g).holdingsCount).toBe(2);
  put(g, 'savedMg338', saved);
  ev(g, 'marginRestore(savedMg338)');
  const v = view(g);
  expect(v.holdingsCount).toBe(1);
  expect(v.holdings[0].sym).toBe(SYM);
  ev(g, 'marginRestore(null)');
  expect(ev(g, 'GAME.state.cross.margin338')).toBeUndefined();
  expect(view(g).holdings).toEqual([]);
});

/* 假卡面：字段与按钮按选择器摆好，点按走真正的绑定逻辑 */
function fakeEl(attrs, value) {
  return {
    attrs, value: value == null ? '' : value, innerHTML: '', listeners: {},
    getAttribute(k) { return this.attrs[k] == null ? null : this.attrs[k]; },
    addEventListener(evName, fn) { this.listeners[evName] = fn; },
    click() { if (this.listeners.click) this.listeners.click(); },
    fire(evName) { if (this.listeners[evName]) this.listeners[evName](); },
  };
}
function fakeRoot(map) {
  return { querySelectorAll(sel) { return map[sel] || []; } };
}

test('卡面真办事：改公司预览摆清保证金，点融资买入真扣钱、点融券明说未开通', () => {
  const g = fresh();
  const html = ev(g, 'marginCardHTML()');
  for (const attr of ['data-mg-field="sym"', 'data-mg-field="qty"',
    'data-mg-field="margin"', 'data-mg-buy-preview="1"',
    'data-mg-sell-preview="1"', 'data-mg-buy="1"', 'data-mg-sell="1"',
    'data-mg-short="1"']) {
    expect(html).toContain(attr);
  }
  const symSel = fakeEl({ 'data-mg-field': 'sym' }, SYM);
  const qty = fakeEl({ 'data-mg-field': 'qty' }, '10000');
  const margin = fakeEl({ 'data-mg-field': 'margin' }, '');
  const sellQty = fakeEl({ 'data-mg-field': 'sellQty' }, '');
  const buyPreview = fakeEl({ 'data-mg-buy-preview': '1' });
  const sellPreview = fakeEl({ 'data-mg-sell-preview': '1' });
  const buyBtn = fakeEl({ 'data-mg-buy': '1' });
  const shortBtn = fakeEl({ 'data-mg-short': '1' });
  const root = fakeRoot({
    '[data-mg-field]': [symSel, qty, margin, sellQty],
    '[data-mg-buy-preview]': [buyPreview],
    '[data-mg-sell-preview]': [sellPreview],
    '[data-mg-buy]': [buyBtn],
    '[data-mg-sell]': [],
    '[data-mg-repay]': [],
    '[data-mg-withdraw]': [],
    '[data-mg-short]': [shortBtn],
    '[data-mg-reply]': [],
  });
  let redraws = 0;
  put(g, 'fakeRoot338', root);
  put(g, 'fakeRedraw338', () => { redraws++; });
  ev(g, 'marginBind(fakeRoot338, fakeRedraw338)');
  symSel.fire('change');
  expect(buyPreview.innerHTML).toContain('城配快运');
  expect(buyPreview.innerHTML).toContain('保证金真扣集团现金');
  expect(buyPreview.innerHTML).toContain('平仓线');
  const cash0 = cash(g);
  const q = J(g, `marginQuoteBuy("${SYM}", 10000)`);
  buyBtn.click();
  expect(cash(g)).toBe(cash0 - q.margin);
  expect(view(g).debt).toBe(q.borrow);
  expect(redraws).toBe(1);
  shortBtn.click(); // 融券暂未开通，不造假单
  expect(cash(g)).toBe(cash0 - q.margin);
  expect(view(g).holdingsCount).toBe(1);
  expect(redraws).toBe(2);
});

test('文案只写游戏世界的事：担保线与问询齐全、按钮够大、日期写年月日', () => {
  const g = fresh();
  expect(buy(g, SYM, 60000).ok).toBe(true);
  setDay(g, 215);
  J(g, 'marginTick()'); // 大额买入招来问询函，卡上摆明
  const html = ev(g, 'marginCardHTML()');
  for (const bad of ['引擎', '模型', '状态机', 'LLM', '中台', '工作台皮肤',
    '模型口径', '系数', '封顶', '漏斗', 'AI', 'ROI', '信号函数', '出口', '双计']) {
    expect(html).not.toContain(bad);
  }
  expect(html).not.toMatch(/第\d+天/);
  for (const word of ['融资融券与监管', '信用账户', '保证金', '维持担保比例',
    '预警线', '平仓线', '强行卖股', '融资欠款', '逐日计息', '融券暂未开通',
    '监管问询', '问询函', '合规费用', '浮动盈亏', '不会给集团加现金']) {
    expect(html).toContain(word);
  }
  expect(html).toMatch(/[▲▼]/);
  expect(html).toContain('min-height:44px');
  expect(html).toMatch(/\d{4}年\d{1,2}月\d{1,2}日/);
});
