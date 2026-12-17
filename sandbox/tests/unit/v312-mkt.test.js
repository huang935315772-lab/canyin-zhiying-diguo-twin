/* twin v3.12 · 品牌与市场营销中心真实经营校准（marketing/abtest.js）：
 * 月/季预算排期与六渠道份额、活动立项预估→素材审核→排期开投→
 * 复盘（增量按招客份量分摊、会员券/外卖活动先留份额、只算一遍）、
 * 花钱过大事聚合门（近30天同类满 ¥10,000 口径与会员/外卖一致）、
 * 声量只经既有来客入口封顶。开局零变化、旧档无 plan 懒补齐。 */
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
function snap(g) {
  return J(g, `({ cash: GAME.state.money.cash,
    brand: GAME.state.abtest && GAME.state.abtest.brand ? GAME.state.abtest.brand : null })`);
}
function stubGate(g) {
  ev(g, `GAME.state.gateCalls = [];
  governanceMajorExecuteGate = function (kind, cost, opts) {
    GAME.state.gateCalls.push({ kind: kind, cost: cost, confirmed: !!(opts && opts.founderConfirmed) });
    if (cost >= 10000 && !(opts && opts.founderConfirmed)) {
      return { ok: false, needFounderConfirm: true, founderMustDecide: true,
        blockedBy: ['founder'], majorKind: kind, amountYuan: cost, reason: '这件大事须你亲手拍板' };
    }
    return null;
  };`);
}

test('开局零变化：没定预算没立项不建 plan、客流恒 1、预算卡与复盘卡只读', () => {
  const g = fresh();
  expect(ev(g, 'abMktPeekPlan()')).toBeNull();
  expect(ev(g, 'abBrandHasState()')).toBe(false);
  expect(ev(g, 'abTrafficFactor(1, 214)')).toBe(1);
  const html = ev(g, 'abCenterHTML()');
  expect(html).toContain('这一期的钱怎么排');
  expect(html).toContain('立项投一场');
  expect(html).toContain('投完的账，复盘看看');
  expect(html).toContain('data-ab-mkt-act="budget"');
  expect(html).toContain('外卖曝光');
  expect(html).toContain('团购');
  for (const banned of ['状态机', '决策引擎', '规则引擎', '内部模型', '模型口径', '工作台皮肤', 'LLM', '系数', '权重', '第214天']) {
    expect(html).not.toContain(banned);
  }
  expect(J(g, 'GAME.sel.mktPlan()').budget).toBeNull();
  tick(g, 220);
  expect(ev(g, 'abMktPeekPlan()')).toBeNull();
  expect(cash(g)).toBe(2000000);
});

test('预算排期：月盘子分六渠道、已花从既有账现算、超份额拦下零副作用', () => {
  const g = fresh(); // 214 = 2026-12-03 前后，自然月盘子
  const r = J(g, `GAME.mut.brand.setBudget({ period: 'month', total: 60000 })`);
  expect(r.ok).toBe(true);
  expect(r.view.total).toBe(60000);
  const rows = Object.fromEntries(r.view.rows.map(x => [x.channel, x]));
  expect(rows.dinein.alloc).toBe(18000);   // 30%
  expect(rows.delivery.alloc).toBe(12000); // 20%
  expect(rows.groupbuy.alloc).toBe(9000);  // 15%
  expect(rows.social.alloc).toBe(12000);
  expect(rows.ground.alloc).toBe(3000);
  expect(rows.brand.alloc).toBe(6000);
  // 份额凑不满十成拒绝、不改盘子
  const before = snap(g);
  expect(J(g, `GAME.mut.brand.setBudget({ period: 'month', total: 60000, alloc: { dinein: 50 } })`).ok).toBe(false);
  expect(J(g, `GAME.mut.brand.setBudget({ period: '__proto__', total: 60000 })`).ok).toBe(false);
  expect(snap(g)).toEqual(before);
  // 社媒投放归社媒份额：本地生活号 7 天 ¥21,000 > 社媒 ¥12,000，被预算拦、零副作用
  const blocked = J(g, `GAME.mut.brand.buyMedia('localLife', { days: 7 })`);
  expect(blocked.ok).toBe(false);
  expect(blocked.budgetBlocked).toBe(true);
  expect(snap(g)).toEqual(before);
  // 堂食促销 ¥14,560 在堂食份额 ¥18,000 内，放行且已花现算
  const promo = J(g, `GAME.mut.brand.bookPromo('secondHalf', { days: 7 })`);
  expect(promo.ok).toBe(true);
  const view = J(g, 'GAME.mut.brand.budgetView()');
  const dinein = view.rows.find(x => x.channel === 'dinein');
  expect(dinein.spent).toBe(14560);
  expect(dinein.remaining).toBe(18000 - 14560);
  expect(view.spent).toBe(14560);
  // 季度盘子覆盖当期口径
  const q = J(g, `GAME.mut.brand.setBudget({ period: 'quarter', total: 150000 })`);
  expect(q.ok).toBe(true);
  expect(q.view.period).toBe('quarter');
  expect(q.view.rows.find(x => x.channel === 'dinein').alloc).toBe(45000);
});

test('大事聚合门：立项开投与既有促销都过门，被拦零副作用、确认后才办', () => {
  const g = fresh();
  stubGate(g);
  const c = J(g, `GAME.mut.brand.createCampaign('social', { budget: 20000, days: 7 })`);
  expect(c.ok).toBe(true);
  expect(cash(g)).toBe(2000000); // 立项不花钱
  expect(J(g, `GAME.mut.brand.reviewCreative('${c.campaign.id}', '行无疆招牌菜现做现上桌，欢迎来尝。')`).ok).toBe(true);
  const before = snap(g);
  const blocked = J(g, `GAME.mut.brand.launchCampaign('${c.campaign.id}', {})`);
  expect(blocked.ok).toBe(false);
  expect(blocked.needFounderConfirm).toBe(true);
  expect(blocked.cost).toBe(20000);
  expect(snap(g)).toEqual(before); // 被拦一分不动、状态不改
  const ok = J(g, `GAME.mut.brand.launchCampaign('${c.campaign.id}', { founderConfirmed: true })`);
  expect(ok.ok).toBe(true);
  expect(cash(g)).toBe(2000000 - 20000);
  // 既有促销同样过门
  const before2 = snap(g);
  expect(J(g, `GAME.mut.brand.bookPromo('setMeal', { days: 7 })`).needFounderConfirm).toBe(true);
  expect(snap(g)).toEqual(before2);
  expect(J(g, `GAME.mut.brand.bookPromo('setMeal', { days: 7, founderConfirmed: true })`).ok).toBe(true);
  const calls = J(g, 'GAME.state.gateCalls');
  expect(calls.every(x => x.kind === 'invest')).toBe(true);
  expect(calls.length).toBe(4);
});

test('立项预估→素材审核→排期开投：预估真算、夸大文案驳回、开投进来客封顶', () => {
  const g = fresh();
  const pre = J(g, `GAME.mut.brand.campaignPreview('dinein', { budget: 20000, days: 7 })`);
  expect(pre.ok).toBe(true);
  expect(pre.forecast.exposure).toBe(Math.round(20000 / 60 * 1000));
  expect(pre.forecast.visits).toBeGreaterThan(0);
  expect(pre.forecast.revenue).toBe(pre.forecast.visits * 33);
  expect(pre.forecast.roi).toBeGreaterThan(0);
  // 坏渠道/原型键拒绝零副作用
  const before = snap(g);
  expect(J(g, `GAME.mut.brand.createCampaign('__proto__', { budget: 20000 })`).ok).toBe(false);
  expect(J(g, `GAME.mut.brand.createCampaign('constructor', { budget: 20000 })`).ok).toBe(false);
  expect(snap(g)).toEqual(before);
  expect(ev(g, '({}).polluted')).toBeUndefined();

  const c = J(g, `GAME.mut.brand.createCampaign('delivery', { budget: 20000, days: 7, startOffset: 1 })`);
  expect(c.ok).toBe(true);
  // 同渠道叠立项拒绝
  expect(J(g, `GAME.mut.brand.createCampaign('delivery', { budget: 10000, days: 7 })`).ok).toBe(false);
  // 没过审不能开投、不扣钱
  expect(J(g, `GAME.mut.brand.launchCampaign('${c.campaign.id}', {})`).ok).toBe(false);
  expect(cash(g)).toBe(2000000);
  // 夸大文案驳回
  const rej = J(g, `GAME.mut.brand.reviewCreative('${c.campaign.id}', '行无疆全城第一、最好吃，不来吃就亏大了！')`);
  expect(rej.ok).toBe(false);
  expect(rej.rejected).toBe(true);
  expect(rej.reason).toContain('夸大说法');
  expect(J(g, 'abMktCampaigns()[0]').status).toBe('素材被驳回');
  // 改稳妥文案过审、排期明天开投
  expect(J(g, `GAME.mut.brand.reviewCreative('${c.campaign.id}', '行无疆招牌菜现做现上桌，外卖到家也热乎。')`).ok).toBe(true);
  const launch = J(g, `GAME.mut.brand.launchCampaign('${c.campaign.id}', {})`);
  expect(launch.ok).toBe(true);
  expect(cash(g)).toBe(2000000 - 20000);
  expect(launch.campaign.startDay).toBe(215);
  expect(ev(g, 'abTrafficFactor(1, 214)')).toBe(1); // 还没到排期日不招客
  const f = ev(g, 'abTrafficFactor(1, 215)');
  expect(f).toBeGreaterThan(1);
  expect(f).toBeLessThanOrEqual(1.35); // 既有总封顶
  // 排期未开投取消退八成
  const cancel = J(g, `GAME.mut.brand.cancelCampaign('${c.campaign.id}')`);
  expect(cancel.ok).toBe(true);
  expect(cancel.refund).toBe(16000);
  expect(cash(g)).toBe(2000000 - 20000 + 16000);
  expect(ev(g, 'abTrafficFactor(1, 215)')).toBe(1);
});

test('复盘增量只算一遍：两场同投分摊增量、会员券先留份额、投入产出真算', () => {
  const g = fresh();
  // 两场同日开投（堂食 + 社媒），基线日营收 ¥27,000
  const a = J(g, `GAME.mut.brand.createCampaign('dinein', { budget: 20000, days: 7 })`).campaign;
  const b = J(g, `GAME.mut.brand.createCampaign('social', { budget: 20000, days: 7 })`).campaign;
  for (const c of [a, b]) {
    J(g, `GAME.mut.brand.reviewCreative('${c.id}', '行无疆招牌菜现做现上桌，欢迎来尝。')`);
    expect(J(g, `GAME.mut.brand.launchCampaign('${c.id}', {})`).ok).toBe(true);
  }
  expect(cash(g)).toBe(2000000 - 40000);
  // 期间每店每天实账 ¥10,000（全店 ¥40,000/天），比基线多 ¥13,000/天
  injectDayStats(g, 214, 220, 250, 10000);
  tick(g, 221);
  const camps = J(g, 'abMktCampaigns()');
  expect(camps.every(x => x.status === '已结束')).toBe(true);
  const reviews = camps.map(x => x.review);
  expect(reviews[0].days).toBe(7);
  expect(reviews[0].actualRevenue).toBe(280000);
  expect(reviews[0].baselineRevenue).toBe(27000 * 7);
  const totalAttributed = reviews[0].attributedRevenue + reviews[1].attributedRevenue;
  // 两场分到的加起来正好是真多卖的那一截（¥91,000），不双计
  expect(Math.abs(totalAttributed - 91000)).toBeLessThanOrEqual(2);
  expect(reviews[0].roi).toBeCloseTo(reviews[0].attributedRevenue / 20000, 2);
  expect(reviews[0].forecastVisits).toBeGreaterThan(0);
  const list = J(g, 'GAME.mut.brand.reviewList(6)');
  expect(list.length).toBe(2);
  const html = ev(g, 'abCenterHTML()');
  expect(html).toContain('多卖的那一截只算一遍');
  expect(cash(g)).toBe(2000000 - 40000); // 复盘记账不重复进现金

  // 会员发券同日进行：先给会员留份额，营销分到的变少
  const g2 = fresh();
  const c2 = J(g2, `GAME.mut.brand.createCampaign('dinein', { budget: 20000, days: 7 })`).campaign;
  J(g2, `GAME.mut.brand.reviewCreative('${c2.id}', '行无疆招牌菜现做现上桌，欢迎来尝。')`);
  J(g2, `GAME.mut.brand.launchCampaign('${c2.id}', {})`);
  ev(g2, `GAME.state.member = { layer: { campaigns: [
    { id: 'layer-1', kind: 'wake', state: 'open', startDay: 214, settleDay: 220 } ] } };
    GAME.state.platforms = { campaigns: [
    { id: 'PCAM1', status: '进行中', startDay: 214, endDay: 220, boost: 0.1 } ] };`);
  injectDayStats(g2, 214, 220, 250, 10000);
  tick(g2, 221);
  const rev2 = J(g2, 'abMktCampaigns()[0]').review;
  expect(rev2.attributedRevenue).toBeLessThan(91000); // 会员券与外卖活动那份不算营销的
  expect(rev2.attributedRevenue).toBeGreaterThan(0);
});

test('存档往返与坏数据清洗：plan 随 abtest 恢复，原型键/天文数收回界内', () => {
  const g = fresh();
  J(g, `GAME.mut.brand.setBudget({ period: 'month', total: 120000 })`); // 团购份额 ¥18,000，够这一场 ¥15,000
  const c = J(g, `GAME.mut.brand.createCampaign('groupbuy', { budget: 15000, days: 7 })`).campaign;
  J(g, `GAME.mut.brand.reviewCreative('${c.id}', '双人团购套餐上架了，约上朋友来吃。')`);
  J(g, `GAME.mut.brand.launchCampaign('${c.id}', {})`);
  const saved = ev(g, 'JSON.stringify(GAME.state.abtest)');
  ev(g, `GAME.state.abtest = JSON.parse(${JSON.stringify(saved)}); abRestore();`);
  expect(J(g, 'GAME.sel.mktPlan()').budget.total).toBe(120000);
  expect(J(g, 'abMktCampaigns()').length).toBe(1);
  expect(ev(g, 'abTrafficFactor(1, 214)')).toBeGreaterThan(1);
  // 旧档：没有 plan
  ev(g, 'delete GAME.state.abtest.brand.plan; abRestore();');
  expect(ev(g, 'abMktPeekPlan()')).toBeNull();
  expect(J(g, `GAME.mut.brand.setBudget({ period: 'month', total: 30000 })`).ok).toBe(true);
  // 坏数据清洗
  ev(g, `GAME.state.abtest.brand.plan = JSON.parse(JSON.stringify({
    seq: 'x',
    budgets: [{ period: 'month', startDay: 214, total: 1e12,
      alloc: { dinein: 1e9, '__proto__': { polluted: true } } }],
    campaigns: [null,
      { id: 'bad1', mktChannel: '__proto__', status: '进行中', cost: 1e12 },
      { id: 'bad2', mktChannel: 'social', status: '乱写的', budget: 1e12, cost: -5,
        traffic: 99, days: 999, startDay: 214, endDay: 220,
        daily: [{ day: 214, orders: 1e12, revenue: 1e12 }] }]
  }));`);
  const view = J(g, 'GAME.sel.mktPlan()');
  expect(view.budget.total).toBeLessThanOrEqual(2000000);
  const camps = J(g, 'abMktCampaigns()');
  expect(camps.length).toBe(1);
  expect(camps[0].traffic).toBeLessThanOrEqual(0.15);
  expect(camps[0].status).toBe('已取消');
  expect(ev(g, 'abTrafficFactor(1, 214)')).toBeLessThanOrEqual(1.35);
  expect(ev(g, '({}).polluted')).toBeUndefined();
});
