/* twin v4.04 界面组：总部卡片跳到本摊有事的最后
 * 一张——钮上写清眼下摆着的卡里尾一张带急事标记
 * 的卡名，点一下滚到它题头处；当前卡与有事的第一
 * 张、下一张、上一张那几枚钮共用同一张（那几枚跳
 * 到的这边跟着认，这边跳到的同步回去），纯显示、
 * 当前卡只记在这一回里不落键、弹层开让开，与全收
 * 全展、「只看有事的卡」、分组收卡、「只看本摊新
 * 卡」、「跳到本摊第一张」、「跳到本摊最后一张」、
 * 「跳到本摊有事的第一张」、「跳到本摊下一张有事
 * 的卡」、「跳到本摊上一张有事的卡」、「回到刚才
 * 看的卡」、紧凑宽松、「标出本摊新卡」不打架；被
 * 收走的卡跳过、没哪张有事时直说不动，急事标记与
 * 「只看有事的卡」同一把尺（没事话不算）；
 * chain404a/chain404b/asset404 新卡照 ui403 的样子
 * 在本文件登记归经营门店那摊、加固置顶（集成组已
 * 登记的不改口）。 */
import { test, expect } from 'vitest';
import { createContext, runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const SRC = fs.readFileSync(path.join(SB, 'ui404.js'), 'utf8');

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
    ui403Classify: id => (id === 'chain403aBox' ? 'ops' : ''),
    ui402Classify: id => (id === 'chain402aBox' ? 'ops' : ''),
    ui401Classify: id => (id === 'orgAlignBox' ? 'people' : ''),
    ui400Classify: id => (id === 'chain400aBox' ? 'ops' : '') };
  createContext(ctx);
  runInContext(SRC, ctx, { filename: 'ui404.js' });
  return { ctx, head, sheetBody, bar, inner, extra, document };
}
const ev = (ctx, code) => runInContext(code, ctx);
test('点钮一下到本摊有事的最后一张，钮上写清卡名，到了成当前卡', () => {
  const { ctx, sheetBody, inner } = load();
  // 安稳的卡与没事话（暂无逾期/待办 0 件/没有投诉）不算急事，
  // 尾巴上安稳的那张也不算最后一张有事的
  const calm = card('moneyBox', '钱账一屏', '账目清爽，暂无逾期，待办 0 件');
  const busy1 = card('opsBox', '门店急事', '有 2 件待处理，先办这个');
  const calm2 = card('lifeBox', '街坊来信', '照常过日子');
  const busy2 = card('supplyBox', '供货告急', '牛肉缺货，赶紧补');
  const busy3 = card('equipBox', '冷柜故障', '冷柜故障待修');
  const tail = card('tailBox', '收尾闲谈', '一切照常，没有投诉');
  [calm, busy1, calm2, busy2, busy3, tail]
    .forEach(c => sheetBody.appendChild(c));
  ev(ctx, 'ui404Mount()');
  const btns = inner.querySelectorAll('#ui404LastBusyBtn');
  expect(btns).toHaveLength(1);
  const btn = btns[0];
  expect(ev(ctx, 'ui404Current()')).toBeNull();
  expect(btn.textContent).toBe('跳到本摊有事的最后一张 · 《冷柜故障》');
  expect(btn.attrs['aria-disabled']).toBe('false');
  expect(btn.attrs['aria-label'])
    .toContain('跳到本摊有事的最后一张《冷柜故障》');
  expect(btn.attrs['aria-label']).toContain('尾一张有事的');
  btn.click();
  expect(busy3.scrolled).toEqual({ block: 'start', behavior: 'smooth' });
  expect(ev(ctx, 'ui404Current()'))
    .toEqual({ id: 'equipBox', title: '冷柜故障' });
  // 它仍是最后一张有事的，钮上照实还写它，读屏说清正看这张
  expect(btn.textContent).toBe('跳到本摊有事的最后一张 · 《冷柜故障》');
  expect(btn.attrs['aria-label']).toContain('你正看的就是这张');
  btn.click(); // 再点还带回它题头处
  expect(ev(ctx, 'ui404GoLastBusy()')).toBe(true);
  expect(calm.scrolled).toBeUndefined();
  expect(busy1.scrolled).toBeUndefined();
  expect(busy2.scrolled).toBeUndefined();
  expect(tail.scrolled).toBeUndefined();
  expect(btn.focused).toBeUndefined(); // 落点留在钮上
  ev(ctx, 'ui404Mount()'); ev(ctx, 'ui404Guard()');
  expect(inner.querySelectorAll('#ui404LastBusyBtn')).toHaveLength(1);
  expect(SRC).not.toMatch(/localStorage|sessionStorage/);
});

test('点开或键盘落进哪张记成当前卡，钮上最后一张照眼下摆着的现算', () => {
  const { ctx, sheetBody, inner } = load();
  const busy1 = card('opsBox', '门店急事', '有待处理');
  const calm = card('lifeBox', '街坊来信', '照常过日子');
  const busy2 = card('supplyBox', '供货告急', '牛肉缺货');
  [busy1, calm, busy2].forEach(c => sheetBody.appendChild(c));
  ev(ctx, 'ui404Mount()');
  const btn = inner.querySelectorAll('#ui404LastBusyBtn')[0];
  expect(btn.textContent).toBe('跳到本摊有事的最后一张 · 《供货告急》');
  // 点开中间那张安稳卡（点卡里的东西也算）：当前卡是它，
  // 钮上最后一张仍是供货告急
  sheetBody.fire('click', { target: calm.children[0] });
  expect(ev(ctx, 'ui404Current()').id).toBe('lifeBox');
  expect(btn.textContent).toBe('跳到本摊有事的最后一张 · 《供货告急》');
  btn.click();
  expect(busy2.scrolled).toBeTruthy();
  expect(busy1.scrolled).toBeUndefined();
  // 键盘落进头一张：当前卡跟着换
  sheetBody.fire('focusin', { target: busy1.children[0] });
  expect(ev(ctx, 'ui404Current()').id).toBe('opsBox');
  // 点分组条不算看卡，当前卡不被抢走
  sheetBody.fire('click', { target: inner });
  expect(ev(ctx, 'ui404Current()').id).toBe('opsBox');
  // 最后一张有事的被换摊收走：钮上换成眼下尾一张有事的
  busy2.style.display = 'none';
  ev(ctx, '_ui404Sync()');
  expect(btn.textContent).toBe('跳到本摊有事的最后一张 · 《门店急事》');
  expect(btn.attrs['aria-label']).toContain('你正看的就是这张');
});

test('本摊只有一张有事时它既是第一张也是最后一张；长卡名截短、读屏听全名', () => {
  const { ctx, sheetBody, inner } = load({ calm: true });
  const long = '这一张卡的题头特别特别长长到钮上摆不下还要再长一点';
  const marked = card('longBox', long, '照常过日子');
  const pill = fakeEl('span'); pill.className = 'pill warn';
  marked.children[0].appendChild(pill); // 卡里带提醒色标
  sheetBody.appendChild(card('calmBox', '安稳卡', '一切照常'));
  sheetBody.appendChild(marked);
  ev(ctx, 'ui404Mount()');
  const btn = inner.querySelectorAll('#ui404LastBusyBtn')[0];
  expect(btn.textContent)
    .toBe('跳到本摊有事的最后一张 · 《' + long.slice(0, 18) + '…》');
  expect(btn.attrs['aria-label']).toContain(long);
  btn.click(); // 少动效时直接滚
  expect(marked.scrolled).toEqual({ block: 'start', behavior: 'auto' });
  expect(btn.textContent)
    .toBe('跳到本摊有事的最后一张 · 《' + long.slice(0, 18) + '…》');
  expect(ev(ctx, 'ui404Current()').id).toBe('longBox');
});

test('被只看有事、分组与只看本摊新卡收走的卡跳过，不硬摆出来', () => {
  const { ctx, sheetBody, inner } = load();
  const shown = card('moneyBox', '钱账一屏', '有一笔欠费未缴');
  const shown2 = card('opsBox', '门店急事', '有待处理');
  const quiet = card('quietBox', '被收走的急事', '有逾期要办');
  quiet.className = 'v390Quiet';
  quiet.setAttribute('aria-hidden', 'true');
  const grouped = card('groupedBox', '别摊的急事', '有投诉要回');
  grouped.style.display = 'none'; // 分组那一摊收起的
  [shown, shown2, quiet, grouped].forEach(c => sheetBody.appendChild(c));
  ev(ctx, 'ui404Mount()');
  const btn = inner.querySelectorAll('#ui404LastBusyBtn')[0];
  // 收走的两张排在后面也不算最后一张，钮上是眼前尾一张有事的
  expect(btn.textContent).toBe('跳到本摊有事的最后一张 · 《门店急事》');
  btn.click();
  expect(shown2.scrolled).toBeTruthy();
  expect(quiet.scrolled).toBeUndefined();
  expect(grouped.scrolled).toBeUndefined();
  expect(quiet.className).toContain('v390Quiet'); // 不替只看有事摆出来
  expect(grouped.style.display).toBe('none'); // 不替分组摆出来
  // 只看本摊新卡开着：眼前只剩它名单里的卡，本版新
  // 卡不在名单里照旧收着，哪怕它有事也不往它身上跳
  const fresh396 = card('chain396bBox', '上一摊新卡', '有故障待修');
  const fresh404 = card('chain404aBox', '本摊新卡', '有逾期要办');
  sheetBody.appendChild(fresh396);
  sheetBody.appendChild(fresh404);
  sheetBody.className = 'ui396OnlyNew';
  ev(ctx, '_ui404Sync()');
  expect(btn.textContent).toBe('跳到本摊有事的最后一张 · 《上一摊新卡》');
  btn.click();
  expect(fresh396.scrolled).toBeTruthy();
  expect(fresh404.scrolled).toBeUndefined();
  expect(sheetBody.className).toContain('ui396OnlyNew'); // 收法照旧
});

test('跳页不碰全收题头、跳首尾与有事第一张、跳下一张上一张、回到刚才金边、标记与空当', () => {
  const { ctx, sheetBody, inner } = load();
  sheetBody.className = 'ui394Compact ui395MarkNew';
  const firstBtn = fakeEl('button'); firstBtn.id = 'ui399FirstBtn';
  firstBtn.textContent = '跳到本摊第一张 · 《刚才看的卡》';
  const lastBtn = fakeEl('button'); lastBtn.id = 'ui398LastBtn';
  lastBtn.textContent = '跳到本摊最后一张 · 《收好的卡》';
  const busyBtn = fakeEl('button'); busyBtn.id = 'ui400BusyBtn';
  busyBtn.textContent = '跳到本摊有事的第一张 · 《收好的卡》';
  const nextBtn = fakeEl('button'); nextBtn.id = 'ui402NextBusyBtn';
  nextBtn.textContent = '跳到本摊下一张有事的卡 · 《收好的卡》';
  const prevBtn = fakeEl('button'); prevBtn.id = 'ui403PrevBusyBtn';
  prevBtn.textContent = '跳到本摊上一张有事的卡 · 《收好的卡》';
  [firstBtn, lastBtn, busyBtn, nextBtn, prevBtn]
    .forEach(b => inner.appendChild(b));
  const here = card('hereBox', '刚才看的卡', '照常过日子');
  here.className = 'ui392Here';
  here.setAttribute('tabindex', '-1');
  const folded = card('foldedBox', '收好的卡', '正文收着，有缺货要补');
  folded.children[0].className = 'miniCard ui391Folded';
  [here, folded].forEach(c => sheetBody.appendChild(c));
  ev(ctx, 'ui404Mount()');
  const btn = inner.querySelectorAll('#ui404LastBusyBtn')[0];
  // 本钮排在上一张那枚钮前面；全收成题头的卡带急
  // 事标记，照样跳到题头处
  expect(inner.children.indexOf(btn))
    .toBeLessThan(inner.children.indexOf(prevBtn));
  expect(btn.textContent).toBe('跳到本摊有事的最后一张 · 《收好的卡》');
  btn.click();
  expect(folded.scrolled).toBeTruthy();
  expect(here.scrolled).toBeUndefined();
  expect(folded.children[0].className).toContain('ui391Folded'); // 不替全收展开
  expect(here.className).toContain('ui392Here'); // 金边不碰
  expect(here.attrs.tabindex).toBe('-1');
  expect(firstBtn.textContent).toBe('跳到本摊第一张 · 《刚才看的卡》');
  expect(lastBtn.textContent).toBe('跳到本摊最后一张 · 《收好的卡》');
  expect(busyBtn.textContent).toBe('跳到本摊有事的第一张 · 《收好的卡》');
  expect(nextBtn.textContent).toBe('跳到本摊下一张有事的卡 · 《收好的卡》');
  expect(prevBtn.textContent).toBe('跳到本摊上一张有事的卡 · 《收好的卡》');
  expect(sheetBody.className).toContain('ui394Compact'); // 空当照旧
  expect(sheetBody.className).toContain('ui395MarkNew'); // 标记照旧
});

test('没哪张有事时直说、点了不动；摆上有事的卡后一拍对齐，没分组条不摆钮', () => {
  const { ctx, sheetBody, bar, inner } = load();
  const calm = card('moneyBox', '钱账一屏', '账目清爽，没有投诉');
  sheetBody.appendChild(calm);
  ev(ctx, 'ui404Mount()');
  const btn = inner.querySelectorAll('#ui404LastBusyBtn')[0];
  expect(btn.textContent).toBe('本摊眼下没哪张有事');
  expect(btn.attrs['aria-disabled']).toBe('true');
  expect(ev(ctx, 'ui404GoLastBusy()')).toBe(false);
  btn.click(); // 点了也不动、不报错
  expect(calm.scrolled).toBeUndefined();
  expect(ev(ctx, 'ui404Current()')).toBeNull();
  const busy = card('opsBox', '门店急事', '冷柜故障，赶紧修');
  sheetBody.appendChild(busy);
  ev(ctx, 'ui404Guard()');
  expect(btn.textContent).toBe('跳到本摊有事的最后一张 · 《门店急事》');
  expect(btn.attrs['aria-disabled']).toBe('false');
  // 没分组条的页不摆这钮
  sheetBody.children.splice(sheetBody.children.indexOf(bar), 1);
  expect(ev(ctx, '_ui404EnsureBtn()')).toBe(false);
});

test('弹层开着先让开：不添钮不记卡不滚页，关了再摆', () => {
  const { ctx, sheetBody, inner, extra } = load();
  const busy = card('moneyBox', '钱账一屏', '有一笔欠费未缴');
  sheetBody.appendChild(busy);
  inner.children.length = 0; // 自执行时摆的钮先拿掉
  const dlg = fakeEl('div'); dlg.className = 'modal';
  dlg.textContent = '确认一下'; dlg.offsetHeight = 200;
  dlg.offsetWidth = 320; extra.appendChild(dlg);
  expect(ev(ctx, '_ui404DialogOpen()')).toBe(true);
  expect(ev(ctx, '_ui404Sync()')).toBe(0);
  expect(inner.querySelectorAll('#ui404LastBusyBtn')).toHaveLength(0);
  expect(ev(ctx, 'ui404GoLastBusy()')).toBe(false); // 页也不滚
  expect(busy.scrolled).toBeUndefined();
  sheetBody.fire('click', { target: busy.children[0] });
  expect(ev(ctx, 'ui404Current()')).toBeNull(); // 当前卡也不记
  dlg.style.display = 'none';
  expect(ev(ctx, '_ui404Sync()')).toBe(1);
  const btns = inner.querySelectorAll('#ui404LastBusyBtn');
  expect(btns).toHaveLength(1);
  btns[0].click();
  expect(busy.scrolled).toBeTruthy();
});

test('chain404a/chain404b/asset404 逐张登记归摊置顶，已登记的不改口', () => {
  const { ctx, sheetBody } = load();
  const a = card('chain404aBox', '新的一条', '正文');
  const b = card('chain404bBox', '又一条', '正文');
  const asset = card('asset404Box', '物件总册', '正文');
  b.style.order = '-3'; // 卡自己排了先后的不抢
  // 同步登记：卡还没摆上页，册子里已经记好，首访数
  // 张数就认得，不等巡检补登记
  expect(ctx._hqsplit370Known.chain404a).toBe('ops');
  expect(ctx._hqsplit370Known.asset404).toBe('ops');
  // 模拟登记这一拍才补上：删掉两条，挂载时应重登记
  // 并把分组条按钮上的张数原地对齐
  delete ctx._hqsplit370Known.chain404a;
  delete ctx._hqsplit370Known.asset404;
  const refreshArgs = [];
  ctx.hqsplit370RefreshCounts = root => { refreshArgs.push(root); };
  ctx._hqsplit370Known.chain404b = 'people'; // 集成组先登记好的
  const old = card('moneyBox', '钱账一屏', '账目清爽');
  [old, a, b, asset].forEach(c => sheetBody.appendChild(c));
  ev(ctx, 'ui404Mount()');
  expect(refreshArgs).toContain(sheetBody); // 登记后重绘张数
  // 真挪位到分组条后（光写先后序挪不动），顺序照
  // a、asset；自己排了先后的 b 与旧卡不抢位
  expect(sheetBody.children.map(c => c.id)).toEqual(
    ['hqsplit370Bar', 'chain404aBox', 'asset404Box',
     'moneyBox', 'chain404bBox']);
  // 内层 CardBox 不登记、不挪位、不算一张
  expect(Object.keys(ctx._hqsplit370Known)
    .some(k => /card$/.test(k))).toBe(false);
  expect(ev(ctx, "ui404Classify('chain404aCardBox')")).toBe('');
  const innerBox = a.querySelectorAll('#chain404aCardBox')[0];
  expect(innerBox.style.order).toBeUndefined();
  expect(innerBox.dataset.ui404Top).toBeUndefined();
  expect(ctx._hqsplit370Known.chain404a).toBe('ops');
  expect(ctx._hqsplit370Known.chain404b).toBe('people'); // 不改口
  expect(ctx._hqsplit370Known.asset404).toBe('ops');
  expect(a.style.order).toBe('-34');
  expect(b.style.order).toBe('-3');
  expect(asset.style.order).toBe('-34');
  expect(ev(ctx, "ui404Classify('chain404aBox')")).toBe('ops');
  expect(ev(ctx, "ui404Classify('chain404bBox')")).toBe('people');
  expect(ev(ctx, "ui404Classify('asset404Box')")).toBe('ops');
  // 旧登记照旧认：ui403 的 chain403a、ui402 的
  // chain402a、ui401 的 orgAlign、ui400 的 chain400a
  expect(ev(ctx, "ui404Classify('chain403aBox')")).toBe('ops');
  expect(ev(ctx, "ui404Classify('chain402aBox')")).toBe('ops');
  expect(ev(ctx, "ui404Classify('orgAlignBox')")).toBe('people');
  expect(ev(ctx, "ui404Classify('chain400aBox')")).toBe('ops');
  ev(ctx, 'ui404Guard()'); // 再同步不重复登记、不改先后
  expect(sheetBody.children.map(c => c.id)).toEqual(
    ['hqsplit370Bar', 'chain404aBox', 'asset404Box',
     'moneyBox', 'chain404bBox']);
  expect(a.style.order).toBe('-34');
  expect(ctx._hqsplit370Known.chain404a).toBe('ops');
});

test('钮常摆在上一张那枚钮前面不进折叠行；钮不矮、长话折行，界面话不带实现说法', () => {
  const { ctx, sheetBody, inner } = load();
  const prevBtn = fakeEl('button'); prevBtn.id = 'ui403PrevBusyBtn';
  prevBtn.textContent = '跳到本摊上一张有事的卡 · 《钱账一屏》';
  const nextBtn = fakeEl('button'); nextBtn.id = 'ui402NextBusyBtn';
  nextBtn.textContent = '跳到本摊下一张有事的卡 · 《钱账一屏》';
  const toolsBtn = fakeEl('button'); toolsBtn.id = 'ui401ToolsBtn';
  toolsBtn.textContent = '更多工具';
  const toolRow = fakeEl('div'); toolRow.id = 'ui401ToolRow';
  inner.appendChild(prevBtn);
  inner.appendChild(nextBtn);
  inner.appendChild(toolsBtn); inner.appendChild(toolRow);
  sheetBody.appendChild(card('moneyBox', '钱账一屏', '有一笔欠费未缴'));
  ev(ctx, 'ui404Mount()');
  const btn = inner.querySelectorAll('#ui404LastBusyBtn')[0];
  expect(btn.parentNode).toBe(inner); // 常摆着，不进折叠行
  expect(inner.children.indexOf(btn))
    .toBeLessThan(inner.children.indexOf(prevBtn));
  expect(inner.children.indexOf(btn))
    .toBeLessThan(inner.children.indexOf(toolsBtn));
  const css = ev(ctx, 'UI404_CSS');
  for (const s of ['#ui404LastBusyBtn{flex:0 1 auto;min-width:44px;',
    'min-height:44px', 'white-space:normal;overflow-wrap:anywhere',
    '#hqsplit370Bar>div{flex-wrap:wrap',
    '[id^="chain404"][id$="Box"]:not([id$="CardBox"])', '[id^="asset404"][id$="Box"]:not([id$="CardBox"])',
    '[id^="chain404"][id$="Box"]:not([id$="CardBox"]):empty']) {
    expect(css, s).toContain(s);
  }
  const btnCss = css.split('\n')
    .filter(l => l.includes('#ui404LastBusyBtn')).join('\n');
  expect(btnCss).not.toMatch(/display:none|visibility:hidden/);
  expect(SRC.split('\n')[0]).toBe(
    '/* ================= 总部界面改进（sandbox/ui404.js）v4.04 =================');
  expect(SRC).toContain('总部界面改进结束 v4.04');
  expect(SRC).toContain('拼版排在 ui403.js 之后');
  // 新卡归摊登记需求在注释里写清，集成组照此核对
  expect(SRC).toContain('新卡归摊登记需求');
  expect(SRC).toContain('chain404aBox / chain404bBox');
  const visible = SRC.match(
    /'[^']*(跳到本摊有事的最后一张|本摊眼下没哪张有事)[^']*'/g)
    .join(' ');
  expect(visible).not.toMatch(/引擎|模型|状态机|LLM|工作台|口径|密度/);
});

test('init 与 mount 同一入口；借只看有事那把尺认急事，分组条重摆后点别钮也能对齐', () => {
  const { ctx, sheetBody, bar, inner } = load();
  sheetBody.appendChild(card('moneyBox', '钱账一屏', '有一笔欠费未缴'));
  sheetBody.appendChild(card('lifeBox', '街坊生活', '照常过日子'));
  expect(ev(ctx, 'ui404Init()')).toBe(true);
  expect(ev(ctx, 'ui404Mount()')).toBe(true);
  expect(inner.querySelectorAll('#ui404LastBusyBtn')).toHaveLength(1);
  const btn = inner.querySelectorAll('#ui404LastBusyBtn')[0];
  expect(btn.textContent).toBe('跳到本摊有事的最后一张 · 《钱账一屏》');
  // 「只看有事的卡」那把尺在场就借它认，几枚钮说的
  // 有事是一回事：它说街坊生活有事，最后一张就是它
  ctx.v390CardBusy = c => c.id === 'lifeBox';
  ev(ctx, '_ui404Sync()');
  expect(btn.textContent).toBe('跳到本摊有事的最后一张 · 《街坊生活》');
  delete ctx.v390CardBusy;
  // 分组条那一行被重摆、这枚钮没了：点条上别的钮，
  // 等一拍对齐，话跟着最后一张有事的走
  inner.children.length = 0;
  bar.fire('click', { target: inner });
  const btns = inner.querySelectorAll('#ui404LastBusyBtn');
  expect(btns).toHaveLength(1);
  expect(btns[0].textContent).toBe('跳到本摊有事的最后一张 · 《钱账一屏》');
});

test('与第一张、下一张、上一张共用当前卡：它们跳到的这边认，这边跳到的同步回去', () => {
  const { ctx, sheetBody, bar, inner } = load();
  const head = card('moneyBox', '钱账一屏', '账目清爽');
  const busy1 = card('opsBox', '门店急事', '有待处理');
  const busy2 = card('supplyBox', '供货告急', '牛肉缺货');
  const busy3 = card('equipBox', '冷柜故障', '冷柜故障待修');
  [head, busy1, busy2, busy3].forEach(c => sheetBody.appendChild(c));
  const busyFirstBtn = fakeEl('button'); busyFirstBtn.id = 'ui400BusyBtn';
  busyFirstBtn.textContent = '跳到本摊有事的第一张 · 《门店急事》';
  const firstBtn = fakeEl('button'); firstBtn.id = 'ui399FirstBtn';
  firstBtn.textContent = '跳到本摊第一张 · 《钱账一屏》';
  const prevBtn = fakeEl('button'); prevBtn.id = 'ui403PrevBusyBtn';
  prevBtn.textContent = '跳到本摊上一张有事的卡 · 《门店急事》';
  const nextBtn = fakeEl('button'); nextBtn.id = 'ui402NextBusyBtn';
  nextBtn.textContent = '跳到本摊下一张有事的卡 · 《冷柜故障》';
  [busyFirstBtn, firstBtn, prevBtn, nextBtn]
    .forEach(b => inner.appendChild(b));
  // 上一张、下一张那边记着当前卡的样子
  const painted = [];
  ctx._ui403Current = null;
  ctx._ui402Current = null;
  ctx.ui403Current = () => (ctx._ui403Current
    ? { id: ctx._ui403Current.id, title: ctx._ui403Current.title }
    : null);
  ctx.ui402Current = () => (ctx._ui402Current
    ? { id: ctx._ui402Current.id, title: ctx._ui402Current.title }
    : null);
  ctx._ui403PaintBtn = b => { painted.push(b.id); };
  ctx._ui402PaintBtn = b => { painted.push(b.id); };
  ev(ctx, 'ui404Mount()');
  const btn = inner.querySelectorAll('#ui404LastBusyBtn')[0];
  expect(btn.textContent).toBe('跳到本摊有事的最后一张 · 《冷柜故障》');
  expect(ev(ctx, 'ui404Current()')).toBeNull();
  // 上一张那枚钮跳到了供货告急（它会把下一张那边一并
  // 同步）：点条上一拍对齐，这边跟着认同一张当前卡
  ctx._ui403Current = { id: 'supplyBox', title: '供货告急' };
  ctx._ui402Current = { id: 'supplyBox', title: '供货告急' };
  bar.fire('click', { target: inner });
  expect(ev(ctx, 'ui404Current()').id).toBe('supplyBox');
  expect(btn.textContent).toBe('跳到本摊有事的最后一张 · 《冷柜故障》');
  // 这边跳到最后一张：同步回上一张、下一张那边，
  // 它们钮上的话跟着换
  btn.click();
  expect(busy3.scrolled).toBeTruthy();
  expect(ev(ctx, 'ui404Current()').id).toBe('equipBox');
  expect(ctx._ui403Current).toEqual({ id: 'equipBox', title: '冷柜故障' });
  expect(ctx._ui402Current).toEqual({ id: 'equipBox', title: '冷柜故障' });
  expect(painted).toContain('ui403PrevBusyBtn');
  expect(painted).toContain('ui402NextBusyBtn');
  // 下一张那枚钮又跳到了门店急事（只变它那边）：这边
  // 跟着认，并把上一张那边也同步成同一张
  ctx._ui402Current = { id: 'opsBox', title: '门店急事' };
  bar.fire('click', { target: inner });
  expect(ev(ctx, 'ui404Current()').id).toBe('opsBox');
  expect(ctx._ui403Current).toEqual({ id: 'opsBox', title: '门店急事' });
  // 点开供货告急后点有事的第一张那枚钮：它跳到的门店
  // 急事成共用的当前卡，同步给上一张、下一张
  sheetBody.fire('click', { target: busy2.children[0] });
  expect(ev(ctx, 'ui404Current()').id).toBe('supplyBox');
  busyFirstBtn.click();
  expect(ev(ctx, 'ui404Current()').id).toBe('opsBox');
  expect(ctx._ui403Current.id).toBe('opsBox');
  expect(ctx._ui402Current.id).toBe('opsBox');
  expect(busyFirstBtn.textContent)
    .toBe('跳到本摊有事的第一张 · 《门店急事》'); // 它的话不碰
  // 点本摊第一张那枚钮：它跳到的钱账一屏成当前卡
  firstBtn.click();
  expect(ev(ctx, 'ui404Current()').id).toBe('moneyBox');
  expect(ctx._ui403Current.id).toBe('moneyBox');
  expect(ctx._ui402Current.id).toBe('moneyBox');
  expect(firstBtn.textContent).toBe('跳到本摊第一张 · 《钱账一屏》');
  // 当前卡换来换去，钮上最后一张始终照实写冷柜故障
  expect(btn.textContent).toBe('跳到本摊有事的最后一张 · 《冷柜故障》');
});
