/* v2.15 工作台深链：curDept null 修复 + 用例 1 真实渲染 ceohub。
 * 用例 1 取代 v214 用例 1 的抄件写法（v214 文件不动，是 v2.14 的记录）：
 * 本文件调 shipped 的 renderMod(el, DEPTS ceo, DEPTS[0].mods[0]) 真实渲染 ceohub，
 * FakeEl 解析 <tr data-ceo-dp> 成行对象，click() 触发真实绑定的处理器。
 * secHQ:131 的旧称现为 :130（v2.14 删行后移位，见 v215-scope.md §1.2）。
 *
 * twin 忠实 openSheet 桩（本文件 freshGameTwin）：harness.js 不加载 suite.js，
 * 沙箱里 openSheet 本为 undefined（typeof 守卫跳过），走不到 twin 的清零路径；
 * 此桩按 twin.html:2359 的 DEF['hq']='总部总览' 语义，经真实 secHQ 清零 curDept，
 * 以复现真机行为。这是桩复现，真机路径由浏览器验证 tests/e2e/v215-verify.mjs 覆盖。
 * 跑法：cd sandbox && npx vitest run tests/unit/workbench-deeplink-v215.test.js */
import { describe, it, expect } from 'vitest';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createGame, ev, put } from './harness.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const DISH_UI_SRC = fs.readFileSync(path.join(SB, 'dish', 'dish-ui.js'), 'utf8');
const IMM_UI_SRC = fs.readFileSync(path.join(SB, 'immersion-ui.js'), 'utf8');
const HQ_SRC = fs.readFileSync(path.join(SB, 'hq.js'), 'utf8');
const IMMERSION_SRC = fs.readFileSync(path.join(SB, 'immersion.js'), 'utf8');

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
/* twin 忠实 openSheet：twin 的 DEF['hq']='总部总览'，openSheet('hq', …) 经
 * renderSection('hq','总部总览') 走到 secHQ 即无条件清零 curDept（v215-scope §1.3）。
 * setTabs / mountTable 按 v214 用例 6 的模式桩空。 */
function freshGameTwin() {
  const { g, reg, B } = freshGame();
  put(g, 'setTabs', () => {});
  put(g, 'mountTable', () => {});
  put(g, 'openSheet', (k) => { if (k === 'hq') ev(g, 'secHQ(__B, "总部总览")'); });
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

/* ---- mini-DOM（沿用 finreport-range.test.js 模式）：innerHTML setter 解析
 * <tr data-ceo-dp="…"> 成行对象；其余选择器返回 []（ceohub 分支还会绑
 * data-ceo-fl / data-ceo-sup / data-ceo-ok 等，本用例不需要它们）。 ---- */
class CeoRowEl {
  constructor(dpId) { this.dataset = { ceoDp: dpId }; this._handlers = {}; }
  addEventListener(t, fn) { (this._handlers[t] = this._handlers[t] || []).push(fn); }
  click() { (this._handlers.click || []).forEach(fn => fn.call(this)); }
}
class CeoHubEl {
  constructor() { this._html = ''; this._rows = []; }
  set innerHTML(v) {
    this._html = String(v);
    this._rows = [];
    const re = /<tr[^>]*data-ceo-dp="([^"]+)"[^>]*>/g; let m;
    while ((m = re.exec(this._html))) this._rows.push(new CeoRowEl(m[1]));
  }
  get innerHTML() { return this._html; }
  querySelectorAll(sel) { return sel === '[data-ceo-dp]' ? this._rows : []; }
  querySelector() { return null; }
  addEventListener() {}
}
function renderCeohub(g) {
  const el = new CeoHubEl();
  put(g, '__el', el);
  put(g, '__d', ev(g, `DEPTS.find(x => x.id === 'ceo')`));
  put(g, '__mod', ev(g, `DEPTS.find(x => x.id === 'ceo').mods[0]`)); // 用 DEPTS 数据，不硬编码标题
  ev(g, `renderMod(__el, __d, __mod)`); // 真实渲染 shipped ceohub 分支
  return el;
}

describe('v2.15 工作台深链（curDept null 修复 + 用例 1 真实渲染）', () => {
  it('1. S1 ceohub 部门行（真实渲染）：透视表 14 行，点行触发 shipped 处理器落到目标部门首模块', () => {
    const { g, reg } = freshGame();
    expect(ev(g, `DEPTS.find(x => x.id === 'ceo').mods[0].t`)).toBe('CEO 经营总览');
    const el = renderCeohub(g);
    const rows = el._rows;
    expect(rows.length).toBe(14); // 14 大中心各一行
    expect(rows.map(r => r.dataset.ceoDp).sort()).toEqual(
      ev(g, `DEPTS.map(x => x.id)`).sort());
    const opsRow = rows.find(r => r.dataset.ceoDp === 'ops');
    expect(opsRow).toBeDefined();
    opsRow.click(); // 触发 shipped 处理器（hq.js ceohub 分支 data-ceo-dp 绑定）
    expect(stateOf(g)).toEqual({ curDept: 'ops', wbNav: 0, wbMod: 0 });
    expect(titleOf(reg)).toBe('运营管理中心');
    expect(subOf(reg)).toBe('让每一家直营门店都稳定盈利、高效运转。');
    expect(crumbOf(reg)).toBe('行无疆总部 › 运营管理中心');
    const finRow = rows.find(r => r.dataset.ceoDp === 'fin');
    finRow.click();
    expect(stateOf(g)).toEqual({ curDept: 'fin', wbNav: 0, wbMod: 0 });
    expect(titleOf(reg)).toBe('财务管理中心');
    expect(subOf(reg)).toBe('守住现金流底线，让每一分钱都有账可查。');
    expect(crumbOf(reg)).toBe('行无疆总部 › 财务管理中心');
  });

  it('2. openWorkbenchMod 经 twin 忠实 openSheet：curDept 不再为 null（修前必红）', () => {
    const { g, reg } = freshGameTwin();
    expect(ev(g, `openWorkbenchMod('fin','tax')`)).toBe(true);
    expect(stateOf(g)).toEqual({ curDept: 'fin', wbNav: 0, wbMod: 3 });
    expect(titleOf(reg)).toBe('财务管理中心');
    expect(modBodyOf(reg)).toContain('税务筹划与申报');
  });

  it('3. openWorkbenchMod 菜品 / 选址两路：curDept 分别为 ops / exp', () => {
    const { g, reg } = freshGameTwin();
    expect(ev(g, `openWorkbenchMod('ops','dishes')`)).toBe(true);
    expect(stateOf(g)).toEqual({ curDept: 'ops', wbNav: 0, wbMod: 3 });
    expect(titleOf(reg)).toBe('运营管理中心');
    expect(ev(g, `openWorkbenchMod('exp','expops')`)).toBe(true);
    expect(stateOf(g)).toEqual({ curDept: 'exp', wbNav: 0, wbMod: 0 });
    expect(titleOf(reg)).toBe('拓展建设中心');
  });

  it('4. S5 沉浸财务跳经 twin 忠实 openSheet：immJumpTo(finance / bank-loan) 后 curDept 仍为 fin', () => {
    const { g, reg } = freshGameTwin();
    put(g, 'immSuppressPump', () => {});
    runInContext(IMM_UI_SRC, g, { filename: 'immersion-ui.js' });
    expect(ev(g, `immJumpTo('finance')`)).toBe(true);
    expect(stateOf(g)).toEqual({ curDept: 'fin', wbNav: 0, wbMod: 0 });
    expect(titleOf(reg)).toBe('财务管理中心');
    expect(crumbOf(reg)).toBe('行无疆总部 › 财务管理中心');
    expect(ev(g, `immJumpTo('bank-loan')`)).toBe(true);
    expect(stateOf(g)).toEqual({ curDept: 'fin', wbNav: 0, wbMod: 0 });
    expect(titleOf(reg)).toBe('财务管理中心');
  });

  it('5. dish 回落分支（openWorkbenchMod 不存在时）：直调 deptWorkbench 落菜品研发，不跌回总部总览', () => {
    const { g, reg } = freshGameTwin();
    runInContext(DISH_UI_SRC, g, { filename: 'dish/dish-ui.js' });
    ev(g, `openWorkbenchMod = undefined`); // 模拟回落环境：主路径不可用
    expect(ev(g, 'dishUIGoWorkbench()')).toBe(true);
    expect(stateOf(g)).toEqual({ curDept: 'ops', wbNav: 0, wbMod: 3 });
    expect(titleOf(reg)).toBe('运营管理中心');
    expect(modBodyOf(reg)).toContain('想个新菜');
    expect(modBodyOf(reg)).toContain('菜品库');
  });

  it('6. 复位回归：工作台状态下 secHQ(B, 总部总览) 清 curDept 并渲染总览', () => {
    const { g, reg, B } = freshGameTwin();
    expect(ev(g, `openWorkbenchMod('ops','dishes')`)).toBe(true);
    expect(stateOf(g).curDept).toBe('ops');
    ev(g, `secHQ(__B, '总部总览')`);
    expect(ev(g, 'curDept ? curDept.id : null')).toBe(null);
    expect(titleOf(reg)).toBe('行无疆总部');
    expect(subOf(reg)).toBe('14 大中心');
    expect(crumbOf(reg)).toBe('');
    expect(B.innerHTML).toContain('deptTbl');
  });

  it('7. 工作台内重入刷新：secHQ(B, 非具名页签) 在 curDept 已设时留在工作台，不踢回总览', () => {
    const { g, reg } = freshGameTwin();
    expect(ev(g, `openWorkbenchMod('fin','tax')`)).toBe(true);
    expect(stateOf(g).curDept).toBe('fin');
    ev(g, `secHQ(__B, '')`); // 经 secHQ :134 的 if (curDept) 分支重渲染（curDept 为 null 时会跌回总览）
    expect(ev(g, 'curDept ? curDept.id : null')).toBe('fin');
    expect(titleOf(reg)).toBe('财务管理中心');
  });

  it('8. 非法输入零回归（twin 忠实 openSheet 下）：返回 false，且 curDept / wbNav / wbMod 保持调用前的值', () => {
    const { g } = freshGameTwin();
    expect(ev(g, `openWorkbenchMod('ops','dishes')`)).toBe(true);
    const before = stateOf(g);
    expect(before).toEqual({ curDept: 'ops', wbNav: 0, wbMod: 3 });
    expect(ev(g, `openWorkbenchMod('nope','tax')`)).toBe(false);
    expect(ev(g, `openWorkbenchMod('fin','nope')`)).toBe(false);
    expect(ev(g, `openWorkbenchMod('ops','tax')`)).toBe(false);
    expect(stateOf(g)).toEqual(before);
  });

  it('9. S5 文案与 CEO 标题（源码静态断言）：hint/note 写实落点、旧句清零、旧标题清零', () => {
    expect(IMMERSION_SRC).toContain('去财务管理中心，银行贷款在「银行与融资」里谈，年利率 3.85%');
    expect(IMMERSION_SRC).toContain('去财务管理中心，银行贷款在「银行与融资」里谈，经营贷年利率 3.85%');
    expect(IMMERSION_SRC).not.toContain('去银行贷款页');
    expect(HQ_SRC).not.toContain('CEO 经营指挥中枢');
    expect(HQ_SRC).toContain(`mods: [{ t: 'CEO 经营总览', sp: 'ceohub' }`);
  });
});
