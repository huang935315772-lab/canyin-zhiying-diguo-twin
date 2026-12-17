/* twin v3.37 深查 A 组（v3.34–v3.36 九系统）回归：盘口补跑与
 * 逐日不一致、台账上限挤出冻结/在途/付费记录、坏档免费好处
 * 与天文数、假店与不存在的店认领、读档串档、tick 未来日、
 * 集团账户挂单不过大额门、编制门店数与招聘上限、举牌股数
 * 清洗截断与取整绕界、会员天文账与冷却口径。
 * 每条对应 v337-findings-a.md 一组发现，修复前应红。 */
import { test, expect } from 'vitest';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createGame, ev, put } from './harness.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const load = (g, f) => runInContext(fs.readFileSync(path.join(SB, f), 'utf8'), g, { filename: f });
function J(g, code) { return JSON.parse(ev(g, `JSON.stringify(${code})`)); }
function setDay(g, day) { ev(g, `GAME.state.time.day = ${day}; gDay = ${day};`); }
function fresh(files, cash = 5000000) {
  const g = createGame();
  files.forEach(f => load(g, f));
  ev(g, `GAME.state.money.cash = ${cash};
    GAME.state.stores.list = [
      { id: 1, name: '广州1店', city: '广州', zone: '客村', kind: '粤菜', status: '营业中', seats: 60, staff: 14, revenue: 9000, health: 80 },
      { id: 2, name: '上海1店', city: '上海', zone: '陆家嘴', kind: '西餐', status: '营业中', seats: 60, staff: 12, revenue: 9000, health: 80 },
      { id: 3, name: '深圳1店', city: '深圳', zone: '福田中心', kind: '粤菜', status: '停业', seats: 60, staff: 12, revenue: 0, health: 80 }];
    GAME.state.stores.total = 3;`);
  put(g, 'confirm', () => true);
  return g;
}
function freshOB() {
  const g = fresh(['capital/capital.js', 'sector-index-ops.js', 'macro-ops.js',
    'sector-invest-ops.js', 'orderbook-ops.js']);
  ev(g, `capState(); GAME.state.capital.accounts.founder.sec.availC = 100000000;
    GAME.state.capital.accounts.corp.sec.availC = 50000000; capUiAcct = 'founder';`);
  return g;
}
const MEMBER = `GAME.state.member = { total: 100000,
  byTier: { normal: 100000, silver: 0, gold: 0, black: 0 },
  stored: { balance: 0 }, points: { issued: 0, redeemed: 0, expired: 0 },
  sleep: [{ tier: 'normal', count: 10000, lost: 0, sleepDays: 100 }],
  deep: { memberDay: { enabled: false }, winback: { campaigns: [] } } };`;

test('盘口补跑与逐日一致：两笔挂单分两天成交，补跑不作废第二笔、价不漂', () => {
  const orders = [
    { id: 'OB212-1', sym: '603901.SH', side: 'buy', acct: 'founder', priceC: 3146, qty: 100, filledQty: 0, placedDay: 212, expiryDay: 216, seq: 1, frozenC: 0 },
    { id: 'OB213-2', sym: '603901.SH', side: 'buy', acct: 'founder', priceC: 3146, qty: 100, filledQty: 0, placedDay: 213, expiryDay: 217, seq: 2, frozenC: 0 }];
  const g = freshOB();
  ev(g, `orderBookRestore(${JSON.stringify({ seq: 2, lastTickDay: 212, orders, fills: [], log: [] })})`);
  setDay(g, 214);
  const out = J(g, 'orderBookTick(214)');
  expect(out.voided).toBe(0);
  expect(out.filled).toBe(2);
  const fills = J(g, 'GAME.state.cross.orderbook334.fills');
  expect(fills.find(f => f.orderId === 'OB212-1').priceC).toBe(3129); /* 逐日走的成交价 */
});

test('盘口跳天超过十天不漏到期前成交', () => {
  const g = freshOB();
  ev(g, `orderBookRestore(${JSON.stringify({ seq: 1, lastTickDay: 214, orders: [
    { id: 'OB214-1', sym: '603901.SH', side: 'buy', acct: 'founder', priceC: 3146, qty: 100, filledQty: 0, placedDay: 214, expiryDay: 215, seq: 1, frozenC: 0 }],
    fills: [], log: [] })})`);
  setDay(g, 225);
  const out = J(g, 'orderBookTick(225)');
  expect(out.filled).toBe(1); /* 逐日走 215 日就成交，不该被补跑窗跳过退冻结 */
});

test('盘口清洗不挤出冻结挂单、不留界外价与超期到期日', () => {
  const g = freshOB();
  const orders = Array.from({ length: 51 }, (_, i) => ({
    id: 'OBx-' + i, sym: '603901.SH', side: 'buy', acct: 'founder',
    priceC: 10000000, qty: 100, filledQty: 0, placedDay: 214, expiryDay: 244, seq: i + 1, frozenC: 1000000 }));
  ev(g, `GAME.state.capital.accounts.founder.sec.frozenC = 51000000;
    GAME.state.capital.accounts.founder.sec.availC = 0;
    orderBookRestore(${JSON.stringify({ seq: 51, lastTickDay: 214, orders, fills: [], log: [] })})`);
  const st = J(g, 'GAME.state.cross.orderbook334');
  const frozenSum = st.orders.reduce((s, o) => s + o.frozenC, 0);
  expect(frozenSum).toBe(ev(g, 'GAME.state.capital.accounts.founder.sec.frozenC'));
  for (const o of st.orders) expect(o.expiryDay).toBeLessThanOrEqual(o.placedDay + 4);
});

test('盘口纯撮合与席位挂单不产出天文数 NaN', () => {
  const g = fresh(['orderbook-ops.js']);
  const m = ev(g, `orderBookMatch([{ id: 'b', side: 'buy', priceC: 1e308, qty: 1e308, seq: 1 },
    { id: 's', side: 'sell', priceC: 1, qty: 1e308, seq: 2 }])`);
  expect(Number.isFinite(m.amountC)).toBe(true);
  expect(Number.isFinite(m.vwapC)).toBe(true);
  ev(g, `sectorInvPriceOf = function () { return { sym: '603901.SH', name: 'x', priceC: 1000, capYi: 100, changePct: 0, growthPct: NaN, marginPct: NaN }; };
    sectorInvCompanies = function () { return [{ sym: '603901.SH', name: 'x', priceC: 1000, capYi: 100, changePct: 0, growthPct: NaN, marginPct: NaN }]; };`);
  for (const o of J(g, `orderBookSeatOrders('603901.SH', 214)`)) {
    expect(Number.isFinite(o.priceC)).toBe(true);
    expect(Number.isFinite(o.qty)).toBe(true);
    expect(Number.isFinite(o.signal)).toBe(true);
  }
});

test('盘口集团账户挂单过大额门，创始人账户不受影响', () => {
  const g = freshOB();
  ev(g, `governanceMajorExecuteGate = function () { return { needFounderConfirm: true, reason: '须拍板' }; };`);
  const r = J(g, `orderBookPlace({ sym: '603901.SH', side: 'buy', priceC: 3146, qty: 100, acct: 'corp' })`);
  expect(r.ok).toBe(false);
  expect(r.needFounderConfirm).toBe(true);
  expect(ev(g, 'GAME.state.cross.orderbook334')).toBeUndefined();
  expect(ev(g, 'GAME.state.capital.accounts.corp.sec.frozenC || 0')).toBe(0);
});

test('优惠券坏档不超三批在发、不认满11减10零费券', () => {
  const g = fresh(['coupon-ops.js']);
  const batches = Array.from({ length: 10 }, (_, i) => ({
    id: 'cpn' + (i + 1), audience: 'price', faceC: 1000, thresholdC: 1100,
    count: 20000, days: 30, issuedDay: 214, issueFee: 0 }));
  ev(g, `couponRestore(${JSON.stringify({ seq: 10, batches, stats: {}, log: [] })})`);
  expect(J(g, 'couponView()').activeCount).toBeLessThanOrEqual(3);
});

test('不存在的店不认领来客，筹备中的店不算营业', () => {
  const g = fresh(['coupon-ops.js', 'member-deep-ops.js']);
  ev(g, MEMBER);
  ev(g, `couponIssue({ audience: 'price', faceC: 1000, thresholdC: 5000, count: 1000, days: 7 });
    memberDeep336Run({ kind: 'memberday', days: 3, discount: 0.05 });`);
  expect(ev(g, 'couponTrafficClaim(999)')).toBe(0);
  expect(ev(g, 'memberDeep336TrafficClaim(999)')).toBe(0);
  const g2 = fresh(['coupon-ops.js']);
  ev(g2, `GAME.state.stores.list = [{ id: 9, name: '筹备店', status: '筹备中' }];`);
  expect(J(g2, `couponIssue({ audience: 'price', faceC: 1000, thresholdC: 5000, count: 1000, days: 7 })`).ok).toBe(false);
});

test('坏档无成本在办记录不白给来客好处', () => {
  const g = fresh(['member-deep-ops.js', 'pop-near-ops.js', 'order-inv-ops.js', 'order-review-ops.js']);
  ev(g, `memberDeep336Restore(${JSON.stringify({ seq: 1, campaigns: [
      { id: 'md336-1', kind: 'recall', days: 21, startDay: 214, budget: 1000, channel: 'sms',
        people: 500000, dailyFresh: 100000, upfront: 0, gross: 20000000, grossGain: 20000000 }],
      stats: {}, log: [] })});
    popNearRestore(${JSON.stringify({ seq: 0, programs: { 1: { act: 'tasting', startDay: 214, untilDay: 223, cost: 0, fit: 1 } }, stats: {}, log: [] })});
    GAME.state.cross.orderinv334 = { seq: 1, lastTickDay: 214, rounds: [
      { id: 'oi334-1', storeId: 1, startDay: 214, endDay: 217, cost: 0, bonus: 0.008, cat: 'main', gapG: 10000000 }],
      cooldowns: {}, stats: {}, log: [] };
    GAME.state.cross.orderreview336 = { seq: 1, lastTickDay: 214, rounds: [
      { id: 'or336-1', storeId: 1, startDay: 214, endDay: 218, cost: 0, bonus: 0.006 }],
      cooldowns: {}, stats: {}, log: [] };`);
  expect(ev(g, 'memberDeep336TrafficClaim(1)')).toBeLessThan(0.015);
  expect(J(g, 'popNearView(1).roster.prog').untilDay).toBeLessThanOrEqual(220);
  expect(ev(g, 'orderInvRestockBonus(1)')).toBe(0);
  expect(ev(g, 'orderReview336Bonus(1)')).toBe(0);
});

test('读档不串档：优惠券/会员卡上话与街坊选店不带进新局', () => {
  const g = fresh(['coupon-ops.js', 'member-deep-ops.js', 'pop-near-ops.js']);
  ev(g, MEMBER);
  ev(g, `couponIssue({ audience: 'price', faceC: 1000, thresholdC: 5000, count: 1000, days: 7 });
    memberDeep336Run({ kind: 'memberday', days: 3, discount: 0.05 });
    popNearDo(2, 'tasting'); _pnearSel = 2;`);
  ev(g, 'couponRestore(undefined); memberDeep336Restore(undefined); popNearRestore(undefined);');
  expect(ev(g, 'couponCardHTML()')).not.toContain('满50减10券发给');
  expect(ev(g, 'memberDeep336CardHTML()')).not.toContain('会员日办起来了');
  expect(J(g, 'popNearView()').selectedId).toBe(1);
});

test('逐单备料/评价不给假店花钱，假轮次不占三家名额', () => {
  const g = fresh(['order-inv-ops.js', 'order-review-ops.js']);
  const cash0 = ev(g, 'GAME.state.money.cash');
  expect(J(g, `orderInvRestock({ id: 999, name: '假店', status: '营业中', seats: 10, revenue: 100000, kind: '粤菜' })`).ok).toBe(false);
  expect(J(g, `orderReview336FollowUp({ id: 999, name: '假店', status: '营业中', seats: 10, staff: 2, revenue: 100000, health: 10 })`).ok).toBe(false);
  expect(ev(g, 'GAME.state.money.cash')).toBe(cash0);
  const rounds = [901, 902, 903].map((s, i) => ({ id: 'x-' + i, storeId: s, startDay: 215, endDay: 218, cost: 100, bonus: 0.005, cat: 'main', gapG: 1000 }));
  ev(g, `GAME.state.cross.orderinv334 = { seq: 3, lastTickDay: 214, rounds: ${JSON.stringify(rounds)}, cooldowns: {}, stats: {}, log: [] };`);
  expect(J(g, 'orderInvRestock(1)').ok).toBe(true);
});

test('逐单备料/评价订单量天文数不毒读数', () => {
  const g = fresh(['order-inv-ops.js', 'order-review-ops.js']);
  ev(g, `storeOrderView = function () { return { orders: 1e308, pickupPct: 10, deliveryPct: 10 }; };
    kitchen331View = function () { return { orders: 1e308, waitMin: 30, kitchenQueue: 10 }; };`);
  const v = ev(g, 'orderInvView(1)');
  expect(Number.isFinite(v.orders)).toBe(true);
  expect(Number.isFinite(v.gapG)).toBe(true);
  const r = ev(g, 'orderReview336View(1)');
  expect(Number.isFinite(r.reviews)).toBe(true);
  expect(Number.isFinite(r.badCount)).toBe(true);
});

test('基金大额赎回在途不被清洗上限吞掉', () => {
  const g = fresh(['sector-index-ops.js', 'macro-ops.js', 'fund-ops.js']);
  ev(g, `fundRestore(${JSON.stringify({ seq: 0, holdings: { 'fund-consume': {
      shares: 700000, cost: 500000, lots: [{ day: 200, shares: 700000, cost: 500000 }], lastSubDay: 200, realized: 0 } },
    pending: [], stats: {}, log: [] })})`);
  expect(J(g, `fundRedeem('fund-consume', 'all')`).net).toBe(696500);
  expect(J(g, 'fundView()').pending.length).toBe(1);
  setDay(g, 215);
  const cash0 = ev(g, 'GAME.state.money.cash');
  expect(J(g, 'fundTick()').paid).toBe(1);
  expect(ev(g, 'GAME.state.money.cash') - cash0).toBe(696500);
});

test('基金多笔小赎回在途不被行数上限挤掉', () => {
  const g = fresh(['sector-index-ops.js', 'macro-ops.js', 'fund-ops.js']);
  ev(g, `fundRestore(${JSON.stringify({ seq: 0, holdings: { 'fund-consume': {
      shares: 10000, cost: 10000, lots: [{ day: 200, shares: 10000, cost: 10000 }], lastSubDay: 200 } },
    pending: [], stats: {}, log: [] })})`);
  for (let i = 0; i < 25; i++) ev(g, `fundRedeem('fund-consume', 100)`);
  setDay(g, 215);
  const out = J(g, 'fundTick()');
  expect(out.paid).toBe(25);
  expect(out.amount).toBe(2475);
});

test('基金批次超过六十批不重记成老批次绕 T+1', () => {
  const g = fresh(['sector-index-ops.js', 'macro-ops.js', 'fund-ops.js']);
  const lots = Array.from({ length: 61 }, (_, i) => ({ day: 154 + i, shares: 100, cost: 100 }));
  ev(g, `fundRestore(${JSON.stringify({ seq: 0, holdings: { 'fund-consume': {
      shares: 6100, cost: 6100, lots, lastSubDay: 214 } }, pending: [], stats: {}, log: [] })})`);
  /* 今天认购的那 100 份明天才可赎回 */
  expect(J(g, `fundQuoteRedeem('fund-consume', 'all')`).availShares).toBe(6000);
});

test('基金一分钱成本份额与零费在途款不白捡钱', () => {
  const g = fresh(['sector-index-ops.js', 'macro-ops.js', 'fund-ops.js']);
  ev(g, `fundRestore(${JSON.stringify({ holdings: { 'fund-consume': {
      shares: 100000, cost: 1, lots: [{ day: 200, shares: 100000, cost: 1 }] } },
    pending: [], stats: {}, log: [] })})`);
  expect(J(g, `fundQuoteRedeem('fund-consume', 'all')`).net).toBeLessThanOrEqual(1000);
  const g2 = fresh(['sector-index-ops.js', 'macro-ops.js', 'fund-ops.js']);
  ev(g2, `fundRestore(${JSON.stringify({ holdings: {}, pending: [
      { id: 'fund1', fundId: 'fund-consume', shares: 0.01, gross: 600000, fee: 0, net: 600000, nav: 20, applyDay: 213 }],
    stats: {}, log: [] })})`);
  const cash0 = ev(g2, 'GAME.state.money.cash');
  expect(J(g2, 'fundTick()').paid).toBe(0);
  expect(ev(g2, 'GAME.state.money.cash')).toBe(cash0);
});

test('基金机构动向读到坏行情不产出 NaN', () => {
  const g = fresh(['fund-ops.js']);
  ev(g, `sectorIndexList = function () { return [{ id: 'catering', points: 1000, changePct: 0,
    companies: [{ sym: '603901.SH', name: 'x', sectorId: 'catering', sectorName: '餐饮', capYi: 100, changePct: 0, growthPct: NaN, marginPct: NaN }] }]; };`);
  for (const r of J(g, 'fundMoves()')) {
    expect(Number.isFinite(r.signal)).toBe(true);
    expect(r.txt).not.toContain('NaN');
  }
  expect(Number.isFinite(J(g, `fundSeatSignal('mutual', '603901.SH')`).signal)).toBe(true);
});

test('街坊第一百六十一家店付费不被台账上限挤掉', () => {
  const g = fresh(['pop-near-ops.js']);
  const programs = {};
  for (let i = 1; i <= 160; i++) programs[i] = { act: 'tasting', startDay: 214, untilDay: 220, cost: 400, fit: 0.5 };
  ev(g, `GAME.state.stores.list.push({ id: 161, name: '新店', city: '广州', zone: '客村', kind: '粤菜', status: '营业中', seats: 60 });
    popNearRestore(${JSON.stringify({ seq: 0, programs, stats: {}, log: [] })})`);
  const cash0 = ev(g, 'GAME.state.money.cash');
  J(g, `popNearDo(161, 'tasting')`);
  expect(ev(g, 'popNearTrafficClaim(161)') > 0 || ev(g, 'GAME.state.money.cash') === cash0).toBe(true);
});

test('总部编制门店数不把关店与分布账重复算', () => {
  const g = createGame(); load(g, 'org-staff-ops.js');
  ev(g, `GAME.state.money.cash = 500000;
    EMP = Array.from({ length: 15 }, () => ({ dept: 'ops', status: '在职', salary: 10000 }));
    GAME.state.stores = { total: 100, list: [{ id: 1, status: '营业中' }, { id: 2, status: '已关店' }] };`);
  expect(J(g, 'orgStaffView()').stores).toBe(1);
  ev(g, `GAME.state.stores = { total: 0, list: [{ id: 1, status: '营业中' }], gz: 0, byCity: {} };`);
  expect(J(g, 'orgStaffView()').stores).toBe(1);
});

test('总部编制招来的人不被清洗上限吞掉', () => {
  const g = createGame(); load(g, 'org-staff-ops.js');
  ev(g, `GAME.state.money.cash = 5000000;
    EMP = Array.from({ length: 15 }, () => ({ dept: 'ops', status: '在职', salary: 10000 }));
    GAME.state.stores = { total: 5000, list: [{ id: 1, status: '营业中' }, { id: 2, status: '营业中' }] };
    GAME.state.cross.orgstaff335 = { lastActionDay: null, hired: 500, trimmedBase: 0, freeze: null, stats: {}, log: [] };`);
  expect(J(g, 'orgStaffHireBatch()').ok).toBe(true);
  expect(J(g, 'orgStaffView()').hired).toBe(510);
});

test('举牌要约走到 75% 后股数不被清洗截断', () => {
  const g = fresh(['capital/capital.js', 'sector-index-ops.js', 'sector-invest-ops.js', 'takeover-ops.js'], 10000000000000);
  ev(g, 'capState();');
  const row = J(g, `takeoverView().rows.find(r => r.sym === '601101.SH')`);
  const qty30 = Math.ceil(row.totalShares * 0.3);
  ev(g, `takeoverRestore(${JSON.stringify({ companies: { '601101.SH': {
      blockQty: qty30, blockCost: 20000000000, disclosed: { 30: 214 }, lastBlockDay: 200, lastOfferDay: 0, offerCount: 0 } },
    stats: {}, log: [] })})`);
  expect(J(g, `takeoverOffer('601101.SH', 75, 40)`).stakeAfterPct).toBe(75);
  const after = J(g, `takeoverView().rows.find(r => r.sym === '601101.SH')`);
  expect(after.stakePct).toBe(75);
  expect(after.blockQty).toBe(7350000000);
});

test('举牌一元成本不白拿控股、总持股不超 75%', () => {
  const g = fresh(['capital/capital.js', 'sector-index-ops.js', 'sector-invest-ops.js', 'takeover-ops.js']);
  ev(g, 'capState();');
  const row = J(g, `takeoverView().rows.find(r => r.sym === '002512.SZ')`);
  const q = Math.floor(row.totalShares * 0.75);
  ev(g, `takeoverRestore(${JSON.stringify({ companies: { '002512.SZ': {
      blockQty: q, blockCost: 1, disclosed: {}, lastBlockDay: 0, lastOfferDay: 0, offerCount: 0, controlledDay: 214 } },
    stats: {}, log: [] })});
    GAME.state.cross.sectorinv331 = { holdings: {
      corp: { '002512.SZ': { qty: 1000000, costC: 1 } },
      founder: { '002512.SZ': { qty: 1000000, costC: 1 } } } };`);
  const r = J(g, `takeoverView().rows.find(r => r.sym === '002512.SZ')`);
  expect(r.stakePct).toBeLessThanOrEqual(75);
  expect(r.controlled && r.blockCost <= 1).toBe(false);
});

test('举牌百分点与 30% 门不被四舍五入绕过', () => {
  const g = fresh(['capital/capital.js', 'sector-index-ops.js', 'sector-invest-ops.js', 'takeover-ops.js'], 1000000000000);
  ev(g, 'capState();');
  expect(J(g, `takeoverQuoteBlock('002512.SZ', 5.04)`).ok).toBe(false);
  expect(J(g, `takeoverQuoteBlock('002512.SZ', 0.05)`).ok).toBe(false);
  const row = J(g, `takeoverView().rows.find(r => r.sym === '002512.SZ')`);
  const qty = Math.ceil(row.totalShares * 0.3) - 100;
  ev(g, `takeoverRestore(${JSON.stringify({ companies: { '002512.SZ': {
      blockQty: qty, blockCost: 1000000, disclosed: {}, lastBlockDay: 200, lastOfferDay: 0, offerCount: 0 } },
    stats: {}, log: [] })})`);
  expect(J(g, `takeoverQuoteOffer('002512.SZ', 51, 40)`).can).toBe(false);
  expect(J(g, `takeoverQuoteBlock('002512.SZ', 0.1)`).can).toBe(true);
});

test('会员账天文数不毒报价与开办', () => {
  const g = fresh(['member-deep-ops.js']);
  ev(g, `GAME.state.member = { total: 1e308,
    byTier: { normal: 1e308, silver: 1e308, gold: 0, black: 0 },
    stored: { balance: 1e308 }, points: { issued: 1e308, redeemed: 0, expired: 0 },
    sleep: [{ tier: 'normal', count: 1000, lost: 0, sleepDays: 100 }],
    deep: { memberDay: { enabled: false }, winback: { campaigns: [] } } };`);
  const q = ev(g, `memberDeep336Quote({ kind: 'memberday', days: 3, discount: 0.05 })`);
  expect(Number.isFinite(q.book.tierTotal)).toBe(true);
  expect(Number.isFinite(q.estimate.people)).toBe(true);
  expect(q.estimate.people).toBeLessThanOrEqual(500000);
});

test('会员召回冷却按办完后歇够天数算', () => {
  const g = fresh(['member-deep-ops.js']);
  ev(g, MEMBER);
  ev(g, `memberDeep336Restore(${JSON.stringify({ seq: 1, campaigns: [
      { id: 'md336-1', kind: 'recall', days: 21, startDay: 214, budget: 15000, channel: 'sms',
        people: 100, dailyFresh: 5, upfront: 1000 }], stats: {}, log: [] })})`);
  setDay(g, 235); /* 上一期 214–234 日，办完只歇了一天 */
  expect(J(g, `memberDeep336Quote({ kind: 'recall', days: 14, budget: 15000, channel: 'sms' })`).can).toBe(false);
});

test('tick 传未来日子不提前结算', () => {
  const g = fresh(['sector-index-ops.js', 'macro-ops.js', 'fund-ops.js', 'coupon-ops.js']);
  ev(g, `fundSubscribe('fund-consume', 10000)`);
  setDay(g, 215);
  ev(g, `fundRedeem('fund-consume', 'all');
    couponIssue({ audience: 'price', faceC: 1000, thresholdC: 5000, count: 1000, days: 7 });`);
  const cash0 = ev(g, 'GAME.state.money.cash');
  expect(J(g, 'fundTick(999)').paid).toBe(0);
  expect(ev(g, 'GAME.state.money.cash')).toBe(cash0);
  expect(J(g, 'couponTick(999)').expired).toBe(0);
  const g2 = freshOB();
  const v = J(g2, `orderBookView('603901.SH')`);
  const lo = Math.ceil(v.refPriceC * 0.9);
  ev(g2, `orderBookPlace({ sym: '603901.SH', side: 'buy', priceC: ${lo}, qty: 1000, acct: 'founder' })`);
  J(g2, 'orderBookTick(300)');
  expect(J(g2, 'GAME.state.cross.orderbook334.orders.length')).toBe(1);
  expect(J(g2, 'GAME.state.cross.orderbook334.lastTickDay')).toBeLessThanOrEqual(214);
});
