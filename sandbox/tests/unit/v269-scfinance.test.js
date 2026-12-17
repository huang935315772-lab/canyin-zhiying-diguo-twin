/* twin v2.69 · 供应链金融：金额草稿跨页签保留 + 敞口预览进确认弹窗。
 * 草稿只记在内存里（票据 / 担保各记各的，填错原样留着并明说
 * 问题），切页签 / 重渲染不丢，不进存档、不落键；读档或新开局
 * 回到 ¥100,000 / ¥200,000。满 ¥500,000 大事线退居二线被拦下
 * 请老板亲手确认时，确认文案带面额 / 担保额、敞口、到期日子 /
 * 每季担保费，并说清这是或有承诺、将来可能真出钱；没退居、
 * 没到线照旧，确认后仍走既有放行 + 确认留档，不双记。 */
import { test, expect } from 'vitest';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createGame, ev } from './harness.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const load = (g, f) => runInContext(fs.readFileSync(path.join(SB, f), 'utf8'), g, { filename: f });
const J = (g, code) => JSON.parse(ev(g, `JSON.stringify(${code})`));
const cash = g => ev(g, 'GAME.state.money.cash');
const day = g => ev(g, 'GAME.state.time.day');
const fmtDay = n => { const d = new Date(Date.UTC(2026, 4, 4) + (n - 1) * 864e5);
  return `${d.getUTCFullYear()}年${d.getUTCMonth() + 1}月${d.getUTCDate()}日`; };
const ARCH = /状态机|决策引擎|规则引擎|模型口径|内部模型|工作台皮肤|LLM|GOAP/;

function newGame() {
  const g = createGame();
  for (const f of ['founder/founder.js', 'founder/founder2.js',
    'kitchen/kitchen.js', 'scfinance.js', 'capital/capital.js']) load(g, f);
  ev(g, `seedTalent();
    GAME.state.stores.list = Array.from({ length: 30 }, (_, i) => ({
      id: i + 1, name: '行无疆·广州' + (i + 1) + '店', city: '广州', zone: '天河',
      kind: '快餐', area: 200, seats: 60, health: 88, revenue: 9000, profit: 900,
      rating: 4.6, mgr: '马俊杰', staff: 12, status: '营业中' }));
    GAME.state.stores.total = 30; GAME.state.stores.gz = 30;
    GAME.state.stores.byCity = { '广州': 30 };
    GAME.state.money.cash = 90000000; capState();
    GAME.state.money.cash = 10000000;
    kitchenState();
    GAME.state.franchise = { stores: [
      { id: 'FRS1', name: '行无疆·客村加盟店', state: '营业中', arrears: 0,
        estRev: 120000, inspectAvg: 85, inspectCount: 3 } ] };`);
  return g;
}
/* 种一位「可接班」候选人，正式任命并退居二线（同 v268 搭法） */
function goBackstage(g) {
  ev(g, `GAME.state.founderLife = {
    seq: 0, assets: [], debts: [], ledger: [], related: [], relatedWarnings: [],
    taxHist: [], bonusYears: {}, reputationHit: 0, lastTickDay: null, lastMonthlyKey: '',
    legacy: { will: null, gifts: [], trust: null, familyEquityPct: 0,
      succession: {
        plan: { startedDay: 100, planB: null, candidates: [
          { id: 'child-1', kind: 'child', refId: 'child-1', name: '小满', enrolledDay: 100,
            rotations: [], assessments: [{ day: 120, score: 88, grade: '可接班' }],
            grade: '可接班', lastAssessDay: 120 } ] },
        charterExec: [], charterReviews: [], allocTarget: null, rebalanceHist: [],
        pilots: [], boardEvals: [], familyMeetings: [] } }
  };`);
  const r = J(g, 'fdr2AppointSuccessor("child-1", "vice-chair")');
  expect(r.ok).toBe(true);
  ev(g, `GAME.state.time.day = ${r.effectiveDay};`);
  expect(J(g, 'fdr2SetFounderBackstage(true)').ok).toBe(true);
}
function onclickOf(html, needle) {
  const m = html.match(new RegExp('onclick="([^"]*' + needle + '[^"]*)"'));
  expect(m, '找不到带 ' + needle + ' 的按钮').toBeTruthy();
  return m[1];
}

test('草稿跨页签保留：两份各记各的，重渲染不丢、不落键不动现金', () => {
  const g = newGame();
  const cash0 = cash(g);
  expect(J(g, 'scfAmountDraftUI()')).toEqual({ noteAmount: '100000', guaranteeAmount: '200000' });
  J(g, `scfNoteAmountUI('345678')`);
  J(g, `scfGuaranteeAmountUI('765432')`);
  /* 切走再回来 = 界面重摆两遍，框里还是刚填的数 */
  for (let i = 0; i < 2; i++) {
    const html = ev(g, 'scfinanceHTML()');
    expect(html).toContain('id="scfNoteAmount"');
    expect(html).toContain('value="345678"');
    expect(html).toContain('value="765432"');
    expect(html).toContain('这张票面额 ¥345,678');
    expect(html).toContain('这笔担保 ¥765,432');
    expect(html).not.toMatch(ARCH);
  }
  /* 改票据草稿不串担保，改担保不串票据 */
  J(g, 'scfSetNoteAmountUI(300000)');
  expect(J(g, 'scfAmountDraftUI()')).toEqual({ noteAmount: '300000', guaranteeAmount: '765432' });
  J(g, 'scfSetGuaranteeAmountUI(400000)');
  expect(J(g, 'scfAmountDraftUI()')).toEqual({ noteAmount: '300000', guaranteeAmount: '400000' });
  const ov = J(g, 'scfinanceOverview()');
  expect(ov.noteAmountDraft).toBe('300000');
  expect(ov.guaranteeAmountDraft).toBe('400000');
  /* 草稿副本改了不动真草稿 */
  ev(g, `__d = scfAmountDraftUI(); __d.noteAmount = '1';`);
  expect(J(g, 'scfAmountDraftUI()').noteAmount).toBe('300000');
  expect(ev(g, 'GAME.state.scfinance')).toBeUndefined();
  expect(cash(g)).toBe(cash0);
});

test('非法草稿原样保留并继续明示问题，不悄悄改数', () => {
  const g = newGame();
  const cash0 = cash(g);
  J(g, `scfNoteAmountUI('abc')`);
  J(g, `scfGuaranteeAmountUI('3000001')`);
  for (let i = 0; i < 2; i++) {
    const html = ev(g, 'scfinanceHTML()');
    expect(html).toContain('value="abc"');
    expect(html).toContain('value="3000001"');
    expect(html).toContain('你填的不是数字');
    expect(html).toContain('超过了上限');
    expect(html).not.toMatch(ARCH);
  }
  expect(J(g, 'scfAmountDraftUI()')).toEqual({ noteAmount: 'abc', guaranteeAmount: '3000001' });
  const ov = J(g, 'scfinanceOverview()');
  expect(ov.noteAmountPreview.ok).toBe(false);
  expect(ov.noteAmountPreview.text).toContain('不是数字');
  expect(ov.guaranteeAmountPreview.ok).toBe(false);
  expect(ov.guaranteeAmountPreview.text).toContain('超过了上限');
  /* 清空、零、负数同样原样留着 */
  J(g, `scfNoteAmountUI('')`);
  J(g, `scfGuaranteeAmountUI('-50000')`);
  const html = ev(g, 'scfinanceHTML()');
  expect(html).toContain('value=""');
  expect(html).toContain('value="-50000"');
  expect(html).toContain('不能是 ¥0 或负数');
  expect(ev(g, 'GAME.state.scfinance')).toBeUndefined();
  expect(cash(g)).toBe(cash0);
});

test('草稿不进存档：办成一笔后状态里没有草稿，草稿本身仍保留', () => {
  const g = newGame();
  J(g, `scfNoteAmountUI('345678')`);
  J(g, `scfGuaranteeAmountUI('765432')`);
  const r = J(g, `GAME.mut.scfinance.issueNote('sup-meat', 123456, 90)`);
  expect(r.ok).toBe(true);
  const saved = ev(g, 'JSON.stringify(GAME.state.scfinance)');
  expect(saved).not.toContain('345678');
  expect(saved).not.toContain('765432');
  expect(saved).not.toContain('Draft');
  expect(saved).not.toContain('draft');
  expect(Object.keys(J(g, 'GAME.state.scfinance')).sort()).toEqual(
    ['guarantees', 'lastDay', 'lastTickDay', 'log', 'notes', 'seq', 'trust'].sort());
  const html = ev(g, 'scfinanceHTML()');
  expect(html).toContain('value="345678"');
  expect(html).toContain('value="765432"');
});

test('读档回到默认：有旧档自愈照旧、无键不落键，草稿都回预设数', () => {
  const g = newGame();
  J(g, `scfNoteAmountUI('345678')`);
  J(g, `scfGuaranteeAmountUI('765432')`);
  ev(g, `GAME.state.scfinance = {
    notes: [{ id: 'note-1', supId: 'sup-meat', supName: '肉类供应商', amount: 123456,
      issueDay: 200, termDays: 90, dueDay: 290, status: '未到期',
      penaltyOwed: 0, penaltyPaid: 0, paidDay: null }],
    guarantees: [], trust: null, log: [], lastDay: 214, lastTickDay: 214, seq: 1 };`);
  expect(ev(g, 'scfinanceRestore()')).toBe(true);
  expect(J(g, 'scfAmountDraftUI()')).toEqual({ noteAmount: '100000', guaranteeAmount: '200000' });
  const html = ev(g, 'scfinanceHTML()');
  expect(html).toContain('value="100000"');
  expect(html).toContain('value="200000"');
  expect(html).toContain('¥123,456'); /* 旧档票据照常摆出 */

  const g2 = newGame();
  J(g2, `scfNoteAmountUI('345678')`);
  expect(ev(g2, 'scfinanceRestore()')).toBe(false); /* 没键不落键 */
  expect(ev(g2, 'GAME.state.scfinance')).toBeUndefined();
  expect(J(g2, 'scfAmountDraftUI()')).toEqual({ noteAmount: '100000', guaranteeAmount: '200000' });
});

test('新开局重置入口：草稿与界面输入框、预览一并回预设数', () => {
  const g = newGame();
  const cash0 = cash(g);
  ev(g, `__els = { scfNoteAmount: { value: '345678', textContent: '' },
      scfNotePreview: { value: '', textContent: '' },
      scfGuaranteeAmount: { value: '765432', textContent: '' },
      scfGuaranteePreview: { value: '', textContent: '' } };
    document.getElementById = function (id) { return __els[id] || null; };`);
  J(g, `scfNoteAmountUI('345678')`);
  J(g, `scfGuaranteeAmountUI('765432')`);
  expect(J(g, 'GAME.mut.scfinance.resetAmountDraft()'))
    .toEqual({ noteAmount: '100000', guaranteeAmount: '200000' });
  expect(ev(g, '__els.scfNoteAmount.value')).toBe('100000');
  expect(ev(g, '__els.scfGuaranteeAmount.value')).toBe('200000');
  expect(ev(g, '__els.scfNotePreview.textContent')).toContain('这张票面额 ¥100,000');
  expect(ev(g, '__els.scfGuaranteePreview.textContent')).toContain('这笔担保 ¥200,000');
  expect(ev(g, 'GAME.state.scfinance')).toBeUndefined();
  expect(cash(g)).toBe(cash0);
});

test('敞口预览进确认文案：开票面额/敞口/到期日/或有承诺，确认后不双记', () => {
  const g = newGame();
  goBackstage(g);
  const cash0 = cash(g);
  const due = day(g) + 180;
  const r = J(g, `GAME.mut.scfinance.issueNote('sup-meat', '600000', 180)`);
  expect(r).toMatchObject({ ok: false, needFounderConfirm: true,
    founderMustDecide: true, exposureYuan: 600000, amountYuan: 600000 });
  expect(r.exposurePreview).toMatchObject({ kind: 'acceptance', amountYuan: 600000,
    exposureYuan: 600000, termDays: 180, dueDay: due });
  for (const text of [r.reason, r.confirmText, r.exposurePreview.text]) {
    expect(text).toContain('票面 ¥600,000');
    expect(text).toContain('敞口 ¥600,000');
    expect(text).toContain(fmtDay(due));
    expect(text).toContain('或有承诺');
    expect(text).toContain('将来可能真要从账上出钱');
    expect(text).not.toMatch(ARCH);
  }
  expect(r.confirmText).toContain('一分钱不动');
  expect(ev(g, 'GAME.state.scfinance')).toBeUndefined();
  expect(cash(g)).toBe(cash0);
  expect(J(g, 'fdr2MajorConfirmLogView(10)').totalCount).toBe(0);

  const ok = J(g, `GAME.mut.scfinance.issueNote('sup-meat', '600000', 180, { founderConfirmed: true })`);
  expect(ok.ok).toBe(true);
  expect(ok.note.amount).toBe(600000);
  expect(ok.note.dueDay).toBe(due);
  expect(cash(g)).toBe(cash0);
  const log = J(g, 'fdr2MajorConfirmLogView(10)');
  expect(log.totalCount).toBe(1);
  expect(log.entries[0]).toMatchObject({ kind: 'contingent', amountYuan: 600000 });
});

test('敞口预览进确认文案：担保额/敞口/每季担保费/到期日/或有承诺', () => {
  const g = newGame();
  goBackstage(g);
  const cash0 = cash(g);
  const end = day(g) + 360;
  const r = J(g, 'GAME.mut.scfinance.signGuarantee("FRS1", 750000)');
  expect(r).toMatchObject({ ok: false, needFounderConfirm: true, exposureYuan: 750000 });
  expect(r.exposurePreview).toMatchObject({ kind: 'guarantee', amountYuan: 750000,
    exposureYuan: 750000, feePerQuarterYuan: 2813, endDay: end });
  for (const text of [r.reason, r.confirmText, r.exposurePreview.text]) {
    expect(text).toContain('担保额 ¥750,000');
    expect(text).toContain('敞口 ¥750,000');
    expect(text).toContain('每季担保费 ¥2,813');
    expect(text).toContain('担保到' + fmtDay(end));
    expect(text).toContain('或有承诺');
    expect(text).toContain('将来可能真要从账上出钱');
    expect(text).not.toMatch(ARCH);
  }
  expect(J(g, 'scfinanceOverview()').guarantees).toEqual([]);
  expect(cash(g)).toBe(cash0);
  expect(J(g, 'fdr2MajorConfirmLogView(10)').totalCount).toBe(0);

  const ok = J(g, 'GAME.mut.scfinance.signGuarantee("FRS1", 750000, { founderConfirmed: true })');
  expect(ok.ok).toBe(true);
  expect(ok.guarantee.amount).toBe(750000);
  expect(ok.feePerQuarterYuan).toBe(2813);
  expect(cash(g)).toBe(cash0);
  expect(J(g, 'fdr2MajorConfirmLogView(10)').totalCount).toBe(1);
});

test('界面按钮真点：确认弹窗带敞口预览，取消后草稿保留，确认只记一笔', () => {
  const g = newGame();
  goBackstage(g);
  const due = day(g) + 90;
  const html = ev(g, 'scfinanceHTML()');
  const noteBtn = onclickOf(html, 'issueNote');
  /* 框里填了 ¥600,000 但联动没触发：点按钮先记草稿再拦截 */
  ev(g, `__alerts = []; __confirms = []; __answer = false;
    __vals = { scfNoteAmount: '600000', scfGuaranteeAmount: '200000' };
    alert = function (m) { __alerts.push(String(m)); };
    confirm = function (m) { __confirms.push(String(m)); return __answer; };
    document.getElementById = function (id) {
      return { value: __vals[id] || '', textContent: '' }; };`);
  const cancelled = J(g, noteBtn);
  expect(cancelled.ok).toBe(false);
  expect(cancelled.needFounderConfirm).toBe(true);
  expect(J(g, '__confirms')[0]).toContain('票面 ¥600,000');
  expect(J(g, '__confirms')[0]).toContain('敞口 ¥600,000');
  expect(J(g, '__confirms')[0]).toContain(fmtDay(due));
  expect(J(g, '__confirms')[0]).toContain('或有承诺');
  expect(J(g, '__confirms')[0]).toContain('你确认亲手拍板开这张承兑票据吗？');
  expect(J(g, '__alerts')).toEqual([]);
  expect(ev(g, 'GAME.state.scfinance')).toBeUndefined();
  expect(J(g, 'fdr2MajorConfirmLogView(10)').totalCount).toBe(0);
  /* 取消后切页签回来，框里仍是 ¥600,000 */
  expect(J(g, 'scfAmountDraftUI()').noteAmount).toBe('600000');
  expect(ev(g, 'scfinanceHTML()')).toContain('value="600000"');

  ev(g, '__answer = true;');
  const ok = J(g, noteBtn);
  expect(ok.ok).toBe(true);
  expect(ok.note.amount).toBe(600000);
  expect(J(g, '__confirms')).toHaveLength(2);
  expect(J(g, 'fdr2MajorConfirmLogView(10)').totalCount).toBe(1);
});

test('没退居/没到线行为照旧：直接办成，不拦截不留档', () => {
  const reign = newGame(); /* 还在亲政，满线也照旧过老板的手 */
  const r1 = J(reign, `GAME.mut.scfinance.issueNote('sup-meat', 600000, 90)`);
  expect(r1.ok).toBe(true);
  expect(r1.needFounderConfirm).toBeUndefined();
  expect(r1.confirmText).toBeUndefined();
  expect(J(reign, 'fdr2MajorConfirmLogView(10)').totalCount).toBe(0);

  const back = newGame();
  goBackstage(back); /* 退居了但没到线，日常事照旧办 */
  const r2 = J(back, 'GAME.mut.scfinance.signGuarantee("FRS1", 499999)');
  expect(r2.ok).toBe(true);
  expect(r2.guarantee.amount).toBe(499999);
  expect(r2.needFounderConfirm).toBeUndefined();
  expect(r2.confirmText).toBeUndefined();
  expect(J(back, 'fdr2MajorConfirmLogView(10)').totalCount).toBe(0);
});
