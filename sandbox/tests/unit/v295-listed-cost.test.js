/* v2.95 创始人限售股成本批次账：起始批次核定（创始出资 + 注资流水）、
 * 旧档迁移与坏数据清洗、先进先出核销与个税手算、预览与成交一致、
 * 拒绝零副作用、质押/分红不改成本、未上市零变化。 */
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
function gotoUnlockWindow(g) {
  ev(g, `GAME.state.time.day = capState().listed.listDay + CAP_LISTED_PARAMS.founderLockDays + 1; capListedTick();`);
  let guard = 0;
  while (!ev(g, 'capFounderBank().reduceWindow.open') && guard++ < 160) {
    ev(g, 'GAME.state.time.day += 1; capListedTick();');
  }
  expect(ev(g, 'capFounderBank().reduceWindow.open')).toBe(true);
}
function gotoSellDay(g) {
  let guard = 0;
  while (!(ev(g, 'capFounderBank().reduction.plan.canSellNow') && ev(g, 'capIsTradingDay(capDay())')) && guard++ < 200) {
    ev(g, 'GAME.state.time.day += 1; capListedTick();');
  }
  expect(ev(g, 'capFounderBank().reduction.plan.canSellNow')).toBe(true);
}
const lotsSnap = g => J(g, 'capState().listed.costLots || null');

test('未上市零变化：不建成本账、预览拒绝、私人银行不假装有成本', () => {
  const g = newGame();
  expect(ev(g, 'capFounderBank().costBasis')).toBe(null);
  const p = ev(g, 'capFounderReducePreview(10000)');
  expect(p.ok).toBe(false);
  expect(p.reason).toContain('还没挂牌上市');
  expect(ev(g, '(capState().listed || {}).costLots')).toBe(undefined);
});

test('起始批次：创始出资按注册资本核定、后续增资按注资流水逐笔入账', () => {
  const g = newGame();
  // 上市前注资 ¥100 万（真流水），增资按注册资本口径增发 100 万股
  expect(ev(g, `GAME.mut.capital.transfer('inject', 100000000, {}).ok`)).toBe(true);
  driveToListed(g);
  const bank = J(g, 'capFounderBank()');
  const cb = bank.costBasis;
  expect(cb).toBeTruthy();
  expect(cb.shares).toBe(bank.holding.shares); // 批次合计与持股对账一致
  const sources = cb.lots.map(x => x.source);
  expect(sources).toContain('创始出资');
  expect(sources).toContain('后续增资');
  const inj = cb.lots.find(x => x.source === '后续增资');
  expect(inj.shares).toBe(1000000);
  expect(inj.costC).toBe(100000000);
  expect(inj.perShareC).toBe(100);
  expect(cb.avgCostC).toBe(100); // 两批都是注册资本口径 ¥1/股，不编溢价
  expect(cb.note).toContain('注册资本与持股比例核定');
  expect(cb.note).toContain('不编造');
});

test('旧档迁移：删掉成本账后按账目重建；已减持部分先核销', () => {
  const g = driveToListed(newGame());
  const before = J(g, 'capFounderBank().costBasis');
  ev(g, 'delete capState().listed.costLots; delete capState().listed.costInjectLid;');
  const rebuilt = J(g, 'capFounderBank().costBasis');
  expect(rebuilt.shares).toBe(before.shares);
  expect(rebuilt.totalCostC).toBe(before.totalCostC);
  // 旧档已有减持记录但没有成本账：重建时已卖股份先按先进先出核销
  ev(g, `capState().listed.reductions.push({ day: capDay(), shares: 100000, method: 'auction' });
    capState().equityStruct.founderPct = Math.round((capFounderBank().holding.shares - 100000)
      / capState().listed.sharesTotal * 1000000) / 10000;
    delete capState().listed.costLots; delete capState().listed.costInjectLid;`);
  const after = J(g, 'capFounderBank()');
  expect(after.costBasis.shares).toBe(after.holding.shares);
  expect(after.costBasis.shares).toBe(before.shares - 100000);
});

test('坏数据清洗：负股数/未来日期/天价成本被钳住，合计仍与持股对账', () => {
  const g = driveToListed(newGame());
  ev(g, `capState().listed.costLots = [null, 'x', { shares: -5, costC: 100 },
    { day: capDay() + 9999, source: '受让', shares: 1000, costC: 500000 },
    { day: capDay(), source: '创始出资', shares: 1e12, costC: 1e16 }];`);
  const bank = J(g, 'capFounderBank()');
  expect(bank.costBasis.shares).toBe(bank.holding.shares);
  for (const lot of bank.costBasis.lots) {
    expect(lot.shares).toBeGreaterThan(0);
    expect(lot.perShareC).toBeLessThanOrEqual(100000); // 每股成本封顶 ¥1000
    expect(lot.day).toBeLessThanOrEqual(ev(g, 'capDay()'));
  }
});

test('先进先出核销与个税手算；预览与成交一致；拒绝零副作用；剩余批次对账', () => {
  const g = driveToListed(newGame());
  gotoUnlockWindow(g);
  // 两批不同成本：先取得的受让批 5 万股 @¥3，其余创始批 @¥1
  ev(g, `var hs = capFounderBank().holding.shares;
    capState().listed.costLots = [
      { day: capState().listed.listDay, source: '受让', shares: 50000, costC: 15000000 },
      { day: capState().listed.listDay + 1, source: '创始出资', shares: hs - 50000, costC: (hs - 50000) * 100 }];`);
  const quota = ev(g, 'capFounderBank().reduceWindow.quotaShares');
  const planShares = Math.floor(quota / 100) * 100;
  expect(planShares).toBeGreaterThan(80000);
  expect(ev(g, `capFounderReducePreclose(${planShares}, 'auction').ok`)).toBe(true);
  // 预披露期未满拒绝：批次一分不动
  const lots0 = lotsSnap(g);
  expect(ev(g, 'capFounderReduceExecute(80000).ok')).toBe(false);
  expect(lotsSnap(g)).toEqual(lots0);
  gotoSellDay(g);
  // 超计划拒绝同样不动批次
  expect(ev(g, `capFounderReduceExecute(${planShares + 100}).ok`)).toBe(false);
  expect(lotsSnap(g)).toEqual(lots0);
  // 预览（纯测算，不动批次）与成交同日同数
  const pv = J(g, 'capFounderReducePreview(80000)');
  expect(pv.ok).toBe(true);
  expect(lotsSnap(g)).toEqual(lots0);
  // 手算：核销成本 = 50000×300 + 30000×100 = 18,000,000 分
  expect(pv.costC).toBe(18000000);
  expect(pv.taxC).toBe(Math.round(Math.max(0, pv.grossC - 18000000 - pv.feeC) * 0.2));
  expect(pv.netC).toBe(pv.grossC - pv.feeC - pv.taxC);
  const bankBefore = ev(g, 'capState().accounts.founder.bankC');
  const cashBefore = ev(g, 'GAME.state.money.cash');
  const r = J(g, 'capFounderReduceExecute(80000)');
  expect(r.ok).toBe(true);
  expect(r.costC).toBe(pv.costC);
  expect(r.grossC).toBe(pv.grossC);
  expect(r.feeC).toBe(pv.feeC);
  expect(r.taxC).toBe(pv.taxC);
  expect(r.netC).toBe(pv.netC);
  expect(r.reason).toContain('核销成本');
  expect(r.reason).not.toContain('每股面值 1 元计');
  // 税后净额只进个人账户，公司现金不动
  expect(ev(g, 'capState().accounts.founder.bankC')).toBe(bankBefore + r.netC);
  expect(ev(g, 'GAME.state.money.cash')).toBe(cashBefore);
  // 剩余批次：受让批核销完，创始批少 3 万股，合计与剩余持股对账
  const after = J(g, 'capFounderBank()');
  expect(after.costBasis.shares).toBe(after.holding.shares);
  expect(after.costBasis.lots.length).toBe(1);
  expect(after.costBasis.lots[0].source).toBe('创始出资');
  expect(after.costBasis.avgCostC).toBe(100);
  expect(r.remainingAvgCostC).toBe(100);
});

test('大宗预览折价、税负低于竞价；质押与分红不改成本批次', () => {
  const g = driveToListed(newGame());
  ev(g, 'GAME.state.time.day += 60; capListedTick();');
  const auction = J(g, `capFounderReducePreview(100000, 'auction')`);
  const block = J(g, `capFounderReducePreview(100000, 'block')`);
  expect(block.priceC).toBeLessThan(auction.priceC);
  expect(block.discountPct).toBeGreaterThan(0);
  expect(block.taxC).toBeLessThan(auction.taxC);
  expect(block.note).toContain('6 个月内不得转让');
  const lots0 = lotsSnap(g);
  expect(ev(g, 'capFounderPledge(10).ok')).toBe(true);
  expect(lotsSnap(g)).toEqual(lots0); // 质押不消耗成本
  const div = ev(g, `GAME.mut.capital.transfer('dividend', 100000000, { approved: true, profitC: 1000000000 })`);
  expect(div.ok).toBe(true);
  expect(lotsSnap(g)).toEqual(lots0); // 分红不改成本
  // 上市后注资 ¥50 万：按流水新增一批，合计仍与持股对账
  expect(ev(g, `GAME.mut.capital.transfer('inject', 50000000, {}).ok`)).toBe(true);
  const bank = J(g, 'capFounderBank()');
  expect(bank.costBasis.shares).toBe(bank.holding.shares);
  const inj = bank.costBasis.lots.filter(x => x.source === '后续增资');
  expect(inj.length).toBe(1);
  // 持股比例只记到百分之二位，批次股数与注资股数差一个取整尾巴，成本同比例
  expect(Math.abs(inj[0].shares - 500000)).toBeLessThan(2000);
  expect(Math.abs(inj[0].costC - inj[0].shares * 100)).toBeLessThan(200);
});

test('界面：减持区显示平均成本、批次明细与预计税负，文案无实现词', () => {
  const g = driveToListed(newGame());
  gotoUnlockWindow(g);
  const quota = ev(g, 'capFounderBank().reduceWindow.quotaShares');
  expect(ev(g, `capFounderReducePreclose(${Math.floor(quota / 2 / 100) * 100}, 'auction').ok`)).toBe(true);
  const html = ev(g, '_lstReduceHtml(capFounderBank())');
  expect(html).toContain('持股成本账');
  expect(html).toContain('平均成本');
  expect(html).toContain('创始出资');
  expect(html).toContain('每股面值 1 元');
  expect(html).toContain('lstReducePreview');
  expect(html).toContain('预计成交额');
  const pvHtml = ev(g, '_lstReducePreviewHtml(capFounderReducePreview(10000))');
  expect(pvHtml).toContain('个人所得税');
  expect(pvHtml).toContain('税后净额');
  expect(pvHtml).toContain('核销成本');
  for (const s of [html, pvHtml]) {
    expect(s).not.toContain('引擎');
    expect(s).not.toContain('状态机');
    expect(s).not.toContain('模型口径');
    expect(s).not.toContain('先进先出');
  }
});
