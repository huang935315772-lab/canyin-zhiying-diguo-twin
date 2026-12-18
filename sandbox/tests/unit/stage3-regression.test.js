/* 阶段 3 统一测试 · 节点侧回归固化（2026-12-04）
 * 固化阶段 2 查实的两个真缺陷（防再犯）+ 估值 §7 新口径 + 三系数消融 +
 * 七域存档往返与 v1.2.1 旧档 fixture。
 *   A. 估值采集时序：SIM._advance 真实时序是「time 事件先于 SIM.lastSettle
 *      落地」——旧采集器按日历对号永远漏采。按该时序驱动跨月末，断言
 *      finHistory 出现 source:'live' 快照（根因/修复见 PROGRESS 阶段 2 系统组）。
 *   B. 信用时间源：creditNow 曾误读 SIM.day，advanceDays 路径下 creditDaily
 *      被去重永久挡住、「借款发生」永不落账。断言 borrowOp385 →
 *      advanceDays(1) 后 ledger 出现「借款发生」且 loanNotes 含新贷款。
 *   C. 估值 §7 新口径（组长收口决定）：净资产 ≤0 时守卫行为
 *      （eInvalid / waccBp null / dcfBase 不出值 / summary null）；
 *      正净资产 + 健康基期场景下 dcfBase.ok === true。
 *      注：harness 开局门店集与浏览器 68 店世界不同、备考净资产为正，
 *      故守卫场景以现金扣减构造「净资产 ≤0」这一守卫触发条件本身，
 *      断言与浏览器开局（净资产 −¥166.6 万）触发的守卫行为逐项一致。
 *   D. 消融：三就绪旗全关（守卫回退）时 expectedTraffic 与 settleDay
 *      数字逐项回到未加载新模块的拼接前基线；无归属时菜品差额恒 0。
 *   E. 存档：七域造数 → twinSaveBuildPayload → 新沙箱 twinSaveRestorePayload
 *      逐域核对不丢；旧档 fixture（删七域键）读入不报错、七域懒种子新建、
 *      旧经营数据无变化、TWIN_SAVE_FORMAT 仍为 1。
 * 只新建本文件，未改任何产品源码。 */
import { test, expect } from 'vitest';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createGame, ev, put } from './harness.js';
import { createGameWithNewMods } from './newmods-harness.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const SIM_SRC = fs.readFileSync(path.join(SB, 'sim.js'), 'utf8');
const TWIN_SRC = fs.readFileSync(path.join(SB, 'twinsave.js'), 'utf8');
const SAVE_SRC = fs.readFileSync(path.join(SB, 'save.js'), 'utf8');

function loadSaveStack(g) {
  runInContext(SIM_SRC, g, { filename: 'sim.js' });
  runInContext(TWIN_SRC, g, { filename: 'twinsave.js' });
  runInContext(SAVE_SRC, g, { filename: 'save.js' });
  return g;
}
function gameWithSave() { return loadSaveStack(createGameWithNewMods()); }

/* ================= A. 估值采集时序（真缺陷固化） ================= */

test('A 估值采集时序：time 事件先于 lastSettle 落地，跨月末 finHistory 出现 live 快照', () => {
  const g = createGameWithNewMods();
  // SIM 桩：只提供采集器读取的四个只读面（形状同 finance 深测 simStub）
  put(g, 'SIM', {
    lastSettle: null,
    tax: { accruedMonth: { rev: 30000, food: 11400, rent: 3000, labor: 6000, util: 1800, days: 5 }, accruedQuarter: { rev: 0, food: 0, rent: 0, labor: 0, util: 0, days: 0 }, pendingReturns: [], paidTotal: 0, carryoverCredit: 0 },
    calcTax: function () { return { citRate: 0.05, totalTax: 100 }; },
    calcPayrollSummary: function () { return { totalCost: 50000 }; },
  });
  // 按真实时序逐日驱动：第 D 天先 advanceDays 发 time 事件（此刻 lastSettle
  // 仍是 D−2 的结算），随后才把 D−1 的结算写入 SIM.lastSettle，再补发一次
  // 同日 time 事件（模拟同日后续分钟级事件）。旧实现会在第一步把游标推过、永久漏采。
  const out = ev(g, `(function(){
    var storeName = GAME.state.stores.list[0].name;
    for (var D = 215; D <= 244; D++) {
      GAME.mut.time.advanceDays(1); // ① time 事件先到（lastSettle 还是旧的）
      SIM.lastSettle = { day: D - 1, rev: 1000, profit: 100, // ② 结算此刻才落地
        perStore: [{ store: storeName, revC: 100000, rentC: 10000, laborC: 20000, foodC: 38000, profitC: 32000 }] };
      GAME.emit('time', { day: D, min: GAME.state.time.min }); // ③ 同日后续事件补采
    }
    var st = vstate();
    return { fin: st.finHistory.map(function(s){ return { ym: s.ym, source: s.source, days: s.days, closedDay: s.closedDay, revC: s.group.revC, perStoreN: s.perStore.length }; }),
             accYm: st._acc ? st._acc.ym : null, accDays: st._acc ? st._acc.days : 0 };
  })()`);
  // 已结算日 214..242 属 2026-12（29 天），243 跨入 2027-01 触发定格
  expect(out.fin.length).toBe(1);
  expect(out.fin[0]).toMatchObject({ ym: '2026-12', source: 'live', days: 29, closedDay: 242, revC: 2900000 });
  expect(out.fin[0].perStoreN).toBe(1);
  expect(out.accYm).toBe('2027-01'); // 新月累加器已起、未虚增
  expect(out.accDays).toBe(1);
});

/* ================= B. 信用时间源（真缺陷固化） ================= */

test('B 信用时间源：borrowOp385 → advanceDays(1) → ledger 出现「借款发生」、loanNotes 含新贷款', () => {
  const g = createGameWithNewMods();
  ev(g, 'creditState()');
  const amt = ev(g, 'GAME.mut.money.borrowOp385(100000)');
  expect(amt).toBe(100000);
  ev(g, 'GAME.mut.time.advanceDays(1)');
  const led = ev(g, "GAME.state.credit.ledger.filter(l => l.kind === '借款发生')");
  expect(led.length).toBe(1);
  expect(led[0]).toMatchObject({ cat: '信贷', kind: '借款发生', ref: 'op385-1', day: 214, amount: 100000 });
  expect(Object.keys(ev(g, 'GAME.state.credit.loanNotes'))).toContain('op385-1');
  expect(Object.keys(ev(g, 'GAME.state.credit.loanNotes'))).toContain('old180');
});

/* ================= C. 估值 §7 新口径 ================= */

test('C1 估值守卫：净资产 ≤0 → eInvalid、waccBp null、dcfBase 不出值、summary null', () => {
  const g = createGameWithNewMods();
  ev(g, 'GAME.state.money.cash -= 30000000'); // 构造净资产 ≤0（v4.29 现金千万级，扣3000万才跌破）
  const w = ev(g, 'valComputeWACC()');
  expect(w.eInvalid).toBe(true);
  expect(w.waccBp).toBeNull();
  const rep = ev(g, 'valRunValuation()');
  expect(rep.dcfBase.ok).toBe(false);
  expect(rep.dcfBase.error).toBe('WACC_MISSING');
  expect(ev(g, 'valLatestSummary()')).toBeNull();
});

test('C2 估值正向：正净资产 + 健康基期 → dcfBase.ok === true', () => {
  const g = createGameWithNewMods();
  ev(g, `(function(){
    var list = [];
    for (var i = 1; i <= 8; i++) list.push({ id: i, name: '行无疆·广州' + i + '店', city: '广州', area: 200, staff: 10, health: 85, open: '2024-01-01', revenue: 6000, revTotal: 4320000 });
    GAME.state.stores.list = list; GAME.state.stores.total = 8;
    GAME.state.money.cash += 5000000; // 注入现金使备考净资产 > 0
    var per = list.map(function (s) { return { id: s.id, name: s.name, city: '广州', revC: 54000000, foodC: 20520000, rentC: 2400000, laborC: 4500000, days: 30 }; });
    vstate().finHistory.push({ ym: '2026-11', closedDay: 200, days: 30, source: 'live',
      group: { revC: 432000000, foodC: 164160000, rentC: 19200000, laborStoreC: 36000000, laborHqC: 20000000, utilC: 25920000, delivCostC: 0, ebitdaC: 166720000, taxPaidC: 0, citRateBp: 500 },
      perStore: per, cohorts: [], bs: null, citLossCarryC: 0 });
  })()`);
  expect(ev(g, 'valBuildBS(214).netAssetsC')).toBeGreaterThan(0);
  expect(ev(g, 'valComputeWACC().eInvalid')).toBe(false);
  const rep = ev(g, 'valRunValuation()');
  expect(rep.dcfBase.ok).toBe(true);
  expect(ev(g, 'valLatestSummary()')).not.toBeNull();
});

/* ================= D. 三系数消融（守卫回退回基线） ================= */

function simGame(withMods) {
  const g = withMods ? createGameWithNewMods() : createGame();
  runInContext(SIM_SRC, g, { filename: 'sim.js' });
  ev(g, 'seedTalent()'); ev(g, 'enrichEMP()'); ev(g, 'SIM.reset()'); ev(g, 'SIM.bind()');
  return g;
}
const STORE_FIX = `{ id: 777, name: '消融测店', seats: 60, staff: 12, area: 200, health: 80 }`;

test('D 消融：三旗全关时 expectedTraffic 与 settleDay 逐项回到拼接前基线、无归属菜品差额恒 0', () => {
  // 基线：未加载新模块的旧游戏
  const base = simGame(false);
  ev(base, `globalThis.__s = ${STORE_FIX};`);
  const baseTraffic = ev(base, 'SIM.expectedTraffic(__s, 214)');
  const baseFormula = ev(base, 'Math.max(0, Math.round(60 * 4.5 * SIM.trafficFactor(214, 80)))');
  expect(baseTraffic).toBe(baseFormula); // 基线本身 = 无系数公式
  ev(base, 'SIM.settled = {};');
  const baseSettle = ev(base, 'SIM.settleDay(__s, 214)');

  // 消融：加载新模块但三就绪旗全关（守卫回退路径，与未加载等价）
  const ab = simGame(true);
  ev(ab, 'RIVALS_READY = false; CUST_READY = false; DISH_READY = false;');
  ev(ab, `globalThis.__s = ${STORE_FIX};`);
  expect(ev(ab, 'SIM.expectedTraffic(__s, 214)')).toBe(baseTraffic);
  ev(ab, 'SIM.settled = {};');
  const abSettle = ev(ab, 'SIM.settleDay(__s, 214)');
  expect(abSettle.rev).toBe(baseSettle.rev);
  expect(abSettle.food).toBe(baseSettle.food);
  expect(abSettle.profit).toBe(baseSettle.profit);
  // 单旗逐个关：任一系数回退为 1（以 flowState 子缓存读数为证）
  for (const [flag, key] of [['RIVALS_READY', '_expCompV'], ['CUST_READY', '_expRepV'], ['DISH_READY', '_expMenuFV']]) {
    const gg = simGame(true);
    ev(gg, `${flag} = false;`);
    ev(gg, `globalThis.__s = ${STORE_FIX}; SIM.expectedTraffic(__s, 214);`);
    expect(ev(gg, `SIM.flowState(__s).${key}`)).toBe(1);
  }
  // 菜品差额：无销量归属时取走恒 0（settleDay 并入项为 0）
  const gd = createGameWithNewMods();
  expect(ev(gd, 'dishTakeFoodDeltaC(1)')).toBe(0);
  expect(ev(gd, 'dishTakeFoodDeltaC(999)')).toBe(0);
});

/* ================= E. 七域存档往返 + 旧档 fixture ================= */

const SEVEN = ['credit', 'bank', 'rivals', 'customers', 'dishes', 'capital', 'valuation'];

function seedAndOperate(g) {
  ev(g, `(function(){
    creditState(); bankStateData(); rivalState(); custState(); dishState(); capState(); vstate();
    GAME.mut.money.borrowOp385(50000);
    GAME.mut.credit.noteInquiry('icbc', '贷款审批', true);
    bankPlaceDeposit('term', 'gzrcb', 50000, 365);
    custAddComplaint(1, '学生', '口味', 214, 'fx-1');
    capBankSecTransfer('in', 2000000);
    GAME.mut.time.advanceDays(1); // 触发各域日推进（rivals log / credit 借款发生等）
  })()`);
}
function domainDigest(g) {
  return ev(g, `(function(){
    var s = GAME.state;
    return {
      creditLedger: s.credit.ledger.length, creditInq: s.credit.inquiries.length,
      bankDeps: s.bank.deposits.length, bankDepSum: s.bank.deposits.reduce((n,d)=>n+d.principal,0),
      rivalsBrands: Object.keys(s.rivals.brands || {}).length, rivalsLog: (s.rivals.log || []).length,
      custComplaints: s.customers.complaints.length,
      dishLib: s.dishes.library.length, dishMenu: s.dishes.menu.length,
      capLedger: s.capital.ledger.length, capFounderBankC: s.capital.accounts.founder.bankC,
      valFin: s.valuation.finHistory.length,
      cash: s.money.cash, loan: s.money.loan, loans: (s.money.loans || []).length,
      storesTotal: s.stores.total, day: s.time.day
    };
  })()`);
}

test('E1 七域存档往返：造数 → 存 → 新沙箱读 → 逐域核对不丢、format 仍 1', () => {
  const g = gameWithSave(); seedAndOperate(g);
  const before = domainDigest(g);
  expect(before.creditLedger).toBeGreaterThan(0);
  expect(before.bankDeps).toBe(1);
  expect(before.custComplaints).toBe(1);
  const payload = ev(g, 'twinSaveBuildPayload()');
  expect(payload.format).toBe(1);
  for (const k of SEVEN) expect(payload.game[k]).toBeTruthy();
  const raw = JSON.stringify(payload);

  const g2 = gameWithSave();
  put(g2, '__raw', raw);
  const r = ev(g2, 'twinSaveRestorePayload(JSON.parse(__raw))');
  expect(r.ok).toBe(true);
  expect(ev(g2, 'TWIN_SAVE_FORMAT')).toBe(1);
  const after = domainDigest(g2);
  expect(after).toEqual(before);
});

test('E2 v1.2.1 旧档 fixture：删七域键读入不报错、七域懒种子新建、旧经营数据无变化', () => {
  const g = gameWithSave(); seedAndOperate(g);
  const before = domainDigest(g);
  const payload = ev(g, 'twinSaveBuildPayload()');
  for (const k of SEVEN) delete payload.game[k]; // 构造 v1.2.1 旧档（七域不存在）
  const raw = JSON.stringify(payload);

  const g2 = gameWithSave();
  put(g2, '__raw', raw);
  const r = ev(g2, 'twinSaveRestorePayload(JSON.parse(__raw))');
  expect(r.ok).toBe(true);
  expect(ev(g2, 'TWIN_SAVE_FORMAT')).toBe(1);
  // 七域懒种子新建：可访问、为空/种子态、不带造数痕迹
  const seeded = ev(g2, `(function(){
    var s = GAME.state;
    return { credit: !!creditState(), bank: !!bankStateData(), rivals: !!rivalState(), customers: !!custState(),
      dishes: !!dishState(), capital: !!capState(), valuation: !!vstate(),
      creditLedger: s.credit.ledger.length, bankDeps: s.bank.deposits.length,
      custComplaints: s.customers.complaints.length, dishLib: s.dishes.library.length, valFin: s.valuation.finHistory.length };
  })()`);
  expect(seeded.credit && seeded.bank && seeded.rivals && seeded.customers && seeded.dishes && seeded.capital && seeded.valuation).toBe(true);
  expect(seeded.bankDeps).toBe(0);          // 旧档没有的存款不凭空造
  expect(seeded.custComplaints).toBe(0);     // 不凭空造历史投诉
  expect(seeded.valFin).toBe(0);             // 不凭空造快照
  expect(seeded.dishLib).toBe(5);            // 菜品域种子 = 开局 5 道
  // 旧经营数据无变化：现金 / 贷款总额 / 经营贷台账 / 门店数 / 天数与造数后一致
  const after = domainDigest(g2);
  expect(after.cash).toBe(before.cash);
  expect(after.loan).toBe(before.loan);
  expect(after.loans).toBe(before.loans);
  expect(after.storesTotal).toBe(before.storesTotal);
  expect(after.day).toBe(before.day);
});

/* ================= F. 读档-续推：读档不洗 emp3 当日统计、不留僵尸厨师（v2.0 问题 ① 回归） ================
 * 根因：twinSaveRestorePayload 先把 game.sim2 写回，随后 _saveRestoreSim 调
 * SIM.reset() → emp3ResetRuntime() 全清 dayStats/revHist（读档后即刻 cookN=0）；
 * 另厨师 state='cooking'/activeOrders=2 随档恢复，但在途订单是纯运行时对象
 * （SIM.flows 从不进存档），读档后无人完成这些单，厨师永久占位、疲劳冻结。
 * 修法：_saveRestoreSim 走 SIM.reset({ keepEmp3DayStats: true })；恢复后调
 * emp3ClearOrphanedOrders() 按 flows 反查清掉无在途单的 activeOrders 并置 idle。 */

const EMP3_SRC = fs.readFileSync(path.join(SB, 'employee', 'emp3.js'), 'utf8');

function gameWithSaveAndEmp3() {
  const g = gameWithSave();
  runInContext(EMP3_SRC, g, { filename: 'employee/emp3.js' });
  return g;
}
/* 伪造上午战绩：1 号店当日统计 + 营收历史 + 一名卡在 cooking/activeOrders=2 的厨师。 */
function fabricateMorning(g) {
  ev(g, `(function(){
    SIM.reset(); SIM.bind();
    GAME.state.time.day = 214; GAME.state.time.min = 660; SIM.day = 214; SIM.min = 660;
    emp3Ensure();
    var e3 = GAME.state.sim2.emp3;
    var ds = { cookSumMin: 96, cookN: 12, fulfilSumMin: 240, fulfilN: 12,
      slowOrders: 1, restShifts: 0, avgFatigue: 0, lostByWait: 0,
      cookAvgMin: null, cookMinAvg: null, fulfilAvgMin: null,
      queueWaitSumMin: 60, queueWaitN: 12 };
    if (!e3.dayStats[214]) e3.dayStats[214] = {};
    e3.dayStats[214][1] = ds;
    e3.revHist[1] = [1000, 1100];
    var list = e3.staff[1];
    var chef = null;
    for (var i = 0; i < list.length; i++) if (list[i].role === 'chef') { chef = list[i]; break; }
    chef.state = 'cooking'; chef.activeOrders = 2; chef.dishesDone = 5; chef.fatigue = 33;
  })()`);
}
function morningDigest(g) {
  return ev(g, `(function(){
    var e3 = GAME.state.sim2.emp3;
    var ds = (e3.dayStats[214] || {})[1] || null;
    var chef = null;
    var list = e3.staff[1] || [];
    for (var i = 0; i < list.length; i++) if (list[i].role === 'chef') { chef = list[i]; break; }
    return { ds: ds, revHist: e3.revHist[1] || null,
      chef: chef ? { state: chef.state, activeOrders: chef.activeOrders, dishesDone: chef.dishesDone, fatigue: chef.fatigue } : null };
  })()`);
}

test('F1 读档保留 emp3 当日统计与营收历史，僵尸厨师清零回 idle、其余字段不动', () => {
  const g = gameWithSaveAndEmp3();
  fabricateMorning(g);
  const before = morningDigest(g);
  expect(before.ds.cookN).toBe(12);
  expect(before.chef.state).toBe('cooking');
  expect(before.chef.activeOrders).toBe(2);
  const payload = ev(g, 'twinSaveBuildPayload()');
  expect(payload.format).toBe(1);
  const raw = JSON.stringify(payload);

  const g2 = gameWithSaveAndEmp3();
  put(g2, '__raw', raw);
  const r = ev(g2, 'twinSaveRestorePayload(JSON.parse(__raw))');
  expect(r.ok).toBe(true);
  const after = morningDigest(g2);
  expect(after.ds).toEqual(before.ds);            // 当日统计不洗
  expect(after.revHist).toEqual([1000, 1100]);    // 营收历史不洗
  expect(after.chef.state).toBe('idle');           // 僵尸厨师回 idle
  expect(after.chef.activeOrders).toBe(0);
  expect(after.chef.dishesDone).toBe(5);           // 其余字段不动
  expect(after.chef.fatigue).toBe(33);
});

test('F2 emp3ClearOrphanedOrders 只清无在途单的员工，真正在途的保留', () => {
  const g = gameWithSaveAndEmp3();
  const r = ev(g, `(function(){
    SIM.reset(); SIM.bind(); emp3Ensure();
    var e3 = GAME.state.sim2.emp3;
    var list = e3.staff[1];
    var chefs = list.filter(function (e) { return e.role === 'chef'; });
    var servers = list.filter(function (e) { return e.role === 'server'; });
    var busy = chefs[0], idle2 = chefs[1], srv = servers[0];
    busy.state = 'cooking'; busy.activeOrders = 2;
    idle2.state = 'cooking'; idle2.activeOrders = 2;
    srv.state = 'serving'; srv.activeOrders = 1;
    // 伪造在途顾客：只引用 busy 厨师与服务员
    var f = SIM.flowState(SIM.data.stores()[0]);
    f.customers = [
      { state: 'cooking', _emp3ChefId: busy.id, _emp3ServerId: null },
      { state: 'ready', _emp3ChefId: null, _emp3ServerId: srv.id },
    ];
    var cleared = emp3ClearOrphanedOrders();
    return { cleared: cleared,
      busy: { state: busy.state, activeOrders: busy.activeOrders },
      idle2: { state: idle2.state, activeOrders: idle2.activeOrders },
      srv: { state: srv.state, activeOrders: srv.activeOrders } };
  })()`);
  expect(r.cleared).toBe(1);                       // 只清 idle2
  expect(r.busy).toEqual({ state: 'cooking', activeOrders: 2 });
  expect(r.idle2).toEqual({ state: 'idle', activeOrders: 0 });
  expect(r.srv).toEqual({ state: 'serving', activeOrders: 1 });
});

test('F3 SIM.reset() 无参仍全清 emp3 当日统计（新开局行为不变）', () => {
  const g = gameWithSaveAndEmp3();
  fabricateMorning(g);
  expect(morningDigest(g).ds.cookN).toBe(12);
  ev(g, 'SIM.reset()');
  const after = ev(g, `(function(){
    var e3 = GAME.state.sim2.emp3;
    return { ds: (e3.dayStats[214] || {})[1] || null, revHist: e3.revHist[1] || null };
  })()`);
  expect(after.ds).toBeNull();
  expect(after.revHist).toBeNull();
});

test('F4 无 sim 快照的旧档读入：emp3 当日统计同样保留', () => {
  const g = gameWithSaveAndEmp3();
  fabricateMorning(g);
  const payload = ev(g, 'twinSaveBuildPayload()');
  delete payload.sim; // 构造无 sim 快照的旧档
  const raw = JSON.stringify(payload);

  const g2 = gameWithSaveAndEmp3();
  put(g2, '__raw', raw);
  const r = ev(g2, 'twinSaveRestorePayload(JSON.parse(__raw))');
  expect(r.ok).toBe(true);
  const after = morningDigest(g2);
  expect(after.ds && after.ds.cookN).toBe(12);
  expect(after.chef.state).toBe('idle');
  expect(after.chef.activeOrders).toBe(0);
});
