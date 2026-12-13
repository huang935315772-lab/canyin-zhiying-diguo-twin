/* v2.49 遗留收尾（组 D）：战略组合直连执行通道 / 旧战略接口
 * 收费化 / 子品牌关停转让处置可选招牌。全部真账：划拨真扣、
 * 转投真转不双计、修编开会真扣钱、转让逐店真账；默认开局与
 * 旧档查看零变化不落键。 */
import { test, expect, beforeEach } from 'vitest';
import { createGame, ev } from './harness.js';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const load = (g, f) => runInContext(fs.readFileSync(path.join(SB, f), 'utf8'), g, { filename: f });

let g;
const J = (code) => JSON.parse(ev(g, `JSON.stringify(${code})`));
const cash = () => ev(g, 'GAME.state.money.cash');

function seedStores(cashAmt = 5000000) {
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

/* 年投 360 万：月划 30 万，新开门店 15 万 / 收购 7.5 万 / 中央厨房 7.5 万 */
function seedPortfolio() {
  ev(g, `strategySetPortfolio({ annualTotal: 3600000, shares: { expand: 50, acquire: 25, kitchen: 25 } })`);
  return J('strategyV248Tick(gDay)');
}

/* ---------- 1. 旧战略接口收费化 ---------- */

test('旧接口：首次定目标免费，已有目标换档/改数未满 180 天拒绝零副作用', () => {
  const before = cash();
  const first = J(`strategySetPlan('push')`);
  expect(first.ok).toBe(true);
  expect(cash()).toBe(before); // 首次定目标不收费
  const targets0 = J('strategyState().plan.targets');
  const swap = J(`strategySetPlan('leap')`);
  expect(swap.ok).toBe(false);
  expect(swap.msg).toMatch(/180/);
  const revise = J(`strategyReviseTargets({ stores: 200, annualRev: 120000000, marginRate: 8, cities: 6 }, '想改就改')`);
  expect(revise.ok).toBe(false);
  expect(revise.msg).toMatch(/180/);
  expect(cash()).toBe(before);
  expect(J('strategyState().plan.targets')).toEqual(targets0);
  expect(ev(g, 'GAME.state.projects.strategy.v248')).toBeUndefined(); // 拒绝不落键
});

test('旧接口：满 180 天走滚动修编同口径——开会扣 ¥30,000、留痕、不能连改', () => {
  ev(g, `strategySetPlan('push')`);
  const before = cash();
  ev(g, 'gDay += 180');
  const r = J(`strategyReviseTargets({ stores: 140, annualRev: 80000000, marginRate: 7, cities: 6 }, '租金涨得比预期快')`);
  expect(r.ok).toBe(true);
  expect(r.cost).toBe(30000);
  expect(cash()).toBe(before - 30000);
  expect(r.plan.targets.stores).toBe(140);
  expect(r.plan.revisions[0].kind).toBe('滚动修编');
  expect(r.plan.revisions[0].reason).toBe('租金涨得比预期快');
  expect(r.plan.revisions[0].cost).toBe(30000);
  expect(ev(g, 'GAME.state.projects.strategy.v248.reviseCount')).toBe(1);
  // 刚修编完，旧接口也不能连着再改
  expect(J(`strategySetPlan('leap')`).ok).toBe(false);
  expect(cash()).toBe(before - 30000);
  // 再满 180 天，换档同样开会收费
  ev(g, 'gDay += 180');
  const swap = J(`strategySetPlan('steady')`);
  expect(swap.ok).toBe(true);
  expect(swap.cost).toBe(30000);
  expect(cash()).toBe(before - 60000);
  expect(swap.plan.revisions[0].reason).toMatch(/重新选定野心档位/);
});

test('旧接口：现金不够开会拒绝零副作用；没目标时修订拒绝不落键', () => {
  expect(J(`strategyReviseTargets({ stores: 100 }, '没目标')`).ok).toBe(false);
  expect(ev(g, 'GAME.state.projects.strategy')).toBeUndefined();
  ev(g, `strategySetPlan('push'); gDay += 180; GAME.state.money.cash = 10000;`);
  const targets0 = J('strategyState().plan.targets');
  const poor = J(`strategyReviseTargets({ stores: 140, annualRev: 80000000, marginRate: 7, cities: 6 }, '没钱开会')`);
  expect(poor.ok).toBe(false);
  expect(poor.msg).toMatch(/30,000/);
  expect(cash()).toBe(10000);
  expect(J('strategyState().plan.targets')).toEqual(targets0);
  expect(ev(g, 'GAME.state.projects.strategy.v248')).toBeUndefined();
});

/* ---------- 2. 组合直连：新开门店 → 扩张立项 ---------- */

test('扩张直连：预填城市/家数/预算，一键立项真转，预算审核只付一次', () => {
  const before = cash();
  // 没组合时查看预填零变化不落键
  expect(J('strategyDeployView()').expand.available).toBe(0);
  expect(ev(g, 'GAME.state.projects.strategy')).toBeUndefined();
  const t = seedPortfolio();
  expect(t.allocated).toBe(300000);
  expect(cash()).toBe(before - 300000);
  const draft = J('strategyExpandDraft()');
  expect(draft.available).toBe(150000);
  expect(draft.count).toBe(1);            // 15 万够开 1 家（单店 11.6 万）
  expect(draft.budget).toBe(116000);
  expect(draft.perStore).toBe(116000);
  expect(draft.cities).toContain(draft.city);
  const r = J(`strategyDeployExpand({ city: '广州', count: 1 })`);
  expect(r.ok).toBe(true);
  expect(r.amount).toBe(116000);
  expect(r.plan).toMatchObject({ city: '广州', count: 1, cost: 116000 });
  expect(cash()).toBe(before - 300000 + 116000); // 专款放回账上等预算审核付
  expect(ev(g, 'PLANS[0].strategyBudget')).toBe(116000);
  expect(ev(g, 'PLANS[0].fundedBy')).toMatch(/新开门店/);
  const view = J('strategyPortfolioView()');
  const expand = view.directions.find(d => d.key === 'expand');
  expect(expand.invested).toBe(150000);
  expect(expand.deployed).toBe(116000);
  expect(expand.available).toBe(34000);
  expect(view.ledger[0].kind).toBe('组合转投');
  // 可用额只剩 3.4 万，再立一家拒绝，计划数与现金都不动
  const again = J(`strategyDeployExpand({ city: '广州', count: 1 })`);
  expect(again.ok).toBe(false);
  expect(ev(g, 'PLANS.length')).toBe(1);
  expect(cash()).toBe(before - 300000 + 116000);
  // 推进到预算审核并批准：预算真付 11.6 万，整条链现金只出一次
  ev(g, `approvePlanStage(PLANS[0]); advancePlan(PLANS[0], 99);`);
  expect(ev(g, 'PLANS[0].cur')).toBe(3);
  ev(g, 'approvePlanStage(PLANS[0])');
  expect(ev(g, 'PLANS[0].spent')).toBe(116000);
  expect(cash()).toBe(before - 300000);
});

test('扩张直连：已转投的钱不再回组合回报，未转投的照常回', () => {
  seedPortfolio();
  ev(g, `strategyDeployExpand({ city: '广州', count: 1 })`);
  ev(g, 'gDay += 30');
  const t2 = J('strategyV248Tick(gDay)');
  // 回报基数 = 已投 − 已转投：新开 (150000−116000)×10%/12=283，
  // 收购 75000×8%/12=500，中央厨房 75000×9%/12=563，合计 1346
  expect(t2.returnTotal).toBe(1346);
  expect(t2.allocated).toBe(300000);
});

/* ---------- 3. 组合直连：收购 → 并购基金 / 意向金 ---------- */

test('收购直连：转并购基金真账，指定交易备意向金，签约后日界对账抵定金', () => {
  const before = cash();
  seedPortfolio();
  const bad = J(`strategyDeployAcquire({ amount: 999999 })`);
  expect(bad.ok).toBe(false);
  expect(cash()).toBe(before - 300000);
  const r = J(`strategyDeployAcquire({ amount: 50000 })`);
  expect(r.ok).toBe(true);
  expect(r.fundBalance).toBe(50000);
  expect(r.availableAfter).toBe(25000);
  expect(cash()).toBe(before - 300000 + 50000);
  // 指定一笔交易备意向金
  ev(g, `GAME.state.acquire = { deals: [{ id: 'D1', stage: '已接受', targetName: '老街面馆', depositC: 0 }] };`);
  const noDeal = J(`strategyDeployAcquire({ amount: 10000, dealId: 'NOPE' })`);
  expect(noDeal.ok).toBe(false);
  expect(J('strategyPortfolioView()').acquireFund.balance).toBe(50000);
  const intent = J(`strategyDeployAcquire({ amount: 20000, dealId: 'D1' })`);
  expect(intent.ok).toBe(true);
  expect(intent.fundBalance).toBe(70000);
  expect(intent.intent.state).toBe('意向金已备');
  expect(ev(g, 'GAME.state.acquire.deals[0].stratIntent.amount')).toBe(20000);
  expect(ev(g, 'GAME.state.acquire.stratFund.balance')).toBe(70000);
  // 交易签约付了定金 ¥20,000，日界对账把备的意向金抵掉，现金不再动
  ev(g, `GAME.state.acquire.deals[0].stage = '已签约'; GAME.state.acquire.deals[0].depositC = 2000000;`);
  const cashBeforeTick = cash();
  const tick = J('strategyV248Tick(gDay)');
  expect(tick.fundReconciled).toBe(1);
  expect(cash()).toBe(cashBeforeTick);
  const fund = J('strategyPortfolioView()').acquireFund;
  expect(fund.balance).toBe(50000);
  expect(fund.intents[0].state).toBe('已抵收购定金');
  expect(fund.intents[0].used).toBe(20000);
  // 重复 tick 不重复对账
  expect(J('strategyV248Tick(gDay)').fundReconciled).toBe(0);
  expect(J('strategyPortfolioView()').acquireFund.balance).toBe(50000);
});

/* ---------- 4. 组合直连：中央厨房 → 扩产 ---------- */

test('央厨直连：转扩产投入报上加产线，造价封顶不多转，可用额扣清', () => {
  load(g, 'geobase.js');
  load(g, 'kitchen/kitchen.js');
  ev(g, `kitchenState().kitchens.push({ id: 'kT', name: '测试厂', city: '广州', parkId: 'panyu',
    rentMonthly: 112000, area: 4000, capacityPerDay: 6000, shifts: 1, radiusKm: 150,
    lat: 22.940, lng: 113.360, state: '投产', fleetMode: null, franchiseReservePct: 0 });`);
  const before = cash();
  seedPortfolio();
  // 加一条产线造价 = 6000×50%×¥300 = ¥900,000，方向只有 7.5 万，全转
  const r = J(`strategyDeployKitchen({ kitchenId: 'kT', kind: 'line' })`);
  expect(r.ok).toBe(true);
  expect(r.amount).toBe(75000);
  expect(r.expansion.cost).toBe(900000);
  expect(r.expansion.label).toMatch(/测试厂加一条产线/);
  expect(cash()).toBe(before - 300000 + 75000);
  expect(ev(g, `kitchenState().expansions[0].strategyBudget`)).toBe(75000);
  expect(ev(g, `kitchenState().expansions[0].fundedBy`)).toMatch(/中央厨房/);
  const kitchen = J('strategyPortfolioView()').directions.find(d => d.key === 'kitchen');
  expect(kitchen.deployed).toBe(75000);
  expect(kitchen.available).toBe(0);
  // 可用额扣清，再转拒绝，不重复报扩产
  expect(J(`strategyDeployKitchen({ kitchenId: 'kT' })`).ok).toBe(false);
  expect(ev(g, 'kitchenState().expansions.length')).toBe(1);
});

test('央厨直连：扩产入口不在场/没有投产的厂时拒绝零副作用', () => {
  const before = cash();
  seedPortfolio();
  const noEntry = J('strategyDeployKitchen({})'); // 本沙箱没加载中央厨房
  expect(noEntry.ok).toBe(false);
  expect(noEntry.reason).toBe('扩产未接');
  expect(cash()).toBe(before - 300000);
  expect(J('strategyPortfolioView()').directions.find(d => d.key === 'kitchen').available).toBe(75000);
  load(g, 'geobase.js');
  load(g, 'kitchen/kitchen.js');
  ev(g, 'kitchenState().kitchens = kitchenState().kitchens.filter(k => k.state !== "投产")');
  const noPlant = J('strategyDeployKitchen({})');
  expect(noPlant.ok).toBe(false);
  expect(cash()).toBe(before - 300000);
});

/* ---------- 5. 旧档：没有 deployed / 并购基金也能读能转 ---------- */

test('旧档：组合无转投记录懒补齐，克隆往返后可用额与转投不丢', () => {
  seedPortfolio();
  ev(g, `strategyDeployAcquire({ amount: 30000 })`);
  const saved = J('GAME.state.projects');
  // 模拟 v2.48 旧档：抹掉 v2.49 新字段
  delete saved.strategy.v248.portfolio.deployed;
  delete saved.strategy.v248.acquireFund;
  const g2 = createGame(); ev(g2, 'seedTalent()');
  g2.__saved = saved;
  ev(g2, 'Object.keys(__saved).forEach(k => { GAME.state.projects[k] = JSON.parse(JSON.stringify(__saved[k])); });');
  const view = JSON.parse(ev(g2, 'JSON.stringify(strategyPortfolioView())'));
  expect(view.directions.find(d => d.key === 'acquire').available).toBe(75000); // 旧档没转投记录，可用额=已投
  expect(view.acquireFund.balance).toBe(0);
  const r = JSON.parse(ev(g2, `JSON.stringify(strategyDeployExpand({ city: '广州', count: 1 }))`));
  expect(r.ok).toBe(true);
  expect(r.availableAfter).toBe(34000);
});

/* ---------- 6. 子品牌关停转让处置可选招牌 ---------- */

function brandGame() {
  const bg = createGame();
  load(bg, 'brands/brands.js');
  load(bg, 'franchise/franchise.js');
  ev(bg, 'seedTalent()');
  ev(bg, `GAME.state.money.cash = 5000000;
    GAME.state.stores.total = 68; GAME.state.stores.gz = 8;
    GAME.state.stores.list = [
      { id: 101, name: '老广记·海岸城店', city: '深圳', zone: '海岸城', kind: '粤菜', revenue: 6100, profit: 600, health: 84, rating: 4.4, staff: 10, area: 150, status: '营业中' },
      { id: 102, name: '老广记·福田中心店', city: '深圳', zone: '福田中心', kind: '粤菜', revenue: 5800, profit: 400, health: 80, rating: 4.3, staff: 9, area: 140, status: '营业中' },
      { id: 103, name: '蜀香记·春熙路店', city: '成都', zone: '春熙路', kind: '川菜', revenue: 5900, profit: 450, health: 85, rating: 4.4, staff: 10, area: 155, status: '营业中' },
      { id: 104, name: '蜀香记·宽窄巷子店', city: '成都', zone: '宽窄巷子', kind: '川菜', revenue: 5600, profit: 420, health: 83, rating: 4.3, staff: 9, area: 145, status: '营业中' }
    ];`);
  const accept = (id, name, kind, storeIds) => {
    const r = ev(bg, `GAME.mut.brands.acceptHandover(${JSON.stringify({
      brandId: id, name, kind, positioning: '经营稳定的社区店', priceIdx: 1, quality: 72,
      segAffinity: {}, storeIds, storeCount: storeIds.length, recentPL: 1,
      keyPeople: [name + '店长'], menuKeep: [], reviewNote: '', earnoutRef: null,
    })})`);
    if (!r.ok) throw new Error('accept failed: ' + JSON.stringify(r));
    return r.brand.id;
  };
  const subId = accept('acq-lgj', '老广记', '粤菜', [101, 102]);
  const otherId = accept('acq-sxj', '蜀香记', '川菜', [103, 104]);
  ev(bg, `GAME.state.franchise = {
    enabled: true, filed: true, seq: 20, _day: GAME.state.time.day,
    quota: [], candidates: [], ledger: [], disputes: [], regionConflicts: [],
    conferences: [], agents: [], transfers: [{ id: 'FRTR1', storeId: 'FRS1', storeName: '老广记·天河加盟店', state: '挂牌中', brandId: '${subId}', brandName: '老广记' }],
    settlements: {}, deposits: { FRP1: 150000 },
    partners: [{ id: 'FRP1', candId: 'FRC1', contractId: 'FR-HT-1', signedDay: GAME.state.time.day,
      termYears: 5, contractEndDay: GAME.state.time.day + 1825, city: '广州', zone: '天河',
      tier: 'T1', fee: 200000, deposit: 150000, stage: '已开业', state: '履约中',
      storeId: 'FRS1', brandId: '${subId}', brandName: '老广记' }],
    stores: [{ id: 'FRS1', partnerId: 'FRP1', name: '老广记·天河加盟店', city: '广州', zone: '天河',
      state: '营业中', brandId: '${subId}', brandName: '老广记', partnerName: '陈国强',
      estRev: 200000, lastRev: 200000, arrears: 20000, arrearsSinceDay: GAME.state.time.day }] };`);
  return { bg, subId, otherId };
}

test('转让可选招牌：换挂其他子品牌逐店真账，招牌归属带到门店与估值计数', () => {
  const { bg, subId, otherId } = brandGame();
  const bcash = () => ev(bg, 'GAME.state.money.cash');
  expect(ev(bg, `GAME.sel.brandValue('${otherId}').franchiseCount`)).toBe(0);
  expect(ev(bg, `GAME.sel.brandValue('${subId}').franchiseCount`)).toBe(1);
  const cash0 = bcash();
  const r = ev(bg, `GAME.mut.brands.shutdownFranchiseDispose('${subId}', 'FRS1', 'transfer',
    { buyerName: '刘建军', targetBrandId: '${otherId}' })`);
  expect(r.ok).toBe(true);
  expect(r.targetBrandId).toBe(otherId);
  expect(r.targetBrandName).toBe('蜀香记');
  expect(r.price).toBe(700000);          // 月报数 20 万×3.6 − 欠款 2 万
  expect(r.serviceFee).toBe(21000);
  expect(r.arrearsSettled).toBe(20000);
  expect(bcash()).toBe(cash0 + 21000 + 20000);
  const store = ev(bg, 'GAME.state.franchise.stores[0]');
  expect(store.brandId).toBe(otherId);
  expect(store.brandName).toBe('蜀香记');
  expect(store.name).toBe('蜀香记·天河加盟店');
  expect(store.partnerName).toBe('刘建军');
  expect(store.brandHistory[store.brandHistory.length - 1].toBrandId).toBe(otherId);
  const newPt = ev(bg, `GAME.state.franchise.partners.find(p => p.id === '${r.partner.id}')`);
  expect(newPt.brandId).toBe(otherId);
  expect(newPt.brandName).toBe('蜀香记');
  expect(ev(bg, `GAME.state.franchise.candidates.find(c => c.id === '${newPt.candId}').brandId`)).toBe(otherId);
  expect(ev(bg, `GAME.state.franchise.deposits['${r.partner.id}']`)).toBe(150000);
  expect(ev(bg, 'GAME.state.franchise.transfers[0].storeName')).toBe('蜀香记·天河加盟店');
  expect(ev(bg, 'GAME.state.franchise.transfers[0].brandId')).toBe(otherId);
  // 品牌估值计数跟着招牌走：蜀香记 +1，行无疆不沾，老广记清零
  expect(ev(bg, `GAME.sel.brandValue('${otherId}').franchiseCount`)).toBe(1);
  expect(ev(bg, `GAME.sel.brandValue('main').franchiseCount`)).toBe(0);
  expect(ev(bg, `GAME.sel.brandValue('${subId}').franchiseCount`)).toBe(0);
  expect(r.remaining).toBe(0);
});

test('转让可选招牌：选错招牌整笔拒绝零副作用，不选默认换挂行无疆', () => {
  const { bg, subId } = brandGame();
  const bcash = () => ev(bg, 'GAME.state.money.cash');
  const cash0 = bcash();
  for (const badTarget of [subId, 'nope']) {
    const r = ev(bg, `GAME.mut.brands.shutdownFranchiseDispose('${subId}', 'FRS1', 'transfer',
      { targetBrandId: '${badTarget}' })`);
    expect(r.ok).toBe(false);
  }
  expect(bcash()).toBe(cash0);
  expect(ev(bg, 'GAME.state.franchise.stores[0].brandId')).toBe(subId);
  expect(ev(bg, 'GAME.state.franchise.stores[0].partnerName')).toBe('陈国强');
  expect(ev(bg, 'GAME.state.franchise.partners.length')).toBe(1);
  expect(ev(bg, 'GAME.state.franchise.deposits.FRP1')).toBe(150000);
  // 不选招牌：照旧默认换挂行无疆
  const r = ev(bg, `GAME.mut.brands.shutdownFranchiseDispose('${subId}', 'FRS1', 'transfer', { buyerName: '刘建军' })`);
  expect(r.ok).toBe(true);
  expect(r.targetBrandId).toBe('main');
  expect(ev(bg, 'GAME.state.franchise.stores[0].name')).toBe('行无疆·天河加盟店');
  expect(ev(bg, `GAME.sel.brandValue('main').franchiseCount`)).toBe(1);
});

/* ---------- 7. 界面文案 ---------- */

test('界面：转投与修编收费都在页面上，文案只写游戏世界的事', () => {
  ev(g, `strategySetPlan('push')`);
  seedPortfolio();
  const html = ev(g, `(() => { const el = { innerHTML: '', querySelectorAll: () => [], querySelector: () => null }; renderStrategyPlan(el, null, null); return el.innerHTML; })()`);
  for (const t of ['转扩张预算并立项', '转入并购基金', '转扩产投入', '并购基金备着',
    '新开门店还能转', '换一档野心也算修编', '满 180 天']) {
    expect(html).toContain(t);
  }
  for (const bad of ['架构', '状态机', '决策引擎', '规则引擎', 'GOAP', 'Utility AI', 'LLM',
    '模型口径', '内部模型', '指挥中心', '工作台', '三层', '接口']) {
    expect(html).not.toContain(bad);
  }
  expect(ev(g, 'typeof GAME.mut.strategy.deployExpand')).toBe('function');
  expect(ev(g, 'typeof GAME.mut.strategy.deployAcquire')).toBe('function');
  expect(ev(g, 'typeof GAME.mut.strategy.deployKitchen')).toBe('function');
  expect(ev(g, 'typeof GAME.mut.strategy.expandDraft')).toBe('function');
});
