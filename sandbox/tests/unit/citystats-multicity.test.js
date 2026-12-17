/* 城市数据多城版 citystats.js / citypanel-render.js 单元测试：深圳 / 成都真实数据
 * 用法：npx vitest run tests/unit/citystats-multicity.test.js
 * 约定：期望值只用数据组草稿（citystats-sz-cd-draft.js，已并入 citystats.js）核实的
 * 官方数；缺失项期望 null /「暂无」，不写死任何编造的数。广州值与改前一致。 */
import { test, expect, beforeEach } from 'vitest';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createGame, ev } from './harness.js';

const DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const SIM_SRC = fs.readFileSync(path.join(DIR, 'sim.js'), 'utf8');
const CITY_SRC = fs.readFileSync(path.join(DIR, 'citystats.js'), 'utf8');
const RENDER_SRC = fs.readFileSync(path.join(DIR, 'citypanel-render.js'), 'utf8');

/* 8 家老店（与 citystats.test.js 同款），深圳 1 店 zone 改为「福田中心」以便测
 * 商圈关键词落点；另加 1 家成都店（春熙路，锦江区）。 */
const STORES = `GAME.state.stores.list = [
  { id: 1, name: '行无疆·广州1店', city: '广州', zone: '写字楼区域', kind: '米线', rating: 4.4, lat: 23.125, lng: 113.319, seats: 40, staff: 10, area: 130, health: 88, revenue: 5200, profit: 500 },
  { id: 2, name: '行无疆·广州2店', city: '广州', zone: '交通枢纽', kind: '酒馆', rating: 4.6, lat: 22.989, lng: 113.270, seats: 40, staff: 10, area: 260, health: 90, revenue: 6100, profit: 700 },
  { id: 3, name: '行无疆·上海1店', city: '上海', zone: '交通枢纽', kind: '粉面', rating: 4.2, lat: 31.204, lng: 121.4263, seats: 40, staff: 10, area: 120, health: 80, revenue: 4800, profit: 400 },
  { id: 4, name: '行无疆·深圳1店', city: '深圳', zone: '福田中心', kind: '茶饮', rating: 4.5, lat: 22.518, lng: 113.937, seats: 40, staff: 10, area: 60, health: 85, revenue: 3900, profit: 300 },
  { id: 5, name: '行无疆·杭州1店', city: '杭州', zone: '大学城', kind: '烧烤', rating: 4.3, lat: 30.252, lng: 120.213, seats: 40, staff: 10, area: 300, health: 82, revenue: 7100, profit: 900 },
  { id: 6, name: '行无疆·上海2店', city: '上海', zone: '写字楼区域', kind: '面馆', rating: 4.1, lat: 31.2009, lng: 121.4745, seats: 40, staff: 10, area: 110, health: 78, revenue: 4400, profit: 350 },
  { id: 7, name: '行无疆·北京1店', city: '北京', zone: '交通枢纽', kind: '快餐', rating: 4.0, lat: 39.991, lng: 116.352, seats: 40, staff: 10, area: 210, health: 75, revenue: 5600, profit: 600 },
  { id: 8, name: '行无疆·北京2店', city: '北京', zone: '居民区', kind: '烘焙', rating: 4.7, lat: 39.863, lng: 116.378, seats: 40, staff: 10, area: 190, health: 92, revenue: 4900, profit: 550 },
  { id: 9, name: '行无疆·成都1店', city: '成都', zone: '春熙路', kind: '火锅', rating: 4.5, lat: 30.660, lng: 104.066, seats: 40, staff: 10, area: 200, health: 85, revenue: 5000, profit: 500 }
]; GAME.state.stores.gz = 8; GAME.state.stores.total = 69;`;

let g;
beforeEach(() => {
  g = createGame();
  runInContext(SIM_SRC, g, { filename: 'sim.js' });
  ev(g, 'SIM_V1_FALLBACK = true;');
  runInContext(CITY_SRC, g, { filename: 'citystats.js' });
  runInContext(RENDER_SRC, g, { filename: 'citypanel-render.js' });
  ev(g, STORES);
});

test('深圳数据与草稿来源数一致（2024 年）', () => {
  const R = ev(g, `CITY_REAL_SHENZHEN`);
  expect(R.name).toBe('深圳市');
  expect(R.year).toBe(2024);
  expect(R.population).toBe(17989500);
  expect(R.populationDelta).toBe(199400);
  expect(R.populationGrowth).toBe(0.0112);
  expect(R.gdp).toBe(3680187000000);
  expect(R.gdpGrowth).toBe(0.058);
  expect(R.gdpPerCapita).toBe(205714);
  expect(R.retailSales).toBe(1063770000000);
  expect(R.source).toContain('深圳市统计局《2024年深圳经济运行情况》');
  expect(R.source).toContain('深圳市人民政府门户网站');
});

test('成都数据与草稿来源数一致（2024 年，市公报口径）', () => {
  const R = ev(g, `CITY_REAL_CHENGDU`);
  expect(R.name).toBe('成都市');
  expect(R.year).toBe(2024);
  expect(R.population).toBe(21474000);
  expect(R.populationDelta).toBe(71000);
  expect(R.populationGrowth).toBe(0.0033);
  expect(R.gdp).toBe(2351130000000);
  expect(R.gdpGrowth).toBe(0.057);
  expect(R.gdpPerCapita).toBe(109669);
  expect(R.retailSales).toBe(1083530000000); // 市公报口径；省口径 10327.1 亿不同，不用
  expect(R.source).toContain('2024年成都市国民经济和社会发展统计公报');
});

test('两城 6 项查不到的数全部留 null，不编数、不代用', () => {
  for (const R of ['CITY_REAL_SHENZHEN', 'CITY_REAL_CHENGDU']) {
    expect(ev(g, `${R}.cateringTurnover`)).toBe(null);
    expect(ev(g, `${R}.cateringRetail`)).toBe(null);
    expect(ev(g, `${R}.cateringStores`)).toBe(null);
    expect(ev(g, `${R}.cateringEntities`)).toBe(null);
    expect(ev(g, `${R}.cateringPerCapita`)).toBe(null);
    expect(ev(g, `${R}.cityFlowDay`)).toBe(null);
  }
  expect(ev(g, `cityMarketDay(214, '深圳')`)).toBe(null);
  expect(ev(g, `cityMarketDay(214, '成都')`)).toBe(null);
  expect(ev(g, `cityMarketAnnual(2026, '深圳')`)).toBe(null);
  expect(ev(g, `cityStoreCount(214, '深圳')`)).toBe(null);
  expect(ev(g, `cityStoreCount(214, '成都')`)).toBe(null);
  expect(ev(g, `cityStoreBase(2026, '成都')`)).toBe(null);
  expect(ev(g, `cityOurShare(214, 630, '深圳')`)).toBe(null);
  expect(ev(g, `cityFlowCurve(214, 630, '成都').total`)).toBe(null);
  expect(ev(g, `cityFlowCurve(214, 630, '成都').hours`)).toBe(null);
});

test('广州值与改前一致（CITY_REAL 一字不动）', () => {
  expect(ev(g, `CITY_REAL.population`)).toBe(18978000);
  expect(ev(g, `CITY_REAL.gdp`)).toBe(3103250000000);
  expect(ev(g, `CITY_REAL.cateringStores`)).toBe(189000);
  expect(ev(g, `CITY_REAL.cateringEntities`)).toBe(248000);
  expect(ev(g, `CITY_REAL.cateringPerCapita`)).toBe(7000);
  expect(ev(g, `CITY_REAL.cityFlowDay`)).toBe(1860000);
  const v = ev(g, `cityPanelValues(214, 630)`);
  expect(v.city).toBe('广州');
  expect(v.pop).toBe(18978000);
  expect(v.stores).toBe(192036);
  expect(v.mktDay).toBeCloseTo(1e11 * Math.pow(1.021, 2) / 365 * 0.684, 0);
  expect(v.entities).toBe(248000);
  expect(v.storeSource).toContain('2024年广州国际美食餐饮产业大数据报告');
  expect(v.districts.length).toBe(5);
});

test('面板按城市参数化：深圳 / 成都出各自的数，缺失项为 null', () => {
  const sz = ev(g, `cityPanelValues(214, 630, '深圳')`);
  expect(sz.city).toBe('深圳');
  expect(sz.cityName).toBe('深圳市');
  expect(sz.pop).toBe(17989500);
  expect(sz.popDelta).toBe(199400);
  expect(sz.gdp).toBe(3680187000000);
  expect(sz.gdpPc).toBe(205714);
  expect(sz.retail).toBe(1063770000000);
  expect(sz.mktDay).toBe(null);
  expect(sz.mktDaySoFar).toBe(null);
  expect(sz.mktAnnual).toBe(null);
  expect(sz.stores).toBe(null);
  expect(sz.compNet).toBe(null);
  expect(sz.entities).toBe(null);
  expect(sz.perCapita).toBe(null);
  expect(sz.share).toBe(null);
  expect(sz.cityStores).toBe(1); // 深圳 1 店
  expect(sz.gzStores).toBe(8); // 广州口径不动
  expect(sz.totalStores).toBe(69); // 全公司总数走 state.stores.total，不用 list.length 现数（60 家聚合店不在表里）
  expect(sz.districts.length).toBe(5);
  expect(sz.source).toContain('深圳市统计局');

  const cd = ev(g, `cityPanelValues(214, 630, '成都')`);
  expect(cd.city).toBe('成都');
  expect(cd.cityName).toBe('成都市');
  expect(cd.pop).toBe(21474000);
  expect(cd.gdp).toBe(2351130000000);
  expect(cd.gdpPc).toBe(109669);
  expect(cd.retail).toBe(1083530000000);
  expect(cd.mktDay).toBe(null);
  expect(cd.stores).toBe(null);
  expect(cd.share).toBe(null);
  expect(cd.cityStores).toBe(1); // 成都 1 店
  expect(cd.districts.length).toBe(5);
  expect(cd.source).toContain('成都市国民经济和社会发展统计公报');
});

test('派生指标按各城基数与增速走', () => {
  expect(ev(g, `cityProjectedPopulation(2026, '深圳')`)).toBe(Math.round(17989500 * Math.pow(1.0112, 2)));
  expect(ev(g, `cityProjectedPopulation(2026, '成都')`)).toBe(Math.round(21474000 * Math.pow(1.0033, 2)));
  expect(ev(g, `cityProjectedGdp(2026, '深圳')`)).toBeCloseTo(3680187000000 * Math.pow(1.058, 2), 0);
  expect(ev(g, `cityProjectedGdp(2026, '成都')`)).toBeCloseTo(2351130000000 * Math.pow(1.057, 2), 0);
  expect(ev(g, `cityProjectedGdpPerCapita(2026, '成都')`)).toBeCloseTo(109669 * Math.pow(1.057 / 1.0033, 2), 0);
  expect(ev(g, `cityProjectedPopulation(2024, '深圳')`)).toBe(17989500);
  // 无参仍默认广州，不影响老调用
  expect(ev(g, `cityProjectedPopulation(2026)`)).toBe(Math.round(18978000 * Math.pow(1.008, 2)));
  expect(ev(g, `cityMarketDay(214)`)).toBeCloseTo(1e11 * Math.pow(1.021, 2) / 365 * 0.684, 0);
});

test('区县条：两城各 5 区，客流/人均/竞品全为 null，只列我们门店', () => {
  const sz = ev(g, `cityDistrictStats(214, '深圳')`);
  expect(sz.map(r => r.id)).toEqual(['futian', 'nanshan', 'luohu', 'baoan', 'longgang']);
  sz.forEach(r => {
    expect(r.flowToday).toBe(null);
    expect(r.revToday).toBe(null);
    expect(r.spend).toBe(null);
    expect(r.comp).toBe(null);
    expect(r.share).toBe(null);
  });
  expect(sz.find(r => r.id === 'futian').ourStores).toBe(1); // 福田中心店
  expect(sz.reduce((n, r) => n + r.ourStores, 0)).toBe(1);
  const cd = ev(g, `cityDistrictStats(214, '成都')`);
  expect(cd.map(r => r.id)).toEqual(['jinjiang', 'wuhou', 'qingyang', 'chenghua', 'gaoxin']);
  cd.forEach(r => {
    expect(r.flowToday).toBe(null);
    expect(r.spend).toBe(null);
    expect(r.comp).toBe(null);
  });
  expect(cd.find(r => r.id === 'jinjiang').ourStores).toBe(1); // 春熙路店
  expect(cd.reduce((n, r) => n + r.ourStores, 0)).toBe(1);
  // 广州区县条不受影响
  const gz = ev(g, `cityDistrictStats(214, '广州')`);
  expect(gz.map(r => r.id)).toEqual(['tianhe', 'yuexiu', 'haizhu', 'baiyun', 'panyu']);
  expect(gz.map(r => r.comp)).toEqual([214, 186, 92, 77, 41]);
});

test('区中心坐标：只有福田有核实值，其余不编', () => {
  expect(ev(g, `CITY_DISTRICTS_SHENZHEN.find(d => d.id === 'futian').center`)).toEqual([114.057, 22.543]);
  expect(ev(g, `CITY_DISTRICTS_SHENZHEN.filter(d => d.center === null).length`)).toBe(4);
  expect(ev(g, `CITY_DISTRICTS_CHENGDU.filter(d => d.center === null).length`)).toBe(5);
});

test('门店落点：商圈关键词映射 + 福田就近，不硬凑', () => {
  expect(ev(g, `cityStoreDistrict({ city: '深圳', zone: '福田中心', name: 'x' }, '深圳')`)).toBe('futian');
  expect(ev(g, `cityStoreDistrict({ city: '深圳', zone: '海岸城', name: 'x' }, '深圳')`)).toBe('nanshan');
  expect(ev(g, `cityStoreDistrict({ city: '深圳', zone: '南山科技园', name: 'x' }, '深圳')`)).toBe('nanshan');
  expect(ev(g, `cityStoreDistrict({ city: '深圳', zone: '罗湖东门', name: 'x' }, '深圳')`)).toBe('luohu');
  expect(ev(g, `cityStoreDistrict({ city: '成都', zone: '春熙路', name: 'x' }, '成都')`)).toBe('jinjiang');
  expect(ev(g, `cityStoreDistrict({ city: '成都', zone: '太古里', name: 'x' }, '成都')`)).toBe('jinjiang');
  expect(ev(g, `cityStoreDistrict({ city: '成都', zone: '高新', name: 'x' }, '成都')`)).toBe('gaoxin');
  expect(ev(g, `cityStoreDistrict({ city: '成都', zone: '金牛', name: 'x' }, '成都')`)).toBe(null); // 金牛不在五区表里
  expect(ev(g, `cityStoreDistrict({ city: '深圳', zone: '居民区', lat: 22.55, lng: 114.06 }, '深圳')`)).toBe('futian'); // 福田中心附近
  expect(ev(g, `cityStoreDistrict({ city: '深圳', zone: '居民区', lat: 22.518, lng: 113.937 }, '深圳')`)).toBe(null); // 离福田中心超 0.12 度，不硬凑
  expect(ev(g, `cityStoreDistrict({ city: '广州', zone: '天河员村', name: 'x' }, '深圳')`)).toBe(null); // 广州店不进深圳区
  expect(ev(g, `cityStoreDistrict({ city: '上海', lat: 31.2, lng: 121.4 })`)).toBe(null); // 老口径：外地为 null
  expect(ev(g, `cityStoreDistrict({ zone: '天河员村', name: 'x' })`)).toBe('tianhe'); // 老口径：无参默认广州
});

test('切城市：GAME.sel 读 delivery-map 城市状态，面板与区县条换数，切回恢复', () => {
  expect(ev(g, `GAME.sel.currentCity()`)).toBe('广州'); // 无 DeliveryMap 时默认广州
  ev(g, `globalThis.DeliveryMap = { city: () => '深圳' };`);
  expect(ev(g, `GAME.sel.currentCity()`)).toBe('深圳');
  expect(ev(g, `GAME.sel.cityPanelValues().city`)).toBe('深圳');
  expect(ev(g, `GAME.sel.cityPanelValues().pop`)).toBe(17989500);
  expect(ev(g, `GAME.sel.cityPanelValues().stores`)).toBe(null);
  expect(ev(g, `GAME.sel.cityDistrictStats().length`)).toBe(5);
  expect(ev(g, `GAME.sel.cityDistrictStats()[0].flowToday`)).toBe(null);
  expect(ev(g, `GAME.sel.cityMarketDay()`)).toBe(null);
  expect(ev(g, `GAME.sel.cityFacts().name`)).toBe('深圳市');
  ev(g, `globalThis.DeliveryMap = { city: () => '成都' };`);
  expect(ev(g, `GAME.sel.cityPanelValues().pop`)).toBe(21474000);
  expect(ev(g, `GAME.sel.cityPanelValues().retail`)).toBe(1083530000000);
  ev(g, `globalThis.DeliveryMap = { city: () => '广州' };`);
  expect(ev(g, `GAME.sel.cityPanelValues().pop`)).toBe(18978000);
  expect(ev(g, `GAME.sel.cityPanelValues().stores`)).toBe(192036);
  expect(ev(g, `GAME.sel.cityDistrictStats().map(r => r.id).join(',')`)).toBe('tianhe,yuexiu,haizhu,baiyun,panyu');
});

test('未知城市回退广州，全名/短名都认', () => {
  expect(ev(g, `cityPanelValues(214, 630, '火星').city`)).toBe('广州');
  expect(ev(g, `cityReal('火星').name`)).toBe('广州市');
  expect(ev(g, `cityReal('深圳市').name`)).toBe('深圳市');
  expect(ev(g, `cityReal('成都市').population`)).toBe(21474000);
  expect(ev(g, `cityPanelValues(214, 630, '深圳市').city`)).toBe('深圳');
});

test('份额历史按城市分开记：深圳/成都无市场基数不记，广州照常', () => {
  ev(g, `SIM.lastSettle = { day: 213, rev: 80000, profit: 5000, orders: 2400, perStore: [] }; cityHistRecord();`);
  expect(ev(g, `cityShareTrend(7).recorded`)).toBe(1);
  ev(g, `globalThis.DeliveryMap = { city: () => '深圳' }; SIM.lastSettle = { day: 214, rev: 80000, profit: 5000, orders: 2400, perStore: [] }; cityHistRecord();`);
  expect(ev(g, `cityShareTrend(7, '深圳').recorded`)).toBe(0);
  expect(ev(g, `cityShareTrend(7, '广州').recorded`)).toBe(1);
  expect(ev(g, `cityShareTrend(7).recorded`)).toBe(1); // 无参默认广州
});

test('渲染层：缺失项显示「暂无」，广州出处文案只在广州出现', () => {
  expect(ev(g, `cpWan(null)`)).toBe('暂无');
  expect(ev(g, `cpMoney(null)`)).toBe('暂无');
  expect(ev(g, `cpYi(null)`)).toBe('暂无');
  expect(ev(g, `cpPct(null)`)).toBe('暂无');
  expect(ev(g, `cpWan(18978000)`)).toContain('1,897.8');
  const szRows = ev(g, `cpDistrictRowsHTML(cityDistrictStats(214, '深圳'))`);
  expect(szRows).toContain('暂无');
  expect(szRows).toContain('1 / 暂无'); // 福田：我们 1 家，竞品暂无
  expect(szRows).toContain('福田区');
  const gzRows = ev(g, `cpDistrictRowsHTML(cityDistrictStats(214, '广州'))`);
  expect(gzRows).not.toContain('暂无');
  expect(gzRows).toContain('1 / 214 家');
  expect(ev(g, `cpRivalsHTML(cityRivals(), '深圳')`)).toBe('<div class="cpNote">暂无竞品数据。</div>');
  expect(ev(g, `cpRivalsHTML(cityRivals(), '广州')`)).toContain('我们口碑');

  ev(g, `globalThis.DeliveryMap = { city: () => '深圳' };`);
  const szHtml = ev(g, `cityMarketBlocksHTML()`);
  expect(szHtml).toContain('行无疆在深圳');
  expect(szHtml).not.toContain('全公司'); // 广州门店分布句只在广州分支出现
  expect(szHtml).toContain('暂无');
  expect(szHtml).not.toContain('美食餐饮产业大数据报告');
  expect(szHtml).not.toContain('登记主体 24.8 万家');
  expect(szHtml).toContain('深圳市统计局');
  ev(g, `globalThis.DeliveryMap = { city: () => '广州' };`);
  const gzHtml = ev(g, `cityMarketBlocksHTML()`);
  expect(gzHtml).toContain('行无疆在广州');
  expect(gzHtml).toContain('全国共 69 家，其中 8 家在广州'); // 动态值：总数与广州数都取自 GAME，不写死
  expect(gzHtml).toContain('美食餐饮产业大数据报告');
  expect(gzHtml).toContain('登记主体 24.8 万家');
});

test('画布：深圳/成都无客流基数不画编造的热力与曲线', () => {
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
  const szArcs = ev(g, `(() => { const c = (${fake.toString()})(); cityDrawHeat(c, 520, 208, 214, '深圳'); return c.calls.filter(x => Array.isArray(x)).length; })()`);
  expect(szArcs).toBe(0);
  const szLines = ev(g, `(() => { const c = (${fake.toString()})(); cityDrawCurve(c, 520, 120, 214, 630, '成都'); return c.calls.filter(x => x === 'line').length; })()`);
  expect(szLines).toBe(3); // 只有 3 条网格线，无曲线
  const gzArcs = ev(g, `(() => { const c = (${fake.toString()})(); cityDrawHeat(c, 520, 208, 214, '广州'); return c.calls.filter(x => Array.isArray(x)).length; })()`);
  expect(gzArcs).toBe(8);
});
