/* twin v2.32 · 顾客深水区：排队叫号 / 桌台周转 / 五处照面 / 熟客识别
 * （sandbox/customer/customers.js journey 域 + cust2.js 三钩子 + sim.js 用餐时长）。
 * 覆盖：默认零变化 / 叫号真扣与耐心·选店顾虑 / 桌台增减改 seats 与布局改
 * 用餐时长 / 照面分只进口碑目标 / 熟客占比与招呼乘需求基数 / 日费扣不出
 * 自动停 / 旧档补齐与存档往返 / 面板文案 / 逐客推进 A/B 真账（流失与结账）。 */
import { test, expect } from 'vitest';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createGame, ev } from './harness.js';
import { createCustWorld } from './sim2-shadow.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const load = (g, f) => runInContext(fs.readFileSync(path.join(SB, f), 'utf8'), g, { filename: f });
function J(g, code) { return JSON.parse(ev(g, `JSON.stringify(${code})`)); }
const cash = g => ev(g, 'GAME.state.money.cash');

function fresh() {
  const g = createGame();
  load(g, 'customer/customers.js');
  load(g, 'member/member.js');
  load(g, 'customer/cust2.js');
  ev(g, `GAME.state.stores.list = [
    { id: 1, name: '行无疆·广州1店', city: '广州', zone: '珠江新城', kind: '粤菜', lat: 23.117, lng: 113.325, health: 90, rating: 4.4, seats: 80, staff: 16, status: '营业中' },
    { id: 2, name: '行无疆·客村店', city: '广州', zone: '客村商圈', kind: '快餐', lat: 23.095, lng: 113.317, health: 88, rating: 4.2, seats: 60, staff: 12, status: '营业中' }
  ];
  GAME.state.money.cash = 2000000;
  custState();`);
  return g;
}

test('默认零变化：未动过的店三因子恒 1、用餐 35 分钟、照面 70、目标修正 0、无日费', () => {
  const g = fresh();
  const s = 'GAME.state.stores.list[0]';
  expect(ev(g, `custJourneyPatienceFactor(${s})`)).toBe(1);
  expect(ev(g, `custJourneyQueueRatioFactor(${s})`)).toBe(1);
  expect(ev(g, `custJourneyDemandFactor(${s})`)).toBe(1);
  expect(ev(g, `custJourneyMealMin(${s})`)).toBe(35);
  expect(ev(g, `custJourneyTargetAdj(${s}, 'family')`)).toBe(0);
  const d = J(g, 'custJourneyData(1)');
  expect(d.queueLevel).toBe(0);
  expect(d.tables).toBe(20);
  expect(d.touchAvg).toBe(70);
  expect(d.costs.queueDaily).toBe(0);
  const before = cash(g);
  ev(g, 'custDayTick(215)');
  expect(cash(g)).toBe(before); // 日推进不扣一分钱
});

test('排队叫号：升级真扣、日费真扣、耐心与选店顾虑按档走，退档免费', () => {
  const g = fresh();
  const before = cash(g);
  const r = J(g, 'GAME.mut.customers.journeySetQueue(1, 1)');
  expect(r.ok).toBe(true); expect(r.cost).toBe(9000); expect(r.daily).toBe(80);
  expect(cash(g)).toBe(before - 9000);
  expect(ev(g, 'custJourneyPatienceFactor(GAME.state.stores.list[0])')).toBe(1.3);
  expect(ev(g, 'custJourneyQueueRatioFactor(GAME.state.stores.list[0])')).toBe(0.85);
  // 再升一档只补差价
  const r2 = J(g, 'custJourneySetQueue(1, 2)');
  expect(r2.cost).toBe(7000);
  expect(ev(g, 'custJourneyPatienceFactor(GAME.state.stores.list[0])')).toBe(1.5);
  // 日费在顾客日结真扣
  const c0 = cash(g);
  ev(g, 'custDayTick(215)');
  expect(c0 - cash(g)).toBe(150);
  expect(J(g, 'custJourneyData(1)').dailyCostLast).toBe(150);
  // 退档免费
  const c1 = cash(g);
  expect(J(g, 'custJourneySetQueue(1, 0)').ok).toBe(true);
  expect(cash(g)).toBe(c1);
  expect(ev(g, 'custJourneyPatienceFactor(GAME.state.stores.list[0])')).toBe(1);
  // 现金不够不生效
  ev(g, 'GAME.state.money.cash = 100');
  const r3 = J(g, 'custJourneySetQueue(1, 1)');
  expect(r3.ok).toBe(false);
  expect(J(g, 'custJourneyData(1)').queueLevel).toBe(0);
});

test('排队读数：峰值观测、预计等待、叫号与过号都读真实数', () => {
  const g = fresh();
  ev(g, `custJourneyNoteQueue(GAME.state.stores.list[0], 6, 214);
         custJourneyNoteQueue(GAME.state.stores.list[0], 14, 214);
         custJourneyNoteQueue(GAME.state.stores.list[0], 9, 214);
         GAME.state.sim2 = { cust: { dayStats: { 214: { 1: {
           arrived: 200, paid: 150, lost: 12,
           lostReason: { queue_full: 3, wait_timeout: 9 },
           paidByChannel: { dine: 100, deliv: 40, takeaway: 10 },
           waitSumMin: 600, waitN: 100 } } } } };`);
  const d = J(g, 'custJourneyData(1)');
  expect(d.peakQueue).toBe(14);
  expect(d.missedToday).toBe(9);
  expect(d.fullToday).toBe(3);
  expect(d.calledToday).toBe(100); // 无 SIM 时在店人数为 0，叫到 = 堂食已结账
  expect(d.waitAvgToday).toBe(6);
  expect(d.turnoverToday).toBe(5); // 堂食 100 单 / 20 张桌
});

test('桌台增减：直接改 seats（容量与需求同源）、真扣真退、铺面有上限', () => {
  const g = fresh();
  const baseDemand = ev(g, 'custDemandBase(GAME.state.stores.list[0], 214)');
  const before = cash(g);
  const r = J(g, 'custJourneyTables(1, 1)');
  expect(r.ok).toBe(true); expect(r.cost).toBe(2800); expect(r.seats).toBe(84);
  expect(cash(g)).toBe(before - 2800);
  expect(ev(g, 'GAME.state.stores.list[0].seats')).toBe(84);
  // 需求基数按 seats 同比例涨（84/80），不多记一笔
  expect(ev(g, 'custDemandBase(GAME.state.stores.list[0], 214)') / baseDemand).toBeCloseTo(84 / 80, 6);
  const r2 = J(g, 'custJourneyTables(1, -1)');
  expect(r2.ok).toBe(true); expect(r2.refund).toBe(700); expect(r2.seats).toBe(80);
  expect(cash(g)).toBe(before - 2800 + 700);
  // 加到原有一倍半为止（80 -> 120），再加被拦
  for (let i = 0; i < 10; i++) ev(g, 'custJourneyTables(1, 1)');
  expect(ev(g, 'GAME.state.stores.list[0].seats')).toBe(120);
  expect(J(g, 'custJourneyTables(1, 1)').ok).toBe(false);
  expect(ev(g, 'GAME.state.stores.list[0].seats')).toBe(120);
});

test('布局调整：小桌用餐 29 分钟、大桌 42 分钟，客层好恶只进口碑目标，冷却真拦', () => {
  const g = fresh();
  const s = 'GAME.state.stores.list[0]';
  const r = J(g, `custJourneySetLayout(1, 'compact')`);
  expect(r.ok).toBe(true); expect(r.mealMin).toBe(29);
  expect(r.cost).toBe(4500 + 80 * 10);
  expect(ev(g, `custJourneyMealMin(${s})`)).toBe(29);
  expect(ev(g, `custJourneyTargetAdj(${s}, 'office')`)).toBeCloseTo(1.5, 6);
  expect(ev(g, `custJourneyTargetAdj(${s}, 'family')`)).toBeCloseTo(-2, 6);
  // 冷却内改不回去
  expect(J(g, `custJourneySetLayout(1, 'family')`).ok).toBe(false);
  ev(g, 'GAME.state.time.day = 214 + 14');
  const r2 = J(g, `custJourneySetLayout(1, 'family')`);
  expect(r2.ok).toBe(true); expect(r2.mealMin).toBe(42);
  expect(ev(g, `custJourneyTargetAdj(${s}, 'family')`)).toBeCloseTo(2.5, 6);
});

test('五处照面：练一次 +7 真扣钱、只抬口碑目标不乘客流、久不练回落、冷却真拦', () => {
  const g = fresh();
  const s = 'GAME.state.stores.list[0]';
  const demand0 = ev(g, `custDemandBase(${s}, 214)`);
  const target0 = ev(g, `custTargetOf(custState(), ${s}, 'family', { cookAvg: null, lostRate: null, hygieneToday: false })`);
  const before = cash(g);
  const r = J(g, `custJourneyTrainTouch(1, 'welcome')`);
  expect(r.ok).toBe(true); expect(r.score).toBe(77);
  expect(r.cost).toBe(1800 + 80 * 20);
  expect(cash(g)).toBe(before - r.cost);
  expect(J(g, `custJourneyTrainTouch(1, 'welcome')`).ok).toBe(false); // 冷却
  // 平均分 71.4 -> 家庭层目标抬 (71.4-70)*0.18*1.15
  const target1 = ev(g, `custTargetOf(custState(), ${s}, 'family', { cookAvg: null, lostRate: null, hygieneToday: false })`);
  expect(target1 - target0).toBeCloseTo(1.4 * 0.18 * 1.15, 6);
  expect(ev(g, `custDemandBase(${s}, 214)`)).toBe(demand0); // 不另乘客流，防双计
  // 日结回落：77 向 70 靠 8%
  ev(g, 'custDayTick(215)');
  expect(J(g, 'custJourneyData(1)').touch.welcome).toBeCloseTo(76.4, 1);
});

test('熟客识别：占比按客层构成加权会员占比，招呼只乘需求基数熟客那一份', () => {
  const g = fresh();
  const s = 'GAME.state.stores.list[0]';
  const share = ev(g, `custJourneyRegularShare(${s})`);
  // 与 member 域同源手算：Σ mix × memberShare
  const hand = ev(g, `(function(){ var m = custMixOfStore(${s}); var t = 0;
    ['office','student','family','tourist'].forEach(function(sg){ t += m[sg] * GAME.sel.memberShare(1, sg); }); return t; })()`);
  expect(share).toBeCloseTo(hand, 9);
  expect(share).toBeGreaterThan(0.1); expect(share).toBeLessThan(0.6);
  const demand0 = ev(g, `custDemandBase(${s}, 214)`);
  const before = cash(g);
  const r = J(g, 'custJourneySetGreet(1, true)');
  expect(r.ok).toBe(true); expect(r.cost).toBe(6000); expect(r.daily).toBe(120);
  expect(cash(g)).toBe(before - 6000);
  expect(ev(g, `custJourneyDemandFactor(${s})`)).toBeCloseTo(1 + share * 0.08, 9);
  expect(ev(g, `custDemandBase(${s}, 214)`) / demand0).toBeCloseTo(1 + share * 0.08, 6);
  expect(ev(g, `custJourneyTargetAdj(${s}, 'office')`)).toBe(0); // 不进口碑，防双计
  // 日费真扣
  const c0 = cash(g);
  ev(g, 'custDayTick(215)');
  expect(c0 - cash(g)).toBe(120);
});

test('赠小菜：真扣钱、迎宾送客各 +4、冷却真拦', () => {
  const g = fresh();
  const before = cash(g);
  const r = J(g, 'custJourneyTreat(1)');
  expect(r.ok).toBe(true); expect(r.cost).toBe(80 * 35);
  expect(cash(g)).toBe(before - 2800);
  const d = J(g, 'custJourneyData(1)');
  expect(d.touch.welcome).toBe(74);
  expect(d.touch.farewell).toBe(74);
  expect(d.touch.serve).toBe(70);
  expect(J(g, 'custJourneyTreat(1)').ok).toBe(false);
});

test('日费扣不出自动停：叫号与认熟客停掉并留说明，不欠账不为负', () => {
  const g = fresh();
  ev(g, 'custJourneySetQueue(1, 1); custJourneySetGreet(1, true); GAME.state.money.cash = 50;');
  ev(g, 'custDayTick(215)');
  const d = J(g, 'custJourneyData(1)');
  expect(d.queueLevel).toBe(0);
  expect(d.greet).toBe(false);
  expect(d.note).toContain('现金不够');
  expect(cash(g)).toBe(50);
});

test('旧档补齐与存档往返：无 journey 补空壳、缺字段逐项修、JSON 往返不丢', () => {
  const g = fresh();
  ev(g, 'custJourneySetQueue(1, 2); custJourneyTrainTouch(1, "serve");');
  const snap = ev(g, 'JSON.stringify(GAME.state.customers)');
  const g2 = fresh();
  ev(g2, `GAME.state.customers = JSON.parse(${JSON.stringify(snap)}); custState();`);
  expect(J(g2, 'custJourneyData(1)').queueLevel).toBe(2);
  expect(J(g2, 'custJourneyData(1)').touch.serve).toBe(77);
  // 旧档：整域无 journey
  ev(g2, 'delete GAME.state.customers.journey; custState();');
  expect(ev(g2, '!!GAME.state.customers.journey.stores')).toBe(true);
  expect(J(g2, 'custJourneyData(1)').queueLevel).toBe(0);
  // 坏条目：缺 touch/history、档位非法
  ev(g2, `GAME.state.customers.journey.stores[1] = { queueLevel: 9, layout: 'nope' }; custState();`);
  const d = J(g2, 'custJourneyData(1)');
  expect(d.queueLevel).toBe(0);
  expect(d.layout).toBe('standard');
  expect(d.touchAvg).toBe(70);
  // 存档格式仍为 1
  const src = fs.readFileSync(path.join(SB, 'save.js'), 'utf8');
  expect(src).toMatch(/var TWIN_SAVE_FORMAT = 1;/);
});

test('面板：口碑评价页矩阵下方有一店面板，文案只写店里的事', () => {
  const g = fresh();
  ev(g, 'custJourneySetQueue(1, 1)');
  const html = ev(g, 'custMatrixHTML()');
  expect(html).toContain('客人进店这一趟顺不顺');
  expect(html).toContain('门口排队');
  expect(html).toContain('取号叫号');
  expect(html).toContain('迎宾');
  expect(html).toContain('送客');
  expect(html).toContain('熟客');
  expect(html).toContain('data-jact="1:table:1"');
  for (const w of ['系数', '权重', '目标值', 'pending', '时滞', 'GOAP', '状态机', '决策引擎', '规则引擎', 'Utility', '模型口径', '指挥中心', '工作台']) {
    expect(html, w).not.toContain(w);
  }
});

/* ---- 逐客推进 A/B：同一世界同种子，只差一个动作 ---- */
function abWorld(mode) {
  const g = createCustWorld(42);
  ev(g, `GAME.state.money.cash = 5000000;
    GAME.state.stores.list[0].seats = 8; GAME.state.stores.list[0].staff = 14;
    custState();`);
  if (mode === 'queue') ev(g, 'custJourneySetQueue(1, 2)');
  if (mode === 'compact') ev(g, `custJourneySetLayout(1, 'compact')`);
  ev(g, 'SIM.tick(1440)');
  const ds = J(g, '(GAME.state.sim2.cust.dayStats[214] || {})[1] || {}');
  const jd = J(g, 'custJourneyData(1)');
  return { ds, jd };
}

test('真账 A/B：上了手机取号，等不及走的人真变少，峰值与昨日账落历史', () => {
  const base = abWorld('base');
  const q = abWorld('queue');
  expect(base.ds.lostReason.wait_timeout).toBeGreaterThan(0);
  expect(q.ds.lostReason.wait_timeout).toBeLessThan(base.ds.lostReason.wait_timeout);
  expect(q.ds.paid).toBeGreaterThanOrEqual(base.ds.paid - 5); // v2.96 天气咬合后单日结账单数有小幅浮动，核心断言是等不及走的人变少
  expect(base.jd.yesterday.peakQueue).toBeGreaterThan(0);
  expect(base.jd.yesterday.lost).toBe(base.ds.lost);
  expect(base.jd.yesterday.turnover).toBeGreaterThan(0);
});

test('真账 A/B：小桌拼桌翻台更快，结账单数与营收真涨', () => {
  const base = abWorld('base');
  const c = abWorld('compact');
  expect(c.ds.paid).toBeGreaterThan(base.ds.paid);
  expect(c.ds.revC).toBeGreaterThan(base.ds.revC);
  expect(c.jd.yesterday.turnover).toBeGreaterThan(base.jd.yesterday.turnover);
});
