/* twin v2.37 · 创始人财富与私人生活（下半场）：私人生活 / 私人团队 / 财富传承。
 * 核心规矩同上半场：私人花费只扣个人银行账户，绝不扣公司现金；自愿的一次性
 * 花费不够就明确拒绝、零副作用；每月义务性支出（家庭/住宅差额/团队月薪/信托
 * 管理费）随每月 1 日月度支出扣，不够记个人消费贷。人脉线索是生意收入，进公司账。
 * 日期锚点：第 214 天 = 2026-12-03，第 243 天 = 2027-01-01。 */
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

test('查看不落键：生活/团队/传承种子看得见，founderLife 与 capital 都不惊动', () => {
  const g = fresh();
  const o = life(g);
  expect(o.housingTier).toBe('current');
  expect(o.housingOptions).toHaveLength(3);
  expect(o.family).toMatchObject({ spouse: true, children: 2, education: 'public', medical: 'basic', monthlyYuan: 10800 }); // 4000+2×2000+2000+800
  expect(o.energy).toBe(70);
  expect(o.network).toBe(20);
  expect(o.team).toHaveLength(5);
  expect(o.team.every(t => t.member === null)).toBe(true);
  expect(o.teamMonthlyYuan).toBe(0);
  expect(o.monthlyTotalYuan).toBe(10800); // 只有家庭开销
  expect(o.will).toBeNull();
  expect(o.trust).toBeNull();
  expect(o.giftExemptLeftYuan).toBe(200000);
  expect(o).toMatchObject({ founderPct: 78, familyPct: 0, combinedPct: 78 });
  expect(ev(g, 'GAME.state.founderLife')).toBeUndefined();
  expect(ev(g, 'GAME.state.capital')).toBeNull();
  // 注册口齐全且不覆盖上半场
  for (const fn of ['buy', 'sellEquity', 'setHousing', 'setFamily', 'travel', 'social', 'hobby', 'hireTeam', 'fireTeam', 'setWill', 'gift', 'setupTrust', 'trustWithdraw', 'transferFamilyEquity']) {
    expect(ev(g, `typeof GAME.mut.founder.${fn}`)).toBe('function');
  }
  expect(ev(g, 'typeof GAME.sel.fdrLifeOverview')).toBe('function');
  expect(ev(g, 'typeof GAME.sel.fdrOverview')).toBe('function');
});

test('住宅换档：升档花个人钱、月差额进月度支出；降档搬家费；买不起拒绝零副作用', () => {
  const g = fresh();
  const r = J(g, 'fdr2SetHousing("improved")');
  expect(r).toMatchObject({ ok: true, costYuan: 180000, extraMonthlyYuan: 6000 });
  expect(bank(g)).toBe(1320000);
  expect(cash(g)).toBe(1000000);
  expect(life(g).monthlyTotalYuan).toBe(10800 + 6000);
  expect(J(g, 'fdr2SetHousing("improved")').ok).toBe(false); // 已是该档
  const down = J(g, 'fdr2SetHousing("current")');
  expect(down).toMatchObject({ ok: true, costYuan: 30000, extraMonthlyYuan: 0 });
  expect(bank(g)).toBe(1290000);

  const poor = fresh();
  ev(poor, 'capState().accounts.founder.bankC = 10000000;'); // 个人只剩 ¥100,000
  const no = J(poor, 'fdr2SetHousing("mansion")'); // 80 万
  expect(no.ok).toBe(false);
  expect(no.reason).toContain('个人账户');
  expect(ev(poor, 'GAME.state.founderLife')).toBeUndefined();
  expect(cash(poor)).toBe(1000000);
});

test('家庭开销月扣：教育/医疗档位可调，每月 1 日随月度支出扣个人账户', () => {
  const g = fresh();
  const set = J(g, 'fdr2SetFamily({ education: "quality", medical: "premium" })');
  expect(set).toMatchObject({ ok: true, monthlyYuan: 4000 + 4000 + 6000 + 3500 });
  expect(J(g, 'fdr2SetFamily({ education: "bogus" })').ok).toBe(false);
  J(g, 'fdrTick(214)'); // 12 月工资净额 46,410
  ev(g, 'gDay = 243;'); // 2027-01-01
  const t = J(g, 'fdrTick(243)');
  // 月度 = 上半场 32,500（生活18,000+房贷9,800+物业1,200+车3,500）+ 家庭 17,500
  expect(t.monthlyChargedYuan).toBe(50000);
  expect(t.monthlyLifeYuan).toBe(17500);
  expect(bank(g)).toBe(1500000 + 46410 * 2 - 50000);
  expect(cash(g)).toBe(1000000 - 120000); // 公司只出了两月工资
  const led = J(g, 'fdrOverview()').ledger;
  expect(led[led.length - 1].note).toContain('家庭开销');
});

test('旅行花费与身心状态：扣个人账户、energy 恢复封顶、随天回落', () => {
  const g = fresh();
  const r = J(g, 'fdr2Travel("abroad")'); // ¥90,000，energy 70+40 封顶 100
  expect(r).toMatchObject({ ok: true, costYuan: 90000, energy: 100 });
  expect(bank(g)).toBe(1410000);
  expect(cash(g)).toBe(1000000);
  J(g, 'fdr2Tick(215)');
  expect(life(g).energy).toBe(99); // 向基线回落 1/天
  J(g, 'fdr2Tick(215)'); // 同日防重
  expect(life(g).energy).toBe(99);
  const hobby = J(g, 'fdr2Hobby("golf")');
  expect(hobby.ok).toBe(true);
  expect(bank(g)).toBe(1410000 - 12000);
  expect(life(g).network).toBe(22);
  expect(J(g, 'fdr2Travel("moon")').ok).toBe(false);
});

test('社交人脉线索入账：人脉拉满后月结带来生意收入，进公司现金不进个人账户', () => {
  const g = fresh(500000);
  for (let i = 0; i < 6; i++) expect(J(g, 'fdr2Social("gala")').ok).toBe(true); // 6×6 万，network 20+90 封顶 100
  expect(life(g).network).toBe(100);
  expect(bank(g)).toBe(1500000 - 360000);
  J(g, 'fdrTick(214)'); // 12 月工资：公司出 60,000
  const cashBefore = cash(g);
  const bankBefore = bank(g);
  ev(g, 'gDay = 243;'); // 2027-01-01，人脉月结 + 1 月工资 + 月度支出
  const t = J(g, 'fdrTick(243)');
  expect(t.lifeLeads).toHaveLength(1);
  const lead = t.lifeLeads[0];
  expect(['团餐订单', '加盟线索']).toContain(lead.kind);
  expect(lead.amountYuan).toBeGreaterThanOrEqual(20000 + 100 * 500);
  expect(lead.amountYuan).toBeLessThan(20000 + 100 * 500 + 20000);
  // 公司现金 = 月结前 + 线索收入 − 1 月工资毛额
  expect(cash(g)).toBe(cashBefore + lead.amountYuan - 60000);
  // 个人账户只多了工资净额、少了月度支出，线索钱没进个人账户
  expect(bank(g)).toBe(bankBefore + 46410 - t.monthlyChargedYuan);
  const led = J(g, 'fdrOverview()').ledger;
  expect(led.some(l => l.note.includes('公司入账'))).toBe(true);
  // 同月不重复月结
  expect(J(g, 'fdrTick(243)').lifeLeads).toBeUndefined();
});

test('私人团队：招聘中介费、月薪月扣、解雇补偿金，全走个人账户', () => {
  const g = fresh();
  const hire = J(g, 'fdr2HireTeam("driver", "senior")'); // 月薪 12,000，中介费 12,000
  expect(hire).toMatchObject({ ok: true, salaryYuan: 12000, feeYuan: 12000, teamMonthlyYuan: 12000 });
  expect(bank(g)).toBe(1488000);
  expect(J(g, 'fdr2HireTeam("driver", "top")').ok).toBe(false); // 已有人
  expect(life(g).team.find(t => t.roleId === 'driver').member).toMatchObject({ tier: 'senior', salaryYuan: 12000 });

  J(g, 'fdrTick(214)');
  ev(g, 'gDay = 243;');
  const t = J(g, 'fdrTick(243)');
  expect(t.monthlyLifeYuan).toBe(10800 + 12000); // 家庭 + 司机月薪
  expect(t.monthlyChargedYuan).toBe(32500 + 22800);

  const fire = J(g, 'fdr2FireTeam("driver")'); // 补偿 1 个月薪
  expect(fire).toMatchObject({ ok: true, compYuan: 12000, borrowedYuan: 0, teamMonthlyYuan: 0 });
  expect(life(g).team.find(x => x.roleId === 'driver').member).toBeNull();
  expect(J(g, 'fdr2FireTeam("driver")').ok).toBe(false);
  expect(cash(g)).toBe(1000000 - 120000); // 公司只出了工资
});

test('遗嘱比例校验：合计须 100%，律师费扣个人，修改收费更低', () => {
  const g = fresh();
  const bad = J(g, 'fdr2SetWill(50, 30, 10)'); // 合计 90
  expect(bad.ok).toBe(false);
  expect(bad.reason).toContain('100%');
  expect(ev(g, 'GAME.state.founderLife')).toBeUndefined(); // 拒绝零副作用
  const r = J(g, 'fdr2SetWill(50, 40, 10)');
  expect(r).toMatchObject({ ok: true, feeYuan: 8000, revising: false });
  expect(bank(g)).toBe(1492000);
  expect(life(g).will).toMatchObject({ spousePct: 50, childrenPct: 40, charityPct: 10, revisions: 0 });
  const revise = J(g, 'fdr2SetWill(40, 40, 20)');
  expect(revise).toMatchObject({ ok: true, feeYuan: 5000, revising: true });
  expect(life(g).will).toMatchObject({ spousePct: 40, charityPct: 20, revisions: 1 });
  expect(cash(g)).toBe(1000000);
});

test('赠与免税额度与超额缴税：额度内免税、超额 3%、记税务、扣个人账户', () => {
  const g = fresh();
  const r = J(g, 'fdr2Gift("children", 300000)'); // 免税 20 万，超额 10 万 × 3% = 3,000
  expect(r).toMatchObject({ ok: true, to: '子女', amountYuan: 300000, taxYuan: 3000, exemptLeftYuan: 0 });
  expect(bank(g)).toBe(1500000 - 303000);
  expect(J(g, 'fdrOverview()').taxYearYuan).toBe(3000);
  const r2 = J(g, 'fdr2Gift("parents", 100000)'); // 额度已用完，全额 3%
  expect(r2).toMatchObject({ ok: true, to: '父母', taxYuan: 3000 });
  expect(bank(g)).toBe(1500000 - 303000 - 103000);
  expect(life(g).gifts).toHaveLength(2);
  expect(J(g, 'fdr2Gift("children", 2000000)').ok).toBe(false); // 个人账户不够，拒绝
  expect(cash(g)).toBe(1000000);
});

test('家族信托：设立费+划入、管理费月扣、不可取回、满周年分配 4%', () => {
  const g = fresh();
  expect(J(g, 'fdr2SetupTrust(400000)').ok).toBe(false); // 低于 50 万门槛
  expect(ev(g, 'GAME.state.founderLife')).toBeUndefined();
  const r = J(g, 'fdr2SetupTrust(1000000)'); // 划入 100 万 + 设立费 3 万
  expect(r).toMatchObject({ ok: true, balanceYuan: 1000000, setupFeeYuan: 30000, feeMonthlyYuan: 1000 }); // 100万×0.8%/12=667，保底 1,000
  expect(bank(g)).toBe(470000);
  expect(J(g, 'fdr2SetupTrust(600000)').ok).toBe(false); // 已设立
  const wd = J(g, 'fdr2TrustWithdraw(100000)');
  expect(wd.ok).toBe(false);
  expect(wd.reason).toContain('受保护');
  expect(life(g).trust.balanceYuan).toBe(1000000); // 一分没少

  J(g, 'fdrTick(214)');
  ev(g, 'gDay = 243;');
  const t = J(g, 'fdrTick(243)');
  expect(t.monthlyLifeYuan).toBe(10800 + 1000); // 家庭 + 信托管理费

  const dist = J(g, 'fdr2Tick(214 + 365)'); // 设立满周年
  expect(dist.trustDistribution).toMatchObject({ amountYuan: 40000, balanceYuan: 960000 });
  expect(life(g).trust).toMatchObject({ balanceYuan: 960000, distributedYuan: 40000 });
  expect(J(g, 'fdr2Tick(214 + 365)').trustDistribution).toBeNull(); // 防重
  expect(cash(g)).toBe(1000000 - 120000);
});

test('家族持股保控股：创始人+家族合计守 51%，持股真划转并留痕', () => {
  const g = fresh();
  const r = J(g, 'fdr2TransferFamilyEquity(10)');
  expect(r).toMatchObject({ ok: true, founderPct: 68, familyPct: 10, combinedPct: 78 });
  expect(life(g)).toMatchObject({ founderPct: 68, familyPct: 10, combinedPct: 78 });
  expect(ev(g, 'capState().equityStruct.history.some(h => h.kind === "家族持股")')).toBe(true);
  // 创始人个人可低于 51%，只要自家人合计守住控股
  const r2 = J(g, 'fdr2TransferFamilyEquity(30)');
  expect(r2).toMatchObject({ ok: true, founderPct: 38, familyPct: 40, combinedPct: 78 });
  expect(J(g, 'fdr2TransferFamilyEquity(39)').ok).toBe(false); // 名下只剩 38
  expect(bank(g)).toBe(1500000); // 划转不动钱
  expect(cash(g)).toBe(1000000);

  // 合计已跌破 51% 时拒绝再划转
  const g2 = fresh();
  ev(g2, 'var cap = capState(); cap.equityStruct.founderPct = 45; cap.equityStruct.familyPct = 5;');
  const no = J(g2, 'fdr2TransferFamilyEquity(5)');
  expect(no.ok).toBe(false);
  expect(no.reason).toContain('51%');
});

test('个人账户不够记消费贷：团队月薪+家庭开销月扣借贷，不碰公司现金', () => {
  const g = fresh(0); // 公司没钱，工资发不出
  expect(J(g, 'fdr2HireTeam("driver", "normal")').ok).toBe(true); // 中介费 8,000
  ev(g, 'capState().accounts.founder.bankC = 0; gDay = 243;');
  const t = J(g, 'fdrTick(243)'); // 2027-01-01
  // 月度 = 32,500 + 家庭 10,800 + 司机月薪 8,000
  expect(t.monthlyChargedYuan).toBe(51300);
  expect(t.monthlyBorrowedYuan).toBe(51300);
  expect(bank(g)).toBe(0);
  expect(cash(g)).toBe(0);
  const credit = J(g, 'fdrOverview()').debts.find(d => d.kind === 'credit');
  expect(credit.balanceYuan).toBe(51300);
  expect(credit.rateAnnual).toBe(0.18);
});

test('旧档缺字段自愈：没有 life/team/legacy 或字段残缺都能看能动', () => {
  const g = fresh();
  // v2.36 旧档：只有上半场字段
  ev(g, `GAME.state.founderLife = { seq: 3, assets: [], debts: [], ledger: [], related: [], relatedWarnings: [], taxHist: [], bonusYears: {}, reputationHit: 0, lastTickDay: 214, lastMonthlyKey: '2026-12' };`);
  const o = life(g);
  expect(o.housingTier).toBe('current');
  expect(o.family.monthlyYuan).toBe(10800);
  expect(o.team.every(t => t.member === null)).toBe(true);
  expect(ev(g, 'GAME.state.founderLife.life')).toBeUndefined(); // 查看不补键
  const r = J(g, 'fdr2Travel("short")');
  expect(r.ok).toBe(true);
  expect(ev(g, 'typeof GAME.state.founderLife.life')).toBe('object');
  expect(ev(g, 'typeof GAME.state.founderLife.team')).toBe('object');
  expect(ev(g, 'typeof GAME.state.founderLife.legacy')).toBe('object');

  // 字段残缺/写坏：自愈回种子口径，不崩
  const g2 = fresh();
  ev(g2, `GAME.state.founderLife = { assets: [], debts: [], ledger: [], life: { housingTier: 'bogus', energy: '累', network: 9999, family: { children: '多', education: 'x' } }, team: { members: { driver: { tier: 'god' }, ghost: { tier: 'top' } } }, legacy: { will: { spousePct: 1, childrenPct: 1, charityPct: 1 }, trust: { balanceC: -5 } } };`);
  const o2 = life(g2);
  expect(o2.housingTier).toBe('current');
  expect(o2.energy).toBe(70);
  expect(o2.network).toBe(100); // 封顶
  expect(o2.family.children).toBe(2);
  expect(o2.family.education).toBe('public');
  expect(o2.team.find(t => t.roleId === 'driver').member).toMatchObject({ tier: 'normal', salaryYuan: 8000 });
  expect(o2.will).toBeNull(); // 比例不对的遗嘱作废
  expect(o2.trust).toBeNull();
  expect(J(g2, 'fdr2SetWill(60, 30, 10)').ok).toBe(true);
});
