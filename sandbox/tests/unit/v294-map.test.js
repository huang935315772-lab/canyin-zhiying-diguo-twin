/* twin v2.94 · 地图渲染再靠一档：立面窗格/屋顶、标线人行道、江面波光
 * 拉索、天空雾效绿化招牌四项纯演算编排 + 性能预算封顶。无随机、无副作用。 */
import { test, expect } from 'vitest';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const D = require('../../dyncity.js');

test('性能预算：缩放拉远/门店多只降不升，68 店封顶不放宽', () => {
  const near = D.detailBudget({ zoom: 15.5, stores: 8 });
  const far = D.detailBudget({ zoom: 12, stores: 8 });
  const many = D.detailBudget({ zoom: 15.5, stores: 68 });
  expect(near.detailScale).toBe(1);
  expect(far.detailScale).toBeLessThan(near.detailScale);
  expect(many.detailScale).toBeLessThan(near.detailScale);
  for (const b of [near, far, many, D.detailBudget({ zoom: 99, stores: 9999 }), D.detailBudget({})]) {
    expect(b.detailScale).toBeLessThanOrEqual(1);
    for (const k of Object.keys(b.hardCaps)) expect(b.caps[k]).toBeLessThanOrEqual(b.hardCaps[k]);
  }
});

test('立面窗格：玻璃高层更密更反光，夜间亮窗随繁荣度，同楼同结果', () => {
  const office = D.facadePlan({ id: 7, kind: 'office', height: 110 });
  const resi = D.facadePlan({ id: 7, kind: 'resi', height: 54 });
  expect(office.glass).toBe(true); expect(resi.glass).toBe(false);
  expect(office.colsPer10m).toBeGreaterThan(resi.colsPer10m);
  expect(office.reflect).toBeGreaterThan(resi.reflect);
  expect(office.windowRows).toBeGreaterThan(resi.windowRows);
  expect(D.facadePlan({ id: 7, kind: 'office', height: 110 })).toEqual(office);
  const litHot = D.facadePlan({ id: 7, height: 60, dark: 1, prosperity: 90 });
  const litCold = D.facadePlan({ id: 7, height: 60, dark: 1, prosperity: 10 });
  expect(litHot.litRatio).toBeGreaterThan(litCold.litRatio);
  expect(D.facadePlan({ id: 7, height: 60, dark: 0 }).litRatio).toBe(0);
});

test('屋顶细节：女儿墙/水箱/空调/退台按楼高分档且封顶', () => {
  const high = D.roofPlan({ id: 'a', height: 140 });
  const low = D.roofPlan({ id: 'a', height: 9 });
  expect(high.parapetM).toBeGreaterThan(low.parapetM);
  expect(high.setback).toBe(true); expect(low.setback).toBe(false);
  expect(low.acUnits).toBe(0); expect(low.waterTank).toBe(false);
  for (let id = 0; id < 60; id++) {
    const r = D.roofPlan({ id, height: 45 });
    expect(r.acUnits).toBeGreaterThanOrEqual(0); expect(r.acUnits).toBeLessThanOrEqual(6);
    expect(r.toneIdx).toBeGreaterThanOrEqual(0); expect(r.toneIdx).toBeLessThan(4);
  }
  expect(D.roofPlan({ id: 3, height: 45 })).toEqual(D.roofPlan({ id: 3, height: 45 }));
});

test('道路标线与人行道：主干道虚线斑马线，贴近更清，夜间反光提亮', () => {
  const major = D.roadDetailPlan({ kind: 'major', zoom: 14.5 });
  const minor = D.roadDetailPlan({ kind: 'minor', zoom: 14.5 });
  expect(major.laneDash).toBe(true); expect(minor.laneDash).toBe(false);
  expect(major.crosswalk).toBe(true); expect(minor.crosswalk).toBe(false);
  expect(major.sidewalkWidthM).toBeGreaterThan(minor.sidewalkWidthM);
  expect(D.roadDetailPlan({ kind: 'major', zoom: 15 }).markingOpacity)
    .toBeGreaterThan(D.roadDetailPlan({ kind: 'major', zoom: 12.5 }).markingOpacity);
  expect(D.roadDetailPlan({ kind: 'major', zoom: 14, dark: 1 }).markingOpacity)
    .toBeGreaterThan(D.roadDetailPlan({ kind: 'major', zoom: 14, dark: 0 }).markingOpacity);
});

test('江面波光与拉索：晴天波光最强、雾天最弱，夜间倒影与拉索辉光起', () => {
  const sun = D.riverPlan({ weather: 'sun', dark: 0 });
  const fog = D.riverPlan({ weather: 'fog', dark: 0 });
  const night = D.riverPlan({ weather: 'sun', dark: 1 });
  expect(sun.sparkle).toBeGreaterThan(fog.sparkle);
  expect(sun.sparklePoints).toBeLessThanOrEqual(900);
  expect(night.sparkle).toBe(0);
  expect(night.reflection).toBeGreaterThan(sun.reflection);
  expect(night.cableGlow).toBeGreaterThan(0); expect(sun.cableGlow).toBe(0);
  expect(D.riverPlan({ spanM: 600 }).cableTiers).toBeGreaterThan(D.riverPlan({ spanM: 80 }).cableTiers);
  expect(D.riverPlan({ spanM: 9999 }).cableTiers).toBeLessThanOrEqual(9);
});

test('天空雾效/绿化/招牌：雾天远景更淡，繁荣街区树密招牌亮，节日染庆典色', () => {
  const clear = D.atmospherePlan({ hour: 10.7, weather: 'sun' });
  const foggy = D.atmospherePlan({ hour: 10.7, weather: 'fog' });
  expect(clear.skyTone).toBe('#5FA8E6');
  expect(foggy.fogStrength).toBeGreaterThan(clear.fogStrength);
  expect(foggy.skylineOpacity).toBeLessThan(clear.skylineOpacity);
  expect(D.atmospherePlan({ hour: 18 }).warm).toBe(1);
  expect(D.atmospherePlan({ hour: 22 }).dark).toBe(1);
  expect(D.greenPlan({ prosperity: 90 }).canopyDensity)
    .toBeGreaterThan(D.greenPlan({ prosperity: 10 }).canopyDensity);
  expect(D.greenPlan({ prosperity: 90 }).canopyBlobs).toBeLessThanOrEqual(2600);
  const hot = D.signPlan({ dark: 1, prosperity: 90 });
  const cold = D.signPlan({ dark: 1, prosperity: 10 });
  expect(hot.brightness).toBeGreaterThan(cold.brightness);
  expect(hot.brightness).toBeLessThanOrEqual(1);
  expect(D.signPlan({ dark: 1, prosperity: 90, festival: true }).palette).toContain('#D8433A');
});

test('总编排 mapRenderPlan：四项齐全、坏输入不 NaN、五动态口径不回退', () => {
  const p = D.mapRenderPlan({ hour: 10.7, weather: 'sun', zoom: 14.05, stores: 68, prosperity: 72 });
  expect(p.facade.office.glass).toBe(true);
  expect(p.road.major.laneDash).toBe(true);
  expect(p.river.sparkle).toBeGreaterThan(0);
  expect(p.atmosphere.fogStrength).toBeGreaterThan(0);
  expect(p.budget.stores).toBe(68);
  const bad = JSON.stringify(D.mapRenderPlan({ hour: 'x', weather: 'hail', zoom: NaN, stores: -5, prosperity: 999 }));
  expect(bad).not.toContain('NaN'); expect(bad).not.toContain('undefined'); /* festival 无节日为 null 属正常 */
  /* 五动态原口径仍在：午市人流、骑手、繁荣度不被本批改动 */
  expect(D.pedLevel({ hour: 12, flow: 1, weather: 'sun' })).toBeGreaterThan(D.pedLevel({ hour: 3, flow: 1, weather: 'sun' }));
  expect(D.riderDemand({ hour: 12, orders: 100 })).toBeGreaterThan(0);
  expect(D.streetProsperity({ own: 8, flow: 1.2, vacant: 0.1 }).score).toBeGreaterThan(50);
});
