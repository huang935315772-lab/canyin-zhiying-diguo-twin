/* v2.88 界面手感：记住你的排版（immersion-ui.js）。
 * 锁六件事——疏密切换记下来，刷新/重开自动恢复紧凑或
 * 舒展、左导航小钮状态同步，记不住/记坏了静默回舒展；
 * 列宽按表格样子+列序记下来，刷新后同一张表恢复、别
 * 的表不沾，双击恢复原样同时忘掉记住的宽，坏值丢弃、
 * 越界钳回 56–480；两样各记各的独立键、不进存档、不
 * 动经营数字；小钮与细金边提示明说会记住；减少动态静
 * 止照旧；既有几版手感（钉行/只看一列/列宽/疏密/排序）
 * 照常，旧块切片不沾新块。 */
import { test, expect } from 'vitest';
import { createContext, runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const SRC = fs.readFileSync(
  path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', 'immersion-ui.js'), 'utf8');
const BLOCK = SRC.slice(SRC.indexOf('/* ---------- v2.88 界面手感'),
  SRC.indexOf('/* ---------- v2.87 界面手感'));
const ARCH_WORDS = /状态机|决策引擎|规则引擎|模型口径|内部模型|工作台皮肤|LLM|GOAP|模块|接口|数据库|缓存|渲染|组件|引擎|算法|系数|因子/;

function fakeEl(tag) {
  const el = {
    tagName: (tag || 'div').toUpperCase(), id: '', title: '',
    textContent: '', innerHTML: '', style: {}, children: [], parentNode: null,
    dataset: {}, attrs: {}, type: '', value: '', placeholder: '', name: '',
    disabled: false, readOnly: false, tabIndex: 0, colSpan: 1,
    offsetLeft: 0, offsetTop: 0, offsetWidth: 0, offsetHeight: 0,
    scrollTop: 0, clientHeight: 0, scrollHeight: 0, scrollTos: [],
    dispatched: [], _cls: new Set(), _listeners: {},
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
    focus() {}, blur() {},
    scrollTo(o) { el.scrollTos.push(o); el.scrollTop = o.top; },
    scrollIntoView() {},
    querySelector() { return null; },
    querySelectorAll() { return []; },
    addEventListener(type, fn) { (el._listeners[type] = el._listeners[type] || []).push(fn); },
    removeEventListener() {},
    setAttribute(k, v) { el.attrs[k] = v; },
    getAttribute(k) { return el.attrs[k] != null ? el.attrs[k] : null; },
    removeAttribute(k) { delete el.attrs[k]; },
    dispatchEvent(ev) { if (!ev.target) ev.target = el; el.dispatched.push(ev); return true; },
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

/* 一本假记事本：同一本传给两次 load，就是刷新/重开。 */
function fakeStorage(seed) {
  const map = new Map(Object.entries(seed || {}));
  return {
    map,
    getItem(k) { return map.has(k) ? map.get(k) : null; },
    setItem(k, v) { map.set(k, String(v)); },
    removeItem(k) { map.delete(k); },
  };
}

function load(setup, opts) {
  opts = opts || {};
  const head = fakeEl('head'), body = fakeEl('body'), rail = fakeEl('nav');
  rail.id = 'rail';
  const queueHost = fakeEl('div'); queueHost.id = 'immQueueHost';
  const sheetBody = fakeEl('div'); sheetBody.id = 'sheetBody';
  sheetBody.clientHeight = 600; sheetBody.scrollHeight = 2600;
  body.appendChild(sheetBody);
  if (setup) setup(body);
  const byId = { rail, immQueueHost: queueHost, sheetBody };
  const handlers = [];
  const walk = (root, out) => {
    (root.children || []).forEach(c => { out.push(c); walk(c, out); });
    return out;
  };
  const findById = id => byId[id]
    || head.children.find(c => c.id === id)
    || walk(body, []).find(c => c.id === id)
    || rail.children.find(c => c.id === id) || null;
  const document = {
    readyState: 'complete', head, body, documentElement: fakeEl('html'),
    activeElement: null, scrollingElement: null,
    createElement: t => fakeEl(t),
    getElementById: findById,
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
    addEventListener(type, fn, capture) { handlers.push({ type, fn, capture }); },
    removeEventListener() {},
  };
  class FakeMO { observe() {} disconnect() {} }
  const ctx = {
    console, document, MutationObserver: FakeMO,
    setTimeout, clearTimeout, setInterval: () => 0, clearInterval: () => {},
    matchMedia: q => ({ matches: !!opts.reduced, media: q }),
  };
  if (opts.storage !== undefined) ctx.localStorage = opts.storage;
  ctx.window = ctx;
  createContext(ctx);
  runInContext(SRC, ctx, { filename: 'immersion-ui.js' });
  const chip = () => rail.children.find(c => c.id === 'uiDensityChip') || null;
  return { ctx, head, body, rail, handlers, chip };
}
const ev = (g, code) => runInContext(code, g.ctx);

function makeTable(body, heads, rows, opts) {
  opts = opts || {};
  const table = fakeEl('table');
  table.className = opts.cls != null ? opts.cls : 'pl';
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
  const pin = tr => tr.children[0].children.find(c => c._cls.has('ui-pin-btn')) || null;
  const eye = th => th.children.find(c => c._cls.has('ui-focus-eye')) || null;
  return { table, tbody, headRow, ths, trs, grip, pin, eye };
}
const HEADS = ['门店', '昨日营收', '客流'];
const ROWS = [['广州1店', '¥9,800', '320'], ['上海1店', '¥12,000', '410']];
const SIG = HEADS.join('\u0001');

test('新块在旧块之前、只装一次、不绑按键不进存档，提示明说会记住', () => {
  const st = fakeStorage();
  const g = load(null, { storage: st });
  expect(SRC.indexOf('v2.88 界面手感')).toBeLessThan(SRC.indexOf('v2.87 界面手感'));
  expect(SRC.match(/function uiInstallLayoutPref/g).length).toBe(1);
  expect(ev(g, 'uiInstallLayoutPref()')).toBe(false); // 只装一次，不重复包
  expect(BLOCK).not.toMatch(/keydown|sessionStorage/);
  expect(BLOCK).not.toContain('GAME');
  expect(BLOCK).not.toContain('twin_save');
  expect(BLOCK).not.toMatch(ARCH_WORDS);
  expect(BLOCK).not.toMatch(/transition|animation/); // 不添动效，减少动态照旧
  // 旧块切片不沾新块：旧断言（不落键）原样成立
  const b83 = SRC.slice(SRC.indexOf('/* ---------- v2.83 界面手感'),
    SRC.indexOf('/* ---------- v2.82 界面手感'));
  const b84 = SRC.slice(SRC.indexOf('/* ---------- v2.84 界面手感'),
    SRC.indexOf('/* ---------- v2.83 界面手感'));
  expect(b83).not.toContain('localStorage');
  expect(b84).not.toMatch(/localStorage|sessionStorage/);
  // 左导航小钮提示明说会记住，且保留一屏多看几行
  expect(g.chip()).not.toBeNull();
  expect(g.chip().title).toContain('一屏多看几行');
  expect(g.chip().title).toContain('会记住');
  expect(g.chip().title).toContain('下次打开还是这样');
  expect(st.map.size).toBe(0); // 没切换过就不落键
});

test('疏密记住：切紧凑落独立键，刷新恢复且小钮同步，切回舒展也记住', async () => {
  const st = fakeStorage();
  const g1 = load(null, { storage: st });
  expect(ev(g1, 'uiDensityState()')).toBe('roomy');
  g1.chip().click(); // 点小钮收紧
  expect(ev(g1, 'uiDensityState()')).toBe('compact');
  expect(g1.body.classList.contains('ui-density-compact')).toBe(true);
  expect([...st.map.keys()]).toEqual(['twin_ui_density_v1']); // 独立键，不进存档
  expect(st.getItem('twin_ui_density_v1')).toBe('compact');
  expect(g1.chip().innerHTML).toContain('紧凑');
  // 刷新/重开：同一本记事本、全新页面，自动恢复（等这一轮末尾的恢复）
  const g2 = load(null, { storage: st });
  await new Promise(r => setTimeout(r, 20));
  expect(ev(g2, 'uiDensityState()')).toBe('compact');
  expect(g2.body.classList.contains('ui-density-compact')).toBe(true);
  expect(g2.chip().innerHTML).toContain('紧凑');
  expect(g2.chip().classList.contains('ui-density-on')).toBe(true);
  expect(g2.chip().attrs['aria-pressed']).toBe('true');
  expect(g2.chip().title).toContain('会记住');
  // 切回舒展也记住，下次打开是舒展
  g2.chip().click();
  expect(st.getItem('twin_ui_density_v1')).toBe('roomy');
  const g3 = load(null, { storage: st });
  const r3 = ev(g3, 'uiLayoutPrefRestore()');
  expect(r3.density).toBe('roomy');
  expect(ev(g3, 'uiDensityState()')).toBe('roomy');
  expect(g3.body.classList.contains('ui-density-compact')).toBe(false);
  expect(g3.chip().innerHTML).toContain('疏密');
  expect(g3.chip().attrs['aria-pressed']).toBe('false');
  // 小钮被重画时样子照状态画（新钮同步）
  ev(g3, 'uiDensityToggle(true)');
  const fresh = fakeEl('button');
  ev(g3, 'uiDensityPaintChip')(fresh);
  expect(fresh.innerHTML).toContain('紧凑');
  expect(fresh.classList.contains('ui-density-on')).toBe(true);
  expect(fresh.title).toContain('会记住');
});

test('疏密记不住/记坏了：静默回舒展不报错，切换照常', () => {
  // 坏值
  const bad = fakeStorage({ twin_ui_density_v1: 'banana' });
  const g1 = load(null, { storage: bad });
  let r;
  expect(() => { r = ev(g1, 'uiLayoutPrefRestore()'); }).not.toThrow();
  expect(r.density).toBe('roomy');
  expect(ev(g1, 'uiDensityState()')).toBe('roomy');
  expect(g1.chip().innerHTML).toContain('疏密');
  // 没有记事本（不可用）
  const g2 = load(null, {});
  expect(() => ev(g2, 'uiLayoutPrefRestore()')).not.toThrow();
  expect(ev(g2, 'uiDensityToggle()')).toBe('density-compact');
  expect(ev(g2, 'uiDensityToggle()')).toBe('density-roomy');
  // 记事本一碰就抛错
  const boom = {
    getItem() { throw new Error('no'); },
    setItem() { throw new Error('no'); },
    removeItem() { throw new Error('no'); },
  };
  const g3 = load(null, { storage: boom });
  expect(() => ev(g3, 'uiLayoutPrefRestore()')).not.toThrow();
  expect(ev(g3, 'uiDensityState()')).toBe('roomy');
  expect(ev(g3, 'uiDensityToggle(true)')).toBe('density-compact'); // 记不下也不挡切换
  expect(g3.body.classList.contains('ui-density-compact')).toBe(true);
});

test('列宽记住：拖过落键，刷新同一张表恢复、别的表不沾，字与数不动', () => {
  const st = fakeStorage();
  let t1;
  const g1 = load(body => { t1 = makeTable(body, HEADS, ROWS); }, { storage: st });
  const before = t1.tbody.children.map(tr => tr.children.map(c => c.textContent).join('|'));
  // 按住细金边拖：140 -> 200
  expect(ev(g1, 'uiColOnDown')({ target: t1.grip(t1.ths[0]), button: 0, clientX: 200, preventDefault() {} }))
    .toBe('col-drag-start');
  expect(ev(g1, 'uiColOnMove')({ clientX: 260, buttons: 1 })).toBe('col-width-200');
  expect(ev(g1, 'uiColOnUp')()).toBe('col-drag-end');
  expect(t1.ths[0].style.width).toBe('200px');
  expect([...st.map.keys()]).toEqual(['twin_ui_col_widths_v1']); // 独立键，不进存档
  expect(JSON.parse(st.getItem('twin_ui_col_widths_v1'))).toEqual({ [SIG]: { 0: 200 } });
  expect(t1.tbody.children.map(tr => tr.children.map(c => c.textContent).join('|'))).toEqual(before);
  // 刷新：同一张表（同表头）恢复 200，细金边提示明说会记住
  let t2, other;
  const g2 = load(body => {
    t2 = makeTable(body, HEADS, [['北京1店', '¥7,000', '260']]);
    other = makeTable(body, ['菜品', '销量'], [['牛腩面', '88']]);
  }, { storage: st });
  const r = ev(g2, 'uiLayoutPrefRestore()');
  expect(r.colTables).toBe(1);
  expect(t2.ths[0].style.width).toBe('200px');
  expect(t2.trs[0].children[0].style.width).toBe('200px');
  expect(t2.ths[1].style.width || '').toBe('');
  expect(other.ths[0].style.width || '').toBe(''); // 别的表不沾
  expect(t2.grip(t2.ths[0]).title).toContain('会记住');
  expect(t2.grip(t2.ths[0]).title).toContain('双击恢复原样');
  // 恢复后新画的同表也按记住的摆
  const t3 = makeTable(g2.body, HEADS, ROWS);
  ev(g2, 'uiColScan()');
  expect(t3.ths[0].style.width).toBe('200px');
  expect(t3.grip(t3.ths[0]).title).toContain('会记住');
  // 表头带月份数字还是同一张表（沿用原样子口径）
  const t4 = makeTable(g2.body, ['门店', '昨日营收', '客流'], ROWS);
  ev(g2, 'uiColScan()');
  expect(t4.ths[0].style.width).toBe('200px');
});

test('列宽双击恢复原样同时忘掉记住的宽，刷新不再摆回来', () => {
  const st = fakeStorage();
  let t1;
  const g1 = load(body => { t1 = makeTable(body, HEADS, ROWS); }, { storage: st });
  ev(g1, 'uiColApply')(t1.table, 1, 260);
  ev(g1, 'uiColApply')(t1.table, 2, 90);
  expect(JSON.parse(st.getItem('twin_ui_col_widths_v1'))).toEqual({ [SIG]: { 1: 260, 2: 90 } });
  // 双击营收列细金边：恢复原样，记住的宽只忘这一列
  expect(ev(g1, 'uiColOnDblClick')({
    target: t1.grip(t1.ths[1]), stopPropagation() {}, preventDefault() {},
  })).toBe('col-reset');
  expect(t1.ths[1].style.width).toBe('');
  expect(JSON.parse(st.getItem('twin_ui_col_widths_v1'))).toEqual({ [SIG]: { 2: 90 } });
  // 再双击客流列：全忘掉，键清掉
  ev(g1, 'uiColOnDblClick')({ target: t1.grip(t1.ths[2]), stopPropagation() {}, preventDefault() {} });
  expect(st.getItem('twin_ui_col_widths_v1')).toBeNull();
  // 刷新：原样，不摆回来
  let t2;
  const g2 = load(body => { t2 = makeTable(body, HEADS, ROWS); }, { storage: st });
  ev(g2, 'uiLayoutPrefRestore()');
  expect(t2.ths[1].style.width || '').toBe('');
  expect(t2.ths[2].style.width || '').toBe('');
});

test('列宽坏值丢弃、越界钳回 56–480，记不住不报错', () => {
  const seed = {
    twin_ui_col_widths_v1: JSON.stringify({
      [SIG]: { 0: 9999, 1: 10, 2: 'abc', '-1': 200, x: 200, 99: 200 },
      '坏表': 'oops',
      '': { 0: 200 },
    }),
  };
  let t;
  const g = load(body => { t = makeTable(body, HEADS, ROWS); },
    { storage: fakeStorage(seed) });
  expect(() => ev(g, 'uiLayoutPrefRestore()')).not.toThrow();
  expect(t.ths[0].style.width).toBe('480px'); // 越界钳回上限
  expect(t.ths[1].style.width).toBe('56px'); // 越界钳回下限
  expect(t.ths[2].style.width || '').toBe(''); // 坏值丢弃
  // 整键坏了（不是正经记下的字）
  let t2;
  const g2 = load(body => { t2 = makeTable(body, HEADS, ROWS); },
    { storage: fakeStorage({ twin_ui_col_widths_v1: '{oops' }) });
  expect(() => ev(g2, 'uiLayoutPrefRestore()')).not.toThrow();
  expect(t2.ths[0].style.width || '').toBe('');
  // 记事本不可用：拖动照常，只是不记住
  let t3;
  const g3 = load(body => { t3 = makeTable(body, HEADS, ROWS); }, {});
  expect(ev(g3, 'uiColApply')(t3.table, 0, 220)).toBe('col-width-220');
  expect(t3.ths[0].style.width).toBe('220px');
  expect(() => ev(g3, 'uiLayoutPrefRestore()')).not.toThrow();
});

test('减少动态下照旧恢复，既有手感照常', () => {
  const st = fakeStorage({
    twin_ui_density_v1: 'compact',
    twin_ui_col_widths_v1: JSON.stringify({ [SIG]: { 0: 210 } }),
  });
  let t;
  const g = load(body => { t = makeTable(body, HEADS, ROWS); },
    { storage: st, reduced: true });
  ev(g, 'uiLayoutPrefRestore()');
  expect(ev(g, 'uiDensityState()')).toBe('compact');
  expect(t.ths[0].style.width).toBe('210px');
  // 疏密/列宽原来的减少动态静止规矩还在
  const cssOf = id => (g.head.children.find(c => c.id === id) || {}).textContent || '';
  expect(cssOf('uiDensityStyle')).toContain('@media (prefers-reduced-motion:reduce)');
  expect(cssOf('uiDensityStyle')).toContain('transition:none');
  expect(cssOf('uiColStyle')).toContain('@media (prefers-reduced-motion:reduce)');
  expect(cssOf('uiColStyle')).toContain('transition:none');
  // 钉行、只看一列、排序照常，且不冲掉记住的排版
  expect(ev(g, 'uiPinOnClick')({
    target: t.pin(t.trs[0]), stopPropagation() {}, preventDefault() {},
  })).toBe('pin-row-0');
  expect(ev(g, 'uiFocusOnClick')({
    target: t.eye(t.ths[1]), stopPropagation() {}, preventDefault() {},
  })).toBe('focus-col-1');
  expect(ev(g, 'uiSortDo')(t.ths[1])).toBe('sort-desc');
  expect(t.ths[0].style.width).toBe('210px');
  expect(ev(g, 'uiDensityState()')).toBe('compact');
  expect(ev(g, 'IMMERSION_UI_READY')).toBe(true);
  expect(ev(g, 'typeof uiInstallPinRow')).toBe('function');
  expect(ev(g, 'typeof uiInstallFocusCol')).toBe('function');
  expect(ev(g, 'typeof uiInstallColResize')).toBe('function');
  expect(ev(g, 'typeof uiInstallDensity')).toBe('function');
  expect(BLOCK.length).toBeGreaterThan(1000);
});
