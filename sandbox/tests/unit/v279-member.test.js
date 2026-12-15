/* twin v2.79 · 会员积分作废多日快进与逐日口径统一（sandbox/member/member.js）。
 * 快进多日时积分须在各自到期那天作废（不是一跳过去就全作废），
 * 作废日志落在实际到期日；提醒回来用分的结算赶在作废前一天结、
 * 扣分封顶实际剩余；延期过的分跨过原作废日不作废。
 * 加载方式同 v278-member.test.js。 */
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
  ]; GAME.mut.money.earn(10000000, '积分作废快进深测注资'); memberDayTick(membDay());
  GAME.state.impLog = [];
  GAME.mut.customers.addImpulse = function (s, seg, d, lag, k) { GAME.state.impLog.push({ s: s, seg: seg, d: d, k: k }); };`);
  return g;
}
function J(g, code) { return JSON.parse(ev(g, `JSON.stringify(${code})`)); }
function cash(g) { return ev(g, 'GAME.sel.cash()'); }
/* 逐日推进：一天一天走，每天都结一次日账。 */
function advanceDaily(g, days) {
  for (let i = 0; i < days; i++) ev(g, 'GAME.state.time.day += 1; memberDayTick(membDay());');
}
/* 一次快进：日子一跳过去，只结一次日账（内部应逐日补跑）。 */
function advanceFast(g, days) { ev(g, `GAME.state.time.day += ${days}; memberDayTick(membDay());`); }
/* 造一批 daysLeft 天后作废的积分；再可附一批还早的分。 */
function seedDue(g, points, daysLeft, youngPoints) {
  ev(g, `(function () {
    var st = memberState();
    st.pointsLots.push({ day: membDay() - (MEMB_PARAMS.pointsExpireDays - ${daysLeft}), points: ${points}, left: ${points} });
    st.points.issued += ${points};
    ${youngPoints ? `st.pointsLots.push({ day: membDay(), points: ${youngPoints}, left: ${youngPoints} }); st.points.issued += ${youngPoints};` : ''}
    membPointsSyncLiability(st);
  })()`);
}
/* 积分账快照：总额、负债、每批余量与发放日、让利月账、处置账、相关日志。 */
function pointsSnap(g) {
  return J(g, `(function () {
    var st = memberState();
    return {
      day: membDay(), cash: GAME.sel.cash(),
      points: st.points,
      lots: st.pointsLots.map(function (l) { return { day: l.day, left: l.left, reminded: l.dueRemindedDay || 0, extended: !!l.dueExtended }; }),
      concession: { monthKey: st.concession.monthKey, monthYuan: st.concession.monthYuan, totalYuan: st.concession.totalYuan },
      dueTotals: st.pointsDue.totals,
      dueCamps: st.pointsDue.campaigns.map(function (c) { return { kind: c.kind, state: c.state, settleDay: c.settleDay, settledDay: c.settledDay || 0, redeemedPoints: c.redeemedPoints || 0 }; }),
      logs: st.log.filter(function (x) { return x.kind === '积分过期' || x.kind === '会员回来用积分' || x.kind === '会员又来了一趟'; })
    };
  })()`);
}

test('都不办照旧作废：逐日与一次快进同天数，作废总额/负债/批次余量逐位一致，日志落在各自到期日', () => {
  const setup = () => {
    const g = richGame();
    seedDue(g, 300000, 5);          // 5 天后作废
    seedDue(g, 200000, 12, 500000); // 12 天后作废 + 一批还早的分
    return g;
  };
  const daily = setup(); const fast = setup();
  const startDay = ev(fast, 'membDay()');
  const cash0 = cash(fast);
  advanceDaily(daily, 20);
  advanceFast(fast, 20);
  const a = pointsSnap(daily), b = pointsSnap(fast);
  expect(b).toEqual(a);
  expect(b.points.expired).toBe(500000); // 都不办，作废总额与从前一致
  expect(b.points.liabilityYuan).toBe(5000);
  expect(b.lots.map(l => l.left)).toEqual([0, 0, 500000]);
  expect(b.cash).toBe(cash0); // 开局零变化：没办处置就不花钱
  // 两批分各在到期那天作废、各记一条，不是快进终点一天全记完
  expect(b.logs).toEqual([
    { day: startDay + 5, kind: '积分过期', note: '有 300,000 积分放满两年没用，已失效' },
    { day: startDay + 12, kind: '积分过期', note: '有 200,000 积分放满两年没用，已失效' },
  ]);
  expect(ev(fast, 'membReconcile().ok')).toBe(true);
});

test('提醒结算在快进区间内按结算日结：赶在作废前用掉、扣分封顶实际剩余、与逐日一致', () => {
  const setup = () => {
    const g = richGame();
    seedDue(g, 1200000, 10, 500000); // 10 天后作废，提醒后第 9 天回来结账
    expect(J(g, 'GAME.mut.member.pointsDueRun("remind")').ok).toBe(true);
    return g;
  };
  const daily = setup(); const fast = setup();
  const startDay = ev(fast, 'membDay()');
  advanceDaily(daily, 40); // 跨过结算日、作废日与三周后再来一趟，且跨月
  advanceFast(fast, 40);
  const a = pointsSnap(daily), b = pointsSnap(fast);
  expect(b).toEqual(a);
  // 回来的人真用掉了分（没被提前作废吃掉），没用掉的到日子作废，不双计
  expect(b.points.redeemed).toBeGreaterThan(0);
  expect(b.points.redeemed + b.points.expired).toBe(1200000);
  expect(b.dueTotals.redeemedPoints).toBe(b.points.redeemed);
  expect(b.dueCamps[0]).toMatchObject({ kind: 'remind', state: 'settled', settleDay: startDay + 9, settledDay: startDay + 9 });
  expect(b.dueCamps[1]).toMatchObject({ kind: 'repeat', state: 'settled', settledDay: startDay + 30 });
  // 结算与作废日志都落在事情真正发生的那天
  expect(b.logs.map(x => [x.day, x.kind])).toEqual([
    [startDay + 9, '会员回来用积分'],
    [startDay + 10, '积分过期'],
    [startDay + 30, '会员又来了一趟'],
  ]);
  expect(ev(fast, 'membReconcile().ok')).toBe(true);
});

test('延期过的批次：快进跨过原作废日不作废，到新日子才作废且日志落对天', () => {
  const setup = () => {
    const g = richGame();
    seedDue(g, 1200000, 30);
    expect(J(g, 'GAME.mut.member.pointsDueRun("extend")').ok).toBe(true);
    return g;
  };
  const daily = setup(); const fast = setup();
  const startDay = ev(fast, 'membDay()');
  advanceDaily(daily, 60); // 原作废日（+30）已过，延期后还早
  advanceFast(fast, 60);
  expect(pointsSnap(fast)).toEqual(pointsSnap(daily));
  expect(ev(fast, 'memberState().points.expired')).toBe(0);
  expect(ev(fast, 'memberState().pointsLots[0].left')).toBe(1200000);
  advanceDaily(daily, 65); // 一共 125 天，跨过延期后的作废日（+120）
  advanceFast(fast, 65);
  const a = pointsSnap(daily), b = pointsSnap(fast);
  expect(b).toEqual(a);
  expect(b.points.expired).toBe(1200000);
  expect(b.logs).toEqual([
    { day: startDay + 120, kind: '积分过期', note: '有 1,200,000 积分放满两年没用，已失效' },
  ]);
  expect(ev(fast, 'membReconcile().ok')).toBe(true);
});

test('外部直接调用照旧：不传日子按今天作废，传日子按那天算', () => {
  const g = richGame();
  seedDue(g, 800000, 0, 500000); // 一批今天到期、一批还早
  const today = ev(g, 'membDay()');
  expect(ev(g, 'membPointsExpire(membDay() - 1)')).toBe(0); // 昨天还没到期
  expect(ev(g, 'memberState().points.expired')).toBe(0);
  expect(ev(g, 'GAME.mut.member.pointsExpire()')).toBe(800000); // 无参兼容旧调用
  expect(ev(g, 'memberState().points.expired')).toBe(800000);
  expect(ev(g, 'memberState().pointsLots[1].left')).toBe(500000);
  const logs = pointsSnap(g).logs;
  expect(logs).toEqual([
    { day: today, kind: '积分过期', note: '有 800,000 积分放满两年没用，已失效' },
  ]);
  expect(ev(g, 'membReconcile().ok')).toBe(true);
});
