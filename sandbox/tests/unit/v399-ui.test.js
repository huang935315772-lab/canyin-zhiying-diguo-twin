/* twin v3.99 界面组：总部卡片跳到本摊第一张——纯
 * 显示不改账、不记状态不落键、弹层开让开，与全收全
 * 展、「只看有事的卡」、分组收卡、「回到刚才看的
 * 卡」、紧凑宽松、「标出本摊新卡」、「只看本摊新卡」
 * 及翻深浮钮的「回到顶部」不打架；被收走的卡跳过、
 * 一张都没摆着时直说不动；chain399a/chain399b/
 * asset399 新卡照 ui398 的样子在本文件登记归摊加固
 * 置顶（集成组已登记的不改口）。 */
import { test, expect } from 'vitest';
import { createContext, runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const SRC = fs.readFileSync(path.join(SB, 'ui399.js'), 'utf8');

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
  // 真卡的样子：外层 Box 里还有一层内层 CardBox，
  // 认卡时不许把内层也算成一张（张数翻倍、双金边）
  const cb = fakeEl('div');
  cb.id = id.replace(/Box$/, 'CardBox');
  cb.textContent = body || '正文';
  inner.appendChild(cb);
  c.appendChild(inner);
  c.textContent = title + (body || '正文');
  return c;
}
function load(opts) {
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
    matchMedia: () => ({ matches: !!(opts && opts.calm) }),
    _hqsplit370Known: {},
    ui398Classify: id => (id === 'chain398aBox' ? 'ops' : ''),
    ui396Classify: id => (id === 'chain396aBox' ? 'ops' : ''),
    ui395Classify: id => (id === 'chain395aBox' ? 'ops' : ''),
    ui394Classify: id => (id === 'chain394bBox' ? 'people' : '') };
  createContext(ctx);
  runInContext(SRC, ctx, { filename: 'ui399.js' });
  return { ctx, head, sheetBody, bar, inner, extra, document };
}
const ev = (ctx, code) => runInContext(code, ctx);

test('钮在分组条一行里写清第一张，点一下滚到它题头处，只摆一份不落键', () => {
  const { ctx, sheetBody, inner } = load();
  const first = card('moneyBox', '钱账一屏', '账目清爽');
  const mid = card('chain399aBox', '新的一条', '正文');
  const last = card('lifeBox', '街坊生活', '照常过日子');
  const hint = fakeEl('div'); hint.id = 'v383RowHint';
  hint.textContent = '往下还有';
  [first, mid, last, hint].forEach(c => sheetBody.appendChild(c));
  ev(ctx, 'ui399Mount()');
  const btns = inner.querySelectorAll('#ui399FirstBtn');
  expect(btns).toHaveLength(1);
  const btn = btns[0];
  // 页尾提示不算卡；本版新卡置顶到分组条后，第一张是它
  expect(btn.textContent).toBe('跳到本摊第一张 · 《新的一条》');
  expect(btn.attrs['aria-disabled']).toBe('false');
  expect(btn.attrs['aria-label']).toContain('跳到本摊第一张《新的一条》');
  btn.click();
  expect(mid.scrolled).toEqual({ block: 'start', behavior: 'smooth' });
  expect(first.scrolled).toBeUndefined();
  expect(last.scrolled).toBeUndefined();
  expect(btn.focused).toBeUndefined(); // 落点留在钮上，不抢焦点
  expect(ev(ctx, 'ui399GoFirst()')).toBe(true);
  ev(ctx, 'ui399Mount()'); ev(ctx, 'ui399Guard()');
  expect(inner.querySelectorAll('#ui399FirstBtn')).toHaveLength(1);
  expect(SRC).not.toMatch(/localStorage|sessionStorage/);
});

test('长卡名钮上截短、读屏听全名；少动效时直接滚过去不平滑', () => {
  const { ctx, sheetBody, inner } = load({ calm: true });
  const long = '这一张卡的题头特别特别长长到钮上摆不下还要再长一点';
  const last = card('longBox', long, '正文');
  sheetBody.appendChild(last);
  ev(ctx, 'ui399Mount()');
  const btn = inner.querySelectorAll('#ui399FirstBtn')[0];
  expect(btn.textContent)
    .toBe('跳到本摊第一张 · 《' + long.slice(0, 18) + '…》');
  expect(btn.attrs['aria-label']).toContain(long);
  btn.click();
  expect(last.scrolled).toEqual({ block: 'start', behavior: 'auto' });
});

test('被只看有事、分组与只看本摊新卡收走的卡跳过，不硬摆出来', () => {
  const { ctx, sheetBody, inner } = load();
  const shown = card('moneyBox', '钱账一屏', '账目清爽');
  const quiet = card('quietBox', '没事的卡', '照常');
  quiet.className = 'v390Quiet';
  quiet.setAttribute('aria-hidden', 'true');
  const grouped = card('groupedBox', '别摊的卡', '照常');
  grouped.style.display = 'none'; // 分组那一摊收起的
  [shown, quiet, grouped].forEach(c => sheetBody.appendChild(c));
  ev(ctx, 'ui399Mount()');
  const btn = inner.querySelectorAll('#ui399FirstBtn')[0];
  expect(btn.textContent).toBe('跳到本摊第一张 · 《钱账一屏》');
  btn.click();
  expect(shown.scrolled).toBeTruthy();
  expect(quiet.scrolled).toBeUndefined();
  expect(grouped.scrolled).toBeUndefined();
  expect(quiet.className).toContain('v390Quiet'); // 不替只看有事摆出来
  expect(grouped.style.display).toBe('none'); // 不替分组摆出来
  // 只看本摊新卡开着：眼前只剩它名单里的卡，本版新
  // 卡不在名单里照旧收着，不往它身上跳
  const fresh396 = card('chain396bBox', '上一摊新卡', '正文');
  const fresh399 = card('chain399aBox', '本摊新卡', '正文');
  sheetBody.appendChild(fresh396);
  sheetBody.appendChild(fresh399);
  sheetBody.className = 'ui396OnlyNew';
  ev(ctx, '_ui399Sync()');
  expect(btn.textContent).toBe('跳到本摊第一张 · 《上一摊新卡》');
  btn.click();
  expect(fresh396.scrolled).toBeTruthy();
  expect(fresh399.scrolled).toBeUndefined();
  expect(sheetBody.className).toContain('ui396OnlyNew'); // 收法照旧
  // 关掉只看后卡都摆回；本版新卡已置顶到分组条后，
  // 排最后的是它后面的上一摊新卡，钮照实说
  sheetBody.className = '';
  grouped.style.display = '';
  quiet.className = ''; quiet.removeAttribute('aria-hidden');
  ev(ctx, '_ui399Sync()');
  expect(sheetBody.children[1].id).toBe('chain399aBox');
  expect(btn.textContent).toBe('跳到本摊第一张 · 《本摊新卡》');
});

test('跳页不碰全收题头、回到刚才金边、标出标记与紧凑空当', () => {
  const { ctx, sheetBody, inner } = load();
  sheetBody.className = 'ui394Compact ui395MarkNew';
  const here = card('hereBox', '刚才看的卡', '正文');
  here.className = 'ui392Here';
  here.setAttribute('tabindex', '-1');
  const folded = card('foldedBox', '收好的卡', '正文收着');
  folded.children[0].className = 'miniCard ui391Folded';
  [here, folded].forEach(c => sheetBody.appendChild(c));
  ev(ctx, 'ui399Mount()');
  const btn = inner.querySelectorAll('#ui399FirstBtn')[0];
  // 第一张是刚才看的卡，跳过去不碰它的金边
  expect(btn.textContent).toBe('跳到本摊第一张 · 《刚才看的卡》');
  btn.click();
  expect(here.scrolled).toBeTruthy();
  expect(folded.scrolled).toBeUndefined();
  expect(folded.children[0].className).toContain('ui391Folded');
  expect(here.className).toContain('ui392Here'); // 金边不碰
  expect(here.attrs.tabindex).toBe('-1');
  expect(sheetBody.className).toContain('ui394Compact'); // 空当照旧
  expect(sheetBody.className).toContain('ui395MarkNew'); // 标记照旧
});

test('一张都没摆着时直说、点了不动；摆上卡后一拍对齐，没分组条不摆钮', () => {
  const { ctx, sheetBody, bar, inner } = load();
  ev(ctx, 'ui399Mount()');
  const btn = inner.querySelectorAll('#ui399FirstBtn')[0];
  expect(btn.textContent).toBe('本摊眼下没摆着卡');
  expect(btn.attrs['aria-disabled']).toBe('true');
  expect(ev(ctx, 'ui399GoFirst()')).toBe(false);
  btn.click(); // 点了也不动、不报错
  const only = card('moneyBox', '钱账一屏', '账目清爽');
  sheetBody.appendChild(only);
  ev(ctx, 'ui399Guard()');
  expect(btn.textContent).toBe('跳到本摊第一张 · 《钱账一屏》');
  expect(btn.attrs['aria-disabled']).toBe('false');
  // 没分组条的页不摆这钮
  sheetBody.children.splice(sheetBody.children.indexOf(bar), 1);
  expect(ev(ctx, '_ui399EnsureBtn()')).toBe(false);
});

test('弹层开着先让开：不添钮不滚页，关了再摆', () => {
  const { ctx, sheetBody, inner, extra } = load();
  const last = card('moneyBox', '钱账一屏', '账目清爽');
  sheetBody.appendChild(last);
  inner.children.length = 0; // 自执行时摆的钮先拿掉
  const dlg = fakeEl('div'); dlg.className = 'modal';
  dlg.textContent = '确认一下'; dlg.offsetHeight = 200;
  dlg.offsetWidth = 320; extra.appendChild(dlg);
  expect(ev(ctx, '_ui399DialogOpen()')).toBe(true);
  expect(ev(ctx, '_ui399Sync()')).toBe(0);
  expect(inner.querySelectorAll('#ui399FirstBtn')).toHaveLength(0);
  expect(ev(ctx, 'ui399GoFirst()')).toBe(false); // 页也不滚
  expect(last.scrolled).toBeUndefined();
  dlg.style.display = 'none';
  expect(ev(ctx, '_ui399Sync()')).toBe(1);
  const btns = inner.querySelectorAll('#ui399FirstBtn');
  expect(btns).toHaveLength(1);
  btns[0].click();
  expect(last.scrolled).toBeTruthy();
});

test('chain399a/chain399b/asset399 逐张登记归摊置顶，已登记的不改口', () => {
  const { ctx, sheetBody } = load();
  const a = card('chain399aBox', '新的一条', '正文');
  const b = card('chain399bBox', '又一条', '正文');
  const asset = card('asset399Box', '物件总册', '正文');
  b.style.order = '-3'; // 卡自己排了先后的不抢
  // 同步登记：卡还没摆上页，册子里已经记好，首访数
  // 张数就认得，不等巡检补登记
  expect(ctx._hqsplit370Known.chain399a).toBe('ops');
  expect(ctx._hqsplit370Known.asset399).toBe('ops');
  // 模拟登记这一拍才补上：删掉两条，挂载时应重登记
  // 并把分组条按钮上的张数原地对齐
  delete ctx._hqsplit370Known.chain399a;
  delete ctx._hqsplit370Known.asset399;
  const refreshArgs = [];
  ctx.hqsplit370RefreshCounts = root => { refreshArgs.push(root); };
  ctx._hqsplit370Known.chain399b = 'people'; // 集成组先登记好的
  const old = card('moneyBox', '钱账一屏', '账目清爽');
  [old, a, b, asset].forEach(c => sheetBody.appendChild(c));
  ev(ctx, 'ui399Mount()');
  expect(refreshArgs).toContain(sheetBody); // 登记后重绘张数
  // 真挪位到分组条后（光写先后序挪不动），顺序照
  // a、asset；自己排了先后的 b 与旧卡不抢位
  expect(sheetBody.children.map(c => c.id)).toEqual(
    ['hqsplit370Bar', 'chain399aBox', 'asset399Box',
     'moneyBox', 'chain399bBox']);
  // 内层 CardBox 不登记、不挪位、不算一张
  expect(Object.keys(ctx._hqsplit370Known)
    .some(k => /card$/.test(k))).toBe(false);
  expect(ev(ctx, "ui399Classify('chain399aCardBox')")).toBe('');
  const innerBox = a.querySelectorAll('#chain399aCardBox')[0];
  expect(innerBox.style.order).toBeUndefined();
  expect(innerBox.dataset.ui399Top).toBeUndefined();
  expect(ctx._hqsplit370Known.chain399a).toBe('ops');
  expect(ctx._hqsplit370Known.chain399b).toBe('people'); // 不改口
  expect(ctx._hqsplit370Known.asset399).toBe('ops');
  expect(a.style.order).toBe('-30');
  expect(b.style.order).toBe('-3');
  expect(asset.style.order).toBe('-30');
  expect(ev(ctx, "ui399Classify('chain399aBox')")).toBe('ops');
  expect(ev(ctx, "ui399Classify('chain399bBox')")).toBe('people');
  expect(ev(ctx, "ui399Classify('asset399Box')")).toBe('ops');
  // 旧登记照旧认：ui396 的 chain396a、ui395 的
  // chain395a、ui394 的 chain394b
  expect(ev(ctx, "ui399Classify('chain398aBox')")).toBe('ops');
  expect(ev(ctx, "ui399Classify('chain396aBox')")).toBe('ops');
  expect(ev(ctx, "ui399Classify('chain395aBox')")).toBe('ops');
  expect(ev(ctx, "ui399Classify('chain394bBox')")).toBe('people');
  ev(ctx, 'ui399Guard()'); // 再同步不重复登记、不改先后
  expect(sheetBody.children.map(c => c.id)).toEqual(
    ['hqsplit370Bar', 'chain399aBox', 'asset399Box',
     'moneyBox', 'chain399bBox']);
  expect(a.style.order).toBe('-30');
  expect(ctx._hqsplit370Known.chain399a).toBe('ops');
});

test('钮不矮、长话折行；首尾标记与登记需求写清，界面话不带实现说法', () => {
  const { ctx } = load();
  const css = ev(ctx, 'UI399_CSS');
  for (const s of ['#ui399FirstBtn{flex:0 1 auto;min-width:44px;',
    'min-height:44px', 'white-space:normal;overflow-wrap:anywhere',
    '#hqsplit370Bar>div{flex-wrap:wrap',
    '[id^="chain399"][id$="Box"]:not([id$="CardBox"])', '[id^="asset399"][id$="Box"]:not([id$="CardBox"])',
    '[id^="chain399"][id$="Box"]:not([id$="CardBox"]):empty']) {
    expect(css, s).toContain(s);
  }
  // 本钮只滚页：样式里不给卡写收放、描边与空当，免
  // 得跟全收、只看、标出、回到刚才、紧凑宽松打架
  const btnCss = css.split('\n')
    .filter(l => l.includes('#ui399FirstBtn')).join('\n');
  expect(btnCss).not.toMatch(/display:none|visibility:hidden/);
  expect(SRC.split('\n')[0]).toBe(
    '/* ================= 总部界面改进（sandbox/ui399.js）v3.99 =================');
  expect(SRC).toContain('总部界面改进结束 v3.99');
  expect(SRC).toContain('拼版排在 ui398.js 之后');
  // 新卡归摊登记需求在注释里写清，集成组照此核对
  expect(SRC).toContain('新卡归摊登记需求');
  expect(SRC).toContain('chain399aBox / chain399bBox');
  const visible = SRC.match(
    /'[^']*(跳到本摊第一张|本摊眼下没摆着卡)[^']*'/g)
    .join(' ');
  expect(visible).not.toMatch(/引擎|模型|状态机|LLM|工作台|口径|密度/);
});

test('init 与 mount 同一入口；分组条重摆后点别钮也能把这钮对齐回来', () => {
  const { ctx, sheetBody, bar, inner } = load();
  sheetBody.appendChild(card('moneyBox', '钱账一屏', '账目清爽'));
  expect(ev(ctx, 'ui399Init()')).toBe(true);
  expect(ev(ctx, 'ui399Mount()')).toBe(true);
  expect(inner.querySelectorAll('#ui399FirstBtn')).toHaveLength(1);
  // 分组条那一行被重摆、这枚钮没了，卡也换了：点条
  // 上别的钮，等一拍对齐，话跟着新第一张走
  inner.children.length = 0;
  sheetBody.appendChild(card('lifeBox', '街坊生活', '照常过日子'));
  bar.fire('click', { target: inner });
  const btns = inner.querySelectorAll('#ui399FirstBtn');
  expect(btns).toHaveLength(1);
  expect(btns[0].textContent).toBe('跳到本摊第一张 · 《钱账一屏》');
});
