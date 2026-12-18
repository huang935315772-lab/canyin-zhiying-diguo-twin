/* twin v3.82 · 界面组：总部粘性条瘦身、窄宽折行不重叠
 * 不裁切、地图详细版默认开只读守卫不一片白、382Box
 * 零重叠加固。只动摆法与标签，不改经营数值。 */
import { test, expect } from 'vitest';
import { createContext, runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)),
  '..', '..');
const read = f => fs.readFileSync(path.join(SB, f), 'utf8');
const UI = read('ui382.js');

function fakeEl(id) {
  return {
    id: id || '', textContent: '', dataset: {}, style: {
      props: {},
      setProperty(k, v) { this.props[k] = v; },
    },
    attrs: {},
    setAttribute(k, v) { this.attrs[k] = v; },
    getAttribute(k) { return this.attrs[k]; },
    classList: {
      set: new Set(),
      contains(c) { return this.set.has(c); },
      toggle(c, on) { if (on) this.set.add(c); else this.set.delete(c); },
    },
    querySelector: () => null,
  };
}
function loadUI(extra) {
  const head = { children: [],
    appendChild(c) { head.children.push(c); return c; } };
  const els = (extra && extra.els) || {};
  const document = { head,
    createElement: () => fakeEl(''),
    getElementById: id =>
      head.children.find(c => c.id === id) || els[id] || null,
    querySelectorAll: sel =>
      ((extra && extra.qsa) || {})[sel] || [] };
  const timers = [];
  const ctx = createContext({ console, document,
    setInterval: (fn, ms) => { timers.push([fn, ms]); return 1; },
    ...(extra && extra.globals) });
  runInContext(UI, ctx, { filename: 'ui382.js' });
  return { ctx, head, timers };
}

test('粘性条瘦身：压行距内边距，锚点按实高不空留 232', () => {
  const { ctx } = loadUI();
  const css = ctx.V382_CSS;
  expect(css).toContain('#hqsplit370Bar{max-height:168px;' +
    'overflow-y:auto;overflow-x:hidden;');
  expect(css).not.toContain('max-height:none!important');
  expect(css).toContain('padding:6px 8px!important');
  expect(css).toContain('line-height:1.3;font-size:12.5px');
  expect(css).toContain('gap:5px!important;row-gap:5px!important');
  expect(css).toContain('flex:1 1 112px!important;min-width:0;' +
    'min-height:44px'); // 粘性条钮不矮过 44px
  expect(css).toContain('padding:4px 7px!important;' +
    'line-height:1.25!important');
  expect(css).toContain('#v371HqHint{display:block!important;' +
    'flex:1 1 100%');
  expect(css).toContain('line-height:1.35!important');
  expect(css).toContain('margin-top:5px!important;' +
    'padding:5px 7px!important');
  expect(css).toContain('flex:1 1 128px;min-height:44px!important');
  expect(css).not.toContain('min-height:38px');
  expect(css).toContain(
    'flex:1 1 calc(50% - 4px);min-height:44px!important');
  expect(css).toContain('#sheetBody{scroll-padding-top:' +
    'var(--v382-sticky-h,156px)');
  expect(css).toContain('#sheetBody>*{scroll-margin-top:' +
    'var(--v382-sticky-h,156px)');
  expect(css).not.toContain('scroll-padding-top:232px');
  /* 实高换算：量不到兜底、展开封顶、太矮给足一口气 */
  expect(ctx.v382StickyPad(0, false)).toBe(156);
  expect(ctx.v382StickyPad(130, false)).toBe(140);
  expect(ctx.v382StickyPad(60, false)).toBe(96);
  expect(ctx.v382StickyPad(680, true)).toBe(248);
  expect(ctx.v382StickyPad(500, false)).toBe(320);
});

test('粘性条实高写进变量，重复挂载不摆第二份样式', () => {
  const bar = fakeEl('hqsplit370Bar');
  bar.offsetHeight = 128;
  const body = fakeEl('sheetBody');
  const { ctx, head, timers } = loadUI({
    els: { hqsplit370Bar: bar, sheetBody: body } });
  expect(body.style.props['--v382-sticky-h']).toBe('138px');
  expect(ctx.ui382Mount()).toBe(true);
  expect(ctx.ui382Mount()).toBe(true);
  expect(head.children.filter(c => c.id === 'v382-style'))
    .toHaveLength(1);
  expect(timers).toHaveLength(1);
  expect(timers[0][1]).toBe(1500);
  /* 条变高（折行）后巡检跟上，不盖卡头 */
  bar.offsetHeight = 176;
  expect(ctx._v382StickyMeasure()).toBe(186);
  expect(body.style.props['--v382-sticky-h']).toBe('186px');
});

test('窄宽折行：三列再两列，全露不重叠不裁切', () => {
  const { ctx } = loadUI();
  const css = ctx.V382_CSS;
  expect(css).toContain('@media (min-width:961px) and ' +
    '(max-width:1280px)');
  expect(css).toContain('flex:1 1 104px!important');
  expect(css).toContain('@media (max-width:960px)');
  expect(css).toContain('flex:1 1 calc(33.333% - 5px)!important');
  expect(css).toContain('@media (max-width:640px)');
  expect(css).toContain('flex:1 1 calc(50% - 4px)!important');
  expect(css).toContain('@media (max-width:400px)');
  expect(css).toContain('white-space:normal!important;' +
    'overflow-wrap:anywhere');
  expect(css).toContain('#hqsplit370Bar.v377Open{' +
    'max-height:min(72dvh,680px)');
  expect(css).toContain('overflow-y:auto!important;' +
    'overflow-x:hidden!important');
  /* 急事行收着也常驻、折行全露 */
  expect(css).toContain('#hqsplit370Bar:not(.v377Open) ' +
    '[id^="hqsplit3"][id$="Row"]{display:flex!important;' +
    'flex-wrap:wrap;gap:5px;');
});

test('地图详细版守卫：默认开判定、底色不白、只读不开关', () => {
  const { ctx } = loadUI();
  expect(ctx.V382_CSS).toContain('#crFull,#crStage,#crMap{' +
    'background:#C7C0A6!important}');
  expect(ctx.V382_CSS).toContain('#crAtmo{opacity:.18!important}');
  const on = ctx.v382MapStatus({ d3: true,
    buttonText: '立体建筑：开', background: 'rgb(199, 192, 166)' });
  expect(on).toMatchObject({ known: true, d3On: true,
    labelOk: true, groundOk: true, detailed: true });
  expect(on.note).toContain('道路河流绿地地名都摆着');
  const white = ctx.v382MapStatus({ d3: true,
    buttonText: '立体建筑：关', background: '#ffffff' });
  expect(white).toMatchObject({ labelOk: false,
    groundOk: false, detailed: false });
  const off = ctx.v382MapStatus({ d3: false,
    buttonText: '立体建筑：关', background: '#C7C0A6' });
  expect(off).toMatchObject({ d3On: false, detailed: false,
    groundOk: true });
  expect(off.note).toContain('平面图上道路河流绿地地名仍摆着');
  expect(ctx.v382MapStatus({}).known).toBe(false);
  /* 守卫只读：不调用开关、不改真状态，只对齐按钮字 */
  const state = { d3: true, cash: 12345 };
  let toggles = 0;
  const btn = fakeEl('');
  btn.textContent = '立体建筑：关';
  const mapEl = fakeEl('crMap');
  const loaded = loadUI({
    els: { crMap: mapEl },
    qsa: { '#mapTools button[data-ml="d3"]': [btn] },
    globals: { CITYREAL: {
      state: () => state,
      toggle: () => { toggles += 1; state.d3 = !state.d3; },
    } },
  });
  const st = loaded.ctx._v382MapGuard();
  expect(st.detailed).toBe(true);
  expect(btn.textContent).toBe('立体建筑：开');
  expect(btn.attrs['aria-pressed']).toBe('true');
  expect(btn.dataset.v382Map).toBe('detailed');
  expect(toggles).toBe(0);
  expect(state).toEqual({ d3: true, cash: 12345 });
  expect(UI).not.toContain('CITYREAL.toggle');
  expect(UI).not.toContain('CITYREAL.set');
});

test('382Box 零重叠加固与归摊置顶', () => {
  const { ctx } = loadUI();
  const css = ctx.V382_CSS;
  expect(css).toContain('#sheetBody [id$="382Box"]{max-width:100%;' +
    'min-width:0;');
  expect(css).toContain('#sheetBody [id$="382Box"]:empty{' +
    'display:none!important;');
  expect(css).toContain('#sheetBody [id$="382Box"] *{min-width:0;');
  expect(css).toContain('#sheetBody [id$="382Box"] table{' +
    'display:block;max-width:100%;overflow-x:auto;');
  expect(css).toContain('#sheetBody [id$="382Box"] button{' +
    'min-height:44px;max-width:100%;');
  expect(css).toContain('#sheetBody [id$="382Box"] img');
  expect(css).toContain('white-space:pre-wrap;' +
    'overflow-wrap:anywhere');
  expect(ctx.v382Classify('tax382Box', '')).toBe('fin');
  expect(ctx.v382Classify('ingredient382Box', '门店食材'))
    .toBe('ops');
  expect(ctx.v382Classify('employee382Box', '')).toBe('people');
  expect(ctx.v382Classify('whatever382Box', '')).toBe('');
  expect(UI).toContain("card.style.order = '-15'");
  expect(UI).toContain('function ui382Mount()');
  expect(UI).toContain('v382Install();');
});

test('文案无架构词、不落存档键', () => {
  const { ctx } = loadUI();
  for (const bad of ['引擎', '状态机', '模型口径', '工作台皮肤',
    '全生命周期', '导出 CSV']) {
    expect(ctx.V382_CSS, bad).not.toContain(bad);
  }
  const visible = [
    ctx.v382MapStatus({ d3: true }).note,
    ctx.v382MapStatus({ d3: false }).note,
    ctx.v382MapStatus({}).note,
  ].join(' ');
  for (const bad of ['引擎', '状态机', '模型', '工作台']) {
    expect(visible, bad).not.toContain(bad);
  }
  expect(UI).not.toContain('localStorage');
  expect(UI).not.toContain('saveGame');
});
