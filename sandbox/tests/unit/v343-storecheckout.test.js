/* twin v3.43 · 门店收银结算（store-checkout-ops.js）：每店
 * 结账方式构成（扫码/刷卡/现金/储值）读订单流占比、会员储
 * 值余额与客单派生，储值账缺明说暂缺；高峰结账排队等待读
 * 订单流排队峰值与到柜台单量，退款退单率外卖那截读已了结
 * 外卖单原账、其余预计，账缺明说暂缺不编，只读不另造账；
 * 老板亲手加派收银（管四天）或上自助结账（管十四天、门槛
 * 更高）真扣钱、同时至多三家、冷却、闲店/结账已顺畅/账缺
 * 拒绝零副作用；后果只经 storeCheckout343TrafficFactor 一
 * 处差额合并，与打包台/帮厨/补货/回访/设备食安/配送合算
 * 守总上限多 2%、与宏观合算至多多一成，没办恒零开局零变
 * 化；坏档清洗（自报轮次零成本白拿好处清掉）、文案只写游
 * 戏世界的事。 */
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
function fresh(cashAmt = 500000, withCheckout = true) {
  const g = createGame();
  load(g, 'delivery.js');          // 外卖原账（本文件只读原账、不调 delivState）
  load(g, 'equip-ops.js');         // 设备维保现账（设备食安出口要用）
  load(g, 'expiry-ops.js');        // 临期批次现账
  load(g, 'store-order-ops.js');   // 订单流/打包台出口
  load(g, 'kitchen-queue-ops.js'); // 厨房压单/帮厨出口
  load(g, 'order-inv-ops.js');     // 补货（已含在厨房出口里）
  load(g, 'order-review-ops.js');  // 差评回访出口
  load(g, 'store-equipsafe-ops.js'); // 设备食安出口
  load(g, 'store-delivery-ops.js');  // 配送出口
  if (withCheckout) load(g, 'store-checkout-ops.js');
  /* 第 214 天：广州1店高峰结账偏慢；客村店结账顺畅；深圳店
   * 关着门；火锅店排长队、退单高（合算封顶用）；烘焙店排队
   * 但生意淡（闲店）；新店没营收（暂缺）；北京店外卖占比高、
   * 结账偏慢。会员储值余额全公司 26 万。 */
  ev(g, `GAME.state.stores.list = [
    { id: 1, name: '行无疆·广州1店', city: '广州', kind: '粤菜', status: '营业中', seats: 60, staff: 14, area: 200, revenue: 9000, health: 62, rating: 4.0 },
    { id: 2, name: '行无疆·客村店', city: '广州', kind: '粤菜', status: '营业中', seats: 60, staff: 12, area: 200, revenue: 6000, health: 95, rating: 4.6 },
    { id: 3, name: '行无疆·深圳1店', city: '深圳', kind: '茶饮', status: '停业', seats: 40, staff: 8, area: 120, revenue: 0, health: 80 },
    { id: 4, name: '行无疆·火锅店', city: '成都', kind: '火锅', status: '营业中', seats: 80, staff: 16, area: 300, revenue: 14000, health: 68, rating: 3.8 },
    { id: 5, name: '行无疆·烘焙店', city: '杭州', kind: '烘焙', status: '营业中', seats: 30, staff: 6, area: 100, revenue: 900, health: 55, rating: 3.9 },
    { id: 6, name: '行无疆·新店', city: '广州', status: '营业中', seats: 50, staff: 10, area: 180 },
    { id: 7, name: '行无疆·北京1店', city: '北京', kind: '粤菜', status: '营业中', seats: 60, staff: 12, area: 200, revenue: 8000, health: 80, rating: 4.2,
      design: { layout: { take: 30 } } }
  ];
  GAME.state.money.cash = ${cashAmt};
  GAME.state.storeops = { roster: { byStore: {} } };
  GAME.state.customers = { journey: { stores: {
      1: { peakQueue: 36, peakDay: 214 }, 2: { peakQueue: 4, peakDay: 214 },
      4: { peakQueue: 64, peakDay: 214 }, 5: { peakQueue: 30, peakDay: 214 },
      7: { peakQueue: 36, peakDay: 214 } } },
    members: { total: 8000, stored: 260000 } };
  GAME.state.member = { total: 8000, stored: { balance: 260000 } };
  GAME.state.sim2 = { cust: { dayStats: {} } };
  GAME.state.inventory.items = [
    ['五花肉（冷鲜）', '1,240 斤', '186 斤', 6.7, '正常']
  ];
  var NOW = 214 * 1440 + 630;
  function signed(id, storeId, elapsed, eta) {
    return { id: id, storeId: storeId, type: 'delivery', state: 'signed', etaMin: eta,
      timeline: { placed: NOW - elapsed, signed: NOW },
      cost: { compensation: 0 } };
  }
  GAME.state.delivery = { orders: [], riders: [], zones: [], ledger: [], stats: {} };
  for (var i = 0; i < 10; i++) GAME.state.delivery.orders.push(signed('D1' + i, 1, 50, 35));
  for (var j = 0; j < 19; j++) GAME.state.delivery.orders.push(signed('D4' + j, 4, 50, 35));
  GAME.state.delivery.orders.push({ id: 'D4X', storeId: 4, type: 'delivery',
    state: 'cancelled', etaMin: 35, timeline: { placed: NOW - 50, signed: null },
    cost: { compensation: 0 } });`);
  put(g, 'confirm', () => true);
  return g;
}
function setDay(g, day) { ev(g, `GAME.state.time.day = ${day}; gDay = ${day};`); }
const snap = g => J(g, `({ cash: GAME.state.money.cash,
  storecheckout343: (GAME.state.cross && GAME.state.cross.storecheckout343) || null,
  delivery: GAME.state.delivery || null,
  member: GAME.state.member || null,
  delivery342: (GAME.state.cross && GAME.state.cross.delivery342) || null,
  storeorder328: (GAME.state.cross && GAME.state.cross.storeorder328) || null,
  kitchen331: (GAME.state.cross && GAME.state.cross.kitchen331) || null,
  equipsafe339: (GAME.state.cross && GAME.state.cross.equipsafe339) || null })`);

test('开局零变化：只看收银结算不落键不动账，增量恒 0、来客恒 1', () => {
  const g = fresh();
  const before = snap(g);
  const v = J(g, 'storeCheckout343View(1)');
  expect(v.known).toBe(true);
  const html = ev(g, 'storeCheckout343CardHTML()');
  expect(html).toContain('收银结算');
  expect(J(g, 'storeCheckout343Tick()')).toEqual({ ended: 0 });
  expect(ev(g, 'storeCheckout343Bonus(1)')).toBe(0);
  expect(ev(g, 'storeCheckout343TrafficFactor(1)')).toBe(1);
  expect(ev(g, 'storeOrderTrafficFactor(1)')).toBe(1);
  expect(ev(g, 'kitchen331TrafficFactor(1)')).toBe(1);
  expect(ev(g, 'orderReview336TrafficFactor(1)')).toBe(1);
  expect(ev(g, 'equipSafe339TrafficFactor(1)')).toBe(1);
  expect(ev(g, 'delivery342TrafficFactor(1)')).toBe(1);
  expect(snap(g)).toEqual(before); // 外卖原账与会员账也没被只看一眼动过
  expect(ev(g, 'GAME.state.cross.storecheckout343')).toBeUndefined();
});

test('构成/排队/退单读现账派生：四样加满一百，同日同数', () => {
  const g = fresh();
  const v = J(g, 'storeCheckout343View(1)');
  expect(J(g, 'storeCheckout343View(1)')).toEqual(v); // 同一天同一家店读数每次一样
  expect(v.orders).toBe(273);         // 日营收 9000 按客单折
  expect(v.ticket).toBe(33);
  expect(v.mix).toEqual({ scan: 68, card: 8, cash: 14, stored: 10 });
  expect(v.mix.scan + v.mix.card + v.mix.cash + v.mix.stored).toBe(100);
  expect(v.queue).toBe(17);
  expect(v.waitMin).toBe(5);
  expect(v.cashiers).toBe(2);
  expect(v.refundFromReal).toBe(true); // 外卖那截按已了结 10 单原账
  expect(v.refundPct).toBe(1.9);
  expect(v.refundOrders).toBe(5);
  expect(v.refundAmount).toBe(171);
  expect(v.slowLabel).toBe('结账偏慢');
  expect(v.actions.cashier.can).toBe(true);
  expect(v.actions.self.can).toBe(false); // 还没排到摆自助机
  expect(v.actions.self.why).toContain('先加派收银就够了');
  // 火锅店排长队、退单高：已了结 20 单里退了 1 单
  const busy = J(g, 'storeCheckout343View(4)');
  expect(busy.queue).toBe(31);
  expect(busy.waitMin).toBe(10);
  expect(busy.refundPct).toBe(4);
  expect(busy.slowLabel).toBe('结账排长队');
  expect(busy.actions.cashier.can).toBe(true);
  expect(busy.actions.self.can).toBe(true);
  // 外卖占比高的店扫码占比跟着高
  const bj = J(g, 'storeCheckout343View(7)');
  expect(bj.deliveryPct).toBe(37);
  expect(bj.mix.scan).toBeGreaterThan(v.mix.scan);
  // 结账顺畅的店
  const smooth = J(g, 'storeCheckout343View(2)');
  expect(smooth.queue).toBe(2);
  expect(smooth.waitMin).toBe(1);
  expect(smooth.refundPct).toBe(1.3);
  expect(smooth.slowLabel).toBe('结账顺畅');
  // 关店/没这家店明说，不摆假数
  const closed = J(g, 'storeCheckout343View(3)');
  expect(closed.open).toBe(false);
  expect(closed.why).toContain('没在营业');
  expect(closed.queue).toBeNull();
  expect(J(g, 'storeCheckout343View(99)').why).toContain('没找到');
});

test('储值账缺构成明说暂缺、营收账缺整店暂缺；真退单并进来', () => {
  const g = fresh();
  // 会员储值账整本不在：构成暂缺，排队退单照算、动作照办
  ev(g, 'delete GAME.state.member; delete GAME.state.customers.members;');
  const noMix = J(g, 'storeCheckout343View(1)');
  expect(noMix.known).toBe(true);
  expect(noMix.mixKnown).toBe(false);
  expect(noMix.mix).toBeNull();
  expect(noMix.queue).toBe(17);
  expect(noMix.actions.cashier.can).toBe(true);
  expect(ev(g, 'storeCheckout343CardHTML()')).toContain('结账方式构成暂缺');
  // 没营收的店：整店暂缺，两个动作都拒绝零副作用
  const bare = J(g, 'storeCheckout343View(6)');
  expect(bare.known).toBe(false);
  expect(bare.queue).toBeNull();
  expect(bare.refundPct).toBeNull();
  expect(bare.slowLabel).toBe('暂缺');
  const before = snap(g);
  const r = J(g, "storeCheckout343Arrange(6, 'cashier', {})");
  expect(r.ok).toBe(false);
  expect(r.msg).toContain('暂缺');
  expect(snap(g)).toEqual(before);
  // 客村店后来记进真退单：已了结 20 单退 1 单，退单率跟着抬
  const g2 = fresh();
  expect(J(g2, 'storeCheckout343View(2)').refundPct).toBe(1.3);
  ev(g2, `var NOW2 = 214 * 1440 + 630;
    for (var i = 0; i < 19; i++) GAME.state.delivery.orders.push(
      { id: 'D2' + i, storeId: 2, type: 'delivery', state: 'signed', etaMin: 35,
        timeline: { placed: NOW2 - 30, signed: NOW2 }, cost: { compensation: 0 } });
    GAME.state.delivery.orders.push(
      { id: 'D2X', storeId: 2, type: 'delivery', state: 'lost', etaMin: 35,
        timeline: { placed: NOW2 - 30, signed: null }, cost: { compensation: 0 } });`);
  const real = J(g2, 'storeCheckout343View(2)');
  expect(real.refundFromReal).toBe(true);
  expect(real.refundPct).toBe(2);
  expect(real.sourceText).toContain('已了结的 20 单');
});

test('闲店/结账已顺畅的店拒绝零副作用：不花冤枉钱', () => {
  const g = fresh();
  const idle = J(g, 'storeCheckout343View(5)'); // 排队但日营收只有 900
  expect(idle.idle).toBe(true);
  expect(idle.actions.cashier.can).toBe(false);
  expect(idle.actions.cashier.why).toContain('生意淡');
  const smooth = J(g, 'storeCheckout343View(2)');
  expect(smooth.actions.cashier.can).toBe(false);
  expect(smooth.actions.cashier.why).toContain('白花钱');
  expect(smooth.actions.self.can).toBe(false);
  expect(smooth.actions.self.why).toContain('白花钱');
  const before = snap(g);
  expect(J(g, "storeCheckout343Arrange(5, 'cashier', {})").ok).toBe(false);
  expect(J(g, "storeCheckout343Arrange(2, 'cashier', {})").ok).toBe(false);
  expect(J(g, "storeCheckout343Arrange(2, 'self', {})").ok).toBe(false);
  expect(snap(g)).toEqual(before);
  expect(ev(g, 'GAME.state.cross.storecheckout343')).toBeUndefined();
});

test('亲手加派收银真扣钱管四天：明日起结账快些，增量至多多 0.5 个百分点', () => {
  const g = fresh();
  const v = J(g, 'storeCheckout343View(1)');
  expect(v.actions.cashier.cost).toBe(1200); // 底子 900 + 60 座 × 5
  expect(v.actions.cashier.bonus).toBe(0.0045);
  const cash0 = cash(g);
  const r = J(g, "storeCheckout343Arrange(1, 'cashier', {})");
  expect(r.ok).toBe(true);
  expect(cash(g)).toBe(cash0 - 1200); // 真扣一次
  expect(r.msg).toContain('退款退单率约 1.9%');
  expect(r.msg).toContain('客人愿意再来');
  expect(r.msg).toMatch(/\d{4}年\d{1,2}月\d{1,2}日/);
  expect(ev(g, 'storeCheckout343Bonus(1)')).toBe(0); // 明天才起
  expect(ev(g, 'storeCheckout343TrafficFactor(1)')).toBe(1);
  setDay(g, 215);
  expect(ev(g, 'storeCheckout343Bonus(1)')).toBe(0.0045);
  expect(ev(g, 'storeCheckout343Bonus(1)')).toBeLessThanOrEqual(0.005);
  expect(ev(g, 'storeCheckout343TrafficFactor(1)')).toBe(1.0045); // 没别截时就是加派那截
  const active = J(g, 'storeCheckout343View(1)');
  expect(active.activeRound).toBe(true);
  expect(active.activeKind).toBe('cashier');
  expect(active.actions.self.can).toBe(false); // 同一家店同一时间只办一轮
  setDay(g, 219); // 管 215–218，到期增量恒 0
  expect(ev(g, 'storeCheckout343Bonus(1)')).toBe(0);
  expect(ev(g, 'storeCheckout343TrafficFactor(1)')).toBe(1);
  expect(J(g, 'storeCheckout343Tick()')).toEqual({ ended: 1 });
  expect(J(g, 'storeCheckout343Tick()')).toEqual({ ended: 0 }); // 只记一次
});

test('亲手上自助结账真扣钱管十四天：门槛更高，增量至多多 0.7 个百分点', () => {
  const g = fresh();
  const v = J(g, 'storeCheckout343View(4)');
  expect(v.actions.self.cost).toBe(8000); // 5200 + 80 座×35
  expect(v.actions.self.bonus).toBe(0.007); // 吃满单独上限
  const cash0 = cash(g);
  const r = J(g, 'storeCheckout343SelfCheckout(4, {})');
  expect(r.ok).toBe(true);
  expect(cash(g)).toBe(cash0 - 8000);
  expect(r.msg).toContain('自己扫码付钱');
  setDay(g, 215);
  expect(ev(g, 'storeCheckout343Bonus(4)')).toBe(0.007);
  expect(ev(g, 'storeCheckout343TrafficFactor(4)')).toBe(1.007);
  setDay(g, 228); // 管 215–228，最后一天还在
  expect(ev(g, 'storeCheckout343Bonus(4)')).toBe(0.007);
  setDay(g, 229);
  expect(ev(g, 'storeCheckout343Bonus(4)')).toBe(0);
  expect(J(g, 'storeCheckout343Tick()')).toEqual({ ended: 1 });
});

test('拒绝零副作用：关店/重复安排/现金不够/假店/假办法都不动账不落键', () => {
  const g = fresh();
  const before = snap(g);
  expect(J(g, "storeCheckout343Arrange(3, 'cashier', {})").ok).toBe(false);   // 关着门
  expect(J(g, "storeCheckout343Arrange(99, 'cashier', {})").ok).toBe(false);  // 没这家店
  expect(J(g, "storeCheckout343Arrange('__proto__', 'cashier', {})").ok).toBe(false);
  expect(J(g, "storeCheckout343Arrange({ id: 88, name: '假店', status: '营业中', revenue: 99999 }, 'cashier', {})").ok).toBe(false);
  expect(J(g, "storeCheckout343Arrange(1, 'gold', {})").ok).toBe(false);   // 假办法
  expect(snap(g)).toEqual(before);
  expect(ev(g, 'GAME.state.cross.storecheckout343')).toBeUndefined();
  expect(ev(g, '({}).polluted')).toBeUndefined();
  // 重复安排拒绝（已安排/正办着都拒，另一轮也拒）
  expect(J(g, "storeCheckout343Arrange(1, 'cashier', {})").ok).toBe(true);
  const after = snap(g);
  expect(J(g, "storeCheckout343Arrange(1, 'cashier', {})").ok).toBe(false);
  expect(J(g, "storeCheckout343Arrange(1, 'self', {})").ok).toBe(false);
  setDay(g, 215);
  expect(J(g, "storeCheckout343Arrange(1, 'self', {})").ok).toBe(false);
  expect(snap(g).cash).toBe(after.cash);
  expect(snap(g).storecheckout343.rounds.length).toBe(1);
  // 现金不够拒绝且不落键
  const poor = fresh(1000);
  const poorBefore = snap(poor);
  const r = J(poor, "storeCheckout343Arrange(1, 'cashier', {})");
  expect(r.ok).toBe(false);
  expect(r.reason).toBe('cash');
  expect(snap(poor)).toEqual(poorBefore);
  expect(ev(poor, 'GAME.state.cross.storecheckout343')).toBeUndefined();
});

test('同时至多三家：第四家够格也先等着，拒绝零副作用', () => {
  const g = fresh();
  ev(g, `GAME.state.stores.list.push(
    { id: 8, name: '行无疆·上海1店', status: '营业中', seats: 60, staff: 12, area: 200, revenue: 8000, health: 70, rating: 4.0 });
  GAME.state.customers.journey.stores[8] = { peakQueue: 64, peakDay: 214 };`);
  expect(J(g, "storeCheckout343Arrange(1, 'cashier', {})").ok).toBe(true);
  expect(J(g, "storeCheckout343Arrange(4, 'cashier', {})").ok).toBe(true);
  expect(J(g, "storeCheckout343Arrange(7, 'cashier', {})").ok).toBe(true);
  const v8 = J(g, 'storeCheckout343View(8)');
  expect(v8.actions.cashier.can).toBe(false);
  expect(v8.actions.cashier.why).toContain('三家店');
  const before = snap(g);
  expect(J(g, "storeCheckout343Arrange(8, 'cashier', {})").ok).toBe(false);
  expect(snap(g)).toEqual(before);
});

test('大额核对门：没确认一分不动，确认后才真扣钱', () => {
  const g = fresh();
  put(g, 'governanceMajorExecuteGate', (kind, fee, opts) =>
    (opts && opts.founderConfirmed) ? null
      : { needFounderConfirm: true, reason: '这件大事须你亲手拍板' });
  const before = snap(g);
  const blocked = J(g, "storeCheckout343Arrange(4, 'self', {})");
  expect(blocked.ok).toBe(false);
  expect(blocked.reason).toBe('gate');
  expect(blocked.needFounderConfirm).toBe(true);
  expect(snap(g)).toEqual(before);
  const cash0 = cash(g);
  expect(J(g, "storeCheckout343Arrange(4, 'self', { founderConfirmed: true })").ok).toBe(true);
  expect(cash(g)).toBeLessThan(cash0);
});

test('合算封顶 2% 不双计：打包台+帮厨+补货+回访+设备食安+配送+收银合起来至多多 2%', () => {
  const g = fresh();
  expect(J(g, 'storeOrderAddPacking(4)').ok).toBe(true);
  expect(J(g, 'kitchen331AddHelper(4, {})').ok).toBe(true);
  expect(J(g, 'orderInvRestock(4, {})').ok).toBe(true);
  expect(J(g, 'orderReview336FollowUp(4, {})').ok).toBe(true);
  expect(J(g, "equipSafe339Arrange(4, 'overhaul', {})").ok).toBe(true);
  expect(J(g, "delivery342Arrange(4, 'dedicated', {})").ok).toBe(true);
  expect(J(g, "storeCheckout343Arrange(4, 'self', {})").ok).toBe(true);
  setDay(g, 215);
  const packF = ev(g, 'storeOrderTrafficFactor(4)');
  const kitchenF = ev(g, 'kitchen331TrafficFactor(4)'); // 帮厨+补货已含在内
  const reviewF = ev(g, 'orderReview336TrafficFactor(4)');
  const safeF = ev(g, 'equipSafe339TrafficFactor(4)');
  const dvF = ev(g, 'delivery342TrafficFactor(4)');
  const scoF = ev(g, 'storeCheckout343TrafficFactor(4)');
  expect(packF).toBeGreaterThan(1);
  expect(scoF).toBeGreaterThanOrEqual(1);
  expect(packF * kitchenF * reviewF * safeF * dvF * scoF).toBeLessThanOrEqual(1.0201);
  // 宏观形势拉满时几截加形势合起来至多多一成（既有出口在形势
  // 下自己也会让一截，须在形势下重读，不能拿形势前的数字乘）
  put(g, 'macroDemandFactor', () => 1.08);
  const packMacro = ev(g, 'storeOrderTrafficFactor(4)');
  const kitchenMacro = ev(g, 'kitchen331TrafficFactor(4)');
  const reviewMacro = ev(g, 'orderReview336TrafficFactor(4)');
  const safeMacro = ev(g, 'equipSafe339TrafficFactor(4)');
  const dvMacro = ev(g, 'delivery342TrafficFactor(4)');
  const scoMacro = ev(g, 'storeCheckout343TrafficFactor(4)');
  expect(1.08 * packMacro * kitchenMacro * reviewMacro * safeMacro * dvMacro * scoMacro)
    .toBeLessThanOrEqual(1.1001);
});

test('没办时既有出口逐位不变：本文件拼入前后同一数字', () => {
  const g = fresh(500000, false); // 还没拼入本文件
  expect(J(g, 'storeOrderAddPacking(1)').ok).toBe(true);
  expect(J(g, 'kitchen331AddHelper(1, {})').ok).toBe(true);
  expect(J(g, 'orderInvRestock(1, {})').ok).toBe(true);
  expect(J(g, 'orderReview336FollowUp(1, {})').ok).toBe(true);
  expect(J(g, "equipSafe339Arrange(1, 'overhaul', {})").ok).toBe(true);
  expect(J(g, "delivery342Arrange(1, 'peak', {})").ok).toBe(true);
  setDay(g, 215);
  const packBefore = ev(g, 'storeOrderTrafficFactor(1)');
  const kitchenBefore = ev(g, 'kitchen331TrafficFactor(1)');
  const reviewBefore = ev(g, 'orderReview336TrafficFactor(1)');
  const safeBefore = ev(g, 'equipSafe339TrafficFactor(1)');
  const dvBefore = ev(g, 'delivery342TrafficFactor(1)');
  load(g, 'store-checkout-ops.js'); // 拼入但没办
  expect(ev(g, 'storeCheckout343TrafficFactor(1)')).toBe(1);
  expect(ev(g, 'storeOrderTrafficFactor(1)')).toBe(packBefore);
  expect(ev(g, 'kitchen331TrafficFactor(1)')).toBe(kitchenBefore);
  expect(ev(g, 'orderReview336TrafficFactor(1)')).toBe(reviewBefore);
  expect(ev(g, 'equipSafe339TrafficFactor(1)')).toBe(safeBefore);
  expect(ev(g, 'delivery342TrafficFactor(1)')).toBe(dvBefore);
  expect(ev(g, 'GAME.state.cross.storecheckout343')).toBeUndefined(); // 看也不落键
  J(g, 'storeCheckout343View(1)');
  ev(g, 'storeCheckout343CardHTML()');
  expect(ev(g, 'storeCheckout343TrafficFactor(1)')).toBe(1);
  expect(ev(g, 'delivery342TrafficFactor(1)')).toBe(dvBefore);
});

test('冷却防刷：加派办完歇六天、自助办完歇十天，歇着时拒绝零副作用', () => {
  const g = fresh();
  expect(J(g, "storeCheckout343Arrange(1, 'cashier', {})").ok).toBe(true); // 管 215–218，歇到 225
  setDay(g, 219);
  const resting = J(g, 'storeCheckout343View(1)');
  expect(resting.actions.cashier.can).toBe(false);
  expect(resting.actions.cashier.why).toContain('缓一缓');
  const before = snap(g);
  expect(J(g, "storeCheckout343Arrange(1, 'cashier', {})").ok).toBe(false);
  expect(snap(g)).toEqual(before);
  setDay(g, 225);
  ev(g, 'GAME.state.customers.journey.stores[1] = { peakQueue: 36, peakDay: 225 };');
  expect(J(g, 'storeCheckout343View(1)').actions.cashier.can).toBe(true); // 歇够了、结账还慢
  const g2 = fresh();
  expect(J(g2, "storeCheckout343Arrange(4, 'self', {})").ok).toBe(true); // 管 215–228，歇到 239
  setDay(g2, 229);
  expect(J(g2, 'storeCheckout343View(4)').actions.self.why).toContain('缓一缓');
  setDay(g2, 239);
  ev(g2, 'GAME.state.customers.journey.stores[4] = { peakQueue: 64, peakDay: 239 };');
  expect(J(g2, 'storeCheckout343View(4)').actions.self.can).toBe(true);
});

test('坏档清洗与旧档兼容：自报轮次/原型键/天文数/过期复活都清掉', () => {
  const g = fresh();
  ev(g, `storeCheckout343Restore(JSON.parse('{"v":9,"seq":1e9,"__proto__":{"polluted":1},"evil":1,' +
    '"rounds":[' +
    '{"id":"sco343-1","kind":"self","storeId":1,"day":214,"startDay":215,"cost":1e9,"bonus":0.5,"waitMin":999,"queue":999,"refundPct":999},' +
    '{"id":"sco343-2","kind":"cashier","storeId":1,"day":215,"startDay":216,"cost":2000,"bonus":0.004},' +
    '{"id":"sco343-3","kind":"cashier","storeId":2,"day":99,"startDay":100,"cost":2000,"bonus":0.004},' +
    '{"id":"sco343-4","kind":"gold","storeId":4,"day":214,"startDay":215,"cost":9000,"bonus":0.005},' +
    '{"id":"sco343-5","kind":"self","storeId":4,"day":214,"startDay":215,"cost":10,"bonus":0.007},' +
    '{"id":"mine-6","kind":"self","storeId":7,"day":214,"startDay":215,"cost":9000,"bonus":0.007},' +
    '{"id":"sco343-7","kind":"cashier","storeId":7,"day":299,"startDay":300,"cost":2000,"bonus":0.005},' +
    '{"id":"sco343-8","kind":"cashier","storeId":88,"day":214,"startDay":215,"cost":2000,"bonus":0.005},' +
    '{"id":"__proto__","kind":"cashier","storeId":7,"day":214,"startDay":215,"cost":2000,"bonus":0.005}],' +
    '"cooldowns":{"__proto__":{"cashier":99999},"1":{"cashier":99999,"self":"坏"}},' +
    '"stats":{"cashier":1e9,"self":1e9,"spent":1e12},"log":"坏"}'));`);
  const st = J(g, 'GAME.state.cross.storecheckout343');
  expect(st.evil).toBeUndefined();
  /* 只留真花过钱、日子合理的那轮：重叠/过期/假动作/没花钱/
   * 自报轮次号/排到远未来/假店/原型键轮次都清掉 */
  expect(st.rounds.length).toBe(1);
  expect(st.rounds[0].bonus).toBe(0.007); // 好处钳回自助结账单独上限
  expect(st.rounds[0].cost).toBe(14000);
  expect(st.rounds[0].waitMin).toBe(120);
  expect(st.rounds[0].endDay).toBe(229); // 管十四天写死，不随坏档拉长
  expect(ev(g, '({}).polluted')).toBeUndefined();
  setDay(g, 215);
  expect(ev(g, 'storeCheckout343Bonus(1)')).toBeLessThanOrEqual(0.007);
  expect(ev(g, 'storeCheckout343TrafficFactor(1)')).toBeLessThanOrEqual(1.007);
  expect(ev(g, 'storeCheckout343Bonus(7)')).toBe(0); // 自报轮次一分好处没有
  ev(g, 'storeCheckout343Restore(undefined)'); // 旧档没有这一格
  expect(ev(g, 'GAME.state.cross.storecheckout343')).toBeUndefined();
  expect(ev(g, 'storeCheckout343CardHTML()')).toContain('收银结算');
});

test('总部总览卡文案：各店结算摆清、账缺明说、按钮够大、日期年月日', () => {
  const g = fresh();
  const html = ev(g, 'storeCheckout343CardHTML()');
  for (const bad of ['引擎', '模型', '状态机', 'LLM', '中台', '工作台皮肤', '模型口径', '系数', '封顶', '出口', 'AI']) {
    expect(html).not.toContain(bad);
  }
  expect(html).not.toMatch(/第\d+天/);
  for (const word of ['收银结算', '加派收银', '上自助结账', '扫码', '刷卡', '现金', '储值',
    '退款退单率', '暂缺', '结账排长队', '结账顺畅', '客人愿意再来']) {
    expect(html).toContain(word);
  }
  expect(html).toContain('min-height:44px');
  expect(html).toContain('storecheckout-');
  expect(html).toMatch(/\d{4}年\d{1,2}月\d{1,2}日/);
  expect(html).toContain('行无疆·广州1店');
  expect(html).toContain('行无疆·客村店');
  expect(html).toContain('结账排得最久的是行无疆·火锅店');
  expect(html).toContain('▲'); // 状态带字带形，不只靠颜色
  expect(html).toContain('●');
  // 没有营业店时明说
  ev(g, 'GAME.state.stores.list.forEach(s => { s.status = "停业"; });');
  expect(ev(g, 'storeCheckout343CardHTML()')).toContain('没有营业中的门店');
});
