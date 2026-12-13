/* v2.33 战略深水区 · 五年战略规划
 * 目标分解（逐年新开合计 = 目标 − 基期、末年恰达目标）/ 三情景单调性 /
 * 复盘偏差归因（开店慢/客流弱/成本高）/ 修订留痕 / 董事会反馈 /
 * 状态挂 GAME.state.projects.strategy，旧档无此键懒种子不丢档。 */
import { test, expect, beforeEach } from 'vitest';
import { createGame, ev } from './harness.js';

let g;
beforeEach(() => { g = createGame(); ev(g, 'seedTalent()'); });
const J = (code) => JSON.parse(ev(g, `JSON.stringify(${code})`));

test('目标分解：进取档逐年里程碑单调、末年恰达目标、新开合计对得上', () => {
  // 按真实开局补齐 8 家详细档案（广州 2 / 上海 2 / 北京 2 / 深圳 1 / 杭州 1，成都未进）
  ev(g, `
    GAME.state.stores.list = ['广州', '广州', '上海', '上海', '北京', '北京', '深圳', '杭州']
      .map((city, i) => ({ id: i + 1, name: '行无疆·' + city + (i + 1) + '店', city }));
    GAME.state.stores.total = 68; GAME.state.stores.gz = 8;
    GAME.mut.stores.rebuildByCity();
  `);
  const r = J(`strategySetPlan('push')`);
  expect(r.ok).toBe(true);
  const plan = r.plan;
  expect(plan.base.stores).toBe(68);            // 真实门店数
  expect(plan.base.cities).toBe(5);             // 广州/深圳/上海/北京/杭州有店，成都未进
  expect(plan.base.revEstimated).toBe(true);    // 沙箱无账目，基期营收明示估算不冒充账目
  expect(plan.targets.stores).toBe(150);        // 68 × 2.2
  expect(plan.targets.cities).toBe(6);          // 六城封顶
  expect(plan.milestones.length).toBe(5);
  const last = plan.milestones[4];
  expect(last.stores).toBe(plan.targets.stores);
  expect(last.annualRev).toBe(plan.targets.annualRev);
  expect(last.marginRate).toBe(plan.targets.marginRate);
  expect(last.cities).toBe(plan.targets.cities);
  // 逐年新开合计 = 目标 − 基期；逐年新进城市合计 = 目标城市 − 基期城市
  expect(plan.milestones.reduce((n, m) => n + m.newStores, 0)).toBe(plan.targets.stores - plan.base.stores);
  expect(plan.milestones.reduce((n, m) => n + m.newCities, 0)).toBe(plan.targets.cities - plan.base.cities);
  for (let i = 1; i < 5; i++) {
    expect(plan.milestones[i].stores).toBeGreaterThanOrEqual(plan.milestones[i - 1].stores);
    expect(plan.milestones[i].annualRev).toBeGreaterThan(plan.milestones[i - 1].annualRev);
    expect(plan.milestones[i].cities).toBeGreaterThanOrEqual(plan.milestones[i - 1].cities);
  }
  // 三档野心递增，自定数按自定走且城市封顶六城
  expect(J(`strategyTargetsFor('steady', strategyBaseOf(strategyActuals()))`).stores)
    .toBeLessThan(J(`strategyTargetsFor('leap', strategyBaseOf(strategyActuals()))`).stores);
  // v2.49：已有目标再改自定数走滚动修编，未满 180 天拒绝；满期开会收费后才生效
  expect(J(`strategySetPlan('custom', { stores: 200, annualRev: 90000000, marginRate: 8, cities: 9 })`).ok).toBe(false);
  ev(g, 'gDay += 180');
  const custom = J(`strategySetPlan('custom', { stores: 200, annualRev: 90000000, marginRate: 8, cities: 9 })`);
  expect(custom.ok).toBe(true);
  expect(custom.cost).toBe(30000);
  expect(custom.plan.targets.stores).toBe(200);
  expect(custom.plan.targets.cities).toBe(6);
  expect(custom.plan.milestones.reduce((n, m) => n + m.newStores, 0)).toBe(200 - 68);
});

test('情景推演：乐观 > 基准 > 悲观（门店/营收/现金逐年单调），参数可调', () => {
  ev(g, `strategySetPlan('push')`);
  const s = J(`strategyScenarios()`);
  for (let i = 0; i < 5; i++) {
    const o = s.scenarios.optimistic.rows[i], b = s.scenarios.base.rows[i], p = s.scenarios.pessimistic.rows[i];
    expect(o.stores).toBeGreaterThan(b.stores);
    expect(b.stores).toBeGreaterThan(p.stores);
    expect(o.annualRev).toBeGreaterThan(b.annualRev);
    expect(b.annualRev).toBeGreaterThan(p.annualRev);
    expect(o.cash).toBeGreaterThan(b.cash);
    expect(b.cash).toBeGreaterThan(p.cash);
    expect(o.marginRate).toBeGreaterThan(b.marginRate);
    expect(b.marginRate).toBeGreaterThan(p.marginRate);
  }
  // 基准档年新开贴着目标年均：(150-68)/5 ≈ 16
  expect(s.params.base.openPerYear).toBe(16);
  // 调参后推演跟着变，且存进状态
  const s2 = J(`strategyScenarios({ base: { openPerYear: 30, flowGrowth: 5, costGrowth: 2 } })`);
  expect(s2.scenarios.base.final.stores).toBe(68 + 30 * 5);
  expect(ev(g, `strategyScenarioParams().base.openPerYear`)).toBe(30);
  // 现金账：逐年现金 = 上年 + 当年利润 − 新开×¥116,000
  const rows = s.scenarios.base.rows;
  let cash = ev(g, 'GAME_CASH');
  rows.forEach(r => { cash += r.profit - s.params.base.openPerYear * 116000; expect(r.cash).toBe(cash); });
});

test('复盘偏差：一年没开店判开店慢；单店营收与利润率塌了判客流弱+成本高', () => {
  ev(g, `strategySetPlan('push'); gDay += 365;`);
  let r = J(`strategyReview()`);
  expect(r.ok).toBe(true);
  expect(r.review.deviations.storesDev).toBeLessThan(-3);
  expect(r.review.causes.map(c => c.kind)).toContain('开店慢');
  expect(r.review.score).toBeLessThan(100);
  expect(ev(g, `strategyState().reviews.length`)).toBe(1); // 落档
  // 注入当月账目快照：营收低、成本超营收 → 客流弱 + 成本高
  ev(g, `
    GAME.state.valuation = { finHistory: [{ ym: finYmOfDay(gDay), source: 'snapshot', days: 30,
      group: { revC: 100000000, foodC: 40000000, laborStoreC: 35000000, laborHqC: 10000000,
               rentC: 15000000, utilC: 5000000, delivCostC: 3000000, taxPaidC: 2000000 } }] };
  `);
  r = J(`strategyReview()`);
  const kinds = r.review.causes.map(c => c.kind);
  expect(kinds).toContain('客流弱');
  expect(kinds).toContain('成本高');
  expect(r.review.deviations.revPerDev).toBeLessThan(-3);
  expect(r.review.deviations.marginDevPt).toBeLessThan(-0.8);
  expect(r.review.actual.annualRev).toBeGreaterThan(0); // 营收读拼月账年化，非编数
  // 进度读真实数据：门店数改了达成率跟着改
  ev(g, 'GAME_STORES = 80');
  expect(J(`strategyProgress()`).actual.stores).toBe(80);
});

test('修订目标留痕：已走完年份里程碑不动，剩余年份重分解到新目标', () => {
  ev(g, `strategySetPlan('push')`);
  const m1Before = J(`strategyState().plan.milestones[0]`);
  ev(g, 'gDay += 400'); // 走完第 1 年
  const r = J(`strategyReviseTargets({ stores: 120, annualRev: 60000000, marginRate: 6, cities: 6 }, '租金涨得比预期快')`);
  expect(r.ok).toBe(true);
  expect(r.plan.milestones[0]).toEqual(m1Before);
  expect(r.plan.milestones[4].stores).toBe(120);
  expect(r.plan.milestones.length).toBe(5);
  expect(r.plan.revisions[0].from.stores).toBe(150);
  expect(r.plan.revisions[0].to.stores).toBe(120);
  expect(r.plan.revisions[0].reason).toBe('租金涨得比预期快');
  // 剩余新开合计 = 新目标 − 第 1 年里程碑门店
  expect(r.plan.milestones.slice(1).reduce((n, m) => n + m.newStores, 0)).toBe(120 - m1Before.stores);
});

test('董事会汇报：达成差则收紧额度与融资、口碑微调；汇报页含重大事项', () => {
  ev(g, `
    strategySetPlan('leap'); gDay += 730;
    GAME.state.customers = { rep: { 1: { office: 70, family: 60 } } };
  `);
  const rep = J(`strategyBoardReport()`);
  expect(rep.matters.length).toBeGreaterThan(0);
  expect(rep.matters.join('')).toMatch(/现金/);
  expect(rep.scenarios.scenarios.base.final.stores).toBeGreaterThan(68);
  const r = J(`strategyBoardSubmit()`);
  expect(r.ok).toBe(true);
  expect(r.record.score).toBeLessThan(80);       // 两年没开店，跨越档达成差
  expect(r.record.financing).toBe('收紧');
  expect(r.record.quotaMult).toBe(0.8);
  expect(ev(g, `strategyExpansionQuota().mult`)).toBe(0.8);
  expect(ev(g, `GAME.state.customers.rep[1].office`)).toBe(69); // 口碑 -1
  expect(ev(g, `strategyState().board.length`)).toBe(1);
  // 没定目标不能汇报/复盘
  const g2 = createGame(); ev(g2, 'seedTalent()');
  expect(JSON.parse(ev(g2, `JSON.stringify(strategyBoardSubmit())`)).ok).toBe(false);
  expect(JSON.parse(ev(g2, `JSON.stringify(strategyReview())`)).ok).toBe(false);
});

test('存档：状态挂 projects.strategy 随克隆走；旧档无此键懒种子自愈', () => {
  expect(ev(g, 'GAME.state.projects.strategy')).toBeUndefined(); // 旧档形态
  ev(g, `strategySetPlan('steady'); strategyReview();`);
  const saved = J(`GAME.state.projects`);
  expect(saved.strategy.plan.targets.stores).toBe(109); // 68 × 1.6
  expect(saved.strategy.reviews.length).toBe(1);
  const g2 = createGame(); ev(g2, 'seedTalent()');
  g2.__saved = saved;
  ev(g2, 'Object.keys(__saved).forEach(k => { GAME.state.projects[k] = JSON.parse(JSON.stringify(__saved[k])); });');
  expect(ev(g2, `strategyState().plan.targets.stores`)).toBe(109);
  expect(ev(g2, `strategyProgress().plan.milestones.length`)).toBe(5);
  // 残缺记录自愈：plan 缺里程碑则清掉重定，不崩
  ev(g2, 'GAME.state.projects.strategy = { plan: { targets: {} }, reviews: "x" }');
  expect(ev(g2, 'strategyState().plan')).toBeNull();
  expect(ev(g2, 'Array.isArray(strategyState().reviews)')).toBe(true);
});

test('界面：目标/里程碑/推演/复盘/董事会齐全，文案无架构术语与清单副标题', () => {
  ev(g, `strategySetPlan('push'); strategyReview(); strategyBoardSubmit();`);
  const html = ev(g, `(() => { const el = { innerHTML: '', querySelectorAll: () => [], querySelector: () => null }; renderStrategyPlan(el, null, null); return el.innerHTML; })()`);
  for (const t of ['五年战略规划', '逐年里程碑', '三种走法推演五年', '战略复盘', '向董事会汇报', '乐观', '基准', '悲观', '推演假设']) {
    expect(html).toContain(t);
  }
  for (const bad of ['架构', '状态机', '决策引擎', '规则引擎', 'GOAP', 'Utility AI', 'LLM', '模型口径', '内部模型', '指挥中心', '工作台', '三层']) {
    expect(html).not.toContain(bad);
  }
});
