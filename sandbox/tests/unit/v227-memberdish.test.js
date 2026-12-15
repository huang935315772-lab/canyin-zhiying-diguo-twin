/* twin v2.27 · 黑金新品优先试吃 + 试卖分层（MEMBER-DESIGN §8.4）。
 * 新菜定型后先给黑金会员试吃 3–7 天（只有黑金能点，销量只从
 * 会员生意 45% × 黑金人数占比那份结账客流里分，开局约 1.35%），
 * 试吃价可选档、真账同专享菜口径；反馈按品质与定价演算分三档，
 * 热烈上市首周 ×1.25 + 口碑，平平 ×0.8 或降价/回炉；正式上市
 * 可先给金卡黑金卖一周再全员开卖，试卖账进上市评估。
 * 加载顺序同 twin：customers → member → dishes。 */
import { test, expect } from 'vitest';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createGame, ev, put } from './harness.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const INV = [
  ['五花肉（冷鲜）', '5,000 斤', '120 斤'], ['鸡蛋', '8,000 个', '300 个'],
  ['食用油（大豆）', '2,000 升', '60 升'], ['面粉（高筋）', '3,000 斤', '90 斤'],
  ['大米（东北）', '4,000 斤', '150 斤'], ['青菜（时令）', '2,000 斤', '200 斤'],
  ['辣椒（干）', '500 斤', '10 斤'], ['花椒', '200 斤', '4 斤'],
  ['鸡精/调味包', '6,000 包', '200 包'], ['冻品虾仁', '800 斤', '20 斤'],
];
function fresh() {
  const g = createGame();
  for (const f of ['customer/customers.js', 'member/member.js', 'dish/dishes.js']) {
    runInContext(fs.readFileSync(path.join(SB, f), 'utf8'), g, { filename: f });
  }
  ev(g, 'seedTalent()'); ev(g, 'enrichEMP()');
  ev(g, 'GAME.state.inventory.items = ' + JSON.stringify(INV));
  ev(g, `GAME.state.stores.list = [
    { id: 1, name: '行无疆·广州1店', city: '广州', zone: '珠江新城', kind: '粤菜', health: 88, revenue: 9000, seats: 80, todayCust: 0 },
    { id: 2, name: '行无疆·深圳1店', city: '深圳', zone: '海岸城', kind: '粤菜', health: 87, revenue: 8000, seats: 70, todayCust: 0 }
  ]; GAME.state.money.cash = 500000;`);
  ev(g, 'custState()'); ev(g, 'memberState()'); ev(g, 'dishState()');
  ev(g, 'membExclusiveDishView()'); ev(g, 'membTastingView()'); // 先对齐一次标记，之后的快照才稳
  return g;
}
function J(g, code) { return JSON.parse(ev(g, `JSON.stringify(${code})`)); }
function snap(g) {
  return ev(g, 'JSON.stringify({ m: GAME.state.member, d: GAME.state.dishes, cash: GAME.state.money.cash })');
}
function alloc(g, paid, day) {
  return J(g, `dishAttributeStoreDay(dishState(), GAME.state.stores.list[0], ${paid || 1000}, ${day || 'GAME.state.time.day'})`);
}
function sumAlloc(a) { return Object.values(a).reduce((n, v) => n + v, 0); }
/* 一道定型待上市的新菜：品质已定格、食品安全过审、还没上市 */
function addDish(g, id, opts = {}) {
  const dish = {
    id, name: opts.name || ('新菜' + id), cat: opts.cat || '热菜',
    price: opts.price || 40, quality: opts.quality == null ? 85 : opts.quality,
    stage: opts.stage || '研发中', onDay: null,
    recipe: opts.recipe || [{ inv: '鸡精/调味包', qty: 1 }, { inv: '青菜（时令）', qty: 0.2 }],
    rating: 0, ratingCnt: 0, soldToday: 0, soldTotal: 0, hist: [], priceChanges: [],
    limited: false, source: '自研',
    rd: {
      step: '试卖准备', startDay: 200, cycleDays: 8, daysLeft: 0, leaderId: null,
      budgetTier: 'standard', budget: 30000, spent: 25500, topicBonus: 0, topicLabel: '',
      difficulty: 2, rushDays: 0, reworkCount: 0,
      qaVerdict: opts.qa || '通过', qaNote: '', result: opts.result || '可试卖', localTasks: [],
    },
  };
  ev(g, `dishState().library.push(${JSON.stringify(dish)})`);
  return dish;
}
function bookTo(g, toDay, cust = 300) {
  ev(g, `GAME.state.stores.list[0].todayCust = ${cust}; GAME.state.stores.list[1].todayCust = ${Math.round(cust * 2 / 3)};
    GAME.state.time.day = ${toDay}; dishDayTick(${toDay});`);
}

test('定案数值与开启闸门：3–7 天、价档、同时两道、无黑金开不了、拒绝零副作用', () => {
  const g = fresh();
  expect(ev(g, 'MEMB_PARAMS.tastingMaxConcurrent')).toBe(2);
  expect(ev(g, 'MEMB_PARAMS.tastingDaysMin')).toBe(3);
  expect(ev(g, 'MEMB_PARAMS.tastingDaysMax')).toBe(7);
  expect(J(g, 'MEMB_PARAMS.tastingDiscounts')).toEqual([1, 0.9, 0.8, 0.7]);
  expect(ev(g, 'MEMB_PARAMS.tastingAttraction')).toBe(1.5);
  expect(ev(g, 'MEMB_PARAMS.presaleDays')).toBe(7);
  expect(ev(g, 'MEMB_PARAMS.launchBoostHot')).toBe(1.25);
  expect(ev(g, 'MEMB_PARAMS.launchBoostFlat')).toBe(0.8);
  expect(ev(g, 'membTastingCanOrder("gold")')).toBe(false);
  expect(ev(g, 'membTastingCanOrder("black")')).toBe(true);
  const share = ev(g, 'membTastingEligibleShare()');
  expect(share).toBeGreaterThan(0.012);
  expect(share).toBeLessThan(0.015); // 45% × 黑金约 3%
  addDish(g, 'new1', { name: '酸汤鱼片', quality: 88, price: 48 });
  addDish(g, 'new2', { name: '藤椒鸡', quality: 80, price: 42 });
  addDish(g, 'new3', { name: '菌菇煲', quality: 76, price: 38 });
  addDish(g, 'raw1', { name: '没做完的菜', quality: 0, result: '在研' });
  // 预检/确认文案只读
  const before = snap(g);
  const pre = J(g, 'GAME.mut.member.tastingPreview("new1", { days: 5, discount: 0.8 })');
  expect(pre.ok).toBe(true);
  expect(pre.plan.tastePrice).toBe(38); // 48 × 8 折取整
  expect(pre.plan.endDay).toBe(218);
  const txt = ev(g, 'membTastingConfirmText("new1", { days: 5, discount: 0.8 })');
  expect(txt).toContain('只有黑金会员能点');
  expect(txt).toContain('不占菜单的十二个位子');
  expect(txt).toContain('不占金卡黑金专享菜的两个位子');
  expect(snap(g)).toBe(before);
  // 没定型 / 已上市 / 天数折扣不对：全拒绝零副作用
  for (const code of [
    'GAME.mut.member.tastingStart("raw1", {})',
    'GAME.mut.member.tastingStart("dish1", {})',
    'GAME.mut.member.tastingStart("new1", { days: 2 })',
    'GAME.mut.member.tastingStart("new1", { days: 8 })',
    'GAME.mut.member.tastingStart("new1", { discount: 0.5 })',
    'GAME.mut.member.tastingStart("不存在", {})',
  ]) {
    expect(J(g, code).ok, code).toBe(false);
  }
  expect(snap(g)).toBe(before);
  // 开两道，第三道与重复开启都拒绝
  expect(J(g, 'GAME.mut.member.tastingStart("new1", { days: 3, discount: 0.8 })').ok).toBe(true);
  expect(J(g, 'GAME.mut.member.tastingStart("new1", {})').ok).toBe(false);
  expect(J(g, 'GAME.mut.member.tastingStart("new2", { days: 7, discount: 1 })').ok).toBe(true);
  const full = snap(g);
  const third = J(g, 'GAME.mut.member.tastingStart("new3", {})');
  expect(third.ok).toBe(false);
  expect(third.reason).toContain('两道');
  expect(snap(g)).toBe(full);
  expect(ev(g, 'dishState().menu.length')).toBe(5); // 不占菜单位
  expect(ev(g, 'membExclusiveDishView().used')).toBe(0); // 不占专享位
  // 无黑金会员：明确提示、开不了
  const g2 = fresh();
  addDish(g2, 'new1', { quality: 88, price: 48 });
  ev(g2, `(function(){ var st = memberState();
    st.byTier.gold += st.byTier.black; st.byTier.black = 0; })()`);
  const before2 = snap(g2);
  const noBlack = J(g2, 'GAME.mut.member.tastingStart("new1", {})');
  expect(noBlack.ok).toBe(false);
  expect(noBlack.reason).toContain('还没有黑金会员');
  expect(snap(g2)).toBe(before2);
  expect(J(g2, 'GAME.sel.memberDishTastings()').black).toBe(0);
});

test('试吃真账：只从黑金客流分、试吃价进账、食材真扣、现金不重复进', () => {
  const g = fresh();
  addDish(g, 'new1', { name: '酸汤鱼片', quality: 88, price: 40 });
  expect(J(g, 'GAME.mut.member.tastingStart("new1", { days: 3, discount: 0.8 })').ok).toBe(true);
  const blackPaid = Math.round(1000 * ev(g, 'membTastingEligibleShare()'));
  const a = alloc(g, 1000, 214);
  expect(a.new1).toBeGreaterThan(0);
  expect(a.new1).toBeLessThanOrEqual(blackPaid); // 一份都不从金卡/普通客人里来
  expect(sumAlloc(a)).toBe(1000);
  // 黑金归零（金卡再多也没用）：试吃菜一份卖不掉
  const g0 = fresh();
  addDish(g0, 'new1', { quality: 88, price: 40 });
  expect(J(g0, 'GAME.mut.member.tastingStart("new1", { days: 3, discount: 0.8 })').ok).toBe(true);
  ev(g0, `(function(){ var st = memberState();
    st.byTier.gold += st.byTier.black; st.byTier.black = 0; })()`);
  const a0 = alloc(g0, 1000, 214);
  expect(a0.new1).toBe(0);
  expect(sumAlloc(a0)).toBe(1000);
  // 食材封顶不串池：花椒只够 3 份，试吃菜封顶、余量回菜单
  const gCap = fresh();
  addDish(gCap, 'new1', {
    quality: 88, price: 40,
    recipe: [{ inv: '花椒', qty: 0.03 }, { inv: '鸡精/调味包', qty: 1 }],
  });
  expect(J(gCap, 'GAME.mut.member.tastingStart("new1", { days: 3, discount: 0.8 })').ok).toBe(true);
  ev(gCap, 'dishState().stock["花椒"].qty = 0.09');
  const aCap = alloc(gCap, 1000, 214);
  expect(aCap.new1).toBeLessThanOrEqual(3);
  expect(sumAlloc(aCap)).toBe(1000);
  // 落账：两家店结 214 那天的账
  const alloc1 = J(g, 'dishAttributeStoreDay(dishState(), GAME.state.stores.list[0], 300, 214)');
  const alloc2 = J(g, 'dishAttributeStoreDay(dishState(), GAME.state.stores.list[1], 200, 214)');
  const expectSold = alloc1.new1 + alloc2.new1;
  expect(expectSold).toBeGreaterThan(0);
  const unitCost = ev(g, 'dishUnitCost(dishById("new1"), 214)');
  const stockBefore = J(g, 'JSON.parse(JSON.stringify(dishState().stock))');
  const cashBefore = ev(g, 'GAME.sel.cash()');
  bookTo(g, 215);
  const rec = J(g, 'memberState().dishTastings.records["new1"]');
  expect(rec.phase).toBe('tasting'); // 还没试吃完，不出反馈
  expect(rec.sold).toBe(expectSold);
  expect(rec.rev).toBe(expectSold * 32); // 试吃价 40 × 8 折
  expect(rec.cost).toBeCloseTo(expectSold * unitCost, 2);
  expect(rec.lastDay).toBe(214);
  expect(ev(g, 'memberState().dishTastings.soldTotal')).toBe(expectSold);
  expect(ev(g, 'memberState().dishTastings.revTotal')).toBe(expectSold * 32);
  expect(ev(g, 'dishById("new1").soldTotal')).toBe(expectSold);
  const stockAfter = J(g, 'dishState().stock');
  const use = J(g, 'dishState().stockUse');
  for (const inv of Object.keys(use)) {
    expect(stockAfter[inv].qty).toBeCloseTo(stockBefore[inv].qty - use[inv], 2);
  }
  expect(use['鸡精/调味包']).toBeGreaterThanOrEqual(expectSold);
  expect(ev(g, 'GAME.sel.cash()')).toBe(cashBefore); // 进账已在门店结算里
  expect(ev(g, 'membReconcile().ok')).toBe(true);
});

test('反馈分档：品质定价演算热烈/中规中矩/平平，可复现，试吃完自动出反馈', () => {
  const g = fresh();
  addDish(g, 'hot1', { name: '招牌酸汤鱼', quality: 92, price: 32 });
  addDish(g, 'mid1', { name: '家常小炒', quality: 70, price: 40 });
  addDish(g, 'flat1', { name: '贵价拼盘', quality: 42, price: 68 });
  const calc = id => J(g, `membTastingFeedbackCalc(dishById("${id}"),
    { discount: 0.8, tastePrice: Math.round(dishById("${id}").price * 0.8),
      ratingSum: 0, ratingCnt: 0, sold: 50, rev: 1600, cost: 600, round: 1, startDay: 214 },
    dishState())`);
  const hot = calc('hot1'), mid = calc('mid1'), flat = calc('flat1');
  expect(hot.grade).toBe('hot'); expect(hot.gradeLabel).toBe('反响热烈');
  expect(hot.praise).toBeGreaterThanOrEqual(0.68);
  expect(mid.grade).toBe('mid'); expect(mid.gradeLabel).toBe('中规中矩');
  expect(flat.grade).toBe('flat'); expect(flat.gradeLabel).toBe('反响平平');
  expect(hot.repurchase).toBeGreaterThan(mid.repurchase);
  expect(mid.repurchase).toBeGreaterThan(flat.repurchase);
  expect(calc('hot1')).toEqual(hot); // 同菜同轮可复现，不掷随机流
  // 同品质定价越贵好评越低
  ev(g, 'dishById("mid1").price = 80');
  expect(calc('mid1').praise).toBeLessThan(mid.praise);
  ev(g, 'dishById("mid1").price = 40');
  // 全流程：试吃 3 天结完账，反馈自动出来
  expect(J(g, 'GAME.mut.member.tastingStart("hot1", { days: 3, discount: 0.8 })').ok).toBe(true);
  bookTo(g, 216); // 结 214、215 两天
  expect(ev(g, 'memberState().dishTastings.records["hot1"].phase')).toBe('tasting');
  bookTo(g, 217); // 结完 216（试吃最后一天）
  const rec = J(g, 'memberState().dishTastings.records["hot1"]');
  expect(rec.phase).toBe('feedback');
  expect(rec.feedback.grade).toBe('hot');
  expect(rec.feedback.sampled).toBe(rec.sold);
  expect(rec.sold).toBeGreaterThan(0);
  expect(rec.feedback.praise).toBeGreaterThanOrEqual(0.68);
  const view = J(g, 'GAME.sel.memberDishTastings()');
  expect(view.feedback.length).toBe(1);
  expect(view.feedback[0].feedback.gradeLabel).toBe('反响热烈');
});

test('上市加成与口碑：热烈首周 ×1.25 落口碑，平平 ×0.8，降价 ×0.9，回炉再试吃', () => {
  // 热烈直接上市
  const g = fresh();
  addDish(g, 'hot1', { name: '招牌酸汤鱼', quality: 92, price: 32 });
  expect(J(g, 'GAME.mut.member.tastingStart("hot1", { days: 3, discount: 0.8 })').ok).toBe(true);
  bookTo(g, 217);
  const wBefore = ev(g, 'dishWeight(dishState(), dishById("hot1"), false, 1, 217)');
  expect(J(g, 'GAME.mut.member.newDishDecide("hot1", "direct")').ok).toBe(true);
  expect(ev(g, 'dishState().menu.indexOf("hot1")')).toBeGreaterThanOrEqual(0);
  expect(ev(g, 'dishById("hot1").stage')).toBe('新品');
  const rec = J(g, 'memberState().dishTastings.records["hot1"]');
  expect(rec.phase).toBe('launched');
  expect(rec.boost.mult).toBe(1.25);
  expect(rec.boost.fromDay).toBe(217);
  expect(rec.boost.untilDay).toBe(223); // 首周 7 天
  const wBoost = ev(g, 'dishWeight(dishState(), dishById("hot1"), false, 1, 217)');
  expect(wBoost / wBefore).toBeCloseTo(1.25 * 1.15, 2); // 首周加成 × 新品新鲜感
  const wAfter = ev(g, 'dishWeight(dishState(), dishById("hot1"), false, 1, 224)');
  expect(wAfter).toBeCloseTo(wBefore * 1.15, 5); // 首周过后只剩新品新鲜感
  const pend = J(g, 'GAME.state.customers.pending.filter(function(p){ return p.kind === "memberTasting"; })');
  expect(pend.length).toBe(8); // 2 家店 × 4 个客层
  expect(pend.filter(p => p.seg === 'family').every(p => p.delta === 0.6)).toBe(true);
  expect(pend.every(p => p.delta > 0)).toBe(true);
  // 平平直接上市：首周慢两成 + 一小笔怨言
  const g2 = fresh();
  addDish(g2, 'flat1', { name: '贵价拼盘', quality: 42, price: 68 });
  expect(J(g2, 'GAME.mut.member.tastingStart("flat1", { days: 3, discount: 0.8 })').ok).toBe(true);
  bookTo(g2, 217);
  expect(ev(g2, 'memberState().dishTastings.records["flat1"].feedback.grade')).toBe('flat');
  expect(J(g2, 'GAME.mut.member.newDishDecide("flat1", "direct")').ok).toBe(true);
  expect(ev(g2, 'memberState().dishTastings.records["flat1"].boost.mult')).toBe(0.8);
  const pend2 = J(g2, 'GAME.state.customers.pending.filter(function(p){ return p.kind === "memberTasting"; })');
  expect(pend2.length).toBe(8);
  expect(pend2.every(p => p.delta < 0)).toBe(true);
  // 平平降一成价上市：价真降、首周只慢一成
  const g3 = fresh();
  addDish(g3, 'flat1', { name: '贵价拼盘', quality: 42, price: 68 });
  expect(J(g3, 'GAME.mut.member.tastingStart("flat1", { days: 3, discount: 0.8 })').ok).toBe(true);
  bookTo(g3, 217);
  expect(J(g3, 'GAME.mut.member.newDishDecide("flat1", "discount")').ok).toBe(true);
  expect(ev(g3, 'dishById("flat1").price')).toBe(61);
  expect(ev(g3, 'memberState().dishTastings.records["flat1"].boost.mult')).toBe(0.9);
  // 平平回炉改配方：花钱、3 天、品质提一截、能再试吃一轮
  const g4 = fresh();
  addDish(g4, 'flat1', { name: '贵价拼盘', quality: 42, price: 68 });
  expect(J(g4, 'GAME.mut.member.tastingStart("flat1", { days: 3, discount: 0.8 })').ok).toBe(true);
  bookTo(g4, 217);
  const cash4 = ev(g4, 'GAME.sel.cash()');
  expect(J(g4, 'GAME.mut.member.newDishDecide("flat1", "rework")').ok).toBe(true);
  expect(ev(g4, 'GAME.sel.cash()')).toBeLessThan(cash4);
  expect(ev(g4, 'dishById("flat1").stage')).toBe('研发中');
  expect(ev(g4, 'dishById("flat1").rd.result')).toBe('回炉中');
  bookTo(g4, 220);
  expect(ev(g4, 'dishById("flat1").quality')).toBeGreaterThan(42);
  expect(ev(g4, 'dishById("flat1").rd.result')).toBe('口味不稳'); // 42 分回炉一截仍未过 55，可带病再试吃
  expect(J(g4, 'GAME.mut.member.tastingStart("flat1", { days: 3, discount: 0.9 })').ok).toBe(true);
  expect(ev(g4, 'memberState().dishTastings.records["flat1"].round')).toBe(2);
  // 试吃后转入专享位：候选里有它，放进去不占菜位、只卖金卡黑金
  const g5 = fresh();
  addDish(g5, 'hot1', { name: '招牌酸汤鱼', quality: 92, price: 32 });
  expect(J(g5, 'GAME.mut.member.tastingStart("hot1", { days: 3, discount: 0.8 })').ok).toBe(true);
  bookTo(g5, 217);
  expect(J(g5, 'membExclusiveDishCandidates().map(function(c){ return c.dishId; })')).toContain('hot1');
  expect(J(g5, 'GAME.mut.member.newDishDecide("hot1", "exclusive")').ok).toBe(true);
  expect(ev(g5, 'membExclusiveDishView().used')).toBe(1);
  expect(ev(g5, 'dishState().menu.length')).toBe(5);
  const a5 = alloc(g5, 1000, 217);
  expect(a5.hot1).toBeGreaterThan(0);
  expect(a5.hot1).toBeLessThanOrEqual(Math.round(1000 * ev(g5, 'membExclusiveDishEligibleShare()')));
  expect(sumAlloc(a5)).toBe(1000);
});

test('试卖分层：先金卡黑金一周再全员，直接上市不跳步，试卖账进评估', () => {
  const g = fresh();
  addDish(g, 'new1', { name: '酸汤鱼片', quality: 88, price: 40 });
  // 没试吃没试卖：直接上市拒绝，先给金卡黑金卖一周可以
  const direct = J(g, 'GAME.mut.member.newDishDecide("new1", "direct")');
  expect(direct.ok).toBe(false);
  expect(direct.reason).toContain('先让黑金会员尝尝');
  expect(J(g, 'GAME.mut.member.newDishDecide("new1", "presale")').ok).toBe(true);
  expect(ev(g, 'dishState().menu.length')).toBe(6); // 占一个菜位
  expect(ev(g, 'membExclusiveDishView().used')).toBe(0); // 不占专享位
  const eligPaid = Math.round(1000 * ev(g, 'membExclusiveDishEligibleShare()'));
  const a = alloc(g, 1000, 214);
  expect(a.new1).toBeGreaterThan(0);
  expect(a.new1).toBeLessThanOrEqual(eligPaid); // 这一周只有金卡黑金能点
  expect(sumAlloc(a)).toBe(1000);
  // 试卖周结账进记录，卖满一周自动全员开卖并出评估
  bookTo(g, 220); // 结 214–219 六天
  expect(ev(g, 'memberState().dishTastings.records["new1"].phase')).toBe('presale');
  bookTo(g, 221); // 结完 220（试卖最后一天）
  const rec = J(g, 'memberState().dishTastings.records["new1"]');
  expect(rec.phase).toBe('launched');
  expect(rec.presale.sold).toBeGreaterThan(0);
  expect(rec.presale.rev).toBe(rec.presale.sold * 40);
  expect(rec.presale.assessment.sold).toBe(rec.presale.sold);
  expect(rec.presale.assessment.rev).toBe(rec.presale.rev);
  expect(rec.boost.fromDay).toBe(221); // 全员开卖起算首周
  expect(rec.boost.mult).toBeGreaterThanOrEqual(0.95);
  expect(rec.boost.mult).toBeLessThanOrEqual(1.05); // 没试吃反馈，中规中矩 ± 评估微调
  const a2 = alloc(g, 1000, 221);
  expect(a2.new1).toBeGreaterThan(eligPaid); // 全员都能点了
  expect(sumAlloc(a2)).toBe(1000);
  // 试吃 + 分层 + 专享同时在场：三份人不串池
  const g2 = fresh();
  addDish(g2, 'taste1', { name: '试吃新菜', quality: 88, price: 40 });
  addDish(g2, 'pre1', { name: '先尝新菜', quality: 85, price: 38 });
  expect(J(g2, 'GAME.mut.member.exclusiveDishSet("dish4")').ok).toBe(true);
  expect(J(g2, 'GAME.mut.member.tastingStart("taste1", { days: 5, discount: 0.8 })').ok).toBe(true);
  expect(J(g2, 'GAME.mut.member.newDishDecide("pre1", "presale")').ok).toBe(true);
  const blackPaid = Math.round(1000 * ev(g2, 'membTastingEligibleShare()'));
  const elig2 = Math.round(1000 * ev(g2, 'membExclusiveDishEligibleShare()'));
  const a3 = alloc(g2, 1000, 214);
  expect(a3.taste1).toBeGreaterThan(0);
  expect(a3.taste1).toBeLessThanOrEqual(blackPaid);
  expect(a3.pre1).toBeGreaterThan(0);
  expect(a3.dish4).toBeGreaterThan(0);
  expect(a3.taste1 + a3.pre1 + a3.dish4).toBeLessThanOrEqual(elig2);
  expect(sumAlloc(a3)).toBe(1000);
});

test('旧档可读与存档往返：无字段是没试吃过，往返后照常卖', () => {
  const g = fresh();
  ev(g, `(function(){ var c = JSON.parse(JSON.stringify(GAME.state.member));
    delete c.dishTastings; delete c.exclusiveDishes;
    GAME.state.member = c; memberRestore(); })()`);
  const view = J(g, 'GAME.sel.memberDishTastings()');
  expect(view.active).toEqual([]);
  expect(view.feedback).toEqual([]);
  addDish(g, 'new1', { name: '酸汤鱼片', quality: 88, price: 40 });
  expect(J(g, 'GAME.mut.member.tastingStart("new1", { days: 5, discount: 0.8 })').ok).toBe(true);
  ev(g, `GAME.state.member = JSON.parse(JSON.stringify(GAME.state.member));
    GAME.state.dishes = JSON.parse(JSON.stringify(GAME.state.dishes));
    memberRestore(); dishRestore();`);
  const a = alloc(g, 1000, 214);
  expect(a.new1).toBeGreaterThan(0);
  expect(sumAlloc(a)).toBe(1000);
  expect(J(g, 'GAME.sel.memberDishTastings()').active[0].name).toBe('酸汤鱼片');
});

test('界面：会员页试吃卡、菜品页入口、标记与文案、取消零副作用', () => {
  const g = fresh();
  addDish(g, 'new1', { name: '酸汤鱼片', quality: 88, price: 40 });
  put(g, '__el', { innerHTML: '', querySelectorAll: () => [] });
  ev(g, 'memberCenterHome(__el)');
  let html = g.__el.innerHTML;
  expect(html).toContain('黑金新品优先试吃');
  expect(html).toContain('酸汤鱼片');
  expect(html).toContain('data-memb-taste-pick');
  expect(html).toContain('data-memb-taste-days');
  expect(html).toContain('data-memb-taste-discount');
  expect(html).toContain('data-memb-taste-start');
  expect(html).toContain('先给金卡黑金卖一周');
  expect(html).toContain('min-height:44px');
  expect(ev(g, 'dishPanelHTML()')).toContain('黑金试吃与新菜上市');
  expect(ev(g, 'dishPanelHTML()')).toContain('开启黑金试吃');
  expect(ev(g, 'dishLibraryHTML()')).toContain('酸汤鱼片');
  // 开启试吃后：会员页、菜品库、门店菜单都标明
  expect(J(g, 'GAME.mut.member.tastingStart("new1", { days: 3, discount: 0.8 })').ok).toBe(true);
  ev(g, 'memberCenterHome(__el)');
  html = g.__el.innerHTML;
  expect(html).toContain('正在试吃 · 酸汤鱼片');
  expect(html).toContain('只有黑金会员能点');
  expect(ev(g, 'dishLibraryHTML()')).toContain('黑金试吃中');
  ev(g, 'GAME.state.stores.list[0].todayCust = 300;');
  expect(ev(g, 'dishStoreMenuHTML(GAME.state.stores.list[0])')).toContain('黑金试吃中');
  // 反馈出来后拍板按钮齐全
  bookTo(g, 217);
  ev(g, 'memberCenterHome(__el)');
  html = g.__el.innerHTML;
  expect(html).toContain('等你拍板 · 酸汤鱼片');
  expect(html).toContain('反响');
  for (const label of ['直接全员上市', '先给金卡黑金卖一周', '降一成价上市', '放进专享位', '回炉改配方', '先不上']) {
    expect(html).toContain(label);
  }
  for (const w of ['状态机', '权重', '系数', '模型口径', '指挥中心', '工作台皮肤', 'Agent', '模拟', '效用', '客层', '系统', '二期开放', '饱和', 'memberOnly', 'dishTastings']) {
    expect(html, '禁词：' + w).not.toContain(w);
    expect(ev(g, 'dishPanelHTML()'), '菜品页禁词：' + w).not.toContain(w);
  }
  // 点击开启：取消确认零副作用，确认后真开启
  const g2 = fresh();
  addDish(g2, 'new1', { name: '酸汤鱼片', quality: 88, price: 40 });
  const before = snap(g2);
  ev(g2, `window.confirm = function(){ return false; };
    var __pick = { dataset: {}, value: 'new1' };
    var __days = { dataset: {}, value: '5' };
    var __disc = { dataset: {}, value: '0.8' };
    var __btn = { dataset: {}, addEventListener: function(e2, fn){ __btn.fn = fn; } };
    var __el2 = { innerHTML: '', querySelectorAll: function(sel){
      if (sel === '[data-memb-taste-start]') return [__btn];
      if (sel === '[data-memb-taste-pick]') return [__pick];
      if (sel === '[data-memb-taste-days]') return [__days];
      if (sel === '[data-memb-taste-discount]') return [__disc];
      return [];
    } };
    memberCenterHome(__el2); __btn.fn();`);
  expect(snap(g2)).toBe(before);
  ev(g2, 'window.confirm = function(){ return true; }; __btn.fn();');
  expect(ev(g2, 'memberState().dishTastings.records["new1"].phase')).toBe('tasting');
  expect(ev(g2, 'memberState().dishTastings.records["new1"].days')).toBe(5);
});
