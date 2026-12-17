/* twin v2.41 · 世界事件深化（事件链/跨城/年度大事/复盘入历史）
 * 与企业历史档案深化（报表下钻/估值曲线/里程碑墙/决策评估）。
 * 日期锚点：第 214 天接手，第 243 天 = 2027-01-01。 */
import { test, expect } from 'vitest';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ev, put } from './harness.js';
import { createGameWithNewMods } from './newmods-harness.js';

const SANDBOX = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const KINDS = ['ingredient', 'rival', 'manager', 'mall', 'bank', 'preference', 'district'];

function fresh(cash = 2000000) {
  const g = createGameWithNewMods();
  runInContext(fs.readFileSync(path.join(SANDBOX, 'history/history.js'), 'utf8'), g, { filename: 'history/history.js' });
  runInContext(fs.readFileSync(path.join(SANDBOX, 'world/events.js'), 'utf8'), g, { filename: 'world/events.js' });
  ev(g, `gDay = 300; GAME.state.money.cash = ${cash};`);
  return g;
}
function J(g, code) { return JSON.parse(ev(g, `JSON.stringify(${code})`)); }
function freezeOthers(g, except = []) {
  const entries = KINDS.filter(k => !except.includes(k)).map(k => `${k}: 999999`).join(', ');
  ev(g, `GAME.state.worldEvents.cooldowns = { ${entries} };`);
}
function tickTo(g, day) {
  const c = ev(g, 'GAME.state.money.cash');
  ev(g, `gDay = ${day}; GAME.state.money.cash = ${c};`);
  return J(g, `wevTick(${day})`);
}

test('事件链：重档硬扛收尾后排队牵出下一件，带由头发生，复盘进决策历史', () => {
  const g = fresh();
  const e = J(g, "wevSpawn('ingredient', { day: 300, severity: 3 })").event;
  freezeOthers(g);
  // 对手低价的冷却冻到链条到期前一天，免得随机抽查抢先冒头
  ev(g, 'GAME.state.worldEvents.cooldowns.rival = 329;');
  expect(J(g, `wevRespond('${e.id}', 'endure')`).ok).toBe(true);
  const outlook = J(g, `wevChainOutlook('${e.id}')`);
  expect(outlook.willChain).toBe(true);
  expect(outlook.toKind).toBe('rival');
  expect(outlook.text).toContain('牵出');

  tickTo(g, 326); // 食材涨价已收尾（endDay 325），下一件排队中
  const ov1 = J(g, 'wevOverview()');
  expect(ov1.active).toEqual([]);
  expect(ov1.pendingChains).toHaveLength(1);
  expect(ov1.pendingChains[0].toKind).toBe('rival');
  expect(ov1.pendingChains[0].dueDay).toBe(330);
  expect(ov1.pendingChains[0].text).toContain('余波');
  g.__B = { innerHTML: '' };
  ev(g, 'wevHome(__B)');
  expect(g.__B.innerHTML).toContain('余波还没散');

  const r = tickTo(g, 330);
  expect(r.chains).toHaveLength(1);
  const ov2 = J(g, 'wevOverview()');
  expect(ov2.pendingChains).toEqual([]);
  expect(ov2.active).toHaveLength(1);
  expect(ov2.active[0].kind).toBe('rival');
  expect(ov2.active[0].causedBy.id).toBe(e.id);
  expect(ov2.active[0].chainText).toContain('来龙去脉');
  expect(ov2.active[0].chainText).toContain(e.title);
  expect(ov2.active[0].detail).toContain('由头');

  // 应对复盘写入决策历史：选择、花费、由头都在
  const decisions = J(g, 'histDecisions(20)');
  const review = decisions.find(d => d.title.includes('告一段落'));
  expect(review).toBeTruthy();
  expect(review.detail).toContain('应对复盘');
  expect(review.detail).toContain('硬扛');
  expect(review.amountYuan).toBeLessThan(0);
  expect(decisions.some(d => d.title.includes('硬扛'))).toBe(true);
});

test('跨城波及：逐城轻重不同，未波及城市不受牵连，全公司按占比摊', () => {
  const g = fresh();
  const e = J(g, `wevSpawn('rival', { day: 300, severity: 2, cities: [
    { city: '广州', share: 0.5, weight: 1.3 },
    { city: '深圳', share: 0.25, weight: 0.6 },
  ] })`).event;
  freezeOthers(g);
  expect(e.cities).toHaveLength(2);
  expect(e.cityText).toContain('广州');
  expect(e.cityText).toContain('深圳');
  tickTo(g, 310); // 后果期，客流基数 0.90
  expect(J(g, "wevFactors({ city: '广州' })").traffic).toBeCloseTo(0.87, 3);
  expect(J(g, "wevFactors({ city: '深圳' })").traffic).toBeCloseTo(0.94, 3);
  expect(J(g, "wevFactors({ city: '成都' })").traffic).toBe(1);
  const agg = J(g, 'wevFactors()').traffic;
  expect(agg).toBeGreaterThan(0.87);
  expect(agg).toBeLessThan(1);
  // 没登记城市的店按波及城市平均档，不一刀切
  const unknown = J(g, 'wevFactors({})').traffic;
  expect(unknown).toBeGreaterThan(0.87);
  expect(unknown).toBeLessThan(0.94);
});

test('年度大事闸门：每年至多一件、跨城波及、持续期长，次年可再来', () => {
  const g = fresh();
  ev(g, `GAME.state.stores.byCity = { '深圳': 20, '成都': 10 }; GAME.state.stores.gz = 38;`);
  const plan = J(g, 'wevAnnualPlan(2027)');
  expect(plan.scheduledDay).toBeGreaterThan(300);
  expect(plan.kindName.length).toBeGreaterThan(0);

  const first = J(g, 'wevSpawnAnnual({ day: 300, force: true })');
  expect(first.ok).toBe(true);
  expect(first.event.annual).toBe(true);
  expect(first.event.endDay - first.event.startDay).toBeGreaterThanOrEqual(60);
  expect(first.event.cities.length).toBeGreaterThanOrEqual(2);
  expect(first.event.cityText).toContain('受牵连');
  freezeOthers(g);

  const second = J(g, 'wevSpawnAnnual({ day: 320, force: true })');
  expect(second.ok).toBe(false);
  expect(second.reason).toContain('不会再有第二件');
  expect(J(g, 'wevAnnualPlan(2027)').already).toBe(true);
  // 直接按种类发生同样被闸门挡下
  expect(J(g, `wevSpawn('${first.event.kind}', { day: 320 })`).ok).toBe(false);

  ev(g, 'gDay = 700;'); // 2028 年
  const nextYear = J(g, 'wevSpawnAnnual({ day: 700, force: true })');
  expect(nextYear.ok).toBe(true);
  expect(nextYear.event.annual).toBe(true);
  expect(ev(g, 'typeof GAME.mut.worldEvents.spawnAnnual')).toBe('function');
  expect(ev(g, 'typeof GAME.sel.wevAnnualPlan')).toBe('function');
});

test('年度大事日界自动冒头：苗头窗口内发生且只发生一次', () => {
  const g = fresh();
  const plan = J(g, 'wevAnnualPlan(2027)');
  ev(g, `GAME.state.worldEvents = { seq: 0, active: [], history: [], lastTickDay: ${plan.scheduledDay - 1},
    cooldowns: { ${KINDS.map(k => `${k}: 999999`).join(', ')} }, ledger: [], pendingChains: [], annualYears: {} };`);
  const r = tickTo(g, plan.scheduledDay);
  expect(r.annual).toBeTruthy();
  expect(J(g, 'wevOverview()').active[0].annual).toBe(true);
  const r2 = tickTo(g, plan.scheduledDay + 3);
  expect(r2.annual).toBeNull();
  expect(J(g, 'wevOverview()').active.filter(x => x.annual)).toHaveLength(1);
});

test('报表下钻对账：年→月→科目与月账同源，逐月相加逐分对上', () => {
  const g = fresh();
  ev(g, `finLedgerMonths = function (year) {
    if (year !== 2027) return [];
    return [
      { ym: '2027-01', y: 2027, m: 1, days: 31, revC: 10000000, foodC: 3000000, laborC: 2500000, rentC: 1200000, utilC: 300000, otherC: 200000, opsC: 400000, taxC: 400000, netC: 2000000, source: 'journal' },
      { ym: '2027-02', y: 2027, m: 2, days: 28, revC: 12000055, foodC: 3600000, laborC: 2600000, rentC: 1200000, utilC: 320000, otherC: 180000, opsC: 400000, taxC: 500000, netC: 3200055, source: 'journal' },
    ];
  };`);
  const drill = J(g, 'histYearDrill(2027)');
  expect(drill.months).toHaveLength(2);
  expect(drill.revCents).toBe(22000055);
  expect(drill.profitCents).toBe(5200055);
  expect(drill.months.reduce((a, m) => a + m.revCents, 0)).toBe(drill.revCents);
  expect(drill.months.reduce((a, m) => a + m.profitCents, 0)).toBe(drill.profitCents);
  expect(drill.reconciles).toBe(true);
  const food = drill.subjects.find(s => s.name === '食材成本');
  expect(food.cents).toBe(6600000);
  const jan = J(g, 'histMonthDrill(2027, 1)');
  expect(jan.found).toBe(true);
  expect(jan.subjects.find(s => s.name === '人工成本').yuan).toBe(25000);
  expect(jan.subjects.reduce((a, s) => a + (s.key === 'revC' || s.key === 'netC' ? 0 : s.cents), 0))
    .toBe(jan.revCents - jan.profitCents);
  expect(J(g, 'histMonthDrill(2027, 9)').found).toBe(false);
  expect(J(g, 'histYearDrill(2030)').revYuan).toBeNull(); // 没账不编数
  expect(ev(g, 'GAME.state.history')).toBeUndefined(); // 下钻查看不落键
});

test('估值曲线：按期点位排序、涨跌算清，折线图画得出来', () => {
  const g = fresh();
  ev(g, `GAME.state.history = { seq: 0, decisions: [], yearly: [], execs: [], staffLog: [], milestones: [],
    monthly: [
      { day: 274, cashYuan: 1, stores: 70, staff: 210, valuationYuan: 12000000 },
      { day: 243, cashYuan: 1, stores: 68, staff: 203, valuationYuan: 10000000 },
      { day: 260, cashYuan: 1, stores: 69, staff: 205, valuationYuan: null },
    ], _lastTickDay: null, _lastStaff: null, _lastStores: 70 };`);
  const curve = J(g, 'histValuationCurve()');
  expect(curve.points.map(p => p.day)).toEqual([243, 274]);
  expect(curve.changeYuan).toBe(2000000);
  expect(curve.changePct).toBe(20);
  expect(curve.note).toContain('涨了');
  const svg = ev(g, 'histValuationSvg(560, 160)');
  expect(svg).toContain('<polyline');
  expect(svg).toContain('<circle');
  expect(ev(g, 'typeof GAME.sel.histValuationCurve')).toBe('function');
});

test('里程碑墙：首店、店数节点、营收节点、收购融资自动上墙', () => {
  const g = fresh();
  ev(g, `finLedgerMonths = function (year) {
    if (year !== 2027) return [];
    return [{ ym: '2027-06', y: 2027, m: 6, days: 30, revC: 600000000, netC: 60000000, source: 'journal' }];
  };`);
  ev(g, `GAME.state.history = { seq: 2, yearly: [], execs: [], staffLog: [], milestones: [],
    decisions: [
      { id: 'h1', day: 280, kind: '收购', title: '收购一家本地小连锁', detail: '三家店并进来', amountYuan: 2000000, cashThenYuan: 900000, storesThen: 95 },
      { id: 'h2', day: 290, kind: '融资', title: '借入一笔经营贷', detail: '周转用', amountYuan: 1000000, cashThenYuan: 500000, storesThen: 98 },
    ],
    monthly: [
      { day: 243, stores: 90, valuationYuan: null },
      { day: 274, stores: 105, valuationYuan: null },
    ], _lastTickDay: null, _lastStaff: null, _lastStores: 90 };`);
  const wall = J(g, 'histMilestoneWall()');
  const titles = wall.map(m => m.title);
  expect(titles).toContain('第一家门店开业');
  expect(titles).toContain('门店达到 100 家');
  expect(titles).toContain('收购一家本地小连锁');
  expect(titles).toContain('借入一笔经营贷');
  expect(titles.some(t => t.includes('年营收跨过'))).toBe(true);

  // 日界新跨过节点也上墙并写进状态
  ev(g, 'GAME.state.stores.total = 155;');
  const r = J(g, 'histTick(300)');
  expect(r.milestones.map(m => m.title)).toContain('门店达到 150 家');
  expect(J(g, 'histMilestoneWall()').map(m => m.title)).toContain('门店达到 150 家');
});

test('决策长期评估：达成/偏离/尚待观察，依据摆数字', () => {
  const g = fresh();
  ev(g, 'gDay = 214; GAME.state.money.cash = 265700; GAME.state.stores.total = 68;');
  J(g, 'histRecord("扩张", "广州新开 10 家店", "天河、海珠各开 5 家", 800000)');
  ev(g, 'gDay = 320; GAME.state.money.cash = 900000; GAME.state.stores.total = 78;');
  let reviews = J(g, 'histDecisionReviews()');
  expect(reviews[0].verdict).toBe('达成');
  expect(reviews[0].basis).toContain('68 家到 78 家');
  expect(reviews[0].cashDeltaYuan).toBe(900000 - 265700);

  ev(g, 'GAME.state.money.cash = 100000; GAME.state.stores.total = 60;');
  reviews = J(g, 'histDecisionReviews()');
  expect(reviews[0].verdict).toBe('偏离');
  expect(reviews[0].basis).toContain('少了');

  J(g, 'histRecord("投资", "投一座中央厨房", "刚拍板")');
  reviews = J(g, 'histDecisionReviews()');
  expect(reviews[0].title).toBe('投一座中央厨房');
  expect(reviews[0].verdict).toBe('尚待观察');
  // 决策列表每条也带评估
  expect(J(g, 'histDecisions(1)')[0].review.verdict).toBe('尚待观察');
});

test('档案整页与旧档自愈：界面只写公司的事，查看不落键', () => {
  const g = fresh();
  g.__B = { innerHTML: '' };
  expect(ev(g, 'histArchiveHome(__B)')).toBe(true);
  expect(g.__B.innerHTML).toContain('公司走过的路');
  expect(g.__B.innerHTML).toContain('第一家门店开业');
  expect(g.__B.innerHTML).toContain('公司值多少钱');
  expect(g.__B.innerHTML).toContain('当初的决定，后来怎样');
  expect(ev(g, 'GAME.state.history')).toBeUndefined();
  const arc = J(g, 'histArchive()');
  expect(arc.milestoneWall.length).toBeGreaterThanOrEqual(3);
  expect(arc.valuationCurve).toBeTruthy();
  expect(Array.isArray(arc.yearDrills)).toBe(true);
  expect(Array.isArray(arc.decisionReviews)).toBe(true);
  expect(ev(g, 'GAME.state.history')).toBeUndefined();

  // 旧档缺新字段：写入口补齐不崩
  ev(g, 'GAME.state.history = { seq: 1, decisions: [], monthly: [], yearly: [], execs: [], staffLog: [] };');
  const r = J(g, 'histTick(300)');
  expect(r.skipped).toBe(false);
  expect(Array.isArray(ev(g, 'GAME.state.history.milestones'))).toBe(true);
  ev(g, `GAME.state.worldEvents = { seq: 1, active: [{ kind: 'rival', startDay: 300 }], history: [],
    lastTickDay: 299, cooldowns: { ${KINDS.map(k => `${k}: 999999`).join(', ')} }, ledger: [] };`);
  tickTo(g, 301);
  expect(Array.isArray(ev(g, 'GAME.state.worldEvents.pendingChains'))).toBe(true);
  expect(typeof ev(g, 'GAME.state.worldEvents.annualYears')).toBe('object');

  const text = g.__B.innerHTML + JSON.stringify(arc);
  for (const bad of ['模型口径', '内部模型', '状态机', '决策引擎', '规则引擎', '指挥中心', '工作台皮肤', '系数', '权重']) {
    expect(text, bad).not.toContain(bad);
  }
});
