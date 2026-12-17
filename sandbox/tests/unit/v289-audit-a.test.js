/* v2.89 全面深查 A 组回归（数值漏洞/拦截绕过/因果双计/快进一致）：
 * 答谢周 v2.86、家属日 v2.87、社区试吃日 v2.88 三版新现金出口深查，
 * 确认问题先红后绿：
 * A1 假店对象/同 id 零座位对象绕过门店表（半价、已关店假开业、不存在的店真扣钱）；
 * A2 过期未结算记录拦装修/设计（与试吃日口径不一致，文案说正办着其实已过期）；
 * A3 店庆停业口径不一致（来客增益照乘、满意度照扣、口碑照结），团餐占座系数停业照乘；
 * A4 清洗不落实弱状态减半（家属日/晚档 weak 仍全额）、satDays 预置使历史总量翻倍、
 *    试吃简单办口碑预估洗超档位；
 * A5 扣钱同步事件里重入开办同店双扣双承压；
 * 因果链（本版一条）：店员心气低（平均满意度低于 55）时答谢周/试吃日招呼不过来，
 * 来客增益只兑现一半（与家属日/晚档同一口径），满意度承压照旧，界面明说；
 * 只乘 storeOpsTrafficFactor 一处、封顶、防双计、开局零变化。
 * 加载方式同 v288：harness 建局后 vm 加载 storeops.js。 */
import { test, expect } from 'vitest';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createGame, ev, put } from './harness.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const SO_SRC = fs.readFileSync(path.join(SB, 'storeops', 'storeops.js'), 'utf8');

function newGame() {
  const g = createGame();
  runInContext(SO_SRC, g, { filename: 'storeops.js' });
  return g;
}
function seedStores(g) {
  ev(g, `GAME.state.stores.list = [
    { id: 1, name: '行无疆·上海1店', city: '上海', area: 260, seats: 80,
      health: 92, rating: 4.6, status: '营业中', cert: '齐全', revenue: 6200 },
    { id: 2, name: '行无疆·广州1店', city: '广州', area: 180, seats: 60,
      health: 88, rating: 4.5, status: '营业中', cert: '齐全', revenue: 5800 },
    { id: 3, name: '行无疆·北京1店', city: '北京', area: 160, seats: 50,
      health: 86, rating: 4.5, status: '营业中', cert: '齐全', revenue: 5000 },
    { id: 4, name: '行无疆·深圳1店', city: '深圳', area: 140, seats: 40,
      health: 84, rating: 4.4, status: '营业中', cert: '齐全', revenue: 4200 },
    { id: 5, name: '行无疆·杭州1店', city: '杭州', area: 140, seats: 40,
      health: 74, rating: 4.4, status: '营业中', cert: '齐全', revenue: 4100 },
  ];`);
}
function seedCrew(g, sat1) {
  const s = sat1 == null ? 72 : sat1;
  ev(g, `GAME.state.sim2.emp3 = { staff: { 1: [
    { id: 'e1', role: 'manager', satisfaction: ${s}, fatigue: 30 },
    { id: 'e2', role: 'server', satisfaction: ${s - 2}, fatigue: 40 },
  ], 2: [ { id: 'e4', role: 'server', satisfaction: 75, fatigue: 25 } ] } };`);
}
function stubImpulse(g) {
  const calls = [];
  put(g, 'custAddImpulse', (storeId, seg, delta, lag, kind) => {
    calls.push({ storeId, seg, delta, lag, kind });
  });
  return calls;
}
function richGame(sat1) {
  const g = newGame();
  seedStores(g); seedCrew(g, sat1);
  const impulse = stubImpulse(g);
  ev(g, 'GAME.mut.money.earn(1000000, "v289 A组深测注资")');
  return { g, impulse };
}
function tickDay(g, d) {
  ev(g, `GAME.state.time.day = ${d}; storeOpsDayTick(${d});`);
}

test('A1 假店对象绕不过门店表：不存在的店拒绝零副作用，同 id 对象按真店座位/状态算', () => {
  const { g } = richGame();
  const cash0 = ev(g, 'GAME.sel.cash()');
  for (const fn of ['storeThanksStart', 'storeKinStart', 'storeTasteStart']) {
    const r = ev(g, `${fn}({ id: 777, name: '假店', seats: 0, health: 90, rating: 4.5, status: '营业中', revenue: 100 }, 'lively')`);
    expect(r.ok).toBe(false);
  }
  expect(ev(g, 'GAME.sel.cash()')).toBe(cash0);
  expect(ev(g, 'GAME.state.storeops')).toBeFalsy();
  // 同 id 零座位对象：按真店 80 座算价，不半价
  expect(ev(g, "storeTastePlan({ id: 1, name: 'x', seats: 0, status: '营业中' }, 'lively').cost")).toBe(5000);
  expect(ev(g, "storeThanksPlan({ id: 1, name: 'x', seats: 0, status: '营业中' }, 'lively').cost")).toBe(7500);
  expect(ev(g, "storeKinPlan({ id: 1, name: 'x', seats: 0, status: '营业中' }, 'lively').cost")).toBe(6000);
  // 真店已关店，假对象说营业中也办不了
  const g2 = richGame();
  ev(g2.g, "GAME.state.stores.list[0].status = '已关店';");
  expect(ev(g2.g, "storeKinStart({ id: 1, name: 'x', seats: 80, status: '营业中' }, 'lively').ok")).toBe(false);
  expect(ev(g2.g, "storeThanksStart({ id: 1, name: 'x', seats: 80, status: '营业中' }, 'lively').ok")).toBe(false);
  expect(ev(g2.g, "storeTasteStart({ id: 1, name: 'x', seats: 80, status: '营业中' }, 'lively').ok")).toBe(false);
  expect(ev(g2.g, 'GAME.state.storeops')).toBeFalsy();
});

test('A2 过期未结算的活动不再拦装修/设计（与试吃日同一口径），办着时照拦', () => {
  for (const start of ["storeThanksStart(1, 'simple')", "storeKinStart(1, 'simple')",
    "storeAnnivStart(1, 'simple')", "storeNightStart(1, 'late')", "storeBanquetStart(1, 'half')"]) {
    const { g } = richGame();
    ev(g, start);
    // 办着时装修/设计都被拦
    expect(ev(g, 'storeRenoPlan(1).ok')).toBe(false);
    expect(ev(g, 'storeDesignPlan(1).ok')).toBe(false);
    // 日子走过结束日但结算还没跑（读档/跳天落点）：不再拿过期记录拦人
    ev(g, 'GAME.state.time.day = 230;');
    expect(ev(g, 'storeRenoPlan(1).ok')).toBe(true);
    expect(ev(g, 'storeDesignPlan(1).ok')).toBe(true);
  }
});

test('A3 店庆中途停业：来客增益停、满意度不补扣、口碑不结；团餐占座系数停业不乘', () => {
  const { g, impulse } = richGame();
  ev(g, "storeAnnivStart(1, 'lively')");
  ev(g, "GAME.state.stores.list[0].status = '停业整顿'; GAME.state.stores.list[0].revenue = 9000;");
  expect(ev(g, 'storeOpsTrafficFactor(GAME.state.stores.list[0], 215)')).toBe(1);
  tickDay(g, 218);
  expect(ev(g, 'GAME.state.storeops.anniv.history[0].repDelta')).toBe(0);
  expect(ev(g, 'GAME.state.storeops.anniv.history[0].revDays')).toBe(0);
  // 只承压开办当天 0.8 分，停业日子不补扣
  expect(ev(g, 'GAME.state.sim2.emp3.staff[1].map(e => e.satisfaction)')).toEqual([71.2, 69.2]);
  expect(impulse).toEqual([]);
  const g2 = richGame();
  ev(g2.g, "storeBanquetStart(1, 'full'); GAME.state.stores.list[0].status = '停业整顿';");
  expect(ev(g2.g, 'storeOpsTrafficFactor(GAME.state.stores.list[0], 216)')).toBe(1);
});

test('A4 清洗落实弱状态减半与总量封顶：家属日/晚档 weak 不全额，历史总量不翻倍', () => {
  const { g } = richGame();
  ev(g, `GAME.state.storeops = { seq: 0, log: [], _day: 214,
    kin: { seq: 1, active: { '1': { storeId: 1, tier: 'lively', startDay: 214, endDay: 220,
      traffic: 1.04, satGainPerDay: 0.4, weak: true, avgSat: 40, satThrough: 213, satDays: 7, cost: 1 } },
      lastStart: { '1': 214 }, history: [] },
    night: { seq: 1, active: { '2': { storeId: 2, tier: 'night', startDay: 214, endDay: 220,
      traffic: 1.06, weak: true, satThrough: 213, cost: 1 } }, lastStart: { '2': 214 }, history: [] },
    taste: { seq: 1, active: { '3': { storeId: 3, tier: 'simple', startDay: 214, endDay: 218,
      traffic: 1.02, repEst: 99, satThrough: 213, satDays: 5, cost: 1 } },
      lastStart: { '3': 214 }, history: [] } };
    storeOpsRestore();`);
  // 家属日弱状态：来客与回升都只兑现一半
  expect(ev(g, 'GAME.state.storeops.kin.active[1].traffic')).toBe(1.02);
  expect(ev(g, 'GAME.state.storeops.kin.active[1].satGainPerDay')).toBe(0.2);
  // 晚档弱状态：来客只兑现一半
  expect(ev(g, 'GAME.state.storeops.night.active[2].traffic')).toBe(1.03);
  // 试吃简单办口碑预估不超档位封顶 0.6
  expect(ev(g, 'GAME.state.storeops.taste.active[3].repEst')).toBe(0.6);
  tickDay(g, 221);
  // 历史总量按真实落到人头的天数算，不被预置 satDays 翻倍
  expect(ev(g, 'GAME.state.storeops.kin.history[0].satGainTotal')).toBe(1.4);
  expect(ev(g, 'GAME.state.storeops.taste.history[0].satDropTotal')).toBe(1);
});

test('A5 扣钱事件里重入开办同店：只扣一次、只承压一次，第二笔被拦', () => {
  for (const fn of ['storeThanksStart', 'storeKinStart', 'storeTasteStart',
    'storeAnnivStart', 'storeNightStart', 'storeBanquetStart']) {
    const { g } = richGame();
    const tier = fn === 'storeNightStart' ? 'night' : fn === 'storeBanquetStart' ? 'full' : 'lively';
    ev(g, `window.__re = 0; window.__r2 = null;
      GAME.on('money', function () {
        if (!window.__re) { window.__re = 1; window.__r2 = ${fn}(1, '${tier}'); }
      });`);
    const cash0 = ev(g, 'GAME.sel.cash()');
    const plan = ev(g, `${fn.replace('Start', 'Plan')}(1, '${tier}')`);
    const r = ev(g, `${fn}(1, '${tier}')`);
    expect(r.ok).toBe(true);
    expect(ev(g, 'window.__r2.ok')).toBe(false);
    expect(cash0 - ev(g, 'GAME.sel.cash()')).toBe(plan.cost);
  }
});

test('因果链 店员心气低：答谢周/试吃日来客增益只兑现一半，承压照旧，界面明说', () => {
  // 平均满意度 52 分（53/51）低于 55：热闹办答谢周来客 +5% 只兑现一半
  const { g } = richGame(53);
  let p = ev(g, "storeThanksPlan(1, 'lively')");
  expect(p.ok).toBe(true); expect(p.weak).toBe(true); expect(p.avgSat).toBe(52);
  expect(p.traffic).toBe(1.025);
  expect(p.satDropTotal).toBe(2.8); // 忙还是照样忙，承压不打折
  p = ev(g, "storeTastePlan(1, 'lively')");
  expect(p.weak).toBe(true); expect(p.traffic).toBe(1.02);
  expect(p.satDropTotal).toBe(2);
  // 详情卡两节都明说减半原因
  const html = ev(g, 'storeOpsDetailHTML(GAME.state.stores.list[0])');
  expect(html).toContain('答谢周');
  // 家属日一节原有减半说法 + 答谢周/试吃日两节新增，至少三处
  expect((html.match(/只兑现一半/g) || []).length).toBeGreaterThanOrEqual(3);
  // 开办后真系数只乘一半增益，开办话术明说
  const r = ev(g, "storeThanksStart(1, 'lively')");
  expect(r.ok).toBe(true);
  expect(r.note).toContain('只兑现一半');
  expect(ev(g, 'storeOpsTrafficFactor(GAME.state.stores.list[0], 214)')).toBe(1.025);
  expect(ev(g, 'GAME.state.sim2.emp3.staff[1].map(e => e.satisfaction)')).toEqual([52.6, 50.6]);
  // 心气跟得上（平均 71）足额兑现；没办活动开局零变化
  const ok = richGame();
  expect(ev(ok.g, "storeThanksPlan(1, 'lively').traffic")).toBe(1.05);
  expect(ev(ok.g, "storeThanksPlan(1, 'lively').weak")).toBe(false);
  expect(ev(ok.g, "storeTastePlan(1, 'lively').traffic")).toBe(1.04);
  expect(ev(ok.g, 'storeOpsTrafficFactor(GAME.state.stores.list[0], 214)')).toBe(1);
  // 读不到店员名单时不编心气，照旧足额（与家属日/晚档同一口径）
  ev(ok.g, 'GAME.state.sim2.emp3 = { staff: {} };');
  expect(ev(ok.g, "storeThanksPlan(1, 'lively').traffic")).toBe(1.05);
  expect(ev(ok.g, "storeTastePlan(1, 'lively').traffic")).toBe(1.04);
  // 清洗落实减半：weak 记录改回全额增益会被洗回一半
  const b = richGame();
  ev(b.g, `GAME.state.storeops = { seq: 0, log: [], _day: 214,
    thanks: { seq: 1, active: { '1': { storeId: 1, tier: 'lively', startDay: 214, endDay: 220,
      traffic: 1.05, weak: true, avgSat: 40, baselineRev: 6200, revSum: 0, revDays: 0,
      revThrough: 0, satThrough: 213, cost: 1 } }, lastStart: { '1': 214 }, history: [] },
    taste: { seq: 1, active: { '2': { storeId: 2, tier: 'lively', startDay: 214, endDay: 218,
      traffic: 1.04, weak: true, avgSat: 40, repEst: 1, satThrough: 213, satDays: 0, cost: 1 } },
      lastStart: { '2': 214 }, history: [] } };
    storeOpsRestore();`);
  expect(ev(b.g, 'GAME.state.storeops.thanks.active[1].traffic')).toBe(1.025);
  expect(ev(b.g, 'GAME.state.storeops.taste.active[2].traffic')).toBe(1.02);
});

test('互斥矩阵双向补齐：任一活动办着，同店其余活动/装修/设计全被拦且零副作用', () => {
  const starters = [
    ["storeAnnivStart(1, 'simple')", 'anniv'],
    ["storeBanquetStart(1, 'half')", 'banquet'],
    ["storeNightStart(1, 'late')", 'night'],
    ["storeThanksStart(1, 'simple')", 'thanks'],
    ["storeKinStart(1, 'simple')", 'kin'],
    ["storeTasteStart(1, 'simple')", 'taste'],
  ];
  const plans = [
    ["storeAnnivPlan(1, 'simple')", 'anniv'],
    ["storeBanquetPlan(1, 'half')", 'banquet'],
    ["storeNightPlan(1, 'late')", 'night'],
    ["storeThanksPlan(1, 'simple')", 'thanks'],
    ["storeKinPlan(1, 'simple')", 'kin'],
    ["storeTastePlan(1, 'simple')", 'taste'],
    ['storeRenoPlan(1)', 'reno'],
    ['storeDesignPlan(1)', 'design'],
  ];
  for (const [start, kind] of starters) {
    const { g } = richGame();
    ev(g, start);
    const cashAfterStart = ev(g, 'GAME.sel.cash()');
    for (const [plan, pkind] of plans) {
      if (pkind === kind) continue;
      expect(ev(g, `${plan}.ok`), `${kind} 办着时 ${pkind} 应被拦`).toBe(false);
    }
    expect(ev(g, 'GAME.sel.cash()')).toBe(cashAfterStart);
  }
});

test('快进与逐日一致（三活动同开）：历史/满意度/口碑/现金逐项相同，只结一次', () => {
  function run(jump) {
    const { g, impulse } = richGame();
    ev(g, "storeThanksStart(1, 'lively'); storeKinStart(2, 'lively'); storeTasteStart(3, 'lively');");
    ev(g, 'GAME.state.stores.list[0].revenue = 7000;');
    if (jump) tickDay(g, 240);
    else for (let d = 215; d <= 240; d++) tickDay(g, d);
    tickDay(g, 260); // 重复推进不重复结
    return {
      thanks: ev(g, 'JSON.stringify(GAME.state.storeops.thanks.history)'),
      kin: ev(g, 'JSON.stringify(GAME.state.storeops.kin.history)'),
      taste: ev(g, 'JSON.stringify(GAME.state.storeops.taste.history)'),
      crew: ev(g, 'JSON.stringify(GAME.state.sim2.emp3.staff)'),
      cash: ev(g, 'GAME.sel.cash()'),
      // 结算数值逐项相同；跳天时各活动在同一 tick 内按子系统顺序结算，
      // 口碑出口的先后次序与逐日不同，按店排序后比数值（次序单列疑似）
      impulse: JSON.stringify(impulse.slice().sort((a, b) => a.storeId - b.storeId)),
    };
  }
  const daily = run(false);
  const jumped = run(true);
  expect(jumped).toEqual(daily);
  expect(JSON.parse(daily.thanks)).toHaveLength(1);
  expect(JSON.parse(daily.kin)).toHaveLength(1);
  expect(JSON.parse(daily.taste)).toHaveLength(1);
});

test('现金刚好够/差 1 元：答谢周与家属日整笔拒绝不落记录不占名额', () => {
  for (const [fn, cost] of [['storeThanksStart', 7500], ['storeKinStart', 6000]]) {
    const short = richGame();
    ev(short.g, `GAME.state.money.cash = ${cost - 1};`);
    expect(ev(short.g, `${fn}(1, 'lively').ok`)).toBe(false);
    expect(ev(short.g, 'GAME.sel.cash()')).toBe(cost - 1);
    expect(ev(short.g, 'GAME.state.storeops')).toBeFalsy();
    const exact = richGame();
    ev(exact.g, `GAME.state.money.cash = ${cost};`);
    expect(ev(exact.g, `${fn}(1, 'lively').ok`)).toBe(true);
    expect(ev(exact.g, 'GAME.sel.cash()')).toBe(0);
  }
});
