/* v2.89 全面深查 C 组修复回归：
 * C1 排版记住：拖列宽时不逐个 mousemove 写记事本、松手才记一次；
 *    重画/扫描把记住的宽摆回去时不重复写（没变就不写）；
 * C2 排版记住：超长/坏样子的记录回原样——表样子过长、整键过长、
 *    __proto__ 这类怪样子一律丢弃，不连累正经记录；
 * 干净面锁：答谢周/家属日/社区试吃日六颗钮 id 与绑定都在，
 *    新屏文案无架构词、具体日子走年月日不裸天数。 */
import { test, expect } from 'vitest';
import { createContext, runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const SRC = fs.readFileSync(path.join(SB, 'immersion-ui.js'), 'utf8');
const STOREOPS = fs.readFileSync(path.join(SB, 'storeops', 'storeops.js'), 'utf8');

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

function countingStorage(seed) {
  const map = new Map(Object.entries(seed || {}));
  const counts = { set: 0, remove: 0 };
  return {
    map, counts,
    getItem(k) { return map.has(k) ? map.get(k) : null; },
    setItem(k, v) { counts.set++; map.set(k, String(v)); },
    removeItem(k) { counts.remove++; map.delete(k); },
  };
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
  if (opts.storage !== undefined) ctx.localStorage = opts.storage;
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
  const grip = th => th.children.find(c => c._cls.has('ui-col-grip')) || null;
  return { table, tbody, ths, trs, grip };
}
const HEADS = ['门店', '昨日营收', '客流'];
const ROWS = [['广州1店', '¥9,800', '320'], ['上海1店', '¥12,000', '410']];
const SIG = HEADS.join('\u0001');

test('C1：拖列宽不逐下写记事本，松手记一次；摆回去不重复写', () => {
  const st = countingStorage();
  let t;
  const g = load(body => { t = makeTable(body, HEADS, ROWS); }, { storage: st });
  const grip = t.grip(t.ths[0]);
  expect(grip).not.toBeNull();
  ev(g, 'uiColOnDown')({ target: grip, button: 0, clientX: 200, preventDefault() {} });
  ev(g, 'uiColOnMove')({ clientX: 220, buttons: 1 });
  ev(g, 'uiColOnMove')({ clientX: 240, buttons: 1 });
  ev(g, 'uiColOnMove')({ clientX: 260, buttons: 1 });
  expect(t.ths[0].style.width).toBe('200px'); // 拖的样子照旧跟手
  expect(st.counts.set).toBe(0); // 拖着的时候不写记事本
  expect(ev(g, 'uiColOnUp')()).toBe('col-drag-end');
  expect(st.counts.set).toBe(1); // 松手记一次，记的是最后的样子
  expect(JSON.parse(st.getItem('twin_ui_col_widths_v1'))).toEqual({ [SIG]: { 0: 200 } });
  // 重画/扫描把记住的宽摆回去：样子没变，不重复写
  ev(g, 'uiColScan()');
  ev(g, 'uiColScan()');
  expect(st.counts.set).toBe(1);
  // 直接摆一个新宽（非拖动）照旧马上记
  ev(g, 'uiColApply')(t.table, 1, 260);
  expect(st.counts.set).toBe(2);
  expect(JSON.parse(st.getItem('twin_ui_col_widths_v1'))).toEqual({ [SIG]: { 0: 200, 1: 260 } });
  // 同一个宽再摆一遍：没变，不写
  ev(g, 'uiColApply')(t.table, 1, 260);
  expect(st.counts.set).toBe(2);
  // 双击恢复原样：忘掉这一列并记下
  ev(g, 'uiColOnDblClick')({ target: t.grip(t.ths[1]), stopPropagation() {}, preventDefault() {} });
  expect(JSON.parse(st.getItem('twin_ui_col_widths_v1'))).toEqual({ [SIG]: { 0: 200 } });
  expect(st.counts.set).toBe(3);
  // 窗外松手（buttons=0 收尾）也把拖好的样子记下，只记一次
  ev(g, 'uiColOnDown')({ target: grip, button: 0, clientX: 200, preventDefault() {} });
  ev(g, 'uiColOnMove')({ clientX: 180, buttons: 1 });
  expect(st.counts.set).toBe(3);
  expect(ev(g, 'uiColOnMove')({ clientX: 400, buttons: 0 })).toBe('col-drag-end');
  expect(st.counts.set).toBe(4);
  expect(JSON.parse(st.getItem('twin_ui_col_widths_v1'))).toEqual({ [SIG]: { 0: 120 } });
});

test('C2：超长/怪样子的排版记录丢弃回原样，正经记录不受连累', () => {
  const g = load(null, { storage: countingStorage() });
  const longSig = '表'.repeat(600);
  const clean = ev(g, 'uiPrefSanitizeCols')(JSON.parse(JSON.stringify({
    [longSig]: { 0: 200 },
    '__proto__': { 0: 200 },
    'constructor': { 0: 200 },
    'prototype': { 0: 200 },
    [SIG]: { 0: 210 },
  })));
  expect(Object.keys(clean)).toEqual([SIG]);
  expect(clean[SIG]).toEqual({ 0: 210 });
  // 整键过长（记下的字长得离谱）：整份回原样，不摆、不崩
  const huge = {};
  huge[SIG] = { 0: 222 };
  huge['凑'.repeat(40000)] = { 0: 200 };
  let t;
  const st = countingStorage({ twin_ui_col_widths_v1: JSON.stringify(huge) });
  const g2 = load(body => { t = makeTable(body, HEADS, ROWS); }, { storage: st });
  let r;
  expect(() => { r = ev(g2, 'uiLayoutPrefRestore()'); }).not.toThrow();
  expect(r.colTables).toBe(0);
  expect(t.ths[0].style.width || '').toBe('');
  // 正经长度的记录照旧恢复
  let t3;
  const st3 = countingStorage({
    twin_ui_col_widths_v1: JSON.stringify({ [SIG]: { 0: 222 } }),
  });
  const g3 = load(body => { t3 = makeTable(body, HEADS, ROWS); }, { storage: st3 });
  expect(ev(g3, 'uiLayoutPrefRestore()').colTables).toBe(1);
  expect(t3.ths[0].style.width).toBe('222px');
});

test('干净面锁：三版新活动六颗钮 id 与绑定齐全，文案无架构词不裸天数', () => {
  for (const id of ['sdThanksSimpleBtn', 'sdThanksLivelyBtn',
    'sdKinSimpleBtn', 'sdKinLivelyBtn', 'sdTasteSimpleBtn', 'sdTasteLivelyBtn']) {
    expect(STOREOPS).toContain('id="' + id + '"');
    expect(STOREOPS).toContain("'#" + id + "'");
  }
  const noComments = STOREOPS.replace(/\/\*[\s\S]*?\*\//g, '');
  expect(noComments).not.toMatch(/三层架构|GOAP|Utility AI|决策引擎|规则引擎|状态机|内部模型|模型口径|指挥中心|工作台皮肤|聚合店|明细店|明细册/);
  // 三屏确认话术里具体日子走年月日（_soDate），不出现「第 X 天」指日子
  expect(STOREOPS).toContain("_soDate(plan.endDay)");
  expect(noComments).not.toMatch(/第\s*' \+ [^']*Day \+ '\s*天/);
  // 排版记住说明是店里的话：会记住、下次打开还是这样
  expect(SRC).toContain('拖好的宽会记住，下次打开还是这样');
  expect(SRC).toContain('选好的样子会记住，下次打开还是这样');
});
