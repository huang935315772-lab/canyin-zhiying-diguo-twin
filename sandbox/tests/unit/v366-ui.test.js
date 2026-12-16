/* twin v3.66 地图纵深+UI内部层：建筑街道光影一档、抽屉卡片
 * 表格长词按钮四边钳制、1280/1440/1920 三档。只断言样式与
 * 图层落点，不改数值、不落键。 */
import { test, expect } from 'vitest';
import { createContext, runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const SRC = fs.readFileSync(path.join(SB, 'ui-deep-v366.js'), 'utf8');
function fakeEl(tag) {
  const el = { tagName: (tag || 'div').toUpperCase(), id: '', textContent: '',
    children: [], style: {}, attrs: {}, firstChild: null,
    appendChild(c) { c.parentNode = el; el.children.push(c); el.firstChild = el.children[0]; return c; },
    insertBefore(c) { c.parentNode = el; el.children.unshift(c); el.firstChild = c; return c; },
    setAttribute(k, v) { el.attrs[k] = v; },
    addEventListener() {}, scrollIntoView() { el.scrolled = true; } };
  return el;
}
function load(map) {
  const head = fakeEl('head'), timers = [], byId = {};
  const document = { head,
    createElement: t => fakeEl(t),
    getElementById: id => byId[id] || head.children.find(c => c.id === id) || null };
  const ctx = { console, document, setInterval: (fn, ms) => { timers.push([fn, ms]); return 1; } };
  if (map) ctx.CITYREAL = { _map: () => map };
  ctx.window = ctx; createContext(ctx);
  runInContext(SRC, ctx, { filename: 'ui-deep-v366.js' });
  return { ctx, head, timers, byId, document };
}
function fakeMap(layers) {
  const paint = {};
  return { paint,
    getLayer: id => (layers.includes(id) ? { id } : null),
    setPaintProperty: (id, prop, val) => { paint[id + '|' + prop] = val; },
    getPaintProperty: (id, prop) => paint[id + '|' + prop] };
}
test('样式注入幂等、只起一个巡检、地图未开静默', () => {
  const g = load();
  expect(g.head.children.filter(c => c.id === 'v366-style').length).toBe(1);
  expect(runInContext('v366Install()', g.ctx)).toBe(true);
  expect(g.head.children.filter(c => c.id === 'v366-style').length).toBe(1);
  expect(g.timers.length).toBe(1);
  expect(runInContext('v366Tick()', g.ctx)).toBe(false);
});
test('内部层四边钳制：卡片/表格/长词/按钮/锚点/滚动条', () => {
  const css = runInContext('V366_CSS', load().ctx);
  expect(css).toContain('#crMap canvas{filter:saturate(1.20)');
  expect(css).toContain('#sheetBody>*{scroll-margin-top:64px}');
  expect(css).toContain('scrollbar-gutter:stable');
  expect(css).toContain('#sheetBody [style*="display:flex"]');
  expect(css).toContain('flex-wrap:wrap');
  expect(css).toContain('#sheetBody th,#sheetBody td');
  expect(css).toContain('overflow-wrap:anywhere');
  expect(css).toContain('#sheetBody thead th{position:sticky');
  expect(css).toContain('#sheetBody a,#cityPanel a,#bottom a');
  expect(css).toContain('#sheetBody button,.imm-dialog button{white-space:normal');
  expect(css).toContain('#bottom button{max-width:100%');
  expect(css).toContain('#sheetBody button:focus-visible');
  expect(css).toContain('#cityPanel .cpRow>:first-child{flex:1 1 0}');
  expect(css).not.toMatch(/引擎|模型|状态机|工作台|口径|LLM/);
});
test('三档宽度 1280/1440/1920 内部层成对收放', () => {
  const css = runInContext('V366_CSS', load().ctx);
  expect(css).toContain('@media (min-width:1280px) and (max-width:1439px)');
  expect(css).toContain('minmax(min(216px,100%),1fr)');
  expect(css).toContain('@media (min-width:1440px) and (max-width:1919px)');
  expect(css).toContain('@media (min-width:1920px)');
  expect(css).toContain('minmax(min(264px,100%),1fr)');
  expect(css).toContain('#sheetBody{padding:20px 24px 24px}');
});
test('地图纵深落点：冠饰/街道/车流人流/路牌，只动新属性', () => {
  const layers = ['crowns', 'tree-canopy', 'b3-sign', 'buildings',
    'landuse-line', 'casing-minor', 'roads-local', 'road-lane',
    'transit-rail', 'transit-casing', 'cars', 'peds', 'bus-stops',
    'street-sign', 'street-lamp-glow', 'labels-civic'];
  const map = fakeMap(layers);
  const g = load(map);
  expect(map.paint['crowns|fill-extrusion-opacity']).toBe(0.97);
  expect(map.paint['buildings|fill-antialias']).toBe(true);
  expect(map.paint['landuse-line|line-opacity']).toBe(0.88);
  expect(map.paint['cars|circle-radius'][0]).toBe('interpolate');
  expect(map.paint['transit-rail|line-width'][0]).toBe('interpolate');
  expect(map.paint['street-lamp-glow|circle-opacity']).toBe(0.55);
  /* 落点完好时巡检不重复落；切城丢属性后重落 */
  expect(runInContext('v366Tick()', g.ctx)).toBe(false);
  delete map.paint['landuse-line|line-opacity'];
  expect(runInContext('v366Tick()', g.ctx)).toBe(true);
  expect(map.paint['landuse-line|line-opacity']).toBe(0.88);
  /* 不碰前几版落点，避免巡检互相打架 */
  const paint = runInContext('V366_PAINT', g.ctx);
  const keys = paint.map(r => r[0] + '|' + r[1]);
  expect(keys).not.toContain('water|fill-opacity');
  expect(keys).not.toContain('buildings|fill-opacity');
  expect(keys).not.toContain('trees|circle-stroke-width');
  expect(new Set(keys).size).toBe(keys.length);
});
test('缺图层时不抛错、返回未落满', () => {
  const g = load(fakeMap(['crowns']));
  expect(runInContext('v366ApplyMap(CITYREAL._map())', g.ctx)).toBe(false);
});
