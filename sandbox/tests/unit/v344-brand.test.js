/* twin v3.44 C组 · 品牌声量与口碑（brand-ops.js）：
 * 知名度读活动账投入回报与会员、声量热度读竞品舆情与在办
 * 活动、口碑走向读逐单评价与舆情，确定性派生只读，账缺明
 * 说暂缺；老板亲手办品牌焕新宣传（真扣 ¥24,000 管 21 天）
 * 或口碑维护（真扣 ¥9,000 管 14 天），同一时间只办一轮、到
 * 期歇期冷却，四账全缺不收钱；声量只是看法、不直接产生现
 * 金；后果只经营销活动账差额合并，自身至多多 0.4 个百分
 * 点，与定向主攻、市场研究合算守既有总封顶 0.5 个百分点不
 * 双计，没办恒零；只看不落键、brand344 懒种子、坏档清洗、
 * 文案只写游戏世界的事。 */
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
const STORES = `GAME.state.stores.list = [
  { id: 1, name: '行无疆·广州1店', city: '广州', zone: '天河', kind: '粤菜', seats: 80, staff: 14, revenue: 9000, health: 80, status: '营业中' },
  { id: 2, name: '行无疆·上海1店', city: '上海', zone: '陆家嘴', kind: '西餐', seats: 60, staff: 12, revenue: 8000, health: 80, status: '营业中' },
  { id: 3, name: '行无疆·深圳1店', city: '深圳', zone: '福田', kind: '粤菜', seats: 60, staff: 10, revenue: 0, health: 80, status: '已关店' },
];`;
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
function fresh({ ledger = true, funnel = true, member = true, review = true, rival = true, expectMod = true } = {}) {
  const g = createGame();
  if (ledger) load(g, 'marketing-ledger-ops.js');
  if (funnel) load(g, 'mkt-funnel-ops.js');       // 定向主攻 mktFunnelFocusBonus
  if (member) load(g, 'member-deep-ops.js');      // 会员账 memberDeep336View
  if (review) load(g, 'order-review-ops.js');     // 逐单评价 orderReview336Worst
  if (rival) load(g, 'rival-sentiment-ops.js');   // 竞品舆情 rivalSent338View
  if (expectMod) load(g, 'mkt-expect-ops.js');    // 市场研究 mktExpect343TrafficClaim
  load(g, 'brand-ops.js');
  ev(g, `GAME.state.money.cash = 2000000; ${STORES}`);
  if (member) ev(g, MEMBER_BOOK);
  put(g, 'confirm', () => true);
  return g;
}
const snap = g => J(g, `({ cash: GAME.state.money.cash,
  brand344: (GAME.state.cross && GAME.state.cross.brand344) || null,
  ledger330: (GAME.state.cross && GAME.state.cross.mktledger330) || null,
  funnel332: (GAME.state.cross && GAME.state.cross.mktfunnel332) || null,
  expect343: (GAME.state.cross && GAME.state.cross.mktexpect343) || null,
  member: GAME.state.member || null })`);
const view = g => J(g, 'brand344View()');
const reading = (g, id) => view(g).readings.find(r => r.id === id);
function setDay(g, day) { ev(g, `GAME.state.time.day = ${day}; gDay = ${day};`); }
/* 活动账里摆两场复盘完的活动，再加一场眼下在办的促销
 * （广州店与停业的深圳店参加），同 v3.43 模板口径。 */
function seedLedger(g, { running = true } = {}) {
  ev(g, `GAME.state.cross.mktledger330 = { v: 1, seq: 3, engagedDay: 200,
    pool: 500000, buckets: { ad: 100000, social: 0, offline: 200000, delivery: 0 },
    requests: [], log: [], campaigns: [
      { id: 'mkl1', name: '周末促销', type: '促销', channel: 'offline', storeIds: [1],
        budget: 20000, traffic: 0.09, startDay: 200, days: 7, status: '复盘',
        createdDay: 199, reviewedDay: 208,
        actuals: { grossMarginGain: 40000, baseline: 5000, discount: 5000,
          cannibalization: 1000, fulfillment: 3000, media: 7000, newCustomers: 300 } },
      { id: 'mkl2', name: '会员日', type: '会员', channel: 'ad', storeIds: [2],
        budget: 10000, traffic: 0.07, startDay: 205, days: 3, status: '复盘',
        createdDay: 204, reviewedDay: 209,
        actuals: { grossMarginGain: 12000, baseline: 2000, discount: 2000,
          cannibalization: 500, fulfillment: 1000, media: 2000, newCustomers: 80 } },
      ${running ? `{ id: 'mkl3', name: '夏日促销', type: '促销', channel: 'offline',
        storeIds: [1, 3], budget: 30000, traffic: 0.09, startDay: 214, days: 30,
        status: '执行', createdDay: 213 },` : ''}
    ] };`);
  ev(g, 'mktLedgerView()'); // 活动账清洗注入的账面，之后快照才稳
}

test('开局零变化只看不落键：三读数摆清、没办来客恒零', () => {
  const g = fresh();
  const before = snap(g);
  const v = view(g);
  expect(v.engaged).toBe(false);
  expect(v.readings.map(r => r.name)).toEqual(['品牌知名度', '声量热度', '口碑走向']);
  for (const r of v.readings) {
    expect(r.mark).toBeTruthy(); // 带字带形
    expect(r.headline).toBeTruthy();
  }
  expect(v.program).toBeNull();
  expect(J(g, 'brand344Kpis()').length).toBe(4);
  expect(ev(g, 'brand344TrafficClaim(1)')).toBe(0);
  expect(ev(g, 'brand344Bonus(1)')).toBe(0);
  expect(ev(g, 'brand344MergeBonus(0.09, 1)')).toBe(0.09);
  const html = ev(g, 'brand344CardHTML()');
  expect(html).toContain('品牌声量与口碑');
  expect(html).toContain('声量只是大家对牌子的看法，不直接产生现金');
  expect(snap(g)).toEqual(before);
  expect(ev(g, 'GAME.state.cross.brand344')).toBeUndefined();
});

test('账全缺明说暂缺：三读数查不到、两轮都不收钱零副作用', () => {
  const g = fresh({ ledger: false, funnel: false, member: false, review: false, rival: false, expectMod: false });
  const before = snap(g);
  const v = view(g);
  expect(v.sourcesPresent).toBe(0);
  expect(v.missing).toEqual(['营销活动账', '会员账', '逐单评价', '竞品舆情']);
  for (const r of v.readings) {
    expect(r.present).toBe(false);
    expect(r.headline).toBe('暂缺');
    expect(r.text).toContain('暂缺');
  }
  for (const kind of ['refresh', 'care']) {
    const q = J(g, `brand344Quote('${kind}')`);
    expect(q.can).toBe(false);
    expect(q.reason).toBe('missing');
    const r = J(g, `brand344Act('${kind}')`);
    expect(r.ok).toBe(false);
    expect(r.reason).toBe('missing');
  }
  expect(J(g, `brand344Act('没这回事')`).reason).toBe('kind');
  expect(snap(g)).toEqual(before);
  expect(ev(g, 'GAME.state.cross.brand344')).toBeUndefined();
  expect(ev(g, 'brand344CardHTML()')).toContain('四本账眼下都暂缺');
});

test('三读数照现有账确定性摆明：投入回报、会员、评价、舆情', () => {
  const g = fresh();
  seedLedger(g);
  const before = snap(g);
  const v = view(g);
  expect(v.sourcesPresent).toBe(4);
  expect(v.missing).toEqual([]);
  const aware = reading(g, 'awareness');
  expect(aware.present).toBe(true);
  expect(aware.headline).toBe('牌子叫得响');
  expect(aware.facts.reviewedCount).toBe(2);
  expect(aware.facts.invested).toBe(20000);     // 15000 + 5000
  expect(aware.facts.incremental).toBe(25000);  // 20000 + 5000
  expect(aware.facts.roi).toBeCloseTo(1.25, 4);
  expect(aware.facts.newCustomers).toBe(380);
  expect(aware.facts.memberTotal).toBe(124380);
  expect(aware.facts.activeRatio).toBeGreaterThan(0.5);
  expect(aware.text).toContain('拉来新客约 380 位');
  const heat = reading(g, 'heat');
  expect(heat.present).toBe(true);
  expect(heat.facts.heat).not.toBeNull();
  expect(heat.facts.runningCount).toBe(1);
  expect(heat.text).toContain('舆情热度');
  const rep = reading(g, 'reputation');
  expect(rep.present).toBe(true);
  expect(rep.facts.reviews).toBeGreaterThan(0);
  expect(rep.facts.score).toBeGreaterThan(0);
  expect(rep.text).toContain('逐单评价约');
  // 同一本账看两遍，读数一字不差；只看不动账不落键
  expect(view(g).readings).toEqual(view(g).readings);
  expect(snap(g)).toEqual(before);
  expect(ev(g, 'GAME.state.cross.brand344')).toBeUndefined();
});

test('品牌焕新宣传真扣 ¥24,000：明日起管 21 天、在办活动招客至多多 0.4%', () => {
  const g = fresh();
  seedLedger(g);
  const cash0 = cash(g);
  const q = J(g, `brand344Arrange('refresh')`);
  expect(q.can).toBe(true);
  expect(q.cost).toBe(24000);
  expect(q.days).toBe(21);
  expect(q.sourcesPresent).toBe(4);
  expect(q.claimMax).toBe(0.004);
  const r = J(g, 'brand344Refresh()');
  expect(r.ok).toBe(true);
  expect(cash(g)).toBe(cash0 - 24000); // 真扣一遍
  expect(Object.keys(r.snapshot).sort()).toEqual(['awareness', 'heat', 'reputation']);
  const v = view(g);
  expect(v.engaged).toBe(true);
  expect(v.program.status).toBe('品牌焕新宣传明日起办');
  expect(v.program.startTxt).toMatch(/\d{4}年\d{1,2}月\d{1,2}日/);
  expect(v.program.untilDay - v.program.startDay).toBe(20); // 管满 21 天
  expect(v.stats).toEqual({ runs: 1, spent: 24000, refreshRuns: 1, careRuns: 0 });
  // 办的当天还没起用，明天起在办活动招客多 0.4 个百分点
  expect(ev(g, 'brand344TrafficClaim(1, 214)')).toBe(0);
  expect(ev(g, 'brand344TrafficClaim(1, 215)')).toBe(0.004);
  setDay(g, 215);
  expect(view(g).program.status).toBe('品牌焕新宣传在办');
  expect(ev(g, 'brand344TrafficClaim(1)')).toBe(0.004);
});

test('口碑维护真扣 ¥9,000：明日起管 14 天、招客至多多 0.25%', () => {
  const g = fresh();
  seedLedger(g);
  const cash0 = cash(g);
  const q = J(g, `brand344Quote('care')`);
  expect(q.can).toBe(true);
  expect(q.cost).toBe(9000);
  expect(q.days).toBe(14);
  expect(q.claimMax).toBe(0.0025);
  const r = J(g, `brand344Act({ kind: 'care' })`);
  expect(r.ok).toBe(true);
  expect(cash(g)).toBe(cash0 - 9000);
  const v = view(g);
  expect(v.program.kind).toBe('care');
  expect(v.program.untilDay - v.program.startDay).toBe(13); // 管满 14 天
  expect(v.stats).toEqual({ runs: 1, spent: 9000, refreshRuns: 0, careRuns: 1 });
  expect(ev(g, 'brand344TrafficClaim(1, 214)')).toBe(0);
  expect(ev(g, 'brand344TrafficClaim(1, 215)')).toBe(0.0025);
  expect(ev(g, 'brand344TrafficClaim(1, 228)')).toBe(0.0025); // 管期最后一天
  expect(ev(g, 'brand344TrafficClaim(1, 229)')).toBe(0);      // 到期回落
});

test('没活动、关店、到期恒零：声量不凭空招客', () => {
  const g = fresh();
  seedLedger(g);
  expect(J(g, 'brand344Refresh()').ok).toBe(true);
  expect(ev(g, 'brand344TrafficClaim(2, 215)')).toBe(0); // 上海店没活动在办
  expect(ev(g, 'brand344TrafficClaim(3, 215)')).toBe(0); // 深圳店已关店
  expect(ev(g, 'brand344TrafficClaim(999, 215)')).toBe(0);
  expect(ev(g, 'brand344TrafficClaim("__proto__", 215)')).toBe(0);
  expect(ev(g, 'brand344TrafficClaim(1, 235)')).toBe(0.004); // 管期最后一天
  expect(ev(g, 'brand344TrafficClaim(1, 236)')).toBe(0);     // 到期回落
  // 没办的店面同样恒零
  const g2 = fresh();
  seedLedger(g2);
  expect(ev(g2, 'brand344TrafficClaim(1, 215)')).toBe(0);
});

test('与定向主攻、市场研究不双计：三截合算守既有总封顶 0.5 个百分点', () => {
  // 主攻品牌忠诚客人办促销不对胃口，主攻只吃一部分，品牌补余下
  const g = fresh();
  seedLedger(g);
  expect(J(g, `mktFunnelFocusPick('loyal')`).ok).toBe(true);
  expect(J(g, 'brand344Refresh()').ok).toBe(true);
  const focus = ev(g, 'mktFunnelFocusBonus(1, 215)');
  const claim = ev(g, 'brand344TrafficClaim(1, 215)');
  expect(focus).toBeGreaterThan(0);
  expect(focus).toBeLessThan(0.005);
  expect(claim).toBeGreaterThan(0);
  expect(claim).toBeLessThanOrEqual(0.004);
  expect(focus + claim).toBeLessThanOrEqual(0.005 + 1e-9);
  // 主攻吃满上限、研究也委托了，品牌这一截不再叠加
  const g2 = fresh();
  seedLedger(g2);
  expect(J(g2, `mktFunnelFocusPick('price')`).ok).toBe(true);
  expect(J(g2, 'mktExpect343Commission()').ok).toBe(true);
  expect(J(g2, 'brand344Refresh()').ok).toBe(true);
  expect(ev(g2, 'mktFunnelFocusBonus(1, 215)')).toBe(0.005);
  expect(ev(g2, 'brand344TrafficClaim(1, 215)')).toBe(0);
  const occupied = ev(g2, 'mktFunnelFocusBonus(1, 215)')
    + ev(g2, 'mktExpect343TrafficClaim(1, 215)')
    + ev(g2, 'brand344TrafficClaim(1, 215)');
  expect(occupied).toBeLessThanOrEqual(0.005 + 1e-9);
});

test('差额合并只交活动账一处：原差额加品牌一截，自身封顶 0.4 个百分点', () => {
  const g = fresh();
  seedLedger(g);
  expect(ev(g, 'brand344MergeBonus(0.09, 1, 215)')).toBe(0.09); // 没办恒零
  expect(J(g, 'brand344Refresh()').ok).toBe(true);
  expect(ev(g, 'brand344MergeBonus(0.09, 1, 215)')).toBe(0.094);
  expect(ev(g, 'brand344MergeBonus(-0.01, 1, 215)')).toBe(-0.006);
  expect(ev(g, 'brand344MergeBonus(0, 2, 215)')).toBe(0); // 没活动不补
  expect(ev(g, 'brand344TrafficClaim(1, 215)')).toBeLessThanOrEqual(0.004);
  expect(ev(g, 'brand344Bonus(1, 215)')).toBe(ev(g, 'brand344TrafficClaim(1, 215)'));
});

test('只查到一本账也能办：定版只记查到的，招客那截照账数给', () => {
  const g = fresh({ funnel: false, member: false, review: false, rival: false, expectMod: false });
  seedLedger(g, { running: true });
  ev(g, `GAME.state.cross.mktledger330.campaigns =
    GAME.state.cross.mktledger330.campaigns.filter(c => c.status === '执行');`);
  const q = J(g, `brand344Quote('refresh')`);
  expect(q.sourcesPresent).toBe(1);
  expect(q.missing).toEqual(['会员账', '逐单评价', '竞品舆情']);
  expect(q.claimMax).toBe(0.0028);
  const r = J(g, 'brand344Refresh()');
  expect(r.ok).toBe(true);
  expect(Object.keys(r.snapshot).sort()).toEqual(['awareness', 'heat']);
  expect(r.msg).toContain('暂缺');
  expect(reading(g, 'reputation').present).toBe(false);
  expect(ev(g, 'brand344TrafficClaim(1, 215)')).toBe(0.0028);
});

test('管期内不重复办、到期歇期冷却：拒绝零副作用，歇满再办', () => {
  const g = fresh();
  seedLedger(g);
  expect(J(g, 'brand344Refresh()').ok).toBe(true);
  const before = snap(g);
  const again = J(g, 'brand344Care()'); // 同一时间只办一轮，另一轮也挡
  expect(again.ok).toBe(false);
  expect(again.reason).toBe('active');
  expect(snap(g)).toEqual(before);
  // 到期提醒只记一次（v3.45：tick 传未来日钳到今天，先把日子走到到期后）
  setDay(g, 236);
  expect(J(g, 'brand344Tick(236)').programExpired).toBe(1);
  expect(J(g, 'brand344Tick(237)').programExpired).toBe(0);
  setDay(g, 240); // 到期后冷却里（管到 235，歇到 249）
  const cool = J(g, 'brand344Care()');
  expect(cool.ok).toBe(false);
  expect(cool.reason).toBe('cooldown');
  expect(cool.msg).toContain('歇');
  expect(cash(g)).toBe(before.cash);
  expect(view(g).program.inCooldown).toBe(true);
  // 歇满后下一轮照常办、真扣钱
  setDay(g, 250);
  const cash0 = cash(g);
  const r2 = J(g, 'brand344Care()');
  expect(r2.ok).toBe(true);
  expect(cash(g)).toBe(cash0 - 9000);
  expect(view(g).stats.runs).toBe(2);
});

test('现金不够拒绝零副作用：不落键、钱一分不动', () => {
  const g = fresh();
  seedLedger(g);
  ev(g, 'GAME.state.money.cash = 20000;'); // 够口碑维护、不够焕新宣传
  const before = snap(g);
  const r = J(g, 'brand344Refresh()');
  expect(r.ok).toBe(false);
  expect(r.reason).toBe('cash');
  expect(snap(g)).toEqual(before);
  expect(ev(g, 'GAME.state.cross.brand344')).toBeUndefined();
});

test('大额过大事门：没核对不扣钱，核对完照常办', () => {
  const g = fresh();
  seedLedger(g);
  put(g, 'governanceMajorExecuteGate', (kind, fee, opts) =>
    (opts && opts.founderConfirmed) ? null
      : { needFounderConfirm: true, reason: '这件大事须你亲手拍板' });
  put(g, 'governanceMajorGateRollback', () => {});
  put(g, 'governanceMajorGateCommit', () => {});
  const before = snap(g);
  const blocked = J(g, 'brand344Refresh()');
  expect(blocked.ok).toBe(false);
  expect(blocked.reason).toBe('gate');
  expect(blocked.needFounderConfirm).toBe(true);
  expect(snap(g)).toEqual(before);
  expect(ev(g, 'GAME.state.cross.brand344')).toBeUndefined();
  const cash0 = cash(g);
  const r = J(g, 'brand344Refresh({ founderConfirmed: true })');
  expect(r.ok).toBe(true);
  expect(cash(g)).toBe(cash0 - 24000);
});

test('声量只是看法不进钱账：读数与卡面明说，只看不动钱', () => {
  const g = fresh();
  seedLedger(g);
  const before = snap(g);
  const v = view(g);
  expect(v.note).toContain('声量只是大家对牌子的看法，不直接产生现金');
  expect(J(g, 'brand344Effect()').sourcesPresent).toBe(4);
  const html = ev(g, 'brand344CardHTML()');
  expect(html).toContain('不直接产生现金');
  expect(html).toContain('真金白银仍认活动复盘与门店经营那本账');
  expect(snap(g)).toEqual(before); // 读声量不动钱不落键
});

test('界面：三读数、两轮按钮齐全，brand344- 前缀，按钮够大，文案只写游戏世界', () => {
  const g = fresh();
  seedLedger(g);
  const html = ev(g, 'brand344CardHTML()');
  expect(html).toContain('brand344-card');
  expect(html).toContain('三样读数');
  for (const name of ['品牌知名度', '声量热度', '口碑走向']) {
    expect(html).toContain(name);
  }
  expect(html).toContain('品牌焕新宣传 · 花 ¥24,000 · 管 21 天');
  expect(html).toContain('口碑维护 · 花 ¥9,000 · 管 14 天');
  expect((html.match(/data-brand344-act=/g) || []).length).toBe(2);
  expect((html.match(/min-height:44px/g) || []).length).toBeGreaterThanOrEqual(2);
  expect(html).toMatch(/\d{4}年\d{1,2}月\d{1,2}日/);
  expect(html).not.toMatch(/第\s*\d+\s*天/);
  for (const bad of ['模型', '系数', '引擎', '状态机', 'LLM', '口径', '工作台皮肤',
    '单一出口', '差额', '懒种子', '派生', '信号', '只读', '残差', '指纹']) {
    expect(html).not.toContain(bad);
  }
  // 办后卡上摆定版读数与管期，不再摆两个按钮
  expect(J(g, 'brand344Refresh()').ok).toBe(true);
  const html2 = ev(g, 'brand344CardHTML()');
  expect(html2).toContain('品牌焕新宣传明日起办');
  expect(html2).toContain('办时品牌知名度');
  expect(html2).not.toContain('data-brand344-act');
});

test('坏档清洗与读档强制覆盖：没花钱的一轮不认、天文数收回、旧档删残留', () => {
  const g = fresh();
  seedLedger(g);
  expect(J(g, 'brand344Refresh()').ok).toBe(true);
  // 没真花够钱的一轮不认：不占管期、不白招客
  ev(g, `brand344Restore(JSON.parse('{"v":9,"__proto__":{"x":1},"seq":1e12,' +
    '"program":{"id":"br344-9","kind":"refresh","arrangedDay":214,"startDay":1,"untilDay":99999,' +
    '"cost":0,"sourcesPresent":4,"snapshot":{"awareness":"假读数"}},' +
    '"stats":{"runs":1e9,"spent":1e12},"log":"x","陌生字段":1}'));`);
  let st = J(g, 'GAME.state.cross.brand344');
  expect(st.v).toBe(1);
  expect(st.program).toBeNull();
  expect(ev(g, 'brand344TrafficClaim(1, 215)')).toBe(0);
  expect(st['陌生字段']).toBeUndefined();
  expect(ev(g, '({}).x')).toBeUndefined(); // 原型没被污染
  // 花够钱但日子与账数写过头：管期照办的日子与种类重算，账数封顶
  ev(g, `brand344Restore(JSON.parse('{"seq":2,' +
    '"program":{"id":"br344-2","kind":"care","arrangedDay":214,"startDay":1,"untilDay":99999,' +
    '"cost":9000,"sourcesPresent":99,' +
    '"snapshot":{"awareness":"<牌子叫得响>","陌生读数":"不认"}},' +
    '"stats":{"runs":1,"spent":9000,"careRuns":1},"log":[]}'));`);
  st = J(g, 'GAME.state.cross.brand344');
  expect(st.program.startDay).toBe(215);
  expect(st.program.untilDay).toBe(228);
  expect(st.program.sourcesPresent).toBe(4);
  expect(st.program.snapshot['陌生读数']).toBeUndefined();
  expect(ev(g, 'brand344TrafficClaim(1, 215)')).toBe(0.0025);
  const html = ev(g, 'brand344CardHTML()');
  expect(html).not.toContain('<牌子叫得响>');
  // 旧档没有这一格：残留删掉，回到没办
  ev(g, 'brand344Restore(undefined);');
  expect(ev(g, 'GAME.state.cross.brand344')).toBeUndefined();
  expect(view(g).engaged).toBe(false);
  ev(g, 'brand344Restore("坏档");');
  expect(ev(g, 'GAME.state.cross.brand344')).toBeUndefined();
  expect(ev(g, 'brand344Restore()')).toBeNull();
  // 正常存档读回：这一轮与管期都在
  const g2 = fresh();
  seedLedger(g2);
  expect(J(g2, 'brand344Refresh()').ok).toBe(true);
  const saved = J(g2, 'GAME.state.cross.brand344');
  ev(g, `brand344Restore(${JSON.stringify(saved)});`);
  expect(view(g).program.kind).toBe('refresh');
  expect(ev(g, 'brand344TrafficClaim(1, 215)')).toBe(0.004);
});
