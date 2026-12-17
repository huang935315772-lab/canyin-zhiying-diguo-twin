/* twin v3.11 · 外卖店铺评分曝光 / 出餐预警 / 差评回复 / 食安封签 /
 * 活动复盘（sandbox/platform/platforms.js）。评分读真实差评、超时、
 * 出餐时长，曝光只从既有那一处进外卖单量并封顶；活动补贴商家份
 * 只算一遍，大额预算与封签走大事聚合门。加载同 v247-delivery。 */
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
const cash = g => ev(g, 'GAME_CASH');
const online = g => ev(g, `platformState().storefronts.filter(f => f.platformId === 'meituan' && f.status === '营业中').length`);
function J(g, code) { return JSON.parse(ev(g, `JSON.stringify(${code})`)); }
function snap(g) { return J(g, `({ cash: GAME_CASH, platforms: platformState() })`); }

test('开局零变化：没入驻没封签没活动，看评分曝光与复盘不动账', () => {
  const g = newGame();
  const before = snap(g);
  expect(ev(g, `GAME.sel.platRatingExposureView('meituan').signed`)).toBe(false);
  expect(ev(g, `GAME.sel.platRatingExposureView('meituan').rows.length`)).toBe(0);
  expect(ev(g, `GAME.sel.platCampaignReview('meituan')`)).toBeNull();
  expect(ev(g, `GAME.sel.platFoodSealInfo('meituan').active`)).toBe(false);
  expect(ev(g, 'GAME.sel.platExposureFactor()')).toBe(1);
  expect(snap(g)).toEqual(before);
  const g2 = signedGame();
  const before2 = snap(g2);
  J(g2, `GAME.sel.platRatingExposureView('meituan')`);
  J(g2, `GAME.sel.platCookWatch('meituan')`);
  expect(snap(g2)).toEqual(before2); // 只读派生，不改账
});

test('评分曝光闭环：差评超时出餐慢拖低评分与曝光，回复安抚抬一星真扣券钱', () => {
  const g = signedGame();
  const exp0 = ev(g, `platStorefront(1, 'meituan').exposure`);
  ev(g, `GAME.mut.platforms.generateOrders(1, 'meituan', 5, { amount: 100, distKm: 2, bad: true, onTime: false, cookMin: 20, rating: 1 })`);
  const view = J(g, `GAME.sel.platRatingExposureView('meituan')`);
  const row = view.rows.find(r => r.storeId === 1);
  expect(row.bad7).toBe(5);
  expect(row.late7).toBe(5);
  expect(row.cookAvg).toBe(20);
  expect(row.rating).toBeLessThan(4.5);
  expect(row.drags.join('')).toContain('差评');
  expect(ev(g, `platStorefront(1, 'meituan').exposure`)).toBeLessThan(exp0);
  expect(view.exposureFactor).toBeGreaterThanOrEqual(0.85);
  expect(view.exposureFactor).toBeLessThanOrEqual(1.20); // 总系数封顶不变
  // 回复一条：券钱真扣、星级抬一星、评分回升，重复回复拒绝零副作用
  const rid = ev(g, `platformState().reviews[0].id`);
  const cash0 = cash(g);
  const r = J(g, `GAME.mut.platforms.replyReview('${rid}')`);
  expect(r.ok).toBe(true);
  expect(cash(g)).toBe(cash0 - 12);
  expect(r.rating).toBeGreaterThan(row.rating);
  const before = snap(g);
  expect(J(g, `GAME.mut.platforms.replyReview('${rid}')`).ok).toBe(false);
  expect(J(g, `GAME.mut.platforms.replyReview('__proto__')`).ok).toBe(false);
  expect(snap(g)).toEqual(before);
  expect(ev(g, '({}).polluted')).toBeUndefined();
});

test('食安封签：按店按天预付、差评变少、到期自动停、解约即停', () => {
  const plain = signedGame();
  ev(plain, `GAME.mut.platforms.generateOrders(1, 'meituan', 3000, { amount: 60, distKm: 2, onTime: true, cookMin: 8 })`);
  const badPlain = ev(plain, 'platformState().reviews.length');
  const g = signedGame();
  const n = online(g);
  const cash0 = cash(g);
  const r = J(g, `GAME.mut.platforms.setFoodSeal('meituan', {})`);
  expect(r.ok).toBe(true);
  expect(r.cost).toBe(n * 15 * 30);
  expect(cash(g)).toBe(cash0 - r.cost);
  expect(J(g, `GAME.mut.platforms.setFoodSeal('meituan', {})`).ok).toBe(false); // 已贴着不重复买
  ev(g, `GAME.mut.platforms.generateOrders(1, 'meituan', 3000, { amount: 60, distKm: 2, onTime: true, cookMin: 8 })`);
  expect(ev(g, 'platformState().reviews.length')).toBeLessThan(badPlain);
  ev(g, 'GAME.mut.time.advanceDays(31)');
  expect(ev(g, `GAME.sel.platFoodSealInfo('meituan').active`)).toBe(false);
  expect(ev(g, `platformState().shopOps.seals.meituan.status`)).toBe('已到期');
  // 现金不够拒绝零副作用；解约后封签停
  const g2 = signedGame();
  ev(g2, 'GAME_CASH = 100');
  const before2 = snap(g2);
  expect(J(g2, `GAME.mut.platforms.setFoodSeal('meituan', {})`).ok).toBe(false);
  expect(snap(g2)).toEqual(before2);
  const g3 = signedGame();
  expect(J(g3, `GAME.mut.platforms.setFoodSeal('meituan', {})`).ok).toBe(true);
  ev(g3, `GAME.mut.platforms.terminate('meituan')`);
  expect(ev(g3, `platformState().shopOps.seals.meituan.status`)).toBe('已停');
});

test('活动复盘：增量单、补贴分摊、投入与回报率，商家补贴只算一遍', () => {
  const g = signedGame();
  ev(g, `GAME.mut.platforms.setSubsidyShare('meituan', 50)`);
  const cash0 = cash(g);
  const start = J(g, `GAME.mut.platforms.setCampaign('meituan', 'manjian', {})`);
  expect(start.ok).toBe(true);
  expect(cash(g)).toBe(cash0 - start.cost); // 立项预算真扣一次
  ev(g, `GAME.mut.platforms.generateOrders(1, 'meituan', 100, { amount: 100, distKm: 2, onTime: true, cookMin: 8 })`);
  const review = J(g, `GAME.sel.platCampaignReview('meituan')`);
  expect(review.totalOrders).toBe(100);
  expect(review.subsidizedOrders).toBe(100);
  expect(review.merchantSharePct).toBe(50);
  expect(review.subsidyMerchantTotal).toBe(300); // 每单满减 6 元商家担一半
  expect(review.subsidyPlatformTotal).toBe(300);
  expect(review.incrementalOrders).toBe(Math.round(100 * (1 - 1 / reviewBudgetBoost(g))));
  const camp = J(g, 'platformState().campaigns[0]');
  const share = 1 - 1 / camp.boost;
  const incrSubsidy = Math.round(camp.subsidyMerchantTotal * share);
  expect(review.spend).toBe(camp.cost + incrSubsidy);
  expect(review.profit).toBe(
    Math.round((camp.netTotal + camp.subsidyMerchantTotal - camp.foodTotal) * share) - review.spend);
  expect(review.roi).toBe(Math.round(review.profit / review.spend * 1000) / 1000);
  expect(review.verdict.length).toBeGreaterThan(0);
  function reviewBudgetBoost(gg) { return ev(gg, 'platformState().campaigns[0].boost'); }
});

test('大事聚合门：大额活动与封签被拦零副作用，老板确认后才办', () => {
  const g = signedGame();
  ev(g, `GAME.state.gateCalls = [];
  governanceMajorExecuteGate = function (kind, cost, opts) {
    GAME.state.gateCalls.push({ kind: kind, cost: cost, confirmed: !!(opts && opts.founderConfirmed) });
    if (cost >= 400 && !(opts && opts.founderConfirmed)) {
      return { ok: false, needFounderConfirm: true, founderMustDecide: true,
        blockedBy: ['founder'], majorKind: kind, amountYuan: cost, reason: '这件大事须你亲手拍板' };
    }
    return null;
  };`);
  const before = snap(g);
  const blocked = J(g, `GAME.mut.platforms.setCampaign('meituan', 'manjian', {})`);
  expect(blocked.ok).toBe(false);
  expect(blocked.needFounderConfirm).toBe(true);
  expect(blocked.cost).toBeGreaterThanOrEqual(400);
  expect(snap(g)).toEqual(before);
  expect(J(g, `GAME.mut.platforms.setCampaign('meituan', 'manjian', { founderConfirmed: true })`).ok).toBe(true);
  const before2 = snap(g);
  const blockedSeal = J(g, `GAME.mut.platforms.setFoodSeal('meituan', {})`);
  expect(blockedSeal.ok).toBe(false);
  expect(snap(g)).toEqual(before2);
  expect(J(g, `GAME.mut.platforms.setFoodSeal('meituan', { founderConfirmed: true })`).ok).toBe(true);
});

test('出餐预警对着后厨忙闲：满负荷劝加人备货，不忙劝查备餐排班', () => {
  const g = signedGame();
  ev(g, `GAME.mut.platforms.generateOrders(1, 'meituan', 10, { amount: 60, distKm: 2, onTime: true, cookMin: 18 })`);
  ev(g, `GAME.sel.kitchenCoverage = function () { return { kitchenId: 'K1' }; };
         GAME.sel.kitchenCapacityUse = function () { return 0.95; };`);
  let watch = J(g, `GAME.sel.platCookWatch('meituan')`);
  expect(watch.worst).toBe('超标');
  expect(watch.rows.find(r => r.storeId === 1).advice).toContain('满负荷');
  ev(g, `GAME.sel.kitchenCapacityUse = function () { return 0.3; };`);
  watch = J(g, `GAME.sel.platCookWatch('meituan')`);
  expect(watch.rows.find(r => r.storeId === 1).advice).toContain('备餐和排班');
});

test('坏数据清洗：原型键与天文数收回界内，旧档补空账不抛错', () => {
  const g = signedGame();
  ev(g, `platformState().shopOps = JSON.parse(JSON.stringify({
    seals: { meituan: { status: '生效', startDay: 1, untilDay: 1e12, paidTotal: 1e12 },
             '__proto__': { status: '生效', untilDay: 99999, paidTotal: 1 } },
    replies: -5, replyCouponPaid: 'x', '__proto__': { polluted: true } }));
  platformState().campaigns.push({ id: 'bad', platformId: 'meituan', kind: 'manjian', label: '满30减6',
    startDay: platDay(), endDay: platDay() + 6, days: 7, cost: 1000, boost: 1.18,
    merchantSharePct: 100, platformSharePct: 0, orders: 0, totalOrders: 0, newGuests: 0,
    subsidyMerchantTotal: 0, subsidyPlatformTotal: 0, revenueTotal: 1e15, netTotal: -9,
    foodTotal: null, baselineDailyOrders: 'x', status: '进行中' });`);
  const info = J(g, `GAME.sel.platFoodSealInfo('meituan')`);
  expect(info.untilDay).toBeLessThanOrEqual(ev(g, 'platDay()') + 365);
  expect(info.paidTotal).toBeLessThanOrEqual(1e9);
  const review = J(g, `GAME.sel.platCampaignReview('meituan')`);
  expect(review.revenueTotal).toBeLessThanOrEqual(1e12);
  expect(ev(g, '({}).polluted')).toBeUndefined();
  ev(g, 'delete platformState().shopOps; platformRestore();');
  expect(ev(g, `GAME.sel.platFoodSealInfo('meituan').active`)).toBe(false);
});

test('界面：评分曝光、出餐预警、封签、活动复盘与差评回复齐全，文案无实现词', () => {
  const g = signedGame();
  ev(g, `GAME.mut.platforms.generateOrders(1, 'meituan', 5, { amount: 100, distKm: 2, bad: true, onTime: false, cookMin: 18, rating: 1 })`);
  ev(g, `GAME.mut.platforms.setCampaign('meituan', 'manjian', {})`);
  ev(g, `GAME.mut.platforms.generateOrders(1, 'meituan', 10, { amount: 100, distKm: 2, onTime: true, cookMin: 8 })`);
  ev(g, `GAME.state.uiHtml = '';
  platCenterHome({ querySelectorAll: function () { return []; },
    set innerHTML(v) { GAME.state.uiHtml = v; }, get innerHTML() { return GAME.state.uiHtml; } }, null, null);`);
  const html = ev(g, 'GAME.state.uiHtml');
  ['评分', '排靠', '出餐', '食安封签', '活动复盘', '回复这条差评', '回报率']
    .forEach(t => expect(html).toContain(t));
  ['引擎', '模型', '状态机', '工作台', '口径', 'LLM'].forEach(w => expect(html).not.toContain(w));
  expect(html).not.toMatch(/第\s*\d+\s*天/);
});
