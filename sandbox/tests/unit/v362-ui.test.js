/* twin v3.62 · 地图纵深与四边零重叠（ui-deep-v362.js）：
 * 绿化街道细节（树冠/绿带/人行道/绿道/斑马线/路灯/地名光晕）
 * + 主界面四边与抽屉页零重叠零裁切：胶囊托盘避开左导航、
 * 顶栏广州/配送完整、左导航底边完整、右下按钮完整、
 * 右面板底卡四边留白、抽屉钳进视口内部滚动，五档宽度。
 * 只断言样式注入、无重叠定位、地图属性落点与真实依据，
 * 不改经营数值、不落存档键、开局零变化。 */
import { test, expect } from 'vitest';
import { createContext, runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const SRC = fs.readFileSync(path.join(SB, 'ui-deep-v362.js'), 'utf8');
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
  runInContext(SRC, ctx, { filename: 'ui-deep-v362.js' });
  return { ctx, head, body, timers };
}
const ev = (g, code) => runInContext(code, g.ctx);
const css = () => ev(load(), 'V362_CSS');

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
const ALL_LAYERS = ['trees', 'crowns', 'tree-canopy', 'green-belt',
  'road-sidewalk', 'paths-green', 'road-crossing', 'street-lamp',
  'labels-places', 'labels-roads', 'labels-pois'];

test('样式注入且 install 幂等：只挂一份样式、只起一个巡检', () => {
  const g = load();
  const styles = () => g.head.children.filter(c => c.id === 'v362-style');
  expect(styles().length).toBe(1);
  expect(styles()[0].textContent).toBe(ev(g, 'V362_CSS'));
  expect(ev(g, 'v362Install()')).toBe(true);
  expect(ev(g, 'v362Install()')).toBe(true);
  expect(styles().length).toBe(1);
  expect(g.timers.length).toBe(1);
  expect(g.timers[0][1]).toBe(1500);
  expect(SRC.match(/function v362Install/g).length).toBe(1);
});

test('壳层网格零撑界：轨道 minmax(0,1fr)、子项 min 尺寸归零', () => {
  const c = css();
  expect(c).toContain('@media (min-width:961px){#twin{--v362-rail:94px;--v362-city:302px;' +
    'grid-template-columns:var(--v362-rail) minmax(0,1fr) var(--v362-city);' +
    'grid-template-rows:60px minmax(0,1fr) 172px 50px}}');
  expect(c).toContain('#twin>*{min-width:0;min-height:0;box-sizing:border-box}');
  expect(c).toContain('#center{position:relative!important;z-index:1;min-width:0;' +
    'min-height:0;overflow:hidden}');
  // 几何算术：导航列 94 + 托盘 left 16 = 起始 x 110，导航盒右边缘 94，留白 16
  const railCol = Number(c.match(/--v362-rail:(\d+)px/)[1]);
  const trayLeft = Number(c.match(/#districts\{[^}]*left:(\d+)px!important/)[1]);
  expect(railCol).toBe(94);
  expect(railCol + trayLeft).toBe(110);
  expect(railCol + trayLeft).toBeGreaterThan(railCol);
});

test('顶栏右上完整：真类名 .tchip 日期天气不缩、广州/配送不缩、品牌数字让位', () => {
  const c = css();
  // 菜单与角标不被剪，防溢出靠收缩分工，不靠裁切
  expect(c).toContain('#top{position:relative;z-index:50;display:flex;align-items:center;' +
    'flex-wrap:nowrap;overflow:visible;gap:8px;padding:0 12px');
  expect(c).toContain('#top>*{min-width:0;box-sizing:border-box}');
  // 日期天气真类名 .tchip（旧 .clock/.date 在真 DOM 不存在，一并保留）
  expect(c).toContain('#top .tchip,#top .clock,#top .date,#top .weather{' +
    'flex:0 0 auto;white-space:nowrap;overflow:visible;text-overflow:clip');
  expect(c).toContain('border-radius:999px'); // 玻璃芯片
  expect(c).toContain('font-variant-numeric:tabular-nums');
  // 品牌/经营数字/声望收缩省略，不挤日期天气与按钮
  expect(c).toContain('#top .brand{flex:0 1 auto;min-width:0;overflow:hidden}');
  expect(c).toContain('#top .sp{flex:1 1 0;min-width:0}');
  expect(c).toContain('#top .tstat{flex:0 1 auto;min-width:0;overflow:hidden}');
  expect(c).toContain('#top .tstat .k,#top .tstat .v,#top .tstat .l{white-space:nowrap;' +
    'overflow:hidden;text-overflow:ellipsis}');
  expect(c).toContain('@media (max-width:1600px){#top #immPrestige{display:none!important}}');
  // 全部按钮含最末的广州/配送 #dmCtl 不收缩、完整可见
  expect(c).toContain('#top .tbtn{flex:0 0 auto;width:44px;min-width:44px;height:44px');
  expect(c).toContain('#top #dmCtl{flex:0 0 auto;display:flex;gap:6px');
  expect(c).toContain('#top #dmCtl .tbtn{width:auto;min-width:44px;padding:0 10px;white-space:nowrap}');
  // 城市菜单钳进视口、内部滚动，不被顶栏剪掉
  expect(c).toContain('#dmCityMenu{max-width:min(260px,calc(100vw - 24px));' +
    'max-height:calc(100dvh - 84px);overflow-y:auto;overflow-x:hidden');
  // 旧病灶不得复活：全子项不收缩会把广州/配送挤出右边缘
  expect(c).not.toContain('#top>*{flex-shrink:0}');
});

test('左上胶囊不压导航：托盘在地图区内换行、定高胶囊、超高内部滚动', () => {
  const c = css();
  expect(c).toContain('#districts{position:absolute;top:12px!important;left:16px!important;right:auto;');
  expect(c).toContain('z-index:5;display:flex;flex-wrap:wrap;align-items:flex-start;' +
    'align-content:flex-start;gap:7px;box-sizing:border-box;height:auto;');
  expect(c).toContain('max-width:min(680px,calc(100% - 32px));max-height:calc(100% - 96px);');
  expect(c).toContain('overflow-y:auto;overflow-x:hidden');
  expect(c).toContain('backdrop-filter:blur(14px) saturate(1.24)');
  // 胶囊定高 44，不再被拉成高椭圆叠排
  expect(c).toContain('#districts button{flex:0 0 auto;display:inline-flex;align-items:center;' +
    'justify-content:center;white-space:nowrap;height:44px;min-height:44px;max-height:44px');
  expect(c).toContain('#districts button.on{background:linear-gradient(160deg,#FFD98A,#F5A83D)!important');
  // 地图工具条/商圈卡同样只在地图区内
  expect(c).toContain('#mapTools{left:16px;bottom:12px;right:auto;max-width:calc(100% - 32px);');
  expect(c).toContain('#tradeCard{width:min(224px,calc(100% - 32px));max-height:calc(100% - 32px);');
  // 分层：顶栏 > 左导航 > 右面板/动态条 > 胶囊托盘 > 地图区
  const z = sel => Number(c.match(new RegExp(sel + '\\{[^}]*z-index:(\\d+)'))[1]);
  expect(z('#top')).toBeGreaterThan(z('#rail'));
  expect(z('#rail')).toBeGreaterThan(z('#districts'));
});

test('左导航底部完整：只占中间行、四边留白、内部滚动、按钮收紧', () => {
  const c = css();
  expect(c).toContain('#rail{position:relative;z-index:30;margin:12px 0 10px 12px;' +
    'padding:10px 7px 12px;overflow-y:auto;overflow-x:hidden;scrollbar-width:thin}');
  expect(c).toContain('#rail button{width:100%}');
  expect(c).toContain('#rail button{flex:0 0 auto;min-height:44px;padding:6px 2px;gap:3px;');
  expect(c).toContain('#rail button:hover{transform:none}'); // 不再右移压胶囊
  expect(c).toContain('#rail .grow{flex:1 0 8px;min-height:8px}');
  // 矮屏：行高与按钮同步收，13 颗一屏放完（800 高：中间行 548-边距 18=530，
  // 13×36+13×2 间隔+18 内距+8 伸缩=520<530；900 高走 980 档同理）
  expect(c).toContain('@media (max-height:860px) and (min-width:961px){' +
    '#twin{grid-template-rows:56px minmax(0,1fr) 148px 46px}');
  expect(c).toContain('#rail button{min-height:36px;padding:4px 2px;gap:2px}');
  expect(c).toContain('@media (max-height:980px) and (min-width:961px){' +
    '#twin{grid-template-rows:58px minmax(0,1fr) 160px 48px}');
  expect(c).toContain('#rail button .sub{display:none}');
  expect(c).toContain('@media (max-height:700px) and (min-width:961px){' +
    '#twin{grid-template-rows:54px minmax(0,1fr) 132px 44px}');
});

test('右面板与底卡四边留白：内部滚动、行内不撑宽、悬停不压邻卡', () => {
  const c = css();
  expect(c).toContain('#cityPanel{position:relative;z-index:20;margin:12px 12px 10px 0;' +
    'padding:14px;overflow-y:auto;overflow-x:hidden;scrollbar-width:thin}');
  expect(c).toContain('#cityPanel .cs{white-space:normal;gap:8px}');
  expect(c).toContain('#cityPanel .ring{flex:1 1 0;min-width:0}');
  expect(c).toContain('#cityPanel .cpRow b{flex:0 0 auto;white-space:nowrap;text-align:right}');
  expect(c).toContain('#bottom{display:grid;gap:10px;padding:4px 12px 10px;' +
    'grid-template-columns:minmax(0,1.35fr) minmax(0,1.15fr) minmax(0,1fr) minmax(0,.92fr)}');
  expect(c).toContain('#bottom .bcard{overflow-y:auto;overflow-x:hidden;padding:12px 14px');
  expect(c).toContain('#bottom .bcard:hover{transform:none}');
  expect(c).toContain('#bottom .kpi3{flex:1 1 0;min-width:0;box-sizing:border-box}');
  expect(c).toContain('#bottom .rankRow .rn{min-width:0;overflow:hidden;' +
    'text-overflow:ellipsis;white-space:nowrap}');
  // 右下新机会按钮完整：卡内留白、按钮不收缩
  expect(c).toContain('#oppCard .ov{padding:12px 14px 14px;box-sizing:border-box}');
  expect(c).toContain('#oppCard .ot,#oppCard .od,#oppCard .ob{flex:0 0 auto}');
  expect(c).toContain('#oppCard .ob{margin-top:8px;max-width:100%;white-space:nowrap}');
});

test('右下动态条完整：去两端遮罩、文字省略、按钮不收缩', () => {
  const c = css();
  expect(c).toContain('#ticker{position:relative;z-index:20;display:flex;align-items:center;' +
    'gap:10px;padding:0 12px;overflow:hidden;box-sizing:border-box;min-width:0;' +
    '-webkit-mask-image:none;mask-image:none}');
  expect(c).toContain('#tickTxt{flex:1 1 0;min-width:0;overflow:hidden;' +
    'text-overflow:ellipsis;white-space:nowrap}');
  expect(c).toContain('#ticker .tkBtn{flex:0 0 auto;white-space:nowrap;height:42px;min-height:42px;');
  expect(c).toContain('#ticker .spd{flex:0 0 auto;white-space:nowrap}');
  expect(c).toContain('#ticker .spd button{height:42px;min-height:42px;min-width:42px;');
  expect(c).not.toMatch(/mask-image:linear-gradient/);
});

test('浮层不压面板：提示条居地图列、金额提示挪左下、事件面板避右列', () => {
  const c = css();
  expect(c).toContain('#toast{top:auto;bottom:238px;left:calc(94px + (100vw - 396px) / 2);' +
    'width:min(560px,calc(100vw - 460px));max-width:calc(100vw - 460px);');
  expect(c).toContain('#toast.on{transform:translate(-50%,0)}');
  expect(c).toContain('#evPanel{right:326px;bottom:238px;width:min(380px,calc(100vw - 460px));');
  expect(c).toContain('#ui329AmtHint{left:110px;right:auto;bottom:302px;' +
    'max-width:calc(100vw - 460px);');
  // 1280 宽算术：提示条宽 560 居地图列中心 536，左右 256..816，
  // 不碰导航列（<94）与右列（>978）；金额提示起始 110 在地图区内
  const toastW = Math.min(560, 1280 - 460);
  const toastCx = 94 + (1280 - 396) / 2;
  expect(toastCx - toastW / 2).toBeGreaterThan(94);
  expect(toastCx + toastW / 2).toBeLessThan(1280 - 302);
});

test('抽屉页零溢出：钳进视口、页签横滚、正文滚动、网格宽表不撑界', () => {
  const c = css();
  expect(c).toContain('#sheetWrap{padding:16px;box-sizing:border-box}');
  expect(c).toContain('#sheet{width:min(1120px,calc(100vw - 32px));max-width:calc(100vw - 32px);' +
    'height:min(680px,calc(100dvh - 32px));max-height:calc(100dvh - 32px);');
  expect(c).toContain('#sheet .sh .st{flex:0 1 auto;white-space:nowrap;overflow:hidden;' +
    'text-overflow:ellipsis}');
  expect(c).toContain('#sheet .sh .x{flex:0 0 auto;white-space:nowrap}');
  expect(c).toContain('#sheetTabs{flex:0 0 auto;display:flex;gap:7px;padding:8px 16px 10px;' +
    'overflow-x:auto;overflow-y:hidden;');
  expect(c).toContain('#sheetTabs button{flex:0 0 auto;white-space:nowrap;min-height:40px;');
  expect(c).toContain('#sheetBody{flex:1 1 auto;min-width:0;min-height:0;' +
    'overflow-y:auto;overflow-x:auto;padding:16px 18px 20px;');
  expect(c).toContain('#sheetBody *:not(table):not(thead):not(tbody):not(tr):not(td):not(th){min-width:0}');
  expect(c).toContain('#sheetBody .grid2{grid-template-columns:minmax(0,1.5fr) minmax(0,1fr)}');
  expect(c).toContain('grid-template-columns:repeat(auto-fit,minmax(min(240px,100%),1fr))');
  expect(c).toContain('#sheetBody .wbNav{flex:0 1 148px;min-width:0;max-height:100%;' +
    'overflow-y:auto;overflow-x:hidden}');
  expect(c).toContain('.imm-dialog{width:min(560px,calc(100vw - 32px));' +
    'max-width:calc(100vw - 32px);max-height:calc(100dvh - 32px);');
  expect(c).toContain('#twin-start-screen>*{max-width:calc(100vw - 32px);box-sizing:border-box}');
});

test('五档宽度自适应：1920/1440/1280/1024/860 先收间距副标签不裁按钮', () => {
  const c = css();
  expect(c).toContain('@media (min-width:1920px)');
  for (const w of [1440, 1280, 1024, 860]) {
    expect(c, String(w)).toContain('@media (max-width:' + w + 'px)');
  }
  expect(c).toContain('@media (min-width:1920px){#twin{--v362-city:320px}');
  expect(c).toContain('#districts{left:20px!important;max-width:min(760px,calc(100% - 40px))}');
  expect(c).toContain('@media (max-width:1440px) and (min-width:961px){#twin{--v362-city:292px}');
  expect(c).toContain('#districts{max-width:min(620px,calc(100% - 28px))}');
  expect(c).toContain('#top .brand .bm,#top .brand .bs{display:none}');
  expect(c).toContain('#districts{left:14px!important;max-width:min(600px,calc(100% - 28px));padding:7px}');
  expect(c).toContain('#districts button{padding:6px 12px;font-size:12px}');
  expect(c).toContain('@media (max-width:1280px) and (min-width:961px){#twin{--v362-city:280px}}');
  expect(c).toContain('#top .tstat .l{display:none}');
  expect(c).toContain('#districts{top:10px!important;left:12px!important;' +
    'max-width:calc(100% - 24px);max-height:46%;padding:7px}');
  expect(c).toContain('#top .brand{max-width:96px}');
  expect(c).toContain('#districts{gap:6px}#districts button{padding:5px 9px;font-size:11px}');
  // 窄屏只收字号内边距与副标签，不隐藏/裁剪日期天气与广州/配送
  expect(c).not.toMatch(/#top \.(tchip|clock|date|weather)\{[^}]*display:none/);
  expect(c).not.toMatch(/#dmCtl[^{]*\{[^}]*display:none/);
  expect(c).toContain('@media (prefers-reduced-motion: reduce)');
  expect(c).toContain('transition:none!important');
  expect(c).not.toContain('outline:none');
});

test('绿化街道属性表：关键行齐全、图层真实存在、不碰昼夜调色的颜色', () => {
  const g = load();
  const paint = ev(g, 'V362_PAINT.map(r=>[r[0],r[1],JSON.stringify(r[2])])');
  const has = (id, prop, val) =>
    paint.some(r => r[0] === id && r[1] === prop && (val == null || r[2] === val));
  expect(has('trees', 'circle-stroke-width', '1.2')).toBe(true);
  expect(has('trees', 'circle-radius')).toBe(true);
  expect(has('crowns', 'fill-extrusion-vertical-gradient', 'true')).toBe(true);
  expect(has('tree-canopy', 'fill-extrusion-vertical-gradient', 'true')).toBe(true);
  expect(has('green-belt', 'line-width')).toBe(true);
  expect(has('road-sidewalk', 'line-opacity', '0.58')).toBe(true);
  expect(has('paths-green', 'line-opacity', '0.86')).toBe(true);
  expect(has('road-crossing', 'line-dasharray', '[0.38,5.2]')).toBe(true);
  expect(has('street-lamp', 'circle-stroke-width', '0.9')).toBe(true);
  expect(has('labels-places', 'text-halo-width', '1.4')).toBe(true);
  expect(has('labels-roads', 'text-halo-width', '1.2')).toBe(true);
  expect(has('labels-pois', 'text-halo-width', '1.3')).toBe(true);
  // 树冠半径随缩放递增且比旧值更饱满（旧 16.5 级为 9.2）
  const radius = JSON.parse(paint.find(r => r[0] === 'trees' && r[1] === 'circle-radius')[2]);
  expect(radius[radius.length - 1]).toBeGreaterThan(9.2);
  for (const r of paint) {
    // 颜色/明暗归昼夜调色管，本版不覆盖，免得三态打架
    expect(r[1], r[0]).not.toMatch(/-color$/);
    expect(CITYREAL_SRC, r[0]).toContain("id: '" + r[0] + "'");
  }
});

test('applyMap：属性只落存在的图层，缺图层/空地图静默', () => {
  const g = load();
  const map = fakeMap(ALL_LAYERS);
  g.ctx.__map = map;
  expect(ev(g, 'v362ApplyMap(__map)')).toBe(true);
  expect(map.paint.length).toBe(ev(g, 'V362_PAINT.length'));
  expect(map.getPaintProperty('trees', 'circle-stroke-width')).toBe(1.2);
  const bare = fakeMap([]);
  g.ctx.__bare = bare;
  expect(ev(g, 'v362ApplyMap(__bare)')).toBe(false);
  expect(bare.paint.length).toBe(0);
  expect(ev(g, 'v362ApplyMap(null)')).toBe(false);
  expect(ev(g, 'v362ApplyMap({})')).toBe(false);
});

test('tick 巡检：新地图落一次、不重复落、切图与样式重建丢属性时重落', () => {
  const g = load();
  const mapA = fakeMap(ALL_LAYERS);
  g.ctx.CITYREAL = { _map: () => mapA };
  expect(ev(g, 'v362Tick()')).toBe(true);
  const landed = mapA.paint.length;
  expect(landed).toBeGreaterThan(0);
  expect(ev(g, 'v362Tick()')).toBe(false);
  expect(mapA.paint.length).toBe(landed);
  const mapB = fakeMap(ALL_LAYERS);
  g.ctx.CITYREAL = { _map: () => mapB };
  expect(ev(g, 'v362Tick()')).toBe(true);
  expect(mapB.paint.length).toBe(landed);
  // 同一地图样式重建丢了属性：查落点发现后重落
  delete mapB.props['trees|circle-stroke-width'];
  g.ctx.__mapB = mapB;
  expect(ev(g, 'v362PaintIntact(__mapB)')).toBe(false);
  expect(ev(g, 'v362Tick()')).toBe(true);
  expect(mapB.getPaintProperty('trees', 'circle-stroke-width')).toBe(1.2);
  g.ctx.CITYREAL = { _map: () => null };
  expect(ev(g, 'v362Tick()')).toBe(false);
});

test('拼版标记：起止标记成对，供集成组注册区块', () => {
  const start = '/* ================= 地图纵深与顶栏防重叠 v3.62（sandbox/ui-deep-v362.js） =================';
  expect(SRC.startsWith(start)).toBe(true);
  expect(SRC.trimEnd().endsWith(
    '/* ================= 地图纵深与顶栏防重叠结束 v3.62 ================= */')).toBe(true);
});

test('纯视觉零落键：无存档读写、无经营状态、无新增文案、无实现词', () => {
  const c = css();
  expect(SRC).not.toMatch(/localStorage|sessionStorage|GAME\.state|SIM\.state/);
  expect(SRC).not.toMatch(/\.state\s*=[^=]/);
  expect(c).not.toMatch(/content:"[^"]+"/);
  expect(c).not.toMatch(ARCH_WORDS);
  for (const fn of ['v362Install', 'v362ApplyMap', 'v362Tick', 'v362PaintIntact']) {
    expect(SRC, fn).toContain('function ' + fn);
  }
});
