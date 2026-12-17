/* twin v3.70 地图纵深+总部分组零重叠 */
import { test, expect } from 'vitest';
import { createContext, runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const SRC = fs.readFileSync(path.join(SB, 'ui-deep-v370.js'), 'utf8');
function fakeEl(tag) {
  const el = { tagName: (tag || 'div').toUpperCase(), id: '', textContent: '',
    children: [], style: {}, attrs: {},
    appendChild(c) { c.parentNode = el; el.children.push(c); return c; },
    setAttribute(k, v) { el.attrs[k] = v; }, addEventListener() {} };
  return el;
}
function load() {
  const head = fakeEl('head'), timers = [];
  const document = { head, createElement: t => fakeEl(t),
    getElementById: id => head.children.find(c => c.id === id) || null };
  const ctx = { console, document, setInterval: (fn, ms) => { timers.push([fn, ms]); return 1; } };
  ctx.window = ctx; createContext(ctx);
  runInContext(SRC, ctx, { filename: 'ui-deep-v370.js' });
  return { ctx, head, timers };
}
test('样式注入幂等、只起一个巡检、被摘掉能补回', () => {
  const g = load();
  expect(g.head.children.filter(c => c.id === 'v370-style').length).toBe(1);
  expect(runInContext('v370Install()', g.ctx)).toBe(true);
  expect(g.head.children.filter(c => c.id === 'v370-style').length).toBe(1);
  expect(g.timers.length).toBe(1);
  expect(runInContext('v370Guard()', g.ctx)).toBe(false);
  g.head.children.length = 0;
  expect(runInContext('v370Guard()', g.ctx)).toBe(true);
  expect(g.head.children.filter(c => c.id === 'v370-style').length).toBe(1);
  expect(g.timers.length).toBe(1);
});
test('地图纵深柔光层不接点击、标记描边、控件钳制', () => {
  const css = runInContext('V370_CSS', load().ctx);
  expect(css).toContain('#crMap canvas{filter:saturate(1.26)');
  expect(css).toContain('#crStage::after');
  expect(css).toContain('#center::after');
  expect(css.match(/pointer-events:none/g).length).toBeGreaterThanOrEqual(2);
  expect(css).toContain('.cr-pin .lb{text-shadow');
  expect(css).toContain('.maplibregl-ctrl-attrib{max-width:calc(100% - 16px)');
  expect(css).not.toMatch(/引擎|模型|状态机|工作台|口径|LLM/);
});
test('分组条与去处目录粘顶定高叠放、锚点不压卡', () => {
  const css = runInContext('V370_CSS', load().ctx);
  expect(css).toContain('#v365Dir{flex-wrap:nowrap!important;overflow-x:auto');
  expect(css).toContain('#hqsplit370Bar{position:sticky;top:49px;z-index:7');
  expect(css).toContain('#hqsplit370Bar button{flex:0 0 auto;min-height:44px');
  expect(css).toContain('#sheetBody [id]{scroll-margin-top:132px}');
});
test('抽屉弹层四边钳制、1280 窄宽不横溢、减少动态', () => {
  const css = runInContext('V370_CSS', load().ctx);
  expect(css).toContain('#sheet{max-width:min(1120px,calc(100vw - 32px))');
  expect(css).toContain('max-height:calc(100dvh - 32px)');
  expect(css).toContain('#crSheet{max-width:calc(100% - 20px);max-height:calc(100% - 24px)');
  expect(css).toContain('@media (min-width:961px) and (max-width:1280px)');
  expect(css).toContain('grid-template-columns:minmax(0,1.35fr)');
  expect(css).toContain('@media (prefers-reduced-motion: reduce)');
  /* 无横溢写法：不写死超宽定宽、不裸用 100vw 定宽 */
  expect(css).not.toMatch(/(^|[;{])width:\s*(1[3-9]\d\d|[2-9]\d{3,})px/);
  expect(css).not.toMatch(/(^|[;{])width:\s*100vw/);
});
test('选择器在 twin 源码真实存在（分组条除外，集成组挂载）', () => {
  const css = runInContext('V370_CSS', load().ctx);
  const files = ['ui-deep-v360.js', 'ui-deep-v362.js', 'ui-deep-v365.js',
    'ui-deep-v368.js', 'ui-deep-v369.js', 'pop-ops.js'];
  let corpus = files.map(f => fs.readFileSync(path.join(SB, f), 'utf8')).join('\n');
  const cityreal = path.resolve(SB, '..', '..', 'twin-repo', 'cityreal.js');
  if (fs.existsSync(cityreal)) corpus += fs.readFileSync(cityreal, 'utf8');
  const mlcss = path.join(SB, 'node_modules', 'maplibre-gl', 'dist', 'maplibre-gl.css');
  if (fs.existsSync(mlcss)) corpus += fs.readFileSync(mlcss, 'utf8');
  const sels = new Set();
  for (const m of css.matchAll(/([#.])([A-Za-z][A-Za-z0-9_-]*)/g)) {
    if (m[2] !== 'hqsplit370Bar') sels.add(m[1] + m[2]);
  }
  expect(sels.size).toBeGreaterThan(15);
  for (const s of sels) expect(corpus.includes(s.slice(1)), s).toBe(true);
});
