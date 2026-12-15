/* v2.20 营销 A/B 实验结算深测（代码组 C）：分组 / 真扣 / 重复拒绝 /
 * 现金不足零副作用、真实 dayStats 日账与幂等、无实账退账面、未到期不
 * 可结算、结算胜负与落败归档、重复结算、推广真扣 / 重复拒绝 / 到期、
 * trafficFactor、旧档缺域 restore、界面定稿文案与按钮。
 * 加载方式同 v219-member.test.js（harness/vm）。 */
import { test, expect } from 'vitest';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createGame, ev, put } from './harness.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const AB_SRC = fs.readFileSync(path.join(SB, 'marketing', 'abtest.js'), 'utf8');

function seedStores(g, n = 8) {
  const cities = ['广州', '广州', '广州', '广州', '上海', '上海', '上海', '上海'];
  const stores = [];
  for (let i = 0; i < n; i++) {
    stores.push({
      id: i + 1, name: '行无疆·' + cities[i] + (i % 4 + 1) + '店', city: cities[i],
      status: '营业中', revenue: 5000, profit: 1500, health: 90 - i, rating: 4.5,
    });
  }
  put(g, '__stores', stores);
  ev(g, 'GAME.state.stores.list = __stores');
}
function newGame(n = 8) {
  const g = createGame();
  runInContext(AB_SRC, g, { filename: 'abtest.js' });
  seedStores(g, n);
  ev(g, 'GAME.state.money.cash = 200000');
  return g;
}
/* 给实验期每一天、每家分组店写真实日账：A 店单量/营收、B 店单量/营收 */
function injectDayStats(g, aPaid, aRevYuan, bPaid, bRevYuan) {
  put(g, '__ds', { aPaid, aRevYuan, bPaid, bRevYuan });
  ev(g, `var __cur = abState().current;
    GAME.state.sim2.cust = { dayStats: {} };
    for (var d = __cur.startDay; d <= __cur.endDay; d++) {
      GAME.state.sim2.cust.dayStats[d] = {};
      __cur.storeIds.A.forEach(function (id) { GAME.state.sim2.cust.dayStats[d][id] = { paid: __ds.aPaid, revC: __ds.aRevYuan * 100 }; });
      __cur.storeIds.B.forEach(function (id) { GAME.state.sim2.cust.dayStats[d][id] = { paid: __ds.bPaid, revC: __ds.bRevYuan * 100 }; });
    }`);
}

test('开跑：确定性交替分组各 4 家、真扣 ¥8,000、基线快照留底、重复开跑拒绝不扣钱', () => {
  const g = newGame();
  expect(ev(g, 'ABTEST_READY')).toBe(true);
  expect(ev(g, 'ABTEST_PARAMS.startCost')).toBe(8000);
  expect(ev(g, 'ABTEST_PARAMS.plans.A.traffic')).toBe(1.10);
  expect(ev(g, 'ABTEST_PARAMS.plans.B.traffic')).toBe(1.14);
  const r = ev(g, 'GAME.mut.abtest.start()');
  expect(r.ok).toBe(true);
  expect(ev(g, 'GAME.sel.cash()')).toBe(200000 - 8000);
  const cur = ev(g, 'abState().current');
  expect(cur.status).toBe('进行中');
  expect(cur.startDay).toBe(214); expect(cur.endDay).toBe(220); expect(cur.settleDay).toBe(221);
  expect(cur.storeIds.A.length).toBe(4); expect(cur.storeIds.B.length).toBe(4);
  expect(new Set([...cur.storeIds.A, ...cur.storeIds.B]).size).toBe(8);
  expect(cur.baseline.day).toBe(214);
  expect(cur.baseline.A).toEqual({ stores: 4, revenue: 20000, profit: 6000 });
  const snap = cur.baseline.stores[cur.storeIds.A[0]];
  expect(snap.revenue).toBe(5000); expect(snap.profit).toBe(1500);
  expect(snap.health).toBeGreaterThan(0); expect(snap.rating).toBe(4.5);
  // 同状态另一局分出同一组（确定性，不掷骰子）
  const g2 = newGame();
  ev(g2, 'GAME.mut.abtest.start()');
  expect(ev(g2, 'JSON.stringify(abState().current.storeIds)')).toBe(JSON.stringify(cur.storeIds));
  // 重复开跑拒绝且不扣钱
  const r2 = ev(g, 'GAME.mut.abtest.start()');
  expect(r2.ok).toBe(false);
  expect(ev(g, 'GAME.sel.cash()')).toBe(200000 - 8000);
  expect(ev(g, 'abState().seq')).toBe(1);
});

test('开跑拒绝零副作用：现金不足写明余额与差额；营业中门店不足 4 家不开跑', () => {
  const g = newGame();
  ev(g, 'GAME.state.money.cash = 5000');
  const r = ev(g, 'GAME.mut.abtest.start()');
  expect(r.ok).toBe(false);
  expect(r.reason).toContain('¥5,000'); expect(r.reason).toContain('还差'); expect(r.reason).toContain('¥3,000');
  expect(ev(g, 'GAME.sel.cash()')).toBe(5000);
  expect(ev(g, 'abState().current')).toBeNull();
  expect(ev(g, 'abState().seq')).toBe(0);
  const g2 = newGame(3);
  const r2 = ev(g2, 'GAME.mut.abtest.start()');
  expect(r2.ok).toBe(false); expect(r2.reason).toContain('3 家');
  expect(ev(g2, 'GAME.sel.cash()')).toBe(200000);
  expect(ev(g2, 'abState().current')).toBeNull();
  // 停业的店不进分组
  const g3 = newGame();
  ev(g3, 'GAME.state.stores.list[0].status = "停业整顿"; GAME.state.stores.list[1].status = "停业整顿"');
  expect(ev(g3, 'GAME.mut.abtest.start().ok')).toBe(true);
  expect(ev(g3, 'abState().current.storeIds.A.length + abState().current.storeIds.B.length')).toBe(6);
});

test('真实日账：dayStats 汇总单量/营收、让利按真实订单估、逐日补记且幂等', () => {
  const g = newGame();
  ev(g, 'GAME.mut.abtest.start()');
  // A 店：100 单 / ¥6,000（客单 60）→ 让利 100×60%×min(15, 60×25%)=¥900/店/天
  // B 店：110 单 / ¥6,600（客单 60）→ 让利 ¥6,600×12%=¥792/店/天
  injectDayStats(g, 100, 6000, 110, 6600);
  ev(g, 'GAME.mut.time.advanceDays(3)'); // 到第 217 天，214–216 三天已结束
  const cur = ev(g, 'abState().current');
  expect(cur.daily.length).toBe(3);
  expect(cur.daily[0].day).toBe(214);
  expect(cur.daily[0].source).toBe('dayStats');
  expect(cur.daily[0].A).toMatchObject({ orders: 400, revenue: 24000, discount: 3600, stores: 4 });
  // 利润率 1500/5000=30%：A 组毛利 24000×30%=7200，扣让利后 3600
  expect(cur.daily[0].A.grossProfit).toBe(7200);
  expect(cur.daily[0].A.profit).toBe(3600);
  expect(cur.daily[0].B).toMatchObject({ orders: 440, revenue: 26400, discount: 3168 });
  expect(cur.daily[0].B.profit).toBe(4752); // 26400×30% − 3168
  // 幂等：同一天重复 tick 不重复记账
  ev(g, 'abDayTick(217); abDayTick(217); GAME.mut.abtest.dayTick()');
  expect(ev(g, 'abState().current.daily.length')).toBe(3);
  // 快进到结算日：7 天补齐并转待结算
  ev(g, 'GAME.mut.time.advanceDays(4)');
  expect(ev(g, 'abState().current.daily.length')).toBe(7);
  expect(ev(g, 'abState().current.status')).toBe('待结算');
  ev(g, 'abDayTick(221)');
  expect(ev(g, 'abState().current.daily.length')).toBe(7);
});

test('无实账的日子退门店当日账面并标明来历，不编增幅', () => {
  const g = newGame();
  ev(g, 'GAME.mut.abtest.start()');
  ev(g, 'GAME.mut.time.advanceDays(1)');
  const row = ev(g, 'abState().current.daily[0]');
  expect(row.source).toBe('store-snapshot');
  expect(row.A.revenue).toBe(20000); // 4 家 × 账面 ¥5,000
  expect(row.A.grossProfit).toBe(6000);
  // 单量按客单 ¥33 折算：每店 round(5000/33)=152 单，客单 5000/152≈32.89
  // A 让利/店 = 152×60%×min(15, 32.89×25%) ≈ 749.99
  expect(row.A.orders).toBe(608);
  expect(row.A.discount).toBeCloseTo(2999.96, 1);
  expect(row.B.discount).toBe(2400); // 20000×12%
  expect(row.B.profit).toBe(3600);
});

test('结算：未到期不可结算；到期按单店日均增量利润定胜负、落败归档、重复结算不重复记账', () => {
  const g = newGame();
  ev(g, 'GAME.mut.abtest.start()');
  injectDayStats(g, 100, 6000, 110, 6600);
  const early = ev(g, 'GAME.mut.abtest.settle()');
  expect(early.ok).toBe(false); expect(early.reason).toContain('还没试完');
  ev(g, 'GAME.mut.time.advanceDays(6)'); // 第 220 天，最后一日还没结束
  expect(ev(g, 'GAME.mut.abtest.settle().ok')).toBe(false);
  ev(g, 'GAME.mut.time.advanceDays(1)'); // 第 221 天 = 结算日
  const r = ev(g, 'GAME.mut.abtest.settle()');
  expect(r.ok).toBe(true);
  const res = r.result;
  expect(res.days).toBe(7);
  expect(res.A.orders).toBe(2800); expect(res.A.revenue).toBe(168000);
  expect(res.A.discount).toBe(25200); expect(res.A.profit).toBe(25200);
  expect(res.B.profit).toBe(33264);
  expect(res.A.perStoreDayProfit).toBe(900);   // 25200 ÷ 4 店 ÷ 7 天
  expect(res.B.perStoreDayProfit).toBe(1188);
  expect(res.A.baselineRevenue).toBe(140000);  // 开跑前账面 20000/天 × 7
  expect(res.A.baselineProfit).toBe(42000);
  expect(res.A.incrementalPerStoreDay).toBe(-600);  // 900 − 账面 1500
  expect(res.B.incrementalPerStoreDay).toBe(-312);
  expect(res.tie).toBe(false); expect(res.winner).toBe('B'); expect(res.recommended).toBe('B');
  expect(res.archivedLoser.plan).toBe('A');
  expect(ev(g, 'abState().current.status')).toBe('已结算');
  expect(ev(g, 'abState().history.length')).toBe(1);
  expect(ev(g, 'abState().history[0].archivedLoser.plan')).toBe('A');
  expect(ev(g, 'abState().history[0].winner')).toBe('B');
  const again = ev(g, 'GAME.mut.abtest.settle()');
  expect(again.ok).toBe(true); expect(again.already).toBe(true);
  expect(ev(g, 'abState().history.length')).toBe(1);
});

test('结算难分高下：增量利润差额 ≤5% 判差不多，仍推荐利润高者', () => {
  const g = newGame();
  ev(g, 'GAME.mut.abtest.start()');
  // A 店 100 单/¥6,000 → 利润/店/天 900；B 店 100 单/¥5,000 →
  // 毛利 1500 − 让利 600 = 900，两边增量同为 −600
  injectDayStats(g, 100, 6000, 100, 5000);
  ev(g, 'GAME.mut.time.advanceDays(7)');
  const r = ev(g, 'GAME.mut.abtest.settle()');
  expect(r.ok).toBe(true);
  expect(r.result.tie).toBe(true);
  expect(r.result.winner).toBeNull();
  expect(r.result.recommended).toBe('A');
  expect(r.result.archivedLoser.plan).toBe('B');
});

test('历史只留最近 12 次', () => {
  const g = newGame();
  ev(g, 'for (var i = 0; i < 12; i++) abState().history.push({ id: "old" + i })');
  ev(g, 'GAME.mut.abtest.start()');
  injectDayStats(g, 100, 6000, 110, 6600);
  ev(g, 'GAME.mut.time.advanceDays(7)');
  ev(g, 'GAME.mut.abtest.settle()');
  expect(ev(g, 'abState().history.length')).toBe(12);
  expect(ev(g, 'abState().history[0].id')).toBe('old1');
  expect(ev(g, 'abState().history[11].winner')).toBe('B');
});

test('推广：真扣 ¥15,000、14 天、活动记录真实、重复推广拒绝不扣、到期收尾', () => {
  const g = newGame();
  put(g, 'CAMPS', []);
  put(g, 'SIM', {});
  ev(g, 'GAME.mut.abtest.start()');
  injectDayStats(g, 100, 6000, 110, 6600);
  // 没结算不能推广
  expect(ev(g, 'GAME.mut.abtest.rollout("B").ok')).toBe(false);
  ev(g, 'GAME.mut.time.advanceDays(7)');
  ev(g, 'GAME.mut.abtest.settle()');
  expect(ev(g, 'GAME.mut.abtest.rollout("C").ok')).toBe(false);
  const cash0 = ev(g, 'GAME.sel.cash()');
  const r = ev(g, 'GAME.mut.abtest.rollout("B")');
  expect(r.ok).toBe(true);
  expect(ev(g, 'GAME.sel.cash()')).toBe(cash0 - 15000);
  const ro = ev(g, 'abState().rollout');
  expect(ro).toMatchObject({ plan: 'B', startDay: 221, endDay: 234, cost: 15000, ended: false });
  expect(ev(g, 'abState().current.status')).toBe('已推广');
  expect(ev(g, 'abState().history[0].rolloutPlan')).toBe('B');
  expect(g.CAMPS.length).toBe(1);
  expect(g.CAMPS[0][0]).toContain('全场8.8折 · 全部门店 · 还剩14天');
  expect(JSON.stringify(g.CAMPS[0])).not.toContain('客流加成生效');
  expect(ev(g, 'SIM._mktBoostUntil || 0')).toBe(0); // 不再同步旧开关，sim 直接乘 abTrafficFactor，避免叠加
  // 重复推广拒绝不扣
  const r2 = ev(g, 'GAME.mut.abtest.rollout("A")');
  expect(r2.ok).toBe(false);
  expect(ev(g, 'GAME.sel.cash()')).toBe(cash0 - 15000);
  // 推广没跑完不能开新一轮
  expect(ev(g, 'GAME.mut.abtest.start().ok')).toBe(false);
  // 到期：推进到推广结束次日
  ev(g, 'GAME.mut.time.advanceDays(14)'); // 第 235 天
  expect(ev(g, 'abState().rollout.ended')).toBe(true);
  expect(ev(g, 'abState().current')).toBeNull();
  // 到期后可开新一轮
  expect(ev(g, 'GAME.mut.abtest.start().ok')).toBe(true);
});

test('推广现金不足：写明余额与差额，不扣钱不留记录', () => {
  const g = newGame();
  ev(g, 'GAME.mut.abtest.start()');
  injectDayStats(g, 100, 6000, 110, 6600);
  ev(g, 'GAME.mut.time.advanceDays(7)');
  ev(g, 'GAME.mut.abtest.settle()');
  ev(g, 'GAME.state.money.cash = 10000');
  const r = ev(g, 'GAME.mut.abtest.rollout("B")');
  expect(r.ok).toBe(false);
  expect(r.reason).toContain('¥10,000'); expect(r.reason).toContain('¥5,000');
  expect(ev(g, 'GAME.sel.cash()')).toBe(10000);
  expect(ev(g, 'abState().rollout')).toBeNull();
  expect(ev(g, 'abState().current.status')).toBe('已结算');
});

test('都不用：结算后归档收起，不花钱，之后能再开始试', () => {
  const g = newGame();
  ev(g, 'GAME.mut.abtest.start()');
  expect(ev(g, 'GAME.mut.abtest.dismiss().ok')).toBe(false); // 还在试，不能收
  injectDayStats(g, 100, 6000, 110, 6600);
  ev(g, 'GAME.mut.time.advanceDays(7)');
  ev(g, 'GAME.mut.abtest.settle()');
  const cash0 = ev(g, 'GAME.sel.cash()');
  expect(ev(g, 'GAME.mut.abtest.dismiss().ok')).toBe(true);
  expect(ev(g, 'GAME.sel.cash()')).toBe(cash0);
  expect(ev(g, 'abState().current')).toBeNull();
  expect(ev(g, 'abState().history[0].rolloutPlan')).toBe('none');
  expect(ev(g, 'GAME.mut.abtest.start().ok')).toBe(true);
});

test('trafficFactor：实验期 A 店 1.10 / B 店 1.14 / 组外 1，推广期全店按所选方案', () => {
  const g = newGame();
  expect(ev(g, 'abTrafficFactor(1, 214)')).toBe(1);
  ev(g, 'GAME.mut.abtest.start()');
  const aId = ev(g, 'abState().current.storeIds.A[0]');
  const bId = ev(g, 'abState().current.storeIds.B[0]');
  expect(ev(g, `abTrafficFactor(${aId}, 214)`)).toBe(1.10);
  expect(ev(g, `abTrafficFactor({ id: ${bId} }, 220)`)).toBe(1.14);
  expect(ev(g, `abTrafficFactor(${aId}, 221)`)).toBe(1); // 实验结束
  expect(ev(g, 'abTrafficFactor(999, 214)')).toBe(1);
  injectDayStats(g, 100, 6000, 110, 6600);
  ev(g, 'GAME.mut.time.advanceDays(7)');
  ev(g, 'GAME.mut.abtest.settle()');
  ev(g, 'GAME.mut.abtest.rollout("A")'); // 选 A 推广：全店 1.10
  expect(ev(g, `abTrafficFactor(${bId}, 221)`)).toBe(1.10);
  expect(ev(g, 'abTrafficFactor(999, 234)')).toBe(1.10);
  expect(ev(g, 'abTrafficFactor(999, 235)')).toBe(1);
  expect(ev(g, 'GAME.mut.abtest.trafficFactor(999, 221)')).toBe(1.10);
});

test('旧档缺域与 restore：无 abtest 域可读、残缺字段补齐、_day 对齐、往返保留', () => {
  const g = newGame();
  ev(g, 'delete GAME.state.abtest');
  expect(() => ev(g, 'abRestore()')).not.toThrow();
  expect(ev(g, 'abState().current')).toBeNull();
  expect(ev(g, 'abState()._day')).toBe(214);
  expect(ev(g, 'GAME.mut.abtest.start().ok')).toBe(true);
  // 残缺旧档
  const g2 = newGame();
  ev(g2, 'GAME.state.abtest = { seq: 3 }; GAME.mut.time.advanceDays(2)');
  ev(g2, 'abRestore()');
  expect(ev(g2, 'abState().seq')).toBe(3);
  expect(ev(g2, 'abState().history.length')).toBe(0);
  expect(ev(g2, 'abState().rollout')).toBeNull();
  expect(ev(g2, 'abState()._day')).toBe(216);
  // 全量克隆往返：进行中的一轮读回来不丢，日账继续补
  const raw = ev(g, 'JSON.stringify(GAME.state.abtest)');
  const g3 = newGame();
  put(g3, '__raw', raw);
  ev(g3, 'GAME.state.abtest = JSON.parse(__raw); abRestore()');
  expect(ev(g3, 'abState().current.status')).toBe('进行中');
  expect(ev(g3, 'abState().current.storeIds.A.length')).toBe(4);
  ev(g3, 'GAME.mut.time.advanceDays(7)');
  expect(ev(g3, 'abState().current.daily.length')).toBe(7);
  expect(ev(g3, 'GAME.sel.abtestState().current.status')).toBe('待结算');
});

test('界面定稿文案：标题/说明/按钮/进行中/结果/推广齐全，无写死假结算', () => {
  const g = newGame();
  let html = ev(g, 'abCenterHTML()');
  expect(html).toContain('两种优惠，试试哪种更赚钱');
  expect(html).toContain('拿两组店各试一种优惠，试7天，看哪种多赚。A组：满60减15。B组：全场8.8折。启动要花¥8,000，主要是印海报、改收银牌价和培训店员。');
  expect(html).toContain('id="abStartBtn"');
  expect(html).toContain('开始试7天，花¥8,000');
  expect(html).toContain('id="abMsg"');
  ev(g, 'GAME.mut.abtest.start()');
  injectDayStats(g, 100, 6000, 110, 6600);
  ev(g, 'GAME.mut.time.advanceDays(2)');
  html = ev(g, 'abCenterHTML()');
  expect(html).toContain('正在试 · 第3天，还剩5天');
  expect(html).toContain('还没试完，先不下结论，免得看走眼');
  expect(html).toContain('已经记下 2 天的账');
  ev(g, 'GAME.mut.time.advanceDays(5)');
  html = ev(g, 'abCenterHTML()');
  expect(html).toContain('id="abSettleBtn"');
  ev(g, 'GAME.mut.abtest.settle()');
  html = ev(g, 'abCenterHTML()');
  expect(html).toContain('全场8.8折更赚钱');
  expect(html).toContain('id="abRolloutA"'); expect(html).toContain('id="abRolloutB"');
  expect(html).toContain('全部门店都用满60减15');
  expect(html).toContain('全部门店都用8.8折');
  expect(html).toContain('都不用，就这样');
  expect(html).toContain('花¥15,000，管14天，14天后自动停');
  for (const fake of ['9.4%', '18.6', '13.1%', '客流加成生效', '增量利润']) {
    expect(html).not.toContain(fake);
  }
  ev(g, 'GAME.mut.abtest.rollout("B")');
  html = ev(g, 'abCenterHTML()');
  expect(html).toContain('全部门店都上全场8.8折了，管14天');
  expect(html).toContain('还剩14天');
});

test('界面按钮：确认后才扣钱，取消不扣；推广确认写清 ¥15,000 管14天', () => {
  const g = newGame();
  const buttons = {};
  const mkBtn = () => ({ _fn: null, addEventListener(evName, fn) { this._fn = fn; }, click() { if (this._fn) this._fn(); } });
  const el = {
    innerHTML: '',
    querySelector(sel) {
      if (!this.innerHTML.includes('id="' + sel.slice(1) + '"')) return null;
      if (!buttons[sel]) buttons[sel] = mkBtn();
      return buttons[sel];
    },
  };
  put(g, '__el', el);
  const confirms = [];
  put(g, '__confirms', confirms);
  ev(g, 'window.confirm = function (t) { __confirms.push(t); return false; }');
  ev(g, 'abRenderCenter(__el)');
  buttons['#abStartBtn'].click();
  expect(confirms[0]).toContain('花¥8,000');
  expect(ev(g, 'GAME.sel.cash()')).toBe(200000); // 取消确认不扣钱
  expect(ev(g, 'abState().current')).toBeNull();
  ev(g, 'window.confirm = function (t) { __confirms.push(t); return true; }');
  ev(g, 'abRenderCenter(__el)');
  buttons['#abStartBtn'].click();
  expect(ev(g, 'GAME.sel.cash()')).toBe(200000 - 8000);
  injectDayStats(g, 100, 6000, 110, 6600);
  ev(g, 'GAME.mut.time.advanceDays(7)');
  ev(g, 'abRenderCenter(__el)');
  buttons['#abSettleBtn'].click();
  expect(ev(g, 'abState().current.status')).toBe('已结算');
  ev(g, 'abRenderCenter(__el)');
  buttons['#abRolloutB'].click();
  expect(confirms[confirms.length - 1]).toContain('花¥15,000，管14天');
  expect(confirms[confirms.length - 1]).toContain('14天后自动停');
  expect(ev(g, 'abState().rollout.plan')).toBe('B');
});
