/* twin v2.51 · 影响出口消费（A 组逻辑接线）。
 * v2.50 三个单一出口接进经营结算：
 *  - annualEffect() 士气→来客、口碑→口碑分（storeops 换算封顶，
 *    sim 经 storeOpsTrafficFactor / custRepFactor、顾客需求经
 *    custDemandBase / 选店口碑分，两路径同值互斥不叠乘）；
 *  - csrStoreEffect() 来客截→来客、好感截→口碑分（同上）；
 *  - governanceFinanceEffect() rateBp→银行新贷款/新发债券报价，
 *    valuationMult→估值报告合成区间（各消费一次）。
 * 开局/未开启恒中性零变化；模块不在场守卫降级不报错。
 * 加载：newmods（bank/customer/capital/finance）+ storeops/annual/
 * csr/governance/cust2。 */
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

function newGame() {
  const g = createGameWithNewMods();
  load(g, 'storeops/storeops.js');
  load(g, 'annual.js');
  load(g, 'csr.js');
  load(g, 'governance.js');
  load(g, 'customer/cust2.js');
  ev(g, `GAME.state.stores.list = [
    { id: 1, name: '行无疆·广州1店', city: '广州', zone: '珠江新城', kind: '快餐', area: 120, seats: 60, health: 88, revenue: 9000, profit: 900, rating: 4.6, mgr: '马俊杰', staff: 12, status: '营业中' },
    { id: 2, name: '行无疆·广州2店', city: '广州', zone: '客村', kind: '快餐', area: 120, seats: 60, health: 88, revenue: 9000, profit: 900, rating: 4.6, mgr: '罗美玲', staff: 12, status: '营业中' }
  ];
  GAME.state.stores.total = 2;
  GAME.state.money.cash = 5000000;
  capState();
  GAME.state.capital.equityStruct = { founderPct: 78, investorPct: 10, platformPct: 12, familyPct: 0, optionPoolPct: 0, employeePct: 0, regCapitalC: 1000000000, history: [] };`);
  return g;
}
/* 直接摆好大会影响（出口状态形状同 annual.js 落键形状） */
function setAnnual(g, morale, reputation, untilDay = 300) {
  ev(g, `GAME.state.annual = { current: null, past: [], goals: [], archive: [],
    effect: { morale: ${morale}, reputation: ${reputation}, untilDay: ${untilDay}, source: '测试' },
    lastDay: GAME.state.time.day, seq: 0, log: [] };`);
}

test('开局零变化：三出口未开启时来客/口碑/报价/估值倍率全中性，只读不落键', () => {
  const g = newGame();
  expect(J(g, 'v251StoreEffectParts(1)')).toMatchObject({ guestFactor: 1, guestPct: 0, repDelta: 0 });
  expect(ev(g, 'storeOpsTrafficFactor(1)')).toBe(1);
  expect(ev(g, 'custV251RepDelta(GAME.state.stores.list[0])')).toBe(0);
  const base1 = ev(g, 'custDemandBase(GAME.state.stores.list[0], GAME.state.time.day)');
  const base2 = ev(g, 'custDemandBase(GAME.state.stores.list[1], GAME.state.time.day)');
  expect(base1).toBe(base2); // 同条件两店需求基数一致，无暗加成
  expect(J(g, 'bankGovernanceBp()')).toMatchObject({ started: false, rateBp: 0 });
  const q = J(g, `bankQuoteOf('icbc')`);
  expect(q.govBp).toBe(0);
  expect(J(g, 'valGovernanceEffect()')).toMatchObject({ started: false, valuationMult: 1 });
  expect(ev(g, 'GAME.state.annual')).toBeUndefined();
  expect(ev(g, 'GAME.state.csr')).toBeUndefined();
  expect(ev(g, 'GAME.state.governance')).toBeUndefined();
});

test('模块不在场降级：没载 annual/csr/governance 时结算侧恒中性不报错', () => {
  const g = createGame();
  load(g, 'storeops/storeops.js');
  load(g, 'customer/customers.js');
  load(g, 'bank/bank.js');
  ev(g, `GAME.state.stores.list = [{ id: 1, name: '行无疆·广州1店', city: '广州', seats: 60, health: 88, status: '营业中' }];`);
  expect(J(g, 'v251StoreEffectParts(1)')).toMatchObject({ guestFactor: 1, repDelta: 0 });
  expect(ev(g, 'storeOpsTrafficFactor(1)')).toBe(1);
  expect(J(g, 'bankGovernanceBp()')).toMatchObject({ rateBp: 0 });
});

test('大会士气/口碑真生效：士气进两条来客路径同值，口碑进口碑分，过期归零', () => {
  const g = newGame();
  const store = 'GAME.state.stores.list[0]';
  const demand0 = ev(g, `custDemandBase(${store}, GAME.state.time.day)`);
  const repF0 = ev(g, `custRepFactor(${store})`);
  setAnnual(g, 5, 3); // 士气封顶 5、口碑封顶 3
  const parts = J(g, 'v251StoreEffectParts(1)');
  expect(parts.guestPct).toBe(1.5); // 5 × 0.3%
  expect(parts.guestFactor).toBe(1.015);
  expect(parts.repDelta).toBe(3);
  // sim 路径：storeOpsTrafficFactor 只乘这一次
  expect(ev(g, 'storeOpsTrafficFactor(1)')).toBe(1.015);
  // 顾客需求路径：同一系数乘需求基数（互斥，不与 sim 叠乘）
  const demand1 = ev(g, `custDemandBase(${store}, GAME.state.time.day)`);
  expect(demand1 / demand0).toBeCloseTo(1.015, 6);
  // 口碑分：综合口碑 +3 分 → 系数 +3×0.0043
  expect(ev(g, `custRepFactor(${store})`) - repF0).toBeCloseTo(3 * 0.0043, 6);
  expect(J(g, `custRepFactorParts(${store})`).v251Delta).toBe(3);
  // 过期自动归零
  setAnnual(g, 5, 3, 200); // untilDay 已过（当前第 214 天）
  expect(J(g, 'v251StoreEffectParts(1)')).toMatchObject({ guestFactor: 1, repDelta: 0 });
  expect(ev(g, 'storeOpsTrafficFactor(1)')).toBe(1);
  // 负士气/负口碑同样生效且有下限
  setAnnual(g, -3, -2);
  expect(J(g, 'v251StoreEffectParts(1)')).toMatchObject({ guestPct: -0.9, repDelta: -2 });
});

test('做好事真生效：透明厨房建成后来客与口碑分都动，没做的店不动', () => {
  const g = newGame();
  const demand0 = ev(g, 'custDemandBase(GAME.state.stores.list[0], GAME.state.time.day)');
  expect(J(g, `GAME.mut.csr.startKitchen(1, 'glass')`).ok).toBe(true);
  // 在做期间没效果
  expect(J(g, 'v251StoreEffectParts(1)')).toMatchObject({ guestFactor: 1, repDelta: 0 });
  ev(g, 'GAME.state.time.day = 224;');
  J(g, 'csrV250Tick(224)'); // 建成：好感 3%、来客 1%
  const parts = J(g, 'v251StoreEffectParts(1)');
  expect(parts.csrTrustPct).toBe(3);
  expect(parts.csrGuestPct).toBe(1);
  expect(parts.guestFactor).toBe(1.01);
  expect(parts.repDelta).toBe(0.9); // 3% × 0.3 分
  expect(ev(g, 'storeOpsTrafficFactor(1)')).toBe(1.01);
  expect(ev(g, 'storeOpsTrafficFactor(2)')).toBe(1); // 没做的店零变化
  const demand1 = ev(g, 'custDemandBase(GAME.state.stores.list[0], GAME.state.time.day)');
  expect(demand1 / demand0).toBeCloseTo(1.01, 6);
});

test('合并封顶防双计：大会拉满 + 好事拉满，来客封顶 +7.5%、口碑封顶 +5 分，只算一次', () => {
  const g = newGame();
  ev(g, `GAME.mut.csr.startKitchen(1, 'glass');
         GAME.mut.csr.startKitchen(1, 'screen');
         GAME.mut.csr.startKitchen(1, 'open');
         GAME.mut.csr.startCommunity(1, 'elder', 30000);
         GAME.mut.csr.startCommunity(1, 'activity', 30000);
         GAME.mut.csr.applyCert(1);`);
  ev(g, 'GAME.state.time.day = 228;');
  J(g, 'csrV250Tick(228)');
  expect(J(g, 'csrStoreEffect(1)')).toMatchObject({ trustPct: 10, guestPct: 6 }); // 出口先封顶
  setAnnual(g, 5, 3);
  const parts = J(g, 'v251StoreEffectParts(1)');
  // 来客原始 6 + 5×0.3 = 7.5，恰封顶；口碑原始 3 + 10×0.3 = 6，封顶 5
  expect(parts.guestPct).toBe(7.5);
  expect(parts.guestFactor).toBe(1.075);
  expect(parts.repDelta).toBe(5);
  // 两条路径各乘一次同一系数，不出现 1.075²
  expect(ev(g, 'storeOpsTrafficFactor(1)')).toBe(1.075);
  const d1 = ev(g, 'custDemandBase(GAME.state.stores.list[0], GAME.state.time.day)');
  const d2 = ev(g, 'custDemandBase(GAME.state.stores.list[1], GAME.state.time.day)');
  // 2 号店只有大会士气截（全公司），无好事截：1.015；比值 = 1.075/1.015
  expect(d1 / d2).toBeCloseTo(1.075 / 1.015, 6);
  // 出口数值被改大也冲不破换算封顶（防脏状态）
  setAnnual(g, 99, 99);
  expect(J(g, 'v251StoreEffectParts(1)').guestPct).toBeLessThanOrEqual(7.5);
  expect(J(g, 'v251StoreEffectParts(1)').repDelta).toBeLessThanOrEqual(5);
});

test('治理进银行报价：立董事会后新贷款报价按 rateBp 动，抵押不动，债券同截', () => {
  const g = newGame();
  const q0 = J(g, `bankQuoteOf('icbc')`);
  const bond0 = J(g, 'bankBondQuote(3000000, 3)');
  expect(q0.govBp).toBe(0);
  expect(bond0.govBp).toBe(0);
  // 立董事会 + 三位独董 + 监事会：治理齐整，rateBp 为负（借钱便宜）
  ev(g, `GAME.mut.governance.establishBoard();
         GAME.mut.governance.appointIndependent('chen');
         GAME.mut.governance.appointIndependent('zhou');
         GAME.mut.governance.appointIndependent('wu');
         GAME.mut.governance.establishSupervisory();`);
  const eff = J(g, 'governanceFinanceEffect()');
  expect(eff.started).toBe(true);
  expect(eff.rateBp).toBeLessThan(0);
  expect(eff.rateBp).toBeGreaterThanOrEqual(-30);
  expect(J(g, 'bankGovernanceBp()').rateBp).toBe(eff.rateBp);
  const q1 = J(g, `bankQuoteOf('icbc')`); // 同日缓存须感知治理变化
  expect(q1.govBp).toBe(eff.rateBp);
  expect(Math.round((q1.loanOp - q0.loanOp) * 10000)).toBe(eff.rateBp);
  expect(Math.round((q1.loanCredit - q0.loanCredit) * 10000)).toBe(eff.rateBp);
  expect(q1.loanMortgage).toBe(q0.loanMortgage); // 抵押看抵押物，不吃治理截
  const bond1 = J(g, 'bankBondQuote(3000000, 3)');
  expect(bond1.govBp).toBe(eff.rateBp);
  expect(Math.round((bond1.couponRate - bond0.couponRate) * 10000)).toBe(eff.rateBp);
});

test('治理进估值：合成区间乘 valuationMult 一次，桥按新中枢，报告明示', () => {
  const g = newGame();
  // 健康账目 fixture（同 finance-invariants 口径）
  ev(g, `(function(){
    var list = [];
    for (var i = 1; i <= 8; i++) list.push({ id: i, name: '行无疆·广州' + i + '店', city: '广州', area: 200, staff: 10, health: 85, open: '2024-01-01', revenue: 6000, revTotal: 4320000, seats: 60, status: '营业中' });
    GAME.state.stores.list = list; GAME.state.stores.total = 8;
    var per = list.map(function (s) { return { id: s.id, name: s.name, city: '广州', revC: 54000000, foodC: 20520000, rentC: 2400000, laborC: 4500000, days: 30 }; });
    vstate().finHistory.push({ ym: '2026-11', closedDay: 200, days: 30, source: 'live',
      group: { revC: 432000000, foodC: 164160000, rentC: 19200000, laborStoreC: 36000000, laborHqC: 20000000, utilC: 25920000, delivCostC: 0, ebitdaC: 166720000, taxPaidC: 0, citRateBp: 500 },
      perStore: per, cohorts: [], bs: null, citLossCarryC: 0 });
  })()`);
  J(g, 'valRunValuation({ _noArch: true })'); // 先跑一份把采集补齐，后面同口径比
  const r0 = J(g, 'valRunValuation({ _noArch: true })');
  expect(r0.governance.valuationMult).toBe(1);
  expect(r0.synth.midC).toBeGreaterThan(0);
  // 直接摆好治理齐整的状态（不走真扣流程，免得现金变化混进估值比对；
  // 真扣流程在 v250-governance 与本文件银行报价一条里已覆盖）
  ev(g, `GAME.state.governance = {
    board: { establishedDay: 214, termStartDay: 214, termEndDay: 214 + 1095,
      seats: [
        { id: 'founder', type: 'founder', name: '创始人（你）', sinceDay: 214 },
        { id: 'investor', type: 'investor', name: '早期投资人代表', sinceDay: 214 },
        { id: 'employee', type: 'employee', name: '员工代表', sinceDay: 214 },
        { id: 'ind-chen', type: 'independent', candidateId: 'chen', name: '陈守正', annualYuan: 180000, monthlyYuan: 15000, sinceDay: 214, nextPayDay: 244 },
        { id: 'ind-zhou', type: 'independent', candidateId: 'zhou', name: '周明澜', annualYuan: 240000, monthlyYuan: 20000, sinceDay: 214, nextPayDay: 244 },
        { id: 'ind-wu', type: 'independent', candidateId: 'wu', name: '吴嘉树', annualYuan: 156000, monthlyYuan: 13000, sinceDay: 214, nextPayDay: 244 }
      ], nextMeetingDay: 304, lastMeetingDay: 214, meetingsHeld: 1 },
    supervisory: { establishedDay: 214, monthlyYuan: 12000, nextPayDay: 244,
      nextCheckDay: 304, lastCheckDay: 214, checksHeld: 1, findings: [], reports: [] },
    proposals: [], meetings: [], decisions: [], arrears: 0, lastDay: 214, seq: 0, log: [] };`);
  const eff = J(g, 'governanceFinanceEffect()');
  expect(eff.valuationMult).toBeGreaterThan(1);
  expect(eff.valuationMult).toBeLessThanOrEqual(1.03);
  const r1 = J(g, 'valRunValuation({ _noArch: true })');
  expect(r1.governance.valuationMult).toBe(eff.valuationMult);
  expect(r1.synth.governanceMult).toBe(eff.valuationMult);
  // 只乘一次：中枢比值 ≈ 倍率（两次估值间采集口径有千分级漂移，
  // 容忍 0.005），远离倍率平方，证明没乘两遍
  expect(Math.abs(r1.synth.midC / r0.synth.midC - eff.valuationMult)).toBeLessThan(0.005);
  expect(Math.abs(r1.synth.lowC / r0.synth.lowC - eff.valuationMult)).toBeLessThan(0.005);
  // 股权桥按乘完的中枢：equity = EV + 现金 - 债务（桥口径不变）
  expect(r1.bridge.evC).toBe(r1.synth.midC);
  expect(r1.bridge.equityC).toBe(r1.bridge.evC + r1.bridge.cashC - r1.bridge.debtC + r1.bridge.nonOpC);
  expect(r1.assumptions.join('')).toContain('公司治理齐整');
  expect(r1.inputHash).not.toBe(r0.inputHash); // 治理进哈希，复算可查
});
