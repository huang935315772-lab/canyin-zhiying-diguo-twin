/* v2.20 多品牌深测（系统组+代码组A）：品牌账真账（批钱真扣 / 审批入账
 * 不双扣 / 花钱先花品牌账差额补付 / 失败零副作用）、档口试点真实日账
 * （读借档口的店当日单量与客层、逐日补记幂等、食安投诉真计数、账不够
 * 标 shortfall）、裁决三分支（再观察7天最多2回 / 换店再试限1次 /
 * 牌子先收着）、首店筹备金 ¥180,000 真扣与到期、负责人一人一牌与
 * 候选人、旧档缺 funded/ledger、近况卡按钮与文案。
 * 加载方式同 v15-brands.selfcheck.mjs。 */
import { test, expect } from 'vitest';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createGame, ev } from './harness.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const BRANDS_SRC = fs.readFileSync(path.join(SB, 'brands', 'brands.js'), 'utf8');
function newGame(cash = 5000000) {
  const g = createGame();
  runInContext(BRANDS_SRC, g, { filename: 'brands.js' });
  ev(g, 'seedTalent()');
  ev(g, `GAME.state.money.cash = ${cash};
    GAME.state.stores.list = [
      { id: 1, name: '行无疆·广州1店', city: '广州', kind: '粉面', revenue: 5200, health: 90, rating: 4.6, status: '营业中' },
      { id: 2, name: '行无疆·广州2店', city: '广州', kind: '快餐', revenue: 6100, health: 88, rating: 4.5, status: '营业中', brandId: 'main' }
    ];`);
  return g;
}
const cash = g => ev(g, 'GAME.state.money.cash');
const brand = (g, id) => ev(g, `GAME.sel.brandById('${id}')`);
const headId = (g, n = 0) => ev(g, `GAME.mut.brands.headCandidates(20)[${n}].id`);
function propose(g, opts = {}) {
  const o = Object.assign({ kind: '茶饮', name: '青禾茶饮', hostStoreId: 1, headEmpId: headId(g), budget: 60000 }, opts);
  const r = ev(g, `GAME.mut.brands.propose(${JSON.stringify(o)})`);
  if (!r.ok) throw new Error('propose failed: ' + JSON.stringify(r));
  return r.brand.id;
}
function feedSamples(g, id, sample, days = 21, startDay = 214) {
  for (let i = 0; i < days; i++) {
    ev(g, `GAME.mut.brands.pilotRecord('${id}', ${JSON.stringify(Object.assign({ day: startDay + i }, sample))})`);
  }
}

test('批钱真账：approveSeed 真扣现金入品牌账，再批一笔真扣，超上限与现金不够都零副作用', () => {
  const g = newGame();
  const id = propose(g, { budget: 30000 });
  const cash0 = cash(g);
  const ap = ev(g, `GAME.mut.brands.approveSeed('${id}')`);
  expect(ap.ok).toBe(true);
  expect(cash(g)).toBe(cash0 - 30000);
  let b = brand(g, id);
  expect(b.budget.approved).toBe(30000);
  expect(b.budget.funded).toBe(30000);
  expect(b.budget.stageCap).toBe(60000);
  expect(b.budget.ledger).toHaveLength(1);
  expect(b.budget.ledger[0].type).toBe('批钱到账');
  expect(ev(g, `GAME.sel.brandBudget('${id}').available`)).toBe(30000);
  // 再批一笔：真扣现金
  const r = ev(g, `GAME.mut.brands.allocateBudget('${id}', 20000, 'pilot')`);
  expect(r.ok).toBe(true); expect(r.fromCash).toBe(20000);
  expect(cash(g)).toBe(cash0 - 50000);
  expect(brand(g, id).budget.funded).toBe(50000);
  // 超档口试点上限 ¥60,000：拒绝且账不动
  const snap = JSON.stringify(brand(g, id).budget);
  const over = ev(g, `GAME.mut.brands.allocateBudget('${id}', 20000, 'pilot')`);
  expect(over.ok).toBe(false);
  expect(cash(g)).toBe(cash0 - 50000);
  expect(JSON.stringify(brand(g, id).budget)).toBe(snap);
  // 还在试点就想批首店的钱：拒绝
  expect(ev(g, `GAME.mut.brands.allocateBudget('${id}', 10000, 'first').ok`)).toBe(false);
  // 现金不够：拒绝且账不动
  ev(g, 'GAME.state.money.cash = 5000');
  const poor = ev(g, `GAME.mut.brands.allocateBudget('${id}', 10000, 'pilot')`);
  expect(poor.ok).toBe(false); expect(poor.reason).toContain('现金不够');
  expect(cash(g)).toBe(5000);
  expect(JSON.stringify(brand(g, id).budget)).toBe(snap);
});

test('审批入账不双扣：fromApproval 只入账；execAppr 执行只扣一次现金；驳回落已驳回；approveSeed 幂等', () => {
  const g = newGame();
  const id = propose(g);
  const cash0 = cash(g);
  const ap = ev(g, `GAME.mut.brands.approveSeed('${id}', { fromApproval: true })`);
  expect(ap.ok).toBe(true);
  expect(cash(g)).toBe(cash0); // 审批执行已扣，这里不双扣
  expect(brand(g, id).budget.funded).toBe(60000);
  expect(brand(g, id).budget.ledger[0].fromApproval).toBe(true);
  // 幂等：再调一次钱和账都不动
  const again = ev(g, `GAME.mut.brands.approveSeed('${id}', { fromApproval: true })`);
  expect(again.ok).toBe(true); expect(again.already).toBe(true);
  expect(cash(g)).toBe(cash0);
  expect(brand(g, id).budget.funded).toBe(60000);
  expect(brand(g, id).budget.ledger).toHaveLength(1);

  // 走审批中心执行：现金只扣一次，钱到品牌账
  const g2 = newGame();
  const id2 = propose(g2, { name: '云汀茶饮' });
  const cash2 = cash(g2);
  ev(g2, `var __a = APPR.find(a => a.brandId === '${id2}'); __a.status = '已批准'; execAppr(__a.id);`);
  expect(cash(g2)).toBe(cash2 - 60000);
  expect(brand(g2, id2).approvalStatus).toBe('已批准');
  expect(brand(g2, id2).budget.funded).toBe(60000);
  expect(brand(g2, id2).projId).not.toBeNull();

  // 驳回：品牌落已驳回，之后批不了钱
  const g3 = newGame();
  const id3 = propose(g3, { name: '拾光茶站' });
  ev(g3, `var __a3 = APPR.find(a => a.brandId === '${id3}'); apprAct(__a3.id, 'reject', '先不做');`);
  expect(brand(g3, id3).approvalStatus).toBe('已驳回');
  expect(ev(g3, `GAME.mut.brands.approveSeed('${id3}', { fromApproval: true }).ok`)).toBe(false);
  expect(brand(g3, id3).budget.funded).toBe(0);
});

test('花钱先花品牌账、差额才补现金；补不起零副作用；花超上限一成钱停住', () => {
  const g = newGame();
  const id = propose(g);
  ev(g, `GAME.mut.brands.approveSeed('${id}')`);
  const cash0 = cash(g);
  const s1 = ev(g, `GAME.mut.brands.spendBudget('${id}', 10000, '档口设备')`);
  expect(s1.ok).toBe(true);
  expect(s1.fromBrandAccount).toBe(10000); expect(s1.fromCash).toBe(0);
  expect(cash(g)).toBe(cash0); // 品牌账里有钱，不重复扣集团现金
  const s2 = ev(g, `GAME.mut.brands.spendBudget('${id}', 60000, '档口物料')`);
  expect(s2.ok).toBe(true);
  expect(s2.fromBrandAccount).toBe(50000); expect(s2.fromCash).toBe(10000);
  expect(cash(g)).toBe(cash0 - 10000);
  expect(brand(g, id).budget.spent).toBe(70000);
  expect(brand(g, id).frozen).toBe(true); // 70000 > 60000×1.10
  expect(ev(g, `GAME.mut.brands.spendBudget('${id}', 100, '再花').ok`)).toBe(false);
  expect(ev(g, `GAME.mut.brands.allocateBudget('${id}', 100, 'pilot').ok`)).toBe(false);

  // 差额补不起：spent / ledger / 现金都不动
  const g2 = newGame();
  const id2 = propose(g2);
  ev(g2, `GAME.mut.brands.approveSeed('${id2}')`);
  ev(g2, 'GAME.state.money.cash = 3000');
  const snap = JSON.stringify(brand(g2, id2).budget);
  const poor = ev(g2, `GAME.mut.brands.spendBudget('${id2}', 65000, '大笔花费')`);
  expect(poor.ok).toBe(false);
  expect(cash(g2)).toBe(3000);
  expect(JSON.stringify(brand(g2, id2).budget)).toBe(snap);
});

test('试点真实日账：读借档口的店当日单量与客层、食安投诉真计数、逐日补记幂等、食材钱出品牌账', () => {
  const g = newGame();
  const id = propose(g);
  ev(g, `GAME.mut.brands.approveSeed('${id}'); GAME.mut.brands.startPilot('${id}', 1)`);
  const cash0 = cash(g);
  ev(g, `GAME.state.sim2.cust = { dayStats: {
      214: { 1: { paid: 1000, paidBySeg: { office: 400, student: 600, family: 0, tourist: 0 } } },
      215: { 1: { paid: 1000, paidBySeg: { office: 400, student: 600, family: 0, tourist: 0 } } },
      216: { 1: { paid: 800, paidBySeg: { office: 800, student: 0, family: 0, tourist: 0 } } }
    } };
    GAME.state.customers = { mix: {}, complaints: [
      { storeId: 1, day: 215, kind: '食安投诉' },
      { storeId: 1, day: 215, kind: '服务差评' },
      { storeId: 2, day: 215, kind: '卫生投诉' },
      { storeId: 1, day: 216, kind: '异物投诉' }
    ] };`);
  ev(g, 'GAME.mut.time.advanceDays(3)'); // 到第 217 天，补记 214–216
  let b = brand(g, id);
  expect(b.pilot.samples.map(s => s.day)).toEqual([214, 215, 216]);
  expect(b.pilot.samples.map(s => s.hostOrders)).toEqual([1000, 1000, 800]); // 真实 paid
  expect(b.pilot.samples.every(s => s.source === '借档口的店当日单量')).toBe(true);
  expect(b.pilot.samples.map(s => s.foodComplaints)).toEqual([0, 1, 1]); // 只数本店食安类
  for (const s of b.pilot.samples) {
    expect(s.ratio).toBeGreaterThanOrEqual(0.03);
    expect(s.ratio).toBeLessThanOrEqual(0.16);
    expect(s.revenue).toBe(s.orders * 20); // 茶饮客单中位 20
    expect(s.cost).toBe(Math.round(s.revenue * s.costRate / 100));
    expect(s.costRate).toBeGreaterThanOrEqual(29);
    expect(s.costRate).toBeLessThanOrEqual(37.5);
  }
  // 学生多的日子茶饮档口单量占比更高（客层对路）
  expect(b.pilot.samples[0].ratio).toBeGreaterThan(b.pilot.samples[2].ratio);
  // 食材钱从品牌账出，集团现金不动
  const paidSum = b.pilot.samples.reduce((n, s) => n + s.paidCost, 0);
  expect(b.budget.spent).toBe(paidSum);
  expect(cash(g)).toBe(cash0);
  // 重复推进同一天不重记、不重扣
  ev(g, 'brandDayTick(217); brandDayTick(217)');
  b = brand(g, id);
  expect(b.pilot.samples).toHaveLength(3);
  expect(b.budget.spent).toBe(paidSum);
  // 一次快进 10 天：逐日补齐且不重复
  ev(g, 'GAME.mut.time.advanceDays(10)');
  b = brand(g, id);
  expect(b.pilot.samples).toHaveLength(13);
  expect(new Set(b.pilot.samples.map(s => s.day)).size).toBe(13);
  expect(b.pilot.samples[12].day).toBe(226);
});

test('试点日账推算与账不够：没当日单量按营收推算并标来路；品牌账不够标 shortfall 不扣现金', () => {
  const g = newGame();
  const id = propose(g);
  ev(g, `GAME.mut.brands.approveSeed('${id}'); GAME.mut.brands.startPilot('${id}', 1)`);
  ev(g, 'GAME.mut.time.advanceDays(3)');
  const b = brand(g, id);
  expect(b.pilot.samples).toHaveLength(3);
  expect(b.pilot.samples[0].hostOrders).toBe(260); // 营收 5200 ÷ 客单中位 20
  expect(b.pilot.samples[0].source).toBe('按借档口的店营收推算');

  const g2 = newGame();
  const id2 = propose(g2, { budget: 1000 });
  ev(g2, `GAME.mut.brands.approveSeed('${id2}'); GAME.mut.brands.startPilot('${id2}', 1)`);
  const cash0 = cash(g2);
  ev(g2, `GAME.state.sim2.cust = { dayStats: { 214: { 1: { paid: 10000, paidBySeg: { office: 0, student: 10000, family: 0, tourist: 0 } } } } };`);
  ev(g2, 'GAME.mut.time.advanceDays(1)');
  const s = brand(g2, id2).pilot.samples[0];
  expect(s.cost).toBeGreaterThan(1000);
  expect(s.paidCost).toBe(1000);
  expect(s.shortfall).toBe(s.cost - 1000);
  expect(brand(g2, id2).budget.spent).toBe(1000);
  expect(cash(g2)).toBe(cash0);
});

test('pilotRecord：带 day 同日覆盖幂等，不带 day 沿用旧口径追加', () => {
  const g = newGame();
  const id = propose(g);
  ev(g, `GAME.mut.brands.approveSeed('${id}'); GAME.mut.brands.startPilot('${id}', 1)`);
  ev(g, `GAME.mut.brands.pilotRecord('${id}', { day: 214, orders: 10, hostOrders: 1000, costRate: 33, foodComplaints: 0 })`);
  ev(g, `GAME.mut.brands.pilotRecord('${id}', { day: 214, orders: 20, hostOrders: 1000, costRate: 33, foodComplaints: 0 })`);
  let b = brand(g, id);
  expect(b.pilot.samples).toHaveLength(1);
  expect(b.pilot.samples[0].orders).toBe(20);
  expect(b.pilot.samples[0].revenue).toBe(400);
  ev(g, `GAME.mut.brands.pilotRecord('${id}', { orders: 30, hostOrders: 1000, costRate: 33, foodComplaints: 0 })`);
  b = brand(g, id);
  expect(b.pilot.samples).toHaveLength(2);
});

test('裁决：没试满不能评；不达线再观察7天最多2回，观察期里不能评，之后只能收牌子', () => {
  const g = newGame();
  const id = propose(g);
  ev(g, `GAME.mut.brands.approveSeed('${id}'); GAME.mut.brands.startPilot('${id}', 1)`);
  feedSamples(g, id, { orders: 30, hostOrders: 1000, costRate: 33, foodComplaints: 0 }, 5);
  expect(ev(g, `GAME.mut.brands.pilotVerdict('${id}', 'watch').ok`)).toBe(false); // 没试满
  feedSamples(g, id, { orders: 30, hostOrders: 1000, costRate: 33, foodComplaints: 0 }, 21);
  const w1 = ev(g, `GAME.mut.brands.pilotVerdict('${id}', 'watch')`);
  expect(w1.ok).toBe(true); expect(w1.watch).toBe(true);
  expect(w1.watchCount).toBe(1); expect(w1.watchUntil).toBe(241);
  expect(brand(g, id).awaitingVerdict).toBe(false);
  expect(brand(g, id).pilot.verdict).toBeNull();
  expect(ev(g, `GAME.mut.brands.pilotVerdict('${id}', 'watch').ok`)).toBe(false); // 还在观察期
  ev(g, 'GAME.mut.time.advanceDays(28)'); // 到 242，补记观察期日账
  expect(brand(g, id).pilot.samples).toHaveLength(28);
  const w2 = ev(g, `GAME.mut.brands.pilotVerdict('${id}', 'watch')`);
  expect(w2.ok).toBe(true); expect(w2.watchCount).toBe(2); expect(w2.watchUntil).toBe(248);
  ev(g, 'GAME.mut.time.advanceDays(7)'); // 到 249
  const w3 = ev(g, `GAME.mut.brands.pilotVerdict('${id}', 'watch')`);
  expect(w3.ok).toBe(false); // 最多多看 2 回
  expect(brand(g, id).pilot.watchCount).toBe(2);
  expect(brand(g, id).stage).toBe('pilot'); // 失败不擅自收牌子
  const sh = ev(g, `GAME.mut.brands.pilotVerdict('${id}', 'shelved')`);
  expect(sh.ok).toBe(true); expect(sh.shelved).toBe(true);
  expect(brand(g, id).stage).toBe('shelved');
  expect(ev(g, `GAME.mut.brands.pilotVerdict('${id}', 'shelved').ok`)).toBe(false); // 重复裁决守卫
});

test('裁决：换一家店再试限1次，第二次拒绝且试点不动；达线通过后重复裁决被拦', () => {
  const g = newGame();
  const id = propose(g, { kind: '烘焙', name: '麦香里', hostStoreId: 2 });
  ev(g, `GAME.mut.brands.approveSeed('${id}'); GAME.mut.brands.startPilot('${id}', 2)`);
  feedSamples(g, id, { orders: 30, hostOrders: 1000, costRate: 36, foodComplaints: 0 });
  const r1 = ev(g, `GAME.mut.brands.pilotVerdict('${id}', 'retry', { retryHostStoreId: 1 })`);
  expect(r1.ok).toBe(true); expect(r1.retried).toBe(true);
  expect(brand(g, id).pilot.hostStoreId).toBe(1);
  expect(brand(g, id).pilot.samples).toHaveLength(0);
  expect(brand(g, id).pilotRetries).toBe(1);
  feedSamples(g, id, { orders: 30, hostOrders: 1000, costRate: 36, foodComplaints: 0 });
  const r2 = ev(g, `GAME.mut.brands.pilotVerdict('${id}', 'retry', { retryHostStoreId: 2 })`);
  expect(r2.ok).toBe(false);
  expect(brand(g, id).pilot.hostStoreId).toBe(1);
  expect(brand(g, id).pilot.samples).toHaveLength(21);

  const g2 = newGame();
  const id2 = propose(g2);
  ev(g2, `GAME.mut.brands.approveSeed('${id2}'); GAME.mut.brands.startPilot('${id2}', 1)`);
  feedSamples(g2, id2, { orders: 100, hostOrders: 1000, costRate: 33, foodComplaints: 0 });
  const v = ev(g2, `GAME.mut.brands.pilotVerdict('${id2}')`);
  expect(v.ok).toBe(true); expect(v.pass).toBe(true);
  expect(brand(g2, id2).canPromote).toBe(true);
  expect(ev(g2, `GAME.mut.brands.pilotVerdict('${id2}').ok`)).toBe(false);
});

test('晋级首店：筹备金 ¥180,000 真扣入品牌账、14 天到期待选址、不新增门店、重复批不重复扣；现金不够零副作用', () => {
  const g = newGame();
  const id = propose(g);
  ev(g, `GAME.mut.brands.approveSeed('${id}'); GAME.mut.brands.startPilot('${id}', 1)`);
  feedSamples(g, id, { orders: 100, hostOrders: 1000, costRate: 33, foodComplaints: 0 });
  ev(g, `GAME.mut.brands.pilotVerdict('${id}')`);
  const cash0 = cash(g);
  const stores0 = ev(g, 'GAME.state.stores.list.length');
  const pr = ev(g, `GAME.mut.brands.promoteStage('${id}', 'first')`);
  expect(pr.ok).toBe(true);
  expect(cash(g)).toBe(cash0 - 180000);
  const b = brand(g, id);
  expect(b.stage).toBe('first');
  expect(b.budget.approved).toBe(240000);
  expect(b.budget.funded).toBe(240000);
  expect(b.budget.stageCap).toBeGreaterThanOrEqual(240000);
  expect(b.budget.ledger.some(e => e.type === '首店筹备金' && e.amount === 180000)).toBe(true);
  expect(b.firstStore).toEqual({ status: '筹备中', startDay: 214, readyDay: 228, budget: 180000, hostStoreId: 1 });
  expect(ev(g, 'GAME.state.stores.list.length')).toBe(stores0); // 没假装开店
  expect(ev(g, `XPROJ2.some(p => p.brandId === '${id}' && p.tasks.some(t => t.name === '首店筹备'))`)).toBe(true);
  const again = ev(g, `GAME.mut.brands.promoteStage('${id}', 'first')`);
  expect(again.ok).toBe(true); expect(again.already).toBe(true);
  expect(cash(g)).toBe(cash0 - 180000);
  ev(g, 'GAME.mut.time.advanceDays(14)');
  expect(brand(g, id).firstStore.status).toBe('待选址开业');

  const g2 = newGame(100000);
  const id2 = propose(g2);
  ev(g2, `GAME.mut.brands.approveSeed('${id2}'); GAME.mut.brands.startPilot('${id2}', 1)`);
  feedSamples(g2, id2, { orders: 100, hostOrders: 1000, costRate: 33, foodComplaints: 0 });
  ev(g2, `GAME.mut.brands.pilotVerdict('${id2}')`);
  const poor = ev(g2, `GAME.mut.brands.promoteStage('${id2}', 'first')`);
  expect(poor.ok).toBe(false);
  expect(cash(g2)).toBe(100000 - 60000);
  expect(brand(g2, id2).stage).toBe('pilot');
  expect(brand(g2, id2).firstStore).toBeNull();
  expect(brand(g2, id2).canPromote).toBe(true);
});

test('任命：一人一牌冲突拒绝、离职拒绝、换人记去向、候选人来自花名册且排除已带牌子的人', () => {
  const g = newGame();
  const h1 = headId(g, 0), h2 = headId(g, 1), h3 = headId(g, 2);
  const id = propose(g, { headEmpId: h1 });
  const id2 = propose(g, { kind: '烘焙', name: '麦香里', hostStoreId: 2, headEmpId: h2 });
  const conflict = ev(g, `GAME.mut.brands.setHead('${id2}', ${h1})`);
  expect(conflict.ok).toBe(false);
  expect(conflict.reason).toContain('带不了两个牌子');
  expect(brand(g, id2).headEmpId).toBe(h2);
  // 离职的人不能任命，也不在候选人里
  ev(g, `EMP.find(e => e.id === ${h3}).status = '离职'`);
  expect(ev(g, `GAME.mut.brands.setHead('${id}', ${h3}).ok`)).toBe(false);
  const cands = ev(g, 'GAME.mut.brands.headCandidates(20)');
  expect(cands.some(e => e.id === h3)).toBe(false);
  expect(cands.some(e => e.id === h1)).toBe(false); // 已在带牌子
  expect(cands.every(e => ['ops', 'str', 'mkt'].includes(e.dept) || /运营|战略|品牌|市场/.test(e.pos || ''))).toBe(true);
  const scores = cands.map(e => e.ability * 0.6 + e.perf * 0.4);
  expect(scores).toEqual([...scores].sort((a, b) => b - a));
  // 本牌子现任负责人留在本牌子名单里
  expect(ev(g, `GAME.mut.brands.headCandidates(20, '${id}').some(e => e.id === ${h1})`)).toBe(true);
  // 换负责人：旧负责人去向记账
  const h4 = cands[0].id;
  const sw = ev(g, `GAME.mut.brands.setHead('${id}', ${h4})`);
  expect(sw.ok).toBe(true);
  const b = brand(g, id);
  expect(b.headEmpId).toBe(h4);
  expect(b.headHistory).toHaveLength(1);
  expect(b.headHistory[0].empId).toBe(h1);
  expect(b.headHistory[0].note).toBe('回到原部门/原岗位');
  // 同一个人重复任命幂等；下拉框给的字符串 id 也认（浏览器实测抓到的 bug）
  expect(ev(g, `GAME.mut.brands.setHead('${id}', '${h4}').already`)).toBe(true);
  expect(brand(g, id).headHistory).toHaveLength(1);
});

test('旧档容忍：缺 funded/ledger/headHistory/firstStore 补齐，旧账结转后花钱不重复扣现金', () => {
  const g = newGame();
  ev(g, `GAME.state.brands = { seq: 5, _day: 214, list: [
    { id: 'main', name: '行无疆', stage: 'mature', source: 'main', approvalStatus: '已批准', tmStatus: 'registered' },
    { id: 'old1', name: '旧牌子', kind: '茶饮', stage: 'pilot', approvalStatus: '已批准',
      budget: { approved: 60000, spent: 10000, stageCap: 60000 } },
    { id: 'old2', name: '更旧的牌子', kind: '烘焙', stage: 'pilot', approvalStatus: '已批准', budget: null }
  ] };`);
  ev(g, 'brandRestore()');
  const b = brand(g, 'old1');
  expect(b.budget.funded).toBe(60000);
  expect(b.budget.ledger).toHaveLength(1);
  expect(b.budget.ledger[0].type).toBe('旧账结转');
  expect(b.headHistory).toEqual([]);
  expect(b.firstStore).toBeNull();
  expect(ev(g, `GAME.sel.brandBudget('old1').available`)).toBe(50000);
  expect(brand(g, 'old2').budget).toEqual({ approved: 0, funded: 0, spent: 0, stageCap: 0, ledger: [] });
  const cash0 = cash(g);
  const s = ev(g, `GAME.mut.brands.spendBudget('old1', 5000, '档口物料')`);
  expect(s.ok).toBe(true); expect(s.fromCash).toBe(0);
  expect(cash(g)).toBe(cash0);
});

test('近况卡与文案：待审批去审批中心、已批准开档口、到期裁决按钮、通过后批首店钱；无内部话', () => {
  const g = newGame();
  const render = () => {
    g.__el = { innerHTML: '', querySelector: () => null, querySelectorAll: () => [] };
    ev(g, 'brandsCenterHome(__el)');
    return g.__el.innerHTML;
  };
  const id = propose(g);
  let html = render();
  expect(html).toContain('集团的品牌');
  expect(html).toContain('做一个新牌子');
  expect(html).toContain('品牌近况');
  expect(html).toContain('去审批中心批');
  expect(html).not.toContain('data-brand-act="start"'); // 待审批不给假按钮
  expect(html).toContain('档口试点');
  expect(html).toContain('还没批钱');
  // 向导负责人下拉是花名册候选人
  const candName = ev(g, 'GAME.mut.brands.headCandidates(20)[0].name');
  expect(html).toContain(candName);

  ev(g, `GAME.mut.brands.approveSeed('${id}')`);
  html = render();
  expect(html).toContain('data-brand-act="start"');
  expect(html).toContain(`data-brand-host="${id}"`);
  expect(html).toContain('data-brand-act="allocate"');
  expect(html).toContain(`data-brand-amount="${id}"`);
  expect(html).toContain('再批一笔钱');
  expect(html).toContain('data-brand-act="head"');
  expect(html).toContain(`data-brand-head="${id}"`);
  expect(html).toContain('换负责人');
  expect(html).toContain('到账 ¥60,000');

  ev(g, `GAME.mut.brands.startPilot('${id}', 1)`);
  feedSamples(g, id, { orders: 30, hostOrders: 1000, costRate: 33, foodComplaints: 0 });
  html = render();
  expect(html).toContain('档口在行无疆·广州1店');
  expect(html).toContain('data-brand-act="verdict-watch"');
  expect(html).toContain('再观察7天');
  expect(html).toContain('data-brand-act="verdict-retry"');
  expect(html).toContain('换一家店再试');
  expect(html).toContain('data-brand-act="verdict-shelve"');
  expect(html).toContain('牌子先收着');

  const g2 = newGame();
  const id2 = propose(g2);
  ev(g2, `GAME.mut.brands.approveSeed('${id2}'); GAME.mut.brands.startPilot('${id2}', 1)`);
  feedSamples(g2, id2, { orders: 100, hostOrders: 1000, costRate: 33, foodComplaints: 0 });
  g2.__el = { innerHTML: '', querySelector: () => null, querySelectorAll: () => [] };
  ev(g2, 'brandsCenterHome(__el)');
  expect(g2.__el.innerHTML).toContain('data-brand-act="verdict-pass"');
  expect(g2.__el.innerHTML).toContain('开独立首店');
  ev(g2, `GAME.mut.brands.pilotVerdict('${id2}')`);
  ev(g2, 'brandsCenterHome(__el)');
  expect(g2.__el.innerHTML).toContain('data-brand-act="promote"');
  expect(g2.__el.innerHTML).toContain('批 ¥180,000 筹备首店');

  for (const bad of ['宿主店', '品牌矩阵', '副品牌', '这一期', '二期', '商标闲置', '评审观察', '小批量复制', '规模化', '超段', '这一段', '候选名单', '当家正餐', '孵化花费', '拨付冻结']) {
    expect(html).not.toContain(bad);
    expect(g2.__el.innerHTML).not.toContain(bad);
  }
});
