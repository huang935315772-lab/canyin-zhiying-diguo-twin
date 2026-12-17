/* twin v2.56 · 遗留收尾：
 * 1) 海外店进经营汇总视图：经营总览（databoard）单独列海外板块
 *    （在营家数、逐日净额、累计盈亏），只读现算，不与国内门店数/
 *    营收双计；没开过海外店整块不显示、开局零变化；关店留档与
 *    重新筹备后旧账仍收在累计里。
 * 2) 风险地图字段对齐：食安星级真路径 kitchen.v248.stars[店id].stars、
 *    口碑真路径 customers.rep[店id][客层]，消费方适配
 *    dbRiskReadings() 只读窥视读到真数据（不触发各域懒种子落键），
 *    读不到如实 null 标暂无；riskmgmt.js 本身未改，修正补丁说明
 *    见 databoard.js 文件末尾接线说明第 4 条。
 * 加载方式同 v255（createGame + vm 直载）。 */
import { test, expect } from 'vitest';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createGame, ev } from './harness.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const load = (g, f) => runInContext(fs.readFileSync(path.join(SB, f), 'utf8'), g, { filename: f });
const J = (g, code) => JSON.parse(ev(g, `JSON.stringify(${code})`));
const cash = g => ev(g, 'GAME.state.money.cash');
const money = n => (n < 0 ? '-¥' : '¥') + Math.abs(Math.round(n)).toLocaleString('en-US');

function newGame() {
  const g = createGame(); // 开局第 214 天
  load(g, 'databoard.js');
  load(g, 'overseas.js');
  load(g, 'riskmgmt.js');
  return g;
}
function domesticStores(g) {
  ev(g, `GAME.state.money.cash = 10000000;
    GAME.state.stores.list = Array.from({ length: 8 }, (_, i) => ({
      id: i + 1, name: '行无疆·店' + (i + 1), city: '广州', kind: '粉面',
      health: 80, revenue: 6000, profit: 600, rating: 4.5, seats: 50, staff: 12 }));
    GAME.state.stores.total = 8;`);
}
const setDay = (g, d) => ev(g, `GAME.state.time.day = ${d}; overseasV255Tick(${d});`);
/* 调研 + 四步筹备 + 开业（同 v255-overseas 的走法）：第 359 天开业。 */
function opened(g, id = 'singapore') {
  expect(J(g, `GAME.mut.overseas.startResearch('${id}')`).ok).toBe(true);
  setDay(g, 244);
  expect(J(g, `GAME.mut.overseas.startPrep('${id}')`).ok).toBe(true);
  setDay(g, 264); expect(J(g, 'GAME.mut.overseas.startNextStage()').ok).toBe(true);
  setDay(g, 289); expect(J(g, 'GAME.mut.overseas.startNextStage()').ok).toBe(true);
  setDay(g, 329); expect(J(g, 'GAME.mut.overseas.startNextStage()').ok).toBe(true);
  setDay(g, 359);
  expect(J(g, 'overseasOverview()').prep.status).toBe('ready');
  expect(J(g, 'GAME.mut.overseas.openStore()').ok).toBe(true);
}

test('开局零变化：没开海外店不显示海外板块，读数读不到如实暂无、不落键', () => {
  const g = newGame();
  const cash0 = cash(g);
  const sum = J(g, 'GAME.sel.dbOverseasSummary()');
  expect(sum.hasStore).toBe(false);
  expect(sum.operatingCount).toBe(0);
  expect(sum.totals).toBeNull();
  expect(sum.lastDayNetCny).toBeNull();
  const html = ev(g, 'dbBoardHTML()');
  expect(html).toContain('经营总览');
  expect(html).not.toContain('海外门店');
  // 开局 customers/kitchen 还没种子：口碑/供应商/对手读不到标暂无，
  // 食安星还没公示、退回门店档案里的健康分并如实标明，不编数
  const rd = J(g, 'GAME.sel.dbRiskReadings()');
  expect(rd.foodSafety.source).toBe('health');
  expect(rd.foodSafety.avg).toBe(80);
  expect(rd.reputation).toBeNull();
  expect(rd.suppliers).toBeNull();
  expect(rd.rivals).toBeNull();
  expect(ev(g, 'GAME.state.databoard')).toBeUndefined();
  expect(ev(g, 'GAME.state.overseas')).toBeUndefined();
  expect(ev(g, 'GAME.state.riskmgmt')).toBeUndefined();
  expect(ev(g, 'GAME.state.kitchen')).toBeNull(); // 窥视不触发懒种子
  expect(ev(g, 'GAME.state.customers')).toBeNull();
  expect(cash(g)).toBe(cash0);
});

test('海外板块：开业逐日结算后单独列净额与累计，不与国内门店双计', () => {
  const g = newGame();
  domesticStores(g);
  // 只调研/筹备、还没开业时也不显示（没开海外店零变化）
  expect(J(g, `GAME.mut.overseas.startResearch('singapore')`).ok).toBe(true);
  expect(J(g, 'dbOverseasSummary()').hasStore).toBe(false);
  expect(ev(g, 'dbBoardHTML()')).not.toContain('海外门店');
  setDay(g, 244);
  expect(J(g, `GAME.mut.overseas.startPrep('singapore')`).ok).toBe(true);
  setDay(g, 264); J(g, 'GAME.mut.overseas.startNextStage()');
  setDay(g, 289); J(g, 'GAME.mut.overseas.startNextStage()');
  setDay(g, 329); J(g, 'GAME.mut.overseas.startNextStage()');
  setDay(g, 359);
  expect(J(g, 'dbOverseasSummary()').hasStore).toBe(false); // 待择日开业还不算开店
  expect(J(g, 'GAME.mut.overseas.openStore()').ok).toBe(true);
  // 刚开业还没结算：板块出现，逐日净额如实暂无
  let sum = J(g, 'dbOverseasSummary()');
  expect(sum.hasStore).toBe(true);
  expect(sum.operatingCount).toBe(1);
  expect(sum.store.marketName).toBe('新加坡');
  expect(sum.lastDayNetCny).toBeNull();
  expect(ev(g, 'dbBoardHTML()')).toContain('还没有结算过的日子');
  // 结算 3 天 + 暂停 1 天（租金照付）
  setDay(g, 362);
  expect(J(g, 'GAME.mut.overseas.pauseStore()').ok).toBe(true);
  setDay(g, 363);
  const ov = J(g, 'overseasOverview()');
  sum = J(g, 'dbOverseasSummary()');
  expect(sum.operatingCount).toBe(1);
  expect(sum.store.status).toBe('paused');
  expect(sum.recent.length).toBe(4);
  expect(sum.recent[3].kind).toBe('paused');
  expect(sum.recent[3].netCny).toBeLessThan(0); // 暂停日只有租金
  expect(sum.lastSettledDay).toBe(363);
  expect(sum.lastDayNetCny).toBe(ov.store.ledger[ov.store.ledger.length - 1].netCny);
  expect(sum.last7NetCny).toBe(sum.recent.reduce((n, e) => n + e.netCny, 0));
  expect(sum.totals.days).toBe(ov.store.totals.days);
  expect(sum.totals.netCny).toBe(ov.store.totals.netCny);
  expect(sum.totals.revenueCny).toBe(ov.store.totals.revenueCny);
  expect(sum.totals.cashDeltaCny).toBe(ov.store.totals.cashDeltaCny);
  expect(sum.debtCny).toBe(ov.store.debtCny);
  const html = ev(g, 'dbBoardHTML()');
  expect(html).toContain('海外门店');
  expect(html).toContain('海外在营门店');
  expect(html).toContain('不算进上面的全国门店总数和有档案门店营收');
  expect(html).toContain('只按人民币净额进出公司现金');
  expect(html).toContain('开业以来累计（结算 4 天）');
  expect(html).toContain(money(sum.totals.netCny));
  // 国内汇总不被海外污染：门店总数与各店营收照旧
  expect(J(g, `dbMetricRead('storeCount')`).value).toBe(8);
  expect(J(g, `dbMetricRead('revToday')`).value).toBe(8 * 6000);
  expect(ev(g, 'GAME.state.stores.list.length')).toBe(8);
  expect(ev(g, 'GAME.state.databoard')).toBeUndefined(); // 只读现算不落键
});

test('关店与重新筹备：旧账收在累计里，在营家数归零', () => {
  const g = newGame();
  domesticStores(g);
  opened(g);
  setDay(g, 362); // 结算 3 天
  const before = J(g, 'dbOverseasSummary()');
  expect(before.totals.days).toBe(3);
  expect(J(g, 'GAME.mut.overseas.closeStore()').ok).toBe(true);
  let sum = J(g, 'dbOverseasSummary()');
  expect(sum.hasStore).toBe(true);
  expect(sum.operatingCount).toBe(0);
  expect(sum.closedCount).toBe(1);
  expect(sum.totals.netCny).toBe(before.totals.netCny); // 关店费用不进逐日累计
  expect(ev(g, 'dbBoardHTML()')).toContain('已经关了，账留档在下面');
  // 重新筹备一家：关掉的店进留档，累计不丢、不重算
  expect(J(g, `GAME.mut.overseas.startPrep('singapore')`).ok).toBe(true);
  expect(ev(g, 'GAME.state.overseas.store')).toBeNull();
  expect(ev(g, 'GAME.state.overseas.storeHistory.length')).toBe(1);
  sum = J(g, 'dbOverseasSummary()');
  expect(sum.hasStore).toBe(true);
  expect(sum.operatingCount).toBe(0);
  expect(sum.closedCount).toBe(1);
  expect(sum.totals.days).toBe(3);
  expect(sum.totals.netCny).toBe(before.totals.netCny);
  expect(sum.recent.length).toBe(0); // 当前没有在营店，逐日列表如实为空
  expect(sum.lastDayNetCny).toBeNull();
  expect(ev(g, 'dbBoardHTML()')).toContain('关掉的海外店 1 家，账也收在累计里');
});

test('风险读数对齐真实字段：食安星级与口碑读到真数据', () => {
  const g = newGame();
  domesticStores(g); // 门店健康全是 80、评分 4.5，与星级故意不同
  ev(g, `GAME.state.kitchen = {
      suppliers: [ { id: 'sup1', rel: 70 }, { id: 'sup2', rel: 50 } ],
      v248: { stars: { 1: { storeId: 1, stars: 4 }, 2: { storeId: 2, stars: 2 },
                       3: { storeId: 3, stars: 5 } } } };
    GAME.state.customers = { rep: {
      1: { office: 80, student: 60, family: 70, tourist: 90 },
      2: { office: 50, student: 50, family: 50, tourist: 50 } },
      mix: {}, complaints: [] };
    GAME.state.rivals = { brands: [{ id: 'r1' }, { id: 'r2' }],
      stores: [{ id: 'rs1' }, { id: 'rs2' }, { id: 'rs3' }] };`);
  const rd = J(g, 'dbRiskReadings()');
  // 食安读的是公示星级（4/2/5），不是门店健康 80
  expect(rd.foodSafety.source).toBe('stars');
  expect(rd.foodSafety.scale).toBe(5);
  expect(rd.foodSafety.count).toBe(3);
  expect(rd.foodSafety.avg).toBeCloseTo(11 / 3, 10);
  expect(rd.foodSafety.min).toBe(2);
  // 口碑读 customers.rep 每店每层：8 处、2 家店
  expect(rd.reputation.source).toBe('customers.rep');
  expect(rd.reputation.count).toBe(8);
  expect(rd.reputation.storeCount).toBe(2);
  expect(rd.reputation.avg).toBeCloseTo((80 + 60 + 70 + 90 + 50 * 4) / 8, 10);
  expect(rd.reputation.min).toBe(50);
  expect(rd.reputation.scale).toBe(100);
  expect(rd.suppliers).toEqual({ count: 2, avgRel: 60, minRel: 50 });
  expect(rd.rivals).toEqual({ brands: 2, stores: 3 });
  expect(ev(g, 'GAME.state.riskmgmt')).toBeUndefined(); // 只读不落键
});

test('风险读数如实降级：星还没公示退回健康并标明，口碑没种子标暂无', () => {
  const g = newGame();
  domesticStores(g);
  ev(g, `GAME.state.stores.list[0].health = 90;
    GAME.state.stores.list[1].health = 70;
    GAME.state.stores.list = GAME.state.stores.list.slice(0, 2);`);
  // kitchen/customers 仍为 null（开局样子）：健康读得到、口碑暂无
  let rd = J(g, 'dbRiskReadings()');
  expect(rd.foodSafety.source).toBe('health'); // 如实标明不是星级
  expect(rd.foodSafety.avg).toBe(80);
  expect(rd.foodSafety.min).toBe(70);
  expect(rd.foodSafety.scale).toBe(100);
  expect(rd.reputation).toBeNull();
  expect(rd.suppliers).toBeNull();
  expect(ev(g, 'GAME.state.kitchen')).toBeNull(); // 没为读数触发懒种子
  expect(ev(g, 'GAME.state.customers')).toBeNull();
  // 星级档案是空壳/坏行时不编星，仍退回健康
  ev(g, `GAME.state.kitchen = { suppliers: [], v248: { stars: { 1: { stars: '四' }, 2: {} } } };`);
  rd = J(g, 'dbRiskReadings()');
  expect(rd.foodSafety.source).toBe('health');
  expect(rd.suppliers).toBeNull();
  // 健康也没有时退回客人评分，再没有就如实 null
  ev(g, `GAME.state.stores.list.forEach(s => { delete s.health; });`);
  rd = J(g, 'dbRiskReadings()');
  expect(rd.foodSafety.source).toBe('rating');
  expect(rd.foodSafety.avg).toBeCloseTo(4.5, 10);
  ev(g, `GAME.state.stores.list = [];`);
  expect(J(g, 'dbRiskReadings()').foodSafety).toBeNull();
});

test('海外板块文案无禁词（逐条读过标题/说明/空态）', () => {
  const g = newGame();
  domesticStores(g);
  opened(g);
  setDay(g, 365);
  const html = ev(g, 'dbBoardHTML()');
  expect(html).toContain('海外门店');
  const banned = ['架构', '引擎', '模型口径', '内部模型', '指挥中心', '工作台皮肤',
    '三层架构', 'GOAP', 'Utility', 'LLM', '状态机', '决策引擎', '规则引擎',
    '算法', '权重', '系数', '模拟', '口径', '指标', '驾驶舱', '中台',
    '数字化', '数据治理', '归因', '对标', '系统', 'Agent', 'AI', 'ESG'];
  for (const w of banned) expect(html, '禁词：' + w).not.toContain(w);
});
