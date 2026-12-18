/* twin v2.38 · 员工职业发展：履历/性格/家庭/目标在既有档案上补齐期望月薪
 * 与培训/考核记录（确定性生成、旧档自愈）；晋升走考核（绩效/能力/任职
 * 时长门槛，培训加分），通过真升职级、真涨薪、原岗位真空出；期望月薪
 * 差距拉开后满意度与离职意愿真动（挖角与「核心店长想走」都读意愿）。
 * 开局数字与 v2.37 一致：203 人、月薪合计 ¥2,518,400、现金 ¥12,665,700、
 * 平均满意度 72.10、离职意愿最高 66、部门效率不变。 */
import { test, expect } from 'vitest';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ev, createGame } from './harness.js';
import { createGameWithNewMods } from './newmods-harness.js';

const SANDBOX = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
function fresh(cash = 500000) {
  const g = createGame();
  ev(g, `seedTalent(); enrichEMP(); GAME.state.money.cash = ${cash};`);
  return g;
}
function J(g, code) { return JSON.parse(ev(g, `JSON.stringify(${code})`)); }

test('开局数字与 v2.37 一致：新字段不改变既有经营数字', () => {
  const g = createGame();
  ev(g, 'seedTalent(); enrichEMP();');
  expect(ev(g, 'EMP.length')).toBe(203);
  expect(ev(g, 'EMP.reduce((n,e)=>n+e.salary,0)')).toBe(2518400);
  expect(ev(g, 'GAME.state.money.cash')).toBe(12665700);
  expect(ev(g, '+(EMP.reduce((n,e)=>n+e.satisfaction,0)/EMP.length).toFixed(2)')).toBe(72.10);
  expect(ev(g, 'Math.max(...EMP.map(e=>computeIntent(e)))')).toBe(66);
  expect(ev(g, 'DEPTS.map(d=>deptEffLive(d)).join(",")')).toBe('82,81,85,83,81,84,79,85,83,83,84,81,83,82');
  // 期望月薪开局不高于现月薪 8%，所以意愿/满意度一分不动
  expect(ev(g, 'EMP.filter(e=>careerGapPct(e)>8).length')).toBe(0);
  expect(ev(g, 'EMP.every(e=>e.payWant>0 && e.trainCount===0 && Array.isArray(e.careerLog))')).toBe(true);
});

test('确定性生成与旧档自愈：两局同值，删掉字段打开档案自动补回', () => {
  const a = fresh(); const b = fresh();
  const pick = g => J(g, 'EMP.slice(0,20).map(e=>[e.name,e.payWant,e.payWantDay])');
  expect(pick(a)).toEqual(pick(b));
  // 模拟旧档：persona 已在、职业字段全无
  ev(a, 'EMP.forEach(e=>{ delete e.payWant; delete e.payWantDay; delete e.trainCount; delete e.careerLog; }); enrichEMP();');
  expect(ev(a, 'EMP.every(e=>e.payWant>0 && e.payWantDay>gDay && e.trainCount===0)')).toBe(true);
  expect(pick(a)).toEqual(pick(b));
  // 坏字段也自愈
  ev(a, "EMP[0].payWant='x'; EMP[0].trainCount=-3; careerEnsure(EMP[0]);");
  expect(ev(a, 'EMP[0].payWant')).toBeGreaterThan(0);
  expect(ev(a, 'EMP[0].trainCount')).toBe(0);
});

test('职业阶梯：普通员工/店长层/区域经理层/总部高管四层都有人，岗位对层', () => {
  const g = fresh();
  const stages = J(g, 'EMP.reduce((m,e)=>(m[careerStage(e)]=(m[careerStage(e)]||0)+1,m),{})');
  expect(stages).toEqual({ '总部高管': 28, '普通员工': 116, '店长层': 38, '区域经理层': 21 });
  expect(ev(g, "careerStage(EMP.find(e=>e.slot==='区域经理' && e.level==='经理'))")).toBe('区域经理层');
  expect(ev(g, "careerStage(EMP.find(e=>e.slot==='店长教练'))")).toBe('店长层');
  expect(ev(g, "careerStage(EMP.find(e=>e.level==='总监'))")).toBe('总部高管');
});

test('晋升考核门槛：绩效/能力/任职时长/职级逐项挡人，原因说人话', () => {
  const g = fresh();
  const base = "const e = EMP.find(x=>x.level==='高级'); e.status='在职'; e.perf=80; e.ability=75; e.joinDay=gDay-400; delete e.lastPromoteDay; delete e.lastExamFailDay;";
  ev(g, base);
  expect(J(g, 'careerExamCheck(e)').ok).toBe(true);
  ev(g, 'e.perf=74;');
  expect(J(g, 'careerExamCheck(e)').reason).toContain('绩效满 75');
  ev(g, 'e.perf=80; e.ability=60;');
  expect(J(g, 'careerExamCheck(e)').reason).toContain('能力满 68');
  ev(g, 'e.ability=75; e.joinDay=gDay-30;');
  expect(J(g, 'careerExamCheck(e)').reason).toContain('待满 120 天');
  ev(g, 'e.joinDay=gDay-400; e.status="试用期";');
  expect(J(g, 'careerExamCheck(e)').reason).toContain('转正后');
  const lead = J(g, "careerExamCheck(EMP.find(x=>x.level==='总监'))");
  expect(lead.ok).toBe(false);
  expect(lead.reason).toContain('董事会任命');
});

test('考核通过真晋升：职级升一级、月薪涨 15%、原岗位空出、编制 +1', () => {
  const g = fresh();
  const cand = J(g, 'careerExamCandidates().filter(e=>careerExamCheck(e).pass && e.level!=="经理").map(e=>({id:e.id,name:e.name,level:e.level,salary:e.salary,slot:e.slot,dept:e.dept}))')[0];
  expect(cand).toBeTruthy();
  const hcBefore = ev(g, `deptById('${cand.dept}').hc`);
  const staffedBefore = ev(g, `posStaffed('${cand.dept}', ${JSON.stringify(cand.slot)})`);
  const r = J(g, `careerExam(EMP.find(e=>e.id===${cand.id}))`);
  expect(r.ok).toBe(true);
  expect(r.passed).toBe(true);
  expect(r.newSalary).toBe(Math.round(cand.salary * 1.15 / 100) * 100);
  expect(ev(g, `EMP.find(e=>e.id===${cand.id}).level`)).toBe(r.nextLevel);
  expect(ev(g, `EMP.find(e=>e.id===${cand.id}).salary`)).toBe(r.newSalary);
  expect(ev(g, `deptById('${cand.dept}').hc`)).toBe(hcBefore + 1);
  expect(ev(g, `posStaffed('${cand.dept}', ${JSON.stringify(cand.slot)})`)).toBe(staffedBefore - 1);
  expect(ev(g, `EMP.find(e=>e.id===${cand.id}).careerLog[0].text`)).toContain('晋升考核通过');
  // 90 天内不能连考下一级
  expect(J(g, `careerExamCheck(EMP.find(e=>e.id===${cand.id}))`).reason).toContain('90 天');
});

test('考核没通过：缓 30 天再考、满意度受挫，培训结业加分后能翻盘', () => {
  const g = fresh();
  // 构造差几分的人：宋俊杰开局 68.9 分（差 1.1）
  const e = J(g, "careerExamCandidates().filter(x=>!careerExamCheck(x).pass).map(x=>({id:x.id,name:x.name,score:careerExamCheck(x).score.score}))")[0];
  expect(e.score).toBeLessThan(70);
  expect(e.score).toBeGreaterThan(64);
  const satBefore = ev(g, `EMP.find(x=>x.id===${e.id}).satisfaction`);
  const r = J(g, `careerExam(EMP.find(x=>x.id===${e.id}))`);
  expect(r.passed).toBe(false);
  expect(r.short).toBeGreaterThan(0);
  expect(ev(g, `EMP.find(x=>x.id===${e.id}).satisfaction`)).toBe(satBefore - 3);
  expect(J(g, `careerExamCheck(EMP.find(x=>x.id===${e.id}))`).reason).toContain('缓满 30 天');
  // 安排储备培训：真扣现金、5 天结业涨能力/绩效并记次数
  const cashBefore = ev(g, 'GAME.state.money.cash');
  const abBefore = ev(g, `EMP.find(x=>x.id===${e.id}).ability`);
  const tr = J(g, `careerTrainStart(EMP.find(x=>x.id===${e.id}))`);
  expect(tr.ok).toBe(true);
  expect(ev(g, 'GAME.state.money.cash')).toBe(cashBefore - 3000);
  expect(J(g, `careerTrainStart(EMP.find(x=>x.id===${e.id}))`).ok).toBe(false); // 不能重复安排
  ev(g, 'gDay += 5; talentTrainingSettle();');
  expect(ev(g, `EMP.find(x=>x.id===${e.id}).ability`)).toBe(abBefore + 2);
  expect(ev(g, `EMP.find(x=>x.id===${e.id}).trainCount`)).toBe(1);
  // 缓满 30 天后复考：培训加分 + 能力上涨，评分过线并通过
  ev(g, 'gDay += 26;');
  const chk = J(g, `careerExamCheck(EMP.find(x=>x.id===${e.id}))`);
  expect(chk.ok).toBe(true);
  expect(chk.score.trainPts).toBe(3);
  expect(chk.pass).toBe(true);
  expect(J(g, `careerExam(EMP.find(x=>x.id===${e.id}))`).passed).toBe(true);
});

test('团课结业也记培训次数，考核加分封顶 9 分', () => {
  const g = fresh();
  expect(J(g, "talentCourseStart('leader')").ok).toBe(true);
  ev(g, 'gDay += 10; talentTrainingSettle();');
  expect(ev(g, "EMP.filter(e=>e.trainCount>0).length")).toBeGreaterThan(0);
  ev(g, 'EMP[0].trainCount = 10;');
  expect(J(g, 'careerExamScore(EMP[0])').trainPts).toBe(9);
});

test('期望月薪：满 180 天涨 5%，差距拉开后意愿涨、满意度落点降，加薪收回', () => {
  const g = fresh();
  ev(g, "const e = EMP.find(x=>x.level==='经理'); e.payWant = e.salary; e.payWantDay = gDay; globalThis.__e = e;");
  const intent0 = ev(g, 'computeIntent(__e)');
  ev(g, 'careerDayTick();'); // 第一次上调：期望 = 现月薪 105%，差距 5% 还在容忍内
  expect(ev(g, 'careerGapPct(__e)')).toBeCloseTo(5, 0);
  expect(ev(g, 'computeIntent(__e)')).toBe(intent0);
  ev(g, 'gDay = __e.payWantDay; careerDayTick();'); // 第二次：约 110%，差距拉开
  expect(ev(g, 'careerGapPct(__e)')).toBeGreaterThan(8);
  expect(ev(g, 'computeIntent(__e)')).toBeGreaterThan(intent0);
  expect(ev(g, 'careerSatDrag(__e)')).toBeGreaterThan(0);
  expect(ev(g, "XFLOWS.some(f=>f.kind==='薪酬' && f.text.includes(__e.name))")).toBe(true);
  // 加薪把差距收回 8% 内，意愿回到原样
  ev(g, '__e.salary = Math.round(__e.payWant / 1.05 / 100) * 100;');
  expect(ev(g, 'careerIntentAdd(__e)')).toBe(0);
  // 期望封顶现月薪 130%
  ev(g, '__e.payWant = __e.salary * 2; __e.payWantDay = gDay; careerDayTick();');
  expect(ev(g, 'careerGapPct(__e)')).toBeLessThanOrEqual(30.5);
});

test('接动态世界事件：期望差距大的人更容易成为「想走」的那位', () => {
  const g = createGameWithNewMods();
  runInContext(fs.readFileSync(path.join(SANDBOX, 'world/events.js'), 'utf8'), g, { filename: 'world/events.js' });
  ev(g, `gDay = 300; GAME.state.money.cash = 1000000;
    GAME.state.employees.list = [
      { id: 1, name: '赵明轩', pos: '店长', slot: '店长', level: '经理', perf: 80, workload: 90, risk: '低', salary: 15000, payWant: 15000, storeName: '行无疆·广州1店' },
      { id: 2, name: '何丽娜', pos: '店长', slot: '店长', level: '经理', perf: 80, workload: 90, risk: '低', salary: 15000, payWant: 19500, storeName: '行无疆·广州2店' }
    ];`);
  const r = J(g, "wevSpawn('manager', { day: 300, severity: 2 })");
  expect(r.ok).toBe(true);
  expect(r.event.managerName).toBe('何丽娜'); // 期望高出现月薪 30% 的人被挑中
});

test('界面：档案职业卡与考核名单文案齐全，无架构术语', () => {
  const g = fresh();
  const e = J(g, 'careerExamCandidates().map(x=>({id:x.id}))')[0];
  const html = ev(g, `careerCardHTML(EMP.find(x=>x.id===${e.id}))`);
  for (const t of ['职业发展', '普通员工', '店长层', '区域经理层', '总部高管', '期望月薪', '发起晋升考核', '安排储备培训']) {
    expect(html).toContain(t);
  }
  // 人才管理三页渲染不崩、含新入口
  ev(g, "setTabs = function () {}; portraitImg = function () { return ''; }; globalThis.__B = { innerHTML: '', querySelectorAll: () => [], querySelector: () => null };");
  const B = g.__B;
  ev(g, "secHR(__B, '管理层与继任')");
  expect(B.innerHTML).toContain('可提拔的人 · 晋升考核名单');
  expect(B.innerHTML).toContain('发起考核');
  ev(g, "secHR(__B, '人才总览')");
  expect(B.innerHTML).toContain('离职风险');
  const banned = ['三层架构', 'GOAP', 'Utility AI', '决策引擎', '规则引擎', '状态机', 'LLM', '内部模型', '模型口径'];
  for (const w of banned) expect(html).not.toContain(w);
});
