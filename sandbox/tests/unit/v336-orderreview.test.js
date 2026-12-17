/* twin v3.36 C组 · 门店逐单评价（order-review-ops.js）：每店
 * 按订单流/厨房等待/备料充足派生好评/中评/差评占比与条数、
 * 评分、差评主因（等太久/售罄扑空/口味不合），确定性演算
 * 同日同数，只读现账不另造营收；老板亲手回访差评客人真扣
 * 钱管四天、冷却、闲店/无差评拒绝零副作用；后果只经
 * orderReview336TrafficFactor 一处差额合并，与打包台/帮厨/
 * 补货合算守总上限多 2%、与宏观合算至多多一成，没办恒零
 * 开局零变化；坏档清洗、文案只写游戏世界的事。 */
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
function fresh(cashAmt = 500000, withReview = true) {
  const g = createGame();
  load(g, 'store-order-ops.js');   // 订单流现账
  load(g, 'kitchen-queue-ops.js'); // 厨房等待与帮厨出口
  load(g, 'order-inv-ops.js');     // 逐单备料充足率
  if (withReview) load(g, 'order-review-ops.js');
  /* 第 214 天：广州1店忙、备料晚市售罄，差评够多可回访；
   * 客村店偏闲无差评；深圳店关着门；火锅店备料更紧；
   * 慢店等太久是差评主因。 */
  ev(g, `GAME.state.stores.list = [
    { id: 1, name: '行无疆·广州1店', city: '广州', kind: '粤菜', status: '营业中', seats: 60, staff: 14, revenue: 9000, health: 80 },
    { id: 2, name: '行无疆·客村店', city: '广州', kind: '粤菜', status: '营业中', seats: 60, staff: 12, revenue: 2400, health: 80 },
    { id: 3, name: '行无疆·深圳1店', city: '深圳', kind: '粤菜', status: '停业', seats: 60, staff: 12, revenue: 0 },
    { id: 4, name: '行无疆·火锅店', city: '成都', kind: '火锅', status: '营业中', seats: 80, staff: 18, revenue: 12000, health: 72 },
    { id: 5, name: '行无疆·慢店', city: '广州', kind: '粤菜', status: '营业中', seats: 40, staff: 6, revenue: 15000, health: 60 }
  ];
  GAME.state.money.cash = ${cashAmt};
  GAME.state.storeops = { roster: { byStore: {} } };
  GAME.state.customers = { journey: { stores: {
    1: { peakQueue: 36, peakDay: 214 }, 5: { peakQueue: 30, peakDay: 214 } } } };
  GAME.state.sim2 = { cust: { dayStats: {} } };`);
  put(g, 'confirm', () => true);
  return g;
}
function setDay(g, day) { ev(g, `GAME.state.time.day = ${day}; gDay = ${day};`); }
const snap = g => J(g, `({ cash: GAME.state.money.cash,
  orderreview336: (GAME.state.cross && GAME.state.cross.orderreview336) || null,
  orderinv334: (GAME.state.cross && GAME.state.cross.orderinv334) || null,
  kitchen331: (GAME.state.cross && GAME.state.cross.kitchen331) || null,
  storeorder328: (GAME.state.cross && GAME.state.cross.storeorder328) || null })`);
const causeOf = (v, key) => v.causes.find(c => c.key === key);

test('开局零变化：只看逐单评价不落键不动账，回访增量恒 0、来客恒 1', () => {
  const g = fresh();
  const before = snap(g);
  const v = J(g, 'orderReview336View(1)');
  expect(v.orders).toBe(273);
  const html = ev(g, 'orderReview336CardHTML()');
  expect(html).toContain('逐单评价'.slice(0, 2));
  expect(J(g, 'orderReview336Tick()')).toEqual({ ended: 0 });
  expect(ev(g, 'orderReview336Bonus(1)')).toBe(0);
  expect(ev(g, 'orderReview336TrafficFactor(1)')).toBe(1);
  expect(ev(g, 'storeOrderTrafficFactor(1)')).toBe(1);
  expect(ev(g, 'kitchen331TrafficFactor(1)')).toBe(1);
  expect(snap(g)).toEqual(before);
  expect(ev(g, 'GAME.state.cross.orderreview336')).toBeUndefined();
});

test('评价分布确定性：同日同数，占比条数对得上，单量等待备料读现账', () => {
  const g = fresh();
  const v = J(g, 'orderReview336View(1)');
  expect(J(g, 'orderReview336View(1)')).toEqual(v); // 同一天同一家店读数每次一样
  expect(v.orders).toBe(J(g, 'storeOrderView(1)').orders); // 与订单流同一本账
  expect(v.waitMin).toBe(J(g, 'kitchen331View(1)').waitMin); // 等待读厨房现账
  expect(v.suffPct).toBe(J(g, 'orderInvView(1)').suffPct); // 备料读逐单备料账
  expect(v.goodPct).toBe(78.9);
  expect(v.midPct).toBe(12.9);
  expect(v.badPct).toBe(8.2);
  expect(Math.round((v.goodPct + v.midPct + v.badPct) * 10) / 10).toBe(100);
  expect(v.reviews).toBe(87); // 约三成二的单子留评价
  expect(v.goodCount + v.midCount + v.badCount).toBe(v.reviews);
  expect(v.badCount).toBe(7);
  expect(v.score).toBe(4.41);
  expect(v.scoreFixEst).toBe(4.55); // 回访后评分约修回多少先摆清
  expect(v.can).toBe(true);
});

test('差评主因三股分清：售罄扑空、等太久、口味不合各有来历', () => {
  const g = fresh();
  const busy = J(g, 'orderReview336View(1)'); // 备料晚市售罄，扑空最气人
  expect(busy.mainCause).toBe('sellout');
  expect(busy.mainCauseName).toBe('售罄扑空');
  expect(busy.causes.map(c => c.name)).toEqual(['等太久', '售罄扑空', '口味不合']);
  expect(busy.causes.reduce((n, c) => n + c.count, 0)).toBe(busy.badCount);
  expect(causeOf(busy, 'sellout').pct).toBeGreaterThan(causeOf(busy, 'taste').pct);
  const slow = J(g, 'orderReview336View(5)'); // 出餐等半小时，等太久是主因
  expect(slow.waitMin).toBeGreaterThanOrEqual(25);
  expect(slow.mainCause).toBe('wait');
  expect(causeOf(slow, 'wait').count).toBeGreaterThan(causeOf(slow, 'sellout').count);
  expect(slow.badPct).toBeGreaterThan(busy.badPct);
  expect(slow.score).toBeLessThan(busy.score);
  // 店面状态差、人手紧，嫌口味的那股涨
  ev(g, 'GAME.state.stores.list[1].health = 40; GAME.state.stores.list[1].staff = 4;');
  const taste = J(g, 'orderReview336View(2)');
  expect(causeOf(taste, 'taste').pct).toBeGreaterThan(50);
  // 关店/没这家店明说，不摆假数
  const closed = J(g, 'orderReview336View(3)');
  expect(closed.open).toBe(false);
  expect(closed.why).toContain('没在营业');
  expect(closed.causes).toEqual([]);
  expect(J(g, 'orderReview336View(99)').why).toContain('没找到');
});

test('闲店无差评：分布摆得清，回访拒绝且零副作用', () => {
  const g = fresh();
  const idle = J(g, 'orderReview336View(2)');
  expect(idle.badCount).toBe(0);
  expect(idle.mainCause).toBe('');
  expect(idle.score).toBeGreaterThan(4.6);
  expect(idle.can).toBe(false);
  expect(idle.why).toContain('没有差评');
  const before = snap(g);
  const r = J(g, 'orderReview336FollowUp(2, {})');
  expect(r.ok).toBe(false);
  expect(snap(g)).toEqual(before);
  expect(ev(g, 'GAME.state.cross.orderreview336')).toBeUndefined();
});

test('亲手回访真扣钱管四天：明日起口碑回暖，评分修回、增量至多多 0.6 个百分点', () => {
  const g = fresh();
  const v = J(g, 'orderReview336View(1)');
  expect(v.cost).toBe(570); // 底子 150 + 回访 7 位 × 60
  expect(v.visited).toBe(7);
  expect(v.bonus).toBe(0.0053);
  const cash0 = cash(g);
  const r = J(g, 'orderReview336FollowUp(1, {})');
  expect(r.ok).toBe(true);
  expect(cash(g)).toBe(cash0 - 570); // 真扣一次
  expect(r.round.mainCause).toBe('sellout');
  expect(r.msg).toContain('售罄扑空');
  expect(r.msg).toMatch(/\d{4}年\d{1,2}月\d{1,2}日/);
  expect(ev(g, 'orderReview336Bonus(1)')).toBe(0); // 明天才起
  expect(ev(g, 'orderReview336TrafficFactor(1)')).toBe(1);
  setDay(g, 215);
  expect(ev(g, 'orderReview336Bonus(1)')).toBe(0.0053);
  expect(ev(g, 'orderReview336Bonus(1)')).toBeLessThanOrEqual(0.006);
  expect(ev(g, 'orderReview336TrafficFactor(1)')).toBe(1.0053); // 没别截时就是回访那截
  const active = J(g, 'orderReview336View(1)');
  expect(active.active).toBe(true);
  expect(active.can).toBe(false);
  expect(active.badPct).toBeLessThan(v.badPct); // 差评约只剩六成
  expect(active.score).toBe(v.scoreFixEst);     // 评分修回预估那个数
  setDay(g, 219); // 管 215–218，到期增量恒 0
  expect(ev(g, 'orderReview336Bonus(1)')).toBe(0);
  expect(ev(g, 'orderReview336TrafficFactor(1)')).toBe(1);
  expect(J(g, 'orderReview336Tick()')).toEqual({ ended: 1 });
  expect(J(g, 'orderReview336Tick()')).toEqual({ ended: 0 }); // 只记一次
});

test('回访拒绝零副作用：关店/重复回访/现金不够/假店都不动账不落键', () => {
  const g = fresh();
  const before = snap(g);
  expect(J(g, 'orderReview336FollowUp(3, {})').ok).toBe(false);  // 关着门
  expect(J(g, 'orderReview336FollowUp(99, {})').ok).toBe(false); // 没这家店
  expect(J(g, "orderReview336FollowUp('__proto__', {})").ok).toBe(false);
  expect(snap(g)).toEqual(before);
  expect(ev(g, 'GAME.state.cross.orderreview336')).toBeUndefined();
  expect(ev(g, '({}).polluted')).toBeUndefined();
  // 重复回访拒绝（已安排/正回访着都拒）
  expect(J(g, 'orderReview336FollowUp(1, {})').ok).toBe(true);
  const after = snap(g);
  expect(J(g, 'orderReview336FollowUp(1, {})').ok).toBe(false);
  setDay(g, 215);
  expect(J(g, 'orderReview336FollowUp(1, {})').ok).toBe(false);
  expect(snap(g).cash).toBe(after.cash);
  expect(snap(g).orderreview336.rounds.length).toBe(1);
  // 现金不够拒绝且不落键
  const poor = fresh(100);
  const poorBefore = snap(poor);
  const r = J(poor, 'orderReview336FollowUp(1, {})');
  expect(r.ok).toBe(false);
  expect(r.reason).toBe('cash');
  expect(snap(poor)).toEqual(poorBefore);
  expect(ev(poor, 'GAME.state.cross.orderreview336')).toBeUndefined();
});

test('大额核对门：没确认一分不动，确认后才真扣钱', () => {
  const g = fresh();
  put(g, 'governanceMajorExecuteGate', (kind, fee, opts) =>
    (opts && opts.founderConfirmed) ? null
      : { needFounderConfirm: true, reason: '这件大事须你亲手拍板' });
  const before = snap(g);
  const blocked = J(g, 'orderReview336FollowUp(1, {})');
  expect(blocked.ok).toBe(false);
  expect(blocked.reason).toBe('gate');
  expect(blocked.needFounderConfirm).toBe(true);
  expect(snap(g)).toEqual(before);
  const cash0 = cash(g);
  expect(J(g, 'orderReview336FollowUp(1, { founderConfirmed: true })').ok).toBe(true);
  expect(cash(g)).toBeLessThan(cash0);
});

test('合算封顶 2% 不双计：打包台+帮厨+补货+回访四截合起来至多多 2%', () => {
  const g = fresh();
  expect(J(g, 'storeOrderAddPacking(4)').ok).toBe(true);
  expect(J(g, 'kitchen331AddHelper(4, {})').ok).toBe(true);
  expect(J(g, 'orderInvRestock(4, {})').ok).toBe(true);
  expect(J(g, 'orderReview336FollowUp(4, {})').ok).toBe(true);
  setDay(g, 215);
  const packF = ev(g, 'storeOrderTrafficFactor(4)');
  const kitchenF = ev(g, 'kitchen331TrafficFactor(4)'); // 帮厨+补货已含在内
  const reviewF = ev(g, 'orderReview336TrafficFactor(4)');
  expect(packF).toBeGreaterThan(1);
  expect(kitchenF).toBeGreaterThan(1);
  expect(reviewF).toBeGreaterThanOrEqual(1);
  expect(packF * kitchenF * reviewF).toBeLessThanOrEqual(1.0201);
  // 宏观形势拉满时四截加形势合起来至多多一成（既有出口在形势
  // 下自己也会让一截，须在形势下重读，不能拿形势前的数字乘）
  put(g, 'macroDemandFactor', () => 1.08);
  const packMacro = ev(g, 'storeOrderTrafficFactor(4)');
  const kitchenMacro = ev(g, 'kitchen331TrafficFactor(4)');
  const reviewMacro = ev(g, 'orderReview336TrafficFactor(4)');
  expect(1.08 * packMacro * kitchenMacro * reviewMacro).toBeLessThanOrEqual(1.1001);
});

test('差额合并只补一截：只有帮厨时回访补到合起来多 2% 为止', () => {
  const g = fresh();
  expect(J(g, 'kitchen331AddHelper(5, {})').ok).toBe(true);
  expect(J(g, 'orderReview336FollowUp(5, {})').ok).toBe(true);
  setDay(g, 215);
  const packF = ev(g, 'kitchen331TrafficFactor(5)');
  const reviewF = ev(g, 'orderReview336TrafficFactor(5)');
  expect(ev(g, 'orderReview336Bonus(5)')).toBe(0.006); // 单独吃满上限
  expect(reviewF).toBeGreaterThan(1);                  // 还补得进一截
  expect(reviewF).toBeLessThan(1.006);                 // 但补不满整截
  expect(packF * reviewF).toBeLessThanOrEqual(1.0201);
});

test('没回访时既有出口逐位不变：评价文件拼入前后同一数字', () => {
  const g = fresh(500000, false); // 还没拼入评价文件
  expect(J(g, 'storeOrderAddPacking(1)').ok).toBe(true);
  expect(J(g, 'kitchen331AddHelper(1, {})').ok).toBe(true);
  expect(J(g, 'orderInvRestock(1, {})').ok).toBe(true);
  setDay(g, 215);
  const packBefore = ev(g, 'storeOrderTrafficFactor(1)');
  const kitchenBefore = ev(g, 'kitchen331TrafficFactor(1)');
  load(g, 'order-review-ops.js'); // 拼入但没回访
  expect(ev(g, 'orderReview336TrafficFactor(1)')).toBe(1);
  expect(ev(g, 'storeOrderTrafficFactor(1)')).toBe(packBefore);
  expect(ev(g, 'kitchen331TrafficFactor(1)')).toBe(kitchenBefore);
  expect(ev(g, 'GAME.state.cross.orderreview336')).toBeUndefined(); // 看也不落键
  J(g, 'orderReview336View(1)');
  ev(g, 'orderReview336CardHTML()');
  expect(ev(g, 'orderReview336TrafficFactor(1)')).toBe(1);
  expect(ev(g, 'kitchen331TrafficFactor(1)')).toBe(kitchenBefore);
});

test('冷却防刷：回访完歇六天才能再回访，歇着时拒绝零副作用', () => {
  const g = fresh();
  expect(J(g, 'orderReview336FollowUp(1, {})').ok).toBe(true); // 管 215–218，歇到 225
  setDay(g, 219);
  const resting = J(g, 'orderReview336View(1)');
  expect(resting.can).toBe(false);
  expect(resting.why).toContain('缓一缓');
  const before = snap(g);
  expect(J(g, 'orderReview336FollowUp(1, {})').ok).toBe(false);
  expect(snap(g)).toEqual(before);
  setDay(g, 225);
  expect(J(g, 'orderReview336View(1)').can).toBe(true); // 歇够了、差评还多，可再回访
});

test('坏档清洗与旧档兼容：原型键/天文数/过期轮次/假主因都收回界内', () => {
  const g = fresh();
  ev(g, `orderReview336Restore(JSON.parse('{"v":9,"seq":1e9,"__proto__":{"polluted":1},"evil":1,' +
    '"rounds":[' +
    '{"id":"or336-1","storeId":1,"startDay":215,"cost":1e9,"bonus":0.5,"badCount":1e9,"badPct":999,"visited":999,"mainCause":"gold"},' +
    '{"id":"or336-2","storeId":1,"startDay":216,"cost":100,"bonus":0.005,"mainCause":"wait"},' +
    '{"id":"or336-3","storeId":2,"startDay":100,"cost":100,"bonus":0.005,"mainCause":"wait"},' +
    '{"id":"__proto__","storeId":4,"startDay":215,"cost":100,"bonus":0.005,"mainCause":"wait"}],' +
    '"cooldowns":{"__proto__":99999,"1":99999},"stats":{"followUps":1e9,"spent":1e12},"log":"坏"}'));`);
  const st = J(g, 'GAME.state.cross.orderreview336');
  expect(st.evil).toBeUndefined();
  expect(st.rounds.length).toBe(1); // 重叠轮次、过期轮次、原型键轮次都清掉
  expect(st.rounds[0].bonus).toBe(0.006); // 好处钳回单独上限
  expect(st.rounds[0].mainCause).toBe('wait'); // 假主因收回等太久
  expect(st.rounds[0].cost).toBe(3000);
  expect(st.rounds[0].visited).toBe(24);
  expect(st.rounds[0].endDay).toBe(219); // 管四天写死，不随坏档拉长
  expect(ev(g, '({}).polluted')).toBeUndefined();
  setDay(g, 215);
  expect(ev(g, 'orderReview336Bonus(1)')).toBeLessThanOrEqual(0.006);
  expect(ev(g, 'orderReview336TrafficFactor(1)')).toBeLessThanOrEqual(1.006);
  ev(g, 'orderReview336Restore(undefined)'); // 旧档没有这一格
  expect(ev(g, 'GAME.state.cross.orderreview336')).toBeUndefined();
  expect(ev(g, 'orderReview336CardHTML()')).toContain('评价');
});

test('总部总览卡文案：各店好中差三段、差评最多店细账、按钮够大、日期年月日', () => {
  const g = fresh();
  const html = ev(g, 'orderReview336CardHTML()');
  for (const bad of ['引擎', '模型', '状态机', 'LLM', '中台', '工作台皮肤', '模型口径', '系数', '封顶', '出口', 'AI']) {
    expect(html).not.toContain(bad);
  }
  expect(html).not.toMatch(/第\d+天/);
  for (const word of ['好评', '中评', '差评', '等太久', '售罄扑空', '口味不合', '亲手回访', '评分']) {
    expect(html).toContain(word);
  }
  expect(html).toContain('min-height:44px');
  expect(html).toMatch(/\d{4}年\d{1,2}月\d{1,2}日/);
  expect(html).toContain('行无疆·广州1店');
  expect(html).toContain('行无疆·客村店');
  expect(html).toContain('差评最多的是行无疆·慢店');
  // 没有营业店时明说
  ev(g, 'GAME.state.stores.list.forEach(s => { s.status = "停业"; });');
  expect(ev(g, 'orderReview336CardHTML()')).toContain('没有营业中的门店');
});
