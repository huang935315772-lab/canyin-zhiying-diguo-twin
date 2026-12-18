/* v4.39 合理性清假数：部门工作台「任务管理」四行
 * 原是写死的开局话（完成 Q3 预算执行复盘 / 组织部
 * 门周例会 / 推进本部门重点事项还预先勾了完成 /
 * 更新部门制度文件），哪个部门看都一样，跟任务督
 * 办那本真账对不上。改走 fix439TasksLive：照任务账
 * XTASK 现算本部门的活，没账明说暂缺，不留写死的
 * 四行。fix439.js 独立一块，集成组在 wb.js wbTasks
 * 摆任务时调用。 */
import { test, expect } from 'vitest';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createGame, ev } from './harness.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const SRC = fs.readFileSync(path.join(SB, 'fix439.js'), 'utf8');
function load(g) { runInContext(SRC, g, { filename: 'fix439.js' }); return g; }
const OLD = `[['完成 Q3 预算执行复盘', '本周五', '王建国', false], ` +
  `['组织部门周例会', '周一 10:00', '李秀英', false], ` +
  `['推进本部门重点事项', '本月', '王建国', true], ` +
  `['更新部门制度文件', '本月底', '李秀英', false]]`;
const rowsOf = g => JSON.parse(ev(g,
  `JSON.stringify(fix439TasksLive({ id: 'ops', name: '运营管理中心' }, ${OLD}))`));
function setDay(g) {
  ev(g, 'gDay = 214; if (typeof GAME !== "undefined" && GAME && ' +
    'GAME.state && GAME.state.time) GAME.state.time.day = 214;');
}

test('照任务账现算：只摆本部门的活，未办完的在前、逾期的标清', () => {
  const g = load(createGame());
  setDay(g);
  ev(g, `XTASK = [
    { name: '别部门的活', dept: '供应链中心', owner: '王磊', due: 215, pr: 40 },
    { name: '完成 Q3 门店经营诊断复盘', dept: '运营管理中心', owner: '陈志强', due: 216, pr: 60 },
    { name: '北京1店整改复查', dept: '运营管理中心', owner: '李秀英', due: 213, pr: 70 },
    { name: '巡店排班表已发', dept: '运营管理中心', owner: '王建国', due: 210, pr: 100 },
    { name: '今天要交的表', dept: '运营管理中心', owner: '王建国', due: 214, pr: 0 }
  ];`);
  expect(rowsOf(g)).toEqual([
    ['北京1店整改复查', '已逾期 1 天 · 做到 70%', '李秀英', false],
    ['今天要交的表', '今天到期 · 做到 0%', '王建国', false],
    ['完成 Q3 门店经营诊断复盘', '还有 2 天 · 做到 60%', '陈志强', false],
    ['巡店排班表已发', '已办完', '王建国', true],
  ]);
});

test('任务账不在场：明说暂缺，不留写死的四行', () => {
  const g = load(createGame());
  setDay(g);
  ev(g, 'XTASK = null;');
  expect(rowsOf(g)).toEqual([['本部门任务', '暂缺', '暂缺', false]]);
  const g2 = load(createGame());
  setDay(g2);
  ev(g2, "XTASK = '坏账';");
  expect(rowsOf(g2)).toEqual([['本部门任务', '暂缺', '暂缺', false]]);
});

test('账在、眼下没派到本部门的活：直说没有，不冒充暂缺', () => {
  const g = load(createGame());
  setDay(g);
  ev(g, `XTASK = [
    { name: '别部门的活', dept: '供应链中心', owner: '王磊', due: 215, pr: 40 }
  ];`);
  expect(rowsOf(g)).toEqual([['眼下没派到本部门的活', '—', '—', false]]);
  const g2 = load(createGame());
  setDay(g2);
  ev(g2, 'XTASK = [];');
  expect(rowsOf(g2)).toEqual([['眼下没派到本部门的活', '—', '—', false]]);
});

test('日子或进度读不到：那一格明说暂缺，活本身照摆', () => {
  const g = load(createGame());
  setDay(g);
  ev(g, `XTASK = [
    { name: '没定期限的活', dept: '运营管理中心', owner: '', due: null, pr: '坏' }
  ];`);
  expect(rowsOf(g)).toEqual([['没定期限的活', '暂缺', '暂缺', false]]);
});

test('原表与任务账不动、认不出的行与坏输入原样返回', () => {
  const g = load(createGame());
  setDay(g);
  ev(g, `XTASK = [
      { name: '本部门的活', dept: '运营管理中心', owner: '王建国', due: 216, pr: 60 }
    ]; var _old439 = ${OLD};
    fix439TasksLive({ id: 'ops', name: '运营管理中心' }, _old439);`);
  expect(JSON.parse(ev(g, 'JSON.stringify(_old439)'))).toEqual([
    ['完成 Q3 预算执行复盘', '本周五', '王建国', false],
    ['组织部门周例会', '周一 10:00', '李秀英', false],
    ['推进本部门重点事项', '本月', '王建国', true],
    ['更新部门制度文件', '本月底', '李秀英', false],
  ]);
  expect(JSON.parse(ev(g, 'JSON.stringify(XTASK)'))).toEqual([
    { name: '本部门的活', dept: '运营管理中心', owner: '王建国', due: 216, pr: 60 },
  ]);
  expect(JSON.parse(ev(g,
    "JSON.stringify(fix439TasksLive({ name: '运营管理中心' }, " +
    "[['别的事', '明天', '谁', false]]))")))
    .toEqual([['别的事', '明天', '谁', false]]);
  expect(ev(g, 'fix439TasksLive(null, null)')).toBeNull();
  expect(ev(g, "JSON.stringify(fix439TasksLive({ name: '运营管理中心' }, '坏表'))"))
    .toBe('"坏表"');
});
