/* twin v3.21 深查 A 组（v3.18-v3.20 新系统）：数值刷取、拦截绕过、
 * 重复结算、跳天不一致、坏数据/原型键、拒绝零副作用、封顶防双计。
 * 每条先红后绿；开局零变化由既有 v318-v320 用例守。 */
import { test, expect } from 'vitest';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createGame, ev } from './harness.js';
import { createGameWithNewMods } from './newmods-harness.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const load = (g, f) => runInContext(fs.readFileSync(path.join(SB, f), 'utf8'), g, { filename: f });
const J = (g, code) => JSON.parse(ev(g, `JSON.stringify(${code})`));
const cash = g => ev(g, 'GAME.state.money.cash');

/* ---------- v3.18 订单农业 ---------- */
test('农场坏档：超长合同读价不认、零定金合同清洗后定金回名册数', () => {
  const g = createGame();
  load(g, 'dyncity.js');
  ev(g, `GAME.state.inventory.scmOps = { farm: { contracts: {
    'farm-pork': { baseId: 'farm-pork', inv: '五花肉（冷鲜）', lockedPrice: 10,
      deposit: 0, startDay: 214, endDay: 99999, docNo: 'X', renewCount: 0 } } } };`);
  // 没打开供应链页清洗前，读价也不能认这份跨度离谱的合同
  expect(ev(g, `scmFarmPriceView('五花肉（冷鲜）', 214, 20)`)).toBeNull();
  const info = J(g, 'scmOpsInfo()');
  const row = info.farm.rows.find(r => r.id === 'farm-pork');
  // 跨度超限整笔作废，或定金被抬回名册数，二者必居其一，不能零定金白锁价
  expect(row.state === '未签约' || row.heldDeposit === 30000).toBe(true);
});

test('农场续约：合同还没开始不能提前续约改起算日', () => {
  const g = createGame();
  load(g, 'dyncity.js');
  ev(g, `GAME.state.inventory.scmOps = { farm: { contracts: {
    'farm-veg': { baseId: 'farm-veg', inv: '青菜（时令）', lockedPrice: 4,
      deposit: 8000, startDay: 230, endDay: 240, docNo: 'X', renewCount: 0 } } } };`);
  J(g, 'scmOpsInfo()'); // 先清洗落账
  const r = J(g, `scmFarmRenew('farm-veg', {})`);
  expect(r.ok).toBe(false);
});

/* ---------- v3.18 卫星厨房 ---------- */
function satGame() {
  const g = createGame();
  load(g, 'delivery.js'); load(g, 'competition/rivals.js'); load(g, 'platform/platforms.js');
  ev(g, 'seedTalent(); GAME.state.money.cash = 2000000; GAME.state.stores.list.length = 0;');
  const c = J(g, `_satKitchenSiteCoord('广州', '科学城')`);
  ev(g, `GAME.state.stores.list.push({ id: 1, name: '行无疆·广州1店', city: '广州',
    status: '营业中', staff: 14, area: 220, revenue: 6500, lat: ${c[0]}, lng: ${c[1]} })`);
  return g;
}

test('卫星厨房原型键城市不抛错、预付到期日钳制、同商圈重复营业只留一座', () => {
  const g = satGame();
  expect(J(g, `satKitchenPreview('constructor', 'x')`).ok).toBe(false);
  expect(J(g, `satKitchenPreview('__proto__', 'x')`).ok).toBe(false);
  ev(g, `satKitchenRestore({ v: 1, seq: 2, list: [
    { id: 'sat-1', city: '广州', area: '科学城', status: '营业中', areaSqm: 40,
      rentMonthly: 3600, openDay: 214, prepaidThroughDay: 99999, anchorId: 1,
      anchorName: '行无疆·广州1店' },
    { id: 'sat-2', city: '广州', area: '科学城', status: '营业中', areaSqm: 40,
      rentMonthly: 3600, openDay: 214, prepaidThroughDay: 99999, anchorId: 1,
      anchorName: '行无疆·广州1店' },
    { id: 'sat-3', city: 'constructor', area: 'x', status: '营业中' } ] })`);
  const info = J(g, 'satKitchenInfo()');
  expect(info.openCount).toBe(1);
  expect(ev(g, 'GAME.state.cross.satKitchen.list[0].prepaidThroughDay'))
    .toBeLessThanOrEqual(214 + 29);
});

test('卫星厨房挂靠大店关了就停单，租金照扣不白拿增量', () => {
  const g = satGame();
  expect(J(g, `satKitchenOpen('广州', '科学城')`).ok).toBe(true);
  expect(ev(g, 'satKitchenFactor()')).toBeCloseTo(1.04, 6);
  ev(g, `GAME.state.stores.list[0].status = '已关店'`);
  expect(ev(g, 'satKitchenFactor()')).toBe(1);
  const info = J(g, 'satKitchenInfo()');
  expect(info.kitchens[0].warnings.join('')).toContain('挂靠');
});

/* ---------- v3.18 IP 联名 ---------- */
function ipGame() {
  const g = createGameWithNewMods();
  load(g, 'marketing/abtest.js');
  load(g, 'crisis/crisis.js');
  ev(g, `GAME.state.time.day = 214;
    GAME.state.stores.list = [
      { id: 1, name: '行无疆·广州1店', city: '广州', status: '营业中', revenue: 9000, health: 90 },
      { id: 2, name: '行无疆·客村店', city: '广州', status: '营业中', revenue: 7000, health: 88 } ];
    GAME.state.money.cash = 2000000;
    custState(); GAME.state.customers.pending = [];`);
  return g;
}
function ipScheduleOk(g, ip = 'miaozhanggui', opts = `{ days: 7, startOffset: 3, merchTier: 'lean' }`) {
  const r = J(g, `GAME.mut.brand.ipSchedule('${ip}', ${opts})`);
  expect(r.ok).toBe(true);
  const id = r.campaign.id;
  expect(J(g, `GAME.mut.brand.ipReviewCreative('${id}', '行无疆和联名角色一起开场，套餐送限定周边，暗号日对暗号多送一份，欢迎来尝。')`).ok).toBe(true);
  return id;
}
const impulseSum = g => ev(g, `GAME.state.customers.pending.reduce((n, p) => n + (p.delta || 0), 0)`);

test('IP声望不叠加：付钱未开场取消不给印象，反复排期取消刷不出声望；开场日只给一次', () => {
  const g = ipGame();
  for (let i = 0; i < 3; i++) {
    const id = ipScheduleOk(g);
    expect(J(g, `GAME.mut.brand.ipLaunch('${id}')`).ok).toBe(true);
    expect(J(g, `GAME.mut.brand.ipCancel('${id}')`).ok).toBe(true);
  }
  expect(impulseSum(g)).toBe(0);
  const id = ipScheduleOk(g);
  expect(J(g, `GAME.mut.brand.ipLaunch('${id}')`).ok).toBe(true);
  expect(impulseSum(g)).toBe(0); // 还没开场
  ev(g, 'GAME.state.time.day = 217; abDayTick(217);');
  const once = impulseSum(g);
  expect(once).toBeGreaterThan(0);
  ev(g, 'GAME.state.time.day = 218; abDayTick(218);');
  expect(impulseSum(g)).toBe(once); // 不重复给
});

test('IP迟付顺延不撞另一场：顺延后与已排活动重叠则付钱前拒绝零副作用', () => {
  const g = ipGame();
  const a = ipScheduleOk(g, 'miaozhanggui', `{ days: 7, startOffset: 3, merchTier: 'lean' }`); // 217-223
  ipScheduleOk(g, 'xingtu', `{ days: 7, startOffset: 14, merchTier: 'lean' }`); // 228-234
  ev(g, 'GAME.state.time.day = 224;'); // A 已过开场日，付钱顺延到 225-231 与 B 重叠
  const cash0 = cash(g);
  const r = J(g, `GAME.mut.brand.ipLaunch('${a}')`);
  expect(r.ok).toBe(false);
  expect(cash(g)).toBe(cash0);
});

test('IP坏档清洗：超长档期/天价流量/零授权费收回名册口径', () => {
  const g = ipGame();
  ev(g, `abBrandState().ipCollabs = [{ id: 'ipX', ipKey: 'miaozhanggui', status: '进行中',
    days: 30, startDay: 214, endDay: 9999, codeDay: 9999, licenseFee: 0,
    merchStock: 100, merchCost: 0, merchGiven: 0, merchLeft: 100, cost: 0,
    traffic: 0.2, codeTraffic: 0.1, daily: [{ day: 214, orders: 1, revenue: 1 },
    { day: 214, orders: 1, revenue: 1 }] }];`);
  const list = J(g, 'abIpList()');
  expect(list[0].endDay - list[0].startDay).toBeLessThanOrEqual(13);
  expect(list[0].traffic).toBeLessThanOrEqual(0.07);
  expect(list[0].licenseFee).toBe(50000);
  expect(list[0].daily.length).toBe(1);
});

/* ---------- v3.19 供应商账期 ---------- */
function payGame(cashAmt = 20000000) {
  const g = createGame();
  load(g, 'scfinance.js');
  ev(g, `GAME.state.money.cash = ${cashAmt};
    GAME.state.kitchen = { suppliers: [
      { id: 'sup1', name: '华南食材', rel: 70 }, { id: 'sup2', name: '珠江冷链', rel: 60 } ] };`);
  return g;
}

test('账期现结大额也过大额门：被拦一分不动', () => {
  const g = payGame();
  ev(g, `governanceMajorExecuteGate = function (kind, amount, opts) {
      return amount >= 500000 && !(opts && opts.founderConfirmed)
        ? { ok: false, needFounderConfirm: true, founderMustDecide: true,
            blockedBy: ['founder'], reason: '这件大事须你亲手拍板' } : null; };`);
  expect(J(g, `GAME.mut.scfinance.setPayTermsTier('cash')`).ok).toBe(true);
  const cash0 = cash(g);
  const r = J(g, `GAME.mut.scfinance.recordDailyPayable('sup1', 1000000, { ref: 'PO-BIG' })`);
  expect(r.ok).toBe(false);
  expect(cash(g)).toBe(cash0);
});

test('账期现结折扣封顶不被台账截断洗掉：小单刷满台账后额度仍记着', () => {
  const g = payGame(50000000);
  expect(J(g, `GAME.mut.scfinance.setPayTermsTier('cash')`).ok).toBe(true);
  const big = J(g, `GAME.mut.scfinance.recordDailyPayable('sup1', 2000000, { ref: 'PO-CAP' })`);
  expect(big.discountYuan).toBe(20000);
  for (let i = 0; i < 305; i++) {
    J(g, `GAME.mut.scfinance.recordDailyPayable('sup1', 100, { ref: 'PO-S${i}' })`);
  }
  const info = J(g, 'scfPayTermsInfo()');
  expect(info.discountUsed30Yuan).toBeGreaterThanOrEqual(20000);
  expect(info.discountRoom30Yuan).toBeLessThanOrEqual(80000);
});

test('账期跳天逾期：罚息按逾期天数计、关系受损只记一次不漏记', () => {
  const g = payGame(2000000);
  expect(J(g, `GAME.mut.scfinance.recordDailyPayable('sup1', 100000, { ref: 'PO-J' })`).ok).toBe(true);
  ev(g, 'GAME.state.money.cash = 0; GAME.state.scfinance.lastTickDay = 250;');
  ev(g, 'scfinanceV254Tick(254)'); // 到期 244，跳过到期日直接到逾期 10 天
  const info = J(g, 'scfPayTermsInfo()');
  expect(info.entries[0].status).toBe('逾期');
  expect(info.entries[0].penaltyOwedYuan).toBe(500); // 100000×0.05%×10 天
  expect(ev(g, 'GAME.state.kitchen.suppliers[0].rel')).toBe(68);
  ev(g, 'scfinanceV254Tick(255)');
  expect(ev(g, 'GAME.state.kitchen.suppliers[0].rel')).toBe(68); // 不重复扣关系
});

/* ---------- v3.19 冷链装载 ---------- */
test('冷链结算：配送账不在场时不先收钱/发钱，重复结不重复入账', () => {
  const g = createGame();
  load(g, 'geobase.js'); load(g, 'delivery.js'); load(g, 'kitchen/kitchen.js'); load(g, 'delivery-center.js');
  ev(g, 'GAME.mut.money.borrowOp385(3000000); seedTalent();');
  ev(g, `GAME.state.stores.list.length = 0;
    for (let i = 1; i <= 8; i++) GAME.state.stores.list.push({ id: i, name: '行无疆·广州' + i + '店',
      city: '广州', health: 80, rating: 4.3, revenue: 5000, lat: 22.94 + i * 0.01, lng: 113.36 + i * 0.01 });
    kitchenState().kitchens.push({ id: 'kT', name: '行无疆中央厨房·广州番禺厂', city: '广州',
      parkId: 'panyu', rentMonthly: 112000, area: 4000, capacityPerDay: 9000, shifts: 1,
      radiusKm: 150, lat: 22.940, lng: 113.360, state: '投产', projectId: null,
      approvalId: null, approvalStatus: '已批准', proposeDay: 214, buildStartDay: 214,
      buildEndDay: 214, buildDaysDone: 55, buildDays: 55, buildBudget: 2200000,
      buildPaid: 2200000, openDay: 214, lastRentDay: 214, fleetMode: null, franchiseReservePct: 0 });
    GAME.state.dishes = { library: [], menu: [] };
    for (let i = 0; i < 6; i++) { GAME.state.dishes.library.push({ id: 'd' + i, name: '菜' + i,
      soldToday: 100, recipe: [{ pre: 'semi-' + i }] }); GAME.state.dishes.menu.push('d' + i); }`);
  const v = J(g, 'dlvColdChainView()');
  expect(v.tripCount).toBeGreaterThan(0);
  // 配送账被清掉（坏档/串档）：结算必须先拒绝，不能先动钱再发现没处记账
  expect(J(g, `dlvColdChainSetStrategy('拼车省钱')`).ok).toBe(true);
  const v2 = J(g, 'dlvColdChainView()');
  expect(v2.net).not.toBe(0);
  ev(g, 'GAME.state.delivery = null; delivState = function () { return null; };');
  const cash0 = cash(g);
  const r = J(g, 'dlvColdChainDailySettle(null, {})');
  expect(r.ok).toBe(false);
  expect(cash(g)).toBe(cash0);
});

test('冷链暗厨备货：欠租停单与同商圈重复的卫星厨房不重复占车', () => {
  const g = createGame();
  load(g, 'delivery-center.js');
  ev(g, `GAME.state.cross = { satKitchen: { v: 1, seq: 3, list: [
    { id: 'sat-1', city: '广州', area: '科学城', status: '营业中', areaSqm: 40,
      anchorId: 1, openDay: 214, prepaidThroughDay: 243 },
    { id: 'sat-2', city: '广州', area: '科学城', status: '营业中', areaSqm: 40,
      anchorId: 1, openDay: 214, prepaidThroughDay: 243 },
    { id: 'sat-3', city: '广州', area: '海珠客村', status: '营业中', areaSqm: 40,
      anchorId: 1, openDay: 200, prepaidThroughDay: 210 } ] } };
    GAME.state.stores.list = [{ id: 1, name: '行无疆·广州1店', city: '广州' }];`);
  const dark = J(g, `_dlvCcDarkByStop([{ stops: [{ storeId: 1 }] }])`);
  expect(dark.kitchens).toBe(1);
  expect(dark.byStop['1']).toBe(180); // 40㎡×4.5，只算一座
});

/* ---------- v3.20 审计风控 ---------- */
function auditGame(cashAmt = 900000) {
  const g = createGame();
  load(g, 'it-ops.js'); load(g, 'audit-ops.js');
  ev(g, `GAME.state.stores.list = [
      { id: 1, name: '行无疆·广州1店', city: '广州', health: 85, rating: 4.4, profit: 8000, status: '营业中' } ];
    GAME.state.money.cash = ${cashAmt}; GAME.state.money.journal = [];
    GAME.state.employees.flows = []; GAME.state.inventory.items = []; GAME.state.inventory.orders = [];
    seedAppr(); APPR.length = 0;`);
  return g;
}

test('审计拆单举报：单子还没付出去，核查不凭空追回钱', () => {
  const g = auditGame();
  ev(g, `[1, 2, 3].forEach(i => APPR.push({ id: i, no: 'SP-' + i, type: '预算申请',
    dept: '品牌营销中心', applicant: '孙悦', amount: 80000, title: '活动物料 ' + i, status: '待审批' }));`);
  const v = J(g, 'auditOpsView()');
  expect(v.reports.length).toBe(1);
  expect(v.reports[0].kind).toBe('拆单嫌疑');
  const cash0 = cash(g);
  const r = J(g, `auditOpsVerifyReport('${v.reports[0].id}', {})`);
  expect(r.ok).toBe(true);
  ev(g, 'gDay += 7;');
  const tick = J(g, 'auditOpsTick()');
  expect(tick.recovered).toBe(0);
  expect(cash(g)).toBe(cash0 - r.cost);
});

test('审计坏档：重复核查单只留一单，追回不重复入账；原型键申请人不炸', () => {
  const g = auditGame();
  ev(g, `auditOpsRestore({ v: 1, seq: 9, jobs: [
      { id: 'ao-1', kind: 'report', reportId: 'night-1', title: '半夜的大额支出',
        atRisk: 60000, evidence: 80, startDay: 214, dueDay: 215, cost: 7000 },
      { id: 'ao-2', kind: 'report', reportId: 'night-1', title: '半夜的大额支出',
        atRisk: 60000, evidence: 80, startDay: 214, dueDay: 215, cost: 7000 } ],
    findings: [], handled: {}, eval: { lastDay: null, scores: null, openIds: [] },
    stats: {}, log: [] })`);
  const cash0 = cash(g);
  ev(g, 'gDay += 2;');
  const tick = J(g, 'auditOpsTick()');
  expect(tick.recovered).toBe(36000); // 只追回一次
  expect(cash(g)).toBe(cash0 + 36000);
  ev(g, `[1, 2, 3].forEach(i => APPR.push({ id: i, no: 'SP-' + i, type: '预算申请',
    dept: '品牌营销中心', applicant: '__proto__', amount: 80000, title: '物料', status: '待审批' }));`);
  expect(() => J(g, 'auditOpsView()')).not.toThrow();
  expect(ev(g, '({}).polluted')).toBeUndefined();
});

/* ---------- v3.20 客户服务 ---------- */
function csGame() {
  const g = createGame();
  load(g, 'customer/customers.js'); ev(g, 'custState()');
  load(g, 'member/member.js'); ev(g, 'memberState()');
  load(g, 'cs-ops.js');
  ev(g, `GAME.state.stores.list = [
      { id: 'store-a', name: '行无疆·广州1店', city: '广州', health: 60, rating: 3.6, status: '营业中' },
      { id: 2, name: '行无疆·客村店', city: '广州', health: 95, rating: 4.8, status: '营业中' } ];
    GAME.state.money.cash = 500000;
    GAME.state.customers.complaints = []; GAME.state.customers.pending = [];`);
  return g;
}

test('客服非数字门店号：抽检分与印象封顶账不被清洗吞掉', () => {
  const g = csGame();
  expect(J(g, 'csOpsInspect({})').ok).toBe(true);
  ev(g, 'gDay += 3; csOpsTick();');
  const v = J(g, 'csOpsView()');
  expect(v.scores.some(r => String(r.storeId) === 'store-a')).toBe(true);
  // 印象封顶账：同一店同日回补记录清洗后还在
  ev(g, `GAME.state.cross.csops.causal = { day: gDay, byStore: { 'store-a': 3 } };`);
  const v2 = J(g, 'csOpsView()');
  expect(v2.engaged).toBe(true);
  expect(ev(g, `GAME.state.cross.csops.causal.byStore['store-a']`)).toBe(3);
});

test('客服坏档：重复整改单只涨一次服务分', () => {
  const g = csGame();
  ev(g, `csOpsRestore({ v: 1, seq: 9, jobs: [
      { id: 'cso-1', kind: 'fix', storeIds: [2, 2], startDay: 214, dueDay: 215, cost: 6000 },
      { id: 'cso-2', kind: 'fix', storeIds: [2], startDay: 214, dueDay: 215, cost: 6000 } ],
    scores: { '2': { score: 60, day: 214, lastFixDay: null } },
    fixes: { '2': { score: 60, foundDay: 214 } },
    handled: { day: 0, count: 0 }, causal: { day: 0, byStore: {} }, log: [] })`);
  ev(g, 'gDay += 2; csOpsTick();');
  const v = J(g, 'csOpsView()');
  expect(v.scores.find(r => String(r.storeId) === '2').score).toBe(68); // 只 +8 一次
});

/* ---------- v3.20 地图立面 ---------- */
test('地图图层开关原型键不进状态', () => {
  const g = createGame();
  load(g, 'dyncity.js');
  expect(ev(g, `DynCity.mapLayerToggle('__proto__')`)).toBeNull();
  expect(ev(g, `DynCity.mapLayerToggle('constructor')`)).toBeNull();
  const plan = J(g, 'DynCity.mapLayerPlan({})');
  expect(plan.allOn).toBe(true);
  expect(ev(g, '({}).polluted')).toBeUndefined();
});
