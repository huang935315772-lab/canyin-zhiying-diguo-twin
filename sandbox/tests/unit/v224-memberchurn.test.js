/* twin v2.24 · 会员流失预警工单（sandbox/member/member.js）。
 * 30–89 天没来的银卡以上会员进预警池、每周建回访单；派单真花钱，
 * 7 天结算回来的人真消费、没回来的人进沉睡池；90 天以上归沉睡召回。
 * 加载方式同 v223-member.test.js（customers + member 手工加载）。 */
import { test, expect } from 'vitest';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createGame, ev, put } from './harness.js';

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
    { id: 2, name: '行无疆·客村店', city: '广州', zone: '客村商圈', kind: '快餐', health: 86, revenue: 7000, seats: 60 },
    { id: 3, name: '行无疆·深圳1店', city: '深圳', zone: '海岸城', kind: '粤菜', health: 87, revenue: 8000, seats: 70 }
  ]; GAME.mut.money.earn(10000000, '流失预警深测注资');`);
  return g;
}
function J(g, code) { return JSON.parse(ev(g, `JSON.stringify(${code})`)); }
function snap(g) {
  return ev(g, 'JSON.stringify({ m: GAME.state.member, cash: GAME.state.money.cash, pend: GAME.state.customers.pending })');
}
function openTickets(g) {
  return J(g, 'membChurnTickets().filter(function(t){ return t.state === "待处理"; })');
}

test('开局盘点建单：只给银卡以上、人数有界、与沉睡池不重叠', () => {
  const g = richGame();
  const open = openTickets(g);
  expect(open.length).toBeGreaterThanOrEqual(5);
  expect(open.every(t => ['silver', 'gold', 'black'].includes(t.tier))).toBe(true);
  expect(open.every(t => t.count >= 40 && t.count <= 600)).toBe(true);
  expect(open.every(t => t.dueDay === t.createdDay + 7)).toBe(true);
  expect(ev(g, 'GAME.sel.churnCount()')).toBe(open.reduce((n, t) => n + t.count, 0));
  // 预警池 + 沉睡 + 流失不超过该批次总人数（同一批人不重复算）
  const overlap = ev(g, `(function(){ var st = memberState(), bad = 0;
    Object.keys(st.churn.pool).forEach(function(k){ var p = st.churn.pool[k];
      var b = st.sleep.filter(function(x){ return x.id === k; })[0];
      var cell = st.cells[k];
      if (p.count + (b ? b.count + b.lost : 0) > cell.n) bad++; });
    return bad; })()`);
  expect(overlap).toBe(0);
  expect(ev(g, 'GAME.sel.memberTotal()')).toBe(124380);
  expect(ev(g, 'membReconcile().ok')).toBe(true);
});

test('计划与预检只读、确认文案写清人数金额天数后果', () => {
  const g = richGame();
  const t = openTickets(g).find(x => x.tier === 'gold');
  const before = snap(g);
  const plan = J(g, `membChurnPlan("${t.id}", "coupon")`);
  expect(plan.targeted).toBe(t.count);
  expect(plan.rate).toBe(0.46); // 金卡发专属券挽回率
  expect(plan.rescued).toBe(Math.floor(plan.targeted * 0.46));
  expect(plan.upfront).toBe(plan.touch + plan.coupon);
  expect(plan.coupon).toBe(plan.rescued * 25); // 券只按回来的人算
  expect(plan.spend).toBe(plan.rescued * 68);
  expect(J(g, `GAME.mut.member.churnPreview("${t.id}", "coupon")`).ok).toBe(true);
  const txt = ev(g, `membChurnConfirmText("${t.id}", "coupon")`);
  expect(txt).toContain(plan.targeted.toLocaleString());
  expect(txt).toContain('7 天');
  expect(txt).toContain('久没来的老会员');
  expect(snap(g)).toBe(before);
  // 三种招呼法子：电话便宜效果低、试吃贵效果高
  const call = J(g, `membChurnPlan("${t.id}", "call")`);
  const tasting = J(g, `membChurnPlan("${t.id}", "tasting")`);
  expect(call.rescued).toBeLessThan(plan.rescued);
  expect(tasting.rescued).toBeGreaterThan(plan.rescued);
  expect(tasting.upfront).toBeGreaterThan(plan.upfront);
});

test('派单真办：扣钱进处理中、到期结算回来的人消费、没回来进沉睡池', () => {
  const g = richGame();
  const t = openTickets(g).find(x => x.tier === 'gold');
  const plan = J(g, `membChurnPlan("${t.id}", "tasting")`);
  const cash0 = ev(g, 'GAME.sel.cash()');
  const pool0 = ev(g, `memberState().churn.pool["${t.batchId}"].count`);
  const r = J(g, `GAME.mut.member.churnTask("${t.id}", "tasting")`);
  expect(r.ok).toBe(true);
  expect(ev(g, 'GAME.sel.cash()')).toBe(cash0 - plan.upfront);
  expect(ev(g, `membChurnFind("${t.id}").state`)).toBe('处理中');
  // 重复派单被拒零副作用
  const mid = snap(g);
  expect(J(g, `GAME.mut.member.churnTask("${t.id}", "coupon")`).ok).toBe(false);
  expect(snap(g)).toBe(mid);
  // 到期结算（单日推进隔离账目）
  const settleDay = ev(g, `membChurnFind("${t.id}").settleDay`);
  const cash1 = ev(g, 'GAME.sel.cash()');
  ev(g, `memberState()._day = ${settleDay - 1}; GAME.state.time.day = ${settleDay}; memberDayTick(${settleDay});`);
  const done = J(g, `membChurnFind("${t.id}")`);
  expect(done.state).toBe('已挽回'); // 试吃挽回过半
  expect(done.rescued).toBe(plan.rescued);
  expect(done.unrescued).toBe(plan.unrescued);
  expect(ev(g, 'GAME.sel.cash()')).toBe(cash1 + plan.spend - plan.food);
  expect(ev(g, 'memberState().churn.rescuedTotal')).toBe(plan.rescued);
  expect(ev(g, 'memberState().churn.lostTotal')).toBe(plan.unrescued);
  expect(ev(g, `memberState().churn.pool["${t.batchId}"].count`)).toBeLessThan(pool0);
  expect(ev(g, 'memberState().growth.issuedTotal')).toBeGreaterThan(0);
  expect(ev(g, 'membReconcile().ok')).toBe(true);
  // 结单后同批次歇 21 天：立刻扫描不建新单
  ev(g, 'membChurnScan(memberState(), membDay())');
  expect(ev(g, `membChurnOpenTicket(memberState(), "${t.batchId}")`)).toBeNull();
});

test('待处理拖过期限：没人招呼就真沉下去，结论没挽回', () => {
  const g = richGame();
  const t = openTickets(g)[0];
  const sleep0 = ev(g, `memberState().sleep.filter(function(b){ return b.id === "${t.batchId}"; })[0].count`);
  ev(g, `memberState().graceUntil = 0; memberState()._day = ${t.dueDay}; GAME.state.time.day = ${t.dueDay + 1}; memberDayTick(${t.dueDay + 1});`);
  const done = J(g, `membChurnFind("${t.id}")`);
  expect(done.state).toBe('没挽回');
  expect(done.rescued).toBe(0);
  expect(done.unrescued).toBe(t.count);
  expect(ev(g, 'memberState().churn.lostTotal')).toBeGreaterThanOrEqual(t.count);
  const sleep1 = ev(g, `memberState().sleep.filter(function(b){ return b.id === "${t.batchId}"; })[0].count`);
  expect(sleep1).toBeGreaterThan(sleep0); // 人进了沉睡池，之后归召回找
});

test('每天最多派 3 单；现金不足与非法派单拒绝且零副作用', () => {
  const g = richGame();
  const open = openTickets(g);
  for (let i = 0; i < 3; i++) {
    expect(J(g, `GAME.mut.member.churnTask("${open[i].id}", "call")`).ok).toBe(true);
  }
  const before = snap(g);
  const fourth = J(g, `GAME.mut.member.churnTask("${open[3].id}", "call")`);
  expect(fourth.ok).toBe(false); expect(fourth.reason).toContain('忙不过来');
  expect(J(g, 'GAME.mut.member.churnTask("churn-999", "coupon")').ok).toBe(false);
  expect(J(g, `GAME.mut.member.churnTask("${open[3].id}", "乱来")`).ok).toBe(false);
  expect(snap(g)).toBe(before);
  const g2 = richGame();
  const t2 = openTickets(g2)[0];
  ev(g2, 'GAME.state.money.cash = 10');
  const poor = J(g2, `GAME.mut.member.churnTask("${t2.id}", "coupon")`);
  expect(poor.ok).toBe(false); expect(poor.reason).toContain('现金');
  expect(ev(g2, 'memberState().churn.runs')).toBe(0);
});

test('每周扫描建新单；挽回过一次下次效果打折', () => {
  const g = richGame();
  // 清掉未结单、把一池人攒够，推进到扫描日应建新单
  ev(g, `memberState().churnWatch = [];
    memberState().churn.pool["office|gold"].count = 300;
    memberState().churn.pool["office|gold"].lastSettledDay = -10000;
    memberState().churn.lastScanDay = membDay() - 7;
    memberState()._day = membDay(); GAME.state.time.day += 1; memberDayTick(membDay());`);
  const open = openTickets(g);
  expect(open.some(t => t.batchId === 'office|gold')).toBe(true);
  const t = open.find(x => x.batchId === 'office|gold');
  const rate1 = J(g, `membChurnPlan("${t.id}", "coupon")`).rate;
  ev(g, 'memberState().churn.pool["office|gold"].attempts = 1;');
  const rate2 = J(g, `membChurnPlan("${t.id}", "coupon")`).rate;
  expect(rate2).toBeLessThan(rate1);
  expect(rate2).toBeCloseTo(rate1 * 0.8, 3);
});

test('旧档自愈与存档往返：无 churn 字段盘点建单，派单后读档照常结算', () => {
  const g = richGame();
  ev(g, `(function(){ var c = JSON.parse(JSON.stringify(GAME.state.member));
    delete c.churn; c.churnWatch = [];
    c.calendar = [{ nodeId: 'spring-2027', day: 214, planState: '已排期', budget: 5000, activityId: null }];
    GAME.state.member = c; memberRestore(); })()`);
  expect(openTickets(g).length).toBeGreaterThanOrEqual(5);
  expect(ev(g, 'memberState().calendar[0].planState')).toBe('已取消'); // 旧桩排期作废
  const t = openTickets(g)[0];
  expect(J(g, `GAME.mut.member.churnTask("${t.id}", "coupon")`).ok).toBe(true);
  ev(g, 'GAME.state.member = JSON.parse(JSON.stringify(GAME.state.member)); memberRestore();');
  expect(ev(g, `membChurnFind("${t.id}").state`)).toBe('处理中');
  const settleDay = ev(g, `membChurnFind("${t.id}").settleDay`);
  ev(g, `memberState()._day = ${settleDay - 1}; GAME.state.time.day = ${settleDay}; memberDayTick(${settleDay});`);
  expect(['已挽回', '没挽回']).toContain(ev(g, `membChurnFind("${t.id}").state`));
});

test('界面：回访单入口齐全、按钮够大、文案无禁词、取消零副作用', () => {
  const g = richGame();
  put(g, '__el', { innerHTML: '', querySelectorAll: () => [] });
  ev(g, 'memberCenterHome(__el)');
  const html = g.__el.innerHTML;
  expect(html).toContain('快要不来的老会员');
  expect(html).toContain('data-memb-churn=');
  expect(html).toContain('电话回访');
  expect(html).toContain('发专属券');
  expect(html).toContain('请来试吃');
  expect(html).toContain('min-height:44px');
  for (const w of ['状态机', '权重', '系数', '模型口径', '指挥中心', '工作台皮肤', 'Agent', '模拟', '效用', '客层', '系统', '二期开放']) {
    expect(html, '禁词：' + w).not.toContain(w);
  }
  const t = openTickets(g)[0];
  const before = snap(g);
  ev(g, `window.confirm = function(){ return false; };
    var __btn = { dataset: { membChurn: '${t.id}', membChurnKind: 'coupon' }, addEventListener: function(ev2, fn){ __btn.fn = fn; } };
    var __el2 = { innerHTML: '', querySelectorAll: function(sel){ return sel === '[data-memb-churn]' ? [__btn] : []; } };
    memberCenterHome(__el2); __btn.fn();`);
  expect(snap(g)).toBe(before);
  ev(g, 'window.confirm = function(){ return true; }; __btn.fn();');
  expect(ev(g, 'memberState().churn.runs')).toBe(1);
});
