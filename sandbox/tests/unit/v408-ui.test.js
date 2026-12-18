/* twin v4.08 界面组：总部徽标名单里「把看过标记清
 * 掉重看一遍」——接着 v4.07「只看没看过的」，名单
 * 头那一行多一枚清标记钮，写清看过几张，点下去标
 * 记全清：淡下去的亮回来、藏起来的摆回来、「都看
 * 完了」收走、切换钮张数同步，切的档不动；没标记
 * 时钮按不动且直说不用清，清完落点顺到眼下那档的
 * 切换钮；被分组收走的卡标记也算在内一并清；纯显
 * 示、标记只记在这一回里不落键、弹层开让开，与徽
 * 标张数、全收题头、「只看有事的卡」、分组收卡、
 * 跳有事各钮不打架；chain408a/chain408b/asset408
 * 新卡照 ui407 的样子在本文件登记归经营门店那摊、
 * 加固置顶（集成组已登记的不改口）。 */
import { test, expect } from 'vitest';
import { createContext, runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const SRC406 = fs.readFileSync(path.join(SB, 'ui406.js'), 'utf8');
const SRC407 = fs.readFileSync(path.join(SB, 'ui407.js'), 'utf8');
const SRC = fs.readFileSync(path.join(SB, 'ui408.js'), 'utf8');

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
    removeChild(c) {
      const i = el.children.indexOf(c);
      if (i >= 0) el.children.splice(i, 1);
      c.parentNode = null; return c;
    },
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
    click() { el.fire('click', { target: el }); },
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
  const extra = fakeEl('div');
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
    matchMedia: () => ({ matches: false }),
    _hqsplit370Known: {},
    ui404Classify: id => (id === 'chain404aBox' ? 'ops' : ''),
    ui403Classify: id => (id === 'chain403aBox' ? 'ops' : ''),
    ui402Classify: id => (id === 'chain402aBox' ? 'ops' : ''),
    ui401Classify: id => (id === 'orgAlignBox' ? 'people' : ''),
    ui400Classify: id => (id === 'chain400aBox' ? 'ops' : '') };
  createContext(ctx);
  runInContext(SRC406, ctx, { filename: 'ui406.js' });
  runInContext(SRC407, ctx, { filename: 'ui407.js' });
  runInContext(SRC, ctx, { filename: 'ui408.js' });
  return { ctx, head, sheetBody, bar, inner, extra, document };
}
const ev = (ctx, code) => runInContext(code, ctx);
const badge = inner => inner.querySelectorAll('#ui406BusyBadgeBtn')[0];
const list = inner => inner.querySelectorAll('#ui406BusyList')[0];
const row = inner => inner.querySelectorAll('#ui407SeenRow')[0];
const allBtn = inner => inner.querySelectorAll('#ui407AllBtn')[0];
const unseenBtn = inner => inner.querySelectorAll('#ui407UnseenBtn')[0];
const emptyNote = inner => inner.querySelectorAll('#ui407SeenEmpty')[0];
const clearBtn = inner => inner.querySelectorAll('#ui408ClearBtn')[0];
const visibleChips = inner =>
  list(inner).children.filter(c => c.style.display !== 'none');
function mountAll(ctx) {
  ev(ctx, 'ui406Mount()'); ev(ctx, 'ui407Mount()');
  ev(ctx, 'ui408Mount()');
}

test('清标记钮添进名单头那一行：没标记按不动直说，看过几张写清、清完计数同步', () => {
  const { ctx, sheetBody, inner, document } = load();
  const busy1 = card('opsBox', '门店急事', '有 2 件待处理');
  const calm = card('lifeBox', '街坊来信', '照常过日子');
  const busy2 = card('supplyBox', '供货告急', '牛肉缺货，赶紧补');
  const busy3 = card('equipBox', '冷柜故障', '冷柜故障待修');
  [busy1, calm, busy2, busy3].forEach(c => sheetBody.appendChild(c));
  mountAll(ctx);
  expect(inner.querySelectorAll('#ui408ClearBtn')).toHaveLength(1);
  // 排在两枚切换钮与「都看完了」那句后面，名单没点
  // 开时跟着那一行一起收着
  expect(row(inner).children.map(c => c.id)).toEqual(
    ['ui407AllBtn', 'ui407UnseenBtn', 'ui407SeenEmpty',
     'ui408ClearBtn']);
  expect(row(inner).hidden).toBe(true);
  badge(inner).click();
  expect(row(inner).hidden).toBe(false);
  // 还没看过哪张：钮按不动，钮面直说不用清
  expect(clearBtn(inner).disabled).toBe(false); expect(clearBtn(inner).getAttribute('aria-disabled')).toBe('true');
  expect(clearBtn(inner).attrs.disabled).toBeUndefined();
  expect(clearBtn(inner).attrs['aria-disabled']).toBe('true');
  expect(clearBtn(inner).textContent).toBe('还没看过哪张，不用清');
  expect(clearBtn(inner).attrs['aria-label'])
    .toBe('眼下还没看过哪张，没有标记要清');
  expect(ev(ctx, 'ui408Marks()')).toBe(0);
  expect(ev(ctx, 'ui408ClearSeen()')).toBe(0);
  // 从名单直达一张：清标记钮随即写清看过 1 张、能按
  let chips = list(inner).children;
  chips[0].click();
  expect(busy1.scrolled).toBeTruthy();
  expect(clearBtn(inner).disabled).toBe(false);
  expect(clearBtn(inner).attrs.disabled).toBeUndefined();
  expect(clearBtn(inner).textContent)
    .toBe('清掉看过标记，重看一遍 · 本回看过 1 张（含其他摊）');
  expect(clearBtn(inner).attrs['aria-label'])
    .toBe('把看过标记都清掉，从头再看一遍，本回看过 1 张（含其他摊）');
  // 切到没看过再直达一张：标记 2 张，名单只剩一张
  unseenBtn(inner).click();
  chips = list(inner).children;
  chips[1].click();
  expect(busy2.scrolled).toBeTruthy();
  expect(clearBtn(inner).textContent)
    .toBe('清掉看过标记，重看一遍 · 本回看过 2 张（含其他摊）');
  expect(unseenBtn(inner).textContent).toBe('只看没看过的 1 张');
  expect(visibleChips(inner).map(c => c.textContent))
    .toEqual(['《冷柜故障》']);
  // 点清标记：藏起来的全摆回来，计数对齐，还停在没
  // 看过那档，徽标张数与卡本身不动，钮随即按不动，
  // 落点顺到眼下那档的切换钮
  document.activeElement = clearBtn(inner);
  clearBtn(inner).focus();
  clearBtn(inner).click();
  expect(ev(ctx, 'ui408Marks()')).toBe(0);
  expect(ev(ctx, 'ui407Counts()'))
    .toEqual({ total: 3, seen: 0, unseen: 3 });
  expect(ev(ctx, 'ui407Mode()')).toBe('unseen');
  expect(allBtn(inner).textContent).toBe('全部 3 张');
  expect(unseenBtn(inner).textContent).toBe('只看没看过的 3 张');
  expect(visibleChips(inner)).toHaveLength(3);
  expect(list(inner).children
    .every(c => !String(c.className).includes('ui407Seen'))).toBe(true);
  expect(emptyNote(inner).hidden).toBe(true);
  expect(badge(inner).textContent).toBe('眼前有事 3 张 · 收起名单');
  expect(busy1.style.display).toBeUndefined();
  expect(clearBtn(inner).disabled).toBe(false); expect(clearBtn(inner).getAttribute('aria-disabled')).toBe('true');
  expect(clearBtn(inner).textContent).toBe('还没看过哪张，不用清');
  expect(clearBtn(inner).focused).toBe(false);
  expect(unseenBtn(inner).focused).toBe(true);
  // 清完能从头再看：再直达一张，标记重新记起
  list(inner).children[2].click();
  expect(busy3.scrolled).toBeTruthy();
  expect(clearBtn(inner).textContent)
    .toBe('清掉看过标记，重看一遍 · 本回看过 1 张（含其他摊）');
  ev(ctx, 'ui408Mount()'); ev(ctx, 'ui408Guard()');
  expect(inner.querySelectorAll('#ui408ClearBtn')).toHaveLength(1);
  expect(SRC).not.toMatch(/localStorage|sessionStorage/);
});

test('全部那档淡下去的清完亮回来；都看完了也能从清标记重看', () => {
  const { ctx, sheetBody, inner } = load();
  const busy1 = card('opsBox', '门店急事', '有待处理');
  const busy2 = card('supplyBox', '供货告急', '牛肉缺货');
  [busy1, busy2].forEach(c => sheetBody.appendChild(c));
  mountAll(ctx);
  badge(inner).click();
  list(inner).children[0].click();
  list(inner).children[1].click();
  // 全部那档两张都淡着，没看过 0 张
  expect(list(inner).children
    .every(c => String(c.className).includes('ui407Seen'))).toBe(true);
  expect(unseenBtn(inner).textContent).toBe('只看没看过的 0 张');
  expect(clearBtn(inner).textContent)
    .toBe('清掉看过标记，重看一遍 · 本回看过 2 张（含其他摊）');
  // 切到没看过：名单空着直说，清标记钮还在那一行
  unseenBtn(inner).click();
  expect(visibleChips(inner)).toHaveLength(0);
  expect(emptyNote(inner).hidden).toBe(false);
  expect(emptyNote(inner).textContent)
    .toBe('没看过的都看完了 · 切回全部还能再看');
  expect(clearBtn(inner).disabled).toBe(false);
  clearBtn(inner).click();
  expect(visibleChips(inner)
    .map(c => c.textContent.replace(/ · 正看着$/, '')))
    .toEqual(['《门店急事》', '《供货告急》']);
  expect(emptyNote(inner).hidden).toBe(true);
  expect(unseenBtn(inner).textContent).toBe('只看没看过的 2 张');
  allBtn(inner).click();
  expect(list(inner).children
    .every(c => !String(c.className).includes('ui407Seen'))).toBe(true);
});

test('被收走的卡标记也算在内一并清，摆回来是没看过的；没哪张有事钮跟着收着', () => {
  const { ctx, sheetBody, inner } = load();
  const busy1 = card('opsBox', '门店急事', '有待处理');
  const busy2 = card('supplyBox', '供货告急', '牛肉缺货');
  [busy1, busy2].forEach(c => sheetBody.appendChild(c));
  mountAll(ctx);
  badge(inner).click();
  list(inner).children[0].click(); // 门店急事看过了
  list(inner).children[1].click(); // 供货告急也看过了
  expect(clearBtn(inner).textContent)
    .toBe('清掉看过标记，重看一遍 · 本回看过 2 张（含其他摊）');
  // 供货告急被分组收走：名单只剩一张，标记还算 2 张
  busy2.style.display = 'none';
  ev(ctx, '_ui406Sync()'); ev(ctx, '_ui407Sync()');
  ev(ctx, '_ui408Sync()');
  expect(allBtn(inner).textContent).toBe('全部 1 张');
  expect(clearBtn(inner).disabled).toBe(false);
  expect(clearBtn(inner).textContent)
    .toBe('清掉看过标记，重看一遍 · 本回看过 2 张（含其他摊）');
  // 清掉：收走那张的标记一并没了
  expect(ev(ctx, 'ui408ClearSeen()')).toBe(2);
  expect(ev(ctx, 'ui408Marks()')).toBe(0);
  // 摆回来：在没看过那档也摆得出来，是没看过的样子
  unseenBtn(inner).click();
  busy2.style.display = '';
  ev(ctx, '_ui406Sync()'); ev(ctx, '_ui407Sync()');
  ev(ctx, '_ui408Sync()');
  expect(visibleChips(inner)
    .map(c => c.textContent.replace(/ · 正看着$/, '')))
    .toEqual(['《门店急事》', '《供货告急》']);
  // 有事的卡全收走：名单头那一行与清标记钮一起收着
  busy1.style.display = 'none';
  busy2.style.display = 'none';
  ev(ctx, '_ui406Sync()'); ev(ctx, '_ui407Sync()');
  ev(ctx, '_ui408Sync()');
  expect(badge(inner).textContent).toBe('眼前没哪张有事');
  expect(row(inner).hidden).toBe(true);
});

test('弹层开着先让开：不添钮不清标记，关了再摆再清', () => {
  const { ctx, sheetBody, inner, extra } = load();
  const busy = card('opsBox', '门店急事', '有待处理');
  sheetBody.appendChild(busy);
  mountAll(ctx);
  badge(inner).click();
  list(inner).children[0].click();
  expect(clearBtn(inner).textContent)
    .toBe('清掉看过标记，重看一遍 · 本回看过 1 张（含其他摊）');
  const dlg = fakeEl('div'); dlg.className = 'modal';
  dlg.textContent = '确认一下'; dlg.offsetHeight = 200;
  dlg.offsetWidth = 320; extra.appendChild(dlg);
  expect(ev(ctx, '_ui408DialogOpen()')).toBe(true);
  expect(ev(ctx, '_ui408Sync()')).toBe(0);
  expect(ev(ctx, 'ui408ClearSeen()')).toBe(0);
  clearBtn(inner).click();
  expect(ev(ctx, 'ui408Marks()')).toBe(1);
  expect(ev(ctx, 'ui407Counts()'))
    .toEqual({ total: 1, seen: 1, unseen: 0 });
  expect(inner.querySelectorAll('#ui408ClearBtn')).toHaveLength(1);
  dlg.style.display = 'none';
  expect(ev(ctx, '_ui408Sync()')).toBe(1);
  clearBtn(inner).click();
  expect(ev(ctx, 'ui408Marks()')).toBe(0);
  expect(unseenBtn(inner).textContent).toBe('只看没看过的 1 张');
});

test('分组条重摆后清标记钮跟着补上只摆一份，标记不丢、清得掉', () => {
  const { ctx, sheetBody, bar, inner } = load();
  const busy1 = card('opsBox', '门店急事', '有待处理');
  const busy2 = card('supplyBox', '供货告急', '牛肉缺货');
  [busy1, busy2].forEach(c => sheetBody.appendChild(c));
  mountAll(ctx);
  badge(inner).click();
  list(inner).children[0].click();
  unseenBtn(inner).click();
  expect(clearBtn(inner).textContent)
    .toBe('清掉看过标记，重看一遍 · 本回看过 1 张（含其他摊）');
  // 分组条那一行被重摆：徽标、名单、切换行、清标记
  // 钮都没了，点条上一拍几边先后对齐，只摆一份
  inner.children.length = 0;
  bar.fire('click', { target: inner });
  expect(inner.querySelectorAll('#ui406BusyBadgeBtn')).toHaveLength(1);
  expect(inner.querySelectorAll('#ui407SeenRow')).toHaveLength(1);
  expect(inner.querySelectorAll('#ui408ClearBtn')).toHaveLength(1);
  expect(row(inner).hidden).toBe(false);
  expect(clearBtn(inner).textContent)
    .toBe('清掉看过标记，重看一遍 · 本回看过 1 张（含其他摊）');
  expect(visibleChips(inner).map(c => c.textContent))
    .toEqual(['《供货告急》']);
  // 重摆出的新卡名钮点直达，标记张数随即跟上
  visibleChips(inner)[0].click();
  expect(busy2.scrolled).toBeTruthy();
  expect(clearBtn(inner).textContent)
    .toBe('清掉看过标记，重看一遍 · 本回看过 2 张（含其他摊）');
  clearBtn(inner).click();
  expect(ev(ctx, 'ui408Marks()')).toBe(0);
  expect(visibleChips(inner)).toHaveLength(2);
});

test('chain408a/chain408b/asset408 逐张登记归摊置顶，已登记的不改口', () => {
  const { ctx, sheetBody } = load();
  const a = card('chain408aBox', '新的一条', '正文');
  const b = card('chain408bBox', '又一条', '正文');
  const asset = card('asset408Box', '物件总册', '正文');
  b.style.order = '-3';
  expect(ctx._hqsplit370Known.chain408a).toBe('ops');
  expect(ctx._hqsplit370Known.asset408).toBe('ops');
  delete ctx._hqsplit370Known.chain408a;
  delete ctx._hqsplit370Known.asset408;
  const refreshArgs = [];
  ctx.hqsplit370RefreshCounts = root => { refreshArgs.push(root); };
  ctx._hqsplit370Known.chain408b = 'people';
  const old = card('moneyBox', '钱账一屏', '账目清爽');
  [old, a, b, asset].forEach(c => sheetBody.appendChild(c));
  ev(ctx, 'ui408Mount()');
  expect(refreshArgs).toContain(sheetBody);
  expect(sheetBody.children.map(c => c.id)).toEqual(
    ['hqsplit370Bar', 'chain408aBox', 'asset408Box',
     'moneyBox', 'chain408bBox']);
  expect(Object.keys(ctx._hqsplit370Known)
    .some(k => /card$/.test(k))).toBe(false);
  expect(ev(ctx, "ui408Classify('chain408aCardBox')")).toBe('');
  const innerBox = a.querySelectorAll('#chain408aCardBox')[0];
  expect(innerBox.style.order).toBeUndefined();
  expect(innerBox.dataset.ui408Top).toBeUndefined();
  expect(ctx._hqsplit370Known.chain408a).toBe('ops');
  expect(ctx._hqsplit370Known.chain408b).toBe('people');
  expect(ctx._hqsplit370Known.asset408).toBe('ops');
  expect(a.style.order).toBe('-38');
  expect(b.style.order).toBe('-3');
  expect(asset.style.order).toBe('-38');
  expect(ev(ctx, "ui408Classify('chain408aBox')")).toBe('ops');
  expect(ev(ctx, "ui408Classify('chain408bBox')")).toBe('people');
  expect(ev(ctx, "ui408Classify('asset408Box')")).toBe('ops');
  expect(ev(ctx, "ui408Classify('chain407aBox')")).toBe('ops');
  expect(ev(ctx, "ui408Classify('chain406aBox')")).toBe('ops');
  expect(ev(ctx, "ui408Classify('chain404aBox')")).toBe('ops');
  expect(ev(ctx, "ui408Classify('orgAlignBox')")).toBe('people');
  ev(ctx, 'ui408Guard()');
  expect(sheetBody.children.map(c => c.id)).toEqual(
    ['hqsplit370Bar', 'chain408aBox', 'asset408Box',
     'moneyBox', 'chain408bBox']);
});

test('钮不矮、没标记淡一档不压邻卡，界面话不带实现说法；init 与 mount 同一入口', () => {
  const { ctx, sheetBody, inner } = load();
  sheetBody.appendChild(card('opsBox', '门店急事', '有待处理'));
  expect(ev(ctx, 'ui408Init()')).toBe(true);
  expect(ev(ctx, 'ui408Mount()')).toBe(true);
  mountAll(ctx);
  expect(inner.querySelectorAll('#ui408ClearBtn')).toHaveLength(1);
  const css = ev(ctx, 'UI408_CSS');
  for (const s of ['#ui407SeenRow button#ui408ClearBtn{min-width:44px;',
    'min-height:44px;border-style:dashed}',
    '#ui407SeenRow button#ui408ClearBtn[aria-disabled="true"]{opacity:.55;',
    '[id^="chain408"][id$="Box"]:not([id$="CardBox"])',
    '[id^="asset408"][id$="Box"]:not([id$="CardBox"])',
    '[id^="chain408"][id$="Box"]:not([id$="CardBox"]):empty']) {
    expect(css, s).toContain(s);
  }
  expect(css).not.toMatch(/position:(absolute|fixed)/);
  expect(SRC.split('\n')[0]).toBe(
    '/* ================= 总部界面改进（sandbox/ui408.js）v4.08 =================');
  expect(SRC).toContain('总部界面改进结束 v4.08');
  expect(SRC).toContain('拼版排在 ui407.js 之后');
  expect(SRC).toContain('新卡归摊登记需求');
  expect(SRC).toContain('chain408aBox / chain408bBox');
  const visible = SRC.match(
    /'[^']*(清掉看过标记|还没看过哪张|没有标记要清)[^']*'/g)
    .join(' ');
  expect(visible).not.toMatch(/引擎|模型|状态机|LLM|工作台|口径|密度/);
});
