/* v2.39 企业组织变革深化
 * ① 管理层级（撤层拍板快/省预算/主管改资深，加层副总监分担涨薪）；
 * ② 授权范围（下放后额度内审批总监批完即生效、收回补 CEO 一道、
 *    审计每 30 天抽查虚报真扣现金）；
 * ③ 考核制度（方案与周期到期真结算：绩效重排、奖金真扣、士气分化）；
 * ④ 组织重组全流程（咨询定方案→阻力士气评估→补偿执行→过渡期
 *    效率采样→复盘报告，接合并/拆分/层级/授权/考核与继任）。
 * 默认开局与 v2.38 一致：3 层 / 授权 ¥5 万 / 均衡考核 90 天、效率零变化。 */
import { test, expect } from 'vitest';
import { createGame, ev, put } from './harness.js';

const J = (g, code) => JSON.parse(ev(g, `JSON.stringify(${code})`));

function orgGame(cash = 8000000) {
  const g = createGame();
  put(g, 'setTabs', () => {});
  put(g, 'portraitImg', () => '');
  ev(g, `seedTalent(); enrichEMP(); GAME.state.money.cash = ${cash};`);
  return g;
}
function fakeB() {
  return {
    innerHTML: '',
    querySelectorAll: () => [],
    querySelector: () => ({ addEventListener() {}, value: '', textContent: '', checked: false, getAttribute: () => null }),
  };
}

test('默认开局不变：14 中心、203 人、3 层、授权 ¥5 万、均衡考核、效率零变化', () => {
  const g = orgGame();
  expect(ev(g, 'DEPTS.length')).toBe(14);
  expect(ev(g, 'EMP.length')).toBe(203);
  expect(ev(g, 'DEPTS.every(d => orgEffMod(d) === 0)')).toBe(true);
  expect(ev(g, "DEPTS.every(d => orgLayerOf(d.id) === 3 && orgAuthOf(d.id) === 50000)")).toBe(true);
  expect(ev(g, "orgDecisionDays('ops')")).toBe(2);
  const kpi = J(g, 'orgKpiView()');
  expect(kpi).toMatchObject({ scheme: 'balanced', cycle: 90, custom: false });
  expect(ev(g, '_orgState(false)')).toBeNull();
  const html = ev(g, 'orgAdjustHTML()');
  for (const txt of ['管理层级与授权额度', '考核制度', '组织重组', '调整层级', '调整授权', '定下新考核', '请顾问定方案']) {
    expect(html).toContain(txt);
  }
  expect(ev(g, '_orgState(false)')).toBeNull(); // 只看不办，不落状态
  for (const bad of ['状态机', '决策引擎', '规则引擎', 'GOAP', 'LLM', '模型口径', 'orgEffMod', 'deptId']) {
    expect(html).not.toContain(bad);
  }
});

test('管理层级撤层：副总监改经理、省月预算、拍板 1 天、效率 +2，真扣补偿', () => {
  const g = orgGame();
  const before = J(g, `({ bud: deptById('ops').budget, cash: GAME.state.money.cash,
    sup: deptEmps('ops').filter(e => e.level === '副总监').length,
    mgrs: _orgManagers('ops').length })`);
  expect(before.sup).toBeGreaterThan(0);
  const r = J(g, "orgSetLayer('ops', 2)");
  expect(r.ok).toBe(true);
  expect(r.cost).toBe(10000 + before.mgrs * 4000);
  expect(ev(g, 'GAME.state.money.cash')).toBe(before.cash - r.cost);
  expect(ev(g, "deptEmps('ops').filter(e => e.level === '副总监').length")).toBe(0);
  expect(ev(g, "orgLayerOf('ops')")).toBe(2);
  expect(ev(g, "orgDecisionDays('ops')")).toBe(1);
  expect(ev(g, "deptById('ops').budget")).toBeLessThan(before.bud);
  expect(r.budgetDelta).toBe(-0.3);
  // 磨合期 -3 + 撤层 +2 = -1；21 天后只剩 +2
  expect(ev(g, "orgEffMod(deptById('ops'))")).toBe(-1);
  ev(g, 'gDay += 21; orgDayTick()');
  expect(ev(g, "orgEffMod(deptById('ops'))")).toBe(2);
  // 回到 3 层：副总监恢复、预算回原数、效率归零
  const back = J(g, "orgSetLayer('ops', 3)");
  expect(back.ok).toBe(true);
  expect(ev(g, "deptEmps('ops').filter(e => e.level === '副总监').length")).toBe(before.sup);
  expect(ev(g, "deptById('ops').budget")).toBe(before.bud);
  ev(g, 'gDay += 21; orgDayTick()');
  expect(ev(g, "orgEffMod(deptById('ops'))")).toBe(0);
  // 护栏：一次跳两层、CEO 不动、现金不够不办
  expect(J(g, "orgSetLayer('ops', 4)").ok).toBe(true);
  expect(J(g, "orgSetLayer('ops', 2)").reason).toContain('一次只调整一层');
  expect(J(g, "orgSetLayer('ceo', 2)").ok).toBe(false);
  const poor = orgGame(1000);
  expect(J(poor, "orgSetLayer('ops', 2)").ok).toBe(false);
  expect(ev(poor, 'GAME.state.money.cash')).toBe(1000);
});

test('管理层级加层：副总监分担涨薪，小部门效率 -1、大部门不拖慢', () => {
  const g = orgGame();
  const salBefore = ev(g, "deptEmps('law').reduce((n, e) => n + e.salary, 0)");
  const r = J(g, "orgSetLayer('law', 4)");
  expect(r.ok).toBe(true);
  expect(r.affected).toBeGreaterThan(0);
  expect(ev(g, "deptEmps('law').reduce((n, e) => n + e.salary, 0)")).toBeGreaterThan(salBefore);
  expect(ev(g, "orgDecisionDays('law')")).toBe(3);
  ev(g, 'gDay += 21; orgDayTick()');
  expect(ev(g, "orgEffMod(deptById('law'))")).toBe(-1); // 法务编制小，多一层多一道手
  // 运营编制大（46 人），加层有人分担不扣效率
  expect(J(g, "orgSetLayer('ops', 4)").ok).toBe(true);
  ev(g, 'gDay += 21; orgDayTick()');
  expect(ev(g, "orgEffMod(deptById('ops'))")).toBe(0);
  // 组织架构图上标出非现行层级
  const B = fakeB(); put(g, '__B', B);
  ev(g, 'hqOrg(__B)');
  expect(B.innerHTML).toContain('组织架构 · 14 大中心');
  expect(B.innerHTML).toContain('4 层');
});

test('授权下放：额度内审批总监批完即生效，效率 +1，审计抽查真扣', () => {
  const g = orgGame();
  ev(g, 'seedAppr()');
  const r = J(g, "orgSetAuth('ops', 150000)");
  expect(r.ok).toBe(true);
  expect(r.cost).toBe(8000);
  expect(ev(g, "orgEffMod(deptById('ops'))")).toBe(1);
  expect(J(g, "orgApprovalRoute('ops', 120000)")).toMatchObject({ withinAuth: true, steps: 1, finalBy: '部门总监' });
  // 一张 ¥12 万的运营花钱单：总监批完，不等财务与 CEO 就通过
  const ap = J(g, `(() => { const a = newAppr('付款申请', '运营管理中心', '区域运营', 120000, '门店物料款', '测试单');
    return { id: a.id, levels: a.levels.map(l => l.role + ':' + l.status) }; })()`);
  expect(ap.levels.length).toBe(3);
  ev(g, `apprAct(${ap.id}, 'approve', '同意')`);
  expect(ev(g, `APPR.find(a => a.id === ${ap.id}).status`)).toBe('待审批');
  const tick = J(g, 'orgAuthTick()');
  expect(tick.skipped).toBe(1);
  expect(ev(g, `APPR.find(a => a.id === ${ap.id}).status`)).toBe('已批准');
  expect(ev(g, '_orgState(false).authStats.skipped')).toBe(1);
  expect(ev(g, '_orgState(false).authStats.savedDays')).toBe(2);
  // 30 天后审计抽查：虚报浪费真扣现金
  const cash0 = ev(g, 'GAME.state.money.cash');
  ev(g, 'gDay += 30; orgDayTick()');
  const loss = cash0 - ev(g, 'GAME.state.money.cash');
  expect(loss).toBeGreaterThan(0);
  expect(ev(g, '_orgState(false).authStats.riskLoss')).toBe(loss);
  expect(ev(g, '_orgState(false).authStats.reviews')).toBe(1);
  // 重复结算不重复扣
  const cash1 = ev(g, 'GAME.state.money.cash');
  ev(g, 'orgDayTick()');
  expect(ev(g, 'GAME.state.money.cash')).toBe(cash1);
  // 护栏：审计不下放、CEO 不定额度、非法档位
  expect(J(g, "orgSetAuth('aud', 150000)").reason).toContain('查不了自己');
  expect(J(g, "orgSetAuth('ceo', 150000)").ok).toBe(false);
  expect(J(g, "orgSetAuth('ops', 80000)").ok).toBe(false);
});

test('授权收回：超额度单子补 CEO 一道，效率 -1', () => {
  const g = orgGame();
  ev(g, 'seedAppr()');
  expect(J(g, "orgSetAuth('mkt', 20000)").ok).toBe(true);
  expect(ev(g, "orgEffMod(deptById('mkt'))")).toBe(-1);
  const ap = J(g, `(() => { const a = newAppr('营销活动', '品牌营销中心', '市场部', 30000, '门店活动物料', '测试单');
    return { id: a.id, roles: a.levels.map(l => l.role) }; })()`);
  expect(ap.roles).not.toContain('CEO'); // ¥3 万原来两道就够
  const tick = J(g, 'orgAuthTick()');
  expect(tick.added).toBe(1);
  expect(ev(g, `APPR.find(a => a.id === ${ap.id}).levels.some(l => l.role === 'CEO' && l.status === 'wait')`)).toBe(true);
  // 再跑不重复补
  expect(J(g, 'orgAuthTick()').added).toBe(0);
});

test('考核制度：业绩冲刺 90 天到期结算，绩效重排、奖金真扣、士气分化', () => {
  const g = orgGame();
  const r = J(g, "orgSetKpi('growth', 90)");
  expect(r.ok).toBe(true);
  expect(r.cost).toBe(15000);
  expect(ev(g, "orgEffMod(deptById('ops'))")).toBe(1);
  const perfBefore = ev(g, 'EMP.reduce((n, e) => n + e.perf, 0)');
  const cash0 = ev(g, 'GAME.state.money.cash');
  ev(g, 'gDay += 89; orgDayTick()');
  expect(J(g, 'orgKpiView()').runs).toBe(0); // 没到期不结算
  ev(g, 'gDay += 1; orgDayTick()');
  const view = J(g, 'orgKpiView()');
  expect(view.runs).toBe(1);
  expect(view.lastRun.scheme).toBe('growth');
  expect(view.lastRun.topCount).toBe(Math.round(203 * 0.2));
  expect(view.lastRun.bonusPaid).toBeGreaterThan(0);
  expect(cash0 - ev(g, 'GAME.state.money.cash')).toBe(view.lastRun.bonusPaid);
  expect(ev(g, 'EMP.reduce((n, e) => n + e.perf, 0)')).not.toBe(perfBefore);
  expect(view.lastRun.avgAfter).not.toBe(view.lastRun.avgBefore);
  // 30 天周期：填表烦，效率抵掉方案加成
  expect(J(g, "orgSetKpi('growth', 30)").ok).toBe(true);
  expect(ev(g, "orgEffMod(deptById('ops'))")).toBe(0);
  // 护栏
  expect(J(g, "orgSetKpi('growth', 30)").ok).toBe(false);
  expect(J(g, "orgSetKpi('nope', 90)").ok).toBe(false);
  expect(J(g, "orgSetKpi('cost', 60)").ok).toBe(false);
});

test('考核奖金现金不够：不硬扣，报告里写明没发出去', () => {
  const g = orgGame(20000);
  expect(J(g, "orgSetKpi('growth', 30)").ok).toBe(true); // 花掉 15000，剩 5000
  ev(g, 'gDay += 30; orgDayTick()');
  const run = J(g, 'orgKpiView()').lastRun;
  expect(run.bonusDue).toBeGreaterThan(5000);
  expect(run.bonusPaid).toBe(0);
  expect(ev(g, 'GAME.state.money.cash')).toBe(5000);
});

test('组织重组全流程：咨询定方案→阻力评估→补偿执行合并→过渡采样→复盘', () => {
  const g = orgGame();
  const cash0 = ev(g, 'GAME.state.money.cash');
  const d = J(g, "orgReorgDesign('merge', { fromId: 'cs', intoId: 'ops' })");
  expect(d.ok).toBe(true);
  expect(d.consulting).toBeGreaterThanOrEqual(30000);
  expect(cash0 - ev(g, 'GAME.state.money.cash')).toBe(d.consulting);
  expect(d.resistance).toBeGreaterThanOrEqual(5);
  expect(d.resistance).toBeLessThanOrEqual(95);
  expect(d.forecastCurve[0]).toEqual({ dayOffset: 0, effMod: -6 });
  expect(d.forecastCurve[4].effMod).toBe(0);
  expect(d.plan.affectedCount).toBeGreaterThan(0);
  // 有方案在手不能再定第二份
  expect(J(g, "orgReorgDesign('auth', { deptId: 'ops', limit: 150000 })").ok).toBe(false);
  const satBefore = ev(g, "_orgAvg(deptEmps('cs'), 'satisfaction', 72)");
  const cash1 = ev(g, 'GAME.state.money.cash');
  const r = J(g, "orgReorgExecute('generous')");
  expect(r.ok).toBe(true);
  expect(r.compensation).toBeGreaterThan(d.compEst); // 厚道档比标准估算贵
  expect(r.totalCost).toBe(d.consulting + r.compensation + r.execCost);
  expect(cash1 - ev(g, 'GAME.state.money.cash')).toBe(r.compensation + r.execCost);
  expect(ev(g, 'DEPTS.length')).toBe(13);
  expect(ev(g, "deptById('cs')")).toBeUndefined();
  expect(r.leaver).toBeNull();
  // 过渡期逐日采样，30 天后自动复盘
  ev(g, 'gDay += 10; orgDayTick()');
  expect(ev(g, '_orgState(false).reorg.curveActual.length')).toBeGreaterThan(1);
  ev(g, 'gDay += 20; orgDayTick()');
  expect(ev(g, '_orgState(false).reorg')).toBeNull();
  const reports = J(g, '_orgState(false).reorgReports');
  expect(reports.length).toBe(1);
  expect(reports[0].label).toContain('客户服务');
  expect(reports[0].totalCost).toBe(r.totalCost);
  expect(reports[0].deptCountBefore).toBe(14);
  expect(reports[0].deptCountAfter).toBe(13);
  expect(reports[0].forecastWorst).toBe(-6);
  expect(reports[0].verdict.length).toBeGreaterThan(0);
  expect(satBefore).toBeGreaterThan(0);
});

test('重组阻力大又省补偿：有人主动离职；放弃方案咨询费不退', () => {
  const g = orgGame();
  // 把客服的人压到满意度低、压力高，阻力冲上去
  ev(g, "deptEmps('cs').forEach(e => { e.satisfaction = 30; e.stress = 95; e.workload = 130; })");
  const d = J(g, "orgReorgDesign('merge', { fromId: 'cs', intoId: 'ops' })");
  expect(d.ok).toBe(true);
  expect(d.resistance).toBeGreaterThanOrEqual(70);
  const emp0 = ev(g, 'EMP.length');
  const r = J(g, "orgReorgExecute('lean')");
  expect(r.ok).toBe(true);
  expect(r.leaver).toBeTruthy();
  expect(ev(g, 'EMP.length')).toBe(emp0 - 1);
  // 放弃方案
  const g2 = orgGame();
  const cash0 = ev(g2, 'GAME.state.money.cash');
  const d2 = J(g2, "orgReorgDesign('layer', { deptId: 'ops', target: 2 })");
  expect(d2.ok).toBe(true);
  const cancel = J(g2, 'orgReorgCancel()');
  expect(cancel.ok).toBe(true);
  expect(cash0 - ev(g2, 'GAME.state.money.cash')).toBe(d2.consulting);
  expect(ev(g2, "orgLayerOf('ops')")).toBe(3); // 没执行，层级没变
});

test('重组接拆分与继任：拆分方案执行后新中心立起来，复盘对照人数', () => {
  const g = orgGame();
  const cand = J(g, `deptEmps('mkt').filter(e => e.level !== '总监')
    .sort((a, b) => b.ability - a.ability)[0]`);
  expect(J(g, `orgSetSucc('mkt', ${cand.id})`).ok).toBe(true);
  const d = J(g, "orgReorgDesign('split', { deptId: 'mkt', name: '会员运营中心', positions: ['会员运营', '内容运营'] })");
  expect(d.ok).toBe(true);
  const r = J(g, "orgReorgExecute('standard')");
  expect(r.ok).toBe(true);
  expect(ev(g, 'DEPTS.length')).toBe(15);
  expect(ev(g, "DEPTS.some(x => x.name === '会员运营中心')")).toBe(true);
  ev(g, 'gDay += 30; orgDayTick()');
  const report = J(g, '_orgState(false).reorgReports[0]');
  expect(report.deptCountAfter).toBe(15);
  expect(report.stillHere).toBe(report.affectedCount);
});

test('存档恢复：层级/授权/考核/重组方案随组织状态回来，旧档照常', () => {
  const g = orgGame();
  J(g, "orgSetLayer('ops', 2)");
  J(g, "orgSetAuth('fin', 150000)");
  J(g, "orgSetKpi('quality', 90)");
  J(g, "orgReorgDesign('auth', { deptId: 'mkt', limit: 150000 })");
  const orgJson = ev(g, 'JSON.stringify(GAME.state.employees.org)');
  const empJson = ev(g, 'JSON.stringify(EMP)');
  const g2 = orgGame();
  ev(g2, `EMP = ${empJson}; GAME.state.employees.org = ${orgJson}; orgEnsure();`);
  expect(ev(g2, "orgLayerOf('ops')")).toBe(2);
  expect(ev(g2, "orgAuthOf('fin')")).toBe(150000);
  expect(J(g2, 'orgKpiView()')).toMatchObject({ scheme: 'quality', cycle: 90, custom: true });
  expect(ev(g2, '_orgState(false).reorg.label')).toContain('品牌营销');
  expect(ev(g2, "orgEffMod(deptById('fin'))")).toBe(2); // 授权下放 +1、质量服务考核 +1
  // 旧档（无组织状态）一切如常
  const g3 = orgGame();
  expect(ev(g3, "orgAdjustHTML().includes('组织重组')")).toBe(true);
  expect(ev(g3, 'DEPTS.every(d => orgEffMod(d) === 0)')).toBe(true);
});

test('界面按钮真能办：点调整层级后层级真的变', () => {
  const g = orgGame();
  ev(g, `(function () {
    var handlers = {};
    var sels = { '#orgLayerDept': { value: 'ops' }, '#orgLayerTarget': { value: '2' },
      '#orgAuthTarget': { value: '150000' } };
    globalThis.__orgB = {
      innerHTML: orgAdjustHTML(),
      querySelector: function (sel) { return sels[sel] || null; },
      querySelectorAll: function (sel) {
        if (sel === '[data-org-layer]') return [{ addEventListener: function (n, fn) { handlers.layer = fn; } }];
        return [];
      },
    };
    globalThis.__orgHandlers = handlers;
    orgReformBind(globalThis.__orgB);
  })()`);
  ev(g, '__orgHandlers.layer()');
  expect(ev(g, "orgLayerOf('ops')")).toBe(2);
});
