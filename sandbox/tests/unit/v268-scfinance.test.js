/* twin v2.68 · 票据 / 担保金额自选。
 * 界面填多少办多少（数字输入框 + 快捷档位），填时预览这笔将来
 * 要出的钱、到没到 ¥500,000 大事线、退居二线时要不要老板亲手
 * 拍板、票据到期日子 / 每季担保费；填的不是数字、是零或负数、
 * 超过上限的当场明说拒绝、零副作用。满线走 v2.67 或有承诺
 * 拦截 + 确认重试，办成后确认留档。默认开局零变化、旧档可读。 */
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
/* 种一位「可接班」候选人，正式任命并退居二线（同 v267 搭法） */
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

test('默认零变化：输入框仍是预设数，渲染/预览不落键不动现金', () => {
  const g = newGame();
  const cash0 = cash(g);
  const html = ev(g, 'scfinanceHTML()');
  expect(html).toContain('id="scfNoteAmount" type="number" min="10000" max="2000000"');
  expect(html).toContain('value="100000"');
  expect(html).toContain('id="scfGuaranteeAmount" type="number" min="50000" max="3000000"');
  expect(html).toContain('value="200000"');
  expect(html).toContain('scfSetNoteAmountUI(500000)');
  expect(html).toContain('scfSetGuaranteeAmountUI(500000)');
  expect(html).toContain('id="scfNotePreview"');
  expect(html).toContain('id="scfGuaranteePreview"');
  expect(html).toContain("document.getElementById('scfNoteAmount').value");
  expect(html).toContain("document.getElementById('scfGuaranteeAmount').value");
  expect(html).toContain('needFounderConfirm');
  expect(html).toContain('{founderConfirmed:true}');
  expect(html).not.toMatch(ARCH);
  const ov = J(g, 'scfinanceOverview()');
  expect(ov.noteAmountPreview.amountYuan).toBe(100000);
  expect(ov.guaranteeAmountPreview.amountYuan).toBe(200000);
  expect(ev(g, 'GAME.state.scfinance')).toBeUndefined();
  expect(cash(g)).toBe(cash0);
});

test('敞口预览：面额/担保额、大事线、退居确认、到期日与担保费', () => {
  const g = newGame(); // 第 214 天，还在亲政
  const note = J(g, `scfNoteAmountPreview('600000', 90)`);
  expect(note).toMatchObject({ ok: true, amountYuan: 600000, exposureYuan: 600000,
    majorLineYuan: 500000, reachesMajorLine: true, backstageOn: false,
    needFounderConfirm: false, dueDay: 304, dueDay90: 304, dueDay180: 394 });
  expect(note.text).toContain('这张票面额 ¥600,000');
  expect(note.text).toContain('已满 ¥500,000 那条大事线');
  expect(note.text).toContain('退居二线后这笔须你亲手拍板');
  const small = J(g, 'scfNoteAmountPreview(400000)');
  expect(small.reachesMajorLine).toBe(false);
  expect(small.text).toContain('没到 ¥500,000 那条大事线');
  expect(small.text).toContain('不用你亲手拍板');

  const gua = J(g, `scfGuaranteeAmountPreview('600,000')`);
  expect(gua).toMatchObject({ ok: true, amountYuan: 600000, exposureYuan: 600000,
    reachesMajorLine: true, feePerQuarterYuan: 2250, endDay: 574 });
  expect(gua.text).toContain('这笔担保 ¥600,000');
  expect(gua.text).toContain('担保费每季 ¥2,250');
  expect(gua.text).toContain('担保到2027年11月28日');

  /* 家底兜不住也在预览里说清 */
  ev(g, 'GAME.state.money.cash = 1000000;');
  const over = J(g, 'scfGuaranteeAmountPreview(600000)');
  expect(over.withinCap).toBe(false);
  expect(over.text).toContain('超过上限 ¥500,000');
  expect(over.text).toContain('这笔眼下签不了');
  expect(ev(g, 'GAME.state.scfinance')).toBeUndefined();

  const back = newGame();
  goBackstage(back);
  const bp = J(back, 'scfNoteAmountPreview(500000)');
  expect(bp).toMatchObject({ reachesMajorLine: true, backstageOn: true,
    needFounderConfirm: true });
  expect(bp.text).toContain('你退居二线了，这笔须你亲手拍板');
  const bg = J(back, 'scfGuaranteeAmountPreview(499999)');
  expect(bg.needFounderConfirm).toBe(false);
  expect(bg.text).toContain('没到 ¥500,000 那条大事线');
});

test('非法金额明示拒绝零副作用：非数字/零负数/太小/超上限', () => {
  const g = newGame();
  const cash0 = cash(g);
  const rel0 = ev(g, `kitchenSupplierById('sup-meat').rel`);
  const noteCases = [
    [`'abc'`, '不是数字'], [`''`, '不是数字'], ['NaN', '不是数字'],
    ['null', '不是数字'], ['({})', '不是数字'],
    ['0', '不能是 ¥0 或负数'], ['-50000', '不能是 ¥0 或负数'],
    ['9999', '太小了'], ['2000001', '超过了上限'],
  ];
  for (const [raw, word] of noteCases) {
    const r = J(g, `GAME.mut.scfinance.issueNote('sup-meat', ${raw}, 90)`);
    expect(r.ok, raw).toBe(false);
    expect(r.invalidAmount, raw).toBe(true);
    expect(r.reason, raw).toContain(word);
    expect(r.reason, raw).toContain('什么都没动');
    expect(r.reason, raw).not.toMatch(ARCH);
  }
  const guaCases = [
    [`'六十万'`, '不是数字'], ['0', '不能是 ¥0 或负数'],
    ['-1', '不能是 ¥0 或负数'], ['49999', '太小了'], ['3000001', '超过了上限'],
  ];
  for (const [raw, word] of guaCases) {
    const r = J(g, `GAME.mut.scfinance.signGuarantee('FRS1', ${raw})`);
    expect(r.ok, raw).toBe(false);
    expect(r.invalidAmount, raw).toBe(true);
    expect(r.reason, raw).toContain(word);
    expect(r.reason, raw).not.toMatch(ARCH);
  }
  /* 预览填错同样明说 */
  expect(J(g, `scfNoteAmountPreview('abc')`).text).toContain('不是数字');
  expect(J(g, 'scfGuaranteeAmountPreview(0)').text).toContain('不能是 ¥0 或负数');
  expect(J(g, 'scfGuaranteeAmountPreview(3000001)').text).toContain('超过了上限');
  expect(ev(g, 'GAME.state.scfinance')).toBeUndefined();
  expect(cash(g)).toBe(cash0);
  expect(ev(g, `kitchenSupplierById('sup-meat').rel`)).toBe(rel0);
});

test('自选金额执行：满线先拦下零副作用，确认重试放行并留档', () => {
  const g = newGame();
  goBackstage(g);
  const cash0 = cash(g);
  const r = J(g, `GAME.mut.scfinance.issueNote('sup-meat', '600000', 180)`);
  expect(r).toMatchObject({ ok: false, needFounderConfirm: true,
    founderMustDecide: true, exposureYuan: 600000, amountYuan: 600000 });
  expect(ev(g, 'GAME.state.scfinance')).toBeUndefined();
  expect(cash(g)).toBe(cash0);
  const ok = J(g, `GAME.mut.scfinance.issueNote('sup-meat', '600000', 180, { founderConfirmed: true })`);
  expect(ok.ok).toBe(true);
  expect(ok.note.amount).toBe(600000);
  expect(ok.exposureYuan).toBe(600000);
  expect(cash(g)).toBe(cash0);

  const r2 = J(g, 'GAME.mut.scfinance.signGuarantee("FRS1", 750000)');
  expect(r2).toMatchObject({ ok: false, needFounderConfirm: true, exposureYuan: 750000 });
  expect(J(g, 'scfinanceOverview()').guarantees).toEqual([]);
  const ok2 = J(g, 'GAME.mut.scfinance.signGuarantee("FRS1", 750000, { founderConfirmed: true })');
  expect(ok2.ok).toBe(true);
  expect(ok2.guarantee.amount).toBe(750000);
  expect(ok2.feePerQuarterYuan).toBe(2813); // 750000×1.5%÷4 四舍五入
  expect(cash(g)).toBe(cash0);

  const log = J(g, 'fdr2MajorConfirmLogView(10)');
  expect(log.totalCount).toBe(2);
  expect(log.entries[0]).toMatchObject({ kind: 'contingent', amountYuan: 600000 });
  expect(log.entries[0].note).toContain('开承兑票据');
  expect(log.entries[1]).toMatchObject({ kind: 'contingent', amountYuan: 750000 });
  expect(log.entries[1].note).toContain('担保贷款');

  /* v2.74 反拆分：刚办过 60 万+75 万承诺，近 30 天同类已满线，123,456 也得老板拍板 */
  const r3 = J(g, `GAME.mut.scfinance.issueNote('sup-meat', 123456, 90)`);
  expect(r3.ok).toBe(false);
  expect(r3.needFounderConfirm).toBe(true);
  expect(J(g, `GAME.mut.scfinance.issueNote('sup-meat', 123456, 90, { founderConfirmed: true })`).note.amount).toBe(123456);
  expect(J(g, 'fdr2MajorConfirmLogView(10)').totalCount).toBe(3);
});

test('界面按钮真点：读输入框金额，满线确认重试，填错当场明说', () => {
  const g = newGame();
  goBackstage(g);
  const html = ev(g, 'scfinanceHTML()');
  const noteBtn = onclickOf(html, 'issueNote');
  const guaBtn = onclickOf(html, 'signGuarantee');
  ev(g, `__alerts = []; __confirms = []; __vals = { scfNoteAmount: 'abc', scfGuaranteeAmount: '700000' };
    alert = function (m) { __alerts.push(String(m)); };
    confirm = function (m) { __confirms.push(String(m)); return true; };
    document.getElementById = function (id) {
      return { value: __vals[id] || '', textContent: '' }; };`);
  /* 填的不是数字：不请确认、当场明说、什么都不动 */
  const bad = J(g, noteBtn);
  expect(bad.ok).toBe(false);
  expect(bad.invalidAmount).toBe(true);
  expect(J(g, '__alerts')[0]).toContain('不是数字');
  expect(J(g, '__confirms')).toEqual([]);
  expect(ev(g, 'GAME.state.scfinance')).toBeUndefined();

  /* 填 ¥600,000 开票：先拦下请老板确认，确认后按填的数办成 */
  ev(g, `__vals.scfNoteAmount = '600000';`);
  const ok = J(g, noteBtn);
  expect(ok.ok).toBe(true);
  expect(ok.note.amount).toBe(600000);
  expect(J(g, '__confirms')[0]).toContain('你确认亲手拍板开这张承兑票据吗？');

  /* 担保填 ¥700,000 同理 */
  const ok2 = J(g, guaBtn);
  expect(ok2.ok).toBe(true);
  expect(ok2.guarantee.amount).toBe(700000);
  expect(J(g, '__confirms')[1]).toContain('你确认亲手拍板替这家加盟店担保这笔贷款吗？');
  expect(J(g, 'fdr2MajorConfirmLogView(10)').totalCount).toBe(2);
});

test('快捷档位与填数联动预览，重渲染保留填的数，不落键', () => {
  const g = newGame();
  const cash0 = cash(g);
  ev(g, `__els = { scfNoteAmount: { value: '100000', textContent: '' },
      scfNotePreview: { value: '', textContent: '' },
      scfGuaranteeAmount: { value: '200000', textContent: '' },
      scfGuaranteePreview: { value: '', textContent: '' } };
    document.getElementById = function (id) { return __els[id] || null; };`);
  const p = J(g, 'scfSetNoteAmountUI(500000)');
  expect(p.reachesMajorLine).toBe(true);
  expect(ev(g, '__els.scfNoteAmount.value')).toBe('500000');
  expect(ev(g, '__els.scfNotePreview.textContent')).toContain('已满 ¥500,000');
  const p2 = J(g, 'scfSetGuaranteeAmountUI(1000000)');
  expect(p2.feePerQuarterYuan).toBe(3750);
  expect(ev(g, '__els.scfGuaranteePreview.textContent')).toContain('担保费每季 ¥3,750');
  const bad = J(g, `scfNoteAmountUI('abc')`);
  expect(bad.ok).toBe(false);
  expect(ev(g, '__els.scfNotePreview.textContent')).toContain('不是数字');
  J(g, 'scfNoteAmountUI(300000)');
  const html = ev(g, 'scfinanceHTML()');
  expect(html).toContain('value="300000"');
  expect(html).toContain('value="1000000"');
  expect(html).toContain('这张票面额 ¥300,000');
  expect(html).not.toMatch(ARCH);
  expect(ev(g, 'GAME.state.scfinance')).toBeUndefined();
  expect(cash(g)).toBe(cash0);
});

test('旧档可读：已有票据/担保照常摆出，自选不改存档样子', () => {
  const g = newGame();
  ev(g, `GAME.state.scfinance = {
    notes: [{ id: 'note-1', supId: 'sup-meat', supName: '肉类供应商', amount: 123456,
      issueDay: 200, termDays: 90, dueDay: 290, status: '未到期',
      penaltyOwed: 0, penaltyPaid: 0, paidDay: null }],
    guarantees: [{ id: 'guarantee-2', storeId: 'FRS1', storeName: '行无疆·客村加盟店',
      amount: 234567, startDay: 200, endDay: 560, status: '担保中', feePaid: 880,
      nextFeeDay: 290, riskPct: 4, compensated: 0, recovered: 0, recoveryLeft: 0,
      nextRecoveryDay: null, defaultDay: null }],
    trust: null, log: [], lastDay: 214, lastTickDay: 214, seq: 2 };`);
  expect(ev(g, 'scfinanceRestore()')).toBe(true);
  const ov = J(g, 'scfinanceOverview()');
  expect(ov.notes[0].amountYuan).toBe(123456);
  expect(ov.guarantees[0].amountYuan).toBe(234567);
  const html = ev(g, 'scfinanceHTML()');
  expect(html).toContain('¥123,456');
  expect(html).toContain('¥234,567');
  expect(html).not.toMatch(ARCH);
  /* 旧档上再按自选金额办一笔，字段样子与原来一致 */
  const r = J(g, `GAME.mut.scfinance.issueNote('sup-meat', 100000, 90)`);
  expect(r.ok).toBe(true);
  expect(Object.keys(r.note).sort()).toEqual(
    ['amount', 'dueDay', 'id', 'issueDay', 'paidDay', 'penaltyOwed',
     'penaltyPaid', 'status', 'supId', 'supName', 'termDays'].sort());
});
