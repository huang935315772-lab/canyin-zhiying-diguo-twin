/* twin v2.64 · 退居二线深化 / 任命后评估联动（组 A）：
 * 接班人做事路子只从真实底子与履历看（读不到标暂无），退居二线
 * 期间每周代行一件日常事并留档、长进封顶；创始人顾问会议真花
 * 个人钱真耗精力；收购/分红/股权/大额投资退居二线也不代行，
 * 须创始人亲手拍板。任命后定级掉到「可接班」以下先预警给处置
 * 选项（观察期/撤销），不静默撤销；人离开名单自动撤销任命、
 * 退居二线随之关闭并明示原因。默认开局零变化，费用只扣个人账，
 * 公司现金一分不动；旧档懒补齐、防串档。 */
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

/* 种一位已定级「可接班」的培养候选人（孩子小满），可带轮岗/考核形状 */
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
            grade: '可接班', lastAssessDay: ${opts.lastAssessDay === undefined ? 120 : opts.lastAssessDay} } ] },
        charterExec: [], charterReviews: [], allocTarget: null, rebalanceHist: [],
        pilots: [], boardEvals: [], familyMeetings: [] ${opts.extraSucc || ''} } }
  };`);
}
function appointAndSettle(g, roleId = 'vice-chair') {
  const r = J(g, `fdr2AppointSuccessor("child-1", ${JSON.stringify(roleId)})`);
  expect(r.ok).toBe(true);
  setDay(g, r.effectiveDay);
  expect(succ(g).appointment.status).toBe('在任');
  return r;
}
const setGrade = (g, grade) =>
  ev(g, `GAME.state.founderLife.legacy.succession.plan.candidates[0].grade = ${JSON.stringify(grade)};`);

test('默认开局零变化：没任命时路子/预警/代行/顾问全空，查看与拒绝都不落键不动账', () => {
  const g = fresh();
  const o = succ(g);
  expect(o.successorStyle).toBeNull();
  expect(o.appointmentAlert).toBeNull();
  expect(o.backstageLog).toEqual([]);
  expect(o.advisor).toMatchObject({ feeYuan: 8000, canHold: false, log: [] });
  expect(o.majorMatters.items.map(m => m.label)).toEqual(['收购', '分红', '股权变动', '大额投资', '或有承诺']);
  expect(o.majorMatters.investLineYuan).toBe(500000);
  // 没退居二线：大事照旧亲政，不拦截、不代行
  const gate = J(g, 'GAME.sel.fdrBackstageMajorGate("acquire", 9000000)');
  expect(gate).toMatchObject({ ok: true, major: true, backstageOn: false, canDelegate: false, founderMustDecide: false });
  expect(J(g, 'GAME.mut.founder.holdAdvisorMeeting()').ok).toBe(false);
  expect(J(g, 'GAME.mut.founder.resolveSuccessorAppointmentAlert("observe")').ok).toBe(false);
  expect(ev(g, 'GAME.state.founderLife')).toBeUndefined();
  expect(cash(g)).toBe(1000000);
  expect(bank(g)).toBe(1500000);
  expect(ev(g, 'typeof GAME.mut.founder.resolveSuccessorAppointmentAlert')).toBe('function');
  expect(ev(g, 'typeof GAME.mut.founder.holdAdvisorMeeting')).toBe('function');
  expect(ev(g, 'typeof GAME.sel.fdrBackstageMajorGate')).toBe('function');
});

test('做事路子从真实底子与履历看：务实/稳健/进取各有依据，读不到标暂无不编', () => {
  // 本事 52、见识 40、考核 88：本事明显强过见识，偏务实
  const g = fresh();
  seedCandidate(g);
  appointAndSettle(g);
  let o = succ(g);
  expect(o.successorStyle).toMatchObject({ id: 'pragmatic', name: '务实', weeklyGain: 0.25 });
  expect(o.successorStyle.basis.join('、')).toContain('本事 52');
  expect(o.successorStyle.basis.join('、')).toContain('最近一次考核/评估 88 分');
  // 财务与供应链轮岗高分：偏稳健
  const g2 = fresh();
  seedCandidate(g2, { rotations: [
    { stageId: 'finance', startDay: 100, dueDay: 190, status: '已结业', score: 90 },
    { stageId: 'supply', startDay: 190, dueDay: 280, status: '已结业', score: 88 },
  ] });
  appointAndSettle(g2);
  o = succ(g2);
  expect(o.successorStyle).toMatchObject({ id: 'steady', name: '稳健', weeklyGain: 0.2 });
  expect(o.successorStyle.basis.join('、')).toContain('财务与供应链轮岗均分 89');
  // 见识高、考核高：偏进取，长进封顶 0.3
  const g3 = fresh();
  seedCandidate(g3, { assessments: [{ day: 120, score: 92, grade: '可接班' }] });
  ev(g3, 'var v = _fdr2Ensure(); v.life.members.forEach(function (m) { if (m.id === "child-1") { m.ability = 85; m.horizon = 80; } });');
  appointAndSettle(g3);
  o = succ(g3);
  expect(o.successorStyle).toMatchObject({ id: 'enterprising', name: '进取', weeklyGain: 0.3 });
  // 只有一句定级、没有实事可看：标暂无，依据为空，不编
  const g4 = fresh();
  seedCandidate(g4, { assessments: [], lastAssessDay: null });
  appointAndSettle(g4);
  o = succ(g4);
  expect(o.successorStyle).toMatchObject({ id: null, name: '暂无', basis: [] });
  expect(o.successorStyle.note).toContain('先标暂无');
  expect(cash(g4)).toBe(1000000);
});

test('退居二线每周代行留档：路子决定先抓什么，长进封顶，重复看不重复记，亲政零代行', () => {
  const g = fresh();
  seedCandidate(g);
  appointAndSettle(g);
  const bankBefore = bank(g);
  // 还在亲政：过一周也不代行
  setDay(g, day(g) + 7);
  expect(succ(g).backstageLog).toEqual([]);
  J(g, 'fdr2SetFounderBackstage(true)');
  const onDay = day(g);
  setDay(g, onDay + 6);
  expect(succ(g).backstageLog).toEqual([]); // 还没满一周
  setDay(g, onDay + 7);
  let o = succ(g);
  expect(o.backstageLog).toHaveLength(1);
  expect(o.backstageLog[0]).toMatchObject({ day: onDay + 7, candidateName: '小满', styleName: '务实', abilityGain: 0.25 });
  expect(['盯午市出餐速度', '亲自回访投诉的客人', '带店长复盘一周的账']).toContain(o.backstageLog[0].title);
  expect(o.backstageLog[0].impact).toContain('本事也长了一点');
  // 本事真长了 0.25（52 → 52.25），两本账都不动
  expect(ev(g, '_fdr2Peek().life.members.filter(function (m) { return m.id === "child-1"; })[0].ability')).toBe(52.25);
  expect(bank(g)).toBe(bankBefore);
  expect(cash(g)).toBe(1000000);
  succ(g); succ(g);
  expect(succ(g).backstageLog).toHaveLength(1); // 重复看不重复记
  // 日界推进同样代行一周
  setDay(g, onDay + 14);
  const summary = J(g, `fdr2Tick(${onDay + 14})`);
  expect(summary.successionDelegated).toHaveLength(1);
  expect(succ(g).backstageLog).toHaveLength(2);
  // 久未打开一次至多补记四周，不刷屏
  setDay(g, onDay + 14 + 70);
  o = succ(g);
  expect(o.backstageLog).toHaveLength(6);
  expect(cash(g)).toBe(1000000);
  const html = ev(g, 'fdr2SuccessionHTML()');
  expect(html).toContain('小满代行：');
  expect(html).toContain('做事的路子：务实');
});

test('创始人顾问会议：只在退居二线时开，真扣个人账真耗精力，隔 30 天再开', () => {
  const g = fresh();
  seedCandidate(g);
  appointAndSettle(g);
  const bankBefore = bank(g);
  const early = J(g, 'fdr2HoldAdvisorMeeting()');
  expect(early.ok).toBe(false);
  expect(early.reason).toContain('还在亲政');
  J(g, 'fdr2SetFounderBackstage(true)');
  ev(g, 'var v = _fdr2Ensure(); v.life.energy = 70;');
  const r = J(g, 'GAME.mut.founder.holdAdvisorMeeting()');
  expect(r).toMatchObject({ ok: true, feeYuan: 8000, energyCost: 3, nextDay: day(g) + 30 });
  expect(bank(g)).toBe(bankBefore - 8000);
  expect(cash(g)).toBe(1000000);
  expect(ev(g, '_fdr2Peek().life.energy')).toBe(67);
  const o = succ(g);
  expect(o.advisor.log).toHaveLength(1);
  expect(o.advisor).toMatchObject({ canHold: false, lastDay: day(g) });
  const again = J(g, 'fdr2HoldAdvisorMeeting()');
  expect(again.ok).toBe(false);
  expect(again.reason).toContain('隔 30 天再开');
  expect(bank(g)).toBe(bankBefore - 8000);
  // 个人账户不够：整笔拒绝零副作用
  setDay(g, day(g) + 30);
  ev(g, 'capState().accounts.founder.bankC = 500000;'); // 个人账户只剩 ¥5,000
  const short = J(g, 'fdr2HoldAdvisorMeeting()');
  expect(short.ok).toBe(false);
  expect(short.reason).toContain('个人账户余额不够');
  expect(succ(g).advisor.log).toHaveLength(1);
  expect(bank(g)).toBe(5000);
  expect(cash(g)).toBe(1000000);
  const html = ev(g, 'fdr2SuccessionHTML()');
  expect(html).toContain('顾问会议：');
});

test('大事清单明示且退居二线不代行：收购/分红/股权不论金额，大额投资满 50 万须亲手拍板', () => {
  const g = fresh();
  seedCandidate(g);
  appointAndSettle(g);
  let o = succ(g);
  expect(o.majorMatters.note).toContain('还在亲政');
  J(g, 'fdr2SetFounderBackstage(true)');
  o = succ(g);
  expect(o.majorMatters.note).toContain('不由小满代行，须你亲手拍板');
  for (const kind of ['acquire', 'dividend', 'equity']) {
    const gate = J(g, `fdr2BackstageMajorGate(${JSON.stringify(kind)}, 1000)`);
    expect(gate).toMatchObject({ ok: true, major: true, backstageOn: true, canDelegate: false, founderMustDecide: true });
    expect(gate.reason).toContain('须你亲手拍板');
  }
  const big = J(g, 'fdr2BackstageMajorGate("invest", 500000)');
  expect(big).toMatchObject({ major: true, canDelegate: false, founderMustDecide: true });
  const small = J(g, 'fdr2BackstageMajorGate("invest", 499999)');
  expect(small).toMatchObject({ major: false, canDelegate: true, founderMustDecide: false });
  expect(small.reason).toContain('由小满代行');
  expect(J(g, 'fdr2BackstageMajorGate("invest")').ok).toBe(false); // 金额没说清不放行代行
  expect(J(g, 'fdr2BackstageMajorGate("party", 100)').ok).toBe(false);
  const html = ev(g, 'fdr2SuccessionHTML()');
  expect(html).toContain('须你亲手拍板的大事');
  expect(html).toContain('收购');
  expect(html).toContain('大额投资');
  expect(html).toContain('满 ¥500,000 算大事');
  expect(cash(g)).toBe(1000000);
});

test('定级掉档自动预警不静默撤销：观察期/撤销两处置，观察期满再摆回面前', () => {
  const g = fresh();
  seedCandidate(g);
  appointAndSettle(g);
  J(g, 'fdr2SetFounderBackstage(true)');
  const bankBefore = bank(g);
  setGrade(g, '接班梯队');
  let o = succ(g);
  expect(o.appointment).toMatchObject({ status: '在任' }); // 任命留着，不静默撤销
  expect(o.backstage.on).toBe(true);
  expect(o.appointmentAlert).toMatchObject({ status: '待处置', gradeBefore: '可接班', gradeAfter: '接班梯队' });
  expect(o.appointmentHist.map(e => e.action)).toContain('定级预警');
  succ(g); succ(g);
  o = succ(g);
  expect(o.appointmentHist.filter(e => e.action === '定级预警')).toHaveLength(1); // 不刷屏
  const html = ev(g, 'fdr2SuccessionHTML()');
  expect(html).toContain('data-fdr-act="succ-alert-observe"');
  expect(html).toContain('data-fdr-act="succ-alert-revoke"');
  expect(html).toContain('data-fdr-act="succ-advisor-meeting"');
  // 定观察期：不收费，任命留着；重复定拒绝
  const today = day(g);
  const obs = J(g, 'GAME.mut.founder.resolveSuccessorAppointmentAlert("observe")');
  expect(obs).toMatchObject({ ok: true, feeYuan: 0, observeUntilDay: today + 90 });
  expect(bank(g)).toBe(bankBefore);
  expect(J(g, 'fdr2ResolveAppointmentAlert("observe")').ok).toBe(false);
  expect(succ(g).appointmentAlert.status).toBe('观察期');
  // 观察期满定级还没回来：重新待处置并留档
  setDay(g, today + 91);
  o = succ(g);
  expect(o.appointmentAlert.status).toBe('待处置');
  expect(o.appointmentHist.map(e => e.action)).toContain('观察期满');
  // 处置撤销：走既有撤销，文书费、退居二线关、预警了结、隔 90 天再任命
  const bankNow = bank(g);
  const rev = J(g, 'fdr2ResolveAppointmentAlert("revoke")');
  expect(rev).toMatchObject({ ok: true, feeYuan: 20000, backstageOff: true, alertResolved: 'revoke' });
  expect(bank(g)).toBe(bankNow - 20000);
  expect(cash(g)).toBe(1000000);
  o = succ(g);
  expect(o.appointment).toBeNull();
  expect(o.appointmentAlert).toBeNull();
  expect(o.backstage.on).toBe(false);
});

test('考核真把任命者定级打下来当场预警；定级回到门槛预警解除', () => {
  const g = fresh();
  seedCandidate(g, {
    rotations: [{ stageId: 'store', startDay: 100, dueDay: 190, status: '已结业', score: 40 }],
    lastAssessDay: null,
  });
  appointAndSettle(g);
  const bankBefore = bank(g);
  const r = J(g, 'fdr2AssessSuccessor("child-1")');
  expect(r.ok).toBe(true);
  expect(r.grade).not.toBe('可接班');
  expect(r.appointmentAlert).toMatchObject({ status: '待处置', gradeAfter: r.grade });
  expect(r.note).toContain('定级预警已经留档');
  expect(bank(g)).toBe(bankBefore - 15000); // 考核费照旧只扣个人账
  expect(cash(g)).toBe(1000000);
  expect(succ(g).appointment.status).toBe('在任');
  // 定级回到「可接班」：预警解除留档，任命照旧
  setGrade(g, '可接班');
  const o = succ(g);
  expect(o.appointmentAlert).toBeNull();
  expect(o.appointmentHist.map(e => e.action)).toContain('预警解除');
  expect(o.appointment.status).toBe('在任');
});

test('任命者离开名单自动处置：撤销任命、退居二线关、不收文书费、可立即重新挑人', () => {
  const g = fresh();
  seedCandidate(g);
  appointAndSettle(g);
  J(g, 'fdr2SetFounderBackstage(true)');
  const bankBefore = bank(g);
  // 人从培养名单里没了
  ev(g, 'GAME.state.founderLife.legacy.succession.plan.candidates = [];');
  let o = succ(g);
  expect(o.appointment).toBeNull();
  expect(o.backstage.on).toBe(false);
  expect(o.appointmentAlert).toBeNull();
  const hist = o.appointmentHist[o.appointmentHist.length - 1];
  expect(hist.action).toBe('自动撤销');
  expect(hist.note).toContain('已经不在接班人培养名单里');
  expect(hist.note).toContain('恢复亲政');
  expect(bank(g)).toBe(bankBefore); // 不收文书费
  expect(cash(g)).toBe(1000000);
  succ(g);
  expect(succ(g).appointmentHist.filter(e => e.action === '自动撤销')).toHaveLength(1); // 不重复处置
  // 不设再任命间隔：人回名单就能立即再任命
  ev(g, `GAME.state.founderLife.legacy.succession.plan.candidates = [
    { id: 'child-1', kind: 'child', refId: 'child-1', name: '小满', enrolledDay: 100,
      rotations: [], assessments: [{ day: 120, score: 88, grade: '可接班' }],
      grade: '可接班', lastAssessDay: 120 } ];`);
  expect(J(g, 'fdr2AppointSuccessor("child-1", "co-ceo")').ok).toBe(true);
  // 家里成员表里找不到人，同样自动处置并明示
  const g2 = fresh();
  seedCandidate(g2);
  appointAndSettle(g2);
  ev(g2, 'var v = _fdr2Ensure(); v.life.members = v.life.members.filter(function (m) { return m.id !== "child-1"; });');
  o = succ(g2);
  expect(o.appointment).toBeNull();
  expect(o.appointmentHist[o.appointmentHist.length - 1].note).toContain('已经不在家里成员表里');
  // 高管不在公司花名册里，同样自动处置并明示
  const g3 = fresh();
  ev(g3, `GAME.state.founderLife = {
    seq: 0, assets: [], debts: [], ledger: [], related: [], relatedWarnings: [],
    taxHist: [], bonusYears: {}, reputationHit: 0, lastTickDay: null, lastMonthlyKey: '',
    legacy: { will: null, gifts: [], trust: null, familyEquityPct: 0,
      succession: {
        plan: { startedDay: 100, planB: null, candidates: [
          { id: 'emp:99999', kind: 'exec', refId: 99999, name: '老周', enrolledDay: 100,
            rotations: [], assessments: [{ day: 120, score: 88, grade: '可接班' }],
            grade: '可接班', lastAssessDay: 120 } ] },
        charterExec: [], charterReviews: [], allocTarget: null, rebalanceHist: [],
        pilots: [], boardEvals: [], familyMeetings: [],
        appointment: { candidateId: 'emp:99999', candidateName: '老周', kind: 'exec',
          roleId: 'co-ceo', roleName: '联席 CEO', status: '在任',
          appointedDay: 150, effectiveDay: 171, completedDay: 171,
          ceremonyFeeYuan: 120000, ceremonyDays: 21 },
        appointmentHist: [], backstage: { on: true, sinceDay: 172 }, lastRevokeDay: null } }
  };`);
  o = succ(g3);
  expect(o.appointment).toBeNull();
  expect(o.backstage.on).toBe(false);
  expect(o.appointmentHist[o.appointmentHist.length - 1].note).toContain('已经不在公司花名册里');
  expect(cash(g3)).toBe(1000000);
  // 日界推进同样自动处置，且当天精力底线就不再按退居二线算
  const g4 = fresh();
  seedCandidate(g4);
  appointAndSettle(g4);
  J(g4, 'fdr2SetFounderBackstage(true)');
  ev(g4, 'var v = _fdr2Ensure(); v.life.energy = 60; v.life.lastTickDay = null;');
  ev(g4, 'GAME.state.founderLife.legacy.succession.plan.candidates = [];');
  const summary = J(g4, `fdr2Tick(${day(g4) + 1})`);
  expect(summary.successionAutoRevoke).toMatchObject({ name: '小满', backstageOff: true, feeYuan: 0 });
  expect(succ(g4).appointment).toBeNull();
  expect(ev(g4, '_fdr2Peek().life.energy')).toBeLessThanOrEqual(60); // 没按底线 70 往上养
});

test('旧档懒补齐与防串档：无新字段补空、串档预警丢弃、真账往返原样保留', () => {
  // 旧档形状（任命+退居二线，没有代行/顾问/预警字段）
  const g = fresh();
  seedCandidate(g, { extraSucc: `, appointment: { candidateId: 'child-1', candidateName: '小满', kind: 'child',
      roleId: 'vice-chair', roleName: '副董事长', status: '在任', appointedDay: 150,
      effectiveDay: 164, completedDay: 164, ceremonyFeeYuan: 80000, ceremonyDays: 14 },
    appointmentHist: [], backstage: { on: true, sinceDay: 165 }, lastRevokeDay: null` });
  let o = succ(g);
  expect(o.appointment).toMatchObject({ candidateName: '小满', status: '在任' });
  expect(o.backstage.on).toBe(true);
  expect(o.appointmentAlert).toBeNull();
  expect(o.advisor.log).toEqual([]);
  expect(o.successorStyle.name).toBe('务实');
  // 串到别人头上的预警、写坏的留档：整条丢弃，不串档
  seedCandidate(g, { extraSucc: `, appointment: { candidateId: 'child-1', candidateName: '小满', kind: 'child',
      roleId: 'vice-chair', roleName: '副董事长', status: '在任', appointedDay: 150,
      effectiveDay: 164, completedDay: 164, ceremonyFeeYuan: 80000, ceremonyDays: 14 },
    appointmentHist: [], backstage: { on: false, sinceDay: null }, lastRevokeDay: null,
    appointmentAlert: { day: 170, candidateId: 'child-2', candidateName: '小禾', gradeAfter: '待培养', status: '待处置' },
    backstageLog: '坏了', advisorLog: [{ nope: true }]` });
  o = succ(g);
  expect(o.appointmentAlert).toBeNull();
  expect(o.backstageLog).toEqual([]);
  expect(o.advisor.log).toEqual([]);
  // 真账往返：代行、顾问、预警序列化后塞进新局，原样回来
  const g2 = fresh();
  seedCandidate(g2);
  appointAndSettle(g2);
  J(g2, 'fdr2SetFounderBackstage(true)');
  setDay(g2, day(g2) + 7);
  succ(g2);
  J(g2, 'fdr2HoldAdvisorMeeting()');
  setGrade(g2, '可担一面');
  succ(g2);
  const saved = ev(g2, 'JSON.stringify(GAME.state.founderLife)');
  const g3 = fresh();
  ev(g3, `GAME.state.founderLife = ${saved};`);
  o = succ(g3);
  expect(o.backstage).toMatchObject({ on: true, energyFloor: 70 });
  expect(o.backstageLog).toHaveLength(1);
  expect(o.advisor.log).toHaveLength(1);
  expect(o.appointmentAlert).toMatchObject({ status: '待处置', gradeAfter: '可担一面' });
  expect(cash(g3)).toBe(1000000);
});

test('界面文案只写游戏世界的事：新增卡片无架构术语、无功能清单式说法', () => {
  const g = fresh();
  seedCandidate(g);
  appointAndSettle(g);
  J(g, 'fdr2SetFounderBackstage(true)');
  setDay(g, day(g) + 7);
  setGrade(g, '接班梯队');
  const html = ev(g, 'fdr2SuccessionHTML()');
  expect(html).toContain('定级预警');
  expect(html).toContain('须你亲手拍板的大事');
  expect(html).not.toMatch(/状态机|决策引擎|规则引擎|模型口径|工作台皮肤|LLM|GOAP|单一出口|懒结算|防串档/);
});
