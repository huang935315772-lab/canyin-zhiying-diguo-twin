/* twin v2.65 · 大事拦截执行接线。
 * 退居二线时收购/分红/股权变动不论金额、大额投资满 ¥500,000
 * 都是大事，不由接班人代行，须创始人亲手拍板。执行处分不清
 * 调用来源，口径：首次执行整笔拦下、零副作用，返回
 * needFounderConfirm；玩家亲手点确认后带 { founderConfirmed:
 * true } 再执行才放行。没退居二线零变化；与董事会重大事项
 * 那道门并排，两道都过才执行，拦截原因分别明示。 */
import { test, expect } from 'vitest';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ev } from './harness.js';
import { createGameWithNewMods } from './newmods-harness.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const load = (g, f) => runInContext(fs.readFileSync(path.join(SB, f), 'utf8'), g, { filename: f });
const J = (g, code) => JSON.parse(ev(g, `JSON.stringify(${code})`));

function newGame() {
  const g = createGameWithNewMods();
  load(g, 'governance.js');
  load(g, 'capops.js');
  load(g, 'acquire/acquire.js');
  load(g, 'founder/founder.js');
  load(g, 'founder/founder2.js');
  ev(g, `GAME.state.stores.list = [
      { id: 1, name: '行无疆·广州1店', city: '广州', zone: '珠江新城', kind: '快餐', area: 120, seats: 60, health: 88, revenue: 9000, profit: 900, rating: 4.6, mgr: '马俊杰', staff: 12, status: '营业中' }
    ];
    GAME.state.stores.total = 68; GAME.state.stores.gz = 8;
    GAME.state.money.cash = 60000000;
    seedAppr();
    capState(); acqState();`);
  return g;
}
/* 种一位「可接班」候选人，正式任命并退居二线（同 v264 搭法） */
function goBackstage(g) {
  ev(g, `GAME.state.founderLife = {
    seq: 0, assets: [], debts: [], ledger: [], related: [], relatedWarnings: [],
    taxHist: [], bonusYears: {}, reputationHit: 0, lastTickDay: null, lastMonthlyKey: '',
    legacy: { will: null, gifts: [], trust: null, familyEquityPct: 0,
      succession: {
        plan: { startedDay: 100, planB: null, candidates: [
          { id: 'child-1', kind: 'child', refId: 'child-1', name: '小满', enrolledDay: 100,
            rotations: [], assessments: [{ day: 120, score: 88, grade: '可接班' }],
            grade: '可接班', lastAssessDay: 120 } ] },
        charterExec: [], charterReviews: [], allocTarget: null, rebalanceHist: [],
        pilots: [], boardEvals: [], familyMeetings: [] } }
  };`);
  const r = J(g, 'fdr2AppointSuccessor("child-1", "vice-chair")');
  expect(r.ok).toBe(true);
  ev(g, `GAME.state.time.day = ${r.effectiveDay};`);
  expect(J(g, 'fdr2SuccessionOverview()').appointment.status).toBe('在任');
  expect(J(g, 'fdr2SetFounderBackstage(true)').ok).toBe(true);
}
function snap(g) {
  return J(g, `({ cash: GAME.state.money.cash,
    eq: GAME.state.capital.equityStruct,
    founderBankC: GAME.state.capital.accounts.founder.bankC,
    payablesC: GAME.state.capital.payablesC,
    stores: GAME.state.stores.list.length })`);
}
function signedDeal(g) {
  ev(g, `acqState().market.push({
      id: 'ACQV265', kind: 'indie-single', name: '测试小馆', city: '广州', zone: '客村',
      stores: [{ zone: '客村', city: '广州', kind: '粤菜', area: 150, seats: 60, openDay: 0, ageDays: 800,
        rentC: 5000000, staff: 12, staffYears: 3, revYrC: 300000000, ebitdaYrC: 30000000 }],
      storeCount: 1, reason: 'loss-exit', listedDay: acqDay(), expireDay: acqDay() + 90,
      askC: 100000000, infoLevel: 'public', seed: 12345,
      trueRevC: 300000000, trueEbitdaC: 30000000, annualRentC: 60000000,
      reportedRevC: 300000000, reportedEbitdaC: 30000000,
      segAffinity: { office: 0.3, student: 0.1, family: 0.4, tourist: 0.2 }, repEst: 60,
      issues: [], ddCount: 0 });
    acqState().deals.push({ id: 'DEALV265', targetRef: 'ACQV265', stage: '已签约',
      priceC: 100000000, depositC: 0, terms: { payPlan: 'once' }, ledger: [] });`);
  return 'DEALV265';
}
function investAppr(g, amount) {
  ev(g, `globalThis.__a = newAppr('重大投资', '财务管理中心', '刘芳', ${amount}, '测试大额投资', '测试');
    __a.status = '已批准';`);
  return ev(g, '__a.id');
}
const DIV = `capTransfer('dividend', 10000000, { approved: true, profitC: 100000000 })`;
const DIV_OK = `capTransfer('dividend', 10000000, { approved: true, profitC: 100000000, founderConfirmed: true })`;
const ARCH = /状态机|决策引擎|规则引擎|模型口径|内部模型|工作台皮肤|LLM|GOAP/;

test('没退居二线零变化：收购/分红/股权/大额投资照旧办，不落新键', () => {
  const g = newGame();
  const dealId = signedDeal(g);
  expect(J(g, `GAME.mut.acquire.chooseIntegMode('${dealId}', 'rebrand')`).ok).toBe(true);
  expect(J(g, DIV).ok).toBe(true);
  expect(J(g, `capTransfer('inject', 10000000, {})`).ok).toBe(true);
  expect(J(g, 'fdrSellEquity(1)').ok).toBe(true);
  const id = investAppr(g, 600000);
  const cash0 = ev(g, 'GAME.state.money.cash');
  expect(J(g, `execAppr(${id})`).ok).toBe(true);
  expect(ev(g, 'GAME.state.money.cash')).toBe(cash0 - 600000);
  expect(ev(g, 'GAME.state.governance')).toBeUndefined(); // 没立董事会不落键
  // founderLife 由卖股权既有路径落键，与大事门无关，不在此断言
});

test('退居二线收购交割：首次拦下零副作用要老板确认，确认后放行', () => {
  const g = newGame();
  const dealId = signedDeal(g);
  goBackstage(g);
  const before = snap(g);
  const r = J(g, `GAME.mut.acquire.chooseIntegMode('${dealId}', 'rebrand')`);
  expect(r.ok).toBe(false);
  expect(r.needFounderConfirm).toBe(true);
  expect(r.founderMustDecide).toBe(true);
  expect(r.blockedBy).toContain('founder');
  expect(r.reason).toContain('须你亲手拍板');
  expect(r.reason).toContain('得等老板亲自拍板');
  expect(r.reason).not.toMatch(ARCH);
  expect(snap(g)).toEqual(before);
  expect(ev(g, `acqDealById('${dealId}').stage`)).toBe('已签约');
  const ok = J(g, `GAME.mut.acquire.chooseIntegMode('${dealId}', 'rebrand', { founderConfirmed: true })`);
  expect(ok.ok).toBe(true);
  expect(ev(g, `acqDealById('${dealId}').stage`)).toBe('已交割');
});

test('退居二线分红：不论金额先拦零副作用，确认后放行', () => {
  const g = newGame();
  goBackstage(g);
  const before = snap(g);
  const r = J(g, DIV); // 分红 ¥10 万，没到投资线也算大事
  expect(r).toMatchObject({ ok: false, needFounderConfirm: true, majorKind: 'dividend' });
  expect(r.reason).toContain('得等老板亲自拍板');
  expect(r.reason).not.toMatch(ARCH);
  expect(snap(g)).toEqual(before);
  expect(J(g, DIV_OK).ok).toBe(true);
  expect(snap(g).cash).toBe(before.cash - 78000); // 只划创始人毛额，其余记应付（v2.93）
});

test('退居二线股权变动：注资/卖股权/期权池全拦零副作用，确认后逐件放行', () => {
  const g = newGame();
  goBackstage(g);
  const before = snap(g);
  for (const code of [
    `capTransfer('inject', 10000000, {})`,
    'fdrSellEquity(1)',
    'capEsopSetupPool(5)',
  ]) {
    const r = J(g, code);
    expect(r.ok).toBe(false);
    expect(r.needFounderConfirm).toBe(true);
    expect(r.reason).toContain('得等老板亲自拍板');
    expect(r.reason).not.toMatch(ARCH);
    expect(snap(g)).toEqual(before);
  }
  expect(J(g, `capTransfer('inject', 10000000, { founderConfirmed: true })`).ok).toBe(true);
  expect(J(g, 'fdrSellEquity(1, { founderConfirmed: true })').ok).toBe(true);
  expect(J(g, 'capEsopSetupPool(5, { founderConfirmed: true })').ok).toBe(true);
});

test('退居二线大额投资：满 ¥500,000 拦下零副作用，确认后划款；没到线照常代行', () => {
  const g = newGame();
  goBackstage(g);
  const id = investAppr(g, 500000);
  const cash0 = ev(g, 'GAME.state.money.cash');
  const r = J(g, `execAppr(${id})`);
  expect(r).toMatchObject({ ok: false, needFounderConfirm: true, majorKind: 'invest', amountYuan: 500000 });
  expect(r.reason).toContain('得等老板亲自拍板');
  expect(r.reason).not.toMatch(ARCH);
  expect(ev(g, 'GAME.state.money.cash')).toBe(cash0);
  expect(ev(g, '__a.status')).toBe('已批准'); // 单子留着待执行
  expect(ev(g, '__a.execDone')).toBe(false);
  expect(J(g, `execAppr(${id}, { founderConfirmed: true })`).ok).toBe(true);
  expect(ev(g, 'GAME.state.money.cash')).toBe(cash0 - 500000);
  // v2.74 反拆分：刚办过 50 万，近 30 天同类加起来已满线，499,999 也得老板拍板
  const id2 = investAppr(g, 499999);
  const cash1 = ev(g, 'GAME.state.money.cash');
  const r2 = J(g, `execAppr(${id2})`);
  expect(r2.ok).toBe(false);
  expect(r2.needFounderConfirm).toBe(true);
  expect(ev(g, 'GAME.state.money.cash')).toBe(cash1);
  expect(J(g, `execAppr(${id2}, { founderConfirmed: true })`).ok).toBe(true);
  expect(ev(g, 'GAME.state.money.cash')).toBe(cash1 - 499999);
});

test('退居二线扩张投资：预算审核站满线拦下不划款，确认后批准划款', () => {
  const g = newGame();
  goBackstage(g);
  ev(g, `globalThis.__p = createPlan('广州', 5); __p.cur = 3; __p.stages[3].status = 'gate';`);
  expect(ev(g, '__p.cost')).toBe(580000); // 5 家 × ¥116,000，满大事线
  const cash0 = ev(g, 'GAME.state.money.cash');
  const r = J(g, 'approvePlanStage(__p)');
  expect(r).toMatchObject({ ok: false, needFounderConfirm: true, majorKind: 'invest' });
  expect(ev(g, 'GAME.state.money.cash')).toBe(cash0);
  expect(ev(g, '__p.cur')).toBe(3);
  expect(ev(g, '__p.spent')).toBe(0);
  expect(J(g, 'approvePlanStage(__p, { founderConfirmed: true })').ok).toBe(true);
  expect(ev(g, 'GAME.state.money.cash')).toBe(cash0 - 580000);
  expect(ev(g, '__p.spent')).toBe(580000);
});

test('退居二线并购基金：出资与单笔投资先拦零副作用，确认后放行', () => {
  const g = newGame();
  goBackstage(g);
  const cash0 = ev(g, 'GAME.state.money.cash');
  const r = J(g, `capMafundSetup('jianghai', 20000000, 30)`); // 我们出 ¥600 万
  expect(r).toMatchObject({ ok: false, needFounderConfirm: true, majorKind: 'invest' });
  expect(ev(g, 'GAME.state.money.cash')).toBe(cash0);
  expect(J(g, 'capMafundOverview()').fund).toBeNull();
  expect(J(g, `capMafundSetup('jianghai', 20000000, 30, { founderConfirmed: true })`).ok).toBe(true);
  ev(g, `capState().listingPrep.mafund.active.screened = true;`);
  const fundCash0 = J(g, 'capMafundOverview()').fund.cashC;
  const r2 = J(g, `capMafundInvest('xiangzikou', 500000)`);
  expect(r2).toMatchObject({ ok: false, needFounderConfirm: true });
  expect(J(g, 'capMafundOverview()').fund.cashC).toBe(fundCash0);
  expect(J(g, `capMafundInvest('xiangzikou', 500000, { founderConfirmed: true })`).ok).toBe(true);
  expect(J(g, 'capMafundOverview()').fund.cashC).toBe(fundCash0 - 50000000);
});

test('与董事会门并排：两边都拦原因都明示，只确认老板不够、只过董事会也不够', () => {
  const g = newGame();
  goBackstage(g);
  expect(J(g, 'GAME.mut.governance.establishBoard()').ok).toBe(true);
  const before = snap(g);
  const r = J(g, DIV);
  expect(r.ok).toBe(false);
  expect(r.needFounderConfirm).toBe(true);
  expect(r.blockedBy).toEqual(expect.arrayContaining(['board', 'founder']));
  expect(r.reason).toContain('须先上董事会表决通过');
  expect(r.reason).toContain('得等老板亲自拍板');
  expect(snap(g)).toEqual(before);
  // 只老板确认、董事会没表决：仍拦，且不再要老板确认
  const r2 = J(g, DIV_OK);
  expect(r2.ok).toBe(false);
  expect(r2.needFounderConfirm).toBeUndefined();
  expect(r2.reason).toContain('须先上董事会表决通过');
  expect(snap(g)).toEqual(before);
  // 董事会表决通过、老板没确认：仍拦，议案不销账
  const p = J(g, `GAME.mut.governance.propose('dividend', '年度分红', 100000)`);
  expect(p.ok).toBe(true);
  expect(J(g, 'GAME.mut.governance.holdMeeting()').ok).toBe(true);
  const before2 = snap(g);
  const r3 = J(g, DIV);
  expect(r3).toMatchObject({ ok: false, needFounderConfirm: true });
  expect(r3.blockedBy).toEqual(['founder']);
  expect(snap(g)).toEqual(before2);
  expect(ev(g, `GAME.state.governance.proposals[0].consumedDay`)).toBeNull();
  // 两道都过才执行，议案一事一议销账
  expect(J(g, DIV_OK).ok).toBe(true);
  expect(ev(g, `GAME.state.governance.proposals[0].consumedDay`)).not.toBeNull();
});

test('资本通道分红单：退居二线执行先拦、单子留着待执行，确认后透传放行', () => {
  const g = newGame();
  goBackstage(g);
  ev(g, `globalThis.__rec = capRequestChannel('dividend', 10000000, '年度分红');
    globalThis.__a = APPR.find(a => a.capitalChannelId === __rec.id);
    __a.status = '已批准'; __a.capitalProfitC = 100000000;`);
  const before = snap(g);
  const id = ev(g, '__a.id');
  const r = J(g, `execAppr(${id})`);
  expect(r).toMatchObject({ ok: false, needFounderConfirm: true, majorKind: 'dividend' });
  expect(snap(g)).toEqual(before);
  expect(ev(g, '__a.status')).toBe('已批准');
  expect(ev(g, '__a.execDone')).toBe(false);
  expect(J(g, `execAppr(${id}, { founderConfirmed: true })`).ok).toBe(true);
  expect(snap(g).cash).toBe(before.cash - 78000); // 只划创始人毛额，其余记应付（v2.93）
});

test('退居二线新股东分红支付与日界自动补付：都停下等老板确认', () => {
  const g = newGame();
  goBackstage(g);
  ev(g, `GAME.state.capops = { newHolderDiv: { payableYuan: 50000, paidYuan: 0,
      grossAccruedYuan: 62500, taxWithheldYuan: 12500, taxPayableYuan: 12500, entries: [] },
    bonds: [], buybacks: [], treasuryShares: 0, treasuryCostYuan: 0,
    totalBoughtShares: 0, cancelledShares: 0, convertedShares: 0,
    esop2: null, esop2IssuedShares: 0, seq: 0, lastDay: GAME.state.time.day,
    lastTickDay: GAME.state.time.day, log: [] };
    if (typeof capopsRestore === 'function') capopsRestore();`);
  const cash0 = ev(g, 'GAME.state.money.cash');
  const r = J(g, 'capopsPayNewHolderDividend()');
  expect(r).toMatchObject({ ok: false, needFounderConfirm: true, majorKind: 'dividend' });
  expect(ev(g, 'GAME.state.money.cash')).toBe(cash0);
  // 日界推进也不自动补付，应付留着
  ev(g, 'GAME.state.time.day += 3;');
  J(g, 'capopsV255Tick(GAME.state.time.day)');
  expect(ev(g, 'GAME.state.money.cash')).toBe(cash0);
  expect(J(g, 'capopsOverview()').newHolderDiv.payableYuan).toBe(50000);
  // 老板确认后亲手支付放行
  expect(J(g, 'capopsPayNewHolderDividend(null, { founderConfirmed: true })').ok).toBe(true);
  expect(ev(g, 'GAME.state.money.cash')).toBe(cash0 - 50000);
});
