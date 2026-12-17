/* twin v3.44 · 门店班组岗位（store-crew-ops.js）：每店五岗
 * （店长/厨师/服务员/收银/打包）应到按座位与业态、当班按
 * 店员总数与排班档派生，店员/座位账缺明说暂缺不编人，只
 * 读不另造账；老板亲手跨店借调支援（管五天）或加派替班
 * 班组（管四天、门槛更高）真扣钱、同时至多三家、冷却、
 * 闲店/岗位已齐/账缺拒绝零副作用；后果只经
 * storeCrew344TrafficFactor 一处差额合并，与打包台/帮厨/
 * 补货/回访/设备食安/配送/收银合算守总上限多 2%、与宏观
 * 合算至多多一成，没办恒零开局零变化；坏档清洗（自报轮
 * 次零成本白拿好处清掉）、Restore 防串档、文案只写游戏世
 * 界的事。 */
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
function fresh(cashAmt = 500000, withCrew = true) {
  const g = createGame();
  load(g, 'delivery.js');          // 外卖原账（收银出口要用）
  load(g, 'equip-ops.js');         // 设备维保现账（设备食安出口要用）
  load(g, 'expiry-ops.js');        // 临期批次现账
  load(g, 'store-order-ops.js');   // 订单流/打包台出口
  load(g, 'kitchen-queue-ops.js'); // 厨房压单/帮厨出口
  load(g, 'order-inv-ops.js');     // 补货（已含在厨房出口里）
  load(g, 'order-review-ops.js');  // 差评回访出口
  load(g, 'store-equipsafe-ops.js'); // 设备食安出口
  load(g, 'store-delivery-ops.js');  // 配送出口
  load(g, 'store-checkout-ops.js');  // 收银出口
  if (withCrew) load(g, 'store-crew-ops.js');
  /* 第 214 天：广州1店当班缺 3 人（借调够格、替班不够）；
   * 客村店五岗齐整；深圳店关着门；火锅店缺 6 人最吃紧（两
   * 动作都够格、合算封顶用）；烘焙店缺人但生意淡（闲店）；
   * 新店没店员没营收（暂缺）；北京店外卖档口大、打包多应
   * 到一人、缺 4 人。排班都没定档，就是标准班。 */
  ev(g, `GAME.state.stores.list = [
    { id: 1, name: '行无疆·广州1店', city: '广州', kind: '粤菜', status: '营业中', seats: 60, staff: 12, area: 200, revenue: 9000, health: 62, rating: 4.0 },
    { id: 2, name: '行无疆·客村店', city: '广州', kind: '粤菜', status: '营业中', seats: 60, staff: 16, area: 200, revenue: 6000, health: 95, rating: 4.6 },
    { id: 3, name: '行无疆·深圳1店', city: '深圳', kind: '茶饮', status: '停业', seats: 40, staff: 8, area: 120, revenue: 0, health: 80 },
    { id: 4, name: '行无疆·火锅店', city: '成都', kind: '火锅', status: '营业中', seats: 80, staff: 13, area: 300, revenue: 14000, health: 68, rating: 3.8 },
    { id: 5, name: '行无疆·烘焙店', city: '杭州', kind: '烘焙', status: '营业中', seats: 30, staff: 5, area: 100, revenue: 900, health: 55, rating: 3.9 },
    { id: 6, name: '行无疆·新店', city: '广州', status: '营业中', seats: 50, area: 180 },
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
  storecrew344: (GAME.state.cross && GAME.state.cross.storecrew344) || null,
  storeops: GAME.state.storeops || null,
  stores: GAME.state.stores.list,
  storecheckout343: (GAME.state.cross && GAME.state.cross.storecheckout343) || null,
  delivery342: (GAME.state.cross && GAME.state.cross.delivery342) || null,
  storeorder328: (GAME.state.cross && GAME.state.cross.storeorder328) || null,
  kitchen331: (GAME.state.cross && GAME.state.cross.kitchen331) || null,
  equipsafe339: (GAME.state.cross && GAME.state.cross.equipsafe339) || null })`);

test('开局零变化：只看班组岗位不落键不动账，增量恒 0、来客恒 1', () => {
  const g = fresh();
  const before = snap(g);
  const v = J(g, 'storeCrew344View(1)');
  expect(v.known).toBe(true);
  const html = ev(g, 'storeCrew344CardHTML()');
  expect(html).toContain('班组岗位');
  expect(J(g, 'storeCrew344Tick()')).toEqual({ ended: 0 });
  expect(ev(g, 'storeCrew344Bonus(1)')).toBe(0);
  expect(ev(g, 'storeCrew344TrafficFactor(1)')).toBe(1);
  expect(ev(g, 'storeOrderTrafficFactor(1)')).toBe(1);
  expect(ev(g, 'kitchen331TrafficFactor(1)')).toBe(1);
  expect(ev(g, 'orderReview336TrafficFactor(1)')).toBe(1);
  expect(ev(g, 'equipSafe339TrafficFactor(1)')).toBe(1);
  expect(ev(g, 'delivery342TrafficFactor(1)')).toBe(1);
  expect(ev(g, 'storeCheckout343TrafficFactor(1)')).toBe(1);
  expect(snap(g)).toEqual(before); // 店员数与排班账也没被只看一眼动过
  expect(ev(g, 'GAME.state.cross.storecrew344')).toBeUndefined();
});

test('五岗构成读现账派生：应到/当班/缺口摆清，同日同数，排班档真影响当班', () => {
  const g = fresh();
  const v = J(g, 'storeCrew344View(1)');
  expect(J(g, 'storeCrew344View(1)')).toEqual(v); // 同一天同一家店读数每次一样
  expect(v.staffTotal).toBe(12);
  expect(v.onDuty).toBe(11);          // 标准班留一截轮休
  expect(v.needTotal).toBe(14);
  expect(v.gapTotal).toBe(3);
  expect(v.roles).toEqual([
    { key: 'manager', name: '店长', need: 1, have: 1, gap: 0 },
    { key: 'chef', name: '厨师', need: 5, have: 4, gap: 1 },
    { key: 'server', name: '服务员', need: 5, have: 3, gap: 2 },
    { key: 'cashier', name: '收银', need: 1, have: 1, gap: 0 },
    { key: 'packer', name: '打包', need: 2, have: 2, gap: 0 },
  ]);
  expect(v.worstRole.name).toBe('服务员'); // 最缺哪岗摆明
  expect(v.tightLabel).toBe('人手偏紧');
  expect(v.actions.borrow.can).toBe(true);
  expect(v.actions.relief.can).toBe(false); // 还没缺到加派整班
  expect(v.actions.relief.why).toContain('先跨店借调支援就够了');
  // 火锅店最吃紧：服务员应到多、缺 6 人，两动作都够格
  const busy = J(g, 'storeCrew344View(4)');
  expect(busy.needTotal).toBe(18);
  expect(busy.onDuty).toBe(12);
  expect(busy.gapTotal).toBe(6);
  expect(busy.tightLabel).toBe('人手吃紧');
  expect(busy.actions.borrow.can).toBe(true);
  expect(busy.actions.relief.can).toBe(true);
  expect(J(g, 'storeCrew344Tightest()[0].store.id')).toBe(4); // 哪家最吃紧摆明
  // 外卖档口大的店打包多应到一人
  const bj = J(g, 'storeCrew344View(7)');
  expect(bj.roles.find(r => r.key === 'packer').need).toBe(3);
  expect(bj.gapTotal).toBe(4);
  // 五岗齐整的店
  const full = J(g, 'storeCrew344View(2)');
  expect(full.gapTotal).toBe(0);
  expect(full.worstRole).toBeNull();
  expect(full.tightLabel).toBe('岗位齐整');
  // 排班定成精简：当班少一截、缺口跟着大；定成充足：全员到岗
  ev(g, "GAME.state.storeops.roster.byStore[1] = { mode: 'lean', sinceDay: 200 };");
  const lean = J(g, 'storeCrew344View(1)');
  expect(lean.rosterText).toBe('精简排班');
  expect(lean.onDuty).toBe(10);
  expect(lean.gapTotal).toBe(4);
  ev(g, "GAME.state.storeops.roster.byStore[1] = { mode: 'full', sinceDay: 200 };");
  const fullRoster = J(g, 'storeCrew344View(1)');
  expect(fullRoster.onDuty).toBe(12); // 不超过店员总数，不编人
  expect(fullRoster.gapTotal).toBe(2);
  // 关店/没这家店明说，不摆假数
  const closed = J(g, 'storeCrew344View(3)');
  expect(closed.open).toBe(false);
  expect(closed.why).toContain('没在营业');
  expect(closed.gapTotal).toBeNull();
  expect(J(g, 'storeCrew344View(99)').why).toContain('没找到');
});

test('店员账缺整店暂缺、营收账缺岗位照摆但不花钱；拒绝零副作用', () => {
  const g = fresh();
  const bare = J(g, 'storeCrew344View(6)'); // 没店员没营收
  expect(bare.known).toBe(false);
  expect(bare.gapTotal).toBeNull();
  expect(bare.roles).toEqual([]);
  expect(bare.tightLabel).toBe('暂缺');
  expect(ev(g, 'storeCrew344CardHTML()')).toContain('班组岗位暂缺');
  const before = snap(g);
  const r = J(g, "storeCrew344Arrange(6, 'borrow', {})");
  expect(r.ok).toBe(false);
  expect(r.msg).toContain('暂缺');
  expect(snap(g)).toEqual(before);
  // 店员座位都在、只缺营收：岗位照摆，动作先不花钱
  ev(g, 'delete GAME.state.stores.list[0].revenue;');
  const noRev = J(g, 'storeCrew344View(1)');
  expect(noRev.known).toBe(true);
  expect(noRev.gapTotal).toBe(3);
  expect(noRev.revenueKnown).toBe(false);
  expect(noRev.actions.borrow.can).toBe(false);
  expect(noRev.actions.borrow.why).toContain('营收的账暂缺');
  const before2 = snap(g);
  expect(J(g, "storeCrew344Arrange(1, 'borrow', {})").ok).toBe(false);
  expect(snap(g)).toEqual(before2);
  expect(ev(g, 'GAME.state.cross.storecrew344')).toBeUndefined();
});

test('闲店/岗位已齐的店拒绝零副作用：不花冤枉钱', () => {
  const g = fresh();
  const idle = J(g, 'storeCrew344View(5)'); // 缺 2 人但日营收只有 900
  expect(idle.idle).toBe(true);
  expect(idle.gapTotal).toBe(2);
  expect(idle.actions.borrow.can).toBe(false);
  expect(idle.actions.borrow.why).toContain('生意淡');
  const full = J(g, 'storeCrew344View(2)');
  expect(full.actions.borrow.can).toBe(false);
  expect(full.actions.borrow.why).toContain('白花钱');
  expect(full.actions.relief.can).toBe(false);
  expect(full.actions.relief.why).toContain('白花钱');
  const before = snap(g);
  expect(J(g, "storeCrew344Arrange(5, 'borrow', {})").ok).toBe(false);
  expect(J(g, "storeCrew344Arrange(2, 'borrow', {})").ok).toBe(false);
  expect(J(g, "storeCrew344Arrange(2, 'relief', {})").ok).toBe(false);
  expect(snap(g)).toEqual(before);
  expect(ev(g, 'GAME.state.cross.storecrew344')).toBeUndefined();
});

test('亲手跨店借调支援真扣钱管五天：明日起缺口小些，增量至多多 0.5 个百分点', () => {
  const g = fresh();
  const v = J(g, 'storeCrew344View(1)');
  expect(v.actions.borrow.cost).toBe(1460); // 底子 1100 + 60 座 × 6
  expect(v.actions.borrow.bonus).toBe(0.0036);
  const cash0 = cash(g);
  const r = J(g, "storeCrew344Arrange(1, 'borrow', {})");
  expect(r.ok).toBe(true);
  expect(cash(g)).toBe(cash0 - 1460); // 真扣一次
  expect(r.msg).toContain('最缺服务员');
  expect(r.msg).toContain('客人愿意再来');
  expect(r.msg).toMatch(/\d{4}年\d{1,2}月\d{1,2}日/);
  expect(ev(g, 'GAME.state.stores.list[0].staff')).toBe(12); // 借来的人不冒充自家店员
  expect(ev(g, 'storeCrew344Bonus(1)')).toBe(0); // 明天才起
  expect(ev(g, 'storeCrew344TrafficFactor(1)')).toBe(1);
  setDay(g, 215);
  expect(ev(g, 'storeCrew344Bonus(1)')).toBe(0.0036);
  expect(ev(g, 'storeCrew344Bonus(1)')).toBeLessThanOrEqual(0.005);
  expect(ev(g, 'storeCrew344TrafficFactor(1)')).toBe(1.0036); // 没别截时就是借调那截
  const active = J(g, 'storeCrew344View(1)');
  expect(active.activeRound).toBe(true);
  expect(active.activeKind).toBe('borrow');
  expect(active.actions.relief.can).toBe(false); // 同一家店同一时间只办一轮
  setDay(g, 219); // 管 215–219，最后一天还在
  expect(ev(g, 'storeCrew344Bonus(1)')).toBe(0.0036);
  setDay(g, 220);
  expect(ev(g, 'storeCrew344Bonus(1)')).toBe(0);
  expect(ev(g, 'storeCrew344TrafficFactor(1)')).toBe(1);
  expect(J(g, 'storeCrew344Tick()')).toEqual({ ended: 1 });
  expect(J(g, 'storeCrew344Tick()')).toEqual({ ended: 0 }); // 只记一次
});

test('亲手加派替班班组真扣钱管四天：门槛更高，增量至多多 0.7 个百分点', () => {
  const g = fresh();
  const v = J(g, 'storeCrew344View(4)');
  expect(v.actions.relief.cost).toBe(3720); // 2600 + 80 座×14
  expect(v.actions.relief.bonus).toBe(0.0062);
  const cash0 = cash(g);
  const r = J(g, 'storeCrew344Relief(4, {})');
  expect(r.ok).toBe(true);
  expect(cash(g)).toBe(cash0 - 3720);
  expect(r.msg).toContain('一整班四个人轮着顶岗');
  setDay(g, 215);
  expect(ev(g, 'storeCrew344Bonus(4)')).toBe(0.0062);
  expect(ev(g, 'storeCrew344Bonus(4)')).toBeLessThanOrEqual(0.007);
  expect(ev(g, 'storeCrew344TrafficFactor(4)')).toBe(1.0062);
  setDay(g, 218); // 管 215–218，最后一天还在
  expect(ev(g, 'storeCrew344Bonus(4)')).toBe(0.0062);
  setDay(g, 219);
  expect(ev(g, 'storeCrew344Bonus(4)')).toBe(0);
  expect(J(g, 'storeCrew344Tick()')).toEqual({ ended: 1 });
});

test('拒绝零副作用：关店/重复安排/现金不够/假店/假办法都不动账不落键', () => {
  const g = fresh();
  const before = snap(g);
  expect(J(g, "storeCrew344Arrange(3, 'borrow', {})").ok).toBe(false);   // 关着门
  expect(J(g, "storeCrew344Arrange(99, 'borrow', {})").ok).toBe(false);  // 没这家店
  expect(J(g, "storeCrew344Arrange('__proto__', 'borrow', {})").ok).toBe(false);
  expect(J(g, "storeCrew344Arrange({ id: 88, name: '假店', status: '营业中', seats: 200, staff: 3, revenue: 99999 }, 'relief', {})").ok).toBe(false);
  expect(J(g, "storeCrew344Arrange(1, 'gold', {})").ok).toBe(false);   // 假办法
  expect(snap(g)).toEqual(before);
  expect(ev(g, 'GAME.state.cross.storecrew344')).toBeUndefined();
  expect(ev(g, '({}).polluted')).toBeUndefined();
  // 重复安排拒绝（已安排/正办着都拒，另一轮也拒）
  expect(J(g, "storeCrew344Arrange(1, 'borrow', {})").ok).toBe(true);
  const after = snap(g);
  expect(J(g, "storeCrew344Arrange(1, 'borrow', {})").ok).toBe(false);
  expect(J(g, "storeCrew344Arrange(1, 'relief', {})").ok).toBe(false);
  setDay(g, 215);
  expect(J(g, "storeCrew344Arrange(1, 'relief', {})").ok).toBe(false);
  expect(snap(g).cash).toBe(after.cash);
  expect(snap(g).storecrew344.rounds.length).toBe(1);
  // 现金不够拒绝且不落键
  const poor = fresh(1000);
  const poorBefore = snap(poor);
  const r = J(poor, "storeCrew344Arrange(1, 'borrow', {})");
  expect(r.ok).toBe(false);
  expect(r.reason).toBe('cash');
  expect(snap(poor)).toEqual(poorBefore);
  expect(ev(poor, 'GAME.state.cross.storecrew344')).toBeUndefined();
});

test('同时至多三家：第四家够格也先等着，拒绝零副作用', () => {
  const g = fresh();
  ev(g, `GAME.state.stores.list.push(
    { id: 8, name: '行无疆·上海1店', kind: '粤菜', status: '营业中', seats: 60, staff: 12, area: 200, revenue: 8000, health: 70, rating: 4.0 });`);
  expect(J(g, "storeCrew344Arrange(1, 'borrow', {})").ok).toBe(true);
  expect(J(g, "storeCrew344Arrange(4, 'relief', {})").ok).toBe(true);
  expect(J(g, "storeCrew344Arrange(7, 'borrow', {})").ok).toBe(true);
  const v8 = J(g, 'storeCrew344View(8)');
  expect(v8.gapTotal).toBe(3);
  expect(v8.actions.borrow.can).toBe(false);
  expect(v8.actions.borrow.why).toContain('三家店');
  const before = snap(g);
  expect(J(g, "storeCrew344Arrange(8, 'borrow', {})").ok).toBe(false);
  expect(snap(g)).toEqual(before);
});

test('大额核对门：没确认一分不动，确认后才真扣钱', () => {
  const g = fresh();
  put(g, 'governanceMajorExecuteGate', (kind, fee, opts) =>
    (opts && opts.founderConfirmed) ? null
      : { needFounderConfirm: true, reason: '这件大事须你亲手拍板' });
  const before = snap(g);
  const blocked = J(g, "storeCrew344Arrange(4, 'relief', {})");
  expect(blocked.ok).toBe(false);
  expect(blocked.reason).toBe('gate');
  expect(blocked.needFounderConfirm).toBe(true);
  expect(snap(g)).toEqual(before);
  const cash0 = cash(g);
  expect(J(g, "storeCrew344Arrange(4, 'relief', { founderConfirmed: true })").ok).toBe(true);
  expect(cash(g)).toBeLessThan(cash0);
});

test('合算封顶 2% 不双计：打包台+帮厨+补货+回访+设备食安+配送+收银+班组合起来至多多 2%', () => {
  const g = fresh();
  expect(J(g, 'storeOrderAddPacking(4)').ok).toBe(true);
  expect(J(g, 'kitchen331AddHelper(4, {})').ok).toBe(true);
  expect(J(g, 'orderInvRestock(4, {})').ok).toBe(true);
  expect(J(g, 'orderReview336FollowUp(4, {})').ok).toBe(true);
  expect(J(g, "equipSafe339Arrange(4, 'overhaul', {})").ok).toBe(true);
  expect(J(g, "delivery342Arrange(4, 'dedicated', {})").ok).toBe(true);
  expect(J(g, "storeCheckout343Arrange(4, 'self', {})").ok).toBe(true);
  expect(J(g, "storeCrew344Arrange(4, 'relief', {})").ok).toBe(true);
  setDay(g, 215);
  const packF = ev(g, 'storeOrderTrafficFactor(4)');
  const kitchenF = ev(g, 'kitchen331TrafficFactor(4)'); // 帮厨+补货已含在内
  const reviewF = ev(g, 'orderReview336TrafficFactor(4)');
  const safeF = ev(g, 'equipSafe339TrafficFactor(4)');
  const dvF = ev(g, 'delivery342TrafficFactor(4)');
  const scoF = ev(g, 'storeCheckout343TrafficFactor(4)');
  const scwF = ev(g, 'storeCrew344TrafficFactor(4)');
  expect(packF).toBeGreaterThan(1);
  expect(scwF).toBeGreaterThanOrEqual(1);
  expect(packF * kitchenF * reviewF * safeF * dvF * scoF * scwF).toBeLessThanOrEqual(1.0201);
  // 宏观形势拉满时几截加形势合起来至多多一成（既有出口在形势
  // 下自己也会让一截，须在形势下重读，不能拿形势前的数字乘）
  put(g, 'macroDemandFactor', () => 1.08);
  const packMacro = ev(g, 'storeOrderTrafficFactor(4)');
  const kitchenMacro = ev(g, 'kitchen331TrafficFactor(4)');
  const reviewMacro = ev(g, 'orderReview336TrafficFactor(4)');
  const safeMacro = ev(g, 'equipSafe339TrafficFactor(4)');
  const dvMacro = ev(g, 'delivery342TrafficFactor(4)');
  const scoMacro = ev(g, 'storeCheckout343TrafficFactor(4)');
  const scwMacro = ev(g, 'storeCrew344TrafficFactor(4)');
  expect(1.08 * packMacro * kitchenMacro * reviewMacro * safeMacro * dvMacro * scoMacro * scwMacro)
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
  expect(J(g, "storeCheckout343Arrange(1, 'cashier', {})").ok).toBe(true);
  setDay(g, 215);
  const packBefore = ev(g, 'storeOrderTrafficFactor(1)');
  const kitchenBefore = ev(g, 'kitchen331TrafficFactor(1)');
  const reviewBefore = ev(g, 'orderReview336TrafficFactor(1)');
  const safeBefore = ev(g, 'equipSafe339TrafficFactor(1)');
  const dvBefore = ev(g, 'delivery342TrafficFactor(1)');
  const scoBefore = ev(g, 'storeCheckout343TrafficFactor(1)');
  load(g, 'store-crew-ops.js'); // 拼入但没办
  expect(ev(g, 'storeCrew344TrafficFactor(1)')).toBe(1);
  expect(ev(g, 'storeOrderTrafficFactor(1)')).toBe(packBefore);
  expect(ev(g, 'kitchen331TrafficFactor(1)')).toBe(kitchenBefore);
  expect(ev(g, 'orderReview336TrafficFactor(1)')).toBe(reviewBefore);
  expect(ev(g, 'equipSafe339TrafficFactor(1)')).toBe(safeBefore);
  expect(ev(g, 'delivery342TrafficFactor(1)')).toBe(dvBefore);
  expect(ev(g, 'storeCheckout343TrafficFactor(1)')).toBe(scoBefore);
  expect(ev(g, 'GAME.state.cross.storecrew344')).toBeUndefined(); // 看也不落键
  J(g, 'storeCrew344View(1)');
  ev(g, 'storeCrew344CardHTML()');
  expect(ev(g, 'storeCrew344TrafficFactor(1)')).toBe(1);
  expect(ev(g, 'storeCheckout343TrafficFactor(1)')).toBe(scoBefore);
});

test('冷却防刷：借调办完歇七天、替班办完歇八天，歇着时拒绝零副作用', () => {
  const g = fresh();
  expect(J(g, "storeCrew344Arrange(1, 'borrow', {})").ok).toBe(true); // 管 215–219，歇到 227
  setDay(g, 220);
  const resting = J(g, 'storeCrew344View(1)');
  expect(resting.actions.borrow.can).toBe(false);
  expect(resting.actions.borrow.why).toContain('缓一缓');
  const before = snap(g);
  expect(J(g, "storeCrew344Arrange(1, 'borrow', {})").ok).toBe(false);
  expect(snap(g)).toEqual(before);
  setDay(g, 227);
  expect(J(g, 'storeCrew344View(1)').actions.borrow.can).toBe(true); // 歇够了、人还缺
  const g2 = fresh();
  expect(J(g2, "storeCrew344Arrange(4, 'relief', {})").ok).toBe(true); // 管 215–218，歇到 227
  setDay(g2, 219);
  expect(J(g2, 'storeCrew344View(4)').actions.relief.why).toContain('缓一缓');
  setDay(g2, 227);
  expect(J(g2, 'storeCrew344View(4)').actions.relief.can).toBe(true);
});

test('坏档清洗与旧档兼容：自报轮次/原型键/天文数/过期复活都清掉', () => {
  const g = fresh();
  ev(g, `storeCrew344Restore(JSON.parse('{"v":9,"seq":1e9,"__proto__":{"polluted":1},"evil":1,' +
    '"rounds":[' +
    '{"id":"scw344-1","kind":"relief","storeId":1,"day":214,"startDay":215,"cost":1e9,"bonus":0.5,"gap":999,"worstRole":"server"},' +
    '{"id":"scw344-2","kind":"borrow","storeId":1,"day":215,"startDay":216,"cost":2000,"bonus":0.004},' +
    '{"id":"scw344-3","kind":"borrow","storeId":2,"day":99,"startDay":100,"cost":2000,"bonus":0.004},' +
    '{"id":"scw344-4","kind":"gold","storeId":4,"day":214,"startDay":215,"cost":9000,"bonus":0.005},' +
    '{"id":"scw344-5","kind":"relief","storeId":4,"day":214,"startDay":215,"cost":10,"bonus":0.007},' +
    '{"id":"mine-6","kind":"relief","storeId":7,"day":214,"startDay":215,"cost":9000,"bonus":0.007},' +
    '{"id":"scw344-7","kind":"borrow","storeId":7,"day":299,"startDay":300,"cost":2000,"bonus":0.005},' +
    '{"id":"scw344-8","kind":"borrow","storeId":88,"day":214,"startDay":215,"cost":2000,"bonus":0.005},' +
    '{"id":"__proto__","kind":"borrow","storeId":7,"day":214,"startDay":215,"cost":2000,"bonus":0.005}],' +
    '"cooldowns":{"__proto__":{"borrow":99999},"1":{"borrow":99999,"relief":"坏"}},' +
    '"stats":{"borrow":1e9,"relief":1e9,"spent":1e12},"log":"坏"}'));`);
  const st = J(g, 'GAME.state.cross.storecrew344');
  expect(st.evil).toBeUndefined();
  /* 只留真花过钱、日子合理的那轮：重叠/过期/假动作/没花钱/
   * 自报轮次号/排到远未来/假店/原型键轮次都清掉 */
  expect(st.rounds.length).toBe(1);
  expect(st.rounds[0].bonus).toBe(0.007); // 好处钳回替班班组单独上限
  expect(st.rounds[0].cost).toBe(9000);
  expect(st.rounds[0].gap).toBe(200);
  expect(st.rounds[0].endDay).toBe(219); // 管四天写死，不随坏档拉长
  expect(ev(g, '({}).polluted')).toBeUndefined();
  setDay(g, 215);
  expect(ev(g, 'storeCrew344Bonus(1)')).toBeLessThanOrEqual(0.007);
  expect(ev(g, 'storeCrew344TrafficFactor(1)')).toBeLessThanOrEqual(1.007);
  expect(ev(g, 'storeCrew344Bonus(7)')).toBe(0); // 自报轮次一分好处没有
  ev(g, 'storeCrew344Restore(undefined)'); // 旧档没有这一格
  expect(ev(g, 'GAME.state.cross.storecrew344')).toBeUndefined();
  expect(ev(g, 'storeCrew344CardHTML()')).toContain('班组岗位');
});

test('Restore 强制覆盖防串档：上一局的轮次不带进这一局', () => {
  const g = fresh();
  expect(J(g, "storeCrew344Arrange(1, 'borrow', {})").ok).toBe(true);
  const saved = J(g, 'GAME.state.cross.storecrew344');
  setDay(g, 215);
  expect(ev(g, 'storeCrew344Bonus(1)')).toBeGreaterThan(0);
  ev(g, 'storeCrew344Restore(undefined)'); // 读了个没有这一格的旧档
  expect(ev(g, 'GAME.state.cross.storecrew344')).toBeUndefined();
  expect(ev(g, 'storeCrew344Bonus(1)')).toBe(0);
  expect(ev(g, 'storeCrew344TrafficFactor(1)')).toBe(1);
  ev(g, `storeCrew344Restore(JSON.parse(${JSON.stringify(JSON.stringify(saved))}))`);
  expect(ev(g, 'storeCrew344Bonus(1)')).toBeGreaterThan(0); // 存档里那轮回来
  // 换一份只有火锅店轮次的存档，广州1店那轮必须被覆盖掉
  ev(g, `storeCrew344Restore({ v: 1, seq: 5, lastTickDay: 215,
    rounds: [{ id: 'scw344-5', kind: 'relief', storeId: 4, storeName: '行无疆·火锅店',
      day: 214, startDay: 215, cost: 3720, bonus: 0.0062, gap: 6, worstRole: 'server' }],
    cooldowns: {}, stats: { borrow: 0, relief: 1, spent: 3720 }, log: [] });`);
  expect(ev(g, 'storeCrew344Bonus(1)')).toBe(0);
  expect(ev(g, 'storeCrew344Bonus(4)')).toBe(0.0062);
});

test('总部总览卡文案：各店岗位摆清、账缺明说、按钮够大、日期年月日', () => {
  const g = fresh();
  const html = ev(g, 'storeCrew344CardHTML()');
  for (const bad of ['引擎', '模型', '状态机', 'LLM', '中台', '工作台皮肤', '模型口径', '系数', '封顶', '出口', 'AI']) {
    expect(html).not.toContain(bad);
  }
  expect(html).not.toMatch(/第\d+天/);
  for (const word of ['班组岗位', '跨店借调支援', '加派替班班组', '店长', '厨师', '服务员',
    '收银', '打包', '暂缺', '人手吃紧', '岗位齐整', '客人愿意再来',
    '人手最吃紧的是行无疆·火锅店', '全公司最缺的是服务员']) {
    expect(html).toContain(word);
  }
  expect(html).toContain('min-height:44px');
  expect(html).toContain('storecrew-');
  expect(html).toMatch(/\d{4}年\d{1,2}月\d{1,2}日/);
  expect(html).toContain('行无疆·广州1店');
  expect(html).toContain('行无疆·客村店');
  expect(html).toContain('▲'); // 状态带字带形，不只靠颜色
  expect(html).toContain('●');
  // 没有营业店时明说
  ev(g, 'GAME.state.stores.list.forEach(s => { s.status = "停业"; });');
  expect(ev(g, 'storeCrew344CardHTML()')).toContain('没有营业中的门店');
});
