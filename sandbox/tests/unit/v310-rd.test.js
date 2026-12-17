/* twin v3.10 A 组（研发中心按真实连锁餐饮新品开发校准）：
 * 立项→小试打样→内部试吃评审（口味/出品稳定/食材钱三项）
 * →成本核算定价（超线不许进试点，调价/改配方后复核）
 * →1–2 家试点店试卖（分店销量打分真账，差评扣试点店口碑
 * 一处封顶）→评审上市全店推广或淘汰；上市长期垫底触发
 * 淘汰评审。研发钱真扣公司现金，大额进大事聚合口径（满
 * ¥10,000 同其它部门），被拦零副作用；开局零变化，坏数据
 * 清洗，快进与逐日一致。加载顺序同 twin。 */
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
    { id: 1, name: '行无疆·广州1店', city: '广州', health: 88, rating: 4.6, todayCust: 0, status: '营业中' },
    { id: 2, name: '行无疆·深圳1店', city: '深圳', health: 87, rating: 4.5, todayCust: 0, status: '营业中' },
    { id: 3, name: '行无疆·上海1店', city: '上海', health: 89, rating: 4.7, todayCust: 0, status: '营业中' }
  ]; GAME.state.money.cash = 500000;`);
  ev(g, 'custState()'); ev(g, 'memberState()'); ev(g, 'dishState()');
  return g;
}
const J = (g, code) => JSON.parse(ev(g, `JSON.stringify(${code})`));
const cash = g => ev(g, 'GAME.state.money.cash');
function advance(g, days, cust = 0) {
  for (let i = 0; i < days; i++) {
    ev(g, `GAME.state.stores.list.forEach(s => s.todayCust = ${cust});
      GAME.state.time.day += 1; dishDayTick(GAME.state.time.day);`);
  }
}
const ARCH = /状态机|决策引擎|规则引擎|模型口径|内部模型|工作台皮肤|指挥中心|LLM|GOAP|模块|接口|数据库|缓存|渲染|组件|引擎|算法|系数|因子|第\d+天/;
/* 走到成品并试吃评审完，返回菜 id */
function toReview(g, opts) {
  const d = J(g, `GAME.mut.dishes.deepStartResearch(${JSON.stringify(opts)})`);
  expect(d).toBeTruthy();
  advance(g, d.rd.cycleDays + 1, 800);
  const done = J(g, `dishById("${d.id}")`);
  expect(['可试卖', '口味不稳']).toContain(done.rd.result);
  expect(J(g, `GAME.mut.dishes.deepTasting("${d.id}", {})`).ok).toBe(true);
  advance(g, 1, 800);
  return d.id;
}

test('开局零变化：只看项目一览与页面不扣钱不落评审，文案无系统词', () => {
  const g = fresh();
  const cash0 = cash(g);
  const menu0 = ev(g, 'dishState().menu.slice().join(",")');
  const factor0 = ev(g, 'dishMenuFactor(GAME.state.stores.list[0], GAME.state.time.day)');
  const v = J(g, 'GAME.sel.dishRdProjects()');
  expect(v.projects).toEqual([]);
  expect(v.elimReviews).toEqual([]);
  expect(v.dateText).toMatch(/^\d{4}年\d{1,2}月\d{1,2}日$/);
  const html = ev(g, 'dishWorkbenchHTML()');
  const panel = ev(g, 'dishPanelHTML()');
  for (const t of ['上市后卖得怎么样', '立项走全程', '试点店']) expect(html).toContain(t);
  expect(panel).toContain('上市后卖得怎么样');
  expect(html).not.toMatch(ARCH);
  expect(panel).not.toMatch(ARCH);
  expect(cash(g)).toBe(cash0);
  expect(ev(g, 'dishState().menu.slice().join(",")')).toBe(menu0);
  expect(ev(g, 'dishMenuFactor(GAME.state.stores.list[0], GAME.state.time.day)')).toBe(factor0);
  expect(ev(g, 'dishState().ledger.length')).toBe(0);
});

test('全流程：评审三项过线→试点分店真账→评审上市，全程现金对得上', () => {
  const g = fresh();
  const cash0 = cash(g);
  const id = toReview(g, { name: '酸汤虾仁', cat: '热菜', mainInv: '冻品虾仁',
    recipe: [{ inv: '冻品虾仁', qty: 0.3 }, { inv: '青菜（时令）', qty: 0.2 }],
    price: 48, difficulty: 1, budgetTier: 'ample' });
  const proj = J(g, 'GAME.sel.dishRdProjects()').projects.find(x => x.dishId === id);
  expect(proj.phaseLabel).toBe('试点试卖');
  expect(proj.review.taste).toBeGreaterThanOrEqual(55);
  expect(proj.review.stability).toBeGreaterThanOrEqual(50);
  expect(proj.review.costScore).toBeGreaterThan(0);
  expect(proj.review.pass).toBe(true);
  expect(proj.costRate).toBeLessThanOrEqual(proj.redline);
  expect(proj.next.key).toBe('pilot-pick');
  expect(proj.review.dayText).toMatch(/^\d{4}年\d{1,2}月\d{1,2}日$/);
  // 试点超 2 家拒绝，零副作用
  const cashBefore = cash(g);
  expect(ev(g, `GAME.mut.dishes.startTrial("${id}", { storeIds: [1, 2, 3], days: 3, acceptUnstable: true })`)).toBeNull();
  expect(cash(g)).toBe(cashBefore);
  expect(ev(g, `dishById("${id}").stage`)).toBe('研发中');
  expect(J(g, 'dishRdLastBlock()').reason).toContain('1–2 家');
  // 试点价连食材钱都盖不住拒绝
  expect(ev(g, `GAME.mut.dishes.startTrial("${id}", { storeIds: [1], days: 3, trialPrice: 2, acceptUnstable: true })`)).toBeNull();
  expect(cash(g)).toBe(cashBefore);
  // 1–2 家试点：付补贴，分店账真记
  const tr = J(g, `GAME.mut.dishes.startTrial("${id}", { storeIds: [1, 2], days: 3, trialPrice: 44, acceptUnstable: true })`);
  expect(tr).toBeTruthy();
  expect(cashBefore - cash(g)).toBe(3000);
  advance(g, 4, 800);
  const rep = J(g, `dishTrialReport("${id}")`);
  expect(rep.byStore.length).toBe(2);
  expect(rep.byStore[0].storeName).toBe('行无疆·广州1店');
  expect(rep.byStore.reduce((n, b) => n + b.sold, 0)).toBeGreaterThan(0);
  expect(rep.byStore.reduce((n, b) => n + b.sold, 0))
    .toBe(ev(g, `dishState().trials["${id}"].days.reduce((n, d) => n + d.sold, 0)`));
  expect(rep.byStore[0].ratingAvg).toBeGreaterThan(0);
  // 评审上市全店推广
  expect(ev(g, `GAME.mut.dishes.trialDecide("${id}", "launch")`)).toBe(true);
  expect(ev(g, `dishState().menu.indexOf("${id}") >= 0`)).toBe(true);
  expect(ev(g, `dishById("${id}").rd.flow.phase`)).toBe('已上市');
  // 现金 = 研发结清 + 试吃费 + 试点补贴，与台账逐笔对上
  const ledgerSum = ev(g, `dishState().ledger.filter(e => e.dishId === '${id}').reduce((n, e) => n + e.amount, 0)`);
  expect(cash0 - cash(g)).toBe(ledgerSum);
  expect(ev(g, `dishById("${id}").rd.spent`)).toBe(ledgerSum);
});

test('成本红线：食材钱超线评审不过、进不了试点，调价复核过线才放行', () => {
  const g = fresh();
  // 虾仁放足、定价压低：每份食材钱约 ¥13.9，卖 ¥28 占近五成，超 38% 线
  const id = toReview(g, { name: '足量虾仁', cat: '热菜', mainInv: '冻品虾仁',
    recipe: [{ inv: '冻品虾仁', qty: 0.5 }, { inv: '青菜（时令）', qty: 0.2 }],
    price: 28, difficulty: 1, budgetTier: 'ample' });
  const proj = J(g, 'GAME.sel.dishRdProjects()').projects.find(x => x.dishId === id);
  expect(proj.review.pass).toBe(false);
  expect(proj.review.fails).toContain('食材钱超线');
  expect(proj.costRate).toBeGreaterThan(proj.redline);
  expect(proj.next.key).toBe('price-fix');
  const cashBefore = cash(g);
  expect(ev(g, `GAME.mut.dishes.startTrial("${id}", { storeIds: [1], days: 3, acceptUnstable: true })`)).toBeNull();
  expect(cash(g)).toBe(cashBefore); // 被拦零副作用，补贴没付
  expect(J(g, 'dishRdLastBlock()').reason).toContain('评审没过线');
  // 界面卡摆出下一步按钮，照建议价定价并复核
  const html = ev(g, 'dishWorkbenchHTML()');
  expect(html).toContain('内部试吃评审');
  expect(html).toContain('data-dish-act="rd-price-fix"');
  expect(html).not.toMatch(ARCH);
  const fix = J(g, `dishUIAction("rd-price-fix", { id: "${id}", price: ${proj.suggestedPrice} })`);
  expect(fix.ok).toBe(true);
  expect(ev(g, `dishById("${id}").price`)).toBe(proj.suggestedPrice);
  expect(ev(g, `dishById("${id}").rd.flow.review.pass`)).toBe(true);
  expect(ev(g, `GAME.mut.dishes.startTrial("${id}", { storeIds: [1], days: 3, acceptUnstable: true })`)).toBeTruthy();
});

test('评审口味没过线：进不了试点，回炉改配方后旧评审作废', () => {
  const g = fresh();
  const d = J(g, `GAME.mut.dishes.deepStartResearch({ name: '淡味小炒', cat: '热菜',
    recipe: [{ inv: '青菜（时令）', qty: 0.3 }, { inv: '大米（东北）', qty: 0.2 }],
    price: 30, difficulty: 3, budgetTier: 'frugal' })`);
  advance(g, d.rd.cycleDays + 1, 500);
  // 摆成口味做砸的成品再试吃
  ev(g, `dishById("${d.id}").quality = 42;
    dishById("${d.id}").stage = '研发中';
    dishById("${d.id}").rd.result = '口味不稳';
    dishById("${d.id}").rd.qaVerdict = '通过';`);
  expect(J(g, `GAME.mut.dishes.deepTasting("${d.id}", {})`).ok).toBe(true);
  advance(g, 1, 500);
  const review = J(g, `dishById("${d.id}").rd.flow.review`);
  expect(review.pass).toBe(false);
  const cashBefore = cash(g);
  expect(ev(g, `GAME.mut.dishes.startTrial("${d.id}", { storeIds: [1], days: 3, acceptUnstable: true })`)).toBeNull();
  expect(cash(g)).toBe(cashBefore);
  // 回炉真花钱，旧评审作废、须重新试吃
  expect(ev(g, `GAME.mut.dishes.rework("${d.id}")`)).toBe(true);
  expect(cash(g)).toBeLessThan(cashBefore);
  expect(ev(g, `dishById("${d.id}").rd.flow.review`)).toBeNull();
  expect(ev(g, `dishById("${d.id}").rd.flow.tastingDone`)).toBe(false);
});

test('试点差评真扣试点店口碑一处：非试点店不动，累计封顶', () => {
  const g = fresh();
  const id = toReview(g, { name: '试点菜', cat: '热菜', mainInv: '冻品虾仁',
    recipe: [{ inv: '冻品虾仁', qty: 0.3 }, { inv: '青菜（时令）', qty: 0.2 }],
    price: 48, difficulty: 1, budgetTier: 'ample' });
  expect(ev(g, `GAME.mut.dishes.startTrial("${id}", { storeIds: [1], days: 5, trialPrice: 44, acceptUnstable: true })`)).toBeTruthy();
  // 试点中出品砸了：客人打分掉到 4 分以下
  ev(g, `dishById("${id}").quality = 30;`);
  const rating1 = ev(g, 'GAME.state.stores.list[0].rating');
  const rating2 = ev(g, 'GAME.state.stores.list[1].rating');
  advance(g, 6, 800);
  const after1 = ev(g, 'GAME.state.stores.list[0].rating');
  expect(after1).toBeLessThan(rating1);
  expect(rating1 - after1).toBeLessThanOrEqual(0.3 + 1e-9); // 一轮试点封顶
  expect(ev(g, 'GAME.state.stores.list[1].rating')).toBe(rating2); // 非试点店不动
  const rep = J(g, `dishTrialReport("${id}")`);
  expect(rep.byStore[0].repDelta).toBeLessThan(0);
  expect(Math.abs(rep.byStore[0].repDelta)).toBeCloseTo(rating1 - after1, 3);
  // 双双不达标评审淘汰：不许直接全店推广，降价再试只给一次
  expect(rep.verdict).toBe('建议放弃');
  expect(ev(g, `GAME.mut.dishes.trialDecide("${id}", "launch")`)).toBe(false);
  expect(ev(g, `dishState().menu.indexOf("${id}")`)).toBe(-1);
  expect(ev(g, `GAME.mut.dishes.trialDecide("${id}", "extend", { trialPrice: 40 })`)).toBe(true);
  advance(g, 3, 800);
  expect(ev(g, `GAME.mut.dishes.trialDecide("${id}", "extend", { trialPrice: 36 })`)).toBe(false);
  expect(ev(g, `GAME.mut.dishes.trialDecide("${id}", "drop")`)).toBe(true);
  expect(ev(g, `dishById("${id}").stage`)).toBe('已下架');
});

test('大事聚合门：立项承诺满线没确认整笔不动，确认才立项；试吃同口径', () => {
  const g = fresh();
  ev(g, `globalThis.__gateSum = 0;
    globalThis.governanceMajorExecuteGate = function (kind, amt, opts) {
      if (__gateSum + amt >= 10000 && !(opts && opts.founderConfirmed)) {
        return { ok: false, needFounderConfirm: true, founderMustDecide: true,
          aggregated: __gateSum > 0, windowSumYuan: __gateSum, totalYuan: __gateSum + amt,
          amountYuan: amt, reason: '近来同类投入加起来满了要你亲手拍板的那条线。确认要办，请再确认一次；没确认之前一分钱不动、什么都不改。' };
      }
      __gateSum += amt;
      return null;
    };
    globalThis.governanceMajorGateCommit = function () {};
    globalThis.governanceMajorGateRollback = function () {};`);
  const cash0 = cash(g);
  const lib0 = ev(g, 'dishState().library.length');
  const blocked = J(g, `dishUIAction("start-research", { name: '门前菜', cat: '热菜',
    mainInv: '冻品虾仁', recipe: [{ inv: '冻品虾仁', qty: 0.3 }], price: 48,
    difficulty: 2, budgetTier: 'standard', deep: true })`);
  expect(blocked.ok).toBe(false);
  expect(blocked.needFounderConfirm).toBe(true);
  expect(blocked.retry.action).toBe('start-research');
  expect(cash(g)).toBe(cash0);
  expect(ev(g, 'dishState().library.length')).toBe(lib0); // 不留半成品菜
  expect(ev(g, 'dishState().ledger.length')).toBe(0);
  // 老板确认后原样重办
  const retryParams = { ...blocked.retry.params, founderConfirmed: true };
  const ok = J(g, `dishUIAction("start-research", ${JSON.stringify(retryParams)})`);
  expect(ok.ok).toBe(true);
  expect(cash(g)).toBeLessThan(cash0);
  expect(ev(g, '__gateSum')).toBeGreaterThanOrEqual(10000);
  // 试吃费进同一聚合账：没确认被拦且零副作用
  const d = J(g, `dishById("${ok.id}")`);
  advance(g, d.rd.cycleDays + 1, 500);
  const cashBefore = cash(g);
  const taste = J(g, `dishUIAction("deep-tasting", { id: "${ok.id}" })`);
  expect(taste.ok).toBe(false);
  expect(taste.needFounderConfirm).toBe(true);
  expect(cash(g)).toBe(cashBefore);
  expect(ev(g, `dishById("${ok.id}").rd.flow.tasting`)).toBeNull();
  const taste2 = J(g, `dishUIAction("deep-tasting", { id: "${ok.id}", founderConfirmed: true })`);
  expect(taste2.ok).toBe(true);
  expect(cash(g)).toBeLessThan(cashBefore);
});

test('上市长期垫底触发淘汰评审：保留有冷却，清仓/下架走真账腾位子', () => {
  const g = fresh();
  // dish5 上市已久、近两周日均垫底，其余菜卖得动
  ev(g, `var day = GAME.state.time.day;
    dishState().library.forEach(function (d) {
      d.onDay = day - 60; d.hist = [];
      for (var i = 14; i >= 1; i--) d.hist.push({ day: day - i, sold: d.id === 'dish5' ? 20 : 400, rating: 4.2 });
    });`);
  advance(g, 1, 0);
  const v = J(g, 'GAME.sel.dishRdProjects()');
  expect(v.elimReviews.length).toBe(1);
  expect(v.elimReviews[0].dishId).toBe('dish5');
  expect(v.elimReviews[0].avgSold).toBeLessThan(v.elimReviews[0].menuAvg * 0.45);
  const html = ev(g, 'dishWorkbenchHTML()');
  expect(html).toContain('淘汰评审待拍板');
  expect(html).toContain('data-dish-act="elim-review"');
  expect(html).not.toMatch(ARCH);
  // 决定保留：14 天内不再提
  expect(J(g, 'dishUIAction("elim-review", { id: "dish5", decision: "keep" })').ok).toBe(true);
  advance(g, 2, 0);
  expect(J(g, 'GAME.sel.dishRdProjects()').elimReviews).toEqual([]);
  // 另一局：评审决定清仓，到期下架腾位子
  const g2 = fresh();
  ev(g2, `var day = GAME.state.time.day;
    dishState().library.forEach(function (d) {
      d.onDay = day - 60; d.hist = [];
      for (var i = 14; i >= 1; i--) d.hist.push({ day: day - i, sold: d.id === 'dish5' ? 20 : 400, rating: 4.2 });
    });`);
  advance(g2, 1, 0);
  const clear = J(g2, 'dishUIAction("elim-review", { id: "dish5", decision: "clear" })');
  expect(clear.ok).toBe(true);
  expect(ev(g2, 'dishStorePriceOf(1, "dish5")')).toBe(25); // ¥36 七折
  advance(g2, 3, 500);
  expect(ev(g2, 'dishState().menu.indexOf("dish5")')).toBe(-1);
  expect(J(g2, 'GAME.sel.dishRdProjects()').elimReviews).toEqual([]);
});

test('坏数据清洗：原型键与坏评审/坏分店账不进账，存档往返不丢评审', () => {
  const g = fresh();
  const id = toReview(g, { name: '存档菜', cat: '热菜', mainInv: '冻品虾仁',
    recipe: [{ inv: '冻品虾仁', qty: 0.3 }], price: 48, difficulty: 1, budgetTier: 'ample' });
  const snap = ev(g, 'JSON.stringify(GAME.state.dishes)');
  ev(g, `GAME.state.dishes = JSON.parse(${JSON.stringify(snap)}); dishRestore();`);
  expect(ev(g, `dishById("${id}").rd.flow.review.pass`)).toBe(true);
  ev(g, `var st = dishState();
    st.deep.elimReview = JSON.parse('{"__proto__":{"polluted":1},"dish1":{"status":"待评审","day":214,"avgSold":"坏"},"dish2":{"status":"乱写","day":214}}');
    st.trials = JSON.parse('{"__proto__":{"polluted":1},"${id}":{"storeIds":[1],"days":[],"byStore":{"__proto__":{"polluted":1},"1":{"sold":"坏","repDelta":-9}}}}');
    dishById("${id}").rd.flow.review = { taste: 999, stability: '坏', costScore: -5, total: 80, pass: true, fails: '坏' };
    dishRestore();`);
  expect(ev(g, '({}).polluted')).toBeUndefined();
  const dp = J(g, 'dishState().deep.elimReview');
  expect(Object.keys(dp)).toEqual(['dish1']);
  expect(dp.dish1.avgSold).toBe(0);
  const tr = J(g, `dishState().trials["${id}"]`);
  expect(tr.byStore['1'].sold).toBe(0);
  expect(tr.byStore['1'].repDelta).toBe(-0.3); // 口碑扣分封顶清洗
  const review = J(g, `dishById("${id}").rd.flow.review`);
  expect(review.taste).toBe(100);
  expect(review.stability).toBe(0);
  expect(review.pass).toBe(false); // 坏分不许冒充过线
});

test('快进与逐日一致：研发推进、扣款、库存同结果', () => {
  function run(fast) {
    const g = fresh();
    const d = J(g, `GAME.mut.dishes.deepStartResearch({ name: '快进菜', cat: '热菜',
      recipe: [{ inv: '冻品虾仁', qty: 0.3 }, { inv: '青菜（时令）', qty: 0.2 }],
      price: 48, difficulty: 2, budgetTier: 'standard' })`);
    if (fast) {
      ev(g, `GAME.state.stores.list.forEach(s => s.todayCust = 800);
        GAME.state.time.day += 12; dishDayTick(GAME.state.time.day);`);
    } else advance(g, 12, 800);
    return {
      cash: cash(g),
      result: ev(g, `dishById("${d.id}").rd.result`),
      spent: ev(g, `dishById("${d.id}").rd.spent`),
      quality: ev(g, `dishById("${d.id}").quality`),
      shrimp: ev(g, 'dishState().stock["冻品虾仁"].qty'),
      ledger: ev(g, `dishState().ledger.filter(e => e.dishId === '${d.id}').reduce((n, e) => n + e.amount, 0)`),
    };
  }
  expect(run(true)).toEqual(run(false));
});
