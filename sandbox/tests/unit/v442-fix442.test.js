/* v4.42 合理性清假数：部门工作台「部门设置」里
 * 「部门间协作与工作交接」三行原是写死的开局话
 * （排在最前面的三个部门硬配月度数据对接/联合项
 * 目推进/制度会签，状态也是写死的进行中/待确
 * 认），哪个部门看都一样，跟会议管理中心那本真
 * 账 XMEET 对不上。改走 fix442CollabLive：照会议
 * 账现算跟本部门一起开过/待开会的协作部门、一起
 * 几场、最近一场叫什么、待召开还是已归档，没账
 * 明说暂缺，不留写死的三行。fix442.js 独立一块，
 * 集成组在 wb.js wbSettings 摆协作表时调用。 */
import { test, expect } from 'vitest';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createGame, ev } from './harness.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const SRC = fs.readFileSync(path.join(SB, 'fix442.js'), 'utf8');
function load(g) { runInContext(SRC, g, { filename: 'fix442.js' }); return g; }
const OLD = `[['CEO 办公室', '月度数据对接', ` +
  `'<span class="pill">进行中</span>'], ` +
  `['供应链中心', '联合项目推进', ` +
  `'<span class="pill mid">待确认</span>'], ` +
  `['品牌营销中心', '制度会签', ` +
  `'<span class="pill mid">待确认</span>']]`;
const rowsOf = g => JSON.parse(ev(g,
  `JSON.stringify(fix442CollabLive({ id: 'ops', name: '运营管理中心' }, ${OLD}))`));

test('照会议账现算：只摆跟本部门一起开会的部门，场数与状态照账', () => {
  const g = load(createGame());
  ev(g, `XMEET = [
    { name: '经营周例会', when: '每周一 10:00', depts: '运营 + 财务 + 人力', host: '王建国', st: '已归档', res: 2 },
    { name: '预算评审会', when: '2026-12-20 10:00', depts: '财务 + CEO 办公室', host: '刘芳', st: '待召开', res: 0 },
    { name: '食品安全专项会', when: '2026-12-19 14:00', depts: '质量安全 + 运营', host: '孙丽', st: '待召开', res: 0 },
    { name: '跨部门协调会', when: '本周三 14:00', depts: '运营 + 供应链 + 客服', host: '王建国', st: '待召开', res: 0 }
  ];`);
  expect(rowsOf(g)).toEqual([
    ['质量安全中心', '食品安全专项会 · 一起 1 场',
      '<span class="pill mid">待召开</span>'],
    ['供应链中心', '跨部门协调会 · 一起 1 场',
      '<span class="pill mid">待召开</span>'],
    ['客户服务中心', '跨部门协调会 · 一起 1 场',
      '<span class="pill mid">待召开</span>'],
    ['财务管理中心', '经营周例会 · 一起 1 场',
      '<span style="color:#7BC98F">已归档</span>'],
    ['人力资源中心', '经营周例会 · 一起 1 场',
      '<span style="color:#7BC98F">已归档</span>'],
  ]);
});

test('同一部门多场会并成一行：待召开的排前、场数照账加', () => {
  const g = load(createGame());
  ev(g, `XMEET = [
    { name: '经营周例会', when: '每周一 10:00', depts: '运营 + 财务', host: '王建国', st: '已归档', res: 2 },
    { name: '月度对账会', when: '2026-12-21 10:00', depts: '财务 + 运营', host: '刘芳', st: '待召开', res: 0 }
  ];`);
  expect(rowsOf(g)).toEqual([
    ['财务管理中心', '月度对账会 · 一起 2 场',
      '<span class="pill mid">待召开</span>'],
  ]);
});

test('会议账不在场：明说暂缺，不留写死的三行', () => {
  const g = load(createGame());
  ev(g, 'XMEET = null;');
  expect(rowsOf(g)).toEqual([['协作部门', '暂缺', '暂缺']]);
  const g2 = load(createGame());
  ev(g2, "XMEET = '坏账';");
  expect(rowsOf(g2)).toEqual([['协作部门', '暂缺', '暂缺']]);
});

test('账在、眼下没有跟本部门一起开会的部门：直说没有', () => {
  const g = load(createGame());
  ev(g, `XMEET = [
    { name: '预算评审会', when: '2026-12-20 10:00', depts: '财务 + CEO 办公室', host: '刘芳', st: '待召开', res: 0 },
    { name: '运营晨会', when: '每天 9:00', depts: '运营', host: '王建国', st: '待召开', res: 0 }
  ];`);
  expect(rowsOf(g)).toEqual([['眼下没有跟本部门一起开会的部门', '—', '—']]);
  const g2 = load(createGame());
  ev(g2, 'XMEET = [];');
  expect(rowsOf(g2)).toEqual([['眼下没有跟本部门一起开会的部门', '—', '—']]);
});

test('部门名单上对不上的写法：照会议账上的写法摆，不编全名', () => {
  const g = load(createGame());
  ev(g, `XMEET = [
    { name: '跨部门协调会', when: '本周三 14:00', depts: '运营 + 外聘顾问', host: '王建国', st: '待召开', res: 0 }
  ];`);
  expect(rowsOf(g)).toEqual([
    ['外聘顾问', '跨部门协调会 · 一起 1 场',
      '<span class="pill mid">待召开</span>'],
  ]);
});

test('原表与会议账不动、认不出的行与坏输入原样返回', () => {
  const g = load(createGame());
  ev(g, `XMEET = [
      { name: '经营周例会', when: '每周一 10:00', depts: '运营 + 财务', host: '王建国', st: '已归档', res: 2 }
    ]; var _old442 = ${OLD};
    fix442CollabLive({ id: 'ops', name: '运营管理中心' }, _old442);`);
  expect(JSON.parse(ev(g, 'JSON.stringify(_old442)'))[0][1])
    .toBe('月度数据对接');
  expect(JSON.parse(ev(g, 'JSON.stringify(XMEET)'))).toEqual([
    { name: '经营周例会', when: '每周一 10:00',
      depts: '运营 + 财务', host: '王建国', st: '已归档', res: 2 },
  ]);
  expect(JSON.parse(ev(g,
    "JSON.stringify(fix442CollabLive({ id: 'ops', name: '运营管理中心' }, " +
    "[['别的事', '明天', '—']]))")))
    .toEqual([['别的事', '明天', '—']]);
  expect(ev(g, 'fix442CollabLive(null, null)')).toBeNull();
  expect(ev(g, "JSON.stringify(fix442CollabLive({ name: '运营管理中心' }, '坏表'))"))
    .toBe('"坏表"');
});
