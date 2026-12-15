/* 模拟引擎性能回归测试：步长无关性、确定性、堆正确性、对象池复用、结算整数分、性能预算。
 * 用精简世界（只加载 sim.js，与 bench-sim.mjs 同构的确定性门店生成），避免生活模拟 /
 * 人才系统的随机性干扰确定性断言；性能预算的基准数字见 bench-baseline.json 与 bench-optimized.json。
 * 性能预算口径（v2.0 D3 专项，2026-12-10；v2.2 性能专项 2026-12-11 重定，见 PERF-BUDGET-V22.md）：
 * - lean（精简世界，mkLean）：68 店 ≤150ms、200 店 ≤550ms：预热 1 天后测 5 次新鲜世界第 2 天，取中位数。
 *   68 店实测中位数约 131ms，200 店约 360ms，预算各留约 1.2×/1.5× 余量，只防数量级回归。
 * - bench（sim.js 单文件 + 188 员工/13 部门 + SIM_V1_FALLBACK，bench-sim.mjs 同构）：
 *   68 店实测中位数约 135–147ms，与 lean 同量级；bench-sim.mjs 在 v2.2 前漏置回退开关，
 *   测的是零客流空转（订单 0、营收 ¥0，中位数约 52ms），已修正，旧数作废。
 * - full（全栈真机形态，createFull68World：8 家详细店 + 60 家聚合店，cust2 + emp3 +
 *   delivery + ledger 全加载）：68 店 ≤1200ms（预热后 5 次中位数，失败重测 1 次取较小者）。
 *   优化前中位数约 956ms，v2.2 四项优化后约 631–689ms；1200ms ≈ 典型值 1.8×、极端负载
 *   下实测中位数 979ms 的 1.2×。0.15 秒目标只对 lean/bench 世界成立，全栈永远达不到
 *   （顾客 Agent 逐人选店 + 逐客事件是模型本身，不是可优化掉的浪费），已废止。
 * - fresh（新鲜世界，v2.8 report-only，只报数、不设门禁）：11 个全新 mkLean(68)
 *   世界，种子 42+i，不预热、直接计时首个 SIM.tick(1440)（第 214 天，含 JIT 冷启动）；
 *   报中位数/均值，不做预算断言——新鲜世界 lean 中位数 156.6ms 已超 150ms 预算，
 *   现有验收口径（预热后同世界 5 次中位数）会低估首日耗时。预算与验收口径不变，
 *   详见 PERF-BUDGET-V22.md §7。
 * - 去抖：断言失败时重测 1 次（再取 5 次中位数），两次都超才判失败。共享 1.5 核 VM 上
 *   邻进程抢占会让单次中位数膨胀 2–3 倍（实测 lean 同进程 131ms→380ms、全栈
 *   631ms→979ms），重测是去噪不是放水；两次独立中位数都超预算说明真回归。两次结果都会打印，便于事后区分
 *   抖动与回归。若它偶发失败，先跑 `node bench-v22-perf.mjs` 看参考数，不要直接放宽预算。
 * - 发薪队列 burst 与顾客 Agent 确定性见本文件末尾新增用例。 */
import { test, expect } from 'vitest';
import fc from 'fast-check';
import { performance } from 'node:perf_hooks';
import { createContext, runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createFull68World } from './sim2-shadow.js';

const SIM_SRC = fs.readFileSync(path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', 'sim.js'), 'utf8');
const LEDGER_SRC = fs.readFileSync(path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', 'ledger.js'), 'utf8');

function ev(ctx, code) { return runInContext(code, ctx); }

/** 确定性精简世界：门店用固定公式生成（不依赖 Math.random），只含 sim.js 需要的桩。 */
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
    console, gDay: 214, gMin: 630, GAME_CASH: 265700, GAME_LOAN: 1800000,
    BIZ: {
      storesX: stores,
      inv: [['青菜（时令）', '390 斤', '260 斤', 1.5, '告急'], ['五花肉（冷鲜）', '1,240 斤', '186 斤', 6.7, '正常']],
      pos: [['PO-2026-0901', '白云肉联食品', '肉类', 28600, '已发货']],
    },
    DEPTS: [], EMP: [], XTASK: [], APPR: [],
  };
  createContext(ctx);
  runInContext(SIM_SRC, ctx, { filename: 'sim.js' });
  /* legacy 世界（不加载 cust2.js）：阶段 5 整切后 V1 到店路径只在 SIM_V1_FALLBACK
   * 开时可跑（SPEC §7.1 S4：无 cust2 的测试夹具同款置位）；不置位客流全 0。 */
  ev(ctx, 'SIM_V1_FALLBACK = true;');
  ev(ctx, 'SIM.reset(); SIM.bind();');
  return ctx;
}

/** 同一种子跑一整天（含两个定时事件），返回事件日志 + 结算 + 现金的快照。 */
function runSeededDay(seed) {
  const g = mkLean(8);
  ev(g, `SIM.setSeed(${seed}); SIM.schedule({ day: 214, min: 700, kind: 'payday', label: '发薪' }); SIM.schedule({ day: 214, min: 800, kind: 'delivery', label: '到货' });`);
  ev(g, 'SIM.tick(1440)');
  return JSON.stringify(ev(g, 'SIM.logArr')) + '|' + JSON.stringify(ev(g, 'SIM.lastSettle')) + '|' + ev(g, 'GAME_CASH');
}

test('步长无关性：1 分钟步 vs 60 分钟步跑一整天，日营收/订单差 <2%', () => {
  const a = mkLean(8), b = mkLean(8);
  for (let i = 0; i < 1440; i++) ev(a, 'SIM.tick(1)');
  for (let i = 0; i < 24; i++) ev(b, 'SIM.tick(60)');
  expect(ev(a, 'SIM.day')).toBe(215);
  expect(ev(b, 'SIM.day')).toBe(215);
  const ra = ev(a, 'SIM.lastSettle'), rb = ev(b, 'SIM.lastSettle');
  // 差值来源：60 分钟步里每小時后半段用了下一小時的客流曲线，队列/厨房上限的非线性会放大这点；
  // 实测固定世界差 1.64%，是系统性的（非随机抖动），在 2% 预算内。
  expect(Math.abs(ra.rev - rb.rev) / ra.rev).toBeLessThan(0.02);
  expect(Math.abs(ra.orders - rb.orders) / ra.orders).toBeLessThan(0.02);
});

test('确定性：同一种子两次运行，事件日志与结算完全相同；seed 0 与默认行为一致', () => {
  expect(runSeededDay(42)).toBe(runSeededDay(42));
  const g0 = mkLean(8);
  ev(g0, `SIM.schedule({ day: 214, min: 700, kind: 'payday', label: '发薪' }); SIM.schedule({ day: 214, min: 800, kind: 'delivery', label: '到货' });`);
  ev(g0, 'SIM.tick(1440)');
  const def = JSON.stringify(ev(g0, 'SIM.logArr')) + '|' + JSON.stringify(ev(g0, 'SIM.lastSettle')) + '|' + ev(g0, 'GAME_CASH');
  const g1 = mkLean(8);
  ev(g1, `SIM.setSeed(0); SIM.schedule({ day: 214, min: 700, kind: 'payday', label: '发薪' }); SIM.schedule({ day: 214, min: 800, kind: 'delivery', label: '到货' });`);
  ev(g1, 'SIM.tick(1440)');
  const seed0 = JSON.stringify(ev(g1, 'SIM.logArr')) + '|' + JSON.stringify(ev(g1, 'SIM.lastSettle')) + '|' + ev(g1, 'GAME_CASH');
  expect(seed0).toBe(def);
});

test('确定性：不同种子确实改变天气与营收（种子不是摆设）', () => {
  const g7 = mkLean(8), g123 = mkLean(8);
  ev(g7, 'SIM.setSeed(7); SIM.tick(1440);');
  ev(g123, 'SIM.setSeed(123); SIM.tick(1440);');
  // 实测：seed 7 当天天气系数 1.0，seed 123 为 0.72，旗舰店日营收 5379 vs 3861
  expect(ev(g7, 'SIM.weatherFactor(214)')).not.toBe(ev(g123, 'SIM.weatherFactor(214)'));
  expect(ev(g7, 'SIM.lastSettle.rev')).not.toBe(ev(g123, 'SIM.lastSettle.rev'));
});

test('堆正确性：乱序入队仍按时间触发，同时间按入队顺序', () => {
  const g = mkLean(8);
  ev(g, `SIM.queue = []; SIM.seq = 0; for (let i = 0; i < 200; i++) SIM.schedule({ day: 214, min: 600 + (i * 37) % 600, kind: 'payday', label: '测' + i });`);
  expect(ev(g, 'SIM.queue.length')).toBe(200);
  // peekQueue 取前 8 个应为全局最早的 8 个
  const peek = ev(g, 'SIM.peekQueue(8)');
  expect(peek.length).toBe(8);
  expect(peek.map(e => e.at)).toEqual([...peek.map(e => e.at)].sort((x, y) => x - y));
  expect(peek[0].at).toBe(214 * 1440 + 600);
  // 全部出队：时间单调不减
  const ats = ev(g, `(() => { const out = []; while (SIM.queue.length) out.push(SIM._heapPop().at); return out; })()`);
  expect(ats.length).toBe(200);
  for (let i = 1; i < ats.length; i++) expect(ats[i]).toBeGreaterThanOrEqual(ats[i - 1]);
  // 同时间按入队顺序（id 单调）
  ev(g, `SIM.queue = []; SIM.seq = 0; SIM.schedule({ day: 214, min: 700, kind: 'payday', label: '先' }); SIM.schedule({ day: 214, min: 700, kind: 'payday', label: '中' }); SIM.schedule({ day: 214, min: 700, kind: 'payday', label: '后' });`);
  const labels = ev(g, `(() => { const out = []; while (SIM.queue.length) out.push(SIM._heapPop().label); return out; })()`);
  expect(labels).toEqual(['先', '中', '后']);
});

test('对象池复用：旗舰店跑一天，顾客对象被复用且列表内无重复对象', () => {
  const g = mkLean(8);
  ev(g, 'SIM.tick(1440)');
  const stats = ev(g, 'SIM._poolStats');
  const arrived = ev(g, 'SIM.flowState(SIM.data.stores()[0]).arrived');
  expect(stats.reused).toBeGreaterThan(0); // 实测一天：新建 33，复用 131
  expect(stats.created + stats.reused).toBe(arrived); // 每次到店恰好取一个对象
  expect(ev(g, '(() => { const c = SIM.flows[SIM.flagshipId].customers; return new Set(c).size === c.length; })()')).toBe(true);
});

test('结算整数分：分字段为整数且恒等式成立，总账恒等式成立（V2 契约）（fast-check）', () => {
  /* V2 契约（SIMV2 定案）：同 sim.test.js——人工不进日结利润公式（发薪日凭单据出账），
   * 不再断言「现金变动等于利润」；改断言总账恒等式：当日 Σjournal 净额 == 当日各科目
   * 事件汇总净额（journalDaily 当日 inC−outC 增量），且任意时刻
   * cash == openingC + journalDroppedC + Σjournal（逐分）。
   * mkLean 无 GAME，本用例单独注入最小 GAME.state 桩并加载 ledger.js（其余用例不受影响）。 */
  const g = mkLean(8);
  ev(g, `globalThis.GAME = { state: {
    time: { day: 214, min: 630 },
    money: { cash: GAME_CASH, loan: GAME_LOAN, journal: [], journalDaily: {}, openingC: 0, journalDroppedC: 0 },
    stores: { list: BIZ.storesX }, depts: { list: [] }, employees: { list: [] },
    inventory: { items: BIZ.inv, orders: BIZ.pos }, evlog: [], sim2: {}
  }, _bump: function () {}, emit: function () {}, on: function () {}, sel: null };`);
  runInContext(LEDGER_SRC, g, { filename: 'ledger.js' });
  ev(g, 'LEDGER.ensure()');
  fc.assert(fc.property(
    fc.integer({ min: 20, max: 120 }), fc.integer({ min: 5, max: 40 }),
    fc.integer({ min: 120, max: 400 }), fc.integer({ min: 40, max: 100 }),
    fc.integer({ min: 1, max: 999 }),
    (seats, staff, area, health, id) => {
      ev(g, 'SIM.settled = {};');
      ev(g, `globalThis.__s = { id: ${1000 + id}, name: '测店${id}', seats: ${seats}, staff: ${staff}, area: ${area}, health: ${health} };`);
      const jLen0 = ev(g, 'GAME.state.money.journal.length');
      const jd0 = ev(g, 'GAME.state.money.journalDaily[214] ? GAME.state.money.journalDaily[214].inC - GAME.state.money.journalDaily[214].outC : 0');
      const r = ev(g, `SIM.settleDay(__s, 214)`);
      if (!r) return false;
      const jNet = ev(g, `GAME.state.money.journal.slice(${jLen0}).reduce((n, e) => n + e.amountC, 0)`);
      const jdNet = ev(g, 'GAME.state.money.journalDaily[214] ? GAME.state.money.journalDaily[214].inC - GAME.state.money.journalDaily[214].outC : 0') - jd0;
      const cashIdentity = ev(g, 'LEDGER.verify().ok') &&
        ev(g, 'Math.round(GAME.state.money.cash * 100)') ===
          ev(g, 'GAME.state.money.openingC + (GAME.state.money.journalDroppedC || 0) + GAME.state.money.journal.reduce((n, e) => n + e.amountC, 0)');
      return Number.isInteger(r.revC) && Number.isInteger(r.rentC) && Number.isInteger(r.laborC)
        && Number.isInteger(r.foodC) && Number.isInteger(r.profitC)
        && r.profitC === r.revC - r.rentC - r.foodC
        && r.rev * 100 === r.revC && r.profit === r.rev - r.rent - r.food
        && jNet === jdNet && cashIdentity;
    }), { numRuns: 60 });
});

/** 预热一天后测 5 个单日快进，取中位数（去 JIT 预热与单次抖动）。
 * 断言用墙钟：CPU 时间会把 V8 后台线程（JIT/GC）也算进来，实测比墙钟还高且更抖，
 * 不是更稳的标尺。共享 VM 上墙钟会随并行负载波动，参考数以 `node bench-sim.mjs`
 * （单进程）的结果为准；这里的中位数只防数量级回归。 */
function medianDayMs(n) {
  const g = mkLean(n);
  ev(g, 'SIM.tick(1440)'); // 预热
  const wall = [];
  for (let i = 0; i < 5; i++) {
    const t0 = performance.now();
    ev(g, 'SIM.tick(1440)');
    wall.push(performance.now() - t0);
  }
  wall.sort((a, b) => a - b);
  console.log(`[perf] ${n} 家店快进 1 天：墙钟中位数 ${wall[2].toFixed(1)}ms（五次 ${wall.map(x => x.toFixed(0)).join('/')}）`);
  return wall[2];
}

/** 预算断言：首测超预算时重测 1 次，取两次中位数中较小者——两次都超才判失败。 */
function medianDayMsWithRetry(n, budgetMs, label) {
  const first = medianDayMs(n);
  if (first < budgetMs) return first;
  console.log(`[perf] ${label} 首测 ${first.toFixed(1)}ms 超预算 ${budgetMs}ms，重测一次去抖…`);
  const second = medianDayMs(n);
  console.log(`[perf] ${label} 重测 ${second.toFixed(1)}ms`);
  return Math.min(first, second);
}

/* v2.8：68 店与 200 店预算断言拆为独立用例——此前同处一个用例，68 店先失败时
 * 200 店断言从未执行。预算数字与重试规则一字不动（68 店 ≤150ms、200 店 ≤550ms，
 * 预热后 5 次中位数，失败重测 1 次取较小者）。 */
test('性能预算：68 家店快进 1 天 ≤150ms（预热后 5 次中位数，失败重测 1 次）', () => {
  expect(medianDayMsWithRetry(68, 150, '68 店')).toBeLessThan(150);
}, 120000);

test('性能预算：200 家店快进 1 天 ≤550ms（预热后 5 次中位数，失败重测 1 次）', () => {
  expect(medianDayMsWithRetry(200, 550, '200 店')).toBeLessThan(550);
}, 120000);

/* ===== v2.8：新鲜世界口径（report-only，只报数、不设门禁） =====
 * 背景：lean 现有验收口径是「同一世界预热 1 天后连续测 5 次取中位数」，JIT 已热；
 * 真实首日（新开存档第 1 天）是全新世界 + JIT 冷启动，首日快进耗时更高——
 * 新鲜世界 lean 中位数 156.6ms，已超 150ms 预算（见 PERF-BUDGET-V22.md §7）。
 * 本用例只报数：11 个全新 mkLean(68) 世界，种子 42+i，每个世界不预热、直接
 * 计时首个 SIM.tick(1440)（第 214 天）；世界构造（vm 上下文 + sim.js 载入）
 * 不计入耗时，只计 tick 本身（含 JIT 冷启动）。报中位数/均值/11 次分布。
 * 刻意无预算断言（唯一的两个断言只是测量有效性：11 次都有数、中位数为正有限数，
 * 防止静默测到空转）；lean 150ms / 200 店 550ms / 全栈 1200ms 预算与验收测试一字不动。 */
function freshWorldDayMs(n, count) {
  const wall = [];
  for (let i = 0; i < count; i++) {
    const g = mkLean(n);
    ev(g, `SIM.setSeed(${42 + i});`);
    const t0 = performance.now();
    ev(g, 'SIM.tick(1440)');
    wall.push(performance.now() - t0);
  }
  wall.sort((a, b) => a - b);
  const mean = wall.reduce((a, b) => a + b, 0) / wall.length;
  const median = wall[Math.floor(wall.length / 2)];
  console.log(`[perf] 新鲜世界 ${n} 家店首日快进（无预热、JIT 冷启动）：中位数 ${median.toFixed(1)}ms、均值 ${mean.toFixed(1)}ms（${count} 个新鲜世界 ${wall.map(x => x.toFixed(0)).join('/')}）`);
  return { median, mean, runs: wall };
}

test('性能口径（新鲜世界，report-only）：68 店首日快进耗时只报数、不设门禁', () => {
  const r = freshWorldDayMs(68, 11);
  expect(r.runs).toHaveLength(11);
  expect(Number.isFinite(r.median)).toBe(true);
  expect(r.median).toBeGreaterThan(0);
}, 120000);

/* ===== v2.2 性能预算专项：全栈 68 店快进回归 =====
 * 世界形态锚点（防退化为空转世界）：8 家详细店 + 60 家聚合店，种子 42，第 215 天
 * 订单 14306、营收 ¥472,098（优化前后逐位一致）。数值锚点是刻意的——工作量变了
 * 预算就失去可比性；若模拟规则改了这些数，须同步重定预算（见 PERF-BUDGET-V22.md），
 * 不要只改断言。墙钟阈值 1200ms 的依据同文件头：优化后典型中位数 631–689ms，
 * 极端负载下实测中位数 979ms，1200ms ≈ 典型值 1.8×、极端值 1.2×；中位数 + 失败
 * 重测取较小者，去抖规则与 lean 预算同款。 */
function medianFullDayMs() {
  const g = createFull68World(42);
  ev(g, 'SIM.tick(1440)'); // 预热
  const wall = [];
  for (let i = 0; i < 5; i++) {
    const t0 = performance.now();
    ev(g, 'SIM.tick(1440)');
    wall.push(performance.now() - t0);
  }
  wall.sort((a, b) => a - b);
  console.log(`[perf] 全栈 68 店快进 1 天：墙钟中位数 ${wall[2].toFixed(1)}ms（五次 ${wall.map(x => x.toFixed(0)).join('/')}）`);
  return wall[2];
}

test('性能预算（全栈）：68 店（8 详细 + 60 聚合）快进 1 天 ≤1200ms（预热后 5 次中位数，失败重测 1 次）', () => {
  const g0 = createFull68World(42);
  expect(ev(g0, 'GAME.state.stores.list.length')).toBe(8);
  expect(ev(g0, 'SIM.aggStores().length')).toBe(60);
  ev(g0, 'SIM.tick(1440)'); // 预热（第 214 天）
  const ls0 = ev(g0, 'SIM.lastSettle');
  expect(ls0.orders).toBeGreaterThan(10000);
  ev(g0, 'SIM.tick(1440)'); // 第 215 天：工作量锚点
  const ls = ev(g0, 'SIM.lastSettle');
  expect(ls.orders).toBe(14317); // v2.96 天气咬合重定锚点（+11 单）
  expect(Math.round(ls.rev)).toBe(472461); // v2.96 天气咬合重定
  const first = medianFullDayMs();
  if (first < 1200) { expect(first).toBeLessThan(1200); return; }
  console.log(`[perf] 全栈 68 店首测 ${first.toFixed(1)}ms 超预算 1200ms，重测一次去抖…`);
  const second = medianFullDayMs();
  console.log(`[perf] 全栈 68 店重测 ${second.toFixed(1)}ms`);
  expect(Math.min(first, second)).toBeLessThan(1200);
}, 120000);

/* ===== v2.0 D3 专项：发薪队列 burst 与顾客 Agent 确定性 ===== */
const CUST2_SRC = fs.readFileSync(path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', 'customer', 'cust2.js'), 'utf8');

/** bench 世界（bench-sim.mjs mkWorld 同构：188 员工 + 13 部门），供发薪队列 burst
 * 测试用——精简世界 EMP 为空时 disbursePayroll 走「暂无在职员工数据」早退，测不到快路径。 */
function mkFull(n, withCust2) {
  const stores = [];
  for (let i = 0; i < n; i++) {
    stores.push({
      id: i + 1, name: i === 0 ? '天河城店' : '门店' + (i + 1), city: '广州', zone: '天河区',
      seats: 32 + ((i * 37) % 33), staff: 6 + ((i * 53) % 8),
      area: 180 + ((i * 91) % 161), health: 75 + ((i * 29) % 21), mgr: '陈晨',
    });
  }
  const depts = ['ceo', 'ops', 'scm', 'mkt', 'fin', 'hr', 'it', 'exp', 'qa', 'law', 'aud', 'str', 'cs']
    .map((id, i) => ({ id, name: '部门' + id, lead: '总监' + i, hc: 10, budget: 100, used: 50 + ((i * 37) % 40), eff: 85 }));
  const emps = [];
  for (let i = 0; i < 188; i++) {
    emps.push({
      id: i + 1, name: '员工' + (i + 1), dept: depts[i % 13].id, pos: '岗位', level: i < 26 ? '经理' : '中级',
      ability: 55 + ((i * 41) % 40), perf: 60 + ((i * 31) % 35),
      potential: i % 5 === 0 ? '高' : '中', salary: 8000 + ((i * 137) % 8000),
      workload: 85 + ((i * 17) % 35), mood: 70, stress: 45, energy: 80, satisfaction: 75,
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
  if (withCust2) runInContext(CUST2_SRC, ctx, { filename: 'cust2.js' });
  /* legacy 世界（withCust2 为假，不加载 cust2.js）：阶段 5 整切后 V1 到店路径只在
   * SIM_V1_FALLBACK 开时可跑（SPEC §7.1 S4：无 cust2 的测试夹具同款置位）；
   * withCust2 为真时走 V2，不置位。 */
  if (!withCust2) ev(ctx, 'SIM_V1_FALLBACK = true;');
  ev(ctx, 'SIM.reset(); SIM.bind();');
  return ctx;
}

test('性能预算：200 个发薪事件连发 <100ms（欠薪快路径；优化前约 500–1000ms）', () => {
  const times = [];
  for (let i = 0; i < 3; i++) {
    const g = mkFull(68);
    ev(g, `SIM.queue = []; SIM.seq = 0; for (let i = 0; i < 200; i++) SIM.schedule({ day: 214, min: 600 + (i * 37) % 600, kind: 'payday', label: '测' + i });`);
    const t0 = performance.now();
    ev(g, 'SIM.min = 1439; SIM.runDue();');
    times.push(performance.now() - t0);
    expect(ev(g, 'SIM.payroll.slips.length')).toBe(1);
    expect(ev(g, 'SIM.payroll.arrears.length')).toBe(1);
  }
  times.sort((a, b) => a - b);
  console.log(`[perf] 发薪 200 连发：${times.map(x => x.toFixed(1)).join('/')}ms，中位数 ${times[1].toFixed(1)}ms`);
  expect(times[1]).toBeLessThan(100);
}, 60000);

test('发薪快路径语义：欠薪已存在时重复调用返回值与旧路径一致；补现金后同月核发仍转已发', () => {
  /* 残余边界（disbursePayroll 快路径）：仅当建单后发生降薪/下调五险一金比例且现金恰落在
   * “当前应付 ≤ 现金 < stored 总额”窄带内时，快路径会把本次核发推迟到现金 ≥ stored 总额时；
   * 金额与最终状态不变，只影响核发时点。门店累计只增不减（成功核发才清零，清零时欠薪单
   * 已转已发），月度发薪节奏下该窄带几乎不可达；人数减少时快路径有安全阀（回落旧计算）。 */
  const g = mkFull(68);
  ev(g, `SIM.queue = []; SIM.seq = 0; for (let i = 0; i < 200; i++) SIM.schedule({ day: 214, min: 600 + (i * 37) % 600, kind: 'payday', label: '测' + i });`);
  ev(g, 'SIM.min = 1439; SIM.runDue();');
  expect(ev(g, 'SIM.payroll.slips.length')).toBe(1);
  expect(ev(g, 'SIM.payroll.slips[0].status')).toBe('欠薪');
  // 重复调用：同一张单据、同一 need，不新建单据/欠薪记录
  const r1 = ev(g, 'SIM.disbursePayroll()');
  const r2 = ev(g, 'SIM.disbursePayroll()');
  expect(r1).toEqual(r2);
  expect(r1.ok).toBe(false);
  expect(r1.arrears).toBe(true);
  expect(r1.already).toBe(true);
  expect(ev(g, 'SIM.payroll.slips.length')).toBe(1);
  expect(ev(g, 'SIM.payroll.arrears.length')).toBe(1);
  // 补现金后同月核发：快路径不拦截（现金已 ≥ stored 总额），原地转已发，仍只有一张单据
  ev(g, 'GAME_CASH = 5000000');
  const r3 = ev(g, 'SIM.disbursePayroll()');
  expect(r3.ok).toBe(true);
  expect(ev(g, 'SIM.payroll.slips.length')).toBe(1);
  expect(ev(g, 'SIM.payroll.slips[0].status')).toBe('已发');
  expect(ev(g, 'SIM.payroll.slips[0].id')).toBe(r1.slip.id);
}, 60000);

/** 顾客 Agent 确定性：同一种子跑一整天（cust2 路径），结算 + 日统计 + 现金完全相同。
 * 锁 v2.0 两处优化（cust2DemandSlice 幂等键前移、效用按客层缓存）：二者只动计算顺序/
 * 缓存，不动随机流；此测试任一输出位不同即说明优化改了语义。 */
function runCust2Day(seed) {
  const g = mkFull(8, true);
  ev(g, `SIM.setSeed(${seed}); SIM.schedule({ day: 214, min: 700, kind: 'payday', label: '发薪' }); SIM.schedule({ day: 214, min: 800, kind: 'delivery', label: '到货' });`);
  ev(g, 'SIM.tick(1440)');
  return JSON.stringify({
    settle: ev(g, 'SIM.lastSettle'),
    cash: ev(g, 'GAME_CASH'),
    log: ev(g, 'SIM.logArr'),
    tierBLen: ev(g, '(SIM._tierB||[]).length'),
    dayStats: JSON.parse(ev(g, 'JSON.stringify(cust2State().dayStats)')),
  });
}

test('顾客 Agent 确定性：同一种子两次运行，结算/日统计/现金完全相同', () => {
  expect(runCust2Day(42)).toBe(runCust2Day(42));
  expect(runCust2Day(7)).not.toBe(runCust2Day(42));
}, 120000);
