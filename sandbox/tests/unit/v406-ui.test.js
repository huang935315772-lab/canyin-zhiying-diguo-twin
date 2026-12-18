/* twin v4.06 界面组：总部「本摊有事几张」徽标钮——
 * 钮上写清眼下摆着的卡里几张带急事标记，点开就地
 * 展开名单逐张写清卡名，点哪张滚到哪张题头处；与
 * 「只看有事的卡」开关、跳有事第一张 / 最后一张 /
 * 下一张 / 上一张不重复。当前卡与那几枚钮共用同一
 * 张（它们跳到的这边跟着认，这边点过去的同步回
 * 去），纯显示、当前卡与名单开没开只记在这一回里
 * 不落键、弹层开让开，与全收全展、「只看有事的
 * 卡」、分组收卡、「只看本摊新卡」、跳首尾、回到
 * 刚才看的卡、紧凑宽松、「标出本摊新卡」不打架；
 * 被收走的卡不进名单、没哪张有事时直说不展开，急
 * 事标记与「只看有事的卡」同一把尺（没事话不算）；
 * chain406a/chain406b/asset406 新卡照 ui404 的样子
 * 在本文件登记归经营门店那摊、加固置顶（集成组已
 * 登记的不改口）。 */
import { test, expect } from 'vitest';
import { createContext, runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const SRC = fs.readFileSync(path.join(SB, 'ui406.js'), 'utf8');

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
    matchMedia: () => ({ matches: !!(opts && opts.calm) }),
    _hqsplit370Known: {},
    ui404Classify: id => (id === 'chain404aBox' ? 'ops' : ''),
    ui403Classify: id => (id === 'chain403aBox' ? 'ops' : ''),
    ui402Classify: id => (id === 'chain402aBox' ? 'ops' : ''),
    ui401Classify: id => (id === 'orgAlignBox' ? 'people' : ''),
    ui400Classify: id => (id === 'chain400aBox' ? 'ops' : '') };
  createContext(ctx);
  runInContext(SRC, ctx, { filename: 'ui406.js' });
  return { ctx, head, sheetBody, bar, inner, extra, document };
}
const ev = (ctx, code) => runInContext(code, ctx);
const badge = inner => inner.querySelectorAll('#ui406BusyBadgeBtn')[0];
const list = inner => inner.querySelectorAll('#ui406BusyList')[0];

test('徽标写清有事几张，点开名单逐张列卡名，点哪张到哪张', () => {
  const { ctx, sheetBody, inner } = load();
  // 安稳的卡与没事话（暂无逾期/待办 0 件/没有投诉）不算急事
  const calm = card('moneyBox', '钱账一屏', '账目清爽，暂无逾期，待办 0 件');
  const busy1 = card('opsBox', '门店急事', '有 2 件待处理，先办这个');
  const calm2 = card('lifeBox', '街坊来信', '照常过日子');
  const busy2 = card('supplyBox', '供货告急', '牛肉缺货，赶紧补');
  const busy3 = card('equipBox', '冷柜故障', '冷柜故障待修');
  const tail = card('tailBox', '收尾闲谈', '一切照常，没有投诉');
  [calm, busy1, calm2, busy2, busy3, tail]
    .forEach(c => sheetBody.appendChild(c));
  ev(ctx, 'ui406Mount()');
  expect(inner.querySelectorAll('#ui406BusyBadgeBtn')).toHaveLength(1);
  expect(inner.querySelectorAll('#ui406BusyList')).toHaveLength(1);
  const btn = badge(inner);
  expect(ev(ctx, 'ui406Current()')).toBeNull();
  expect(btn.textContent).toBe('本摊有事 3 张 · 点开看哪几张');
  expect(btn.attrs['aria-disabled']).toBe('false');
  expect(btn.attrs['aria-expanded']).toBe('false');
  expect(btn.attrs['aria-controls']).toBe('ui406BusyList');
  expect(btn.attrs['aria-label']).toContain('本摊有事 3 张');
  expect(list(inner).hidden).toBe(true); // 没点开名单不占地方
  btn.click();
  expect(ev(ctx, 'ui406ListOpen()')).toBe(true);
  expect(btn.textContent).toBe('本摊有事 3 张 · 收起名单');
  expect(btn.attrs['aria-expanded']).toBe('true');
  const chips = list(inner).children;
  expect(chips.map(c => c.textContent)).toEqual(
    ['《门店急事》', '《供货告急》', '《冷柜故障》']);
  expect(chips[1].attrs['aria-label'])
    .toContain('去看有事的卡《供货告急》，本摊有事的第 2 张，共 3 张');
  // 挑中间那张办：滚到它题头、成当前卡、名单还展开
  // 着、正看着的标落在它身上，落点留在卡名钮上
  chips[1].click();
  expect(busy2.scrolled).toEqual({ block: 'start', behavior: 'smooth' });
  expect(busy1.scrolled).toBeUndefined();
  expect(busy3.scrolled).toBeUndefined();
  expect(ev(ctx, 'ui406Current()'))
    .toEqual({ id: 'supplyBox', title: '供货告急' });
  expect(list(inner).hidden).toBe(false);
  expect(list(inner).children[1]).toBe(chips[1]); // 不重摆，落点不丢
  expect(chips[1].textContent).toBe('《供货告急》 · 正看着');
  expect(chips[1].className).toContain('ui406Here');
  expect(chips[1].attrs['aria-current']).toBe('true');
  expect(chips[1].attrs['aria-label']).toContain('你正看的就是这张');
  expect(chips[1].focused).toBeUndefined();
  // 再点徽标名单收回，张数照旧写着
  btn.click();
  expect(ev(ctx, 'ui406ListOpen()')).toBe(false);
  expect(list(inner).hidden).toBe(true);
  expect(btn.textContent).toBe('本摊有事 3 张 · 点开看哪几张');
  ev(ctx, 'ui406Mount()'); ev(ctx, 'ui406Guard()');
  expect(inner.querySelectorAll('#ui406BusyBadgeBtn')).toHaveLength(1);
  expect(inner.querySelectorAll('#ui406BusyList')).toHaveLength(1);
  expect(SRC).not.toMatch(/localStorage|sessionStorage/);
});

test('点开或键盘落进哪张记成当前卡，名单里标出正看着的，张数现算', () => {
  const { ctx, sheetBody, inner } = load();
  const busy1 = card('opsBox', '门店急事', '有待处理');
  const calm = card('lifeBox', '街坊来信', '照常过日子');
  const busy2 = card('supplyBox', '供货告急', '牛肉缺货');
  [busy1, calm, busy2].forEach(c => sheetBody.appendChild(c));
  ev(ctx, 'ui406Mount()');
  const btn = badge(inner);
  btn.click();
  const chips = list(inner).children;
  expect(chips).toHaveLength(2);
  // 点开中间那张安稳卡：当前卡是它，名单里哪张都不标
  sheetBody.fire('click', { target: calm.children[0] });
  expect(ev(ctx, 'ui406Current()').id).toBe('lifeBox');
  expect(chips.every(c => !c.className.includes('ui406Here'))).toBe(true);
  expect(btn.textContent).toBe('本摊有事 2 张 · 收起名单');
  // 键盘落进头一张有事的：标跟着换
  sheetBody.fire('focusin', { target: busy1.children[0] });
  expect(ev(ctx, 'ui406Current()').id).toBe('opsBox');
  expect(chips[0].textContent).toBe('《门店急事》 · 正看着');
  // 点分组条不算看卡，当前卡不被抢走
  sheetBody.fire('click', { target: inner });
  expect(ev(ctx, 'ui406Current()').id).toBe('opsBox');
  // 一张有事的被换摊收走：张数与名单照眼下摆着的现算
  busy2.style.display = 'none';
  ev(ctx, '_ui406Sync()');
  expect(btn.textContent).toBe('本摊有事 1 张 · 收起名单');
  expect(list(inner).children.map(c => c.textContent))
    .toEqual(['《门店急事》 · 正看着']);
});

test('长卡名截短、读屏听全名；提醒色标也算有事；少动效直接滚', () => {
  const { ctx, sheetBody, inner } = load({ calm: true });
  const long = '这一张卡的题头特别特别长长到钮上摆不下还要再长一点';
  const marked = card('longBox', long, '照常过日子');
  const pill = fakeEl('span'); pill.className = 'pill warn';
  marked.children[0].appendChild(pill);
  sheetBody.appendChild(card('calmBox', '安稳卡', '一切照常'));
  sheetBody.appendChild(marked);
  ev(ctx, 'ui406Mount()');
  const btn = badge(inner);
  expect(btn.textContent).toBe('本摊有事 1 张 · 点开看哪几张');
  btn.click();
  const chip = list(inner).children[0];
  expect(chip.textContent).toBe('《' + long.slice(0, 18) + '…》');
  expect(chip.attrs['aria-label']).toContain(long);
  chip.click();
  expect(marked.scrolled).toEqual({ block: 'start', behavior: 'auto' });
  expect(ev(ctx, 'ui406Current()').id).toBe('longBox');
});

test('被只看有事、分组与只看本摊新卡收走的卡不进名单，不硬摆出来', () => {
  const { ctx, sheetBody, inner } = load();
  const shown = card('moneyBox', '钱账一屏', '有一笔欠费未缴');
  const shown2 = card('opsBox', '门店急事', '有待处理');
  const quiet = card('quietBox', '被收走的急事', '有逾期要办');
  quiet.className = 'v390Quiet';
  quiet.setAttribute('aria-hidden', 'true');
  const grouped = card('groupedBox', '别摊的急事', '有投诉要回');
  grouped.style.display = 'none';
  [shown, shown2, quiet, grouped].forEach(c => sheetBody.appendChild(c));
  ev(ctx, 'ui406Mount()');
  const btn = badge(inner);
  expect(btn.textContent).toBe('本摊有事 2 张 · 点开看哪几张');
  btn.click();
  expect(list(inner).children.map(c => c.textContent))
    .toEqual(['《钱账一屏》', '《门店急事》']);
  expect(quiet.className).toContain('v390Quiet');
  expect(grouped.style.display).toBe('none');
  // 只看本摊新卡开着：眼前只剩它名单里的卡，本版新
  // 卡不在名单里照旧收着，哪怕它有事也不进这份名单
  const fresh396 = card('chain396bBox', '上一摊新卡', '有故障待修');
  const fresh406 = card('chain406aBox', '本摊新卡', '有逾期要办');
  sheetBody.appendChild(fresh396);
  sheetBody.appendChild(fresh406);
  sheetBody.className = 'ui396OnlyNew';
  ev(ctx, '_ui406Sync()');
  expect(btn.textContent).toBe('本摊有事 1 张 · 收起名单');
  expect(list(inner).children.map(c => c.textContent))
    .toEqual(['《上一摊新卡》']);
  expect(sheetBody.className).toContain('ui396OnlyNew');
});

test('展开名单不碰全收题头、跳首尾与有事各钮、回到刚才金边、标记与空当', () => {
  const { ctx, sheetBody, inner } = load();
  sheetBody.className = 'ui394Compact ui395MarkNew';
  const mk = (id, text) => {
    const b = fakeEl('button'); b.id = id; b.textContent = text;
    inner.appendChild(b); return b;
  };
  const lastBusyBtn = mk('ui404LastBusyBtn',
    '跳到本摊有事的最后一张 · 《收好的卡》');
  const prevBtn = mk('ui403PrevBusyBtn',
    '跳到本摊上一张有事的卡 · 《收好的卡》');
  const nextBtn = mk('ui402NextBusyBtn',
    '跳到本摊下一张有事的卡 · 《收好的卡》');
  const busyFirstBtn = mk('ui400BusyBtn',
    '跳到本摊有事的第一张 · 《收好的卡》');
  const onlyBusyBtn = mk('v390BusyBtn', '只看有事的卡 · 1 张有事');
  const here = card('hereBox', '刚才看的卡', '照常过日子');
  here.className = 'ui392Here';
  here.setAttribute('tabindex', '-1');
  const folded = card('foldedBox', '收好的卡', '正文收着，有缺货要补');
  folded.children[0].className = 'miniCard ui391Folded';
  [here, folded].forEach(c => sheetBody.appendChild(c));
  ev(ctx, 'ui406Mount()');
  const btn = badge(inner);
  // 本钮排在有事的最后一张那枚钮前面，名单紧跟其后；
  // 全收成题头的卡带急事标记，照样进名单、跳到题头
  expect(inner.children.indexOf(btn))
    .toBeLessThan(inner.children.indexOf(lastBusyBtn));
  expect(inner.children.indexOf(list(inner)))
    .toBe(inner.children.indexOf(btn) + 1);
  expect(btn.textContent).toBe('本摊有事 1 张 · 点开看哪几张');
  btn.click();
  list(inner).children[0].click();
  expect(folded.scrolled).toBeTruthy();
  expect(here.scrolled).toBeUndefined();
  expect(folded.children[0].className).toContain('ui391Folded');
  expect(here.className).toContain('ui392Here');
  expect(here.attrs.tabindex).toBe('-1');
  expect(lastBusyBtn.textContent)
    .toBe('跳到本摊有事的最后一张 · 《收好的卡》');
  expect(prevBtn.textContent)
    .toBe('跳到本摊上一张有事的卡 · 《收好的卡》');
  expect(nextBtn.textContent)
    .toBe('跳到本摊下一张有事的卡 · 《收好的卡》');
  expect(busyFirstBtn.textContent)
    .toBe('跳到本摊有事的第一张 · 《收好的卡》');
  expect(onlyBusyBtn.textContent).toBe('只看有事的卡 · 1 张有事');
  expect(sheetBody.className).toContain('ui394Compact');
  expect(sheetBody.className).toContain('ui395MarkNew');
});

test('没哪张有事时直说、点了不展开；摆上有事的卡后一拍对齐，没分组条不摆钮', () => {
  const { ctx, sheetBody, bar, inner } = load();
  const calm = card('moneyBox', '钱账一屏', '账目清爽，没有投诉');
  sheetBody.appendChild(calm);
  ev(ctx, 'ui406Mount()');
  const btn = badge(inner);
  expect(btn.textContent).toBe('本摊眼下没哪张有事');
  expect(btn.attrs['aria-disabled']).toBe('true');
  expect(ev(ctx, 'ui406ToggleList()')).toBe(false);
  btn.click();
  expect(ev(ctx, 'ui406ListOpen()')).toBe(false);
  expect(list(inner).hidden).toBe(true);
  expect(calm.scrolled).toBeUndefined();
  const busy = card('opsBox', '门店急事', '冷柜故障，赶紧修');
  sheetBody.appendChild(busy);
  ev(ctx, 'ui406Guard()');
  expect(btn.textContent).toBe('本摊有事 1 张 · 点开看哪几张');
  expect(btn.attrs['aria-disabled']).toBe('false');
  // 名单展开着时有事的卡全被收走：名单自己收回
  btn.click();
  expect(ev(ctx, 'ui406ListOpen()')).toBe(true);
  busy.style.display = 'none';
  ev(ctx, '_ui406Sync()');
  expect(ev(ctx, 'ui406ListOpen()')).toBe(false);
  expect(btn.textContent).toBe('本摊眼下没哪张有事');
  sheetBody.children.splice(sheetBody.children.indexOf(bar), 1);
  expect(ev(ctx, '_ui406EnsureBtn()')).toBe(false);
});

test('弹层开着先让开：不添钮不记卡不展开不滚页，关了再摆', () => {
  const { ctx, sheetBody, inner, extra } = load();
  const busy = card('moneyBox', '钱账一屏', '有一笔欠费未缴');
  sheetBody.appendChild(busy);
  inner.children.length = 0;
  const dlg = fakeEl('div'); dlg.className = 'modal';
  dlg.textContent = '确认一下'; dlg.offsetHeight = 200;
  dlg.offsetWidth = 320; extra.appendChild(dlg);
  expect(ev(ctx, '_ui406DialogOpen()')).toBe(true);
  expect(ev(ctx, '_ui406Sync()')).toBe(0);
  expect(inner.querySelectorAll('#ui406BusyBadgeBtn')).toHaveLength(0);
  expect(ev(ctx, 'ui406ToggleList()')).toBe(false);
  expect(ev(ctx, "ui406GoBusy('moneyBox', '钱账一屏')")).toBe(false);
  expect(busy.scrolled).toBeUndefined();
  sheetBody.fire('click', { target: busy.children[0] });
  expect(ev(ctx, 'ui406Current()')).toBeNull();
  dlg.style.display = 'none';
  expect(ev(ctx, '_ui406Sync()')).toBe(1);
  const btn = badge(inner);
  btn.click();
  list(inner).children[0].click();
  expect(busy.scrolled).toBeTruthy();
});

test('chain406a/chain406b/asset406 逐张登记归摊置顶，已登记的不改口', () => {
  const { ctx, sheetBody } = load();
  const a = card('chain406aBox', '新的一条', '正文');
  const b = card('chain406bBox', '又一条', '正文');
  const asset = card('asset406Box', '物件总册', '正文');
  b.style.order = '-3';
  expect(ctx._hqsplit370Known.chain406a).toBe('ops');
  expect(ctx._hqsplit370Known.asset406).toBe('ops');
  delete ctx._hqsplit370Known.chain406a;
  delete ctx._hqsplit370Known.asset406;
  const refreshArgs = [];
  ctx.hqsplit370RefreshCounts = root => { refreshArgs.push(root); };
  ctx._hqsplit370Known.chain406b = 'people';
  const old = card('moneyBox', '钱账一屏', '账目清爽');
  [old, a, b, asset].forEach(c => sheetBody.appendChild(c));
  ev(ctx, 'ui406Mount()');
  expect(refreshArgs).toContain(sheetBody);
  expect(sheetBody.children.map(c => c.id)).toEqual(
    ['hqsplit370Bar', 'chain406aBox', 'asset406Box',
     'moneyBox', 'chain406bBox']);
  expect(Object.keys(ctx._hqsplit370Known)
    .some(k => /card$/.test(k))).toBe(false);
  expect(ev(ctx, "ui406Classify('chain406aCardBox')")).toBe('');
  const innerBox = a.querySelectorAll('#chain406aCardBox')[0];
  expect(innerBox.style.order).toBeUndefined();
  expect(innerBox.dataset.ui406Top).toBeUndefined();
  expect(ctx._hqsplit370Known.chain406a).toBe('ops');
  expect(ctx._hqsplit370Known.chain406b).toBe('people');
  expect(ctx._hqsplit370Known.asset406).toBe('ops');
  expect(a.style.order).toBe('-36');
  expect(b.style.order).toBe('-3');
  expect(asset.style.order).toBe('-36');
  expect(ev(ctx, "ui406Classify('chain406aBox')")).toBe('ops');
  expect(ev(ctx, "ui406Classify('chain406bBox')")).toBe('people');
  expect(ev(ctx, "ui406Classify('asset406Box')")).toBe('ops');
  expect(ev(ctx, "ui406Classify('chain404aBox')")).toBe('ops');
  expect(ev(ctx, "ui406Classify('chain403aBox')")).toBe('ops');
  expect(ev(ctx, "ui406Classify('chain402aBox')")).toBe('ops');
  expect(ev(ctx, "ui406Classify('orgAlignBox')")).toBe('people');
  expect(ev(ctx, "ui406Classify('chain400aBox')")).toBe('ops');
  ev(ctx, 'ui406Guard()');
  expect(sheetBody.children.map(c => c.id)).toEqual(
    ['hqsplit370Bar', 'chain406aBox', 'asset406Box',
     'moneyBox', 'chain406bBox']);
});

test('钮常摆在有事的最后一张那枚钮前面不进折叠行；钮不矮、长话折行，界面话不带实现说法', () => {
  const { ctx, sheetBody, inner } = load();
  const mk = (id, text) => {
    const b = fakeEl('button'); b.id = id; b.textContent = text;
    inner.appendChild(b); return b;
  };
  const lastBusyBtn = mk('ui404LastBusyBtn',
    '跳到本摊有事的最后一张 · 《钱账一屏》');
  const toolsBtn = mk('ui401ToolsBtn', '更多工具');
  const toolRow = fakeEl('div'); toolRow.id = 'ui401ToolRow';
  inner.appendChild(toolRow);
  sheetBody.appendChild(card('moneyBox', '钱账一屏', '有一笔欠费未缴'));
  ev(ctx, 'ui406Mount()');
  const btn = badge(inner);
  expect(btn.parentNode).toBe(inner);
  expect(list(inner).parentNode).toBe(inner);
  expect(inner.children.indexOf(btn))
    .toBeLessThan(inner.children.indexOf(lastBusyBtn));
  expect(inner.children.indexOf(btn))
    .toBeLessThan(inner.children.indexOf(toolsBtn));
  const css = ev(ctx, 'UI406_CSS');
  for (const s of ['#ui406BusyBadgeBtn{flex:0 1 auto;min-width:44px;',
    'min-height:44px', 'white-space:normal;overflow-wrap:anywhere',
    '#hqsplit370Bar>div{flex-wrap:wrap',
    '#ui406BusyList{flex:1 1 100%',
    '#ui406BusyList[hidden]{display:none!important}',
    '#ui406BusyList button{flex:0 1 auto;min-width:44px;',
    '[id^="chain406"][id$="Box"]:not([id$="CardBox"])',
    '[id^="asset406"][id$="Box"]:not([id$="CardBox"])',
    '[id^="chain406"][id$="Box"]:not([id$="CardBox"]):empty']) {
    expect(css, s).toContain(s);
  }
  const btnCss = css.split('\n')
    .filter(l => l.includes('#ui406BusyBadgeBtn')).join('\n');
  expect(btnCss).not.toMatch(/display:none|visibility:hidden/);
  expect(SRC.split('\n')[0]).toBe(
    '/* ================= 总部界面改进（sandbox/ui406.js）v4.06 =================');
  expect(SRC).toContain('总部界面改进结束 v4.06');
  expect(SRC).toContain('拼版排在 ui404.js 之后');
  expect(SRC).toContain('新卡归摊登记需求');
  expect(SRC).toContain('chain406aBox / chain406bBox');
  const visible = SRC.match(
    /'[^']*(本摊有事|点开看哪几张|收起名单|正看着)[^']*'/g)
    .join(' ');
  expect(visible).not.toMatch(/引擎|模型|状态机|LLM|工作台|口径|密度/);
});

test('init 与 mount 同一入口；借只看有事那把尺认急事，分组条重摆后点别钮也能对齐', () => {
  const { ctx, sheetBody, bar, inner } = load();
  sheetBody.appendChild(card('moneyBox', '钱账一屏', '有一笔欠费未缴'));
  sheetBody.appendChild(card('lifeBox', '街坊生活', '照常过日子'));
  expect(ev(ctx, 'ui406Init()')).toBe(true);
  expect(ev(ctx, 'ui406Mount()')).toBe(true);
  expect(inner.querySelectorAll('#ui406BusyBadgeBtn')).toHaveLength(1);
  const btn = badge(inner);
  expect(btn.textContent).toBe('本摊有事 1 张 · 点开看哪几张');
  ctx.v390CardBusy = c => c.id === 'lifeBox';
  ev(ctx, '_ui406Sync()');
  btn.click();
  expect(list(inner).children.map(c => c.textContent))
    .toEqual(['《街坊生活》']);
  delete ctx.v390CardBusy;
  inner.children.length = 0;
  bar.fire('click', { target: inner });
  const btns = inner.querySelectorAll('#ui406BusyBadgeBtn');
  expect(btns).toHaveLength(1);
  expect(btns[0].textContent).toBe('本摊有事 1 张 · 收起名单');
  expect(list(inner).children.map(c => c.textContent))
    .toEqual(['《钱账一屏》']);
});

test('与有事的最后一张、下一张、上一张共用当前卡：它们跳到的这边认，这边点过去的同步回去', () => {
  const { ctx, sheetBody, bar, inner } = load();
  const head = card('moneyBox', '钱账一屏', '账目清爽');
  const busy1 = card('opsBox', '门店急事', '有待处理');
  const busy2 = card('supplyBox', '供货告急', '牛肉缺货');
  const busy3 = card('equipBox', '冷柜故障', '冷柜故障待修');
  [head, busy1, busy2, busy3].forEach(c => sheetBody.appendChild(c));
  const mk = (id, text) => {
    const b = fakeEl('button'); b.id = id; b.textContent = text;
    inner.appendChild(b); return b;
  };
  mk('ui404LastBusyBtn', '跳到本摊有事的最后一张 · 《冷柜故障》');
  mk('ui403PrevBusyBtn', '跳到本摊上一张有事的卡 · 《门店急事》');
  mk('ui402NextBusyBtn', '跳到本摊下一张有事的卡 · 《冷柜故障》');
  const painted = [];
  ctx._ui404Current = null;
  ctx._ui403Current = null;
  ctx._ui402Current = null;
  ctx.ui404Current = () => (ctx._ui404Current
    ? { id: ctx._ui404Current.id, title: ctx._ui404Current.title }
    : null);
  ctx.ui403Current = () => (ctx._ui403Current
    ? { id: ctx._ui403Current.id, title: ctx._ui403Current.title }
    : null);
  ctx.ui402Current = () => (ctx._ui402Current
    ? { id: ctx._ui402Current.id, title: ctx._ui402Current.title }
    : null);
  ctx._ui404PaintBtn = b => { painted.push(b.id); };
  ctx._ui403PaintBtn = b => { painted.push(b.id); };
  ctx._ui402PaintBtn = b => { painted.push(b.id); };
  ev(ctx, 'ui406Mount()');
  const btn = badge(inner);
  expect(btn.textContent).toBe('本摊有事 3 张 · 点开看哪几张');
  btn.click();
  const chips = list(inner).children;
  expect(ev(ctx, 'ui406Current()')).toBeNull();
  // 有事的最后一张那枚钮跳到了冷柜故障（它会把上一
  // 张、下一张那边一并同步）：点条上一拍对齐，这边
  // 跟着认，名单里标出正看着的那张
  ctx._ui404Current = { id: 'equipBox', title: '冷柜故障' };
  ctx._ui403Current = { id: 'equipBox', title: '冷柜故障' };
  ctx._ui402Current = { id: 'equipBox', title: '冷柜故障' };
  bar.fire('click', { target: inner });
  expect(ev(ctx, 'ui406Current()').id).toBe('equipBox');
  expect(chips[2].textContent).toBe('《冷柜故障》 · 正看着');
  // 从名单挑门店急事：同步回那三枚钮那边，它们钮上
  // 的话跟着换
  chips[0].click();
  expect(busy1.scrolled).toBeTruthy();
  expect(ev(ctx, 'ui406Current()').id).toBe('opsBox');
  expect(ctx._ui404Current).toEqual({ id: 'opsBox', title: '门店急事' });
  expect(ctx._ui403Current).toEqual({ id: 'opsBox', title: '门店急事' });
  expect(ctx._ui402Current).toEqual({ id: 'opsBox', title: '门店急事' });
  expect(painted).toContain('ui404LastBusyBtn');
  expect(painted).toContain('ui403PrevBusyBtn');
  expect(painted).toContain('ui402NextBusyBtn');
  expect(chips[0].textContent).toBe('《门店急事》 · 正看着');
  expect(chips[2].textContent).toBe('《冷柜故障》');
  // 下一张那枚钮又跳到了供货告急（只变它那边）：这
  // 边跟着认，并把其余几枚也同步成同一张
  ctx._ui402Current = { id: 'supplyBox', title: '供货告急' };
  bar.fire('click', { target: inner });
  expect(ev(ctx, 'ui406Current()').id).toBe('supplyBox');
  expect(ctx._ui404Current.id).toBe('supplyBox');
  expect(ctx._ui403Current.id).toBe('supplyBox');
  expect(chips[1].textContent).toBe('《供货告急》 · 正看着');
  expect(btn.textContent).toBe('本摊有事 3 张 · 收起名单');
});
