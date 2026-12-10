import { test, expect, beforeEach } from 'vitest';
import fc from 'fast-check';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createGame, ev } from './harness.js';

/* V24 数据桥单测：bridge.js + store.js + sim.js + 各 twin 模块进同一 vm 沙箱，
 * 再用一只“假游戏”（__G / __RT / __CITIES / __ZONES / __createStoreObj /
 * __advanceDays / __borrowLoan）冒充游戏本体——假游戏按游戏本体实测的契约行事：
 * G.day/cash/debt/stores/totals、rt.minute、createStoreObj 建店、advanceDays 跑
 * simulateOneDay 式结算并写 lastDay、borrowLoan 按 FI_bridgeLoan（2% 手续费）。 */
const SIM_SRC = fs.readFileSync(path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', 'sim.js'), 'utf8');
const BRIDGE_SRC = fs.readFileSync(path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', 'bridge.js'), 'utf8');

function freshGame() {
  const g = createGame();
  runInContext(SIM_SRC, g, { filename: 'sim.js' });
  /* legacy 世界（不加载 cust2.js）：阶段 5 整切后 V1 到店路径只在 SIM_V1_FALLBACK
   * 开时可跑（SPEC §7.1 S4：无 cust2 的测试夹具同款置位）；不置位客流全 0。 */
  ev(g, 'SIM_V1_FALLBACK = true;');
  runInContext(BRIDGE_SRC, g, { filename: 'bridge.js' });
  ev(g, 'seedTalent()');
  ev(g, 'enrichEMP()');
  ev(g, 'SIM.reset()');
  ev(g, 'SIM.bind()');
  return g;
}

/* 假游戏 + 安装桥。__advanceDays 只结算 open 店（装修中店 lastDay 保持 0/负租），
 * 与游戏 simulateOneDay“未开业店只扣租不产生营收”的行为一致。 */
function setupSrc(withBorrow) {
  return `
globalThis.__seq = 0;
globalThis.__advCalls = [];
globalThis.__CITIES = [
  { id: 'shanghai', name: '上海', regionId: 'east', lng: 121.47, lat: 31.23 },
  { id: 'beijing', name: '北京', regionId: 'north', lng: 116.40, lat: 39.90 },
  { id: 'guangzhou', name: '广州', regionId: 'south', lng: 113.26, lat: 23.13 },
  { id: 'shenzhen', name: '深圳', regionId: 'south', lng: 114.06, lat: 22.54 },
  { id: 'hangzhou', name: '杭州', regionId: 'east', lng: 120.15, lat: 30.27 },
  { id: 'chengdu', name: '成都', regionId: 'south', lng: 104.07, lat: 30.67 }
];
globalThis.__ZONES = [
  { id: 'office', name: '写字楼区域' }, { id: 'hub', name: '交通枢纽' },
  { id: 'commercial', name: '商业街' }, { id: 'residential', name: '居民区' },
  { id: 'school', name: '大学城' }
];
globalThis.__G = {
  day: 1, cash: 350000, debt: 150000, brandName: '星火直营餐饮', companyName: '', companyFounded: false,
  modelId: 'fastfood',
  stores: [
    { id: 'st_a', name: '上海 1号店（写字楼区域）', zoneId: 'office', area: 120, renoId: 'standard', regionId: 'east', cityId: 'shanghai', open: true, closedForever: false, suspendedDays: 0, renoDaysLeft: 0, leaseDaysLeft: 90, dailyRent: 1680, rating: 4.4, hygieneScore: 88, sopScore: 84, morale: 80, employees: [{},{},{},{},{},{},{},{}], lastDay: { revenue: 11614, foodCost: 4200, wasteCost: 200, laborCost: 3200, rentCost: 1680, utilCost: 300, platformFee: 600, promoCost: 200, deprCost: 150, netProfit: 1715, orders: 320, taxAndHq: 0 }, totalProfit: 50000, monthRev: 300000, monthProfit: 40000 },
    { id: 'st_b', name: '广州 1号店（交通枢纽）', zoneId: 'hub', area: 200, renoId: 'standard', regionId: 'south', cityId: 'guangzhou', open: true, closedForever: false, suspendedDays: 0, renoDaysLeft: 0, leaseDaysLeft: 90, dailyRent: 4400, rating: 4.3, hygieneScore: 82, sopScore: 80, morale: 76, employees: [{},{},{},{},{},{},{},{},{},{},{},{},{},{},{}], lastDay: { revenue: 7182, foodCost: 2600, wasteCost: 120, laborCost: 2400, rentCost: 4400, utilCost: 260, platformFee: 300, promoCost: 100, deprCost: 200, netProfit: 231, orders: 210, taxAndHq: 0 }, totalProfit: 12000, monthRev: 200000, monthProfit: 8000 },
    { id: 'st_c', name: '北京 2号店（商业街）', zoneId: 'commercial', area: 150, renoId: 'standard', regionId: 'north', cityId: 'beijing', open: false, closedForever: false, suspendedDays: 0, renoDaysLeft: 5, leaseDaysLeft: 90, dailyRent: 3900, rating: 4.3, hygieneScore: 85, sopScore: 82, morale: 78, employees: [], lastDay: { revenue: 0, foodCost: 0, wasteCost: 0, laborCost: 0, rentCost: 3900, utilCost: 0, platformFee: 0, promoCost: 0, deprCost: 0, netProfit: -3900, orders: 0, taxAndHq: 0 }, totalProfit: -3900, monthRev: 0, monthProfit: -3900 },
    { id: 'st_d', name: '深圳 1号店（居民区）', zoneId: 'residential', area: 90, renoId: 'standard', regionId: 'south', cityId: 'shenzhen', open: false, closedForever: true, suspendedDays: 0, renoDaysLeft: 0, leaseDaysLeft: 0, dailyRent: 0, rating: 4.0, hygieneScore: 70, sopScore: 70, morale: 70, employees: [], lastDay: { revenue: 0, foodCost: 0, wasteCost: 0, laborCost: 0, rentCost: 0, utilCost: 0, platformFee: 0, promoCost: 0, deprCost: 0, netProfit: 0, orders: 0, taxAndHq: 0 }, totalProfit: 0, monthRev: 0, monthProfit: 0 }
  ],
  totals: { monthRev: 120000, monthProfit: 15000, monthHqCost: 5000, lastDayHqCost: 1200,
    monthBd: { food: 43000, labor: 28000, rent: 15000, plat: 9000, deprTax: 5000, hqInt: 5000 },
    monthlyReports: [{ monthIdx: 1, rev: 2400000, profit: 227000, margin: '9.5', target: 2500000, stores: 3, hqCost: 36000, bd: { food: 864000, labor: 552000, rent: 288000, plat: 180000, deprTax: 96000, hqInt: 120000 } }] }
};
globalThis.__RT = { minute: 420, speed: 2, running: true };
globalThis.__createStoreObj = function (o) {
  return { id: 'st_test_' + (++globalThis.__seq), name: o.name, zoneId: o.zoneId, area: o.area, renoId: o.renoId, regionId: o.regionId, cityId: o.cityId, plotId: o.plotId || null, open: false, closedForever: false, suspendedDays: 0, renoDaysLeft: 0, leaseDaysLeft: 90, dailyRent: Math.round(o.area * 14), rating: 4.35, hygieneScore: 85, sopScore: 82, morale: 78, employees: [], lastDay: { revenue: 0, foodCost: 0, wasteCost: 0, laborCost: 0, rentCost: 0, utilCost: 0, platformFee: 0, promoCost: 0, deprCost: 0, netProfit: 0, orders: 0, taxAndHq: 0 }, totalProfit: 0, monthRev: 0, monthProfit: 0 };
};
globalThis.__advanceDays = function (n, fromAnim) {
  globalThis.__advCalls.push([n, fromAnim]);
  for (var i = 0; i < n; i++) {
    globalThis.__G.day += 1;
    var rev = 0, prof = 0;
    globalThis.__G.stores.forEach(function (s) {
      if (s.closedForever) return;
      if (!s.open) {
        // 与游戏 simulateOneDay 27101-27110 行一致：未开业店当日只扣租、无营收，
        // 租金进 dayTotalProfit 与 monthBd.rent
        s.lastDay = { revenue: 0, foodCost: 0, wasteCost: 0, laborCost: 0, rentCost: s.dailyRent, utilCost: 0, platformFee: 0, promoCost: 0, deprCost: 0, netProfit: -s.dailyRent, orders: 0, taxAndHq: 0 };
        prof -= s.dailyRent; // 现金在循环后随 prof 一次性结算，不在这里重复扣
        globalThis.__G.totals.monthBd.rent += s.dailyRent;
        return;
      }
      s.lastDay = { revenue: 8000, foodCost: 3000, wasteCost: 100, laborCost: 2500, rentCost: 1500, utilCost: 250, platformFee: 400, promoCost: 100, deprCost: 120, netProfit: 1200, orders: 200, taxAndHq: 0 };
      s.totalProfit += 1200; s.monthRev += 8000; s.monthProfit += 1200;
      rev += 8000; prof += 1200;
    });
    var hq = 1200, intr = 40;
    globalThis.__G.cash += prof - hq - intr;
    globalThis.__G.totals.monthRev += rev;
    globalThis.__G.totals.monthProfit += prof - hq - intr;
    globalThis.__G.totals.monthBd.food += 6000;
    globalThis.__G.totals.monthBd.labor += 5000;
    globalThis.__G.totals.monthBd.rent += 3500;
    globalThis.__G.totals.monthBd.plat += 1000;
    globalThis.__G.totals.monthBd.deprTax += 240;
    globalThis.__G.totals.monthBd.hqInt += hq + intr;
  }
};
globalThis.__borrowLoan = function (amount) {
  amount = Math.max(10000, Math.round(amount || 0));
  var fee = Math.round(amount * 0.02);
  globalThis.__G.debt += amount;
  globalThis.__G.cash += amount - fee;
  return amount - fee;
};
globalThis.__repayLoan = function (amount) {
  var pay = Math.min(Math.round(amount || 0), globalThis.__G.cash, globalThis.__G.debt);
  if (pay <= 0) return 0;
  globalThis.__G.cash -= pay;
  globalThis.__G.debt -= pay;
  return pay;
};
globalThis.__setSpeed = function (s) { globalThis.__RT.speed = s; globalThis.__RT.running = true; };
globalThis.__pause = function () { globalThis.__RT.running = false; };
globalThis.__resume = function () { globalThis.__RT.running = true; };
globalThis.__installRes = Bridge.install(GAME, SIM, {
  getG: function () { return globalThis.__G; },
  getRt: function () { return globalThis.__RT; },
  CITIES: globalThis.__CITIES, ZONES: globalThis.__ZONES,
  createStoreObj: globalThis.__createStoreObj,
  advanceDays: globalThis.__advanceDays,
  setSpeed: globalThis.__setSpeed, pause: globalThis.__pause, resume: globalThis.__resume,
  ${withBorrow ? 'borrowLoan: globalThis.__borrowLoan, repayLoan: globalThis.__repayLoan,' : ''}
});
`;
}

let g;
beforeEach(() => {
  g = freshGame();
  ev(g, setupSrc(true));
});

test('安装成功：SIM 进入 v24 观察者模式，G.twin 建好', () => {
  expect(ev(g, '__installRes.ok')).toBe(true);
  expect(ev(g, 'SIM.v24')).toBe(true);
  expect(ev(g, '__G.twin.v')).toBe(1);
  expect(ev(g, 'Bridge.status().installed')).toBe(true);
});

test('桥接读数与 G 一致：现金/天数/贷款/门店数/广州数/旗舰店', () => {
  expect(ev(g, 'GAME.state.time.day')).toBe(1);
  expect(ev(g, 'GAME.state.time.min')).toBe(420);
  expect(ev(g, 'gDay')).toBe(1);
  expect(ev(g, 'GAME.state.money.cash')).toBe(350000);
  expect(ev(g, 'GAME_CASH')).toBe(350000);
  expect(ev(g, 'GAME.state.money.loan')).toBe(150000);
  expect(ev(g, 'GAME_LOAN')).toBe(150000);
  expect(ev(g, 'GAME.state.stores.total')).toBe(3); // 在营 3 家，已关闭的深圳店不计
  expect(ev(g, 'GAME.state.stores.gz')).toBe(1);
  expect(ev(g, 'GAME.sel.storeCount()')).toBe(3);
  expect(ev(g, 'GAME.sel.gzStoreCount()')).toBe(1);
  expect(ev(g, 'GAME.state.stores.list.length')).toBe(3);
  expect(ev(g, 'SIM.flagshipId')).toBe('st_a'); // 当日营收最高的真实门店，不再是写死的“天河城店”
  // G 变了，桥读数跟着变（live 算，不是快照）
  ev(g, '__G.stores[3].closedForever = false; __G.stores[3].open = true;');
  expect(ev(g, 'GAME.state.stores.total')).toBe(4);
});

test('现金写穿：spend/earn 直通 G.cash，余额不足拒绝且不动现金', () => {
  expect(ev(g, 'GAME.mut.money.spend(50000, "测试")')).toBe(true);
  expect(ev(g, '__G.cash')).toBe(300000);
  expect(ev(g, 'GAME_CASH')).toBe(300000);
  expect(ev(g, 'GAME.mut.money.earn(20000, "测试")')).toBe(true);
  expect(ev(g, '__G.cash')).toBe(320000);
  expect(ev(g, 'GAME.mut.money.spend(999999, "超支")')).toBe(false);
  expect(ev(g, '__G.cash')).toBe(320000);
  ev(g, 'GAME.state.money.cash = 123456');
  expect(ev(g, '__G.cash')).toBe(123456);
});

test('时间是游戏的：直接写 GAME.state.time.day / gDay 被忽略，G.day 不动', () => {
  ev(g, 'GAME.state.time.day = 99');
  expect(ev(g, '__G.day')).toBe(1);
  expect(ev(g, 'GAME.state.time.day')).toBe(1);
  ev(g, 'gDay = 99');
  expect(ev(g, '__G.day')).toBe(1);
  expect(ev(g, 'gDay')).toBe(1);
});

test('门店映射：城市/商圈查表、业态取全链 modelId、健康由三项实分派生、已关闭店排除', () => {
  const a = ev(g, 'GAME.state.stores.list.find(s => s.id === "st_a")');
  expect(a.city).toBe('上海');
  expect(a.zone).toBe('写字楼区域');
  expect(a.kind).toBe('快餐'); // G.modelId fastfood，全链业态
  expect(a.health).toBe(84); // (88+84+80)/3
  expect(a.staff).toBe(8);
  expect(a.status).toBe('营业中');
  expect(a.revenue).toBe(11614); // lastDay.revenue（当日结算值）
  expect(a.profit).toBe(1715); // lastDay.netProfit
  expect(a.rating).toBe(4.4);
  expect(a.lat).toBe(31.23); // 城市中心坐标（游戏门店无单店经纬度）
  expect(a.lng).toBe(121.47);
  const c = ev(g, 'GAME.state.stores.list.find(s => s.id === "st_c")');
  expect(c.status).toBe('装修中');
  expect(c.profit).toBe(-3900);
  expect(ev(g, 'GAME.state.stores.list.some(s => s.id === "st_d")')).toBe(false);
  const b = ev(g, 'GAME.state.stores.list.find(s => s.id === "st_b")');
  expect(b.health).toBe(79); // (82+80+76)/3 = 79.33 → 79
});

test('扩张写穿：addMany 经 createStoreObj 建真实门店进 G.stores，计数与档案同步', () => {
  const n = ev(g, `GAME.mut.stores.addMany([
    { name: '行无疆·海珠客村店', city: '广州', zone: '海珠客村', kind: '快餐' },
    { name: '行无疆·海岸城店', city: '深圳', zone: '海岸城', kind: '茶饮' }
  ])`);
  expect(n).toBe(2);
  expect(ev(g, '__G.stores.length')).toBe(6);
  const created = ev(g, '__G.stores.filter(s => s.id.indexOf("st_test_") === 0)');
  expect(created.length).toBe(2);
  expect(created[0].cityId).toBe('guangzhou');
  expect(created[0].zoneId).toBe('commercial'); // “海珠客村”不是游戏 ZONES，见 notes
  expect(created[0].open).toBe(true);
  expect(created[0].firePassed).toBe(true);
  expect(ev(g, 'GAME.state.stores.total')).toBe(5);
  expect(ev(g, 'GAME.state.stores.gz')).toBe(2);
  expect(ev(g, 'GAME.state.stores.list.length')).toBe(5);
  expect(ev(g, 'Bridge.status().notes.some(n => n.indexOf("海珠客村") >= 0)')).toBe(true);
  // 未知城市不建店、不编造
  expect(ev(g, `GAME.mut.stores.add({ name: '行无疆·拉萨店', city: '拉萨', zone: '商圈' })`)).toBeNull();
  expect(ev(g, '__G.stores.length')).toBe(6);
});

test('SIM 观察者：tick 不推进游戏时间、不写现金；settleDay 禁用；客流只做显示累加', () => {
  const cash0 = ev(g, '__G.cash');
  ev(g, '__RT.minute = 480; SIM.tick(60)');
  expect(ev(g, '__G.day')).toBe(1); // 时间由游戏时钟推进，SIM.tick 不再自己走天
  expect(ev(g, 'SIM.min')).toBe(480);
  expect(ev(g, 'SIM.day')).toBe(1);
  expect(ev(g, 'SIM.today.customers')).toBeGreaterThan(0); // 日内客流照常跑（显示层）
  expect(ev(g, '__G.cash')).toBe(cash0); // 客流不写现金
  expect(ev(g, 'SIM.settleDay(BIZ.storesX[0], 1)')).toBeNull(); // 结算禁用
  expect(ev(g, '__G.cash')).toBe(cash0);
  expect(ev(g, 'SIM.data.addCash(99999)')).toBe(0);
  expect(ev(g, '__G.cash')).toBe(cash0);
});

test('日边界：游戏结算后 onDayBoundary 用游戏 lastDay 填 lastSettle，life/deptTick 跟着跑', () => {
  ev(g, '__G.stores[0].hygieneScore = 60; __G.stores[0].sopScore = 60; __G.stores[0].morale = 60; Bridge.refreshStores();');
  ev(g, '__advanceDays(1, true)');
  expect(ev(g, '__G.day')).toBe(2);
  expect(ev(g, '__G.cash')).toBe(350000 + 2400 - 3900 - 1200 - 40); // 游戏结算写了现金：两家开业店利润 − 装修中店租金 − 总部 − 日息
  const r = ev(g, 'Bridge.onDayBoundary()');
  expect(r.day).toBe(2);
  expect(ev(g, 'SIM.lastSettle.day')).toBe(2);
  expect(ev(g, 'SIM.lastSettle.rev')).toBe(16000); // 两家开业店 × ¥8000（装修中店营收 0）
  expect(ev(g, 'SIM.lastSettle.profit')).toBe(-1500); // 2400 − 装修中店租金 3900（与游戏 dayTotalProfit 口径一致）
  expect(ev(g, 'SIM.lastSettle.orders')).toBe(400);
  expect(ev(g, 'SIM.today.rev')).toBe(0); // 今日显示累计清零
  expect(ev(g, 'LIFE.lastDay')).toBe(2); // 生活模拟在日边界跑过
  expect(ev(g, 'SIM.day')).toBe(2);
  expect(ev(g, `XTASK.some(t => (t.name || '').indexOf('上海 1号店') >= 0)`)).toBe(true); // 健康 60 → 运营诊断任务
});

test('日边界自动识别：游戏从其它路径推进天数后，onGameMinutes 补跑日边界', () => {
  ev(g, '__G.day = 3; __RT.minute = 420;');
  const r = ev(g, 'Bridge.onGameMinutes(1)');
  expect(r.dayChanged).toBe(true);
  expect(ev(g, 'SIM.lastSettle.day')).toBe(3);
  expect(ev(g, 'LIFE.lastDay')).toBe(3);
  expect(ev(g, 'SIM.day')).toBe(3);
});

test('快进一天：走游戏 advanceDays(1, true)，不调 SIM.tick(1440)', () => {
  expect(ev(g, 'Bridge.fastForwardOneDay()')).toBe(true);
  expect(ev(g, '__advCalls.length')).toBe(1);
  expect(ev(g, '__advCalls[0][0]')).toBe(1);
  expect(ev(g, '__advCalls[0][1]')).toBe(true);
  expect(ev(g, '__G.day')).toBe(2);
  expect(ev(g, 'SIM.lastSettle.day')).toBe(2);
  expect(ev(g, 'SIM.today.rev')).toBe(0);
});

test('速度同步：twin 0/1/2/4 ↔ 游戏 rt；8× 不在 twin 入口内，拒绝', () => {
  expect(ev(g, 'Bridge.setTwinSpeed(0)')).toBe(true);
  expect(ev(g, '__RT.running')).toBe(false);
  expect(ev(g, 'SIM.speed')).toBe(0);
  expect(ev(g, 'SIM.running')).toBe(false);
  expect(ev(g, 'Bridge.setTwinSpeed(2)')).toBe(true);
  expect(ev(g, '__RT.speed')).toBe(2);
  expect(ev(g, '__RT.running')).toBe(true);
  expect(ev(g, 'SIM.speed')).toBe(2);
  expect(ev(g, 'Bridge.setTwinSpeed(4)')).toBe(true);
  expect(ev(g, '__RT.speed')).toBe(4);
  expect(ev(g, 'Bridge.setTwinSpeed(8)')).toBe(false); // 游戏 SP 有 8×，twin 不提供入口
  expect(ev(g, '__RT.speed')).toBe(4);
  ev(g, '__RT.speed = 8; __RT.running = true;');
  expect(ev(g, 'Bridge.syncSpeedFromGame().gameSpeed')).toBe(8);
  expect(ev(g, 'SIM.speed')).toBe(4); // 0.5/8 只同步 running，不改 SIM.speed
  expect(ev(g, 'SIM.running')).toBe(true);
});

test('品牌迁移：只按城市+序号改名，不看业态；目标名只用一次；用户自填名保留', () => {
  const out = ev(g, `globalThis.__G2 = { brandName: '星火直营餐饮', companyName: '星火餐饮管理有限公司', companyFounded: true,
    stores: [
      { id: 'o1', name: '上海 1号店（写字楼区域）' },
      { id: 'o2', name: '广州 2号店（交通枢纽）' },
      { id: 'o3', name: '成都 1号店（商业街）' },
      { id: 'o4', name: '行无疆·深圳1店' },
      { id: 'o5', name: '老王私房菜' },
      { id: 'o6', name: '上海 1号店（商业街）' },
      { id: 'o7', name: '杭州 1号店（大学城）' }
    ] }; Bridge.migrateBrand(globalThis.__G2)`);
  expect(ev(g, '__G2.brandName')).toBe('行无疆');
  expect(ev(g, '__G2.companyName')).toBe('行无疆餐饮管理有限公司');
  expect(out.brandChanged).toBe(true);
  expect(out.companyChanged).toBe(true);
  expect(ev(g, '__G2.stores[0].name')).toBe('行无疆·上海1店');
  expect(ev(g, '__G2.stores[1].name')).toBe('行无疆·广州2店');
  expect(ev(g, '__G2.stores[2].name')).toBe('行无疆·成都1店'); // 原型 8 名之外也按规则改，不再保留
  expect(ev(g, '__G2.stores[3].name')).toBe('行无疆·深圳1店'); // 已是新名，不动
  expect(ev(g, '__G2.stores[4].name')).toBe('老王私房菜'); // 用户自填名，保留
  expect(ev(g, '__G2.stores[5].name')).toBe('上海 1号店（商业街）'); // 目标名已被 o1 占用，保留
  expect(ev(g, '__G2.stores[6].name')).toBe('行无疆·杭州1店');
  expect(out.renames.length).toBe(4);
  expect(out.kept.length).toBe(2);
  expect(ev(g, 'Bridge.newGameBrand().brandName')).toBe('行无疆');
  expect(ev(g, 'Bridge.newGameBrand().companyName')).toBe('行无疆餐饮管理有限公司');
});

test('品牌迁移：用户自填品牌存档不改名；品牌已是行无疆时旧格式店名仍改', () => {
  const out1 = ev(g, `globalThis.__G3 = { brandName: '老王餐饮', companyName: '老王餐饮管理有限公司', companyFounded: true,
    stores: [{ id: 'c1', name: '北京 1号店（三里屯）' }] }; Bridge.migrateBrand(globalThis.__G3)`);
  expect(ev(g, '__G3.brandName')).toBe('老王餐饮');
  expect(ev(g, '__G3.companyName')).toBe('老王餐饮管理有限公司');
  expect(ev(g, '__G3.stores[0].name')).toBe('北京 1号店（三里屯）'); // 非行无疆品牌，不改名
  expect(out1.renames.length).toBe(0);
  expect(out1.kept.length).toBe(1);
  const out2 = ev(g, `globalThis.__G4 = { brandName: '行无疆', companyName: '行无疆餐饮管理有限公司', companyFounded: true,
    stores: [{ id: 'd1', name: '北京 1号店（三里屯）' }] }; Bridge.migrateBrand(globalThis.__G4)`);
  expect(ev(g, '__G4.stores[0].name')).toBe('行无疆·北京1店'); // 品牌已是行无疆，旧格式店名仍改
  expect(out2.renames.length).toBe(1);
});

test('扩张 dyn：推进不调用 dyn；读档后 Bridge.restorePlanDyn 按 dept+name 挂回', () => {
  ev(g, `globalThis.__p = createPlan('广州', 10); approvePlanStage(__p);`);
  expect(ev(g, '__p.stages[2].dyn(10)')).toBe(5); // 选址与建设：3 + 10×0.2
  // JSON 往返丢 dyn，推进照常（只读 effDays/remain）
  ev(g, `globalThis.__copy = JSON.parse(JSON.stringify(__p));
    globalThis.__remain0 = __copy.stages[1].remain;
    advancePlan(__copy, 1);`);
  expect(ev(g, 'typeof __copy.stages[2].dyn')).toBe('undefined');
  expect(ev(g, '__copy.stages[1].remain')).toBeLessThan(ev(g, '__remain0'));
  // restore 挂回（选址与建设、招聘与培训两站）
  expect(ev(g, 'Bridge.restorePlanDyn([__copy])')).toBe(2);
  expect(ev(g, '__copy.stages[2].dyn(10)')).toBe(5);
  expect(ev(g, '__copy.stages[5].dyn(10)')).toBe(4); // 招聘与培训：2 + 10×0.2
  // 已有 dyn 的计划不再重复挂
  expect(ev(g, 'Bridge.restorePlanDyn([__p])')).toBe(0);
});

test('P&L 改真实数：逐行读 G.totals，来源逐项注明', () => {
  const pl = ev(g, 'Bridge.plSummary()');
  expect(pl.rev).toBe(120000);
  expect(pl.profit).toBe(15000);
  expect(pl.margin).toBe(12.5);
  const byLabel = {};
  pl.rows.forEach(r => { byLabel[r.label] = r; });
  expect(byLabel['营业收入'].amount).toBe(120000);
  expect(byLabel['营业收入'].source).toMatch('G.totals.monthRev');
  expect(byLabel['食材成本'].amount).toBe(-43000);
  expect(byLabel['人力成本'].amount).toBe(-28000);
  expect(byLabel['租金物业'].amount).toBe(-15000);
  expect(byLabel['租金物业'].source).toMatch('水电');
  expect(byLabel['平台与推广'].amount).toBe(-9000);
  expect(byLabel['折旧与税费'].amount).toBe(-5000);
  expect(byLabel['总部与利息'].amount).toBe(-5000);
  expect(byLabel['净利润'].amount).toBe(15000);
  expect(pl.monthHqCost).toBe(5000);
  expect(pl.lastMonth.rev).toBe(2400000); // monthlyReports[0]：上个已结月
});

test('G.twin 绑定：203 名员工与审批/项目/生态同源进 twin，depts 只存增量', () => {
  expect(ev(g, 'EMP.length')).toBe(203);
  expect(ev(g, '__G.twin.employees === GAME.state.employees.list')).toBe(true);
  expect(ev(g, '__G.twin.employees.length')).toBe(203);
  expect(ev(g, '__G.twin.approvals === GAME.state.approvals.list')).toBe(true);
  expect(ev(g, '__G.twin.projects === GAME.state.projects.list')).toBe(true);
  expect(ev(g, '__G.twin.eco === GAME.state.eco')).toBe(true);
  expect(ev(g, 'Bridge.setDeptDelta("ops", { hc: 20 })')).toBe(true);
  expect(ev(g, 'Bridge.deptDelta("ops").hc')).toBe(20);
  expect(ev(g, '__G.twin.depts.ops.hc')).toBe(20);
});

test('借/还款走游戏原语：borrow 按 FI_bridgeLoan（2% 手续费），repay 直减', () => {
  expect(ev(g, 'GAME.mut.money.borrow(50000)')).toBe(49000);
  expect(ev(g, '__G.debt')).toBe(200000);
  expect(ev(g, '__G.cash')).toBe(399000);
  expect(ev(g, 'GAME_LOAN')).toBe(200000);
  expect(ev(g, 'GAME.mut.money.repay(20000)')).toBe(20000);
  expect(ev(g, '__G.debt')).toBe(180000);
  expect(ev(g, '__G.cash')).toBe(379000);
});

test('借/还款回退：未接游戏借款原语时直接记 G.debt，并记入 notes（不是游戏机制）', () => {
  const g2 = freshGame();
  ev(g2, setupSrc(false));
  expect(ev(g2, '__installRes.ok')).toBe(true);
  expect(ev(g2, 'GAME.mut.money.borrow(50000)')).toBe(50000);
  expect(ev(g2, '__G.debt')).toBe(200000);
  expect(ev(g2, '__G.cash')).toBe(400000);
  expect(ev(g2, 'Bridge.status().notes.some(n => n.indexOf("borrow 回退") >= 0)')).toBe(true);
});

test('健康派生恒在 0–100（fast-check：任意三项实分）', () => {
  fc.assert(fc.property(
    fc.integer({ min: 0, max: 100 }), fc.integer({ min: 0, max: 100 }), fc.integer({ min: 0, max: 100 }),
    (h, s, m) => {
      ev(g, `globalThis.__hs = { id: 'x', name: 't', zoneId: 'office', cityId: 'shanghai', open: true, closedForever: false, hygieneScore: ${h}, sopScore: ${s}, morale: ${m}, employees: [], lastDay: {} };`);
      const health = ev(g, 'Bridge.mapStore(globalThis.__hs, globalThis.__G).health');
      return health >= 0 && health <= 100 && Number.isInteger(health);
    }), { numRuns: 60 });
});

test('现金 spend 经桥接永不透支（fast-check：任意现金与金额组合）', () => {
  fc.assert(fc.property(fc.integer({ min: 0, max: 500000 }), fc.integer({ min: 1, max: 500000 }), (cash, amt) => {
    ev(g, `__G.cash = ${cash}`);
    const before = ev(g, '__G.cash');
    const ok = ev(g, `GAME.mut.money.spend(${amt}, 'test')`);
    const after = ev(g, '__G.cash');
    if (amt > before) return ok === false && after === before;
    return ok === true && after === before - amt && after >= 0;
  }), { numRuns: 60 });
});
