/* twin v3.75 · 总部分组第四步（找卡/只看有事要办）+ 横向溢出加固 */
import { test, expect } from 'vitest';
import { createContext, runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const HQ_SRC = fs.readFileSync(path.join(SB, 'hqsplit375.js'), 'utf8');
const UI_SRC = fs.readFileSync(path.join(SB, 'ui-deep-v375.js'), 'utf8');

function fakeEl(tag) {
  const el = { tagName: (tag || 'div').toUpperCase(), id: '', className: '',
    textContent: '', value: '', children: [], style: {}, attrs: {},
    listeners: {}, parentNode: null, dataset: {},
    appendChild(c) { c.parentNode = el; el.children.push(c); return c; },
    removeChild(c) {
      const i = el.children.indexOf(c);
      if (i >= 0) el.children.splice(i, 1);
      c.parentNode = null; return c;
    },
    setAttribute(k, v) { el.attrs[k] = v; },
    getAttribute(k) { return k in el.attrs ? el.attrs[k] : null; },
    addEventListener(t, fn) { (el.listeners[t] = el.listeners[t] || []).push(fn); },
    fire(t, ev) { (el.listeners[t] || []).slice().forEach(fn => fn(ev || {})); },
    querySelector(sel) {
      const walk = node => {
        for (const c of node.children) {
          if (sel[0] === '#' && c.id === sel.slice(1)) return c;
          const hit = walk(c); if (hit) return hit;
        }
        return null;
      };
      if (sel.includes('aria-pressed')) {
        return el.children.find(c =>
          c.getAttribute('data-hqsplit370-group') &&
          c.getAttribute('aria-pressed') === 'true') || null;
      }
      return walk(el);
    },
    querySelectorAll(sel) {
      if (sel.includes('data-hqsplit370-group')) {
        return el.children.filter(c => c.getAttribute('data-hqsplit370-group'));
      }
      return [];
    } };
  Object.defineProperty(el, 'firstChild', { get: () => el.children[0] || null });
  return el;
}
function card(id, title, text, display) {
  const c = fakeEl('div');
  c.id = id; c.dataset.title = title; c.textContent = text;
  if (display) c.style.display = display;
  c.querySelector = sel => sel === 'h4' ? { textContent: title } : null;
  return c;
}
function fakeHq() {
  const root = fakeEl('div');
  const bar = fakeEl('div'); bar.id = 'hqsplit370Bar';
  const btns = {};
  for (const g of ['all', 'ops', 'fin', 'reg']) {
    const b = fakeEl('button');
    b.setAttribute('data-hqsplit370-group', g);
    b.setAttribute('aria-pressed', g === 'all' ? 'true' : 'false');
    b.textContent = g; bar.appendChild(b); btns[g] = b;
  }
  const tax = card('tax363Box', '税务申报', '税务申报\n待处理 3 项申报');
  const supply = card('supply356Box', '采购库存', '采购库存\n库存充足');
  const dept = card('deptTblBox', '部门名单', '部门名单\n十四大中心');
  dept.querySelector = sel => sel === '#deptTbl' ? {} :
    (sel === 'h4' ? { textContent: '部门名单' } : null);
  const reg = card('reg364Box', '市场监管', '市场监管\n税务配合事项', 'none');
  const empty = fakeEl('div'); empty.id = 'ghost375Box';
  [bar, tax, supply, dept, reg, empty].forEach(c => root.appendChild(c));
  return { root, bar, btns, tax, supply, dept, reg };
}
function load(hq) {
  const head = fakeEl('head'), timers = [];
  const document = { head, createElement: t => fakeEl(t),
    getElementById: id => {
      if (hq && id === 'hqsplit370Bar') return hq.bar;
      return head.children.find(c => c.id === id) || null;
    },
    querySelector: () => null };
  const ctx = { console, document,
    setInterval: (fn, ms) => { timers.push([fn, ms]); return timers.length; },
    setTimeout: () => 1 };
  ctx.window = ctx; createContext(ctx);
  runInContext(HQ_SRC, ctx, { filename: 'hqsplit375.js' });
  runInContext(UI_SRC, ctx, { filename: 'ui-deep-v375.js' });
  return { ctx, head, timers, document };
}
const ev = (g, code) => runInContext(code, g.ctx);
const J = (g, code) => JSON.parse(JSON.stringify(ev(g, code)));
const toolsOf = hq => hq.bar.children.find(c => c.id === 'hqsplit375Tools');
const kid = (tools, id) => tools.children.find(c => c.id === id);

test('首行标记、自执行幂等、显式挂载同口、巡检各一个、样式被摘能补回', () => {
  expect(HQ_SRC.split('\n')[0]).toBe(
    '/* ================= 总部分组查看第四步（sandbox/hqsplit375.js）v3.75 =================');
  expect(UI_SRC.split('\n')[0]).toBe(
    '/* ================= 横向溢出与拉伸防护加固 v3.75（sandbox/ui-deep-v375.js） =================');
  const g = load(null);
  expect(g.head.children.filter(c => c.id === 'hqsplit375-style').length).toBe(1);
  expect(g.head.children.filter(c => c.id === 'v375-style').length).toBe(1);
  expect(ev(g, 'hqsplit375Mount()')).toBe(true);
  expect(ev(g, 'ui375Mount()')).toBe(true);
  expect(g.head.children.length).toBe(2);
  expect(g.timers.length).toBe(2);
  expect(g.timers.every(t => t[1] === 1500)).toBe(true);
  const style = g.head.children.find(c => c.id === 'v375-style');
  g.head.removeChild(style);
  expect(ev(g, 'v375Guard()')).toBe(true);
  expect(g.head.children.filter(c => c.id === 'v375-style').length).toBe(1);
});

test('有事要办只认要动手的话；找卡多词都要对得上', () => {
  const g = load(null);
  for (const t of ['待处理 3 项', '已逾期', '欠费未缴', '食材断供',
    '待审批', '整改中', '去处理']) {
    expect(ev(g, `hqsplit375HasTodo(${JSON.stringify(t)})`)).toBe(true);
  }
  for (const t of ['库存充足', '风险提示', '本月提醒', '', null]) {
    expect(ev(g, `hqsplit375HasTodo(${JSON.stringify(t)})`)).toBe(false);
  }
  expect(ev(g, "hqsplit375Match('税务申报','待处理','税务')")).toBe(true);
  expect(ev(g, "hqsplit375Match('税务申报','待处理','税务 待处理')")).toBe(true);
  expect(ev(g, "hqsplit375Match('税务申报','待处理','税务 库存')")).toBe(false);
  expect(ev(g, "hqsplit375Match('税务申报','待处理','')")).toBe(true);
  expect(ev(g, "hqsplit375Match('Tax','x','tax')")).toBe(true);
});

test('摆卡：只收这一摊对不上的，部门名单不收，别的摊只数对得上的', () => {
  const hq = fakeHq();
  const g = load(null);
  g.ctx.__root = hq.root;
  const r = J(g, "hqsplit375Apply(__root, '税务', false)");
  expect(r).toMatchObject({ total: 4, shown: 2, filteredOut: 1,
    tucked: 1, tuckedMatch: 1, todoCount: 1, active: true });
  expect(hq.tax.style.display).toBe('');
  expect(hq.supply.style.display).toBe('none');
  expect(hq.dept.style.display).toBeUndefined();
  expect(hq.reg.style.display).toBe('none');
  /* 收卡前已把原样记在分组条认的位置，换摊摆回不会误记成收起 */
  expect(hq.supply._hqsplit370Display).toBe('');
  const r2 = J(g, "hqsplit375Apply(__root, '', true)");
  expect(r2).toMatchObject({ shown: 2, filteredOut: 1, todoCount: 1 });
  const r3 = J(g, "hqsplit375Apply(__root, '', false)");
  expect(r3).toMatchObject({ shown: 3, filteredOut: 0, active: false });
  expect(hq.supply.style.display).toBe('');
  expect(hq.reg.style.display).toBe('none'); /* 别的摊的卡不碰 */
});

test('下面一行话说清摆着几张、收起几张、别的摊还有几张', () => {
  const g = load(null);
  const s = (r, q, t) => ev(g,
    `hqsplit375StatusText(${JSON.stringify(r)}, ${JSON.stringify(q)}, ${t})`);
  expect(s({ active: false }, '', false)).toContain('打个词找卡');
  expect(s({ active: true, shown: 2, filteredOut: 1, tuckedMatch: 1 },
    '税务', false)).toBe(
    '这一摊对得上「税务」的摆着 2 张，另外 1 张先收起来找。' +
    '别的摊里还有 1 张对得上，点上面「全部」再找就都摆出来。');
  expect(s({ active: true, shown: 0, filteredOut: 3, tuckedMatch: 0 },
    '', true)).toContain('没有有事要办的卡');
  expect(s({ active: true, shown: 3, filteredOut: 0, tuckedMatch: 0 },
    '库存', false)).toContain('都在眼前');
});

test('找卡行摆进分组条：打词收卡、只看有事要办、都摆回来', () => {
  const hq = fakeHq();
  load(hq);
  const tools = toolsOf(hq);
  expect(tools).toBeTruthy();
  expect(hq.root.children.length).toBe(6); /* 不另占一张卡的位置 */
  const input = kid(tools, 'hqsplit375Q');
  const todoBtn = kid(tools, 'hqsplit375Todo');
  const clearBtn = kid(tools, 'hqsplit375Clear');
  const status = kid(tools, 'hqsplit375Status');
  expect(todoBtn.textContent).toContain('只看有事要办的 · 1 张');
  expect(todoBtn.getAttribute('aria-pressed')).toBe('false');
  expect(clearBtn.style.display).toBe('none');
  expect(status.getAttribute('aria-live')).toBe('polite');
  input.value = '税务'; input.fire('input');
  expect(hq.supply.style.display).toBe('none');
  expect(hq.tax.style.display).toBe('');
  expect(status.textContent).toContain('别的摊里还有 1 张对得上');
  expect(clearBtn.style.display).toBe('');
  clearBtn.fire('click');
  expect(input.value).toBe('');
  expect(hq.supply.style.display).toBe('');
  todoBtn.fire('click');
  expect(todoBtn.getAttribute('aria-pressed')).toBe('true');
  expect(todoBtn.textContent).toContain('正在看');
  expect(hq.supply.style.display).toBe('none');
  expect(hq.dept.style.display).toBeUndefined();
  todoBtn.fire('click');
  expect(hq.supply.style.display).toBe('');
});

test('换一摊：条内重画冲掉找卡行后当场补回，找的词接着摆', () => {
  const hq = fakeHq();
  load(hq);
  const input = kid(toolsOf(hq), 'hqsplit375Q');
  input.value = '税务'; input.fire('input');
  /* 模拟分组条点「财务税务」：条内重画（找卡行被冲掉）、
   * 别摊卡收起、这一摊卡摆回原样，再冒泡到条上 */
  hq.bar.removeChild(toolsOf(hq));
  hq.btns.all.setAttribute('aria-pressed', 'false');
  hq.btns.fin.setAttribute('aria-pressed', 'true');
  hq.supply.style.display = 'none';
  hq.tax.style.display = hq.tax._hqsplit370Display || '';
  hq.bar.fire('click', { target: hq.btns.fin });
  const tools = toolsOf(hq);
  expect(tools).toBeTruthy();
  expect(kid(tools, 'hqsplit375Q').value).toBe('税务');
  expect(hq.tax.style.display).toBe('');
  expect(hq.supply.style.display).toBe('none');
  expect(kid(tools, 'hqsplit375Status').textContent)
    .toContain('别的摊里还有 1 张对得上');
});

test('重新打开总部页找卡从头开始；认不出分组条什么都不做', () => {
  const hq = fakeHq();
  const g = load(hq);
  const input = kid(toolsOf(hq), 'hqsplit375Q');
  input.value = '税务'; input.fire('input');
  expect(hq.supply.style.display).toBe('none');
  const hq2 = fakeHq();
  g.document.getElementById = id => id === 'hqsplit370Bar' ? hq2.bar :
    (g.head.children.find(c => c.id === id) || null);
  expect(ev(g, 'hqsplit375Guard()')).toBe(false); /* 样式在，只补找卡行 */
  expect(kid(toolsOf(hq2), 'hqsplit375Q').value).toBe('');
  expect(hq2.supply.style.display).not.toBe('none');
  const bare = load(null);
  expect(ev(bare, 'hqsplit375Guard()')).toBe(false);
});

test('横向加固：格子可收窄、长词断行、宽表卡内横滚、弹层钳视口', () => {
  const g = load(null);
  const css = ev(g, 'V375_CSS');
  for (const frag of [
    '#twin>*{min-width:0;min-height:0',
    '#top>*,#ticker>*{min-width:0',
    '#sheetBody>*{min-width:0;max-width:100%',
    '.miniCard>*,.bcard>*{min-width:0',
    'overflow-wrap:anywhere',
    '#sheetBody pre,#sheetBody code{white-space:pre-wrap',
    '#sheetBody .tblWrap,#cityPanel .tblWrap{max-width:100%',
    'overflow-x:auto;overflow-y:hidden;scrollbar-gutter:stable',
    '#sheetBody [id$="374Box"] table,#sheetBody [id$="375Box"] table{' +
      'display:block;max-width:100%;overflow-x:auto',
    '#sheetBody select,#cityPanel select{text-overflow:ellipsis}',
    '#hqsplit375Q{flex:1 1 180px;min-width:0;max-width:100%;min-height:44px',
    '.hqsplit375Btn{min-height:44px',
    '#hqsplit370Bar button{min-height:44px',
    '[role="dialog"]{max-width:calc(100dvw - 32px)',
    '#sheet{max-width:min(1120px,calc(100dvw - 32px))',
    'overflow-x:clip',
  ]) expect(css).toContain(frag);
  expect(css).not.toContain('width:100vw');
  expect(css).not.toContain('transform:scale');
  expect(css).not.toContain('white-space:nowrap');
});

test('1280 / 1440 / 1920 三档逐档钳制，大屏抽屉封顶不拉满', () => {
  const g = load(null);
  const css = ev(g, 'V375_CSS');
  expect(css).toContain('@media (min-width:961px) and (max-width:1280px)');
  expect(css).toContain('@media (min-width:1281px) and (max-width:1440px)');
  expect(css).toContain('@media (min-width:1441px) and (max-width:1920px)');
  expect(css).toContain('@media (min-width:1921px)');
  expect(css.split('grid-template-columns:minmax(0,1.35fr)').length - 1)
    .toBe(4);
  expect(css).toContain('#sheet{max-width:calc(100dvw - 24px)');
  expect(css).toContain('#sheet{max-width:min(1120px,calc(100dvw - 40px))');
  expect(css).toContain('#sheet{max-width:min(1120px,calc(100dvw - 48px))');
  expect(css).toContain('#sheet{max-width:min(1200px,calc(100dvw - 64px))');
});

test('纯显示不落存档，界面话只说游戏世界的事', () => {
  for (const src of [HQ_SRC, UI_SRC]) {
    expect(src).not.toContain('localStorage');
    expect(src).not.toContain('sessionStorage');
    expect(src).not.toContain('setItem');
    const visible = src.replace(/\/\*[\s\S]*?\*\//g, '');
    for (const banned of ['引擎', '模型', '状态机', 'LLM', '工作台',
      '皮肤', '口径', '架构', '挂载区', '巡检', '自执行']) {
      expect(visible).not.toContain(banned);
    }
  }
  const g = load(null);
  const hqCss = ev(g, 'V375HQ_CSS');
  expect(hqCss).toContain('#hqsplit375Q{flex:1 1 180px;min-width:0');
  expect(hqCss).toContain('min-height:44px');
  expect(hqCss).toContain('flex-wrap:wrap');
});
