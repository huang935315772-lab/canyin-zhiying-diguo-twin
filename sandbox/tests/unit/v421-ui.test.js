/* twin v4.21 界面深查修复：名单展开条不裁新三档与
 * 名单本体、未挑钮面报交集眼前数、411 认 ui420Hidden、
 * 418 监听 419/420、空态合并一句、禁用改可聚焦
 * aria-disabled。 */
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
const SRC414 = fs.readFileSync(path.join(SB, 'ui414.js'), 'utf8');
const SRC415 = fs.readFileSync(path.join(SB, 'ui415.js'), 'utf8');
const SRC416 = fs.readFileSync(path.join(SB, 'ui416.js'), 'utf8');
const SRC418 = fs.readFileSync(path.join(SB, 'ui418.js'), 'utf8');
const SRC419 = fs.readFileSync(path.join(SB, 'ui419.js'), 'utf8');
const SRC = fs.readFileSync(path.join(SB, 'ui420.js'), 'utf8');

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
  runInContext(SRC414, ctx, { filename: 'ui414.js' });
  runInContext(SRC415, ctx, { filename: 'ui415.js' });
  runInContext(SRC416, ctx, { filename: 'ui416.js' });
  runInContext(SRC418, ctx, { filename: 'ui418.js' });
  runInContext(SRC419, ctx, { filename: 'ui419.js' });
  runInContext(SRC, ctx, { filename: 'ui420.js' });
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
const schedBtn = inner => inner.querySelectorAll('#ui414OnlyBtn')[0];
const overBtn = inner => inner.querySelectorAll('#ui415OnlyBtn')[0];
const weekBtn = inner => inner.querySelectorAll('#ui416OnlyBtn')[0];
const monthBtn = inner => inner.querySelectorAll('#ui418OnlyBtn')[0];
const nextWeekBtn = inner => inner.querySelectorAll('#ui419OnlyBtn')[0];
const onlyBtn = inner => inner.querySelectorAll('#ui420OnlyBtn')[0];
const emptyNote = inner => inner.querySelectorAll('#ui420Empty')[0];
/* 眼下摆着的卡名钮按摆的先后读：标了先后照先后，
 * 没标照名单原位；这边收走的与别的档收走的都不算
 * 摆着 */
const visibleNames = inner => list(inner).children
  .map((c, idx) => ({ c, idx }))
  .filter(x => x.c.style.display !== 'none' &&
    !String(x.c.className).split(' ').includes('ui420Hidden') && !String(x.c.className).split(' ').includes('ui419Hidden') && !String(x.c.className).split(' ').includes('ui418Hidden') && !String(x.c.className).split(' ').includes('ui416Hidden') && !String(x.c.className).split(' ').includes('ui415Hidden') && !String(x.c.className).split(' ').includes('ui414Hidden') && !String(x.c.className).split(' ').includes('ui412Hidden') && !String(x.c.className).split(' ').includes('ui410Hidden'))
  .sort((a, b) =>
    ((parseInt(a.c.style.order, 10) || 0) -
     (parseInt(b.c.style.order, 10) || 0)) || (a.idx - b.idx))
  .map(x => x.c.textContent.replace(/ · 正看着$/, ''));
function mountAll(ctx) {
  ev(ctx, 'ui406Mount()'); ev(ctx, 'ui407Mount()');
  ev(ctx, 'ui408Mount()'); ev(ctx, 'ui410Mount()');
  ev(ctx, 'ui411Mount()'); ev(ctx, 'ui412Mount()');
  ev(ctx, 'ui414Mount()'); ev(ctx, 'ui415Mount()'); ev(ctx, 'ui416Mount()'); ev(ctx, 'ui418Mount()'); ev(ctx, 'ui419Mount()'); ev(ctx, 'ui420Mount()');
}


const SRC393 = fs.readFileSync(path.join(SB, 'ui393.js'), 'utf8');
const empties = inner => ['ui412Empty','ui414Empty','ui415Empty',
  'ui416Empty','ui418Empty','ui419Empty','ui420Empty']
  .map(id => inner.querySelectorAll('#' + id)[0]).filter(Boolean);

test('名单展开时条放开限高、带 scroll-padding，焦点整钮可见', () => {
  expect(SRC393).toContain(
    '#hqsplit370Bar:has(#ui406BusyList:not([hidden]))');
  expect(SRC393).toContain('#hqsplit370Bar.v377Open,');
  expect(SRC393).toContain('max-height:min(72dvh,680px)!important');
  expect(SRC393).toContain('scroll-padding-top:8px');
  expect(SRC393).toContain('scroll-padding-bottom:56px');
  // 未展开仍封 168，不盖下面信息
  expect(SRC393).toContain('#hqsplit370Bar{max-height:168px!important');
});

test('未挑时钮面报交集眼前数，不报全名单数', () => {
  const { ctx, sheetBody, inner } = load();
  [card('c1Box', '房租到期', '已逾期，房租本月到期，待处理'),
   card('c2Box', '水电欠费', '已逾期，水电欠费待处理'),
   card('c3Box', '证照到期', '证照本月到期，待处理'),
   card('c4Box', '库存预警', '库存预警待处理')]
    .forEach(c => sheetBody.appendChild(c));
  mountAll(ctx);
  badge(inner).click();
  expect(monthBtn(inner).textContent)
    .toBe('只看本月到期的 2 张 · 共 4 张');
  overBtn(inner).click(); // 眼前只剩已逾期 2 张，其中本月 1 张
  expect(visibleNames(inner)).toHaveLength(2);
  expect(monthBtn(inner).textContent)
    .toBe('只看本月到期的 1 张 · 共 4 张');
  expect(monthBtn(inner).getAttribute('aria-label'))
    .toContain('只看本月到期的 1 张');
  monthBtn(inner).click();
  expect(visibleNames(inner)).toEqual(['《房租到期》']);
});

test('411 眼前数认 ui420Hidden：下下周收走后只剩 1 张不用排', () => {
  const { ctx, sheetBody, inner } = load();
  [card('c1Box', '房租到期', '房租下下周到期，待处理'),
   card('c2Box', '库存预警', '库存预警待处理'),
   card('c3Box', '客人投诉', '有投诉待处理')]
    .forEach(c => sheetBody.appendChild(c));
  mountAll(ctx);
  badge(inner).click();
  onlyBtn(inner).click();
  expect(visibleNames(inner)).toEqual(['《房租到期》']);
  expect(sortBtn(inner).getAttribute('aria-disabled')).toBe('true');
});

test('418 监听补 419/420，下周/下下周点了本月档即时对齐', () => {
  const { ctx, sheetBody, inner } = load();
  [card('c1Box', '房租到期', '房租下周到期，待处理'),
   card('c2Box', '证照到期', '证照本月到期，待处理'),
   card('c3Box', '库存预警', '库存预警待处理')]
    .forEach(c => sheetBody.appendChild(c));
  mountAll(ctx);
  badge(inner).click();
  expect(nextWeekBtn(inner).dataset.ui418Note).toBe('1');
  expect(onlyBtn(inner).dataset.ui418Note).toBe('1');
});

test('叠空只亮一句，写明哪几档与放回法', () => {
  const { ctx, sheetBody, inner } = load();
  [card('c1Box', '证照到期', '证照还有18天到期，待处理'),
   card('c2Box', '房租到期', '房租本月到期，待处理'),
   card('c3Box', '水电欠费', '水电下下周到期，待处理'),
   card('c4Box', '库存预警', '库存预警待处理'),
   card('c5Box', '客人投诉', '有投诉待处理')]
    .forEach(c => sheetBody.appendChild(c));
  mountAll(ctx);
  badge(inner).click();
  // 先点开证照那张记看过，再叠本月+下下周（都只剩证照），
  // 最后只看没看过的把证照也收走：两档同空，只亮一句
  list(inner).children[0].click();
  monthBtn(inner).click();
  onlyBtn(inner).click();
  expect(visibleNames(inner)).toEqual(['《证照到期》']);
  unseenBtn(inner).click();
  expect(visibleNames(inner)).toEqual([]);
  const shown = empties(inner).filter(e => !e.hidden);
  expect(shown).toHaveLength(1);
  expect(shown[0].textContent).toContain('本月到期');
  expect(shown[0].textContent).toContain('下下周到期');
  expect(shown[0].textContent).toContain('摆回来');
});

test('禁用改可聚焦 aria-disabled：不真 disabled、点了不切', () => {
  const { ctx, sheetBody, inner } = load();
  [card('c1Box', '库存预警', '库存预警待处理'),
   card('c2Box', '客人投诉', '有投诉待处理'),
   card('c3Box', '证照到期', '证照本月到期，待处理')]
    .forEach(c => sheetBody.appendChild(c));
  mountAll(ctx);
  badge(inner).click();
  // 没哪张下周/下下周到期：钮仍可聚焦读到原因，点了不切
  for (const btn of [nextWeekBtn(inner), onlyBtn(inner)]) {
    expect(btn.disabled).toBe(false);
    expect(btn.getAttribute('disabled')).toBe(null);
    expect(btn.getAttribute('aria-disabled')).toBe('true');
  }
  nextWeekBtn(inner).click();
  onlyBtn(inner).click();
  expect(ev(ctx, 'ui419Only()')).toBe(false);
  expect(ev(ctx, 'ui420Only()')).toBe(false);
  // 交集为空的档同样按不动：先挑本月，下周交集 0
  monthBtn(inner).click();
  expect(nextWeekBtn(inner).getAttribute('aria-disabled')).toBe('true');
  nextWeekBtn(inner).click();
  expect(ev(ctx, 'ui419Only()')).toBe(false);
});
