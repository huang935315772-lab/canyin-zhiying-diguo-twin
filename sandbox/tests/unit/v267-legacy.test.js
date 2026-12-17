/* twin v2.67 · 代行恢复提示可收起 + 大事清单汇总 +
 * 确认记录留档：限制自动失效的提示看过了可亲手收起，
 * 卡上不再摆、留档本身保留，新一回失效的新提示照常
 * 明示，没提示时点了零副作用。大事清单摆全：收购、
 * 分红、股权变动不论金额，大额投资满 ¥500,000，或
 * 有承诺（开承兑票据、签担保、给子公司授信、跟供应
 * 商签框架协议）敞口满同一条线，退居二线开/关文案
 * 分别明示。你亲手确认放行的大事逐笔留档、有界保留，
 * 任命卡上查得到；没确认过零变化。加载同 v266。 */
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
const succ = g => J(g, 'fdr2SuccessionOverview()');
const day = g => ev(g, 'GAME.state.time.day');
const setDay = (g, d) => ev(g, `GAME.state.time.day = ${d};`);
const ARCH = /状态机|决策引擎|规则引擎|模型口径|内部模型|工作台皮肤|LLM|GOAP|单一出口|懒结算|防串档/;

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

test('默认开局零变化：没提示没确认记录，收起与记一笔都拒绝不落键', () => {
  const g = fresh();
  const o = succ(g);
  expect(o.delegateLimitNotice).toBeNull();
  expect(o.majorConfirmLog).toEqual([]);
  expect(o.majorConfirmCount).toBe(0);
  expect(J(g, 'GAME.sel.fdrMajorConfirmLog()')).toMatchObject({
    totalCount: 0, entries: [] });
  expect(J(g, 'GAME.sel.fdrMajorConfirmLog()').emptyText)
    .toContain('还没有大事拦到你面前亲手拍板过');
  expect(ev(g, 'typeof GAME.mut.founder.dismissDelegateLimitNotice')).toBe('function');
  expect(ev(g, 'typeof GAME.mut.founder.recordMajorConfirm')).toBe('function');
  // 没提示时收起入口不出现，点了零副作用
  const html = ev(g, 'fdr2SuccessionHTML()');
  expect(html).not.toContain('succ-dismiss-delegate-notice');
  expect(html).not.toContain('代行范围已恢复照常');
  expect(J(g, 'GAME.mut.founder.dismissDelegateLimitNotice()').ok).toBe(false);
  // 还在亲政，没拦到面前的大事不记
  expect(J(g, 'GAME.mut.founder.recordMajorConfirm("acquire", 9000000, "买下测试小馆")').ok)
    .toBe(false);
  expect(J(g, 'fdr2RecordMajorConfirm("party", 100, "聚会")').ok).toBe(false);
  expect(ev(g, 'GAME.state.founderLife')).toBeUndefined();
  expect(cash(g)).toBe(1000000);
});

test('恢复提示亲手收起：卡上不再摆、留档保留，新一回提示照常明示', () => {
  const g = fresh();
  seedCandidate(g);
  appointBackstage(g);
  setGrade(g, '接班梯队');
  succ(g);
  expect(J(g, 'fdr2ResolveAppointmentAlert("observe")').ok).toBe(true);
  expect(J(g, 'fdr2SetDelegateLimit("paused")').ok).toBe(true);
  const until = succ(g).appointmentAlert.observeUntilDay;
  setDay(g, until + 1);
  let o = succ(g);
  expect(o.delegateLimitNotice).toMatchObject({
    reason: 'observe-expired', dismissed: false, dismissedDay: null });
  let html = ev(g, 'fdr2SuccessionHTML()');
  expect(html).toContain('代行范围已恢复照常');
  expect(html).toContain('data-fdr-act="succ-dismiss-delegate-notice"');
  expect(html).toContain('知道了，收起这条');

  // 界面层点「知道了，收起这条」
  ev(g, `var __btn = { _h: null,
      getAttribute: function (k) {
        return k === 'data-fdr-act' ? 'succ-dismiss-delegate-notice' : ''; },
      addEventListener: function (t, h) { this._h = h; } };
    var __B = { innerHTML: '',
      querySelectorAll: function () { return [__btn]; },
      querySelector: function () { return null; } };
    _fdrBind(__B, '财富传承'); __btn._h();`);
  o = succ(g);
  expect(o.delegateLimitNotice).toMatchObject({
    reason: 'observe-expired', dismissed: true, dismissedDay: until + 1 });
  html = ev(g, 'fdr2SuccessionHTML()');
  expect(html).not.toContain('代行范围已恢复照常');
  expect(html).not.toContain('succ-dismiss-delegate-notice');
  expect(ev(g, '__B.innerHTML')).not.toContain('代行范围已恢复照常');
  // 留档本身保留：任命留档与代行日志里还查得到那一回
  expect(o.appointmentHist.filter(e => e.action === '代行限制解除'))
    .toHaveLength(1);
  expect(J(g, 'fdr2DelegateLogView("limit")').entries
    .some(e => e.title === '代行限制解除')).toBe(true);
  // 已经收起过再点：零副作用，存档一字不动
  const saved0 = ev(g, 'JSON.stringify(GAME.state.founderLife)');
  expect(J(g, 'fdr2DismissDelegateLimitNotice()').ok).toBe(false);
  expect(ev(g, 'JSON.stringify(GAME.state.founderLife)')).toBe(saved0);
  // 存档往返：收起状态随档保存
  const g2 = fresh();
  ev(g2, `GAME.state.founderLife = ${saved0}; GAME.state.time.day = ${until + 1};`);
  expect(succ(g2).delegateLimitNotice).toMatchObject({ dismissed: true });
  expect(ev(g2, 'fdr2SuccessionHTML()')).not.toContain('代行范围已恢复照常');

  // 新一回：重新定限制、定级回到门槛失效，是新提示照常明示
  expect(J(g, 'fdr2SetDelegateLimit("small")').ok).toBe(true);
  expect(succ(g).delegateLimitNotice).toBeNull();
  setGrade(g, '可接班');
  o = succ(g);
  expect(o.delegateLimitNotice).toMatchObject({
    previousLimit: 'small', reason: 'alert-cleared',
    dismissed: false, dismissedDay: null });
  html = ev(g, 'fdr2SuccessionHTML()');
  expect(html).toContain('代行范围已恢复照常');
  expect(html).toContain('succ-dismiss-delegate-notice');
  expect(html).not.toMatch(ARCH);
  expect(cash(g)).toBe(1000000);
});

test('旧档可读：提示没有已读标记照常明示，残缺确认记录丢弃不编', () => {
  const g = fresh();
  seedCandidate(g);
  appointBackstage(g);
  // 模拟旧档：提示对象没有 dismissedDay，确认记录混着残缺条目
  ev(g, `var s = GAME.state.founderLife.legacy.succession;
    s.delegateLimitNotice = { day: GAME.state.time.day,
      candidateId: 'child-1', candidateName: '小满',
      previousLimit: 'small', reason: 'alert-cleared',
      note: '预警解除，代行范围恢复照常。' };
    s.majorConfirmLog = [
      { day: 200, kind: 'dividend', label: '分红', amountYuan: 100000,
        note: '年度分红，你亲手拍板放行。' },
      { day: '写坏了', kind: 'dividend', note: '残缺' },
      { day: 201, kind: 'party', note: '认不出的类别' },
      null ];`);
  const o = succ(g);
  expect(o.delegateLimitNotice).toMatchObject({
    dismissed: false, dismissedDay: null });
  expect(ev(g, 'fdr2SuccessionHTML()')).toContain('代行范围已恢复照常');
  expect(o.majorConfirmCount).toBe(1);
  expect(o.majorConfirmLog[0]).toMatchObject({
    day: 200, kind: 'dividend', amountYuan: 100000 });
});

test('大事清单摆全含或有承诺：开/关文案分别明示，判定同口径', () => {
  const g = fresh();
  seedCandidate(g);
  const r = J(g, 'fdr2AppointSuccessor("child-1", "vice-chair")');
  setDay(g, r.effectiveDay);
  let o = succ(g);
  expect(o.appointment.status).toBe('在任');
  // 还在亲政：清单摆全，文案明示本来就过你的手
  expect(o.majorMatters.backstageOn).toBe(false);
  expect(o.majorMatters.items.map(m => m.label))
    .toEqual(['收购', '分红', '股权变动', '大额投资', '或有承诺']);
  expect(o.majorMatters.items.map(m => m.kind))
    .toEqual(['acquire', 'dividend', 'equity', 'invest', 'contingent']);
  const cont = o.majorMatters.items[4];
  expect(cont).toMatchObject({ alwaysMajor: false, lineYuan: 500000 });
  expect(cont.detail).toContain('开承兑票据');
  expect(cont.detail).toContain('签担保');
  expect(cont.detail).toContain('给子公司授信');
  expect(cont.detail).toContain('跟供应商签框架协议');
  expect(cont.note).toBe('敞口满 ¥500,000 算大事');
  expect(o.majorMatters.items[3].note).toBe('满 ¥500,000 算大事');
  expect(o.majorMatters.note).toContain('你还在亲政');
  expect(o.majorMatters.note).toContain('退居二线后也不由小满代行');
  let html = ev(g, 'fdr2SuccessionHTML()');
  expect(html).toContain('或有承诺（开承兑票据、签担保、给子公司授信、跟供应商签框架协议）');
  expect(html).toContain('敞口满 ¥500,000 算大事，须你亲手拍板');
  expect(html).toContain('还没有大事拦到你面前亲手拍板过');

  // 退居二线：文案换成不由他代行，判定口同一条线
  expect(J(g, 'fdr2SetFounderBackstage(true)').ok).toBe(true);
  o = succ(g);
  expect(o.majorMatters.backstageOn).toBe(true);
  expect(o.majorMatters.note).toContain('你退居二线了');
  expect(o.majorMatters.note).toContain('不由小满代行，须你亲手拍板');
  const big = J(g, 'GAME.sel.fdrBackstageMajorGate("contingent", 500000)');
  expect(big).toMatchObject({ ok: true, kind: 'contingent', label: '或有承诺',
    major: true, backstageOn: true, canDelegate: false, founderMustDecide: true });
  expect(big.reason).toContain('或有承诺敞口满 ¥500,000 是大事');
  const small = J(g, 'fdr2BackstageMajorGate("contingent", 499999)');
  expect(small).toMatchObject({ major: false, canDelegate: true, founderMustDecide: false });
  expect(small.reason).toContain('敞口没到 ¥500,000 那条线');
  expect(J(g, 'fdr2BackstageMajorGate("contingent")').ok).toBe(false);
  expect(J(g, 'fdr2BackstageMajorGate("contingent")').reason).toContain('先说清敞口');
  expect(J(g, 'fdr2BackstageMajorGate("guarantee", 500000)'))
    .toMatchObject({ kind: 'contingent', founderMustDecide: true });
  expect(J(g, 'fdr2BackstageMajorGate("party", 100)').ok).toBe(false);
  html = ev(g, 'fdr2SuccessionHTML()');
  expect(html).not.toMatch(ARCH);
  expect(cash(g)).toBe(1000000);
});

test('确认记录留档：逐笔可查、有界保留，没到线的不记', () => {
  const g = fresh();
  seedCandidate(g);
  appointBackstage(g);
  const today = day(g);
  const r1 = J(g, 'GAME.mut.founder.recordMajorConfirm("acquire", 9000000, "买下客村那家小馆，你亲手拍板放行。")');
  expect(r1.ok).toBe(true);
  expect(r1.record).toMatchObject({ day: today, kind: 'acquire',
    label: '收购', amountYuan: 9000000 });
  // 对象式传法同样认
  const r2 = J(g, 'fdr2RecordMajorConfirm({ kind: "contingent", amountYuan: 600000, note: "给子公司授信，你亲手拍板放行。" })');
  expect(r2.ok).toBe(true);
  expect(r2.record).toMatchObject({ kind: 'contingent', label: '或有承诺' });
  // 没到线、类别不清、金额没说清：都不记，账不动
  const saved0 = ev(g, 'JSON.stringify(GAME.state.founderLife)');
  expect(J(g, 'fdr2RecordMajorConfirm("invest", 499999, "小投资")').ok).toBe(false);
  expect(J(g, 'fdr2RecordMajorConfirm("contingent", 499999, "小敞口")').ok).toBe(false);
  expect(J(g, 'fdr2RecordMajorConfirm("invest", null, "没说金额")').ok).toBe(false);
  expect(J(g, 'fdr2RecordMajorConfirm("party", 100, "聚会")').ok).toBe(false);
  expect(ev(g, 'JSON.stringify(GAME.state.founderLife)')).toBe(saved0);

  let o = succ(g);
  expect(o.majorConfirmCount).toBe(2);
  expect(o.majorConfirmLog.map(e => e.kind)).toEqual(['acquire', 'contingent']);
  const view = J(g, 'GAME.sel.fdrMajorConfirmLog()');
  expect(view.totalCount).toBe(2);
  expect(view.entries[0].note).toContain('买下客村那家小馆');
  const html = ev(g, 'fdr2SuccessionHTML()');
  expect(html).toContain('你亲手拍板过的大事');
  expect(html).toContain('收购');
  expect(html).toContain('或有承诺');
  expect(html).toContain('给子公司授信，你亲手拍板放行。');
  expect(html).not.toMatch(ARCH);

  // 有界保留：再确认 55 笔分红，只留最近 50 笔
  ev(g, `for (var i = 0; i < 55; i++) {
    fdr2RecordMajorConfirm('dividend', 1000 + i, '第 ' + i + ' 笔分红放行。');
  }`);
  o = succ(g);
  expect(o.majorConfirmCount).toBe(50);
  expect(o.majorConfirmLog).toHaveLength(10); // 卡上摆最近 10 笔
  const all = J(g, 'fdr2MajorConfirmLogView(50)');
  expect(all.entries).toHaveLength(50);
  expect(all.entries[0].amountYuan).toBe(1005); // 更早的自然顶掉
  expect(all.entries[49].amountYuan).toBe(1054);
  expect(ev(g, 'fdr2SuccessionHTML()')).toContain('一共确认放行过 50 笔大事');
  expect(cash(g)).toBe(1000000);
});

test('转家族股权示范接线：确认放行留档，亲政与被拦下都不记', () => {
  const g = fresh();
  seedCandidate(g);
  appointBackstage(g);
  // 首次拦下：零副作用、不留记录
  const blocked = J(g, 'GAME.mut.founder.transferFamilyEquity(1)');
  expect(blocked).toMatchObject({ ok: false, needFounderConfirm: true });
  expect(succ(g).majorConfirmCount).toBe(0);
  // 亲手确认放行：办成并留一笔
  const ok = J(g, 'GAME.mut.founder.transferFamilyEquity(1, { founderConfirmed: true })');
  expect(ok.ok).toBe(true);
  expect(ok.majorConfirmRecorded).toBe(true);
  let o = succ(g);
  expect(o.majorConfirmCount).toBe(1);
  expect(o.majorConfirmLog[0]).toMatchObject({ kind: 'equity', label: '股权变动' });
  expect(o.majorConfirmLog[0].note).toContain('把 1 个百分点股权转到家族成员名下');
  expect(ev(g, 'fdr2SuccessionHTML()')).toContain('股权变动');
  // 恢复亲政后再转：本来就过你的手，不记
  expect(J(g, 'fdr2SetFounderBackstage(false)').ok).toBe(true);
  const ok2 = J(g, 'GAME.mut.founder.transferFamilyEquity(1, { founderConfirmed: true })');
  expect(ok2.ok).toBe(true);
  expect(ok2.majorConfirmRecorded).toBe(false);
  expect(succ(g).majorConfirmCount).toBe(1);
  expect(cash(g)).toBe(1000000);
});
