/* twin v3.34 C组 · 门店逐单备料账（order-inv-ops.js）：日订单
 * 量读订单流现账派生，每单用料分主料/辅料/调料/包装四类、
 * 按业态克数不同，逐单扣减与按座位派生的当日备料量比出充
 * 足率、先见底的料、预计售罄时段与缺口；只摆数不乘账不落
 * 键。吃紧店加急补货真扣钱管三天，增量只经厨房那一处差额
 * 合并（单独至多多 0.8 个百分点、与打包台帮厨合算至多多
 * 2%），没补货时厨房返回值逐位不变；拒绝零副作用、坏档清
 * 洗、文案只写游戏世界的事。 */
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
function fresh(cashAmt = 500000, withInv = true) {
  const g = createGame();
  load(g, 'store-order-ops.js');   // 订单流先拼入，单量读它的现账
  load(g, 'kitchen-queue-ops.js'); // 厨房出口做差额合并
  if (withInv) load(g, 'order-inv-ops.js');
  /* 第 214 天周四：广州1店日营收 ¥9,000 备料吃紧；客村店偏闲
   * 备料宽裕；深圳店关着门；火锅店主料吃紧；烘焙/饮品包装重。 */
  ev(g, `GAME.state.stores.list = [
    { id: 1, name: '行无疆·广州1店', city: '广州', kind: '粤菜', status: '营业中', seats: 60, staff: 14, revenue: 9000 },
    { id: 2, name: '行无疆·客村店', city: '广州', kind: '粤菜', status: '营业中', seats: 60, staff: 12, revenue: 2400 },
    { id: 3, name: '行无疆·深圳1店', city: '深圳', kind: '粤菜', status: '停业', seats: 60, staff: 12, revenue: 0 },
    { id: 4, name: '行无疆·火锅店', city: '成都', kind: '火锅', status: '营业中', seats: 80, staff: 18, revenue: 12000 },
    { id: 5, name: '行无疆·烘焙店', city: '上海', kind: '烘焙', status: '营业中', seats: 40, staff: 8, revenue: 0 },
    { id: 6, name: '行无疆·茶饮店', city: '广州', kind: '茶饮', status: '营业中', seats: 40, staff: 8, revenue: 0 }
  ];
  GAME.state.money.cash = ${cashAmt};
  GAME.state.storeops = { roster: { byStore: {} } };
  GAME.state.customers = { journey: { stores: { 1: { peakQueue: 36, peakDay: 214 } } } };
  GAME.state.sim2 = { cust: { dayStats: {} } };`);
  put(g, 'confirm', () => true);
  return g;
}
function setDay(g, day) { ev(g, `GAME.state.time.day = ${day}; gDay = ${day};`); }
const snap = g => J(g, `({ cash: GAME.state.money.cash,
  orderinv334: (GAME.state.cross && GAME.state.cross.orderinv334) || null,
  kitchen331: (GAME.state.cross && GAME.state.cross.kitchen331) || null,
  storeorder328: (GAME.state.cross && GAME.state.cross.storeorder328) || null })`);
const catOf = (v, key) => v.cats.find(c => c.key === key);

test('开局零变化：只看备料账不落键不动账，补货增量恒 0、厨房恒 1', () => {
  const g = fresh();
  const before = snap(g);
  const v = J(g, 'orderInvView(1)');
  expect(v.orders).toBe(273);
  const html = ev(g, 'orderInvCardHTML()');
  expect(html).toContain('逐单备料账'.slice(0, 2)); // 卡面摆备料账
  expect(J(g, 'orderInvTick()')).toEqual({ ended: 0 });
  expect(ev(g, 'orderInvRestockBonus(1)')).toBe(0);
  expect(ev(g, 'kitchen331TrafficFactor(1)')).toBe(1);
  expect(snap(g)).toEqual(before);
  expect(ev(g, 'GAME.state.cross.orderinv334')).toBeUndefined();
});

test('逐单扣减确定性：单量读订单流现账，四类料扣减=每单克数×单量', () => {
  const g = fresh();
  const v = J(g, 'orderInvView(1)');
  expect(J(g, 'orderInvView(1)')).toEqual(v); // 同一天同一家店读数每次一样
  expect(v.orders).toBe(J(g, 'storeOrderView(1)').orders); // 与订单流同一本账
  expect(v.cats.map(c => c.name)).toEqual(['主料', '辅料', '调料', '包装']);
  for (const c of v.cats) {
    expect(c.needG).toBe(Math.round(c.perOrderG * v.orders));
    expect(c.gapG).toBe(Math.max(0, c.needG - c.prepG));
  }
  expect(catOf(v, 'main').perOrderG).toBe(190);
  expect(catOf(v, 'main').needG).toBe(51870);
  expect(catOf(v, 'side').needG).toBe(35490);
  // 包装跟着外带走：外带占比与订单流对得上
  const ov = J(g, 'storeOrderView(1)');
  expect(v.takeawayPct).toBe(ov.pickupPct + ov.deliveryPct);
});

test('四类料与业态差异：火锅主料最重、烘焙饮品包装重、饮品主料最轻', () => {
  const g = fresh();
  const yue = J(g, 'orderInvView(1)');
  const huo = J(g, 'orderInvView(4)');
  const hong = J(g, 'orderInvView(5)');
  const yin = J(g, 'orderInvView(6)');
  expect(huo.kindName).toBe('火锅');
  expect(catOf(huo, 'main').perOrderG).toBeGreaterThan(catOf(yue, 'main').perOrderG);
  expect(catOf(huo, 'season').perOrderG).toBeGreaterThan(catOf(yue, 'season').perOrderG);
  expect(catOf(hong, 'pack').perOrderG).toBeGreaterThan(catOf(yue, 'pack').perOrderG);
  expect(catOf(yin, 'pack').perOrderG).toBeGreaterThan(catOf(hong, 'pack').perOrderG);
  expect(catOf(yin, 'main').perOrderG).toBeLessThan(catOf(hong, 'main').perOrderG);
  // 先见底的料随业态不同：粤菜忙店辅料先见底，火锅店主料先见底
  expect(yue.tightCat).toBe('side');
  expect(huo.tightCat).toBe('main');
});

test('充足率/先见底/售罄时段：晚市、午市、夜宵、全天够用都说得清', () => {
  const g = fresh();
  const busy = J(g, 'orderInvView(1)');
  expect(busy.suffPct).toBe(60.9);
  expect(busy.tight).toBe(true);
  expect(busy.selloutPeriod).toBe('晚市');
  expect(busy.gapKg).toBe(13.9);
  expect(busy.gapOrders).toBe(107);
  expect(busy.can).toBe(true);
  const idle = J(g, 'orderInvView(2)');
  expect(idle.tight).toBe(false);
  expect(idle.selloutPeriod).toBe('');
  expect(idle.selloutText).toContain('全天都够用');
  expect(idle.can).toBe(false);
  // 单量再冲高：午市就见底
  ev(g, 'GAME.state.stores.list[0].revenue = 20000;');
  const noon = J(g, 'orderInvView(1)');
  expect(noon.suffPct).toBeLessThan(38);
  expect(noon.selloutPeriod).toBe('午市');
  // 单量只高一点：撑到夜宵才见底
  ev(g, 'GAME.state.stores.list[0].revenue = 6105;');
  const night = J(g, 'orderInvView(1)');
  expect(night.suffPct).toBeGreaterThan(80);
  expect(night.suffPct).toBeLessThan(100);
  expect(night.selloutPeriod).toBe('夜宵');
  // 关店/没这家店明说，不摆假数
  const closed = J(g, 'orderInvView(3)');
  expect(closed.open).toBe(false);
  expect(closed.why).toContain('没在营业');
  expect(closed.cats).toEqual([]);
  expect(J(g, 'orderInvView(99)').why).toContain('没找到');
});

test('加急补货真扣钱管三天：补缺口那类料，明日起增量至多多 0.8 个百分点', () => {
  const g = fresh();
  const v = J(g, 'orderInvView(1)');
  expect(v.cost).toBe(847);
  expect(v.bonus).toBe(0.0069);
  const cash0 = cash(g);
  const r = J(g, 'orderInvRestock(1, {})');
  expect(r.ok).toBe(true);
  expect(cash(g)).toBe(cash0 - 847); // 真扣一次
  expect(r.round.cat).toBe('side');  // 补的正是先见底的辅料
  expect(r.msg).toContain('辅料');
  expect(r.msg).toMatch(/\d{4}年\d{1,2}月\d{1,2}日/);
  expect(ev(g, 'orderInvRestockBonus(1)')).toBe(0); // 明天才起
  expect(ev(g, 'kitchen331TrafficFactor(1)')).toBe(1);
  setDay(g, 215);
  expect(ev(g, 'orderInvRestockBonus(1)')).toBe(0.0069);
  expect(ev(g, 'orderInvRestockBonus(1)')).toBeLessThanOrEqual(0.008);
  // 只经厨房那一处进来：没打包台没帮厨时，厨房返回值就是补货那截
  expect(ev(g, 'kitchen331TrafficFactor(1)')).toBe(1.0069);
  const active = J(g, 'orderInvView(1)');
  expect(active.active).toBe(true);
  expect(active.can).toBe(false);
  expect(catOf(active, 'side').suffPct).toBe(100); // 缺口补齐
  setDay(g, 218); // 管 215–217，到期增量恒 0
  expect(ev(g, 'orderInvRestockBonus(1)')).toBe(0);
  expect(ev(g, 'kitchen331TrafficFactor(1)')).toBe(1);
  expect(J(g, 'orderInvTick()')).toEqual({ ended: 1 });
  expect(J(g, 'orderInvTick()')).toEqual({ ended: 0 }); // 只记一次
});

test('补货拒绝零副作用：不吃紧/关店/重复补/现金不够/假店都不动账不落键', () => {
  const g = fresh();
  const before = snap(g);
  expect(J(g, 'orderInvRestock(2, {})').ok).toBe(false);  // 备料够用
  expect(J(g, 'orderInvRestock(3, {})').ok).toBe(false);  // 关着门
  expect(J(g, 'orderInvRestock(99, {})').ok).toBe(false); // 没这家店
  expect(J(g, "orderInvRestock('__proto__', {})").ok).toBe(false);
  expect(snap(g)).toEqual(before);
  expect(ev(g, 'GAME.state.cross.orderinv334')).toBeUndefined();
  expect(ev(g, '({}).polluted')).toBeUndefined();
  // 重复补拒绝
  expect(J(g, 'orderInvRestock(1, {})').ok).toBe(true);
  const after = snap(g);
  const again = J(g, 'orderInvRestock(1, {})');
  expect(again.ok).toBe(false);
  expect(snap(g)).toEqual(after);
  // 现金不够拒绝且不落键
  const poor = fresh(100);
  const poorBefore = snap(poor);
  const r = J(poor, 'orderInvRestock(1, {})');
  expect(r.ok).toBe(false);
  expect(r.reason).toBe('cash');
  expect(snap(poor)).toEqual(poorBefore);
  expect(ev(poor, 'GAME.state.cross.orderinv334')).toBeUndefined();
});

test('大额核对门：没确认一分不动，确认后才真扣钱', () => {
  const g = fresh();
  put(g, 'governanceMajorExecuteGate', (kind, fee, opts) =>
    (opts && opts.founderConfirmed) ? null
      : { needFounderConfirm: true, reason: '这件大事须你亲手拍板' });
  const before = snap(g);
  const blocked = J(g, 'orderInvRestock(1, {})');
  expect(blocked.ok).toBe(false);
  expect(blocked.reason).toBe('gate');
  expect(blocked.needFounderConfirm).toBe(true);
  expect(snap(g)).toEqual(before);
  const cash0 = cash(g);
  expect(J(g, 'orderInvRestock(1, { founderConfirmed: true })').ok).toBe(true);
  expect(cash(g)).toBeLessThan(cash0);
});

test('合算封顶 2% 不双计：打包台+帮厨+补货三截合起来至多多 2%', () => {
  const g = fresh();
  expect(J(g, 'storeOrderAddPacking(1)').ok).toBe(true);
  expect(J(g, 'kitchen331AddHelper(1, {})').ok).toBe(true);
  expect(J(g, 'orderInvRestock(1, {})').ok).toBe(true);
  setDay(g, 215);
  const packF = ev(g, 'storeOrderTrafficFactor(1)');
  const kitchenF = ev(g, 'kitchen331TrafficFactor(1)');
  expect(packF).toBeGreaterThan(1);
  expect(packF * kitchenF).toBeLessThanOrEqual(1.0201); // 四位小数取整容差
  expect(kitchenF).toBeGreaterThanOrEqual(1);
  // 没打包台时帮厨+补货也守合起来多 2%
  const g2 = fresh();
  expect(J(g2, 'kitchen331AddHelper(4, {})').ok).toBe(true);
  expect(J(g2, 'orderInvRestock(4, {})').ok).toBe(true);
  setDay(g2, 215);
  expect(ev(g2, 'orderInvRestockBonus(4)')).toBe(0.008); // 缺口大，吃满单独上限
  expect(ev(g2, 'kitchen331TrafficFactor(4)')).toBeLessThanOrEqual(1.02);
  expect(ev(g2, 'kitchen331TrafficFactor(4)')).toBeGreaterThan(1.01);
});

test('没补货时厨房返回值逐位不变：补货文件拼入前后同一数字', () => {
  const g = fresh(500000, false); // 还没拼入补货文件
  expect(J(g, 'storeOrderAddPacking(1)').ok).toBe(true);
  expect(J(g, 'kitchen331AddHelper(1, {})').ok).toBe(true);
  setDay(g, 215);
  const packBefore = ev(g, 'storeOrderTrafficFactor(1)');
  const kitchenBefore = ev(g, 'kitchen331TrafficFactor(1)');
  const idleBefore = ev(g, 'kitchen331TrafficFactor(2)');
  load(g, 'order-inv-ops.js'); // 拼入但没补货
  expect(ev(g, 'storeOrderTrafficFactor(1)')).toBe(packBefore);
  expect(ev(g, 'kitchen331TrafficFactor(1)')).toBe(kitchenBefore);
  expect(ev(g, 'kitchen331TrafficFactor(2)')).toBe(idleBefore);
  expect(ev(g, 'GAME.state.cross.orderinv334')).toBeUndefined(); // 看也不落键
  J(g, 'orderInvView(1)');
  ev(g, 'orderInvCardHTML()');
  expect(ev(g, 'kitchen331TrafficFactor(1)')).toBe(kitchenBefore);
});

test('冷却防刷：补完歇四天才能再补，歇着时拒绝零副作用', () => {
  const g = fresh();
  expect(J(g, 'orderInvRestock(1, {})').ok).toBe(true); // 管 215–217，歇到 222
  setDay(g, 218);
  const resting = J(g, 'orderInvView(1)');
  expect(resting.can).toBe(false);
  expect(resting.why).toContain('歇');
  const before = snap(g);
  expect(J(g, 'orderInvRestock(1, {})').ok).toBe(false);
  expect(snap(g)).toEqual(before);
  setDay(g, 222);
  expect(J(g, 'orderInvView(1)').can).toBe(true); // 歇够了、还吃紧，可再补
});

test('坏档清洗与旧档兼容：原型键/天文数/过期轮次/假料类都收回界内', () => {
  const g = fresh();
  ev(g, `orderInvRestore(JSON.parse('{"v":9,"seq":1e9,"__proto__":{"polluted":1},"evil":1,' +
    '"rounds":[' +
    '{"id":"oi334-1","storeId":1,"startDay":215,"cost":1e9,"bonus":0.5,"cat":"gold","gapG":1e12,"suffPct":1e6},' +
    '{"id":"oi334-2","storeId":1,"startDay":216,"cost":100,"bonus":0.005,"cat":"main","gapG":1000},' +
    '{"id":"oi334-3","storeId":2,"startDay":100,"cost":100,"bonus":0.005,"cat":"main","gapG":1000},' +
    '{"id":"__proto__","storeId":4,"startDay":215,"cost":100,"bonus":0.005,"cat":"main","gapG":1000}],' +
    '"cooldowns":{"__proto__":99999,"1":99999},"stats":{"restocked":1e9,"spent":1e12},"log":"坏"}'));`);
  const st = J(g, 'GAME.state.cross.orderinv334');
  expect(st.evil).toBeUndefined();
  expect(st.rounds.length).toBe(1); // 重叠轮次、过期轮次、原型键轮次都清掉
  expect(st.rounds[0].bonus).toBe(0.008); // 好处钳回单独上限
  expect(st.rounds[0].cat).toBe('main');  // 假料类收回主料
  expect(st.rounds[0].cost).toBe(20000);
  expect(st.rounds[0].endDay).toBe(218); // 管三天写死，不随坏档拉长
  expect(ev(g, '({}).polluted')).toBeUndefined();
  setDay(g, 215);
  expect(ev(g, 'orderInvRestockBonus(1)')).toBeLessThanOrEqual(0.008);
  expect(ev(g, 'kitchen331TrafficFactor(1)')).toBeLessThanOrEqual(1.008);
  ev(g, 'orderInvRestore(undefined)'); // 旧档没有这一格
  expect(ev(g, 'GAME.state.cross.orderinv334')).toBeUndefined();
  expect(ev(g, 'orderInvCardHTML()')).toContain('备料');
});

test('总部总览卡文案：各店充足率条、最吃紧店四类料、按钮够大、日期年月日', () => {
  const g = fresh();
  const html = ev(g, 'orderInvCardHTML()');
  for (const bad of ['引擎', '模型', '状态机', 'LLM', '中台', '工作台皮肤', '模型口径', '系数', '封顶', '出口', 'AI']) {
    expect(html).not.toContain(bad);
  }
  expect(html).not.toMatch(/第\d+天/);
  for (const word of ['主料', '辅料', '调料', '包装', '充足率', '先见底', '售罄', '加急补', '逐单扣']) {
    expect(html).toContain(word);
  }
  expect(html).toContain('min-height:44px');
  expect(html).toMatch(/\d{4}年\d{1,2}月\d{1,2}日/);
  expect(html).toContain('行无疆·广州1店');
  expect(html).toContain('行无疆·客村店');
  // 没有营业店时明说
  ev(g, 'GAME.state.stores.list.forEach(s => { s.status = "停业"; });');
  expect(ev(g, 'orderInvCardHTML()')).toContain('没有营业中的门店');
});
