/* twin v2.70 · 董事会决议调整大事金额线：
 * 现行线 ¥500,000 不变、默认开局零变化；立了董事会才
 * 能提议改线（只许 ¥100,000–¥2,000,000、整元），走
 * 既有上会表决（开会真扣、各席按立场投票），通过当
 * 场生效、没通过线不动，旧线/新线/日子/票数进留档
 * 与决策历史；没立董事会与非法金额一律拒绝零副作用。
 * 改线后董事会判定与创始人大事清单/判定/自检全读
 * governanceMajorLineYuan() 自动跟新线。新线随
 * governance 域保存（format 1），旧档可读、坏档自愈、
 * 不串档。加载同 v250 / v269。 */
import { test, expect } from 'vitest';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createGame, ev } from './harness.js';
import { createGameWithNewMods } from './newmods-harness.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const load = (g, f) => runInContext(fs.readFileSync(path.join(SB, f), 'utf8'), g, { filename: f });
const J = (g, code) => JSON.parse(ev(g, `JSON.stringify(${code})`));
const cash = g => ev(g, 'GAME.state.money.cash');
const line = g => ev(g, 'governanceMajorLineYuan()');
const ARCH = /状态机|决策引擎|规则引擎|模型口径|内部模型|工作台皮肤|LLM|GOAP|单一出口|懒结算|防串档/;

function newGame(cashYuan = 2000000) {
  const g = createGame();
  load(g, 'history/history.js');
  load(g, 'governance.js');
  ev(g, `GAME.state.money.cash = ${cashYuan};
    GAME.state.capital = { equityStruct: { founderPct: 78, investorPct: 10, platformPct: 12 } };`);
  return g;
}
function boardWithInd(g) {
  ev(g, `GAME.mut.governance.establishBoard();
         GAME.mut.governance.appointIndependent('chen');`);
}

test('默认开局零变化：线仍 ¥500,000，没立董事会改不了线并明示', () => {
  const g = newGame();
  expect(line(g)).toBe(500000);
  expect(ev(g, 'GAME.sel.governanceMajorLine()')).toBe(500000);
  expect(ev(g, 'typeof GAME.mut.governance.proposeMajorLine')).toBe('function');
  const ov = J(g, 'gvOverview()');
  expect(ov.majorLineYuan).toBe(500000);
  expect(ov.majorLine).toMatchObject({ yuan: 500000, minYuan: 100000,
    maxYuan: 2000000, canPropose: false, pending: null, hist: [] });
  const r = J(g, 'GAME.mut.governance.proposeMajorLine(800000)');
  expect(r.ok).toBe(false);
  expect(r.reason).toContain('还没有董事会');
  expect(r.reason).toContain('满 ¥500,000 算大事');
  const html = ev(g, 'governanceHTML()');
  expect(html).toContain('投资满 ¥500,000 算大事');
  expect(html).toContain('表决通过才能调');
  expect(html).not.toContain('data-gv-majorline');
  expect(html).not.toMatch(ARCH);
  expect(ev(g, 'GAME.state.governance')).toBeUndefined(); // 拒绝不落键
  expect(cash(g)).toBe(2000000);
});

test('非法金额拒绝零副作用：越界、非整元、非数字、同线、重复提议', () => {
  const g = newGame();
  boardWithInd(g); // 现金 2000000-60000-15000
  const saved0 = ev(g, 'JSON.stringify(GAME.state.governance)');
  for (const bad of ['99999', '2000001', '0', '-500000', '800000.5',
    '"800000"', 'null', 'undefined', 'NaN', 'Infinity']) {
    const r = J(g, `gvProposeMajorLine(${bad})`);
    expect(r.ok).toBe(false);
    expect(r.reason).toContain('¥100,000');
    expect(r.reason).toContain('¥2,000,000');
  }
  expect(J(g, 'gvProposeMajorLine(500000)').reason).toContain('本来就是');
  // 通用议案口不许绕过校验直接塞改线议案
  expect(J(g, `gvPropose('majorline', '偷偷改线', 2000000)`).ok).toBe(false);
  expect(ev(g, 'JSON.stringify(GAME.state.governance)')).toBe(saved0);
  expect(line(g)).toBe(500000);
  expect(cash(g)).toBe(1925000);
  // 桌上已有一项待表决时不能再提第二项
  expect(J(g, 'gvProposeMajorLine(800000)').ok).toBe(true);
  const dup = J(g, 'gvProposeMajorLine(900000)');
  expect(dup.ok).toBe(false);
  expect(dup.reason).toContain('等着表决');
  expect(J(g, 'GAME.state.governance.proposals').length).toBe(1);
  expect(line(g)).toBe(500000); // 提议不改线
});

test('表决通过当场生效：判定跟新线，旧线/新线/日子/票数全留痕', () => {
  const g = newGame();
  boardWithInd(g);
  const p = J(g, 'GAME.mut.governance.proposeMajorLine(800000)');
  expect(p).toMatchObject({ ok: true, oldLineYuan: 500000, newLineYuan: 800000 });
  expect(p.proposal).toMatchObject({ kind: 'majorline', amount: 800000,
    major: true, status: 'pending' });
  expect(p.proposal.title).toContain('从 ¥500,000 调到 ¥800,000');
  // 表决前仍按旧线拦
  expect(line(g)).toBe(500000);
  expect(J(g, `governanceMajorGate('invest', 700000)`))
    .toMatchObject({ allowed: false, required: true });
  const m = J(g, 'GAME.mut.governance.holdMeeting()');
  expect(m.ok).toBe(true);
  expect(m.cost).toBe(30000); // 开会照旧真扣
  expect(cash(g)).toBe(1925000 - 30000);
  expect(m.decided[0]).toMatchObject({ kind: 'majorline', status: 'approved',
    approve: 4, oppose: 0, decidedDay: 214, validUntilDay: null, consumedDay: 214 });
  // 生效：读口、判定、拦截全跟新线
  expect(line(g)).toBe(800000);
  expect(ev(g, 'GAME.sel.governanceMajorLine()')).toBe(800000);
  expect(ev(g, 'gvIsMajor("invest", 799999)')).toBe(false);
  expect(ev(g, 'gvIsMajor("invest", 800000)')).toBe(true);
  expect(J(g, `governanceMajorGate('invest', 700000)`))
    .toMatchObject({ allowed: true, required: false });
  expect(J(g, `governanceMajorGate('invest', 800000)`))
    .toMatchObject({ allowed: false, required: true });
  // 改线议案不是执行凭证，销账口不认
  expect(J(g, `GAME.mut.governance.consumeMajor('majorline', 800000)`).ok).toBe(false);
  expect(line(g)).toBe(800000);
  // 留档：本域状态、改线留档、本域决策、决策历史
  const st = J(g, 'GAME.state.governance');
  expect(st.majorLineYuan).toBe(800000);
  expect(st.majorLineHist).toEqual([{ day: 214, proposalId: p.proposal.id,
    oldLineYuan: 500000, newLineYuan: 800000, passed: true, approve: 4, oppose: 0 }]);
  expect(st.decisions[0]).toMatchObject({ kind: 'majorline', passed: true,
    oldLineYuan: 500000, newLineYuan: 800000, amount: 800000 });
  expect(st.decisions[0].detail).toContain('从今往后投资满 ¥800,000');
  const hist = J(g, 'GAME.state.history.decisions');
  expect(hist.length).toBe(1);
  expect(hist[0].kind).toBe('组织');
  expect(hist[0].title).toContain('把大事金额线从 ¥500,000 调到 ¥800,000');
  expect(hist[0].title).toContain('通过');
  // 总览与界面摆新线、改线入口与留档
  const ov = J(g, 'gvOverview()');
  expect(ov.majorLine).toMatchObject({ yuan: 800000, canPropose: true, pending: null });
  expect(ov.majorLine.hist.length).toBe(1);
  const html = ev(g, 'governanceHTML()');
  expect(html).toContain('大事金额线');
  expect(html).toContain('投资满 ¥800,000 算大事');
  expect(html).toContain('id="gvMajorLine"');
  expect(html).toContain('data-gv-majorline="1"');
  expect(html).toContain('¥500,000 → ¥800,000，通过，已生效');
  expect(html).not.toMatch(ARCH);
});

test('表决否决线不动：抬到 ¥2,000,000 平票不过，之后可再提议压线', () => {
  const g = newGame();
  boardWithInd(g);
  expect(J(g, 'gvProposeMajorLine(2000000)').ok).toBe(true); // 上限本身合法
  const m = J(g, 'gvHoldBoardMeeting()');
  // 投资人怕大事绕过董事会、独立董事嫌一回抬太猛；创始人与员工代表赞成，平票不过
  expect(m.decided[0]).toMatchObject({ status: 'rejected', approve: 2, oppose: 2 });
  expect(m.decided[0].votes.find(v => v.seatType === 'investor').why).toContain('绕过董事会');
  expect(m.decided[0].votes.find(v => v.seatType === 'independent').why).toContain('太猛');
  expect(line(g)).toBe(500000);
  expect(ev(g, 'GAME.state.governance.majorLineYuan')).toBeUndefined();
  const st = J(g, 'GAME.state.governance');
  expect(st.majorLineHist[0]).toMatchObject({ day: 214, oldLineYuan: 500000,
    newLineYuan: 2000000, passed: false, approve: 2, oppose: 2 });
  expect(st.decisions[0].detail).toContain('金额线还是满 ¥500,000');
  expect(J(g, 'GAME.state.history.decisions')[0].title).toContain('未通过');
  expect(J(g, `governanceMajorGate('invest', 600000)`).allowed).toBe(false);
  // 否决后可重新提议：压到 ¥300,000 把关更严，四席全赞成
  expect(J(g, 'gvProposeMajorLine(300000)').ok).toBe(true);
  const m2 = J(g, 'gvHoldBoardMeeting()');
  expect(m2.decided[0]).toMatchObject({ status: 'approved', approve: 4, oppose: 0 });
  expect(line(g)).toBe(300000);
  expect(ev(g, 'gvIsMajor("invest", 300000)')).toBe(true);
  expect(J(g, 'GAME.state.governance.majorLineHist').length).toBe(2);
});

test('各席立场：压到下限员工代表反对、欠账时独立董事不松口', () => {
  const g = newGame();
  boardWithInd(g);
  expect(J(g, 'gvProposeMajorLine(100000)').ok).toBe(true); // 下限本身合法
  const m = J(g, 'gvHoldBoardMeeting()');
  expect(m.decided[0]).toMatchObject({ status: 'approved', approve: 3, oppose: 1 });
  expect(m.decided[0].votes.find(v => v.seatType === 'employee').why).toContain('等不起');
  expect(line(g)).toBe(100000);
  // 欠着费时抬线：独立董事反对，其余赞成，仍通过但票数留痕
  ev(g, 'GAME.state.governance.arrears = 10000;');
  expect(J(g, 'gvProposeMajorLine(500000)').ok).toBe(true);
  const m2 = J(g, 'gvHoldBoardMeeting()');
  expect(m2.decided[0]).toMatchObject({ status: 'approved', approve: 3, oppose: 1 });
  expect(m2.decided[0].votes.find(v => v.seatType === 'independent').why).toContain('欠着');
  expect(line(g)).toBe(500000);
});

test('开会钱不够：改线议案原样留桌上，线不动、零副作用', () => {
  const g = newGame();
  boardWithInd(g);
  expect(J(g, 'gvProposeMajorLine(800000)').ok).toBe(true);
  ev(g, 'GAME.state.money.cash = 10000;');
  const m = J(g, 'gvHoldBoardMeeting()');
  expect(m.ok).toBe(false);
  expect(m.reason).toContain('现金不够');
  expect(line(g)).toBe(500000);
  expect(J(g, 'gvOverview()').majorLine.pending.newLineYuan).toBe(800000);
  expect(cash(g)).toBe(10000);
  ev(g, 'GAME.state.money.cash = 2000000;');
  expect(J(g, 'gvHoldBoardMeeting()').decided[0].status).toBe('approved');
  expect(line(g)).toBe(800000);
});

test('创始人大事清单/判定/自检自动跟新线（任命卡同口径）', () => {
  const g = createGameWithNewMods();
  load(g, 'history/history.js');
  load(g, 'governance.js');
  load(g, 'founder/founder.js');
  load(g, 'founder/founder2.js');
  load(g, 'founder/founder-ui.js');
  ev(g, `GAME.state.money.cash = 2000000;
    GAME.state.capital = GAME.state.capital || {};
    GAME.state.capital.equityStruct = { founderPct: 78, investorPct: 10, platformPct: 12 };`);
  boardWithInd(g);
  const succ = () => J(g, 'fdr2SuccessionOverview()');
  expect(succ().majorMatters.investLineYuan).toBe(500000);
  expect(J(g, 'gvProposeMajorLine(800000)').ok).toBe(true);
  expect(succ().majorMatters.investLineYuan).toBe(500000); // 表决前不跟
  expect(J(g, 'gvHoldBoardMeeting()').decided[0].status).toBe('approved');
  const view = succ().majorMatters;
  expect(view.investLineYuan).toBe(800000);
  expect(view.items.find(i => i.kind === 'invest').note).toBe('满 ¥800,000 算大事');
  expect(view.items.find(i => i.kind === 'contingent').note).toBe('敞口满 ¥800,000 算大事');
  expect(J(g, 'fdr2BackstageMajorGate("invest", 700000)'))
    .toMatchObject({ major: false, investLineYuan: 800000 });
  expect(J(g, 'fdr2BackstageMajorGate("invest", 800000)').major).toBe(true);
  const chk = J(g, 'fdr2MajorMattersSelfCheck()');
  expect(chk).toMatchObject({ ok: true, problems: [],
    investLineYuan: 800000, expectedLineYuan: 800000 });
  // 任命卡上摆的清单文案也读新线（摆一位可接班的候选人，任命后退居二线）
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
        familyMeetings: [] } } };
    var v = _fdr2Ensure(); v.life.members.forEach(function (m) {
      if (m.id === "child-1") m.ability = 85; });`);
  const appt = J(g, 'fdr2AppointSuccessor("child-1", "vice-chair")');
  expect(appt.ok).toBe(true);
  ev(g, `GAME.state.time.day = ${appt.effectiveDay};`);
  expect(succ().appointment.status).toBe('在任');
  expect(J(g, 'fdr2SetFounderBackstage(true)').ok).toBe(true);
  expect(succ().majorMatters.investLineYuan).toBe(800000);
  const html = ev(g, 'fdr2SuccessionHTML()');
  expect(html).toContain('满 ¥800,000 算大事');
  expect(html).not.toContain('满 ¥500,000 算大事');
  expect(html).not.toMatch(ARCH);
});

test('存档往返防串档：新线与待表决议案随域走，旧档可读、坏档自愈', () => {
  const g = newGame();
  boardWithInd(g);
  J(g, 'gvProposeMajorLine(800000)');
  J(g, 'gvHoldBoardMeeting()');
  J(g, 'gvProposeMajorLine(900000)'); // 待表决议案一并存
  const saved = ev(g, 'JSON.stringify(GAME.state.governance)');
  // 另一局没读这份档：线仍是现行线，不串档
  const fresh = newGame();
  expect(line(fresh)).toBe(500000);
  expect(ev(fresh, 'GAME.state.governance')).toBeUndefined();
  // 读档回来：新线、留档、待表决议案都在，表决照常生效
  const g2 = newGame();
  ev(g2, `GAME.state.governance = JSON.parse(${JSON.stringify(saved)});
    governanceRestore();`);
  expect(line(g2)).toBe(800000);
  expect(J(g2, 'gvOverview()').majorLine.hist.length).toBe(1);
  expect(J(g2, 'gvOverview()').majorLine.pending.newLineYuan).toBe(900000);
  expect(J(g2, 'gvHoldBoardMeeting()').decided[0])
    .toMatchObject({ status: 'approved', oldLineYuan: 800000, newLineYuan: 900000 });
  expect(line(g2)).toBe(900000);
  // 旧档没有改线字段：照常读，现行线不变
  const g3 = newGame();
  ev(g3, `GAME.state.governance = { board: null, supervisory: null, proposals: [],
      meetings: [], decisions: [], arrears: 0, lastDay: 214, seq: 0, log: [] };
    governanceRestore();`);
  expect(line(g3)).toBe(500000);
  expect(J(g3, 'gvOverview()').majorLine.hist).toEqual([]);
  // 坏档：线越界/写坏、留档混入垃圾、待表决议案新线非法，全自愈不崩
  const g4 = newGame();
  boardWithInd(g4);
  ev(g4, `GAME.state.governance.majorLineYuan = 99999999;
    GAME.state.governance.majorLineHist = [
      { day: 200, oldLineYuan: 500000, newLineYuan: 800000, passed: true, approve: 4, oppose: 0 },
      { day: '坏', newLineYuan: '八十万' }, null, '垃圾' ];
    GAME.state.governance.proposals.push({ id: 'gvp-x', kind: 'majorline',
      title: '把线调到天价', amount: 99999999, newLineYuan: 99999999,
      status: 'pending', votes: [], approve: 0, oppose: 0 });
    governanceRestore();`);
  expect(line(g4)).toBe(500000);
  expect(J(g4, 'GAME.state.governance.majorLineHist').length).toBe(1);
  expect(J(g4, 'GAME.state.governance.proposals').length).toBe(0);
  expect(ev(g4, 'GAME.state.governance.majorLineYuan')).toBeUndefined();
});
