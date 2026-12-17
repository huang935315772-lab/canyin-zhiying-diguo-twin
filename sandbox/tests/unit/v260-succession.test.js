/* twin v2.60 · 创始人传承深化（组 3/4）：
 * ①接班人培养计划：候选人读真实家庭成员（满 12 岁的孩子）与真实高管
 *   花名册，入选/轮岗/考核/预案费用真扣个人账，轮岗到期日界结业长本事，
 *   考核定级、预案托付要先过考核。
 * ②家族宪章执行复盘：留存/公益/接班人选/控股/公私分明逐项核对，
 *   偏离与暂无记录明示，复盘费真扣个人账，一年一次。
 * ③个人资产配置再平衡：读真实个人资产分桶，目标配置亲手定，
 *   只在现金与理财之间调仓、手续费真扣，房产/车/收藏不动。
 * 全部亲手开启、默认开局零变化、只动个人账绝不动公司现金、
 * 现金不够拒绝零副作用、旧档懒补齐。 */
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

test('默认开局零变化：没计划没目标配置，查看不落键不动两本账', () => {
  const g = fresh();
  const o = succ(g);
  expect(o.planStarted).toBe(false);
  expect(o.candidates).toEqual([]);
  expect(o.planB).toBeNull();
  expect(o.charterReviews).toEqual([]);
  // 候选人池读真实成员与高管：小满 12 岁可入选，小禾 8 岁还太小
  const child1 = o.pool.find(c => c.id === 'child-1');
  const child2 = o.pool.find(c => c.id === 'child-2');
  expect(child1).toMatchObject({ kind: 'child', name: '小满', eligible: true });
  expect(child2.eligible).toBe(false);
  expect(child2.ineligibleReason).toContain('满 12 岁');
  const execs = o.pool.filter(c => c.kind === 'exec');
  expect(execs.length).toBeGreaterThan(0);
  expect(execs[0].ability).toBeGreaterThan(0);
  // 资产配置读真实个人资产：现金 150 万 + 自住房 420 万 + 家用车 38 万
  const bucket = id => o.alloc.buckets.find(b => b.id === id);
  expect(bucket('cash').amountYuan).toBe(1500000);
  expect(bucket('house').amountYuan).toBe(4200000);
  expect(bucket('other').amountYuan).toBe(380000);
  expect(o.alloc.target).toBeNull();
  expect(o.alloc.needsRebalance).toBe(false);
  // 查看与渲染不落键、不动账、月扣不变
  expect(ev(g, 'fdr2SuccessionHTML()')).toContain('接班人培养');
  expect(J(g, 'fdrLifeOverview()').succession.planStarted).toBe(false);
  expect(J(g, 'fdrLifeOverview()').monthlyTotalYuan).toBe(10800);
  expect(ev(g, 'GAME.state.founderLife')).toBeUndefined();
  expect(cash(g)).toBe(1000000);
  expect(bank(g)).toBe(1500000);
  for (const fn of ['startSuccessionPlan', 'enrollSuccessor', 'startRotation', 'assessSuccessor',
    'setSuccessionPlanB', 'charterReview', 'setAllocTarget', 'rebalance']) {
    expect(ev(g, `typeof GAME.mut.founder.${fn}`)).toBe('function');
  }
  expect(ev(g, 'typeof GAME.sel.fdrSuccessionOverview')).toBe('function');
});

test('接班培养：挑人轮岗考核全走个人账，跳站与太小被拒，结业长本事', () => {
  const g = fresh();
  // 没定计划不能挑人
  expect(J(g, 'fdr2EnrollSuccessor("child-1")').ok).toBe(false);
  const plan = J(g, 'GAME.mut.founder.startSuccessionPlan()');
  expect(plan).toMatchObject({ ok: true, feeYuan: 30000 });
  expect(bank(g)).toBe(1500000 - 30000);
  expect(J(g, 'fdr2StartSuccessionPlan()').ok).toBe(false); // 不能重复定
  // 小禾太小进不了名单，拒绝零副作用
  const tooYoung = J(g, 'fdr2EnrollSuccessor("child-2")');
  expect(tooYoung.ok).toBe(false);
  expect(bank(g)).toBe(1470000);
  // 小满入选
  expect(J(g, 'fdr2EnrollSuccessor("child-1")')).toMatchObject({ ok: true, name: '小满', feeYuan: 10000 });
  expect(bank(g)).toBe(1460000);
  expect(J(g, 'fdr2EnrollSuccessor("child-1")').ok).toBe(false); // 重复入选
  // 没结业不能考核
  expect(J(g, 'fdr2AssessSuccessor("child-1")').ok).toBe(false);
  // 不能跳站
  const skip = J(g, 'fdr2StartRotation("child-1", "finance")');
  expect(skip.ok).toBe(false);
  expect(skip.reason).toContain('门店一线');
  expect(bank(g)).toBe(1460000);
  // 第一站轮岗真扣个人账
  const abilityBefore = succ(g).candidates[0].ability;
  const rot = J(g, 'fdr2StartRotation("child-1")');
  expect(rot).toMatchObject({ ok: true, stageId: 'store', feeYuan: 20000, dueDay: 214 + 90 });
  expect(bank(g)).toBe(1440000);
  expect(J(g, 'fdr2StartRotation("child-1")').ok).toBe(false); // 轮岗中不能再开一站
  // 到期日界结业：带教分落账、孩子本事见长
  const tick = J(g, `fdr2Tick(${rot.dueDay})`);
  expect(tick.successionRotations).toHaveLength(1);
  expect(tick.successionRotations[0]).toMatchObject({ candidateId: 'child-1', stageId: 'store' });
  const cand = succ(g).candidates[0];
  expect(cand.rotationsDone).toBe(1);
  expect(cand.rotations[0].status).toBe('已结业');
  expect(cand.ability).toBeGreaterThan(abilityBefore);
  expect(cand.nextStage.id).toBe('supply');
  // 考核定级真扣费，冷却期内不能重考
  ev(g, `GAME.state.time.day = ${rot.dueDay};`);
  const assess = J(g, 'fdr2AssessSuccessor("child-1")');
  expect(assess.ok).toBe(true);
  expect(assess.feeYuan).toBe(15000);
  expect(['待培养', '可担一面', '接班梯队', '可接班']).toContain(assess.grade);
  expect(bank(g)).toBe(1440000 - 15000);
  expect(J(g, 'fdr2AssessSuccessor("child-1")').ok).toBe(false);
  expect(cash(g)).toBe(1000000); // 公司现金全程没动
});

test('高管候选与接班预案：考核过关才能托付，预案落纸真扣律师费', () => {
  const g = fresh();
  J(g, 'fdr2StartSuccessionPlan()');
  const exec = succ(g).pool.find(c => c.kind === 'exec');
  expect(J(g, `fdr2EnrollSuccessor(${JSON.stringify(exec.id)})`).ok).toBe(true);
  // 没考核不能写进预案
  expect(J(g, `fdr2SetSuccessionPlanB(${JSON.stringify(exec.id)})`).ok).toBe(false);
  const rot = J(g, `fdr2StartRotation(${JSON.stringify(exec.id)})`);
  expect(rot.ok).toBe(true);
  J(g, `fdr2Tick(${rot.dueDay})`);
  ev(g, `GAME.state.time.day = ${rot.dueDay};`);
  const assess = J(g, `fdr2AssessSuccessor(${JSON.stringify(exec.id)})`);
  expect(assess.ok).toBe(true);
  expect(assess.grade).not.toBe('待培养'); // 头部高管一站轮岗后应能担事
  const bankBefore = bank(g);
  const planB = J(g, `fdr2SetSuccessionPlanB(${JSON.stringify(exec.id)}, "创始人住院期间")`);
  expect(planB).toMatchObject({ ok: true, feeYuan: 10000, trigger: '创始人住院期间' });
  expect(bank(g)).toBe(bankBefore - 10000);
  expect(succ(g).planB).toMatchObject({ candidateId: exec.id, candidateName: exec.name });
  expect(cash(g)).toBe(1000000);
});

test('个人账户不够：定计划被拒零副作用，连键都不落', () => {
  const g = fresh();
  ev(g, 'capState().accounts.founder.bankC = 1000000;'); // 个人账户只剩 ¥10,000
  const r = J(g, 'fdr2StartSuccessionPlan()');
  expect(r.ok).toBe(false);
  expect(r.reason).toContain('个人账户余额不够');
  expect(ev(g, 'GAME.state.founderLife')).toBeUndefined();
  expect(cash(g)).toBe(1000000);
  expect(bank(g)).toBe(10000);
});

test('宪章复盘：逐项核对偏离明示，照规矩划账后次年达标，一年一次', () => {
  const g = fresh();
  // 没立宪章不能复盘
  expect(J(g, 'fdr2CharterReview(2026)').ok).toBe(false);
  expect(J(g, 'fdr2SetupFamilyOffice("basic")').ok).toBe(true); // ¥50,000
  expect(J(g, 'fdr2SetFamilyCharter({reservePct:10, charityAnnualYuan:50000, successorId:"child-1"})').ok).toBe(true); // ¥10,000
  expect(bank(g)).toBe(1500000 - 60000);
  // 2026 年复盘：留存暂无逐年记录、公益没捐、接班人选没真培养 → 偏离明示
  const review = J(g, 'fdr2CharterReview(2026)');
  expect(review.ok).toBe(true);
  expect(review.feeYuan).toBe(8000);
  expect(bank(g)).toBe(1440000 - 8000);
  const item = id => review.items.find(i => i.id === id);
  expect(item('reserve').status).toBe('暂无记录');
  expect(item('charity').status).toBe('偏离');
  expect(item('charity').note).toContain('还差 ¥50,000');
  expect(item('successor').status).toBe('偏离');
  expect(item('control').status).toBe('达标');
  expect(item('separation').status).toBe('达标');
  expect(review.deviations).toBe(2);
  expect(review.score).toBe(100 - 2 * 20 - 8);
  // 一年一次，重复复盘拒绝零副作用
  expect(J(g, 'fdr2CharterReview(2026)').ok).toBe(false);
  expect(bank(g)).toBe(1432000);
  // 2027-01-01（第 243 天）照宪章划账：留存 6万月薪×12×10%=7.2万、公益 5 万
  J(g, 'fdr2Tick(243)');
  expect(bank(g)).toBe(1432000 - 72000 - 50000);
  ev(g, 'GAME.state.time.day = 243;');
  const review27 = J(g, 'fdr2CharterReview(2027)');
  expect(review27.ok).toBe(true);
  const item27 = id => review27.items.find(i => i.id === id);
  expect(item27('reserve').status).toBe('达标');
  expect(item27('reserve').note).toContain('¥72,000');
  expect(item27('charity').status).toBe('达标');
  expect(review27.deviations).toBe(1); // 只剩接班人选没真培养
  expect(cash(g)).toBe(1000000);
});

test('资产再平衡：目标亲手定，调仓真扣手续费，房产车收藏不动', () => {
  const g = fresh();
  // 没定目标不能调仓；比例不对被拒零副作用
  expect(J(g, 'fdr2Rebalance()').ok).toBe(false);
  expect(J(g, 'fdr2SetAllocTarget({cash:50, steady:30, growth:10})').ok).toBe(false);
  expect(ev(g, 'GAME.state.founderLife')).toBeUndefined();
  const target = J(g, 'fdr2SetAllocTarget({cash:40, steady:40, growth:20})');
  expect(target).toMatchObject({ ok: true, needsRebalance: true });
  expect(bank(g)).toBe(1500000); // 定目标本身不扣钱
  // 调仓：申购稳健 60 万 + 进取 30 万，手续费 90万×0.15%=1,350
  const r = J(g, 'fdr2Rebalance()');
  expect(r.ok).toBe(true);
  expect(r.feeYuan).toBe(1350);
  expect(bank(g)).toBe(1500000 - 900000 - 1350);
  const alloc = succ(g).alloc;
  const bucket = id => alloc.buckets.find(b => b.id === id);
  expect(bucket('steady').amountYuan).toBe(600000);
  expect(bucket('growth').amountYuan).toBe(300000);
  expect(bucket('house').amountYuan).toBe(4200000); // 房产没动
  expect(bucket('other').amountYuan).toBe(380000);
  expect(alloc.maxDeviationPp).toBeLessThan(2);
  // 已接近目标再调被拒，不白付手续费
  const bankNow = bank(g);
  expect(J(g, 'fdr2Rebalance()').ok).toBe(false);
  expect(bank(g)).toBe(bankNow);
  // 改目标往回收：赎回真到账、赎回手续费真扣
  J(g, 'fdr2SetAllocTarget({cash:80, steady:10, growth:10})');
  const r2 = J(g, 'fdr2Rebalance()');
  expect(r2.ok).toBe(true);
  const sold = r2.trades.filter(t => t.dir === '赎回').reduce((n, t) => n + t.amountYuan, 0);
  expect(sold).toBeGreaterThan(0);
  expect(bank(g)).toBe(bankNow + sold - r2.feeYuan);
  expect(succ(g).alloc.maxDeviationPp).toBeLessThan(2);
  expect(cash(g)).toBe(1000000); // 公司现金全程没动
});

test('旧档懒补齐：没有传承子账的旧档照常开计划，写坏的字段自愈', () => {
  const g = fresh();
  ev(g, `GAME.state.founderLife = {
    seq: 0, assets: [], debts: [], ledger: [], related: [], relatedWarnings: [],
    taxHist: [], bonusYears: {}, reputationHit: 0, lastTickDay: null, lastMonthlyKey: '',
    legacy: { will: null, gifts: [], trust: null, familyEquityPct: 0 }
  };`);
  const o = succ(g);
  expect(o.planStarted).toBe(false);
  expect(o.alloc.target).toBeNull();
  expect(J(g, 'fdr2StartSuccessionPlan()').ok).toBe(true);
  expect(J(g, 'fdr2EnrollSuccessor("child-1")').ok).toBe(true);
  // 存档往返后培养记录还在
  ev(g, 'GAME.state.founderLife = JSON.parse(JSON.stringify(GAME.state.founderLife));');
  expect(succ(g).candidates.map(c => c.id)).toEqual(['child-1']);
  // 写坏的传承子账自愈为默认，不崩、不动账
  ev(g, 'GAME.state.founderLife.legacy.succession = { plan: "坏了", allocTarget: { cash: 1, steady: 1, growth: 1 }, charterReviews: "x" };');
  const healed = succ(g);
  expect(healed.planStarted).toBe(false);
  expect(healed.alloc.target).toBeNull();
  expect(healed.charterReviews).toEqual([]);
  expect(cash(g)).toBe(1000000);
});
