/* v2.86 界面手感：账表只看这一列（immersion-ui.js）。
 * 锁五件事——能看的列标题旁挂小圆钮（空标题/带按钮/跨列/
 * 空态行/非账表不挂）；点一颗只亮这一列、别的列淡下去，
 * 格子里的字与数一个不动，点别的列换过去、再点同一颗
 * 恢复整表；点小圆钮不排顺序，点标题排序、拖细金边改
 * 列宽照常（小圆钮是空字，不挡这两样）；只记在这一张表
 * 上，重画的新表回到整表；不绑按键、不落存档键、减少
 * 动态静止，样式只注入一次，既有几版手感照常。 */
import { test, expect } from 'vitest';
import { createContext, runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const SRC = fs.readFileSync(
  path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', 'immersion-ui.js'), 'utf8');
const BLOCK = SRC.slice(SRC.indexOf('/* ---------- v2.86 界面手感'),
  SRC.indexOf('/* ---------- v2.84 界面手感'));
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
  const eye = th => th.children.find(c => c._cls.has('ui-focus-eye')) || null;
  const grip = th => th.children.find(c => c._cls.has('ui-col-grip')) || null;
  return { table, tbody, ths, trs, eye, grip };
}

test('样式只注入一次：小圆钮、亮列淡列、减少动态静止，不绑按键不落存档键', () => {
  const g = load();
  const styles = g.head.children.filter(c => c.id === 'uiFocusStyle');
  expect(styles.length).toBe(1);
  const css = styles[0].textContent;
  expect(css).toContain('table.pl th .ui-focus-eye{');
  expect(css).toContain('table.pl td.ui-focus-dim{opacity:.3}');
  expect(css).toContain('@media (prefers-reduced-motion:reduce)');
  expect(css).toContain('transition:none');
  expect(css).not.toContain('animation');
  expect(ev(g, 'uiInstallFocusCol()')).toBe(false);
  expect(g.head.children.filter(c => c.id === 'uiFocusStyle').length).toBe(1);
  expect(g.handlers.some(h => h.type === 'click' && h.fn.name === 'uiFocusOnClick' && h.capture === true)).toBe(true);
  expect(BLOCK).not.toMatch(/keydown|localStorage|sessionStorage/);
  expect(BLOCK).not.toContain('GAME');
  expect(BLOCK).not.toMatch(ARCH_WORDS);
  expect(SRC.indexOf('v2.86 界面手感')).toBeLessThan(SRC.indexOf('v2.84 界面手感'));
  expect(SRC.match(/function uiInstallFocusCol/g).length).toBe(1);
});

test('能看的列才挂小圆钮：空标题/带按钮/跨列/空态行/非账表都不挂', () => {
  let t, empty, other;
  const g = load(body => {
    t = makeTable(body,
      ['门店', '昨日营收', '', { t: '操作', btn: true }, { t: '跨列', colspan: 2 }],
      [['广州1店', '¥9,000', '', '', ''], ['上海1店', '¥12,000', '', '', '']]);
    empty = makeTable(body, ['门店', '营收'], [[{ t: '今天还没有结清的单', colspan: 2 }]]);
    other = makeTable(body, ['门店', '营收'],
      [['广州1店', '¥9,000']], { cls: 'cpTbl' });
  });
  expect(t.eye(t.ths[0])).not.toBeNull();
  expect(t.eye(t.ths[1])).not.toBeNull();
  expect(t.eye(t.ths[0]).title).toBe('只看这一列');
  expect(t.eye(t.ths[0]).textContent).toBe(''); // 空字，不改标题原话
  expect(t.eye(t.ths[2])).toBeNull();
  expect(t.eye(t.ths[3])).toBeNull();
  expect(t.eye(t.ths[4])).toBeNull();
  expect(empty.eye(empty.ths[0])).toBeNull();
  expect(other.eye(other.ths[0])).toBeNull();
  expect(t.ths[0].textContent).toBe('门店');
  expect(ev(g, 'uiFocusScan()')).toBe(0); // 重复扫描不叠第二颗
  expect(t.ths[0].children.filter(c => c._cls.has('ui-focus-eye')).length).toBe(1);
});

test('点一颗只亮这一列、别的淡下去，换列跟走、再点恢复，字与数不动', () => {
  let t;
  const g = load(body => {
    t = makeTable(body, ['门店', '昨日营收', '客流'], [
      ['广州1店', '¥9,800', '320'], ['上海1店', '¥12,000', '410'],
      ['合计', '¥21,800', '730'],
    ]);
  });
  const before = t.tbody.children.map(tr => tr.children.map(c => c.textContent).join('|'));
  let stopped = false;
  expect(ev(g, 'uiFocusOnClick')({
    target: t.eye(t.ths[1]),
    stopPropagation() { stopped = true; }, preventDefault() {},
  })).toBe('focus-col-1');
  expect(stopped).toBe(true); // 拦下这一下，不顺带排顺序
  expect(t.ths[1].classList.contains('ui-focus-col')).toBe(true);
  expect(t.ths[0].classList.contains('ui-focus-dim')).toBe(true);
  expect(t.trs[0].children[1].classList.contains('ui-focus-col')).toBe(true);
  expect(t.trs[0].children[0].classList.contains('ui-focus-dim')).toBe(true);
  expect(t.trs[1].children[2].classList.contains('ui-focus-dim')).toBe(true);
  expect(t.trs[2].children[1].classList.contains('ui-focus-col')).toBe(true); // 合计行跟着
  expect(t.eye(t.ths[1]).classList.contains('ui-focus-on')).toBe(true);
  expect(t.eye(t.ths[1]).title).toBe('正在只看这一列，再点恢复整表');
  expect(t.eye(t.ths[0]).title).toBe('只看这一列');
  // 点别的列换过去
  expect(ev(g, 'uiFocusOnClick')({ target: t.eye(t.ths[2]), stopPropagation() {}, preventDefault() {} }))
    .toBe('focus-col-2');
  expect(t.trs[0].children[2].classList.contains('ui-focus-col')).toBe(true);
  expect(t.trs[0].children[1].classList.contains('ui-focus-dim')).toBe(true);
  expect(t.eye(t.ths[1]).classList.contains('ui-focus-on')).toBe(false);
  // 再点同一颗恢复整表
  expect(ev(g, 'uiFocusOnClick')({ target: t.eye(t.ths[2]), stopPropagation() {}, preventDefault() {} }))
    .toBe('focus-off');
  t.tbody.children.forEach(tr => tr.children.forEach(c => {
    expect(c.classList.contains('ui-focus-col')).toBe(false);
    expect(c.classList.contains('ui-focus-dim')).toBe(false);
  }));
  expect(t.eye(t.ths[2]).title).toBe('只看这一列');
  const after = t.tbody.children.map(tr => tr.children.map(c => c.textContent).join('|'));
  expect(after).toEqual(before);
  // 点标题、点数据行不归它管
  expect(ev(g, 'uiFocusOnClick')({ target: t.ths[1] })).toBeNull();
  expect(ev(g, 'uiFocusOnClick')({ target: t.trs[0].children[1] })).toBeNull();
});

test('只记在这一张表上：重画的新表回到整表，两张表互不沾', () => {
  let t;
  const g = load(body => {
    t = makeTable(body, ['门店', '昨日营收'], [
      ['广州1店', '¥9,800'], ['上海1店', '¥12,000'],
    ]);
  });
  ev(g, 'uiFocusOnClick')({ target: t.eye(t.ths[1]), stopPropagation() {}, preventDefault() {} });
  const t2 = makeTable(g.body, ['门店', '昨日营收'], [['北京1店', '¥7,000'], ['深圳1店', '¥8,000']]);
  ev(g, 'uiFocusScan()');
  expect(t2.eye(t2.ths[1])).not.toBeNull();
  expect(t2.trs[0].children[1].classList.contains('ui-focus-col')).toBe(false);
  expect(t2.trs[0].children[0].classList.contains('ui-focus-dim')).toBe(false);
  // 原表还亮着，扫描摆明暗不打架
  expect(t.trs[0].children[1].classList.contains('ui-focus-col')).toBe(true);
});

test('不挡排序与拖列宽：点标题照常排、细金边照常拖，既有手感照常', () => {
  let t;
  const g = load(body => {
    t = makeTable(body, ['门店', '昨日营收'], [
      ['广州1店', '¥9,000'], ['上海1店', '¥12,000'], ['北京1店', '¥7,000'],
    ]);
  }, true); // 减少动态下照样能只看一列，只是明暗静止
  // 小圆钮挂上后，排序与细金边都还在
  expect(t.grip(t.ths[1])).not.toBeNull();
  ev(g, 'uiFocusOnClick')({ target: t.eye(t.ths[1]), stopPropagation() {}, preventDefault() {} });
  expect(ev(g, 'uiSortDo')(t.ths[1])).toBe('sort-desc');
  expect(t.tbody.children.slice(1).map(tr => tr.children[0].textContent))
    .toEqual(['上海1店', '广州1店', '北京1店']);
  // 排完顺序，只看的那一列还亮着
  expect(t.tbody.children[1].children[1].classList.contains('ui-focus-col')).toBe(true);
  expect(t.tbody.children[1].children[0].classList.contains('ui-focus-dim')).toBe(true);
  // 拖列宽照常
  expect(ev(g, 'uiColOnDown')({ target: t.grip(t.ths[1]), button: 0, clientX: 200, preventDefault() {} }))
    .toBe('col-drag-start');
  expect(ev(g, 'uiColOnMove')({ clientX: 260 })).toBe('col-width-200');
  expect(ev(g, 'uiColOnUp')()).toBe('col-drag-end');
  expect(ev(g, 'IMMERSION_UI_READY')).toBe(true);
  expect(ev(g, 'typeof uiInstallColResize')).toBe('function'); // v2.84 列宽照常
  expect(ev(g, 'typeof uiInstallDensity')).toBe('function'); // v2.83 疏密照常
  expect(ev(g, 'typeof uiInstallSortHead')).toBe('function'); // v2.82 排序照常
  expect(ev(g, 'typeof uiInstallTableHead')).toBe('function'); // v2.81 表头照常
  expect(BLOCK.length).toBeGreaterThan(1000);
});
