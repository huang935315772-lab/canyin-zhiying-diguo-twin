/* twin v4.11 界面组：总部徽标名单里「按急事排一
 * 排」——接着 v4.06 有事名单、v4.07 只看没看过的、
 * v4.08 清看过标记、v4.10 只看最急的五张，名单头
 * 那一行多一枚切换钮：点下去卡名钮按急重排（逾期
 * 停业处罚欠费最重），再点恢复原先后；与只看没看
 * 过、只看最急五张叠着用不打架；没哪张有事时按不
 * 动直说不用排；纯显示不落键、弹层开让开、计数同
 * 步、44px；chain411a/chain411b/asset411 新卡登记
 * 归经营门店那摊、加固置顶。 */
import { test, expect } from 'vitest';
import { createContext, runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const SRC406 = fs.readFileSync(path.join(SB, 'ui406.js'), 'utf8');
const SRC407 = fs.readFileSync(path.join(SB, 'ui407.js'), 'utf8');
const SRC408 = fs.readFileSync(path.join(SB, 'ui408.js'), 'utf8');
const SRC410 = fs.readFileSync(path.join(SB, 'ui410.js'), 'utf8');
const SRC = fs.readFileSync(path.join(SB, 'ui411.js'), 'utf8');

function matchOne(el, s) {
  s = s.trim().split(/\s+/).pop();
  const nots = [...s.matchAll(/:not\(([^)]*)\)/g)].map(m => m[1]);
  s = s.replace(/:not\([^)]*\)/g, '');
  if (nots.some(n => matchOne(el, n))) return false;
  if (s[0] === '#') return el.id === s.slice(1);
  if (s[0] === '.') return String(el.className).split(' ').includes(s.slice(1));
  if (s[0] === '[') {
    const conds = [...s.matchAll(/\[([a-z-]+)([$^]?=)"([^"]*)"\]/g)];
    return conds.length > 0 && conds.every(([, attr, op, val]) => {
      const got = attr === 'id' ? String(el.id) : String(el.attrs[attr] ?? '');
      return op === '$=' ? got.endsWith(val)
        : op === '^=' ? got.startsWith(val) : got === val;
    });
  }
  return String(el.tagName).toLowerCase() === s.toLowerCase();
}
function matches(el, sel) {
  return String(sel).split(',').some(s => matchOne(el, s));
}
function fakeEl(tag) {
  const el = { tagName: (tag || 'div').toUpperCase(), id: '',
    className: '', textContent: '', children: [], style: {},
    attrs: {}, listeners: {}, parentNode: null, dataset: {},
    offsetHeight: 0, offsetWidth: 0, offsetTop: 0, scrollTop: 0,
    appendChild(c) { c.parentNode = el; el.children.push(c); return c; },
    removeChild(c) {
      const i = el.children.indexOf(c);
      if (i >= 0) el.children.splice(i, 1);
      c.parentNode = null; return c;
    },
    insertBefore(c, ref) {
      const i = ref ? el.children.indexOf(ref) : -1;
      if (c.parentNode) {
        const j = c.parentNode.children.indexOf(c);
        if (j >= 0) c.parentNode.children.splice(j, 1);
      }
      if (i >= 0) el.children.splice(i, 0, c); else el.children.push(c);
      c.parentNode = el; return c;
    },
    setAttribute(k, v) { el.attrs[k] = v; },
    getAttribute(k) { return k in el.attrs ? el.attrs[k] : null; },
    removeAttribute(k) { delete el.attrs[k]; },
    addEventListener(t, fn) {
      (el.listeners[t] = el.listeners[t] || []).push(fn);
    },
    fire(t, ev) {
      (el.listeners[t] || []).slice().forEach(fn => fn(ev || {}));
    },
    click() { el.fire('click', { target: el }); },
    focus() { el.focused = true; },
    scrollIntoView(opts) { el.scrolled = opts || true; },
    querySelectorAll(sel) {
      const out = [];
      const walk = node => {
        for (const c of node.children) {
          if (matches(c, sel)) out.push(c);
          walk(c);
        }
      };
      walk(el); return out;
    },
    querySelector(sel) { return el.querySelectorAll(sel)[0] || null; },
  };
  Object.defineProperty(el, 'nextSibling', {
    get: () => {
      if (!el.parentNode) return null;
      const sibs = el.parentNode.children;
      return sibs[sibs.indexOf(el) + 1] || null;
    } });
  return el;
}
function card(id, title, body) {
  const c = fakeEl('div'); c.id = id;
  const inner = fakeEl('div'); inner.className = 'miniCard';
  const h = fakeEl('h4'); h.textContent = title; inner.appendChild(h);
  const b = fakeEl('div'); b.textContent = body || '正文';
  inner.appendChild(b);
  const cb = fakeEl('div');
  cb.id = id.replace(/Box$/, 'CardBox');
  cb.textContent = body || '正文';
  inner.appendChild(cb);
  c.appendChild(inner);
  c.textContent = title + (body || '正文');
  return c;
}
function load() {
  const head = fakeEl('head');
  const sheetBody = fakeEl('div'); sheetBody.id = 'sheetBody';
  const bar = fakeEl('div'); bar.id = 'hqsplit370Bar';
  const inner = fakeEl('div'); inner.textContent = '分组';
  bar.appendChild(inner); sheetBody.appendChild(bar);
  const extra = fakeEl('div');
  const find = id => (sheetBody.id === id ? sheetBody : null) ||
    sheetBody.querySelectorAll('#' + id)[0] ||
    extra.querySelectorAll('#' + id)[0] ||
    head.children.find(c => c.id === id) || null;
  const document = { head, createElement: t => fakeEl(t),
    getElementById: find, activeElement: null,
    querySelectorAll: sel => sheetBody.querySelectorAll(sel)
      .concat(extra.querySelectorAll(sel)) };
  const ctx = { console, document, setInterval: () => 0,
    setTimeout: (fn) => { fn(); return 0; },
    matchMedia: () => ({ matches: false }),
    _hqsplit370Known: {},
    ui404Classify: id => (id === 'chain404aBox' ? 'ops' : ''),
    ui403Classify: id => (id === 'chain403aBox' ? 'ops' : ''),
    ui402Classify: id => (id === 'chain402aBox' ? 'ops' : ''),
    ui401Classify: id => (id === 'orgAlignBox' ? 'people' : ''),
    ui400Classify: id => (id === 'chain400aBox' ? 'ops' : '') };
  createContext(ctx);
  runInContext(SRC406, ctx, { filename: 'ui406.js' });
  runInContext(SRC407, ctx, { filename: 'ui407.js' });
  runInContext(SRC408, ctx, { filename: 'ui408.js' });
  runInContext(SRC410, ctx, { filename: 'ui410.js' });
  runInContext(SRC, ctx, { filename: 'ui411.js' });
  return { ctx, head, sheetBody, bar, inner, extra, document };
}
const ev = (ctx, code) => runInContext(code, ctx);
const badge = inner => inner.querySelectorAll('#ui406BusyBadgeBtn')[0];
const list = inner => inner.querySelectorAll('#ui406BusyList')[0];
const row = inner => inner.querySelectorAll('#ui407SeenRow')[0];
const allBtn = inner => inner.querySelectorAll('#ui407AllBtn')[0];
const unseenBtn = inner => inner.querySelectorAll('#ui407UnseenBtn')[0];
const urgentBtn = inner => inner.querySelectorAll('#ui410UrgentBtn')[0];
const sortBtn = inner => inner.querySelectorAll('#ui411SortBtn')[0];
/* 眼下摆着的卡名钮按摆的先后读：标了先后照先后，
 * 没标照名单原位 */
const visibleNames = inner => list(inner).children
  .map((c, idx) => ({ c, idx }))
  .filter(x => x.c.style.display !== 'none' && !String(x.c.className).split(' ').includes('ui410Hidden') && !String(x.c.className).split(' ').includes('ui412Hidden'))
  .sort((a, b) =>
    ((parseInt(a.c.style.order, 10) || 0) -
     (parseInt(b.c.style.order, 10) || 0)) || (a.idx - b.idx))
  .map(x => x.c.textContent.replace(/ · 正看着$/, ''));
function mountAll(ctx) {
  ev(ctx, 'ui406Mount()'); ev(ctx, 'ui407Mount()');
  ev(ctx, 'ui408Mount()'); ev(ctx, 'ui410Mount()');
  ev(ctx, 'ui411Mount()');
}

/* 名单原先后故意不按急重摆：待办、预警在前，逾期
 * 停业在中间，排好后逾期停业投诉欠费靠前 */
function eightBusy(sheetBody) {
  const cards = [
    card('c1Box', '日常待办', '待办一件'),
    card('c2Box', '库存预警', '库存预警'),
    card('c3Box', '房租逾期', '房租逾期未缴'),
    card('c4Box', '牛肉缺货', '牛肉缺货'),
    card('c5Box', '门店停业', '停业整改中'),
    card('c6Box', '客人投诉', '有投诉待处理'),
    card('c7Box', '冷柜故障', '冷柜故障'),
    card('c8Box', '水电欠费', '水电欠费'),
  ];
  cards.forEach(c => sheetBody.appendChild(c));
  return cards;
}
const ORIGINAL = ['《日常待办》', '《库存预警》', '《房租逾期》',
  '《牛肉缺货》', '《门店停业》', '《客人投诉》', '《冷柜故障》',
  '《水电欠费》'];
const SORTED = ['《房租逾期》', '《门店停业》', '《客人投诉》',
  '《水电欠费》', '《冷柜故障》', '《牛肉缺货》', '《库存预警》',
  '《日常待办》'];

test('按急事排一排：钮添进名单头、计数写清、排好再点恢复原先后', () => {
  const { ctx, sheetBody, inner } = load();
  eightBusy(sheetBody);
  mountAll(ctx);
  expect(inner.querySelectorAll('#ui411SortBtn')).toHaveLength(1);
  expect(row(inner).children.map(c => c.id)).toEqual(
    ['ui407AllBtn', 'ui407UnseenBtn', 'ui407SeenEmpty',
     'ui408ClearBtn', 'ui410UrgentBtn', 'ui411SortBtn']);
  expect(row(inner).hidden).toBe(true);
  badge(inner).click();
  expect(row(inner).hidden).toBe(false);
  expect(list(inner).children).toHaveLength(8);
  expect(visibleNames(inner)).toEqual(ORIGINAL);
  expect(sortBtn(inner).disabled).toBe(false);
  expect(sortBtn(inner).textContent).toBe('按急事排一排 · 共 8 张');
  expect(sortBtn(inner).attrs['aria-pressed']).toBe('false');
  sortBtn(inner).click();
  expect(ev(ctx, 'ui411SortOn()')).toBe(true);
  expect(visibleNames(inner)).toEqual(SORTED);
  /* 卡名钮原位不挪，卡名与点下去去的卡对得上 */
  expect(list(inner).children.map(c => c.dataset.ui406CardId))
    .toEqual(['c1Box', 'c2Box', 'c3Box', 'c4Box', 'c5Box',
      'c6Box', 'c7Box', 'c8Box']);
  expect(sortBtn(inner).textContent)
    .toBe('已按急事排好 · 共 8 张，点回原先后');
  expect(sortBtn(inner).attrs['aria-pressed']).toBe('true');
  // 徽标与各档计数不动，卡本身一张不动
  expect(badge(inner).textContent).toBe('眼前有事 8 张 · 收起名单');
  expect(allBtn(inner).textContent).toBe('全部 8 张');
  expect(unseenBtn(inner).textContent).toBe('只看没看过的 8 张');
  expect(urgentBtn(inner).textContent)
    .toBe('只看最急的 5 张 · 共 8 张');
  expect(sheetBody.children.every(c => c.style.display !== 'none'
    || c.id === 'hqsplit370Bar')).toBe(true);
  sortBtn(inner).click();
  expect(ev(ctx, 'ui411SortOn()')).toBe(false);
  expect(visibleNames(inner)).toEqual(ORIGINAL);
  expect(list(inner).children
    .every(c => !c.style.order)).toBe(true);
  expect(sortBtn(inner).textContent).toBe('按急事排一排 · 共 8 张');
  ev(ctx, 'ui411Mount()'); ev(ctx, 'ui411Guard()');
  expect(inner.querySelectorAll('#ui411SortBtn')).toHaveLength(1);
  expect(SRC).not.toMatch(/localStorage|sessionStorage/);
  expect(SRC).toContain('min-height:44px');
});

test('没哪张有事、就一张有事：钮按不动直说不用排，切换不生效', () => {
  const none = load();
  mountAll(none.ctx);
  expect(sortBtn(none.inner).disabled).toBe(false); expect(sortBtn(none.inner).getAttribute('aria-disabled')).toBe('true');
  expect(sortBtn(none.inner).attrs.disabled).toBeUndefined();
  expect(sortBtn(none.inner).textContent)
    .toBe('眼前没哪张有事，不用排');
  expect(ev(none.ctx, 'ui411ToggleSort()')).toBe(false);

  const one = load();
  one.sheetBody.appendChild(card('c1Box', '房租逾期', '房租逾期'));
  mountAll(one.ctx);
  badge(one.inner).click();
  expect(sortBtn(one.inner).disabled).toBe(false); expect(sortBtn(one.inner).getAttribute('aria-disabled')).toBe('true');
  expect(sortBtn(one.inner).textContent)
    .toBe('有事的就 1 张，不用排');
  expect(ev(one.ctx, 'ui411ToggleSort()')).toBe(false);
  expect(visibleNames(one.inner)).toEqual(['《房租逾期》']);
});

test('与只看没看过、只看最急五张叠着用：收走的照样收着，摆着的按急重', () => {
  const { ctx, sheetBody, inner } = load();
  eightBusy(sheetBody);
  mountAll(ctx);
  badge(inner).click();
  sortBtn(inner).click();
  expect(visibleNames(inner)).toEqual(SORTED);
  list(inner).children[2].click(); // 房租逾期看过了
  unseenBtn(inner).click();
  // 看过的藏着，其余仍按急重摆
  expect(visibleNames(inner)).toEqual(SORTED.slice(1));
  expect(sortBtn(inner).textContent)
    .toBe('已按急事排好 · 共 8 张，点回原先后');
  urgentBtn(inner).click();
  // 没看过的里面最急五张，摆着的正是排在最前的五张
  expect(visibleNames(inner)).toEqual(
    ['《门店停业》', '《客人投诉》', '《水电欠费》',
     '《冷柜故障》', '《牛肉缺货》']);
  expect(urgentBtn(inner).textContent)
    .toBe('最急的 5 张摆着 · 看全部 8 张');
  urgentBtn(inner).click();
  expect(visibleNames(inner)).toEqual(SORTED.slice(1));
  allBtn(inner).click();
  expect(visibleNames(inner)).toEqual(SORTED);
  sortBtn(inner).click();
  expect(visibleNames(inner)).toEqual(ORIGINAL);
  expect(unseenBtn(inner).textContent).toBe('只看没看过的 7 张');
});

test('弹层开着让开：不切换；新卡归摊登记加固置顶', () => {
  const { ctx, sheetBody, inner, extra } = load();
  eightBusy(sheetBody);
  const n1 = card('chain411aBox', '新链甲', '待处理');
  const n2 = card('chain411bBox', '新链乙', '待处理');
  const n3 = card('asset411Box', '物件总册', '添新味');
  [n1, n2, n3].forEach(c => sheetBody.appendChild(c));
  mountAll(ctx);
  expect(ev(ctx, "ui411Classify('chain411aBox', '')")).toBe('ops');
  expect(ev(ctx, "ui411Classify('chain411bBox', '')")).toBe('ops');
  expect(ev(ctx, "ui411Classify('asset411Box', '')")).toBe('ops');
  expect(ev(ctx, "ui411Classify('chain411aCardBox', '')")).toBe('');
  expect(ctx._hqsplit370Known.chain411a).toBe('ops');
  expect(ctx._hqsplit370Known.chain411b).toBe('ops');
  expect(ctx._hqsplit370Known.asset411).toBe('ops');
  expect(n1.style.order).toBe('-41');
  badge(inner).click();
  const modal = fakeEl('div'); modal.className = 'modal';
  modal.offsetHeight = 100; modal.offsetWidth = 100;
  const kid = fakeEl('div'); kid.textContent = '弹层';
  modal.appendChild(kid); extra.appendChild(modal);
  expect(ev(ctx, 'ui411ToggleSort()')).toBe(false);
  expect(ev(ctx, 'ui411SortOn()')).toBe(false);
  extra.removeChild(modal);
  expect(ev(ctx, 'ui411ToggleSort()')).toBe(true);
});
