/* twin v4.25 界面组修复（工人B）：顶栏≤1600 数据卡
 * 可收缩、副标省略且 title 写全称、#top 不溢出；
 * sheet min-width:0 且不盖右面板；ui407 计数按交
 * 集、徽标改「有事共N张」、焦点救援认全各档藏卡；
 * 数据卡键盘可达；toast 读屏播报。 */
import { test, expect } from 'vitest';
import { createContext, runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const SRC407 = fs.readFileSync(path.join(SB, 'ui407.js'), 'utf8');
const SRC = fs.readFileSync(path.join(SB, 'ui425.js'), 'utf8');

function fakeEl(tag) {
  const el = { tagName: (tag || 'div').toUpperCase(), id: '',
    className: '', textContent: '', children: [], style: {},
    attrs: {}, listeners: {}, parentNode: null, dataset: {},
    hidden: false, focused: false, clicks: 0,
    offsetHeight: 10, offsetWidth: 10,
    appendChild(c) { c.parentNode = el; el.children.push(c); return c; },
    removeChild(c) { const i = el.children.indexOf(c);
      if (i >= 0) el.children.splice(i, 1); c.parentNode = null; return c; },
    insertBefore(c, ref) { const i = ref ? el.children.indexOf(ref) : -1;
      if (c.parentNode) { const j = c.parentNode.children.indexOf(c);
        if (j >= 0) c.parentNode.children.splice(j, 1); }
      if (i >= 0) el.children.splice(i, 0, c); else el.children.push(c);
      c.parentNode = el; return c; },
    setAttribute(k, v) { el.attrs[k] = String(v); },
    getAttribute(k) { return k in el.attrs ? el.attrs[k] : null; },
    removeAttribute(k) { delete el.attrs[k]; },
    addEventListener(t, fn) { (el.listeners[t] = el.listeners[t] || []).push(fn); },
    click() { el.clicks += 1;
      (el.listeners.click || []).forEach(fn => fn({ target: el })); },
    focus() { el.focused = true; if (el._doc) el._doc.activeElement = el; },
    querySelectorAll(sel) { const out = [];
      const walk = n => { (n.children || []).forEach(c => {
        if (matchSel(c, sel)) out.push(c); walk(c); }); };
      walk(el); return out; },
    querySelector(sel) { return el.querySelectorAll(sel)[0] || null; },
  };
  Object.defineProperty(el, 'classList', { get() { return {
    contains: n => String(el.className).split(/\s+/).includes(n),
    toggle: (n, on) => { const p = String(el.className).split(/\s+/)
      .filter(x => x && x !== n); if (on) p.push(n);
      el.className = p.join(' '); } }; } });
  Object.defineProperty(el, 'nextSibling', { get() {
    if (!el.parentNode) return null;
    const k = el.parentNode.children;
    return k[k.indexOf(el) + 1] || null; } });
  return el;
}
function matchSel(el, sel) {
  return String(sel).split(',').some(s => {
    s = s.trim().split(/\s+/).pop();
    if (s[0] === '#') return el.id === s.slice(1);
    if (s[0] === '.') return s.slice(1).split('.')
      .every(c => String(el.className).split(/\s+/).includes(c));
    const m = s.match(/^([a-z]+)?((?:\.[a-zA-Z0-9_-]+)*)$/);
    if (!m) return false;
    if (m[1] && el.tagName.toLowerCase() !== m[1]) return false;
    return m[2].split('.').filter(Boolean)
      .every(c => String(el.className).split(/\s+/).includes(c));
  });
}
function setup() {
  const byId = {};
  const doc = { head: fakeEl('head'), activeElement: null,
    createElement: t => { const e = fakeEl(t); e._doc = doc; return e; },
    getElementById: id => { if (byId[id]) return byId[id];
      let found = null; const walk = n => { (n.children || []).forEach(c => {
        if (c.id === id) found = c; walk(c); }); };
      Object.values(byId).forEach(walk); return found; },
    querySelectorAll: sel => { const out = [];
      Object.values(byId).forEach(el => { if (matchSel(el, sel)) out.push(el);
        el.querySelectorAll(sel).forEach(x => { if (!out.includes(x)) out.push(x); }); });
      return out; } };
  const reg = el => { el._doc = doc; if (el.id) byId[el.id] = el;
    (el.children || []).forEach(reg); return el; };
  // 顶栏三张数据卡
  const top = fakeEl('header'); top.id = 'top';
  const mkCard = (id, v, l, title) => {
    const card = fakeEl('div'); card.id = id;
    card.className = 'tstat clickable'; card.attrs.title = title;
    const inner = fakeEl('div');
    const vv = fakeEl('div'); vv.className = 'v'; vv.textContent = v;
    const ll = fakeEl('div'); ll.className = 'l'; ll.textContent = l;
    inner.appendChild(vv); inner.appendChild(ll); card.appendChild(inner);
    card._l = ll; top.appendChild(card); return card; };
  const cash = mkCard('stCashCard', '¥1,266万', '可用现金', '点击查看损益总览');
  const rev = mkCard('stRevCard', '¥1.76亿', '累计营收（开业至今）', '点击查看单店对比');
  const store = mkCard('stStoreCard', '68', '全国门店 · 本市 8 家', '点击进入门店管理');
  reg(top);
  const toast = fakeEl('div'); toast.id = 'toast'; reg(toast);
  // 名单：4 张，2 张被别的档收走（ui424/ui418），1 张看过
  const bar = fakeEl('div'); bar.id = 'hqsplit370Bar';
  const badge = fakeEl('button'); badge.id = 'ui406BusyBadgeBtn';
  badge.textContent = '眼前有事 4 张 · 收起名单';
  badge.attrs['aria-label'] = '眼前有事 4 张，名单正展开着，点这里收回';
  const list = fakeEl('div'); list.id = 'ui406BusyList';
  const chips = ['甲', '乙', '丙', '丁'].map((t, i) => {
    const c = fakeEl('button'); c.textContent = '《' + t + '》';
    c.dataset.ui406CardId = 'card' + i; c.dataset.ui406CardTitle = t;
    list.appendChild(c); return c; });
  chips[1].className = 'ui424Hidden';
  chips[2].className = 'ui418Hidden';
  bar.appendChild(badge); bar.appendChild(list); reg(bar);
  const body = fakeEl('div'); body.id = 'sheetBody'; reg(body);
  const ctx = createContext({ document: doc, console,
    setTimeout: fn => { fn(); return 0; },
    setInterval: () => 0, ui406ListOpen: () => true });
  runInContext(SRC407, ctx);
  runInContext(SRC, ctx);
  return { ctx, doc, byId, cash, rev, store, toast, badge, list, chips,
    ev: s => runInContext(s, ctx) };
}

test('CSS：顶栏收缩省略、sheet 不盖右面板', () => {
  const { ev } = setup();
  const css = ev('UI425_CSS');
  expect(css).toMatch(/#top\{[^}]*overflow:hidden/);
  expect(css).toContain('@media (max-width:1600px)');
  expect(css).toMatch(/#top \.tstat\{[^}]*min-width:0/);
  expect(css).toMatch(/#top \.tstat\{[^}]*flex:0 1 auto/);
  expect(css).toMatch(/\.tstat \.l\{[^}]*text-overflow:ellipsis/);
  expect(css).toMatch(/#dmCtl\{[^}]*flex:none/);
  expect(css).toMatch(/#sheet\{[^}]*min-width:0/);
  expect(css).toMatch(/#sheetWrap\{[^}]*padding-right:312px/);
});

test('数据卡 role/tabindex/键盘/title 全称', () => {
  const { cash, rev } = setup();
  expect(cash.attrs.role).toBe('button');
  expect(cash.attrs.tabindex).toBe('0');
  expect(rev.attrs.title).toContain('累计营收（开业至今）');
  expect(rev._l.attrs.title).toBe('累计营收（开业至今）');
  const kd = cash.listeners.keydown || [];
  expect(kd.length).toBeGreaterThan(0);
  kd.forEach(fn => fn({ key: 'Enter', preventDefault() {} }));
  expect(cash.clicks).toBe(1);
  kd.forEach(fn => fn({ key: ' ', preventDefault() {} }));
  expect(cash.clicks).toBe(2);
  kd.forEach(fn => fn({ key: 'a', preventDefault() {} }));
  expect(cash.clicks).toBe(2);
});

test('toast aria-live 播报', () => {
  const { toast } = setup();
  expect(toast.attrs['aria-live']).toBe('polite');
  expect(toast.attrs.role).toBe('status');
});

test('ui407 计数交集 + 徽标有事共N张', () => {
  const { doc, badge, ev } = setup();
  const byId = { ui407AllBtn: doc.getElementById('ui407AllBtn'), ui407UnseenBtn: doc.getElementById('ui407UnseenBtn') };
  // 4 张里 2 张被别的档收走：全部交集 2、没看过交集 2
  expect(byId.ui407AllBtn.textContent).toBe('全部 2 张');
  expect(byId.ui407UnseenBtn.textContent).toBe('只看没看过的 2 张');
  expect(badge.textContent).toBe('有事共 4 张 · 收起名单');
  expect(badge.attrs['aria-label']).toContain('有事共 4 张');
  expect(ev('ui425Counts()')).toEqual({ total: 4, inter: 2, unseenInter: 2 });
});

test('焦点救援认全各档藏卡', () => {
  const { doc, chips, ev } = setup();
  // 落点在被 ui424 收走的乙上，救援须跳过 ui418 藏的丙、落到丁
  doc.activeElement = chips[1];
  ev('_ui425Sync()');
  expect(doc.activeElement).toBe(chips[3]);
  // ui407 救援正则补全 18/19/20/22/23/24/26（v4.26 加后年档）
  expect(SRC407).toMatch(/ui4\(10\|12\|14\|15\|16\|18\|19\|20\|22\|23\|24\|26\)Hidden/);
});
