/* v4.38 合理性清假数：部门工作台「组织架构」岗位
 * 节点与岗位清单的在岗数原是 DEPT_POS 写死的开局
 * 数（p[2]），人招进来、调走都不动，还跟编制明细
 * 现算的在岗对不上。改走 fix438OrgPosLive：照花名
 * 册现数 posStaffed 现算，名册不在场明说暂缺，不
 * 留写死的开局在岗。fix438.js 独立一块，集成组在
 * wb.js wbOrg 摆岗位时调用。 */
import { test, expect } from 'vitest';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createGame, ev } from './harness.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const SRC = fs.readFileSync(path.join(SB, 'fix438.js'), 'utf8');
function load(g) { runInContext(SRC, g, { filename: 'fix438.js' }); return g; }
const POS = `[['运营总监', 1, 1, '¥22–30k'], ` +
  `['运营督导', 8, 7, '¥9–12k'], ['门店运营专员', 21, 20, '¥6–8k']]`;
const posOf = g => JSON.parse(ev(g,
  `JSON.stringify(fix438OrgPosLive({ id: 'ops' }, ${POS}))`));

test('照花名册现算在岗：招满的督导摆 8、不再是写死的 7', () => {
  const g = load(createGame());
  ev(g, `EMP = [
    { dept: 'ops', slot: '运营总监' },
    ${Array(8).fill("{ dept: 'ops', slot: '运营督导' }").join(',')},
    { dept: 'ops', slot: '门店运营专员' },
    { dept: 'ops', slot: '门店运营专员' },
    { dept: 'hr', slot: '运营督导' }
  ];`);
  expect(posOf(g)).toEqual([
    ['运营总监', 1, 1, '¥22–30k'],
    ['运营督导', 8, 8, '¥9–12k'],
    ['门店运营专员', 21, 2, '¥6–8k'],
  ]);
});

test('名册不在场/读数坏了：明说暂缺，不留写死的在岗数', () => {
  const g = load(createGame());
  ev(g, 'EMP = null;');
  expect(posOf(g).map(r => r[2])).toEqual(['暂缺', '暂缺', '暂缺']);
  const g2 = load(createGame());
  ev(g2, "EMP = []; posStaffed = function () { return '坏'; };");
  expect(posOf(g2).map(r => r[2])).toEqual(['暂缺', '暂缺', '暂缺']);
  const g3 = load(createGame());
  ev(g3, 'EMP = []; posStaffed = function () { throw new Error("x"); };');
  expect(posOf(g3).map(r => r[2])).toEqual(['暂缺', '暂缺', '暂缺']);
});

test('名册空着是真没人：摆 0，不冒充暂缺', () => {
  const g = load(createGame());
  ev(g, 'EMP = [];');
  expect(posOf(g).map(r => r[2])).toEqual([0, 0, 0]);
});

test('原表不动、认不出的行与坏输入原样返回', () => {
  const g = load(createGame());
  ev(g, `EMP = []; var _pos438 = ${POS}; ` +
    'fix438OrgPosLive({ id: "ops" }, _pos438);');
  expect(JSON.parse(ev(g, 'JSON.stringify(_pos438)'))).toEqual([
    ['运营总监', 1, 1, '¥22–30k'],
    ['运营督导', 8, 7, '¥9–12k'],
    ['门店运营专员', 21, 20, '¥6–8k'],
  ]);
  expect(JSON.parse(ev(g,
    "JSON.stringify(fix438OrgPosLive(null, [['别的事', 1, 1, '—']]))")))
    .toEqual([['别的事', 1, 1, '—']]);
  expect(ev(g, 'fix438OrgPosLive(null, null)')).toBeNull();
  expect(ev(g, "JSON.stringify(fix438OrgPosLive({ id: 'ops' }, '坏表'))"))
    .toBe('"坏表"');
});
