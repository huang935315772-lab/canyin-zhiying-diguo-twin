/* twin v2.25 · 会员专享位（高峰留座，sandbox/member/member.js）。
 * 按店在午晚高峰给银卡以上会员留座：会员多花的钱进真账，散客
 * 等位走掉的少收也进真账，留几桌划算、留一大片亏钱；改档有
 * 成本与 14 天冷却，取消随时可办、取消后 14 天不能重开。
 * 加载方式同 v224-memberchurn.test.js（customers + member 手工加载）。 */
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
  ]; GAME.mut.money.earn(10000000, '留位深测注资');`);
  return g;
}
function J(g, code) { return JSON.parse(ev(g, `JSON.stringify(${code})`)); }
function snap(g) {
  return ev(g, 'JSON.stringify({ m: GAME.state.member, cash: GAME.state.money.cash, pend: GAME.state.customers.pending })');
}
function tickTo(g, day) {
  ev(g, `memberState()._day = ${day - 1}; GAME.state.time.day = ${day}; memberDayTick(${day});`);
}

test('三档留座数与每日净账：留几桌赚、留一排小赚、留一大片亏', () => {
  const g = richGame();
  const few = J(g, 'membSeatPlan(1, "few")');
  const some = J(g, 'membSeatPlan(1, "some")');
  const many = J(g, 'membSeatPlan(1, "many")');
  expect(few.seats).toBe(6); expect(some.seats).toBe(12); expect(many.seats).toBe(18);
  expect(few.seatsTotal).toBe(80);
  expect(few.cost).toBe(1200); // 开办费
  // 会员多花边际递减，散客少收随留座线性涨，净账先正后负
  expect(few.daily.benefit).toBeGreaterThan(0);
  expect(some.daily.benefit - few.daily.benefit).toBeLessThan(few.daily.benefit);
  expect(many.daily.lost).toBeGreaterThan(some.daily.lost);
  expect(few.daily.net).toBeGreaterThan(some.daily.net);
  expect(some.daily.net).toBeGreaterThan(0);
  expect(many.daily.net).toBeLessThan(0);
  expect(few.daily.net).toBe(few.daily.benefit - few.daily.food - few.daily.lostMargin - few.daily.ops);
  expect(few.daily.ops).toBe(20);
  // 小店按占比留、封顶四分之一；没结算数时按座位翻台估营收
  const small = J(g, 'membSeatDaily({ seats: 40, revenue: 0 }, "many")');
  expect(small.seats).toBe(9);
  expect(small.revBase).toBe(Math.round(40 * 4.5 * 33));
  expect(J(g, 'GAME.sel.memberSeats()').length).toBe(3);
  expect(J(g, 'GAME.sel.memberSeats()')[0].level).toBe('off');
});

test('计划与预检只读、确认文案写清座位时段金额后果', () => {
  const g = richGame();
  const before = snap(g);
  const plan = J(g, 'membSeatPlan(1, "few")');
  expect(J(g, 'GAME.mut.member.seatPreview(1, "few")').ok).toBe(true);
  const txt = ev(g, 'membSeatConfirmText(1, "few")');
  expect(txt).toContain('行无疆·广州1店');
  expect(txt).toContain('11:30–13:30');
  expect(txt).toContain('17:30–20:30');
  expect(txt).toContain(plan.seats + ' 个座位');
  expect(txt).toContain('银卡以上');
  expect(txt).toContain('¥1,200');
  expect(txt).toContain('14 天');
  const manyTxt = ev(g, 'membSeatConfirmText(1, "many")');
  expect(manyTxt).toContain('亏');
  expect(manyTxt).toContain('不划算');
  expect(snap(g)).toBe(before);
});

test('开办真扣钱、日结两边进真账：会员多花与散客少收都落现金', () => {
  const g = richGame();
  const plan = J(g, 'membSeatPlan(1, "few")');
  const cash0 = ev(g, 'GAME.sel.cash()');
  const r = J(g, 'GAME.mut.member.seatSet(1, "few")');
  expect(r.ok).toBe(true);
  expect(ev(g, 'GAME.sel.cash()')).toBe(cash0 - 1200);
  expect(ev(g, 'memberState().exclusive.byStore["1"].level')).toBe('few');
  expect(ev(g, 'memberState().exclusive.byStore["1"].seats')).toBe(6);
  // 次日日结：现金净增 = 计划每日净账，成长积分与让利同步记
  const cash1 = ev(g, 'GAME.sel.cash()');
  const growth0 = ev(g, 'memberState().growth.issuedTotal');
  tickTo(g, 215);
  expect(ev(g, 'GAME.sel.cash()')).toBe(cash1 + plan.daily.net);
  const rec = J(g, 'memberState().exclusive.byStore["1"]');
  expect(rec.days).toBe(1);
  expect(rec.benefitYuan).toBe(plan.daily.benefit);
  expect(rec.lostYuan).toBe(plan.daily.lost);
  expect(rec.netYuan).toBe(plan.daily.net);
  expect(ev(g, 'memberState().exclusive.benefitTotal')).toBe(plan.daily.benefit);
  expect(ev(g, 'memberState().exclusive.lostTotal')).toBe(plan.daily.lost);
  expect(ev(g, 'memberState().growth.issuedTotal')).toBeGreaterThan(growth0);
  expect(ev(g, 'memberState().points.issued')).toBeGreaterThan(0);
  expect(ev(g, 'memberState().concession.totalYuan')).toBeGreaterThan(0);
  expect(ev(g, 'membReconcile().ok')).toBe(true);
  // 没留位的店不产生账目；同日重复日结幂等
  const cash2 = ev(g, 'GAME.sel.cash()');
  ev(g, 'memberDayTick(215)');
  expect(ev(g, 'GAME.sel.cash()')).toBe(cash2);
});

test('留一大片日结净亏；现金不够扣时欠账记明、补钱后还清', () => {
  const g = richGame();
  const plan = J(g, 'membSeatPlan(1, "many")');
  expect(J(g, 'GAME.mut.member.seatSet(1, "many")').ok).toBe(true);
  ev(g, 'GAME.state.money.cash = 0');
  tickTo(g, 215);
  // 进账会员多花，出账食材+少收毛利+迎宾超过进账，扣不掉记欠账
  expect(ev(g, 'GAME.sel.cash()')).toBe(plan.daily.benefit);
  const due = plan.daily.food + plan.daily.lostMargin + plan.daily.ops;
  expect(ev(g, 'memberState().exclusive.unpaidYuan')).toBe(due);
  expect(ev(g, 'memberState().exclusive.netTotal')).toBe(plan.daily.net);
  // 取消留位后补钱，次日日结把欠账还清
  expect(J(g, 'GAME.mut.member.seatSet(1, "off")').ok).toBe(true);
  ev(g, 'GAME.mut.money.earn(100000, "补现金")');
  const cash = ev(g, 'GAME.sel.cash()');
  tickTo(g, 216);
  expect(ev(g, 'memberState().exclusive.unpaidYuan')).toBe(0);
  expect(ev(g, 'GAME.sel.cash()')).toBe(cash - due);
});

test('冷却与取消：改档隔 14 天、取消随时、取消后 14 天不能重开', () => {
  const g = richGame();
  expect(J(g, 'GAME.mut.member.seatSet(1, "few")').ok).toBe(true);
  const before = snap(g);
  const again = J(g, 'GAME.mut.member.seatSet(1, "some")');
  expect(again.ok).toBe(false); expect(again.reason).toContain('歇');
  expect(J(g, 'GAME.mut.member.seatSet(1, "few")').ok).toBe(false); // 同档
  expect(snap(g)).toBe(before);
  // 取消随时可办且不花钱
  const cash = ev(g, 'GAME.sel.cash()');
  expect(J(g, 'GAME.mut.member.seatSet(1, "off")').ok).toBe(true);
  expect(ev(g, 'GAME.sel.cash()')).toBe(cash);
  const reopen = J(g, 'GAME.mut.member.seatSet(1, "few")');
  expect(reopen.ok).toBe(false); expect(reopen.reason).toContain('歇');
  // 14 天后可重开，仍收开办费；再隔 14 天改档收改档费
  ev(g, 'GAME.state.time.day += 14');
  const cash2 = ev(g, 'GAME.sel.cash()');
  expect(J(g, 'GAME.mut.member.seatSet(1, "few")').ok).toBe(true);
  expect(ev(g, 'GAME.sel.cash()')).toBe(cash2 - 1200);
  ev(g, 'GAME.state.time.day += 14');
  const cash3 = ev(g, 'GAME.sel.cash()');
  expect(J(g, 'GAME.mut.member.seatSet(1, "some")').ok).toBe(true);
  expect(ev(g, 'GAME.sel.cash()')).toBe(cash3 - 600);
  expect(ev(g, 'memberState().exclusive.byStore["1"].seats')).toBe(12);
});

test('拒绝路径零副作用：现金不足、店太小、停业、查无此店与乱档', () => {
  const g = richGame();
  ev(g, `GAME.state.stores.list.push({ id: 9, name: '小店', city: '广州', zone: '客村商圈', kind: '快餐', health: 80, revenue: 2000, seats: 6 });
    GAME.state.stores.list[1].crisisClosedUntil = GAME.state.time.day + 3;`);
  const before = snap(g);
  expect(J(g, 'GAME.mut.member.seatSet(99, "few")').ok).toBe(false);
  expect(J(g, 'GAME.mut.member.seatSet(1, "乱来")').ok).toBe(false);
  const tiny = J(g, 'GAME.mut.member.seatSet(9, "few")');
  expect(tiny.ok).toBe(false); expect(tiny.reason).toContain('太小');
  const closed = J(g, 'GAME.mut.member.seatSet(2, "few")');
  expect(closed.ok).toBe(false); expect(closed.reason).toContain('停业');
  expect(snap(g)).toBe(before);
  ev(g, 'GAME.state.money.cash = 100');
  const poor = J(g, 'GAME.mut.member.seatSet(1, "few")');
  expect(poor.ok).toBe(false); expect(poor.reason).toContain('现金');
  expect(ev(g, 'memberState().exclusive.runs')).toBe(0);
  // 停业的店已有留位时日结不花钱
  const g2 = richGame();
  expect(J(g2, 'GAME.mut.member.seatSet(1, "few")').ok).toBe(true);
  ev(g2, 'GAME.state.stores.list[0].crisisClosedUntil = 220');
  const cash = ev(g2, 'GAME.sel.cash()');
  tickTo(g2, 215);
  expect(ev(g2, 'GAME.sel.cash()')).toBe(cash);
  expect(ev(g2, 'memberState().exclusive.byStore["1"].days')).toBe(0);
});

test('口碑每周一笔：家庭客吃留位、游客与上班族等位不满', () => {
  const g = richGame();
  const fewRep = J(g, 'membSeatRepWeekly(GAME.state.stores.list[0], "few")');
  expect(fewRep.family).toBeGreaterThan(0);
  expect(fewRep.tourist).toBeLessThan(0);
  const manyRep = J(g, 'membSeatRepWeekly(GAME.state.stores.list[0], "many")');
  expect(manyRep.office).toBeLessThan(0);
  expect(manyRep.family).toBeLessThan(fewRep.family);
  // 留满一周那天真落 pending，未满周不落
  expect(J(g, 'GAME.mut.member.seatSet(1, "few")').ok).toBe(true);
  tickTo(g, 220);
  expect(ev(g, 'GAME.state.customers.pending.filter(function(p){ return p.kind === "memberSeat"; }).length')).toBe(0);
  tickTo(g, 221);
  const pend = J(g, 'GAME.state.customers.pending.filter(function(p){ return p.kind === "memberSeat"; })');
  expect(pend.length).toBeGreaterThanOrEqual(2);
  expect(pend.every(p => String(p.storeId) === '1')).toBe(true);
  expect(pend.find(p => p.seg === 'family').delta).toBeGreaterThan(0);
  expect(pend.find(p => p.seg === 'tourist').delta).toBeLessThan(0);
});

test('旧档自愈与存档往返：无 exclusive 字段补齐，留位读档照常结账', () => {
  const g = richGame();
  ev(g, `(function(){ var c = JSON.parse(JSON.stringify(GAME.state.member));
    delete c.exclusive; GAME.state.member = c; memberRestore(); })()`);
  expect(J(g, 'GAME.sel.memberSeats()').every(x => x.level === 'off')).toBe(true);
  expect(J(g, 'GAME.mut.member.seatSet(2, "some")').ok).toBe(true);
  ev(g, 'GAME.state.member = JSON.parse(JSON.stringify(GAME.state.member)); memberRestore();');
  expect(ev(g, 'memberState().exclusive.byStore["2"].level')).toBe('some');
  const plan = J(g, 'membSeatPlan(2, "some")');
  const cash = ev(g, 'GAME.sel.cash()');
  tickTo(g, 215);
  expect(ev(g, 'GAME.sel.cash()')).toBe(cash + plan.daily.net);
  expect(ev(g, 'membReconcile().ok')).toBe(true);
});

test('界面：留位入口齐全、按钮够大、文案无禁词、取消零副作用', () => {
  const g = richGame();
  put(g, '__el', { innerHTML: '', querySelectorAll: () => [] });
  ev(g, 'memberCenterHome(__el)');
  const html = g.__el.innerHTML;
  expect(html).toContain('高峰给会员留位');
  expect(html).toContain('data-memb-seat-store');
  for (const lv of ['few', 'some', 'many']) expect(html).toContain(`data-memb-seat="${lv}"`);
  expect(html).toContain('留几桌'); expect(html).toContain('留一排'); expect(html).toContain('留一大片');
  expect(html).toContain('银卡以上');
  expect(html).toContain('min-height:44px');
  for (const w of ['状态机', '权重', '系数', '模型口径', '指挥中心', '工作台皮肤', 'Agent', '模拟', '效用', '客层', '系统', '二期开放', '饱和']) {
    expect(html, '禁词：' + w).not.toContain(w);
  }
  const before = snap(g);
  ev(g, `window.confirm = function(){ return false; };
    var __btn = { dataset: { membSeat: 'few' }, addEventListener: function(ev2, fn){ __btn.fn = fn; } };
    var __el2 = { innerHTML: '', querySelectorAll: function(sel){ return sel === '[data-memb-seat]' ? [__btn] : []; } };
    memberCenterHome(__el2); __btn.fn();`);
  expect(snap(g)).toBe(before);
  ev(g, 'window.confirm = function(){ return true; }; __btn.fn();');
  expect(ev(g, 'memberState().exclusive.runs')).toBe(1);
  expect(ev(g, 'memberState().exclusive.byStore["1"].level')).toBe('few');
});
