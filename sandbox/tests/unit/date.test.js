import { test, expect, beforeEach } from 'vitest';
import fc from 'fast-check';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createGame, ev } from './harness.js';

const SIM_SRC = fs.readFileSync(path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', 'sim.js'), 'utf8');

let g;
beforeEach(() => {
  g = createGame();
  runInContext(SIM_SRC, g, { filename: 'sim.js' });
});

test('锚点：第 214 天 = 2026-12-03 周四', () => {
  expect(ev(g, `fmtDate(214)`)).toBe('2026年12月3日');
  expect(ev(g, `gameDate(214).getFullYear()`)).toBe(2026);
  expect(ev(g, `gameDate(214).getMonth()`)).toBe(11);
  expect(ev(g, `gameDate(214).getDate()`)).toBe(3);
  expect(ev(g, `gameWeekday(214)`)).toBe(4);
  expect(ev(g, `GAME_ANCHOR_DAY`)).toBe(214);
});

test('＋1 天：第 215 天 = 2026-12-04 周五', () => {
  expect(ev(g, `fmtDate(215)`)).toBe('2026年12月4日');
  expect(ev(g, `gameWeekday(215)`)).toBe(5);
});

test('跨月：12-31 → 1-01', () => {
  expect(ev(g, `fmtDate(242)`)).toBe('2026年12月31日');
  expect(ev(g, `fmtDate(243)`)).toBe('2027年1月1日');
  expect(ev(g, `gameWeekday(242)`)).toBe(4);
  expect(ev(g, `gameWeekday(243)`)).toBe(5);
});

test('第 1 天 = 2026-05-04 周一', () => {
  expect(ev(g, `fmtDate(1)`)).toBe('2026年5月4日');
  expect(ev(g, `gameWeekday(1)`)).toBe(1);
});

test('短格式：12/3 与 1/1', () => {
  expect(ev(g, `fmtDateShort(214)`)).toBe('12/3');
  expect(ev(g, `fmtDateShort(243)`)).toBe('1/1');
  expect(ev(g, `fmtDateShort(1)`)).toBe('5/4');
});

test('SIM 与 store.js 走同一锚点', () => {
  expect(ev(g, `SIM.dateOf(214).getFullYear()`)).toBe(2026);
  expect(ev(g, `SIM.dateOf(214).getMonth()`)).toBe(11);
  expect(ev(g, `SIM.dateOf(214).getDate()`)).toBe(3);
  expect(ev(g, `SIM.weekdayOf(214)`)).toBe(4);
  expect(ev(g, `SIM.dateOf(1).getMonth()`)).toBe(4);
  expect(ev(g, `SIM.dateOf(1).getDate()`)).toBe(4);
  expect(ev(g, `SIM.weekdayOf(243)`)).toBe(5);
});

test('fast-check：任意天数换算与独立表达式一致，且相邻两天恰好差一天', () => {
  fc.assert(fc.property(
    fc.integer({ min: 1, max: 2000 }),
    (d) => {
      // 独立表达式：第 1 天 = 2026-05-04，日期 = 5 月 4 日 + (d-1) 天
      const ref = ev(g, `(() => { const r = new Date(2026, 4, 4 + (${d} - 1)); return [r.getFullYear(), r.getMonth(), r.getDate()]; })()`);
      const got = ev(g, `(() => { const r = gameDate(${d}); return [r.getFullYear(), r.getMonth(), r.getDate()]; })()`);
      if (JSON.stringify(ref) !== JSON.stringify(got)) return false;
      // fmtDate 与 gameDate 一致，且格式为“某年某月某日”
      const s = ev(g, `fmtDate(${d})`);
      if (!/^\d{4}年\d{1,2}月\d{1,2}日$/.test(s)) return false;
      const wd = ev(g, `gameWeekday(${d})`);
      const wd2 = ev(g, `gameDate(${d}).getDay()`);
      if (wd !== wd2) return false;
      // 相邻两天：gameDate(d+1) 的年月日 = gameDate(d) + 1 天（按日历分量比较，避开夏令时）
      const next = ev(g, `(() => { const a = gameDate(${d}); const b = new Date(a.getFullYear(), a.getMonth(), a.getDate() + 1); const c = gameDate(${d} + 1); return [b.getFullYear(), b.getMonth(), b.getDate(), c.getFullYear(), c.getMonth(), c.getDate()]; })()`);
      return next[0] === next[3] && next[1] === next[4] && next[2] === next[5];
    }
  ));
});
