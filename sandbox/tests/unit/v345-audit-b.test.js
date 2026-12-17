/* twin v3.45 深查 B 组回归，先红后绿：
 * 一、v3.44 生活圈/班组/品牌：序号撞号（指纹不变）、停业店
 *     占同时名额、stats 与轮次对不上仍白拿好处、冷却表自报
 *     清零绕过、坏档台账无界挤出真轮次、未来日子提前过期、
 *     未来安排日自报、假店/筹备店冒充营业招客、扣钱回调重入
 *     并发绕过（双扣/超名额）、天文数进卡面。
 * 二、全域：九新系统 tick 挂日界、残差指纹登记（同日安排
 *     当天/明天到客咬合）、存档恢复强制覆盖防串档、cross
 *     子键登记、死按钮、CSV、文案禁令、tick 幂等快进一致、
 *     68 店性能。 */
import { test, expect } from 'vitest';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createGame, ev, put } from './harness.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const load = (g, f) => runInContext(fs.readFileSync(path.join(SB, f), 'utf8'), g, { filename: f });
const J = (g, code) => JSON.parse(ev(g, `JSON.stringify(${code})`));
const cash = g => ev(g, 'GAME.state.money.cash');

const STORES = `GAME.state.stores.list = [
  { id: 1, name: '行无疆·上海1店', city: '上海', zone: '陆家嘴', kind: '快餐', status: '营业中', seats: 60, staff: 12, revenue: 9000 },
  { id: 2, name: '行无疆·广州1店', city: '广州', zone: '客村', kind: '粤菜', status: '营业中', seats: 90, staff: 13, revenue: 8000 },
  { id: 3, name: '行无疆·杭州1店', city: '杭州', zone: '下沙大学城', kind: '火锅', status: '营业中', seats: 80, staff: 13, revenue: 7000 },
  { id: 4, name: '行无疆·深圳1店', city: '深圳', zone: '海岸城', kind: '粤菜', status: '停业', seats: 60, staff: 10, revenue: 0 },
  { id: 5, name: '行无疆·北京1店', city: '北京', zone: '望京', kind: '川湘菜', status: '营业中', seats: 70, staff: 11, revenue: 7500 },
  { id: 6, name: '行无疆·成都1店', city: '成都', zone: '春熙路', kind: '火锅', status: '营业中', seats: 70, staff: 11, revenue: 7200 },
  { id: 7, name: '行无疆·筹备店', city: '广州', zone: '客村', kind: '粤菜', status: '筹备中', seats: 60, staff: 10, revenue: 8000 }
];
GAME.state.money.cash = 2000000;
GAME.state.storeops = { roster: { byStore: {} } };`;

function fresh(mods) {
  const g = createGame();
  for (const f of mods) load(g, f);
  ev(g, STORES);
  put(g, 'confirm', () => true);
  return g;
}
const popGame = () => fresh(['pop-ops.js', 'pop-env-ops.js', 'pop-social-ops.js',
  'pop-flow-ops.js', 'pop-near-ops.js', 'pop-route-ops.js', 'pop-life-ops.js']);
const crewGame = () => fresh(['store-crew-ops.js']);
const brandGame = () => {
  const g = fresh(['brand-ops.js']);
  /* 一本账在场：会员账桩（只给 brand 读的那几个数） */
  ev(g, `memberDeep336View = function () { return { book: {
    total: 80000, activeTotal: 56000, sleepTotal: 9000 } }; };
  mktLedgerWinnerOf = function () { return { id: 'mkl3' }; };`);
  return g;
};

test('生活圈序号撞号：seq 到顶后同日两次安排序号必须不同（指纹要变）', () => {
  const g = popGame();
  ev(g, `GAME.state.cross.poplife344 = { v: 1, seq: 1000000, engagedDay: 200,
    programs: {}, stats: { launches: 0, costTotal: 0 }, log: [] };`);
  expect(J(g, 'popLife344Arrange(2)').ok).toBe(true);
  const seq1 = ev(g, 'GAME.state.cross.poplife344.seq');
  expect(J(g, 'popLife344Arrange(5)').ok).toBe(true);
  const seq2 = ev(g, 'GAME.state.cross.poplife344.seq');
  expect(seq2).not.toBe(seq1);
});

test('生活圈：停业店的轮次不占三家名额；stats 对不上的自报轮次不给好处', () => {
  const g = popGame();
  ev(g, `GAME.state.cross.poplife344 = { v: 1, seq: 3, engagedDay: 210,
    programs: {
      '1': { startDay: 212, untilDay: 218, cost: 840, fit: 0.8, expiredNotified: 0 },
      '2': { startDay: 212, untilDay: 218, cost: 960, fit: 0.8, expiredNotified: 0 },
      '4': { startDay: 212, untilDay: 218, cost: 840, fit: 0.8, expiredNotified: 0 }
    }, stats: { launches: 3, costTotal: 2640 }, log: [] };`);
  /* 深圳店停业中，它的轮次招不到客，也不该挡住北京店办 */
  expect(ev(g, 'popLife344Bonus(4)')).toBe(0);
  const q = J(g, 'popLife344Quote(5)');
  expect(q.runningCount).toBe(2);
  expect(q.can).toBe(true);
  /* 自报轮次：花了钱的记录在、总账却一分没记——不认 */
  const g2 = popGame();
  ev(g2, `GAME.state.cross.poplife344 = { v: 1, seq: 1, engagedDay: 214,
    programs: { '2': { startDay: 214, untilDay: 220, cost: 99999, fit: 1, expiredNotified: 0 } },
    stats: { launches: 0, costTotal: 0 }, log: [] };`);
  expect(ev(g2, 'popLife344Bonus(2)')).toBe(0);
});

test('班组：冷却表自报清零绕不过轮次本身；停业店轮次不占三家名额', () => {
  const g = crewGame();
  /* 广州店借调轮次 208–212 管完（endDay 213），歇到 220；
   * 坏档把 cooldowns 清零，照样不许马上再办。 */
  ev(g, `GAME.state.cross.storecrew344 = { v: 1, seq: 1, lastTickDay: 214,
    rounds: [{ id: 'scw344-1', kind: 'borrow', storeId: 2, storeName: '行无疆·广州1店',
      day: 207, startDay: 208, endDay: 213, cost: 1640, bonus: 0.004,
      gap: 4, worstRole: 'server', endedLogged: true }],
    cooldowns: { '2': { borrow: 0, relief: 0 } },
    stats: { borrow: 1, relief: 0, spent: 1640 }, log: [] };`);
  const v = J(g, 'storeCrew344View(2)');
  expect(v.actions.borrow.can).toBe(false);
  expect(v.actions.borrow.cooldownUntil).toBeGreaterThan(214);
  /* 三家在办里有一家已停业：不占名额，第四家够格的能办 */
  const g2 = crewGame();
  ev(g2, `GAME.state.cross.storecrew344 = { v: 1, seq: 3, lastTickDay: 214,
    rounds: [
      { id: 'scw344-1', kind: 'borrow', storeId: 1, storeName: '上海1店', day: 214, startDay: 215, endDay: 220, cost: 1460, bonus: 0.004, gap: 3, worstRole: 'server', endedLogged: false },
      { id: 'scw344-2', kind: 'borrow', storeId: 3, storeName: '杭州1店', day: 214, startDay: 215, endDay: 220, cost: 1580, bonus: 0.004, gap: 3, worstRole: 'server', endedLogged: false },
      { id: 'scw344-3', kind: 'borrow', storeId: 4, storeName: '深圳1店', day: 214, startDay: 215, endDay: 220, cost: 1460, bonus: 0.004, gap: 3, worstRole: 'server', endedLogged: false }
    ], cooldowns: {}, stats: { borrow: 3, relief: 0, spent: 4500 }, log: [] };`);
  const v2 = J(g2, 'storeCrew344View(2)');
  expect(v2.actions.borrow.concurrent).toBe(2);
  expect(v2.actions.borrow.can).toBe(true);
  /* stats 对不上的自报轮次不给好处 */
  const g3 = crewGame();
  ev(g3, `GAME.state.cross.storecrew344 = { v: 1, seq: 1, lastTickDay: 214,
    rounds: [{ id: 'scw344-1', kind: 'relief', storeId: 2, storeName: '广州1店',
      day: 213, startDay: 214, endDay: 218, cost: 9000, bonus: 0.007,
      gap: 9, worstRole: 'server', endedLogged: false }],
    cooldowns: {}, stats: { borrow: 0, relief: 0, spent: 0 }, log: [] };`);
  expect(ev(g3, 'storeCrew344Bonus(2)')).toBe(0);
});

test('班组坏档台账无界：上万条假轮次/日志清洗有界，真轮次不被挤出', () => {
  const g = crewGame();
  ev(g, `var rounds = [];
    for (var i = 0; i < 8000; i++) {
      rounds.push({ id: 'scw344-' + (1000 + i), kind: 'borrow', storeId: 1,
        storeName: '上海1店', day: 100 + (i % 50), startDay: 101 + (i % 50),
        endDay: 106 + (i % 50), cost: 1460, bonus: 0.004, gap: 3,
        worstRole: 'server', endedLogged: true });
    }
    rounds.push({ id: 'scw344-9', kind: 'borrow', storeId: 2, storeName: '广州1店',
      day: 213, startDay: 214, endDay: 219, cost: 1640, bonus: 0.0042,
      gap: 4, worstRole: 'server', endedLogged: false });
    var log = [];
    for (var j = 0; j < 8000; j++) log.push({ day: 200, text: '旧话' + j });
    GAME.state.cross.storecrew344 = { v: 1, seq: 9000, lastTickDay: 214,
      rounds: rounds, cooldowns: {},
      stats: { borrow: 8001, relief: 0, spent: 20000000 }, log: log };`);
  const t0 = Date.now();
  const bonus = ev(g, 'storeCrew344Bonus(2)');
  const ms = Date.now() - t0;
  expect(bonus).toBeGreaterThan(0); /* 真轮次还在，没被假台账挤掉 */
  expect(ev(g, 'GAME.state.cross.storecrew344.rounds.length')).toBeLessThanOrEqual(60);
  expect(ev(g, 'GAME.state.cross.storecrew344.log.length')).toBeLessThanOrEqual(40);
  expect(ms).toBeLessThan(500);
});

test('品牌：未来 tick 不提前过期、未来安排日自报不认、stats 对不上不给好处', () => {
  const g = brandGame();
  expect(J(g, "brand344Act('care')").ok).toBe(true);
  const before = cash(g);
  /* 传未来日子 tick：不许把还没到期的轮次提前办完记账 */
  expect(J(g, 'brand344Tick(9999)')).toEqual({ programExpired: 0 });
  expect(ev(g, 'GAME.state.cross.brand344.program.expiredNotified')).toBe(0);
  expect(ev(g, 'GAME.state.cross.brand344.log.length')).toBe(1);
  expect(cash(g)).toBe(before);
  /* 安排日排到未来 30 天的自报轮次：不认、不招客 */
  const g2 = brandGame();
  ev(g2, `GAME.state.cross.brand344 = { v: 1, seq: 1, engagedDay: 214,
    program: { id: 'br344-1', kind: 'refresh', arrangedDay: 244, startDay: 245,
      untilDay: 265, cost: 24000, sourcesPresent: 4, snapshot: {}, expiredNotified: 0 },
    stats: { runs: 1, spent: 24000, refreshRuns: 1, careRuns: 0 }, log: [] };`);
  expect(J(g2, 'brand344View()').program).toBeNull();
  expect(ev(g2, 'brand344TrafficClaim(1, 250)')).toBe(0);
  /* 总账一分没记的自报轮次不认 */
  const g3 = brandGame();
  ev(g3, `GAME.state.cross.brand344 = { v: 1, seq: 1, engagedDay: 213,
    program: { id: 'br344-1', kind: 'refresh', arrangedDay: 213, startDay: 214,
      untilDay: 234, cost: 24000, sourcesPresent: 4, snapshot: {}, expiredNotified: 0 },
    stats: { runs: 0, spent: 0, refreshRuns: 0, careRuns: 0 }, log: [] };`);
  expect(ev(g3, 'brand344TrafficClaim(1)')).toBe(0);
});

test('品牌假店停业：冒充营业的店对象、筹备店、名单外假店一律不招客', () => {
  const g = brandGame();
  expect(J(g, "brand344Act('refresh')").ok).toBe(true);
  ev(g, 'GAME.state.time.day = 215; gDay = 215;');
  expect(ev(g, 'brand344TrafficClaim(1)')).toBeGreaterThan(0);
  /* 直传对象把停业店写成营业中：只认真实名单那一家 */
  expect(ev(g, `brand344TrafficClaim({ id: 4, name: '假深圳店', status: '营业中' })`)).toBe(0);
  expect(ev(g, 'brand344TrafficClaim(4)')).toBe(0);
  expect(ev(g, 'brand344TrafficClaim(7)')).toBe(0); /* 筹备中还没开门 */
  expect(ev(g, `brand344TrafficClaim({ id: 88, name: '假店', status: '营业中' })`)).toBe(0);
});

/* 扣钱回调里重入安排：内层必须被拒，外层只扣一次钱 */
function reenter(g, innerCode) {
  ev(g, `var __origSpend = GAME.mut.money.spend; var __reentered = false;
    var __inner = null;
    GAME.mut.money.spend = function (amount, why, opts) {
      if (!__reentered) { __reentered = true; __inner = ${innerCode}; }
      return __origSpend(amount, why, opts);
    };`);
}
test('冷却并发绕过：扣钱回调重入安排三摊都拒、只扣一次', () => {
  const g = popGame();
  const c0 = cash(g);
  reenter(g, 'popLife344Arrange(5)');
  const r = J(g, 'popLife344Arrange(2)');
  expect(r.ok).toBe(true);
  expect(J(g, '__inner').ok).toBe(false);
  expect(c0 - cash(g)).toBe(r.cost);
  expect(Object.keys(J(g, 'GAME.state.cross.poplife344.programs'))).toEqual(['2']);

  const g2 = crewGame();
  const c2 = cash(g2);
  reenter(g2, "storeCrew344Arrange(3, 'borrow')");
  const r2 = J(g2, "storeCrew344Arrange(2, 'borrow')");
  expect(r2.ok).toBe(true);
  expect(J(g2, '__inner').ok).toBe(false);
  expect(c2 - cash(g2)).toBe(r2.cost);
  expect(ev(g2, 'GAME.state.cross.storecrew344.rounds.length')).toBe(1);

  const g3 = brandGame();
  const c3 = cash(g3);
  reenter(g3, "brand344Act('care')");
  const r3 = J(g3, "brand344Act('refresh')");
  expect(r3.ok).toBe(true);
  expect(J(g3, '__inner').ok).toBe(false);
  expect(c3 - cash(g3)).toBe(24000);
  expect(ev(g3, 'GAME.state.cross.brand344.stats.runs')).toBe(1);
});

test('天文数：三摊读数/卡面不摆 Infinity/NaN/天文数字', () => {
  const g = brandGame();
  ev(g, `mktLedgerView = function () { return { campaigns: [
      { status: '复盘', attribution: { totalCost: 1e308, incremental: 1e308, newCustomers: 1e308 } },
      { status: '复盘', attribution: { totalCost: 1e308, incremental: -1e308, newCustomers: 1e308 } }
    ], running: [{}, {}] }; };
    memberDeep336View = function () { return { book: {
      total: 1e308, activeTotal: 1e308, sleepTotal: 1e308 } }; };
    orderReview336Worst = function () { return [
      { reviews: 1e308, goodCount: 1e308, badCount: 1e308, score: 1e308 }]; };
    rivalSent338View = function () { return { active: [{}],
      drag: 1e308, sentiment: { heat: 1e308, heatLabel: '很热', trend: '口碑向好',
        trendMark: '▲', score: 1e308, badPct: 1e308 } }; };`);
  const html = ev(g, 'brand344CardHTML()');
  expect(html).not.toMatch(/Infinity|NaN|e\+308/);
  const v = J(g, 'brand344View()');
  for (const r of v.readings) {
    expect(r.text).not.toMatch(/Infinity|NaN/);
    for (const k of Object.keys(r.facts)) {
      const val = r.facts[k];
      if (typeof val === 'number') expect(Math.abs(val)).toBeLessThan(1e12);
    }
  }
  /* 生活圈/班组：营收与人均消费天文数收回界内 */
  const g2 = popGame();
  ev(g2, `GAME.state.stores.list[1].revenue = 1e308;
    popProfileOf = function () { return { youth: 9, income: 9, office: 9, family: 9,
      student: 9, priceSens: 9, takeout: 9, night: 9, walk: 9, car: 9, metro: 9,
      bus: 9, avgSpend: 1e308 }; };`);
  const life = J(g2, 'popLife344Of(2)');
  expect(life.revenue).toBeLessThan(1e9);
  expect(life.mix.avgSpend).toBeLessThan(1e6);
  expect(ev(g2, 'popLife344CardHTML(2)')).not.toMatch(/Infinity|NaN|e\+308/);
  const g3 = crewGame();
  ev(g3, 'GAME.state.stores.list[1].revenue = 1e308;');
  expect(J(g3, 'storeCrew344View(2)').revenue).toBeLessThan(1e9);
  expect(ev(g3, 'storeCrew344CardHTML()')).not.toMatch(/Infinity|NaN|e\+308/);
});

test('tick 幂等快进一致：逐日调与跳天调到期只记一次、结果一致', () => {
  const mk = () => {
    const g = popGame();
    expect(J(g, 'popLife344Arrange(2)').ok).toBe(true);
    return g;
  };
  const a = mk(); const b = mk();
  for (let d = 215; d <= 230; d++) {
    ev(a, `GAME.state.time.day = ${d}; gDay = ${d}; popLife344Tick(${d});`);
  }
  ev(b, 'GAME.state.time.day = 230; gDay = 230;');
  expect(J(b, 'popLife344Tick(230)')).toEqual({ programsExpired: 1 });
  expect(J(b, 'popLife344Tick(230)')).toEqual({ programsExpired: 0 });
  const logA = J(a, 'GAME.state.cross.poplife344.log');
  const logB = J(b, 'GAME.state.cross.poplife344.log');
  expect(logB).toEqual(logA);
  /* 品牌/班组同理：跳天一次记完，重复调不重复记 */
  const g = brandGame();
  expect(J(g, "brand344Act('care')").ok).toBe(true);
  ev(g, 'GAME.state.time.day = 260; gDay = 260;');
  expect(J(g, 'brand344Tick(260)')).toEqual({ programExpired: 1 });
  expect(J(g, 'brand344Tick(260)')).toEqual({ programExpired: 0 });
  expect(ev(g, 'GAME.state.cross.brand344.log.length')).toBe(2);
  const g2 = crewGame();
  expect(J(g2, "storeCrew344Arrange(2, 'borrow')").ok).toBe(true);
  ev(g2, 'GAME.state.time.day = 260; gDay = 260;');
  expect(J(g2, 'storeCrew344Tick(260)')).toEqual({ ended: 1 });
  expect(J(g2, 'storeCrew344Tick(260)')).toEqual({ ended: 0 });
});

test('全域接线：九系统 tick/读档/指纹/挂载齐全，死按钮与文案禁令', () => {
  const read = f => fs.readFileSync(path.join(SB, f), 'utf8');
  const sim = read('sim.js'); const save = read('save.js');
  const cust2 = read('customer/cust2.js');
  const ticks = ['delivery342Tick', 'popRoute342Tick', 'finLedger342Tick',
    'orgPeopleTick', 'mktExpect343Tick', 'storeCheckout343Tick',
    'popLife344Tick', 'storeCrew344Tick', 'brand344Tick'];
  for (const fn of ticks) expect(sim.includes(`${fn}(day)`), `${fn} 应挂日界`).toBe(true);
  const keys = ['delivery342', 'poproute342', 'finledger342', 'orgpeople343',
    'mktexpect343', 'storecheckout343', 'poplife344', 'storecrew344', 'brand344'];
  for (const k of keys) expect(save.includes(`'${k}'`), `${k} 应在读档清单`).toBe(true);
  /* 来客截登记指纹；钱账/组织速度两摊不进来客不登记 */
  for (const k of ['delivery342', 'poproute342', 'mktexpect343',
    'storecheckout343', 'poplife344', 'storecrew344', 'brand344']) {
    expect(cust2.includes(`'${k}'`), `${k} 应登记残差指纹`).toBe(true);
  }
  const mounts = [['popLife344Mount', 'wb.js'], ['storeCrew344Mount', 'hq.js'],
    ['brand344CardHTML', 'marketing/abtest.js'], ['brand344Bind', 'marketing/abtest.js'],
    ['popLife344TrafficFactor', 'storeops/storeops.js'],
    ['storeCrew344TrafficFactor', 'storeops/storeops.js'],
    ['brand344MergeBonus', 'marketing-ledger-ops.js']];
  for (const [fn, host] of mounts) {
    expect(read(host).includes(fn), `${fn} 未接进 ${host}`).toBe(true);
  }
  /* 三张新卡按钮入口都有定义、data 按钮都有绑定 */
  const srcs = ['pop-life-ops.js', 'store-crew-ops.js', 'brand-ops.js']
    .map(read).join('\n');
  for (const m of srcs.matchAll(/onclick=\\"([A-Za-z_$][\w$]*)\(/g)) {
    expect(srcs.includes(`function ${m[1]}(`), `onclick ${m[1]} 无定义`).toBe(true);
  }
  for (const attr of ['data-poplife344-store', 'data-poplife344-do', 'data-brand344-act']) {
    expect(srcs.split(attr).length, `${attr} 应有摆按钮+绑定两处`).toBeGreaterThan(2);
  }
  /* 新三摊不另开 CSV 导出（无注入面）；既有三处导出防注入锁定 */
  expect(srcs).not.toMatch(/text\/csv|\.csv|CsvCell/);
  /* 文案禁令：界面字符串不摆实现说法 */
  const banned = ['引擎', '模型', '状态机', 'LLM', '系数', '单一出口',
    '工作台皮肤', '指挥中心', '模型口径', '内部模型', '残差', '指纹',
    '落键', '懒种子', '串档', '毒档', '补跑', '未接上', '未接入'];
  for (const f of ['pop-life-ops.js', 'store-crew-ops.js', 'brand-ops.js']) {
    read(f).split('\n').forEach((line, i) => {
      const t = line.trim();
      if (t.startsWith('//') || t.startsWith('*') || t.startsWith('/*')) return;
      for (const m of line.matchAll(/'([^']*[一-鿿][^']*)'/g)) {
        for (const b of banned) {
          if (m[1].includes(b)) throw new Error(`${f}:${i + 1} 界面含「${b}」`);
        }
      }
    });
  }
});

test('存档恢复强制覆盖：九格读旧档清残留、防串档', () => {
  const g = createGame();
  load(g, 'save.js');
  const keys = ['delivery342', 'poproute342', 'finledger342', 'orgpeople343',
    'mktexpect343', 'storecheckout343', 'poplife344', 'storecrew344', 'brand344'];
  ev(g, keys.map(k => `GAME.state.cross.${k} = { v: 1, seq: 9, log: [] };`).join(''));
  const payload = J(g, 'twinSaveBuildPayload()');
  expect(payload.format).toBe(1);
  const old = JSON.parse(JSON.stringify(payload));
  for (const k of keys) {
    delete old.game.cross[k];
    if (old.twin && old.twin.cross) delete old.twin.cross[k];
  }
  g.__old = old;
  ev(g, 'twinSaveRestorePayload(__old)');
  for (const k of keys) {
    expect(ev(g, `GAME.state.cross.${k}`), `${k} 串档`).toBeUndefined();
  }
});

test('残差指纹：同日办便民日当天到客咬合，借调安排后明天到客咬合', () => {
  const g = createGame();
  for (const f of ['storeops/storeops.js', 'customer/cust2.js', 'pop-ops.js',
    'pop-env-ops.js', 'pop-social-ops.js', 'pop-flow-ops.js', 'pop-near-ops.js',
    'pop-route-ops.js', 'pop-life-ops.js', 'store-crew-ops.js']) load(g, f);
  ev(g, `GAME.state.money.cash = 9000000;
    GAME.state.stores.list = [{ id: 2, name: '行无疆·广州1店', city: '广州',
      zone: '客村', kind: '粤菜', seats: 90, staff: 13, health: 80,
      revenue: 8000, rating: 4.0, status: '营业中' }];
    GAME.state.stores.total = 1;
    GAME.state.storeops = { roster: { byStore: {} } };`);
  put(g, 'confirm', () => true);
  const S = 'GAME.state.stores.list[0]';
  const today0 = ev(g, `custDemandBase(${S}, 214)`);
  const tomorrow0 = ev(g, `custDemandBase(${S}, 215)`);
  expect(today0).toBeGreaterThan(0);
  /* 便民日今天办今天管用：预读过今天需求，办完当天就涨 */
  expect(J(g, 'popLife344Arrange(2)').ok).toBe(true);
  expect(ev(g, `custDemandBase(${S}, 214)`)).toBeGreaterThan(today0);
  /* 借调明天起管用：预读过明天需求，安排后明天就涨 */
  const r = J(g, "storeCrew344Arrange(2, 'borrow')");
  expect(r.ok).toBe(true);
  expect(ev(g, `custDemandBase(${S}, 215)`)).toBeGreaterThan(tomorrow0);
});

test('68 店性能：三摊卡面与来客出口一轮在预算内', () => {
  const g = createGame();
  for (const f of ['pop-ops.js', 'pop-env-ops.js', 'pop-social-ops.js',
    'pop-flow-ops.js', 'pop-near-ops.js', 'pop-route-ops.js', 'pop-life-ops.js',
    'store-crew-ops.js', 'brand-ops.js']) load(g, f);
  ev(g, `GAME.state.money.cash = 9000000;
    GAME.state.stores.list = [];
    for (var i = 1; i <= 68; i++) {
      GAME.state.stores.list.push({ id: i, name: '行无疆·' + i + '店',
        city: '广州', zone: '客村', kind: '粤菜', status: '营业中',
        seats: 60 + (i % 40), staff: 11 + (i % 6), revenue: 8000 });
    }
    GAME.state.storeops = { roster: { byStore: {} } };
    memberDeep336View = function () { return { book: {
      total: 80000, activeTotal: 56000, sleepTotal: 9000 } }; };`);
  put(g, 'confirm', () => true);
  expect(J(g, 'popLife344Arrange(1)').ok).toBe(true);
  expect(J(g, "storeCrew344Arrange(2, 'borrow')").ok).toBe(true);
  expect(J(g, "brand344Act('care')").ok).toBe(true);
  const t0 = Date.now();
  ev(g, `for (var i = 1; i <= 68; i++) {
      popLife344TrafficFactor(i); storeCrew344TrafficFactor(i);
      brand344TrafficClaim(i);
    }`);
  const factorMs = Date.now() - t0;
  const t1 = Date.now();
  ev(g, 'popLife344CardHTML(); storeCrew344CardHTML(); brand344CardHTML();');
  const cardMs = Date.now() - t1;
  /* 来客出口逐店一轮（残差缓存下每天每店至多算一次）远在
   * 150ms 日预算内；三张卡整屏渲染不卡手。 */
  expect(factorMs).toBeLessThan(150);
  expect(cardMs).toBeLessThan(500);
});
