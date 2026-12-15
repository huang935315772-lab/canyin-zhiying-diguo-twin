/* twin v2.66 · 大事拦截扩围（大额支出）。
 * v2.65 已接收购/分红/股权/审批大额投资/扩张预算；本轮审计其余
 * 玩家亲手办、单笔可达 ¥500,000 的支出入口，逐一按同款接线：
 * 退居二线时首次整笔拦下、零副作用，返回 needFounderConfirm；
 * 玩家亲手点确认后带 { founderConfirmed: true } 再办才放行；
 * 没退居二线零变化。已走「重大投资」审批单的（中央厨房建设/
 * 扩产）不重复拦——审批执行处 v2.65 已接门。 */
import { test, expect } from 'vitest';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createGame, ev } from './harness.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const load = (g, f) => runInContext(fs.readFileSync(path.join(SB, f), 'utf8'), g, { filename: f });
const J = (g, code) => JSON.parse(ev(g, `JSON.stringify(${code})`));
const ARCH = /状态机|决策引擎|规则引擎|模型口径|内部模型|工作台皮肤|LLM|GOAP/;

function newGame() {
  const g = createGame();
  for (const f of ['founder/founder.js', 'founder/founder2.js', 'storeops/property.js',
    'digital.js', 'csr.js', 'kitchen/kitchen.js', 'brands/brands.js',
    'franchise/franchise.js', 'scfinance.js', 'groupfin.js', 'summit.js', 'region.js',
    'capital/capital.js']) load(g, f);
  ev(g, `seedTalent();
    GAME.state.stores.list = Array.from({ length: 30 }, (_, i) => ({
      id: i + 1, name: '行无疆·广州' + (i + 1) + '店', city: '广州', zone: '天河',
      kind: '快餐', area: 200, seats: 60, health: 88, revenue: 9000, profit: 900,
      rating: 4.6, mgr: '马俊杰', staff: 12, status: '营业中' }));
    GAME.state.stores.total = 30; GAME.state.stores.gz = 30;
    GAME.state.stores.byCity = { '广州': 30 };
    GAME.state.money.cash = 90000000; capState();`);
  return g;
}
/* 种一位「可接班」候选人，正式任命并退居二线（同 v265 搭法） */
function goBackstage(g) {
  ev(g, `GAME.state.founderLife = {
    seq: 0, assets: [], debts: [], ledger: [], related: [], relatedWarnings: [],
    taxHist: [], bonusYears: {}, reputationHit: 0, lastTickDay: null, lastMonthlyKey: '',
    legacy: { will: null, gifts: [], trust: null, familyEquityPct: 0,
      succession: {
        plan: { startedDay: 100, planB: null, candidates: [
          { id: 'child-1', kind: 'child', refId: 'child-1', name: '小满', enrolledDay: 100,
            rotations: [], assessments: [{ day: 120, score: 88, grade: '可接班' }],
            grade: '可接班', lastAssessDay: 120 } ] },
        charterExec: [], charterReviews: [], allocTarget: null, rebalanceHist: [],
        pilots: [], boardEvals: [], familyMeetings: [] } }
  };`);
  const r = J(g, 'fdr2AppointSuccessor("child-1", "vice-chair")');
  expect(r.ok).toBe(true);
  ev(g, `GAME.state.time.day = ${r.effectiveDay};`);
  expect(J(g, 'fdr2SetFounderBackstage(true)').ok).toBe(true);
}

/* 每个接线点：搭法 / 首次调用 / 确认后调用 / 零副作用探针 */
const CASES = [
  { name: '买门店物业（总价+税费满 50 万）',
    call: `GAME.mut.property.buyStore(1, { mortgage: true })`,
    okCall: `GAME.mut.property.buyStore(1, { mortgage: true, founderConfirmed: true })`,
    probe: `({ mode: propLeaseOf(1).mode, mtg: (propState().mortgages || []).length })` },
  { name: '拿地自建商业地产（总投入满 50 万）',
    call: `GAME.mut.property.devStart('广州', PLAN_CITIES['广州'][0], 'S')`,
    okCall: `GAME.mut.property.devStart('广州', PLAN_CITIES['广州'][0], 'S', { founderConfirmed: true })`,
    probe: `({ projects: propState().projects.length })` },
  { name: '整批换设备',
    call: `GAME.mut.digital.startEquipBatch('kitchen')`,
    okCall: `GAME.mut.digital.startEquipBatch('kitchen', null, { founderConfirmed: true })`,
    probe: `({ equip: GAME.state.digital ? Object.keys(GAME.state.digital.equip || {}).length : 0 })` },
  { name: '账目汇到最细一档（¥650,000）',
    setup: `GAME.state.digital = { equip: {}, platform: { level: 2, buildingTo: null, doneDay: null, sinceDay: 1 }, siteReports: [], arrears: 0, log: [], seq: 0, lastDay: 214 };`,
    call: `GAME.mut.digital.upgradePlatform()`,
    okCall: `GAME.mut.digital.upgradePlatform({ founderConfirmed: true })`,
    probe: `({ level: GAME.state.digital.platform.level, buildingTo: GAME.state.digital.platform.buildingTo })` },
  { name: '整批透明厨房',
    call: `GAME.mut.csr.startKitchenBatch('open')`,
    okCall: `GAME.mut.csr.startKitchenBatch('open', null, { founderConfirmed: true })`,
    probe: `({ kitchen: GAME.state.csr ? Object.keys(GAME.state.csr.kitchen || {}).length : 0 })` },
  { name: '往员工关怀基金注资',
    call: `GAME.mut.csr.fundInject(600000)`,
    okCall: `GAME.mut.csr.fundInject(600000, { founderConfirmed: true })`,
    probe: `({ balance: GAME.state.csr && GAME.state.csr.fund ? GAME.state.csr.fund.balance : 0 })` },
  { name: '社区共建备预算',
    call: `GAME.mut.csr.startCommunity(1, 'elder', 600000)`,
    okCall: `GAME.mut.csr.startCommunity(1, 'elder', 600000, { founderConfirmed: true })`,
    probe: `({ community: GAME.state.csr ? (GAME.state.csr.community || []).length : 0 })` },
  { name: '冷链改自家车队买车（¥520,000）',
    call: `GAME.mut.kitchen.setFleetMode('自营')`,
    okCall: `GAME.mut.kitchen.setFleetMode('自营', null, { founderConfirmed: true })`,
    probe: `({ vehicles: kitchenState().fleet.vehicles.length, mode: kitchenState().fleet.mode })`,
    plainOk: r => r === true },
  { name: '中央厨房大额采购下单',
    call: `GAME.mut.kitchen.placeOrder('sup-meat', 40000)`,
    okCall: `GAME.mut.kitchen.placeOrder('sup-meat', 40000, { founderConfirmed: true })`,
    probe: `({ deliveries: kitchenState().supply.deliveries.length, payables: kitchenState().supply.payables.length })` },
  { name: '断供应急大额采购',
    call: `GAME.mut.kitchen.emergencyBuy('肉类', 40000, false)`,
    okCall: `GAME.mut.kitchen.emergencyBuy('肉类', 40000, false, { founderConfirmed: true })`,
    probe: `({ emergencies: kitchenState().supply.emergencies.length })` },
  { name: '原料锁价大额保证金',
    call: `GAME.mut.kitchen.lockPrice('五花肉（冷鲜）', 200000, 30)`,
    okCall: `GAME.mut.kitchen.lockPrice('五花肉（冷鲜）', 200000, 30, { founderConfirmed: true })`,
    probe: `({ deals: kitchenState().deals.length })` },
  { name: '竞标定标大额采购',
    afterBackstage: `__bidId = GAME.mut.kitchen.openBid('肉类', 40000).tender.id;`, plainAfter: true,
    call: `GAME.mut.kitchen.awardBid(__bidId)`,
    okCall: `GAME.mut.kitchen.awardBid(__bidId, null, { founderConfirmed: true })`,
    probe: `({ tender: kitchenState().supply.bids[kitchenState().supply.bids.length - 1].state, deliveries: kitchenState().supply.deliveries.length })` },
  { name: '进口大额采购（到岸价满 50 万）',
    call: `GAME.mut.kitchen.placeImportOrder('imp-spice', 20000, { fxMode: '锁汇' })`,
    okCall: `GAME.mut.kitchen.placeImportOrder('imp-spice', 20000, { fxMode: '锁汇', founderConfirmed: true })`,
    probe: `({ orders: kitchenState().supply.global ? kitchenState().supply.global.orders.length : 0 })` },
  { name: '往新牌子批大笔钱',
    setup: `__bid2 = GAME.mut.brands.propose({ kind: '茶饮', name: '青禾茶饮', hostStoreId: 1, headEmpId: GAME.mut.brands.headCandidates(5)[0].id, budget: 60000 }).brand.id;
      GAME.mut.brands.approveSeed(__bid2); GAME.sel.brandById(__bid2).stage = 'store';`,
    call: `GAME.mut.brands.allocateBudget(__bid2, 600000, 'store')`,
    okCall: `GAME.mut.brands.allocateBudget(__bid2, 600000, 'store', { founderConfirmed: true })`,
    probe: `({ funded: GAME.sel.brandById(__bid2).budget.funded })` },
  { name: '新牌子花费从集团现金补大笔差额',
    setup: `__bid2 = GAME.mut.brands.propose({ kind: '茶饮', name: '青禾茶饮', hostStoreId: 1, headEmpId: GAME.mut.brands.headCandidates(5)[0].id, budget: 60000 }).brand.id;
      GAME.mut.brands.approveSeed(__bid2); GAME.sel.brandById(__bid2).stage = 'store';`,
    call: `GAME.mut.brands.spendBudget(__bid2, 600000, '测试花费')`,
    okCall: `GAME.mut.brands.spendBudget(__bid2, 600000, '测试花费', { founderConfirmed: true })`,
    probe: `({ spent: GAME.sel.brandById(__bid2).budget.spent })` },
  { name: '办加盟商大会大预算',
    setup: `(function () { var st = franchiseState(); st.enabled = true;
      st.partners.push({ id: 'P1', state: '营业中', stage: '已开业' }); })();`,
    call: `GAME.mut.franchise.planConference({ scale: 'large', budget: 600000 })`,
    okCall: `GAME.mut.franchise.planConference({ scale: 'large', budget: 600000, founderConfirmed: true })`,
    probe: `({ conferences: franchiseState().conferences.length })` },
  { name: '员工持股信托分红补记（分红不论金额）',
    setup: `GAME.state.capital = { equityStruct: { founderPct: 80 }, ledger: [] };
      GAME.mut.scfinance.setupTrust({ monthlyYuan: 30000, sharePct: 2 });`,
    call: `GAME.mut.scfinance.trustDividend(1000000)`,
    okCall: `GAME.mut.scfinance.trustDividend(1000000, { founderConfirmed: true })`,
    probe: `({ pool: GAME.state.scfinance.trust.poolYuan, paidOut: GAME.state.scfinance.trust.totalPaidOut })` },
  { name: '母公司往子公司下拨大笔钱',
    setup: `GAME.state.groupfin = { subs: [{ id: 'sub-region:gba', sourceId: 'region:gba', kind: 'region',
      name: '粤港澳大湾区子公司', active: true, cashYuan: 0, transfers: [], assessments: [] }],
      log: [], lastDay: 214, lastTickDay: 214, seq: 1 };`,
    call: `GAME.mut.groupfin.transfer('sub-region:gba', 'down', 600000)`,
    okCall: `GAME.mut.groupfin.transfer('sub-region:gba', 'down', 600000, { founderConfirmed: true })`,
    probe: `({ subCash: GAME.state.groupfin.subs[0].cashYuan, transfers: GAME.state.groupfin.subs[0].transfers.length })` },
  { name: '战略目标严重偏离追加大笔投入',
    setup: `__resId = GAME.mut.summit.addResolution({ title: '门店数冲刺', metric: 'stores', target: 1000, dueInDays: 30 }).resolution.id;`,
    afterBackstage: `GAME.state.time.day = 240;`, plainAfter: true,
    call: `GAME.mut.summit.trackInvest(__resId, 600000)`,
    okCall: `GAME.mut.summit.trackInvest(__resId, 600000, null, { founderConfirmed: true })`,
    probe: `({ disposals: GAME.state.summit.tracking.disposals.length })` },
  { name: '整城撤出处置款',
    call: `GAME.mut.cityEntry.exit('广州')`,
    okCall: `GAME.mut.cityEntry.exit('广州', { founderConfirmed: true })`,
    probe: `({ stores: GAME.state.stores.list.length, total: GAME.state.stores.total })` },
];

for (const c of CASES) {
  test(`没退居二线零变化：${c.name}照旧办`, () => {
    const g = newGame();
    if (c.setup) ev(g, c.setup);
    if (c.afterBackstage && c.plainAfter) ev(g, c.afterBackstage);
    const r = J(g, c.call);
    if (c.plainOk) expect(c.plainOk(r)).toBe(true);
    else expect(r.ok).toBe(true);
  });

  test(`退居二线拦下零副作用、确认后放行：${c.name}`, () => {
    const g = newGame();
    if (c.setup) ev(g, c.setup);
    goBackstage(g);
    if (c.afterBackstage) ev(g, c.afterBackstage);
    const cash0 = ev(g, 'GAME.state.money.cash');
    const before = J(g, c.probe);
    const r = J(g, c.call);
    expect(r.ok).toBe(false);
    expect(r.needFounderConfirm).toBe(true);
    expect(r.founderMustDecide).toBe(true);
    expect(r.blockedBy).toContain('founder');
    expect(r.amountYuan).toBeGreaterThanOrEqual(500000);
    expect(r.reason).toContain('得等老板亲自拍板');
    expect(r.reason).not.toMatch(ARCH);
    expect(ev(g, 'GAME.state.money.cash')).toBe(cash0);
    expect(J(g, c.probe)).toEqual(before);
    const ok = J(g, c.okCall);
    if (c.plainOk) expect(c.plainOk(ok)).toBe(true);
    else expect(ok.ok).toBe(true);
  });
}

test('退居二线没到那条线照旧：小额注资/采购/区域总部设立费不拦', () => {
  const g = newGame();
  goBackstage(g);
  expect(J(g, 'GAME.mut.csr.fundInject(1000)').ok).toBe(true);
  expect(J(g, `GAME.mut.kitchen.placeOrder('sup-meat', 300)`).ok).toBe(true);
  /* 区域总部设立费 ¥300,000 没到线，不接门、退居二线也照旧设立 */
  const r = J(g, `GAME.mut.region.setupHQ('gba')`);
  expect(r.ok).toBe(true);
  expect(r.setupFee).toBe(300000);
});
