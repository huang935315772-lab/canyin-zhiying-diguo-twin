/* v3.17 因果联动：审批积压拖部门办事速度（talent.js）。
 * 待批 4 件以内寻常、开局每中心至多 4 件恒为 0；超出每
 * 多压 2 件慢 1 分、封顶 3 分；只经 orgEffMod 一处进
 * deptEffLive，不另扣钱不另扣来客。只读不建单不落键。 */
import { test, expect, beforeEach } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createGame, ev } from './harness.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const TALENT = fs.readFileSync(path.join(SB, 'talent.js'), 'utf8');
let g;
beforeEach(() => { g = createGame(); });

test('开局零变化：种子审批下每中心积压拖累恒为 0，效率与清掉审批一致', () => {
  ev(g, 'seedAppr()');
  const counts = ev(g, 'DEPTS.map(d => apprDragView(d).pending)');
  expect(Math.max(...counts)).toBeLessThanOrEqual(4);
  expect(ev(g, 'DEPTS.every(d => apprDragMod(d) === 0 && apprDragView(d).text === "")')).toBe(true);
  const effSeeded = ev(g, 'DEPTS.map(d => deptEffLive(d))');
  ev(g, 'APPR = []');
  expect(ev(g, 'DEPTS.map(d => deptEffLive(d))')).toEqual(effSeeded);
});

test('超出免费额度才拖：每多压 2 件慢 1 分，封顶 3 分，单调不增', () => {
  ev(g, 'seedAppr()');
  const name = ev(g, 'DEPTS[1].name');
  const dragAt = extra => {
    ev(g, `APPR = APPR.filter(a => a.dept !== ${JSON.stringify(name)})`);
    for (let i = 0; i < extra; i++)
      ev(g, `APPR.push({ status: '待审批', dept: ${JSON.stringify(name)} })`);
    return ev(g, 'apprDragMod(DEPTS[1])');
  };
  expect(dragAt(0)).toBe(0);
  expect(dragAt(4)).toBe(0);
  expect(dragAt(5)).toBe(-1);
  expect(dragAt(6)).toBe(-1);
  expect(dragAt(7)).toBe(-2);
  expect(dragAt(9)).toBe(-3);
  expect(dragAt(40)).toBe(-3);
  // 只拖本中心，不串到别家；已批的不算压着
  expect(ev(g, 'apprDragMod(DEPTS[2])')).toBe(0);
  ev(g, `APPR.forEach(a => { a.status = '已批准'; })`);
  expect(ev(g, 'apprDragMod(DEPTS[1])')).toBe(0);
});

test('单一出口：只经 orgEffMod 进效率，提醒文案只说桌上压着的事', () => {
  ev(g, 'seedAppr(); seedTalent()');
  const name = ev(g, 'DEPTS[1].name');
  const eff0 = ev(g, 'deptEffLive(DEPTS[1])');
  for (let i = 0; i < 6; i++)
    ev(g, `APPR.push({ status: '待审批', dept: ${JSON.stringify(name)} })`);
  const view = ev(g, 'apprDragView(DEPTS[1])');
  expect(view.drag).toBeLessThan(0);
  expect(ev(g, 'deptEffLive(DEPTS[1])')).toBe(eff0 + view.drag);
  expect(view.text).toContain('件待批的事');
  expect(view.text).toContain('等签字');
  expect(view.text).not.toMatch(/状态机|引擎|模型口径|系数|因子|模块|接口/);
  expect(view.text).not.toMatch(/第\s*\d+\s*天/);
  // 源码对账：apprDragMod 只被 orgEffMod 调用一次，deptEffLive 公式未加新项
  expect(TALENT.match(/const drag = apprDragMod\(d\);/g).length).toBe(1);
  expect(TALENT).toContain('return mod + drag;');
  const effFn = TALENT.slice(TALENT.indexOf('function deptEffLive'),
    TALENT.indexOf('/* v2.73'));
  expect(effFn).not.toContain('apprDrag');
  expect(effFn.match(/orgMod/g).length).toBeGreaterThanOrEqual(1);
});

test('只读不建单：审批还没打开、坏数据时恒为 0 且不落键', () => {
  expect(ev(g, 'APPR == null || (Array.isArray(APPR) && APPR.length === 0)')).toBe(true);
  expect(ev(g, 'apprDragMod(DEPTS[0])')).toBe(0);
  expect(ev(g, 'APPR == null || (Array.isArray(APPR) && APPR.length === 0)')).toBe(true);
  expect(ev(g, 'apprDragMod(null)')).toBe(0);
  expect(ev(g, 'apprDragView({}).drag')).toBe(0);
  ev(g, "APPR = [null, 42, { status: '待审批' }, { status: '待审批', dept: 7 }]");
  expect(ev(g, 'apprDragMod(DEPTS[0])')).toBe(0);
});
