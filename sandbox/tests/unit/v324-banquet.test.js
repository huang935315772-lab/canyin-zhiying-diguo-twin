/* twin v3.24 · 宴会团餐预订（banquet-ops.js）：询单按营业门店
 * 座位/面积/评分/营收确定性派生，老板亲手接单收定金、婉拒，
 * 举办日尾款真入、食材人工真扣只进现金一处，占座只经一处
 * 系数封顶下调，取消按提前天数退定金、毁约赔付伤印象封顶；
 * 开局零变化、叠单/超座拒绝零副作用、坏档清洗、旧档兼容。 */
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
  load(g, 'banquet-ops.js');
  /* 开局当天：广州1店 120 座 180 平米评分 4.6 生意旺，
   * 客村店 60 座，深圳店 80 座，小店只有 30 座摆不开大宴。 */
  ev(g, `GAME.state.stores.list = [
    { id: 1, name: '行无疆·广州1店', city: '广州', health: 88, rating: 4.6, status: '营业中', seats: 120, area: 180, staff: 18, revenue: 15000 },
    { id: 2, name: '行无疆·客村店', city: '广州', health: 90, rating: 4.4, status: '营业中', seats: 60, area: 90, staff: 12, revenue: 4200 },
    { id: 3, name: '行无疆·深圳1店', city: '深圳', health: 90, rating: 4.5, status: '营业中', seats: 80, area: 110, staff: 14, revenue: 8000 },
    { id: 4, name: '行无疆·小店', city: '广州', health: 85, rating: 4.1, status: '营业中', seats: 30, area: 40, staff: 8, revenue: 1800 }
  ];
  GAME.state.money.cash = ${cashAmt};`);
  return g;
}
function adv(g, n) { ev(g, `gDay += ${n};`); }
function snap(g) {
  return J(g, `({ cash: GAME.state.money.cash,
    banquetops: (GAME.state.cross && GAME.state.cross.banquetops) || null })`);
}
const firstInquiry = g => J(g, 'banquetOpsView()').inquiries[0];

test('开局零变化：看询单不落键不动账，来客恒 1，询单确定性派生', () => {
  const g = fresh();
  const before = snap(g);
  const v = J(g, 'banquetOpsView()');
  expect(v.engaged).toBe(false);
  expect(v.inquiries.length).toBeGreaterThan(0);
  expect(v.inquiries.length).toBeLessThanOrEqual(8);
  for (const q of v.inquiries) {
    expect(['婚宴', '公司团餐', '生日宴']).toContain(q.kindName);
    expect(q.guests).toBe(q.tables * 10);
    expect(q.total).toBe(q.guests * q.perGuest);
    expect(q.deposit).toBe(Math.round(q.total * q.depositRate));
    expect(q.balance).toBe(q.total - q.deposit);
    expect(q.eventDay).toBeGreaterThan(v.today);
    expect(q.eventTxt).toMatch(/\d{4}年\d{1,2}月\d{1,2}日/);
    expect(q.cancelTerms).toContain('提前 7 天以上取消定金全退');
  }
  // 同一家店同一天问的总是同一单：再看一遍逐位相同
  expect(J(g, 'banquetOpsView()').inquiries).toEqual(v.inquiries);
  const q = firstInquiry(g);
  expect(J(g, `banquetOpsQuote(${JSON.stringify(q.id)})`).total).toBe(q.total);
  const html = ev(g, 'banquetOpsHTML()');
  expect(html).toContain('宴会团餐预订');
  expect(html).toContain('data-bqo-accept=');
  expect(J(g, 'banquetOpsTick()')).toEqual({ settled: 0, pending: 0 });
  expect(J(g, 'banquetOpsEffect()').engaged).toBe(false);
  expect(ev(g, 'banquetOpsTrafficFactor(1)')).toBe(1);
  expect(ev(g, 'banquetOpsTrafficFactor(1, 220)')).toBe(1);
  expect(snap(g)).toEqual(before);
  expect(ev(g, 'GAME.state.cross.banquetops')).toBeUndefined();
  expect(J(g, 'banquetOpsKpis()')[1]).toEqual(['已订未办', '暂无']);
});

test('接单收定金真入现金：只入定金一处，台账与占座预告明说', () => {
  const g = fresh();
  const q = firstInquiry(g);
  expect(q.canAccept).toBe(true);
  const r = J(g, `banquetOpsAccept(${JSON.stringify(q.id)}, {})`);
  expect(r.ok).toBe(true);
  expect(r.deposit).toBe(q.deposit);
  expect(cash(g)).toBe(500000 + q.deposit); // 只入定金，尾款还没到
  expect(r.msg).toContain('定金');
  expect(r.msg).toContain('取消规矩');
  expect(r.msg).toContain('散客来客约少百分之');
  const v = J(g, 'banquetOpsView()');
  expect(v.upcoming.length).toBe(1);
  expect(v.upcoming[0]).toMatchObject({
    id: r.id, storeId: q.storeId, tables: q.tables, total: q.total,
    deposit: q.deposit, balance: q.balance, eventDay: q.eventDay,
  });
  expect(v.stats).toMatchObject({ accepted: 1, depositIn: q.deposit, balanceIn: 0 });
  expect(v.netCash).toBe(q.deposit);
  // 这张询单不再摆出来，重复接单拒绝且零副作用
  expect(v.inquiries.some(x => x.id === q.id)).toBe(false);
  const before = snap(g);
  const again = J(g, `banquetOpsAccept(${JSON.stringify(q.id)}, {})`);
  expect(again.ok).toBe(false);
  expect(again.msg).toContain('已经接下了');
  expect(snap(g)).toEqual(before);
});

test('举办日结算只一次：尾款真入、食材人工真扣，跳天补结不重复', () => {
  const g = fresh();
  const q = firstInquiry(g);
  const r = J(g, `banquetOpsAccept(${JSON.stringify(q.id)}, {})`);
  // 举办日前不结算
  expect(J(g, 'banquetOpsTick()').settled).toBe(0);
  adv(g, q.eventDay - J(g, 'banquetOpsView()').today + 9); // 一次跳过举办日 9 天，补结
  const tick = J(g, 'banquetOpsTick()');
  expect(tick.settled).toBe(1);
  const expectCash = 500000 + q.deposit + q.balance - q.foodCost - q.laborCost;
  expect(cash(g)).toBe(expectCash);
  expect(J(g, 'banquetOpsTick()')).toEqual({ settled: 0, pending: 0 }); // 不重复结
  expect(cash(g)).toBe(expectCash);
  const v = J(g, 'banquetOpsView()');
  expect(v.upcoming).toEqual([]);
  expect(v.bookings[0].status).toBe('done');
  expect(v.stats).toMatchObject({
    done: 1, depositIn: q.deposit, balanceIn: q.balance,
    foodCost: q.foodCost, laborCost: q.laborCost,
  });
  expect(v.netCash).toBe(q.total - q.foodCost - q.laborCost);
  expect(v.log[0].text).toContain('办完了');
  expect(r.id).toBe(v.bookings[0].id);
});

test('占座系数封顶：举办日按占座下调不低于0.85，其它日子恒1', () => {
  const g = fresh();
  const q = firstInquiry(g);
  J(g, `banquetOpsAccept(${JSON.stringify(q.id)}, {})`);
  const f = ev(g, `banquetOpsTrafficFactor(${q.storeId}, ${q.eventDay})`);
  expect(f).toBe(q.trafficFactor);
  expect(f).toBeLessThan(1);
  expect(f).toBeGreaterThanOrEqual(0.85);
  expect(ev(g, `banquetOpsTrafficFactor(${q.storeId}, ${q.eventDay + 1})`)).toBe(1);
  expect(ev(g, `banquetOpsTrafficFactor(${q.storeId})`)).toBe(1); // 今天没宴会
  // 整店坐满也只压到八成半：把桌数谈到坐满大厅
  const g2 = fresh();
  const q2 = J(g2, 'banquetOpsView()').inquiries.find(x => x.storeId === 2);
  const fullTables = Math.floor(q2.capacity / 10);
  const r2 = J(g2, `banquetOpsAccept(${JSON.stringify(q2.id)}, { tables: ${fullTables} })`);
  expect(r2.ok).toBe(true);
  const f2 = ev(g2, `banquetOpsTrafficFactor(2, ${q2.eventDay})`);
  expect(f2).toBeGreaterThanOrEqual(0.85);
  expect(f2).toBeLessThanOrEqual(0.86);
});

test('叠单与超座拒绝零副作用：同店同日两场、桌数超座位都不接', () => {
  const g = fresh();
  const q = firstInquiry(g);
  J(g, `banquetOpsAccept(${JSON.stringify(q.id)}, {})`);
  adv(g, 1); // 明天的新询单，把日子谈到同一天同一家店
  const next = J(g, 'banquetOpsView()').inquiries.find(x => x.storeId === q.storeId);
  expect(next).toBeTruthy();
  const before = snap(g);
  const clash = J(g, `banquetOpsAccept(${JSON.stringify(next.id)}, { eventDay: ${q.eventDay} })`);
  expect(clash.ok).toBe(false);
  expect(clash.msg).toContain('摆不了两场');
  expect(snap(g)).toEqual(before);
  // 旧团餐包场占了那天也叠不了
  const other = J(g, 'banquetOpsView()').inquiries.find(x => x.storeId !== q.storeId);
  ev(g, `GAME.state.storeops = { banquet: { active: {
    ${other.storeId}: { storeId: ${other.storeId}, tier: 'full', bookDay: 213, eventDay: ${other.eventDay} }
  } } };`);
  const legacy = J(g, `banquetOpsAccept(${JSON.stringify(other.id)}, {})`);
  expect(legacy.ok).toBe(false);
  expect(legacy.msg).toContain('团餐包场');
  expect(snap(g)).toEqual(before);
  // 桌数超座位：客人想加桌加到坐不下
  const g2 = fresh();
  const small = J(g2, 'banquetOpsView()').inquiries[0];
  const before2 = snap(g2);
  const over = J(g2, `banquetOpsAccept(${JSON.stringify(small.id)}, { tables: 60 })`);
  expect(over.ok).toBe(false);
  expect(over.msg).toContain('坐不下');
  expect(snap(g2)).toEqual(before2);
  expect(ev(g2, 'GAME.state.cross.banquetops')).toBeUndefined();
});

test('婉拒不收钱：询单消失、现金不动、重复婉拒拒绝', () => {
  const g = fresh();
  const q = firstInquiry(g);
  const r = J(g, `banquetOpsDecline(${JSON.stringify(q.id)})`);
  expect(r.ok).toBe(true);
  expect(cash(g)).toBe(500000);
  expect(J(g, 'banquetOpsView()').inquiries.some(x => x.id === q.id)).toBe(false);
  expect(J(g, 'banquetOpsView()').stats.declined).toBe(1);
  const before = snap(g);
  expect(J(g, `banquetOpsDecline(${JSON.stringify(q.id)})`).ok).toBe(false);
  expect(J(g, `banquetOpsAccept(${JSON.stringify(q.id)}, {})`).ok).toBe(false);
  expect(snap(g)).toEqual(before);
});

test('客人取消退定金按提前天数：7天全退、3到6天退一半、不到3天不退', () => {
  // 提前足够久：把举办日谈到 20 天后，马上取消全退
  const g = fresh();
  const q = firstInquiry(g);
  const evDay = J(g, 'banquetOpsView()').today + 20;
  const r = J(g, `banquetOpsAccept(${JSON.stringify(q.id)}, { eventDay: ${evDay} })`);
  expect(r.ok).toBe(true);
  const prev = J(g, `banquetOpsCancelPreview(${JSON.stringify(r.id)}, 'customer')`);
  expect(prev.refund).toBe(q.deposit);
  expect(prev.msg).toContain('全退');
  const c = J(g, `banquetOpsCancel(${JSON.stringify(r.id)}, { by: 'customer' })`);
  expect(c.ok).toBe(true);
  expect(c.refund).toBe(q.deposit);
  expect(cash(g)).toBe(500000); // 定金进来又全退回去
  expect(ev(g, `banquetOpsTrafficFactor(${q.storeId}, ${evDay})`)).toBe(1); // 不占座了
  expect(J(g, 'banquetOpsView()').stats).toMatchObject({ cancelled: 1, refundOut: q.deposit });

  // 提前 5 天取消退一半
  const g2 = fresh();
  const q2 = firstInquiry(g2);
  const r2 = J(g2, `banquetOpsAccept(${JSON.stringify(q2.id)}, { eventDay: ${J(g2, 'banquetOpsView()').today + 5} })`);
  const c2 = J(g2, `banquetOpsCancel(${JSON.stringify(r2.id)}, { by: 'customer' })`);
  expect(c2.ok).toBe(true);
  expect(c2.refund).toBe(Math.round(q2.deposit / 2));
  expect(cash(g2)).toBe(500000 + q2.deposit - Math.round(q2.deposit / 2));
  expect(c2.msg).toContain('退一半');

  // 提前 2 天取消定金不退
  const g3 = fresh();
  const q3 = firstInquiry(g3);
  const r3 = J(g3, `banquetOpsAccept(${JSON.stringify(q3.id)}, { eventDay: ${J(g3, 'banquetOpsView()').today + 2} })`);
  const c3 = J(g3, `banquetOpsCancel(${JSON.stringify(r3.id)}, { by: 'customer' })`);
  expect(c3.ok).toBe(true);
  expect(c3.refund).toBe(0);
  expect(cash(g3)).toBe(500000 + q3.deposit);
  expect(c3.msg).toContain('不退');
});

test('老板毁约赔付真扣伤印象封顶：全退加赔两成，印象只经一处', () => {
  const g = fresh();
  ev(g, `GAME.mut.customers = { addImpulse: function (storeId, seg, delta, lag, kind) {
    (globalThis.__imp = globalThis.__imp || []).push([storeId, seg, delta, kind]);
    return 4;
  } };`);
  const q = firstInquiry(g);
  const r = J(g, `banquetOpsAccept(${JSON.stringify(q.id)}, {})`);
  const penalty = Math.round(q.total * 0.2);
  const c = J(g, `banquetOpsCancel(${JSON.stringify(r.id)}, { by: 'boss' })`);
  expect(c.ok).toBe(true);
  expect(c.refund).toBe(q.deposit);
  expect(c.penalty).toBe(penalty);
  expect(cash(g)).toBe(500000 - penalty);
  expect(c.msg).toContain('毁约');
  expect(c.msg).toContain('印象伤了一截');
  const imp = J(g, 'globalThis.__imp');
  expect(imp.length).toBe(1); // 只经既有印象一处
  expect(imp[0][0]).toBe(q.storeId);
  expect(imp[0][2]).toBe(-2); // 封顶降 2 分
  expect(J(g, 'banquetOpsView()').stats).toMatchObject({
    cancelled: 1, refundOut: q.deposit, penaltyOut: penalty,
  });
  // 印象入口读不到时只记台账并明说
  const g2 = fresh();
  const q2 = firstInquiry(g2);
  const r2 = J(g2, `banquetOpsAccept(${JSON.stringify(q2.id)}, {})`);
  const c2 = J(g2, `banquetOpsCancel(${JSON.stringify(r2.id)}, { by: 'boss' })`);
  expect(c2.ok).toBe(true);
  expect(c2.msg).toContain('只在台账里留了这笔毁约');
});

test('现金不够退与大额门被拦：一分不动；创始人确认后放行', () => {
  const g = fresh();
  const q = firstInquiry(g);
  const evDay = J(g, 'banquetOpsView()').today + 20;
  const r = J(g, `banquetOpsAccept(${JSON.stringify(q.id)}, { eventDay: ${evDay} })`);
  ev(g, 'GAME.state.money.cash = 10;'); // 现金被别处花光，退不出定金
  const before = snap(g);
  const c = J(g, `banquetOpsCancel(${JSON.stringify(r.id)}, { by: 'customer' })`);
  expect(c.ok).toBe(false);
  expect(c.reason).toBe('cash');
  expect(snap(g)).toEqual(before); // 单子还在、一分没动

  const g2 = fresh();
  ev(g2, `governanceMajorExecuteGate = function (kind, fee, opts) {
    return opts && opts.founderConfirmed ? null
      : { needFounderConfirm: true, founderMustDecide: true, blockedBy: ['founder'], reason: '这件大事须你亲手拍板' };
  };`);
  const q2 = firstInquiry(g2);
  const before2 = snap(g2);
  const blocked = J(g2, `banquetOpsAccept(${JSON.stringify(q2.id)}, {})`);
  expect(blocked.ok).toBe(false);
  expect(blocked.needFounderConfirm).toBe(true);
  expect(snap(g2)).toEqual(before2);
  expect(ev(g2, 'GAME.state.cross.banquetops')).toBeUndefined();
  const ok = J(g2, `banquetOpsAccept(${JSON.stringify(q2.id)}, { founderConfirmed: true })`);
  expect(ok.ok).toBe(true);
  expect(cash(g2)).toBe(500000 + q2.deposit);
});

test('过期询单与坏输入拒绝零副作用', () => {
  const g = fresh();
  const q = firstInquiry(g);
  adv(g, 1); // 昨天问的单今天过期
  const before = snap(g);
  const stale = J(g, `banquetOpsAccept(${JSON.stringify(q.id)}, {})`);
  expect(stale.ok).toBe(false);
  expect(stale.msg).toContain('另找别家');
  expect(J(g, "banquetOpsAccept('__proto__', {})").ok).toBe(false);
  expect(J(g, "banquetOpsAccept('bq-999-215-wedding', {})").ok).toBe(false);
  expect(J(g, "banquetOpsCancel('bqo-999', { by: 'boss' })").ok).toBe(false);
  expect(snap(g)).toEqual(before);
  expect(ev(g, 'GAME.state.cross.banquetops')).toBeUndefined();
});

test('坏档清洗与旧档兼容：原型键/天文数/叠单收回界内，旧档无键照常打开', () => {
  const g = fresh();
  ev(g, `banquetOpsRestore(JSON.parse('{"v":9,"seq":1e9,"bookings":[' +
    '{"id":"a","storeId":1,"kind":"wedding","tables":99,"perGuest":1e9,"eventDay":220,"status":"booked","total":1e12},' +
    '{"id":"a","storeId":2,"kind":"company","tables":5,"perGuest":168,"eventDay":220,"status":"booked"},' +
    '{"id":"b","storeId":1,"kind":"company","tables":5,"perGuest":168,"eventDay":220,"status":"booked"},' +
    '{"id":"__proto__","storeId":1,"kind":"wedding","tables":5,"eventDay":221,"status":"booked"},' +
    '{"id":"c","storeId":1,"kind":"bogus","tables":5,"eventDay":221,"status":"booked"}],' +
    '"declined":[{"id":"__proto__","day":214},{"id":"bq-2-214-company","day":214}],' +
    '"stats":{"depositIn":1e12},"log":"坏"}'));`);
  const v = J(g, 'banquetOpsView()');
  expect(v.bookings.length).toBe(1); // 重复 id 与同店同日叠单都丢掉
  expect(v.bookings[0].tables).toBe(60); // 桌数钳回上限
  expect(v.bookings[0].perGuest).toBe(2000); // 人均钳回界内
  expect(v.bookings[0].total).toBe(60 * 10 * 2000); // 合同额按桌数人均复算
  expect(ev(g, '({}).polluted')).toBeUndefined();
  ev(g, 'banquetOpsRestore(undefined)'); // 旧档没有这一格
  expect(ev(g, 'GAME.state.cross.banquetops')).toBeUndefined();
  expect(J(g, 'banquetOpsView()').engaged).toBe(false);
  expect(ev(g, 'banquetOpsHTML()')).toContain('宴会团餐预订');
});

test('文案只写游戏世界的事：宴会卡不出现实现说法，按钮够大、日期写年月日', () => {
  const g = fresh();
  const q = firstInquiry(g);
  J(g, `banquetOpsAccept(${JSON.stringify(q.id)}, {})`);
  const html = ev(g, 'banquetOpsHTML()');
  for (const bad of ['引擎', '模型', '状态机', 'LLM', '中台', '工作台皮肤', '模型口径', 'AI']) {
    expect(html).not.toContain(bad);
  }
  expect(html).not.toMatch(/第\d+天/);
  expect(html).toContain('data-bqo-accept=');
  expect(html).toContain('data-bqo-decline=');
  expect(html).toContain('data-bqo-cancel-boss=');
  expect(html).toContain('min-height:44px');
  expect(html).toContain('取消规矩');
  expect(html).toMatch(/\d{4}年\d{1,2}月\d{1,2}日/);
  expect(J(g, 'banquetOpsKpis()')[0][0]).toBe('今天待回询单');
});
