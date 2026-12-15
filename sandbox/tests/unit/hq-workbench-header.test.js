/* RUN-6（v1.8）：部门工作台页眉须显示本部门名，面包屑同步。
 * 两处定义都要覆盖：wb.js 的 deptWorkbench（拼版里生效的 16 项导航版）与
 * hq.js 的 deptWorkbench（旧版，sandbox 里仍保留）。副标题用部门使命（一句
 * 游戏世界里的话），不是功能清单。回总览时页眉复位为「行无疆总部 / 14 大中心」。
 * 跑法：cd sandbox && npx vitest run tests/unit/hq-workbench-header.test.js */
import { describe, it, expect } from 'vitest';
import { createContext, runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createGame, ev, put } from './harness.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');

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
/* $ 按选择器返回同一只假元素，才能读回写进去的标题/副标题/面包屑 */
function installDollar(g) {
  const reg = {};
  g.$ = (sel) => { if (!reg[sel]) reg[sel] = fakeEl(); return reg[sel]; };
  return reg;
}
function headerOf(reg) {
  return {
    title: reg['#sheetTitle'] ? reg['#sheetTitle'].textContent : '',
    sub: reg['#sheetSub'] ? reg['#sheetSub'].textContent : '',
    crumb: reg['#sheetCrumb'] ? reg['#sheetCrumb'].textContent : '',
  };
}

describe('RUN-6 工作台页眉（wb.js 版，拼版生效）', () => {
  it('14 个中心逐个进工作台：标题=部门名，面包屑=行无疆总部 › 部门名，副标题=部门使命', () => {
    const g = createGame();
    const reg = installDollar(g);
    put(g, 'portraitImg', () => '');
    ev(g, 'seedTalent()');
    const depts = ev(g, 'DEPTS');
    expect(depts.length).toBe(14);
    const B = fakeEl();
    put(g, '__B', B);
    for (const d of depts) {
      ev(g, `deptWorkbench(__B, DEPTS.find(x => x.id === '${d.id}'), 0)`);
      const h = headerOf(reg);
      expect(h.title).toBe(d.name);
      expect(h.crumb).toBe('行无疆总部 › ' + d.name);
      expect(h.sub).toBe(ev(g, `DEPT_MISSION['${d.id}']`));
      expect(h.sub).not.toContain('工作台');
      expect(h.sub).not.toContain('审批');
    }
    /* 回总览复位（setTabs 在 suite.js 里，harness 不加载，这里桩掉） */
    put(g, 'setTabs', () => {});
    ev(g, 'secHQ(__B, "总部总览")');
    const h0 = headerOf(reg);
    expect(h0.title).toBe('行无疆总部');
    expect(h0.sub).toBe('14 大中心');
    expect(h0.crumb).toBe('');
  });
  it('工作台内切 16 项导航，页眉仍是本部门名', () => {
    const g = createGame();
    const reg = installDollar(g);
    put(g, 'portraitImg', () => '');
    ev(g, 'seedTalent()');
    const B = fakeEl();
    put(g, '__B', B);
    for (const nav of [0, 3, 5, 15]) {
      ev(g, `deptWorkbench(__B, DEPTS.find(x => x.id === 'fin'), ${nav})`);
      expect(headerOf(reg).title).toBe('财务管理中心');
      expect(headerOf(reg).crumb).toBe('行无疆总部 › 财务管理中心');
    }
  });
});

describe('RUN-6 工作台页眉（hq.js 版，sandbox 旧版定义）', () => {
  it('14 个中心逐个进工作台：标题=部门名，面包屑同步；无 DEPT_MISSION 时副标题回落到负责人+编制', () => {
    /* 只加载 hq.js：DEPT_MISSION 在 wb.js 里，这里不存在，走回落分支 */
    const ctx = {
      console, gDay: 214, gMin: 630, toastMsg: () => {}, fmt: (n) => '¥' + Math.round(n),
      portraitImg: () => '', setTimeout: () => 0, clearTimeout: () => {},
      document: { getElementById: () => null, querySelector: () => null, querySelectorAll: () => [], addEventListener: () => {}, createElement: () => fakeEl() },
      window: {},
    };
    const reg = {};
    ctx.$ = (sel) => { if (!reg[sel]) reg[sel] = fakeEl(); return reg[sel]; };
    createContext(ctx);
    runInContext(fs.readFileSync(path.join(SB, 'hq.js'), 'utf8'), ctx, { filename: 'hq.js' });
    ctx.__B = fakeEl();
    const depts = runInContext('DEPTS', ctx);
    expect(depts.length).toBe(14);
    for (const d of depts) {
      runInContext(`deptWorkbench(__B, DEPTS.find(x => x.id === '${d.id}'), 0)`, ctx);
      const h = headerOf(reg);
      expect(h.title).toBe(d.name);
      expect(h.crumb).toBe('行无疆总部 › ' + d.name);
      expect(h.sub).toBe(d.lead + ' · 编制 ' + d.hc + ' 人');
    }
  });
});
