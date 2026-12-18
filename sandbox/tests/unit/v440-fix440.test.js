/* v4.40 合理性清假数：部门工作台「会议管理」三行
 * 原是写死的开局话（部门周例会/全体编制人数/已归
 * 档、月度经营复盘、跨部门协调会），哪个部门看都
 * 一样，跟会议管理中心那本真账 XMEET 对不上。改走
 * fix440MeetingsLive：照会议账现算本部门参加的会，
 * 没账明说暂缺，不留写死的三行。fix440.js 独立一
 * 块，集成组在 wb.js wbMeetings 摆会议时调用。 */
import { test, expect } from 'vitest';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createGame, ev } from './harness.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const SRC = fs.readFileSync(path.join(SB, 'fix440.js'), 'utf8');
function load(g) { runInContext(SRC, g, { filename: 'fix440.js' }); return g; }
const OLD = `[['部门周例会', '每周一 10:00', '全体 46 人', ` +
  `'<span style="color:#7BC98F">已归档</span>', ''], ` +
  `['月度经营复盘', '每月 5 日', '管理层', ` +
  `'<span style="color:#F5C86B">待召开</span>', ''], ` +
  `['跨部门协调会', '本周三 14:00', '相关部门', ` +
  `'<span style="color:#F5C86B">待召开</span>', '']]`;
const rowsOf = g => JSON.parse(ev(g,
  `JSON.stringify(fix440MeetingsLive({ id: 'ops', name: '运营管理中心' }, ${OLD}))`));

test('照会议账现算：只摆本部门参加的会，待召开在前、纪要与决议照账', () => {
  const g = load(createGame());
  ev(g, `XMEET = [
    { name: '经营周例会', when: '每周一 10:00', depts: '运营 + 财务 + 人力', host: '王建国', st: '已归档', res: 2 },
    { name: '预算评审会', when: '2026-12-20 10:00', depts: '财务 + CEO 办公室', host: '刘芳', st: '待召开', res: 0 },
    { name: '食品安全专项会', when: '2026-12-19 14:00', depts: '质量安全 + 运营', host: '孙丽', st: '待召开', res: 0 },
    { name: '跨部门协调会', when: '本周三 14:00', depts: '运营 + 供应链 + 客服', host: '王建国', st: '待召开', res: 0 }
  ];`);
  expect(rowsOf(g)).toEqual([
    ['食品安全专项会', '2026-12-19 14:00', '质量安全 + 运营 · 主持 孙丽',
      '<span class="pill mid">待召开</span>', ''],
    ['跨部门协调会', '本周三 14:00', '运营 + 供应链 + 客服 · 主持 王建国',
      '<span class="pill mid">待召开</span>', ''],
    ['经营周例会', '每周一 10:00', '运营 + 财务 + 人力 · 主持 王建国',
      '<span style="color:#7BC98F">已归档 · 决议 2 项</span>', ''],
  ]);
});

test('简称对得上全名：客服、人力、CEO 办公室都认得本部门', () => {
  const g = load(createGame());
  ev(g, `XMEET = [
    { name: '跨部门协调会', when: '本周三 14:00', depts: '运营 + 供应链 + 客服', host: '王建国', st: '待召开', res: 0 },
    { name: '经营周例会', when: '每周一 10:00', depts: '运营 + 财务 + 人力', host: '王建国', st: '已归档', res: 2 },
    { name: '预算评审会', when: '2026-12-20 10:00', depts: '财务 + CEO 办公室', host: '刘芳', st: '待召开', res: 0 }
  ];`);
  const names = (id, name) => JSON.parse(ev(g,
    `JSON.stringify(fix440MeetingsLive({ id: '${id}', name: '${name}' }, ${OLD}).map(r => r[0]))`));
  expect(names('cs', '客户服务中心')).toEqual(['跨部门协调会']);
  expect(names('hr', '人力资源中心')).toEqual(['经营周例会']);
  expect(names('ceo', 'CEO 办公室')).toEqual(['预算评审会']);
  expect(names('fin', '财务管理中心')).toEqual(['预算评审会', '经营周例会']);
});

test('会议账不在场：明说暂缺，不留写死的三行', () => {
  const g = load(createGame());
  ev(g, 'XMEET = null;');
  expect(rowsOf(g)).toEqual([['本部门会议', '暂缺', '暂缺', '暂缺', '']]);
  const g2 = load(createGame());
  ev(g2, "XMEET = '坏账';");
  expect(rowsOf(g2)).toEqual([['本部门会议', '暂缺', '暂缺', '暂缺', '']]);
});

test('账在、眼下没有本部门参加的会：直说没有，不冒充暂缺', () => {
  const g = load(createGame());
  ev(g, `XMEET = [
    { name: '预算评审会', when: '2026-12-20 10:00', depts: '财务 + CEO 办公室', host: '刘芳', st: '待召开', res: 0 }
  ];`);
  expect(rowsOf(g)).toEqual([['眼下没有本部门参加的会', '—', '—', '—', '']]);
  const g2 = load(createGame());
  ev(g2, 'XMEET = [];');
  expect(rowsOf(g2)).toEqual([['眼下没有本部门参加的会', '—', '—', '—', '']]);
});

test('时间或主持读不到：那一格明说暂缺，会本身照摆', () => {
  const g = load(createGame());
  ev(g, `XMEET = [
    { name: '临时碰头会', when: '', depts: '运营', host: '', st: '', res: '坏' }
  ];`);
  expect(rowsOf(g)).toEqual([
    ['临时碰头会', '暂缺', '运营 · 主持 暂缺', '暂缺', ''],
  ]);
});

test('原表与会议账不动、认不出的行与坏输入原样返回', () => {
  const g = load(createGame());
  ev(g, `XMEET = [
      { name: '经营周例会', when: '每周一 10:00', depts: '运营 + 财务 + 人力', host: '王建国', st: '已归档', res: 2 }
    ]; var _old440 = ${OLD};
    fix440MeetingsLive({ id: 'ops', name: '运营管理中心' }, _old440);`);
  expect(JSON.parse(ev(g, 'JSON.stringify(_old440)'))).toEqual([
    ['部门周例会', '每周一 10:00', '全体 46 人',
      '<span style="color:#7BC98F">已归档</span>', ''],
    ['月度经营复盘', '每月 5 日', '管理层',
      '<span style="color:#F5C86B">待召开</span>', ''],
    ['跨部门协调会', '本周三 14:00', '相关部门',
      '<span style="color:#F5C86B">待召开</span>', ''],
  ]);
  expect(JSON.parse(ev(g, 'JSON.stringify(XMEET)'))).toEqual([
    { name: '经营周例会', when: '每周一 10:00',
      depts: '运营 + 财务 + 人力', host: '王建国', st: '已归档', res: 2 },
  ]);
  expect(JSON.parse(ev(g,
    "JSON.stringify(fix440MeetingsLive({ id: 'ops', name: '运营管理中心' }, " +
    "[['别的事', '明天', '谁', '—', '']]))")))
    .toEqual([['别的事', '明天', '谁', '—', '']]);
  expect(ev(g, 'fix440MeetingsLive(null, null)')).toBeNull();
  expect(ev(g, "JSON.stringify(fix440MeetingsLive({ name: '运营管理中心' }, '坏表'))"))
    .toBe('"坏表"');
});
