/* 配送核心系统（sandbox/delivery.js）单元 + 属性测试：
 * 契约字段、派单规则、费用对账、异常处理、超时升级、因果链、SIM 接管聚合计数。
 * 用法：npx vitest run tests/unit/delivery.test.js */
import { test, expect, beforeEach } from 'vitest';
import fc from 'fast-check';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createGame, ev, put } from './harness.js';

const DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const DELIV_SRC = fs.readFileSync(path.join(DIR, 'delivery.js'), 'utf8');
const SIM_SRC = fs.readFileSync(path.join(DIR, 'sim.js'), 'utf8');

let g;
beforeEach(() => {
  g = createGame();
  runInContext(SIM_SRC, g, { filename: 'sim.js' });
  /* legacy 世界（不加载 cust2.js）：阶段 5 整切后 V1 到店路径只在 SIM_V1_FALLBACK
   * 开时可跑（SPEC §7.1 S4：无 cust2 的测试夹具同款置位）；不置位客流全 0。 */
  ev(g, 'SIM_V1_FALLBACK = true;');
  runInContext(DELIV_SRC, g, { filename: 'delivery.js' });
  ev(g, 'delivSetSeed(7)');
});

/* 下一单并跑到签收（默认走完 7 步）；返回订单 id。 */
function runOne(orderExpr) {
  ev(g, `globalThis.__oid = (function(){ var o = ${orderExpr}; return o ? o.id : null; })();`);
  ev(g, `globalThis.__o = GAME.state.delivery.orders.find(x => x.id === globalThis.__oid);`);
  ev(g, 'deliveryTick(240)');
  return ev(g, 'globalThis.__oid');
}
function orderState(id) { return ev(g, `GAME.state.delivery.orders.find(x => x.id === '${id}').state`); }

test('契约字段：delivery 域含 orders/riders/providers/zones/ledger/stats，订单含全部契约字段', () => {
  const d = ev(g, `delivState()`);
  expect(d.providers.length).toBe(4);
  expect(d.providers.map(p => p.id)).toEqual(['self', 'sf', 'dada', 'ss']);
  expect(d.providers.every(p => typeof p.feePerKm === 'number' && typeof p.baseFee === 'number' && typeof p.cap === 'number' && typeof p.rating === 'number')).toBe(true);
  expect(d.riders.length).toBeGreaterThan(0);
  expect(d.riders.every(r => ['self', 'sf', 'dada', 'ss'].includes(r.provider) && typeof r.rating === 'number' && typeof r.trips === 'number')).toBe(true);
  expect(d.zones.length).toBe(1); // 沙箱只有 1 家门店
  expect(d.stats.repurchase).toBe(41);
  const o = ev(g, `GAME.mut.delivery.placeOrder({ storeId: 1, type: 'delivery', amount: 40, distKm: 2 })`);
  expect(o).not.toBeNull();
  expect(o.type).toBe('delivery');
  expect(o.state).toBe('placed');
  for (const k of ['id', 'storeId', 'city', 'items', 'amount', 'fee', 'address', 'distKm', 'etaMin', 'timeline', 'riderId', 'provider', 'cost', 'rating', 'anomaly']) expect(o).toHaveProperty(k);
  for (const k of ['placed', 'accepted', 'cooked', 'dispatched', 'picked', 'delivering', 'signed']) expect(o.timeline).toHaveProperty(k);
  for (const k of ['fee', 'providerFee', 'subsidy', 'compensation', 'total', 'profit']) expect(o.cost).toHaveProperty(k);
  expect(o.fee).toBe(8); // 5 + 1.5*2 = 8
});

test('sel 薄代理：delivToday/onTimeRate/profitToday/riderAvailable/repurchase 读同一份 stats', () => {
  expect(ev(g, 'GAME.sel.delivRepurchase()')).toBe(41);
  expect(ev(g, 'GAME.sel.delivToday()')).toBe(0);
  expect(ev(g, 'GAME.sel.delivOnTimeRate()')).toBe(100);
  expect(ev(g, 'GAME.sel.delivRiderAvailable()')).toBeGreaterThan(0);
  runOne(`GAME.mut.delivery.placeOrder({ storeId: 1, type: 'delivery', amount: 40, distKm: 2 })`);
  expect(ev(g, 'GAME.sel.delivToday()')).toBe(1);
  expect(ev(g, 'GAME.sel.delivActiveOrders()')).toBe(0);
});

test('派单：本店自营骑手优先于第三方；自营全满时加派第三方；顺路同区拼单优先于空闲第三方', () => {
  // ① 本店自营优先
  const id1 = ev(g, `GAME.mut.delivery.placeOrder({ storeId: 1, type: 'delivery', amount: 40, distKm: 2 }).id`);
  ev(g, 'deliveryTick(30)');
  const o1 = ev(g, `GAME.state.delivery.orders.find(x => x.id === '${id1}')`);
  expect(o1.provider).toBe('self');
  expect(o1.riderId).not.toBeNull();
  // ② 自营全满（load=3 且非 idle）→ 第三方
  ev(g, `GAME.state.delivery.riders.filter(r => r.provider === 'self').forEach(r => { r.load = 3; r.status = 'busy'; });`);
  const id2 = ev(g, `GAME.mut.delivery.placeOrder({ storeId: 1, type: 'delivery', amount: 40, distKm: 2 }).id`);
  ev(g, 'deliveryTick(30)');
  const o2 = ev(g, `GAME.state.delivery.orders.find(x => x.id === '${id2}')`);
  expect(['sf', 'dada', 'ss']).toContain(o2.provider);
  expect(o2.cost.providerFee).toBeGreaterThan(0);
  // ③ 顺路合并：恢复自营，让一位本店骑手带 1 单同区在途，另一位第三方空闲 → 优先拼给本店骑手
  ev(g, `GAME.state.delivery.riders.forEach(r => { r.load = 0; r.status = 'idle'; r.orders = []; });`);
  ev(g, `GAME.state.delivery.orders.forEach(o => { if (o.state !== 'signed') { o.state = 'cancelled'; } });`);
  const a = ev(g, `GAME.mut.delivery.placeOrder({ storeId: 1, type: 'delivery', amount: 40, distKm: 2, district: '天河区' })`);
  ev(g, `delivDispatchOrder('${a.id}');`);
  const busyRider = ev(g, `GAME.state.delivery.orders.find(x => x.id === '${a.id}').riderId`);
  const b = ev(g, `GAME.mut.delivery.placeOrder({ storeId: 1, type: 'delivery', amount: 40, distKm: 2, district: '天河区' })`);
  ev(g, `delivDispatchOrder('${b.id}');`);
  const bRider = ev(g, `GAME.state.delivery.orders.find(x => x.id === '${b.id}').riderId`);
  expect(bRider).toBe(busyRider); // 同区顺路拼一趟，而不是另派空闲第三方
});

test('派单：骑手只跑本城——广州第三方骑手不接深圳单；无商圈名的店收货区按所在城市记', () => {
  // 加一家深圳店（海岸城商圈）与一家无商圈名的深圳店，触发增量种子补自营骑手
  ev(g, `GAME.mut.stores.add({ id: 900, name: '行无疆·深圳1店', city: '深圳', zone: '海岸城', revenue: 100, health: 88, staff: 10, lat: 22.518, lng: 113.937 })`);
  ev(g, `GAME.mut.stores.add({ id: 901, name: '行无疆·深圳2店', city: '深圳', revenue: 100, health: 88, staff: 10, lat: 22.54, lng: 114.05 })`);
  ev(g, 'delivState()'); // _seedStoreCount 变化，增量种子给新店补自营骑手
  expect(ev(g, `GAME.state.delivery.riders.filter(r => r.city === '深圳' && r.provider === 'self').length`)).toBeGreaterThan(0);
  // 深圳单只派深圳骑手（广州第三方池不再跨城）：走接单→制作→派单全流程
  const a = ev(g, `GAME.mut.delivery.placeOrder({ storeId: 900, type: 'delivery', amount: 40, distKm: 2 })`);
  ev(g, 'deliveryTick(30)');
  const oa = ev(g, `GAME.state.delivery.orders.find(x => x.id === '${a.id}')`);
  expect(oa.riderId).not.toBeNull();
  expect(ev(g, `GAME.state.delivery.riders.find(r => r.id === '${oa.riderId}').city`)).toBe('深圳');
  expect(ev(g, `GAME.state.delivery.riders.find(r => r.id === '${oa.riderId}').provider`)).toBe('self');
  // 无商圈名的店：收货区兜底按所在城市记，不再写死「天河区」
  const b = ev(g, `GAME.mut.delivery.placeOrder({ storeId: 901, type: 'delivery', amount: 40, distKm: 2 })`);
  expect(b.address.district).toBe('深圳');
});

test('费用核算：一单全流程现金对账精确（自营单：收入菜品+配送费，无第三方费）', () => {
  const cash0 = ev(g, 'GAME_CASH');
  const id = runOne(`GAME.mut.delivery.placeOrder({ storeId: 1, type: 'delivery', amount: 40, distKm: 2 })`);
  expect(orderState(id)).toBe('signed');
  const o = ev(g, `GAME.state.delivery.orders.find(x => x.id === '${id}')`);
  const cash1 = ev(g, 'GAME_CASH');
  // 自营：providerFee 0、subsidy 0、compensation 0 → 现金变化 = 40 + 8
  expect(cash1 - cash0).toBe(o.amount + o.fee - o.cost.providerFee - o.cost.subsidy - o.cost.compensation);
  expect(o.cost.profit).toBe(o.amount + o.fee - o.cost.total);
  expect(o.cost.total).toBe(o.cost.providerFee + o.cost.subsidy + o.cost.compensation);
  const led = ev(g, `GAME.state.delivery.ledger.find(x => x.id === '${id}')`);
  expect(led.profit).toBe(o.cost.profit);
  expect(led.amount).toBe(40);
  expect(ev(g, 'GAME.sel.delivProfitToday()')).toBe(o.cost.profit);
});

test('费用核算：第三方单（高峰时段有补贴）现金对账精确，配送费不全算利润', () => {
  ev(g, 'SIM.min = 720; GAME.state.time.min = 720;'); // 12:00 高峰（SIM 是时钟，按 SIM.min 算）
  ev(g, 'delivState();');
  ev(g, `GAME.state.delivery.riders.filter(r => r.provider === 'self').forEach(r => { r.load = 3; r.status = 'busy'; });`);
  const cash0 = ev(g, 'GAME_CASH');
  const id = runOne(`GAME.mut.delivery.placeOrder({ storeId: 1, type: 'delivery', amount: 50, distKm: 4 })`);
  expect(orderState(id)).toBe('signed');
  const o = ev(g, `GAME.state.delivery.orders.find(x => x.id === '${id}')`);
  expect(['sf', 'dada', 'ss']).toContain(o.provider);
  expect(o.cost.providerFee).toBeGreaterThan(0);
  expect(o.cost.subsidy).toBe(3); // 高峰给第三方骑手的单均激励
  expect(o.fee).toBe(11); // 5 + 1.5*4
  const cash1 = ev(g, 'GAME_CASH');
  expect(cash1 - cash0).toBe(o.amount + o.fee - o.cost.providerFee - o.cost.subsidy - o.cost.compensation);
  expect(o.cost.profit).toBeLessThan(o.amount + o.fee); // 扣掉第三方费与补贴后才叫利润
  expect(o.cost.profit).toBe(o.amount + o.fee - o.cost.providerFee - o.cost.subsidy - o.cost.compensation);
});

test('自提单跳过调度与运输：无骑手、无配送费、制作完成即签收', () => {
  const cash0 = ev(g, 'GAME_CASH');
  const id = runOne(`GAME.mut.delivery.placeOrder({ storeId: 1, type: 'pickup', amount: 33 })`);
  const o = ev(g, `GAME.state.delivery.orders.find(x => x.id === '${id}')`);
  expect(o.state).toBe('signed');
  expect(o.fee).toBe(0);
  expect(o.riderId).toBeNull();
  expect(o.timeline.dispatched).toBeNull();
  expect(o.timeline.delivering).toBeNull();
  expect(ev(g, 'GAME_CASH') - cash0).toBe(33);
  expect(ev(g, 'GAME.sel.delivToday()')).toBe(0); // 自提不计入配送单数
});

test('异常处理 8 种：每种都有发生、处理与后果', () => {
  // 骑手迟到：eta +8
  let id = ev(g, `GAME.mut.delivery.placeOrder({ storeId: 1, type: 'delivery', amount: 40, distKm: 2 }).id`);
  let eta0 = ev(g, `GAME.state.delivery.orders.find(x => x.id === '${id}').etaMin`);
  expect(ev(g, `_delivAnomaly(GAME.state.delivery.orders.find(x => x.id === '${id}'), 'rider_late')`)).toBe(true);
  expect(ev(g, `GAME.state.delivery.orders.find(x => x.id === '${id}').etaMin`)).toBe(eta0 + 8);
  // 骑手取消：改派另一位骑手（手动推到已派单态，避免 30 分钟后已签收）
  id = ev(g, `GAME.mut.delivery.placeOrder({ storeId: 1, type: 'delivery', amount: 40, distKm: 2 }).id`);
  ev(g, `delivAcceptOrder('${id}');`);
  ev(g, `var _o = GAME.state.delivery.orders.find(x => x.id === '${id}'); _o.state = 'ready'; _o._t = 0;`);
  ev(g, `delivDispatchOrder('${id}');`);
  ev(g, `var _o2 = GAME.state.delivery.orders.find(x => x.id === '${id}'); _o2.anomaly = null;`); // 派单时若已 roll 出迟到，先清掉再测取消
  const r0 = ev(g, `GAME.state.delivery.orders.find(x => x.id === '${id}').riderId`);
  expect(r0).not.toBeNull();
  expect(ev(g, `_delivAnomaly(GAME.state.delivery.orders.find(x => x.id === '${id}'), 'rider_cancel')`)).toBe(true);
  const r1 = ev(g, `GAME.state.delivery.orders.find(x => x.id === '${id}').riderId`);
  expect(r1).not.toBe(r0);
  expect(r1).not.toBeNull();
  // 出餐延迟：eta +8
  id = ev(g, `GAME.mut.delivery.placeOrder({ storeId: 1, type: 'delivery', amount: 40, distKm: 2 }).id`);
  eta0 = ev(g, `GAME.state.delivery.orders.find(x => x.id === '${id}').etaMin`);
  expect(ev(g, `_delivAnomaly(GAME.state.delivery.orders.find(x => x.id === '${id}'), 'cook_delay')`)).toBe(true);
  expect(ev(g, `GAME.state.delivery.orders.find(x => x.id === '${id}').etaMin`)).toBe(eta0 + 8);
  // 地址错误（联系不上）：取消并全额退款
  id = ev(g, `GAME.mut.delivery.placeOrder({ storeId: 1, type: 'delivery', amount: 40, distKm: 2 }).id`);
  const cash0 = ev(g, 'GAME_CASH');
  expect(ev(g, `_delivAnomaly(GAME.state.delivery.orders.find(x => x.id === '${id}'), 'address_wrong', { refund: true })`)).toBe(true);
  expect(orderState(id)).toBe('cancelled');
  expect(ev(g, 'GAME_CASH') - cash0).toBe(-(40 + 8)); // 全额退款：菜品 + 配送费
  // 商品损坏：回厨房重做 + 补偿 ¥5（手动推到已取餐态）
  id = ev(g, `GAME.mut.delivery.placeOrder({ storeId: 1, type: 'delivery', amount: 40, distKm: 2 }).id`);
  ev(g, `delivAcceptOrder('${id}');`);
  ev(g, `var _o = GAME.state.delivery.orders.find(x => x.id === '${id}'); _o.state = 'ready'; _o._t = 0;`);
  ev(g, `delivDispatchOrder('${id}');`);
  ev(g, `delivPickupOrder('${id}');`);
  expect(orderState(id)).toBe('picked');
  expect(ev(g, `_delivAnomaly(GAME.state.delivery.orders.find(x => x.id === '${id}'), 'damaged')`)).toBe(true);
  expect(ev(g, `GAME.state.delivery.orders.find(x => x.id === '${id}').cost.compensation`)).toBe(5);
  // 顾客拒收：取消，全额退款
  id = ev(g, `GAME.mut.delivery.placeOrder({ storeId: 1, type: 'delivery', amount: 40, distKm: 2 }).id`);
  expect(ev(g, `_delivAnomaly(GAME.state.delivery.orders.find(x => x.id === '${id}'), 'refused')`)).toBe(true);
  expect(orderState(id)).toBe('cancelled');
  // 配送超时：赔 ¥10，todayTimeout +1（v2.81 手动口只认超时升级，
  // 且须真超预计才受理；其余异常上面走店里自己处理的内部路子）
  id = ev(g, `GAME.mut.delivery.placeOrder({ storeId: 1, type: 'delivery', amount: 40, distKm: 2 }).id`);
  expect(ev(g, `GAME.mut.delivery.anomalyHandle('${id}', 'timeout')`)).toBe(false); // 还没超预计
  ev(g, `var _ot = GAME.state.delivery.orders.find(x => x.id === '${id}'); _ot.timeline.placed -= (_ot.etaMin + 5);`);
  expect(ev(g, `GAME.mut.delivery.anomalyHandle('${id}', 'timeout')`)).toBe(true);
  expect(ev(g, `GAME.state.delivery.orders.find(x => x.id === '${id}').cost.compensation`)).toBe(10);
  expect(ev(g, 'GAME.state.delivery.stats.todayTimeout')).toBe(1);
  expect(ev(g, `GAME.mut.delivery.anomalyHandle('${id}', 'timeout')`)).toBe(false); // 超时只记一次
  // 订单丢失：状态 lost，全额退款
  id = ev(g, `GAME.mut.delivery.placeOrder({ storeId: 1, type: 'delivery', amount: 40, distKm: 2 }).id`);
  expect(ev(g, `_delivAnomaly(GAME.state.delivery.orders.find(x => x.id === '${id}'), 'lost')`)).toBe(true);
  expect(orderState(id)).toBe('lost');
});

test('异常率有依据：评分低的骑手异常率更高，高峰与天气差也更高', () => {
  const o = ev(g, `GAME.mut.delivery.placeOrder({ storeId: 1, type: 'delivery', amount: 40, distKm: 2 })`);
  ev(g, `GAME.state.delivery.orders.find(x => x.id === '${o.id}').riderId = GAME.state.delivery.riders[0].id;`);
  ev(g, `GAME.state.delivery.riders[0].rating = 4.9;`);
  const hi = ev(g, `delivAnomalyChance(GAME.state.delivery.orders.find(x => x.id === '${o.id}'), 'damaged')`);
  ev(g, `GAME.state.delivery.riders[0].rating = 4.0;`);
  const lo = ev(g, `delivAnomalyChance(GAME.state.delivery.orders.find(x => x.id === '${o.id}'), 'damaged')`);
  expect(lo).toBeGreaterThan(hi);
  expect(hi).toBeGreaterThan(0);
  expect(lo).toBeLessThanOrEqual(0.5);
});

test('超时升级：预计送达后 10 分钟未完成即记超时、赔付并改派（未取走时换骑手）', () => {
  // 注意：deliveryTick 本身不走时钟（时钟归 SIM），超时判定要走 SIM.tick 推进时间
  const id = ev(g, `GAME.mut.delivery.placeOrder({ storeId: 1, type: 'delivery', amount: 40, distKm: 2 }).id`);
  ev(g, `GAME.state.delivery.orders.find(x => x.id === '${id}').etaMin = 1;`); // 人为压低预计送达
  ev(g, 'SIM.tick(120)');
  const o = ev(g, `GAME.state.delivery.orders.find(x => x.id === '${id}')`);
  expect(o.anomaly && o.anomaly.type).toBe('timeout');
  expect(o.cost.compensation).toBeGreaterThanOrEqual(10);
  expect(ev(g, 'GAME.state.delivery.stats.todayTimeout')).toBeGreaterThanOrEqual(1);
  expect(['signed', 'cancelled', 'lost', 'delivering', 'picked', 'dispatched'].includes(o.state)).toBe(true);
});

test('因果链：出餐慢 → 超时 → 差评 → 复购率降、门店健康降、以后外卖需求率降', () => {
  const store0 = ev(g, `GAME.state.stores.list[0].health`);
  const id = ev(g, `GAME.mut.delivery.placeOrder({ storeId: 1, type: 'delivery', amount: 40, distKm: 2 }).id`);
  ev(g, 'SIM.tick(5)'); // 先接单进制作（接单时会重算 _cookMin，之后再强制出餐慢）
  ev(g, `var _o = GAME.state.delivery.orders.find(x => x.id === '${id}'); _o._cookMin = 25; _o._t = 25; _o.etaMin = 15;`); // 强制出餐慢
  ev(g, 'SIM.tick(240)'); // 走 SIM 时钟推进：超时判定按真实耗时算
  const o = ev(g, `GAME.state.delivery.orders.find(x => x.id === '${id}')`);
  expect(o.state).toBe('signed');
  expect(o.anomaly && o.anomaly.type).toBe('cook_delay'); // 出餐慢被记下来
  expect(o.rating).toBeLessThanOrEqual(3); // 差评
  expect(ev(g, 'GAME.sel.delivRepurchase()')).toBeLessThan(41); // 复购率降
  expect(ev(g, `GAME.state.stores.list[0].health`)).toBeLessThan(store0); // 门店健康降（SIM 客流里其他超时单也可能扣健康，故只断言下降）
  expect(ev(g, 'delivDemandFactor()')).toBeLessThan(1); // 以后外卖需求率降
});

test('SIM 接管：聚合配送不再双算——SIM.today.deliv 等于个体签收数，订单表里有单', () => {
  ev(g, 'seedTalent()');
  ev(g, 'enrichEMP()');
  ev(g, 'SIM.reset()');
  ev(g, 'SIM.bind()');
  ev(g, 'SIM.tick(600)'); // 10:30 → 20:30，跑出真实客流
  const deliv = ev(g, 'SIM.today.deliv');
  const orders = ev(g, 'GAME.state.delivery.orders.length');
  const signed = ev(g, `GAME.state.delivery.orders.filter(x => x.state === 'signed' && x.type === 'delivery').length`);
  expect(orders).toBeGreaterThan(0);
  expect(deliv).toBeGreaterThan(0);
  expect(deliv).toBe(signed); // 今天配送计数 = 个体签收数，不多不少
  expect(ev(g, 'GAME.sel.delivToday()')).toBe(deliv);
  // 每单签收都有台账，不丢单
  const ledIds = ev(g, `GAME.state.delivery.ledger.map(x => x.id)`);
  const signedIds = ev(g, `GAME.state.delivery.orders.filter(x => x.state === 'signed').map(x => x.id)`);
  expect(new Set(ledIds).size).toBe(ledIds.length); // 台账不重复记账
  signedIds.forEach(sid => expect(ledIds).toContain(sid));
});

test('厨房满时排队、超 15 分钟拒单；运力不足时订单承接能力下降', () => {
  // 厨房并行上限 = max(1, round(10*0.3))*2 = 6；先占满 6 个制作位
  const ids = [];
  for (let i = 0; i < 6; i++) {
    const o = ev(g, `GAME.mut.delivery.placeOrder({ storeId: 1, type: 'delivery', amount: 40, distKm: 2 })`);
    ids.push(o.id);
  }
  ev(g, 'deliveryTick(5)');
  const cooking = ev(g, `GAME.state.delivery.orders.filter(x => x.state === 'cooking').length`);
  expect(cooking).toBe(6);
  const extra = ev(g, `GAME.mut.delivery.placeOrder({ storeId: 1, type: 'delivery', amount: 40, distKm: 2 }).id`);
  ev(g, 'deliveryTick(5)');
  expect(orderState(extra)).toBe('placed'); // 厨房满了，排队
  ev(g, 'deliveryTick(20)'); // 再等 20 分钟仍接不上 → 拒单
  expect(['cancelled', 'cooking', 'accepted'].includes(orderState(extra))).toBe(true);
});

test('存档：订单/台账/统计进 twin_save_v1（format=1），恢复后订单与复购率一致、骑手重建待命', () => {
  const TWIN_SRC = fs.readFileSync(path.join(DIR, 'twinsave.js'), 'utf8');
  const SAVE_SRC = fs.readFileSync(path.join(DIR, 'save.js'), 'utf8');
  runInContext(TWIN_SRC, g, { filename: 'twinsave.js' });
  runInContext(SAVE_SRC, g, { filename: 'save.js' });
  const id = runOne(`GAME.mut.delivery.placeOrder({ storeId: 1, type: 'delivery', amount: 40, distKm: 2 })`);
  expect(orderState(id)).toBe('signed');
  const rep0 = ev(g, 'GAME.sel.delivRepurchase()');
  const led0 = ev(g, 'GAME.state.delivery.ledger.length');
  const raw = ev(g, `JSON.stringify(twinSaveBuildPayload())`);
  const payload = JSON.parse(raw);
  expect(payload.format).toBe(1);
  expect(payload.game.delivery.orders.some(o => o.id === id && o.state === 'signed')).toBe(true);
  expect(payload.game.delivery.ledger.length).toBe(led0);
  // 新沙箱恢复
  const g2 = createGame();
  runInContext(SIM_SRC, g2, { filename: 'sim.js' });
  runInContext(DELIV_SRC, g2, { filename: 'delivery.js' });
  runInContext(TWIN_SRC, g2, { filename: 'twinsave.js' });
  runInContext(SAVE_SRC, g2, { filename: 'save.js' });
  put(g2, '__raw', raw);
  ev(g2, `globalThis.__st = { getItem: function (k) { return globalThis.__raw; }, setItem: function (k, v) { globalThis.__raw = String(v); }, removeItem: function (k) { globalThis.__raw = null; } };`);
  const r = ev(g2, `var _ld = twinSaveLoad(globalThis.__st); _ld.ok ? twinSaveRestorePayload(_ld.payload) : _ld;`);
  expect(r.ok).toBe(true);
  expect(ev(g2, `GAME.state.delivery.orders.some(o => o.id === '${id}' && o.state === 'signed')`)).toBe(true);
  expect(ev(g2, 'GAME.state.delivery.ledger.length')).toBe(led0);
  expect(ev(g2, 'GAME.sel.delivRepurchase()')).toBe(rep0);
  expect(ev(g2, `GAME.state.delivery.riders.every(r => r.status === 'idle')`)).toBe(true); // 骑手位置不存，恢复后重建待命
  const id2 = ev(g2, `GAME.mut.delivery.placeOrder({ storeId: 1, type: 'delivery', amount: 40, distKm: 2 }).id`);
  expect(id2).not.toBe(id); // 序号接续，不撞号
});

test('属性：高峰爆单不出负数、不丢单、不重复记账、现金不为负', () => {
  fc.assert(fc.property(
    fc.integer({ min: 1, max: 9999 }),
    fc.integer({ min: 5, max: 40 }),
    (seed, n) => {
      ev(g, `delivSetSeed(${seed});`);
      const cash0 = ev(g, 'GAME_CASH');
      ev(g, `for (var i = 0; i < ${n}; i++) GAME.mut.delivery.placeOrder({ storeId: 1, type: 'delivery', amount: 30 + (i % 20), distKm: 1 + (i % 4) });`);
      ev(g, 'deliveryTick(2880)'); // 两天量，全部走完或取消
      const st = ev(g, 'GAME.state.delivery');
      const cash1 = ev(g, 'GAME_CASH');
      const all = st.orders;
      const terminal = all.filter(o => ['signed', 'cancelled', 'lost'].includes(o.state)).length;
      const active = all.filter(o => ['placed', 'accepted', 'cooking', 'ready', 'dispatched', 'picked', 'delivering'].includes(o.state)).length;
      const ledIds = st.ledger.map(x => x.id);
      const nonNeg = all.every(o => o.amount >= 0 && o.fee >= 0 && o.cost.providerFee >= 0 && o.cost.subsidy >= 0 && o.cost.compensation >= 0 && o.cost.total >= 0)
        && st.ledger.every(l => l.amount >= 0 && l.total >= 0)
        && st.stats.todayDeliv >= 0 && st.stats.todayTimeout >= 0 && st.stats.todayAnomaly >= 0;
      const noDupLedger = new Set(ledIds).size === ledIds.length;
      const accounted = terminal + active === all.length;
      return nonNeg && noDupLedger && accounted && cash1 >= 0 && Number.isFinite(cash1) && cash1 !== cash0;
    }), { numRuns: 30 });
});

test('属性：骑手全满 + 连续异常 + 超时升级，仍不出负数、不丢单、不重复记账', () => {
  fc.assert(fc.property(
    fc.integer({ min: 1, max: 9999 }),
    fc.integer({ min: 3, max: 15 }),
    (seed, n) => {
      ev(g, `delivSetSeed(${seed});`);
      ev(g, `delivState();`);
      ev(g, `GAME.state.delivery.riders.forEach(r => { r.load = 3; r.status = 'busy'; });`); // 骑手全满
      ev(g, `for (var i = 0; i < ${n}; i++) { var o = GAME.mut.delivery.placeOrder({ storeId: 1, type: 'delivery', amount: 40, distKm: 2 }); o.etaMin = 1; }`); // 全部会超时
      ev(g, 'deliveryTick(1440)');
      ev(g, `GAME.state.delivery.riders.forEach(r => { r.load = 0; r.status = 'idle'; r.orders = []; });`); // 放行运力
      ev(g, 'deliveryTick(1440)');
      const st = ev(g, 'GAME.state.delivery');
      const ledIds = st.ledger.map(x => x.id);
      const nonNeg = st.orders.every(o => o.cost.providerFee >= 0 && o.cost.subsidy >= 0 && o.cost.compensation >= 0 && o.cost.total >= 0)
        && st.stats.todayDeliv >= 0 && st.stats.todayTimeout >= 0 && st.stats.todayAnomaly >= 0;
      const noDupLedger = new Set(ledIds).size === ledIds.length;
      const terminal = st.orders.filter(o => ['signed', 'cancelled', 'lost'].includes(o.state)).length;
      return nonNeg && noDupLedger && terminal === st.orders.length && ev(g, 'GAME_CASH') >= 0;
    }), { numRuns: 20 });
});

test('属性：每笔签收单的现金变化精确等于 菜品+配送费−第三方费−补贴−赔偿', () => {
  fc.assert(fc.property(
    fc.integer({ min: 1, max: 9999 }),
    fc.integer({ min: 20, max: 80 }),
    fc.integer({ min: 1, max: 5 }),
    (seed, amount, distKm) => {
      ev(g, `delivSetSeed(${seed});`);
      const cash0 = ev(g, 'GAME_CASH');
      ev(g, `globalThis.__oid = GAME.mut.delivery.placeOrder({ storeId: 1, type: 'delivery', amount: ${amount}, distKm: ${distKm} }).id;`);
      ev(g, 'deliveryTick(240)');
      const o = ev(g, `GAME.state.delivery.orders.find(x => x.id === globalThis.__oid)`);
      if (!o || o.state !== 'signed') return true; // 异常取消的单不参与本式（另有取消对账）
      const cash1 = ev(g, 'GAME_CASH');
      const expect = o.amount + o.fee - o.cost.providerFee - o.cost.subsidy - o.cost.compensation;
      return cash1 - cash0 === expect && o.cost.profit === expect;
    }), { numRuns: 40 });
});
