/* v2.47 外卖深化二期：保量返佣对赌 / 大促专场与新客首单 /
 * 自家骑手运力排班 / 自营外卖渠道。加载方式同 v229-platform.test.js。
 * 覆盖：开局零变化、成功与拒绝、真账（只扣一次/只到账一次）、
 * 对订单分流与现金的真实影响、旧档懒补齐、界面入口文案。 */
import { test, expect } from 'vitest';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createGame, ev } from './harness.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const load = (g, f) => runInContext(fs.readFileSync(path.join(SB, f), 'utf8'), g, { filename: f });
function newGame() { const g = createGame(); load(g, 'delivery.js'); load(g, 'competition/rivals.js'); load(g, 'platform/platforms.js'); return g; }
function signedGame() { const g = newGame(); ev(g, `GAME.mut.platforms.signContract('meituan', {})`); return g; }
const cash = g => ev(g, 'GAME_CASH');
const online = g => ev(g, `platformState().storefronts.filter(f => f.platformId === 'meituan' && f.status === '营业中').length`);

test('开局零变化：没签保量、没开自家入口、运力照常，分流与曝光与旧口径一致', () => {
  const g = signedGame();
  expect(ev(g, `GAME.sel.platRebateProgress('meituan')`)).toBeNull();
  expect(ev(g, 'GAME.sel.platOwnChannelInfo().status')).toBe('未开通');
  expect(ev(g, 'GAME.sel.delivCapacityInfo().plan')).toBe('standard');
  expect(ev(g, 'GAME.sel.delivCapacityInfo().dailyCost')).toBe(0);
  const split = ev(g, 'GAME.sel.platSplitCounts(1, 100)');
  expect(split.ownChannel).toBe(0);
  expect(split.own).toBe(split.ownBase);
  expect(split.own + split.byPlatform.meituan + split.byPlatform.eleme).toBe(100);
  const cash0 = cash(g);
  ev(g, 'GAME.mut.time.advanceDays(5)');
  expect(cash(g)).toBe(cash0); // 没开任何新东西，不扣维护不扣排班
});

test('保量返佣达标：签约费真扣、只数签约后单量、跑满 30 天返技术服务费比例且只到账一次', () => {
  const g = signedGame();
  const n = online(g);
  // 签约前的单不算进保量
  ev(g, `GAME.mut.platforms.generateOrders(1, 'meituan', 50, { amount: 100, distKm: 2 })`);
  const cash0 = cash(g);
  const pv = ev(g, `GAME.sel.platRebatePreview('meituan')`);
  expect(pv.vol30).toBe(50);
  expect(pv.tiers.find(t => t.tierId === 'steady').target).toBe(n * 2 * 30);
  const sign = ev(g, `GAME.mut.platforms.signRebateDeal('meituan', 'steady')`);
  expect(sign.ok).toBe(true);
  expect(cash(g)).toBe(cash0 - 2000); // 签约费
  expect(ev(g, `GAME.mut.platforms.signRebateDeal('meituan', 'push').ok`)).toBe(false); // 同时只跑一份
  let prog = ev(g, `GAME.sel.platRebateProgress('meituan')`);
  expect(prog.orders).toBe(0); // 签约前 50 单不算
  expect(prog.target).toBe(n * 60);
  ev(g, `GAME.mut.platforms.generateOrders(1, 'meituan', ${n * 60}, { amount: 100, distKm: 2 })`);
  prog = ev(g, `GAME.sel.platRebateProgress('meituan')`);
  expect(prog.orders).toBe(n * 60);
  expect(prog.shortfall).toBe(0);
  expect(prog.rebateIfHit).toBe(Math.round(prog.techFees * 0.10));
  const cash1 = cash(g);
  const pending = ev(g, 'GAME.sel.platPendingSettle()');
  ev(g, 'GAME.mut.time.advanceDays(30)'); // 周期结束结算；平台批次也在这期间到账
  const deal = ev(g, 'platformState().rebateDeals[0]');
  expect(deal.status).toBe('已结算');
  expect(deal.finalOrders).toBe(n * 60);
  expect(deal.rebatePaid).toBe(prog.rebateIfHit);
  expect(cash(g)).toBe(cash1 + pending + deal.rebatePaid);
  // 重复推进不重复返
  const cash2 = cash(g);
  ev(g, 'GAME.mut.platforms.v247Tick(GAME.state.time.day); GAME.mut.time.advanceDays(3)');
  expect(cash(g)).toBe(cash2);
  expect(ev(g, 'platformState().rebateDeals[0].rebatePaid')).toBe(deal.rebatePaid);
});

test('保量返佣未达标：按差额赔付真扣且有上限；现金不够挂账、补上后自动付清；解约作废', () => {
  const g = signedGame();
  const n = online(g);
  ev(g, `GAME.mut.platforms.signRebateDeal('meituan', 'allin')`); // 目标 n*210，赔 ¥4/单上限 30000
  ev(g, `GAME.mut.platforms.generateOrders(1, 'meituan', 10, { amount: 100, distKm: 2 })`);
  const prog = ev(g, `GAME.sel.platRebateProgress('meituan')`);
  expect(prog.penaltyIfMiss).toBe(Math.min(30000, (n * 210 - 10) * 4));
  const cash0 = cash(g);
  const pending = ev(g, 'GAME.sel.platPendingSettle()');
  ev(g, 'GAME.mut.time.advanceDays(30)');
  const deal = ev(g, 'platformState().rebateDeals[0]');
  expect(deal.status).toBe('已结算');
  expect(deal.penaltyPaid).toBe(prog.penaltyIfMiss);
  expect(cash(g)).toBe(cash0 + pending - deal.penaltyPaid);

  // 现金不够：挂账不扣成负数，补钱后日推进付清
  const g2 = signedGame();
  ev(g2, `GAME.mut.platforms.signRebateDeal('meituan', 'steady')`);
  ev(g2, 'GAME_CASH = 100');
  ev(g2, 'GAME.mut.time.advanceDays(30)');
  let deal2 = ev(g2, 'platformState().rebateDeals[0]');
  expect(deal2.status).toBe('待付赔款');
  expect(deal2.penaltyDue).toBeGreaterThan(100);
  expect(cash(g2)).toBe(100);
  ev(g2, 'GAME_CASH = 100000');
  ev(g2, 'GAME.mut.time.advanceDays(1)');
  deal2 = ev(g2, 'platformState().rebateDeals[0]');
  expect(deal2.status).toBe('已结算');
  expect(cash(g2)).toBe(100000 - deal2.penaltyPaid);

  // 解约作废：不结算不赔
  const g3 = signedGame();
  ev(g3, `GAME.mut.platforms.signRebateDeal('meituan', 'steady')`);
  ev(g3, `GAME.mut.platforms.terminate('meituan')`);
  expect(ev(g3, 'platformState().rebateDeals[0].status')).toBe('已作废');
  const cash3 = cash(g3);
  ev(g3, 'GAME.mut.time.advanceDays(35)');
  expect(cash(g3)).toBe(cash3); // 无未结批次、无赔付
  // 未签约 / 现金不足拒绝且不动钱
  const g4 = newGame();
  expect(ev(g4, `GAME.mut.platforms.signRebateDeal('meituan', 'steady').ok`)).toBe(false);
  const g5 = signedGame();
  ev(g5, 'GAME_CASH = 500');
  expect(ev(g5, `GAME.mut.platforms.signRebateDeal('meituan', 'steady').ok`)).toBe(false);
  expect(cash(g5)).toBe(500);
  expect(ev(g5, 'platformState().rebateDeals.length')).toBe(0);
});

test('大促专场：履约分不够报不了、够格报名真扣预算曝光大涨、30 天只能报一期', () => {
  const g = signedGame();
  const n = online(g);
  // 把履约分压下去：大量迟到单
  ev(g, `GAME.mut.platforms.generateOrders(1, 'meituan', 30, { amount: 100, distKm: 4, onTime: false })`);
  ev(g, 'platformState().storefronts.forEach(f => { f.score = 60; })');
  const cash0 = cash(g);
  const no = ev(g, `GAME.mut.platforms.setCampaign('meituan', 'festival')`);
  expect(no.ok).toBe(false);
  expect(no.reason).toContain('履约分');
  expect(cash(g)).toBe(cash0);
  ev(g, 'platformState().storefronts.forEach(f => { f.score = 90; })');
  const exp0 = ev(g, `platformState().storefronts.find(f => f.storeId === 1 && f.platformId === 'meituan').exposure`);
  const r = ev(g, `GAME.mut.platforms.setCampaign('meituan', 'festival')`);
  expect(r.ok).toBe(true);
  expect(r.cost).toBe(n * 800 * 3);
  expect(cash(g)).toBe(cash0 - r.cost);
  const exp1 = ev(g, `platformState().storefronts.find(f => f.storeId === 1 && f.platformId === 'meituan').exposure`);
  expect(exp1).toBeGreaterThan(exp0 * 1.2);
  const o = ev(g, `platRecordOrder(1, 'meituan', { amount: 100, distKm: 2 })`);
  expect(o.subsidyTotal).toBe(8); // 满40减8
  expect(ev(g, 'platformState().campaigns[0].totalOrders')).toBe(1);
  ev(g, 'GAME.mut.time.advanceDays(3)'); // 大促结束
  expect(ev(g, 'platformState().campaigns[0].status')).toBe('已结束');
  const again = ev(g, `GAME.mut.platforms.setCampaign('meituan', 'festival')`);
  expect(again.ok).toBe(false);
  expect(again.reason).toContain('大促');
  ev(g, 'GAME.mut.time.advanceDays(27)'); // 距首报满 30 天
  ev(g, 'platformState().storefronts.forEach(f => { f.score = 90; })');
  expect(ev(g, `GAME.mut.platforms.setCampaign('meituan', 'festival').ok`)).toBe(true);
});

test('新客首单：只补新客、老客不补贴、新客沉淀抬复购、活动归因分开记', () => {
  const g = signedGame();
  const rep0 = ev(g, 'delivState().stats.repurchase');
  const r = ev(g, `GAME.mut.platforms.setCampaign('meituan', 'newguest')`);
  expect(r.ok).toBe(true);
  const newO = ev(g, `platRecordOrder(1, 'meituan', { amount: 100, distKm: 2, newGuest: true })`);
  expect(newO.newGuest).toBe(true);
  expect(newO.subsidyTotal).toBe(10);
  expect(newO.customerPaid).toBe(90);
  const oldO = ev(g, `platRecordOrder(1, 'meituan', { amount: 100, distKm: 2, newGuest: false })`);
  expect(oldO.subsidyTotal).toBe(0);
  expect(oldO.merchantReceivable).toBe(100);
  const camp = ev(g, 'platformState().campaigns[0]');
  expect(camp.orders).toBe(1); // 吃到补贴的
  expect(camp.totalOrders).toBe(2); // 活动期全部
  expect(camp.newGuests).toBe(1);
  expect(ev(g, 'delivState().stats.repurchase')).toBeCloseTo(rep0 + 0.01, 2);
  // 自然流量里也有新客（确定性序列，约三成半）
  ev(g, `GAME.mut.platforms.generateOrders(1, 'meituan', 40, { amount: 100, distKm: 2 })`);
  const camp2 = ev(g, 'platformState().campaigns[0]');
  expect(camp2.newGuests).toBeGreaterThan(5);
  expect(camp2.newGuests).toBeLessThan(30);
  expect(ev(g, 'delivState().stats.repurchase')).toBeGreaterThan(rep0 + 0.05);
});

test('运力排班跨店支援：改档真扣钱、同城别店骑手能补位、每日扣费、扣不起退回照常', () => {
  const g = newGame();
  ev(g, `GAME.state.stores.list.push({ id: 2, name: '行无疆·广州2店', city: '广州', zone: '海珠', kind: '快餐', revenue: 5000, health: 88, staff: 10, status: '营业中' });
    delivState();`);
  const stores = ev(g, 'delivCapacityStores().length');
  expect(stores).toBe(2);
  const cash0 = cash(g);
  const r = ev(g, `GAME.mut.delivery.setCapacityPlan('cross')`);
  expect(r.ok).toBe(true);
  expect(r.costToday).toBe(30 * stores);
  expect(cash(g)).toBe(cash0 - 30 * stores);
  expect(ev(g, `GAME.mut.delivery.setCapacityPlan('cross').ok`)).toBe(false); // 同档
  // 本店骑手全忙时，别家店（同城）骑手补位接单
  const picked = ev(g, `(function(){
    var st = delivState();
    var store = GAME.state.stores.list[0];
    st.riders.forEach(function(x){ if (x.provider === 'self' && x.storeId === store.id) { x.status = 'toCustomer'; x.load = 3; } });
    var o = delivPlaceOrder({ storeId: store.id, type: 'delivery', amount: 50, distKm: 2 });
    o.state = 'ready';
    var rider = delivAssignRider(o);
    return rider ? { provider: rider.provider, storeId: rider.storeId, city: rider.city, orderCity: o.city, orderStore: store.id } : null;
  })()`);
  expect(picked).not.toBeNull();
  expect(picked.provider).toBe('self'); // 不是第三方，是别家店自家骑手
  expect(picked.storeId).not.toBe(picked.orderStore);
  expect(picked.city).toBe(picked.orderCity);
  // 每日扣费只扣一次
  const cash1 = cash(g);
  ev(g, 'GAME.mut.time.advanceDays(1)');
  expect(cash(g)).toBe(cash1 - 30 * stores);
  ev(g, 'GAME.mut.delivery.capacityDayTick(GAME.state.time.day)');
  expect(cash(g)).toBe(cash1 - 30 * stores);
  // 扣不起自动退回照常
  ev(g, 'GAME_CASH = 10');
  ev(g, 'GAME.mut.time.advanceDays(1)');
  expect(ev(g, 'GAME.sel.delivCapacityInfo().plan')).toBe('standard');
  expect(cash(g)).toBe(10);
  // 现金不足改不了档
  expect(ev(g, `GAME.mut.delivery.setCapacityPlan('peak').ok`)).toBe(false);
  expect(ev(g, 'GAME.sel.delivCapacityInfo().plan')).toBe('standard');
});

test('运力排班高峰增援：每店多一位增援骑手真接单、退回照常时空闲增援退场忙的送完再退', () => {
  const g = newGame();
  ev(g, 'delivState()');
  const stores = ev(g, 'delivCapacityStores().length');
  const self0 = ev(g, `delivState().riders.filter(r => r.provider === 'self').length`);
  const cash0 = cash(g);
  const r = ev(g, `GAME.mut.delivery.setCapacityPlan('peak')`);
  expect(r.ok).toBe(true);
  expect(r.costToday).toBe(150 * stores);
  expect(cash(g)).toBe(cash0 - 150 * stores);
  expect(r.tempAdded).toBe(stores);
  expect(ev(g, 'GAME.sel.delivCapacityInfo().tempRiders')).toBe(stores);
  expect(ev(g, `delivState().riders.filter(r => r.provider === 'self').length`)).toBe(self0 + stores);
  // 增援骑手能被派单
  const got = ev(g, `(function(){
    var st = delivState();
    var store = GAME.state.stores.list[0];
    st.riders.forEach(function(x){ if (x.provider === 'self' && !x.temp) { x.status = 'toCustomer'; x.load = 3; } });
    var o = delivPlaceOrder({ storeId: store.id, type: 'delivery', amount: 50, distKm: 2 });
    o.state = 'ready';
    var rider = delivDispatchOrder(o.id);
    return rider ? { temp: !!rider.temp, orderId: o.id } : null;
  })()`);
  expect(got.temp).toBe(true);
  // 退回照常：空闲增援退场，忙的留下送完
  const back = ev(g, `GAME.mut.delivery.setCapacityPlan('standard')`);
  expect(back.ok).toBe(true);
  expect(back.costToday).toBe(0);
  expect(ev(g, 'GAME.sel.delivCapacityInfo().tempRiders')).toBe(0);
  expect(ev(g, `delivState().riders.filter(r => r.temp).length`)).toBe(1); // 忙的那位还在
  // 送完签收后退场
  ev(g, `(function(){
    var o = delivOrderById('${got.orderId}');
    o.state = 'delivering';
    delivSignOrder(o.id);
  })()`);
  expect(ev(g, `delivState().riders.filter(r => r.temp).length`)).toBe(0);
  // 照常排班不再每日扣费
  const cash1 = cash(g);
  ev(g, 'GAME.mut.time.advanceDays(3)');
  expect(cash(g)).toBe(cash1);
});

test('自营渠道：开通与推广真扣钱、分流切走平台份额、自家单签收现金直达不抽佣、每日扣费与自动暂停', () => {
  const g = signedGame();
  const cash0 = cash(g);
  const open = ev(g, 'GAME.mut.platforms.openOwnChannel()');
  expect(open.ok).toBe(true);
  expect(open.cost).toBe(20000 + 120);
  expect(cash(g)).toBe(cash0 - 20120);
  expect(ev(g, 'GAME.mut.platforms.openOwnChannel().ok')).toBe(false);
  const split0 = ev(g, 'GAME.sel.platSplitCounts(1, 100)');
  expect(split0.ownChannel).toBeGreaterThan(0);
  expect(split0.own + split0.byPlatform.meituan + split0.byPlatform.eleme).toBe(100);
  // 推广升档：今天多出的推广费当场付，分流份额与总单量都涨
  const cash1 = cash(g);
  const promo = ev(g, `GAME.mut.platforms.setOwnChannelPromo('strong')`);
  expect(promo.ok).toBe(true);
  expect(promo.paidToday).toBe(500);
  expect(cash(g)).toBe(cash1 - 500);
  const split1 = ev(g, 'GAME.sel.platSplitCounts(1, 100)');
  expect(split1.ownChannel).toBeGreaterThan(split0.ownChannel);
  expect(split1.byPlatform.meituan).toBeLessThan(split0.byPlatform.meituan);
  // 自家单：落 delivery 池、标渠道、签收现金 = 菜品+配送费（无抽佣无履约费）
  const o = ev(g, 'GAME.mut.platforms.recordOwnChannelOrder(1, { amount: 100, distKm: 2 })');
  expect(o.channel).toBe('ownChannel');
  const cash2 = cash(g);
  ev(g, `(function(){ var x = delivOrderById('${o.id}'); x.state = 'delivering'; delivSignOrder(x.id); })()`);
  expect(cash(g)).toBe(cash2 + 100 + o.fee);
  const info = ev(g, 'GAME.sel.platOwnChannelInfo()');
  expect(info.orders).toBe(1);
  expect(info.revenue).toBe(100);
  expect(info.savedCommission).toBeGreaterThan(0);
  expect(info.dailyCost).toBe(120 + 500);
  // platFromFlow 总量切分：自家份额真落单，总数不超
  const made = ev(g, 'GAME.mut.platforms.fromFlow(GAME.state.stores.list[0], 20)');
  expect(made).toBe(20);
  expect(ev(g, 'GAME.sel.platOwnChannelInfo().orders')).toBeGreaterThan(1);
  // 每日扣维护+推广，只扣一次
  const cash3 = cash(g);
  ev(g, 'GAME.mut.time.advanceDays(1)');
  expect(cash(g)).toBeLessThanOrEqual(cash3 - 620 + 100000); // 平台批次可能同日到账，下面用 paidTotal 对账
  const info2 = ev(g, 'GAME.sel.platOwnChannelInfo()');
  expect(info2.maintenancePaid).toBe(240);
  expect(info2.promoPaid).toBe(1000);
  ev(g, 'GAME.mut.platforms.v247Tick(GAME.state.time.day)');
  expect(ev(g, 'GAME.sel.platOwnChannelInfo().maintenancePaid')).toBe(240);
  // 暂停不扣、恢复先付当日
  expect(ev(g, 'GAME.mut.platforms.pauseOwnChannel().ok')).toBe(true);
  expect(ev(g, 'GAME.sel.platSplitCounts(1, 100).ownChannel')).toBe(0);
  const cash4 = cash(g);
  ev(g, 'GAME.mut.time.advanceDays(2)');
  expect(ev(g, 'GAME.sel.platOwnChannelInfo().maintenancePaid')).toBe(240);
  const resume = ev(g, 'GAME.mut.platforms.resumeOwnChannel()');
  expect(resume.ok).toBe(true);
  expect(resume.cost).toBe(620);
  // 现金不够付当日费用自动暂停
  ev(g, 'GAME_CASH = 100');
  ev(g, 'GAME.mut.time.advanceDays(1)');
  expect(ev(g, 'GAME.sel.platOwnChannelInfo().status')).toBe('已暂停');
  expect(cash(g)).toBe(100);
  // 现金不足开通不了
  const g2 = newGame();
  ev(g2, 'GAME_CASH = 1000');
  expect(ev(g2, 'GAME.mut.platforms.openOwnChannel().ok')).toBe(false);
  expect(cash(g2)).toBe(1000);
  expect(ev(g2, 'GAME.sel.platOwnChannelInfo().status')).toBe('未开通');
});

test('旧档懒补齐：缺保量/自营/运力字段时 restore 补齐不抛错，新动作照常可用且不补扣', () => {
  const g = signedGame();
  ev(g, 'GAME.mut.platforms.openOwnChannel()');
  ev(g, `GAME.mut.delivery.setCapacityPlan('cross')`);
  ev(g, `(function(){
    var st = platformState();
    delete st.rebateDeals; delete st.ownChannel;
    st.campaigns.forEach(c => { delete c.totalOrders; delete c.newGuests; });
    delete delivState().capacity;
  })()`);
  const cash0 = cash(g);
  ev(g, 'platformRestore(); delivRestore()');
  expect(ev(g, 'Array.isArray(platformState().rebateDeals)')).toBe(true);
  expect(ev(g, 'GAME.sel.platOwnChannelInfo().status')).toBe('未开通'); // 旧档没这字段 = 没开过
  expect(ev(g, 'GAME.sel.delivCapacityInfo().plan')).toBe('standard');
  expect(cash(g)).toBe(cash0); // 读档不补扣
  expect(ev(g, `GAME.mut.platforms.signRebateDeal('meituan', 'steady').ok`)).toBe(true);
  expect(ev(g, 'GAME.mut.platforms.openOwnChannel().ok')).toBe(true);
  expect(ev(g, `GAME.mut.delivery.setCapacityPlan('peak').ok`)).toBe(true);
});

test('界面入口：保量/大促/新客/自家入口/运力都在平台运营页，文案只写经营事', () => {
  const g = signedGame();
  ev(g, 'GAME.mut.platforms.openOwnChannel()');
  const html = ev(g, `(function(){ var el = { innerHTML: '', querySelectorAll: function(){ return []; } }; platCenterHome(el, null, null); return el.innerHTML; })()`);
  for (const s of ['保量返佣', '签「稳一稳」保量', '报「大促专场满40减8」', '发「新客首单满25减10」',
    '自家点单入口', '少给平台抽佣约', '自家骑手运力', '运力改「跨店支援」', '运力改「高峰增援」']) {
    expect(html).toContain(s);
  }
  for (const bad of ['架构', 'GOAP', 'Utility', '决策引擎', '规则引擎', '状态机', 'LLM',
    '模型口径', '内部模型', '指挥中心', '工作台皮肤', '系数', '接口', '演算']) {
    expect(html).not.toContain(bad);
  }
  // 没签约时自家入口也能开（不依赖平台合同）
  const g2 = newGame();
  const html2 = ev(g2, `(function(){ var el = { innerHTML: '', querySelectorAll: function(){ return []; } }; platCenterHome(el, null, null); return el.innerHTML; })()`);
  expect(html2).toContain('开通自家点单入口');
});
