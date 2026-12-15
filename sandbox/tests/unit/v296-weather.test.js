/* twin v2.96 · 天气系统深化：按城市/季节演算（高温/寒潮入列）、
 * 经营系数单一出口（城市偏离+品类，不与大盘天气双计）、极端天气
 * 预警→当日→复盘进城里消息、天气卡与三日预报、地图天气画面编排。 */
import { test, expect } from 'vitest';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { createGame, ev } from './harness.js';

const require = createRequire(import.meta.url);
const D = require('../../dyncity.js');
const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const CITIES = ['广州', '深圳', '上海', '北京', '杭州', '成都'];

function newGame(stores) {
  const g = createGame();
  runInContext(fs.readFileSync(path.join(SB, 'dyncity.js'), 'utf8'), g, { filename: 'dyncity.js' });
  ev(g, `GAME.state.stores.list = ${JSON.stringify(stores)}; GAME.mut.money.earn(500000, 'v296注资');`);
  return g;
}
function J(g, code) { return JSON.parse(ev(g, `JSON.stringify(${code})`)); }
function findDay(pred, from = 214, to = 214 + 730) {
  for (let d = from; d < to; d++) if (pred(d)) return d;
  return null;
}

test('天气按城市与季节演算：同日不同城可不同，北方多寒潮雪、南方多高温暴雨', () => {
  const count = (city, kinds) => {
    let n = 0;
    for (let d = 1; d <= 1825; d++) if (kinds.includes(D.wxForecast(d, { city }))) n++;
    return n;
  };
  expect(count('北京', ['cold', 'snow'])).toBeGreaterThan(count('广州', ['cold', 'snow']) * 5);
  expect(count('广州', ['heat'])).toBeGreaterThan(50);
  expect(count('成都', ['fog'])).toBeGreaterThan(count('深圳', ['fog']));
  /* 同一天六城不全同（城市真的分开算） */
  const varied = findDay((d) => new Set(CITIES.map((c) => D.wxForecast(d, { city: c }))).size >= 3);
  expect(varied).not.toBeNull();
  /* 季节：高温只在暖季、寒潮雪只在冷季 */
  for (let d = 1; d <= 730; d++) {
    const w = D.wxOfDay(d, { city: '北京' });
    if (w.weather === 'heat') expect(['春', '夏', '秋']).toContain(w.season);
    if (w.weather === 'snow') expect(['冬', '春']).toContain(w.season);
  }
});

test('确定性：同种子同日同城恒定，换种子会变，快进与逐日查一致', () => {
  for (const c of CITIES) {
    expect(D.wxOfDay(300, { city: c })).toEqual(D.wxOfDay(300, { city: c }));
    expect(D.wxForecast(300, { city: c })).toBe(D.wxOfDay(300, { city: c }).weather);
  }
  const seq = (seed) => Array.from({ length: 60 }, (_, i) => D.wxForecast(214 + i, { city: '广州', seed })).join(',');
  expect(seq(0)).not.toBe(seq(7));
  expect(seq(7)).toBe(seq(7));
  /* 纬度与城市名同口径（地图传纬度、门店传城市名不打架） */
  expect(D.wxForecast(260, { lat: 39.9 })).toBe(D.wxForecast(260, { city: '北京' }));
  expect(D.wxForecast(260, { lat: 23.1 })).toBe(D.wxForecast(260, { city: '广州' }));
});

test('气温随天气走：高温不低于 33 度，寒潮明显低于同城晴天', () => {
  const heatDay = findDay((d) => D.wxForecast(d, { city: '广州' }) === 'heat');
  expect(D.wxOfDay(heatDay, { city: '广州' }).temp).toBeGreaterThanOrEqual(33);
  const coldDay = findDay((d) => D.wxForecast(d, { city: '北京' }) === 'cold');
  const sunDay = findDay((d) => D.wxForecast(d, { city: '北京' }) === 'sun' && Math.abs(d - coldDay) < 40);
  expect(D.wxOfDay(coldDay, { city: '北京' }).temp)
    .toBeLessThan(D.wxOfDay(sunDay, { city: '北京' }).temp);
});

test('经营系数唯一表：晴天全 1，各项有界，方向与任务口径一致', () => {
  const sun = D.wxOpsFactors('sun');
  for (const k of Object.keys(sun)) if (k !== 'fog') expect(sun[k]).toBe(1);
  const storm = D.wxOpsFactors('storm'), heat = D.wxOpsFactors('heat'), cold = D.wxOpsFactors('cold');
  expect(storm.dine).toBeLessThan(1); expect(storm.takeout).toBeGreaterThan(1.4);
  expect(storm.timeout).toBeGreaterThan(1.5);
  expect(heat.drink).toBeGreaterThan(1.3); expect(heat.util).toBeGreaterThan(1.2);
  expect(cold.hotpot).toBeGreaterThan(1.3); expect(cold.nightPed).toBeLessThan(0.7);
  for (const w of Object.keys(D.WX_OPS)) {
    const o = D.wxOpsFactors(w);
    expect(o.dine).toBeGreaterThanOrEqual(0.78); expect(o.dine).toBeLessThanOrEqual(1);
    expect(o.takeout).toBeGreaterThanOrEqual(1); expect(o.takeout).toBeLessThanOrEqual(1.45);
    expect(o.drink).toBeGreaterThanOrEqual(0.85); expect(o.drink).toBeLessThanOrEqual(1.35);
    expect(o.hotpot).toBeGreaterThanOrEqual(0.88); expect(o.hotpot).toBeLessThanOrEqual(1.32);
    expect(o.util).toBeGreaterThanOrEqual(1); expect(o.util).toBeLessThanOrEqual(1.22);
    expect(o.timeout).toBeGreaterThanOrEqual(1); expect(o.timeout).toBeLessThanOrEqual(1.6);
  }
  expect(D.wxOpsFactors('冰雹')).toEqual(D.wxOpsFactors('sun')); /* 坏天气名回退晴天 */
  expect(D.wxImpactText('storm')).toContain('到店来客约 -22%');
  expect(D.wxImpactText('heat')).toContain('饮品冰品约 +35%');
  expect(D.wxImpactText('cold')).toContain('火锅汤品约 +32%');
});

test('门店系数：同天气恒 1 不双计，城市偏离与品类真咬合且封顶', () => {
  /* 开局第 214 天广州多云：广州店系数恒 1（常态零变化） */
  expect(D.wxStoreFactor({ city: '广州', kind: '快餐' }, 214)).toBe(1);
  /* 北京寒潮而广州非寒潮：普通店来客少一截，火锅店被汤品拉回来一部分 */
  const coldDay = findDay((d) => D.wxForecast(d, { city: '北京' }) === 'cold' &&
    ['sun', 'cloud'].includes(D.wxForecast(d, { city: '广州' })));
  const general = D.wxStoreFactor({ city: '北京', kind: '快餐' }, coldDay);
  const hotpot = D.wxStoreFactor({ city: '北京', kind: '火锅' }, coldDay);
  expect(general).toBeLessThan(1);
  expect(hotpot).toBeGreaterThan(general);
  /* 广州高温：茶饮店明显受益，普通店小幅受益 */
  const heatDay = findDay((d) => D.wxForecast(d, { city: '广州' }) === 'heat');
  expect(D.wxStoreFactor({ city: '广州', kind: '茶饮' }, heatDay))
    .toBeGreaterThan(D.wxStoreFactor({ city: '广州', kind: '快餐' }, heatDay));
  expect(D.wxStoreFactor({ city: '广州', kind: '快餐' }, heatDay)).toBeGreaterThan(1);
  /* 全域封顶 */
  for (let d = 214; d < 214 + 365; d += 7) {
    for (const c of CITIES) for (const kind of ['快餐', '茶饮', '火锅', '烘焙', '']) {
      const f = D.wxStoreFactor({ city: c, kind }, d);
      expect(f).toBeGreaterThanOrEqual(0.8); expect(f).toBeLessThanOrEqual(1.2);
      const t = D.wxTakeoutFactor({ city: c, kind }, d);
      expect(t).toBeGreaterThanOrEqual(0.85); expect(t).toBeLessThanOrEqual(1.3);
    }
  }
  /* 暴雨城外卖偏离向上 */
  const stormDay = findDay((d) => D.wxForecast(d, { city: '上海' }) === 'storm' &&
    ['sun', 'cloud'].includes(D.wxForecast(d, { city: '广州' })));
  if (stormDay) expect(D.wxTakeoutFactor({ city: '上海', kind: '快餐' }, stormDay)).toBeGreaterThan(1.2);
});

test('三日预报大体准留偏差：命中率六到八成半，预报本身定死', () => {
  let hit = 0;
  for (let d = 214; d < 214 + 365; d++) if (D.wxOutlook(d, { city: '广州' }, 1)[0].hit) hit++;
  expect(hit / 365).toBeGreaterThan(0.6);
  expect(hit / 365).toBeLessThan(0.85);
  const out = D.wxOutlook(215, { city: '北京' }, 3);
  expect(out).toHaveLength(3);
  expect(out).toEqual(D.wxOutlook(215, { city: '北京' }, 3));
  for (const o of out) {
    expect(D.WX_NAME[o.weather]).toBe(o.name);
    const actual = D.wxOfDay(o.day, { city: '北京' });
    expect(Math.abs(o.temp - actual.temp)).toBeLessThanOrEqual(2);
  }
});

test('极端天气预警与结账：高温寒潮扣多出的水电费，应对少扣，只结一次', () => {
  const stores = [
    { id: 1, name: '行无疆·北京1店', city: '北京', zone: '朝阳', kind: '火锅', seats: 60, rating: 4.5, status: '营业中', revenue: 8000, lat: 39.99, lng: 116.35 },
    { id: 2, name: '行无疆·广州1店', city: '广州', zone: '珠江新城', kind: '茶楼', seats: 60, rating: 4.6, status: '营业中', revenue: 8000, lat: 23.125, lng: 113.319 },
  ];
  const coldDay = findDay((d) => D.wxForecast(d, { city: '北京' }) === 'cold' && d > 220);
  const g = newGame(stores);
  const warn = J(g, `DynCity.wxWarning(${coldDay}, { city: '北京' })`);
  expect(warn.weather).toBe('cold');
  expect(warn.baseLoss).toBeGreaterThan(0);
  expect(warn.baseLoss).toBeLessThanOrEqual(220); /* 单店水电封顶 */
  expect(warn.title).toContain('北京寒潮');
  const cash0 = ev(g, 'GAME.sel.cash()');
  const rec = J(g, `DynCity.wxSettle(${coldDay})`);
  expect(rec.charged).toBeGreaterThan(0);
  expect(rec.cities.some((p) => p.city === '北京' && p.weather === 'cold')).toBe(true);
  expect(ev(g, 'GAME.sel.cash()')).toBe(cash0 - rec.charged);
  expect(ev(g, `DynCity.wxSettle(${coldDay})`)).toBeNull(); /* 不重复扣 */
  /* 提前安排过的少扣 */
  const g2 = newGame(stores);
  ev(g2, `GAME.state.time.day = ${coldDay - 1}; DynCity.wxRespond('stock', { forDay: ${coldDay} });`);
  const rec2 = J(g2, `DynCity.wxSettle(${coldDay})`);
  expect(rec2.charged).toBeLessThan(rec.charged);
  expect(rec2.avoided).toBeGreaterThan(0);
});

test('极端天气进城里消息：预警、当日、复盘各报一次不刷屏', () => {
  const stores = [
    { id: 1, name: '行无疆·北京1店', city: '北京', zone: '朝阳', kind: '火锅', seats: 60, rating: 4.5, status: '营业中', revenue: 8000, lat: 39.99, lng: 116.35 },
  ];
  const coldDay = findDay((d) => D.wxForecast(d, { city: '北京' }) === 'cold' && d > 220);
  const g = newGame(stores);
  /* 前一天：预警进消息流 */
  ev(g, `GAME.state.time.day = ${coldDay - 1}; DynCity.dynDayTick(${coldDay - 1});`);
  let feed = J(g, `LIFE.feed.map(f => f.dept + '|' + f.actor + '|' + f.text)`);
  expect(feed.some((t) => t.includes('城里消息') && t.includes('明天北京寒潮'))).toBe(true);
  const n1 = feed.length;
  ev(g, `DynCity.wxNewsTick(${coldDay - 1});`);
  expect(ev(g, 'LIFE.feed.length')).toBe(n1); /* 同一预警不重报 */
  /* 当天：当日影响 + 结账 */
  ev(g, `GAME.state.time.day = ${coldDay}; DynCity.dynDayTick(${coldDay});`);
  feed = J(g, `LIFE.feed.map(f => f.dept + '|' + f.actor + '|' + f.text)`);
  expect(feed.some((t) => t.includes('今天北京寒潮'))).toBe(true);
  /* 次日：复盘 */
  ev(g, `GAME.state.time.day = ${coldDay + 1}; DynCity.dynDayTick(${coldDay + 1});`);
  feed = J(g, `LIFE.feed.map(f => f.dept + '|' + f.actor + '|' + f.text)`);
  expect(feed.some((t) => t.includes('账结完了'))).toBe(true);
  for (const bad of ['GOAP', 'Utility', '决策引擎', '规则引擎', '状态机', 'LLM', '模型口径', '工作台']) {
    expect(feed.join('')).not.toContain(bad);
  }
});

test('天气卡与门店行：今日天气、未来三日、经营影响都明说', () => {
  const card = D.wxCardHTML({ day: 214, city: '广州' });
  expect(card).toContain('今日天气 · 广州');
  expect(card).toContain('未来三日');
  expect(card).toContain('°C');
  const line = D.wxStoreLine({ city: '北京', kind: '火锅' }, 214);
  expect(line).toContain('北京');
  expect(line).toContain('°C');
  for (const bad of ['GOAP', 'Utility', '决策引擎', '状态机', 'LLM', '模型口径', '工作台', '系数表']) {
    expect(card + line).not.toContain(bad);
  }
});

test('地图天气画面：雨幕雾光照随天气，密度封顶只降不升', () => {
  const storm = D.wxVisualPlan({ weather: 'storm', detailScale: 1 });
  const rain = D.wxVisualPlan({ weather: 'rain', detailScale: 1 });
  const sun = D.wxVisualPlan({ weather: 'sun', detailScale: 1 });
  expect(storm.rainCurtain).toBeGreaterThan(rain.rainCurtain);
  expect(rain.rainCurtain).toBeGreaterThan(0);
  expect(sun.rainCurtain).toBe(0);
  expect(storm.rainStreaks).toBeLessThanOrEqual(1400);
  expect(D.wxVisualPlan({ weather: 'storm', detailScale: 0.2 }).rainStreaks)
    .toBeLessThan(storm.rainStreaks);
  expect(D.wxVisualPlan({ weather: 'fog' }).fogStrength)
    .toBeGreaterThan(D.wxVisualPlan({ weather: 'sun' }).fogStrength);
  expect(D.wxVisualPlan({ weather: 'heat' }).heatHaze).toBeGreaterThan(0);
  expect(D.wxVisualPlan({ weather: 'heat' }).lightMul).toBeGreaterThan(sun.lightMul);
  expect(D.wxVisualPlan({ weather: 'cold' }).coldTint).toBeGreaterThan(0);
  expect(D.wxVisualPlan({ weather: '冰雹' }).weather).toBe('sun');
  const plan = D.mapRenderPlan({ hour: 12, weather: 'storm', zoom: 14, stores: 68 });
  expect(plan.weatherVisual.rainCurtain).toBeGreaterThan(0);
  expect(plan.weatherVisual.rainStreaks).toBeLessThanOrEqual(1400);
});

test('五动态带高温寒潮：夜市人流、拥堵、骑手与环境系数方向正确', () => {
  const nightCold = D.pedLevel({ hour: 21, flow: 1, weather: 'cold' });
  const nightSun = D.pedLevel({ hour: 21, flow: 1, weather: 'sun' });
  const nightHeat = D.pedLevel({ hour: 21, flow: 1, weather: 'heat' });
  expect(nightCold).toBeLessThan(nightSun * 0.75);
  expect(nightHeat).toBeGreaterThan(nightSun);
  expect(D.congestionIndex({ hour: 18, flow: 1, weather: 'cold' }))
    .toBeGreaterThan(D.congestionIndex({ hour: 18, flow: 1, weather: 'sun' }));
  expect(D.riderSpeedFactor({ weather: 'cold', traffic: 0 }))
    .toBeLessThan(D.riderSpeedFactor({ weather: 'sun', traffic: 0 }));
  const env = D.envFactors({ weather: 'heat', season: '夏' });
  expect(env.drink).toBe(1.35); expect(env.util).toBe(1.22);
  const ov = D.dynOverview({ hour: 12, weather: 'cold' });
  expect(ov.items.find((i) => i.key === 'env').impact).toContain('火锅汤品');
});

test('城市页天气与门店来客同口径：cityWeather 读本城天气，expectedTraffic 乘门店系数', () => {
  const g = createGame();
  runInContext(fs.readFileSync(path.join(SB, 'sim.js'), 'utf8'), g, { filename: 'sim.js' });
  runInContext(fs.readFileSync(path.join(SB, 'dyncity.js'), 'utf8'), g, { filename: 'dyncity.js' });
  runInContext(fs.readFileSync(path.join(SB, 'citystats.js'), 'utf8'), g, { filename: 'citystats.js' });
  const w = J(g, `cityWeather(214, '北京')`);
  expect(w.name).toBe(D.wxOfDay(214, { city: '北京' }).name);
  expect(w.outlook).toHaveLength(3);
  /* 北京寒潮日：同座位同健康，北京店预期来客少于广州店 */
  const coldDay = findDay((d) => D.wxForecast(d, { city: '北京' }) === 'cold' &&
    ['sun', 'cloud'].includes(D.wxForecast(d, { city: '广州' })));
  const r = J(g, `(() => {
    const base = { seats: 60, health: 85, status: '营业中', kind: '快餐' };
    const bj = SIM.expectedTraffic({ ...base, id: 901, city: '北京' }, ${coldDay});
    const gz = SIM.expectedTraffic({ ...base, id: 902, city: '广州' }, ${coldDay});
    return { bj, gz };
  })()`);
  expect(r.bj).toBeLessThan(r.gz);
});

test('旧档与坏档：没有天气状态能查，坏形状清洗不崩', () => {
  const g = newGame([
    { id: 1, name: '行无疆·广州1店', city: '广州', zone: '珠江新城', kind: '茶楼', seats: 60, rating: 4.6, status: '营业中', revenue: 8000, lat: 23.125, lng: 113.319 },
  ]);
  const r = J(g, `(() => {
    delete GAME.state.eco.dyn242;
    const legacy = DynCity.wxOfDay(260);
    GAME.state.eco.dyn242 = { wxCity: 12345, v296: { news: { 'warn|1|广州': '坏', ok: 260 } }, wxPrep: [], settled: '坏' };
    const st = DynCity.dynState();
    return { legacy, wxCity: st.wxCity, newsKeys: Object.keys(st.v296.news) };
  })()`);
  expect(r.legacy.city).toBe('广州');
  expect(r.legacy.lat).toBe(23.1);
  expect(r.wxCity).toBeNull();
  expect(r.newsKeys).toEqual(['ok']);
});
