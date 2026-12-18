/* twin v4.26 界面组：总部有事名单「只看后年到期
 * 的」。只认明说后年/两年后/二十四个月后/还有三
 * 百六十六到七百三十天到期的；明年、一年后、三百
 * 六十五天内、七百三十一天后、大后年、临近没说
 * 清、已逾期、后年无到期、为零不算；与既有各档
 * 叠用交集计数同步，叠空只由排最前那档说一句；
 * 纯显示不落键、44px；chain426a/chain426b/
 * asset426 新卡归经营门店那摊。 */
import { test, expect } from 'vitest';
import { createContext, runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const SRC = fs.readFileSync(path.join(SB, 'ui426.js'), 'utf8');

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
  const m = s.match(/^([a-z]+)?((?:\.[a-zA-Z0-9_-]+)*)$/);
  if (!m) return false;
  if (m[1] && el.tagName.toLowerCase() !== m[1]) return false;
  return m[2].split('.').filter(Boolean)
    .every(c => String(el.className).split(/\s+/).includes(c));
}
function fakeEl(tag) {
  const el = { tagName: (tag || 'div').toUpperCase(), id: '',
    className: '', textContent: '', children: [], style: {},
    attrs: {}, listeners: {}, parentNode: null, dataset: {},
    hidden: false, focused: false, offsetHeight: 10, offsetWidth: 10,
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
    click() { (el.listeners.click || []).forEach(fn => fn({ target: el })); },
    focus() { el.focused = true; if (el._doc) el._doc.activeElement = el; },
    querySelectorAll(sel) { const out = [];
      const walk = n => { (n.children || []).forEach(c => {
        if (String(sel).split(',').some(s => matchOne(c, s))) out.push(c);
        walk(c); }); };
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
/* cards: [{id, text, hiddenClass}] —— 卡面话 + 名单卡名钮 */
function setup(cards) {
  const byId = {};
  const doc = { head: fakeEl('head'), activeElement: null,
    createElement: t => { const e = fakeEl(t); e._doc = doc; return e; },
    getElementById: id => { if (byId[id]) return byId[id];
      let found = null; const walk = n => { (n.children || []).forEach(c => {
        if (c.id === id) found = c; walk(c); }); };
      Object.values(byId).forEach(walk); return found; },
    querySelectorAll: sel => { const out = [];
      Object.values(byId).forEach(el => {
        if (String(sel).split(',').some(s => matchOne(el, s))) out.push(el);
        el.querySelectorAll(sel).forEach(x => { if (!out.includes(x)) out.push(x); }); });
      return out; } };
  const reg = el => { el._doc = doc; if (el.id) byId[el.id] = el;
    (el.children || []).forEach(reg); return el; };
  const body = fakeEl('div'); body.id = 'sheetBody';
  const bar = fakeEl('div'); bar.id = 'hqsplit370Bar'; body.appendChild(bar);
  const row = fakeEl('div'); row.id = 'ui407SeenRow'; body.appendChild(row);
  const list = fakeEl('div'); list.id = 'ui406BusyList'; body.appendChild(list);
  const chips = cards.map(c => {
    const card = fakeEl('div'); card.id = c.id; card.textContent = c.text;
    body.appendChild(card);
    const chip = fakeEl('button'); chip.textContent = '《' + c.id + '》';
    chip.dataset.ui406CardId = c.id;
    if (c.hiddenClass) chip.className = c.hiddenClass;
    list.appendChild(chip); return chip;
  });
  reg(body);
  const known = {};
  const ctx = createContext({ document: doc, console,
    setTimeout: fn => { fn(); return 0; }, setInterval: () => 0,
    _hqsplit370Known: known,
    ui425Classify: id => (String(id).toLowerCase() === 'old425box' ? 'fin' : '') });
  runInContext(SRC, ctx);
  return { ctx, doc, body, bar, row, list, chips, known,
    btn: () => doc.getElementById('ui426OnlyBtn'),
    empty: () => doc.getElementById('ui426Empty'),
    ev: s => runInContext(s, ctx) };
}
const MIX = [
  { id: 'aBox', text: '长约后年到期，记得提前谈续约' },
  { id: 'bBox', text: '还有400天到期' },
  { id: 'cBox', text: '明年到期，先排上' },
  { id: 'dBox', text: '本月到期' },
];

test('认卡话：后年档边界与不算的那类', () => {
  const { ev } = setup(MIX);
  const yes = ['后年到期', '后年内到期', '两年后到期', '二十四个月后到期',
    '24个月后到期', '还有366天到期', '还有730天到期', '还剩三百六十六天到期',
    '七百三十天后到期', '四百零五天到期', '合同还有500日就到期'];
  const no = ['明年到期', '一年后到期', '十二个月后到期', '还有365天到期',
    '还有731天到期', '七百三十一天后到期', '大后年到期', '三年后到期',
    '临近到期', '已逾期，到期未缴', '后年无到期', '后年到期为零',
    '后年到期：0件', '0件后年到期', '本月到期', ''];
  yes.forEach(t => expect(ev(`_ui426LaterYearText(${JSON.stringify(t)})`), t).toBe(true));
  no.forEach(t => expect(ev(`_ui426LaterYearText(${JSON.stringify(t)})`), t).toBe(false));
  expect(ev("_ui426CnNum('七百三十')")).toBe(730);
  expect(ev("_ui426CnNum('四百零五')")).toBe(405);
  expect(ev("_ui426CnNum('三百六十六')")).toBe(366);
});

test('切换钮：计数、只摆后年、再点摆回、落点救援', () => {
  const { doc, chips, btn, ev } = setup(MIX);
  expect(btn()).toBeTruthy();
  expect(btn().textContent).toBe('只看后年到期的 2 张 · 共 4 张');
  expect(btn().attrs['aria-disabled']).toBe('false');
  expect(ev('ui426LaterYearCount()')).toBe(2);
  doc.activeElement = chips[2]; /* 落点在要收走的明年卡上 */
  btn().click();
  expect(ev('ui426Only()')).toBe(true);
  expect(btn().attrs['aria-pressed']).toBe('true');
  expect(btn().textContent).toBe('后年到期的 2 张摆着 · 看全部 4 张');
  expect(chips[0].className).not.toContain('ui426Hidden');
  expect(chips[2].className).toContain('ui426Hidden');
  expect(chips[3].className).toContain('ui426Hidden');
  expect(doc.activeElement).toBe(chips[0]); /* 顺到还摆着的第一张 */
  btn().click();
  expect(ev('ui426Only()')).toBe(false);
  expect(chips.every(c => !c.className.includes('ui426Hidden'))).toBe(true);
  /* 重复挂载不摆第二份 */
  ev('ui426Mount(); ui426Init()');
  expect(doc.querySelectorAll('#ui426OnlyBtn').length).toBe(1);
});

test('叠明年档：计数照交集，叠空只由排最前那档说话', () => {
  const cards = [
    { id: 'aBox', text: '后年到期', hiddenClass: 'ui424Hidden' },
    { id: 'bBox', text: '还有500天到期' },
    { id: 'cBox', text: '明年到期' },
  ];
  const { row, chips, btn, empty, ev } = setup(cards);
  /* 眼前摆着 b/c，后年的只有 b 一张 */
  expect(btn().textContent).toBe('只看后年到期的 1 张 · 共 3 张');
  btn().click();
  expect(ev('ui426Only()')).toBe(true);
  expect(chips[2].className).toContain('ui426Hidden');
  /* 明年档再把 b 也收走：叠空，明年档排在前，由它说话，这边不重复 */
  const b424 = fakeEl('button'); b424.id = 'ui424OnlyBtn';
  b424.attrs['aria-pressed'] = 'true'; row.appendChild(b424);
  chips[1].className += ' ui424Hidden';
  ev('_ui426Paint()');
  expect(empty().hidden).toBe(true);
  /* 明年档关掉、只剩后年档叠空：这边直说 */
  b424.attrs['aria-pressed'] = 'false';
  ev('_ui426Paint()');
  expect(empty().hidden).toBe(false);
  expect(empty().textContent).toContain('后年到期的这会儿都没摆在名单里');
});

test('没哪张/都后年到期：钮按不动、钮面直说', () => {
  const none = setup([{ id: 'aBox', text: '本月到期' },
    { id: 'bBox', text: '明年到期' }]);
  expect(none.btn().textContent).toContain('没哪张说后年到期');
  expect(none.btn().attrs['aria-disabled']).toBe('true');
  none.btn().click();
  expect(none.ev('ui426Only()')).toBe(false);
  const all = setup([{ id: 'aBox', text: '后年到期' },
    { id: 'bBox', text: '还有600天到期' }]);
  expect(all.btn().textContent).toContain('有事的都后年到期');
  expect(all.btn().attrs['aria-disabled']).toBe('true');
  all.btn().click();
  expect(all.ev('ui426Only()')).toBe(false);
});

test('新卡归摊登记+置顶，内层盒子不算卡', () => {
  const { body, bar, known, ev } = setup(MIX);
  expect(ev("ui426Classify('supply426Box','')")).toBe('ops');
  expect(ev("ui426Classify('chain426Box','')")).toBe('ops');
  expect(ev("ui426Classify('asset426Box','')")).toBe('ops');
  expect(ev("ui426Classify('chain426CardBox','')")).toBe('');
  expect(ev("ui426Classify('old425Box','')")).toBe('fin'); /* 往下认 ui425 */
  expect(known.supply426).toBe('ops');
  expect(known.asset426).toBe('ops');
  const card = fakeEl('div'); card.id = 'supply426Box';
  card.textContent = '新卡'; body.appendChild(card);
  ev('_ui426Sync()');
  expect(card.style.order).toBe('-55');
  expect(body.children[body.children.indexOf(bar) + 1]).toBe(card);
});

test('CSS：44px、折行不压邻卡、新卡不溢出；文案无实现词', () => {
  const { ev } = setup(MIX);
  const css = ev('UI426_CSS');
  expect(css).toMatch(/#ui426OnlyBtn\{[^}]*min-height:44px/);
  expect(css).toContain('#ui406BusyList button.ui426Hidden{display:none!important}');
  expect(css).toMatch(/#ui426Empty\{[^}]*max-width:100%/);
  expect(css).toMatch(/#ui426Empty\{[^}]*overflow-wrap:anywhere/);
  expect(css).toMatch(/chain426.*max-width:100%/s);
  expect(css).toMatch(/overflow-x:hidden/);
  expect(css).toMatch(/table\{[^}]*overflow-x:auto/);
  expect(SRC).not.toMatch(/引擎|状态机|模型口径|工作台皮肤|LLM|GOAP/);
});
