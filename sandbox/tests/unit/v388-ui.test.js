/* twin v3.88 界面组：总部逐张看卡跳转高亮与会话内记忆、
 * 弹层开让开、388Box 加固归摊置顶。 */
import { test, expect } from 'vitest';
import { createContext, runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const SRC = fs.readFileSync(path.join(SB, 'ui388.js'), 'utf8');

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
    v387Classify: id => (/^tax/.test(id) ? 'fin' : '') };
  createContext(ctx);
  runInContext(SRC, ctx, { filename: 'ui388.js' });
  return { ctx, head, sheetBody, bar, inner, extra };
}
const ev = (ctx, code) => runInContext(code, ctx);

test('逐张看卡：依次带路描边、跳过藏卡空卡、走到尾收起、可关', () => {
  const { ctx, sheetBody, inner } = load();
  const a = card('aBox', '钱账一屏');
  const hid = card('hidBox', '藏起来的卡'); hid.style.display = 'none';
  const empty = fakeEl('div'); empty.id = 'emptyBox';
  const b = card('bBox', '税务台账');
  sheetBody.appendChild(a); sheetBody.appendChild(hid);
  sheetBody.appendChild(empty); sheetBody.appendChild(b);
  ev(ctx, 'ui388Mount()');
  const btns = inner.querySelectorAll('#v388WalkBtn');
  expect(btns).toHaveLength(1);
  const btn = btns[0];
  expect(btn.textContent).toBe('逐张看卡');
  expect(btn.attrs['aria-pressed']).toBe('false');
  btn.click(); // 第一张
  expect(ev(ctx, 'v388Here()')).toBe('aBox');
  expect(a.className).toContain('v388Here');
  expect(a.scrolled).toMatchObject({ block: 'start' });
  expect(btn.textContent).toBe('下一张卡');
  expect(btn.attrs['aria-label']).toContain('钱账一屏');
  btn.click(); // 跳过藏卡与空卡，直达最后一张
  expect(ev(ctx, 'v388Here()')).toBe('bBox');
  expect(a.className).not.toContain('v388Here');
  expect(b.className).toContain('v388Here');
  expect(hid.className).not.toContain('v388Here');
  expect(btn.textContent).toBe('看完了，收起标记');
  btn.click(); // 可关：原样放回
  expect(ev(ctx, 'v388Here()')).toBe('');
  expect(b.className).not.toContain('v388Here');
  expect(btn.textContent).toBe('逐张看卡');
  expect(btn.attrs['aria-pressed']).toBe('false');
  ev(ctx, 'ui388Mount()'); ev(ctx, 'v388Guard()');
  expect(inner.querySelectorAll('#v388WalkBtn')).toHaveLength(1);
});

test('看到哪张记着：页重摆金边落回同一张且不擅自滚动；卡没了清标记', () => {
  const { ctx, sheetBody, inner } = load();
  const a = card('aBox', '钱账一屏');
  const b = card('bBox', '税务台账');
  sheetBody.appendChild(a); sheetBody.appendChild(b);
  ev(ctx, 'ui388Mount()');
  ev(ctx, 'v388NextCard()'); ev(ctx, 'v388NextCard()');
  expect(b.className).toContain('v388Here');
  // 页重新摆一遍：金边与钮都没了，记着的张照旧补回
  b.className = ''; b.scrolled = undefined;
  const btn = inner.querySelectorAll('#v388WalkBtn')[0];
  inner.children.splice(inner.children.indexOf(btn), 1);
  ev(ctx, 'v388Guard()');
  expect(b.className).toContain('v388Here');
  expect(b.scrolled).toBeUndefined(); // 不擅自滚动
  const btn2 = inner.querySelectorAll('#v388WalkBtn');
  expect(btn2).toHaveLength(1);
  expect(btn2[0].textContent).toBe('看完了，收起标记');
  // 记着的卡不在页上了：标记清掉，不描错卡
  sheetBody.children.splice(sheetBody.children.indexOf(b), 1);
  ev(ctx, 'v388Guard()');
  expect(ev(ctx, 'v388Here()')).toBe('');
  expect(a.className).not.toContain('v388Here');
  expect(btn2[0].textContent).toBe('逐张看卡');
});

test('没分组条不摆钮；弹层开着先让开，关了再摆', () => {
  const { ctx, sheetBody, bar, inner, extra } = load();
  const tax = card('tax388Box', '税务台账');
  sheetBody.appendChild(tax);
  inner.children.length = 0;
  const dlg = fakeEl('div'); dlg.className = 'modal';
  dlg.textContent = '确认一下'; dlg.offsetHeight = 200;
  dlg.offsetWidth = 320; extra.appendChild(dlg);
  expect(ev(ctx, '_v388DialogOpen()')).toBe(true);
  expect(ev(ctx, '_v388Sync()')).toBe(0);
  expect(inner.querySelectorAll('#v388WalkBtn')).toHaveLength(0);
  expect(tax.dataset.v388Top).toBeUndefined();
  dlg.style.display = 'none';
  expect(ev(ctx, '_v388Sync()')).toBe(1);
  expect(inner.querySelectorAll('#v388WalkBtn')).toHaveLength(1);
  expect(tax.dataset.v388Top).toBe('1');
  const empty = fakeEl('div'); empty.id = 'crSheet';
  empty.offsetHeight = 10; empty.offsetWidth = 10;
  extra.appendChild(empty);
  expect(ev(ctx, '_v388DialogOpen()')).toBe(false);
  sheetBody.children.splice(sheetBody.children.indexOf(bar), 1);
  expect(ev(ctx, '_v388EnsureBtn()')).toBe(false);
});

test('388Box 归摊置顶，金边内描不占地，钳制与文案齐备', () => {
  const { ctx, sheetBody, bar } = load();
  const tax = card('tax388Box', '税务台账');
  sheetBody.appendChild(tax);
  ev(ctx, 'ui388Mount()');
  expect(ctx._hqsplit370Known.tax388).toBe('fin');
  expect(tax.style.order).toBe('-21');
  expect(sheetBody.children[sheetBody.children.indexOf(bar) + 1]).toBe(tax);
  const css = ev(ctx, 'V388_CSS');
  for (const s of ['#v388WalkBtn{flex:0 0 auto;min-width:44px;',
    'min-height:44px', '.v388Here{',
    'outline:3px solid rgba(245,200,107,.95);outline-offset:-3px',
    'scroll-margin-top:var(--v382-sticky-h,156px)',
    '#toast{max-width:calc(100vw - 24px)!important',
    'max-height:calc(100dvh - 24px)!important',
    '[id$="388Box"]{max-width:100%', '[id$="388Box"]:empty',
    '#sheetBody>*{max-width:100%']) {
    expect(css, s).toContain(s);
  }
  // 金边与钮：不浮不粘不压卡、不藏卡不改尺寸
  const here = css.split('\n').filter(l => l.includes('v388Here')).join('\n');
  expect(here).not.toMatch(/position:|z-index|display:none|margin:|padding:/);
  const btnCss = css.split('\n')
    .filter(l => l.includes('#v388WalkBtn')).join('\n');
  expect(btnCss).not.toMatch(/position:|z-index/);
  expect(SRC.split('\n')[0]).toBe(
    '/* ================= 总部界面改进（sandbox/ui388.js）v3.88 =================');
  expect(SRC).toContain('总部界面改进结束 v3.88');
  expect(SRC).not.toMatch(/localStorage|sessionStorage/);
  const visible = SRC.match(/'[^']*(逐张看卡|下一张卡|收起标记)[^']*'/g).join(' ');
  expect(visible).not.toMatch(/引擎|模型|状态机|LLM|工作台|口径/);
});
