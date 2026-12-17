/* twin v3.15 · 地图昼夜过渡质感：此前 dark 只有 0/0.45/1 三档跳色，
 * 本批按城市纬度/经度与日子算真实太阳高度，日出日落、天空三色、
 * 建筑影子方向长度、路灯/亮窗/招牌爬坡全部连续过渡。正午晴天与
 * 深夜锚定既有画面零变化；不新增实例、预算只降不升；纯视觉，
 * 不改经营数值与五动态口径。UI 一项：面板「一天的光影」时段
 * 预览（清晨/正午/黄昏/夜里/跟随现在），只记当次打开期间。 */
import { test, expect, afterEach } from 'vitest';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const D = require('../../dyncity.js');

const GZ = { day: 1, city: '广州' }; /* 第 1 天 = 2026-05-04 */
const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
afterEach(() => { D.daylightPreviewSet('live'); });

test('正午晴天与深夜锚定既有画面：默认零变化', () => {
  const noon = D.daylightPlan({ ...GZ, hour: 12, weather: 'sun' });
  const atmo = D.atmospherePlan({ hour: 12, weather: 'sun' });
  expect(noon.dark).toBe(0);
  expect(noon.lightMul).toBe(1);
  expect(noon.skyTone).toBe(atmo.skyTone);
  expect(noon.horizonTone).toBe(atmo.horizonTone);
  expect(noon.fogTone).toBe(atmo.fogTone);
  expect(noon.streetlight).toBe(0);
  expect(noon.litRamp).toBe(0);
  expect(noon.signRamp).toBe(0);
  const night = D.daylightPlan({ ...GZ, hour: 22, weather: 'sun' });
  const atmoNight = D.atmospherePlan({ hour: 22, weather: 'sun' });
  expect(night.dark).toBe(1);
  expect(night.lightMul).toBe(0.45); /* 与 wxVisualPlan 深夜晴天同值 */
  expect(D.wxVisualPlan({ weather: 'sun', dark: 1 }).lightMul).toBe(0.45);
  expect(night.skyTone).toBe(atmoNight.skyTone);
  expect(night.horizonTone).toBe(atmoNight.horizonTone);
  expect(night.streetlight).toBe(1);
  expect(night.litRamp).toBe(1);
  expect(night.shadow.opacity).toBe(0);
  /* 总编排原有键值不变，只多 daylight 一项 */
  const p = D.mapRenderPlan({ hour: 12, day: 1, city: '广州', weather: 'sun', zoom: 14, stores: 8, prosperity: 72 });
  expect(p.atmosphere).toEqual(atmo);
  expect(p.daylight.dark).toBe(0);
  expect(p.daylight.city).toBe('广州');
});

test('一整天连续过渡：逐分钟不跳档，黄昏地平线泛暖金', () => {
  let prev = D.daylightPlan({ ...GZ, hour: 4, weather: 'sun' });
  for (let m = 4 * 60 + 5; m <= 23 * 60; m += 5) {
    const cur = D.daylightPlan({ ...GZ, hour: m / 60, weather: 'sun' });
    expect(Math.abs(cur.dark - prev.dark)).toBeLessThan(0.12);
    expect(Math.abs(cur.lightMul - prev.lightMul)).toBeLessThan(0.12);
    expect(Math.abs(cur.streetlight - prev.streetlight)).toBeLessThan(0.2);
    for (let i = 0; i < 3; i++) {
      expect(Math.abs(rgb(cur.skyTone)[i] - rgb(prev.skyTone)[i])).toBeLessThan(28);
      expect(Math.abs(rgb(cur.horizonTone)[i] - rgb(prev.horizonTone)[i])).toBeLessThan(32);
    }
    prev = cur;
  }
  const dusk = D.daylightPlan({ ...GZ, hour: 18.6, weather: 'sun' });
  const noon = D.daylightPlan({ ...GZ, hour: 12, weather: 'sun' });
  expect(dusk.phase).toBe('黄昏');
  expect(dusk.golden).toBeGreaterThan(0.7);
  expect(rgb(dusk.horizonTone)[0] - rgb(dusk.horizonTone)[2])
    .toBeGreaterThan(rgb(noon.horizonTone)[0] - rgb(noon.horizonTone)[2]); /* 地平线更暖 */
  expect(dusk.dark).toBeGreaterThan(0);
  expect(dusk.dark).toBeLessThan(1); /* 中间档真实存在，不再跳档 */
  const dawn = D.daylightPlan({ ...GZ, hour: 6.2, weather: 'sun' });
  expect(dawn.phase).toBe('清晨');
  expect(dawn.golden).toBeGreaterThan(0.5);
});

test('日出日落随城市与季节走：北京冬日昼短、成都日出更晚', () => {
  const gzSummer = D.daylightPlan({ hour: 12, day: 49, city: '广州' }); /* 夏至前后 */
  expect(gzSummer.sunriseHour).toBeGreaterThan(5.4);
  expect(gzSummer.sunriseHour).toBeLessThan(6.0);
  expect(gzSummer.sunsetHour).toBeGreaterThan(18.9);
  expect(gzSummer.sunsetHour).toBeLessThan(19.4);
  const bjWinter = D.daylightPlan({ hour: 12, day: 232, city: '北京' }); /* 冬至前后 */
  expect(bjWinter.sunriseHour).toBeGreaterThan(7.2);
  expect(bjWinter.sunriseHour).toBeLessThan(7.9);
  expect(bjWinter.sunsetHour).toBeLessThan(17.2);
  expect(bjWinter.sunsetHour - bjWinter.sunriseHour)
    .toBeLessThan(gzSummer.sunsetHour - gzSummer.sunriseHour); /* 冬日昼短 */
  const cd = D.daylightPlan({ hour: 12, day: 1, city: '成都' });
  const gz = D.daylightPlan({ hour: 12, day: 1, city: '广州' });
  expect(cd.sunriseHour).toBeGreaterThan(gz.sunriseHour + 0.3); /* 经度更西，太阳更晚到 */
  expect(cd.sunsetHour).toBeGreaterThan(gz.sunsetHour + 0.3);
  expect(gz.sunriseText).toMatch(/^\d{1,2}:\d{2}$/);
  /* 带「市」后缀照认，没收录的城市回退广州口径不编造 */
  expect(D.daylightPlan({ hour: 12, day: 1, city: '广州市' }).city).toBe('广州');
  expect(D.daylightPlan({ hour: 12, day: 1, city: '拉萨' }).city).toBe('广州');
});

test('影子随太阳走：清晨朝西、黄昏朝东、正午最短', () => {
  const dawn = D.daylightPlan({ ...GZ, hour: 7, weather: 'sun' });
  const noon = D.daylightPlan({ ...GZ, hour: 12.5, weather: 'sun' });
  const dusk = D.daylightPlan({ ...GZ, hour: 18, weather: 'sun' });
  expect(dawn.shadow.directionDeg).toBeGreaterThan(225); /* 影子朝西偏北 */
  expect(dawn.shadow.directionDeg).toBeLessThan(340);
  expect(dusk.shadow.directionDeg).toBeGreaterThan(45); /* 影子朝东 */
  expect(dusk.shadow.directionDeg).toBeLessThan(160);
  expect(noon.shadow.lengthRatio).toBeLessThan(dawn.shadow.lengthRatio);
  expect(noon.shadow.lengthRatio).toBeLessThan(dusk.shadow.lengthRatio);
  expect(noon.shadow.lengthRatio).toBeGreaterThanOrEqual(0.18);
  expect(dusk.shadow.lengthRatio).toBeLessThanOrEqual(6);
  expect(noon.shadow.opacity).toBeGreaterThan(dusk.shadow.opacity);
  expect(noon.shadow.opacity).toBeLessThanOrEqual(0.42);
});

test('天气只压光影不改口径：暴雨正午天空转灰、路灯提前亮', () => {
  const sun = D.daylightPlan({ ...GZ, hour: 12, weather: 'sun' });
  const storm = D.daylightPlan({ ...GZ, hour: 12, weather: 'storm' });
  const spread = (h) => Math.max(...rgb(h)) - Math.min(...rgb(h));
  expect(spread(storm.skyTone)).toBeLessThan(spread(sun.skyTone)); /* 更灰 */
  expect(storm.lightMul).toBeLessThan(sun.lightMul);
  expect(storm.shadow.opacity).toBeLessThan(sun.shadow.opacity);
  expect(storm.streetlight).toBeGreaterThan(sun.streetlight); /* 暴雨天路灯提前亮 */
  expect(D.daylightPlan({ ...GZ, hour: 12, weather: 'fog' }).streetlight)
    .toBeGreaterThan(storm.streetlight); /* 大雾更提前 */
  const heat = D.daylightPlan({ ...GZ, hour: 12, weather: 'heat' });
  expect(heat.lightMul).toBe(1.08); /* 与既有高温光照同值 */
  expect(heat.skyTone).toBe(sun.skyTone);
  /* 深夜天气不改夜色锚点 */
  expect(D.daylightPlan({ ...GZ, hour: 22, weather: 'storm' }).skyTone)
    .toBe(D.daylightPlan({ ...GZ, hour: 22, weather: 'sun' }).skyTone);
});

test('编排确定性与预算封顶只降不升', () => {
  const a = D.daylightPlan({ ...GZ, hour: 18.6, weather: 'rain', detailScale: 0.58 });
  expect(D.daylightPlan({ ...GZ, hour: 18.6, weather: 'rain', detailScale: 0.58 })).toEqual(a);
  expect(a.budget.newInstances).toBe(0);
  expect(a.budget.gradientStops).toBe(3);
  const blur = (s) => D.daylightPlan({ ...GZ, hour: 12, detailScale: s }).shadow.blurPx;
  expect(blur(1)).toBeLessThanOrEqual(6);
  expect(blur(0.58)).toBeLessThan(blur(1));
  expect(blur(0.2)).toBeLessThan(blur(0.58));
  expect(blur(9)).toBe(blur(1)); /* 超预算输入钳回上限 */
  /* 总编排预算硬上限一字不放宽 */
  const p = D.mapRenderPlan({ hour: 18.6, day: 1, city: '广州', weather: 'sun', zoom: 18, stores: 8 });
  expect(p.budget.hardCaps).toEqual({ windowInstances: 9000, roofUnits: 1400, sparklePoints: 900,
    canopyBlobs: 2600, cableSegments: 480, bridgeFeats: 650, reflectBands: 240, deckLightStrips: 20 });
  for (const k of Object.keys(p.budget.caps)) {
    expect(p.budget.caps[k]).toBeLessThanOrEqual(p.budget.hardCaps[k]);
  }
});

test('坏数据不抛错、不出 NaN，坏天气回退晴天', () => {
  for (const bad of [undefined, null, {}, { hour: 'x', day: NaN, city: 42, lat: '北', lng: {} },
    { hour: 99, day: -5, city: '__proto__', weather: 'hail', detailScale: 'x' },
    { hour: -3, day: 1e9, lat: 999, lng: -999, weather: 'constructor' }]) {
    const p = D.daylightPlan(bad);
    expect(JSON.stringify(p)).not.toMatch(/NaN|undefined/);
    expect(p.dark).toBeGreaterThanOrEqual(0);
    expect(p.dark).toBeLessThanOrEqual(1);
    expect(p.skyTone).toMatch(/^#[0-9A-F]{6}$/);
  }
  expect(D.daylightPlan({ ...GZ, hour: 12, weather: 'hail' }))
    .toEqual(D.daylightPlan({ ...GZ, hour: 12, weather: 'sun' }));
  expect(JSON.stringify(D.mapRenderPlan({ hour: 'x', weather: 'hail', city: '__proto__' })))
    .not.toMatch(/NaN|undefined/);
});

test('五动态方向不回退（纯视觉批不动经营口径）', () => {
  expect(D.pedLevel({ hour: 12, flow: 1, weather: 'sun' }))
    .toBeGreaterThan(D.pedLevel({ hour: 3, flow: 1, weather: 'sun' }));
  expect(D.congestionIndex({ hour: 8.5, flow: 1, weather: 'sun' }))
    .toBeGreaterThan(D.congestionIndex({ hour: 3, flow: 1, weather: 'sun' }));
  expect(D.riderDemand({ hour: 12, orders: 60, weather: 'rain' }))
    .toBeGreaterThanOrEqual(D.riderDemand({ hour: 12, orders: 60, weather: 'sun' }));
  expect(D.streetProsperity({ own: 8, rivals: 20, flow: 1.4, vacant: 0.05 }).sign)
    .toBeGreaterThan(D.streetProsperity({ own: 1, rivals: 2, flow: 0.6, vacant: 0.6 }).sign);
  const storm = D.envFactors({ weather: 'storm' });
  expect(storm.dine).toBeLessThan(1);
  expect(storm.takeout).toBeGreaterThan(1);
  expect(D.envFactors({ weather: 'sun' }).dine).toBeGreaterThan(0.99);
});

test('UI：时段预览默认跟随现在，点黄昏按日落前光影看城', () => {
  expect(D.daylightPreviewMode()).toBe('live');
  expect(D.daylightPreviewPlan(GZ)).toBeNull();
  const html = D.daylightHTML({ ...GZ, hour: 12 });
  expect(html).toContain('一天的光影');
  expect(html).toContain('跟随现在');
  expect(html).toContain('日出约');
  expect(html).toContain('日落约');
  expect(html).not.toMatch(/引擎|模型|状态机|LLM|图层|编排/);
  D.daylightPreviewSet('dusk');
  const prev = D.daylightPreviewPlan(GZ);
  expect(prev.preset).toBe('dusk');
  expect(prev.phase).toBe('黄昏');
  expect(prev.hour).toBeLessThan(prev.sunsetHour);
  expect(prev.hour).toBeGreaterThan(prev.sunsetHour - 1);
  expect(D.daylightHTML({ ...GZ, hour: 12 })).toContain('正看着黄昏的广州');
  D.daylightPreviewSet('dawn');
  expect(D.daylightPreviewPlan(GZ).phase).toBe('清晨');
  D.daylightPreviewSet('night');
  expect(D.daylightPreviewPlan(GZ).dark).toBe(1);
  D.daylightPreviewSet('坏值');
  expect(D.daylightPreviewMode()).toBe('live');
  expect(D.daylightPreviewPlan(GZ)).toBeNull();
  /* 面板里能看到这一节 */
  expect(D.dynPanelHTML({ hour: 12, day: 1, city: '广州' })).toContain('一天的光影');
});

test('UI 接线：点时段按钮切换预览并通知地图侧', () => {
  let handler = null;
  const el = { addEventListener: (ev, fn) => { handler = fn; } };
  const seen = [];
  let rerenders = 0;
  expect(D.dynBindPanel(el, { day: 1, city: '广州',
    onDaylight: (plan, mode) => seen.push([plan && plan.preset, mode]),
    rerender: () => { rerenders++; } })).toBe(true);
  const click = (val) => handler({ target: { closest: (sel) =>
    sel === '[data-dyn-daylight]'
      ? { disabled: false, getAttribute: () => val } : null } });
  click('dusk');
  expect(D.daylightPreviewMode()).toBe('dusk');
  expect(seen).toEqual([['dusk', 'dusk']]);
  click('live');
  expect(D.daylightPreviewMode()).toBe('live');
  expect(seen[1]).toEqual([null, 'live']);
  expect(rerenders).toBe(2);
});
