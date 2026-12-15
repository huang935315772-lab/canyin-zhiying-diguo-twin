/* RUN-5（v1.8 财务口径组）：损益总览 / 成本中心唯一口径。
 * 改前写死表：营收 ¥286.4 万、成本 ¥273.2 万、表内净利润却写 ¥28.1 万
 * （286.4 − 273.2 = 13.2，差 ¥14.9 万）。改后同一组数进总账拼月，
 * finMonthPL 重算净利润 ¥13.2 万，逐分勾稽。
 * 跑法：cd sandbox && npx vitest run tests/unit/run58-pl.test.js */
import { test, expect, beforeEach } from 'vitest';
import fc from 'fast-check';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createGame, ev, put } from './harness.js';

const DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const SUITE_SRC = fs.readFileSync(path.join(DIR, 'suite.js'), 'utf8');

/* 当月 2026-12（day 212–213）：把 RUN-5 旧表的同一组数铺进总账
 * （分）：营收 286400000，食材 94500000，人力 68700000，房租 37200000，
 * 水电 25800000，税费 6900000，其他运营 40100000（旧表营销 17.2 +
 * 平台 14.3 + 折旧 8.6 = 40.1 万，无独立科目，归其他运营）。 */
function setupOldNumbers() {
  const ctx = createGame();
  put(ctx, 'SIM', null);
  ev(ctx, `
    SIM = {
      day: 214, today: { rev: 0 }, lastSettle: null,
      _taxYm: function (day) { var dt = gameDate(day); var m = dt.getMonth() + 1; return { y: dt.getFullYear(), m: m, q: Math.ceil(m / 3), ym: dt.getFullYear() + '-' + String(m).padStart(2, '0') }; },
      cashHistory: [],
    };
    GAME.state.money.openingC = 26570000;
    GAME.state.money.journal = [];
    GAME.state.money.journalDaily = {
      212: { inC: 150000000, outC: 100000000, byAcct: { rev_store: 150000000, food: -50000000, labor: -35000000, rent: -20000000, util: -15000000, misc: -20000000 } },
      213: { inC: 136400000, outC: 100000000, byAcct: { rev_store: 136400000, food: -44500000, labor: -33700000, rent: -17200000, util: -10800000, misc: -20100000, tax: -6900000 } },
    };
    GAME.state.valuation = { finHistory: [], adjustments: [], paramSets: [], reports: [], compTx: [], openingBS: null };
  `);
  return ctx;
}

test('已知答案：RUN-5 旧数进总账，净利润 ¥13.2 万（不是表里写过的 ¥28.1 万）', () => {
  const ctx = setupOldNumbers();
  const pl = ev(ctx, `finMonthPL(2026, '2026-12')`);
  expect(pl).not.toBeNull();
  expect(pl.partial).toBe(false);
  expect(pl.revC).toBe(286400000);
  expect(pl.costC).toBe(273200000);
  expect(pl.netC).toBe(13200000); // 286.4 − 273.2 = 13.2 万
  expect(pl.rows.find(r => r.key === 'food').amtC).toBe(94500000);
  expect(pl.rows.find(r => r.key === 'labor').amtC).toBe(68700000);
  expect(pl.rows.find(r => r.key === 'rent').amtC).toBe(37200000);
  expect(pl.rows.find(r => r.key === 'util').amtC).toBe(25800000);
  expect(pl.rows.find(r => r.key === 'other').amtC).toBe(40100000);
  expect(pl.rows.find(r => r.key === 'tax').amtC).toBe(6900000);
  // 展示精度（0.1 万元）上恒等式同样成立
  const dp = ev(ctx, `finPLDisplay(finMonthPL(2026, '2026-12'))`);
  expect(dp.revU - dp.costU).toBe(dp.netU);
  expect(dp.netU).toBe(132); // 13.2 万 = 132 个 0.1 万
});

test('属性：任意总账月份，营收 − 各项成本 = 净利润（逐分）', () => {
  fc.assert(fc.property(
    fc.integer({ min: 0, max: 200000000 }),
    fc.integer({ min: 0, max: 80000000 }),
    fc.integer({ min: 0, max: 80000000 }),
    fc.integer({ min: 0, max: 50000000 }),
    fc.integer({ min: 0, max: 30000000 }),
    fc.integer({ min: 0, max: 50000000 }),
    fc.integer({ min: 0, max: 20000000 }),
    (rev, food, labor, rent, util, other, tax) => {
      const ctx = setupOldNumbers();
      ev(ctx, `GAME.state.money.journalDaily = {
        212: { inC: ${rev}, outC: 0, byAcct: { rev_store: ${rev}, food: ${-food}, labor: ${-labor}, rent: ${-rent}, util: ${-util}, misc: ${-other}, tax: ${-tax} } },
      };`);
      const pl = ev(ctx, `finMonthPL(2026, '2026-12')`);
      if (!pl) return false;
      return pl.netC === pl.revC - pl.costC
        && pl.costC === food + labor + rent + util + other + tax
        && pl.revC === rev;
    }), { numRuns: 60 });
});

test('估算月（只有营收/净利汇总）只列汇总数，不编成本行；无账目月返回 null', () => {
  const ctx = setupOldNumbers();
  ev(ctx, `
    GAME.state.money.journalDaily = {};
    SIM.cashHistory = [{ day: 182, rev: 90000, profit: 8000, cash: 200000 }];
  `);
  // day 182 属 2026-11；当月 2026-12 无账目
  expect(ev(ctx, `finMonthPL(2026, '2026-12')`)).toBeNull();
  const nov = ev(ctx, `finMonthPL(2026, '2026-11')`);
  expect(nov).not.toBeNull();
  expect(nov.partial).toBe(true);
  expect(nov.revC).toBe(9000000);
  expect(nov.netC).toBe(800000);
  expect(ev(ctx, `finPLDisplay(finMonthPL(2026, '2026-11')).rows`)).toEqual([]);
});

/* ---- suite.js 渲染（归档快照与线上页签同一口径） ---- */
function setupSuite() {
  const ctx = setupOldNumbers();
  runInContext(SUITE_SRC, ctx, { filename: 'suite.js' });
  ev(ctx, `fmtDate = function (d) { return '第' + d + ' 天'; };`);
  ev(ctx, `globalThis.__B = { innerHTML: '', querySelectorAll: function () { return []; } };`);
  return ctx;
}

test('损益总览渲染：同一组旧数显示净利润 13.2 万，全表不见 28.1 万', () => {
  const ctx = setupSuite();
  ev(ctx, `secAnalysis(globalThis.__B, '损益总览')`);
  const html = ev(ctx, `globalThis.__B.innerHTML`);
  expect(html).toContain('13.2');
  expect(html).not.toContain('28.1');
  expect(html).toContain('286.4'); // 营收仍是 286.4 万，变的是净利润：28.1 → 13.2
});

test('成本中心渲染：六行成本合计 273.2 万，与损益总览同一口径', () => {
  const ctx = setupSuite();
  ev(ctx, `secAnalysis(globalThis.__B, '成本中心')`);
  const html = ev(ctx, `globalThis.__B.innerHTML`);
  expect(html).toContain('273.2');
  expect(html).toContain('94.5'); // 食材 94.5 万是账目数，保留；变的是合计口径与写死行
  expect(html).not.toContain('20.0'); // 旧表税费其他写死 20.0 万（损益表同行只写 6.9 万）
  expect(html).not.toContain('猪肉涨价'); // 旧表编造的成因解说，随写死数一并删掉
});

test('无账目时损益总览与成本中心都不编数', () => {
  const ctx = setupSuite();
  ev(ctx, `GAME.state.money.journalDaily = {};`);
  ev(ctx, `secAnalysis(globalThis.__B, '损益总览')`);
  expect(ev(ctx, `globalThis.__B.innerHTML`)).toContain('本月账目还没产生');
  ev(ctx, `secAnalysis(globalThis.__B, '成本中心')`);
  expect(ev(ctx, `globalThis.__B.innerHTML`)).toContain('本月账目还没产生');
});
