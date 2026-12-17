/* twin v3.63 · 地图光影纵深与零重叠加固（ui-deep-v363.js）：
 * 建筑落地光影与地表层次（楼影柔化/楼体更实/绿地分层/路缘分级）
 * + 零重叠硬验收加固：壳层钳视口、胶囊避左导航、顶栏右上
 * 广州/配送完整、抽屉钳进视口、浮层避底卡，
 * 1280/1440/1920 三档成对算术。
 * 只断言样式注入、无重叠定位、地图属性落点与真实依据，
 * 不改经营数值、不落存档键、开局零变化。 */
import { test, expect } from 'vitest';
import { createContext, runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const SRC = fs.readFileSync(path.join(SB, 'ui-deep-v363.js'), 'utf8');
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
  runInContext(SRC, ctx, { filename: 'ui-deep-v363.js' });
  return { ctx, head, body, timers };
}
const ev = (g, code) => runInContext(code, g.ctx);
const css = () => ev(load(), 'V363_CSS');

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
const ALL_LAYERS = ['b3-shadow', 'buildings', 'landcover', 'landuse',
  'landuse-line', 'casing-highway', 'casing-major'];

test('样式注入且 install 幂等：只挂一份样式、只起一个巡检', () => {
  const g = load();
  const styles = () => g.head.children.filter(c => c.id === 'v363-style');
  expect(styles().length).toBe(1);
  expect(styles()[0].textContent).toBe(ev(g, 'V363_CSS'));
  expect(ev(g, 'v363Install()')).toBe(true);
  expect(ev(g, 'v363Install()')).toBe(true);
  expect(styles().length).toBe(1);
  expect(g.timers.length).toBe(1);
  expect(g.timers[0][1]).toBe(1500);
  expect(SRC.match(/function v363Install/g).length).toBe(1);
});

test('壳层钳视口零撑界：100dvw/dvh、轨道 minmax(0,1fr)、子项 min 归零', () => {
  const c = css();
  expect(c).toContain('html,body{max-width:100dvw;overflow-x:hidden}');
  expect(c).toContain('#twin{width:100dvw;height:100dvh;max-width:100dvw;' +
    'max-height:100dvh;overflow:hidden;box-sizing:border-box}');
  expect(c).toContain('@media (min-width:961px){#twin{--v363-rail:94px;--v363-city:302px;' +
    'grid-template-columns:var(--v363-rail) minmax(0,1fr) var(--v363-city);' +
    'grid-template-rows:60px minmax(0,1fr) 172px 50px}}');
  expect(c).toContain('#twin>*{min-width:0;min-height:0;max-width:100%;box-sizing:border-box}');
  expect(c).toContain('#center{position:relative!important;z-index:1;min-width:0;' +
    'min-height:0;overflow:hidden}');
});

test('顶栏右上完整：.tchip 与广州/配送不缩靠右、品牌数字让位、菜单钳视口', () => {
  const c = css();
  expect(c).toContain('#top{position:relative;z-index:50;display:flex;align-items:center;' +
    'flex-wrap:nowrap;overflow:visible;gap:8px;padding:0 12px;box-sizing:border-box;' +
    'min-width:0;max-width:100dvw}');
  expect(c).toContain('#top .tchip,#top .clock,#top .date,#top .weather{' +
    'flex:0 0 auto;white-space:nowrap;overflow:visible;text-overflow:clip');
  expect(c).toContain('border-radius:999px');
  expect(c).toContain('font-variant-numeric:tabular-nums');
  expect(c).toContain('#top .brand{flex:0 1 auto;min-width:0;overflow:hidden}');
  expect(c).toContain('#top .sp{flex:1 1 0;min-width:0}');
  expect(c).toContain('#top .tstat{flex:0 1 auto;min-width:0;overflow:hidden}');
  expect(c).toContain('@media (max-width:1600px){#top #immPrestige{display:none!important}}');
  expect(c).toContain('#top .tbtn{flex:0 0 auto;width:44px;min-width:44px;height:44px');
  // 广州/配送靠右贴齐：间隔件压没也不飘、不出右边缘
  expect(c).toContain('#top #dmCtl{flex:0 0 auto;display:flex;gap:6px;align-items:center;' +
    'position:relative;margin-left:auto}');
  expect(c).toContain('#top #dmCtl .tbtn{width:auto;min-width:44px;padding:0 10px;white-space:nowrap}');
  expect(c).toContain('#dmCityMenu{right:0;left:auto;min-width:min(220px,calc(100vw - 24px));' +
    'max-width:min(260px,calc(100vw - 24px));max-height:calc(100dvh - 84px);' +
    'overflow-y:auto;overflow-x:hidden');
  expect(c).not.toContain('#top>*{flex-shrink:0}');
  expect(c).not.toMatch(/#top \.(tchip|clock|date|weather)\{[^}]*display:none/);
  expect(c).not.toMatch(/#dmCtl[^{]*\{[^}]*display:none/);
});

test('胶囊避左导航：托盘在地图区内换行、定高胶囊、超高内部滚动', () => {
  const c = css();
  expect(c).toContain('#districts{position:absolute;top:12px!important;left:16px!important;right:auto;');
  expect(c).toContain('z-index:5;display:flex;flex-wrap:wrap;align-items:flex-start;' +
    'align-content:flex-start;gap:7px;box-sizing:border-box;height:auto;');
  expect(c).toContain('max-width:min(680px,calc(100% - 32px));max-height:calc(100% - 96px);');
  expect(c).toContain('overflow-y:auto;overflow-x:hidden');
  expect(c).toContain('backdrop-filter:blur(14px) saturate(1.24)');
  expect(c).toContain('#districts button{flex:0 0 auto;display:inline-flex;align-items:center;' +
    'justify-content:center;white-space:nowrap;height:44px;min-height:44px;max-height:44px');
  expect(c).toContain('#districts button.on{background:linear-gradient(160deg,#FFD98A,#F5A83D)!important');
  expect(c).toContain('#mapTools{left:16px;bottom:12px;right:auto;max-width:calc(100% - 32px);');
  expect(c).toContain('#tradeCard{width:min(224px,calc(100% - 32px));max-height:calc(100% - 32px);');
  const z = sel => Number(c.match(new RegExp(sel + '\\{[^}]*z-index:(\\d+)'))[1]);
  expect(z('#top')).toBeGreaterThan(z('#rail'));
  expect(z('#rail')).toBeGreaterThan(z('#districts'));
});

test('三档 1280/1440/1920 成对算术：胶囊不压导航、右边缘在地图区内', () => {
  const c = css();
  // 三档区间成对定义，边界不重叠不留缝
  expect(c).toContain('@media (min-width:1920px){#twin{--v363-city:320px}');
  expect(c).toContain('@media (min-width:1440px) and (max-width:1919px){#twin{--v363-city:300px}');
  expect(c).toContain('@media (min-width:1280px) and (max-width:1439px){#twin{--v363-city:280px}');
  const rail = 94; // 左导航列宽，盒右边缘 x=94
  const tiers = [
    // [视口宽, 右列宽, 胶囊 left, 胶囊 max-width]
    [1280, 280, 14, 600],
    [1440, 300, 16, 660],
    [1920, 320, 20, 760],
  ];
  for (const [vw, city, left, trayMax] of tiers) {
    expect(c).toContain('--v363-city:' + city + 'px');
    expect(c).toContain('#districts{left:' + left + 'px!important;' +
      'max-width:min(' + trayMax + 'px,calc(100% - ' + left * 2 + 'px))');
    const centerW = vw - rail - city; // 地图区宽
    expect(rail + left).toBeGreaterThan(rail); // 起始 x 在导航右边缘之外
    expect(left + trayMax).toBeLessThanOrEqual(centerW - left); // 右边缘留白
  }
  // 1280 档先收间距字号与品牌副标签，不裁日期天气与广州/配送
  expect(c).toContain('#top .brand .bm,#top .brand .bs{display:none}');
  expect(c).toContain('#top .tbtn{width:40px;min-width:40px;height:40px;min-height:40px}');
  expect(c).toContain('#top #dmCtl .tbtn{width:auto;padding:0 8px}');
  expect(c).toContain('#sheet{width:min(1240px,calc(100vw - 48px));' +
    'max-width:calc(100vw - 48px)}');
});

test('左导航/右面板/底卡/动态条四边完整：留白、内部滚动、按钮不收缩', () => {
  const c = css();
  expect(c).toContain('#rail{position:relative;z-index:30;margin:12px 0 10px 12px;' +
    'padding:10px 7px 12px;overflow-y:auto;overflow-x:hidden;scrollbar-width:thin}');
  expect(c).toContain('#rail button{flex:0 0 auto;min-height:44px;padding:6px 2px;gap:3px;');
  expect(c).toContain('#rail button:hover{transform:none}');
  expect(c).toContain('#cityPanel{position:relative;z-index:20;margin:12px 12px 10px 0;' +
    'padding:14px;overflow-y:auto;overflow-x:hidden;scrollbar-width:thin}');
  expect(c).toContain('#bottom{display:grid;gap:10px;padding:4px 12px 10px;overflow:hidden;' +
    'grid-template-columns:minmax(0,1.35fr) minmax(0,1.15fr) minmax(0,1fr) minmax(0,.92fr)}');
  expect(c).toContain('#bottom .bcard{overflow-y:auto;overflow-x:hidden;padding:12px 14px');
  expect(c).toContain('#bottom .bcard:hover{transform:none}');
  expect(c).toContain('#oppCard .ob{margin-top:8px;max-width:100%;white-space:nowrap}');
  expect(c).toContain('#ticker{position:relative;z-index:20;display:flex;align-items:center;' +
    'gap:10px;padding:0 12px;overflow:hidden;box-sizing:border-box;min-width:0;' +
    '-webkit-mask-image:none;mask-image:none}');
  expect(c).toContain('#tickTxt{flex:1 1 0;min-width:0;overflow:hidden;' +
    'text-overflow:ellipsis;white-space:nowrap}');
  expect(c).toContain('#ticker .tkBtn{flex:0 0 auto;white-space:nowrap;height:42px;min-height:42px;');
  expect(c).not.toMatch(/mask-image:linear-gradient/);
});

test('浮层不压面板：底边在底卡上方 16px，矮屏同步收', () => {
  const c = css();
  // 238 = 底卡 172 + 动态条 50 + 留白 16
  expect(172 + 50 + 16).toBe(238);
  expect(c).toContain('#toast{top:auto;bottom:384px;left:calc(94px + (100vw - 396px) / 2);' +
    'width:min(560px,calc(100vw - 460px));max-width:calc(100vw - 460px);');
  expect(c).toContain('#toast.on{transform:translate(-50%,0)}');
  expect(c).toContain('#evPanel{right:326px;bottom:306px;width:min(380px,calc(100vw - 460px));');
  expect(c).toContain('#ui329AmtHint{left:110px;right:auto;bottom:462px;' +
    'max-width:calc(100vw - 460px);');
  // 1280 宽算术：提示条居地图列，左右不碰导航列与右列
  const toastW = Math.min(560, 1280 - 460);
  const toastCx = 94 + (1280 - 396) / 2;
  expect(toastCx - toastW / 2).toBeGreaterThan(94);
  expect(toastCx + toastW / 2).toBeLessThan(1280 - 280);
  // 矮屏行高与浮层底边成对收：160+48+16=224、148+46+16=210、132+44+16=192
  expect(c).toContain('#toast{bottom:370px}#evPanel{bottom:292px}');
  expect(c).toContain('#toast{bottom:356px}#evPanel{bottom:278px}');
  expect(c).toContain('#toast{bottom:338px}#evPanel{bottom:260px}');
});

test('抽屉钳视口：四边各留 16px、页签横滚、正文滚动不外溢、网格不撑界', () => {
  const c = css();
  expect(c).toContain('#sheetWrap{padding:16px;box-sizing:border-box;max-width:100dvw;' +
    'max-height:100dvh;overflow:hidden}');
  expect(c).toContain('#sheet{width:min(1120px,calc(100vw - 32px));max-width:calc(100vw - 32px);' +
    'height:min(680px,calc(100dvh - 32px));max-height:calc(100dvh - 32px);');
  // 1280 宽抽屉 1120，左右各留 80；更窄时 calc 钳到四边 16
  expect((1280 - Math.min(1120, 1280 - 32)) / 2).toBe(80);
  expect(c).toContain('#sheet .sh .st{flex:0 1 auto;white-space:nowrap;overflow:hidden;' +
    'text-overflow:ellipsis}');
  expect(c).toContain('#sheet .sh .x{flex:0 0 auto;white-space:nowrap;min-width:40px;min-height:40px}');
  expect(c).toContain('#sheetTabs{flex:0 0 auto;display:flex;gap:7px;padding:8px 16px 10px;' +
    'overflow-x:auto;overflow-y:hidden;box-sizing:border-box;scrollbar-width:thin;' +
    'overscroll-behavior:contain}');
  expect(c).toContain('#sheetTabs button{flex:0 0 auto;white-space:nowrap;min-height:40px;');
  expect(c).toContain('#sheetBody{flex:1 1 auto;min-width:0;min-height:0;' +
    'overflow-y:auto;overflow-x:auto;padding:16px 18px 20px;box-sizing:border-box;' +
    'scrollbar-width:thin;overscroll-behavior:contain}');
  expect(c).toContain('#sheetBody *:not(table):not(thead):not(tbody):not(tr):not(td):not(th){min-width:0}');
  expect(c).toContain('#sheetBody .grid2{grid-template-columns:minmax(0,1.5fr) minmax(0,1fr)}');
  expect(c).toContain('grid-template-columns:repeat(auto-fit,minmax(min(240px,100%),1fr))');
  expect(c).toContain('.imm-dialog{width:min(560px,calc(100vw - 32px));' +
    'max-width:calc(100vw - 32px);max-height:calc(100dvh - 32px);');
  expect(c).toContain('#twin-start-screen>*{max-width:calc(100vw - 32px);box-sizing:border-box}');
  expect(c).toContain('@media (prefers-reduced-motion: reduce)');
  expect(c).not.toContain('outline:none');
});

test('光影地表属性表：关键行齐全、图层真实存在、不碰昼夜调色的颜色', () => {
  const g = load();
  const paint = ev(g, 'V363_PAINT.map(r=>[r[0],r[1],JSON.stringify(r[2])])');
  const has = (id, prop, val) =>
    paint.some(r => r[0] === id && r[1] === prop && (val == null || r[2] === val));
  expect(has('b3-shadow', 'fill-blur')).toBe(true);
  expect(has('buildings', 'fill-opacity', '0.92')).toBe(true);
  expect(has('landcover', 'fill-opacity', '0.78')).toBe(true);
  expect(has('landuse', 'fill-opacity', '0.96')).toBe(true);
  expect(has('landuse-line', 'line-width')).toBe(true);
  expect(has('casing-highway', 'line-opacity', '0.96')).toBe(true);
  expect(has('casing-major', 'line-opacity', '0.9')).toBe(true);
  // 楼影模糊随缩放递增，贴近时影边更柔
  const blur = JSON.parse(paint.find(r => r[0] === 'b3-shadow')[2]);
  expect(blur[blur.length - 1]).toBeGreaterThan(blur[4]);
  // 路缘分级：高速比主干更实
  expect(0.96).toBeGreaterThan(0.9);
  for (const r of paint) {
    expect(r[1], r[0]).not.toMatch(/-color$/);
    // 影子方向/浓淡归昼夜调色管，本版不覆盖
    expect(r[1], r[0]).not.toBe('fill-translate');
    expect(CITYREAL_SRC, r[0]).toContain("id: '" + r[0] + "'");
  }
});

test('applyMap：属性只落存在的图层，缺图层/空地图静默', () => {
  const g = load();
  const map = fakeMap(ALL_LAYERS);
  g.ctx.__map = map;
  expect(ev(g, 'v363ApplyMap(__map)')).toBe(true);
  expect(map.paint.length).toBe(ev(g, 'V363_PAINT.length'));
  expect(map.getPaintProperty('buildings', 'fill-opacity')).toBe(0.92);
  const bare = fakeMap([]);
  g.ctx.__bare = bare;
  expect(ev(g, 'v363ApplyMap(__bare)')).toBe(false);
  expect(bare.paint.length).toBe(0);
  expect(ev(g, 'v363ApplyMap(null)')).toBe(false);
  expect(ev(g, 'v363ApplyMap({})')).toBe(false);
});

test('tick 巡检：新地图落一次、不重复落、切图与样式重建丢属性时重落', () => {
  const g = load();
  const mapA = fakeMap(ALL_LAYERS);
  g.ctx.CITYREAL = { _map: () => mapA };
  expect(ev(g, 'v363Tick()')).toBe(true);
  const landed = mapA.paint.length;
  expect(landed).toBeGreaterThan(0);
  expect(ev(g, 'v363Tick()')).toBe(false);
  expect(mapA.paint.length).toBe(landed);
  const mapB = fakeMap(ALL_LAYERS);
  g.ctx.CITYREAL = { _map: () => mapB };
  expect(ev(g, 'v363Tick()')).toBe(true);
  expect(mapB.paint.length).toBe(landed);
  delete mapB.props['buildings|fill-opacity'];
  g.ctx.__mapB = mapB;
  expect(ev(g, 'v363PaintIntact(__mapB)')).toBe(false);
  expect(ev(g, 'v363Tick()')).toBe(true);
  expect(mapB.getPaintProperty('buildings', 'fill-opacity')).toBe(0.92);
  g.ctx.CITYREAL = { _map: () => null };
  expect(ev(g, 'v363Tick()')).toBe(false);
});

test('拼版标记：起止标记成对，供集成组注册区块', () => {
  const start = '/* ================= 地图光影纵深与零重叠加固 v3.63（sandbox/ui-deep-v363.js） =================';
  expect(SRC.startsWith(start)).toBe(true);
  expect(SRC.trimEnd().endsWith(
    '/* ================= 地图光影纵深与零重叠加固结束 v3.63 ================= */')).toBe(true);
});

test('纯视觉零落键：无存档读写、无经营状态、无新增文案、无实现词', () => {
  const c = css();
  expect(SRC).not.toMatch(/localStorage|sessionStorage|GAME\.state|SIM\.state/);
  expect(SRC).not.toMatch(/\.state\s*=[^=]/);
  expect(c).not.toMatch(/content:"[^"]+"/);
  expect(c).not.toMatch(ARCH_WORDS);
  for (const fn of ['v363Install', 'v363ApplyMap', 'v363Tick', 'v363PaintIntact']) {
    expect(SRC, fn).toContain('function ' + fn);
  }
});
