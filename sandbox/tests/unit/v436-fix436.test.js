/* v4.36 合理性清假数：部门工作台「工作报告」三行
 * 写死开局话（部门周报第 30 周/已提交/上周五、月度
 * 经营报告 8 月/已提交/本月 5 日、专项报告草稿），
 * 日子过了也不动。改走 fix436ReportsLive：周报照每
 * 周五、月报照每月 5 日现算最近一期与应交日，交没
 * 交没台账明说暂缺，不冒充已提交。fix436.js 独立
 * 一块，集成组在 wb.js wbReports 摆报告表时调用。 */
import { test, expect } from 'vitest';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createGame, ev } from './harness.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const SRC = fs.readFileSync(path.join(SB, 'fix436.js'), 'utf8');
function load(g) { runInContext(SRC, g, { filename: 'fix436.js' }); return g; }
const REPS = `[['部门周报 · 第 30 周', '已提交', '上周五'], ` +
  `['月度经营报告 · 8 月', '已提交', '本月 5 日'], ` +
  `['专项报告 · 预算执行分析', '草稿', '—']]`;
const repsOf = g => JSON.parse(ev(g,
  `JSON.stringify(fix436ReportsLive({ id: 'ops' }, ${REPS}))`));
/* gDay 是钳位 setter（坏值钳到第 1 天），先写它再直
 * 写状态，坏值用例才真把日子账写坏。 */
const setDay = (g, day) => ev(g,
  `gDay = ${JSON.stringify(day)}; ` +
  `GAME.state.time.day = ${JSON.stringify(day)};`);

test('照今天现算最近一期：第 214 天（2026-12-03 周四）', () => {
  const g = load(createGame());
  setDay(g, 214);
  expect(repsOf(g)).toEqual([
    ['部门周报 · 第 48 周', '暂缺', '2026年11月27日应交'],
    ['月度经营报告 · 10 月', '暂缺', '2026年11月5日应交'],
    ['专项报告 · 预算执行分析', '暂缺', '暂缺'],
  ]);
});

test('周五当天与每月 5 日：当期就是今天应交那期', () => {
  const g = load(createGame());
  setDay(g, 215); /* 2026-12-04 周五 */
  expect(repsOf(g)[0]).toEqual(
    ['部门周报 · 第 49 周', '暂缺', '2026年12月4日应交']);
  expect(repsOf(g)[1]).toEqual(
    ['月度经营报告 · 10 月', '暂缺', '2026年11月5日应交']);
  setDay(g, 216); /* 2026-12-05 周六，月报应交日 */
  expect(repsOf(g)[1]).toEqual(
    ['月度经营报告 · 11 月', '暂缺', '2026年12月5日应交']);
});

test('跨年：2027-01-03 周日，周报第 1 周、月报还是 11 月那份', () => {
  const g = load(createGame());
  setDay(g, 245);
  expect(repsOf(g)[0]).toEqual(
    ['部门周报 · 第 1 周', '暂缺', '2027年1月1日应交']);
  expect(repsOf(g)[1]).toEqual(
    ['月度经营报告 · 11 月', '暂缺', '2026年12月5日应交']);
});

test('日子账读不到/读数坏了：明说暂缺，不留第 30 周与 8 月', () => {
  const g = load(createGame());
  setDay(g, null);
  expect(repsOf(g)).toEqual([
    ['部门周报', '暂缺', '暂缺'],
    ['月度经营报告', '暂缺', '暂缺'],
    ['专项报告 · 预算执行分析', '暂缺', '暂缺'],
  ]);
  const g2 = load(createGame());
  setDay(g2, -3);
  expect(repsOf(g2)[0]).toEqual(['部门周报', '暂缺', '暂缺']);
  const g3 = load(createGame());
  ev(g3, "gDay = '坏'; GAME.state.time.day = '坏';");
  expect(repsOf(g3)[1]).toEqual(['月度经营报告', '暂缺', '暂缺']);
});

test('原表不动、认不出的行与坏输入原样返回', () => {
  const g = load(createGame());
  setDay(g, 214);
  ev(g, `var _reps436 = ${REPS}; fix436ReportsLive({ id: 'ops' }, _reps436);`);
  expect(JSON.parse(ev(g, 'JSON.stringify(_reps436)'))).toEqual([
    ['部门周报 · 第 30 周', '已提交', '上周五'],
    ['月度经营报告 · 8 月', '已提交', '本月 5 日'],
    ['专项报告 · 预算执行分析', '草稿', '—'],
  ]);
  expect(JSON.parse(ev(g,
    "JSON.stringify(fix436ReportsLive(null, [['别的事', '照旧', '—']]))")))
    .toEqual([['别的事', '照旧', '—']]);
  expect(ev(g, 'fix436ReportsLive(null, null)')).toBeNull();
  expect(ev(g, "JSON.stringify(fix436ReportsLive({ id: 'ops' }, '坏表'))"))
    .toBe('"坏表"');
});
