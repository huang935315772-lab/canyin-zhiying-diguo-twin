/* twin v2.45 · 人才深化：管培生计划 / 内部竞聘 / 股权激励与员工持股落地。
 * 真账口径：招募与培养费、评审交接、安抚、猎头费、回购、分红都走
 * GAME.mut.money 公司现金；行权走 capital 既有 capEsopExercise，
 * 行权款真进公司；默认开局零变化（读总览不建键、不花钱），旧档缺键
 * 自愈，tick 幂等（重复跑不重复扣钱/发提醒）。 */
import { test, expect } from 'vitest';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ev } from './harness.js';
import { createGameWithNewMods } from './newmods-harness.js';

const SANDBOX = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');

function fresh(cashYuan) {
  const g = createGameWithNewMods();
  runInContext(fs.readFileSync(path.join(SANDBOX, 'employee/emp3.js'), 'utf8'), g, { filename: 'employee/emp3.js' });
  runInContext(fs.readFileSync(path.join(SANDBOX, 'employee/emp3-ui.js'), 'utf8'), g, { filename: 'employee/emp3-ui.js' });
  if (cashYuan != null) ev(g, `GAME.state.money.cash = ${cashYuan};`);
  return g;
}
const J = (g, code) => JSON.parse(ev(g, `JSON.stringify(${code})`));
const cash = g => ev(g, 'GAME.state.money.cash');
const ov = g => J(g, 'GAME.sel.talentDeepOverview()');
function advance(g, days) { ev(g, `GAME.state.time.day += ${days}; talentDeepTick();`); }

test('默认开局零变化：总览全零、读不建键、不花钱，入口齐全', () => {
  const g = fresh();
  expect(cash(g)).toBe(12665700);
  const o = ov(g);
  expect(o.hasState).toBe(false);
  expect(o.trainees.length).toBe(0);
  expect(o.vacancies.length).toBe(0);
  expect(o.traineeRecruited).toBe(0);
  expect(o.retentionRate).toBe(null);
  expect(o.esop.reachable).toBe(false); // 还没设立期权池，如实降级不编持股
  expect(o.esop.grants.length).toBe(0);
  expect(o.esop.employeePct).toBe(0);
  expect(ev(g, 'GAME.state.employees.talentDeep')).toBeUndefined();
  expect(cash(g)).toBe(12665700);
  const tick = J(g, 'talentDeepTick()');
  expect(tick.noop).toBe(true);
  expect(ev(g, 'GAME.state.employees.talentDeep')).toBeUndefined();
  expect(cash(g)).toBe(12665700);
  for (const fn of ['recruitTrainees', 'postVacancy', 'applyVacancy', 'closeVacancy',
    'comfortLosers', 'externalHire', 'esopExercise', 'esopDividend', 'esopBuyback', 'tick']) {
    expect(ev(g, `typeof GAME.mut.talentDeep.${fn}`)).toBe('function');
  }
  expect(ev(g, 'typeof GAME.sel.talentDeepOverview')).toBe('function');
  expect(ev(g, 'typeof GAME.sel.talentDeepEsopDecision')).toBe('function');
  expect(ev(g, 'typeof EMP3UI.talentDeepHTML')).toBe('function');
  expect(ev(g, 'typeof EMP3UI.talentDeepBind')).toBe('function');
  // 现金不足招不了管培生，不扣钱不进人
  ev(g, 'GAME.state.money.cash = 10000; seedTalent();');
  const n0 = ev(g, 'GAME.state.employees.list.length');
  const r = J(g, `GAME.mut.talentDeep.recruitTrainees(3, { deptId: 'ops' })`);
  expect(r.ok).toBe(false);
  expect(cash(g)).toBe(10000);
  expect(ev(g, 'GAME.state.employees.list.length')).toBe(n0);
});

test('管培生全流程：招募真扣钱进名册，轮岗推进扣培养费，结业定级定岗涨薪，留存率真实', () => {
  const g = fresh(2000000);
  ev(g, 'seedTalent();');
  const staff0 = ev(g, 'GAME.state.employees.list.length');
  const hc0 = ev(g, `deptById('ops').hc`);
  const r = J(g, `GAME.mut.talentDeep.recruitTrainees(6, { deptId: 'ops', salaryYuan: 10000 })`);
  expect(r.ok).toBe(true);
  expect(r.costYuan).toBe(6 * 8000); // 招聘 5000 + 入职培训 3000
  expect(cash(g)).toBe(2000000 - 48000);
  expect(ev(g, 'GAME.state.employees.list.length')).toBe(staff0 + 6);
  expect(ev(g, `deptById('ops').hc`)).toBe(hc0 + 6); // 占编制
  let o = ov(g);
  expect(o.traineeActive).toBe(6);
  expect(o.trainees[0].rotations.map(x => x.kind)).toEqual(['门店', '总部', '门店']);
  // 轮岗一段 45 天：培养费每月 1500/人，45 天扣满 1 个月
  const cashBefore = cash(g);
  advance(g, 45);
  o = ov(g);
  const active1 = o.trainees.filter(x => x.status === '轮岗中');
  expect(active1.length).toBeGreaterThanOrEqual(5);
  for (const rec of active1) {
    expect(rec.rotations[0].done).toBe(true);
    expect(rec.rotations[0].score).toBeGreaterThan(0);
    expect(rec.rotationIx).toBe(1); // 转到总部轮岗
    expect(rec.paidTrainMonths).toBe(1);
  }
  const spentOnTrain = o.stats.traineeSpentYuan - 48000;
  expect(spentOnTrain).toBe(1500 * o.trainees.filter(x => x.paidTrainMonths >= 1).length);
  expect(cash(g)).toBe(cashBefore - spentOnTrain);
  // tick 幂等：同一天重复跑不重复扣培养费
  const cashMid = cash(g);
  ev(g, 'talentDeepTick(); talentDeepTick();');
  expect(cash(g)).toBe(cashMid);
  // 走完三段 135 天结业
  advance(g, 95); // 累计 140 天
  o = ov(g);
  expect(o.traineeActive).toBe(0);
  expect(o.traineeGraduated + o.traineeLeft).toBe(6);
  expect(o.traineeGraduated).toBeGreaterThanOrEqual(4);
  expect(o.retentionRate).toBe(Math.round(o.traineeGraduated / 6 * 1000) / 10);
  const grads = o.trainees.filter(x => x.status === '已结业定岗');
  for (const rec of grads) {
    expect(['优秀', '良好', '合格']).toContain(rec.grade);
    const e = J(g, `(function(){ var x = GAME.state.employees.list.find(function (y) { return y.id === ${rec.empId}; });
      return x && { level: x.level, pos: x.pos, salary: x.salary, status: x.status, trainCount: x.trainCount, fastTrack: !!x.fastTrack, potential: x.potential }; })()`);
    expect(e.status).toBe('在职');
    expect(e.pos).not.toContain('管培生');
    expect(e.salary).toBeGreaterThan(10000); // 定级涨薪
    expect(e.trainCount).toBeGreaterThanOrEqual(3);
    if (rec.grade === '优秀') {
      expect(rec.fastTrack).toBe(true);
      expect(e.fastTrack).toBe(true);
      expect(e.potential).toBe('高');
      expect(e.level).toBe('高级');
    }
  }
  // 流失的人不在名册、编制收回
  const left = o.trainees.filter(x => x.status !== '已结业定岗');
  for (const rec of left) {
    expect(ev(g, `GAME.state.employees.list.some(function (y) { return y.id === ${rec.empId}; })`)).toBe(false);
  }
  expect(ev(g, `deptById('ops').hc`)).toBe(hc0 + o.traineeGraduated);
});

test('内部竞聘闭环：发布、报名评分、胜出上岗涨薪、落选受挫、安抚花钱回血，外招对照更贵', () => {
  const g = fresh(2000000);
  ev(g, 'seedTalent();');
  // 挑两个真实员工报名：一个能力绩效双高，一个普通
  const pair = J(g, `(function(){
    var list = GAME.state.employees.list.filter(function (e) {
      return e.status === '在职' && e.level !== '总监' && e.level !== '副总监' && e.level !== '经理' && e.level !== '办公室副主任' && e.perf >= 60 && !(e.dept === 'ops' && e.pos === '运营主管');
    }).sort(function (a, b) { return (b.ability + b.perf) - (a.ability + a.perf); });
    return [list[0], list[list.length - 1]].map(function (e) {
      return { id: e.id, name: e.name, dept: e.dept, pos: e.pos, level: e.level,
        ability: e.ability, perf: e.perf, salary: e.salary, satisfaction: e.satisfaction == null ? 70 : e.satisfaction };
    });
  })()`);
  const post = J(g, `GAME.mut.talentDeep.postVacancy({ deptId: 'ops', pos: '运营主管', level: '主管', salaryYuan: 14000, autoApply: false })`);
  expect(post.ok).toBe(true);
  expect(post.externalCostYuan).toBe(14000 * 1.5 + 8000); // 猎头费 + 培训
  expect(post.internalCostYuan).toBe(2000);
  const vacId = post.vacancy.id;
  const a1 = J(g, `GAME.mut.talentDeep.applyVacancy('${vacId}', ${pair[0].id})`);
  const a2 = J(g, `GAME.mut.talentDeep.applyVacancy('${vacId}', ${pair[1].id})`);
  expect(a1.ok).toBe(true);
  expect(a2.ok).toBe(true);
  expect(a1.applicant.score).toBeGreaterThan(a2.applicant.score); // 评分看真能力绩效
  expect(J(g, `GAME.mut.talentDeep.applyVacancy('${vacId}', ${pair[0].id})`).ok).toBe(false); // 不重复报名
  const cashBefore = cash(g);
  const close = J(g, `GAME.mut.talentDeep.closeVacancy('${vacId}')`);
  expect(close.ok).toBe(true);
  expect(close.winner.id).toBe(pair[0].id);
  expect(cash(g)).toBe(cashBefore - 2000); // 只花评审交接费
  expect(close.savedYuan).toBe(post.externalCostYuan - 2000);
  const winner = J(g, `(function(){ var e = GAME.state.employees.list.find(function (x) { return x.id === ${pair[0].id}; });
    return { dept: e.dept, pos: e.pos, level: e.level, salary: e.salary }; })()`);
  expect(winner).toMatchObject({ dept: 'ops', pos: '运营主管', level: '主管' });
  expect(winner.salary).toBeGreaterThanOrEqual(14000);
  expect(winner.salary).toBeGreaterThan(pair[0].salary);
  // 落选者满意度受挫，士气账有记录
  const loserSat = ev(g, `(function(){ var e = GAME.state.employees.list.find(function (x) { return x.id === ${pair[1].id}; });
    return e.satisfaction == null ? 70 : e.satisfaction; })()`);
  expect(loserSat).toBe(pair[1].satisfaction - 4);
  expect(close.vacancy.moraleAfter).toBeLessThan(close.vacancy.moraleBefore + 8);
  expect(J(g, `GAME.mut.talentDeep.closeVacancy('${vacId}')`).ok).toBe(false); // 不重复评审扣钱
  expect(cash(g)).toBe(cashBefore - 2000);
  // 安抚落选者：花 1000，满意度回上来
  const comfort = J(g, `GAME.mut.talentDeep.comfortLosers('${vacId}')`);
  expect(comfort.ok).toBe(true);
  expect(comfort.costYuan).toBe(1000);
  expect(cash(g)).toBe(cashBefore - 3000);
  const loserSat2 = ev(g, `(function(){ var e = GAME.state.employees.list.find(function (x) { return x.id === ${pair[1].id}; });
    return e.satisfaction; })()`);
  expect(loserSat2).toBe(loserSat + 6);
  expect(J(g, `GAME.mut.talentDeep.comfortLosers('${vacId}')`).ok).toBe(false); // 不重复安抚扣钱
  // 无人报名 → 外部招聘真招人真花钱
  const post2 = J(g, `GAME.mut.talentDeep.postVacancy({ deptId: 'scm', pos: '采购主管', level: '主管', salaryYuan: 13000, autoApply: false, applyDays: 3 })`);
  advance(g, 3); // 报名截止，tick 自动评审为无人报名
  let o = ov(g);
  expect(o.vacancies.find(v => v.id === post2.vacancy.id).status).toBe('无人报名');
  const staffBefore = ev(g, 'GAME.state.employees.list.length');
  const cashBefore2 = cash(g);
  const ext = J(g, `GAME.mut.talentDeep.externalHire('${post2.vacancy.id}')`);
  expect(ext.ok).toBe(true);
  expect(ext.costYuan).toBe(13000 * 1.5 + 8000);
  expect(cash(g)).toBe(cashBefore2 - ext.costYuan);
  expect(ev(g, 'GAME.state.employees.list.length')).toBe(staffBefore + 1);
  expect(ext.emp).toMatchObject({ dept: 'scm', pos: '采购主管', level: '主管', salary: 13000, status: '试用期' });
  expect(ext.extraVsInternalYuan).toBe(ext.costYuan - 2000);
});

test('股权激励落地：归属提醒、行权决策与真金进公司、持股分红到人、离职回购结算', () => {
  const g = fresh();
  ev(g, 'GAME.mut.money.borrowOp385(20000000); seedTalent();');
  ev(g, 'GAME.mut.capital.esopSetupPool(8);');
  const emp = J(g, `(function(){ var e = GAME.state.employees.list[0];
    return { id: e.id, name: e.name, salary: e.salary }; })()`);
  const grant = J(g, `GAME.mut.capital.esopGrant(${emp.id}, 0.5, { vestMonths: 1, cliffMonths: 0, strikeC: 100 })`);
  expect(grant.ok).toBe(true);
  const gid = grant.grant.id;
  // 还没归属：决策说还没到时候，行权办不了
  let dec = J(g, `GAME.sel.talentDeepEsopDecision('${gid}')`);
  expect(dec.exercisableShares).toBe(0);
  expect(dec.advice).toBe('还没到时候');
  expect(J(g, `GAME.mut.talentDeep.esopExercise('${gid}')`).ok).toBe(false);
  // 归属到期：tick 发提醒；估值明显高于行权价且全部归属，员工自己行权
  const cashBefore = cash(g);
  advance(g, 31);
  let o = ov(g);
  const row = o.esop.grants.find(x => x.id === gid);
  expect(row.vestedShares).toBe(grant.grant.shares);
  expect(o.notices.some(n => n.text.includes('归属'))).toBe(true);
  expect(row.exercisedShares).toBe(grant.grant.shares); // tick 里员工决策行权
  expect(row.sharesHeld).toBe(grant.grant.shares);
  expect(row.investedYuan).toBe(grant.grant.shares); // 每股 ¥1 行权价
  expect(cash(g)).toBe(cashBefore + grant.grant.shares); // 行权款真进公司现金
  expect(o.esop.employeePct).toBe(0.5);
  expect(o.esop.poolPct).toBe(7.5);
  const personal = o.esop.personal[String(emp.id)];
  expect(personal.sharesHeld).toBe(grant.grant.shares);
  expect(personal.netCashYuan).toBe(-grant.grant.shares); // 自己先掏了钱
  // tick 幂等：不重复行权、不重复发归属提醒
  const noticesBefore = o.notices.length;
  ev(g, 'talentDeepTick(); talentDeepTick();');
  expect(cash(g)).toBe(cashBefore + grant.grant.shares);
  expect(ov(g).notices.length).toBe(noticesBefore);
  expect(J(g, `GAME.mut.talentDeep.esopExercise('${gid}')`).ok).toBe(false);
  // 持股分红：公司分红 200 万，员工持股 0.5% 应得 1 万，代扣 20% 到账 8000
  const cashBeforeDiv = cash(g);
  const div = J(g, `GAME.mut.talentDeep.esopDividend(2000000, { key: 'div-test-1' })`);
  expect(div.ok).toBe(true);
  expect(div.grossYuan).toBe(10000);
  expect(div.taxYuan).toBe(2000);
  expect(div.netYuan).toBe(8000);
  expect(div.paid[0]).toMatchObject({ empName: emp.name, grossYuan: 10000, netYuan: 8000 });
  expect(cash(g)).toBe(cashBeforeDiv - 10000);
  o = ov(g);
  expect(o.esop.personal[String(emp.id)].divNetYuan).toBe(8000);
  expect(o.esop.personal[String(emp.id)].netCashYuan).toBe(8000 - grant.grant.shares);
  // 同一笔分红不重复发
  expect(J(g, `GAME.mut.talentDeep.esopDividend(2000000, { key: 'div-test-1' })`).ok).toBe(false);
  expect(cash(g)).toBe(cashBeforeDiv - 10000);
  // 在职不能回购；离职后回购结算，份额回池，总和仍 100
  expect(J(g, `GAME.mut.talentDeep.esopBuyback('${gid}')`).ok).toBe(false);
  ev(g, `GAME.state.employees.list = GAME.state.employees.list.filter(function (e) { return e.id !== ${emp.id}; });`);
  advance(g, 1); // tick 提醒谈回购
  o = ov(g);
  expect(o.notices.some(n => n.text.includes('回购'))).toBe(true);
  const cashBeforeBuy = cash(g);
  const buy = J(g, `GAME.mut.talentDeep.esopBuyback('${gid}')`);
  expect(buy.ok).toBe(true);
  expect(buy.shares).toBe(grant.grant.shares);
  expect(buy.priceC).toBeGreaterThanOrEqual(100); // 不低于行权价
  expect(buy.amountYuan).toBe(Math.floor(buy.shares * buy.priceC / 100));
  expect(cash(g)).toBe(cashBeforeBuy - buy.amountYuan);
  o = ov(g);
  expect(o.esop.employeePct).toBe(0);
  expect(o.esop.poolPct).toBe(8); // 份额回到期权池
  expect(ev(g, 'GAME.sel.capEsopOverview().breakdown.totalPct')).toBe(100);
  expect(o.esop.personal[String(emp.id)].sharesHeld).toBe(0);
  expect(o.esop.personal[String(emp.id)].buybackYuan).toBe(buy.amountYuan);
  expect(J(g, `GAME.mut.talentDeep.esopBuyback('${gid}')`).ok).toBe(false); // 不重复回购
  expect(cash(g)).toBe(cashBeforeBuy - buy.amountYuan);
});

test('旧档补齐与界面：残缺状态自愈，卡片有入口无架构文案', () => {
  const g = fresh(1000000);
  ev(g, `seedTalent();
    GAME.state.employees.talentDeep = { trainees: 'x', vacancies: null, stats: { traineeRecruited: 'y' } };`);
  const o = ov(g);
  expect(o.trainees.length).toBe(0);
  expect(o.vacancies.length).toBe(0);
  expect(o.stats.traineeRecruited).toBe(0);
  expect(cash(g)).toBe(1000000);
  // 存档往返：招一期管培生后状态可 JSON 往返不丢
  J(g, `GAME.mut.talentDeep.recruitTrainees(2, { deptId: 'hr' })`);
  const round = J(g, 'GAME.state.employees.talentDeep');
  expect(round.trainees.length).toBe(2);
  expect(round.stats.traineeRecruited).toBe(2);
  const html = ev(g, 'EMP3UI.talentDeepHTML()');
  expect(html).toContain('管培生');
  expect(html).toContain('内部竞聘');
  expect(html).toContain('员工持股');
  expect(html).toContain('data-td-act="recruit3"');
  expect(html).toContain('data-td-act="postVac"');
  for (const banned of ['状态机', '模型口径', '内部模型', '决策引擎', '规则引擎', '指挥中心', '工作台皮肤', 'LLM', 'GOAP']) {
    expect(html).not.toContain(banned);
  }
});
