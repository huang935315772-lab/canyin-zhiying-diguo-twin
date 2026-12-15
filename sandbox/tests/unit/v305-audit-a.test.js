/* v3.05 深查 A 组（上市资本/私人银行）：回购注销、定向增发、可转债
 * 与减持/质押/授信/送转/成本批次交叉。重点查刷钱与拦截绕过：
 * 定增天价发行、上市后注资按面值增发、上市前资本运作旧入口与
 * 上市股权账打架、定增创始人限售股被减持卖出、K线成交额坏数据
 * 污染均价与回购价、回购逐笔记录上限吞累计账、转股价低于面值、
 * 强赎快进漏付到期票息、方案批文日期/定价基准被改、转股公积与
 * 限售批次坏数据、限售解禁快进披露日期；另列没问题面回归。 */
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
  load(g, 'capops.js');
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
  bank:capState().accounts.founder.bankC,
  total:capState().listed.sharesTotal, float:capState().listed.sharesFloat,
  eq:capState().equityStruct,
  reserve:capState().listed.capitalReserveC,
  liab:(capState().accounts.corp||{}).bondLiabC || 0,
  disc:(capState().listed.disclosures || []).length})`);
function fakeBars(g, dir) {
  ev(g, `var L = capState().listed, bond = L.cbBonds[0];
    var bars = L.bars.slice(-40), px = bond.convPriceC;
    bars.forEach(function (b, i) {
      var c = Math.max(101, Math.round(px * Math.pow(${dir}, i)));
      b.o = c; b.h = c; b.l = c; b.c = c; b.amtC = b.v * c;
    });
    capListedNormalize(capState());`);
}
function issuePlacement(g, extra = {}) {
  gotoWindow(g, 'capListedPlacementInfo().canPropose');
  const info = J(g, 'capListedPlacementInfo()');
  const input = { ...info.suggest, ...extra };
  expect(ev(g, `capListedPlacementPropose(${JSON.stringify(input)}).ok`)).toBe(true);
  gotoWindow(g, 'capListedPlacementInfo().canExecute');
  const r = J(g, 'capListedPlacementExecute()');
  expect(r.ok).toBe(true);
  return { info, input, r };
}
function issueBond(g, extra = {}) {
  gotoWindow(g, 'capListedCbInfo().canPropose');
  const info = J(g, 'capListedCbInfo()');
  const input = { ...info.suggest, ...extra };
  expect(ev(g, `capListedCbPropose(${JSON.stringify(input)}).ok`)).toBe(true);
  gotoWindow(g, 'capListedCbInfo().canExecute');
  const r = J(g, 'capListedCbExecute()');
  expect(r.ok).toBe(true);
  return { info, input, r, bond: J(g, 'capListedCbInfo().bond') };
}

test('定增发行价有上限：天价让机构认购刷公司现金被拦，零副作用', () => {
  const g = driveToListed(newGame());
  gotoWindow(g, 'capListedPlacementInfo().canPropose');
  const info = J(g, 'capListedPlacementInfo()');
  const before = snap(g);
  const sky = { ...info.suggest, priceC: info.avg20C * 10 };
  const p = J(g, `capListedPlacementPreview(${JSON.stringify(sky)})`);
  expect(p.ok === false || p.feasible === false).toBe(true);
  const r = ev(g, `capListedPlacementPropose(${JSON.stringify(sky)})`);
  expect(r.ok).toBe(false);
  expect(r.reason).toContain('发行价');
  expect(ev(g, 'capState().listed.placementPlan')).toBe(null);
  expect(snap(g).cash).toBe(before.cash);
  expect(snap(g).total).toBe(before.total);
  // 上限内（均价120%）仍可预览
  const capPrice = Math.ceil(info.avg20C * 1.2);
  const okP = J(g, `capListedPlacementPreview(${JSON.stringify({ ...info.suggest, priceC: capPrice })})`);
  expect(okP.ok).toBe(true);
  expect(okP.feasible).toBe(true);
});

test('上市后注资与上市前资本运作旧入口不能绕过上市规则改股权', () => {
  const g = driveToListed(newGame());
  ev(g, `capState().accounts.founder.bankC += 500000000;
    GAME.state.valuation.reports = [{ bridge: { equityC: 500000000000 } }];
    GAME.state.employees.list = [{ name: '张三' }];`);
  const before = snap(g);
  const inj = ev(g, `capTransfer('inject', 100000000, {})`);
  expect(inj.ok).toBe(false);
  expect(inj.reason).toContain('定向增发');
  expect(ev(g, 'GAME.mut.capops.issueBond(5000000).ok')).toBe(false);
  expect(ev(g, 'GAME.mut.capops.buyback(10000).ok')).toBe(false);
  expect(ev(g, 'GAME.mut.capops.setupEsop2({poolShares:10000}).ok')).toBe(false);
  const after = snap(g);
  expect(after.cash).toBe(before.cash);
  expect(after.bank).toBe(before.bank);
  expect(after.total).toBe(before.total);
  expect(after.eq.founderPct).toBe(before.eq.founderPct);
  expect(after.eq.publicPct).toBe(before.eq.publicPct);
  // 上市前遗留可转债：转股不能冲掉公众股占比，还本现金结算照常
  ev(g, `GAME.state.capops = { bonds: [{ id: 'cb-old', principalYuan: 5000000,
      issueDay: capDay() - 400, maturityDay: capDay() - 1, couponRate: 0.012,
      convPriceC: 500, nextCouponDay: capDay() - 10, status: '到期待处理',
      couponPaidYuan: 0, couponOwedYuan: 0, convertedShares: 0,
      settledYuan: 0, settledDay: null }],
    buybacks: [], treasuryShares: 0, treasuryCostYuan: 0, cancelledShares: 0,
    totalBoughtShares: 100000, convertedShares: 100000, esop2IssuedShares: 0,
    equityApplied: { converted: 0, bought: 0, cancelled: 0, allocated: 0, esopIssued: 0 },
    esop2: null, holderRel: null,
    newHolderDiv: { payableYuan: 0, paidYuan: 0, owedNotedYuan: 0,
      grossAccruedYuan: 0, taxWithheldYuan: 0, taxPayableYuan: 0, entries: [] },
    log: [], lastDay: capDay(), lastTickDay: capDay(), seq: 1 };`);
  expect(ev(g, `GAME.mut.capops.convertBond('cb-old').ok`)).toBe(false);
  ev(g, 'capopsV255Tick(capDay() + 1);');
  const afterTick = snap(g);
  expect(afterTick.eq.founderPct).toBe(before.eq.founderPct);
  expect(afterTick.eq.publicPct).toBe(before.eq.publicPct);
  expect(afterTick.total).toBe(before.total);
  const repay = ev(g, `GAME.mut.capops.repayBond('cb-old')`);
  expect(repay.ok).toBe(true);
  expect(snap(g).cash).toBe(before.cash - 5000000);
});

test('定增创始人限售股不能被减持卖出：可卖股数扣限售批次', () => {
  const g = driveToListed(newGame());
  ev(g, 'capState().accounts.founder.bankC += 2000000000;');
  const info0 = J(g, 'capListedPlacementInfo()');
  const founderSharesIn = Math.floor(info0.suggest.shares / 2 / 100) * 100;
  issuePlacement(g, { founderShares: founderSharesIn });
  // 把创始人持股压到「限售股 + 1万股」，其余转公众股，合计仍100
  ev(g, `var L = capState().listed, eq = capState().equityStruct;
    var locked = L.placementLocks.filter(x => x.holder === '创始人' && !x.released)
      .reduce((s, x) => s + x.shares, 0);
    var founderShares = locked + 10000;
    var others = ['familyPct','platformPct','investorPct','optionPoolPct','employeePct',
      'bondholderPct','treasuryPct','esop2Pct','placementPct']
      .reduce((s, k) => s + (eq[k] || 0), 0);
    eq.founderPct = founderShares / L.sharesTotal * 100;
    eq.publicPct = 100 - eq.founderPct - others;
    L.listDay = capDay() - 1200; // 发起人限售已满，只剩定增限售
    capListedNormalize(capState());`);
  gotoWindow(g, '!_capListedSensitivePeriod() && !capState().listed.halt && capIsTradingDay(capDay())');
  const fig = J(g, `({founder:_capListedFounderShares(capState()),
    locked:capState().listed.placementLocks.filter(x=>x.holder==='创始人'&&!x.released)
      .reduce((s,x)=>s+x.shares,0), total:capState().listed.sharesTotal})`);
  expect(fig.founder - fig.locked).toBeLessThanOrEqual(10100);
  const shares = 20000; // 超过可卖1万股，但没超过创始人总持股
  expect(shares).toBeLessThan(fig.founder);
  const r = ev(g, `capFounderReducePreclose(${shares}, 'auction')`);
  expect(r.ok).toBe(false);
  expect(r.reason).toMatch(/限售|没押|能减/);
  expect(ev(g, 'capState().listed.reducePlan')).toBe(null);
});

test('K线成交额坏数据清洗：均价不被污染，回购日量上限不被假成交量顶穿', () => {
  const g = driveToListed(newGame());
  ev(g, `var L = capState().listed;
    L.bars.slice(-30).forEach(function (b) { b.amtC = 1; b.v = 1000000000000; });
    capListedNormalize(capState());`);
  const bars = J(g, 'capState().listed.bars.slice(-30)');
  bars.forEach(b => {
    expect(b.amtC).toBeGreaterThanOrEqual(b.v * b.l);
    expect(b.amtC).toBeLessThanOrEqual(b.v * b.h);
  });
  const avg = ev(g, '_capListedBuybackAvg30C(capState().listed, capDay() + 1).avgC');
  const lo = Math.min(...bars.map(b => b.l)), hi = Math.max(...bars.map(b => b.h));
  expect(avg).toBeGreaterThanOrEqual(lo);
  expect(avg).toBeLessThanOrEqual(hi);
  const cap = J(g, `_capListedBuybackTodayCapShares(capState().listed, capDay())`);
  const floatShares = ev(g, 'capState().listed.sharesFloat');
  expect(cap.capShares).toBeLessThanOrEqual(Math.floor(floatShares * 0.25 / 100) * 100);
});

test('回购逐笔记录超上限不吞累计账：金额/股数上限仍咬得住', () => {
  const g = driveToListed(newGame());
  gotoWindow(g, 'capListedBuybackInfo().canPropose');
  const info = J(g, 'capListedBuybackInfo()');
  expect(ev(g, `capListedBuybackPropose(${JSON.stringify(info.suggest)}).ok`)).toBe(true);
  ev(g, `var L = capState().listed, plan = L.buybackPlan;
    plan.sharesCap = 1000000;
    for (var i = 0; i < 405; i++) plan.execs.push({ day: plan.day, shares: 100,
      priceC: plan.priceCapC, grossC: plan.priceCapC * 100, feeC: 500,
      totalC: Math.ceil((plan.priceCapC * 100 + 500) / 100) * 100 });
    capListedNormalize(capState());`);
  const plan = J(g, 'capState().listed.buybackPlan');
  expect(plan.execs.length).toBeLessThanOrEqual(400);
  expect(plan.cumShares).toBe(40500);
  expect(plan.cumGrossC).toBe(405 * plan.priceCapC * 100);
});

test('可转债转股价不能低于面值；强赎快进不漏到期票息', () => {
  const g = driveToListed(newGame());
  const calc = J(g, `_capListedCbCalc(capState(), capState().listed,
    { amountYuan: 3000000, termYears: 6, convPriceC: 100, purpose: '扩店' },
    { benchmark: { avg20C: 80, avg1C: 80, floorC: 80 } })`);
  expect(calc.valid).toBe(false);
  expect(calc.reason).toContain('面值');
  const { bond } = issueBond(g, { termYears: 6 });
  ev(g, `GAME.state.time.day = ${bond.convertFromDay} + 60; capListedTick();`);
  gotoWindow(g, '!_capListedSensitivePeriod() && !capState().listed.halt');
  fakeBars(g, 1.09);
  const notice = J(g, 'capListedCbRedeemNotice()');
  expect(notice.ok).toBe(true);
  fakeBars(g, 0.91); // 登记日股价低于转股价，走现金赎回
  ev(g, 'GAME.state.money.cash = 100000000;');
  /* 把登记日挪到第2个付息日之后再快进越过：逐日推进时第1、2期
   * 票息已付清，快进结算必须一并补上，不能漏付。 */
  const redeemDay = bond.day + 800;
  ev(g, `GAME.state.time.day = ${redeemDay - 36};
    var b0 = capState().listed.cbBonds[0];
    b0.redeemNoticeDay = ${redeemDay - 36}; b0.redeemDay = ${redeemDay};`);
  const cash0 = ev(g, 'GAME.state.money.cash');
  ev(g, `GAME.state.time.day = ${redeemDay + 84}; capListedTick();`);
  expect(ev(g, 'capListedCbInfo().bond')).toBe(null);
  expect(ev(g, 'capListedCbInfo().hist[0].status')).toBe('强赎赎回');
  expect(ev(g, 'capListedCbInfo().hist[0].endDay')).toBe(redeemDay);
  const coupon1 = Math.round(notice.faceC * 0.20 / 100);
  const coupon2 = Math.round(notice.faceC * 0.40 / 100);
  const accrued = ev(g, `_capListedCbAccruedC({ day: ${bond.day}, termYears: 6,
    faceC: ${notice.faceC} }, ${redeemDay})`);
  const expectPayYuan = Math.round((notice.faceC + coupon1 + coupon2 + accrued) / 100);
  expect(cash0 - ev(g, 'GAME.state.money.cash')).toBe(expectPayYuan);
});

test('定增/可转债方案批文日期与定价基准被改后清洗复核，天价方案发不了', () => {
  const g = driveToListed(newGame());
  gotoWindow(g, 'capListedPlacementInfo().canPropose');
  const info = J(g, 'capListedPlacementInfo()');
  expect(ev(g, `capListedPlacementPropose(${JSON.stringify(info.suggest)}).ok`)).toBe(true);
  ev(g, `var p = capState().listed.placementPlan;
    p.expireDay += 10000; p.issueFromDay = p.day + 1;
    p.avg20C *= 10; p.priceC *= 10;
    capListedNormalize(capState());`);
  const plan = J(g, 'capState().listed.placementPlan');
  if (plan) {
    expect(plan.expireDay).toBe(plan.day + 360);
    expect(plan.issueFromDay).toBe(ev(g, `capAddTradingDays(${plan.day}, 10)`));
    expect(plan.avg20C).toBe(info.avg20C);
  }
  gotoWindow(g, 'capListedPlacementInfo().canExecute || !capState().listed.placementPlan');
  const before = snap(g);
  const r = ev(g, 'capListedPlacementExecute()');
  expect(r.ok).toBe(false);
  expect(snap(g).cash).toBe(before.cash);
  expect(snap(g).total).toBe(before.total);
  // 可转债方案日期同样按预案日重算
  gotoWindow(g, 'capListedCbInfo().canPropose');
  const cbInfo = J(g, 'capListedCbInfo()');
  expect(ev(g, `capListedCbPropose(${JSON.stringify(cbInfo.suggest)}).ok`)).toBe(true);
  ev(g, `var cp = capState().listed.cbPlan;
    cp.expireDay += 10000; cp.issueFromDay = cp.day + 1;
    capListedNormalize(capState());`);
  const cbPlan = J(g, 'capState().listed.cbPlan');
  expect(cbPlan.expireDay).toBe(cbPlan.day + 360);
  expect(cbPlan.issueFromDay).toBe(ev(g, `capAddTradingDays(${cbPlan.day}, 10)`));
});

test('可转债转股公积与定增限售批次坏数据封顶，不虚增公积与流通股', () => {
  const g = driveToListed(newGame());
  const { bond } = issueBond(g);
  ev(g, `var b = capState().listed.cbBonds[0];
    b.convertedFaceC = b.grossC; b.redeemedFaceC = b.grossC;
    b.convertedReserveC = 1000000000000000; b.convertedShares = 1000000000;
    capListedNormalize(capState());`);
  const b2 = J(g, 'capState().listed.cbBonds[0]');
  expect(b2.faceC + b2.convertedFaceC + b2.redeemedFaceC).toBeLessThanOrEqual(b2.grossC);
  expect(b2.convertedReserveC).toBeLessThanOrEqual(b2.convertedFaceC);
  expect(ev(g, 'capState().accounts.corp.bondLiabC')).toBe(b2.faceC);
  const g2 = driveToListed(newGame());
  issuePlacement(g2);
  ev(g2, `var L = capState().listed;
    for (var i = 0; i < 3; i++) L.placementLocks.push({ day: capDay(),
      holder: '机构投资者', shares: L.sharesTotal, priceC: 1000,
      unlockDay: capDay() + 180, released: false });
    capListedNormalize(capState());`);
  const fig = J(g2, `({total:capState().listed.sharesTotal,
    float:capState().listed.sharesFloat,
    locked:capState().listed.placementLocks.filter(x=>!x.released)
      .reduce((s,x)=>s+x.shares,0)})`);
  expect(fig.locked).toBeLessThanOrEqual(fig.total - fig.float);
});

test('定增限售解禁快进：披露日期是解禁日，流通股只增一次', () => {
  const g = driveToListed(newGame());
  issuePlacement(g);
  const lock = J(g, 'capState().listed.placementLocks[0]');
  const float0 = ev(g, 'capState().listed.sharesFloat');
  ev(g, `GAME.state.time.day = ${lock.unlockDay} + 30; capListedTick();`);
  const disc = J(g, `capListedDisclosures().filter(x=>x.title.includes('限售股份上市流通'))`);
  expect(disc.length).toBe(1);
  expect(disc[0].day).toBe(lock.unlockDay);
  const float1 = ev(g, 'capState().listed.sharesFloat');
  expect(float1).toBe(float0 + lock.shares);
  ev(g, 'GAME.state.time.day += 30; capListedTick();');
  expect(ev(g, 'capState().listed.sharesFloat')).toBe(float1);
});

test('没问题面：停牌拦截三系统、假类型零副作用、未上市零变化', () => {
  const g = newGame();
  expect(ev(g, 'capListedBuybackInfo().listed')).toBe(false);
  expect(ev(g, 'capListedPlacementInfo().listed')).toBe(false);
  expect(ev(g, 'capListedCbInfo().listed')).toBe(false);
  capListedNormalizeSafe(g);
  expect(ev(g, '(capState().listed || {}).buybackPlan')).toBe(undefined);
  expect(ev(g, '(capState().listed || {}).placementPlan')).toBe(undefined);
  expect(ev(g, '(capState().listed || {}).cbPlan')).toBe(undefined);
  const g2 = driveToListed(newGame());
  gotoWindow(g2, 'capListedPlacementInfo().canPropose && capListedCbInfo().canPropose && capListedBuybackInfo().canPropose');
  const before = snap(g2);
  expect(ev(g2, `capListedPlacementPropose({shares:'10000',priceC:true}).ok`)).toBe(false);
  expect(ev(g2, `capListedCbPropose({amountYuan:'3000000'}).ok`)).toBe(false);
  expect(ev(g2, `capListedBuybackPropose({amountHighC:[1]}).ok`)).toBe(false);
  expect(ev(g2, `capListedPlacementExecute('yes').ok`)).toBe(false);
  expect(snap(g2).cash).toBe(before.cash);
  expect(snap(g2).total).toBe(before.total);
  ev(g2, `var L = capState().listed;
    L.halt = { fromDay: capDay(), untilDay: capDay() + 5, reason: '重大事项待披露' };`);
  const pInfo = J(g2, 'capListedPlacementInfo()');
  expect(ev(g2, `capListedPlacementPropose(${JSON.stringify(pInfo.suggest)}).ok`)).toBe(false);
  const cInfo = J(g2, 'capListedCbInfo()');
  expect(ev(g2, `capListedCbPropose(${JSON.stringify(cInfo.suggest)}).ok`)).toBe(false);
  const bInfo = J(g2, 'capListedBuybackInfo()');
  expect(ev(g2, `capListedBuybackPropose(${JSON.stringify(bInfo.suggest)}).ok`)).toBe(false);
  expect(snap(g2).cash).toBe(before.cash);
  expect(snap(g2).total).toBe(before.total);
});
function capListedNormalizeSafe(g) { ev(g, 'capListedNormalize(capState());'); }

test('没问题面：三方案并存依次实施，股权合计/注册资本/现金负债只记一次', () => {
  const g = driveToListed(newGame());
  gotoWindow(g, 'capListedPlacementInfo().canPropose && capListedCbInfo().canPropose && capListedBuybackInfo().canPropose');
  const pInfo = J(g, 'capListedPlacementInfo()');
  const cInfo = J(g, 'capListedCbInfo()');
  const bInfo = J(g, 'capListedBuybackInfo()');
  expect(ev(g, `capListedBuybackPropose(${JSON.stringify(bInfo.suggest)}).ok`)).toBe(true);
  expect(ev(g, `capListedPlacementPropose(${JSON.stringify(pInfo.suggest)}).ok`)).toBe(true);
  expect(ev(g, `capListedCbPropose(${JSON.stringify(cInfo.suggest)}).ok`)).toBe(true);
  const before = snap(g);
  gotoWindow(g, 'capListedPlacementInfo().canExecute && capListedCbInfo().canExecute');
  const pr = J(g, 'capListedPlacementExecute()');
  expect(pr.ok).toBe(true);
  const cr = J(g, 'capListedCbExecute()');
  expect(cr.ok).toBe(true);
  // 重复发行被拦，募资不双计
  expect(ev(g, 'capListedPlacementExecute().ok')).toBe(false);
  expect(ev(g, 'capListedCbExecute().ok')).toBe(false);
  let guard = 0, bb = null;
  while (guard++ < 120) {
    const prev = J(g, 'capListedBuybackExecPreview(100)');
    if (prev.ok && prev.feasible && !prev.gateReason) {
      bb = J(g, 'capListedBuybackExecute(100)');
      if (bb.ok) break;
    }
    ev(g, 'GAME.state.time.day += 1; capListedTick();');
  }
  expect(bb && bb.ok).toBe(true);
  const after = snap(g);
  expect(after.cash).toBe(before.cash + pr.netYuan + cr.netYuan - bb.totalC / 100);
  expect(after.total).toBe(before.total + pr.shares - bb.shares);
  expect(after.float).toBe(before.float - bb.shares); // 定增限售不进流通，可转债未转股
  expect(after.liab).toBe(cr.grossC);
  expect(after.eq.regCapitalC).toBe(after.total * 100);
  const pctSum = ['founderPct','familyPct','platformPct','investorPct','employeePct',
    'esop2Pct','bondholderPct','treasuryPct','optionPoolPct','placementPct','publicPct']
    .reduce((s, k) => s + (after.eq[k] || 0), 0);
  expect(pctSum).toBeCloseTo(100, 4);
});
