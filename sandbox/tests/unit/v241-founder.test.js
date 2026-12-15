/* twin v2.41 · 创始人生活深化：家庭成员成长与教育路径 / 社交圈层事件 /
 * 健康管理 / 个人声誉影响公司。
 * 规矩不变：私人花费只扣个人银行账户，绝不扣公司现金；引荐生意是公司收入，
 * 进公司账。默认开局月扣与 v2.37 一致（家庭开销 ¥10,800），新支出都由玩家
 * 主动选择才发生。日期锚点：第 214 天 = 2026-12-03，第 243 天 = 2027-01-01。 */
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
function J(g, code) { return JSON.parse(ev(g, `JSON.stringify(${code})`)); }
function cash(g) { return ev(g, 'GAME.state.money.cash'); }
function bank(g) { return J(g, 'fdrOverview()').bankYuan; }
function life(g) { return J(g, 'fdrLifeOverview()'); }

test('默认开局零变化：成员/圈层/健康/声誉看得见，月扣不变，查看不落键', () => {
  const g = fresh();
  const o = life(g);
  expect(o.family.monthlyYuan).toBe(10800); // 与 v2.37 一致：4000+2×2000+2×1000公立+800
  expect(o.monthlyTotalYuan).toBe(10800);
  expect(o.members.map(m => [m.name, m.age])).toEqual([['配偶', 37], ['小满', 12], ['小禾', 8]]);
  expect(o.members[1]).toMatchObject({ eduPath: 'public', eduMonthlyYuan: 1000, stage: '上中学' });
  expect(o.circles.map(c => c.relation)).toEqual([20, 15, 15, 30]);
  expect(o.socialEvents).toEqual([]);
  expect(o.health).toMatchObject({ score: 78, routine: 'normal', privateDoctor: 'none', illness: null, workCapacity: 1 });
  expect(o.reputation.score).toBeGreaterThanOrEqual(48);
  expect(o.reputation.score).toBeLessThanOrEqual(56);
  expect(Math.abs(o.reputation.franchiseFactor - 1)).toBeLessThanOrEqual(0.01);
  expect(ev(g, 'GAME.state.founderLife')).toBeUndefined();
  expect(ev(g, 'GAME.state.capital')).toBeNull();
  for (const fn of ['setEduPath', 'setMemberCareer', 'resolveSocialEvent', 'healthCheckup', 'setPrivateDoctor', 'setRoutine', 'donate']) {
    expect(ev(g, `typeof GAME.mut.founder.${fn}`)).toBe('function');
  }
  expect(ev(g, 'typeof GAME.sel.fdrReputationImpact')).toBe('function');
  expect(ev(g, 'typeof GAME.sel.fdrWorkCapacity')).toBe('function');
  expect(J(g, 'fdrOverview()').reputation.score).toBe(o.reputation.score);
});

test('教育路径逐个定：学费真扣个人账、整家切换对得上、太小不能留学', () => {
  const g = fresh();
  const r = J(g, 'fdr2SetEduPath("child-1", "intl")'); // 小满公立1000→国际7500
  expect(r).toMatchObject({ ok: true, eduMonthlyYuan: 7500, familyMonthlyYuan: 10800 + 6500 });
  expect(bank(g)).toBe(1500000); // 定路径本身不扣钱，学费随月扣
  expect(J(g, 'fdr2SetEduPath("child-2", "abroad")').ok).toBe(false); // 小禾 8 岁
  expect(J(g, 'fdr2SetEduPath("child-1", "abroad")').ok).toBe(true); // 小满 12 岁可以
  expect(life(g).family.monthlyYuan).toBe(10800 - 1000 + 12000);
  // 月扣真扣：1 月 1 日家庭开销按新学费走，公司只出工资
  J(g, 'fdrTick(214)');
  ev(g, 'gDay = 243;');
  const t = J(g, 'fdrTick(243)');
  expect(t.monthlyLifeYuan).toBe(21800);
  expect(bank(g)).toBe(1500000 + 46410 * 2 - (32500 + 21800));
  expect(cash(g)).toBe(1000000 - 120000);
  // 整家切换教育档落到每个孩子，月费与旧口径一致（私立 2×3000）
  const g2 = fresh();
  expect(J(g2, 'fdr2SetFamily({ education: "quality" })').monthlyYuan).toBe(4000 + 4000 + 6000 + 800);
  expect(life(g2).members.filter(m => m.role === 'child').every(m => m.eduPath === 'quality')).toBe(true);
});

test('成员成长：年龄推进、本事见识随教育路径涨、生日与成年留痕', () => {
  const g = fresh();
  J(g, 'fdr2SetEduPath("child-1", "abroad")'); // 见识涨得最快
  const before = life(g).members;
  J(g, 'fdr2Tick(214)');
  ev(g, 'gDay = 214 + 365;');
  const t = J(g, 'fdr2Tick(214 + 365)');
  const after = life(g).members;
  expect(after[1].age).toBe(13);
  expect(after[2].age).toBe(9);
  expect(after[1].ability).toBeGreaterThan(before[1].ability);
  expect(after[1].horizon - before[1].horizon).toBeGreaterThan(after[2].horizon - before[2].horizon);
  expect(t.familyEvents.length).toBeGreaterThanOrEqual(2);
  expect(life(g).familyEvents.some(e => e.note.includes('小满'))).toBe(true);
});

test('成年去向：进公司历练停学费涨本事、自立停贴补、接班底子可见', () => {
  const g = fresh();
  expect(J(g, 'fdr2SetMemberCareer("child-1", "company")').ok).toBe(false); // 才 12 岁
  J(g, 'fdr2Tick(214)');
  ev(g, 'GAME.state.founderLife.life.members[1].ageAtAnchor = 18; GAME.state.founderLife.life.members[2].ageAtAnchor = 18;');
  const r = J(g, 'fdr2SetMemberCareer("child-1", "company")');
  expect(r.ok).toBe(true);
  expect(r.successor.name).toBe('小满');
  // 小满学费停、生活费还贴；小禾成年未定去向，学费照收
  expect(life(g).family.monthlyYuan).toBe(4000 + 2000 + 0 + 2000 + 1000 + 800);
  const abilityBefore = life(g).members[1].ability;
  J(g, 'fdr2Tick(214 + 365)');
  expect(life(g).members[1].ability).toBeGreaterThan(abilityBefore + 1);
  const ind = J(g, 'fdr2SetMemberCareer("child-2", "independent")');
  expect(ind.ok).toBe(true);
  expect(life(g).family.monthlyYuan).toBe(4000 + 2000 + 800); // 只剩小满生活费
  expect(cash(g)).toBe(1000000); // 全程没动公司现金
});

test('圈层事件结算：聚会/求助花个人钱、引荐进公司账、冲突伤名声', () => {
  const g = fresh(500000);
  J(g, 'fdr2Tick(214)'); // 落键
  const mk = (id, circleId, kind, amountYuan) => ev(g,
    `GAME.state.founderLife.life.socialEvents.push({ id: "${id}", day: 214, circleId: "${circleId}", kind: "${kind}", amountYuan: ${amountYuan}, status: "pending", choice: null });`);
  mk('soc-a', 'business', 'gathering', 8000);
  const attend = J(g, 'fdr2ResolveSocialEvent("soc-a", "attend")');
  expect(attend).toMatchObject({ ok: true, costYuan: 8000, relation: 24 });
  expect(bank(g)).toBe(1500000 - 8000);
  expect(cash(g)).toBe(500000);

  mk('soc-b', 'neighbor', 'help', 30000);
  const repBefore = life(g).reputation.score;
  const help = J(g, 'fdr2ResolveSocialEvent("soc-b", "help")');
  expect(help).toMatchObject({ ok: true, costYuan: 30000, relation: 36 });
  expect(bank(g)).toBe(1500000 - 38000);
  expect(life(g).reputation.score).toBeGreaterThan(repBefore);
  expect(cash(g)).toBe(500000);

  mk('soc-c', 'business', 'referral', 0);
  const bankBefore = bank(g);
  const ref = J(g, 'fdr2ResolveSocialEvent("soc-c", "accept")');
  expect(ref.ok).toBe(true);
  expect(ref.companyIncomeYuan).toBeGreaterThan(30000);
  expect(cash(g)).toBe(500000 + ref.companyIncomeYuan); // 生意收入进公司账
  expect(bank(g)).toBe(bankBefore); // 个人账户一分没多

  mk('soc-d', 'culture', 'conflict', 10000);
  const rep2 = life(g).reputation.score;
  const fight = J(g, 'fdr2ResolveSocialEvent("soc-d", "fight")');
  expect(fight.ok).toBe(true);
  expect(fight.relation).toBe(9);
  expect(life(g).reputation.score).toBeLessThan(rep2);
  expect(J(g, 'fdr2ResolveSocialEvent("soc-d", "settle")').ok).toBe(false); // 已处置

  // 个人账户不够时拒绝且事件还在，不串公司账
  const poor = fresh(500000);
  J(poor, 'fdr2Tick(214)');
  ev(poor, 'capState().accounts.founder.bankC = 100000;'); // 个人只剩 ¥1,000
  ev(poor, 'GAME.state.founderLife.life.socialEvents.push({ id: "soc-x", day: 214, circleId: "business", kind: "help", amountYuan: 50000, status: "pending", choice: null });');
  expect(J(poor, 'fdr2ResolveSocialEvent("soc-x", "help")').ok).toBe(false);
  expect(life(poor).socialEvents).toHaveLength(1);
  expect(cash(poor)).toBe(500000);
});

test('圈层事件按月生成、过期关系淡一点不扣钱', () => {
  const g = fresh();
  J(g, 'fdr2Tick(214)');
  ev(g, 'gDay = 243;');
  const t = J(g, 'fdr2Tick(243)'); // 2027-01-01
  expect(t.socialEvent).not.toBeNull();
  expect(life(g).socialEvents).toHaveLength(1);
  const bankBefore = bank(g);
  J(g, 'fdr2Tick(243 + 60)'); // 过期
  expect(life(g).socialEvents).toHaveLength(0);
  expect(bank(g)).toBe(bankBefore);
  expect(cash(g)).toBe(1000000);
});

test('健康管理：体检/私人医生/作息真扣个人账，健康演算与发病事件', () => {
  const g = fresh();
  const chk = J(g, 'fdr2HealthCheckup("premium")');
  expect(chk).toMatchObject({ ok: true, costYuan: 12000, healthScore: 82 });
  expect(bank(g)).toBe(1488000);
  expect(cash(g)).toBe(1000000);
  const doc = J(g, 'fdr2SetPrivateDoctor("family")');
  expect(doc).toMatchObject({ ok: true, monthlyYuan: 5000 });
  expect(life(g).monthlyTotalYuan).toBe(10800 + 5000); // 并入月度支出
  expect(J(g, 'fdr2SetRoutine("overtime")').workCapacity).toBe(1.05);
  expect(J(g, 'fdr2SetRoutine("early")').workCapacity).toBe(0.98);
  J(g, 'fdr2SetRoutine("normal")');

  // 身子垮下去会发病：医药费扣个人账、使不上劲、公司现金不动
  const sick = fresh(500000);
  J(sick, 'fdr2Tick(214)');
  ev(sick, 'GAME.state.founderLife.life.health.score = 30;');
  let evDay = null;
  for (let d = 215; d <= 400 && !evDay; d++) {
    ev(sick, `gDay = ${d}; GAME.state.founderLife.life.health.score = 30;`);
    const t = J(sick, `fdr2Tick(${d})`);
    if (t.healthEvent) evDay = { d, t };
  }
  expect(evDay).not.toBeNull();
  expect(evDay.t.healthEvent.kind).toBe('hospital'); // 30 分是住院档
  expect(evDay.t.healthEvent.costYuan).toBeGreaterThanOrEqual(30000);
  expect(bank(sick)).toBe(1500000 - evDay.t.healthEvent.costYuan);
  expect(cash(sick)).toBe(500000);
  expect(life(sick).health.illness).not.toBeNull();
  expect(life(sick).health.workCapacity).toBeLessThanOrEqual(0.5);
  expect(ev(sick, 'fdr2WorkCapacity()')).toBeLessThanOrEqual(0.5);
});

test('个人声誉影响公司：慈善抬、审查与丑闻压，影响小幅可解释', () => {
  const g = fresh();
  const before = J(g, 'fdr2ReputationImpact()');
  const don = J(g, 'fdr2Donate(200000)');
  expect(don.ok).toBe(true);
  expect(bank(g)).toBe(1300000);
  expect(cash(g)).toBe(1000000); // 捐的是个人钱
  const after = J(g, 'fdr2ReputationImpact()');
  expect(after.score).toBeGreaterThan(before.score);
  expect(after.franchiseFactor).toBeGreaterThan(before.franchiseFactor);
  expect(after.brandDelta).toBeGreaterThan(before.brandDelta);
  expect(after.financingBp).toBeLessThan(before.financingBp);
  expect(after.franchiseFactor).toBeLessThanOrEqual(1.05); // 封顶小幅
  expect(Math.abs(after.brandDelta)).toBeLessThanOrEqual(2);
  expect(Math.abs(after.financingBp)).toBeLessThanOrEqual(30);

  // 关联交易审查落定的声誉受损只扣一次（reputationHit）
  const hit = fresh();
  J(hit, 'fdr2Tick(214)');
  const s0 = J(hit, 'fdr2ReputationImpact()').score;
  ev(hit, 'GAME.state.founderLife.reputationHit = 15;');
  expect(J(hit, 'fdr2ReputationImpact()').score).toBeCloseTo(s0 - 15, 1);
  expect(J(hit, 'fdr2ReputationImpact()').franchiseFactor).toBeLessThan(1);
  // 捐不起明确拒绝零副作用
  const poor = fresh();
  expect(J(poor, 'fdr2Donate(99999999)').ok).toBe(false);
  expect(ev(poor, 'GAME.state.founderLife')).toBeUndefined();
});

test('旧档缺新字段自愈：月扣不变、能看能动', () => {
  const g = fresh();
  ev(g, `GAME.state.founderLife = { seq: 3, assets: [], debts: [], ledger: [], related: [], relatedWarnings: [], taxHist: [], bonusYears: {}, reputationHit: 0, lastTickDay: 214, lastMonthlyKey: '2026-12', life: { housingTier: 'current', energy: 70, network: 20, family: { spouse: true, children: 2, education: 'quality', medical: 'basic' } } };`);
  const o = life(g);
  expect(o.members).toHaveLength(3);
  expect(o.members[1].eduPath).toBe('quality'); // 旧整家档落到孩子身上
  expect(o.family.monthlyYuan).toBe(4000 + 4000 + 6000 + 800);
  expect(o.health.score).toBe(78);
  expect(o.circles.map(c => c.relation)).toEqual([20, 15, 15, 30]);
  expect(ev(g, 'GAME.state.founderLife.life.members')).toBeUndefined(); // 查看不补键
  expect(J(g, 'fdr2Donate(10000)').ok).toBe(true);
  expect(ev(g, 'Array.isArray(GAME.state.founderLife.life.members)')).toBe(true);
});
