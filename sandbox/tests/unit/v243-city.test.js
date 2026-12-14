/* v2.43「城市深化」：上海/北京/杭州 2024 官方数据补齐 + 城市级竞争格局
 * 用法：npx vitest run tests/unit/v243-city.test.js
 * 约定：期望值只用已核实的 2024 年统计公报数；查不到/口径分歧的项期望 null
 * （面板显示「暂无」），不写死任何编造的数。广州开局数字与改前一致（零变化）。 */
import { test, expect, beforeEach } from 'vitest';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createGame, ev } from './harness.js';

const DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const SIM_SRC = fs.readFileSync(path.join(DIR, 'sim.js'), 'utf8');
const CITY_SRC = fs.readFileSync(path.join(DIR, 'citystats.js'), 'utf8');

/* 8 家老店（与 citystats-multicity.test.js 同款分布：广州 2 详细 + 深圳 1 /
 * 上海 2 / 北京 2 / 杭州 1；gz=8 为广州口径总数） */
const STORES = `GAME.state.stores.list = [
  { id: 1, name: '行无疆·广州1店', city: '广州', zone: '写字楼区域', kind: '米线', rating: 4.4, lat: 23.125, lng: 113.319, seats: 40, staff: 10, area: 130, health: 88, revenue: 5200, profit: 500 },
  { id: 2, name: '行无疆·广州2店', city: '广州', zone: '交通枢纽', kind: '酒馆', rating: 4.6, lat: 22.989, lng: 113.270, seats: 40, staff: 10, area: 260, health: 90, revenue: 6100, profit: 700 },
  { id: 3, name: '行无疆·上海1店', city: '上海', zone: '陆家嘴', kind: '粉面', rating: 4.2, lat: 31.204, lng: 121.4263, seats: 40, staff: 10, area: 120, health: 80, revenue: 4800, profit: 400 },
  { id: 4, name: '行无疆·深圳1店', city: '深圳', zone: '福田中心', kind: '茶饮', rating: 4.5, lat: 22.518, lng: 113.937, seats: 40, staff: 10, area: 60, health: 85, revenue: 3900, profit: 300 },
  { id: 5, name: '行无疆·杭州1店', city: '杭州', zone: '湖滨', kind: '烧烤', rating: 4.3, lat: 30.252, lng: 120.213, seats: 40, staff: 10, area: 300, health: 82, revenue: 7100, profit: 900 },
  { id: 6, name: '行无疆·上海2店', city: '上海', zone: '写字楼区域', kind: '面馆', rating: 4.1, lat: 31.2009, lng: 121.4745, seats: 40, staff: 10, area: 110, health: 78, revenue: 4400, profit: 350 },
  { id: 7, name: '行无疆·北京1店', city: '北京', zone: '三里屯', kind: '快餐', rating: 4.0, lat: 39.991, lng: 116.352, seats: 40, staff: 10, area: 210, health: 75, revenue: 5600, profit: 600 },
  { id: 8, name: '行无疆·北京2店', city: '北京', zone: '居民区', kind: '烘焙', rating: 4.7, lat: 39.863, lng: 116.378, seats: 40, staff: 10, area: 190, health: 92, revenue: 4900, profit: 550 }
]; GAME.state.stores.gz = 8; GAME.state.stores.total = 69;`;

let g;
beforeEach(() => {
  g = createGame();
  runInContext(SIM_SRC, g, { filename: 'sim.js' });
  ev(g, 'SIM_V1_FALLBACK = true;');
  runInContext(CITY_SRC, g, { filename: 'citystats.js' });
  ev(g, STORES);
});

test('上海数据与 2024 年统计公报一致', () => {
  const R = ev(g, `CITY_REAL_SHANGHAI`);
  expect(R.name).toBe('上海市');
  expect(R.year).toBe(2024);
  expect(R.population).toBe(24802600); // 2,480.26 万
  expect(R.populationDelta).toBe(-71900);
  expect(R.gdp).toBe(5392671000000); // 53,926.71 亿
  expect(R.gdpGrowth).toBe(0.05);
  expect(R.gdpPerCapita).toBe(217100); // 21.71 万元（年平均人口口径）
  expect(R.retailSales).toBe(1794019000000); // 17,940.19 亿
  expect(R.cateringRetail).toBe(142353000000); // 住宿和餐饮业零售额 1,423.53 亿
  expect(R.source).toContain('上海市统计局《2024年上海市国民经济和社会发展统计公报》');
  expect(ev(g, `cityReal('上海').name`)).toBe('上海市');
  expect(ev(g, `cityReal('上海市').population`)).toBe(24802600);
});

test('北京数据与 2024 年统计公报一致', () => {
  const R = ev(g, `CITY_REAL_BEIJING`);
  expect(R.name).toBe('北京市');
  expect(R.year).toBe(2024);
  expect(R.population).toBe(21832000); // 2,183.2 万，比上年末 -2.6 万
  expect(R.populationDelta).toBe(-26000);
  expect(R.gdp).toBe(4984310000000); // 49,843.1 亿
  expect(R.gdpGrowth).toBe(0.052);
  expect(R.gdpPerCapita).toBe(228000); // 公报 22.8 万元
  expect(R.retailSales).toBe(1409240000000); // 14,092.4 亿（经普修订后公报口径）
  expect(R.cateringIncome).toBe(127390000000); // 社零中餐饮收入 1,273.9 亿（初版口径单列）
  expect(R.cateringRetail).toBe(null); // 住宿餐饮零售口径未公布，不拿餐饮收入代用
  expect(R.source).toContain('北京市统计局');
  expect(R.source).toContain('北京市2024年国民经济和社会发展统计公报');
});

test('杭州人口/GDP 补齐，社零口径分歧未定保持暂无', () => {
  const R = ev(g, `CITY_REAL_HANGZHOU`);
  expect(R.name).toBe('杭州市');
  expect(R.year).toBe(2024);
  expect(R.population).toBe(12624000); // 1,262.4 万，比上年末 +10.2 万
  expect(R.populationDelta).toBe(102000);
  expect(R.gdp).toBe(2186000000000); // 21,860 亿
  expect(R.gdpGrowth).toBe(0.047);
  expect(R.gdpPerCapita).toBe(173867);
  expect(R.retailSales).toBe(null); // 7,884 亿 vs 9,151.0 亿两说并存，未定版不取
  expect(R.source).toContain('杭州市统计局');
  expect(R.source).toContain('2024年杭州市国民经济和社会发展统计公报');
});

test('三城查不到的数全部留 null，不编数、不代用', () => {
  for (const R of ['CITY_REAL_SHANGHAI', 'CITY_REAL_BEIJING', 'CITY_REAL_HANGZHOU']) {
    expect(ev(g, `${R}.cateringTurnover`)).toBe(null); // 餐饮营业额无官方公布数
    expect(ev(g, `${R}.cateringStores`)).toBe(null);
    expect(ev(g, `${R}.cateringEntities`)).toBe(null);
    expect(ev(g, `${R}.cateringPerCapita`)).toBe(null);
    expect(ev(g, `${R}.cityFlowDay`)).toBe(null);
  }
  for (const c of ['上海', '北京', '杭州']) {
    expect(ev(g, `cityMarketDay(214, '${c}')`)).toBe(null);
    expect(ev(g, `cityStoreCount(214, '${c}')`)).toBe(null);
    expect(ev(g, `cityOurShare(214, 630, '${c}')`)).toBe(null);
    expect(ev(g, `cityFlowCurve(214, 630, '${c}').total`)).toBe(null);
    const v = ev(g, `cityPanelValues(214, 630, '${c}')`);
    expect(v.city).toBe(c);
    expect(v.mktDay).toBe(null);
    expect(v.stores).toBe(null);
    expect(v.share).toBe(null);
    expect(v.entities).toBe(null);
    expect(v.perCapita).toBe(null);
  }
  expect(ev(g, `cityPanelValues(214, 630, '上海').pop`)).toBe(24802600);
  expect(ev(g, `cityPanelValues(214, 630, '上海').cityStores`)).toBe(2);
  expect(ev(g, `cityPanelValues(214, 630, '北京').retail`)).toBe(1409240000000);
  expect(ev(g, `cityPanelValues(214, 630, '杭州').retail`)).toBe(null);
  expect(ev(g, `cityPanelValues(214, 630, '杭州').cityStores`)).toBe(1);
});

test('三城商圈维持游戏内口径：商圈名齐全，客流/竞品暂无，落点按商圈名', () => {
  const sh = ev(g, `cityDistrictStats(214, '上海')`);
  expect(sh.map(r => r.name)).toEqual(['陆家嘴', '静安寺', '五角场', '徐家汇', '虹桥', '闵行']);
  const bj = ev(g, `cityDistrictStats(214, '北京')`);
  expect(bj.map(r => r.name)).toEqual(['三里屯', '中关村', '望京', '西单', '朝阳大悦城', '通州']);
  const hz = ev(g, `cityDistrictStats(214, '杭州')`);
  expect(hz.map(r => r.name)).toEqual(['湖滨', '滨江', '西湖', '下沙']);
  for (const rows of [sh, bj, hz]) {
    rows.forEach(r => {
      expect(r.flowToday).toBe(null);
      expect(r.spend).toBe(null);
      expect(r.comp).toBe(null);
      expect(r.share).toBe(null);
    });
  }
  expect(sh.find(r => r.id === 'lujiazui').ourStores).toBe(1);
  expect(bj.find(r => r.id === 'sanlitun').ourStores).toBe(1);
  expect(hz.find(r => r.id === 'hubin').ourStores).toBe(1);
  expect(ev(g, `cityStoreDistrict({ city: '上海', zone: '徐家汇', name: 'x' }, '上海')`)).toBe('xujiahui');
  expect(ev(g, `cityStoreDistrict({ city: '北京', zone: '望京', name: 'x' }, '北京')`)).toBe('wangjing');
  expect(ev(g, `cityStoreDistrict({ city: '杭州', zone: '下沙', name: 'x' }, '杭州')`)).toBe('xiasha');
  expect(ev(g, `cityStoreDistrict({ city: '上海', zone: '陆家嘴', name: 'x' }, '北京')`)).toBe(null);
  // 入城调研事实：三城已有真实人口/GDP，餐饮规模仍暂无
  const f = ev(g, `cityEntryFacts('上海')`);
  expect(f.hasReal).toBe(true);
  expect(f.population).toBe(24802600);
  expect(f.cateringRetail).toBe(142353000000);
  expect(f.cateringStores).toBe(null);
  expect(f.compPer10k).toBe(null);
  expect(f.districts.length).toBe(6);
  expect(ev(g, `cityEntryFacts('杭州').retailSales`)).toBe(null);
  expect(ev(g, `cityEntryFacts('火星').hasReal`)).toBe(false);
});

test('竞争格局随对手真实状态变化（广州），其余五城暂无对手记录', () => {
  ev(g, `GAME.state.rivals = {
    brands: [
      { id: 'a', name: '甲记', trait: '品质高端', kind: '粤菜', storesGZ: 14, priceIdx: 1.15, quality: 88 },
      { id: 'b', name: '乙记', trait: '低价走量', kind: '快餐', storesGZ: 9, priceIdx: 0.85, quality: 62 },
      { id: 'c', name: '丙记', trait: '快速扩张', kind: '粤菜', storesGZ: 22, priceIdx: 0.95, quality: 70 },
      { id: 'd', name: '丁记', trait: '外卖专攻', kind: '茶楼', storesGZ: 6, priceIdx: 1.0, quality: 78 }
    ],
    stores: [
      { id: 's1', brandId: 'a', name: '甲记·珠江新城店', state: '营业中', promoUntil: 220 },
      { id: 's2', brandId: 'b', name: '乙记·客村店', state: '营业中', promoUntil: 210 },
      { id: 's3', brandId: 'c', name: '丙记·江南西店', state: '筹备中', promoUntil: 0 }
    ]
  };`);
  const L = ev(g, `cityCompetitionLandscape(214)`);
  expect(L.source).toBe('state');
  expect(L.cities.map(c => c.city)).toEqual(['广州', '深圳', '上海', '北京', '杭州', '成都']);
  const gz = L.cities[0];
  expect(gz.rivalBrands).toBe(4);
  expect(gz.rivalStores).toBe(51); // 14+9+22+6
  expect(gz.ourStores).toBe(8);
  expect(gz.rivalShare).toBeCloseTo(51 / 59, 6);
  expect(gz.ourShare).toBeCloseTo(8 / 59, 6);
  expect(gz.intensity).toBe('激烈');
  // 价位按门店数加权：(1.15*14+0.85*9+0.95*22+1.0*6)/51 = 50.65/51 ≈ 0.993
  expect(gz.priceIdx).toBeCloseTo(0.993, 3);
  expect(gz.priceBand).toBe('中价带');
  expect(gz.closeStores).toBe(2); // 营业中的贴身实体店
  expect(gz.promoCount).toBe(1); // 第 214 天只有甲记在做活动
  expect(L.guangzhou.brands.map(b => b.name)).toEqual(['丙记', '甲记', '乙记', '丁记']);
  for (const row of L.cities.slice(1)) {
    expect(row.rivalStores).toBe(null);
    expect(row.rivalShare).toBe(null);
    expect(row.priceBand).toBe(null);
    expect(row.intensity).toBe('暂无对手记录');
  }
  expect(L.cities.find(c => c.city === '上海').ourStores).toBe(2);
  expect(L.cities.find(c => c.city === '北京').population).toBe(21832000);
  // 对手收缩 + 降价后格局跟着变
  ev(g, `GAME.state.rivals.brands.forEach(b => { b.storesGZ = 1; b.priceIdx = 0.8; });`);
  const L2 = ev(g, `cityCompetitionLandscape(214)`);
  expect(L2.cities[0].rivalStores).toBe(4);
  expect(L2.cities[0].rivalShare).toBeCloseTo(4 / 12, 6);
  expect(L2.cities[0].intensity).toBe('平缓');
  expect(L2.cities[0].priceBand).toBe('平价带');
  expect(ev(g, `cityCompetitionCity('广州', 214).rivalStores`)).toBe(4);
  expect(ev(g, `cityCompetitionCity('火星', 214)`)).toBe(null);
});

test('竞争格局只读：不播种对手状态、不改状态；未播种时退读竞品榜', () => {
  expect(ev(g, `GAME.state.rivals`)).toBe(null);
  ev(g, `BIZ.rivals = [['粤陈记', '广州 14 家', 'x', '高'], ['味先生', '广州 9 家', 'y', '中']];`);
  const L = ev(g, `cityCompetitionLandscape(214)`);
  expect(L.source).toBe('biz');
  expect(L.cities[0].rivalStores).toBe(23);
  expect(L.cities[0].priceIdx).toBe(null); // 榜上无价位，不编
  expect(L.cities[0].priceBand).toBe(null);
  expect(ev(g, `GAME.state.rivals`)).toBe(null); // 展示层没有播种写状态
  // 已有对手状态时调用前后一字不变
  ev(g, `GAME.state.rivals = { brands: [{ id: 'a', name: '甲记', storesGZ: 3, priceIdx: 1.1 }], stores: [] };`);
  const before = ev(g, `JSON.stringify(GAME.state.rivals)`);
  ev(g, `cityCompetitionLandscape(214); cityPanelValues(214, 630, '上海');`);
  expect(ev(g, `JSON.stringify(GAME.state.rivals)`)).toBe(before);
});

test('零变化：默认开局仍是广州，广州面板数字与改前一致', () => {
  const v = ev(g, `cityPanelValues(214, 630)`);
  expect(v.city).toBe('广州');
  expect(v.pop).toBe(18978000);
  expect(v.gdp).toBe(3103250000000);
  expect(v.stores).toBe(192036);
  expect(v.mktDay).toBeCloseTo(1e11 * Math.pow(1.021, 2) / 365 * 0.684, 0);
  expect(v.entities).toBe(248000);
  expect(v.districts.map(r => r.id)).toEqual(['tianhe', 'yuexiu', 'haizhu', 'baiyun', 'panyu']);
  expect(v.districts.map(r => r.comp)).toEqual([214, 186, 92, 77, 41]);
  expect(ev(g, `cityReal().name`)).toBe('广州市');
  expect(ev(g, `cityReal('火星').name`)).toBe('广州市'); // 未知城市老口径回退广州
  expect(ev(g, `cityProjectedPopulation(2026)`)).toBe(Math.round(18978000 * Math.pow(1.008, 2)));
  // 面板聚合带竞争格局（六城），且不改变上面的任何数字
  expect(v.competition.cities.length).toBe(6);
  expect(v.competition.cities[0].city).toBe('广州');
});
