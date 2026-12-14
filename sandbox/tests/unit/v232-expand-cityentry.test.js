/* v2.32 扩张深水区 · 城市进入策略
 * 调研（花钱花时间、报告分段揭示、查不到写暂无）/ 首店选址评估 /
 * 城市扩张节奏（稳扎/加速/暂停真账）/ 整城撤出（违约金+安置-回收真账）。
 * 状态挂 GAME.state.stores.cityEntry，存档 format 仍为 1、旧档可读。 */
import { test, expect, beforeEach } from 'vitest';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createGame, ev } from './harness.js';

const SANDBOX = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
function loadExtra(g, file) {
  runInContext(fs.readFileSync(path.join(SANDBOX, file), 'utf8'), g, { filename: file });
}
let g;
beforeEach(() => {
  g = createGame();
  ev(g, 'seedTalent()');
  loadExtra(g, 'geobase.js');
  loadExtra(g, 'citystats.js');
});
const J = (code) => JSON.parse(ev(g, `JSON.stringify(${code})`));

test('调研：真扣现金，报告第 2 天回规模、第 4 天回竞争租金、第 5 天齐全', () => {
  ev(g, 'GAME_CASH = 500000');
  const r = J(`startCityResearch('成都')`);
  expect(r.ok).toBe(true);
  expect(r.cost).toBe(25000);
  expect(ev(g, 'GAME_CASH')).toBe(475000);
  // 刚出发：什么数字都不给
  let rep = J(`cityResearchReport('成都')`);
  expect(rep.done).toBe(false);
  expect(rep.scale.revealed).toBe(false);
  expect(rep.scale.population).toBeNull();
  expect(rep.conclusion).toBeNull();
  // 重复派队被拦，不重复扣钱
  expect(J(`startCityResearch('成都')`).ok).toBe(false);
  expect(ev(g, 'GAME_CASH')).toBe(475000);
  // 第 2 天：人口/GDP 回来，餐饮盘子还没
  ev(g, 'gDay += 2');
  rep = J(`cityResearchReport('成都')`);
  expect(rep.scale.revealed).toBe(true);
  expect(rep.scale.population).toBe(21474000);
  expect(rep.scale.gdp).toBe(2351130000000);
  expect(rep.market.revealed).toBe(false);
  expect(rep.market.cateringStores).toBeNull();
  // 第 4 天：竞争段回来；成都餐饮门店数无可信来源，保持暂无不编造
  ev(g, 'gDay += 2');
  rep = J(`cityResearchReport('成都')`);
  expect(rep.market.revealed).toBe(true);
  expect(rep.market.cateringStores).toBeNull();
  expect(rep.market.compPer10k).toBeNull();
  expect(rep.market.rentExample120).toBe(14400); // 120㎡ × ¥120 自家租金口径
  expect(rep.done).toBe(false);
  // 第 5 天：齐全 + 结论
  ev(g, 'gDay += 1');
  rep = J(`cityResearchReport('成都')`);
  expect(rep.done).toBe(true);
  expect(rep.conclusion).toMatch(/还没有店/);
  expect(ev(g, `cityResearchValid('成都')`)).toBe(true);
  // 90 天内不重复派队
  expect(J(`startCityResearch('成都')`).ok).toBe(false);
});

test('调研：广州有真实餐饮盘子与竞争密度；上海人口已补齐、餐饮盘子仍暂无；现金不够零副作用', () => {
  ev(g, 'GAME_CASH = 500000');
  ev(g, `startCityResearch('广州'); startCityResearch('上海'); gDay += 5;`);
  const gz = J(`cityResearchReport('广州')`);
  expect(gz.scale.population).toBe(18978000);
  expect(gz.market.cateringStores).toBe(189000);
  expect(gz.market.compPer10k).toBeCloseTo(99.6, 0);
  expect(gz.conclusion).toMatch(/竞争很挤/);
  const sh = J(`cityResearchReport('上海')`);
  expect(sh.done).toBe(true);
  expect(sh.scale.population).toBe(24802600); // v2.43 补齐：上海市统计局 2024 公报常住人口
  expect(sh.market.cateringStores).toBeNull();
  expect(sh.conclusion).toMatch(/暂无/);
  // 现金不够：不扣钱、不留调研记录
  ev(g, 'GAME_CASH = 10000');
  const r = J(`startCityResearch('深圳')`);
  expect(r.ok).toBe(false);
  expect(ev(g, 'GAME_CASH')).toBe(10000);
  expect(ev(g, `cityResearchStatus('深圳').state`)).toBe('none');
});

test('首店选址：没调研不能评估；评估给分/租金/距离/风险，定首店后立项第一家落该商圈', () => {
  ev(g, 'GAME_CASH = 2000000');
  expect(J(`evaluateCitySite('成都', '太古里', '快餐')`).ok).toBe(false);
  ev(g, `startCityResearch('成都'); gDay += 5;`);
  const r = J(`evaluateCitySite('成都', '太古里', '快餐')`);
  expect(r.ok).toBe(true);
  expect(r.eval.score).toBeGreaterThan(0);
  expect(r.eval.score).toBeLessThanOrEqual(100);
  expect(r.eval.partial).toBe(true); // 成都商圈客流竞对暂无
  expect(r.eval.flow).toBeNull();
  expect(r.eval.rentMonthly).toBe(r.eval.areaSqm * 120);
  expect(r.eval.nearestOwnKm).toBeNull(); // 成都还没有自家店
  expect(r.eval.risks.join('')).toMatch(/暂无/);
  expect(r.eval.advice).toMatch(/太古里/);
  // 广州商圈有客流竞对基数：海珠客村 flow 6.4 万 / comp 92
  ev(g, `startCityResearch('广州'); gDay += 5;`);
  const gz = J(`evaluateCitySite('广州', '海珠客村', '粉面')`);
  expect(gz.eval.flow).toBe(64000);
  expect(gz.eval.comp).toBe(92);
  expect(gz.eval.partial).toBe(false);
  // 定首店位置 → 立项第一家落在该商圈
  expect(J(`setCityPreferredArea('成都', '太古里')`).ok).toBe(true);
  ev(g, `globalThis.__p = createPlan('成都', 3);`);
  expect(ev(g, '__p.firstArea')).toBe('太古里');
  expect(J(`planAreas(__p)`)[0]).toBe('太古里');
  expect(new Set(J(`planAreas(__p)`)).size).toBe(3);
});

test('扩张节奏：加速单店 +15% 且建设/招聘快 25%，暂停不立项且冻住在跑计划', () => {
  ev(g, 'GAME_CASH = 5000000');
  const steadyDays = ev(g, `(() => { const p = createPlan('深圳', 2); const d = p.stages.map(s => s.effDays); p.status = 'cancelled'; return d; })()`);
  expect(J(`setCityPace('深圳', 'fast')`).ok).toBe(true);
  ev(g, `globalThis.__p = createPlan('深圳', 2);`);
  expect(ev(g, '__p.perStore')).toBe(133400); // 116000 × 1.15
  expect(ev(g, '__p.cost')).toBe(266800);
  const fastDays = ev(g, '__p.stages.map(s => s.effDays)');
  // dyn 两站（选址与建设 idx2 / 招聘与培训 idx5）变快，其余不变
  expect(fastDays[2]).toBeLessThan(steadyDays[2]);
  expect(fastDays[5]).toBeLessThan(steadyDays[5]);
  expect(fastDays[1]).toBe(steadyDays[1]);
  // 预算审核真扣加速后的总价
  ev(g, 'approvePlanStage(__p); advancePlan(__p, 100);');
  const cashBefore = ev(g, 'GAME_CASH');
  ev(g, 'approvePlanStage(__p)');
  expect(ev(g, 'GAME_CASH')).toBe(cashBefore - 266800);
  // 暂停：不立新计划，在跑计划不推进、审批也被拦
  expect(J(`setCityPace('深圳', 'paused')`).ok).toBe(true);
  expect(ev(g, `createPlan('深圳', 1)`)).toBeNull();
  const curBefore = ev(g, '__p.cur');
  const remainBefore = ev(g, '__p.stages[__p.cur].remain');
  expect(ev(g, 'advancePlan(__p, 10)')).toBe(false);
  expect(ev(g, '__p.cur')).toBe(curBefore);
  expect(ev(g, '__p.stages[__p.cur].remain')).toBe(remainBefore);
  // 改回稳扎继续推进
  ev(g, `setCityPace('深圳', 'steady'); advancePlan(__p, 100);`);
  expect(ev(g, '__p.status')).toBe('done');
});

test('整城撤出（深圳）：违约金+安置-回收真账，门店/计数/口碑/节奏一起变', () => {
  ev(g, `
    GAME_CASH = 1000000;
    GAME.state.stores.list = [
      { id: 11, name: '行无疆·深圳1店', city: '深圳', zone: '海岸城', kind: '快餐', area: 200, staff: 12, rating: 4.3, health: 88, lat: 22.52, lng: 114.0 },
      { id: 12, name: '行无疆·深圳2店', city: '深圳', zone: '福田中心', kind: '粉面', area: 100, staff: 10, rating: 4.1, health: 85, lat: 22.54, lng: 114.05 },
      { id: 13, name: '行无疆·广州1店', city: '广州', zone: '天河', kind: '快餐', area: 210, staff: 14, rating: 4.5, health: 90, lat: 23.13, lng: 113.33 },
    ];
    GAME.state.stores.total = 68; GAME.state.stores.gz = 8;
    GAME.mut.stores.rebuildByCity();
    GAME.state.customers = { mix: { 11: {}, 13: {} }, rep: { 11: { office: 70 }, 13: { office: 80, family: 60 } } };
  `);
  const pv = J(`cityExitPreview('深圳')`);
  expect(pv.ok).toBe(true);
  expect(pv.storeCount).toBe(2);
  expect(pv.staff).toBe(22);
  expect(pv.penalty).toBe((200 + 100) * 120 * 2);       // 月租 × 2 个月
  expect(pv.severance).toBe(22 * 4800);                  // 安置 ¥4,800/人
  expect(pv.recovery).toBe(2 * 9000);                    // 12000 × 0.75（店龄默认 1 年）
  expect(pv.netCost).toBe(pv.penalty + pv.severance - pv.recovery);
  const r = J(`exitCity('深圳')`);
  expect(r.ok).toBe(true);
  expect(ev(g, 'GAME_CASH')).toBe(1000000 - pv.netCost);
  expect(ev(g, 'GAME_STORES')).toBe(66);
  expect(ev(g, `GAME.sel.ourStoreCountByCity('深圳')`)).toBe(0);
  expect(ev(g, 'GAME.state.stores.list.length')).toBe(1);
  expect(ev(g, `cityPace('深圳')`)).toBe('paused');
  expect(r.exit.transferred + r.exit.released).toBe(22);
  // 品牌影响：留下的广州店口碑 -3、评分 -0.1；撤走的店口碑记录随店走
  expect(ev(g, 'GAME.state.customers.rep[13].office')).toBe(77);
  expect(ev(g, 'GAME.state.customers.rep[11]')).toBeUndefined();
  expect(ev(g, 'GAME.state.stores.list[0].rating')).toBe(4.4);
  // 撤完再撤被拦；想重进先重新调研（旧报告作废）
  expect(J(`exitCity('深圳')`).ok).toBe(false);
  ev(g, `setCityPace('深圳', 'steady')`);
  expect(J(`evaluateCitySite('深圳', '海岸城', '快餐')`).ok).toBe(false);
});

test('整城撤出（广州）：聚合店一起算；现金不够 / 有计划在跑时零副作用', () => {
  ev(g, `
    GAME_CASH = 5000000;
    GAME.state.stores.list = [
      { id: 21, name: '行无疆·广州1店', city: '广州', zone: '天河', kind: '快餐', area: 210, staff: 14, rating: 4.5, health: 90, lat: 23.13, lng: 113.33 },
      { id: 22, name: '行无疆·广州2店', city: '广州', zone: '番禺', kind: '茶饮', area: 60, staff: 8, rating: 4.2, health: 86, lat: 22.99, lng: 113.27 },
    ];
    GAME.state.stores.total = 68; GAME.state.stores.gz = 8;
  `);
  const pv = J(`cityExitPreview('广州')`);
  expect(pv.storeCount).toBe(8);       // 2 明细 + 6 聚合
  expect(pv.aggCount).toBe(6);
  expect(pv.staff).toBe(14 + 8 + 6 * 12);
  // 有计划在跑：拦下
  ev(g, `globalThis.__p = createPlan('广州', 1);`);
  expect(J(`cityExitPreview('广州')`).ok).toBe(false);
  expect(J(`exitCity('广州')`).ok).toBe(false);
  ev(g, '__p.status = "cancelled"');
  // 现金不够：拦下且不扣钱
  ev(g, 'GAME_CASH = 1000');
  const r1 = J(`exitCity('广州')`);
  expect(r1.ok).toBe(false);
  expect(ev(g, 'GAME_CASH')).toBe(1000);
  expect(ev(g, 'GAME_GZ_STORES')).toBe(8);
  // 钱够：真撤，gz 与 total 一起减
  ev(g, 'GAME_CASH = 5000000');
  const r2 = J(`exitCity('广州')`);
  expect(r2.ok).toBe(true);
  expect(ev(g, 'GAME_GZ_STORES')).toBe(0);
  expect(ev(g, 'GAME_STORES')).toBe(60);
  expect(ev(g, 'GAME_CASH')).toBe(5000000 - pv.netCost);
});

test('存档：状态挂 stores.cityEntry 随整体克隆走；旧档无此键懒种子不丢档', () => {
  ev(g, `GAME_CASH = 500000; startCityResearch('成都'); setCityPace('杭州', 'fast');`);
  const saved = J(`GAME.state.stores`);
  expect(saved.cityEntry.cities['成都'].research.cost).toBe(25000);
  expect(saved.cityEntry.cities['杭州'].pace).toBe('fast');
  // 模拟读档 stores 整体覆盖（含新键）后状态还在
  const g2 = createGame(); ev(g2, 'seedTalent()'); loadExtra(g2, 'citystats.js');
  g2.__saved = saved;
  ev(g2, 'Object.keys(__saved).forEach(k => { GAME.state.stores[k] = JSON.parse(JSON.stringify(__saved[k])); });');
  expect(ev(g2, `cityPace('杭州')`)).toBe('fast');
  expect(ev(g2, `cityResearchStatus('成都').state`)).toBe('running');
  // 旧档：stores 没有 cityEntry，访问即补齐默认稳扎
  const g3 = createGame(); ev(g3, 'seedTalent()');
  expect(ev(g3, 'GAME.state.stores.cityEntry')).toBeUndefined();
  expect(ev(g3, `cityPace('成都')`)).toBe('steady');
  expect(ev(g3, 'typeof GAME.state.stores.cityEntry')).toBe('object');
});

test('界面卡片：六城行、调研/节奏/撤出按钮齐全，文案无架构术语与清单副标题', () => {
  ev(g, 'GAME_CASH = 500000');
  const html = ev(g, 'renderCityEntryCard()');
  for (const city of ['广州', '深圳', '上海', '北京', '杭州', '成都']) expect(html).toContain(city);
  expect(html).toContain('派调研队');
  expect(html).toContain('首店开在哪儿');
  expect(html).toContain('撤出');
  for (const bad of ['架构', '状态机', '决策引擎', '规则引擎', 'GOAP', 'Utility AI', 'LLM', '模型口径', '内部模型', '指挥中心', '工作台', '三层']) {
    expect(html).not.toContain(bad);
  }
  const rep = ev(g, `renderCityResearchReport('上海')`);
  expect(rep).toContain('还没派过调研队');
});
