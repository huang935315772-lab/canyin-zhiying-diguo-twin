/* twin v2.26 · 会员专属菜专享位（MEMBER-DESIGN §8.4）。
 * 全网两个位子、金卡黑金可点、不占十二个菜单位；专享菜是真菜品，
 * 销量只从金卡黑金那份结账客流里分（会员生意 45% × 金卡黑金人数
 * 占比，开局约 6.3%），营收/食材/配方成本差额走 dishes 既有结账
 * 归属真账；来客每道 +0.8% 封顶 +1.6%，口碑放满一周落一笔。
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
  ev(g, 'membExclusiveDishView()'); // 先对齐一次标记，之后的快照才稳
  return g;
}
function J(g, code) { return JSON.parse(ev(g, `JSON.stringify(${code})`)); }
function snap(g) {
  return ev(g, 'JSON.stringify({ m: GAME.state.member, d: GAME.state.dishes, cash: GAME.state.money.cash })');
}
function alloc(g, paid) {
  return J(g, `dishAttributeStoreDay(dishState(), GAME.state.stores.list[0], ${paid || 1000}, GAME.state.time.day)`);
}
function sumAlloc(a) { return Object.values(a).reduce((n, v) => n + v, 0); }

test('定案数值与谁能点：两道、金卡黑金可点、能点客流约 6.3%', () => {
  const g = fresh();
  expect(ev(g, 'MEMB_PARAMS.exclusiveSlots')).toBe(2);
  expect(ev(g, 'MEMB_PARAMS.exclusiveDishAttraction')).toBe(1.5);
  expect(ev(g, 'MEMB_PARAMS.exclusiveDishTrafficEach')).toBe(0.008);
  expect(ev(g, 'MEMB_PARAMS.exclusiveDishTrafficCap')).toBe(0.016);
  expect(J(g, 'MEMB_PARAMS.exclusiveDishRepWeekly')).toEqual({ office: 0.35, student: 0.2, family: 0.5, tourist: 0.15 });
  expect(ev(g, 'membExclusiveDishCanOrder("normal")')).toBe(false);
  expect(ev(g, 'membExclusiveDishCanOrder("silver")')).toBe(false);
  expect(ev(g, 'membExclusiveDishCanOrder("gold")')).toBe(true);
  expect(ev(g, 'membExclusiveDishCanOrder("black")')).toBe(true);
  const share = ev(g, 'membExclusiveDishEligibleShare()');
  expect(share).toBeGreaterThan(0.06);
  expect(share).toBeLessThan(0.066);
  const view = J(g, 'GAME.sel.memberExclusiveDishes()');
  expect(view.cap).toBe(2); expect(view.used).toBe(0);
  expect(view.slots).toEqual([null, null]);
  expect(view.candidates.length).toBe(5); // 种子五道都在菜单上、都能挑
  expect(view.candidates.every(c => c.onMenu)).toBe(true);
});

test('设/上限/轮换/撤下：第三道拒绝且零副作用，换菜原子', () => {
  const g = fresh();
  // 预检/确认文案/一览只读
  const before = snap(g);
  expect(J(g, 'GAME.mut.member.exclusiveDishPreview("dish4")').ok).toBe(true);
  const txt = ev(g, 'membExclusiveDishConfirmText("dish4")');
  expect(txt).toContain('金卡和黑金');
  expect(txt).toContain('不占菜单的十二个位子');
  expect(txt).toContain('从菜单撤下');
  expect(snap(g)).toBe(before);

  expect(J(g, 'GAME.mut.member.exclusiveDishSet("dish4")').ok).toBe(true);
  expect(ev(g, 'dishState().menu.length')).toBe(4); // 菜位空出来
  expect(ev(g, 'dishById("dish4").memberOnly')).toBe(true);
  expect(J(g, 'GAME.mut.member.exclusiveDishSet("dish5")').ok).toBe(true);
  expect(ev(g, 'dishState().menu.length')).toBe(3);

  // 上限 2 道：第三道拒绝，说明原因，零副作用
  const full = snap(g);
  const third = J(g, 'GAME.mut.member.exclusiveDishSet("dish3")');
  expect(third.ok).toBe(false);
  expect(third.reason).toContain('两个位子');
  expect(J(g, 'GAME.mut.member.exclusiveDishSet("dish4")').ok).toBe(false); // 已在位子上
  expect(snap(g)).toBe(full);

  // 没定型的菜不能挑，轮换失败不丢原来的菜
  ev(g, `dishState().library.push(
    { id: 'rd1', name: '在研新菜', cat: '热菜', price: 40, quality: 70, stage: '研发中', onDay: null, recipe: [], rating: 0, ratingCnt: 0, soldToday: 0, soldTotal: 0, hist: [], priceChanges: [], rd: null },
    { id: 'tr1', name: '试卖新菜', cat: '热菜', price: 40, quality: 70, stage: '试卖中', onDay: null, recipe: [], rating: 0, ratingCnt: 0, soldToday: 0, soldTotal: 0, hist: [], priceChanges: [], rd: null },
    { id: 'off1', name: '没卖过的菜', cat: '热菜', price: 40, quality: 70, stage: '已下架', onDay: null, recipe: [], rating: 0, ratingCnt: 0, soldToday: 0, soldTotal: 0, hist: [], priceChanges: [], rd: null })`);
  const beforeBad = snap(g);
  for (const id of ['rd1', 'tr1', 'off1', '不存在']) {
    expect(J(g, `GAME.mut.member.exclusiveDishRotate("dish4", "${id}")`).ok).toBe(false);
  }
  expect(snap(g)).toBe(beforeBad);

  // 轮换：dish4 撤下停卖，dish3 进位子并从菜单撤下，位子数不变
  expect(J(g, 'GAME.mut.member.exclusiveDishRotate("dish4", "dish3")').ok).toBe(true);
  expect(ev(g, 'dishById("dish4").memberOnly')).toBe(false);
  expect(ev(g, 'dishById("dish4").stage')).toBe('已下架');
  expect(ev(g, 'dishById("dish3").memberOnly')).toBe(true);
  expect(ev(g, 'dishState().menu.length')).toBe(2);
  expect(J(g, 'membExclusiveDishView().slots.map(function(s){ return s && s.dishId; })')).toEqual(['dish3', 'dish5']);

  // 撤下：先停卖，位子空出；再上菜单占菜位
  const cancelTxt = ev(g, 'membExclusiveDishCancelConfirmText("dish5")');
  expect(cancelTxt).toContain('先停卖');
  expect(J(g, 'GAME.mut.member.exclusiveDishCancel("dish5")').ok).toBe(true);
  expect(ev(g, 'dishById("dish5").stage')).toBe('已下架');
  expect(ev(g, 'dishState().menu.length')).toBe(2);
  expect(J(g, 'GAME.mut.member.exclusiveDishCancel("dish5")').ok).toBe(false);
  expect(ev(g, 'dishLaunch("dish5") && dishState().menu.length')).toBe(3);
  expect(ev(g, 'membExclusiveDishView().used')).toBe(1);

  // 菜品侧动作同步收位子：专享菜直接上架 / 直接下架
  expect(ev(g, 'dishLaunch("dish3") && dishState().menu.length')).toBe(4);
  expect(ev(g, 'membExclusiveDishView().used')).toBe(0);
  expect(ev(g, 'dishById("dish3").memberOnly')).toBe(false);
  expect(J(g, 'GAME.mut.member.exclusiveDishSet("dish4")').ok).toBe(true); // 停卖的菜也能进位子
  expect(ev(g, 'dishById("dish4").stage')).toBe('稳定');
  expect(ev(g, 'dishRetire("dish4")')).toBe(true);
  expect(ev(g, 'membExclusiveDishView().used')).toBe(0);
  expect(ev(g, 'dishById("dish4").memberOnly')).toBe(false);
});

test('不占菜单位：菜单满 12 道时专享菜照卖，空出的位子能再上菜', () => {
  const g = fresh();
  ev(g, `(function(){
    var cats = ['饮品', '甜品', '小吃'];
    for (var i = 1; i <= 9; i++) {
      dishState().library.push({ id: 'extra' + i, name: '轮换菜' + i, cat: cats[i % 3], price: 30, quality: 70,
        stage: '已下架', onDay: 200, recipe: [], rating: 0, ratingCnt: 0, soldToday: 0, soldTotal: 100,
        hist: [], priceChanges: [], rd: null, limited: false, source: '自研' });
    }
    for (var j = 1; j <= 7; j++) dishLaunch('extra' + j);
  })()`);
  expect(ev(g, 'dishState().menu.length')).toBe(12); // 菜单位满
  expect(J(g, 'GAME.mut.member.exclusiveDishSet("dish4")').ok).toBe(true);
  expect(ev(g, 'dishState().menu.length')).toBe(11);
  expect(ev(g, 'dishLaunch("extra8") && dishState().menu.length')).toBe(12); // 空位再上菜
  // 菜单满着，专享菜照样卖；停卖的菜进第二个位子也不占菜位
  expect(J(g, 'GAME.mut.member.exclusiveDishSet("extra9")').ok).toBe(true);
  expect(ev(g, 'dishState().menu.length')).toBe(12);
  const a = alloc(g, 1000);
  expect(a.dish4).toBeGreaterThan(0);
  expect(a.extra9).toBeGreaterThan(0);
  expect(sumAlloc(a)).toBe(1000);
});

test('金卡可点、低等级不可点：销量只从金卡黑金客流里分', () => {
  const g = fresh();
  const base = alloc(g, 1000); // 无专享菜的原归属
  expect(sumAlloc(base)).toBe(1000);
  expect(J(g, 'GAME.mut.member.exclusiveDishSet("dish4")').ok).toBe(true);
  const share = ev(g, 'membExclusiveDishEligibleShare()');
  const eligiblePaid = Math.round(1000 * share);
  const a = alloc(g, 1000);
  expect(a.dish4).toBeGreaterThan(0);
  expect(a.dish4).toBeLessThanOrEqual(eligiblePaid); // 一份都不从普通客人里来
  expect(sumAlloc(a)).toBe(1000); // 总份数仍是真实结账人数
  // 两道专享菜合计也不超过能点的人数
  expect(J(g, 'GAME.mut.member.exclusiveDishSet("dish5")').ok).toBe(true);
  const a2 = alloc(g, 1000);
  expect(a2.dish4 + a2.dish5).toBeLessThanOrEqual(eligiblePaid);
  expect(a2.dish4).toBeGreaterThan(0); expect(a2.dish5).toBeGreaterThan(0);
  expect(sumAlloc(a2)).toBe(1000);
  // 金卡黑金归零（银卡再多也没用）：专享菜一份卖不掉，菜单照常分满
  ev(g, `(function(){ var st = memberState();
    st.total -= (st.byTier.gold + st.byTier.black);
    st.byTier.silver += st.byTier.gold + st.byTier.black;
    st.byTier.gold = 0; st.byTier.black = 0; })()`);
  expect(ev(g, 'membExclusiveDishEligibleShare()')).toBe(0);
  const a3 = alloc(g, 1000);
  expect(a3.dish4).toBe(0); expect(a3.dish5).toBe(0);
  expect(sumAlloc(a3)).toBe(1000);
  // 食材封顶不串池：花椒只够做 3 份烤鱼，专享菜封顶、余量回菜单
  const g2 = fresh();
  expect(J(g2, 'GAME.mut.member.exclusiveDishSet("dish4")').ok).toBe(true);
  ev(g2, 'dishState().stock["花椒"].qty = 0.09');
  const a4 = alloc(g2, 1000);
  expect(a4.dish4).toBeLessThanOrEqual(3);
  expect(sumAlloc(a4)).toBe(1000);
  // 食材断货：专享菜售罄记 0，客人转去点菜单菜
  ev(g2, 'dishState().stock["花椒"].qty = 0; _dishRefreshLimits(dishState(), 214);');
  expect(ev(g2, '!!dishState()._soldout["dish4"]')).toBe(true);
  const a5 = alloc(g2, 1000);
  expect(a5.dish4).toBe(0);
  expect(sumAlloc(a5)).toBe(1000);
});

test('销量营收成本真账：归属账、库存、配方差额都对得上，现金不重复进', () => {
  const g = fresh();
  expect(J(g, 'GAME.mut.member.exclusiveDishSet("dish4")').ok).toBe(true);
  ev(g, 'GAME.state.stores.list[0].todayCust = 300; GAME.state.stores.list[1].todayCust = 200;');
  const alloc1 = J(g, 'dishAttributeStoreDay(dishState(), GAME.state.stores.list[0], 300, 214)');
  const alloc2 = J(g, 'dishAttributeStoreDay(dishState(), GAME.state.stores.list[1], 200, 214)');
  const expectSold = alloc1.dish4 + alloc2.dish4;
  expect(expectSold).toBeGreaterThan(0);
  const unitCost = ev(g, 'dishUnitCost(dishById("dish4"), 214)');
  const lib = J(g, 'dishState().library.map(function(d){ return { id: d.id, price: d.price, cost: dishUnitCost(d, 214) }; })');
  const byId = Object.fromEntries(lib.map(d => [d.id, d]));
  const expectDelta1 = Object.entries(alloc1).reduce((n, [id, sold]) => {
    if (!sold) return n;
    const revC = Math.round(sold * byId[id].price * 100);
    return n + Math.round(sold * byId[id].cost * 100) - Math.round(revC * 38 / 100);
  }, 0);
  const stockBefore = J(g, 'JSON.parse(JSON.stringify(dishState().stock))');
  const cashBefore = ev(g, 'GAME.sel.cash()');
  const soldTotalBefore = ev(g, 'dishById("dish4").soldTotal');
  ev(g, 'GAME.state.time.day = 215; dishDayTick(215);'); // 结 214 那天的账
  const rec = J(g, 'memberState().exclusiveDishes.stats["dish4"]');
  expect(rec.sold).toBe(expectSold);
  expect(rec.rev).toBe(expectSold * 68); // 炭火烤鱼 ¥68
  expect(rec.cost).toBeCloseTo(expectSold * unitCost, 2);
  expect(rec.lastDay).toBe(214);
  expect(rec.lastSold).toBe(expectSold);
  expect(rec.lastRev).toBe(expectSold * 68);
  expect(ev(g, 'memberState().exclusiveDishes.soldTotal')).toBe(expectSold);
  expect(ev(g, 'memberState().exclusiveDishes.revTotal')).toBe(expectSold * 68);
  expect(ev(g, 'dishById("dish4").soldToday')).toBe(expectSold);
  expect(ev(g, 'dishById("dish4").soldTotal')).toBe(soldTotalBefore + expectSold);
  expect(ev(g, 'dishState()._foodDelta[1]')).toBe(expectDelta1); // 配方成本差额含专享菜
  const stockAfter = J(g, 'dishState().stock');
  const use = J(g, 'dishState().stockUse');
  for (const inv of Object.keys(use)) {
    expect(stockAfter[inv].qty).toBeCloseTo(stockBefore[inv].qty - use[inv], 2);
  }
  expect(use['鸡精/调味包']).toBeGreaterThanOrEqual(expectSold); // 专享菜每份 1 包
  expect(ev(g, 'GAME.sel.cash()')).toBe(cashBefore); // 进账已在门店结算里，不重复进现金
  expect(ev(g, 'membReconcile().ok')).toBe(true);
});

test('吸引力与口碑：来客每道 +0.8%，放满一周落口碑、没满不落', () => {
  const g = fresh();
  const f0 = ev(g, 'dishMenuFactor(GAME.state.stores.list[0], 214)');
  expect(J(g, 'GAME.mut.member.exclusiveDishSet("dish4")').ok).toBe(true);
  expect(ev(g, 'dishMenuFactor(GAME.state.stores.list[0], 214)')).toBeCloseTo(f0 + 0.008, 3);
  expect(J(g, 'GAME.mut.member.exclusiveDishSet("dish5")').ok).toBe(true);
  expect(ev(g, 'dishMenuFactor(GAME.state.stores.list[0], 214)')).toBeCloseTo(f0 + 0.016, 3);
  expect(J(g, 'GAME.mut.member.exclusiveDishCancel("dish5")').ok).toBe(true);
  expect(ev(g, 'dishMenuFactor(GAME.state.stores.list[0], 214)')).toBeCloseTo(f0 + 0.008, 3);
  // 口碑：放满 6 天不落，满 7 天各店按客层落一笔
  const tickTo = day => ev(g, `memberState()._day = ${day - 1}; GAME.state.time.day = ${day}; memberDayTick(${day});`);
  tickTo(220);
  expect(ev(g, 'GAME.state.customers.pending.filter(function(p){ return p.kind === "memberDish"; }).length')).toBe(0);
  tickTo(221);
  const pend = J(g, 'GAME.state.customers.pending.filter(function(p){ return p.kind === "memberDish"; })');
  expect(pend.length).toBe(8); // 2 家店 × 4 个客层（只剩一道专享菜）
  const family = pend.filter(p => p.seg === 'family');
  expect(family.length).toBe(2);
  expect(family.every(p => p.delta === 0.5)).toBe(true);
  expect(pend.filter(p => p.seg === 'tourist').every(p => p.delta === 0.15)).toBe(true);
  expect(pend.every(p => p.delta > 0)).toBe(true); // 对普通客人无负面
});

test('旧档可读与存档往返：无字段是两个空位，往返后照常卖', () => {
  const g = fresh();
  ev(g, `(function(){ var c = JSON.parse(JSON.stringify(GAME.state.member));
    delete c.exclusiveDishes; GAME.state.member = c; memberRestore(); })()`);
  expect(J(g, 'membExclusiveDishView().slots')).toEqual([null, null]);
  expect(J(g, 'GAME.mut.member.exclusiveDishSet("dish4")').ok).toBe(true);
  expect(J(g, 'GAME.mut.member.exclusiveDishSet("dish5")').ok).toBe(true);
  // 往返：member 与 dishes 一起序列化再恢复，标记丢了也能按位子卖
  ev(g, `GAME.state.member = JSON.parse(JSON.stringify(GAME.state.member));
    GAME.state.dishes = JSON.parse(JSON.stringify(GAME.state.dishes));
    dishById("dish4").memberOnly = false;
    memberRestore(); dishRestore();`);
  const a = alloc(g, 1000);
  expect(a.dish4).toBeGreaterThan(0);
  expect(a.dish5).toBeGreaterThan(0);
  const view = J(g, 'membExclusiveDishView()');
  expect(view.used).toBe(2);
  expect(view.slots.map(s => s.name)).toEqual(['炭火烤鱼（小份）', '时令小炒拼盘']);
  expect(ev(g, 'dishById("dish4").memberOnly')).toBe(true); // 对齐时补回标记
  expect(ev(g, 'dishState().menu.length')).toBe(3);
});

test('界面：两个位子、选菜换菜撤下、销量进账展示、文案无禁词、取消零副作用', () => {
  const g = fresh();
  expect(J(g, 'GAME.mut.member.exclusiveDishSet("dish4")').ok).toBe(true);
  ev(g, 'GAME.state.stores.list[0].todayCust = 300; GAME.state.time.day = 215; dishDayTick(215);');
  put(g, '__el', { innerHTML: '', querySelectorAll: () => [] });
  ev(g, 'memberCenterHome(__el)');
  const html = g.__el.innerHTML;
  expect(html).toContain('金卡黑金专享菜');
  expect(html).toContain('位子一 · 炭火烤鱼（小份）');
  expect(html).toContain('位子二 · 还空着');
  expect(html).toContain('累计卖出');
  expect(html).toContain('进账');
  expect(html).toContain('食材花了');
  expect(html).toContain('data-memb-dish-pick="0"');
  expect(html).toContain('data-memb-dish-pick="1"');
  expect(html).toContain('data-memb-dish-set="1"');
  expect(html).toContain('data-memb-dish-cancel="dish4"');
  expect(html).toContain('换成这道');
  expect(html).toContain('放进这个位子');
  expect(html).toContain('min-height:44px');
  for (const w of ['状态机', '权重', '系数', '模型口径', '指挥中心', '工作台皮肤', 'Agent', '模拟', '效用', '客层', '系统', '二期开放', '饱和', 'memberOnly']) {
    expect(html, '禁词：' + w).not.toContain(w);
  }
  // 菜品库与门店菜单也标明专享
  expect(ev(g, 'dishLibraryHTML()')).toContain('金卡黑金专享');
  expect(ev(g, 'dishLibraryHTML()')).toContain('不占菜单位子');
  ev(g, 'GAME.state.stores.list[0].todayCust = 300;');
  expect(ev(g, 'dishStoreMenuHTML(GAME.state.stores.list[0])')).toContain('金卡黑金专享');
  // 点击放菜：取消确认零副作用，确认后真放进去
  const g2 = fresh();
  const before = snap(g2);
  ev(g2, `window.confirm = function(){ return false; };
    var __sel = { dataset: { membDishPick: '0' }, value: 'dish5' };
    var __btn = { dataset: { membDishSet: '0' }, addEventListener: function(e2, fn){ __btn.fn = fn; } };
    var __el2 = { innerHTML: '', querySelectorAll: function(sel){
      if (sel === '[data-memb-dish-set]') return [__btn];
      if (sel === '[data-memb-dish-pick]') return [__sel];
      return [];
    } };
    memberCenterHome(__el2); __btn.fn();`);
  expect(snap(g2)).toBe(before);
  ev(g2, 'window.confirm = function(){ return true; }; __btn.fn();');
  expect(ev(g2, 'membExclusiveDishView().slots[0].dishId')).toBe('dish5');
  expect(ev(g2, 'dishState().menu.length')).toBe(4);
});
