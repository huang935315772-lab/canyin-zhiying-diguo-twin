/* twin v3.17 深查 A 组回归：v3.14–v3.16 新系统的刷钱/绕过/快进一致。
 * 每条先红后绿：索赔已冲账再补送双得、旧车次签收刷健康、巡店同日
 * 重复罚款、年报截止日自滚永不过期、续租窗口被谈妥绕过、谈崩免
 * 退租罚金、逾期租金快进与逐日不一致、免租叠加、运维懒结算吞账、
 * 排班改档未结工时钱丢失与回档心气误算。 */
import { test, expect } from 'vitest';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createGame, ev } from './harness.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const load = (g, f) => runInContext(fs.readFileSync(path.join(SB, f), 'utf8'), g, { filename: f });
const J = (g, code) => JSON.parse(ev(g, `JSON.stringify(${code})`));
const cash = g => ev(g, 'GAME.state.money.cash');

/* ---------- 配送调度（v3.14） ---------- */
function dlvGame() {
  const g = createGame();
  load(g, 'geobase.js'); load(g, 'delivery.js'); load(g, 'kitchen/kitchen.js'); load(g, 'delivery-center.js');
  ev(g, `GAME.mut.money.borrowOp385(3000000); seedTalent();
    GAME.state.stores.list.length = 0;
    for (let i = 1; i <= 3; i++) GAME.state.stores.list.push({ id: i, name: '行无疆·广州' + i + '店', city: '广州', health: 80, rating: 4.3, revenue: 5000, lat: 22.94 + i * 0.01, lng: 113.36 + i * 0.01 });
    kitchenState().kitchens.push({ id: 'kT', name: '行无疆中央厨房·广州番禺厂', city: '广州', parkId: 'panyu',
      rentMonthly: 112000, area: 4000, capacityPerDay: 9000, shifts: 1, radiusKm: 150,
      lat: 22.940, lng: 113.360, state: '投产', projectId: null, approvalId: null, approvalStatus: '已批准',
      proposeDay: 214, buildStartDay: 214, buildEndDay: 214, buildDaysDone: 55, buildDays: 55,
      buildBudget: 2200000, buildPaid: 2200000, openDay: 214, lastRentDay: 214, fleetMode: null, franchiseReservePct: 0 });`);
  return g;
}

test('配送：索赔已冲账进钱后不能再增派补送双得，拒绝零副作用', () => {
  const g = dlvGame();
  J(g, 'dlvStoreDispatchConfirm()');
  const v = J(g, 'dlvStoreDispatchView()');
  const trip = v.trips[0], stop = trip.stops[0];
  const sign = J(g, `dlvStoreDispatchSign('${trip.id}', ${stop.storeId}, { shortQty: 10, tempC: 4 })`);
  expect(sign.ok).toBe(true);
  expect(sign.claimId).toBeTruthy();
  const claim = J(g, `dlvStoreDispatchClaim('${sign.claimId}')`);
  expect(claim.ok).toBe(true);
  expect(claim.cashIn).toBeGreaterThan(0); // 第三方承运赔回现金
  const cash0 = cash(g);
  const extra = J(g, `dlvStoreDispatchExtra(${stop.storeId}, {})`);
  expect(extra.ok).toBe(false); // 钱已赔回，货不能再白补一份
  expect(cash(g)).toBe(cash0);
});

test('配送：攒多天旧车次同一天签收，健康封顶按签收当天算不逐日刷', () => {
  const g = dlvGame();
  // 造 4 趟不同日子的待签收车次（同一家店），今天一并签
  ev(g, `(function(){ var sd = { seq: 0, claims: [], causal: { day: 0, byStore: {} }, trips: [] };
    for (var i = 0; i < 4; i++) sd.trips.push({ id: 'SD-OLD-' + i, day: gDay - 4 + i, kitchenId: 'kT',
      kitchenName: '中央厨房', routeNo: 1, departMin: 360, dueMin: 540, mode: '第三方',
      vehicle: '冷链车', driver: '', dispatcher: '', tempC: 4, demand: 100, routeKm: 10, freight: 0,
      stops: [{ storeId: 1, storeName: '行无疆·广州1店', demand: 100, distKm: 10, arriveMin: 500,
        lateMin: 0, stockoutPortions: 0, wastePortions: 0, status: '待签收' }] });
    GAME.state.delivery = GAME.state.delivery || {}; GAME.state.delivery.storeDispatch = sd; })()`);
  const h0 = ev(g, 'GAME.state.stores.list[0].health');
  for (let i = 0; i < 4; i++) {
    const r = J(g, `dlvStoreDispatchSign('SD-OLD-${i}', 1, { tempC: 4 })`);
    expect(r.ok).toBe(true);
  }
  expect(ev(g, 'GAME.state.stores.list[0].health') - h0).toBeLessThanOrEqual(2);
});

test('配送：还没发车的未来车次不能提前签收', () => {
  const g = dlvGame();
  ev(g, `GAME.state.delivery = GAME.state.delivery || {}; GAME.state.delivery.storeDispatch = { seq: 0, claims: [], causal: { day: 0, byStore: {} },
    trips: [{ id: 'SD-FUT', day: gDay + 3, kitchenId: 'kT', kitchenName: '中央厨房', routeNo: 1,
      departMin: 360, dueMin: 540, mode: '第三方', vehicle: '冷链车', driver: '', dispatcher: '',
      tempC: 4, demand: 100, routeKm: 10, freight: 0,
      stops: [{ storeId: 1, storeName: '行无疆·广州1店', demand: 100, distKm: 10, arriveMin: 500,
        lateMin: 0, stockoutPortions: 0, wastePortions: 0, status: '待签收' }] }] };`);
  const r = J(g, `dlvStoreDispatchSign('SD-FUT', 1, { tempC: 4 })`);
  expect(r.ok).toBe(false);
});

/* ---------- 加盟（v3.14） ---------- */
function frGame() {
  const g = createGame();
  load(g, 'franchise/franchise.js');
  ev(g, `__covered = ['广州'];
    GAME.sel.kitchenCoverage = function (x) {
      var city = (typeof x === 'string') ? x : (x && x.city) || null;
      if (!city && typeof x === 'number') { var s = GAME.sel.storeById(x); city = s && s.city; }
      return (city && __covered.indexOf(city) >= 0) ? { id: 'K-GZ', city: city } : null; };
    GAME.sel.brandRep = function () { return 70; };
    GAME.sel.creditTaxGrade = function () { return 'B'; };
    GAME.sel.creditTier = function () { return 0; };
    GAME_CASH = 8000000;`);
  return g;
}
function frOpened(g) {
  const open = ev(g, 'GAME.mut.franchise.openFranchise({})');
  ev(g, `(function(){ var a = APPR.find(function(x){ return x.id === ${open.approvalId}; }); if (a) a.status = '已批准'; })()`);
  ev(g, 'GAME.mut.time.advanceDays(1)');
  ev(g, `GAME.mut.franchise.openQuota('广州', 3)`);
  for (let i = 0; i < 15; i++) ev(g, 'GAME.mut.time.advanceDays(1)');
  const candId = ev(g, 'franchiseState().candidates[0].id');
  ev(g, `(function(){ var c = franchiseState().candidates.find(x => x.id === '${candId}');
    c.funds = 3000000; c.exp = 80; c.discipline = 80; c.siteScore = 90; })()`);
  const pid = ev(g, `GAME.mut.franchise.signContract('${candId}')`).partner.id;
  ev(g, `GAME.mut.franchise.approveSite('${pid}', 85)`);
  ev(g, `GAME.mut.franchise.acceptFitout('${pid}', true)`);
  ev(g, `GAME.mut.franchise.completeTraining('${pid}', true)`);
  const os = ev(g, `GAME.mut.franchise.openStore('${pid}')`);
  expect(os.ok).toBe(true);
  return { pid, sid: os.store.id };
}

test('加盟：同一天重复巡店不重复罚款、不刷巡检均分', () => {
  const g = frGame();
  const { sid } = frOpened(g);
  const cash0 = cash(g);
  const r1 = ev(g, `GAME.mut.franchise.inspect('${sid}', { score: 55 })`);
  expect(r1.fine).toBeGreaterThan(0);
  const cash1 = cash(g);
  expect(cash1).toBe(cash0 + r1.fine);
  const avg1 = ev(g, `franchiseState().stores.find(x => x.id === '${sid}').inspectAvg`);
  const r2 = ev(g, `GAME.mut.franchise.inspect('${sid}', { score: 55 })`);
  expect(r2.fine).toBe(0);
  expect(cash(g)).toBe(cash1);
  const r3 = ev(g, `GAME.mut.franchise.inspect('${sid}', { score: 100 })`);
  expect(ev(g, `franchiseState().stores.find(x => x.id === '${sid}').inspectAvg`)).toBe(avg1);
  expect(r3.warnLevel).toBe(r1.warnLevel);
}, 30000);

/* ---------- 法务年报（v3.15） ---------- */
test('法务：没办过的年报临近 6 月 30 日截止不自滚到明年，逾期照常走', () => {
  const g = createGame();
  load(g, 'legal-center.js');
  ev(g, `GAME.state.stores.list = [{ id: 1, name: '行无疆·广州1店', city: '广州', health: 90, rating: 4.4, status: '营业中', cert: '齐全' }];
    GAME.state.money.cash = 500000;`);
  // 落台账，年报到期日对齐 2027-06-30；把日子推到截止前 10 天
  ev(g, 'lawState(true); legalCenterTick();');
  const biz = () => J(g, `legalCenterView().licenses.find(l => l.type === 'biz')`);
  const expiry = biz().expiryDay;
  ev(g, `gDay = ${expiry - 10}; GAME.state.time.day = gDay;`);
  expect(biz().expiryDay).toBe(expiry); // 不能因为临近截止就跳到下一年
  expect(biz().daysLeft).toBe(10);
  ev(g, `gDay = ${expiry + 35}; GAME.state.time.day = gDay;`);
  const out = J(g, 'legalCenterTick()');
  expect(biz().status).toBe('已过期');
  expect(out.abnormal.length).toBe(1); // 逾期满月列入经营异常
});

/* ---------- 租约（v3.15） ---------- */
function leaseGame() {
  const g = createGame();
  load(g, 'storeops/storeops.js'); load(g, 'storeops/property.js');
  ev(g, `GAME.state.stores.list = [
    { id: 2, name: '行无疆·广州1店', city: '广州', zone: '珠江新城', kind: '茶楼', mgr: '马俊杰',
      area: 180, seats: 60, health: 92, rating: 4.6, status: '营业中', cert: '齐全', revenue: 5800 }];
    GAME.mut.money.earn(5000000, '租约深查注资');`);
  return g;
}
function setEnd(g, daysLeft) {
  ev(g, `(function(){ var s = GAME.state.stores.list[0];
    s.property = { mode: 'lease', rentPerSqm: 120, depositHeld: 43200,
      signedDay: GAME.sel.day() + ${daysLeft} - 1095, endDay: GAME.sel.day() + ${daysLeft},
      termYears: 3, escPct: 0, freeDaysLeft: 0, talk: null, mall: null, owned: null,
      relocatingUntil: null, dipUntil: null, arrears: 0, lastEscDay: null, expiryWarnedFor: null }; })()`);
}

test('租约：窗口外谈妥也不能走接受续签绕过半年窗口', () => {
  const g = leaseGame();
  setEnd(g, 600);
  ev(g, 'propTalkStart(2); propTalkAccept(2);');
  const r = ev(g, 'propLeaseRenewAccept(2, { termYears: 3 })');
  expect(r.ok).toBe(false);
  expect(r.reason).toContain('续租窗口');
});

test('租约：窗口外故意谈崩不能免掉提前退租两个月租金', () => {
  const g = leaseGame();
  setEnd(g, 600);
  ev(g, 'propTalkStart(2); propTalkOffer(2, -0.1); propTalkOffer(2, -0.1); propTalkOffer(2, -0.1);');
  expect(ev(g, 'propLeaseOf(2).talk.status')).toBe('broken');
  const plan = ev(g, 'propLeaseClosePlan(2)');
  expect(plan.penalty).toBe(21600 * 2);
});

test('租约：逾期租金快进 90 天与逐日推进收的钱一致', () => {
  const run = (step) => {
    const g = leaseGame();
    setEnd(g, -1); // 昨天到期
    ev(g, 'propDayTick(GAME.sel.day())'); // 先把结算锚点对齐今天
    const cash0 = cash(g);
    if (step) { for (let i = 0; i < 90; i++) ev(g, 'GAME.mut.time.advanceDays(1); propDayTick(GAME.sel.day());'); }
    else ev(g, 'GAME.mut.time.advanceDays(90); propDayTick(GAME.sel.day());');
    return cash0 - cash(g);
  };
  expect(run(false)).toBe(run(true));
});

test('租约：反复签约免租期不叠加超过一档上限', () => {
  const g = leaseGame();
  setEnd(g, 100);
  ev(g, `(function(){ var s = GAME.state.stores.list[0]; s.property.freeDaysLeft = 80; })()`);
  ev(g, 'propTalkStart(2); propTalkAccept(2);');
  const r = ev(g, 'propSignLease(2, { termYears: 5, escPct: 0.05 })');
  expect(r.ok).toBe(true);
  expect(ev(g, 'propLeaseOf(2).freeDaysLeft')).toBeLessThanOrEqual(90);
});

/* ---------- 信息技术（v3.16） ---------- */
function itoGame() {
  const g = createGame();
  load(g, 'it-ops.js');
  ev(g, `GAME.state.stores.list = [
    { id: 1, name: '行无疆·广州1店', city: '广州', health: 65, rating: 4.4, status: '营业中' },
    { id: 2, name: '行无疆·客村店', city: '广州', health: 92, rating: 4.6, status: '营业中' }];
    GAME.state.money.cash = 500000; GAME.state.employees.flows = [];`);
  return g;
}
const adv = (g, n) => ev(g, `gDay += ${n};`);

test('信息技术：懒结算跳天时演练有效期按办结日算，不白送跳过的日子', () => {
  const g = itoGame();
  const start = ev(g, 'gDay');
  J(g, 'itOpsDrill({})');
  adv(g, 60); // 60 天没打开页面
  J(g, 'itOpsTick()');
  const v = J(g, 'itOpsView()');
  expect(v.drill.lastDay).toBe(start + 3);
  expect(v.drill.dueDay).toBe(start + 3 + 90);
});

test('信息技术：清查期间新离职的账号不被懒结算吞掉', () => {
  const g = itoGame();
  ev(g, `GAME.state.employees.flows = [{ day: gDay - 1, kind: '离职', text: '甲离职' }];`);
  J(g, 'itOpsAcctClean({})');
  adv(g, 10);
  ev(g, `GAME.state.employees.flows.unshift({ day: gDay - 3, kind: '离职', text: '乙离职' });`);
  J(g, 'itOpsTick()');
  const v = J(g, 'itOpsView()');
  expect(v.acct.cleanedTotal).toBe(1);
  expect(v.acct.pending).toBe(1); // 乙是在清查开工后离职的，还没关
});

test('信息技术：逾期隐患跳天懒结算按拖欠天数掉健康，与逐日一致', () => {
  const run = (step) => {
    const g = itoGame();
    J(g, 'itOpsInspect({})');
    adv(g, 1); J(g, 'itOpsTick()'); // 查出隐患
    if (step) { for (let i = 0; i < 20; i++) { adv(g, 1); J(g, 'itOpsTick()'); } }
    else { adv(g, 20); J(g, 'itOpsTick()'); }
    return ev(g, 'GAME.state.stores.list[0].health');
  };
  expect(run(false)).toBe(run(true));
});

test('信息技术：整改中的隐患不被复巡改写或销掉', () => {
  const g = itoGame();
  J(g, 'itOpsInspect({})'); adv(g, 1); J(g, 'itOpsTick()');
  expect(J(g, 'itOpsView()').hazardTotal).toBe(2);
  J(g, 'itOpsFixStore(1, {})');
  ev(g, 'GAME.state.stores.list[0].health = 99; GAME.state.stores.list[0].rating = 4.9;');
  J(g, 'itOpsInspect({})'); adv(g, 1); J(g, 'itOpsTick()');
  const v = J(g, 'itOpsView()');
  const row = v.hazards.find(r => String(r.storeId) === '1');
  expect(row).toBeTruthy();
  expect(row.count).toBe(2);
  expect(row.fixing).toBe(true);
});

/* ---------- 排班（v3.16） ---------- */
function rosterGame() {
  const g = createGame();
  load(g, 'storeops/storeops.js');
  ev(g, `GAME.state.stores.list = [
    { id: 1, name: '行无疆·上海1店', city: '上海', zone: '陆家嘴', kind: '快餐', mgr: '赵明轩',
      area: 260, seats: 80, health: 74, rating: 4.3, status: '营业中', cert: '齐全', revenue: 6200 }];
    GAME.mut.money.earn(5000000, '排班深查注资');
    GAME.state.sim2 = GAME.state.sim2 || {};
    GAME.state.sim2.emp3 = { staff: { 1: [{ satisfaction: 70, fatigue: 40 }] } };`);
  return g;
}

test('排班：改档前先把旧档未结的工时钱结清，不白干也不白省', () => {
  const g = rosterGame();
  ev(g, `storeRosterSet(1, 'full', {})`);
  const daily = ev(g, `storeRosterOf(1).dailyDelta`);
  expect(daily).toBeGreaterThan(0);
  // 模拟 7 天没跑日结算：定档与已结算日都往前挪一周
  ev(g, `(function(){ var rec = GAME.state.storeops.roster.byStore['1'];
    rec.sinceDay -= 7; rec.lastSettleDay -= 7; })()`);
  const cash0 = cash(g);
  const r = ev(g, `storeRosterSet(1, 'lean', {})`);
  expect(r.ok).toBe(true);
  expect(cash0 - cash(g)).toBe(daily * 7);
});

test('排班：充足档中途钱发不出回标准档，已付天数的心气照落', () => {
  const g = rosterGame();
  ev(g, `storeRosterSet(1, 'full', {})`);
  const daily = ev(g, `storeRosterOf(1).dailyDelta`);
  ev(g, `GAME.state.money.cash = ${daily * 2 + 10};`);
  ev(g, 'GAME.mut.time.advanceDays(5)');
  ev(g, '_soRosterTick(GAME.sel.day())');
  expect(ev(g, 'storeRosterOf(1).mode')).toBe('standard');
  expect(ev(g, 'GAME.state.sim2.emp3.staff[1][0].satisfaction')).toBeGreaterThan(70);
});

/* ---------- 地图昼夜（v3.15，纯视觉边界） ---------- */
test('地图昼夜：坏输入不出 NaN，影子与灯光都在界内', () => {
  const g = createGame();
  load(g, 'dyncity.js');
  const plans = J(g, `[DynCity.daylightPlan({ hour: NaN, day: 'x', city: '__proto__', weather: 'constructor', lat: 'abc', lng: 9999, detailScale: Infinity }),
    DynCity.daylightPlan({ hour: -5, day: -100, city: '北京', weather: 'storm', lat: 66, lng: -180 }),
    DynCity.daylightPlan({ hour: 25.5, day: 100000, city: '成都', weather: 'fog' })]`);
  for (const p of plans) {
    expect(Number.isFinite(p.sunElevationDeg)).toBe(true);
    expect(p.dark).toBeGreaterThanOrEqual(0); expect(p.dark).toBeLessThanOrEqual(1);
    expect(p.shadow.lengthRatio).toBeGreaterThanOrEqual(0);
    expect(p.shadow.lengthRatio).toBeLessThanOrEqual(6);
    expect(p.streetlight).toBeLessThanOrEqual(1);
    expect(p.skyTone).toMatch(/^#[0-9A-F]{6}$/);
  }
  expect(ev(g, '({}).polluted')).toBeUndefined();
});
