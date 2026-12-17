/* v3.01 全面深查 A 组（上市资本/私人银行）：
 * v2.98 催告处置、v2.99 解押、v3.00 质押提前还款与减持/提款/
 * 质押/送转/成本批次咬合的回归：处置只一次（含天量金额清洗后
 * 不重复扣）、坏数据不让债务蒸发、字符串/布尔/对象冒充金额
 * 股数不认、持股比例越界钳回、个人账户假类型不串账、
 * 未上市零变化、文案无实现词无裸「第X天」。 */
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
const snap = g => J(g, `({ bankC: capState().accounts.founder.bankC, cash: GAME.state.money.cash,
  pledged: capState().listed.pledge.shares, collateral: capState().listed.pledge.collateralShares || 0,
  loanC: capState().listed.pledge.loanC, overdueC: capState().listed.pledge.overdueC || 0,
  drawnC: capFounderBank().credit.drawnC,
  disclosures: (capState().listed.disclosures || []).length,
  ledger: (capState().ledger || []).length,
  hist: ((capState().listed || {}).creditMarginHist || []).length,
  call: (capState().listed || {}).creditMarginCall || null })`);

test('A1 天量质押欠款逾期处置只扣一次：清洗封顶后处置标记不作废、不重复扣', () => {
  const g = driveToListed(newGame());
  expect(ev(g, 'capFounderCreditApply().ok')).toBe(true);
  expect(ev(g, 'capFounderPledge(10).ok')).toBe(true);
  // 坏数据把质押欠款写成天量（远超催告账金额封顶），催告已到期
  ev(g, `var L = capState().listed;
    L.pledge.loanC = 2000000000000000;
    L.creditLoans = [{ id: 'CLH', day: capDay() - 10, principalC: 1000000000000000,
      balanceC: 1000000000000000, accruedC: 0, dueC: 0, paidC: 0,
      rateAnnual: 0.045, grade: 'B', termMonths: 12,
      maturityDay: capDay() + 300, nextInterestDay: capDay() + 20,
      lastAccrueDay: capDay(), overdueSinceDay: 0, status: '正常' }];
    var since = capDay() - 12;
    L.creditMarginCall = { sinceDay: since,
      dueDay: capAddTradingDays(since, 5),
      amountC: 1, noticeC: 1, enforcedDay: 0, enforcedC: 0, paidC: 0, shortfallC: 0 };
    capState().accounts.founder.bankC = 1500000000000000;`);
  const cash0 = snap(g).cash;
  ev(g, 'capListedTick();');
  const s1 = snap(g);
  expect(s1.hist).toBe(1);
  expect(s1.bankC).toBe(0); // 按超额强制还款，个人账户扣空仍不够
  expect(s1.call).toBeTruthy();
  expect(s1.call.shortfallC).toBeGreaterThan(0);
  expect(s1.cash).toBe(cash0); // 公司现金不动
  // 之后个人账户有了新钱，日推进读数清洗不得把同一催告再处置一遍
  ev(g, 'capState().accounts.founder.bankC += 100000000000000; capFounderBank();');
  ev(g, 'GAME.state.time.day += 1; capListedTick();');
  const s2 = snap(g);
  expect(s2.hist).toBe(1);
  expect(s2.bankC).toBe(100000000000000);
  expect(s2.cash).toBe(cash0);
});

test('A2 提款坏数据清洗不让债务蒸发：字段对不上就修复，欠款照旧在账', () => {
  const g = driveToListed(newGame());
  expect(ev(g, 'capFounderCreditApply().ok')).toBe(true);
  const base = `var d = capDay() - 40;
    capState().listed.creditLoans = [{ id: 'CLX', day: d,
      principalC: 100000000, balanceC: 80000000, accruedC: 1000000,
      dueC: 5000000, paidC: 0, rateAnnual: 0.045, grade: 'B',
      termMonths: 12, maturityDay: d + 360, nextInterestDay: d + 30,
      lastAccrueDay: capDay(), overdueSinceDay: capDay() - 5, status: '逾期' }];`;
  const owed = () => ev(g, 'capFounderBank().credit.drawnC');
  ev(g, base);
  expect(owed()).toBe(86000000);
  const variants = [
    'capState().listed.creditLoans[0].balanceC = 120000000;', // 余额超本金
    'capState().listed.creditLoans[0].rateAnnual = 0;', // 利率丢了
    'capState().listed.creditLoans[0].maturityDay = capState().listed.creditLoans[0].day;', // 到期日对不上
    'capState().listed.creditLoans[0].nextInterestDay = capState().listed.creditLoans[0].day;', // 付息日对不上
    'capState().listed.creditLoans[0].lastAccrueDay = capState().listed.creditLoans[0].day - 9;', // 计息日对不上
    'capState().listed.creditLoans[0].principalC = 0;', // 本金丢了但还有欠款
  ];
  for (const v of variants) {
    ev(g, base + v);
    expect(owed()).toBeGreaterThanOrEqual(86000000);
    expect(ev(g, 'capFounderBank().credit.loans.length')).toBe(1);
    expect(ev(g, 'capFounderBank().credit.overdueC')).toBeGreaterThan(0); // 逾期不蒸发、提款仍冻结
    expect(ev(g, 'capFounderCreditDraw(1000000, 3).ok')).toBe(false);
  }
  // 日期本身是假的/未来的记录仍整笔丢弃（旧口径不变）
  ev(g, `capState().listed.creditLoans = [
    { id: 'x', day: 'bad', principalC: 1000, balanceC: 1000, rateAnnual: 0.05,
      maturityDay: capDay() + 200, nextInterestDay: capDay() + 30 },
    { id: 'CL9', day: capDay() + 99, principalC: 1000, balanceC: 1000,
      rateAnnual: 0.05, maturityDay: capDay() + 200, nextInterestDay: capDay() + 130 }];`);
  expect(ev(g, 'capFounderBank().credit.loans.length')).toBe(0);
});

test('A3 字符串冒充金额股数不认：质押/提款/授信批复的存档假类型清零', () => {
  const g = driveToListed(newGame());
  expect(ev(g, 'capFounderPledge(10).ok')).toBe(true);
  ev(g, `var L = capState().listed;
    L.pledge.shares = '100000'; L.pledge.loanC = '999999999';`);
  const bank = J(g, 'capFounderBank()');
  expect(bank.pledge.shares).toBe(0);
  expect(bank.pledge.loanC).toBe(0);
  expect(J(g, 'capFounderPledgeRepay(100)').ok).toBe(false);
  // 提款金额写成字符串：不认这笔账
  ev(g, `capState().listed.creditLoans = [{ id: 'CLS', day: capDay() - 10,
    principalC: '100000000', balanceC: '100000000', accruedC: 0, dueC: '5000000',
    rateAnnual: 0.045, termMonths: 12, maturityDay: capDay() + 300,
    nextInterestDay: capDay() + 20, lastAccrueDay: capDay() }];`);
  expect(ev(g, 'capFounderBank().credit.drawnC')).toBe(0);
  expect(ev(g, 'capFounderBank().credit.loans.length')).toBe(0);
  // 授信批复额度写成字符串：批复不成立，不能拿假额度提款
  ev(g, `capState().listed.creditApp = { day: capDay() - 1,
    limitC: '999999999999', expireDay: capDay() + 300 };`);
  expect(ev(g, 'capFounderBank().credit.approved')).toBe(false);
  expect(ev(g, 'capFounderCreditDraw(1000000, 3).ok')).toBe(false);
});

test('A4 持股比例越界钳回：创始人持股不超过总股本、负数归零，授信不虚增', () => {
  const g = driveToListed(newGame());
  const total = ev(g, 'capState().listed.sharesTotal');
  const priceC = ev(g, 'capFounderBank().holding.priceC');
  ev(g, 'capState().equityStruct.founderPct = 200;');
  let bank = J(g, 'capFounderBank()');
  expect(bank.holding.shares).toBeLessThanOrEqual(total);
  expect(bank.credit.capC).toBeLessThanOrEqual(Math.round(total * priceC * 0.4));
  expect(ev(g, 'capFounderPledge(50).ok')).toBe(true);
  expect(snap(g).pledged).toBeLessThanOrEqual(Math.round(total / 2));
  ev(g, 'capState().equityStruct.founderPct = -50;');
  bank = J(g, 'capFounderBank()');
  expect(bank.holding.shares).toBe(0);
  expect(bank.holding.marketValueC).toBe(0);
});

test('A5 个人账户余额是假类型时入账不串账：质押/提款后仍是真数字', () => {
  const g = driveToListed(newGame());
  ev(g, `capState().accounts.founder.bankC = '1000000';`);
  const r = J(g, 'capFounderPledge(10)');
  expect(r.ok).toBe(true);
  expect(typeof ev(g, 'capState().accounts.founder.bankC')).toBe('number');
  expect(ev(g, 'capState().accounts.founder.bankC')).toBe(r.loanC);
  ev(g, `capState().accounts.founder.bankC = true;`);
  expect(ev(g, 'capFounderBank().bankC')).toBe(0);
  const pv = J(g, 'capFounderPledgeRepayPreview(100)');
  expect(pv.ok).toBe(false);
  expect(pv.reason).toContain('个人账户只有');
});

test('A6 假类型输入全拒绝零副作用：对象/Symbol/BigInt/布尔冒充股数金额比例', () => {
  const g = driveToListed(newGame());
  expect(ev(g, 'capFounderCreditApply().ok')).toBe(true);
  expect(ev(g, 'capFounderPledge(10).ok')).toBe(true);
  const s0 = snap(g);
  const codes = [
    `capFounderPledge({ valueOf: function () { return 10; } })`,
    `capFounderPledgeCollateral(Symbol('x'))`,
    `capFounderUnpledge(100n)`,
    `capFounderUnpledge('100')`,
    `capFounderPledgeRepay({ valueOf: function () { return 100; } })`,
    `capFounderPledgeRepay(Symbol('x'))`,
    `capFounderCreditDraw('1000000', 3)`,
    `capFounderCreditDraw(1000000, '3')`,
    `capFounderCreditRepay('__proto__', 100)`,
    `capFounderReducePreclose('1000', 'auction')`,
    `capListedBonusPreview('5', 0)`,
    `capFounderPledge(true)`,
    `capFounderUnpledge(null)`,
    `capFounderPledgeRepay(-0)`,
  ];
  for (const c of codes) expect(ev(g, `(${c}).ok`)).toBe(false);
  expect(snap(g)).toEqual(s0);
  expect(ev(g, '({}).polluted')).toBeUndefined();
});

test('A7 处置后主动还款/追加担保：同一催告不重复处置，逾期账照旧冻结提款', () => {
  const g = driveToListed(newGame());
  expect(ev(g, 'capFounderCreditApply().ok')).toBe(true);
  expect(ev(g, 'capFounderPledge(10).ok')).toBe(true);
  const avail = ev(g, 'capFounderBank().credit.creditLineC');
  expect(J(g, `capFounderCreditDraw(${Math.floor(avail * 0.9)}, 6)`).ok).toBe(true);
  ev(g, `var L = capState().listed;
    L.issuePriceC = Math.max(1, Math.round(L.issuePriceC / 10));
    L.bars.forEach(function (b) { ['o','h','l','c','prevCloseC','limitUpC','limitDownC']
      .forEach(function (k) { b[k] = Math.max(1, Math.round(b[k] / 10)); }); });
    capListedTick();`);
  expect(ev(g, 'capFounderBank().credit.marginCallC')).toBeGreaterThan(0);
  ev(g, 'capState().accounts.founder.bankC = 0;');
  const due = ev(g, 'capState().listed.creditMarginCall.dueDay');
  let guard = 0;
  while (ev(g, 'capDay()') <= due && guard++ < 30)
    ev(g, 'GAME.state.time.day += 1; capListedTick();');
  expect(snap(g).hist).toBe(1);
  const bankAfterEnforce = snap(g).bankC;
  // 同日重复日推进不重复扣
  ev(g, 'capListedTick(); capListedTick();');
  expect(snap(g).hist).toBe(1);
  expect(snap(g).bankC).toBe(bankAfterEnforce);
  // 有钱后先还一部分质押逾期/提款逾期：只扣填的数，处置记录不增
  ev(g, 'capState().accounts.founder.bankC += 100000000;');
  const r = J(g, 'capFounderCreditRepay(null, 10000000)');
  expect(r.ok).toBe(true);
  expect(snap(g).hist).toBe(1);
  expect(snap(g).bankC).toBe(bankAfterEnforce + 100000000 - 10000000);
  // 逾期没清完前新提款仍冻结
  if (ev(g, 'capFounderBank().credit.overdueC') > 0)
    expect(ev(g, 'capFounderCreditDraw(1000000, 3).ok')).toBe(false);
});

test('A8 未上市零变化与文案：新入口全拒绝、不落催告账、界面无实现词无裸第X天', () => {
  const g = newGame();
  const s0 = J(g, `({ bankC: capState().accounts.founder.bankC, cash: GAME.state.money.cash,
    disclosures: ((capState().listed || {}).disclosures || []).length })`);
  for (const c of ['capFounderPledge(10)', 'capFounderPledgeCollateral(10)',
    'capFounderUnpledge(100)', 'capFounderPledgeRepay(100)', 'capFounderPledgeRepay()',
    'capFounderCreditApply()', 'capFounderCreditDraw(1000000, 3)',
    'capFounderCreditRepay(null, 100)', 'capListedBonusPropose(5, 0)'])
    expect(ev(g, `(${c}).ok`)).toBe(false);
  expect(ev(g, 'capListedTick()')).toBe(null);
  const bank = J(g, 'capFounderBank()');
  expect(bank.credit.marginCallC).toBe(0);
  expect(bank.credit.marginCall).toBe(null);
  expect(J(g, `({ bankC: capState().accounts.founder.bankC, cash: GAME.state.money.cash,
    disclosures: (capState().listed.disclosures || []).length })`)).toEqual(s0);
  expect(ev(g, `'creditMarginCall' in (capState().listed || {})`)).toBe(false);
  expect(ev(g, `'creditMarginHist' in (capState().listed || {})`)).toBe(false);
  const html = ev(g, `_lstFounderPrepHtml(null, capFounderBank())`);
  for (const w of ['引擎', '状态机', '模型口径', '工作台皮肤', '单一出口', 'LLM'])
    expect(html).not.toContain(w);
  expect(html).not.toMatch(/第\d+天/);
});
