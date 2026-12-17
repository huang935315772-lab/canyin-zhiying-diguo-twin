/* ================= 回看 · 投影层（sandbox/replay/replay.js 拼入，务必与源文件同步改） =================
 * 依据：sandbox/SIMV2-STAGE5-SPEC.md §3（回放 UI，只读模式）与
 * sandbox/REPLAY-UI-DRAFT.md（界面组草案）。
 *
 * 只读铁律（SPEC §3.4）：本文件只读以下六样——GAME.state.evlog、
 * SIM2.tierB、GAME.state.sim2.snapshots/snapMarks、GAME.state.money.journalDaily、
 * SIM2.balanceAt()、SIM.cashHistory（第六样，§3.1 日现金口径主取，2026-12-11
 * 补裁决加；只读：只查条目，不许 push / shift / 改写——cashHistory 是运行期
 * 数组，写一次即污染当日记录）。不调 GAME.mut、LEDGER.post、SIM.tick、SIM.schedule、
 * SIM._ev / SIM._evB，不写任何状态、不碰模拟、不产生事件。
 * 投影在打开那一刻一次算好（纯对象，与 live 状态断开引用——只取原始值字段，
 * 不留 dayStats 等 live 对象的引用）；打开后 live 时钟继续推进，投影内容不变。
 *
 * 能给什么、不能给什么（SPEC §3.1，先定边界再写界面）：
 *   给得出：每店当日营收（Tier A store.pay 汇总）与单数；当日客流与评价
 *     （Tier A cust.daySummary 载荷）；当日后厨（Tier A emp.daySummary 载荷）；
 *     日终现金（早上 = endCash(day−1)、晚上 = endCash(day)，真实日终现金：
 *     主取 SIM.cashHistory 当日现金，当日未结算取当前现金，cashHistory 缺失时
 *     用 balanceAt(day) + journalDaily[day+1] 三科净额重建，取不到为 null 不编数）；
 *     当日分科汇总（money.journalDaily 的结算三科）；
 *     当日大事流（Tier A 事件，按 seq 排序）；
 *     7 天内逐条经过（Tier B + Tier A 合并，按 seq 排序）。
 *   给不出的一律不展示、不编数：某店当日健康分、库存水位、某位厨师当时状态、
 *     某位客人的个体轨迹、对手店当日逐店明细（只有商圈合计）、任何「估算」数。
 *     无载荷的店只写「那天的记录里没有这一项」，不拿别处数字冒充。
 *   上线前历史（V2 迁移日前）的日子：只给 cashHistory 级总数并标注「估算」，
 *     不许把估算包装成重演结果（拍板题 3）。
 *
 * 快照只作锚点与下界（SPEC §9 裁决 2）：目标日 D 取 sim2.snapMarks 里 ≤ D 的
 * 最大一日；快照本身只提供锚点（日终现金、贷款、journalSeq、evlogSeq、seqNext）
 * 与「重演起点」。快照缺失（如新局未满 7 天）时下界取存档起始日，不拒绝回看。
 * 本批不扩展 SIM2.snapshot() 的轻快照内容（7 个锚点字段，体积预算不变）。
 *
 * 窗口（SPEC §3.6）：按日浏览 30 天内（dayUntil = 当前日 − 29）；逐条浏览
 * 7 天内（eventUntil = 当前日 − 6）；超出即降级，不编数。
 * causeSeq 链：上溯最多 8 环，断链处停下（调用方在末尾写「更早的记录已经归档」）。
 *
 * 拼入顺序（见 REPLAY-SPLICE.md）：ledger.js → sim.js → replay.js → replay-ui.js。
 * 拼入时连同文件顶部常量块一起带上（AGENTS.md 拼接规矩）。
 *
 * v2.52 容器合并只动界面层（replay-ui.js：小窗与旧日视图合并为
 * 一套容器）；本投影层数据口径一字不动，只读铁律照旧。
 */

var REPLAY_READY = false; /* 就绪旗：var，仿 CUST2_READY 教训 */

/* ---- 集中参数（数值参数集中放置） ---- */
var REPLAY_DAY_WINDOW = 30;    // 按日浏览：近 30 天
var REPLAY_EVENT_WINDOW = 7;   // 逐条浏览：近 7 天
var REPLAY_CHAIN_MAX = 8;      // causeSeq 链上溯最多 8 环
var REPLAY_CASH_HISTORY_DAYS = 120; // cashHistory 日汇总跨度（只给总数时用）

/* ---- 只读小工具 ---- */
function _replayState() {
  try { if (typeof GAME !== 'undefined' && GAME && GAME.state) return GAME.state; } catch (e) {}
  return null;
}
function _replayToday() {
  var st = _replayState();
  if (st && st.time && typeof st.time.day === 'number') return st.time.day;
  try { if (typeof SIM !== 'undefined' && SIM && typeof SIM.day === 'number') return SIM.day; } catch (e) {}
  try { if (typeof gDay === 'number') return gDay; } catch (e) {}
  return 214;
}
function _replayEvlog() {
  var st = _replayState();
  if (!st || !Array.isArray(st.evlog)) return [];
  return st.evlog;
}
function _replayTierB() {
  try { if (typeof SIM2 !== 'undefined' && SIM2 && Array.isArray(SIM2.tierB)) return SIM2.tierB; } catch (e) {}
  return [];
}
function _replayStoreList() {
  try {
    if (typeof GAME !== 'undefined' && GAME && GAME.sel && typeof GAME.sel.storeList === 'function') {
      var l = GAME.sel.storeList();
      if (Array.isArray(l) && l.length) return l;
    }
  } catch (e) {}
  var st = _replayState();
  if (st && st.stores && Array.isArray(st.stores.list)) return st.stores.list;
  return [];
}
function _replayStoreName(storeId) {
  var list = _replayStoreList();
  for (var i = 0; i < list.length; i++) {
    if (list[i] && list[i].id === storeId) return list[i].name || null;
  }
  return null;
}
function _replayClone(v) {
  if (v === undefined || v === null) return v;
  try { return JSON.parse(JSON.stringify(v)); } catch (e) { return undefined; }
}
function _replayNum(v) { return (typeof v === 'number' && isFinite(v)) ? v : null; }

/* ---- 窗口 ---- */
function replayWindows() {
  var today = _replayToday();
  return { today: today, dayUntil: today - (REPLAY_DAY_WINDOW - 1), eventUntil: today - (REPLAY_EVENT_WINDOW - 1) };
}

/* ---- 最近快照锚点：目标日 D 取 snapMarks 里 ≤ D 的最大一日；缺失时取存档起始日 ---- */
function replayAnchorDay(day) {
  var st = _replayState();
  var marks = (st && st.sim2 && Array.isArray(st.sim2.snapMarks)) ? st.sim2.snapMarks : [];
  var best = null;
  for (var i = 0; i < marks.length; i++) {
    if (typeof marks[i] === 'number' && marks[i] <= day && (best === null || marks[i] > best)) best = marks[i];
  }
  if (best !== null) return best;
  /* 无快照：下界取存档起始日（最早的 cashHistory / evlog 之日，取不到时取当日） */
  var start = null;
  try {
    if (typeof SIM !== 'undefined' && SIM && Array.isArray(SIM.cashHistory) && SIM.cashHistory.length) {
      for (var j = 0; j < SIM.cashHistory.length; j++) {
        var d = SIM.cashHistory[j] && SIM.cashHistory[j].day;
        if (typeof d === 'number' && (start === null || d < start)) start = d;
      }
    }
  } catch (e) {}
  if (start === null) {
    var evl = _replayEvlog();
    for (var k = 0; k < evl.length; k++) {
      if (typeof evl[k].day === 'number' && (start === null || evl[k].day < start)) start = evl[k].day;
    }
  }
  return (start === null) ? day : start;
}

/* ---- 日现金：endCash(D)，真实日终现金（SPEC §3.1「日现金口径」，2026-12-11
 * 补裁决，取代旧 balanceAt 口径；§7.4 R6/R6b/R6c；§9 裁决 9）
 * morning(D) = endCash(D−1)、evening(D) = endCash(D)，同一函数、同一优先级，
 * 故 morning(D) ≡ evening(D−1) 链式一致；不许早上、晚上各取不同源。
 * 三级取数（按顺序）：
 *   1. 主取 SIM.cashHistory：取 day == D 的条目，Math.round(h.cash × 100)。
 *      cashHistory 由 _onDayBoundary(D+1) 在 settleDay(D) 之后一次推入
 *      （sim.js:1175），此后冻结（只满 120 条时移出最旧一条），已结算日的
 *      投影因此不漂移（R7/R7b 仍成立）。cashHistory.cash 是整元，主取为元精度。
 *   2. 当日未结算（D == today）：evening = SIM2.balanceAt(D)，即当前现金
 *      （LEDGER.verify 恒等式下 balanceAt(today) == 当前现金）。这天还没过完，
 *      「晚上账上」就是此刻账上；当天数字随 live 走是正确的，R7/R7b 的冻结
 *      断言只覆盖已结算日（D < today）。
 *   3. 重建（cashHistory 缺失时）：evening = balanceAt(D) + settleNet(D)，
 *      settleNet(D) = journalDaily[D+1].byAcct 三科净额
 *      rev_store.inC − rent.outC − food.outC（与分科行同一行、同一三科；
 *      缺科按 0；misc 不进）。前提是 balanceAt(D) 非 null 且
 *      journalDaily[D+1] 存在，否则为 null。cashHistory 是运行期数组、不进
 *      存档（sim.js:40，save.js 不存它），读档后、或超出 120 天时主取失效，
 *      重建是唯一能还原真实日终现金的口径；journalDaily 在 GAME.state.money
 *      里，随 money 状态整体进出存档（save.js ②步整体覆盖），且从不裁剪，
 *      故重建在读档后仍可用。
 * fromHistory（新定义）：(D < today) && cashHistory[D] 缺失时为真（即走了
 * 重建或取不到）；D == today 时恒为假（当天不是归档）。UI 归档句不变。
 * 旧口径为什么废止：balanceAt(D) 是结算前现金——settleDay 的 rev_store /
 * rent / food 分录由 LEDGER.post 按当前日记账，落账日是 day+1
 * （sim.js:1387–1417），balanceAt(D) 不含 D 日结算。探针：214 日 balanceAt =
 * ¥270,141，真实日终现金 ¥653,519，相差当日结算 ¥383,378；243 日相差
 * ¥263,459。按旧口径，「晚上账上」每天少报当日结算额，数字名不副实。
 * 残差说明（已知、不阻塞）：cashHistory[D] 是在 _onDayBoundary(D+1) 里结算、
 * 发薪、利息之后推入的；同一调用里发生在推入前的现金动账——发薪日当天的
 * disbursePayroll（day % 30 == 1 时）、经营贷按日利息 accrueOp385Interest——
 * 已含在 cashHistory[D] 里，重建口径不含这两项。故在 D+1 为发薪日时重建值
 * 比 cashHistory 值大约一笔当月发薪（另加当日贷款利息），其余日子两者只差
 * 当日贷款利息（小额）；另有 cashHistory 的整元舍入（≤¥1）。balanceAt 本身
 * 的定义不变（仍是 journal 复算的当前现金；S2/S2b 的总账恒等式断言不受影响）。
 * 分科取法不动（只取结算三科 rev_store/rent/food）。 ---- */
function _replayEndCash(day) {
  /* 1. 主取 cashHistory 当日现金（元→分） */
  try {
    if (typeof SIM !== 'undefined' && SIM && Array.isArray(SIM.cashHistory)) {
      for (var i = 0; i < SIM.cashHistory.length; i++) {
        var h = SIM.cashHistory[i];
        if (h && h.day === day && typeof h.cash === 'number') return Math.round(h.cash * 100);
      }
    }
  } catch (e) {}
  var today = _replayToday();
  /* 2. 当日未结算：晚上账上就是此刻账上 */
  if (day === today) {
    try {
      if (typeof SIM2 !== 'undefined' && SIM2 && typeof SIM2.balanceAt === 'function') return SIM2.balanceAt(day);
    } catch (e2) {}
    return null;
  }
  /* 3. 重建：balanceAt(day) + 当日结算三科净额（journalDaily[day+1]） */
  var bal = null;
  try {
    if (typeof SIM2 !== 'undefined' && SIM2 && typeof SIM2.balanceAt === 'function') bal = SIM2.balanceAt(day);
  } catch (e3) {}
  if (bal === null) return null;
  var jd = null;
  try {
    var st = _replayState();
    if (st && st.money && st.money.journalDaily) jd = st.money.journalDaily[day + 1] || null;
  } catch (e4) {}
  if (!jd) return null;
  var ba = jd.byAcct || {};
  var net = 0;
  if (ba.rev_store) net += (ba.rev_store.inC || 0);
  if (ba.rent) net -= (ba.rent.outC || 0);
  if (ba.food) net -= (ba.food.outC || 0);
  return bal + net;
}
function _replayCash(day) {
  var morning = _replayEndCash(day - 1);
  var evening = _replayEndCash(day);
  var fromHistory = false;
  if (day < _replayToday()) {
    var has = false;
    try {
      if (typeof SIM !== 'undefined' && SIM && Array.isArray(SIM.cashHistory)) {
        for (var i = 0; i < SIM.cashHistory.length; i++) {
          var h = SIM.cashHistory[i];
          if (h && h.day === day) { has = true; break; }
        }
      }
    } catch (e) {}
    fromHistory = !has;
  }
  return { morningC: morning, eveningC: evening, fromHistory: fromHistory };
}

/* ---- 当日大事流（Tier A，30 天）：按 seq 排序的原始条目（深拷） ---- */
function replayDayEvents(day) {
  var out = [];
  var evl = _replayEvlog();
  for (var i = 0; i < evl.length; i++) {
    var e = evl[i];
    if (e && e.day === day) out.push(_replayClone(e));
  }
  out.sort(function (a, b) { return (a.seq || 0) - (b.seq || 0); });
  return out;
}

/* ---- 逐条经过（7 天内）：Tier B + Tier A 合并，按 seq 排序 ---- */
function replayDayDetailEvents(day) {
  var out = [];
  var evl = _replayEvlog();
  for (var i = 0; i < evl.length; i++) {
    var e = evl[i];
    if (e && e.day === day) out.push({ src: 'A', seq: e.seq || 0, day: e.day, min: e.min || 0, kind: e.kind || '', storeId: (e.storeId == null ? null : e.storeId), causeSeq: e.causeSeq || 0, payload: _replayClone(e.payload || null) });
  }
  var tb = _replayTierB();
  for (var j = 0; j < tb.length; j++) {
    var t = tb[j];
    if (t && t.day === day) out.push({ src: 'B', seq: t.seq || 0, day: t.day, min: t.min || 0, kind: t.kind || '', storeId: (t.storeId == null ? null : t.storeId), causeSeq: t.causeSeq || 0, payload: (t.payload ? _replayClone(t.payload) : null) });
  }
  out.sort(function (a, b) { return (a.seq || 0) - (b.seq || 0); });
  return out;
}

/* ---- 日投影：四行现成数据的投影，不重建世界（SPEC §3.1） ---- */
function replayDayProjection(day) {
  var w = replayWindows();
  var inDay = (day >= w.dayUntil && day <= w.today);
  var inEvent = (day >= w.eventUntil && day <= w.today);
  var isFuture = day > w.today;
  var list = _replayStoreList();
  var evl = _replayEvlog();
  var tb = _replayTierB();
  /* 按店汇总 Tier A store.pay（营收唯一来源）与两类日汇总载荷 */
  var byStore = {};
  var i, e;
  for (i = 0; i < list.length; i++) {
    var s = list[i];
    if (!s || s.id == null) continue;
    byStore[s.id] = {
      storeId: s.id, name: s.name || null, openDay: (typeof s.openDay === 'number') ? s.openDay : ((typeof s._openDay === 'number') ? s._openDay : null),
      revC: 0, orders: 0, arrived: null, paid: null, lost: null,
      waitAvgMin: null, reviewAvg: null, reviewN: 0, badReviews: null,
      cookAvgMin: null, slowOrders: null, restShifts: null,
      hasCust: false, hasEmp: false, hasPay: false,
    };
  }
  function _row(storeId) {
    if (byStore[storeId] == null) {
      byStore[storeId] = {
        storeId: storeId, name: _replayStoreName(storeId), openDay: null,
        revC: 0, orders: 0, arrived: null, paid: null, lost: null,
        waitAvgMin: null, reviewAvg: null, reviewN: 0, badReviews: null,
        cookAvgMin: null, slowOrders: null, restShifts: null,
        hasCust: false, hasEmp: false, hasPay: false,
      };
    }
    return byStore[storeId];
  }
  for (i = 0; i < evl.length; i++) {
    e = evl[i];
    if (!e || e.day !== day) continue;
    if (e.kind === 'store.pay' && e.storeId != null && e.payload) {
      var row = _row(e.storeId);
      row.revC += (typeof e.payload.amountC === 'number') ? e.payload.amountC : 0;
      row.orders += (typeof e.payload.count === 'number') ? e.payload.count : 0;
      row.hasPay = true;
    } else if (e.kind === 'cust.daySummary' && e.storeId != null && e.payload) {
      var c = _row(e.storeId);
      var p = e.payload;
      c.arrived = _replayNum(p.arrived);
      c.paid = _replayNum(p.paid);
      c.lost = _replayNum(p.lost);
      if (typeof p.waitSumMin === 'number' && typeof p.waitN === 'number' && p.waitN > 0) c.waitAvgMin = p.waitSumMin / p.waitN;
      if (typeof p.reviewSum === 'number' && typeof p.reviewN === 'number' && p.reviewN > 0) { c.reviewAvg = p.reviewSum / p.reviewN; c.reviewN = p.reviewN; }
      c.hasCust = true;
    } else if (e.kind === 'emp.daySummary' && e.storeId != null && e.payload) {
      var m = _row(e.storeId);
      var q = e.payload;
      var ca = _replayNum(q.fulfilAvgMin);
      if (ca === null) ca = _replayNum(q.cookAvgMin);
      m.cookAvgMin = ca;
      m.slowOrders = _replayNum(q.slowOrders);
      m.restShifts = _replayNum(q.restShifts);
      m.hasEmp = true;
    }
  }
  /* 差评数：只有 7 天内逐条经过在内存里时才能数（cust.review stars ≤ 2）；
   * 超出 7 天不写数（null），不拿别处数字冒充。 */
  var badByStore = {};
  if (inEvent) {
    for (i = 0; i < tb.length; i++) {
      var t = tb[i];
      if (t && t.day === day && t.kind === 'cust.review' && t.payload && typeof t.payload.stars === 'number' && t.payload.stars <= 2 && t.storeId != null) {
        badByStore[t.storeId] = (badByStore[t.storeId] || 0) + 1;
      }
    }
    for (var k in byStore) {
      if (byStore[k].hasCust) byStore[k].badReviews = badByStore[k] || 0;
    }
  }
  /* 当日总数：营收 / 订单 / 流失客人之和；早上账上 / 晚上账上；分科汇总 */
  var tot = { revC: 0, orders: 0, arrived: 0, lost: 0, badReviews: null };
  var anyArrived = false, anyLost = false, badSum = 0, badKnown = false;
  var stores = [];
  for (var sid in byStore) {
    var r = byStore[sid];
    tot.revC += r.revC;
    tot.orders += r.orders;
    if (r.arrived != null) { tot.arrived += r.arrived; anyArrived = true; }
    if (r.lost != null) { tot.lost += r.lost; anyLost = true; }
    if (r.badReviews != null) { badSum += r.badReviews; badKnown = true; }
    stores.push(r);
  }
  if (!anyArrived) tot.arrived = null;
  if (!anyLost) tot.lost = null;
  if (badKnown) tot.badReviews = badSum;
  stores.sort(function (a, b) { return b.revC - a.revC; });
  var cash = _replayCash(day);
  /* 分科汇总：只取结算科目 rev_store / rent / food（当日结算分科，inC/outC 按三科重算）。
   * 这三个科目只在日界结算时入账（sim.js settleDay），日界后即冻结；
   * journalDaily[day+1] 整条还含次日进行中的入账（如 misc 外卖签收），每次重读
   * 会漂移（R7b：60 分钟 misc.inC +¥261），故不整条取。其它科目（发薪、利息、
   * 税费等）不是当日结算分科，不进本行（S2 只对 rev_store/rent/food 三科）。 */
  var jd = null;
  try {
    var st = _replayState();
    if (st && st.money && st.money.journalDaily) {
      var _raw = st.money.journalDaily[day + 1] || null;
      if (_raw && _raw.byAcct) {
        var _ba = {};
        var _in = 0, _out = 0;
        var _accts = ['rev_store', 'rent', 'food'];
        for (var _ai = 0; _ai < _accts.length; _ai++) {
          var _a = _raw.byAcct[_accts[_ai]];
          if (_a) {
            _ba[_accts[_ai]] = { inC: _a.inC || 0, outC: _a.outC || 0 };
            _in += _a.inC || 0;
            _out += _a.outC || 0;
          }
        }
        jd = { inC: _in, outC: _out, byAcct: _ba };
      }
    }
  } catch (err) {}
  /* 迁移日前（cutover 之前）的日子只给总数并标注「估算」：取 cutover.day 为界 */
  var cutDay = null;
  try {
    var s2 = _replayState();
    if (s2 && s2.sim2 && s2.sim2.cutover && typeof s2.sim2.cutover.day === 'number') cutDay = s2.sim2.cutover.day;
  } catch (err2) {}
  var estimated = (cutDay !== null && day < cutDay);
  return {
    day: day, today: w.today, inDayWindow: inDay, inEventWindow: inEvent, isFuture: isFuture,
    anchorDay: replayAnchorDay(day), estimated: estimated,
    totals: tot, cashMorningC: cash.morningC, cashEveningC: cash.eveningC, cashFromHistory: cash.fromHistory,
    journalDaily: jd, stores: stores, events: replayDayEvents(day),
  };
}

/* ---- causeSeq 链：从 seq 出发逐环上溯，最多 8 环；断链即停 ----
 * 返回 { event, before: [环...], after: [环...], truncated: bool }。
 * 环的形状：{ seq, day, min, kind, storeId }。causeSeq 为 0 的事件不展开链。
 * before 按时间倒序（离起点最近的在前）；after 按 seq 顺序（跟着发生的在前）。 */
function replayChain(seq) {
  function _find(s) {
    var evl = _replayEvlog();
    for (var i = 0; i < evl.length; i++) if (evl[i] && evl[i].seq === s) return { seq: evl[i].seq, day: evl[i].day, min: evl[i].min || 0, kind: evl[i].kind || '', storeId: (evl[i].storeId == null ? null : evl[i].storeId), causeSeq: evl[i].causeSeq || 0, payload: evl[i].payload || null };
    var tb = _replayTierB();
    for (var j = 0; j < tb.length; j++) if (tb[j] && tb[j].seq === s) return { seq: tb[j].seq, day: tb[j].day, min: tb[j].min || 0, kind: tb[j].kind || '', storeId: (tb[j].storeId == null ? null : tb[j].storeId), causeSeq: tb[j].causeSeq || 0, payload: tb[j].payload || null };
    return null;
  }
  var start = _find(seq);
  if (!start) return { event: null, before: [], after: [], truncated: false };
  var before = [];
  var truncated = false;
  var cur = start;
  var guard = 0;
  while (cur && cur.causeSeq && guard < REPLAY_CHAIN_MAX) {
    guard++;
    var up = _find(cur.causeSeq);
    if (!up) { truncated = true; break; }
    before.push({ seq: up.seq, day: up.day, min: up.min, kind: up.kind, storeId: up.storeId });
    cur = up;
  }
  /* 之后：跟着发生的——causeSeq 指向本环的条目，顺着往下找，最多 8 条 */
  var after = [];
  var frontier = [seq];
  var seen = {};
  seen[seq] = true;
  guard = 0;
  while (frontier.length && guard < REPLAY_CHAIN_MAX) {
    var next = [];
    var evl2 = _replayEvlog();
    var tb2 = _replayTierB();
    for (var f = 0; f < frontier.length; f++) {
      var cs = frontier[f];
      var cands = [];
      for (var a = 0; a < evl2.length; a++) if (evl2[a] && evl2[a].causeSeq === cs) cands.push(evl2[a]);
      for (var b = 0; b < tb2.length; b++) if (tb2[b] && tb2[b].causeSeq === cs) cands.push(tb2[b]);
      cands.sort(function (x, y) { return (x.seq || 0) - (y.seq || 0); });
      for (var c = 0; c < cands.length && guard < REPLAY_CHAIN_MAX; c++) {
        var cd = cands[c];
        if (seen[cd.seq]) continue;
        seen[cd.seq] = true;
        guard++;
        after.push({ seq: cd.seq, day: cd.day, min: cd.min || 0, kind: cd.kind || '', storeId: (cd.storeId == null ? null : cd.storeId) });
        next.push(cd.seq);
      }
    }
    frontier = next;
  }
  after.sort(function (x, y) { return (x.seq || 0) - (y.seq || 0); });
  return { event: { seq: start.seq, day: start.day, min: start.min, kind: start.kind, storeId: start.storeId }, before: before, after: after, truncated: truncated };
}

/* ---- 对外对象 ---- */
var REPLAY = {
  dayProjection: replayDayProjection,
  dayEvents: replayDayEvents,
  dayDetailEvents: replayDayDetailEvents,
  chain: replayChain,
  windows: replayWindows,
  anchorDay: replayAnchorDay,
};
REPLAY_READY = true;
