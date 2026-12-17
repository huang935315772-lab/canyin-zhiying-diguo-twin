/* twin v3.27 A组 · 宏观形势（macro-ops.js）：
 * 经济增速/物价/基准利率/失业率/居民收入/市面资金/消费
 * 信心/楼市景气八个读数月频公布，跟着生意周期走五段
 * （复苏/扩张/过热/紧缩/平稳）；只产出四个传导系数——
 * 基准利率→贷款成本、信心+收入→餐饮需求、楼市→租金、
 * 物价→食材成本，各自单一出口封顶 0.92–1.08，开局恒 1
 * 零变化；只认游戏日历年月、逐月走与快进跳月结果一致；
 * 确定性演算不掷骰子，坏档清洗、原型键防护、旧档兼容。 */
import { test, expect } from 'vitest';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createGame, ev } from './harness.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const load = (g, f) => runInContext(fs.readFileSync(path.join(SB, f), 'utf8'), g, { filename: f });
function J(g, code) { return JSON.parse(ev(g, `JSON.stringify(${code})`)); }
function fresh() {
  const g = createGame();
  load(g, 'macro-ops.js');
  return g;
}
/* 锚定月（2026 年 12 月）之后第 k 个月 1 日的游戏天 */
function monthStartDay(k) {
  const ms = Date.UTC(2026, 11 + k, 1) - Date.UTC(2026, 11, 3);
  return 214 + Math.round(ms / 86400000);
}
function gotoMonth(g, k) { ev(g, `gDay = ${monthStartDay(k)};`); }
const coeffs = g => J(g, 'macroCoefficients()');

test('开局零变化：快照与系数只看不落键恒 1，第一次打开卡片落锚仍恒 1', () => {
  const g = fresh();
  const cash0 = ev(g, 'GAME.state.money.cash');
  const v = J(g, 'macroSnapshot()');
  expect(v.engaged).toBe(false);
  expect(v.phase).toBe('steady');
  expect(v.phaseName).toBe('平稳期');
  expect(v.indicators).toEqual({ gdp: 5, cpi: 1.5, baseRate: 3.1, unemployment: 5.1,
    income: 5.5, money: 8, confidence: 100, property: 100 });
  expect(v.coefficients).toEqual({ loan: 1, demand: 1, rent: 1, food: 1 });
  expect(coeffs(g)).toEqual({ loan: 1, demand: 1, rent: 1, food: 1 });
  expect(ev(g, 'macroLoanCostFactor()')).toBe(1);
  expect(ev(g, 'macroDemandFactor()')).toBe(1);
  expect(ev(g, 'macroRentFactor()')).toBe(1);
  expect(ev(g, 'macroFoodCostFactor()')).toBe(1);
  expect(J(g, 'macroOpsKpis()').length).toBe(4);
  expect(ev(g, 'GAME.state.cross.macroops327')).toBeUndefined(); // 只看不落键
  const html = ev(g, 'macroCardHTML()');
  expect(html).toContain('宏观形势');
  expect(html).toContain('平稳期');
  expect(coeffs(g)).toEqual({ loan: 1, demand: 1, rent: 1, food: 1 }); // 落锚当月不跳账
  expect(ev(g, 'GAME.state.money.cash')).toBe(cash0);
  expect(J(g, 'macroOpsTick()')).toEqual({ settled: 0, phaseChanged: false, phase: 'steady' });
});

test('纯演算确定性：同种子同轨迹，96 个月五段全走过，读数始终在合理界内', () => {
  const g = fresh();
  const run = seed => J(g, `(() => { let ind = macroBaselineIndicators(); const phases = [];
    for (let m = 1; m <= 96; m++) { ind = macroStepMonth(ind, m, ${seed});
      phases.push(macroPhaseOf(ind)); } return { ind, phases }; })()`);
  const a = run(2026 * 12 + 11), b = run(2026 * 12 + 11);
  expect(a).toEqual(b); // 不掷骰子，同一存档每次打开同一副形势
  for (const ph of ['recovery', 'expansion', 'overheating', 'tightening', 'steady']) {
    expect(a.phases).toContain(ph);
  }
  const bounds = { gdp: [2.5, 7.5], cpi: [-0.5, 4.5], baseRate: [1.8, 5],
    unemployment: [4.2, 6.5], income: [2.5, 8.5], money: [4, 13],
    confidence: [82, 118], property: [78, 128] };
  const traj = J(g, `(() => { let ind = macroBaselineIndicators(); const out = [];
    for (let m = 1; m <= 96; m++) { ind = macroStepMonth(ind, m, 7); out.push(ind); } return out; })()`);
  for (const ind of traj) {
    for (const k of Object.keys(bounds)) {
      expect(ind[k]).toBeGreaterThanOrEqual(bounds[k][0]);
      expect(ind[k]).toBeLessThanOrEqual(bounds[k][1]);
    }
    const c = J(g, `macroCoefficientsOf(${JSON.stringify(ind)})`);
    for (const k of ['loan', 'demand', 'rent', 'food']) {
      expect(c[k]).toBeGreaterThanOrEqual(0.92);
      expect(c[k]).toBeLessThanOrEqual(1.08);
    }
  }
  // 坏输入不炸：空读数按平常水平，系数恒 1
  expect(J(g, 'macroCoefficientsOf(null)')).toEqual({ loan: 1, demand: 1, rent: 1, food: 1 });
  expect(ev(g, "macroPhaseOf({ gdp: '坏', cpi: NaN })")).toBe('steady');
});

test('传导链方向与封顶：利率→贷款、信心收入→来客、楼市→租金、物价→食材', () => {
  const g = fresh();
  const base = J(g, 'macroBaselineIndicators()');
  const up = J(g, `macroCoefficientsOf({ ...${JSON.stringify(base)},
    baseRate: 4.1, confidence: 110, income: 7.5, property: 115, cpi: 3.5 })`);
  expect(up.loan).toBeCloseTo(1.06, 4);   // 基准利率高 1 个百分点，新贷款利息约贵 6%
  expect(up.demand).toBeCloseTo(1.064, 4); // 信心 +10、收入增速 +2，来客约多 6.4%
  expect(up.rent).toBeCloseTo(1.0525, 4);  // 楼市景气 +15，新签租金约涨 5.25%
  expect(up.food).toBeCloseTo(1.05, 4);    // 物价涨幅高 2 个百分点，食材约涨 5%
  const down = J(g, `macroCoefficientsOf({ ...${JSON.stringify(base)},
    baseRate: 2.1, confidence: 90, income: 3.5, property: 85, cpi: -0.5 })`);
  expect(down.loan).toBeLessThan(1);
  expect(down.demand).toBeLessThan(1);
  expect(down.rent).toBeLessThan(1);
  expect(down.food).toBeLessThan(1);
  // 天文读数也冲不破封顶
  const extreme = J(g, `macroCoefficientsOf({ gdp: 99, cpi: 99, baseRate: 99,
    unemployment: -9, income: 99, money: 99, confidence: 999, property: 999 })`);
  // 食材系数另受物价合理界（最高 4.5%）限制，实际到顶 1.075，不越封顶
  expect(extreme).toEqual({ loan: 1.08, demand: 1.08, rent: 1.08, food: 1.075 });
  const extremeLow = J(g, `macroCoefficientsOf({ gdp: -9, cpi: -9, baseRate: -9,
    unemployment: 99, income: -9, money: -9, confidence: -99, property: -99 })`);
  expect(extremeLow).toEqual({ loan: 0.922, demand: 0.92, rent: 0.923, food: 0.95 });
  expect(ev(g, '_macroClampFactor(NaN)')).toBe(1);
  // 一条链只认自己的读数：只动利率，来客/租金/食材系数不动（防交叉双计）
  const onlyRate = J(g, `macroCoefficientsOf({ ...${JSON.stringify(base)}, baseRate: 4.1 })`);
  expect(onlyRate.demand).toBe(1);
  expect(onlyRate.rent).toBe(1);
  expect(onlyRate.food).toBe(1);
});

test('月频公布与速度不变性：逐月走与一次跳十二个月读数一致，重复调不重复公布', () => {
  const slow = fresh(), fast = fresh();
  J(slow, 'macroOpsTick()'); J(fast, 'macroOpsTick()'); // 同一天落锚
  for (let k = 1; k <= 12; k++) {
    gotoMonth(slow, k);
    expect(J(slow, 'macroOpsTick()').settled).toBe(1);
    expect(J(slow, 'macroOpsTick()').settled).toBe(0); // 同月重复调不重复公布
  }
  gotoMonth(fast, 12);
  expect(J(fast, 'macroOpsTick()').settled).toBe(12); // 快进一次补齐十二轮
  const sv = J(slow, 'macroSnapshot()'), fv = J(fast, 'macroSnapshot()');
  expect(fv.indicators).toEqual(sv.indicators);
  expect(fv.coefficients).toEqual(sv.coefficients);
  expect(fv.phase).toBe(sv.phase);
  expect(fv.settledMonths).toBe(12);
  // 月内日子怎么走读数都不动（不每帧算）
  const before = J(fast, 'macroSnapshot()').indicators;
  ev(fast, 'gDay += 15;');
  expect(J(fast, 'macroOpsTick()').settled).toBe(0);
  expect(J(fast, 'macroSnapshot()').indicators).toEqual(before);
  // 一年后景气走高：来客与贷款系数都离开 1，方向与读数一致
  expect(sv.indicators.gdp).toBeGreaterThan(5.5);
  expect(sv.coefficients.demand).toBeGreaterThan(1.02);
  expect(ev(fast, 'macroDemandFactor()')).toBe(sv.coefficients.demand);
});

test('政策反应与周期转段：过热加息、转冷降息放资金，转段提醒只记一次', () => {
  const g = fresh();
  const at = m => J(g, `(() => { let ind = macroBaselineIndicators();
    for (let i = 1; i <= ${m}; i++) ind = macroStepMonth(ind, i, ${2026 * 12 + 11});
    return { ind, phase: macroPhaseOf(ind) }; })()`);
  const hot = at(18), cold = at(42);
  expect(hot.phase).toBe('overheating');
  expect(hot.ind.cpi).toBeGreaterThan(2.2);
  expect(hot.ind.baseRate).toBeGreaterThan(3.4); // 物价过热，基准利率往上走
  expect(cold.phase).toBe('tightening');
  expect(cold.ind.baseRate).toBeLessThan(2.8);   // 失业走高，降息
  expect(cold.ind.money).toBeGreaterThan(at(30).ind.money); // 转冷后资金放宽
  expect(cold.ind.confidence).toBeLessThan(95);
  // 状态机转段进日志：跳到过热期，日志有转段提醒且不重复记
  J(g, 'macroOpsTick()');
  gotoMonth(g, 18);
  const r = J(g, 'macroOpsTick()');
  expect(r.settled).toBe(18);
  expect(r.phase).toBe('overheating');
  const log1 = J(g, 'macroSnapshot()').log;
  expect(log1.some(x => x.text.includes('过热期'))).toBe(true);
  J(g, 'macroOpsTick()');
  expect(J(g, 'macroSnapshot()').log.length).toBe(log1.length);
  // 历史只留最近 36 轮
  gotoMonth(g, 60);
  J(g, 'macroOpsTick()');
  expect(ev(g, 'GAME.state.cross.macroops327.history.length')).toBe(36);
  expect(J(g, 'macroSnapshot()').history.length).toBe(12);
});

test('坏档清洗与旧档兼容：原型键/天文读数收回界内，周期按读数重算', () => {
  const g = fresh();
  ev(g, `macroOpsRestore(JSON.parse('{"v":9,"anchorDay":214,"anchorYM":${2026 * 12 + 11},' +
    '"settledMonths":1e9,"phase":"overheating",' +
    '"indicators":{"gdp":999,"cpi":999,"baseRate":999,"unemployment":-99,' +
    '"income":"坏","money":null,"confidence":9999,"property":-999},' +
    '"history":[{"ym":1,"indicators":{"gdp":999}},' +
    '{"__proto__":{"polluted":1},"indicators":{"gdp":5}}],"log":"坏"}'));`);
  const st = J(g, 'GAME.state.cross.macroops327');
  // v3.29：锚定当天不可能已结 1200 个月，超前月份收回实际月份，
  // 读数按实际月份从平常水平重算，不拿未来月份的形势跳账
  expect(st.settledMonths).toBe(0);
  expect(st.indicators.gdp).toBe(5);
  expect(st.indicators.cpi).toBe(1.5);
  expect(st.indicators.baseRate).toBe(3.1);
  expect(st.indicators.income).toBe(5.5); // 坏读数回平常水平
  expect(st.phase).toBe('steady');   // 按清洗后读数重算，不信存档写的
  expect(ev(g, '({}).polluted')).toBeUndefined();
  for (const k of ['loan', 'demand', 'rent', 'food']) {
    expect(coeffs(g)[k]).toBeLessThanOrEqual(1.08);
    expect(coeffs(g)[k]).toBeGreaterThanOrEqual(0.92);
  }
  ev(g, 'macroOpsRestore(undefined)'); // 旧档没有这一格
  expect(ev(g, 'GAME.state.cross.macroops327')).toBeUndefined();
  expect(coeffs(g)).toEqual({ loan: 1, demand: 1, rent: 1, food: 1 });
  expect(J(g, 'macroSnapshot()').engaged).toBe(false);
});

test('文案只写游戏世界的事：卡片摆清读数周期与餐饮影响，不出现实现说法与裸天数', () => {
  const g = fresh();
  J(g, 'macroOpsTick()');
  gotoMonth(g, 18);
  const html = ev(g, 'macroCardHTML()');
  for (const bad of ['引擎', '模型', '状态机', 'LLM', '模拟', '中台', '工作台皮肤',
    '模型口径', '系数', '传导', 'AI']) {
    expect(html).not.toContain(bad);
  }
  expect(html).not.toMatch(/第\s*\d+\s*天/);
  expect(html).toContain('宏观形势');
  expect(html).toContain('过热期');
  expect(html).toContain('经济增速');
  expect(html).toContain('基准利率');
  expect(html).toContain('消费信心指数');
  expect(html).toContain('楼市景气指数');
  expect(html).toContain('对咱们餐饮的影响');
  expect(html).toContain('已签的合同不回头改');
  expect(html).toContain('已签的租约不回头改');
  expect(html).toMatch(/下次公布 \d{4}年\d{1,2}月\d{1,2}日/);
  expect(html).toMatch(/较上月(升|降)|与上月持平/);
  const eff = J(g, 'macroOpsEffect()');
  expect(eff.phase).toBe('overheating');
  expect(eff.coefficients.loan).toBeGreaterThan(1);
  expect(eff.coefficients.food).toBeGreaterThan(1);
});
