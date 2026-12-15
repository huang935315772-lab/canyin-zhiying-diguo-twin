/* twin v2.74 因果联动组 B：世界事件食材涨价接菜品成本。
 * 口径（防双计）：此前涨价系数只展示，现金后果靠事件每日扣款
 * （dailyYuan = 日营收基数 × 1.5% × 轻重档 × 应对轻重 × 阶段）。
 * 本版改走菜品成本：wevIngredientCostMul() 是唯一出口，dishUnitCost
 * 是唯一消费处，卖一份多花的钱随配方成本差额进门店结算；事件侧
 * 每日扣款对食材涨价停扣，dailyYuan 只留作应对选项定价分量。
 * 供应商进价 dishInvUnitPrice 不乘系数（进货与卖菜是两笔账）。
 * 另加一条联动：涨价把在售菜毛利挤过建议线 → 预警提醒（只提醒，
 * 不改价不动账，隔七天才再提）。
 * 界面文案只写游戏世界里的事，无架构词。 */
import { test, expect } from 'vitest';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ev } from './harness.js';
import { createGameWithNewMods } from './newmods-harness.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const J = (g, code) => JSON.parse(ev(g, `JSON.stringify(${code})`));
const KINDS = ['ingredient', 'rival', 'manager', 'mall', 'bank', 'preference', 'district'];
const ARCH_WORDS = /状态机|决策引擎|规则引擎|模型口径|内部模型|工作台皮肤|LLM|GOAP|系统|模块|接口|数据库|缓存|渲染|组件|引擎|算法|系数|因子/;

function fresh(withEvents = true) {
  const g = createGameWithNewMods();
  if (withEvents) {
    runInContext(fs.readFileSync(path.join(SB, 'world/events.js'), 'utf8'), g, { filename: 'world/events.js' });
  }
  ev(g, 'gDay = 300; GAME.state.money.cash = 1000000; if (GAME.state.time) GAME.state.time.day = 300;');
  return g;
}
function setDay(g, day) {
  ev(g, `gDay = ${day}; if (GAME.state.time) GAME.state.time.day = ${day};`);
}
function tickTo(g, day) {
  const c = ev(g, 'GAME.state.money.cash');
  setDay(g, day);
  ev(g, `GAME.state.money.cash = ${c};`); /* 按住现金，只测本系统的账 */
  return J(g, `wevTick(${day})`);
}
function spawnIngredient(g, sev = 2) {
  const r = J(g, `wevSpawn('ingredient', { day: 300, severity: ${sev} })`);
  expect(r.ok).toBe(true);
  ev(g, `GAME.state.worldEvents.cooldowns = { ${KINDS.map(k => `${k}: 999999`).join(', ')} };`);
  return r.event;
}
const costs = (g, day) => J(g, `dishState().library.map(d => dishUnitCost(d, ${day}))`);

test('无事件零变化：成本与没装事件时逐道一致，查看不落键', () => {
  const base = costs(fresh(false), 300);
  const g = fresh();
  expect(ev(g, 'wevIngredientCostMul()')).toBe(1);
  expect(ev(g, 'wevIngredientCostNote()')).toBeNull();
  expect(costs(g, 300)).toEqual(base);
  expect(ev(g, 'dishLibraryHTML()')).not.toContain('涨价');
  expect(J(g, 'dishCostControlView()').ingredientNote).toBe('');
  expect(ev(g, 'GAME.state.worldEvents')).toBeUndefined();
});

test('事件期成本涨、结束回落：预警不动、发酵一半、后果全额', () => {
  const g = fresh();
  /* 行情价按日变，对照组用同一天没涨价时的成本 */
  const noEv = fresh(false);
  const baseAt = (day) => costs(noEv, day);
  const e = spawnIngredient(g); /* 中档：涨幅 12%，预警至 302、发酵至 305、后果至 322 */
  expect(e.endDay).toBe(322);
  tickTo(g, 302);
  expect(ev(g, 'wevIngredientCostMul()')).toBe(1);
  expect(costs(g, 302)).toEqual(baseAt(302));
  tickTo(g, 303);
  expect(ev(g, 'wevIngredientCostMul()')).toBe(1.06);
  expect(Math.abs(costs(g, 303)[0] - baseAt(303)[0] * 1.06)).toBeLessThanOrEqual(0.011);
  tickTo(g, 306);
  expect(ev(g, 'wevIngredientCostMul()')).toBe(1.12);
  costs(g, 306).forEach((c, i) => {
    expect(Math.abs(c - baseAt(306)[i] * 1.12)).toBeLessThanOrEqual(0.011);
  });
  /* 成本率跟着涨（毛利被挤薄是真的，不是只改展示数） */
  expect(ev(g, 'dishCostRate(dishState().library[4], 306)'))
    .toBeGreaterThan(ev(g, 'dishCostRate(dishState().library[4], 300)'));
  tickTo(g, 323);
  expect(ev(g, 'wevIngredientCostMul()')).toBe(1);
  expect(costs(g, 323)).toEqual(baseAt(323));
  /* 次日清晨结算刚结束那天：历史里的事件仍能算出那天的涨幅 */
  expect(ev(g, 'wevIngredientCostMul(null, 306)')).toBe(1.12);
  expect(Math.abs(costs(g, 306)[0] - baseAt(306)[0] * 1.12)).toBeLessThanOrEqual(0.011);
});

test('不双计对账：事件不再每日扣现金，多花的钱只进配方成本差额', () => {
  const g = fresh();
  spawnIngredient(g);
  for (const d of [302, 303, 306, 310, 322, 323]) {
    const r = tickTo(g, d);
    expect(r.costYuan).toBe(0);
    expect(ev(g, 'GAME.state.money.cash')).toBe(1000000);
  }
  const o = J(g, 'wevOverview()');
  expect(o.history[0].totalCostYuan).toBe(0); /* 没拍板花钱、没每日扣款 */
  expect(o.history[0].estIngredientYuan).toBeGreaterThan(0); /* 只留估算供复盘 */
  expect(o.ledger.filter(x => x.amountYuan < 0)).toEqual([]);
  expect(o.history[0].review).toContain('都算在卖出的菜的成本里了');

  /* 卖 100 份招牌菜：涨价期配方成本差额比平常多出的，正好是
   * 100 份 × 每份多花的食材钱，一分不多一分不少。 */
  const g2 = fresh();
  spawnIngredient(g2);
  tickTo(g2, 306);
  const book = (gg, day) => ev(gg, `(() => {
    const st = dishState(); st._foodDelta[999] = 0;
    _dishBookStoreDay(st, { id: 999 }, { dish1: 100 }, ${day});
    return dishTakeFoodDeltaC(999);
  })()`);
  const deltaHot = book(g2, 306);
  const gBase = fresh();
  const deltaBase = book(gBase, 306); /* 同一天、没涨价的对照 */
  const perDishExtraC = Math.round((costs(g2, 306)[0] - costs(gBase, 306)[0]) * 100);
  expect(deltaHot - deltaBase).toBe(100 * perDishExtraC);

  /* 供应商进价不乘涨价：进货的钱与卖菜的食材钱不重复算 */
  const inv = ev(g2, `dishState().library[0].recipe[0].inv`);
  expect(ev(g2, `dishInvUnitPrice(${JSON.stringify(inv)}, 306)`))
    .toBe(ev(fresh(), `dishInvUnitPrice(${JSON.stringify(inv)}, 306)`));
});

test('应对真压成本：囤货后涨幅压到四分之一，菜单涨价转嫁压到四成半', () => {
  const g = fresh();
  const e = spawnIngredient(g);
  const r = J(g, `wevRespond('${e.id}', 'stockpile')`);
  expect(r.ok).toBe(true);
  expect(r.costYuan).toBe(e.dailyYuan * 8); /* 囤货价仍按 dailyYuan 分量定 */
  tickTo(g, 306);
  expect(ev(g, 'wevIngredientCostMul()')).toBe(1.03);

  const g2 = fresh();
  const e2 = spawnIngredient(g2);
  expect(J(g2, `wevRespond('${e2.id}', 'raise-price')`).ok).toBe(true);
  tickTo(g2, 306);
  expect(ev(g2, 'wevIngredientCostMul()')).toBe(1.054);
  expect(ev(g2, 'wevFactors()').traffic).toBe(0.97);
});

test('轻重档与封顶：轻档贵得少、重档贵得多，叠加再凶也封顶两成半', () => {
  const g1 = fresh(); spawnIngredient(g1, 1); tickTo(g1, 306);
  expect(ev(g1, 'wevIngredientCostMul()')).toBe(1.084);
  const g3 = fresh(); spawnIngredient(g3, 3); tickTo(g3, 306);
  expect(ev(g3, 'wevIngredientCostMul()')).toBe(1.174);
  /* 硬塞第二件重档涨价并把轻重拉满，仍封顶 1.25 */
  ev(g3, `(() => {
    const st = GAME.state.worldEvents;
    const clone = JSON.parse(JSON.stringify(st.active[0]));
    clone.id = 'wev-fake-2'; clone.intensity = 3;
    st.active[0].intensity = 3;
    st.active.push(clone);
  })()`);
  expect(ev(g3, 'wevIngredientCostMul()')).toBe(1.25);
  expect(ev(g3, 'wevFactors()').costMul).toBe(1.25);
});

test('新规整改不混进菜价成本：那笔额外开支仍走每日扣款', () => {
  const g = fresh();
  ev(g, `GAME.state.worldEvents = { seq: 1, active: [{
    id: 'wev-policy', kind: 'annualPolicy', title: '餐饮行业新规落地', detail: '',
    severity: 2, startDay: 290, warnDays: 10, fermentDays: 7, effectDays: 60,
    warnEndDay: 299, fermentEndDay: 306, endDay: 366,
    revBaseYuan: 108800, dailyYuan: 435, intensity: 1, trafficBase: 0.97,
    totalCostYuan: 0, totalGainYuan: 0, unpaidYuan: 0, lastSettledDay: 299, choice: null,
  }], history: [], lastTickDay: 299, cooldowns: {}, ledger: [], pendingChains: [], annualYears: {}, annualMakeup: null };`);
  setDay(g, 300);
  expect(ev(g, 'wevIngredientCostMul()')).toBe(1);
  expect(costs(g, 300)).toEqual(costs(fresh(false), 300));
});

test('界面明说因果：事件页、菜品库、食材钱守线页都写清涨价贵在哪', () => {
  const g = fresh();
  spawnIngredient(g);
  tickTo(g, 306);
  const impact = J(g, 'wevOverview()').active[0].impactText;
  expect(impact).toContain('每道菜的食材钱跟着贵约 12%');
  expect(impact).toContain('卖一份多花一份');
  expect(impact).toContain('行情回落，成本也跟着落回来');
  const lib = ev(g, 'dishLibraryHTML()');
  expect(lib).toContain('这阵子');
  expect(lib).toContain('每道菜的食材钱跟着贵约 12%');
  expect(lib).toContain('已经按涨价后的价钱算了');
  const costHtml = ev(g, 'dishCostHTML(true)');
  expect(costHtml).toContain('每道菜的食材钱跟着贵约 12%');
  const home = (() => { g.__B = { innerHTML: '' }; ev(g, 'wevHome(__B)'); return g.__B.innerHTML; })();
  expect(home).toContain('每道菜的食材钱跟着贵约 12%');
  for (const html of [impact, lib, costHtml, home]) {
    expect(ARCH_WORDS.test(html.replace(/<[^>]*>/g, ''))).toBe(false);
  }
});

test('自选联动：涨价把毛利挤过建议线就预警，只提醒不刷屏', () => {
  const g = fresh();
  ev(g, `globalThis.__feeds = [];
    globalThis.SIM = { say: function () { __feeds.push([].slice.call(arguments).join(' ')); },
      log: function () { __feeds.push([].slice.call(arguments).join(' ')); } };`);
  spawnIngredient(g);
  tickTo(g, 306);
  ev(g, '_dishDeepDayStep(dishState(), 306, 305)');
  const feeds = J(g, '__feeds');
  const alert = feeds.filter(t => t.includes('食材涨价把毛利挤薄了'));
  expect(alert).toHaveLength(1);
  expect(alert[0]).toContain('时令小炒拼盘'); /* 平常占售价约 42% 内、涨价后过线 */
  expect(alert[0]).toContain('行情回落，成本会跟着落回来');
  expect(ARCH_WORDS.test(alert[0])).toBe(false);
  /* 同一阵涨价隔七天才再提 */
  ev(g, '__feeds.length = 0; _dishDeepDayStep(dishState(), 307, 306)');
  expect(J(g, '__feeds').filter(t => t.includes('挤薄'))).toEqual([]);
  setDay(g, 313);
  ev(g, '_dishDeepDayStep(dishState(), 313, 312)');
  expect(J(g, '__feeds').filter(t => t.includes('挤薄'))).toHaveLength(1);

  /* 没涨价时不预警 */
  const g0 = fresh();
  ev(g0, `globalThis.__feeds = [];
    globalThis.SIM = { say: function () { __feeds.push([].slice.call(arguments).join(' ')); } };`);
  ev(g0, '_dishDeepDayStep(dishState(), 300, 299)');
  expect(J(g0, '__feeds').filter(t => t.includes('挤薄'))).toEqual([]);
});
