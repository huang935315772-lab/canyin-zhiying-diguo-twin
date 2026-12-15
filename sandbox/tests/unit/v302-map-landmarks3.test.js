/* twin v3.02 · 地图地标再扩围四城：重庆/天津/苏州/长沙各两处
 * 真实地标（来福士广场/长江索道塔、天津之眼/津塔、东方之门/
 * 虎丘塔、长沙IFS国金中心/橘子洲头毛泽东青年艺术雕塑）。
 * 坐标与高度为公开通行数值（WGS-84，2026-12-15 联网核对）：
 * 来福士 354.5 米 [106.5838,29.5682]、索道塔北站
 * [106.5792,29.5606]（塔高公开资料查不到，明说暂缺，示意
 * 体量暂按两岸高差 47 米）、天津之眼 120 米轮径 110 米
 * [117.1805,39.1534]、津塔 336.9 米 [117.1964,39.1289]、
 * 东方之门 301.8 米 [120.6747,31.3189]、虎丘塔 47.7 米
 * 倾斜约 3.5 度 [120.5764,31.3381]、长沙IFS 452.1 米
 * [112.9734,28.1954]、橘子洲雕塑高 32 长 83 宽 41 米
 * [112.9547,28.1710]。纯视觉编排：立面窗格、接触阴影、
 * 冠部光带入夜亮灯、百米以上航空障碍灯（古塔不装）；预算
 * 硬上限只降不升；切城只出本城；不改经营数值与五动态口径。
 * 同批地图侧交互一项：地标名牌开关（现有画面无点选接线，
 * 故二选一落地名牌开关），默认关、只读派生、不落存档。 */
import { test, expect, afterEach } from 'vitest';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const D = require('../../dyncity.js');

/* 城市中心 [lng, lat]：重庆/天津/长沙取 geobase.js 裁定值，
 * 苏州尚不在中心表里，取市政府公开坐标近似，地标须在本城范围 */
const CENTER = {
  '重庆': [106.551, 29.563], '天津': [117.201, 39.126],
  '苏州': [120.619, 31.300], '长沙': [112.939, 28.228],
};
const distKm = (a, b) => Math.hypot((a[0] - b[0]) * 96, (a[1] - b[1]) * 111);
const EXPECTED = {
  '重庆': [['来福士广场', 354.5], ['长江索道塔', 47]],
  '天津': [['天津之眼', 120], ['津塔', 336.9]],
  '苏州': [['东方之门', 301.8], ['虎丘塔', 47.7]],
  '长沙': [['长沙IFS国金中心', 452.1], ['橘子洲头毛泽东青年艺术雕塑', 32]],
};

afterEach(() => { D.landmarkLabelSet('off'); });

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
      for (let i = 0; i < s.profile.length; i++) {
        const [y, w] = s.profile[i];
        expect(y).toBeGreaterThanOrEqual(0); expect(y).toBeLessThanOrEqual(1);
        expect(w).toBeGreaterThan(0); expect(w).toBeLessThanOrEqual(1);
        if (i) expect(y).toBeGreaterThan(s.profile[i - 1][0]);
      }
      expect(s.form).toBeTruthy();
      expect(s.note).toBeUndefined();
    }
    expect(p.note).toContain('示意体量');
  }
  /* 索道塔高暂缺不编造：heightKnown 为假、说明写高差，其余为真 */
  const cq = D.landmarkPlan({ city: '重庆' }).sites;
  expect(cq[0].heightKnown).toBe(true);
  expect(cq[1].heightKnown).toBe(false);
  expect(cq[1].heightNote).toContain('暂缺');
  expect(cq[1].heightNote).toContain('47');
  /* 天津之眼占地取轮径 110；虎丘塔带真实倾斜；雕塑长宽比 83/41 */
  expect(D.landmarkPlan({ city: '天津' }).sites[0].footprintM).toBe(110);
  expect(D.landmarkPlan({ city: '苏州' }).sites[1].leanDeg).toBe(3.5);
  const cs = D.landmarkPlan({ city: '长沙' }).sites;
  expect(cs[1].footprintM).toBe(41);
  expect(cs[1].aspect).toBeCloseTo(83 / 41, 2);
  /* 十三城地标 id 全局不重名：广州 4 + 十二城各 2 = 28 */
  const ids = [];
  for (const city of ['广州', '深圳', '上海', '北京', '杭州', '成都', '武汉',
    '西安', '南京', ...Object.keys(CENTER)]) {
    for (const s of D.landmarkPlan({ city }).sites) ids.push(s.id);
  }
  expect(new Set(ids).size).toBe(ids.length);
  expect(ids.length).toBe(28);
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
      /* 航空障碍灯：只给百米以上高塔，虎丘塔/雕塑/索道塔不装 */
      const av = n.night.aviationLight;
      expect(av.present).toBe(s.heightM >= 100);
      expect(av.tone).toBe('#FF3B30');
      expect(av.opacity).toBe(av.present ? 1 : 0);
      expect(s.night.aviationLight.opacity).toBe(0);
      expect(av.blinkMs).toBe(1600);
    }
  }
  expect(D.landmarkPlan({ city: '苏州', dark: 1 }).sites[1].night.aviationLight.present).toBe(false);
  /* 节日夜里冠部光带染庆典色，平时是各自的灯色 */
  const fest = D.landmarkPlan({ city: '天津', dark: 1, festival: true }).sites[0];
  expect(fest.night.crownBand.tone).toBe('#E8452C');
  expect(D.landmarkPlan({ city: '天津', dark: 1 }).sites[0].night.crownBand.tone).toBe('#BFE3FF');
  /* 雾天立面对比压低，与既有立面材质同口径 */
  expect(D.landmarkPlan({ city: '重庆', weather: 'fog' }).sites[0].facade.contrast)
    .toBeLessThan(D.landmarkPlan({ city: '重庆', weather: 'sun' }).sites[0].facade.contrast);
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
      expect(p.budget.windowInstances)
        .toBe(p.sites.reduce((a, s) => a + s.facade.windowInstances, 0));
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
  /* 白天冠部光带与障碍灯强度为 0、名牌默认关，晴天画面与从前一致 */
  for (const s of gz.sites) {
    expect(s.night.crownBand.opacity).toBe(0);
    expect(s.night.aviationLight.opacity).toBe(0);
  }
  expect(gz.labels.visible).toBe(false);
  const DAY = { hour: 12, zoom: 14, stores: 8, prosperity: 72, spanM: 300, season: '夏', festival: false };
  const sun = D.mapRenderPlan({ ...DAY, weather: 'sun' });
  expect(sun.landmarks.city).toBe('广州');
  expect(sun.atmosphere.skyTone).toBe('#5FA8E6');
  expect(sun.river.sparklePoints).toBe(738);
  const strip = (p) => { const c = { ...p }; delete c.landmarks; return c; };
  for (const city of Object.keys(CENTER)) {
    const p = D.mapRenderPlan({ ...DAY, weather: 'sun', city });
    expect(p.landmarks.sites.map((s) => s.name)).toEqual(EXPECTED[city].map((r) => r[0]));
    expect(strip(p)).toEqual(strip(sun));
  }
});

test('切城只出本城、未收录城市不出地标、坏数据清洗不 NaN', () => {
  expect(D.landmarkPlan({ city: '重庆市' }).sites.map((s) => s.name))
    .toEqual(['来福士广场', '长江索道塔']);
  expect(D.landmarkPlan({ city: '苏州市' }).sites.map((s) => s.name))
    .toEqual(['东方之门', '虎丘塔']);
  for (const city of ['石家庄', '合肥', '火星', '__proto__', 'constructor'] /* 郑州 v3.03 已收录 */) {
    const p = D.landmarkPlan({ city });
    expect(p.known).toBe(false);
    expect(p.sites).toEqual([]); /* 不拿别城地标冒充 */
    expect(p.labels.items).toEqual([]);
  }
  for (const bad of [null, undefined, 42, {}, [], true, '']) {
    expect(D.landmarkPlan({ city: bad }).city).toBe('广州');
  }
  const s = JSON.stringify(D.landmarkPlan({ city: '长沙', dark: NaN, weather: '冰雹',
    prosperity: Infinity, detailScale: NaN, festival: 'x' }));
  expect(s).not.toContain('NaN');
  expect(s).not.toContain('undefined');
  expect(JSON.stringify(D.landmarkPlan(null))).not.toContain('NaN');
  expect(D.landmarkPlan({ city: '天津', weather: '冰雹' }))
    .toEqual(D.landmarkPlan({ city: '天津', weather: 'sun' }));
  /* 返回的是副本：改坏返回值不污染下一次 */
  const p1 = D.landmarkPlan({ city: '苏州' });
  p1.sites[0].lngLat[0] = 0; p1.sites[0].profile[0][1] = 99; p1.sites.length = 0;
  p1.labels.items.length = 0;
  const p2 = D.landmarkPlan({ city: '苏州' });
  expect(p2.sites.length).toBe(2);
  expect(p2.sites[0].lngLat[0]).toBe(120.6747);
  expect(p2.sites[0].profile[0][1]).toBe(1);
  expect(p2.labels.items.length).toBe(2);
});

test('地标名牌开关：默认关、打开挂名与高度、暂缺如实写、面板可切换', () => {
  expect(D.landmarkLabelMode()).toBe('off');
  const off = D.landmarkLabelPlan({ city: '重庆' });
  expect(off.visible).toBe(false);
  expect(off.items.map((i) => i.text)).toEqual([
    '来福士广场 · 高354.5米',
    '长江索道塔 · 高度暂缺，两岸高差约47米',
  ]);
  expect(D.landmarkLabelSet('on')).toBe('on');
  const on = D.landmarkLabelPlan({ city: '苏州市' });
  expect(on.visible).toBe(true);
  expect(on.items.map((i) => i.text)).toEqual(['东方之门 · 高301.8米', '虎丘塔 · 高47.7米']);
  expect(on.items[0].lngLat).toEqual([120.6747, 31.3189]);
  expect(on.items[0].anchorHeightM).toBe(Math.round(301.8 * 1.05));
  /* 地标编排里带同一份名牌，集成组一处取齐 */
  expect(D.landmarkPlan({ city: '长沙' }).labels.items.map((i) => i.name))
    .toEqual(['长沙IFS国金中心', '橘子洲头毛泽东青年艺术雕塑']);
  /* 未收录城市名牌为空，面板如实说明、不摆别城地标 */
  expect(D.landmarkLabelPlan({ city: '石家庄' }).items).toEqual([]);
  expect(D.landmarkLabelHTML({ city: '石家庄' })).toContain('还没收录');
  /* 面板：名牌一节带开关按钮，文案只写游戏世界的事 */
  const html = D.dynPanelHTML({ hour: 12, city: '天津' });
  expect(html).toContain('城里的地标');
  expect(html).toContain('天津之眼 · 高120米');
  expect(html).toContain('data-dyn-lm-label="off"');
  expect(html).not.toMatch(/NaN|undefined|引擎|状态机|模型口径/);
  /* 按钮接线：点开关切状态并重画，坏值一律关 */
  let rerenders = 0;
  const handlers = {};
  const el = { addEventListener: (ev, fn) => { handlers[ev] = fn; } };
  expect(D.dynBindPanel(el, { rerender: () => { rerenders++; } })).toBe(true);
  const btn = { disabled: false, getAttribute: () => 'off' };
  handlers.click({ target: { closest: (sel) => (sel === '[data-dyn-lm-label]' ? btn : null) } });
  expect(D.landmarkLabelMode()).toBe('off');
  expect(rerenders).toBe(1);
  expect(D.landmarkLabelSet('随便')).toBe('off');
  expect(D.landmarkLabelHTML({ city: '长沙' })).toContain('data-dyn-lm-label="on"');
});

test('只改画面不改经营：天气经营系数与五动态口径一字不动', () => {
  const before = JSON.stringify({
    wx: D.wxOpsFactors('sun'), ped: D.pedLevel({ hour: 12, weather: 'sun' }),
    cong: D.congestionIndex({ hour: 18, flow: 1.2, weather: 'rain' }),
    rider: D.riderDemand({ hour: 12, orders: 100 }),
  });
  for (const city of Object.keys(CENTER)) {
    D.landmarkPlan({ city, dark: 1, festival: true, prosperity: 90 });
    D.landmarkLabelPlan({ city });
    D.mapRenderPlan({ hour: 20, city, weather: 'storm', stores: 68, prosperity: 90 });
  }
  const after = JSON.stringify({
    wx: D.wxOpsFactors('sun'), ped: D.pedLevel({ hour: 12, weather: 'sun' }),
    cong: D.congestionIndex({ hour: 18, flow: 1.2, weather: 'rain' }),
    rider: D.riderDemand({ hour: 12, orders: 100 }),
  });
  expect(after).toBe(before);
  expect(D.wxOpsFactors('sun')).toEqual({ dine: 1, takeout: 1, ped: 1, riderSpeed: 1, fog: 0, drink: 1, hotpot: 1, util: 1, nightPed: 1, timeout: 1 });
});
