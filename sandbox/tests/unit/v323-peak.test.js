/* twin v3.23 · 高峰跨店支援队（peak-ops.js）：老板亲手从闲店抽人
 * 组小队/中队支援高峰门店，补贴与交通费真扣；受援来客只经一处
 * 封顶传导并与排班档共用封顶防双计，抽调店人手紧有代价，支援
 * 疲劳累积、回店休整冷却；高峰判定读排队/营收/周末，淡季打折；
 * 开局零变化、拒绝零副作用、同店不叠支援、坏档清洗、旧档兼容。 */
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
  load(g, 'peak-ops.js');
  /* 第 214 天是周四：广州1店排队 36 人、日营收 ¥9,000 正高峰；
   * 客村店同城偏闲能抽人，深圳店跨城能抽人，杭州店也闲着。 */
  ev(g, `GAME.state.stores.list = [
    { id: 1, name: '行无疆·广州1店', city: '广州', health: 88, rating: 4.6, status: '营业中', seats: 60, staff: 14, revenue: 9000 },
    { id: 2, name: '行无疆·客村店', city: '广州', health: 90, rating: 4.4, status: '营业中', seats: 60, staff: 12, revenue: 3000 },
    { id: 3, name: '行无疆·深圳1店', city: '深圳', health: 90, rating: 4.4, status: '营业中', seats: 60, staff: 13, revenue: 3200 },
    { id: 4, name: '行无疆·杭州1店', city: '杭州', health: 90, rating: 4.4, status: '营业中', seats: 60, staff: 12, revenue: 2800 }
  ];
  GAME.state.money.cash = ${cashAmt};
  GAME.state.storeops = { roster: { byStore: {} } };
  GAME.state.customers = { journey: { stores: {
    1: { peakQueue: 36, peakDay: 214 }
  } } };
  GAME.state.sim2 = { emp3: { staff: { 2: [
    { fatigue: 40, satisfaction: 70 }, { fatigue: 40, satisfaction: 70 },
    { fatigue: 40, satisfaction: 70 }, { fatigue: 40, satisfaction: 70 }
  ] } }, cust: { dayStats: { 213: { 1: { arrived: 200, lost: 30 } } } } };`);
  return g;
}
function adv(g, n) { ev(g, `gDay += ${n};`); }
function snap(g) {
  return J(g, `({ cash: GAME.state.money.cash,
    peakops: (GAME.state.cross && GAME.state.cross.peakops) || null })`);
}

test('开局零变化：看支援队卡不落键不动账，来客恒 1', () => {
  const g = fresh();
  const before = snap(g);
  const v = J(g, 'peakOpsView()');
  expect(v.engaged).toBe(false);
  expect(v.liveTeams).toEqual([]);
  expect(v.stores[0].storeName).toBe('行无疆·广州1店');
  expect(v.stores[0].peak.level).toBe('peak');
  const html = ev(g, 'peakOpsHTML()');
  expect(html).toContain('高峰跨店支援队');
  expect(html).toContain('data-pk-go=');
  expect(J(g, 'peakOpsTick()')).toEqual({ departed: 0, returned: 0 });
  expect(J(g, 'peakOpsEffect()').engaged).toBe(false);
  expect(ev(g, 'peakOpsTrafficFactor(1)')).toBe(1);
  expect(ev(g, 'peakOpsTrafficFactor(2)')).toBe(1);
  expect(snap(g)).toEqual(before);
  expect(ev(g, 'GAME.state.cross.peakops')).toBeUndefined();
  expect(J(g, 'peakOpsKpis()')[0]).toEqual(['在外支援队', '暂无']);
});

test('高峰判定读真实样子：排队/营收/等位流失/周末都算，闲店偏淡', () => {
  const g = fresh();
  const peak = J(g, 'peakOpsPeakOf(1)'); // 周四：排队36/60座 +0.35、营收每座150 +0.3、流失15% +0.2
  expect(peak.score).toBe(0.85);
  expect(peak.level).toBe('peak');
  expect(peak.mul).toBe(1);
  expect(peak.reasons.join()).toContain('门口排到 36 人');
  expect(peak.reasons.join()).toContain('等位流失多');
  const idle = J(g, 'peakOpsPeakOf(2)');
  expect(idle.level).toBe('off');
  expect(idle.mul).toBe(0.35);
  // 周六同一家闲店也忙起来：周末 +0.35
  const sat = J(g, 'peakOpsPeakOf(2, 216)');
  expect(sat.weekend).toBe(true);
  expect(sat.level).toBe('busy');
  // 排队散了、营收降了，高峰就退了
  ev(g, `GAME.state.customers.journey.stores[1].peakQueue = 0;
    GAME.state.stores.list[0].revenue = 2400;
    GAME.state.sim2.cust.dayStats = {};`);
  const calmed = J(g, 'peakOpsPeakOf(1)');
  expect(calmed.level).toBe('off');
  expect(calmed.score).toBe(0);
});

test('派小队真扣补贴与交通：明天出发，受援来客多3%、原店少1.5%', () => {
  const g = fresh();
  const plan = J(g, "peakOpsPlan(2, 1, 'small', 2)");
  expect(plan.ok).toBe(true);
  expect(plan.subsidy).toBe(3 * 2 * 120);
  expect(plan.transport).toBe(3 * 2 * 30);
  expect(plan.cost).toBe(900);
  expect(plan.gainPct).toBe(3);
  expect(plan.donorPenaltyPct).toBe(1.5);
  expect(snap(g).peakops).toBeNull(); // 预检纯读不落键
  const r = J(g, "peakOpsDispatch(2, 1, 'small', 2, {})");
  expect(r.ok).toBe(true);
  expect(r.cost).toBe(900);
  expect(cash(g)).toBe(500000 - 900);
  expect(r.msg).toContain('补贴 ¥720');
  expect(r.msg).toContain('代价也明说');
  // 今天还没出发，来客不动；明天起受援多、原店少
  expect(ev(g, 'peakOpsTrafficFactor(1)')).toBe(1);
  adv(g, 1);
  expect(J(g, 'peakOpsTick()').departed).toBe(1);
  expect(J(g, 'peakOpsTick()').departed).toBe(0); // 重复 tick 不重复记
  expect(ev(g, 'peakOpsTrafficFactor(1)')).toBeCloseTo(1.03, 6);
  expect(ev(g, 'peakOpsTrafficFactor(2)')).toBeCloseTo(0.985, 6);
  const v = J(g, 'peakOpsView()');
  expect(v.activeTeams.length).toBe(1);
  expect(v.stats).toMatchObject({ dispatched: 1, spent: 900, subsidyTotal: 720, transportTotal: 180, personDays: 6 });
  expect(J(g, 'peakOpsEffect()').trafficByStore).toEqual({ 1: 1.03, 2: 0.985 });
});

test('中队跨城更贵更累：交通每人每天90，好处封顶多5%', () => {
  const g = fresh();
  const plan = J(g, "peakOpsPlan(3, 1, 'medium', 3)");
  expect(plan.crossCity).toBe(true);
  expect(plan.subsidy).toBe(5 * 3 * 120);
  expect(plan.transport).toBe(5 * 3 * 90);
  expect(plan.cost).toBe(3150);
  expect(plan.fatigue).toBe(42); // (11+跨城3)×3天
  expect(plan.restDays).toBe(2);
  const r = J(g, "peakOpsDispatch(3, 1, 'medium', 3, {})");
  expect(r.ok).toBe(true);
  expect(cash(g)).toBe(500000 - 3150);
  adv(g, 1);
  expect(ev(g, 'peakOpsTrafficFactor(1)')).toBeCloseTo(1.05, 6);
  expect(ev(g, 'peakOpsTrafficFactor(3)')).toBeCloseTo(0.975, 6);
});

test('与排班档共用封顶防双计：充足排班已加人，支援只补到合计多6%', () => {
  const g = fresh();
  ev(g, `GAME.state.storeops.roster.byStore[1] =
    { storeId: 1, mode: 'full', sinceDay: 200, lastSettleDay: 214 };`);
  const plan = J(g, "peakOpsPlan(2, 1, 'medium', 2)"); // 明天周五，充足排班已多3%
  expect(plan.gainPct).toBe(3); // 中队本该多5%，只补到合计6%
  J(g, "peakOpsDispatch(2, 1, 'medium', 2, {})");
  adv(g, 1); // 周五
  expect(ev(g, 'peakOpsTrafficFactor(1)')).toBeCloseTo(1.03, 6);
  adv(g, 1); // 周六充足排班已多5%，支援只再补1%
  expect(ev(g, 'peakOpsTrafficFactor(1)')).toBeCloseTo(1.01, 6);
  // 精简排班的店支援先补窟窿，好处全额给
  const g2 = fresh();
  ev(g2, `GAME.state.storeops.roster.byStore[1] =
    { storeId: 1, mode: 'lean', sinceDay: 200, lastSettleDay: 214 };`);
  expect(J(g2, "peakOpsPlan(2, 1, 'medium', 2)").gainPct).toBe(5);
});

test('淡季支援打折明说：偏淡只兑现约三成半，钱照样全花', () => {
  const g = fresh();
  ev(g, `GAME.state.stores.list[0].revenue = 2400;
    GAME.state.customers.journey.stores[1].peakQueue = 0;
    GAME.state.sim2.cust.dayStats = {};`);
  const plan = J(g, "peakOpsPlan(2, 1, 'small', 2)"); // 明天周五仍偏淡
  expect(plan.targetPeak.level).toBe('off');
  expect(plan.gainPct).toBeCloseTo(1.05, 6); // 3%×0.35=1.05%
  const r = J(g, "peakOpsDispatch(2, 1, 'small', 2, {})");
  expect(r.ok).toBe(true);
  expect(r.cost).toBe(900);
  expect(r.msg).toContain('只兑现约三成半');
  adv(g, 1);
  expect(ev(g, 'peakOpsTrafficFactor(1)')).toBeCloseTo(1.0105, 6);
});

test('同店不叠支援防刷：受援店/抽调店忙着都拒绝，零副作用', () => {
  const g = fresh();
  J(g, "peakOpsDispatch(2, 1, 'small', 3, {})");
  const before = snap(g);
  const again = J(g, "peakOpsDispatch(3, 1, 'small', 2, {})"); // 同一受援店叠第二支
  expect(again.ok).toBe(false);
  expect(again.msg).toContain('不能再叠一支');
  const donorBusy = J(g, "peakOpsDispatch(2, 3, 'small', 2, {})"); // 同一抽调店再抽
  expect(donorBusy.ok).toBe(false);
  const self = J(g, "peakOpsDispatch(4, 4, 'small', 2, {})");
  expect(self.ok).toBe(false);
  const badDays = J(g, "peakOpsDispatch(4, 1, 'small', 9, {})");
  expect(badDays.ok).toBe(false);
  expect(snap(g)).toEqual(before);
});

test('抽调店资格：自己高峰/精简排班/人手留底不够/店员太累都抽不出', () => {
  const g = fresh();
  expect(J(g, "peakOpsPlan(1, 2, 'small', 2)").msg).toContain('自己也在高峰');
  ev(g, `GAME.state.storeops.roster.byStore[2] =
    { storeId: 2, mode: 'lean', sinceDay: 200, lastSettleDay: 214 };`);
  expect(J(g, "peakOpsPlan(2, 1, 'small', 2)").msg).toContain('精简排班');
  ev(g, `GAME.state.storeops.roster.byStore = {};
    GAME.state.stores.list[1].staff = 8;`);
  expect(J(g, "peakOpsPlan(2, 1, 'medium', 2)").msg).toContain('至少要留 6 人');
  ev(g, `GAME.state.stores.list[1].staff = 12;
    GAME.state.sim2.emp3.staff[2].forEach(e => { e.fatigue = 80; });`);
  expect(J(g, "peakOpsPlan(2, 1, 'small', 2)").msg).toContain('已经很累了');
  expect(snap(g).peakops).toBeNull(); // 全是预检，没落键没花钱
  expect(cash(g)).toBe(500000);
});

test('疲劳累积与回店休整：回来休整完才能再抽，疲劳落到店员身上', () => {
  const g = fresh();
  J(g, "peakOpsDispatch(2, 1, 'small', 2, {})"); // 215出发、217回店，疲劳18、休整1天
  adv(g, 3); // 217 回店日
  const tick = J(g, 'peakOpsTick()');
  expect(tick.returned).toBe(1);
  expect(J(g, 'peakOpsTick()').returned).toBe(0);
  expect(ev(g, 'peakOpsTrafficFactor(1)')).toBe(1);
  expect(ev(g, 'peakOpsTrafficFactor(2)')).toBe(1);
  const v = J(g, 'peakOpsView()');
  expect(v.teams[0].status).toBe('done');
  expect(v.teams[0].fatigue).toBe(18);
  expect(v.cooldowns.length).toBe(1);
  expect(v.stats.teamsDone).toBe(1);
  // 疲劳真落到回店店员：40 + round(18×0.4)=47，只落抽走的 3 人
  expect(ev(g, 'GAME.state.sim2.emp3.staff[2][0].fatigue')).toBe(47);
  expect(ev(g, 'GAME.state.sim2.emp3.staff[2][3].fatigue')).toBe(40);
  // 休整中不能再抽
  const before = snap(g);
  const blocked = J(g, "peakOpsDispatch(2, 1, 'small', 2, {})");
  expect(blocked.ok).toBe(false);
  expect(blocked.msg).toContain('还没休整完');
  expect(snap(g)).toEqual(before);
  adv(g, 1); // 218 休整完
  expect(J(g, "peakOpsDispatch(2, 1, 'small', 2, {})").ok).toBe(true);
});

test('跳天不漏不重：一次跳过支援期，出发与回店各记一次', () => {
  const g = fresh();
  J(g, "peakOpsDispatch(3, 1, 'medium', 3, {})"); // 215出发、218回店
  adv(g, 10);
  const tick = J(g, 'peakOpsTick()');
  expect(tick).toEqual({ departed: 1, returned: 1 });
  expect(J(g, 'peakOpsTick()')).toEqual({ departed: 0, returned: 0 });
  const v = J(g, 'peakOpsView()');
  expect(v.teams[0].status).toBe('done');
  expect(v.teams[0].fatigue).toBe(42);
  expect(v.cooldowns).toEqual([]); // 休整早过了
  expect(cash(g)).toBe(500000 - 3150); // 只扣一次
});

test('现金不够与大额门被拦：一分不动、不落键；创始人确认后放行真扣', () => {
  const g = fresh(100);
  const before = snap(g);
  const r = J(g, "peakOpsDispatch(2, 1, 'small', 2, {})"); // 要 ¥900，现金只有 100
  expect(r.ok).toBe(false);
  expect(r.reason).toBe('cash');
  expect(snap(g)).toEqual(before);
  expect(ev(g, 'GAME.state.cross.peakops')).toBeUndefined();

  const g2 = fresh();
  ev(g2, `governanceMajorExecuteGate = function (kind, fee, opts) {
    return opts && opts.founderConfirmed ? null
      : { needFounderConfirm: true, founderMustDecide: true, blockedBy: ['founder'], reason: '这件大事须你亲手拍板' };
  };`);
  const before2 = snap(g2);
  const blocked = J(g2, "peakOpsDispatch(2, 1, 'small', 2, {})");
  expect(blocked.ok).toBe(false);
  expect(blocked.needFounderConfirm).toBe(true);
  expect(snap(g2)).toEqual(before2);
  const ok = J(g2, "peakOpsDispatch(2, 1, 'small', 2, { founderConfirmed: true })");
  expect(ok.ok).toBe(true);
  expect(cash(g2)).toBe(500000 - 900);
});

test('坏档清洗与旧档兼容：原型键/天文数/重叠队收回界内，旧档无键照常打开', () => {
  const g = fresh();
  ev(g, `peakOpsRestore(JSON.parse('{"v":9,"seq":1e9,"teams":[' +
    '{"id":"a","tier":"small","donorId":2,"targetId":1,"days":99,"startDay":215,"subsidy":1e9,"transport":1e9},' +
    '{"id":"a","tier":"small","donorId":3,"targetId":1,"days":2,"startDay":215},' +
    '{"id":"b","tier":"medium","donorId":3,"targetId":1,"days":2,"startDay":216},' +
    '{"id":"__proto__","tier":"small","donorId":2,"targetId":1,"days":2,"startDay":220},' +
    '{"id":"c","tier":"bogus","donorId":2,"targetId":1,"days":2,"startDay":220}],' +
    '"cooldowns":{"__proto__":{"untilDay":999},"2":{"untilDay":220,"fatigue":999},"x":{"untilDay":220}},' +
    '"stats":{"spent":1e12},"log":"坏"}'));`);
  const v = J(g, 'peakOpsView()');
  expect(v.teams.length).toBe(1); // 重复 id 与同店重叠队都丢掉
  expect(v.teams[0].days).toBe(5); // 天数钳回 5
  expect(v.teams[0].cost).toBeLessThanOrEqual(2000000);
  expect(v.cooldowns.length).toBe(1);
  expect(v.cooldowns[0].fatigue).toBe(60);
  expect(ev(g, '({}).polluted')).toBeUndefined();
  ev(g, 'peakOpsRestore(undefined)'); // 旧档没有这一格
  expect(ev(g, 'GAME.state.cross.peakops')).toBeUndefined();
  expect(J(g, 'peakOpsView()').engaged).toBe(false);
  expect(ev(g, 'peakOpsHTML()')).toContain('高峰跨店支援队');
});

test('文案只写游戏世界的事：支援卡不出现实现说法，按钮够大、日期写年月日', () => {
  const g = fresh();
  J(g, "peakOpsDispatch(2, 1, 'small', 2, {})");
  const html = ev(g, 'peakOpsHTML()');
  for (const bad of ['引擎', '模型', '状态机', 'LLM', '中台', '工作台皮肤', '模型口径', 'AI']) {
    expect(html).not.toContain(bad);
  }
  expect(html).not.toMatch(/第\d+天/);
  expect(html).toContain('data-pk-donor');
  expect(html).toContain('data-pk-target');
  expect(html).toContain('min-height:44px');
  expect(html).toContain('行无疆·广州1店');
  expect(html).toMatch(/\d{4}年\d{1,2}月\d{1,2}日/);
});
