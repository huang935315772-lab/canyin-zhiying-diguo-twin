/* v2.93 集成组跨域修复回归（B 组报 capital.js 两项 + 本版因果/UI）：
 * 上市后注资公众股等比稀释、持股合计恒 100、总股本同步；
 * 分红现金只划创始人/家族毛额、其余记应付不双计；
 * 质押预警→授信可用额收紧一半、平仓线冻结，界面徽标明说。 */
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
  load(g, 'founder/founder.js');
  load(g, 'founder/founder2.js');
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
const cash = g => ev(g, 'GAME.state.money.cash');
const PCT_KEYS = ['founderPct', 'familyPct', 'platformPct', 'investorPct', 'optionPoolPct',
  'employeePct', 'bondholderPct', 'treasuryPct', 'esop2Pct', 'publicPct'];

test('跨域一：上市后注资公众股等比稀释、合计恒100、总股本同步增发', () => {
  const g = driveToListed(newGame());
  ev(g, 'GAME.state.time.day += 30; capListedTick();');
  const eq0 = J(g, 'capState().equityStruct');
  expect(eq0.publicPct).toBeCloseTo(25, 1);
  const total0 = ev(g, 'capState().listed.sharesTotal');
  ev(g, 'capState().accounts.founder.bankC += 500000000;');
  const r = J(g, `capTransfer('inject', 100000000, {})`); // 注资 ¥100 万
  expect(r.ok).toBe(true);
  const eq = J(g, 'capState().equityStruct');
  const sum = PCT_KEYS.reduce((s, k) => s + (eq[k] || 0), 0);
  expect(sum).toBeCloseTo(100, 3);
  expect(eq.publicPct).toBeLessThan(eq0.publicPct); // 公众股被稀释、没被投资人吞掉
  expect(eq.investorPct).toBeLessThan(eq0.investorPct);
  expect(eq.founderPct).toBeGreaterThan(eq0.founderPct);
  expect(ev(g, 'capState().listed.sharesTotal')).toBe(total0 + 1000000); // 面值¥1/股同步
});

test('跨域二：分红现金只划创始人毛额，其余股东记应付、现金留账不双计', () => {
  const g = newGame();
  const cash0 = cash(g);
  const r = J(g, `capTransfer('dividend', 10000000, { approved: true, profitC: 30000000 })`);
  expect(r.ok).toBe(true);
  expect(r.founderGrossC).toBe(7800000);
  expect(r.othersPayableC).toBe(2200000);
  expect(ev(g, 'capState().payablesC')).toBe(2200000);
  // 现金只出创始人毛额 ¥78,000；其余 ¥22,000 留账背应付，合计=分红总额
  expect(cash0 - cash(g)).toBe(78000);
  expect((cash0 - cash(g)) + ev(g, 'capState().payablesC') / 100).toBe(100000);
});

test('因果+UI：质押预警授信收紧一半、平仓线冻结，徽标与说明明说', () => {
  const g = driveToListed(newGame());
  ev(g, 'GAME.state.time.day += 60; capListedTick();');
  expect(ev(g, 'capFounderCreditApply().ok')).toBe(true);
  expect(ev(g, 'capFounderPledge(10).ok')).toBe(true);
  const safe = J(g, 'capFounderBank()');
  expect(safe.pledgeRisk.level).toBe('safe');
  expect(safe.credit.riskFactor).toBe(1);
  expect(ev(g, `_lstCreditHtml(capFounderBank())`)).toContain('质押安全');
  // 质押市值/融资 = 1.45，跌破预警线 1.6
  ev(g, `var L = capState().listed, b = L.bars[L.bars.length - 1];
    L.pledge.loanC = Math.round(L.pledge.shares * b.c / 1.45);`);
  const warn = J(g, 'capFounderBank()');
  expect(warn.pledgeRisk.level).toBe('warn');
  expect(warn.credit.riskFactor).toBe(0.5);
  expect(warn.credit.creditLineC)
    .toBe(Math.floor(Math.max(0, warn.credit.limitC - warn.credit.usedC) * 0.5));
  expect(warn.credit.note).toContain('收紧一半');
  expect(ev(g, `_lstCreditHtml(capFounderBank())`)).toContain('质押预警 · 授信收紧一半');
  // 跌破平仓线 1.3：可用额冻结为零
  ev(g, `var L2 = capState().listed, b2 = L2.bars[L2.bars.length - 1];
    L2.pledge.loanC = Math.round(L2.pledge.shares * b2.c / 1.2);`);
  const liq = J(g, 'capFounderBank()');
  expect(liq.pledgeRisk.level).toBe('liquid');
  expect(liq.credit.creditLineC).toBe(0);
  expect(liq.credit.note).toContain('冻结为零');
  expect(ev(g, `_lstCreditHtml(capFounderBank())`)).toContain('质押平仓风险 · 授信冻结');
});
