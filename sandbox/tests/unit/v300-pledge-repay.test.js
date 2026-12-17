/* v3.00 质押融资主动提前还款：可还部分/全部，只扣创始人个人账户、
 * 绝不扣公司现金，个人账户不够拒绝明说还差多少；现有质押账不另计
 * 正常利息、没有提前还款违约金，逾期子账先冲再冲本金（罚息口径
 * 沿用 v2.98）；还款不自动解押，但覆盖余量变大、可解押股数与授信
 * 可用额按还款后欠款同口径重算；催告期内还够超额当场解除催告，
 * 还不够的催告与截止日照旧。公告/流水留痕，拒绝零副作用，
 * 未上市恒不触发、旧档/坏数据清洗后照常可还。 */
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
function scalePrice(g, div) {
  ev(g, `var L = capState().listed;
    L.issuePriceC = Math.max(1, Math.round(L.issuePriceC / ${div}));
    L.bars.forEach(function (b) { ['o','h','l','c','prevCloseC','limitUpC','limitDownC']
      .forEach(function (k) { b[k] = Math.max(1, Math.round(b[k] / ${div})); }); });
    capListedTick();`);
}
const snap = g => J(g, `({ pledged: capState().listed.pledge.shares,
  collateral: capState().listed.pledge.collateralShares || 0,
  loanC: capState().listed.pledge.loanC,
  overdueC: capState().listed.pledge.overdueC || 0,
  overdueSinceDay: capState().listed.pledge.overdueSinceDay || 0,
  bankC: capState().accounts.founder.bankC, cash: GAME.state.money.cash,
  founderPct: capState().equityStruct.founderPct,
  disclosures: (capState().listed.disclosures || []).length,
  ledger: (capState().ledger || []).length,
  hist: (capState().listed.pledge.hist || []).length,
  call: capState().listed.creditMarginCall || null })`);

test('部分提前还款：只扣个人账户，覆盖余量/可解押/可用额联动变大，公告流水留痕', () => {
  const g = driveToListed(newGame());
  expect(ev(g, 'capFounderCreditApply().ok')).toBe(true);
  const pl = J(g, 'capFounderPledge(10)');
  expect(pl.ok).toBe(true);
  const bank0 = J(g, 'capFounderBank()');
  expect(bank0.pledge.repayableC).toBe(pl.loanC);
  const amt = Math.floor(pl.loanC / 2);
  const s0 = snap(g);
  const pv = J(g, `capFounderPledgeRepayPreview(${amt})`);
  expect(pv.ok).toBe(true);
  expect(pv.penaltyC).toBe(0);
  expect(pv.loanAfterC).toBe(s0.loanC - amt);
  expect(pv.bankAfterC).toBe(s0.bankC - amt);
  expect(pv.coverageHeadroomAfterC).toBe(pv.coverageHeadroomC + amt);
  expect(pv.maxUnpledgeAfterShares).toBeGreaterThan(pv.maxUnpledgeShares);
  expect(pv.availableAfterC).toBe(bank0.credit.creditLineC + amt);
  expect(pv.usedAfterC).toBe(bank0.credit.usedC - amt);
  expect(pv.note).toContain('没有提前还款违约金');
  expect(pv.note).toContain('还款不自动解押');
  expect(pv.note).not.toMatch(/第\d+天/);
  expect(snap(g)).toEqual(s0); // 预览零副作用
  const r = J(g, `capFounderPledgeRepay(${amt})`);
  expect(r.ok).toBe(true);
  expect(r.reason).toContain('还款办好了');
  expect(r.loanAfterC).toBe(pv.loanAfterC);
  expect(r.maxUnpledgeAfterShares).toBe(pv.maxUnpledgeAfterShares);
  expect(r.availableAfterC).toBe(pv.availableAfterC);
  const s1 = snap(g);
  expect(s1.loanC).toBe(s0.loanC - amt);
  expect(s1.bankC).toBe(s0.bankC - amt);
  expect(s1.cash).toBe(s0.cash); // 公司现金一分不动
  expect(s1.pledged).toBe(s0.pledged); // 还款不自动解押
  expect(s1.founderPct).toBe(s0.founderPct);
  expect(s1.disclosures).toBe(s0.disclosures + 1);
  expect(s1.ledger).toBe(s0.ledger + 1);
  const disc = J(g, 'capState().listed.disclosures[capState().listed.disclosures.length - 1]');
  expect(disc.title).toContain('质押融资提前还款');
  expect(disc.body).toContain('还款不解除质押');
  const led = J(g, 'capState().ledger[capState().ledger.length - 1]');
  expect(led.kind).toBe('质押还款');
  expect(led.deltaC).toBe(-amt);
  const hist = J(g, 'capState().listed.pledge.hist[capState().listed.pledge.hist.length - 1]');
  expect(hist.repay).toBe(true);
  expect(hist.loanC).toBe(-amt);
  expect(hist.loanAfterC).toBe(s1.loanC);
  const bank1 = J(g, 'capFounderBank()');
  expect(bank1.pledge.maxUnpledgeShares).toBe(pv.maxUnpledgeAfterShares);
  expect(bank1.credit.creditLineC).toBe(pv.availableAfterC);
  expect(bank1.credit.usedC).toBe(pv.usedAfterC);
  // 还款后多出来的可解押股数真能解押（与 v2.99 联动）
  expect(pv.maxUnpledgeAfterShares).toBeGreaterThan(0);
  expect(J(g, `capFounderUnpledge(${pv.maxUnpledgeAfterShares})`).ok).toBe(true);
  expect(ev(g, 'typeof GAME.mut.capital.founderPledgeRepay')).toBe('function');
  expect(ev(g, 'typeof GAME.sel.capFounderPledgeRepayPreview')).toBe('function');
});

test('全部还清：不填金额即结清，股份仍押着可一次解完；结清后再还拒绝', () => {
  const g = driveToListed(newGame());
  expect(ev(g, 'capFounderPledge(10).ok')).toBe(true);
  const s0 = snap(g);
  expect(s0.bankC).toBeGreaterThanOrEqual(s0.loanC);
  const r = J(g, 'capFounderPledgeRepay()');
  expect(r.ok).toBe(true);
  expect(r.amountC).toBe(s0.loanC);
  expect(r.loanAfterC).toBe(0);
  expect(r.reason).toContain('融资结清');
  const s1 = snap(g);
  expect(s1.loanC).toBe(0);
  expect(s1.bankC).toBe(s0.bankC - s0.loanC);
  expect(s1.cash).toBe(s0.cash);
  expect(s1.pledged).toBe(s0.pledged);
  const disc = J(g, 'capState().listed.disclosures[capState().listed.disclosures.length - 1]');
  expect(disc.title).toContain('质押融资结清');
  expect(ev(g, 'capFounderBank().pledge.maxUnpledgeShares')).toBe(s0.pledged);
  expect(J(g, `capFounderUnpledge(${s0.pledged})`).ok).toBe(true);
  const again = J(g, 'capFounderPledgeRepay(100)');
  expect(again.ok).toBe(false);
  expect(again.reason).toContain('没什么可还的');
  expect(J(g, 'capFounderPledgeRepay()').ok).toBe(false);
});

test('拒绝路径：超欠款/个人账户不够/假类型都明说，拒绝零副作用', () => {
  const g = driveToListed(newGame());
  expect(ev(g, 'capFounderPledge(10).ok')).toBe(true);
  const s0 = snap(g);
  for (const [code, word] of [
    [`capFounderPledgeRepay(${s0.loanC + 100})`, '不用还这么多'],
    [`capFounderPledgeRepay('100')`, '先填'],
    ['capFounderPledgeRepay(0)', '先填'],
    ['capFounderPledgeRepay(-100)', '先填'],
    ['capFounderPledgeRepay(100.5)', '先填'],
    ['capFounderPledgeRepay(true)', '先填'],
  ]) {
    const r = J(g, code);
    expect(r.ok).toBe(false);
    expect(r.reason).toContain(word);
  }
  expect(snap(g)).toEqual(s0);
  // 个人账户不够：明说还差多少、公司钱不能直接拿来还
  ev(g, 'capState().accounts.founder.bankC = 1000000;');
  const s1 = snap(g);
  const pv = J(g, `capFounderPledgeRepayPreview(${s1.loanC})`);
  expect(pv.ok).toBe(false);
  expect(pv.reason).toContain('个人账户只有');
  expect(pv.reason).toContain('还差');
  expect(pv.reason).toContain('公司的钱不能直接拿来还');
  const r = J(g, `capFounderPledgeRepay(${s1.loanC})`);
  expect(r.ok).toBe(false);
  expect(r.reason).toBe(pv.reason);
  expect(snap(g)).toEqual(s1);
  // 少还一点在个人账户承受范围内可办
  expect(J(g, 'capFounderPledgeRepay(1000000)').ok).toBe(true);
  expect(snap(g).bankC).toBe(0);
  expect(snap(g).cash).toBe(s1.cash);
});

test('逾期顺序：先冲逾期子账再冲本金，余额只扣一次，逾期清掉后可用额恢复', () => {
  const g = driveToListed(newGame());
  expect(ev(g, 'capFounderCreditApply().ok')).toBe(true);
  expect(ev(g, 'capFounderPledge(10).ok')).toBe(true);
  const loan0 = snap(g).loanC;
  const overdue = Math.floor(loan0 / 4);
  // 模拟追加担保处置转出的逾期子账（融资余额的一部分）
  ev(g, `var L = capState().listed;
    L.pledge.overdueC = ${overdue};
    L.pledge.overdueSinceDay = capDay();
    L.pledge.overdueLastAccrueDay = capDay();`);
  expect(ev(g, 'capFounderBank().credit.creditLineC')).toBe(0); // 逾期冻结
  const part = Math.floor(overdue / 2);
  const pv = J(g, `capFounderPledgeRepayPreview(${part})`);
  expect(pv.ok).toBe(true);
  expect(pv.overduePayC).toBe(part);
  expect(pv.principalPayC).toBe(0);
  expect(pv.overdueAfterC).toBe(overdue - part);
  expect(pv.note).toContain('先冲质押逾期款');
  expect(J(g, `capFounderPledgeRepay(${part})`).ok).toBe(true);
  let s = snap(g);
  expect(s.loanC).toBe(loan0 - part); // 只扣一次，不双计
  expect(s.overdueC).toBe(overdue - part);
  expect(s.overdueSinceDay).toBeGreaterThan(0);
  const rest = (overdue - part) + 1000000; // 逾期余款 + 一部分本金
  const r = J(g, `capFounderPledgeRepay(${rest})`);
  expect(r.ok).toBe(true);
  expect(r.overduePayC).toBe(overdue - part);
  expect(r.principalPayC).toBe(1000000);
  expect(r.overdueAfterC).toBe(0);
  s = snap(g);
  expect(s.loanC).toBe(loan0 - part - rest);
  expect(s.overdueC).toBe(0);
  expect(s.overdueSinceDay).toBe(0);
  expect(ev(g, 'capFounderBank().credit.pledgeOverdueC')).toBe(0);
  expect(ev(g, 'capFounderBank().credit.creditLineC')).toBeGreaterThan(0);
});

test('催告期内还款：还不够超额催告照旧，还够当场解除催告', () => {
  const g = driveToListed(newGame());
  expect(ev(g, 'capFounderCreditApply().ok')).toBe(true);
  expect(ev(g, 'capFounderPledge(40).ok')).toBe(true);
  const avail = ev(g, 'capFounderBank().credit.creditLineC');
  expect(J(g, `capFounderCreditDraw(${Math.floor(avail * 0.4)}, 6)`).ok).toBe(true);
  scalePrice(g, 2);
  const bank = J(g, 'capFounderBank()');
  expect(bank.credit.marginCallC).toBeGreaterThan(0);
  expect(bank.credit.marginCall).toBeTruthy();
  const excess = bank.credit.marginCallC;
  const dueLabel = bank.credit.marginCall.dueDateLabel;
  expect(dueLabel).toMatch(/年.*月.*日/);
  expect(bank.pledge.loanC).toBeGreaterThan(excess);
  ev(g, `capState().accounts.founder.bankC += ${excess * 3};`);
  // 先少还一点：超额变小但催告与截止日照旧
  const part = Math.floor(excess / 3);
  const pv1 = J(g, `capFounderPledgeRepayPreview(${part})`);
  expect(pv1.ok).toBe(true);
  expect(pv1.excessAfterC).toBe(excess - part);
  expect(pv1.note).toContain(dueLabel);
  expect(J(g, `capFounderPledgeRepay(${part})`).ok).toBe(true);
  let s = snap(g);
  expect(s.call).toBeTruthy();
  expect(s.call.amountC).toBe(excess - part);
  expect(ev(g, 'capFounderBank().credit.marginCall.dueDateLabel')).toBe(dueLabel);
  // 再还清剩余超额：催告解除重置
  const rest = excess - part;
  const pv2 = J(g, `capFounderPledgeRepayPreview(${rest})`);
  expect(pv2.ok).toBe(true);
  expect(pv2.excessAfterC).toBe(0);
  expect(pv2.note).toContain('解除追加担保催告');
  const r = J(g, `capFounderPledgeRepay(${rest})`);
  expect(r.ok).toBe(true);
  expect(r.cured).toBe(true);
  expect(r.reason).toContain('解除追加担保催告');
  s = snap(g);
  expect(s.call).toBe(null);
  expect(ev(g, 'capState().listed.creditMarginWarn')).toBe(false);
  expect(ev(g, 'capFounderBank().credit.marginCallC')).toBe(0);
  expect(ev(g, 'capFounderBank().credit.creditLineC')).toBe(pv2.availableAfterC);
});

test('停牌不拦还款；坏数据清洗后照常可还；未上市恒不触发', () => {
  const g = newGame();
  const s0 = J(g, `({ bankC: capState().accounts.founder.bankC,
    cash: GAME.state.money.cash,
    disclosures: ((capState().listed || {}).disclosures || []).length })`);
  const r0 = J(g, 'capFounderPledgeRepay(100)');
  expect(r0.ok).toBe(false);
  expect(r0.reason).toContain('还没挂牌上市');
  expect(J(g, 'capFounderPledgeRepayPreview(100)').ok).toBe(false);
  expect(J(g, `({ bankC: capState().accounts.founder.bankC,
    cash: GAME.state.money.cash,
    disclosures: (capState().listed.disclosures || []).length })`)).toEqual(s0);
  expect(ev(g, `'creditMarginCall' in (capState().listed || {})`)).toBe(false);
  expect(ev(g, `_lstFounderPrepHtml(null, capFounderBank())`)).not.toContain('lstPledgeRepayBtn');

  driveToListed(g);
  expect(ev(g, 'capFounderPledge(10).ok')).toBe(true);
  // 停牌中还钱给银行照常办（不买卖股份、不需要股价）
  ev(g, `capState().listed.halt = { fromDay: capDay(), untilDay: capDay() + 2,
    reason: '重大事项待披露' };`);
  expect(J(g, 'capFounderPledgeRepay(1000000)').ok).toBe(true);
  ev(g, 'capState().listed.halt = null;');
  // 坏数据：逾期写成超过余额、假类型，清洗钳回后还款口径不变
  ev(g, `var L = capState().listed;
    L.pledge.overdueC = L.pledge.loanC * 3;
    L.pledge.collateralShares = 'bad';`);
  const bank = J(g, 'capFounderBank()');
  expect(bank.pledge.overdueC).toBe(bank.pledge.loanC);
  expect(bank.pledge.collateralShares).toBe(0);
  ev(g, `capState().accounts.founder.bankC += ${bank.pledge.loanC};`);
  const r = J(g, 'capFounderPledgeRepay()');
  expect(r.ok).toBe(true);
  expect(r.overduePayC).toBe(bank.pledge.loanC);
  expect(r.principalPayC).toBe(0);
  expect(snap(g).loanC).toBe(0);
  expect(snap(g).overdueC).toBe(0);
});

test('界面质押区：还款入口、全部还清与实时预览文案', () => {
  const g = driveToListed(newGame());
  expect(ev(g, 'capFounderCreditApply().ok')).toBe(true);
  expect(ev(g, 'capFounderPledge(10).ok')).toBe(true);
  const html = ev(g, '_lstCreditHtml(capFounderBank())');
  expect(html).toContain('质押融资提前还款');
  expect(html).toContain('lstPledgeRepayWan');
  expect(html).toContain('lstPledgeRepayBtn');
  expect(html).toContain('全部还清');
  expect(html).toContain('没有提前还款违约金');
  expect(html).toContain('公司的钱不能直接拿来还');
  expect(html).toContain('还款不自动解押');
  expect(html).toContain('覆盖余量');
  const loan = ev(g, 'capFounderBank().pledge.loanC');
  const pvHtml = ev(g, `_lstPledgeRepayPreviewHtml(capFounderPledgeRepayPreview(${Math.floor(loan / 2)}))`);
  expect(pvHtml).toContain('还款预览');
  expect(pvHtml).toContain('覆盖余量');
  expect(pvHtml).toContain('最多可解押');
  expect(pvHtml).toContain('还能用');
  const bodyHtml = ev(g, `var body = { innerHTML: '',
      querySelector: function () { return null; },
      querySelectorAll: function () { return []; } };
    capRenderFounderBank(body) ? body.innerHTML : ''`);
  expect(bodyHtml).toContain('lstPledgeRepayBtn');
  expect(bodyHtml).toContain('质押融资提前还款');
  for (const w of ['引擎', '状态机', '模型口径', '工作台皮肤', '单一出口'])
    expect(html + pvHtml + bodyHtml).not.toContain(w);
  expect(html + pvHtml).not.toMatch(/第\d+天/);
});
