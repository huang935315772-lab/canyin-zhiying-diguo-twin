/* twin v3.27 B组 · 街坊环境反应深化 + 七行业指数雏形
 * （pop-env-ops.js / sector-index-ops.js）：
 * 同一场雨同一场堵对不同街坊不一样（步行多雨天掉狠、开车多
 * 堵车掉狠、家庭多节假日旺、上班族多周末空、价格敏感发薪
 * 旬松月底紧）；与 v3.26 防双计——只补算细后的差额小截
 * （增量封顶 ±1.2 个百分点），单一出口共用 0.94–1.06 总
 * 封顶，没调整恒 1 开局零变化。七行业（餐饮/食品制造/零售/
 * 物流/房地产/科技/金融）各四家同业公司账本雏形，指数市值
 * 加权、锚点日同为 1000 点，纯只读演算不产生现金。 */
import { test, expect } from 'vitest';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createGame, ev } from './harness.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const load = (g, f) => runInContext(fs.readFileSync(path.join(SB, f), 'utf8'), g, { filename: f });
function J(g, code) { return JSON.parse(ev(g, `JSON.stringify(${code})`)); }
function fresh({ pop = true, city = false } = {}) {
  const g = createGame();
  if (city) load(g, 'citystats.js');
  if (pop) load(g, 'pop-ops.js');
  load(g, 'pop-env-ops.js');
  load(g, 'sector-index-ops.js');
  ev(g, `GAME.state.stores.list = [
    { id: 1, name: '行无疆·大学城店', city: '广州', zone: '番禺大学城', kind: '粉面',
      seats: 60, area: 140, health: 85, rating: 4.4, revenue: 4200, status: '营业中' },
    { id: 2, name: '行无疆·陆家嘴店', city: '上海', zone: '陆家嘴', kind: '快餐',
      seats: 90, area: 220, health: 88, rating: 4.5, revenue: 11800, status: '营业中' },
    { id: 3, name: '行无疆·客村店', city: '广州', zone: '海珠客村', kind: '粤菜',
      seats: 80, area: 200, health: 86, rating: 4.6, revenue: 7600, status: '营业中' }
  ];
  GAME.state.money.cash = 900000;
  GAME.state.money.journal = [];`);
  return g;
}
function snap(g) {
  return J(g, `({ cash: GAME.state.money.cash,
    cross: GAME.state.cross || null,
    stores: GAME.state.stores.list.length })`);
}
const react = (g, id, day) => J(g, `popEnvReactionOf(${id}${day == null ? '' : ', ' + day})`);
function dayOf(g, month, date) {
  return ev(g, `(() => { for (let d = 1; d < 800; d++) { const t = gameDate(d);
    if (t.getMonth() + 1 === ${month} && t.getDate() === ${date}) return d; } return -1; })()`);
}

test('开局零变化：看反应看指数不落键不动账，合并系数恒 1，锚点日七指数同为 1000 点', () => {
  const g = fresh();
  const before = snap(g);
  const today = ev(g, 'gDay');
  for (const id of [1, 2, 3]) {
    expect(ev(g, `popEnvCombinedFactor(${id})`)).toBe(1);
    expect(ev(g, `popEnvCombinedFactor(${id}, ${today + 45})`)).toBe(1);
    expect(ev(g, `popEnvIncrementFactor(${id})`)).toBe(1);
    const r = react(g, id);
    expect(r.adjusting).toBe(false);
    expect(r.appliedDelta).toBe(0); // 明细摆给老板看，来客一分不变
    expect(r.rough).toBe(false); // 构成读 v3.26 画像
  }
  expect(ev(g, 'popEnvCardHTML()')).toContain('街坊环境反应');
  expect(J(g, 'popEnvView()').stores.length).toBe(3);
  expect(J(g, 'popEnvKpis()').length).toBe(3);
  const anchor = J(g, 'sectorIndexList(214)');
  expect(anchor.length).toBe(7);
  for (const s of anchor) {
    expect(s.points).toBe(1000); // 开局锚点同为 1000 点
    expect(s.sinceAnchorPct).toBe(0);
    expect(s.companies.length).toBe(4);
  }
  expect(ev(g, 'sectorCardHTML()')).toContain('七行业指数与同业公司');
  expect(ev(g, 'sectorIndexBarHTML()')).toContain('餐饮');
  expect(snap(g)).toEqual(before); // 纯只读：现金与状态一分不动
});

test('构成差异化：雨天步行街坊掉狠、堵车开车街坊掉狠、周末节假日家庭旺写字楼空', () => {
  const g = fresh();
  const today = ev(g, 'gDay');
  ev(g, `DynCity = { wxForecast: () => 'storm', congestionIndex: () => 0.2 };`);
  const rainCampus = react(g, 1, today), rainOffice = react(g, 2, today);
  expect(rainCampus.targetDelta).toBeLessThan(rainOffice.targetDelta); // 大学城步行多
  expect(rainCampus.parts.some(x => x.name === '暴雨' && x.deltaPct < 0)).toBe(true);
  expect(rainCampus.mix.walk).toBeGreaterThan(rainOffice.mix.walk);
  // 晴天同一天回升
  ev(g, `DynCity = { wxForecast: () => 'sun', congestionIndex: () => 0.2 };`);
  expect(react(g, 1, today).targetDelta).toBeGreaterThan(rainCampus.targetDelta);
  // 路上堵：开车多的陆家嘴目标值比步行多的大学城更负
  ev(g, `DynCity = { wxForecast: () => 'sun', congestionIndex: () => 0.95 };`);
  const jamOffice = react(g, 2, today), jamCampus = react(g, 1, today);
  expect(jamOffice.parts.some(x => x.name === '路上拥堵' && x.deltaPct < 0)).toBe(true);
  expect(jamOffice.targetDelta).toBeLessThan(jamCampus.targetDelta);
  expect(jamOffice.mix.car).toBeGreaterThan(jamCampus.mix.car);
  // 雨天又堵车：叠加那一截单列
  ev(g, `DynCity = { wxForecast: () => 'rain', congestionIndex: () => 0.95 };`);
  expect(react(g, 2, today).parts.some(x => x.name === '雨天又堵车')).toBe(true);
  // 周末：写字楼为负、家庭社区为正；雨天撞周末家庭再掉一截
  const sat = ev(g, `(() => { for (let d = 214; d < 260; d++) if (gameDate(d).getDay() === 6) return d; })()`);
  ev(g, `DynCity = { wxForecast: () => 'sun', congestionIndex: () => 0.2 };`);
  expect(react(g, 2, sat).targetDelta).toBeLessThan(0);
  expect(react(g, 3, sat).targetDelta).toBeGreaterThan(0);
  ev(g, `DynCity = { wxForecast: () => 'rain', congestionIndex: () => 0.2 };`);
  expect(react(g, 3, sat).parts.some(x => x.name === '雨天撞上休息日' && x.deltaPct < 0)).toBe(true);
  // 节假日（国庆）：家庭社区旺、写字楼空
  ev(g, `DynCity = { wxForecast: () => 'sun', congestionIndex: () => 0.2 };`);
  const oct1 = dayOf(g, 10, 1);
  expect(react(g, 3, oct1).parts.some(x => x.name === '节假日' && x.deltaPct > 0)).toBe(true);
  expect(react(g, 2, oct1).parts.some(x => x.name === '节假日' && x.deltaPct < 0)).toBe(true);
  // 发薪旬松、月底紧：价格敏感的大学城两截都比陆家嘴明显
  const payDay = dayOf(g, 12, 12), monthEnd = dayOf(g, 12, 28);
  const payCampus = react(g, 1, payDay), payOffice = react(g, 2, payDay);
  const payPart = r => r.parts.find(x => x.name === '发薪旬');
  expect(payPart(payCampus).deltaPct).toBeGreaterThan(payPart(payOffice).deltaPct);
  const endCampus = react(g, 1, monthEnd);
  expect(endCampus.parts.some(x => x.name === '月底' && x.deltaPct < 0)).toBe(true);
  // 促销在跑：价格敏感街坊响应更齐
  ev(g, `groupbuyTrafficBonus = () => 0.05;`);
  const promoPart = r => r.parts.find(x => x.name === '店里促销');
  expect(promoPart(react(g, 1, payDay)).deltaPct)
    .toBeGreaterThan(promoPart(react(g, 2, payDay)).deltaPct);
  // 高温：年轻人多的大学城夜宵那截为正
  ev(g, `DynCity = { wxForecast: () => 'heat', congestionIndex: () => 0.2 }; groupbuyTrafficBonus = undefined;`);
  expect(react(g, 1, today).parts.some(x => x.name === '高温' && x.deltaPct > 0)).toBe(true);
  // 天气账不在场：明说暂缺、不瞎编天气那截
  ev(g, `DynCity = undefined;`);
  const noWx = react(g, 1, today);
  expect(noWx.weatherKnown).toBe(false);
  expect(noWx.parts.some(x => ['暴雨', '下雨', '高温', '寒潮', '大雾'].includes(x.name))).toBe(false);
  expect(ev(g, 'popEnvCardHTML()')).toContain('天气暂缺');
});

test('防双计：增量只补差额小截封顶 ±1.2pp，目标封顶 ±3.5pp，合并系数共用 0.94–1.06', () => {
  const g = fresh();
  const today = ev(g, 'gDay');
  // 各种天气拥堵轮着来，扫一百二十天三家店
  for (let d = today; d < today + 120; d += 3) {
    const wx = ['storm', 'rain', 'heat', 'cold', 'fog', 'sun'][d % 6];
    ev(g, `DynCity = { wxForecast: () => '${wx}', congestionIndex: () => ${0.3 + (d % 7) / 10} };`);
    for (const id of [1, 2, 3]) {
      const r = react(g, id, d);
      expect(Math.abs(r.targetDelta)).toBeLessThanOrEqual(0.035);
      expect(Math.abs(r.incrementDelta)).toBeLessThanOrEqual(0.012);
      // 增量 = 算细目标 − v3.26 已算进的那截（封顶内），同一场雨不算两遍
      const expectInc = Math.max(-0.012, Math.min(0.012, r.targetDelta - r.countedDelta));
      expect(Math.abs(r.incrementDelta - expectInc)).toBeLessThan(0.0002);
      expect(r.countedDelta).toBe(J(g, `popDemandOf(${id}, ${d})`).envDelta);
      const f = ev(g, `popEnvCombinedFactor(${id}, ${d})`);
      expect(f).toBe(1); // 没调整过，什么天气都不咬进来客
    }
  }
  expect(ev(g, '_penvClampFactor(1.5)')).toBe(1.06);
  expect(ev(g, '_penvClampFactor(0.5)')).toBe(0.94);
  expect(ev(g, '_penvClampFactor(NaN)')).toBe(1);
});

test('调整期咬合：合并系数 = v3.26 系数 + 环境增量共用总封顶，到期回落 1', () => {
  const g = fresh();
  ev(g, `DynCity = { wxForecast: () => 'sun', congestionIndex: () => 0.2 };`);
  const q = J(g, 'popSurveyQuote(3)');
  expect(J(g, 'popSurveyDo(3, {})').ok).toBe(true);
  ev(g, `gDay += ${q.days};`);
  expect(J(g, 'popAdjustDo(3, {})').ok).toBe(true);
  const today = ev(g, 'gDay');
  let sawIncrement = false;
  for (let d = today; d < today + 30; d++) {
    const wx = ['storm', 'sun', 'heat', 'rain'][d % 4];
    ev(g, `DynCity = { wxForecast: () => '${wx}', congestionIndex: () => ${d % 3 === 0 ? 0.9 : 0.2} };`);
    const base = ev(g, `popTrafficFactor(3, ${d})`);
    const combined = ev(g, `popEnvCombinedFactor(3, ${d})`);
    const r = react(g, 3, d);
    expect(r.adjusting).toBe(true);
    expect(Math.abs(combined - Math.max(0.94, Math.min(1.06, base + r.appliedDelta))))
      .toBeLessThan(0.0002);
    expect(combined).toBeGreaterThanOrEqual(0.94);
    expect(combined).toBeLessThanOrEqual(1.06);
    if (Math.abs(r.appliedDelta) > 0.0005) sawIncrement = true;
    // 没调整的店同日恒 1
    expect(ev(g, `popEnvCombinedFactor(1, ${d})`)).toBe(1);
  }
  expect(sawIncrement).toBe(true); // 环境增量真的咬进来了，不是摆设
  // 到期回落
  ev(g, 'gDay += 31;');
  expect(ev(g, 'popEnvCombinedFactor(3)')).toBe(1);
  expect(react(g, 3).appliedDelta).toBe(0);
});

test('画像不在场降级：确定性派生粗构成明说粗估，系数恒 1 不瞎咬', () => {
  const g = fresh({ pop: false });
  const before = snap(g);
  ev(g, `DynCity = { wxForecast: () => 'storm', congestionIndex: () => 0.9 };`);
  const r1 = react(g, 1), r2 = react(g, 1);
  expect(r1.rough).toBe(true);
  expect(r1).toEqual(r2); // 同一片商圈每次派生同一个样子
  expect(r1.countedDelta).toBe(0); // v3.26 不在场，已算进的那截为零
  expect(Math.abs(r1.incrementDelta)).toBeLessThanOrEqual(0.012);
  expect(ev(g, 'popEnvCombinedFactor(1)')).toBe(1);
  expect(ev(g, 'popEnvCardHTML()')).toContain('构成粗估');
  // 大学城派生构成：年轻人多、步行多（与 v3.26 同方向）
  expect(r1.mix.youth).toBeGreaterThan(0.55);
  expect(r1.mix.walk).toBeGreaterThan(react(g, 2).mix.walk);
  expect(snap(g)).toEqual(before);
});

test('坏数据清洗：坏 id/关店/假占比/天文日子都收回界内，系数恒回 1', () => {
  const g = fresh();
  ev(g, `GAME.state.stores.list[0].status = '已关店';`);
  const before = snap(g);
  expect(ev(g, "popEnvReactionOf('__proto__')")).toBeNull();
  expect(ev(g, 'popEnvReactionOf(999)')).toBeNull();
  expect(ev(g, 'popEnvReactionOf(1)')).toBeNull(); // 关了的店
  expect(ev(g, "popEnvCombinedFactor('constructor')")).toBe(1);
  expect(ev(g, 'popEnvCombinedFactor(null)')).toBe(1);
  expect(ev(g, 'popEnvCombinedFactor(2, NaN)')).toBe(1);
  expect(snap(g)).toEqual(before);
  // 画像返回天文占比：清洗归一，出行四项凑满一整份，增量不越封顶
  ev(g, `popProfileOf = () => ({ walk: 99, car: -5, metro: 'x', bus: 1e9,
    family: 7, youth: NaN, office: 0.5, student: 0.1, income: 3,
    priceSens: 9, takeout: 0.5, night: 0.5, adjusting: false });`);
  const r = react(g, 2);
  const mixSum = r.mix.walk + r.mix.car + r.mix.metro + r.mix.bus;
  expect(mixSum).toBeGreaterThan(0.97);
  expect(mixSum).toBeLessThan(1.03);
  for (const k of Object.keys(r.mix)) {
    expect(r.mix[k]).toBeGreaterThanOrEqual(0);
    expect(r.mix[k]).toBeLessThanOrEqual(1);
  }
  expect(Math.abs(r.incrementDelta)).toBeLessThanOrEqual(0.012);
  // 行业坏输入
  expect(ev(g, "sectorIndexOf('__proto__')")).toBeNull();
  expect(ev(g, "sectorIndexOf('不存在的行业')")).toBeNull();
  expect(ev(g, "sectorCompaniesOf('constructor')")).toBeNull();
  expect(ev(g, "sectorPeerTableHTML(null, '不存在的行业')")).toContain('没有同业榜');
  const far = J(g, 'sectorIndexList(99999999)');
  expect(far[0].day).toBeLessThanOrEqual(214 + 3650); // 演算步数封顶
  expect(Number.isFinite(far[0].points)).toBe(true);
  expect(J(g, 'sectorIndexList(NaN)').length).toBe(7);
});

test('七行业结构：行业名齐全各四家、代码不重、餐饮同业与标的池同名', () => {
  const g = fresh();
  const list = J(g, 'sectorIndexList()');
  expect(list.map(s => s.name)).toEqual(
    ['餐饮', '食品制造', '零售', '物流', '房地产', '科技', '金融']);
  const syms = list.flatMap(s => s.companies.map(c => c.sym));
  expect(syms.length).toBe(28);
  expect(new Set(syms).size).toBe(28);
  expect(list[0].companies.map(c => c.name).sort()).toEqual(
    ['味先生', '老广记', '粤陈记', '点都德式茶楼'].sort());
  for (const s of list) {
    // 行业总市值 = 成分市值之和，龙头是市值最大那家，榜单按市值排
    const sum = s.companies.reduce((a, c) => a + c.capYi, 0);
    expect(Math.abs(s.totalCapYi - sum)).toBeLessThan(0.05);
    expect(s.leader).toBe(s.companies[0].name);
    for (let i = 1; i < 4; i++) {
      expect(s.companies[i - 1].capYi).toBeGreaterThanOrEqual(s.companies[i].capYi);
    }
    for (const c of s.companies) {
      expect(c.capYi).toBeGreaterThan(0);
      expect(c.revYi).toBeGreaterThan(0);
      expect(Math.abs(c.changePct)).toBeLessThanOrEqual(9.85); // 单日涨跌停一带
      expect(c.marginPct).toBeGreaterThan(-5);
      expect(c.marginPct).toBeLessThan(45);
      expect(Math.abs(c.profitYi - c.revYi * c.marginPct / 100)).toBeLessThan(0.1);
    }
  }
  // 按 id 与按行业名读同一份
  expect(J(g, "sectorIndexOf('catering')")).toEqual(J(g, "sectorIndexOf('餐饮')"));
  expect(J(g, "sectorCompaniesOf('金融')").length).toBe(4);
  const peers = J(g, 'sectorPeerTable(null, 12)');
  expect(peers.length).toBe(12);
  for (let i = 1; i < peers.length; i++) {
    expect(peers[i - 1].capYi).toBeGreaterThanOrEqual(peers[i].capYi);
  }
  expect(peers[0].sectorName).toBe('金融'); // 银行市值最大，居总榜首
});

test('指数演算：确定性同日同样子、逐日会动、涨跌与点位对得上、营收随增速走', () => {
  const g = fresh();
  const today = ev(g, 'gDay');
  expect(J(g, `sectorIndexList(${today + 90})`)).toEqual(J(g, `sectorIndexList(${today + 90})`));
  // 往后走点位会动（不是钉死的 1000）
  const later = J(g, `sectorIndexList(${today + 180})`);
  expect(later.some(s => Math.abs(s.points - 1000) > 1)).toBe(true);
  // 今日涨跌 = 今日点位 / 昨日点位 − 1
  for (const s of J(g, `sectorIndexList(${today + 30})`)) {
    const prev = J(g, `sectorIndexOf('${s.id}', ${today + 29})`);
    expect(Math.abs(s.changePct - (s.points / prev.points - 1) * 100)).toBeLessThan(0.05);
    expect(Math.abs(s.sinceAnchorPct - (s.points / 1000 - 1) * 100)).toBeLessThan(0.05);
  }
  // 一年后营收按各家增速走：增速高的餐云科技营收涨幅大于地产
  const techNow = J(g, "sectorCompaniesOf('科技', 214)").find(c => c.name === '餐云科技');
  const techYear = J(g, "sectorCompaniesOf('科技', 579)").find(c => c.name === '餐云科技');
  expect(techYear.revYi).toBeGreaterThan(techNow.revYi * 1.15);
  const propNow = J(g, "sectorCompaniesOf('房地产', 214)").find(c => c.name === '南城地产');
  const propYear = J(g, "sectorCompaniesOf('房地产', 579)").find(c => c.name === '南城地产');
  expect(propYear.revYi).toBeLessThan(propNow.revYi * 1.05);
  // 锚点日之前也能算（历史点位不回改口径）
  expect(J(g, 'sectorIndexList(100)')[0].points).toBeGreaterThan(0);
  expect(J(g, 'sectorIndexKpis()').length).toBe(3);
});

test('城市基数：读到广州餐饮盘子明说对照，读不到明说暂缺；市值≠现金写在卡上', () => {
  const gCity = fresh({ city: true });
  const htmlCity = ev(gCity, 'sectorCardHTML()');
  expect(htmlCity).toContain('广州一城约 1,000 亿元的餐饮盘子');
  const g = fresh();
  const html = ev(g, 'sectorCardHTML()');
  expect(html).toContain('城市餐饮盘子的数眼下暂缺');
  expect(html).toContain('市值是市场给一家公司标的价，不是公司账上的钱');
  expect(html).toContain('同业榜');
  // 指数条：七行业齐全，红涨绿跌颜色出现
  const bar = ev(g, 'sectorIndexBarHTML()');
  for (const name of ['餐饮', '食品制造', '零售', '物流', '房地产', '科技', '金融']) {
    expect(bar).toContain(name);
  }
  let sawColor = false;
  for (let d = 214; d < 244 && !sawColor; d++) {
    const b = ev(g, `sectorIndexBarHTML(${d})`);
    if (b.includes('#d33') || b.includes('#1a9e54')) sawColor = true;
  }
  expect(sawColor).toBe(true);
  expect(ev(g, "sectorPeerTableHTML(null, '餐饮')")).toContain('粤陈记');
});

test('文案只写游戏世界的事：两张卡无实现说法与裸天数', () => {
  const g = fresh({ city: true });
  ev(g, `DynCity = { wxForecast: () => 'rain', congestionIndex: () => 0.9 };`);
  const html = ev(g, 'popEnvCardHTML()') + ev(g, 'sectorCardHTML()') + ev(g, 'sectorIndexBarHTML()');
  for (const bad of ['引擎', '模型', '状态机', 'LLM', 'LOD', '模拟', '中台', '工作台皮肤', '模型口径', 'AI']) {
    expect(html).not.toContain(bad);
  }
  expect(html).not.toMatch(/第\s*\d+\s*天/);
  expect(html).toContain('行无疆·大学城店');
  expect(html).toContain('步行');
  expect(html).toContain('还没按街坊口味调整');
  expect(html).toContain('营收增速');
  expect(html).toContain('利润率');
});
