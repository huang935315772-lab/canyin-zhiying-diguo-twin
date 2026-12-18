/* twin v4.10 界面组：总部徽标名单里「只看最急的几
 * 张」——接着 v4.06 有事名单、v4.07 只看没看过的、
 * v4.08 清看过标记，名单头那一行多一枚切换钮：有
 * 事超过五张时只摆最急的五张、其余先收走，再点全
 * 摆回来；不超过五张时按不动直说都摆着；与只看没
 * 看过叠着用不打架；纯显示不落键、弹层开让开、计
 * 数同步、44px；chain410a/chain410b/asset410 新卡
 * 登记归经营门店那摊、加固置顶。 */
import { test, expect } from 'vitest';
import { createContext, runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const SRC406 = fs.readFileSync(path.join(SB, 'ui406.js'), 'utf8');
const SRC407 = fs.readFileSync(path.join(SB, 'ui407.js'), 'utf8');
const SRC408 = fs.readFileSync(path.join(SB, 'ui408.js'), 'utf8');
const SRC = fs.readFileSync(path.join(SB, 'ui410.js'), 'utf8');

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
  runInContext(SRC, ctx, { filename: 'ui410.js' });
  return { ctx, head, sheetBody, bar, inner, extra, document };
}
const ev = (ctx, code) => runInContext(code, ctx);
const badge = inner => inner.querySelectorAll('#ui406BusyBadgeBtn')[0];
const list = inner => inner.querySelectorAll('#ui406BusyList')[0];
const row = inner => inner.querySelectorAll('#ui407SeenRow')[0];
const allBtn = inner => inner.querySelectorAll('#ui407AllBtn')[0];
const unseenBtn = inner => inner.querySelectorAll('#ui407UnseenBtn')[0];
const emptyNote = inner => inner.querySelectorAll('#ui407SeenEmpty')[0];
const clearBtn = inner => inner.querySelectorAll('#ui408ClearBtn')[0];
const urgentBtn = inner => inner.querySelectorAll('#ui410UrgentBtn')[0];
const visibleChips = inner =>
  list(inner).children.filter(c => c.style.display !== 'none' && !String(c.className).split(' ').includes('ui410Hidden'));
function mountAll(ctx) {
  ev(ctx, 'ui406Mount()'); ev(ctx, 'ui407Mount()');
  ev(ctx, 'ui408Mount()'); ev(ctx, 'ui410Mount()');
}


function eightBusy(sheetBody) {
  const cards = [
    card('c1Box', '房租逾期', '房租逾期未缴'),
    card('c2Box', '门店停业', '停业整改中'),
    card('c3Box', '客人投诉', '有投诉待处理'),
    card('c4Box', '冷柜故障', '冷柜故障'),
    card('c5Box', '牛肉缺货', '牛肉缺货'),
    card('c6Box', '库存预警', '库存预警'),
    card('c7Box', '审批事项', '有待审批事项'),
    card('c8Box', '日常待办', '待办一件'),
  ];
  cards.forEach(c => sheetBody.appendChild(c));
  return cards;
}

test('只看最急的五张：钮添进名单头、计数写清、收走其余再点摆回来', () => {
  const { ctx, sheetBody, inner } = load();
  eightBusy(sheetBody);
  mountAll(ctx);
  expect(inner.querySelectorAll('#ui410UrgentBtn')).toHaveLength(1);
  expect(row(inner).children.map(c => c.id)).toEqual(
    ['ui407AllBtn', 'ui407UnseenBtn', 'ui407SeenEmpty',
     'ui408ClearBtn', 'ui410UrgentBtn']);
  expect(row(inner).hidden).toBe(true);
  badge(inner).click();
  expect(row(inner).hidden).toBe(false);
  expect(list(inner).children).toHaveLength(8);
  expect(urgentBtn(inner).disabled).toBe(false);
  expect(urgentBtn(inner).textContent)
    .toBe('只看最急的 5 张 · 共 8 张');
  expect(urgentBtn(inner).attrs['aria-pressed']).toBe('false');
  urgentBtn(inner).click();
  expect(ev(ctx, 'ui410UrgentOnly()')).toBe(true);
  expect(visibleChips(inner)
    .map(c => c.textContent.replace(/ · 正看着$/, '')))
    .toEqual(['《房租逾期》', '《门店停业》', '《客人投诉》',
      '《冷柜故障》', '《牛肉缺货》']);
  expect(urgentBtn(inner).textContent)
    .toBe('最急的 5 张摆着 · 看全部 8 张');
  expect(urgentBtn(inner).attrs['aria-pressed']).toBe('true');
  // 徽标与切换计数不动，卡本身一张不动
  expect(badge(inner).textContent).toBe('眼前有事 8 张 · 收起名单');
  expect(allBtn(inner).textContent).toBe('全部 8 张');
  expect(unseenBtn(inner).textContent).toBe('只看没看过的 8 张');
  expect(sheetBody.children.every(c => c.style.display !== 'none'
    || c.id === 'hqsplit370Bar')).toBe(true);
  urgentBtn(inner).click();
  expect(ev(ctx, 'ui410UrgentOnly()')).toBe(false);
  expect(visibleChips(inner)).toHaveLength(8);
  expect(urgentBtn(inner).textContent)
    .toBe('只看最急的 5 张 · 共 8 张');
  ev(ctx, 'ui410Mount()'); ev(ctx, 'ui410Guard()');
  expect(inner.querySelectorAll('#ui410UrgentBtn')).toHaveLength(1);
  expect(SRC).not.toMatch(/localStorage|sessionStorage/);
  expect(SRC).toContain('min-height:44px');
});

test('有事的不超过五张：钮按不动直说都摆着，切换不生效', () => {
  const { ctx, sheetBody, inner } = load();
  [card('c1Box', '房租逾期', '房租逾期'),
   card('c2Box', '客人投诉', '有投诉'),
   card('c3Box', '日常待办', '待办一件'),
  ].forEach(c => sheetBody.appendChild(c));
  mountAll(ctx);
  badge(inner).click();
  expect(urgentBtn(inner).disabled).toBe(false); expect(urgentBtn(inner).getAttribute('aria-disabled')).toBe('true');
  expect(urgentBtn(inner).attrs.disabled).toBeUndefined();
  expect(urgentBtn(inner).textContent).toBe('有事的就 3 张，都摆着');
  expect(ev(ctx, 'ui410ToggleUrgent()')).toBe(false);
  expect(visibleChips(inner)).toHaveLength(3);
});

test('与只看没看过叠着用：看过的藏着不跟着摆回来，计数各说各的', () => {
  const { ctx, sheetBody, inner } = load();
  eightBusy(sheetBody);
  mountAll(ctx);
  badge(inner).click();
  list(inner).children[0].click(); // 房租逾期看过了
  unseenBtn(inner).click();
  expect(visibleChips(inner)).toHaveLength(7);
  urgentBtn(inner).click();
  // 没看过的里面挑最急五张：停业/投诉/故障/缺货/预警
  expect(visibleChips(inner)
    .map(c => c.textContent.replace(/ · 正看着$/, '')))
    .toEqual(['《门店停业》', '《客人投诉》', '《冷柜故障》',
      '《牛肉缺货》', '《库存预警》']);
  urgentBtn(inner).click();
  // 切回来只摆回这边收走的，看过的那张还藏着
  expect(visibleChips(inner)).toHaveLength(7);
  expect(unseenBtn(inner).textContent).toBe('只看没看过的 7 张');
  allBtn(inner).click();
  expect(visibleChips(inner)).toHaveLength(8);
});

test('弹层开着让开：不切换；新卡归摊登记加固置顶', () => {
  const { ctx, sheetBody, inner, extra } = load();
  eightBusy(sheetBody);
  const n1 = card('chain410aBox', '门店空调维保怎么传到账上', '空调维保待处理');
  const n2 = card('chain410bBox', '后厨刀具磨刀更换怎么传到账上', '刀具磨刀待处理');
  const n3 = card('asset410Box', '物件总册', '食材册添新味');
  [n1, n2, n3].forEach(c => sheetBody.appendChild(c));
  mountAll(ctx);
  expect(ev(ctx, "ui410Classify('chain410aBox', '')")).toBe('ops');
  expect(ev(ctx, "ui410Classify('chain410bBox', '')")).toBe('ops');
  expect(ev(ctx, "ui410Classify('asset410Box', '')")).toBe('ops');
  expect(ev(ctx, "ui410Classify('chain410aCardBox', '')")).toBe('');
  expect(n1.style.order).toBe('-40');
  badge(inner).click();
  const modal = fakeEl('div'); modal.className = 'modal';
  modal.offsetHeight = 100; modal.offsetWidth = 100;
  const kid = fakeEl('div'); kid.textContent = '弹层';
  modal.appendChild(kid); extra.appendChild(modal);
  expect(ev(ctx, 'ui410ToggleUrgent()')).toBe(false);
  expect(ev(ctx, 'ui410UrgentOnly()')).toBe(false);
  extra.removeChild(modal);
  expect(ev(ctx, 'ui410ToggleUrgent()')).toBe(true);
});
