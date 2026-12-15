/* twin v2.71 · 董事会改线复盘：
 * 改线生效后记一笔复盘账：退居二线时大事拦到创始人
 * 面前的次数、亲手确认放行的次数、各类别分布，只记
 * 次数与金额档（两条线之下 / 之间 / 之上 / 不论金额），
 * 判定与拦不拦一字不改；评估只读现算（改线前后线值、
 * 日子、被拦 / 放行数、若仍按旧线本会被拦 / 本不会被
 * 拦多少笔，只算送到跟前核对过的投资与或有承诺）。
 * 没改过线明示且不落账；没退居二线不记；自检与记确
 * 认前的复核不算真拦下。旧档改过线没这笔账的评估标
 * 暂无、往后头一笔起懒补齐并标明只算那天起的；复盘
 * 账与眼下这条线对不上整笔清掉防串档。加载同 v270。 */
import { test, expect } from 'vitest';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ev } from './harness.js';
import { createGameWithNewMods } from './newmods-harness.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const load = (g, f) => runInContext(fs.readFileSync(path.join(SB, f), 'utf8'), g, { filename: f });
const J = (g, code) => JSON.parse(ev(g, `JSON.stringify(${code})`));
const review = g => J(g, 'governanceMajorLineReview()');
const ARCH = /状态机|决策引擎|规则引擎|模型口径|内部模型|工作台皮肤|LLM|GOAP|单一出口|懒结算|防串档|判定口/;

function fresh(cashYuan = 3000000) {
  const g = createGameWithNewMods();
  load(g, 'history/history.js');
  load(g, 'governance.js');
  load(g, 'founder/founder.js');
  load(g, 'founder/founder2.js');
  load(g, 'founder/founder-ui.js');
  ev(g, `GAME.state.money.cash = ${cashYuan};
    GAME.state.capital = GAME.state.capital || {};
    GAME.state.capital.equityStruct = { founderPct: 78, investorPct: 10, platformPct: 12 };`);
  return g;
}
function boardWithInd(g) {
  ev(g, `GAME.mut.governance.establishBoard();
         GAME.mut.governance.appointIndependent('chen');`);
}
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
  ev(g, `GAME.state.time.day = ${r.effectiveDay};`);
  expect(J(g, 'fdr2SuccessionOverview()').appointment.status).toBe('在任');
  expect(J(g, 'fdr2SetFounderBackstage(true)').ok).toBe(true);
}
function changeLine(g, yuan) {
  expect(J(g, `gvProposeMajorLine(${yuan})`).ok).toBe(true);
  const m = J(g, 'gvHoldBoardMeeting()');
  expect(m.decided[0].status).toBe('approved');
  return m;
}

test('没改过线零变化：评估明示还没调过，拦下与放行都不落复盘账', () => {
  const g = fresh();
  // 没立董事会：只读评估与界面都不落键
  expect(review(g)).toMatchObject({ changed: false, currentLineYuan: 500000,
    lastChange: null, stats: null, counterfactual: null });
  expect(review(g).note).toContain('这条线还没调过');
  expect(review(g).note).toContain('满 ¥500,000 算大事');
  expect(ev(g, 'typeof GAME.sel.governanceMajorLineReview')).toBe('function');
  expect(ev(g, 'governanceHTML()')).toContain('改线复盘');
  expect(ev(g, 'governanceHTML()')).toContain('没有改线后的事可复盘');
  expect(ev(g, 'GAME.state.governance')).toBeUndefined();
  // 立了董事会、退居二线，大事照常拦下与确认放行，但没改过线不记账
  boardWithInd(g);
  seedCandidate(g);
  appointBackstage(g);
  expect(J(g, 'fdr2BackstageMajorGate("invest", 600000)').founderMustDecide).toBe(true);
  expect(J(g, 'fdr2BackstageMajorGate("invest", 400000)').canDelegate).toBe(true);
  expect(J(g, 'fdr2RecordMajorConfirm("invest", 600000, "投中央厨房。")').ok).toBe(true);
  expect(ev(g, 'GAME.state.governance.majorLineReview')).toBeUndefined();
  expect(review(g).changed).toBe(false);
  const html = ev(g, 'governanceHTML()');
  expect(html).toContain('改线复盘');
  expect(html).toContain('这条线还没调过');
  expect(html).not.toMatch(ARCH);
});

test('抬线后统计与评估：被拦、放行、类别分布、旧线本会拦多少', () => {
  const g = fresh();
  boardWithInd(g);
  seedCandidate(g);
  appointBackstage(g); // 第 228 天退居二线
  const m = changeLine(g, 800000);
  expect(m.day).toBe(228);
  // 改线生效当场开账，眼下是零，明说还没有拦到面前
  let r = review(g);
  expect(r).toMatchObject({ changed: true, currentLineYuan: 800000,
    lastChange: { day: 228, oldLineYuan: 500000, newLineYuan: 800000 } });
  expect(r.stats).toMatchObject({ sinceDay: 228, partial: false,
    blocked: { total: 0 }, confirmed: { total: 0 }, passedDaily: { total: 0 } });
  expect(r.counterfactual).toMatchObject({ raised: true,
    wouldHaveBlockedUnderOld: 0, wouldNotHaveBlockedUnderOld: 0 });
  expect(r.note).toContain('2026年12月17日董事会把大事金额线从 ¥500,000 调到 ¥800,000');
  expect(r.note).toContain('还没有大事拦到你面前');
  // 新线下送来核对的：两件在两条线之间没拦（旧线本会拦）、
  // 一件在两条线之下、一件满新线拦下、一件收购不论金额拦下
  expect(J(g, 'fdr2BackstageMajorGate("invest", 700000)').canDelegate).toBe(true);
  expect(J(g, 'fdr2BackstageMajorGate("guarantee", 600000)').canDelegate).toBe(true);
  expect(J(g, 'fdr2BackstageMajorGate("invest", 400000)').canDelegate).toBe(true);
  expect(J(g, 'fdr2BackstageMajorGate("invest", 900000)').founderMustDecide).toBe(true);
  expect(J(g, 'fdr2BackstageMajorGate("acquire", 100)').founderMustDecide).toBe(true);
  // 自检逐档试判定，不算真拦下，复盘账不动
  expect(J(g, 'fdr2MajorMattersSelfCheck()').ok).toBe(true);
  r = review(g);
  expect(r.stats.blocked).toEqual({ total: 2,
    byKind: { invest: 1, acquire: 1 }, byBand: { aboveBoth: 1, always: 1 } });
  expect(r.stats.passedDaily).toEqual({ total: 3,
    byKind: { invest: 2, contingent: 1 },
    byBand: { between: 2, belowBoth: 1 } });
  expect(r.stats.confirmed.total).toBe(0);
  // 亲手确认放行记一次；记确认前的复核不重复算被拦
  expect(J(g, 'fdr2RecordMajorConfirm("invest", 900000, "投中央厨房，你亲手拍板放行。")').ok).toBe(true);
  expect(J(g, 'fdr2RecordMajorConfirm("acquire", 100, "买下邻街小馆，你亲手拍板放行。")').ok).toBe(true);
  r = review(g);
  expect(r.stats.blocked.total).toBe(2);
  expect(r.stats.confirmed).toEqual({ total: 2,
    byKind: { invest: 1, acquire: 1 }, byBand: { aboveBoth: 1, always: 1 } });
  expect(r.stats.byKind.find(k => k.kind === 'invest'))
    .toEqual({ kind: 'invest', label: '大额投资', blocked: 1, confirmed: 1, passedDaily: 2 });
  expect(r.stats.byKind.find(k => k.kind === 'contingent'))
    .toEqual({ kind: 'contingent', label: '或有承诺', blocked: 0, confirmed: 0, passedDaily: 1 });
  expect(r.counterfactual).toMatchObject({ raised: true,
    wouldHaveBlockedUnderOld: 2, wouldNotHaveBlockedUnderOld: 0,
    confirmedInBetween: 0 });
  expect(r.note).toContain('有 2 件大事拦到你面前（收购 1 件、大额投资 1 件）');
  expect(r.note).toContain('你亲手确认放行了 2 件');
  expect(r.note).toContain('若还按旧线 ¥500,000');
  expect(r.note).toContain('有 2 件本会被拦下');
  // 总览出口与董事会卡上同一份复盘
  expect(J(g, 'gvOverview()').majorLine.review.note).toBe(r.note);
  expect(J(g, 'GAME.sel.governanceMajorLineReview()').note).toBe(r.note);
  const html = ev(g, 'governanceHTML()');
  expect(html).toContain('改线复盘');
  expect(html).toContain('有 2 件本会被拦下');
  expect(html).not.toMatch(ARCH);
});

test('压线后统计与评估：线压低后才多拦下的数得清', () => {
  const g = fresh();
  boardWithInd(g);
  seedCandidate(g);
  appointBackstage(g);
  changeLine(g, 300000);
  // ¥400,000 在两条线之间：新线拦下、旧线本不会拦；¥200,000 两条线下都不拦
  expect(J(g, 'fdr2BackstageMajorGate("invest", 400000)').founderMustDecide).toBe(true);
  expect(J(g, 'fdr2BackstageMajorGate("invest", 200000)').canDelegate).toBe(true);
  expect(J(g, 'fdr2BackstageMajorGate("dividend", 50000)').founderMustDecide).toBe(true);
  expect(J(g, 'fdr2RecordMajorConfirm("invest", 400000, "扩冷库，你亲手拍板放行。")').ok).toBe(true);
  const r = review(g);
  expect(r.lastChange).toMatchObject({ oldLineYuan: 500000, newLineYuan: 300000 });
  expect(r.stats.blocked).toEqual({ total: 2,
    byKind: { invest: 1, dividend: 1 }, byBand: { between: 1, always: 1 } });
  expect(r.stats.confirmed).toEqual({ total: 1,
    byKind: { invest: 1 }, byBand: { between: 1 } });
  expect(r.stats.passedDaily).toEqual({ total: 1,
    byKind: { invest: 1 }, byBand: { belowBoth: 1 } });
  expect(r.counterfactual).toMatchObject({ raised: false,
    wouldHaveBlockedUnderOld: 0, wouldNotHaveBlockedUnderOld: 1,
    confirmedInBetween: 1 });
  expect(r.note).toContain('拦下的里面有 1 件本不会拦到你面前，是线压低后才拦下的');
  expect(ev(g, 'governanceHTML()')).toContain('线压低后才拦下的');
});

test('没退居二线不记；改线没通过不换账；再次改线换一笔新账', () => {
  const g = fresh();
  boardWithInd(g);
  changeLine(g, 800000); // 还在亲政时改的线
  expect(J(g, 'fdr2BackstageMajorGate("invest", 900000)').major).toBe(true);
  expect(J(g, 'fdr2RecordMajorConfirm("invest", 900000, "亲政时办的。")').ok).toBe(false);
  expect(review(g).stats.blocked.total).toBe(0);
  expect(review(g).stats.confirmed.total).toBe(0);
  seedCandidate(g);
  appointBackstage(g);
  expect(J(g, 'fdr2BackstageMajorGate("invest", 900000)').founderMustDecide).toBe(true);
  expect(review(g).stats.blocked.total).toBe(1);
  // 提议抬到 ¥2,000,000 没通过：线不动，复盘账接着记不换
  expect(J(g, 'gvProposeMajorLine(2000000)').ok).toBe(true);
  expect(J(g, 'gvHoldBoardMeeting()').decided[0].status).toBe('rejected');
  let r = review(g);
  expect(r.lastChange).toMatchObject({ oldLineYuan: 500000, newLineYuan: 800000 });
  expect(r.stats.blocked.total).toBe(1);
  // 再改线通过：换一笔新账，只复盘最近这次
  changeLine(g, 900000);
  r = review(g);
  expect(r.lastChange).toMatchObject({ oldLineYuan: 800000, newLineYuan: 900000 });
  expect(r.stats).toMatchObject({ partial: false,
    blocked: { total: 0 }, confirmed: { total: 0 }, passedDaily: { total: 0 } });
  expect(J(g, 'fdr2BackstageMajorGate("invest", 850000)').canDelegate).toBe(true);
  r = review(g);
  expect(r.stats.passedDaily.byBand).toEqual({ between: 1 });
  expect(r.counterfactual.wouldHaveBlockedUnderOld).toBe(1);
});

test('旧档可读防串档：改过线没复盘账标暂无，头一笔起懒补齐，坏账自愈', () => {
  const g = fresh();
  boardWithInd(g);
  changeLine(g, 800000);
  const saved = JSON.parse(ev(g, 'JSON.stringify(GAME.state.governance)'));
  delete saved.majorLineReview; // v2.70 的档：改过线、没这笔账
  const g2 = fresh();
  ev(g2, `GAME.state.governance = JSON.parse(${JSON.stringify(JSON.stringify(saved))});
    governanceRestore();`);
  expect(ev(g2, 'governanceMajorLineYuan()')).toBe(800000);
  let r = review(g2);
  expect(r).toMatchObject({ changed: true, stats: null, counterfactual: null,
    lastChange: { day: 214, oldLineYuan: 500000, newLineYuan: 800000 } });
  expect(r.note).toContain('当时没记下，暂无');
  expect(ev(g2, 'GAME.state.governance.majorLineReview')).toBeUndefined(); // 只读不补键
  expect(ev(g2, 'governanceHTML()')).toContain('当时没记下，暂无');
  // 往后头一件事拦到面前：从这天起记，标明只算这天起的
  seedCandidate(g2);
  appointBackstage(g2); // 第 228 天
  expect(J(g2, 'fdr2BackstageMajorGate("invest", 900000)').founderMustDecide).toBe(true);
  r = review(g2);
  expect(r.stats).toMatchObject({ sinceDay: 228, partial: true,
    blocked: { total: 1 } });
  expect(r.note).toContain('这笔账是2026年12月17日才开始记的');
  expect(r.note).toContain('改线后到那之前拦下、放行多少暂无');
  expect(r.note).toContain('记账以来，退居二线时有 1 件大事拦到你面前');
  // 存档往返：复盘账随治理域走；另一局没读这份档不串
  const saved2 = ev(g2, 'JSON.stringify(GAME.state.governance)');
  const g3 = fresh();
  expect(review(g3).changed).toBe(false);
  ev(g3, `GAME.state.governance = JSON.parse(${JSON.stringify(saved2)});
    governanceRestore();`);
  expect(review(g3).stats).toMatchObject({ partial: true, blocked: { total: 1 } });
  // 坏账：与眼下这条线对不上整笔清掉，评估回暂无不崩
  ev(g3, `GAME.state.governance.majorLineReview.newLineYuan = 900000;
    governanceRestore();`);
  expect(ev(g3, 'GAME.state.governance.majorLineReview')).toBeUndefined();
  expect(review(g3)).toMatchObject({ changed: true, stats: null });
  // 次数写坏自愈：只认非负整数与清单里的类别 / 金额档，总数重算
  ev(g3, `GAME.state.governance.majorLineReview = {
      day: 214, oldLineYuan: 500000, newLineYuan: 800000,
      sinceDay: 214, partial: false,
      blocked: { total: 999, byKind: { invest: 2.7, party: 50, acquire: -3 },
        byBand: { between: 99, bogus: 5 } },
      confirmed: '垃圾', passedDaily: null };
    governanceRestore();`);
  r = review(g3);
  expect(r.stats.blocked).toEqual({ total: 2,
    byKind: { invest: 2 }, byBand: { between: 2 } });
  expect(r.stats.confirmed.total).toBe(0);
  expect(r.stats.passedDaily.total).toBe(0);
});
