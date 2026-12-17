/* v2.85 全面深查 A 组修复回归：A1 战略组合品牌双重过门、A2 品牌账
 * 现金补款双计、A3 供应商手动审核无冷却不过门、A4 手动巡检收回
 * 退款绕门、A5 宵夜档互斥单向、A6 派人盯费用自造异动、A7 迎检
 * 不认店/重复问题单、A8 关差店 staff 负数；疑似项安全钳制（回退
 * 门 probe 不记账、晚档停业守卫、派人盯基线过期、内部口参数钳制）；
 * 因果小链：问题单整改复查关闭 → 食安口碑回 1 分 → 外卖平台人气
 * 经 qaPlatformFactor 一处回升（封顶 100、只结一次、开局零变化）。 */
import { test, expect } from 'vitest';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createGame, ev, put } from './harness.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const load = (g, f) => runInContext(fs.readFileSync(path.join(SB, f), 'utf8'), g, { filename: f });
const cash = g => ev(g, 'GAME.state.money.cash');
const J = (g, code) => JSON.parse(ev(g, `JSON.stringify(${code})`));

/* 大事门桩：probe 只看不记；放行记进同类聚合账并留凭据栈，
 * rollback 撤最近一笔、commit 落定最近一笔（同真门语义）。 */
function installGate(g, sum = 0) {
  ev(g, `globalThis.__gateCalls = []; globalThis.__gateSum = ${sum};
    globalThis.__gateStack = []; globalThis.__gateCommit = 0; globalThis.__gateRollback = 0;
    globalThis.governanceMajorExecuteGate = function (kind, amt, opts) {
      __gateCalls.push([kind, amt, !!(opts && opts.probe)]);
      if (__gateSum + amt >= 500000 && !(opts && opts.founderConfirmed)) {
        return { ok: false, needFounderConfirm: true, founderMustDecide: true,
          blockedBy: ['founder'], majorKind: kind, amountYuan: amt,
          aggregated: true, windowSumYuan: __gateSum, totalYuan: __gateSum + amt,
          reason: '这阵子同类事加起来已满线，这件大事得等老板亲自拍板' };
      }
      if (!(opts && opts.probe)) { __gateSum += amt; __gateStack.push(amt); }
      return null;
    };
    globalThis.governanceMajorGateCommit = function () { __gateCommit++; __gateStack.pop(); };
    globalThis.governanceMajorGateRollback = function () {
      __gateRollback++; var a = __gateStack.pop(); if (a) __gateSum -= a; };`);
}
function brandGame() {
  const g = createGame(); load(g, 'brands/brands.js'); ev(g, 'seedTalent()');
  const head = ev(g, 'GAME.mut.brands.headCandidates(20)[0].id');
  ev(g, `GAME.state.money.cash = 5000000; GAME.state.stores.total = 68; GAME.state.stores.gz = 8;
    GAME.state.stores.list = [
      { id: 1, name: '行无疆·店1', city: '广州', zone: '天河', kind: '茶饮', revenue: 5000, profit: 400, health: 85, rating: 4.4, staff: 10, seats: 54, area: 150, mgr: '', status: '营业中', brandId: 'main' },
      { id: 2, name: '子牌·店2', city: '广州', zone: '天河', kind: '茶饮', revenue: 5000, profit: -100, health: 50, rating: 3.4, staff: 10, seats: 54, area: 150, mgr: '', status: '营业中', brandId: 'b1', openDay: 100 },
      { id: 3, name: '子牌·店3', city: '广州', zone: '天河', kind: '茶饮', revenue: 5000, profit: 400, health: 85, rating: 4.4, staff: 10, seats: 54, area: 150, mgr: '', status: '营业中', brandId: 'b1', openDay: 100 }];
    GAME.state.brands = { seq: 9, _day: 214, list: [
      { id: 'main', name: '行无疆', stage: 'mature', source: 'main', storeIds: [1], budget: { approved: 0, funded: 0, spent: 0, stageCap: 0, ledger: [] } },
      { id: 'b1', name: '子牌', kind: '茶饮', stage: 'replicate', source: 'incubated', headEmpId: ${JSON.stringify(head)}, storeIds: [2, 3],
        budget: { approved: 100000, funded: 100000, spent: 0, stageCap: 100000, ledger: [] } }],
      licenses: [], licenseSeq: 0, licenseCandGen: 0, licenseCandCooldown: {} };
    GAME.sel.brandList();`);
  return g;
}
function licenseGame(quality, warnings) {
  const g = brandGame();
  ev(g, `GAME.state.brands.licenses = [{ id: 'LIC1', brandId: 'b1', licensee: '张三', city: '深圳',
    storesOpened: 2, plannedStores: 2, startDay: 100, endDay: 1000, state: '整改中',
    upfrontFee: 300000, royaltyRate: 0.03, deposit: 150000, depositHeld: 140000,
    estDailyPerStore: 4000, quality: ${quality}, diligence: 40, warnings: ${warnings},
    accruedRoyalty: 0, accruedRevenue: 0, lastDay: 214, nextSettleDay: 300,
    nextInspectDay: 300, lastInspectDay: 100, inspectHistory: [], ledger: [],
    refundDue: 0, renewCount: 0, totals: { fee: 300000, royalty: 0, fines: 10000, penalties: 0, revenue: 0 } }];`);
  return g;
}

/* ---- A1 战略组合品牌方向不重复过门 ---- */
test('A1 整月总额已过门后品牌方向真投营销，聚合账只记整月一笔', () => {
  const g = createGame(); load(g, 'brands/brands.js');
  ev(g, 'seedTalent(); GAME.state.money.cash = 5000000; GAME.sel.brandList();');
  installGate(g, 0);
  const cash0 = cash(g);
  // 整月 40 万含品牌方向 20 万：整月过门记 40 万
  expect(ev(g, '_s248PortfolioMajorGate(400000, {})')).toBeNull();
  expect(ev(g, '__gateSum')).toBe(400000);
  const paid = ev(g, '_s248BrandInvest(200000)');
  expect(paid).toBe(200000); // 营销真投，不再被第二道门拦下改走通用支出
  expect(ev(g, '__gateSum')).toBe(400000); // 同一笔钱聚合账只算一遍
  expect(cash(g)).toBe(cash0 - 200000);
  expect(ev(g, "brandAssetFactors('main').awareness")).toBeGreaterThan(0);
});
test('A1 老板直接投行无疆营销照旧过门进聚合', () => {
  const g = createGame(); load(g, 'brands/brands.js');
  ev(g, 'seedTalent(); GAME.state.money.cash = 5000000; GAME.sel.brandList();');
  installGate(g, 460000);
  const r = J(g, "brandInvestMarketing('main', 50000)");
  expect(r.ok).toBe(false);
  expect(r.needFounderConfirm).toBe(true);
  expect(ev(g, '__gateSum')).toBe(460000);
});

/* ---- A2 品牌账现金补款记到账 ---- */
test('A2 花钱现金补差额记批额到账，不再双计；超阶段上限停钱保留', () => {
  const g = brandGame(); installGate(g, 0);
  ev(g, "GAME.sel.brandById('b1').budget.stageCap = 200000;");
  const r = J(g, "GAME.mut.brands.spendBudget('b1', 150000, '测试花费')");
  expect(r.ok).toBe(true);
  expect(r.fromCash).toBe(50000);
  const view = J(g, "brandBudgetView(GAME.sel.brandById('b1'))");
  expect(view).toMatchObject({ approved: 150000, funded: 150000, spent: 150000, available: 0 });
  expect(ev(g, "GAME.sel.brandById('b1').frozen")).toBe(false);
  const r2 = J(g, "GAME.mut.brands.allocateBudget('b1', 100000)");
  expect(r2.ok).toBe(true);
  expect(r2.available).toBe(100000); // 新批的钱不再先填旧窟窿
  // 阶段上限不被补款抬走：花的钱真超上限一成照旧停钱等评审
  const g2 = brandGame(); installGate(g2, 0);
  const r3 = J(g2, "GAME.mut.brands.spendBudget('b1', 150000, '测试花费')");
  expect(r3.ok).toBe(true);
  expect(J(g2, "brandBudgetView(GAME.sel.brandById('b1'))").available).toBe(0);
  expect(ev(g2, "GAME.sel.brandById('b1').frozen")).toBe(true); // 150000 > 100000×1.10
});
test('A2 首店开业现金补款记到账，批钱界面口径对得上', () => {
  const g = brandGame(); installGate(g, 0);
  ev(g, `var b = GAME.sel.brandById('b1'); b.stage = 'first';
    b.firstStore = { status: '待选址开业', startDay: 200, readyDay: 214, budget: 180000, hostStoreId: 1 };
    b.budget = { approved: 0, funded: 0, spent: 0, stageCap: 0, ledger: [] }; b.storeIds = [];`);
  const site = ev(g, "brandFirstStoreSites('b1')[0].siteId");
  const r = J(g, `brandOpenFirstStore('b1', ${JSON.stringify(site)})`);
  expect(r.ok).toBe(true);
  const view = J(g, "brandBudgetView(GAME.sel.brandById('b1'))");
  expect(view.funded).toBe(view.spent);
  expect(view.approved).toBe(view.spent);
  expect(view.available).toBe(0);
  const r2 = J(g, "GAME.mut.brands.allocateBudget('b1', 100000)");
  expect(r2.available).toBe(100000);
});
test('A2 存量档旧窟窿读档结转：spent>funded 补齐到账', () => {
  const g = brandGame(); installGate(g, 0);
  ev(g, `var b = GAME.state.brands.list[1];
    b.budget = { approved: 100000, funded: 100000, spent: 180000, stageCap: 200000, ledger: [] };`);
  const view = J(g, "brandBudgetView(GAME.sel.brandById('b1'))");
  expect(view).toMatchObject({ approved: 180000, funded: 180000, spent: 180000, available: 0 });
  const r = J(g, "GAME.mut.brands.allocateBudget('b1', 100000)");
  expect(r.ok).toBe(true);
  expect(r.available).toBe(100000); // 新批的钱不再先填旧窟窿
});

/* ---- A3 供应商手动审核冷却 + 过门 ---- */
function kitchenGame() {
  const g = createGame(); load(g, 'geobase.js'); load(g, 'kitchen/kitchen.js');
  ev(g, 'GAME.state.money.cash = 5000000; kitchenSupplierAudits();');
  return g;
}
test('A3 手动审核 30 天冷却：连点刷质量分/记过被拦，待整改先整改', () => {
  const g = kitchenGame(); installGate(g, 0);
  const supId = ev(g, 'kitchenState().suppliers[0].id');
  const r1 = J(g, `kitchenAuditSupplier(${JSON.stringify(supId)}, '定期')`);
  expect(r1.ok).toBe(true);
  const cash1 = cash(g);
  const q1 = ev(g, 'kitchenState().suppliers[0].qualityScore');
  const r2 = J(g, `kitchenAuditSupplier(${JSON.stringify(supId)}, '突击')`);
  expect(r2.ok).toBe(false);
  expect(r2.reason).toContain('刚审核过');
  expect(cash(g)).toBe(cash1); // 被拦零副作用
  expect(ev(g, 'kitchenState().suppliers[0].qualityScore')).toBe(q1);
  expect(ev(g, 'kitchenState().v248.audits.length')).toBe(1);
  // 查出问题待整改：不许再审覆盖结论，先整改
  ev(g, `var s = kitchenState().suppliers[0]; s.qualityScore = 45; s.onTime = 60; s.rel = 0; s.strikes = 0;
    var rec = kitchenState().v248.supAudit[s.id];
    rec.lastDay = kitchenDay() - 60;
    rec.finding = { level: '严重', score: 40, day: kitchenDay() - 1, state: '待整改',
      rectifyCost: 25000, rectifyDays: 10, restore: 20, dueDay: 0 };`);
  const r3 = J(g, `kitchenAuditSupplier(${JSON.stringify(supId)}, '突击')`);
  expect(r3.ok).toBe(false);
  expect(r3.reason).toContain('整改');
  expect(ev(g, 'kitchenState().suppliers[0].strikes')).toBe(0);
  // 整改验收待复审：复审照常能派（不受冷却挡）
  ev(g, "kitchenState().v248.supAudit[kitchenState().suppliers[0].id].finding.state = '待复审';");
  const r4 = J(g, `kitchenAuditSupplier(${JSON.stringify(supId)}, '定期')`);
  expect(r4.ok).toBe(true);
});
test('A3 手动审核费进聚合：满线未确认整笔拦、确认才审、付款失败撤凭据', () => {
  const g = kitchenGame(); installGate(g, 497000);
  const supId = ev(g, 'kitchenState().suppliers[0].id');
  const cash0 = cash(g);
  const r = J(g, `kitchenAuditSupplier(${JSON.stringify(supId)}, '定期')`);
  expect(r.ok).toBe(false);
  expect(r.needFounderConfirm).toBe(true);
  expect(cash(g)).toBe(cash0);
  expect(ev(g, '__gateSum')).toBe(497000);
  expect(ev(g, 'kitchenState().v248.audits.length')).toBe(0);
  const r2 = J(g, `kitchenAuditSupplier(${JSON.stringify(supId)}, '定期', { founderConfirmed: true })`);
  expect(r2.ok).toBe(true);
  expect(cash(g)).toBe(cash0 - 4000);
  expect(ev(g, '__gateSum')).toBe(501000);
  expect(ev(g, '__gateCommit')).toBe(1);
  // 付款失败：凭据撤回，聚合账不留这笔
  const g2 = kitchenGame(); installGate(g2, 0);
  ev(g2, 'GAME.state.money.cash = 1000;');
  const sup2 = ev(g2, 'kitchenState().suppliers[0].id');
  const r3 = J(g2, `kitchenAuditSupplier(${JSON.stringify(sup2)}, '定期')`);
  expect(r3.ok).toBe(false);
  expect(ev(g2, '__gateSum')).toBe(0);
  expect(ev(g2, '__gateRollback')).toBe(1);
  expect(ev(g2, 'kitchenState().v248.audits.length')).toBe(0);
});
test('A3 到期自动派人照旧：不入门、不受手动冷却挡', () => {
  const g = kitchenGame(); installGate(g, 499999);
  ev(g, `var v = kitchenState().v248, day = kitchenDay();
    Object.keys(v.supAudit).forEach(function (id, i) {
      v.supAudit[id].nextDueDay = i === 0 ? day : day + 60;
      if (i === 0) v.supAudit[id].lastDay = day; // 昨天刚手动审过也不挡到期自动
    });
    v._day = day - 1; kitchenSetSupplierAuditAuto(true);`);
  const cash0 = cash(g);
  ev(g, 'qualityV248Tick(kitchenDay())');
  expect(cash(g)).toBe(cash0 - 4000);
  expect(ev(g, '__gateCalls')).toEqual([]);
  expect(J(g, 'kitchenState().v248.audits').length).toBe(1);
});

/* ---- A4 手动巡检收回退款过门 ---- */
test('A4 手动巡检将收回招牌时退款同过门：满线整笔拦零副作用，确认才巡', () => {
  const g = licenseGame(30, 1); installGate(g, 490000);
  const cash0 = cash(g);
  const r = J(g, "brandLicenseInspect('LIC1')");
  expect(r.ok).toBe(false);
  expect(r.needFounderConfirm).toBe(true);
  expect(cash(g)).toBe(cash0);
  expect(ev(g, 'GAME.state.brands.licenses[0].state')).toBe('整改中');
  expect(ev(g, 'GAME.state.brands.licenses[0].inspectHistory.length')).toBe(0);
  expect(ev(g, '__gateSum')).toBe(490000);
  const r2 = J(g, "brandLicenseInspect('LIC1', { founderConfirmed: true })");
  expect(r2.ok).toBe(true);
  expect(r2.revoked).toBe(true);
  expect(r2.refund).toBe(110000);
  expect(cash(g)).toBe(cash0 - 6000 - 110000);
  expect(ev(g, '__gateSum')).toBe(490000 + 110000 + 6000); // 退款与巡检费都进聚合
});
test('A4 已警告但巡检过了：退款那笔凭据撤回，聚合只记巡检费', () => {
  const g = licenseGame(95, 1); installGate(g, 0);
  const r = J(g, "brandLicenseInspect('LIC1')");
  expect(r.ok).toBe(true);
  expect(r.pass).toBe(true);
  expect(r.revoked).toBe(false);
  expect(ev(g, '__gateSum')).toBe(6000);
  expect(ev(g, 'GAME.state.brands.licenses[0].warnings')).toBe(0);
});

/* ---- A5 宵夜档互斥双向 ---- */
function storeopsGame() {
  const g = createGame(); load(g, 'storeops/storeops.js');
  ev(g, `GAME.state.stores.list = [{ id: 1, name: '行无疆·上海1店', city: '上海', mgr: '赵明轩',
      area: 260, seats: 80, health: 92, rating: 4.6, status: '营业中', cert: '齐全', revenue: 6200 }];
    GAME.state.sim2.emp3 = { staff: { 1: [{ id: 'e1', satisfaction: 72, fatigue: 30 }] } };
    GAME.mut.money.earn(1000000, '注资');`);
  return g;
}
test('A5 开着晚档不能再办店庆，来客系数不叠乘', () => {
  const g = storeopsGame();
  expect(J(g, "storeNightStart(1, 'night')").ok).toBe(true);
  const cash0 = cash(g);
  const plan = J(g, "storeAnnivPlan(1, 'lively')");
  expect(plan.ok).toBe(false);
  expect(plan.reason).toContain('晚档');
  expect(J(g, "storeAnnivStart(1, 'lively')").ok).toBe(false);
  expect(cash(g)).toBe(cash0);
  expect(ev(g, 'storeOpsTrafficFactor(GAME.state.stores.list[0], GAME.state.time.day)')).toBe(1.06);
});
test('A5 开着晚档不能订撞期团餐，占座代价不被晚档抵掉', () => {
  const g = storeopsGame();
  expect(J(g, "storeNightStart(1, 'night')").ok).toBe(true);
  const cash0 = cash(g);
  const plan = J(g, "storeBanquetPlan(1, 'full')");
  expect(plan.ok).toBe(false);
  expect(plan.reason).toContain('晚档');
  expect(J(g, "storeBanquetStart(1, 'full')").ok).toBe(false);
  expect(cash(g)).toBe(cash0);
});

/* ---- A6 派人盯费用不自造异动 ---- */
function dbGame() {
  const g = createGame(); load(g, 'databoard.js'); load(g, 'ledger.js');
  ev(g, `GAME.state.stores.list = [{ id: 1, name: '行无疆·广州1店', city: '广州', health: 88, revenue: 9000, seats: 60, rating: 4.6 }];
    GAME.state.sim2.emp3 = { staff: { 1: [{ id: 'e1', satisfaction: 72 }] } };
    GAME.mut.money.earn(2000000, '注资');
    for (var d = 207; d < 214; d++) GAME.state.money.journalDaily[d] =
      { inC: 4000000, outC: 1000000, byAcct: { rev_store: { inC: 4000000, outC: 0 }, food: { inC: 0, outC: 1000000 }, misc: { inC: 0, outC: 0 } } };
    GAME.state.money.journalDaily[214] =
      { inC: 4000000, outC: 31000000, byAcct: { rev_store: { inC: 4000000, outC: 0 }, food: { inC: 0, outC: 31000000 }, misc: { inC: 0, outC: 0 } } };`);
  return g;
}
test('A6 派人费用记账照旧，但不冒充其他开支异动再派一趟', () => {
  const g = dbGame();
  const r = J(g, "dbAnomFollowStart('food')");
  expect(r.ok).toBe(true);
  expect(r.cost).toBe(12000);
  // 账本里这笔钱还在（总额不变），只是异动判定不拿它当新异动
  expect(ev(g, 'GAME.state.money.journalDaily[214].byAcct.misc.outC')).toBe(1200000);
  const accts = J(g, 'dbAnomalies().account.map(a => a.acct)');
  expect(accts).toContain('food');
  expect(accts).not.toContain('misc');
  expect(J(g, "dbAnomFollowPlan('misc')").ok).toBe(false);
  expect(J(g, "dbAnomFollowStart('misc')").ok).toBe(false);
});

/* ---- A7 迎检认店 + 跨入口防重复 + 问题单合并 ---- */
function qaGame() {
  const g = createGame();
  ev(g, 'seedTalent(); seedAppr(); seedCross(); GAME.state.money.cash = 500000;');
  return g;
}
test('A7 迎检传错店/已关店直接拒绝，不回退查第一家、不扣费', () => {
  const g = qaGame(); installGate(g, 0);
  const cash0 = cash(g);
  const id0 = ev(g, 'GAME.state.stores.list[0].id');
  expect(J(g, "qaFlyInspect('不存在的店id')").ok).toBe(false);
  ev(g, "GAME.state.stores.list[0].status = '已关店';");
  expect(J(g, `qaFlyInspect(${JSON.stringify(id0)})`).ok).toBe(false);
  expect(J(g, `qaRunPatrol(${JSON.stringify(id0)})`).ok).toBe(false);
  expect(cash(g)).toBe(cash0);
  expect(J(g, 'qaIssues()').length).toBe(0);
  expect(ev(g, '__gateCalls')).toEqual([]);
});
test('A7 同店同日迎检与巡检只查一回，两个方向都拦', () => {
  const g = qaGame(); installGate(g, 0);
  const id0 = ev(g, 'GAME.state.stores.list[0].id');
  expect(J(g, `qaFlyInspect(${JSON.stringify(id0)})`).ok).toBe(true);
  const cash1 = cash(g);
  expect(J(g, `qaRunPatrol(${JSON.stringify(id0)})`).ok).toBe(false);
  expect(cash(g)).toBe(cash1);
  const g2 = qaGame(); installGate(g2, 0);
  const id2 = ev(g2, 'GAME.state.stores.list[0].id');
  expect(J(g2, `qaRunPatrol(${JSON.stringify(id2)})`).ok).toBe(true);
  const cash2 = cash(g2);
  expect(J(g2, `qaFlyInspect(${JSON.stringify(id2)})`).ok).toBe(false);
  expect(cash(g2)).toBe(cash2);
});
test('A7 同店未关闭问题单合并复用，同一问题不付两遍整改费', () => {
  const g = qaGame(); installGate(g, 0);
  const id0 = ev(g, 'GAME.state.stores.list[0].id');
  ev(g, 'GAME.state.stores.list[0].health = 70; GAME.state.stores.list[0].hygieneScore = 70;');
  const r1 = J(g, `qaRunPatrol(${JSON.stringify(id0)})`);
  expect(r1.ok).toBe(true);
  expect(r1.issues.length).toBe(1);
  ev(g, 'gDay = gDay + 1;');
  const r2 = J(g, `qaRunPatrol(${JSON.stringify(id0)})`);
  expect(r2.ok).toBe(true);
  const issues = J(g, 'qaIssues()');
  expect(issues.length).toBe(1); // 第二天再查出同店问题，并到原单
  expect(issues[0].id).toBe(r1.issues[0].id);
});

/* ---- A8 关差店 staff/rent 清洗 ---- */
test('A8 负人数关店：安置费不为负、违约金照付、其他店人数不被扣', () => {
  const g = brandGame(); installGate(g, 0);
  ev(g, `GAME.state.stores.list[1].staff = -100;
    GAME.sel.brandById('b1').budget = { approved: 0, funded: 0, spent: 0, stageCap: 0, ledger: [] };`);
  const pv = J(g, "brandClosePreview('b1', 2)");
  expect(pv.staff).toBe(0);
  expect(pv.severance).toBe(0);
  expect(pv.gross).toBe(pv.penalty);
  expect(pv.gross).toBeGreaterThan(0);
  expect(pv.transferred).toBe(0);
  const staff3 = ev(g, 'GAME.state.stores.list[2].staff');
  const cash0 = cash(g);
  const r = J(g, "brandCloseStore('b1', 2)");
  expect(r.ok).toBe(true);
  expect(cash(g)).toBe(cash0 - pv.gross);
  expect(ev(g, 'GAME.state.stores.list.find(s => s.id === 3).staff')).toBe(staff3);
});
test('A8 天文人数/月租封顶，NaN 人数按 0 算', () => {
  const g = brandGame(); installGate(g, 0);
  ev(g, 'GAME.state.stores.list[1].staff = 1000000000; GAME.state.stores.list[1].rentMonthly = 1000000000000;');
  const pv = J(g, "brandClosePreview('b1', 2)");
  expect(pv.staff).toBe(200);
  expect(pv.severance).toBe(200 * 4800);
  expect(pv.rentMonthly).toBe(200000);
  expect(pv.penalty).toBe(400000);
  ev(g, 'GAME.state.stores.list[1].staff = NaN;');
  const pv2 = J(g, "brandClosePreview('b1', 2)");
  expect(pv2.staff).toBe(0);
  expect(pv2.severance).toBe(0);
  const cost = J(g, "brandStoreCloseCost(GAME.sel.brandById('b1'), GAME.state.stores.list[1])");
  expect(cost.staff).toBe(0);
  expect(cost.severance).toBe(0);
});

/* ---- 疑似项安全修 ---- */
test('疑似2 大事门回退路径 probe 不记聚合账（品牌/迎检/供应商同口径）', () => {
  const g = brandGame(); // 不装 governance 门，走回退路径
  ev(g, 'globalThis.__notes = []; globalThis.fdr2NoteMajorSpend = function (k, a) { __notes.push([k, a]); };');
  ev(g, "_brandFounderGate('invest', 100000, { founderConfirmed: true, probe: true }, '测试')");
  expect(J(g, '__notes')).toEqual([]);
  ev(g, "_brandFounderGate('invest', 100000, { founderConfirmed: true }, '测试')");
  expect(J(g, '__notes')).toEqual([['invest', 100000]]);
  const g2 = qaGame();
  ev(g2, 'globalThis.__notes = []; globalThis.fdr2NoteMajorSpend = function (k, a) { __notes.push([k, a]); };');
  ev(g2, "_qaInspectMajorGate({ founderConfirmed: true, probe: true }, 3000, '迎检')");
  expect(J(g2, '__notes')).toEqual([]);
  const g3 = kitchenGame();
  ev(g3, 'globalThis.__notes = []; globalThis.fdr2NoteMajorSpend = function (k, a) { __notes.push([k, a]); };');
  ev(g3, "_kitchenFounderGate('invest', 4000, { founderConfirmed: true, probe: true }, '审核')");
  expect(J(g3, '__notes')).toEqual([]);
});
test('疑似4 晚档开着店停业：来客增益停、熬夜代价不再往人头上扣', () => {
  const g = storeopsGame();
  expect(J(g, "storeNightStart(1, 'night')").ok).toBe(true);
  const crew0 = J(g, 'GAME.state.sim2.emp3.staff[1][0]');
  ev(g, "GAME.state.stores.list[0].status = '停业整顿';");
  expect(ev(g, 'storeOpsTrafficFactor(GAME.state.stores.list[0], GAME.state.time.day)')).toBe(1);
  ev(g, 'storeOpsDayTick(GAME.state.time.day + 8);');
  const crew1 = J(g, 'GAME.state.sim2.emp3.staff[1][0]');
  expect(crew1.satisfaction).toBe(crew0.satisfaction);
  expect(crew1.fatigue).toBe(crew0.fatigue);
  expect(ev(g, 'GAME.state.stores.list[0].rating')).toBe(4.6);
});
test('疑似5 账本停记多日后不按旧异动派人', () => {
  const g = dbGame();
  ev(g, 'GAME.state.time.day = 220;'); // 最近一笔账还是第 214 天
  const plan = J(g, "dbAnomFollowPlan('food')");
  expect(plan.ok).toBe(false);
  expect(plan.reason).toContain('账');
  const cash0 = cash(g);
  expect(J(g, "dbAnomFollowStart('food')").ok).toBe(false);
  expect(cash(g)).toBe(cash0);
});
test('疑似6 内部口参数钳制：停业天数/帮扶涨分封顶', () => {
  const g = createGame(); load(g, 'franchise/franchise.js');
  ev(g, `franchiseState();
    GAME.state.franchise.partners = [{ id: 'P1', name: '加盟商甲', state: '履约中', stage: '已开业', storeId: 'FS1' }];
    GAME.state.franchise.stores = [{ id: 'FS1', partnerId: 'P1', name: '加盟店甲', state: '营业中',
      help: { state: '进行中', startDay: 214, endDay: 224, revK: 1.05, inspectAdj: 4,
        satGain: 9999, renewGain: 9999, label: '临时帮扶' } }];`);
  const st = J(g, 'franchiseState().stores[0].help');
  expect(st.satGain).toBe(3);
  expect(st.renewGain).toBe(2);
  const r = J(g, "franchiseSuspendStore('FS1', { days: 100000 })");
  expect(r.ok).toBe(true);
  expect(r.days).toBeLessThanOrEqual(90);
  expect(ev(g, 'GAME.state.franchise.stores[0].help.endDay')).toBeLessThanOrEqual(224 + 90);
});

/* ---- 因果小链：整改复查关闭 → 口碑回升 → 平台人气回升 ---- */
test('因果链 问题单整改复查关闭口碑回 1 分，平台人气跟着回，只结一次', () => {
  const g = qaGame(); installGate(g, 0);
  const id0 = ev(g, 'GAME.state.stores.list[0].id');
  ev(g, 'GAME.state.stores.list[0].health = 70; GAME.state.stores.list[0].hygieneScore = 70;');
  const r1 = J(g, `qaRunPatrol(${JSON.stringify(id0)})`);
  expect(r1.issues.length).toBe(1);
  ev(g, 'qaState(true).repScore = 90;');
  const factor0 = ev(g, 'qaPlatformFactor()');
  expect(factor0).toBeLessThan(1);
  const fix = J(g, `qaFixIssue(${JSON.stringify(r1.issues[0].id)})`);
  expect(fix.ok).toBe(true);
  ev(g, `gDay = gDay + ${fix.days + 1}; qaTick();`);
  const re = J(g, `qaRecheckIssue(${JSON.stringify(r1.issues[0].id)})`);
  expect(re.ok).toBe(true);
  expect(re.passed).toBe(true);
  expect(ev(g, 'qaState(false).repScore')).toBe(91);
  expect(ev(g, 'qaPlatformFactor()')).toBeGreaterThan(factor0);
  // 再点复查不重复涨口碑
  expect(J(g, `qaRecheckIssue(${JSON.stringify(r1.issues[0].id)})`).ok).toBe(false);
  expect(ev(g, 'qaState(false).repScore')).toBe(91);
});
test('因果链 开局口碑满分时关闭问题单不超封顶', () => {
  const g = qaGame(); installGate(g, 0);
  expect(ev(g, 'qaPlatformFactor()')).toBe(1);
  const id0 = ev(g, 'GAME.state.stores.list[0].id');
  ev(g, 'GAME.state.stores.list[0].health = 70; GAME.state.stores.list[0].hygieneScore = 70;');
  const r1 = J(g, `qaRunPatrol(${JSON.stringify(id0)})`);
  const fix = J(g, `qaFixIssue(${JSON.stringify(r1.issues[0].id)})`);
  ev(g, `gDay = gDay + ${fix.days + 1}; qaTick();`);
  expect(J(g, `qaRecheckIssue(${JSON.stringify(r1.issues[0].id)})`).passed).toBe(true);
  expect(ev(g, 'qaState(false).repScore')).toBe(100);
  expect(ev(g, 'qaPlatformFactor()')).toBe(1);
});
