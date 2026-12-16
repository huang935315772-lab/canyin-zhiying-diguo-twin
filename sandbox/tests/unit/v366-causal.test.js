/* twin v3.66 · 建设怎么传到店里（causal366.js）：在建工
 * 程/商圈变化→路上客流→租金/铺位价值→门店账拆解，五
 * 步追踪只读现账不另造算法不双计；地铁围挡等外头建设
 * 没账明说暂缺不编；各城各算各、未受影响的店不跟着
 * 变；老板亲手开通时段引流/跟房东谈保底加提成经现有
 * 出口真办，拒绝零副作用，只看不落键，办完回看对照。 */
import { test, expect } from 'vitest';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ev } from './harness.js';
import { createGameWithNewMods } from './newmods-harness.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const load = (g, f) => runInContext(fs.readFileSync(path.join(SB, f), 'utf8'), g, { filename: f });
function J(g, code) { return JSON.parse(ev(g, `JSON.stringify(${code})`)); }

/* 游戏日 311 = 2027年3月10日。广州1店天河 250㎡ 60 座，
 * 月租按开局口径 120 元/㎡ 为 3 万；同商圈 1 家在筹开
 * （装修施工、已花 8 万、计划 2027年3月24日开业），同
 * 城另 1 家在筹；自家广州 1 栋楼在建、上海 1 栋在建、
 * 深圳 1 栋建成收租。广州1店本月营收 30 万、食材 9
 * 万、人工 6 万、租金 3 万、水电 1 万、退款 1 千、税
 * 费 2 千，利润 10.7 万，租金占营收一成。现金 50 万。 */
function fresh(withAux = true) {
  const g = createGameWithNewMods();
  load(g, 'ledger.js'); /* 总账在场时 spend 落 journal，与正式拼版一致 */
  if (withAux) {
    load(g, 'citystats.js');
    load(g, 'pop-ops.js');
    load(g, 'pop-flow-ops.js');
    load(g, 'storeops/property.js');
    load(g, 'macro-ops.js');
    load(g, 'rent-ops.js');
    load(g, 'unitecon355.js');
  }
  load(g, 'causal366.js');
  ev(g, `
  GAME.state.time.day = 311; gDay = 311;
  GAME.state.stores.list = [
    { id: 1, name: '行无疆·广州1店', city: '广州', zone: '天河', kind: '快餐',
      area: 250, seats: 60, staff: 12, status: '营业中', revenue: 10000, todayCust: 200 },
    { id: 2, name: '行无疆·上海1店', city: '上海', zone: '陆家嘴', kind: '快餐',
      area: 80, seats: 24, staff: 12, status: '营业中', revenue: 11800, todayCust: 200 },
    { id: 3, name: '行无疆·深圳1店', city: '深圳', zone: '南山', kind: '烘焙',
      area: 80, seats: 24, staff: 12, status: '营业中', revenue: 4200, todayCust: 140 }
  ];
  GAME.state.money.cash = 500000;
  GAME.state.cross.expPrep = { v: 1, seq: 3, projects: [
    { id: 'prep-1', city: '广州', area: '天河', kind: '快餐', stage: '装修施工',
      spent: 80000, plannedOpenDay: 325, createdDay: 295 },
    { id: 'prep-2', city: '广州', area: '越秀', kind: '粤菜', stage: '选址评估',
      spent: 0, plannedOpenDay: null, createdDay: 305 },
    { id: 'prep-3', city: '上海', area: '陆家嘴', kind: '快餐', stage: '装修施工',
      spent: 50000, plannedOpenDay: 330, createdDay: 298 } ] };
  GAME.state.stores.property = { seq: 3, log: [], projects: [
    { id: 'dev-1', name: '广州天河商业楼', city: '广州', zoneName: '天河',
      status: '建设中', paused: false, progressDays: 60, buildDays: 240,
      landCost: 2000000, buildCost: 3000000, buildPaid: 1000000,
      leasableArea: 3000, area: 3000, occupancy: 0, occCap: 0.9,
      selfTenants: [], rentCollected: 0 },
    { id: 'dev-2', name: '上海陆家嘴商业楼', city: '上海', zoneName: '陆家嘴',
      status: '建设中', paused: false, progressDays: 30, buildDays: 240,
      landCost: 2000000, buildCost: 3000000, buildPaid: 1000000,
      leasableArea: 3000, area: 3000, occupancy: 0, occCap: 0.9,
      selfTenants: [], rentCollected: 0 },
    { id: 'dev-3', name: '深圳南山商业楼', city: '深圳', zoneName: '南山',
      status: '招商收租', paused: false, progressDays: 240, buildDays: 240,
      landCost: 2000000, buildCost: 3000000, buildPaid: 3000000,
      leasableArea: 3000, area: 3000, occupancy: 0.8, occCap: 0.9,
      selfTenants: [], rentCollected: 500000 } ],
    mortgages: [] };
  if (typeof macroOpsTick === 'function') macroOpsTick(280);
  GAME.state.money.journal = [
    ['rev_store', 30000000, 1], ['food', -9000000, 1],
    ['labor', -6000000, 1], ['rent', -3000000, 1],
    ['util', -1000000, 1], ['refund', -100000, 1], ['tax', -200000, 1]
  ].map(function (x) {
    return { day: 305, acct: x[0], amountC: x[1],
      bizRef: { type: 'store', id: x[2] } };
  });`);
  return g;
}
const snap = g => J(g, `({ cash: GAME.state.money.cash,
  journal: GAME.state.money.journal, stores: GAME.state.stores.list,
  property: GAME.state.stores.property || null,
  cross: GAME.state.cross || null, eco: GAME.state.eco || null })`);
const setDay = (g, d) => ev(g, `GAME.state.time.day = ${d}; gDay = ${d};`);

test('一条链摆清：建设商圈→路上客流→租金铺位→店账→插手处，钱只拆不扣', () => {
  const g = fresh();
  const v = J(g, `causal366View(1)`);
  expect(v.known).toBe(true);
  expect(v.dateTxt).toBe('2027年3月10日');
  expect(v.chain.map(c => c.step)).toEqual(
    ['源头建设与商圈变化', '传到路上客流', '传到租金与铺位价值',
     '落到这家店的账', '你能插手']);
  expect(v.build.prep).toMatchObject(
    { sameZone: 1, sameCity: 2, spentYuan: 80000, nextOpenDay: 325 });
  expect(v.build.property.building).toBe(2);
  expect(v.build.property.buildingSameCity).toBe(1);
  expect(v.build.property.renting).toBe(1);
  expect(v.build.property.investedYuan).toBeGreaterThan(0);
  expect(v.build.property.valueYuan).toBeGreaterThan(0);
  expect(v.build.zoneName).toBe('繁华商圈');
  expect(v.build.areaFlow).toBe(128000);
  expect(v.build.areaComp).toBe(214);
  expect(v.build.externalKnown).toBe(false);
  expect(v.chain[0].text).toContain('2027年3月24日开业');
  expect(v.chain[0].text).toContain('地铁新线、围挡、邻里楼盘这些外头的建设没有账记着、暂缺不编');
  expect(v.missing.join('')).toContain('地铁新线修到哪');
  expect(v.traffic.known).toBe(true);
  expect(v.traffic.modes.map(m => m.name)).toEqual(
    ['步行', '地铁公交', '开车', '骑行']);
  const shareSum = v.traffic.modes.reduce((n, m) => n + m.share, 0);
  expect(Math.abs(shareSum - 1)).toBeLessThan(0.01);
  expect(v.traffic.heat).toBeGreaterThan(0);
  expect(v.chain[1].text).toContain('不把整份人流加进营收');
  expect(v.rent.monthlyRentYuan).toBe(30000);
  expect(v.rent.rentPerSqm).toBe(120);
  expect(v.rent.curMode).toBe('fixed');
  expect(v.rent.quote.mode).toBe('baseShare');
  expect(v.rent.quote.baseMonthly).toBeGreaterThan(0);
  expect(v.rent.quote.ratePct).toBe(6);
  expect(v.chain[2].text).toContain('已签的租约不回头改价');
  expect(v.chain[2].text).toContain('暂缺不硬折价');
  expect(v.impact.todayCust).toBe(200);
  expect(v.impact.ticketYuan).toBe(50);
  expect(v.impact.month.revenueYuan).toBe(300000);
  expect(v.impact.month.rentYuan).toBe(30000);
  expect(v.impact.rentSharePct).toBe(10);
  expect(v.impact.month.profitYuan).toBe(107000);
  expect(v.impact.text).toContain('经营利润 ▲ ¥107,000');
  expect(v.impact.text).toContain('不在这家店账上重复扣');
  expect(ev(g, `GAME.state.money.cash`)).toBe(500000);
  const flow = v.actions.find(a => a.key === 'flow');
  const rent = v.actions.find(a => a.key === 'rent');
  expect(flow.can).toBe(true);
  expect(flow.costYuan).toBeGreaterThan(0);
  expect(rent).toMatchObject({ can: true, costYuan: 3000, mode: 'baseShare', days: 5 });
  expect(v.canAct).toBe(true);
  const html = ev(g, `causal366CardHTML(1)`);
  expect(html).toContain('建设怎么传到店里');
  expect(html).toContain('亲手开通');
  expect(html).toContain('亲手跟房东谈保底加提成');
  expect(html).toContain('各座城各算各的');
  expect(html).toContain('min-height:44px');
  expect(html).toContain('rgba(16,37,30,.96)'); /* 深玻璃 */
  expect(html).toContain('#fbf6ea'); /* 暖象牙 */
  expect(html).toContain('#b08d3e'); /* 黄铜金 */
  for (const bad of ['引擎', '事件队列', '状态机', '模型', 'LLM', '系数', '工作台']) {
    expect(html).not.toContain(bad);
  }
  expect(ev(g, `typeof causal366Mount`)).toBe('function');
  expect(ev(g, `typeof causal366Bind`)).toBe('function');
});

test('区域各算各：各城客人月租分开，未受影响的店不跟着变', () => {
  const g = fresh();
  const v = J(g, `causal366View(1)`);
  const byCity = Object.fromEntries(v.regions.map(r => [r.city, r]));
  expect(byCity['广州']).toMatchObject(
    { stores: 1, todayCust: 200, monthlyRentYuan: 30000, isSelfCity: true });
  expect(byCity['上海']).toMatchObject(
    { stores: 1, todayCust: 200, monthlyRentYuan: 9600 });
  expect(byCity['深圳']).toMatchObject(
    { stores: 1, todayCust: 140, monthlyRentYuan: 9600 });
  expect(v.chain[1].text).toContain('一座城路上堵不会让另一座城的店跟着少客');
  /* 上海同商圈在筹 1 家、同城在建 1 栋，与广州各算各 */
  const v2 = J(g, `causal366View(2)`);
  expect(v2.build.prep.sameZone).toBe(1);
  expect(v2.build.property.buildingSameCity).toBe(1);
  expect(v2.rent.monthlyRentYuan).toBe(9600);
});

test('只看不落键、开局零变化：看卡选店都不动账', () => {
  const g = fresh();
  const before = snap(g);
  ev(g, `causal366CardHTML(1); causal366View(2); causal366View(3);
    _causal366SelStore = 2; causal366CardHTML()`);
  expect(snap(g)).toEqual(before);
  expect(ev(g, `!!(GAME.state.cross && GAME.state.cross.causal366)`)).toBe(false);
  expect(ev(g, `!!(GAME.state.cross && GAME.state.cross.popflow332)`)).toBe(false);
  expect(ev(g, `!!(GAME.state.cross && GAME.state.cross.rentops)`)).toBe(false);
  expect(ev(g, `!!(GAME.state.cross && GAME.state.cross.popops326)`)).toBe(false);
});

test('亲手开通时段引流→到期日回看对照，只动这一家店', () => {
  const g = fresh();
  const r = J(g, `causal366Act(1, 'flow', {})`);
  expect(r.ok).toBe(true);
  expect(r.docNo).toMatch(/^JS-20270310-001$/);
  expect(r.cost).toBeGreaterThan(0);
  expect(r.reviewDay).toBe(324);
  expect(r.basis).toContain('老板亲手开通');
  expect(ev(g, `GAME.state.money.cash`)).toBe(500000 - r.cost);
  /* 别家店没开通、月租一分不变 */
  expect(J(g, `causal366View(2)`).traffic.prog).toBeNull();
  expect(J(g, `causal366View(2)`).rent.monthlyRentYuan).toBe(9600);
  expect(J(g, `causal366View(1)`).traffic.prog).not.toBeNull();
  /* 正开通着重复开通拒绝，钱与台账不动 */
  const before = snap(g);
  expect(J(g, `causal366Act(1, 'flow', {})`).ok).toBe(false);
  expect(snap(g)).toEqual(before);
  setDay(g, r.reviewDay);
  const cash = ev(g, `GAME.state.money.cash`);
  const v = J(g, `causal366View(1)`);
  expect(v.entries).toHaveLength(1);
  expect(v.entries[0].outcomeDone).toBe(true);
  expect(v.entries[0].outcomeTxt).toContain('只对照');
  expect(v.entries[0].outcomeTxt).toContain('不把变化全算在这一回引流头上');
  expect(v.entries[0].outcomeTxt).toContain('不另结一笔钱');
  expect(ev(g, `GAME.state.money.cash`)).toBe(cash);
  expect(ev(g, `causal366CardHTML(1)`)).toContain(r.docNo);
});

test('亲手跟房东谈保底加提成→出结果日回看对照，差额只在租金账对', () => {
  const g = fresh();
  const r = J(g, `causal366Act(1, 'rent', {})`);
  expect(r.ok).toBe(true);
  expect(r.cost).toBe(3000);
  expect(r.mode).toBe('baseShare');
  expect(r.reviewDay).toBe(316);
  expect(ev(g, `GAME.state.money.cash`)).toBe(500000 - 3000);
  /* 正在谈时重复谈拒绝；别家店租约不跟着改 */
  const before = snap(g);
  expect(J(g, `causal366Act(1, 'rent', {})`).ok).toBe(false);
  expect(snap(g)).toEqual(before);
  expect(J(g, `causal366View(2)`).rent.curMode).toBe('fixed');
  setDay(g, r.reviewDay);
  ev(g, `rentOpsTick();`); /* 日推进由租金账自己办结谈判 */
  const v = J(g, `causal366View(1)`);
  expect(v.rent.curMode).toBe('baseShare');
  expect(v.entries[0].outcomeDone).toBe(true);
  expect(v.entries[0].outcomeTxt).toContain('现在是保底加提成');
  expect(v.entries[0].outcomeTxt).toContain('只对照');
  expect(v.entries[0].outcomeTxt).toContain('不另结一笔钱');
  /* 已经是保底加提成，下一次谈的是纯提成 */
  expect(v.actions.find(a => a.key === 'rent').mode).toBe('pureShare');
});

test('拒绝零副作用：假店、假动作、现金不够', () => {
  const g = fresh();
  const before = snap(g);
  expect(J(g, `causal366Act(999, 'flow', {})`).reason).toBe('store');
  expect(J(g, `causal366Act('__proto__', 'rent', {})`).reason).toBe('store');
  expect(J(g, `causal366Act(1, '搬迁', {})`).reason).toBe('action');
  expect(snap(g)).toEqual(before);
  expect(ev(g, `!!(GAME.state.cross && GAME.state.cross.causal366)`)).toBe(false);
  ev(g, `GAME.state.money.cash = 10;`);
  const poor = J(g, `causal366Act(1, 'flow', {})`);
  expect(poor.ok).toBe(false);
  expect(poor.msg).toContain('现金不够');
  expect(J(g, `causal366Act(1, 'rent', {})`).ok).toBe(false);
  expect(ev(g, `GAME.state.money.cash`)).toBe(10);
  expect(ev(g, `!!(GAME.state.cross && GAME.state.cross.causal366)`)).toBe(false);
  const v = J(g, `causal366View(1)`);
  expect(v.canAct).toBe(false);
  expect(v.whyNot).toContain('现金不够');
});

test('读不到明说暂缺不编：各账不在场不干预，链照摆现账有的', () => {
  const g = fresh(false);
  ev(g, `delete GAME.state.cross.expPrep; delete GAME.state.stores.property;`);
  const v = J(g, `causal366View(1)`);
  expect(v.known).toBe(true);
  expect(v.chain).toHaveLength(5);
  expect(v.build.prep).toBeNull();
  expect(v.build.property.known).toBe(false);
  expect(v.build.areaFlow).toBeNull();
  expect(v.traffic.known).toBe(false);
  expect(v.rent.known).toBe(false);
  expect(v.rent.monthlyRentYuan).toBeNull();
  expect(v.impact.month).toBeNull();
  expect(v.impact.todayCust).toBe(200); /* 门店现账照读 */
  expect(v.missing.join('')).toContain('地铁新线修到哪');
  expect(v.missing.join('')).toContain('筹开的台账暂缺');
  expect(v.missing.join('')).toContain('物业家底的账暂缺');
  expect(v.missing.join('')).toContain('门口人流的账暂缺');
  expect(v.missing.join('')).toContain('租约的账暂缺');
  expect(v.actions.every(a => !a.can)).toBe(true);
  const before = snap(g);
  expect(J(g, `causal366Act(1, 'flow', {})`).reason).toBe('missing');
  expect(J(g, `causal366Act(1, 'rent', {})`).reason).toBe('missing');
  expect(snap(g)).toEqual(before);
});

test('读档清洗：白名单、原型键丢弃、未来日子收回、旧档清残留', () => {
  const g = fresh();
  ev(g, `causal366Act(1, 'flow', {});`);
  expect(ev(g, `!!GAME.state.cross.causal366`)).toBe(true);
  ev(g, `causal366Restore({
    v: 9, seq: 5, engagedDay: 99999, evil: 'x',
    entries: [
      { docNo: 'JS-20270310-005', kind: 'flow', storeId: 1,
        storeName: '行无疆·广州1店', city: '广州', zone: '天河',
        actionName: '开通晚市商圈联动引流', cost: 850, prepCount: 1,
        devCount: 1, heat: 60, todayCust: 200, revenueYuan: 10000,
        monthlyRentYuan: 30000, profitYuan: 107000,
        day: 99999, reviewDay: 99999, basis: '引流', extra: 'drop' },
      { docNo: 'JS-20270310-006', kind: 'hack', storeId: 1,
        cost: 100, day: 311 },
      { docNo: 'XX-1', kind: 'flow', storeId: '__proto__',
        cost: 100, day: 311 }
    ] });`);
  const st = J(g, `GAME.state.cross.causal366`);
  expect(st.v).toBe(1);
  expect(st.evil).toBeUndefined();
  expect(st.entries).toHaveLength(1);
  expect(st.entries[0].extra).toBeUndefined();
  expect(st.entries[0].day).toBeLessThanOrEqual(311);
  expect(st.entries[0].reviewDay).toBeLessThanOrEqual(st.entries[0].day + 40);
  expect(ev(g, `({}).polluted`)).toBeUndefined();
  ev(g, `causal366Restore(undefined);`);
  expect(ev(g, `!!(GAME.state.cross && GAME.state.cross.causal366)`)).toBe(false);
});
