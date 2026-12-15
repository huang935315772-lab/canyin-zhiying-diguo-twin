/* twin v2.78 · 会员积分快作废处置（sandbox/member/member.js）。
 * 提醒回来用掉 / 延期三个月二选一：真花钱、真回店、真冲积分账，
 * 三周后再来一趟；都不办照旧作废。加载方式同 v244-member.test.js。 */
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
  ]; GAME.mut.money.earn(10000000, '积分处置深测注资'); memberDayTick(membDay());
  GAME.state.impLog = [];
  GAME.mut.customers.addImpulse = function (s, seg, d, lag, k) { GAME.state.impLog.push({ s: s, seg: seg, d: d, k: k }); };`);
  return g;
}
function J(g, code) { return JSON.parse(ev(g, `JSON.stringify(${code})`)); }
function snap(g) { return ev(g, 'JSON.stringify({ m: GAME.state.member, cash: GAME.state.money.cash })'); }
function advance(g, days) { ev(g, `GAME.state.time.day += ${days}; memberDayTick(membDay());`); }
function cash(g) { return ev(g, 'GAME.sel.cash()'); }
/* 造一批快作废的积分：daysLeft 天后作废；再可附一批还早的分。 */
function seedDue(g, points, daysLeft, youngPoints) {
  ev(g, `(function () {
    var st = memberState();
    st.pointsLots.push({ day: membDay() - (MEMB_PARAMS.pointsExpireDays - ${daysLeft}), points: ${points}, left: ${points} });
    st.points.issued += ${points};
    ${youngPoints ? `st.pointsLots.push({ day: membDay(), points: ${youngPoints}, left: ${youngPoints} }); st.points.issued += ${youngPoints};` : ''}
    membPointsSyncLiability(st);
  })()`);
}

test('开局零变化：没快作废的分不给办、不花钱；旧档缺字段自愈；不管就照旧作废', () => {
  const g = richGame();
  const cash0 = cash(g);
  const view = J(g, 'GAME.sel.memberPointsDue()');
  expect(view.remind.points).toBe(0);
  expect(view.extend.points).toBe(0);
  expect(J(g, 'GAME.mut.member.pointsDuePreview("remind")').ok).toBe(false);
  expect(J(g, 'GAME.mut.member.pointsDueRun("extend")').ok).toBe(false);
  advance(g, 5);
  expect(cash(g)).toBe(cash0);
  expect(J(g, 'memberState().pointsDue.totals').netCash).toBe(0);
  // 旧档没有 pointsDue / 坏字段：补默认值，不动现金与会员总数
  ev(g, 'delete GAME.state.member.pointsDue; memberState();');
  expect(ev(g, 'memberState().pointsDue.totals.runs')).toBe(0);
  ev(g, 'memberState().pointsDue = { lastDay: "乱", campaigns: 7, totals: { runs: "x" } }; memberState();');
  expect(ev(g, 'memberState().pointsDue.lastDay')).toBe(-10000);
  expect(ev(g, 'Array.isArray(memberState().pointsDue.campaigns)')).toBe(true);
  expect(cash(g)).toBe(cash0);
  expect(ev(g, 'GAME.sel.memberTotal()')).toBe(124380);
  // 不处置：到日子照旧作废，不花钱、不落口碑
  seedDue(g, 800000, 0);
  advance(g, 1);
  expect(ev(g, 'memberState().points.expired')).toBe(800000);
  expect(cash(g)).toBe(cash0);
  expect(ev(g, 'GAME.state.impLog.length')).toBe(0);
  expect(ev(g, 'membReconcile().ok')).toBe(true);
});

test('提醒回来用掉：真扣招呼费、回来真消费冲积分账、三周后再来一趟、净现金对账', () => {
  const g = richGame();
  seedDue(g, 1200000, 30, 500000); // 快作废 120 万分 + 还早的 50 万分
  const plan = J(g, 'membPointsDuePlan("remind")');
  expect(plan.holders).toBe(2000);
  expect(plan.returned).toBe(320);
  expect(plan.spend).toBe(16640);
  expect(plan.redeemPoints).toBe(163200);
  expect(plan.touch).toBe(1600);
  expect(plan.repeatPeople).toBe(112);
  expect(plan.netCash).toBe(11663);
  const cash0 = cash(g);
  const concession0 = ev(g, 'memberState().concession.totalYuan');
  const run = J(g, 'GAME.mut.member.pointsDueRun("remind")');
  expect(run.ok).toBe(true);
  expect(cash(g)).toBe(cash0 - 1600); // 招呼费先真出账
  advance(g, 14); // 回来结账
  expect(cash(g)).toBe(cash0 - 1600 + 15008 - 5325); // 实付进现金、食材出账
  expect(ev(g, 'memberState().points.redeemed')).toBe(163200);
  // 积分抵账的让利同额记在本处置账上；让利总账还含回来消费的等级折扣那份，只多不少
  expect(J(g, 'memberState().pointsDue.totals').concession).toBe(1632);
  expect(ev(g, 'memberState().concession.totalYuan') - concession0).toBeGreaterThan(1632);
  // 只扣快作废那批，还早的分一分没动
  expect(ev(g, 'memberState().pointsLots[0].left')).toBe(1200000 - 163200);
  expect(ev(g, 'memberState().pointsLots[1].left')).toBe(500000);
  // 口碑按回来人数缩放落到各店，家庭客最认、封顶不超 1
  const imp = J(g, 'GAME.state.impLog');
  expect(imp.length).toBe(12); // 3 店 × 4 客层
  expect(imp.filter(x => x.seg === 'family').every(x => x.d > 0.5 && x.d <= 1)).toBe(true);
  advance(g, 21); // 再来一趟结账
  expect(cash(g) - cash0).toBe(plan.netCash);
  const totals = J(g, 'memberState().pointsDue.totals');
  expect(totals.netCash).toBe(plan.netCash);
  expect(totals.returned).toBe(320);
  expect(totals.repeatReturned).toBe(112);
  expect(totals.redeemedPoints).toBe(163200);
  // 结过的不重复结：再推进账不再动
  const cash1 = cash(g);
  advance(g, 10);
  expect(cash(g)).toBe(cash1);
  expect(J(g, 'memberState().pointsDue.totals').netCash).toBe(plan.netCash);
  expect(ev(g, 'membReconcile().ok')).toBe(true);
});

test('延期三个月：真花钱、晚作废、欠账不少；同一批只延一次，之后仍可提醒', () => {
  const g = richGame();
  seedDue(g, 1200000, 30);
  const plan = J(g, 'membPointsDuePlan("extend")');
  expect(plan.cost).toBe(1500);
  const cash0 = cash(g);
  const liability0 = ev(g, 'memberState().points.liabilityYuan');
  expect(J(g, 'GAME.mut.member.pointsDueRun("extend")').ok).toBe(true);
  expect(cash(g)).toBe(cash0 - 1500);
  expect(ev(g, 'memberState().points.liabilityYuan')).toBe(liability0); // 欠账一分不少
  expect(J(g, 'membPointsDuePlan("extend")').points).toBe(0); // 已退出 60 天窗口
  const imp = J(g, 'GAME.state.impLog');
  expect(imp.filter(x => x.seg === 'family').every(x => x.d > 0.3 && x.d < 0.5)).toBe(true); // 延期好感只有提醒一半量级
  advance(g, 31); // 原作废日已过，分还在
  expect(ev(g, 'memberState().points.expired')).toBe(0);
  expect(ev(g, 'memberState().pointsLots[0].left')).toBe(1200000);
  advance(g, 60); // 重新进 60 天窗口
  expect(J(g, 'membPointsDuePlan("remind")').points).toBe(1200000);
  const again = J(g, 'GAME.mut.member.pointsDuePreview("extend")');
  expect(again.ok).toBe(false); // 同一批只延一次
  expect(again.reason).toContain('延过一次');
  expect(J(g, 'GAME.mut.member.pointsDuePreview("remind")').ok).toBe(true); // 延期后仍可提醒
  expect(ev(g, 'membReconcile().ok')).toBe(true);
});

test('拒绝路径零副作用：乱办、太少、太赶、现金不够、歇期内', () => {
  const g = richGame();
  seedDue(g, 40000, 30); // 不足 5 万分
  let before = snap(g);
  expect(J(g, 'GAME.mut.member.pointsDueRun("乱来")').ok).toBe(false);
  expect(J(g, 'GAME.mut.member.pointsDueRun("remind")').ok).toBe(false);
  expect(snap(g)).toBe(before);
  // 太赶：明后天作废提醒来不及，延期还来得及
  const g2 = richGame();
  seedDue(g2, 1200000, 1);
  before = snap(g2);
  const late = J(g2, 'GAME.mut.member.pointsDueRun("remind")');
  expect(late.ok).toBe(false);
  expect(late.reason).toContain('延期');
  expect(snap(g2)).toBe(before);
  expect(J(g2, 'GAME.mut.member.pointsDuePreview("extend")').ok).toBe(true);
  // 现金不够
  ev(g2, 'GAME.state.money.cash = 100;');
  before = snap(g2);
  expect(J(g2, 'GAME.mut.member.pointsDueRun("extend")').ok).toBe(false);
  expect(snap(g2)).toBe(before);
  // 歇期内不连办
  const g3 = richGame();
  seedDue(g3, 1200000, 60);
  expect(J(g3, 'GAME.mut.member.pointsDueRun("remind")').ok).toBe(true);
  before = snap(g3);
  const cool = J(g3, 'GAME.mut.member.pointsDueRun("extend")');
  expect(cool.ok).toBe(false);
  expect(cool.reason).toContain('歇');
  expect(snap(g3)).toBe(before);
});

test('封顶与防双计：人数封顶、抵账不超一单两成、同一批只提醒一次', () => {
  const g = richGame();
  seedDue(g, 120000000, 10); // 1.2 亿分，估出的人数超过会员总数
  const plan = J(g, 'membPointsDuePlan("remind")');
  expect(plan.holders).toBe(124380);
  expect(plan.redeemPoints).toBeLessThanOrEqual(plan.points);
  expect(plan.redeemYuan).toBeLessThanOrEqual(plan.spend * 0.2 + 0.01);
  expect(J(g, 'GAME.mut.member.pointsDueRun("remind")').ok).toBe(true);
  advance(g, 9); // 赶在作废前一天结账
  const imp = J(g, 'GAME.state.impLog');
  expect(imp.filter(x => x.seg === 'family').every(x => x.d <= 1)).toBe(true); // 口碑封顶
  expect(ev(g, 'membReconcile().ok')).toBe(true);
  // 同一批提醒过不再提醒：结完、歇期过，分还剩很多也不重复找
  const g2 = richGame();
  seedDue(g2, 1200000, 60);
  expect(J(g2, 'GAME.mut.member.pointsDueRun("remind")').ok).toBe(true);
  advance(g2, 15); // 14 天结账 + 歇期已过
  expect(ev(g2, 'memberState().pointsLots[0].left')).toBeGreaterThan(1000000);
  expect(J(g2, 'membPointsDuePlan("remind")').points).toBe(0);
  expect(J(g2, 'GAME.mut.member.pointsDuePreview("remind")').ok).toBe(false);
});

test('界面卡片：因果写清、无架构说法；没分时是安静空态', () => {
  const g = richGame();
  seedDue(g, 1200000, 30);
  ev(g, 'var __el = { innerHTML: "", querySelectorAll: function () { return []; } }; memberCenterHome(__el, null, null);');
  const html = ev(g, '__el.innerHTML');
  const card = html.slice(html.indexOf('快作废的积分'), html.indexOf('分等级招呼老会员'));
  expect(card).toContain('提醒他们回来用掉');
  expect(card).toContain('给这批分延期三个月');
  expect(card).toContain('不管它，到日子就作废');
  expect(card).toContain('data-memb-pdue="remind"');
  expect(card).toContain('data-memb-pdue="extend"');
  for (const banned of ['决策引擎', '规则引擎', '状态机', '模型口径', '内部模型', '指挥中心', '工作台', 'LLM', 'GOAP', '三层架构']) {
    expect(card).not.toContain(banned);
  }
  const g2 = richGame();
  ev(g2, 'var __el2 = { innerHTML: "", querySelectorAll: function () { return []; } }; memberCenterHome(__el2, null, null);');
  expect(ev(g2, '__el2.innerHTML')).toContain('眼下没有快作废的积分');
});
