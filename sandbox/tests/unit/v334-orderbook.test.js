/* twin v3.34 A组 · 同业股盘口挂单（orderbook-ops.js）：
 * 八路席位（居民/大户/公募/私募/保险/养老金/外资/量化）各按
 * 脾气挂单，价格优先、同价先挂先成交、部分成交、成交价取
 * 先挂单者价；玩家限价单冻结钱股、即时成交价格改善归玩家、
 * 余量挂五天逐日结算、到期撤单退冻结；成交经同业投资账真扣
 * 真落，上限/冷却撞上整笔作废退冻结；估值只认参考价，
 * 拒绝零副作用，开局只看不落键。 */
import { test, expect } from 'vitest';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createGame, ev } from './harness.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const load = (g, f) => runInContext(fs.readFileSync(path.join(SB, f), 'utf8'), g, { filename: f });
function J(g, code) { return JSON.parse(ev(g, `JSON.stringify(${code})`)); }
function fresh() {
  const g = createGame();
  load(g, 'capital/capital.js');
  load(g, 'sector-index-ops.js');
  load(g, 'macro-ops.js');
  load(g, 'sector-invest-ops.js');
  load(g, 'orderbook-ops.js');
  ev(g, `capState();
    GAME.state.capital.accounts.founder.sec.availC = 100000000;
    GAME.state.capital.accounts.corp.sec.availC = 50000000;
    GAME.state.money.cash = 777000;
    capUiAcct = 'founder';`);
  return g;
}
function setDay(g, day) { ev(g, `GAME.state.time.day = ${day}; gDay = ${day};`); }
function snap(g) {
  return J(g, `({
    cash: GAME.state.money.cash,
    ob: (GAME.state.cross && GAME.state.cross.orderbook334) || null,
    sinv: (GAME.state.cross && GAME.state.cross.sectorinv331) || null,
    founderSec: GAME.state.capital.accounts.founder.sec,
    corpSec: GAME.state.capital.accounts.corp.sec,
    ledgerLen: GAME.state.capital.ledger.length })`);
}
const secTotal = s => s.availC + s.frozenC + s.unsettledC;

test('开局只看不落键：八席位五档盘口齐全，看价看卡一分不动', () => {
  const g = fresh();
  const before = snap(g);
  const v = J(g, "orderBookView('603901.SH')");
  expect(v.ok).toBe(true);
  expect(v.seats.map(s => s.seatName)).toEqual(
    ['居民投资者', '个人大户', '公募基金', '私募基金', '保险资金', '养老金', '外资', '量化席位']);
  expect(v.bids.length).toBeGreaterThan(0);
  expect(v.bids.length).toBeLessThanOrEqual(5);
  expect(v.asks.length).toBeGreaterThan(0);
  expect(v.asks.length).toBeLessThanOrEqual(5);
  for (let i = 1; i < v.bids.length; i++) expect(v.bids[i - 1].priceC).toBeGreaterThan(v.bids[i].priceC);
  for (let i = 1; i < v.asks.length; i++) expect(v.asks[i - 1].priceC).toBeLessThan(v.asks[i].priceC);
  expect(v.myOrders).toEqual([]);
  expect(J(g, 'orderBookSeats()').length).toBe(8);
  expect(J(g, 'orderBookTick()').settledDays).toBe(0);
  const html = ev(g, 'orderBookCardHTML()');
  expect(html).toContain('同业股盘口');
  expect(html).toContain('卖盘五档');
  expect(html).toContain('买盘五档');
  expect(snap(g)).toEqual(before); // 只看不落键、一分不动
});

test('撮合规矩：价格优先、同价先挂先成交、部分成交、先挂单者价', () => {
  const g = fresh();
  const m = J(g, `orderBookMatch([
    { id: 'B1', side: 'buy', priceC: 100, qty: 500, seq: 2 },
    { id: 'B2', side: 'buy', priceC: 101, qty: 300, seq: 3 },
    { id: 'B3', side: 'buy', priceC: 101, qty: 300, seq: 1 },
    { id: 'S1', side: 'sell', priceC: 99, qty: 700, seq: 4 },
    { id: 'S2', side: 'sell', priceC: 100, qty: 500, seq: 5 },
  ])`);
  // 101 的两笔买单先成交（同价 B3 序号小先于 B2），再轮到 100 的 B1
  expect(m.trades.map(t => [t.buyId, t.sellId, t.qty, t.priceC])).toEqual([
    ['B3', 'S1', 300, 101],
    ['B2', 'S1', 300, 101],
    ['B1', 'S1', 100, 100],
    ['B1', 'S2', 400, 100],
  ]);
  expect(m.volumeQty).toBe(1100);
  expect(m.remaining).toEqual([expect.objectContaining({ id: 'S2', qty: 100 })]);
  // 先挂的卖单 99，后来的买单出价 105，成交价取先挂者的 99
  const improve = J(g, `orderBookMatch([
    { id: 'S', side: 'sell', priceC: 99, qty: 100, seq: 1 },
    { id: 'B', side: 'buy', priceC: 105, qty: 100, seq: 2 },
  ])`);
  expect(improve.trades[0].priceC).toBe(99);
  // 买价够不着卖价不成交
  const apart = J(g, `orderBookMatch([
    { id: 'B', side: 'buy', priceC: 98, qty: 100, seq: 1 },
    { id: 'S', side: 'sell', priceC: 99, qty: 100, seq: 2 },
  ])`);
  expect(apart.trades).toEqual([]);
  expect(apart.remaining.length).toBe(2);
});

test('席位挂单确定性与策略差异：同日同单、限价在界内、跌日价值接动量跑', () => {
  const g = fresh();
  const a = J(g, "orderBookSeatOrders('603901.SH', 300)");
  const b = J(g, "orderBookSeatOrders('603901.SH', 300)");
  expect(a).toEqual(b);
  const ref = J(g, "sectorInvPriceOf('603901.SH', 300)").priceC;
  for (const o of a) {
    expect(o.priceC).toBeGreaterThanOrEqual(Math.ceil(ref * 0.905));
    expect(o.priceC).toBeLessThanOrEqual(Math.floor(ref * 1.095));
    expect(o.qty % 100).toBe(0);
  }
  // 找一家好公司大跌的日子：价值型净接、动量型净跑
  const spot = J(g, `(() => {
    for (let d = 215; d < 900; d++) {
      for (const c of sectorInvCompanies(d)) {
        if (c.changePct <= -1.2 && c.growthPct >= 12 && c.marginPct >= 12) {
          return { day: d, sym: c.sym, changePct: c.changePct };
        }
      }
    }
    return null;
  })()`);
  expect(spot).not.toBeNull();
  const orders = J(g, `orderBookSeatOrders('${spot.sym}', ${spot.day})`);
  const sum = (ids, side) => orders
    .filter(o => ids.includes(o.seatId) && o.side === side)
    .reduce((s, o) => s + o.qty, 0);
  expect(sum(['mutual', 'insurance', 'pension'], 'buy'))
    .toBeGreaterThan(sum(['mutual', 'insurance', 'pension'], 'sell'));
  expect(sum(['private', 'big', 'quant'], 'sell'))
    .toBeGreaterThan(sum(['private', 'big', 'quant'], 'buy'));
  // 居民双向：买卖都挂
  const resident = J(g, "orderBookSeatOrders('601101.SH', 214)")
    .filter(o => o.seatId === 'resident');
  expect(resident.some(o => o.side === 'buy')).toBe(true);
  expect(resident.some(o => o.side === 'sell')).toBe(true);
});

test('外资看大气候：宏观转暖时外资席位偏买', () => {
  const g = fresh();
  ev(g, `macroOpsRestore({
    v: 1, anchorDay: 214, settledMonths: 0,
    indicators: { gdp: 7.0, cpi: 1.0, baseRate: 2.0, unemployment: 4.5,
      income: 8.0, money: 10.0, confidence: 115, property: 110 },
    history: [], log: [] });`);
  const orders = J(g, "orderBookSeatOrders('603901.SH', 214)")
    .filter(o => o.seatId === 'foreign');
  const buy = orders.filter(o => o.side === 'buy').reduce((s, o) => s + o.qty, 0);
  const sell = orders.filter(o => o.side === 'sell').reduce((s, o) => s + o.qty, 0);
  expect(buy).toBeGreaterThan(sell);
});

test('越界与各类拒绝零副作用：不落键、一分不动', () => {
  const g = fresh();
  const ref = J(g, "sectorInvPriceOf('603901.SH')").priceC;
  const before = snap(g);
  const hi = J(g, `orderBookPlace({ sym: '603901.SH', side: 'buy', priceC: ${Math.floor(ref * 1.1) + 1}, qty: 1000, acct: 'founder' })`);
  expect(hi.ok).toBe(false);
  expect(hi.reason).toBe('band');
  const lo = J(g, `orderBookPlace({ sym: '603901.SH', side: 'sell', priceC: ${Math.ceil(ref * 0.9) - 1}, qty: 1000, acct: 'founder' })`);
  expect(lo.ok).toBe(false);
  expect(lo.reason).toBe('band');
  expect(J(g, `orderBookPlace({ sym: '603901.SH', side: 'buy', priceC: ${ref}, qty: 150, acct: 'founder' })`).reason).toBe('lot');
  expect(J(g, `orderBookPlace({ sym: '999999.SH', side: 'buy', priceC: ${ref}, qty: 1000, acct: 'founder' })`).ok).toBe(false);
  expect(J(g, `orderBookPlace({ sym: '__proto__', side: 'buy', priceC: ${ref}, qty: 1000, acct: 'founder' })`).ok).toBe(false);
  expect(J(g, `orderBookPlace({ sym: '603901.SH', side: 'buy', priceC: ${ref}, qty: 1000, acct: 'evil' })`).ok).toBe(false);
  expect(J(g, `orderBookPlace({ sym: '603901.SH', side: 'sell', priceC: ${ref}, qty: 1000, acct: 'founder' })`).ok).toBe(false);
  expect(snap(g)).toEqual(before);
  // 钱不够冻结：可用抽到只剩 ¥1,000
  ev(g, 'GAME.state.capital.accounts.founder.sec.availC = 100000;');
  const poor = snap(g);
  const r = J(g, `orderBookPlace({ sym: '603901.SH', side: 'buy', priceC: ${ref}, qty: 1000, acct: 'founder' })`);
  expect(r.ok).toBe(false);
  expect(r.reason).toBe('cash');
  expect(snap(g)).toEqual(poor);
});

test('买单冻结与撤单退款：挂着冻住钱，撤单全退回可用', () => {
  const g = fresh();
  const ref = J(g, "sectorInvPriceOf('603901.SH')").priceC;
  const limit = Math.floor(ref * 0.92);
  const before = snap(g);
  const r = J(g, `orderBookPlace({ sym: '603901.SH', side: 'buy', priceC: ${limit}, qty: 1000, acct: 'founder' })`);
  expect(r.ok).toBe(true);
  expect(r.filledQty).toBe(0);
  expect(r.restingQty).toBe(1000);
  let after = snap(g);
  expect(after.founderSec.frozenC).toBeGreaterThan(limit * 1000);
  expect(after.founderSec.availC).toBe(before.founderSec.availC - after.founderSec.frozenC);
  expect(secTotal(after.founderSec)).toBe(secTotal(before.founderSec)); // 钱还在账户里
  expect(after.corpSec).toEqual(before.corpSec);
  expect(after.cash).toBe(before.cash);
  const v = J(g, "orderBookView('603901.SH')");
  expect(v.myOrders.length).toBe(1);
  expect(v.myOrders[0].priceC).toBe(limit);
  expect(v.myOrders[0].frozenC).toBe(after.founderSec.frozenC);
  const cancel = J(g, `orderBookCancel('${r.order.id}')`);
  expect(cancel.ok).toBe(true);
  expect(cancel.refundedC).toBe(after.founderSec.frozenC);
  after = snap(g);
  expect(after.founderSec.availC).toBe(before.founderSec.availC);
  expect(after.founderSec.frozenC).toBe(0);
  expect(J(g, "orderBookView('603901.SH')").myOrders).toEqual([]);
  expect(J(g, `orderBookCancel('${r.order.id}')`).ok).toBe(false);
});

test('即时成交价格改善归玩家：限价挂高、按卖盘价成交、多冻退回', () => {
  const g = fresh();
  const ref = J(g, "sectorInvPriceOf('603901.SH')").priceC;
  const limit = Math.floor(ref * 1.09);
  const before = snap(g);
  const r = J(g, `orderBookPlace({ sym: '603901.SH', side: 'buy', priceC: ${limit}, qty: 1000, acct: 'founder' })`);
  expect(r.ok).toBe(true);
  expect(r.filledQty).toBe(1000);
  expect(r.restingQty).toBe(0);
  expect(r.execPriceC).toBeLessThan(limit); // 改善：没按限价付钱
  expect(r.refundC).toBeGreaterThan(0);
  const after = snap(g);
  expect(after.founderSec.frozenC).toBe(0);
  const view = J(g, 'sectorInvView()');
  expect(view.holdings[0].qty).toBe(1000);
  expect(view.posCostC).toBeLessThan(limit * 1000);
  expect(secTotal(after.founderSec)).toBe(secTotal(before.founderSec) - view.posCostC);
  expect(after.cash).toBe(before.cash);
  // 估值只认参考价，不认成交价
  expect(view.posValueC).toBe(1000 * ref);
  const ob = J(g, "orderBookView('603901.SH')");
  expect(ob.recentFills.length).toBe(1);
  expect(ob.recentFills[0].priceC).toBe(r.execPriceC);
});

test('挂单次日逐日结算成交：昨日限价等到今日卖盘，按限价成交', () => {
  const g = fresh();
  const spot = J(g, `(() => {
    for (let d = 220; d < 900; d++) {
      for (const c of sectorInvCompanies(d)) {
        const next = sectorInvPriceOf(c.sym, d + 1);
        if (c.changePct >= 0.5 && next.priceC <= c.priceC * 0.988) {
          return { day: d, sym: c.sym, priceC: c.priceC };
        }
      }
    }
    return null;
  })()`);
  expect(spot).not.toBeNull();
  setDay(g, spot.day);
  const limit = Math.floor(spot.priceC * 0.995);
  const r = J(g, `orderBookPlace({ sym: '${spot.sym}', side: 'buy', priceC: ${limit}, qty: 1000, acct: 'founder' })`);
  expect(r.ok).toBe(true);
  expect(r.filledQty).toBe(0); // 今天卖盘够不着这个价
  setDay(g, spot.day + 1);
  const tick = J(g, `orderBookTick(${spot.day + 1})`);
  expect(tick.filled).toBe(1);
  expect(tick.filledQty).toBe(1000);
  const view = J(g, 'sectorInvView()');
  expect(view.holdings[0].qty).toBe(1000);
  const ob = J(g, `orderBookView('${spot.sym}')`);
  expect(ob.myOrders).toEqual([]);
  expect(ob.recentFills[0].priceC).toBe(limit); // 玩家先挂，按玩家限价成交
  expect(snap(g).founderSec.frozenC).toBe(0);
  // 重复结算不重复成交
  expect(J(g, `orderBookTick(${spot.day + 1})`).filled).toBe(0);
});

test('到期自动撤单退冻结：挂满五天没成交，第六天退钱；补跑封顶十天', () => {
  const g = fresh();
  const spot = J(g, `(() => {
    for (const c of sectorInvCompanies(214)) {
      let calm = true;
      for (let d = 215; d <= 218; d++) {
        if (sectorInvPriceOf(c.sym, d).priceC <= c.priceC * 0.95) calm = false;
      }
      if (calm) return { sym: c.sym, priceC: c.priceC };
    }
    return null;
  })()`);
  expect(spot).not.toBeNull();
  const limit = Math.floor(spot.priceC * 0.92);
  const before = snap(g);
  const r = J(g, `orderBookPlace({ sym: '${spot.sym}', side: 'buy', priceC: ${limit}, qty: 1000, acct: 'founder' })`);
  expect(r.ok).toBe(true);
  expect(r.filledQty).toBe(0);
  setDay(g, 219);
  const tick = J(g, 'orderBookTick(219)');
  expect(tick.expired).toBe(1);
  const after = snap(g);
  expect(after.founderSec.availC).toBe(before.founderSec.availC);
  expect(after.founderSec.frozenC).toBe(0);
  expect(J(g, `orderBookView('${spot.sym}')`).myOrders).toEqual([]);
  // 跳三十天补跑也不挂死：至多真走十天，过期照样退
  const ref = J(g, "sectorInvPriceOf('603901.SH')").priceC;
  const r2 = J(g, `orderBookPlace({ sym: '603901.SH', side: 'buy', priceC: ${Math.floor(ref * 0.92)}, qty: 1000, acct: 'founder' })`);
  expect(r2.ok).toBe(true);
  setDay(g, 249);
  const tick2 = J(g, 'orderBookTick(249)');
  expect(tick2.settledDays).toBeLessThanOrEqual(10);
  expect(tick2.expired + tick2.filled + tick2.voided).toBeGreaterThanOrEqual(1);
  expect(snap(g).founderSec.frozenC).toBe(0);
});

test('卖单冻结与 T+1：今天买的挂不了卖单，次日冻结防重复卖，成交落袋', () => {
  const g = fresh();
  expect(J(g, "sectorInvBuy('603901.SH', 1000)").ok).toBe(true);
  const ref = J(g, "sectorInvPriceOf('603901.SH')").priceC;
  const before = snap(g);
  const todaySell = J(g, `orderBookPlace({ sym: '603901.SH', side: 'sell', priceC: ${ref}, qty: 1000, acct: 'founder' })`);
  expect(todaySell.ok).toBe(false); // T+1
  expect(snap(g)).toEqual(before);
  setDay(g, 215);
  const ref2 = J(g, "sectorInvPriceOf('603901.SH')").priceC;
  const rest = J(g, `orderBookPlace({ sym: '603901.SH', side: 'sell', priceC: ${Math.ceil(ref2 * 1.09)}, qty: 1000, acct: 'founder' })`);
  expect(rest.ok).toBe(true);
  expect(rest.filledQty).toBe(0);
  let view = J(g, 'sectorInvView()');
  expect(view.holdings[0].availQty).toBe(0); // 冻住了，不能再卖
  expect(view.holdings[0].frozenQty).toBe(1000);
  expect(J(g, "sectorInvSell('603901.SH', 100)").ok).toBe(false);
  const cancel = J(g, `orderBookCancel('${rest.order.id}')`);
  expect(cancel.ok).toBe(true);
  expect(cancel.refundedQty).toBe(1000);
  view = J(g, 'sectorInvView()');
  expect(view.holdings[0].availQty).toBe(1000);
  // 限价挂低即时成交，按买盘价落袋进待交收
  const secBefore = snap(g).founderSec;
  const sell = J(g, `orderBookPlace({ sym: '603901.SH', side: 'sell', priceC: ${Math.floor(ref2 * 0.92)}, qty: 1000, acct: 'founder' })`);
  expect(sell.ok).toBe(true);
  expect(sell.filledQty).toBe(1000);
  expect(sell.execPriceC).toBeGreaterThan(Math.floor(ref2 * 0.92));
  const after = snap(g);
  expect(after.founderSec.unsettledC).toBeGreaterThan(secBefore.unsettledC);
  expect(J(g, 'sectorInvView()').holdingsCount).toBe(0);
});

test('成交撞上限或冷却整笔作废退冻结并明说', () => {
  const g = fresh();
  expect(J(g, "sectorInvBuy('603901.SH', 1000)").ok).toBe(true);
  const ref = J(g, "sectorInvPriceOf('603901.SH')").priceC;
  const before = snap(g);
  const cool = J(g, `orderBookPlace({ sym: '603901.SH', side: 'buy', priceC: ${Math.floor(ref * 1.09)}, qty: 1000, acct: 'founder' })`);
  expect(cool.ok).toBe(false);
  expect(cool.voided).toBe(true);
  expect(cool.reason).toBe('cooldown');
  expect(cool.msg).toContain('作废');
  expect(cool.refundedC).toBeGreaterThan(0);
  let after = snap(g);
  expect(after.founderSec.availC).toBe(before.founderSec.availC);
  expect(after.founderSec.frozenC).toBe(0);
  expect(J(g, "orderBookView('603901.SH')").myOrders).toEqual([]);
  // 单家上限：两万股连费用远超 ¥300,000，成交时作废退冻结
  const ref2 = J(g, "sectorInvPriceOf('601101.SH')").priceC;
  const cap = J(g, `orderBookPlace({ sym: '601101.SH', side: 'buy', priceC: ${Math.floor(ref2 * 1.09)}, qty: 50000, acct: 'founder' })`);
  expect(cap.ok).toBe(false);
  expect(cap.voided).toBe(true);
  expect(cap.reason).toBe('cap');
  expect(cap.msg).toContain('作废');
  after = snap(g);
  expect(after.founderSec.availC).toBe(before.founderSec.availC);
  expect(after.founderSec.frozenC).toBe(0);
});

test('集团账户挂单只冻集团钱，个人账不动', () => {
  const g = fresh();
  const ref = J(g, "sectorInvPriceOf('603901.SH')").priceC;
  const before = snap(g);
  const r = J(g, `orderBookPlace({ sym: '603901.SH', side: 'buy', priceC: ${Math.floor(ref * 0.92)}, qty: 1000, acct: 'corp' })`);
  expect(r.ok).toBe(true);
  const after = snap(g);
  expect(after.corpSec.frozenC).toBeGreaterThan(0);
  expect(after.founderSec).toEqual(before.founderSec);
  expect(J(g, `orderBookCancel('${r.order.id}')`).ok).toBe(true);
  expect(snap(g).corpSec.availC).toBe(before.corpSec.availC);
});

test('坏档清洗：原型键丢弃、天文数钳回、负冻结清零、过期单退冻结', () => {
  const g = fresh();
  ev(g, `GAME.state.capital.accounts.founder.sec.availC = 1000000;
    GAME.state.capital.accounts.founder.sec.frozenC = 600000;`);
  ev(g, `orderBookRestore({
    v: 99, engagedDay: 999999, seq: 1e12, lastTickDay: 999999,
    orders: [
      { id: 'OB-good', sym: '603901.SH', side: 'buy', acct: 'founder',
        priceC: 2600, qty: 1000, filledQty: 0, placedDay: 214, expiryDay: 218,
        seq: 1, frozenC: 100000, frozenQty: 0 },
      { id: 'OB-old', sym: '603901.SH', side: 'buy', acct: 'founder',
        priceC: 2600, qty: 1000, filledQty: 0, placedDay: 200, expiryDay: 204,
        seq: 2, frozenC: 500000, frozenQty: 0 },
      { id: 'OB-proto', sym: '__proto__', side: 'buy', acct: 'founder',
        priceC: 2600, qty: 1000, placedDay: 214, expiryDay: 218, frozenC: 100 },
      { id: 'OB-huge', sym: '601101.SH', side: 'sell', acct: 'corp',
        priceC: 1e15, qty: 1e12, filledQty: 0, placedDay: 214, expiryDay: 218,
        seq: 3, frozenC: -500, frozenQty: -100 },
      { id: 'OB-good', sym: '601101.SH', side: 'buy', acct: 'corp',
        priceC: 600, qty: 1000, placedDay: 214, expiryDay: 218, frozenC: 100 },
    ],
    fills: [{ day: 214, sym: '603901.SH', side: 'buy', qty: 1e12, priceC: 1e15 }],
    log: [{ day: 214, text: '旧流水' }, { nope: 1 }],
  });`);
  const st = J(g, 'GAME.state.cross.orderbook334');
  const ids = st.orders.map(o => o.id).sort();
  expect(ids).toEqual(['OB-good', 'OB-huge']); // 过期撤掉、原型与重号丢弃
  const huge = st.orders.find(o => o.id === 'OB-huge');
  expect(huge.priceC).toBeLessThanOrEqual(10000000);
  expect(huge.qty).toBeLessThanOrEqual(1000000);
  expect(huge.frozenQty).toBeGreaterThanOrEqual(0);
  const sec = snap(g).founderSec;
  expect(sec.availC).toBe(1500000); // 过期单冻结退回可用
  expect(sec.frozenC).toBe(100000);
  expect(st.log.some(l => l.text.includes('过期'))).toBe(true);
  ev(g, 'orderBookRestore(undefined);');
  expect(ev(g, '!!(GAME.state.cross && GAME.state.cross.orderbook334)')).toBe(false);
});

test('成交价钳制与冻结预付直结：execPrice 钳 ±10%，预付多退、冻结股不重复扣', () => {
  const g = fresh();
  const ref = J(g, "sectorInvPriceOf('603901.SH')").priceC;
  expect(J(g, "sectorInvQuote('603901.SH', 'buy', 100, { execPriceC: 99999999 })").priceC)
    .toBe(Math.floor(ref * 1.1));
  expect(J(g, "sectorInvQuote('603901.SH', 'buy', 100, { execPriceC: 1 })").priceC)
    .toBe(Math.ceil(ref * 0.9));
  expect(J(g, "sectorInvFreeze('founder', 500000)").ok).toBe(true);
  expect(J(g, "sectorInvFreeze('founder', 999999999)").ok).toBe(false);
  const before = snap(g);
  const buy = J(g, `sectorInvBuy('603901.SH', 100, { execPriceC: ${ref}, prepaidC: 500000 })`);
  expect(buy.ok).toBe(true);
  expect(buy.dueC).toBe(0);
  expect(buy.refundC).toBe(500000 - buy.needC);
  let after = snap(g);
  expect(after.founderSec.frozenC).toBe(0);
  expect(after.founderSec.availC).toBe(before.founderSec.availC + buy.refundC);
  // 预付对不上冻结数当场拒绝
  const bad = J(g, "sectorInvBuy('601101.SH', 100, { prepaidC: 12345 })");
  expect(bad.ok).toBe(false);
  expect(bad.reason).toBe('frozen');
  setDay(g, 215);
  expect(J(g, "sectorInvFreezeShares('founder', '603901.SH', 100)").ok).toBe(true);
  expect(J(g, 'sectorInvView()').holdings[0].availQty).toBe(0);
  const sell = J(g, "sectorInvSell('603901.SH', 100, { execPriceC: 1, frozenQty: 100 })");
  expect(sell.ok).toBe(true);
  expect(sell.priceC).toBe(Math.ceil(J(g, "sectorInvPriceOf('603901.SH')").priceC * 0.9));
  expect(J(g, 'sectorInvView()').holdingsCount).toBe(0);
  after = snap(g);
  expect(after.founderSec.unsettledC).toBe(sell.proceedsC);
});

test('文案只写游戏世界的事：卡无实现说法与裸天数，按钮够大，日期年月日', () => {
  const g = fresh();
  const ref = J(g, "sectorInvPriceOf('603901.SH')").priceC;
  expect(J(g, `orderBookPlace({ sym: '603901.SH', side: 'buy', priceC: ${Math.floor(ref * 0.92)}, qty: 1000, acct: 'founder' })`).ok).toBe(true);
  const html = ev(g, 'orderBookCardHTML()');
  for (const bad of ['引擎', '模型', '状态机', 'LLM', 'LOD', '模拟', '中台', '工作台皮肤', '模型口径', 'AI']) {
    expect(html).not.toContain(bad);
  }
  expect(html).not.toMatch(/第\s*\d+\s*天/);
  expect(html).toMatch(/\d{4}年\d{1,2}月\d{1,2}日/);
  expect(html).toContain('八路资金今天的动向');
  expect(html).toContain('大单动向');
  expect(html).toContain('我的挂单');
  expect(html).toContain('近期成交');
  expect(html).toContain('一档');
  expect(html).toContain('撤单退冻结');
  const btns = html.match(/<button[^>]*>/g) || [];
  expect(btns.length).toBeGreaterThanOrEqual(8);
  for (const b of btns) expect(b).toContain('min-height:44px');
});
