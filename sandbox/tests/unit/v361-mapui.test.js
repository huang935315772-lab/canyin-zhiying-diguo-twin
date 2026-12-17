/* twin v3.61 · 界面逐页深优与地图材质（ui-deep-v361.js）：
 * 主界面/总部抽屉/财务/行情/私人生活/启动界面样式一致性精修，
 * 地图建筑材质再去塑料感。只断言样式注入、图案生成、地图属性
 * 落点与真实依据，不改经营数值、不落存档键、开局零变化。 */
import { test, expect } from 'vitest';
import { createContext, runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const SRC = fs.readFileSync(path.join(SB, 'ui-deep-v361.js'), 'utf8');
const CITYREAL_SRC = fs.readFileSync(
  path.join(SB, '..', '..', 'twin-repo', 'cityreal.js'), 'utf8');
const BUILD_SRC = fs.readFileSync(
  path.join(SB, '..', '..', 'twin-repo', 'scripts', 'build-twin.mjs'), 'utf8');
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
  runInContext(SRC, ctx, { filename: 'ui-deep-v361.js' });
  return { ctx, head, body, rec, timers };
}
const ev = (g, code) => runInContext(code, g.ctx);
const css = () => ev(load(), 'V361_CSS');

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
const ALL_LAYERS = ['b3-podium', 'b3-sign', 'roads-local', 'roads-minor',
  'transit-rail', 'transit-casing', 'labels-water', 'labels-civic',
  'peds', 'cars', 'bus-stops', 'street-sign'];

test('样式注入且 install 幂等：只挂一份样式、只起一个巡检', () => {
  const g = load();
  const styles = () => g.head.children.filter(c => c.id === 'v361-style');
  expect(styles().length).toBe(1);
  expect(styles()[0].textContent).toBe(ev(g, 'V361_CSS'));
  expect(ev(g, 'v361Install()')).toBe(true);
  expect(ev(g, 'v361Install()')).toBe(true);
  expect(styles().length).toBe(1);
  expect(g.timers.length).toBe(1);
  expect(g.timers[0][1]).toBe(1500);
  expect(SRC.match(/function v361Install/g).length).toBe(1);
});

test('主界面：顶栏/左导航/城市面板/底部卡/浮层同深玻璃语言', () => {
  const c = css();
  for (const sel of ['#top{', '#top .tstat{', '#top .tbtn{min-height:44px',
    '#rail button{min-height:44px', '#rail button.on{',
    '#cityPanel h3,.bcard h3{', '#bottom .bcard:hover{',
    '#tradeCard,#evPanel,#oppCard{', '#evPanel .ev,#oppCard .ob{min-height:44px',
    '#ticker{', '.spd button,.tkBtn{min-height:44px']) {
    expect(c, sel).toContain(sel);
  }
  expect(c).toContain('backdrop-filter:blur(16px) saturate(1.28)');
  expect(c).toContain('font-variant-numeric:tabular-nums');
});

test('总部抽屉：抽屉头/页签/部门导航/部门卡/输入框精修', () => {
  const c = css();
  for (const sel of ['#sheet .sh{', '#sheet .sh .x{min-width:44px;min-height:44px',
    '#sheetTabs button{min-height:44px', '#sheetTabs button.on{',
    '.wbNav button{min-height:44px', '.miniCard,.revCard,.kpiS,.kpi3,.dept,.camp,.kbCard{',
    '#sheet button,.actBtn{min-height:44px',
    '#sheet input,#sheet select,#sheet textarea{min-height:44px']) {
    expect(c, sel).toContain(sel);
  }
});

test('财务与行情：账目表格数字对齐、K 线框与行业条描边', () => {
  const c = css();
  for (const sel of ['#fin3Box,#finLedger342Box{', '#fin3Card,',
    '#sheet table{', '#sheet th{', '#sheet td{', '.kvR{',
    '#capKlineBox327{', '#capSectorBar327 .sectorIndexBar{',
    '#kltReadout{', '.pill{min-height:44px']) {
    expect(c, sel).toContain(sel);
  }
});

test('私人生活与启动界面：卡片同语言、晨光金蓝、按钮够得着', () => {
  const c = css();
  for (const sel of ['#personal355Box,#personal359Box,#founderViewBox{',
    '#personal359Box .personal359-card', '#founderViewCard{',
    '#personal355Box button,#personal359Box button,#founderViewBox button{',
    'body #twin-start-screen .ss-company{', 'body #twin-start-screen .ss-moment{',
    'body #twin-start-screen .ss-ledger{', 'body #twin-start-screen button{min-height:44px']) {
    expect(c, sel).toContain(sel);
  }
  expect(c).toContain('@media (prefers-reduced-motion: reduce)');
  expect(c).toContain('transition:none!important');
  expect(c).not.toContain('outline:none');
});

test('逐页选择器真实存在：源码逐项可查', () => {
  const read = f => fs.readFileSync(path.join(SB, f), 'utf8');
  expect(read('fin3-ops.js')).toContain('fin3Box');
  expect(read('fin-ledger-ops.js')).toContain('finLedger342Box');
  expect(read(path.join('capital', 'capital.js'))).toContain('capKlineBox327');
  expect(read(path.join('capital', 'capital.js'))).toContain('capSectorBar327');
  expect(read('personal355.js')).toContain('personal355Box');
  expect(read('personal359.js')).toContain('personal359Box');
  expect(read('founder-view-ops.js')).toContain('founderViewBox');
  expect(read('wb.js')).toContain('wbNav');
  expect(read('suite.js')).toContain('sheetTabs');
  expect(read('immersion-ui.js')).toContain('#twin-start-screen .ss-moment');
});

test('立面图案表：既有立面名全覆盖 + 屋顶沿用既有纹理名', () => {
  const g = load();
  const names = ev(g, 'V361_IMAGE_NAMES.slice()');
  for (const n of ['winpat', 'facade-village', 'facade-village2', 'facade-village3',
    'facade-resi', 'facade-resi2', 'facade-resi3',
    'facade-comm', 'facade-comm2', 'facade-comm3', 'facade-hotel',
    'facade-office', 'facade-office2', 'facade-office3',
    'winpatGlassDay', 'winpatGlassDusk', 'winpatNight', 'roof-v360']) {
    expect(names, n).toContain(n);
    if (n !== 'roof-v360') expect(CITYREAL_SRC, n).toContain("'" + n + "'");
  }
  expect(names.length).toBe(18);
});

test('每张图案都能画出 128×128 且笔触充足（非空图）', () => {
  const g = load();
  for (const n of ev(g, 'V361_IMAGE_NAMES.slice()')) {
    const before = g.rec.length;
    const img = ev(g, 'V361_PATTERNS[' + JSON.stringify(n) + ']()');
    expect(img, n).toBeTruthy();
    expect(img.width, n).toBe(128);
    expect(img.height, n).toBe(128);
    expect(g.rec.length - before, n).toBeGreaterThan(60);
  }
});

test('去塑料感落点：勒脚女儿墙/窗台影/霓虹边/竖柱侧影/屋顶内影', () => {
  const g = load();
  const stylesOf = name => {
    const before = g.rec.length;
    ev(g, 'V361_PATTERNS[' + JSON.stringify(name) + ']()');
    return new Set(g.rec.slice(before).map(r => r[0]));
  };
  const village = stylesOf('facade-village');
  expect(village.has('#8A7A62')).toBe(true); // 勒脚
  expect(village.has('#E4DCC8')).toBe(true); // 女儿墙
  expect(village.has('rgba(70,58,44,.42)')).toBe(true); // 窗台投影
  const comm = stylesOf('facade-comm');
  expect(comm.has('#FFC978')).toBe(true); // 招牌霓虹边
  const office = stylesOf('facade-office');
  expect(office.has('#E6E0D2')).toBe(true); // 石材竖柱
  expect(office.has('rgba(84,76,62,.58)')).toBe(true); // 竖柱侧影
  expect(office.has('#6A8398')).toBe(true); // 灰蓝窗格（非镜面亮蓝）
  const hotel = stylesOf('facade-hotel');
  expect(hotel.has('#E2D2B4')).toBe(true); // 檐口
  const night = stylesOf('winpatNight');
  expect(night.has('#FFC978')).toBe(true); // 暖光窗
  expect(night.has('#A8C8E0')).toBe(true); // 冷色电视光
  const roof = stylesOf('roof-v360');
  expect(roof.has('#EAE7DE')).toBe(true); // 屋顶碎石面
  expect(roof.has('rgba(96,100,104,.5)')).toBe(true); // 女儿墙内影
});

test('applyMap：已有图案就地换内容、属性只落存在的图层', () => {
  const g = load();
  const map = fakeMap(ALL_LAYERS, ['facade-resi', 'facade-office', 'roof-v360']);
  g.ctx.__map = map;
  expect(ev(g, 'v361ApplyMap(__map)')).toBe(true);
  expect(map.updated.map(r => r[0]).sort())
    .toEqual(['facade-office', 'facade-resi', 'roof-v360']);
  expect(map.added.length).toBe(15);
  expect(map.paint.length).toBe(ev(g, 'V361_PAINT.length'));
  const bare = fakeMap([], []);
  g.ctx.__bare = bare;
  expect(ev(g, 'v361ApplyMap(__bare)')).toBe(false);
  expect(bare.paint.length).toBe(0);
  expect(bare.added.length).toBe(18);
  expect(ev(g, 'v361ApplyMap(null)')).toBe(false);
  expect(ev(g, 'v361ApplyMap({})')).toBe(false);
});

test('街道属性表：关键行齐全且不碰昼夜调色的颜色', () => {
  const g = load();
  const paint = ev(g, 'V361_PAINT.map(r=>[r[0],r[1],JSON.stringify(r[2])])');
  const has = (id, prop, val) =>
    paint.some(r => r[0] === id && r[1] === prop && (val == null || r[2] === val));
  expect(has('b3-podium', 'line-opacity', '0.92')).toBe(true);
  expect(has('b3-sign', 'line-opacity', '0.62')).toBe(true);
  expect(has('transit-rail', 'line-dasharray', '[3.4,2.2]')).toBe(true);
  expect(has('labels-water', 'text-halo-width', '1.5')).toBe(true);
  expect(has('labels-civic', 'text-halo-width', '1.6')).toBe(true);
  expect(has('peds', 'circle-stroke-width', '1.1')).toBe(true);
  expect(has('cars', 'circle-stroke-width', '1.4')).toBe(true);
  for (const r of paint) {
    expect(r[1], r[0]).not.toBe('fill-extrusion-color');
    expect(r[1], r[0]).not.toBe('fill-color');
    expect(r[1], r[0]).not.toBe('line-color');
    expect(r[1], r[0]).not.toBe('circle-color');
    expect(r[1], r[0]).not.toBe('text-color');
    expect(CITYREAL_SRC, r[0]).toContain("id: '" + r[0] + "'");
  }
});

test('tick 巡检：新地图落一次、不重复落、切图与丢图案时重落', () => {
  const g = load();
  const mapA = fakeMap(ALL_LAYERS, []);
  g.ctx.CITYREAL = { _map: () => mapA };
  expect(ev(g, 'v361Tick()')).toBe(true);
  const landed = mapA.added.length + mapA.paint.length;
  expect(landed).toBeGreaterThan(0);
  expect(ev(g, 'v361Tick()')).toBe(false);
  expect(mapA.added.length + mapA.paint.length).toBe(landed);
  const mapB = fakeMap(ALL_LAYERS, []);
  g.ctx.CITYREAL = { _map: () => mapB };
  expect(ev(g, 'v361Tick()')).toBe(true);
  expect(mapB.added.length).toBe(18);
  mapB.images.delete('facade-resi');
  expect(ev(g, 'v361Tick()')).toBe(true);
  expect(mapB.images.has('facade-resi')).toBe(true);
  g.ctx.CITYREAL = { _map: () => null };
  expect(ev(g, 'v361Tick()')).toBe(false);
});

test('拼版区块注册：v360 的 end 指向 v361 的 start，v361 的 end 指向 v362 的 start', () => {
  const start361 = '/* ================= 界面逐页深优与地图材质 v3.61（sandbox/ui-deep-v361.js） =================';
  expect(SRC.startsWith(start361)).toBe(true);
  expect(BUILD_SRC).toContain(
    "file: 'sandbox/ui-deep-v360.js', start: '/* ================= 地图纵深第二步 v3.60（sandbox/ui-deep-v360.js） =================', end: '" + start361 + "'");
  expect(BUILD_SRC).toContain(
    "file: 'sandbox/ui-deep-v361.js', start: '" + start361 +
    "', end: '/* ================= 地图纵深与顶栏防重叠 v3.62（sandbox/ui-deep-v362.js） ================='");
});

test('纯视觉零落键：无存档读写、无经营状态、无新增文案、无实现词', () => {
  const c = css();
  expect(SRC).not.toMatch(/localStorage|sessionStorage|GAME\.state|SIM\.state/);
  expect(SRC).not.toMatch(/\.state\s*=[^=]/);
  expect(c).not.toMatch(/content:"[^"]+"/);
  expect(c).not.toMatch(ARCH_WORDS);
  for (const fn of ['v361Install', 'v361ApplyMap', 'v361Tick', 'v361Pat',
    'v361Village', 'v361Resi', 'v361Comm', 'v361Office', 'v361Night']) {
    expect(SRC, fn).toContain('function ' + fn);
  }
});
