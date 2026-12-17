/* twin v3.92 界面组：总部卡片「回到刚才看的卡」——
 * 纯显示不改账、会话内记着不落键、弹层开让开，与分
 * 组收卡、「只看有事的卡」、全收成题头不打架，
 * 392Box 加固归摊置顶。 */
import { test, expect } from 'vitest';
import { createContext, runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const SRC = fs.readFileSync(path.join(SB, 'ui392.js'), 'utf8');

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
    removeAttribute(k) { delete el.attrs[k]; },
    addEventListener(t, fn) {
      (el.listeners[t] = el.listeners[t] || []).push(fn);
    },
    fire(t, ev) {
      (el.listeners[t] || []).slice().forEach(fn => fn(ev || {}));
    },
    click() { el.fire('click'); },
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
function card(id, title, body) {
  const c = fakeEl('div'); c.id = id;
  const h = fakeEl('h4'); h.textContent = title; c.appendChild(h);
  const b = fakeEl('div'); b.textContent = body || '正文';
  c.appendChild(b);
  c.textContent = title + (body || '正文');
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
    getElementById: find, activeElement: null,
    querySelectorAll: sel => sheetBody.querySelectorAll(sel)
      .concat(extra.querySelectorAll(sel)) };
  const ctx = { console, document, setInterval: () => 0,
    setTimeout: (fn) => { fn(); return 0; },
    _hqsplit370Known: {},
    ui391Classify: id => (/^tax/.test(id) ? 'fin' : '') };
  createContext(ctx);
  runInContext(SRC, ctx, { filename: 'ui392.js' });
  return { ctx, head, sheetBody, bar, inner, extra, document };
}
const ev = (ctx, code) => runInContext(code, ctx);

test('点开哪张记哪张，钮带人滚回去描金边，换卡就换记的', () => {
  const { ctx, sheetBody, inner } = load();
  const a = card('moneyBox', '钱账一屏', '账目清爽');
  const inA = fakeEl('button'); inA.textContent = '去看账';
  a.children[1].appendChild(inA);
  const b = card('lifeBox', '街坊生活', '照常过日子');
  sheetBody.appendChild(a); sheetBody.appendChild(b);
  ev(ctx, 'ui392Mount()');
  const btns = inner.querySelectorAll('#ui392BackBtn');
  expect(btns).toHaveLength(1);
  const btn = btns[0];
  expect(btn.textContent).toBe('点开一张卡，这里能带你回来');
  expect(btn.attrs['aria-disabled']).toBe('true');
  expect(ev(ctx, 'ui392Back()')).toBe(false); // 没记着，点了不动
  sheetBody.fire('click', { target: inA }); // 点卡里的钮也算看这张
  expect(ev(ctx, 'ui392Last()')).toEqual(
    { id: 'moneyBox', title: '钱账一屏' });
  expect(btn.textContent).toBe('回到刚才看的《钱账一屏》');
  expect(btn.attrs['aria-disabled']).toBe('false');
  btn.click();
  expect(a.scrolled).toEqual({ block: 'start', behavior: 'auto' });
  expect(a.className).toContain('ui392Here');
  expect(a.focused).toBe(true);
  expect(a.attrs.tabindex).toBe('-1');
  expect(b.className).not.toContain('ui392Here');
  // 键盘落进另一张卡，记的跟着换，旧金边撤掉
  sheetBody.fire('focusin', { target: b.children[1] });
  expect(ev(ctx, 'ui392Last().title')).toBe('街坊生活');
  expect(btn.textContent).toBe('回到刚才看的《街坊生活》');
  expect(a.className).not.toContain('ui392Here');
  btn.click();
  expect(b.scrolled).toBeTruthy();
  expect(b.className).toContain('ui392Here');
  ev(ctx, 'ui392Mount()'); ev(ctx, 'ui392Guard()');
  expect(inner.querySelectorAll('#ui392BackBtn')).toHaveLength(1);
  expect(SRC).not.toMatch(/localStorage|sessionStorage/);
});

test('记着的卡页重摆换新卡照样认，不落存档键', () => {
  const { ctx, sheetBody, inner } = load();
  const a = card('moneyBox', '钱账一屏', '账目清爽');
  sheetBody.appendChild(a);
  ev(ctx, 'ui392Mount()');
  sheetBody.fire('click', { target: a.children[0] });
  // 翻去别的页再回来：钮没了、卡是新的，记着的照旧
  const a2 = card('moneyBox', '钱账一屏', '账目清爽');
  sheetBody.children.splice(1, sheetBody.children.length - 1, a2);
  inner.children.length = 0;
  ev(ctx, 'ui392Guard()');
  const btns = inner.querySelectorAll('#ui392BackBtn');
  expect(btns).toHaveLength(1);
  expect(btns[0].textContent).toBe('回到刚才看的《钱账一屏》');
  btns[0].click();
  expect(a2.scrolled).toBeTruthy();
  expect(a2.className).toContain('ui392Here');
});

test('卡被分组或只看有事收走不硬摆出来，摆回来能回；全收题头能回', () => {
  const { ctx, sheetBody, inner } = load();
  const a = card('moneyBox', '钱账一屏', '账目清爽');
  sheetBody.appendChild(a);
  ev(ctx, 'ui392Mount()');
  const btn = inner.querySelectorAll('#ui392BackBtn')[0];
  sheetBody.fire('click', { target: a.children[1] });
  a.style.display = 'none'; // 分组那一摊收起的
  ev(ctx, 'ui392Guard()');
  expect(btn.textContent).toBe('刚才看的《钱账一屏》眼下没摆出来');
  expect(btn.attrs['aria-disabled']).toBe('true');
  expect(ev(ctx, 'ui392Back()')).toBe(false);
  expect(a.style.display).toBe('none'); // 不替分组摆出来
  expect(a.scrolled).toBeUndefined();
  delete a.style.display;
  a.className = 'v390Quiet'; // 只看有事的卡收走的
  a.setAttribute('aria-hidden', 'true');
  ev(ctx, 'ui392Guard()');
  expect(ev(ctx, 'ui392Back()')).toBe(false);
  expect(a.className).toContain('v390Quiet');
  expect(a.attrs['aria-hidden']).toBe('true');
  a.className = 'ui391Folded'; // 全收成题头：题头还摆着
  a.removeAttribute('aria-hidden');
  ev(ctx, 'ui392Guard()');
  expect(btn.textContent).toBe('回到刚才看的《钱账一屏》');
  expect(ev(ctx, 'ui392Back()')).toBe(true);
  expect(a.scrolled).toBeTruthy();
  expect(a.className).toContain('ui391Folded'); // 不替全收展开
  expect(a.className).toContain('ui392Here');
});

test('没分组条不摆钮；弹层开着先让开，关了再摆', () => {
  const { ctx, sheetBody, bar, inner, extra } = load();
  const a = card('moneyBox', '钱账一屏', '账目清爽');
  sheetBody.appendChild(a);
  inner.children.length = 0; // 自执行时摆的钮先拿掉
  const dlg = fakeEl('div'); dlg.className = 'modal';
  dlg.textContent = '确认一下'; dlg.offsetHeight = 200;
  dlg.offsetWidth = 320; extra.appendChild(dlg);
  expect(ev(ctx, '_ui392DialogOpen()')).toBe(true);
  expect(ev(ctx, '_ui392Sync()')).toBe(0);
  expect(inner.querySelectorAll('#ui392BackBtn')).toHaveLength(0);
  sheetBody.fire('click', { target: a.children[1] });
  expect(ev(ctx, 'ui392Last()')).toBeNull(); // 弹层后不记卡
  expect(ev(ctx, 'ui392Back()')).toBe(false); // 也不滚页
  expect(a.scrolled).toBeUndefined();
  dlg.style.display = 'none';
  expect(ev(ctx, '_ui392Sync()')).toBe(1);
  const btns = inner.querySelectorAll('#ui392BackBtn');
  expect(btns).toHaveLength(1);
  sheetBody.fire('click', { target: a.children[1] });
  btns[0].click();
  expect(a.scrolled).toBeTruthy();
  sheetBody.children.splice(sheetBody.children.indexOf(bar), 1);
  expect(ev(ctx, '_ui392EnsureBtn()')).toBe(false);
});

test('392Box 归摊置顶，钮高四十四金边内描，文案只说游戏里的事', () => {
  const { ctx, sheetBody, bar } = load();
  const tax = card('tax392Box', '税务台账', '税款逾期未缴');
  sheetBody.appendChild(tax);
  ev(ctx, 'ui392Mount()');
  expect(ctx._hqsplit370Known.tax392).toBe('fin');
  expect(tax.style.order).toBe('-25');
  expect(sheetBody.children[sheetBody.children.indexOf(bar) + 1]).toBe(tax);
  const css = ev(ctx, 'UI392_CSS');
  for (const s of ['#ui392BackBtn{flex:0 1 auto;min-width:44px;',
    'min-height:44px', 'white-space:normal;overflow-wrap:anywhere',
    '#sheetBody>.ui392Here{outline:2px solid',
    'outline-offset:-2px;scroll-margin-top:76px',
    '[id$="392Box"]{max-width:100%', '[id$="392Box"]:empty',
    '#hqsplit370Bar>div{flex-wrap:wrap']) {
    expect(css, s).toContain(s);
  }
  // 钮与金边不浮不粘不压邻卡
  const btnCss = css.split('\n')
    .filter(l => l.includes('#ui392BackBtn') ||
      l.includes('.ui392Here')).join('\n');
  expect(btnCss).not.toMatch(/position:|z-index/);
  expect(SRC.split('\n')[0]).toBe(
    '/* ================= 总部界面改进（sandbox/ui392.js）v3.92 =================');
  expect(SRC).toContain('总部界面改进结束 v3.92');
  const visible = SRC.match(
    /'[^']*(回到刚才看的|没摆出来|点开一张卡|带你回来)[^']*'/g).join(' ');
  expect(visible).not.toMatch(/引擎|模型|状态机|LLM|工作台|口径/);
});

test('init 与 mount 同一入口；长卡名钮上截短读屏听全；无名卡与分组条不记', () => {
  const { ctx, sheetBody, bar, inner } = load();
  const long = card('longBox',
    '各家门店这个月水电燃气账单都对上了没有', '正文');
  const noTitle = fakeEl('div'); noTitle.id = 'plainBox';
  const p1 = fakeEl('div'); p1.textContent = '一截';
  noTitle.appendChild(p1); noTitle.textContent = '一截';
  sheetBody.appendChild(long); sheetBody.appendChild(noTitle);
  expect(ev(ctx, 'ui392Init()')).toBe(true);
  expect(ev(ctx, 'ui392Mount()')).toBe(true);
  const btns = inner.querySelectorAll('#ui392BackBtn');
  expect(btns).toHaveLength(1);
  sheetBody.fire('click', { target: noTitle.children[0] });
  expect(ev(ctx, 'ui392Last()')).toBeNull(); // 没卡名不硬记
  sheetBody.fire('click', { target: inner }); // 分组条上的点不算看卡
  expect(ev(ctx, 'ui392Last()')).toBeNull();
  sheetBody.fire('click', { target: long.children[1] });
  expect(btns[0].textContent).toBe(
    '回到刚才看的《各家门店这个月水电燃气账单都对上了没…》');
  expect(btns[0].attrs['aria-label']).toBe(
    '回到刚才看的《各家门店这个月水电燃气账单都对上了没有》');
  expect(bar.id).toBe('hqsplit370Bar');
});
