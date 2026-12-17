/* twin v3.28 · 门店订单流（store-order-ops.js）：按座位/排队/
 * 时段/日营收确定性派生今日订单流读数（堂食/自取/外卖占比、
 * 厨房压单、出餐等待、放弃单估算），只读现账不另造营收账；
 * 老板亲手加派打包台/出餐口真扣小额、管三天、撤下歇四天，
 * 来客只经一处封顶多 2%，没动作恒 1、拒绝零副作用。 */
import { test, expect } from 'vitest';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createGame, ev } from './harness.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const load = (g, f) => runInContext(fs.readFileSync(path.join(SB, f), 'utf8'), g, { filename: f });
function J(g, code) { return JSON.parse(ev(g, `JSON.stringify(${code})`)); }
const cash = g => ev(g, 'GAME.state.money.cash');
function fresh(cashAmt = 500000) {
  const g = createGame(); // harness 已加载 store→hq→wb→talent→expand→appr→cross→proj→life
  load(g, 'store-order-ops.js');
  /* 第 214 天是周四：广州1店排队 36 人、日营收 ¥9,000 出餐压单；
   * 客村店偏闲跟得上；深圳店关着门。 */
  ev(g, `GAME.state.stores.list = [
    { id: 1, name: '行无疆·广州1店', city: '广州', health: 88, rating: 4.6, status: '营业中', seats: 60, staff: 14, revenue: 9000 },
    { id: 2, name: '行无疆·客村店', city: '广州', health: 90, rating: 4.4, status: '营业中', seats: 60, staff: 12, revenue: 2400 },
    { id: 3, name: '行无疆·深圳1店', city: '深圳', health: 90, rating: 4.4, status: '停业', seats: 60, staff: 12, revenue: 0 }
  ];
  GAME.state.money.cash = ${cashAmt};
  GAME.state.storeops = { roster: { byStore: {} } };
  GAME.state.customers = { journey: { stores: {
    1: { peakQueue: 36, peakDay: 214 }
  } } };
  GAME.state.sim2 = { cust: { dayStats: { 213: { 1: { arrived: 200, lost: 30 } } } } };`);
  return g;
}
function adv(g, n) { ev(g, `gDay += ${n};`); }
function snap(g) {
  return J(g, `({ cash: GAME.state.money.cash,
    storeorder328: (GAME.state.cross && GAME.state.cross.storeorder328) || null })`);
}

test('开局零变化：看订单流牌子不落键不动账，来客恒 1', () => {
  const g = fresh();
  const before = snap(g);
  const v = J(g, 'storeOrderView(1)');
  expect(v.orders).toBe(273); // 日营收 9000 ÷ 每单约 33
  expect(v.dinePct + v.pickupPct + v.deliveryPct).toBe(100);
  expect(v.dineOrders + v.pickupOrders + v.deliveryOrders).toBe(v.orders);
  const html = ev(g, 'storeOrderCardHTML()');
  expect(html).toContain('压单约');
  expect(J(g, 'storeOrderTick()')).toEqual({ ended: 0 });
  expect(ev(g, 'storeOrderTrafficFactor(1)')).toBe(1);
  expect(ev(g, 'storeOrderTrafficFactor(2)')).toBe(1);
  expect(snap(g)).toEqual(before);
  expect(ev(g, 'GAME.state.cross.storeorder328')).toBeUndefined();
});

test('订单流读数确定性派生：忙店压单等待放弃都高，闲店跟得上', () => {
  const g = fresh();
  const busy = J(g, 'storeOrderView(1)');
  const again = J(g, 'storeOrderView(1)');
  expect(again).toEqual(busy); // 同一天同一家店，读数每次一样
  expect(busy.kitchenQueue).toBe(18);
  expect(busy.waitMin).toBeGreaterThanOrEqual(14);
  expect(busy.abandon).toBe(30); // 这两天真记下的等位走掉人数
  expect(busy.abandonFromReal).toBe(true);
  expect(busy.pressed).toBe(true);
  expect(busy.can).toBe(true);
  const idle = J(g, 'storeOrderView(2)');
  expect(idle.kitchenQueue).toBeLessThan(busy.kitchenQueue);
  expect(idle.waitMin).toBeLessThan(busy.waitMin);
  expect(idle.abandonFromReal).toBe(false); // 没真记录就按等待估
  expect(idle.pressed).toBe(false);
  expect(idle.can).toBe(false);
  expect(idle.why).toContain('还跟得上');
  // 外卖档口大的店，外卖自取占比更高；周末堂食更多
  ev(g, `GAME.state.stores.list[0].design = { layout: { dine: 40, kitchen: 25, room: 5, take: 30 } };`);
  const bigTake = J(g, 'storeOrderView(1)');
  expect(bigTake.deliveryPct).toBeGreaterThan(busy.deliveryPct);
  expect(bigTake.pickupPct).toBeGreaterThan(busy.pickupPct);
  const sat = J(g, 'storeOrderView(1, 216)'); // 周六
  expect(sat.periodName).toContain('周末');
  expect(sat.deliveryPct).toBeLessThan(bigTake.deliveryPct);
  // 排班精简出餐更慢、充足更快
  ev(g, `GAME.state.storeops.roster.byStore[1] =
    { storeId: 1, mode: 'lean', sinceDay: 200, lastSettleDay: 214 };`);
  expect(J(g, 'storeOrderView(1)').waitMin).toBeGreaterThan(bigTake.waitMin);
  ev(g, `GAME.state.storeops.roster.byStore[1].mode = 'full';`);
  expect(J(g, 'storeOrderView(1)').waitMin).toBeLessThan(bigTake.waitMin);
});

test('加派打包台真扣小额管三天：明天起来客多一截，撤下后歇四天', () => {
  const g = fresh();
  const v = J(g, 'storeOrderView(1)');
  expect(v.cost).toBe((260 + 60 * 2) * 3); // 每天底子加座位，管三天
  expect(snap(g).storeorder328).toBeNull(); // 预检纯读不落键
  const r = J(g, 'storeOrderAddPacking(1)');
  expect(r.ok).toBe(true);
  expect(r.cost).toBe(1140);
  expect(cash(g)).toBe(500000 - 1140);
  expect(r.msg).toContain('打包台和出餐口加派上了');
  expect(r.msg).toMatch(/\d{4}年\d{1,2}月\d{1,2}日/);
  // 今天还没起，来客不动；明天起多一截且不超封顶
  expect(ev(g, 'storeOrderTrafficFactor(1)')).toBe(1);
  adv(g, 1); // 215 加派第一天
  const f = ev(g, 'storeOrderTrafficFactor(1)');
  expect(f).toBeGreaterThan(1.01);
  expect(f).toBeLessThanOrEqual(1.02);
  expect(ev(g, 'storeOrderTrafficFactor(2)')).toBe(1); // 只帮这一家
  const active = J(g, 'storeOrderView(1)');
  expect(active.active).toBe(true);
  expect(active.kitchenQueue).toBeLessThan(18); // 有人专管，压单轻一截
  adv(g, 3); // 218 已撤下（管 215–217）
  expect(ev(g, 'storeOrderTrafficFactor(1)')).toBe(1);
  expect(J(g, 'storeOrderTick()')).toEqual({ ended: 1 });
  expect(J(g, 'storeOrderTick()')).toEqual({ ended: 0 }); // 重复日界不重复记
  // 撤下后歇四天：歇着的时候拒绝且零副作用，歇完压单还在就能再加
  const before = snap(g);
  const blocked = J(g, 'storeOrderAddPacking(1)');
  expect(blocked.ok).toBe(false);
  expect(blocked.msg).toContain('歇一歇');
  expect(snap(g)).toEqual(before);
  adv(g, 4); // 222 歇完
  ev(g, `GAME.state.customers.journey.stores[1].peakDay = gDay;`);
  expect(J(g, 'storeOrderAddPacking(1)').ok).toBe(true);
  expect(cash(g)).toBe(500000 - 1140 * 2);
});

test('封顶防改坏：好处写成天文数也只多 2%，关门店恒 1', () => {
  const g = fresh();
  J(g, 'storeOrderAddPacking(1)');
  ev(g, 'GAME.state.cross.storeorder328.rounds[0].bonus = 0.5;');
  adv(g, 1);
  expect(ev(g, 'storeOrderTrafficFactor(1)')).toBe(1.02);
  ev(g, `GAME.state.stores.list[0].status = '停业';`);
  expect(ev(g, 'storeOrderTrafficFactor(1)')).toBe(1);
});

test('拒绝零副作用：闲店/关门店/重复加派/现金不够都不动账不落键', () => {
  const g = fresh();
  const before = snap(g);
  expect(J(g, 'storeOrderAddPacking(2)').ok).toBe(false); // 出餐跟得上
  expect(J(g, 'storeOrderAddPacking(3)').ok).toBe(false); // 没在营业
  expect(J(g, 'storeOrderAddPacking(99)').ok).toBe(false); // 没这家店
  expect(snap(g)).toEqual(before);
  expect(ev(g, 'GAME.state.cross.storeorder328')).toBeUndefined();

  J(g, 'storeOrderAddPacking(1)');
  const after = snap(g);
  const again = J(g, 'storeOrderAddPacking(1)'); // 已经安排好了
  expect(again.ok).toBe(false);
  expect(snap(g)).toEqual(after);

  const poor = fresh(100);
  const poorBefore = snap(poor);
  const r = J(poor, 'storeOrderAddPacking(1)'); // 要 ¥1,140，现金只有 100
  expect(r.ok).toBe(false);
  expect(r.reason).toBe('cash');
  expect(snap(poor)).toEqual(poorBefore);
  expect(ev(poor, 'GAME.state.cross.storeorder328')).toBeUndefined();
});

test('坏档清洗与旧档兼容：原型键/重叠轮次/天文数收回界内', () => {
  const g = fresh();
  ev(g, `storeOrderRestore(JSON.parse('{"v":9,"seq":1e9,"rounds":[' +
    '{"id":"a","storeId":1,"startDay":215,"bonus":0.5,"cost":1e9},' +
    '{"id":"a","storeId":1,"startDay":216,"bonus":0.01},' +
    '{"id":"b","storeId":1,"startDay":216,"bonus":0.01},' +
    '{"id":"__proto__","storeId":2,"startDay":215,"bonus":0.01}],' +
    '"cooldowns":{"__proto__":99999,"1":99999,"x":220},' +
    '"stats":{"arranged":1e9,"spent":1e12},"log":"坏"}'));`);
  const st = J(g, 'GAME.state.cross.storeorder328');
  expect(st.rounds.length).toBe(1); // 重复 id 与同店重叠轮次都丢掉
  expect(st.rounds[0].bonus).toBe(0.02); // 好处钳回封顶
  expect(st.rounds[0].endDay).toBe(218); // 管三天写死，不随坏档拉长
  expect(st.cooldowns).toEqual({ 1: 228 }); // 原型键与陌生键丢掉，天数钳回界内
  expect(ev(g, '({}).polluted')).toBeUndefined();
  adv(g, 1); // 215 轮次生效中
  expect(ev(g, 'storeOrderTrafficFactor(1)')).toBe(1.02);
  ev(g, 'storeOrderRestore(undefined)'); // 旧档没有这一格
  expect(ev(g, 'GAME.state.cross.storeorder328')).toBeUndefined();
  expect(ev(g, 'storeOrderTrafficFactor(1)')).toBe(1);
  expect(ev(g, 'storeOrderCardHTML()')).toContain('压单约');
});

test('文案只写游戏世界的事：三段条齐全、按钮够大、日期写年月日', () => {
  const g = fresh();
  ev(g, 'storeOrderPick(1)');
  const html = ev(g, 'storeOrderCardHTML()');
  for (const bad of ['引擎', '模型', '状态机', 'LLM', '中台', '工作台皮肤', '模型口径', '系数', '封顶', 'AI']) {
    expect(html).not.toContain(bad);
  }
  expect(html).not.toMatch(/第\d+天/);
  expect(html).toContain('堂食');
  expect(html).toContain('自取');
  expect(html).toContain('外卖');
  expect(html).toContain('厨房手里压着');
  expect(html).toContain('加派打包台 / 出餐口');
  expect(html).toContain('min-height:44px');
  expect(html).toContain('行无疆·广州1店');
  expect(html).toMatch(/\d{4}年\d{1,2}月\d{1,2}日/);
  // 加派后牌子上的回执也只说游戏世界的事
  J(g, 'storeOrderAddPacking(1)');
  const after = ev(g, 'storeOrderCardHTML()');
  expect(after).toContain('打包台和出餐口加派上了');
  expect(after).not.toMatch(/第\d+天/);
});
