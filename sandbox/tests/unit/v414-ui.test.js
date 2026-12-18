/* twin v4.14 界面组：总部徽标名单里「只看排上了
 * 的」——接着 v4.06 有事名单、v4.07 只看没看过
 * 的、v4.08 清看过标记、v4.10 只看最急的五张、
 * v4.11 按急事排一排、v4.12 只看还没排上的，名
 * 单头那一行多一枚切换钮：点下去只摆卡面上说排
 * 上了的（已排好/排上了/班表已排/已安排/排班已
 * 定，还没排/未排班/待排期/排班未定/排队等位不
 * 算，与还没排上那档互补不重叠），再点全摆回
 * 来；与没看过、最急五张、按急事排、还没排上叠
 * 着用交集计数同步，叠得一张不剩直说都收在别的
 * 档里了；没哪张排上了、或都排上了时按不动直说
 * 不用挑；纯显示不落键、弹层开让开、44px；
 * chain414a/chain414b/asset414 新卡登记归经营门
 * 店那摊、加固置顶。 */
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
const SRC412 = fs.readFileSync(path.join(SB, 'ui412.js'), 'utf8');
const SRC = fs.readFileSync(path.join(SB, 'ui414.js'), 'utf8');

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
  runInContext(SRC412, ctx, { filename: 'ui412.js' });
  runInContext(SRC, ctx, { filename: 'ui414.js' });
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
const unschedBtn = inner => inner.querySelectorAll('#ui412OnlyBtn')[0];
const onlyBtn = inner => inner.querySelectorAll('#ui414OnlyBtn')[0];
const emptyNote = inner => inner.querySelectorAll('#ui414Empty')[0];
/* 眼下摆着的卡名钮按摆的先后读：标了先后照先后，
 * 没标照名单原位；这边收走的与别的档收走的都不算
 * 摆着 */
const visibleNames = inner => list(inner).children
  .map((c, idx) => ({ c, idx }))
  .filter(x => x.c.style.display !== 'none' &&
    !String(x.c.className).split(' ').includes('ui414Hidden') && !String(x.c.className).split(' ').includes('ui412Hidden') && !String(x.c.className).split(' ').includes('ui410Hidden'))
  .sort((a, b) =>
    ((parseInt(a.c.style.order, 10) || 0) -
     (parseInt(b.c.style.order, 10) || 0)) || (a.idx - b.idx))
  .map(x => x.c.textContent.replace(/ · 正看着$/, ''));
function mountAll(ctx) {
  ev(ctx, 'ui406Mount()'); ev(ctx, 'ui407Mount()');
  ev(ctx, 'ui408Mount()'); ev(ctx, 'ui410Mount()');
  ev(ctx, 'ui411Mount()'); ev(ctx, 'ui412Mount()');
  ev(ctx, 'ui414Mount()');
}

/* 八张有事的里三张排上了：日常待办（班表已排
 * 好）、冷柜故障（维修已安排）、水电欠费（缴费已
 * 排好）；库存预警还没排上、牛肉缺货待排期、门店
 * 停业排班未定是还没排上的，房租逾期与客人排队
 * 等位两边都不算 */
function eightBusy(sheetBody) {
  const cards = [
    card('c1Box', '日常待办', '待办一件，班表已排好'),
    card('c2Box', '库存预警', '库存预警，补货还没排上'),
    card('c3Box', '房租逾期', '房租逾期未缴'),
    card('c4Box', '牛肉缺货', '牛肉缺货，采购待排期'),
    card('c5Box', '门店停业', '停业整改中，复业排班未定'),
    card('c6Box', '客人投诉', '有投诉待处理，客人排队等位'),
    card('c7Box', '冷柜故障', '冷柜故障，维修已安排'),
    card('c8Box', '水电欠费', '水电欠费，缴费已排好'),
  ];
  cards.forEach(c => sheetBody.appendChild(c));
  return cards;
}
const ORIGINAL = ['《日常待办》', '《库存预警》', '《房租逾期》',
  '《牛肉缺货》', '《门店停业》', '《客人投诉》', '《冷柜故障》',
  '《水电欠费》'];
const SCHED = ['《日常待办》', '《冷柜故障》', '《水电欠费》'];

test('只看排上了的：钮添进名单头、计数写清、挑好再点全摆回来', () => {
  const { ctx, sheetBody, inner, document } = load();
  eightBusy(sheetBody);
  mountAll(ctx);
  expect(inner.querySelectorAll('#ui414OnlyBtn')).toHaveLength(1);
  expect(row(inner).children.map(c => c.id)).toEqual(
    ['ui407AllBtn', 'ui407UnseenBtn', 'ui407SeenEmpty',
     'ui408ClearBtn', 'ui410UrgentBtn', 'ui411SortBtn',
     'ui412OnlyBtn', 'ui412Empty', 'ui414OnlyBtn',
     'ui414Empty']);
  expect(row(inner).hidden).toBe(true);
  badge(inner).click();
  expect(row(inner).hidden).toBe(false);
  expect(list(inner).children).toHaveLength(8);
  expect(visibleNames(inner)).toEqual(ORIGINAL);
  expect(ev(ctx, 'ui414ScheduledCount()')).toBe(3);
  expect(ev(ctx, 'ui412UnscheduledCount()')).toBe(3);
  expect(onlyBtn(inner).disabled).toBe(false);
  expect(onlyBtn(inner).textContent)
    .toBe('只看排上了的 3 张 · 共 8 张');
  expect(onlyBtn(inner).attrs['aria-pressed']).toBe('false');
  expect(emptyNote(inner).hidden).toBe(true);
  // 落点正落在要收走的卡名钮上，切过去顺到还摆着的第一张
  document.activeElement = list(inner).children[1];
  onlyBtn(inner).click();
  expect(ev(ctx, 'ui414Only()')).toBe(true);
  expect(visibleNames(inner)).toEqual(SCHED);
  expect(list(inner).children[0].focused).toBe(true);
  expect(list(inner).children.map(c => c.dataset.ui406CardId))
    .toEqual(['c1Box', 'c2Box', 'c3Box', 'c4Box', 'c5Box',
      'c6Box', 'c7Box', 'c8Box']);
  expect(list(inner).children
    .every(c => c.style.display !== 'none')).toBe(true);
  expect(onlyBtn(inner).textContent)
    .toBe('排上了的 3 张摆着 · 看全部 8 张');
  expect(onlyBtn(inner).attrs['aria-pressed']).toBe('true');
  // 徽标与各档计数不动，卡本身一张不动
  expect(badge(inner).textContent).toBe('眼前有事 8 张 · 收起名单');
  expect(allBtn(inner).textContent).toBe('全部 8 张');
  expect(unseenBtn(inner).textContent).toBe('只看没看过的 8 张');
  expect(unschedBtn(inner).textContent)
    .toBe('只看还没排上的 0 张 · 共 8 张'); // 未挑报交集眼前数
  expect(sheetBody.children.every(c => c.style.display !== 'none'
    || c.id === 'hqsplit370Bar')).toBe(true);
  onlyBtn(inner).click();
  expect(ev(ctx, 'ui414Only()')).toBe(false);
  expect(visibleNames(inner)).toEqual(ORIGINAL);
  expect(list(inner).children.every(c =>
    !String(c.className).split(' ').includes('ui414Hidden')))
    .toBe(true);
  expect(onlyBtn(inner).textContent)
    .toBe('只看排上了的 3 张 · 共 8 张');
  ev(ctx, 'ui414Mount()'); ev(ctx, 'ui414Guard()');
  expect(inner.querySelectorAll('#ui414OnlyBtn')).toHaveLength(1);
  expect(SRC).not.toMatch(/localStorage|sessionStorage/);
  expect(SRC).toContain('min-height:44px');
  expect(SRC).toContain(
    '#ui406BusyList button.ui414Hidden{display:none!important}');
});

test('没哪张有事、没哪张排上了、都排上了：钮按不动直说不用挑', () => {
  const none = load();
  mountAll(none.ctx);
  expect(onlyBtn(none.inner).disabled).toBe(false); expect(onlyBtn(none.inner).getAttribute('aria-disabled')).toBe('true');
  expect(onlyBtn(none.inner).attrs.disabled).toBeUndefined();
  expect(onlyBtn(none.inner).textContent)
    .toBe('眼前没哪张有事，不用挑');
  expect(ev(none.ctx, 'ui414ToggleOnly()')).toBe(false);

  const unsched = load();
  unsched.sheetBody.appendChild(
    card('c1Box', '夜班待办', '待处理，夜班还没排'));
  unsched.sheetBody.appendChild(
    card('c2Box', '库存预警', '库存预警，客人排队等位，待排：0'));
  mountAll(unsched.ctx);
  badge(unsched.inner).click();
  expect(ev(unsched.ctx, 'ui414ScheduledCount()')).toBe(0);
  expect(onlyBtn(unsched.inner).disabled).toBe(false); expect(onlyBtn(unsched.inner).getAttribute('aria-disabled')).toBe('true');
  expect(onlyBtn(unsched.inner).textContent)
    .toBe('没哪张说排上了 · 共 2 张');
  expect(ev(unsched.ctx, 'ui414ToggleOnly()')).toBe(false);
  expect(visibleNames(unsched.inner))
    .toEqual(['《夜班待办》', '《库存预警》']);

  const allSched = load();
  allSched.sheetBody.appendChild(
    card('c1Box', '日常待办', '待处理，班表已排好'));
  allSched.sheetBody.appendChild(
    card('c2Box', '冷柜故障', '冷柜故障，维修排上了'));
  mountAll(allSched.ctx);
  badge(allSched.inner).click();
  expect(ev(allSched.ctx, 'ui414ScheduledCount()')).toBe(2);
  expect(onlyBtn(allSched.inner).disabled).toBe(false); expect(onlyBtn(allSched.inner).getAttribute('aria-disabled')).toBe('true');
  expect(onlyBtn(allSched.inner).textContent)
    .toBe('有事的都排上了 · 共 2 张');
  expect(ev(allSched.ctx, 'ui414ToggleOnly()')).toBe(false);
  expect(visibleNames(allSched.inner))
    .toEqual(['《日常待办》', '《冷柜故障》']);
});

test('与没看过、按急事排、还没排上叠着用：交集计数同步', () => {
  const { ctx, sheetBody, inner } = load();
  eightBusy(sheetBody);
  mountAll(ctx);
  badge(inner).click();
  sortBtn(inner).click();
  const sortedAll = visibleNames(inner);
  expect(sortedAll).toHaveLength(8);
  onlyBtn(inner).click();
  // 排上了的照排好的急重摆，先后不动
  expect(visibleNames(inner))
    .toEqual(sortedAll.filter(n => SCHED.includes(n)));
  expect(onlyBtn(inner).textContent)
    .toBe('排上了的 3 张摆着 · 看全部 8 张');
  // 眼前只剩 3 张，最急钮按不动、计数照眼前报
  ev(ctx, 'ui410Guard()');
  expect(urgentBtn(inner).disabled).toBe(false); expect(urgentBtn(inner).getAttribute('aria-disabled')).toBe('true');
  expect(urgentBtn(inner).textContent)
    .toBe('眼前摆着的就 3 张，不用再挑');
  // 看过一张排上了的，再切只看没看过的
  list(inner).children
    .find(c => c.dataset.ui406CardId === 'c1Box').click();
  unseenBtn(inner).click();
  expect(visibleNames(inner))
    .toEqual(sortedAll.filter(n => SCHED.includes(n)
      && n !== '《日常待办》'));
  expect(onlyBtn(inner).textContent)
    .toBe('排上了的 2 张摆着 · 看全部 8 张');
  allBtn(inner).click();
  expect(visibleNames(inner))
    .toEqual(sortedAll.filter(n => SCHED.includes(n)));
  // 再叠还没排上那档：两边互补交集为空，还没排上钮报
  // 交集 0 张、aria-disabled 可聚焦，点了不切不叠空
  expect(unschedBtn(inner).textContent)
    .toBe('只看还没排上的 0 张 · 共 8 张');
  expect(unschedBtn(inner).getAttribute('aria-disabled')).toBe('true');
  unschedBtn(inner).click();
  ev(ctx, 'ui414Guard()'); ev(ctx, 'ui412Guard()');
  expect(ev(ctx, 'ui412Only()')).toBe(false);
  expect(visibleNames(inner))
    .toEqual(sortedAll.filter(n => SCHED.includes(n)));
  expect(emptyNote(inner).hidden).toBe(true);
  onlyBtn(inner).click();
  sortBtn(inner).click();
  expect(visibleNames(inner)).toEqual(ORIGINAL);
});

test('叠得一张不剩直说都收在别的档里了；弹层让开；新卡登记置顶', () => {
  const { ctx, sheetBody, inner, extra } = load();
  sheetBody.appendChild(card('c1Box', '日常待办', '待处理，班表已排好'));
  sheetBody.appendChild(card('c2Box', '冷柜故障', '冷柜故障，维修已安排'));
  sheetBody.appendChild(card('c3Box', '房租逾期', '房租逾期未缴'));
  sheetBody.appendChild(
    card('c4Box', '夜班待办', '待处理，夜班还没排'));
  const n1 = card('chain414aBox', '新链甲', '待处理');
  const n2 = card('chain414bBox', '新链乙', '待处理');
  const n3 = card('asset414Box', '物件总册', '添新味');
  [n1, n2, n3].forEach(c => sheetBody.appendChild(c));
  mountAll(ctx);
  expect(ev(ctx, "ui414Classify('chain414aBox', '')")).toBe('ops');
  expect(ev(ctx, "ui414Classify('chain414bBox', '')")).toBe('ops');
  expect(ev(ctx, "ui414Classify('asset414Box', '')")).toBe('ops');
  expect(ev(ctx, "ui414Classify('chain414aCardBox', '')")).toBe('');
  expect(ev(ctx, "ui414Classify('chain412aBox', '')")).toBe('ops');
  expect(ctx._hqsplit370Known.chain414a).toBe('ops');
  expect(ctx._hqsplit370Known.chain414b).toBe('ops');
  expect(ctx._hqsplit370Known.asset414).toBe('ops');
  expect(n1.style.order).toBe('-43');
  badge(inner).click();
  onlyBtn(inner).click();
  expect(visibleNames(inner)).toEqual(['《日常待办》', '《冷柜故障》']);
  // 排上了的两张都看过，再切只看没看过的：眼前一张不剩
  list(inner).children
    .find(c => c.dataset.ui406CardId === 'c1Box').click();
  list(inner).children
    .find(c => c.dataset.ui406CardId === 'c2Box').click();
  unseenBtn(inner).click();
  expect(visibleNames(inner)).toEqual([]);
  expect(emptyNote(inner).hidden).toBe(false);
  expect(emptyNote(inner).textContent)
    .toBe('排上了的这会儿都没摆在名单里；再点一回挑着的钮就摆回来');
  allBtn(inner).click();
  expect(visibleNames(inner)).toEqual(['《日常待办》', '《冷柜故障》']);
  expect(emptyNote(inner).hidden).toBe(true);
  onlyBtn(inner).click();
  const modal = fakeEl('div'); modal.className = 'modal';
  modal.offsetHeight = 100; modal.offsetWidth = 100;
  const kid = fakeEl('div'); kid.textContent = '弹层';
  modal.appendChild(kid); extra.appendChild(modal);
  expect(ev(ctx, 'ui414ToggleOnly()')).toBe(false);
  expect(ev(ctx, 'ui414Only()')).toBe(false);
  extra.removeChild(modal);
  expect(ev(ctx, 'ui414ToggleOnly()')).toBe(true);
});
