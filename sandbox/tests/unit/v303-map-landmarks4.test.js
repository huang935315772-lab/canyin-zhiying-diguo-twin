/* twin v3.03 · 地图地标再扩围四城：郑州/青岛/厦门/昆明各两处
 * 真实地标（中原福塔/二七纪念塔、五月的风/青岛电视塔、
 * 厦门双子塔/鼓浪屿日光岩、金马碧鸡坊/西山龙门）。
 * 坐标与高度为公开通行数值（WGS-84，2026-12-15 联网核对
 * 维基百科等公开条目）：中原福塔 388 米（主体 268+桅杆
 * 120）[113.7228,34.7247]、二七纪念塔 63 米 14 层
 * [113.6604,34.7533]、五月的风高 30 米直径 27 米
 * [120.3853,36.0615]、青岛电视塔 232 米（太平山海拔
 * 116 米不计入塔高）[120.3502,36.0690]、厦门双子塔双塔
 * 构架顶均 300 米 [118.0887,24.4356]、日光岩岩顶海拔
 * 92.68 米（巨石本身高 40 多米，名牌只写海拔不编石高）
 * [118.0657,24.4440]、金马碧鸡坊双坊各高 12 米宽 18 米
 * [102.7083,25.0363]、西山龙门为崖壁石窟无单体建筑高
 * （门坊高 2.83 米、崖壁段长约 66.5 米，高度暂缺明说，
 * 示意体量暂按段长）[102.6390,24.9522]。纯视觉编排：
 * 立面窗格、接触阴影、冠部光带入夜亮灯、百米以上航空
 * 障碍灯（日光岩/牌坊/石窟不装）；预算硬上限只降不升；
 * 切城只出本城；不改经营数值与五动态口径；名牌开关
 * 兼容新城。 */
import { test, expect, afterEach } from 'vitest';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const D = require('../../dyncity.js');

/* 城市中心 [lng, lat]：郑州/昆明取 geobase.js 裁定值，
 * 青岛取市政府公开坐标、厦门取市中心公开坐标近似，
 * 地标须在本城范围（西山龙门在城西约 15 公里） */
const CENTER = {
  '郑州': [113.665, 34.758], '青岛': [120.383, 36.067],
  '厦门': [118.089, 24.480], '昆明': [102.712, 25.041],
};
const distKm = (a, b) => Math.hypot((a[0] - b[0]) * 96, (a[1] - b[1]) * 111);
const EXPECTED = {
  '郑州': [['中原福塔', 388], ['二七纪念塔', 63]],
  '青岛': [['五月的风', 30], ['青岛电视塔', 232]],
  '厦门': [['厦门双子塔', 300], ['鼓浪屿日光岩', 92.68]],
  '昆明': [['金马碧鸡坊', 12], ['西山龙门', 66.5]],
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
      expect(s.heightM).toBeGreaterThanOrEqual(10);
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
  /* 日光岩只报海拔、龙门高度暂缺：heightKnown 为假、说明如实，
   * 其余六处为真，不把海拔/段长说成建筑高 */
  const xm = D.landmarkPlan({ city: '厦门' }).sites;
  expect(xm[0].heightKnown).toBe(true);
  expect(xm[1].heightKnown).toBe(false);
  expect(xm[1].heightNote).toContain('海拔92.68');
  const km = D.landmarkPlan({ city: '昆明' }).sites;
  expect(km[0].heightKnown).toBe(true);
  expect(km[1].heightKnown).toBe(false);
  expect(km[1].heightNote).toContain('暂缺');
  expect(km[1].heightNote).toContain('66.5');
  expect(D.landmarkPlan({ city: '郑州' }).sites.every((s) => s.heightKnown)).toBe(true);
  expect(D.landmarkPlan({ city: '青岛' }).sites.every((s) => s.heightKnown)).toBe(true);
  /* 五月的风占地取直径 27；金马碧鸡坊占地取坊宽 18 */
  expect(D.landmarkPlan({ city: '青岛' }).sites[0].footprintM).toBe(27);
  expect(km[0].footprintM).toBe(18);
  /* 十七城地标 id 全局不重名：广州 4 + 十六城各 2 = 36 */
  const ids = [];
  for (const city of ['广州', '深圳', '上海', '北京', '杭州', '成都', '武汉',
    '西安', '南京', '重庆', '天津', '苏州', '长沙', ...Object.keys(CENTER)]) {
    for (const s of D.landmarkPlan({ city }).sites) ids.push(s.id);
  }
  expect(new Set(ids).size).toBe(ids.length);
  expect(ids.length).toBe(36);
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
      expect(s.facade.floors).toBe(Math.max(1, Math.round(s.heightM / 3.1)));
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
      /* 航空障碍灯：只给百米以上高塔，日光岩/牌坊/石窟不装 */
      const av = n.night.aviationLight;
      expect(av.present).toBe(s.heightM >= 100);
      expect(av.tone).toBe('#FF3B30');
      expect(av.opacity).toBe(av.present ? 1 : 0);
      expect(s.night.aviationLight.opacity).toBe(0);
      expect(av.blinkMs).toBe(1600);
    }
  }
  expect(D.landmarkPlan({ city: '厦门', dark: 1 }).sites[1].night.aviationLight.present).toBe(false);
  expect(D.landmarkPlan({ city: '昆明', dark: 1 }).sites[1].night.aviationLight.present).toBe(false);
  /* 节日夜里冠部光带染庆典色，平时是各自的灯色 */
  const fest = D.landmarkPlan({ city: '青岛', dark: 1, festival: true }).sites[0];
  expect(fest.night.crownBand.tone).toBe('#E8452C');
  expect(D.landmarkPlan({ city: '青岛', dark: 1 }).sites[0].night.crownBand.tone).toBe('#FF6B4A');
  /* 雾天立面对比压低，与既有立面材质同口径 */
  expect(D.landmarkPlan({ city: '郑州', weather: 'fog' }).sites[0].facade.contrast)
    .toBeLessThan(D.landmarkPlan({ city: '郑州', weather: 'sun' }).sites[0].facade.contrast);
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
  expect(D.landmarkPlan({ city: '郑州市' }).sites.map((s) => s.name))
    .toEqual(['中原福塔', '二七纪念塔']);
  expect(D.landmarkPlan({ city: '昆明市' }).sites.map((s) => s.name))
    .toEqual(['金马碧鸡坊', '西山龙门']);
  for (const city of ['石家庄', '合肥', '火星', '__proto__', 'constructor']) {
    const p = D.landmarkPlan({ city });
    expect(p.known).toBe(false);
    expect(p.sites).toEqual([]); /* 不拿别城地标冒充 */
    expect(p.labels.items).toEqual([]);
  }
  for (const bad of [null, undefined, 42, {}, [], true, '']) {
    expect(D.landmarkPlan({ city: bad }).city).toBe('广州');
  }
  const s = JSON.stringify(D.landmarkPlan({ city: '厦门', dark: NaN, weather: '冰雹',
    prosperity: Infinity, detailScale: NaN, festival: 'x' }));
  expect(s).not.toContain('NaN');
  expect(s).not.toContain('undefined');
  expect(JSON.stringify(D.landmarkPlan(null))).not.toContain('NaN');
  expect(D.landmarkPlan({ city: '青岛', weather: '冰雹' }))
    .toEqual(D.landmarkPlan({ city: '青岛', weather: 'sun' }));
  /* 返回的是副本：改坏返回值不污染下一次 */
  const p1 = D.landmarkPlan({ city: '郑州' });
  p1.sites[0].lngLat[0] = 0; p1.sites[0].profile[0][1] = 99; p1.sites.length = 0;
  p1.labels.items.length = 0;
  const p2 = D.landmarkPlan({ city: '郑州' });
  expect(p2.sites.length).toBe(2);
  expect(p2.sites[0].lngLat[0]).toBe(113.7228);
  expect(p2.sites[0].profile[0][1]).toBe(1);
  expect(p2.labels.items.length).toBe(2);
});

test('地标名牌开关兼容新城：默认关、打开挂名与高度、海拔/暂缺如实写', () => {
  expect(D.landmarkLabelMode()).toBe('off');
  const off = D.landmarkLabelPlan({ city: '厦门' });
  expect(off.visible).toBe(false);
  expect(off.items.map((i) => i.text)).toEqual([
    '厦门双子塔 · 高300米',
    '鼓浪屿日光岩 · 岩顶海拔92.68米',
  ]);
  expect(D.landmarkLabelPlan({ city: '昆明' }).items.map((i) => i.text)).toEqual([
    '金马碧鸡坊 · 高12米',
    '西山龙门 · 高度暂缺，石窟崖壁段长约66.5米',
  ]);
  expect(D.landmarkLabelSet('on')).toBe('on');
  const on = D.landmarkLabelPlan({ city: '郑州市' });
  expect(on.visible).toBe(true);
  expect(on.items.map((i) => i.text)).toEqual(['中原福塔 · 高388米', '二七纪念塔 · 高63米']);
  expect(on.items[0].lngLat).toEqual([113.7228, 34.7247]);
  expect(on.items[0].anchorHeightM).toBe(Math.round(388 * 1.05));
  /* 地标编排里带同一份名牌，集成组一处取齐 */
  expect(D.landmarkPlan({ city: '青岛' }).labels.items.map((i) => i.name))
    .toEqual(['五月的风', '青岛电视塔']);
  /* 未收录城市名牌为空，面板如实说明、不摆别城地标 */
  expect(D.landmarkLabelPlan({ city: '石家庄' }).items).toEqual([]);
  expect(D.landmarkLabelHTML({ city: '石家庄' })).toContain('还没收录');
  /* 面板：名牌一节带开关按钮，文案只写游戏世界的事 */
  const html = D.dynPanelHTML({ hour: 12, city: '青岛' });
  expect(html).toContain('城里的地标');
  expect(html).toContain('五月的风 · 高30米');
  expect(html).toContain('data-dyn-lm-label="off"');
  expect(html).not.toMatch(/NaN|undefined|引擎|状态机|模型口径/);
  expect(D.landmarkLabelSet('随便')).toBe('off');
  expect(D.landmarkLabelHTML({ city: '昆明' })).toContain('data-dyn-lm-label="on"');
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
