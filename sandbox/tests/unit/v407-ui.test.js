/* twin v4.07 界面组：总部徽标名单里「只看没看过的
 * 有事卡」切换——点开名单后名单头上一行切换全部 /
 * 没看过，两档都写清张数；看过只认从名单点直达那
 * 一种，看过的卡从没看过名单里消失、计数同步，全
 * 看完了直说，落点顺到下一张没看过的；纯显示、看
 * 过哪几张与切的哪一档只记在这一回里不落键、弹层
 * 开让开，与徽标张数、全收题头、「只看有事的卡」、
 * 分组收卡、跳有事各钮不打架，被收走的卡不进名单
 * 也不硬摆出来；chain407a/chain407b/asset407 新卡
 * 照 ui406 的样子在本文件登记归经营门店那摊、加固
 * 置顶（集成组已登记的不改口）。 */
import { test, expect } from 'vitest';
import { createContext, runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const SRC406 = fs.readFileSync(path.join(SB, 'ui406.js'), 'utf8');
const SRC = fs.readFileSync(path.join(SB, 'ui407.js'), 'utf8');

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
  runInContext(SRC, ctx, { filename: 'ui407.js' });
  return { ctx, head, sheetBody, bar, inner, extra, document };
}
const ev = (ctx, code) => runInContext(code, ctx);
const badge = inner => inner.querySelectorAll('#ui406BusyBadgeBtn')[0];
const list = inner => inner.querySelectorAll('#ui406BusyList')[0];
const row = inner => inner.querySelectorAll('#ui407SeenRow')[0];
const allBtn = inner => inner.querySelectorAll('#ui407AllBtn')[0];
const unseenBtn = inner => inner.querySelectorAll('#ui407UnseenBtn')[0];
const emptyNote = inner => inner.querySelectorAll('#ui407SeenEmpty')[0];
const visibleChips = inner =>
  list(inner).children.filter(c => c.style.display !== 'none');

test('点开名单头上切换全部/没看过：直达过的消失、计数同步、落点顺延', () => {
  const { ctx, sheetBody, inner, document } = load();
  const busy1 = card('opsBox', '门店急事', '有 2 件待处理');
  const calm = card('lifeBox', '街坊来信', '照常过日子');
  const busy2 = card('supplyBox', '供货告急', '牛肉缺货，赶紧补');
  const busy3 = card('equipBox', '冷柜故障', '冷柜故障待修');
  [busy1, calm, busy2, busy3].forEach(c => sheetBody.appendChild(c));
  ev(ctx, 'ui406Mount()'); ev(ctx, 'ui407Mount()');
  expect(inner.querySelectorAll('#ui407SeenRow')).toHaveLength(1);
  // 切换行摆在徽标钮与名单之间；名单没点开时跟着收着
  expect(inner.children.indexOf(row(inner)))
    .toBe(inner.children.indexOf(badge(inner)) + 1);
  expect(inner.children.indexOf(list(inner)))
    .toBe(inner.children.indexOf(row(inner)) + 1);
  expect(row(inner).hidden).toBe(true);
  expect(ev(ctx, 'ui407Mode()')).toBe('all');
  badge(inner).click();
  expect(row(inner).hidden).toBe(false);
  expect(allBtn(inner).textContent).toBe('全部 3 张');
  expect(unseenBtn(inner).textContent).toBe('只看没看过的 3 张');
  expect(allBtn(inner).attrs['aria-pressed']).toBe('true');
  expect(unseenBtn(inner).attrs['aria-pressed']).toBe('false');
  expect(unseenBtn(inner).attrs['aria-label'])
    .toContain('只看还没从名单点开看过的有事卡，共 3 张');
  expect(emptyNote(inner).hidden).toBe(true);
  // 从名单直达头一张：滚过去、算看过，全部档里还摆
  // 着但淡一档，没看过计数随即少一张
  let chips = list(inner).children;
  chips[0].click();
  expect(busy1.scrolled).toBeTruthy();
  expect(ev(ctx, 'ui407Counts()'))
    .toEqual({ total: 3, seen: 1, unseen: 2 });
  expect(unseenBtn(inner).textContent).toBe('只看没看过的 2 张');
  expect(allBtn(inner).textContent).toBe('全部 3 张');
  expect(badge(inner).textContent).toBe('本摊有事 3 张 · 收起名单');
  expect(chips[0].style.display).toBe('');
  expect(chips[0].className).toContain('ui407Seen');
  // 切到没看过：看过的那张从名单里消失，卡本身不动
  unseenBtn(inner).click();
  expect(ev(ctx, 'ui407Mode()')).toBe('unseen');
  expect(unseenBtn(inner).attrs['aria-pressed']).toBe('true');
  expect(allBtn(inner).attrs['aria-pressed']).toBe('false');
  chips = list(inner).children;
  expect(chips[0].style.display).toBe('none');
  expect(chips[0].attrs['aria-hidden']).toBe('true');
  expect(visibleChips(inner).map(c => c.textContent))
    .toEqual(['《供货告急》', '《冷柜故障》']);
  expect(busy1.style.display).toBeUndefined();
  // 在没看过档点一张直达：随即消失，落点顺到下一张
  document.activeElement = chips[1];
  chips[1].focus();
  chips[1].click();
  expect(busy2.scrolled).toBeTruthy();
  expect(chips[1].style.display).toBe('none');
  expect(chips[1].focused).toBe(false);
  expect(chips[2].focused).toBe(true);
  expect(unseenBtn(inner).textContent).toBe('只看没看过的 1 张');
  expect(visibleChips(inner).map(c => c.textContent))
    .toEqual(['《冷柜故障》']);
  // 切回全部：三张都在，看过的两张淡一档
  allBtn(inner).click();
  expect(visibleChips(inner)).toHaveLength(3);
  expect(list(inner).children[0].className).toContain('ui407Seen');
  expect(list(inner).children[1].className).toContain('ui407Seen');
  expect(list(inner).children[2].className).not.toContain('ui407Seen');
  // 名单收起再点开：这一回切的档与看过的还记着
  unseenBtn(inner).click();
  badge(inner).click();
  expect(row(inner).hidden).toBe(true);
  badge(inner).click();
  expect(row(inner).hidden).toBe(false);
  expect(ev(ctx, 'ui407Mode()')).toBe('unseen');
  expect(visibleChips(inner).map(c => c.textContent))
    .toEqual(['《冷柜故障》']);
  ev(ctx, 'ui407Mount()'); ev(ctx, 'ui407Guard()');
  expect(inner.querySelectorAll('#ui407SeenRow')).toHaveLength(1);
  expect(SRC).not.toMatch(/localStorage|sessionStorage/);
});

test('没看过的全看完了直说，落点落回切换钮，切回全部还能再看', () => {
  const { ctx, sheetBody, inner, document } = load();
  const busy = card('opsBox', '门店急事', '有待处理');
  sheetBody.appendChild(busy);
  sheetBody.appendChild(card('lifeBox', '街坊来信', '照常过日子'));
  ev(ctx, 'ui406Mount()'); ev(ctx, 'ui407Mount()');
  badge(inner).click();
  unseenBtn(inner).click();
  const chip = list(inner).children[0];
  document.activeElement = chip;
  chip.focus();
  chip.click();
  expect(busy.scrolled).toBeTruthy();
  expect(chip.style.display).toBe('none');
  expect(unseenBtn(inner).textContent).toBe('只看没看过的 0 张');
  expect(emptyNote(inner).hidden).toBe(false);
  expect(emptyNote(inner).textContent)
    .toBe('没看过的都看完了 · 切回全部还能再看');
  expect(unseenBtn(inner).focused).toBe(true);
  expect(badge(inner).textContent).toBe('本摊有事 1 张 · 收起名单');
  allBtn(inner).click();
  expect(chip.style.display).toBe('');
  expect(emptyNote(inner).hidden).toBe(true);
  expect(ev(ctx, 'ui407Counts()'))
    .toEqual({ total: 1, seen: 1, unseen: 0 });
});

test('只认名单直达算看过：点卡本身、别处跳过去都不划掉', () => {
  const { ctx, sheetBody, inner } = load();
  const busy1 = card('opsBox', '门店急事', '有待处理');
  const busy2 = card('supplyBox', '供货告急', '牛肉缺货');
  [busy1, busy2].forEach(c => sheetBody.appendChild(c));
  ev(ctx, 'ui406Mount()'); ev(ctx, 'ui407Mount()');
  badge(inner).click();
  // 点开卡本身看、键盘落进卡里：当前卡变了，名单里
  // 还算没看过
  sheetBody.fire('click', { target: busy1.children[0] });
  sheetBody.fire('focusin', { target: busy2.children[0] });
  ev(ctx, '_ui407Sync()');
  expect(ev(ctx, 'ui407Counts()'))
    .toEqual({ total: 2, seen: 0, unseen: 2 });
  // 别处直达同一张（跳有事各钮走的也是这条）：不划掉
  expect(ev(ctx, "ui406GoBusy('opsBox', '门店急事')")).toBe(true);
  ev(ctx, '_ui407Sync()');
  expect(ev(ctx, 'ui407Counts()').unseen).toBe(2);
  // 名单落点兜底：顺着名单认到那枚钮一样记看过
  const chip = list(inner).children[1];
  list(inner).fire('click', { target: chip });
  expect(ev(ctx, 'ui407Counts()'))
    .toEqual({ total: 2, seen: 1, unseen: 1 });
});

test('被收走的卡计数现算、摆回来还记着看过；没哪张有事切换行不占地方', () => {
  const { ctx, sheetBody, inner } = load();
  const busy1 = card('opsBox', '门店急事', '有待处理');
  const busy2 = card('supplyBox', '供货告急', '牛肉缺货');
  [busy1, busy2].forEach(c => sheetBody.appendChild(c));
  ev(ctx, 'ui406Mount()'); ev(ctx, 'ui407Mount()');
  badge(inner).click();
  list(inner).children[0].click(); // 门店急事看过了
  unseenBtn(inner).click();
  expect(visibleChips(inner).map(c => c.textContent))
    .toEqual(['《供货告急》']);
  // 供货告急被分组收走：名单与计数照眼下摆着的现算，
  // 不硬摆出来
  busy2.style.display = 'none';
  ev(ctx, '_ui406Sync()'); ev(ctx, '_ui407Sync()');
  expect(allBtn(inner).textContent).toBe('全部 1 张');
  expect(unseenBtn(inner).textContent).toBe('只看没看过的 0 张');
  expect(emptyNote(inner).hidden).toBe(false);
  expect(busy2.style.display).toBe('none');
  // 摆回来：还是没看过的那张；看过的那张也还记着
  busy2.style.display = '';
  ev(ctx, '_ui406Sync()'); ev(ctx, '_ui407Sync()');
  expect(allBtn(inner).textContent).toBe('全部 2 张');
  expect(visibleChips(inner).map(c => c.textContent))
    .toEqual(['《供货告急》']);
  // 有事的卡全收走：名单与切换行一起收着
  busy1.style.display = 'none';
  busy2.style.display = 'none';
  ev(ctx, '_ui406Sync()'); ev(ctx, '_ui407Sync()');
  expect(badge(inner).textContent).toBe('本摊眼下没哪张有事');
  expect(row(inner).hidden).toBe(true);
});

test('弹层开着先让开：不添行不记看过不切换，关了再摆', () => {
  const { ctx, sheetBody, inner, extra } = load();
  const busy = card('opsBox', '门店急事', '有待处理');
  sheetBody.appendChild(busy);
  ev(ctx, 'ui406Mount()'); ev(ctx, 'ui407Mount()');
  badge(inner).click();
  expect(row(inner).hidden).toBe(false);
  const dlg = fakeEl('div'); dlg.className = 'modal';
  dlg.textContent = '确认一下'; dlg.offsetHeight = 200;
  dlg.offsetWidth = 320; extra.appendChild(dlg);
  expect(ev(ctx, '_ui407DialogOpen()')).toBe(true);
  expect(ev(ctx, '_ui407Sync()')).toBe(0);
  expect(ev(ctx, "ui407SetMode('unseen')")).toBe('all');
  unseenBtn(inner).click();
  expect(ev(ctx, 'ui407Mode()')).toBe('all');
  list(inner).children[0].click();
  expect(busy.scrolled).toBeUndefined(); // v4.06 那下也让开
  expect(ev(ctx, 'ui407Counts()'))
    .toEqual({ total: 1, seen: 0, unseen: 1 });
  dlg.style.display = 'none';
  expect(ev(ctx, '_ui407Sync()')).toBe(1);
  unseenBtn(inner).click();
  list(inner).children[0].click();
  expect(busy.scrolled).toBeTruthy();
  expect(ev(ctx, 'ui407Counts()').unseen).toBe(0);
});

test('分组条重摆后切换行跟着重摆，看过的与切的档不丢', () => {
  const { ctx, sheetBody, bar, inner } = load();
  const busy1 = card('opsBox', '门店急事', '有待处理');
  const busy2 = card('supplyBox', '供货告急', '牛肉缺货');
  [busy1, busy2].forEach(c => sheetBody.appendChild(c));
  ev(ctx, 'ui406Mount()'); ev(ctx, 'ui407Mount()');
  badge(inner).click();
  list(inner).children[0].click();
  unseenBtn(inner).click();
  expect(visibleChips(inner)).toHaveLength(1);
  // 分组条那一行被重摆：徽标、名单、切换行都没了，
  // 点条上一拍两边先后对齐，只摆一份
  inner.children.length = 0;
  bar.fire('click', { target: inner });
  expect(inner.querySelectorAll('#ui406BusyBadgeBtn')).toHaveLength(1);
  expect(inner.querySelectorAll('#ui407SeenRow')).toHaveLength(1);
  expect(row(inner).hidden).toBe(false);
  expect(allBtn(inner).textContent).toBe('全部 2 张');
  expect(unseenBtn(inner).textContent).toBe('只看没看过的 1 张');
  expect(visibleChips(inner).map(c => c.textContent))
    .toEqual(['《供货告急》']);
  // 重摆出的新卡名钮点直达一样记看过
  visibleChips(inner)[0].click();
  expect(busy2.scrolled).toBeTruthy();
  expect(ev(ctx, 'ui407Counts()').unseen).toBe(0);
  expect(emptyNote(inner).hidden).toBe(false);
});

test('chain407a/chain407b/asset407 逐张登记归摊置顶，已登记的不改口', () => {
  const { ctx, sheetBody } = load();
  const a = card('chain407aBox', '新的一条', '正文');
  const b = card('chain407bBox', '又一条', '正文');
  const asset = card('asset407Box', '物件总册', '正文');
  b.style.order = '-3';
  expect(ctx._hqsplit370Known.chain407a).toBe('ops');
  expect(ctx._hqsplit370Known.asset407).toBe('ops');
  delete ctx._hqsplit370Known.chain407a;
  delete ctx._hqsplit370Known.asset407;
  const refreshArgs = [];
  ctx.hqsplit370RefreshCounts = root => { refreshArgs.push(root); };
  ctx._hqsplit370Known.chain407b = 'people';
  const old = card('moneyBox', '钱账一屏', '账目清爽');
  [old, a, b, asset].forEach(c => sheetBody.appendChild(c));
  ev(ctx, 'ui407Mount()');
  expect(refreshArgs).toContain(sheetBody);
  expect(sheetBody.children.map(c => c.id)).toEqual(
    ['hqsplit370Bar', 'chain407aBox', 'asset407Box',
     'moneyBox', 'chain407bBox']);
  expect(Object.keys(ctx._hqsplit370Known)
    .some(k => /card$/.test(k))).toBe(false);
  expect(ev(ctx, "ui407Classify('chain407aCardBox')")).toBe('');
  const innerBox = a.querySelectorAll('#chain407aCardBox')[0];
  expect(innerBox.style.order).toBeUndefined();
  expect(innerBox.dataset.ui407Top).toBeUndefined();
  expect(ctx._hqsplit370Known.chain407a).toBe('ops');
  expect(ctx._hqsplit370Known.chain407b).toBe('people');
  expect(ctx._hqsplit370Known.asset407).toBe('ops');
  expect(a.style.order).toBe('-37');
  expect(b.style.order).toBe('-3');
  expect(asset.style.order).toBe('-37');
  expect(ev(ctx, "ui407Classify('chain407aBox')")).toBe('ops');
  expect(ev(ctx, "ui407Classify('chain407bBox')")).toBe('people');
  expect(ev(ctx, "ui407Classify('asset407Box')")).toBe('ops');
  expect(ev(ctx, "ui407Classify('chain406aBox')")).toBe('ops');
  expect(ev(ctx, "ui407Classify('chain404aBox')")).toBe('ops');
  expect(ev(ctx, "ui407Classify('orgAlignBox')")).toBe('people');
  ev(ctx, 'ui407Guard()');
  expect(sheetBody.children.map(c => c.id)).toEqual(
    ['hqsplit370Bar', 'chain407aBox', 'asset407Box',
     'moneyBox', 'chain407bBox']);
});

test('钮不矮、长话折行不压邻卡，界面话不带实现说法；init 与 mount 同一入口', () => {
  const { ctx, sheetBody, inner } = load();
  sheetBody.appendChild(card('opsBox', '门店急事', '有待处理'));
  expect(ev(ctx, 'ui407Init()')).toBe(true);
  expect(ev(ctx, 'ui407Mount()')).toBe(true);
  ev(ctx, 'ui406Mount()'); ev(ctx, 'ui407Mount()');
  expect(inner.querySelectorAll('#ui407SeenRow')).toHaveLength(1);
  const css = ev(ctx, 'UI407_CSS');
  for (const s of ['#ui407SeenRow{flex:1 1 100%',
    '#ui407SeenRow[hidden]{display:none!important}',
    '#ui407SeenRow button{flex:0 1 auto;min-width:44px;',
    'min-height:44px', 'white-space:normal;overflow-wrap:anywhere',
    '#hqsplit370Bar>div{flex-wrap:wrap',
    '#ui407SeenRow button[aria-pressed="true"]',
    '#ui406BusyList button.ui407Seen{opacity:.62}',
    '[id^="chain407"][id$="Box"]:not([id$="CardBox"])',
    '[id^="asset407"][id$="Box"]:not([id$="CardBox"])',
    '[id^="chain407"][id$="Box"]:not([id$="CardBox"]):empty']) {
    expect(css, s).toContain(s);
  }
  expect(css).not.toMatch(/position:(absolute|fixed)/);
  expect(SRC.split('\n')[0]).toBe(
    '/* ================= 总部界面改进（sandbox/ui407.js）v4.07 =================');
  expect(SRC).toContain('总部界面改进结束 v4.07');
  expect(SRC).toContain('拼版排在 ui406.js 之后');
  expect(SRC).toContain('新卡归摊登记需求');
  expect(SRC).toContain('chain407aBox / chain407bBox');
  const visible = SRC.match(
    /'[^']*(只看没看过的|全部 |没看过的都看完了)[^']*'/g)
    .join(' ');
  expect(visible).not.toMatch(/引擎|模型|状态机|LLM|工作台|口径|密度/);
});
