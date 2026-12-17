/* twin v3.20 · 地图街区质感再靠一档：幕墙反光带/裙楼招牌带/屋顶
 * 绿化、街道绿化带与斑马线与路灯密度、大气透视与楼脚柔影，向
 * 照片级 3D 鸟瞰参考图靠。纯视觉只读真账（繁荣度/节日/昼夜
 * 爬坡），不改经营数值与五动态口径；不新增实例池，反光带/斑马
 * 线/路灯/屋顶绿化全部封顶，68 店预算只降不升。UI 一项：面板
 * 「地图上看什么」三样开关，默认全开、画面零变化。 */
import { test, expect, afterEach } from 'vitest';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const D = require('../../dyncity.js');

const NOON = { hour: 12, day: 1, city: '广州', weather: 'sun', zoom: 14, stores: 8, prosperity: 72 };
const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
afterEach(() => {
  D.mapLayerPlan().items.forEach((it) => { if (!it.on) D.mapLayerToggle(it.key); });
  D.daylightPreviewSet('live');
});

test('开局零变化：原有键值一字不动，新三项只追加、开关默认全开', () => {
  const p = D.mapRenderPlan({ ...NOON });
  expect(p.atmosphere).toEqual(D.atmospherePlan({ hour: 12, weather: 'sun' }));
  expect(p.daylight).toEqual(D.daylightPlan({ hour: 12, day: 1, city: '广州', weather: 'sun', detailScale: p.budget.detailScale }));
  expect(p.facade.office).toEqual(D.facadePlan({ id: 'office', kind: 'office', height: 110, dark: 0, weather: 'sun', prosperity: 72, detailScale: p.budget.detailScale }));
  expect(p.budget.hardCaps).toEqual({ windowInstances: 9000, roofUnits: 1400, sparklePoints: 900,
    canopyBlobs: 2600, cableSegments: 480, bridgeFeats: 650, reflectBands: 240, deckLightStrips: 20 });
  expect(p.layers.allOn).toBe(true);
  expect(p.layers.layers).toEqual({ signs: true, green: true, roads: true });
  expect(p.blockScene.office.budget.newInstances).toBe(0);
  expect(p.streetScene.major.budget.newInstances).toBe(0);
  expect(p.aerial.budget.newInstances).toBe(0);
  /* 五动态与经营口径不被视觉编排改动 */
  expect(D.wxOpsFactors('sun').dine).toBe(1);
  expect(D.streetProsperity({ own: 8, rivals: 0, flow: 1, vacant: 0.12 }).score).toBeGreaterThan(0);
});

test('幕墙反光带：玻璃面分层、涂料面不做、晨昏吃暖金、入夜沉下去', () => {
  const office = D.blockScenePlan({ id: 'a', kind: 'office', height: 110, prosperity: 72 });
  expect(office.reflectBand.present).toBe(true);
  expect(office.reflectBand.count).toBeGreaterThan(0);
  expect(office.reflectBand.count).toBeLessThanOrEqual(8);
  expect(office.reflectBand.ratios).toHaveLength(office.reflectBand.count);
  office.reflectBand.ratios.forEach((r, i, arr) => {
    expect(r).toBeGreaterThan(0); expect(r).toBeLessThan(1);
    if (i) expect(r).toBeGreaterThan(arr[i - 1]);
  });
  const low = D.blockScenePlan({ id: 'a', kind: 'resi', height: 15, prosperity: 72 });
  expect(low.reflectBand.present).toBe(false); /* 涂料面靠窗格分层 */
  const golden = D.blockScenePlan({ id: 'a', kind: 'office', height: 110, golden: 0.9 });
  expect(rgb(golden.reflectBand.tone)[0] - rgb(golden.reflectBand.tone)[2])
    .toBeGreaterThan(rgb(office.reflectBand.tone)[0] - rgb(office.reflectBand.tone)[2]);
  const night = D.blockScenePlan({ id: 'a', kind: 'office', height: 110, dark: 1 });
  expect(night.reflectBand.opacity).toBeLessThan(office.reflectBand.opacity);
  /* 拉远先减条数，封顶只降不升 */
  const far = D.blockScenePlan({ id: 'a', kind: 'office', height: 320, detailScale: 0.1 });
  expect(far.reflectBand.count).toBeLessThanOrEqual(8);
});

test('裙楼招牌带与屋顶绿化：随繁荣度与节日走，株数算进既有树冠预算', () => {
  const quiet = D.blockScenePlan({ id: 's1', kind: 'commercial', height: 30, prosperity: 10 });
  const busy = D.blockScenePlan({ id: 's1', kind: 'commercial', height: 30, prosperity: 100 });
  expect(busy.podiumSign.present).toBe(true);
  expect(busy.podiumSign.bandHeightM).toBeGreaterThan(quiet.podiumSign.bandHeightM);
  expect(busy.podiumSign.bandHeightM).toBeLessThanOrEqual(2.4);
  expect(D.signPlan({ prosperity: 100 }).palette).toContain(busy.podiumSign.tone);
  const fest = D.blockScenePlan({ id: 's1', kind: 'commercial', height: 30, prosperity: 80, festival: { name: '春节' }, dark: 1 });
  expect(D.signPlan({ prosperity: 80, festival: true }).palette).toContain(fest.podiumSign.tone);
  expect(fest.podiumSign.glow).toBeGreaterThan(0); /* 入夜亮起，与招牌同源 */
  const lowRoof = D.blockScenePlan({ id: 'g1', kind: 'resi', height: 15 });
  const highRoof = D.blockScenePlan({ id: 'g1', kind: 'office', height: 200 });
  expect(lowRoof.roofGreen.share).toBeGreaterThan(highRoof.roofGreen.share);
  expect(lowRoof.roofGreen.share).toBeLessThanOrEqual(0.5);
  expect(lowRoof.roofGreen.countsWithin).toBe('canopyBlobs');
  expect(lowRoof.roofGreen.blobsCap).toBeLessThanOrEqual(Math.floor(2600 * 0.12));
  const winter = D.blockScenePlan({ id: 'g1', kind: 'resi', height: 15, season: '冬' });
  expect(winter.roofGreen.share).toBeLessThan(lowRoof.roofGreen.share);
});

test('街道细节：绿化带/行道树/斑马线/路灯密度随街区与时段走', () => {
  const major = D.streetScenePlan({ kind: 'major', zoom: 15, prosperity: 90, streetlight: 0 });
  const minor = D.streetScenePlan({ kind: 'minor', zoom: 15, prosperity: 90, streetlight: 0 });
  expect(major.median.present).toBe(true);
  expect(minor.median.present).toBe(false);
  const quiet = D.streetScenePlan({ kind: 'major', zoom: 15, prosperity: 5, streetlight: 0 });
  expect(major.sidewalkTrees.spacingM).toBeLessThan(quiet.sidewalkTrees.spacingM); /* 红火的街种得密 */
  expect(major.lamps.per100m).toBeGreaterThan(quiet.lamps.per100m);
  expect(major.lamps.per100m).toBeLessThanOrEqual(14);
  expect(major.lamps.glow).toBe(0); /* 白天路灯不亮 */
  const dusk = D.streetScenePlan({ kind: 'major', zoom: 15, prosperity: 90, streetlight: 0.5, dark: 0.45 });
  expect(dusk.lamps.glow).toBeGreaterThan(0);
  expect(dusk.lamps.glow).toBeLessThan(1); /* 跟着爬坡陆续亮，不一齐蹦 */
  expect(major.crosswalk.present).toBe(true);
  expect(major.crosswalk.stripes).toBeLessThanOrEqual(10);
  expect(major.crosswalk.stopLine).toBe(true);
  const farZoom = D.streetScenePlan({ kind: 'major', zoom: 11, prosperity: 90 });
  expect(farZoom.crosswalk.present).toBe(false); /* 拉远不出斑马线条纹 */
  expect(farZoom.lamps.totalCap).toBeLessThanOrEqual(320);
});

test('大气透视与楼脚柔影：远景向雾色收、雾天更狠、影子随太阳走', () => {
  const sun = D.aerialTonePlan({ weather: 'sun', sunElevationDeg: 60 });
  expect(sun.bands.far.mixToFog).toBeGreaterThan(sun.bands.mid.mixToFog);
  expect(sun.bands.mid.mixToFog).toBeGreaterThan(sun.bands.near.mixToFog);
  expect(sun.bands.far.saturationMul).toBeLessThan(sun.bands.near.saturationMul);
  const fog = D.aerialTonePlan({ weather: 'fog', sunElevationDeg: 60 });
  expect(fog.haze).toBeGreaterThan(sun.haze);
  expect(fog.bands.far.mixToFog).toBeGreaterThan(sun.bands.far.mixToFog);
  const lowSun = D.aerialTonePlan({ weather: 'sun', sunElevationDeg: 6 });
  expect(lowSun.contactShade.radiusScale).toBeGreaterThan(sun.contactShade.radiusScale);
  expect(lowSun.contactShade.opacity).toBeLessThan(sun.contactShade.opacity);
  const night = D.aerialTonePlan({ weather: 'sun', dark: 1, sunElevationDeg: -10 });
  expect(night.contactShade.opacity).toBeLessThan(0.05); /* 入夜交给灯火 */
  expect(sun.contactShade.blurPx).toBeLessThanOrEqual(8);
  expect(sun.horizonHaze.gradientStops).toBe(4);
});

test('性能封顶扫射：极端输入不越上限，68 店预算只降不升', () => {
  for (const zoom of [10, 12, 14, 18]) for (const stores of [8, 68, 400]) {
    const p = D.mapRenderPlan({ hour: 19, day: 1, city: '广州', weather: 'storm', zoom, stores, prosperity: 100 });
    for (const k of Object.keys(p.budget.caps)) {
      expect(p.budget.caps[k]).toBeLessThanOrEqual(p.budget.hardCaps[k]);
    }
    expect(p.blockScene.office.reflectBand.count).toBeLessThanOrEqual(8);
    expect(p.blockScene.office.roofGreen.blobsCap)
      .toBeLessThanOrEqual(Math.floor(p.budget.hardCaps.canopyBlobs * 0.12));
    expect(p.streetScene.major.crosswalk.stripes).toBeLessThanOrEqual(10);
    expect(p.streetScene.major.lamps.totalCap).toBeLessThanOrEqual(320);
    expect(p.streetScene.major.lamps.per100m).toBeLessThanOrEqual(14);
  }
  const few = D.detailBudget({ zoom: 14, stores: 8 });
  const many = D.detailBudget({ zoom: 14, stores: 68 });
  expect(many.detailScale).toBeLessThan(few.detailScale);
  const tall = D.blockScenePlan({ id: 'x', kind: 'office', height: 9999, detailScale: 1 });
  expect(tall.height).toBe(320);
  expect(tall.reflectBand.count).toBeLessThanOrEqual(8);
});

test('地图上看什么：默认全开、开关状态写明、坏键不记、减少动态无过渡', () => {
  expect(D.mapLayerPlan().allOn).toBe(true);
  const html = D.mapLayerHTML({});
  expect(html).toContain('地图上看什么');
  expect(html).toContain('aria-pressed="true"');
  expect(html).toContain('min-height:44px');
  expect(html).toContain('招牌与灯火 · 开 ✓'); /* 状态不只靠颜色 */
  expect(D.mapLayerToggle('signs')).toEqual({ key: 'signs', on: false });
  expect(D.mapLayerPlan().layers.signs).toBe(false);
  expect(D.mapLayerPlan().allOn).toBe(false);
  const offHtml = D.mapLayerHTML({});
  expect(offHtml).toContain('招牌与灯火 · 关');
  expect(offHtml).toContain('aria-pressed="false"');
  expect(offHtml).toContain('已经收起招牌与灯火');
  expect(D.mapLayerToggle('signs')).toEqual({ key: 'signs', on: true });
  expect(D.mapLayerToggle('nope')).toBeNull();
  expect(D.mapLayerToggle('__proto__')).toBeNull();
  expect(D.mapLayerToggle(null)).toBeNull();
  expect(D.mapLayerPlan({ reducedMotion: true }).transitionMs).toBe(0);
  expect(D.mapLayerPlan({}).transitionMs).toBeGreaterThan(0);
  expect(D.dynPanelHTML({ hour: 12, day: 1, city: '广州' })).toContain('地图上看什么');
});

test('坏值不毒化：NaN/字符串/坏天气回退晴天，输出无 NaN', () => {
  const bad = D.blockScenePlan({ id: null, kind: 42, height: '高', dark: NaN, golden: 'x', prosperity: NaN, weather: 'hail' });
  const sun = D.blockScenePlan({ id: null, kind: 42, height: 18, dark: 0, golden: 0, prosperity: 50, weather: 'sun' });
  expect(bad.reflectBand.opacity).toBe(sun.reflectBand.opacity);
  expect(JSON.stringify(bad)).not.toContain('NaN');
  const street = D.streetScenePlan({ kind: null, zoom: NaN, prosperity: '热闹', streetlight: NaN, weather: '__proto__' });
  expect(JSON.stringify(street)).not.toContain('NaN');
  expect(street.lamps.per100m).toBeGreaterThanOrEqual(6);
  const aerial = D.aerialTonePlan({ weather: 'constructor', sunElevationDeg: '高', fogTone: 'red' });
  expect(aerial.weather).toBe('sun');
  expect(aerial.fogTone).toMatch(/^#[0-9A-F]{6}$/);
  expect(JSON.stringify(aerial)).not.toContain('NaN');
  const p = D.mapRenderPlan({ hour: NaN, day: NaN, city: null, weather: null, zoom: NaN, stores: NaN, prosperity: NaN });
  expect(JSON.stringify(p.blockScene)).not.toContain('NaN');
  expect(JSON.stringify(p.streetScene)).not.toContain('NaN');
  expect(JSON.stringify(p.aerial)).not.toContain('NaN');
});
