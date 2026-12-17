/* twin v3.42 · 门店配送时效（store-delivery-ops.js）：每店
 * 外卖占比读订单流现账，平均送达/准时率/超时单先读已送到
 * 的外卖单原账、单少时按厨房压单+路上远近+天气确定性演
 * 算，账缺明说暂缺不编，只读不另造账；老板亲手高峰加派骑
 * 手（管四天）或开专送小队（管七天、门槛更高）真扣钱、同
 * 时至多三家、冷却、闲店/时效已好/账缺拒绝零副作用；后果
 * 只经 delivery342TrafficFactor 一处差额合并，与打包台/帮
 * 厨/补货/回访/设备食安合算守总上限多 2%、与宏观合算至多
 * 多一成，没办恒零开局零变化；坏档清洗（自报轮次零成本白
 * 拿好处清掉）、文案只写游戏世界的事。 */
import { test, expect } from 'vitest';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createGame, ev, put } from './harness.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const load = (g, f) => runInContext(fs.readFileSync(path.join(SB, f), 'utf8'), g, { filename: f });
function J(g, code) { return JSON.parse(ev(g, `JSON.stringify(${code})`)); }
const cash = g => ev(g, 'GAME.state.money.cash');
function fresh(cashAmt = 500000, withDelivery = true) {
  const g = createGame();
  load(g, 'delivery.js');          // 外卖原账（本文件只读原账、不调 delivState）
  load(g, 'equip-ops.js');         // 设备维保现账（设备食安出口要用）
  load(g, 'expiry-ops.js');        // 临期批次现账
  load(g, 'store-order-ops.js');   // 订单流/打包台出口
  load(g, 'kitchen-queue-ops.js'); // 厨房压单/帮厨出口
  load(g, 'order-inv-ops.js');     // 补货（已含在厨房出口里）
  load(g, 'order-review-ops.js');  // 差评回访出口
  load(g, 'store-equipsafe-ops.js'); // 设备食安出口
  if (withDelivery) load(g, 'store-delivery-ops.js');
  /* 第 214 天：广州1店外卖送得慢（准时率三成）；客村店送得
   * 稳；深圳店关着门；火锅店送得最慢（合算封顶用）；烘焙
   * 店送得慢但生意淡（闲店）；新店没营收没外卖账（暂缺）；
   * 北京店没送到的单、按厨房与路上预计偏慢。 */
  ev(g, `GAME.state.stores.list = [
    { id: 1, name: '行无疆·广州1店', city: '广州', kind: '粤菜', status: '营业中', seats: 60, staff: 14, area: 200, revenue: 9000, health: 62, rating: 4.0 },
    { id: 2, name: '行无疆·客村店', city: '广州', kind: '粤菜', status: '营业中', seats: 60, staff: 12, area: 200, revenue: 6000, health: 95, rating: 4.6 },
    { id: 3, name: '行无疆·深圳1店', city: '深圳', kind: '茶饮', status: '停业', seats: 40, staff: 8, area: 120, revenue: 0, health: 80 },
    { id: 4, name: '行无疆·火锅店', city: '成都', kind: '火锅', status: '营业中', seats: 80, staff: 18, area: 300, revenue: 12000, health: 72, rating: 4.1 },
    { id: 5, name: '行无疆·烘焙店', city: '杭州', kind: '烘焙', status: '营业中', seats: 30, staff: 6, area: 100, revenue: 900, health: 55, rating: 3.9 },
    { id: 6, name: '行无疆·新店', city: '广州', status: '营业中', seats: 50, staff: 10, area: 180 },
    { id: 7, name: '行无疆·北京1店', city: '北京', kind: '粤菜', status: '营业中', seats: 60, staff: 12, area: 200, revenue: 8000, health: 80, rating: 4.2,
      design: { layout: { take: 30 } } }
  ];
  GAME.state.money.cash = ${cashAmt};
  GAME.state.storeops = { roster: { byStore: {} } };
  GAME.state.customers = { journey: { stores: {
    1: { peakQueue: 36, peakDay: 214 }, 4: { peakQueue: 36, peakDay: 214 },
    7: { peakQueue: 36, peakDay: 214 } } } };
  GAME.state.sim2 = { cust: { dayStats: {} } };
  GAME.state.inventory.items = [
    ['五花肉（冷鲜）', '1,240 斤', '186 斤', 6.7, '正常']
  ];
  var NOW = 214 * 1440 + 630;
  function signed(id, storeId, elapsed, eta, comp) {
    return { id: id, storeId: storeId, type: 'delivery', state: 'signed', etaMin: eta,
      timeline: { placed: NOW - elapsed, signed: NOW },
      cost: { compensation: comp || 0 } };
  }
  GAME.state.delivery = {
    orders: [
      signed('D1', 1, 60, 38, 10), signed('D2', 1, 55, 38), signed('D3', 1, 50, 38),
      signed('D4', 1, 48, 38), signed('D5', 1, 45, 38), signed('D6', 1, 44, 38),
      signed('D7', 1, 40, 38), signed('D8', 1, 38, 38), signed('D9', 1, 35, 38),
      signed('D10', 1, 30, 38),
      { id: 'D11', storeId: 1, type: 'delivery', state: 'delivering', etaMin: 35,
        timeline: { placed: NOW - 50, signed: null }, cost: { compensation: 0 } },
      signed('D21', 2, 28, 35), signed('D22', 2, 28, 35), signed('D23', 2, 28, 35),
      signed('D24', 2, 28, 35), signed('D25', 2, 28, 35), signed('D26', 2, 28, 35),
      signed('D27', 2, 28, 35), signed('D28', 2, 28, 35), signed('D29', 2, 28, 35),
      signed('D30', 2, 28, 35),
      signed('D41', 4, 50, 35), signed('D42', 4, 50, 35), signed('D43', 4, 50, 35),
      signed('D44', 4, 50, 35), signed('D45', 4, 50, 35), signed('D46', 4, 50, 35),
      signed('D47', 4, 50, 35), signed('D48', 4, 50, 35), signed('D49', 4, 50, 35),
      signed('D50', 4, 50, 35),
      signed('D51', 5, 50, 35), signed('D52', 5, 50, 35), signed('D53', 5, 50, 35),
      signed('D54', 5, 50, 35), signed('D55', 5, 50, 35)
    ],
    riders: [
      { id: 'r1', storeId: 1, provider: 'self', status: 'idle' },
      { id: 'r2', storeId: 1, provider: 'self', status: 'toCustomer' },
      { id: 'r3', storeId: 1, provider: 'self', status: 'toStore' }
    ],
    zones: [{ storeId: 1, radiusKm: 4, districts: ['天河'] }],
    ledger: [],
    stats: { todayDeliv: 35, todayOnTime: 13, todayTimeout: 22, repurchase: 41 }
  };`);
  put(g, 'confirm', () => true);
  return g;
}
function setDay(g, day) { ev(g, `GAME.state.time.day = ${day}; gDay = ${day};`); }
const snap = g => J(g, `({ cash: GAME.state.money.cash,
  delivery342: (GAME.state.cross && GAME.state.cross.delivery342) || null,
  delivery: GAME.state.delivery || null,
  storeorder328: (GAME.state.cross && GAME.state.cross.storeorder328) || null,
  kitchen331: (GAME.state.cross && GAME.state.cross.kitchen331) || null,
  equipsafe339: (GAME.state.cross && GAME.state.cross.equipsafe339) || null })`);

test('开局零变化：只看配送时效不落键不动账，增量恒 0、来客恒 1', () => {
  const g = fresh();
  const before = snap(g);
  const v = J(g, 'delivery342View(1)');
  expect(v.known).toBe(true);
  const html = ev(g, 'delivery342CardHTML()');
  expect(html).toContain('配送时效');
  expect(J(g, 'delivery342Tick()')).toEqual({ ended: 0 });
  expect(ev(g, 'delivery342Bonus(1)')).toBe(0);
  expect(ev(g, 'delivery342TrafficFactor(1)')).toBe(1);
  expect(ev(g, 'storeOrderTrafficFactor(1)')).toBe(1);
  expect(ev(g, 'kitchen331TrafficFactor(1)')).toBe(1);
  expect(ev(g, 'orderReview336TrafficFactor(1)')).toBe(1);
  expect(ev(g, 'equipSafe339TrafficFactor(1)')).toBe(1);
  expect(snap(g)).toEqual(before); // 外卖原账也没被只看一眼动过
  expect(ev(g, 'GAME.state.cross.delivery342')).toBeUndefined();
});

test('时效读原账派生：占比/平均送达/准时率/超时单与预计赔付，同日同数', () => {
  const g = fresh();
  const v = J(g, 'delivery342View(1)');
  expect(J(g, 'delivery342View(1)')).toEqual(v); // 同一天同一家店读数每次一样
  expect(v.fromReal).toBe(true);
  expect(v.avgMin).toBe(45);          // 已送到 10 单平均 44.5 分钟
  expect(v.onTimePct).toBe(30);       // 10 单里 3 单准时
  expect(v.lateOrders).toBe(8);       // 送到超时 7 单 + 路上已超预计 1 单
  expect(v.expectedComp).toBe(80);    // 超时一单赔 ¥10
  expect(v.paidComp).toBe(10);
  expect(v.deliveryPct).toBe(21);     // 订单流现账的外卖占比
  expect(v.deliveryOrders).toBeGreaterThan(0);
  expect(v.riders).toBe(3);
  expect(v.ridersIdle).toBe(1);
  expect(v.radiusKm).toBe(4);
  expect(v.slowLabel).toBe('送得很慢');
  expect(v.actions.peak.can).toBe(true);
  expect(v.actions.dedicated.can).toBe(true);
  // 送得稳的店：准时率满、平均 28 分钟
  const fast = J(g, 'delivery342View(2)');
  expect(fast.avgMin).toBe(28);
  expect(fast.onTimePct).toBe(100);
  expect(fast.lateOrders).toBe(0);
  expect(fast.slowLabel).toBe('送得还稳');
  // 关店/没这家店明说，不摆假数
  const closed = J(g, 'delivery342View(3)');
  expect(closed.open).toBe(false);
  expect(closed.why).toContain('没在营业');
  expect(closed.avgMin).toBeNull();
  expect(J(g, 'delivery342View(99)').why).toContain('没找到');
});

test('没送到的单按厨房压单与路上远近预计，雨天更慢；账缺明说暂缺', () => {
  const g = fresh();
  const v = J(g, 'delivery342View(7)'); // 外卖档口大、厨房压单、没送到的单
  expect(v.known).toBe(true);
  expect(v.fromReal).toBe(false);
  expect(v.deliveryPct).toBe(37);
  expect(v.avgMin).toBe(36);
  expect(v.onTimePct).toBe(85);
  expect(v.lateOrders).toBe(14);
  expect(v.expectedComp).toBe(140);
  expect(v.sourceText).toContain('预计');
  expect(v.actions.peak.can).toBe(true);       // 偏慢，加派骑手够格
  expect(v.actions.dedicated.can).toBe(false); // 还没慢到开专送小队
  expect(v.actions.dedicated.why).toContain('先高峰加派骑手就够了');
  // 雨天路上慢一截，读数跟着变（天气账读得到才用）
  put(g, 'SIM', { weatherFactor: () => 0.7 });
  const rainy = J(g, 'delivery342View(7)');
  expect(rainy.avgMin).toBe(42);
  expect(rainy.weatherText).toContain('雨大路滑');
  // 没营收没外卖账的店：明说暂缺，两个动作都拒绝零副作用
  const bare = J(g, 'delivery342View(6)');
  expect(bare.known).toBe(false);
  expect(bare.avgMin).toBeNull();
  expect(bare.onTimePct).toBeNull();
  expect(bare.slowLabel).toBe('暂缺');
  const before = snap(g);
  const r = J(g, "delivery342Arrange(6, 'peak', {})");
  expect(r.ok).toBe(false);
  expect(r.msg).toContain('暂缺');
  expect(snap(g)).toEqual(before);
  // 外卖原账整本不在、营收也不在：照样暂缺不编
  ev(g, 'delete GAME.state.delivery;');
  expect(J(g, 'delivery342View(6)').known).toBe(false);
});

test('闲店/时效已好的店拒绝零副作用：不花冤枉钱', () => {
  const g = fresh();
  const idle = J(g, 'delivery342View(5)'); // 送得慢但日营收只有 900
  expect(idle.idle).toBe(true);
  expect(idle.actions.peak.can).toBe(false);
  expect(idle.actions.peak.why).toContain('生意淡');
  const fast = J(g, 'delivery342View(2)');
  expect(fast.actions.peak.can).toBe(false);
  expect(fast.actions.peak.why).toContain('白花钱');
  expect(fast.actions.dedicated.can).toBe(false);
  expect(fast.actions.dedicated.why).toContain('白花钱');
  const before = snap(g);
  expect(J(g, "delivery342Arrange(5, 'peak', {})").ok).toBe(false);
  expect(J(g, "delivery342Arrange(2, 'peak', {})").ok).toBe(false);
  expect(J(g, "delivery342Arrange(2, 'dedicated', {})").ok).toBe(false);
  expect(snap(g)).toEqual(before);
  expect(ev(g, 'GAME.state.cross.delivery342')).toBeUndefined();
});

test('亲手高峰加派骑手真扣钱管四天：明日起送得快些，增量至多多 0.5 个百分点', () => {
  const g = fresh();
  const v = J(g, 'delivery342View(1)');
  expect(v.actions.peak.cost).toBe(1560); // 底子 1200 + 60 座 × 6
  expect(v.actions.peak.bonus).toBe(0.005);
  const cash0 = cash(g);
  const r = J(g, "delivery342Arrange(1, 'peak', {})");
  expect(r.ok).toBe(true);
  expect(cash(g)).toBe(cash0 - 1560); // 真扣一次
  expect(r.msg).toContain('准时率约 30%');
  expect(r.msg).toContain('老客更愿意再点');
  expect(r.msg).toMatch(/\d{4}年\d{1,2}月\d{1,2}日/);
  expect(ev(g, 'delivery342Bonus(1)')).toBe(0); // 明天才起
  expect(ev(g, 'delivery342TrafficFactor(1)')).toBe(1);
  setDay(g, 215);
  expect(ev(g, 'delivery342Bonus(1)')).toBe(0.005);
  expect(ev(g, 'delivery342Bonus(1)')).toBeLessThanOrEqual(0.005);
  expect(ev(g, 'delivery342TrafficFactor(1)')).toBe(1.005); // 没别截时就是加派那截
  const active = J(g, 'delivery342View(1)');
  expect(active.activeRound).toBe(true);
  expect(active.activeKind).toBe('peak');
  expect(active.actions.dedicated.can).toBe(false); // 同一家店同一时间只办一轮
  setDay(g, 219); // 管 215–218，到期增量恒 0
  expect(ev(g, 'delivery342Bonus(1)')).toBe(0);
  expect(ev(g, 'delivery342TrafficFactor(1)')).toBe(1);
  expect(J(g, 'delivery342Tick()')).toEqual({ ended: 1 });
  expect(J(g, 'delivery342Tick()')).toEqual({ ended: 0 }); // 只记一次
});

test('亲手开专送小队真扣钱管七天：门槛更高，增量至多多 0.7 个百分点', () => {
  const g = fresh();
  const v = J(g, 'delivery342View(1)');
  expect(v.actions.dedicated.cost).toBe(4040); // 3200 + 60 座×14
  expect(v.actions.dedicated.bonus).toBe(0.007); // 吃满单独上限
  const cash0 = cash(g);
  const r = J(g, 'delivery342DedicatedTeam(1, {})');
  expect(r.ok).toBe(true);
  expect(cash(g)).toBe(cash0 - 4040);
  expect(r.msg).toContain('只跑这家店的单');
  setDay(g, 215);
  expect(ev(g, 'delivery342Bonus(1)')).toBe(0.007);
  expect(ev(g, 'delivery342TrafficFactor(1)')).toBe(1.007);
  setDay(g, 222); // 管 215–221
  expect(ev(g, 'delivery342Bonus(1)')).toBe(0);
  expect(J(g, 'delivery342Tick()')).toEqual({ ended: 1 });
});

test('拒绝零副作用：关店/重复安排/现金不够/假店/假办法都不动账不落键', () => {
  const g = fresh();
  const before = snap(g);
  expect(J(g, "delivery342Arrange(3, 'peak', {})").ok).toBe(false);   // 关着门
  expect(J(g, "delivery342Arrange(99, 'peak', {})").ok).toBe(false);  // 没这家店
  expect(J(g, "delivery342Arrange('__proto__', 'peak', {})").ok).toBe(false);
  expect(J(g, "delivery342Arrange({ id: 88, name: '假店', status: '营业中', revenue: 99999 }, 'peak', {})").ok).toBe(false);
  expect(J(g, "delivery342Arrange(1, 'gold', {})").ok).toBe(false);   // 假办法
  expect(snap(g)).toEqual(before);
  expect(ev(g, 'GAME.state.cross.delivery342')).toBeUndefined();
  expect(ev(g, '({}).polluted')).toBeUndefined();
  // 重复安排拒绝（已安排/正办着都拒，另一轮也拒）
  expect(J(g, "delivery342Arrange(1, 'peak', {})").ok).toBe(true);
  const after = snap(g);
  expect(J(g, "delivery342Arrange(1, 'peak', {})").ok).toBe(false);
  expect(J(g, "delivery342Arrange(1, 'dedicated', {})").ok).toBe(false);
  setDay(g, 215);
  expect(J(g, "delivery342Arrange(1, 'dedicated', {})").ok).toBe(false);
  expect(snap(g).cash).toBe(after.cash);
  expect(snap(g).delivery342.rounds.length).toBe(1);
  // 现金不够拒绝且不落键
  const poor = fresh(1000);
  const poorBefore = snap(poor);
  const r = J(poor, "delivery342Arrange(1, 'peak', {})");
  expect(r.ok).toBe(false);
  expect(r.reason).toBe('cash');
  expect(snap(poor)).toEqual(poorBefore);
  expect(ev(poor, 'GAME.state.cross.delivery342')).toBeUndefined();
});

test('同时至多三家：第四家够格也先等着，拒绝零副作用', () => {
  const g = fresh();
  ev(g, `GAME.state.stores.list.push(
    { id: 8, name: '行无疆·上海1店', status: '营业中', seats: 60, staff: 12, area: 200, revenue: 8000, health: 80 },
    { id: 9, name: '行无疆·杭州1店', status: '营业中', seats: 60, staff: 12, area: 200, revenue: 8000, health: 80 });
  var NOW = 214 * 1440 + 630;
  [8, 9].forEach(function (sid) {
    for (var i = 0; i < 5; i++) {
      GAME.state.delivery.orders.push({ id: 'DX' + sid + i, storeId: sid, type: 'delivery',
        state: 'signed', etaMin: 35, timeline: { placed: NOW - 50, signed: NOW },
        cost: { compensation: 0 } });
    }
  });`);
  expect(J(g, "delivery342Arrange(1, 'peak', {})").ok).toBe(true);
  expect(J(g, "delivery342Arrange(4, 'peak', {})").ok).toBe(true);
  expect(J(g, "delivery342Arrange(8, 'peak', {})").ok).toBe(true);
  const v9 = J(g, 'delivery342View(9)');
  expect(v9.actions.peak.can).toBe(false);
  expect(v9.actions.peak.why).toContain('三家店');
  const before = snap(g);
  expect(J(g, "delivery342Arrange(9, 'peak', {})").ok).toBe(false);
  expect(snap(g)).toEqual(before);
});

test('大额核对门：没确认一分不动，确认后才真扣钱', () => {
  const g = fresh();
  put(g, 'governanceMajorExecuteGate', (kind, fee, opts) =>
    (opts && opts.founderConfirmed) ? null
      : { needFounderConfirm: true, reason: '这件大事须你亲手拍板' });
  const before = snap(g);
  const blocked = J(g, "delivery342Arrange(1, 'dedicated', {})");
  expect(blocked.ok).toBe(false);
  expect(blocked.reason).toBe('gate');
  expect(blocked.needFounderConfirm).toBe(true);
  expect(snap(g)).toEqual(before);
  const cash0 = cash(g);
  expect(J(g, "delivery342Arrange(1, 'dedicated', { founderConfirmed: true })").ok).toBe(true);
  expect(cash(g)).toBeLessThan(cash0);
});

test('合算封顶 2% 不双计：打包台+帮厨+补货+回访+设备食安+骑手合起来至多多 2%', () => {
  const g = fresh();
  expect(J(g, 'storeOrderAddPacking(4)').ok).toBe(true);
  expect(J(g, 'kitchen331AddHelper(4, {})').ok).toBe(true);
  expect(J(g, 'orderInvRestock(4, {})').ok).toBe(true);
  expect(J(g, 'orderReview336FollowUp(4, {})').ok).toBe(true);
  expect(J(g, "equipSafe339Arrange(4, 'overhaul', {})").ok).toBe(true);
  expect(J(g, "delivery342Arrange(4, 'dedicated', {})").ok).toBe(true);
  setDay(g, 215);
  const packF = ev(g, 'storeOrderTrafficFactor(4)');
  const kitchenF = ev(g, 'kitchen331TrafficFactor(4)'); // 帮厨+补货已含在内
  const reviewF = ev(g, 'orderReview336TrafficFactor(4)');
  const safeF = ev(g, 'equipSafe339TrafficFactor(4)');
  const dvF = ev(g, 'delivery342TrafficFactor(4)');
  expect(packF).toBeGreaterThan(1);
  expect(kitchenF).toBeGreaterThan(1);
  expect(dvF).toBeGreaterThanOrEqual(1);
  expect(packF * kitchenF * reviewF * safeF * dvF).toBeLessThanOrEqual(1.0201);
  // 宏观形势拉满时几截加形势合起来至多多一成（既有出口在形势
  // 下自己也会让一截，须在形势下重读，不能拿形势前的数字乘）
  put(g, 'macroDemandFactor', () => 1.08);
  const packMacro = ev(g, 'storeOrderTrafficFactor(4)');
  const kitchenMacro = ev(g, 'kitchen331TrafficFactor(4)');
  const reviewMacro = ev(g, 'orderReview336TrafficFactor(4)');
  const safeMacro = ev(g, 'equipSafe339TrafficFactor(4)');
  const dvMacro = ev(g, 'delivery342TrafficFactor(4)');
  expect(1.08 * packMacro * kitchenMacro * reviewMacro * safeMacro * dvMacro)
    .toBeLessThanOrEqual(1.1001);
});

test('没办时既有出口逐位不变：本文件拼入前后同一数字', () => {
  const g = fresh(500000, false); // 还没拼入本文件
  expect(J(g, 'storeOrderAddPacking(1)').ok).toBe(true);
  expect(J(g, 'kitchen331AddHelper(1, {})').ok).toBe(true);
  expect(J(g, 'orderInvRestock(1, {})').ok).toBe(true);
  expect(J(g, 'orderReview336FollowUp(1, {})').ok).toBe(true);
  expect(J(g, "equipSafe339Arrange(1, 'overhaul', {})").ok).toBe(true);
  setDay(g, 215);
  const packBefore = ev(g, 'storeOrderTrafficFactor(1)');
  const kitchenBefore = ev(g, 'kitchen331TrafficFactor(1)');
  const reviewBefore = ev(g, 'orderReview336TrafficFactor(1)');
  const safeBefore = ev(g, 'equipSafe339TrafficFactor(1)');
  load(g, 'store-delivery-ops.js'); // 拼入但没办
  expect(ev(g, 'delivery342TrafficFactor(1)')).toBe(1);
  expect(ev(g, 'storeOrderTrafficFactor(1)')).toBe(packBefore);
  expect(ev(g, 'kitchen331TrafficFactor(1)')).toBe(kitchenBefore);
  expect(ev(g, 'orderReview336TrafficFactor(1)')).toBe(reviewBefore);
  expect(ev(g, 'equipSafe339TrafficFactor(1)')).toBe(safeBefore);
  expect(ev(g, 'GAME.state.cross.delivery342')).toBeUndefined(); // 看也不落键
  J(g, 'delivery342View(1)');
  ev(g, 'delivery342CardHTML()');
  expect(ev(g, 'delivery342TrafficFactor(1)')).toBe(1);
  expect(ev(g, 'equipSafe339TrafficFactor(1)')).toBe(safeBefore);
});

test('冷却防刷：加派办完歇六天、专送办完歇十天，歇着时拒绝零副作用', () => {
  const g = fresh();
  expect(J(g, "delivery342Arrange(1, 'peak', {})").ok).toBe(true); // 管 215–218，歇到 225
  setDay(g, 219);
  const resting = J(g, 'delivery342View(1)');
  expect(resting.actions.peak.can).toBe(false);
  expect(resting.actions.peak.why).toContain('缓一缓');
  const before = snap(g);
  expect(J(g, "delivery342Arrange(1, 'peak', {})").ok).toBe(false);
  expect(snap(g)).toEqual(before);
  setDay(g, 225);
  expect(J(g, 'delivery342View(1)').actions.peak.can).toBe(true); // 歇够了、外卖还慢
  const g2 = fresh();
  expect(J(g2, "delivery342Arrange(1, 'dedicated', {})").ok).toBe(true); // 管 215–221，歇到 232
  setDay(g2, 222);
  expect(J(g2, 'delivery342View(1)').actions.dedicated.why).toContain('缓一缓');
  setDay(g2, 232);
  expect(J(g2, 'delivery342View(1)').actions.dedicated.can).toBe(true);
});

test('坏档清洗与旧档兼容：自报轮次/原型键/天文数/过期复活都清掉', () => {
  const g = fresh();
  ev(g, `delivery342Restore(JSON.parse('{"v":9,"seq":1e9,"__proto__":{"polluted":1},"evil":1,' +
    '"rounds":[' +
    '{"id":"dv342-1","kind":"dedicated","storeId":1,"day":214,"startDay":215,"cost":1e9,"bonus":0.5,"avgMin":999,"onTimePct":999},' +
    '{"id":"dv342-2","kind":"peak","storeId":1,"day":215,"startDay":216,"cost":2000,"bonus":0.004},' +
    '{"id":"dv342-3","kind":"peak","storeId":2,"day":99,"startDay":100,"cost":2000,"bonus":0.004},' +
    '{"id":"dv342-4","kind":"gold","storeId":4,"day":214,"startDay":215,"cost":9000,"bonus":0.005},' +
    '{"id":"dv342-5","kind":"dedicated","storeId":4,"day":214,"startDay":215,"cost":10,"bonus":0.007},' +
    '{"id":"mine-6","kind":"dedicated","storeId":7,"day":214,"startDay":215,"cost":9000,"bonus":0.007},' +
    '{"id":"dv342-7","kind":"peak","storeId":7,"day":299,"startDay":300,"cost":2000,"bonus":0.005},' +
    '{"id":"dv342-8","kind":"peak","storeId":88,"day":214,"startDay":215,"cost":2000,"bonus":0.005},' +
    '{"id":"__proto__","kind":"peak","storeId":7,"day":214,"startDay":215,"cost":2000,"bonus":0.005}],' +
    '"cooldowns":{"__proto__":{"peak":99999},"1":{"peak":99999,"dedicated":"坏"}},' +
    '"stats":{"peak":1e9,"dedicated":1e9,"spent":1e12},"log":"坏"}'));`);
  const st = J(g, 'GAME.state.cross.delivery342');
  expect(st.evil).toBeUndefined();
  /* 只留真花过钱、日子合理的那轮：重叠/过期/假动作/没花钱/
   * 自报轮次号/排到远未来/假店/原型键轮次都清掉 */
  expect(st.rounds.length).toBe(1);
  expect(st.rounds[0].bonus).toBe(0.007); // 好处钳回专送小队单独上限
  expect(st.rounds[0].cost).toBe(12000);
  expect(st.rounds[0].avgMin).toBe(240);
  expect(st.rounds[0].endDay).toBe(222); // 管七天写死，不随坏档拉长
  expect(ev(g, '({}).polluted')).toBeUndefined();
  setDay(g, 215);
  expect(ev(g, 'delivery342Bonus(1)')).toBeLessThanOrEqual(0.007);
  expect(ev(g, 'delivery342TrafficFactor(1)')).toBeLessThanOrEqual(1.007);
  expect(ev(g, 'delivery342Bonus(7)')).toBe(0); // 自报轮次一分好处没有
  ev(g, 'delivery342Restore(undefined)'); // 旧档没有这一格
  expect(ev(g, 'GAME.state.cross.delivery342')).toBeUndefined();
  expect(ev(g, 'delivery342CardHTML()')).toContain('配送时效');
});

test('总部总览卡文案：各店时效摆清、账缺明说、按钮够大、日期年月日', () => {
  const g = fresh();
  const html = ev(g, 'delivery342CardHTML()');
  for (const bad of ['引擎', '模型', '状态机', 'LLM', '中台', '工作台皮肤', '模型口径', '系数', '封顶', '出口', 'AI']) {
    expect(html).not.toContain(bad);
  }
  expect(html).not.toMatch(/第\d+天/);
  for (const word of ['配送时效', '高峰加派骑手', '开专送小队', '准时率', '超时',
    '预计赔付', '暂缺', '送得很慢', '送得还稳', '老客更愿意再点']) {
    expect(html).toContain(word);
  }
  expect(html).toContain('min-height:44px');
  expect(html).toMatch(/\d{4}年\d{1,2}月\d{1,2}日/);
  expect(html).toContain('行无疆·广州1店');
  expect(html).toContain('行无疆·客村店');
  expect(html).toContain('送得最慢的是行无疆·火锅店');
  expect(html).toContain('▲'); // 状态带字带形，不只靠颜色
  expect(html).toContain('●');
  // 没有营业店时明说
  ev(g, 'GAME.state.stores.list.forEach(s => { s.status = "停业"; });');
  expect(ev(g, 'delivery342CardHTML()')).toContain('没有营业中的门店');
});
