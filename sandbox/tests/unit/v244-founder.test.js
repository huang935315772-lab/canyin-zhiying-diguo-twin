/* twin v2.44 · 创始人深化：个人品牌与公众形象 / 慈善公益 / 家族办公室雏形。
 * 规矩不变：全部走个人账户真账、持续支出每月 1 日扣、绝不扣公司现金；
 * 默认开局零变化（形象 50 中性、没账号、没公益项目、没家族办公室，
 * 月扣仍是家庭开销 ¥10,800）；形象只经声誉一条通道影响加盟与银行报价，
 * 公开形象只读口只是拆开看同一笔账，不叠加。旧档缺子键自愈。
 * 日期锚点：第 214 天 = 2026-12-03，第 243 天 = 2027-01-01，
 * 第 302 天 = 2027-03-01（捐赠抵扣汇算退税）。 */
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

test('默认开局零变化：形象中性、无账号无项目无办公室，月扣不变，查看不落键', () => {
  const g = fresh();
  const o = life(g);
  expect(o.monthlyTotalYuan).toBe(10800);
  expect(o.brand).toMatchObject({ imageScore: 50, followers: 0, accountTier: 'none', accountMonthlyYuan: 0, crisis: null });
  expect(o.charity).toMatchObject({ totalYuan: 0, yearDonatedYuan: 0, monthlyYuan: 0, pendingRefundYuan: 0 });
  expect(o.charity.deductCapYuan).toBe(216000); // 年工资 72 万 × 30%
  expect(o.familyOffice.established).toBe(false);
  expect(o.familyOffice.monthlyYuan).toBe(0);
  expect(o.familyOffice.consolidated.bankYuan).toBe(1500000);
  expect(Math.abs(o.reputation.franchiseFactor - 1)).toBeLessThanOrEqual(0.01);
  expect(ev(g, 'GAME.state.founderLife')).toBeUndefined();
  for (const fn of ['brandActivity', 'setBrandAccount', 'repairBrand', 'startCharityProject',
    'stopCharityProject', 'setupFamilyOffice', 'assignFamilyRole', 'setFamilyCharter']) {
    expect(ev(g, `typeof GAME.mut.founder.${fn}`)).toBe('function');
  }
  expect(ev(g, 'typeof GAME.sel.fdrPublicImageImpact')).toBe('function');
  expect(ev(g, 'typeof GAME.sel.fdrFamilyOfficeOverview')).toBe('function');
});

test('个人品牌：专访花个人钱涨形象粉丝，演讲出场费扣税进个人账，公司现金不动', () => {
  const g = fresh(500000);
  const r = J(g, 'fdr2BrandActivity("interview")');
  expect(r.ok).toBe(true);
  expect(r.costYuan).toBe(8000);
  expect(r.followers).toBe(8000);
  expect(bank(g)).toBe(1500000 - 8000);
  expect(cash(g)).toBe(500000);
  // 冷却内不能连着露面
  expect(J(g, 'fdr2BrandActivity("interview")').ok).toBe(false);
  expect(bank(g)).toBe(1500000 - 8000);

  const g2 = fresh(500000);
  const s = J(g2, 'fdr2BrandActivity("speech")');
  expect(s.ok).toBe(true);
  // 形象 50→54，出场费 10000+54×200=20800，代扣 20% 后到账 16640
  expect(s.feeNetYuan).toBe(16640);
  expect(s.feeTaxYuan).toBe(4160);
  expect(bank(g2)).toBe(1500000 - 15000 + 16640);
  expect(cash(g2)).toBe(500000);
  expect(J(g2, 'fdrOverview()').taxYearYuan).toBe(4160);
});

test('形象分只经声誉一条通道影响加盟与银行：只读口与声誉口同数、不叠加', () => {
  const g = fresh();
  const seed = J(g, 'fdr2ReputationImpact()');
  J(g, 'fdr2SetBrandAccount("basic")'); // 落键
  ev(g, 'GAME.state.founderLife.life.brand.image = 90; GAME.state.founderLife.life.brand.followers = 200000;');
  const hi = J(g, 'fdr2ReputationImpact()');
  const img = J(g, 'fdr2PublicImageImpact()');
  expect(hi.score).toBeGreaterThan(seed.score);
  expect(hi.franchiseFactor).toBeGreaterThan(seed.franchiseFactor);
  expect(hi.financingBp).toBeLessThan(seed.financingBp);
  expect(img).toMatchObject({ imageScore: 90, includedInReputation: true });
  expect(img.franchiseFactor).toBe(hi.franchiseFactor); // 同一笔账拆开看
  expect(img.financingBp).toBe(hi.financingBp);
  ev(g, 'GAME.state.founderLife.life.brand.image = 10;');
  const lo = J(g, 'fdr2ReputationImpact()');
  expect(lo.franchiseFactor).toBeLessThan(seed.franchiseFactor);
  expect(lo.financingBp).toBeGreaterThan(seed.financingBp);
});

test('翻车与修复：议论期间不能露面，公开致歉花个人钱把形象挣回来', () => {
  const g = fresh(500000);
  J(g, 'fdr2SetBrandAccount("basic")'); // 开户费 10000
  ev(g, `GAME.state.founderLife.life.brand.image = 40;
         GAME.state.founderLife.life.brand.crisis = { day: 214, kind: 'live', note: '直播里一句话被截出来传开了' };`);
  expect(J(g, 'fdr2BrandActivity("interview")').ok).toBe(false);
  const r = J(g, 'fdr2RepairBrand("apologize")');
  expect(r).toMatchObject({ ok: true, costYuan: 20000, imageScore: 47 });
  expect(life(g).brand.crisis).toBeNull();
  expect(bank(g)).toBe(1500000 - 10000 - 20000);
  expect(cash(g)).toBe(500000);
  expect(J(g, 'fdr2RepairBrand("apologize")').ok).toBe(false); // 没事不用收拾
});

test('账号运营持续支出：每月运营费进月扣，涨粉与形象随月走', () => {
  const g = fresh();
  const r = J(g, 'fdr2SetBrandAccount("basic")');
  expect(r).toMatchObject({ ok: true, feeYuan: 10000, monthlyYuan: 6000 });
  expect(life(g).monthlyTotalYuan).toBe(10800 + 6000);
  J(g, 'fdr2Tick(214)');
  ev(g, 'gDay = 243;');
  J(g, 'fdr2Tick(243)'); // 2027-01-01
  const o = life(g);
  expect(o.brand.followers).toBe(3000);
  expect(o.brand.imageScore).toBe(50.3);
  // 停账号不再花月费
  expect(J(g, 'fdr2SetBrandAccount("none")').monthlyYuan).toBe(0);
  expect(life(g).monthlyTotalYuan).toBe(10800);
});

test('慈善捐赠真账与个人抵扣：额度封顶、次年 3 月退税真进个人账户', () => {
  const g = fresh(500000);
  const r = J(g, 'fdr2Donate(100000)');
  expect(r.ok).toBe(true);
  expect(r.deductibleYuan).toBe(100000);
  expect(r.refundYuan).toBe(30000); // 边际税率 30%
  expect(bank(g)).toBe(1400000);
  expect(cash(g)).toBe(500000);
  // 再捐 20 万：抵扣额度只剩 11.6 万
  const r2 = J(g, 'fdr2Donate(200000)');
  expect(r2.deductibleYuan).toBe(116000);
  expect(r2.refundYuan).toBe(34800);
  expect(life(g).charity.pendingRefundYuan).toBe(64800);
  expect(life(g).charity.deductLeftYuan).toBe(0);
  // 2027-03-01 汇算退税（退税不从公司现金出；公司现金只许不减）
  const cashBefore = cash(g);
  ev(g, 'gDay = 302;');
  const t = J(g, 'fdr2Tick(302)');
  expect(t.charityRefund.amountYuan).toBe(64800);
  expect(bank(g)).toBe(1500000 - 300000 + 64800);
  expect(cash(g)).toBeGreaterThanOrEqual(cashBefore);
  expect(life(g).charity.pendingRefundYuan).toBe(0);
  // 同月重复 tick 不重复退
  expect(J(g, 'fdr2Tick(302)').charityRefund).toBeUndefined();
  expect(bank(g)).toBe(1500000 - 300000 + 64800);
});

test('公益项目：设立花个人钱、每月贴补进月扣、帮到的人实记、停办省月费', () => {
  const g = fresh(500000);
  const r = J(g, 'fdr2StartCharityProject("aid-school")');
  expect(r).toMatchObject({ ok: true, setupYuan: 50000, monthlyYuan: 8000 });
  expect(bank(g)).toBe(1450000);
  expect(cash(g)).toBe(500000);
  expect(life(g).monthlyTotalYuan).toBe(10800 + 8000);
  expect(J(g, 'fdr2StartCharityProject("aid-school")').ok).toBe(false); // 已在办
  J(g, 'fdr2Tick(214)');
  ev(g, 'gDay = 243;');
  J(g, 'fdr2Tick(243)');
  const proj = life(g).charity.projects.find(p => p.id === 'aid-school');
  expect(proj).toMatchObject({ active: true, months: 1, helped: 1, totalInYuan: 58000 });
  const stop = J(g, 'fdr2StopCharityProject("aid-school")');
  expect(stop).toMatchObject({ ok: true, monthlySavedYuan: 8000 });
  expect(life(g).monthlyTotalYuan).toBe(10800);
});

test('家族办公室：设立与管理费走个人账，配偶管财务省一成，分工有年龄门槛', () => {
  const g = fresh(500000);
  expect(J(g, 'fdr2AssignFamilyRole("spouse", "finance")').ok).toBe(false); // 还没办
  const r = J(g, 'fdr2SetupFamilyOffice("basic")');
  expect(r).toMatchObject({ ok: true, feeYuan: 50000, monthlyYuan: 12000 });
  expect(bank(g)).toBe(1450000);
  expect(cash(g)).toBe(500000);
  expect(life(g).monthlyTotalYuan).toBe(10800 + 12000);
  const role = J(g, 'fdr2AssignFamilyRole("spouse", "finance")');
  expect(role).toMatchObject({ ok: true, monthlyYuan: 10800 }); // 省一成
  expect(life(g).monthlyTotalYuan).toBe(10800 + 10800);
  // 小满才 12 岁，担不了家族财务
  expect(J(g, 'fdr2AssignFamilyRole("child-1", "finance")').ok).toBe(false);
  expect(J(g, 'fdr2AssignFamilyRole("child-1", "observer")').ok).toBe(true);
  const cons = life(g).familyOffice.consolidated;
  expect(cons.bankYuan).toBe(1450000);
  expect(cons.combinedPct).toBe(78);
  expect(cons.netYuan).toBe(cons.bankYuan + cons.assetsYuan + cons.trustYuan +
    cons.familyAccountYuan + cons.reserveYuan - cons.debtYuan);
});

test('家族宪章：每年 1 月照规矩留存与公益，只动个人账户，防重', () => {
  const g = fresh(500000);
  J(g, 'fdr2SetupFamilyOffice("basic")'); // -50000
  const ch = J(g, 'fdr2SetFamilyCharter({ reservePct: 10, charityAnnualYuan: 20000, successorId: "child-1" })');
  expect(ch).toMatchObject({ ok: true, feeYuan: 10000, successorName: '小满' });
  expect(bank(g)).toBe(1500000 - 50000 - 10000);
  ev(g, 'gDay = 243;');
  const t = J(g, 'fdr2Tick(243)'); // 2027-01-01
  // 留存 = 年工资 72 万 × 10% = 72000；公益 20000
  expect(t.familyCharter).toMatchObject({ reserveYuan: 72000, charityYuan: 20000, reserveTotalYuan: 72000 });
  expect(bank(g)).toBe(1500000 - 60000 - 92000);
  expect(cash(g)).toBe(500000);
  expect(life(g).familyOffice.reserveYuan).toBe(72000);
  expect(life(g).charity.totalYuan).toBe(20000);
  // 同日重复 tick 不重复划
  expect(J(g, 'fdr2Tick(243)').familyCharter).toBeUndefined();
  expect(bank(g)).toBe(1500000 - 60000 - 92000);
});

test('月扣真账：账号+公益+家族办公室管理费随每月 1 日从个人账户扣', () => {
  const g = fresh(1000000);
  J(g, 'fdr2SetBrandAccount("basic")');       // 开户 10000，月 6000
  J(g, 'fdr2StartCharityProject("aid-school")'); // 设立 50000，月 8000
  J(g, 'fdr2SetupFamilyOffice("basic")');     // 设立 50000，月 12000
  expect(bank(g)).toBe(1500000 - 110000);
  J(g, 'fdrTick(214)'); // 12 月工资
  ev(g, 'gDay = 243;');
  const t = J(g, 'fdrTick(243)'); // 1 月工资 + 月扣
  // 月扣 = 生活 18000 + 房贷 9800 + 养资产 4700 + 家庭 10800 + 账号 6000 + 公益 8000 + 办公室 12000
  expect(t.monthlyChargedYuan).toBe(18000 + 9800 + 4700 + 10800 + 6000 + 8000 + 12000);
  expect(t.monthlyLifeYuan).toBe(10800 + 6000 + 8000 + 12000);
  expect(bank(g)).toBe(1500000 - 110000 + 46410 * 2 - t.monthlyChargedYuan);
  expect(cash(g)).toBe(1000000 - 120000); // 公司只出两月工资
});

test('账户隔离：钱不够明确拒绝、零副作用、不落键、不动公司现金', () => {
  const g = fresh(500000);
  expect(J(g, 'fdr2Donate(99999999)').ok).toBe(false);
  expect(J(g, 'fdr2StartCharityProject("aid-restaurant")').ok).toBe(true); // 30 万够
  expect(J(g, 'fdr2SetupFamilyOffice("full")').ok).toBe(true); // 30 万够
  expect(bank(g)).toBe(900000);
  expect(J(g, 'fdr2Donate(99999999)').ok).toBe(false);
  expect(bank(g)).toBe(900000);
  expect(cash(g)).toBe(500000);

  const g2 = fresh(500000);
  expect(J(g2, 'fdr2Donate(99999999)').ok).toBe(false);
  expect(ev(g2, 'GAME.state.founderLife')).toBeUndefined();
  expect(cash(g2)).toBe(500000);
});

test('旧档自愈：没有 brand/charity/familyOffice 子键也能看、能办，月扣不变', () => {
  const g = fresh();
  ev(g, `GAME.state.founderLife = { seq: 0, assets: [], debts: [], ledger: [], related: [],
    relatedWarnings: [], taxHist: [], bonusYears: {}, reputationHit: 0,
    lastTickDay: null, lastMonthlyKey: '',
    life: { charityTotalC: 500000 }, team: {}, legacy: { familyEquityPct: 0 } };`);
  const o = life(g);
  expect(o.brand.imageScore).toBe(50);
  expect(o.charity.totalYuan).toBe(5000);
  expect(o.familyOffice.established).toBe(false);
  expect(o.monthlyTotalYuan).toBe(10800);
  expect(J(g, 'fdr2Donate(10000)').ok).toBe(true);
  expect(life(g).charity.totalYuan).toBe(15000);
  // 写坏的子键逐项回退
  ev(g, `GAME.state.founderLife.life.brand = { image: '高', accountTier: 'nope' };
         GAME.state.founderLife.legacy.familyOffice = { tier: 'nope', reserveC: -5 };`);
  const o2 = life(g);
  expect(o2.brand.imageScore).toBe(50);
  expect(o2.brand.accountTier).toBe('none');
  expect(o2.familyOffice.established).toBe(false);
  expect(o2.familyOffice.reserveYuan).toBe(0);
});

test('界面入口：创始人页签有名声与家族，三块都在，文案只写游戏世界的事', () => {
  const g = fresh();
  runInContext(fs.readFileSync(path.join(SANDBOX, 'founder/founder-ui.js'), 'utf8'), g, { filename: 'founder/founder-ui.js' });
  expect(ev(g, 'FDR_TABS.includes("名声与家族")')).toBe(true);
  ev(g, 'globalThis.__B = { innerHTML: "", querySelectorAll: () => [], querySelector: () => null };');
  expect(ev(g, 'fdrHome(__B, "名声与家族")')).toBe(true);
  const html = ev(g, '__B.innerHTML');
  for (const txt of ['形象分', '接受专访', '行业演讲', '慈善公益', '扶贫餐厅', '助学基金', '家族办公室', '家族的家底']) {
    expect(html).toContain(txt);
  }
  for (const banned of ['决策引擎', '状态机', '模型口径', '工作台', '指挥中心', 'franchiseFactor', 'financingBp']) {
    expect(html).not.toContain(banned);
  }
});
