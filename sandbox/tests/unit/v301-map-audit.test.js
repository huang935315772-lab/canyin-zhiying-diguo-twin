/* twin v3.01 全面深查 C 组（地图地标 + 全域）：九城地标隔离/预算/
 * 夜灯/坏数据守卫回归。重点复现：原型键城市与天气（__proto__/
 * constructor/toString）此前会让地标编排抛错、天气系数变 NaN 毒化
 * 经营口径；节日坏值在直调与总编排口径不一致；天空编排时段被
 * 通用钳制压到 9 点；坏档节日装饰与街区走势老键膨胀不回收。 */
import { test, expect, afterEach } from 'vitest';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const D = require('../../dyncity.js');

const CITIES = ['广州', '深圳', '上海', '北京', '杭州', '成都', '武汉', '西安', '南京'];
const PROTO_KEYS = ['__proto__', 'constructor', 'toString', 'hasOwnProperty', 'valueOf'];

afterEach(() => { delete globalThis.GAME; });

test('原型键城市：不抛错、不冒充别城、天气口径回退广州', () => {
  for (const city of PROTO_KEYS) {
    const p = D.landmarkPlan({ city });
    expect(p.known).toBe(false);
    expect(p.sites).toEqual([]);
    expect(D.wxCityKey(city)).toBeNull();
    const w = D.wxOfDay(214, { city });
    expect(w.city).toBe('广州');
    expect(Number.isFinite(w.temp)).toBe(true);
    const parts = D.wxStoreParts({ city, kind: '火锅' }, 214);
    expect(parts.city).toBe('广州');
    expect(Number.isFinite(parts.factor)).toBe(true);
    expect(Number.isFinite(parts.takeoutFactor)).toBe(true);
  }
});

test('原型键天气/季节：五动态与画面编排回退晴天、不出 NaN', () => {
  for (const weather of PROTO_KEYS) {
    expect(D.wxOpsFactors(weather)).toEqual(D.wxOpsFactors('sun'));
    expect(D.pedLevel({ hour: 12, weather })).toBe(D.pedLevel({ hour: 12, weather: 'sun' }));
    expect(D.congestionIndex({ hour: 12, weather })).toBe(D.congestionIndex({ hour: 12, weather: 'sun' }));
    expect(D.riderSpeedFactor({ weather })).toBe(1);
    expect(D.carSpeedFactor({ weather })).toBe(D.carSpeedFactor({ weather: 'sun' }));
    expect(D.pedConversion({ weather })).toBe(D.pedConversion({ weather: 'sun' }));
    expect(D.envFactors({ weather, season: weather }).dine).toBe(1);
    expect(D.landmarkPlan({ city: '成都', weather }))
      .toEqual(D.landmarkPlan({ city: '成都', weather: 'sun' }));
    expect(D.mapRenderPlan({ hour: 12, weather, city: '武汉' }).atmosphere.weather).toBe('sun');
    const plan = D.mapRenderPlan({ hour: 12, weather, season: weather });
    expect(Number.isFinite(plan.atmosphere.fogStrength)).toBe(true);
    expect(Number.isFinite(plan.green.canopyBlobs)).toBe(true);
    expect(plan.green.season).toBe('夏');
    expect(D.greenPlan({ season: weather }).canopyBlobs)
      .toBe(D.greenPlan({ season: '夏' }).canopyBlobs);
  }
});

test('原型键天气应对：坏动作不收费、坏存档动作不毒化系数', () => {
  globalThis.GAME = {
    state: { time: { day: 214 }, eco: { dyn242: {
      wxPrep: { 215: { actions: JSON.parse('{"__proto__":{},"constructor":{}}'), spent: 0 } },
      settled: {}, streetHist: {}, traj: [], wxLog: [],
      v244: { light: { mode: 'auto', charged: {}, log: [] }, fest: { decor: {}, log: [] } },
      v296: { news: {} } } },
      stores: { list: [{ id: 1, city: '广州', revenue: 6000, status: '营业' }] },
      delivery: { orders: [] } },
    sel: { day: () => 214, cash: () => 100000 },
    mut: { money: { spend: () => { throw new Error('坏动作不该收费'); } } },
  };
  const f = D.wxPrepFactors(215);
  expect(f.lossMul).toBe(1);
  expect(f.riderSpeedMul).toBe(1);
  for (const action of PROTO_KEYS) {
    expect(D.wxRespond(action, { forDay: 215 }).ok).toBe(false);
    expect(D.wxRespond(action, { forDay: 215 }).reason).toBe('这项安排现在做不了。');
  }
});

test('节日坏值口径一致：只有 true 或带名字的节日对象才算节日', () => {
  for (const festival of ['x', 'false', 1, {}, [], null]) {
    expect(D.landmarkPlan({ city: '南京', dark: 1, festival }).sites[0].night.litTone)
      .toBe('#BFE3FF');
    expect(D.signPlan({ dark: 1, festival }).palette).not.toContain('#D8433A');
    expect(D.bridgePlan({ dark: 1, festival }).deckLightTone).toBe('#FFD98A');
    expect(D.mapRenderPlan({ hour: 20, city: '南京', festival })
      .landmarks.sites[0].night.litTone).toBe('#BFE3FF');
  }
  const festObj = { name: '国庆', offset: 0 };
  expect(D.landmarkPlan({ city: '南京', dark: 1, festival: festObj }).sites[0].night.litTone)
    .toBe('#E8452C');
  expect(D.lightShowPlan({ day: 214, hour: 20, festival: 'x', weather: 'sun' }).scene)
    .toBe('平日夜景');
  expect(D.lightShowPlan({ day: 214, hour: 20, festival: festObj, weather: 'sun' }).scene)
    .toBe('节日庆典');
});

test('天空编排时段如实：正午与夜里不被压到 9 点', () => {
  for (const hour of [0, 6.5, 9, 12, 18.25, 23.5]) {
    expect(D.atmospherePlan({ hour, weather: 'sun' }).hour).toBe(hour);
    expect(D.mapRenderPlan({ hour, weather: 'sun' }).atmosphere.hour).toBe(hour);
  }
});

test('坏档老键回收：假节日装饰与超长街区走势在日推进时清掉', () => {
  globalThis.GAME = {
    state: { time: { day: 214 }, eco: { dyn242: {
      wxPrep: {}, settled: {}, streetHist: {}, traj: [], wxLog: [],
      v244: { light: { mode: 'auto', charged: {}, log: [] }, fest: { decor: {}, log: [] } },
      v296: { news: {} } } },
      stores: { list: [{ id: 1, city: '广州', zone: '天河', revenue: 6000, status: '营业' }] },
      delivery: { orders: [] } },
    sel: { day: () => 214, cash: () => 100000 },
    mut: { money: { spend: () => true } },
  };
  const d = D.dynState();
  for (let i = 0; i < 50; i++) d.v244.fest.decor['假节日' + i + '-9999'] = { cost: 1 };
  for (let i = 0; i < 50; i++) d.v244.fest.decor['假节日' + i + '-2026'] = { cost: 1 };
  d.v244.fest.decor['春节-2026'] = { cost: 680, day: 100 };
  for (let i = 0; i < 10; i++) {
    d.streetHist['旧街区' + i] = Array.from({ length: 500 }, (_, j) => ({ day: j, score: 50 }));
  }
  d.streetHist['坏街区'] = '不是数组';
  D.dynDayTick(214);
  expect(Object.keys(d.v244.fest.decor)).toEqual(['春节-2026']);
  for (const arr of Object.values(d.streetHist)) {
    expect(Array.isArray(arr)).toBe(true);
    expect(arr.length).toBeLessThanOrEqual(90);
  }
});

test('九城隔离与预算单调：切城只出本城、窗格合计对账、拉远只降', () => {
  const allNames = new Set();
  for (const city of CITIES) {
    let prevWin = -1, prevSeg = -1;
    for (const detailScale of [0.1, 0.2, 0.36, 0.58, 0.82, 1]) {
      const p = D.landmarkPlan({ city, detailScale, dark: 1, prosperity: 72 });
      expect(p.sites.every((s) => s.city === city)).toBe(true);
      expect(p.budget.windowInstances)
        .toBe(p.sites.reduce((a, s) => a + s.facade.windowInstances, 0));
      expect(p.budget.windowInstances).toBeLessThanOrEqual(p.budget.windowCap);
      expect(p.budget.windowInstances).toBeGreaterThanOrEqual(prevWin);
      expect(p.budget.loftSegments).toBeGreaterThanOrEqual(prevSeg);
      prevWin = p.budget.windowInstances; prevSeg = p.budget.loftSegments;
      for (const s of p.sites) {
        /* 坐标在中国境内、高度与占地合理、剖面单调 */
        expect(s.lngLat[0]).toBeGreaterThan(73); expect(s.lngLat[0]).toBeLessThan(136);
        expect(s.lngLat[1]).toBeGreaterThan(18); expect(s.lngLat[1]).toBeLessThan(54);
        expect(s.heightM).toBeGreaterThanOrEqual(30); expect(s.heightM).toBeLessThanOrEqual(650);
        expect(s.footprintM).toBeGreaterThan(0); expect(s.footprintM).toBeLessThanOrEqual(400);
        for (let i = 1; i < s.profile.length; i++) {
          expect(s.profile[i][0]).toBeGreaterThan(s.profile[i - 1][0]);
        }
        /* 入夜亮灯与障碍灯：百米以上才装、白天全灭 */
        expect(s.night.aviationLight.present).toBe(s.heightM >= 100);
        expect(s.night.crownBand.opacity).toBe(s.night.crownGlow);
      }
    }
    for (const s of D.landmarkPlan({ city }).sites) {
      expect(allNames.has(s.name)).toBe(false);
      allNames.add(s.name);
    }
    for (const s of D.landmarkPlan({ city, dark: 0 }).sites) {
      expect(s.night.litRatio).toBe(0);
      expect(s.night.crownBand.opacity).toBe(0);
      expect(s.night.aviationLight.opacity).toBe(0);
    }
  }
  expect(allNames.size).toBe(20);
});

test('纯视觉不改经营：地标与总编排不写状态、不动五动态系数', () => {
  const before = JSON.stringify({
    wx: D.wxOpsFactors('storm'), ped: D.pedLevel({ hour: 12, weather: 'rain' }),
    cong: D.congestionIndex({ hour: 18, weather: 'rain' }),
    rider: D.riderDemand({ hour: 12, orders: 100, weather: 'rain' }),
  });
  for (const city of CITIES) {
    D.landmarkPlan({ city, dark: 1, festival: true, prosperity: 90 });
    D.mapRenderPlan({ hour: 20, city, weather: 'storm', stores: 68, prosperity: 90 });
  }
  const after = JSON.stringify({
    wx: D.wxOpsFactors('storm'), ped: D.pedLevel({ hour: 12, weather: 'rain' }),
    cong: D.congestionIndex({ hour: 18, weather: 'rain' }),
    rider: D.riderDemand({ hour: 12, orders: 100, weather: 'rain' }),
  });
  expect(after).toBe(before);
  /* 68 店预算只降不升 */
  const b68 = D.detailBudget({ zoom: 15.5, stores: 68 });
  expect(b68.detailScale).toBeLessThan(D.detailBudget({ zoom: 15.5, stores: 8 }).detailScale);
  expect(b68.hardCaps.windowInstances).toBe(9000);
});
