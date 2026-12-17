/* v2.92 减持预披露 / 授信申请接真单：未上市与限售期拒绝零副作用；
 * 解禁后预披露落计划+公告冲击、15 个交易日后才可卖、超额度拒绝；
 * 授信申请落批复、重复申请拒绝、额度随市值浮动且扣质押占用；
 * 旧档（无 reducePlan/creditApp 字段）懒补齐。 */
import { test, expect } from 'vitest';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createGameWithNewMods } from './newmods-harness.js';
import { ev } from './harness.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const LISTED_SRC = fs.readFileSync(path.join(SB, 'capital', 'listed.js'), 'utf8');
function newGame() {
  const g = createGameWithNewMods();
  runInContext(LISTED_SRC, g, { filename: 'listed.js' });
  return g;
}
function eligible(g) {
  ev(g, `GAME.state.stores.total = 90;
    GAME.mut.money.borrowOp385(20000000);
    GAME.state.valuation = { finHistory: [], adjustments: [], paramSets: [], reports: [], compTx: [], openingBS: null };
    var yms = ['2025-12','2026-01','2026-02','2026-03','2026-04','2026-05','2026-06','2026-07','2026-08','2026-09','2026-10','2026-11'];
    yms.forEach(function (ym) { GAME.state.valuation.finHistory.push({ ym: ym, source: 'snapshot', days: 30,
      group: { revC: 3000000000, foodC: 1050000000, laborStoreC: 600000000, laborHqC: 0, rentC: 300000000, delivCostC: 0, taxPaidC: 100000000 } }); });`);
  return g;
}
function advance(g, days) { ev(g, `GAME.state.time.day += ${days}; capIpoDaily(capState(), capDay());`); }
function driveToListed(g) {
  eligible(g);
  expect(ev(g, `GAME.mut.capital.ipoStart('SH', 'huanan').ok`)).toBe(true);
  ev(g, `CAP_IPO_PARAMS.rectify.forEach(function (r) { GAME.mut.capital.ipoFixRectify(r.id); });`);
  advance(g, 60);
  expect(ev(g, 'GAME.mut.capital.ipoCompleteCoach().ok')).toBe(true);
  ev(g, `CAP_IPO_PARAMS.docs.forEach(function (r) { GAME.mut.capital.ipoPrepareDoc(r.id); });`);
  advance(g, 25);
  expect(ev(g, 'GAME.mut.capital.ipoSubmit().ok')).toBe(true);
  advance(g, 10);
  for (let i = 0; i < 3; i++) { expect(ev(g, `GAME.mut.capital.ipoReply('honest').ok`)).toBe(true); advance(g, 10); }
  const pr = ev(g, 'capIpoPricing()');
  expect(pr.ok).toBe(true);
  expect(ev(g, `capIpoSetPrice(${pr.lowC}).ok`)).toBe(true);
  expect(ev(g, 'capIpoGoListed().ok')).toBe(true);
  return g;
}

test('未上市：预披露与授信申请都拒绝、零副作用', () => {
  const g = newGame();
  expect(ev(g, 'capFounderReducePreclose(1000).ok')).toBe(false);
  expect(ev(g, 'capFounderCreditApply().ok')).toBe(false);
  expect(ev(g, 'capState().listed.reducePlan')).toBe(null);
  expect(ev(g, 'capState().listed.creditApp')).toBe(null);
  expect(ev(g, 'capFounderBank().credit.limitC')).toBe(null);
});

test('限售期内预披露拒绝；授信批复落账、重复申请拒绝、额度扣质押', () => {
  const g = driveToListed(newGame());
  ev(g, 'GAME.state.time.day += 60; capListedTick();');
  const r0 = ev(g, 'capFounderReducePreclose(1000)');
  expect(r0.ok).toBe(false);
  expect(r0.reason).toContain('限售');
  expect(ev(g, 'capState().listed.reducePlan')).toBe(null);
  const c1 = ev(g, 'capFounderCreditApply()');
  expect(c1.ok).toBe(true);
  expect(c1.limitC).toBeGreaterThan(0);
  const bank = ev(g, 'capFounderBank()');
  expect(bank.credit.approved).toBe(true);
  expect(bank.credit.limitC).toBeGreaterThan(0);
  expect(ev(g, 'capFounderCreditApply().ok')).toBe(false);
  expect(ev(g, 'capFounderPledge(10).ok')).toBe(true);
  const bank2 = ev(g, 'capFounderBank()');
  expect(bank2.credit.usedC).toBeGreaterThan(0);
  expect(bank2.credit.creditLineC).toBeLessThan(bank.credit.creditLineC);
});

test('解禁后预披露：落计划+公告、15个交易日后可卖、超额度拒绝、期内不可重复', () => {
  const g = driveToListed(newGame());
  // 跳到解禁之后并避开定期报告窗口期（逐日找窗口开放日）
  ev(g, `GAME.state.time.day = capState().listed.listDay + CAP_LISTED_PARAMS.founderLockDays + 1; capListedTick();`);
  let guard = 0;
  while (!ev(g, 'capFounderBank().reduceWindow.open') && guard++ < 120) {
    ev(g, 'GAME.state.time.day += 1; capListedTick();');
  }
  expect(ev(g, 'capFounderBank().reduceWindow.open')).toBe(true);
  const quota = ev(g, 'capFounderBank().reduceWindow.quotaShares');
  expect(quota).toBeGreaterThan(0);
  expect(ev(g, `capFounderReducePreclose(${quota + 1}).ok`)).toBe(false);
  expect(ev(g, 'capState().listed.reducePlan')).toBe(null);
  const disclosuresBefore = ev(g, 'capListedDisclosures().length');
  const r = ev(g, `capFounderReducePreclose(${Math.floor(quota / 2)})`);
  expect(r.ok).toBe(true);
  expect(r.sellFromDay).toBeGreaterThan(ev(g, 'capDay()'));
  expect(ev(g, 'capListedDisclosures().length')).toBe(disclosuresBefore + 1);
  expect(ev(g, 'capListedDisclosures()[0].kind')).toBe('减持');
  const plan = ev(g, 'capFounderBank().reduction.plan');
  expect(plan.shares).toBe(Math.floor(quota / 2));
  expect(plan.canSellNow).toBe(false);
  expect(ev(g, 'capFounderReducePreclose(1000).ok')).toBe(false);
  ev(g, `GAME.state.time.day = ${r.sellFromDay}; capListedTick();`);
  expect(ev(g, 'capFounderBank().reduction.plan.canSellNow')).toBe(true);
});

test('旧档懒补齐：删掉新字段后读数不崩、坏数据清洗', () => {
  const g = driveToListed(newGame());
  ev(g, 'delete capState().listed.reducePlan; delete capState().listed.creditApp;');
  const bank = ev(g, 'capFounderBank()');
  expect(bank.credit.approved).toBe(false);
  expect(bank.reduction.plan).toBe(null);
  ev(g, `capState().listed.reducePlan = { shares: -5, day: 'x' };
         capState().listed.creditApp = { day: 0, limitC: -1 };`);
  const bank2 = ev(g, 'capFounderBank()');
  expect(bank2.reduction.plan).toBe(null);
  expect(bank2.credit.approved).toBe(false);
});
