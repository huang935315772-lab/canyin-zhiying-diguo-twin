/* v3.06 B 组（系统+因果）两件事：
 * ① 总部办公环境 → 总部员工满意度：防御式读总部装修的只读
 *    派生（没应用/不在场/坏读数恒中性、开局零变化），系数
 *    封顶 0.96–1.06 换算成满意度落点 −4..+6 分，只进每日
 *    满意度落点一处，部门效率与离职意愿顺着满意度走。
 * ② 人力资源轮动：试用期三个月转正（绩效过线、提前转正、
 *    延长观察一次、转正涨薪 5%）、劳动合同三年一签到期前
 *    两个月续签、连签两次后无固定期限；老花名册按入职日
 *    推算只看不写，拒绝零副作用，坏数据清洗。 */
import { test, expect } from 'vitest';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createGame, ev } from './harness.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const J = (g, code) => JSON.parse(ev(g, `JSON.stringify(${code})`));
const ARCH_WORDS = /状态机|决策引擎|规则引擎|模型口径|内部模型|工作台皮肤|指挥中心|LLM|GOAP|模块|接口|数据库|缓存|渲染|组件|引擎|算法|系数|因子/;

function stubReport(g, rep) {
  ev(g, `hqDecorReport = function () { return ${JSON.stringify(rep)}; }`);
}
function avgSatAfterTick(g) {
  ev(g, 'lifeDayTick()');
  return ev(g, `EMP.reduce((n, e) => n + e.satisfaction, 0) / EMP.length`);
}

test('总部没重新布置/派生不在场：满意度一分不动，开局零变化', () => {
  const g = createGame();
  expect(typeof ev(g, 'typeof hqDecorReport')).toBe('string');
  const v = J(g, 'hqOfficeSatView()');
  expect(v).toMatchObject({ applied: false, factor: 1, adj: 0 });
  expect(v.text).toContain('开局的样子');
  expect(v.text).not.toMatch(ARCH_WORDS);
  // 查看不落任何新键
  expect(ev(g, `'hqDecor' in GAME.state`)).toBe(false);
});

test('坏读数与越界读数清洗：坏的回中性，越界钳到封顶', () => {
  const g = createGame();
  for (const rep of [
    null, '气派', [], { applied: true }, { applied: true, factor: 'x' },
    { applied: true, factor: NaN }, { applied: false, factor: 1.06 },
  ]) {
    stubReport(g, rep);
    expect(J(g, 'hqOfficeSatView()').adj).toBe(0);
  }
  ev(g, `hqDecorReport = function () { throw new Error('x'); }`);
  expect(J(g, 'hqOfficeSatView()').adj).toBe(0);
  stubReport(g, { applied: true, factor: 9, grade: '气派舒适' });
  expect(J(g, 'hqOfficeSatView()')).toMatchObject({ factor: 1.06, adj: 6 });
  stubReport(g, { applied: true, factor: 0.1, grade: '拥挤局促' });
  expect(J(g, 'hqOfficeSatView()')).toMatchObject({ factor: 0.96, adj: -4 });
  stubReport(g, { applied: true, factor: 1.035, grade: '宽敞顺手' });
  const v = J(g, 'hqOfficeSatView()');
  expect(v.adj).toBe(3.5);
  expect(v.text).toContain('宽敞顺手');
  expect(v.text).toContain('3.5');
  expect(v.text).not.toMatch(ARCH_WORDS);
});

test('真咬合：总部摆得好，次日总部员工平均满意度真高一截；摆得挤则低', () => {
  const base = avgSatAfterTick(createGame());
  const good = createGame();
  stubReport(good, { applied: true, factor: 1.06, grade: '气派舒适' });
  const bad = createGame();
  stubReport(bad, { applied: true, factor: 0.96, grade: '拥挤局促' });
  // 落点 +6 分、每日向落点靠三成，平均约高 1.8 分（取整后仍明显）
  expect(avgSatAfterTick(good)).toBeGreaterThan(base + 1);
  expect(avgSatAfterTick(bad)).toBeLessThan(base - 0.5);
});

test('与总部装修真派生对接：没应用恒中性，摆空了满意度落点真扣分', () => {
  const g = createGame();
  runInContext(fs.readFileSync(path.join(SB, 'storeops', 'decor3d.js'), 'utf8'),
    g, { filename: 'decor3d.js' });
  expect(J(g, 'hqOfficeSatView()')).toMatchObject({ applied: false, adj: 0 });
  const cash0 = ev(g, 'GAME.state.money.cash');
  const r = J(g, 'hqDecorApply([])');
  expect(r.ok).toBe(true);
  expect(ev(g, 'GAME.state.money.cash')).toBe(cash0); // 摆便宜了不退钱
  const v = J(g, 'hqOfficeSatView()');
  expect(v.applied).toBe(true);
  expect(v.adj).toBeLessThan(0);
  expect(v.adj).toBeGreaterThanOrEqual(-4);
  expect(v.text).toContain('满意度');
  expect(v.text).not.toMatch(ARCH_WORDS);
});

/* ---------- 人力资源：试用期转正与劳动合同 ---------- */

function seedEmp(g, over) {
  ev(g, 'seedTalent()');
  const e = Object.assign({
    id: 99001, name: '测试新人', dept: 'hr', pos: '招聘经理', slot: '招聘经理',
    level: '经理', ability: 70, yrs: 1, salary: 10000, workload: 85,
    perf: 80, skills: [], risk: '低', potential: '中',
    joinDay: ev(g, 'gDay') - 100, status: '试用期', succ: '',
    satisfaction: 70,
  }, over || {});
  g.__e = e;
  ev(g, 'EMP.push(__e)');
  return e;
}
const snapEmp = g => J(g, `EMP.filter(e => e.id >= 99001)
  .map(e => ({ id: e.id, status: e.status, salary: e.salary,
    satisfaction: e.satisfaction, probationDueDay: e.probationDueDay || null,
    probationExtended: !!e.probationExtended,
    contractEndDay: e.contractEndDay || null,
    contractTermCount: e.contractTermCount || null,
    contractOpenEnded: !!e.contractOpenEnded }))`);

test('开局零变化：查看转正/合同名单只推算不写档，现金与花名册不动', () => {
  const g = createGame();
  ev(g, 'seedTalent()');
  const cash0 = ev(g, 'GAME.state.money.cash');
  const before = J(g, `EMP.map(e => [e.id, e.status, e.salary,
    e.probationDueDay || null, e.contractEndDay || null])`);
  const info = J(g, 'hrContractInfo()');
  expect(info.ok).toBe(true);
  expect(info.staff).toBe(before.length);
  expect(info.vacancy).toBeGreaterThanOrEqual(0);
  const html = ev(g, 'hrContractHTML()');
  expect(html).toContain('试用期转正与劳动合同');
  expect(html).not.toMatch(ARCH_WORDS);
  expect(J(g, `EMP.map(e => [e.id, e.status, e.salary,
    e.probationDueDay || null, e.contractEndDay || null])`)).toEqual(before);
  expect(ev(g, 'GAME.state.money.cash')).toBe(cash0);
  // 人力资源中心「招聘与编制」不再是写死行，进的是这页真名单
  const mod = J(g, `deptById('hr').mods.find(m => m.t === '招聘与编制')`);
  expect(mod.sp).toBe('hrcontract');
});

test('转正：期满绩效过线，状态/月薪+5%/满意度真动，提拔门槛随之打开', () => {
  const g = createGame();
  seedEmp(g);
  const row = J(g, 'hrContractInfo()').probation.find(r => r.id === 99001);
  expect(row.canConfirm).toBe(true);
  expect(row.overdueDays).toBe(10); // 入职 100 天，试用期 90 天
  expect(row.raiseTo).toBe(10500);
  const r = J(g, 'hrProbationConfirm(99001)');
  expect(r.ok).toBe(true);
  expect(r.salaryAfter).toBe(10500);
  const e = snapEmp(g)[0];
  expect(e.status).toBe('在职');
  expect(e.satisfaction).toBe(74);
  // 再办一次拒绝且零副作用
  const before = snapEmp(g);
  expect(J(g, 'hrProbationConfirm(99001)').ok).toBe(false);
  expect(snapEmp(g)).toEqual(before);
});

test('提前转正要满一个月且绩效 85+；不够格拒绝零副作用', () => {
  const g = createGame();
  seedEmp(g, { joinDay: ev(g, 'gDay') - 40, perf: 90 });
  const r = J(g, 'hrProbationConfirm(99001)');
  expect(r.ok).toBe(true);
  expect(r.early).toBe(true);

  const g2 = createGame();
  seedEmp(g2, { joinDay: ev(g2, 'gDay') - 40, perf: 80 });
  const before = snapEmp(g2);
  const no = J(g2, 'hrProbationConfirm(99001)');
  expect(no.ok).toBe(false);
  expect(no.reason).toContain('提前转正');
  expect(snapEmp(g2)).toEqual(before);
});

test('绩效没过线：先延长观察一个月（只一次），延完老板拍板转正', () => {
  const g = createGame();
  seedEmp(g, { perf: 60 });
  const before = snapEmp(g);
  const no = J(g, 'hrProbationConfirm(99001)');
  expect(no.ok).toBe(false);
  expect(no.reason).toContain('延长观察');
  expect(snapEmp(g)).toEqual(before);

  const ext = J(g, 'hrProbationExtend(99001)');
  expect(ext.ok).toBe(true);
  expect(ext.dueDay).toBe(ev(g, 'gDay') + 30);
  expect(snapEmp(g)[0].satisfaction).toBe(67); // 被延长，心里堵
  // 观察期内不能再延，也不能直接转正
  expect(J(g, 'hrProbationExtend(99001)').ok).toBe(false);
  expect(J(g, 'hrProbationConfirm(99001)').ok).toBe(false);
  // 观察期满、绩效仍没过线：老板拍板可以转正
  ev(g, 'gDay += 30');
  const r = J(g, 'hrProbationConfirm(99001)');
  expect(r.ok).toBe(true);
  expect(snapEmp(g)[0].status).toBe('在职');
});

test('转正涨薪不超岗位薪资带上限，本来在带外的不降薪', () => {
  const g = createGame();
  // 招聘经理薪资带上限见 wb.js DEPT_POS；先读真带宽再设薪
  const band = J(g, `_parseBand(DEPT_POS.hr.find(p => p[0] === '招聘经理')[3])`);
  seedEmp(g, { salary: band[1] - 100 });
  const r = J(g, 'hrProbationConfirm(99001)');
  expect(r.salaryAfter).toBe(band[1]);

  const g2 = createGame();
  seedEmp(g2, { salary: band[1] + 5000 });
  const r2 = J(g2, 'hrProbationConfirm(99001)');
  expect(r2.salaryAfter).toBe(band[1] + 5000);
});

test('劳动合同：到期前两个月可续三年；还早拒绝零副作用；逾期续签从今天算', () => {
  const g = createGame();
  ev(g, 'gDay = 2000');
  const today = ev(g, 'gDay');
  seedEmp(g, { status: '在职', joinDay: today - 1000 });
  // 入职满三年到期：还剩 95 天，还早
  const before = snapEmp(g);
  const early = J(g, 'hrContractRenew(99001)');
  expect(early.ok).toBe(false);
  expect(early.reason).toContain('还早');
  expect(snapEmp(g)).toEqual(before);
  // 进续签窗口：续三年，接在原到期日后
  ev(g, 'gDay += 40');
  const r = J(g, 'hrContractRenew(99001)');
  expect(r.ok).toBe(true);
  expect(r.openEnded).toBe(false);
  expect(r.endDay).toBe(today - 1000 + 1095 + 1095);
  expect(snapEmp(g)[0].satisfaction).toBe(72);

  const g2 = createGame();
  ev(g2, 'gDay = 2000');
  const t2 = ev(g2, 'gDay');
  seedEmp(g2, { status: '在职', joinDay: t2 - 1200 }); // 已过期 105 天
  const info = J(g2, 'hrContractInfo()');
  const row = info.contractsDue.find(x => x.id === 99001);
  expect(row.overdueDays).toBe(105);
  const r2 = J(g2, 'hrContractRenew(99001)');
  expect(r2.endDay).toBe(t2 + 1095);
});

test('连签两次后第三次签无固定期限，之后不再到期、不用再续', () => {
  const g = createGame();
  ev(g, 'gDay = 2000');
  const today = ev(g, 'gDay');
  seedEmp(g, { status: '在职', joinDay: today - 2000, contractTermCount: 2,
    contractEndDay: today + 30 });
  const r = J(g, 'hrContractRenew(99001)');
  expect(r.ok).toBe(true);
  expect(r.openEnded).toBe(true);
  expect(r.endDay).toBe(null);
  const info = J(g, 'hrContractInfo()');
  expect(info.contractsDue.find(x => x.id === 99001)).toBeUndefined();
  expect(info.openEndedCount).toBeGreaterThanOrEqual(1);
  const before = snapEmp(g);
  expect(J(g, 'hrContractRenew(99001)').ok).toBe(false);
  expect(snapEmp(g)).toEqual(before);
});

test('坏数据清洗：日子/次数/绩效坏值按入职日与过线口径推算，不抛错', () => {
  const g = createGame();
  const today = ev(g, 'gDay');
  seedEmp(g, { joinDay: 'x', probationDueDay: -5, contractEndDay: 'y',
    contractTermCount: 'z', perf: '高', salary: -1, satisfaction: 'x' });
  const info = J(g, 'hrContractInfo()');
  const row = info.probation.find(r => r.id === 99001);
  expect(row.dueDay).toBe(today + 90);
  expect(row.perf).toBe(0);
  expect(row.canConfirm).toBe(false);
  expect(J(g, 'hrProbationConfirm(99001)').ok).toBe(false);
  expect(J(g, 'hrContractRenew(99001)').ok).toBe(false); // 合同还早
  expect(J(g, 'hrProbationConfirm(424242)').ok).toBe(false);
  expect(J(g, 'hrContractRenew(null)').ok).toBe(false);
});

test('新入职就记好试用期与合同到期日', () => {
  const g = createGame();
  ev(g, 'seedTalent()');
  const today = ev(g, 'gDay');
  const e = J(g, `(() => { const x = empHire('hr', '招聘经理', '新人甲', '通过招聘');
    return { status: x.status, probationDueDay: x.probationDueDay,
      contractEndDay: x.contractEndDay, contractTermCount: x.contractTermCount }; })()`);
  expect(e).toEqual({ status: '试用期', probationDueDay: today + 90,
    contractEndDay: today + 1095, contractTermCount: 1 });
});
