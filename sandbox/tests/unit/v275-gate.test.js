/* twin v2.75 · 大事门过门后失败回滚 + 自动划拨/持股分红口径：
 * 过门放行先记的账（董事会通过销账、同类累计记一笔）办成才
 * 算数；随后没办成整笔撤回，通过记录恢复、同类累计不占窗
 * 口，重复撤/落账后再撤都不动别笔。战略组合月度自动划拨按
 * 整月总额过门一次，超线拦下等确认/表决、不落空；员工持股
 * 分红从现金真付的过门，冲应付/信托自动跟随的是已定分红的
 * 发放，不再另议但明说来历、金额与去向。开局零变化。 */
import { test, expect } from 'vitest';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ev } from './harness.js';
import { createGameWithNewMods } from './newmods-harness.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const load = (g, f) => runInContext(fs.readFileSync(path.join(SB, f), 'utf8'), g, { filename: f });
const J = (g, code) => JSON.parse(ev(g, `JSON.stringify(${code})`));
const ARCH = /状态机|决策引擎|规则引擎|模型口径|内部模型|工作台皮肤|LLM|GOAP|单一出口|判定口|聚合账|凭据|gateTicket/;

function fresh(cashYuan = 20000000) {
  const g = createGameWithNewMods();
  load(g, 'history/history.js');
  load(g, 'governance.js');
  load(g, 'founder/founder.js');
  load(g, 'founder/founder2.js');
  ev(g, `seedTalent(); seedAppr();
    GAME.state.money.cash = ${cashYuan};
    GAME.state.capital = GAME.state.capital || {};
    GAME.state.capital.equityStruct = { founderPct: 78, investorPct: 10, platformPct: 12 };`);
  return g;
}
function boardWithInd(g) {
  ev(g, `GAME.mut.governance.establishBoard();
         GAME.mut.governance.appointIndependent('chen');`);
}
function seedCandidate(g) {
  ev(g, `GAME.state.founderLife = {
    seq: 0, assets: [], debts: [], ledger: [], related: [],
    relatedWarnings: [], taxHist: [], bonusYears: {}, reputationHit: 0,
    lastTickDay: null, lastMonthlyKey: '',
    legacy: { will: null, gifts: [], trust: null, familyEquityPct: 0,
      succession: {
        plan: { startedDay: 100, planB: null, candidates: [
          { id: 'child-1', kind: 'child', refId: 'child-1', name: '小满',
            enrolledDay: 100, rotations: [],
            assessments: [{ day: 120, score: 88, grade: '可接班' }],
            grade: '可接班', lastAssessDay: 120 } ] },
        charterExec: [], charterReviews: [], allocTarget: null,
        rebalanceHist: [], pilots: [], boardEvals: [],
        familyMeetings: [] } } };`);
  ev(g, `var v = _fdr2Ensure(); v.life.members.forEach(function (m) {
    if (m.id === "child-1") m.ability = 85; });`);
}
function appointBackstage(g) {
  seedCandidate(g);
  const r = J(g, 'fdr2AppointSuccessor("child-1", "vice-chair")');
  expect(r.ok).toBe(true);
  ev(g, `GAME.state.time.day = ${r.effectiveDay};`);
  expect(J(g, 'fdr2SetFounderBackstage(true)').ok).toBe(true);
}
const windowOf = (g, kind) => J(g, `fdr2MajorSpendWindow('${kind}')`);
const cash = g => ev(g, 'GAME.state.money.cash');

test('过门后没办成整笔撤回：通过记录恢复、同类累计不占窗口，重复撤不动', () => {
  const g = fresh();
  boardWithInd(g);
  expect(J(g, `gvPropose('invest', '新建中央厨房', 600000)`).ok).toBe(true);
  J(g, 'gvHoldBoardMeeting()');
  ev(g, 'globalThis.__opts = {};');
  expect(ev(g, `governanceMajorExecuteGate('invest', 600000, __opts,
    { boardCheck: true, boardConsume: true })`)).toBeNull();
  expect(windowOf(g, 'invest')).toMatchObject({ sumYuan: 600000, count: 1 });
  expect(ev(g, 'GAME.state.governance.proposals[0].consumedDay')).not.toBeNull();
  // 同一通过不能再办第二笔
  expect(J(g, `governanceMajorExecuteGate('invest', 600000, {},
    { boardCheck: true, boardConsume: true })`).blockedBy).toContain('board');

  const rb = J(g, 'governanceMajorGateRollback(__opts)');
  expect(rb).toMatchObject({ ok: true, rolledBack: true,
    spendRemoved: true, proposalRestored: true });
  expect(windowOf(g, 'invest')).toMatchObject({ sumYuan: 0, count: 0 });
  expect(ev(g, 'GAME.state.governance.proposals[0].consumedDay')).toBeNull();
  const log = ev(g, `GAME.state.governance.log.map(x => x.text).join('\\n')`);
  expect(log).toContain('没办成');
  expect(log).toContain('恢复留着');
  expect(log).not.toMatch(ARCH);

  // 重复撤：什么都不动
  expect(J(g, 'governanceMajorGateRollback(__opts)').rolledBack).toBe(false);
  expect(windowOf(g, 'invest')).toMatchObject({ sumYuan: 0, count: 0 });
  expect(ev(g, 'GAME.state.governance.proposals[0].consumedDay')).toBeNull();

  // 条件够了原样再办：同一份通过放行，办成落账后撤不掉
  ev(g, 'globalThis.__opts2 = {};');
  expect(ev(g, `governanceMajorExecuteGate('invest', 600000, __opts2,
    { boardCheck: true, boardConsume: true })`)).toBeNull();
  expect(J(g, 'governanceMajorGateCommit(__opts2)').committed).toBe(true);
  expect(J(g, 'governanceMajorGateRollback(__opts2)').rolledBack).toBe(false);
  expect(windowOf(g, 'invest')).toMatchObject({ sumYuan: 600000, count: 1 });
  expect(ev(g, 'GAME.state.governance.proposals[0].consumedDay')).not.toBeNull();
});

test('同日同类同金额两笔只撤没办成那一笔，防重复回滚误撤别笔', () => {
  const g = fresh();
  appointBackstage(g);
  ev(g, 'globalThis.__a = {}; globalThis.__b = { founderConfirmed: true };');
  expect(ev(g, `governanceMajorExecuteGate('guarantee', 300000, __a)`)).toBeNull();
  expect(ev(g, `governanceMajorExecuteGate('guarantee', 300000, __b)`)).toBeNull();
  expect(windowOf(g, 'contingent')).toMatchObject({ sumYuan: 600000, count: 2 });
  expect(J(g, 'governanceMajorGateRollback(__b)'))
    .toMatchObject({ rolledBack: true, spendRemoved: true });
  expect(windowOf(g, 'contingent')).toMatchObject({ sumYuan: 300000, count: 1 });
  // 再撤同一张、再撤已落定的第一笔，都不动剩下那一笔
  expect(J(g, 'governanceMajorGateRollback(__b)').rolledBack).toBe(false);
  expect(J(g, 'governanceMajorGateCommit(__a)').committed).toBe(true);
  expect(J(g, 'governanceMajorGateRollback(__a)').rolledBack).toBe(false);
  expect(windowOf(g, 'contingent')).toMatchObject({ sumYuan: 300000, count: 1 });
});

test('执行处失败自动回滚（扩张预算）：现金不够没付成，通过与累计都恢复，补钱再批办成', () => {
  const g = fresh();
  boardWithInd(g);
  expect(J(g, `gvPropose('invest', '广州开八家店', 928000)`).ok).toBe(true);
  J(g, 'gvHoldBoardMeeting()');
  ev(g, `globalThis.__p = createPlan('广州', 8);
         approvePlanStage(__p); advancePlan(__p, 100);`);
  expect(ev(g, '__p.cur')).toBe(3);
  expect(ev(g, '__p.stages[3].status')).toBe('gate');
  ev(g, 'GAME.state.money.cash = 100000;');
  const fail = J(g, 'approvePlanStage(__p, {})');
  expect(fail.ok).toBe(false);
  expect(fail.reason).toContain('现金不足');
  expect(cash(g)).toBe(100000);
  expect(ev(g, '__p.stages[3].status')).toBe('gate');
  expect(windowOf(g, 'invest')).toMatchObject({ sumYuan: 0, count: 0 });
  expect(ev(g, `GAME.state.governance.proposals.find(p => p.kind === 'invest').consumedDay`))
    .toBeNull();
  // 补上现金原样再批：办成扣款，通过销账、累计记一笔
  ev(g, 'GAME.state.money.cash = 5000000;');
  expect(J(g, 'approvePlanStage(__p, {})').ok).toBe(true);
  expect(cash(g)).toBe(5000000 - 928000);
  expect(windowOf(g, 'invest')).toMatchObject({ sumYuan: 928000, count: 1 });
  expect(ev(g, `GAME.state.governance.proposals.find(p => p.kind === 'invest').consumedDay`))
    .not.toBeNull();
});

test('战略组合月度划拨：退居二线月划超线整笔拦下等确认，不落空，确认后划', () => {
  const g = fresh();
  appointBackstage(g);
  const cash0 = cash(g);
  expect(J(g, `strategySetPortfolio({ annualTotal: 7200000, shares: { expand: 100 } })`).ok)
    .toBe(true);
  const t = J(g, 'strategyV248Tick(gDay)');
  expect(t.allocated).toBe(0);
  expect(t.gateBlocked).toMatchObject({ amount: 600000, needFounderConfirm: true });
  expect(t.gateBlocked.blockedBy).toContain('founder');
  expect(t.gateBlocked.reason).toContain('先拦下等确认');
  expect(t.gateBlocked.reason).not.toMatch(ARCH);
  expect(cash(g)).toBe(cash0);
  const view = J(g, 'strategyPortfolioView()');
  expect(view.pendingGate).toMatchObject({ amount: 600000, needFounderConfirm: true });
  expect(view.missedCount).toBe(0);
  expect(windowOf(g, 'invest')).toMatchObject({ sumYuan: 0, count: 0 });
  // 拖过一个月也不落空、不重复记拦截
  ev(g, 'gDay += 40; GAME.state.time.day += 40;');
  const t2 = J(g, 'strategyV248Tick(gDay)');
  expect(t2.allocated).toBe(0);
  expect(t2.gateBlocked.amount).toBe(600000);
  expect(J(g, 'strategyPortfolioView()').missedCount).toBe(0);
  expect(ev(g, `GAME.state.projects.strategy.v248.ledger
    .filter(x => x.kind === '划拨拦截').length`)).toBe(1);
  expect(J(g, 'strategyPortfolioView()').totalInvested).toBe(0);
  // 亲手确认：整月 60 万一次划走，待确认清掉
  const cashBeforeConfirm = cash(g);
  const ok = J(g, 'strategyConfirmPortfolioAlloc()');
  expect(ok.ok).toBe(true);
  expect(ok.allocated).toBe(600000);
  expect(cash(g)).toBe(cashBeforeConfirm - 600000);
  // 拖了 40 天，下一笔也到期了：同样拦下等确认，不自动连划两笔
  const view2 = J(g, 'strategyPortfolioView()');
  expect(view2.totalInvested).toBe(600000);
  expect(view2.pendingGate).toMatchObject({ amount: 600000, needFounderConfirm: true });
  expect(windowOf(g, 'invest')).toMatchObject({ sumYuan: 600000, count: 1 });
});

test('战略组合月度划拨：立了董事会月划超线先表决，确认代替不了表决', () => {
  const g = fresh();
  boardWithInd(g);
  const cash0 = cash(g);
  expect(J(g, `strategySetPortfolio({ annualTotal: 7200000, shares: { expand: 100 } })`).ok)
    .toBe(true);
  const t = J(g, 'strategyV248Tick(gDay)');
  expect(t.allocated).toBe(0);
  expect(t.gateBlocked.blockedBy).toContain('board');
  expect(t.gateBlocked.needFounderConfirm).toBe(false);
  expect(cash(g)).toBe(cash0);
  expect(J(g, 'strategyConfirmPortfolioAlloc()').ok).toBe(false);
  expect(cash(g)).toBe(cash0);
  expect(J(g, `gvPropose('invest', '这个月战略投资', 600000)`).ok).toBe(true);
  J(g, 'gvHoldBoardMeeting()');
  const cashBeforeAlloc = cash(g);
  const t2 = J(g, 'strategyV248Tick(gDay)');
  expect(t2.allocated).toBe(600000);
  expect(cash(g)).toBe(cashBeforeAlloc - 600000);
  expect(J(g, 'strategyPortfolioView()').pendingGate).toBeNull();
});

test('战略组合没到线/没立门零变化，旧档无待确认字段照常划', () => {
  const g = fresh();
  const cash0 = cash(g);
  expect(J(g, `strategySetPortfolio({ annualTotal: 2400000, shares: { expand: 100 } })`).ok)
    .toBe(true);
  // 模拟旧档：组合里没有待确认相关字段
  ev(g, `var p = GAME.state.projects.strategy.v248.portfolio;
    delete p.gatePendingDueDay; delete p.gatePendingAmount;
    delete p.gatePendingReason; delete p.gatePendingBlockedBy;
    delete p.gatePendingNeedFounder; delete p.gateConfirmedDueDay;`);
  expect(J(g, 'strategyPortfolioView()').pendingGate).toBeNull();
  const t = J(g, 'strategyV248Tick(gDay)');
  expect(t.allocated).toBe(200000);
  expect(t.gateBlocked).toBeNull();
  expect(cash(g)).toBe(cash0 - 200000);
  expect(ev(g, 'GAME.state.governance')).toBeUndefined();
  expect(windowOf(g, 'invest')).toMatchObject({ sumYuan: 0, count: 0 });
});

function esopHolder(g) {
  load(g, 'employee/emp3.js');
  ev(g, 'GAME.mut.money.borrowOp385(20000000);');
  ev(g, 'GAME.mut.capital.esopSetupPool(8);');
  const emp = J(g, `(function(){ var e = GAME.state.employees.list[0];
    return { id: e.id, name: e.name }; })()`);
  const grant = J(g, `GAME.mut.capital.esopGrant(${emp.id}, 0.5,
    { vestMonths: 1, cliffMonths: 0, strikeC: 100 })`);
  expect(grant.ok).toBe(true);
  ev(g, 'GAME.state.time.day += 31; talentDeepTick();');
  expect(J(g, 'GAME.sel.talentDeepOverview()').esop.employeePct).toBe(0.5);
  return emp;
}

test('员工持股分红从现金真付过大事门：董事会没表决拦下，表决后发放', () => {
  const g = fresh();
  esopHolder(g);
  boardWithInd(g);
  const cash0 = cash(g);
  ev(g, 'GAME.state.capital.payablesC = 0;');
  const blocked = J(g, `GAME.mut.talentDeep.esopDividend(2000000, { key: 'v275-div-1' })`);
  expect(blocked.ok).toBe(false);
  expect(blocked.blockedBy).toContain('board');
  expect(blocked.grossYuan).toBe(10000);
  expect(cash(g)).toBe(cash0);
  expect(J(g, `gvPropose('dividend', '公司分红', 2000000)`).ok).toBe(true);
  J(g, 'gvHoldBoardMeeting()');
  const cashBeforeDiv = cash(g);
  const div = J(g, `GAME.mut.talentDeep.esopDividend(2000000, { key: 'v275-div-1' })`);
  expect(div.ok).toBe(true);
  expect(div).toMatchObject({ grossYuan: 10000, netYuan: 8000,
    fromPayable: false, gateExempt: false });
  expect(cash(g)).toBe(cashBeforeDiv - 10000);
});

test('员工持股分红冲应付发放明示豁免：不再另议，金额去向写清，现金这回真划出', () => {
  const g = fresh();
  esopHolder(g);
  boardWithInd(g); // 立了董事会、没为这笔再表决
  const cash0 = cash(g);
  ev(g, 'GAME.state.capital.payablesC = 1000000;'); // 应付里已有员工那份 1 万
  const div = J(g, `GAME.mut.talentDeep.esopDividend(2000000, { key: 'v275-div-2' })`);
  expect(div.ok).toBe(true);
  expect(div).toMatchObject({ grossYuan: 10000, netYuan: 8000,
    fromPayable: true, gateExempt: true });
  expect(div.gateNote).toContain('不用再另议');
  expect(div.gateNote).toContain('记进公司应付');
  expect(div.gateNote).toContain('员工手里');
  expect(div.gateNote).not.toMatch(ARCH);
  expect(cash(g)).toBe(cash0 - 10000); // v2.93：分红定下时现金留账背应付，发放这回真划出
  expect(ev(g, 'GAME.state.capital.payablesC')).toBe(0);
  const ledger = ev(g, `GAME.state.employees.talentDeep.ledger
    .map(x => x.text).join('\\n')`);
  expect(ledger).toContain('不用再另议');
});

test('员工持股信托自动跟随明示豁免：已定分红按份额进池，金额去向记账摆界面', () => {
  const g = fresh(1000000);
  load(g, 'scfinance.js');
  ev(g, `GAME.state.employees.list = [
      { name: '张三' }, { name: '李四' }, { name: '王五' }, { name: '赵六' } ];
    GAME.state.capital = { equityStruct: { founderPct: 78, platformPct: 12,
      investorPct: 10, familyPct: 0, optionPoolPct: 1, employeePct: 0.5 },
      ledger: [] };`);
  expect(J(g, `GAME.mut.scfinance.setupTrust({ monthlyYuan: 30000, sharePct: 2 })`).ok)
    .toBe(true);
  const cash0 = cash(g);
  // 公司分红定下并记进分红账（总额 100 万），日界信托自动领 2%
  ev(g, `GAME.state.capital.ledger.push({ lid: 'L99', acct: 'company',
    kind: '分红', deltaC: -100000000, day: GAME.state.time.day });`);
  ev(g, 'scfinanceV254Tick(GAME.state.time.day + 1);');
  expect(cash(g)).toBe(cash0 - 20000);
  const ov = J(g, 'scfinanceOverview()');
  expect(ov.trust.totalPaidOutYuan).toBe(20000);
  expect(ov.trust.autoDividendNote).toContain('不再另议');
  expect(ov.trust.autoDividendNote).toContain('往来记录');
  const log = ov.log.map(x => x.text).join('\n');
  expect(log).toContain('不用再另议');
  expect(log).toContain('领自己那份');
  expect(log).toContain('分到');
  expect(log).not.toMatch(ARCH);
  expect(ev(g, 'scfinanceHTML()')).toContain('不再另议');
});
