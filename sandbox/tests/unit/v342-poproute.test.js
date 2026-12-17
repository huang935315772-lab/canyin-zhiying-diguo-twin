/* twin v3.42 B组 · 街坊出行路线（pop-route-ops.js）：选一家店，
 * 三条主要来路按人流来法构成派生（人流强弱/四时段哪段人多/
 * 最堵的一段，确定性同日同数，天气读得到才影响并明说，读不
 * 到明说暂缺）；老板亲手办「路口招呼」真扣钱管 7 天、到期歇
 * 3 天、同时至多 3 家，拒绝零副作用；增量只经
 * popRoute342TrafficFactor 一处出口，与街坊/结伴/人流/试吃
 * 共用 0.94–1.06 总封顶只补差额，没办恒零开局零变化。 */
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
function fresh(cashAmt = 500000, withBooks = true) {
  const g = createGame();
  if (withBooks) {
    load(g, 'pop-ops.js');      // 街坊画像 popProfileOf
    load(g, 'pop-flow-ops.js'); // 周边人流来法/时段 popFlowOf
    load(g, 'pop-near-ops.js'); // 店门口街坊试吃 popNearTrafficClaim
  }
  load(g, 'pop-route-ops.js');
  /* 第 214 天周四：陆家嘴写字楼、客村社区、下沙大学城、望京、
   * 深圳店关着门、杭州店没人手。 */
  ev(g, `GAME.state.stores.list = [
    { id: 1, name: '行无疆·上海1店', city: '上海', zone: '陆家嘴', kind: '快餐', status: '营业中', seats: 60, staff: 14, revenue: 9000 },
    { id: 2, name: '行无疆·广州1店', city: '广州', zone: '客村', kind: '粤菜', status: '营业中', seats: 90, staff: 16, revenue: 8000 },
    { id: 3, name: '行无疆·杭州1店', city: '杭州', zone: '下沙大学城', kind: '火锅', status: '营业中', seats: 80, staff: 15, revenue: 7000 },
    { id: 4, name: '行无疆·深圳1店', city: '深圳', zone: '海岸城', kind: '粤菜', status: '已关店', seats: 60, staff: 10, revenue: 0 },
    { id: 5, name: '行无疆·北京1店', city: '北京', zone: '望京', kind: '川湘菜', status: '营业中', seats: 70, staff: 13, revenue: 7500 },
    { id: 6, name: '行无疆·成都1店', city: '成都', zone: '春熙路', kind: '火锅', status: '营业中', seats: 70, staff: 0, revenue: 0 }
  ];
  GAME.state.money.cash = ${cashAmt};`);
  return g;
}
function adv(g, n) { ev(g, `gDay += ${n};`); }
function snap(g) {
  return J(g, `({ cash: GAME.state.money.cash,
    poproute342: (GAME.state.cross && GAME.state.cross.poproute342) || null })`);
}

test('三条主要来路摆清：强弱、时段、最堵一段，同店同日稳定', () => {
  const g = fresh();
  const r = J(g, 'popRoute342Of(1)');
  expect(J(g, 'popRoute342Of(1)')).toEqual(r); // 同一天同一家店，每次一样
  expect(r.routes.length).toBe(3);
  expect(r.fromFlow).toBe(true); // 读人流账的来法构成
  expect(r.rough).toBe(false);
  const shares = r.routes.map(x => x.share);
  expect(shares).toEqual(shares.slice().sort((a, b) => b - a)); // 人多的排前面
  expect(Object.values(r.modeShares).reduce((a, x) => a + x, 0)).toBeCloseTo(1, 3);
  for (const x of r.routes) {
    expect(['metro', 'bus', 'walk', 'ride', 'car']).toContain(x.id);
    expect(x.name.length).toBeGreaterThan(0);
    expect(x.share).toBeGreaterThan(0);
    expect(['人最多', '人多', '人不少', '人较少']).toContain(x.strengthName);
    expect(x.slots.map(s => s.name)).toEqual(['早高峰', '午市', '晚高峰', '夜宵']);
    expect(x.slots.reduce((a, s) => a + s.share, 0)).toBeCloseTo(1, 3);
    expect(x.peakSlotName).toBe(x.slots.slice().sort((a, b) => b.share - a.share)[0].name);
    expect(x.jamSegment.length).toBeGreaterThan(0);
    expect(x.congestion).toBeGreaterThanOrEqual(5);
    expect(x.congestion).toBeLessThanOrEqual(98);
    expect(['很堵', '偏堵', '平稳', '通畅']).toContain(x.congestionName);
  }
  // 最堵的一段就是三条路里拥堵最高的那段；招呼摆人多又堵的那条
  const jam = r.routes.slice().sort((a, b) => b.congestion - a.congestion)[0];
  expect(r.bottleneckRoute).toBe(jam.id);
  expect(r.bottleneckSegment).toBe(jam.jamSegment);
  expect(r.routes.filter(x => x.isTarget).length).toBe(1);
  expect(r.targetRouteName).toBe(r.routes.find(x => x.isTarget).name);
  expect(r.dateTxt).toMatch(/\d{4}年\d{1,2}月\d{1,2}日/);
});

test('来路跟着商圈走：写字楼地铁公交多、社区步行多', () => {
  const g = fresh();
  const office = J(g, 'popRoute342Of(1)');
  const home = J(g, 'popRoute342Of(2)');
  const transit = r => r.modeShares.metro + r.modeShares.bus;
  expect(transit(office)).toBeGreaterThan(transit(home));
  expect(home.modeShares.walk + home.modeShares.ride)
    .toBeGreaterThan(office.modeShares.walk + office.modeShares.ride);
  // 周末早高峰散了：四时段占比跟着日子走
  const thu = J(g, 'popRoute342Of(1, 214)');
  const sat = J(g, 'popRoute342Of(1, 216)');
  expect(sat.dayName).toBe('周末');
  expect(sat.periodShares.morning).toBeLessThan(thu.periodShares.morning);
});

test('天气读得到才影响并明说，读不到明说暂缺不编', () => {
  const g = fresh();
  const dry = J(g, 'popRoute342Of(1)');
  expect(dry.weather).toBe(''); // 天气账不在场
  expect(dry.weatherNote).toContain('天气账暂缺');
  expect(ev(g, 'popRoute342CardHTML(1)')).toContain('天气账暂缺');
  ev(g, `DynCity = { wxForecast: function () { return 'rain'; } };`);
  const wet = J(g, 'popRoute342Of(1)');
  expect(wet.weather).toBe('rain');
  expect(wet.weatherNote).toContain('下雨');
  expect(wet.weatherNote).toContain('更堵');
  for (const x of wet.routes) {
    const before = dry.routes.find(y => y.id === x.id);
    if (before) expect(x.congestion).toBeGreaterThan(before.congestion);
  }
  ev(g, `DynCity = { wxForecast: function () { return 'hail-unknown'; } };`);
  expect(J(g, 'popRoute342Of(1)').weather).toBe(''); // 不认识的样子按暂缺
});

test('人流与画像都不在场明说粗估：只拼本文件也能摆路线', () => {
  const g = fresh(500000, false);
  const r = J(g, 'popRoute342Of(3)');
  expect(r.rough).toBe(true);
  expect(r.routes.length).toBe(3);
  expect(ev(g, 'popRoute342CardHTML(3)')).toContain('来路构成粗估');
  expect(ev(g, 'popRoute342TrafficClaim(3)')).toBe(0);
  expect(ev(g, 'popRoute342TrafficFactor(3)')).toBe(1);
});

test('开局零变化：只看不落键不动账，增量恒零', () => {
  const g = fresh();
  const before = snap(g);
  J(g, 'popRoute342Of(1)');
  J(g, 'popRoute342Quote(1)');
  J(g, 'popRoute342View(2)');
  ev(g, 'popRoute342CardHTML(2)');
  ev(g, 'popRoute342Kpis()');
  ev(g, 'popRoute342Effect()');
  expect(ev(g, 'popRoute342TrafficClaim(1)')).toBe(0);
  expect(ev(g, 'popRoute342TrafficClaim(4)')).toBe(0); // 关店恒零
  expect(ev(g, 'popRoute342TrafficClaim("__proto__")')).toBe(0);
  expect(ev(g, 'popRoute342TrafficFactor(4)')).toBe(1);
  expect(J(g, 'popRoute342Of(4)')).toBeNull();
  expect(J(g, 'popRoute342Of(99)')).toBeNull();
  expect(J(g, 'popRoute342Of({ id: 99, status: "营业中" })')).toBeNull(); // 假店对象不认
  expect(snap(g)).toEqual(before);
  expect(ev(g, 'GAME.state.cross.poproute342')).toBeUndefined();
});

test('报价摆清：哪条路、哪段路口、花多少、管到哪天、约多招多少', () => {
  const g = fresh();
  const q = J(g, 'popRoute342Quote(1)');
  const r = J(g, 'popRoute342Of(1)');
  expect(q.ok).toBe(true);
  expect(q.can).toBe(true);
  expect(q.route).toBe(r.targetRoute);
  expect(q.segment).toBe(r.targetSegment);
  expect(q.cost).toBe(440); // 320 + 60 座 × 2
  expect(q.days).toBe(7);
  expect(q.untilDay).toBe(220);
  expect(q.untilTxt).toMatch(/\d{4}年\d{1,2}月\d{1,2}日/);
  expect(q.trafficGainPct).toBeGreaterThan(0);
  expect(q.trafficGainPct).toBeLessThanOrEqual(0.6);
  expect(J(g, 'popRoute342Quote(99)').ok).toBe(false);
  expect(J(g, 'popRoute342Quote(4)').can).toBe(false); // 闲店
  expect(J(g, 'popRoute342Quote(6)').can).toBe(false); // 没人手可派
});

test('亲手办路口招呼：真扣钱管七天，增量至多零点六个百分点', () => {
  const g = fresh();
  const r = J(g, 'popRoute342Do(1)');
  expect(r.ok).toBe(true);
  expect(r.cost).toBe(440);
  expect(cash(g)).toBe(500000 - 440); // 只扣一次
  expect(r.untilDay).toBe(220);
  expect(ev(g, 'GAME.state.cross.poproute342.seq')).toBe(1); // 同日指纹随序号变
  for (let d = 214; d <= 220; d++) {
    const claim = ev(g, `popRoute342TrafficClaim(1, ${d})`);
    expect(claim).toBeGreaterThan(0);
    expect(claim).toBeLessThanOrEqual(0.006);
  }
  expect(ev(g, 'popRoute342TrafficClaim(1, 221)')).toBe(0); // 到期回落
  expect(ev(g, 'popRoute342TrafficClaim(2)')).toBe(0);      // 没办的店恒零
  const route = J(g, 'popRoute342Of(1)');
  expect(route.running).toBe(true);
  expect(route.prog.routeName).toBe(r.routeName);
  expect(r.msg).toContain('至多多 6%');
  expect(r.msg).not.toMatch(/第\d+天/);
});

test('单一出口只补差额：与街坊结伴人流试吃共用总封顶', () => {
  const g = fresh();
  expect(J(g, 'popRoute342Do(1)').ok).toBe(true);
  const claim = ev(g, 'popRoute342TrafficClaim(1)');
  expect(claim).toBeGreaterThan(0);
  // 既有出口已顶满时一分不加（同一批客人只算一遍）
  ev(g, 'popFlowCombinedTrafficFactor = function () { return 1.06; };');
  ev(g, 'popNearTrafficClaim = function () { return 0.008; };');
  expect(ev(g, 'popRoute342TrafficFactor(1)')).toBe(1.06);
  // 既有出口在 1、试吃多 0.8 个百分点时，只再补路口招呼这一截
  ev(g, 'popFlowCombinedTrafficFactor = function () { return 1; };');
  expect(ev(g, 'popRoute342TrafficFactor(1)')).toBeCloseTo(1 + 0.008 + claim, 4);
  expect(ev(g, 'popRoute342TrafficFactor(1)')).toBeLessThanOrEqual(1.06);
  // 既有出口跌破下限也压回 0.94
  ev(g, 'popFlowCombinedTrafficFactor = function () { return 0.90; };');
  ev(g, 'popNearTrafficClaim = function () { return 0; };');
  expect(ev(g, 'popRoute342TrafficFactor(2)')).toBe(0.94); // 没办的店同样压回下限
  // 没办路口招呼时等于既有出口加试吃那截，与接线前一致
  ev(g, 'popFlowCombinedTrafficFactor = function () { return 1.02; };');
  ev(g, 'popNearTrafficClaim = function () { return 0.005; };');
  expect(ev(g, 'popRoute342TrafficFactor(2)')).toBeCloseTo(1.025, 4);
});

test('防重复与冷却：正办着拒绝，到期歇三天再办', () => {
  const g = fresh();
  expect(J(g, 'popRoute342Do(1)').ok).toBe(true);
  const after = snap(g);
  const again = J(g, 'popRoute342Do(1)');
  expect(again.ok).toBe(false);
  expect(again.msg).toContain('别重复花钱');
  expect(snap(g)).toEqual(after);
  adv(g, 7); // 221，已到期，歇着
  expect(J(g, 'popRoute342Tick()')).toEqual({ programsExpired: 1 });
  expect(J(g, 'popRoute342Tick()')).toEqual({ programsExpired: 0 }); // 不重复记
  const cooling = J(g, 'popRoute342Do(1)');
  expect(cooling.ok).toBe(false);
  expect(cooling.msg).toContain('歇一歇');
  adv(g, 2); // 223，歇的第三天
  expect(J(g, 'popRoute342Do(1)').ok).toBe(false);
  adv(g, 1); // 224，歇满可再办
  const next = J(g, 'popRoute342Do(1)');
  expect(next.ok).toBe(true);
  expect(next.untilDay).toBe(230);
  expect(cash(g)).toBe(500000 - 440 - next.cost);
  const v = J(g, 'popRoute342View(1)');
  expect(v.log.some(x => x.text.includes('路口招呼到期了'))).toBe(true);
});

test('同时至多三家：第四家拒绝且零副作用', () => {
  const g = fresh();
  for (const id of [1, 2, 3]) expect(J(g, `popRoute342Do(${id})`).ok).toBe(true);
  expect(J(g, 'popRoute342View()').runningCount).toBe(3);
  const before = snap(g);
  const fourth = J(g, 'popRoute342Do(5)');
  expect(fourth.ok).toBe(false);
  expect(fourth.msg).toContain('已有 3 家');
  expect(snap(g)).toEqual(before);
});

test('拒绝零副作用：闲店/没人手/没这家店/现金不够/大额门没确认', () => {
  const g = fresh();
  const before = snap(g);
  expect(J(g, 'popRoute342Do(4)').ok).toBe(false);  // 已关店
  expect(J(g, 'popRoute342Do(6)').ok).toBe(false);  // 没人手
  expect(J(g, 'popRoute342Do(99)').ok).toBe(false);
  expect(J(g, 'popRoute342Do("__proto__")').ok).toBe(false);
  expect(snap(g)).toEqual(before);
  expect(ev(g, 'GAME.state.cross.poproute342')).toBeUndefined();

  const poor = fresh(100);
  const poorBefore = snap(poor);
  const r = J(poor, 'popRoute342Do(1)');
  expect(r.ok).toBe(false);
  expect(r.reason).toBe('cash');
  expect(snap(poor)).toEqual(poorBefore);
  expect(ev(poor, 'GAME.state.cross.poproute342')).toBeUndefined();

  const gated = fresh();
  ev(gated, `governanceMajorExecuteGate = function () {
    return { needFounderConfirm: true, reason: '这件大事须你亲手拍板' }; };`);
  const gatedBefore = snap(gated);
  const gr = J(gated, 'popRoute342Do(1)');
  expect(gr.ok).toBe(false);
  expect(gr.needFounderConfirm).toBe(true);
  expect(snap(gated)).toEqual(gatedBefore);
  expect(ev(gated, 'GAME.state.cross.poproute342')).toBeUndefined();
});

test('坏档清洗与旧档兼容：假店/原型键/天文数/没花钱不白拿好处', () => {
  const g = fresh();
  ev(g, `popRoute342Restore(JSON.parse('{"v":9,"seq":1e9,"programs":{' +
    '"1":{"route":"metro","startDay":214,"untilDay":99999,"cost":1e9,"fit":9},' +
    '"2":{"route":"walk","startDay":214,"untilDay":220,"cost":0,"fit":1},' +
    '"3":{"route":"teleport","startDay":214,"untilDay":220,"cost":9999},' +
    '"5":{"route":"car","startDay":9999,"untilDay":10005,"cost":9999},' +
    '"99":{"route":"metro","startDay":214,"untilDay":220,"cost":9999},' +
    '"__proto__":{"route":"metro","startDay":214,"untilDay":220,"cost":9999}},' +
    '"stats":{"launches":1e9,"costTotal":1e12},"log":"坏","junk":1}'));`);
  const st = J(g, 'GAME.state.cross.poproute342');
  expect(Object.keys(st.programs).sort()).toEqual(['1', '2']); // 假店/假来路/未来轮次/原型键全丢
  expect(st.programs['1'].untilDay).toBe(220); // 管期钳回一轮七天
  expect(st.programs['1'].fit).toBe(1);
  expect(st.programs['1'].cost).toBe(100000);
  expect(st.junk).toBeUndefined();
  expect(ev(g, '({}).polluted')).toBeUndefined();
  expect(ev(g, 'popRoute342TrafficClaim(1)')).toBeLessThanOrEqual(0.006);
  expect(ev(g, 'popRoute342TrafficClaim(2)')).toBe(0); // 没花过钱不白招客
  ev(g, 'popRoute342Restore(undefined)'); // 旧档没有这一格
  expect(ev(g, 'GAME.state.cross.poproute342')).toBeUndefined();
  expect(ev(g, 'popRoute342TrafficClaim(1)')).toBe(0);
  expect(ev(g, 'popRoute342CardHTML()')).toContain('街坊出行路线');
});

test('坏档同时在办超过三家只留三家', () => {
  const g = fresh();
  ev(g, `popRoute342Restore({ v: 1, seq: 4, engagedDay: 214, programs: {
    '1': { route: 'metro', startDay: 214, untilDay: 220, cost: 440, fit: 0.5 },
    '2': { route: 'walk', startDay: 214, untilDay: 220, cost: 500, fit: 0.5 },
    '3': { route: 'ride', startDay: 214, untilDay: 220, cost: 480, fit: 0.5 },
    '5': { route: 'car', startDay: 214, untilDay: 220, cost: 460, fit: 0.5 }
  }, stats: { launches: 4, costTotal: 1880 }, log: [] });`);
  expect(J(g, 'popRoute342View()').runningCount).toBe(3);
});

test('卡片选店摆路线：三条路都在眼前、按钮够大、文案只说游戏世界的事', () => {
  const g = fresh();
  const html = ev(g, 'popRoute342CardHTML(2)');
  const r = J(g, 'popRoute342Of(2)');
  for (const x of r.routes) {
    expect(html).toContain(x.name);
    expect(html).toContain(x.jamSegment);
    expect(html).toContain(x.peakSlotName);
  }
  for (const word of ['行无疆·上海1店', '行无疆·广州1店', '路口招呼',
    '早高峰', '夜宵', '最堵的一段', '约占来客']) {
    expect(html).toContain(word);
  }
  expect(html).not.toContain('行无疆·深圳1店'); // 关店不进选店名单
  expect(html).toContain('data-poproute342-store');
  expect(html).toContain('data-poproute342-do');
  expect(html).toContain('min-height:44px');
  expect(html).toMatch(/\d{4}年\d{1,2}月\d{1,2}日/);
  expect(html).not.toMatch(/第\d+天/);
  for (const bad of ['引擎', '模型', '状态机', 'LLM', '中台', '工作台', '口径',
    '系数', '封顶', '认领', '差额', '近距', 'LOD', 'AI', '残差', '指纹',
    '落键', '懒种子', '派生', '出口']) {
    expect(html).not.toContain(bad);
  }
  const done = J(g, 'popRoute342Do(2)');
  expect(done.ok).toBe(true);
  const after = ev(g, 'popRoute342CardHTML(2)');
  expect(after).toContain('正办着路口招呼');
  expect(after).not.toMatch(/第\d+天/);
});

test('一屏读数与成效：办后名单认得出，关店不进名单', () => {
  const g = fresh();
  expect(J(g, 'popRoute342Do(3)').ok).toBe(true);
  const v = J(g, 'popRoute342View()');
  expect(v.stores.map(s => s.storeId).sort()).toEqual([1, 2, 3, 5, 6]);
  expect(v.runningCount).toBe(1);
  expect(v.route.routes.length).toBe(3);
  expect(v.stats.launches).toBe(1);
  expect(v.stats.costTotal).toBeGreaterThan(0);
  const eff = J(g, 'popRoute342Effect()');
  expect(eff.running).toBe(1);
  expect(eff.byStore['3'].trafficClaim).toBeGreaterThan(0);
  expect(eff.byStore['3'].trafficClaim).toBeLessThanOrEqual(0.006);
  expect(J(g, 'popRoute342Kpis()').length).toBe(4);
});
