/* twin v3.87 界面组：总部卡片密度切换与会话内记忆、
 * 弹层开让开、387Box 加固归摊置顶。 */
import { test, expect } from 'vitest';
import { createContext, runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const SRC = fs.readFileSync(path.join(SB, 'ui387.js'), 'utf8');

function matchOne(el, s) {
  s = s.trim().split(/\s+/).pop();
  if (s[0] === '#') return el.id === s.slice(1);
  if (s[0] === '.') return String(el.className).split(' ').includes(s.slice(1));
  let m = s.match(/^\[id\$="([^"]*)"\]$/);
  if (m) return String(el.id).endsWith(m[1]);
  m = s.match(/^\[role="([^"]*)"\]$/);
  if (m) return el.attrs.role === m[1];
  return String(el.tagName).toLowerCase() === s.toLowerCase();
}
function matches(el, sel) {
  return String(sel).split(',').some(s => matchOne(el, s));
}
function fakeEl(tag) {
  const el = { tagName: (tag || 'div').toUpperCase(), id: '',
    className: '', textContent: '', children: [], style: {},
    attrs: {}, listeners: {}, parentNode: null, dataset: {},
    offsetHeight: 0, offsetWidth: 0,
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
function card(id, title) {
  const c = fakeEl('div'); c.id = id;
  c.textContent = title + '正文';
  const h = fakeEl('h4'); h.textContent = title; c.appendChild(h);
  const body = fakeEl('div'); body.textContent = '正文'; c.appendChild(body);
  return c;
}
function load() {
  const head = fakeEl('head');
  const sheetBody = fakeEl('div'); sheetBody.id = 'sheetBody';
  const bar = fakeEl('div'); bar.id = 'hqsplit370Bar';
  const inner = fakeEl('div'); inner.textContent = '分组';
  bar.appendChild(inner); sheetBody.appendChild(bar);
  const extra = fakeEl('div'); // 页外弹层挂这儿
  const find = id => (sheetBody.id === id ? sheetBody : null) ||
    sheetBody.querySelectorAll('#' + id)[0] ||
    extra.querySelectorAll('#' + id)[0] ||
    head.children.find(c => c.id === id) || null;
  const document = { head, createElement: t => fakeEl(t),
    getElementById: find,
    querySelectorAll: sel => sheetBody.querySelectorAll(sel)
      .concat(extra.querySelectorAll(sel)) };
  const ctx = { console, document, setInterval: () => 0,
    _hqsplit370Known: {},
    v386Classify: id => (/^tax/.test(id) ? 'fin' : '') };
  createContext(ctx);
  runInContext(SRC, ctx, { filename: 'ui387.js' });
  return { ctx, head, sheetBody, bar, inner, extra };
}
const ev = (ctx, code) => runInContext(code, ctx);

test('密度切换：点钮摆紧、再点摆松、页重摆仍记着、不重复摆钮', () => {
  const { ctx, sheetBody, inner } = load();
  ev(ctx, 'ui387Mount()');
  const btns = inner.querySelectorAll('#v387DensityBtn');
  expect(btns).toHaveLength(1);
  const btn = btns[0];
  expect(btn.textContent).toBe('卡片摆紧些');
  expect(btn.attrs['aria-pressed']).toBe('false');
  expect(ev(ctx, 'v387Density()')).toBe('roomy');
  expect(sheetBody.className).not.toContain('v387Compact');
  btn.click();
  expect(ev(ctx, 'v387Density()')).toBe('compact');
  expect(sheetBody.className).toContain('v387Compact');
  expect(btn.textContent).toBe('卡片摆松些');
  expect(btn.attrs['aria-pressed']).toBe('true');
  expect(btn.attrs['aria-label']).toContain('摆松些');
  // 页重新摆一遍：类丢了、钮没了，记着的摆法照旧补回
  sheetBody.className = '';
  inner.children.splice(inner.children.indexOf(btn), 1);
  ev(ctx, 'v387Guard()');
  expect(sheetBody.className).toContain('v387Compact');
  const btn2 = inner.querySelectorAll('#v387DensityBtn');
  expect(btn2).toHaveLength(1);
  expect(btn2[0].textContent).toBe('卡片摆松些');
  ev(ctx, 'ui387Mount()'); ev(ctx, 'v387Guard()');
  expect(inner.querySelectorAll('#v387DensityBtn')).toHaveLength(1);
  btn2[0].click(); // 可关：原样放回
  expect(ev(ctx, 'v387Density()')).toBe('roomy');
  expect(sheetBody.className).not.toContain('v387Compact');
  // 只认两个说法，别的当摆松
  expect(ev(ctx, "v387SetDensity('compact')")).toBe('compact');
  expect(ev(ctx, "v387SetDensity('随便')")).toBe('roomy');
  expect(ev(ctx, 'v387ToggleDensity()')).toBe('compact');
});

test('没分组条的页不摆钮（只管总部长页）', () => {
  const { ctx, sheetBody, bar } = load();
  sheetBody.children.splice(sheetBody.children.indexOf(bar), 1);
  expect(ev(ctx, '_v387EnsureBtn()')).toBe(false);
  expect(sheetBody.querySelectorAll('#v387DensityBtn')).toHaveLength(0);
});

test('弹层开着先让开：不添钮不挪卡，关了再摆；空弹层不挡', () => {
  const { ctx, sheetBody, bar, inner, extra } = load();
  const tax = card('tax387Box', '税务台账');
  sheetBody.appendChild(tax);
  // 页在弹层开着时重摆：钮没了，也不许在背后补
  inner.children.length = 0;
  const dlg = fakeEl('div'); dlg.className = 'modal';
  dlg.textContent = '确认一下'; dlg.offsetHeight = 200;
  dlg.offsetWidth = 320; extra.appendChild(dlg);
  expect(ev(ctx, '_v387DialogOpen()')).toBe(true);
  expect(ev(ctx, '_v387Sync()')).toBe(0);
  expect(inner.querySelectorAll('#v387DensityBtn')).toHaveLength(0);
  expect(tax.dataset.v387Top).toBeUndefined();
  dlg.style.display = 'none'; // 关了
  expect(ev(ctx, '_v387DialogOpen()')).toBe(false);
  expect(ev(ctx, '_v387Sync()')).toBe(1);
  expect(inner.querySelectorAll('#v387DensityBtn')).toHaveLength(1);
  expect(tax.dataset.v387Top).toBe('1');
  // 空着的弹层盒子不算开着
  const empty = fakeEl('div'); empty.id = 'crSheet';
  empty.offsetHeight = 10; empty.offsetWidth = 10;
  extra.appendChild(empty);
  expect(ev(ctx, '_v387DialogOpen()')).toBe(false);
});

test('387Box 归摊置顶，摆紧只收留白不藏不裁，钳制与文案齐备', () => {
  const { ctx, sheetBody, bar } = load();
  const tax = card('tax387Box', '税务台账');
  sheetBody.appendChild(tax);
  ev(ctx, 'ui387Mount()');
  expect(ctx._hqsplit370Known.tax387).toBe('fin');
  expect(tax.style.order).toBe('-20');
  expect(sheetBody.children[sheetBody.children.indexOf(bar) + 1]).toBe(tax);
  const css = ev(ctx, 'V387_CSS');
  for (const s of ['#v387DensityBtn{flex:0 0 auto;min-width:44px;',
    'min-height:44px',
    '.v387Compact>*:not(#hqsplit370Bar):not(#v365Dir)',
    'margin-bottom:8px!important',
    '#sheetBody.v387Compact button{min-height:44px}',
    '#toast{max-width:calc(100vw - 24px)!important',
    'max-height:calc(100dvh - 24px)!important',
    '[id$="387Box"]{max-width:100%', '[id$="387Box"]:empty',
    '#sheetBody>*{max-width:100%']) {
    expect(css, s).toContain(s);
  }
  // 摆紧那几条：不藏卡、不改字号、不设死高度、不裁内容
  const compact = css.split('\n')
    .filter(l => l.includes('v387Compact')).join('\n');
  expect(compact).not.toMatch(
    /display:none|font-size|(^|[;{])height:|max-height|overflow/);
  // 密度钮不浮不粘，不压卡
  const btnCss = css.split('\n')
    .filter(l => l.includes('#v387DensityBtn')).join('\n');
  expect(btnCss).not.toMatch(/position:|z-index/);
  expect(SRC.split('\n')[0]).toBe(
    '/* ================= 总部界面改进（sandbox/ui387.js）v3.87 =================');
  expect(SRC).toContain('总部界面改进结束 v3.87');
  expect(SRC).not.toMatch(/localStorage|sessionStorage/);
  const visible = SRC.match(/'[^']*(摆紧|摆松)[^']*'/g).join(' ');
  expect(visible).not.toMatch(/引擎|模型|状态机|LLM|工作台|口径/);
});
