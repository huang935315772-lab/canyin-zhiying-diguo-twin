/* twin v3.10 · 会员分层 / 沉睡唤醒 / 生日礼 / 升级礼（sandbox/member/member.js）。
 * 分层只派生（四层合计 = 在册总数）、唤醒与召回共用沉睡池与
 * 45 天批次锁、礼券核销才算回店、活动花费过大事聚合门、积分
 * 快作废只报数不另开通道。加载方式同 v280-member.test.js。 */
import { test, expect } from 'vitest';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createGame, ev } from './harness.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const CUST_SRC = fs.readFileSync(path.join(SB, 'customer', 'customers.js'), 'utf8');
const MEMB_SRC = fs.readFileSync(path.join(SB, 'member', 'member.js'), 'utf8');
function newGame() {
  const g = createGame();
  runInContext(CUST_SRC, g, { filename: 'customers.js' });
  ev(g, 'custState()');
  runInContext(MEMB_SRC, g, { filename: 'member.js' });
  ev(g, 'memberState()');
  return g;
}
function richGame() {
  const g = newGame();
  ev(g, `GAME.state.stores.list = [
    { id: 1, name: '行无疆·广州1店', city: '广州', zone: '珠江新城', kind: '粤菜', health: 88, revenue: 9000, seats: 80 },
    { id: 2, name: '行无疆·客村店', city: '广州', zone: '珠江新城', kind: '快餐', health: 86, revenue: 7000, seats: 60 },
    { id: 3, name: '行无疆·深圳1店', city: '深圳', zone: '海岸城', kind: '粤菜', health: 87, revenue: 8000, seats: 70 }
  ]; GAME.mut.money.earn(10000000, '会员分层深测注资'); memberDayTick(membDay());
  GAME.state.impLog = [];
  GAME.mut.customers.addImpulse = function (s, seg, d, lag, k) { GAME.state.impLog.push({ s: s, seg: seg, d: d, k: k }); };`);
  return g;
}
function J(g, code) { return JSON.parse(ev(g, `JSON.stringify(${code})`)); }
function cash(g) { return ev(g, 'GAME.sel.cash()'); }
function advanceDaily(g, days) {
  for (let i = 0; i < days; i++) ev(g, 'GAME.state.time.day += 1; memberDayTick(membDay());');
}
function advanceFast(g, days) { ev(g, `GAME.state.time.day += ${days}; memberDayTick(membDay());`); }
function snap(g) {
  return J(g, `(function () {
    return { day: membDay(), cash: GAME.sel.cash(), imp: GAME.state.impLog, member: memberState() };
  })()`);
}
function layerOf(g, key) {
  return J(g, 'membLayerView()').layers.filter(l => l.key === key)[0];
}

test('开局零变化：看分层不改现金与人数，四层合计恒等于在册总数', () => {
  const g = newGame();
  const before = snap(g);
  const view = J(g, 'membLayerView()');
  J(g, 'membWakePlan("mid")'); J(g, 'membGiftPlan("birthday")'); J(g, 'membGiftPlan("upgrade")');
  expect(snap(g)).toEqual(before);
  expect(view.layers.map(l => l.key)).toEqual(['new', 'regular', 'high', 'sleep']);
  expect(view.layers.reduce((n, l) => n + l.people, 0)).toBe(view.total);
  expect(view.total).toBe(ev(g, 'membTotal()'));
  // 沉睡层 = 沉睡池能请的 + 半年多没来的，与既有沉睡口径同一份
  const bands = J(g, 'membSleepBands()');
  expect(layerOf(g, 'sleep').people).toBe(bands.recallable + bands.lost);
  expect(view.recallable).toBe(bands.recallable);
  // 高价值 = 活跃金卡黑金，不超过金卡黑金在册
  const byTier = J(g, 'membByTier()');
  expect(layerOf(g, 'high').people).toBeLessThanOrEqual(byTier.gold + byTier.black);
  expect(layerOf(g, 'high').people).toBeGreaterThan(0);
  expect(layerOf(g, 'new').people).toBeGreaterThan(0);
  expect(ev(g, 'membReconcile().ok')).toBe(true);
});

test('分层演算：新入会进新客层、满 30 天转常客；成长池推高高价值人均花销', () => {
  const g = richGame();
  const new0 = layerOf(g, 'new').people;
  const total0 = ev(g, 'membTotal()');
  ev(g, 'membEnroll(500, "office", "normal")');
  expect(ev(g, 'membTotal()')).toBe(total0 + 500);
  expect(layerOf(g, 'new').people).toBe(new0 + 500);
  expect(J(g, 'membLayerView()').layers.reduce((n, l) => n + l.people, 0)).toBe(total0 + 500);
  // 人均花销认成长池（实付口径）：金卡黑金成长池抬高，高价值人均跟着涨
  ev(g, `MEMB_SEGS.forEach(function (sg) {
    membCell(memberState(), sg, 'gold').growth12 = membCell(memberState(), sg, 'gold').n * 9000;
    membCell(memberState(), sg, 'black').growth12 = membCell(memberState(), sg, 'black').n * 24000;
  });`);
  const high = layerOf(g, 'high');
  expect(high.avgSpend12).toBeGreaterThan(8000);
  expect(high.estVisitsYear).toBeGreaterThan(50);
  // 31 天后种子估数与这批新入会都满 30 天，新客层只认近一月入会账
  advanceDaily(g, 31);
  expect(layerOf(g, 'new').people).toBe(0);
  expect(J(g, 'membLayerView()').layers.reduce((n, l) => n + l.people, 0)).toBe(ev(g, 'membTotal()'));
});

test('唤醒：券越大回来越多、睡得越久回来越少；招呼费真扣，核销才算回店', () => {
  const g = richGame();
  const small = J(g, 'membWakePlan("small")');
  const mid = J(g, 'membWakePlan("mid")');
  const big = J(g, 'membWakePlan("big")');
  expect(small.targeted).toBe(mid.targeted);
  expect(small.returned).toBeLessThan(mid.returned);
  expect(mid.returned).toBeLessThan(big.returned);
  expect(big.coupon).toBeGreaterThan(mid.coupon);
  // 睡得越久越难请：同一批人睡时拉满，预计回来变少
  const g2 = richGame();
  ev(g2, 'memberState().sleep.forEach(function (b) { b.sleepDays = 180; });');
  expect(J(g2, 'membWakePlan("mid")').returned).toBeLessThan(mid.returned);

  const cash0 = cash(g);
  const total0 = ev(g, 'membTotal()');
  const r = J(g, 'GAME.mut.member.wakeStart("mid", {})');
  expect(r.ok).toBe(true);
  expect(cash(g)).toBe(cash0 - r.plan.touch); // 招呼费先真扣，券钱还没出
  // 同一批人不重复找：召回计划与唤醒行次批次不重叠
  const wakeBatches = new Set(r.plan.rows.map(x => x.batchId));
  const recallRows = J(g, 'membRecallPlan("all")').rows;
  expect(recallRows.every(x => !wakeBatches.has(x.batchId))).toBe(true);
  advanceDaily(g, 14);
  const camp = J(g, 'memberState().layer.campaigns[0]');
  expect(camp.state).toBe('settled');
  expect(camp.actualReturned).toBeGreaterThan(0);
  expect(camp.actualReturned).toBeLessThanOrEqual(camp.returned);
  const totals = J(g, 'memberState().layer.totals');
  expect(totals.issued).toBe(camp.targeted);
  expect(totals.redeemed).toBe(camp.actualReturned); // 核销才算回店
  expect(totals.expiredCoupons).toBe(camp.targeted - camp.actualReturned);
  expect(totals.coupon).toBe(camp.actualCoupon); // 券钱只按真回来的人
  expect(totals.netCash).toBe(totals.spend - totals.cost - totals.coupon - totals.food);
  expect(ev(g, 'membTotal()')).toBe(total0); // 唤醒不虚增会员数
  expect(ev(g, 'membReconcile().ok')).toBe(true);
});

test('唤醒防双计：结算前人已被请走，池子空了就没人可核销、不记消费', () => {
  const g = richGame();
  expect(J(g, 'GAME.mut.member.wakeStart("big", {})').ok).toBe(true);
  advanceDaily(g, 13);
  // 结算前夜这批人已被别的活动请走（池子抽空），核销按池里剩下的人封顶
  ev(g, 'memberState().sleep.forEach(function (b) { b.count = 0; });');
  advanceDaily(g, 1);
  const camp = J(g, 'memberState().layer.campaigns[0]');
  expect(camp.actualReturned).toBe(0);
  expect(camp.actualSpend).toBe(0);
  expect(camp.actualCoupon).toBe(0);
  const totals = J(g, 'memberState().layer.totals');
  expect(totals.spend).toBe(0);
  expect(totals.expiredCoupons).toBe(camp.targeted);
});

test('生日礼：未来一周寿星发券、核销结算；歇期内拒绝零副作用；自招呼规矩不重复发', () => {
  const g = richGame();
  const plan = J(g, 'membGiftPlan("birthday")');
  expect(plan.targeted).toBeGreaterThan(0);
  expect(plan.returned).toBeGreaterThan(0);
  const cash0 = cash(g);
  const r = J(g, 'GAME.mut.member.giftStart("birthday", {})');
  expect(r.ok).toBe(true);
  expect(cash(g)).toBe(cash0 - r.plan.touch);
  // 歇期内再发：拒绝且现金/状态零变化
  const before = snap(g);
  const again = J(g, 'GAME.mut.member.giftStart("birthday", {})');
  expect(again.ok).toBe(false);
  expect(snap(g)).toEqual(before);
  advanceDaily(g, 14);
  const camp = J(g, 'memberState().layer.campaigns[0]');
  expect(camp.state).toBe('settled');
  expect(camp.actualReturned).toBe(plan.returned);
  expect(camp.actualCoupon).toBe(plan.coupon);
  expect(ev(g, 'membReconcile().ok')).toBe(true);
  // 各等级都定下生日自招呼规矩：这边不再重复发
  const g2 = richGame();
  ev(g2, `MEMB_TIERS.forEach(function (t) {
    var rule = memberState().deep.auto.rules[t];
    rule.enabled = true; rule.trigger = 'birthday';
  });`);
  const pre = J(g2, 'GAME.mut.member.giftPreview("birthday")');
  expect(pre.ok).toBe(false);
  expect(pre.plan.excludedTiers.length).toBe(4);
});

test('升级礼：待发不足不发；刚升上来的人记待发、发券清账、核销结算', () => {
  const g = richGame();
  expect(J(g, 'GAME.mut.member.giftPreview("upgrade")').ok).toBe(false);
  ev(g, 'membTierMove("office", "normal", "silver", 100)');
  expect(J(g, 'membLayerView()').pendingUpgrade.silver).toBe(100);
  const r = J(g, 'GAME.mut.member.giftStart("upgrade", {})');
  expect(r.ok).toBe(true);
  expect(r.plan.targeted).toBe(100);
  expect(r.plan.returned).toBe(35); // 银卡升级礼核销 35%
  expect(J(g, 'membLayerView()').pendingUpgrade.total).toBe(0);
  advanceDaily(g, 14);
  const camp = J(g, 'memberState().layer.campaigns[0]');
  expect(camp.actualReturned).toBe(35);
  expect(camp.actualCoupon).toBe(35 * 15);
  expect(ev(g, 'membReconcile().ok')).toBe(true);
});

test('大事聚合门：花费满 ¥10,000 被拦零副作用，老板亲手确认后才办', () => {
  const g = richGame();
  // 沉睡池放大到大券一期花费过万（批次人数仍不超该格在册）
  ev(g, `memberState().sleep.forEach(function (b) {
    var cell = membCell(memberState(), b.seg, b.tier);
    b.count = Math.min(cell.n - b.lost, b.count * 4);
  });`);
  const plan = J(g, 'membWakePlan("big")');
  expect(plan.gateCost).toBeGreaterThanOrEqual(10000);
  ev(g, `GAME.state.gateCalls = [];
  governanceMajorExecuteGate = function (kind, cost, opts) {
    GAME.state.gateCalls.push({ kind: kind, cost: cost, confirmed: !!(opts && opts.founderConfirmed) });
    if (cost >= 10000 && !(opts && opts.founderConfirmed)) {
      return { ok: false, needFounderConfirm: true, founderMustDecide: true,
        blockedBy: ['founder'], majorKind: kind, amountYuan: cost,
        reason: '这件大事须你亲手拍板' };
    }
    return null;
  };`);
  const before = snap(g);
  const blocked = J(g, 'GAME.mut.member.wakeStart("big", {})');
  expect(blocked.ok).toBe(false);
  expect(blocked.needFounderConfirm).toBe(true);
  expect(blocked.cost).toBe(plan.gateCost);
  expect(snap(g)).toEqual(before); // 被拦一分不动、什么都不改
  const r = J(g, 'GAME.mut.member.wakeStart("big", { founderConfirmed: true })');
  expect(r.ok).toBe(true);
  const calls = J(g, 'GAME.state.gateCalls');
  expect(calls.length).toBe(2);
  expect(calls.every(c => c.kind === 'invest' && c.cost === plan.gateCost)).toBe(true);
});

test('拒绝零副作用：坏券面/坏礼种/现金不够都不动账，原型键不中招', () => {
  const g = richGame();
  const before = snap(g);
  expect(J(g, 'GAME.mut.member.wakeStart("__proto__", {})').ok).toBe(false);
  expect(J(g, 'GAME.mut.member.wakeStart("constructor", {})').ok).toBe(false);
  expect(J(g, 'GAME.mut.member.giftStart("__proto__", {})').ok).toBe(false);
  expect(snap(g)).toEqual(before);
  expect(ev(g, '({}).polluted')).toBeUndefined();
  const g2 = richGame();
  ev(g2, 'GAME.mut.money.spend(GAME.sel.cash() - 100, "深测抽走现金")');
  const before2 = snap(g2);
  expect(J(g2, 'GAME.mut.member.wakeStart("mid", {})').ok).toBe(false);
  expect(J(g2, 'GAME.mut.member.giftStart("birthday", {})').ok).toBe(false);
  expect(snap(g2)).toEqual(before2);
  expect(before.member.total).toBeGreaterThan(0);
});

test('坏数据清洗：原型键/天文数/负数收回界内，分层合计与对账不破', () => {
  const g = richGame();
  ev(g, `memberState().layer = JSON.parse(JSON.stringify({
    seq: 'x', wakeLastDay: null,
    newLots: [null, { day: 'x', n: 5 }, { day: membDay(), n: 1e12 }],
    upgradePending: { silver: 1e12, gold: -5, black: 'x' },
    campaigns: [null, { id: 'bad-1', kind: 'wake', state: 'open', startDay: membDay(),
      settleDay: membDay() + 999, targeted: 1e9, returned: 1e9, touch: 1e9,
      couponKey: '__proto__',
      rows: [{ seg: 'office', tier: 'gold', targeted: 1e9, returned: 1e9, couponEach: 1e6, spend: 1e12 },
             { seg: '__proto__', tier: 'gold', targeted: 10, returned: 10 }] },
      { kind: '__proto__', startDay: 1, settleDay: 2 }],
    totals: { runs: -1, spend: null, cost: 1e12, issued: 3, redeemed: 1, expiredCoupons: 1 },
    '__proto__': { polluted: true }
  }));`);
  const view = J(g, 'membLayerView()');
  expect(view.layers.reduce((n, l) => n + l.people, 0)).toBe(view.total);
  expect(view.pendingUpgrade.silver).toBeLessThanOrEqual(view.total);
  expect(view.pendingUpgrade.gold).toBe(0);
  const camp = J(g, 'memberState().layer.campaigns[0]');
  expect(camp.targeted).toBeLessThanOrEqual(3000);
  expect(camp.settleDay - camp.startDay).toBeLessThanOrEqual(14);
  expect(camp.couponKey).toBe('mid');
  expect(camp.rows.length).toBe(1);
  expect(camp.rows[0].couponEach).toBeLessThanOrEqual(60);
  expect(ev(g, '({}).polluted')).toBeUndefined();
  advanceDaily(g, 20); // 坏活动到期结算不抛错、不直变现金
  expect(ev(g, 'membReconcile().ok')).toBe(true);
});

test('积分到期不双计：分层卡只报数，提醒与作废仍走既有积分账一处', () => {
  const g = richGame();
  ev(g, 'membPointsIssue(120000, {});');
  ev(g, 'memberState().pointsLots[memberState().pointsLots.length - 1].day = membDay() - 700;');
  const ptsBefore = J(g, 'memberState().points');
  const view = J(g, 'membLayerView()');
  expect(view.pointsDue.points).toBe(120000);
  expect(view.pointsDue.minDaysLeft).toBe(30);
  expect(J(g, 'memberState().points')).toEqual(ptsBefore); // 看一眼不动积分账
  const layerTotals0 = J(g, 'memberState().layer.totals');
  expect(J(g, 'GAME.mut.member.pointsDueRun("remind")').ok).toBe(true);
  advanceDaily(g, 40); // 提醒结算 + 剩余积分到期作废
  const pts = J(g, 'memberState().points');
  expect(pts.redeemed).toBeGreaterThan(0); // 提醒回来的人用掉了一部分
  expect(pts.expired).toBeGreaterThan(0); // 没回来的那部分到期作废
  // 原来那批分一分不剩（用掉 + 作废），剩下的未用分是回来消费新攒的
  expect(ev(g, `memberState().pointsLots.filter(function (l) {
    return membDay() - l.day >= MEMB_PARAMS.pointsExpireDays && l.left > 0;
  }).length`)).toBe(0);
  // 积分处置不进唤醒礼券账，两本账不双计
  expect(J(g, 'memberState().layer.totals')).toEqual(layerTotals0);
  expect(ev(g, 'membReconcile().ok')).toBe(true);
});

test('快进与逐日一致：唤醒/生日礼/升级礼结算与新客账过期逐位相同', () => {
  const setup = () => {
    const g = richGame();
    ev(g, 'membTierMove("office", "normal", "gold", 200)');
    expect(J(g, 'GAME.mut.member.wakeStart("big", {})').ok).toBe(true);
    expect(J(g, 'GAME.mut.member.giftStart("birthday", {})').ok).toBe(true);
    expect(J(g, 'GAME.mut.member.giftStart("upgrade", {})').ok).toBe(true);
    return g;
  };
  const daily = setup(); const fast = setup();
  advanceDaily(daily, 40);
  advanceFast(fast, 40);
  expect(snap(fast)).toEqual(snap(daily));
  const camps = J(fast, 'memberState().layer.campaigns');
  expect(camps.every(c => c.state === 'settled')).toBe(true);
  expect(ev(fast, 'membReconcile().ok')).toBe(true);
});

test('界面：会员近况卡四拨人齐全、动作卡人数成本回店齐全，文案无实现词', () => {
  const g = richGame();
  ev(g, `GAME.state.uiHtml = '';
  memberCenterHome({ innerHTML: '', querySelectorAll: function () { return []; },
    set innerHTML(v) { GAME.state.uiHtml = v; }, get innerHTML() { return GAME.state.uiHtml; } }, null, null);`);
  const html = ev(g, 'GAME.state.uiHtml');
  const card = html.slice(html.indexOf('会员近况'), html.indexOf('分等级招呼老会员'));
  expect(card.length).toBeGreaterThan(0);
  ['新客', '常客', '高价值', '沉睡', '唤醒沉睡会员', '给寿星发生日礼', '给刚升级的会员发礼']
    .forEach(t => expect(card).toContain(t));
  expect(card).toContain('预计');
  expect(card).toContain('回来核销');
  ['引擎', '模型', '状态机', '工作台', '口径', 'LLM'].forEach(w => expect(card).not.toContain(w));
  // 确认框日期用年月日、不用裸第X天
  const confirm = ev(g, 'membWakeConfirmText("mid")') + ev(g, 'membGiftConfirmText("birthday")');
  expect(confirm).toMatch(/\d{4}年\d{1,2}月\d{1,2}日/);
  expect(confirm).not.toMatch(/第\s*\d+\s*天/);
});
