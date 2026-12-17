/* v2.21 配送催单入口前置：处置台排序、催骑手减时扣 ¥3 与冷却、
 * 厨房催单沿用、一键催全部超时单、现金不足拦截、存档往返。
 * 加载方式同 delivery-center.test.js：harness 建局后 vm 加载
 * sim / delivery / delivery-center / delivery-ui。 */
import { test, expect, beforeEach } from 'vitest';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createGame, ev, put } from './harness.js';

const DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const SIM_SRC = fs.readFileSync(path.join(DIR, 'sim.js'), 'utf8');
const DELIV_SRC = fs.readFileSync(path.join(DIR, 'delivery.js'), 'utf8');
const CENTER_SRC = fs.readFileSync(path.join(DIR, 'delivery-center.js'), 'utf8');
const UI_SRC = fs.readFileSync(path.join(DIR, 'delivery-ui.js'), 'utf8');

let g, R; // R：一位自营骑手（订单的门店/城市跟他对齐，改派/派单才接得住）
beforeEach(() => {
  g = createGame();
  runInContext(SIM_SRC, g, { filename: 'sim.js' });
  runInContext(DELIV_SRC, g, { filename: 'delivery.js' });
  runInContext(CENTER_SRC, g, { filename: 'delivery-center.js' });
  runInContext(UI_SRC, g, { filename: 'delivery-ui.js' });
  ev(g, 'delivSetSeed(7); delivState(); seedAppr();');
  ev(g, 'GAME.state.delivery.orders = []; GAME.state.delivery.ledger = []; GAME.state.delivery.stats.todayProfit = 0; GAME.state.money.cash = 100000;');
  R = ev(g, `GAME.state.delivery.riders.find(r => r.provider === 'self')`);
});

/* 手工塞一单：elapsed = 已用分钟（下单到现在），其余字段按真实订单形状。 */
function mkOrder(o) {
  const now = ev(g, 'delivNowAbs()');
  const placed = now - (o.elapsed || 0);
  ev(g, `GAME.state.delivery.orders.push({
    id: '${o.id}', storeId: ${R.storeId}, city: '${R.city}', type: 'delivery',
    amount: ${o.amount || 40}, fee: 8, distKm: 2, etaMin: ${o.etaMin == null ? 40 : o.etaMin},
    state: '${o.state}', riderId: ${o.riderId ? `'${o.riderId}'` : 'null'},
    provider: ${o.riderId ? `'self'` : 'null'},
    address: { district: '天河区' },
    timeline: { placed: ${placed}, accepted: null, cooked: null, dispatched: null, picked: null, delivering: null, signed: ${o.state === 'signed' ? placed + (o.elapsed || 0) : 'null'} },
    cost: { fee: 8, providerFee: 0, subsidy: 0, compensation: 0, total: 0, profit: 0 },
    rating: ${o.rating == null ? 'null' : o.rating},
    anomaly: ${o.anomaly ? `{ type: '${o.anomaly}', at: ${placed}, handled: '' }` : 'null'},
    _t: ${o.t == null ? 10 : o.t}, _cookMin: ${o.cookMin == null ? 10 : o.cookMin},
    _timeoutFlag: ${!!o.timeoutFlag}, _escalated: 0,
    ${o.urgeAtAgo == null ? '' : `_urgeAtAbs: ${now - o.urgeAtAgo},`}
    ${o.complaint ? `_complaint: '${o.complaint}',` : ''}
  })`);
  return o.id;
}
const order = id => ev(g, `GAME.state.delivery.orders.find(o => o.id === '${id}')`);
const cash = () => ev(g, 'GAME.sel.cash()');

test('处置台排序：超时（超得久在前）→ 异常/出餐慢 → 投诉；没事的单与已处理的投诉不进来', () => {
  mkOrder({ id: 'D-normal', state: 'delivering', riderId: R.id, elapsed: 20, etaMin: 40 });
  mkOrder({ id: 'D-complaint', state: 'signed', elapsed: 55, etaMin: 40, rating: 2 });
  mkOrder({ id: 'D-done-complaint', state: 'signed', elapsed: 55, etaMin: 40, rating: 1, complaint: '已赔偿 ¥20' });
  mkOrder({ id: 'D-anomaly', state: 'delivering', riderId: R.id, elapsed: 25, etaMin: 40, anomaly: 'rider_late' });
  mkOrder({ id: 'D-slow', state: 'cooking', elapsed: 12, etaMin: 40, cookMin: 18, t: 9 });
  mkOrder({ id: 'D-late5', state: 'delivering', riderId: R.id, elapsed: 45, etaMin: 40 });
  mkOrder({ id: 'D-late20', state: 'cooking', elapsed: 60, etaMin: 40, timeoutFlag: true, t: 8 });
  const q = ev(g, 'delivDeskQueue()');
  expect(q.map(x => x.id)).toEqual(['D-late20', 'D-late5', 'D-anomaly', 'D-slow', 'D-complaint']);
  expect(q.map(x => x.kind)).toEqual(['timeout', 'timeout', 'anomaly', 'slow', 'complaint']);
  expect(q[0].label).toContain('已超时 20 分钟');
  expect(q[0].urgeKind).toBe('kitchen');
  expect(q[1].urgeKind).toBe('rider');
  expect(q[4].canCompensate).toBe(true);
  expect(q[4].canUrge).toBe(false);
});

test('催骑手：剩余路程与预计送达各减 3 分钟、扣 ¥3 记台账补贴、10 分钟冷却后可再催', () => {
  mkOrder({ id: 'D-ride', state: 'delivering', riderId: R.id, elapsed: 30, etaMin: 40, t: 12 });
  const r = ev(g, `delivUrgeOrder('D-ride')`);
  expect(r.ok).toBe(true); expect(r.kind).toBe('rider'); expect(r.cost).toBe(3);
  expect(r.minutes).toBe(3); expect(r.etaMinutes).toBe(3);
  expect(order('D-ride')._t).toBe(9);
  expect(order('D-ride').etaMin).toBe(37);
  expect(order('D-ride')._urgeSpend).toBe(3);
  expect(cash()).toBe(100000 - 3);
  const led = ev(g, `GAME.state.delivery.ledger.filter(l => l.id.indexOf('D-ride-催') === 0)`);
  expect(led.length).toBe(1);
  expect(led[0].subsidy).toBe(3); expect(led[0].profit).toBe(-3); expect(led[0].total).toBe(3);
  expect(ev(g, 'GAME.state.delivery.stats.todayProfit')).toBe(-3);
  expect(ev(g, 'delivLedgerSum(GAME.state.delivery.ledger).balanced')).toBe(true);
  // 冷却内连催：拒绝、不扣钱、时间不动
  const r2 = ev(g, `delivUrgeOrder('D-ride')`);
  expect(r2.ok).toBe(false); expect(r2.reason).toBe('cooldown'); expect(r2.cooldownLeft).toBe(10);
  expect(r2.msg).toContain('再等 10 分钟');
  expect(cash()).toBe(100000 - 3);
  expect(order('D-ride')._t).toBe(9);
  // 过了 10 分钟可再催
  ev(g, `GAME.state.delivery.orders.find(o => o.id === 'D-ride')._urgeAtAbs -= 10`);
  const r3 = ev(g, `delivUrgeOrder('D-ride')`);
  expect(r3.ok).toBe(true);
  expect(order('D-ride')._t).toBe(6);
  expect(order('D-ride').etaMin).toBe(34);
  expect(cash()).toBe(100000 - 6);
  expect(ev(g, `GAME.state.delivery.ledger.filter(l => l.id.indexOf('D-ride-催') === 0).length`)).toBe(2);
});

test('催骑手下限与护栏：预计送达不低于 1 分钟，也不把单催成超时赔付', () => {
  mkOrder({ id: 'D-soon', state: 'delivering', riderId: R.id, elapsed: 1, etaMin: 2, t: 2 });
  const r = ev(g, `delivUrgeOrder('D-soon')`);
  expect(r.ok).toBe(true);
  expect(order('D-soon').etaMin).toBe(1);
  expect(order('D-soon')._t).toBe(1);
  // 已用 48 / 预计 40、还没触发超时赔付（超预计 10 分钟才触发）：
  // 预计只减到 39，不减满 3 分钟把这单催进赔付线
  mkOrder({ id: 'D-edge', state: 'delivering', riderId: R.id, elapsed: 48, etaMin: 40, t: 10 });
  const r2 = ev(g, `delivUrgeOrder('D-edge')`);
  expect(r2.ok).toBe(true);
  expect(order('D-edge')._t).toBe(7);
  expect(order('D-edge').etaMin).toBe(39);
  // 马上就到的单不催、不花钱
  mkOrder({ id: 'D-arriving', state: 'delivering', riderId: R.id, elapsed: 38, etaMin: 40, t: 1 });
  const cash0 = cash();
  const r3 = ev(g, `delivUrgeOrder('D-arriving')`);
  expect(r3.ok).toBe(false); expect(r3.reason).toBe('soon');
  expect(cash()).toBe(cash0);
});

test('催厨房沿用 -5 分钟不花钱；与单店详情批量催单共用同一单冷却', () => {
  mkOrder({ id: 'D-cook-a', state: 'cooking', elapsed: 10, etaMin: 40, cookMin: 18, t: 14 });
  mkOrder({ id: 'D-cook-b', state: 'cooking', elapsed: 9, etaMin: 40, cookMin: 16, t: 12 });
  const r = ev(g, `delivUrgeOrder('D-cook-a')`);
  expect(r.ok).toBe(true); expect(r.kind).toBe('kitchen'); expect(r.cost).toBe(0);
  expect(order('D-cook-a')._t).toBe(9);
  expect(cash()).toBe(100000);
  // 单店详情的批量催单跳过刚催过的 A，只催 B
  const n = ev(g, `delivUrgeCooking(${R.storeId})`);
  expect(n).toBe(1);
  expect(order('D-cook-a')._t).toBe(9);
  expect(order('D-cook-b')._t).toBe(7);
  // 两单都在冷却里，批量催一单都催不到
  expect(ev(g, `delivUrgeCooking(${R.storeId})`)).toBe(0);
  // 冷却过了，批量催恢复
  ev(g, 'GAME.state.delivery.orders.forEach(o => { if (o._urgeAtAbs) o._urgeAtAbs -= 10; })');
  expect(ev(g, `delivUrgeCooking(${R.storeId})`)).toBe(2);
  expect(order('D-cook-a')._t).toBe(4);
});

test('一键催全部超时单：算清单数与金额、逐单生效；现金不够整批不动', () => {
  mkOrder({ id: 'D-t1', state: 'delivering', riderId: R.id, elapsed: 50, etaMin: 40, t: 10 });
  mkOrder({ id: 'D-t2', state: 'dispatched', riderId: R.id, elapsed: 46, etaMin: 40, t: 6 });
  mkOrder({ id: 'D-t3', state: 'cooking', elapsed: 44, etaMin: 40, cookMin: 18, t: 9 });
  mkOrder({ id: 'D-t4', state: 'delivering', riderId: R.id, elapsed: 52, etaMin: 40, t: 8, urgeAtAgo: 2 }); // 刚催过
  mkOrder({ id: 'D-anom', state: 'delivering', riderId: R.id, elapsed: 20, etaMin: 40, t: 10, anomaly: 'rider_late' }); // 异常但没超时，不进批量
  const plan = ev(g, 'delivUrgeAllTimeoutPlan()');
  expect(plan.timeoutCount).toBe(4);
  expect(plan.count).toBe(3);
  expect(plan.riderCount).toBe(2);
  expect(plan.kitchenCount).toBe(1);
  expect(plan.skipped).toBe(1);
  expect(plan.cost).toBe(6);
  // 现金只有 ¥5：整批拦截，一单不动
  ev(g, 'GAME.state.money.cash = 5');
  const blocked = ev(g, 'delivUrgeAllTimeout()');
  expect(blocked.ok).toBe(false); expect(blocked.reason).toBe('cash');
  expect(blocked.msg).toContain('¥5'); expect(blocked.msg).toContain('¥6');
  expect(cash()).toBe(5);
  expect(order('D-t1')._t).toBe(10);
  expect(order('D-t3')._t).toBe(9);
  expect(ev(g, 'GAME.state.delivery.ledger.length')).toBe(0);
  // 现金够：逐单真生效
  ev(g, 'GAME.state.money.cash = 1000');
  const r = ev(g, 'delivUrgeAllTimeout()');
  expect(r.ok).toBe(true); expect(r.count).toBe(3); expect(r.cost).toBe(6);
  expect(cash()).toBe(1000 - 6);
  expect(order('D-t1')._t).toBe(7);
  expect(order('D-t2')._t).toBe(3);
  expect(order('D-t3')._t).toBe(4);
  expect(order('D-t4')._t).toBe(8); // 冷却中的没动
  expect(order('D-anom')._t).toBe(10); // 没超时的异常单没动
  expect(ev(g, `GAME.state.delivery.ledger.filter(l => l.subsidy === 3).length`)).toBe(2);
});

test('现金不足单催拦截：说清余额与所需，零副作用', () => {
  mkOrder({ id: 'D-poor', state: 'delivering', riderId: R.id, elapsed: 50, etaMin: 40, t: 10 });
  ev(g, 'GAME.state.money.cash = 2');
  const r = ev(g, `delivUrgeOrder('D-poor')`);
  expect(r.ok).toBe(false); expect(r.reason).toBe('cash');
  expect(r.msg).toContain('¥2'); expect(r.msg).toContain('¥3');
  expect(cash()).toBe(2);
  expect(order('D-poor')._t).toBe(10);
  expect(order('D-poor').etaMin).toBe(40);
  expect(order('D-poor')._urgeAtAbs).toBeUndefined();
  expect(ev(g, 'GAME.state.delivery.ledger.length')).toBe(0);
});

test('改派真生效（旧调用名 reassign 不存在的坑已绕开）；配送中不可改派、待取餐可派骑手', () => {
  ev(g, 'GAME.state.delivery.riders.forEach(r => { r.status = "idle"; r.load = 0; r.orders = []; })');
  mkOrder({ id: 'D-re', state: 'dispatched', riderId: R.id, elapsed: 30, etaMin: 40, t: 6 });
  ev(g, `var __r0 = GAME.state.delivery.riders.find(r => r.id === '${R.id}'); __r0.load = 1; __r0.orders = ['D-re']; __r0.status = 'toStore';`);
  const nr = ev(g, `dlvReassign('D-re')`);
  expect(nr).toBeTruthy();
  expect(nr.id).not.toBe(R.id);
  expect(order('D-re').riderId).toBe(nr.id);
  // 按钮口径：配送中只有催骑手、没有改派；做好了没人接给派骑手
  mkOrder({ id: 'D-riding', state: 'delivering', riderId: R.id, elapsed: 50, etaMin: 40, t: 9, anomaly: 'rider_late' });
  const btns = ev(g, `dlvDeskButtonsHTML(GAME.state.delivery.orders.find(o => o.id === 'D-riding'))`);
  expect(btns).toContain('催骑手 ¥3');
  expect(btns).not.toContain('改派');
  expect(btns).toContain('赔偿 ¥20');
  mkOrder({ id: 'D-ready', state: 'ready', elapsed: 45, etaMin: 40, t: 0 });
  const btns2 = ev(g, `dlvDeskButtonsHTML(GAME.state.delivery.orders.find(o => o.id === 'D-ready'))`);
  expect(btns2).toContain('派骑手');
  const dispatched = ev(g, `dlvDispatch('D-ready')`);
  expect(dispatched).toBeTruthy();
  expect(order('D-ready').state).toBe('dispatched');
});

test('骑手花名册催一下：催他手头最急的那单；没单的骑手催不了', () => {
  mkOrder({ id: 'D-calm', state: 'delivering', riderId: R.id, elapsed: 20, etaMin: 40, t: 10 });
  mkOrder({ id: 'D-urgent', state: 'delivering', riderId: R.id, elapsed: 55, etaMin: 40, t: 9 });
  const r = ev(g, `delivUrgeRider('${R.id}')`);
  expect(r.ok).toBe(true); expect(r.orderId).toBe('D-urgent');
  expect(order('D-urgent')._t).toBe(6);
  expect(order('D-calm')._t).toBe(10);
  const idle = ev(g, `GAME.state.delivery.riders.find(r => r.id !== '${R.id}')`);
  const r2 = ev(g, `delivUrgeRider('${idle.id}')`);
  expect(r2.ok).toBe(false); expect(r2.reason).toBe('idle');
});

test('处置台界面：空态说人话；有单时按钮齐全；今日订单顶部与骑手页都接上', () => {
  let html = ev(g, 'dlvDeskHTML()');
  expect(html).toContain('现在要处理');
  expect(html).toContain('现在没有要处理的单，配送顺畅');
  expect(html).not.toContain('一键催全部超时单');
  mkOrder({ id: 'D-ui1', state: 'dispatched', riderId: R.id, elapsed: 50, etaMin: 40, t: 6 });
  mkOrder({ id: 'D-ui2', state: 'cooking', elapsed: 44, etaMin: 40, cookMin: 18, t: 9 });
  html = ev(g, 'dlvDeskHTML()');
  expect(html).toContain('现在要处理 · 2 单');
  expect(html).toContain('一键催全部超时单（2 单 · ¥3）');
  expect(html).toContain('data-desk-urge="D-ui1"');
  expect(html).toContain('催骑手 ¥3');
  expect(html).toContain('催厨房');
  expect(html).toContain('改派');
  expect(html).toContain('赔偿 ¥20');
  // 今日订单页：处置台在最上面
  put(g, 'setTabs', () => {});
  const B = { innerHTML: '', querySelector: () => null, querySelectorAll: () => [] };
  put(g, '__B', B);
  ev(g, `secDelivery(__B, '今日订单')`);
  expect(B.innerHTML.indexOf('id="dlvDesk"')).toBeLessThan(B.innerHTML.indexOf('kpiRow'));
  expect(B.innerHTML).toContain('现在要处理');
  // 骑手页：手头有单的骑手有催一下
  ev(g, `GAME.state.delivery.riders.forEach(r => { r.load = r.id === '${R.id}' ? 1 : 0; })`);
  ev(g, `secDelivery(__B, '骑手')`);
  expect(B.innerHTML).toContain('催一下 ¥3');
  expect(B.innerHTML.split('data-rider-urge').length - 1).toBe(1);
});

test('一键催 confirm 写清几单共花多少钱；取消不动、确认才扣', () => {
  mkOrder({ id: 'D-c1', state: 'delivering', riderId: R.id, elapsed: 50, etaMin: 40, t: 10 });
  mkOrder({ id: 'D-c2', state: 'delivering', riderId: R.id, elapsed: 48, etaMin: 40, t: 9 });
  mkOrder({ id: 'D-c3', state: 'cooking', elapsed: 45, etaMin: 40, cookMin: 18, t: 8 });
  const btn = { dataset: {}, _fn: null, addEventListener(n, f) { this._fn = f; } };
  const root = {
    querySelector: () => ({ textContent: '' }),
    querySelectorAll: sel => (sel === '[data-desk-urgeall]' ? [btn] : []),
  };
  const rerenders = { n: 0 };
  put(g, '__root', root); put(g, '__btn', btn); put(g, '__rerenders', rerenders);
  const confirms = [];
  put(g, '__confirms', confirms);
  ev(g, 'window.confirm = function (t) { __confirms.push(t); return false; };');
  ev(g, 'dlvDeskBind(__root, function () { __rerenders.n++; })');
  ev(g, '__btn._fn()');
  expect(confirms.length).toBe(1);
  expect(confirms[0]).toContain('超时单 3 单');
  expect(confirms[0]).toContain('催厨房 1 单不花钱');
  expect(confirms[0]).toContain('催骑手 2 单');
  expect(confirms[0]).toContain('共花 ¥6');
  expect(cash()).toBe(100000); // 取消了，一分没动
  expect(order('D-c1')._t).toBe(10);
  ev(g, 'window.confirm = function (t) { __confirms.push(t); return true; };');
  ev(g, '__btn._fn()');
  expect(cash()).toBe(100000 - 6);
  expect(order('D-c1')._t).toBe(7);
  expect(order('D-c3')._t).toBe(3);
  expect(rerenders.n).toBe(1);
  expect(ev(g, 'dlvDeskMsg')).toContain('已一键催 3 单');
});

test('存档往返：冷却与激励支出挂订单/台账随配送域整体克隆，不用改 save.js', () => {
  mkOrder({ id: 'D-save', state: 'delivering', riderId: R.id, elapsed: 50, etaMin: 40, t: 10 });
  ev(g, `delivUrgeOrder('D-save')`);
  const raw = ev(g, 'JSON.stringify(GAME.state.delivery)');
  const g2 = createGame();
  runInContext(SIM_SRC, g2, { filename: 'sim.js' });
  runInContext(DELIV_SRC, g2, { filename: 'delivery.js' });
  runInContext(CENTER_SRC, g2, { filename: 'delivery-center.js' });
  put(g2, '__raw', raw);
  ev(g2, 'GAME.state.delivery = JSON.parse(__raw); if (typeof delivRestore === "function") delivRestore();');
  const o = ev(g2, `GAME.state.delivery.orders.find(x => x.id === 'D-save')`);
  expect(o._t).toBe(7);
  expect(o._urgeSpend).toBe(3);
  expect(typeof o._urgeAtAbs).toBe('number');
  expect(ev(g2, `GAME.state.delivery.ledger.filter(l => l.id.indexOf('D-save-催') === 0).length`)).toBe(1);
  // 读档后冷却仍在，不能连催
  const r = ev(g2, `delivUrgeOrder('D-save')`);
  expect(r.ok).toBe(false); expect(r.reason).toBe('cooldown');
});
