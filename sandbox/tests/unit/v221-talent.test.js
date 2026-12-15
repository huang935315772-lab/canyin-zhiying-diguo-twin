/* v2.21 人事提拔加培训做实（talent.js）：提拔资格/涨薪/空缺/冷却、
 * 培训扣款/结业提升/封顶/不重复开、存档往返、界面入口与真实进度。
 * 加载方式同 save.test.js（harness/vm；save.js 只加载库部分）。 */
import { test, expect } from 'vitest';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createGame, ev, put } from './harness.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const SIM_SRC = fs.readFileSync(path.join(SB, 'sim.js'), 'utf8');
const TWIN_SRC = fs.readFileSync(path.join(SB, 'twinsave.js'), 'utf8');
const SAVE_LIB_SRC = fs.readFileSync(path.join(SB, 'save.js'), 'utf8').split('/* v2.5：以下启动尾行')[0];

function fresh() {
  const g = createGame();
  ev(g, 'seedTalent(); enrichEMP(); GAME.state.money.cash = 500000');
  return g;
}
function memStorage() {
  const m = {};
  return { _map: m, getItem(k) { return k in m ? m[k] : null; }, setItem(k, v) { m[k] = String(v); }, removeItem(k) { delete m[k]; } };
}

test('现状锚：203 人花名册、职级梯子、开局候选只有够格的人', () => {
  const g = fresh();
  expect(ev(g, 'EMP.length')).toBe(203);
  expect(ev(g, "talentNextLevel('初级')")).toBe('中级');
  expect(ev(g, "talentNextLevel('高级')")).toBe('资深');
  expect(ev(g, "talentNextLevel('资深')")).toBe('主管');
  expect(ev(g, "talentNextLevel('经理')")).toBe('副总监');
  expect(ev(g, "talentNextLevel('副总监')")).toBeNull();
  expect(ev(g, "talentNextLevel('总监')")).toBeNull();
  const cands = ev(g, 'talentPromoteCandidates().map(e => e.name)');
  expect(cands).toContain('萧春梅'); // 仓储经理，绩效 81、入职 190 天
  expect(cands).not.toContain('张慧'); // 副总监，再升即总监，走任免
  expect(cands).not.toContain('于艳'); // 绩效 81 但入职才 57 天
});

test('提拔预检：总监/副总监/不够格/入职不满 90 天/试用期都说明原因', () => {
  const g = fresh();
  expect(ev(g, "talentPromoteCheck(EMP.find(e => e.level === '总监')).reason")).toContain('总监');
  expect(ev(g, "talentPromoteCheck(EMP.find(e => e.name === '张慧')).reason")).toContain('任免');
  const low = ev(g, "talentPromoteCheck(EMP.find(e => e.level === '中级' && e.perf < 80 && e.ability < 85 && gDay - e.joinDay >= 90))");
  expect(low.ok).toBe(false);
  expect(low.reason).toContain('绩效满 80');
  expect(ev(g, "talentPromoteCheck(EMP.find(e => e.name === '于艳')).reason")).toContain('还差 33 天');
  ev(g, "var __e = EMP.find(e => e.name === '萧春梅'); __e.status = '试用期'");
  expect(ev(g, 'talentPromoteCheck(__e).reason')).toContain('试用期');
  // 预检不合资格时真提拔也拒绝且零副作用
  const sal = ev(g, '__e.salary');
  expect(ev(g, 'talentPromote(__e).ok')).toBe(false);
  expect(ev(g, '__e.salary')).toBe(sal);
  expect(ev(g, '__e.level')).toBe('经理');
});

test('提拔真实效果：升职级、月薪 +15% 进人力成本、原岗位空缺、编制 +1、回音齐全', () => {
  const g = fresh();
  const before = ev(g, `var __e = EMP.find(e => e.name === '萧春梅');
    ({ sal: __e.salary, sat: __e.satisfaction, stress: __e.stress, wl: __e.workload,
       labor: GAME.sel.laborCost(), hc: deptById('scm').hc, staffed: posStaffed('scm', '仓储经理') })`);
  expect(before.sal).toBe(14100);
  expect(before.staffed).toBe(2);
  const r = ev(g, 'talentPromote(__e)');
  expect(r.ok).toBe(true);
  expect(r.nextLevel).toBe('副总监');
  expect(r.newSalary).toBe(16200); // 14100 × 1.15 = 16215，取整到百
  expect(ev(g, '__e.level')).toBe('副总监');
  expect(ev(g, '__e.salary')).toBe(16200);
  expect(ev(g, 'GAME.sel.laborCost()')).toBe(before.labor + 2100); // 发薪读 e.salary
  expect(ev(g, '__e.satisfaction')).toBe(Math.min(98, before.sat + 8));
  expect(ev(g, '__e.stress')).toBe(Math.min(98, before.stress + 4));
  expect(ev(g, '__e.workload')).toBe(Math.min(140, before.wl + 5));
  expect(ev(g, '__e.lastPromoteDay')).toBe(214);
  // 原岗位空出来：「招聘与空缺」的空缺口径 posStaffed 下降，部门编制 +1
  expect(ev(g, "posStaffed('scm', '仓储经理')")).toBe(1);
  expect(ev(g, "deptById('scm').hc")).toBe(before.hc + 1);
  expect(ev(g, "deptById('scm').cap")).toBeGreaterThanOrEqual(before.hc + 1);
  expect(ev(g, "XFLOWS[0].kind")).toBe('提拔');
  expect(ev(g, "XFLOWS[0].text")).toContain('原岗位「仓储经理」空出待补');
  expect(ev(g, "LIFE.feed[0].text")).toContain('提拔为副总监');
  // 补人入职后空缺消失、编制重新满员口径成立
  ev(g, "empHire('scm', '仓储经理', '补位新人', '通过招聘')");
  expect(ev(g, "posStaffed('scm', '仓储经理')")).toBe(2);
});

test('提拔冷却 90 天；再次提拔不再重复空出岗位、不再涨编制', () => {
  const g = fresh();
  ev(g, `var __e = EMP.find(e => e.level === '高级' && gDay - e.joinDay >= 90);
    __e.perf = 90; __e.status = '在职';`);
  const r1 = ev(g, 'talentPromote(__e)');
  expect(r1.ok).toBe(true);
  expect(r1.nextLevel).toBe('资深');
  expect(r1.vacates).toBe(true);
  const hcAfter1 = ev(g, 'deptById(__e.dept).hc');
  const slotAfter1 = ev(g, '__e.slot');
  // 冷却期内拒绝，原因写清还差几天
  ev(g, 'GAME.mut.time.advanceDays(30)');
  const chk = ev(g, 'talentPromoteCheck(__e)');
  expect(chk.ok).toBe(false);
  expect(chk.reason).toContain('还差 60 天');
  expect(ev(g, 'talentPromote(__e).ok')).toBe(false);
  // 满 90 天可再提：职级再升一级、再涨薪，但不重复空岗/涨编制
  ev(g, 'GAME.mut.time.advanceDays(60)');
  const salBefore = ev(g, '__e.salary');
  const r2 = ev(g, 'talentPromote(__e)');
  expect(r2.ok).toBe(true);
  expect(r2.nextLevel).toBe('主管');
  expect(r2.vacates).toBe(false);
  expect(ev(g, '__e.salary')).toBe(Math.round(salBefore * 1.15 / 100) * 100);
  expect(ev(g, 'deptById(__e.dept).hc')).toBe(hcAfter1);
  expect(ev(g, '__e.slot')).toBe(slotAfter1);
  expect(ev(g, '__e.promoteCount')).toBe(2);
});

test('培训范围圈的是真实人群，四门课定价与周期定案', () => {
  const g = fresh();
  expect(ev(g, 'TALENT_COURSES.map(c => [c.id, c.cost, c.days])')).toEqual([
    ['food', 8000, 3], ['service', 10000, 5], ['dish', 15000, 7], ['leader', 20000, 10],
  ]);
  expect(ev(g, "talentCourseScope(talentCourseById('food')).length")).toBe(203);
  expect(ev(g, "talentCourseScope(talentCourseById('service')).length")).toBe(60); // 运营 43 + 客服 17
  expect(ev(g, "talentCourseScope(talentCourseById('dish')).length")).toBe(19); // 质量安全 9 + 品控专员 4 + 店长教练 6
  expect(ev(g, "talentCourseScope(talentCourseById('leader')).length")).toBe(16); // 区域经理 3 + 运营督导 7 + 店长教练 6
});

test('开课真扣现金、在训可见、同课不能重复开、现金不足零副作用', () => {
  const g = fresh();
  const r = ev(g, "talentCourseStart('service')");
  expect(r.ok).toBe(true);
  expect(r.run.empIds.length).toBe(60);
  expect(r.run.startDay).toBe(214);
  expect(r.run.endDay).toBe(219);
  expect(ev(g, 'GAME.sel.cash()')).toBe(500000 - 10000);
  const again = ev(g, "talentCourseStart('service')");
  expect(again.ok).toBe(false);
  expect(again.reason).toContain('还剩 5 天结业');
  expect(ev(g, 'GAME.sel.cash()')).toBe(490000); // 重复开不扣钱
  // 现金不足：拒绝且不建在训状态
  const g2 = fresh();
  ev(g2, 'GAME.state.money.cash = 5000');
  const poor = ev(g2, "talentCourseStart('food')");
  expect(poor.ok).toBe(false);
  expect(poor.reason).toContain('还差 ¥3,000');
  expect(ev(g2, 'GAME.sel.cash()')).toBe(5000);
  expect(ev(g2, "'training' in GAME.state.employees")).toBe(false);
});

test('结业真实提升并封顶 98；未到期不结；快进多天只结一次', () => {
  const g = fresh();
  ev(g, `var __top = EMP[0]; __top.perf = 97; __top.ability = 97;
    var __mid = EMP[1]; __mid.perf = 50; __mid.ability = 50;`);
  expect(ev(g, "talentCourseStart('food').ok")).toBe(true); // 绩效 +2
  ev(g, 'GAME.mut.time.advanceDays(2)');
  expect(ev(g, 'talentTrainingSettle().length')).toBe(0); // 还差 1 天
  expect(ev(g, '__mid.perf')).toBe(50);
  ev(g, 'GAME.mut.time.advanceDays(30)'); // 快进越过结业日
  const settled = ev(g, 'talentTrainingSettle()');
  expect(settled.length).toBe(1);
  expect(settled[0].count).toBe(203);
  expect(ev(g, '__top.perf')).toBe(98); // 97 + 2 封顶 98
  expect(ev(g, '__mid.perf')).toBe(52);
  expect(ev(g, "__mid.skills.some(s => s.indexOf('食品安全·') === 0)")).toBe(true);
  // 重复结算不重复提升
  expect(ev(g, 'talentTrainingSettle().length')).toBe(0);
  expect(ev(g, '__mid.perf')).toBe(52);
  // 结业后可以再开同一门课
  expect(ev(g, "talentCourseStart('food').ok")).toBe(true);
});

test('结业走 talentTick 日界；参训者中途离职则结业人数按实际算', () => {
  const g = fresh();
  expect(ev(g, "talentCourseStart('leader').ok")).toBe(true); // 能力 +4、绩效 +2，10 天
  const sample = ev(g, `var __e = EMP.find(e => e.slot === '店长教练');
    ({ id: __e.id, ab: __e.ability, pf: __e.perf })`);
  ev(g, `var __gone = EMP.find(e => e.slot === '运营督导'); empLeave(__gone, '主动离职')`);
  ev(g, 'GAME.mut.time.advanceDays(10)');
  ev(g, 'talentTick()');
  expect(ev(g, 'GAME.state.employees.training.history[0].count')).toBe(15); // 16 参训 − 1 离职
  expect(ev(g, 'GAME.state.employees.training.history[0].enrolled')).toBe(16);
  expect(ev(g, `EMP.find(e => e.id === ${sample.id}).ability`)).toBe(Math.min(98, sample.ab + 4));
  expect(ev(g, `EMP.find(e => e.id === ${sample.id}).perf`)).toBe(Math.min(98, sample.pf + 2));
  expect(ev(g, "XFLOWS.some(f => f.kind === '培训' && f.text.indexOf('结业') >= 0)")).toBe(true);
});

test('存档往返：提拔结果与在训状态都活过保存→恢复，恢复后能正常结业', () => {
  const a = createGame();
  runInContext(SIM_SRC, a, { filename: 'sim.js' });
  runInContext(TWIN_SRC, a, { filename: 'twinsave.js' });
  runInContext(SAVE_LIB_SRC, a, { filename: 'save.js' });
  const st = memStorage();
  put(a, '__st', st);
  ev(a, `twinSaveBoot(__st);
    seedTalent(); enrichEMP();
    GAME.state.money.cash = 500000;
    var __e = EMP.find(e => e.name === '萧春梅');
    talentPromote(__e);
    talentCourseStart('dish');
    twinSaveNow(__st);`);
  const raw = st._map['twin_save_v1'];
  expect(raw).toBeTruthy();

  const b = createGame();
  runInContext(SIM_SRC, b, { filename: 'sim.js' });
  runInContext(TWIN_SRC, b, { filename: 'twinsave.js' });
  runInContext(SAVE_LIB_SRC, b, { filename: 'save.js' });
  put(b, '__raw', raw);
  ev(b, `globalThis.__st = { getItem: k => globalThis.__raw, setItem: (k, v) => { globalThis.__raw = String(v); }, removeItem: () => { globalThis.__raw = null; } };
    globalThis.__r = twinSaveBoot(__st);`);
  expect(ev(b, '__r.ok')).toBe(true);
  expect(ev(b, '__r.restored')).toBe(true);
  // 提拔结果随员工对象恢复
  expect(ev(b, "EMP.find(e => e.name === '萧春梅').level")).toBe('副总监');
  expect(ev(b, "EMP.find(e => e.name === '萧春梅').salary")).toBe(16200);
  expect(ev(b, "EMP.find(e => e.name === '萧春梅').lastPromoteDay")).toBe(214);
  expect(ev(b, "posStaffed('scm', '仓储经理')")).toBe(1);
  // 在训状态随 employees 域新键恢复
  expect(ev(b, "GAME.state.employees.training.active.dish.empIds.length")).toBe(19);
  expect(ev(b, "GAME.state.employees.training.active.dish.endDay")).toBe(221);
  // 恢复后到期结业照常，只结一次
  ev(b, 'GAME.mut.time.advanceDays(7)');
  expect(ev(b, 'talentTrainingSettle().length')).toBe(1);
  expect(ev(b, 'talentTrainingSettle().length')).toBe(0);
  expect(ev(b, 'GAME.state.employees.training.history[0].count')).toBe(19);
});

test('界面：管理层页签有可提拔的人与提拔按钮；培训页进度来自真实状态', () => {
  const g = fresh();
  put(g, 'setTabs', () => {});
  put(g, 'portraitImg', () => '');
  ev(g, `globalThis.__B = { innerHTML: '', querySelectorAll: () => [], querySelector: () => null };`);
  ev(g, "secHR(__B, '管理层与继任')");
  const mgrHtml = ev(g, '__B.innerHTML');
  expect(mgrHtml).toContain('可提拔的人');
  expect(mgrHtml).toContain('萧春梅');
  expect(mgrHtml).toContain('data-promote=');
  expect(mgrHtml).toContain('经理 →');
  expect(mgrHtml).toContain('副总监');

  ev(g, "secHR(__B, '排班培训')");
  let html = ev(g, '__B.innerHTML');
  expect(html).toContain('还没开过这门课');
  expect(html).toContain('data-course="food"');
  expect(html).not.toContain('96%'); // 写死的完成率已不存在
  expect(html).not.toContain('秋季新品制作');
  // 开课后进度条与文案反映在训真实状态
  ev(g, "talentCourseStart('food'); GAME.mut.time.advanceDays(1)");
  ev(g, "secHR(__B, '排班培训')");
  html = ev(g, '__B.innerHTML');
  expect(html).toContain('正在上课 · 203 人参训 · 还剩 2 天');
  expect(html).toContain('33%');
  expect(html).toContain('上课中');
  // 到期后打开页签即懒结算，显示上期结业
  ev(g, 'GAME.mut.time.advanceDays(2)');
  ev(g, "secHR(__B, '排班培训')");
  html = ev(g, '__B.innerHTML');
  expect(html).toContain('203 人完成');
  expect(html).toContain('再开一期');
});
