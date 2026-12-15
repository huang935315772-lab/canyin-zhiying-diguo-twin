/* v3.03 上市公司定向增发（再融资）：预案披露（发行价不低于定价
 * 基准日前20个交易日均价80%、发行股数≤发行前总股本30%、募资
 * 用途真实、机构/战略投资者与创始人认购）、股东大会后发行缴款
 * （募资净额扣承销费真进公司现金、总股本真增流通股不动、注册
 * 资本/资本公积真增、创始人占比摊薄与跨50%/30%警示、创始人
 * 认购款只出个人账户并进成本批次）、限售批次（机构6个月/创始
 * 人18个月）到期解禁进流通、三段公告与冲击封顶、EPS/净资产/
 * 基本面锚同源重算、停牌/窗口期、在途不可发新、批文到期终止、
 * 送转除权同比例调整、旧档清洗、假类型拒绝零副作用、未上市
 * 零变化、界面预览与实施进度。 */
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
function gotoPlacementWindow(g) {
  let guard = 0;
  while (guard++ < 500) {
    if (ev(g, 'capListedPlacementInfo().canPropose')) break;
    ev(g, 'GAME.state.time.day += 1; capListedTick();');
  }
  expect(ev(g, 'capListedPlacementInfo().canPropose')).toBe(true);
}
function gotoExecWindow(g) {
  let guard = 0;
  while (guard++ < 500) {
    if (ev(g, 'capListedPlacementInfo().canExecute')) break;
    ev(g, 'GAME.state.time.day += 1; capListedTick();');
  }
  expect(ev(g, 'capListedPlacementInfo().canExecute')).toBe(true);
}
const snap = g => J(g, `({cash:GAME.state.money.cash,
  total:capState().listed.sharesTotal, float:capState().listed.sharesFloat,
  plan:capState().listed.placementPlan || null,
  hist:capState().listed.placementHist || null,
  locks:capState().listed.placementLocks || null,
  disc:(capState().listed.disclosures || []).length,
  lots:capState().listed.costLots, reserve:capState().listed.capitalReserveC,
  reg:capState().equityStruct.regCapitalC,
  founderPct:capState().equityStruct.founderPct,
  placementPct:capState().equityStruct.placementPct || 0,
  publicPct:capState().equityStruct.publicPct,
  bank:capState().accounts.founder.bankC,
  ledger:(capState().ledger || []).length})`);
/* 一套适中方案：发行总股本10%、底价、机构认购、扩店 */
function planInput(g, extra = {}) {
  const info = J(g, 'capListedPlacementInfo()');
  return { shares: Math.floor(info.sharesTotal * 0.10 / 100) * 100,
    priceC: info.floorPriceC, founderShares: 0,
    purpose: '扩店', subscriberType: '机构投资者', ...extra };
}

test('未上市零变化：信息/预览/披露/发行/终止全拒绝，不落定增账', () => {
  const g = newGame();
  expect(ev(g, 'capListedPlacementInfo().listed')).toBe(false);
  expect(ev(g, 'capListedPlacementPreview({shares:10000}).ok')).toBe(false);
  const r = ev(g, 'capListedPlacementPropose({shares:10000, purpose:"扩店"})');
  expect(r.ok).toBe(false);
  expect(r.reason).toContain('还没挂牌上市');
  expect(ev(g, 'capListedPlacementExecute().ok')).toBe(false);
  expect(ev(g, 'capListedPlacementCancel().ok')).toBe(false);
  expect(ev(g, '(capState().listed || {}).placementPlan')).toBe(undefined);
  expect(ev(g, '(capState().listed || {}).placementHist')).toBe(undefined);
  expect(ev(g, '(capState().listed || {}).placementLocks')).toBe(undefined);
});

test('方案预览手算：20日均价/80%底线/募资净额/摊薄占比/EPS，预览零副作用', () => {
  const g = driveToListed(newGame());
  gotoPlacementWindow(g);
  const input = planInput(g);
  const before = snap(g);
  const p = J(g, `capListedPlacementPreview(${JSON.stringify(input)})`);
  expect(p.ok).toBe(true);
  expect(p.feasible).toBe(true);
  const avg = J(g, `(()=>{var bars=capState().listed.bars.filter(b=>b.d<capDay()).slice(-20);
    var amt=bars.reduce((s,b)=>s+b.amtC,0), vol=bars.reduce((s,b)=>s+b.v,0);
    return {n:bars.length, avgC:Math.round(amt/vol)};})()`);
  expect(avg.n).toBe(20);
  expect(p.avg20C).toBe(avg.avgC);
  expect(p.floorPriceC).toBe(Math.ceil(avg.avgC * 0.8));
  expect(p.maxShares).toBe(Math.floor(before.total * 0.3 / 100) * 100);
  expect(p.grossC).toBe(input.shares * input.priceC);
  expect(p.feeC).toBe(Math.round(p.grossC * 0.02));
  expect(p.netYuan).toBe(Math.round((p.grossC - p.feeC) / 100));
  expect(p.after.sharesTotalAfter).toBe(before.total + input.shares);
  expect(p.after.floatAfter).toBe(before.float); // 限售不进流通
  expect(p.after.founderPctAfter).toBeLessThan(p.after.founderPctBefore); // 摊薄明说
  expect(p.after.cashAfterC).toBe(p.after.cashBeforeC + p.netYuan * 100);
  if (p.after.net12C > 0) expect(p.after.epsAfterC).toBeLessThan(p.after.epsBeforeC);
  expect(p.note).toContain('80%');
  expect(p.note).toContain('摊薄');
  expect(p.note).toContain('扩店');
  expect(snap(g)).toEqual(before);
});

test('方案非法与假类型全拒绝零副作用：破底线/超30%/用途不真实/字符串冒充', () => {
  const g = driveToListed(newGame());
  gotoPlacementWindow(g);
  const input = planInput(g);
  const info = J(g, 'capListedPlacementInfo()');
  const before = snap(g);
  const cases = [
    { ...input, priceC: input.priceC - 1 },
    { ...input, shares: info.maxShares + 100 },
    { ...input, shares: 12345 },
    { ...input, shares: String(input.shares) },
    { ...input, priceC: '10' },
    { ...input, founderShares: input.shares + 100 },
    { ...input, founderShares: true },
    { ...input, purpose: '买楼炒房' },
    { ...input, purpose: 123 },
    { ...input, subscriberType: '散户' },
    null, 'x', [1, 2], {},
  ];
  for (const c of cases) {
    const r = ev(g, `capListedPlacementPropose(${JSON.stringify(c)})`);
    expect(r.ok).toBe(false);
    expect(typeof r.reason).toBe('string');
  }
  expect(ev(g, `capListedPlacementPropose(${JSON.stringify(input)}, 'yes').ok`)).toBe(false);
  const under = ev(g, `capListedPlacementPropose(${JSON.stringify({ ...input, priceC: input.priceC - 100 })})`);
  expect(under.reason).toContain('80%');
  const over = ev(g, `capListedPlacementPropose(${JSON.stringify({ ...input, shares: info.maxShares + 10000 })})`);
  expect(over.reason).toContain('30%');
  expect(snap(g)).toEqual(before);
});

test('全流程：预案→发行缴款，现金/股本/公积/占比/EPS同源对账，限售不进流通', () => {
  const g = driveToListed(newGame());
  gotoPlacementWindow(g);
  const input = planInput(g, { purpose: '偿债', subscriberType: '战略投资者' });
  const pre = snap(g);
  const plan = J(g, `capListedPlacementPropose(${JSON.stringify(input)})`);
  expect(plan.ok).toBe(true);
  expect(plan.plan.shares).toBe(input.shares);
  expect(plan.plan.stage).toBe('股东大会审议中');
  // 在途不能再发新方案；审议中不能发行
  expect(ev(g, `capListedPlacementPropose(${JSON.stringify(input)}).ok`)).toBe(false);
  const early = ev(g, 'capListedPlacementExecute()');
  expect(early.ok).toBe(false);
  expect(early.reason).toContain('股东大会');
  const titles0 = J(g, 'capListedDisclosures().map(x=>x.title)');
  expect(titles0.some(t => t.includes('向特定对象发行股票预案公告'))).toBe(true);
  const body0 = J(g, 'capListedDisclosures().map(x=>x.body)').find(b => b.includes('董事会审议通过'));
  expect(body0).toContain('80%');
  expect(body0).toContain('30%');
  expect(body0).toContain('偿债');
  expect(body0).toContain('限售6个月');
  const shocks0 = J(g, 'capState().listed.shocks');
  expect(Math.abs(shocks0[shocks0.length - 1].ret)).toBeLessThanOrEqual(0.09);
  expect(shocks0[shocks0.length - 1].ret).toBeLessThan(0); // 预案先按摊薄定价

  gotoExecWindow(g);
  const pv = J(g, 'capListedPlacementExecPreview()');
  expect(pv.ok).toBe(true);
  expect(pv.feasible).toBe(true);
  const cash0 = ev(g, 'GAME.state.money.cash');
  const r = J(g, 'capListedPlacementExecute()');
  expect(r.ok).toBe(true);
  expect(r.netYuan).toBe(pv.netYuan); // 预览与发行同一口径
  expect(ev(g, 'GAME.state.money.cash')).toBe(cash0 + r.netYuan); // 净额真进现金
  expect(r.sharesTotalAfter).toBe(pre.total + input.shares);
  expect(r.floatAfter).toBe(pre.float); // 限售部分不进流通
  expect(r.founderPctAfter).toBeLessThan(r.founderPctBefore);
  const post = snap(g);
  expect(post.reg).toBe(pre.reg + input.shares * 100); // 注册资本按面值增
  expect(post.reserve).toBe(pre.reserve + r.netYuan * 100 - input.shares * 100); // 溢价进公积
  expect(post.lots).toEqual(pre.lots); // 没认购，成本批次不动
  expect(post.bank).toBe(pre.bank); // 个人账户不动
  expect(post.plan).toBe(null);
  expect(post.hist.length).toBe(1);
  expect(post.hist[0].status).toBe('发行完成');
  expect(post.locks.length).toBe(1);
  expect(post.locks[0].holder).toBe('战略投资者');
  expect(post.locks[0].shares).toBe(input.shares);
  expect(post.locks[0].unlockDay - post.locks[0].day).toBe(180); // 限售6个月
  expect(post.locks[0].released).toBe(false);
  const pctSum = ev(g, `(()=>{var eq=capState().equityStruct;
    return ['founderPct','familyPct','platformPct','investorPct','employeePct',
      'esop2Pct','bondholderPct','treasuryPct','optionPoolPct','placementPct','publicPct']
      .reduce((s,k)=>s+(eq[k]||0),0);})()`);
  expect(Math.abs(pctSum - 100)).toBeLessThan(0.01);
  expect(post.placementPct).toBeGreaterThan(0);
  // EPS/基本面锚读发行后总股本这一处，不双计
  const q = J(g, 'capListedQuote()');
  expect(q.sharesTotal).toBe(r.sharesTotalAfter);
  expect(q.sharesFloat).toBe(pre.float);
  expect(q.epsC).toBe(Math.round(q.net12C / q.sharesTotal));
  if (q.net12C > 0) {
    expect(q.anchorC).toBe(Math.round(q.net12C * 28 / q.sharesTotal));
    expect(r.anchorAfterC).toBe(q.anchorC);
    expect(r.epsAfterC).toBeLessThan(r.epsBeforeC);
  }
  const titles = J(g, 'capListedDisclosures().map(x=>x.title)');
  expect(titles.some(t => t.includes('发行结果暨新增股份上市公告'))).toBe(true);
  const ledger = J(g, `capState().ledger.filter(x=>x.kind==='定向增发募资')`);
  expect(ledger.length).toBe(1);
  expect(ledger[0].deltaC).toBe(r.netYuan * 100);
  const shocks = J(g, 'capState().listed.shocks');
  const lastShock = shocks[shocks.length - 1];
  expect(lastShock.ret).toBeLessThan(0);
  expect(Math.abs(lastShock.ret)).toBeLessThanOrEqual(0.025); // 情绪冲击封顶
});

test('创始人认购：认购款只出个人账户、进成本批次、限售18个月，钱不够整笔拒绝', () => {
  const g = driveToListed(newGame());
  gotoPlacementWindow(g);
  const info = J(g, 'capListedPlacementInfo()');
  const founderShares = Math.floor(info.sharesTotal * 0.02 / 100) * 100;
  const input = planInput(g, { founderShares });
  const pre = snap(g);
  expect(ev(g, `capListedPlacementPropose(${JSON.stringify(input)}).ok`)).toBe(true);
  gotoExecWindow(g);
  // 个人钱掏空：发行整笔拒绝零副作用
  ev(g, 'capState().accounts.founder.bankC = 100;');
  const beforeFail = snap(g);
  const fail = ev(g, 'capListedPlacementExecute()');
  expect(fail.ok).toBe(false);
  expect(fail.reason).toContain('个人账户');
  expect(snap(g)).toEqual(beforeFail);
  ev(g, `capState().accounts.founder.bankC = ${pre.bank};`);
  const r = J(g, 'capListedPlacementExecute()');
  expect(r.ok).toBe(true);
  expect(r.founderPayC).toBe(founderShares * input.priceC);
  expect(r.bankC).toBe(pre.bank - r.founderPayC); // 只出个人账户
  expect(r.founderSharesAfter).toBe(r.founderSharesBefore + founderShares);
  const post = snap(g);
  const lot = post.lots.find(x => x.source === '定向增发认购');
  expect(lot).toBeTruthy();
  expect(lot.shares).toBe(founderShares);
  expect(lot.costC).toBe(r.founderPayC);
  const founderLock = post.locks.find(x => x.holder === '创始人');
  expect(founderLock.unlockDay - founderLock.day).toBe(540); // 限售18个月
  const instLock = post.locks.find(x => x.holder === '机构投资者');
  expect(instLock.shares).toBe(input.shares - founderShares);
  expect(instLock.unlockDay - instLock.day).toBe(180);
  const body = J(g, 'capListedDisclosures().map(x=>x.body)')
    .find(b => b.includes('关联股东回避'));
  expect(body).toBeTruthy();
});

test('限售解禁：到期进流通并公告，总股本不变；未到期不解禁', () => {
  const g = driveToListed(newGame());
  gotoPlacementWindow(g);
  const input = planInput(g);
  expect(ev(g, `capListedPlacementPropose(${JSON.stringify(input)}).ok`)).toBe(true);
  gotoExecWindow(g);
  const r = J(g, 'capListedPlacementExecute()');
  expect(r.ok).toBe(true);
  const float0 = ev(g, 'capState().listed.sharesFloat');
  const total0 = ev(g, 'capState().listed.sharesTotal');
  const unlockDay = ev(g, 'capState().listed.placementLocks[0].unlockDay');
  ev(g, `GAME.state.time.day = ${unlockDay} - 1; capListedTick();`);
  expect(ev(g, 'capState().listed.placementLocks[0].released')).toBe(false);
  expect(ev(g, 'capState().listed.sharesFloat')).toBe(float0);
  ev(g, `GAME.state.time.day = ${unlockDay}; capListedTick();`);
  expect(ev(g, 'capState().listed.placementLocks[0].released')).toBe(true);
  expect(ev(g, 'capState().listed.sharesFloat')).toBe(float0 + input.shares);
  expect(ev(g, 'capState().listed.sharesTotal')).toBe(total0);
  expect(J(g, 'capListedDisclosures().map(x=>x.title)')
    .some(t => t.includes('限售股份上市流通公告'))).toBe(true);
  // 重复推进不重复解禁
  ev(g, 'GAME.state.time.day += 5; capListedTick();');
  expect(ev(g, 'capState().listed.sharesFloat')).toBe(float0 + input.shares);
});

test('停牌与定期报告窗口期：不能披露、不能发行；批文到期终止公告', () => {
  const g = driveToListed(newGame());
  gotoPlacementWindow(g);
  const input = planInput(g);
  expect(ev(g, "capListedHalt('重大事项待披露', 3).ok")).toBe(true);
  ev(g, 'GAME.state.time.day = capState().listed.halt.fromDay; capListedTick();');
  const r1 = ev(g, `capListedPlacementPropose(${JSON.stringify(input)})`);
  expect(r1.ok).toBe(false);
  expect(r1.reason).toContain('停牌');
  gotoPlacementWindow(g);
  const input2 = planInput(g);
  const plan = J(g, `capListedPlacementPropose(${JSON.stringify(input2)})`);
  expect(plan.ok).toBe(true);
  gotoExecWindow(g);
  expect(ev(g, "capListedHalt('重大事项待披露', 3).ok")).toBe(true);
  ev(g, 'GAME.state.time.day = capState().listed.halt.fromDay; capListedTick();');
  const before = snap(g);
  const r2 = ev(g, 'capListedPlacementExecute()');
  expect(r2.ok).toBe(false);
  expect(r2.reason).toContain('停牌');
  expect(snap(g)).toEqual(before);
  // 窗口期披露被拦
  const g2 = driveToListed(newGame());
  let guard = 0;
  while (!ev(g2, '!!_capListedSensitivePeriod()') && guard++ < 500) {
    ev(g2, 'GAME.state.time.day += 1; capListedTick();');
  }
  expect(ev(g2, '!!_capListedSensitivePeriod()')).toBe(true);
  const r3 = ev(g2, `capListedPlacementPropose(${JSON.stringify(planInput(g2))})`);
  expect(r3.ok).toBe(false);
  expect(r3.reason).toContain('窗口期');
  // 批文到期未发行：终止公告、之后可发新方案
  const g3 = driveToListed(newGame());
  gotoPlacementWindow(g3);
  const plan3 = J(g3, `capListedPlacementPropose(${JSON.stringify(planInput(g3))})`);
  expect(plan3.ok).toBe(true);
  ev(g3, `GAME.state.time.day = ${plan3.plan.expireDay} + 1; capListedTick();`);
  let guard3 = 0;
  while (ev(g3, '!!capListedPlacementInfo().plan') && guard3++ < 120) {
    ev(g3, 'GAME.state.time.day += 1; capListedTick();');
  }
  const info3 = J(g3, 'capListedPlacementInfo()');
  expect(info3.plan).toBe(null);
  expect(info3.hist[0].status).toBe('期限届满未实施');
  expect(J(g3, 'capListedDisclosures().map(x=>x.title)')
    .some(t => t.includes('批文到期终止公告'))).toBe(true);
  expect(ev(g3, 'capListedPlacementExecute().ok')).toBe(false);
});

test('大事门：董事会未表决拦披露、退居二线拦发行，亲手确认放行，入账失败回滚', () => {
  const g = driveToListed(newGame());
  gotoPlacementWindow(g);
  const input = planInput(g);
  ev(g, `globalThis.governanceMajorGate = function (kind, amt) {
    return { allowed: false, required: true,
      reason: '股权变动是重大事项，须先上董事会表决通过才能执行' }; };`);
  const before = snap(g);
  const r1 = ev(g, `capListedPlacementPropose(${JSON.stringify(input)})`);
  expect(r1.ok).toBe(false);
  expect(r1.reason).toContain('董事会');
  expect(snap(g)).toEqual(before);
  ev(g, 'globalThis.governanceMajorGate = undefined;');
  ev(g, `globalThis.governanceMajorExecuteGate = function (kind, amt, opts) {
    if (opts && opts.founderConfirmed) return null;
    return { ok: false, needFounderConfirm: true, founderMustDecide: true,
      blockedBy: ['founder'], majorKind: kind, amountYuan: amt,
      reason: '这件大事须你亲手拍板' }; };`);
  const r2 = ev(g, `capListedPlacementPropose(${JSON.stringify(input)})`);
  expect(r2.ok).toBe(false);
  expect(r2.needFounderConfirm).toBe(true);
  expect(snap(g)).toEqual(before);
  expect(ev(g, `capListedPlacementPropose(${JSON.stringify(input)},
    { founderConfirmed: true }).ok`)).toBe(true);
  gotoExecWindow(g);
  const beforeExec = snap(g);
  const r3 = ev(g, 'capListedPlacementExecute()');
  expect(r3.ok).toBe(false);
  expect(r3.needFounderConfirm).toBe(true);
  expect(snap(g)).toEqual(beforeExec);
  // 公司入账失败：过门账回滚、整笔零副作用
  ev(g, `globalThis.__gateRollback = 0;
    globalThis.governanceMajorGateRollback = function () { __gateRollback++; };
    globalThis.__earn0 = GAME.mut.money.earn;
    GAME.mut.money.earn = function () { return false; };`);
  const r4 = ev(g, 'capListedPlacementExecute({ founderConfirmed: true })');
  expect(r4.ok).toBe(false);
  expect(r4.reason).toContain('没能进公司账户');
  expect(ev(g, '__gateRollback')).toBe(1);
  expect(snap(g)).toEqual(beforeExec);
  ev(g, 'GAME.mut.money.earn = __earn0;');
  expect(ev(g, 'capListedPlacementExecute({ founderConfirmed: true }).ok')).toBe(true);
});

test('送转咬合：在途方案股数同比例增、发行价除权下调、募资不变；限售批次同步', () => {
  const g = driveToListed(newGame());
  gotoPlacementWindow(g);
  const input = planInput(g);
  const plan = J(g, `capListedPlacementPropose(${JSON.stringify(input)})`);
  expect(plan.ok).toBe(true);
  let guard = 0;
  while (!ev(g, 'capListedBonusInfo().canPropose') && guard++ < 500) {
    ev(g, 'GAME.state.time.day += 1; capListedTick();');
  }
  const bonus = J(g, 'capListedBonusPropose(0.4, 0)');
  expect(bonus.ok).toBe(true);
  ev(g, `GAME.state.time.day = ${bonus.exDay} + 5; capListedTick();`);
  const info = J(g, 'capListedPlacementInfo()');
  expect(info.plan).toBeTruthy();
  expect(info.plan.shares).toBe(Math.round(input.shares * 1.04));
  expect(info.plan.priceC).toBeLessThan(input.priceC);
  expect(Math.abs(info.plan.grossC - plan.plan.grossC) / plan.plan.grossC)
    .toBeLessThan(0.01);
  gotoExecWindow(g);
  const r = J(g, 'capListedPlacementExecute()');
  expect(r.ok).toBe(true);
  expect(r.shares).toBe(info.plan.shares);
});

test('旧档清洗：发行价写低作废、假类型方案作废、坏历史/坏限售丢弃、公积不被钳掉', () => {
  const g = driveToListed(newGame());
  gotoPlacementWindow(g);
  const input = planInput(g);
  expect(ev(g, `capListedPlacementPropose(${JSON.stringify(input)}).ok`)).toBe(true);
  gotoExecWindow(g);
  const r = J(g, 'capListedPlacementExecute()');
  expect(r.ok).toBe(true);
  const reserve0 = ev(g, 'capState().listed.capitalReserveC');
  // 清洗后定增溢价仍在资本公积里，不被发行溢价上限钳掉
  ev(g, 'capListedNormalize(capState());');
  expect(ev(g, 'capState().listed.capitalReserveC')).toBe(reserve0);
  ev(g, `var L = capState().listed;
    L.placementHist.push(null, 'x', { day: capDay(), shares: '100' });
    L.placementLocks.push(null, { day: 'x', shares: true, holder: '机构投资者' },
      { day: capDay(), shares: 10000, unlockDay: capDay() + 10, holder: '外人' });`);
  const info = J(g, 'capListedPlacementInfo()');
  expect(info.hist.length).toBe(1);
  expect(info.locks.length).toBe(1);
  // 发行价写到80%底线以下：方案不认
  gotoPlacementWindow(g);
  const input2 = planInput(g);
  expect(ev(g, `capListedPlacementPropose(${JSON.stringify(input2)}).ok`)).toBe(true);
  ev(g, 'capState().listed.placementPlan.priceC = 101;');
  expect(ev(g, 'capListedPlacementInfo().plan')).toBe(null);
  // 假类型方案整套作废，不影响股本
  const total0 = ev(g, 'capState().listed.sharesTotal');
  ev(g, `capState().listed.placementPlan = { day: capDay(), shares: '10000',
    priceC: true, avg20C: {}, founderShares: [] };`);
  expect(ev(g, 'capListedPlacementInfo().plan')).toBe(null);
  expect(ev(g, 'capState().listed.sharesTotal')).toBe(total0);
  // 旧档没有定增键：读数补齐为空，不编造方案
  ev(g, `delete capState().listed.placementPlan;
    delete capState().listed.placementHist; delete capState().listed.placementLocks;`);
  const info2 = J(g, 'capListedPlacementInfo()');
  expect(info2.plan).toBe(null);
  expect(info2.hist).toEqual([]);
  expect(info2.locks).toEqual([]);
});

test('界面：定增卡预览/进度/发行入口进上市公司页，文案无实现词无裸天数', () => {
  const g = driveToListed(newGame());
  gotoPlacementWindow(g);
  const html = ev(g, '_lstPlacementHtml(capListedPlacementInfo())');
  expect(html).toContain('定向增发');
  expect(html).toContain('定价基准日前20个交易日均价');
  expect(html).toContain('lstPlacementSharesWan');
  expect(html).toContain('lstPlacementPreview');
  expect(html).toContain('披露定增预案');
  const input = planInput(g);
  const pv = ev(g, `_lstPlacementPreviewHtml(capListedPlacementPreview(${JSON.stringify(input)}))`);
  expect(pv).toContain('方案预览');
  expect(pv).toContain('募资净额');
  expect(pv).toContain('每股收益');
  expect(ev(g, `capListedPlacementPropose(${JSON.stringify(input)}).ok`)).toBe(true);
  gotoExecWindow(g);
  const html2 = ev(g, '_lstPlacementHtml(capListedPlacementInfo())');
  expect(html2).toContain('实施进度');
  expect(html2).toContain('lstPlacementExecBtn');
  expect(html2).toContain('lstPlacementExecPreview');
  expect(ev(g, 'capListedPlacementExecute().ok')).toBe(true);
  const html3 = ev(g, '_lstPlacementHtml(capListedPlacementInfo())');
  expect(html3).toContain('限售批次');
  expect(html3).toContain('最近一次定增');
  const page = ev(g, `var body = { innerHTML: '', querySelector: function () { return null; },
      querySelectorAll: function () { return []; } };
    capRenderListedMarket(body, null, null, null, null); body.innerHTML`);
  expect(page).toContain('定向增发');
  expect(page).toContain('lstPlacementSharesWan');
  for (const s of [html, pv, html2, html3, page]) {
    expect(s).not.toContain('引擎');
    expect(s).not.toContain('状态机');
    expect(s).not.toContain('模型口径');
    expect(s).not.toContain('先进先出');
    expect(s).not.toMatch(/第\d+天/);
  }
});
