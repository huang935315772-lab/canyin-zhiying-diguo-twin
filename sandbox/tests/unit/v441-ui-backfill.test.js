/* twin v4.41 界面组回补：ui438（十一年后档）须认
 * ui439Hidden/ui440Hidden，ui439（十二年后档）须认
 * ui440Hidden——照 ui440 全认写法。叠档时钮面计数照
 * 交集、叠空有空态且点名叠着的档、交集为空按不动、
 * 落点不落到被后档收走的卡上。harness 同
 * v440-ui440.test.js。 */import { test, expect } from 'vitest';
import { createContext, runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
function srcOf(ver) {
  const HQ = fs.readFileSync(path.join(SB, 'ui' + ver + '.js'), 'utf8');
  const v = 'v4.' + String(ver).slice(1);
  const a = HQ.indexOf('/* ================= 总部界面改进（sandbox/ui' +
    ver + '.js）' + v);
  const b = HQ.indexOf('/* ================= 总部界面改进结束 ' + v);
  return (a >= 0 && b > a) ? HQ.slice(a, b) : '';
}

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
function setup(ver, cards) {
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
    ui438Classify: () => '', ui439Classify: () => '' });
  runInContext(srcOf(ver), ctx);
  return { ctx, doc, body, bar, row, list, chips, known,
    btn: () => doc.getElementById('ui' + ver + 'OnlyBtn'),
    empty: () => doc.getElementById('ui' + ver + 'Empty'),
    ev: s => runInContext(s, ctx) };
}
/* mine: 本档卡面话；btnCount: 未挑时钮面计数句；
 * emptyOne: 本档独说空态句首 */
const CASES = [
  { ver: 438, mine: '十一年后到期', later: 439, laterName: '十二年后到期',
    btnCount: '只看十到十一年内到期的 1 张 · 共 3 张',
    emptyOne: '十一年后到期的这会儿都没摆在名单里' },
  { ver: 438, mine: '十一年后到期', later: 440, laterName: '十三年后到期',
    btnCount: '只看十到十一年内到期的 1 张 · 共 3 张',
    emptyOne: '十一年后到期的这会儿都没摆在名单里' },
  { ver: 439, mine: '十二年后到期', later: 440, laterName: '十三年后到期',
    btnCount: '只看十一到十二年内到期的 1 张 · 共 3 张',
    emptyOne: '十二年后到期的这会儿都没摆在名单里' },
];

CASES.forEach(cs => {
  const tag = 'ui' + cs.ver + ' 叠 ui' + cs.later + ' 档';

  test(tag + '：钮面计数照交集，不报被后档收走的', () => {
    expect(srcOf(cs.ver).length).toBeGreaterThan(0);
    const { btn } = setup(cs.ver, [
      { id: 'aBox', text: cs.mine, hiddenClass: 'ui' + cs.later + 'Hidden' },
      { id: 'bBox', text: cs.mine },
      { id: 'cBox', text: '本月到期' },
    ]);
    expect(btn().textContent).toBe(cs.btnCount);
    expect(btn().attrs['aria-disabled']).toBe('false');
  });

  test(tag + '：叠空有空态，点名叠着的后档', () => {
    const { row, chips, btn, empty, ev } = setup(cs.ver, [
      { id: 'aBox', text: cs.mine, hiddenClass: 'ui' + cs.later + 'Hidden' },
      { id: 'bBox', text: cs.mine },
      { id: 'cBox', text: '本月到期' },
    ]);
    btn().click();
    expect(ev('ui' + cs.ver + 'Only()')).toBe(true);
    const bLater = fakeEl('button');
    bLater.id = 'ui' + cs.later + 'OnlyBtn';
    bLater.attrs['aria-pressed'] = 'true'; row.appendChild(bLater);
    chips[1].className += ' ui' + cs.later + 'Hidden';
    ev('_ui' + cs.ver + 'Paint()');
    expect(empty().hidden).toBe(false);
    expect(empty().textContent).toContain(cs.mine + '、' + cs.laterName +
      '这几档叠着，眼前一张都没摆着');
    bLater.attrs['aria-pressed'] = 'false';
    ev('_ui' + cs.ver + 'Paint()');
    expect(empty().hidden).toBe(false);
    expect(empty().textContent).toContain(cs.emptyOne);
  });

  test(tag + '：本档的都被后档收走时按不动，不叠出空名单', () => {
    const { btn, ev } = setup(cs.ver, [
      { id: 'aBox', text: cs.mine, hiddenClass: 'ui' + cs.later + 'Hidden' },
      { id: 'bBox', text: '本月到期' },
      { id: 'cBox', text: '明年到期' },
    ]);
    expect(btn().attrs['aria-disabled']).toBe('true');
    btn().click();
    expect(ev('ui' + cs.ver + 'Only()')).toBe(false);
  });

  test(tag + '：落点救援不落到被后档收走的卡上', () => {
    const { doc, chips, btn, ev } = setup(cs.ver, [
      { id: 'aBox', text: cs.mine, hiddenClass: 'ui' + cs.later + 'Hidden' },
      { id: 'bBox', text: cs.mine },
      { id: 'cBox', text: '本月到期' },
    ]);
    doc.activeElement = chips[2];
    btn().click();
    expect(ev('ui' + cs.ver + 'Only()')).toBe(true);
    expect(doc.activeElement).toBe(chips[1]);
  });
});
