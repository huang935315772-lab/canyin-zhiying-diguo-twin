/* v2.84 界面手感：账表列宽拖一拖（immersion-ui.js）。
 * 锁五件事——能拖的表头右边挂细金边（空表头/带按钮/跨列/
 * 形状对不上的表/非账表不挂）；按住拖列跟着宽窄走、窄不
 * 过 56 宽不过 480，格子里的字与数一个不动；拖过的宽窄只
 * 记在这一页，同表重画摆回去、双击恢复并忘掉；拖完那一下
 * 不触发点表头排顺序；不绑按键、不落存档键、减少动态静止，
 * 样式只注入一次，既有几版手感照常。 */
import { test, expect } from 'vitest';
import { createContext, runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const SRC = fs.readFileSync(
  path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', 'immersion-ui.js'), 'utf8');
const BLOCK = SRC.slice(SRC.indexOf('/* ---------- v2.84 界面手感'),
  SRC.indexOf('/* ---------- v2.83 界面手感'));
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
    if (typeof h === 'string') th.textContent = h;
    else {
      th.textContent = h.t || '';
      if (h.colspan) th.colSpan = h.colspan;
      if (h.btn) th.appendChild(fakeEl('button'));
    }
    th.offsetWidth = 140;
    headRow.appendChild(th);
    return th;
  });
  tbody.appendChild(headRow);
  const trs = rows.map(cells => {
    const tr = fakeEl('tr');
    cells.forEach(c => {
      const td = fakeEl('td');
      if (c && typeof c === 'object') { td.textContent = c.t; if (c.colspan) td.colSpan = c.colspan; }
      else td.textContent = c;
      tr.appendChild(td);
    });
    tbody.appendChild(tr);
    return tr;
  });
  body.appendChild(table);
  const grip = th => th.children.find(c => c._cls.has('ui-col-grip')) || null;
  return { table, tbody, ths, trs, grip };
}

test('样式只注入一次：细金边、减少动态静止，不绑按键不落存档键', () => {
  const g = load();
  const styles = g.head.children.filter(c => c.id === 'uiColStyle');
  expect(styles.length).toBe(1);
  const css = styles[0].textContent;
  expect(css).toContain('table.pl th .ui-col-grip{position:absolute');
  expect(css).toContain('cursor:col-resize');
  expect(css).toContain('@media (prefers-reduced-motion:reduce){table.pl th .ui-col-grip::after{transition:none}}');
  expect(css).not.toContain('animation');
  expect(ev(g, 'uiInstallColResize()')).toBe(false);
  expect(g.head.children.filter(c => c.id === 'uiColStyle').length).toBe(1);
  expect(g.handlers.some(h => h.type === 'mousedown' && h.fn.name === 'uiColOnDown' && h.capture === true)).toBe(true);
  expect(BLOCK).not.toMatch(/keydown|localStorage|sessionStorage/);
  expect(BLOCK).not.toContain('GAME');
  expect(BLOCK).not.toMatch(ARCH_WORDS);
  expect(SRC.indexOf('v2.84 界面手感')).toBeLessThan(SRC.indexOf('v2.83 界面手感'));
  expect(SRC.match(/function uiInstallColResize/g).length).toBe(1);
});

test('能拖的列才挂细金边：空表头/带按钮/跨列/空态行/非账表都不挂', () => {
  let t, empty, other;
  const g = load(body => {
    t = makeTable(body,
      ['门店', '昨日营收', '', { t: '操作', btn: true }, { t: '跨列', colspan: 2 }],
      [['广州1店', '¥9,000', '', '', ''], ['上海1店', '¥12,000', '', '', '']]);
    empty = makeTable(body, ['门店', '营收'], [[{ t: '今天还没有结清的单', colspan: 2 }]]);
    other = makeTable(body, ['门店', '营收'],
      [['广州1店', '¥9,000']], { cls: 'cpTbl' });
  });
  expect(t.grip(t.ths[0])).not.toBeNull();
  expect(t.grip(t.ths[1])).not.toBeNull();
  expect(t.grip(t.ths[0]).title).toBe('拖动改这一列的宽，双击恢复原样');
  expect(t.grip(t.ths[2])).toBeNull();
  expect(t.grip(t.ths[3])).toBeNull();
  expect(t.grip(t.ths[4])).toBeNull();
  expect(empty.grip(empty.ths[0])).toBeNull();
  expect(other.grip(other.ths[0])).toBeNull();
  // 表头原话一个字没变，重复扫描不叠第二道边
  expect(t.ths[0].textContent).toBe('门店');
  expect(ev(g, 'uiColScan()')).toBe(0);
  expect(t.ths[0].children.filter(c => c._cls.has('ui-col-grip')).length).toBe(1);
});

test('按住拖列跟着走：宽窄封顶、字与数不动、松手后不再跟', () => {
  let t;
  const g = load(body => {
    t = makeTable(body, ['门店', '昨日营收'], [
      ['广州1店', '¥9,800'], ['上海1店', '¥12,000'],
    ]);
  });
  const grip = t.grip(t.ths[1]);
  const before = t.tbody.children.map(tr => tr.children.map(c => c.textContent).join('|'));
  expect(ev(g, 'uiColOnDown')({ target: grip, button: 0, clientX: 200, preventDefault() {} }))
    .toBe('col-drag-start');
  expect(g.body.classList.contains('ui-col-resizing')).toBe(true);
  expect(ev(g, 'uiColOnMove')({ clientX: 260 })).toBe('col-width-200');
  expect(t.ths[1].style.width).toBe('200px');
  expect(t.trs[0].children[1].style.width).toBe('200px');
  expect(t.trs[1].children[1].style.minWidth).toBe('200px');
  expect(t.ths[0].style.width).toBeUndefined(); // 别的列不动
  // 拖过头封顶：最宽 480、最窄 56
  expect(ev(g, 'uiColOnMove')({ clientX: 2000 })).toBe('col-width-480');
  expect(ev(g, 'uiColOnMove')({ clientX: -2000 })).toBe('col-width-56');
  expect(ev(g, 'uiColOnUp')()).toBe('col-drag-end');
  expect(g.body.classList.contains('ui-col-resizing')).toBe(false);
  expect(ev(g, 'uiColOnMove')({ clientX: 400 })).toBeNull(); // 松手后不跟
  expect(t.ths[1].style.width).toBe('56px');
  const after = t.tbody.children.map(tr => tr.children.map(c => c.textContent).join('|'));
  expect(after).toEqual(before);
  // 右键按下、点在表头字上都不开拖（点字照常排顺序）
  expect(ev(g, 'uiColOnDown')({ target: grip, button: 2, clientX: 200 })).toBeNull();
  expect(ev(g, 'uiColOnDown')({ target: t.ths[1], button: 0, clientX: 200 })).toBeNull();
});

test('拖过的宽窄记在这一页：同表重画摆回去，双击恢复并忘掉', () => {
  let t;
  const g = load(body => {
    t = makeTable(body, ['门店', '昨日营收'], [
      ['广州1店', '¥9,800'], ['上海1店', '¥12,000'],
    ]);
  });
  const grip = t.grip(t.ths[0]);
  ev(g, 'uiColOnDown')({ target: grip, button: 0, clientX: 100, preventDefault() {} });
  ev(g, 'uiColOnMove')({ clientX: 180 }); // 140 -> 220
  ev(g, 'uiColOnUp')();
  // 同一张表重画（新表、同表头）：扫描后自动摆回 220
  const t2 = makeTable(g.body, ['门店', '昨日营收'], [['北京1店', '¥7,000']]);
  ev(g, 'uiColScan()');
  expect(t2.ths[0].style.width).toBe('220px');
  expect(t2.trs[0].children[0].style.width).toBe('220px');
  expect(t2.ths[1].style.width).toBeUndefined();
  // 表头不一样的表不沾
  const t3 = makeTable(g.body, ['员工', '月薪'], [['林静姝', '¥9,000']]);
  ev(g, 'uiColScan()');
  expect(t3.ths[0].style.width).toBeUndefined();
  // 双击细金边恢复原样，之后重画也不再摆回来
  expect(ev(g, 'uiColOnDblClick')({ target: t2.grip(t2.ths[0]), stopPropagation() {}, preventDefault() {} }))
    .toBe('col-reset');
  expect(t2.ths[0].style.width).toBe('');
  expect(t2.trs[0].children[0].style.width).toBe('');
  const t4 = makeTable(g.body, ['门店', '昨日营收'], [['深圳1店', '¥8,000']]);
  ev(g, 'uiColScan()');
  expect(t4.ths[0].style.width).toBeUndefined();
});

test('拖完那一下不排顺序，点表头字照常排；既有手感照常', () => {
  let t;
  const g = load(body => {
    t = makeTable(body, ['门店', '昨日营收'], [
      ['广州1店', '¥9,000'], ['上海1店', '¥12,000'], ['北京1店', '¥7,000'],
    ]);
  }, true); // 减少动态下照样能拖，只是金边静止
  const order = () => t.trs.map(tr => tr.children[0].textContent);
  let stopped = false;
  expect(ev(g, 'uiColOnClick')({
    target: t.grip(t.ths[1]),
    stopPropagation() { stopped = true; }, preventDefault() {},
  })).toBe('col-click-block');
  expect(stopped).toBe(true);
  expect(order()).toEqual(['广州1店', '上海1店', '北京1店']);
  // 点表头本身不拦，排序照常（钱从大到小）
  expect(ev(g, 'uiColOnClick')({ target: t.ths[1] })).toBeNull();
  expect(ev(g, 'uiSortDo')(t.ths[1])).toBe('sort-desc');
  expect(t.tbody.children.slice(1).map(tr => tr.children[0].textContent))
    .toEqual(['上海1店', '广州1店', '北京1店']);
  expect(ev(g, 'IMMERSION_UI_READY')).toBe(true);
  expect(ev(g, 'typeof uiInstallDensity')).toBe('function'); // v2.83 疏密照常
  expect(ev(g, 'typeof uiInstallSortHead')).toBe('function'); // v2.82 排序照常
  expect(ev(g, 'typeof uiInstallTableHead')).toBe('function'); // v2.81 表头照常
  expect(ev(g, 'typeof uiInstallBackTop')).toBe('function'); // v2.78 回页首照常
  expect(BLOCK.length).toBeGreaterThan(1000);
});
