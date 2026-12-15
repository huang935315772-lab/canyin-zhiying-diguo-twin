/* SIM V2 阶段 5 测试夹具（tests/unit/sim2-stage5.test.js 的共享工具）：
 * 落地门控与 stage2/stage3 同款做法——文件/源码探测，未落地即跳过（describe.skipIf），
 * 不把“实现未到”算成测试失败；门控一旦打开，对应用例即按验收口径真跑。
 * 依据：SIMV2-STAGE5-SPEC.md（2026-12-11，系统组）+ SIMV2-DESIGN.md §8/§9。
 *
 * 门控一览（当前状态，2026-12-11；实现已落地，见 SIMV2-STAGE5-SPEC.md §9）：
 *   STAGE5_SPEC           SIMV2-STAGE5-SPEC.md 已出
 *   STAGE5_ESCALATE_U     规格定案阈值 {keepCook:0.50, cutLost:0.50, clearBacklog:0.50}（SPEC §4.3）
 *   ESCALATE_U_AVAILABLE  emp3.js 含 EMP3_ESCALATE_U（已落地）
 *   V1_FALLBACK_AVAILABLE sim.js 含 SIM_V1_FALLBACK 开关（已落地）
 *   REPLAY_AVAILABLE      replay/replay.js 含 dayProjection + REPLAY_READY（已落地）
 *   CUST2_KEEP_STATS      sim.js 透传 keepCust2DayStats 且 cust2.js 含 keepDayStats（已落地）
 *   PAID_BY_CHANNEL       cust2.js 含 paidByChannel（已落地）
 *   VISIT_FIX             immersion.js 含 CUST2UI.storeToday（已落地）
 *   BYCHANNEL_UI          cust2-ui.js 含 byChannel（已落地）
 *   MIGRATION_CODE        save.js 含 twin_save_v1_bak 备份键（已落地；M 组存档改为测试内生成
 *                         类 v2.0 存档，不再依赖 fixtures/v20-save.json）
 *   V20_BASELINE          见 sim2-shadow.js 的 v20BaselineAvailable()（twin-repo 3e6d38e，可取）
 *
 * 性能口径（SPEC §7.3 T3，2026-12-11 定）：F1/F2 按 bench 世界断言——
 * bench-sim.mjs mkWorld 同构的精简世界（仅 sim.js，68 店，见 createBenchWorld），
 * v2.0 D3 基线 137.79ms 即此口径；满栈世界（createEmp3World）中位数只作信息性输出，
 * 不进预算断言（满栈 1 天约 358ms，从未达过 150ms，见 plan §5；口径若改由 parent 定）。
 */
import { runInContext, createContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { performance } from 'node:perf_hooks';
import { ev } from './harness.js';
import { createSim2World, createEmp3World } from './sim2-shadow.js';

const SANDBOX = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const load = (ctx, f) => runInContext(fs.readFileSync(path.join(SANDBOX, f), 'utf8'), ctx, { filename: f });
const readSrc = f => fs.readFileSync(path.join(SANDBOX, f), 'utf8');

/* ---- 落地门控 ---- */
export const STAGE5_SPEC = fs.existsSync(path.join(SANDBOX, 'SIMV2-STAGE5-SPEC.md'));
/** 规格定案阈值（SPEC §4.3：分目标写，三个数碰巧都是 0.50，锚点各不相同）。 */
export const STAGE5_ESCALATE_U = (() => {
  if (!STAGE5_SPEC) return null;
  const src = fs.readFileSync(path.join(SANDBOX, 'SIMV2-STAGE5-SPEC.md'), 'utf8');
  const m = src.match(/EMP3_ESCALATE_U\s*=\s*\{[^}]*keepCook:\s*([\d.]+)[^}]*cutLost:\s*([\d.]+)[^}]*clearBacklog:\s*([\d.]+)/);
  return m ? { keepCook: Number(m[1]), cutLost: Number(m[2]), clearBacklog: Number(m[3]) } : null;
})();
export const ESCALATE_U_AVAILABLE = readSrc('employee/emp3.js').includes('EMP3_ESCALATE_U');
/** 代码侧现行阈值（落地后应与 STAGE5_ESCALATE_U 相等）。 */
export const CURRENT_ESCALATE_U = (() => {
  const m = readSrc('employee/emp3.js').match(/EMP3_ESCALATE_U\s*=\s*\{[^}]*keepCook:\s*([\d.]+)[^}]*cutLost:\s*([\d.]+)[^}]*clearBacklog:\s*([\d.]+)/);
  return m ? { keepCook: Number(m[1]), cutLost: Number(m[2]), clearBacklog: Number(m[3]) } : null;
})();
/** 代码是否仍用旧单值阈值 1.0（G1 探针上报）。 */
export const ESCALATE_USES_OLD_THRESHOLD = /utilities\[gk\] >= 1\.0/.test(readSrc('employee/emp3.js'));
export const V1_FALLBACK_AVAILABLE = readSrc('sim.js').includes('SIM_V1_FALLBACK');
export const REPLAY_AVAILABLE =
  fs.existsSync(path.join(SANDBOX, 'replay', 'replay.js')) &&
  readSrc('replay/replay.js').includes('dayProjection') &&
  readSrc('replay/replay.js').includes('REPLAY_READY');
export const CUST2_KEEP_STATS =
  readSrc('sim.js').includes('keepCust2DayStats') &&
  readSrc('customer/cust2.js').includes('keepDayStats');
export const PAID_BY_CHANNEL = readSrc('customer/cust2.js').includes('paidByChannel');
export const VISIT_FIX = readSrc('immersion.js').includes('CUST2UI.storeToday');
export const BYCHANNEL_UI = readSrc('customer/cust2-ui.js').includes('byChannel');
export const MIGRATION_CODE = readSrc('save.js').includes('twin_save_v1_bak');
/** 当前 v2.0 的升级参数（emp3.js 源码实测，供 G1 探针上报）。 */
export const CURRENT_ESCALATE_HOURS = (() => {
  const m = readSrc('employee/emp3.js').match(/var EMP3_ESCALATE_HOURS\s*=\s*(\d+)/);
  return m ? Number(m[1]) : null;
})();
export const CURRENT_ESCALATE_COOLDOWN_MIN = (() => {
  const m = readSrc('employee/emp3.js').match(/var EMP3_ESCALATE_COOLDOWN_MIN\s*=\s*(\d+)/);
  return m ? Number(m[1]) : null;
})();

/* ---- 存档世界：createSim2World + save.js（localStorage 用内存桩） ---- */
export function fakeStorage() {
  const m = new Map();
  return {
    getItem: k => (m.has(k) ? m.get(k) : null),
    setItem: (k, v) => { m.set(k, String(v)); },
    removeItem: k => { m.delete(k); },
  };
}

export function createSaveWorld(seed) {
  const g = createSim2World(seed);
  g.localStorage = fakeStorage();
  load(g, 'save.js');
  return g;
}

/** 满栈存档世界（M/R 组）：createEmp3World + save.js（localStorage 用内存桩）。
 * 供 M1–M3（迁移）与 R3（存档往返保留当日统计）用——save.js 的恢复路径要
 * cust2/emp3 就绪才完整（twinSaveBootFresh 的 SIM.reset 透传 keep 参数）。 */
export function createFullSaveWorld(seed) {
  const g = createEmp3World(seed);
  g.localStorage = fakeStorage();
  load(g, 'save.js');
  return g;
}

/** 存档往返世界（R3/R4 用）：createEmp3World（cust2 + emp3）+ save.js。
 * createSaveWorld 只有 sim2（无 cust2），读不到 sim2.cust.dayStats、
 * 也没有 custState()——R3/R4 必须用本世界。 */
export function createSaveEmp3World(seed) {
  const g = createEmp3World(seed);
  g.localStorage = fakeStorage();
  load(g, 'save.js');
  return g;
}

/** 视察世界：createEmp3World + cust2-ui.js + immersion.js（SPEC §6.5.3 的核对世界）。
 * 两个文件在 sandbox 均已存在（immStoreVisit 在 immersion.js:867，CUST2UI 在
 * cust2-ui.js:368），加载性已验证（/tmp/stage5-probe3.mjs）。 */
export function createVisitWorld(seed) {
  const g = createEmp3World(seed);
  load(g, 'customer/cust2-ui.js');
  load(g, 'immersion.js');
  return g;
}

/* ---- 性能：满栈世界（cust2 + emp3 + 配送，68 店）快进 1 天 ----
 * 口径同 DESIGN §8 阶段 5：预热 1 天后 3 次中位数；超预算重测 1 次取较小者
 * （去抖规则同 sim-perf.test.js：共享 VM 邻进程抢占会让单次中位数膨胀 2 倍以上，
 * 两次独立中位数都超才判失败）。 */
export function medianFullDayMs(seed, label) {
  const g = createEmp3World(seed);
  ev(g, 'SIM.tick(1440)'); // 预热 1 天
  const wall = [];
  for (let i = 0; i < 3; i++) {
    const t0 = performance.now();
    ev(g, 'SIM.tick(1440)');
    wall.push(performance.now() - t0);
  }
  wall.sort((a, b) => a - b);
  console.log(`[stage5-perf] ${label} 满栈 68 店快进 1 天：中位数 ${wall[1].toFixed(1)}ms（三日 ${wall.map(x => x.toFixed(0)).join('/')}）`);
  return wall[1];
}

export function medianFullDayMsWithRetry(seed, budgetMs, label) {
  const first = medianFullDayMs(seed, label);
  if (first < budgetMs) return first;
  console.log(`[stage5-perf] ${label} 首测 ${first.toFixed(1)}ms 超预算 ${budgetMs}ms，重测一次去抖…`);
  const second = medianFullDayMs(seed + 1000, label + '（重测）');
  console.log(`[stage5-perf] ${label} 重测 ${second.toFixed(1)}ms`);
  return Math.min(first, second);
}

/** 1× 实时 5 分钟步：满栈世界预热 1 天后连续 288 步（= 1 天），返回均值/中位数/p95/最大。
 * 288 步里含一次跨日结算（日结 + 发薪 + deptTick），均值把它也算在内，不剔除。 */
export function meanStep5MinMs(seed) {
  const g = createEmp3World(seed);
  ev(g, 'SIM.tick(1440)'); // 预热 1 天
  const samples = [];
  for (let i = 0; i < 288; i++) {
    const t0 = performance.now();
    ev(g, 'SIM.tick(5)');
    samples.push(performance.now() - t0);
  }
  samples.sort((a, b) => a - b);
  const mean = samples.reduce((a, b) => a + b, 0) / samples.length;
  const out = { mean, median: samples[144], p95: samples[Math.floor(samples.length * 0.95)], max: samples[287] };
  console.log(`[stage5-perf] 5 分钟步（满栈世界，288 步）：均值 ${out.mean.toFixed(3)}ms，中位数 ${out.median.toFixed(3)}ms，p95 ${out.p95.toFixed(3)}ms，最大 ${out.max.toFixed(1)}ms`);
  return out;
}

/* ---- 性能：bench 世界（bench-sim.mjs mkWorld 同构 + sim-perf.test.js mkLean） ----
 * 精简世界：只加载 sim.js，68 家确定性门店，DEPTS/EMP 为空，SIM.reset + bind。
 * v2.0 D3 基线 137.79ms 即此口径；整切后 V1 旧分支在无 cust2 世界不再跑，
 * 故 bench 世界只量 settle/队列/部门步的底噪——T3 的 150ms 预算按此口径断言，
 * 满栈世界（cust2 + emp3 真跑）中位数另作信息性输出（medianFullDayMs）。
 * 注意：mkLean 与 sim-perf.test.js 的同名函数逐行一致，改动须两边同步。 */
const BENCH_SIM_SRC = fs.readFileSync(path.join(SANDBOX, 'sim.js'), 'utf8');

export function createBenchWorld(n) {
  const stores = [];
  for (let i = 1; i <= n; i++) {
    stores.push({
      id: i, name: i === 1 ? '天河城店' : '门店' + i, city: '广州', zone: '天河区',
      seats: 32 + ((i * 37) % 33), staff: 6 + ((i * 53) % 8),
      area: 180 + ((i * 91) % 161), health: 75 + ((i * 29) % 21), mgr: '陈晨',
    });
  }
  const ctx = {
    console, gDay: 214, gMin: 630, GAME_CASH: 265700, GAME_LOAN: 1800000,
    BIZ: {
      storesX: stores,
      inv: [['青菜（时令）', '390 斤', '260 斤', 1.5, '告急'], ['五花肉（冷鲜）', '1,240 斤', '186 斤', 6.7, '正常']],
      pos: [['PO-2026-0901', '白云肉联食品', '肉类', 28600, '已发货']],
    },
    DEPTS: [], EMP: [], XTASK: [], APPR: [],
  };
  createContext(ctx);
  runInContext(BENCH_SIM_SRC, ctx, { filename: 'sim.js' });
  ev(ctx, 'SIM.reset(); SIM.bind();');
  return ctx;
}

/** bench 世界 68 店快进 1 天：5 个新鲜世界各预热 1 天后测第 2 天，取中位数
 * （sim-perf.test.js medianDayMs 同款口径）。 */
export function medianBenchDayMs(n) {
  const wall = [];
  for (let i = 0; i < 5; i++) {
    const g = createBenchWorld(n);
    ev(g, 'SIM.tick(1440)'); // 预热
    const t0 = performance.now();
    ev(g, 'SIM.tick(1440)');
    wall.push(performance.now() - t0);
  }
  wall.sort((a, b) => a - b);
  console.log(`[stage5-perf] bench 世界 ${n} 店快进 1 天：墙钟中位数 ${wall[2].toFixed(1)}ms（五次 ${wall.map(x => x.toFixed(0)).join('/')}）`);
  return wall[2];
}

export function medianBenchDayMsWithRetry(n, budgetMs, label) {
  const first = medianBenchDayMs(n);
  if (first < budgetMs) return first;
  console.log(`[stage5-perf] ${label} 首测 ${first.toFixed(1)}ms 超预算 ${budgetMs}ms，重测一次去抖…`);
  const second = medianBenchDayMs(n);
  console.log(`[stage5-perf] ${label} 重测 ${second.toFixed(1)}ms`);
  return Math.min(first, second);
}

/** bench 世界 1× 实时 5 分钟步：预热 1 天后连续 288 步（= 1 天），返回均值/中位数/p95/最大。 */
export function meanBenchStep5MinMs() {
  const g = createBenchWorld(68);
  ev(g, 'SIM.tick(1440)'); // 预热 1 天
  const samples = [];
  for (let i = 0; i < 288; i++) {
    const t0 = performance.now();
    ev(g, 'SIM.tick(5)');
    samples.push(performance.now() - t0);
  }
  samples.sort((a, b) => a - b);
  const mean = samples.reduce((a, b) => a + b, 0) / samples.length;
  const out = { mean, median: samples[144], p95: samples[Math.floor(samples.length * 0.95)], max: samples[287] };
  console.log(`[stage5-perf] bench 世界 5 分钟步（288 步）：均值 ${out.mean.toFixed(3)}ms，中位数 ${out.median.toFixed(3)}ms，p95 ${out.p95.toFixed(3)}ms，最大 ${out.max.toFixed(1)}ms`);
  return out;
}

/** 主存档体积：对给定世界做一次 twinSaveBuildPayload → twinSavePayloadBytes 测量，
 * 另附 evlog 跨度（天）与 journal 长度。 */
export function measureSave(g) {
  const bytes = ev(g, 'twinSavePayloadBytes(twinSaveBuildPayload())');
  const evlogSpan = ev(g, `(() => {
    const l = GAME.state.evlog || [];
    if (!l.length) return 0;
    let mn = 1e9, mx = -1e9;
    for (const e of l) { if (typeof e.day === 'number') { mn = Math.min(mn, e.day); mx = Math.max(mx, e.day); } }
    return mx - mn;
  })()`);
  const journalLen = ev(g, 'GAME.state.money.journal.length');
  const verifyOk = ev(g, 'LEDGER.verify().ok');
  const day = ev(g, 'GAME.state.time.day');
  console.log(`[stage5-save] day ${day}：主存档 ${bytes} 字节（${(bytes / 1048576).toFixed(2)}MB），evlog 跨度 ${evlogSpan} 天，journal ${journalLen} 条，LEDGER.verify ${verifyOk}`);
  return { bytes, evlogSpan, journalLen, verifyOk, day };
}

/** 主存档体积：跑 days 天后测量一次（measureSave 的便捷包装）。 */
export function saveSizeAfterDays(seed, days) {
  const g = createSaveWorld(seed);
  for (let i = 0; i < days; i++) ev(g, 'SIM.tick(1440)');
  return { ...measureSave(g), world: g };
}

/* ---- 升级触发线分布采样（SPEC §4.4：与 tests/unit/esc-probe.mjs 同一采样逻辑） ----
 * 40 档世界（三店 seats 全 40，真实店量级），种子 42/7/123 × 14 天，逐小时 tick(60)
 * 后采样 emp3GoalUtilities（三店）。采样本身不调 emp3MgrTick、不实际升级，
 * 故分布与阈值常量无关——G4 在阈值改动前后都可跑同一采样、只换判定阈值。
 * 实测成本约 18 秒（2026-12-11，esc-probe.mjs 40 档）。 */
const ESC_GOALS = ['keepCook', 'cutLost', 'clearBacklog'];

export function sampleEscDistribution() {
  const seeds = [42, 7, 123], DAYS = 14;
  const all = { keepCook: [], cutLost: [], clearBacklog: [] };
  const perStoreSeries = [];
  const dayMax = { keepCook: [], cutLost: [], clearBacklog: [] };
  for (const seed of seeds) {
    const g = createEmp3World(seed);
    ev(g, 'GAME.state.stores.list.forEach(s => { s.seats = 40; }); cust2Ensure();');
    const nStores = ev(g, 'GAME.state.stores.list.length');
    for (let d = 0; d < DAYS; d++) {
      const dm = { keepCook: 0, cutLost: 0, clearBacklog: 0 };
      for (let h = 0; h < 24; h++) {
        ev(g, 'SIM.tick(60)');
        for (let si = 0; si < nStores; si++) {
          const r = ev(g, `(() => { const s = GAME.state.stores.list[${si}]; const c = emp3GoalUtilities(s); return {u: c.utilities}; })()`);
          if (!r || !r.u) continue;
          const day = ev(g, 'SIM.day');
          for (const gg of ESC_GOALS) { all[gg].push(r.u[gg]); if (r.u[gg] > dm[gg]) dm[gg] = r.u[gg]; }
          let srec = perStoreSeries.find(x => x.seed === seed && x.store === si);
          if (!srec) { srec = { seed, store: si, series: [] }; perStoreSeries.push(srec); }
          srec.series.push({ day, hour: h, u: r.u });
        }
      }
      for (const gg of ESC_GOALS) dayMax[gg].push(dm[gg]);
    }
  }
  return { all, perStoreSeries, dayMax };
}

/** 模拟升级计数（esc-probe.mjs 的 countEsc 原样）：效用连续 2 小时 ≥T 即升一次，
 * 同目标 24 小时冷却。Tg 为分目标阈值对象。 */
export function countEsc(series, Tg) {
  let n = 0;
  const streak = { keepCook: 0, cutLost: 0, clearBacklog: 0 };
  const cool = { keepCook: -1, cutLost: -1, clearBacklog: -1 };
  for (const s of series) {
    const absH = s.day * 24 + s.hour;
    for (const g of ESC_GOALS) {
      if (s.u[g] >= Tg[g]) streak[g]++; else streak[g] = 0;
      if (streak[g] >= 2 && absH >= cool[g]) { n++; streak[g] = 0; cool[g] = absH + 24; }
    }
  }
  return n;
}
