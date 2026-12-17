/* twin v2.24 · 会员节日日历（sandbox/member/member.js）。
 * 节点日期按稿 §7.1 经 store.js 锚点换算（2027 春节 2/6、端午 6/9、
 * 中秋 9/15）；提前 3–90 天排期即付钱，节日当天结算，取消按天数退钱。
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
  ]; GAME.mut.money.earn(10000000, '节日日历深测注资');`);
  return g;
}
function J(g, code) { return JSON.parse(ev(g, `JSON.stringify(${code})`)); }
function snap(g) {
  return ev(g, 'JSON.stringify({ m: GAME.state.member, cash: GAME.state.money.cash, pend: GAME.state.customers.pending })');
}

test('节日节点日期对锚点：年货节/元旦/春节/元宵依次到来', () => {
  const g = richGame(); // 第 214 天 = 2026-12-03
  const nodes = J(g, 'GAME.sel.memberFestNodes(5)');
  expect(nodes.map(n => n.nodeId)).toEqual([
    'newyeargoods-2026', 'newyear-2027', 'spring-2027', 'lantern-2027', 'qingming-2027',
  ]);
  expect(ev(g, `membFmtDate(${nodes[0].festDay})`)).toBe('2026年12月20日');
  expect(nodes[0].daysLeft).toBe(17);
  expect(ev(g, `membFmtDate(${nodes[2].festDay})`)).toBe('2027年2月6日'); // 春节
  expect(nodes[2].daysLeft).toBe(65);
  expect(ev(g, `membFmtDate(${nodes[3].festDay})`)).toBe('2027年2月20日'); // 元宵 = 正月十五
  // 端午 / 中秋农历日期
  expect(ev(g, "membFmtDate(membFestPlan('duanwu-2027').festDay)")).toBe('2027年6月9日');
  expect(ev(g, "membFmtDate(membFestPlan('midautumn-2027').festDay)")).toBe('2027年9月15日');
  expect(nodes.every(n => n.planState === '未排期')).toBe(true);
});

test('计划与预检只读、确认文案写清金额人数天数与取消规则', () => {
  const g = richGame();
  const before = snap(g);
  const plan = J(g, "membFestPlan('spring-2027', 'standard')");
  expect(plan.cost).toBe(30000);
  expect(plan.enroll).toBe(910); // 700 × 春节热度 1.3
  expect(plan.spend).toBe(54600);
  expect(plan.food).toBe(Math.round(54600 * 0.32));
  expect(plan.concession).toBe(6500);
  expect(plan.sleepBack).toBe(130); // 100 × 1.3
  expect(J(g, "GAME.mut.member.calendarPreview('spring-2027', 'standard')").ok).toBe(true);
  const txt = ev(g, "membFestConfirmText('spring-2027', 'standard')");
  expect(txt).toContain('¥30,000');
  expect(txt).toContain('65 天');
  expect(txt).toContain('全额退');
  expect(snap(g)).toBe(before);
});

test('排期真付钱、重复排与排满三场被拒且零副作用', () => {
  const g = richGame();
  const cash0 = ev(g, 'GAME.sel.cash()');
  const r = J(g, "GAME.mut.member.calendarPlan('spring-2027', 'standard')");
  expect(r.ok).toBe(true);
  expect(ev(g, 'GAME.sel.cash()')).toBe(cash0 - 30000);
  expect(ev(g, "membCalendarFind('spring-2027').planState")).toBe('已排期');
  expect(J(g, 'GAME.sel.memberFestNodes(5)').find(n => n.nodeId === 'spring-2027').planState).toBe('已排期');
  const before = snap(g);
  const dup = J(g, "GAME.mut.member.calendarPlan('spring-2027', 'light')");
  expect(dup.ok).toBe(false); expect(dup.reason).toContain('已经排过');
  expect(snap(g)).toBe(before);
  // 再排年货节 + 元旦凑满三场，第四场被拒
  expect(J(g, "GAME.mut.member.calendarPlan('newyeargoods-2026', 'light')").ok).toBe(true);
  expect(J(g, "GAME.mut.member.calendarPlan('newyear-2027', 'light')").ok).toBe(true);
  const fourth = J(g, "GAME.mut.member.calendarPlan('lantern-2027', 'light')");
  expect(fourth.ok).toBe(false); expect(fourth.reason).toContain('先办完一场');
});

test('排期窗口与撞期：太远太近不排，劳动节与品牌日只能选一个', () => {
  const g = richGame();
  const far = J(g, "GAME.mut.member.calendarPlan('qingming-2027', 'light')");
  expect(far.ok).toBe(false); expect(far.reason).toContain('提前 90 天内');
  expect(J(g, "GAME.mut.member.calendarPlan('不存在-2027', 'light')").ok).toBe(false);
  expect(J(g, "GAME.mut.member.calendarPlan('spring-2027', '乱来')").ok).toBe(false);
  // 把日子挪到劳动节前 80 天：排劳动节后品牌日撞期被拒
  ev(g, "GAME.state.time.day = membFestPlan('labor-2027').festDay - 80;");
  expect(J(g, "GAME.mut.member.calendarPlan('labor-2027', 'standard')").ok).toBe(true);
  const clash = J(g, "GAME.mut.member.calendarPlan('brand-2027', 'standard')");
  expect(clash.ok).toBe(false); expect(clash.reason).toContain('撞期');
  // 太近：挪到春节前 2 天
  const g2 = richGame();
  ev(g2, "GAME.state.time.day = membFestPlan('spring-2027').festDay - 2;");
  const near = J(g2, "GAME.mut.member.calendarPlan('spring-2027', 'light')");
  expect(near.ok).toBe(false); expect(near.reason).toContain('来不及备货');
  // 现金不足
  const g3 = richGame();
  ev(g3, 'GAME.state.money.cash = 100');
  const poor = J(g3, "GAME.mut.member.calendarPlan('spring-2027', 'grand')");
  expect(poor.ok).toBe(false); expect(poor.reason).toContain('现金');
  expect(ev(g3, 'memberState().calendar.length')).toBe(0);
});

test('取消退钱：提前 7 天以上全额、3–6 天一半、3 天内退不了', () => {
  const g = richGame();
  const cash0 = ev(g, 'GAME.sel.cash()');
  const r = J(g, "GAME.mut.member.calendarPlan('spring-2027', 'standard')");
  const c1 = J(g, `GAME.mut.member.calendarCancel("${r.entryId}")`);
  expect(c1.ok).toBe(true); expect(c1.refund).toBe(30000);
  expect(ev(g, 'GAME.sel.cash()')).toBe(cash0);
  expect(ev(g, "membCalendarFind('spring-2027')")).toBeNull();
  // 取消后可重排；挪到节前 5 天取消只退一半
  const r2 = J(g, "GAME.mut.member.calendarPlan('spring-2027', 'standard')");
  expect(r2.ok).toBe(true);
  ev(g, "GAME.state.time.day = membFestPlan('spring-2027').festDay - 5;");
  const txt = ev(g, `membCalendarCancelConfirmText("${r2.entryId}")`);
  expect(txt).toContain('¥15,000');
  const cash1 = ev(g, 'GAME.sel.cash()');
  const c2 = J(g, `GAME.mut.member.calendarCancel("${r2.entryId}")`);
  expect(c2.ok).toBe(true); expect(c2.refund).toBe(15000);
  expect(ev(g, 'GAME.sel.cash()')).toBe(cash1 + 15000);
  // 节前 2 天退不了且零副作用
  const g2 = richGame();
  const r3 = J(g2, "GAME.mut.member.calendarPlan('newyeargoods-2026', 'light')");
  ev(g2, "GAME.state.time.day = membFestPlan('newyeargoods-2026').festDay - 2;");
  const before = snap(g2);
  const late = J(g2, `GAME.mut.member.calendarCancel("${r3.entryId}")`);
  expect(late.ok).toBe(false); expect(late.reason).toContain('退不了');
  expect(snap(g2)).toBe(before);
});

test('节日当天结算：消费进现金、新会员、让利、沉睡回店、口碑冲击', () => {
  const g = richGame();
  ev(g, 'memberState().churnWatch = [];'); // 隔离工单过期对现金外账目的干扰
  const plan = J(g, "membFestPlan('newyeargoods-2026', 'light')");
  const r = J(g, "GAME.mut.member.calendarPlan('newyeargoods-2026', 'light')");
  expect(r.ok).toBe(true);
  const total0 = ev(g, 'GAME.sel.memberTotal()');
  const conc0 = ev(g, 'memberState().concession.totalYuan');
  const cash1 = ev(g, 'GAME.sel.cash()');
  ev(g, `memberState()._day = ${plan.festDay - 1}; GAME.state.time.day = ${plan.festDay}; memberDayTick(${plan.festDay});`);
  const entry = J(g, `membCalendarFind("${r.entryId}")`);
  expect(entry.planState).toBe('已办完');
  expect(entry.result.enroll).toBe(plan.enroll);
  expect(entry.result.sleepBack).toBe(plan.sleepBack);
  expect(ev(g, 'GAME.sel.cash()')).toBe(cash1 + plan.spend - plan.food);
  expect(ev(g, 'GAME.sel.memberTotal()')).toBe(total0 + plan.enroll);
  expect(ev(g, 'memberState().concession.totalYuan')).toBeGreaterThanOrEqual(conc0 + plan.concession);
  const pend = J(g, 'GAME.state.customers.pending.filter(function(p){ return p.kind === "campaign"; })');
  expect(pend.length).toBe(3); // 三家店各一条家庭客冲击
  expect(pend.every(p => p.seg === 'family' && p.delta > 0)).toBe(true);
  expect(ev(g, 'membReconcile().ok')).toBe(true);
  // 次日再推进不重复结算
  const cash2 = ev(g, 'GAME.sel.cash()');
  ev(g, `GAME.state.time.day = ${plan.festDay + 1}; memberDayTick(${plan.festDay + 1});`);
  expect(ev(g, 'GAME.sel.cash()')).toBe(cash2);
});

test('快进多日不丢结算；旧签名 budget 映射档位；存档往返', () => {
  const g = richGame();
  const r = J(g, "GAME.mut.member.calendarPlan('spring-2027', 60000)"); // 旧签名：预算 6 万 → 大办一场
  expect(r.ok).toBe(true);
  expect(r.plan.tier).toBe('grand');
  expect(r.plan.cost).toBe(60000);
  ev(g, 'GAME.state.member = JSON.parse(JSON.stringify(GAME.state.member)); memberRestore();');
  expect(ev(g, "membCalendarFind('spring-2027').planState")).toBe('已排期');
  const festDay = ev(g, "membCalendarFind('spring-2027').festDay");
  ev(g, `memberDayTick(${festDay + 30});`); // 一口气快进过节日
  const entry = J(g, "membCalendarFind('spring-2027') || memberState().calendar.filter(function(e){ return e.nodeId === 'spring-2027'; })[0]");
  expect(entry.planState).toBe('已办完');
  expect(entry.result.enroll).toBe(1820); // 1400 × 1.3
  expect(ev(g, 'membReconcile().ok')).toBe(true);
});

test('界面：节日卡入口齐全、按钮够大、文案无禁词、取消零副作用', () => {
  const g = richGame();
  put(g, '__el', { innerHTML: '', querySelectorAll: () => [] });
  ev(g, 'memberCenterHome(__el)');
  const html = g.__el.innerHTML;
  expect(html).toContain('接下来几个节日');
  expect(html).toContain('春节');
  expect(html).toContain('data-memb-fest="spring-2027"');
  expect(html).toContain('热闹一下');
  expect(html).toContain('大办一场');
  expect(html).toContain('min-height:44px');
  for (const w of ['状态机', '权重', '系数', '模型口径', '指挥中心', '工作台皮肤', 'Agent', '模拟', '效用', '客层', '系统', '二期开放']) {
    expect(html, '禁词：' + w).not.toContain(w);
  }
  const before = snap(g);
  ev(g, `window.confirm = function(){ return false; };
    var __btn = { dataset: { membFest: 'spring-2027', membFestTier: 'standard' }, addEventListener: function(ev2, fn){ __btn.fn = fn; } };
    var __el2 = { innerHTML: '', querySelectorAll: function(sel){ return sel === '[data-memb-fest]' ? [__btn] : []; } };
    memberCenterHome(__el2); __btn.fn();`);
  expect(snap(g)).toBe(before);
  ev(g, 'window.confirm = function(){ return true; }; __btn.fn();');
  expect(ev(g, "membCalendarFind('spring-2027').planState")).toBe('已排期');
  // 排好后界面出现取消按钮
  put(g, '__el3', { innerHTML: '', querySelectorAll: () => [] });
  ev(g, 'memberCenterHome(__el3)');
  expect(g.__el3.innerHTML).toContain('data-memb-fest-cancel=');
});
