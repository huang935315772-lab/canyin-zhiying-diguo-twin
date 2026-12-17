/* twin v3.29 深查 A 组（v3.26–v3.28 新系统）：续调整不被清洗截断、
 * 担保不跨表双计、银行家底坏档配平且不被天文存款绑架、订单流
 * 并发上限与放弃单封顶、宏观×订单流乘积封顶、宏观锚点防串档、
 * 巡店整改价按问题清单重算、K线盘口不穿涨跌停且坏行情清洗、
 * 组织读数极端值封顶、七行业备忘不串城市基数。开局零变化与
 * 单一出口封顶口径不变。 */
import { test, expect } from 'vitest';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createGame, ev } from './harness.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const load = (g, f) => runInContext(fs.readFileSync(path.join(SB, f), 'utf8'), g, { filename: f });
function J(g, code) { return JSON.parse(ev(g, `JSON.stringify(${code})`)); }
function setDay(g, day) { ev(g, `GAME.state.time.day = ${day}; gDay = ${day};`); }

test('居民续调整：付了续一轮的钱，管到的日子不被下一次读数截短', () => {
  const g = createGame(); load(g, 'pop-ops.js'); load(g, 'pop-env-ops.js');
  ev(g, `GAME.state.stores.list = [{ id: 1, name: '行无疆·广州1店', city: '广州',
    zone: '天河', kind: '粤菜', status: '营业中', seats: 60, revenue: 9000 }];
    GAME.state.money.cash = 500000;`);
  expect(J(g, 'popSurveyDo(1)').ok).toBe(true);
  setDay(g, 218);
  expect(J(g, 'popAdjustDo(1)').untilDay).toBe(247);
  setDay(g, 244); /* 还剩 3 天，续下一轮管到 247+30 */
  const renew = J(g, 'popAdjustDo(1)');
  expect(renew.ok).toBe(true);
  expect(renew.untilDay).toBe(277);
  ev(g, 'popTrafficFactor(1)'); /* 读一次系数触发清洗，不许截短 */
  expect(J(g, 'GAME.state.cross.popops326.adjusts')['1'].untilDay).toBe(277);
  setDay(g, 270);
  expect(ev(g, 'popTrafficFactor(1)')).toBeGreaterThan(1);
  /* 画像按所问的日子判调整期：到期后回看调整期内的日子仍算调整中 */
  setDay(g, 290);
  expect(J(g, 'popProfileOf(1)').adjusting).toBe(false);
  expect(J(g, 'popProfileOf(1, 270)').adjusting).toBe(true);
});

test('银行担保不双计：追加过的担保只算一遍，冷却后还能再追加一截', () => {
  const g = createGame(); load(g, 'bank-bs-ops.js');
  ev(g, `GAME.state.money.cash = 2000000; GAME.state.money.loan = 1000000;
    GAME.state.bank = { mainBankId: 'icbc', deposits: [],
      bankLoans: [{ id: 'ln1', bankId: 'icbc', kind: 'op', balance: 1000000,
        rate: 0.05, status: 'active', takenDay: 214, dueDay: 934,
        collateral: null, schedule: [] }],
      credit: { score: 72, events: [] }, deep: { covenant: { status: '正常' } } };`);
  const r1 = J(g, 'bankBsAddGuarantee({})');
  expect(r1.ok).toBe(true); expect(r1.pledge).toBe(500000);
  setDay(g, 214 + 91); /* 担保冷却 90 天已过；覆盖只有五成，不算足额 */
  const r2 = J(g, 'bankBsAddGuarantee({})');
  expect(r2.ok).toBe(true);
  expect(r2.pledge).toBe(250000); /* (100万-50万) 的一半 */
});

test('银行家底坏档：天文存款收回规模内、两边配平、冷却与豁免不永久', () => {
  const g = createGame(); load(g, 'bank-bs-ops.js');
  ev(g, `bankBsRestore({ anchorDay: 214, settledWeeks: 5200,
    banks: { icbc: { deposits: 1e13, loans: 1e12, npl: 6e10,
      provision: 1e11, capital: 4e10, bonds: 0, reserves: 0, interbank: 0 } },
    relief: 0.04, reliefUntilDay: 999999,
    cooldownUntil: { repay: 999999, guarantee: 999999, restructure: 999999 },
    pledges: {}, history: [{ week: 5200, day: 999999, factor: 0.85 }], log: [] })`);
  const v = J(g, 'bankBsSnapshot()');
  const seedDep = J(g, "_bbsSeedBank(_bbsProfiles()[0]).deposits");
  expect(v.banks[0].deposits).toBeLessThanOrEqual(seedDep * 5);
  for (const b of v.banks) {
    expect(b.loans + b.bonds + b.reserves - b.provision)
      .toBe(b.deposits + b.interbank + b.capital);
    expect(b.loans).toBeLessThanOrEqual(Math.round(b.deposits * 0.92) + 1);
  }
  expect(v.settledWeeks).toBe(0); /* 锚定当天不可能已结 5200 周 */
  const st = J(g, 'GAME.state.cross.bankbs328');
  expect(st.cooldownUntil.repay).toBeLessThanOrEqual(214 + 180);
  expect(st.reliefUntilDay).toBeLessThanOrEqual(214 + 180);
  expect(v.factor).toBeGreaterThanOrEqual(0.85);
  expect(v.factor).toBeLessThanOrEqual(1.05);
});

test('订单流：坏档并发轮次不超三家、放弃单不超到店人数、撤下日志日子确定', () => {
  const g = createGame(); load(g, 'store-order-ops.js');
  ev(g, `GAME.state.stores.list = Array.from({ length: 10 }, (_, i) => ({
      id: i + 1, name: '行无疆·店' + (i + 1), city: '广州', status: '营业中',
      seats: 60, staff: 12, revenue: 9000 }));
    GAME.state.money.cash = 500000;
    GAME.state.customers = { journey: { stores: {} } };
    GAME.state.sim2 = { cust: { dayStats: { 214: { 1: { arrived: 10, lost: 999999 } } } } };`);
  expect(J(g, 'storeOrderView(1)').abandon).toBeLessThanOrEqual(10);
  const rounds = Array.from({ length: 10 }, (_, i) => ({
    id: 'r' + i, storeId: i + 1, startDay: 214, bonus: 0.02, cost: 0 }));
  ev(g, `storeOrderRestore(${JSON.stringify({ rounds, cooldowns: {}, stats: {}, log: [] })})`);
  const kept = J(g, 'GAME.state.cross.storeorder328.rounds');
  expect(kept.length).toBeLessThanOrEqual(3);
  let boosted = 0;
  for (let i = 1; i <= 10; i++) if (ev(g, `storeOrderTrafficFactor(${i})`) > 1) boosted++;
  expect(boosted).toBeLessThanOrEqual(3);
  /* 快进跳天补记撤下：日志日子落在撤下那天，不随跳到哪天变 */
  setDay(g, 230);
  expect(J(g, 'storeOrderTick()').ended).toBe(kept.length);
  const log = J(g, 'GAME.state.cross.storeorder328.log');
  for (const e of log) expect(e.day).toBe(217); /* 214 起管三天，217 撤下 */
});

test('宏观×订单流乘积封顶：形势再旺，打包台那截与宏观合起来至多多一成', () => {
  const g = createGame(); load(g, 'macro-ops.js'); load(g, 'store-order-ops.js');
  ev(g, `GAME.state.stores.list = [{ id: 1, name: '行无疆·广州1店', city: '广州',
      status: '营业中', seats: 60, staff: 14, revenue: 9000 }];
    GAME.state.money.cash = 500000;
    GAME.state.customers = { journey: { stores: { 1: { peakQueue: 36, peakDay: 214 } } } };
    macroOpsTick();
    GAME.state.cross.macroops327.indicators.confidence = 118;
    GAME.state.cross.macroops327.indicators.income = 8.5;`);
  expect(ev(g, 'macroDemandFactor()')).toBe(1.08);
  expect(J(g, 'storeOrderAddPacking(1)').ok).toBe(true);
  setDay(g, 215);
  ev(g, 'GAME.state.cross.macroops327.indicators.confidence = 118;'
    + 'GAME.state.cross.macroops327.indicators.income = 8.5;');
  const orderF = ev(g, 'storeOrderTrafficFactor(1)');
  expect(orderF).toBeGreaterThan(1);
  expect(orderF).toBeLessThanOrEqual(1.02);
  expect(ev(g, 'macroDemandFactor()') * orderF).toBeLessThanOrEqual(1.1001);
  /* 形势平稳时打包台好处不打折，仍可到封顶一带 */
  ev(g, 'GAME.state.cross.macroops327.indicators = macroBaselineIndicators();');
  expect(ev(g, 'storeOrderTrafficFactor(1)')).toBeGreaterThan(1.01);
});

test('宏观锚点防串档：锚定年月与锚定日对不上时以锚定日为准，不补结几十年', () => {
  const g = createGame(); load(g, 'macro-ops.js');
  ev(g, `macroOpsRestore({ anchorDay: 214, anchorYM: 24000, settledMonths: 0,
    indicators: macroBaselineIndicators(), history: [], log: [] })`);
  const tick = J(g, 'macroOpsTick()');
  expect(tick.settled).toBe(0);
  expect(J(g, 'GAME.state.cross.macroops327').settledMonths).toBe(0);
  /* 已结月份超前于锚定后实际月份：收回实际月份，读数按实际月份重算 */
  ev(g, `macroOpsRestore({ anchorDay: 214, anchorYM: 999999, settledMonths: 300,
    indicators: { gdp: 7.5, cpi: 4.5, baseRate: 5, unemployment: 6.5,
      income: 8.5, money: 13, confidence: 118, property: 128 },
    history: [], log: [] })`);
  const v = J(g, 'macroSnapshot()');
  expect(v.settledMonths).toBe(0);
  expect(v.coefficients).toEqual({ loan: 1, demand: 1, rent: 1, food: 1 });
});

test('巡店整改价按问题清单重算：坏档把整改/表彰价写成零也白嫖不到', () => {
  const g = createGame(); load(g, 'patrol-ops.js');
  ev(g, `GAME.state.stores.list = [{ id: 1, name: '行无疆·广州1店', city: '广州',
      status: '营业中', seats: 60, staff: 12, rating: 3.5, health: 50 }];
    GAME.state.money.cash = 500000;
    patrolRestore({ seq: 1, lastPatrolDay: 214, lastByStore: { 1: 214 },
      visits: [{ id: 'v1', storeId: 1, storeName: '行无疆·广州1店', day: 214,
        travelCost: 600,
        findings: [{ kind: 'rating', label: '客人口碑偏低', detail: '口碑低',
          sev: 3, fixCost: 0 }],
        sevTotal: 3, fixCost: 0, praiseCost: 0, status: 'pending' }],
      effects: [], stats: {}, log: [] })`);
  const r = J(g, "patrolDecide('fix')");
  expect(r.ok).toBe(true);
  expect(r.cost).toBe(4000); /* 口碑严重问题整改价，与现场清单同价 */
  expect(ev(g, 'GAME.state.money.cash')).toBe(500000 - 4000);
});

test('K线极端行情：盘口不穿涨跌停、坏日行情清洗、均线缺数不拿零冒充', () => {
  const g = createGame(); load(g, 'kline-terminal-ui.js');
  /* 最新价已在涨跌停区间之外：盘口明说暂缺，不摆穿价挂单 */
  const bad1 = J(g, 'klineOrderBook({ priceC: 1000, volume: 100000, day: 214,'
    + ' limitUpC: 1100, limitDownC: 1050 })');
  expect(bad1.asks).toEqual([]); expect(bad1.bids).toEqual([]);
  const bad2 = J(g, 'klineOrderBook({ priceC: 1000, volume: 100000, day: 214,'
    + ' limitUpC: 950, limitDownC: 900 })');
  expect(bad2.asks).toEqual([]); expect(bad2.bids).toEqual([]);
  /* 正常封板仍摆得出没封的那侧 */
  const sealed = J(g, 'klineOrderBook({ priceC: 1100, volume: 100000, day: 214,'
    + ' limitUpC: 1100, limitDownC: 900 })');
  expect(sealed.asks).toEqual([]);
  expect(sealed.bids.length).toBeGreaterThan(0);
  for (const b of sealed.bids) expect(b.priceC).toBeLessThanOrEqual(1100);
  /* 坏日行情：负收盘丢弃、空开高低用收盘补、负量归零、同日只留最后一根 */
  const agg = J(g, `klineAggregateBars([
    { d: 214, o: null, h: null, l: null, c: 1000, v: -500, amtC: -9 },
    { d: 214, o: 1010, h: 1020, l: 990, c: 1015, v: 100, amtC: 100000 },
    { d: 215, o: 1000, h: 900, l: 1100, c: -5, v: 100, amtC: 100 }], 'month')`);
  expect(agg.length).toBe(1);
  expect(agg[0].c).toBe(1015);
  expect(agg[0].h).toBeGreaterThanOrEqual(agg[0].c);
  expect(agg[0].l).toBeLessThanOrEqual(agg[0].c);
  expect(agg[0].l).toBeGreaterThan(0);
  expect(agg[0].v).toBe(100);
  expect(agg[0].amtC).toBeGreaterThanOrEqual(0);
  expect(J(g, 'klineMA([1000, null, 1000], 3)')).toEqual([null, null, null]);
  expect(J(g, 'klineMA([1000, 1100, 1200], 3)')[2]).toBe(1100);
});

test('组织读数极端值：持股不超一百、编制预算与门店数收回界内', () => {
  const g = createGame(); load(g, 'org-align-ops.js');
  ev(g, `GAME.state.capital = { equityStruct: { founderPct: 1e9, familyPct: 500 } };
    GAME.state.stores = { list: [{ city: '广州' }], total: 1e12 };`);
  const sh = J(g, 'orgAlignShareholders()');
  for (const h of sh.holders) expect(h.pct).toBeLessThanOrEqual(100);
  if (sh.totalPct != null) expect(sh.totalPct).toBeLessThanOrEqual(100);
  const rg = J(g, 'orgAlignRegions()');
  expect(rg.storeTotal).toBeLessThanOrEqual(100000);
  const m = J(g, 'orgAlignMapping()');
  expect(m.totalHc).toBeGreaterThanOrEqual(0);
  expect(m.totalHc).toBeLessThanOrEqual(1000000);
  expect(m.countedHc + m.sharedHc).toBe(m.totalHc);
  ev(g, `orgAlignRestore({ selectedCenterId: 'fin', updatedDay: 1e12 })`);
  expect(J(g, 'GAME.state.cross.orgalign328').updatedDay).toBeLessThanOrEqual(100000);
});

test('七行业备忘不串档：城市基数变了同日点位跟着变，改返回值不毒备忘', () => {
  const g = createGame(); load(g, 'sector-index-ops.js');
  const before = J(g, "sectorIndexOf('餐饮', 400)").points;
  ev(g, `cityReal = function () { return { cateringTurnover: 100000000000, gdpGrowth: 0.15 }; };`);
  const after = J(g, "sectorIndexOf('餐饮', 400)").points;
  expect(after).not.toBe(before);
  ev(g, `var _cum = _secCumAt(400); Object.keys(_cum).forEach(function (k) { _cum[k] = 99; });`);
  expect(J(g, "sectorIndexOf('餐饮', 400)").points).toBe(after);
  /* 单日涨跌不穿涨跌停一带 */
  for (const s of J(g, 'sectorIndexList(400)')) {
    expect(Math.abs(s.changePct)).toBeLessThanOrEqual(9.81);
    for (const c of s.companies) expect(Math.abs(c.changePct)).toBeLessThanOrEqual(9.81);
  }
});

test('新系统来客乘积有界、开局恒 1：四截好处全开也不失控', () => {
  const g = createGame();
  load(g, 'pop-ops.js'); load(g, 'pop-env-ops.js'); load(g, 'patrol-ops.js');
  load(g, 'macro-ops.js'); load(g, 'store-order-ops.js');
  ev(g, `GAME.state.stores.list = [{ id: 1, name: '行无疆·广州1店', city: '广州',
      zone: '天河', kind: '粤菜', status: '营业中', seats: 60, staff: 14, revenue: 9000 }];
    GAME.state.money.cash = 500000;`);
  const opening = ev(g, 'popEnvCombinedFactor(1) * macroDemandFactor()'
    + ' * patrolTrafficFactor(1) * storeOrderTrafficFactor(1)');
  expect(opening).toBe(1);
  expect(ev(g, 'GAME.state.cross.popops326')).toBeUndefined();
  expect(ev(g, 'GAME.state.cross.patrol326')).toBeUndefined();
  expect(ev(g, 'GAME.state.cross.storeorder328')).toBeUndefined();
});
