/* twin v3.43 B组 · 市场研究与市场对增长的看法（mkt-expect-ops.js）：
 * 商圈消费趋势读活动账复盘、竞品打法读竞品舆情、客群变化读
 * 街坊构成，确定性派生只读，账缺明说暂缺；老板亲手委托市场
 * 研究真扣 ¥15,000，结论明日起管 30 天，管期内不重复委托、
 * 到期后歇 15 天冷却，三题全缺不收钱；市场对增长的看法由营
 * 销投入回报、品牌声量、营收趋势合看，只摆数不改股价不产生
 * 现金；后果只经营销活动账差额合并，自身至多多 0.3 个百分
 * 点，与定向主攻合算至多 0.5 个百分点不双计，没委托恒零；
 * 只看不落键、mktexpect343 懒种子、坏档清洗、文案只写游戏
 * 世界的事。 */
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
  { id: 1, name: '行无疆·广州1店', city: '广州', zone: '天河', kind: '粤菜', seats: 80, revenue: 9000, status: '营业中' },
  { id: 2, name: '行无疆·上海1店', city: '上海', zone: '陆家嘴', kind: '西餐', seats: 60, revenue: 8000, status: '营业中' },
  { id: 3, name: '行无疆·深圳1店', city: '深圳', zone: '福田', kind: '粤菜', seats: 60, revenue: 0, status: '已关店' },
];`;
function fresh({ ledger = true, funnel = true, pop = true, rival = true } = {}) {
  const g = createGame();
  if (ledger) load(g, 'marketing-ledger-ops.js');
  if (funnel) load(g, 'mkt-funnel-ops.js'); // 定向主攻 mktFunnelFocusBonus
  if (pop) load(g, 'pop-ops.js');           // 街坊构成 popOpsView
  if (rival) load(g, 'rival-sentiment-ops.js'); // 竞品舆情 rivalSent338View
  load(g, 'mkt-expect-ops.js');
  ev(g, `GAME.state.money.cash = 2000000; ${STORES}`);
  put(g, 'confirm', () => true);
  return g;
}
const snap = g => J(g, `({ cash: GAME.state.money.cash,
  expect343: (GAME.state.cross && GAME.state.cross.mktexpect343) || null,
  ledger330: (GAME.state.cross && GAME.state.cross.mktledger330) || null,
  funnel332: (GAME.state.cross && GAME.state.cross.mktfunnel332) || null })`);
const view = g => J(g, 'mktExpect343View()');
const topic = (g, id) => view(g).topics.find(t => t.id === id);
function setDay(g, day) { ev(g, `GAME.state.time.day = ${day}; gDay = ${day};`); }
/* 活动账里摆两场复盘完的活动：一场促销真挣、一场会员小挣，
 * 再加一场眼下在办的促销（广州店与停业的深圳店参加）。 */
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

test('开局零变化只看不落键：三题摆清、没复盘明说暂缺、来客恒零', () => {
  const g = fresh();
  const before = snap(g);
  const v = view(g);
  expect(v.engaged).toBe(false);
  expect(v.topics.map(t => t.name)).toEqual(['商圈消费趋势', '竞品打法', '客群变化']);
  expect(topic(g, 'trend').present).toBe(false); // 还没复盘完的活动
  expect(topic(g, 'trend').text).toContain('暂缺');
  expect(topic(g, 'rival').present).toBe(true);  // 对手没新招也是结论
  expect(topic(g, 'rival').headline).toContain('没新招');
  expect(topic(g, 'guests').present).toBe(true);
  expect(v.sourcesPresent).toBe(2);
  expect(v.research).toBeNull();
  expect(J(g, 'mktExpect343Kpis()').length).toBe(4);
  expect(ev(g, 'mktExpect343TrafficClaim(1)')).toBe(0);
  expect(ev(g, 'mktExpect343MergeBonus(0.09, 1)')).toBe(0.09);
  const html = ev(g, 'mktExpect343CardHTML()');
  expect(html).toContain('市场研究与市场对增长的看法');
  expect(html).toContain('暂缺');
  expect(snap(g)).toEqual(before);
  expect(ev(g, 'GAME.state.cross.mktexpect343')).toBeUndefined();
});

test('账全缺明说暂缺：三题查不到、没看法、委托不收钱零副作用', () => {
  const g = fresh({ ledger: false, funnel: false, pop: false, rival: false });
  const before = snap(g);
  const v = view(g);
  expect(v.sourcesPresent).toBe(0);
  for (const t of v.topics) {
    expect(t.present).toBe(false);
    expect(t.text).toContain('暂缺');
  }
  expect(v.market.label).toBe('还没看法');
  expect(v.market.text).toContain('暂缺');
  const q = J(g, 'mktExpect343Quote()');
  expect(q.can).toBe(false);
  expect(q.reason).toBe('missing');
  const r = J(g, 'mktExpect343Commission()');
  expect(r.ok).toBe(false);
  expect(r.reason).toBe('missing');
  expect(snap(g)).toEqual(before);
  expect(ev(g, 'GAME.state.cross.mktexpect343')).toBeUndefined();
  expect(ev(g, 'mktExpect343CardHTML()')).toContain('三题眼下都暂缺');
});

test('三题照现有账确定性摆明：复盘定趋势、竞品摆打法、街坊摆构成', () => {
  const g = fresh();
  seedLedger(g);
  const before = snap(g);
  const trend = topic(g, 'trend');
  expect(trend.present).toBe(true);
  expect(trend.facts.reviewedCount).toBe(2);
  expect(trend.facts.invested).toBe(20000);      // 15000 + 5000
  expect(trend.facts.incremental).toBe(25000);   // 20000 + 5000
  expect(trend.facts.roi).toBeCloseTo(1.25, 4);
  expect(trend.facts.bestType).toBe('促销');
  expect(trend.facts.bestChannel).toBe('offline');
  expect(trend.text).toContain('「促销」活动最挣钱');
  expect(trend.text).toContain('线下门店渠道');
  const rival = topic(g, 'rival');
  expect(rival.facts.activeCount).toBe(0);
  const guests = topic(g, 'guests');
  expect(guests.facts.storeCount).toBe(2); // 停业店不算街坊
  expect(guests.text).toContain('人均约');
  expect(view(g).sourcesPresent).toBe(3);
  // 同一本账看两遍，结论一字不差；只看不动账不落键
  expect(view(g).topics).toEqual(view(g).topics);
  expect(snap(g)).toEqual(before);
  expect(ev(g, 'GAME.state.cross.mktexpect343')).toBeUndefined();
});

test('委托真扣 ¥15,000：结论定版、明日起管 30 天、在办活动招客更准', () => {
  const g = fresh();
  seedLedger(g);
  const cash0 = cash(g);
  const q = J(g, 'mktExpect343Quote()');
  expect(q.can).toBe(true);
  expect(q.cost).toBe(15000);
  expect(q.sourcesPresent).toBe(3);
  expect(q.claimMax).toBe(0.003);
  const r = J(g, 'mktExpect343Commission()');
  expect(r.ok).toBe(true);
  expect(cash(g)).toBe(cash0 - 15000); // 真扣一遍
  expect(r.sourcesPresent).toBe(3);
  expect(Object.keys(r.verdicts).sort()).toEqual(['guests', 'rival', 'trend']);
  const v = view(g);
  expect(v.engaged).toBe(true);
  expect(v.research.status).toBe('结论明日起用');
  expect(v.research.startTxt).toMatch(/\d{4}年\d{1,2}月\d{1,2}日/);
  expect(v.research.untilDay - v.research.startDay).toBe(29); // 管满 30 天
  expect(v.stats).toEqual({ commissions: 1, spent: 15000 });
  // 委托当天结论还没起用，明天起在办活动招客多 0.3 个百分点
  expect(ev(g, 'mktExpect343TrafficClaim(1, 214)')).toBe(0);
  expect(ev(g, 'mktExpect343TrafficClaim(1, 215)')).toBe(0.003);
  setDay(g, 215);
  expect(view(g).research.status).toBe('结论在用');
  expect(ev(g, 'mktExpect343TrafficClaim(1)')).toBe(0.003);
});

test('没活动、关店、到期恒零：研究不凭空招客', () => {
  const g = fresh();
  seedLedger(g);
  expect(J(g, 'mktExpect343Commission()').ok).toBe(true);
  expect(ev(g, 'mktExpect343TrafficClaim(2, 215)')).toBe(0); // 上海店没活动在办
  expect(ev(g, 'mktExpect343TrafficClaim(3, 215)')).toBe(0); // 深圳店已关店
  expect(ev(g, 'mktExpect343TrafficClaim(999, 215)')).toBe(0);
  expect(ev(g, 'mktExpect343TrafficClaim("__proto__", 215)')).toBe(0);
  // 把在办活动挪到罩住研究管期尾巴，单看研究到期那一截
  ev(g, `GAME.state.cross.mktledger330.campaigns.find(c => c.id === 'mkl3').startDay = 230;`);
  expect(ev(g, 'mktExpect343TrafficClaim(1, 244)')).toBe(0.003); // 管期最后一天
  expect(ev(g, 'mktExpect343TrafficClaim(1, 245)')).toBe(0);     // 到期回落
  // 没委托的店面同样恒零
  const g2 = fresh();
  seedLedger(g2);
  expect(ev(g2, 'mktExpect343TrafficClaim(1, 215)')).toBe(0);
});

test('与定向主攻不双计：两截合算至多 0.5 个百分点', () => {
  // 主攻品牌忠诚客人办促销不对胃口，主攻只吃一部分，研究补余下
  const g = fresh();
  seedLedger(g);
  expect(J(g, `mktFunnelFocusPick('loyal')`).ok).toBe(true);
  expect(J(g, 'mktExpect343Commission()').ok).toBe(true);
  const focus = ev(g, 'mktFunnelFocusBonus(1, 215)');
  const claim = ev(g, 'mktExpect343TrafficClaim(1, 215)');
  expect(focus).toBeGreaterThan(0);
  expect(focus).toBeLessThan(0.005);
  expect(claim).toBeGreaterThan(0);
  expect(claim).toBeLessThanOrEqual(0.003);
  expect(focus + claim).toBeLessThanOrEqual(0.005 + 1e-9);
  // 主攻价格敏感客人办促销吃满上限，研究这一截不再叠加
  const g2 = fresh();
  seedLedger(g2);
  expect(J(g2, `mktFunnelFocusPick('price')`).ok).toBe(true);
  expect(J(g2, 'mktExpect343Commission()').ok).toBe(true);
  expect(ev(g2, 'mktFunnelFocusBonus(1, 215)')).toBe(0.005);
  expect(ev(g2, 'mktExpect343TrafficClaim(1, 215)')).toBe(0);
});

test('差额合并只交活动账一处：原差额加研究一截，自身封顶 0.3 个百分点', () => {
  const g = fresh();
  seedLedger(g);
  expect(ev(g, 'mktExpect343MergeBonus(0.09, 1, 215)')).toBe(0.09); // 没委托恒零
  expect(J(g, 'mktExpect343Commission()').ok).toBe(true);
  expect(ev(g, 'mktExpect343MergeBonus(0.09, 1, 215)')).toBe(0.093);
  expect(ev(g, 'mktExpect343MergeBonus(-0.01, 1, 215)')).toBe(-0.007);
  expect(ev(g, 'mktExpect343MergeBonus(0, 2, 215)')).toBe(0); // 没活动不补
  expect(ev(g, 'mktExpect343TrafficClaim(1, 215)')).toBeLessThanOrEqual(0.003);
});

test('只查到一题也能委托：结论只记查到的，招客那截照题数给', () => {
  const g = fresh({ funnel: false, pop: false }); // 只剩竞品一题查得到
  seedLedger(g, { running: true });
  ev(g, `GAME.state.cross.mktledger330.campaigns =
    GAME.state.cross.mktledger330.campaigns.filter(c => c.status === '执行');`);
  const q = J(g, 'mktExpect343Quote()');
  expect(q.sourcesPresent).toBe(1);
  expect(q.missingTopics).toEqual(['商圈消费趋势', '客群变化']);
  expect(q.claimMax).toBe(0.0022);
  const r = J(g, 'mktExpect343Commission()');
  expect(r.ok).toBe(true);
  expect(Object.keys(r.verdicts)).toEqual(['rival']);
  expect(r.msg).toContain('暂缺');
  expect(ev(g, 'mktExpect343TrafficClaim(1, 215)')).toBe(0.0022);
});

test('管期内不重复委托、到期歇 15 天冷却：拒绝零副作用，歇满再委托', () => {
  const g = fresh();
  seedLedger(g);
  expect(J(g, 'mktExpect343Commission()').ok).toBe(true);
  const before = snap(g);
  const again = J(g, 'mktExpect343Commission()');
  expect(again.ok).toBe(false);
  expect(again.reason).toBe('active');
  expect(snap(g)).toEqual(before);
  // 到期提醒只记一次（v3.45：tick 传未来日钳到今天，先把日子走到到期后）
  setDay(g, 245);
  expect(J(g, 'mktExpect343Tick(245)').researchExpired).toBe(1);
  expect(J(g, 'mktExpect343Tick(246)').researchExpired).toBe(0);
  setDay(g, 250); // 到期后冷却里（管到 244，歇到 259）
  const cool = J(g, 'mktExpect343Commission()');
  expect(cool.ok).toBe(false);
  expect(cool.reason).toBe('cooldown');
  expect(cool.msg).toContain('歇');
  expect(cash(g)).toBe(before.cash);
  expect(view(g).research.inCooldown).toBe(true);
  // 歇满后下一轮照常委托真扣钱
  setDay(g, 260);
  const cash0 = cash(g);
  const r2 = J(g, 'mktExpect343Commission()');
  expect(r2.ok).toBe(true);
  expect(cash(g)).toBe(cash0 - 15000);
  expect(view(g).stats.commissions).toBe(2);
});

test('现金不够拒绝零副作用：不落键、钱一分不动', () => {
  const g = fresh();
  seedLedger(g);
  ev(g, 'GAME.state.money.cash = 10000;');
  const before = snap(g);
  const r = J(g, 'mktExpect343Commission()');
  expect(r.ok).toBe(false);
  expect(r.reason).toBe('cash');
  expect(snap(g)).toEqual(before);
  expect(ev(g, 'GAME.state.cross.mktexpect343')).toBeUndefined();
});

test('市场对增长的看法三样合看：回报、声量、营收摆明，只看不进钱账', () => {
  const g = fresh();
  seedLedger(g);
  ev(g, `GAME.state.abtest = { brand: { pausedAll: false,
    promos: [{ status: '进行中', startDay: 210, endDay: 220, cost: 10000 }],
    collabs: [{ status: '进行中', startDay: 212, endDay: 226, cost: 30000 }],
    endorsers: [], ipCollabs: [], launches: [], media: [] } };`);
  put(g, 'SIM', { cashHistory: [
    ...Array.from({ length: 7 }, (_, i) => ({ day: 200 + i, rev: 100000, profit: 8000, cash: 1 })),
    ...Array.from({ length: 7 }, (_, i) => ({ day: 207 + i, rev: 115000, profit: 10000, cash: 1 })),
  ] });
  const before = snap(g);
  const m = J(g, 'mktExpect343MarketView()');
  expect(m.reviewedCount).toBe(2);
  expect(m.roi).toBeCloseTo(1.25, 4);
  expect(m.voice.active).toBe(2);
  expect(m.revenue.pct).toBeCloseTo(0.15, 4);
  expect(m.label).toBe('看好增长');
  expect(m.text).toContain('营销投入回报');
  expect(m.text).toContain('品牌声量');
  expect(m.text).toContain('营收趋势');
  expect(m.note).toContain('不改股价、不产生现金');
  expect(m.note).toContain('只是市场的一句话看法');
  expect(snap(g)).toEqual(before); // 读看法不动钱不落键
  expect(ev(g, 'mktExpect343CardHTML()')).toContain('不改股价、不产生现金');
});

test('市场看法偏向谨慎与暂缺摆明：亏钱复盘、声量静、营收跌', () => {
  const g = fresh();
  ev(g, `GAME.state.cross.mktledger330 = { v: 1, seq: 1, engagedDay: 200,
    pool: 100000, buckets: { ad: 0, social: 0, offline: 50000, delivery: 0 },
    requests: [], log: [], campaigns: [
      { id: 'mkl1', name: '冷场促销', type: '促销', channel: 'offline', storeIds: [1],
        budget: 20000, traffic: 0.09, startDay: 200, days: 7, status: '复盘',
        createdDay: 199, reviewedDay: 208,
        actuals: { grossMarginGain: 2000, baseline: 5000, discount: 5000,
          cannibalization: 1000, fulfillment: 3000, media: 7000, newCustomers: 40 } },
    ] };
    GAME.state.abtest = { brand: { pausedAll: true, promos: [], collabs: [],
      endorsers: [], ipCollabs: [], launches: [], media: [] } };`);
  put(g, 'SIM', { cashHistory: [
    ...Array.from({ length: 7 }, (_, i) => ({ day: 200 + i, rev: 100000, profit: 8000, cash: 1 })),
    ...Array.from({ length: 7 }, (_, i) => ({ day: 207 + i, rev: 88000, profit: 4000, cash: 1 })),
  ] });
  const m = J(g, 'mktExpect343MarketView()');
  expect(m.incremental).toBeLessThan(0);
  expect(['偏向谨慎', '看衰增长']).toContain(m.label);
  expect(m.text).toContain('推广暂停着');
  expect(m.text).toContain('跌了');
  // 营收没记够日子、品牌账不在场时明说暂缺，不编数
  const g2 = fresh();
  seedLedger(g2);
  const m2 = J(g2, 'mktExpect343MarketView()');
  expect(m2.voice).toBeNull();
  expect(m2.revenue).toBeNull();
  expect(m2.text).toContain('品牌声量暂缺');
  expect(m2.text).toContain('营收趋势暂缺');
});

test('界面：三题、委托、看法齐全，mktexpect- 前缀，按钮够大，文案只写游戏世界', () => {
  const g = fresh();
  seedLedger(g);
  const html = ev(g, 'mktExpect343CardHTML()');
  expect(html).toContain('mktexpect-card');
  expect(html).toContain('三题速览');
  for (const name of ['商圈消费趋势', '竞品打法', '客群变化']) {
    expect(html).toContain(name);
  }
  expect(html).toContain('委托市场研究 · 花 ¥15,000 · 管 30 天');
  expect(html).toContain('data-mktexpect-commission');
  expect(html).toContain('市场对增长的看法');
  expect(html).toContain('● ');
  expect((html.match(/min-height:44px/g) || []).length).toBeGreaterThanOrEqual(1);
  expect(html).toMatch(/\d{4}年\d{1,2}月\d{1,2}日/);
  expect(html).not.toMatch(/第\s*\d+\s*天/);
  for (const bad of ['模型', '系数', '引擎', '状态机', 'LLM', '口径', '工作台皮肤',
    '单一出口', '差额', '懒种子', '派生', '信号', '只读', '残差', '指纹']) {
    expect(html).not.toContain(bad);
  }
  // 委托后卡上摆结论定版与管期，不再摆委托按钮
  expect(J(g, 'mktExpect343Commission()').ok).toBe(true);
  const html2 = ev(g, 'mktExpect343CardHTML()');
  expect(html2).toContain('结论明日起用');
  expect(html2).toContain('商圈消费趋势结论');
  expect(html2).not.toContain('data-mktexpect-commission');
});

test('坏档清洗与读档强制覆盖：没花钱的委托不认、天文数收回、旧档删残留', () => {
  const g = fresh();
  seedLedger(g);
  expect(J(g, 'mktExpect343Commission()').ok).toBe(true);
  // 没真花够钱的委托不认：不占管期、不白招客
  ev(g, `mktExpect343Restore(JSON.parse('{"v":9,"__proto__":{"x":1},"seq":1e12,' +
    '"research":{"id":"me343-9","commissionedDay":214,"startDay":1,"untilDay":99999,' +
    '"cost":0,"sourcesPresent":3,"verdicts":{"trend":"假结论"}},' +
    '"stats":{"commissions":1e9,"spent":1e12},"log":"x","陌生字段":1}'));`);
  let st = J(g, 'GAME.state.cross.mktexpect343');
  expect(st.v).toBe(1);
  expect(st.research).toBeNull();
  expect(ev(g, 'mktExpect343TrafficClaim(1, 215)')).toBe(0);
  expect(st['陌生字段']).toBeUndefined();
  expect(ev(g, '({}).x')).toBeUndefined(); // 原型没被污染
  // 花够钱但日子与题数写过头：管期照委托日重算，题数与结论对齐
  ev(g, `mktExpect343Restore(JSON.parse('{"seq":2,' +
    '"research":{"id":"me343-2","commissionedDay":214,"startDay":1,"untilDay":99999,' +
    '"cost":15000,"sourcesPresent":99,' +
    '"verdicts":{"trend":"<商圈结论>","陌生题":"不认"}},' +
    '"stats":{"commissions":1,"spent":15000},"log":[]}'));`);
  st = J(g, 'GAME.state.cross.mktexpect343');
  expect(st.research.startDay).toBe(215);
  expect(st.research.untilDay).toBe(244);
  expect(st.research.sourcesPresent).toBe(1);
  expect(st.research.verdicts['陌生题']).toBeUndefined();
  expect(ev(g, 'mktExpect343TrafficClaim(1, 215)')).toBe(0.0022);
  const html = ev(g, 'mktExpect343CardHTML()');
  expect(html).not.toContain('<商圈结论>');
  // 旧档没有这一格：残留删掉，回到没委托
  ev(g, 'mktExpect343Restore(undefined);');
  expect(ev(g, 'GAME.state.cross.mktexpect343')).toBeUndefined();
  expect(view(g).engaged).toBe(false);
  ev(g, 'mktExpect343Restore("坏档");');
  expect(ev(g, 'GAME.state.cross.mktexpect343')).toBeUndefined();
  expect(ev(g, 'mktExpect343Restore()')).toBeNull();
  // 正常存档读回：结论与管期都在
  const g2 = fresh();
  seedLedger(g2);
  expect(J(g2, 'mktExpect343Commission()').ok).toBe(true);
  const saved = J(g2, 'GAME.state.cross.mktexpect343');
  ev(g, `mktExpect343Restore(${JSON.stringify(saved)});`);
  expect(view(g).research.sourcesPresent).toBe(3);
  expect(ev(g, 'mktExpect343TrafficClaim(1, 215)')).toBe(0.003);
});
