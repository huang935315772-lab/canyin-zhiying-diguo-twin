/* twin v3.38 C组 · 竞品动向与舆情（rival-sentiment-ops.js）：
 * 我们办促销/发优惠券/办会员活动/新开门店，附近对手确定性跟进
 * （降价截流/新品对打/挖角，摆明哪家、什么招、持续几日），没
 * 触发恒无、开局零变化；舆情由逐单评价差评、沉睡会员、活动复
 * 盘盈亏只读现账派生；老板亲手公关回应或品质公示，真扣钱、冷
 * 却、拒绝零副作用；后果只经来客一处负向差额，与营销活动账认
 * 领合并、拖累至多 -1.5 个百分点，缓解只补差额不超原拖累；坏
 * 档清洗、快进与逐日一致、文案只写游戏世界的事。 */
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
const MEMBER_BOOK = `GAME.state.member = {
  total: 124380,
  byTier: { normal: 77200, silver: 29850, gold: 13680, black: 3650 },
  stored: { balance: 3860000 },
  points: { issued: 5000000, redeemed: 3200000, expired: 300000, liabilityYuan: 15000 },
  sleep: [
    { tier: 'normal', count: 8000, lost: 3000, sleepDays: 135 },
    { tier: 'silver', count: 2000, lost: 800, sleepDays: 135 },
    { tier: 'gold', count: 700, lost: 250, sleepDays: 135 },
    { tier: 'black', count: 150, lost: 50, sleepDays: 135 },
  ],
  deep: { memberDay: { enabled: false, dayOfMonth: 18 }, winback: { campaigns: [] } },
};`;
function fresh(cashAmt = 2000000) {
  const g = createGame();
  load(g, 'marketing-ledger-ops.js');
  load(g, 'coupon-ops.js');
  load(g, 'member-deep-ops.js');
  load(g, 'order-review-ops.js');
  load(g, 'rival-sentiment-ops.js');
  ev(g, `GAME.state.money.cash = ${cashAmt};
    GAME.state.stores.list = [
      { id: 1, name: '行无疆·天河城店', city: '广州', zone: '天河', kind: '粤菜', seats: 80, staff: 14, revenue: 9000, health: 80, status: '营业中' },
      { id: 2, name: '行无疆·陆家嘴店', city: '上海', zone: '陆家嘴', kind: '西餐', seats: 60, staff: 12, revenue: 9000, health: 80, status: '营业中' },
      { id: 3, name: '行无疆·深圳1店', city: '深圳', zone: '福田中心', kind: '粤菜', seats: 60, revenue: 0, status: '停业' },
    ];
    GAME.state.rivals = { brands: [
      { id: 'yuechen', name: '粤陈记', stance: '进攻' },
      { id: 'weixiansheng', name: '味先生', stance: '进攻' },
      { id: 'laoguang', name: '老广记', stance: '进攻' },
      { id: 'diandou', name: '点都德式茶楼', stance: '进攻' },
    ], stores: [
      { id: 'rs1', brandId: 'weixiansheng', name: '味先生·天河店', state: '营业中', anchorStoreId: 1 },
    ] };`);
  ev(g, MEMBER_BOOK);
  put(g, 'confirm', () => true);
  return g;
}
function setDay(g, day) { ev(g, `GAME.state.time.day = ${day}; gDay = ${day};`); }
const snap = g => J(g, `({ cash: GAME.state.money.cash,
  ledger: (GAME.state.cross && GAME.state.cross.mktledger330) || null,
  coupon: (GAME.state.cross && GAME.state.cross.coupon334) || null,
  deep: (GAME.state.cross && GAME.state.cross.memberdeep336) || null,
  rival: (GAME.state.cross && GAME.state.cross.rivalsent338) || null })`);
const promo = (g, over = {}) => {
  const c = Object.assign({ id: 'c1', name: '夏日套餐促销', type: '促销', channel: 'offline',
    status: '执行', startDay: 214, days: 7, endDay: 220, traffic: 0.09,
    budget: 50000, storeIds: [] }, over);
  ev(g, `GAME.state.cross.mktledger330 = { v: 1, seq: 1, engagedDay: 214,
    pool: 500000, buckets: { ad: 0, social: 0, offline: 200000, delivery: 0 },
    requests: [], campaigns: [${JSON.stringify(c)}], log: [] };`);
};

test('开局零变化：没动作恒无招、只看不落键、来客恒零、舆情读现账', () => {
  const g = fresh();
  const before = snap(g);
  const v = J(g, 'rivalSent338View()');
  expect(v.engaged).toBe(false);
  expect(v.active).toEqual([]);
  expect(v.drag).toBe(0);
  expect(v.trafficClaim).toBe(0);
  expect(ev(g, 'rivalSent338TrafficClaim(1)')).toBe(0);
  expect(ev(g, 'rivalSent338MergeBonus(0, 1)')).toBe(0);
  expect(J(g, 'rivalSent338Tick()')).toEqual({ started: 0, ended: 0, active: 0, drag: 0 });
  const html = ev(g, 'rivalSent338CardHTML()');
  expect(html).toContain('竞品动向与舆情');
  expect(html).toContain('没有对手在跟进');
  // 舆情读现账：沉睡会员现数摆清，复盘暂缺明说
  expect(v.sentiment.sleepTotal).toBe(10850);
  expect(v.sentiment.sleepRatio).toBeCloseTo(10850 / 124380, 4);
  expect(v.sentiment.missing).toContain('活动复盘');
  expect(snap(g)).toEqual(before);
  expect(ev(g, 'GAME.state.cross.rivalsent338')).toBeUndefined();
});

test('促销触发跟进：摆明哪家什么招持续几日，拖累负向封顶、收尾恒零', () => {
  const g = fresh();
  promo(g);
  // 还没到日界补招之前来客不算（只读不落键）
  expect(ev(g, 'rivalSent338TrafficClaim(1)')).toBe(0);
  const t = J(g, 'rivalSent338Tick()');
  expect(t.started).toBe(1);
  expect(t.active).toBe(1);
  const v = J(g, 'rivalSent338View()');
  const m = v.active[0];
  expect(m.rivalName).toBe('味先生'); // 有店贴着我们的对手优先
  expect(['降价截流', '新品对打']).toContain(m.tacticName);
  expect(m.days).toBeGreaterThanOrEqual(5);
  expect(m.days).toBeLessThanOrEqual(9);
  expect(m.endDay - m.startDay).toBe(m.days - 1);
  expect(m.remainingDays).toBe(m.days);
  expect(m.startTxt).toMatch(/\d{4}年\d{1,2}月\d{1,2}日/);
  expect(v.drag).toBeGreaterThan(0);
  expect(v.drag).toBeLessThanOrEqual(0.015);
  expect(ev(g, 'rivalSent338TrafficClaim(1)')).toBe(-v.drag);
  expect(ev(g, 'rivalSent338TrafficClaim(3)')).toBe(0); // 关着门的店恒零
  expect(ev(g, 'rivalSent338TrafficClaim(999)')).toBe(0);
  // 同一件事只跟进一回，重复调不重复出招
  expect(J(g, 'rivalSent338Tick()').started).toBe(0);
  expect(J(g, 'rivalSent338View()').moves.length).toBe(1);
  // 招收尾后拖累恒零
  setDay(g, m.endDay + 1);
  const t2 = J(g, 'rivalSent338Tick()');
  expect(t2.ended).toBe(1);
  expect(ev(g, 'rivalSent338TrafficClaim(1)')).toBe(0);
  expect(J(g, 'rivalSent338View()').ended[0].status).toBe('已收尾');
  expect(J(g, 'rivalSent338Tick()').ended).toBe(0);
});

test('四样动作都触发：优惠券/会员活动/新店各引一招，没办的恒无', () => {
  const g = fresh();
  expect(J(g, `couponIssue({ audience: 'price', faceC: 1000, thresholdC: 5000, count: 1000, days: 7 })`).ok).toBe(true);
  expect(J(g, `memberDeep336Run({ kind: 'memberday', days: 3, discount: 0.05 })`).ok).toBe(true);
  ev(g, `GAME.state.stores.list.push({ id: 9, name: '行无疆·珠江新城店', city: '广州',
    zone: '珠江新城', kind: '粤菜', seats: 70, staff: 12, revenue: 6000,
    status: '营业中', openDay: 215 });`);
  setDay(g, 215);
  const t = J(g, 'rivalSent338Tick()');
  expect(t.started).toBe(3);
  const v = J(g, 'rivalSent338View()');
  expect(v.active.map(m => m.triggerKind).sort()).toEqual(['coupon', 'member', 'newstore']);
  for (const m of v.active) {
    expect(m.rivalName.length).toBeGreaterThan(0);
    expect(['降价截流', '新品对打', '挖角']).toContain(m.tacticName);
  }
  // 几招合算拖累封顶 -1.5 个百分点
  expect(v.drag).toBeLessThanOrEqual(0.015);
  expect(ev(g, 'rivalSent338TrafficClaim(1)')).toBeGreaterThanOrEqual(-0.015);
  // 已取消的活动不引招
  const g2 = fresh();
  promo(g2, { status: '已取消' });
  expect(J(g2, 'rivalSent338Tick()').started).toBe(0);
  expect(ev(g2, 'GAME.state.cross.rivalsent338')).toBeUndefined();
  // 老店（开局那批）不算新开张
  const g3 = fresh();
  ev(g3, 'GAME.state.stores.list[0].openDay = 214;');
  expect(J(g3, 'rivalSent338Tick()').started).toBe(0);
});

test('来客差额合并：拖累先抵活动招客，同一批客人只算一遍不双计', () => {
  const g = fresh();
  promo(g);
  J(g, 'rivalSent338Tick()');
  const drag = J(g, 'rivalSent338View()').drag;
  const ledgerBonus = ev(g, 'mktLedgerTrafficBonus(1)');
  expect(ledgerBonus).toBeCloseTo(0.09 - drag, 4); // 活动账出口已合并拖累差额
  // 合并口径：认下的招客被拖累抵掉一截
  expect(ev(g, 'rivalSent338MergeBonus(0.09, 1)'))
    .toBeCloseTo(0.09 - drag, 4);
  // 没有活动招客时拖累独立成立，但至多 -1.5 个百分点
  expect(ev(g, 'rivalSent338MergeBonus(0, 1)')).toBe(-drag);
  expect(ev(g, 'rivalSent338MergeBonus(0, 1)')).toBeGreaterThanOrEqual(-0.015);
  // 活动账归属纯算不受影响：同一批客人仍只认一处
  const resolved = J(g, `mktLedgerResolveClaims([
    { source: '促销', bonus: 0.09 }, { source: '优惠券', bonus: 0.012 }])`);
  expect(resolved.total).toBe(0.09);
});

test('公关与公示真扣钱补差额：补回不超原拖累、永不反招客、冷却管住', () => {
  const g = fresh();
  promo(g);
  J(g, 'rivalSent338Tick()');
  const drag0 = J(g, 'rivalSent338View()').drag;
  const q = J(g, `rivalSent338Quote({ kind: 'pr' })`);
  expect(q.can).toBe(true);
  expect(q.cost).toBe(12000); // 8000 + 2000×2 家营业店
  expect(q.relief).toBeCloseTo(drag0 * 0.4, 4);
  expect(q.dragAfter).toBeCloseTo(drag0 - q.relief, 4);
  const cash0 = cash(g);
  const r = J(g, `rivalSent338Respond({ kind: 'pr' })`);
  expect(r.ok).toBe(true);
  expect(cash(g)).toBe(cash0 - 12000);
  expect(r.relief).toBeLessThanOrEqual(drag0);
  expect(r.dragAfter).toBeCloseTo(drag0 - r.relief, 4);
  expect(ev(g, 'rivalSent338TrafficClaim(1)')).toBe(-r.dragAfter);
  expect(r.msg).toMatch(/\d{4}年\d{1,2}月\d{1,2}日/);
  // 在管与冷却：同一样不能连办
  const again = J(g, `rivalSent338Respond({ kind: 'pr' })`);
  expect(again.ok).toBe(false);
  expect(again.reason).toBe('active');
  // 品质公示补得更多，两样合补仍不超原拖累
  const q2 = J(g, `rivalSent338Quote({ kind: 'quality' })`);
  expect(q2.cost).toBe(18000); // 12000 + 3000×2
  const r2 = J(g, `rivalSent338Respond({ kind: '品质公示' })`);
  expect(r2.ok).toBe(true);
  expect(r.relief + r2.relief).toBeLessThanOrEqual(drag0 + 0.0001);
  expect(r2.dragAfter).toBeGreaterThanOrEqual(0);
  expect(ev(g, 'rivalSent338TrafficClaim(1)')).toBeLessThanOrEqual(0);
  // 歇期：公关管 7 天再歇 14 天，歇期里拒绝
  setDay(g, 214 + 7);
  const cooling = J(g, `rivalSent338Respond({ kind: 'pr' })`);
  expect(cooling.ok).toBe(false);
  expect(['cooldown', 'nodrag']).toContain(cooling.reason);
});

test('拒绝零副作用：没招/参数错/现金不够都不动钱不落键', () => {
  const g = fresh();
  const before = snap(g);
  for (const over of [{ kind: 'pr' }, { kind: 'quality' },
    { kind: 'vip' }, { kind: '__proto__' }, {}]) {
    expect(J(g, `rivalSent338Respond(${JSON.stringify(over)})`).ok).toBe(false);
  }
  expect(snap(g)).toEqual(before);
  expect(ev(g, 'GAME.state.cross.rivalsent338')).toBeUndefined();
  expect(ev(g, '({}).polluted')).toBeUndefined();
  // 有招但现金不够：拒绝且不落键（招还没补记也不替它落）
  const poor = fresh(1000);
  promo(poor);
  const poorBefore = snap(poor);
  const blocked = J(poor, `rivalSent338Respond({ kind: 'pr' })`);
  expect(blocked.ok).toBe(false);
  expect(blocked.reason).toBe('cash');
  expect(snap(poor)).toEqual(poorBefore);
  expect(ev(poor, 'GAME.state.cross.rivalsent338')).toBeUndefined();
});

test('舆情派生：差评与复盘盈亏进热度，账缺明说暂缺不编', () => {
  const g = fresh();
  const s0 = J(g, 'rivalSent338View()').sentiment;
  expect(s0.badCount).not.toBeNull(); // 逐单评价现账读得到
  expect(s0.score).toBeGreaterThan(0);
  expect(s0.heat).not.toBeNull();
  // 办完一场亏钱活动复盘后，舆情摆明亏了、热度升
  promo(g, { id: 'c9', status: '复盘', startDay: 200, days: 7, endDay: 206 });
  ev(g, `GAME.state.cross.mktledger330.campaigns[0].actuals = {
    grossMarginGain: 10000, baseline: 8000, discount: 6000,
    cannibalization: 3000, fulfillment: 1000, media: 4000, newCustomers: 100 };
    GAME.state.cross.mktledger330.campaigns[0].attribution =
      mktLedgerAttribution(GAME.state.cross.mktledger330.campaigns[0].actuals);`);
  const s1 = J(g, 'rivalSent338View()').sentiment;
  expect(s1.reviewCount).toBe(1);
  expect(s1.reviewNet).toBeLessThan(0);
  expect(s1.heat).toBeGreaterThan(s0.heat);
  expect(ev(g, 'rivalSent338CardHTML()')).toContain('亏了');
  // 会员账读不到：沉睡暂缺，不拿种子数充数
  const g2 = fresh();
  ev(g2, 'GAME.state.member = null;');
  const s2 = J(g2, 'rivalSent338View()').sentiment;
  expect(s2.sleepTotal).toBeNull();
  expect(s2.missing).toContain('沉睡会员');
  expect(ev(g2, 'rivalSent338CardHTML()')).toContain('暂缺');
});

test('快进与逐日一致：招、拖累、舆情记录一模一样，重复调幂等', () => {
  const setup = () => {
    const g = fresh();
    promo(g);
    ev(g, `GAME.state.stores.list.push({ id: 9, name: '行无疆·珠江新城店', city: '广州',
      zone: '珠江新城', kind: '粤菜', seats: 70, staff: 12, revenue: 6000,
      status: '营业中', openDay: 220 });`);
    return g;
  };
  const daily = setup();
  for (let d = 214; d <= 235; d++) { setDay(daily, d); J(daily, 'rivalSent338Tick()'); }
  const fast = setup();
  setDay(fast, 235);
  J(fast, 'rivalSent338Tick()');
  J(fast, 'rivalSent338Tick()'); // 重复调不重复出招
  const a = J(daily, 'GAME.state.cross.rivalsent338');
  const b = J(fast, 'GAME.state.cross.rivalsent338');
  expect(b.moves).toEqual(a.moves);
  expect(b.seen).toEqual(a.seen);
  expect(b.snaps).toEqual(a.snaps);
  expect(b.stats).toEqual(a.stats);
  expect(ev(fast, 'rivalSent338TrafficClaim(1)'))
    .toBe(ev(daily, 'rivalSent338TrafficClaim(1)'));
});

test('坏档清洗与旧档兼容：原型键/天文拖累/假招式/未来招都收回界内', () => {
  const g = fresh();
  ev(g, `rivalSent338Restore(JSON.parse('{"v":9,"seq":1e9,"__proto__":{"polluted":1},' +
    '"seen":{"mkl:c1":214,"__proto__":214},' +
    '"moves":[' +
    '{"id":"rs338-mkl:c1","triggerKey":"mkl:c1","triggerKind":"promo","rivalName":"味先生","tactic":"price","startDay":214,"days":999,"drag":9,"mitigated":99},' +
    '{"id":"x","triggerKey":"mkl:c2","triggerKind":"promo","tactic":"hack","startDay":214,"days":5,"drag":0.01},' +
    '{"id":"y","triggerKey":"__proto__","triggerKind":"promo","tactic":"price","startDay":214,"days":5,"drag":0.01},' +
    '{"id":"z","triggerKey":"mkl:c3","triggerKind":"promo","tactic":"price","startDay":9999,"days":5,"drag":0.01}],' +
    '"responses":[{"id":"r1","kind":"pr","day":214,"cost":1e9,"relief":9}],' +
    '"snaps":[{"day":214,"heat":9999}],"stats":{"moves":1e9},"log":"坏","evil":1}'));`);
  const st = J(g, 'GAME.state.cross.rivalsent338');
  expect(st.moves.length).toBe(1);
  expect(st.moves[0].days).toBeLessThanOrEqual(14);
  expect(st.moves[0].drag).toBeLessThanOrEqual(0.012);
  expect(st.moves[0].mitigated).toBeLessThanOrEqual(st.moves[0].drag);
  expect(st.responses[0].cost).toBeLessThanOrEqual(20000);
  expect(st.responses[0].relief).toBeLessThanOrEqual(0.015);
  expect(st.snaps[0].heat).toBeLessThanOrEqual(100);
  expect(st.evil).toBeUndefined();
  expect(ev(g, '({}).polluted')).toBeUndefined();
  expect(ev(g, 'rivalSent338TrafficClaim(1)')).toBeGreaterThanOrEqual(-0.015);
  ev(g, 'rivalSent338Restore(undefined)'); // 旧档没有这一格
  expect(ev(g, 'GAME.state.cross.rivalsent338')).toBeUndefined();
  expect(ev(g, 'rivalSent338CardHTML()')).toContain('竞品动向与舆情');
  expect(ev(g, 'rivalSent338TrafficClaim(1)')).toBe(0);
});

function fakeEl(attrs) {
  return {
    attrs, innerHTML: '', listeners: {},
    getAttribute(k) { return this.attrs[k] == null ? null : this.attrs[k]; },
    addEventListener(evName, fn) { this.listeners[evName] = fn; },
    click() { if (this.listeners.click) this.listeners.click(); },
  };
}

test('卡面真办事：点按钮真扣钱办公关，文案只写游戏世界的事', () => {
  const g = fresh();
  promo(g);
  const html = ev(g, 'rivalSent338CardHTML()');
  expect(html).toContain('data-rs338-run="pr"');
  expect(html).toContain('data-rs338-run="quality"');
  expect(html).toContain('味先生');
  expect(html).toContain('还剩');
  expect(html).toContain('min-height:44px');
  const runPr = fakeEl({ 'data-rs338-run': 'pr' });
  const runQ = fakeEl({ 'data-rs338-run': 'quality' });
  const root = { querySelectorAll: sel => (sel === '[data-rs338-run]' ? [runPr, runQ] : []) };
  let redraws = 0;
  put(g, 'fakeRoot338', root);
  put(g, 'fakeRedraw338', () => { redraws++; });
  ev(g, 'rivalSent338Bind(fakeRoot338, fakeRedraw338)');
  const cash0 = cash(g);
  runPr.click();
  expect(cash(g)).toBeLessThan(cash0);
  expect(redraws).toBe(1);
  expect(ev(g, 'rivalSent338CardHTML()')).toContain('公关回应办起来了');
  for (const bad of ['引擎', '模型', '状态机', 'LLM', '中台', '工作台皮肤',
    '模型口径', '系数', '封顶', '漏斗', 'AI', 'ROI']) {
    expect(html).not.toContain(bad);
  }
  expect(html).not.toMatch(/第\d+天/);
  expect(html).toMatch(/\d{4}年\d{1,2}月\d{1,2}日/);
  for (const word of ['竞品动向与舆情', '对手在跟进', '舆情热度', '口碑走向',
    '公关回应', '品质公示', '沉睡会员']) {
    expect(html).toContain(word);
  }
});
