/* twin v3.76 · 总部分组第五步（常看与最近/常用置顶）+
 * 零重叠旧残留横向溢出加固 + 地图街道纵深（cityreal.js） */
import { test, expect } from 'vitest';
import { createContext, runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const HQ_SRC = fs.readFileSync(path.join(SB, 'hqsplit376.js'), 'utf8');
const HQ375_SRC = fs.readFileSync(path.join(SB, 'hqsplit375.js'), 'utf8');
const UI_SRC = fs.readFileSync(path.join(SB, 'ui-deep-v376.js'), 'utf8');
const CITY_SRC = fs.readFileSync(
  path.join(SB, '..', '..', 'twin-repo', 'cityreal.js'), 'utf8');

function fakeEl(tag) {
  const el = { tagName: (tag || 'div').toUpperCase(), id: '', className: '',
    textContent: '', value: '', children: [], style: {}, attrs: {},
    listeners: {}, parentNode: null, dataset: {}, scrolled: 0,
    appendChild(c) { c.parentNode = el; el.children.push(c); return c; },
    removeChild(c) {
      const i = el.children.indexOf(c);
      if (i >= 0) el.children.splice(i, 1);
      c.parentNode = null; return c;
    },
    setAttribute(k, v) { el.attrs[k] = v; },
    getAttribute(k) { return k in el.attrs ? el.attrs[k] : null; },
    addEventListener(t, fn) { (el.listeners[t] = el.listeners[t] || []).push(fn); },
    fire(t, ev) { (el.listeners[t] || []).slice().forEach(fn => fn(ev || {})); },
    scrollIntoView() { el.scrolled += 1; },
    querySelector(sel) {
      const walk = node => {
        for (const c of node.children) {
          if (sel[0] === '#' && c.id === sel.slice(1)) return c;
          const hit = walk(c); if (hit) return hit;
        }
        return null;
      };
      if (sel.includes('aria-pressed')) {
        return el.children.find(c =>
          c.getAttribute('data-hqsplit370-group') &&
          c.getAttribute('aria-pressed') === 'true') || null;
      }
      return walk(el);
    },
    querySelectorAll(sel) {
      if (sel.includes('data-hqsplit370-group')) {
        return el.children.filter(c => c.getAttribute('data-hqsplit370-group'));
      }
      return [];
    } };
  Object.defineProperty(el, 'firstChild', { get: () => el.children[0] || null });
  return el;
}
function card(id, title, text, display) {
  const c = fakeEl('div');
  c.id = id; c.dataset.title = title; c.textContent = text;
  if (display) c.style.display = display;
  c.querySelector = sel => sel === 'h4' ? { textContent: title } : null;
  const inner = fakeEl('button'); inner.textContent = '去看看';
  c.appendChild(inner); c.inner = inner;
  return c;
}
function fakeHq() {
  const root = fakeEl('div');
  const bar = fakeEl('div'); bar.id = 'hqsplit370Bar';
  const btns = {};
  for (const g of ['all', 'ops', 'fin', 'reg']) {
    const b = fakeEl('button');
    b.setAttribute('data-hqsplit370-group', g);
    b.setAttribute('aria-pressed', g === 'all' ? 'true' : 'false');
    b.textContent = g; bar.appendChild(b); btns[g] = b;
  }
  const tax = card('tax363Box', '税务申报', '税务申报\n待处理 3 项申报');
  const supply = card('supply356Box', '采购库存', '采购库存\n库存充足');
  const member = card('member375Box', '会员回访', '会员回访\n老客回来了');
  const reg = card('reg364Box', '市场监管', '市场监管\n配合事项', 'none');
  const empty = fakeEl('div'); empty.id = 'ghost376Box';
  [bar, tax, supply, member, reg, empty].forEach(c => root.appendChild(c));
  return { root, bar, btns, tax, supply, member, reg };
}
function load(hq, with375) {
  const head = fakeEl('head'), timers = [];
  const document = { head, createElement: t => fakeEl(t),
    getElementById: id => {
      if (hq && id === 'hqsplit370Bar') return hq.bar;
      return head.children.find(c => c.id === id) || null;
    },
    querySelector: () => null };
  const ctx = { console, document,
    setInterval: (fn, ms) => { timers.push([fn, ms]); return timers.length; },
    setTimeout: () => 1 };
  ctx.window = ctx; createContext(ctx);
  if (with375) runInContext(HQ375_SRC, ctx, { filename: 'hqsplit375.js' });
  runInContext(HQ_SRC, ctx, { filename: 'hqsplit376.js' });
  runInContext(UI_SRC, ctx, { filename: 'ui-deep-v376.js' });
  return { ctx, head, timers, document };
}
const ev = (g, code) => runInContext(code, g.ctx);
const J = (g, code) => JSON.parse(JSON.stringify(ev(g, code)));
const rowOf = hq => hq.bar.children.find(c => c.id === 'hqsplit376Row');
const chipsOf = hq => {
  const chips = rowOf(hq).children.find(c => c.id === 'hqsplit376Chips');
  return chips.children.map(w => ({
    chip: w.children[0], pin: w.children[1],
    id: w.children[0].getAttribute('data-hqsplit376-card'),
    text: w.children[0].textContent,
    pinned: w.children[0].getAttribute('data-pinned') === '1',
  }));
};
const statusOf = hq =>
  rowOf(hq).children.find(c => c.id === 'hqsplit376Status').textContent;

test('首行标记、自执行幂等、显式挂载同口、巡检各一个、样式被摘能补回', () => {
  expect(HQ_SRC.split('\n')[0]).toBe(
    '/* ================= 总部分组查看第五步（sandbox/hqsplit376.js）v3.76 =================');
  expect(UI_SRC.split('\n')[0]).toBe(
    '/* ================= 零重叠旧残留横向溢出加固 v3.76（sandbox/ui-deep-v376.js） =================');
  expect(HQ_SRC).toContain('排在 hqsplit375.js 之后');
  expect(UI_SRC).toContain('排在 ui-deep-v375.js 之后');
  const g = load(null);
  expect(g.head.children.filter(c => c.id === 'hqsplit376-style').length).toBe(1);
  expect(g.head.children.filter(c => c.id === 'v376-style').length).toBe(1);
  expect(ev(g, 'hqsplit376Mount()')).toBe(true);
  expect(ev(g, 'ui376Mount()')).toBe(true);
  expect(g.head.children.length).toBe(2);
  expect(g.timers.length).toBe(2);
  expect(g.timers.every(t => t[1] === 1500)).toBe(true);
  g.head.removeChild(g.head.children.find(c => c.id === 'v376-style'));
  expect(ev(g, 'v376Guard()')).toBe(true);
  expect(g.head.children.filter(c => c.id === 'v376-style').length).toBe(1);
});

test('最近看过：新看排最前、同卡不重复、最多六张、没卡号不记', () => {
  const g = load(null);
  let list = J(g, "hqsplit376Touch([], 'aBox', '甲卡')");
  list = J(g, `hqsplit376Touch(${JSON.stringify(list)}, 'bBox', '乙卡')`);
  list = J(g, `hqsplit376Touch(${JSON.stringify(list)}, 'aBox', '甲卡')`);
  expect(list.map(x => x.id)).toEqual(['aBox', 'bBox']);
  for (let i = 0; i < 8; i++) {
    list = J(g, `hqsplit376Touch(${JSON.stringify(list)}, 'c${i}Box', '卡${i}')`);
  }
  expect(list.length).toBe(6);
  expect(list[0].id).toBe('c7Box');
  expect(J(g, "hqsplit376Touch([], '', '没号')")).toEqual([]);
  const before = [{ id: 'xBox', title: '旧名' }];
  const after = J(g, `hqsplit376Touch(${JSON.stringify(before)}, 'yBox', '新卡')`);
  expect(before.length).toBe(1); /* 不改传进来的那份 */
  expect(after.map(x => x.id)).toEqual(['yBox', 'xBox']);
});

test('置顶开关：置顶排最前、再点取消、满八张不硬挤', () => {
  const g = load(null);
  let r = J(g, "hqsplit376TogglePin([], 'aBox')");
  expect(r).toEqual({ pins: ['aBox'], pinned: true, full: false });
  r = J(g, `hqsplit376TogglePin(${JSON.stringify(r.pins)}, 'bBox')`);
  expect(r.pins).toEqual(['bBox', 'aBox']);
  r = J(g, `hqsplit376TogglePin(${JSON.stringify(r.pins)}, 'aBox')`);
  expect(r).toEqual({ pins: ['bBox'], pinned: false, full: false });
  const full = ['1', '2', '3', '4', '5', '6', '7', '8'];
  r = J(g, `hqsplit376TogglePin(${JSON.stringify(full)}, '9Box')`);
  expect(r.full).toBe(true);
  expect(r.pins).toEqual(full);
});

test('摆卡名：置顶在前、只摆在场的、卡名以在场为准', () => {
  const g = load(null);
  const recent = [{ id: 'supply356Box', title: '旧库存名' },
    { id: 'goneBox', title: '不在了' }, { id: 'tax363Box', title: '税务申报' }];
  const titles = { supply356Box: '采购库存', tax363Box: '税务申报',
    member375Box: '会员回访' };
  const items = J(g, `hqsplit376DisplayItems(${JSON.stringify(recent)}, ` +
    `['member375Box', 'goneBox'], ${JSON.stringify(titles)})`);
  expect(items).toEqual([
    { id: 'member375Box', title: '会员回访', pinned: true },
    { id: 'supply356Box', title: '采购库存', pinned: false },
    { id: 'tax363Box', title: '税务申报', pinned: false }]);
  expect(ev(g, 'hqsplit376StatusText([], 0, "")')).toContain('点开哪张卡');
  expect(ev(g, 'hqsplit376StatusText([{id:"a"}], 1, "")'))
    .toContain('置顶 1 张');
});

test('点卡记最近、点卡名跳回、置顶金边排最前、取消还回去', () => {
  const hq = fakeHq();
  load(hq);
  expect(rowOf(hq)).toBeTruthy();
  expect(hq.root.children.length).toBe(6); /* 不另占一张卡的位置 */
  expect(chipsOf(hq)).toEqual([]);
  expect(statusOf(hq)).toContain('点开哪张卡');
  hq.root.fire('click', { target: hq.tax.inner });
  hq.root.fire('click', { target: hq.supply.inner });
  expect(chipsOf(hq).map(c => c.id)).toEqual(['supply356Box', 'tax363Box']);
  const taxChip = chipsOf(hq).find(c => c.id === 'tax363Box');
  taxChip.chip.fire('click');
  expect(hq.tax.scrolled).toBe(1);
  expect(hq.tax.className).toContain('hqsplit376Flash');
  expect(chipsOf(hq)[0].id).toBe('tax363Box'); /* 跳过去也算刚看过 */
  const supplyChip = chipsOf(hq).find(c => c.id === 'supply356Box');
  supplyChip.pin.fire('click');
  expect(hq.supply.className).toContain('hqsplit376Pinned');
  expect(hq.supply.style.order).toBe('-20');
  expect(hq.supply.style.display).toBeUndefined(); /* 不碰收起样子 */
  expect(chipsOf(hq)[0]).toMatchObject({ id: 'supply356Box', pinned: true });
  expect(chipsOf(hq)[0].pin.textContent).toBe('取消置顶');
  expect(chipsOf(hq)[0].pin.getAttribute('aria-pressed')).toBe('true');
  expect(statusOf(hq)).toContain('置顶 1 张');
  chipsOf(hq)[0].pin.fire('click');
  expect(hq.supply.className).not.toContain('hqsplit376Pinned');
  expect(hq.supply.style.order).toBe('');
});

test('卡在别的摊收着不硬摆：点卡名说清先点全部；清空最近不动置顶', () => {
  const hq = fakeHq();
  const g = load(hq);
  ev(g, "hqsplit376Note('reg364Box', '市场监管')");
  ev(g, "hqsplit376Note('tax363Box', '税务申报')");
  chipsOf(hq).find(c => c.id === 'tax363Box').pin.fire('click');
  const regChip = chipsOf(hq).find(c => c.id === 'reg364Box');
  regChip.chip.fire('click');
  expect(hq.reg.scrolled).toBe(0);
  expect(hq.reg.style.display).toBe('none'); /* 不跟分组打架 */
  expect(statusOf(hq)).toContain('先点上面「全部」');
  const clearBtn = rowOf(hq).children.find(c => c.id === 'hqsplit376Clear');
  clearBtn.fire('click');
  /* 最近清掉，置顶的税务卡名还在、税务卡金边还在 */
  expect(chipsOf(hq).map(c => c.id)).toEqual(['tax363Box']);
  expect(hq.tax.className).toContain('hqsplit376Pinned');
  expect(clearBtn.style.display).toBe('none');
});

test('与找卡行同页共存：找卡收卡不冲掉常看行，置顶不碰收起', () => {
  const hq = fakeHq();
  load(hq, true);
  const tools = hq.bar.children.find(c => c.id === 'hqsplit375Tools');
  expect(tools).toBeTruthy();
  expect(rowOf(hq)).toBeTruthy();
  /* 常看行排在找卡行下面 */
  expect(hq.bar.children.indexOf(rowOf(hq)))
    .toBeGreaterThan(hq.bar.children.indexOf(tools));
  hq.root.fire('click', { target: hq.supply.inner });
  chipsOf(hq)[0].pin.fire('click');
  const input = tools.children.find(c => c.id === 'hqsplit375Q');
  input.value = '税务'; input.fire('input');
  expect(hq.supply.style.display).toBe('none'); /* 找卡照常收卡 */
  expect(hq.supply.className).toContain('hqsplit376Pinned');
  expect(rowOf(hq)).toBeTruthy();
  expect(chipsOf(hq)[0].id).toBe('supply356Box');
  const clearBtn = tools.children.find(c => c.id === 'hqsplit375Clear');
  clearBtn.fire('click');
  expect(hq.supply.style.display).toBe(''); /* 都摆回来照常 */
  expect(hq.supply.style.order).toBe('-20'); /* 置顶先后还在 */
});

test('换一张总部页：常看记号接着用并对新页卡重新摆，认不出条不动卡', () => {
  const hq = fakeHq();
  const g = load(hq);
  hq.root.fire('click', { target: hq.tax.inner });
  chipsOf(hq)[0].pin.fire('click');
  const hq2 = fakeHq();
  g.document.getElementById = id => id === 'hqsplit370Bar' ? hq2.bar :
    (g.head.children.find(c => c.id === id) || null);
  expect(ev(g, 'hqsplit376Guard()')).toBe(false); /* 样式在，只补行 */
  expect(chipsOf(hq2).map(c => c.id)).toEqual(['tax363Box']);
  expect(hq2.tax.className).toContain('hqsplit376Pinned');
  expect(hq2.supply.style.display).not.toBe('none');
  const bare = load(null);
  expect(ev(bare, 'hqsplit376Guard()')).toBe(false);
});

test('加固：空带不占位、常看行钳制、长数字断行、焦点金边收内侧', () => {
  const g = load(null);
  const css = ev(g, 'V376_CSS');
  for (const frag of [
    '#sheetTabs:empty,#ticker:empty{display:none!important',
    '#sheetBody .miniCard:empty,#bottom .bcard:empty',
    '#sheetBody [id$="376Box"]:empty{display:none!important',
    '#hqsplit376Row{flex:1 1 100%;max-width:100%;min-width:0',
    '.hqsplit376Chip,.hqsplit376PinBtn,.hqsplit376ClearBtn{' +
      'min-height:44px;min-width:44px;max-width:100%',
    '#sheetBody>*{scroll-margin-top:12px',
    'font-variant-numeric:tabular-nums',
    '#sheetBody summary,#cityPanel summary{min-height:44px',
    '#sheetBody canvas,#cityPanel canvas,#bottom canvas{max-width:100%',
    'outline-offset:-2px}',
    '#sheetBody [id$="376Box"] table{display:block;max-width:100%;' +
      'overflow-x:auto',
    '#sheetBody [id$="376Box"] button{min-height:44px',
    'overflow-x:clip',
    '[role="dialog"]{max-width:calc(100dvw - 32px)',
  ]) expect(css).toContain(frag);
  expect(css).not.toContain('width:100vw');
  expect(css).not.toContain('transform:scale');
  expect(css).not.toContain('white-space:nowrap');
  const hqCss = ev(g, 'V376HQ_CSS');
  expect(hqCss).toContain('#hqsplit376Row{flex:1 1 100%');
  expect(hqCss).toContain('min-height:44px');
  expect(hqCss).toContain('flex-wrap:wrap');
  expect(hqCss).toContain('.hqsplit376Pinned{outline:2px solid');
});

test('1280 / 1440 / 1920 三档逐档钳制，大屏抽屉封顶不拉满', () => {
  const g = load(null);
  const css = ev(g, 'V376_CSS');
  expect(css).toContain('@media (min-width:961px) and (max-width:1280px)');
  expect(css).toContain('@media (min-width:1281px) and (max-width:1440px)');
  expect(css).toContain('@media (min-width:1441px) and (max-width:1920px)');
  expect(css).toContain('@media (min-width:1921px)');
  expect(css.split('grid-template-columns:minmax(0,1.35fr)').length - 1)
    .toBe(4);
  expect(css).toContain('#sheet{max-width:calc(100dvw - 24px)');
  expect(css).toContain('#sheet{max-width:min(1120px,calc(100dvw - 40px))');
  expect(css).toContain('#sheet{max-width:min(1120px,calc(100dvw - 48px))');
  expect(css).toContain('#sheet{max-width:min(1200px,calc(100dvw - 64px))');
});

test('地图街道纵深：招牌按用途分色、铺装分缝、双车道线，高度封顶不破', () => {
  const start = CITY_SRC.indexOf('const HEXC =');
  const end = CITY_SRC.indexOf('const PAL_NIGHT =');
  expect(start).toBeGreaterThan(0);
  expect(end).toBeGreaterThan(start);
  const lerpC = (a, b, t) => {
    const pa = [1, 3, 5].map(i => parseInt(a.substr(i, 2), 16));
    const pb = [1, 3, 5].map(i => parseInt(b.substr(i, 2), 16));
    return '#' + pa.map((v, i) => Math.round(v + (pb[i] - v) * t)
      .toString(16).padStart(2, '0')).join('');
  };
  const ctx = createContext({ lerpC, shadeOf: hex => hex });
  runInContext(CITY_SRC.slice(start, end) +
    '\n;globalThis.__x = { HEXAG, signToneExpr, SIDEWALK_DASH, LANE_GAP };', ctx);
  const X = ctx.__x;
  const evalExpr = (e, zoom, props) => {
    if (typeof e === 'number' || typeof e === 'string') return e;
    const op = e[0];
    if (op === 'get') return props[e[1]] ?? null;
    if (op === 'id') return props.id ?? null;
    if (op === 'coalesce') {
      for (let i = 1; i < e.length; i++) {
        const v = evalExpr(e[i], zoom, props);
        if (v != null) return v;
      }
      return null;
    }
    if (op === 'match') {
      const v = evalExpr(e[1], zoom, props);
      for (let i = 2; i + 1 < e.length; i += 2) {
        const label = e[i];
        const hit = Array.isArray(label) ? label.includes(v) : label === v;
        if (hit) return evalExpr(e[i + 1], zoom, props);
      }
      return evalExpr(e[e.length - 1], zoom, props);
    }
    if (op === 'interpolate') {
      const stops = e.slice(3);
      if (zoom <= stops[0]) return evalExpr(stops[1], zoom, props);
      for (let i = 0; i + 3 < stops.length; i += 2) {
        if (zoom <= stops[i + 2]) {
          const t = (zoom - stops[i]) / (stops[i + 2] - stops[i]);
          return evalExpr(stops[i + 1], zoom, props) +
            (evalExpr(stops[i + 3], zoom, props) -
             evalExpr(stops[i + 1], zoom, props)) * t;
        }
      }
      return evalExpr(stops[stops.length - 1], zoom, props);
    }
    const vals = e.slice(1).map(v => evalExpr(v, zoom, props));
    if (op === 'min') return Math.min(...vals);
    if (op === 'max') return Math.max(...vals);
    if (op === '+') return vals.reduce((a, b) => a + b, 0);
    if (op === '-') return vals[0] - vals[1];
    if (op === '*') return vals.reduce((a, b) => a * b, 1);
    if (op === '%') return vals[0] % vals[1];
    throw new Error('unsupported op ' + op);
  };
  const tones = ['commercial', 'retail', 'hotel', 'office', null]
    .map(kd => evalExpr(X.signToneExpr(), 15.15, { kind_detail: kd, id: 0 }));
  expect(new Set(tones).size).toBe(5); /* 五类招牌色互不相同 */
  expect(X.SIDEWALK_DASH).toEqual([7, 0.4]);
  const gap15 = evalExpr(X.LANE_GAP, 15, {});
  expect(gap15).toBeGreaterThan(2.2);
  expect(gap15).toBeLessThan(4.6);
  const visH = h => evalExpr(X.HEXAG(['get', 'height']), 15.15, { height: h });
  expect(visH(600)).toBeLessThanOrEqual(270); /* 封顶口径不破 */
  expect(visH(10000)).toBeCloseTo(visH(620), 6);
  for (const token of ['招牌按用途分色', '铺装分缝', '双车道线',
    '窗外晾衣', '空调滴水痕', '门前台阶',
    "'line-dasharray': SIDEWALK_DASH", "'line-gap-width': LANE_GAP",
    "'line-color': signToneExpr()",
    "festName ? '#E8452C' : signToneExpr()"]) {
    expect(CITY_SRC).toContain(token);
  }
  /* 不新增图层/数据源/图片/瓦片请求（与 v3.75 基线一致） */
  expect((CITY_SRC.match(/addLayer\(/g) || []).length).toBe(37);
  expect((CITY_SRC.match(/addSource\(/g) || []).length).toBe(28);
  expect((CITY_SRC.match(/addImage\(/g) || []).length).toBe(17);
  expect((CITY_SRC.match(/pmtiles:\/\//g) || []).length).toBe(2);
  const block = CITY_SRC.slice(
    CITY_SRC.indexOf('// v3.76 街道纵深再进一档'),
    CITY_SRC.indexOf('const PAL_NIGHT ='));
  for (const bad of ['GAME', 'SIM', 'localStorage', 'fetch(', 'state.',
    'setItem', 'DynCity', 'stores']) {
    expect(block).not.toContain(bad);
  }
});

test('纯显示不落存档，界面话只说游戏世界的事', () => {
  for (const src of [HQ_SRC, UI_SRC]) {
    expect(src).not.toContain('localStorage');
    expect(src).not.toContain('sessionStorage');
    expect(src).not.toContain('setItem');
    const visible = src.replace(/\/\*[\s\S]*?\*\//g, '');
    for (const banned of ['引擎', '模型', '状态机', 'LLM', '工作台',
      '皮肤', '口径', '架构', '挂载区', '巡检', '自执行']) {
      expect(visible).not.toContain(banned);
    }
  }
});
