/* twin v3.67 地图纵深+弹层零重叠：车流人流水岸光影一档、
 * 弹层浮层图片四边钳制、1280/1440/1920 三档。只断言样式
 * 与图层落点，不改数值、不落键。 */
import { test, expect } from 'vitest';
import { createContext, runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const SRC = fs.readFileSync(path.join(SB, 'ui-deep-v367.js'), 'utf8');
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
  runInContext(SRC, ctx, { filename: 'ui-deep-v367.js' });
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
  expect(g.head.children.filter(c => c.id === 'v367-style').length).toBe(1);
  expect(runInContext('v367Install()', g.ctx)).toBe(true);
  expect(g.head.children.filter(c => c.id === 'v367-style').length).toBe(1);
  expect(g.timers.length).toBe(1);
  expect(runInContext('v367Tick()', g.ctx)).toBe(false);
});
test('弹层浮层四边钳制：对话框/提示条/图片/列表不超界', () => {
  const css = runInContext('V367_CSS', load().ctx);
  expect(css).toContain('#crMap canvas{filter:saturate(1.22)');
  expect(css).toContain('.imm-dialog{max-width:min(920px,calc(100vw - 32px))');
  expect(css).toContain('max-height:calc(100vh - 32px)');
  expect(css).toContain('#toast,#tipBar,.floatTip{max-width:min(560px');
  expect(css).toContain('#sheetBody img,#cityPanel img,#bottom img,.imm-dialog img');
  expect(css).toContain('max-width:100%;height:auto');
  expect(css).toContain('#sheetBody li,#cityPanel li{overflow-wrap:anywhere');
  expect(css).toContain('scrollbar-gutter:stable');
  expect(css).not.toMatch(/引擎|模型|状态机|工作台|口径|LLM/);
});
test('三档宽度 1280/1440/1920 弹层成对收放', () => {
  const css = runInContext('V367_CSS', load().ctx);
  expect(css).toContain('@media (min-width:1280px) and (max-width:1439px)');
  expect(css).toContain('min(840px,calc(100vw - 28px))');
  expect(css).toContain('@media (min-width:1440px) and (max-width:1919px)');
  expect(css).toContain('@media (min-width:1920px)');
  expect(css).toContain('min(1040px,calc(100vw - 48px))');
  expect(css).toContain('@media (max-width:1279px)');
});
test('地图纵深落点：车流人流水岸楼影地名，只动新属性', () => {
  const layers = ['cars', 'peds', 'bus-stops', 'street-lamp', 'trees',
    'water-line', 'water-shine', 'roads-minor', 'casing-major',
    'casing-highway', 'casing-minor', 'b3-shadow', 'labels-places',
    'labels-roads', 'labels-pois', 'labels-water', 'labels-civic'];
  const map = fakeMap(layers);
  const g = load(map);
  expect(map.paint['cars|circle-opacity']).toBe(0.96);
  expect(map.paint['water-line|line-opacity']).toBe(0.82);
  expect(map.paint['roads-minor|line-width'][0]).toBe('interpolate');
  expect(map.paint['b3-shadow|fill-opacity']).toBe(0.30);
  expect(map.paint['labels-places|text-opacity']).toBe(0.96);
  expect(runInContext('v367Tick()', g.ctx)).toBe(false);
  delete map.paint['water-line|line-opacity'];
  expect(runInContext('v367Tick()', g.ctx)).toBe(true);
  expect(map.paint['water-line|line-opacity']).toBe(0.82);
  const paint = runInContext('V367_PAINT', g.ctx);
  const keys = paint.map(r => r[0] + '|' + r[1]);
  expect(keys).not.toContain('cars|circle-radius');
  expect(keys).not.toContain('water|fill-opacity');
  expect(keys).not.toContain('landuse-line|line-opacity');
  expect(new Set(keys).size).toBe(keys.length);
});
test('缺图层时不抛错、返回未落满', () => {
  const g = load(fakeMap(['cars']));
  expect(runInContext('v367ApplyMap(CITYREAL._map())', g.ctx)).toBe(false);
});
