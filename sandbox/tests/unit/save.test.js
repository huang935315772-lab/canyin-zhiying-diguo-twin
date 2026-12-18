/* twin 独立存档系统单测：save.js（新建）+ twinsave.js（复用）+ sim.js。
 * 用 harness 的 vm 沙箱加载 sandbox 模块源码，plain var、不用 window.* 全局；
 * localStorage 用内存 storage 注入（Node 侧对象经 put 进沙箱，或跨上下文
 * 用 JSON 字符串 + 沙箱内桩 storage 传递，避免跨 realm 对象问题）。
 * 开局固定值：68 家店、203 员工、14 部门、现金 ¥12,665,700、第 214 天。 */
import { test, expect } from 'vitest';
import fc from 'fast-check';
import { createGame, ev, put } from './harness.js';
import fs from 'node:fs';
import path from 'node:path';
import { runInContext } from 'node:vm';
import { fileURLToPath } from 'node:url';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
/* 按生产拼版清单加载：读 build-twin.mjs 的 BLOCKS，只取本套件需要的
 * sim/twinsave/save 并保持其在清单中的相对顺序。twinsave 曾漏出拼版
 * 清单，测试却手工加载它，于是生产 payload.twin 恒 null 而测试全绿；
 * 现在清单里没有 twinsave，测试就不会加载它，下面的防回归断言会红。 */
const BUILD_TWIN = [
  path.resolve(SB, '..', '..', 'twin-repo', 'scripts', 'build-twin.mjs'),
  path.resolve(SB, '..', 'scripts', 'build-twin.mjs'),
].find(f => fs.existsSync(f));
const PROD_FILES = BUILD_TWIN
  ? [...fs.readFileSync(BUILD_TWIN, 'utf8').matchAll(/file: 'sandbox\/([^']+)'/g)]
      .map(m => m[1])
  : [];
const SAVE_LOAD_ORDER = PROD_FILES.filter(f =>
  ['sim.js', 'twinsave.js', 'save.js'].includes(f));
const SAVE_SRC = fs.readFileSync(path.join(SB, 'save.js'), 'utf8');
/* v2.5：save.js 末尾的启动尾行是页面引导代码（由 twin.html 移入），在 vm 里加载
 * 即自启并以默认 storage（vm 里为 null）占住自动保存订阅，导致测试注入的
 * storage 再也绑不上（savedDay 停在 214，见下「自动保存」用例）。测试只加载
 * 库部分（与 v2.4 的加载语义一致），引导行为由浏览器实测覆盖。 */
const SAVE_LIB_SRC = SAVE_SRC.split('/* v2.5：以下启动尾行')[0];

function loadAll(g) {
  for (const f of SAVE_LOAD_ORDER) {
    const src = f === 'save.js'
      ? SAVE_LIB_SRC
      : fs.readFileSync(path.join(SB, f), 'utf8');
    runInContext(src, g, { filename: f });
  }
}

function freshGame() {
  const g = createGame();
  loadAll(g);
  return g;
}

/* 跨上下文恢复：只传存档 JSON 字符串，目标上下文内建桩 storage。 */
function freshGameWithRaw(raw) {
  const g = freshGame();
  put(g, '__raw', raw);
  ev(g, `globalThis.__st = {
    getItem: function (k) { return globalThis.__raw; },
    setItem: function (k, v) { globalThis.__raw = String(v); },
    removeItem: function (k) { globalThis.__raw = null; }
  };`);
  return g;
}

/* 同上下文内存 storage（Node 侧闭包，不用 this，跨 realm 调用安全）。 */
function memStorage() {
  const m = {};
  return {
    _map: m,
    getItem(k) { return k in m ? m[k] : null; },
    setItem(k, v) { m[k] = String(v); },
    removeItem(k) { delete m[k]; },
  };
}

/* 第一次写盘报配额错、之后成功（验证压缩重试路径）。 */
function flakyStorage() {
  const m = {};
  let failed = false;
  return {
    _map: m,
    getItem(k) { return k in m ? m[k] : null; },
    setItem(k, v) {
      if (!failed) {
        failed = true;
        const e = new Error('QuotaExceededError');
        e.name = 'QuotaExceededError';
        throw e;
      }
      m[k] = String(v);
    },
    removeItem(k) { delete m[k]; },
  };
}

/* 永远写满（验证配额耗尽时返回 ok:false，不抛错）。 */
function quotaStorage() {
  const m = {};
  return {
    _map: m,
    getItem(k) { return k in m ? m[k] : null; },
    setItem() {
      const e = new Error('QuotaExceededError');
      e.name = 'QuotaExceededError';
      throw e;
    },
    removeItem(k) { delete m[k]; },
  };
}

test('常量与键名：存档格式 1、游戏 v2.26、键 twin_save_v1（不用手机游戏的 3）', () => {
  const g = freshGame();
  expect(ev(g, 'TWIN_SAVE_FORMAT')).toBe(1);
  expect(ev(g, 'TWIN_GAME_VERSION')).toMatch(/^v\d+\.\d{2}$/); // 版本断言跟常量走
  expect(ev(g, 'TWIN_SAVE_KEY')).toBe('twin_save_v1');
});

test('boot 无档：种子开新局，现金/天数/门店/员工/审批/项目均为开局值，并写一份存档', () => {
  const g = freshGame();
  const st = memStorage();
  put(g, '__st', st);
  ev(g, `globalThis.__r = twinSaveBoot(__st);`);
  expect(ev(g, '__r.ok')).toBe(true);
  expect(ev(g, '__r.restored')).toBe(false);
  expect(ev(g, '__r.seeded')).toBe(true);
  expect(ev(g, '__r.format')).toBe(1);
  expect(ev(g, '__r.gameVersion')).toBe(ev(g, 'TWIN_GAME_VERSION'));
  expect(ev(g, '__r.savedDay')).toBe(214);
  expect(ev(g, 'GAME.state.money.cash')).toBe(12665700);
  expect(ev(g, 'GAME.state.time.day')).toBe(214);
  expect(ev(g, 'GAME.state.stores.total')).toBe(68);
  expect(ev(g, 'GAME.state.stores.gz')).toBe(8);
  expect(ev(g, 'EMP.length')).toBe(203);
  expect(ev(g, 'APPR.length')).toBe(40);
  expect(ev(g, 'XPROJ2.length')).toBe(6);
  expect(ev(g, 'DEPTS.length')).toBe(14);
  expect(ev(g, 'GAME.state.money.loan')).toBe(1800000);
  const raw = st._map['twin_save_v1'];
  expect(typeof raw).toBe('string');
  const p = JSON.parse(raw);
  expect(p.format).toBe(1);
  expect(p.gameVersion).toBe(ev(g, 'TWIN_GAME_VERSION'));
  expect(p.savedDay).toBe(214);
  expect(typeof p.savedAt).toBe('string');
  expect(p.savedAt.length).toBeGreaterThan(0);
  expect(p.game.money.cash).toBe(12665700);
  expect(p.game.time.day).toBe(214);
  expect(p.game.stores.total).toBe(68);
  expect(p.twin.employees.list.length).toBe(203);
  expect(p.sim.day).toBe(214);
  // 11 个域整体进存档
  ['time', 'money', 'stores', 'employees', 'depts', 'inventory', 'approvals', 'projects', 'cross', 'eco', 'plans']
    .forEach(k => expect(Object.prototype.hasOwnProperty.call(p.game, k)).toBe(true));
  // 最近一次保存信息可供设置页展示
  expect(ev(g, 'twinSaveLastInfo().gameVersion')).toBe(ev(g, 'TWIN_GAME_VERSION'));
  expect(ev(g, 'twinSaveLastInfo().savedDay')).toBe(214);
  expect(ev(g, 'twinSaveLastInfo().bytes')).toBeGreaterThan(100000);
});

test('保存→恢复：现金/天数/门店数/员工数/审批与项目状态全部一致，序号接续', () => {
  const a = freshGame();
  const st = memStorage();
  put(a, '__st', st);
  ev(a, `twinSaveBoot(__st);
    GAME.mut.money.earn(50000, '测试入账');
    GAME.mut.time.advanceDays(5);
    SIM.day = GAME.state.time.day; SIM.min = GAME.state.time.min;
    EMP[0].salary += 1000;
    APPR[0].status = '已批准';
    XPROJ2[0].tasks[0].pr = 60;
    globalThis.__plan = createPlan('广州', 2);
    approvePlanStage(__plan);
    advancePlan(__plan, 5);
    globalThis.__cash = GAME.state.money.cash;
    globalThis.__day = GAME.state.time.day;
    globalThis.__sal = EMP[0].salary;
    globalThis.__projPr = XPROJ2[0].tasks[0].pr;
    globalThis.__planCur = __plan.cur;
    twinSaveNow(__st);`);
  const raw = st._map['twin_save_v1'];
  const b = freshGameWithRaw(raw);
  ev(b, `globalThis.__r = twinSaveBoot(__st);`);
  expect(ev(b, '__r.ok')).toBe(true);
  expect(ev(b, '__r.restored')).toBe(true);
  expect(ev(b, '__r.seeded')).toBe(false);
  expect(ev(b, 'GAME.state.money.cash')).toBe(ev(a, '__cash'));
  expect(ev(b, 'GAME.state.time.day')).toBe(ev(a, '__day'));
  expect(ev(b, 'GAME.state.time.day')).toBe(219);
  expect(ev(b, 'GAME.state.stores.total')).toBe(68);
  expect(ev(b, 'GAME.state.stores.gz')).toBe(8);
  expect(ev(b, 'EMP.length')).toBe(203);
  expect(ev(b, 'EMP[0].salary')).toBe(ev(a, '__sal'));
  expect(ev(b, 'APPR[0].status')).toBe('已批准');
  expect(ev(b, 'APPR.length')).toBe(40);
  expect(ev(b, 'XPROJ2[0].tasks[0].pr')).toBe(60);
  expect(ev(b, 'XPROJ2.length')).toBe(6);
  expect(ev(b, 'PLANS.length')).toBe(1);
  expect(ev(b, 'PLANS[0].city')).toBe('广州');
  expect(ev(b, 'PLANS[0].cur')).toBe(ev(a, '__planCur'));
  // 序号接续：新审批编号不与旧的撞号
  expect(ev(b, `newAppr('付款申请', '运营管理中心', '王磊', 1000, '测试', '测试').id`)).toBe(41);
});

test('缺字段旧档：删 twin/sim/cross/eco/employees 后读入，缺失域种子补齐、其他域不丢', () => {
  const a = freshGame();
  const st = memStorage();
  put(a, '__st', st);
  ev(a, `twinSaveBoot(__st);
    GAME.mut.money.earn(12345, '测试入账');
    GAME.mut.time.advanceDays(2);
    SIM.day = GAME.state.time.day;
    twinSaveNow(__st);`);
  const p = JSON.parse(st._map['twin_save_v1']);
  delete p.twin;
  delete p.sim;
  delete p.game.cross;
  delete p.game.eco;
  delete p.game.employees;
  const b = freshGameWithRaw(JSON.stringify(p));
  ev(b, `globalThis.__r = twinSaveBoot(__st);`);
  expect(ev(b, '__r.ok')).toBe(true);
  expect(ev(b, '__r.restored')).toBe(true);
  expect(ev(b, '__r.partial')).toBe(true);
  expect(ev(b, 'GAME.state.money.cash')).toBe(12665700 + 12345);
  expect(ev(b, 'GAME.state.time.day')).toBe(216);
  expect(ev(b, 'GAME.state.stores.total')).toBe(68);
  expect(ev(b, 'EMP.length')).toBe(203); // 种子补齐
  expect(ev(b, 'APPR.length')).toBe(40);
  expect(ev(b, 'XPROJ2.length')).toBe(6);
  expect(ev(b, 'LIFE.feed.length')).toBe(0); // 种子生态
  expect(ev(b, 'SIM.day')).toBe(216); // 无 SIM 快照时按 GAME 时钟重建
});

test('老档无 byCity：读档时按门店表重建补齐，门店/总数/gz 不丢（v2.4 读档层）', () => {
  // 先写一份真实新档，再删 byCity 模拟 format 1 老档（store 层用例见 store.test.js）
  const a = freshGame();
  const st = memStorage();
  put(a, '__st', st);
  ev(a, `twinSaveBoot(__st);`);
  const p = JSON.parse(st._map['twin_save_v1']);
  expect(p.game.stores.byCity).toBeDefined(); // 新档自带 byCity
  delete p.game.stores.byCity;
  const b = freshGameWithRaw(JSON.stringify(p));
  ev(b, `globalThis.__r = twinSaveBoot(__st);`);
  expect(ev(b, '__r.ok')).toBe(true);
  expect(ev(b, '__r.restored')).toBe(true);
  // 门店表是唯一事实源：沙箱桩只有 1 家广州店，各城快照全 0
  expect(ev(b, `GAME.state.stores.byCity`)).toEqual({ '深圳': 0, '成都': 0, '上海': 0, '北京': 0, '杭州': 0 });
  expect(ev(b, 'GAME.state.stores.total')).toBe(68);
  expect(ev(b, 'GAME.state.stores.gz')).toBe(8);
  expect(ev(b, 'GAME.state.stores.list.length')).toBe(1);
  expect(ev(b, `GAME.state.stores.list[0].city`)).toBe('广州');
  expect(ev(b, `GAME.sel.ourStoreCountByCity('广州')`)).toBe(8); // 广州仍走 gz
  expect(ev(b, `GAME.sel.ourStoreCountByCity('成都')`)).toBe(0);
});

test('版本号不符：format=99 仍尽力恢复已知域并标 partial', () => {
  const a = freshGame();
  const st = memStorage();
  put(a, '__st', st);
  ev(a, `twinSaveBoot(__st);
    GAME.mut.money.earn(7777, '测试入账');
    twinSaveNow(__st);`);
  const p = JSON.parse(st._map['twin_save_v1']);
  p.format = 99;
  p.gameVersion = 'v9.9';
  const b = freshGameWithRaw(JSON.stringify(p));
  ev(b, `globalThis.__r = twinSaveBoot(__st);`);
  expect(ev(b, '__r.ok')).toBe(true);
  expect(ev(b, '__r.restored')).toBe(true);
  expect(ev(b, '__r.partial')).toBe(true);
  expect(ev(b, 'GAME.state.money.cash')).toBe(12665700 + 7777);
  expect(ev(b, 'EMP.length')).toBe(203);
});

test('损坏存档：非法 JSON 与空档都种子开新局，不抛错', () => {
  const g1 = freshGameWithRaw('not json{');
  ev(g1, `globalThis.__r = twinSaveBoot(__st);`);
  expect(ev(g1, '__r.ok')).toBe(true);
  expect(ev(g1, '__r.restored')).toBe(false);
  expect(ev(g1, '__r.seeded')).toBe(true);
  expect(ev(g1, 'EMP.length')).toBe(203);
  expect(ev(g1, 'GAME.state.money.cash')).toBe(12665700);
  const g2 = freshGame();
  const st = memStorage();
  put(g2, '__st', st);
  ev(g2, `globalThis.__r = twinSaveBoot(__st);`);
  expect(ev(g2, '__r.restored')).toBe(false);
  expect(ev(g2, '__r.seeded')).toBe(true);
});

test('money.loans（并行工作流新增字段）自动进存档并恢复', () => {
  const a = freshGame();
  const st = memStorage();
  put(a, '__st', st);
  ev(a, `twinSaveBoot(__st);
    GAME.state.money.loans = [{ id: 'L1', amount: 500000, rate: 0.0385, borrowedDay: 214, dueDay: 244 }];
    GAME.state.money.cash += 500000;
    twinSaveNow(__st);`);
  const raw = st._map['twin_save_v1'];
  expect(JSON.parse(raw).game.money.loans.length).toBe(1);
  const b = freshGameWithRaw(raw);
  ev(b, `twinSaveBoot(__st);`);
  expect(ev(b, 'GAME.state.money.loans.length')).toBe(1);
  expect(ev(b, 'GAME.state.money.loans[0].amount')).toBe(500000);
  expect(ev(b, 'GAME.state.money.loans[0].rate')).toBe(0.0385);
  expect(ev(b, 'GAME.state.money.loans[0].borrowedDay')).toBe(214);
  expect(ev(b, 'GAME.state.money.cash')).toBe(12665700 + 500000);
});

test('经营贷 op385 台账：保存→恢复后台账、余额、lastInterestDay 一致，次日利息正常计、还款优先抵台账', () => {
  const a = freshGame();
  const st = memStorage();
  put(a, '__st', st);
  ev(a, `twinSaveBoot(__st);
    GAME.mut.money.borrowOp385(50000);
    globalThis.__cash0 = GAME.state.money.cash;
    twinSaveNow(__st);`);
  const p = JSON.parse(st._map['twin_save_v1']);
  expect(p.game.money.loans.length).toBe(1);
  expect(p.game.money.loans[0].kind).toBe('op385');
  expect(p.game.money.loans[0].id).toBe('op385-1');
  expect(p.twin.loans.length).toBe(1);
  expect(p.twin.loans[0].balance).toBe(50000);
  expect(p.twin.loans[0].lastInterestDay).toBe(214);
  const b = freshGameWithRaw(st._map['twin_save_v1']);
  ev(b, `globalThis.__r = twinSaveBoot(__st);`);
  expect(ev(b, '__r.restored')).toBe(true);
  expect(ev(b, 'GAME.state.money.loans.length')).toBe(1);
  expect(ev(b, 'GAME.state.money.loans[0].kind')).toBe('op385');
  expect(ev(b, 'GAME.state.money.loans[0].id')).toBe('op385-1');
  expect(ev(b, 'GAME.state.money.loans[0].principal')).toBe(50000);
  expect(ev(b, 'GAME.state.money.loans[0].balance')).toBe(50000);
  expect(ev(b, 'GAME.state.money.loans[0].rate')).toBe(0.0385);
  expect(ev(b, 'GAME.state.money.loans[0].takenDay')).toBe(214);
  expect(ev(b, 'GAME.state.money.loans[0].lastInterestDay')).toBe(214);
  expect(ev(b, 'GAME.sel.op385Balance()')).toBe(50000);
  expect(ev(b, 'GAME.sel.op385DailyInterest()')).toBe(5);
  // 次日利息正常计：推进 1 天 → 计息 5 元，现金扣 5，余额不变
  ev(b, `GAME.mut.time.advanceDays(1);`);
  expect(ev(b, 'GAME.mut.money.accrueOp385Interest()')).toBe(5);
  expect(ev(b, 'GAME.state.money.loans[0].balance')).toBe(50000);
  expect(ev(b, 'GAME.state.money.loans[0].lastInterestDay')).toBe(215);
  expect(ev(b, 'GAME_CASH')).toBe(ev(a, '__cash0') - 5);
  expect(ev(b, 'GAME.mut.money.accrueOp385Interest()')).toBe(0); // 同一天不重复计
  // 还款优先抵台账
  ev(b, `GAME.mut.money.repay(20000);`);
  expect(ev(b, 'GAME.state.money.loans[0].balance')).toBe(30000);
  expect(ev(b, 'GAME.sel.op385Balance()')).toBe(30000);
});

test('台账回退：game.money.loans 缺失时用 twin.loans 补齐', () => {
  const a = freshGame();
  const st = memStorage();
  put(a, '__st', st);
  ev(a, `twinSaveBoot(__st);
    GAME.mut.money.borrowOp385(50000);
    twinSaveNow(__st);`);
  const p = JSON.parse(st._map['twin_save_v1']);
  delete p.game.money.loans; // 模拟只有 twin 快照带台账的档
  expect(p.twin.loans.length).toBe(1);
  const b = freshGameWithRaw(JSON.stringify(p));
  ev(b, `globalThis.__r = twinSaveBoot(__st);`);
  expect(ev(b, '__r.restored')).toBe(true);
  expect(ev(b, 'GAME.state.money.loans.length')).toBe(1);
  expect(ev(b, 'GAME.state.money.loans[0].balance')).toBe(50000);
  expect(ev(b, 'GAME.state.money.loans[0].lastInterestDay')).toBe(214);
  expect(ev(b, 'GAME.sel.op385Balance()')).toBe(50000);
  ev(b, `GAME.mut.time.advanceDays(1);`);
  expect(ev(b, 'GAME.mut.money.accrueOp385Interest()')).toBe(5);
});

test('旧档无台账：game.money 与 twin 都没有 loans 时台账为空，不凭空造贷款', () => {
  const a = freshGame();
  const st = memStorage();
  put(a, '__st', st);
  ev(a, `twinSaveBoot(__st);
    GAME.mut.money.borrowOp385(50000);
    twinSaveNow(__st);`);
  const p = JSON.parse(st._map['twin_save_v1']);
  delete p.game.money.loans;
  delete p.twin.loans; // 模拟 twin 快照时代之前的旧档
  const b = freshGameWithRaw(JSON.stringify(p));
  ev(b, `globalThis.__r = twinSaveBoot(__st);`);
  expect(ev(b, '__r.restored')).toBe(true);
  expect(ev(b, 'GAME.state.money.loans.length')).toBe(0);
  expect(ev(b, 'GAME.sel.op385Balance()')).toBe(0);
  expect(ev(b, 'GAME.mut.money.accrueOp385Interest()')).toBe(0);
  expect(ev(b, 'GAME.state.money.cash')).toBe(12665700 + 50000); // 借到的现金仍在（game.money 整体恢复）
});

test('SIM 状态：待执行事件/日志/今日累计保存→恢复一致，恢复后事件仍能触发', () => {
  const a = freshGame();
  const st = memStorage();
  put(a, '__st', st);
  ev(a, `twinSaveBoot(__st);
    SIM.reset(); SIM.bind();
    SIM.schedule({ day: 216, min: 540, kind: 'payday', label: '发薪日' });
    SIM.schedule({ day: 215, min: 600, kind: 'visit', payload: { store: '天河城店', health: 88 }, label: '巡店回访：天河城店' });
    SIM.log('测试', '存档前日志');
    SIM.today.orders = 42; SIM.today.rev = 1386;
    globalThis.__q0 = SIM.queue.length;
    globalThis.__log0 = SIM.logArr.length;
    twinSaveNow(__st);`);
  const raw = st._map['twin_save_v1'];
  const b = freshGameWithRaw(raw);
  ev(b, `globalThis.__r = twinSaveBoot(__st);`);
  expect(ev(b, '__r.restored')).toBe(true);
  expect(ev(b, 'SIM.queue.length')).toBe(ev(a, '__q0'));
  expect(ev(b, `SIM.peekQueue(8).map(e => e.kind).sort().join(',')`)).toBe('payday,visit');
  expect(ev(b, 'SIM.today.orders')).toBe(42);
  expect(ev(b, 'SIM.today.rev')).toBe(1386);
  expect(ev(b, 'SIM.logArr.length')).toBe(ev(a, '__log0'));
  expect(ev(b, `SIM.logArr.some(x => x.kind === '测试')`)).toBe(true);
  expect(ev(b, 'SIM.day')).toBe(214);
  expect(ev(b, 'SIM.min')).toBe(630);
  // 快进到第 215 天 10:00：visit 事件触发出队，payday（第 216 天）仍在队
  ev(b, 'SIM.tick(1410)');
  expect(ev(b, `SIM.queue.some(e => e.kind === 'visit')`)).toBe(false);
  expect(ev(b, `SIM.queue.some(e => e.kind === 'payday')`)).toBe(true);
});

test('自动保存：推进 1 天存一次，分钟推进不存', () => {
  const a = freshGame();
  const st = memStorage();
  put(a, '__st', st);
  ev(a, `twinSaveBoot(__st); twinSaveInstallAuto(__st);`);
  const raw0 = st._map['twin_save_v1'];
  ev(a, `GAME.mut.time.advanceMinutes(30);`);
  expect(st._map['twin_save_v1']).toBe(raw0);
  ev(a, `GAME.mut.time.advanceDays(1);`);
  expect(JSON.parse(st._map['twin_save_v1']).savedDay).toBe(215);
  expect(st._map['twin_save_v1']).not.toBe(raw0);
  ev(a, `GAME.mut.time.advanceMinutes(60);`);
  expect(JSON.parse(st._map['twin_save_v1']).savedDay).toBe(215);
  ev(a, `GAME.mut.time.advanceDays(1);`);
  expect(JSON.parse(st._map['twin_save_v1']).savedDay).toBe(216);
});

test('手动保存 twinSaveManual：返回 ok，含天数/字节/版本号', () => {
  const g = freshGame();
  const st = memStorage();
  put(g, '__st', st);
  ev(g, `twinSaveBoot(__st); globalThis.__w = twinSaveManual(__st);`);
  expect(ev(g, '__w.ok')).toBe(true);
  expect(ev(g, '__w.day')).toBe(214);
  expect(ev(g, '__w.format')).toBe(1);
  expect(ev(g, '__w.gameVersion')).toBe(ev(g, 'TWIN_GAME_VERSION'));
  expect(ev(g, '__w.bytes')).toBeGreaterThan(100000);
});

test('配额：第一次写满时压缩重试，成功则 ok 且 compacted', () => {
  const g = freshGame();
  const st = flakyStorage();
  put(g, '__st', st);
  ev(g, `globalThis.__r = twinSaveBoot(__st);`);
  expect(ev(g, '__r.ok')).toBe(true);
  expect(ev(g, '__r.seeded')).toBe(true);
  expect(ev(g, '__r.saved.ok')).toBe(true);
  expect(ev(g, '__r.saved.compacted')).toBe(true);
  expect(typeof st._map['twin_save_v1']).toBe('string');
  expect(JSON.parse(st._map['twin_save_v1']).format).toBe(1);
});

test('配额：始终写满则返回 ok:false quota:true，不抛错，内存状态不受影响', () => {
  const g = freshGame();
  const st = quotaStorage();
  put(g, '__st', st);
  ev(g, `twinSaveBoot(__st); globalThis.__w = twinSaveNow(__st);`);
  expect(ev(g, '__w.ok')).toBe(false);
  expect(ev(g, '__w.quota')).toBe(true);
  expect(ev(g, 'EMP.length')).toBe(203);
  expect(ev(g, 'GAME.state.money.cash')).toBe(12665700);
});

test('压缩后恢复仍可用：业务状态不少，可再生字段按级裁剪', () => {
  const a = freshGame();
  const st = memStorage();
  put(a, '__st', st);
  ev(a, `twinSaveBoot(__st);
    LIFE.feed = Array.from({length: 40}, (_, i) => ({ day: 214, time: '10:30', dept: '运营管理中心', actor: '王建国', text: '动态 ' + i, kind: '经营' }));
    EMP[0].salary = 99999;
    twinSaveSync({ day: 214 });
    globalThis.__c = twinSaveCompactPayload(twinSaveBuildPayload(), true);
    globalThis.__p = twinSaveBuildPayload();
    twinSaveCompactPayload(__p, true);
    globalThis.__w = (function () { try { __st.setItem('twin_save_v1', JSON.stringify(__p)); return { ok: true }; } catch (e) { return { ok: false }; } })();`);
  expect(ev(a, '__w.ok')).toBe(true);
  expect(ev(a, '__c.ok')).toBe(true);
  expect(ev(a, '__c.after')).toBeLessThan(ev(a, '__c.before'));
  const b = freshGameWithRaw(st._map['twin_save_v1']);
  ev(b, `twinSaveBoot(__st);`);
  expect(ev(b, 'EMP.length')).toBe(203);
  expect(ev(b, 'EMP[0].salary')).toBe(99999);
  expect(ev(b, 'APPR.length')).toBe(40);
  expect(ev(b, 'LIFE.feed.length')).toBeLessThanOrEqual(5);
});

test('twin 缺失时从 game 现场拼 twin 恢复，扩张 dyn 挂回', () => {
  const a = freshGame();
  const st = memStorage();
  put(a, '__st', st);
  ev(a, `twinSaveBoot(__st);
    globalThis.__plan = createPlan('广州', 10);
    approvePlanStage(__plan);
    twinSaveNow(__st);`);
  const p = JSON.parse(st._map['twin_save_v1']);
  delete p.twin;
  const b = freshGameWithRaw(JSON.stringify(p));
  ev(b, `globalThis.__r = twinSaveBoot(__st);`);
  expect(ev(b, '__r.ok')).toBe(true);
  expect(ev(b, '__r.restored')).toBe(true);
  expect(ev(b, 'PLANS.length')).toBe(1);
  expect(ev(b, 'typeof PLANS[0].stages[2].dyn')).toBe('function');
  expect(ev(b, 'PLANS[0].stages[2].dyn(10)')).toBe(5);
  expect(ev(b, 'EMP.length')).toBe(203);
  expect(ev(b, 'APPR.length')).toBe(40);
});

test('体积：种子存档远小于 localStorage 5MB', () => {
  const g = freshGame();
  const st = memStorage();
  put(g, '__st', st);
  ev(g, `twinSaveBoot(__st);`);
  const bytes = ev(g, 'twinSavePayloadBytes(twinSaveBuildPayload())');
  expect(bytes).toBeGreaterThan(100000);
  expect(bytes).toBeLessThan(5 * 1024 * 1024);
  expect(st._map['twin_save_v1'].length).toBeLessThan(5 * 1024 * 1024);
});

test('属性测试：任意天数/现金/贷款数组保存→恢复一致', () => {
  fc.assert(fc.property(
    fc.integer({ min: 1, max: 365 }),
    fc.integer({ min: 0, max: 10000000 }),
    fc.array(fc.record({ id: fc.string({ minLength: 1, maxLength: 6 }), amount: fc.integer({ min: 0, max: 1000000 }) }), { maxLength: 3 }),
    (day, cash, loans) => {
      const a = freshGame();
      const st = memStorage();
      put(a, '__st', st);
      put(a, '__day', day);
      put(a, '__cash', cash);
      put(a, '__loans', loans);
      ev(a, `twinSaveBoot(__st);
        GAME.state.time.day = __day; SIM.day = __day;
        GAME.state.money.cash = __cash;
        GAME.state.money.loans = JSON.parse(JSON.stringify(__loans));
        twinSaveNow(__st);`);
      const raw = st._map['twin_save_v1'];
      const b = freshGameWithRaw(raw);
      ev(b, `twinSaveBoot(__st);`);
      return ev(b, 'GAME.state.time.day') === day &&
        ev(b, 'GAME.state.money.cash') === cash &&
        ev(b, 'JSON.stringify(GAME.state.money.loans)') === JSON.stringify(loans) &&
        ev(b, 'EMP.length') === 203 && ev(b, 'APPR.length') === 40;
    }), { numRuns: 8 });
});

/* ---- v1.1 回归：核发防重 / 存款不双算 / 税务与五险一金进存档 ---- */
test('核发防重：同一自然月第二次核发被拒绝且现金不动', () => {
  const g = freshGame();
  const st = memStorage();
  put(g, '__st', st);
  ev(g, `twinSaveBoot(__st); GAME.mut.money.earn(10000000, '测试注资');`);
  const cash0 = ev(g, 'GAME.state.money.cash');
  expect(ev(g, 'SIM.disbursePayroll().ok')).toBe(true);
  const cash1 = ev(g, 'GAME.state.money.cash');
  expect(cash1).toBeLessThan(cash0);
  const r2 = ev(g, 'SIM.disbursePayroll()');
  expect(r2.ok).toBe(false);
  expect(r2.already).toBe(true);
  expect(ev(g, 'GAME.state.money.cash')).toBe(cash1);
});

test('核发不重复记员工存款：核发前后员工存款总额不变（存款只由 life 月循环记）', () => {
  const g = freshGame();
  const st = memStorage();
  put(g, '__st', st);
  ev(g, `twinSaveBoot(__st); GAME.mut.money.earn(10000000, '测试注资');`);
  const dep0 = ev(g, 'SIM.data.emps().reduce((n, e) => n + (e.deposit || 0), 0)');
  expect(ev(g, 'SIM.disbursePayroll().ok')).toBe(true);
  const dep1 = ev(g, 'SIM.data.emps().reduce((n, e) => n + (e.deposit || 0), 0)');
  expect(dep1).toBe(dep0);
});

test('税务与五险一金进存档：保存→恢复后税单与核发标记不丢；老存档缺失时给默认值', () => {
  const g = freshGame();
  const st = memStorage();
  put(g, '__st', st);
  ev(g, `twinSaveBoot(__st);
    SIM.tax.pendingReturns.push({ id: 'VAT-2026-11', kind: 'vat', freq: '月报', title: '增值税及附加', period: '2026年11月', dueDay: 229, taxDue: 123456, vatDue: 110000, surtaxTotal: 13456, detail: '测', status: '待申报', base: { rev: 1000000, food: 100000, rent: 50000, labor: 80000, util: 60000, days: 30 } });
    SIM.tax.accruedMonth = { rev: 111, food: 22, rent: 33, labor: 44, util: 55, days: 3 };
    SIM.tax.carryoverCredit = 777;
    SIM.benefits.lastDisburseDay = 214; SIM.benefits.paidTotal = 999999;
    globalThis.__p = twinSaveBuildPayload();`);
  const p = JSON.parse(ev(g, 'JSON.stringify(__p)'));
  expect(p.format).toBe(1);
  expect(p.sim.tax.pendingReturns.length).toBe(1);
  expect(p.sim.tax.pendingReturns[0].id).toBe('VAT-2026-11');
  expect(p.sim.tax.carryoverCredit).toBe(777);
  expect(p.sim.benefits.lastDisburseDay).toBe(214);
  // 跨上下文恢复
  const b = freshGameWithRaw(JSON.stringify(p));
  ev(b, `globalThis.__p2 = JSON.parse(__raw); twinSaveBoot(__st); twinSaveRestorePayload(__p2);`);
  expect(ev(b, 'SIM.tax.pendingReturns.length')).toBe(1);
  expect(ev(b, 'SIM.tax.pendingReturns[0].taxDue')).toBe(123456);
  expect(ev(b, 'SIM.tax.accruedMonth.rev')).toBe(111);
  expect(ev(b, 'SIM.tax.carryoverCredit')).toBe(777);
  expect(ev(b, 'SIM.benefits.lastDisburseDay')).toBe(214);
  expect(ev(b, 'SIM.benefits.paidTotal')).toBe(999999);
  // 老存档（v1.0，无 sim.tax / sim.benefits）：恢复不抛错，保留默认值
  delete p.sim.tax; delete p.sim.benefits;
  const c = freshGameWithRaw(JSON.stringify(p));
  ev(c, `globalThis.__p3 = JSON.parse(__raw); twinSaveBoot(__st); twinSaveRestorePayload(__p3);`);
  expect(ev(c, 'SIM.tax.pendingReturns.length')).toBe(0);
  expect(ev(c, 'SIM.benefits.lastDisburseDay')).toBe(-1);
});

test('防回归：生产清单含 twinsave 且在 save 之前，payload.twin 非 null、dyn 挂回', () => {
  expect(BUILD_TWIN).toBeTruthy();
  const ti = PROD_FILES.indexOf('twinsave.js');
  const si = PROD_FILES.indexOf('save.js');
  expect(ti).toBeGreaterThanOrEqual(0);
  expect(si).toBeGreaterThan(ti);
  expect(SAVE_LOAD_ORDER).toEqual(['sim.js', 'twinsave.js', 'save.js']);
  const a = freshGame();
  const st = memStorage();
  put(a, '__st', st);
  ev(a, `twinSaveBoot(__st);
    globalThis.__plan = createPlan('广州', 10);
    approvePlanStage(__plan);
    twinSaveNow(__st);`);
  const p = JSON.parse(st._map['twin_save_v1']);
  expect(p.twin).not.toBeNull();
  expect(p.twin.employees.list.length).toBe(203);
  expect(p.twin.plans.length).toBe(1);
  const b = freshGameWithRaw(JSON.stringify(p));
  ev(b, `globalThis.__r = twinSaveBoot(__st);`);
  expect(ev(b, '__r.ok')).toBe(true);
  expect(ev(b, 'PLANS.length')).toBe(1);
  expect(ev(b, 'typeof PLANS[0].stages[2].dyn')).toBe('function');
  expect(ev(b, 'PLANS[0].stages[2].dyn(10)')).toBe(5);
});

test('深裁豁免只给白名单台账：未知 cross entries 封顶，已登记不预截', () => {
  const g = freshGame();
  const r = JSON.parse(ev(g, `JSON.stringify((function () {
    var root = { game: { cross: {
      unknownLedger: { entries: new Array(20005).fill(1) },
      inv358: { entries: new Array(20005).fill(1) },
      tax367: { entries: new Array(20005).fill(1) }
    } } };
    Object.defineProperty(root.game.cross, '__proto__', {
      value: { entries: new Array(20005).fill(1) },
      enumerable: true, configurable: true, writable: true });
    root.game.cross['constructor'] = { entries: new Array(20005).fill(1) };
    var trimmed = _saveTrimDeep(root);
    return {
      trimmed: trimmed,
      unknown: root.game.cross.unknownLedger.entries.length,
      inv358: root.game.cross.inv358.entries.length,
      tax367: root.game.cross.tax367.entries.length,
      proto: Object.prototype.hasOwnProperty.call(root.game.cross, '__proto__')
        ? root.game.cross['__proto__'].entries.length : -1,
      ctor: Object.prototype.hasOwnProperty.call(root.game.cross, 'constructor')
        ? root.game.cross['constructor'].entries.length : -1
    };
  })())`));
  expect(r.unknown).toBe(20000);
  expect(r.inv358).toBe(20005);
  expect(r.tax367).toBe(20005);
  /* 原型键被深裁剥掉（-1）或至少封顶，绝不豁免 */
  expect(r.proto === -1 || r.proto === 20000).toBe(true);
  expect(r.ctor === -1 || r.ctor === 20000).toBe(true);
});

/* 三方一致性（v3.97 深查）：恢复清单（save.js 逐格 Restore 登记）
 * ↔ 深裁豁免白名单（_SAVE_ENTRIES_EXEMPT）↔ chain 模块文件。
 * 历史漏登记：chain384a/b 曾两处都漏（v3.85 才补），读档不清洗、
 * 两万假 entries 能挤掉真记录。此断言让新 chain 模块只要漏登记
 * 任意一处就红，不再靠深查人工发现。 */
test('三方一致：chain 模块 ↔ 恢复清单 ↔ 深裁豁免白名单', () => {
  const exemptBlock = SAVE_SRC.match(/var _SAVE_ENTRIES_EXEMPT = \{([\s\S]*?)\};/);
  expect(exemptBlock, 'save.js 应有 _SAVE_ENTRIES_EXEMPT 白名单').toBeTruthy();
  const exempt = [...exemptBlock[1].matchAll(/([A-Za-z0-9_]+): 1/g)].map(m => m[1]);
  const restoreKeys = [...SAVE_SRC.matchAll(/_saveClone\(g\.cross\.([A-Za-z0-9_]+)\)/g)]
    .map(m => m[1]);
  const forceKeys = [...SAVE_SRC.matchAll(
    /_saveForceSubkey\(GAME\.state\.cross, g && g\.cross, '([A-Za-z0-9_]+)'\)/g)]
    .map(m => m[1]);
  const chainModules = fs.readdirSync(SB)
    .filter(f => /^chain\d+[ab]?\.js$/.test(f))
    .map(f => f.slice(0, -3))
    .sort();
  expect(chainModules.length).toBeGreaterThan(0);
  /* 恢复清单内部：每格 Restore 与兜底 _saveForceSubkey 同键、无重复登记 */
  expect([...forceKeys].sort()).toEqual([...restoreKeys].sort());
  expect(new Set(restoreKeys).size).toBe(restoreKeys.length);
  expect(new Set(exempt).size).toBe(exempt.length);
  /* 白名单每一项都已在恢复清单登记（白名单注释的承诺） */
  expect(exempt.filter(k => !restoreKeys.includes(k)),
    '豁免白名单有未登记恢复清单的台账').toEqual([]);
  /* chain 三方集合相等：模块文件 = 白名单 chain 项 = 恢复清单 chain 项 */
  expect(exempt.filter(k => k.startsWith('chain')).sort(),
    '豁免白名单 chain 项与 chain 模块文件不一致').toEqual(chainModules);
  expect(restoreKeys.filter(k => k.startsWith('chain')).sort(),
    '恢复清单 chain 项与 chain 模块文件不一致').toEqual(chainModules);
  /* 每个 chain 模块确实定义同名 Restore、挂同名 cross 台账、清洗 entries；
   * 恢复清单确实以同名键调用该 Restore（不是只登记了键名） */
  for (const k of chainModules) {
    const src = fs.readFileSync(path.join(SB, k + '.js'), 'utf8');
    expect(src.includes(`function ${k}Restore(`),
      `${k}.js 应定义 ${k}Restore`).toBe(true);
    expect(src.includes(`cross.${k}`),
      `${k}.js 应挂 GAME.state.cross.${k}`).toBe(true);
    expect(/\bentries\b/.test(src),
      `${k}.js 台账应有 entries（豁免预截断的前提）`).toBe(true);
    const callRe = new RegExp(
      `typeof ${k}Restore === 'function'\\) ${k}Restore\\(g && g\\.cross \\? ` +
      `_saveClone\\(g\\.cross\\.${k}\\)`);
    expect(callRe.test(SAVE_SRC),
      `恢复清单应以 g.cross.${k} 调用 ${k}Restore`).toBe(true);
  }
});
