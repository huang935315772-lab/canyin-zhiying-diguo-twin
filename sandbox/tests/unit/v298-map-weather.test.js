/* twin v2.98 · 地图天气画面高温/寒潮两档细化（补 v2.96 遗留）：
 * 高温天空更透亮偏暖、雾更薄、江面波光增强、招牌与标线反光提亮、
 * 绿化略提饱和；寒潮天空偏冷灰、雾增厚、波光减弱、建筑反光降、
 * 亮窗暖光占比升。只定色定强度，不动经营系数；晴天/默认零变化，
 * 预算上限只降不升，坏天气值清洗回退晴天。 */
import { test, expect } from 'vitest';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const D = require('../../dyncity.js');

const DAY = { hour: 12, zoom: 14, stores: 8, prosperity: 72, spanM: 300, season: '夏', festival: false };
const plan = (weather, extra = {}) => D.mapRenderPlan({ ...DAY, weather, ...extra });
const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const spread = (hex) => Math.max(...rgb(hex)) - Math.min(...rgb(hex)); /* 色彩鲜艳程度 */

test('高温档：天空更透亮偏暖、雾更薄、远景更实', () => {
  const sun = plan('sun'), heat = plan('heat');
  expect(heat.atmosphere.skyTone).not.toBe(sun.atmosphere.skyTone);
  expect(rgb(heat.atmosphere.skyTone)[2]).toBeGreaterThan(rgb(sun.atmosphere.skyTone)[2]); /* 更透亮 */
  const warmGap = (h) => rgb(h)[0] - rgb(h)[2];
  expect(warmGap(heat.atmosphere.horizonTone)).toBeGreaterThan(warmGap(sun.atmosphere.horizonTone)); /* 地平线偏暖 */
  expect(warmGap(heat.atmosphere.fogTone)).toBeGreaterThan(warmGap(sun.atmosphere.fogTone));
  expect(heat.atmosphere.fogStrength).toBeLessThan(sun.atmosphere.fogStrength);
  expect(heat.atmosphere.skylineOpacity).toBeGreaterThan(sun.atmosphere.skylineOpacity);
  expect(heat.weatherVisual.fogStrength).toBeLessThan(sun.weatherVisual.fogStrength);
  expect(heat.weatherVisual.warmth).toBeGreaterThan(0);
  expect(heat.weatherVisual.lightMul).toBeGreaterThan(sun.weatherVisual.lightMul);
  /* 清晨黄昏的高温天同样比晴天更暖 */
  expect(D.atmospherePlan({ hour: 18, weather: 'heat' }).skyTone)
    .not.toBe(D.atmospherePlan({ hour: 18, weather: 'sun' }).skyTone);
});

test('高温档：江面波光增强、招牌标线反光提亮、绿化提饱和、建筑反光提一档', () => {
  const sun = plan('sun'), heat = plan('heat');
  expect(heat.river.glint).toBeGreaterThan(sun.river.glint);
  expect(heat.waterfront.glint).toBeGreaterThan(sun.waterfront.glint);
  expect(heat.river.sparkleTone).not.toBe(sun.river.sparkleTone);
  expect(heat.river.waterTone).not.toBe(sun.river.waterTone);
  /* 只提亮度不多画点：波光点数与晴天一样、仍在封顶内 */
  expect(heat.river.sparklePoints).toBe(sun.river.sparklePoints);
  expect(heat.waterfront.sparklePoints).toBe(sun.waterfront.sparklePoints);
  expect(heat.sign.brightness).toBeGreaterThan(sun.sign.brightness);
  expect(heat.sign.glow).toBeGreaterThan(sun.sign.glow);
  expect(heat.sign.brightness).toBeLessThanOrEqual(1);
  expect(heat.road.major.markingOpacity).toBeGreaterThan(sun.road.major.markingOpacity);
  expect(heat.road.minor.markingOpacity).toBeGreaterThan(sun.road.minor.markingOpacity);
  expect(heat.road.major.markingOpacity).toBeLessThanOrEqual(0.98);
  expect(heat.green.saturation).toBeGreaterThan(sun.green.saturation);
  expect(spread(heat.green.lawnTone)).toBeGreaterThan(spread(sun.green.lawnTone));
  expect(heat.green.canopyBlobs).toBe(sun.green.canopyBlobs); /* 株数不动 */
  expect(heat.facade.office.reflect).toBeGreaterThan(sun.facade.office.reflect);
  expect(heat.facadeMaterial.glass.reflect).toBeGreaterThan(sun.facadeMaterial.glass.reflect);
  expect(heat.bridge.contrast).toBe(sun.bridge.contrast); /* 雾薄，桥面对比与晴天同档 */
});

test('寒潮档：天空偏冷灰、雾增厚、远景更淡、波光减弱', () => {
  const sun = plan('sun'), cold = plan('cold');
  expect(cold.atmosphere.skyTone).not.toBe(sun.atmosphere.skyTone);
  expect(spread(cold.atmosphere.skyTone)).toBeLessThan(spread(sun.atmosphere.skyTone)); /* 更灰 */
  expect(cold.atmosphere.fogStrength).toBeGreaterThan(sun.atmosphere.fogStrength);
  expect(cold.atmosphere.skylineOpacity).toBeLessThan(sun.atmosphere.skylineOpacity);
  expect(cold.weatherVisual.fogStrength).toBeGreaterThan(sun.weatherVisual.fogStrength);
  expect(cold.weatherVisual.warmth).toBeLessThan(0);
  expect(cold.river.glint).toBeLessThan(sun.river.glint);
  expect(cold.waterfront.glint).toBeLessThan(sun.waterfront.glint);
  expect(cold.river.sparklePoints).toBeLessThan(sun.river.sparklePoints);
  expect(cold.bridge.contrast).toBeLessThan(sun.bridge.contrast);
  /* 夜里雾仍比晴夜厚 */
  expect(plan('cold', { hour: 21 }).atmosphere.fogStrength)
    .toBeGreaterThan(plan('sun', { hour: 21 }).atmosphere.fogStrength);
});

test('寒潮档：建筑反光降、对比降，入夜亮窗暖光占比升而亮窗率不动', () => {
  const sun = plan('sun'), cold = plan('cold');
  expect(cold.facade.office.reflect).toBeLessThan(sun.facade.office.reflect);
  expect(cold.facade.resi.reflect).toBeLessThan(sun.facade.resi.reflect);
  for (const k of ['glass', 'stone', 'coating']) {
    expect(cold.facadeMaterial[k].reflect).toBeLessThan(sun.facadeMaterial[k].reflect);
    expect(cold.facadeMaterial[k].tone).not.toBe(sun.facadeMaterial[k].tone);
  }
  expect(cold.facadeMaterial.glass.contrast).toBeLessThan(sun.facadeMaterial.glass.contrast);
  const sunNight = plan('sun', { hour: 21 }), coldNight = plan('cold', { hour: 21 });
  expect(coldNight.facade.office.litWarmShare).toBeGreaterThan(sunNight.facade.office.litWarmShare);
  expect(coldNight.facadeMaterial.glass.litWarmShare).toBeGreaterThan(sunNight.facadeMaterial.glass.litWarmShare);
  expect(coldNight.facade.office.litRatio).toBe(sunNight.facade.office.litRatio);
  expect(coldNight.facadeMaterial.glass.litRatio).toBe(sunNight.facadeMaterial.glass.litRatio);
  /* 寒潮招牌与标线照旧，不跟着压暗 */
  expect(cold.sign.brightness).toBe(sun.sign.brightness);
  expect(cold.road.major.markingOpacity).toBe(sun.road.major.markingOpacity);
});

test('晴天/默认零变化：既有数值与 v2.97 时一字不差，新字段为中性值', () => {
  const sun = plan('sun');
  expect(sun.atmosphere.skyTone).toBe('#5FA8E6');
  expect(sun.atmosphere.horizonTone).toBe('#D9E8F2');
  expect(sun.atmosphere.fogTone).toBe('#D3E2EC');
  expect(sun.atmosphere.fogStrength).toBe(0.32);
  expect(sun.atmosphere.skylineOpacity).toBe(0.39);
  expect(sun.atmosphere.atmosphereBlend).toBe(0.62);
  expect(sun.river.sparkle).toBe(1);
  expect(sun.river.sparklePoints).toBe(738);
  expect(sun.river.waterTone).toBe('#478FB5');
  expect(sun.waterfront.sparklePoints).toBe(738);
  expect(sun.sign.brightness).toBe(0.546);
  expect(sun.sign.glow).toBe(0);
  expect(sun.road.major.markingOpacity).toBe(0.677);
  expect(sun.road.major.markingTone).toBe('#FFFFFF');
  expect(sun.green.woodlandTone).toBe('#4E7D3A');
  expect(sun.green.canopyBlobs).toBe(1650);
  expect(sun.facade.office.reflect).toBe(0.829);
  expect(sun.facadeMaterial.glass.reflect).toBe(0.68);
  expect(sun.facadeMaterial.glass.contrast).toBe(1);
  expect(sun.weatherVisual.fogStrength).toBe(0.12);
  expect(sun.weatherVisual.lightMul).toBe(1);
  /* 新字段中性：不改变晴天画面 */
  expect(sun.river.glint).toBe(sun.river.sparkle);
  expect(sun.waterfront.glint).toBe(sun.waterfront.sparkle);
  expect(sun.green.saturation).toBe(1);
  expect(sun.weatherVisual.warmth).toBe(0);
  expect(sun.facade.office.litWarmShare).toBe(0.55);
  /* 不传天气与传晴天完全一致 */
  expect(D.mapRenderPlan({ ...DAY })).toEqual(sun);
  /* 其它天气不被本批带偏：雾天/雨天/多云的雾与波光口径照旧 */
  expect(D.atmospherePlan({ hour: 12, weather: 'fog' }).fogStrength).toBe(0.92);
  expect(D.atmospherePlan({ hour: 12, weather: 'rain' }).fogStrength).toBe(0.62);
  expect(D.riverPlan({ weather: 'cloud', dark: 0 }).glint).toBe(0.62);
  expect(D.greenPlan({ weather: 'rain' }).saturation).toBe(1);
  expect(D.signPlan({ weather: 'rain', dark: 0, prosperity: 72 }).brightness).toBe(0.546);
});

test('预算封顶只降不升：全天气全缩放不超硬上限，高温不多画', () => {
  for (const weather of ['sun', 'cloud', 'rain', 'storm', 'snow', 'fog', 'heat', 'cold']) {
    for (const zoom of [10, 12, 14, 15.5, 18]) {
      for (const stores of [8, 68, 400]) {
        const p = plan(weather, { zoom, stores });
        for (const k of Object.keys(p.budget.hardCaps)) {
          expect(p.budget.caps[k]).toBeLessThanOrEqual(p.budget.hardCaps[k]);
        }
        expect(p.river.sparklePoints).toBeLessThanOrEqual(900);
        expect(p.waterfront.sparklePoints).toBeLessThanOrEqual(900);
        expect(p.waterfront.reflectBandTotal).toBeLessThanOrEqual(240);
        expect(p.green.canopyBlobs).toBeLessThanOrEqual(2600);
        expect(p.bridge.cableSegments).toBeLessThanOrEqual(480);
        expect(p.river.glint).toBeLessThanOrEqual(1.18);
        expect(p.sign.brightness).toBeLessThanOrEqual(1);
        expect(p.facade.office.reflect).toBeLessThanOrEqual(0.92);
      }
    }
  }
  /* 拉远/店多时高温波光点同样只降 */
  expect(plan('heat', { zoom: 12 }).river.sparklePoints)
    .toBeLessThan(plan('heat', { zoom: 15.5 }).river.sparklePoints);
  expect(plan('heat', { stores: 68 }).budget.detailScale)
    .toBeLessThan(plan('heat', { stores: 8 }).budget.detailScale);
});

test('坏天气值清洗降级：各子项与总编排都回退晴天、不出 NaN', () => {
  const sun = plan('sun');
  for (const bad of ['冰雹', 'HEAT', 42, null, {}, [], NaN, true]) {
    expect(plan(bad)).toEqual(sun);
    expect(D.wxVisualPlan({ weather: bad })).toEqual(D.wxVisualPlan({ weather: 'sun' }));
    expect(D.atmospherePlan({ hour: 12, weather: bad }))
      .toEqual(D.atmospherePlan({ hour: 12, weather: 'sun' }));
    expect(D.facadePlan({ id: 'office', kind: 'office', height: 110, weather: bad }))
      .toEqual(D.facadePlan({ id: 'office', kind: 'office', height: 110, weather: 'sun' }));
    expect(D.roadDetailPlan({ kind: 'major', weather: bad }))
      .toEqual(D.roadDetailPlan({ kind: 'major', weather: 'sun' }));
    expect(D.greenPlan({ weather: bad })).toEqual(D.greenPlan({ weather: 'sun' }));
    expect(D.signPlan({ weather: bad, prosperity: 72 }))
      .toEqual(D.signPlan({ weather: 'sun', prosperity: 72 }));
    expect(D.riverPlan({ weather: bad })).toEqual(D.riverPlan({ weather: 'sun' }));
    expect(D.waterfrontPlan({ weather: bad })).toEqual(D.waterfrontPlan({ weather: 'sun' }));
    expect(D.facadeMaterialPlan({ kind: 'office', height: 110, weather: bad }))
      .toEqual(D.facadeMaterialPlan({ kind: 'office', height: 110, weather: 'sun' }));
  }
  const s = JSON.stringify(plan('冰雹', { hour: 'x', zoom: NaN, stores: -5, prosperity: 999 }));
  expect(s).not.toContain('NaN');
  expect(s).not.toContain('undefined');
});

test('只改画面不改经营：天气经营系数与五动态口径一字不动', () => {
  expect(D.wxOpsFactors('heat')).toEqual({ dine: 0.96, takeout: 1.12, ped: 0.92, riderSpeed: 0.94, fog: 0.02, drink: 1.35, hotpot: 0.88, util: 1.22, nightPed: 1.1, timeout: 1.1 });
  expect(D.wxOpsFactors('cold')).toEqual({ dine: 0.94, takeout: 1.18, ped: 0.8, riderSpeed: 0.82, fog: 0.1, drink: 0.85, hotpot: 1.32, util: 1.15, nightPed: 0.62, timeout: 1.35 });
  expect(D.pedLevel({ hour: 21, flow: 1, weather: 'cold' }))
    .toBeLessThan(D.pedLevel({ hour: 21, flow: 1, weather: 'sun' }));
  expect(D.pedLevel({ hour: 21, flow: 1, weather: 'heat' }))
    .toBeGreaterThan(D.pedLevel({ hour: 21, flow: 1, weather: 'sun' }));
  /* 夜里高温的招牌/标线/绿化提亮收回（日照没了），不冒充夜景 */
  const sunNight = plan('sun', { hour: 21 }), heatNight = plan('heat', { hour: 21 });
  expect(heatNight.sign.brightness).toBe(sunNight.sign.brightness);
  expect(heatNight.road.major.markingOpacity).toBe(sunNight.road.major.markingOpacity);
  expect(heatNight.green.saturation).toBe(1);
  expect(heatNight.river.glint).toBe(0);
});
