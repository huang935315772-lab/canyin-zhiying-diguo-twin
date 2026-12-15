/* v2.96 送转股入口：资本公积转增（发行溢价账）+ 未分配利润送红股
 * （净资产倒算，缺数明说）、预案/实施/除权公告、除权价与K线前复权、
 * 成本批次摊薄、质押/授信/身家不虚增、停牌与披露窗口、旧档清洗、
 * 拒绝零副作用、未上市零变化、方案实时预览界面。 */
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
/* 推进到可披露送转的窗口（不在停牌/定期报告窗口期） */
function gotoBonusWindow(g) {
  let guard = 0;
  while (!ev(g, 'capListedBonusInfo().canPropose') && guard++ < 400) {
    ev(g, 'GAME.state.time.day += 1; capListedTick();');
  }
  expect(ev(g, 'capListedBonusInfo().canPropose')).toBe(true);
}
const snap = g => J(g, `({sharesTotal:capState().listed.sharesTotal,
  reserve:capState().listed.capitalReserveC, plan:capState().listed.bonusPlan,
  disc:capState().listed.disclosures.length, lots:capState().listed.costLots,
  cash:GAME.state.money.cash, bank:capState().accounts.founder.bankC})`);

test('未上市零变化：信息/预览/披露全拒绝，不落权益账', () => {
  const g = newGame();
  expect(ev(g, 'capListedBonusInfo().listed')).toBe(false);
  expect(ev(g, 'capListedBonusPreview(5,0).ok')).toBe(false);
  const r = ev(g, 'capListedBonusPropose(5,0)');
  expect(r.ok).toBe(false);
  expect(r.reason).toContain('还没挂牌上市');
  expect(ev(g, '(capState().listed || {}).capitalReserveC')).toBe(undefined);
  expect(ev(g, '(capState().listed || {}).bonusPlan')).toBe(undefined);
});

test('权益账读真实数：资本公积=发行溢价、未分配利润=净资产倒算；预览手算且零副作用', () => {
  const g = driveToListed(newGame());
  gotoBonusWindow(g);
  const info = J(g, 'capListedBonusInfo()');
  const L = J(g, '({netRaiseC:capState().listed.netRaiseC,newShares:capState().listed.newShares,sharesTotal:capState().listed.sharesTotal})');
  expect(info.capitalReserveC).toBe(L.netRaiseC - L.newShares * 100); // 募资净额扣新股面值
  expect(info.retainedC).toBe(info.netAssetsC - info.shareCapitalC - info.capitalReserveC);
  expect(info.note).toContain('发行溢价');
  expect(info.note).toContain('不编造');
  // 预览 10转0.5：手算新增股数/除权价/摊薄
  const before = snap(g);
  const p = J(g, 'capListedBonusPreview(0.5, 0)');
  expect(p.ok).toBe(true);
  expect(p.feasible).toBe(true);
  expect(p.addedConvShares).toBe(Math.floor(L.sharesTotal * 0.05));
  expect(p.sharesTotalAfter).toBe(L.sharesTotal + p.addedConvShares);
  expect(p.exPriceC).toBe(Math.round(p.priceC * L.sharesTotal / p.sharesTotalAfter));
  expect(p.founderSharesAfter).toBe(Math.round(p.sharesTotalAfter * p.founderPct / 100));
  expect(p.avgCostAfterC).toBeLessThan(p.avgCostBeforeC);
  expect(p.epsAfterC).toBeLessThan(p.epsBeforeC);
  expect(Math.abs(p.marketCapAfterC - p.marketCapBeforeC))
    .toBeLessThanOrEqual(p.sharesTotalAfter); // 除权市值不虚增（取整差内）
  expect(p.note).toContain('占比');
  expect(p.note).toContain('摊薄');
  expect(snap(g)).toEqual(before); // 预览不落账
});

test('账不够/比例非法全拒绝且零副作用；未分配利润为负时送红股办不了', () => {
  const g = driveToListed(newGame());
  gotoBonusWindow(g);
  const info = J(g, 'capListedBonusInfo()');
  const before = snap(g);
  const tooMuch = ev(g, `capListedBonusPropose(${info.maxConvPer10 + 1}, 0)`);
  expect(tooMuch.ok).toBe(false);
  expect(tooMuch.reason).toContain('资本公积只有');
  if (info.retainedC <= 0) {
    const bonus = ev(g, 'capListedBonusPropose(0, 1)');
    expect(bonus.ok).toBe(false);
    expect(bonus.reason).toContain('未分配利润只有');
  }
  for (const [c, b] of [[0, 0], [-1, 0], [6, 5], [11, 0], ['x', 0]]) {
    expect(ev(g, `capListedBonusPropose(${JSON.stringify(c)}, ${JSON.stringify(b)}).ok`)).toBe(false);
  }
  expect(snap(g)).toEqual(before);
});

test('全流程：预案→实施公告→除权，股本/持股/成本/质押/授信同比例同步，身家不虚增', () => {
  const g = driveToListed(newGame());
  gotoBonusWindow(g);
  // 公司真金白银进账后净资产抬升，未分配利润转正（真实账，不是改数）
  ev(g, 'GAME.mut.money.earn(30000000, "经营回款");');
  const info = J(g, 'capListedBonusInfo()');
  expect(info.retainedC).toBeGreaterThan(0);
  expect(info.maxBonusPer10).toBeGreaterThan(0.5);
  expect(ev(g, 'capFounderPledge(10).ok')).toBe(true);
  expect(ev(g, 'capFounderCreditApply().ok')).toBe(true);
  const pre = J(g, `({bank:capFounderBank(), quote:capListedQuote(),
    pledge:capState().listed.pledge, reserve:capState().listed.capitalReserveC,
    reg:capState().equityStruct.regCapitalC,
    lastBar:capState().listed.bars[capState().listed.bars.length-1],
    anchor:capListedQuote().anchorC})`);
  const plan = J(g, 'capListedBonusPropose(0.5, 0.5)');
  expect(plan.ok).toBe(true);
  expect(plan.exDay).toBeGreaterThan(ev(g, 'capDay()'));
  // 方案在途不能再发新方案
  expect(ev(g, 'capListedBonusPropose(0.5, 0).ok')).toBe(false);
  const titles0 = J(g, 'capListedDisclosures().map(x=>x.title)');
  expect(titles0.some(t => t.includes('预案公告'))).toBe(true);
  // 快进越过除权日：一次 tick 补齐实施公告+除权+除权后行情
  ev(g, `GAME.state.time.day = ${plan.exDay} + 20; capListedTick();`);
  const post = J(g, `({bank:capFounderBank(), quote:capListedQuote(),
    L:(()=>{var L=capState().listed;return {sharesTotal:L.sharesTotal,sharesFloat:L.sharesFloat,
      reserve:L.capitalReserveC,plan:L.bonusPlan,hist:L.bonusHist,adj:L.priceAdjFactor,
      pledge:L.pledge,bars:L.bars}})(),
    reg:capState().equityStruct.regCapitalC,
    founderPct:capState().equityStruct.founderPct,
    titles:capListedDisclosures().map(x=>x.title),
    bodies:capListedDisclosures().map(x=>x.body)})`);
  const added = Math.floor(pre.quote.sharesTotal * 0.05) * 2;
  expect(post.L.sharesTotal).toBe(pre.quote.sharesTotal + added);
  expect(post.L.plan).toBe(null);
  expect(post.L.hist.length).toBe(1);
  expect(post.L.hist[0].exDay).toBe(plan.exDay);
  // 持股比例不变、股数同比例增；流通股同比例增
  expect(post.founderPct).toBe(pre.bank.holding.pct);
  expect(post.bank.holding.shares).toBe(Math.round(post.L.sharesTotal * post.founderPct / 100));
  expect(post.L.sharesFloat).toBe(Math.round(pre.quote.sharesFloat * post.L.sharesTotal / pre.quote.sharesTotal));
  // 资本公积扣转增额、注册资本增新增面值
  expect(post.L.reserve).toBe(pre.reserve - Math.floor(pre.quote.sharesTotal * 0.05) * 100);
  expect(post.reg).toBe(pre.reg + added * 100);
  // 成本批次：股数与持股对账、总成本不变、每股摊薄
  expect(post.bank.costBasis.shares).toBe(post.bank.holding.shares);
  expect(post.bank.costBasis.totalCostC).toBe(pre.bank.costBasis.totalCostC);
  expect(post.bank.costBasis.avgCostC).toBeLessThan(pre.bank.costBasis.avgCostC);
  expect(Math.abs(post.bank.costBasis.avgCostC * post.bank.holding.shares
    - post.bank.costBasis.totalCostC)).toBeLessThan(post.bank.holding.shares);
  // 质押股数同比例增、融资本金不变、预警价同比例降
  expect(post.L.pledge.shares).toBe(Math.round(pre.pledge.shares * post.L.sharesTotal / pre.quote.sharesTotal));
  expect(post.L.pledge.loanC).toBe(pre.pledge.loanC);
  expect(post.bank.pledgeRisk.warnPriceC).toBeLessThan(pre.bank.pledgeRisk.warnPriceC);
  // 除权价公式与K线前复权：除权前最后一根已按比例下调
  const hist = post.L.hist[0];
  expect(hist.exPriceC).toBe(Math.round(hist.prevCloseC * hist.sharesBefore / hist.sharesAfter));
  const preBarAdj = post.L.bars.find(b => b.d === pre.lastBar.d);
  expect(preBarAdj.c).toBe(Math.round(pre.lastBar.c * hist.sharesBefore / hist.sharesAfter));
  // 股价锚随总股本摊薄（净利润不变）
  expect(post.quote.anchorC).toBeLessThan(pre.anchor);
  expect(Math.abs(post.quote.anchorC * post.L.sharesTotal - pre.anchor * pre.quote.sharesTotal))
    .toBeLessThan(post.L.sharesTotal * 2);
  // 身家/授信只读派生：股权市值恒=持股×股价，授信上限恒=市值40%，不双计
  expect(post.bank.holding.marketValueC).toBe(post.bank.holding.shares * post.bank.holding.priceC);
  expect(post.bank.credit.capC).toBe(Math.round(post.bank.holding.marketValueC * 0.4));
  // 公告流：预案/实施/除权三段齐全，除权公告明说摊薄与个税递延
  expect(post.titles.some(t => t.includes('预案公告'))).toBe(true);
  expect(post.titles.some(t => t.includes('实施公告'))).toBe(true);
  expect(post.titles.some(t => t.includes('除权公告'))).toBe(true);
  const exBody = post.bodies.find(b => b.includes('今日除权'));
  expect(exBody).toContain('总市值不因送转增加');
  expect(exBody).toContain('递延');
  // 重复 tick 不重复除权
  ev(g, 'capListedTick(); capListedTick();');
  expect(ev(g, 'capState().listed.bonusHist.length')).toBe(1);
  expect(ev(g, 'capState().listed.sharesTotal')).toBe(post.L.sharesTotal);
});

test('停牌/披露窗口限制：停牌中不能披露，停牌撞除权日顺延到复牌', () => {
  const g = driveToListed(newGame());
  gotoBonusWindow(g);
  ev(g, 'GAME.mut.money.earn(30000000, "经营回款");');
  const plan = J(g, 'capListedBonusPropose(0.5, 0)');
  expect(plan.ok).toBe(true);
  // 人为停牌覆盖除权日：除权顺延，停牌期间股本不变
  ev(g, `capState().listed.halt = { fromDay: ${plan.exDay - 1}, untilDay: ${plan.exDay + 3}, reason: '重大事项待披露' };`);
  const total0 = ev(g, 'capState().listed.sharesTotal');
  ev(g, `GAME.state.time.day = ${plan.exDay + 2}; capListedTick();`);
  expect(ev(g, 'capState().listed.sharesTotal')).toBe(total0);
  expect(ev(g, '!!capState().listed.bonusPlan')).toBe(true);
  // 复牌后推进：顺延除权完成
  ev(g, `GAME.state.time.day = ${plan.exDay + 10}; capListedTick();`);
  expect(ev(g, 'capState().listed.sharesTotal')).toBeGreaterThan(total0);
  expect(ev(g, 'capState().listed.bonusPlan')).toBe(null);
  // 停牌中披露新方案被拦
  gotoBonusWindow(g);
  expect(ev(g, "capListedHalt('重大事项待披露', 3).ok")).toBe(true);
  ev(g, 'GAME.state.time.day = capState().listed.halt.fromDay; capListedTick();');
  const r = ev(g, 'capListedBonusPropose(0.5, 0)');
  expect(r.ok).toBe(false);
  expect(r.reason).toContain('停牌');
});

test('披露窗口期不能发预案；除权前账被掏空则方案终止、不做一半', () => {
  const g = driveToListed(newGame());
  gotoBonusWindow(g);
  ev(g, 'GAME.mut.money.earn(30000000, "经营回款");');
  const plan = J(g, 'capListedBonusPropose(0, 0.5)');
  expect(plan.ok).toBe(true);
  // 除权前把现金花掉，未分配利润转负：实施时终止
  ev(g, 'GAME.mut.money.spend(GAME.state.money.cash - 1000, "大额支出");');
  const total0 = ev(g, 'capState().listed.sharesTotal');
  ev(g, `GAME.state.time.day = ${plan.exDay} + 5; capListedTick();`);
  expect(ev(g, 'capState().listed.sharesTotal')).toBe(total0);
  expect(ev(g, 'capState().listed.bonusPlan')).toBe(null);
  expect(J(g, 'capListedDisclosures().map(x=>x.title)').some(t => t.includes('终止公告'))).toBe(true);
  // 推进到定期报告窗口期：预案被拦
  let guard = 0;
  while (!ev(g, '!!_capListedSensitivePeriod()') && guard++ < 400) {
    ev(g, 'GAME.state.time.day += 1; capListedTick();');
  }
  expect(ev(g, '!!_capListedSensitivePeriod()')).toBe(true);
  const r = ev(g, 'capListedBonusPropose(0.5, 0)');
  expect(r.ok).toBe(false);
  expect(r.reason).toContain('窗口期');
});

test('旧档兼容与坏数据清洗：删权益账按发行记录重建，坏方案/坏历史被清', () => {
  const g = driveToListed(newGame());
  gotoBonusWindow(g);
  const info0 = J(g, 'capListedBonusInfo()');
  ev(g, `delete capState().listed.capitalReserveC;
    delete capState().listed.priceAdjFactor;
    delete capState().listed.bonusPlan; delete capState().listed.bonusHist;`);
  expect(J(g, 'capListedBonusInfo()').capitalReserveC).toBe(info0.capitalReserveC);
  const total0 = ev(g, 'capState().listed.sharesTotal');
  ev(g, `capState().listed.capitalReserveC = -999;
    capState().listed.priceAdjFactor = 1e9;
    capState().listed.bonusPlan = { convPer10: 99, bonusPer10: 99, day: capDay(), recordDay: capDay(), exDay: capDay() };
    capState().listed.bonusHist = [null, 'x', { exDay: capDay() + 999, sharesBefore: 1, sharesAfter: 2 }];`);
  const info = J(g, 'capListedBonusInfo()');
  expect(info.capitalReserveC).toBe(0);
  expect(info.plan).toBe(null);
  expect(info.hist.length).toBe(0);
  expect(ev(g, 'capState().listed.sharesTotal')).toBe(total0);
  expect(ev(g, 'capState().listed.priceAdjFactor')).toBeLessThanOrEqual(1000);
});

test('界面：送转卡显示账目上限与实时预览，文案无实现词', () => {
  const g = driveToListed(newGame());
  gotoBonusWindow(g);
  ev(g, 'GAME.mut.money.earn(30000000, "经营回款");');
  const html = ev(g, '_lstBonusHtml(capListedBonusInfo())');
  expect(html).toContain('送转股');
  expect(html).toContain('资本公积');
  expect(html).toContain('未分配利润');
  expect(html).toContain('每10股最多转增');
  expect(html).toContain('lstConvPer10');
  expect(html).toContain('lstBonusPreview');
  expect(html).toContain('披露送转股预案');
  expect(html).toContain('每股收益与每股净资产摊薄');
  const pv = ev(g, '_lstBonusPreviewHtml(capListedBonusPreview(0.5, 0.5))');
  expect(pv).toContain('方案预览');
  expect(pv).toContain('除权参考价');
  expect(pv).toContain('平均成本');
  expect(pv).toContain('总市值不虚增');
  // 整页渲染冒烟：送转卡真进上市公司页，绑定不崩
  const page = ev(g, `var body = { innerHTML: '', querySelector: function () { return null; },
      querySelectorAll: function () { return []; } };
    capRenderListedMarket(body, null, null, null, null); body.innerHTML`);
  expect(page).toContain('送转股');
  expect(page).toContain('lstBonusBtn');
  for (const s of [html, pv, page]) {
    expect(s).not.toContain('引擎');
    expect(s).not.toContain('状态机');
    expect(s).not.toContain('模型口径');
    expect(s).not.toContain('先进先出');
  }
});
