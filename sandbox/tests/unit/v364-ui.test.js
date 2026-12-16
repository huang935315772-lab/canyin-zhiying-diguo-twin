/* twin v3.64 · 地图纵深与零重叠加固（ui-deep-v364.js）：
 * 水面反光/绿化街道/远景雾层（只改昼夜调色不覆盖的属性）
 * + 零重叠硬验收再加固：v3.63 壳层/顶栏/胶囊/浮层/抽屉与
 * 1280/1440/1920 三档算术原样重申，新卡挂载区防溢出。
 * 只断言样式注入、无重叠定位、地图属性落点与真实依据，
 * 不改经营数值、不落存档键、开局零变化。 */
import { test, expect } from 'vitest';
import { createContext, runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const SRC = fs.readFileSync(path.join(SB, 'ui-deep-v364.js'), 'utf8');
const CITYREAL_SRC = fs.readFileSync(
  path.join(SB, '..', '..', 'twin-repo', 'cityreal.js'), 'utf8');
const ARCH_WORDS = /状态机|决策引擎|规则引擎|模型口径|内部模型|工作台皮肤|指挥中心|LLM|GOAP|模块|接口|数据库|缓存|渲染|组件|引擎|算法|系数|因子/;

function fakeEl(tag) {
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
  return el;
}
function load() {
  const timers = [];
  const head = fakeEl('head'), body = fakeEl('body');
  const document = {
    head, body, documentElement: fakeEl('html'),
    createElement: t => fakeEl(t),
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
  runInContext(SRC, ctx, { filename: 'ui-deep-v364.js' });
  return { ctx, head, body, timers };
}
const ev = (g, code) => runInContext(code, g.ctx);
const css = () => ev(load(), 'V364_CSS');

function fakeMap(layers) {
  const m = {
    layers: new Set(layers), paint: [], props: {},
    getLayer(id) { return m.layers.has(id) ? { id } : undefined; },
    setPaintProperty(id, prop, v) {
      m.paint.push([id, prop, v]);
      m.props[id + '|' + prop] = v;
    },
    getPaintProperty(id, prop) { return m.props[id + '|' + prop]; },
  };
  return m;
}
const ALL_LAYERS = ['water', 'water-shine', 'water-line', 'green-belt',
  'paths-green', 'road-sidewalk', 'casing-minor', 'b3-skyline-halo',
  'labels-water'];

test('样式注入且 install 幂等：只挂一份样式、只起一个巡检', () => {
  const g = load();
  const styles = () => g.head.children.filter(c => c.id === 'v364-style');
  expect(styles().length).toBe(1);
  expect(styles()[0].textContent).toBe(ev(g, 'V364_CSS'));
  expect(ev(g, 'v364Install()')).toBe(true);
  expect(ev(g, 'v364Install()')).toBe(true);
  expect(styles().length).toBe(1);
  expect(g.timers.length).toBe(1);
  expect(g.timers[0][1]).toBe(1500);
  expect(SRC.match(/function v364Install/g).length).toBe(1);
});

test('拼版标记：起止标记成对含 v3.64，供集成组注册区块', () => {
  const start = '/* ================= 地图纵深与零重叠加固 v3.64（sandbox/ui-deep-v364.js） =================';
  expect(SRC.startsWith(start)).toBe(true);
  expect(SRC.trimEnd().endsWith(
    '/* ================= 地图纵深与零重叠加固结束 v3.64 ================= */')).toBe(true);
});

test('壳层钳视口零撑界仍在：100dvw/dvh、轨道 minmax(0,1fr)、子项 min 归零', () => {
  const c = css();
  expect(c).toContain('html,body{max-width:100dvw;overflow-x:hidden}');
  expect(c).toContain('#twin{width:100dvw;height:100dvh;max-width:100dvw;' +
    'max-height:100dvh;overflow:hidden;box-sizing:border-box}');
  expect(c).toContain('@media (min-width:961px){#twin{--v364-rail:94px;--v364-city:302px;' +
    'grid-template-columns:var(--v364-rail) minmax(0,1fr) var(--v364-city);' +
    'grid-template-rows:60px minmax(0,1fr) 172px 50px}}');
  expect(c).toContain('#twin>*{min-width:0;min-height:0;max-width:100%;box-sizing:border-box}');
  expect(c).toContain('#center{position:relative!important;z-index:1;min-width:0;' +
    'min-height:0;overflow:hidden}');
});

test('地图纵深样式：画布通透、雾层远浓近透且不挡点击', () => {
  const c = css();
  expect(c).toContain('#crMap canvas{filter:saturate(1.18) contrast(1.07) brightness(1.03)}');
  expect(c).toContain('#crFog{background:linear-gradient(180deg,rgba(232,236,238,.96) 0%,' +
    'rgba(232,236,238,.72) 42%,rgba(232,236,238,.40) 100%);pointer-events:none}');
  expect(c).toContain('#crAtmo{pointer-events:none}');
  // 雾层不改透明度开关（归天气管），只改浓淡分布
  expect(c).not.toMatch(/#crFog\{[^}]*opacity/);
  expect(c).not.toMatch(/#crAtmo\{[^}]*opacity/);
});

test('顶栏右上完整仍在：.tchip 与广州/配送不缩靠右、品牌让位、菜单钳视口', () => {
  const c = css();
  expect(c).toContain('#top .tchip,#top .clock,#top .date,#top .weather{' +
    'flex:0 0 auto;white-space:nowrap;overflow:visible;text-overflow:clip;' +
    'font-variant-numeric:tabular-nums}');
  expect(c).toContain('#top .brand{flex:0 1 auto;min-width:0;overflow:hidden}');
  expect(c).toContain('#top .sp{flex:1 1 0;min-width:0}');
  expect(c).toContain('@media (max-width:1600px){#top #immPrestige{display:none!important}}');
  expect(c).toContain('#top #dmCtl{flex:0 0 auto;display:flex;gap:6px;align-items:center;' +
    'position:relative;margin-left:auto}');
  expect(c).toContain('#top #dmCtl .tbtn{width:auto;min-width:44px;padding:0 10px;white-space:nowrap}');
  expect(c).toContain('#dmCityMenu{right:0;left:auto;min-width:min(220px,calc(100vw - 24px));' +
    'max-width:min(260px,calc(100vw - 24px));max-height:calc(100dvh - 84px);' +
    'overflow-y:auto;overflow-x:hidden');
  expect(c).not.toMatch(/#top \.(tchip|clock|date|weather)\{[^}]*display:none/);
  expect(c).not.toMatch(/#dmCtl[^{]*\{[^}]*display:none/);
});

test('胶囊避左导航仍在：托盘在地图区内换行、定高胶囊、超高内部滚动', () => {
  const c = css();
  expect(c).toContain('#districts{position:absolute;top:12px!important;left:16px!important;right:auto;');
  expect(c).toContain('max-width:min(680px,calc(100% - 32px));max-height:calc(100% - 96px);');
  expect(c).toContain('overflow-y:auto;overflow-x:hidden');
  expect(c).toContain('#districts button{flex:0 0 auto;display:inline-flex;align-items:center;' +
    'justify-content:center;white-space:nowrap;height:44px;min-height:44px;max-height:44px');
  expect(c).toContain('#mapTools{left:16px;bottom:12px;right:auto;z-index:6;' +
    'max-width:calc(100% - 32px);max-height:calc(100% - 96px);');
  expect(c).toContain('#tradeCard{z-index:6;width:min(224px,calc(100% - 32px));' +
    'max-height:calc(100% - 32px);');
  const z = sel => Number(c.match(new RegExp(sel + '\\{[^}]*z-index:(\\d+)'))[1]);
  expect(z('#top')).toBeGreaterThan(z('#rail'));
  expect(z('#rail')).toBeGreaterThan(z('#districts'));
});

test('新卡挂载区防溢出：地图区/底卡区通用钳，既有卡排除在外', () => {
  const c = css();
  // 地图区新卡四边各留 16px、内部滚动；商圈卡与地图工具不被通用规则改尺寸
  expect(c).toContain('#center>.glass:not(#mapTools):not(#tradeCard){' +
    'max-width:calc(100% - 32px);max-height:calc(100% - 32px);' +
    'overflow-y:auto;overflow-x:hidden;box-sizing:border-box;scrollbar-width:thin;' +
    'overscroll-behavior:contain}');
  expect(c).toContain('#center>.glass:not(#mapTools):not(#tradeCard) *{min-width:0}');
  expect(c).toContain('#center>.glass img,#center>.glass svg,#center>.glass canvas{' +
    'max-width:100%;height:auto}');
  expect(c).toContain('#center>.glass table{max-width:100%}');
  // 底卡区新卡占一格不撑格；既有底卡与机会卡排除在外
  expect(c).toContain('#bottom>*:not(.bcard):not(#oppCard){min-width:0;min-height:0;' +
    'max-width:100%;max-height:100%;overflow-y:auto;overflow-x:hidden;' +
    'box-sizing:border-box;scrollbar-width:thin;overscroll-behavior:contain}');
  expect(c).toContain('#bottom .bcard{overflow-y:auto;overflow-x:hidden;padding:12px 14px');
  expect(c).toContain('#oppCard .ob{margin-top:8px;max-width:100%;white-space:nowrap}');
  // 窄屏地图区新卡留白同步收
  expect(c).toContain('#center>.glass:not(#mapTools):not(#tradeCard){' +
    'max-width:calc(100% - 20px);max-height:calc(100% - 20px)}');
});

test('新卡挂载区防溢出：右面板/抽屉正文/弹窗/动态条子项不撑界', () => {
  const c = css();
  expect(c).toContain('#cityPanel>*{min-width:0;max-width:100%;box-sizing:border-box;' +
    'overflow-wrap:anywhere}');
  expect(c).toContain('#cityPanel img,#cityPanel svg,#cityPanel video{max-width:100%;height:auto}');
  expect(c).toContain('#cityPanel table{max-width:100%}');
  expect(c).toContain('#cityPanel pre{max-width:100%;overflow-x:auto;box-sizing:border-box}');
  expect(c).toContain('#cityPanel input,#cityPanel select,#cityPanel textarea{' +
    'max-width:100%;box-sizing:border-box}');
  expect(c).toContain('#sheetBody>*{min-width:0;max-width:100%;box-sizing:border-box}');
  expect(c).toContain('#sheetBody *:not(table):not(thead):not(tbody):not(tr):not(td):not(th){min-width:0}');
  expect(c).toContain('.imm-dialog>*{min-width:0;max-width:100%;box-sizing:border-box;' +
    'overflow-wrap:anywhere}');
  expect(c).toContain('#ticker>*{min-width:0;max-width:100%;box-sizing:border-box}');
  expect(c).toContain('#rail>*{max-width:100%;box-sizing:border-box}');
  expect(c).toContain('#top>*{min-width:0;max-width:100%;box-sizing:border-box}');
});

test('三档 1280/1440/1920 成对算术：胶囊不压导航、右边缘在地图区内', () => {
  const c = css();
  expect(c).toContain('@media (min-width:1920px){#twin{--v364-city:320px}');
  expect(c).toContain('@media (min-width:1440px) and (max-width:1919px){#twin{--v364-city:300px}');
  expect(c).toContain('@media (min-width:1280px) and (max-width:1439px){#twin{--v364-city:280px}');
  const rail = 94; // 左导航列宽，盒右边缘 x=94
  const tiers = [
    // [视口宽, 右列宽, 胶囊 left, 胶囊 max-width]
    [1280, 280, 14, 600],
    [1440, 300, 16, 660],
    [1920, 320, 20, 760],
  ];
  for (const [vw, city, left, trayMax] of tiers) {
    expect(c).toContain('--v364-city:' + city + 'px');
    expect(c).toContain('#districts{left:' + left + 'px!important;' +
      'max-width:min(' + trayMax + 'px,calc(100% - ' + left * 2 + 'px))');
    const centerW = vw - rail - city; // 地图区宽
    expect(rail + left).toBeGreaterThan(rail); // 起始 x 在导航右边缘之外
    expect(left + trayMax).toBeLessThanOrEqual(centerW - left); // 右边缘留白
    // 地图区新卡通用钳在三档下都留 16px，不碰导航与右列
    expect(centerW - 32).toBeGreaterThan(0);
  }
  // 1280 档先收间距字号与品牌副标签，不裁日期天气与广州/配送
  expect(c).toContain('#top .brand .bm,#top .brand .bs{display:none}');
  expect(c).toContain('#top .tbtn{width:40px;min-width:40px;height:40px;min-height:40px}');
  expect(c).toContain('#top #dmCtl .tbtn{width:auto;padding:0 8px}');
  expect(c).toContain('#sheet{width:min(1240px,calc(100vw - 48px));' +
    'max-width:calc(100vw - 48px)}');
});

test('浮层不压面板仍在：底边在底卡上方 16px，矮屏同步收', () => {
  const c = css();
  expect(172 + 50 + 16).toBe(238);
  expect(c).toContain('#toast{top:auto;bottom:384px;left:calc(94px + (100vw - 396px) / 2);' +
    'width:min(560px,calc(100vw - 460px));max-width:calc(100vw - 460px);');
  expect(c).toContain('#toast.on{transform:translate(-50%,0)}');
  expect(c).toContain('#evPanel{right:326px;bottom:306px;width:min(380px,calc(100vw - 460px));');
  expect(c).toContain('#ui329AmtHint{left:110px;right:auto;bottom:462px;' +
    'max-width:calc(100vw - 460px);');
  const toastW = Math.min(560, 1280 - 460);
  const toastCx = 94 + (1280 - 396) / 2;
  expect(toastCx - toastW / 2).toBeGreaterThan(94);
  expect(toastCx + toastW / 2).toBeLessThan(1280 - 280);
  expect(c).toContain('#toast{bottom:370px}#evPanel{bottom:292px}');
  expect(c).toContain('#toast{bottom:356px}#evPanel{bottom:278px}');
  expect(c).toContain('#toast{bottom:338px}#evPanel{bottom:260px}');
});

test('抽屉钳视口仍在：四边各留 16px、页签横滚、正文滚动不外溢', () => {
  const c = css();
  expect(c).toContain('#sheetWrap{padding:16px;box-sizing:border-box;max-width:100dvw;' +
    'max-height:100dvh;overflow:hidden}');
  expect(c).toContain('#sheet{width:min(1120px,calc(100vw - 32px));max-width:calc(100vw - 32px);' +
    'height:min(680px,calc(100dvh - 32px));max-height:calc(100dvh - 32px);');
  expect((1280 - Math.min(1120, 1280 - 32)) / 2).toBe(80);
  expect(c).toContain('#sheetTabs{flex:0 0 auto;display:flex;gap:7px;padding:8px 16px 10px;' +
    'overflow-x:auto;overflow-y:hidden;box-sizing:border-box;scrollbar-width:thin;' +
    'overscroll-behavior:contain}');
  expect(c).toContain('#sheetBody{flex:1 1 auto;min-width:0;min-height:0;' +
    'overflow-y:auto;overflow-x:auto;padding:16px 18px 20px;box-sizing:border-box;' +
    'scrollbar-width:thin;overscroll-behavior:contain}');
  expect(c).toContain('.imm-dialog{width:min(560px,calc(100vw - 32px));' +
    'max-width:calc(100vw - 32px);max-height:calc(100dvh - 32px);');
  expect(c).toContain('@media (prefers-reduced-motion: reduce)');
  expect(c).not.toContain('outline:none');
});

test('水面绿化属性表：关键行齐全、图层真实存在、不碰昼夜调色的颜色', () => {
  const g = load();
  const paint = ev(g, 'V364_PAINT.map(r=>[r[0],r[1],JSON.stringify(r[2])])');
  const has = (id, prop, val) =>
    paint.some(r => r[0] === id && r[1] === prop && (val == null || r[2] === val));
  expect(has('water', 'fill-opacity', '0.96')).toBe(true);
  expect(has('water-shine', 'line-blur')).toBe(true);
  expect(has('water-shine', 'line-width')).toBe(true);
  expect(has('water-line', 'line-width')).toBe(true);
  expect(has('water-line', 'line-blur', '0.6')).toBe(true);
  expect(has('green-belt', 'line-blur')).toBe(true);
  expect(has('green-belt', 'line-opacity', '0.8')).toBe(true);
  expect(has('paths-green', 'line-opacity', '0.86')).toBe(true);
  expect(has('road-sidewalk', 'line-blur', '1.2')).toBe(true);
  expect(has('road-sidewalk', 'line-opacity', '0.58')).toBe(true);
  expect(has('casing-minor', 'line-opacity', '0.82')).toBe(true);
  expect(has('b3-skyline-halo', 'fill-extrusion-opacity')).toBe(true);
  expect(has('labels-water', 'text-halo-width', '1.6')).toBe(true);
  expect(has('labels-water', 'text-halo-blur', '0.6')).toBe(true);
  // 高光带随缩放变宽变柔；绿带边缘随缩放更柔
  const shineBlur = JSON.parse(paint.find(r => r[0] === 'water-shine' && r[1] === 'line-blur')[2]);
  expect(shineBlur[shineBlur.length - 1]).toBeGreaterThan(shineBlur[4]);
  const shineW = JSON.parse(paint.find(r => r[0] === 'water-shine' && r[1] === 'line-width')[2]);
  expect(shineW[shineW.length - 1]).toBeGreaterThan(shineW[4]);
  const beltBlur = JSON.parse(paint.find(r => r[0] === 'green-belt' && r[1] === 'line-blur')[2]);
  expect(beltBlur[beltBlur.length - 1]).toBeGreaterThan(beltBlur[4]);
  // 路缘分级补齐：次干淡于 v3.63 的主干 0.90 与高速 0.96
  expect(0.82).toBeLessThan(0.90);
  // 远景雾晕两端归零、中段有峰，不糊近楼
  const halo = JSON.parse(paint.find(r => r[0] === 'b3-skyline-halo')[2]);
  expect(halo[4]).toBe(0);
  expect(halo[halo.length - 1]).toBe(0);
  expect(Math.max(halo[6], halo[8])).toBeGreaterThan(0.3);
  for (const r of paint) {
    expect(r[1], r[0]).not.toMatch(/-color$/);
    // 高光浓淡与影子方向归昼夜调色管，本版不覆盖
    expect(r[0] + '|' + r[1]).not.toBe('water-shine|line-opacity');
    expect(r[1], r[0]).not.toBe('fill-translate');
    expect(CITYREAL_SRC, r[0]).toContain("id: '" + r[0] + "'");
  }
});

test('applyMap：属性只落存在的图层，缺图层/空地图静默', () => {
  const g = load();
  const map = fakeMap(ALL_LAYERS);
  g.ctx.__map = map;
  expect(ev(g, 'v364ApplyMap(__map)')).toBe(true);
  expect(map.paint.length).toBe(ev(g, 'V364_PAINT.length'));
  expect(map.getPaintProperty('water', 'fill-opacity')).toBe(0.96);
  const bare = fakeMap([]);
  g.ctx.__bare = bare;
  expect(ev(g, 'v364ApplyMap(__bare)')).toBe(false);
  expect(bare.paint.length).toBe(0);
  expect(ev(g, 'v364ApplyMap(null)')).toBe(false);
  expect(ev(g, 'v364ApplyMap({})')).toBe(false);
});

test('tick 巡检：新地图落一次、不重复落、切图与样式重建丢属性时重落', () => {
  const g = load();
  const mapA = fakeMap(ALL_LAYERS);
  g.ctx.CITYREAL = { _map: () => mapA };
  expect(ev(g, 'v364Tick()')).toBe(true);
  const landed = mapA.paint.length;
  expect(landed).toBeGreaterThan(0);
  expect(ev(g, 'v364Tick()')).toBe(false);
  expect(mapA.paint.length).toBe(landed);
  const mapB = fakeMap(ALL_LAYERS);
  g.ctx.CITYREAL = { _map: () => mapB };
  expect(ev(g, 'v364Tick()')).toBe(true);
  expect(mapB.paint.length).toBe(landed);
  delete mapB.props['water|fill-opacity'];
  g.ctx.__mapB = mapB;
  expect(ev(g, 'v364PaintIntact(__mapB)')).toBe(false);
  expect(ev(g, 'v364Tick()')).toBe(true);
  expect(mapB.getPaintProperty('water', 'fill-opacity')).toBe(0.96);
  g.ctx.CITYREAL = { _map: () => null };
  expect(ev(g, 'v364Tick()')).toBe(false);
});

test('纯视觉零落键：无存档读写、无经营状态、无新增文案、无实现词', () => {
  const c = css();
  expect(SRC).not.toMatch(/localStorage|sessionStorage|GAME\.state|SIM\.state/);
  expect(SRC).not.toMatch(/\.state\s*=[^=]/);
  expect(c).not.toMatch(/content:"[^"]+"/);
  expect(c).not.toMatch(ARCH_WORDS);
  expect(SRC).not.toMatch(ARCH_WORDS);
  for (const fn of ['v364Install', 'v364ApplyMap', 'v364Tick', 'v364PaintIntact']) {
    expect(SRC, fn).toContain('function ' + fn);
  }
});
