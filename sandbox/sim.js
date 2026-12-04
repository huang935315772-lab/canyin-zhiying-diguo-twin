/* ================= 实时模拟引擎 SIM · 连续运转的机器 =================
 * 把四个系统串成一台引擎：
 *   ① 连续时间推进 —— SIM.tick(dtMin) 按游戏分钟推进，速度与顶栏共用同一套语义（0 暂停 / 1× / 2× / 4×）；
 *      日边界与小时边界各触发一次回调，所有子系统读同一天。
 *   ② 事件调度 —— SIM.schedule / SIM.runDue，优先队列 + 链式后续事件。
 *   ③ 门店经营结算与实时流程 —— 日结算（客流×客单价×健康×天气/季节/节假日 − 租金/人工/食材）；
 *      小时客流曲线驱动顾客：到店→排队→下单→厨房（厨师数限流）→出餐/配送（骑手池）→结账；
 *      全店跑聚合流量，旗舰店跑逐客明细（与 live3d.js 的 3D 流程同构，只做数据层）。
 *   ④ 员工行为更新 —— 日边界调 lifeTick（若存在），小时边界漂移精力/压力，状态机随引擎事件切换。
 *   ⑤ 总部协同 —— 每天扫描业务信号，部门主动发起审批/任务/项目/预算动作，落到真实记录里。
 *
 * 数据适配：引擎不直接拥有数据。通过 SIM.data 读数——有中央数据仓 GAME 就读 GAME，
 * 没有就读现有全局量（gDay、gMin、GAME_CASH、GAME_LOAN、BIZ、DEPTS、EMP）。
 * GAME 的形状约定：{ time:{day,min}, money:{cash,loan}, stores:[], depts:[], employees:[], inventory:[], pos:[] }；
 * 任一字段缺失即回退到全局量。切仓时只改 SIM.data 这一层。
 * 本文件不依赖 DOM，可在浏览器与 node:vm 测试沙箱里直接加载。
 */
function _simRng(seed) { let a = seed >>> 0; return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function _clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
/* V24：游戏门店 id 是字符串（'st_…'），原型门店 id 是数字；SIM 两处把 id 当
 * 数字用（客流抖动、旗舰店随机种子），字符串会算出 NaN。数字 id 原样返回，
 * 字符串 id 取确定性哈希，保证同店同日抖动稳定、数值 id 行为与旧版一致。 */
function _simIdNum(id) { if (typeof id === 'number' && isFinite(id)) return id; var s = String(id == null ? '' : id), h = 0; for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return Math.abs(h); }
function _hasGame() { return typeof GAME !== 'undefined' && GAME && typeof GAME === 'object'; }
/* GAME 的两种可读形状：集成后 GAME.state（store.js：state.time/money/stores.list/depts.list/employees.list/inventory.items/orders + GAME.sel）与文档约定的扁平 GAME.time/GAME.stores；state 优先，扁平其次，最后回退全局量。写操作仍走全局量代理（gDay/gMin/GAME_CASH），代理会写回 GAME.state 并发事件。 */
function _gs() { return (_hasGame() && GAME.state && typeof GAME.state === 'object') ? GAME.state : null; }
function _gNum(name) { return undefined; } // 保留桩：数值全局量一律用 typeof 直接读（见 SIM.data），不用 eval

const SIM = {
  engineVersion: 2,
  speed: 1, running: true,
  day: 214, min: 630, lastHour: 10,
  queue: [], logArr: [], seq: 0,
  today: { rev: 0, profit: 0, orders: 0, customers: 0, deliv: 0 },
  lastSettle: null, cashHistory: [],
  flags: {}, settled: {}, flows: {},
  flagshipId: null,
  // 性能：可播种主随机数（默认 0 时行为与旧版完全一致）、固定步累加器、对象池、脏标记、计数器
  seed: 0, _rng: null, _flowAcc: 0,
  _custPool: [], _poolStats: { created: 0, reused: 0 },
  _sig: {}, _listeners: {}, _perf: { deptScanned: 0, deptSkipped: 0, ticks: 0, totalMs: 0, maxTickMs: 0, lastTickMs: 0 },
  _logPool: [],
  _curveSum: 0, _curveNorm: null, _dayFactorCache: {},
  AVG_TICKET: 33, RENT_PER_SQM: 120, LABOR_PER_DAY: 150, FOOD_COST_RATE: 0.38,
  // 小时客流曲线（0–23 时，归一化后和为 1）：午市 11–13、晚市 17–20 双峰
  HOUR_CURVE: [0.008, 0.006, 0.004, 0.004, 0.006, 0.015, 0.035, 0.06, 0.045, 0.035, 0.05, 0.115, 0.145, 0.09, 0.05, 0.04, 0.04, 0.085, 0.125, 0.105, 0.065, 0.04, 0.02, 0.012],
  _weatherCache: {},
};
/* 曲线归一化只算一次：旧代码每店每步都 reduce(24) 求和，是快进的第一大热点 */
SIM._curveSum = SIM.HOUR_CURVE.reduce((a, b) => a + b, 0);
SIM._curveNorm = SIM.HOUR_CURVE.map(v => v / SIM._curveSum);
SIM._curvePerMin = SIM._curveNorm.map(v => v / 60); // 每分钟到店占比，步进里不再重复除 60
/* 确定性随机数：主种子（默认 0 时天气/旗舰店随机流与旧版完全一致）。
 * SIM.setSeed(s) 后，同一种子跑出完全相同的一天（便于复现、回放与测试）。 */
SIM.setSeed = function (seed) {
  SIM.seed = seed >>> 0;
  SIM._rng = _simRng(SIM.seed);
  SIM._weatherCache = {}; SIM._dayFactorCache = {};
  Object.keys(SIM.flows).forEach(k => { delete SIM.flows[k]._expDay; delete SIM.flows[k]._jitterDay; });
  return SIM.seed;
};
/* 顾客对象池：旗舰店逐客明细的顾客对象复用，消灭每 tick 的大量分配与 GC 抖动 */
SIM._custNew = function () {
  const c = SIM._custPool.pop();
  if (c) { SIM._poolStats.reused++; c.state = 'queued'; c.t = 0; c.delivery = false; c.ticket = SIM.AVG_TICKET; return c; }
  SIM._poolStats.created++;
  return { id: 0, state: 'queued', t: 0, delivery: false, ticket: SIM.AVG_TICKET };
};
SIM._custFree = function (c) { if (SIM._custPool.length < 500) SIM._custPool.push(c); };

/* ================= 适配层：读 GAME，否则读全局量 ================= */
SIM.data = {
  day() { const s = _gs(); if (s && s.time && typeof s.time.day === 'number') return s.time.day; if (_hasGame() && GAME.time && typeof GAME.time.day === 'number') return GAME.time.day; return (typeof gDay !== 'undefined' && typeof gDay === 'number') ? gDay : SIM.day; },
  min() { const s = _gs(); if (s && s.time && typeof s.time.min === 'number') return s.time.min; if (_hasGame() && GAME.time && typeof GAME.time.min === 'number') return GAME.time.min; return (typeof gMin !== 'undefined' && typeof gMin === 'number') ? gMin : SIM.min; },
  setDay(d) { if (_hasGame() && GAME.time) GAME.time.day = d; else if (typeof gDay !== 'undefined') gDay = d; SIM.day = d; },
  setMin(m) { if (_hasGame() && GAME.time) GAME.time.min = m; else if (typeof gMin !== 'undefined') gMin = m; SIM.min = m; },
  cash() { const s = _gs(); if (s && s.money && typeof s.money.cash === 'number') return s.money.cash; if (_hasGame() && GAME.money && typeof GAME.money.cash === 'number') return GAME.money.cash; return (typeof GAME_CASH !== 'undefined' && typeof GAME_CASH === 'number') ? GAME_CASH : 0; },
  addCash(n) { if (_hasGame() && GAME.money && typeof GAME.money.cash === 'number') GAME.money.cash += n; else if (typeof GAME_CASH !== 'undefined') GAME_CASH += n; },
  loan() { const s = _gs(); if (s && s.money && typeof s.money.loan === 'number') return s.money.loan; if (_hasGame() && GAME.money && typeof GAME.money.loan === 'number') return GAME.money.loan; return (typeof GAME_LOAN !== 'undefined' && typeof GAME_LOAN === 'number') ? GAME_LOAN : 0; },
  stores() { const s = _gs(); if (s && s.stores && Array.isArray(s.stores.list)) return s.stores.list; if (_hasGame() && Array.isArray(GAME.stores)) return GAME.stores; try { if (typeof BIZ !== 'undefined' && BIZ && Array.isArray(BIZ.storesX)) return BIZ.storesX; } catch (e) {} return []; },
  depts() { const s = _gs(); if (s && s.depts && Array.isArray(s.depts.list)) return s.depts.list; if (_hasGame() && Array.isArray(GAME.depts)) return GAME.depts; try { if (typeof DEPTS !== 'undefined' && Array.isArray(DEPTS)) return DEPTS; } catch (e) {} return []; },
  emps() { const s = _gs(); if (s && s.employees && Array.isArray(s.employees.list)) return s.employees.list; if (_hasGame() && Array.isArray(GAME.employees)) return GAME.employees; try { if (typeof EMP !== 'undefined' && Array.isArray(EMP)) return EMP; } catch (e) {} return []; },
  inv() { const s = _gs(); if (s && s.inventory && Array.isArray(s.inventory.items)) return s.inventory.items; if (_hasGame() && Array.isArray(GAME.inventory)) return GAME.inventory; try { if (typeof BIZ !== 'undefined' && BIZ && Array.isArray(BIZ.inv)) return BIZ.inv; } catch (e) {} return []; },
  pos() { const s = _gs(); if (s && s.inventory && Array.isArray(s.inventory.orders)) return s.inventory.orders; if (_hasGame() && Array.isArray(GAME.pos)) return GAME.pos; try { if (typeof BIZ !== 'undefined' && BIZ && Array.isArray(BIZ.pos)) return BIZ.pos; } catch (e) {} return []; },
  eff(d) { if (_hasGame() && GAME.select && typeof GAME.select.deptEff === 'function') return GAME.select.deptEff(d); if (typeof deptEffLive === 'function') return deptEffLive(d); return d.eff || 85; },
  feed(dept, actor, text, kind) {
    if (typeof feedAdd === 'function') { feedAdd(dept, actor, text, kind); return true; }
    SIM.log(kind || '经营', dept + ' · ' + actor + ' ' + text);
    return false;
  },
  appr(type, dept, applicant, amount, title, detail) {
    if (typeof seedAppr === 'function') seedAppr();
    if (typeof newAppr === 'function') return newAppr(type, dept, applicant, amount, title, detail);
    SIM.log('审批', '发起 ' + type + ' 未执行（审批引擎未加载）：' + title + ' · ' + detail);
    return null;
  },
  addTask(task) {
    if (typeof seedCross === 'function') { try { seedCross(); } catch (e) {} }
    if (typeof XTASK !== 'undefined' && Array.isArray(XTASK)) { XTASK.unshift(task); return true; }
    SIM.log('任务', '下发任务未执行（任务中心未加载）：' + task.name);
    return false;
  },
};

/* ================= 引擎日志（不依赖任何 UI） ================= */
/* 引擎日志（不依赖任何 UI）：上限 100 条，超出的条目对象回收进池复用，不再每条 new 一个对象 */
SIM.log = function (kind, text) {
  const hh = String(Math.floor(SIM.min / 60)).padStart(2, '0'), mm = String(Math.floor(SIM.min % 60)).padStart(2, '0');
  const e = SIM._logPool.pop() || {};
  e.day = SIM.day; e.time = hh + ':' + mm; e.kind = kind; e.text = text;
  SIM.logArr.unshift(e);
  if (SIM.logArr.length > 100) {
    const dropped = SIM.logArr.splice(100);
    for (let i = 0; i < dropped.length && SIM._logPool.length < 100; i++) SIM._logPool.push(dropped[i]);
  }
};
SIM.say = function (dept, actor, text, kind) { SIM.data.feed(dept, actor, text, kind); };

/* ================= 时间：日期/天气/季节/节假日系数 ================= */
/* 游戏内日历兜底：sim.js 独立加载（sim-demo.html / bench-sim.mjs，未加载 store.js）时才生效。
 * 正常加载（twin.html、测试 harness）时 store.js 已定义 gameDate，此处不重复定义。
 * 锚点以 store.js 的 GAME_ANCHOR 为准；改锚点时同步此处数字（2026-12-03 = 第 214 天）。 */
if (typeof gameDate !== 'function') {
  var gameDate = function (day) { return new Date(2026, 11, 3 + (day - 214)); };
  var fmtDate = function (day) { var dt = gameDate(day); return dt.getFullYear() + '年' + (dt.getMonth() + 1) + '月' + dt.getDate() + '日'; };
  var fmtDateShort = function (day) { var dt = gameDate(day); return (dt.getMonth() + 1) + '/' + dt.getDate(); };
  var gameWeekday = function (day) { return gameDate(day).getDay(); };
}
SIM.dateOf = function (day) { return gameDate(day); };
SIM.weekdayOf = function (day) { return gameDate(day).getDay(); }; // 0=周日 … 6=周六；第 1 天=2026-05-04 周一
SIM.weatherFactor = function (day) {
  if (SIM._weatherCache[day] !== undefined) return SIM._weatherCache[day];
  const r = _simRng(SIM.seed + day * 13 + 5)();
  const f = r < 0.6 ? 1.0 : r < 0.8 ? 0.92 : r < 0.92 ? 0.85 : 0.72;
  SIM._weatherCache[day] = f;
  return f;
};
SIM.seasonFactor = function (day) { return [0.95, 0.96, 1.0, 1.02, 1.05, 1.06, 1.08, 1.06, 1.03, 1.0, 0.97, 0.95][SIM.dateOf(day).getMonth()]; };
SIM.holidayFactor = function (day) {
  const dt = SIM.dateOf(day), m = dt.getMonth() + 1, d = dt.getDate();
  if (m === 10 && d <= 7) return 1.3;                    // 国庆
  if ((m === 1 && d >= 28) || (m === 2 && d <= 4)) return 1.15; // 春节
  if (m === 5 && d <= 5) return 1.2;                     // 五一
  return 1.0;
};
/* 按天缓存的系数：周末/天气/季节/节假日一天内不变。旧代码每店每步都 new 两个 Date
 * （seasonFactor + holidayFactor 各调一次 dateOf），是快进的第二大热点。 */
SIM._dayFactor = function (day) {
  let d = SIM._dayFactorCache[day];
  if (d) return d;
  const wd = SIM.weekdayOf(day);
  d = {
    wk: (wd === 0 || wd === 6) ? 1.12 : 1.0,
    weather: SIM.weatherFactor(day),
    season: SIM.seasonFactor(day),
    holiday: SIM.holidayFactor(day),
  };
  d.all = d.wk * d.weather * d.season * d.holiday;
  SIM._dayFactorCache[day] = d;
  return d;
};
SIM.trafficFactor = function (day, health) {
  const hf = 0.6 + (_clamp(health, 0, 100) / 100) * 0.6; // 健康 100→1.2，80→1.08，60→0.96，40→0.84
  const mkt = (SIM._mktBoostUntil && day <= SIM._mktBoostUntil) ? 1.08 : 1.0;
  return hf * SIM._dayFactor(day).all * mkt;
};
SIM.expectedTraffic = function (store, day, f) {
  // 按店+天+健康+三系数缓存：一天内同店同健康同系数只算一次。
  // 内部调用可把已取到的 flowState 传进来，避免重复查表。
  f = f || SIM.flowState(store);
  const health = (typeof store.health === 'number') ? store.health : 80;
  const seats = store.seats || 40;
  /* 三系数子缓存：系数只随天 / GAME 版本（mut 写操作）/ 菜单版本变化，
   * 子缓存命中时不重复调用三家纯函数（系数口径与逐次调用完全一致）。 */
  const _fver = (typeof GAME !== 'undefined' && GAME && typeof GAME.version === 'function') ? GAME.version() : 0;
  const _menuVerNow = (typeof DISH_READY !== 'undefined' && DISH_READY && typeof dishState === 'function')
    ? dishState().menuVer : 0;
  if (f._expFDay !== day || f._expFVer !== _fver || f._expFMenuVer !== _menuVerNow) {
    /* 竞争系数：日内恒定（只在日推进时重算），纯函数调用 */
    f._expCompV = (typeof RIVALS !== 'undefined' && typeof RIVALS_READY !== 'undefined' && RIVALS_READY)
      ? RIVALS.trafficFactor(store, day) : 1;
    /* 口碑系数：纯函数、无副作用；未加载 customers 时恒为 1 */
    f._expRepV = (typeof CUST !== 'undefined' && typeof CUST_READY !== 'undefined' && CUST_READY)
      ? CUST.repFactor(store) : 1;
    /* 菜单系数（一期只有售罄损失，无售罄恒 1） */
    f._expMenuFV = (typeof DISH_READY !== 'undefined' && DISH_READY && typeof dishMenuFactor === 'function')
      ? dishMenuFactor(store, day) : 1;
    f._expFDay = day; f._expFVer = _fver; f._expFMenuVer = _menuVerNow;
  }
  const comp = f._expCompV, repF = f._expRepV, menuF = f._expMenuFV, menuVer = _menuVerNow;
  const repKey = Math.round(repF * 1000);
  if (f._expDay === day && f._expHealth === health && f._expSeats === seats
    && f._expComp === comp && f._expRep === repKey && f._expMenuF === menuF && f._expMenuVer === menuVer) return f._expTraffic;
  const v = Math.max(0, Math.round(seats * 4.5 * SIM.trafficFactor(day, health) * comp * repF * menuF));
  f._expDay = day; f._expHealth = health; f._expSeats = seats;
  f._expComp = comp; f._expRep = repKey; f._expMenuF = menuF; f._expMenuVer = menuVer; f._expTraffic = v;
  return v;
};

/* ================= 连续时间推进 ================= */

SIM.getCashSeries = function (days) {
  days = [7, 15, 30, 60, 90].includes(+days) ? +days : 30;
  const hist = SIM.cashHistory || [];
  const out = [];
  const stores = SIM.data.stores();
  const baseRev = stores.reduce((n, s) => n + (s.revenue || 0), 0) || 85000;
  const baseProf = stores.reduce((n, s) => n + (s.profit || 0), 0) || 26000;
  let curCash = SIM.data.cash();
  const byDay = {};
  for (let i = 0; i < hist.length; i++) byDay[hist[i].day] = hist[i];
  // Build backwards from SIM.day - 1, then reverse
  let rollCash = curCash;
  for (let off = 0; off < days; off++) {
    const d = SIM.day - off;
    const rec = byDay[d];
    if (rec) {
      out.push({ day: d, label: fmtDateShort(d), rev: rec.rev, profit: rec.profit, cash: rec.cash });
      rollCash = rec.cash - rec.profit;
    } else if (off === 0 && SIM.today && SIM.today.rev > 0) {
      const estProf = Math.round(SIM.today.rev * 0.12);
      out.push({ day: d, label: fmtDateShort(d) + '(今)', rev: Math.round(SIM.today.rev), profit: estProf, cash: Math.round(curCash) });
      rollCash = curCash - estProf;
    } else {
      const wave = 0.88 + ((Math.abs(Math.sin(d * 0.43)) * 24) / 100);
      const rev = Math.round(baseRev * wave);
      const profit = Math.round(baseProf * (wave - 0.04));
      out.push({ day: d, label: fmtDateShort(d), rev, profit, cash: Math.round(Math.max(0, rollCash)) });
      rollCash -= profit;
    }
  }
  return out.reverse();
};
SIM.getRangeStats = function (days) {
  const series = SIM.getCashSeries(days);
  let sumRev = 0, sumProf = 0, peakProf = -Infinity, peakLabel = '—';
  for (let i = 0; i < series.length; i++) {
    const r = series[i];
    sumRev += r.rev; sumProf += r.profit;
    if (r.profit > peakProf) { peakProf = r.profit; peakLabel = r.label; }
  }
  const n = Math.max(1, series.length);
  return {
    days: n, series,
    avgRev: Math.round(sumRev / n),
    avgProfit: Math.round(sumProf / n),
    peakProfit: peakProf === -Infinity ? 0 : Math.round(peakProf),
    peakLabel
  };
};
SIM.nowAbs = function () { return SIM.day * 1440 + SIM.min; };
SIM.setSpeed = function (s) { SIM.speed = [0, 1, 2, 4].includes(s) ? s : 1; return SIM.speed; };
SIM.on = function (ev, fn) {
  if (typeof fn !== 'function') return fn;
  (SIM._listeners[ev] = SIM._listeners[ev] || []).push(fn);
  return fn;
};
SIM.off = function (ev, fn) {
  const arr = SIM._listeners[ev];
  if (!arr) return;
  const i = arr.indexOf(fn);
  if (i >= 0) arr.splice(i, 1);
};
SIM.emit = function (ev, data) {
  const arr = SIM._listeners[ev];
  if (!arr || !arr.length) return;
  for (let i = 0; i < arr.length; i++) {
    try { arr[i](data); } catch (e) {}
  }
};
SIM.stats = function () {
  const p = SIM._perf;
  return {
    day: SIM.day, min: SIM.min, speed: SIM.speed,
    ticks: p.ticks, lastTickMs: +p.lastTickMs.toFixed(2), maxTickMs: +p.maxTickMs.toFixed(2),
    avgTickMs: p.ticks ? +(p.totalMs / p.ticks).toFixed(2) : 0,
    queueLen: SIM.queue.length, poolReused: SIM._poolStats.reused, poolCreated: SIM._poolStats.created,
    deptScanned: p.deptScanned, deptSkipped: p.deptSkipped
  };
};
SIM.snapshot = function () {
  const stores = SIM.data.stores();
  const emps = SIM.data.emps();
  const inv = SIM.data.inv();
  let inStore = 0, cooking = 0, queued = 0, openCnt = 0;
  for (let i = 0; i < stores.length; i++) {
    const s = stores[i];
    if ((s.status || '营业中') === '营业中') openCnt++;
    const f = SIM.flows[s.id];
    if (f) { inStore += (f.seated || 0) + (f.served || 0); cooking += (f.cooking || 0); queued += (f.queue || 0); }
  }
  let avgEnergy = 0, avgStress = 0;
  if (emps.length) {
    for (let i = 0; i < emps.length; i++) { avgEnergy += emps[i].energy || 75; avgStress += emps[i].stress || 35; }
    avgEnergy = Math.round(avgEnergy / emps.length); avgStress = Math.round(avgStress / emps.length);
  }
  const lowInv = inv.filter(r => r[4] === '告急' || r[4] === '偏低').length;
  return {
    version: SIM.engineVersion, day: SIM.day, min: SIM.min,
    openStores: openCnt, totalStores: stores.length,
    todayRev: SIM.today.rev, todayOrders: SIM.today.orders, todayCustomers: SIM.today.customers,
    inStore, cooking, queued, lowInv, avgEnergy, avgStress,
    lastSettle: SIM.lastSettle
  };
};
SIM.tick = function (dtMin) {
  if (!SIM.running || SIM.speed === 0 || !(dtMin > 0)) return;
  const t0 = (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now();
  let rem = dtMin;
  while (rem > 0) {
    const step = Math.min(rem, 60);
    SIM._advance(step);
    rem -= step;
  }
  const elapsed = ((typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now()) - t0;
  SIM._perf.ticks++; SIM._perf.totalMs += elapsed; SIM._perf.lastTickMs = elapsed;
  if (elapsed > SIM._perf.maxTickMs) SIM._perf.maxTickMs = elapsed;
};
SIM.fastForwardAsync = function (totalMin, opts) {
  opts = opts || {};
  const chunkMin = Math.max(5, opts.chunkMin || 240);
  let left = Math.max(0, totalMin || 0);
  return new Promise(resolve => {
    const run = () => {
      if (left <= 0 || !SIM.running) {
        if (opts.onDone) opts.onDone(SIM.stats());
        resolve(SIM.stats());
        return;
      }
      const step = Math.min(left, chunkMin);
      const prevSpeed = SIM.speed;
      if (SIM.speed === 0) SIM.speed = 1;
      SIM.tick(step);
      SIM.speed = prevSpeed;
      left -= step;
      if (opts.onProgress) opts.onProgress(1 - left / (totalMin || 1), SIM.day, SIM.min);
      setTimeout(run, 0);
    };
    run();
  });
};
SIM._advance = function (m) {
  // 固定时间步累加器：客流只按 5 分钟固定切片推进，与调用步长（1/5/60 分钟）解耦；
  // 跨午夜时先把旧日的流量补完再切天，午夜后的流量按新日的天气/季节系数算。
  let rem = m;
  while (rem > 0) {
    const toMidnight = 1440 - SIM.min;
    const chunk = Math.min(rem, toMidnight);
    const prevMin = SIM.min;
    SIM.min += chunk;
    SIM._flowAcc += chunk;
    /* 每个 5 分钟切片用该切片起始分钟所在的小时，而不是 SIM.min（chunk 末尾）：
     * 切片起始 = SIM.min − _flowAcc（未结算的最早 5 分钟）。否则 tick(1440) 的
     * 60 分钟 chunk 里 12 个切片全用 chunk 末尾小时的曲线，与 tick(5) 跑同一天
     * 结果差 6%（实测）。该推导不依赖额外状态，跨午夜的尾巴在切天前补完。 */
    while (SIM._flowAcc >= 5) { SIM._flowAll(5, Math.floor(((SIM.min - SIM._flowAcc) % 1440) / 60) % 24); SIM._flowAcc -= 5; }
    rem -= chunk;
    if (SIM.min >= 1440) {
      if (SIM._flowAcc > 0) { SIM._flowAll(SIM._flowAcc, Math.floor(((SIM.min - SIM._flowAcc) % 1440) / 60) % 24); SIM._flowAcc = 0; }
      SIM.min -= 1440; SIM.day++;
      SIM.data.setDay(SIM.day); SIM.data.setMin(SIM.min);
      SIM._onDayBoundary(SIM.day);
    } else {
      SIM.data.setMin(SIM.min);
      const h0 = Math.floor(prevMin / 60), h1 = Math.floor(SIM.min / 60);
      if (h1 !== h0) SIM._onHourBoundary(h1 % 24);
    }
  }
  /* 配送推进：个体订单的状态机在这里走（SIM.tick 暂停时不进这里）。 */
  if (typeof DELIV_READY !== 'undefined' && DELIV_READY) { try { deliveryTick(m); } catch (err) { SIM.log('错误', '配送推进失败：' + (err && err.message)); } }
  if (SIM.queue.length) SIM.runDue();
};

/* ================= 餐饮行业标准纳税体系（真实按月/按季申报） =================
 * 现实征期规则：
 *   1. 一般纳税人：增值税及附加税费【按月申报】（每月1–15日申报上月）；企业所得税【按季预缴】（1/4/7/10月1–15日预缴上季）。
 *   2. 小规模纳税人：增值税及附加税费【按季申报】（季含税 ≤ ¥30万免征）；企业所得税【按季预缴】。
 *   3. 逾期规则：超过征期15日未申报标记逾期，按日加收万分之五（0.05%）滞纳金。
 */
SIM.TAX_RATES = {
  vatGeneral: 0.06,
  vatSmall: 0.01,
  smallExemptMonthly: 100000,
  smallExemptQuarterly: 300000,
  inputFoodRate: 0.09,
  inputRentRate: 0.09,
  inputUtilRate: 0.13,
  surtaxUrban: 0.07,
  surtaxEdu: 0.03,
  surtaxLocalEdu: 0.02,
  citSmallMicro: 0.05,
  citStandard: 0.25,
  lateFeeRatePerDay: 0.0005,
};
SIM.tax = {
  taxpayerType: 'general', // 'general' 一般纳税人 | 'small' 小规模纳税人
  invoiceRatio: 0.80,
  smallMicroCit: true,
  surtaxHalf: true,
  carryoverCredit: 0,
  lastCalKey: '',          // 'YYYY-MM'
  accruedMonth: { rev: 0, food: 0, rent: 0, labor: 0, util: 0, days: 0 },
  accruedQuarter: { rev: 0, food: 0, rent: 0, labor: 0, util: 0, days: 0 },
  pendingReturns: [],      // [{ id, kind:'vat'|'cit', freq:'月报'|'季报', period:'2026年11月', dueDay, taxDue, detail, status:'待申报'|'逾期', base }]
  paidTotal: 0,
  history: [],
};
SIM._taxYmCache = {};
SIM._taxYm = function (day) {
  let c = SIM._taxYmCache[day];
  if (c) return c;
  const dt = SIM.dateOf(day);
  const y = dt.getFullYear(), m = dt.getMonth() + 1, d = dt.getDate();
  const q = Math.ceil(m / 3);
  c = { y, m, d, q, ym: y + '-' + String(m).padStart(2, '0'), yq: y + '年Q' + q };
  SIM._taxYmCache[day] = c;
  return c;
};
SIM.calcTax = function (opts) {
  opts = opts || {};
  const R = SIM.TAX_RATES;
  const revGross = Math.max(0, Number(opts.rev) || 0);
  const foodCost = Math.max(0, Number(opts.food) || 0);
  const rentCost = Math.max(0, Number(opts.rent) || 0);
  const laborCost = Math.max(0, Number(opts.labor) || 0);
  const utilCost = Math.max(0, Number(opts.util != null ? opts.util : revGross * 0.06) || 0);
  const otherCost = Math.max(0, Number(opts.other) || 0);
  const tp = opts.taxpayerType || SIM.tax.taxpayerType || 'general';
  const periodType = opts.periodType || (tp === 'small' ? 'quarter' : 'month');
  const invRatio = _clamp(opts.invoiceRatio != null ? opts.invoiceRatio : SIM.tax.invoiceRatio, 0, 1);
  const carryIn = Math.max(0, Number(opts.carryoverCredit != null ? opts.carryoverCredit : 0) || 0);
  const smallMicro = opts.smallMicroCit != null ? !!opts.smallMicroCit : !!SIM.tax.smallMicroCit;
  const surtaxHalf = opts.surtaxHalf != null ? !!opts.surtaxHalf : !!SIM.tax.surtaxHalf;

  let revExTax = revGross, outputVat = 0, inputVat = 0, vatDue = 0, nextCarry = 0, exempt = false;
  if (tp === 'small') {
    const exemptCap = periodType === 'quarter' ? R.smallExemptQuarterly : R.smallExemptMonthly;
    if (revGross <= exemptCap) {
      exempt = true; revExTax = revGross; vatDue = 0;
    } else {
      revExTax = revGross / (1 + R.vatSmall);
      outputVat = revExTax * R.vatSmall;
      vatDue = outputVat;
    }
  } else {
    revExTax = revGross / (1 + R.vatGeneral);
    outputVat = revExTax * R.vatGeneral;
    const foodInput = (foodCost / (1 + R.inputFoodRate)) * R.inputFoodRate * invRatio;
    const rentInput = (rentCost / (1 + R.inputRentRate)) * R.inputRentRate * (invRatio * 0.9);
    const utilInput = (utilCost / (1 + R.inputUtilRate)) * R.inputUtilRate * invRatio;
    inputVat = foodInput + rentInput + utilInput;
    const netVat = outputVat - inputVat - carryIn;
    if (netVat > 0) { vatDue = netVat; nextCarry = 0; }
    else { vatDue = 0; nextCarry = Math.abs(netVat); }
  }

  const surtaxMul = (tp === 'small' || surtaxHalf) ? 0.5 : 1;
  const urbanTax = vatDue * R.surtaxUrban * surtaxMul;
  const eduTax = vatDue * R.surtaxEdu * surtaxMul;
  const localEduTax = vatDue * R.surtaxLocalEdu * surtaxMul;
  const surtaxTotal = urbanTax + eduTax + localEduTax;

  const preTaxProfit = revExTax - (foodCost - (tp === 'general' ? (foodCost / (1 + R.inputFoodRate)) * R.inputFoodRate * invRatio : 0))
    - (rentCost - (tp === 'general' ? (rentCost / (1 + R.inputRentRate)) * R.inputRentRate * (invRatio * 0.9) : 0))
    - (utilCost - (tp === 'general' ? (utilCost / (1 + R.inputUtilRate)) * R.inputUtilRate * invRatio : 0))
    - laborCost - otherCost - surtaxTotal;
  const citRate = smallMicro ? R.citSmallMicro : R.citStandard;
  const citDue = preTaxProfit > 0 ? preTaxProfit * citRate : 0;

  const totalTax = vatDue + surtaxTotal + citDue;
  const burdenRate = revGross > 0 ? totalTax / revGross : 0;
  return {
    taxpayerType: tp, periodType, exempt,
    revGross: Math.round(revGross), revExTax: Math.round(revExTax),
    outputVat: Math.round(outputVat), inputVat: Math.round(inputVat),
    vatDue: Math.round(vatDue), nextCarry: Math.round(nextCarry),
    urbanTax: Math.round(urbanTax), eduTax: Math.round(eduTax), localEduTax: Math.round(localEduTax),
    surtaxTotal: Math.round(surtaxTotal),
    preTaxProfit: Math.round(preTaxProfit), citRate, citDue: Math.round(citDue),
    totalTax: Math.round(totalTax), burdenRate
  };
};
SIM._taxRollPeriod = function (prevDay, curDay) {
  const tx = SIM.tax;
  const p0 = SIM._taxYm(prevDay), p1 = SIM._taxYm(curDay);
  if (p0.ym === p1.ym) {
    // 检查征期（每月15日后逾期）
    for (let i = 0; i < tx.pendingReturns.length; i++) {
      const r = tx.pendingReturns[i];
      if (r.status === '待申报' && curDay > r.dueDay) {
        r.status = '逾期';
        SIM.say('财务管理中心', '财务总监', r.period + ' ' + r.title + ' 已过 15 日征期，产生滞纳金风险，请尽快申报', '预警');
      }
    }
    return;
  }
  const dueDay = curDay + (15 - p1.d); // 当月15日对应的游戏日
  // 1) 一般纳税人：月度增值税及附加
  if (tx.taxpayerType === 'general' && tx.accruedMonth.days > 0) {
    const res = SIM.calcTax({ ...tx.accruedMonth, periodType: 'month', carryoverCredit: tx.carryoverCredit });
    tx.carryoverCredit = res.nextCarry;
    tx.pendingReturns.push({
      id: 'VAT-' + p0.ym, kind: 'vat', freq: '月报', title: '增值税及附加',
      period: p0.y + '年' + p0.m + '月', dueDay,
      taxDue: res.vatDue + res.surtaxTotal, vatDue: res.vatDue, surtaxTotal: res.surtaxTotal,
      detail: '销项 ' + res.outputVat.toLocaleString() + ' − 进项 ' + res.inputVat.toLocaleString() + ' + 附加 ' + res.surtaxTotal.toLocaleString(),
      status: '待申报', base: { ...tx.accruedMonth }
    });
    SIM.say('财务管理中心', '财务总监', p0.y + '年' + p0.m + '月增值税及附加账单已生成（¥' + (res.vatDue + res.surtaxTotal).toLocaleString() + '），请在15日前申报', '财务');
  }
  if (tx.taxpayerType === 'general') {
    tx.accruedMonth = { rev: 0, food: 0, rent: 0, labor: 0, util: 0, days: 0 };
  }
  // 2) 跨季度（1/4/7/10 月初）：小规模增值税季报 + 全部企业所得税季预缴
  if (p0.q !== p1.q && tx.accruedQuarter.days > 0) {
    if (tx.taxpayerType === 'small') {
      const qVat = SIM.calcTax({ ...tx.accruedQuarter, taxpayerType: 'small', periodType: 'quarter' });
      tx.pendingReturns.push({
        id: 'VAT-' + p0.yq, kind: 'vat', freq: '季报', title: '增值税及附加',
        period: p0.yq, dueDay,
        taxDue: qVat.vatDue + qVat.surtaxTotal, vatDue: qVat.vatDue, surtaxTotal: qVat.surtaxTotal,
        detail: qVat.exempt ? '季度含税 ≤ ¥30 万免征' : ('1% 减按增值税 ' + qVat.vatDue.toLocaleString() + ' + 附加 ' + qVat.surtaxTotal.toLocaleString()),
        status: '待申报', base: { ...tx.accruedQuarter }
      });
    }
    const qCit = SIM.calcTax({ ...tx.accruedQuarter, periodType: 'quarter', carryoverCredit: 0 });
    tx.pendingReturns.push({
      id: 'CIT-' + p0.yq, kind: 'cit', freq: '季报', title: '企业所得税预缴',
      period: p0.yq, dueDay,
      taxDue: qCit.citDue, vatDue: 0, surtaxTotal: 0,
      detail: qCit.preTaxProfit > 0 ? ('应纳税所得额 ¥' + qCit.preTaxProfit.toLocaleString() + ' × ' + Math.round(qCit.citRate * 100) + '%') : '季度亏损，零申报',
      status: '待申报', base: { ...tx.accruedQuarter }
    });
    SIM.say('财务管理中心', '财务总监', p0.yq + ' 季度企业所得税预缴申报表已生成（¥' + qCit.citDue.toLocaleString() + '），请在15日前申报', '财务');
    tx.accruedQuarter = { rev: 0, food: 0, rent: 0, labor: 0, util: 0, days: 0 };
    if (tx.taxpayerType === 'small') tx.accruedMonth = { rev: 0, food: 0, rent: 0, labor: 0, util: 0, days: 0 };
  }
};
SIM.fileReturn = function (retId) {
  const tx = SIM.tax;
  const idx = retId ? tx.pendingReturns.findIndex(r => r.id === retId) : 0;
  if (idx < 0 || !tx.pendingReturns.length) return { ok: false, reason: '当前没有待申报期次' };
  const r = tx.pendingReturns[idx];
  const lateDays = SIM.day > r.dueDay ? (SIM.day - r.dueDay) : 0;
  const lateFee = lateDays > 0 ? Math.round(r.taxDue * SIM.TAX_RATES.lateFeeRatePerDay * lateDays) : 0;
  const payAmt = r.taxDue + lateFee;
  const cash = SIM.data.cash();
  if (payAmt > 0 && cash < payAmt) return { ok: false, reason: '可用现金不足以缴纳税款', need: payAmt, cash };
  if (payAmt > 0) {
    if (typeof GAME !== 'undefined' && GAME.mut && GAME.mut.money && typeof GAME.mut.money.spend === 'function') {
      GAME.mut.money.spend(payAmt, r.period + ' ' + r.title);
    } else {
      SIM.data.addCash(-payAmt);
    }
  }
  tx.pendingReturns.splice(idx, 1);
  tx.paidTotal += payAmt;
  tx.history.unshift({ day: SIM.day, period: r.period, freq: r.freq, title: r.title, taxDue: r.taxDue, lateFee, totalPaid: payAmt });
  if (tx.history.length > 24) tx.history.length = 24;
  SIM.say('财务管理中心', '财务总监', '已完成 ' + r.period + '「' + r.title + '（' + r.freq + '）」申报，实缴 ¥' + payAmt.toLocaleString() + (lateFee ? '（含滞纳金 ¥' + lateFee.toLocaleString() + '）' : ''), '财务');
  SIM.log('税务', r.period + ' ' + r.title + ' 申报 ¥' + payAmt.toLocaleString());
  return { ok: true, paid: payAmt, lateFee, item: r };
};


/* ================= 员工五险一金与企业年金体系 =================
 * 法定五险（以广州餐饮服务行业标准为基准，基数上下限 5,500 ~ 28,000）：
 *   养老：企业 15% / 个人 8%
 *   医疗（含生育合并）：企业 6.85% / 个人 2%
 *   失业：企业 0.8% / 个人 0.2%
 *   工伤：企业 0.2% / 个人 0%
 * 自定义项（HR 在人力资源中心配置，财务管理中心统一核算发放）：
 *   住房公积金：5% ~ 12%（双边等比，默认 8%）
 *   企业年金：企业 0% ~ 8%（默认 2%），个人 0% ~ 4%（默认 1%）
 */
SIM.BENEFIT_RATES = {
  baseMin: 5500,
  baseMax: 28000,
  pensionCorp: 0.15, pensionEmp: 0.08,
  medicalCorp: 0.0685, medicalEmp: 0.02,
  unempCorp: 0.008, unempEmp: 0.002,
  injuryCorp: 0.002, injuryEmp: 0,
};
SIM.benefits = {
  fundRate: 0.08,        // 公积金比例（0.05 ~ 0.12）
  annuityCorpRate: 0.02, // 企业年金·企业比例（0 ~ 0.08）
  annuityEmpRate: 0.01,  // 企业年金·个人比例（0 ~ 0.04）
  paidTotal: 0,
  lastDisburseDay: -1,
  history: [],
};
SIM.calcEmpBenefits = function (emp) {
  const B = SIM.BENEFIT_RATES, cfg = SIM.benefits;
  const gross = Math.max(0, Number(emp && emp.salary) || 0);
  const base = _clamp(gross, B.baseMin, B.baseMax);
  const fundR = _clamp(cfg.fundRate != null ? cfg.fundRate : 0.08, 0.05, 0.12);
  const annCorpR = _clamp(cfg.annuityCorpRate != null ? cfg.annuityCorpRate : 0, 0, 0.08);
  const annEmpR = _clamp(cfg.annuityEmpRate != null ? cfg.annuityEmpRate : 0, 0, 0.04);

  const insCorp = Math.round(base * (B.pensionCorp + B.medicalCorp + B.unempCorp + B.injuryCorp));
  const insEmp = Math.round(base * (B.pensionEmp + B.medicalEmp + B.unempEmp + B.injuryEmp));
  const fundCorp = Math.round(base * fundR);
  const fundEmp = Math.round(base * fundR);
  const annCorp = Math.round(base * annCorpR);
  const annEmp = Math.round(base * annEmpR);

  const empDeduct = insEmp + fundEmp + annEmp;
  const netPay = Math.max(0, gross - empDeduct);
  const corpExtra = insCorp + fundCorp + annCorp;
  const totalCost = gross + corpExtra;
  return { gross, base, insCorp, insEmp, fundCorp, fundEmp, annCorp, annEmp, empDeduct, netPay, corpExtra, totalCost };
};
SIM.calcPayrollSummary = function () {
  const emps = SIM.data.emps();
  const s = { count: emps.length, gross: 0, insCorp: 0, insEmp: 0, fundCorp: 0, fundEmp: 0, annCorp: 0, annEmp: 0, empDeduct: 0, netPay: 0, corpExtra: 0, totalCost: 0 };
  for (let i = 0; i < emps.length; i++) {
    const b = SIM.calcEmpBenefits(emps[i]);
    s.gross += b.gross; s.insCorp += b.insCorp; s.insEmp += b.insEmp;
    s.fundCorp += b.fundCorp; s.fundEmp += b.fundEmp;
    s.annCorp += b.annCorp; s.annEmp += b.annEmp;
    s.empDeduct += b.empDeduct; s.netPay += b.netPay;
    s.corpExtra += b.corpExtra; s.totalCost += b.totalCost;
  }
  return s;
};
SIM.disbursePayroll = function () {
  /* 月度防重：同一自然月只核发一次。lastDisburseDay 只在成功核发后写，
   * 读它做防重（此前只写不读，同一月点两次会重复扣现金、重复加存款）。 */
  if (SIM.benefits.lastDisburseDay >= 0 && typeof SIM._taxYm === 'function') {
    const curYm = SIM._taxYm(SIM.day).ym, lastYm = SIM._taxYm(SIM.benefits.lastDisburseDay).ym;
    if (curYm === lastYm) {
      return { ok: false, already: true, reason: '本月薪酬及五险一金已核发（' + curYm + '），请下月再核发' };
    }
  }
  const sum = SIM.calcPayrollSummary();
  if (!sum.count) return { ok: false, reason: '暂无在职员工数据' };
  const cash = SIM.data.cash();
  if (cash < sum.totalCost) return { ok: false, reason: '可用现金不足以核发本月薪酬及五险一金', need: sum.totalCost, cash, sum };
  if (typeof GAME !== 'undefined' && GAME.mut && GAME.mut.money && typeof GAME.mut.money.spend === 'function') {
    GAME.mut.money.spend(sum.totalCost, '核发薪酬及五险一金');
  } else {
    SIM.data.addCash(-sum.totalCost);
  }
  const emps = SIM.data.emps();
  const bonusSat = (SIM.benefits.fundRate >= 0.1 ? 1 : 0) + (SIM.benefits.annuityCorpRate >= 0.02 ? 1 : 0);
  for (let i = 0; i < emps.length; i++) {
    const e = emps[i];
    /* 员工存款只由 life.js 月循环记一次（发薪日：实发 netPay − 当月消费入账）。
     * 此处不再给 e.deposit 加 netPay，否则同一月存款双算（核发一次 + 月循环一次）。
     * 核发只负责企业侧现金支出（totalCost）与台账，员工侧到账走月循环。 */
    if (bonusSat > 0 && typeof e.satisfaction === 'number') e.satisfaction = Math.min(98, e.satisfaction + bonusSat);
  }
  SIM.benefits.paidTotal += sum.totalCost;
  SIM.benefits.lastDisburseDay = SIM.day;
  SIM.benefits.history.unshift({ day: SIM.day, ...sum });
  if (SIM.benefits.history.length > 12) SIM.benefits.history.length = 12;
  SIM.say('财务管理中心', '财务总监', '已核发本月薪酬及五险一金/年金：' + sum.count + ' 人，实发 ' + sum.netPay.toLocaleString() + ' 元，企业总支出 ' + sum.totalCost.toLocaleString() + ' 元', '财务');
  SIM.log('发薪', '财务核发薪酬及五险一金 ¥' + sum.totalCost.toLocaleString() + '（个人代扣 ¥' + sum.empDeduct.toLocaleString() + ' · 企业五险一金年金 ¥' + sum.corpExtra.toLocaleString() + '）');
  /* 创始人月薪 ¥6 万：随发薪链同日发放，capital 域代扣个税并记 company/薪酬备忘（稿 §3.2 通道二）；内部按月去重，失败不动账，SIM 侧不另记人工成本。 */
  if (typeof capPayFounderSalary === 'function') { try { capPayFounderSalary({}); } catch (e) {} }
  return { ok: true, sum };
};


SIM._consumeInventory = function (totOrders) {
  const inv = SIM.data.inv();
  if (!inv || !inv.length || !(totOrders > 0)) return;
  const loadFactor = _clamp(totOrders / 12000, 0.4, 2.2);
  for (let i = 0; i < inv.length; i++) {
    const row = inv[i];
    if (typeof row[3] !== 'number') continue;
    // 若已在补货在途则不重复恶化为告急
    const inTransit = row[4] === '补货在途';
    row[3] = Math.max(0.2, +(row[3] - 0.18 * loadFactor).toFixed(1));
    if (!inTransit) {
      row[4] = row[3] < 2.0 ? '告急' : row[3] < 4.0 ? '偏低' : '正常';
    }
  }
};
SIM._evolveStoreQuality = function (stores) {
  for (let i = 0; i < stores.length; i++) {
    const s = stores[i];
    if (s.status && s.status !== '营业中') continue;
    const f = SIM.flows[s.id];
    if (!f) continue;
    const arr = f.todayArrived || 0, lost = f.lost || 0;
    if (arr > 20 && lost > arr * 0.16) {
      s.health = Math.max(40, (s.health || 85) - 1);
      if (typeof s.rating === 'number') s.rating = Math.max(2.5, +(s.rating - 0.1).toFixed(1));
    } else if (arr > 20 && lost === 0 && (s.health || 85) >= 85) {
      s.health = Math.min(100, (s.health || 85) + 1);
      if (typeof s.rating === 'number' && s.rating < 4.9 && (SIM.day + i) % 4 === 0) {
        s.rating = +(s.rating + 0.1).toFixed(1);
      }
    }
    f.lost = 0;
  }
};

SIM._onDayBoundary = function (day) {
  // 1) 结算刚结束的一天（用昨日流量实数；没跑过流量的门店走公式）
  const stores = SIM.data.stores();
  const prevSettle = SIM.lastSettle;
  SIM._evolveStoreQuality(stores);
  const settled = [];
  for (let i = 0; i < stores.length; i++) {
    const r = SIM.settleDay(stores[i], day - 1);
    if (r) settled.push(r);
  }
  let totRev = 0, totProfit = 0, totOrders = 0, topStore = null, warnCount = 0;
  for (let i = 0; i < settled.length; i++) {
    const x = settled[i];
    totRev += x.rev; totProfit += x.profit; totOrders += x.traffic;
    if (!topStore || x.rev > topStore.rev) topStore = x;
    if (x.profit < 0) warnCount++;
  }
  SIM.lastSettle = {
    day: day - 1, rev: totRev, profit: totProfit, orders: totOrders, perStore: settled,
    prevRev: prevSettle ? prevSettle.rev : totRev,
    prevProfit: prevSettle ? prevSettle.profit : totProfit,
    topStore: topStore ? topStore.name : '', warnCount
  };
  SIM.today = { rev: 0, profit: 0, orders: 0, customers: 0, deliv: 0 };
  // 1b) 配送今日计数清零（delivery.js 在场时；订单表按天裁剪，复购率保留）
  if (typeof DELIV_READY !== 'undefined' && DELIV_READY) { try { delivDayReset(day); } catch (e) {} }
  // 2) 员工生活与自主行为（lifeTick 自带日去重；没有 life.js 时直接调 lifeDayTick）
  if (typeof lifeTick === 'function') lifeTick();
  else if (typeof lifeDayTick === 'function') lifeDayTick();
  // 3) 总部协同扫描
  SIM._consumeInventory(totOrders);
  SIM.deptTick();
  // 4) 安排次日例行事件：发薪日（每 30 天第 1 天）与已完成计划的巡店回访
  if ((day % 30) === 1) SIM.schedule({ day, min: 9 * 60, kind: 'payday', label: '发薪日' });
  if (typeof LIFE !== 'undefined' && LIFE && Array.isArray(LIFE.plans)) {
    const hMap = {};
    for (let i = 0; i < stores.length; i++) hMap[stores[i].name] = stores[i].health || 80;
    for (let i = 0; i < LIFE.plans.length; i++) {
      const p = LIFE.plans[i];
      if (p.status === '已完成' && !p._revisit && (p.kind === 'A' || p.kind === 'B')) {
        p._revisit = true;
        SIM.schedule({ day: day + 3, min: 10 * 60, kind: 'visit', payload: { store: p.store, health: hMap[p.store] != null ? hMap[p.store] : 80 }, label: '巡店回访：' + p.store });
      }
    }
  }
  // 5) 去重标记过期清理（保留 30 天）
  if ((day % 7) === 0) {
    for (const k in SIM.flags) { if (SIM.flags[k] < day - 30) delete SIM.flags[k]; }
  }
  if ((day % 30) === 0) {
    const cut = day - 60;
    for (const k in SIM._weatherCache) { if (+k < cut) delete SIM._weatherCache[k]; }
    for (const k in SIM._dayFactorCache) { if (+k < cut) delete SIM._dayFactorCache[k]; }
    for (const k in SIM._taxYmCache) { if (+k < cut) delete SIM._taxYmCache[k]; }
  }
  // 6) 经营贷 op385 按日计息：余额 × 3.85% / 365，利息从现金扣、余额不变；
  //    每笔按 lastInterestDay 去重，快进多日按跨度一次计，不重复。
  if (typeof GAME !== 'undefined' && GAME.mut && GAME.mut.money && typeof GAME.mut.money.accrueOp385Interest === 'function') GAME.mut.money.accrueOp385Interest();
  if (SIM.tax && settled.length) {
    let dr = 0, df = 0, drn = 0, dl = 0, du = 0;
    for (let i = 0; i < settled.length; i++) {
      const st = settled[i];
      dr += st.rev || 0; df += st.food || 0; drn += st.rent || 0; dl += st.labor || 0;
      du += Math.round((st.rev || 0) * 0.06);
    }
    const am = SIM.tax.accruedMonth, aq = SIM.tax.accruedQuarter;
    am.rev += dr; am.food += df; am.rent += drn; am.labor += dl; am.util += du; am.days += 1;
    aq.rev += dr; aq.food += df; aq.rent += drn; aq.labor += dl; aq.util += du; aq.days += 1;
    SIM._taxRollPeriod(day - 1, day);
  }
  SIM.cashHistory.push({ day: day - 1, rev: totRev, profit: totProfit, cash: Math.round(SIM.data.cash()) });
  if (SIM.cashHistory.length > 120) SIM.cashHistory.shift();
  SIM.emit('daySettle', SIM.lastSettle);
};
SIM._onHourBoundary = function (hour) {
  SIM.empTick(hour);
  SIM.lastHour = hour;
  SIM.emit('hour', { day: SIM.day, hour });
};
SIM._storeHealth = function (name) { const s = SIM.data.stores().find(x => x.name === name); return s ? (s.health || 80) : 80; };

/* ================= 事件调度器（二叉堆） =================
 * 最小堆，按 at 再按 id（同时间先入队先触发）。插入/取出 O(log n)；
 * 旧版每次 schedule 都对整个数组 sort、每次 runDue 都 shift（O(n)），事件一多就拖慢 tick。
 * SIM.queue 仍是普通数组（堆本身），length / some 等用法不变；要按时间取前 n 条用 SIM.peekQueue(n)。 */
SIM._heapLess = function (a, b) { return a.at < b.at || (a.at === b.at && a.id < b.id); };
SIM._heapPush = function (e) {
  const q = SIM.queue;
  q.push(e);
  let i = q.length - 1;
  while (i > 0) {
    const p = (i - 1) >> 1;
    if (!SIM._heapLess(q[i], q[p])) break;
    const t = q[i]; q[i] = q[p]; q[p] = t; i = p;
  }
};
SIM._heapPop = function () {
  const q = SIM.queue, top = q[0], last = q.pop();
  if (q.length) {
    q[0] = last;
    let i = 0;
    for (;;) {
      const l = i * 2 + 1, r = l + 1;
      let s = i;
      if (l < q.length && SIM._heapLess(q[l], q[s])) s = l;
      if (r < q.length && SIM._heapLess(q[r], q[s])) s = r;
      if (s === i) break;
      const t = q[i]; q[i] = q[s]; q[s] = t; i = s;
    }
  }
  return top;
};
SIM.peekQueue = function (n) {
  return SIM.queue.slice().sort((a, b) => a.at - b.at || a.id - b.id).slice(0, n || 8);
};
SIM.schedule = function (ev) {
  const e = { id: ++SIM.seq, day: ev.day !== undefined ? ev.day : SIM.day, min: ev.min !== undefined ? ev.min : SIM.min, kind: ev.kind, payload: ev.payload || {}, label: ev.label || ev.kind };
  e.at = e.day * 1440 + e.min;
  SIM._heapPush(e);
  return e.id;
};
SIM.runDue = function () {
  const now = SIM.nowAbs();
  let fired = 0;
  while (SIM.queue.length && SIM.queue[0].at <= now) {
    const e = SIM._heapPop();
    fired++;
    try { SIM.dispatch(e); } catch (err) { SIM.log('错误', '事件 ' + e.kind + ' 执行失败：' + (err && err.message)); }
  }
  return fired;
};
SIM.dispatch = function (e) {
  const h = SIM.handlers[e.kind];
  if (!h) { SIM.log('事件', '未知事件类型 ' + e.kind + '（' + (e.label || '') + '）已跳过'); return; }
  h(e);
};
SIM.handlers = {
  settle(e) {
    const stores = e.payload.storeId ? SIM.data.stores().filter(s => s.id === e.payload.storeId) : SIM.data.stores();
    const done = stores.map(s => SIM.settleDay(s, e.day)).filter(Boolean);
    const rev = done.reduce((n, x) => n + x.rev, 0);
    SIM.log('结算', (e.payload.storeId ? done[0].store + ' ' : '全店 ') + '日结算完成 · 营收 ¥' + rev.toLocaleString());
  },
  payday(e) {
    const emps = SIM.data.emps();
    const payroll = emps.reduce((n, x) => n + (x.salary || 0), 0);
    const cash = SIM.data.cash();
    if (cash < payroll) {
      SIM.say('财务管理中心', '财务总监', '本月薪资合计 ¥' + payroll.toLocaleString() + '，可用现金 ¥' + cash.toLocaleString() + ' 不足，请先安排资金', '预警');
      SIM.log('发薪', '发薪日现金不足：需 ¥' + payroll.toLocaleString() + '，可用 ¥' + cash.toLocaleString());
    } else {
      SIM.log('发薪', '发薪日：总部 ' + emps.length + ' 人，薪资合计 ¥' + payroll.toLocaleString() + '，现金充足');
    }
  },
  'training-done'(e) {
    const em = SIM.data.emps().find(x => x.id === e.payload.empId);
    if (!em || !em.trainDue) return;
    em.trainDue = 0;
    const openBonus = (em.persona && em.persona.open >= 78) ? 1 : 0;
    em.ability = Math.min(98, (em.ability || 60) + 2 + openBonus);
    em.satisfaction = Math.min(98, (em.satisfaction || 70) + 3 + (openBonus ? 2 : 0));
    em.state = '工作中';
    if (typeof memAdd === 'function') memAdd(em, '完成专项培训，能力提升', '成长');
    SIM.say('人力资源中心', em.name, '完成「' + (em.trainCourse || '专项技能') + '」培训，能力 +' + (2 + openBonus) + '、满意度 +' + (3 + (openBonus ? 2 : 0)), '成长');
  },
  delivery(e) {
    const pos = SIM.data.pos();
    const po = e.payload.poNo ? pos.find(p => p[0] === e.payload.poNo) : pos.find(p => p[4] === '已发货');
    if (!po) { SIM.log('到货', '供应商到货事件：暂无已发货采购单'); return; }
    po[4] = '已入库';
    const inv = SIM.data.inv();
    const cat = po[2] || '';
    const KW = { '肉类': ['肉', '虾'], '蔬菜': ['菜'], '水产': ['虾', '鱼'], '粮油': ['油', '面', '米'], '冻品': ['冻品', '虾仁'], '调味': ['辣椒', '花椒', '鸡精'] };
    const kws = KW[cat] || [cat];
    const row = inv.find(r => kws.some(k => (r[0] || '').indexOf(k) >= 0));
    if (row) { const m = String(row[1]).match(/[\d,]+/); if (m) row[1] = (+m[0].replace(/,/g, '') + 300).toLocaleString() + String(row[1]).replace(/[\d,]+/, ''); row[3] = +(row[3] || 0) + 3; row[4] = row[3] < 2 ? '告急' : row[3] < 4 ? '偏低' : '正常'; if (typeof dishStockAdd === 'function') { try { dishStockAdd(row[0], 300); } catch (e) {} } }
    SIM.say('供应链中心', '采购经理', po[1] + ' 的 ' + cat + ' 已到货入库（' + po[0] + '），库存已更新', '经营');
  },
  milestone(e) {
    const p = e.payload;
    SIM.say(p.dept || '拓展建设中心', p.lead || '', '项目「' + p.name + '」里程碑临近（' + fmtDate(p.due) + '到期，进度 ' + p.pr + '%），请确认交付', '经营');
    if (p.pr < 50) SIM.data.addTask({ name: '跟进项目「' + p.name + '」里程碑', dept: p.dept || '拓展建设中心', owner: p.lead || '', due: p.due, pr: p.pr });
  },
  inspection(e) {
    const s = SIM.data.stores().find(x => x.name === e.payload.store);
    if (!s) return;
    s.health = Math.max(40, (s.health || 80) - 2);
    SIM.data.addTask({ name: '飞行检查整改：' + s.name + '（健康 ' + s.health + ' 分）', dept: '质量安全中心', owner: '孙丽', due: SIM.day + 3, pr: 0 });
    SIM.say('质量安全中心', '品控总监', '对 ' + s.name + ' 进行飞行检查，发现 2 项整改点，已下发整改任务', '预警');
  },
  visit(e) {
    const s = SIM.data.stores().find(x => x.name === e.payload.store);
    const now = s ? (s.health || 80) : 80, before = e.payload.health || 80;
    SIM.say('运营管理中心', '区域经理', '巡店回访：' + e.payload.store + ' 健康 ' + before + ' 分 → ' + now + ' 分' + (now >= before ? '，改善有效' : '，仍需跟进'), '经营');
  },
};

/* ================= 门店经营结算（整数分计算） =================
 * 结算全程用整数分算（客单价 3300 分、租金/人工/食材均按分取整），再换算回元展示；
 * 旧版 rev * 0.38、area * 120 / 30 是二进制浮点，长期运行会漂移。
 * 对外字段仍为整数元（与旧版完全一致：food 按元取整，profit 由取整后的分项相减得出）。 */
SIM.settleDay = function (store, day) {
  day = day || SIM.day;
  if (SIM.settled[store.id] === day) return null; // 当天已结算，不重复
  SIM.settled[store.id] = day;
  const f = SIM.flowState(store);
  const seats = store.seats || 40, staff = store.staff || 10, area = store.area || 200;
  const health = (typeof store.health === 'number') ? store.health : 80;
  let traffic, revC;
  const closed = store.status === '停业整顿' || store.status === '装修中';
  if (closed) { traffic = 0; revC = 0; }
  else if (f.todayArrived > 0) { traffic = f.todayPaid; revC = f.todayRev * 100; } // 有真实流量：按实际结账数算
  else { traffic = SIM.expectedTraffic(store, day); revC = traffic * SIM.AVG_TICKET * 100 * ((typeof RIVALS_READY !== 'undefined' && RIVALS_READY && typeof rivalGetPriceFactor === 'function') ? rivalGetPriceFactor(store) : 1); } // 未跑流量：按公式估算
  const rentC = Math.round(area * SIM.RENT_PER_SQM / 30 * 100);
  const laborC = staff * SIM.LABOR_PER_DAY * 100;
  const foodC = Math.round(revC * 38 / 100) + Math.round(((typeof DELIV_READY !== 'undefined' && DELIV_READY) ? delivTakeFoodCost(store.id) : 0) * 100) + ((typeof DISH_READY !== 'undefined' && DISH_READY && typeof dishTakeFoodDeltaC === 'function') ? dishTakeFoodDeltaC(store.id) : 0); // 38/100 = FOOD_COST_RATE 的整数比，不用 0.38 浮点；另加当日配送菜品的食材成本（签收时已记累计，菜品收入在签收时已进现金，这里只扣食材，不重算收入）
  const profitC = revC - rentC - laborC - foodC;
  const rev = revC / 100, rent = rentC / 100, labor = laborC / 100;
  const food = Math.round(foodC / 100);
  const profit = rev - rent - labor - food;
  store.todayRev = rev; store.todayProfit = profit; store.todayCust = traffic;
  store.revenue = rev; store.profit = profit; // 门店总览「今日营收」列与单店详情、经营排名读 revenue/profit：结算后即为真实值
  store.revTotal = (store.revTotal || 0) + rev; store.profitTotal = (store.profitTotal || 0) + profit;
  SIM.data.addCash(profit);
  f.todayArrived = 0; f.todayPaid = 0; f.todayRev = 0; f.todayDeliv = 0;
  return { store: store.name, rev, profit, traffic, rent, labor, food, revC, rentC, laborC, foodC, profitC };
};

/* ================= 门店实时流程 ================= */
/* 每店固定配置缓存：座位/员工变了才重算，步进里不再反复 Math.round/Math.max */
SIM._storeCfg = function (store, f) {
  const seats = store.seats || 40, staff = store.staff || 10;
  if (f._cfgSeats === seats && f._cfgStaff === staff) return f._cfg;
  const chefs = Math.max(1, Math.round(staff * 0.3));
  const riders = Math.max(2, Math.round(staff * 0.2));
  const cfg = { seats, staff, chefs, riders, capCook: chefs * 2, qcap: Math.max(4, Math.round(seats * 0.5)) };
  f._cfgSeats = seats; f._cfgStaff = staff; f._cfg = cfg;
  return cfg;
};
SIM.flowState = function (store) {
  if (!SIM.flows[store.id]) {
    // 所有字段在字面量里一次建好：后续只赋值不新增属性，各门店的 flow 对象共享同一隐藏类，
    // 避免运行时动态加属性导致字典模式（实测这是 5 分钟步进的隐性热点）。
    SIM.flows[store.id] = { acc: 0, accOrder: 0, accCook: 0, accServe: 0, accDeliver: 0, accDelivFrac: 0, accEat: 0, queue: 0, seated: 0, toCook: 0, cooking: 0, ready: 0, delivering: 0, served: 0, paying: 0, paid: 0, lost: 0, arrived: 0, todayArrived: 0, todayPaid: 0, todayRev: 0, todayDeliv: 0, customers: null, _rngDay: -1, _rng: null, _cfgSeats: -1, _cfgStaff: -1, _cfg: null, _expDay: -1, _expHealth: -1, _expSeats: -1, _expTraffic: 0, _jitterDay: -1, _jitter: 1, _staged: false };
  }
  return SIM.flows[store.id];
};
SIM.bind = function () {
  SIM.day = SIM.data.day(); SIM.min = SIM.data.min(); SIM.lastHour = Math.floor(SIM.min / 60);
  const stores = SIM.data.stores();
  const flag = stores.find(s => (s.name || '').indexOf('天河城') >= 0) || stores[0];
  SIM.flagshipId = flag ? flag.id : null;
  stores.forEach(s => SIM.flowState(s));
  return SIM.flagshipId;
};
SIM.reset = function () {
  SIM.queue = []; SIM.logArr = []; SIM.seq = 0;
  SIM.today = { rev: 0, profit: 0, orders: 0, customers: 0, deliv: 0 };
  SIM.lastSettle = null; SIM.flags = {}; SIM.settled = {}; SIM.flows = {}; SIM._weatherCache = {}; SIM._dayFactorCache = {};
  SIM.flagshipId = null; SIM.speed = 1; SIM.running = true;
  SIM._flowAcc = 0; SIM._sig = {}; SIM._perf = { deptScanned: 0, deptSkipped: 0, ticks: 0, totalMs: 0, maxTickMs: 0, lastTickMs: 0 };
  SIM.day = SIM.data.day(); SIM.min = SIM.data.min(); SIM.lastHour = Math.floor(SIM.min / 60);
};
SIM._flowAll = function (minutes, sliceHour) {
  if (minutes <= 0) return;
  const stores = SIM.data.stores();
  const hour = (sliceHour !== undefined) ? sliceHour : Math.floor(SIM.min / 60) % 24;
  const hasDeliv = (typeof DELIV_READY !== 'undefined' && DELIV_READY);
  if (SIM._wxDelivDay !== SIM.day) {
    SIM._wxDelivDay = SIM.day;
    const wf = SIM.weatherFactor(SIM.day);
    SIM._wxDelivBoost = wf < 0.88 ? 1.35 : wf < 0.96 ? 1.15 : 1.0;
  }
  const delivF = (hasDeliv ? delivDemandFactor() : 1) * SIM._wxDelivBoost;
  if (minutes <= 5) {
    const curveStep = SIM._curvePerMin[hour] * minutes;
    const d3 = minutes / 3, d8 = minutes / 8, d20 = minutes / 20, d35 = minutes / 35;
    for (let i = 0; i < stores.length; i++) SIM._flowStep(stores[i], minutes, hour, hasDeliv, delivF, curveStep, d3, d8, d20, d35);
    return;
  }
  for (let i = 0; i < stores.length; i++) SIM.flowTick(stores[i], minutes);
};
/* 流量按 5 分钟步进：各环节的累积器数学假设步长远小于环节时长（点单 3 / 制作 8 分钟），
   大步长会让厨房等环节的吞吐被步长卡住（每步最多只出 capCook 道菜）。包装层切小步，单步逻辑不变。 */
SIM.flowTick = function (store, minutes) {
  if (minutes <= 0) return;
  let left = minutes;
  while (left > 0) { const step = Math.min(5, left); SIM._flowStep(store, step); left -= step; }
};
SIM._flowStep = function (store, minutes, hour, hasDeliv, delivF, curveStep, d3, d8, d20, d35) {
  if (store.status === '停业整顿' || store.status === '装修中') return;
  const f = SIM.flowState(store);
  if (SIM.flagshipId === store.id) return SIM._flagshipTick(store, minutes, f, hour);
  const cfg = SIM._storeCfg(store, f);
  const seats = cfg.seats, capCook = cfg.capCook;
  if (hour === undefined) hour = Math.floor(SIM.min / 60) % 24;
  if (f._jitterDay !== SIM.day) { f._jitter = 1 + 0.2 * Math.sin(_simIdNum(store.id) * 2.7 + SIM.day); f._jitterDay = SIM.day; }
  // 到店
  const cStep = curveStep !== undefined ? curveStep : (SIM._curvePerMin[hour] * minutes);
  f.acc += SIM.expectedTraffic(store, SIM.day, f) * cStep * f._jitter;
  let n = Math.floor(f.acc); f.acc -= n;
  f.todayArrived += n; f.arrived += n; SIM.today.customers += n;
  f.queue += n;
  const qcap = cfg.qcap;
  if (f.queue > qcap) { f.lost += f.queue - qcap; f.queue = qcap; }
  // 入座（空位即入座）
  let m = Math.min(f.queue, Math.max(0, seats - f.seated)); f.queue -= m; f.seated += m;
  // 下单：入座后平均 3 分钟下单
  f.accOrder += f.seated * (d3 !== undefined ? d3 : minutes / 3);
  m = Math.min(f.seated, Math.floor(f.accOrder)); f.accOrder -= m; f.seated -= m; f.toCook += m;
  // 进厨房：厨师并行上限 chefs×2
  m = Math.min(f.toCook, Math.max(0, capCook - f.cooking)); f.toCook -= m; f.cooking += m;
  // 出菜：平均 8 分钟做好
  f.accCook += f.cooking * (d8 !== undefined ? d8 : minutes / 8);
  m = Math.min(f.cooking, Math.floor(f.accCook)); f.accCook -= m; f.cooking -= m; f.ready += m;
  // 上菜/出餐：70% 堂食上桌，30% 外卖待配送
  f.accServe += f.ready * minutes;
  m = Math.min(f.ready, Math.floor(f.accServe)); f.accServe -= m; f.ready -= m;
  /* 配送分流：个体订单是唯一来源（delivery.js 在场时）。需求率 0.3 × 复购因子
   * （复购降则以后外卖单量跟着降）；delivery.js 未加载（旧测试沙箱）时
   * 走旧聚合计数，不改旧行为。用小数进位累加（accDelivFrac），不直接
   * floor(m*0.3)——每步 m 只有 1–3 单时 floor 恒为 0，聚合门店永远 0 外卖 */
  var _hasDeliv = hasDeliv !== undefined ? hasDeliv : (typeof DELIV_READY !== 'undefined' && DELIV_READY);
  var _delivF = delivF !== undefined ? delivF : (_hasDeliv ? delivDemandFactor() : 1);
  f.accDelivFrac = (f.accDelivFrac || 0) + m * 0.3 * _delivF; const d = Math.floor(f.accDelivFrac); f.accDelivFrac -= d;
  if (_hasDeliv) { delivFromFlow(store, d); f.served += (m - d); }
  else { f.delivering += d; f.served += (m - d); }
  // 配送完成结账：平均 20 分钟（只在 delivery.js 未加载时走聚合计数；
  // 个体订单在场时，配送顾客在出餐时已变成个体订单，这里不再结账、不重复计）
  let paidStep = 0, paidDeliv = 0;
  if (!_hasDeliv) {
    f.accDeliver += f.delivering * (d20 !== undefined ? d20 : minutes / 20);
    m = Math.min(f.delivering, Math.floor(f.accDeliver)); f.accDeliver -= m; f.delivering -= m; f.paid += m; paidStep += m; paidDeliv += m;
  }
  // 堂食用餐后结账：平均 35 分钟
  f.accEat += f.served * (d35 !== undefined ? d35 : minutes / 35);
  m = Math.min(f.served, Math.floor(f.accEat)); f.accEat -= m; f.served -= m; f.paid += m; paidStep += m;
  if (paidStep > 0) {
    const rev = paidStep * SIM.AVG_TICKET * ((typeof RIVALS_READY !== 'undefined' && RIVALS_READY && typeof rivalGetPriceFactor === 'function') ? rivalGetPriceFactor(store) : 1);
    f.todayPaid += paidStep; f.todayRev += rev; f.todayDeliv = (f.todayDeliv || 0) + paidDeliv;
    SIM.today.orders += paidStep; SIM.today.rev += rev; SIM.today.deliv = (SIM.today.deliv || 0) + paidDeliv; // 利润在日结算时扣成本
  }
};
/* 旗舰店：逐客明细（与 live3d.js 的顾客状态机同构：排队→入座→点单→制作→出餐/配送→结账→离店） */
SIM._flagshipTick = function (store, minutes, f, hour) {
  const cfg = SIM._storeCfg(store, f);
  const seats = cfg.seats, riders = cfg.riders, capCook = cfg.capCook;
  if (!f.customers) f.customers = [];
  if (f._rngDay !== SIM.day) { f._rng = _simRng(SIM.seed * 31 + _simIdNum(store.id) * 7919 + SIM.day); f._rngDay = SIM.day; }
  const rng = f._rng;
  if (hour === undefined) hour = Math.floor(SIM.min / 60) % 24;
  const expected = SIM.expectedTraffic(store, SIM.day, f) * SIM._curvePerMin[hour];
  // 阶段计数增量维护（过站只改两个数字，不全量 filter）
  const cnt = { queued: 0, seated: 0, ordered: 0, cooking: 0, ready: 0, delivering: 0, eating: 0, paying: 0, left: 0 };
  for (const c of f.customers) cnt[c.state] = (cnt[c.state] || 0) + 1;
  const occupied = () => cnt.seated + cnt.ordered + cnt.cooking + cnt.ready + cnt.eating;
  const move = (c, to) => { cnt[c.state]--; cnt[to] = (cnt[to] || 0) + 1; c.state = to; c.t = 0; };
  f.acc += expected * minutes;
  let n = Math.floor(f.acc); f.acc -= n;
  const qcap = cfg.qcap;
  for (let i = 0; i < n; i++) {
    if (cnt.queued >= qcap) { f.lost++; continue; }
    const c = SIM._custNew();
    c.id = ++SIM.seq; c.delivery = rng() < 0.3 * ((typeof DELIV_READY !== 'undefined' && DELIV_READY) ? delivDemandFactor() : 1);
    f.customers.push(c);
    cnt.queued++;
    f.todayArrived++; f.arrived++; SIM.today.customers++;
  }
  // 逐客推进：每人在本 tick 内按剩余分钟连续过站（点单 3 / 制作 8 / 上菜 1 / 用餐 35 / 配送 20 / 结账 1 分钟）；
  // 容量关口（空位、厨师并行、骑手）关着时原地等待，不跳站
  for (const c of f.customers) {
    if (c.state === 'left') continue;
    let rem = minutes, guard = 0;
    while (rem > 0 && c.state !== 'left' && guard++ < 12) {
      if (c.state === 'queued') {
        if (occupied() < seats) { move(c, 'seated'); continue; }
        c.t += rem; rem = 0;
      } else if (c.state === 'seated') {
        const need = 3 - c.t;
        if (rem >= need) { rem -= need; move(c, 'ordered'); continue; }
        c.t += rem; rem = 0;
      } else if (c.state === 'ordered') {
        if (cnt.cooking < capCook) { move(c, 'cooking'); continue; }
        c.t += rem; rem = 0;
      } else if (c.state === 'cooking') {
        const need = 8 - c.t;
        if (rem >= need) { rem -= need; move(c, 'ready'); continue; }
        c.t += rem; rem = 0;
      } else if (c.state === 'ready') {
        const need = 1 - c.t;
        if (rem >= need) {
          rem -= need;
          if (c.delivery) { if (cnt.delivering < riders) { move(c, 'delivering'); continue; } c.t = 1; rem = 0; }
          else { move(c, 'eating'); continue; }
        }
        c.t += rem; rem = 0;
      } else if (c.state === 'delivering') {
        const need = 20 - c.t;
        if (rem >= need) { rem -= need; move(c, 'paying'); continue; }
        c.t += rem; rem = 0;
      } else if (c.state === 'eating') {
        const need = 35 - c.t;
        if (rem >= need) { rem -= need; move(c, 'paying'); continue; }
        c.t += rem; rem = 0;
      } else if (c.state === 'paying') {
        const need = 1 - c.t;
        if (rem >= need) {
          rem -= need; move(c, 'left');
          f.paid++;
          if (c.delivery && typeof DELIV_READY !== 'undefined' && DELIV_READY) { delivSignFromFlow(store, c.ticket); } // 外卖顾客：变成个体订单再结算（现金与 SIM.today 只在那里动一次）
          else {
            f.todayPaid++; f.todayRev += c.ticket;
            if (c.delivery) { f.todayDeliv = (f.todayDeliv || 0) + 1; SIM.today.deliv = (SIM.today.deliv || 0) + 1; }
            SIM.today.orders++; SIM.today.rev += c.ticket;
          }
          continue;
        }
        c.t += rem; rem = 0;
      }
    }
  }
  // 离店顾客移出列表（保留最近 20 条用于展示）：只在离店数超限时做一次单遍压缩，
  // 旧版每步都 filter 两次；移出的对象回收进对象池
  if (cnt.left > 20) {
    let skip = cnt.left - 20;
    const out = [];
    for (const c of f.customers) {
      if (c.state === 'left' && skip > 0) { skip--; SIM._custFree(c); continue; }
      out.push(c);
    }
    f.customers = out;
  }
  // 计数器与逐客明细保持一致（flagshipStages 直接读这些字段，不再全量 filter）
  f.queue = cnt.queued;
  f.seated = cnt.seated;
  f.toCook = cnt.ordered;
  f.cooking = cnt.cooking;
  f.ready = cnt.ready;
  f.delivering = cnt.delivering;
  f.served = cnt.eating;
  f.paying = cnt.paying;
  f._staged = true;
};
SIM.flagshipStages = function () {
  if (SIM.flagshipId === null) return null;
  const f = SIM.flows[SIM.flagshipId];
  if (!f) return null;
  if (!f._staged || !f.customers) {
    // 未跑过流量：返回零值结构（与旧版 count 全 0 一致）
    return { queued: 0, seated: 0, ordered: 0, cooking: 0, ready: 0, delivering: 0, eating: 0, paying: 0, paid: f.paid || 0, lost: f.lost || 0, arrived: f.arrived || 0, todayRev: f.todayRev || 0, active: 0, customers: [] };
  }
  // O(1)：直接读 _flagshipTick 增量维护的阶段计数，不再对顾客列表做 8 次 filter
  const active = f.queue + f.seated + f.toCook + f.cooking + f.ready + f.delivering + f.served + f.paying;
  return { queued: f.queue, seated: f.seated, ordered: f.toCook, cooking: f.cooking, ready: f.ready, delivering: f.delivering, eating: f.served, paying: f.paying, paid: f.paid, lost: f.lost, arrived: f.arrived, todayRev: f.todayRev, active, customers: f.customers.slice(-12) };
};

/* ================= 员工行为更新 ================= */
SIM.empTick = function (hour) {
  let emps = SIM.data.emps();
  if (!emps.length && typeof seedTalent === 'function') { seedTalent(); emps = SIM.data.emps(); }
  if (!emps.length && typeof enrichEMP === 'function') { enrichEMP(); emps = SIM.data.emps(); }
  const planByOwner = {};
  if (typeof LIFE !== 'undefined' && LIFE && Array.isArray(LIFE.plans)) {
    for (let i = 0; i < LIFE.plans.length; i++) {
      const p = LIFE.plans[i];
      if (p.status === '进行中' && p.owner != null && !planByOwner[p.owner]) planByOwner[p.owner] = p;
    }
  }
  emps.forEach(e => {
    if (e.state === '休假中' || e.state === '病假中') return;
    const wl = e.workload || 100;
    if (typeof e.energy === 'number') e.energy = _clamp(e.energy + (100 - wl) * 0.03 - (e.stress > 70 ? 0.3 : 0), 0, 100);
    if (typeof e.stress === 'number') e.stress = _clamp(e.stress + (wl - 100) * 0.015, 0, 100);
    if (typeof e.mood === 'number') e.mood = _clamp(e.mood + (((e.satisfaction || 70) - (e.stress || 50) * 0.4) - e.mood) * 0.02, 0, 100);
    // 状态机：培训 / 休假 / 巡店处理 / 加班 / 工作
    if (e.trainDue && e.trainDue > SIM.day) { e.state = '培训中'; return; }
    if (e.leaveDays > 0) { e.state = '休假中'; return; }
    const plan = planByOwner[e.id];
    if (plan) {
      const step = plan.steps[plan.ix] || '';
      e.state = step.indexOf('巡店') >= 0 ? '巡店中' : '处理问题';
      return;
    }
    if (hour >= 19 && wl > 115 && e.state === '工作中') { e.state = '加班中'; return; }
    if (hour === 8 && e.state === '加班中') { e.state = '工作中'; return; }
    if (e.state === '加班中' && hour < 19) e.state = '工作中';
  });
};

/* ================= 总部协同：每天扫描业务信号，部门主动行动 ================= */
SIM.deptTick = function () {
  SIM._opsRule(); SIM._scmRule(); SIM._finRule(); SIM._hrRule(); SIM._qaRule(); SIM._projRule();
};
SIM._flag = function (key, days) {
  if (SIM.flags[key] !== undefined && SIM.day - SIM.flags[key] < days) return false;
  SIM.flags[key] = SIM.day;
  return true;
};
/* 脏标记：信号没变且去重期内，直接跳过昂贵的子扫描（XTASK/APPR 的 some + 字符串匹配、feed 扫描）；
 * 信号变了或去重过期才走完整判断。触发条件与去重语义与旧版完全一致。 */
SIM._dirty = function (key, signal, days) {
  if (SIM._sig[key] === signal && SIM.flags[key] !== undefined && SIM.day - SIM.flags[key] < days) {
    SIM._perf.deptSkipped++;
    return false;
  }
  SIM._sig[key] = signal;
  SIM._perf.deptScanned++;
  return true;
};
SIM._seenFeed = function (text, days) {
  if (typeof LIFE === 'undefined' || !LIFE || !Array.isArray(LIFE.feed)) return false;
  return LIFE.feed.some(f => (f.text || '').indexOf(text) >= 0 && SIM.day - f.day < days);
};
SIM._SCM_PRICE = [['肉', 30], ['虾', 30], ['冻品', 25], ['菜', 8], ['蛋', 8], ['油', 6], ['面', 6], ['米', 6], ['辣椒', 20], ['花椒', 20], ['鸡精', 20]];
SIM._opsRule = function () {
  const stores = SIM.data.stores();
  for (let i = 0; i < stores.length; i++) {
    const s = stores[i];
    if ((s.health || 80) >= 75) continue;
    if (!SIM._dirty('ops:' + s.id, s.health || 0, 7)) continue;
    if (!SIM._flag('ops:' + s.id, 7)) continue;
    const hasTask = (typeof XTASK !== 'undefined' && XTASK) ? XTASK.some(t => t.pr < 100 && (t.name || '').indexOf(s.name) >= 0) : false;
    if (hasTask) continue;
    SIM.data.addTask({ name: '门店经营诊断：' + s.name + '（健康 ' + (s.health || 0) + ' 分）', dept: '运营管理中心', owner: s.mgr || '王建国', due: SIM.day + 3, pr: 0 });
    SIM.say('运营管理中心', '运营总监', s.name + ' 健康 ' + (s.health || 0) + ' 分，已自动建立经营诊断任务', '经营');
  }
};
SIM._scmRule = function () {
  const PRICE = SIM._SCM_PRICE, inv = SIM.data.inv();
  for (let i = 0; i < inv.length; i++) {
    const row = inv[i], days = +row[3] || 0;
    if (days >= 5) continue;
    const name = row[0] || ('原料' + i);
    if (!SIM._dirty('scm:' + name, days, 7)) continue;
    if (!SIM._flag('scm:' + name, 7)) continue;
    const hasAppr = (typeof APPR !== 'undefined' && APPR) ? APPR.some(a => a.status === '待审批' && a.type === '采购申请' && (a.title || '').indexOf(name) >= 0) : false;
    if (hasAppr) continue;
    const useM = String(row[2] || '0').match(/[\d,]+/);
    const dailyUse = useM ? +useM[0].replace(/,/g, '') : 0;
    let price = 12;
    for (let j = 0; j < PRICE.length; j++) { if (name.indexOf(PRICE[j][0]) >= 0) { price = PRICE[j][1]; break; } }
    const amount = Math.max(1000, Math.round(dailyUse * 15 * price));
    SIM.data.appr('采购申请', '供应链中心', '赵天宇', amount, '补货采购：' + name + '（可用 ' + days + ' 天）', name + ' 库存可用天数仅 ' + days + ' 天，按 15 天用量补货');
    SIM.log('采购', '供应链中心已为 ' + name + ' 发起采购申请 ¥' + amount.toLocaleString() + '（可用 ' + days + ' 天）');
  }
};
SIM._finRule = function () {
  const depts = SIM.data.depts();
  for (let i = 0; i < depts.length; i++) {
    const d = depts[i];
    const held = (typeof BUDGET_HELD !== 'undefined' && BUDGET_HELD) ? (BUDGET_HELD[d.id] || 0) : 0;
    const exec = (d.used || 0) + held / ((d.budget || 1) * 10000) * 100;
    if (exec <= 85) continue;
    if (!SIM._dirty('fin:' + d.id, Math.round(exec), 7)) continue;
    if (!SIM._flag('fin:' + d.id, 7)) continue;
    SIM.data.addTask({ name: '提交费用预测：' + d.name + '（预算执行率 ' + Math.round(exec) + '%）', dept: '财务管理中心', owner: '郑会计', due: SIM.day + 2, pr: 0 });
    SIM.say('财务管理中心', '财务总监', d.name + ' 本月预算执行率 ' + Math.round(exec) + '%，已要求提交费用预测', '财务');
  }
};
SIM._hrRule = function () {
  let emps = SIM.data.emps();
  if ((!emps || !emps.length) && typeof seedTalent === 'function') { seedTalent(); emps = SIM.data.emps(); }
  const depts = SIM.data.depts();
  let picked = 0;
  for (let i = 0; i < emps.length && picked < 2; i++) {
    const e = emps[i];
    if (e.potential !== '高' || e.perf < 88 || e.level === '总监') continue;
    picked++;
    if (!SIM._dirty('hr:' + e.id, e.perf, 30)) continue;
    if (SIM._seenFeed(e.name + ' 的晋升考察', 5)) continue;
    if (!SIM._flag('hr:' + e.id, 30)) continue;
    const d = depts.find(x => x.id === e.dept);
    SIM.say('人力资源中心', '林小梅', '提交了 ' + e.name + '（' + (d ? d.name : '') + ' · ' + e.pos + '）的晋升考察建议', '人事');
  }
};
SIM._qaRule = function () {
  const stores = SIM.data.stores();
  for (let i = 0; i < stores.length; i++) {
    const s = stores[i];
    if ((s.health || 80) >= 70) continue;
    if (!SIM._dirty('qa:' + s.id, s.health || 0, 7)) continue;
    if (!SIM._flag('qa:' + s.id, 7)) continue;
    SIM.schedule({ day: SIM.day + 1, min: 9 * 60, kind: 'inspection', payload: { store: s.name }, label: '飞行检查：' + s.name });
    SIM.log('质检', s.name + ' 健康 ' + (s.health || 0) + ' 分，已安排明日 9:00 飞行检查');
  }
};
SIM._projRule = function () {
  let rows = [];
  if (typeof projAll === 'function') { try { rows = projAll(); } catch (e) { rows = []; } }
  else if (typeof XPROJ !== 'undefined' && XPROJ) rows = XPROJ;
  for (let i = 0; i < rows.length; i++) {
    const p = rows[i];
    if (!p || p.st === '已完成' || typeof p.due !== 'number' || p.due - SIM.day > 2 || p.due - SIM.day < 0) continue;
    if (!SIM._flag('ms:' + p.name, 7)) continue;
    SIM.schedule({ day: p.due, min: 9 * 60, kind: 'milestone', payload: { name: p.name, dept: p.dept, lead: p.lead, due: p.due, pr: p.pr || 0 }, label: '里程碑：' + p.name });
  }
};
