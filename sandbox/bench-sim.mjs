/* 实时模拟引擎基准测试：用 performance.now() 测 SIM.tick 各规模/步长/速度下的耗时，
 * 并分项打印 flow / settle / deptTick / empTick / 事件队列的耗时。
 * 用法：node bench-sim.mjs [输出 json 路径，默认 bench-baseline.json]
 *   CUST2=1 node bench-sim.mjs [输出路径，默认 bench-cust2.json] —— 加载
 *   customer/cust2.js，测 v1.9 顾客 Agent 路径（默认只测 sim.js 传统路径）。
 * 注意：本机为共享 1.5 核 VM，绝对数值会随负载波动；优化前后对比以同一台机器、同一脚本为准。
 * 快进 1 天另取 7 次预热后中位数（fastforward_1day_median_ms）：单次冷启动含 JIT 预热
 * （首日约 +30ms）且受邻进程抢占影响大，中位数才是可比口径；fastforward_1day_ms
 * 保留单次冷启动值以便与旧基线对照。
 * 2026-12-11（v2.2 性能专项）修正：阶段 5 整切后，无 cust2 又无 SIM_V1_FALLBACK 的
 * 世界里 _custTick 到店恒为 0（_flowStep 只在开关开时跑聚合分支），旧版 bench 世界
 * 测的是零客流空转（68 店订单 0、营收 ¥0，中位数约 52ms，具有误导性）；现默认
 * 置 SIM_V1_FALLBACK = true（CUST2=1 时不置，走真顾客 Agent 路径）。 */
import { createContext, runInContext } from 'node:vm';
import { performance } from 'node:perf_hooks';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const DIR = path.dirname(fileURLToPath(import.meta.url));
const SIM_SRC = fs.readFileSync(path.join(DIR, 'sim.js'), 'utf8');
const WITH_CUST2 = process.env.CUST2 === '1';
const CUST2_SRC = WITH_CUST2 ? fs.readFileSync(path.join(DIR, 'customer', 'cust2.js'), 'utf8') : null;

function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = a + 0x6D2B79F5 | 0;
    let t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}

function mkWorld(storeCount) {
  const r = mulberry32(20260202);
  const stores = [];
  for (let i = 0; i < storeCount; i++) {
    stores.push({
      id: i + 1,
      name: i === 0 ? '天河城店' : '门店' + (i + 1),
      city: '广州', zone: '天河区',
      seats: 32 + Math.floor(r() * 33), staff: 6 + Math.floor(r() * 8),
      area: 180 + Math.floor(r() * 161), health: 75 + Math.floor(r() * 21),
      mgr: '陈晨',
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
    console, gDay: 214, gMin: 630, GAME_CASH: 265700, GAME_LOAN: 1800000,
    BIZ: {
      storesX: stores,
      inv: [['青菜（时令）', '390 斤', '260 斤', 1.5, '告急'], ['五花肉（冷鲜）', '1,240 斤', '186 斤', 6.7, '正常']],
      pos: [['PO-2026-0901', '白云肉联食品', '肉类', 28600, '已发货']],
    },
    DEPTS: depts, EMP: emps, XTASK: [], APPR: [],
  };
  createContext(ctx);
  runInContext(SIM_SRC, ctx, { filename: 'sim.js' });
  if (WITH_CUST2) runInContext(CUST2_SRC, ctx, { filename: 'cust2.js' });
  /* v2.2 修正：无 cust2 时置回退开关，否则 _custTick 到店为 0、测的是空转（见文件头）。 */
  if (!WITH_CUST2) ev(ctx, 'SIM_V1_FALLBACK = true;');
  return ctx;
}

const ev = (g, code) => runInContext(code, g);

function timeIt(fn, runs = 1) {
  // 预热一次，再取多次平均
  fn();
  const t0 = performance.now();
  for (let i = 0; i < runs; i++) fn();
  return (performance.now() - t0) / runs;
}

function benchStoreCount(n) {
  const g = mkWorld(n);
  ev(g, 'SIM.reset(); SIM.bind();');
  const out = { stores: n };

  // A) 单 tick 耗时（步长 1 / 5 / 60 分钟；1× 每 500ms 推 0.5 分钟，4× 推 2 分钟）
  for (const step of [1, 5, 60]) {
    out['tick_' + step + 'min_ms'] = +timeIt(() => ev(g, `SIM.tick(${step})`), 5).toFixed(3);
  }
  out.tick_0p5min_ms = +timeIt(() => ev(g, 'SIM.tick(0.5)'), 10).toFixed(3); // 1× 每帧
  out.tick_2min_ms = +timeIt(() => ev(g, 'SIM.tick(2)'), 10).toFixed(3); // 4× 每帧

  // B) 快进 1 天 / 7 天（从同一状态出发，每次重建世界保证可比）
  const g1 = mkWorld(n);
  ev(g1, 'SIM.reset(); SIM.bind();');
  let t0 = performance.now();
  ev(g1, 'SIM.tick(1440)');
  out.fastforward_1day_ms = +(performance.now() - t0).toFixed(2);
  out.fastforward_1day_day = ev(g1, 'SIM.day');
  // B2) 快进 1 天中位数：7 个新鲜世界，各预热 1 天后测第 2 天（去 JIT 预热与单次抖动）
  const runs1d = [];
  for (let i = 0; i < 7; i++) {
    const gw = mkWorld(n);
    ev(gw, 'SIM.reset(); SIM.bind();');
    ev(gw, 'SIM.tick(1440)'); // 预热
    const tw = performance.now();
    ev(gw, 'SIM.tick(1440)');
    runs1d.push(+(performance.now() - tw).toFixed(2));
  }
  runs1d.sort((a, b) => a - b);
  out.fastforward_1day_runs_ms = runs1d;
  out.fastforward_1day_median_ms = runs1d[3];
  const g7 = mkWorld(n);
  ev(g7, 'SIM.reset(); SIM.bind();');
  t0 = performance.now();
  for (let i = 0; i < 7; i++) ev(g7, 'SIM.tick(1440)');
  out.fastforward_7day_ms = +(performance.now() - t0).toFixed(2);
  out.fastforward_7day_day = ev(g7, 'SIM.day');

  // C) 分项：flow / settle / deptTick / empTick / 事件队列
  const g2 = mkWorld(n);
  ev(g2, 'SIM.reset(); SIM.bind();');
  out.phase_flow_60min_ms = +timeIt(() => ev(g2, 'SIM._flowAll(60)'), 5).toFixed(3);
  ev(g2, 'SIM.settled = {};');
  out.phase_settle_all_ms = +timeIt(() => ev(g2, `SIM.settled = {}; SIM.data.stores().forEach(s => SIM.settleDay(s, 214));`), 3).toFixed(3);
  out.phase_deptTick_ms = +timeIt(() => ev(g2, 'SIM.deptTick()'), 5).toFixed(3);
  out.phase_empTick_ms = +timeIt(() => ev(g2, 'SIM.empTick(12)'), 5).toFixed(3);
  // 事件队列：200 个事件入队 + 全部到点出队
  out.phase_queue_insert200_ms = +timeIt(() => ev(g2, `SIM.queue = []; SIM.seq = 0; for (let i = 0; i < 200; i++) SIM.schedule({ day: 214, min: 600 + (i * 37) % 600, kind: 'payday', label: '测' + i });`), 3).toFixed(3);
  out.phase_queue_runDue200_ms = +timeIt(() => {
    ev(g2, `SIM.queue = []; SIM.seq = 0; for (let i = 0; i < 200; i++) SIM.schedule({ day: 214, min: 600 + (i * 37) % 600, kind: 'payday', label: '测' + i });`);
    ev(g2, 'SIM.min = 1439; SIM.runDue();');
  }, 3).toFixed(3);
  out.queueLen = ev(g2, 'SIM.queue.length');
  return out;
}

const results = {};
const STORE_COUNTS = (process.env.STORE_COUNTS || '8,68,200,500').split(',').map(x => +x).filter(x => x > 0);
for (const n of STORE_COUNTS) {
  console.log(`[bench] 正在测 ${n} 家门店…`);
  results[n] = benchStoreCount(n);
}

console.log('\n=== SIM 基准（毫秒，越小越好）===');
const rows = Object.values(results);
const keys = Object.keys(rows[0]).filter(k => k !== 'stores');
console.log(['门店数', ...keys].join(' | '));
for (const r of rows) console.log([r.stores, ...keys.map(k => r[k])].join(' | '));

const outPath = process.argv[2] || path.join(DIR, WITH_CUST2 ? 'bench-cust2.json' : 'bench-baseline.json');
fs.writeFileSync(outPath, JSON.stringify({ date: new Date().toISOString(), note: '共享 1.5 核 VM，绝对值随负载波动；优化前后同机同脚本对比', cust2: WITH_CUST2, results }, null, 2));
console.log('\n[bench] 已写入 ' + outPath);
