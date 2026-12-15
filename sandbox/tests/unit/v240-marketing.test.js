/* twin v2.40 · 品牌营销与公关：促销排期预算 / 品牌联名分成 / 明星代言
 * 与出事联动危机 / 新品发布会接菜品上市 / 媒体投放渠道 / 食安风波里
 * 营销放大与灭火。全部真账：花钱真扣、效果进来客（abTrafficFactor）
 * 与口碑（customers.addImpulse）、活动营收只记账不重复进现金。
 * 状态挂已持久化的 abtest.brand，旧档无 brand 零变化。
 * 加载：newmods（customers/dish 等）+ marketing/abtest + crisis。 */
import { test, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { runInContext } from 'node:vm';
import { fileURLToPath } from 'node:url';
import { ev } from './harness.js';
import { createGameWithNewMods } from './newmods-harness.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
function fresh(day = 214, cash = 2000000) {
  const g = createGameWithNewMods();
  runInContext(fs.readFileSync(path.join(SB, 'marketing', 'abtest.js'), 'utf8'), g, { filename: 'abtest.js' });
  runInContext(fs.readFileSync(path.join(SB, 'crisis', 'crisis.js'), 'utf8'), g, { filename: 'crisis.js' });
  ev(g, `GAME.state.time.day = ${day};
    GAME.state.stores.list = [
      { id: 1, name: '行无疆·广州1店', city: '广州', status: '营业中', revenue: 9000, profit: 2000, health: 90, seats: 80 },
      { id: 2, name: '行无疆·客村店', city: '广州', status: '营业中', revenue: 7000, profit: 1500, health: 88, seats: 60 },
      { id: 3, name: '行无疆·江南西店', city: '广州', status: '营业中', revenue: 6000, profit: 1200, health: 85, seats: 70 },
      { id: 4, name: '行无疆·体育西店', city: '广州', status: '营业中', revenue: 5000, profit: 1000, health: 82, seats: 60 }
    ];
    GAME.state.money.cash = ${cash};
    CRISIS_PARAMS.smearDailyChance = 0; CRISIS_PARAMS.mediaVisitChance = 0; CRISIS_PARAMS.rivalPileChance = 0;
    custState();
    var _cs = crisisState(); _cs.graceUntil = 0; _cs._day = ${day};`);
  return g;
}
function J(g, code) { return JSON.parse(ev(g, `JSON.stringify(${code})`)); }
function cash(g) { return ev(g, 'GAME.state.money.cash'); }
function tick(g, day) { ev(g, `GAME.state.time.day = ${day}; abDayTick(${day});`); }
function injectDayStats(g, from, to, paidPerStore, revPerStore) {
  ev(g, `GAME.state.sim2.cust = GAME.state.sim2.cust || {};
    GAME.state.sim2.cust.dayStats = GAME.state.sim2.cust.dayStats || {};
    for (var d = ${from}; d <= ${to}; d++) {
      GAME.state.sim2.cust.dayStats[d] = {};
      GAME.state.stores.list.forEach(function (s) {
        GAME.state.sim2.cust.dayStats[d][s.id] = { paid: ${paidPerStore}, revC: ${revPerStore} * 100 };
      });
    }`);
}

test('默认开局零变化：没做活动不建 brand、客流恒 1、现金不动、议论不放大', () => {
  const g = fresh();
  expect(ev(g, 'abBrandHasState()')).toBe(false);
  expect(ev(g, 'abBrandTrafficFactor(GAME.state.stores.list[0], 214)')).toBe(1);
  expect(ev(g, 'abTrafficFactor(1, 214)')).toBe(1);
  const html = ev(g, 'abCenterHTML()');
  expect(html).toContain('把牌子做响一点');
  expect(html).toContain('促销活动');
  expect(html).toContain('品牌联名');
  expect(html).toContain('请人代言');
  expect(html).toContain('新品发布会');
  expect(html).toContain('媒体宣传');
  expect(html).toContain('data-ab-brand-act="promo"');
  for (const banned of ['状态机', '决策引擎', '规则引擎', '内部模型', '模型口径', '工作台皮肤', 'GOAP', 'Utility AI', 'LLM', '三层架构', '系数', '权重']) {
    expect(html).not.toContain(banned);
  }
  tick(g, 220);
  expect(ev(g, 'abBrandHasState()')).toBe(false); // 日推进也不凭空建
  expect(cash(g)).toBe(2000000);
  expect(ev(g, `crisisMarketingHeatDelta({ kind: '食安', mktDampenUntil: -1 }, 220)`)).toBe(0);
});

test('现金不足零副作用：五件事都拒绝且不建状态、不扣钱', () => {
  const g = fresh(214, 100);
  expect(J(g, `GAME.mut.brand.bookPromo('secondHalf', { days: 7 })`).ok).toBe(false);
  expect(J(g, `GAME.mut.brand.signCollab('shancha', {})`).ok).toBe(false);
  expect(J(g, `GAME.mut.brand.signEndorser('blogger', {})`).ok).toBe(false);
  expect(J(g, `GAME.mut.brand.buyMedia('radio', {})`).ok).toBe(false);
  expect(cash(g)).toBe(100);
  expect(ev(g, 'abBrandHasState()')).toBe(false);
});

test('促销活动：排期预算真扣、客流真涨、逐日实账对账不重复进现金、取消退八成', () => {
  const g = fresh();
  const r = J(g, `GAME.mut.brand.bookPromo('secondHalf', { days: 7, startOffset: 0, tier: 'normal' })`);
  expect(r.ok).toBe(true);
  expect(r.cost).toBe(520 * 4 * 7); // 每店每天预算 × 4 家店 × 7 天
  expect(cash(g)).toBe(2000000 - r.cost);
  expect(ev(g, 'abTrafficFactor(1, 214)')).toBeCloseTo(1.12, 10);
  expect(ev(g, 'abTrafficFactor(1, 221)')).toBe(1); // 办完即停
  // 同玩法叠办拒绝、不扣钱
  expect(J(g, `GAME.mut.brand.bookPromo('secondHalf', { days: 3 })`).ok).toBe(false);
  expect(cash(g)).toBe(2000000 - r.cost);
  // 期间每店每天实账 ¥10,000，收尾对账；营收不重复进现金
  injectDayStats(g, 214, 220, 200, 10000);
  tick(g, 221);
  const promo = J(g, 'abBrandState().promos[0]');
  expect(promo.status).toBe('已结束');
  expect(promo.summary.days).toBe(7);
  expect(promo.summary.revenue).toBe(4 * 10000 * 7);
  expect(promo.summary.orders).toBe(4 * 200 * 7);
  expect(promo.summary.baselineRevenue).toBe((9000 + 7000 + 6000 + 5000) * 7);
  expect(promo.summary.revenueChange).toBe(280000 - 189000);
  expect(cash(g)).toBe(2000000 - r.cost); // 记账不进钱
  // 排期未开办可取消，退八成真进现金
  const r2 = J(g, `GAME.mut.brand.bookPromo('setMeal', { days: 7, startOffset: 3 })`);
  expect(r2.ok).toBe(true);
  const before = cash(g);
  const c = J(g, `GAME.mut.brand.cancelPromo('${r2.promo.id}')`);
  expect(c.ok).toBe(true);
  expect(c.refund).toBe(Math.round(r2.cost * 0.8));
  expect(cash(g)).toBe(before + c.refund);
});

test('品牌联名：合作费真扣、互带客流与口碑、分成逐日按实账真付、欠账补付与收摊', () => {
  const g = fresh();
  const pend0 = ev(g, 'GAME.state.customers.pending.length');
  const r = J(g, `GAME.mut.brand.signCollab('shancha', { days: 14 })`);
  expect(r.ok).toBe(true);
  expect(r.cost).toBe(30000);
  expect(cash(g)).toBe(2000000 - 30000);
  expect(ev(g, 'abBrandTrafficFactor(1, 214)')).toBeCloseTo(1.08, 10);
  expect(ev(g, 'GAME.state.customers.pending.length')).toBeGreaterThan(pend0); // 学生层口碑进账
  // 每店每天实账 ¥10,000：联名销售额估 10%、分成 30% → 每天 ¥1,200
  injectDayStats(g, 214, 230, 200, 10000);
  tick(g, 217); // 记 214/215/216 三天
  let col = J(g, 'abBrandState().collabs[0]');
  expect(col.sharePaid).toBe(3600);
  expect(col.shareOwed).toBe(0);
  expect(cash(g)).toBe(2000000 - 30000 - 3600);
  // 现金见底：分成先记欠账不编钱，有钱了优先补付
  ev(g, 'GAME.state.money.cash = 0');
  tick(g, 218);
  col = J(g, 'abBrandState().collabs[0]');
  expect(col.shareOwed).toBe(1200);
  expect(cash(g)).toBe(0);
  ev(g, 'GAME.state.money.cash = 500000');
  tick(g, 219);
  col = J(g, 'abBrandState().collabs[0]');
  expect(col.shareOwed).toBe(0);
  expect(col.sharePaid).toBe(3600 + 2400);
  // 欠账太多对方提前收摊
  ev(g, 'abBrandState().collabs[0].shareOwed = 25000; GAME.state.money.cash = 0;');
  tick(g, 220);
  col = J(g, 'abBrandState().collabs[0]');
  expect(col.status).toBe('已结束');
  expect(col.endedEarly).toContain('提前收摊');
});

test('明星代言：签约费真扣、曝光带来客与口碑、出事联动危机成案、解约追回八成', () => {
  const g = fresh(260);
  const r = J(g, `GAME.mut.brand.signEndorser('blogger', { days: 30 })`);
  expect(r.ok).toBe(true);
  expect(r.cost).toBe(60000);
  expect(cash(g)).toBe(2000000 - 60000);
  expect(ev(g, 'abBrandTrafficFactor(1, 260)')).toBeCloseTo(1.07, 10);
  // 一次只请一位
  expect(J(g, `GAME.mut.brand.signEndorser('athlete', {})`).ok).toBe(false);
  // 代言人出事（风险拉满验链路）：危机成案、牌子蒙尘来客变少
  ev(g, 'abBrandState().endorsers[0].riskDaily = 1');
  tick(g, 261);
  const con = J(g, 'abBrandState().endorsers[0]');
  expect(con.scandal).toBe(true);
  expect(con.crisisRef).toBeTruthy();
  const cases = J(g, `crisisState().active.filter(c => c.sub === '代言人风波')`);
  expect(cases.length).toBe(1);
  expect(cases[0].state).toBe('进行中');
  expect(cases[0].heat).toBeGreaterThanOrEqual(60);
  expect(ev(g, 'abBrandTrafficFactor(1, 261)')).toBeCloseTo(0.94, 10);
  // 解约追回剩余费用八成真进现金，客流恢复
  const before = cash(g);
  const t = J(g, `GAME.mut.brand.terminateEndorser('${con.id}')`);
  expect(t.ok).toBe(true);
  const remain = con.endDay - 261 + 1;
  expect(t.refund).toBe(Math.round(60000 * remain / 30 * 0.8));
  expect(cash(g)).toBe(before + t.refund);
  expect(ev(g, 'abBrandTrafficFactor(1, 261)')).toBe(1);
});

test('代言力挺：风波期间来客打折，危机平息后自动恢复并记账', () => {
  const g = fresh(260);
  J(g, `GAME.mut.brand.signEndorser('athlete', { days: 30 })`);
  const s = J(g, 'GAME.mut.brand.scandal()');
  expect(s.ok).toBe(true);
  expect(J(g, 'GAME.mut.brand.standByEndorser()').ok).toBe(true);
  expect(ev(g, 'abBrandTrafficFactor(1, 260)')).toBeCloseTo(0.94, 10);
  ev(g, `crisisState().active.forEach(c => { c.state = '已平息'; c.closedDay = 260; });`);
  tick(g, 261);
  const con = J(g, 'abBrandState().endorsers[0]');
  expect(con.scandalResolved).toBe(true);
  expect(con.status).toBe('进行中');
  expect(ev(g, 'abBrandTrafficFactor(1, 261)')).toBeCloseTo(1.05, 10);
});

test('新品发布会：接刚上架菜、媒体到场、首周销量真记；试卖待裁决菜当天正式上架', () => {
  const g = fresh();
  ev(g, `dishState();
    var _d = dishState().library.filter(x => dishState().menu.indexOf(x.id) >= 0)[0];
    _d.onDay = 214;`);
  const dishId = ev(g, 'dishState().library.filter(x => dishState().menu.indexOf(x.id) >= 0 && x.onDay === 214)[0].id');
  const price = ev(g, `dishById('${dishId}').price`);
  expect(J(g, 'GAME.mut.brand.launchable()').some(d => d.dishId === dishId)).toBe(true);
  const r = J(g, `GAME.mut.brand.scheduleLaunch('${dishId}', 'media', {})`);
  expect(r.ok).toBe(true);
  expect(r.cost).toBe(30000);
  expect(cash(g)).toBe(2000000 - 30000);
  expect(r.launch.held).toBe(true);
  expect(r.launch.mediaCount).toBeGreaterThan(0);
  expect(ev(g, 'abBrandTrafficFactor(1, 214)')).toBeCloseTo(1.08, 10);
  // 首周逐日销量进 dish.hist，收尾汇总真记（不重复进现金）
  ev(g, `var _dish = dishById('${dishId}');
    _dish.hist = [];
    for (var d = 214; d <= 220; d++) _dish.hist.push({ day: d, sold: 40, rating: 4.5 });`);
  tick(g, 221);
  const launch = J(g, 'abBrandState().launches[0]');
  expect(launch.status).toBe('已结束');
  expect(launch.firstWeekSold).toBe(280);
  expect(launch.priceAtLaunch).toBe(price);
  expect(cash(g)).toBe(2000000 - 30000);
  // 同一道菜不能再办第二次
  expect(J(g, `GAME.mut.brand.scheduleLaunch('${dishId}', 'tasting', {})`).ok).toBe(false);

  // 试卖待裁决的菜：发布会当天走正式上架
  const g2 = fresh();
  const trialId = ev(g2, `(function () {
    var st = dishState();
    var d = st.library.filter(x => st.menu.indexOf(x.id) < 0)[0] || st.library[0];
    st.menu = st.menu.filter(id => id !== d.id);
    d.stage = '试卖中'; d.rd = d.rd || {}; d.rd.qaVerdict = ''; d.rd.result = '';
    st.trials[d.id] = { status: '待裁决' };
    return d.id;
  })()`);
  const r2 = J(g2, `GAME.mut.brand.scheduleLaunch('${trialId}', 'tasting', {})`);
  expect(r2.ok).toBe(true);
  expect(r2.launch.launchedDish).toBe(true);
  expect(ev(g2, `dishState().menu.indexOf('${trialId}') >= 0`)).toBe(true);
  expect(ev(g2, `dishById('${trialId}').onDay`)).toBe(214);
});

test('媒体宣传：渠道投放真扣、受众口碑、媒体关系、连投疲劳、到期停', () => {
  const g = fresh();
  const rel0 = ev(g, 'crisisMediaRelation()');
  const r = J(g, `GAME.mut.brand.buyMedia('localLife', { days: 7 })`);
  expect(r.ok).toBe(true);
  expect(r.cost).toBe(3000 * 7);
  expect(cash(g)).toBe(2000000 - 21000);
  expect(ev(g, 'abBrandTrafficFactor(1, 214)')).toBeCloseTo(1.05, 10);
  expect(ev(g, 'crisisMediaRelation()')).toBe(rel0 + 2);
  expect(J(g, `GAME.mut.brand.buyMedia('localLife', { days: 7 })`).ok).toBe(false); // 同渠道叠投拒绝
  tick(g, 221);
  expect(J(g, 'abBrandState().media[0]').status).toBe('已结束');
  expect(ev(g, 'abBrandTrafficFactor(1, 221)')).toBe(1);
  // 21 天内同渠道再投：效果打八五折
  const pre = J(g, `GAME.mut.brand.mediaPreview('localLife', { days: 7 })`);
  expect(pre.ok).toBe(true);
  expect(pre.traffic).toBeCloseTo(0.05 * 0.85, 10);
});

test('食安风波联动：推广不停议论放大、暂停止损、灭火降温、平息后转机宣传', () => {
  const g = fresh(260);
  J(g, `GAME.mut.brand.bookPromo('setMeal', { days: 14 })`);
  const omen = J(g, `GAME.mut.crisis.raiseOmen('食安', { storeId: 1, sub: '后厨卫生被拍' })`);
  const c = J(g, `GAME.mut.crisis.openCase('${omen.id}')`);
  expect(c && c.level).toBe(2);
  const deltaRunning = ev(g, `crisisHeatDailyDelta(crisisState().active[0], 261, false)`);
  expect(deltaRunning).toBe(4 + 2); // 基础升温 + 推广放大
  // 暂停推广：客流增益停、议论改降温
  expect(J(g, 'GAME.mut.brand.pauseAll()').ok).toBe(true);
  expect(ev(g, 'abBrandTrafficFactor(1, 260)')).toBe(1);
  expect(ev(g, `crisisHeatDailyDelta(crisisState().active[0], 261, false)`)).toBe(4 - 1);
  // 灭火：真扣 ¥20,000，议论当下降 10、媒体关系回暖、持续降温
  const heat0 = ev(g, 'crisisState().active[0].heat');
  const rel0 = ev(g, 'crisisMediaRelation()');
  const before = cash(g);
  const damp = J(g, `GAME.mut.brand.crisisDampen('${c.id}', 'brief')`);
  expect(damp.ok).toBe(true);
  expect(cash(g)).toBe(before - 20000);
  expect(ev(g, 'crisisState().active[0].heat')).toBe(heat0 - 10);
  expect(ev(g, 'crisisMediaRelation()')).toBe(rel0 + 2);
  expect(ev(g, `crisisHeatDailyDelta(crisisState().active[0], 261, false)`)).toBe(4 - 1 - 3);
  // 风波平息后趁势宣传转机
  ev(g, `crisisState().active[0].state = '已平息'; crisisState().active[0].closedDay = 260;`);
  expect(J(g, 'GAME.mut.brand.resumeAll()').ok).toBe(true);
  const rec = J(g, 'GAME.mut.brand.recoveryBoost()');
  expect(rec.ok).toBe(true);
  expect(rec.cost).toBe(30000);
  expect(ev(g, 'abBrandTrafficFactor(1, 260)')).toBeGreaterThan(1.09); // 促销 + 转机宣传
});

test('存档往返与旧档懒补齐：brand 随 abtest 恢复，旧档无 brand 照常开办', () => {
  const g = fresh();
  J(g, `GAME.mut.brand.bookPromo('memberDay', { days: 7 })`);
  J(g, `GAME.mut.brand.buyMedia('radio', { days: 7 })`);
  const saved = ev(g, 'JSON.stringify(GAME.state.abtest)');
  ev(g, `GAME.state.abtest = JSON.parse(${JSON.stringify(saved)}); abRestore();`);
  expect(ev(g, 'abBrandState().promos.length')).toBe(1);
  expect(ev(g, 'abBrandState().media.length')).toBe(1);
  expect(ev(g, 'abBrandState()._day')).toBe(214);
  expect(ev(g, 'abBrandTrafficFactor(1, 214)')).toBeCloseTo(1.07 * 1 + 0.04, 10);
  // 旧档：abtest 里没有 brand
  ev(g, 'delete GAME.state.abtest.brand; abRestore();');
  expect(ev(g, 'abBrandHasState()')).toBe(false);
  expect(ev(g, 'abBrandTrafficFactor(1, 214)')).toBe(1);
  expect(J(g, 'GAME.sel.brandMkt()').promos.length).toBe(0);
  expect(J(g, `GAME.mut.brand.bookPromo('memberDay', { days: 3 })`).ok).toBe(true);
  expect(ev(g, 'abBrandState().promos.length')).toBe(1);
});
