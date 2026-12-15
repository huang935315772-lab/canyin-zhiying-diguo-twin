/* v3.02 上市公司股份回购注销：方案披露（金额区间/股数上限/
 * 价格上限不高于决议前30个交易日均价150%/期限≤12个月/用途注销）、
 * 集中竞价实施（每日≤当日成交量25%、不超价格上限与涨停、100股
 * 整数倍）、现金真扣与大事门、逐笔注销后股本/流通股/注册资本/
 * 资本公积/创始人占比/EPS/净资产/基本面锚同源重算、成本批次不动、
 * 进展与注销公告及次日冲击封顶、停牌/窗口期、到期结案、送转咬合、
 * 旧档清洗、假类型拒绝零副作用、未上市零变化、界面预览与进度条。 */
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
/* 推进到可披露且可实施的日子（交易日、不在停牌/窗口期、均价够30日） */
function gotoBuybackWindow(g) {
  let guard = 0;
  while (guard++ < 500) {
    const ok = ev(g, `capListedBuybackInfo().canPropose && capIsTradingDay(capDay())
      && capListedBuybackInfo().todayCapShares >= 10000`);
    if (ok) break;
    ev(g, 'GAME.state.time.day += 1; capListedTick();');
  }
  expect(ev(g, 'capListedBuybackInfo().canPropose')).toBe(true);
  expect(ev(g, 'capIsTradingDay(capDay())')).toBe(true);
}
function gotoExecWindow(g) {
  let guard = 0;
  while (guard++ < 500) {
    const ok = ev(g, `capListedBuybackInfo().canExecute && capIsTradingDay(capDay())
      && capListedBuybackInfo().todayRemainShares >= 10000`);
    if (ok) break;
    ev(g, 'GAME.state.time.day += 1; capListedTick();');
  }
  expect(ev(g, 'capListedBuybackInfo().canExecute')).toBe(true);
}
const snap = g => J(g, `({cash:GAME.state.money.cash,
  total:capState().listed.sharesTotal, float:capState().listed.sharesFloat,
  plan:capState().listed.buybackPlan || null,
  hist:capState().listed.buybackHist || null,
  disc:(capState().listed.disclosures || []).length,
  lots:capState().listed.costLots, reserve:capState().listed.capitalReserveC,
  reg:capState().equityStruct.regCapitalC,
  founderPct:capState().equityStruct.founderPct,
  publicPct:capState().equityStruct.publicPct,
  bank:capState().accounts.founder.bankC,
  ledger:(capState().ledger || []).length})`);
/* 一套金额适中的方案：上限约现价×20万股，下限一半 */
function planInput(g) {
  const info = J(g, 'capListedBuybackInfo()');
  const high = Math.floor(info.priceC * 200000 / 1000000) * 1000000;
  return { amountLowC: Math.ceil(high / 2), amountHighC: high,
    priceCapC: info.maxPriceCapC, termMonths: 12 };
}

test('未上市零变化：信息/预览/披露/实施/结案全拒绝，不落回购账', () => {
  const g = newGame();
  expect(ev(g, 'capListedBuybackInfo().listed')).toBe(false);
  expect(ev(g, 'capListedBuybackPreview({amountHighC:100000000}).ok')).toBe(false);
  const r = ev(g, 'capListedBuybackPropose({amountHighC:100000000})');
  expect(r.ok).toBe(false);
  expect(r.reason).toContain('还没挂牌上市');
  expect(ev(g, 'capListedBuybackExecute(10000).ok')).toBe(false);
  expect(ev(g, 'capListedBuybackFinish().ok')).toBe(false);
  expect(ev(g, '(capState().listed || {}).buybackPlan')).toBe(undefined);
  expect(ev(g, '(capState().listed || {}).buybackHist')).toBe(undefined);
});

test('方案预览手算：30日均价/150%上限/预计注销/EPS与占比，预览零副作用', () => {
  const g = driveToListed(newGame());
  gotoBuybackWindow(g);
  const input = planInput(g);
  const before = snap(g);
  const p = J(g, `capListedBuybackPreview(${JSON.stringify(input)})`);
  expect(p.ok).toBe(true);
  expect(p.feasible).toBe(true);
  // 决议前30个交易日均价 = 成交总额/成交总量（不含今日）
  const avg = J(g, `(()=>{var bars=capState().listed.bars.filter(b=>b.d<capDay()).slice(-30);
    var amt=bars.reduce((s,b)=>s+b.amtC,0), vol=bars.reduce((s,b)=>s+b.v,0);
    return {n:bars.length, avgC:Math.round(amt/vol)};})()`);
  expect(avg.n).toBe(30);
  expect(p.avg30C).toBe(avg.avgC);
  expect(p.maxPriceCapC).toBe(Math.floor(avg.avgC * 1.5));
  expect(p.sharesCap).toBe(Math.floor(input.amountHighC / input.priceCapC / 100) * 100);
  expect(p.estShares).toBe(Math.min(p.sharesCap,
    Math.floor(input.amountHighC / p.priceC / 100) * 100));
  expect(p.after.sharesTotalAfter).toBe(p.after.sharesTotalBefore - p.estShares);
  expect(p.after.floatAfter).toBe(p.after.floatBefore - p.estShares);
  expect(p.after.founderPctAfter).toBeGreaterThan(p.after.founderPctBefore);
  if (p.after.net12C > 0) expect(p.after.epsAfterC).toBeGreaterThan(p.after.epsBeforeC);
  expect(p.note).toContain('预计注销');
  expect(p.note).toContain('被动上升');
  expect(p.note).toContain('每股收益');
  expect(snap(g)).toEqual(before);
});

test('方案非法与假类型全拒绝零副作用：超150%上限/期限超12月/字符串冒充金额', () => {
  const g = driveToListed(newGame());
  gotoBuybackWindow(g);
  const input = planInput(g);
  const before = snap(g);
  const cases = [
    { ...input, priceCapC: input.priceCapC + 1 },
    { ...input, termMonths: 13 },
    { ...input, termMonths: 0 },
    { ...input, amountLowC: input.amountHighC + 100 },
    { ...input, amountHighC: String(input.amountHighC) },
    { ...input, amountLowC: true },
    { ...input, priceCapC: '10' },
    { ...input, sharesCap: 12345 },
    { ...input, sharesCap: 999999999 },
    null, 'x', [1, 2], {},
  ];
  for (const c of cases) {
    const r = ev(g, `capListedBuybackPropose(${JSON.stringify(c)})`);
    expect(r.ok).toBe(false);
    expect(typeof r.reason).toBe('string');
  }
  expect(ev(g, `capListedBuybackPropose(${JSON.stringify(input)}, 'yes').ok`)).toBe(false);
  const over = ev(g, `capListedBuybackPropose(${JSON.stringify({ ...input, priceCapC: input.priceCapC + 100 })})`);
  expect(over.reason).toContain('150%');
  expect(snap(g)).toEqual(before);
});

test('全流程：披露→集中竞价回购逐笔注销，现金/股本/公积/占比/EPS同源对账', () => {
  const g = driveToListed(newGame());
  gotoBuybackWindow(g);
  const input = planInput(g);
  const pre = snap(g);
  const founderShares0 = ev(g, 'capListedBuybackInfo().founderShares');
  const plan = J(g, `capListedBuybackPropose(${JSON.stringify(input)})`);
  expect(plan.ok).toBe(true);
  expect(plan.plan.amountLowC).toBe(input.amountLowC);
  expect(plan.plan.amountHighC).toBe(input.amountHighC);
  expect(plan.plan.priceCapC).toBe(input.priceCapC);
  expect(plan.plan.purpose).toBe('注销');
  // 方案在途不能再发新方案
  expect(ev(g, `capListedBuybackPropose(${JSON.stringify(input)}).ok`)).toBe(false);
  const titles0 = J(g, 'capListedDisclosures().map(x=>x.title)');
  expect(titles0.some(t => t.includes('回购公司股份方案公告'))).toBe(true);
  const body0 = J(g, 'capListedDisclosures().map(x=>x.body)').find(b => b.includes('董事会审议通过'));
  expect(body0).toContain('150%');
  expect(body0).toContain('注销');
  expect(body0).toContain('25%');
  // 披露冲击进次一交易日且封顶
  const shocks0 = J(g, 'capState().listed.shocks');
  expect(shocks0.length).toBeGreaterThan(0);
  expect(Math.abs(shocks0[shocks0.length - 1].ret)).toBeLessThanOrEqual(0.09);

  const info = J(g, 'capListedBuybackInfo()');
  const shares = Math.min(10000, info.todayRemainShares);
  const pv = J(g, `capListedBuybackExecPreview(${shares})`);
  expect(pv.ok).toBe(true);
  expect(pv.feasible).toBe(true);
  expect(pv.priceC).toBeLessThanOrEqual(input.priceCapC);
  expect(pv.priceC).toBeLessThanOrEqual(pv.limitUpC);
  const cash0 = ev(g, 'GAME.state.money.cash');
  const r = J(g, `capListedBuybackExecute(${shares})`);
  console.log('EXEC2', r); expect(r.ok).toBe(true);
  expect(r.priceC).toBe(pv.priceC); // 预览与成交同一口径
  expect(r.totalC).toBe(pv.totalC);
  expect(ev(g, 'GAME.state.money.cash')).toBe(cash0 - r.totalC / 100); // 现金真扣
  expect(r.sharesTotalAfter).toBe(pre.total - shares);
  expect(r.floatAfter).toBe(pre.float - shares);
  expect(r.founderShares).toBe(founderShares0); // 股数不变
  expect(r.founderPctAfter).toBeGreaterThan(r.founderPctBefore); // 占比被动上升
  expect(ev(g, 'capListedBuybackInfo().founderShares')).toBe(founderShares0);
  const post = snap(g);
  expect(post.reg).toBe(pre.reg - shares * 100); // 注册资本按面值减
  expect(post.reserve).toBe(Math.max(0, pre.reserve - (r.totalC - shares * 100))); // 超面值冲资本公积
  expect(post.lots).toEqual(pre.lots); // 成本批次一分不动
  expect(post.bank).toBe(pre.bank); // 创始人个人账户不动
  expect(post.plan.cumShares).toBe(shares);
  expect(post.plan.cumGrossC).toBe(r.grossC);
  expect(r.progressPct).toBe(Math.round(r.grossC / input.amountHighC * 10000) / 100);
  // 持股合计仍为100（公众股扣卖出部分，其余占比被动上升）
  const pctSum = ev(g, `(()=>{var eq=capState().equityStruct;
    return ['founderPct','familyPct','platformPct','investorPct','employeePct',
      'esop2Pct','bondholderPct','treasuryPct','optionPoolPct','publicPct']
      .reduce((s,k)=>s+(eq[k]||0),0);})()`);
  expect(Math.abs(pctSum - 100)).toBeLessThan(0.01);
  // EPS/基本面锚读注销后总股本这一处，不双计
  const q = J(g, 'capListedQuote()');
  expect(q.sharesTotal).toBe(r.sharesTotalAfter);
  expect(q.epsC).toBe(Math.round(q.net12C / q.sharesTotal));
  if (q.net12C > 0) {
    expect(q.anchorC).toBe(Math.round(q.net12C * 28 / q.sharesTotal));
    expect(r.anchorAfterC).toBe(q.anchorC);
    expect(r.epsAfterC).toBeGreaterThan(r.epsBeforeC);
  }
  // 进展暨注销公告 + 流水
  const titles = J(g, 'capListedDisclosures().map(x=>x.title)');
  expect(titles.some(t => t.includes('回购股份进展暨股份注销公告'))).toBe(true);
  const ledger = J(g, `capState().ledger.filter(x=>x.kind==='股份回购注销')`);
  expect(ledger.length).toBe(1);
  expect(ledger[0].deltaC).toBe(-r.totalC);
  // 实施冲击封顶、进次一交易日
  const shocks = J(g, 'capState().listed.shocks');
  const lastShock = shocks[shocks.length - 1];
  expect(lastShock.ret).toBeGreaterThan(0);
  expect(lastShock.ret).toBeLessThanOrEqual(0.02);
  expect(ev(g, `capIsTradingDay(${lastShock.effDay})`)).toBe(true);
  expect(lastShock.effDay).toBeGreaterThan(ev(g, 'capDay()'));
});

test('实施限额：每日25%成交量/100股整数倍/金额与股数上限，超限拒绝零副作用', () => {
  const g = driveToListed(newGame());
  gotoBuybackWindow(g);
  const input = planInput(g);
  expect(ev(g, `capListedBuybackPropose(${JSON.stringify(input)}).ok`)).toBe(true);
  const info = J(g, 'capListedBuybackInfo()');
  const before = snap(g);
  const overDaily = info.todayCapShares + 100;
  const r1 = ev(g, `capListedBuybackExecute(${overDaily})`);
  expect(r1.ok).toBe(false);
  expect(r1.reason).toContain('25%');
  expect(ev(g, 'capListedBuybackExecute(10050).ok')).toBe(false);
  expect(ev(g, `capListedBuybackExecute('10000').ok`).valueOf()).toBe(false);
  expect(ev(g, 'capListedBuybackExecute(true).ok')).toBe(false);
  expect(ev(g, 'capListedBuybackExecute(0).ok')).toBe(false);
  expect(snap(g)).toEqual(before);
  // 当日买满25%后同日再买被拦
  const full = info.todayRemainShares;
  if (full >= 100 && full * info.priceC <= input.amountHighC) {
    expect(ev(g, `capListedBuybackExecute(${full}).ok`)).toBe(true);
    const r2 = ev(g, 'capListedBuybackExecute(100)');
    expect(r2.ok).toBe(false);
    expect(r2.reason).toContain('25%');
  }
});

test('现金不足拒绝零副作用；方案下限超过现金预览就说清办不了', () => {
  const g = driveToListed(newGame());
  gotoBuybackWindow(g);
  const input = planInput(g);
  expect(ev(g, `capListedBuybackPropose(${JSON.stringify(input)}).ok`)).toBe(true);
  ev(g, 'GAME.mut.money.spend(GAME.state.money.cash - 1000, "大额支出");');
  const before = snap(g);
  const r = ev(g, 'capListedBuybackExecute(10000)');
  expect(r.ok).toBe(false);
  expect(r.reason).toContain('现金');
  expect(snap(g)).toEqual(before);
  // 现金掏空后新方案（先结案当前方案到下限办不到，改看预览口径）
  const pv = J(g, `capListedBuybackPreview(${JSON.stringify(input)})`);
  expect(pv.blockers.join('；')).toContain('现金');
});

test('停牌与定期报告窗口期：不能披露、不能实施', () => {
  const g = driveToListed(newGame());
  gotoBuybackWindow(g);
  const input = planInput(g);
  expect(ev(g, "capListedHalt('重大事项待披露', 3).ok")).toBe(true);
  ev(g, 'GAME.state.time.day = capState().listed.halt.fromDay; capListedTick();');
  const r1 = ev(g, `capListedBuybackPropose(${JSON.stringify(input)})`);
  expect(r1.ok).toBe(false);
  expect(r1.reason).toContain('停牌');
  // 复牌后披露，再停牌实施被拦
  gotoBuybackWindow(g);
  const input2 = planInput(g);
  expect(ev(g, `capListedBuybackPropose(${JSON.stringify(input2)}).ok`)).toBe(true);
  expect(ev(g, "capListedHalt('重大事项待披露', 3).ok")).toBe(true);
  ev(g, 'GAME.state.time.day = capState().listed.halt.fromDay; capListedTick();');
  const before = snap(g);
  const r2 = ev(g, 'capListedBuybackExecute(10000)');
  expect(r2.ok).toBe(false);
  expect(r2.reason).toContain('停牌');
  expect(snap(g)).toEqual(before);
  // 窗口期披露被拦（新局推进到定期报告窗口）
  const g2 = driveToListed(newGame());
  let guard = 0;
  while (!ev(g2, '!!_capListedSensitivePeriod()') && guard++ < 500) {
    ev(g2, 'GAME.state.time.day += 1; capListedTick();');
  }
  expect(ev(g2, '!!_capListedSensitivePeriod()')).toBe(true);
  const info2 = J(g2, 'capListedBuybackInfo()');
  const r3 = ev(g2, `capListedBuybackPropose(${JSON.stringify({
    amountLowC: 100000000, amountHighC: 200000000,
    priceCapC: info2.maxPriceCapC || 100, termMonths: 12 })})`);
  expect(r3.ok).toBe(false);
  expect(r3.reason).toContain('窗口期');
});

test('达到下限可结案、未达下限不能随意终止；到期未达下限自动结案公告', () => {
  const g = driveToListed(newGame());
  gotoBuybackWindow(g);
  const info = J(g, 'capListedBuybackInfo()');
  const low = Math.floor(info.priceC * 5000 / 100000) * 100000;
  const input = { amountLowC: Math.max(low, 100 * info.maxPriceCapC),
    amountHighC: Math.max(low, 100 * info.maxPriceCapC) * 4,
    priceCapC: info.maxPriceCapC, termMonths: 12 };
  expect(ev(g, `capListedBuybackPropose(${JSON.stringify(input)}).ok`)).toBe(true);
  const early = ev(g, 'capListedBuybackFinish()');
  expect(early.ok).toBe(false);
  expect(early.reason).toContain('下限');
  gotoExecWindow(g);
  expect(ev(g, 'capListedBuybackExecute(10000).ok')).toBe(true);
  expect(ev(g, 'capListedBuybackInfo().plan.reachedLow')).toBe(true);
  const fin = J(g, 'capListedBuybackFinish()');
  expect(fin.ok).toBe(true);
  expect(fin.hist.status).toBe('实施完毕');
  expect(ev(g, 'capListedBuybackInfo().plan')).toBe(null);
  expect(J(g, 'capListedDisclosures().map(x=>x.title)')
    .some(t => t.includes('实施完毕暨股份注销公告'))).toBe(true);
  // 到期未达下限
  const g2 = driveToListed(newGame());
  gotoBuybackWindow(g2);
  const input2 = { ...planInput(g2), termMonths: 1 };
  const plan2 = J(g2, `capListedBuybackPropose(${JSON.stringify(input2)})`);
  expect(plan2.ok).toBe(true);
  ev(g2, `GAME.state.time.day = ${plan2.plan.expireDay} + 1; capListedTick();`);
  // 到期撞上定期报告窗口期时结案公告顺延，逐日推进到窗口结束
  let guard2 = 0;
  while (ev(g2, '!!capListedBuybackInfo().plan') && guard2++ < 120) {
    ev(g2, 'GAME.state.time.day += 1; capListedTick();');
  }
  const info2 = J(g2, 'capListedBuybackInfo()');
  expect(info2.plan).toBe(null);
  expect(info2.hist.length).toBe(1);
  expect(info2.hist[0].status).toBe('期限届满未达下限');
  expect(J(g2, 'capListedDisclosures().map(x=>x.title)')
    .some(t => t.includes('期限届满暨股份注销公告'))).toBe(true);
  expect(ev(g2, 'capListedBuybackExecute(10000).ok')).toBe(false);
});

test('大事门：董事会未表决拦披露、退居二线拦实施，亲手确认放行，划款失败回滚', () => {
  const g = driveToListed(newGame());
  gotoBuybackWindow(g);
  const input = planInput(g);
  // 董事会那道门拦下披露
  ev(g, `globalThis.governanceMajorGate = function (kind, amt) {
    return { allowed: false, required: true,
      reason: '股权变动是重大事项，须先上董事会表决通过才能执行' }; };`);
  const before = snap(g);
  const r1 = ev(g, `capListedBuybackPropose(${JSON.stringify(input)})`);
  expect(r1.ok).toBe(false);
  expect(r1.reason).toContain('董事会');
  expect(snap(g)).toEqual(before);
  ev(g, 'globalThis.governanceMajorGate = undefined;');
  // 退居二线聚合门：披露与实施都要亲手确认
  ev(g, `globalThis.governanceMajorExecuteGate = function (kind, amt, opts) {
    if (opts && opts.founderConfirmed) return null;
    return { ok: false, needFounderConfirm: true, founderMustDecide: true,
      blockedBy: ['founder'], majorKind: kind, amountYuan: amt,
      reason: '这件大事须你亲手拍板' }; };`);
  const r2 = ev(g, `capListedBuybackPropose(${JSON.stringify(input)})`);
  expect(r2.ok).toBe(false);
  expect(r2.needFounderConfirm).toBe(true);
  expect(snap(g)).toEqual(before);
  expect(ev(g, `capListedBuybackPropose(${JSON.stringify(input)},
    { founderConfirmed: true }).ok`)).toBe(true);
  gotoExecWindow(g);
  const beforeExec = snap(g);
  const r3 = ev(g, 'capListedBuybackExecute(10000)');
  expect(r3.ok).toBe(false);
  expect(r3.needFounderConfirm).toBe(true);
  expect(snap(g)).toEqual(beforeExec);
  expect(ev(g, 'capListedBuybackExecute(10000, { founderConfirmed: true }).ok')).toBe(true);
  // 现金划出失败：过门账回滚、整笔零副作用
  gotoExecWindow(g);
  ev(g, `globalThis.__gateRollback = 0;
    globalThis.governanceMajorExecuteGate = function () { return null; };
    globalThis.governanceMajorGateRollback = function () { __gateRollback++; };
    globalThis.__spend0 = GAME.mut.money.spend;
    GAME.mut.money.spend = function () { return false; };`);
  const beforeFail = snap(g);
  const r4 = ev(g, 'capListedBuybackExecute(10000)');
  expect(r4.ok).toBe(false);
  expect(r4.reason).toContain('划出失败');
  expect(ev(g, '__gateRollback')).toBe(1);
  expect(snap(g)).toEqual(beforeFail);
  ev(g, 'GAME.mut.money.spend = __spend0;');
});

test('送转咬合：除权后回购价格上限下调、股数上限同比例增、金额不变', () => {
  const g = driveToListed(newGame());
  gotoBuybackWindow(g);
  ev(g, 'GAME.mut.money.earn(30000000, "经营回款");');
  const input = planInput(g);
  const plan = J(g, `capListedBuybackPropose(${JSON.stringify(input)})`);
  expect(plan.ok).toBe(true);
  gotoExecWindow(g);
  expect(ev(g, 'capListedBuybackExecute(10000).ok')).toBe(true);
  const cumGross0 = ev(g, 'capListedBuybackInfo().plan.cumGrossC');
  // 送转预案与除权（窗口不合时推进到可披露日）
  let guard = 0;
  while (!ev(g, 'capListedBonusInfo().canPropose') && guard++ < 500) {
    ev(g, 'GAME.state.time.day += 1; capListedTick();');
  }
  const bonus = J(g, 'capListedBonusPropose(0.4, 0)');
  expect(bonus.ok).toBe(true);
  ev(g, `GAME.state.time.day = ${bonus.exDay} + 5; capListedTick();`);
  const info = J(g, 'capListedBuybackInfo()');
  expect(info.plan).toBeTruthy();
  expect(info.plan.amountHighC).toBe(input.amountHighC);
  expect(info.plan.cumGrossC).toBe(cumGross0);
  expect(info.plan.priceCapC).toBeLessThan(input.priceCapC);
  expect(info.plan.sharesCap).toBeGreaterThan(plan.plan.sharesCap);
  expect(info.plan.cumShares).toBe(Math.round(10000 * 1.04));
  // 除权后价格上限已下调并照常执法：股价在上限之上买不到，
  // 跌回上限以下则按新上限成交
  gotoExecWindow(g);
  const pv2 = J(g, 'capListedBuybackExecPreview(10000)');
  if (pv2.feasible) {
    const r = J(g, 'capListedBuybackExecute(10000)');
    expect(r.ok).toBe(true);
    expect(r.priceC).toBeLessThanOrEqual(info.plan.priceCapC);
  } else {
    expect(pv2.blockers.join('；')).toContain('价格上限');
    const beforeExec = snap(g);
    expect(ev(g, 'capListedBuybackExecute(10000).ok')).toBe(false);
    expect(snap(g)).toEqual(beforeExec);
  }
});

test('旧档清洗：上限写高钳回150%、假类型方案作废、坏历史丢弃、逐笔账重算', () => {
  const g = driveToListed(newGame());
  gotoBuybackWindow(g);
  const input = planInput(g);
  expect(ev(g, `capListedBuybackPropose(${JSON.stringify(input)}).ok`)).toBe(true);
  gotoExecWindow(g);
  expect(ev(g, 'capListedBuybackExecute(10000).ok')).toBe(true);
  const cum0 = J(g, 'capListedBuybackInfo().plan');
  // 把价格上限与累计数写坏：上限钳回、累计按逐笔账重算
  ev(g, `var L = capState().listed;
    L.buybackPlan.priceCapC = 9999999; L.buybackPlan.avg30C = 9999999;
    L.buybackPlan.cumShares = 999999999; L.buybackPlan.cumGrossC = 999999999;
    L.buybackPlan.execs.push({ day: 'x', shares: '10000', priceC: true });
    L.buybackHist = [null, 'x', { day: capDay(), amountLowC: '1' }];`);
  const info = J(g, 'capListedBuybackInfo()');
  expect(info.plan.priceCapC).toBeLessThanOrEqual(input.priceCapC);
  expect(info.plan.cumShares).toBe(cum0.cumShares);
  expect(info.plan.cumGrossC).toBe(cum0.cumGrossC);
  expect(info.hist.length).toBe(0);
  // 假类型方案整套作废，不影响股本
  const total0 = ev(g, 'capState().listed.sharesTotal');
  ev(g, `capState().listed.buybackPlan = { day: capDay(), amountLowC: '100',
    amountHighC: true, priceCapC: {}, sharesCap: [], termMonths: '12' };`);
  expect(ev(g, 'capListedBuybackInfo().plan')).toBe(null);
  expect(ev(g, 'capState().listed.sharesTotal')).toBe(total0);
  // 旧档没有回购键：读数补齐为空，不编造方案
  ev(g, 'delete capState().listed.buybackPlan; delete capState().listed.buybackHist;');
  const info2 = J(g, 'capListedBuybackInfo()');
  expect(info2.plan).toBe(null);
  expect(info2.hist).toEqual([]);
});

test('界面：回购卡预览/进度条/实施入口进上市公司页，文案无实现词无裸天数', () => {
  const g = driveToListed(newGame());
  gotoBuybackWindow(g);
  const html = ev(g, '_lstBuybackHtml(capListedBuybackInfo())');
  expect(html).toContain('股份回购注销');
  expect(html).toContain('决议前30个交易日均价');
  expect(html).toContain('lstBuybackLowWan');
  expect(html).toContain('lstBuybackPreview');
  expect(html).toContain('披露回购方案');
  const input = planInput(g);
  const pv = ev(g, `_lstBuybackPreviewHtml(capListedBuybackPreview(${JSON.stringify(input)}))`);
  expect(pv).toContain('方案预览');
  expect(pv).toContain('预计注销');
  expect(pv).toContain('每股收益');
  expect(ev(g, `capListedBuybackPropose(${JSON.stringify(input)}).ok`)).toBe(true);
  gotoExecWindow(g);
  expect(ev(g, 'capListedBuybackExecute(10000).ok')).toBe(true);
  const html2 = ev(g, '_lstBuybackHtml(capListedBuybackInfo())');
  expect(html2).toContain('实施进度');
  expect(html2).toContain('累计回购注销');
  expect(html2).toContain('lstBuybackExecBtn');
  expect(html2).toContain('lstBuybackExecPreview');
  const epv = ev(g, '_lstBuybackExecPreviewHtml(capListedBuybackExecPreview(10000))');
  expect(epv).toContain('这次回购预览');
  expect(epv).toContain('25% 上限');
  const page = ev(g, `var body = { innerHTML: '', querySelector: function () { return null; },
      querySelectorAll: function () { return []; } };
    capRenderListedMarket(body, null, null, null, null); body.innerHTML`);
  expect(page).toContain('股份回购注销');
  expect(page).toContain('lstBuybackExecBtn');
  for (const s of [html, pv, html2, epv, page]) {
    expect(s).not.toContain('引擎');
    expect(s).not.toContain('状态机');
    expect(s).not.toContain('模型口径');
    expect(s).not.toContain('先进先出');
    expect(s).not.toMatch(/第\d+天/);
  }
});
