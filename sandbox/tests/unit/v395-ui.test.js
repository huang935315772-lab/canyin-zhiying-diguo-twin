/* twin v3.95 界面组：总部卡片标出本摊新卡——
 * 纯显示不改账、会话内记着不落键、弹层开让开，与全
 * 收全展、「只看有事的卡」、分组收卡、「回到刚才看
 * 的卡」不打架；chain395a/chain395b/asset395 新卡照
 * ui393 的样子在本文件登记归摊加固置顶。 */
import { test, expect } from 'vitest';
import { createContext, runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const SRC = fs.readFileSync(path.join(SB, 'ui395.js'), 'utf8');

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
    ui394Classify: id => (id === 'chain394bBox' ? 'people' : ''),
    ui393Classify: id => (/^tax/.test(id) ? 'fin' : '') };
  createContext(ctx);
  runInContext(SRC, ctx, { filename: 'ui395.js' });
  return { ctx, head, sheetBody, bar, inner, extra, document };
}
const ev = (ctx, code) => runInContext(code, ctx);

test('钮在分组条一行里标出收起来回换，话与按下状态跟着走，只摆一份', () => {
  const { ctx, sheetBody, inner } = load();
  sheetBody.appendChild(card('moneyBox', '钱账一屏', '账目清爽'));
  ev(ctx, 'ui395Mount()');
  const btns = inner.querySelectorAll('#ui395MarkBtn');
  expect(btns).toHaveLength(1);
  const btn = btns[0];
  expect(ev(ctx, 'ui395Mark()')).toBe(false); // 起手没标
  expect(sheetBody.className).not.toContain('ui395MarkNew');
  expect(sheetBody.className).not.toContain('ui395MarkNew');
  expect(btn.textContent).toBe('标出本摊新卡 · 点这里标出');
  expect(btn.attrs['aria-pressed']).toBe('false');
  expect(btn.attrs['aria-label']).toContain('标出本摊新卡');
  btn.click();
  expect(ev(ctx, 'ui395Mark()')).toBe(true);
  expect(sheetBody.className).toContain('ui395MarkNew');
  expect(sheetBody.className).toContain('ui395MarkNew');
  expect(btn.textContent).toBe('本摊新卡已标出 · 点这里收起标记');
  expect(btn.attrs['aria-pressed']).toBe('true');
  expect(btn.attrs['aria-label']).toContain('收起标记');
  btn.click();
  expect(ev(ctx, 'ui395Mark()')).toBe(false);
  expect(sheetBody.className).not.toContain('ui395MarkNew');
  // 直接点名标没标也行，认不出的按没标摆
  expect(ev(ctx, 'ui395SetMark(true)')).toBe(true);
  expect(ev(ctx, 'ui395ToggleMark(false)')).toBe(false);
  expect(ev(ctx, "ui395SetMark('随便')")).toBe(false);
  ev(ctx, 'ui395Mount()'); ev(ctx, 'ui395Guard()');
  expect(inner.querySelectorAll('#ui395MarkBtn')).toHaveLength(1);
  expect(SRC).not.toMatch(/localStorage|sessionStorage/);
});

test('这一回记着：页重摆照旧标着，没分组条的页不带过去，回来再摆上', () => {
  const { ctx, sheetBody, bar, inner } = load();
  ev(ctx, 'ui395SetMark(true)');
  // 翻去别的页再回来：钮没了、长页的记号也没了，记着的照旧
  inner.children.length = 0;
  sheetBody.className = '';
  sheetBody.appendChild(card('lifeBox', '街坊生活', '照常过日子'));
  ev(ctx, 'ui395Guard()');
  const btns = inner.querySelectorAll('#ui395MarkBtn');
  expect(btns).toHaveLength(1);
  expect(btns[0].textContent).toBe('本摊新卡已标出 · 点这里收起标记');
  expect(sheetBody.className).toContain('ui395MarkNew');
  // 没分组条的页：不摆钮，标记也不带过去
  sheetBody.children.splice(sheetBody.children.indexOf(bar), 1);
  expect(ev(ctx, '_ui395EnsureBtn()')).toBe(false);
  ev(ctx, '_ui395Sync()');
  expect(sheetBody.className).not.toContain('ui395MarkNew');
  expect(ev(ctx, 'ui395Mark()')).toBe(true); // 记着的没丢
  sheetBody.insertBefore(bar, sheetBody.children[0] || null);
  ev(ctx, '_ui395Sync()');
  expect(sheetBody.className).toContain('ui395MarkNew');
});

test('标卡不碰全收题头、只看有事与分组收走的卡，也不碰回到刚才的金边', () => {
  const { ctx, sheetBody, inner } = load();
  const folded = card('foldBox', '收好的卡', '正文收着');
  folded.children[0].className = 'miniCard ui391Folded';
  const quiet = card('quietBox', '没事的卡', '照常');
  quiet.className = 'v390Quiet';
  quiet.setAttribute('aria-hidden', 'true');
  const grouped = card('groupBox', '别摊的卡', '照常');
  grouped.style.display = 'none'; // 分组那一摊收起的
  const here = card('hereBox', '刚才看的卡', '正文');
  here.className = 'ui392Here';
  here.setAttribute('tabindex', '-1');
  [folded, quiet, grouped, here].forEach(c => sheetBody.appendChild(c));
  ev(ctx, 'ui395Mount()');
  const btn = inner.querySelectorAll('#ui395MarkBtn')[0];
  for (let i = 0; i < 2; i++) {
    btn.click(); // 标出、再收起，来回都验
    expect(folded.children[0].className).toContain('ui391Folded');
    expect(quiet.className).toContain('v390Quiet');
    expect(quiet.attrs['aria-hidden']).toBe('true');
    expect(quiet.style.display).toBeUndefined(); // 不替只看有事摆出来
    expect(grouped.style.display).toBe('none'); // 不替分组摆出来
    expect(here.className).toContain('ui392Here');
    expect(here.attrs.tabindex).toBe('-1');
    expect(here.scrolled).toBeUndefined(); // 不替回到刚才滚页
    expect(folded.style.order).toBeUndefined();
  }
  expect(ev(ctx, 'ui395Mark()')).toBe(false);
});

test('弹层开着先让开：不添钮不换标记，关了再摆', () => {
  const { ctx, sheetBody, inner, extra } = load();
  sheetBody.appendChild(card('moneyBox', '钱账一屏', '账目清爽'));
  inner.children.length = 0; // 自执行时摆的钮先拿掉
  const dlg = fakeEl('div'); dlg.className = 'modal';
  dlg.textContent = '确认一下'; dlg.offsetHeight = 200;
  dlg.offsetWidth = 320; extra.appendChild(dlg);
  expect(ev(ctx, '_ui395DialogOpen()')).toBe(true);
  expect(ev(ctx, '_ui395Sync()')).toBe(0);
  expect(inner.querySelectorAll('#ui395MarkBtn')).toHaveLength(0);
  expect(ev(ctx, 'ui395ToggleMark()')).toBe(false); // 标记也不换
  expect(sheetBody.className).not.toContain('ui395MarkNew');
  expect(sheetBody.className).not.toContain('ui395MarkNew');
  dlg.style.display = 'none';
  expect(ev(ctx, '_ui395Sync()')).toBe(1);
  const btns = inner.querySelectorAll('#ui395MarkBtn');
  expect(btns).toHaveLength(1);
  btns[0].click();
  expect(ev(ctx, 'ui395Mark()')).toBe(true);
  expect(sheetBody.className).toContain('ui395MarkNew');
});

test('chain395a/chain395b/asset395 逐张登记归摊置顶，已登记的不改口', () => {
  const { ctx, sheetBody } = load();
  const a = card('chain395aBox', '新的一条', '正文');
  const b = card('chain395bBox', '又一条', '正文');
  const asset = card('asset395Box', '物件总册', '正文');
  b.style.order = '-3'; // 卡自己排了先后的不抢
  // 同步登记：卡还没摆上页，册子里已经记好，首访数
  // 张数就认得，不等巡检补登记
  expect(ctx._hqsplit370Known.chain395a).toBe('ops');
  expect(ctx._hqsplit370Known.asset395).toBe('ops');
  // 模拟登记这一拍才补上：删掉两条，挂载时应重登记
  // 并把分组条按钮上的张数原地对齐
  delete ctx._hqsplit370Known.chain395a;
  delete ctx._hqsplit370Known.asset395;
  const refreshArgs = [];
  ctx.hqsplit370RefreshCounts = root => { refreshArgs.push(root); };
  ctx._hqsplit370Known.chain395b = 'people'; // 集成组先登记好的
  const old = card('moneyBox', '钱账一屏', '账目清爽');
  [old, a, b, asset].forEach(c => sheetBody.appendChild(c));
  ev(ctx, 'ui395Mount()');
  expect(refreshArgs).toContain(sheetBody); // 登记后重绘张数
  // 真挪位到分组条后（光写先后序挪不动），顺序照
  // a、asset；自己排了先后的 b 与旧卡不抢位
  expect(sheetBody.children.map(c => c.id)).toEqual(
    ['hqsplit370Bar', 'chain395aBox', 'asset395Box',
     'moneyBox', 'chain395bBox']);
  // 内层 CardBox 不登记、不挪位、不算一张
  expect(Object.keys(ctx._hqsplit370Known)
    .some(k => /card$/.test(k))).toBe(false);
  expect(ev(ctx, "ui395Classify('chain395aCardBox')")).toBe('');
  const innerBox = a.querySelectorAll('#chain395aCardBox')[0];
  expect(innerBox.style.order).toBeUndefined();
  expect(innerBox.dataset.ui395Top).toBeUndefined();
  expect(ctx._hqsplit370Known.chain395a).toBe('ops');
  expect(ctx._hqsplit370Known.chain395b).toBe('people'); // 不改口
  expect(ctx._hqsplit370Known.asset395).toBe('ops');
  expect(a.style.order).toBe('-27');
  expect(b.style.order).toBe('-3');
  expect(asset.style.order).toBe('-27');
  expect(ev(ctx, "ui395Classify('chain395aBox')")).toBe('ops');
  expect(ev(ctx, "ui395Classify('chain395bBox')")).toBe('people');
  expect(ev(ctx, "ui395Classify('asset395Box')")).toBe('ops');
  // 旧登记照旧认：ui393 的 chain392b、ui392 的税务卡
  expect(ev(ctx, "ui395Classify('chain394bBox')")).toBe('people');
  expect(ev(ctx, "ui395Classify('tax392Box')")).toBe('fin');
  ev(ctx, 'ui395Guard()'); // 再同步不重复登记、不改先后
  expect(sheetBody.children.map(c => c.id)).toEqual(
    ['hqsplit370Bar', 'chain395aBox', 'asset395Box',
     'moneyBox', 'chain395bBox']);
  expect(a.style.order).toBe('-27');
  expect(ctx._hqsplit370Known.chain395a).toBe('ops');
});

test('标记只加题头一句与描边：不藏字不压邻卡，钮不矮', () => {
  const { ctx } = load();
  const css = ev(ctx, 'UI395_CSS');
  for (const s of ['#ui395MarkBtn{flex:0 1 auto;min-width:44px;',
    'min-height:44px', 'white-space:normal;overflow-wrap:anywhere',
    '#hqsplit370Bar>div{flex-wrap:wrap',
    '#sheetBody.ui395MarkNew [id^="chain395"][id$="Box"]:not([id$="CardBox"])',
    'content:" · 本摊新卡"',
    '[id^="chain395"][id$="Box"]:not([id$="CardBox"])', '[id^="asset395"][id$="Box"]:not([id$="CardBox"])',
    '[id^="chain395"][id$="Box"]:not([id$="CardBox"]):empty']) {
    expect(css, s).toContain(s);
  }
  const markCss = css.split('\n')
    .filter(l => l.includes('ui395MarkNew') || l.includes('#ui395MarkBtn'))
    .join('\n');
  expect(markCss).not.toMatch(
    /(^|[;{])\s*(display|visibility|position|z-index|height|max-height)\s*:/);
  expect(SRC.split('\n')[0]).toBe(
    '/* ================= 总部界面改进（sandbox/ui395.js）v3.95 =================');
  expect(SRC).toContain('总部界面改进结束 v3.95');
  const visible = SRC.match(
    /'[^']*(标出本摊新卡|本摊新卡已标出|收起标记)[^']*'/g)
    .join(' ');
  expect(visible).not.toMatch(/引擎|模型|状态机|LLM|工作台|口径|密度/);
});

test('init 与 mount 同一入口；分组条重摆后点别钮也能把这钮对齐回来', () => {
  const { ctx, sheetBody, bar, inner } = load();
  sheetBody.appendChild(card('moneyBox', '钱账一屏', '账目清爽'));
  expect(ev(ctx, 'ui395Init()')).toBe(true);
  expect(ev(ctx, 'ui395Mount()')).toBe(true);
  expect(inner.querySelectorAll('#ui395MarkBtn')).toHaveLength(1);
  ev(ctx, 'ui395SetMark(true)');
  // 分组条那一行被重摆、这枚钮没了：点条上别的钮，等一拍对齐
  inner.children.length = 0;
  sheetBody.className = '';
  bar.fire('click', { target: inner });
  const btns = inner.querySelectorAll('#ui395MarkBtn');
  expect(btns).toHaveLength(1);
  expect(btns[0].textContent).toBe('本摊新卡已标出 · 点这里收起标记');
  expect(sheetBody.className).toContain('ui395MarkNew');
});
