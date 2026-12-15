/* twin v2.39 · 遗留收尾：债券票息接银行收紧 / 平台外卖单均乘定位客单 /
 * 顾客旅程摆法与家具摆放合并一套口径。
 * 默认开局数字不变：无收紧事件、没设计过的店，与从前一致。 */
import { test, expect } from 'vitest';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createGame, ev } from './harness.js';
import { createGameWithNewMods } from './newmods-harness.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const J = (g, code) => JSON.parse(ev(g, `JSON.stringify(${code})`));
function load(g, rel) {
  runInContext(fs.readFileSync(path.join(SB, rel), 'utf8'), g, { filename: rel });
}

/* ---------- 1. 债券票息接银行收紧 ---------- */
function bankGame() {
  const g = createGameWithNewMods();
  load(g, 'world/events.js');
  ev(g, 'gDay = 300; GAME.state.time.day = 300; GAME.state.money.cash = 20000000;');
  return g;
}

test('债券票息接银行收紧：新发上浮、存量票面不变、旧债券市价跌、过去恢复', () => {
  const g = bankGame();
  const base = J(g, 'bankBondQuote(3000000, 3)');
  expect(base.tightenBp).toBe(0);
  expect(base.tightenActive).toBe(false);
  // 收紧前先发一期存量债券
  const issued = J(g, "bankBondIssue({ amount: 3000000, years: 3 })");
  expect(issued.ok).toBe(true);
  expect(issued.bond.couponRate).toBe(base.couponRate);
  expect(issued.bond.tightenBpAtIssue).toBe(0);
  const priceBefore = ev(g, 'bankBondPrice(bankDeepState().bonds[0])');

  // 银行收紧发酵（严重度 2 → 新贷款上浮 100 个基点）；同日对比免行情漂移
  ev(g, 'gDay = 310; GAME.state.time.day = 310;');
  const base310 = J(g, 'bankBondQuote(3000000, 3)');
  expect(base310.tightenBp).toBe(0);
  ev(g, "wevSpawn('bank', { day: 300, severity: 2 })");
  expect(J(g, 'wevLoanPenalty()').rateAddBp).toBe(100);
  const q = J(g, 'bankBondQuote(3000000, 3)');
  expect(q.tightenBp).toBe(100);
  expect(q.tightenActive).toBe(true);
  expect(q.couponRate).toBeCloseTo(base310.couponRate + 0.01, 6); // 新发/续发同幅上浮
  expect(q.annualCoupon).toBe(Math.round(3000000 * q.couponRate));
  // 存量固定票息不变，付息口径不回头改
  const stock = J(g, 'bankDeepState().bonds[0]');
  expect(stock.couponRate).toBe(base.couponRate);
  // 新发利率走高，旧债券在市场上不值钱了
  expect(ev(g, 'bankBondPrice(bankDeepState().bonds[0])')).toBeLessThan(priceBefore);
  // 界面明示
  const html = ev(g, 'bankFinanceDeepHtml(bankReport())');
  expect(html).toContain('银行正收紧贷款');
  expect(html).toContain('已经发行的债券票面不变');

  // 收紧期真发一期：票面带上浮，台账明说
  const issued2 = J(g, "bankBondIssue({ amount: 2000000, years: 2 })");
  expect(issued2.ok).toBe(true);
  expect(issued2.bond.tightenBpAtIssue).toBe(100);
  expect(issued2.bond.couponRate).toBeCloseTo(J(g, 'bankBondQuote(2000000, 2)').couponRate, 6);
  const ledger = J(g, "bankStateData().ledger.filter(e => e.kind === '债券')");
  expect(ledger[ledger.length - 1].text).toContain('银行正收紧贷款');

  // 事件过去：新发报价恢复平常，已发两期票面都不动
  ev(g, 'GAME.state.worldEvents.active = [];');
  const q2 = J(g, 'bankBondQuote(3000000, 3)');
  expect(q2.tightenBp).toBe(0);
  expect(q2.couponRate).toBeCloseTo(base310.couponRate, 6);
  const bonds = J(g, 'bankDeepState().bonds');
  expect(bonds[0].couponRate).toBe(base.couponRate);
  expect(bonds[1].couponRate).toBe(issued2.bond.couponRate);
  expect(ev(g, 'bankFinanceDeepHtml(bankReport())')).not.toContain('银行正收紧贷款');
});

/* ---------- 2. 平台外卖单均乘定位客单 ---------- */
function platGame() {
  const g = createGame();
  load(g, 'delivery.js');
  load(g, 'competition/rivals.js');
  load(g, 'storeops/storeops.js');
  load(g, 'platform/platforms.js');
  ev(g, `GAME.state.stores.list = [
    { id: 1, name: '行无疆·广州1店', city: '广州', zone: '珠江新城', kind: '茶楼', mgr: '马俊杰',
      area: 180, seats: 60, health: 92, rating: 4.6, status: '营业中', cert: '齐全', revenue: 5800 },
    { id: 2, name: '行无疆·上海1店', city: '上海', zone: '陆家嘴', kind: '快餐', mgr: '赵明轩',
      area: 260, seats: 80, health: 74, rating: 4.3, status: '营业中', cert: '齐全', revenue: 6200 },
  ]; GAME.mut.platforms.signContract('meituan', {});`);
  return g;
}
const PREMIUM_DESIGN = `{ position:'premium', style:'simple', furniture:'standard', kitchenGear:'basic', flow:'current',
  layout:{ dine:55, kitchen:25, room:10, take:10 } }`; // 定位客单 1.35，其余全 1

test('平台单均乘定位客单：与堂食同一系数，没设计的店照旧，防双计', () => {
  const g = platGame();
  // 没设计过：系数 1，单均照旧（显式金额原样进账）
  const o0 = J(g, "platRecordOrder(1, 'meituan', { amount: 100, distKm: 2 })");
  expect(o0.designTicketFactor).toBe(1);
  expect(o0.baseAmount).toBe(100);
  expect(o0.amount).toBe(100); // 双价默认 0%

  // 1 号店定高端定位：堂食客单系数 1.35，平台单均同乘
  ev(g, `GAME.state.stores.list[0].design = ${PREMIUM_DESIGN};`);
  expect(ev(g, 'storeDesignTicketFactor(GAME.state.stores.list[0])')).toBeCloseTo(1.35, 6);
  const o1 = J(g, "platRecordOrder(1, 'meituan', { amount: 100, distKm: 2 })");
  expect(o1.designTicketFactor).toBeCloseTo(1.35, 6);
  expect(o1.baseAmount).toBe(135);
  expect(o1.amount).toBe(135);
  // 应收/抽佣跟着单均走真账，结算批次同额累计
  expect(o1.merchantReceivable).toBe(135);
  expect(o1.netReceivable).toBe(o1.merchantReceivable - o1.techFee - o1.fulfillFee - o1.dispatchFee);
  // 无指定金额的单均（平台流生成口径）也乘
  const o2 = J(g, "platRecordOrder(1, 'meituan', { distKm: 2 })");
  expect(o2.baseAmount).toBeGreaterThanOrEqual(Math.round(25 * 1.35));
  expect(o2.baseAmount).toBeLessThanOrEqual(Math.round(41 * 1.35));
  // 2 号店没设计：照旧
  const o3 = J(g, "platRecordOrder(2, 'meituan', { amount: 100, distKm: 2 })");
  expect(o3.designTicketFactor).toBe(1);
  expect(o3.baseAmount).toBe(100);
  // 防双计：调用方已算进定位客单时不再乘第二遍
  const o4 = J(g, "platRecordOrder(1, 'meituan', { amount: 135, distKm: 2, ticketFactorApplied: true })");
  expect(o4.designTicketFactor).toBe(1);
  expect(o4.baseAmount).toBe(135);
  // 快餐定位压客单：单均跟着降
  ev(g, `GAME.state.stores.list[1].design = { position:'fast', style:'simple', furniture:'standard',
    kitchenGear:'basic', flow:'current', layout:{ dine:55, kitchen:25, room:10, take:10 } };`);
  const o5 = J(g, "platRecordOrder(2, 'meituan', { amount: 100, distKm: 2 })");
  expect(o5.designTicketFactor).toBeCloseTo(0.9, 6);
  expect(o5.baseAmount).toBe(90);
});

/* ---------- 3. 摆法与家具摆放一套口径 ---------- */
function layoutGame() {
  const g = createGame();
  load(g, 'storeops/storeops.js');
  load(g, 'customer/customers.js');
  ev(g, `GAME.state.stores.list = [
    { id: 1, name: '行无疆·广州1店', city: '广州', zone: '珠江新城', kind: '茶楼', mgr: '马俊杰',
      area: 180, seats: 60, health: 92, rating: 4.6, status: '营业中', cert: '齐全', revenue: 5800 },
  ]; GAME.mut.money.earn(2000000, '摆法合并测试注资');`);
  return g;
}
const designWith = (furniture) => `{ position:'casual', style:'warm', furniture:'${furniture}', kitchenGear:'basic',
  flow:'current', layout:{ dine:55, kitchen:25, room:10, take:10 }, doneDay: 214, cost: 84000 }`;

test('摆法一套：没设计的店照旧，设计过的店按家具摆放算时长与好恶', () => {
  const g = layoutGame();
  const s = 'GAME.state.stores.list[0]';
  expect(ev(g, `custJourneyLayoutOf(${s})`)).toBe('standard');
  expect(ev(g, `custJourneyMealMin(${s})`)).toBe(35);
  expect(ev(g, `custJourneyTargetAdj(${s}, 'family')`)).toBe(0);
  // 旅程页改大桌：没设计的店照旧生效
  const r = J(g, "custJourneySetLayout(1, 'family')");
  expect(r.ok).toBe(true);
  expect(r.furniture).toBeNull();
  expect(ev(g, `custJourneyMealMin(${s})`)).toBe(42);
  expect(ev(g, `custJourneyTargetAdj(${s}, 'family')`)).toBeCloseTo(2.5, 6);

  // 后来设计成紧凑多座：摆法以家具为准，大桌好恶不再叠加
  ev(g, `${s}.design = ${designWith('dense')};`);
  expect(ev(g, `custJourneyLayoutOf(${s})`)).toBe('compact');
  expect(ev(g, `custJourneyMealMin(${s})`)).toBe(29);
  expect(ev(g, `custJourneyTargetAdj(${s}, 'family')`)).toBeCloseTo(-2, 6); // 只算紧凑一份
  expect(ev(g, `custJourneyTargetAdj(${s}, 'office')`)).toBeCloseTo(1.5, 6);
  // 展示读数同一摆法
  const d = J(g, 'custJourneyData(1)');
  expect(d.layout).toBe('compact');
  expect(d.mealMin).toBe(29);
  expect(d.furniture).toBe('dense');
  expect(d.furnitureName).toBe('紧凑多座');
  // 懒补齐：旅程条目的旧摆桌被记到新样子上，座位基数重新起算
  ev(g, 'custState();');
  const j = J(g, 'GAME.state.customers.journey.stores[1]');
  expect(j.layout).toBe('compact');
  expect(j.baseSeats).toBe(60);
  expect(j.tablesNet).toBe(0);
});

test('摆法一套：旅程页改摆桌同步换家具与座位，设计报价明示用餐时长', () => {
  const g = layoutGame();
  const s = 'GAME.state.stores.list[0]';
  ev(g, `${s}.design = ${designWith('dense')}; ${s}.seats = 71;`); // 60×1.18≈71
  expect(ev(g, `custJourneyMealMin(${s})`)).toBe(29);
  // 旅程页改大桌分区：家具换卡座，座位按密度 0.95/1.18 同比例收
  const cash0 = ev(g, 'GAME.state.money.cash');
  const r = J(g, "custJourneySetLayout(1, 'family')");
  expect(r.ok).toBe(true);
  expect(r.furniture).toBe('booth');
  expect(ev(g, `${s}.design.furniture`)).toBe('booth');
  expect(r.seats).toBe(Math.round(71 * 0.95 / 1.18));
  expect(ev(g, `${s}.seats`)).toBe(r.seats);
  expect(ev(g, `custJourneyMealMin(${s})`)).toBe(42);
  expect(ev(g, 'GAME.state.money.cash')).toBe(cash0 - r.cost); // 改摆桌真扣钱
  // 来客/客单随新家具走（卡座 1.02/1.06 × 温馨木质 1.02/1.00）
  expect(ev(g, `storeDesignTrafficFactor(${s})`)).toBeCloseTo(1.02 * 1.02, 4);
  expect(ev(g, `storeDesignTicketFactor(${s})`)).toBeCloseTo(1.06, 4);
  // 已经是这个摆法：拒绝且不动钱
  expect(J(g, "custJourneySetLayout(1, 'family')").ok).toBe(false);
  // 设计报价明示一桌坐多久，与旅程同一张表
  const plan = J(g, `storeDesignPlan(1, { position:'casual', style:'warm', furniture:'bar', kitchenGear:'basic',
    flow:'current', layout:{ dine:55, kitchen:25, room:10, take:10 } })`);
  expect(plan.mealMin).toBe(29); // 吧台长桌 = 小桌快进快出
  expect(ev(g, `custJourneyFurnitureMealMin('sparse')`)).toBe(42);
  expect(ev(g, `custJourneyFurnitureMealMin('standard')`)).toBe(35);
  // 旅程面板明示摆法跟着店面样子走
  const html = ev(g, 'custJourneyHTML()');
  expect(html).toContain('大桌分区');
  expect(html).toContain('在这里改摆桌，店里的桌椅也一起换');
});

test('摆法旧档迁移：两套冲突时以家具为准，只算一遍，旧档可读', () => {
  const g = layoutGame();
  const s = 'GAME.state.stores.list[0]';
  // 旧档：设计了宽松舒适，旅程还停在小桌拼桌，且加过两张桌
  ev(g, `${s}.design = ${designWith('sparse')}; ${s}.seats = 51;
    custState();
    GAME.state.customers.journey.stores[1] = Object.assign(custJourneyOf(${s}),
      { layout: 'compact', baseSeats: 60, tablesNet: 2 });`);
  // 效果先按家具走（宽松=大桌慢慢吃），不叠加小桌一份
  expect(ev(g, `custJourneyLayoutOf(${s})`)).toBe('family');
  expect(ev(g, `custJourneyMealMin(${s})`)).toBe(42);
  expect(ev(g, `custJourneyTargetAdj(${s}, 'office')`)).toBeCloseTo(-1, 6);
  // 读档补齐后条目对齐新样子
  ev(g, 'custState();');
  const j = J(g, 'GAME.state.customers.journey.stores[1]');
  expect(j.layout).toBe('family');
  expect(j.baseSeats).toBe(51);
  expect(j.tablesNet).toBe(0);
  expect(j.note).toContain('桌子摆法跟着新样子走');
  // 没设计、没旅程条目的旧档：一切照旧
  const g2 = layoutGame();
  expect(ev(g2, 'custJourneyMealMin(GAME.state.stores.list[0])')).toBe(35);
  expect(J(g2, 'custJourneyData(1)').furniture).toBeNull();
});
