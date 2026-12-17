/* twin v3.44 A组 · 街坊生活圈（pop-life-ops.js）：选一家店，
 * 周边居民一周节奏（工作日通勤午餐/周末家庭逛街/发薪日前
 * 后手头松紧/夜宵时段）读街坊画像与门口人流现账确定性派
 * 生，账缺明说暂缺、构成粗估明说，只看不落键；老板亲手办
 * 「社区便民日」真扣钱管 7 天、到期歇 7 天、同时至多 3
 * 家，闲店/停业店/账缺拒绝零副作用，大额走核对门；多招的
 * 客只经 popLife344TrafficFactor 一处补差额，与街坊/结伴/
 * 人流/试吃/路口招呼共用 0.94–1.06 总封顶，没办恒零开局
 * 零变化；坏档清洗（自报零成本白拿好处清掉）、Restore 防
 * 串档、文案只写游戏世界的事。 */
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
function fresh(cashAmt = 500000, mode = 'full') {
  const g = createGame();
  if (mode === 'full' || mode === 'before') {
    load(g, 'pop-ops.js');        // 街坊画像 popProfileOf
    load(g, 'pop-env-ops.js');    // 环境那截
    load(g, 'pop-social-ops.js'); // 结伴那截
    load(g, 'pop-flow-ops.js');   // 周边人流 popFlowOf
    load(g, 'pop-near-ops.js');   // 店门口街坊试吃 popNearTrafficClaim
    load(g, 'pop-route-ops.js');  // 路口招呼 popRoute342TrafficFactor
  } else if (mode === 'profile') {
    load(g, 'pop-ops.js');        // 只有画像，人流账不在场
  } else if (mode === 'noroute') {
    load(g, 'pop-ops.js');
    load(g, 'pop-flow-ops.js');
    load(g, 'pop-near-ops.js');
  }
  if (mode !== 'before') load(g, 'pop-life-ops.js');
  /* 第 214 天周四（2026年12月3日，等发薪手头偏紧）：陆家嘴
   * 写字楼、客村社区、下沙大学城、深圳店关着门、烘焙店生意
   * 淡、新店没营收、望京店、春熙路店。 */
  ev(g, `GAME.state.stores.list = [
    { id: 1, name: '行无疆·上海1店', city: '上海', zone: '陆家嘴', kind: '快餐', status: '营业中', seats: 60, staff: 14, revenue: 9000 },
    { id: 2, name: '行无疆·广州1店', city: '广州', zone: '客村', kind: '粤菜', status: '营业中', seats: 90, staff: 16, revenue: 8000 },
    { id: 3, name: '行无疆·杭州1店', city: '杭州', zone: '下沙大学城', kind: '火锅', status: '营业中', seats: 80, staff: 15, revenue: 7000 },
    { id: 4, name: '行无疆·深圳1店', city: '深圳', zone: '海岸城', kind: '粤菜', status: '停业', seats: 60, staff: 10, revenue: 0 },
    { id: 5, name: '行无疆·烘焙店', city: '杭州', zone: '西湖', kind: '烘焙', status: '营业中', seats: 30, staff: 6, revenue: 900 },
    { id: 6, name: '行无疆·新店', city: '广州', zone: '客村', kind: '粤菜', status: '营业中', seats: 50, staff: 10 },
    { id: 7, name: '行无疆·北京1店', city: '北京', zone: '望京', kind: '川湘菜', status: '营业中', seats: 70, staff: 13, revenue: 7500 },
    { id: 8, name: '行无疆·成都1店', city: '成都', zone: '春熙路', kind: '火锅', status: '营业中', seats: 70, staff: 12, revenue: 7200 }
  ];
  GAME.state.money.cash = ${cashAmt};`);
  put(g, 'confirm', () => true);
  return g;
}
function setDay(g, day) { ev(g, `GAME.state.time.day = ${day}; gDay = ${day};`); }
const snap = g => J(g, `({ cash: GAME.state.money.cash,
  poplife344: (GAME.state.cross && GAME.state.cross.poplife344) || null,
  poproute342: (GAME.state.cross && GAME.state.cross.poproute342) || null,
  popnear335: (GAME.state.cross && GAME.state.cross.popnear335) || null,
  popflow332: (GAME.state.cross && GAME.state.cross.popflow332) || null })`);

test('开局零变化：只看生活圈不落键不动账，增量恒 0、出口等于既有出口', () => {
  const g = fresh();
  const before = snap(g);
  const r = J(g, 'popLife344Of(2)');
  expect(r.storeName).toBe('行无疆·广州1店');
  const html = ev(g, 'popLife344CardHTML(2)');
  expect(html).toContain('街坊生活圈');
  expect(J(g, 'popLife344Tick()')).toEqual({ programsExpired: 0 });
  expect(ev(g, 'popLife344Bonus(2)')).toBe(0);
  expect(ev(g, 'popLife344TrafficFactor(2)')).toBe(ev(g, 'popRoute342TrafficFactor(2)'));
  expect(ev(g, 'popLife344TrafficFactor(2)')).toBe(1); // 都没动过恒 1
  expect(snap(g)).toEqual(before);
  expect(ev(g, 'GAME.state.cross.poplife344')).toBeUndefined();
});

test('四截节奏与这一周摆清：同店同日稳定，强弱跟着商圈走', () => {
  const g = fresh();
  const r = J(g, 'popLife344Of(2)');
  expect(J(g, 'popLife344Of(2)')).toEqual(r); // 同一天同一家店，每次一样
  expect(r.segments.map(s => s.name)).toEqual(
    ['工作日通勤午餐', '周末家庭逛街', '发薪日前后手头松紧', '夜宵时段']);
  for (const s of r.segments) {
    expect(s.strength).toBeGreaterThanOrEqual(2);
    expect(s.strength).toBeLessThanOrEqual(100);
    expect(['旺', '偏旺', '平稳', '清淡']).toContain(s.strengthName);
    expect(['▲', '●', '■', '○']).toContain(s.strengthMark); // 带字带形
    expect(s.note.length).toBeGreaterThan(0);
  }
  expect(r.week.length).toBe(7);
  expect(r.week.map(w => w.weekdayName)).toEqual(
    ['周一', '周二', '周三', '周四', '周五', '周六', '周日']);
  expect(r.week.filter(w => w.isToday).length).toBe(1);
  expect(r.week[3].isToday).toBe(true); // 第 214 天周四
  expect(r.dateTxt).toMatch(/^\d{4}年\d{1,2}月\d{1,2}日$/);
  expect(r.rough).toBe(false);
  expect(r.flowKnown).toBe(true);
  expect(r.sourceText).toContain('街坊画像');
  // 写字楼通勤午餐旺、社区周末家庭逛街旺、大学城夜宵旺
  const office = J(g, 'popLife344Of(1)');
  const campus = J(g, 'popLife344Of(3)');
  const seg = (x, id) => x.segments.find(s => s.id === id).strength;
  expect(seg(office, 'commute')).toBeGreaterThan(seg(r, 'commute'));
  expect(seg(r, 'weekend')).toBeGreaterThan(seg(office, 'weekend'));
  expect(seg(campus, 'night')).toBeGreaterThan(seg(r, 'night'));
  // 周末家庭逛街比工作日旺，写字楼周末通勤午餐塌下去
  const sat = J(g, 'popLife344Of(2, 216)');
  expect(sat.dayName).toBe('周末');
  expect(seg(sat, 'weekend')).toBeGreaterThan(seg(r, 'weekend'));
  expect(seg(J(g, 'popLife344Of(1, 216)'), 'commute'))
    .toBeLessThan(seg(office, 'commute'));
  // 关店/没这家店不摆假数
  expect(ev(g, 'popLife344Of(4)')).toBeNull();
  expect(ev(g, 'popLife344Of(99)')).toBeNull();
  expect(ev(g, 'popLife344Of({ id: 88, name: "假店", status: "营业中", revenue: 99999 })')).toBeNull();
});

test('发薪日前后手头松紧随日子走：等发薪紧、刚发薪松', () => {
  const g = fresh();
  const tight = J(g, 'popLife344Of(2, 214)');  // 12月3日，等发薪
  const loose = J(g, 'popLife344Of(2, 221)');  // 12月10日，刚发薪
  const steady = J(g, 'popLife344Of(2, 228)'); // 12月17日，平稳
  expect(tight.payday.phase).toBe('tight');
  expect(tight.payday.name).toContain('手头偏紧');
  expect(loose.payday.phase).toBe('loose');
  expect(loose.payday.name).toContain('手头松');
  expect(steady.payday.phase).toBe('steady');
  const paySeg = x => x.segments.find(s => s.id === 'payday').strength;
  expect(paySeg(loose)).toBeGreaterThan(paySeg(tight));
  // 这一周逐日都标了手头松紧
  for (const w of tight.week) expect(w.paydayName.length).toBeGreaterThan(0);
  expect(ev(g, 'popLife344CardHTML(2)')).toContain('等发薪，手头偏紧');
});

test('账缺明说暂缺、构成粗估明说：不编数，营收账缺拒绝零副作用', () => {
  // 画像与人流都不在场：构成粗估 + 人流账暂缺，照常摆、照常办
  const bare = fresh(500000, 'none');
  const r = J(bare, 'popLife344Of(2)');
  expect(r.rough).toBe(true);
  expect(r.flowKnown).toBe(false);
  expect(r.sourceText).toContain('构成粗估');
  expect(r.sourceText).toContain('人流账暂缺');
  expect(ev(bare, 'popLife344CardHTML(2)')).toContain('构成粗估');
  expect(ev(bare, 'popLife344Bonus(2)')).toBe(0);
  expect(ev(bare, 'popLife344TrafficFactor(2)')).toBe(1);
  expect(J(bare, 'popLife344Arrange(2, {})').ok).toBe(true);
  expect(ev(bare, 'popLife344TrafficFactor(2)'))
    .toBeCloseTo(1 + ev(bare, 'popLife344Bonus(2)'), 4);
  // 只有画像、人流账不在场：构成不粗估，时段强弱明说粗估
  const prof = fresh(500000, 'profile');
  const p = J(prof, 'popLife344Of(2)');
  expect(p.rough).toBe(false);
  expect(p.flowKnown).toBe(false);
  expect(p.sourceText).toContain('人流账暂缺');
  // 营收账暂缺的店：明说暂缺，便民日拒绝零副作用
  const g = fresh();
  const noRev = J(g, 'popLife344Of(6)');
  expect(noRev.revenueKnown).toBe(false);
  expect(noRev.revenue).toBeNull();
  const q = J(g, 'popLife344Quote(6)');
  expect(q.can).toBe(false);
  expect(q.reason).toContain('营收账暂缺');
  const before = snap(g);
  expect(J(g, 'popLife344Arrange(6, {})').ok).toBe(false);
  expect(snap(g)).toEqual(before);
  expect(ev(g, 'GAME.state.cross.poplife344')).toBeUndefined();
});

test('亲手办社区便民日真扣钱管 7 天：增量至多多 0.7 个百分点', () => {
  const g = fresh();
  const q = J(g, 'popLife344Quote(2)');
  expect(q.can).toBe(true);
  expect(q.cost).toBe(960); // 底子 600 + 90 座 × 4
  expect(q.days).toBe(7);
  expect(q.trafficGainPct).toBeGreaterThan(0);
  expect(q.trafficGainPct).toBeLessThanOrEqual(0.7);
  const cash0 = cash(g);
  const r = J(g, 'popLife344Arrange(2, {})');
  expect(r.ok).toBe(true);
  expect(cash(g)).toBe(cash0 - 960); // 真扣一次
  expect(r.msg).toContain('社区便民日');
  expect(r.msg).toContain('平价套餐');
  expect(r.msg).toMatch(/\d{4}年\d{1,2}月\d{1,2}日/);
  const bonus = ev(g, 'popLife344Bonus(2)');
  expect(bonus).toBeGreaterThan(0);
  expect(bonus).toBeLessThanOrEqual(0.007);
  expect(ev(g, 'popLife344TrafficFactor(2)')).toBeCloseTo(1 + bonus, 4);
  setDay(g, 220); // 管 214–220，最后一天还在
  expect(ev(g, 'popLife344Bonus(2)')).toBeGreaterThan(0);
  setDay(g, 221); // 到期增量恒 0，出口回既有出口
  expect(ev(g, 'popLife344Bonus(2)')).toBe(0);
  expect(ev(g, 'popLife344TrafficFactor(2)')).toBe(ev(g, 'popRoute342TrafficFactor(2)'));
  expect(J(g, 'popLife344Tick()')).toEqual({ programsExpired: 1 });
  expect(J(g, 'popLife344Tick()')).toEqual({ programsExpired: 0 }); // 只记一次
});

test('拒绝零副作用：停业店/闲店/没人手/假店/重复办都不动账不落键', () => {
  const g = fresh();
  ev(g, 'GAME.state.stores.list[7].staff = 0;'); // 成都店没人手
  const before = snap(g);
  expect(J(g, 'popLife344Arrange(4, {})').ok).toBe(false);  // 停业
  expect(J(g, 'popLife344Quote(4)').reason).toContain('闲店');
  expect(J(g, 'popLife344Arrange(5, {})').ok).toBe(false);  // 生意淡的闲店
  expect(J(g, 'popLife344Quote(5)').reason).toContain('生意淡');
  expect(J(g, 'popLife344Arrange(8, {})').ok).toBe(false);  // 没人手
  expect(J(g, 'popLife344Quote(8)').reason).toContain('没人手');
  expect(J(g, 'popLife344Arrange(99, {})').ok).toBe(false); // 没这家店
  expect(J(g, "popLife344Arrange('__proto__', {})").ok).toBe(false);
  expect(J(g, "popLife344Arrange({ id: 88, name: '假店', status: '营业中', revenue: 99999 }, {})").ok).toBe(false);
  expect(snap(g)).toEqual(before);
  expect(ev(g, 'GAME.state.cross.poplife344')).toBeUndefined();
  expect(ev(g, '({}).polluted')).toBeUndefined();
  // 正办着重复办拒绝
  expect(J(g, 'popLife344Arrange(2, {})').ok).toBe(true);
  const after = snap(g);
  const again = J(g, 'popLife344Arrange(2, {})');
  expect(again.ok).toBe(false);
  expect(again.msg).toContain('正办着社区便民日');
  expect(snap(g)).toEqual(after);
});

test('现金不够拒绝零副作用：不落键', () => {
  const g = fresh(500);
  const before = snap(g);
  const r = J(g, 'popLife344Arrange(2, {})');
  expect(r.ok).toBe(false);
  expect(r.reason).toBe('cash');
  expect(r.msg).toContain('一分没动');
  expect(snap(g)).toEqual(before);
  expect(ev(g, 'GAME.state.cross.poplife344')).toBeUndefined();
});

test('同时至多 3 家：第四家够格也先等着，拒绝零副作用', () => {
  const g = fresh();
  expect(J(g, 'popLife344Arrange(1, {})').ok).toBe(true);
  expect(J(g, 'popLife344Arrange(2, {})').ok).toBe(true);
  expect(J(g, 'popLife344Arrange(3, {})').ok).toBe(true);
  const q = J(g, 'popLife344Quote(7)');
  expect(q.can).toBe(false);
  expect(q.reason).toContain('3 家店');
  expect(q.runningCount).toBe(3);
  const before = snap(g);
  expect(J(g, 'popLife344Arrange(7, {})').ok).toBe(false);
  expect(snap(g)).toEqual(before);
});

test('大额核对门：没确认一分不动，确认后才真扣钱', () => {
  const g = fresh();
  put(g, 'governanceMajorExecuteGate', (kind, fee, opts) =>
    (opts && opts.founderConfirmed) ? null
      : { needFounderConfirm: true, reason: '这件大事须你亲手拍板' });
  const before = snap(g);
  const blocked = J(g, 'popLife344Arrange(2, {})');
  expect(blocked.ok).toBe(false);
  expect(blocked.reason).toBe('gate');
  expect(blocked.needFounderConfirm).toBe(true);
  expect(snap(g)).toEqual(before);
  const cash0 = cash(g);
  expect(J(g, 'popLife344Arrange(2, { founderConfirmed: true })').ok).toBe(true);
  expect(cash(g)).toBeLessThan(cash0);
});

test('封顶差额不双计：既有几截已占满时便民日一分不加，只补到 1.06', () => {
  const g = fresh();
  expect(J(g, 'popLife344Arrange(2, {})').ok).toBe(true);
  const bonus = ev(g, 'popLife344Bonus(2)');
  expect(bonus).toBeGreaterThan(0.003);
  // 街坊/结伴/人流/试吃/路口招呼已顶到 1.06：便民日一分不加
  ev(g, 'popRoute342TrafficFactor = function () { return 1.06; };');
  expect(ev(g, 'popLife344TrafficFactor(2)')).toBe(1.06);
  // 已占 1.055：只补差额到 1.06，不把整截 bonus 叠上去
  ev(g, 'popRoute342TrafficFactor = function () { return 1.055; };');
  expect(ev(g, 'popLife344TrafficFactor(2)')).toBe(1.06);
  expect(ev(g, 'popLife344TrafficFactor(2)')).toBeLessThan(1.055 + bonus);
  // 已占 1.02：整截补得进去
  ev(g, 'popRoute342TrafficFactor = function () { return 1.02; };');
  expect(ev(g, 'popLife344TrafficFactor(2)')).toBeCloseTo(1.02 + bonus, 4);
  // 既有几截压到下限 0.94：便民日照样只补自己那一截
  ev(g, 'popRoute342TrafficFactor = function () { return 0.94; };');
  expect(ev(g, 'popLife344TrafficFactor(2)')).toBeCloseTo(0.94 + bonus, 4);
});

test('没办时既有出口逐位不变：本文件拼入前后同一数字', () => {
  const g = fresh(500000, 'before'); // 还没拼入本文件（画像/人流/试吃/路口招呼都在）
  // 先让既有几截动起来：试吃 + 路口招呼
  expect(J(g, "popNearDo(2, 'tasting', {})").ok).toBe(true);
  expect(J(g, 'popRoute342Do(2, {})').ok).toBe(true);
  const baseBefore = ev(g, 'popRoute342TrafficFactor(2)');
  expect(baseBefore).toBeGreaterThan(1);
  load(g, 'pop-life-ops.js'); // 拼入但没办便民日
  expect(ev(g, 'popLife344Bonus(2)')).toBe(0);
  expect(ev(g, 'popLife344TrafficFactor(2)')).toBe(baseBefore);
  J(g, 'popLife344Of(2)');
  ev(g, 'popLife344CardHTML(2)'); // 看也不落键、不动既有出口
  expect(ev(g, 'GAME.state.cross.poplife344')).toBeUndefined();
  expect(ev(g, 'popRoute342TrafficFactor(2)')).toBe(baseBefore);
  expect(ev(g, 'popLife344TrafficFactor(2)')).toBe(baseBefore);
  // 办了便民日也只在既有出口上补差额、守总封顶
  expect(J(g, 'popLife344Arrange(2, {})').ok).toBe(true);
  const merged = ev(g, 'popLife344TrafficFactor(2)');
  expect(merged).toBeGreaterThanOrEqual(baseBefore);
  expect(merged).toBeLessThanOrEqual(1.06);
  expect(merged).toBeCloseTo(Math.min(1.06, baseBefore + ev(g, 'popLife344Bonus(2)')), 4);
});

test('路口招呼不在场时退级合算：人流/试吃那几截照样只补差额', () => {
  const g = fresh(500000, 'noroute');
  expect(J(g, "popNearDo(2, 'tasting', {})").ok).toBe(true);
  const base = ev(g, 'Math.min(1.06, popFlowCombinedTrafficFactor(2) + popNearTrafficClaim(2))');
  expect(ev(g, 'popLife344TrafficFactor(2)')).toBeCloseTo(base, 4); // 没办等于退级合算
  expect(J(g, 'popLife344Arrange(2, {})').ok).toBe(true);
  const merged = ev(g, 'popLife344TrafficFactor(2)');
  expect(merged).toBeLessThanOrEqual(1.06);
  expect(merged).toBeCloseTo(Math.min(1.06, base + ev(g, 'popLife344Bonus(2)')), 4);
});

test('冷却防刷：办完歇 7 天，歇着时拒绝零副作用，歇够再办', () => {
  const g = fresh();
  expect(J(g, 'popLife344Arrange(2, {})').ok).toBe(true); // 管 214–220，歇到 227
  setDay(g, 221);
  const resting = J(g, 'popLife344Quote(2)');
  expect(resting.can).toBe(false);
  expect(resting.cooling).toBe(true);
  expect(resting.reason).toContain('歇一歇');
  const before = snap(g);
  expect(J(g, 'popLife344Arrange(2, {})').ok).toBe(false);
  expect(snap(g)).toEqual(before);
  setDay(g, 227);
  expect(J(g, 'popLife344Quote(2)').can).toBe(false); // 还在歇
  setDay(g, 228);
  expect(J(g, 'popLife344Quote(2)').can).toBe(true); // 歇够了
  expect(J(g, 'popLife344Arrange(2, {})').ok).toBe(true);
});

test('坏档清洗与旧档兼容：自报零成本/原型键/天文数/过期复活都清掉', () => {
  const g = fresh();
  ev(g, `popLife344Restore(JSON.parse('{"v":9,"seq":1e9,"__proto__":{"polluted":1},"evil":1,' +
    '"programs":{' +
    '"1":{"startDay":214,"untilDay":999,"cost":0,"fit":1},' +
    '"2":{"startDay":214,"untilDay":999,"cost":99999,"fit":9},' +
    '"3":{"startDay":300,"untilDay":306,"cost":5000,"fit":0.9},' +
    '"7":{"startDay":214,"untilDay":220,"cost":5000,"fit":0.9},' +
    '"8":{"startDay":214,"untilDay":220,"cost":5000,"fit":0.9},' +
    '"88":{"startDay":214,"untilDay":220,"cost":5000,"fit":0.9},' +
    '"__proto__":{"startDay":214,"untilDay":220,"cost":5000,"fit":0.9}},' +
    '"stats":{"launches":1e9,"costTotal":1e12},"log":"坏"}'));`);
  const st = J(g, 'GAME.state.cross.poplife344');
  expect(st.evil).toBeUndefined();
  expect(st.programs['3']).toBeUndefined();  // 还没办的日子记着在办，不认
  expect(st.programs['88']).toBeUndefined(); // 假店不留
  const running = Object.values(st.programs)
    .filter(p => p.untilDay >= 214).length;
  expect(running).toBeLessThanOrEqual(3);    // 同时在办至多 3 家
  expect(st.programs['2'].untilDay).toBe(220); // 管 7 天写死，不随坏档拉长
  expect(st.programs['2'].fit).toBeLessThanOrEqual(1);
  expect(ev(g, 'popLife344Bonus(1)')).toBe(0); // 没真花过钱一分好处没有
  expect(ev(g, 'popLife344Bonus(2)')).toBeLessThanOrEqual(0.007);
  expect(ev(g, 'popLife344TrafficFactor(2)')).toBeLessThanOrEqual(1.06);
  expect(ev(g, '({}).polluted')).toBeUndefined();
  ev(g, 'popLife344Restore(undefined)'); // 旧档没有这一格
  expect(ev(g, 'GAME.state.cross.poplife344')).toBeUndefined();
  expect(ev(g, 'popLife344CardHTML(2)')).toContain('街坊生活圈');
  expect(ev(g, 'popLife344Bonus(2)')).toBe(0);
});

test('Restore 防串档：以存档为准覆盖，上一局的轮次不带进这一局', () => {
  const g = fresh();
  expect(J(g, 'popLife344Arrange(2, {})').ok).toBe(true);
  expect(ev(g, 'popLife344Bonus(2)')).toBeGreaterThan(0);
  // 读另一局的档：只有上海店在办，广州店那轮不许串过来
  ev(g, `popLife344Restore({ v: 1, seq: 5, engagedDay: 214,
    programs: { '1': { startDay: 214, untilDay: 220, cost: 840, fit: 0.5, expiredNotified: 0 } },
    stats: { launches: 1, costTotal: 840 }, log: [] });`);
  expect(ev(g, 'popLife344Bonus(2)')).toBe(0);
  expect(ev(g, 'popLife344Bonus(1)')).toBeGreaterThan(0);
  expect(J(g, 'popLife344View(2)').life.running).toBe(false);
  // 旧档无键：残留清掉，增量恒 0
  ev(g, 'popLife344Restore(undefined);');
  expect(ev(g, 'GAME.state.cross.poplife344')).toBeUndefined();
  expect(ev(g, 'popLife344Bonus(1)')).toBe(0);
  expect(ev(g, 'popLife344TrafficFactor(1)')).toBe(1);
});

test('运营卡文案：四截摆清、按钮够大、日期年月日、状态带字带形', () => {
  const g = fresh();
  const html = ev(g, 'popLife344CardHTML(2)');
  for (const bad of ['引擎', '模型', '状态机', 'LLM', '中台', '工作台皮肤', '模型口径', '系数', '封顶', '出口', 'AI']) {
    expect(html).not.toContain(bad);
  }
  expect(html).not.toMatch(/第\d+天/);
  for (const word of ['街坊生活圈', '工作日通勤午餐', '周末家庭逛街', '发薪日前后手头松紧',
    '夜宵时段', '社区便民日', '这一周逐日看', '手头偏紧', '还没办社区便民日']) {
    expect(html).toContain(word);
  }
  expect(html).toContain('min-height:44px');
  expect(html).toContain('data-poplife344-store');
  expect(html).toContain('data-poplife344-do');
  expect(html).toMatch(/\d{4}年\d{1,2}月\d{1,2}日/);
  expect(html).toContain('行无疆·广州1店');
  expect(html).toContain('○'); // 还没办带形
  expect(html).toContain('▲'); // 手头偏紧/最旺带形，不只靠颜色
  // 办上之后卡上带 ● 正办着
  expect(J(g, 'popLife344Arrange(2, {})').ok).toBe(true);
  const running = ev(g, 'popLife344CardHTML(2)');
  expect(running).toContain('● 正办着社区便民日');
  // 没有营业店时明说
  ev(g, 'GAME.state.stores.list.forEach(s => { s.status = "停业"; });');
  expect(ev(g, 'popLife344CardHTML()')).toContain('没有营业中的门店');
});
