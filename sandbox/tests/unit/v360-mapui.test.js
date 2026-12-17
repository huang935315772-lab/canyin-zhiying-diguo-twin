/* twin v3.60 · 地图纵深第二步（ui-deep-v360.js）：建筑去玻璃感
 * （混凝土/砖/阳台窗型/屋顶）、街道绿化细节、深玻璃与明亮城市
 * 统一。只断言样式注入、图案生成、地图属性落点与真实依据，
 * 不改经营数值、不落存档键、开局零变化。 */
import { test, expect } from 'vitest';
import { createContext, runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const SRC = fs.readFileSync(path.join(SB, 'ui-deep-v360.js'), 'utf8');
const CITYREAL_SRC = fs.readFileSync(
  path.join(SB, '..', '..', 'twin-repo', 'cityreal.js'), 'utf8');
const ARCH_WORDS = /状态机|决策引擎|规则引擎|模型口径|内部模型|工作台皮肤|指挥中心|LLM|GOAP|模块|接口|数据库|缓存|渲染|组件|引擎|算法|系数|因子/;

function fakeCtx2d(rec) {
  return {
    fillStyle: '',
    fillRect(x, y, w, h) { rec.push([this.fillStyle, x, y, w, h]); },
    getImageData(x, y, w, h) { return { width: w, height: h, data: rec }; },
  };
}
function fakeEl(tag, rec) {
  const el = {
    tagName: (tag || 'div').toUpperCase(), id: '', className: '',
    textContent: '', children: [], style: {}, attrs: {},
    appendChild(c) { c.parentNode = el; el.children.push(c); return c; },
    setAttribute(k, v) { el.attrs[k] = v; },
    getAttribute(k) { return el.attrs[k] == null ? null : el.attrs[k]; },
    addEventListener() {},
    querySelector() { return null; },
    querySelectorAll() { return []; },
  };
  if (tag === 'canvas') el.getContext = () => fakeCtx2d(rec);
  return el;
}
function load() {
  const rec = [], timers = [];
  const head = fakeEl('head', rec), body = fakeEl('body', rec);
  const document = {
    head, body, documentElement: fakeEl('html', rec),
    createElement: t => fakeEl(t, rec),
    getElementById: id => head.children.find(c => c.id === id) || null,
    querySelector: () => null,
    addEventListener() {},
  };
  const ctx = {
    console, document,
    setInterval: (fn, ms) => { timers.push([fn, ms]); return timers.length; },
  };
  ctx.window = ctx;
  createContext(ctx);
  runInContext(SRC, ctx, { filename: 'ui-deep-v360.js' });
  return { ctx, head, body, rec, timers };
}
const ev = (g, code) => runInContext(code, g.ctx);
const css = () => ev(load(), 'V360_CSS');

function fakeMap(layers, images) {
  const m = {
    layers: new Set(layers), images: new Set(images || []),
    added: [], updated: [], paint: [],
    hasImage(n) { return m.images.has(n); },
    addImage(n, img) { m.images.add(n); m.added.push([n, img]); },
    updateImage(n, img) { m.updated.push([n, img]); },
    getLayer(id) { return m.layers.has(id) ? { id } : undefined; },
    setPaintProperty(id, prop, v) { m.paint.push([id, prop, v]); },
  };
  return m;
}
const ALL_LAYERS = ['b3-base', 'b3-base2', 'b3-base3', 'b3-base-hi',
  'b3-resi', 'b3-resi2', 'b3-resi3', 'b3-comm', 'b3-comm2', 'b3-comm3',
  'b3-hotel', 'b3-office', 'b3-office2', 'b3-office3', 'b3-landmark',
  'b3-roof', 'b3-sign', 'b3-podium', 'trees', 'tree-canopy', 'green-belt',
  'landuse', 'landcover', 'water', 'buildings', 'road-sidewalk',
  'road-crossing', 'road-lane', 'casing-highway', 'casing-major',
  'casing-minor', 'paths-green', 'street-lamp', 'street-lamp-glow',
  'labels-places', 'labels-roads', 'labels-pois'];

test('样式注入且 install 幂等：只挂一份样式、只起一个巡检', () => {
  const g = load();
  const styles = () => g.head.children.filter(c => c.id === 'v360-style');
  expect(styles().length).toBe(1);
  expect(styles()[0].textContent).toBe(ev(g, 'V360_CSS'));
  expect(ev(g, 'v360Install()')).toBe(true);
  expect(ev(g, 'v360Install()')).toBe(true);
  expect(styles().length).toBe(1);
  expect(g.timers.length).toBe(1);
  expect(g.timers[0][1]).toBe(1500);
  expect(SRC.match(/function v360Install/g).length).toBe(1);
});

test('明亮城市底：画布打在 #crMap、自然提亮、中央阳光纵深罩', () => {
  const c = css();
  expect(c).toContain('#crMap canvas{filter:saturate(1.16) contrast(1.06) brightness(1.04)}');
  expect(c).toContain('#crStage{background:linear-gradient(180deg,#BFE0F2');
  expect(c).toContain('#center::after{content:"";position:absolute;inset:0;z-index:1;pointer-events:none;');
  expect(c).toContain('rgba(255,216,150,.20)');
  expect(c).toContain('#districts,#mapTools,#tradeCard{z-index:3}');
  // 不再过饱和糖果色
  expect(c).not.toContain('saturate(1.28)');
  expect(c).not.toContain('#center canvas');
});

test('深玻璃与明亮城市统一：面板略透、模糊加深、金色顶边', () => {
  const c = css();
  expect(c).toContain('.glass,#rail,#cityPanel,#bottom .bcard{');
  expect(c).toContain('linear-gradient(165deg,rgba(18,36,60,.84),rgba(10,22,40,.82) 55%,rgba(8,17,32,.87))!important');
  expect(c).toContain('backdrop-filter:blur(18px) saturate(1.30)');
  expect(c).toContain('border-top:1px solid rgba(245,200,107,.42)!important');
  expect(c).toContain('border-radius:18px!important');
  expect(c).toContain('#sheet{border-radius:20px!important;');
});

test('图钉地名签与全屏外框同玻璃语言，按钮全部 ≥44px', () => {
  const c = css();
  for (const sel of ['.cr-pin .dot{', '.cr-pin .lb{', '.cr-place{', '.cr-poi{',
    '.cr-nat .nl{', '#crBar{', '#crSheet{', '.cr-load-card{']) {
    expect(c, sel).toContain(sel);
  }
  for (const sel of ['#districts button,#mapTools button{min-height:44px}',
    '#crBar button{min-height:44px', '.crchip{min-height:44px',
    '#crCitySw button,#crDistSw button{min-height:44px',
    '#crSheet .cr-btn{min-height:44px', '#crSheet .x{min-width:44px;min-height:44px',
    '.cr-hibtn{min-height:44px', '.cr-refchip{min-height:44px']) {
    expect(c, sel).toContain(sel);
  }
  expect(c).toContain('@media (prefers-reduced-motion: reduce)');
  expect(c).toContain('transition:none!important');
  expect(c).not.toContain('outline:none');
});

test('立面图案表：既有立面名全覆盖 + 屋顶/草地/江面新纹理', () => {
  const g = load();
  const names = ev(g, 'V360_IMAGE_NAMES.slice()');
  for (const n of ['winpat', 'facade-village', 'facade-village2', 'facade-village3',
    'facade-resi', 'facade-resi2', 'facade-resi3',
    'facade-comm', 'facade-comm2', 'facade-comm3', 'facade-hotel',
    'facade-office', 'facade-office2', 'facade-office3',
    'winpatGlassDay', 'winpatGlassDusk', 'winpatNight',
    'roof-v360', 'grass-v360', 'water-v360']) {
    expect(names, n).toContain(n);
    // 既有立面名必须能在城市图源码里找到依据
    if (!n.endsWith('-v360')) expect(CITYREAL_SRC, n).toContain("'" + n + "'");
  }
  expect(names.length).toBe(20);
});

test('每张图案都能画出 128×128 且笔触充足（非空图）', () => {
  const g = load();
  const names = ev(g, 'V360_IMAGE_NAMES.slice()');
  for (const n of names) {
    const before = g.rec.length;
    const img = ev(g, 'V360_PATTERNS[' + JSON.stringify(n) + ']()');
    expect(img, n).toBeTruthy();
    expect(img.width, n).toBe(128);
    expect(img.height, n).toBe(128);
    expect(g.rec.length - before, n).toBeGreaterThan(60);
  }
});

test('去玻璃感落点：写字楼石材竖柱+实墙带、住宅阳台、城中村砖缝', () => {
  const g = load();
  const stylesOf = name => {
    const before = g.rec.length;
    ev(g, 'V360_PATTERNS[' + JSON.stringify(name) + ']()');
    return new Set(g.rec.slice(before).map(r => r[0]));
  };
  const office = stylesOf('facade-office');
  expect(office.has('#E8E2D4')).toBe(true); // 石材竖柱
  expect(office.has('#CFC6B2')).toBe(true); // 层间实墙带
  expect(office.has('#6E879C')).toBe(true); // 灰蓝窗格（非镜面亮蓝）
  const resi = stylesOf('facade-resi');
  expect(resi.has('rgba(255,251,240,.92)')).toBe(true); // 阳台板
  const village = stylesOf('facade-village');
  expect(village.has('rgba(158,128,96,.34)')).toBe(true); // 砖缝
  const night = stylesOf('winpatNight');
  expect(night.has('#FFC978')).toBe(true); // 暖光窗
  expect(night.has('#A8C8E0')).toBe(true); // 冷色电视光
  const roof = stylesOf('roof-v360');
  expect(roof.has('#EDEAE2')).toBe(true); // 屋顶碎石面
});

test('applyMap：已有图案就地换内容、新纹理新增、属性只落存在的图层', () => {
  const g = load();
  const map = fakeMap(ALL_LAYERS, ['facade-resi', 'facade-office', 'winpatNight']);
  g.ctx.__map = map;
  expect(ev(g, 'v360ApplyMap(__map)')).toBe(true);
  expect(map.updated.map(r => r[0]).sort())
    .toEqual(['facade-office', 'facade-resi', 'winpatNight']);
  expect(map.added.length).toBe(17);
  expect(map.added.map(r => r[0])).toContain('roof-v360');
  // 全部属性行都落下（图层齐全时）
  expect(map.paint.length).toBe(ev(g, 'V360_PAINT.length'));
  // 图层缺失时不报错、哨兵不在返回 false
  const bare = fakeMap([], []);
  g.ctx.__bare = bare;
  expect(ev(g, 'v360ApplyMap(__bare)')).toBe(false);
  expect(bare.paint.length).toBe(0);
  expect(bare.added.length).toBe(20);
  // 无地图/坏地图静默
  expect(ev(g, 'v360ApplyMap(null)')).toBe(false);
  expect(ev(g, 'v360ApplyMap({})')).toBe(false);
});

test('街道绿化属性表：关键行齐全且不碰昼夜调色的颜色', () => {
  const g = load();
  const paint = ev(g, 'V360_PAINT.map(r=>[r[0],r[1],JSON.stringify(r[2])])');
  const has = (id, prop, val) =>
    paint.some(r => r[0] === id && r[1] === prop && (val == null || r[2] === val));
  // 楼体实体化：15 层不透明度 1
  const b3 = ev(g, 'V360_B3.slice()');
  expect(b3.length).toBe(15);
  for (const id of b3) {
    expect(has(id, 'fill-extrusion-opacity', '1'), id).toBe(true);
    expect(has(id, 'fill-extrusion-vertical-gradient', 'true'), id).toBe(true);
  }
  expect(has('b3-roof', 'fill-extrusion-pattern', '"roof-v360"')).toBe(true);
  expect(has('road-crossing', 'line-dasharray', '[0.42,5.2]')).toBe(true);
  expect(has('road-sidewalk', 'line-dasharray', '[3.2,0.22]')).toBe(true);
  expect(has('road-lane', 'line-dasharray', '[1.8,1.6]')).toBe(true);
  expect(has('green-belt', 'line-dasharray', '[2.6,0.5]')).toBe(true);
  expect(has('trees', 'circle-stroke-width', '1.1')).toBe(true);
  expect(has('street-lamp', 'circle-stroke-width', '0.9')).toBe(true);
  expect(has('labels-places', 'text-halo-width', '1.7')).toBe(true);
  // 不与昼夜调色打架：不写楼体色/地面色/水色/树色
  for (const r of paint) {
    expect(r[1], r[0]).not.toBe('fill-extrusion-color');
    expect(r[1], r[0]).not.toBe('fill-color');
    if (r[0] === 'trees') expect(r[1]).not.toBe('circle-color');
    if (r[0] === 'tree-canopy') expect(r[1]).not.toBe('fill-extrusion-color');
  }
  // 属性表每个图层 id 都能在城市图源码里找到依据
  for (const id of new Set(paint.map(r => r[0]))) {
    expect(CITYREAL_SRC, id).toContain("id: '" + id + "'");
  }
});

test('tick 巡检：新地图落一次、不重复落、切图与丢图案时重落', () => {
  const g = load();
  const mapA = fakeMap(ALL_LAYERS, []);
  g.ctx.CITYREAL = { _map: () => mapA };
  expect(ev(g, 'v360Tick()')).toBe(true);
  const landed = mapA.added.length + mapA.paint.length;
  expect(landed).toBeGreaterThan(0);
  expect(ev(g, 'v360Tick()')).toBe(false); // 同图不重复
  expect(mapA.added.length + mapA.paint.length).toBe(landed);
  // 切城换新地图对象：重落
  const mapB = fakeMap(ALL_LAYERS, []);
  g.ctx.CITYREAL = { _map: () => mapB };
  expect(ev(g, 'v360Tick()')).toBe(true);
  expect(mapB.added.length).toBe(20);
  // 同图样式重建丢图案：重落
  mapB.images.delete('facade-resi');
  expect(ev(g, 'v360Tick()')).toBe(true);
  expect(mapB.images.has('facade-resi')).toBe(true);
  // 地图关闭：静默
  g.ctx.CITYREAL = { _map: () => null };
  expect(ev(g, 'v360Tick()')).toBe(false);
});

test('选择器与接线依据真实存在：城市图源码逐项可查', () => {
  for (const s of ['#crMap', '#crStage', '.cr-pin', '.cr-place', '.cr-poi',
    '.cr-nat', '#crBar', '.crchip', '#crSheet', '.cr-load-card',
    '_map() { return map; }', 'window.CITYREAL']) {
    expect(CITYREAL_SRC, s).toContain(s);
  }
});

test('纯视觉零落键：无存档读写、无经营状态、无新增文案、无实现词', () => {
  const c = css();
  expect(SRC).not.toMatch(/localStorage|sessionStorage|GAME\.state|SIM\.state/);
  expect(SRC).not.toMatch(/\.state\s*=[^=]/);
  // CSS 里只有空 content（纵深罩），没有任何可见文案
  expect(c).not.toMatch(/content:"[^"]+"/);
  expect(c).not.toMatch(ARCH_WORDS);
  // 函数名前缀 v360 防重名
  for (const fn of ['v360Install', 'v360ApplyMap', 'v360Tick', 'v360Pat',
    'v360Village', 'v360Resi', 'v360Comm', 'v360Office', 'v360Night']) {
    expect(SRC, fn).toContain('function ' + fn);
  }
});
