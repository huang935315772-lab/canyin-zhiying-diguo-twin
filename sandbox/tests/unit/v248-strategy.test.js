/* v2.48 战略深化二期 · 滚动修编 / 战略投资组合 / 门店去留
 * 真账：修编开会真扣钱、组合逐月真扣现金并回回报、关店售店整城退出
 * 真动门店/现金/员工；默认开局与旧档查看/评估/tick 零变化不落键。 */
import { test, expect, beforeEach } from 'vitest';
import { createGame, ev } from './harness.js';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');

let g;
const J = (code) => JSON.parse(ev(g, `JSON.stringify(${code})`));
const cash = () => ev(g, 'GAME.state.money.cash');

function seedStores(cashAmt = 3000000) {
  ev(g, `
    GAME.state.stores.list = [
      { id: 1, name: '行无疆·广州1店', city: '广州', health: 90, rating: 4.4, staff: 12, area: 150, revenue: 8000, profit: 900, openDay: gDay - 800, leaseDaysLeft: 700 },
      { id: 2, name: '行无疆·上海1店', city: '上海', health: 55, rating: 3.6, staff: 10, area: 120, revenue: 3000, profit: -400, openDay: gDay - 400, leaseDaysLeft: 200 },
      { id: 3, name: '行无疆·上海2店', city: '上海', health: 85, rating: 4.3, staff: 12, area: 130, revenue: 7000, profit: 700, openDay: gDay - 900, leaseDaysLeft: 800 },
      { id: 4, name: '行无疆·北京1店', city: '北京', health: 82, rating: 4.2, staff: 11, area: 140, revenue: 6500, profit: 600, openDay: gDay - 600, leaseDaysLeft: 500 },
    ];
    GAME.state.stores.total = 68; GAME.state.stores.gz = 8;
    GAME.mut.stores.rebuildByCity();
    GAME.state.money.cash = ${cashAmt};
  `);
}
beforeEach(() => { g = createGame(); ev(g, 'seedTalent()'); seedStores(); });

test('默认零变化：查看/评估/tick 不落键不扣钱不动店', () => {
  const before = cash();
  expect(J('strategyV248Tick(gDay)').idle).toBe(true);
  expect(J('strategyPortfolioView()').hasPortfolio).toBe(false);
  expect(J('strategyReviseEligibility()').canRevise).toBe(false);
  const a = J('strategyExitAssess(2)');
  expect(a.ok).toBe(true);
  expect(J(`strategyExitCityAssess('上海')`).rows.length).toBe(2);
  expect(ev(g, 'GAME.state.projects.strategy')).toBeUndefined();
  expect(cash()).toBe(before);
  expect(ev(g, 'GAME.state.stores.total')).toBe(68);
  expect(ev(g, 'GAME.state.stores.list.length')).toBe(4);
});

test('滚动修编：未满 180 天拒绝零副作用，满期开会真扣钱、留痕、里程碑单调末年恰达', () => {
  ev(g, `strategySetPlan('push')`);
  const plan0 = J('strategyState().plan');
  const before = cash();
  const early = J(`strategyRollingRevise({ stores: 140, annualRev: 80000000, marginRate: 7, cities: 6 }, '太急了')`);
  expect(early.ok).toBe(false);
  expect(early.msg).toMatch(/180/);
  expect(cash()).toBe(before);
  expect(ev(g, 'GAME.state.projects.strategy.v248')).toBeUndefined();
  ev(g, 'gDay += 180');
  expect(J('strategyReviseEligibility()').canRevise).toBe(true);
  const r = J(`strategyRollingRevise({ stores: 140, annualRev: 80000000, marginRate: 7, cities: 6 }, '租金涨得比预期快')`);
  expect(r.ok).toBe(true);
  expect(r.cost).toBe(30000);
  expect(cash()).toBe(before - 30000);
  expect(r.from.stores).toBe(plan0.targets.stores);
  expect(r.to.stores).toBe(140);
  expect(r.deviation.score).toBeGreaterThan(0);
  expect(r.board.attitude).toBeTruthy();
  const plan = J('strategyState().plan');
  expect(plan.milestones.length).toBe(5);
  expect(plan.milestones[4].stores).toBe(140);
  expect(plan.milestones[4].annualRev).toBe(80000000);
  expect(plan.milestones[4].cities).toBe(6);
  for (let i = 1; i < 5; i++) {
    expect(plan.milestones[i].stores).toBeGreaterThanOrEqual(plan.milestones[i - 1].stores);
    expect(plan.milestones[i].annualRev).toBeGreaterThanOrEqual(plan.milestones[i - 1].annualRev);
    expect(plan.milestones[i].cities).toBeGreaterThanOrEqual(plan.milestones[i - 1].cities);
  }
  expect(plan.revisions[0].kind).toBe('滚动修编');
  expect(plan.revisions[0].reason).toBe('租金涨得比预期快');
  expect(plan.revisions[0].cost).toBe(30000);
  expect(ev(g, 'GAME.state.projects.strategy.v248.reviseCount')).toBe(1);
  // 刚修编完不能连着再修
  expect(J(`strategyRollingRevise({ stores: 141, annualRev: 81000000, marginRate: 7, cities: 6 }, '再改')`).ok).toBe(false);
  expect(cash()).toBe(before - 30000);
});

test('滚动修编：董事会按偏差大小反应——小改认可放宽，大改质疑收紧并伤口碑', () => {
  ev(g, `strategySetPlan('push'); gDay += 180;
    GAME.state.customers = { rep: { 1: { office: 70 } } };`);
  const t = J('strategyState().plan.targets');
  const small = J(`strategyRollingRevise({ stores: ${t.stores + 2}, annualRev: ${Math.round(t.annualRev * 1.02)}, marginRate: ${t.marginRate}, cities: ${t.cities} }, '微调')`);
  expect(small.ok).toBe(true);
  expect(small.deviation.score).toBeLessThanOrEqual(10);
  expect(small.board.attitude).toBe('认可');
  expect(small.board.quotaMult).toBe(1.1);
  expect(small.board.financing).toBe('支持');
  expect(ev(g, 'GAME.state.customers.rep[1].office')).toBe(70);
  ev(g, 'gDay += 180');
  const big = J(`strategyRollingRevise({ stores: 400, annualRev: 300000000, marginRate: 15, cities: 6 }, '翻三倍')`);
  expect(big.ok).toBe(true);
  expect(big.deviation.score).toBeGreaterThan(50);
  expect(big.board.attitude).toBe('强烈质疑');
  expect(big.board.quotaMult).toBe(0.9);
  expect(big.board.financing).toBe('收紧');
  expect(ev(g, 'GAME.state.customers.rep[1].office')).toBe(69);
  expect(ev(g, 'strategyExpansionQuota().mult')).toBe(0.9);
});

test('滚动修编：现金不够开会拒绝零副作用；新目标低于已走里程碑拒绝', () => {
  ev(g, `strategySetPlan('push'); gDay += 400;`); // 走完第 1 年
  const m1 = J('strategyState().plan.milestones[0]');
  const before = cash();
  const low = J(`strategyRollingRevise({ stores: ${m1.stores - 5}, annualRev: ${m1.annualRev}, marginRate: 7, cities: 6 }, '缩回去')`);
  expect(low.ok).toBe(false);
  expect(low.msg).toMatch(/里程碑/);
  expect(cash()).toBe(before);
  ev(g, 'GAME.state.money.cash = 10000');
  const poor = J(`strategyRollingRevise({ stores: 160, annualRev: 100000000, marginRate: 7, cities: 6 }, '没钱开会')`);
  expect(poor.ok).toBe(false);
  expect(cash()).toBe(10000);
  expect(J('strategyState().plan.targets.stores')).not.toBe(160);
  expect(ev(g, 'GAME.state.projects.strategy.v248')).toBeUndefined();
});

test('投资组合：占比合计校验，逐月真扣现金，幂等，次月回报真入账，进度可测', () => {
  const before = cash();
  const bad = J(`strategySetPortfolio({ annualTotal: 1200000, shares: { expand: 40, brand: 15 } })`);
  expect(bad.ok).toBe(false);
  expect(bad.msg).toMatch(/100%/);
  expect(ev(g, 'GAME.state.projects.strategy')).toBeUndefined();
  expect(cash()).toBe(before);
  const set = J(`strategySetPortfolio({ annualTotal: 1200000, shares: { expand: 40, acquire: 15, kitchen: 15, brand: 15, digital: 15 } })`);
  expect(set.ok).toBe(true);
  expect(set.portfolio.monthlyTotal).toBe(100000);
  expect(cash()).toBe(before); // 定组合本身不扣钱，tick 才划
  const t1 = J('strategyV248Tick(gDay)');
  expect(t1.allocated).toBe(100000);
  expect(t1.returnTotal).toBe(0);
  expect(cash()).toBe(before - 100000);
  expect(J('strategyV248Tick(gDay)').allocated).toBe(0); // 同日重复 tick 不重复扣
  expect(cash()).toBe(before - 100000);
  let view = J('strategyPortfolioView()');
  const expand = view.directions.find(d => d.key === 'expand');
  expect(expand.invested).toBe(40000);
  expect(expand.monthlyAmount).toBe(40000);
  expect(view.spentYear).toBe(100000);
  expect(view.remainingYear).toBe(1100000);
  ev(g, 'gDay += 30');
  const t2 = J('strategyV248Tick(gDay)');
  expect(t2.allocated).toBe(100000);
  // 回报 = 已投 10 万按各方向年率 /12：40000*.10+15000*.08+15000*.09+15000*.06+15000*.11 = 逐方向取整 333+100+113+75+138=759
  expect(t2.returnTotal).toBe(759);
  expect(cash()).toBe(before - 200000 + 759);
  view = J('strategyPortfolioView()');
  expect(view.totalInvested).toBe(200000);
  expect(view.totalReturns).toBe(759);
  expect(view.directions.find(d => d.key === 'expand').progressText).toMatch(/还差/);
  // 停下后 tick 不再划钱
  expect(J('strategyStopPortfolio()').ok).toBe(true);
  ev(g, 'gDay += 60');
  expect(J('strategyV248Tick(gDay)').allocated).toBe(0);
});

test('投资组合：现金不够整月拦截不硬扣，拖满一月落空不欠账；一年划满封顶滚下一年', () => {
  ev(g, `strategySetPortfolio({ annualTotal: 1200000, shares: { expand: 100 } })`);
  ev(g, 'GAME.state.money.cash = 50000'); // 不够月划 10 万
  const t = J('strategyV248Tick(gDay)');
  expect(t.allocated).toBe(0);
  expect(t.blocked).toMatch(/拦下/);
  expect(cash()).toBe(50000);
  expect(J('strategyPortfolioView()').blockedCount).toBe(1);
  expect(J('strategyV248Tick(gDay)').allocated).toBe(0); // 同一笔不重复记拦截
  expect(J('strategyPortfolioView()').blockedCount).toBe(1);
  ev(g, 'gDay += 31'); // 拖满一个月落空
  J('strategyV248Tick(gDay)');
  let view = J('strategyPortfolioView()');
  expect(view.missedCount).toBe(1);
  expect(view.spentYear).toBe(0);
  // 有钱了照常划，跳一年 tick 追赶但一年不超过年度总额
  ev(g, 'GAME.state.money.cash = 5000000; gDay += 400');
  J('strategyV248Tick(gDay)');
  view = J('strategyPortfolioView()');
  expect(view.totalInvested).toBeLessThanOrEqual(1200000 + 100000); // 至多滚进下一年一笔
  expect(view.spentYear).toBeLessThanOrEqual(1200000);
});

test('门店评估：亏损/租约/安置/回收/售价按真数据算，免费只读', () => {
  const before = cash();
  const a = J('strategyExitAssess(2)');
  expect(a.losing).toBe(true);
  expect(a.monthlyRev).toBe(90000);
  expect(a.monthlyProfit).toBe(-12000);
  expect(a.leaseDaysLeft).toBe(200);
  expect(a.rentMonthly).toBe(14400); // 120㎡ × ¥120
  expect(a.close.penalty).toBe(28800);
  expect(a.close.severance).toBe(48000); // 10 人 × 4800
  expect(a.close.recovery).toBe(9000); // 开业 400 天，设备回收打七五折
  expect(a.close.netCost).toBe(67800);
  expect(a.sell.salePrice).toBeGreaterThan(0);
  expect(a.sell.netGain).toBe(a.sell.salePrice - a.sell.costs);
  expect(a.lines.join('')).toMatch(/持续亏损/);
  expect(a.lines.join('')).toMatch(/租约/);
  const healthy = J('strategyExitAssess(1)');
  expect(healthy.losing).toBe(false);
  expect(healthy.recommendation).toBe('留着经营');
  expect(J('strategyExitAssess(999)').ok).toBe(false);
  expect(cash()).toBe(before);
  expect(ev(g, 'GAME.state.projects.strategy')).toBeUndefined();
});

test('关店执行：无二次确认拒绝；确认后真关——现金/门店数/员工去向全变，重复关拒绝', () => {
  ev(g, `
    GAME.state.employees.list.push(
      { id: 9001, name: '甲', dept: 'ops', storeId: 2, status: '在职' },
      { id: 9002, name: '乙', dept: 'ops', storeId: 2, status: '在职' },
      { id: 9003, name: '丙', dept: 'ops', storeId: 2, status: '在职' },
      { id: 9004, name: '丁', dept: 'ops', storeId: 2, status: '在职' });
    GAME.state.platforms = { storefronts: [{ storeId: 2, status: '营业中' }, { storeId: 1, status: '营业中' }] };
  `);
  const before = cash();
  const noConfirm = J(`strategyExitStore(2, 'close')`);
  expect(noConfirm.ok).toBe(false);
  expect(noConfirm.needConfirm).toBe(true);
  expect(cash()).toBe(before);
  expect(ev(g, 'GAME.state.stores.list.length')).toBe(4);
  const r = J(`strategyExitStore(2, 'close', { confirm: true })`);
  expect(r.ok).toBe(true);
  expect(cash()).toBe(before - 67800);
  expect(ev(g, 'GAME.state.stores.total')).toBe(67);
  expect(ev(g, 'GAME.state.stores.list.some(s => s.id === 2)')).toBe(false);
  expect(ev(g, `GAME.sel.ourStoreCountByCity('上海')`)).toBe(1);
  expect(r.exit.transferred).toBe(2);
  expect(r.exit.released).toBe(2);
  expect(ev(g, `GAME.state.employees.list.filter(e => e.id >= 9001 && e.status === '离职').length`)).toBe(2);
  expect(ev(g, `GAME.state.employees.list.filter(e => e.id >= 9001 && e.storeId === 1).length`)).toBe(2);
  expect(ev(g, 'GAME.state.platforms.storefronts[0].status')).toBe('已关店');
  expect(ev(g, 'GAME.state.projects.strategy.v248.exits[0].mode')).toBe('close');
  expect(J(`strategyExitStore(2, 'close', { confirm: true })`).ok).toBe(false);
  expect(cash()).toBe(before - 67800);
});

test('售店执行：售价真入账、费用真出账、员工随店走；现金不够关店拒绝零副作用', () => {
  const a = J('strategyExitAssess(3)');
  const before = cash();
  const r = J(`strategyExitStore(3, 'sell', { confirm: true })`);
  expect(r.ok).toBe(true);
  expect(cash()).toBe(before + a.sell.netGain);
  expect(ev(g, 'GAME.state.stores.total')).toBe(67);
  expect(ev(g, 'GAME.state.stores.list.some(s => s.id === 3)')).toBe(false);
  expect(ev(g, 'GAME.state.projects.strategy.v248.exits[0].mode')).toBe('sell');
  // 现金不够关店：拒绝且店还在、钱没动
  ev(g, 'GAME.state.money.cash = 1000');
  const poor = J(`strategyExitStore(2, 'close', { confirm: true })`);
  expect(poor.ok).toBe(false);
  expect(poor.reason).toMatch(/还差/);
  expect(cash()).toBe(1000);
  expect(ev(g, 'GAME.state.stores.list.some(s => s.id === 2)')).toBe(true);
  expect(ev(g, 'GAME.state.stores.total')).toBe(67);
});

test('整城退出：逐店评估汇总与既有撤出口径一致，无确认拒绝，确认后真撤', () => {
  const before = cash();
  const a = J(`strategyExitCityAssess('上海')`);
  expect(a.rows.length).toBe(2);
  expect(a.totals.storeCount).toBe(2);
  expect(a.totals.penalty).toBe(a.rows.reduce((n, r) => n + r.close.penalty, 0));
  expect(a.totals.severance).toBe(a.rows.reduce((n, r) => n + r.close.severance, 0));
  expect(a.totals.netCost).toBe(a.totals.gross - a.totals.recovery);
  expect(a.losingCount).toBe(1);
  expect(cash()).toBe(before);
  expect(ev(g, 'GAME.state.projects.strategy')).toBeUndefined();
  const noConfirm = J(`strategyExitCity('上海')`);
  expect(noConfirm.ok).toBe(false);
  expect(noConfirm.needConfirm).toBe(true);
  expect(ev(g, 'GAME.state.stores.list.length')).toBe(4);
  const r = J(`strategyExitCity('上海', { confirm: true })`);
  expect(r.ok).toBe(true);
  expect(cash()).toBe(before - a.totals.netCost);
  expect(ev(g, 'GAME.state.stores.total')).toBe(66);
  expect(ev(g, `GAME.state.stores.list.some(s => s.city === '上海')`)).toBe(false);
  expect(ev(g, `GAME.sel.ourStoreCountByCity('上海')`)).toBe(0);
  expect(ev(g, 'GAME.state.projects.strategy.v248.exits[0].mode')).toBe('city');
  expect(J(`strategyExitCity('上海', { confirm: true })`).ok).toBe(false);
});

test('旧档：strategy 无 v248 懒补齐，克隆往返不丢，残缺 v248 自愈', () => {
  ev(g, `strategySetPlan('steady')`);
  expect(ev(g, 'GAME.state.projects.strategy.v248')).toBeUndefined();
  expect(J('strategyV248Tick(gDay)').idle).toBe(true);
  expect(ev(g, 'GAME.state.projects.strategy.v248')).toBeUndefined(); // tick 不给旧档落键
  ev(g, `strategySetPortfolio({ annualTotal: 600000, shares: { expand: 60, digital: 40 } }); strategyV248Tick(gDay);`);
  const saved = J('GAME.state.projects');
  expect(saved.strategy.v248.portfolio.spentYear).toBe(50000);
  const g2 = createGame(); ev(g2, 'seedTalent()');
  g2.__saved = saved;
  ev(g2, 'Object.keys(__saved).forEach(k => { GAME.state.projects[k] = JSON.parse(JSON.stringify(__saved[k])); });');
  const view = JSON.parse(ev(g2, 'JSON.stringify(strategyPortfolioView())'));
  expect(view.totalInvested).toBe(50000);
  expect(view.directions.find(d => d.key === 'expand').invested).toBe(30000);
  // 残缺记录自愈不崩
  ev(g2, `GAME.state.projects.strategy.v248 = { portfolio: { annualTotal: 'x', shares: { expand: 3 } }, ledger: 'bad' }`);
  expect(JSON.parse(ev(g2, 'JSON.stringify(strategyPortfolioView())')).hasPortfolio).toBe(false);
  expect(JSON.parse(ev(g2, 'JSON.stringify(strategyV248Tick(gDay))')).ok).toBe(true);
});

test('界面：三张卡并入战略页，文案只写经营的事', () => {
  ev(g, `strategySetPlan('push');
    strategySetPortfolio({ annualTotal: 1200000, shares: { expand: 40, acquire: 15, kitchen: 15, brand: 15, digital: 15 } });
    strategyV248Tick(gDay);`);
  const html = ev(g, `(() => { const el = { innerHTML: '', querySelectorAll: () => [], querySelector: () => null }; renderStrategyPlan(el, null, null); return el.innerHTML; })()`);
  for (const t of ['滚动修编', '战略投资组合', '门店去留', '新开门店', '收购并购', '中央厨房', '品牌营销', '数字化', '免费评估这家店', '评估整城退出', '逐月划']) {
    expect(html).toContain(t);
  }
  for (const bad of ['架构', '状态机', '决策引擎', '规则引擎', 'GOAP', 'Utility AI', 'LLM', '模型口径', '内部模型', '指挥中心', '工作台', '三层']) {
    expect(html).not.toContain(bad);
  }
  const solo = ev(g, `(() => { const el = { innerHTML: '', querySelectorAll: () => [], querySelector: () => null }; renderStrategyV248(el, null, null); return el.innerHTML; })()`);
  expect(solo).toContain('战略投资组合');
  expect(ev(g, 'typeof GAME.mut.strategy.rollingRevise')).toBe('function');
  expect(ev(g, 'typeof GAME.mut.strategy.tick248')).toBe('function');
  expect(ev(g, 'typeof GAME.mut.strategy.exitStore')).toBe('function');
});

test('投资组合接既有系统：品牌方向真投进营销、只扣一次钱', () => {
  runInContext(fs.readFileSync(path.join(SB, 'brands/brands.js'), 'utf8'), g, { filename: 'brands.js' });
  const before = cash();
  ev(g, `strategySetPortfolio({ annualTotal: 1200000, shares: { brand: 100 } })`);
  const t = J('strategyV248Tick(gDay)');
  expect(t.allocated).toBe(100000);
  expect(cash()).toBe(before - 100000); // 品牌营销自己花钱，这里不重复扣
  const main = J(`(GAME.state.brands.list || []).find(b => b.id === 'main')`);
  expect(main.asset.marketingTotal).toBe(100000);
  expect(main.asset.awareness).toBeGreaterThan(0);
  expect(ev(g, 'GAME.state.projects.strategy.v248.ledger[0].text')).toMatch(/已投进品牌营销/);
});
