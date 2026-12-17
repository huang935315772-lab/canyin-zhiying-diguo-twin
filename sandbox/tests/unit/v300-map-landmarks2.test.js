/* twin v3.00 · 地图地标再扩围四城：成都/武汉/西安/南京各两处
 * 真实地标（天府熊猫塔/新世纪环球中心、黄鹤楼/武汉长江大桥
 * 桥头堡、大雁塔/西安钟楼、紫峰大厦/南京长江大桥桥头堡）。
 * 坐标与高度为公开通行数值（WGS-84）：熊猫塔 339 米
 * [104.0922,30.6646]、环球中心 100 米长 500 宽 400
 * [104.0608,30.5711]、黄鹤楼 51.4 米 [114.2969,30.5469]、
 * 武汉桥头堡 35 米 [114.2884,30.5496]、大雁塔 64.1 米
 * [108.9593,34.2198]、钟楼 36 米 [108.9424,34.2610]、
 * 紫峰大厦 450 米 [118.7781,32.0625]、南京桥头堡 70.4 米
 * [118.7397,32.1153]。纯视觉编排：立面窗格、接触阴影、
 * 冠部光带入夜亮灯、百米以上航空障碍灯；预算硬上限只降
 * 不升；切城只出本城；不改经营数值与五动态口径。 */
import { test, expect } from 'vitest';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const D = require('../../dyncity.js');

/* geobase.js 城市中心裁定值 [lng, lat]，地标须落在本城范围内 */
const CENTER = {
  '成都': [104.066, 30.660], '武汉': [114.305, 30.593],
  '西安': [108.940, 34.261], '南京': [118.797, 32.060],
};
const distKm = (a, b) => Math.hypot((a[0] - b[0]) * 96, (a[1] - b[1]) * 111);
const EXPECTED = {
  '成都': [['天府熊猫塔', 339], ['新世纪环球中心', 100]],
  '武汉': [['黄鹤楼', 51.4], ['武汉长江大桥桥头堡', 35]],
  '西安': [['大雁塔', 64.1], ['西安钟楼', 36]],
  '南京': [['紫峰大厦', 450], ['南京长江大桥桥头堡', 70.4]],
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
      expect(s.heightM).toBeGreaterThanOrEqual(30);
      expect(s.heightM).toBeLessThanOrEqual(650);
      expect(s.footprintM).toBeGreaterThan(0);
      expect(s.aspect).toBeGreaterThanOrEqual(1);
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
  /* 环球中心长 500 宽 400：长宽比 1.25、占地取宽边；其余近方形 */
  const cd = D.landmarkPlan({ city: '成都' }).sites;
  expect(cd[1].aspect).toBe(1.25);
  expect(cd[1].footprintM).toBe(400);
  expect(cd[0].aspect).toBe(1);
  /* 九城地标 id 全局不重名：广州 4 + 八城各 2 = 20 */
  const ids = [];
  for (const city of ['广州', '深圳', '上海', '北京', '杭州', ...Object.keys(CENTER)]) {
    for (const s of D.landmarkPlan({ city }).sites) ids.push(s.id);
  }
  expect(new Set(ids).size).toBe(ids.length);
  expect(ids.length).toBe(20);
});

test('编排口径：高度倍率 1.05、窗格/接触阴影/冠部光带/障碍灯齐全', () => {
  for (const city of Object.keys(CENTER)) {
    const day = D.landmarkPlan({ city, dark: 0, prosperity: 72 });
    const night = D.landmarkPlan({ city, dark: 1, prosperity: 72 });
    const nightCold = D.landmarkPlan({ city, dark: 1, prosperity: 10 });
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
      /* 冠部光带：白天不亮、入夜亮起且随繁荣度，贴塔顶一圈 */
      expect(s.night.crownBand.opacity).toBe(0);
      expect(n.night.crownBand.opacity).toBe(n.night.crownGlow);
      expect(n.night.crownBand.opacity).toBeGreaterThan(0);
      expect(n.night.crownBand.opacity)
        .toBeGreaterThan(nightCold.sites[i].night.crownBand.opacity);
      expect(n.night.crownBand.heightRatio).toBe(0.985);
      expect(n.night.crownBand.thicknessM).toBeGreaterThanOrEqual(2);
      expect(n.night.crownBand.tone).toBe(n.night.litTone);
      expect(s.night.litRatio).toBe(0);
      expect(n.night.litRatio).toBeGreaterThan(0);
      expect(n.night.litRatio).toBeLessThanOrEqual(0.85);
      /* 航空障碍灯：只给百米以上高塔，古塔古楼桥头堡不装 */
      const av = n.night.aviationLight;
      expect(av.present).toBe(s.heightM >= 100);
      expect(av.tone).toBe('#FF3B30');
      expect(av.opacity).toBe(av.present ? 1 : 0);
      expect(s.night.aviationLight.opacity).toBe(0);
      expect(av.blinkMs).toBe(1600);
    }
  }
  /* 节日夜里冠部光带染庆典色，平时是各自的灯色 */
  const fest = D.landmarkPlan({ city: '南京', dark: 1, festival: true }).sites[0];
  expect(fest.night.crownBand.tone).toBe('#E8452C');
  expect(D.landmarkPlan({ city: '南京', dark: 1 }).sites[0].night.crownBand.tone).toBe('#BFE3FF');
  /* 雾天立面对比压低，与既有立面材质同口径 */
  expect(D.landmarkPlan({ city: '成都', weather: 'fog' }).sites[0].facade.contrast)
    .toBeLessThan(D.landmarkPlan({ city: '成都', weather: 'sun' }).sites[0].facade.contrast);
});

test('预算硬上限只降不升：每城至多 4 处、窗格计入既有上限、拉远只降', () => {
  for (const city of Object.keys(CENTER)) {
    for (const detailScale of [0.1, 0.36, 0.58, 0.82, 1]) {
      const p = D.landmarkPlan({ city, detailScale });
      expect(p.budget.maxSites).toBe(4);
      expect(p.sites.length).toBeLessThanOrEqual(4);
      expect(p.budget.windowInstances).toBeLessThanOrEqual(p.budget.windowCap);
      expect(p.budget.windowCap).toBeLessThanOrEqual(1800);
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

test('既有城市零回退：广州四处照旧、切新城只换地标其余画面不动', () => {
  const gz = D.landmarkPlan({ city: '广州' });
  expect(gz.sites.map((s) => [s.name, s.lngLat, s.heightM])).toEqual([
    ['广州塔', [113.3240, 23.1089], 604],
    ['广州国际金融中心（西塔）', [113.3256, 23.1189], 440],
    ['广州周大福金融中心（东塔）', [113.3307, 23.1185], 530],
    ['中信广场', [113.3252, 23.1419], 391],
  ]);
  /* 白天冠部光带与障碍灯强度为 0，晴天画面与从前一致 */
  for (const s of gz.sites) {
    expect(s.night.crownBand.opacity).toBe(0);
    expect(s.night.aviationLight.opacity).toBe(0);
  }
  const DAY = { hour: 12, zoom: 14, stores: 8, prosperity: 72, spanM: 300, season: '夏', festival: false };
  const sun = D.mapRenderPlan({ ...DAY, weather: 'sun' });
  expect(sun.landmarks.city).toBe('广州');
  expect(sun.atmosphere.skyTone).toBe('#5FA8E6');
  expect(sun.river.sparklePoints).toBe(738);
  const strip = (p) => { const c = { ...p }; delete c.landmarks; delete c.daylight; delete c.aerial; return c; }; /* v3.15 daylight 随城市经纬度变、v3.20 aerial 雾色随 daylight 走，切城只换地标与光影 */
  for (const city of Object.keys(CENTER)) {
    const p = D.mapRenderPlan({ ...DAY, weather: 'sun', city });
    expect(p.landmarks.sites.map((s) => s.name)).toEqual(EXPECTED[city].map((r) => r[0]));
    expect(strip(p)).toEqual(strip(sun));
  }
});

test('切城只出本城、未收录城市不出地标、坏数据清洗不 NaN', () => {
  expect(D.landmarkPlan({ city: '成都市' }).sites.map((s) => s.name))
    .toEqual(['天府熊猫塔', '新世纪环球中心']);
  expect(D.landmarkPlan({ city: '西安市' }).sites.map((s) => s.name))
    .toEqual(['大雁塔', '西安钟楼']);
  for (const city of ['石家庄', '合肥', '火星']) { /* 长沙/重庆 v3.02、郑州 v3.03 已收录 */
    const p = D.landmarkPlan({ city });
    expect(p.known).toBe(false);
    expect(p.sites).toEqual([]); /* 不拿别城地标冒充 */
  }
  for (const bad of [null, undefined, 42, {}, [], true, '']) {
    expect(D.landmarkPlan({ city: bad }).city).toBe('广州');
  }
  const s = JSON.stringify(D.landmarkPlan({ city: '武汉', dark: NaN, weather: '冰雹',
    prosperity: Infinity, detailScale: NaN, festival: 'x' }));
  expect(s).not.toContain('NaN');
  expect(s).not.toContain('undefined');
  expect(JSON.stringify(D.landmarkPlan(null))).not.toContain('NaN');
  expect(D.landmarkPlan({ city: '南京', weather: '冰雹' }))
    .toEqual(D.landmarkPlan({ city: '南京', weather: 'sun' }));
  /* 返回的是副本：改坏返回值不污染下一次 */
  const p1 = D.landmarkPlan({ city: '成都' });
  p1.sites[0].lngLat[0] = 0; p1.sites[0].profile[0][1] = 99; p1.sites.length = 0;
  const p2 = D.landmarkPlan({ city: '成都' });
  expect(p2.sites.length).toBe(2);
  expect(p2.sites[0].lngLat[0]).toBe(104.0922);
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
