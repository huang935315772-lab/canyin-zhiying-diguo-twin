/* v3.04 上市公司可转换公司债券：发行预案（规模上限、票面利率
 * 阶梯、转股价不低于募集说明书公告日前20/1个交易日均价较高者、
 * 期限、评级与担保明说、过大事门、停牌/窗口期不可披露）、发行
 * 实施（募资扣费净额真进公司现金、面值记负债不虚增净资产、
 * 发行时下限复核上调）、存续期付息（真扣现金、欠息补付）、
 * 转股期（满6个月、真增股本与流通、注册资本/资本公积同步、
 * 创始人摊薄、成本批次不动）、强赎（30日中15日≥130%）、
 * 回售（最后两个计息年度连续30日<70%）、到期兑付、送转除权
 * 转股价同比例下调、校验失败零副作用、旧档清洗、未上市零变化、
 * 界面入口。 */
import { test, expect } from 'vitest';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createGameWithNewMods } from './newmods-harness.js';
import { ev } from './harness.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const load = (g, f) => runInContext(fs.readFileSync(path.join(SB, f), 'utf8'), g, { filename: f });
function newGame() {
  const g = createGameWithNewMods();
  load(g, 'capital/listed.js');
  load(g, 'capital/listed-ui.js');
  return g;
}
const J = (g, code) => JSON.parse(ev(g, `JSON.stringify(${code})`));
function driveToListed(g) {
  ev(g, `GAME.state.stores.total = 90;
    GAME.mut.money.borrowOp385(20000000);
    GAME.state.valuation = { finHistory: [], adjustments: [], paramSets: [], reports: [], compTx: [], openingBS: null };
    var yms = ['2025-12','2026-01','2026-02','2026-03','2026-04','2026-05','2026-06','2026-07','2026-08','2026-09','2026-10','2026-11'];
    yms.forEach(function (ym) { GAME.state.valuation.finHistory.push({ ym: ym, source: 'snapshot', days: 30,
      group: { revC: 3000000000, foodC: 1050000000, laborStoreC: 600000000, laborHqC: 0, rentC: 300000000, delivCostC: 0, taxPaidC: 100000000 } }); });`);
  expect(ev(g, `GAME.mut.capital.ipoStart('SH', 'huanan').ok`)).toBe(true);
  ev(g, `CAP_IPO_PARAMS.rectify.forEach(function (r) { GAME.mut.capital.ipoFixRectify(r.id); });`);
  ev(g, 'GAME.state.time.day += 60; capIpoDaily(capState(), capDay());');
  expect(ev(g, 'GAME.mut.capital.ipoCompleteCoach().ok')).toBe(true);
  ev(g, `CAP_IPO_PARAMS.docs.forEach(function (r) { GAME.mut.capital.ipoPrepareDoc(r.id); });`);
  ev(g, 'GAME.state.time.day += 25; capIpoDaily(capState(), capDay());');
  expect(ev(g, 'GAME.mut.capital.ipoSubmit().ok')).toBe(true);
  ev(g, 'GAME.state.time.day += 10; capIpoDaily(capState(), capDay());');
  for (let i = 0; i < 3; i++) {
    expect(ev(g, `GAME.mut.capital.ipoReply('honest').ok`)).toBe(true);
    ev(g, 'GAME.state.time.day += 10; capIpoDaily(capState(), capDay());');
  }
  const pr = ev(g, 'capIpoPricing()');
  expect(pr.ok).toBe(true);
  expect(ev(g, `capIpoSetPrice(${pr.lowC}).ok`)).toBe(true);
  expect(ev(g, 'capIpoGoListed().ok')).toBe(true);
  ev(g, 'GAME.state.time.day += 60; capListedTick();');
  return g;
}
function gotoWindow(g, expr) {
  let guard = 0;
  while (guard++ < 600) {
    if (ev(g, expr)) break;
    ev(g, 'GAME.state.time.day += 1; capListedTick();');
  }
  expect(ev(g, expr)).toBe(true);
}
const snap = g => J(g, `({cash:GAME.state.money.cash,
  total:capState().listed.sharesTotal, float:capState().listed.sharesFloat,
  plan:capState().listed.cbPlan || null,
  bonds:capState().listed.cbBonds || null,
  hist:capState().listed.cbHist || null,
  disc:(capState().listed.disclosures || []).length,
  lots:capState().listed.costLots, reserve:capState().listed.capitalReserveC,
  reg:capState().equityStruct.regCapitalC,
  founderPct:capState().equityStruct.founderPct,
  bondholderPct:capState().equityStruct.bondholderPct || 0,
  publicPct:capState().equityStruct.publicPct,
  liab:capState().accounts.corp.bondLiabC,
  bank:capState().accounts.founder.bankC,
  ledger:(capState().ledger || []).length})`);
function planInput(g, extra = {}) {
  const info = J(g, 'capListedCbInfo()');
  return { ...info.suggest, ...extra };
}
function issueBond(g, extra = {}) {
  gotoWindow(g, 'capListedCbInfo().canPropose');
  const input = planInput(g, extra);
  expect(ev(g, `capListedCbPropose(${JSON.stringify(input)}).ok`)).toBe(true);
  gotoWindow(g, 'capListedCbInfo().canExecute');
  const r = J(g, 'capListedCbExecute()');
  expect(r.ok).toBe(true);
  return { input, r, bond: J(g, 'capListedCbInfo().bond') };
}
/* 把最近40根K线改成逐日同向9%走势，让近30日整体站上/跌破触发线 */
function fakeBars(g, dir) {
  ev(g, `var L = capState().listed, bond = L.cbBonds[0];
    var bars = L.bars.slice(-40), px = bond.convPriceC;
    bars.forEach(function (b, i) {
      var c = Math.max(101, Math.round(px * Math.pow(${dir}, i)));
      b.o = c; b.h = c; b.l = c; b.c = c; b.amtC = b.v * c;
    });
    capListedNormalize(capState());`);
}

test('未上市零变化：信息/预览/披露/发行/转股/强赎/回售全拒绝，不落可转债账', () => {
  const g = newGame();
  expect(ev(g, 'capListedCbInfo().listed')).toBe(false);
  expect(ev(g, 'capListedCbPreview({amountYuan:3000000}).ok')).toBe(false);
  const r = ev(g, 'capListedCbPropose({amountYuan:3000000, termYears:6, purpose:"扩店"})');
  expect(r.ok).toBe(false);
  expect(r.reason).toContain('还没挂牌上市');
  expect(ev(g, 'capListedCbExecute().ok')).toBe(false);
  expect(ev(g, 'capListedCbCancel().ok')).toBe(false);
  expect(ev(g, 'capListedCbConvert(100000).ok')).toBe(false);
  expect(ev(g, 'capListedCbRedeemNotice().ok')).toBe(false);
  expect(ev(g, 'capListedCbPut(100000).ok')).toBe(false);
  expect(ev(g, '(capState().listed || {}).cbPlan')).toBe(undefined);
  expect(ev(g, '(capState().listed || {}).cbBonds')).toBe(undefined);
  expect(ev(g, '(capState().listed || {}).cbHist')).toBe(undefined);
});

test('方案预览手算：20/1日均价下限/规模上限/利率阶梯/净额/负债/全转股摊薄，预览零副作用', () => {
  const g = driveToListed(newGame());
  gotoWindow(g, 'capListedCbInfo().canPropose');
  const input = planInput(g);
  const before = snap(g);
  const p = J(g, `capListedCbPreview(${JSON.stringify(input)})`);
  expect(p.ok).toBe(true);
  expect(p.feasible).toBe(true);
  const avg = J(g, `(()=>{var bars=capState().listed.bars.filter(b=>b.d<capDay());
    var a20=bars.slice(-20), a1=bars.slice(-1);
    var f=list=>Math.round(list.reduce((s,b)=>s+b.amtC,0)/list.reduce((s,b)=>s+b.v,0));
    return {avg20C:f(a20), avg1C:f(a1)};})()`);
  expect(p.avg20C).toBe(avg.avg20C);
  expect(p.avg1C).toBe(avg.avg1C);
  expect(p.floorC).toBe(Math.max(avg.avg20C, avg.avg1C));
  expect(p.convPriceC).toBeGreaterThanOrEqual(p.floorC);
  expect(p.ratesPct).toEqual([0.2, 0.4, 0.6, 0.8, 1.2, 1.6]);
  expect(p.grossC).toBe(input.amountYuan * 100);
  expect(p.feeC).toBe(Math.round(p.grossC * 0.015));
  expect(p.netYuan).toBe(Math.round((p.grossC - p.feeC) / 100));
  expect(p.maxAmountYuan).toBeLessThanOrEqual(
    Math.floor(p.mktCapC * 0.3 / 100 / 10000) * 10000);
  expect(p.after.liabAfterC).toBe(p.grossC); // 面值记负债
  expect(p.after.cashAfterC).toBe(p.after.cashBeforeC + p.netYuan * 100);
  expect(p.after.convSharesIfAll).toBe(Math.floor(p.grossC / p.convPriceC));
  expect(p.after.founderPctAfterIfAll).toBeLessThan(p.after.founderPctBefore);
  if (p.after.net12C > 0)
    expect(p.after.epsAfterIfAllC).toBeLessThan(p.after.epsBeforeC);
  if (p.after.bvpsBeforeC != null)
    expect(p.after.bvpsAfterIssueC).toBeLessThan(p.after.bvpsBeforeC); // 只因费用减少
  expect(p.note).toContain('AA-');
  expect(p.note).toContain('连带责任保证担保');
  expect(p.note).toContain('130%');
  expect(p.note).toContain('70%');
  expect(snap(g)).toEqual(before);
});

test('方案非法与假类型全拒绝零副作用：破转股价下限/超规模上限/期限用途/字符串冒充', () => {
  const g = driveToListed(newGame());
  gotoWindow(g, 'capListedCbInfo().canPropose');
  const input = planInput(g);
  const info = J(g, 'capListedCbInfo()');
  const before = snap(g);
  const cases = [
    { ...input, convPriceC: input.convPriceC - 1 },
    { ...input, amountYuan: info.maxAmountYuan + 10000 },
    { ...input, amountYuan: 12345 },
    { ...input, amountYuan: String(input.amountYuan) },
    { ...input, termYears: 7 },
    { ...input, termYears: '6' },
    { ...input, convPriceC: '2.5' },
    { ...input, purpose: '买楼炒房' },
    { ...input, purpose: 123 },
    null, 'x', [1, 2], {},
  ];
  for (const c of cases) {
    const r = ev(g, `capListedCbPropose(${JSON.stringify(c)})`);
    expect(r.ok).toBe(false);
    expect(typeof r.reason).toBe('string');
  }
  expect(ev(g, `capListedCbPropose(${JSON.stringify(input)}, 'yes').ok`)).toBe(false);
  const under = ev(g, `capListedCbPropose(${JSON.stringify({ ...input, convPriceC: input.convPriceC - 100 })})`);
  expect(under.reason).toContain('前20个交易日均价');
  const over = ev(g, `capListedCbPropose(${JSON.stringify({ ...input, amountYuan: info.maxAmountYuan + 100000 })})`);
  expect(over.reason).toContain('30%');
  expect(snap(g)).toEqual(before);
});

test('全流程：预案→发行，净额真进现金、面值记负债、股本不动、转股价按发行时下限复核', () => {
  const g = driveToListed(newGame());
  gotoWindow(g, 'capListedCbInfo().canPropose');
  const input = planInput(g, { termYears: 5, purpose: '偿债' });
  const pre = snap(g);
  const plan = J(g, `capListedCbPropose(${JSON.stringify(input)})`);
  expect(plan.ok).toBe(true);
  expect(plan.plan.stage).toBe('股东大会审议中');
  expect(ev(g, `capListedCbPropose(${JSON.stringify(input)}).ok`)).toBe(false);
  const early = ev(g, 'capListedCbExecute()');
  expect(early.ok).toBe(false);
  expect(early.reason).toContain('股东大会');
  const body0 = J(g, 'capListedDisclosures().map(x=>x.body)')
    .find(b => b.includes('董事会审议通过公开发行可转换公司债券预案'));
  expect(body0).toContain('AA-');
  expect(body0).toContain('连带责任保证担保');
  expect(body0).toContain('前20个交易日');
  expect(body0).toContain('130%');
  expect(body0).toContain('70%');
  expect(body0).toContain('偿债');
  const shocks0 = J(g, 'capState().listed.shocks');
  expect(shocks0[shocks0.length - 1].ret).toBeLessThan(0);
  expect(Math.abs(shocks0[shocks0.length - 1].ret)).toBeLessThanOrEqual(0.09);

  gotoWindow(g, 'capListedCbInfo().canExecute');
  const pv = J(g, 'capListedCbExecPreview()');
  expect(pv.ok).toBe(true);
  expect(pv.convPriceC).toBeGreaterThanOrEqual(pv.floorC);
  const cash0 = ev(g, 'GAME.state.money.cash');
  const r = J(g, 'capListedCbExecute()');
  expect(r.ok).toBe(true);
  expect(r.netYuan).toBe(pv.netYuan);
  expect(r.convPriceC).toBe(pv.convPriceC);
  expect(ev(g, 'GAME.state.money.cash')).toBe(cash0 + r.netYuan);
  const post = snap(g);
  expect(post.total).toBe(pre.total); // 发行不增股本
  expect(post.float).toBe(pre.float);
  expect(post.reg).toBe(pre.reg);
  expect(post.reserve).toBe(pre.reserve); // 净资产不虚增
  expect(post.liab).toBe(r.grossC); // 面值记负债
  expect(post.lots).toEqual(pre.lots);
  expect(post.bank).toBe(pre.bank);
  expect(post.plan).toBe(null);
  expect(post.bonds.length).toBe(1);
  expect(post.bonds[0].faceC).toBe(r.grossC);
  expect(post.bonds[0].convertFromDay - post.bonds[0].day).toBe(180);
  expect(post.bonds[0].maturityDay - post.bonds[0].day).toBe(5 * 365);
  const q = J(g, 'capListedQuote()');
  expect(q.knownLiabC).toBeGreaterThanOrEqual(r.grossC); // 同一本负债账
  const titles = J(g, 'capListedDisclosures().map(x=>x.title)');
  expect(titles.some(t => t.includes('公开发行可转换公司债券发行公告'))).toBe(true);
  const ledger = J(g, `capState().ledger.filter(x=>x.kind==='可转债募资')`);
  expect(ledger.length).toBe(1);
  expect(ledger[0].deltaC).toBe(r.netYuan * 100);
  // 存续期不能再发新一期
  gotoWindow(g, '!capListedCbInfo().canPropose');
  expect(ev(g, 'capListedCbInfo().blockReason')).toContain('存续');
});

test('转股：满6个月才可转，真增股本流通、公积同步、创始人摊薄、成本批次不动、EPS同源', () => {
  const g = driveToListed(newGame());
  const { bond } = issueBond(g);
  const early = ev(g, 'capListedCbConvert(100000)');
  expect(early.ok).toBe(false);
  expect(early.reason).toContain('满6个月');
  ev(g, `GAME.state.time.day = ${bond.convertFromDay}; capListedTick();`);
  const pre = snap(g);
  const amountYuan = 100000;
  const shares = Math.floor(amountYuan * 100 / bond.convPriceC);
  const residualYuan = Math.round((amountYuan * 100 - shares * bond.convPriceC) / 100);
  const r = J(g, `capListedCbConvert(${amountYuan})`);
  expect(r.ok).toBe(true);
  expect(r.shares).toBe(shares);
  expect(r.residualYuan).toBe(residualYuan);
  expect(r.costLotsUnchanged).toBe(true);
  const post = snap(g);
  expect(post.cash).toBe(pre.cash - residualYuan);
  expect(post.total).toBe(pre.total + shares);
  expect(post.float).toBe(pre.float + shares);
  expect(post.reg).toBe(pre.reg + shares * 100);
  expect(post.reserve).toBe(pre.reserve + amountYuan * 100 - residualYuan * 100 - shares * 100);
  expect(post.liab).toBe(pre.liab - amountYuan * 100);
  expect(post.founderPct).toBeLessThan(pre.founderPct);
  expect(post.bondholderPct).toBeGreaterThan(0);
  expect(post.lots).toEqual(pre.lots);
  const pctSum = ev(g, `(()=>{var eq=capState().equityStruct;
    return ['founderPct','familyPct','platformPct','investorPct','employeePct',
      'esop2Pct','bondholderPct','treasuryPct','optionPoolPct','placementPct','publicPct']
      .reduce((s,k)=>s+(eq[k]||0),0);})()`);
  expect(Math.abs(pctSum - 100)).toBeLessThan(0.01);
  const q = J(g, 'capListedQuote()');
  expect(q.sharesTotal).toBe(post.total);
  expect(q.epsC).toBe(Math.round(q.net12C / q.sharesTotal));
  if (q.net12C > 0) expect(q.anchorC).toBe(Math.round(q.net12C * 28 / q.sharesTotal));
  // 非法转股零副作用
  const before2 = snap(g);
  for (const bad of ['"100000"', 'true', '12345', '0', '-100', '999999999']) {
    expect(ev(g, `capListedCbConvert(${bad}).ok`)).toBe(false);
  }
  expect(snap(g)).toEqual(before2);
  // 全部转股了结
  const faceYuan = Math.floor(ev(g, 'capListedCbInfo().bond.faceC') / 100);
  const r2 = J(g, `capListedCbConvert(${faceYuan})`);
  expect(r2.ok).toBe(true);
  expect(r2.done).toBe(true);
  expect(ev(g, 'capListedCbInfo().bond')).toBe(null);
  expect(ev(g, 'capListedCbInfo().hist[0].status')).toBe('全部转股');
  expect(ev(g, 'capState().accounts.corp.bondLiabC')).toBe(0);
  // 清洗后转股溢价仍在资本公积里
  const reserve0 = ev(g, 'capState().listed.capitalReserveC');
  ev(g, 'capListedNormalize(capState());');
  expect(ev(g, 'capState().listed.capitalReserveC')).toBe(reserve0);
});

test('付息与到期兑付：真扣公司现金、欠息补付、到期面值加最后一期利息清零负债', () => {
  const g = driveToListed(newGame());
  const { bond } = issueBond(g, { termYears: 3 });
  const faceC = bond.faceC;
  const coupon1Yuan = Math.round(Math.round(faceC * 0.30 / 100) / 100);
  const cash0 = ev(g, 'GAME.state.money.cash');
  ev(g, `GAME.state.time.day = ${bond.day} + 365; capListedTick();`);
  expect(ev(g, 'GAME.state.money.cash')).toBe(cash0 - coupon1Yuan);
  expect(ev(g, 'capListedCbInfo().bond.paidCouponC')).toBe(Math.round(faceC * 0.30 / 100));
  expect(J(g, 'capListedDisclosures().map(x=>x.title)')
    .some(t => t.includes('可转换公司债券付息公告'))).toBe(true);
  // 现金掏空：第二年利息欠付，宽裕后补付
  ev(g, 'GAME.state.money.cash = 0;');
  ev(g, `GAME.state.time.day = ${bond.day} + 730; capListedTick();`);
  const owed = ev(g, 'capListedCbInfo().bond.owedCouponC');
  expect(owed).toBe(Math.round(faceC * 0.60 / 100));
  ev(g, 'GAME.state.money.cash = 20000000; GAME.state.time.day += 1; capListedTick();');
  expect(ev(g, 'capListedCbInfo().bond.owedCouponC')).toBe(0);
  expect(ev(g, 'GAME.state.money.cash')).toBe(20000000 - Math.round(owed / 100));
  // 到期：面值 + 最后一期利息（1.00%）
  const cash1 = ev(g, 'GAME.state.money.cash');
  const finalYuan = Math.round((faceC + Math.round(faceC * 1.00 / 100)) / 100);
  ev(g, `GAME.state.time.day = ${bond.maturityDay}; capListedTick();`);
  expect(ev(g, 'GAME.state.money.cash')).toBe(cash1 - finalYuan);
  expect(ev(g, 'capListedCbInfo().bond')).toBe(null);
  expect(ev(g, 'capListedCbInfo().hist[0].status')).toBe('到期兑付');
  expect(ev(g, 'capState().accounts.corp.bondLiabC')).toBe(0);
  expect(J(g, 'capListedDisclosures().map(x=>x.title)')
    .some(t => t.includes('到期兑付公告'))).toBe(true);
  // 重复推进不重复兑付
  const cash2 = ev(g, 'GAME.state.money.cash');
  ev(g, 'GAME.state.time.day += 10; capListedTick();');
  expect(ev(g, 'GAME.state.money.cash')).toBe(cash2);
});

test('强赎：30日中15日≥130%才可公告，登记日股价高于转股价持有人转股了结', () => {
  const g = driveToListed(newGame());
  const { bond } = issueBond(g);
  const notYet = ev(g, 'capListedCbRedeemNotice()');
  expect(notYet.ok).toBe(false);
  expect(notYet.reason).toContain('130%');
  ev(g, `GAME.state.time.day = ${bond.convertFromDay} + 60; capListedTick();`);
  gotoWindow(g, '!_capListedSensitivePeriod() && !capState().listed.halt');
  fakeBars(g, 1.09);
  const info = J(g, 'capListedCbInfo()');
  expect(info.bond.redeemCount).toBeGreaterThanOrEqual(15);
  expect(info.bond.redeemEligible).toBe(true);
  const pre = snap(g);
  const r = J(g, 'capListedCbRedeemNotice()');
  expect(r.ok).toBe(true);
  expect(ev(g, 'capListedCbRedeemNotice().ok')).toBe(false); // 不重复公告
  expect(J(g, 'capListedDisclosures().map(x=>x.title)')
    .some(t => t.includes('提前赎回可转换公司债券公告'))).toBe(true);
  ev(g, `GAME.state.time.day = ${r.redeemDay}; capListedTick();`);
  const post = snap(g);
  expect(ev(g, 'capListedCbInfo().bond')).toBe(null);
  expect(ev(g, 'capListedCbInfo().hist[0].status')).toBe('强赎转股');
  expect(post.total).toBeGreaterThan(pre.total);
  expect(post.float).toBeGreaterThan(pre.float);
  expect(post.founderPct).toBeLessThan(pre.founderPct);
  expect(post.liab).toBe(0);
  expect(J(g, 'capListedDisclosures().map(x=>x.body)')
    .some(b => b.includes('赎回登记日收盘价'))).toBe(true);
});

test('回售：最后两个计息年度连续30日<70%触发，按面值加应计利息兑付、每年一次', () => {
  const g = driveToListed(newGame());
  const { bond } = issueBond(g, { termYears: 3 });
  const early = ev(g, 'capListedCbPut(100000)');
  expect(early.ok).toBe(false);
  expect(early.reason).toContain('70%');
  ev(g, `GAME.state.time.day = ${bond.maturityDay} - 700; capListedTick();`);
  fakeBars(g, 0.91);
  const info = J(g, 'capListedCbInfo()');
  expect(info.bond.putCount).toBe(30);
  expect(info.bond.putEligible).toBe(true);
  const pre = snap(g);
  const r = J(g, 'capListedCbPut(100000)');
  expect(r.ok).toBe(true);
  expect(r.payYuan).toBe(Math.round((100000 * 100 + r.accruedC) / 100));
  expect(r.accruedC).toBeGreaterThan(0);
  const post = snap(g);
  expect(post.cash).toBe(pre.cash - r.payYuan);
  expect(post.total).toBe(pre.total);
  expect(post.liab).toBe(pre.liab - 100000 * 100);
  // 本计息年度回售权已用过
  const again = ev(g, 'capListedCbPut(100000)');
  expect(again.ok).toBe(false);
  expect(again.reason).toContain('已用过');
  expect(snap(g)).toEqual(post);
});

test('停牌与窗口期不能披露/发行；批文到期终止公告', () => {
  const g = driveToListed(newGame());
  gotoWindow(g, 'capListedCbInfo().canPropose');
  const input = planInput(g);
  expect(ev(g, "capListedHalt('重大事项待披露', 3).ok")).toBe(true);
  ev(g, 'GAME.state.time.day = capState().listed.halt.fromDay; capListedTick();');
  const r1 = ev(g, `capListedCbPropose(${JSON.stringify(input)})`);
  expect(r1.ok).toBe(false);
  expect(r1.reason).toContain('停牌');
  gotoWindow(g, 'capListedCbInfo().canPropose');
  const plan = J(g, `capListedCbPropose(${JSON.stringify(planInput(g))})`);
  expect(plan.ok).toBe(true);
  gotoWindow(g, 'capListedCbInfo().canExecute');
  expect(ev(g, "capListedHalt('重大事项待披露', 3).ok")).toBe(true);
  ev(g, 'GAME.state.time.day = capState().listed.halt.fromDay; capListedTick();');
  const before = snap(g);
  const r2 = ev(g, 'capListedCbExecute()');
  expect(r2.ok).toBe(false);
  expect(r2.reason).toContain('停牌');
  expect(snap(g)).toEqual(before);
  // 窗口期
  const g2 = driveToListed(newGame());
  gotoWindow(g2, '!!_capListedSensitivePeriod()');
  const r3 = ev(g2, `capListedCbPropose(${JSON.stringify(planInput(g2))})`);
  expect(r3.ok).toBe(false);
  expect(r3.reason).toContain('窗口期');
  // 批文到期
  const g3 = driveToListed(newGame());
  gotoWindow(g3, 'capListedCbInfo().canPropose');
  const plan3 = J(g3, `capListedCbPropose(${JSON.stringify(planInput(g3))})`);
  expect(plan3.ok).toBe(true);
  ev(g3, `GAME.state.time.day = ${plan3.plan.expireDay} + 1; capListedTick();`);
  gotoWindow(g3, '!capListedCbInfo().plan');
  expect(ev(g3, 'capListedCbInfo().hist[0].status')).toBe('期限届满未实施');
  expect(J(g3, 'capListedDisclosures().map(x=>x.title)')
    .some(t => t.includes('可转换公司债券批文到期终止公告'))).toBe(true);
  expect(ev(g3, 'capListedCbExecute().ok')).toBe(false);
});

test('大事门：董事会未表决拦披露、退居二线拦发行，亲手确认放行，入账失败回滚', () => {
  const g = driveToListed(newGame());
  gotoWindow(g, 'capListedCbInfo().canPropose');
  const input = planInput(g);
  ev(g, `globalThis.governanceMajorGate = function (kind, amt) {
    return { allowed: false, required: true,
      reason: '股权变动是重大事项，须先上董事会表决通过才能执行' }; };`);
  const before = snap(g);
  const r1 = ev(g, `capListedCbPropose(${JSON.stringify(input)})`);
  expect(r1.ok).toBe(false);
  expect(r1.reason).toContain('董事会');
  expect(snap(g)).toEqual(before);
  ev(g, 'globalThis.governanceMajorGate = undefined;');
  ev(g, `globalThis.governanceMajorExecuteGate = function (kind, amt, opts) {
    if (opts && opts.founderConfirmed) return null;
    return { ok: false, needFounderConfirm: true, founderMustDecide: true,
      blockedBy: ['founder'], majorKind: kind, amountYuan: amt,
      reason: '这件大事须你亲手拍板' }; };`);
  const r2 = ev(g, `capListedCbPropose(${JSON.stringify(input)})`);
  expect(r2.ok).toBe(false);
  expect(r2.needFounderConfirm).toBe(true);
  expect(snap(g)).toEqual(before);
  expect(ev(g, `capListedCbPropose(${JSON.stringify(input)},
    { founderConfirmed: true }).ok`)).toBe(true);
  gotoWindow(g, 'capListedCbInfo().canExecute');
  const beforeExec = snap(g);
  const r3 = ev(g, 'capListedCbExecute()');
  expect(r3.ok).toBe(false);
  expect(r3.needFounderConfirm).toBe(true);
  expect(snap(g)).toEqual(beforeExec);
  ev(g, `globalThis.__gateRollback = 0;
    globalThis.governanceMajorGateRollback = function () { __gateRollback++; };
    globalThis.__earn0 = GAME.mut.money.earn;
    GAME.mut.money.earn = function () { return false; };`);
  const r4 = ev(g, 'capListedCbExecute({ founderConfirmed: true })');
  expect(r4.ok).toBe(false);
  expect(r4.reason).toContain('没能进公司账户');
  expect(ev(g, '__gateRollback')).toBe(1);
  expect(snap(g)).toEqual(beforeExec);
  ev(g, 'GAME.mut.money.earn = __earn0;');
  expect(ev(g, 'capListedCbExecute({ founderConfirmed: true }).ok')).toBe(true);
});

test('送转咬合：转股价同比例除权下调、面值不变；旧档清洗与懒种子', () => {
  const g = driveToListed(newGame());
  const { bond } = issueBond(g);
  gotoWindow(g, 'capListedBonusInfo().canPropose');
  const bonus = J(g, 'capListedBonusPropose(0.4, 0)');
  expect(bonus.ok).toBe(true);
  ev(g, `GAME.state.time.day = ${bonus.exDay} + 5; capListedTick();`);
  const info = J(g, 'capListedCbInfo()');
  expect(info.bond).toBeTruthy();
  expect(info.bond.convPriceC).toBeLessThan(bond.convPriceC);
  expect(Math.abs(info.bond.convPriceC - Math.round(bond.convPriceC / 1.04)))
    .toBeLessThanOrEqual(1);
  expect(info.bond.faceC).toBe(bond.faceC);
  expect(info.bond.convSharesIfAll).toBeGreaterThan(bond.convSharesIfAll);
  // 坏历史/假类型债券丢弃，真债券保留
  ev(g, `var L = capState().listed;
    L.cbHist.push(null, 'x', { day: capDay(), amountYuan: '100' });
    L.cbBonds.push(null, { day: 'x', amountYuan: true });`);
  const info2 = J(g, 'capListedCbInfo()');
  expect(info2.bond).toBeTruthy();
  expect(info2.hist.length).toBe(0);
  // 转股价写到下限以下：方案不认
  const g2 = driveToListed(newGame());
  gotoWindow(g2, 'capListedCbInfo().canPropose');
  expect(ev(g2, `capListedCbPropose(${JSON.stringify(planInput(g2))}).ok`)).toBe(true);
  ev(g2, 'capState().listed.cbPlan.convPriceC = 101;');
  expect(ev(g2, 'capListedCbInfo().plan')).toBe(null);
  // 旧档没有可转债键：读数补齐为空，不编造方案
  ev(g2, `delete capState().listed.cbPlan;
    delete capState().listed.cbBonds; delete capState().listed.cbHist;`);
  const info3 = J(g2, 'capListedCbInfo()');
  expect(info3.plan).toBe(null);
  expect(info3.bond).toBe(null);
  expect(info3.hist).toEqual([]);
});

test('界面：可转债卡预览/进度/转股入口进上市公司页，文案无实现词无裸天数', () => {
  const g = driveToListed(newGame());
  gotoWindow(g, 'capListedCbInfo().canPropose');
  const html = ev(g, '_lstCbHtml(capListedCbInfo())');
  expect(html).toContain('可转换公司债券');
  expect(html).toContain('募集说明书公告日前20个交易日均价');
  expect(html).toContain('lstCbAmountWan');
  expect(html).toContain('lstCbPreview');
  expect(html).toContain('披露可转债预案');
  const input = planInput(g);
  const pv = ev(g, `_lstCbPreviewHtml(capListedCbPreview(${JSON.stringify(input)}))`);
  expect(pv).toContain('方案预览');
  expect(pv).toContain('票面利率逐年递增');
  expect(pv).toContain('AA-');
  expect(ev(g, `capListedCbPropose(${JSON.stringify(input)}).ok`)).toBe(true);
  gotoWindow(g, 'capListedCbInfo().canExecute');
  const html2 = ev(g, '_lstCbHtml(capListedCbInfo())');
  expect(html2).toContain('实施进度');
  expect(html2).toContain('lstCbExecBtn');
  expect(html2).toContain('lstCbExecPreview');
  expect(ev(g, 'capListedCbExecute().ok')).toBe(true);
  const html3 = ev(g, '_lstCbHtml(capListedCbInfo())');
  expect(html3).toContain('存续债券');
  expect(html3).toContain('lstCbConvertBtn');
  expect(html3).toContain('lstCbRedeemBtn');
  expect(html3).toContain('lstCbPutBtn');
  expect(html3).toContain('强赎条款');
  expect(html3).toContain('回售条款');
  const page = ev(g, `var body = { innerHTML: '', querySelector: function () { return null; },
      querySelectorAll: function () { return []; } };
    capRenderListedMarket(body, null, null, null, null); body.innerHTML`);
  expect(page).toContain('可转换公司债券');
  expect(page).toContain('lstCbConvertWan');
  for (const s of [html, pv, html2, html3, page]) {
    expect(s).not.toContain('引擎');
    expect(s).not.toContain('状态机');
    expect(s).not.toContain('模型口径');
    expect(s).not.toContain('先进先出');
    expect(s).not.toMatch(/第\d+天/);
  }
});

test('深化·配售与债券行情：持有人结构/认购倍数、转股价值/溢价/纯债价值随股价联动', () => {
  const g = driveToListed(newGame());
  const { bond } = issueBond(g);
  expect(bond.holderOrigPct + bond.holderInstPct + bond.holderPublicPct).toBe(100);
  expect(bond.subscribeMultiple).toBeGreaterThanOrEqual(2);
  expect(bond.allotRatePct).toBe(Math.round(100 / bond.subscribeMultiple * 100) / 100);
  expect(bond.rating).toBe('AA-');
  const body = J(g, 'capListedDisclosures().map(x=>x.body)')
    .find(b => b.includes('认购倍数'));
  expect(body).toContain('原股东优先配售');
  expect(body).toContain('中签率');
  expect(body).toContain('募集资金进专户');
  // 转股价值手算：每张面值¥100
  expect(bond.convValueC).toBe(Math.round(10000 / bond.convPriceC * bond.priceC));
  expect(bond.pureBondValueC).toBeGreaterThan(0);
  expect(bond.cbPriceC).toBeGreaterThanOrEqual(Math.max(bond.convValueC, bond.pureBondValueC));
  expect(bond.parity).toMatch(/性|平衡/);
  const html = ev(g, '_lstCbHtml(capListedCbInfo())');
  expect(html).toContain('债券行情');
  expect(html).toContain('持有人结构');
  expect(html).toContain('下修条款');
  expect(html).toContain('lstCbReviseBtn');
});

test('深化·下修转股价：85%触发、底线含每股净资产、下修后全转股股数变多、冷却期', () => {
  const g = driveToListed(newGame());
  const { bond } = issueBond(g, { convPriceC: undefined });
  const notYet = ev(g, 'capListedCbReviseDown(null)');
  expect(notYet.ok).toBe(false);
  expect(notYet.reason).toContain('85%');
  ev(g, `GAME.state.time.day = ${bond.convertFromDay} + 40; capListedTick();`);
  gotoWindow(g, '!_capListedSensitivePeriod() && !capState().listed.halt');
  fakeBars(g, 0.91);
  const info = J(g, 'capListedCbInfo()');
  expect(info.bond.reviseCount).toBeGreaterThanOrEqual(15);
  expect(info.bond.reviseEligible).toBe(true);
  expect(info.bond.reviseFloorC).toBeLessThan(info.bond.convPriceC);
  const before = snap(g);
  const tooLow = ev(g, `capListedCbReviseDown(${info.bond.reviseFloorC - 1})`);
  expect(tooLow.ok).toBe(false);
  expect(tooLow.reason).toContain('每股净资产');
  expect(ev(g, `capListedCbReviseDown("${info.bond.reviseFloorC}").ok`)).toBe(false);
  expect(snap(g)).toEqual(before);
  const r = J(g, 'capListedCbReviseDown(null)');
  expect(r.ok).toBe(true);
  expect(r.convPriceC).toBe(info.bond.reviseFloorC);
  expect(r.sharesIfAllAfter).toBeGreaterThan(r.sharesIfAllBefore);
  expect(ev(g, 'capListedCbInfo().bond.convPriceC')).toBe(r.convPriceC);
  expect(ev(g, 'capListedCbInfo().bond.reviseTimes')).toBe(1);
  expect(J(g, 'capListedDisclosures().map(x=>x.title)')
    .some(t => t.includes('向下修正可转换公司债券转股价格公告'))).toBe(true);
  // 冷却期内不能再下修
  const again = ev(g, 'capListedCbReviseDown(null)');
  expect(again.ok).toBe(false);
});

test('深化·持有人行为与公告氛围：强赎提示、评级跟踪、募资进度、自发转股', () => {
  const g = driveToListed(newGame());
  const { bond } = issueBond(g, { termYears: 6 });
  // 跳到转股期后股价大概率站上130%：提示公告与自发转股应出现
  ev(g, `GAME.state.time.day = ${bond.convertFromDay} + 90; capListedTick();`);
  gotoWindow(g, '!_capListedSensitivePeriod() && !capState().listed.halt');
  fakeBars(g, 1.09);
  const pre = snap(g);
  let guard2 = 0;
  while (guard2++ < 90
      && !ev(g, 'capListedDisclosures().some(x=>x.title.includes("预计触发"))')) {
    ev(g, 'GAME.state.time.day += 1; capListedTick();');
  }
  const titles = J(g, 'capListedDisclosures().map(x=>x.title)');
  expect(titles.some(t => t.includes('预计触发可转换公司债券赎回条款提示公告'))).toBe(true);
  const post = snap(g);
  expect(post.total).toBeGreaterThan(pre.total); // 持有人自发转股真增股本
  expect(post.liab).toBeLessThan(pre.liab);
  expect(J(g, 'capListedDisclosures().map(x=>x.body)')
    .some(b => b.includes('自发转股'))).toBe(true);
  // 一年后：跟踪评级与募集资金使用进度公告
  ev(g, `GAME.state.time.day = ${bond.day} + 400; capListedTick();`);
  gotoWindow(g, 'capListedDisclosures().some(x=>x.title.includes("跟踪评级"))');
  const titles2 = J(g, 'capListedDisclosures().map(x=>x.title)');
  expect(titles2.some(t => t.includes('跟踪评级公告'))).toBe(true);
  expect(titles2.some(t => t.includes('募集资金使用进度公告'))).toBe(true);
  const info = J(g, 'capListedCbInfo()');
  if (info.bond) {
    expect(info.bond.proceedsUsedPct).toBeGreaterThan(0);
    expect(['AA-', 'A+', 'A', 'A-']).toContain(info.bond.rating);
  }
});
