/* v2.87 界面手感：账表钉住这一行（immersion-ui.js）。
 * 锁五件事——能钉的行头一格挂小钉钮（合计行/跨列空态行/
 * 头一格带按钮/空字/非账表不挂）；点一颗整行亮金底钉住，
 * 格子里的字与数一个不动，点别的行换过去、再点同一颗
 * 放开，一张表同时只钉一行；点小钉钮不顺带点中这一行，
 * 点格子、点标题排序照常；只记在这一行上，重画的新表
 * 放开，两张表互不沾，排顺序钉跟着行走、只看这一列
 * 照常；不绑按键、不落存档键、减少动态静止，样式只
 * 注入一次，既有几版手感照常。 */
import { test, expect } from 'vitest';
import { createContext, runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const SRC = fs.readFileSync(
  path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', 'immersion-ui.js'), 'utf8');
const BLOCK = SRC.slice(SRC.indexOf('/* ---------- v2.87 界面手感'),
  SRC.indexOf('/* ---------- v2.86 界面手感'));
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

function load(setup, reduced) {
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
    matchMedia: q => ({ matches: !!reduced, media: q }),
  };
  ctx.window = ctx;
  createContext(ctx);
  runInContext(SRC, ctx, { filename: 'immersion-ui.js' });
  return { ctx, head, body, handlers };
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
      if (c && typeof c === 'object') {
        td.textContent = c.t || '';
        if (c.colspan) td.colSpan = c.colspan;
        if (c.btn) td.appendChild(fakeEl('button'));
      } else td.textContent = c;
      tr.appendChild(td);
    });
    tbody.appendChild(tr);
    return tr;
  });
  body.appendChild(table);
  const pin = tr => tr.children[0].children.find(c => c._cls.has('ui-pin-btn')) || null;
  const eye = th => th.children.find(c => c._cls.has('ui-focus-eye')) || null;
  return { table, tbody, headRow, ths, trs, pin, eye };
}
const clickPin = (g, t, tr) => ev(g, 'uiPinOnClick')({
  target: t.pin(tr), stopPropagation() {}, preventDefault() {},
});

test('样式只注入一次：小钉钮、钉住行金底、减少动态静止，不绑按键不落存档键', () => {
  const g = load();
  const styles = g.head.children.filter(c => c.id === 'uiPinStyle');
  expect(styles.length).toBe(1);
  const css = styles[0].textContent;
  expect(css).toContain('table.pl td .ui-pin-btn{');
  expect(css).toContain('tr.ui-row-pin>td{background:rgba(245,200,107,.17)}');
  expect(css).toContain('@media (prefers-reduced-motion:reduce)');
  expect(css).toContain('transition:none');
  expect(css).not.toContain('animation');
  expect(ev(g, 'uiInstallPinRow()')).toBe(false);
  expect(g.head.children.filter(c => c.id === 'uiPinStyle').length).toBe(1);
  expect(g.handlers.some(h => h.type === 'click' && h.fn.name === 'uiPinOnClick' && h.capture === true)).toBe(true);
  expect(BLOCK).not.toMatch(/keydown|localStorage|sessionStorage/);
  expect(BLOCK).not.toContain('GAME');
  expect(BLOCK).not.toMatch(ARCH_WORDS);
  expect(SRC.indexOf('v2.87 界面手感')).toBeLessThan(SRC.indexOf('v2.86 界面手感'));
  expect(SRC.match(/function uiInstallPinRow/g).length).toBe(1);
});

test('能钉的行才挂小钉钮：合计行/跨列空态/头格带按钮/空字/非账表都不挂', () => {
  let t, other;
  const g = load(body => {
    t = makeTable(body, ['门店', '昨日营收', '客流'], [
      ['广州1店', '¥9,800', '320'],
      ['上海1店', '¥12,000', '410'],
      ['合计', '¥21,800', '730'],
      [{ t: '今天还没有结清的单', colspan: 3 }],
      [{ t: '北京1店', btn: true }, '¥7,000', '260'],
      ['', '¥1,000', '40'],
    ]);
    other = makeTable(body, ['门店', '营收'], [['深圳1店', '¥8,000']], { cls: 'cpTbl' });
  });
  expect(t.pin(t.trs[0])).not.toBeNull();
  expect(t.pin(t.trs[1])).not.toBeNull();
  expect(t.pin(t.trs[0]).title).toBe('钉住这一行');
  expect(t.pin(t.trs[0]).textContent).toBe(''); // 空字，不改店名原话
  expect(t.pin(t.trs[2])).toBeNull(); // 合计行
  expect(t.pin(t.trs[3])).toBeNull(); // 跨列空态行
  expect(t.pin(t.trs[4])).toBeNull(); // 头一格带按钮
  expect(t.pin(t.trs[5])).toBeNull(); // 头一格空字
  expect(t.pin(t.headRow)).toBeNull(); // 表头不挂
  expect(other.pin(other.trs[0])).toBeNull(); // 非账表不挂
  expect(t.trs[0].children[0].textContent).toBe('广州1店');
  expect(ev(g, 'uiPinScan()')).toBe(0); // 重复扫描不叠第二颗
  expect(t.trs[0].children[0].children.filter(c => c._cls.has('ui-pin-btn')).length).toBe(1);
});

test('点一颗钉住整行、换行跟走、再点放开，字与数不动', () => {
  let t;
  const g = load(body => {
    t = makeTable(body, ['门店', '昨日营收', '客流'], [
      ['广州1店', '¥9,800', '320'], ['上海1店', '¥12,000', '410'],
      ['北京1店', '¥7,000', '260'], ['合计', '¥28,800', '990'],
    ]);
  });
  const before = t.tbody.children.map(tr => tr.children.map(c => c.textContent).join('|'));
  let stopped = false;
  expect(ev(g, 'uiPinOnClick')({
    target: t.pin(t.trs[1]),
    stopPropagation() { stopped = true; }, preventDefault() {},
  })).toBe('pin-row-1');
  expect(stopped).toBe(true); // 拦下这一下，不顺带点中这一行
  expect(t.trs[1].classList.contains('ui-row-pin')).toBe(true);
  expect(t.trs[0].classList.contains('ui-row-pin')).toBe(false);
  expect(t.pin(t.trs[1]).classList.contains('ui-pin-on')).toBe(true);
  expect(t.pin(t.trs[1]).title).toBe('这一行钉住了，再点放开');
  expect(t.pin(t.trs[0]).title).toBe('钉住这一行');
  // 点别的行换过去，一张表同时只钉一行
  expect(clickPin(g, t, t.trs[2])).toBe('pin-row-2');
  expect(t.trs[2].classList.contains('ui-row-pin')).toBe(true);
  expect(t.trs[1].classList.contains('ui-row-pin')).toBe(false);
  expect(t.pin(t.trs[1]).classList.contains('ui-pin-on')).toBe(false);
  expect(t.pin(t.trs[1]).title).toBe('钉住这一行');
  // 再点同一颗放开
  expect(clickPin(g, t, t.trs[2])).toBe('pin-off');
  t.trs.forEach(tr => expect(tr.classList.contains('ui-row-pin')).toBe(false));
  expect(t.pin(t.trs[2]).title).toBe('钉住这一行');
  const after = t.tbody.children.map(tr => tr.children.map(c => c.textContent).join('|'));
  expect(after).toEqual(before);
  // 点格子、点标题不归它管
  expect(ev(g, 'uiPinOnClick')({ target: t.trs[0].children[1] })).toBeNull();
  expect(ev(g, 'uiPinOnClick')({ target: t.ths[1] })).toBeNull();
  expect(t.trs[0].classList.contains('ui-row-pin')).toBe(false);
});

test('只记在这一行上：重画的新表放开，两张表互不沾', () => {
  let t;
  const g = load(body => {
    t = makeTable(body, ['门店', '昨日营收'], [
      ['广州1店', '¥9,800'], ['上海1店', '¥12,000'],
    ]);
  });
  clickPin(g, t, t.trs[0]);
  const t2 = makeTable(g.body, ['门店', '昨日营收'], [['北京1店', '¥7,000'], ['深圳1店', '¥8,000']]);
  ev(g, 'uiPinScan()');
  expect(t2.pin(t2.trs[0])).not.toBeNull();
  expect(t2.trs[0].classList.contains('ui-row-pin')).toBe(false);
  // 原表还钉着，扫描不打架；第二张表钉一行不碰第一张
  expect(t.trs[0].classList.contains('ui-row-pin')).toBe(true);
  expect(clickPin(g, t2, t2.trs[1])).toBe('pin-row-1');
  expect(t.trs[0].classList.contains('ui-row-pin')).toBe(true);
  expect(t2.trs[1].classList.contains('ui-row-pin')).toBe(true);
});

test('不挡排序与只看这一列：钉跟着行走、十字对数，既有手感照常', () => {
  let t;
  const g = load(body => {
    t = makeTable(body, ['门店', '昨日营收'], [
      ['广州1店', '¥9,000'], ['上海1店', '¥12,000'], ['北京1店', '¥7,000'],
    ]);
  }, true); // 减少动态下照样能钉，只是上色静止
  clickPin(g, t, t.trs[0]); // 钉广州1店
  expect(ev(g, 'uiSortDo')(t.ths[1])).toBe('sort-desc');
  expect(t.tbody.children.slice(1).map(tr => tr.children[0].textContent))
    .toEqual(['上海1店', '广州1店', '北京1店']);
  // 排完顺序，钉还跟着广州1店那一行
  expect(t.tbody.children[2].classList.contains('ui-row-pin')).toBe(true);
  expect(t.tbody.children[1].classList.contains('ui-row-pin')).toBe(false);
  // 只看营收那一列照常，钉住的行不被冲掉
  expect(ev(g, 'uiFocusOnClick')({
    target: t.eye(t.ths[1]), stopPropagation() {}, preventDefault() {},
  })).toBe('focus-col-1');
  expect(t.tbody.children[2].classList.contains('ui-row-pin')).toBe(true);
  expect(t.tbody.children[2].children[1].classList.contains('ui-focus-col')).toBe(true);
  expect(ev(g, 'IMMERSION_UI_READY')).toBe(true);
  expect(ev(g, 'typeof uiInstallFocusCol')).toBe('function'); // v2.86 只看一列照常
  expect(ev(g, 'typeof uiInstallColResize')).toBe('function'); // v2.84 列宽照常
  expect(ev(g, 'typeof uiInstallDensity')).toBe('function'); // v2.83 疏密照常
  expect(ev(g, 'typeof uiInstallSortHead')).toBe('function'); // v2.82 排序照常
  expect(ev(g, 'typeof uiInstallTableHead')).toBe('function'); // v2.81 表头照常
  expect(BLOCK.length).toBeGreaterThan(1000);
});
