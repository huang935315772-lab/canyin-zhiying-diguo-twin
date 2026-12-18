/* twin v4.12 界面组：总部徽标名单里「只看还没排
 * 上的」——接着 v4.06 有事名单、v4.07 只看没看过
 * 的、v4.08 清看过标记、v4.10 只看最急的五张、
 * v4.11 按急事排一排，名单头那一行多一枚切换钮：
 * 点下去只摆卡面上说还没排上的（还没排/未排班/待
 * 排期/还没安排/排班未定，排队等位与已排好不算），
 * 再点全摆回来；与只看没看过、只看最急五张、按急
 * 事排一排叠着用不打架，叠得一张不剩直说都收在别
 * 的档里了；没哪张还没排上、或都还没排上时按不动
 * 直说不用挑；纯显示不落键、弹层开让开、计数同
 * 步、44px；chain412a/chain412b/asset412 新卡登记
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
const SRC411 = fs.readFileSync(path.join(SB, 'ui411.js'), 'utf8');
const SRC = fs.readFileSync(path.join(SB, 'ui412.js'), 'utf8');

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
  runInContext(SRC411, ctx, { filename: 'ui411.js' });
  runInContext(SRC, ctx, { filename: 'ui412.js' });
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
const onlyBtn = inner => inner.querySelectorAll('#ui412OnlyBtn')[0];
const emptyNote = inner => inner.querySelectorAll('#ui412Empty')[0];
/* 眼下摆着的卡名钮按摆的先后读：标了先后照先后，
 * 没标照名单原位；这边收走的与别的档收走的都不算
 * 摆着 */
const visibleNames = inner => list(inner).children
  .map((c, idx) => ({ c, idx }))
  .filter(x => x.c.style.display !== 'none' &&
    !String(x.c.className).split(' ').includes('ui412Hidden') && !String(x.c.className).split(' ').includes('ui410Hidden'))
  .sort((a, b) =>
    ((parseInt(a.c.style.order, 10) || 0) -
     (parseInt(b.c.style.order, 10) || 0)) || (a.idx - b.idx))
  .map(x => x.c.textContent.replace(/ · 正看着$/, ''));
function mountAll(ctx) {
  ev(ctx, 'ui406Mount()'); ev(ctx, 'ui407Mount()');
  ev(ctx, 'ui408Mount()'); ev(ctx, 'ui410Mount()');
  ev(ctx, 'ui411Mount()'); ev(ctx, 'ui412Mount()');
}

/* 八张有事的里四张还没排上：库存预警（还没排上）、
 * 牛肉缺货（待排期）、门店停业（排班未定）、冷柜故
 * 障（未安排）；日常待办班表已排好、客人投诉只是排
 * 队等位，都不算还没排上 */
function eightBusy(sheetBody) {
  const cards = [
    card('c1Box', '日常待办', '待办一件，班表已排好'),
    card('c2Box', '库存预警', '库存预警，补货还没排上'),
    card('c3Box', '房租逾期', '房租逾期未缴'),
    card('c4Box', '牛肉缺货', '牛肉缺货，采购待排期'),
    card('c5Box', '门店停业', '停业整改中，复业排班未定'),
    card('c6Box', '客人投诉', '有投诉待处理，客人排队等位'),
    card('c7Box', '冷柜故障', '冷柜故障，维修未安排'),
    card('c8Box', '水电欠费', '水电欠费'),
  ];
  cards.forEach(c => sheetBody.appendChild(c));
  return cards;
}
const ORIGINAL = ['《日常待办》', '《库存预警》', '《房租逾期》',
  '《牛肉缺货》', '《门店停业》', '《客人投诉》', '《冷柜故障》',
  '《水电欠费》'];
const UNSCHED = ['《库存预警》', '《牛肉缺货》', '《门店停业》',
  '《冷柜故障》'];
const SORTED = ['《房租逾期》', '《门店停业》', '《客人投诉》',
  '《水电欠费》', '《冷柜故障》', '《牛肉缺货》', '《库存预警》',
  '《日常待办》'];
const SORTED_UNSCHED = ['《门店停业》', '《冷柜故障》',
  '《牛肉缺货》', '《库存预警》'];

test('只看还没排上的：钮添进名单头、计数写清、挑好再点全摆回来', () => {
  const { ctx, sheetBody, inner, document } = load();
  eightBusy(sheetBody);
  mountAll(ctx);
  expect(inner.querySelectorAll('#ui412OnlyBtn')).toHaveLength(1);
  expect(row(inner).children.map(c => c.id)).toEqual(
    ['ui407AllBtn', 'ui407UnseenBtn', 'ui407SeenEmpty',
     'ui408ClearBtn', 'ui410UrgentBtn', 'ui411SortBtn',
     'ui412OnlyBtn', 'ui412Empty']);
  expect(row(inner).hidden).toBe(true);
  badge(inner).click();
  expect(row(inner).hidden).toBe(false);
  expect(list(inner).children).toHaveLength(8);
  expect(visibleNames(inner)).toEqual(ORIGINAL);
  expect(ev(ctx, 'ui412UnscheduledCount()')).toBe(4);
  expect(onlyBtn(inner).disabled).toBe(false);
  expect(onlyBtn(inner).textContent)
    .toBe('只看还没排上的 4 张 · 共 8 张');
  expect(onlyBtn(inner).attrs['aria-pressed']).toBe('false');
  expect(emptyNote(inner).hidden).toBe(true);
  // 落点正落在要收走的卡名钮上，切过去顺到还摆着的第一张
  document.activeElement = list(inner).children[0];
  onlyBtn(inner).click();
  expect(ev(ctx, 'ui412Only()')).toBe(true);
  expect(visibleNames(inner)).toEqual(UNSCHED);
  expect(list(inner).children[1].focused).toBe(true);
  /* 卡名钮原位不挪，卡名与点下去去的卡对得上；收走
   * 的只添一层摆法，不动原先藏显 */
  expect(list(inner).children.map(c => c.dataset.ui406CardId))
    .toEqual(['c1Box', 'c2Box', 'c3Box', 'c4Box', 'c5Box',
      'c6Box', 'c7Box', 'c8Box']);
  expect(list(inner).children
    .every(c => c.style.display !== 'none')).toBe(true);
  expect(onlyBtn(inner).textContent)
    .toBe('还没排上的 4 张摆着 · 看全部 8 张');
  expect(onlyBtn(inner).attrs['aria-pressed']).toBe('true');
  // 徽标与各档计数不动，卡本身一张不动
  expect(badge(inner).textContent).toBe('眼前有事 8 张 · 收起名单');
  expect(allBtn(inner).textContent).toBe('全部 8 张');
  expect(unseenBtn(inner).textContent).toBe('只看没看过的 8 张');
  expect(urgentBtn(inner).textContent)
    .toBe('只看最急的 5 张 · 共 8 张');
  expect(sortBtn(inner).textContent).toBe('按急事排一排 · 共 8 张');
  expect(sheetBody.children.every(c => c.style.display !== 'none'
    || c.id === 'hqsplit370Bar')).toBe(true);
  onlyBtn(inner).click();
  expect(ev(ctx, 'ui412Only()')).toBe(false);
  expect(visibleNames(inner)).toEqual(ORIGINAL);
  expect(list(inner).children.every(c =>
    !String(c.className).split(' ').includes('ui412Hidden')))
    .toBe(true);
  expect(onlyBtn(inner).textContent)
    .toBe('只看还没排上的 4 张 · 共 8 张');
  ev(ctx, 'ui412Mount()'); ev(ctx, 'ui412Guard()');
  expect(inner.querySelectorAll('#ui412OnlyBtn')).toHaveLength(1);
  expect(SRC).not.toMatch(/localStorage|sessionStorage/);
  expect(SRC).toContain('min-height:44px');
  expect(SRC).toContain(
    '#ui406BusyList button.ui412Hidden{display:none!important}');
});

test('没哪张有事、没哪张还没排上、都还没排上：钮按不动直说不用挑', () => {
  const none = load();
  mountAll(none.ctx);
  expect(onlyBtn(none.inner).disabled).toBe(false); expect(onlyBtn(none.inner).getAttribute('aria-disabled')).toBe('true');
  expect(onlyBtn(none.inner).attrs.disabled).toBeUndefined();
  expect(onlyBtn(none.inner).textContent)
    .toBe('眼前没哪张有事，不用挑');
  expect(ev(none.ctx, 'ui412ToggleOnly()')).toBe(false);

  const scheduled = load();
  scheduled.sheetBody.appendChild(
    card('c1Box', '日常待办', '待处理，班表已排好'));
  scheduled.sheetBody.appendChild(
    card('c2Box', '库存预警', '库存预警，客人排队等位，待排：0'));
  mountAll(scheduled.ctx);
  badge(scheduled.inner).click();
  expect(ev(scheduled.ctx, 'ui412UnscheduledCount()')).toBe(0);
  expect(onlyBtn(scheduled.inner).disabled).toBe(false); expect(onlyBtn(scheduled.inner).getAttribute('aria-disabled')).toBe('true');
  expect(onlyBtn(scheduled.inner).textContent)
    .toBe('没哪张说还没排上 · 共 2 张');
  expect(ev(scheduled.ctx, 'ui412ToggleOnly()')).toBe(false);
  expect(visibleNames(scheduled.inner))
    .toEqual(['《日常待办》', '《库存预警》']);

  const allUn = load();
  allUn.sheetBody.appendChild(
    card('c1Box', '夜班待办', '待处理，夜班还没排'));
  allUn.sheetBody.appendChild(
    card('c2Box', '库存预警', '库存预警，补货待排班'));
  mountAll(allUn.ctx);
  badge(allUn.inner).click();
  expect(ev(allUn.ctx, 'ui412UnscheduledCount()')).toBe(2);
  expect(onlyBtn(allUn.inner).disabled).toBe(false); expect(onlyBtn(allUn.inner).getAttribute('aria-disabled')).toBe('true');
  expect(onlyBtn(allUn.inner).textContent)
    .toBe('有事的都还没排上 · 共 2 张');
  expect(ev(allUn.ctx, 'ui412ToggleOnly()')).toBe(false);
  expect(visibleNames(allUn.inner))
    .toEqual(['《夜班待办》', '《库存预警》']);
});

test('与没看过、最急五张、按急事排叠着用：几档交下来的才摆着', () => {
  const { ctx, sheetBody, inner } = load();
  eightBusy(sheetBody);
  mountAll(ctx);
  badge(inner).click();
  sortBtn(inner).click();
  expect(visibleNames(inner)).toEqual(SORTED);
  onlyBtn(inner).click();
  // 还没排上的照排好的急重摆，先后不动
  expect(visibleNames(inner)).toEqual(SORTED_UNSCHED);
  expect(onlyBtn(inner).textContent)
    .toBe('还没排上的 4 张摆着 · 看全部 8 张');
  list(inner).children[4].click(); // 门店停业看过了
  unseenBtn(inner).click();
  // 看过的藏着，其余还没排上的仍按急重摆
  expect(visibleNames(inner)).toEqual(SORTED_UNSCHED.slice(1));
  // v4.13深查：交集只剩3张时最急钮按不动、不留点了没反应的钮，
  // 计数照眼前摆着的报，不再写5张/4张摆着
  expect(urgentBtn(inner).disabled).toBe(false); expect(urgentBtn(inner).getAttribute('aria-disabled')).toBe('true');
  urgentBtn(inner).click();
  expect(visibleNames(inner)).toEqual(SORTED_UNSCHED.slice(1));
  expect(urgentBtn(inner).textContent)
    .toBe('眼前摆着的就 3 张，不用再挑');
  expect(onlyBtn(inner).textContent)
    .toBe('还没排上的 3 张摆着 · 看全部 8 张');
  expect(visibleNames(inner)).toEqual(SORTED_UNSCHED.slice(1));
  allBtn(inner).click();
  expect(visibleNames(inner)).toEqual(SORTED_UNSCHED);
  onlyBtn(inner).click();
  expect(visibleNames(inner)).toEqual(SORTED);
  sortBtn(inner).click();
  expect(visibleNames(inner)).toEqual(ORIGINAL);
  expect(unseenBtn(inner).textContent).toBe('只看没看过的 7 张');
});

test('叠得一张不剩直说都收在别的档里了；弹层让开；新卡登记置顶', () => {
  const { ctx, sheetBody, inner, extra } = load();
  sheetBody.appendChild(card('c1Box', '夜班待办', '待处理，夜班还没排'));
  sheetBody.appendChild(card('c2Box', '库存预警', '库存预警，补货待排班'));
  sheetBody.appendChild(card('c3Box', '房租逾期', '房租逾期未缴'));
  sheetBody.appendChild(
    card('c4Box', '客人投诉', '有投诉待处理，班表已排好'));
  const n1 = card('chain412aBox', '新链甲', '待处理');
  const n2 = card('chain412bBox', '新链乙', '待处理');
  const n3 = card('asset412Box', '物件总册', '添新味');
  [n1, n2, n3].forEach(c => sheetBody.appendChild(c));
  mountAll(ctx);
  expect(ev(ctx, "ui412Classify('chain412aBox', '')")).toBe('ops');
  expect(ev(ctx, "ui412Classify('chain412bBox', '')")).toBe('ops');
  expect(ev(ctx, "ui412Classify('asset412Box', '')")).toBe('ops');
  expect(ev(ctx, "ui412Classify('chain412aCardBox', '')")).toBe('');
  expect(ctx._hqsplit370Known.chain412a).toBe('ops');
  expect(ctx._hqsplit370Known.chain412b).toBe('ops');
  expect(ctx._hqsplit370Known.asset412).toBe('ops');
  expect(n1.style.order).toBe('-42');
  badge(inner).click();
  onlyBtn(inner).click();
  expect(visibleNames(inner)).toEqual(['《夜班待办》', '《库存预警》']);
  // 还没排上的两张都看过，再切只看没看过的：眼前一张不剩
  list(inner).children
    .find(c => c.dataset.ui406CardId === 'c1Box').click();
  list(inner).children
    .find(c => c.dataset.ui406CardId === 'c2Box').click();
  unseenBtn(inner).click();
  expect(visibleNames(inner)).toEqual([]);
  expect(emptyNote(inner).hidden).toBe(false);
  expect(emptyNote(inner).textContent)
    .toBe('还没排上的这会儿都没摆在名单里；再点一回挑着的钮就摆回来');
  allBtn(inner).click();
  expect(visibleNames(inner)).toEqual(['《夜班待办》', '《库存预警》']);
  expect(emptyNote(inner).hidden).toBe(true);
  onlyBtn(inner).click();
  const modal = fakeEl('div'); modal.className = 'modal';
  modal.offsetHeight = 100; modal.offsetWidth = 100;
  const kid = fakeEl('div'); kid.textContent = '弹层';
  modal.appendChild(kid); extra.appendChild(modal);
  expect(ev(ctx, 'ui412ToggleOnly()')).toBe(false);
  expect(ev(ctx, 'ui412Only()')).toBe(false);
  extra.removeChild(modal);
  expect(ev(ctx, 'ui412ToggleOnly()')).toBe(true);
});
