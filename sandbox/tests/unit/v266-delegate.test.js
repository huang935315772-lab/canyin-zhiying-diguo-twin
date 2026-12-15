/* twin v2.66 · 代行影响双路径：v2.65 代行来客影响单一出口
 * fdr2DelegatedOpsFactor(day)（封顶 ±2%）原只乘 sim.js 来客合并
 * 处，本版顾客需求基数（customer/cust2.js custDemandBase）照
 * digitalStoreEffect 速度截 / riskmgmtStoreTrafficFactor 同款接
 * 线：守卫式取同一值乘一次。两条路径互斥不叠乘——顾客需求就绪
 * 时到店只走 cust2 需求切片、未就绪才走 sim expectedTraffic，
 * 一笔来客只进一条（sim._flowStep 入口守卫）。亲政/没代行/暂停
 * 代行/函数缺失/返回值写坏恒 1 零变化，不落新键。 */
import { test, expect } from 'vitest';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ev } from './harness.js';
import { createGameWithNewMods } from './newmods-harness.js';

const SANDBOX = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const load = (g, f) => runInContext(fs.readFileSync(path.join(SANDBOX, f), 'utf8'), g, { filename: f });

function fresh(withFounder = true) {
  const g = createGameWithNewMods();
  load(g, 'customer/cust2.js');
  load(g, 'sim.js');
  if (withFounder) {
    load(g, 'founder/founder.js');
    load(g, 'founder/founder2.js');
    load(g, 'founder/founder-ui.js');
  }
  ev(g, 'GAME.state.money.cash = 1000000;');
  return g;
}
const J = (g, code) => JSON.parse(ev(g, `JSON.stringify(${code})`));
const day = g => ev(g, 'GAME.state.time.day');
const setDay = (g, d) => ev(g, `GAME.state.time.day = ${d};`);
const factor = g => ev(g, 'fdr2DelegatedOpsFactor()');
const STORE = '{ id: 1, seats: 200, health: 80 }';
const custBase = g => ev(g, `custDemandBase(${STORE}, GAME.state.time.day)`);
const simTraffic = g => ev(g, `SIM.expectedTraffic(${STORE}, GAME.state.time.day)`);

function seedCandidate(g, opts = {}) {
  const assessments = opts.assessments === undefined
    ? [{ day: 120, score: 88, grade: '可接班' }] : opts.assessments;
  ev(g, `GAME.state.founderLife = {
    seq: 0, assets: [], debts: [], ledger: [], related: [], relatedWarnings: [],
    taxHist: [], bonusYears: {}, reputationHit: 0, lastTickDay: null, lastMonthlyKey: '',
    legacy: { will: null, gifts: [], trust: null, familyEquityPct: 0,
      succession: {
        plan: { startedDay: 100, planB: null, candidates: [
          { id: 'child-1', kind: 'child', refId: 'child-1', name: '小满', enrolledDay: 100,
            rotations: [], assessments: ${JSON.stringify(assessments)},
            grade: '可接班', lastAssessDay: 120 } ] },
        charterExec: [], charterReviews: [], allocTarget: null, rebalanceHist: [],
        pilots: [], boardEvals: [], familyMeetings: [] } }
  };`);
  if (opts.ability !== undefined || opts.horizon !== undefined) {
    ev(g, `var v = _fdr2Ensure(); v.life.members.forEach(function (m) {
      if (m.id === "child-1") {
        ${opts.ability !== undefined ? `m.ability = ${opts.ability};` : ''}
        ${opts.horizon !== undefined ? `m.horizon = ${opts.horizon};` : ''}
      } });`);
  }
}
function appoint(g) {
  const r = J(g, 'fdr2AppointSuccessor("child-1", "vice-chair")');
  expect(r.ok).toBe(true);
  setDay(g, r.effectiveDay);
  expect(J(g, 'fdr2SuccessionOverview()').appointment.status).toBe('在任');
  return r;
}

test('函数缺失/返回值写坏恒 1：需求基数零变化，不落新键不动账', () => {
  const g = fresh(false); // founder2 未拼入，fdr2DelegatedOpsFactor 不存在
  expect(ev(g, 'typeof fdr2DelegatedOpsFactor')).toBe('undefined');
  const base = custBase(g);
  expect(base).toBeGreaterThan(0);
  const keysBefore = ev(g, 'Object.keys(GAME.state).sort().join(",")');
  // 恒 1 的桩与缺失同值；写坏的返回值（NaN/0/负数/抛错）一律回 1
  for (const stub of ['function () { return 1; }', 'function () { return NaN; }',
    'function () { return 0; }', 'function () { return -1; }',
    'function () { throw new Error("x"); }']) {
    ev(g, `fdr2DelegatedOpsFactor = ${stub};`);
    expect(custBase(g)).toBe(base);
  }
  expect(ev(g, 'Object.keys(GAME.state).sort().join(",")')).toBe(keysBefore);
  expect(ev(g, 'GAME.state.founderLife')).toBeUndefined();
  expect(ev(g, 'GAME.state.money.cash')).toBe(1000000);
});

test('亲政/没代行恒 1：需求基数与 sim 来客都与代行前原样一致', () => {
  const g = fresh();
  expect(factor(g)).toBe(1); // 默认开局，没人代行
  expect(custBase(g)).toBeGreaterThan(0);
  seedCandidate(g, { ability: 85, horizon: 80, assessments: [{ day: 120, score: 92, grade: '可接班' }] });
  appoint(g); // 有人在任但没退居二线（亲政）；同日取基数比对
  expect(factor(g)).toBe(1);
  const baseCust = custBase(g);
  const baseSim = simTraffic(g);
  // 与「系数恒 1」逐位一致：亲政那截等于没乘
  ev(g, 'var _origDlg = fdr2DelegatedOpsFactor; fdr2DelegatedOpsFactor = function () { return 1; };');
  expect(custBase(g)).toBe(baseCust);
  expect(simTraffic(g)).toBe(baseSim);
  ev(g, 'fdr2DelegatedOpsFactor = _origDlg;');
  expect(ev(g, 'GAME.state.money.cash')).toBe(1000000);
});

test('cust2 路径同值：代行需求基数乘同一系数，涨跌都跟单一出口走', () => {
  // 进取、本事 85：封顶 +2%，需求基数恰乘 1.02（不是平方）
  const g = fresh();
  seedCandidate(g, { ability: 85, horizon: 80, assessments: [{ day: 120, score: 92, grade: '可接班' }] });
  appoint(g);
  const baseCust = custBase(g);
  expect(J(g, 'fdr2SetFounderBackstage(true)').ok).toBe(true);
  expect(factor(g)).toBe(1.02);
  const ratio = custBase(g) / baseCust;
  expect(ratio).toBeCloseTo(1.02, 10);
  expect(ratio).toBeCloseTo(factor(g), 10);
  expect(Math.abs(ratio - 1.02 * 1.02)).toBeGreaterThan(0.01);
  // 只代行小事：浮动减半，需求基数跟着同一值走
  ev(g, 'GAME.state.founderLife.legacy.succession.plan.candidates[0].grade = "接班梯队";');
  expect(J(g, 'fdr2SuccessionOverview()').appointmentAlert.status).toBe('待处置');
  expect(J(g, 'fdr2SetDelegateLimit("small")').ok).toBe(true);
  expect(custBase(g) / baseCust).toBeCloseTo(factor(g), 10);
  // 暂停代行：系数回 1，需求基数回到亲政原样
  expect(J(g, 'fdr2SetDelegateLimit("paused")').ok).toBe(true);
  expect(factor(g)).toBe(1);
  expect(custBase(g)).toBe(baseCust);
  expect(ev(g, 'GAME.state.money.cash')).toBe(1000000);
  // 进取但本事只有 30：封顶 -2%，需求基数恰乘 0.98
  const g2 = fresh();
  seedCandidate(g2, { ability: 30, horizon: 80, assessments: [{ day: 120, score: 92, grade: '可接班' }] });
  appoint(g2);
  const base2 = custBase(g2);
  expect(J(g2, 'fdr2SetFounderBackstage(true)').ok).toBe(true);
  expect(factor(g2)).toBe(0.98);
  expect(custBase(g2) / base2).toBeCloseTo(0.98, 10);
  expect(custBase(g2)).toBeLessThan(base2);
});

test('互斥不双乘：两条路径各乘一次，入口守卫保证一笔来客只进一条', () => {
  const g = fresh();
  seedCandidate(g, { ability: 85, horizon: 80, assessments: [{ day: 120, score: 92, grade: '可接班' }] });
  appoint(g);
  const baseCust = custBase(g);
  const baseSim = simTraffic(g);
  expect(J(g, 'fdr2SetFounderBackstage(true)').ok).toBe(true);
  expect(factor(g)).toBe(1.02);
  // cust2 路径：恰一次；sim 路径：恰一次（取整误差内），都不是平方
  expect(custBase(g) / baseCust).toBeCloseTo(1.02, 10);
  expect(Math.abs(simTraffic(g) - baseSim * 1.02)).toBeLessThanOrEqual(1);
  expect(Math.abs(simTraffic(g) - baseSim * 1.02 * 1.02)).toBeGreaterThan(1);
  // 结构互斥（与 digital/risk 两截先例同款）：_flowStep 入口 CUST2
  // 就绪即进逐客需求路径并 return，expectedTraffic 聚合分支在其后、
  // 只在未就绪且回退开关开时可达，同一笔到店不会两边各生成一次。
  const simSrc = fs.readFileSync(path.join(SANDBOX, 'sim.js'), 'utf8');
  const flow = simSrc.slice(simSrc.indexOf('SIM._flowStep = function'));
  const guardAt = flow.indexOf('if (_c2ready) return SIM._custTick');
  const aggAt = flow.indexOf('_et = SIM.expectedTraffic(store, _day10, f)');
  expect(guardAt).toBeGreaterThanOrEqual(0);
  expect(aggAt).toBeGreaterThan(guardAt);
  // cust2 侧只乘一截：需求基数里代行系数只出现一次乘法
  const cust2Src = fs.readFileSync(path.join(SANDBOX, 'customer/cust2.js'), 'utf8');
  const demandFn = cust2Src.slice(cust2Src.indexOf('function custDemandBase'),
    cust2Src.indexOf('function _cust2ZoneMix'));
  expect(demandFn.match(/\* dlgF/g)).toHaveLength(1);
  expect(demandFn.match(/dlgF = fdr2DelegatedOpsFactor\(day\)/g)).toHaveLength(1);
  expect(day(g)).toBeGreaterThan(0);
});
