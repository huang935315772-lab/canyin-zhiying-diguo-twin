/* v2.99 股权质押解押入口：部分/全部解押（100 股整数倍，全部可解清
 * 零股）；有未结清质押融资时剩余质押市值按质押率 50% 须盖住融资，
 * 盖不住拒绝并明说还差多少/先还款至少多少；追加担保催告未解除时
 * 解押不得使超额扩大（先释放融资质押股、追加担保股最后动，催告
 * 已解除但靠担保压住超额的抽走担保同样拒绝）；停牌等复牌、窗口期
 * 与现有质押一致不拦。解押不动持股/成本批次/现金、不减少欠款，
 * 占用与可用额走原单一出口重算；公告/流水留痕，拒绝零副作用。
 * 坏数据清洗、旧档懒种子、未上市恒不触发。 */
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
  bankC: capState().accounts.founder.bankC, cash: GAME.state.money.cash,
  founderPct: capState().equityStruct.founderPct,
  costLots: JSON.stringify(capState().listed.costLots || []),
  disclosures: (capState().listed.disclosures || []).length,
  ledger: (capState().ledger || []).length,
  call: capState().listed.creditMarginCall || null })`);

test('正常部分解押：覆盖够才放行，持股/成本/现金/欠款不动，占用与可用额同口径', () => {
  const g = driveToListed(newGame());
  expect(ev(g, 'capFounderCreditApply().ok')).toBe(true);
  const pl = J(g, 'capFounderPledge(10)');
  expect(pl.ok).toBe(true);
  // 放款价下质押市值正好两倍融资，眼下基本解押不了
  expect(ev(g, 'capFounderBank().pledge.maxUnpledgeShares')).toBeLessThanOrEqual(100);
  scalePrice(g, 0.5); // 股价翻倍，覆盖出现余量
  const bank0 = J(g, 'capFounderBank()');
  const max = bank0.pledge.maxUnpledgeShares;
  expect(max).toBeGreaterThan(10000);
  expect(max % 100).toBe(0);
  const take = Math.floor(max / 2 / 100) * 100;
  const s0 = snap(g);
  const pv = J(g, `capFounderUnpledgePreview(${take})`);
  expect(pv.ok).toBe(true);
  expect(pv.remainingPledgedShares).toBe(s0.pledged - take);
  expect(pv.coverageRatioAfter).toBeGreaterThanOrEqual(2);
  expect(pv.usedC).toBe(bank0.credit.usedC);
  expect(pv.availableAfterC).toBe(bank0.credit.creditLineC);
  expect(snap(g)).toEqual(s0); // 预览零副作用
  const r = J(g, `capFounderUnpledge(${take})`);
  expect(r.ok).toBe(true);
  expect(r.reason).toContain('解押办好了');
  expect(r.reason).toContain('还欠着');
  const s1 = snap(g);
  expect(s1.pledged).toBe(s0.pledged - take);
  expect(s1.loanC).toBe(s0.loanC); // 解押不免债
  expect(s1.bankC).toBe(s0.bankC);
  expect(s1.cash).toBe(s0.cash);
  expect(s1.founderPct).toBe(s0.founderPct);
  expect(s1.costLots).toBe(s0.costLots);
  expect(s1.disclosures).toBe(s0.disclosures + 1);
  expect(s1.ledger).toBe(s0.ledger + 1);
  const disc = J(g, 'capState().listed.disclosures[capState().listed.disclosures.length - 1]');
  expect(disc.kind).toBe('解押');
  expect(disc.title).toContain('解除质押');
  const led = J(g, 'capState().ledger[capState().ledger.length - 1]');
  expect(led.kind).toBe('股权解押');
  expect(led.deltaC).toBe(0);
  const hist = J(g, 'capState().listed.pledge.hist[capState().listed.pledge.hist.length - 1]');
  expect(hist.unpledge).toBe(true);
  expect(hist.shares).toBe(take);
  const bank1 = J(g, 'capFounderBank()');
  expect(bank1.credit.usedC).toBe(bank0.credit.usedC);
  expect(bank1.credit.creditLineC).toBe(pv.availableAfterC);
  expect(bank1.pledge.shares).toBe(s1.pledged);
  expect(ev(g, 'typeof GAME.mut.capital.founderUnpledge')).toBe('function');
  expect(ev(g, 'typeof GAME.sel.capFounderUnpledgePreview')).toBe('function');
});

test('全部解押可解清零股：融资结清后一次解完，质押归零', () => {
  const g = driveToListed(newGame());
  expect(ev(g, 'capFounderPledge(10).ok')).toBe(true);
  // 模拟处置/还款后融资结清、质押股数留下零头（旧档没有追加担保键）
  ev(g, `var L = capState().listed;
    L.pledge.loanC = 0; L.pledge.shares = 12345;
    delete L.pledge.collateralShares; delete L.pledge.overdueC;
    delete L.creditMarginCall; delete L.creditMarginHist;`);
  const bank = J(g, 'capFounderBank()');
  expect(bank.pledge.maxUnpledgeShares).toBe(12345);
  expect(bank.pledge.collateralShares).toBe(0);
  const keys0 = ev(g, 'Object.keys(capState().listed).sort().join(",")');
  const s0 = snap(g);
  const r = J(g, 'capFounderUnpledge(12345)'); // 非整百，全部解押放行
  expect(r.ok).toBe(true);
  expect(r.remainingPledgedShares).toBe(0);
  expect(r.reason).toContain('质押融资已结清');
  expect(r.reason).toContain('全部解押');
  expect(snap(g).pledged).toBe(0);
  expect(snap(g).bankC).toBe(s0.bankC);
  expect(snap(g).cash).toBe(s0.cash);
  expect(ev(g, 'capState().listed.pledge.day')).toBe(0);
  expect(ev(g, 'Object.keys(capState().listed).sort().join(",")')).toBe(keys0); // 不落新键
  const again = J(g, 'capFounderUnpledge(100)');
  expect(again.ok).toBe(false);
  expect(again.reason).toContain('没有质押股份');
});

test('覆盖不足拒绝：明说还差多少/先还款至少多少，拒绝零副作用', () => {
  const g = driveToListed(newGame());
  expect(ev(g, 'capFounderPledge(10).ok')).toBe(true);
  const s0 = snap(g);
  const pv = J(g, 'capFounderUnpledgePreview(10000)');
  expect(pv.ok).toBe(false);
  expect(pv.repayNeededC).toBeGreaterThan(0);
  expect(pv.coverageShortfallValueC).toBeGreaterThan(0);
  expect(pv.reason).toContain('还差');
  expect(pv.reason).toContain('先还款至少');
  const r = J(g, 'capFounderUnpledge(10000)');
  expect(r.ok).toBe(false);
  expect(r.reason).toBe(pv.reason);
  expect(snap(g)).toEqual(s0);
  // 股价大跌跌破预警后更解押不了（覆盖口径高于预警线）
  scalePrice(g, 2);
  const s1 = snap(g);
  expect(J(g, 'capFounderBank()').pledgeRisk.level).not.toBe('safe');
  const r2 = J(g, 'capFounderUnpledge(100)');
  expect(r2.ok).toBe(false);
  expect(r2.reason).toContain('先还款至少');
  expect(snap(g)).toEqual(s1);
});

test('股数校验与停牌：非整百/超已质押/假类型/停牌都拒绝，窗口期与质押一致不拦', () => {
  const g = driveToListed(newGame());
  expect(ev(g, 'capFounderPledge(10).ok')).toBe(true);
  ev(g, 'capState().listed.pledge.loanC = 0;');
  const s0 = snap(g);
  for (const [code, word] of [
    ['capFounderUnpledge(150)', '100 股整数倍'],
    [`capFounderUnpledge(${s0.pledged + 100})`, '已质押只有'],
    [`capFounderUnpledge('100')`, '先填'],
    ['capFounderUnpledge(0)', '先填'],
    ['capFounderUnpledge(-100)', '先填'],
    ['capFounderUnpledge(100.5)', '先填'],
    ['capFounderUnpledge(null)', '先填'],
  ]) {
    const r = J(g, code);
    expect(r.ok).toBe(false);
    expect(r.reason).toContain(word);
  }
  expect(snap(g)).toEqual(s0);
  ev(g, `capState().listed.halt = { fromDay: capDay(), untilDay: capDay() + 2,
    reason: '重大事项待披露' };`);
  const halted = J(g, 'capFounderUnpledge(100)');
  expect(halted.ok).toBe(false);
  expect(halted.reason).toContain('停牌中');
  expect(snap(g)).toEqual(s0);
  ev(g, 'capState().listed.halt = null;');
  // 定期报告窗口期：现有质押不拦，解押同样不拦
  ev(g, `var guard = 0;
    while (!_capListedSensitivePeriod() && guard++ < 400) GAME.state.time.day += 1;
    capListedTick();`);
  expect(ev(g, '_capListedSensitivePeriod() && _capListedSensitivePeriod().label')).toBeTruthy();
  const inWindow = J(g, 'capFounderUnpledge(100)');
  expect(inWindow.ok).toBe(true);
  expect(snap(g).pledged).toBe(s0.pledged - 100);
});

test('催告未解除：抽追加担保扩大超额拒绝，先释放融资质押股可办', () => {
  const g = driveToListed(newGame());
  expect(ev(g, 'capFounderCreditApply().ok')).toBe(true);
  const avail = ev(g, 'capFounderBank().credit.creditLineC');
  expect(J(g, `capFounderCreditDraw(${Math.floor(avail * 0.6)}, 6)`).ok).toBe(true);
  scalePrice(g, 2);
  expect(ev(g, 'capFounderBank().credit.marginCallC')).toBeGreaterThan(0);
  const col = J(g, 'capFounderPledgeCollateral(1)');
  expect(col.ok).toBe(true);
  expect(col.excessAfterC).toBeGreaterThan(0); // 只补一小部分，催告还在
  // 另有一笔融资质押股（融资已结清），解押先动这一部分
  ev(g, 'capState().listed.pledge.shares += 50000;');
  const bank = J(g, 'capFounderBank()');
  expect(bank.pledge.maxUnpledgeShares).toBe(50000);
  expect(bank.credit.marginCall).toBeTruthy();
  const s0 = snap(g);
  const bad = J(g, 'capFounderUnpledge(50100)'); // 多出的 100 股要抽追加担保
  expect(bad.ok).toBe(false);
  expect(bad.reason).toContain('催告还没解除');
  expect(bad.reason).toContain('扩大到');
  expect(bad.excessAfterC).toBeGreaterThan(bad.excessC);
  expect(snap(g)).toEqual(s0);
  const ok = J(g, 'capFounderUnpledge(50000)');
  expect(ok.ok).toBe(true);
  expect(ok.releasedCollateralShares).toBe(0);
  expect(ok.excessAfterC).toBe(ok.excessC); // 超额没扩大
  expect(snap(g).collateral).toBe(s0.collateral);
  expect(snap(g).call).toEqual(s0.call);
  const bad2 = J(g, 'capFounderUnpledge(100)');
  expect(bad2.ok).toBe(false);
  expect(bad2.reason).toContain('催告还没解除');
  expect(ev(g, 'capFounderBank().pledge.maxUnpledgeShares')).toBe(0);
});

test('催告已解除靠担保压住超额：全部抽走会重新超额，拒绝；上限内可解', () => {
  const g = driveToListed(newGame());
  expect(ev(g, 'capFounderCreditApply().ok')).toBe(true);
  const avail = ev(g, 'capFounderBank().credit.creditLineC');
  expect(J(g, `capFounderCreditDraw(${Math.floor(avail * 0.6)}, 6)`).ok).toBe(true);
  scalePrice(g, 2);
  const col = J(g, 'capFounderPledgeCollateral(20)');
  expect(col.ok).toBe(true);
  expect(col.cured).toBe(true);
  expect(ev(g, 'capState().listed.creditMarginCall || null')).toBe(null);
  const bank = J(g, 'capFounderBank()');
  const pledged = bank.pledge.shares;
  const max = bank.pledge.maxUnpledgeShares;
  expect(max).toBeGreaterThan(0);
  expect(max).toBeLessThan(pledged);
  const s0 = snap(g);
  const bad = J(g, `capFounderUnpledge(${pledged})`);
  expect(bad.ok).toBe(false);
  expect(bad.reason).toContain('催告追加担保');
  expect(snap(g)).toEqual(s0);
  const ok = J(g, `capFounderUnpledge(${max})`);
  expect(ok.ok).toBe(true);
  expect(ok.excessAfterC).toBe(0);
  expect(ev(g, 'capFounderBank().credit.marginCallC')).toBe(0);
  expect(ev(g, 'capState().listed.creditMarginCall || null')).toBe(null);
});

test('坏数据清洗与旧档：假类型清零、超持股钳回、原型键不污染', () => {
  const g = driveToListed(newGame());
  expect(ev(g, 'capFounderPledge(10).ok')).toBe(true);
  ev(g, `var L = capState().listed;
    L.pledge = JSON.parse('{"__proto__":{"pollutedUnpledge":1},'
      + '"shares":1000,"loanC":0,"collateralShares":"50","overdueC":"x","hist":"bad"}');`);
  const bank = J(g, 'capFounderBank()');
  expect(ev(g, '({}).pollutedUnpledge')).toBeUndefined();
  expect(bank.pledge.shares).toBe(1000);
  expect(bank.pledge.collateralShares).toBe(0);
  expect(bank.pledge.maxUnpledgeShares).toBe(1000);
  expect(J(g, 'capFounderUnpledge(1000)').ok).toBe(true);
  // 质押股数写成天文数字：钳回创始人持股，上限不超过持股
  ev(g, `capState().listed.pledge.shares = 1000000000000;
    capState().listed.pledge.loanC = -5;`);
  const bank2 = J(g, 'capFounderBank()');
  expect(bank2.pledge.shares).toBeLessThanOrEqual(bank2.holding.shares);
  expect(bank2.pledge.loanC).toBe(0);
  expect(bank2.pledge.maxUnpledgeShares).toBe(bank2.pledge.shares);
  // 股数假类型：清零后无可解押，拒绝零副作用
  ev(g, `capState().listed.pledge.shares = 'bad';`);
  expect(ev(g, 'capFounderBank().pledge.shares')).toBe(0);
  const s0 = snap(g);
  const r = J(g, 'capFounderUnpledge(100)');
  expect(r.ok).toBe(false);
  expect(r.reason).toContain('没有质押股份');
  expect(snap(g)).toEqual(s0);
});

test('未上市恒不触发、开局零变化；界面质押区显示已质押/上限/预览', () => {
  const g = newGame();
  const bank0 = J(g, 'capFounderBank()');
  expect(bank0.pledge.shares).toBe(0);
  expect(bank0.pledge.maxUnpledgeShares).toBe(0);
  const s0 = J(g, `({ bankC: capState().accounts.founder.bankC,
    cash: GAME.state.money.cash,
    disclosures: (capState().listed.disclosures || []).length })`);
  const r = J(g, 'capFounderUnpledge(100)');
  expect(r.ok).toBe(false);
  expect(r.reason).toContain('还没挂牌上市');
  expect(J(g, 'capFounderUnpledgePreview(100)').ok).toBe(false);
  expect(J(g, `({ bankC: capState().accounts.founder.bankC,
    cash: GAME.state.money.cash,
    disclosures: (capState().listed.disclosures || []).length })`)).toEqual(s0);
  expect(ev(g, `'creditMarginCall' in (capState().listed || {})`)).toBe(false);
  expect(ev(g, `_lstFounderPrepHtml(null, capFounderBank())`)).not.toContain('lstUnpledgeBtn');

  driveToListed(g);
  expect(ev(g, 'capFounderCreditApply().ok')).toBe(true);
  expect(ev(g, 'capFounderPledge(10).ok')).toBe(true);
  scalePrice(g, 0.5);
  const html = ev(g, '_lstCreditHtml(capFounderBank())');
  expect(html).toContain('股权解押');
  expect(html).toContain('已质押');
  expect(html).toContain('眼下最多可解押');
  expect(html).toContain('lstUnpledgeShares');
  expect(html).toContain('全部解押');
  expect(html).toContain('解押只是把股份拿回来，不减少质押融资欠款');
  const max = ev(g, 'capFounderBank().pledge.maxUnpledgeShares');
  const pvHtml = ev(g, `_lstUnpledgePreviewHtml(capFounderUnpledgePreview(${max}))`);
  expect(pvHtml).toContain('解押预览');
  expect(pvHtml).toContain('授信占用');
  expect(pvHtml).toContain('还能用');
  const bodyHtml = ev(g, `var body = { innerHTML: '',
      querySelector: function () { return null; },
      querySelectorAll: function () { return []; } };
    capRenderFounderBank(body) ? body.innerHTML : ''`);
  expect(bodyHtml).toContain('lstUnpledgeBtn');
  expect(bodyHtml).toContain('股权解押');
  for (const w of ['引擎', '状态机', '模型口径', '工作台皮肤', '单一出口'])
    expect(html + pvHtml + bodyHtml).not.toContain(w);
});
