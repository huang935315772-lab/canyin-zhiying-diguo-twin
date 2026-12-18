/* twin v2.49 · 人力深化二期：薪酬带宽 / 绩效校准会 / 关键人才保留。
 * 真账口径：调薪当月差额、校准会费用与奖金、留任奖金分期、竞业补偿、
 * 发展承诺、跟涨与安抚都走 GAME.mut.money 公司现金，违约退还走 earn；
 * 默认开局零变化（读总览不建键、不花钱、不改薪、不改绩效），旧档缺键
 * 自愈，tick 幂等（重复跑不重复扣钱），串档暂停付款。 */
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
const ov = g => J(g, 'GAME.sel.hrV249Overview()');
const salarySum = g => ev(g, 'GAME.state.employees.list.reduce(function (n, e) { return n + e.salary; }, 0)');
function advance(g, days) { ev(g, `GAME.state.time.day += ${days}; hrV249Tick();`); }

test('默认开局零变化：读总览不建键不花钱不改薪，入口齐全', () => {
  const g = fresh();
  expect(cash(g)).toBe(12665700);
  let o = ov(g);
  expect(o.hasState).toBe(false);
  expect(o.bands.adopted).toBe(false);
  expect(ev(g, 'GAME.state.employees.hrV249')).toBeUndefined();
  const tick = J(g, 'hrV249Tick()');
  expect(tick.noop).toBe(true);
  expect(ev(g, 'GAME.state.employees.hrV249')).toBeUndefined();
  expect(cash(g)).toBe(12665700);
  for (const fn of ['adoptBands', 'setBand', 'applyBandAdjust', 'holdCalibration',
    'createRetention', 'respondPoach', 'tick']) {
    expect(ev(g, `typeof GAME.mut.hrV249.${fn}`)).toBe('function');
  }
  expect(ev(g, 'typeof GAME.sel.hrV249Overview')).toBe('function');
  expect(ev(g, 'typeof GAME.sel.hrV249KeyTalent')).toBe('function');
  expect(ev(g, 'typeof EMP3UI.hrV249HTML')).toBe('function');
  expect(ev(g, 'typeof EMP3UI.hrV249Bind')).toBe('function');
  // 花名册播种后只读分析：有人低于下限，但仍不建键、不动钱、不改薪
  ev(g, 'seedTalent();');
  const sum0 = salarySum(g);
  o = ov(g);
  expect(o.bands.totals.n).toBe(203);
  expect(o.bands.totals.below).toBeGreaterThan(0);
  expect(o.bands.totals.above).toBeGreaterThan(0);
  expect(o.bands.totals.below + o.bands.totals.inBand + o.bands.totals.above).toBe(203);
  expect(o.keyTalent.length).toBeGreaterThan(0);
  expect(o.hasState).toBe(false);
  expect(ev(g, 'GAME.state.employees.hrV249')).toBeUndefined();
  expect(cash(g)).toBe(12665700);
  expect(salarySum(g)).toBe(sum0);
  // 没采用带宽就调薪：拦下，不动钱
  const r = J(g, 'GAME.mut.hrV249.applyBandAdjust({ scope: "suggested" })');
  expect(r.ok).toBe(false);
  expect(cash(g)).toBe(12665700);
  expect(salarySum(g)).toBe(sum0);
});

test('薪酬带宽：采用与改带、落带名单、预算拦截、批量调薪真扣真涨、超上限往回收', () => {
  const g = fresh(5000000);
  ev(g, 'seedTalent();');
  const before = ov(g).bands.totals;
  const adopt = J(g, 'GAME.mut.hrV249.adoptBands()');
  expect(adopt.ok).toBe(true);
  expect(adopt.analysis.totals).toMatchObject(before);
  expect(cash(g)).toBe(5000000); // 采用带宽本身不花钱
  // 带宽不合规矩改不了
  expect(J(g, 'GAME.mut.hrV249.setBand("高级", 15000, 11500, 8500)').ok).toBe(false);
  expect(J(g, 'GAME.mut.hrV249.setBand("不存在的职级", 1, 2, 3)').ok).toBe(false);
  // 落带名单真实：低于下限的人月薪确实低于该职级下限，建议薪更高
  const o = ov(g);
  const row = o.bands.rows.find(r => r.belowList.length);
  for (const x of row.belowList) {
    expect(x.salary).toBeLessThan(row.band.min);
    expect(x.suggestedSalary).toBeGreaterThan(x.salary);
    expect(x.gapToMinYuan).toBe(row.band.min - x.salary);
  }
  // 预算差一元整批拦下：一分不动
  const sum0 = salarySum(g);
  const blocked = J(g, `GAME.mut.hrV249.applyBandAdjust({ scope: 'suggested', budgetMonthlyYuan: ${before.monthlyToSuggestedYuan - 1} })`);
  expect(blocked.ok).toBe(false);
  expect(blocked.budgetBlocked).toBe(true);
  expect(blocked.monthlyDeltaYuan).toBe(before.monthlyToSuggestedYuan);
  expect(cash(g)).toBe(5000000);
  expect(salarySum(g)).toBe(sum0);
  // 预算够：当月差额真扣、月薪真涨、低于下限清零
  const adj = J(g, `GAME.mut.hrV249.applyBandAdjust({ scope: 'suggested', budgetMonthlyYuan: ${before.monthlyToSuggestedYuan} })`);
  expect(adj.ok).toBe(true);
  expect(adj.raised).toBe(before.below);
  expect(adj.monthlyDeltaYuan).toBe(before.monthlyToSuggestedYuan);
  expect(adj.immediateYuan).toBe(before.monthlyToSuggestedYuan);
  expect(cash(g)).toBe(5000000 - before.monthlyToSuggestedYuan);
  expect(salarySum(g)).toBe(sum0 + before.monthlyToSuggestedYuan);
  expect(ov(g).bands.totals.below).toBe(0);
  // 再调一次没人可调，不重复扣钱
  expect(J(g, 'GAME.mut.hrV249.applyBandAdjust({ scope: "suggested" })').ok).toBe(false);
  expect(cash(g)).toBe(5000000 - before.monthlyToSuggestedYuan);
  // 超上限默认冻结；选了往回收才真降薪，满意度跌、现金不退
  const aboveRow = ov(g).bands.rows.find(r => r.aboveList.length);
  const victim = aboveRow.aboveList[0];
  const sat0 = ev(g, `(function(){ var e = GAME.state.employees.list.find(function (x) { return x.id === ${victim.empId}; }); return e.satisfaction == null ? 70 : e.satisfaction; })()`);
  const cashBeforeTrim = cash(g);
  const trim = J(g, 'GAME.mut.hrV249.applyBandAdjust({ scope: "suggested", includeAbove: "trim" })');
  expect(trim.ok).toBe(true);
  expect(trim.trimmed).toBe(before.above);
  expect(trim.monthlyDeltaYuan).toBe(-before.aboveExcessMonthlyYuan);
  expect(trim.immediateYuan).toBe(0);
  expect(cash(g)).toBe(cashBeforeTrim);
  expect(ov(g).bands.totals.above).toBe(0);
  const after = J(g, `(function(){ var e = GAME.state.employees.list.find(function (x) { return x.id === ${victim.empId}; }); return { salary: e.salary, satisfaction: e.satisfaction }; })()`);
  expect(after.salary).toBe(aboveRow.band.max);
  expect(after.satisfaction).toBeLessThan(sat0);
  // 改带：把高级下限抬高，落带分析跟着变
  const set = J(g, 'GAME.mut.hrV249.setBand("高级", 12000, 14000, 17000)');
  expect(set.ok).toBe(true);
  expect(set.analysis.rows.find(r => r.level === '高级').band.min).toBe(12000);
});

test('绩效校准会：费用真扣、强制分布真改分、奖金池真发、纪要留档、季度冷却', () => {
  const g = fresh(5000000);
  ev(g, 'seedTalent();');
  const perfSum0 = ev(g, 'GAME.state.employees.list.reduce(function (n, e) { return n + e.perf; }, 0)');
  const o0 = ov(g);
  expect(o0.calibration.canHold).toBe(true);
  expect(o0.calibration.costEstimateYuan).toBe(6000 + 203 * 50);
  const cal = J(g, 'GAME.mut.hrV249.holdCalibration({ forced: true, bonusPoolYuan: 100000 })');
  expect(cal.ok).toBe(true);
  const rec = cal.calibration;
  expect(rec.participants).toBe(203);
  expect(rec.costYuan).toBe(16150);
  expect(rec.bonusPaidYuan).toBeGreaterThan(0);
  expect(rec.bonusPaidYuan).toBeLessThanOrEqual(100000);
  expect(rec.bonusDueYuan).toBeGreaterThan(rec.bonusPaidYuan); // 池子不够等比缩
  expect(cash(g)).toBe(5000000 - rec.costYuan - rec.bonusPaidYuan);
  expect(rec.changedCount).toBeGreaterThan(100);
  expect(ev(g, 'GAME.state.employees.list.reduce(function (n, e) { return n + e.perf; }, 0)')).not.toBe(perfSum0);
  // 每个人都定了档，晋升资格与校准后分数一致
  expect(ev(g, 'GAME.state.employees.list.every(function (e) { return !!e.calibGrade; })')).toBe(true);
  expect(ev(g, 'GAME.state.employees.list.every(function (e) { return e.promoteReady === (e.perf >= 85 && e.level !== "总监"); })')).toBe(true);
  expect(rec.eligible.length).toBe(ev(g, 'GAME.state.employees.list.filter(function (e) { return e.promoteReady; }).length'));
  // 各部门分布合计等于部门人数，纪要留档可查
  for (const r of rec.deptRows) {
    const d = r.distAfter;
    expect(d.A + d.B + d.C + d.D + d.E).toBe(r.n);
  }
  expect(rec.minutes).toContain('绩效校准会');
  expect(ov(g).calibration.last.id).toBe(rec.id);
  expect(ov(g).calibration.canHold).toBe(false);
  // 冷却期内再开拦下，不扣钱
  const cashMid = cash(g);
  expect(J(g, 'GAME.mut.hrV249.holdCalibration({})').ok).toBe(false);
  expect(cash(g)).toBe(cashMid);
  // 隔满 75 天可再开（不强制、不设奖金池：只扣会议费）
  advance(g, 75);
  const cal2 = J(g, 'GAME.mut.hrV249.holdCalibration({})');
  expect(cal2.ok).toBe(true);
  expect(cal2.calibration.forced).toBe(false);
  expect(cal2.calibration.bonusPaidYuan).toBe(0);
  expect(cash(g)).toBe(cashMid - cal2.calibration.costYuan);
  expect(ov(g).calibration.history.length).toBe(2);
  // 现金不够开不了会，不改分
  const g2 = fresh(10000);
  ev(g2, 'seedTalent();');
  const perf0 = ev(g2, 'GAME.state.employees.list[0].perf');
  expect(J(g2, 'GAME.mut.hrV249.holdCalibration({})').ok).toBe(false);
  expect(cash(g2)).toBe(10000);
  expect(ev(g2, 'GAME.state.employees.list[0].perf')).toBe(perf0);
});

test('关键人才保留：识别有据、签包降风险、分期与竞业真付、逾期补付、兑现完成', () => {
  const g = fresh(5000000);
  ev(g, 'seedTalent();');
  const key = J(g, 'GAME.sel.hrV249KeyTalent(10)');
  expect(key.length).toBe(10);
  expect(key[0].score).toBeGreaterThanOrEqual(key[9].score);
  for (const k of key) {
    expect(k.reasons.length).toBeGreaterThan(0);
    expect(k.leaveRiskPct).toBeGreaterThanOrEqual(2);
    expect(k.hasPlan).toBe(false);
  }
  const target = key[0];
  const ability0 = ev(g, `GAME.state.employees.list.find(function (e) { return e.id === ${target.empId}; }).ability`);
  const ret = J(g, `GAME.mut.hrV249.createRetention(${target.empId}, { months: 12, bonusYuan: 30000, nonCompeteYuan: 12000 })`);
  expect(ret.ok).toBe(true);
  const plan = ret.plan;
  expect(plan.tranches.map(t => t.yuan)).toEqual([10000, 10000, 10000]);
  expect(plan.nonCompeteMonthlyYuan).toBe(1000);
  expect(plan.committedYuan).toBe(42000);
  expect(plan.leaveRiskAfterPct).toBeLessThan(plan.leaveRiskBeforePct);
  expect(cash(g)).toBe(5000000 - 10000); // 发展承诺培训名额当场付
  expect(ev(g, `GAME.state.employees.list.find(function (e) { return e.id === ${target.empId}; }).ability`)).toBe(Math.min(98, ability0 + 2));
  // 重复签拦下
  expect(J(g, `GAME.mut.hrV249.createRetention(${target.empId}, {})`).ok).toBe(false);
  expect(cash(g)).toBe(5000000 - 10000);
  // 120 天：第一期留任奖金 + 4 个月竞业补偿真付；tick 幂等
  advance(g, 120);
  let o = ov(g);
  let p = o.retention.find(x => x.id === plan.id);
  expect(p.tranches[0].paid).toBe(true);
  expect(p.paidBonusYuan).toBe(10000);
  expect(p.nonCompetePaidMonths).toBe(4);
  expect(p.nonCompetePaidYuan).toBe(4000);
  expect(cash(g)).toBe(5000000 - 10000 - 14000);
  ev(g, 'hrV249Tick(); hrV249Tick();');
  expect(cash(g)).toBe(5000000 - 24000);
  // 现金抽干：第二期逾期不付、记逾期；现金回来自动补付
  ev(g, 'GAME.state.money.cash = 0;');
  advance(g, 120);
  o = ov(g);
  p = o.retention.find(x => x.id === plan.id);
  expect(p.tranches[1].paid).toBe(false);
  expect(p.tranches[1].overdue).toBe(true);
  expect(o.notices.some(n => n.text.includes('逾期'))).toBe(true);
  ev(g, 'GAME.state.money.cash = 1000000; hrV249Tick();');
  o = ov(g);
  p = o.retention.find(x => x.id === plan.id);
  expect(p.tranches[1].paid).toBe(true);
  expect(p.paidBonusYuan).toBe(20000);
  // 待满 12 个月：全部兑现完成，账目对齐
  advance(g, 200);
  o = ov(g);
  p = o.retention.find(x => x.id === plan.id);
  expect(p.status).toBe('已兑现完成');
  expect(p.paidBonusYuan).toBe(30000);
  expect(p.nonCompetePaidYuan).toBe(12000);
  expect(o.stats.retentionPaidYuan).toBe(10000 + 30000 + 12000);
});

test('保留包违约与串档：提前离职退一半已兑现，同号不同名暂停付款', () => {
  const g = fresh(5000000);
  ev(g, 'seedTalent();');
  const key = J(g, 'GAME.sel.hrV249KeyTalent(3)');
  const ret = J(g, `GAME.mut.hrV249.createRetention(${key[0].empId}, { months: 12, bonusYuan: 30000, nonCompeteYuan: 0 })`);
  expect(ret.ok).toBe(true);
  advance(g, 120); // 第一期 10000 已兑现
  expect(ov(g).retention[0].paidBonusYuan).toBe(10000);
  const cashBefore = cash(g);
  ev(g, `GAME.state.employees.list = GAME.state.employees.list.filter(function (e) { return e.id !== ${key[0].empId}; }); hrV249Tick();`);
  const o = ov(g);
  expect(o.retention[0].status).toBe('已离职违约');
  expect(o.retention[0].breachClawbackYuan).toBe(5000);
  expect(cash(g)).toBe(cashBefore + 5000); // 退还真进公司现金
  expect(o.stats.breachClawbackYuan).toBe(5000);
  // 串档：名册同号不同名，暂停付款、不动钱
  const g2 = fresh(5000000);
  ev(g2, 'seedTalent();');
  const key2 = J(g2, 'GAME.sel.hrV249KeyTalent(3)');
  J(g2, `GAME.mut.hrV249.createRetention(${key2[0].empId}, { months: 12, bonusYuan: 30000, nonCompeteYuan: 0 })`);
  ev(g2, `GAME.state.employees.list.find(function (e) { return e.id === ${key2[0].empId}; }).name = '另一个人';`);
  const cash2 = cash(g2);
  advance(g2, 200);
  const o2 = ov(g2);
  expect(o2.retention[0].status).toBe('已暂停核对');
  expect(o2.retention[0].paidBonusYuan).toBe(0);
  expect(cash(g2)).toBe(cash2);
});

test('对手挖角：开启后找上门，跟涨留人真涨薪；放人走真除名收编制', () => {
  function untilPoach(g) {
    for (let i = 0; i < 80; i++) {
      advance(g, 7);
      const pending = ov(g).poachPending;
      if (pending.length) return pending[0];
    }
    return null;
  }
  const g = fresh(5000000);
  ev(g, 'seedTalent();');
  J(g, 'GAME.mut.hrV249.adoptBands()'); // 玩家开启人力深化后对手才盯上
  const p = untilPoach(g);
  expect(p).not.toBeNull();
  expect(p.offerSalaryYuan).toBeGreaterThan(p.salaryYuan);
  const cashBefore = cash(g);
  const r = J(g, `GAME.mut.hrV249.respondPoach('${p.id}', 'match')`);
  expect(r.ok).toBe(true);
  expect(r.kept).toBe(true);
  expect(cash(g)).toBe(cashBefore - (p.offerSalaryYuan - p.salaryYuan));
  expect(ev(g, `GAME.state.employees.list.find(function (e) { return e.id === ${p.empId}; }).salary`)).toBe(p.offerSalaryYuan);
  // 同一场挖角不重复处理、不重复扣钱
  expect(J(g, `GAME.mut.hrV249.respondPoach('${p.id}', 'match')`).ok).toBe(false);
  expect(cash(g)).toBe(cashBefore - (p.offerSalaryYuan - p.salaryYuan));
  // 放人走：名册除名、部门编制收回
  const g2 = fresh(5000000);
  ev(g2, 'seedTalent();');
  J(g2, 'GAME.mut.hrV249.adoptBands()');
  const p2 = untilPoach(g2);
  expect(p2).not.toBeNull();
  const hc0 = ev(g2, `deptById('${p2.dept}').hc`);
  const n0 = ev(g2, 'GAME.state.employees.list.length');
  const r2 = J(g2, `GAME.mut.hrV249.respondPoach('${p2.id}', 'letGo')`);
  expect(r2.ok).toBe(true);
  expect(r2.kept).toBe(false);
  expect(ev(g2, 'GAME.state.employees.list.length')).toBe(n0 - 1);
  expect(ev(g2, `GAME.state.employees.list.some(function (e) { return e.id === ${p2.empId}; })`)).toBe(false);
  expect(ev(g2, `deptById('${p2.dept}').hc`)).toBe(hc0 - 1);
});

test('旧档补齐与界面：残缺状态自愈，卡片有入口无架构文案', () => {
  const g = fresh(1000000);
  ev(g, `seedTalent();
    GAME.state.employees.hrV249 = { bands: { '高级': { min: 9, mid: 1, max: 2 } }, retention: 'x', poach: null, stats: { calibHeld: 'y' } };`);
  const o = ov(g);
  expect(o.bands.adopted).toBe(false); // 坏带宽被清掉，回落建议带宽
  expect(o.retention.length).toBe(0);
  expect(o.stats.calibHeld).toBe(0);
  expect(cash(g)).toBe(1000000);
  // 存档往返：采用带宽+签保留包后状态可 JSON 往返不丢
  J(g, 'GAME.mut.hrV249.adoptBands()');
  const key = J(g, 'GAME.sel.hrV249KeyTalent(1)');
  J(g, `GAME.mut.hrV249.createRetention(${key[0].empId}, {})`);
  const round = J(g, 'GAME.state.employees.hrV249');
  expect(Object.keys(round.bands).length).toBe(9);
  expect(Object.keys(round.retention).length).toBe(1);
  const html = ev(g, 'EMP3UI.hrV249HTML()');
  expect(html).toContain('薪酬带宽');
  expect(html).toContain('绩效校准会');
  expect(html).toContain('关键人才保留');
  expect(html).toContain('data-hr-act="adjustSuggested"');
  expect(html).toContain('data-hr-act="calibrate"');
  for (const banned of ['状态机', '模型口径', '内部模型', '决策引擎', '规则引擎', '指挥中心', '工作台皮肤', 'LLM', 'GOAP', '三层架构']) {
    expect(html).not.toContain(banned);
  }
});
