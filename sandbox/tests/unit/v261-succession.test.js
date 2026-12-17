/* twin v2.61 · 接班人实战（组 2）：
 * ①代管试点：考核到「可担一面」以上才派得出去，代管真实区域总部/
 *   子公司/海外店 90 天，没有真实对象明示拒绝不编摊子；期满成绩单
 *   前后对照、本事真涨；导师审计费只扣个人账，提前叫停按天结算退回。
 * ②董事会评估：有董事会请董事会、没立明示改走家族评估（结论封顶
 *   「接班梯队」），结论改接班定级并被宪章复盘只读消费。
 * ③家族会议：议题读真实状态、决议留档、真扣个人账、半年冷却防刷。
 * 全部亲手开启、默认开局零变化、只动个人账绝不动公司现金。 */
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

/* 头部高管走完一站轮岗并考核过关，返回候选人与考核结果 */
function gradedExec(g) {
  J(g, 'fdr2StartSuccessionPlan()');
  const exec = succ(g).pool.find(c => c.kind === 'exec');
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

test('默认开局零变化：没试点没评估没会议，查看不落键不动两本账', () => {
  const g = fresh();
  const o = succ(g);
  expect(o.pilots).toEqual([]);
  expect(o.boardEvals).toEqual([]);
  expect(o.familyMeetings).toEqual([]);
  expect(o.pilotTargets).toEqual([]); // 没区域没子公司没海外店，不编摊子
  expect(o.board.hasBoard).toBe(false);
  const html = ev(g, 'fdr2SuccessionHTML()');
  expect(html).toContain('代管试点');
  expect(html).toContain('家族会议');
  expect(html).toContain('眼下没有真能派去代管的摊子');
  // 没计划没家族办公室，开家族会议被拒且零副作用
  expect(J(g, 'fdr2HoldFamilyMeeting()').ok).toBe(false);
  expect(ev(g, 'GAME.state.founderLife')).toBeUndefined();
  expect(cash(g)).toBe(1000000);
  expect(bank(g)).toBe(1500000);
  for (const fn of ['startSuccessionPilot', 'stopSuccessionPilot', 'boardEvalSuccessor', 'holdFamilyMeeting']) {
    expect(ev(g, `typeof GAME.mut.founder.${fn}`)).toBe('function');
  }
  expect(ev(g, 'typeof GAME.sel.fdrPilotTargets')).toBe('function');
});

test('代管门槛与拒绝：没定级派不出去、没真实摊子明示拒绝，费用只扣个人账', () => {
  const g = fresh();
  // 不在培养名单
  expect(J(g, 'fdr2StartSuccessionPilot("child-1", "region:gba")').ok).toBe(false);
  J(g, 'fdr2StartSuccessionPlan()');
  J(g, 'fdr2EnrollSuccessor("child-1")');
  setupRegion(g);
  // 小满还没考核定级，够不上代管门槛
  const low = J(g, 'fdr2StartSuccessionPilot("child-1", "region:gba")');
  expect(low.ok).toBe(false);
  expect(low.reason).toContain('可担一面');
  expect(succ(g).pilots).toEqual([]);
  // 考核过关的高管：先撤掉区域，验证没真实对象时明示拒绝、零扣费
  const g2 = fresh();
  const { exec, day } = gradedExec(g2);
  const bankBefore = bank(g2);
  const noTarget = J(g2, `fdr2StartSuccessionPilot(${JSON.stringify(exec.id)}, "region:gba")`);
  expect(noTarget.ok).toBe(false);
  expect(noTarget.reason).toContain('没有真能派去代管的摊子');
  expect(bank(g2)).toBe(bankBefore);
  expect(succ(g2).pilots).toEqual([]);
  // 有了真实区域总部才派得出去，导师审计费真扣个人账
  setupRegion(g2);
  const targets = succ(g2).pilotTargets;
  expect(targets).toHaveLength(1);
  expect(targets[0]).toMatchObject({ id: 'region:gba', kind: 'region', name: '粤港澳大湾区区域总部' });
  expect(targets[0].snapshot.headlineYuan).toBe(100000);
  const pilot = J(g2, `GAME.mut.founder.startSuccessionPilot(${JSON.stringify(exec.id)}, "region:gba")`);
  expect(pilot).toMatchObject({ ok: true, feeYuan: 45000, dueDay: day + 90 });
  expect(bank(g2)).toBe(bankBefore - 45000);
  expect(cash(g2)).toBe(1000000);
  // 代管中不能再派、不能轮岗；同一摊子别人也占不了（同一人再派先被拦）
  expect(J(g2, `fdr2StartSuccessionPilot(${JSON.stringify(exec.id)}, "region:gba")`).ok).toBe(false);
  expect(J(g2, `fdr2StartRotation(${JSON.stringify(exec.id)})`).reason).toContain('正在代管');
  expect(J(g2, `fdr2BoardEvalSuccessor(${JSON.stringify(exec.id)})`).reason).toContain('正在代管');
  // 提前叫停：担了 30 天，按天结算退回没走完的 60 天
  setDay(g2, day + 30);
  const stop = J(g2, `fdr2StopSuccessionPilot(${JSON.stringify(pilot.pilotId)})`);
  expect(stop).toMatchObject({ ok: true, servedDays: 30, spentYuan: 15000, refundYuan: 30000 });
  expect(bank(g2)).toBe(bankBefore - 15000);
  expect(stop.report.score).toBeGreaterThan(0);
  expect(succ(g2).pilots[0].status).toBe('已叫停');
  expect(J(g2, `fdr2StopSuccessionPilot(${JSON.stringify(pilot.pilotId)})`).ok).toBe(false);
  expect(cash(g2)).toBe(1000000); // 公司现金全程没动
});

test('代管期满成绩单：前后对照真实经营数，本事真涨，重复推进不双算', () => {
  const g = fresh();
  const { exec, day } = gradedExec(g);
  setupRegion(g, 100000);
  const abilityBefore = succ(g).candidates[0].ability;
  const pilot = J(g, `fdr2StartSuccessionPilot(${JSON.stringify(exec.id)}, "region:gba")`);
  expect(pilot.ok).toBe(true);
  expect(pilot.before.headlineYuan).toBe(100000);
  // 代管期间这一片协同又省下 6 万（真实账变了）
  ev(g, 'GAME.state.region.clusters.gba.savingsGot = 160000;');
  const tick = J(g, `fdr2Tick(${pilot.dueDay})`);
  expect(tick.successionPilots).toHaveLength(1);
  const done = succ(g).pilots[0];
  expect(done.status).toBe('已期满');
  expect(done.before.headlineYuan).toBe(100000);
  expect(done.after.headlineYuan).toBe(160000);
  expect(done.report.headlineDeltaYuan).toBe(60000);
  expect(done.report.note).toContain('粤港澳大湾区区域总部');
  expect(done.report.abilityGain).toBe(2);
  expect(succ(g).candidates[0].ability).toBe(abilityBefore + 2);
  expect(succ(g).candidates[0].latestPilot.report.score).toBe(done.report.score);
  // 幂等：再推进一天不重复结算、不重复涨本事
  const tick2 = J(g, `fdr2Tick(${pilot.dueDay + 1})`);
  expect(tick2.successionPilots).toBeUndefined();
  expect(succ(g).candidates[0].ability).toBe(abilityBefore + 2);
  expect(cash(g)).toBe(1000000);
});

test('子公司与海外店也能代管，同一摊生意不列两遍，读不到的数标暂无', () => {
  const g = fresh();
  ev(g, `GAME.state.region = { clusters: { gba: { active: true, arrears: 0, feesPaid: 40000, savingsGot: 50000 } }, log: [], seq: 1 };
    GAME.state.groupfin = { subs: [{ id: 'sub-region:gba', sourceId: 'region:gba', kind: 'region',
      name: '粤港澳大湾区子公司', active: true, cashYuan: 80000, arrearsYuan: 0,
      mgmtFeesPaidYuan: 24000, dividendsPaidYuan: 0 }], log: [], seq: 1 };
    GAME.state.overseas = { stores: [{ id: 'ov1', marketId: 'singapore', storeNo: 1, status: 'open',
      totals: { revenueCny: 900000, costCny: 700000, netCny: 200000 } }] };`);
  const targets = succ(g).pilotTargets;
  // 区域已登记成子公司，只以子公司出现；海外店单独列
  expect(targets.map(t => t.kind).sort()).toEqual(['overseas', 'subsidiary']);
  const ov = targets.find(t => t.kind === 'overseas');
  expect(ov.name).toContain('新加坡');
  expect(ov.snapshot.headlineYuan).toBe(200000);
  const sub = targets.find(t => t.kind === 'subsidiary');
  expect(sub.snapshot.headlineYuan).toBe(80000);
  // 海外店账读不到时 headline 标暂无（null），不编数
  ev(g, 'GAME.state.overseas.stores[0].totals = null;');
  expect(succ(g).pilotTargets.find(t => t.kind === 'overseas').snapshot.headlineYuan).toBeNull();
});

test('董事会评估：没立董事会改走家族评估并封顶，立了走董事会，结论改定级', () => {
  const g = fresh();
  const { exec, assess, day } = gradedExec(g);
  const bankBefore = bank(g);
  const ev1 = J(g, `GAME.mut.founder.boardEvalSuccessor(${JSON.stringify(exec.id)})`);
  expect(ev1.ok).toBe(true);
  expect(ev1.mode).toBe('family');
  expect(ev1.feeYuan).toBe(12000);
  expect(ev1.note).toContain('改走家族评估');
  expect(ev1.conclusion).not.toBe('可接班'); // 家族评估封顶接班梯队
  expect(ev1.gradeBefore).toBe(assess.grade);
  expect(succ(g).candidates[0].grade).toBe(ev1.conclusion);
  expect(succ(g).boardEvals).toHaveLength(1);
  expect(bank(g)).toBe(bankBefore - 12000);
  // 冷却期内不能反复评
  expect(J(g, `fdr2BoardEvalSuccessor(${JSON.stringify(exec.id)})`).ok).toBe(false);
  expect(bank(g)).toBe(bankBefore - 12000);
  // 立起董事会、隔满半年再评，走董事会口径
  ev(g, `GAME.state.governance = { board: { establishedDay: ${day}, termStartDay: ${day},
    termEndDay: ${day + 1095}, seats: [{ id: 'founder' }, { id: 'staff' }, { id: 'ind1' }] },
    supervisory: null, proposals: [], meetings: [], decisions: [], log: [], seq: 1 };`);
  setDay(g, day + 180);
  const bank2 = bank(g);
  const ev2 = J(g, `fdr2BoardEvalSuccessor(${JSON.stringify(exec.id)})`);
  expect(ev2).toMatchObject({ ok: true, mode: 'board', feeYuan: 20000 });
  expect(ev2.note).toContain('董事会评估');
  expect(bank(g)).toBe(bank2 - 20000);
  expect(succ(g).boardEvals).toHaveLength(2);
  expect(cash(g)).toBe(1000000);
});

test('评估结论被宪章复盘只读消费：评估说担不起，复盘接班人选偏离明示', () => {
  const g = fresh();
  expect(J(g, 'fdr2SetupFamilyOffice("basic")').ok).toBe(true);
  expect(J(g, 'fdr2SetFamilyCharter({reservePct:10, charityAnnualYuan:50000, successorId:"child-1"})').ok).toBe(true);
  J(g, 'fdr2StartSuccessionPlan()');
  J(g, 'fdr2EnrollSuccessor("child-1")');
  const rot = J(g, 'fdr2StartRotation("child-1")');
  J(g, `fdr2Tick(${rot.dueDay})`);
  setDay(g, rot.dueDay);
  const assess = J(g, 'fdr2AssessSuccessor("child-1")');
  expect(assess.ok).toBe(true);
  const ev1 = J(g, 'fdr2BoardEvalSuccessor("child-1")');
  expect(ev1.ok).toBe(true);
  expect(ev1.conclusion).toBe('待培养'); // 12 岁孩子眼下确实担不起
  const review = J(g, 'fdr2CharterReview(2026)');
  expect(review.ok).toBe(true);
  const item = review.items.find(i => i.id === 'successor');
  expect(item.status).toBe('偏离');
  expect(item.note).toContain('评估结论「待培养」');
  expect(cash(g)).toBe(1000000);
});

test('家族会议：议题读真实状态、决议留档、真扣个人账、冷却防刷一年至多两次', () => {
  const g = fresh();
  J(g, 'fdr2StartSuccessionPlan()');
  J(g, 'fdr2SetAllocTarget({cash:40, steady:40, growth:20})');
  setDay(g, 247); // 2027 年 1 月初（第 243 天是 2027-01-01）
  const bankBefore = bank(g);
  const meet = J(g, 'GAME.mut.founder.holdFamilyMeeting()');
  expect(meet).toMatchObject({ ok: true, feeYuan: 15000 });
  expect(bank(g)).toBe(bankBefore - 15000);
  expect(meet.topics.map(t => t.id)).toEqual(['succession', 'charter', 'alloc']);
  expect(meet.topics.find(t => t.id === 'alloc').detail).toContain('最大偏离');
  expect(meet.topics.every(t => t.resolution.startsWith('决议'))).toBe(true);
  expect(succ(g).familyMeetings).toHaveLength(1);
  // 冷却期内再开被拒、零扣费
  const again = J(g, 'fdr2HoldFamilyMeeting()');
  expect(again.ok).toBe(false);
  expect(again.reason).toContain('隔 180 天');
  expect(bank(g)).toBe(bankBefore - 15000);
  // 隔满半年开第二次；同一年第三次被一年两次拦下
  const day0 = meet.day;
  setDay(g, day0 + 180);
  expect(J(g, 'fdr2HoldFamilyMeeting()').ok).toBe(true);
  setDay(g, day0 + 360);
  const third = J(g, 'fdr2HoldFamilyMeeting()');
  expect(third.ok).toBe(false);
  expect(third.reason).toContain('一年至多两次');
  expect(succ(g).familyMeetings).toHaveLength(2);
  expect(cash(g)).toBe(1000000);
});

test('个人账户不够：派代管被拒零副作用；旧档懒补齐与坏字段自愈', () => {
  const g = fresh();
  const { exec } = gradedExec(g);
  setupRegion(g);
  ev(g, 'capState().accounts.founder.bankC = 1000000;'); // 个人账户只剩 ¥10,000
  const r = J(g, `fdr2StartSuccessionPilot(${JSON.stringify(exec.id)}, "region:gba")`);
  expect(r.ok).toBe(false);
  expect(r.reason).toContain('个人账户余额不够');
  expect(succ(g).pilots).toEqual([]);
  expect(cash(g)).toBe(1000000);
  // 旧档传承子账没有实战三账：照常看、照常开会
  const g2 = fresh();
  ev(g2, `GAME.state.founderLife = {
    seq: 0, assets: [], debts: [], ledger: [], related: [], relatedWarnings: [],
    taxHist: [], bonusYears: {}, reputationHit: 0, lastTickDay: null, lastMonthlyKey: '',
    legacy: { will: null, gifts: [], trust: null, familyEquityPct: 0,
      succession: { plan: { startedDay: 214, candidates: [], planB: null },
        charterExec: [], charterReviews: [], allocTarget: null, rebalanceHist: [] } }
  };`);
  const o = succ(g2);
  expect(o.pilots).toEqual([]);
  expect(o.boardEvals).toEqual([]);
  expect(o.familyMeetings).toEqual([]);
  expect(J(g2, 'fdr2HoldFamilyMeeting()').ok).toBe(true);
  // 写坏的实战三账自愈为空，不崩、不动公司现金
  ev(g2, 'GAME.state.founderLife.legacy.succession.pilots = "坏了"; GAME.state.founderLife.legacy.succession.boardEvals = [{x:1}]; GAME.state.founderLife.legacy.succession.familyMeetings = [null];');
  const healed = succ(g2);
  expect(healed.pilots).toEqual([]);
  expect(healed.boardEvals).toEqual([]);
  expect(healed.familyMeetings).toEqual([]);
  expect(cash(g2)).toBe(1000000);
});
