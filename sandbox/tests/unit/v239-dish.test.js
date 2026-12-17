/* twin v2.39 · 菜品研发深化：菜单方案 / 研发全流程 / 改配方 /
 * 食材钱守线 / 客人反馈回流 / 滞销清仓。全部真账：阶段费预付
 * 抵扣完成结清不双扣，试吃/改配方真花钱真扣食材，清仓按折后
 * 价走既有结账路不重复进现金。加载顺序同 twin。 */
import { test, expect } from 'vitest';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createGame, ev } from './harness.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const INV = [
  ['五花肉（冷鲜）', '50,000 斤', '120 斤'], ['鸡蛋', '80,000 个', '300 个'],
  ['食用油（大豆）', '20,000 升', '60 升'], ['面粉（高筋）', '30,000 斤', '90 斤'],
  ['大米（东北）', '40,000 斤', '150 斤'], ['青菜（时令）', '20,000 斤', '200 斤'],
  ['辣椒（干）', '5,000 斤', '10 斤'], ['花椒', '2,000 斤', '4 斤'],
  ['鸡精/调味包', '60,000 包', '200 包'], ['冻品虾仁', '8,000 斤', '20 斤'],
];
function fresh() {
  const g = createGame();
  for (const f of ['customer/customers.js', 'member/member.js', 'dish/dishes.js', 'dish/dish-ui.js']) {
    runInContext(fs.readFileSync(path.join(SB, f), 'utf8'), g, { filename: f });
  }
  ev(g, 'seedTalent()'); ev(g, 'enrichEMP()');
  ev(g, 'GAME.state.inventory.items = ' + JSON.stringify(INV));
  ev(g, `GAME.state.stores.list = [
    { id: 1, name: '行无疆·广州1店', city: '广州', health: 88, todayCust: 0 },
    { id: 2, name: '行无疆·深圳1店', city: '深圳', health: 87, todayCust: 0 }
  ]; GAME.state.money.cash = 500000;`);
  ev(g, 'custState()'); ev(g, 'memberState()'); ev(g, 'dishState()');
  return g;
}
function J(g, code) { return JSON.parse(ev(g, `JSON.stringify(${code})`)); }
function cash(g) { return ev(g, 'GAME.state.money.cash'); }
function advance(g, days, cust = 0) {
  for (let i = 0; i < days; i++) {
    ev(g, `GAME.state.stores.list.forEach(s => s.todayCust = ${cust});
      GAME.state.time.day += 1; dishDayTick(GAME.state.time.day);`);
  }
}

test('菜单方案：定摆法、量贴合、调整清单能直接动手', () => {
  const g = fresh();
  // 没定方案时不编贴合分
  expect(J(g, 'dishMenuPlanView()').fit).toBeNull();
  const bad = J(g, 'GAME.mut.dishes.setMenuPlan({ catMix: {}, bandMix: {} })');
  expect(bad.ok).toBe(false);
  expect(J(g, 'dishMenuPlanView()').plan).toBeNull(); // 拒绝零副作用
  const r = J(g, 'GAME.mut.dishes.setMenuPlan({ preset: "hero" })');
  expect(r.ok).toBe(true);
  expect(r.plan.name).toBe('招牌打头');
  const v = J(g, 'GAME.sel.dishMenuPlan()');
  expect(v.fit).toBeGreaterThan(0);
  expect(v.fit).toBeLessThan(100);
  expect(v.catNow['招牌']).toBeCloseTo(0.2, 3); // 种子菜单 5 道里 1 道招牌
  expect(v.heroNow).toBeCloseTo(0.2, 3);
  const kinds = v.actions.map(a => a.kind);
  expect(kinds).toContain('research'); // 招牌菜偏少且没有旧菜可请回
  expect(kinds).toContain('reprice'); // ¥40–59 价位空着
  expect(kinds).toContain('hero'); // 招牌占比不够
  // 照清单调价：真改价
  const idx = v.actions.findIndex(a => a.kind === 'reprice');
  const act = v.actions[idx];
  expect(J(g, `GAME.mut.dishes.applyPlanAction(${idx})`).ok).toBe(true);
  expect(ev(g, `dishById("${act.dishId}").price`)).toBe(act.toPrice);
  // 自定百分比不用凑满一百，按比例归一
  const c = J(g, 'GAME.mut.dishes.setMenuPlan({ catMix: { "主食": 50, "热菜": 50 }, bandMix: { b1: 30, b2: 30 }, heroShare: 25 })');
  expect(c.ok).toBe(true);
  expect(c.plan.catMix['主食']).toBeCloseTo(0.5, 3);
  expect(c.plan.heroShare).toBeCloseTo(0.25, 3);
  // 照清单立项走全流程
  const v2 = J(g, 'dishMenuPlanView()');
  const rIdx = v2.actions.findIndex(a => a.kind === 'research');
  if (rIdx >= 0) {
    const before = ev(g, 'dishState().library.length');
    const rr = J(g, `GAME.mut.dishes.applyPlanAction(${rIdx})`);
    expect(rr.ok).toBe(true);
    expect(ev(g, 'dishState().library.length')).toBe(before + 1);
    expect(ev(g, `dishById("${rr.id}").rd.flow.phase`)).toBe('配方试制');
  }
});

test('研发全流程：阶段真花钱真耗时、预付抵扣不双扣、试吃后才试卖、上市收口', () => {
  const g = fresh();
  const cash0 = cash(g);
  const d = J(g, `GAME.mut.dishes.deepStartResearch({ name: '酸汤虾仁', cat: '热菜', mainInv: '冻品虾仁',
    recipe: [{ inv: '冻品虾仁', qty: 0.3 }, { inv: '青菜（时令）', qty: 0.2 }], price: 48, difficulty: 1, budgetTier: 'ample' })`);
  expect(d).toBeTruthy();
  const budget = d.rd.budget;
  const feeStart = Math.round(budget * 0.05);
  expect(cash0 - cash(g)).toBe(feeStart); // 立项费先付
  expect(ev(g, `dishById("${d.id}").rd.flow.phase`)).toBe('配方试制');
  // 没试吃不能进店试卖（全流程菜），且零副作用
  expect(ev(g, `GAME.mut.dishes.startTrial("${d.id}", { storeIds: [1], days: 3 })`)).toBeNull();
  // 推进到成品：试制/核算阶段费、试制真扣食材、成本单出来
  advance(g, d.rd.cycleDays + 1, 800);
  const done = J(g, `dishById("${d.id}")`);
  expect(['可试卖', '口味不稳']).toContain(done.rd.result);
  expect(done.rd.flow.phase).toBe('试吃');
  expect(done.rd.flow.costCheck.unitCost).toBeGreaterThan(0);
  const prepaid = Math.round(budget * 0.05) + Math.round(budget * 0.25) + Math.round(budget * 0.08);
  expect(done.rd.flow.prepaid).toBe(prepaid);
  // 总花费仍是预算 85%，阶段预付已抵扣，不双扣
  expect(done.rd.spent).toBe(Math.round(budget * 0.85));
  expect(cash0 - cash(g)).toBe(Math.round(budget * 0.85));
  const ledgerPhase = ev(g, `dishState().ledger.filter(e => e.kind === 'deepPhase' && e.dishId === '${d.id}').reduce((s, e) => s + e.amount, 0)`);
  expect(ledgerPhase).toBe(prepaid);
  // 试制 40 份 × 0.3 斤虾仁真扣库存（菜单菜不用虾仁，无其他消耗）
  expect(ev(g, 'dishState().stock["冻品虾仁"].qty')).toBeCloseTo(8000 - 12, 2);
  // 成品后仍不能跳过试吃
  const cashBeforeTrial = cash(g);
  expect(ev(g, `GAME.mut.dishes.startTrial("${d.id}", { storeIds: [1], days: 3, acceptUnstable: true })`)).toBeNull();
  expect(cash(g)).toBe(cashBeforeTrial);
  // 试吃：真花钱、真扣食材、第二天出反馈
  const unitCost = ev(g, `dishUnitCost(dishById("${d.id}"), GAME.state.time.day)`);
  const taste = J(g, `GAME.mut.dishes.deepTasting("${d.id}", {})`);
  expect(taste.ok).toBe(true);
  expect(taste.fee).toBe(Math.round(1200 + 60 * unitCost));
  expect(cashBeforeTrial - cash(g)).toBe(taste.fee);
  expect(ev(g, 'dishState().stock["冻品虾仁"].qty')).toBeCloseTo(8000 - 12 - 18, 2);
  advance(g, 1, 800);
  expect(ev(g, `dishById("${d.id}").rd.flow.tastingDone`)).toBe(true);
  const fb = J(g, `GAME.sel.dishFeedback("${d.id}")`);
  expect(fb.ok).toBe(true);
  expect(fb.report.source).toBe('试吃');
  expect(fb.report.sample).toBe(60);
  // 进店试卖：付补贴，卖满出试卖反馈，裁决上市
  const cashBeforeSub = cash(g);
  const tr = J(g, `GAME.mut.dishes.startTrial("${d.id}", { storeIds: [1, 2], days: 3, trialPrice: 44, acceptUnstable: true })`);
  expect(tr).toBeTruthy();
  expect(cashBeforeSub - cash(g)).toBe(3000);
  advance(g, 4, 800);
  expect(ev(g, `dishState().trials["${d.id}"].status`)).toBe('待裁决');
  const fb2 = J(g, `dishFeedbackReport("${d.id}")`);
  expect(fb2.ok).toBe(true);
  expect(fb2.report.source).toBe('试卖');
  expect(fb2.report.sample).toBeGreaterThan(0);
  expect(ev(g, `GAME.mut.dishes.trialDecide("${d.id}", "launch")`)).toBe(true);
  expect(ev(g, `dishState().menu.indexOf("${d.id}") >= 0`)).toBe(true);
  expect(ev(g, `dishById("${d.id}").rd.flow.phase`)).toBe('已上市');
  // 全程现金 = 预算 85% + 试吃费 + 试卖补贴，一分不多
  expect(cash0 - cash(g)).toBe(Math.round(budget * 0.85) + taste.fee + 3000);
});

test('全流程放弃与钱不够：沉没成本留痕、不留半成品、阶段卡住等钱', () => {
  const g = fresh();
  ev(g, 'GAME.state.money.cash = 10;');
  const libBefore = ev(g, 'dishState().library.length');
  expect(ev(g, `GAME.mut.dishes.deepStartResearch({ name: '没钱菜', cat: '热菜',
    recipe: [{ inv: '大米（东北）', qty: 0.3 }], price: 30 })`)).toBeNull();
  expect(ev(g, 'dishState().library.length')).toBe(libBefore);
  ev(g, 'GAME.state.money.cash = 500000;');
  const d = J(g, `GAME.mut.dishes.deepStartResearch({ name: '半途菜', cat: '热菜',
    recipe: [{ inv: '大米（东北）', qty: 0.3 }], price: 30, difficulty: 2 })`);
  const spentAtStart = ev(g, `dishById("${d.id}").rd.spent`);
  expect(spentAtStart).toBeGreaterThan(0);
  const ab = J(g, `GAME.mut.dishes.deepAbandon("${d.id}")`);
  expect(ab.ok).toBe(true);
  expect(ab.spent).toBe(spentAtStart);
  expect(ev(g, `dishById("${d.id}").stage`)).toBe('已下架');
  const cashAfter = cash(g);
  advance(g, 10, 500);
  expect(cash(g)).toBe(cashAfter); // 放弃后不再扣研发钱
  // 阶段费付不出时停在这一段，不白推进
  const g2 = fresh();
  const d2 = J(g2, `GAME.mut.dishes.deepStartResearch({ name: '卡钱菜', cat: '热菜',
    recipe: [{ inv: '大米（东北）', qty: 0.3 }], price: 30, difficulty: 3 })`);
  ev(g2, 'GAME.state.money.cash = 0;');
  const leftBefore = ev(g2, `dishById("${d2.id}").rd.daysLeft`);
  advance(g2, 6, 0);
  // 走到试制那一段就停住等钱，后面几天不再白推进
  expect(ev(g2, `dishById("${d2.id}").rd.daysLeft`)).toBeGreaterThan(leftBefore - 6);
  expect(ev(g2, `dishById("${d2.id}").rd.flow.charged['配方试制'] == null`)).toBe(true);
  expect(ev(g2, `dishById("${d2.id}").rd.result`)).toBe('在研');
});

test('改配方：预览与落地同数、试做费真扣、次日品质与成本真变、差额按新配方', () => {
  const g = fresh();
  const pre = J(g, 'GAME.sel.dishRecipePreview("dish1", { mainScale: 1.2 })');
  expect(pre.ok).toBe(true);
  expect(pre.costAfter).toBeGreaterThan(pre.costBefore);
  expect(pre.qualityDelta).toBe(2); // 主料多两成：(√1.2−1)×22 ≈ 2
  const q0 = ev(g, 'dishById("dish1").quality');
  const cash0 = cash(g);
  const r = J(g, 'GAME.mut.dishes.recipeAdjust("dish1", { mainScale: 1.2 })');
  expect(r.ok).toBe(true);
  expect(r.fee).toBe(pre.fee);
  expect(cash0 - cash(g)).toBe(pre.fee);
  // 当天还没生效，重复改被拦
  expect(ev(g, 'dishById("dish1").recipe[0].qty')).toBe(0.25);
  expect(J(g, 'GAME.mut.dishes.recipeAdjust("dish1", { mainScale: 1.1 })').ok).toBe(false);
  advance(g, 1, 0);
  expect(ev(g, 'dishById("dish1").recipe[0].qty')).toBeCloseTo(0.3, 3);
  expect(ev(g, 'dishById("dish1").quality')).toBe(q0 + 2);
  expect(ev(g, 'dishUnitCost(dishById("dish1"), GAME.state.time.day)')).toBeCloseTo(pre.costAfter, 2);
  expect(J(g, 'dishById("dish1").recipeHist').length).toBe(1);
  // 新配方进结账差额（真账），不重复进现金
  const cashBeforeBook = cash(g);
  ev(g, 'dishState()._foodDelta = {}; _dishBookStoreDay(dishState(), GAME.state.stores.list[0], { dish1: 100 }, GAME.state.time.day);');
  const delta = ev(g, 'dishTakeFoodDeltaC(1)');
  const hand = Math.round(100 * pre.costAfter * 100) - Math.round(Math.round(100 * 32 * 100) * 38 / 100);
  expect(delta).toBe(hand);
  expect(cash(g)).toBe(cashBeforeBook);
  // 钱不够改配方：零副作用
  ev(g, 'GAME.state.money.cash = 0;');
  expect(J(g, 'GAME.mut.dishes.recipeAdjust("dish2", { mainScale: 1.2 })').ok).toBe(false);
  expect(ev(g, 'dishById("dish2").recipePending == null')).toBe(true);
  expect(cash(g)).toBe(0);
});

test('食材钱守线：超标判定、替代食材省钱让品质、定线后提醒', () => {
  const g = fresh();
  const v = J(g, 'GAME.sel.dishCostControl()');
  expect(v.target).toBeCloseTo(0.38, 3);
  const dish5 = v.rows.find(r => r.dishId === 'dish5');
  expect(dish5.level).toBe('超标'); // 时令小炒食材钱约占售价 42%
  expect(dish5.costRate).toBeGreaterThan(0.38);
  expect(dish5.substitute).toBeTruthy();
  expect(dish5.substitute.savePerServing).toBeGreaterThan(0);
  const chk = J(g, 'GAME.sel.dishCostCheck("dish5")');
  expect(chk.suggestedPrice).toBe(Math.ceil(chk.unitCost / 0.38));
  // 照建议换料：成本真降、品质真让
  const cost0 = ev(g, 'dishUnitCost(dishById("dish5"), GAME.state.time.day)');
  const q0 = ev(g, 'dishById("dish5").quality');
  const sub = dish5.substitute;
  const r = J(g, `GAME.mut.dishes.substituteApply("dish5", ${JSON.stringify(sub.fromInv)}, ${JSON.stringify(sub.toInv)})`);
  expect(r.ok).toBe(true);
  advance(g, 1, 0);
  expect(ev(g, 'dishUnitCost(dishById("dish5"), GAME.state.time.day)')).toBeLessThan(cost0);
  expect(ev(g, 'dishById("dish5").quality')).toBeLessThan(q0);
  // 定线：非法拒绝，定严了超标更多，定过线后日推进会提醒
  expect(J(g, 'GAME.mut.dishes.setCostTarget(0)').ok).toBe(false);
  expect(J(g, 'GAME.mut.dishes.setCostTarget(25)').ok).toBe(true);
  expect(J(g, 'dishCostControlView()').over.length).toBeGreaterThan(1);
  advance(g, 1, 0);
  expect(ev(g, 'dishState().deep.costAlertDay')).toBeGreaterThan(0);
});

test('客人反馈回流：试吃出报告、照建议改配方品质真涨', () => {
  const g = fresh();
  const d = J(g, `GAME.mut.dishes.startResearch({ name: '淡味菜', cat: '热菜',
    recipe: [{ inv: '青菜（时令）', qty: 0.3 }, { inv: '大米（东北）', qty: 0.2 }], price: 30, difficulty: 1 })`);
  advance(g, d.rd.cycleDays + 1, 500);
  ev(g, `dishById("${d.id}").quality = 60;`); // 摆成口味偏淡的成品
  if (ev(g, `dishById("${d.id}").rd.result`) === '研发失败') {
    ev(g, `dishById("${d.id}").stage = '研发中'; dishById("${d.id}").rd.result = '口味不稳'; dishById("${d.id}").rd.qaVerdict = '通过';`);
  }
  expect(J(g, `dishFeedbackReport("${d.id}")`).ok).toBe(false); // 没尝过不出报告
  expect(J(g, `GAME.mut.dishes.deepTasting("${d.id}", {})`).ok).toBe(true);
  advance(g, 1, 500);
  const fb = J(g, `dishFeedbackReport("${d.id}")`);
  expect(fb.ok).toBe(true);
  expect(fb.report.suggestion.mainScale).toBe(1.2);
  expect(fb.report.complaints.some(c => c.tag === '味道')).toBe(true);
  const cash0 = cash(g);
  const applied = J(g, `GAME.mut.dishes.feedbackApply("${d.id}")`);
  expect(applied.ok).toBe(true);
  expect(applied.qualityDelta).toBe(2);
  expect(cash(g)).toBeLessThan(cash0); // 改配方试做真花钱
  advance(g, 1, 500);
  expect(ev(g, `dishById("${d.id}").quality`)).toBe(62);
  expect(ev(g, `dishById("${d.id}").recipe[0].qty`)).toBeCloseTo(0.36, 3);
  // 同一份反馈不重复照改
  expect(J(g, `GAME.mut.dishes.feedbackApply("${d.id}")`).ok).toBe(false);
});

test('滞销淘汰：判定、清仓折后价真账、到期释放菜位、可取消可直接下架', () => {
  const g = fresh();
  ev(g, `dishById('dish1').soldToday = 1000; dishById('dish2').soldToday = 900;
    dishById('dish3').soldToday = 800; dishById('dish4').soldToday = 700; dishById('dish5').soldToday = 100;
    dishState().library.forEach(d => d.hist = []);`);
  const slow = J(g, 'GAME.sel.dishSlowSellers()');
  const row5 = slow.rows.find(r => r.dishId === 'dish5');
  expect(row5.slow).toBe(true);
  expect(row5.reasons.length).toBeGreaterThan(0);
  expect(slow.rows.find(r => r.dishId === 'dish1').slow).toBe(false);
  // 还卖得动的菜不许清仓/直接下架
  expect(J(g, 'GAME.mut.dishes.eliminateStart("dish1", {})').ok).toBe(false);
  expect(J(g, 'GAME.mut.dishes.eliminateNow("dish1", {})').ok).toBe(false);
  const r = J(g, 'GAME.mut.dishes.eliminateStart("dish5", {})');
  expect(r.ok).toBe(true);
  expect(r.clearPrice).toBe(25); // ¥36 七折
  expect(ev(g, 'dishStorePriceOf(1, "dish5")')).toBe(25);
  expect(ev(g, 'dishMenuFactor(GAME.state.stores.list[0], GAME.state.time.day)')).toBeGreaterThan(1);
  // 清仓销售按折后价进差额账，不重复进现金
  const cash0 = cash(g);
  ev(g, 'dishState()._foodDelta = {}; dishById("dish5").soldToday = 0; _dishBookStoreDay(dishState(), GAME.state.stores.list[0], { dish5: 100 }, GAME.state.time.day);');
  const unitCost = ev(g, 'dishUnitCost(dishById("dish5"), GAME.state.time.day)');
  const hand = Math.round(100 * unitCost * 100) - Math.round(Math.round(100 * 25 * 100) * 38 / 100);
  expect(ev(g, 'dishTakeFoodDeltaC(1)')).toBe(hand);
  expect(cash(g)).toBe(cash0);
  // 清仓 3 天到期自动下架、菜位释放、清仓销量留痕
  advance(g, 3, 500);
  expect(ev(g, 'dishState().menu.indexOf("dish5")')).toBe(-1);
  expect(ev(g, 'dishState().menu.length')).toBe(4);
  const log = J(g, 'dishState().deep.elimLog');
  expect(log.length).toBe(1);
  expect(log[0].soldDuring).toBeGreaterThan(0);
  // 腾出的位子能请回旧菜
  expect(ev(g, '!!dishLaunch("dish5")')).toBe(true);
  expect(ev(g, 'dishState().menu.length')).toBe(5);
  // 取消清仓恢复原价；直接下架释放菜位
  const g2 = fresh();
  ev(g2, `dishById('dish1').soldToday = 1000; dishById('dish2').soldToday = 900;
    dishById('dish3').soldToday = 800; dishById('dish4').soldToday = 700; dishById('dish5').soldToday = 100;
    dishState().library.forEach(d => d.hist = []);`);
  expect(J(g2, 'GAME.mut.dishes.eliminateStart("dish5", {})').ok).toBe(true);
  expect(J(g2, 'GAME.mut.dishes.eliminateCancel("dish5")').ok).toBe(true);
  expect(ev(g2, 'dishStorePriceOf(1, "dish5")')).toBe(36);
  const now = J(g2, 'GAME.mut.dishes.eliminateNow("dish5", {})');
  expect(now.ok).toBe(true);
  expect(now.freedSlot).toBe(true);
  expect(ev(g2, 'dishState().menu.length')).toBe(4);
});

test('旧档自愈、存档往返、界面卡与动作、文案无系统词', () => {
  const g = fresh();
  ev(g, 'var st = dishState(); delete st.deep; dishRestore();');
  const dp = J(g, 'dishState().deep');
  expect(dp.plan).toBeNull();
  expect(dp.costTarget).toBeCloseTo(0.38, 3);
  expect(dp.feedbackReports).toEqual([]);
  expect(dp.elim).toEqual({});
  ev(g, `GAME.state.dishes.deep = { plan: { catMix: null }, costTarget: 9, feedbackReports: [null, { dishId: 'dish1', day: 214 }],
    elim: { dish1: { endDay: 'bad' }, dish2: { endDay: 220, rate: 9 } }, elimLog: 'bad' }; dishRestore();`);
  const dp2 = J(g, 'dishState().deep');
  expect(dp2.plan).toBeNull();
  expect(dp2.costTarget).toBeCloseTo(0.55, 3);
  expect(dp2.feedbackReports.length).toBe(1);
  expect(Object.keys(dp2.elim)).toEqual(['dish2']);
  expect(dp2.elim.dish2.rate).toBeCloseTo(0.6, 3);
  // 存档往返：方案与清仓记录不丢
  J(g, 'GAME.mut.dishes.setMenuPlan({ preset: "value" })');
  ev(g, `dishById('dish5').soldToday = 1; dishState().library.forEach(d => { if (d.id !== 'dish5') d.soldToday = 1000; d.hist = []; });`);
  expect(J(g, 'dishUIAction("elim-start", { id: "dish5" })').ok).toBe(true);
  const snap = ev(g, 'JSON.stringify(GAME.state.dishes)');
  ev(g, `GAME.state.dishes = JSON.parse(${JSON.stringify(snap)}); dishRestore();`);
  expect(ev(g, 'dishState().deep.plan.name')).toBe('走量实惠');
  expect(ev(g, '!!dishState().deep.elim.dish5')).toBe(true);
  expect(ev(g, 'dishStorePriceOf(1, "dish5")')).toBe(25);
  // 界面：工作台与旧面板都有三张新卡，按钮齐
  const html = ev(g, 'dishWorkbenchHTML()');
  for (const t of ['菜单想摆成什么样', '食材钱守不守得住', '卖不动的菜', '立项走全程', '主料多放两成']) expect(html).toContain(t);
  expect(html).toContain('data-dish-act="plan-preset"');
  expect(html).toContain('data-dish-act="cost-target"');
  const panel = ev(g, 'dishPanelHTML()');
  for (const t of ['菜单想摆成什么样', '食材钱守不守得住', '卖不动的菜']) expect(panel).toContain(t);
  for (const bad of ['模型口径', '状态机', '权重', '系数', '归属', '管线', '指挥中心', '工作台皮肤', '内部模型', '系统']) {
    expect(html, bad).not.toContain(bad);
    expect(panel, bad).not.toContain(bad);
  }
  // 动作分发：定线、方案、改配方
  expect(J(g, 'dishUIAction("cost-target", { rate: 35 })').ok).toBe(true);
  expect(ev(g, 'dishState().deep.costTarget')).toBeCloseTo(0.35, 3);
  expect(J(g, 'dishUIAction("plan-preset", { preset: "balanced" })').ok).toBe(true);
  expect(J(g, 'dishUIAction("recipe-main-up", { id: "dish2" })').ok).toBe(true);
  expect(ev(g, '!!dishById("dish2").recipePending')).toBe(true);
});
