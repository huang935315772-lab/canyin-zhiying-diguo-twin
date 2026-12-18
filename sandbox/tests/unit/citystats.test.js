/* 城市数据 citystats.js 单元测试：真实广州数据 + 游戏动态联动（9 项）
 * 用法：npx vitest run tests/unit/citystats.test.js
 * 约定：测试数据只用已核实的官方数与游戏内已有系统；期望值按公式现算，
 * 不写死魔法数（除已验证的锚点：214 天 = 2026-12-03 周四、天气系数 0.72）。 */
import { test, expect, beforeEach } from 'vitest';
import fc from 'fast-check';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createGame, ev } from './harness.js';

const DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const SIM_SRC = fs.readFileSync(path.join(DIR, 'sim.js'), 'utf8');
const CITY_SRC = fs.readFileSync(path.join(DIR, 'citystats.js'), 'utf8');

const STORES = `GAME.state.stores.list = [
  { id: 1, name: '行无疆·广州1店', city: '广州', zone: '写字楼区域', kind: '米线', rating: 4.4, lat: 23.125, lng: 113.319, seats: 40, staff: 10, area: 130, health: 88, revenue: 5200, profit: 500 },
  { id: 2, name: '行无疆·广州2店', city: '广州', zone: '交通枢纽', kind: '酒馆', rating: 4.6, lat: 22.989, lng: 113.270, seats: 40, staff: 10, area: 260, health: 90, revenue: 6100, profit: 700 },
  { id: 3, name: '行无疆·上海1店', city: '上海', zone: '交通枢纽', kind: '粉面', rating: 4.2, lat: 31.204, lng: 121.4263, seats: 40, staff: 10, area: 120, health: 80, revenue: 4800, profit: 400 },
  { id: 4, name: '行无疆·深圳1店', city: '深圳', zone: '居民区', kind: '茶饮', rating: 4.5, lat: 22.518, lng: 113.937, seats: 40, staff: 10, area: 60, health: 85, revenue: 3900, profit: 300 },
  { id: 5, name: '行无疆·杭州1店', city: '杭州', zone: '大学城', kind: '烧烤', rating: 4.3, lat: 30.252, lng: 120.213, seats: 40, staff: 10, area: 300, health: 82, revenue: 7100, profit: 900 },
  { id: 6, name: '行无疆·上海2店', city: '上海', zone: '写字楼区域', kind: '面馆', rating: 4.1, lat: 31.2009, lng: 121.4745, seats: 40, staff: 10, area: 110, health: 78, revenue: 4400, profit: 350 },
  { id: 7, name: '行无疆·北京1店', city: '北京', zone: '交通枢纽', kind: '快餐', rating: 4.0, lat: 39.991, lng: 116.352, seats: 40, staff: 10, area: 210, health: 75, revenue: 5600, profit: 600 },
  { id: 8, name: '行无疆·北京2店', city: '北京', zone: '居民区', kind: '烘焙', rating: 4.7, lat: 39.863, lng: 116.378, seats: 40, staff: 10, area: 190, health: 92, revenue: 4900, profit: 550 }
]; GAME.state.stores.gz = 8; GAME.state.stores.total = 68;`;

let g;
beforeEach(() => {
  g = createGame();
  runInContext(SIM_SRC, g, { filename: 'sim.js' });
  /* legacy 世界（不加载 cust2.js）：阶段 5 整切后 V1 到店路径只在 SIM_V1_FALLBACK
   * 开时可跑（SPEC §7.1 S4：无 cust2 的测试夹具同款置位）；不置位客流全 0。 */
  ev(g, 'SIM_V1_FALLBACK = true;');
  runInContext(CITY_SRC, g, { filename: 'citystats.js' });
  ev(g, STORES);
});

test('锚点：第 214 天 = 2026-12-03（周四），第 1 天 = 2026-05-04', () => {
  expect(ev(g, `fmtDate(214)`)).toBe('2026年12月3日');
  expect(ev(g, `gameWeekday(214)`)).toBe(4);
  expect(ev(g, `cityGameYear(214)`)).toBe(2026);
  expect(ev(g, `fmtDate(1)`)).toBe('2026年5月4日');
});

test('日均市场换算：第 214 天 = 年营业额/365 × 当日系数', () => {
  // 第 214 天实测：天气种子 r=0.99829 → 天气系数 0.72（最差档），季节 0.95
  expect(ev(g, `SIM.weatherFactor(214)`)).toBe(0.72);
  expect(ev(g, `_simRng(0 + 214 * 13 + 5)()`)).toBeCloseTo(0.9982908072415739, 10);
  const f = ev(g, `cityDayFactor(214)`);
  expect(f.wk).toBe(1); expect(f.weather).toBe(0.72); expect(f.season).toBe(0.95); expect(f.holiday).toBe(1);
  expect(f.all).toBeCloseTo(0.684, 10);
  const expected = 1e11 * Math.pow(1.021, 2) / 365 * 0.684;
  expect(ev(g, `cityMarketDay(214)`)).toBeCloseTo(expected, 6);
  expect(ev(g, `cityMarketAnnual(2026)`)).toBeCloseTo(1e11 * Math.pow(1.021, 2), 6);
});

test('节假日系数：国庆 1.3、春节 1.15、五一 1.2', () => {
  expect(ev(g, `SIM.holidayFactor(151)`)).toBe(1.3); // 2026-10-01
  expect(ev(g, `SIM.holidayFactor(270)`)).toBe(1.15); // 2027-01-28 春节
  expect(ev(g, `cityHolidayToday(151).name`)).toBe('国庆');
  expect(ev(g, `cityHolidayToday(151).boost`)).toBe(1.3);
  expect(ev(g, `cityHolidayToday(214)`)).toBe(null);
});

test('门店数漂移：锚点日为 0、确定性、有界、每天最多 ±2', () => {
  expect(ev(g, `cityCompetitorNet(214)`)).toBe(0);
  expect(ev(g, `cityCompetitorNet(300)`)).toBe(ev(g, `cityCompetitorNet(300)`));
  fc.assert(fc.property(fc.integer({ min: 214, max: 600 }), (day) => {
    const net = ev(g, `cityCompetitorNet(${day})`);
    const prev = ev(g, `cityCompetitorNet(${day - 1})`);
    return Math.abs(net) <= 600 && Math.abs(net - prev) <= 2;
  }), { numRuns: 40 });
  expect(ev(g, `cityStoreCount(214)`)).toBe(192036); // 189000×1.008²
});

test('份额计算：今日营收 ÷ 同一时段全市消费，零营收为 0', () => {
  expect(ev(g, `cityOurShare(214, 630)`)).toBe(0);
  ev(g, `SIM.today.rev = 7161;`);
  const soFar = ev(g, `cityMarketDaySoFar(214, 630)`);
  expect(soFar).toBeCloseTo(ev(g, `cityMarketDay(214)`) * 0.2025, 0);
  expect(ev(g, `cityOurShare(214, 630)`)).toBeCloseTo(7161 / soFar, 10);
  expect(ev(g, `cityOurShare(214, 630)`)).toBeLessThan(0.001); // 诚实的小份额
});

test('按年推算：人口 +0.8%/年、GDP +2.1%/年、人均按增速比', () => {
  expect(ev(g, `cityProjectedPopulation(2026)`)).toBe(Math.round(18978000 * Math.pow(1.008, 2)));
  expect(ev(g, `cityProjectedGdp(2026)`)).toBeCloseTo(3103250000000 * Math.pow(1.021, 2), 0);
  expect(ev(g, `cityProjectedGdpPerCapita(2026)`)).toBeCloseTo(164171 * Math.pow(1.021 / 1.008, 2), 0);
  expect(ev(g, `cityProjectedPopulation(2024)`)).toBe(18978000);
});

test('客流曲线：24 小时、总和 = 全市日客流 × 系数、午晚双峰、当前时刻 10:30 约 20%', () => {
  const c = ev(g, `cityFlowCurve(214, 630)`);
  expect(c.hours.length).toBe(24);
  expect(c.total).toBe(Math.round(1860000 * 0.684)); // 当日系数 0.684
  expect(c.hours.reduce((a, b) => a + b, 0)).toBeGreaterThanOrEqual(c.total - 24);
  const peak = c.hours.indexOf(Math.max(...c.hours));
  expect(peak >= 11 && peak <= 13 || peak >= 17 && peak <= 20).toBe(true);
  expect(ev(g, `cityCurveFraction(214, 630)`)).toBeCloseTo(0.2025, 3);
  expect(c.soFar).toBe(Math.round(c.total * ev(g, `cityCurveFraction(214, 630)`)));
  expect(c.nowHour).toBe(10); expect(c.nowMin).toBe(30);
  expect(Number.isInteger(c.nowMin)).toBe(true); // gMin 是 0.5 分钟步进的浮点，分钟必须取整显示
});

test('各区排行：五区按客流倒序，天河第一番禺最末，门店按坐标落点', () => {
  const rows = ev(g, `cityDistrictStats(214)`);
  expect(rows.map(r => r.id)).toEqual(['tianhe', 'yuexiu', 'haizhu', 'baiyun', 'panyu']);
  expect(rows[0].flowToday).toBe(Math.round(128000 * 0.684)); // 当日系数 0.684
  expect(rows[4].flowToday).toBe(Math.round(46000 * 0.684));
  expect(rows[0].revToday).toBe(Math.round(128000 * 0.684) * 128);
  expect(rows.map(r => r.spend)).toEqual([128, 86, 72, 64, 92]); // 人均消费随行返回，全表用
  expect(rows.find(r => r.id === 'tianhe').ourStores).toBe(1); // 珠江新城
  expect(rows.find(r => r.id === 'panyu').ourStores).toBe(1); // 广州南站
  expect(rows.find(r => r.id === 'yuexiu').ourStores).toBe(0);
  expect(rows.map(r => r.comp)).toEqual([214, 186, 92, 77, 41]);
  expect(rows.reduce((n, r) => n + r.ourStores, 0)).toBe(2); // 另 6 家在外地城市
});

test('门店落点：商圈关键词映射，荔湾/黄埔/增城记 other，外地为 null', () => {
  expect(ev(g, `cityStoreDistrict({ zone: '天河员村', name: 'x' })`)).toBe('tianhe');
  expect(ev(g, `cityStoreDistrict({ zone: '番禺大学城', name: 'x' })`)).toBe('panyu');
  expect(ev(g, `cityStoreDistrict({ zone: '海珠江南西', name: 'x' })`)).toBe('haizhu');
  expect(ev(g, `cityStoreDistrict({ zone: '荔湾上下九', name: 'x' })`)).toBe('other');
  expect(ev(g, `cityStoreDistrict({ zone: '科学城', name: 'x' })`)).toBe('other');
  expect(ev(g, `cityStoreDistrict({ city: '上海', lat: 31.2, lng: 121.4 })`)).toBe(null);
});

test('天气影响：cityreal 实况名 + 效果文案 + SIM 天气系数', () => {
  ev(g, `globalThis.CITYREAL = { state: () => ({ wx: '小雨', temp: 24 }) };`);
  const w = ev(g, `cityWeather(214)`);
  expect(w.name).toBe('小雨');
  expect(w.fx).toBe('外卖 +24% · 到店 -8%');
  expect(w.temp).toBe(24);
  expect(w.factor).toBe(0.72); // 第 214 天天气系数 0.72（种子 r=0.99829）
  ev(g, `globalThis.CITYREAL = { state: () => ({ wx: '暴雨', temp: 22 }) };`);
  expect(ev(g, `cityWeather(214).fx`)).toBe('外卖 +45% · 到店 -22%');
});

test('竞争动态：竞品榜 + 今日竞品事件 + 我们口碑（无全市平均分，不编）', () => {
  ev(g, `BIZ.rivals = [['粤陈记', '广州 14 家', '珠江新城新开旗舰店 · 距我方 800 米', '高'], ['味先生', '广州 9 家', '工作日双人餐 6.8 折促销中', '中']];`);
  ev(g, `BIZ.reviews = [['行无疆·天河城店', 5, '好', '大众点评', true], ['行无疆·北京1店', 2, '差', '美团', false], ['行无疆·广州2店', 4, '中', '大众点评', true], ['行无疆·上海2店', 1, '差', '美团', false], ['行无疆·广州1店', 5, '好', '大众点评', true]];`);
  ev(g, `globalThis.EVENTS = [{ ic: '🆚', tx: '竞品「粤陈记」新开旗舰店', sub: '竞品动态' }, { ic: '👥', tx: '天河城商圈客流上升', sub: '客流变化' }];`);
  const r = ev(g, `cityRivals()`);
  expect(r.rivals.length).toBe(2);
  expect(r.rivals[0]).toEqual({ name: '粤陈记', stores: 14, dynamic: '珠江新城新开旗舰店 · 距我方 800 米', threat: '高' });
  expect(r.events.length).toBe(1);
  expect(r.ourRating).toBeCloseTo((4.4 + 4.6 + 4.2 + 4.5 + 4.3 + 4.1 + 4.0 + 4.7) / 8, 1);
  expect(r.ourReviewAvg).toBe(3.4);
  expect(r.ourPositiveRate).toBeCloseTo(0.6, 10);
  expect(r.reviewCount).toBe(5);
  expect(r.cityAvgRating).toBe(null);
});

test('品类热度：按今日单量排行，客单价 = 营收/单量，总和与 SIM 一致', () => {
  ev(g, `SIM.reset(); SIM.bind(); SIM.tick(120);`);
  const rows = ev(g, `cityCategoryHeat()`);
  expect(rows.length).toBe(8);
  expect(rows.reduce((n, r) => n + r.orders, 0)).toBe(ev(g, `SIM.today.orders`));
  expect(rows[0].orders).toBeGreaterThanOrEqual(rows[rows.length - 1].orders);
  rows.forEach(r => { if (r.orders > 0) expect(r.ticket).toBeCloseTo(r.rev / r.orders, 1); });
});

test('食材价格：与价格行情图同款，今日价确定，波动小', () => {
  const p = ev(g, `cityPrices(214)`);
  expect(p.map(x => x.name)).toEqual(['五花肉', '鸡蛋', '大豆油', '高筋面粉']);
  expect(p[0].price).toBe(17.63);
  expect(p[0].price).toBe(ev(g, `cityPrices(214)`)[0].price);
  p.forEach(x => { expect(Math.abs(x.change)).toBeLessThan(1); expect(x.price).toBeGreaterThan(0); });
});

test('城市事件：节假日 + 今日游戏事件，无活动时为空', () => {
  ev(g, `globalThis.EVENTS = [{ ic: '🎪', tx: '美食节开幕', sub: '城市事件' }];`);
  const e = ev(g, `cityEventsToday(214)`);
  expect(e.holiday).toBe(null);
  expect(e.events.length).toBe(1);
  expect(ev(g, `cityEventsToday(151).holiday.name`)).toBe('国庆');
  ev(g, `globalThis.EVENTS = [];`);
  expect(ev(g, `cityEventsToday(214).events`)).toEqual([]);
});

test('外卖 vs 堂食：配送计数实测，占比约 30%，永不超单量', () => {
  ev(g, `SIM.reset(); SIM.bind();`);
  expect(ev(g, `SIM.today.deliv`)).toBe(0);
  ev(g, `SIM.tick(600);`);
  const d = ev(g, `cityDelivery()`);
  expect(d.total).toBe(ev(g, `SIM.today.orders`));
  expect(d.deliv).toBeGreaterThan(0);
  expect(d.deliv).toBeLessThanOrEqual(d.total);
  expect(d.dineIn).toBe(d.total - d.deliv);
  expect(d.delivShare).toBeGreaterThan(0.2);
  expect(d.delivShare).toBeLessThan(0.4);
  // 8 家店每家都有外卖（聚合门店不再因 floor(m*0.3) 量化而恒为 0）
  const perStore = ev(g, `GAME.state.stores.list.map(s => SIM.flowState(s).todayDeliv || 0)`);
  perStore.forEach(n => expect(n).toBeGreaterThan(0));
});

test('份额走势：结算历史滚动记录，30 天封顶，按天去重', () => {
  expect(ev(g, `cityShareTrend(7).recorded`)).toBe(0);
  ev(g, `SIM.lastSettle = { day: 213, rev: 80000, profit: 5000, orders: 2400, perStore: [] }; cityHistRecord();`);
  let t = ev(g, `cityShareTrend(7)`);
  expect(t.recorded).toBe(1);
  expect(t.rows[0].day).toBe(213);
  // v4.15：昨日营收分子只记本市——无逐店结算时按广州 8 家/全国 68 家分摊，不整笔 80000 算广州
  expect(t.rows[0].ourRev).toBe(Math.round(80000 * 8 / 68));
  expect(t.rows[0].share).toBeCloseTo(Math.round(80000 * 8 / 68) / ev(g, `cityMarketDay(213)`), 10);
  ev(g, `SIM.lastSettle = { day: 213, rev: 81000, profit: 5100, orders: 2400, perStore: [] }; cityHistRecord();`);
  expect(ev(g, `cityShareTrend(7).recorded`)).toBe(1); // 同一天不重复记
  for (let d = 214; d <= 250; d++) ev(g, `SIM.lastSettle = { day: ${d}, rev: 80000, profit: 5000, orders: 2400, perStore: [] }; cityHistRecord();`);
  expect(ev(g, `cityShareTrend(30).recorded`)).toBe(30);
  expect(ev(g, `cityShareTrend(7).rows.length`)).toBe(7);
  expect(ev(g, `cityShareTrend(7).rows[6].day`)).toBe(250);
});

test('面板聚合值：真实数进、旧数出，GAME.sel 薄代理一致', () => {
  const v = ev(g, `cityPanelValues(214, 630)`);
  expect(v.pop).toBe(18978000);
  expect(v.gdp).toBe(3103250000000);
  expect(v.mktDay).toBeCloseTo(1e11 * Math.pow(1.021, 2) / 365 * 0.684, 0); // 第 214 天系数 0.684
  expect(v.mktDay).not.toBeCloseTo(51200000000, -9); // 不是旧的 ¥512 亿
  expect(v.stores).toBe(192036); // 不是旧的 12.8 万家
  expect(v.districts.length).toBe(5);
  expect(v.curve.hours.length).toBe(24);
  expect(v.categories.length).toBe(8);
  expect(v.prices.length).toBe(4);
  // 渲染层读的字段必须都在：mktDaySoFar/compNet/gzStores/share/factors/gdpPc
  expect(v.mktDaySoFar).toBeCloseTo(v.mktDay * 0.2025, 0);
  expect(v.compNet).toBe(0);
  expect(v.gzStores).toBe(8);
  expect(v.totalStores).toBe(68);
  expect(v.share).toBe(v.ourShare);
  expect(v.factors.all).toBeCloseTo(0.684, 10);
  expect(v.factors.weather).toBe(0.72);
  expect(v.gdpPc).toBe(164171);
  expect(ev(g, `GAME.sel.cityMarketDay()`)).toBeCloseTo(v.mktDay, 6);
  expect(ev(g, `GAME.sel.cityStoreCount()`)).toBe(v.stores);
  expect(ev(g, `GAME.sel.cityPanelValues().pop`)).toBe(18978000);
  expect(ev(g, `GAME.sel.cityFacts().year`)).toBe(2024);
});

test('数据口径：门店数 18.9 万家是产业报告数（非政府统计），登记主体 24.8 万家是商务局口径', () => {
  expect(ev(g, `CITY_REAL.cateringStores`)).toBe(189000);
  expect(ev(g, `CITY_REAL.storeSource`)).toContain('2024年广州国际美食餐饮产业大数据报告');
  expect(ev(g, `CITY_REAL.storeSource`)).toContain('2024年上半年在营');
  expect(ev(g, `CITY_REAL.cateringEntities`)).toBe(248000);
  expect(ev(g, `CITY_REAL.entitiesSource`)).toContain('广州市商务局');
  const v = ev(g, `cityPanelValues(214, 630)`);
  expect(v.entities).toBe(248000);
  expect(v.storeSource).toContain('美食餐饮产业大数据报告');
  expect(v.entitiesSource).toContain('广州市商务局');
});

test('画布绘制：热力 8 个色块随强度变半径，曲线 24 点 + 当前时刻线', () => {
  const fake = () => {
    const calls = [];
    return {
      calls,
      fillStyle: '', strokeStyle: '', lineWidth: 1, globalAlpha: 1,
      fillRect() {}, beginPath() { calls.push('begin'); }, moveTo() {}, lineTo() { calls.push('line'); },
      bezierCurveTo() {}, stroke() {}, fill() {},
      arc(x, y, r) { calls.push(['arc', r]); },
      createRadialGradient() { return { addColorStop() {} }; },
    };
  };
  ev(g, `globalThis.__cv = null;`);
  const heatArcs = ev(g, `(() => { const c = (${fake.toString()})(); cityDrawHeat(c, 520, 208, 214); return c.calls.filter(x => Array.isArray(x)).map(x => x[1]); })()`);
  expect(heatArcs.length).toBe(8);
  expect(Math.max(...heatArcs)).toBeGreaterThan(Math.min(...heatArcs)); // 强度有别
  const curveLines = ev(g, `(() => { const c = (${fake.toString()})(); cityDrawCurve(c, 520, 120, 214, 630); return c.calls.filter(x => x === 'line').length; })()`);
  expect(curveLines).toBeGreaterThanOrEqual(23); // 24 点折线
});

test('市场规模恒正、份额恒在 [0,1]（fast-check）', () => {
  fc.assert(fc.property(fc.integer({ min: 1, max: 1000 }), (day) => {
    const m = ev(g, `cityMarketDay(${day})`);
    const s = ev(g, `cityOurShare(${day}, 630)`);
    return m > 0 && s >= 0 && s <= 1;
  }), { numRuns: 30 });
});
