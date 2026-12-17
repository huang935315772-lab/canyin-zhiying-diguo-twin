/* twin v3.86 界面组：长卡收起钮与会话内记忆、
 * 弹层提示条钳制、386Box 加固归摊置顶。 */
import { test, expect } from 'vitest';
import { createContext, runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const SRC = fs.readFileSync(path.join(SB, 'ui386.js'), 'utf8');

function matches(el, sel) {
  const s = String(sel).trim().split(/\s+/).pop();
  if (s[0] === '#') return el.id === s.slice(1);
  if (s[0] === '.') return String(el.className).split(' ').includes(s.slice(1));
  const m = s.match(/^\[id\$="([^"]*)"\]$/);
  if (m) return String(el.id).endsWith(m[1]);
  return String(el.tagName).toLowerCase() === s.toLowerCase();
}
function fakeEl(tag) {
  const el = { tagName: (tag || 'div').toUpperCase(), id: '',
    className: '', textContent: '', children: [], style: {},
    attrs: {}, listeners: {}, parentNode: null, dataset: {},
    offsetHeight: 0,
    appendChild(c) { c.parentNode = el; el.children.push(c); return c; },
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
    addEventListener(t, fn) {
      (el.listeners[t] = el.listeners[t] || []).push(fn);
    },
    fire(t) { (el.listeners[t] || []).slice().forEach(fn => fn({})); },
    click() { el.fire('click'); },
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
  Object.defineProperty(el, 'firstChild', {
    get: () => el.children[0] || null });
  Object.defineProperty(el, 'nextSibling', {
    get: () => {
      if (!el.parentNode) return null;
      const sibs = el.parentNode.children;
      return sibs[sibs.indexOf(el) + 1] || null;
    } });
  return el;
}
function card(id, title, height) {
  const c = fakeEl('div'); c.id = id; c.offsetHeight = height;
  c.textContent = title + '正文';
  const h = fakeEl('h4'); h.textContent = title; c.appendChild(h);
  const body = fakeEl('div'); body.textContent = '正文'; c.appendChild(body);
  return c;
}
function load() {
  const head = fakeEl('head');
  const sheetBody = fakeEl('div'); sheetBody.id = 'sheetBody';
  const bar = fakeEl('div'); bar.id = 'hqsplit370Bar';
  bar.textContent = '分组条'; sheetBody.appendChild(bar);
  const document = { head, createElement: t => fakeEl(t),
    getElementById: id => (sheetBody.id === id ? sheetBody : null) ||
      sheetBody.querySelectorAll('#' + id)[0] ||
      head.children.find(c => c.id === id) || null,
    querySelectorAll: sel => sheetBody.querySelectorAll(sel) };
  const ctx = { console, document, setInterval: () => 0,
    _hqsplit370Known: {},
    v385Classify: id => (/^tax/.test(id) ? 'fin' : '') };
  createContext(ctx);
  runInContext(SRC, ctx, { filename: 'ui386.js' });
  return { ctx, head, sheetBody, bar };
}
const ev = (ctx, code) => runInContext(code, ctx);

test('长卡才给收起钮：短卡、无题、整卡一团都不给', () => {
  const { ctx } = load();
  const ok = { id: 'supply386Box', height: 640, childCount: 3,
    hasTitle: true, empty: false };
  expect(ev(ctx, `v386FoldEligible(${JSON.stringify(ok)})`)).toBe(true);
  for (const bad of [{ height: 519 }, { id: 'deptTbl' },
    { childCount: 1 }, { hasTitle: false }, { empty: true }]) {
    const input = { ...ok, ...bad };
    expect(ev(ctx, `v386FoldEligible(${JSON.stringify(input)})`),
      JSON.stringify(bad)).toBe(false);
  }
});

test('收起记忆：点钮收起、卡重摆仍收起、再点展开、不重复摆钮', () => {
  const { ctx, sheetBody } = load();
  const long = card('supply386Box', '采购与库存', 640);
  const short = card('tax386Box', '税务台账', 200);
  sheetBody.appendChild(long); sheetBody.appendChild(short);
  ev(ctx, 'ui386Mount()');
  const rows = long.querySelectorAll('.v386FoldRow');
  expect(rows).toHaveLength(1);
  expect(short.querySelectorAll('.v386FoldRow')).toHaveLength(0);
  // 钮在题头下面自己一行，题头标了收起时留着
  expect(long.children[1]).toBe(rows[0]);
  expect(long.children[0].className).toContain('v386Keep');
  const btn = rows[0].querySelector('.v386FoldBtn');
  expect(btn.textContent).toContain('收起这张');
  expect(btn.attrs['aria-expanded']).toBe('true');
  expect(btn.attrs['aria-label']).toContain('采购与库存');
  btn.click();
  expect(long.className).toContain('v386Folded');
  expect(btn.textContent).toContain('展开这张');
  expect(btn.attrs['aria-expanded']).toBe('false');
  expect(ev(ctx, 'v386FoldCount()')).toBe(1);
  // 卡被重新摆一遍（新元素同 id）：记着的收起样子还在
  const again = card('supply386Box', '采购与库存', 640);
  sheetBody.children.splice(sheetBody.children.indexOf(long), 1, again);
  again.parentNode = sheetBody;
  ev(ctx, 'v386Guard()');
  expect(again.className).toContain('v386Folded');
  const btn2 = again.querySelector('.v386FoldBtn');
  expect(btn2.textContent).toContain('展开这张');
  ev(ctx, 'ui386Mount()'); ev(ctx, 'v386Guard()');
  expect(again.querySelectorAll('.v386FoldRow')).toHaveLength(1);
  btn2.click();
  expect(again.className).not.toContain('v386Folded');
  expect(ev(ctx, 'v386FoldCount()')).toBe(0);
  // 全部展开口
  btn2.click();
  expect(ev(ctx, 'v386FoldCount()')).toBe(1);
  ev(ctx, 'v386ExpandAll()');
  expect(ev(ctx, 'v386FoldCount()')).toBe(0);
  expect(again.className).not.toContain('v386Folded');
});

test('没分组条的页不摆收起钮（只管总部长页）', () => {
  const { ctx, sheetBody, bar } = load();
  sheetBody.children.splice(sheetBody.children.indexOf(bar), 1);
  const long = card('supply386Box', '采购与库存', 640);
  sheetBody.appendChild(long);
  expect(ev(ctx, '_v386SyncFolds()')).toBe(0);
  expect(long.querySelectorAll('.v386FoldRow')).toHaveLength(0);
});

test('386Box 归摊置顶，样式钳制与 44px 齐备、文案无实现话', () => {
  const { ctx, sheetBody, bar } = load();
  const tax = card('tax386Box', '税务台账', 200);
  sheetBody.appendChild(tax);
  ev(ctx, 'ui386Mount()');
  expect(ctx._hqsplit370Known.tax386).toBe('fin');
  expect(tax.style.order).toBe('-19');
  expect(sheetBody.children[sheetBody.children.indexOf(bar) + 1]).toBe(tax);
  const css = ev(ctx, 'V386_CSS');
  for (const s of ['.v386FoldBtn{flex:0 1 auto;min-width:44px;',
    'min-height:44px', '.v386Folded>*:not(.v386Keep):not(.v386FoldRow)',
    '#toast{max-width:calc(100vw - 24px)!important',
    'max-height:calc(100dvh - 24px)!important',
    '[id$="386Box"]{max-width:100%', '[id$="386Box"]:empty',
    '#sheetBody>*{max-width:100%']) {
    expect(css, s).toContain(s);
  }
  expect(SRC).toContain('长卡收起与遮挡加固 v3.86');
  expect(SRC).toContain('长卡收起与遮挡加固结束 v3.86');
  expect(SRC).not.toMatch(/localStorage|sessionStorage/);
  const visible = SRC.match(/'[^']*(收起|展开)[^']*'/g).join(' ');
  expect(visible).not.toMatch(/引擎|模型|状态机|LLM|工作台|口径/);
});
