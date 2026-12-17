/* twin v3.45 深查 A 组（v3.42 配送/路线/钱账 + v3.43
 * 协调梯队/市场研究/收银）回归：坏档自报好处零成本、
 * 台账上限挤出未结清、序号撞号、未来日/过期复活、天
 * 文数、假店/停业店认领、冷却绕过、双计封顶、拒绝零
 * 副作用、只看不落键不改原账、tick 幂等与快进一致、
 * 文案禁令与日期年月日。先红后绿，没问题面也测。 */
import { test, expect } from 'vitest';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createGame, ev, put } from './harness.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const load = (g, f) => runInContext(fs.readFileSync(path.join(SB, f), 'utf8'), g, { filename: f });
function J(g, code) { return JSON.parse(ev(g, `JSON.stringify(${code})`)); }
const cash = g => ev(g, 'GAME.state.money.cash');
const TODAY = 214;
function setDay(g, day) { ev(g, `GAME.state.time.day = ${day}; gDay = ${day};`); }
function stores(g, list) {
  put(g, 'stores345', list);
  ev(g, 'GAME.state.stores.list = stores345; GAME.state.money.cash = 500000;');
}
const openStore = (id, extra = {}) => ({ id, name: '行无疆·' + id + '店', city: '广州',
  zone: '天河', kind: '粤菜', status: '营业中', seats: 60, staff: 14,
  revenue: 9000, health: 80, rating: 4.0, ...extra });

/* ================= 配送 store-delivery-ops ================= */
function freshDelivery() {
  const g = createGame();
  load(g, 'store-delivery-ops.js');
  stores(g, [openStore(1), openStore(2), openStore(3, { status: '停业', revenue: 0 })]);
  // 已送到 10 单全超时：送得很慢，两动作都够格
  ev(g, `var NOW = ${TODAY} * 1440 + 630;
    GAME.state.delivery = { orders: [], riders: [], zones: [] };
    for (var i = 0; i < 10; i++) GAME.state.delivery.orders.push({
      id: 'D' + i, storeId: 1, type: 'delivery', state: 'signed', etaMin: 35,
      timeline: { placed: NOW - 55, signed: NOW }, cost: { compensation: 0 } });`);
  put(g, 'confirm', () => true);
  return g;
}
const dvRound = (id, storeId, startDay, kind = 'peak') => ({ id, kind, storeId,
  storeName: '行无疆·' + storeId + '店', day: startDay - 1, startDay,
  endDay: startDay + (kind === 'peak' ? 4 : 7),
  cost: kind === 'peak' ? 1560 : 4040, bonus: 0.005,
  avgMin: 55, onTimePct: 0, endedLogged: false });

test('delivery 只看不改原账：清洗只动副本，名单暂空不把真轮次抹掉', () => {
  const g = freshDelivery();
  put(g, 'saved345', { v: 1, seq: 1, lastTickDay: TODAY, junk: 'keep',
    rounds: [dvRound('dv342-1', 1, TODAY)], cooldowns: {},
    stats: { peak: 1, dedicated: 0, spent: 1560 }, log: [] });
  ev(g, 'delivery342Restore(saved345)');
  const rawBefore = J(g, 'GAME.state.cross.delivery342');
  expect(ev(g, 'delivery342Bonus(1)')).toBeGreaterThan(0);
  J(g, 'delivery342View(1)');
  expect(J(g, 'GAME.state.cross.delivery342')).toEqual(rawBefore);
  // 门店名单还没载入时只看一眼，真轮次不能被当假店抹掉
  ev(g, 'GAME.state.stores.list = [];');
  expect(ev(g, 'delivery342Bonus(1)')).toBe(0); // 名单上没店不给好处
  stores(g, [openStore(1), openStore(2)]);
  expect(ev(g, 'delivery342Bonus(1)')).toBeGreaterThan(0); // 轮次还在
});

test('delivery 冷却绕不过：冷却记录被抹掉，轮次本身仍挡着再办', () => {
  const g = freshDelivery();
  // 上一轮昨天刚办完（管到前天），冷却格子被坏档抹空
  put(g, 'saved345', { v: 1, seq: 1, lastTickDay: TODAY,
    rounds: [dvRound('dv342-1', 1, TODAY - 5)], cooldowns: {},
    stats: { peak: 1, dedicated: 0, spent: 1560 }, log: [] });
  ev(g, 'delivery342Restore(saved345)');
  const v = J(g, 'delivery342View(1)');
  expect(v.actions.peak.can).toBe(false);
  expect(v.actions.peak.why).toContain('缓一缓');
  const before = cash(g);
  expect(J(g, `delivery342Arrange(1, 'peak')`).ok).toBe(false);
  expect(cash(g)).toBe(before);
});

test('delivery 台账上限不挤真冷却：两百条假格子排前面也挡不住', () => {
  const g = freshDelivery();
  stores(g, [openStore('s1'), openStore(2)]);
  ev(g, 'GAME.state.delivery.orders.forEach(o => { o.storeId = \'s1\'; });');
  const cooldowns = {};
  for (let i = 0; i < 200; i++) cooldowns['junk' + i] = { peak: 0, dedicated: 0 };
  cooldowns['s1'] = { peak: TODAY + 5, dedicated: 0 };
  put(g, 'saved345', { v: 1, seq: 0, lastTickDay: TODAY, rounds: [],
    cooldowns, stats: { peak: 0, dedicated: 0, spent: 0 }, log: [] });
  ev(g, 'delivery342Restore(saved345)');
  expect(J(g, `delivery342View('s1')`).actions.peak.can).toBe(false);
});

test('delivery 快进一致：跳过七十天，办完那笔仍补记且只记一次', () => {
  const g = freshDelivery();
  put(g, 'saved345', { v: 1, seq: 1, lastTickDay: TODAY - 70,
    rounds: [dvRound('dv342-1', 1, TODAY - 70)], cooldowns: {},
    stats: { peak: 1, dedicated: 0, spent: 1560 }, log: [] });
  ev(g, 'delivery342Restore(saved345)');
  expect(J(g, 'delivery342Tick()').ended).toBe(1);
  expect(J(g, 'delivery342Tick()').ended).toBe(0); // 重复调不重复记
  const log = J(g, 'GAME.state.cross.delivery342.log');
  expect(log.length).toBe(1);
  expect(log[0].text).toContain('办完了');
});

test('delivery 天文数收回界内：营收与已赔付不摆天文数字', () => {
  const g = freshDelivery();
  ev(g, `GAME.state.stores.list[0].revenue = 1e15;
    for (var i = 0; i < 200; i++) GAME.state.delivery.orders.push({
      id: 'X' + i, storeId: 1, type: 'delivery', state: 'signed', etaMin: 35,
      timeline: { placed: ${TODAY} * 1440, signed: ${TODAY} * 1440 + 55 },
      cost: { compensation: 10000 } });`);
  const v = J(g, 'delivery342View(1)');
  expect(v.revenue).toBeLessThanOrEqual(100000000);
  expect(v.paidComp).toBeLessThanOrEqual(1000000);
  expect(Number.isFinite(v.expectedComp)).toBe(true);
});

/* ================= 路线 pop-route-ops ================= */
function freshRoute() {
  const g = createGame();
  load(g, 'pop-route-ops.js');
  stores(g, [openStore(1), openStore(2), openStore(3, { status: '已关店', revenue: 0 })]);
  put(g, 'confirm', () => true);
  return g;
}
const prProg = (cost, startDay = TODAY) => ({ route: 'metro', startDay,
  untilDay: startDay + 6, cost, fit: 0.8, expiredNotified: 0 });

test('poproute 没花钱的假轮次不占名额不挡真办', () => {
  const g = freshRoute();
  put(g, 'saved345', { v: 1, seq: 1, engagedDay: TODAY,
    programs: { 1: prProg(0) }, stats: { launches: 1, costTotal: 0 }, log: [] });
  ev(g, 'popRoute342Restore(saved345)');
  expect(ev(g, 'popRoute342TrafficClaim(1)')).toBe(0); // 没花钱不白招客
  const q = J(g, 'popRoute342Quote(1)');
  expect(q.running).toBe(false);
  expect(q.can).toBe(true); // 假轮次不挡老板真办
  expect(J(g, 'popRoute342View()').runningCount).toBe(0);
});

test('poproute 台账上限不挤真轮次：四百条假格子排前面也挤不掉', () => {
  const g = freshRoute();
  stores(g, [openStore('s1'), openStore(2)]);
  const programs = {};
  for (let i = 0; i < 400; i++) programs['junk' + i] = prProg(440);
  programs['s1'] = prProg(440);
  put(g, 'saved345', { v: 1, seq: 1, engagedDay: TODAY, programs,
    stats: { launches: 1, costTotal: 440 }, log: [] });
  ev(g, 'popRoute342Restore(saved345)');
  expect(ev(g, `popRoute342TrafficClaim('s1')`)).toBeGreaterThan(0);
  expect(J(g, `popRoute342Quote('s1')`).running).toBe(true);
});

test('poproute 只看不改原账、名单暂空不抹轮次、序号不倒退', () => {
  const g = freshRoute();
  put(g, 'saved345', { v: 1, seq: 0, engagedDay: TODAY, junk: 'keep',
    programs: { 1: prProg(440) }, stats: { launches: 5, costTotal: 2200 }, log: [] });
  const restored = J(g, 'popRoute342Restore(saved345)');
  expect(restored.seq).toBeGreaterThanOrEqual(5); // 序号跟着办过次数走、不撞旧号
  const rawBefore = J(g, 'GAME.state.cross.poproute342');
  J(g, 'popRoute342View()');
  expect(ev(g, 'popRoute342TrafficClaim(1)')).toBeGreaterThan(0);
  expect(J(g, 'GAME.state.cross.poproute342')).toEqual(rawBefore);
  ev(g, 'GAME.state.stores.list = [];');
  expect(ev(g, 'popRoute342TrafficClaim(1)')).toBe(0);
  stores(g, [openStore(1), openStore(2)]);
  expect(ev(g, 'popRoute342TrafficClaim(1)')).toBeGreaterThan(0);
});

/* ================= 钱账 fin-ledger-ops ================= */
function freshFin() {
  const g = createGame();
  load(g, 'fin-ledger-ops.js');
  ev(g, 'GAME.state.money.cash = 2000000; GAME.state.money.loan = 0;');
  put(g, 'confirm', () => true);
  return g;
}

test('finledger 天文数收回界内：现金存款欠款不摆无穷大', () => {
  const g = freshFin();
  ev(g, `GAME.state.money.cash = 1e15; GAME.state.money.loan = 1e15;
    GAME.state.bank = { deposits: [{ status: 'active', principal: 1e15 }],
      bankLoans: [{ status: 'active', balance: 1e15, dueDay: 514 }],
      deep: { bonds: [{ status: 'active', balance: 1e15, principal: 1e15,
        couponRate: 0.04, nextCouponDay: 414, dueDay: 1214 }] } };`);
  const v = J(g, 'finLedger342View()');
  for (const r of [...v.assetRows, ...v.liabRows]) {
    if (r.amount != null) expect(Math.abs(r.amount)).toBeLessThanOrEqual(4e12);
  }
  expect(Number.isFinite(v.net)).toBe(true);
  expect(Math.abs(v.net)).toBeLessThanOrEqual(1e13);
  expect(ev(g, 'finLedger342CardHTML()')).not.toContain('Infinity');
});

test('finledger 没对过账差额恒零：既有截已超合并线也不倒扣', () => {
  const g = freshFin();
  put(g, 'orgLoopSpeedFactor', () => 1.2);
  expect(ev(g, 'finLedger342Delta()')).toBe(0);
  expect(ev(g, `finLedger342SpeedClaim('ops')`)).toBe(0);
  expect(ev(g, `finLedger342SpeedFactor('ops')`)).toBe(1.05); // 合并封顶照旧
});

test('finledger 到期已过的债券与贷款摆明：不只提醒临近到期', () => {
  const g = freshFin();
  ev(g, `GAME.state.money.loan = 800000;
    GAME.state.bank = { deposits: [],
      bankLoans: [{ status: 'active', balance: 300000, dueDay: ${TODAY - 3} }],
      deep: { bonds: [{ status: 'active', balance: 500000, principal: 500000,
        couponRate: 0.04, nextCouponDay: 414, dueDay: ${TODAY - 5} }] } };`);
  const alerts = J(g, 'finLedger342View()').alerts.map(a => a.text).join(' ');
  expect(alerts).toContain('到期');
  expect(alerts).toMatch(/已经过了|已到期|逾期/);
});

/* ================= 协调梯队 org-people-ops ================= */
function freshOrg() {
  const g = createGame();
  load(g, 'org-people-ops.js');
  const centers = ['president', 'fin', 'hr', 'ops', 'scm', 'mkt', 'it', 'invest', 'law', 'aud'];
  const execs = centers.map(id => ({ centerId: id, name: id + '负责人',
    vacant: false, style: id === 'fin' ? 'conservative' : id === 'ops' ? 'aggressive' : 'steady' }));
  put(g, 'orgExecList', () => execs);
  const emp = [];
  for (let i = 0; i < 6; i++) emp.push({ name: '储备' + i, dept: 'ops', slot: '运营督导', level: '主管', status: '在职' });
  for (let i = 0; i < 20; i++) emp.push({ name: '骨干' + i, dept: 'fin', slot: '经理', level: '经理', status: '在职' });
  put(g, 'EMP', emp);
  ev(g, 'GAME.state.money.cash = 500000;');
  put(g, 'confirm', () => true);
  return g;
}

test('orgpeople 坏档自报协调与培养零成本不白给好处', () => {
  const g = freshOrg();
  put(g, 'saved345', { v: 1, lastCoordDay: null, lastTrainDay: null,
    coord: { pairA: 'fin', pairB: 'ops', day: TODAY, untilDay: TODAY + 29, notified: 0 },
    train: { day: TODAY, untilDay: TODAY + 59, reserve: 6, core: 20, notified: 0 },
    stats: { coords: 0, trains: 0, spentTotal: 0 }, log: [] });
  ev(g, 'orgPeopleRestore(saved345)');
  expect(ev(g, 'orgPeopleDelta()')).toBe(0);
  const v = J(g, 'orgPeopleView()');
  expect(v.coord).toBeNull();
  expect(v.train).toBeNull();
});

test('orgpeople 未来日子不复活：排到下个月的协调培养眼下不算数', () => {
  const g = freshOrg();
  put(g, 'saved345', { v: 1, lastCoordDay: TODAY + 30, lastTrainDay: TODAY + 30,
    coord: { pairA: 'fin', pairB: 'ops', day: TODAY + 30, untilDay: TODAY + 59,
      cost: 10000, notified: 0 },
    train: { day: TODAY + 30, untilDay: TODAY + 89, reserve: 6, core: 20,
      cost: 20000, notified: 0 },
    stats: { coords: 1, trains: 1, spentTotal: 30000 }, log: [] });
  ev(g, 'orgPeopleRestore(saved345)');
  expect(ev(g, 'orgPeopleDelta()')).toBe(0);
});

test('orgpeople 冷却绕不过：上次日子被抹掉，管着的默契仍挡重复召集', () => {
  const g = freshOrg();
  put(g, 'saved345', { v: 1, lastCoordDay: null, lastTrainDay: null,
    coord: { pairA: 'fin', pairB: 'ops', day: TODAY - 5, untilDay: TODAY + 24,
      cost: 10000, notified: 0 }, train: null,
    stats: { coords: 1, trains: 0, spentTotal: 10000 }, log: [] });
  ev(g, 'orgPeopleRestore(saved345)');
  expect(ev(g, 'orgPeopleDelta()')).toBeGreaterThan(0);
  const before = cash(g);
  const r = J(g, 'orgPeopleCoordinate({})');
  expect(r.ok).toBe(false);
  expect(cash(g)).toBe(before);
});

test('orgpeople 真办过的旧记录不误伤：有日子有统计的默契照常管用', () => {
  const g = freshOrg();
  // v3.43 真办记录没记花费格，但日子、次数、花销统计都在
  put(g, 'saved345', { v: 1, lastCoordDay: TODAY - 5, lastTrainDay: TODAY - 5,
    coord: { pairA: 'fin', pairB: 'ops', day: TODAY - 5, untilDay: TODAY + 24, notified: 0 },
    train: { day: TODAY - 5, untilDay: TODAY + 54, reserve: 6, core: 20, notified: 0 },
    stats: { coords: 1, trains: 1, spentTotal: 30000 }, log: [] });
  ev(g, 'orgPeopleRestore(saved345)');
  expect(ev(g, 'orgPeopleDelta()')).toBeCloseTo(0.008, 4);
});

test('orgpeople 没办过差额恒零：既有截已超合并线也不倒扣', () => {
  const g = freshOrg();
  put(g, 'finLedger342SpeedFactor', () => 1.2);
  expect(ev(g, 'orgPeopleDelta()')).toBe(0);
  expect(ev(g, `orgPeopleSpeedClaim('ops')`)).toBe(0);
  expect(ev(g, `orgPeopleSpeedFactor('ops')`)).toBe(1.05);
});

/* ================= 市场研究 mkt-expect-ops ================= */
function freshMkt() {
  const g = createGame();
  load(g, 'mkt-expect-ops.js');
  stores(g, [openStore(1), openStore(2), openStore(3, { status: '已关店', revenue: 0 })]);
  put(g, 'mktLedgerView', () => ({ campaigns: [
    { status: '复盘', type: '促销', channel: 'offline', reviewedDay: 208,
      attribution: { incremental: 30000, totalCost: 20000, newCustomers: 300 } }] }));
  put(g, 'rivalSent338View', () => ({ active: [], drag: 0,
    sentiment: { heat: 10, heatLabel: '平稳', trend: '平稳', score: 4.2 } }));
  put(g, 'popOpsView', () => ({ stores: [
    { office: 0.5, family: 0.3, youth: 0.4, priceSens: 0.4, takeout: 0.3,
      night: 0.2, avgSpend: 45, topKinds: ['粤菜'] }] }));
  put(g, 'mktLedgerWinnerOf', () => ({ id: 'mkl3' }));
  put(g, 'confirm', () => true);
  return g;
}
const meResearch = (commissionedDay) => ({ v: 1, seq: 1, engagedDay: commissionedDay,
  research: { id: 'me343-1', commissionedDay, startDay: commissionedDay + 1,
    untilDay: commissionedDay + 30, cost: 15000, sourcesPresent: 3,
    verdicts: { trend: 'x', rival: 'y', guests: 'z' }, expiredNotified: 0 },
  stats: { commissions: 1, spent: 15000 }, log: [] });

test('mktexpect tick 传未来日子不提前到期，跳天补记只记一次', () => {
  const g = freshMkt();
  put(g, 'saved345', meResearch(TODAY - 1)); // 今天起管用
  ev(g, 'mktExpect343Restore(saved345)');
  expect(J(g, `mktExpect343Tick(${TODAY + 999})`).researchExpired).toBe(0);
  expect(ev(g, 'mktExpect343TrafficClaim(1)')).toBeGreaterThan(0); // 还在管期
  setDay(g, TODAY + 40); // 快进过到期日
  expect(J(g, 'mktExpect343Tick()').researchExpired).toBe(1);
  expect(J(g, 'mktExpect343Tick()').researchExpired).toBe(0);
});

test('mktexpect 未来委托不复活：排到下个月的研究眼下不占管期', () => {
  const g = freshMkt();
  put(g, 'saved345', meResearch(TODAY + 30));
  ev(g, 'mktExpect343Restore(saved345)');
  expect(J(g, 'mktExpect343View()').research).toBeNull();
  expect(J(g, 'mktExpect343Quote()').can).toBe(true);
});

test('mktexpect 假店与筹备店不认领：只有名单上营业的店招客', () => {
  const g = freshMkt();
  put(g, 'saved345', meResearch(TODAY - 1));
  ev(g, 'mktExpect343Restore(saved345)');
  expect(ev(g, 'mktExpect343TrafficClaim(1)')).toBeGreaterThan(0);
  put(g, 'fake345', { id: 999, name: '假店', status: '营业中' });
  expect(ev(g, 'mktExpect343TrafficClaim(fake345)')).toBe(0);
  ev(g, `GAME.state.stores.list[0].status = '筹备中';`);
  expect(ev(g, 'mktExpect343TrafficClaim(1)')).toBe(0);
});

test('mktexpect 天文数收回界内：三题与看法不摆无穷大、合并有封顶', () => {
  const g = freshMkt();
  put(g, 'mktLedgerView', () => ({ campaigns: [
    { status: '复盘', type: '促销', channel: 'offline', reviewedDay: 208,
      attribution: { incremental: 1e15, totalCost: 1, newCustomers: 1e15 } }] }));
  put(g, 'rivalSent338View', () => ({ active: [{ rivalName: '对手', tacticName: '打折' }],
    drag: 1e9, sentiment: { heat: 1e9, heatLabel: '热', trend: '涨', score: 1e9 } }));
  put(g, 'popOpsView', () => ({ stores: [
    { office: 1e9, family: 0.3, youth: 0.4, priceSens: 0.4, takeout: 0.3,
      night: 0.2, avgSpend: 1e15, topKinds: ['粤菜'] }] }));
  const v = J(g, 'mktExpect343View()');
  const allText = JSON.stringify(v);
  expect(allText).not.toContain('Infinity');
  expect(Math.abs(v.market.incremental)).toBeLessThanOrEqual(1e10);
  expect(v.topics[1].facts.drag).toBeLessThanOrEqual(1);
  expect(v.topics[2].facts.avgSpend).toBeLessThanOrEqual(100000);
  expect(ev(g, 'mktExpect343MergeBonus(1e9, 1)')).toBeLessThanOrEqual(1.01);
});

test('mktexpect 序号不撞号：轮次号坏了序号跟着抬起来', () => {
  const g = freshMkt();
  const saved = meResearch(TODAY - 1);
  saved.seq = 0;
  saved.research.id = 'bad-id';
  put(g, 'saved345', saved);
  const restored = J(g, 'mktExpect343Restore(saved345)');
  expect(restored.research.id).toMatch(/^me343-\d+$/);
  expect(restored.seq).toBeGreaterThanOrEqual(
    Number(restored.research.id.split('-')[1]));
});

test('mktexpect 没营业门店不收研究钱：拒绝零副作用', () => {
  const g = freshMkt();
  ev(g, `GAME.state.stores.list.forEach(s => { s.status = '已关店'; });`);
  const before = cash(g);
  expect(J(g, 'mktExpect343Quote()').can).toBe(false);
  expect(J(g, 'mktExpect343Commission({})').ok).toBe(false);
  expect(cash(g)).toBe(before);
  expect(ev(g, 'GAME.state.cross.mktexpect343')).toBeUndefined();
});

/* ================= 收银 store-checkout-ops ================= */
function freshCheckout() {
  const g = createGame();
  load(g, 'store-checkout-ops.js');
  stores(g, [openStore(1), openStore(2), openStore(3, { status: '停业', revenue: 0 })]);
  put(g, 'storeOrderView', () => ({ orders: 300, dinePct: 60, pickupPct: 15,
    deliveryPct: 25, dineOrders: 180, pickupOrders: 45, deliveryOrders: 75,
    queuePeak: 64, waitMin: 18, abandon: 12, staff: 14 }));
  ev(g, 'GAME.state.member = { stored: { balance: 260000 } }; GAME.state.delivery = { orders: [] };');
  put(g, 'confirm', () => true);
  return g;
}
const scoRound = (id, storeId, startDay, kind = 'cashier') => ({ id, kind, storeId,
  storeName: '行无疆·' + storeId + '店', day: startDay - 1, startDay,
  endDay: startDay + (kind === 'cashier' ? 4 : 14),
  cost: kind === 'cashier' ? 1200 : 7300, bonus: 0.005,
  waitMin: 9, queue: 20, refundPct: 3, endedLogged: false });

test('checkout 只看不改原账、名单暂空不抹轮次、冷却抹不掉', () => {
  const g = freshCheckout();
  put(g, 'saved345', { v: 1, seq: 1, lastTickDay: TODAY, junk: 'keep',
    rounds: [scoRound('sco343-1', 1, TODAY)], cooldowns: {},
    stats: { cashier: 1, self: 0, spent: 1200 }, log: [] });
  ev(g, 'storeCheckout343Restore(saved345)');
  const rawBefore = J(g, 'GAME.state.cross.storecheckout343');
  expect(ev(g, 'storeCheckout343Bonus(1)')).toBeGreaterThan(0);
  J(g, 'storeCheckout343View(1)');
  expect(J(g, 'GAME.state.cross.storecheckout343')).toEqual(rawBefore);
  ev(g, 'GAME.state.stores.list = [];');
  expect(ev(g, 'storeCheckout343Bonus(1)')).toBe(0);
  stores(g, [openStore(1), openStore(2)]);
  expect(ev(g, 'storeCheckout343Bonus(1)')).toBeGreaterThan(0);
  // 上一轮昨天办完、冷却格子抹空：仍不能马上再办
  put(g, 'saved345', { v: 1, seq: 1, lastTickDay: TODAY,
    rounds: [scoRound('sco343-1', 1, TODAY - 5)], cooldowns: {},
    stats: { cashier: 1, self: 0, spent: 1200 }, log: [] });
  ev(g, 'storeCheckout343Restore(saved345)');
  expect(J(g, `storeCheckout343View('s1')`).actions.cashier.can).toBe(false);
});

test('checkout 台账上限不挤真冷却、快进补记只记一次', () => {
  const g = freshCheckout();
  stores(g, [openStore('s1'), openStore(2)]);
  const cooldowns = {};
  for (let i = 0; i < 200; i++) cooldowns['junk' + i] = { cashier: 0, self: 0 };
  cooldowns['s1'] = { cashier: TODAY + 5, self: 0 };
  put(g, 'saved345', { v: 1, seq: 0, lastTickDay: TODAY, rounds: [],
    cooldowns, stats: { cashier: 0, self: 0, spent: 0 }, log: [] });
  ev(g, 'storeCheckout343Restore(saved345)');
  expect(J(g, `storeCheckout343View('s1')`).actions.cashier.can).toBe(false);
  stores(g, [openStore(1), openStore(2)]);
  put(g, 'saved345', { v: 1, seq: 1, lastTickDay: TODAY - 70,
    rounds: [scoRound('sco343-1', 1, TODAY - 70)], cooldowns: {},
    stats: { cashier: 1, self: 0, spent: 1200 }, log: [] });
  ev(g, 'storeCheckout343Restore(saved345)');
  expect(J(g, 'storeCheckout343Tick()').ended).toBe(1);
  expect(J(g, 'storeCheckout343Tick()').ended).toBe(0);
});

test('checkout 天文数与碎单量：客单退单金额有限、单量至少一单', () => {
  const g = freshCheckout();
  put(g, 'storeOrderView', () => ({ orders: 0.4, dinePct: 60, pickupPct: 15,
    deliveryPct: 25, dineOrders: 0, pickupOrders: 0, deliveryOrders: 0,
    queuePeak: 64, waitMin: 18, abandon: 0, staff: 14 }));
  ev(g, 'GAME.state.stores.list[0].revenue = 1e15;');
  const v = J(g, 'storeCheckout343View(1)');
  expect(v.orders).toBeGreaterThanOrEqual(1);
  expect(Number.isFinite(v.ticket)).toBe(true);
  expect(v.revenue).toBeLessThanOrEqual(100000000);
  expect(Number.isFinite(v.refundAmount)).toBe(true);
  expect(v.refundAmount).toBeLessThanOrEqual(100000000);
});

/* ================= 没问题面：封顶双计 / tick 幂等 / 文案 ================= */
test('六摊封顶不双计：既有截吃满时新截一分不多带', () => {
  const g = freshDelivery();
  load(g, 'store-checkout-ops.js');
  load(g, 'pop-route-ops.js');
  put(g, 'storeOrderView', () => ({ orders: 300, dinePct: 60, pickupPct: 15,
    deliveryPct: 25, dineOrders: 180, pickupOrders: 45, deliveryOrders: 75,
    queuePeak: 64, waitMin: 18, abandon: 12, staff: 14 }));
  ev(g, 'GAME.state.member = { stored: { balance: 260000 } };');
  put(g, 'saved345', { v: 1, seq: 1, lastTickDay: TODAY,
    rounds: [dvRound('dv342-1', 1, TODAY)], cooldowns: {},
    stats: { peak: 1, dedicated: 0, spent: 1560 }, log: [] });
  ev(g, 'delivery342Restore(saved345)');
  put(g, 'saved345', { v: 1, seq: 1, lastTickDay: TODAY,
    rounds: [scoRound('sco343-1', 1, TODAY)], cooldowns: {},
    stats: { cashier: 1, self: 0, spent: 1200 }, log: [] });
  ev(g, 'storeCheckout343Restore(saved345)');
  // 打包台等既有截已合起来多 2%：配送与收银都不再多带
  put(g, 'storeOrderTrafficFactor', () => 1.02);
  expect(ev(g, 'delivery342TrafficFactor(1)')).toBe(1);
  expect(ev(g, 'storeCheckout343TrafficFactor(1)')).toBe(1);
  // 路线：既有出口已顶到总封顶，路口招呼不再叠
  put(g, 'popFlowCombinedTrafficFactor', () => 1.06);
  put(g, 'popNearTrafficClaim', () => 0.008);
  put(g, 'saved345', { v: 1, seq: 1, engagedDay: TODAY,
    programs: { 1: prProg(440) }, stats: { launches: 1, costTotal: 440 }, log: [] });
  ev(g, 'popRoute342Restore(saved345)');
  expect(ev(g, 'popRoute342TrafficFactor(1)')).toBe(1.06);
});

test('tick 幂等与未来日钳制：钱账/组织/路线传未来日子不提前到期', () => {
  const gf = freshFin();
  put(gf, 'saved345', { v: 1, lastDay: TODAY,
    round: { startDay: TODAY, untilDay: TODAY + 59, cost: 12000,
      alertCount: 0, conclusion: 'clean', notified: 0 },
    stats: { rounds: 1, spentTotal: 12000 }, log: [] });
  ev(gf, 'finLedger342Restore(saved345)');
  expect(J(gf, `finLedger342Tick(${TODAY + 999})`).ended).toBe(0);
  expect(ev(gf, 'finLedger342Delta()')).toBeGreaterThan(0);
  const go = freshOrg();
  put(go, 'saved345', { v: 1, lastCoordDay: TODAY, lastTrainDay: null,
    coord: { pairA: 'fin', pairB: 'ops', day: TODAY, untilDay: TODAY + 29,
      cost: 10000, notified: 0 }, train: null,
    stats: { coords: 1, trains: 0, spentTotal: 10000 }, log: [] });
  ev(go, 'orgPeopleRestore(saved345)');
  expect(J(go, `orgPeopleTick(${TODAY + 999})`).ended).toBe(0);
  expect(ev(go, 'orgPeopleDelta()')).toBeGreaterThan(0);
  const gr = freshRoute();
  put(gr, 'saved345', { v: 1, seq: 1, engagedDay: TODAY,
    programs: { 1: prProg(440) }, stats: { launches: 1, costTotal: 440 }, log: [] });
  ev(gr, 'popRoute342Restore(saved345)');
  expect(J(gr, `popRoute342Tick(${TODAY + 999})`).programsExpired).toBe(0);
  expect(ev(gr, 'popRoute342TrafficClaim(1)')).toBeGreaterThan(0);
});

test('六张卡文案只写游戏世界：无架构词、日期年月日、按钮够大', () => {
  const banned = ['模型', '引擎', '状态机', 'LLM', '口径', '工作台皮肤',
    '单一出口', '差额认领', '懒种子', '残差', '指纹', '封顶', '双计', '落键'];
  const cards = [];
  const gd = freshDelivery();
  cards.push(ev(gd, 'delivery342CardHTML()'));
  const gr = freshRoute();
  cards.push(ev(gr, 'popRoute342CardHTML()'));
  const gf = freshFin();
  cards.push(ev(gf, 'finLedger342CardHTML()'));
  const go = freshOrg();
  cards.push(ev(go, 'orgPeopleCardHTML()'));
  const gm = freshMkt();
  cards.push(ev(gm, 'mktExpect343CardHTML()'));
  const gc = freshCheckout();
  cards.push(ev(gc, 'storeCheckout343CardHTML()'));
  for (const html of cards) {
    for (const bad of banned) expect(html).not.toContain(bad);
    expect(html).not.toMatch(/第\s*\d+\s*天/);
    expect(html).toMatch(/\d{4}年\d{1,2}月\d{1,2}日/);
    expect(html).toContain('min-height:44px');
    expect(html).not.toContain('Infinity');
    expect(html).not.toContain('NaN');
  }
});

test('拒绝零副作用：假店/关店/现金不够都不动钱不落键', () => {
  const gd = freshDelivery();
  const beforeD = cash(gd);
  expect(J(gd, `delivery342Arrange(999, 'peak')`).ok).toBe(false);
  expect(J(gd, `delivery342Arrange(3, 'peak')`).ok).toBe(false);
  expect(cash(gd)).toBe(beforeD);
  expect(ev(gd, 'GAME.state.cross.delivery342')).toBeUndefined();
  const gr = freshRoute();
  ev(gr, 'GAME.state.money.cash = 10;');
  expect(J(gr, 'popRoute342Do(1, {})').ok).toBe(false);
  expect(cash(gr)).toBe(10);
  expect(ev(gr, 'GAME.state.cross.poproute342')).toBeUndefined();
  const gc = freshCheckout();
  const beforeC = cash(gc);
  expect(J(gc, `storeCheckout343Arrange(999, 'cashier')`).ok).toBe(false);
  expect(J(gc, `storeCheckout343Arrange(3, 'cashier')`).ok).toBe(false);
  expect(cash(gc)).toBe(beforeC);
  expect(ev(gc, 'GAME.state.cross.storecheckout343')).toBeUndefined();
});
