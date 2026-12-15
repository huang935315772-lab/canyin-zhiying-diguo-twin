/* twin v2.99 · 地图地标扩围：深圳/上海/北京/杭州各两处标志性建筑
 * 程序化建模编排（平安金融中心/京基100、东方明珠/上海中心、
 * 中国尊/央视总部、杭州奥体中心/雷峰塔），广州既有四处照旧。
 * 纯视觉编排：高度倍率与周边高楼同口径、立面窗格、接触阴影、
 * 夜间亮灯；预算硬上限只降不升；切城只出本城地标；晴天广州
 * 既有画面零变化；坏数据清洗；不改经营数值与五动态口径。 */
import { test, expect } from 'vitest';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const D = require('../../dyncity.js');

/* geobase.js 城市中心裁定值 [lng, lat]，地标须落在本城范围内 */
const CENTER = {
  '广州': [113.330, 23.133], '深圳': [114.057, 22.543], '上海': [121.472, 31.230],
  '北京': [116.407, 39.904], '杭州': [120.155, 30.274],
};
const distKm = (a, b) => Math.hypot((a[0] - b[0]) * 96, (a[1] - b[1]) * 111);
const EXPECTED = {
  '深圳': [['平安金融中心', 599], ['京基100', 442]],
  '上海': [['东方明珠', 468], ['上海中心', 632]],
  '北京': [['中国尊', 528], ['央视总部', 234]],
  '杭州': [['杭州奥体中心', 59], ['雷峰塔', 72]],
};

test('四城地标表完整：各两处、名称与真实高度、坐标在本城范围内', () => {
  for (const [city, rows] of Object.entries(EXPECTED)) {
    const p = D.landmarkPlan({ city });
    expect(p.city).toBe(city);
    expect(p.known).toBe(true);
    expect(p.sites.map((s) => [s.name, s.heightM])).toEqual(rows);
    for (const s of p.sites) {
      expect(s.city).toBe(city);
      expect(distKm(s.lngLat, CENTER[city])).toBeLessThan(20);
      expect(s.heightM).toBeGreaterThanOrEqual(50);
      expect(s.heightM).toBeLessThanOrEqual(650);
      expect(s.footprintM).toBeGreaterThan(0);
      /* 轮廓剖面：从地面到塔顶逐段、占比都在 0–1 */
      expect(s.profile[0][0]).toBe(0);
      expect(s.profile[s.profile.length - 1][0]).toBe(1);
      for (const [y, w] of s.profile) {
        expect(y).toBeGreaterThanOrEqual(0); expect(y).toBeLessThanOrEqual(1);
        expect(w).toBeGreaterThan(0); expect(w).toBeLessThanOrEqual(1);
      }
      expect(s.form).toBeTruthy();
      expect(s.note).toBeUndefined();
    }
    expect(p.note).toContain('示意体量');
  }
  /* 各城地标互不串城、id 全局不重名 */
  const ids = [];
  for (const city of Object.keys(CENTER)) {
    for (const s of D.landmarkPlan({ city }).sites) ids.push(s.id);
  }
  expect(new Set(ids).size).toBe(ids.length);
  expect(ids.length).toBe(12);
});

test('编排口径：高度倍率与周边高楼同为 1.05、窗格/接触阴影/夜间亮灯齐全', () => {
  const day = D.landmarkPlan({ city: '上海', dark: 0, prosperity: 72 });
  const night = D.landmarkPlan({ city: '上海', dark: 1, prosperity: 72 });
  const nightCold = D.landmarkPlan({ city: '上海', dark: 1, prosperity: 10 });
  for (let i = 0; i < day.sites.length; i++) {
    const s = day.sites[i], n = night.sites[i];
    expect(s.heightScale).toBe(1.05);
    expect(s.displayHeightM).toBe(Math.round(s.heightM * 1.05));
    expect(s.facade.glass).toBe(true);
    expect(s.facade.floors).toBe(Math.round(s.heightM / 3.1));
    expect(s.facade.windowRows).toBeGreaterThan(0);
    expect(s.facade.windowRows).toBeLessThanOrEqual(s.facade.floors);
    expect(s.contactShadow.radiusM).toBeGreaterThan(0);
    expect(s.contactShadow.opacity).toBeGreaterThan(n.contactShadow.opacity);
    expect(s.night.litRatio).toBe(0);
    expect(n.night.litRatio).toBeGreaterThan(0);
    expect(n.night.litRatio).toBeLessThanOrEqual(0.85);
    expect(n.night.crownGlow).toBeGreaterThan(0);
    expect(n.night.crownGlow).toBeGreaterThan(nightCold.sites[i].night.crownGlow);
  }
  /* 节日夜里塔顶染庆典色，平时是各自的灯色 */
  expect(D.landmarkPlan({ city: '深圳', dark: 1, festival: true }).sites[0].night.litTone).toBe('#E8452C');
  expect(D.landmarkPlan({ city: '上海', dark: 1 }).sites[0].night.litTone).toBe('#F49AC1');
  /* 雾天立面对比压低，与既有立面材质同口径 */
  expect(D.landmarkPlan({ city: '北京', weather: 'fog' }).sites[0].facade.contrast)
    .toBeLessThan(D.landmarkPlan({ city: '北京', weather: 'sun' }).sites[0].facade.contrast);
});

test('预算硬上限只降不升：每城至多 4 处、窗格计入既有上限、拉远只降', () => {
  for (const city of Object.keys(CENTER)) {
    for (const detailScale of [0.1, 0.36, 0.58, 0.82, 1]) {
      const p = D.landmarkPlan({ city, detailScale });
      expect(p.budget.maxSites).toBe(4);
      expect(p.sites.length).toBeLessThanOrEqual(4);
      expect(p.budget.windowInstances).toBeLessThanOrEqual(p.budget.windowCap);
      expect(p.budget.windowCap).toBeLessThanOrEqual(1800);
      /* 计入既有 windowInstances 硬上限 9000 之内（至多占两成） */
      expect(p.budget.windowCap)
        .toBeLessThanOrEqual(Math.floor(9000 * Math.max(0.1, detailScale) * 0.2));
      expect(p.budget.loftSegments).toBeLessThanOrEqual(48);
      expect(p.budget.loftSegments).toBeGreaterThanOrEqual(16);
    }
    const near = D.landmarkPlan({ city, detailScale: 1 });
    const far = D.landmarkPlan({ city, detailScale: 0.2 });
    expect(far.budget.windowCap).toBeLessThan(near.budget.windowCap);
    expect(far.budget.loftSegments).toBeLessThan(near.budget.loftSegments);
    expect(far.sites.length).toBe(near.sites.length); /* 地标不因拉远消失 */
  }
  /* 既有预算上限一字不放宽 */
  const b = D.detailBudget({ zoom: 15.5, stores: 8 });
  expect(b.hardCaps).toEqual({ windowInstances: 9000, roofUnits: 1400, sparklePoints: 900,
    canopyBlobs: 2600, cableSegments: 480, bridgeFeats: 650, reflectBands: 240, deckLightStrips: 20 });
});

test('广州零变化：既有四处坐标高度照旧，晴天总编排既有数值一字不差', () => {
  const gz = D.landmarkPlan({ city: '广州' });
  expect(gz.sites.map((s) => [s.name, s.lngLat, s.heightM])).toEqual([
    ['广州塔', [113.3240, 23.1089], 604],
    ['广州国际金融中心（西塔）', [113.3256, 23.1189], 440],
    ['广州周大福金融中心（东塔）', [113.3307, 23.1185], 530],
    ['中信广场', [113.3252, 23.1419], 391],
  ]);
  const DAY = { hour: 12, zoom: 14, stores: 8, prosperity: 72, spanM: 300, season: '夏', festival: false };
  const sun = D.mapRenderPlan({ ...DAY, weather: 'sun' });
  expect(sun.atmosphere.skyTone).toBe('#5FA8E6');
  expect(sun.atmosphere.fogStrength).toBe(0.32);
  expect(sun.river.sparklePoints).toBe(738);
  expect(sun.sign.brightness).toBe(0.546);
  expect(sun.green.canopyBlobs).toBe(1650);
  expect(sun.facade.office.reflect).toBe(0.829);
  expect(sun.weatherVisual.lightMul).toBe(1);
  /* 没给城市 = 广州既有画面；给了广州/广州市同结果 */
  expect(sun.landmarks.city).toBe('广州');
  expect(D.mapRenderPlan({ ...DAY, weather: 'sun', city: '广州市' }).landmarks).toEqual(sun.landmarks);
  /* 切到别城只换地标，其余画面数值不动 */
  const sz = D.mapRenderPlan({ ...DAY, weather: 'sun', city: '深圳' });
  expect(sz.landmarks.sites.map((s) => s.name)).toEqual(['平安金融中心', '京基100']);
  const strip = (p) => { const c = { ...p }; delete c.landmarks; delete c.daylight; return c; }; /* v3.15 daylight 随城市经纬度变，切城只换地标与光影 */
  expect(strip(sz)).toEqual(strip(sun));
});

test('切城只出本城、未收录城市不出地标、坏数据清洗不 NaN', () => {
  expect(D.landmarkPlan({ city: '杭州市' }).sites.map((s) => s.name))
    .toEqual(['杭州奥体中心', '雷峰塔']);
  for (const city of ['石家庄', '合肥', '火星']) { /* 长沙/重庆 v3.02、郑州 v3.03 已收录 */
    const p = D.landmarkPlan({ city });
    expect(p.known).toBe(false);
    expect(p.sites).toEqual([]); /* 不拿广州地标冒充别城 */
  }
  for (const bad of [null, undefined, 42, {}, [], true, '']) {
    expect(D.landmarkPlan({ city: bad }).city).toBe('广州');
  }
  const s = JSON.stringify(D.landmarkPlan({ city: '上海', dark: NaN, weather: '冰雹',
    prosperity: Infinity, detailScale: NaN, festival: 'x' }));
  expect(s).not.toContain('NaN');
  expect(s).not.toContain('undefined');
  expect(JSON.stringify(D.landmarkPlan(null))).not.toContain('NaN');
  /* 坏天气回退晴天口径 */
  expect(D.landmarkPlan({ city: '北京', weather: '冰雹' }))
    .toEqual(D.landmarkPlan({ city: '北京', weather: 'sun' }));
  /* 返回的是副本：改坏返回值不污染下一次 */
  const p1 = D.landmarkPlan({ city: '深圳' });
  p1.sites[0].lngLat[0] = 0; p1.sites[0].profile[0][1] = 99; p1.sites.length = 0;
  const p2 = D.landmarkPlan({ city: '深圳' });
  expect(p2.sites.length).toBe(2);
  expect(p2.sites[0].lngLat[0]).toBe(114.0504);
  expect(p2.sites[0].profile[0][1]).toBe(1);
});

test('只改画面不改经营：天气经营系数与五动态口径一字不动', () => {
  expect(D.wxOpsFactors('sun')).toEqual({ dine: 1, takeout: 1, ped: 1, riderSpeed: 1, fog: 0, drink: 1, hotpot: 1, util: 1, nightPed: 1, timeout: 1 });
  expect(D.pedLevel({ hour: 12, flow: 1, weather: 'sun' }))
    .toBeGreaterThan(D.pedLevel({ hour: 3, flow: 1, weather: 'sun' }));
  expect(D.congestionIndex({ hour: 18, flow: 1.2, weather: 'rain' }))
    .toBeGreaterThan(D.congestionIndex({ hour: 3, flow: 1, weather: 'sun' }));
  expect(D.riderDemand({ hour: 12, orders: 100 })).toBeGreaterThan(0);
});
