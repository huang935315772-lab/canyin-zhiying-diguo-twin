/* twin v2.95 · 地图渲染深化：滨江/桥梁/立面材质三项编排 + 预算封顶。
 * 纯演算、无随机、无副作用；cityreal 既有图层接线不在单测范围，
 * 这里守编排边界、昼夜天气差异、坏输入与 mapRenderPlan 兼容。 */
import { test, expect } from 'vitest';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const D = require('../../dyncity.js');

test('桥梁：跨长定塔高/锚点/双塔，预算定拉索级数，段数封顶', () => {
  const long = D.bridgePlan({ spanM: 600, detailScale: 1 });
  const short = D.bridgePlan({ spanM: 120, detailScale: 1 });
  expect(long.towers).toBe(2); expect(short.towers).toBe(1);
  expect(long.towerHeightM).toBeGreaterThan(short.towerHeightM);
  expect(long.cableAnchors).toBeGreaterThan(short.cableAnchors);
  expect(long.cableTiers).toBeGreaterThanOrEqual(short.cableTiers);
  expect(D.bridgePlan({ spanM: 600, detailScale: 0.2 }).cableTiers)
    .toBeLessThanOrEqual(long.cableTiers);
  expect(D.bridgePlan({ spanM: 600, detailScale: 0.2 }).deckLightStrips).toBe(0);
  for (const spanM of [0, 40, 220, 900, 99999]) {
    const b = D.bridgePlan({ spanM, detailScale: 1 });
    expect(b.cableSegments).toBeLessThanOrEqual(480);
    expect(b.cableTiers).toBeGreaterThanOrEqual(3);
    expect(b.cableTiers).toBeLessThanOrEqual(7);
    expect(b.towerHeightM).toBeLessThanOrEqual(84);
    expect(b.deckLightStrips).toBeLessThanOrEqual(2);
  }
});

test('桥梁昼夜天气：入夜拉索与桥面灯带起辉光，繁荣江岸更亮，雾天压对比，节日染红', () => {
  const day = D.bridgePlan({ spanM: 300, dark: 0, prosperity: 80 });
  const night = D.bridgePlan({ spanM: 300, dark: 1, prosperity: 80 });
  const nightCold = D.bridgePlan({ spanM: 300, dark: 1, prosperity: 10 });
  expect(day.cableGlow).toBe(0); expect(day.deckGlow).toBe(0);
  expect(night.cableGlow).toBeGreaterThan(0);
  expect(night.deckGlow).toBeGreaterThan(nightCold.deckGlow);
  expect(night.deckGlow).toBeLessThanOrEqual(1);
  expect(D.bridgePlan({ dark: 1, weather: 'fog' }).contrast)
    .toBeLessThan(D.bridgePlan({ dark: 1, weather: 'sun' }).contrast);
  expect(D.bridgePlan({ dark: 1, weather: 'fog' }).cableGlow)
    .toBeLessThan(D.bridgePlan({ dark: 1, weather: 'sun' }).cableGlow);
  expect(D.bridgePlan({ dark: 1, festival: true }).deckLightTone).toBe('#E8452C');
  expect(D.bridgePlan({ spanM: 300, dark: 1 })).toEqual(D.bridgePlan({ spanM: 300, dark: 1 }));
});

test('滨江：白天波光、入夜倒影与步道灯带，繁荣度定亮度，倒影栋数带数封顶只降', () => {
  const day = D.waterfrontPlan({ dark: 0, weather: 'sun', detailScale: 1 });
  const night = D.waterfrontPlan({ dark: 1, weather: 'sun', prosperity: 90, detailScale: 1 });
  const nightCold = D.waterfrontPlan({ dark: 1, weather: 'sun', prosperity: 10, detailScale: 1 });
  expect(day.sparkle).toBeGreaterThan(0); expect(night.sparkle).toBe(0);
  expect(night.reflection).toBeGreaterThan(day.reflection);
  expect(night.reflection).toBeGreaterThan(nightCold.reflection);
  expect(night.promenadeGlow).toBeGreaterThan(nightCold.promenadeGlow);
  expect(day.promenadeGlow).toBe(0);
  expect(D.waterfrontPlan({ dark: 0, weather: 'fog' }).sparkle)
    .toBeLessThan(D.waterfrontPlan({ dark: 0, weather: 'sun' }).sparkle);
  for (const s of [0.1, 0.36, 0.58, 0.82, 1]) {
    const w = D.waterfrontPlan({ detailScale: s, dark: 0, weather: 'sun' });
    expect(w.reflectBuildings).toBeLessThanOrEqual(80);
    expect(w.reflectBandTotal).toBeLessThanOrEqual(240);
    expect(w.sparklePoints).toBeLessThanOrEqual(900);
  }
  expect(D.waterfrontPlan({ detailScale: 0.36 }).reflectBuildings)
    .toBeLessThan(D.waterfrontPlan({ detailScale: 1 }).reflectBuildings);
  expect(D.waterfrontPlan({ detailScale: 0.2 }).reflectBandsPer).toBe(2);
  expect(D.waterfrontPlan({ detailScale: 1 }).reflectBandsPer).toBe(3);
});

test('立面材质分档：玻璃/石材/涂料按类型与高度，雨天湿润反光、雾天降对比、夜间亮窗随繁荣度', () => {
  expect(D.facadeMaterialPlan({ kind: 'office', height: 60 }).material).toBe('glass');
  expect(D.facadeMaterialPlan({ kind: 'resi', height: 120 }).material).toBe('glass');
  expect(D.facadeMaterialPlan({ kind: 'hotel', height: 40 }).material).toBe('stone');
  expect(D.facadeMaterialPlan({ kind: 'commercial', height: 16 }).material).toBe('stone');
  expect(D.facadeMaterialPlan({ kind: 'resi', height: 18 }).material).toBe('coating');
  const glass = D.facadeMaterialPlan({ kind: 'office', height: 110, dark: 0 });
  const coating = D.facadeMaterialPlan({ kind: 'resi', height: 18, dark: 0 });
  expect(glass.reflect).toBeGreaterThan(coating.reflect);
  expect(glass.tone).not.toBe(coating.tone);
  expect(D.facadeMaterialPlan({ kind: 'office', height: 110, weather: 'rain' }).reflect)
    .toBeGreaterThan(glass.reflect);
  expect(D.facadeMaterialPlan({ kind: 'office', height: 110, weather: 'fog' }).contrast)
    .toBeLessThan(glass.contrast);
  expect(D.facadeMaterialPlan({ kind: 'office', height: 110, dark: 1, prosperity: 90 }).litRatio)
    .toBeGreaterThan(D.facadeMaterialPlan({ kind: 'office', height: 110, dark: 1, prosperity: 10 }).litRatio);
  expect(D.facadeMaterialPlan({ kind: 'office', height: 110, dark: 0 }).litRatio).toBe(0);
  expect(D.facadeMaterialPlan({ detailScale: 0.2 }).podiumWidthScale)
    .toBeLessThan(D.facadeMaterialPlan({ detailScale: 1 }).podiumWidthScale);
});

test('预算：新三项硬上限纳入 detailBudget，68 店与拉远只降不升、原上限不放宽', () => {
  const near = D.detailBudget({ zoom: 15.5, stores: 8 });
  const many = D.detailBudget({ zoom: 15.5, stores: 68 });
  const far = D.detailBudget({ zoom: 12, stores: 68 });
  expect(near.hardCaps.bridgeFeats).toBe(650);
  expect(near.hardCaps.reflectBands).toBe(240);
  expect(near.hardCaps.deckLightStrips).toBe(20);
  expect(near.hardCaps.cableSegments).toBe(480);
  expect(near.hardCaps.sparklePoints).toBe(900);
  for (const k of ['bridgeFeats', 'reflectBands', 'deckLightStrips', 'cableSegments']) {
    expect(many.caps[k]).toBeLessThan(near.caps[k]);
    expect(far.caps[k]).toBeLessThanOrEqual(many.caps[k]);
    expect(far.caps[k]).toBeLessThanOrEqual(far.hardCaps[k]);
  }
});

test('总编排兼容：原键齐全不变、新三项齐全，坏输入不 NaN、五动态不回退', () => {
  const p = D.mapRenderPlan({ hour: 20, weather: 'sun', zoom: 14.05, stores: 68, prosperity: 72 });
  expect(p.facade.office.glass).toBe(true);
  expect(p.road.major.laneDash).toBe(true);
  expect(p.river.cableTiers).toBeGreaterThanOrEqual(4);
  expect(p.atmosphere.dark).toBe(1);
  expect(p.bridge.deckGlow).toBeGreaterThan(0);
  expect(p.waterfront.reflection).toBeGreaterThan(0.5);
  expect(p.facadeMaterial.glass.material).toBe('glass');
  expect(p.facadeMaterial.stone.material).toBe('stone');
  expect(p.facadeMaterial.coating.material).toBe('coating');
  const bad = JSON.stringify(D.mapRenderPlan({ hour: 'x', weather: 'hail', zoom: NaN, stores: -5, prosperity: 999, spanM: 'x' }));
  expect(bad).not.toContain('NaN'); expect(bad).not.toContain('undefined');
  for (const fn of ['bridgePlan', 'waterfrontPlan', 'facadeMaterialPlan']) {
    const s = JSON.stringify(D[fn]({ dark: NaN, weather: 42, spanM: -1, height: 'x', prosperity: Infinity, detailScale: NaN }));
    expect(s).not.toContain('NaN'); expect(s).not.toContain('undefined');
    expect(JSON.stringify(D[fn](null))).not.toContain('NaN');
  }
  expect(D.pedLevel({ hour: 12, flow: 1, weather: 'sun' })).toBeGreaterThan(D.pedLevel({ hour: 3, flow: 1, weather: 'sun' }));
  expect(D.congestionIndex({ hour: 18, flow: 1.2, weather: 'rain' }))
    .toBeGreaterThan(D.congestionIndex({ hour: 3, flow: 1, weather: 'sun' }));
  expect(D.riderDemand({ hour: 12, orders: 100 })).toBeGreaterThan(0);
});
