/* twin v2.65 · 代行经营影响 + 观察期代行限制 + 顾问会议精力口径：
 * 退居二线代行经单一出口真影响各店来客（路子与本事定方向大小、
 * 封顶 ±2%，sim 来客合并处只乘这一截），亲政/没代行/暂停代行
 * 恒 1，代行日志明示这周影响多少。定级预警/观察期间可定代行
 * 限制档（照常/只代行小事/暂停代行，默认照常零变化），限制生
 * 效时日志明示跳过原因，预警解除/观察期满自动失效。顾问会议
 * 耗 3 点精力当天跌下去、每 3 天养回 1 点约 9 天养满，没养满
 * 前精力养不到退居二线底线。默认开局零变化，费用只扣个人账。 */
import { test, expect } from 'vitest';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ev } from './harness.js';
import { createGameWithNewMods } from './newmods-harness.js';

const SANDBOX = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');

function fresh(companyCash = 1000000) {
  const g = createGameWithNewMods();
  runInContext(fs.readFileSync(path.join(SANDBOX, 'founder/founder.js'), 'utf8'), g, { filename: 'founder/founder.js' });
  runInContext(fs.readFileSync(path.join(SANDBOX, 'founder/founder2.js'), 'utf8'), g, { filename: 'founder/founder2.js' });
  runInContext(fs.readFileSync(path.join(SANDBOX, 'founder/founder-ui.js'), 'utf8'), g, { filename: 'founder/founder-ui.js' });
  ev(g, `GAME.state.money.cash = ${companyCash};`);
  return g;
}
const J = (g, code) => JSON.parse(ev(g, `JSON.stringify(${code})`));
const cash = g => ev(g, 'GAME.state.money.cash');
const bank = g => J(g, 'fdrOverview()').bankYuan;
const succ = g => J(g, 'fdr2SuccessionOverview()');
const day = g => ev(g, 'GAME.state.time.day');
const setDay = (g, d) => ev(g, `GAME.state.time.day = ${d};`);
const factor = g => ev(g, 'fdr2DelegatedOpsFactor()');

function seedCandidate(g, opts = {}) {
  const rotations = opts.rotations || [];
  const assessments = opts.assessments === undefined
    ? [{ day: 120, score: 88, grade: '可接班' }] : opts.assessments;
  ev(g, `GAME.state.founderLife = {
    seq: 0, assets: [], debts: [], ledger: [], related: [], relatedWarnings: [],
    taxHist: [], bonusYears: {}, reputationHit: 0, lastTickDay: null, lastMonthlyKey: '',
    legacy: { will: null, gifts: [], trust: null, familyEquityPct: 0,
      succession: {
        plan: { startedDay: 100, planB: null, candidates: [
          { id: 'child-1', kind: 'child', refId: 'child-1', name: '小满', enrolledDay: 100,
            rotations: ${JSON.stringify(rotations)},
            assessments: ${JSON.stringify(assessments)},
            grade: '可接班', lastAssessDay: 120 } ] },
        charterExec: [], charterReviews: [], allocTarget: null, rebalanceHist: [],
        pilots: [], boardEvals: [], familyMeetings: [] ${opts.extraSucc || ''} } }
  };`);
  if (opts.ability !== undefined || opts.horizon !== undefined) {
    ev(g, `var v = _fdr2Ensure(); v.life.members.forEach(function (m) {
      if (m.id === "child-1") {
        ${opts.ability !== undefined ? `m.ability = ${opts.ability};` : ''}
        ${opts.horizon !== undefined ? `m.horizon = ${opts.horizon};` : ''}
      } });`);
  }
}
function appointBackstage(g) {
  const r = J(g, 'fdr2AppointSuccessor("child-1", "vice-chair")');
  expect(r.ok).toBe(true);
  setDay(g, r.effectiveDay);
  expect(succ(g).appointment.status).toBe('在任');
  expect(J(g, 'fdr2SetFounderBackstage(true)').ok).toBe(true);
  return r;
}
const setGrade = (g, grade) =>
  ev(g, `GAME.state.founderLife.legacy.succession.plan.candidates[0].grade = ${JSON.stringify(grade)};`);
const ability = g =>
  ev(g, '_fdr2Peek().life.members.filter(function (m) { return m.id === "child-1"; })[0].ability');

test('默认开局零变化：没代行系数恒 1，没预警定不了限制，不落键不动账', () => {
  const g = fresh();
  expect(factor(g)).toBe(1);
  expect(ev(g, 'GAME.sel.fdrDelegatedOpsFactor()')).toBe(1);
  const o = succ(g);
  expect(o.backstage).toMatchObject({ on: false, delegateLimit: 'normal', opsFactor: 1, opsDelta: 0, opsNote: null });
  expect(J(g, 'GAME.mut.founder.setDelegateLimit("paused")').ok).toBe(false);
  expect(J(g, 'fdr2SetDelegateLimit("乱写")').ok).toBe(false);
  expect(ev(g, 'GAME.state.founderLife')).toBeUndefined();
  expect(cash(g)).toBe(1000000);
  expect(bank(g)).toBe(1500000);
  // 亲政（有人在任但没退居二线）同样恒 1
  seedCandidate(g, { ability: 85, horizon: 80, assessments: [{ day: 120, score: 92, grade: '可接班' }] });
  const r = J(g, 'fdr2AppointSuccessor("child-1", "vice-chair")');
  setDay(g, r.effectiveDay);
  expect(succ(g).appointment.status).toBe('在任');
  expect(factor(g)).toBe(1);
  expect(succ(g).backstage.opsNote).toBeNull();
});

test('代行影响由路子与本事定方向大小，封顶 ±2%，日志明示这周多少', () => {
  // 纯算式：封顶、只代行小事减半、暂停为零
  const g0 = fresh();
  expect(ev(g0, '_fdr2DelegatedOpsDelta("enterprising", 100, "normal")')).toBe(0.02);
  expect(ev(g0, '_fdr2DelegatedOpsDelta("enterprising", 0, "normal")')).toBe(-0.02);
  expect(ev(g0, '_fdr2DelegatedOpsDelta("pragmatic", 85, "small")')).toBe(0.009);
  expect(ev(g0, '_fdr2DelegatedOpsDelta("pragmatic", 85, "paused")')).toBe(0);
  // 务实、本事 52：略拖后腿，来客约少 0.2%
  const g = fresh();
  seedCandidate(g);
  appointBackstage(g);
  expect(succ(g).successorStyle.name).toBe('务实');
  expect(factor(g)).toBeCloseTo(0.9982, 4);
  expect(succ(g).backstage.opsNote).toContain('各店来客约少 0.2%');
  setDay(g, day(g) + 7);
  const o = succ(g);
  expect(o.backstageLog).toHaveLength(1);
  expect(o.backstageLog[0].opsDelta).toBeLessThan(0);
  expect(Math.abs(o.backstageLog[0].opsDelta)).toBeLessThanOrEqual(0.02);
  expect(o.backstageLog[0].impact).toContain('各店来客约少');
  expect(o.backstageLog[0]).toMatchObject({ delegateLimit: 'normal', skipped: false });
  expect(cash(g)).toBe(1000000); // 系数不是扣款，公司现金不动
  // 进取、本事 85 见识 80：顶到封顶 +2%
  const g2 = fresh();
  seedCandidate(g2, { ability: 85, horizon: 80, assessments: [{ day: 120, score: 92, grade: '可接班' }] });
  appointBackstage(g2);
  expect(succ(g2).successorStyle.name).toBe('进取');
  expect(factor(g2)).toBe(1.02);
  // 进取但本事只有 30：跌得也多，顶到 -2% 封顶
  const g3 = fresh();
  seedCandidate(g3, { ability: 30, horizon: 80, assessments: [{ day: 120, score: 92, grade: '可接班' }] });
  appointBackstage(g3);
  expect(factor(g3)).toBe(0.98);
  // 稳健、本事 85：守得住涨得慢，+1.1%
  const g4 = fresh();
  seedCandidate(g4, { ability: 85, rotations: [
    { stageId: 'finance', startDay: 100, dueDay: 190, status: '已结业', score: 90 },
    { stageId: 'supply', startDay: 190, dueDay: 280, status: '已结业', score: 88 },
  ] });
  appointBackstage(g4);
  expect(succ(g4).successorStyle.name).toBe('稳健');
  expect(factor(g4)).toBeCloseTo(1.011, 4);
});

test('sim 来客合并处只乘这一截：代行来客真变，暂停代行回到原样', () => {
  const g = fresh();
  runInContext(fs.readFileSync(path.join(SANDBOX, 'sim.js'), 'utf8'), g, { filename: 'sim.js' });
  seedCandidate(g, { ability: 85, horizon: 80, assessments: [{ day: 120, score: 92, grade: '可接班' }] });
  const r = J(g, 'fdr2AppointSuccessor("child-1", "vice-chair")');
  setDay(g, r.effectiveDay);
  succ(g);
  const traffic = () => ev(g, 'SIM.expectedTraffic({ id: 1, seats: 200, health: 80 }, GAME.state.time.day)');
  const base = traffic(); // 亲政
  expect(base).toBeGreaterThan(0);
  J(g, 'fdr2SetFounderBackstage(true)');
  expect(factor(g)).toBe(1.02);
  const delegated = traffic();
  expect(Math.abs(delegated - base * 1.02)).toBeLessThanOrEqual(1);
  expect(delegated).toBeGreaterThan(base);
  // 预警后暂停代行：来客回到亲政原样
  setGrade(g, '接班梯队');
  expect(succ(g).appointmentAlert.status).toBe('待处置');
  expect(J(g, 'fdr2SetDelegateLimit("paused")').ok).toBe(true);
  expect(factor(g)).toBe(1);
  expect(traffic()).toBe(base);
  expect(cash(g)).toBe(1000000);
});

test('限制档：默认照常零变化，只代行小事减半并只做小事，暂停跳过留档', () => {
  const g = fresh();
  seedCandidate(g, { ability: 85 }); // 务实，照常 +1.8%
  appointBackstage(g);
  const bankBefore = bank(g);
  expect(factor(g)).toBeCloseTo(1.018, 4);
  setGrade(g, '接班梯队');
  let o = succ(g);
  expect(o.appointmentAlert).toMatchObject({ status: '待处置', delegateLimit: 'normal', delegateLimitName: '照常代行' });
  expect(factor(g)).toBeCloseTo(1.018, 4); // 预警本身不动代行，默认照常
  // 只代行小事：浮动减半，这周只做小事，日志明示
  const small = J(g, 'GAME.mut.founder.setDelegateLimit("small")');
  expect(small).toMatchObject({ ok: true, delegateLimit: 'small', feeYuan: 0 });
  expect(factor(g)).toBeCloseTo(1.009, 4);
  expect(J(g, 'fdr2SetDelegateLimit("small")').ok).toBe(false); // 重复定拒绝
  setDay(g, day(g) + 7);
  o = succ(g);
  expect(o.backstageLog).toHaveLength(1);
  expect(['盯午市出餐速度', '亲自回访投诉的客人']).toContain(o.backstageLog[0].title);
  expect(o.backstageLog[0].impact).toContain('只代行小事');
  expect(o.backstageLog[0].impact).toContain('各店来客约多 0.9%');
  expect(o.backstageLog[0]).toMatchObject({ delegateLimit: 'small', skipped: false });
  // 暂停代行：系数回 1，这周跳过留档明示，本事不长
  expect(J(g, 'fdr2SetDelegateLimit("paused")').ok).toBe(true);
  expect(factor(g)).toBe(1);
  expect(succ(g).backstage.opsNote).toContain('代行暂停着');
  const abBefore = ability(g);
  setDay(g, day(g) + 7);
  o = succ(g);
  expect(o.backstageLog).toHaveLength(2);
  expect(o.backstageLog[1]).toMatchObject({ skipped: true, abilityGain: 0, opsDelta: 0, delegateLimit: 'paused' });
  expect(o.backstageLog[1].detail).toContain('暂停代行');
  expect(o.backstageLog[1].impact).toContain('各店来客不受代行影响');
  expect(ability(g)).toBe(abBefore);
  // 恢复照常：下周照旧代行
  expect(J(g, 'fdr2SetDelegateLimit("normal")').ok).toBe(true);
  expect(factor(g)).toBeGreaterThan(1);
  setDay(g, day(g) + 7);
  o = succ(g);
  expect(o.backstageLog).toHaveLength(3);
  expect(o.backstageLog[2].skipped).toBe(false);
  expect(bank(g)).toBe(bankBefore); // 定限制不收费
  expect(cash(g)).toBe(1000000);
});

test('限制自动失效：观察期满回照常并明示，预警解除限制随之解除', () => {
  const g = fresh();
  seedCandidate(g, { ability: 85 });
  appointBackstage(g);
  setGrade(g, '接班梯队');
  succ(g);
  expect(J(g, 'fdr2ResolveAppointmentAlert("observe")').ok).toBe(true);
  expect(J(g, 'fdr2SetDelegateLimit("paused")').ok).toBe(true);
  expect(factor(g)).toBe(1);
  const until = succ(g).appointmentAlert.observeUntilDay;
  setDay(g, until + 1);
  let o = succ(g);
  expect(o.appointmentAlert).toMatchObject({ status: '待处置', delegateLimit: 'normal' });
  expect(o.appointmentAlert.note).toContain('代行限制已自动失效');
  expect(factor(g)).toBeGreaterThan(1); // 恢复照常代行
  // 再定限制，定级回到门槛：预警解除，限制随之解除并留档明示
  expect(J(g, 'fdr2SetDelegateLimit("small")').ok).toBe(true);
  setGrade(g, '可接班');
  o = succ(g);
  expect(o.appointmentAlert).toBeNull();
  expect(o.backstage.delegateLimit).toBe('normal');
  const clearHist = o.appointmentHist.filter(e => e.action === '预警解除');
  expect(clearHist[clearHist.length - 1].note).toContain('代行限制也随之解除');
  expect(J(g, 'fdr2SetDelegateLimit("paused")').ok).toBe(false); // 没预警定不了
  expect(cash(g)).toBe(1000000);
});

test('顾问会议精力口径：当天跌破底线，每 3 天养回 1 点，约 9 天养满', () => {
  const g = fresh();
  seedCandidate(g);
  appointBackstage(g);
  const bankBefore = bank(g);
  ev(g, 'var v = _fdr2Ensure(); v.life.energy = 70; v.life.lastTickDay = GAME.state.time.day;');
  const meetDay = day(g);
  const r = J(g, 'fdr2HoldAdvisorMeeting()');
  expect(r).toMatchObject({ ok: true, feeYuan: 8000, energyCost: 3, energyBefore: 70, energyAfter: 67, energyRecoverDays: 9 });
  expect(r.note).toContain('每 3 天养回 1 点');
  expect(r.note).toContain('养不到退居二线的底线 70');
  expect(bank(g)).toBe(bankBefore - 8000);
  expect(cash(g)).toBe(1000000);
  const energy = () => ev(g, '_fdr2Peek().life.energy');
  // 次日底线不会把消耗吞掉：还停在 67
  J(g, `fdr2Tick(${meetDay + 1})`);
  expect(energy()).toBe(67);
  J(g, `fdr2Tick(${meetDay + 2})`);
  expect(energy()).toBe(67);
  J(g, `fdr2Tick(${meetDay + 3})`);
  expect(energy()).toBe(68);
  J(g, `fdr2Tick(${meetDay + 6})`);
  expect(energy()).toBe(69);
  J(g, `fdr2Tick(${meetDay + 9})`);
  expect(energy()).toBe(70); // 养满，底线照旧
  setDay(g, meetDay + 9);
  expect(succ(g).advisor).toMatchObject({ energyCost: 3, energyRecoverDays: 9, energyRemaining: 0 });
  // 精力在底线之上：开会照样真跌，往后照旧往底线回落，不被这笔账多拖
  const g2 = fresh();
  seedCandidate(g2);
  appointBackstage(g2);
  ev(g2, 'var v = _fdr2Ensure(); v.life.energy = 90; v.life.lastTickDay = GAME.state.time.day;');
  const d2 = day(g2);
  expect(J(g2, 'fdr2HoldAdvisorMeeting()')).toMatchObject({ energyBefore: 90, energyAfter: 87 });
  J(g2, `fdr2Tick(${d2 + 1})`);
  expect(ev(g2, '_fdr2Peek().life.energy')).toBe(86);
  // 精力本就低于底线：开会再跌，养回不被堵死，只是养不到底线
  const g3 = fresh();
  seedCandidate(g3);
  appointBackstage(g3);
  ev(g3, 'var v = _fdr2Ensure(); v.life.energy = 60; v.life.lastTickDay = GAME.state.time.day;');
  const d3 = day(g3);
  expect(J(g3, 'fdr2HoldAdvisorMeeting()')).toMatchObject({ energyBefore: 60, energyAfter: 57 });
  J(g3, `fdr2Tick(${d3 + 1})`);
  expect(ev(g3, '_fdr2Peek().life.energy')).toBe(58);
});

test('旧档可读防串档：无限制档补照常、旧日志不编影响，真账往返保留', () => {
  const g = fresh();
  seedCandidate(g, { extraSucc: `, appointment: { candidateId: 'child-1', candidateName: '小满', kind: 'child',
      roleId: 'vice-chair', roleName: '副董事长', status: '在任', appointedDay: 150,
      effectiveDay: 164, completedDay: 164, ceremonyFeeYuan: 80000, ceremonyDays: 14 },
    appointmentHist: [], backstage: { on: true, sinceDay: 165 }, lastRevokeDay: null,
    appointmentAlert: { day: 170, candidateId: 'child-1', candidateName: '小满', gradeBefore: '可接班',
      gradeAfter: '接班梯队', status: '观察期', observeUntilDay: 260, note: '观察中' },
    backstageLog: [{ day: 172, candidateId: 'child-1', candidateName: '小满', styleId: 'pragmatic',
      styleName: '务实', title: '盯午市出餐速度', detail: '去后厨看', impact: '出餐快了', abilityGain: 0.25 }]` });
  setGrade(g, '接班梯队');
  let o = succ(g);
  expect(o.appointmentAlert).toMatchObject({ status: '观察期', delegateLimit: 'normal' });
  expect(o.backstageLog[0].opsDelta).toBeNull();
  expect(o.backstageLog[0].skipped).toBe(false);
  // 写坏的限制档回照常，不串档
  ev(g, 'GAME.state.founderLife.legacy.succession.appointmentAlert.delegateLimit = "乱写";');
  expect(succ(g).appointmentAlert.delegateLimit).toBe('normal');
  // 真账往返：限制档与日志影响序列化后原样回来
  expect(J(g, 'fdr2SetDelegateLimit("small")').ok).toBe(true);
  const saved = ev(g, 'JSON.stringify(GAME.state.founderLife)');
  const g2 = fresh();
  ev(g2, `GAME.state.founderLife = ${saved};`);
  o = succ(g2);
  expect(o.appointmentAlert.delegateLimit).toBe('small');
  expect(o.backstage.delegateLimit).toBe('small');
  expect(cash(g2)).toBe(1000000);
});

test('界面文案只写游戏世界的事：三档入口、来客影响、精力养回都明示', () => {
  const g = fresh();
  seedCandidate(g, { ability: 85 });
  appointBackstage(g);
  setDay(g, day(g) + 7);
  setGrade(g, '接班梯队');
  const html = ev(g, 'fdr2SuccessionHTML()');
  expect(html).toContain('data-fdr-act="succ-delegate-limit"');
  expect(html).toContain('照常代行');
  expect(html).toContain('只代行小事');
  expect(html).toContain('暂停代行');
  expect(html).toContain('各店来客约多');
  expect(html).toContain('每 3 天养回 1 点');
  expect(html).not.toMatch(/状态机|决策引擎|规则引擎|模型口径|工作台皮肤|LLM|GOAP|单一出口|懒结算|防串档|系数|封顶/);
});
