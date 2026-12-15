/* v2.81 修复组2（门店/会员）回归：A3/A6/A7 + B2/B3/B7/B8。
 * 团餐结算复核门店、装修/设计预检互斥、团餐/店庆记录复算清洗、
 * 积分处置账与会员子表 null/NaN/负数清洗、积分批次回收有界、
 * 店庆/团餐跳天与逐日对齐、档位原型键与 NaN 系数守卫。 */
import { test, expect } from 'vitest';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createGame, ev, put } from './harness.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const SO_SRC = fs.readFileSync(path.join(SB, 'storeops', 'storeops.js'), 'utf8');
const CUST_SRC = fs.readFileSync(path.join(SB, 'customer', 'customers.js'), 'utf8');
const MEMB_SRC = fs.readFileSync(path.join(SB, 'member', 'member.js'), 'utf8');

function J(g, code) { return JSON.parse(ev(g, `JSON.stringify(${code})`)); }
function cash(g) { return ev(g, 'GAME.sel.cash()'); }

/* ---------- 门店侧 ---------- */
function storeGame() {
  const g = createGame();
  runInContext(SO_SRC, g, { filename: 'storeops.js' });
  ev(g, `GAME.state.stores.list = [
    { id: 1, name: '行无疆·上海1店', city: '上海', area: 260, seats: 80,
      health: 88, rating: 4.5, status: '营业中', cert: '齐全', revenue: 6200 },
    { id: 2, name: '行无疆·广州1店', city: '广州', area: 180, seats: 60,
      health: 92, rating: 4.6, status: '营业中', cert: '齐全', revenue: 5800 },
  ];
  GAME.state.sim2.emp3 = { staff: { 1: [{ id: 'e1', satisfaction: 72 }],
    2: [{ id: 'e2', satisfaction: 75 }] } };
  GAME.mut.money.earn(1000000, 'v281注资');`);
  return g;
}
function soAdvance(g, day) { ev(g, `GAME.state.time.day = ${day}; storeOpsDayTick(${day});`); }

test('A3 装修/设计预检与团餐、店庆互斥：订了团餐或办着店庆不能动工', () => {
  const g = storeGame();
  expect(ev(g, "storeBanquetStart(1, 'full').ok")).toBe(true); // 包场日 216
  const cash0 = cash(g);
  const rp = ev(g, 'storeRenoPlan(1)');
  expect(rp.ok).toBe(false); expect(rp.reason).toContain('团餐');
  expect(ev(g, 'storeRenoStart(1).ok')).toBe(false);
  const dp = ev(g, 'storeDesignPlan(1, {})');
  expect(dp.ok).toBe(false); expect(dp.reason).toContain('团餐');
  expect(ev(g, 'storeDesignStart(1, {}).ok')).toBe(false);
  expect(cash(g)).toBe(cash0);
  expect(ev(g, "GAME.state.stores.list[0].status")).toBe('营业中');
  // 店庆办着也不能装修/设计
  expect(ev(g, "storeAnnivStart(2, 'simple').ok")).toBe(true);
  expect(ev(g, 'storeRenoPlan(2).ok')).toBe(false);
  expect(ev(g, 'storeRenoPlan(2).reason')).toContain('店庆');
  expect(ev(g, 'storeDesignPlan(2, {}).ok')).toBe(false);
  // 团餐办完结款后装修放行
  soAdvance(g, 217);
  expect(ev(g, 'storeRenoPlan(1).ok')).toBe(true);
});

test('A3 团餐结算复核：包场日店停业/被移除则取消退备菜钱，不全额到账', () => {
  // 订后停业（绕过预检的关店/整顿）
  const g = storeGame();
  const cash0 = cash(g);
  expect(ev(g, "storeBanquetStart(1, 'full').ok")).toBe(true); // 备菜 6000，款 11280
  ev(g, "GAME.state.stores.list[0].status = '停业整顿'");
  soAdvance(g, 216); soAdvance(g, 217);
  expect(cash(g)).toBe(cash0); // 备菜钱退回、团餐款不到账，净 0
  const hist = J(g, 'GAME.state.storeops.banquet.history');
  expect(hist.length).toBe(1); expect(hist[0].status).toBe('已取消');
  expect(ev(g, 'GAME.state.storeops.banquet.active[1]')).toBeFalsy();
  // 店被移除
  const g2 = storeGame();
  const cash02 = cash(g2);
  expect(ev(g2, "storeBanquetStart(1, 'full').ok")).toBe(true);
  ev(g2, 'GAME.state.stores.list = GAME.state.stores.list.filter(s => s.id !== 1)');
  soAdvance(g2, 244); // 跳天直达结算后
  expect(cash(g2)).toBe(cash02);
  expect(J(g2, 'GAME.state.storeops.banquet.history')[0].status).toBe('已取消');
  // 包场日真办了、次日店才没了：客人已吃完，款照常到账
  const g3 = storeGame();
  const cash03 = cash(g3);
  expect(ev(g3, "storeBanquetStart(1, 'full').ok")).toBe(true);
  soAdvance(g3, 216);
  ev(g3, 'GAME.state.stores.list = GAME.state.stores.list.filter(s => s.id !== 1)');
  soAdvance(g3, 217);
  expect(cash(g3)).toBe(cash03 - 6000 + 11280);
});

test('A6 团餐/店庆在办记录复算清洗：改坏的金额、时长、座位都封顶', () => {
  const g = storeGame();
  const cash0 = cash(g);
  ev(g, `GAME.state.storeops = { seq: 0, log: [], _day: 214, banquet: {
    seq: 1, lastBook: { '1': 214 }, history: [],
    active: { '1': { id: 1, storeId: 1, tier: 'full', status: '已订',
      bookDay: 214, eventDay: 214 + 3650, cost: 0, guests: 999999,
      revenue: 100000000, walkin: 0.82, satApplied: false } } } };`);
  ev(g, 'storeOpsRestore()');
  const rec = J(g, 'GAME.state.storeops.banquet.active[1]');
  expect(rec.eventDay).toBe(216);            // 预订提前期复算
  expect(rec.guests).toBe(60);               // 80 座整店 75%
  expect(rec.revenue).toBe(11280);           // 60 × 188
  expect(rec.cost).toBe(6000);
  soAdvance(g, 217);
  expect(cash(g)).toBe(cash0 + 11280);       // 不是一亿
  // 座位写成 10000：报价按设计上限 160 座封顶
  ev(g, 'GAME.state.stores.list[0].seats = 10000');
  const bp = ev(g, "storeBanquetPlan(1, 'full')");
  // 上一单刚结、冷却中 ok=false，但报价数字仍须封顶
  expect(bp.guests).toBe(120); expect(bp.revenue).toBe(22560); expect(bp.cost).toBe(9000);
  const ap = ev(g, "storeAnnivPlan(1, 'lively')");
  expect(ap.cost).toBe(19000);               // 9000+160×60=18600→取整 19000
  // 店庆 endDay 改坏成十年：清洗回 3 天，过期系数回落、满意度有界
  const g2 = storeGame();
  ev(g2, `GAME.state.storeops = { seq: 0, log: [], _day: 214, anniv: {
    seq: 1, lastStart: { '1': 214 }, history: [],
    active: { '1': { id: 1, storeId: 1, tier: 'lively', status: '办着',
      startDay: 214, endDay: 214 + 3650, cost: 999999999, traffic: 1.08,
      baselineRev: 6200, revSum: 0, revDays: 0, lastRevDay: 214, satThrough: 213 } } } };`);
  ev(g2, 'storeOpsRestore()');
  expect(ev(g2, 'GAME.state.storeops.anniv.active[1].endDay')).toBe(216);
  expect(ev(g2, 'GAME.state.storeops.anniv.active[1].cost')).toBe(14000);
  expect(ev(g2, 'storeOpsTrafficFactor(GAME.state.stores.list[0], 300)')).toBe(1);
  soAdvance(g2, 300);
  expect(ev(g2, 'GAME.state.sim2.emp3.staff[1][0].satisfaction')).toBeGreaterThanOrEqual(69);
  expect(J(g2, 'GAME.state.storeops.anniv.history')[0].doneDay).toBe(217);
});

test('B8 档位原型键 plan 拒绝、残缺档记录不洗出 NaN 系数', () => {
  const g = storeGame();
  for (const tier of ['__proto__', 'constructor', 'toString']) {
    const ap = ev(g, `storeAnnivPlan(1, ${JSON.stringify(tier)})`);
    expect(ap.ok).toBe(false);
    expect(Number.isNaN(ap.cost)).toBe(false);
    const bp = ev(g, `storeBanquetPlan(1, ${JSON.stringify(tier)})`);
    expect(bp.ok).toBe(false);
    expect(Number.isNaN(bp.cost)).toBe(false);
    expect(Number.isNaN(bp.revenue)).toBe(false);
  }
  const cash0 = cash(g);
  expect(ev(g, "storeAnnivStart(1, '__proto__').ok")).toBe(false);
  expect(ev(g, "storeBanquetStart(1, '__proto__').ok")).toBe(false);
  expect(cash(g)).toBe(cash0);
  // 残缺档里 tier 是原型键的 active 记录：清洗丢弃，系数有限
  ev(g, `GAME.state.storeops = { seq: 0, log: [], _day: 214,
    anniv: { seq: 1, lastStart: {}, history: [], active: {
      '1': { storeId: 1, tier: '__proto__', startDay: 214, endDay: 216, traffic: NaN } } },
    banquet: { seq: 1, lastBook: {}, history: [], active: {
      '2': { storeId: 2, tier: 'constructor', bookDay: 214, eventDay: 214, walkin: NaN } } } };`);
  ev(g, 'storeOpsRestore()');
  const f1 = ev(g, 'storeOpsTrafficFactor(GAME.state.stores.list[0], 214)');
  const f2 = ev(g, 'storeOpsTrafficFactor(GAME.state.stores.list[1], 214)');
  expect(Number.isFinite(f1)).toBe(true); expect(f1).toBe(1);
  expect(Number.isFinite(f2)).toBe(true); expect(f2).toBe(1);
  expect(() => soAdvance(g, 220)).not.toThrow();
});

test('B7 店庆/团餐跳天与逐日对齐：doneDay、日志日、revDays、现金、满意度一致', () => {
  const setup = () => {
    const g = storeGame();
    expect(ev(g, "storeAnnivStart(1, 'lively').ok")).toBe(true);   // 214–216
    expect(ev(g, "storeBanquetStart(2, 'full').ok")).toBe(true);   // 包场 216
    return g;
  };
  const daily = setup(); const jump = setup();
  for (let d = 215; d <= 244; d++) soAdvance(daily, d);
  soAdvance(jump, 244);
  const pick = g => J(g, `({
    cash: GAME.sel.cash(),
    sat1: GAME.state.sim2.emp3.staff[1][0].satisfaction,
    sat2: GAME.state.sim2.emp3.staff[2][0].satisfaction,
    annivHist: GAME.state.storeops.anniv.history,
    banquetHist: GAME.state.storeops.banquet.history,
    doneLogs: GAME.state.storeops.log
      .filter(l => l.kind === 'annivDone' || l.kind === 'banquetDone')
      .map(l => ({ kind: l.kind, day: l.day })),
  })`);
  expect(pick(jump)).toEqual(pick(daily));
  expect(pick(jump).annivHist[0].doneDay).toBe(217);
  expect(pick(jump).annivHist[0].revDays).toBe(3);
  expect(pick(jump).banquetHist[0].doneDay).toBe(217);
});

/* ---------- 会员侧 ---------- */
function memberGame() {
  const g = createGame();
  runInContext(CUST_SRC, g, { filename: 'customers.js' });
  ev(g, 'custState()');
  runInContext(MEMB_SRC, g, { filename: 'member.js' });
  ev(g, `GAME.state.stores.list = [
    { id: 1, name: '行无疆·广州1店', city: '广州', health: 88, revenue: 9000, seats: 80 },
    { id: 2, name: '行无疆·客村店', city: '广州', health: 86, revenue: 7000, seats: 60 },
  ];
  GAME.mut.money.earn(10000000, 'v281会员注资');
  memberState(); memberDayTick(membDay());`);
  return g;
}
function membAdvance(g, days) { ev(g, `GAME.state.time.day += ${days}; memberDayTick(membDay());`); }

test('A7 NaN 积分批次不毒化：计划不认、真办拒绝、账目对得上', () => {
  const g = memberGame();
  const cash0 = cash(g);
  ev(g, `(function () { var st = memberState();
    st.pointsLots.push({ day: NaN, points: 1200000, left: 1200000 });
    st.pointsLots.push({ day: membDay() + 100000, points: 5000, left: -500 });
    st.points.issued += 1200000; membPointsSyncLiability(st); })()`);
  const plan = J(g, "membPointsDuePlan('remind')");
  expect(Number.isFinite(plan.points)).toBe(true);
  expect(plan.points).toBe(0);
  expect(J(g, "GAME.mut.member.pointsDuePreview('remind')").ok).toBe(false);
  expect(J(g, "GAME.mut.member.pointsDueRun('remind')").ok).toBe(false);
  expect(cash(g)).toBe(cash0);
  expect(() => membAdvance(g, 3)).not.toThrow();
  expect(ev(g, 'memberState().pointsLots.every(l => isFinite(l.day) && isFinite(l.left) && l.left >= 0)')).toBe(true);
  expect(ev(g, 'membReconcile().ok')).toBe(true);
});

test('A7 积分处置账清洗：负数核销不反增、超大结算封顶、null 活动不冻结日推进', () => {
  const g = memberGame();
  const cash0 = cash(g);
  ev(g, `(function () { var st = memberState(); var day = membDay();
    st.pointsLots.push({ day: day - 700, points: 100000, left: 100000, dueRemindedDay: day });
    st.points.issued += 100000; membPointsSyncLiability(st);
    st.pointsDue.lastDay = NaN; st.pointsDue.seq = NaN;
    st.pointsDue.campaigns = [null, 'junk',
      { id: 'x1', kind: 'remind', state: 'open', startDay: day, settleDay: day + 1,
        points: 100000, holders: 167, returned: 20, spend: 2600,
        redeemPoints: -100000, food: -5, touch: 134,
        repeatPeople: -3, repeatSpend: -100, repeatFood: NaN },
      { id: 'x2', kind: 'repeat', state: 'open', startDay: day, settleDay: day + 1,
        people: 999999999, spend: 50000000, food: 0 }];
  })()`);
  expect(() => membAdvance(g, 3)).not.toThrow();
  expect(ev(g, 'memberState()._day')).toBe(ev(g, 'membDay()'));
  // 负核销不反增积分：批次余量只减不增
  expect(ev(g, 'memberState().pointsLots[0].left')).toBeLessThanOrEqual(100000);
  expect(ev(g, 'memberState().points.redeemed')).toBeGreaterThanOrEqual(0);
  // 现金增量有界：按计划量级封顶（会员总数×回来率×再来率×客单），远不是五千万
  expect(cash(g) - cash0).toBeLessThan(500000);
  expect(Number.isFinite(cash(g))).toBe(true);
  expect(ev(g, 'isFinite(memberState().pointsDue.lastDay) && isFinite(memberState().pointsDue.seq)')).toBe(true);
  expect(ev(g, 'membReconcile().ok')).toBe(true);
  // 后排正常活动仍能结算（日推进没被毒死）
  membAdvance(g, 30);
  expect(ev(g, 'memberState()._day')).toBe(ev(g, 'membDay()'));
});

test('B2 会员子表 null/坏类型/负数清洗：日结不抛错、数值收回、对账自愈', () => {
  const g = memberGame();
  ev(g, `(function () { var st = memberState();
    st.pointsLots = [null, { day: membDay(), points: 1000, left: 1000 }];
    st.points.issued += 1000;
    st.stored.pendingRefunds = [null, { dueDay: membDay() + 1, principal: -50, giftVoid: NaN }];
    st.churnWatch = [null];
    st.calendar = [null, { id: 'c1', planState: '已排期', festDay: NaN, budget: -1 }];
    st.sleep = [null];
    st.recallCampaigns = [null, { id: 'r1', state: 'open', settleDay: membDay() + 1,
      targeted: -1, returned: NaN, spend: 99999999, food: -1, coupon: NaN, rows: [null] }];
    st.pointsDue.campaigns = [null];
    st.log = [null];
    st.total = -5; st.seq = NaN;
    st.concession.totalYuan = NaN; st.concession.monthYuan = -10;
    st.stored.balance = -99999;
  })()`);
  expect(() => { ev(g, 'memberRestore()'); membAdvance(g, 3); }).not.toThrow();
  expect(ev(g, 'memberState()._day')).toBe(ev(g, 'membDay()'));
  expect(ev(g, 'memberState().total')).toBeGreaterThan(0);
  expect(ev(g, 'memberState().stored.balance')).toBeGreaterThanOrEqual(0);
  expect(ev(g, 'isFinite(memberState().concession.totalYuan)')).toBe(true);
  expect(ev(g, 'isFinite(memberState().seq)')).toBe(true);
  expect(ev(g, 'membReconcile().ok')).toBe(true);
  // 整表坏类型
  const g2 = memberGame();
  ev(g2, `memberState().stored = 'corrupt'; memberState().cells = 'corrupt';`);
  expect(() => { ev(g2, 'memberRestore()'); membAdvance(g2, 2); }).not.toThrow();
  expect(ev(g2, 'typeof memberState().stored.balance')).toBe('number');
  expect(ev(g2, 'memberState().total')).toBeGreaterThan(0);
  // 处置活动塞十万条：截断有界、tick 不抛错
  const g3 = memberGame();
  ev(g3, `memberState().pointsDue.campaigns =
    Array.from({ length: 100000 }, (_, i) => ({ id: 'p' + i, kind: 'repeat',
      state: 'open', startDay: membDay(), settleDay: membDay() + 1,
      people: 1, spend: 47, food: 15 }));`);
  expect(() => membAdvance(g3, 2)).not.toThrow();
  expect(ev(g3, 'memberState().pointsDue.campaigns.length')).toBeLessThanOrEqual(24);
});

test('B3 积分批次回收有界：长跑发放+作废后批次不线性膨胀', () => {
  const g = memberGame();
  // 模拟日结发分：每天 12 批、逐日作废，跑 1000 天
  ev(g, `(function () { var st = memberState(); var start = membDay();
    for (var d = 0; d < 1000; d++) {
      for (var i = 0; i < 12; i++) membPointsIssue(100, { day: start + d });
      membPointsExpire(start + d);
    }
    GAME.state.time.day = start + 1000;
  })()`);
  const n = ev(g, 'memberState().pointsLots.length');
  // 只留未作废窗口内的批次（同日合并后约 730 批量级），不是 12000
  expect(n).toBeLessThanOrEqual(1000);
  expect(ev(g, 'memberState().pointsLots.filter(l => l.left > 0).length')).toBeLessThanOrEqual(731);
  expect(ev(g, 'membReconcile().ok')).toBe(true);
  // 超量已作废空批次回收：塞 1500 批过期空批次，作废推进后被修剪
  ev(g, `(function () { var st = memberState();
    for (var i = 0; i < 1500; i++) st.pointsLots.push({ day: membDay() - 800, points: 0, left: 0 });
  })()`);
  ev(g, 'membPointsExpire(membDay())');
  expect(ev(g, 'memberState().pointsLots.length')).toBeLessThanOrEqual(1000);
  expect(ev(g, 'membReconcile().ok')).toBe(true);
});
