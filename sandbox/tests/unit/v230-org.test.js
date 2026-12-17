/* v2.30 人力深水区：组织架构调整
 * ① 部门合并/拆分（人/编制/月预算/项目随迁，一次性花费真扣现金，
 *    30 天过渡期效率打折逐日回升，士气同步起伏）；
 * ② 汇报线变更（改向董事会/其他中心，14 天磨合，长期受上级效率
 *    与直管多少影响，审计独立汇报不可改，防死循环）；
 * ③ 关键岗位继任（指定继任者、准备度随培养成长、总监离职自动接任
 *    或岗位空缺真扣损失、亲手任命补位）。
 * 默认开局仍 14 大中心 / 203 人、效率零变化，只在玩家操作后变化。 */
import { test, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createGame, ev, put } from './harness.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const J = (g, code) => JSON.parse(ev(g, `JSON.stringify(${code})`));

function orgGame(cash = 5000000) {
  const g = createGame();
  put(g, 'setTabs', () => {});
  put(g, 'portraitImg', () => '');
  ev(g, `seedTalent(); GAME.state.money.cash = ${cash};`);
  return g;
}
function fakeB() {
  return {
    innerHTML: '',
    querySelectorAll: () => [],
    querySelector: () => ({ addEventListener() {}, value: '', textContent: '', checked: false, getAttribute: () => null }),
  };
}

test('默认开局不变：14 大中心、203 人、组织影响为 0、不建组织状态', () => {
  const g = orgGame();
  expect(ev(g, 'DEPTS.length')).toBe(14);
  expect(ev(g, 'EMP.length')).toBe(203);
  expect(ev(g, 'DEPTS.every(d => orgEffMod(d) === 0)')).toBe(true);
  expect(ev(g, '_orgState(false)')).toBeNull();
  const html = ev(g, 'orgAdjustHTML()');
  expect(html).toContain('部门合并');
  expect(ev(g, '_orgState(false)')).toBeNull(); // 只看不办，不落状态
  const B = fakeB(); put(g, '__B', B);
  ev(g, "hqOrg(__B)");
  expect(B.innerHTML).toContain('组织架构 · 14 大中心');
  // 总部副标题随部门数动态显示（源码口径，开局即 14 大中心）
  const hqSrc = fs.readFileSync(path.join(SB, 'hq.js'), 'utf8');
  expect(hqSrc).toContain("DEPTS.length + ' 大中心'");
  expect(hqSrc).not.toContain("'14 大中心'");
});

test('部门合并：人/编制/预算/项目随迁，真扣现金，过渡期效率打折逐日回升', () => {
  const g = orgGame();
  const before = J(g, `({ opsHc: deptById('ops').hc, csHc: deptById('cs').hc,
    opsBud: deptById('ops').budget, csBud: deptById('cs').budget,
    csPeople: deptStaffed('cs'), opsPeople: deptStaffed('ops'),
    cash: GAME.state.money.cash, emp: EMP.length,
    csLead: leadName(deptById('cs')),
    stress: deptEmps('cs').reduce((n, e) => n + (e.stress || 50), 0) })`);
  const r = J(g, "orgMerge('cs', 'ops')");
  expect(r.ok).toBe(true);
  expect(r.people).toBe(before.csPeople);
  expect(r.cost).toBe(30000 + before.csPeople * 2000);
  expect(r.deptCount).toBe(13);
  expect(ev(g, 'GAME.state.money.cash')).toBe(before.cash - r.cost);
  expect(ev(g, 'EMP.length')).toBe(before.emp);
  expect(ev(g, "deptById('cs')")).toBeUndefined();
  expect(ev(g, "deptById('ops').hc")).toBe(before.opsHc + before.csHc);
  expect(ev(g, "deptById('ops').budget")).toBe(before.opsBud + before.csBud);
  expect(ev(g, "deptStaffed('ops')")).toBe(before.opsPeople + before.csPeople);
  // 客服的客诉工单模块与项目随迁到运营，没丢
  expect(ev(g, "deptById('ops').mods.some(m => m.sp === 'tickets')")).toBe(true);
  expect(ev(g, "deptById('ops').proj.some(p => p[0] === '智能客服系统')")).toBe(true);
  // 原客服总监改任副总监；随迁同事压力上升
  expect(ev(g, `EMP.find(e => e.name === '${before.csLead}').level`)).toBe('副总监');
  expect(ev(g, `EMP.find(e => e.name === '${before.csLead}').dept`)).toBe('ops');
  const stressAfter = ev(g, `EMP.filter(e => e.dept === 'ops').slice(-${before.csPeople}).reduce((n, e) => n + (e.stress || 50), 0)`);
  expect(stressAfter).toBeGreaterThan(before.stress);
  // 过渡期：当天效率 -6，15 天后 -3，30 天后归零
  expect(ev(g, "orgEffMod(deptById('ops'))")).toBe(-6);
  ev(g, 'gDay += 15; orgDayTick()');
  expect(ev(g, "orgEffMod(deptById('ops'))")).toBe(-3);
  ev(g, 'gDay += 15; orgDayTick()');
  expect(ev(g, "orgEffMod(deptById('ops'))")).toBe(0);
  // 组织架构图按实际部门数画
  const B = fakeB(); put(g, '__B', B);
  ev(g, 'hqOrg(__B)');
  expect(B.innerHTML).toContain('组织架构 · 13 大中心');
  expect(B.innerHTML).not.toContain('客户服务');
});

test('合并护栏：CEO/审计不可合并，现金不够不办、不扣钱', () => {
  const g = orgGame(10000);
  expect(J(g, "orgMerge('ceo', 'ops')").ok).toBe(false);
  expect(J(g, "orgMerge('ops', 'ceo')").ok).toBe(false);
  expect(J(g, "orgMerge('aud', 'fin')").reason).toContain('独立向董事会汇报');
  expect(J(g, "orgMerge('fin', 'aud')").ok).toBe(false);
  const poor = J(g, "orgMerge('cs', 'ops')");
  expect(poor.ok).toBe(false);
  expect(poor.reason).toContain('还差');
  expect(ev(g, 'DEPTS.length')).toBe(14);
  expect(ev(g, 'GAME.state.money.cash')).toBe(10000);
});

test('部门拆分：新中心立起来，岗位/技能登记齐全，编制预算此消彼长', () => {
  const g = orgGame();
  const before = J(g, `({ hc: deptById('mkt').hc, bud: deptById('mkt').budget,
    people: deptStaffed('mkt'), cash: GAME.state.money.cash })`);
  const r = J(g, "orgSplit('mkt', '会员运营中心', ['会员运营', '内容运营'])");
  expect(r.ok).toBe(true);
  expect(r.deptCount).toBe(15);
  expect(ev(g, 'GAME.state.money.cash')).toBe(before.cash - r.cost);
  expect(r.cost).toBe(50000 + r.people * 2000);
  const nd = J(g, `deptById('${r.id}')`);
  expect(nd.name).toBe('会员运营中心');
  expect(nd.hc).toBe(r.hc);
  expect(ev(g, "deptById('mkt').hc") + nd.hc).toBe(before.hc);
  expect(ev(g, "deptById('mkt').budget") + nd.budget).toBe(before.bud);
  expect(ev(g, `deptStaffed('${r.id}')`)).toBe(r.people);
  expect(ev(g, "deptStaffed('mkt')") + r.people).toBe(before.people);
  // 新部门 key 的岗位/技能/薪资带宽/使命/副职全部登记，招聘入职不崩
  expect(ev(g, `DEPT_SKILLS['${r.id}'].length`)).toBeGreaterThan(0);
  expect(J(g, `DEPT_POS['${r.id}'].map(p => p[0])`)).toEqual(expect.arrayContaining(['会员运营', '内容运营']));
  expect(ev(g, `DEPT_AVG_SAL['${r.id}']`)).toBeGreaterThan(0);
  expect(ev(g, `DEPT_MISSION['${r.id}'].length`)).toBeGreaterThan(0);
  const hired = J(g, `empHire('${r.id}', '会员运营', '拆分新人', '测试')`);
  expect(hired.dept).toBe(r.id);
  expect(hired.skills.length).toBeGreaterThan(0);
  // 新总监是随迁者中能力最强的、已涨薪
  const lead = J(g, `EMP.find(e => e.name === '${r.lead}')`);
  expect(lead.level).toBe('总监');
  expect(lead.dept).toBe(r.id);
  // 两边过渡期 -5
  expect(ev(g, `orgEffMod(deptById('${r.id}'))`)).toBe(-5);
  expect(ev(g, "orgEffMod(deptById('mkt'))")).toBe(-5);
  // 护栏：重名、全拆、审计不可拆
  expect(J(g, "orgSplit('mkt', '会员运营中心', ['品牌经理'])").ok).toBe(false);
  expect(J(g, "orgSplit('law', '法务二中心', DEPT_POS.law.map(p => p[0]))").ok).toBe(false);
  expect(J(g, "orgSplit('aud', '审计二中心', ['审计专员'])").ok).toBe(false);
});

test('汇报线：改向董事会长期 +1，挂低效上级 -2，直管太多再扣，防死循环', () => {
  const g = orgGame();
  const cash0 = ev(g, 'GAME.state.money.cash');
  const r = J(g, "orgSetReport('cs', 'board')");
  expect(r.ok).toBe(true);
  expect(ev(g, 'GAME.state.money.cash')).toBe(cash0 - 10000);
  expect(ev(g, "orgReportOf('cs')")).toBe('board');
  // 磨合期 -3 + 直达董事会 +1 = -2；14 天后只剩 +1
  expect(ev(g, "orgEffMod(deptById('cs'))")).toBe(-2);
  ev(g, 'gDay += 14; orgDayTick()');
  expect(ev(g, "orgEffMod(deptById('cs'))")).toBe(1);
  // 挂到效率 <85 的中心名下 -2（it 效率 87 不算，找一个真低的：把 it 效率压到 80 模拟）
  ev(g, "deptById('it').eff = 80");
  expect(J(g, "orgSetReport('dlv', 'it')").ok).toBe(true);
  ev(g, 'gDay += 14; orgDayTick()');
  expect(ev(g, "orgEffMod(deptById('dlv'))")).toBe(-2);
  // 死循环与审计护栏
  expect(J(g, "orgSetReport('it', 'dlv')").reason).toContain('死循环');
  expect(J(g, "orgSetReport('aud', 'ceo')").ok).toBe(false);
  expect(J(g, "orgSetReport('ops', 'aud')").ok).toBe(false);
  expect(J(g, "orgSetReport('ceo', 'board')").ok).toBe(false);
  // 直管超额：5 个中心挂到财务（效率 95，上级加成 +2），多管 1 个扣 1
  for (const id of ['hr', 'exp', 'qa', 'law', 'str']) {
    expect(J(g, `orgSetReport('${id}', 'fin')`).ok).toBe(true);
  }
  ev(g, 'gDay += 14; orgDayTick()');
  expect(ev(g, "orgEffMod(deptById('hr'))")).toBe(1); // +2 上级加成 -1 直管超额
});

test('继任计划：指定后准备度成长，总监离职当天自动接任', () => {
  const g = orgGame();
  const cand = J(g, `deptEmps('fin').filter(e => e.level !== '总监')
    .sort((a, b) => b.ability - a.ability)[0]`);
  const r = J(g, `orgSetSucc('fin', ${cand.id})`);
  expect(r.ok).toBe(true);
  expect(r.readiness).toBeGreaterThanOrEqual(60);
  expect(ev(g, `EMP.find(e => e.id === ${cand.id}).succ`)).toBe('已指定');
  expect(J(g, "succession(deptById('fin'))").designated).toBe(true);
  // 培养满 30 天准备度 +1
  ev(g, 'gDay += 30; orgDayTick()');
  expect(J(g, "orgSuccView('fin')").readiness).toBe(r.readiness + 1);
  // 总监离职：自动接任，月薪 ×1.2，负责人落名，过渡期打折
  ev(g, `empLeave(deptEmps('fin').find(e => e.level === '总监'), '主动离职')`);
  const lead = J(g, `EMP.find(e => e.id === ${cand.id})`);
  expect(lead.level).toBe('总监');
  expect(lead.salary).toBe(Math.round(cand.salary * 1.2 / 100) * 100);
  expect(ev(g, "deptById('fin').lead")).toContain(cand.name);
  expect(ev(g, "_orgState(false).vacancies.fin")).toBeUndefined();
  expect(ev(g, "orgEffMod(deptById('fin'))")).toBeLessThan(0);
  expect(ev(g, 'XFLOWS.some(f => f.text.includes("接任财务管理中心总监"))')).toBe(true);
});

test('岗位空缺：没指定继任者则效率 -8 且逐日真扣损失，任命后止血', () => {
  const g = orgGame();
  ev(g, `empLeave(deptEmps('hr').find(e => e.level === '总监'), '主动离职')`);
  const vac = J(g, '_orgState(false).vacancies.hr');
  expect(vac).toBeTruthy();
  expect(vac.lossPerDay).toBe(Math.round(64 * 10000 * 0.01)); // 人力月预算 64 万的 1%/天
  expect(ev(g, "deptById('hr').lead")).toContain('暂缺');
  expect(ev(g, "orgEffMod(deptById('hr'))")).toBe(-8);
  const cash0 = ev(g, 'GAME.state.money.cash');
  ev(g, 'gDay += 5; orgDayTick()');
  expect(cash0 - ev(g, 'GAME.state.money.cash')).toBe(5 * vac.lossPerDay);
  // 重复结算不重复扣
  ev(g, 'orgDayTick()');
  expect(cash0 - ev(g, 'GAME.state.money.cash')).toBe(5 * vac.lossPerDay);
  const cand = J(g, `deptEmps('hr').filter(e => e.level !== '总监')
    .sort((a, b) => b.ability - a.ability)[0]`);
  const r = J(g, `orgAppoint('hr', ${cand.id})`);
  expect(r.ok).toBe(true);
  expect(r.vacancyDays).toBe(5);
  expect(r.totalLoss).toBe(5 * vac.lossPerDay);
  expect(ev(g, "_orgState(false).vacancies.hr")).toBeUndefined();
  expect(ev(g, "deptById('hr').lead")).toContain(cand.name);
  expect(ev(g, "deptById('hr').lead")).toContain('HR 总监');
});

test('继任准备度不够不硬接：指定弱人选，总监离职仍空缺', () => {
  const g = orgGame();
  const weak = J(g, `deptEmps('law').filter(e => e.level !== '总监')
    .sort((a, b) => a.ability - b.ability)[0]`);
  ev(g, `(function () { var e = EMP.find(x => x.id === ${weak.id});
    e.ability = 65; e.yrs = 0; e.perf = 45; })()`);
  const r = J(g, `orgSetSucc('law', ${weak.id})`);
  expect(r.ok).toBe(true);
  expect(r.readiness).toBeLessThan(60);
  ev(g, `empLeave(deptEmps('law').find(e => e.level === '总监'), '主动离职')`);
  expect(J(g, '_orgState(false).vacancies.law')).toBeTruthy();
  expect(ev(g, `EMP.find(e => e.id === ${weak.id}).level`)).not.toBe('总监');
  // 能力太低连指定都不行
  const g2 = orgGame();
  const w2 = J(g2, `deptEmps('law').filter(e => e.level !== '总监')[0]`);
  ev(g2, `EMP.find(x => x.id === ${w2.id}).ability = 50`);
  expect(J(g2, `orgSetSucc('law', ${w2.id})`).ok).toBe(false);
});

test('存档重建：合并/拆分/汇报线/继任随组织状态恢复，旧档无状态照常', () => {
  const g = orgGame();
  J(g, "orgMerge('cs', 'ops')");
  const sp = J(g, "orgSplit('mkt', '会员运营中心', ['会员运营', '内容运营'])");
  J(g, "orgSetReport('dlv', 'board')");
  const cand = J(g, `deptEmps('fin').filter(e => e.level !== '总监')
    .sort((a, b) => b.ability - a.ability)[0]`);
  J(g, `orgSetSucc('fin', ${cand.id})`);
  const orgJson = ev(g, 'JSON.stringify(GAME.state.employees.org)');
  const empJson = ev(g, 'JSON.stringify(EMP)');
  // 新会话：部门表是静态 14 中心，花名册与组织状态按存档恢复
  const g2 = orgGame();
  expect(ev(g2, 'DEPTS.length')).toBe(14);
  ev(g2, `EMP = ${empJson}; GAME.state.employees.org = ${orgJson}; orgEnsure();`);
  expect(ev(g2, 'DEPTS.length')).toBe(14); // 14 -1 合并 +1 拆分
  expect(ev(g2, "deptById('cs')")).toBeUndefined();
  expect(ev(g2, `deptById('${sp.id}').name`)).toBe('会员运营中心');
  expect(ev(g2, `DEPT_SKILLS['${sp.id}'].length`)).toBeGreaterThan(0);
  expect(ev(g2, `DEPT_POS['${sp.id}'].length`)).toBe(2);
  expect(ev(g2, "orgReportOf('dlv')")).toBe('board');
  expect(J(g2, "orgSuccView('fin')").name).toBe(cand.name);
  expect(ev(g2, "deptStaffed('ops')")).toBe(ev(g, "deptStaffed('ops')"));
  // 旧档（无组织状态）打开一切如常
  const g3 = orgGame();
  expect(ev(g3, 'DEPTS.length')).toBe(14);
  expect(ev(g3, 'orgAdjustHTML().includes("部门合并")')).toBe(true);
});

test('界面可操作：组织编制页有合并/拆分/汇报线，管理层页有继任与空缺任命', () => {
  const g = orgGame();
  const B = fakeB(); put(g, '__B', B);
  ev(g, "secHR(__B, '组织编制')");
  for (const txt of ['部门合并', '发起合并', '部门拆分', '发起拆分', '汇报线', '调整']) {
    expect(B.innerHTML).toContain(txt);
  }
  for (const bad of ['状态机', '决策引擎', '规则引擎', 'GOAP', 'LLM', '模型口径', 'orgEffMod', 'deptId']) {
    expect(B.innerHTML).not.toContain(bad);
  }
  const B2 = fakeB(); put(g, '__B2', B2);
  ev(g, "secHR(__B2, '管理层与继任')");
  expect(B2.innerHTML).toContain('指定继任');
  expect(B2.innerHTML).toContain('建议人选');
  // 总监空缺后管理层页出现任命入口
  ev(g, `empLeave(deptEmps('hr').find(e => e.level === '总监'), '主动离职')`);
  const B3 = fakeB(); put(g, '__B3', B3);
  ev(g, "secHR(__B3, '管理层与继任')");
  expect(B3.innerHTML).toContain('总监岗位空缺，急需任命');
  expect(B3.innerHTML).toContain('data-org-appoint="hr:');
});

test('界面按钮真能办：点发起合并后部门真的并掉', () => {
  const g = orgGame();
  ev(g, `(function () {
    var handlers = {};
    var sels = { '#orgMergeFrom': { value: 'cs' }, '#orgMergeInto': { value: 'ops' },
      '#orgSplitDept': { value: 'ops', addEventListener: function () {} },
      '#orgSplitName': { value: '' } };
    globalThis.__orgB = {
      innerHTML: orgAdjustHTML(),
      querySelector: function (sel) { return sels[sel] || null; },
      querySelectorAll: function (sel) {
        if (sel === '[data-org-merge]') return [{ addEventListener: function (n, fn) { handlers.merge = fn; } }];
        return [];
      },
    };
    globalThis.__orgHandlers = handlers;
    orgAdjustBind(globalThis.__orgB);
  })()`);
  ev(g, '__orgHandlers.merge()');
  expect(ev(g, 'DEPTS.length')).toBe(13);
  expect(ev(g, "deptById('cs')")).toBeUndefined();
});
