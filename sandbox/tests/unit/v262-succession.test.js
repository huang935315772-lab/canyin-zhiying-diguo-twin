/* twin v2.62 · 代管结算懒结算与多期代管（组 2）：
 * ①查看传承/代管总览（HTML 渲染入口与总览）时，先幂等结算已到期
 *   未出成绩单的代管：成绩单、本事/见识涨幅按期满口径，导师审计费
 *   派时一次付清、收尾无尾款，重复查看不重复结算不重复扣钱。
 * ②同一人可连续多期（续派同一摊子或轮换到另一个真实摊子），每期
 *   独立快照与成绩单，累计期数与总成绩留档；不同人轮换同一摊子，
 *   前后任成绩可对照。无真实摊子明示拒绝不编，费用只扣个人账。 */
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
  ev(g, `GAME.state.money.cash = ${companyCash};`);
  return g;
}
const J = (g, code) => JSON.parse(ev(g, `JSON.stringify(${code})`));
const cash = g => ev(g, 'GAME.state.money.cash');
const bank = g => J(g, 'fdrOverview()').bankYuan;
const succ = g => J(g, 'fdr2SuccessionOverview()');
const setDay = (g, day) => ev(g, `GAME.state.time.day = ${day};`);
const settleLedgerCount = g => ev(g,
  "GAME.state.founderLife.ledger.filter(l => l.kind === 'succession' && l.note.includes('期满')).length");

function gradedExec(g, skipEnrolled = false) {
  if (!skipEnrolled) J(g, 'fdr2StartSuccessionPlan()');
  const exec = succ(g).pool.find(c => c.kind === 'exec' && !c.enrolled);
  expect(J(g, `fdr2EnrollSuccessor(${JSON.stringify(exec.id)})`).ok).toBe(true);
  const rot = J(g, `fdr2StartRotation(${JSON.stringify(exec.id)})`);
  J(g, `fdr2Tick(${rot.dueDay})`);
  setDay(g, rot.dueDay);
  const assess = J(g, `fdr2AssessSuccessor(${JSON.stringify(exec.id)})`);
  expect(assess.ok).toBe(true);
  expect(assess.grade).not.toBe('待培养');
  return { exec, assess, day: rot.dueDay };
}
function setupRegion(g, savingsGot = 100000) {
  ev(g, `GAME.state.region = { clusters: { gba: { active: true, sinceDay: 200, synergy: true,
    arrears: 0, feesPaid: 40000, savingsGot: ${savingsGot} } }, log: [], lastDay: 214, lastTickDay: 214, seq: 1 };`);
}
function setupOverseas(g, netCny = 200000) {
  ev(g, `GAME.state.overseas = { stores: [{ id: 'ov1', marketId: 'singapore', storeNo: 1, status: 'open',
    totals: { revenueCny: 900000, costCny: 700000, netCny: ${netCny} } }] };`);
}

test('默认开局零变化：查看总览与传承页不落键不动账，续期入口已挂上', () => {
  const g = fresh();
  expect(J(g, 'fdr2LazySettleDuePilots()')).toEqual([]);
  const o = succ(g);
  expect(o.pilots).toEqual([]);
  expect(o.pilotHistoryByTarget).toEqual([]);
  const html = ev(g, 'fdr2SuccessionHTML()');
  expect(html).toContain('代管试点');
  expect(html).toContain('眼下没有真能派去代管的摊子');
  expect(ev(g, 'GAME.state.founderLife')).toBeUndefined();
  expect(cash(g)).toBe(1000000);
  expect(bank(g)).toBe(1500000);
  expect(ev(g, 'typeof GAME.mut.founder.renewSuccessionPilot')).toBe('function');
  expect(ev(g, 'typeof fdr2LazySettleDuePilots')).toBe('function');
  expect(ev(g, 'typeof fdr2RenewSuccessionPilot')).toBe('function');
});

test('懒结算：到期后不走日界、只看总览就出成绩单，重复看不双算不重复扣钱', () => {
  const g = fresh();
  const { exec } = gradedExec(g);
  setupRegion(g, 100000);
  const abilityBefore = succ(g).candidates[0].ability;
  const pilot = J(g, `fdr2StartSuccessionPilot(${JSON.stringify(exec.id)}, "region:gba")`);
  expect(pilot).toMatchObject({ ok: true, termForCandidate: 1, termForTarget: 1, feeYuan: 45000 });
  const bankAfterStart = bank(g);
  // 还没到期时看总览，不提前结算
  setDay(g, pilot.dueDay - 1);
  expect(succ(g).pilots[0].status).toBe('代管中');
  // 到期后过了 10 天也没走日界，这一片协同又省下 6 万
  ev(g, 'GAME.state.region.clusters.gba.savingsGot = 160000;');
  setDay(g, pilot.dueDay + 10);
  const o = succ(g); // 只查看总览，懒结算
  const done = o.pilots[0];
  expect(done.status).toBe('已期满');
  expect(done.endDay).toBe(pilot.dueDay);
  expect(done.settledDay).toBe(pilot.dueDay + 10);
  expect(done.before.headlineYuan).toBe(100000);
  expect(done.after.headlineYuan).toBe(160000);
  expect(done.report.headlineDeltaYuan).toBe(60000);
  expect(done.report.abilityGain).toBe(2);
  expect(done.feeTailYuan).toBe(0); // 导师审计费派时付清，收尾无尾款
  expect(done.report.feeTailYuan).toBe(0);
  expect(done.report.note).toContain('收尾不再另扣');
  expect(o.candidates[0].ability).toBe(abilityBefore + 2);
  expect(o.candidates[0]).toMatchObject({ pilotTermCount: 1, pilotSettledCount: 1, pilotTotalScore: done.report.score });
  expect(bank(g)).toBe(bankAfterStart); // 懒结算没再扣个人账
  expect(cash(g)).toBe(1000000);
  expect(settleLedgerCount(g)).toBe(1);
  // 重复查看总览、打开传承页、再调懒结算，都不重复结算
  succ(g);
  ev(g, 'fdr2SuccessionHTML()');
  expect(J(g, 'fdr2LazySettleDuePilots()')).toEqual([]);
  expect(succ(g).candidates[0].ability).toBe(abilityBefore + 2);
  expect(bank(g)).toBe(bankAfterStart);
  expect(settleLedgerCount(g)).toBe(1);
  // 之后日界再推进，也不重复出成绩单
  const tick = J(g, `fdr2Tick(${pilot.dueDay + 11})`);
  expect(tick.successionPilots).toBeUndefined();
  expect(succ(g).candidates[0].ability).toBe(abilityBefore + 2);
  expect(cash(g)).toBe(1000000);
});

test('懒结算走既有 HTML 入口：只打开传承页就结算，文案写清期数与续派', () => {
  const g = fresh();
  const { exec } = gradedExec(g);
  setupRegion(g);
  const pilot = J(g, `fdr2StartSuccessionPilot(${JSON.stringify(exec.id)}, "region:gba")`);
  const bankAfterStart = bank(g);
  setDay(g, pilot.dueDay);
  const html = ev(g, 'fdr2SuccessionHTML()'); // 不先看总览、不走日界
  expect(html).toContain('第 1 期');
  expect(html).toContain('已期满');
  expect(html).toContain('成绩单');
  expect(html).toContain('已代管 1 期');
  expect(html).toContain('再派一期到同一摊子');
  expect(html).toContain('data-fdr-act="succ-pilot-renew"');
  expect(succ(g).pilots[0].status).toBe('已期满');
  ev(g, 'fdr2SuccessionHTML()');
  expect(bank(g)).toBe(bankAfterStart);
  expect(settleLedgerCount(g)).toBe(1);
  expect(cash(g)).toBe(1000000);
});

test('多期代管：同一人续派同一摊子再轮换海外店，每期独立快照、累计留档', () => {
  const g = fresh();
  const { exec } = gradedExec(g);
  setupRegion(g, 100000);
  setupOverseas(g, 200000);
  const bankBefore = bank(g);
  // 第 1 期：区域总部
  const p1 = J(g, `fdr2StartSuccessionPilot(${JSON.stringify(exec.id)}, "region:gba")`);
  expect(p1).toMatchObject({ ok: true, termForCandidate: 1, termForTarget: 1 });
  expect(p1.before.headlineYuan).toBe(100000);
  ev(g, 'GAME.state.region.clusters.gba.savingsGot = 150000;');
  setDay(g, p1.dueDay);
  expect(succ(g).pilots[0].report.headlineDeltaYuan).toBe(50000);
  // 第 2 期：续派同一摊子，快照按续派那天重新记
  const p2 = J(g, `GAME.mut.founder.renewSuccessionPilot(${JSON.stringify(p1.pilotId)})`);
  expect(p2).toMatchObject({ ok: true, termForCandidate: 2, termForTarget: 2, rotated: false, feeYuan: 45000 });
  expect(p2.renewedFromPilotId).toBe(p1.pilotId);
  expect(p2.previousScore).toBe(succ(g).pilots[0].report.score);
  expect(p2.before.headlineYuan).toBe(150000);
  expect(p2.prevTargetPilot.score).toBe(p2.previousScore);
  ev(g, 'GAME.state.region.clusters.gba.savingsGot = 190000;');
  setDay(g, p2.dueDay + 3); // 过期未结算，续期入口先懒结算上一期
  // 第 3 期：轮换到海外店
  const p3 = J(g, `fdr2RenewSuccessionPilot(${JSON.stringify(p2.pilotId)}, "overseas:ov1")`);
  expect(p3).toMatchObject({ ok: true, termForCandidate: 3, termForTarget: 1, rotated: true });
  expect(p3.before.headlineYuan).toBe(200000);
  const mid = succ(g);
  expect(mid.pilots.map(p => p.status)).toEqual(['已期满', '已期满', '代管中']);
  expect(mid.pilots[1].before.headlineYuan).toBe(150000);
  expect(mid.pilots[1].after.headlineYuan).toBe(190000);
  expect(mid.pilots[1].report.headlineDeltaYuan).toBe(40000);
  ev(g, 'GAME.state.overseas.stores[0].totals.netCny = 260000;');
  setDay(g, p3.dueDay);
  const o = succ(g);
  const cand = o.candidates[0];
  expect(cand.pilotTermCount).toBe(3);
  expect(cand.pilotSettledCount).toBe(3);
  expect(cand.pilotHistory.map(r => r.termForCandidate)).toEqual([1, 2, 3]);
  expect(cand.pilotHistory.map(r => r.targetId)).toEqual(['region:gba', 'region:gba', 'overseas:ov1']);
  expect(cand.pilotTotalScore).toBe(cand.pilotHistory.reduce((n, r) => n + r.score, 0));
  expect(cand.pilotAvgScore).toBe(Math.round(cand.pilotTotalScore / 3 * 10) / 10);
  expect(cand.pilotBestScore).toBe(Math.max(...cand.pilotHistory.map(r => r.score)));
  expect(o.pilots[2].report.headlineDeltaYuan).toBe(60000);
  // 区域总部两任都是他，前后任对照留档
  const regionHist = o.pilotHistoryByTarget.find(x => x.targetId === 'region:gba');
  expect(regionHist.terms.map(r => r.termForTarget)).toEqual([1, 2]);
  const html = ev(g, 'fdr2SuccessionHTML()');
  expect(html).toContain('已代管 3 期');
  expect(html).toContain('前后任对照');
  // 三期费用全扣个人账，公司现金没动
  expect(bank(g)).toBe(bankBefore - 3 * 45000);
  expect(cash(g)).toBe(1000000);
});

test('换人轮换同一摊子：前后任成绩可对照，上一任还能再续一期', () => {
  const g = fresh();
  const a = gradedExec(g);
  const b = gradedExec(g, true);
  expect(b.exec.id).not.toBe(a.exec.id);
  setupRegion(g, 100000);
  const bankBefore = bank(g);
  const p1 = J(g, `fdr2StartSuccessionPilot(${JSON.stringify(a.exec.id)}, "region:gba")`);
  setDay(g, p1.dueDay);
  const first = succ(g).pilots[0];
  expect(first.status).toBe('已期满');
  // 换第二个人代管同一摊子
  const p2 = J(g, `fdr2StartSuccessionPilot(${JSON.stringify(b.exec.id)}, "region:gba")`);
  expect(p2).toMatchObject({ ok: true, termForCandidate: 1, termForTarget: 2 });
  expect(p2.prevTargetPilot.candidateId).toBe(a.exec.id);
  expect(p2.prevTargetPilot.score).toBe(first.report.score);
  ev(g, 'GAME.state.region.clusters.gba.savingsGot = 130000;');
  setDay(g, p2.dueDay);
  const o = succ(g);
  const hist = o.pilotHistoryByTarget.find(x => x.targetId === 'region:gba');
  expect(hist.terms.map(r => r.candidateName)).toEqual([a.exec.name, b.exec.name]);
  expect(hist.terms.map(r => r.termForTarget)).toEqual([1, 2]);
  expect(hist.terms.every(r => r.score != null)).toBe(true);
  const target = o.pilotTargets.find(t => t.id === 'region:gba');
  expect(target.termCount).toBe(2);
  expect(target.lastPilot.candidateId).toBe(b.exec.id);
  expect(target.history).toHaveLength(2);
  const html = ev(g, 'fdr2SuccessionHTML()');
  expect(html).toContain('前后任对照');
  expect(html).toContain(a.exec.name);
  expect(html).toContain(b.exec.name);
  // 上一任再续一期回来：他的第 2 期、这一摊的第 3 任
  const p3 = J(g, `fdr2RenewSuccessionPilot(${JSON.stringify(p1.pilotId)})`);
  expect(p3).toMatchObject({ ok: true, termForCandidate: 2, termForTarget: 3, rotated: false });
  expect(p3.prevTargetPilot.candidateId).toBe(b.exec.id);
  expect(bank(g)).toBe(bankBefore - 3 * 45000);
  expect(cash(g)).toBe(1000000);
});

test('到期未结算直接再派：先懒结算上一期，不被「正在代管」误拦', () => {
  const g = fresh();
  const { exec } = gradedExec(g);
  setupRegion(g);
  const p1 = J(g, `fdr2StartSuccessionPilot(${JSON.stringify(exec.id)}, "region:gba")`);
  const abilityAfterStart = succ(g).candidates[0].ability;
  setDay(g, p1.dueDay + 5); // 没看总览、没走日界
  const p2 = J(g, `fdr2StartSuccessionPilot(${JSON.stringify(exec.id)}, "region:gba")`);
  expect(p2).toMatchObject({ ok: true, termForCandidate: 2, termForTarget: 2 });
  const o = succ(g);
  expect(o.pilots[0].status).toBe('已期满');
  expect(o.pilots[1].status).toBe('代管中');
  expect(o.candidates[0].ability).toBe(abilityAfterStart + 2); // 只涨一次
  expect(settleLedgerCount(g)).toBe(1);
  // 还在代管中就续期，被明示拒绝
  const early = J(g, `fdr2RenewSuccessionPilot(${JSON.stringify(p2.pilotId)})`);
  expect(early.ok).toBe(false);
  expect(early.reason).toContain('还没到期');
  expect(cash(g)).toBe(1000000);
});

test('无真实摊子续期明示拒绝不编；个人账户不够续期零副作用', () => {
  const g = fresh();
  const { exec } = gradedExec(g);
  setupRegion(g);
  const p1 = J(g, `fdr2StartSuccessionPilot(${JSON.stringify(exec.id)}, "region:gba")`);
  setDay(g, p1.dueDay);
  succ(g);
  // 摊子没了：续同一摊子、换一个不存在的摊子都拒绝，不编新摊子
  ev(g, 'delete GAME.state.region;');
  const bankBefore = bank(g);
  const gone = J(g, `fdr2RenewSuccessionPilot(${JSON.stringify(p1.pilotId)})`);
  expect(gone.ok).toBe(false);
  expect(gone.reason).toContain('没有真能派去代管的摊子');
  const fake = J(g, `fdr2RenewSuccessionPilot(${JSON.stringify(p1.pilotId)}, "region:yrd")`);
  expect(fake.ok).toBe(false);
  expect(succ(g).pilots).toHaveLength(1);
  expect(bank(g)).toBe(bankBefore);
  expect(cash(g)).toBe(1000000);
  // 摊子回来了但个人账户不够：拒绝且不新增一期
  setupRegion(g);
  ev(g, 'capState().accounts.founder.bankC = 1000000;'); // 个人账户只剩 ¥10,000
  const short = J(g, `fdr2RenewSuccessionPilot(${JSON.stringify(p1.pilotId)})`);
  expect(short.ok).toBe(false);
  expect(short.reason).toContain('个人账户余额不够');
  expect(succ(g).pilots).toHaveLength(1);
  expect(cash(g)).toBe(1000000);
});

test('旧档懒补齐：没有期数字段的代管留档按顺序补齐，到期那期查看时结算', () => {
  const g = fresh();
  setupRegion(g, 160000);
  const bankBefore = bank(g);
  ev(g, `GAME.state.founderLife = {
    seq: 0, assets: [], debts: [], ledger: [], related: [], relatedWarnings: [],
    taxHist: [], bonusYears: {}, reputationHit: 0, lastTickDay: null, lastMonthlyKey: '',
    legacy: { will: null, gifts: [], trust: null, familyEquityPct: 0,
      succession: {
        plan: { startedDay: 100, planB: null, candidates: [
          { id: 'child-1', kind: 'child', refId: 'child-1', name: '小满', enrolledDay: 100,
            rotations: [], assessments: [{ day: 120, score: 70, grade: '可担一面' }],
            grade: '可担一面', lastAssessDay: 120 } ] },
        charterExec: [], charterReviews: [], allocTarget: null, rebalanceHist: [],
        pilots: [
          { id: 'pilot-old-1', candidateId: 'child-1', candidateName: '小满',
            targetId: 'region:gba', targetKind: 'region', targetName: '粤港澳大湾区区域总部',
            startDay: 20, dueDay: 110, endDay: 110, status: '已期满', feeYuan: 45000, refundYuan: 0,
            before: { headlineLabel: '区域协同省下的钱（累计）', headlineYuan: 50000, lines: [] },
            after: { headlineLabel: '区域协同省下的钱（累计）', headlineYuan: 90000, lines: [] },
            report: { score: 66, headlineDeltaYuan: 40000, abilityGain: 3, horizonGain: 3, note: '旧成绩单' } },
          { id: 'pilot-old-2', candidateId: 'child-1', candidateName: '小满',
            targetId: 'region:gba', targetKind: 'region', targetName: '粤港澳大湾区区域总部',
            startDay: 124, dueDay: 214, endDay: null, status: '代管中', feeYuan: 45000, refundYuan: 0,
            before: { headlineLabel: '区域协同省下的钱（累计）', headlineYuan: 100000, lines: [] },
            after: null, report: null } ],
        boardEvals: [], familyMeetings: [] } }
  };`);
  // 第 214 天查看总览：第 2 期到期懒结算，期数按留档顺序补齐
  const o = succ(g);
  expect(o.pilots.map(p => p.termForCandidate)).toEqual([1, 2]);
  expect(o.pilots.map(p => p.termForTarget)).toEqual([1, 2]);
  expect(o.pilots[1].prevCandidatePilotId).toBe('pilot-old-1');
  expect(o.pilots[1].prevTargetPilotId).toBe('pilot-old-1');
  expect(o.pilots[1].status).toBe('已期满');
  expect(o.pilots[1].report.headlineDeltaYuan).toBe(60000);
  expect(o.pilots[1].report.abilityGain).toBe(3); // 孩子担满一期，本事见识各涨 3
  expect(o.pilots[1].report.horizonGain).toBe(3);
  expect(o.pilots[1].feeTailYuan).toBe(0);
  const cand = o.candidates[0];
  expect(cand.pilotTermCount).toBe(2);
  expect(cand.pilotSettledCount).toBe(2);
  expect(cand.pilotTotalScore).toBe(66 + o.pilots[1].report.score);
  expect(cand.ability).toBe(55); // 种子 52 + 3，只涨这一期
  expect(cand.horizon).toBe(43); // 种子 40 + 3
  expect(bank(g)).toBe(bankBefore);
  expect(cash(g)).toBe(1000000);
  // 重复查看不重复涨
  expect(succ(g).candidates[0].ability).toBe(55);
  expect(bank(g)).toBe(bankBefore);
});
