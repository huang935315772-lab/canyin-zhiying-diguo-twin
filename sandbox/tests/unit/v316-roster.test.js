/* v3.16 单店排班定档：Gemini 顾问方向一（排班人效）调整落地。
 * 三档松紧/工时差额按天真进真出/来客周末差别/心气疲劳真落/
 * 排满两周结评分账/钱发不出回标准档/拒绝零副作用/坏档清洗/
 * 存档兼容/分段选择预览。加载方式同 v315。 */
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
  ev(g, `GAME.state.stores.list = [
    { id: 1, name: '行无疆·上海1店', city: '上海', zone: '陆家嘴', kind: '快餐', mgr: '赵明轩',
      area: 260, seats: 80, health: 74, rating: 4.3, status: '营业中', cert: '齐全', revenue: 6200 },
    { id: 2, name: '行无疆·广州1店', city: '广州', zone: '珠江新城', kind: '茶楼', mgr: '马俊杰',
      area: 180, seats: 60, health: 92, rating: 4.6, status: '营业中', cert: '齐全', revenue: 5800 },
  ];
  GAME.mut.money.earn(5000000, '排班深测注资');
  GAME.state.sim2 = GAME.state.sim2 || {};
  GAME.state.sim2.emp3 = { staff: {
    1: [{ satisfaction: 70, fatigue: 40 }, { satisfaction: 66, fatigue: 50 }],
    2: [{ satisfaction: 80, fatigue: 30 }, { satisfaction: 76, fatigue: 36 }],
  } };`);
  return g;
}

test('开局零变化：标准档、来客恒 1、看界面与预检不落状态、推进不动钱', () => {
  const g = newGame();
  const cash0 = ev(g, 'GAME.sel.cash()');
  for (const id of [1, 2]) {
    const cur = ev(g, `storeRosterOf(${id})`);
    expect(cur.mode).toBe('standard');
    expect(cur.dailyDelta).toBe(0);
    expect(ev(g, `storeOpsTrafficFactor(GAME.state.stores.list[${id - 1}], 216)`)).toBe(1);
  }
  const html = ev(g, 'storeOpsDetailHTML(GAME.state.stores.list[0])');
  for (const s of ['这家店的排班松紧', '精简排班', '标准排班', '充足排班',
    'id="sdRosterLeanBtn"', 'id="sdRosterStandardBtn"', 'id="sdRosterFullBtn"',
    'id="sdRosterPreview"', 'id="sdRosterSetBtn"', 'aria-pressed', 'aria-live'])
    expect(html).toContain(s);
  expect(html).not.toMatch(/第\s*\d+\s*天/);
  for (const w of ['状态机', 'LLM', '模型口径', '系数', 'tick']) expect(html).not.toContain(w);
  ev(g, "storeRosterPlan(1, 'full'); storeRosterPlan(1, 'lean')");
  expect(ev(g, 'GAME.state.storeops && GAME.state.storeops.roster')).toBeFalsy();
  ev(g, 'GAME.mut.time.advanceDays(30)');
  expect(ev(g, 'GAME.sel.cash()')).toBe(cash0);
  expect(ev(g, 'GAME.state.storeops && GAME.state.storeops.roster')).toBeFalsy();
});

test('预检算清人效账：工时差、平日周末来客、粗算净差、心气提醒', () => {
  const g = newGame();
  const full = ev(g, "storeRosterPlan(2, 'full')");
  expect(full.ok).toBe(true);
  expect(full.dailyDelta).toBe(300); // 60 座 × ¥5
  expect(full.weeklyDelta).toBe(2100);
  expect(full.trafficWeekdayPct).toBe(3);
  expect(full.trafficWeekendPct).toBe(5);
  expect(full.estRevWeekday).toBe(174); // 5800 × 3%
  expect(full.estNetWeekday).toBe(-126);
  expect(full.estNetWeekend).toBe(-10);
  expect(full.commitment14).toBe(4200);
  expect(full.avgSat).toBe(78);
  const lean = ev(g, "storeRosterPlan(1, 'lean')");
  expect(lean.dailyDelta).toBe(-320); // 80 座 × ¥4
  expect(lean.trafficWeekdayPct).toBe(-3);
  expect(lean.trafficWeekendPct).toBe(-5);
  expect(lean.estNetWeekday).toBe(134); // 省 320 − 营收差 186
  expect(lean.weak).toBe(false);
  ev(g, 'GAME.state.sim2.emp3.staff[1].forEach(e => e.satisfaction = 50)');
  expect(ev(g, "storeRosterPlan(1, 'lean').weak")).toBe(true);
  expect(ev(g, "storeRosterPlan(1, 'lean').ok")).toBe(true); // 提醒不拦，老板自己掂量
});

test('充足档：明天生效、按天真扣、周末来客更多、心气疲劳真落、重复 tick 不双扣', () => {
  const g = newGame();
  const cash0 = ev(g, 'GAME.sel.cash()');
  const r = ev(g, "storeRosterSet(2, 'full')");
  expect(r.ok).toBe(true);
  expect(ev(g, 'GAME.sel.cash()')).toBe(cash0); // 定档当天不扣
  expect(ev(g, 'storeOpsTrafficFactor(GAME.state.stores.list[1], 214)')).toBe(1);
  expect(ev(g, 'storeOpsTrafficFactor(GAME.state.stores.list[1], 215)')).toBe(1.03); // 周五
  expect(ev(g, 'storeOpsTrafficFactor(GAME.state.stores.list[1], 216)')).toBe(1.05); // 周六
  expect(ev(g, 'storeOpsTrafficFactor(GAME.state.stores.list[1], 218)')).toBe(1.03); // 周一
  ev(g, 'GAME.mut.time.advanceDays(7)');
  expect(ev(g, 'GAME.sel.cash()')).toBe(cash0 - 2100);
  expect(ev(g, 'GAME.state.sim2.emp3.staff[2][0].satisfaction')).toBe(80.7);
  expect(ev(g, 'GAME.state.sim2.emp3.staff[2][0].fatigue')).toBe(23);
  ev(g, 'storeOpsDayTick(GAME.sel.day()); storeOpsDayTick(GAME.sel.day())');
  expect(ev(g, 'GAME.sel.cash()')).toBe(cash0 - 2100); // 幂等
  // 改档冷却：满 7 天前改不了，满了能改
  expect(ev(g, "storeRosterSet(2, 'lean')").ok).toBe(true); // 已满 7 天
  expect(ev(g, "storeRosterOf(2).mode")).toBe('lean');
  const g2 = newGame();
  ev(g2, "storeRosterSet(2, 'full'); GAME.mut.time.advanceDays(3)");
  const blocked = ev(g2, "storeRosterSet(2, 'standard')");
  expect(blocked.ok).toBe(false);
  expect(blocked.plan.cooldownLeft).toBe(4);
  expect(ev(g2, "storeRosterOf(2).mode")).toBe('full');
});

test('精简档：按天真省、排满两周评分受影响且只结一次；店况硬撑得住不跌', () => {
  const g = newGame();
  const cash0 = ev(g, 'GAME.sel.cash()');
  ev(g, "storeRosterSet(1, 'lean')");
  ev(g, 'GAME.mut.time.advanceDays(14)');
  expect(ev(g, 'GAME.sel.cash()')).toBe(cash0 + 320 * 14);
  expect(ev(g, 'GAME.state.stores.list[0].rating')).toBe(4.2);
  expect(ev(g, 'GAME.state.sim2.emp3.staff[1][0].satisfaction')).toBe(67.9);
  expect(ev(g, 'GAME.state.sim2.emp3.staff[1][0].fatigue')).toBe(54);
  const log = ev(g, 'GAME.state.storeops.log');
  expect(log.some(x => x.kind === 'rosterReview' && x.note.includes('评分受了一点影响'))).toBe(true);
  ev(g, 'GAME.mut.time.advanceDays(14)');
  expect(ev(g, 'GAME.state.stores.list[0].rating')).toBe(4.2); // 不重复结
  expect(ev(g, 'GAME.sel.cash()')).toBe(cash0 + 320 * 28);
  // 广州店健康 92、心气 78，精简也撑得住
  const g2 = newGame();
  ev(g2, "storeRosterSet(2, 'lean'); GAME.mut.time.advanceDays(14)");
  expect(ev(g2, 'GAME.state.stores.list[1].rating')).toBe(4.6);
  // 充足排满两周评分好一点
  const g3 = newGame();
  ev(g3, "storeRosterSet(2, 'full'); GAME.mut.time.advanceDays(14)");
  expect(ev(g3, 'GAME.state.stores.list[1].rating')).toBe(4.7);
});

test('工时钱发不出来：自动回标准档明说，不欠店员的钱，之后不再扣', () => {
  const g = newGame();
  ev(g, "storeRosterSet(2, 'full')");
  ev(g, 'GAME.state.money.cash = 500');
  ev(g, 'GAME.mut.time.advanceDays(3)'); // 第一天扣 300，第二天发不出来
  expect(ev(g, 'GAME.sel.cash()')).toBe(200);
  expect(ev(g, "storeRosterOf(2).mode")).toBe('standard');
  const log = ev(g, 'GAME.state.storeops.log');
  expect(log.some(x => x.kind === 'rosterBack' && x.note.includes('不欠着'))).toBe(true);
  ev(g, 'GAME.mut.time.advanceDays(10)');
  expect(ev(g, 'GAME.sel.cash()')).toBe(200);
});

test('拒绝零副作用：同档/坏档位/关店/假店/大事门拦截都不落档不动钱', () => {
  const g = newGame();
  const cash0 = ev(g, 'GAME.sel.cash()');
  expect(ev(g, "storeRosterSet(1, 'standard')").ok).toBe(false);
  expect(ev(g, "storeRosterSet(1, '__proto__')").ok).toBe(false);
  expect(ev(g, "storeRosterSet(999, 'full')").ok).toBe(false);
  expect(ev(g, "storeRosterSet({ id: 999, seats: 10, status: '营业中' }, 'full')").ok).toBe(false);
  ev(g, "GAME.state.stores.list[0].status = '已关店'");
  expect(ev(g, "storeRosterSet(1, 'lean')").ok).toBe(false);
  expect(ev(g, 'GAME.sel.cash()')).toBe(cash0);
  expect(ev(g, 'GAME.state.storeops && GAME.state.storeops.roster')).toBeFalsy();
  // 大事聚合门：充足档按两周承诺拦，亲手拍板放行；精简省钱不拦
  const g2 = newGame();
  ev(g2, `governanceMajorExecuteGate = function (kind, amt, opts) {
    if (opts && opts.founderConfirmed) return null;
    return { ok: false, needFounderConfirm: true, blockedBy: ['founder'],
      majorKind: kind, amountYuan: amt, reason: '须亲手拍板' };
  };`);
  const blocked = ev(g2, "storeRosterSet(2, 'full')");
  expect(blocked.ok).toBe(false);
  expect(blocked.needFounderConfirm).toBe(true);
  expect(blocked.amountYuan).toBe(4200);
  expect(ev(g2, 'GAME.state.storeops && GAME.state.storeops.roster')).toBeFalsy();
  expect(ev(g2, "storeRosterSet(1, 'lean')").ok).toBe(true);
  expect(ev(g2, "storeRosterSet(2, 'full', { founderConfirmed: true })").ok).toBe(true);
});

test('坏数据清洗与存档兼容：旧档无排班照读，往返不丢档、结算照常', () => {
  const g = newGame();
  ev(g, `GAME.state.storeops = { seq: 0, log: [], _day: 214, roster: {
    seq: 'x', byStore: {
      1: { storeId: 1, mode: 'full', sinceDay: 200, lastSettleDay: 99999, settledDays: -5, reviewed: 'yes', junk: 'x'.repeat(500) },
      2: { storeId: 2, mode: 'bogus', sinceDay: 200, lastSettleDay: 200 },
      999: { storeId: 999, mode: 'lean', sinceDay: 200, lastSettleDay: 200 },
    }, history: [{ storeId: 1, fromMode: 'standard', toMode: 'full', day: 200 }] } };
    storeOpsRestore();`);
  expect(ev(g, 'Object.keys(GAME.state.storeops.roster.byStore)')).toEqual(['1']);
  expect(ev(g, "storeRosterOf(1).mode")).toBe('full');
  expect(ev(g, 'GAME.state.storeops.roster.byStore[1].junk')).toBeUndefined();
  expect(Number.isFinite(ev(g, 'storeOpsTrafficFactor(GAME.state.stores.list[0], 216)'))).toBe(true);
  // 往返：定档后整域快照进新局，恢复后照常按天扣
  const g2 = newGame();
  ev(g2, "storeRosterSet(2, 'full')");
  const snap = ev(g2, 'JSON.stringify({ stores: GAME.state.stores, storeops: GAME.state.storeops })');
  const g3 = newGame();
  ev(g3, `var __s = JSON.parse(${JSON.stringify(snap)});
    GAME.state.stores = __s.stores; GAME.state.storeops = __s.storeops; storeOpsRestore();`);
  expect(ev(g3, "storeRosterOf(2).mode")).toBe('full');
  const cash3 = ev(g3, 'GAME.sel.cash()');
  ev(g3, 'GAME.mut.time.advanceDays(5)');
  expect(ev(g3, 'GAME.sel.cash()')).toBe(cash3 - 1500);
  expect(ev(g3, 'typeof GAME.mut.storeops.rosterSet')).toBe('function');
  expect(ev(g3, 'typeof GAME.sel.storeRosterPlan')).toBe('function');
});

test('界面交互：点档位先看账预览不落档，定档确认写清钱与来客，取消零副作用', () => {
  const g = newGame();
  const cash0 = ev(g, 'GAME.sel.cash()');
  put(g, '__mk', () => {
    const els = {};
    const mk = () => ({ textContent: '', innerHTML: '', value: '', style: {}, _fn: null, _attrs: {},
      addEventListener(evName, fn) { this._fn = fn; },
      setAttribute(k, v) { this._attrs[k] = v; } });
    return { els, root: { querySelector: sel => (els[sel] = els[sel] || mk()) } };
  });
  ev(g, `var __d = __mk(); window.__confirmAnswer = false;
    window.confirm = function (t) { window.__confirmText = t; return window.__confirmAnswer; };`);
  let rerenders = 0;
  put(g, '__rerender', () => { rerenders++; });
  ev(g, 'storeOpsBindDetail(__d.root, GAME.state.stores.list[1], __rerender)');
  // 点精简：只换预览与选中态，不落档不动钱
  ev(g, '__d.root.querySelector("#sdRosterLeanBtn")._fn()');
  const prev = ev(g, '__d.root.querySelector("#sdRosterPreview")');
  expect(prev.innerHTML).toContain('精简排班');
  expect(prev.innerHTML).toContain('每天省 ¥240');
  expect(prev.innerHTML).toContain('周末来客少约 5%');
  expect(ev(g, '__d.root.querySelector("#sdRosterLeanBtn")._attrs["aria-pressed"]')).toBe('true');
  expect(ev(g, '__d.root.querySelector("#sdRosterFullBtn")._attrs["aria-pressed"]')).toBe('false');
  expect(ev(g, 'GAME.state.storeops && GAME.state.storeops.roster')).toBeFalsy();
  // 点充足再定档，确认框取消：什么都不发生
  ev(g, '__d.root.querySelector("#sdRosterFullBtn")._fn()');
  expect(ev(g, '__d.root.querySelector("#sdRosterPreview").innerHTML')).toContain('每天多花 ¥300');
  ev(g, '__d.root.querySelector("#sdRosterSetBtn")._fn()');
  const ct = ev(g, 'window.__confirmText');
  expect(ct).toContain('充足排班');
  expect(ct).toContain('每天多花 ¥300');
  expect(ct).toContain('周末多约 5%');
  expect(ev(g, 'GAME.sel.cash()')).toBe(cash0);
  expect(ev(g, 'GAME.state.storeops && GAME.state.storeops.roster')).toBeFalsy();
  expect(rerenders).toBe(0);
  // 确认：落档，明天生效，今天不扣
  ev(g, 'window.__confirmAnswer = true;');
  ev(g, '__d.root.querySelector("#sdRosterSetBtn")._fn()');
  expect(ev(g, "storeRosterOf(2).mode")).toBe('full');
  expect(ev(g, 'GAME.sel.cash()')).toBe(cash0);
  expect(rerenders).toBe(1);
});
