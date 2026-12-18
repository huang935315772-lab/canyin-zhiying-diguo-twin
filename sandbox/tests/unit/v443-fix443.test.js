/* v4.43 合理性清假数：部门工作台「部门设置」任免
 * 名单里第三个候选原是写死的「张伟（储备干部）」，
 * 十四个部门看都同一个人，名册里查无此人也能被任
 * 免成总监。真继任账就在 talent.js（succession 照
 * 已指定继任者、没有就照本部门名册能力/经验/绩效
 * 排），这页却一笔不读。改走 fix443LeadCandsLive：
 * 储备候选照继任账现算本部门真人，继任账不在场就
 * 照名册同口径排，名册里也没人就明说储备干部暂
 * 缺，不留写死的假人。fix443.js 独立一块，集成组
 * 在 wb.js wbSettings 摆任免名单时调用。 */
import { test, expect } from 'vitest';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createGame, ev } from './harness.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const SRC = fs.readFileSync(path.join(SB, 'fix443.js'), 'utf8');
function load(g) { runInContext(SRC, g, { filename: 'fix443.js' }); return g; }
const OLD = `['王建国', '李秀英', '张伟（储备干部）']`;
const candsOf = g => JSON.parse(ev(g,
  `JSON.stringify(fix443LeadCandsLive({ id: 'ops', name: '运营管理中心' }, ${OLD}))`));
const ROSTER = `EMP = [
  { id: 1, name: '王建国', dept: 'ops', pos: '运营总监', level: '总监', ability: 95, yrs: 12, perf: 96 },
  { id: 2, name: '李秀英', dept: 'ops', pos: '副总监', level: '副总监', ability: 93, yrs: 10, perf: 94 },
  { id: 3, name: '赵强', dept: 'ops', pos: '区域经理', level: '经理', ability: 80, yrs: 6, perf: 88 },
  { id: 4, name: '周敏', dept: 'ops', pos: '运营主管', level: '主管', ability: 70, yrs: 3, perf: 75 },
  { id: 5, name: '刘芳', dept: 'fin', pos: '财务经理', level: '经理', ability: 99, yrs: 15, perf: 99 }
];`;

test('照继任账现算：储备候选是本部门名册里排最前的人，不跨部门', () => {
  const g = load(createGame());
  ev(g, ROSTER);
  expect(candsOf(g)).toEqual(['王建国', '李秀英', '赵强']);
});

test('已指定继任者优先：照指定的人摆，不按名册重排', () => {
  const g = load(createGame());
  ev(g, ROSTER +
    `orgSuccView = () => ({ name: '周敏', pos: '运营主管', readiness: 72 });`);
  expect(candsOf(g)).toEqual(['王建国', '李秀英', '周敏']);
});

test('继任账不在场：照名册同口径排，仍是本部门真人', () => {
  const g = load(createGame());
  ev(g, ROSTER + 'succession = undefined;');
  expect(candsOf(g)).toEqual(['王建国', '李秀英', '赵强']);
});

test('名册里没人可储备：明说暂缺，不留写死的假人', () => {
  const g = load(createGame());
  ev(g, 'EMP = [];');
  expect(candsOf(g)).toEqual(['王建国', '李秀英', '储备干部暂缺']);
  const g2 = load(createGame());
  ev(g2, `EMP = [
    { id: 1, name: '王建国', dept: 'ops', pos: '运营总监', level: '总监', ability: 95, yrs: 12, perf: 96 },
    { id: 2, name: '李秀英', dept: 'ops', pos: '副总监', level: '副总监', ability: 93, yrs: 10, perf: 94 }
  ];`);
  expect(candsOf(g2)).toEqual(['王建国', '李秀英', '储备干部暂缺']);
});

test('继任人选与现任/副手重名：不重复摆，明说暂缺', () => {
  const g = load(createGame());
  ev(g, ROSTER +
    `orgSuccView = () => ({ name: '李秀英', pos: '副总监', readiness: 90 });`);
  expect(candsOf(g)).toEqual(['王建国', '李秀英', '储备干部暂缺']);
});

test('原名单与名册不动、认不出的名单与坏输入原样返回', () => {
  const g = load(createGame());
  ev(g, ROSTER + `var _old443 = ${OLD};
    fix443LeadCandsLive({ id: 'ops', name: '运营管理中心' }, _old443);`);
  expect(JSON.parse(ev(g, 'JSON.stringify(_old443)'))[2])
    .toBe('张伟（储备干部）');
  expect(JSON.parse(ev(g, 'JSON.stringify(EMP.map(e => e.name))')))
    .toEqual(['王建国', '李秀英', '赵强', '周敏', '刘芳']);
  expect(JSON.parse(ev(g,
    "JSON.stringify(fix443LeadCandsLive({ id: 'ops', name: '运营管理中心' }, " +
    "['王建国', '李秀英', '赵强']))")))
    .toEqual(['王建国', '李秀英', '赵强']);
  expect(ev(g, 'fix443LeadCandsLive(null, null)')).toBeNull();
  expect(ev(g, "JSON.stringify(fix443LeadCandsLive({ name: '运营管理中心' }, '坏名单'))"))
    .toBe('"坏名单"');
});
