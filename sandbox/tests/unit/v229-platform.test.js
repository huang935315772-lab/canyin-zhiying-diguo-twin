/* v2.29 外卖平台深水区：抽成多轮谈判 / 流量位竞价 / 活动补贴分摊 /
 * 差评申诉 / 骑手调度与准时率。加载方式同 v219-platform.test.js。
 * 覆盖：成功与拒绝、底线与冷却、旧档懒补齐、真账（费用只扣一次、
 * 结算只进净应收）、对费率/曝光/评分/订单的真实影响、界面入口文案。 */
import { test, expect } from 'vitest';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createGame, ev } from './harness.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const load = (g, f) => runInContext(fs.readFileSync(path.join(SB, f), 'utf8'), g, { filename: f });
function newGame() { const g = createGame(); load(g, 'delivery.js'); load(g, 'competition/rivals.js'); load(g, 'platform/platforms.js'); return g; }
function signedGame() { const g = newGame(); ev(g, `GAME.mut.platforms.signContract('meituan', {})`); return g; }
const exposure1 = (g) => ev(g, `platformState().storefronts.find(f => f.storeId === 1 && f.platformId === 'meituan').exposure`);
const front1 = (g) => ev(g, `platformState().storefronts.find(f => f.storeId === 1 && f.platformId === 'meituan')`);
const commission = (g) => ev(g, `platActiveContract('meituan').commission`);

test('未签约拒绝：五项深水动作全部 ok:false，现金与状态不动', () => {
  const g = newGame();
  const cash0 = ev(g, 'GAME_CASH');
  for (const expr of [
    `GAME.mut.platforms.startCommissionNegotiation('meituan')`,
    `GAME.mut.platforms.commissionOffer('meituan', 5)`,
    `GAME.mut.platforms.acceptCommissionOffer('meituan')`,
    `GAME.mut.platforms.placeSlotBid('meituan', 'search', 4500)`,
    `GAME.mut.platforms.setSubsidyShare('meituan', 50)`,
    `GAME.mut.platforms.setDispatchTier('meituan', 'priority')`,
    `GAME.mut.platforms.appealReview('PREV999', {})`,
  ]) {
    const r = ev(g, expr);
    expect(r.ok).toBe(false);
    expect(typeof r.reason).toBe('string');
  }
  expect(ev(g, 'GAME_CASH')).toBe(cash0);
  expect(ev(g, 'platformState().negotiations.length + platformState().bids.length + platformState().reviews.length')).toBe(0);
});

test('抽成多轮谈判：开谈与续谈真扣费、平台逐轮让步、接受回价后新单按新费率抽佣、冷却内不能再谈', () => {
  const g = signedGame();
  ev(g, `GAME.mut.platforms.generateOrders(1, 'meituan', 200, { amount: 100, distKm: 2 })`); // 筹码：近30天200单
  const rate0 = commission(g), cash0 = ev(g, 'GAME_CASH');
  const start = ev(g, `GAME.mut.platforms.startCommissionNegotiation('meituan')`);
  expect(start.ok).toBe(true);
  expect(start.leverage.points).toBeGreaterThanOrEqual(1);
  expect(ev(g, 'GAME_CASH')).toBe(cash0 - 3000); // 开谈商务费
  expect(ev(g, `GAME.mut.platforms.startCommissionNegotiation('meituan')`).ok).toBe(false); // 已在谈
  expect(ev(g, `GAME.mut.platforms.renegotiate('meituan')`).ok).toBe(false); // 防两头谈
  const ask = Math.round((rate0 - 1.0) * 10) / 10;
  const r1 = ev(g, `GAME.mut.platforms.commissionOffer('meituan', ${ask})`);
  expect(r1.ok).toBe(true);
  expect(r1.deal).toBe(false);
  expect(r1.counterPct).toBeLessThan(rate0); // 平台让步
  expect(r1.counterPct).toBeGreaterThan(ask); // 但没让到要价
  expect(ev(g, 'GAME_CASH')).toBe(cash0 - 3000); // 第一轮含在开谈费里
  const r2 = ev(g, `GAME.mut.platforms.commissionOffer('meituan', ${ask})`);
  expect(r2.counterPct).toBeLessThan(r1.counterPct); // 逐轮再让
  expect(ev(g, 'GAME_CASH')).toBe(cash0 - 3500); // 续谈费 ¥500
  const acc = ev(g, `GAME.mut.platforms.acceptCommissionOffer('meituan')`);
  expect(acc.ok).toBe(true);
  expect(commission(g)).toBe(r2.counterPct);
  // 新单技术服务费按新费率，实际抽佣随之下降
  const o = ev(g, `platRecordOrder(1, 'meituan', { amount: 1000, distKm: 0 })`);
  expect(o.techFee).toBe(Math.round(1000 * r2.counterPct / 100));
  expect(o.techFee).toBeLessThan(Math.round(1000 * rate0 / 100));
  // 谈成冷却 30 天
  expect(ev(g, `GAME.mut.platforms.startCommissionNegotiation('meituan')`).ok).toBe(false);
  ev(g, 'GAME.mut.time.advanceDays(30)');
  expect(ev(g, `GAME.mut.platforms.startCommissionNegotiation('meituan')`).ok).toBe(true);
});

test('抽成谈判：要价克制当场成交；要价穿底平台守底线，轮次用完只能接受或散场；放弃冷却 7 天', () => {
  const g = signedGame();
  const rate0 = commission(g);
  ev(g, `GAME.mut.platforms.startCommissionNegotiation('meituan')`);
  const modest = Math.round((rate0 - 0.1) * 10) / 10;
  const deal = ev(g, `GAME.mut.platforms.commissionOffer('meituan', ${modest})`);
  expect(deal.deal).toBe(true);
  expect(commission(g)).toBe(modest);

  const g2 = signedGame();
  const floor = ev(g2, `GAME.sel.platCommissionFloor('meituan')`);
  expect(floor).toBeLessThan(commission(g2));
  ev(g2, `GAME.mut.platforms.startCommissionNegotiation('meituan')`);
  let last;
  for (let i = 0; i < 4; i++) last = ev(g2, `GAME.mut.platforms.commissionOffer('meituan', 0.1)`);
  expect(last.roundsLeft).toBe(0);
  expect(last.counterPct).toBeGreaterThanOrEqual(floor); // 不穿底
  expect(ev(g2, `GAME.sel.platActiveNegotiation('meituan').status`)).toBe('待确认');
  expect(ev(g2, `GAME.mut.platforms.commissionOffer('meituan', 0.1)`).ok).toBe(false); // 轮次用完
  const acc = ev(g2, `GAME.mut.platforms.acceptCommissionOffer('meituan')`);
  expect(acc.commission).toBe(last.counterPct);
  expect(acc.commission).toBeGreaterThanOrEqual(floor);

  const g3 = signedGame();
  ev(g3, `GAME.mut.platforms.startCommissionNegotiation('meituan')`);
  expect(ev(g3, `GAME.mut.platforms.abandonCommissionNegotiation('meituan')`).ok).toBe(true);
  expect(ev(g3, `GAME.mut.platforms.startCommissionNegotiation('meituan')`).ok).toBe(false);
  ev(g3, 'GAME.mut.time.advanceDays(7)');
  expect(ev(g3, `GAME.mut.platforms.startCommissionNegotiation('meituan')`).ok).toBe(true);
  // 现金不足开不了谈
  const g4 = signedGame();
  ev(g4, 'GAME_CASH = 100');
  expect(ev(g4, `GAME.mut.platforms.startCommissionNegotiation('meituan')`).ok).toBe(false);
  expect(ev(g4, 'GAME_CASH')).toBe(100);
  expect(ev(g4, 'platformState().negotiations.length')).toBe(0);
});

test('流量位竞价：出价不高于同行未中标不花钱且当天不能再探；压过同行中标付费、曝光上升、订单归因、多位置叠加、到期失效', () => {
  const g = signedGame();
  const rival = ev(g, `GAME.sel.platSlotRivalBid('meituan', 'search')`);
  expect(rival).toBeGreaterThanOrEqual(3000);
  expect(ev(g, `GAME.mut.platforms.placeSlotBid('meituan', 'search', 2999)`).ok).toBe(false); // 低于起价
  const cash0 = ev(g, 'GAME_CASH'), exp0 = exposure1(g);
  const lose = ev(g, `GAME.mut.platforms.placeSlotBid('meituan', 'search', ${rival})`);
  expect(lose.ok).toBe(true);
  expect(lose.won).toBe(false);
  expect(lose.cost).toBe(0);
  expect(ev(g, 'GAME_CASH')).toBe(cash0); // 未中标不花钱
  expect(ev(g, `GAME.mut.platforms.placeSlotBid('meituan', 'search', ${rival + 5000})`).ok).toBe(false); // 当天不能换价再探

  const g2 = signedGame();
  const rival2 = ev(g2, `GAME.sel.platSlotRivalBid('meituan', 'search')`);
  const cash2 = ev(g2, 'GAME_CASH'), exp2 = exposure1(g2);
  const winAmt = rival2 + 1000;
  const win = ev(g2, `GAME.mut.platforms.placeSlotBid('meituan', 'search', ${winAmt})`);
  expect(win.won).toBe(true);
  expect(ev(g2, 'GAME_CASH')).toBe(cash2 - winAmt); // 中标才付费，只付一次
  expect(exposure1(g2)).toBeGreaterThan(exp2);
  expect(ev(g2, `platBidFactor('meituan')`)).toBeGreaterThan(1.08);
  expect(ev(g2, `GAME.mut.platforms.placeSlotBid('meituan', 'search', ${winAmt + 1000})`).ok).toBe(false); // 已在手
  // 订单真实归因到流量位
  ev(g2, `GAME.mut.platforms.generateOrders(1, 'meituan', 10, { amount: 100, distKm: 2 })`);
  expect(ev(g2, `platformState().bids.find(b => b.slotId === 'search').orders`)).toBe(10);
  expect(ev(g2, `platformState().bids.find(b => b.slotId === 'search').revenue`)).toBeGreaterThan(0);
  // 第二个位置可同时中标，曝光叠加
  const rivalHome = ev(g2, `GAME.sel.platSlotRivalBid('meituan', 'home')`);
  const factorBefore = ev(g2, `platBidFactor('meituan')`);
  const win2 = ev(g2, `GAME.mut.platforms.placeSlotBid('meituan', 'home', ${rivalHome + 1000})`);
  expect(win2.won).toBe(true);
  expect(ev(g2, `platBidFactor('meituan')`)).toBeGreaterThan(factorBefore);
  expect(ev(g2, `GAME.sel.platActiveBids('meituan').length`)).toBe(2);
  // 到期失效（search 3 天）
  ev(g2, 'GAME.mut.time.advanceDays(3)');
  expect(ev(g2, `platformState().bids.find(b => b.slotId === 'search').status`)).toBe('已结束');
  expect(ev(g2, `GAME.sel.platActiveBid('meituan', undefined, 'search')`)).toBeNull();
});

test('活动补贴分摊：比例可选、投放预算随比例变、每单商家份扣结算平台份补应收、结算只进净应收不重复扣', () => {
  const g = signedGame();
  const online = ev(g, `platformState().storefronts.filter(f => f.platformId === 'meituan' && f.status === '营业中').length`);
  expect(ev(g, `GAME.mut.platforms.setSubsidyShare('meituan', 60)`).ok).toBe(false); // 非法比例
  expect(ev(g, `GAME.mut.platforms.setSubsidyShare('meituan', 50)`).ok).toBe(true);
  expect(ev(g, `GAME.sel.platCampaignCost('meituan', 'manjian')`)).toBe(Math.round(online * 300 * 7 * 1.25));
  const exp0 = exposure1(g), cash0 = ev(g, 'GAME_CASH');
  const r = ev(g, `GAME.mut.platforms.setCampaign('meituan', 'manjian')`);
  expect(r.ok).toBe(true);
  expect(r.campaign.merchantSharePct).toBe(50);
  expect(ev(g, 'GAME_CASH')).toBe(cash0 - r.cost); // 投放预算只扣一次
  expect(exposure1(g)).toBeCloseTo(exp0 * 1.18 * 1.06, 3); // 平台担一半，推得更用力
  expect(ev(g, `GAME.mut.platforms.setSubsidyShare('meituan', 30)`).ok).toBe(false); // 活动期内不能改
  const rate = commission(g);
  const o = ev(g, `platRecordOrder(1, 'meituan', { amount: 100, distKm: 2 })`);
  expect(o.subsidyTotal).toBe(6);
  expect(o.customerPaid).toBe(94);
  expect(o.platformSubsidy).toBe(3);
  expect(o.merchantSubsidy).toBe(3);
  expect(o.merchantReceivable).toBe(97); // 94 + 平台补 3，商家份 3 已在结算里少收
  expect(o.techFee).toBe(Math.round(97 * rate / 100));
  expect(o.netReceivable).toBe(97 - o.techFee - o.fulfillFee - o.dispatchFee);
  expect(ev(g, `platformState().campaigns[0].orders`)).toBe(1);
  expect(ev(g, `platformState().campaigns[0].subsidyMerchantTotal`)).toBe(3);
  expect(ev(g, `platformState().campaigns[0].subsidyPlatformTotal`)).toBe(3);
  // 未达满30门槛不补贴
  const small = ev(g, `platRecordOrder(1, 'meituan', { amount: 20, distKm: 2 })`);
  expect(small.subsidyTotal).toBe(0);
  expect(small.merchantReceivable).toBe(20);
  // 结算到账 = 批次净应收之和，现金不多扣不少
  const pending = ev(g, 'GAME.sel.platPendingSettle()');
  const cash1 = ev(g, 'GAME_CASH');
  ev(g, 'GAME.mut.time.advanceDays(7)');
  expect(ev(g, 'GAME.sel.platPendingSettle()')).toBe(0);
  expect(ev(g, 'GAME_CASH')).toBe(cash1 + pending);
  // 实际抽佣含商家承担的满减
  expect(ev(g, `GAME.sel.platTakeRate('meituan')`)).toBeGreaterThan(rate / 100);
});

test('差评申诉：差评留档压评分与曝光，举证成功移除后回升；主观差评申诉失败、冷却与次数上限、现金不足不扣次数', () => {
  const g = signedGame();
  const o = ev(g, `platRecordOrder(1, 'meituan', { amount: 100, distKm: 2, bad: true, rating: 1, onTime: true, reviewReason: '配送超时' })`);
  expect(o.badReviewId).toBeTruthy();
  const reviews = ev(g, `GAME.sel.platBadReviews('meituan')`);
  expect(reviews.length).toBe(1);
  expect(reviews[0].reason).toBe('配送超时');
  const before = { ...front1(g) };
  expect(before.rating).toBeLessThan(4.5);
  expect(before.badReviewCount).toBe(1);
  const cash0 = ev(g, 'GAME_CASH');
  const r = ev(g, `GAME.mut.platforms.appealReview('${o.badReviewId}', {})`);
  expect(r.ok).toBe(true);
  expect(r.success).toBe(true); // 其实准时送达 + 配送记录，证据够分
  expect(r.evidence).toBeGreaterThanOrEqual(55);
  expect(ev(g, 'GAME_CASH')).toBe(cash0 - 150); // 举证费只扣一次
  expect(ev(g, `GAME.sel.platBadReviews('meituan').length`)).toBe(0);
  const after = front1(g);
  expect(after.rating).toBeGreaterThan(before.rating);
  expect(after.score).toBeGreaterThan(before.score);
  expect(after.exposure).toBeGreaterThan(before.exposure);
  expect(ev(g, `GAME.mut.platforms.appealReview('${o.badReviewId}', {})`).ok).toBe(false); // 已移除

  const g2 = signedGame();
  const o2 = ev(g2, `platRecordOrder(1, 'meituan', { amount: 100, distKm: 2, bad: true, rating: 2, onTime: true, reviewReason: '口味不合' })`);
  const f1 = ev(g2, `GAME.mut.platforms.appealReview('${o2.badReviewId}', {})`);
  expect(f1.success).toBe(false); // 口味主观，平台不删
  expect(ev(g2, `GAME.sel.platBadReviews('meituan')[0].status`)).toBe('申诉未过');
  expect(ev(g2, `GAME.mut.platforms.appealReview('${o2.badReviewId}', {})`).ok).toBe(false); // 7 天冷却
  ev(g2, 'GAME.mut.time.advanceDays(7)');
  const f2 = ev(g2, `GAME.mut.platforms.appealReview('${o2.badReviewId}', {})`);
  expect(f2.success).toBe(false);
  ev(g2, 'GAME.mut.time.advanceDays(7)');
  expect(ev(g2, `GAME.mut.platforms.appealReview('${o2.badReviewId}', {})`).ok).toBe(false); // 最多两次

  const g3 = signedGame();
  const o3 = ev(g3, `platRecordOrder(1, 'meituan', { amount: 100, distKm: 2, bad: true, rating: 1, onTime: true, reviewReason: '恶意差评' })`);
  ev(g3, 'GAME_CASH = 50');
  expect(ev(g3, `GAME.mut.platforms.appealReview('${o3.badReviewId}', {})`).ok).toBe(false);
  expect(ev(g3, `GAME.sel.platBadReviews('meituan')[0].appealCount`)).toBe(0); // 没花钱不算次数
  // 自然流量也会产生差评留档（迟到/慢出餐更容易招差评）
  const g4 = signedGame();
  ev(g4, `GAME.mut.platforms.generateOrders(1, 'meituan', 60, { amount: 100, distKm: 4, onTime: false })`);
  expect(ev(g4, `GAME.sel.platBadReviews('meituan').length`)).toBeGreaterThan(0);
});

test('骑手调度：档位改曝光与每单调度费、准时率演算落单、一天只能改一次、准时样本抬履约分', () => {
  const g = signedGame();
  const exp0 = exposure1(g);
  const r = ev(g, `GAME.mut.platforms.setDispatchTier('meituan', 'priority')`);
  expect(r.ok).toBe(true);
  expect(r.feePerOrder).toBe(2);
  expect(exposure1(g)).toBeCloseTo(exp0 * 1.03, 3);
  const o = ev(g, `platRecordOrder(1, 'meituan', { amount: 100, distKm: 2 })`);
  expect(o.dispatchTier).toBe('priority');
  expect(o.dispatchFee).toBe(2);
  expect(o.onTimeRate).toBeCloseTo(0.97, 3); // 非高峰、近单、优先派单基线
  expect(o.netReceivable).toBe(o.merchantReceivable - o.techFee - o.fulfillFee - 2);
  expect(ev(g, `GAME.mut.platforms.setDispatchTier('meituan', 'priority')`).ok).toBe(false); // 同档
  expect(ev(g, `GAME.mut.platforms.setDispatchTier('meituan', 'economy')`).ok).toBe(false); // 一天一次
  ev(g, 'GAME.mut.time.advanceDays(1)');
  const eco = ev(g, `GAME.mut.platforms.setDispatchTier('meituan', 'economy')`);
  expect(eco.ok).toBe(true);
  expect(eco.feePerOrder).toBe(-1);
  const o2 = ev(g, `platRecordOrder(1, 'meituan', { amount: 100, distKm: 2 })`);
  expect(o2.dispatchFee).toBe(-1); // 拼单每单返还 ¥1 进结算
  expect(o2.onTimeRate).toBeCloseTo(0.88, 3);
  expect(o2.netReceivable).toBe(o2.merchantReceivable - o2.techFee - o2.fulfillFee + 1);
  const info = ev(g, `GAME.sel.platDispatchInfo('meituan')`);
  expect(info.tier).toBe('economy');
  expect(info.sample).toBe(2);
  expect(info.onTimeRate).not.toBeNull();

  // 准时样本真实抬履约分与曝光
  const gFast = signedGame(), gSlow = signedGame();
  ev(gFast, `GAME.mut.platforms.generateOrders(1, 'meituan', 10, { amount: 100, distKm: 2, onTime: true })`);
  ev(gSlow, `GAME.mut.platforms.generateOrders(1, 'meituan', 10, { amount: 100, distKm: 2, onTime: false })`);
  expect(front1(gFast).score).toBeGreaterThan(front1(gSlow).score);
  expect(front1(gFast).onTimeRate).toBe(1);
  expect(front1(gSlow).onTimeRate).toBe(0);
  expect(exposure1(gFast)).toBeGreaterThan(exposure1(gSlow));
});

test('旧档懒补齐：缺谈判/差评/分摊/调度字段时 restore 补齐不抛错，五项动作照常可用', () => {
  const g = signedGame();
  ev(g, `GAME.mut.platforms.setCampaign('meituan', 'manjian')`);
  ev(g, `(function(){ var st = platformState();
    delete st.negotiations; delete st.reviews;
    st.channels.forEach(ch => { delete ch.campaignSharePct; delete ch.dispatchTier; delete ch.dispatchChangedDay; });
    st.storefronts.forEach(f => { delete f.rating; delete f.onTimeRate; delete f.badReviewCount; });
    st.campaigns.forEach(c => { delete c.merchantSharePct; delete c.orders; delete c.subsidyMerchantTotal; });
  })()`);
  ev(g, 'platformRestore()');
  expect(ev(g, 'Array.isArray(platformState().negotiations) && Array.isArray(platformState().reviews)')).toBe(true);
  expect(ev(g, `GAME.sel.platSubsidyShare('meituan')`)).toBe(100);
  expect(ev(g, `GAME.sel.platDispatchInfo('meituan').tier`)).toBe('standard');
  expect(ev(g, `GAME.mut.platforms.setDispatchTier('meituan', 'express')`).ok).toBe(true);
  expect(ev(g, `GAME.mut.platforms.startCommissionNegotiation('meituan')`).ok).toBe(true);
  const o = ev(g, `platRecordOrder(1, 'meituan', { amount: 100, distKm: 2 })`);
  expect(o.dispatchFee).toBe(4); // 专人专送
  expect(o.merchantSubsidy).toBe(6); // 旧活动默认商家全担
});

test('界面入口：平台卡片有谈判桌/分摊/流量位/调度/差评入口，文案只写经营事', () => {
  const g = signedGame();
  ev(g, `platRecordOrder(1, 'meituan', { amount: 100, distKm: 2, bad: true, rating: 1, onTime: true, reviewReason: '配送超时' })`);
  const html = ev(g, `(function(){ var el = { innerHTML: '', querySelectorAll: function(){ return []; } }; platCenterHome(el, null, null); return el.innerHTML; })()`);
  for (const s of ['约平台谈抽成', '满减分摊', '竞「搜索靠前」', '骑手调度', '申诉这条差评', '门店评分', '近 7 天准时率']) {
    expect(html).toContain(s);
  }
  for (const bad of ['状态机', '决策引擎', '规则引擎', '模型口径', '内部模型', '工作台皮肤', 'LLM', 'GOAP']) {
    expect(html).not.toContain(bad);
  }
});
