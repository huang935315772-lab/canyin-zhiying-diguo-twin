/* twin v2.66 · 观察期限制自动恢复提示 + 代行日志筛选：
 * 预警/观察期间定的代行限制（只代行小事/暂停代行）在
 * 观察期满或预警解除自动失效时，那一回留档并在界面明
 * 示「代行范围已恢复照常」，重复查看不重复提示；没定
 * 过限制的不提示。代行日志可按全部/代行日常/暂停跳
 * 过/限制相关翻看，只影响展示、不进存档不动现金，空
 * 态只写游戏世界的事。加载同 v265-delegate。 */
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
const noticeHist = g => succ(g).appointmentHist
  .filter(e => e.action === '代行限制解除');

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
  const r = J(g, 'fdr2AppointSuccessor("child-1", "vice-chair")');
  expect(r.ok).toBe(true);
  setDay(g, r.effectiveDay);
  expect(succ(g).appointment.status).toBe('在任');
  expect(J(g, 'fdr2SetFounderBackstage(true)').ok).toBe(true);
}
const setGrade = (g, grade) =>
  ev(g, `GAME.state.founderLife.legacy.succession.plan.candidates[0].grade = ${JSON.stringify(grade)};`);

test('默认开局零变化：没提示、日志为空，不落键不动账', () => {
  const g = fresh();
  const o = succ(g);
  expect(o.delegateLimitNotice).toBeNull();
  expect(o.delegateLog).toMatchObject({ filter: 'all', totalCount: 0,
    counts: { all: 0, routine: 0, skipped: 0, limit: 0 },
    entries: [] });
  expect(o.delegateLog.emptyText).toContain('还没有代行留档');
  expect(J(g, 'fdr2DelegateLogView("skipped")').emptyText)
    .toContain('没有哪一周暂停过代行');
  expect(J(g, 'GAME.sel.fdrDelegateLogView("limit")').emptyText)
    .toContain('还没定过代行范围的限制');
  expect(ev(g, 'GAME.state.founderLife')).toBeUndefined();
  expect(cash(g)).toBe(1000000);
});

test('观察期满限制失效：留档加界面明示，重复查看只提示一回', () => {
  const g = fresh();
  seedCandidate(g);
  appointBackstage(g);
  setGrade(g, '接班梯队');
  succ(g);
  expect(J(g, 'fdr2ResolveAppointmentAlert("observe")').ok).toBe(true);
  expect(J(g, 'fdr2SetDelegateLimit("paused")').ok).toBe(true);
  expect(succ(g).delegateLimitNotice).toBeNull();
  const until = succ(g).appointmentAlert.observeUntilDay;
  setDay(g, until + 1);
  let o = succ(g);
  expect(o.appointmentAlert).toMatchObject({ status: '待处置',
    delegateLimit: 'normal' });
  expect(o.delegateLimitNotice).toMatchObject({ day: until + 1,
    candidateName: '小满', previousLimit: 'paused',
    previousLimitName: '暂停代行', reason: 'observe-expired' });
  expect(o.delegateLimitNotice.note).toContain('观察期满了');
  expect(o.delegateLimitNotice.note).toContain('代行范围恢复照常');
  expect(noticeHist(g)).toHaveLength(1);
  const html = ev(g, 'fdr2SuccessionHTML()');
  expect(html).toContain('代行范围已恢复照常');
  expect(html).toContain('之前定的「暂停代行」不再限着小满');
  // 重复查看、重复渲染、再过几天：不重复留档、不重复提示
  succ(g); succ(g); ev(g, 'fdr2SuccessionHTML()');
  setDay(g, until + 8);
  o = succ(g);
  expect(o.delegateLimitNotice.day).toBe(until + 1);
  expect(noticeHist(g)).toHaveLength(1);
  // 存档往返提示还在，仍只一回
  const saved = ev(g, 'JSON.stringify(GAME.state.founderLife)');
  const g2 = fresh();
  ev(g2, `GAME.state.founderLife = ${saved}; GAME.state.time.day = ${until + 8};`);
  expect(succ(g2).delegateLimitNotice).toMatchObject({
    reason: 'observe-expired', previousLimit: 'paused' });
  expect(noticeHist(g2)).toHaveLength(1);
  expect(ev(g2, 'fdr2SuccessionHTML()')).toContain('代行范围已恢复照常');
  expect(cash(g)).toBe(1000000);
});

test('预警解除限制随之解除并提示；再定限制旧提示作废', () => {
  const g = fresh();
  seedCandidate(g);
  appointBackstage(g);
  setGrade(g, '接班梯队');
  succ(g);
  expect(J(g, 'fdr2ResolveAppointmentAlert("observe")').ok).toBe(true);
  expect(J(g, 'fdr2SetDelegateLimit("paused")').ok).toBe(true);
  const until = succ(g).appointmentAlert.observeUntilDay;
  setDay(g, until + 1);
  expect(succ(g).delegateLimitNotice.reason).toBe('observe-expired');
  // 重新定限制：旧的恢复提示作废，界面不再念它
  expect(J(g, 'fdr2SetDelegateLimit("small")').ok).toBe(true);
  expect(succ(g).delegateLimitNotice).toBeNull();
  expect(ev(g, 'fdr2SuccessionHTML()')).not.toContain('代行范围已恢复照常');
  // 定级回到门槛：预警解除，限制随之解除，这一回再提示
  setGrade(g, '可接班');
  const o = succ(g);
  expect(o.appointmentAlert).toBeNull();
  expect(o.delegateLimitNotice).toMatchObject({
    previousLimit: 'small', previousLimitName: '只代行小事',
    reason: 'alert-cleared' });
  expect(o.delegateLimitNotice.note).toContain('预警解除');
  expect(o.delegateLimitNotice.note).toContain('代行范围恢复照常');
  expect(noticeHist(g)).toHaveLength(2); // 两回失效各一回，不多不少
  succ(g); succ(g);
  expect(noticeHist(g)).toHaveLength(2);
  const html = ev(g, 'fdr2SuccessionHTML()');
  expect(html).toContain('代行范围已恢复照常');
  expect(html).toContain('之前定的「只代行小事」不再限着小满');
  expect(cash(g)).toBe(1000000);
});

test('没定过限制：观察期满与预警解除都不提示', () => {
  const g = fresh();
  seedCandidate(g);
  appointBackstage(g);
  setGrade(g, '接班梯队');
  succ(g);
  expect(J(g, 'fdr2ResolveAppointmentAlert("observe")').ok).toBe(true);
  const until = succ(g).appointmentAlert.observeUntilDay;
  setDay(g, until + 1);
  expect(succ(g).appointmentAlert.status).toBe('待处置');
  expect(succ(g).delegateLimitNotice).toBeNull();
  expect(noticeHist(g)).toHaveLength(0);
  expect(ev(g, 'fdr2SuccessionHTML()')).not.toContain('代行范围已恢复照常');
  setGrade(g, '可接班');
  expect(succ(g).appointmentAlert).toBeNull();
  expect(succ(g).delegateLimitNotice).toBeNull();
  expect(noticeHist(g)).toHaveLength(0);
});

test('观察期满同时定级再变一档：限制照样失效并提示', () => {
  const g = fresh();
  seedCandidate(g);
  appointBackstage(g);
  setGrade(g, '接班梯队');
  succ(g);
  expect(J(g, 'fdr2ResolveAppointmentAlert("observe")').ok).toBe(true);
  expect(J(g, 'fdr2SetDelegateLimit("paused")').ok).toBe(true);
  const until = succ(g).appointmentAlert.observeUntilDay;
  setDay(g, until + 1);
  setGrade(g, '可担一面'); // 期满后定级又掉一档，换新预警
  const o = succ(g);
  expect(o.appointmentAlert).toMatchObject({ gradeAfter: '可担一面',
    status: '待处置', delegateLimit: 'normal' });
  expect(o.delegateLimitNotice).toMatchObject({
    previousLimit: 'paused', reason: 'observe-expired' });
  expect(noticeHist(g)).toHaveLength(1);
  succ(g);
  expect(noticeHist(g)).toHaveLength(1);
});

test('代行日志按种类筛选：日常/暂停跳过/限制相关，只换展示不动账', () => {
  const g = fresh();
  seedCandidate(g);
  appointBackstage(g);
  const bank0 = bank(g);
  setDay(g, day(g) + 7); // 照常代行一周
  let o = succ(g);
  expect(o.backstageLog).toHaveLength(1);
  const routineTitle = o.backstageLog[0].title;
  setGrade(g, '接班梯队');
  succ(g);
  expect(J(g, 'fdr2SetDelegateLimit("small")').ok).toBe(true);
  setDay(g, day(g) + 7); // 只代行小事一周
  o = succ(g);
  expect(o.backstageLog).toHaveLength(2);
  expect(o.backstageLog[1].delegateLimit).toBe('small');
  expect(J(g, 'fdr2SetDelegateLimit("paused")').ok).toBe(true);
  setDay(g, day(g) + 7); // 暂停跳过一周
  o = succ(g);
  expect(o.backstageLog).toHaveLength(3);
  expect(o.backstageLog[2].skipped).toBe(true);

  // 全部 = 日常 2 + 跳过 1 + 定限制留档 2；限制相关另含
  // 只代行小事与暂停的那两周
  expect(o.delegateLog.counts).toEqual(
    { all: 5, routine: 2, skipped: 1, limit: 4 });
  expect(o.delegateLog.options.map(f => [f.id, f.name, f.count]))
    .toEqual([['all', '全部', 5], ['routine', '代行日常', 2],
      ['skipped', '暂停跳过', 1], ['limit', '限制相关', 4]]);
  const routine = J(g, 'fdr2DelegateLogView("routine")');
  expect(routine.entries).toHaveLength(2);
  expect(routine.entries.every(e => !e.skipped)).toBe(true);
  expect(routine.entries[0].title).toBe(routineTitle);
  const skipped = J(g, 'fdr2DelegateLogView("skipped")');
  expect(skipped.entries).toHaveLength(1);
  expect(skipped.entries[0]).toMatchObject({ skipped: true,
    delegateLimit: 'paused', title: '这一周没代行日常事' });
  const limit = J(g, 'fdr2DelegateLogView("limit")');
  expect(limit.entries).toHaveLength(4);
  expect(limit.entries.filter(e => e.kind === 'limit')).toHaveLength(2);
  expect(limit.entries.some(e => e.delegateLimit === 'small')).toBe(true);
  expect(limit.entries.some(e => e.skipped)).toBe(true);
  // 写坏的种类回到全部，不报错
  expect(J(g, 'fdr2DelegateLogView("乱写")').filter).toBe('all');

  // 筛选只换展示：存档与现金一分不动，筛选不进存档
  const saved0 = ev(g, 'JSON.stringify(GAME.state.founderLife)');
  const set = J(g, 'fdr2SetDelegateLogFilter("skipped")');
  expect(set).toMatchObject({ ok: true, filter: 'skipped' });
  const html = ev(g, 'fdr2SuccessionHTML()');
  expect(html).toContain('data-fdr-act="succ-delegate-log-filter"');
  expect(html).toContain('全部（5）');
  expect(html).toContain('代行日常（2）');
  expect(html).toContain('暂停跳过（1）（眼下）');
  expect(html).toContain('限制相关（4）');
  expect(html).toContain('这一周没代行日常事');
  expect(html).not.toContain(routineTitle);
  expect(ev(g, 'JSON.stringify(GAME.state.founderLife)')).toBe(saved0);
  expect(saved0).not.toContain('delegateLogFilter');
  expect(cash(g)).toBe(1000000);
  expect(bank(g)).toBe(bank0);
  // 切回全部，日常与限制留档都回来
  J(g, 'fdr2SetDelegateLogFilter("all")');
  const htmlAll = ev(g, 'fdr2SuccessionHTML()');
  expect(htmlAll).toContain(routineTitle);
  expect(htmlAll).toContain('代行限制：');
  expect(ev(g, 'JSON.stringify(GAME.state.founderLife)')).toBe(saved0);
});

test('筛选空态写游戏世界的事，界面按钮只换看法', () => {
  const g = fresh();
  seedCandidate(g);
  appointBackstage(g);
  setDay(g, day(g) + 7);
  succ(g); // 只有一周代行日常，没有暂停、没定过限制
  const saved0 = ev(g, 'JSON.stringify(GAME.state.founderLife)');
  J(g, 'fdr2SetDelegateLogFilter("skipped")');
  let html = ev(g, 'fdr2SuccessionHTML()');
  expect(html).toContain('没有哪一周暂停过代行，日常事都照旧由他盯着。');
  J(g, 'fdr2SetDelegateLogFilter("limit")');
  html = ev(g, 'fdr2SuccessionHTML()');
  expect(html).toContain('还没定过代行范围的限制，日常事照旧由他代行');
  expect(html).not.toMatch(/状态机|决策引擎|规则引擎|模型口径|工作台皮肤|LLM|GOAP|单一出口|懒结算|防串档|系数|封顶/);
  expect(ev(g, 'JSON.stringify(GAME.state.founderLife)')).toBe(saved0);

  // 界面层按钮分发：点「代行日常」只换看法并重看这一页
  ev(g, `var __btn = { _h: null,
      getAttribute: function (k) {
        return k === 'data-fdr-act' ? 'succ-delegate-log-filter'
          : k === 'data-fdr-id' ? 'routine' : ''; },
      addEventListener: function (t, h) { this._h = h; } };
    var __B = { innerHTML: '',
      querySelectorAll: function () { return [__btn]; },
      querySelector: function () { return null; } };
    _fdrBind(__B, '财富传承'); __btn._h();`);
  expect(J(g, 'fdr2DelegateLogView()').filter).toBe('routine');
  expect(ev(g, '__B.innerHTML')).toContain('代行日常（1）（眼下）');
  expect(ev(g, 'JSON.stringify(GAME.state.founderLife)')).toBe(saved0);
  expect(cash(g)).toBe(1000000);
  J(g, 'fdr2SetDelegateLogFilter("all")');
});
