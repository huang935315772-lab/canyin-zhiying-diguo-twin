/* v2.82 界面手感：账表点表头排顺序（immersion-ui.js）。
 * 锁六件事——能点的表头挂金箭头与人话说明（空表头/带按钮/
 * 跨列/行太少的不挂）；钱这类数第一下从大到小、名字第一下
 * 从小到大，第二下倒过来，第三下恢复原样；合计行钉表底、
 * 空格沉底；¥/万/亿/%/日期/在岗分数都认得准；只挪行不改
 * 字、不绑按键、不落存档键、减少动态静止；样式只注入一次，
 * 既有几版手感照常。 */
import { test, expect } from 'vitest';
import { createContext, runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const SRC = fs.readFileSync(
  path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', 'immersion-ui.js'), 'utf8');
const BLOCK = SRC.slice(SRC.indexOf('/* ---------- v2.82 界面手感'),
  SRC.indexOf('/* ---------- v2.81 界面手感'));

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

/* 造一张账表：heads 是表头字（或 {t,colspan,btn}），rows 是每行格子字 */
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
      if (h.title) th.title = h.title;
    }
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
  if (opts.tot) {
    const tr = fakeEl('tr');
    tr.className = 'tot';
    opts.tot.forEach(c => { const td = fakeEl('td'); td.textContent = c; tr.appendChild(td); });
    tbody.appendChild(tr);
    trs.push(tr);
  }
  body.appendChild(table);
  const order = () => tbody.children.slice(1)
    .map(tr => tr.children[0].textContent);
  return { table, tbody, ths, trs, order };
}

test('样式只注入一次：深蓝金箭头、减少动态静止，重复注入不叠', () => {
  const g = load();
  const styles = g.head.children.filter(c => c.id === 'uiSortStyle');
  expect(styles.length).toBe(1);
  const css = styles[0].textContent;
  expect(css).toContain('table.pl th.ui-sortable{cursor:pointer');
  expect(css).toContain('content:" ▲"');
  expect(css).toContain('content:" ▼"');
  expect(css).toContain('color:#F5C86B');
  expect(css).toContain('@media (prefers-reduced-motion:reduce){table.pl th.ui-sortable{transition:none}}');
  expect(css).not.toContain('animation');
  expect(ev(g, 'uiInstallSortHead()')).toBe(false);
  expect(g.head.children.filter(c => c.id === 'uiSortStyle').length).toBe(1);
  expect(g.handlers.some(h => h.type === 'click' && h.fn.name === 'uiSortOnClick')).toBe(true);
  expect(SRC.indexOf('v2.82 界面手感')).toBeLessThan(SRC.indexOf('v2.81 界面手感'));
  expect(SRC.match(/function uiInstallSortHead/g).length).toBe(1);
});

test('能点的表头才挂箭头：空表头/带按钮/跨列/行太少/非账表都不挂', () => {
  let t, small, other;
  const g = load(body => {
    t = makeTable(body,
      ['门店', { t: '营收', title: '昨日结算数' }, '', { t: '操作', btn: true }, { t: '跨列', colspan: 2 }],
      [['广州1店', '¥9,000', '', '', ''], ['上海1店', '¥12,000', '', '', '']]);
    small = makeTable(body, ['门店', '营收'], [['广州1店', '¥9,000']]);
    other = makeTable(body, ['门店', '营收'],
      [['广州1店', '¥9,000'], ['上海1店', '¥12,000']], { cls: 'cpTbl' });
  });
  expect(t.ths[0].classList.contains('ui-sortable')).toBe(true);
  expect(t.ths[0].title).toBe('点一下按这一列排');
  expect(t.ths[1].classList.contains('ui-sortable')).toBe(true);
  expect(t.ths[1].title).toBe('昨日结算数'); // 别人写的说明不盖掉
  expect(t.ths[2].classList.contains('ui-sortable')).toBe(false);
  expect(t.ths[3].classList.contains('ui-sortable')).toBe(false);
  expect(t.ths[4].classList.contains('ui-sortable')).toBe(false);
  expect(small.ths[0].classList.contains('ui-sortable')).toBe(false);
  expect(other.ths[0].classList.contains('ui-sortable')).toBe(false);
  // 重复扫描不叠、不改
  ev(g, 'uiSortScan()'); ev(g, 'uiSortScan()');
  expect(t.ths[0].title).toBe('点一下按这一列排');
  expect(t.order()).toEqual(['广州1店', '上海1店']); // 挂箭头不动行
});

test('钱第一下从大到小、第二下倒过来、第三下恢复原样，合计钉底、空格沉底', () => {
  let t;
  const g = load(body => {
    t = makeTable(body, ['门店', '昨日营收', '净利率'], [
      ['广州1店', '¥9,800', '12.5%'],
      ['上海1店', '¥1.2万', '9.0%'],
      ['北京1店', '—', '—'],
      ['深圳1店', '¥21,000', '-3.2%'],
    ], { tot: ['已入账合计', '¥42,800', '8.1%'] });
  });
  const before = t.tbody.children.map(tr => tr.children.map(c => c.textContent).join('|'));
  expect(ev(g, 'uiSortDo')(t.ths[1])).toBe('sort-desc');
  expect(t.order()).toEqual(['深圳1店', '上海1店', '广州1店', '北京1店', '已入账合计']);
  expect(t.ths[1].classList.contains('ui-sort-desc')).toBe(true);
  expect(t.ths[1].attrs['aria-sort']).toBe('descending');
  expect(t.ths[1].title).toBe('再点一下倒过来排');
  expect(ev(g, 'uiSortDo')(t.ths[1])).toBe('sort-asc');
  expect(t.order()).toEqual(['广州1店', '上海1店', '深圳1店', '北京1店', '已入账合计']);
  expect(t.ths[1].classList.contains('ui-sort-asc')).toBe(true);
  expect(t.ths[1].classList.contains('ui-sort-desc')).toBe(false);
  expect(t.ths[1].title).toBe('再点一下恢复原来的顺序');
  expect(ev(g, 'uiSortDo')(t.ths[1])).toBe('sort-restore');
  expect(t.order()).toEqual(['广州1店', '上海1店', '北京1店', '深圳1店', '已入账合计']);
  expect(t.ths[1].classList.contains('ui-sort-asc')).toBe(false);
  expect(t.ths[1].attrs['aria-sort']).toBeUndefined();
  expect(t.ths[1].title).toBe('点一下按这一列排');
  // 只挪行：每行格子字原样，整表字一个没变
  const after = t.tbody.children.map(tr => tr.children.map(c => c.textContent).join('|'));
  expect(after.slice().sort()).toEqual(before.slice().sort());
});

test('名字第一下从小到大；换一列排时旧箭头收起；负数与百分比排得对', () => {
  let t;
  const g = load(body => {
    t = makeTable(body, ['门店', '净利率'], [
      ['深圳1店', '-3.2%'],
      ['广州1店', '12.5%'],
      ['北京1店', '0.5%'],
    ]);
  });
  expect(ev(g, 'uiSortDo')(t.ths[0])).toBe('sort-asc');
  expect(t.order()).toEqual(['北京1店', '广州1店', '深圳1店']);
  expect(ev(g, 'uiSortDo')(t.ths[1])).toBe('sort-desc');
  expect(t.order()).toEqual(['广州1店', '北京1店', '深圳1店']);
  expect(t.ths[0].classList.contains('ui-sort-asc')).toBe(false);
  expect(t.ths[0].attrs['aria-sort']).toBeUndefined();
  expect(t.ths[1].classList.contains('ui-sort-desc')).toBe(true);
});

test('格子拆数认得准：万/亿/千、括号负数、日期、在岗分数、空态行整表不排', () => {
  const g = load();
  const v = s => ev(g, 'uiSortValue')(s);
  expect(v('¥1,234').n).toBe(1234);
  expect(v('¥1.2万').n).toBe(12000);
  expect(v('3.5亿').n).toBe(350000000);
  expect(v('-¥3,200').n).toBe(-3200);
  expect(v('(¥3,200)').n).toBe(-3200);
  expect(v('+3.2%').n).toBe(3.2);
  expect(v('86,240').n).toBe(86240);
  expect(v('2026-12-14').n).toBe(20261214);
  expect(v('2026年12月').n).toBe(20261200);
  expect(v('12/14').n).toBeCloseTo(12 / 14);
  expect(v('—').empty).toBe(true);
  expect(v('').empty).toBe(true);
  expect(v('营业中').n).toBeNull();
  expect(v('¥64 · 含茶位').n).toBeNull(); // 拿不准按字比，不硬拆
  // 空态跨列行在表里：整表不挂不排，免得排乱
  const t = makeTable(g.body, ['门店', '营收'], [
    [{ t: '今天还没有结清的单', colspan: 2 }],
  ]);
  expect(ev(g, 'uiSortScan()')).toBe(0);
  expect(ev(g, 'uiSortDo')(t.ths[0])).toBeNull();
});

test('点法：点表头里的字排、点按钮/数据行/别的表不管，不抢按键', () => {
  let t, other;
  const g = load(body => {
    t = makeTable(body, ['门店', '营收'], [
      ['广州1店', '¥9,000'], ['上海1店', '¥12,000'], ['北京1店', '¥7,000'],
    ]);
    other = makeTable(body, ['门店', '营收'], [
      ['广州1店', '¥9,000'], ['上海1店', '¥12,000'],
    ], { cls: 'cpTbl' });
  });
  const click = ev(g, 'uiSortOnClick');
  const span = fakeEl('span'); span.textContent = '营收';
  t.ths[1].appendChild(span);
  expect(click({ target: span })).toBe('sort-desc');
  expect(t.order()).toEqual(['上海1店', '广州1店', '北京1店']);
  const btn = fakeEl('button'); t.ths[1].appendChild(btn);
  expect(click({ target: btn })).toBeNull();
  expect(click({ target: t.trs[0].children[0] })).toBeNull(); // 数据行
  expect(click({ target: other.ths[1] })).toBeNull(); // 非账表
  expect(click({ target: g.body })).toBeNull();
  expect(g.handlers.filter(h => h.type === 'keydown')
    .every(h => !/^uiSort/.test(h.fn.name))).toBe(true);
  expect(BLOCK).not.toMatch(/keydown|Escape|localStorage|sessionStorage/);
});

test('减少动态静止、不落键、不动既有入口、新增文案无架构词', () => {
  let t;
  const g = load(body => {
    t = makeTable(body, ['门店', '营收'], [
      ['广州1店', '¥9,000'], ['上海1店', '¥12,000'],
    ]);
  }, true);
  expect(ev(g, 'uiSortDo')(t.ths[1])).toBe('sort-desc');
  expect(t.order()).toEqual(['上海1店', '广州1店']);
  expect(ev(g, 'IMMERSION_UI_READY')).toBe(true);
  expect(ev(g, 'typeof uiInstallTableHead')).toBe('function'); // v2.81 手感照常
  expect(ev(g, 'typeof uiInstallStepBtn')).toBe('function'); // v2.80 手感照常
  expect(ev(g, 'typeof uiInstallClearBtn')).toBe('function'); // v2.79 手感照常
  expect(ev(g, 'typeof uiInstallBackTop')).toBe('function'); // v2.78 手感照常
  expect(BLOCK.length).toBeGreaterThan(1000);
  for (const w of ['三层架构', 'GOAP', 'Utility AI', '决策引擎', '规则引擎', '状态机', 'LLM',
    '内部模型', '模型口径', '指挥中心', '工作台皮肤', '还没接上', '未接入']) {
    expect(BLOCK, w).not.toContain(w);
  }
});
