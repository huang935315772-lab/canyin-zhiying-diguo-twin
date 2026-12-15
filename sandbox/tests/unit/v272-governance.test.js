/* twin v2.72 · 董事会改线复盘历次保留：
 * 多次改线通过时，先前每一次的复盘账都留着（日子、
 * 旧线、新线、票数、拦下 / 放行 / 日常事三笔数与类
 * 别分布、若仍按旧线的对照），连同眼下这笔至多留最
 * 近 20 次；最近一次的看法与先前一字不变，历次另挂
 * history（从早到晚，最后一笔是最近一次）。没通过的
 * 改线不添历次。旧档只有最近一笔的只摆那一笔、不补
 * 造更早几次，下一次改线时才把那一笔收进历次；旧档
 * 连最近一笔都没记下的，只留日子、两条线与票数，拦
 * 下 / 放行标暂无。历次账与眼下这笔接不上整段不认
 * （防串档）。加载同 v271。 */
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
function advance(g, days) {
  ev(g, `GAME.state.time.day += ${days};`);
}

test('多次改线历次都留着：每笔日子、两条线、票数、三笔数与旧线对照齐全', () => {
  const g = fresh();
  // 默认开局零变化：历次为空表，不落键，界面不摆更早的改线
  expect(review(g).history).toEqual([]);
  expect(ev(g, 'governanceHTML()')).not.toContain('更早的改线');
  expect(ev(g, 'GAME.state.governance')).toBeUndefined();

  boardWithInd(g);
  seedCandidate(g);
  appointBackstage(g); // 第 228 天退居二线
  changeLine(g, 800000);
  expect(J(g, 'fdr2BackstageMajorGate("invest", 700000)').canDelegate).toBe(true);
  expect(J(g, 'fdr2BackstageMajorGate("invest", 900000)').founderMustDecide).toBe(true);
  expect(J(g, 'fdr2BackstageMajorGate("acquire", 100)').founderMustDecide).toBe(true);
  expect(J(g, 'fdr2RecordMajorConfirm("invest", 900000, "投中央厨房，你亲手拍板放行。")').ok).toBe(true);

  // 没通过的改线不添历次，眼下这笔接着记
  expect(J(g, 'gvProposeMajorLine(2000000)').ok).toBe(true);
  expect(J(g, 'gvHoldBoardMeeting()').decided[0].status).toBe('rejected');
  let r = review(g);
  expect(r.history).toHaveLength(1);
  expect(r.stats.blocked.total).toBe(2);
  expect(ev(g, 'GAME.state.governance.majorLineReviewPast')).toBeUndefined();

  // 第二次改线（压线）：第一笔收进历次，最近一次看法照旧
  advance(g, 10); // 第 238 天
  changeLine(g, 300000);
  r = review(g);
  expect(r.lastChange).toMatchObject({ day: 238, oldLineYuan: 800000, newLineYuan: 300000 });
  expect(r.stats).toMatchObject({ blocked: { total: 0 }, confirmed: { total: 0 },
    passedDaily: { total: 0 } });
  expect(r.note).toContain('2026年12月27日董事会把大事金额线从 ¥800,000 调到 ¥300,000');
  expect(r.history).toHaveLength(2);
  expect(r.history[0]).toMatchObject({ day: 228, untilDay: 238,
    oldLineYuan: 500000, newLineYuan: 800000, approve: 4, oppose: 0,
    current: false, recorded: true });
  expect(r.history[0].stats.blocked).toEqual({ total: 2,
    byKind: { invest: 1, acquire: 1 }, byBand: { aboveBoth: 1, always: 1 } });
  expect(r.history[0].stats.confirmed).toEqual({ total: 1,
    byKind: { invest: 1 }, byBand: { aboveBoth: 1 } });
  expect(r.history[0].stats.passedDaily).toEqual({ total: 1,
    byKind: { invest: 1 }, byBand: { between: 1 } });
  expect(r.history[0].stats.byKind.find(k => k.kind === 'invest'))
    .toEqual({ kind: 'invest', label: '大额投资', blocked: 1, confirmed: 1, passedDaily: 1 });
  expect(r.history[0].counterfactual).toMatchObject({ raised: true,
    wouldHaveBlockedUnderOld: 1, wouldNotHaveBlockedUnderOld: 0 });
  expect(r.history[1]).toMatchObject({ day: 238, oldLineYuan: 800000,
    newLineYuan: 300000, approve: 4, oppose: 0, current: true });
  expect(r.history[1].stats).toEqual(r.stats);
  expect(r.history[1].counterfactual).toEqual(r.counterfactual);
  expect(r.history[1].note).toBe(r.note);
  expect(J(g, 'GAME.state.governance.majorLineReviewPast')).toHaveLength(1);

  // 压线期间的事记在第二笔上，第三次改线后两笔历次都在
  expect(J(g, 'fdr2BackstageMajorGate("invest", 400000)').founderMustDecide).toBe(true);
  expect(J(g, 'fdr2BackstageMajorGate("invest", 200000)').canDelegate).toBe(true);
  expect(J(g, 'fdr2BackstageMajorGate("dividend", 50000)').founderMustDecide).toBe(true);
  expect(J(g, 'fdr2RecordMajorConfirm("invest", 400000, "扩冷库，你亲手拍板放行。")').ok).toBe(true);
  advance(g, 10); // 第 248 天
  changeLine(g, 600000);
  r = review(g);
  expect(r.history).toHaveLength(3);
  expect(r.history[1]).toMatchObject({ day: 238, untilDay: 248,
    oldLineYuan: 800000, newLineYuan: 300000, current: false });
  expect(r.history[1].stats.blocked).toEqual({ total: 2,
    byKind: { invest: 1, dividend: 1 }, byBand: { between: 1, always: 1 } });
  expect(r.history[1].stats.confirmed.total).toBe(1);
  expect(r.history[1].stats.passedDaily.total).toBe(1);
  expect(r.history[1].counterfactual).toMatchObject({ raised: false,
    wouldHaveBlockedUnderOld: 0, wouldNotHaveBlockedUnderOld: 1,
    confirmedInBetween: 1 });
  expect(r.history[0].stats.blocked.total).toBe(2); // 第一笔没被后来的事串上
  expect(r.history[2]).toMatchObject({ oldLineYuan: 300000, newLineYuan: 600000, current: true });

  // 总览与界面同一份历次，文案只写游戏世界的事
  expect(J(g, 'gvOverview()').majorLine.review.history).toHaveLength(3);
  const html = ev(g, 'governanceHTML()');
  expect(html).toContain('更早的改线');
  expect(html).toContain('2026年12月27日：金额线 ¥800,000 → ¥300,000（赞成 4、反对 0）');
  expect(html).toContain('拦到你面前 2 件');
  expect(html).toContain('若还按旧线 ¥800,000，拦下的里面有 1 件本不会拦到你面前');
  expect(html).toContain('2026年12月17日：金额线 ¥500,000 → ¥800,000（赞成 4、反对 0）');
  expect(html).toContain('若还按旧线 ¥500,000，有 1 件本会被拦下');
  expect(html).not.toMatch(ARCH);

  // 存档往返历次都在；另一局没读这份档不串
  const saved = ev(g, 'JSON.stringify(GAME.state.governance)');
  const g2 = fresh();
  expect(review(g2).history).toEqual([]);
  ev(g2, `GAME.state.governance = JSON.parse(${JSON.stringify(saved)});
    governanceRestore();`);
  expect(review(g2).history).toHaveLength(3);
  expect(review(g2).history[0].stats.blocked.total).toBe(2);
  expect(review(g2).history[2].current).toBe(true);
});

test('历次有界：改线二十五次只留最近二十次，线一笔接一笔', () => {
  const g = fresh(50000000);
  boardWithInd(g);
  for (let i = 0; i < 25; i++) {
    advance(g, 1);
    changeLine(g, i % 2 === 0 ? 800000 : 900000);
  }
  const r = review(g);
  expect(r.history).toHaveLength(20);
  expect(J(g, 'GAME.state.governance.majorLineReviewPast')).toHaveLength(19);
  // 留下的是第 6 次到第 25 次：最早一笔 800,000 → 900,000
  expect(r.history[0]).toMatchObject({ oldLineYuan: 800000, newLineYuan: 900000 });
  expect(r.history[19]).toMatchObject({ oldLineYuan: 900000, newLineYuan: 800000, current: true });
  for (let i = 1; i < r.history.length; i++) {
    expect(r.history[i].oldLineYuan).toBe(r.history[i - 1].newLineYuan);
    expect(r.history[i].day).toBeGreaterThan(r.history[i - 1].day);
    expect(r.history[i].approve).toBe(4);
  }
  // 读档自愈同样按上限收，不越攒越大
  ev(g, 'governanceRestore()');
  expect(review(g).history).toHaveLength(20);
  // 界面只摆最近三笔更早的改线，其余折起来
  const html = ev(g, 'governanceHTML()');
  expect(html).toContain('更早的改线');
  expect(html).toContain('再早的改线（16 次，点开看，再点收起）');
  expect(html).not.toMatch(ARCH);
});

test('旧档只有最近一笔：只摆那一笔不补造，下一次改线才收进历次', () => {
  const g = fresh();
  boardWithInd(g);
  changeLine(g, 800000);
  advance(g, 5);
  changeLine(g, 900000);
  const saved = JSON.parse(ev(g, 'JSON.stringify(GAME.state.governance)'));
  delete saved.majorLineReviewPast; // v2.71 的档：只有最近一笔
  delete saved.majorLineReview.approve; // 当时还没记票数
  delete saved.majorLineReview.oppose;
  const g2 = fresh();
  ev(g2, `GAME.state.governance = JSON.parse(${JSON.stringify(JSON.stringify(saved))});
    governanceRestore();`);
  let r = review(g2);
  // 改线留档里明明有更早一次（500,000 → 800,000），也不编它的复盘
  expect(r.history).toHaveLength(1);
  expect(r.history[0]).toMatchObject({ oldLineYuan: 800000, newLineYuan: 900000, current: true });
  expect(r.history[0].approve).toBe(4); // 票数按留档补，是当时真留下的数
  expect(r.history[0].oppose).toBe(0);
  expect(ev(g2, 'GAME.state.governance.majorLineReviewPast')).toBeUndefined(); // 只读不补键
  expect(ev(g2, 'governanceHTML()')).not.toContain('更早的改线');
  // 下一次改线通过：那一笔收进历次，更早的仍不出现
  advance(g2, 20);
  changeLine(g2, 600000);
  r = review(g2);
  expect(r.history).toHaveLength(2);
  expect(r.history[0]).toMatchObject({ oldLineYuan: 800000, newLineYuan: 900000, current: false });
  expect(r.history[1]).toMatchObject({ oldLineYuan: 900000, newLineYuan: 600000, current: true });
});

test('旧档连最近一笔都没记下：只留日子、两条线与票数，拦下放行暂无', () => {
  const g = fresh();
  boardWithInd(g);
  changeLine(g, 800000);
  const saved = JSON.parse(ev(g, 'JSON.stringify(GAME.state.governance)'));
  delete saved.majorLineReview; // v2.70 的档
  delete saved.majorLineReviewPast;
  const g2 = fresh();
  ev(g2, `GAME.state.governance = JSON.parse(${JSON.stringify(JSON.stringify(saved))});
    governanceRestore();`);
  let r = review(g2);
  expect(r).toMatchObject({ changed: true, stats: null, counterfactual: null });
  expect(r.history).toHaveLength(1);
  expect(r.history[0]).toMatchObject({ day: 214, oldLineYuan: 500000,
    newLineYuan: 800000, approve: 4, oppose: 0, recorded: false,
    stats: null, counterfactual: null, current: true });
  expect(r.history[0].note).toContain('当时没记下，暂无');
  expect(ev(g2, 'governanceHTML()')).not.toContain('更早的改线');
  // 下一次改线：那一次收进历次，仍明说没记下，不拿零冒充
  changeLine(g2, 900000);
  r = review(g2);
  expect(r.history).toHaveLength(2);
  expect(r.history[0]).toMatchObject({ oldLineYuan: 500000, newLineYuan: 800000,
    recorded: false, stats: null, counterfactual: null, current: false });
  expect(r.history[1]).toMatchObject({ oldLineYuan: 800000, newLineYuan: 900000, current: true });
  expect(r.stats.blocked.total).toBe(0);
  const html = ev(g2, 'governanceHTML()');
  expect(html).toContain('更早的改线');
  expect(html).toContain('当时没记下，暂无');
  expect(html).not.toMatch(ARCH);
  // 存档往返：没记下的那一笔原样留着
  const saved2 = ev(g2, 'JSON.stringify(GAME.state.governance)');
  const g3 = fresh();
  ev(g3, `GAME.state.governance = JSON.parse(${JSON.stringify(saved2)});
    governanceRestore();`);
  expect(review(g3).history[0]).toMatchObject({ recorded: false, stats: null });
});

test('历次账防串档：接不上眼下这笔整段不认，次数写坏自愈', () => {
  const g = fresh();
  boardWithInd(g);
  seedCandidate(g);
  appointBackstage(g);
  changeLine(g, 800000);
  expect(J(g, 'fdr2BackstageMajorGate("invest", 900000)').founderMustDecide).toBe(true);
  advance(g, 3);
  changeLine(g, 900000);
  const saved = ev(g, 'JSON.stringify(GAME.state.governance)');
  // 历次账的线被改得接不上眼下这笔：整段清掉，只摆最近一次
  const g2 = fresh();
  ev(g2, `GAME.state.governance = JSON.parse(${JSON.stringify(saved)});
    GAME.state.governance.majorLineReviewPast[0].newLineYuan = 700000;
    governanceRestore();`);
  expect(ev(g2, 'GAME.state.governance.majorLineReviewPast')).toBeUndefined();
  expect(review(g2).history).toHaveLength(1);
  expect(review(g2).history[0]).toMatchObject({ oldLineYuan: 800000, newLineYuan: 900000 });
  // 历次账次数写坏：只认非负整数与清单里的类别，总数重算
  const g3 = fresh();
  ev(g3, `GAME.state.governance = JSON.parse(${JSON.stringify(saved)});
    GAME.state.governance.majorLineReviewPast[0].blocked =
      { total: 999, byKind: { invest: 2.7, party: 50 }, byBand: { aboveBoth: 99, bogus: 5 } };
    governanceRestore();`);
  const r3 = review(g3);
  expect(r3.history).toHaveLength(2);
  expect(r3.history[0].stats.blocked).toEqual({ total: 2,
    byKind: { invest: 2 }, byBand: { aboveBoth: 2 } });
  // 眼下这笔不在场时历次账无从对照，整份不认
  const g4 = fresh();
  ev(g4, `GAME.state.governance = JSON.parse(${JSON.stringify(saved)});
    delete GAME.state.governance.majorLineReview;
    governanceRestore();`);
  expect(ev(g4, 'GAME.state.governance.majorLineReviewPast')).toBeUndefined();
  expect(review(g4).stats).toBeNull();
});
