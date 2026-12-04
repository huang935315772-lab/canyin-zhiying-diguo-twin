/* 模拟引擎性能回归测试：步长无关性、确定性、堆正确性、对象池复用、结算整数分、性能预算。
 * 用精简世界（只加载 sim.js，与 bench-sim.mjs 同构的确定性门店生成），避免生活模拟 /
 * 人才系统的随机性干扰确定性断言；性能预算的基准数字见 bench-baseline.json 与 bench-optimized.json。
 * 注意：共享 VM 上绝对耗时会波动，预算测试用预热后 3 次中位数，只防数量级回归；
 * 若它偶发失败，先跑 `node bench-sim.mjs` 看参考数，不要直接放宽预算。 */
import { test, expect } from 'vitest';
import fc from 'fast-check';
import { performance } from 'node:perf_hooks';
import { createContext, runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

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

/** 预热一天后测 3 个单日快进，取中位数（去 JIT 预热与单次抖动）。
 * 断言用墙钟：CPU 时间会把 V8 后台线程（JIT/GC）也算进来，实测比墙钟还高且更抖，
 * 不是更稳的标尺。共享 VM 上墙钟会随并行负载波动，参考数以 `node bench-sim.mjs`
 * （单进程）的结果为准；这里的中位数只防数量级回归。 */
function medianDayMs(n) {
  const g = mkLean(n);
  ev(g, 'SIM.tick(1440)'); // 预热
  const wall = [];
  for (let i = 0; i < 3; i++) {
    const t0 = performance.now();
    ev(g, 'SIM.tick(1440)');
    wall.push(performance.now() - t0);
  }
  wall.sort((a, b) => a - b);
  console.log(`[perf] ${n} 家店快进 1 天：墙钟中位数 ${wall[1].toFixed(1)}ms（三次 ${wall.map(x => x.toFixed(0)).join('/')}）`);
  return wall[1];
}

test('性能预算：68 家店快进 1 天 <100ms、200 家店 <300ms', () => {
  const ms68 = medianDayMs(68);
  expect(ms68).toBeLessThan(100);
  const ms200 = medianDayMs(200);
  expect(ms200).toBeLessThan(300);
}, 60000);
