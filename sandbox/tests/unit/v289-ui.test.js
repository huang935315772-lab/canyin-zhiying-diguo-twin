/* v2.89 界面手感：账表十字对数格（immersion-ui.js）。
 * 钉住一行、只看一列、按一列排顺序三样一起用时，行与列
 * 交汇的那一格最亮、一圈金边，一眼落到要对的那个数上；
 * 放开钉子/恢复整表/恢复原序，金格跟着收起。纯样式层：
 * 不绑按键、不落存档键、不动字与数，减少动态下静止，
 * 既有六件套照常。 */
import { test, expect } from 'vitest';
import { createContext, runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const SRC = fs.readFileSync(
  path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', 'immersion-ui.js'), 'utf8');
const BLOCK = SRC.slice(SRC.indexOf('/* ---------- v2.89 界面手感'),
  SRC.indexOf('/* ---------- v2.88 界面手感'));
const ARCH_WORDS = /状态机|决策引擎|规则引擎|模型口径|内部模型|工作台皮肤|LLM|GOAP|模块|接口|数据库|缓存|渲染|组件|引擎|算法|系数|因子/;

function fakeEl(tag) {
  const el = {
    tagName: (tag || 'div').toUpperCase(), id: '', title: '',
    textContent: '', innerHTML: '', style: {}, children: [], parentNode: null,
    dataset: {}, attrs: {}, type: '', value: '', placeholder: '',
    disabled: false, colSpan: 1, offsetWidth: 0,
    _cls: new Set(), _listeners: {},
    appendChild(c) {
      if (c.parentNode) c.parentNode.removeChild(c);
      c.parentNode = el; el.children.push(c); return c;
    },
    insertBefore(c, ref) {
      if (c.parentNode) c.parentNode.removeChild(c);
      const i = el.children.indexOf(ref);
      c.parentNode = el;
      if (i < 0) el.children.push(c); else el.children.splice(i, 0, c);
      return c;
    },
    removeChild(c) { el.children = el.children.filter(x => x !== c); c.parentNode = null; return c; },
    remove() { if (el.parentNode) el.parentNode.removeChild(el); },
    click() { el.fire('click', { target: el }); },
    focus() {}, blur() {}, scrollIntoView() {},
    querySelector() { return null; },
    querySelectorAll() { return []; },
    addEventListener(type, fn) { (el._listeners[type] = el._listeners[type] || []).push(fn); },
    removeEventListener() {},
    setAttribute(k, v) { el.attrs[k] = v; },
    getAttribute(k) { return el.attrs[k] != null ? el.attrs[k] : null; },
    removeAttribute(k) { delete el.attrs[k]; },
    fire(type, e) { (el._listeners[type] || []).forEach(f => f(e || { target: el })); },
  };
  Object.defineProperty(el, 'firstChild', { get() { return el.children[0] || null; } });
  Object.defineProperty(el, 'className', {
    get() { return [...el._cls].join(' '); },
    set(v) { el._cls = new Set(String(v || '').split(/\s+/).filter(Boolean)); },
  });
  el.classList = {
    add(...cs) { cs.forEach(c => el._cls.add(c)); },
    remove(...cs) { cs.forEach(c => el._cls.delete(c)); },
    contains(c) { return el._cls.has(c); },
    toggle() {},
  };
  return el;
}

function load(setup, opts) {
  opts = opts || {};
  const head = fakeEl('head'), body = fakeEl('body'), rail = fakeEl('nav');
  rail.id = 'rail';
  body.appendChild(rail);
  const sheetBody = fakeEl('div'); sheetBody.id = 'sheetBody';
  body.appendChild(sheetBody);
  if (setup) setup(body);
  const walk = (root, out) => {
    (root.children || []).forEach(c => { out.push(c); walk(c, out); });
    return out;
  };
  const document = {
    readyState: 'complete', head, body, documentElement: fakeEl('html'),
    activeElement: null,
    createElement: t => fakeEl(t),
    getElementById: id => head.children.find(c => c.id === id)
      || walk(body, []).find(c => c.id === id) || null,
    querySelector: () => null,
    querySelectorAll: sel => {
      const all = walk(body, []);
      if (sel === 'input') return all.filter(c => c.tagName === 'INPUT');
      if (sel === 'table.pl') return all.filter(c => c.tagName === 'TABLE' && c._cls.has('pl'));
      return [];
    },
    contains(el) {
      let n = el;
      while (n) { if (n === body || n === head) return true; n = n.parentNode; }
      return false;
    },
    addEventListener() {},
    removeEventListener() {},
  };
  class FakeMO { observe() {} disconnect() {} }
  const ctx = {
    console, document, MutationObserver: FakeMO,
    setTimeout, clearTimeout, setInterval: () => 0, clearInterval: () => {},
    matchMedia: q => ({ matches: !!opts.reduced, media: q }),
    addEventListener() {}, removeEventListener() {},
  };
  ctx.window = ctx;
  createContext(ctx);
  runInContext(SRC, ctx, { filename: 'immersion-ui.js' });
  return { ctx, head, body, rail };
}
const ev = (g, code) => runInContext(code, g.ctx);

function makeTable(body, heads, rows) {
  const table = fakeEl('table');
  table.className = 'pl';
  const tbody = fakeEl('tbody');
  table.appendChild(tbody);
  const headRow = fakeEl('tr');
  const ths = heads.map(h => {
    const th = fakeEl('th');
    th.textContent = h;
    th.offsetWidth = 140;
    headRow.appendChild(th);
    return th;
  });
  tbody.appendChild(headRow);
  const trs = rows.map(cells => {
    const tr = fakeEl('tr');
    cells.forEach(c => {
      const td = fakeEl('td');
      td.textContent = c;
      tr.appendChild(td);
    });
    tbody.appendChild(tr);
    return tr;
  });
  body.appendChild(table);
  const pin = tr => tr.children[0].children.find(c => c._cls.has('ui-pin-btn')) || null;
  const eye = th => th.children.find(c => c._cls.has('ui-focus-eye')) || null;
  return { table, tbody, ths, trs, pin, eye };
}
const HEADS = ['门店', '昨日营收', '客流'];
const ROWS = [
  ['广州1店', '¥9,800', '320'],
  ['上海1店', '¥12,000', '410'],
  ['北京1店', '¥7,000', '260'],
];

test('新块在旧块之前、只装一次、不绑键不落键，样式静止', () => {
  const g = load(null, { reduced: true });
  expect(SRC.indexOf('v2.89 界面手感')).toBeGreaterThan(0);
  expect(SRC.indexOf('v2.89 界面手感')).toBeLessThan(SRC.indexOf('v2.88 界面手感'));
  expect(SRC.match(/function uiInstallCrosshair/g).length).toBe(1);
  expect(ev(g, 'uiInstallCrosshair()')).toBe(false); // 只装一次
  expect(BLOCK).not.toMatch(/keydown|localStorage|sessionStorage/);
  expect(BLOCK).not.toContain('GAME');
  expect(BLOCK).not.toContain('twin_save');
  expect(BLOCK).not.toMatch(ARCH_WORDS);
  expect(BLOCK).not.toMatch(/transition|animation/); // 不添动效，减少动态静止
  const style = g.head.children.find(c => c.id === 'uiCrossStyle');
  expect(style).not.toBeNull();
  expect(style.textContent).toContain('tr.ui-row-pin td.ui-focus-col');
  expect(style.textContent).toContain('tr.ui-row-pin td.ui-sort-col');
  // 旧块切片不沾新块
  const b88 = SRC.slice(SRC.indexOf('/* ---------- v2.88 界面手感'),
    SRC.indexOf('/* ---------- v2.87 界面手感'));
  expect(b88).not.toContain('uiCrossStyle');
});

test('十字对数格：钉行与只看一列交汇格最亮，放开任一样就收起', () => {
  let t;
  const g = load(body => { t = makeTable(body, HEADS, ROWS); });
  const before = t.trs.map(tr => tr.children.map(c => c.textContent).join('|'));
  // 钉住上海1店这一行，只看昨日营收这一列
  expect(ev(g, 'uiPinOnClick')({
    target: t.pin(t.trs[1]), stopPropagation() {}, preventDefault() {},
  })).toBe('pin-row-1');
  expect(ev(g, 'uiFocusOnClick')({
    target: t.eye(t.ths[1]), stopPropagation() {}, preventDefault() {},
  })).toBe('focus-col-1');
  const cross = t.trs[1].children[1];
  expect(t.trs[1].classList.contains('ui-row-pin')).toBe(true);
  expect(cross.classList.contains('ui-focus-col')).toBe(true);
  // 交汇格的样式比单钉行（.17）、单看列（.12）都亮，还带一圈金边
  const css = ev(g, 'UI_CROSS_CSS');
  expect(css).toContain('rgba(245,200,107,.34)');
  expect(css).toContain('box-shadow:inset 0 0 0 1px');
  // 别的格子不沾交汇记号（类组合只在这一格成立）
  const crossCount = t.trs.filter(tr => tr.classList.contains('ui-row-pin'))
    .reduce((n, tr) => n + tr.children.filter(c => c.classList.contains('ui-focus-col')).length, 0);
  expect(crossCount).toBe(1);
  // 恢复整表：交汇收起，钉子还在
  expect(ev(g, 'uiFocusOnClick')({
    target: t.eye(t.ths[1]), stopPropagation() {}, preventDefault() {},
  })).toBe('focus-off');
  expect(cross.classList.contains('ui-focus-col')).toBe(false);
  expect(t.trs[1].classList.contains('ui-row-pin')).toBe(true);
  // 再只看客流列、再放开钉子：交汇跟着走、放开就没
  ev(g, 'uiFocusDo')(t.table, 2);
  expect(t.trs[1].children[2].classList.contains('ui-focus-col')).toBe(true);
  expect(ev(g, 'uiPinOnClick')({
    target: t.pin(t.trs[1]), stopPropagation() {}, preventDefault() {},
  })).toBe('pin-off');
  expect(t.trs.some(tr => tr.classList.contains('ui-row-pin'))).toBe(false);
  // 字与数一个没动
  expect(t.trs.map(tr => tr.children.map(c => c.textContent).join('|'))).toEqual(before);
});

test('十字对数格：钉行与排顺序的列交汇，排序跟行走、恢复原序收起', () => {
  let t;
  const g = load(body => { t = makeTable(body, HEADS, ROWS); });
  ev(g, 'uiPinDo')(t.table, t.trs[0]); // 钉广州1店
  expect(ev(g, 'uiSortDo')(t.ths[1])).toBe('sort-desc'); // 按营收从大到小
  const pinned = t.tbody.children.slice(1).find(tr => tr.classList.contains('ui-row-pin'));
  expect(pinned.children[0].textContent).toBe('广州1店'); // 钉跟着行走
  expect(pinned.children[1].classList.contains('ui-sort-col')).toBe(true);
  expect(ev(g, 'UI_CROSS_CSS')).toContain('tr.ui-row-pin td.ui-sort-col');
  // 倒过来、再恢复原序：交汇先在、后收起
  expect(ev(g, 'uiSortDo')(t.ths[1])).toBe('sort-asc');
  expect(pinned.children[1].classList.contains('ui-sort-col')).toBe(true);
  expect(ev(g, 'uiSortDo')(t.ths[1])).toBe('sort-restore');
  expect(pinned.children[1].classList.contains('ui-sort-col')).toBe(false);
  expect(pinned.classList.contains('ui-row-pin')).toBe(true);
  // 疏密、列宽照常，不冲掉钉子
  expect(ev(g, 'uiDensityToggle()')).toBe('density-compact');
  expect(ev(g, 'uiColApply')(t.table, 0, 200)).toBe('col-width-200');
  expect(pinned.classList.contains('ui-row-pin')).toBe(true);
  expect(ev(g, 'IMMERSION_UI_READY')).toBe(true);
});
