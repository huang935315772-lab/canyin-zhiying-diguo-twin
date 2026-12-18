/* twin v4.39 界面组：总部有事名单「只看十一到十二年
 * 内到期的」。只认明说十二年后/一百四十四个月后/还有
 * 四千零一十六到四千三百八十天到期的；十一年后、
 * 四千零一十五天内、四千三百八十一天后、十三年后、
 * 临近没说清、已逾期、十二年后无到期、为零不算；
 * 与既有各档（含十一年后档）叠用交集计数同步，叠空
 * 只由排最前那档说一句；纯显示不落键、44px。实现
 * 随 hq.js 尾部 ui439 块（标记之间截取）。 */import { test, expect } from 'vitest';
import { createContext, runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const HQ = fs.readFileSync(path.join(SB, 'ui439.js'), 'utf8');
const _a = HQ.indexOf('/* ================= 总部界面改进（sandbox/ui439.js）v4.39');
const _b = HQ.indexOf('/* ================= 总部界面改进结束 v4.39');
const SRC = (_a >= 0 && _b > _a) ? HQ.slice(_a, _b) : '';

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
function setup(cards, opts) {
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
  if (opts && opts.dialog) { const dlg = fakeEl('div');
    dlg.className = 'modal'; dlg.textContent = '正办着事';
    body.appendChild(dlg); }
  reg(body);
  const known = {};
  const ctx = createContext({ document: doc, console,
    setTimeout: fn => { fn(); return 0; }, setInterval: () => 0,
    _hqsplit370Known: known,
    ui439Classify: id => '' });
  runInContext(SRC, ctx);
  return { ctx, doc, body, bar, row, list, chips, known,
    btn: () => doc.getElementById('ui439OnlyBtn'),
    empty: () => doc.getElementById('ui439Empty'),
    ev: s => runInContext(s, ctx) };
}
const MIX = [
  { id: 'aBox', text: '长约十二年后到期，记得提前谈续约' },
  { id: 'bBox', text: '还有4200天到期' },
  { id: 'cBox', text: '十一年后到期，先排上' },
  { id: 'dBox', text: '本月到期' },
];

test('认卡话：十一到十二年档边界与不算的那类', () => {
  expect(SRC.length).toBeGreaterThan(0);
  const { ev } = setup(MIX);
  const yes = ['十二年后到期', '一百四十四个月后到期', '144个月后到期',
    '还有4016天到期', '还有4380天到期', '还剩四千零一十六天到期',
    '四千三百八十天后到期', '四千二百天到期', '合同还有4200日就到期'];
  const no = ['十一年后到期', '一百三十二个月后到期', '132个月后到期',
    '十年后到期', '还有4015天到期', '还有4381天到期',
    '四千三百八十一天后到期', '十三年后到期',
    '一百五十六个月后到期', '156个月后到期', '九年后到期', '明年到期',
    '临近到期', '已逾期，到期未缴', '十二年后无到期', '十二年后到期为零',
    '十二年后到期：0件', '0件十二年后到期', '本月到期', ''];
  yes.forEach(t => expect(ev(`_ui439TwelveYearText(${JSON.stringify(t)})`), t).toBe(true));
  no.forEach(t => expect(ev(`_ui439TwelveYearText(${JSON.stringify(t)})`), t).toBe(false));
  expect(ev("_ui439CnNum('四千零一十六')")).toBe(4016);
  expect(ev("_ui439CnNum('四千三百八十')")).toBe(4380);
  expect(ev("_ui439CnNum('四千二百')")).toBe(4200);
});

test('切换钮：计数、只摆十二年后、再点摆回、落点救援', () => {
  const { doc, chips, btn, ev } = setup(MIX);
  expect(btn()).toBeTruthy();
  expect(btn().textContent).toBe('只看十一到十二年内到期的 2 张 · 共 4 张');
  expect(btn().attrs['aria-disabled']).toBe('false');
  expect(ev('ui439TwelveYearCount()')).toBe(2);
  doc.activeElement = chips[2];
  btn().click();
  expect(ev('ui439Only()')).toBe(true);
  expect(btn().attrs['aria-pressed']).toBe('true');
  expect(btn().textContent).toBe('十二年后到期的 2 张摆着 · 看全部 4 张');
  expect(chips[0].className).not.toContain('ui439Hidden');
  expect(chips[2].className).toContain('ui439Hidden');
  expect(chips[3].className).toContain('ui439Hidden');
  expect(doc.activeElement).toBe(chips[0]);
  btn().click();
  expect(ev('ui439Only()')).toBe(false);
  expect(chips.every(c => !c.className.includes('ui439Hidden'))).toBe(true);
  ev('ui439Mount(); ui439Init()');
  expect(doc.querySelectorAll('#ui439OnlyBtn').length).toBe(1);
});

test('叠十一年后档：计数照交集，叠空只由排最前那档说话', () => {
  const cards = [
    { id: 'aBox', text: '十二年后到期', hiddenClass: 'ui438Hidden' },
    { id: 'bBox', text: '还有4200天到期' },
    { id: 'cBox', text: '十一年后到期' },
  ];
  const { row, chips, btn, empty, ev } = setup(cards);
  expect(btn().textContent).toBe('只看十一到十二年内到期的 1 张 · 共 3 张');
  btn().click();
  expect(ev('ui439Only()')).toBe(true);
  expect(chips[2].className).toContain('ui439Hidden');
  const b438 = fakeEl('button'); b438.id = 'ui438OnlyBtn';
  b438.attrs['aria-pressed'] = 'true'; row.appendChild(b438);
  chips[1].className += ' ui438Hidden';
  ev('_ui439Paint()');
  expect(empty().hidden).toBe(true);
  b438.attrs['aria-pressed'] = 'false';
  ev('_ui439Paint()');
  expect(empty().hidden).toBe(false);
  expect(empty().textContent).toContain('十二年后到期的这会儿都没摆在名单里');
});

test('没哪张/都十二年后到期：钮按不动、钮面直说', () => {
  const none = setup([{ id: 'aBox', text: '本月到期' },
    { id: 'bBox', text: '十一年后到期' }]);
  expect(none.btn().textContent).toContain('没哪张说十二年后到期');
  expect(none.btn().attrs['aria-disabled']).toBe('true');
  none.btn().click();
  expect(none.ev('ui439Only()')).toBe(false);
  const all = setup([{ id: 'aBox', text: '十二年后到期' },
    { id: 'bBox', text: '还有4200天到期' }]);
  expect(all.btn().textContent).toContain('有事的都十二年后到期');
  expect(all.btn().attrs['aria-disabled']).toBe('true');
  all.btn().click();
  expect(all.ev('ui439Only()')).toBe(false);
});

test('弹层开着：不添钮、不切换', () => {
  const { btn, ev } = setup(MIX, { dialog: true });
  expect(btn()).toBeFalsy();
  expect(ev('ui439ToggleOnly()')).toBe(false);
  expect(ev('ui439Only()')).toBe(false);
});

test('CSS：44px、折行不压邻卡；文案无实现词', () => {
  const { ev } = setup(MIX);
  const css = ev('UI439_CSS');
  expect(css).toMatch(/#ui439OnlyBtn\{[^}]*min-height:44px/);
  expect(css).toContain('#ui406BusyList button.ui439Hidden{display:none!important}');
  expect(css).toMatch(/#ui439Empty\{[^}]*max-width:100%/);
  expect(css).toMatch(/#ui439Empty\{[^}]*overflow-wrap:anywhere/);
  expect(SRC).not.toMatch(/引擎|状态机|模型口径|工作台皮肤|LLM|GOAP/);
});
