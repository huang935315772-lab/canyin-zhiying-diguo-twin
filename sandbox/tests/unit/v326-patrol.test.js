/* twin v3.26 B组 · 创始人巡店（patrol-ops.js）：
 * 老板亲手选店出发、真扣差旅、冷却防刷；现场问题只读真实账
 * （排队峰值/口碑/卫生/设备/排班/未办投诉/店员疲劳心气）；
 * 三选一处置（现场整改真扣销项/表彰团队真扣小额/只看不办
 * 不花钱明说发酵）；后果只经 patrolTrafficFactor 一处出口
 * 封顶 +2% / −1.5% 数日衰减不叠加；开局零变化、拒绝零
 * 副作用、坏档清洗、原型键防护。 */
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
function fresh(cashAmt = 900000) {
  const g = createGame(); // harness 已加载 store→hq→wb→talent→expand→appr→cross→proj→life
  load(g, 'patrol-ops.js');
  ev(g, `GAME.state.stores.list = [
    { id: 1, name: '行无疆·广州1店', city: '广州', area: 200, seats: 60, staff: 5,
      health: 70, hygieneScore: 62, rating: 3.8, revenue: 8000, status: '营业中' },
    { id: 2, name: '行无疆·北京1店', city: '北京', area: 300, seats: 60, staff: 15,
      health: 92, rating: 4.7, revenue: 9000, status: '营业中' },
    { id: 3, name: '行无疆·客村店', city: '广州', area: 180, seats: 40, staff: 8,
      health: 85, rating: 4.5, revenue: 0, status: '已关店' }
  ];
  GAME.state.money.cash = ${cashAmt};
  GAME.state.money.journal = [];
  var today = GAME.state.time.day;
  GAME.state.customers = {
    journey: { stores: { '1': { peakQueue: 24, peakDay: today } } },
    complaints: [
      { id: 'c1', storeId: 1, kind: '卫生', grade: 2, day: today - 3, handled: false },
      { id: 'c2', storeId: 1, kind: '差评', grade: 1, day: today - 1, handled: false },
      { id: 'c3', storeId: 1, kind: '差评', grade: 3, day: today - 5, handled: true },
      { id: 'c4', storeId: 3, kind: '食安', grade: 3, day: today, handled: false }
    ]
  };
  GAME.state.storeops = { roster: { byStore: { '1': { mode: 'lean', sinceDay: today - 5 } } } };
  if (!GAME.state.sim2) GAME.state.sim2 = {};
  GAME.state.sim2.emp3 = { staff: { '1': [
    { fatigue: 80, satisfaction: 45 }, { fatigue: 80, satisfaction: 45 } ] } };
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object') GAME.state.cross = {};
  GAME.state.cross.equipops = { stores: { '1': { health: 50 } } };`);
  return g;
}
function adv(g, n) { ev(g, `gDay += ${n}; GAME.state.time.day += ${n};`); }
function snap(g) {
  return J(g, `({ cash: GAME.state.money.cash,
    patrol326: (GAME.state.cross && GAME.state.cross.patrol326) || null })`);
}

test('开局零变化：看卡片与预检不落键不动账，来客系数恒 1', () => {
  const g = fresh();
  const before = snap(g);
  const v = J(g, 'patrolView()');
  expect(v.engaged).toBe(false);
  expect(v.stores.length).toBe(2); // 只摆营业门店
  expect(v.pending).toBeNull();
  expect(J(g, 'patrolPlan(1)')).toMatchObject({ ok: true, travelCost: 600, far: false });
  expect(J(g, 'patrolPlan(2)')).toMatchObject({ ok: true, travelCost: 1800, far: true });
  expect(ev(g, 'patrolTrafficFactor(1)')).toBe(1);
  expect(ev(g, 'patrolTrafficFactor(2)')).toBe(1);
  expect(J(g, 'patrolKpis()').length).toBe(4);
  const html = ev(g, 'patrolCardHTML()');
  expect(html).toContain('创始人巡店');
  expect(html).toContain('data-pt326-visit="1"');
  expect(html).toContain('亲赴巡店 · 差旅 ¥600');
  expect(html).toContain('台账眼下是空的');
  expect(snap(g)).toEqual(before);
  expect(ev(g, 'GAME.state.cross.patrol326')).toBeUndefined();
});

test('发现读真账：排队/口碑/卫生/设备/排班/投诉/疲劳心气逐项对上', () => {
  const g = fresh();
  const seen = J(g, 'patrolFindings(1)');
  const byKind = Object.fromEntries(seen.findings.map(f => [f.kind, f]));
  expect(Object.keys(byKind).sort()).toEqual(
    ['complaint', 'equip', 'fatigue', 'hygiene', 'morale', 'queue', 'rating', 'roster']);
  expect(byKind.queue.detail).toContain('排到 24 人');
  expect(byKind.queue.sev).toBe(2);
  expect(byKind.rating.detail).toContain('3.8 分');
  expect(byKind.rating.sev).toBe(3);
  expect(byKind.hygiene.detail).toContain('卫生只有 62 分');
  expect(byKind.equip.detail).toContain('只剩 50');
  expect(byKind.roster.detail).toContain('精简排班');
  // 未办投诉只数 2 单（已办的那单不算），最久拖 3 天
  expect(byKind.complaint.detail).toContain('2 单投诉');
  expect(byKind.complaint.detail).toContain('拖了 3 天');
  expect(byKind.fatigue.detail).toContain('疲劳约 80');
  expect(byKind.morale.detail).toContain('满意度平均只有约 45');
  expect(seen.sevTotal).toBe(15);
  expect(seen.fixCost).toBe(15000); // 逐项合计 15,400，封顶 15,000
  expect(seen.praiseCost).toBe(400); // 300 + 在岗 5 人 × 20
  // 好店挑不出毛病，不编问题
  const good = J(g, 'patrolFindings(2)');
  expect(good.findings).toEqual([]);
  expect(good.fixCost).toBe(0);
  expect(good.praiseCost).toBe(600);
  // 排队峰值过期不拿来算今天的账
  ev(g, 'GAME.state.customers.journey.stores["1"].peakDay -= 5;');
  expect(J(g, 'patrolFindings(1)').findings.some(f => f.kind === 'queue')).toBe(false);
});

test('出发真扣差旅、待处置挡下一趟，现场整改真扣销项、好处封顶衰减', () => {
  const g = fresh();
  const cash0 = cash(g);
  const r = J(g, 'patrolVisit(1, {})');
  expect(r.ok).toBe(true);
  expect(r.cost).toBe(600);
  expect(r.findings.length).toBe(8);
  expect(cash(g)).toBe(cash0 - 600);
  const v = J(g, 'patrolView()');
  expect(v.pending.storeName).toBe('行无疆·广州1店');
  expect(v.visits[0].dateTxt).toBe(ev(g, 'fmtDate(GAME.state.time.day)'));
  // 待处置时再出发拒绝零副作用
  const before = snap(g);
  const again = J(g, 'patrolVisit(2, {})');
  expect(again.ok).toBe(false);
  expect(again.msg).toContain('还没处置完');
  expect(snap(g)).toEqual(before);
  // 现场整改：真扣封顶价，问题销项
  const today = ev(g, 'GAME.state.time.day');
  const fix = J(g, "patrolDecide('fix', {})");
  expect(fix.ok).toBe(true);
  expect(fix.cost).toBe(15000);
  expect(cash(g)).toBe(cash0 - 600 - 15000);
  expect(J(g, 'patrolView()').pending).toBeNull();
  expect(J(g, 'patrolView()').visits[0].actionName).toBe('现场整改');
  // 好处只经一处出口：明天封顶 +2%，逐日衰减，7 天后归零，当天不追溯
  expect(ev(g, `patrolTrafficFactor(1, ${today})`)).toBe(1);
  expect(ev(g, `patrolTrafficFactor(1, ${today + 1})`)).toBe(1.02);
  expect(ev(g, `patrolTrafficFactor(1, ${today + 4})`)).toBe(1.0114);
  expect(ev(g, `patrolTrafficFactor(1, ${today + 8})`)).toBe(1);
  expect(ev(g, `patrolTrafficFactor(2, ${today + 1})`)).toBe(1); // 别家店不受影响
  // 重复处置拒绝零副作用
  const before2 = snap(g);
  expect(J(g, `patrolDecide('${r.visitId}', 'praise', {})`).ok).toBe(false);
  expect(snap(g)).toEqual(before2);
});

test('冷却防刷：两次巡店隔三天、同店隔两周，表彰团队真扣小额', () => {
  const g = fresh();
  expect(J(g, 'patrolVisit(1, {})').ok).toBe(true);
  expect(J(g, "patrolDecide('ignore', {})").ok).toBe(true);
  // 全局冷却内去别家也不行
  const before = snap(g);
  const blocked = J(g, 'patrolVisit(2, {})');
  expect(blocked.ok).toBe(false);
  expect(blocked.msg).toContain('之后再出发');
  expect(snap(g)).toEqual(before);
  adv(g, 3);
  // 全局冷却过了，同店还在两周间隔内
  const sameStore = J(g, 'patrolVisit(1, {})');
  expect(sameStore.ok).toBe(false);
  expect(sameStore.msg).toContain('刚去过');
  expect(snap(g).cash).toBe(before.cash);
  // 去北京店：外地差旅 1,800，好店无问题、整改办不了拒绝零副作用
  const cash0 = cash(g);
  const r = J(g, 'patrolVisit(2, {})');
  expect(r.ok).toBe(true);
  expect(r.cost).toBe(1800);
  expect(r.findings).toEqual([]);
  const before2 = snap(g);
  const noFix = J(g, "patrolDecide('fix', {})");
  expect(noFix.ok).toBe(false);
  expect(noFix.msg).toContain('没有要整改的');
  expect(snap(g)).toEqual(before2);
  // 表彰团队真扣 600，明天来客约多 1%，5 天衰减完
  const today = ev(g, 'GAME.state.time.day');
  const praise = J(g, "patrolDecide('praise', {})");
  expect(praise.ok).toBe(true);
  expect(praise.cost).toBe(600);
  expect(cash(g)).toBe(cash0 - 1800 - 600);
  expect(ev(g, `patrolTrafficFactor(2, ${today + 1})`)).toBe(1.01);
  expect(ev(g, `patrolTrafficFactor(2, ${today + 6})`)).toBe(1);
  // 同店两周到了可以再去
  adv(g, 11);
  expect(J(g, 'patrolPlan(1)').ok).toBe(true);
});

test('只看不办：不花钱、问题留存明说发酵，拖延同出口封顶下调', () => {
  const g = fresh();
  expect(J(g, 'patrolVisit(1, {})').ok).toBe(true);
  const cash0 = cash(g);
  const today = ev(g, 'GAME.state.time.day');
  const r = J(g, "patrolDecide('ignore', {})");
  expect(r.ok).toBe(true);
  expect(r.cost).toBe(0);
  expect(r.msg).toContain('可能发酵');
  expect(cash(g)).toBe(cash0);
  // 过两天才发酵，封顶少 1.5%，5 天衰减完
  expect(ev(g, `patrolTrafficFactor(1, ${today + 1})`)).toBe(1);
  expect(ev(g, `patrolTrafficFactor(1, ${today + 2})`)).toBe(0.985);
  expect(ev(g, `patrolTrafficFactor(1, ${today + 7})`)).toBe(1);
  const v = J(g, 'patrolView()');
  expect(v.stats.ignored).toBe(1);
  expect(v.visits[0].findings.length).toBe(8); // 问题留存在台账里
  // 好店只看不办没有拖延
  const g2 = fresh();
  expect(J(g2, 'patrolVisit(2, {})').ok).toBe(true);
  const r2 = J(g2, "patrolDecide('ignore', {})");
  expect(r2.ok).toBe(true);
  expect(r2.delta).toBe(0);
  expect(ev(g2, 'patrolTrafficFactor(2, GAME.state.time.day + 2)')).toBe(1);
});

test('现金不够与大额门被拦：一分不动、不落键；创始人确认后放行', () => {
  const g = fresh(500);
  const before = snap(g);
  const r = J(g, 'patrolVisit(1, {})');
  expect(r.ok).toBe(false);
  expect(r.reason).toBe('cash');
  expect(snap(g)).toEqual(before);
  expect(ev(g, 'GAME.state.cross.patrol326')).toBeUndefined();

  const g2 = fresh();
  ev(g2, `governanceMajorExecuteGate = function (kind, fee, opts) {
    return opts && opts.founderConfirmed ? null
      : { needFounderConfirm: true, founderMustDecide: true, blockedBy: ['founder'], reason: '这件大事须你亲手拍板' };
  };`);
  const before2 = snap(g2);
  const blocked = J(g2, 'patrolVisit(1, {})');
  expect(blocked.ok).toBe(false);
  expect(blocked.needFounderConfirm).toBe(true);
  expect(snap(g2)).toEqual(before2);
  expect(J(g2, 'patrolVisit(1, { founderConfirmed: true })').ok).toBe(true);
  expect(cash(g2)).toBe(900000 - 600);
  // 处置同样过大额门
  const before3 = snap(g2);
  expect(J(g2, "patrolDecide('fix', {})").needFounderConfirm).toBe(true);
  expect(snap(g2)).toEqual(before3);
  expect(J(g2, "patrolDecide('fix', { founderConfirmed: true })").ok).toBe(true);
  expect(cash(g2)).toBe(900000 - 600 - 15000);
});

test('坏输入拒绝零副作用：关店/坏店号/没待处置/乱处置', () => {
  const g = fresh();
  const before = snap(g);
  expect(J(g, 'patrolVisit(3, {})').ok).toBe(false); // 已关店
  expect(J(g, "patrolVisit('__proto__', {})").ok).toBe(false);
  expect(J(g, 'patrolVisit(999, {})').ok).toBe(false);
  expect(J(g, 'patrolVisit(null, {})').ok).toBe(false);
  expect(J(g, "patrolDecide('fix', {})").ok).toBe(false); // 没待处置
  expect(J(g, "patrolDecide('凑合办', {})").ok).toBe(false);
  expect(ev(g, "patrolTrafficFactor('__proto__')")).toBe(1);
  expect(ev(g, 'patrolTrafficFactor(999)')).toBe(1);
  expect(snap(g)).toEqual(before);
  expect(ev(g, 'GAME.state.cross.patrol326')).toBeUndefined();
  expect(ev(g, '({}).polluted')).toBeUndefined();
});

test('坏档清洗与旧档兼容：原型键/天文数/重复待处置/叠加余波收回界内', () => {
  const g = fresh();
  const today = ev(g, 'GAME.state.time.day');
  ev(g, `patrolRestore(JSON.parse('{"v":9,"seq":1e9,"lastPatrolDay":99999,' +
    '"lastByStore":{"__proto__":1,"1":${today}},' +
    '"visits":[' +
    '{"id":"a","storeId":1,"storeName":"广州1店","day":${today},"travelCost":1e12,"status":"pending",' +
    '"findings":[{"kind":"queue","label":"排队","detail":"x","sev":99,"fixCost":1e12},{"kind":"编造","sev":3}],"fixCost":1e12,"praiseCost":1e12},' +
    '{"id":"a","storeId":1,"day":${today},"status":"pending","findings":[]},' +
    '{"id":"b","storeId":2,"day":${today},"status":"pending","findings":[]}],' +
    '"effects":[' +
    '{"storeId":1,"startDay":${today + 1},"days":7,"delta":0.5,"kind":"fix"},' +
    '{"storeId":1,"startDay":${today + 2},"days":7,"delta":0.5,"kind":"praise"},' +
    '{"storeId":"__proto__","startDay":${today + 1},"days":7,"delta":0.5}],' +
    '"stats":{"visits":1e12},"log":"坏"}'));`);
  const st = J(g, 'GAME.state.cross.patrol326');
  expect(Object.keys(st.lastByStore)).toEqual(['1']);
  expect(st.visits.length).toBe(1); // 重复 id 与第二趟待处置都收掉
  expect(st.visits[0].findings.length).toBe(1); // 编造的问题种类收掉
  expect(st.visits[0].findings[0].sev).toBe(3);
  expect(st.visits[0].fixCost).toBe(3200); // v3.29：整改价按问题清单重算（排队严重 3200），不信坏档天文价
  expect(st.visits[0].praiseCost).toBe(1200);
  expect(st.effects.length).toBe(1); // 同店重叠只留一截，原型键收掉
  expect(ev(g, `patrolTrafficFactor(1, ${today + 1})`)).toBe(1.02); // 天文增益钳回封顶
  expect(ev(g, '({}).polluted')).toBeUndefined();
  ev(g, 'patrolRestore(undefined)'); // 旧档没有这一格
  expect(ev(g, 'GAME.state.cross.patrol326')).toBeUndefined();
  expect(J(g, 'patrolView()').engaged).toBe(false);
  expect(ev(g, 'patrolCardHTML()')).toContain('创始人巡店');
});

test('文案只写游戏世界的事：卡片摆清发现处置台账，不出现实现说法与裸天数', () => {
  const g = fresh();
  expect(J(g, 'patrolVisit(1, {})').ok).toBe(true);
  const html = ev(g, 'patrolCardHTML()');
  for (const bad of ['引擎', '模型', '状态机', 'LLM', '中台', '工作台皮肤', '模型口径', 'AI']) {
    expect(html).not.toContain(bad);
  }
  expect(html).not.toMatch(/第\s*\d+\s*天/);
  expect(html).toContain('正在行无疆·广州1店现场');
  expect(html).toContain('门口排队等太久');
  expect(html).toContain('data-pt326-decide="fix"');
  expect(html).toContain('现场整改 · 花 ¥15,000');
  expect(html).toContain('表彰团队 · 花 ¥400');
  expect(html).toContain('只看不办 · 不花钱');
  expect(html).toContain('可能发酵');
  expect(html).toContain('巡店台账');
  expect(html).toContain('aria-pressed="false"');
  expect(html).toContain('min-height:44px');
});
