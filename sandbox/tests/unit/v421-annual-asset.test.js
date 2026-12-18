/* v4.21 审计修复：资产文案/名段/编号表 + 年化口径（hq/founder）。
 * 年化规矩：月账真净利优先、按实记天数折年；门店账面结余未扣
 * 人工等必须明说；昨日一天按 365 天折；推算段与实收段分开标。 */
import { test, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { createGame, ev } from './harness.js';

const read = p => readFileSync(new URL('../../' + p, import.meta.url), 'utf8');
const norm = s => s.replace(/[\s*]/g, '');
function segment(src, start, end) {
  const i = src.indexOf(start);
  expect(i, start).toBeGreaterThanOrEqual(0);
  const j = src.indexOf(end, i);
  expect(j, end).toBeGreaterThan(i);
  return src.slice(i, j);
}

/* ---------- A1/A2/A3 资产 ---------- */
test('A1 asset420 批次文案：前二十五批902味，不再写前二十六批902味', () => {
  const s = norm(read('asset420.js'));
  expect(s).not.toContain('前二十六批九百零二味');
  expect(s.split('前二十五批九百零二味').length - 1).toBeGreaterThanOrEqual(3);
});

test('A2 slug 名段表补齐：418补416，419补416/418，420补416/418/419', () => {
  const slug418 = segment(read('asset418.js'), 'var slugByName', '].forEach');
  expect(slug418).toContain('ASSET416_SAMPLE');
  const slug419 = segment(read('asset419.js'), 'var slugByName', '].forEach');
  expect(slug419).toContain('ASSET416_SAMPLE');
  expect(slug419).toContain('ASSET418_SAMPLE');
  const slug420 = segment(read('asset420.js'), 'var slugByName', '].forEach');
  expect(slug420).toContain('ASSET416_SAMPLE');
  expect(slug420).toContain('ASSET418_SAMPLE');
  expect(slug420).toContain('ASSET419_SAMPLE');
});

test('A3 编号对齐表补416：419/420 不再从415跳到418', () => {
  for (const f of ['asset419.js', 'asset420.js']) {
    const seg = segment(read(f), 'var otherSamples', '];');
    expect(seg).toContain('ASSET416_SAMPLE');
    expect(seg.indexOf('ASSET416_SAMPLE'))
      .toBeLessThan(seg.indexOf('ASSET418_SAMPLE'));
  }
});

/* ---------- founder 年化 ---------- */
function loadFounder() {
  const ctx = { console };
  vm.createContext(ctx);
  vm.runInContext(read('founder/founder.js'), ctx);
  ctx.GAME = { state: { time: { day: 214 }, stores: { total: 68 } } };
  ctx.SIM = { cashHistory: [], lastSettle: null };
  ctx.BIZ = { storesX: [] };
  ctx.finLedgerMonths = () => [];
  return ctx;
}
const annual = ctx => ctx._fdrAnnualProfit();
const monthRows = (n, netYuan, days, source) => Array.from({ length: n }, (_, i) => ({
  ym: '2026-' + String(i + 1).padStart(2, '0'),
  netC: netYuan * 100, foodC: 100, days, source: source || 'journal',
}));

test('B4+B3 月账真净利优先于门店账面结余，6个月按实记天数折年', () => {
  const ctx = loadFounder();
  // 门店账面结余很大（未扣人工等），不得抢在真净利前面
  ctx.SIM.cashHistory = Array.from({ length: 60 }, (_, i) =>
    ({ day: 155 + i, rev: 600000, profit: 300000 }));
  const rows = monthRows(6, 1000000, 30); // 6月净利600万，实记180天
  ctx.finLedgerMonths = y => (y === 2026 ? rows : []);
  const r = annual(ctx);
  expect(r.profitYuan).toBe(Math.round(6000000 * 365 / 180));
  expect(r.source).toContain('6个月');
  expect(r.source).toContain('实记180天');
  expect(r.source).toContain('折算全年');
});

test('B4 月账含估算月要明说，估算行（无成本拆分）不冒充真净利', () => {
  const ctx = loadFounder();
  const rows = monthRows(6, 1000000, 30);
  rows[0] = { ...rows[0], source: 'estimate' };
  ctx.finLedgerMonths = y => (y === 2026 ? rows : []);
  expect(annual(ctx).source).toContain('估算');
  // 只有无成本拆分的估算行时不走真净利档
  const ctx2 = loadFounder();
  const est = monthRows(12, 5000000, 30, 'estimate')
    .map(r => ({ ...r, foodC: null }));
  ctx2.finLedgerMonths = y => (y === 2026 ? est : []);
  ctx2.SIM.lastSettle = { rev: 600000, profit: 10000 };
  expect(annual(ctx2).profitYuan).toBe(10000 * 365);
});

test('B3 无月账时账面结余明说未扣人工等、标实际天数，不称近一年', () => {
  const ctx = loadFounder();
  ctx.SIM.cashHistory = Array.from({ length: 30 }, (_, i) =>
    ({ day: 185 + i, rev: 600000, profit: 10000 }));
  const r = annual(ctx);
  expect(r.profitYuan).toBe(10000 * 365);
  expect(r.source).toContain('未扣人工');
  expect(r.source).toContain('30天');
  expect(r.source).not.toContain('近一年');
  // 缺日：30行隔日记、跨59天，分母按跨度不按行数
  const ctx2 = loadFounder();
  ctx2.SIM.cashHistory = Array.from({ length: 30 }, (_, i) =>
    ({ day: 156 + i * 2, rev: 600000, profit: 10000 }));
  expect(annual(ctx2).profitYuan).toBe(Math.round(300000 * 365 / 59));
});

test('B2 昨日一天利润按365天折，不当月利润乘12', () => {
  const ctx = loadFounder();
  ctx.SIM.lastSettle = { rev: 600000, profit: 10000 };
  const r = annual(ctx);
  expect(r.profitYuan).toBe(10000 * 365);
  expect(r.source).toContain('昨日');
  expect(r.source).toContain('未扣人工');
});

test('B5 营收估利润先用实收日均；无实收才用接管时推算并明说', () => {
  const ctx = loadFounder();
  ctx.SIM.cashHistory = Array.from({ length: 10 }, (_, i) =>
    ({ day: 205 + i, rev: 600000, profit: 300000 }));
  ctx.BIZ.storesX = Array.from({ length: 8 }, () => ({ revenue: 12148 }));
  const r = annual(ctx);
  expect(r.profitYuan).toBe(Math.round(600000 * 365 * 0.06));
  expect(r.source).toContain('实收');
  const ctx2 = loadFounder();
  ctx2.BIZ.storesX = Array.from({ length: 8 }, () => ({ revenue: 12148 }));
  const r2 = annual(ctx2);
  expect(r2.profitYuan).toBe(Math.round(12148 * 68 * 365 * 0.06));
  expect(r2.source).toContain('接管时');
  expect(r2.source).toContain('推算');
});

/* ---------- B1 hq 年化营收 ---------- */
test('B1 hq年化：近30天实收日均优先，推算段明说接管时推算', () => {
  const g = createGame();
  expect(typeof ev(g, 'hqAnnualRevInfo')).toBe('function');
  ev(g, `SIM = { cashHistory: Array.from({length:30},(_,i)=>({day:185+i,rev:600000,profit:1})), lastSettle: null };`);
  const real = JSON.parse(ev(g,
    `JSON.stringify(hqAnnualRevInfo(Array.from({length:8},()=>({revenue:12148})), 68))`));
  expect(real.annRevYi).toBe(2.19);
  expect(real.label).toContain('实收日均');
  ev(g, `SIM = { cashHistory: [], lastSettle: null };`);
  const seed = JSON.parse(ev(g,
    `JSON.stringify(hqAnnualRevInfo(Array.from({length:8},()=>({revenue:12148})), 68))`));
  expect(seed.annRevYi).toBe(3.02);
  expect(seed.label).toContain('接管时');
  expect(seed.label).toContain('推算');
  expect(seed.label).not.toContain('今日');
  ev(g, `SIM = { cashHistory: [], lastSettle: { rev: 600000, profit: 1 } };`);
  const yday = JSON.parse(ev(g,
    `JSON.stringify(hqAnnualRevInfo(Array.from({length:8},()=>({revenue:12148})), 68))`));
  expect(yday.annRevYi).toBe(2.19);
  expect(yday.label).toContain('昨日实收');
  expect(read('hq.js')).not.toContain('按今日折算');
});
