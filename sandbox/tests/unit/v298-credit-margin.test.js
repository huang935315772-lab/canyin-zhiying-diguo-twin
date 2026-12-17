/* v2.98 追加担保催告期限与逾期处置：占用超随市值浮动额度时催告
 * 5 个交易日（截止年月日明示），期内还款/追加担保质押（不提款）/
 * 股价回升可恢复；逾期冻结新提款、按超额强制提前还款只扣个人
 * 账户（不扣公司现金），不够转逾期罚息+信用降 D；同一催告只
 * 处置一次，恢复后重置。未上市/无授信恒不触发，坏数据清洗。 */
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
  return g;
}
const snap = g => J(g, `({ bankC: capState().accounts.founder.bankC, cash: GAME.state.money.cash,
  call: (capState().listed || {}).creditMarginCall || null,
  hist: ((capState().listed || {}).creditMarginHist || []).length })`);
function scalePrice(g, div) {
  ev(g, `var L = capState().listed;
    L.issuePriceC = Math.max(1, Math.round(L.issuePriceC / ${div}));
    L.bars.forEach(function (b) { ['o','h','l','c','prevCloseC','limitUpC','limitDownC']
      .forEach(function (k) { b[k] = Math.max(1, Math.round(b[k] / ${div})); }); });
    capListedTick();`);
}
function advanceDays(g, n) {
  for (let i = 0; i < n; i++) ev(g, 'GAME.state.time.day += 1; capListedTick();');
}
function advancePastDue(g) {
  const due = ev(g, 'capState().listed.creditMarginCall.dueDay');
  let guard = 0;
  while (ev(g, 'capDay()') <= due && guard++ < 30) advanceDays(g, 1);
  expect(ev(g, 'capDay()')).toBe(due + 1); // 截止日次日处置
}
/* 上市+授信+提款后股价大跌，占用超额度触发催告 */
function makeMarginCall(g, drawPct = 0.9, crashDiv = 10) {
  driveToListed(g);
  ev(g, 'GAME.state.time.day += 60; capListedTick();');
  expect(ev(g, 'capFounderCreditApply().ok')).toBe(true);
  const avail = ev(g, 'capFounderBank().credit.creditLineC');
  const draw = J(g, `capFounderCreditDraw(${Math.floor(avail * drawPct)}, 6)`);
  expect(draw.ok).toBe(true);
  expect(ev(g, 'capFounderBank().credit.marginCallC')).toBe(0);
  scalePrice(g, crashDiv);
  const bank = J(g, 'capFounderBank()');
  expect(bank.credit.marginCallC).toBeGreaterThan(0);
  expect(bank.credit.marginCall).toBeTruthy();
  return { avail, draw, bank };
}

test('催告触发与期限：5个交易日、截止年月日明示、界面说清逾期后果', () => {
  const g = newGame();
  const { bank } = makeMarginCall(g);
  const call = bank.credit.marginCall;
  expect(call.sinceDay).toBe(ev(g, 'capDay()'));
  expect(call.dueDay).toBe(ev(g, `capAddTradingDays(${call.sinceDay}, 5)`));
  expect(call.cureTradingDays).toBe(5);
  expect(call.dueDateLabel).toMatch(/^\d{4}年\d{1,2}月\d{1,2}日$/);
  expect(call.note).toContain(call.dueDateLabel);
  expect(call.note).toContain('5 个交易日');
  expect(call.note).toContain('追加担保质押');
  expect(call.note).toContain('冻结新提款');
  expect(call.note).toContain('个人账户');
  expect(call.note).toContain('不扣公司现金');
  expect(call.note).toContain('信用等级降到 D 级');
  expect(bank.credit.note).toContain(call.dueDateLabel);
  expect(ev(g, 'capState().listed.creditMarginWarn')).toBe(true);
  // 催告期内新提款也放不了（占用已超额度），拒绝零副作用
  const s0 = snap(g);
  const d = ev(g, 'capFounderCreditDraw(1000000, 3)');
  expect(d.ok).toBe(false);
  expect(d.reason).toContain(call.dueDateLabel);
  expect(snap(g)).toEqual(s0);
  const html = ev(g, '_lstCreditHtml(capFounderBank())');
  expect(html).toContain(call.dueDateLabel);
  expect(html).toContain('追加担保质押（不提款）');
  expect(html).toContain('不扣公司现金');
  for (const w of ['引擎', '状态机', '模型口径', '工作台皮肤']) expect(html).not.toContain(w);
});

test('期内还款恢复：催告解除重置，逾期日不处置、不重复扣', () => {
  const g = newGame();
  const { bank } = makeMarginCall(g);
  const excess = bank.credit.marginCallC;
  ev(g, `capState().accounts.founder.bankC += ${excess * 2};`);
  const bankBefore = snap(g).bankC;
  const cashBefore = snap(g).cash;
  const r = J(g, `capFounderCreditRepay(null, ${excess})`);
  expect(r.ok).toBe(true);
  expect(r.reason).toContain('解除追加担保催告');
  expect(snap(g).bankC).toBe(bankBefore - excess);
  expect(snap(g).cash).toBe(cashBefore);
  expect(ev(g, 'capState().listed.creditMarginCall || null')).toBe(null);
  expect(ev(g, 'capState().listed.creditMarginWarn')).toBe(false);
  expect(ev(g, 'capFounderBank().credit.marginCallC')).toBe(0);
  const bankAfterRepay = snap(g).bankC;
  advanceDays(g, 12); // 越过原截止日
  expect(snap(g).hist).toBe(0);
  expect(snap(g).bankC).toBe(bankAfterRepay);
});

test('期内追加担保质押恢复：只押股不提款、个人账户与融资不动', () => {
  const g = newGame();
  const { bank } = makeMarginCall(g, 0.6, 2);
  expect(bank.credit.marginCallC).toBeGreaterThan(0);
  const before = J(g, `({ bankC: capState().accounts.founder.bankC, cash: GAME.state.money.cash,
    pledgeLoanC: capState().listed.pledge.loanC, pledged: capState().listed.pledge.shares,
    netWorthC: capFounderBank().totalNetWorthC })`);
  const r = J(g, 'capFounderPledgeCollateral(20)');
  expect(r.ok).toBe(true);
  expect(r.cured).toBe(true);
  expect(r.excessAfterC).toBe(0);
  expect(r.reason).toContain('不提款');
  expect(r.reason).toContain('解除追加担保催告');
  const after = J(g, `({ bankC: capState().accounts.founder.bankC, cash: GAME.state.money.cash,
    pledgeLoanC: capState().listed.pledge.loanC, pledged: capState().listed.pledge.shares,
    netWorthC: capFounderBank().totalNetWorthC })`);
  expect(after.bankC).toBe(before.bankC);
  expect(after.cash).toBe(before.cash);
  expect(after.pledgeLoanC).toBe(before.pledgeLoanC);
  expect(after.pledged).toBe(before.pledged + r.shares);
  expect(after.netWorthC).toBe(before.netWorthC); // 身家不双计
  expect(ev(g, 'capFounderBank().credit.collateralCreditC')).toBe(r.collateralCreditC);
  expect(ev(g, 'capState().listed.creditMarginCall || null')).toBe(null);
  advanceDays(g, 12);
  expect(snap(g).hist).toBe(0);
  expect(snap(g).bankC).toBe(before.bankC);
});

test('期内股价回升恢复：催告解除，账户一分不动', () => {
  const g = newGame();
  makeMarginCall(g);
  const s0 = snap(g);
  scalePrice(g, 0.1); // 整段行情同比例涨回去
  expect(ev(g, 'capFounderBank().credit.marginCallC')).toBe(0);
  expect(ev(g, 'capState().listed.creditMarginCall || null')).toBe(null);
  expect(ev(g, 'capState().listed.creditMarginWarn')).toBe(false);
  expect(snap(g).bankC).toBe(s0.bankC);
  expect(snap(g).cash).toBe(s0.cash);
  advanceDays(g, 12);
  expect(snap(g).hist).toBe(0);
});

test('逾期强制还款：按超额只扣个人账户、公司现金不动、只处置一次', () => {
  const g = newGame();
  const { bank } = makeMarginCall(g);
  ev(g, `capState().accounts.founder.bankC = ${bank.credit.marginCallC * 3};`);
  const cashBefore = snap(g).cash;
  const nwBefore = ev(g, 'capFounderBank().totalNetWorthC');
  advancePastDue(g);
  const hist = J(g, 'capState().listed.creditMarginHist');
  expect(hist.length).toBe(1);
  expect(hist[0].paidC).toBe(hist[0].amountC);
  expect(hist[0].shortfallC).toBe(0);
  expect(ev(g, 'capFounderBank().credit.marginCallC')).toBe(0);
  expect(ev(g, 'capState().listed.creditMarginCall || null')).toBe(null);
  expect(snap(g).cash).toBe(cashBefore);
  // 还债同时减负债，身家只因这几天利息微动，不双扣
  expect(Math.abs(ev(g, 'capFounderBank().totalNetWorthC') - nwBefore))
    .toBeLessThan(hist[0].amountC * 0.02);
  const bankAfter = snap(g).bankC;
  advanceDays(g, 3);
  expect(snap(g).hist).toBe(1); // 同一催告不重复处置
  expect(snap(g).bankC).toBe(bankAfter);
});

test('逾期个人账户不足：转逾期罚息、信用降D、冻结提款，还清后重置', () => {
  const g = newGame();
  const { bank } = makeMarginCall(g);
  const excess = bank.credit.marginCallC;
  ev(g, `capState().accounts.founder.bankC = ${Math.floor(excess / 3)};`);
  const cashBefore = snap(g).cash;
  advancePastDue(g);
  const hist = J(g, 'capState().listed.creditMarginHist');
  expect(hist.length).toBe(1);
  expect(hist[0].paidC).toBeGreaterThan(0);
  expect(hist[0].shortfallC).toBe(hist[0].amountC - hist[0].paidC);
  expect(hist[0].shortfallC).toBeGreaterThan(0);
  expect(snap(g).bankC).toBe(0);
  expect(snap(g).cash).toBe(cashBefore); // 绝不扣公司现金补短缺
  const after = J(g, 'capFounderBank()');
  expect(after.credit.overdueC).toBeGreaterThan(0);
  expect(after.credit.marginCall.shortfallC).toBe(hist[0].shortfallC);
  expect(after.credit.marginCall.note).toContain('转逾期');
  expect(after.credit.rateQuote.grade).toBe('D');
  expect(after.credit.frozenNewDraws).toBe(true);
  expect(after.credit.creditLineC).toBe(0);
  const frozen = ev(g, 'capFounderCreditDraw(1000000, 3)');
  expect(frozen.ok).toBe(false);
  expect(frozen.reason).toContain('冻结');
  // 罚息随日增长、处置不重复
  const due0 = after.credit.overdueC;
  advanceDays(g, 10);
  expect(ev(g, 'capFounderBank().credit.overdueC')).toBeGreaterThan(due0);
  expect(snap(g).hist).toBe(1);
  expect(snap(g).bankC).toBe(0);
  // 有钱后还款补足超额，催告重置
  const excessNow = ev(g, 'capFounderBank().credit.marginCallC');
  ev(g, `capState().accounts.founder.bankC += ${excessNow * 2 + 100000000};`);
  const r = J(g, `capFounderCreditRepay(null, ${excessNow})`);
  expect(r.ok).toBe(true);
  expect(ev(g, 'capFounderBank().credit.marginCallC')).toBe(0);
  expect(ev(g, 'capState().listed.creditMarginCall || null')).toBe(null);
});

test('只有质押占用超额也催告；短缺转质押逾期，可还款清掉', () => {
  const g = driveToListed(newGame());
  ev(g, 'GAME.state.time.day += 60; capListedTick();');
  expect(ev(g, 'capFounderCreditApply().ok')).toBe(true);
  expect(ev(g, 'capFounderPledge(10).ok')).toBe(true);
  expect(ev(g, 'capFounderBank().credit.drawnC')).toBe(0);
  scalePrice(g, 20);
  const bank = J(g, 'capFounderBank()');
  expect(bank.credit.marginCallC).toBeGreaterThan(0);
  expect(bank.credit.marginCall.dueDateLabel).toMatch(/年.*月.*日/);
  const loanBefore = ev(g, 'capState().listed.pledge.loanC');
  ev(g, 'capState().accounts.founder.bankC = 0;');
  const cashBefore = snap(g).cash;
  advancePastDue(g);
  const hist = J(g, 'capState().listed.creditMarginHist');
  expect(hist.length).toBe(1);
  expect(hist[0].paidC).toBe(0);
  expect(hist[0].shortfallC).toBe(hist[0].amountC);
  expect(snap(g).cash).toBe(cashBefore);
  const after = J(g, 'capFounderBank()');
  expect(after.credit.pledgeOverdueC).toBeGreaterThan(0);
  expect(after.credit.overdueC).toBe(after.credit.pledgeOverdueC);
  expect(after.credit.rateQuote.grade).toBe('D');
  expect(after.credit.frozenNewDraws).toBe(true);
  // 质押逾期是原融资的逾期子账，身家只扣质押融资一处
  expect(ev(g, 'capState().listed.pledge.loanC')).toBeGreaterThanOrEqual(loanBefore);
  const pledgeOverdue = after.credit.pledgeOverdueC;
  ev(g, `capState().accounts.founder.bankC += ${pledgeOverdue * 2};`);
  const r = J(g, `capFounderCreditRepay(null, ${pledgeOverdue})`);
  expect(r.ok).toBe(true);
  expect(r.reason).toContain('质押逾期款');
  expect(ev(g, 'capFounderBank().credit.pledgeOverdueC')).toBe(0);
  expect(ev(g, 'capFounderBank().credit.marginCallC')).toBe(0);
  expect(ev(g, 'capState().listed.creditMarginCall || null')).toBe(null);
});

test('减持后占用超额度：成交当场催告并明说截止日', () => {
  const g = driveToListed(newGame());
  ev(g, 'GAME.state.time.day = capState().listed.listDay + CAP_LISTED_PARAMS.founderLockDays + 1; capListedTick();');
  let guard = 0;
  while (!ev(g, 'capFounderBank().reduceWindow.open') && guard++ < 160) advanceDays(g, 1);
  expect(ev(g, 'capFounderBank().reduceWindow.open')).toBe(true);
  expect(ev(g, 'capFounderCreditApply().ok')).toBe(true);
  const avail = ev(g, 'capFounderBank().credit.creditLineC');
  expect(ev(g, `capFounderCreditDraw(${Math.floor(avail * 0.9999)}, 6).ok`)).toBe(true);
  const quota = ev(g, 'capFounderBank().reduceWindow.quotaShares');
  const planShares = Math.floor(quota * 0.9 / 100) * 100;
  expect(ev(g, `capFounderReducePreclose(${planShares}, 'auction').ok`)).toBe(true);
  guard = 0;
  while (!(ev(g, 'capFounderBank().reduction.plan.canSellNow')
      && ev(g, 'capIsTradingDay(capDay())')) && guard++ < 200) advanceDays(g, 1);
  const r = J(g, `capFounderReduceExecute(${planShares})`);
  expect(r.ok).toBe(true);
  expect(r.marginCallC).toBeGreaterThan(0);
  expect(r.marginDueDateLabel).toMatch(/^\d{4}年\d{1,2}月\d{1,2}日$/);
  expect(r.reason).toContain('银行催告追加担保');
  expect(r.reason).toContain(r.marginDueDateLabel);
  expect(ev(g, 'capFounderBank().credit.marginCall.dueDateLabel')).toBe(r.marginDueDateLabel);
});

test('未上市/无授信恒不触发，开局零变化', () => {
  const g = newGame();
  const s0 = snap(g);
  expect(ev(g, 'capListedTick()')).toBe(null);
  expect(ev(g, 'capFounderPledgeCollateral(10).ok')).toBe(false);
  expect(ev(g, 'capFounderBank().credit.marginCallC')).toBe(0);
  expect(ev(g, 'capFounderBank().credit.marginCall')).toBe(null);
  expect(snap(g).bankC).toBe(s0.bankC);
  expect(snap(g).cash).toBe(s0.cash);
  expect(ev(g, `'creditMarginCall' in (capState().listed || {})`)).toBe(false);

  // 已上市但没批授信：质押占用再高也不催告（无授信恒不触发）
  driveToListed(g);
  ev(g, 'GAME.state.time.day += 60; capListedTick();');
  expect(ev(g, 'capFounderPledge(10).ok')).toBe(true);
  scalePrice(g, 20);
  expect(ev(g, 'capFounderBank().credit.approved')).toBe(false);
  expect(ev(g, 'capFounderBank().credit.marginCallC')).toBe(0);
  expect(ev(g, 'capState().listed.creditMarginCall || null')).toBe(null);
  advanceDays(g, 12);
  expect(snap(g).hist).toBe(0);
});

test('坏数据清洗：假类型/原型键/负数/超长，处置标记对不上作废', () => {
  const g = newGame();
  makeMarginCall(g);
  ev(g, `var L = capState().listed;
    L.creditMarginCall = JSON.parse('{"__proto__":{"pollutedMargin":1},'
      + '"sinceDay":' + capDay() + ',"dueDay":"bad","amountC":"999999",'
      + '"noticeC":-5,"enforcedDay":' + capDay() + ',"enforcedC":100,'
      + '"paidC":1,"shortfallC":1,"extra":"x"}');
    L.creditMarginHist = [];
    for (var i = 0; i < 100; i++) L.creditMarginHist.push(
      { sinceDay: 1, dueDay: 2, enforcedDay: capDay(), amountC: -3, paidC: 'x', shortfallC: 1e30 });
    L.creditMarginHist.push(null, 'bad', { enforcedDay: 'bad' });
    L.pledge.collateralShares = '50';
    L.pledge.overdueC = 1e30;`);
  const bank = J(g, 'capFounderBank()'); // 读数先清洗
  expect(ev(g, '({}).pollutedMargin')).toBeUndefined();
  const call = J(g, 'capState().listed.creditMarginCall');
  expect(call.amountC).toBe(0);
  expect(call.noticeC).toBe(0);
  expect(call.enforcedDay).toBe(0); // 1+1 对不上 100，处置标记作废、不会堵死处置
  expect(call.shortfallC).toBe(0);
  expect(call.dueDay).toBe(ev(g, `capAddTradingDays(${call.sinceDay}, 5)`));
  expect(ev(g, 'capState().listed.creditMarginHist.length')).toBe(40);
  expect(ev(g, 'capState().listed.creditMarginHist[0].amountC')).toBe(0);
  expect(ev(g, 'capState().listed.pledge.collateralShares')).toBe(0);
  expect(bank.credit.pledgeOverdueC)
    .toBeLessThanOrEqual(ev(g, 'capState().listed.pledge.loanC'));
  // 催告日是假类型/未来日期：整本账丢弃，日推进按真实超额重新催告
  ev(g, `capState().listed.creditMarginCall = { sinceDay: 'bad', dueDay: 1, amountC: 5 };
    capState().listed.pledge.overdueC = 0; capListedTick();`);
  const call2 = J(g, 'capState().listed.creditMarginCall');
  expect(call2.sinceDay).toBe(ev(g, 'capDay()'));
  expect(call2.amountC).toBeGreaterThan(0);
  // 未上市塞入催告账：删键零触发
  const g2 = newGame();
  ev(g2, `capState().listed = { creditMarginCall: { sinceDay: 1, dueDay: 2, amountC: 999 },
    creditMarginHist: [{ enforcedDay: 1, amountC: 1 }] }; capFounderBank();`);
  expect(ev(g2, `'creditMarginCall' in capState().listed`)).toBe(false);
  expect(ev(g2, `'creditMarginHist' in capState().listed`)).toBe(false);
});
