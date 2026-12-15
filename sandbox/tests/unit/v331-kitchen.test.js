/* twin v3.31 · 门店厨房队列（kitchen-queue-ops.js）：在订单流
 * 之上按座位/排班厨师数/外卖档口/订单流占比确定性派生备菜/
 * 烹制/打包三道工序队列、出餐等待、压单店名单、放弃风险，
 * 只读现账不另造营收账；老板亲手加派临时帮厨真扣钱管四天、
 * 撤下歇五天，来客只经一处至多多 1.5%、与打包台合起来至多
 * 多 2%，没动作恒 1、拒绝零副作用。 */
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
  load(g, 'store-order-ops.js'); // 打包台先拼入，帮厨与它合算来客
  load(g, 'kitchen-queue-ops.js');
  /* 第 214 天是周四：广州1店排队 36 人、日营收 ¥9,000 后厨压单；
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
    kitchen331: (GAME.state.cross && GAME.state.cross.kitchen331) || null,
    storeorder328: (GAME.state.cross && GAME.state.cross.storeorder328) || null })`);
}

test('开局零变化：看后厨牌子不落键不动账，来客恒 1', () => {
  const g = fresh();
  const before = snap(g);
  const v = J(g, 'kitchen331View(1)');
  expect(v.orders).toBe(273); // 日营收 9000 ÷ 每单约 33，与订单流同一把尺
  expect(v.dinePct + v.pickupPct + v.deliveryPct).toBe(100);
  const html = ev(g, 'kitchenCardHTML()');
  expect(html).toContain('后厨压约');
  expect(J(g, 'kitchen331Tick()')).toEqual({ ended: 0 });
  expect(ev(g, 'kitchen331TrafficFactor(1)')).toBe(1);
  expect(ev(g, 'kitchen331TrafficFactor(2)')).toBe(1);
  expect(snap(g)).toEqual(before);
  expect(ev(g, 'GAME.state.cross.kitchen331')).toBeUndefined();
});

test('三道工序确定性派生：分单正好是压单总数，烹制最堵，压单名单认得出忙店', () => {
  const g = fresh();
  const busy = J(g, 'kitchen331View(1)');
  expect(J(g, 'kitchen331View(1)')).toEqual(busy); // 同一天同一家店，读数每次一样
  expect(busy.kitchenQueue).toBe(18);
  expect(busy.stages.map(s => s.name)).toEqual(['备菜', '烹制', '打包']);
  expect(busy.stages.reduce((a, s) => a + s.queue, 0)).toBe(busy.kitchenQueue);
  expect(busy.stages[1].queue).toBeGreaterThan(busy.stages[0].queue);
  expect(busy.stages[1].queue).toBeGreaterThan(busy.stages[2].queue);
  expect(busy.bottleneck).toBe('cook');
  expect(busy.bottleneckName).toBe('烹制');
  expect(busy.cooks).toBe(4.7); // 店员 14 人，灶上约三分之一
  expect(busy.waitMin).toBe(14);
  expect(busy.abandon).toBe(30); // 这两天真记下的等位走掉人数
  expect(busy.abandonFromReal).toBe(true);
  expect(busy.abandonRiskName).toBe('中');
  expect(busy.pressed).toBe(true);
  expect(busy.can).toBe(true);
  const idle = J(g, 'kitchen331View(2)');
  expect(idle.kitchenQueue).toBeLessThan(busy.kitchenQueue);
  expect(idle.stages.reduce((a, s) => a + s.queue, 0)).toBe(idle.kitchenQueue);
  expect(idle.waitMin).toBeLessThan(busy.waitMin);
  expect(idle.abandonFromReal).toBe(false); // 没真记录就按等待估
  expect(idle.abandonRiskName).toBe('低');
  expect(idle.pressed).toBe(false);
  expect(idle.can).toBe(false);
  expect(idle.why).toContain('还跟得上');
  // 压单店名单：只有忙店，关门店不进名单
  const pressed = J(g, 'kitchen331Pressed().map(v => v.store.id)');
  expect(pressed).toEqual([1]);
  // 外卖档口大的店，打包那道压的单更多
  ev(g, `GAME.state.stores.list[0].design = { layout: { dine: 35, kitchen: 25, room: 5, take: 35 } };`);
  const bigTake = J(g, 'kitchen331View(1)');
  expect(bigTake.deliveryPct).toBeGreaterThan(busy.deliveryPct);
  expect(bigTake.stages[2].queue).toBeGreaterThan(busy.stages[2].queue);
  // 排班精简灶上人少出餐更慢、充足更快
  ev(g, `GAME.state.storeops.roster.byStore[1] =
    { storeId: 1, mode: 'lean', sinceDay: 200, lastSettleDay: 214 };`);
  const lean = J(g, 'kitchen331View(1)');
  expect(lean.cooks).toBeLessThan(bigTake.cooks);
  expect(lean.waitMin).toBeGreaterThan(bigTake.waitMin);
  ev(g, `GAME.state.storeops.roster.byStore[1].mode = 'full';`);
  expect(J(g, 'kitchen331View(1)').waitMin).toBeLessThan(bigTake.waitMin);
});

test('后厨宽窄只影响等待一处：太挤出餐慢、宽敞出餐快', () => {
  const g = fresh();
  const base = J(g, 'kitchen331View(1)'); // 没设计过按寻常样子
  expect(base.kitchenPct).toBe(25);
  ev(g, `GAME.state.stores.list[0].design = { layout: { dine: 70, kitchen: 10, room: 5, take: 10 } };`);
  const cramped = J(g, 'kitchen331View(1)');
  expect(cramped.waitMin).toBeGreaterThan(base.waitMin);
  expect(cramped.kitchenQueue).toBe(base.kitchenQueue); // 只慢等待，不多压单
  ev(g, `GAME.state.stores.list[0].design.layout.kitchen = 40;`);
  const roomy = J(g, 'kitchen331View(1)');
  expect(roomy.waitMin).toBeLessThan(base.waitMin);
  expect(roomy.kitchenQueue).toBe(base.kitchenQueue);
});

test('加派临时帮厨真扣钱管四天：明天起来客多一截，撤下后歇五天', () => {
  const g = fresh();
  const v = J(g, 'kitchen331View(1)');
  expect(v.cost).toBe((360 + 60 * 2) * 4); // 每天底子加座位，管四天
  expect(snap(g).kitchen331).toBeNull(); // 预检纯读不落键
  const r = J(g, 'kitchen331AddHelper(1)');
  expect(r.ok).toBe(true);
  expect(r.cost).toBe(1920);
  expect(cash(g)).toBe(500000 - 1920);
  expect(r.msg).toContain('临时帮厨加派上了');
  expect(r.msg).toMatch(/\d{4}年\d{1,2}月\d{1,2}日/);
  // 今天还没起，来客不动；明天起多一截且不超 1.5%
  expect(ev(g, 'kitchen331TrafficFactor(1)')).toBe(1);
  adv(g, 1); // 215 帮厨第一天
  const f = ev(g, 'kitchen331TrafficFactor(1)');
  expect(f).toBeGreaterThan(1.01);
  expect(f).toBeLessThanOrEqual(1.015);
  expect(ev(g, 'kitchen331TrafficFactor(2)')).toBe(1); // 只帮这一家
  const active = J(g, 'kitchen331View(1)');
  expect(active.active).toBe(true);
  expect(active.kitchenQueue).toBeLessThan(18); // 多两双手，压单轻一截
  expect(active.waitMin).toBeLessThan(14);
  adv(g, 4); // 219 已撤下（管 215–218）
  expect(ev(g, 'kitchen331TrafficFactor(1)')).toBe(1);
  expect(J(g, 'kitchen331Tick()')).toEqual({ ended: 1 });
  expect(J(g, 'kitchen331Tick()')).toEqual({ ended: 0 }); // 重复日界不重复记
  // 撤下后歇五天：歇着的时候拒绝且零副作用，歇完压单还在就能再加
  const before = snap(g);
  const blocked = J(g, 'kitchen331AddHelper(1)');
  expect(blocked.ok).toBe(false);
  expect(blocked.msg).toContain('歇一歇');
  expect(snap(g)).toEqual(before);
  adv(g, 5); // 224 歇完
  ev(g, `GAME.state.customers.journey.stores[1].peakDay = gDay;`);
  expect(J(g, 'kitchen331AddHelper(1)').ok).toBe(true);
  expect(cash(g)).toBe(500000 - 1920 * 2);
});

test('与打包台共用总上限：两边都加派，合起来至多多 2%', () => {
  const g = fresh();
  expect(J(g, 'storeOrderAddPacking(1)').ok).toBe(true);
  expect(J(g, 'kitchen331AddHelper(1)').ok).toBe(true);
  expect(cash(g)).toBe(500000 - 1140 - 1920); // 两笔钱各扣各的
  adv(g, 1); // 两边都生效
  const packF = ev(g, 'storeOrderTrafficFactor(1)');
  const helpF = ev(g, 'kitchen331TrafficFactor(1)');
  expect(packF).toBeGreaterThan(1.015);
  expect(helpF).toBeGreaterThanOrEqual(1);
  expect(helpF).toBeLessThan(1.015); // 打包台已多带一截，帮厨只补一点
  expect(packF * helpF).toBeLessThanOrEqual(1.0201); // 合起来至多多 2%
  // 好处写成天文数也只多 1.5%（打包台撤下后单看帮厨）
  ev(g, 'GAME.state.cross.kitchen331.rounds[0].bonus = 0.5;');
  ev(g, 'storeOrderRestore(undefined)');
  expect(ev(g, 'kitchen331TrafficFactor(1)')).toBe(1.015);
  ev(g, `GAME.state.stores.list[0].status = '停业';`);
  expect(ev(g, 'kitchen331TrafficFactor(1)')).toBe(1); // 关门店恒 1
});

test('拒绝零副作用：闲店/关门店/重复加派/现金不够都不动账不落键', () => {
  const g = fresh();
  const before = snap(g);
  expect(J(g, 'kitchen331AddHelper(2)').ok).toBe(false); // 后厨跟得上
  expect(J(g, 'kitchen331AddHelper(3)').ok).toBe(false); // 没在营业
  expect(J(g, 'kitchen331AddHelper(99)').ok).toBe(false); // 没这家店
  expect(snap(g)).toEqual(before);
  expect(ev(g, 'GAME.state.cross.kitchen331')).toBeUndefined();

  J(g, 'kitchen331AddHelper(1)');
  const after = snap(g);
  const again = J(g, 'kitchen331AddHelper(1)'); // 已经安排好了
  expect(again.ok).toBe(false);
  expect(snap(g)).toEqual(after);

  const poor = fresh(100);
  const poorBefore = snap(poor);
  const r = J(poor, 'kitchen331AddHelper(1)'); // 要 ¥1,920，现金只有 100
  expect(r.ok).toBe(false);
  expect(r.reason).toBe('cash');
  expect(snap(poor)).toEqual(poorBefore);
  expect(ev(poor, 'GAME.state.cross.kitchen331')).toBeUndefined();
});

test('坏档清洗与旧档兼容：原型键/重叠轮次/天文数收回界内', () => {
  const g = fresh();
  ev(g, `kitchen331Restore(JSON.parse('{"v":9,"seq":1e9,"rounds":[' +
    '{"id":"a","storeId":1,"startDay":215,"bonus":0.5,"cost":1e9},' +
    '{"id":"a","storeId":1,"startDay":216,"bonus":0.01},' +
    '{"id":"b","storeId":1,"startDay":216,"bonus":0.01},' +
    '{"id":"__proto__","storeId":2,"startDay":215,"bonus":0.01}],' +
    '"cooldowns":{"__proto__":99999,"1":99999,"x":220},' +
    '"stats":{"arranged":1e9,"spent":1e12},"log":"坏"}'));`);
  const st = J(g, 'GAME.state.cross.kitchen331');
  expect(st.rounds.length).toBe(1); // 重复 id 与同店重叠轮次都丢掉
  expect(st.rounds[0].bonus).toBe(0.015); // 好处钳回上限
  expect(st.rounds[0].endDay).toBe(219); // 管四天写死，不随坏档拉长
  expect(st.cooldowns).toEqual({ 1: 230 }); // 原型键与陌生键丢掉，天数钳回界内
  expect(ev(g, '({}).polluted')).toBeUndefined();
  adv(g, 1); // 215 轮次生效中
  expect(ev(g, 'kitchen331TrafficFactor(1)')).toBe(1.015);
  ev(g, 'kitchen331Restore(undefined)'); // 旧档没有这一格
  expect(ev(g, 'GAME.state.cross.kitchen331')).toBeUndefined();
  expect(ev(g, 'kitchen331TrafficFactor(1)')).toBe(1);
  expect(ev(g, 'kitchenCardHTML()')).toContain('后厨压约');
});

test('文案只写游戏世界的事：三道工序齐全、按钮够大、日期写年月日', () => {
  const g = fresh();
  ev(g, 'kitchen331Pick(1)');
  const html = ev(g, 'kitchenCardHTML()');
  for (const bad of ['引擎', '模型', '状态机', 'LLM', '中台', '工作台皮肤', '模型口径', '系数', '封顶', 'AI']) {
    expect(html).not.toContain(bad);
  }
  expect(html).not.toMatch(/第\d+天/);
  expect(html).toContain('备菜');
  expect(html).toContain('烹制');
  expect(html).toContain('打包');
  expect(html).toContain('最堵');
  expect(html).toContain('压单最厉害的是');
  expect(html).toContain('加派临时帮厨');
  expect(html).toContain('min-height:44px');
  expect(html).toContain('行无疆·广州1店');
  expect(html).toMatch(/\d{4}年\d{1,2}月\d{1,2}日/);
  // 加派后牌子上的回执也只说游戏世界的事
  J(g, 'kitchen331AddHelper(1)');
  const after = ev(g, 'kitchenCardHTML()');
  expect(after).toContain('临时帮厨加派上了');
  expect(after).not.toMatch(/第\d+天/);
});
