/* twin v2.80 · 会员逐日结算快进与逐日口径统一（sandbox/member/member.js）。
 * v2.79 只统一了积分作废；本版把召回 / 流失工单 / 节日活动 / 高峰留座 /
 * 会员深化（分等级招呼、会员群日常、会员日、认真请老会员）/ 升降级 /
 * 日结推导储值流水等逐日结算一并统一：多日快进时每件事在它真正发生
 * 的那天结账——新发积分批次日、让利月份、日志天数都落结算日，
 * 与一天一天推进逐位一致（整份会员状态 + 现金 + 口碑落笔顺序全对）。
 * 加载方式同 v279-member.test.js。 */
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
  ]; GAME.mut.money.earn(10000000, '会员快进统一深测注资'); memberDayTick(membDay());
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
/* 整份会员状态 + 现金 + 口碑落笔（顺序与数值）：快进与逐日须逐位一致 */
function snap(g) {
  return J(g, `(function () {
    return { day: membDay(), cash: GAME.sel.cash(), imp: GAME.state.impLog, member: memberState() };
  })()`);
}
function logsOf(g, kind) {
  return J(g, `memberState().log.filter(function (x) { return x.kind === ${JSON.stringify(kind)}; })`);
}
function lotDays(g) { return J(g, 'memberState().pointsLots.map(function (l) { return l.day; })'); }

test('召回结算落结算日：批次日/让利月份/日志日不落快进终点，与逐日一致', () => {
  const setup = () => {
    const g = richGame();
    expect(J(g, 'GAME.mut.member.recallStart("gold")').ok).toBe(true);
    return g;
  };
  const daily = setup(); const fast = setup();
  const startDay = ev(fast, 'membDay()');
  advanceDaily(daily, 40); // 召回第 14 天结算，跨月到下个月
  advanceFast(fast, 40);
  expect(snap(fast)).toEqual(snap(daily));
  // 回店消费新发的积分批次日 = 结算那天，不是快进终点
  expect(lotDays(fast).length).toBeGreaterThan(0);
  expect(lotDays(fast).every(d => d === startDay + 14)).toBe(true);
  expect(logsOf(fast, '老会员回来').map(x => x.day)).toEqual([startDay + 14]);
  // 让利记在结算那个月（12 月），不被快进终点的月份吞掉
  expect(J(fast, 'memberState().concession')).toMatchObject({ monthKey: '2026-12' });
  expect(ev(fast, 'membReconcile().ok')).toBe(true);
});

test('流失工单结算与过期落各自日子：批次日/日志日/工单状态与逐日一致', () => {
  const setup = () => {
    const g = richGame();
    const tid = ev(g, 'membChurnTickets()[0].id');
    expect(J(g, `GAME.mut.member.churnTask(${JSON.stringify(tid)}, "coupon")`).ok).toBe(true);
    return g;
  };
  const daily = setup(); const fast = setup();
  const startDay = ev(fast, 'membDay()');
  advanceDaily(daily, 40); // 派单第 7 天结算；没人派的单宽限期后逐张过期
  advanceFast(fast, 40);
  expect(snap(fast)).toEqual(snap(daily));
  const settled = J(fast, 'memberState().churnWatch.filter(function (t) { return t.dispatchDay != null; })');
  expect(settled.length).toBe(1);
  expect(settled[0].settledDay).toBe(startDay + 7);
  expect(lotDays(fast).every(d => d === startDay + 7)).toBe(true);
  const settleLogs = logsOf(fast, '回访老会员').filter(x => x.note.includes('招呼完了'));
  expect(settleLogs.map(x => x.day)).toEqual([startDay + 7]);
  // 过期工单的日志落在各自过期日，不全挤在终点日
  const expireLogs = logsOf(fast, '回访老会员').filter(x => x.note.includes('又没人招呼'));
  expect(expireLogs.length).toBeGreaterThan(0);
  expect(expireLogs.every(x => x.day < startDay + 40)).toBe(true);
  expect(ev(fast, 'membReconcile().ok')).toBe(true);
});

test('高峰留座逐日结账：每天的积分批次各落各天、让利月账只算当月，与逐日一致', () => {
  const setup = () => {
    const g = richGame();
    expect(J(g, 'GAME.mut.member.seatSet(1, "some")').ok).toBe(true);
    expect(J(g, 'GAME.mut.member.seatSet(3, "few")').ok).toBe(true);
    return g;
  };
  const daily = setup(); const fast = setup();
  const startDay = ev(fast, 'membDay()');
  advanceDaily(daily, 40); // 跨月：12 月与 1 月的留座账各归各月
  advanceFast(fast, 40);
  expect(snap(fast)).toEqual(snap(daily));
  const days = [...new Set(lotDays(fast))].sort((a, b) => a - b);
  expect(days).toEqual(Array.from({ length: 40 }, (_, i) => startDay + 1 + i));
  expect(J(fast, 'memberState().concession.monthKey')).toBe('2027-1');
  expect(J(fast, 'memberState().exclusive.byStore["1"].days')).toBe(40);
  expect(ev(fast, 'membReconcile().ok')).toBe(true);
});

test('会员深化四件事：招呼/群日常/会员日/认真请老会员各落各天，与逐日一致', () => {
  const setup = () => {
    const g = richGame();
    expect(J(g, 'GAME.mut.member.autoSet("gold", { enabled: true, trigger: "quiet", freqDays: 7, budgetCap: 20000 })').ok).toBe(true);
    expect(J(g, 'GAME.mut.member.autoSet("silver", { enabled: true, trigger: "regular", freqDays: 5, budgetCap: 20000 })').ok).toBe(true);
    expect(J(g, 'GAME.mut.member.privGroupCreate("store:1")').ok).toBe(true);
    expect(J(g, 'GAME.mut.member.memberDaySet({ enabled: true, dayOfMonth: 18, extraDiscount: 0.1, doublePoints: true })').ok).toBe(true);
    expect(J(g, 'GAME.mut.member.winbackStart({ budget: 15000, channel: "call", tone: "gift" })').ok).toBe(true);
    return g;
  };
  const daily = setup(); const fast = setup();
  const startDay = ev(fast, 'membDay()');
  advanceDaily(daily, 40); // 会员日 12 月 18 日、认真请第 14 天结账、招呼多轮、群天天结
  advanceFast(fast, 40);
  expect(snap(fast)).toEqual(snap(daily));
  // 会员日账与日志落在 12 月 18 日那天（startDay = 12 月 3 日）
  const mdHist = J(fast, 'memberState().deep.memberDay.history');
  expect(mdHist.length).toBe(1);
  expect(mdHist[0].day).toBe(startDay + 15);
  expect(logsOf(fast, '会员日').filter(x => x.note.includes('办完了')).map(x => x.day)).toEqual([startDay + 15]);
  // 认真请老会员第 14 天结账，日志落那天
  expect(J(fast, 'memberState().deep.winback.campaigns[0].settledDay')).toBe(startDay + 14);
  expect(logsOf(fast, '请老会员回来').filter(x => x.note.includes('真回来了')).map(x => x.day)).toEqual([startDay + 14]);
  // 分等级招呼多轮日志各落各天，不挤终点
  const autoLogs = logsOf(fast, '会员招呼');
  expect(autoLogs.length).toBeGreaterThan(1);
  expect(autoLogs.every(x => x.day < startDay + 40)).toBe(true);
  // 群日常与招呼新发的积分批次散布在各天
  const days = new Set(lotDays(fast));
  expect(days.size).toBeGreaterThan(20);
  expect(ev(fast, 'membReconcile().ok')).toBe(true);
});

test('节日活动到期结算落节日那天：批次日/让利月份/日志日与逐日一致', () => {
  const setup = () => {
    const g = richGame();
    expect(J(g, 'GAME.mut.member.calendarPlan("newyeargoods-2026", "standard")').ok).toBe(true);
    return g;
  };
  const daily = setup(); const fast = setup();
  const startDay = ev(fast, 'membDay()');
  const festDay = ev(fast, 'memberState().calendar[0].festDay');
  advanceDaily(daily, 30); // 年货节 12 月 20 日结算，终点已跨到 1 月
  advanceFast(fast, 30);
  expect(snap(fast)).toEqual(snap(daily));
  expect(festDay).toBe(startDay + 17);
  expect(lotDays(fast).every(d => d === festDay)).toBe(true);
  expect(logsOf(fast, '节日活动').filter(x => x.note.includes('办完了')).map(x => x.day)).toEqual([festDay]);
  expect(J(fast, 'memberState().concession.monthKey')).toBe('2026-12');
  expect(ev(fast, 'membReconcile().ok')).toBe(true);
});

test('升降级与日结推导流水落发生日；什么都不办快进零花钱', () => {
  const setup = () => {
    const g = richGame();
    // 一批注册会员成长攒够升银卡：下一天日结就迁人，日志应落那天
    ev(g, `(function () {
      var st = memberState(); var c = membCell(st, 'office', 'normal');
      c.growth12 = c.n * 4000;
      if (typeof SIM !== 'undefined') SIM.lastSettle = { day: membDay() + 8, rev: 200000 };
    })()`);
    return g;
  };
  const daily = setup(); const fast = setup();
  const startDay = ev(fast, 'membDay()');
  advanceDaily(daily, 10); // 第 9 天按昨日营收推导会员消费与储值流水
  advanceFast(fast, 10);
  expect(snap(fast)).toEqual(snap(daily));
  expect(logsOf(fast, '升降级').map(x => x.day)).toEqual([startDay + 1]);
  // 推导消费的积分批次落推导那天；储值日流水在终点日已翻篇归零
  expect(lotDays(fast).every(d => d === startDay + 9)).toBe(true);
  expect(J(fast, 'memberState().stored.dayFlow')).toMatchObject({ day: startDay + 10, consumed: 0 });
  expect(ev(fast, 'membReconcile().ok')).toBe(true);

  // 开局零变化：什么都不办，快进不花一分钱、与逐日一致
  const d2 = richGame(); const f2 = richGame();
  const cash0 = cash(f2);
  advanceDaily(d2, 10);
  advanceFast(f2, 10);
  expect(snap(f2)).toEqual(snap(d2));
  expect(cash(f2)).toBe(cash0);
});

test('外部直接调用照旧：不传日子按今天记（旧档/旧签名兼容）', () => {
  const g = richGame();
  const today = ev(g, 'membDay()');
  expect(J(g, 'GAME.mut.member.storedConsume(10000)').ok).toBe(true);
  expect(J(g, 'memberState().stored.dayFlow')).toMatchObject({ day: today, consumed: 10000 });
  expect(ev(g, 'GAME.mut.member.tierMove("office", "normal", "silver", 10)')).toBe(true);
  expect(logsOf(g, '升降级').map(x => x.day)).toEqual([today]);
  expect(ev(g, 'membReconcile().ok')).toBe(true);
});
