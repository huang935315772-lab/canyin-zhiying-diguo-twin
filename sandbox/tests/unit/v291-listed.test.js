/* v2.91 上市后引擎深测：未定价完成拒绝上市零副作用；定价完成后发行上市
 * 募资净额真进公司现金、老股东摊薄、新股 25% 流通；重复上市拒绝；
 * 日线涨跌停封顶、K线周期/MA/MACD、前十大股东、公告冲击、私人银行
 * 身家与质押、未上市状态明说差什么。 */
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
function driveToPriced(g) {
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
  return g;
}
const cash = g => ev(g, 'GAME.state.money.cash');

test('未上市：状态明说差什么，强行上市拒绝零副作用', () => {
  const g = newGame();
  const st = ev(g, 'capListedStatus()');
  expect(st.listed).toBe(false);
  expect(st.gaps.length).toBeGreaterThan(0);
  const before = cash(g);
  const r = ev(g, 'capIpoGoListed()');
  expect(r.ok).toBe(false);
  expect(cash(g)).toBe(before);
  expect(ev(g, 'capState().ipo')).toBe(null);
});

test('定价完成后上市：募资净额到账、摊薄、新股25%流通、重复拒绝', () => {
  const g = driveToPriced(newGame());
  const pricing = ev(g, 'JSON.parse(JSON.stringify(capState().ipo.pricing))');
  const founderBefore = ev(g, 'capState().equityStruct.founderPct');
  const before = cash(g);
  const r = ev(g, 'capIpoGoListed()');
  expect(r.ok).toBe(true);
  expect(cash(g)).toBe(before + Math.round(pricing.netRaiseEstC / 100));
  expect(ev(g, 'capState().ipo.stage')).toBe('已上市');
  const listed = ev(g, 'JSON.parse(JSON.stringify(capState().listed))');
  expect(listed.sharesFloat / listed.sharesTotal).toBeCloseTo(0.25, 2);
  expect(ev(g, 'capState().equityStruct.founderPct')).toBeLessThan(founderBefore);
  expect(ev(g, 'capListedStatus().listed')).toBe(true);
  const again = ev(g, 'capIpoGoListed()');
  expect(again.ok).toBe(false);
  expect(cash(g)).toBe(before + Math.round(pricing.netRaiseEstC / 100));
});

test('上市后行情：日线涨跌停封顶、K线周期与MA/MACD、估值读真账', () => {
  const g = driveToPriced(newGame());
  expect(ev(g, 'capIpoGoListed().ok')).toBe(true);
  ev(g, 'GAME.state.time.day += 90; capListedTick();');
  const bars = ev(g, `capListedBars('day')`);
  expect(bars.length).toBeGreaterThan(30);
  for (let i = 1; i < bars.length; i++) {
    const chg = bars[i].c / bars[i - 1].c - 1;
    expect(chg).toBeLessThanOrEqual(0.1001);
    expect(chg).toBeGreaterThanOrEqual(-0.1001);
  }
  for (const p of ['fenshi', '5day', 'week', 'month', 'quarter', '15m', '30m', '60m']) {
    expect(ev(g, `capListedBars('${p}').length`)).toBeGreaterThan(0);
  }
  const ma = ev(g, `capListedMA(capListedBars('day'), 5)`);
  expect(ma.length).toBe(bars.length);
  const macd = ev(g, `capListedMACD(capListedBars('day'))`);
  expect(macd.dif.length).toBe(bars.length);
  const q = ev(g, 'capListedQuote()');
  expect(q.priceC).toBeGreaterThan(0);
  expect(q.mktCapC).toBeGreaterThan(0);
  expect(q.pe).toBeGreaterThan(0);
});

test('前十大股东/公告/大宗/日程/私人银行与质押', () => {
  const g = driveToPriced(newGame());
  expect(ev(g, 'capIpoGoListed().ok')).toBe(true);
  ev(g, 'GAME.state.time.day += 60; capListedTick();');
  const holders = ev(g, 'capListedTopHolders()');
  expect(holders.length).toBeGreaterThanOrEqual(5);
  expect(holders.length).toBeLessThanOrEqual(10);
  expect(holders[0].pct).toBeGreaterThan(holders[holders.length - 1].pct);
  expect(ev(g, 'capListedDisclosures().length')).toBeGreaterThan(0);
  expect(ev(g, 'capListedCalendar().length')).toBeGreaterThan(0);
  const fb = ev(g, 'capFounderBank()');
  expect(fb.netWorthC).toBeGreaterThan(0);
  expect(fb.equityValueC).toBeGreaterThan(0);
  expect(fb.holdings.length).toBeGreaterThan(0);
  const bankBefore = ev(g, 'capState().accounts.founder.bankC');
  const pledge = ev(g, 'capFounderPledge(10)');
  expect(pledge.ok).toBe(true);
  expect(ev(g, 'capState().accounts.founder.bankC')).toBeGreaterThan(bankBefore);
  expect(ev(g, 'capFounderPledge(99).ok')).toBe(false);
});
