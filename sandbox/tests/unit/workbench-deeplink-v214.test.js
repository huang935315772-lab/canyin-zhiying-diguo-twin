/* v2.14 工作台深链修复：6 处调用点不再经 renderSection('hq','总部总览') 被 secHQ:131 清零。
 * 分两路：有目标 sp 的 S2/S3/S4 走 openWorkbenchMod(deptId, sp)；
 * 无目标 sp 的 S1/S5 直调 deptWorkbench(B, d, 0)（openWorkbenchMod 遇缺失 sp 返回 false，
 * 不扩展其签名，见 v214-scope.md §4.4）。
 * S6（twin 壳待办「报税」）无 sandbox 事实源，不在本文件覆盖，只走浏览器实测。
 * S4 须加载 dish-ui.js：此时 renderMod 的 dishes 分支走 dishWorkbenchHome（真实菜品研发
 * 首页，「想个新菜」/「菜品库」），而非未加载时的回落标题「菜品研发」——故用例 4 断言
 * 真实首页标记；wbNav 0 / wbMod 3 / 标题「运营管理中心」与 v213 用例 2 同款。
 * S5 须桩逻辑层 immSuppressPump（immersion.js 的函数，单元沙箱不加载该文件）。
 * 跑法：cd sandbox && npx vitest run tests/unit/workbench-deeplink-v214.test.js */
import { describe, it, expect } from 'vitest';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createGame, ev, put } from './harness.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const DISH_UI_SRC = fs.readFileSync(path.join(SB, 'dish', 'dish-ui.js'), 'utf8');
const IMM_UI_SRC = fs.readFileSync(path.join(SB, 'immersion-ui.js'), 'utf8');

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
function subOf(reg) { return reg['#sheetSub'] ? reg['#sheetSub'].textContent : ''; }
function crumbOf(reg) { return reg['#sheetCrumb'] ? reg['#sheetCrumb'].textContent : ''; }
function modBodyOf(reg) { return reg['#modBody'] ? reg['#modBody'].innerHTML : ''; }

describe('v2.14 工作台深链（ceohub 深链修复 + legacyDeptApprCount 清理）', () => {
  it('1. S1 ceohub 部门行：直调 deptWorkbench，落到目标部门首模块，curDept 不被清零', () => {
    const { g, reg } = freshGame();
    /* 复现 hq.js ceohub 部门行处理器新逻辑（curDept 先设 + 直调，不经 renderSection） */
    ev(g, `var _t1 = deptById('ops'); curDept = _t1; var _B1 = (typeof $ === 'function') ? $('#sheetBody') : null; if (_B1 && typeof deptWorkbench === 'function') deptWorkbench(_B1, _t1, 0);`);
    expect(stateOf(g)).toEqual({ curDept: 'ops', wbNav: 0, wbMod: 0 });
    expect(titleOf(reg)).toBe('运营管理中心');
    expect(subOf(reg)).toBe('让每一家直营门店都稳定盈利、高效运转。');
    expect(crumbOf(reg)).toBe('行无疆总部 › 运营管理中心');
    ev(g, `var _t2 = deptById('fin'); curDept = _t2; var _B2 = (typeof $ === 'function') ? $('#sheetBody') : null; if (_B2 && typeof deptWorkbench === 'function') deptWorkbench(_B2, _t2, 0);`);
    expect(stateOf(g)).toEqual({ curDept: 'fin', wbNav: 0, wbMod: 0 });
    expect(titleOf(reg)).toBe('财务管理中心');
    expect(subOf(reg)).toBe('守住现金流底线，让每一分钱都有账可查。');
    expect(crumbOf(reg)).toBe('行无疆总部 › 财务管理中心');
  });

  it('2. S2 税务红线：openWorkbenchMod(fin, tax) 落到 wbMod 4 税务筹划与申报（v3.07 新增供应商付款审核后顺延）', () => {
    const { g, reg } = freshGame();
    expect(ev(g, `openWorkbenchMod('fin','tax')`)).toBe(true);
    const s = stateOf(g);
    expect(s.curDept).toBe('fin');
    expect(s.wbNav).toBe(0);
    expect(s.wbMod).toBe(4);
    expect(titleOf(reg)).toBe('财务管理中心');
    expect(modBodyOf(reg)).toContain('税务筹划与申报');
  });

  it('3. S3 去财务核发：openWorkbenchMod(fin, payroll) 落到 wbMod 5 薪酬与五险一金核发（v3.07 顺延）', () => {
    const { g, reg } = freshGame();
    expect(ev(g, `openWorkbenchMod('fin','payroll')`)).toBe(true);
    const s = stateOf(g);
    expect(s.curDept).toBe('fin');
    expect(s.wbNav).toBe(0);
    expect(s.wbMod).toBe(5);
    expect(titleOf(reg)).toBe('财务管理中心');
    expect(modBodyOf(reg)).toContain('薪酬与五险一金核发');
  });

  it('4. S4 菜品研发：dishUIGoWorkbench() 落到 wbMod 3 菜品研发首页，不落部门预算', () => {
    const { g, reg } = freshGame();
    runInContext(DISH_UI_SRC, g, { filename: 'dish/dish-ui.js' });
    expect(ev(g, 'dishUIGoWorkbench()')).toBe(true);
    const s = stateOf(g);
    expect(s.curDept).toBe('ops');
    expect(s.wbNav).toBe(0);
    expect(s.wbMod).toBe(3);
    expect(titleOf(reg)).toBe('运营管理中心');
    expect(modBodyOf(reg)).toContain('想个新菜');
    expect(modBodyOf(reg)).toContain('菜品库');
    expect(s.wbNav).not.toBe(3);
  });

  it('5. S5 沉浸财务跳：immJumpTo(finance / bank-loan) 落到财务管理中心首模块；appr 对照不受影响', () => {
    const { g, reg } = freshGame();
    put(g, 'immSuppressPump', () => {});
    runInContext(IMM_UI_SRC, g, { filename: 'immersion-ui.js' });
    expect(ev(g, `immJumpTo('finance')`)).toBe(true);
    expect(stateOf(g)).toEqual({ curDept: 'fin', wbNav: 0, wbMod: 0 });
    expect(titleOf(reg)).toBe('财务管理中心');
    expect(crumbOf(reg)).toBe('行无疆总部 › 财务管理中心');
    expect(ev(g, `immJumpTo('bank-loan')`)).toBe(true);
    expect(stateOf(g)).toEqual({ curDept: 'fin', wbNav: 0, wbMod: 0 });
    expect(titleOf(reg)).toBe('财务管理中心');
    /* 对照：appr 分支仍进审批中心路径，不设 curDept、不碰工作台 */
    const { g: g2 } = freshGame();
    put(g2, 'immSuppressPump', () => {});
    runInContext(IMM_UI_SRC, g2, { filename: 'immersion-ui.js' });
    expect(ev(g2, `immJumpTo('appr')`)).toBe(true);
    expect(ev(g2, 'curDept ? curDept.id : null')).toBe(null);
  });

  it('6. 复位回归：工作台状态下 secHQ(B, 总部总览) 清 curDept 并渲染总览；随后进审批中心正常', () => {
    const { g, reg, B } = freshGame();
    /* setTabs / mountTable 在 suite.js 与表格层，单元沙箱以空桩代替（只验清零与落点） */
    put(g, 'setTabs', () => {});
    put(g, 'mountTable', () => {});
    expect(ev(g, `openWorkbenchMod('ops','dishes')`)).toBe(true);
    expect(stateOf(g).curDept).toBe('ops');
    ev(g, `secHQ(__B, '总部总览')`);
    expect(ev(g, 'curDept ? curDept.id : null')).toBe(null);
    expect(titleOf(reg)).toBe('行无疆总部');
    expect(subOf(reg)).toBe('14 大中心');
    expect(crumbOf(reg)).toBe('');
    expect(B.innerHTML).toContain('deptTbl');
    ev(g, `secHQ(__B, '审批中心')`);
    expect(ev(g, 'curDept ? curDept.id : null')).toBe(null);
    expect(titleOf(reg)).toBe('行无疆总部');
  });

  it('7. 非法输入零回归（沿用 v213 用例 3）：返回 false，且 curDept / wbNav / wbMod 保持调用前的值', () => {
    const { g } = freshGame();
    expect(ev(g, `openWorkbenchMod('ops','dishes')`)).toBe(true);
    const before = stateOf(g);
    expect(before).toEqual({ curDept: 'ops', wbNav: 0, wbMod: 3 });
    expect(ev(g, `openWorkbenchMod('nope','tax')`)).toBe(false);
    expect(ev(g, `openWorkbenchMod('fin','nope')`)).toBe(false);
    expect(ev(g, `openWorkbenchMod('ops','tax')`)).toBe(false);
    expect(stateOf(g)).toEqual(before);
  });

  it('8. 旧调用点零回归（沿用 v213 用例 4–5）：不传第 4 参时 navIx 仍是导航序号；非法 sp 回落首模块', () => {
    const { g } = freshGame();
    ev(g, `deptWorkbench(__B, DEPTS.find(x => x.id === 'fin'), 3)`);
    expect(stateOf(g)).toEqual({ curDept: null, wbNav: 3, wbMod: 0 });
    ev(g, `deptWorkbench(__B, DEPTS.find(x => x.id === 'ops'), 0, '不存在的sp')`);
    expect(ev(g, 'wbMod')).toBe(0);
    expect(ev(g, `openWorkbenchMod('exp','expops')`)).toBe(true);
    expect(stateOf(g)).toEqual({ curDept: 'exp', wbNav: 0, wbMod: 0 });
    expect(ev(g, `openWorkbenchMod('ops','dishes')`)).toBe(true);
    expect(stateOf(g)).toEqual({ curDept: 'ops', wbNav: 0, wbMod: 3 });
  });

  it('9. 死函数清理：legacyDeptApprCount 已删除，sandbox 内无定义', () => {
    const { g } = freshGame();
    expect(ev(g, `typeof legacyDeptApprCount`)).toBe('undefined');
  });
});
