/* ================= 营销对照实验 · 两套促销真跑真算（sandbox/marketing/abtest.js） =================
 * v2.20 代码组 C：替换总部「营销实验」页原来写死的假结算（写死的增幅与
 * 增量利润从此不存在）。本模块只做四件事，账全是真的：
 *   · 开跑：营业中门店按城市 / 健康 / 营收确定性交替分 A、B 两组，启动费
 *     ¥8,000 真扣现金，开跑前每店账面（营收 / 利润 / 健康 / 评分）留底。
 *   · 记账：实验 7 天逐日记真实日账——优先读门店当日实账
 *     GAME.state.sim2.cust.dayStats[day][storeId] 的 paid / revC；没有实账
 *     的日子退到门店当日账面 revenue / profit，并标明来历，绝不编增幅。
 *     让利按真实订单估算：A「满60减15」每单让利 min(15, 客单×25%)、
 *     仅 60% 订单够门槛；B「全场8.8折」每单让利 客单×12%。
 *   · 结算：跑满 7 天后汇总真实日账，以单店日均增量利润（实验利润已扣
 *     让利，再减开跑前账面基线）定胜负；差额 ≤5% 判难分高下。落败方案
 *     归档进历史（保留最近 12 次），结算只记一次。
 *   · 推广：选定方案全部门店推广 14 天，推广费 ¥15,000 真扣现金；客流
 *     系数由 abTrafficFactor(store, day) 给出（实验期 A 店 1.10 / B 店
 *     1.14，推广期全店按所选方案），集成组把它接进 sim 的客流计算。
 * 状态 GAME.state.abtest 懒种子 { seq, current, history, rollout, _day }，
 * 随全量克隆进存档；旧档无此域可读，abRestore() 补字段并对齐 _day。
 * 钱只走 GAME.mut.money.spend；界面文案只写店里世界的事。
 * 就绪旗 ABTEST_READY：函数声明会提升、var 初始化不会，守卫只认它。
 * 参数区位置：本文件头注释之后即 ABTEST_PARAMS，可调数值集中于此。
 */
var ABTEST_READY = false;

/* ================= 参数区（v2.20 定案值，函数内不散写） ================= */
var ABTEST_PARAMS = {
  plans: {
    A: { key: 'A', name: '满60减15', traffic: 1.10, threshold: 60, off: 15, capRate: 0.25, reachRate: 0.60 },
    B: { key: 'B', name: '全场8.8折', traffic: 1.14, discountRate: 0.12 },
  },
  experimentDays: 7,        // 实验期 7 天（含开跑日）
  startCost: 8000,          // 启动费 ¥8,000，真扣现金
  rolloutDays: 14,          // 全量推广 14 天（含推广首日）
  rolloutCost: 15000,       // 推广费 ¥15,000，真扣现金
  minStoresPerGroup: 2,     // A、B 每组至少 2 家，营业中门店不足 4 家不开跑
  historyCap: 12,           // 历史保留最近 12 次
  tieBand: 0.05,            // 单店日均增量利润差额 ≤5% 判难分高下
  profitRateMin: -0.20,     // 实账日利润率估算钳制下限（门店 profit/revenue）
  profitRateMax: 0.35,      // 实账日利润率估算钳制上限
  fallbackTicket: 33,       // 无实账日子估单量用的客单兜底（与 SIM.AVG_TICKET 同值）
};

/* ================= 工具 ================= */
function abDay() {
  try { if (typeof GAME !== 'undefined' && GAME && GAME.state && GAME.state.time) return GAME.state.time.day; } catch (e) {}
  try { if (typeof gDay === 'number') return gDay; } catch (e) {}
  return 214;
}
function abMoney(n) {
  try { if (typeof fmt === 'function') return fmt(n); } catch (e) {}
  return '¥' + Math.round(n || 0).toLocaleString();
}
function abR2(n) { return Math.round((+n || 0) * 100) / 100; }
function abFmtDate(day) {
  try { if (typeof fmtDate === 'function') return fmtDate(day); } catch (e) {}
  var dt = new Date(2026, 4, 4); dt.setDate(dt.getDate() + (day - 1)); // 第 1 天 = 2026-05-04（store.js 日历锚点）
  return dt.getFullYear() + '年' + (dt.getMonth() + 1) + '月' + dt.getDate() + '日';
}
function abEsc(s) {
  return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
function abCash() {
  try { if (GAME && GAME.sel && typeof GAME.sel.cash === 'function') return GAME.sel.cash() || 0; } catch (e) {}
  try { return (GAME.state.money && GAME.state.money.cash) || 0; } catch (e) {}
  return 0;
}
function abSpend(amount, why) {
  try {
    if (typeof GAME !== 'undefined' && GAME && GAME.mut && GAME.mut.money && typeof GAME.mut.money.spend === 'function') {
      return !!GAME.mut.money.spend(amount, why);
    }
  } catch (e) {}
  return false;
}
function abFeed(text) {
  try { if (typeof feedAdd === 'function') feedAdd('品牌营销中心', '营销实验', text, '经营'); } catch (e) {}
}
function abEmit(type) {
  try { if (typeof GAME !== 'undefined' && GAME && typeof GAME.emit === 'function') GAME.emit('abtest', { type: type }); } catch (e) {}
}
function abStoreList() {
  try {
    var list = (typeof GAME !== 'undefined' && GAME && GAME.state && GAME.state.stores) ? GAME.state.stores.list : null;
    return Array.isArray(list) ? list : [];
  } catch (e) { return []; }
}
function abStoreById(id) {
  var list = abStoreList();
  for (var i = 0; i < list.length; i++) if (list[i] && String(list[i].id) === String(id)) return list[i];
  return null;
}
function abEligibleStores() {
  return abStoreList().filter(function (s) {
    return s && s.id != null && (!s.status || s.status === '营业中');
  });
}
/* 确定性分组：先按城市归拢，城内按健康、营收从高到低排，再交替分 A、B，
 * 两组在城市与底子上尽量对等；同状态永远分出同一结果，不掷骰子。 */
function abGroupStores() {
  var sorted = abEligibleStores().slice().sort(function (a, b) {
    var ca = String(a.city || ''), cb = String(b.city || '');
    if (ca !== cb) return ca < cb ? -1 : 1;
    var dh = (+b.health || 0) - (+a.health || 0); if (dh) return dh;
    var dr = (+b.revenue || 0) - (+a.revenue || 0); if (dr) return dr;
    return String(a.id) < String(b.id) ? -1 : 1;
  });
  var groups = { A: [], B: [] };
  sorted.forEach(function (s, i) { groups[i % 2 === 0 ? 'A' : 'B'].push(s); });
  return groups;
}

/* ================= 状态：GAME.state.abtest 懒种子 ================= */
function abNormalizeCurrent(c) {
  if (!c || typeof c !== 'object') return null;
  if (!c.storeIds || typeof c.storeIds !== 'object') c.storeIds = { A: [], B: [] };
  if (!Array.isArray(c.storeIds.A)) c.storeIds.A = [];
  if (!Array.isArray(c.storeIds.B)) c.storeIds.B = [];
  if (!c.stores || typeof c.stores !== 'object') c.stores = { A: [], B: [] };
  if (!Array.isArray(c.stores.A)) c.stores.A = [];
  if (!Array.isArray(c.stores.B)) c.stores.B = [];
  if (!c.baseline || typeof c.baseline !== 'object') c.baseline = { day: c.startDay || 0, stores: {}, A: null, B: null };
  if (!c.baseline.stores || typeof c.baseline.stores !== 'object') c.baseline.stores = {};
  if (!Array.isArray(c.daily)) c.daily = [];
  if (!c.status) c.status = '进行中';
  if (c.result === undefined) c.result = null;
  return c;
}
function abState() {
  var st = null;
  try { st = (typeof GAME !== 'undefined' && GAME && GAME.state) ? GAME.state.abtest : null; } catch (e) { st = null; }
  if (!st || typeof st !== 'object') {
    st = { seq: 0, current: null, history: [], rollout: null, _day: abDay() };
    try { GAME.state.abtest = st; } catch (e) {}
  }
  if (typeof st.seq !== 'number') st.seq = 0;
  if (!Array.isArray(st.history)) st.history = [];
  if (st.rollout === undefined) st.rollout = null;
  if (typeof st._day !== 'number') st._day = abDay();
  st.current = abNormalizeCurrent(st.current);
  return st;
}
/* 存档恢复后调用（集成组在 save.js 恢复行接）：补齐字段、日推进基线对齐
 * 今天。旧档没有 abtest 域时 abState() 现场懒种子，不丢档、不崩。已结束
 * 日子的日账不在这里补记（恢复时门店与实账可能还没就位），下一次
 * abDayTick / 打开实验页时按 daily 缺口逐日补齐。 */
function abRestore() {
  var st = abState();
  st._day = abDay();
  return st;
}
function abRolloutActive(day) {
  var r = abState().rollout;
  if (!r || r.ended) return false;
  if (typeof day !== 'number') day = abDay();
  return day >= r.startDay && day <= r.endDay;
}

/* ================= 开跑 ================= */
function abStartPreview() {
  var st = abState();
  var groups = abGroupStores();
  var cash = abCash();
  var base = {
    cost: ABTEST_PARAMS.startCost, cash: cash, days: ABTEST_PARAMS.experimentDays,
    aCount: groups.A.length, bCount: groups.B.length,
    aNames: groups.A.map(function (s) { return s.name || String(s.id); }),
    bNames: groups.B.map(function (s) { return s.name || String(s.id); }),
  };
  var cur = st.current;
  if (cur && (cur.status === '进行中' || cur.status === '待结算')) {
    base.ok = false; base.reason = '上一轮对照还没跑完，先等它出结果再开新一轮。'; return base;
  }
  if (cur && cur.status === '已推广' && abRolloutActive()) {
    base.ok = false; base.reason = '选定的方案还在全部门店推广，等推广跑完再开新一轮对照。'; return base;
  }
  if (groups.A.length < ABTEST_PARAMS.minStoresPerGroup || groups.B.length < ABTEST_PARAMS.minStoresPerGroup) {
    base.ok = false;
    base.reason = '营业中的门店只有 ' + (groups.A.length + groups.B.length) + ' 家，两边各至少要 ' +
      ABTEST_PARAMS.minStoresPerGroup + ' 家才比得出结果，先把门店开起来。';
    return base;
  }
  if (cash < ABTEST_PARAMS.startCost) {
    base.ok = false;
    base.reason = '手头现金 ' + abMoney(cash) + '，还差 ' + abMoney(ABTEST_PARAMS.startCost - cash) +
      '，不够付开始试的 ' + abMoney(ABTEST_PARAMS.startCost) + '。';
    return base;
  }
  base.ok = true; base.reason = '';
  base.forfeitRollout = !!(cur && cur.status === '已结算');
  return base;
}
function abBaselineOf(groups, day) {
  var baseline = { day: day, stores: {}, A: null, B: null };
  ['A', 'B'].forEach(function (k) {
    var rev = 0, prof = 0;
    groups[k].forEach(function (s) {
      var snap = {
        id: s.id, name: s.name || String(s.id), city: s.city || '',
        revenue: abR2(s.revenue), profit: abR2(s.profit),
        health: (typeof s.health === 'number') ? s.health : null,
        rating: (typeof s.rating === 'number') ? s.rating : null,
      };
      baseline.stores[s.id] = snap;
      rev += snap.revenue; prof += snap.profit;
    });
    baseline[k] = { stores: groups[k].length, revenue: abR2(rev), profit: abR2(prof) };
  });
  return baseline;
}
function abStart() {
  var st = abState();
  var pre = abStartPreview();
  if (!pre.ok) return { ok: false, reason: pre.reason };
  var groups = abGroupStores();
  var day = abDay();
  if (!abSpend(ABTEST_PARAMS.startCost, '营销对照实验启动费（满60减15 对 全场8.8折）')) {
    return { ok: false, reason: '手头现金不够付这一轮的启动费 ' + abMoney(ABTEST_PARAMS.startCost) + '。' };
  }
  st.seq += 1;
  var current = {
    id: 'ab' + st.seq, seq: st.seq,
    startDay: day,
    endDay: day + ABTEST_PARAMS.experimentDays - 1,
    settleDay: day + ABTEST_PARAMS.experimentDays,
    status: '进行中',
    cost: ABTEST_PARAMS.startCost,
    storeIds: {
      A: groups.A.map(function (s) { return s.id; }),
      B: groups.B.map(function (s) { return s.id; }),
    },
    stores: {
      A: groups.A.map(function (s) { return { id: s.id, name: s.name || String(s.id), city: s.city || '' }; }),
      B: groups.B.map(function (s) { return { id: s.id, name: s.name || String(s.id), city: s.city || '' }; }),
    },
    baseline: abBaselineOf(groups, day),
    daily: [], result: null, rolloutPlan: null,
  };
  st.current = current;
  st._day = day;
  abFeed('两种优惠今天开始试：' + current.storeIds.A.length + ' 家店用满60减15，' +
    current.storeIds.B.length + ' 家店用全场8.8折，试7天看哪种更赚钱。');
  abEmit('start');
  return { ok: true, current: current, cost: ABTEST_PARAMS.startCost };
}

/* ================= 真实日账 ================= */
function abDayStat(day, storeId) {
  try {
    var cust = GAME.state.sim2 && GAME.state.sim2.cust;
    var ds = cust && cust.dayStats && cust.dayStats[day] && cust.dayStats[day][storeId];
    return (ds && typeof ds === 'object') ? ds : null;
  } catch (e) { return null; }
}
function abPlanDiscount(planKey, orders, revenue) {
  if (!(orders > 0) || !(revenue > 0)) return 0;
  var ticket = revenue / orders;
  if (planKey === 'A') {
    var p = ABTEST_PARAMS.plans.A;
    return abR2(orders * p.reachRate * Math.min(p.off, ticket * p.capRate));
  }
  return abR2(revenue * ABTEST_PARAMS.plans.B.discountRate);
}
function abGroupDay(current, planKey, day) {
  var ids = current.storeIds[planKey] || [];
  var orders = 0, revenue = 0, gross = 0, discount = 0, realStores = 0;
  ids.forEach(function (id) {
    var store = abStoreById(id);
    var base = current.baseline.stores[id] || {};
    var ds = abDayStat(day, id);
    var o, rev, g;
    if (ds && (typeof ds.paid === 'number' || typeof ds.revC === 'number')) {
      /* 门店当日实账：单量与营收都以实账为准；利润按这家店账面利润率估，
       * 利润率钳在 -20%～35%，免得一家店账面异常把整组带偏。 */
      realStores++;
      o = +ds.paid || 0;
      rev = abR2((+ds.revC || 0) / 100);
      var rateBase = (store && +store.revenue > 0) ? (+store.profit || 0) / (+store.revenue)
        : ((+base.revenue > 0) ? (+base.profit || 0) / (+base.revenue) : 0);
      var rate = Math.max(ABTEST_PARAMS.profitRateMin, Math.min(ABTEST_PARAMS.profitRateMax, rateBase));
      g = abR2(rev * rate);
    } else {
      /* 没有实账的日子：用门店当日账面营收 / 利润，单量按客单折算，
       * 这一天的来历会在日账里标明，不冒充实账。 */
      rev = abR2(store ? store.revenue : base.revenue);
      g = abR2(store ? store.profit : base.profit);
      var ticket = ABTEST_PARAMS.fallbackTicket;
      try { if (typeof SIM !== 'undefined' && SIM && +SIM.AVG_TICKET > 0) ticket = +SIM.AVG_TICKET; } catch (e) {}
      o = ticket > 0 ? Math.round(rev / ticket) : 0;
    }
    orders += o; revenue += rev; gross += g;
    discount += abPlanDiscount(planKey, o, rev);
  });
  revenue = abR2(revenue); gross = abR2(gross); discount = abR2(discount);
  return {
    orders: orders, revenue: revenue, grossProfit: gross, discount: discount,
    profit: abR2(gross - discount), stores: ids.length, realStores: realStores,
  };
}
function abRecordDay(current, day) {
  for (var i = 0; i < current.daily.length; i++) if (current.daily[i].day === day) return false;
  var a = abGroupDay(current, 'A', day);
  var b = abGroupDay(current, 'B', day);
  var real = a.realStores + b.realStores;
  var total = a.stores + b.stores;
  var source = real === 0 ? 'store-snapshot' : (real >= total ? 'dayStats' : 'mixed');
  current.daily.push({ day: day, A: a, B: b, source: source });
  current.daily.sort(function (x, y) { return x.day - y.day; });
  return true;
}
/* 日推进：订阅 GAME 'time'。只记已经结束的日子（day 之前），快进多日逐日
 * 补记，同一天重复调用不重复记账；跑满后转「待结算」；推广到期收尾。 */
function abDayTick(day) {
  var st = abState();
  if (typeof day !== 'number') day = abDay();
  var changed = false;
  var cur = st.current;
  if (cur && (cur.status === '进行中' || cur.status === '待结算')) {
    var lastEnded = Math.min(cur.endDay, day - 1);
    for (var d = cur.startDay; d <= lastEnded; d++) {
      if (abRecordDay(cur, d)) changed = true;
    }
    if (day >= cur.settleDay && cur.status === '进行中') {
      cur.status = '待结算';
      changed = true;
      abFeed('两种优惠试满7天了，账都记齐了，算一算就知道哪种更赚钱。');
    }
  }
  var r = st.rollout;
  if (r && !r.ended && day > r.endDay) {
    r.ended = true; r.endedDay = day;
    changed = true;
    abFeed('「' + ABTEST_PARAMS.plans[r.plan].name + '」在全部门店推广满 ' + ABTEST_PARAMS.rolloutDays + ' 天，今天收尾。');
    if (cur && cur.status === '已推广' && r.fromExperimentId === cur.id) st.current = null;
  }
  if (day > st._day) st._day = day;
  if (changed) abEmit('dayTick');
  return st;
}
function abTotals(current) {
  var t = {
    days: current.daily.length,
    A: { orders: 0, revenue: 0, grossProfit: 0, discount: 0, profit: 0, stores: current.storeIds.A.length },
    B: { orders: 0, revenue: 0, grossProfit: 0, discount: 0, profit: 0, stores: current.storeIds.B.length },
  };
  current.daily.forEach(function (row) {
    ['A', 'B'].forEach(function (k) {
      t[k].orders += row[k].orders || 0;
      t[k].revenue = abR2(t[k].revenue + (row[k].revenue || 0));
      t[k].grossProfit = abR2(t[k].grossProfit + (row[k].grossProfit || 0));
      t[k].discount = abR2(t[k].discount + (row[k].discount || 0));
      t[k].profit = abR2(t[k].profit + (row[k].profit || 0));
    });
  });
  return t;
}

/* ================= 结算 ================= */
function abSettle() {
  var st = abState();
  var cur = st.current;
  if (!cur) return { ok: false, reason: '还没有试过优惠，先开始试 7 天再说。' };
  if (cur.result && (cur.status === '已结算' || cur.status === '已推广')) {
    return { ok: true, already: true, result: cur.result };
  }
  var day = abDay();
  abDayTick(day); // 先把已结束的日子补齐，再看够不够天数
  cur = st.current;
  if (!cur || day < cur.settleDay) {
    var left = cur ? Math.max(0, cur.settleDay - day) : 0;
    return { ok: false, reason: '还没试完，先不下结论，免得看走眼。还剩 ' + left + ' 天。' };
  }
  var t = abTotals(cur);
  var days = Math.max(1, t.days);
  var result = {
    experimentId: cur.id, settledDay: day, days: t.days,
    startDay: cur.startDay, endDay: cur.endDay,
    baselineDay: cur.baseline.day,
    baselineNote: '开跑前各店账面',
  };
  ['A', 'B'].forEach(function (k) {
    var base = cur.baseline[k] || { stores: t[k].stores, revenue: 0, profit: 0 };
    var baseRev = abR2(base.revenue * days);
    var baseProf = abR2(base.profit * days);
    var perStoreDay = t[k].stores > 0 ? abR2(t[k].profit / (t[k].stores * days)) : 0;
    var basePerStoreDay = base.stores > 0 ? abR2(base.profit / base.stores) : 0;
    result[k] = {
      plan: k, name: ABTEST_PARAMS.plans[k].name, stores: t[k].stores,
      orders: t[k].orders, revenue: t[k].revenue, grossProfit: t[k].grossProfit,
      discount: t[k].discount, profit: t[k].profit,
      perStoreDayProfit: perStoreDay,
      baselineRevenue: baseRev, baselineProfit: baseProf,
      baselinePerStoreDayProfit: basePerStoreDay,
      revenueChange: abR2(t[k].revenue - baseRev),
      profitChange: abR2(t[k].profit - baseProf),
      incrementalPerStoreDay: abR2(perStoreDay - basePerStoreDay),
    };
  });
  var incA = result.A.incrementalPerStoreDay, incB = result.B.incrementalPerStoreDay;
  var denom = Math.max(Math.abs(incA), Math.abs(incB));
  var tie = denom === 0 || Math.abs(incA - incB) <= denom * ABTEST_PARAMS.tieBand;
  result.tie = tie;
  result.recommended = incB > incA ? 'B' : 'A';
  result.winner = tie ? null : result.recommended;
  var loserKey = result.recommended === 'A' ? 'B' : 'A';
  result.archivedLoser = {
    plan: loserKey, name: ABTEST_PARAMS.plans[loserKey].name,
    perStoreDayProfit: result[loserKey].perStoreDayProfit,
    incrementalPerStoreDay: result[loserKey].incrementalPerStoreDay,
    note: tie ? '两种优惠赚得差不多，这一家的牌子先收起来。' : '这一套没比过另一套，牌子先收起来，不再用了。',
  };
  cur.result = result;
  cur.status = '已结算';
  st.history.push({
    id: cur.id, startDay: cur.startDay, endDay: cur.endDay, settledDay: day,
    days: t.days, winner: result.winner, recommended: result.recommended, tie: tie,
    A: result.A, B: result.B, archivedLoser: result.archivedLoser, rolloutPlan: null,
  });
  while (st.history.length > ABTEST_PARAMS.historyCap) st.history.shift();
  abFeed(tie
    ? '两种优惠试完了，赚得差不多：满60减15让利 ' + abMoney(result.A.discount) + '，全场8.8折让利 ' + abMoney(result.B.discount) + '。'
    : '两种优惠试完了，「' + ABTEST_PARAMS.plans[result.winner].name + '」更赚钱，另一套的牌子收起来了。');
  abEmit('settle');
  return { ok: true, result: result };
}

/* ================= 推广 ================= */
function abRolloutPreview(plan) {
  var st = abState();
  var cash = abCash();
  var base = { plan: plan, cost: ABTEST_PARAMS.rolloutCost, days: ABTEST_PARAMS.rolloutDays, cash: cash };
  if (plan !== 'A' && plan !== 'B') { base.ok = false; base.reason = '先选一种优惠，再决定要不要全部门店都用。'; return base; }
  var cur = st.current;
  if (!cur || cur.status !== '已结算') {
    base.ok = false;
    base.reason = (cur && cur.status === '已推广')
      ? '已经选定一种优惠在全部门店用了，不能再换。'
      : '还没试出结果，先试完 7 天、算清哪种更赚钱再推广。';
    return base;
  }
  if (st.rollout && !st.rollout.ended && st.rollout.fromExperimentId === cur.id) {
    base.ok = false; base.reason = '这一轮已经推广过了，不能重复花钱。'; return base;
  }
  if (cash < ABTEST_PARAMS.rolloutCost) {
    base.ok = false;
    base.reason = '手头现金 ' + abMoney(cash) + '，还差 ' + abMoney(ABTEST_PARAMS.rolloutCost - cash) +
      '，不够付推广的 ' + abMoney(ABTEST_PARAMS.rolloutCost) + '。';
    return base;
  }
  base.ok = true; base.reason = '';
  return base;
}
function abRollout(plan) {
  var st = abState();
  var pre = abRolloutPreview(plan);
  if (!pre.ok) return { ok: false, reason: pre.reason };
  var cur = st.current;
  var day = abDay();
  var name = ABTEST_PARAMS.plans[plan].name;
  if (!abSpend(ABTEST_PARAMS.rolloutCost, '全部门店都用' + name + '（' + ABTEST_PARAMS.rolloutDays + ' 天）')) {
    var cash = abCash();
    return { ok: false, reason: '手头现金 ' + abMoney(cash) + '，还差 ' + abMoney(ABTEST_PARAMS.rolloutCost - cash) + '，不够付推广的钱。' };
  }
  st.rollout = {
    plan: plan, startDay: day, endDay: day + ABTEST_PARAMS.rolloutDays - 1,
    cost: ABTEST_PARAMS.rolloutCost, fromExperimentId: cur.id, ended: false, endedDay: null,
  };
  cur.status = '已推广';
  cur.rolloutPlan = plan;
  for (var i = st.history.length - 1; i >= 0; i--) {
    if (st.history[i].id === cur.id) { st.history[i].rolloutPlan = plan; break; }
  }
  /* 活动记录里留一条真的：还剩天数按推广首日写，之后以 abtest.rollout 为准 */
  try {
    if (typeof CAMPS !== 'undefined' && Array.isArray(CAMPS)) {
      CAMPS.unshift([
        name + ' · 全部门店 · 还剩' + ABTEST_PARAMS.rolloutDays + '天',
        '花了 ' + abMoney(ABTEST_PARAMS.rolloutCost) + ' · 管' + ABTEST_PARAMS.rolloutDays + '天',
        '全部门店都上' + name + '了', 0,
      ]);
    }
  } catch (e) {}
  /* 客流由 sim 直接乘 abTrafficFactor，不再同步旧开关，避免与旧 1.08 叠加。 */
  abFeed('全部门店都上' + name + '了，管' + ABTEST_PARAMS.rolloutDays + '天。');
  abEmit('rollout');
  return { ok: true, rollout: st.rollout, plan: plan };
}
/* 都不用：结算后收起这一轮，不花钱，历史里留着结果与收起的那一套 */
function abDismiss() {
  var st = abState();
  var cur = st.current;
  if (!cur || cur.status !== '已结算') {
    return { ok: false, reason: '这一轮还没算出结果，不能就这样收起来。' };
  }
  for (var i = st.history.length - 1; i >= 0; i--) {
    if (st.history[i].id === cur.id) { st.history[i].rolloutPlan = 'none'; break; }
  }
  st.current = null;
  abFeed('两种优惠都先不用了，这一轮的结果收进账本。');
  abEmit('dismiss');
  return { ok: true };
}

/* ================= 客流系数（集成组接 sim） ================= */
function abTrafficFactor(store, day) {
  var st = abState();
  if (typeof day !== 'number') day = abDay();
  var id = (store && typeof store === 'object') ? store.id : store;
  var cur = st.current;
  if (cur && day >= cur.startDay && day <= cur.endDay && id != null) {
    if (cur.storeIds.A.some(function (x) { return String(x) === String(id); })) return ABTEST_PARAMS.plans.A.traffic;
    if (cur.storeIds.B.some(function (x) { return String(x) === String(id); })) return ABTEST_PARAMS.plans.B.traffic;
  }
  var r = st.rollout;
  if (r && day >= r.startDay && day <= r.endDay) return ABTEST_PARAMS.plans[r.plan].traffic;
  return 1;
}

/* ================= 界面：品牌营销中心「营销实验（A/B）」页 =================
 * 文案定稿（界面组）：只写店里世界的事，数字全部来自真实日账与开跑前
 * 账面；花钱的按钮先预检、再确认金额与后果。选择器稳定：
 * #abStartBtn / #abSettleBtn / #abRolloutA / #abRolloutB / #abDismissBtn /
 * #abMsg。集成组把 hq.js 的 abtest 分支改为
 *   el.innerHTML = abCenterHTML(); abBindCenter(el, rerender);
 * 或直接 abRenderCenter(el, rerender)。 */
function abPlanLabel(k) { return k === 'A' ? 'A组 · 满60减15' : 'B组 · 全场8.8折'; }
function abStoreNames(cur, k) {
  return (cur.stores[k] || []).map(function (s) { return abEsc(s.name); }).join('、');
}
function abSignedMoney(n) { return (n > 0 ? '+' : (n < 0 ? '−' : '')) + abMoney(Math.abs(n)); }
function abTotalsTable(cur) {
  var t = abTotals(cur);
  function row(label, a, b) {
    return '<tr><td>' + label + '</td><td style="text-align:right">' + a + '</td><td style="text-align:right">' + b + '</td></tr>';
  }
  var days = Math.max(1, t.days);
  function perStoreDay(k) {
    return t[k].stores > 0 ? abMoney(t[k].profit / (t[k].stores * days)) : '—';
  }
  return '<table style="width:100%;font-size:12.5px;border-collapse:collapse;margin-top:8px">' +
    '<tr><th style="text-align:left"></th><th style="text-align:right">' + abPlanLabel('A') + '（' + t.A.stores + ' 家店）</th>' +
    '<th style="text-align:right">' + abPlanLabel('B') + '（' + t.B.stores + ' 家店）</th></tr>' +
    row('卖了多少单', t.A.orders.toLocaleString() + ' 单', t.B.orders.toLocaleString() + ' 单') +
    row('卖了多少钱', abMoney(t.A.revenue), abMoney(t.B.revenue)) +
    row('优惠让出去的钱', abMoney(t.A.discount), abMoney(t.B.discount)) +
    row('最后赚的钱', '<b>' + abMoney(t.A.profit) + '</b>', '<b>' + abMoney(t.B.profit) + '</b>') +
    (t.days > 0 ? row('平均每家店每天赚', perStoreDay('A'), perStoreDay('B')) : '') +
    '</table>';
}
function abCenterHTML() {
  abDayTick(abDay());
  var st = abState();
  var cur = st.current;
  var head = '<h4>两种优惠，试试哪种更赚钱</h4>';
  var msg = '<div id="abMsg" style="font-size:12.5px;color:#7BC98F;font-weight:800;margin-top:10px"></div>';
  if (!cur) {
    var pre = abStartPreview();
    var last = st.history.length ? st.history[st.history.length - 1] : null;
    var lastTxt = '';
    if (last) {
      lastTxt = '<div style="font-size:12.5px;color:var(--mut);margin-top:10px">上一轮（' + abFmtDate(last.startDay) + ' 开跑）：' +
        (last.tie ? '两种优惠赚得差不多' : '「' + ABTEST_PARAMS.plans[last.winner].name + '」更赚钱') +
        (last.rolloutPlan === 'A' || last.rolloutPlan === 'B'
          ? '，后来全部门店都用了「' + ABTEST_PARAMS.plans[last.rolloutPlan].name + '」。'
          : '，最后两种都没用。') + '</div>';
    }
    return head +
      '<div style="font-size:13px;line-height:1.8;margin-top:6px">拿两组店各试一种优惠，试7天，看哪种多赚。A组：满60减15。B组：全场8.8折。启动要花¥8,000，主要是印海报、改收银牌价和培训店员。</div>' +
      '<div style="font-size:12.5px;color:var(--mut);line-height:1.8;margin-top:6px">' +
      '这次会这样分：A组 ' + pre.aCount + ' 家店（' + abEsc(pre.aNames.join('、')) + '）；B组 ' + pre.bCount + ' 家店（' + abEsc(pre.bNames.join('、')) + '）。' +
      '手头现金 ' + abMoney(pre.cash) + '。</div>' +
      (pre.ok ? '' : '<div style="font-size:12.5px;color:#FF9D9D;font-weight:800;margin-top:6px">' + abEsc(pre.reason) + '</div>') +
      '<div style="margin-top:12px"><button class="actBtn" id="abStartBtn">开始试7天，花¥8,000</button></div>' +
      lastTxt + msg;
  }
  if (cur.status === '进行中') {
    var dayNo = Math.min(ABTEST_PARAMS.experimentDays, Math.max(1, abDay() - cur.startDay + 1));
    var left = Math.max(0, cur.settleDay - abDay());
    var recorded = cur.daily.length;
    return head +
      '<div style="font-size:13px;font-weight:800;margin-top:6px">正在试 · 第' + dayNo + '天，还剩' + left + '天</div>' +
      '<div style="font-size:12.5px;color:var(--mut);line-height:1.8;margin-top:4px">' +
      abFmtDate(cur.startDay) + ' 开跑，试到 ' + abFmtDate(cur.endDay) + '。A组 ' + cur.storeIds.A.length + ' 家店：' + abStoreNames(cur, 'A') +
      '；B组 ' + cur.storeIds.B.length + ' 家店：' + abStoreNames(cur, 'B') + '。已经记下 ' + recorded + ' 天的账。</div>' +
      (recorded > 0 ? abTotalsTable(cur) : '<div style="font-size:12.5px;color:var(--mut);margin-top:8px">第一天的账还没记完，明天就能看到两边卖了多少。</div>') +
      '<div style="font-size:12.5px;color:#F5C86B;font-weight:800;margin-top:10px">还没试完，先不下结论，免得看走眼</div>' + msg;
  }
  if (cur.status === '待结算') {
    return head +
      '<div style="font-size:13px;line-height:1.8;margin-top:6px">7天试完了，' + cur.daily.length + ' 天的账都记齐了。算一算，就知道哪种优惠多赚。</div>' +
      abTotalsTable(cur) +
      '<div style="margin-top:12px"><button class="actBtn" id="abSettleBtn">算一算哪种更赚钱</button></div>' + msg;
  }
  if (cur.status === '已结算' && cur.result) {
    var r = cur.result;
    var title = r.tie ? '两种优惠赚得差不多' : (ABTEST_PARAMS.plans[r.winner].name + '更赚钱');
    function vsBase(k) {
      var x = r[k];
      return abPlanLabel(k) + '这 ' + r.days + ' 天卖了 ' + x.orders.toLocaleString() + ' 单、' + abMoney(x.revenue) +
        '，优惠让出去 ' + abMoney(x.discount) + '，最后赚 ' + abMoney(x.profit) +
        '；跟开跑前各店账面比，营收' + (x.revenueChange >= 0 ? '多了 ' : '少了 ') + abMoney(Math.abs(x.revenueChange)) +
        '，利润' + (x.profitChange >= 0 ? '多了 ' : '少了 ') + abMoney(Math.abs(x.profitChange)) + '。';
    }
    function rollBtn(k) {
      var hot = r.recommended === k;
      return '<button class="actBtn' + (hot ? '' : ' blue') + '" id="abRollout' + k + '"' +
        (hot ? ' style="outline:2px solid #F5C86B;outline-offset:2px"' : '') + '>全部门店都用' +
        (k === 'A' ? '满60减15' : '8.8折') + (hot ? '（更赚钱）' : '') + '</button>';
    }
    return head +
      '<div style="font-size:15px;font-weight:900;margin-top:6px">' + title + '</div>' +
      '<div style="font-size:12.5px;line-height:1.9;margin-top:6px">' + vsBase('A') + '<br>' + vsBase('B') + '</div>' +
      abTotalsTable(cur) +
      '<div style="font-size:12.5px;color:var(--mut);margin-top:8px">「' + abEsc(r.archivedLoser.name) + '」的牌子先收起来了，' +
      '这一轮的账留在账本里，以后想翻还能翻。选一种全部门店都用，花¥15,000，管14天，14天后自动停；也可以都不用。</div>' +
      '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:12px">' + rollBtn('A') + rollBtn('B') +
      '<button class="actBtn blue" id="abDismissBtn">都不用，就这样</button></div>' + msg;
  }
  if (cur.status === '已推广' && st.rollout) {
    var ro = st.rollout;
    var remain = Math.max(0, ro.endDay - abDay() + 1);
    return head +
      '<div style="font-size:13px;line-height:1.8;margin-top:6px">全部门店都上' + ABTEST_PARAMS.plans[ro.plan].name + '了，管14天，' +
      '从 ' + abFmtDate(ro.startDay) + ' 到 ' + abFmtDate(ro.endDay) + '，还剩' + remain + '天，14天后自动停。</div>' +
      (cur.result ? abTotalsTable(cur) : '') + msg;
  }
  return head + '<div style="font-size:12.5px;color:var(--mut);margin-top:6px">这一轮先放一放，过几天再来看。</div>' + msg;
}
function abBindCenter(el, rerender) {
  if (!el || typeof el.querySelector !== 'function') return;
  function say(text, bad) {
    var m = el.querySelector('#abMsg');
    if (m) { if (m.style) m.style.color = bad ? '#FF9D9D' : '#7BC98F'; m.textContent = text; }
  }
  function refresh(text, bad) {
    if (typeof rerender === 'function') rerender();
    else abRenderCenter(el, rerender);
    if (text) say(text, bad);
  }
  function confirmDo(text) {
    try {
      if (typeof window !== 'undefined' && window && typeof window.confirm === 'function') return !!window.confirm(text);
    } catch (e) {}
    return true;
  }
  var startBtn = el.querySelector('#abStartBtn');
  if (startBtn) startBtn.addEventListener('click', function () {
    var pre = abStartPreview();
    if (!pre.ok) { say(pre.reason, true); return; }
    if (!confirmDo('开始试7天，花¥8,000？\nA组 ' + pre.aCount + ' 家店用满60减15，B组 ' + pre.bCount +
      ' 家店用全场8.8折。¥8,000 现在就从现金里扣，主要是印海报、改收银牌价和培训店员。试满7天再算哪种更赚钱。')) return;
    var r = abStart();
    if (r.ok) refresh('开始试了：A组满60减15，B组全场8.8折，7天后算账。');
    else say(r.reason || '没能开始试。', true);
  });
  var settleBtn = el.querySelector('#abSettleBtn');
  if (settleBtn) settleBtn.addEventListener('click', function () {
    var r = abSettle();
    if (r.ok) refresh(r.result.tie ? '算完了：两种优惠赚得差不多。'
      : '算完了：「' + ABTEST_PARAMS.plans[r.result.winner].name + '」更赚钱。');
    else say(r.reason || '还不能算。', true);
  });
  ['A', 'B'].forEach(function (k) {
    var btn = el.querySelector('#abRollout' + k);
    if (!btn) return;
    btn.addEventListener('click', function () {
      var name = ABTEST_PARAMS.plans[k].name;
      var pre = abRolloutPreview(k);
      if (!pre.ok) { say(pre.reason, true); return; }
      if (!confirmDo('全部门店都用' + name + '，花¥15,000，管14天？\n¥15,000 现在就从现金里扣，14天后自动停，不用再管。')) return;
      var r = abRollout(k);
      if (r.ok) refresh('全部门店都上' + name + '了，管14天。');
      else say(r.reason || '没能推广。', true);
    });
  });
  var dismissBtn = el.querySelector('#abDismissBtn');
  if (dismissBtn) dismissBtn.addEventListener('click', function () {
    if (!confirmDo('两种优惠都不用，就这样？\n这一轮的结果会收进账本，不花钱。以后想试，随时能再开始试7天。')) return;
    var r = abDismiss();
    if (r.ok) refresh('好，两种都不用，这一轮收起来了。');
    else say(r.reason || '没能收起来。', true);
  });
}
function abRenderCenter(el, rerender) {
  if (!el) return;
  el.innerHTML = abCenterHTML();
  abBindCenter(el, rerender);
}

/* ================= 注册 GAME.sel / GAME.mut ================= */
function abInstall() {
  try {
    if (typeof GAME === 'undefined' || !GAME) return false;
    if (GAME.sel && !GAME.sel.abtestState) GAME.sel.abtestState = abState;
    if (GAME.mut && !GAME.mut.abtest) {
      GAME.mut.abtest = {
        start: abStart, settle: abSettle, rollout: abRollout, dismiss: abDismiss,
        dayTick: abDayTick, trafficFactor: abTrafficFactor, state: abState,
        preview: abStartPreview, rolloutPreview: abRolloutPreview, restore: abRestore,
      };
    }
    return true;
  } catch (e) { return false; }
}
abInstall();
try {
  if (typeof GAME !== 'undefined' && GAME && typeof GAME.on === 'function') {
    GAME.on('time', function (p) { try { abDayTick(p && typeof p.day === 'number' ? p.day : abDay()); } catch (e) {} });
  }
} catch (e) {}

ABTEST_READY = true; // 本文件全部执行完，常量与函数都已就位
