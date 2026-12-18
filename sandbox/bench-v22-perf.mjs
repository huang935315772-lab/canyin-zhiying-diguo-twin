/* v2.2 性能预算专项测量脚本（2026-12-11）。
 * 用法：node bench-v22-perf.mjs [out.json]
 * 三档口径（均为 68 家店总量、种子 42、从第 214 天起、预热 1 天后测第 2 天）：
 *   A lean   ：sim.js 单文件 + 空 EMP/DEPT + SIM_V1_FALLBACK（sim-perf.test.js mkLean 同构）
 *   B bench  ：sim.js 单文件 + 188 员工/13 部门（bench-sim.mjs mkWorld 同构，无 cust2）
 *   C full   ：GAME 全栈世界（createEmp3World 扩展为 8 家详细店 + 60 家聚合店，
 *              cust2 + emp3 + delivery + ledger + rivals/dishes/citystats 均加载）
 * 每档 11 个新鲜世界各测 1 天，报中位数/p25/p75/min/max + 稳定操作计数
 * （lastSettle 订单数/营收、到店顾客数），并对 full 档做分项热点剖析
 * （包装 SIM._flowAll / cust2DemandSlice / SIM._custTick / SIM.settleDay /
 *  SIM._onDayBoundary / SIM.runDue / emp3AssignCook 等计时累加）。
 * 共享 VM 抗抖动：新鲜世界隔离 JIT/GC 状态、中位数口径、同时记录操作计数；
 * 绝对毫秒数只在同机同脚本内可比。 */
import { createContext, runInContext } from 'node:vm';
import { performance } from 'node:perf_hooks';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { fileURLToPath } from 'node:url';
import { createEmp3World, createFull68World } from './tests/unit/sim2-shadow.js';

const DIR = path.dirname(fileURLToPath(import.meta.url));
const SIM_SRC = fs.readFileSync(path.join(DIR, 'sim.js'), 'utf8');
const CUST2_SRC = fs.readFileSync(path.join(DIR, 'customer', 'cust2.js'), 'utf8');
const ev = (g, code) => runInContext(code, g);

function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = a + 0x6D2B79F5 | 0;
    let t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}

/* ---- A lean：sim-perf.test.js mkLean 同构 ---- */
function mkLean(n) {
  const stores = [];
  for (let i = 1; i <= n; i++) {
    stores.push({
      id: i, name: i === 1 ? '天河城店' : '门店' + i, city: '广州', zone: '天河区',
      seats: 32 + ((i * 37) % 33), staff: 6 + ((i * 53) % 8),
      area: 180 + ((i * 91) % 161), health: 75 + ((i * 29) % 21), mgr: '陈晨',
    });
  }
  const ctx = {
    console, performance, gDay: 214, gMin: 630, GAME_CASH: 265700, GAME_LOAN: 1800000,
    BIZ: {
      storesX: stores,
      inv: [['青菜（时令）', '390 斤', '260 斤', 1.5, '告急'], ['五花肉（冷鲜）', '1,240 斤', '186 斤', 6.7, '正常']],
      pos: [['PO-2026-0901', '白云肉联食品', '肉类', 28600, '已发货']],
    },
    DEPTS: [], EMP: [], XTASK: [], APPR: [],
  };
  createContext(ctx);
  runInContext(SIM_SRC, ctx, { filename: 'sim.js' });
  ev(ctx, 'SIM_V1_FALLBACK = true;');
  ev(ctx, 'SIM.reset(); SIM.bind();');
  return ctx;
}

/* ---- B bench：bench-sim.mjs mkWorld 同构 ---- */
function mkBench(n) {
  const r = mulberry32(20260202);
  const stores = [];
  for (let i = 0; i < n; i++) {
    stores.push({
      id: i + 1, name: i === 0 ? '天河城店' : '门店' + (i + 1),
      city: '广州', zone: '天河区',
      seats: 32 + Math.floor(r() * 33), staff: 6 + Math.floor(r() * 8),
      area: 180 + Math.floor(r() * 161), health: 75 + Math.floor(r() * 21), mgr: '陈晨',
    });
  }
  const depts = ['ceo', 'ops', 'scm', 'mkt', 'fin', 'hr', 'it', 'exp', 'qa', 'law', 'aud', 'str', 'cs']
    .map((id, i) => ({ id, name: '部门' + id, lead: '总监' + i, hc: 10, budget: 100, used: 50 + Math.floor(r() * 40), eff: 85 }));
  const emps = [];
  for (let i = 0; i < 188; i++) {
    emps.push({
      id: i + 1, name: '员工' + (i + 1), dept: depts[i % 13].id, pos: '岗位', level: i < 26 ? '经理' : '中级',
      ability: 55 + Math.floor(r() * 40), perf: 60 + Math.floor(r() * 35),
      potential: r() < 0.2 ? '高' : '中', salary: 8000 + Math.floor(r() * 8000),
      workload: 85 + Math.floor(r() * 35), mood: 70, stress: 45, energy: 80, satisfaction: 75,
      reputation: 70, state: '工作中', trainDue: 0, leaveDays: 0,
    });
  }
  const ctx = {
    console, performance, gDay: 214, gMin: 630, GAME_CASH: 265700, GAME_LOAN: 1800000,
    BIZ: {
      storesX: stores,
      inv: [['青菜（时令）', '390 斤', '260 斤', 1.5, '告急'], ['五花肉（冷鲜）', '1,240 斤', '186 斤', 6.7, '正常']],
      pos: [['PO-2026-0901', '白云肉联食品', '肉类', 28600, '已发货']],
    },
    DEPTS: depts, EMP: emps, XTASK: [], APPR: [],
  };
  createContext(ctx);
  runInContext(SIM_SRC, ctx, { filename: 'sim.js' });
  ev(ctx, 'SIM.reset(); SIM.bind();');
  return ctx;
}

/* ---- B2 bench+回退：与 B 同世界，但置 SIM_V1_FALLBACK（sim-perf.test.js
 * mkFull 同款）。不置位时 _custTick 无 cust2 又无回退，到店恒为 0，
 * bench-sim.mjs 现行口径测的是零客流空转（见裁决），不是快进。 ---- */
function mkBenchFB(n) {
  const g = mkBench(n);
  ev(g, 'SIM_V1_FALLBACK = true;');
  ev(g, 'SIM.reset(); SIM.bind();');
  return g;
}
/* ---- C full：tests/unit/sim2-shadow.js 的 createFull68World（8 家详细店 +
 * 60 家聚合店，真机形态）；extra=[] 时退回 createEmp3World 原样（3 家详细店）。 ---- */
function mkFull2(extra) {
  if (extra !== undefined && extra.length === 0) {
    const g = createEmp3World(42);
    g.performance = performance;
    return g;
  }
  const g = createFull68World(42);
  g.performance = performance; // 剖析包装与 SIM.tick 内部计时用（harness 上下文原本没有 performance）
  return g;
}

/** 测一档：N 个新鲜世界，预热 1 天后测第 2 天；返回分布 + 操作计数。 */
function measure(label, mk, n = 11) {
  const runs = [], ops = [];
  for (let i = 0; i < n; i++) {
    const g = mk();
    ev(g, 'SIM.tick(1440)'); // 预热（JIT + 首日）
    const t0 = performance.now();
    ev(g, 'SIM.tick(1440)');
    const ms = performance.now() - t0;
    runs.push(+ms.toFixed(2));
    const ls = ev(g, 'SIM.lastSettle');
    const detStores = ev(g, `(typeof GAME !== 'undefined' && GAME) ? GAME.state.stores.list.length : SIM.data.stores().length`);
    const aggStores = ev(g, 'SIM.aggStores().length');
    let arrived = null;
    try { arrived = ev(g, 'JSON.parse(JSON.stringify(cust2State().dayStats))'); } catch (e) { /* 无 cust2 */ }
    ops.push({
      orders: ls ? ls.orders : null, rev: ls ? Math.round(ls.rev) : null,
      perStoreTraffic: ls ? ls.perStore.reduce((a, x) => a + (x.traffic || 0), 0) : null,
      detStores, aggStores,
      cust2DayStats: arrived,
    });
    console.log(`[${label}] #${i + 1} ${ms.toFixed(1)}ms 订单 ${ops[i].orders} 营收 ¥${ops[i].rev} 详细 ${detStores}/聚合 ${aggStores}`);
  }
  runs.sort((a, b) => a - b);
  const q = p => runs[Math.min(runs.length - 1, Math.floor(p * runs.length))];
  const med = runs[Math.floor(runs.length / 2)];
  const mean = runs.reduce((a, b) => a + b, 0) / runs.length;
  return { label, n, runs, median: +med.toFixed(2), p25: +q(0.25).toFixed(2), p75: +q(0.75).toFixed(2), min: runs[0], max: runs[runs.length - 1], mean: +mean.toFixed(2), ops };
}

/** 分项剖析：full 世界预热后，包装热点函数计时累加，连续跑 days 天。 */
function profileFull(days = 3) {
  const g = mkFull2();
  ev(g, 'SIM.tick(1440)'); // 预热
  ev(g, `globalThis.__prof = { flow: 0, demand: 0, custTick: 0, settle: 0, dayB: 0, hourB: 0, runDue: 0, emp3assign: 0, emp3done: 0, deliv: 0, empTick: 0, deptEv: 0, flowCalls: 0, demandCalls: 0, custTickCalls: 0, settleCalls: 0, emp3assignCalls: 0, emp3doneCalls: 0 };
  function __wrap(obj, key, profKey, countKey) {
    var orig = obj[key];
    obj[key] = function () { var t0 = performance.now(); try { return orig.apply(this, arguments); } finally { __prof[profKey] += performance.now() - t0; if (countKey) __prof[countKey]++; } };
  }
  __wrap(SIM, '_flowAll', 'flow', 'flowCalls');
  __wrap(SIM, '_custTick', 'custTick', 'custTickCalls');
  __wrap(SIM, 'settleDay', 'settle', 'settleCalls');
  __wrap(SIM, '_onDayBoundary', 'dayB');
  __wrap(SIM, '_onHourBoundary', 'hourB');
  __wrap(SIM, 'runDue', 'runDue');
  __wrap(SIM, 'empTick', 'empTick');
  __wrap(SIM, '_deptTickFromEvents', 'deptEv');
  if (typeof cust2DemandSlice === 'function') { var __o = cust2DemandSlice; cust2DemandSlice = function () { var t0 = performance.now(); try { return __o.apply(this, arguments); } finally { __prof.demand += performance.now() - t0; __prof.demandCalls++; } }; }
  if (typeof emp3AssignCook === 'function') { var __a = emp3AssignCook; emp3AssignCook = function () { var t0 = performance.now(); try { return __a.apply(this, arguments); } finally { __prof.emp3assign += performance.now() - t0; __prof.emp3assignCalls++; } }; }
  if (typeof emp3CookDone === 'function') { var __d = emp3CookDone; emp3CookDone = function () { var t0 = performance.now(); try { return __d.apply(this, arguments); } finally { __prof.emp3done += performance.now() - t0; __prof.emp3doneCalls++; } }; }
  if (typeof deliveryTick === 'function') { var __v = deliveryTick; deliveryTick = function () { var t0 = performance.now(); try { return __v.apply(this, arguments); } finally { __prof.deliv += performance.now() - t0; } }; }
  `);
  const totals = [];
  for (let d = 0; d < days; d++) {
    const t0 = performance.now();
    ev(g, 'SIM.tick(1440)');
    totals.push(+(performance.now() - t0).toFixed(2));
  }
  const prof = ev(g, '__prof');
  const total = totals.reduce((a, b) => a + b, 0);
  const ls = ev(g, 'SIM.lastSettle');
  return { days, dayTotalsMs: totals, totalMs: +total.toFixed(2), perDayMs: +(total / days).toFixed(2), prof, ordersPerDay: ls ? ls.orders : null, revPerDay: ls ? Math.round(ls.rev) : null };
}

const machine = {
  node: process.version, platform: process.platform, arch: process.arch,
  cpus: os.cpus().length, cpuModel: os.cpus()[0] ? os.cpus()[0].model : null,
  loadavg: os.loadavg(), totalMemMB: Math.round(os.totalmem() / 1048576),
  freeMemMB: Math.round(os.freemem() / 1048576),
  date: new Date().toISOString(),
};
console.log('[machine]', JSON.stringify(machine));

/* ONLY 环境变量：只跑指定场景（A/B 对比用，如 ONLY=full68），不跑剖析。 */
const ONLY = process.env.ONLY || '';
const out = { machine, scenarios: {} };
if (!ONLY || ONLY === 'lean68') out.scenarios.lean68 = measure('lean-68', () => mkLean(68));
if (!ONLY || ONLY === 'bench68') out.scenarios.bench68 = measure('bench-68', () => mkBench(68));
if (!ONLY || ONLY === 'benchFB68') out.scenarios.benchFB68 = measure('benchFB-68', () => mkBenchFB(68));
if (!ONLY || ONLY === 'full68') out.scenarios.full68 = measure('full-68', () => mkFull2());
if (!ONLY || ONLY === 'full3') out.scenarios.full3 = measure('full-3det', () => mkFull2([])); // 夹具原样：3 家详细店 + 65 聚合
if (!ONLY) {
  console.log('\n[profile] full 世界分项剖析（预热后连续 3 天）…');
  out.profileFull = profileFull(3);
  console.log(JSON.stringify(out.profileFull, null, 2));
}

const outPath = process.argv[2] || path.join(DIR, 'bench-v22-perf.json');
fs.writeFileSync(outPath, JSON.stringify(out, null, 2));
console.log('\n[bench-v22] 已写入 ' + outPath);
for (const [k, v] of Object.entries(out.scenarios)) console.log(k + ' 中位数 ' + v.median + 'ms  分布 ' + v.runs.join('/'));
