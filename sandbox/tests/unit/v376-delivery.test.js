/* twin v3.76 · 哪单最容易迟到（delivery376.js）：在途外
 * 卖单按迟到风险排行（剩的时间/距离/骑手压单与评分/
 * 待取餐没人接/异常/高峰/出餐慢）、午市晚市时段、骑手
 * 与距离只读现账，暂缺明说不编；亲手给高峰时段加派骑
 * 手补贴（两步确认、只走公司现金 labor 科目一处出口留
 * 单号凭证、同时段隔七天、高峰增援正开着不重复补、拒
 * 绝零副作用、只记台账不造营收加成）；回看近一个月对
 * 照。只看不落键、读档清洗防假记录挤占。 */
import { test, expect } from 'vitest';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ev } from './harness.js';
import { createGameWithNewMods } from './newmods-harness.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const load = (g, f) => runInContext(fs.readFileSync(path.join(SB, f), 'utf8'), g, { filename: f });
function J(g, code) { return JSON.parse(ev(g, `JSON.stringify(${code})`)); }

/* 游戏日 214 = 2026年12月3日，眼下 12:30 午市。午市在
 * 途 4 单、吃紧 3 单（D1 已过预计 10 分钟排第一），今日
 * 签收 2 单里迟到 1 单；给午市加派照吃紧 3 单算 2 名骑
 * 手，花底钱 ¥500 + 补贴 2×¥150 = ¥800。 */
function fresh() {
  const g = createGameWithNewMods();
  load(g, 'ledger.js'); /* 总账在场时 spend 落 journal，与正式拼版一致 */
  load(g, 'delivery376.js');
  ev(g, `
  GAME.state.money.cash = 500000;
  GAME.state.money.journal = [];
  GAME.state.time.day = 214; GAME.state.time.min = 12 * 60 + 30;
  GAME.state.stores = { list: [
    { id: 's1', name: '行无疆·广州1店', city: '广州' } ] };
  var at = function (h, m) { return 214 * 1440 + h * 60 + m; };
  GAME.state.delivery = {
    orders: [
      { id: 'D1', storeId: 's1', city: '广州', type: 'delivery',
        distKm: 4.8, etaMin: 30, state: 'delivering', riderId: 'r1',
        provider: 'self', address: { district: '珠江新城' },
        timeline: { placed: at(11, 50), signed: null }, anomaly: null },
      { id: 'D2', storeId: 's1', city: '广州', type: 'delivery',
        distKm: 3.8, etaMin: 35, state: 'delivering', riderId: 'r2',
        provider: 'self', address: { district: '天河南' },
        timeline: { placed: at(12, 10), signed: null }, anomaly: null },
      { id: 'D3', storeId: 's1', city: '广州', type: 'delivery',
        distKm: 2.8, etaMin: 40, state: 'ready', riderId: null,
        provider: null, address: { district: '体育西' }, _cookMin: 16,
        timeline: { placed: at(12, 5), signed: null }, anomaly: null },
      { id: 'D4', storeId: 's1', city: '广州', type: 'delivery',
        distKm: 1.5, etaMin: 45, state: 'picked', riderId: 'r3',
        provider: 'self', address: { district: '石牌桥' },
        timeline: { placed: at(12, 20), signed: null }, anomaly: null },
      { id: 'D6', storeId: 's1', city: '广州', type: 'delivery',
        distKm: 3.0, etaMin: 30, state: 'signed', riderId: 'r1',
        provider: 'self', address: { district: '珠江新城' },
        timeline: { placed: at(11, 20), signed: at(12, 5) },
        anomaly: { type: 'timeout', at: at(12, 0) } },
      { id: 'D7', storeId: 's1', city: '广州', type: 'delivery',
        distKm: 1.2, etaMin: 30, state: 'signed', riderId: 'r3',
        provider: 'self', address: { district: '石牌桥' },
        timeline: { placed: at(11, 40), signed: at(12, 0) },
        anomaly: null },
      { id: 'P1', storeId: 's1', city: '广州', type: 'pickup',
        distKm: 0, etaMin: 20, state: 'cooking', riderId: null,
        timeline: { placed: at(12, 15), signed: null }, anomaly: null }
    ],
    riders: [
      { id: 'r1', name: '陈志强', storeId: 's1', provider: 'self',
        status: 'toCustomer', load: 3, rating: 4.3, trips: 100, onTime: 80 },
      { id: 'r2', name: '李小龙', storeId: 's1', provider: 'self',
        status: 'toCustomer', load: 2, rating: 4.5, trips: 50, onTime: 45 },
      { id: 'r3', name: '王建军', storeId: 's1', provider: 'self',
        status: 'toCustomer', load: 1, rating: 4.9, trips: 10, onTime: 10 },
      { id: 'r4', name: '张伟杰', storeId: 's1', provider: 'self',
        status: 'idle', load: 0, rating: 4.8, trips: 0, onTime: 0 },
      { id: 'r5', name: '刘洋帆', storeId: 's1', provider: 'self',
        status: 'off', load: 0, rating: 4.6, trips: 0, onTime: 0 }
    ],
    providers: [], zones: [],
    ledger: [
      { id: 'L1', day: 200, state: 'signed', anomaly: 'timeout' },
      { id: 'L2', day: 210, state: 'signed', anomaly: null },
      { id: 'L3', day: 170, state: 'signed', anomaly: 'timeout' },
      { id: 'L4', day: 160, state: 'signed', anomaly: null }
    ],
    stats: { todayDeliv: 20, todayOnTime: 17, todayTimeout: 2,
      todayAnomaly: 3, todayProfit: 400, repurchase: 38.5 },
    capacity: { plan: 'standard', sinceDay: null,
      lastChargedDay: -1, paidTotal: 0, tempSeq: 0 },
    seq: 7
  };`);
  return g;
}
const snap = g => J(g, `({ cash: GAME.state.money.cash,
  journal: GAME.state.money.journal, delivery: GAME.state.delivery,
  cross: GAME.state.cross || null })`);
const hasKey = g => ev(g, '!!(GAME.state.cross && GAME.state.cross.delivery376)');
function adv(g, n) { ev(g, `gDay += ${n}; GAME.state.time.day = gDay;`); }

test('排行读现账：风险分与理由、时段、骑手距离、近月对照，暂缺不编', () => {
  const g = fresh();
  const before = snap(g);
  const v = J(g, 'delivery376View()');
  expect(v.known).toBe(true);
  expect(v.dateTxt).toBe('2026年12月3日');
  expect(v.activeTotal).toBe(4); // 自提单不算进迟到排行
  expect(v.pickupActive).toBe(1);
  expect(v.atRiskTotal).toBe(3);
  expect(v.urgentTotal).toBe(1);
  expect(v.signedToday).toBe(2);
  expect(v.lateToday).toBe(1);
  expect(v.planName).toBe('照常排班');
  expect(v.stats.onTimeRate).toBe(85);
  expect(v.rows.map(r => r.id)).toEqual(['D1', 'D3', 'D2', 'D4']);
  expect(v.rows[0]).toMatchObject({ id: 'D1', slackMin: -10,
    distKm: 4.8, riderName: '陈志强', riderLoad: 3,
    levelLabel: '最容易迟到', slot: 'lunch' });
  expect(v.rows[0].reasons.join('')).toContain('已经过了预计送达 10 分钟');
  expect(v.rows[0].reasons.join('')).toContain('手头压了 3 单');
  expect(v.rows[1].reasons.join('')).toContain('餐好了还没骑手接');
  const lunch = v.slots.find(s => s.slot === 'lunch');
  expect(lunch).toMatchObject({ active: 4, atRisk: 3, urgent: 1,
    lateToday: 1, avgDist: 3.2 });
  expect(v.selSlot).toBe('lunch'); // 吃紧的单最多
  expect(v.step).toMatchObject({ boostRiders: 2, baseYuan: 500,
    subsidyYuan: 300, totalYuan: 800, canBoost: true });
  expect(v.riders).toMatchObject({ total: 5, idle: 1, busy: 3, off: 1,
    loadTotal: 6, trips: 160, onTimeRate: 84.4, avgRating: 4.6 });
  expect(v.distBands.map(b => [b.active, b.atRisk]))
    .toEqual([[1, 0], [1, 1], [2, 2]]);
  expect(v.recent.recent).toEqual({ signed: 2, timeout: 1, anomaly: 1 });
  expect(v.recent.earlier).toEqual({ signed: 2, timeout: 1, anomaly: 1 });
  expect(v.text).toContain('今日准时率 85%');
  const html = ev(g, 'delivery376CardHTML()');
  expect(html).toContain('▲ 迟到风险排行');
  expect(html).toContain('¥ 给高峰加派');
  expect(html).toContain('min-height:44px');
  expect(html).toContain('box-sizing:border-box'); // 零重叠加固
  expect(html).toContain('flex-wrap:wrap');
  expect(html).toContain('overflow-wrap:anywhere');
  expect(html).not.toContain('white-space:nowrap');
  expect(hasKey(g)).toBe(false); // 只看不落键
  expect(snap(g)).toEqual(before);
});

test('加派补贴：两步确认、真扣现金记凭证、配送账不动、回看对照', () => {
  const g = fresh();
  const before = snap(g);
  const ask = J(g, `delivery376Boost('lunch')`);
  expect(ask.ok).toBe(false);
  expect(ask.needConfirm).toBe(true);
  expect(ask.boostRiders).toBe(2);
  expect(ask.totalYuan).toBe(800);
  expect(ask.msg).toContain('不改预计送达、不添单也不记营收');
  expect(hasKey(g)).toBe(false); // 先问一句不落键、不动账
  expect(snap(g)).toEqual(before);

  const r = J(g, `delivery376Boost('午市高峰', true)`);
  expect(r.ok).toBe(true);
  expect(r.docNo).toMatch(/^QS-\d{8}-001$/);
  expect(r.baseYuan).toBe(500);
  expect(r.subsidyYuan).toBe(300);
  expect(r.totalYuan).toBe(800);
  expect(r.atRiskBefore).toBe(3);
  expect(r.avgDistBefore).toBe(3.2);
  expect(r.onTimeRateBefore).toBe(85);
  expect(r.basis).toContain('眼下的单照常走配送的账');
  expect(ev(g, 'GAME.state.money.cash')).toBe(500000 - 800);
  const journal = J(g, 'GAME.state.money.journal');
  const hit = journal.find(e => String(e.memo || '').includes(r.docNo));
  expect(hit.acct).toBe('labor'); // 公司现金一处出口
  expect(hit.amountC).toBe(-800 * 100);
  expect(J(g, 'GAME.state.delivery')).toEqual(before.delivery); // 不改配送账
  expect(hasKey(g)).toBe(true);

  const v = J(g, `delivery376View('lunch')`);
  expect(v.sel.boostCount).toBe(1);
  expect(v.review.recent).toEqual({ count: 1, boostRiders: 2, totalYuan: 800 });
  expect(v.history[0].text).toContain('当时这一时段吃紧 3 单');
  expect(v.history[0].text).toContain('眼下吃紧 3 单');

  // 同一时段七天内再加派：整笔不动
  const mid = snap(g);
  const again = J(g, `delivery376Boost('lunch', true)`);
  expect(again.ok).toBe(false);
  expect(again.msg).toContain('之后再加派');
  expect(snap(g)).toEqual(mid);

  // 晚市不受午市冷却影响：把在途单挪到晚市下单、眼下 18:30
  ev(g, `GAME.state.time.min = 18 * 60 + 30;
    GAME.state.delivery.orders.forEach(function (o) {
      if (o.timeline && o.timeline.placed) o.timeline.placed += 6 * 60;
      if (o.timeline && o.timeline.signed) o.timeline.signed += 6 * 60;
    });`);
  const dinner = J(g, `delivery376Act('boost', { slot: 'dinner' }, true)`);
  expect(dinner.ok).toBe(true);
  expect(dinner.docNo).toMatch(/-002$/);

  // 隔满七天午市可以再加派，单号递增（订单换成今日午市的新单）
  adv(g, 7);
  ev(g, `GAME.state.time.min = 12 * 60 + 30;
    GAME.state.delivery.orders.forEach(function (o) {
      if (o.timeline && o.timeline.placed) o.timeline.placed += 7 * 1440 - 6 * 60;
      if (o.timeline && o.timeline.signed) o.timeline.signed += 7 * 1440 - 6 * 60;
    });`);
  const r3 = J(g, `delivery376Boost('lunch', true)`);
  expect(r3.ok).toBe(true);
  expect(r3.docNo).toMatch(/-003$/);
});

test('拒绝零副作用：假时段、吃紧太少、高峰增援正开着、现金不够', () => {
  const g = fresh();
  const before = snap(g);
  expect(J(g, `delivery376Boost('midnight', true)`).reason).toBe('slot');
  const few = J(g, `delivery376Boost('dinner', true)`);
  expect(few.ok).toBe(false);
  expect(few.msg).toContain('太少了');
  expect(snap(g)).toEqual(before);
  expect(hasKey(g)).toBe(false);

  // 高峰增援排班正开着：同一批骑手不补两遍
  ev(g, `GAME.state.delivery.capacity.plan = 'peak';`);
  const peak = J(g, `delivery376Boost('lunch', true)`);
  expect(peak.ok).toBe(false);
  expect(peak.msg).toContain('不补两遍');
  ev(g, `GAME.state.delivery.capacity.plan = 'standard';`);

  // 现金不够：明说差多少，整笔不动
  ev(g, 'GAME.state.money.cash = 100;');
  const poor = J(g, `delivery376Boost('lunch', true)`);
  expect(poor.ok).toBe(false);
  expect(poor.msg).toContain('还差');
  expect(ev(g, 'GAME.state.money.cash')).toBe(100);
  expect(hasKey(g)).toBe(false);
  expect(J(g, 'GAME.state.money.journal')).toEqual([]);
});

test('账不在场明说暂缺：配送账没了不编排行、加派婉拒零副作用', () => {
  const g = fresh();
  ev(g, 'GAME.state.delivery = null;');
  const v = J(g, 'delivery376View()');
  expect(v.known).toBe(false);
  expect(v.rows).toEqual([]);
  expect(v.riders).toBeNull();
  expect(v.text).toContain('不编排行');
  expect(v.missing.join('')).toContain('暂缺');
  expect(v.recent.text).toContain('对照不了');
  const r = J(g, `delivery376Boost('lunch', true)`);
  expect(r.ok).toBe(false);
  expect(hasKey(g)).toBe(false);
  expect(ev(g, 'GAME.state.money.cash')).toBe(500000);
  const html = ev(g, 'delivery376CardHTML()');
  expect(html).toContain('暂缺');
  expect(html).toContain('disabled');
});

test('读档清洗：假记录挤不掉真记录、冷却现算、旧档清残留', () => {
  const g = fresh();
  const r = J(g, `delivery376Boost('lunch', true)`);
  expect(r.ok).toBe(true);
  ev(g, `
  var saved = JSON.parse(JSON.stringify(GAME.state.cross.delivery376));
  saved.entries.push({
    id: 'x', docNo: ${JSON.stringify(r.docNo)}, kind: 'boost',
    slot: 'dinner', slotName: '晚市高峰', boostRiders: 2,
    atRiskBefore: 4, activeBefore: 6, lateTodayBefore: 0,
    todayTimeoutBefore: 2, avgDistBefore: 3.2, onTimeRateBefore: 85,
    baseYuan: 500, subsidyYuan: 300, totalYuan: 800,
    day: GAME.state.time.day, basis: '假的', bonus: 999 });
  saved.entries.push({ kind: 'boost', slot: 'lunch',
    docNo: 'QS-20990101-099', day: 99999, boostRiders: 2,
    atRiskBefore: 3 });
  saved.entries.push({ kind: 'boost', slot: '__proto__',
    docNo: 'QS-20261203-100', day: GAME.state.time.day,
    boostRiders: 2, atRiskBefore: 3 });
  saved.slots = { dinner: { slot: 'dinner',
    lastDay: GAME.state.time.day, count: 99 } };
  saved.seq = 9999999999;
  delivery376Restore(saved);`);
  const st = J(g, 'GAME.state.cross.delivery376');
  expect(st.entries).toHaveLength(1);
  expect(st.entries[0].docNo).toBe(r.docNo);
  expect(st.entries[0].slot).toBe('lunch');
  expect(st.entries[0].verified).toBe(true);
  expect(st.entries[0].bonus).toBeUndefined();
  expect(st.slots.dinner).toBeUndefined(); // 假冷却不算数
  expect(st.slots.lunch.count).toBe(1);
  ev(g, 'delivery376Restore(undefined);');
  expect(hasKey(g)).toBe(false);
  expect(J(g, 'delivery376View()').history).toEqual([]);
});

test('卡片按钮：选时段、先问一句、确认加派都走同一入口', () => {
  const g = fresh();
  ev(g, `
  var btns = [];
  function mkBtn(act) {
    var b = { act: act, fn: null,
      getAttribute: function () { return act; },
      addEventListener: function (evName, fn) { b.fn = fn; } };
    btns.push(b); return b;
  }
  var root = { innerHTML: '',
    querySelectorAll: function () { return btns; } };
  mkBtn('sel:lunch');
  delivery376Bind(root, function () {});
  btns[0].fn();
  btns = [];
  mkBtn('ask:lunch');
  delivery376Bind(root, function () {});
  btns[0].fn();`);
  expect(ev(g, '_del376SelSlot')).toBe('lunch');
  expect(ev(g, '_del376Confirm')).toBe('lunch');
  expect(ev(g, 'GAME.state.money.cash')).toBe(500000); // 还没确认没动钱
  ev(g, `
  btns = [];
  mkBtn('yes:lunch');
  delivery376Bind(root, function () {});
  btns[0].fn();`);
  expect(ev(g, 'GAME.state.money.cash')).toBe(500000 - 800);
  expect(hasKey(g)).toBe(true);
  expect(ev(g, '_del376Msg')).toContain('给午市高峰加派了');
});

test('v3.77回归：时段只计今日当前/即将、订单id去重、验真绑bizRef', () => {
  const g = fresh();
  ev(g, `
  var at = function (day, h, m) { return day * 1440 + h * 60 + m; };
  var dup = JSON.parse(JSON.stringify(GAME.state.delivery.orders[0]));
  GAME.state.delivery.orders.push(dup); // 同一单号重复记
  var yesterday = JSON.parse(JSON.stringify(GAME.state.delivery.orders[0]));
  yesterday.id = 'DY';
  yesterday.timeline.placed = at(213, 11, 50); // 昨天的午市单
  GAME.state.delivery.orders.push(yesterday);
  var dinner = JSON.parse(JSON.stringify(GAME.state.delivery.orders[0]));
  dinner.id = 'DN';
  dinner.timeline.placed = at(214, 17, 50); // 今日晚市预单，即将到来
  GAME.state.delivery.orders.push(dinner);`);
  let v = J(g, 'delivery376View()');
  expect(v.activeTotal).toBe(6); // 重复单号只算一回，排行照摆在途单
  const lunch = v.slots.find(s => s.slot === 'lunch');
  const dinnerRow = v.slots.find(s => s.slot === 'dinner');
  expect(lunch).toMatchObject({ active: 4, atRisk: 3 }); // 昨天的单不计
  expect(dinnerRow.atRisk).toBe(1); // 即将到来的晚市计入
  // 到了晚市，午市已过去：午市计数清零，晚市照计
  ev(g, 'GAME.state.time.min = 18 * 60 + 30;');
  v = J(g, 'delivery376View()');
  expect(v.slots.find(s => s.slot === 'lunch').atRisk).toBe(0);
  expect(v.slots.find(s => s.slot === 'dinner').atRisk).toBe(1);
  expect(J(g, `delivery376Boost('lunch', true)`).ok).toBe(false);

  // 同单号、同金额的晚市假记录排在前面也抢不到验真
  const g2 = fresh();
  const r = J(g2, `delivery376Boost('lunch', true)`);
  expect(r.ok).toBe(true);
  ev(g2, `
  var saved = JSON.parse(JSON.stringify(GAME.state.cross.delivery376));
  saved.entries.unshift({
    docNo: ${JSON.stringify(r.docNo)}, kind: 'boost', slot: 'dinner',
    boostRiders: 2, atRiskBefore: 3, activeBefore: 4,
    lateTodayBefore: 0, todayTimeoutBefore: 2, avgDistBefore: 3.2,
    onTimeRateBefore: 85, baseYuan: 500, subsidyYuan: 300,
    totalYuan: 800, day: GAME.state.time.day, basis: '假的' });
  delivery376Restore(saved);`);
  let st = J(g2, 'GAME.state.cross.delivery376');
  expect(st.entries).toHaveLength(1);
  expect(st.entries[0].slot).toBe('lunch');
  expect(st.entries[0].verified).toBe(true);
  ev(g2, `GAME.state.money.journal.forEach(function (e) { delete e.bizRef; });
    delivery376Restore(JSON.parse(JSON.stringify(GAME.state.cross.delivery376)));`);
  expect(J(g2, 'GAME.state.cross.delivery376').entries[0].verified).toBe(false);
});
