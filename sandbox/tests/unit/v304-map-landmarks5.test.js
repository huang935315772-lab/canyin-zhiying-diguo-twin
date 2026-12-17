/* twin v3.04 · 地图地标再扩围四城：大连/沈阳/哈尔滨/福州
 * 各两处真实地标（大连裕景中心/大连广播电视塔、辽宁广播
 * 电视塔/市府恒隆广场、龙塔/圣索菲亚教堂、福州世茂国际
 * 中心/白塔）。
 * 坐标与高度为公开通行数值（WGS-84，2026-12-15 联网核对
 * 维基百科、CTBUH 等公开条目）：大连裕景中心建筑高
 * 383.2 米（天线尖 388 米不取）[121.6244,38.9175]、大连
 * 广播电视塔 190.5 米（绿山山高不计入塔高）
 * [121.6275,38.9051]；星海广场华表已于 2016 年拆除，
 * 不收录。辽宁广播电视塔 305.5 米（塔楼 187–215.3 米、
 * 最大直径 43.9 米）[123.4279,41.7804]、市府恒隆广场取
 * 已建成的 1 号楼 350.6 米（384 米为停工 2 号楼）
 * [123.4275,41.7994]。龙塔 336 米（观光层 181–206 米）
 * [126.6744,45.7458]、圣索菲亚教堂通高 53.35 米、占地
 * 721 平方米 [126.6213,45.7682]。福州世茂国际中心
 * 273 米 [119.3064,26.0687]、白塔七层八角高 41 米
 * [119.3008,26.0808]。纯视觉编排：预算硬上限只降不升；
 * 切城只出本城；不改经营数值与五动态口径；名牌开关兼容
 * 新城。本版 UI 一项：地标「看过」标记，只记当次打开
 * 游戏期间、不落存档。 */
import { test, expect, afterEach } from 'vitest';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const D = require('../../dyncity.js');

/* 城市中心 [lng, lat]：沈阳/哈尔滨/福州取 geobase.js 裁定值，
 * 大连取市政府公开坐标近似，地标须在本城范围 */
const CENTER = {
  '大连': [121.614, 38.914], '沈阳': [123.432, 41.805],
  '哈尔滨': [126.642, 45.757], '福州': [119.297, 26.078],
};
const distKm = (a, b) => Math.hypot((a[0] - b[0]) * 96, (a[1] - b[1]) * 111);
const EXPECTED = {
  '大连': [['大连裕景中心', 383.2], ['大连广播电视塔', 190.5]],
  '沈阳': [['辽宁广播电视塔', 305.5], ['市府恒隆广场', 350.6]],
  '哈尔滨': [['龙塔', 336], ['圣索菲亚教堂', 53.35]],
  '福州': [['福州世茂国际中心', 273], ['白塔', 41]],
};

afterEach(() => { D.landmarkLabelSet('off'); D.landmarkSeenClear(); });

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
      expect(s.heightKnown).toBe(true);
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
    }
    expect(p.note).toContain('示意体量');
  }
  /* 彩电塔占地取塔楼最大直径取整 44；索菲亚占地 721 平方米约 27 */
  expect(D.landmarkPlan({ city: '沈阳' }).sites[0].footprintM).toBe(44);
  expect(D.landmarkPlan({ city: '哈尔滨' }).sites[1].footprintM).toBe(27);
  /* 二十一城地标 id 全局不重名：广州 4 + 二十城各 2 = 44 */
  const ids = [];
  for (const city of ['广州', '深圳', '上海', '北京', '杭州', '成都', '武汉',
    '西安', '南京', '重庆', '天津', '苏州', '长沙', '郑州', '青岛', '厦门',
    '昆明', ...Object.keys(CENTER)]) {
    for (const s of D.landmarkPlan({ city }).sites) ids.push(s.id);
  }
  expect(new Set(ids).size).toBe(ids.length);
  expect(ids.length).toBe(44);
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
      /* 航空障碍灯：只给百米以上高塔，教堂/古塔不装 */
      const av = n.night.aviationLight;
      expect(av.present).toBe(s.heightM >= 100);
      expect(av.tone).toBe('#FF3B30');
      expect(av.opacity).toBe(av.present ? 1 : 0);
      expect(s.night.aviationLight.opacity).toBe(0);
      expect(av.blinkMs).toBe(1600);
    }
  }
  expect(D.landmarkPlan({ city: '哈尔滨', dark: 1 }).sites[1].night.aviationLight.present).toBe(false);
  expect(D.landmarkPlan({ city: '福州', dark: 1 }).sites[1].night.aviationLight.present).toBe(false);
  const fest = D.landmarkPlan({ city: '哈尔滨', dark: 1, festival: true }).sites[0];
  expect(fest.night.crownBand.tone).toBe('#E8452C');
  expect(D.landmarkPlan({ city: '哈尔滨', dark: 1 }).sites[0].night.crownBand.tone).toBe('#F2C14E');
  expect(D.landmarkPlan({ city: '沈阳', weather: 'fog' }).sites[0].facade.contrast)
    .toBeLessThan(D.landmarkPlan({ city: '沈阳', weather: 'sun' }).sites[0].facade.contrast);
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
    expect(far.sites.length).toBe(near.sites.length);
  }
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
  expect(D.landmarkPlan({ city: '大连市' }).sites.map((s) => s.name))
    .toEqual(['大连裕景中心', '大连广播电视塔']);
  expect(D.landmarkPlan({ city: '哈尔滨市' }).sites.map((s) => s.name))
    .toEqual(['龙塔', '圣索菲亚教堂']);
  for (const city of ['石家庄', '合肥', '火星', '__proto__', 'constructor']) {
    const p = D.landmarkPlan({ city });
    expect(p.known).toBe(false);
    expect(p.sites).toEqual([]);
    expect(p.labels.items).toEqual([]);
    expect(D.landmarkSeenPlan({ city }).total).toBe(0);
  }
  for (const bad of [null, undefined, 42, {}, [], true, '']) {
    expect(D.landmarkPlan({ city: bad }).city).toBe('广州');
  }
  const s = JSON.stringify(D.landmarkPlan({ city: '福州', dark: NaN, weather: '冰雹',
    prosperity: Infinity, detailScale: NaN, festival: 'x' }));
  expect(s).not.toContain('NaN');
  expect(s).not.toContain('undefined');
  expect(JSON.stringify(D.landmarkPlan(null))).not.toContain('NaN');
  expect(D.landmarkPlan({ city: '沈阳', weather: '冰雹' }))
    .toEqual(D.landmarkPlan({ city: '沈阳', weather: 'sun' }));
  const p1 = D.landmarkPlan({ city: '大连' });
  p1.sites[0].lngLat[0] = 0; p1.sites[0].profile[0][1] = 99; p1.sites.length = 0;
  const p2 = D.landmarkPlan({ city: '大连' });
  expect(p2.sites.length).toBe(2);
  expect(p2.sites[0].lngLat[0]).toBe(121.6244);
  expect(p2.sites[0].profile[0][1]).toBe(1);
});

test('名牌开关兼容新城 + 看过标记：默认未看、点标记/撤销、切城各算各的', () => {
  expect(D.landmarkLabelMode()).toBe('off');
  expect(D.landmarkLabelPlan({ city: '哈尔滨' }).items.map((i) => i.text)).toEqual([
    '龙塔 · 高336米', '圣索菲亚教堂 · 高53.35米',
  ]);
  expect(D.landmarkLabelSet('on')).toBe('on');
  expect(D.landmarkLabelPlan({ city: '福州市' }).visible).toBe(true);
  expect(D.landmarkLabelPlan({ city: '福州' }).items.map((i) => i.text)).toEqual([
    '福州世茂国际中心 · 高273米', '白塔 · 高41米',
  ]);
  /* 看过标记：默认 0/2，标记一处变 1/2，再点撤销 */
  expect(D.landmarkSeenPlan({ city: '哈尔滨' })).toMatchObject({ total: 2, seen: 0 });
  expect(D.landmarkSeenToggle('heb-dragon-tower')).toEqual({ id: 'heb-dragon-tower', seen: true });
  expect(D.landmarkSeenPlan({ city: '哈尔滨' }).seen).toBe(1);
  /* 切城各算各的：哈尔滨看过不串到福州 */
  expect(D.landmarkSeenPlan({ city: '福州' }).seen).toBe(0);
  D.landmarkSeenToggle('fz-white-pagoda');
  expect(D.landmarkSeenPlan({ city: '福州' }).seen).toBe(1);
  expect(D.landmarkSeenToggle('heb-dragon-tower').seen).toBe(false);
  expect(D.landmarkSeenPlan({ city: '哈尔滨' }).seen).toBe(0);
  /* 认不出的 id 不记、坏数据不抛错 */
  for (const bad of ['nope', '', null, undefined, 42, {}, '__proto__']) {
    expect(D.landmarkSeenToggle(bad)).toBeNull();
  }
  expect(D.landmarkSeenPlan({ city: '福州' }).seen).toBe(1);
  /* 面板：看过进度与标记按钮可见，文案只写游戏世界的事 */
  const html = D.dynPanelHTML({ hour: 12, city: '福州' });
  expect(html).toContain('城里的地标');
  expect(html).toContain('福州的地标看过 1/2 处');
  expect(html).toContain('data-dyn-lm-seen="fz-white-pagoda"');
  expect(html).toContain('白塔看过了 ✓');
  expect(html).toContain('标记看过福州世茂国际中心');
  expect(html).not.toMatch(/NaN|undefined|引擎|状态机|模型口径/);
  /* 两处都看过时如实说都看过了 */
  D.landmarkSeenToggle('fz-shimao-center');
  expect(D.landmarkLabelHTML({ city: '福州' })).toContain('看过 2/2 处，都看过了');
  /* 面板按钮接线：点标记按钮真切换并重画 */
  let handler = null; let rerenders = 0;
  const el = { addEventListener: (ev, fn) => { handler = fn; } };
  expect(D.dynBindPanel(el, { rerender: () => { rerenders++; } })).toBe(true);
  const btn = { disabled: false, getAttribute: () => 'dl-tv-tower' };
  handler({ target: { closest: (sel) => (sel === '[data-dyn-lm-seen]' ? btn : null) } });
  expect(D.landmarkSeenPlan({ city: '大连' }).seen).toBe(1);
  expect(rerenders).toBe(1);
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
    D.landmarkSeenPlan({ city });
    D.mapRenderPlan({ hour: 20, city, weather: 'storm', stores: 68, prosperity: 90 });
  }
  D.landmarkSeenToggle('sy-forum66');
  const after = JSON.stringify({
    wx: D.wxOpsFactors('sun'), ped: D.pedLevel({ hour: 12, weather: 'sun' }),
    cong: D.congestionIndex({ hour: 18, flow: 1.2, weather: 'rain' }),
    rider: D.riderDemand({ hour: 12, orders: 100 }),
  });
  expect(after).toBe(before);
  expect(D.wxOpsFactors('sun')).toEqual({ dine: 1, takeout: 1, ped: 1, riderSpeed: 1, fog: 0, drink: 1, hotpot: 1, util: 1, nightPed: 1, timeout: 1 });
});
