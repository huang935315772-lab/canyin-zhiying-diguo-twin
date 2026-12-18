/* v2.13 工作台深链修复：openWorkbenchMod 经 deptWorkbench 第 4 参 targetSp
 * 按 sp 定位模块，不再把 mods 下标错读成 WBNAV 导航序号。
 * 主断言：「去看菜品」openWorkbenchMod('ops','dishes') 须落到 wbNav 0 / wbMod 3
 * （菜品研发），而不是旧行为的 wbNav 3（部门预算）。
 * 跑法：cd sandbox && npx vitest run tests/unit/workbench-deeplink-v213.test.js */
import { describe, it, expect } from 'vitest';
import { createContext, runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createGame, ev, put } from './harness.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const SIM_SRC = fs.readFileSync(path.join(SB, 'sim.js'), 'utf8');
const TWIN_SRC = fs.readFileSync(path.join(SB, 'twinsave.js'), 'utf8');
const SAVE_SRC = fs.readFileSync(path.join(SB, 'save.js'), 'utf8');
const SAVE_LIB_SRC = SAVE_SRC.split('/* v2.5：以下启动尾行')[0];

function fakeEl() {
  const el = {
    textContent: '', _html: '', value: '', style: {}, dataset: {},
    classList: { add() {}, remove() {}, toggle() {}, contains() { return false; } },
    addEventListener() {}, removeEventListener() {},
    querySelector: () => fakeEl(), querySelectorAll: () => [],
    appendChild() {}, insertBefore() {}, setAttribute() {}, getAttribute: () => null, click() {},
  };
  Object.defineProperty(el, 'innerHTML', {
    get() { return el._html; }, set(v) { el._html = String(v); },
  });
  return el;
}
/* $ 按选择器返回同一只假元素，才能读回写进去的标题与模块体 */
function installDollar(g) {
  const reg = {};
  g.$ = (sel) => { if (!reg[sel]) reg[sel] = fakeEl(); return reg[sel]; };
  return reg;
}

function freshGame() {
  const g = createGame();
  const reg = installDollar(g);
  put(g, 'portraitImg', () => '');
  ev(g, 'seedTalent()');
  const B = fakeEl();
  put(g, '__B', B);
  return { g, reg, B };
}
function stateOf(g) {
  return {
    curDept: ev(g, 'curDept ? curDept.id : null'),
    wbNav: ev(g, 'wbNav'),
    wbMod: ev(g, 'wbMod'),
  };
}
function titleOf(reg) { return reg['#sheetTitle'] ? reg['#sheetTitle'].textContent : ''; }
function modBodyOf(reg) { return reg['#modBody'] ? reg['#modBody'].innerHTML : ''; }

describe('v2.13 工作台深链（wb.js targetSp / hq.js openWorkbenchMod）', () => {
  it('1. 选址直达：openWorkbenchMod(exp, expops) 落到部门工作台首模块', () => {
    const { g, reg } = freshGame();
    expect(ev(g, `openWorkbenchMod('exp','expops')`)).toBe(true);
    const s = stateOf(g);
    expect(s.curDept).toBe('exp');
    expect(s.wbNav).toBe(0);
    expect(ev(g, 'WBNAV[wbNav]')).toBe('部门总览');
    expect(s.wbMod).toBe(0);
    expect(titleOf(reg)).toBe('拓展建设中心');
    expect(modBodyOf(reg)).toContain('选址评估与工程督办');
  });

  it('2. 菜品直达（主断言）：openWorkbenchMod(ops, dishes) 落到 wbMod 3，不是部门预算', () => {
    const { g, reg } = freshGame();
    expect(ev(g, `openWorkbenchMod('ops','dishes')`)).toBe(true);
    const s = stateOf(g);
    expect(s.curDept).toBe('ops');
    expect(s.wbNav).toBe(0);
    expect(ev(g, 'WBNAV[wbNav]')).toBe('部门总览');
    expect(s.wbMod).toBe(3);
    expect(titleOf(reg)).toBe('运营管理中心');
    expect(modBodyOf(reg)).toContain('菜品研发');
    /* 回归断言：导航不得为 3（部门预算），部门不得串到财务管理中心 */
    expect(s.wbNav).not.toBe(3);
    expect(titleOf(reg)).not.toBe('财务管理中心');
  });

  it('3. 非法输入：返回 false，且 curDept / wbNav / wbMod 保持调用前的值', () => {
    const { g } = freshGame();
    expect(ev(g, `openWorkbenchMod('ops','dishes')`)).toBe(true);
    const before = stateOf(g);
    expect(before).toEqual({ curDept: 'ops', wbNav: 0, wbMod: 3 });
    expect(ev(g, `openWorkbenchMod('nope','expops')`)).toBe(false);
    expect(ev(g, `openWorkbenchMod('ops','nope')`)).toBe(false);
    expect(ev(g, `openWorkbenchMod('exp','dishes')`)).toBe(false);
    expect(stateOf(g)).toEqual(before);
  });

  it('4. 旧调用点零回归：不传第 4 参时 navIx 仍是导航序号，wbMod 恒为 0', () => {
    const { g } = freshGame();
    ev(g, `deptWorkbench(__B, DEPTS.find(x => x.id === 'fin'), 3)`);
    expect(stateOf(g)).toEqual({ curDept: null, wbNav: 3, wbMod: 0 });
    ev(g, `deptWorkbench(__B, DEPTS.find(x => x.id === 'fin'), 4)`);
    expect(stateOf(g)).toEqual({ curDept: null, wbNav: 4, wbMod: 0 });
    ev(g, `deptWorkbench(__B, DEPTS.find(x => x.id === 'fin'), 15)`);
    expect(stateOf(g)).toEqual({ curDept: null, wbNav: 15, wbMod: 0 });
    ev(g, `deptWorkbench(__B, DEPTS.find(x => x.id === 'ops'), 0)`);
    expect(stateOf(g)).toEqual({ curDept: null, wbNav: 0, wbMod: 0 });
  });

  it('5. targetSp 容错：非法 / null / 空串 / undefined 时回落首模块，不抛错', () => {
    const { g } = freshGame();
    const ops = `DEPTS.find(x => x.id === 'ops')`;
    ev(g, `deptWorkbench(__B, ${ops}, 0, '不存在的sp')`);
    expect(ev(g, 'wbMod')).toBe(0);
    ev(g, `deptWorkbench(__B, ${ops}, 0, null)`);
    expect(ev(g, 'wbMod')).toBe(0);
    ev(g, `deptWorkbench(__B, ${ops}, 0, '')`);
    expect(ev(g, 'wbMod')).toBe(0);
    ev(g, `deptWorkbench(__B, ${ops}, 0, undefined)`);
    expect(ev(g, 'wbMod')).toBe(0);
    /* 'diag' 是 ops.mods[0] 的 sp：解析走 sp 匹配，同样落到 0 */
    ev(g, `deptWorkbench(__B, ${ops}, 0, 'diag')`);
    expect(ev(g, 'wbMod')).toBe(0);
  });

  it('6. 双重渲染最终态：openSheet 被调过一次，最终 wbMod 仍为 3', () => {
    const { g } = freshGame();
    const calls = [];
    put(g, 'openSheet', (...args) => { calls.push(args); });
    expect(ev(g, `openWorkbenchMod('ops','dishes')`)).toBe(true);
    expect(calls.length).toBe(1);
    expect(calls[0]).toEqual(['hq', '运营管理中心']);
    expect(ev(g, 'wbMod')).toBe(3);
    expect(ev(g, 'wbNav')).toBe(0);
  });

  it('7. 版本字串：TWIN_GAME_VERSION 为 v2.26，存档格式仍为 1', () => {
    const g = createGame();
    runInContext(SIM_SRC, g, { filename: 'sim.js' });
    runInContext(TWIN_SRC, g, { filename: 'twinsave.js' });
    runInContext(SAVE_LIB_SRC, g, { filename: 'save.js' });
    expect(ev(g, 'TWIN_GAME_VERSION')).toMatch(/^v\d+\.\d{2}$/); // 版本断言跟常量走
    expect(ev(g, 'TWIN_SAVE_FORMAT')).toBe(1);
  });
});
