/* twin v3.68 地图纵深+表格表单零重叠 */
import { test, expect } from 'vitest';
import { createContext, runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const SRC = fs.readFileSync(path.join(SB, 'ui-deep-v368.js'), 'utf8');
function fakeEl(tag) {
  const el = { tagName: (tag || 'div').toUpperCase(), id: '', textContent: '',
    children: [], style: {}, attrs: {},
    appendChild(c) { c.parentNode = el; el.children.push(c); return c; },
    setAttribute(k, v) { el.attrs[k] = v; }, addEventListener() {} };
  return el;
}
function load(map) {
  const head = fakeEl('head'), timers = [];
  const document = { head, createElement: t => fakeEl(t),
    getElementById: id => head.children.find(c => c.id === id) || null };
  const ctx = { console, document, setInterval: (fn, ms) => { timers.push([fn, ms]); return 1; } };
  if (map) ctx.CITYREAL = { _map: () => map };
  ctx.window = ctx; createContext(ctx);
  runInContext(SRC, ctx, { filename: 'ui-deep-v368.js' });
  return { ctx, head, timers };
}
function fakeMap(layers) {
  const paint = {};
  return { paint, getLayer: id => (layers.includes(id) ? { id } : null),
    setPaintProperty: (id, p, v) => { paint[id + '|' + p] = v; },
    getPaintProperty: (id, p) => paint[id + '|' + p] };
}
test('样式注入幂等、只起一个巡检、地图未开静默', () => {
  const g = load();
  expect(g.head.children.filter(c => c.id === 'v368-style').length).toBe(1);
  expect(runInContext('v368Install()', g.ctx)).toBe(true);
  expect(g.head.children.filter(c => c.id === 'v368-style').length).toBe(1);
  expect(g.timers.length).toBe(1);
  expect(runInContext('v368Tick()', g.ctx)).toBe(false);
});
test('表格表单四边钳制不超界', () => {
  const css = runInContext('V368_CSS', load().ctx);
  expect(css).toContain('#crMap canvas{filter:saturate(1.24)');
  expect(css).toContain('.tblWrap');
  expect(css).toContain('overflow-x:auto');
  expect(css).toContain('min-height:44px');
  expect(css).toContain(':focus-visible');
  expect(css).not.toMatch(/引擎|模型|状态机|工作台|口径|LLM/);
});
test('三档宽度成对收放', () => {
  const css = runInContext('V368_CSS', load().ctx);
  expect(css).toContain('@media (min-width:1280px) and (max-width:1439px)');
  expect(css).toContain('@media (min-width:1440px) and (max-width:1919px)');
  expect(css).toContain('@media (min-width:1920px)');
  expect(css).toContain('@media (max-width:1279px)');
});
test('地图纵深落点绿带裙楼招牌支路', () => {
  const layers = ['green-belt','b3-podium','b3-roof','b3-sign','street-lamp-glow','street-sign','roads-local','b3-skyline-halo','b3-landmark'];
  const map = fakeMap(layers);
  const g = load(map);
  expect(map.paint['green-belt|fill-opacity']).toBe(0.55);
  expect(map.paint['roads-local|line-width'][0]).toBe('interpolate');
  expect(runInContext('v368Tick()', g.ctx)).toBe(false);
  delete map.paint['green-belt|fill-opacity'];
  expect(runInContext('v368Tick()', g.ctx)).toBe(true);
  const paint = runInContext('V368_PAINT', g.ctx);
  const keys = paint.map(r => r[0] + '|' + r[1]);
  expect(new Set(keys).size).toBe(keys.length);
});
test('缺图层不抛错', () => {
  const g = load(fakeMap(['green-belt']));
  expect(runInContext('v368ApplyMap(CITYREAL._map())', g.ctx)).toBe(false);
});
