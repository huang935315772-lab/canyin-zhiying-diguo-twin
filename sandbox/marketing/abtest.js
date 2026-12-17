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
  var ok = false;
  try {
    if (typeof GAME !== 'undefined' && GAME && GAME.mut && GAME.mut.money && typeof GAME.mut.money.spend === 'function') {
      ok = !!GAME.mut.money.spend(amount, why);
    }
  } catch (e) {}
  /* v3.12 大事门挂账：守卫放行后真付成才确认、付不成回滚，不占额度 */
  try { if (typeof abMktGateSettle === 'function') abMktGateSettle(ok); } catch (e) {}
  return ok;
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
  /* v2.40 品牌营销状态挂在 abtest 域下（st.brand），随本域一起恢复；
   * 旧档没有 brand 时不凭空造，abBrandRestore 只对齐已有状态的日基线。 */
  try { if (typeof abBrandRestore === 'function') abBrandRestore(); } catch (e) {}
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
function abStart(opts) {
  var st = abState();
  var pre = abStartPreview();
  if (!pre.ok) return { ok: false, reason: pre.reason };
  var groups = abGroupStores();
  var day = abDay();
  var _g0 = (typeof abMktSpendGuard === 'function') ? abMktSpendGuard(opts, ABTEST_PARAMS.startCost, 'dinein', '办这一轮优惠对照') : null;
  if (_g0) return _g0;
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
  /* v2.40 品牌营销日推进同挂这一条日界（活动记账/分成/代言风险），
   * 没做过品牌活动时 abBrandDayTick 直接返回、零变化。 */
  try { if (typeof abBrandDayTick === 'function') abBrandDayTick(day); } catch (e) {}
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
  if (st.history.length > ABTEST_PARAMS.historyCap) st.history.splice(0, st.history.length - ABTEST_PARAMS.historyCap); /* v2.81 超长一次截断 */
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
function abRollout(plan, opts) {
  var st = abState();
  var pre = abRolloutPreview(plan);
  if (!pre.ok) return { ok: false, reason: pre.reason };
  var cur = st.current;
  var day = abDay();
  var name = ABTEST_PARAMS.plans[plan].name;
  var _g1 = (typeof abMktSpendGuard === 'function') ? abMktSpendGuard(opts, ABTEST_PARAMS.rolloutCost, 'dinein', '把优惠推广到全部门店') : null;
  if (_g1) return _g1;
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
  var f = 1;
  if (cur && day >= cur.startDay && day <= cur.endDay && id != null) {
    if (cur.storeIds.A.some(function (x) { return String(x) === String(id); })) f = ABTEST_PARAMS.plans.A.traffic;
    else if (cur.storeIds.B.some(function (x) { return String(x) === String(id); })) f = ABTEST_PARAMS.plans.B.traffic;
  }
  if (f === 1) {
    var r = st.rollout;
    if (r && day >= r.startDay && day <= r.endDay) f = ABTEST_PARAMS.plans[r.plan].traffic;
  }
  /* v2.40 品牌营销（促销/联名/代言/发布会/媒体投放）的来客增减同乘
   * 这一处，sim 客流只认 abTrafficFactor 一条路，不另开系数、不叠两遍；
   * 没做活动时 abBrandTrafficFactor 恒为 1，数字与 v2.39 一致。 */
  try {
    if (typeof abBrandTrafficFactor === 'function') {
      var bf = abBrandTrafficFactor(store, day);
      if (bf > 0 && isFinite(bf)) f *= bf;
    }
  } catch (e) {}
  return f;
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
function abExperimentHTML() {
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
function abBindExperiment(el, rerender) {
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
    var r = abStart(_abMktConfirmKey === 'abStart' ? { founderConfirmed: true } : {});
    _abMktConfirmKey = (r && r.needFounderConfirm) ? 'abStart' : '';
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
      var r = abRollout(k, _abMktConfirmKey === 'abRollout' + k ? { founderConfirmed: true } : {});
      _abMktConfirmKey = (r && r.needFounderConfirm) ? 'abRollout' + k : '';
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


/* ================= v2.40 品牌营销与公关（marketing/abtest.js 后半） =================
 * 五件事，账全是真的，钱只走 GAME.mut.money.spend/earn，效果只走两条
 * 既有路：来客增减乘进 abTrafficFactor（sim 客流唯一入口），口碑走
 * GAME.mut.customers.addImpulse；活动期间的营收是门店自己卖出来的，
 * 这里只记账对账、绝不再进一次现金（联名分成与解约追回除外，那是
 * 真要付出去 / 真能拿回来的钱）：
 *   · 促销活动：选玩法、排开始日与天数、定预算档，预算一次付清（含
 *     海报物料与让利预留，卖多卖少不再另扣），期间来客变多，逐日记
 *     门店实账，收尾对账（花了多少、期间卖了多少、比排期前账面多/少）。
 *   · 品牌联名：选合作方付合作费，联名套餐逐单记账分成——每单
 *     卖了多少、该分多少、付没付都查得到；每 7 天出一张对账单
 *     核对单数、联名销售额与分成应付/已付/欠账。现金不够先记欠账，
 *     欠多了对方会提前收摊。双方客人互相串门，来客与口碑都受益。
 *   · 明星代言：签约费一次付清、写明期限与出事条款；曝光带来客与
 *     口碑，但代言人可能出事——出事走危机公关成案（crisisBrandScandal），
 *     牌子先蒙尘（来客变少），可解约追回剩余费用八成，也可力挺等风波过去。
 *   · 新品发布会：接菜品上市（试卖待裁决的菜发布会当天正式上架，
 *     刚上架的菜趁热办），媒体到场看场面与平时和媒体的关系，首周
 *     来客与口碑受益，首周销量按菜品逐日销量真记。
 *   · 媒体宣传：选渠道投放，渠道各有受众；同一渠道连着投会疲劳、
 *     效果打折。食安等风波期间：推广不停会招来更多议论（危机侧
 *     heat 放大），可一键暂停推广止损，也可花钱请媒体把整改说清楚
 *     灭火（crisisMarketingDampen）；风波平息后可趁势宣传转机。
 * 状态挂已持久化的 abtest 域下 GAME.state.abtest.brand，随存档整体
 * 克隆/恢复（save.js 恢复 abtest 时经 abRestore 对齐）；旧档没有
 * brand 时不凭空造——没做过活动时 abBrandPeek 只给空视图、客流恒 1、
 * 日推进直接返回，开局数字与 v2.39 一致。日推进挂 abDayTick 同一条
 * 日界；界面接在品牌营销中心「营销实验（A/B）」页下方（abCenterHTML
 * = 对照实验 + 本节），文案只写店里世界的事。
 * v2.77 改名：本节顶层名一律 abBrand* / AB_BRAND_PARAMS / data-ab-brand-act，
 * 与 brands/brands.js 多品牌那套 brand* 同页拼版互不覆盖（此前同名整组
 * 冲突、「集团的品牌」入口点开即抛错）。状态键 GAME.state.abtest.brand
 * 与 GAME.mut.brand / GAME.sel.brandMkt 公开名不变，旧档照常读。
 */
var AB_BRAND_PARAMS = {
  factorCap: 1.35,          // 品牌活动叠加来客上限（内部计量，不进界面）
  factorFloor: 0.90,        // 代言人出事等负面来客下限
  historyCap: 24,           // 每类活动保留最近 24 条
  logCap: 60,
  promoKinds: {
    secondHalf: { key: 'secondHalf', name: '第二份半价', traffic: 0.12, perStoreDay: 520, seg: 'student', segDelta: 1,
      desc: '招牌菜第二份半价，学生和结伴来的客人最吃这一套' },
    setMeal: { key: 'setMeal', name: '套餐立减', traffic: 0.09, perStoreDay: 420, seg: 'office', segDelta: 1,
      desc: '双人套餐立减一截，上班族午市晚市都愿意凑' },
    memberDay: { key: 'memberDay', name: '会员日', traffic: 0.07, perStoreDay: 340, seg: 'family', segDelta: 2,
      desc: '每周会员日积分翻倍，老客回来得勤，口碑也跟着涨' },
  },
  promoDays: [3, 7, 14],
  promoStartOffsets: [0, 1, 3],
  budgetTiers: { lean: { key: 'lean', name: '省着办', costMult: 0.7, trafficMult: 0.8 },
    normal: { key: 'normal', name: '正常办', costMult: 1, trafficMult: 1 },
    big: { key: 'big', name: '大办', costMult: 1.6, trafficMult: 1.25 } },
  promoRepeatFatigue: 0.9,  // 同玩法 14 天内再办，效果打九折
  promoRepeatWindow: 14,
  collabPartners: {
    shancha: { key: 'shancha', name: '山茶手作', trade: '茶饮', fee: 30000, traffic: 0.08, attachRate: 0.10, shareRate: 0.30, seg: 'student', segDelta: 2,
      desc: '联名套餐配一杯山茶，年轻客人愿意为这一杯多跑一趟' },
    maixiang: { key: 'maixiang', name: '麦香工坊', trade: '烘焙', fee: 22000, traffic: 0.06, attachRate: 0.08, shareRate: 0.25, seg: 'family', segDelta: 2,
      desc: '餐后配一块现烤点心，带孩子的家庭最买账' },
    bianli: { key: 'bianli', name: '城市便利站', trade: '便利店', fee: 45000, traffic: 0.10, attachRate: 0.12, shareRate: 0.35, seg: 'office', segDelta: 1,
      desc: '便利站里摆联名便当券，上班族顺手就把午饭定了' },
    xinghe: { key: 'xinghe', name: '星河商场', trade: '商场', fee: 60000, traffic: 0.11, attachRate: 0.09, shareRate: 0.20, seg: 'tourist', segDelta: 2,
      desc: '商场中庭做联名快闪，逛街的和来玩的都引进来' },
  },
  collabDays: [14, 30],
  collabMaxActive: 2,
  collabOwedLimit: 20000,   // 分成欠账超过这个数，对方提前收摊
  collabSettleCycleDays: 7, // 分成逐单记账，每 7 天出一张对账单核对
  collabLedgerCap: 3000,    // 逐单明细保留上限（够一轮联名逐笔查）
  collabRealPriceTol: 0.02, // 真单价认账容差：结账流水单数/金额与门店实账差在 2% 内才认
  endorsers: {
    blogger: { key: 'blogger', name: '阿哲探店', role: '本地美食博主', fee30: 60000, traffic: 0.07, seg: 'student', segDelta: 2, riskDaily: 0.004,
      riskLabel: '粉丝多、嘴也快，偶尔跟人吵起来上热搜', desc: '探店视频一条接一条，年轻人跟着他找吃的' },
    actor: { key: 'actor', name: '沈亦舟', role: '影视演员', fee30: 240000, traffic: 0.11, seg: 'family', segDelta: 2, riskDaily: 0.0025,
      riskLabel: '名气大，私生活盯的人也多', desc: '海报往店里一挂，路过的人都多看两眼' },
    athlete: { key: 'athlete', name: '陈嘉乐', role: '游泳运动员', fee30: 120000, traffic: 0.05, seg: 'office', segDelta: 2, riskDaily: 0.0012,
      riskLabel: '平时低调，很少有负面消息', desc: '形象干净，家里人吃饭提起他都点头' },
  },
  endorserDays: [30, 90],
  scandalTraffic: 0.94,     // 代言人出事未了结时来客打折（内部计量）
  scandalPausedTraffic: 0.98, // 已暂停推广时牌子蒙尘轻一些
  terminateRefundRate: 0.8, // 出事解约追回剩余费用八成
  launchTiers: {
    tasting: { key: 'tasting', name: '店内试吃会', cost: 8000, traffic: 0.04, mediaBase: 2, segDelta: 1,
      desc: '请老客和周边邻居先尝，口碑慢慢传开' },
    media: { key: 'media', name: '媒体发布会', cost: 30000, traffic: 0.08, mediaBase: 6, segDelta: 2,
      desc: '请本地媒体和探店博主到场，当天就出稿出视频' },
    grand: { key: 'grand', name: '大场发布会', cost: 80000, traffic: 0.13, mediaBase: 14, segDelta: 3,
      desc: '包场办发布会，厨师现场做、媒体排排坐，声势拉满' },
  },
  launchBoostDays: 7,       // 首周
  launchDishWindow: 21,     // 上架 21 天内的菜还能趁热办发布会
  launchCancelKeepRate: 0.3, // 取消发布会，场地定金三成不退
  mediaChannels: {
    shortVideo: { key: 'shortVideo', name: '短视频信息流', perDay: 4500, traffic: 0.07, seg: 'student', segDelta: 1,
      desc: '刷手机的人刷着刷着就饿了，年轻人来得最多' },
    localLife: { key: 'localLife', name: '本地生活号', perDay: 3000, traffic: 0.05, seg: 'family', segDelta: 2, relation: 2,
      desc: '本地生活号推一推，带家人吃饭的人看得见，和媒体的关系也近一分' },
    outdoor: { key: 'outdoor', name: '户外大屏', perDay: 6000, traffic: 0.06, seg: 'tourist', segDelta: 1,
      desc: '商圈大屏轮播，来玩的人抬头就看见招牌' },
    radio: { key: 'radio', name: '电台时段', perDay: 2500, traffic: 0.04, seg: 'office', segDelta: 1, relation: 1,
      desc: '上下班路上听一耳朵，上班族记性最牢' },
  },
  mediaDays: [7, 14],
  mediaFatigueWindow: 21,   // 同渠道 21 天内再投效果打折
  mediaFatigueMult: 0.85,
  mediaFatigueFloor: 0.6,
  dampenTiers: {
    brief: { key: 'brief', name: '请媒体把整改说清楚', cost: 20000 },
    full: { key: 'full', name: '开说明会请媒体进后厨看', cost: 50000 },
  },
  recoveryCost: 30000,      // 风波平息后趁势宣传转机
  recoveryTraffic: 0.06,
  recoveryDays: 7,
  crisisBonusHalveLevel: 3, // 风波已传开还大张旗鼓推广，效果先打对折
};

/* —— 小工具（种子随机与 crisis 同风格：日 + 事件 id 定种子，快进一致） —— */
function _abBrandHash(s) { s = String(s == null ? '' : s); var h = 0; for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return Math.abs(h); }
function _abBrandRng(seed) { var a = seed >>> 0; return function () { a |= 0; a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function abBrandSeedRand(day, eventId) { return _abBrandRng(_abBrandHash(day + '|' + eventId))(); }
function abBrandEarn(amount, why) {
  try {
    if (typeof GAME !== 'undefined' && GAME && GAME.mut && GAME.mut.money && typeof GAME.mut.money.earn === 'function') {
      return !!GAME.mut.money.earn(amount, why);
    }
  } catch (e) {}
  return false;
}
function abBrandFeed(text) {
  try { if (typeof feedAdd === 'function') feedAdd('品牌营销中心', '品牌活动', text, '经营'); } catch (e) {}
}
function abBrandEmit(type) {
  try { if (typeof GAME !== 'undefined' && GAME && typeof GAME.emit === 'function') GAME.emit('brandMkt', { type: type }); } catch (e) {}
}
function abBrandLog(st, day, text) {
  st.log.unshift({ day: day, text: text });
  if (st.log.length > AB_BRAND_PARAMS.logCap) st.log.length = AB_BRAND_PARAMS.logCap;
}
function abBrandImpulse(seg, delta) {
  if (!seg || !delta) return 0;
  var n = 0;
  try {
    if (typeof GAME === 'undefined' || !GAME || !GAME.mut || !GAME.mut.customers ||
        typeof GAME.mut.customers.addImpulse !== 'function') return 0;
    abEligibleStores().forEach(function (s) {
      try { n += GAME.mut.customers.addImpulse(s.id, seg, delta, null, 'brand') || 0; } catch (e) {}
    });
  } catch (e) {}
  return n;
}
function abBrandBaseline() {
  var stores = abEligibleStores();
  var rev = 0;
  stores.forEach(function (s) { rev += +s.revenue || 0; });
  return { stores: stores.length, dailyRevenue: abR2(rev) };
}

/* —— 状态：挂 abtest 域下 brand 子域；peek 不建、state 才建 —— */
function _abBrandEmpty(day) {
  return { seq: 0, promos: [], collabs: [], endorsers: [], launches: [], media: [],
    pausedAll: false, pausedDay: -1, log: [], _day: day };
}
function _abBrandNormalize(b, day) {
  if (!b || typeof b !== 'object') return null;
  if (typeof b.seq !== 'number') b.seq = 0;
  ['promos', 'collabs', 'endorsers', 'launches', 'media', 'log'].forEach(function (k) {
    if (!Array.isArray(b[k])) b[k] = [];
  });
  if (typeof b.pausedAll !== 'boolean') b.pausedAll = false;
  if (typeof b.pausedDay !== 'number') b.pausedDay = -1;
  if (typeof b._day !== 'number') b._day = day;
  /* v2.41 联名逐单字段：旧档联名没有明细/对账单，补空接着记，不改旧账 */
  b.collabs.forEach(function (item) { if (item) _abBrandCollabHeal(item); });
  /* v3.12 预算排期/活动立项子域：有才清洗，没有不凭空造（开局零变化） */
  if (b.plan && typeof _abMktNormalizePlan === 'function') { try { _abMktNormalizePlan(b); } catch (e) {} }
  /* v3.18 虚拟IP联名子域：有才清洗，没有不凭空造（开局零变化） */
  if (b.ipCollabs && typeof _abIpNormalize === 'function') { try { _abIpNormalize(b); } catch (e) {} }
  return b;
}
function abBrandPeek() {
  var day = abDay();
  try {
    var st = (typeof GAME !== 'undefined' && GAME && GAME.state) ? GAME.state.abtest : null;
    if (st && st.brand) return _abBrandNormalize(st.brand, day);
  } catch (e) {}
  return _abBrandEmpty(day); // 空视图：不写状态，开局零变化
}
function abBrandState() {
  var st = abState();
  if (!st.brand || typeof st.brand !== 'object') st.brand = _abBrandEmpty(abDay());
  return _abBrandNormalize(st.brand, abDay());
}
function abBrandHasState() {
  try {
    var st = (typeof GAME !== 'undefined' && GAME && GAME.state) ? GAME.state.abtest : null;
    return !!(st && st.brand);
  } catch (e) { return false; }
}
/* 存档恢复（经 abRestore 调用）：只对齐已有 brand 的日基线，
 * 不补扣读档前已结算日子的分成、不重放代言风险。 */
function abBrandRestore() {
  if (!abBrandHasState()) return null;
  var b = abBrandState();
  b._day = abDay();
  return b;
}
function _abBrandTrim(list) { if (list.length > AB_BRAND_PARAMS.historyCap) list.splice(0, list.length - AB_BRAND_PARAMS.historyCap); /* v2.81 超长一次截断 */ }
function _abBrandActive(list, day) {
  return list.filter(function (x) { return x && x.status === '进行中' && day >= x.startDay && day <= x.endDay; });
}
function _abBrandFind(list, id) {
  for (var i = 0; i < list.length; i++) if (list[i] && String(list[i].id) === String(id)) return list[i];
  return null;
}

/* —— 风波读口：只读 crisis 域现况（不依赖 crisis.js 是否已拼入） —— */
function abBrandActiveCrises() {
  try {
    var c = (typeof GAME !== 'undefined' && GAME && GAME.state) ? GAME.state.crisis : null;
    if (!c || !Array.isArray(c.active)) return [];
    return c.active.filter(function (x) { return x && x.state === '进行中'; });
  } catch (e) { return []; }
}
function abBrandCrisisLevel() {
  var lv = 0;
  abBrandActiveCrises().forEach(function (c) { if ((c.level || 0) > lv) lv = c.level; });
  return lv;
}
function abBrandMediaRelation() {
  try {
    if (typeof crisisMediaRelation === 'function') return crisisMediaRelation();
    var c = GAME.state.crisis;
    if (c && c.media && typeof c.media.relation === 'number') return c.media.relation;
  } catch (e) {}
  return 50;
}

/* —— 来客增减：乘进 abTrafficFactor 的唯一品牌口 —— */
function abBrandTrafficFactor(store, day) {
  if (typeof day !== 'number') day = abDay();
  /* v3.22 社群团购核销客同乘这一处来客入口，与推广/联名共用
   * 总封顶；品牌那摊没动过、只开了团时也照常算，没开团恒 0。 */
  var gbBonus = 0;
  try { if (typeof groupbuyTrafficBonus === 'function') gbBonus = Math.max(0, +groupbuyTrafficBonus(day) || 0); } catch (e) {}
  /* v3.23 临期特价菜招客同乘这一处来客入口，共用总封顶；没上特价恒 0。 */
  try { if (typeof expiryOpsTrafficBonus === 'function') gbBonus += Math.max(0, +expiryOpsTrafficBonus(store ? store.id : null, day) || 0); } catch (e) {}
  /* v3.30 营销活动账：同一批客人只认一场，账上活动只补差额
   * （可为负，扣回团购/临期多算的那截），共用总封顶一处。 */
  try { if (typeof mktLedgerTrafficBonus === 'function') gbBonus += +mktLedgerTrafficBonus(store, day) || 0; } catch (e) {}
  /* v3.32 定向主攻：只让在办活动招客更准一小截，与活动账差额
   * 相加共用总封顶一处收口，不另乘；没选主攻恒 0。 */
  try { if (typeof mktFunnelFocusBonus === 'function') gbBonus += Math.max(0, +mktFunnelFocusBonus(store, day) || 0); } catch (e) {}
  if (!abBrandHasState()) return Math.max(AB_BRAND_PARAMS.factorFloor, Math.min(AB_BRAND_PARAMS.factorCap, 1 + gbBonus));
  var b = abBrandPeek();
  var bonus = gbBonus;
  if (!b.pausedAll) {
    _abBrandActive(b.promos, day).forEach(function (x) { bonus += x.traffic || 0; });
    _abBrandActive(b.collabs, day).forEach(function (x) { bonus += x.traffic || 0; });
    _abBrandActive(b.media, day).forEach(function (x) { bonus += x.traffic || 0; });
    _abBrandActive(b.launches, day).forEach(function (x) { if (x.held) bonus += x.traffic || 0; });
    _abBrandActive(b.endorsers, day).forEach(function (x) { if (!(x.scandal && !x.scandalResolved)) bonus += x.traffic || 0; });
    /* v3.12 立项活动同乘这一处来客入口，封顶仍是 factorCap，不另开系数。
     * v3.13：外卖曝光渠道增量八成走平台曝光那一处
     * （abMktDeliveryFactor），两成是顺路到店的客人进堂食，
     * 同一批客人只算一遍、总量不放大。 */
    if (b.plan && Array.isArray(b.plan.campaigns)) {
      _abBrandActive(b.plan.campaigns, day).forEach(function (x) {
        bonus += (x.traffic || 0) * (x.mktChannel === 'delivery' ? 0.2 : 1);
      });
    }
    /* v3.18 虚拟IP限定活动同乘这一处来客入口，总封顶不变；
     * 暗号日多招一截，翻车后剩下的日子招客打对折。 */
    if (Array.isArray(b.ipCollabs)) {
      _abBrandActive(b.ipCollabs, day).forEach(function (x) {
        var t = Math.max(0, +x.traffic || 0);
        if (x.flop) t *= 0.5;
        if (day === x.codeDay && !x.flop) t += Math.max(0, +x.codeTraffic || 0);
        /* v3.21 热度同乘这一处：周边送得快带进来的新客，
         * 封顶 2 个百分点，与总封顶共用一本账，不另开入口。 */
        if (typeof abIpHeatBonus === 'function') t += abIpHeatBonus(x, day);
        bonus += t;
      });
    }
    /* 风波已传开还大张旗鼓：客人看着别扭，推广效果先打对折，
     * 议论放大那一截在 crisis 侧 heat 里算（crisisHeatDailyDelta）。 */
    if (bonus > 0 && abBrandCrisisLevel() >= AB_BRAND_PARAMS.crisisBonusHalveLevel) bonus *= 0.5;
  }
  var f = 1 + bonus;
  var scandal = b.endorsers.some(function (x) {
    return x && x.status === '进行中' && x.scandal && !x.scandalResolved;
  });
  if (scandal) f *= b.pausedAll ? AB_BRAND_PARAMS.scandalPausedTraffic : AB_BRAND_PARAMS.scandalTraffic;
  return Math.max(AB_BRAND_PARAMS.factorFloor, Math.min(AB_BRAND_PARAMS.factorCap, f));
}
/* 眼下有没有正在跑的推广（crisis 侧算议论放大时读同一口径） */
function abBrandCampaignRunning(day) {
  if (!abBrandHasState()) return false;
  var b = abBrandPeek();
  if (b.pausedAll) return false;
  if (typeof day !== 'number') day = abDay();
  return _abBrandActive(b.promos, day).length + _abBrandActive(b.collabs, day).length +
    _abBrandActive(b.media, day).length +
    (Array.isArray(b.ipCollabs) ? _abBrandActive(b.ipCollabs, day).length : 0) +
    (b.plan && Array.isArray(b.plan.campaigns) ? _abBrandActive(b.plan.campaigns, day).length : 0) +
    _abBrandActive(b.endorsers, day).filter(function (x) { return !(x.scandal && !x.scandalResolved); }).length > 0;
}

/* —— 逐日实账：优先门店当日实账 dayStats，没有退账面并标明来历 —— */
function abBrandDayActuals(day) {
  var stores = abEligibleStores();
  var orders = 0, revenue = 0, real = 0;
  stores.forEach(function (s) {
    var ds = abDayStat(day, s.id);
    if (ds && (typeof ds.paid === 'number' || typeof ds.revC === 'number')) {
      real++; orders += +ds.paid || 0; revenue += (+ds.revC || 0) / 100;
    } else {
      revenue += +s.revenue || 0;
      orders += Math.round((+s.revenue || 0) / ABTEST_PARAMS.fallbackTicket);
    }
  });
  return { day: day, orders: orders, revenue: abR2(revenue),
    source: real === 0 ? 'store-snapshot' : (real >= stores.length ? 'dayStats' : 'mixed') };
}
/* 逐店实账（联名逐单分成用）：每家店当日真实单量与营收（分），
 * 没有实账的店退账面并标明来历，不冒充实账。 */
function abBrandDayStoreActuals(day) {
  return abEligibleStores().map(function (s) {
    var ds = abDayStat(day, s.id);
    if (ds && (typeof ds.paid === 'number' || typeof ds.revC === 'number')) {
      return { storeId: s.id, storeName: s.name || String(s.id),
        orders: Math.max(0, Math.floor(+ds.paid || 0)),
        revenueC: Math.max(0, Math.round(+ds.revC || 0)), source: '实账' };
    }
    var rev = Math.max(0, +s.revenue || 0);
    return { storeId: s.id, storeName: s.name || String(s.id),
      orders: Math.round(rev / ABTEST_PARAMS.fallbackTicket),
      revenueC: Math.round(rev * 100), source: '账面' };
  });
}
function _abBrandRecordActual(item, day) {
  if (!item || day < item.startDay || day > item.endDay) return false;
  if (!Array.isArray(item.daily)) item.daily = [];
  for (var i = 0; i < item.daily.length; i++) if (item.daily[i].day === day) return false;
  var a = abBrandDayActuals(day);
  item.daily.push(a);
  item.daily.sort(function (x, y) { return x.day - y.day; });
  return a;
}
function _abBrandTotals(item) {
  var orders = 0, revenue = 0;
  (item.daily || []).forEach(function (d) { orders += d.orders || 0; revenue += d.revenue || 0; });
  return { days: (item.daily || []).length, orders: orders, revenue: abR2(revenue) };
}
function _abBrandSummary(item) {
  var t = _abBrandTotals(item);
  var base = item.baseline ? abR2(item.baseline.dailyRevenue * Math.max(1, t.days)) : 0;
  return { days: t.days, orders: t.orders, revenue: t.revenue, cost: item.cost || 0,
    baselineRevenue: base, revenueChange: abR2(t.revenue - base) };
}

/* ================= 促销活动：排期 / 预算 / 真账对账 ================= */
function abBrandPromoPreview(kind, opts) {
  opts = opts || {};
  var k = AB_BRAND_PARAMS.promoKinds[kind];
  var day = abDay();
  var days = AB_BRAND_PARAMS.promoDays.indexOf(+opts.days) >= 0 ? +opts.days : 7;
  var offset = AB_BRAND_PARAMS.promoStartOffsets.indexOf(+opts.startOffset) >= 0 ? +opts.startOffset : 0;
  var tier = AB_BRAND_PARAMS.budgetTiers[opts.tier] || AB_BRAND_PARAMS.budgetTiers.normal;
  var base = { kind: kind, days: days, startOffset: offset, tier: tier.key,
    startDay: day + offset, endDay: day + offset + days - 1, cash: abCash() };
  if (!k) { base.ok = false; base.reason = '先选一种促销玩法，再定排期和预算。'; return base; }
  var stores = abEligibleStores().length;
  if (!stores) { base.ok = false; base.reason = '还没有营业中的门店，促销没地方办。'; return base; }
  var b = abBrandPeek();
  var overlap = b.promos.some(function (x) {
    return x && x.kind === kind && x.status !== '已取消' &&
      base.startDay <= x.endDay && base.endDay >= x.startDay;
  });
  if (overlap) { base.ok = false; base.reason = '「' + k.name + '」已经排上了，同一玩法别叠着办，客人会看腻。'; return base; }
  var fatigue = b.promos.some(function (x) {
    return x && x.kind === kind && x.status === '已结束' &&
      base.startDay - x.endDay <= AB_BRAND_PARAMS.promoRepeatWindow;
  }) ? AB_BRAND_PARAMS.promoRepeatFatigue : 1;
  base.cost = Math.round(k.perStoreDay * stores * days * tier.costMult);
  base.traffic = abR2(k.traffic * tier.trafficMult * fatigue * 100) / 100;
  base.fatigue = fatigue;
  base.stores = stores;
  if (base.cash < base.cost) {
    base.ok = false;
    base.reason = '手头现金 ' + abMoney(base.cash) + '，还差 ' + abMoney(base.cost - base.cash) +
      '，不够办这一场「' + k.name + '」的预算 ' + abMoney(base.cost) + '。';
    return base;
  }
  base.ok = true; base.reason = '';
  return base;
}
function abBrandBookPromo(kind, opts) {
  var pre = abBrandPromoPreview(kind, opts);
  if (!pre.ok) return { ok: false, reason: pre.reason };
  var k = AB_BRAND_PARAMS.promoKinds[kind];
  var _gp = abMktSpendGuard(opts, pre.cost, 'dinein', '办「' + k.name + '」促销');
  if (_gp) return _gp;
  if (!abSpend(pre.cost, '促销活动「' + k.name + '」预算（' + pre.days + ' 天，含海报物料与让利预留）')) {
    return { ok: false, reason: '手头现金不够付这一场的预算 ' + abMoney(pre.cost) + '。' };
  }
  var b = abBrandState();
  b.seq++;
  var item = { id: 'bp' + b.seq, kind: kind, name: k.name, tier: pre.tier,
    startDay: pre.startDay, endDay: pre.endDay, days: pre.days, cost: pre.cost,
    traffic: pre.traffic, status: '进行中', baseline: abBrandBaseline(), daily: [], summary: null };
  b.promos.push(item); _abBrandTrim(b.promos);
  abBrandLog(b, abDay(), '排上「' + k.name + '」：' + abFmtDate(item.startDay) + ' 开始，办 ' + item.days +
    ' 天，预算 ' + abMoney(item.cost) + ' 已付清。');
  abBrandFeed('「' + k.name + '」排上了，' + abFmtDate(item.startDay) + ' 开始办 ' + item.days + ' 天。');
  abBrandEmit('promo');
  return { ok: true, promo: item, cost: pre.cost };
}
function abBrandCancelPromo(id) {
  var b = abBrandState();
  var item = _abBrandFind(b.promos, id);
  if (!item || item.status !== '进行中') return { ok: false, reason: '这一场促销已经不在排期里了。' };
  if (abDay() >= item.startDay) return { ok: false, reason: '这一场已经开办了，预算都花出去了，停不下来。' };
  /* 还没开办就取消：预算退回八成，海报物料的定金两成不退。
   * 退款真到账才改状态，到不了账整笔不动。 */
  var refund = Math.round(item.cost * 0.8);
  if (refund > 0 && !abBrandEarn(refund, '取消促销「' + item.name + '」退回预算（定金两成不退）')) {
    return { ok: false, reason: '退款没到账，这一场先不取消。' };
  }
  item.status = '已取消';
  item.refund = refund;
  abBrandLog(b, abDay(), '取消了「' + item.name + '」，预算退回 ' + abMoney(refund) + '。');
  abBrandEmit('promoCancel');
  return { ok: true, promo: item, refund: refund };
}

/* ================= 品牌联名：合作方 / 分成 / 互带客流 ================= */
function abBrandCollabPreview(partnerKey, opts) {
  opts = opts || {};
  var p = AB_BRAND_PARAMS.collabPartners[partnerKey];
  var day = abDay();
  var days = AB_BRAND_PARAMS.collabDays.indexOf(+opts.days) >= 0 ? +opts.days : 14;
  var base = { partner: partnerKey, days: days, startDay: day, endDay: day + days - 1, cash: abCash() };
  if (!p) { base.ok = false; base.reason = '先选一家合作方，再谈联名。'; return base; }
  var b = abBrandPeek();
  var active = _abBrandActive(b.collabs, day);
  if (active.some(function (x) { return x.partner === partnerKey; })) {
    base.ok = false; base.reason = '正和「' + p.name + '」联名着呢，等这一轮结束再续。'; return base;
  }
  if (active.length >= AB_BRAND_PARAMS.collabMaxActive) {
    base.ok = false; base.reason = '同时联名的已经有 ' + active.length + ' 家了，再多店里忙不过来、客人也记不住。'; return base;
  }
  if (!abEligibleStores().length) { base.ok = false; base.reason = '还没有营业中的门店，联名没地方卖。'; return base; }
  base.cost = p.fee; base.traffic = p.traffic;
  base.shareRate = p.shareRate; base.attachRate = p.attachRate;
  base.settleCycleDays = AB_BRAND_PARAMS.collabSettleCycleDays;
  if (base.cash < base.cost) {
    base.ok = false;
    base.reason = '手头现金 ' + abMoney(base.cash) + '，还差 ' + abMoney(base.cost - base.cash) +
      '，不够付和「' + p.name + '」联名的合作费 ' + abMoney(base.cost) + '。';
    return base;
  }
  base.ok = true; base.reason = '';
  return base;
}
function abBrandSignCollab(partnerKey, opts) {
  var pre = abBrandCollabPreview(partnerKey, opts);
  if (!pre.ok) return { ok: false, reason: pre.reason };
  var p = AB_BRAND_PARAMS.collabPartners[partnerKey];
  var _gc = abMktSpendGuard(opts, pre.cost, 'brand', '和「' + p.name + '」联名');
  if (_gc) return _gc;
  if (!abSpend(pre.cost, '与「' + p.name + '」联名合作费（' + pre.days + ' 天，联名套餐逐单按约分成、每7天对账）')) {
    return { ok: false, reason: '手头现金不够付联名合作费 ' + abMoney(pre.cost) + '。' };
  }
  var b = abBrandState();
  b.seq++;
  var item = { id: 'bc' + b.seq, partner: partnerKey, name: p.name, trade: p.trade,
    startDay: pre.startDay, endDay: pre.endDay, days: pre.days, cost: pre.cost,
    traffic: p.traffic, attachRate: p.attachRate, shareRate: p.shareRate,
    sharePaid: 0, shareOwed: 0, shareDue: 0, status: '进行中', baseline: abBrandBaseline(), daily: [], summary: null,
    orderLedger: [], statements: [], orderSeq: 0, lastOrderDay: null,
    shareRoundingC: 0, settleDayCount: 0, ledgerTrimmedOrders: 0, ledgerTrimmedShareC: 0, ledgerTrimmedPaidShareC: 0,
    settleCycleDays: AB_BRAND_PARAMS.collabSettleCycleDays, cycleStartDay: pre.startDay };
  b.collabs.push(item); _abBrandTrim(b.collabs);
  abBrandImpulse(p.seg, p.segDelta);
  abBrandLog(b, abDay(), '和「' + p.name + '」联名 ' + item.days + ' 天，合作费 ' + abMoney(item.cost) +
    ' 已付，联名套餐逐单按 ' + Math.round(p.shareRate * 100) + '% 分成，每 ' +
    AB_BRAND_PARAMS.collabSettleCycleDays + ' 天对一回账。');
  abBrandFeed('和「' + p.name + '」的联名今天开始，双方的客人互相串门。');
  abBrandEmit('collab');
  return { ok: true, collab: item, cost: pre.cost };
}
/* ================= v2.41 联名分成逐单实账 =================
 * 不再按营收估一个打包数：每家店当日真实单量里，联名套餐占的
 * 那几单逐单记下来——哪天、哪家店、这单联名部分卖了多少、
 * 该分给对方多少、付了没有。每 7 天出一张对账单，把这一期的
 * 单数、联名销售额、分成应付/已付/欠账核对清楚；联名结束再
 * 出最后一张。现金照旧逐日付（付的是当天逐单分成的合计，
 * 欠着的优先补），逐笔都能在明细里查到。 */
function _abBrandCollabHeal(item) {
  if (!item || typeof item !== 'object') return item;
  if (!Array.isArray(item.orderLedger)) item.orderLedger = [];
  if (!Array.isArray(item.statements)) item.statements = [];
  if (typeof item.settleCycleDays !== 'number') item.settleCycleDays = AB_BRAND_PARAMS.collabSettleCycleDays;
  if (typeof item.cycleStartDay !== 'number') item.cycleStartDay = item.startDay;
  if (typeof item.orderSeq !== 'number') item.orderSeq = item.orderLedger.length;
  if (typeof item.shareDue !== 'number') item.shareDue = (item.sharePaid || 0) + (item.shareOwed || 0);
  if (item.lastOrderDay === undefined) item.lastOrderDay = null;
  /* v2.42 对账字段：旧档没有就从 0 记起，不回头改旧账 */
  if (typeof item.shareRoundingC !== 'number') item.shareRoundingC = 0;
  if (typeof item.settleDayCount !== 'number') item.settleDayCount = 0;
  if (typeof item.ledgerTrimmedOrders !== 'number') item.ledgerTrimmedOrders = 0;
  if (typeof item.ledgerTrimmedShareC !== 'number') item.ledgerTrimmedShareC = 0;
  if (typeof item.ledgerTrimmedPaidShareC !== 'number') item.ledgerTrimmedPaidShareC = 0;
  return item;
}
function _abBrandCollabMarkPaid(item, day) {
  (item.orderLedger || []).forEach(function (e) {
    if (e && e.paidDay == null) e.paidDay = day;
  });
}
/* v2.42 联名逐单真单价：每单真实成交价在结账流水里（cust.pay，逐客结账
 * 时记下的那一单金额）。只读那份流水、绝不改它；按店按日归拢后缓存，
 * 同一天两轮联名共用一次扫描。流水不在场（旧档/没拼入）返回空表，
 * 调用方退回均价口径并在明细里标明，不冒充真单价。 */
var _abBrandPayCache = { key: '', byStore: null };
function _abBrandDayPayOrders(day) {
  var buf = null;
  try {
    if (typeof SIM2 !== 'undefined' && SIM2 && Array.isArray(SIM2.tierB)) buf = SIM2.tierB;
  } catch (e) {}
  if (!buf) return {};
  var key = day + '|' + buf.length + '|' + (buf.length && buf[buf.length - 1] ? (buf[buf.length - 1].seq || 0) : 0);
  if (_abBrandPayCache.key === key && _abBrandPayCache.byStore) return _abBrandPayCache.byStore;
  var byStore = {};
  for (var i = 0; i < buf.length; i++) {
    var ev = buf[i];
    if (!ev || ev.kind !== 'cust.pay' || ev.day !== day || ev.storeId == null) continue;
    var amt = ev.payload && typeof ev.payload.amountC === 'number' ? Math.round(ev.payload.amountC) : 0;
    if (!(amt > 0)) continue;
    var k = String(ev.storeId);
    if (!byStore[k]) byStore[k] = [];
    byStore[k].push({
      amountC: amt,
      seq: (typeof ev.seq === 'number' && ev.seq > 0) ? ev.seq : null,
      seg: (ev.payload && ev.payload.seg) || null,
      channel: (ev.payload && ev.payload.channel) || null,
    });
  }
  _abBrandPayCache = { key: key, byStore: byStore };
  return byStore;
}
/* 从一天的真实订单里均匀挑出联名那几单：按结账先后等距取，不挑贵的、
 * 不挑便宜的，挑中哪单就按哪单的真实成交价分成。 */
function _abBrandCollabPickOrders(list, target) {
  var n = list.length;
  if (!(target > 0) || !n) return [];
  if (target >= n) return list.slice();
  var out = [];
  for (var i = 0; i < n && out.length < target; i++) {
    if (Math.floor((i + 1) * target / n) > Math.floor(i * target / n)) out.push(list[i]);
  }
  return out;
}
function _abBrandCollabSettleDay(item, day) {
  _abBrandCollabHeal(item);
  if (typeof day !== 'number') day = abDay() - 1;
  if (item.lastOrderDay != null && day <= item.lastOrderDay) return 0; /* 同一天不重复记单 */
  item.lastOrderDay = day;
  item.settleDayCount = (item.settleDayCount || 0) + 1;
  var dueC = 0;
  var payByStore = _abBrandDayPayOrders(day);
  abBrandDayStoreActuals(day).forEach(function (sa) {
    if (!(sa.orders > 0) || !(sa.revenueC > 0)) return;
    var collabOrders = Math.max(1, Math.round(sa.orders * item.attachRate));
    /* 真单价认账：结账流水的单数与金额都对得上门店实账，才按每单
     * 真实成交价算；对不上（流水丢了/还没记全）退均价并标明。 */
    var real = payByStore[String(sa.storeId)] || null;
    var realOk = false;
    if (sa.source === '实账' && real && real.length) {
      var sumC = 0;
      real.forEach(function (o) { sumC += o.amountC; });
      var tolN = Math.max(2, sa.orders * AB_BRAND_PARAMS.collabRealPriceTol);
      var tolC = Math.max(100, sa.revenueC * AB_BRAND_PARAMS.collabRealPriceTol);
      realOk = Math.abs(real.length - sa.orders) <= tolN && Math.abs(sumC - sa.revenueC) <= tolC;
    }
    if (realOk) {
      /* 防重复扣：同一笔结账只能被一轮联名认领。另一轮联名当天已认领的
       * 单子先剔掉，再从剩下的真实订单里均匀挑；池子不够就少记，不重认。 */
      var claimed = {};
      try {
        (abBrandPeek().collabs || []).forEach(function (other) {
          if (!other || other === item) return;
          (other.orderLedger || []).forEach(function (e) {
            if (e && e.day === day && e.priceKind === '真单价' && e.paySeq != null) claimed[e.paySeq] = true;
          });
        });
      } catch (e) {}
      var pool = real.filter(function (o) { return o.seq == null || !claimed[o.seq]; });
      _abBrandCollabPickOrders(pool, Math.min(collabOrders, pool.length)).forEach(function (o) {
        var shareC = Math.round(o.amountC * item.shareRate);
        dueC += shareC;
        item.orderLedger.push({
          id: item.id + '-' + (++item.orderSeq), day: day,
          storeId: sa.storeId, storeName: sa.storeName,
          amountC: o.amountC, shareC: shareC, source: '实账', priceKind: '真单价',
          paySeq: o.seq, seg: o.seg, channel: o.channel, paidDay: null,
        });
      });
      return;
    }
    /* 均价兜底：联名销售额按占比估、逐单均分，明细标「均价」不冒充 */
    var collabSalesC = Math.round(sa.revenueC * item.attachRate);
    if (collabSalesC <= 0) return;
    var baseC = Math.floor(collabSalesC / collabOrders);
    var remC = collabSalesC - baseC * collabOrders;
    for (var i = 0; i < collabOrders; i++) {
      var amountC = baseC + (i < remC ? 1 : 0);
      var shareC = Math.round(amountC * item.shareRate);
      dueC += shareC;
      item.orderLedger.push({
        id: item.id + '-' + (++item.orderSeq), day: day,
        storeId: sa.storeId, storeName: sa.storeName,
        amountC: amountC, shareC: shareC, source: sa.source, priceKind: '均价', paidDay: null,
      });
    }
  });
  /* 明细超上限裁旧单时，把裁掉的单数与分成记在账上，对账仍对得齐 */
  while (item.orderLedger.length > AB_BRAND_PARAMS.collabLedgerCap) {
    var dropped = item.orderLedger.shift();
    item.ledgerTrimmedOrders = (item.ledgerTrimmedOrders || 0) + 1;
    item.ledgerTrimmedShareC = (item.ledgerTrimmedShareC || 0) + (dropped.shareC || 0);
    if (dropped.paidDay != null) {
      item.ledgerTrimmedPaidShareC = (item.ledgerTrimmedPaidShareC || 0) + (dropped.shareC || 0);
    }
  }
  var due = Math.round(dueC / 100);
  item.shareRoundingC = (item.shareRoundingC || 0) + (due * 100 - dueC); /* 分→元取整差，记账可查 */
  item.shareDue = (item.shareDue || 0) + due;
  var owed = (item.shareOwed || 0) + due;
  if (owed > 0 && abSpend(owed, '联名分成付给「' + item.name + '」（逐单分成，联名套餐销售额的 ' +
      Math.round(item.shareRate * 100) + '%）')) {
    item.sharePaid = (item.sharePaid || 0) + owed;
    item.shareOwed = 0;
    _abBrandCollabMarkPaid(item, day + 1);
  } else {
    item.shareOwed = owed;
  }
  return due;
}
function _abBrandCollabTotals(item, fromDay, toDay) {
  var orders = 0, salesC = 0, shareC = 0, paidShareC = 0, realOrders = 0;
  var realPriceOrders = 0, avgPriceOrders = 0;
  (item.orderLedger || []).forEach(function (e) {
    if (!e || e.day < fromDay || e.day > toDay) return;
    orders++;
    salesC += e.amountC || 0;
    shareC += e.shareC || 0;
    if (e.paidDay != null) paidShareC += e.shareC || 0;
    if (e.source === '实账') realOrders++;
    if (e.priceKind === '真单价') realPriceOrders++; else avgPriceOrders++;
  });
  return {
    orders: orders, realOrders: realOrders,
    realPriceOrders: realPriceOrders, avgPriceOrders: avgPriceOrders,
    collabSales: abR2(salesC / 100),
    shareDue: abR2(shareC / 100),
    sharePaid: abR2(paidShareC / 100),
    shareOwed: abR2((shareC - paidShareC) / 100),
  };
}
/* 联名对账核对（防重复扣/漏记）：现金账、逐单明细、每单分成公式、
 * 真单价单不重复认领同一笔结账，四处都对得上才算账清。只读。 */
function abBrandCollabReconcile(collabId) {
  var b = abBrandPeek();
  var item = collabId ? _abBrandFind(b.collabs, collabId)
    : b.collabs.filter(function (x) { return x && x.status === '进行中'; })[0] ||
      b.collabs[b.collabs.length - 1];
  if (!item) return { ok: false, reason: '还没有联名，没有账可对。' };
  _abBrandCollabHeal(item);
  var ledgerShareC = 0, paidShareC = 0, formulaBad = 0, dupPaySeq = 0;
  var seenSeq = {};
  (item.orderLedger || []).forEach(function (e) {
    if (!e) return;
    ledgerShareC += e.shareC || 0;
    if (e.paidDay != null) paidShareC += e.shareC || 0;
    if (e.shareC !== Math.round((e.amountC || 0) * item.shareRate)) formulaBad++;
    if (e.priceKind === '真单价' && e.paySeq != null) {
      if (seenSeq[e.paySeq]) dupPaySeq++;
      seenSeq[e.paySeq] = true;
    }
  });
  var totals = _abBrandCollabTotals(item, item.startDay, item.endDay);
  var checks = {
    /* 现金账：已付 + 欠账 = 应付（元，精确） */
    cashIdentity: (item.sharePaid || 0) + (item.shareOwed || 0) === (item.shareDue || 0),
    /* 明细账：逐单分成 + 裁掉的旧单 + 分元取整差 = 应付（分，精确） */
    ledgerIdentity: ledgerShareC + (item.ledgerTrimmedShareC || 0) + (item.shareRoundingC || 0)
      === (item.shareDue || 0) * 100,
    /* 每单分成 = 这单成交价 × 约定比例（逐单取整到分） */
    perOrderFormula: formulaBad === 0,
    /* 同一笔结账不被两单联名重复认领 */
    noDuplicatePaySeq: dupPaySeq === 0,
  };
  /* 跨轮核对：本轮认领的结账不与另一轮联名重叠 */
  var crossDup = 0;
  try {
    (b.collabs || []).forEach(function (other) {
      if (!other || other === item) return;
      (other.orderLedger || []).forEach(function (e) {
        if (e && e.priceKind === '真单价' && e.paySeq != null && seenSeq[e.paySeq]) crossDup++;
      });
    });
  } catch (e) {}
  checks.noCrossDuplicatePaySeq = crossDup === 0;
  var ok = checks.cashIdentity && checks.ledgerIdentity && checks.perOrderFormula && checks.noDuplicatePaySeq && checks.noCrossDuplicatePaySeq;
  return {
    ok: ok, collabId: item.id, name: item.name, checks: checks,
    orders: totals.orders, realPriceOrders: totals.realPriceOrders, avgPriceOrders: totals.avgPriceOrders,
    trimmedOrders: item.ledgerTrimmedOrders || 0,
    shareDueYuan: item.shareDue || 0, sharePaidYuan: item.sharePaid || 0, shareOwedYuan: item.shareOwed || 0,
    ledgerShareYuan: abR2(ledgerShareC / 100),
    note: ok
      ? '账对得上：逐单分成加起来就是应付的数，已付与欠账也分得清，没有一单重复算。'
      : '账有对不上的地方，先别付下一笔，把逐单明细核一遍。',
  };
}
/* 出对账单：把一个结算期核对清楚。到期自动出，联名结束出最后一张。 */
function _abBrandCollabCloseCycle(item, throughDay, final) {
  _abBrandCollabHeal(item);
  var made = [];
  var guard = 0;
  while (guard++ < 12) {
    var from = item.cycleStartDay;
    var to = from + item.settleCycleDays - 1;
    if (!final && throughDay < to) break;
    if (final) to = Math.max(from, Math.min(to, item.endDay, throughDay));
    if (from > item.endDay) break;
    if (final && from > throughDay && item.statements.length) break;
    var t = _abBrandCollabTotals(item, from, to);
    var stmt = {
      seq: item.statements.length + 1, fromDay: from, toDay: to,
      orders: t.orders, realOrders: t.realOrders, collabSales: t.collabSales,
      realPriceOrders: t.realPriceOrders, avgPriceOrders: t.avgPriceOrders,
      shareRate: item.shareRate, shareDue: t.shareDue,
      sharePaid: t.sharePaid, shareOwed: t.shareOwed,
      issuedDay: Math.max(throughDay, to), final: !!final,
    };
    item.statements.push(stmt);
    made.push(stmt);
    item.cycleStartDay = to + 1;
    if (final) break;
  }
  return made;
}
function abBrandCollabStatement(collabId) {
  var b = abBrandPeek();
  var item = collabId ? _abBrandFind(b.collabs, collabId)
    : b.collabs.filter(function (x) { return x && x.status === '进行中'; })[0] ||
      b.collabs[b.collabs.length - 1];
  if (!item) return { ok: false, reason: '还没有联名，没有对账单可看。' };
  _abBrandCollabHeal(item);
  var totals = _abBrandCollabTotals(item, item.startDay, item.endDay);
  var curFrom = item.cycleStartDay;
  var curTo = curFrom + item.settleCycleDays - 1;
  return {
    ok: true, collabId: item.id, name: item.name, status: item.status,
    shareRate: item.shareRate, attachRate: item.attachRate,
    settleCycleDays: item.settleCycleDays,
    startDay: item.startDay, endDay: item.endDay,
    statements: item.statements.slice(),
    currentCycle: Object.assign({ fromDay: curFrom, toDay: curTo, nextStatementDay: curTo + 1 },
      _abBrandCollabTotals(item, curFrom, curTo)),
    totals: totals,
    reconcile: abBrandCollabReconcile(item.id),
    sharePaidCash: item.sharePaid || 0, shareOwedCash: item.shareOwed || 0,
    recentOrders: item.orderLedger.slice(-20).reverse(),
  };
}

/* ================= 明星代言：签约 / 曝光 / 出事联动危机 ================= */
function abBrandEndorserPreview(key, opts) {
  opts = opts || {};
  var e = AB_BRAND_PARAMS.endorsers[key];
  var day = abDay();
  var days = AB_BRAND_PARAMS.endorserDays.indexOf(+opts.days) >= 0 ? +opts.days : 30;
  var base = { endorser: key, days: days, startDay: day, endDay: day + days - 1, cash: abCash() };
  if (!e) { base.ok = false; base.reason = '先选一位代言人，再谈签约。'; return base; }
  var b = abBrandPeek();
  var active = _abBrandActive(b.endorsers, day);
  if (active.length) {
    base.ok = false;
    base.reason = '「' + active[0].name + '」还在代言期里，一次只请一位，免得客人记混。';
    return base;
  }
  if (!abEligibleStores().length) { base.ok = false; base.reason = '还没有营业中的门店，海报没地方挂。'; return base; }
  base.cost = Math.round(e.fee30 * days / 30);
  base.traffic = e.traffic;
  if (base.cash < base.cost) {
    base.ok = false;
    base.reason = '手头现金 ' + abMoney(base.cash) + '，还差 ' + abMoney(base.cost - base.cash) +
      '，不够付「' + e.name + '」' + days + ' 天的签约费 ' + abMoney(base.cost) + '。';
    return base;
  }
  base.ok = true; base.reason = '';
  return base;
}
function abBrandSignEndorser(key, opts) {
  var pre = abBrandEndorserPreview(key, opts);
  if (!pre.ok) return { ok: false, reason: pre.reason };
  var e = AB_BRAND_PARAMS.endorsers[key];
  var _ge = abMktSpendGuard(opts, pre.cost, 'brand', '请「' + e.name + '」代言');
  if (_ge) return _ge;
  if (!abSpend(pre.cost, '请「' + e.name + '」代言签约费（' + pre.days + ' 天，出事可解约追回剩余费用八成）')) {
    return { ok: false, reason: '手头现金不够付签约费 ' + abMoney(pre.cost) + '。' };
  }
  var b = abBrandState();
  b.seq++;
  var item = { id: 'be' + b.seq, endorser: key, name: e.name, role: e.role,
    startDay: pre.startDay, endDay: pre.endDay, days: pre.days, cost: pre.cost,
    traffic: e.traffic, riskDaily: e.riskDaily, status: '进行中',
    scandal: false, scandalDay: -1, scandalResolved: false, stoodBy: false,
    crisisRef: '', baseline: abBrandBaseline(), daily: [], summary: null };
  b.endorsers.push(item); _abBrandTrim(b.endorsers);
  abBrandImpulse(e.seg, e.segDelta);
  abBrandLog(b, abDay(), '请「' + e.name + '」代言 ' + item.days + ' 天，签约费 ' + abMoney(item.cost) + ' 已付清。');
  abBrandFeed('「' + e.name + '」成了行无疆的代言人，海报今天挂进各家店。');
  abBrandEmit('endorser');
  return { ok: true, contract: item, cost: pre.cost };
}
/* 代言人出事：牌子蒙尘 + 走危机公关成案（crisis 侧 crisisBrandScandal；
 * crisis 未拼入时退到 raiseOmen 直调，再不行只记品牌侧状态不崩）。 */
function abBrandEndorserScandal(id, opts) {
  opts = opts || {};
  var b = abBrandState();
  var item = id ? _abBrandFind(b.endorsers, id)
    : _abBrandActive(b.endorsers, abDay())[0];
  if (!item || item.status !== '进行中' || item.scandal) {
    return { ok: false, reason: '眼下没有正在代言又出事的人。' };
  }
  var day = typeof opts.day === 'number' ? opts.day : abDay();
  item.scandal = true;
  item.scandalDay = day;
  item.scandalResolved = false;
  var ref = '';
  try {
    if (typeof crisisBrandScandal === 'function') {
      var r = crisisBrandScandal(item.name, { day: day });
      if (r) ref = r.caseId || r.omenId || '';
    }
  } catch (e) {}
  if (!ref) {
    try {
      if (typeof GAME !== 'undefined' && GAME && GAME.mut && GAME.mut.crisis &&
          typeof GAME.mut.crisis.raiseOmen === 'function') {
        var stores = abEligibleStores().slice().sort(function (x, y) { return (+y.revenue || 0) - (+x.revenue || 0); });
        var omen = GAME.mut.crisis.raiseOmen('投诉发酵',
          { storeId: stores.length ? stores[0].id : null, sub: '代言人风波' });
        if (omen) ref = omen.id;
      }
    } catch (e) {}
  }
  item.crisisRef = ref;
  abBrandLog(b, day, '代言人「' + item.name + '」出事了，议论一下子起来，店里的海报看着都别扭。');
  abBrandFeed('代言人「' + item.name + '」出事了，得尽快拿主意：解约追回费用，还是力挺等风波过去。');
  abBrandEmit('scandal');
  return { ok: true, contract: item, crisisRef: ref };
}
function abBrandTerminateEndorser(id) {
  var b = abBrandState();
  var item = id ? _abBrandFind(b.endorsers, id) : _abBrandActive(b.endorsers, abDay())[0];
  if (!item || item.status !== '进行中') return { ok: false, reason: '没有正在代言的人可解约。' };
  var day = abDay();
  var remain = Math.max(0, item.endDay - day + 1);
  var refund = 0;
  if (item.scandal) {
    /* 出事条款：按剩余天数追回签约费八成，真进现金 */
    refund = Math.round(item.cost * remain / Math.max(1, item.days) * AB_BRAND_PARAMS.terminateRefundRate);
    if (refund > 0) abBrandEarn(refund, '代言人「' + item.name + '」出事解约，追回剩余签约费八成');
    item.status = '已解约';
  } else {
    /* 没出事单方解约：费用不退，还要付一成解约金 */
    var penalty = Math.round(item.cost * 0.1);
    if (!abSpend(penalty, '单方与代言人「' + item.name + '」解约的解约金')) {
      return { ok: false, reason: '手头现金不够付解约金 ' + abMoney(penalty) + '，先别解。' };
    }
    item.penalty = penalty;
    item.status = '已解约';
  }
  item.endedDay = day;
  item.refund = refund;
  item.summary = _abBrandSummary(item);
  abBrandLog(b, day, '和「' + item.name + '」解约了' +
    (refund ? '，追回 ' + abMoney(refund) + '。' : '，签约费不退。'));
  abBrandFeed('「' + item.name + '」的海报撤下来了，代言就此结束。');
  abBrandEmit('endorserEnd');
  return { ok: true, contract: item, refund: refund };
}
function abBrandStandByEndorser(id) {
  var b = abBrandState();
  var item = id ? _abBrandFind(b.endorsers, id) : _abBrandActive(b.endorsers, abDay())[0];
  if (!item || item.status !== '进行中' || !item.scandal) {
    return { ok: false, reason: '代言人没出事，不用表态力挺。' };
  }
  item.stoodBy = true;
  abBrandLog(b, abDay(), '决定力挺「' + item.name + '」，等风波过去再看；这段时间客人会少一些。');
  abBrandFeed('行无疆表态力挺「' + item.name + '」，风波没过去之前，海报先不撤。');
  abBrandEmit('standBy');
  return { ok: true, contract: item };
}

/* ================= 新品发布会：接菜品上市 / 媒体到场 / 首周销量 ================= */
function abBrandLaunchableDishes() {
  var out = [];
  try {
    var st = (typeof GAME !== 'undefined' && GAME && GAME.state) ? GAME.state.dishes : null;
    if (!st || !Array.isArray(st.library)) return out;
    var day = abDay();
    var b = abBrandPeek();
    var done = {};
    b.launches.forEach(function (x) { if (x && x.status !== '已取消') done[x.dishId] = true; });
    st.library.forEach(function (d) {
      if (!d || done[d.id]) return;
      var trial = st.trials && st.trials[d.id];
      if (trial && trial.status === '待裁决') {
        out.push({ dishId: d.id, name: d.name, price: d.price, stage: '试卖待定', onDay: null });
      } else if (Array.isArray(st.menu) && st.menu.indexOf(d.id) >= 0 &&
          typeof d.onDay === 'number' && day - d.onDay <= AB_BRAND_PARAMS.launchDishWindow) {
        out.push({ dishId: d.id, name: d.name, price: d.price, stage: '刚上架', onDay: d.onDay });
      }
    });
  } catch (e) {}
  return out;
}
function abBrandLaunchPreview(dishId, tierKey, opts) {
  opts = opts || {};
  var tier = AB_BRAND_PARAMS.launchTiers[tierKey] || AB_BRAND_PARAMS.launchTiers.media;
  var day = abDay();
  var offset = [0, 1, 3].indexOf(+opts.startOffset) >= 0 ? +opts.startOffset : 0;
  var dish = abBrandLaunchableDishes().filter(function (d) { return String(d.dishId) === String(dishId); })[0];
  var base = { dishId: dishId, tier: tier.key, cost: tier.cost, startDay: day + offset,
    endDay: day + offset + AB_BRAND_PARAMS.launchBoostDays - 1, cash: abCash() };
  if (!dish) {
    base.ok = false;
    base.reason = '这道菜眼下办不了发布会：得是试卖刚过、等着上架的，或上架 ' +
      AB_BRAND_PARAMS.launchDishWindow + ' 天内趁热的新菜，且没办过发布会。';
    return base;
  }
  base.dishName = dish.name; base.dishStage = dish.stage;
  if (base.cash < base.cost) {
    base.ok = false;
    base.reason = '手头现金 ' + abMoney(base.cash) + '，还差 ' + abMoney(base.cost - base.cash) +
      '，不够办这一场「' + tier.name + '」的 ' + abMoney(base.cost) + '。';
    return base;
  }
  base.ok = true; base.reason = '';
  return base;
}
function abBrandScheduleLaunch(dishId, tierKey, opts) {
  var pre = abBrandLaunchPreview(dishId, tierKey, opts);
  if (!pre.ok) return { ok: false, reason: pre.reason };
  var tier = AB_BRAND_PARAMS.launchTiers[pre.tier];
  var _gl = abMktSpendGuard(opts, pre.cost, 'brand', '给「' + pre.dishName + '」办发布会');
  if (_gl) return _gl;
  if (!abSpend(pre.cost, '新菜「' + pre.dishName + '」' + tier.name + '费用')) {
    return { ok: false, reason: '手头现金不够付发布会的 ' + abMoney(pre.cost) + '。' };
  }
  var b = abBrandState();
  b.seq++;
  var item = { id: 'bl' + b.seq, dishId: dishId, dishName: pre.dishName, tier: pre.tier,
    tierName: tier.name, startDay: pre.startDay, endDay: pre.endDay,
    days: AB_BRAND_PARAMS.launchBoostDays, cost: pre.cost, traffic: tier.traffic,
    status: '进行中', held: false, mediaCount: 0, launchedDish: false,
    priceAtLaunch: null, daily: [], dailySales: [], summary: null, baseline: abBrandBaseline() };
  b.launches.push(item); _abBrandTrim(b.launches);
  abBrandLog(b, abDay(), '「' + item.dishName + '」的' + tier.name + '定在 ' + abFmtDate(item.startDay) +
    '，费用 ' + abMoney(item.cost) + ' 已付。');
  if (item.startDay <= abDay()) _abBrandHoldLaunch(b, item, abDay());
  abBrandEmit('launch');
  return { ok: true, launch: item, cost: pre.cost };
}
/* 发布会当天：试卖待裁决的菜正式上架；媒体到场看场面与媒体关系 */
function _abBrandHoldLaunch(b, item, day) {
  if (item.held || item.status !== '进行中') return false;
  item.held = true;
  item.heldDay = day;
  var tier = AB_BRAND_PARAMS.launchTiers[item.tier] || AB_BRAND_PARAMS.launchTiers.media;
  try {
    var st = GAME.state.dishes;
    var dish = st && Array.isArray(st.library)
      ? st.library.filter(function (d) { return String(d.id) === String(item.dishId); })[0] : null;
    if (dish) {
      item.priceAtLaunch = dish.price;
      var onMenu = Array.isArray(st.menu) && st.menu.indexOf(dish.id) >= 0;
      if (!onMenu && GAME.mut && GAME.mut.dishes) {
        var launched = null;
        var trial = st.trials && st.trials[dish.id];
        if (trial && trial.status === '待裁决' && typeof GAME.mut.dishes.trialDecide === 'function') {
          if (GAME.mut.dishes.trialDecide(dish.id, 'launch')) launched = dish;
        } else if (typeof GAME.mut.dishes.launch === 'function') {
          launched = GAME.mut.dishes.launch(dish.id);
        }
        item.launchedDish = !!launched;
        if (!launched) item.traffic = abR2(item.traffic * 0.5 * 100) / 100; // 没能上架，声势先打对折
      } else {
        item.launchedDish = onMenu;
      }
    }
  } catch (e) {}
  var rel = abBrandMediaRelation();
  var relBonus = rel >= 65 ? 3 : rel >= 45 ? 1 : rel <= 30 ? -2 : 0;
  var jitter = Math.floor(abBrandSeedRand(day, 'launchMedia|' + item.id) * 3);
  item.mediaCount = Math.max(0, tier.mediaBase + relBonus + jitter - 1);
  abBrandImpulse('family', tier.segDelta);
  abBrandImpulse('student', Math.max(1, tier.segDelta - 1));
  abBrandLog(b, day, '「' + item.dishName + '」' + item.tierName + '办完了，来了 ' + item.mediaCount +
    ' 家媒体和探店博主' + (item.launchedDish ? '，新菜正式上架开卖。' : '。'));
  abBrandFeed('「' + item.dishName + '」发布会办完了，' + item.mediaCount + ' 家媒体到场，首周趁热卖。');
  return true;
}
function abBrandCancelLaunch(id) {
  var b = abBrandState();
  var item = _abBrandFind(b.launches, id);
  if (!item || item.status !== '进行中' || item.held) {
    return { ok: false, reason: '这一场发布会已经办了或不在排期里，取消不了。' };
  }
  var refund = Math.round(item.cost * (1 - AB_BRAND_PARAMS.launchCancelKeepRate));
  if (refund > 0 && !abBrandEarn(refund, '取消「' + item.dishName + '」发布会退回费用（场地定金三成不退）')) {
    return { ok: false, reason: '退款没到账，这一场发布会先不取消。' };
  }
  item.status = '已取消';
  item.refund = refund;
  abBrandLog(b, abDay(), '取消了「' + item.dishName + '」发布会，退回 ' + abMoney(refund) + '。');
  abBrandEmit('launchCancel');
  return { ok: true, launch: item, refund: refund };
}
/* 首周销量：按菜品逐日销量记录（dish.hist）真记，缺口逐日补齐 */
function _abBrandLaunchSales(item) {
  try {
    var st = GAME.state.dishes;
    var dish = st && Array.isArray(st.library)
      ? st.library.filter(function (d) { return String(d.id) === String(item.dishId); })[0] : null;
    if (!dish || !Array.isArray(dish.hist)) return;
    if (!Array.isArray(item.dailySales)) item.dailySales = [];
    dish.hist.forEach(function (h) {
      if (!h || h.day < item.startDay || h.day > item.endDay) return;
      if (item.dailySales.some(function (x) { return x.day === h.day; })) return;
      item.dailySales.push({ day: h.day, sold: h.sold || 0 });
    });
    item.dailySales.sort(function (x, y) { return x.day - y.day; });
  } catch (e) {}
}

/* ================= 媒体宣传：渠道投放 / 疲劳 ================= */
function abBrandMediaPreview(channelKey, opts) {
  opts = opts || {};
  var ch = AB_BRAND_PARAMS.mediaChannels[channelKey];
  var day = abDay();
  var days = AB_BRAND_PARAMS.mediaDays.indexOf(+opts.days) >= 0 ? +opts.days : 7;
  var base = { channel: channelKey, days: days, startDay: day, endDay: day + days - 1, cash: abCash() };
  if (!ch) { base.ok = false; base.reason = '先选一个投放渠道，再定投几天。'; return base; }
  var b = abBrandPeek();
  if (_abBrandActive(b.media, day).some(function (x) { return x.channel === channelKey; })) {
    base.ok = false; base.reason = '「' + ch.name + '」正在投着呢，同一渠道别叠着投。'; return base;
  }
  if (!abEligibleStores().length) { base.ok = false; base.reason = '还没有营业中的门店，宣传了也没地方去。'; return base; }
  var recent = b.media.filter(function (x) {
    return x && x.channel === channelKey && x.status === '已结束' &&
      day - x.endDay <= AB_BRAND_PARAMS.mediaFatigueWindow;
  }).length;
  var fatigue = Math.max(AB_BRAND_PARAMS.mediaFatigueFloor, Math.pow(AB_BRAND_PARAMS.mediaFatigueMult, recent));
  base.cost = ch.perDay * days;
  base.traffic = abR2(ch.traffic * fatigue * 10000) / 10000;
  base.fatigue = fatigue;
  if (base.cash < base.cost) {
    base.ok = false;
    base.reason = '手头现金 ' + abMoney(base.cash) + '，还差 ' + abMoney(base.cost - base.cash) +
      '，不够在「' + ch.name + '」投 ' + days + ' 天的 ' + abMoney(base.cost) + '。';
    return base;
  }
  base.ok = true; base.reason = '';
  return base;
}
function abBrandBuyMedia(channelKey, opts) {
  var pre = abBrandMediaPreview(channelKey, opts);
  if (!pre.ok) return { ok: false, reason: pre.reason };
  var ch = AB_BRAND_PARAMS.mediaChannels[channelKey];
  var _gm = abMktSpendGuard(opts, pre.cost, abMktMediaChannel(channelKey), '在「' + ch.name + '」投放宣传');
  if (_gm) return _gm;
  if (!abSpend(pre.cost, '在「' + ch.name + '」投放宣传 ' + pre.days + ' 天')) {
    return { ok: false, reason: '手头现金不够付投放的 ' + abMoney(pre.cost) + '。' };
  }
  var b = abBrandState();
  b.seq++;
  var item = { id: 'bm' + b.seq, channel: channelKey, name: ch.name,
    startDay: pre.startDay, endDay: pre.endDay, days: pre.days, cost: pre.cost,
    traffic: pre.traffic, status: '进行中', baseline: abBrandBaseline(), daily: [], summary: null };
  b.media.push(item); _abBrandTrim(b.media);
  abBrandImpulse(ch.seg, ch.segDelta);
  if (ch.relation) {
    try { if (typeof crisisMediaRelationDelta === 'function') crisisMediaRelationDelta(ch.relation); } catch (e) {}
  }
  abBrandLog(b, abDay(), '在「' + ch.name + '」投了 ' + item.days + ' 天宣传，花了 ' + abMoney(item.cost) + '。');
  abBrandFeed('「' + ch.name + '」的宣传今天开始投，投 ' + item.days + ' 天。');
  abBrandEmit('media');
  return { ok: true, media: item, cost: pre.cost };
}

/* ================= 风波里的营销：暂停止损 / 灭火 / 转机放大 ================= */
function abBrandPauseAll() {
  var b = abBrandState();
  if (b.pausedAll) return { ok: false, reason: '推广已经暂停着了。' };
  b.pausedAll = true;
  b.pausedDay = abDay();
  abBrandLog(b, abDay(), '推广先全停了：促销、联名、代言海报和投放都暂停，已花的钱不退，先把风波熬过去。');
  abBrandFeed('推广先暂停了，风波期间不大张旗鼓。');
  abBrandEmit('pause');
  return { ok: true };
}
function abBrandResumeAll() {
  var b = abBrandState();
  if (!b.pausedAll) return { ok: false, reason: '推广没暂停，不用恢复。' };
  b.pausedAll = false;
  abBrandLog(b, abDay(), '推广恢复了，还在期内的活动接着跑。');
  abBrandFeed('推广恢复了。');
  abBrandEmit('resume');
  return { ok: true };
}
/* 灭火：花钱请媒体把整改说清楚，议论降温走 crisis 侧同一本账 */
function abBrandCrisisDampen(caseId, tierKey, opts) {
  var tier = AB_BRAND_PARAMS.dampenTiers[tierKey] || AB_BRAND_PARAMS.dampenTiers.brief;
  var cases = abBrandActiveCrises();
  var c = caseId ? cases.filter(function (x) { return String(x.id) === String(caseId); })[0] : cases[0];
  if (!c) return { ok: false, reason: '眼下没有正在传开的风波，不用花这个钱。' };
  if (abCash() < tier.cost) {
    return { ok: false, reason: '手头现金 ' + abMoney(abCash()) + '，还差 ' + abMoney(tier.cost - abCash()) +
      '，不够「' + tier.name + '」的 ' + abMoney(tier.cost) + '。' };
  }
  var _gd = abMktSpendGuard(opts, tier.cost, 'brand', tier.name);
  if (_gd) return _gd;
  if (!abSpend(tier.cost, tier.name + '（' + (c.sub || c.kind) + '）')) {
    return { ok: false, reason: '手头现金不够付灭火的 ' + abMoney(tier.cost) + '。' };
  }
  var done = null;
  try {
    if (typeof crisisMarketingDampen === 'function') done = crisisMarketingDampen(c.id, tier.key);
  } catch (e) {}
  if (!done) { // crisis 未拼入时的兜底：直接给案子降温，不崩、不编账
    c.heat = Math.max(0, (c.heat || 0) - (tier.key === 'full' ? 18 : 10));
    c.mktDampenUntil = abDay() + 3;
    done = { ok: true, heat: c.heat };
  }
  var b = abBrandState();
  abBrandLog(b, abDay(), tier.name + '，花了 ' + abMoney(tier.cost) + '，议论开始降温。');
  abBrandFeed('媒体把整改说清楚了，议论在降温。');
  abBrandEmit('dampen');
  return { ok: true, cost: tier.cost, caseId: c.id, result: done };
}
/* 转机放大：风波平息 14 天内趁势宣传，口碑与来客一起回补 */
function abBrandRecoveryBoost(opts) {
  var day = abDay();
  var recent = null;
  try {
    var c = GAME.state.crisis;
    if (c && Array.isArray(c.active)) {
      c.active.forEach(function (x) {
        if (x && x.state !== '进行中' && typeof x.closedDay === 'number' &&
            day - x.closedDay <= 14 && (!recent || x.closedDay > recent.closedDay)) recent = x;
      });
    }
  } catch (e) {}
  if (!recent) return { ok: false, reason: '最近没有刚平息的风波，这笔宣传先省着。' };
  var b = abBrandPeek();
  if (b.media.some(function (x) { return x && x.channel === 'recovery' && x.status === '进行中'; })) {
    return { ok: false, reason: '转机宣传正在投着呢，先看这一轮的效果。' };
  }
  var cost = AB_BRAND_PARAMS.recoveryCost;
  if (abCash() < cost) {
    return { ok: false, reason: '手头现金 ' + abMoney(abCash()) + '，还差 ' + abMoney(cost - abCash()) +
      '，不够趁势宣传的 ' + abMoney(cost) + '。' };
  }
  var _gr = abMktSpendGuard(opts, cost, 'brand', '趁势宣传转机');
  if (_gr) return _gr;
  if (!abSpend(cost, '风波平息后趁势宣传转机（请媒体回访整改后的门店）')) {
    return { ok: false, reason: '手头现金不够付这笔宣传的 ' + abMoney(cost) + '。' };
  }
  var st = abBrandState();
  st.seq++;
  var item = { id: 'bm' + st.seq, channel: 'recovery', name: '转机宣传',
    startDay: day, endDay: day + AB_BRAND_PARAMS.recoveryDays - 1,
    days: AB_BRAND_PARAMS.recoveryDays, cost: cost, traffic: AB_BRAND_PARAMS.recoveryTraffic,
    status: '进行中', baseline: abBrandBaseline(), daily: [], summary: null };
  st.media.push(item); _abBrandTrim(st.media);
  abBrandImpulse('family', 2);
  abBrandImpulse('office', 1);
  try { if (typeof crisisMediaRelationDelta === 'function') crisisMediaRelationDelta(3); } catch (e) {}
  abBrandLog(st, day, '风波平息，趁势请媒体回访整改后的门店，花了 ' + abMoney(cost) + '。');
  abBrandFeed('整改后的门店请媒体回来看了，转机的消息传开。');
  abBrandEmit('recovery');
  return { ok: true, media: item, cost: cost };
}

/* ================= 日推进：记账 / 分成 / 到期 / 代言风险 ================= */
function _abBrandExpire(b, item, day, label) {
  if (!item || item.status !== '进行中' || day <= item.endDay) return false;
  item.status = '已结束';
  if (item.partner) {
    /* 联名结束：最后一张对账单把剩下的日子核对完 */
    _abBrandCollabCloseCycle(item, item.endDay, true);
    var ct = _abBrandCollabTotals(item, item.startDay, item.endDay);
    item.collabOrders = ct.orders;
    item.collabSales = ct.collabSales;
  }
  item.summary = _abBrandSummary(item);
  if ((item.mktChannel || item.ipKey) && typeof abMktReviewOf === 'function') {
    try { item.review = abMktReviewOf(item); } catch (e) {}
  }
  if (item.partner) {
    item.summary.collabOrders = item.collabOrders;
    item.summary.collabSales = item.collabSales;
    item.summary.shareDue = item.shareDue || 0;
    item.summary.sharePaid = item.sharePaid || 0;
    item.summary.shareOwed = item.shareOwed || 0;
    item.summary.statements = (item.statements || []).length;
  }
  if (item.channel || item.partner || item.kind || item.endorser || item.dishId || item.ipKey) {
    var s = item.summary;
    abBrandLog(b, day, label + '结束了：期间卖了 ' + abMoney(s.revenue) +
      '，比开办前账面' + (s.revenueChange >= 0 ? '多 ' : '少 ') + abMoney(Math.abs(s.revenueChange)) +
      '，一共花了 ' + abMoney(item.cost + (item.sharePaid || 0)) + '。');
  }
  return true;
}
function abBrandDayTick(day) {
  if (!abBrandHasState()) return null; // 没做过活动：零变化
  var b = abBrandState();
  if (typeof day !== 'number') day = abDay();
  if (day <= b._day) return b;
  var from = b._day;
  b._day = day;
  for (var d = from + 1; d <= day; d++) {
    var ended = d - 1; // 刚结束的那一天记实账
    [b.promos, b.collabs, b.endorsers, b.launches, b.media,
     Array.isArray(b.ipCollabs) ? b.ipCollabs : [],
     (b.plan && Array.isArray(b.plan.campaigns)) ? b.plan.campaigns : []].forEach(function (list) {
      list.forEach(function (item) {
        if (!item || item.status !== '进行中') return;
        var actual = _abBrandRecordActual(item, ended);
        if (actual && item.partner) _abBrandCollabSettleDay(item, ended);
        if (actual && item.ipKey && typeof _abIpDigestDay === 'function') _abIpDigestDay(b, item, ended, actual);
        if (item.dishId) _abBrandLaunchSales(item);
      });
    });
    /* v3.18 IP联名翻车判定（种子定：日 + 活动 id，快进与逐日一致） */
    if (Array.isArray(b.ipCollabs)) b.ipCollabs.forEach(function (item) {
      if (item && item.status === '进行中' && !item.impulseGiven
          && d >= item.startDay && d <= item.endDay
          && typeof _abIpStartImpulse === 'function') {
        _abIpStartImpulse(b, item, d);
      }
      if (item && item.status === '进行中' && !item.flop && typeof _abIpFlopCheck === 'function') {
        _abIpFlopCheck(b, item, d);
      }
    });
    /* 联名欠账补付、对账单与收摊判定 */
    b.collabs.forEach(function (item) {
      if (!item || item.status !== '进行中') return;
      if ((item.shareOwed || 0) > 0 &&
          abSpend(item.shareOwed, '补付联名分成给「' + item.name + '」（逐单明细见对账单）')) {
        item.sharePaid = (item.sharePaid || 0) + item.shareOwed;
        item.shareOwed = 0;
        _abBrandCollabMarkPaid(item, d);
      }
      var stmts = _abBrandCollabCloseCycle(item, ended, false);
      stmts.forEach(function (stmt) {
        abBrandLog(b, d, '和「' + item.name + '」第 ' + stmt.seq + ' 期对账单：联名套餐卖了 ' +
          stmt.orders + ' 单、' + abMoney(stmt.collabSales) + '，分成应付 ' + abMoney(stmt.shareDue) +
          '，已付 ' + abMoney(stmt.sharePaid) +
          (stmt.shareOwed > 0 ? '，还欠 ' + abMoney(stmt.shareOwed) : '，账清了') + '。');
      });
      if ((item.shareOwed || 0) > AB_BRAND_PARAMS.collabOwedLimit) {
        item.status = '已结束';
        item.endedEarly = '分成欠账太多，对方提前收摊';
        _abBrandCollabCloseCycle(item, ended, true);
        item.summary = _abBrandSummary(item);
        abBrandLog(b, d, '和「' + item.name + '」的联名提前收摊了：分成欠了 ' +
          abMoney(item.shareOwed) + ' 没付上，对方不干了。');
        abBrandFeed('「' + item.name + '」联名提前收摊，分成欠账得尽快结清。');
      }
    });
    /* 发布会到期日开办 */
    b.launches.forEach(function (item) {
      if (item && item.status === '进行中' && !item.held && d >= item.startDay) {
        _abBrandHoldLaunch(b, item, d);
      }
    });
    /* 代言人出事判定（种子定：日 + 合同 id，快进与逐日一致） */
    b.endorsers.forEach(function (item) {
      if (!item || item.status !== '进行中' || item.scandal) return;
      if (d < item.startDay || d > item.endDay) return;
      if (abBrandSeedRand(d, 'scandal|' + item.id) < (item.riskDaily || 0)) {
        try { abBrandEndorserScandal(item.id, { day: d }); } catch (e) {}
      }
    });
    /* 代言风波了结：危机案结了/苗头消了，牌子不再蒙尘 */
    b.endorsers.forEach(function (item) {
      if (!item || !item.scandal || item.scandalResolved || item.status !== '进行中') return;
      var still = false;
      try {
        var c = GAME.state.crisis;
        if (c) {
          still = (c.active || []).some(function (x) {
            return x && x.state === '进行中' && x.sub === '代言人风波';
          }) || (c.omens || []).some(function (x) {
            return x && !x.resolved && x.sub === '代言人风波';
          });
        }
      } catch (e) {}
      if (!still && d > item.scandalDay) {
        item.scandalResolved = true;
        abBrandImpulse('family', 1);
        abBrandLog(b, d, '「' + item.name + '」的风波过去了，海报不用撤，客人慢慢回来。');
        abBrandFeed('代言人的风波过去了，店里恢复如常。');
      }
    });
    /* 到期收尾对账 */
    b.promos.forEach(function (x) { _abBrandExpire(b, x, d, '「' + x.name + '」促销'); });
    b.collabs.forEach(function (x) { _abBrandExpire(b, x, d, '和「' + x.name + '」的联名'); });
    b.media.forEach(function (x) { _abBrandExpire(b, x, d, '「' + x.name + '」宣传'); });
    b.launches.forEach(function (x) {
      if (_abBrandExpire(b, x, d, '「' + x.dishName + '」发布会首周')) {
        _abBrandLaunchSales(x);
        var sold = (x.dailySales || []).reduce(function (n, s) { return n + (s.sold || 0); }, 0);
        x.firstWeekSold = sold;
        abBrandLog(b, d, '「' + x.dishName + '」首周卖出 ' + sold + ' 份' +
          (x.priceAtLaunch ? '，按售价约 ' + abMoney(sold * x.priceAtLaunch) : '') + '。');
      }
    });
    b.endorsers.forEach(function (x) { _abBrandExpire(b, x, d, '「' + x.name + '」代言'); });
    if (Array.isArray(b.ipCollabs)) b.ipCollabs.forEach(function (x) {
      if (_abBrandExpire(b, x, d, '「' + x.name + '」限定活动') && typeof _abIpCloseOut === 'function') {
        _abIpCloseOut(b, x, d);
      }
    });
    if (b.plan && Array.isArray(b.plan.campaigns)) {
      b.plan.campaigns.forEach(function (x) {
        if (_abBrandExpire(b, x, d, '「' + x.name + '」投放') && x.review) {
          abBrandLog(b, d, '「' + x.name + '」复盘：花了 ' + abMoney(x.review.cost) +
            '，多来的客人约 ' + x.review.attributedOrders + ' 单、多卖约 ' +
            abMoney(x.review.attributedRevenue) + '，' + x.review.verdict + '。');
          abBrandFeed('「' + x.name + '」投完了，复盘账记好了：' + x.review.verdict + '。');
        }
      });
    }
  }
  return b;
}

/* ================= 读口 ================= */
function abBrandView() {
  var day = abDay();
  var b = abBrandPeek();
  function pub(list) {
    return list.map(function (x) {
      var copy = {};
      Object.keys(x).forEach(function (k) { if (k !== 'daily' && k !== 'orderLedger') copy[k] = x[k]; });
      if (x.partner) {
        _abBrandCollabHeal(x);
        copy.orderCount = x.orderLedger.length;
        copy.statementCount = x.statements.length;
        copy.lastStatement = x.statements.length ? x.statements[x.statements.length - 1] : null;
      }
      copy.totals = _abBrandTotals(x);
      copy.active = x.status === '进行中' && day >= x.startDay && day <= x.endDay;
      copy.daysLeft = x.status === '进行中' ? Math.max(0, x.endDay - day + 1) : 0;
      return copy;
    });
  }
  return {
    day: day, pausedAll: b.pausedAll, crisisLevel: abBrandCrisisLevel(),
    trafficFactor: abBrandTrafficFactor(null, day),
    promos: pub(b.promos), collabs: pub(b.collabs), endorsers: pub(b.endorsers),
    ipCollabs: pub(Array.isArray(b.ipCollabs) ? b.ipCollabs : []),
    launches: pub(b.launches), media: pub(b.media), log: b.log.slice(0, 12),
    plan: (typeof abMktView === 'function') ? abMktView() : null,
    launchable: abBrandLaunchableDishes(),
  };
}

/* ================= 界面：品牌营销中心下半页 =================
 * 文案只写店里世界的事：办什么、花多少、管几天、客人会怎么变；
 * 不贴内部计量、不列功能清单。按钮 data-ab-brand-act 分发，金额先预检
 * 再确认。 */
function _abBrandBtn(act, arg, label, hot) {
  return '<button class="actBtn' + (hot ? '' : ' blue') + '" data-ab-brand-act="' + act + '"' +
    (arg ? ' data-ab-brand-arg="' + abEsc(arg) + '"' : '') + ' style="margin:4px 6px 0 0">' + label + '</button>';
}
function _abBrandItemLine(x, extra) {
  var day = abDay();
  var state = x.status === '进行中'
    ? (day < x.startDay ? abFmtDate(x.startDay) + ' 开始' : '还剩 ' + Math.max(0, x.endDay - day + 1) + ' 天')
    : x.status;
  var t = _abBrandTotals(x);
  return '<div style="font-size:12.5px;line-height:1.8">· ' + abEsc(x.name || x.dishName || '') +
    '（' + state + '，花了 ' + abMoney(x.cost + (x.sharePaid || 0)) +
    (t.days ? '，已记 ' + t.days + ' 天账、卖了 ' + abMoney(t.revenue) : '') + '）' + (extra || '') + '</div>';
}
function abBrandCenterHTML() {
  var day = abDay();
  var b = abBrandPeek();
  var cash = abCash();
  var h = '<div style="border-top:1px solid var(--line);margin-top:16px;padding-top:12px">';
  h += '<h4>把牌子做响一点</h4>';
  h += '<div style="font-size:12.5px;color:var(--mut);line-height:1.8">手头现金 ' + abMoney(cash) +
    '。促销、联名、代言、发布会和投放都花真钱，客人也是真多真少，账记在下面。</div>';
  /* 风波提示 */
  var cases = abBrandActiveCrises();
  if (cases.length) {
    var c = cases[0];
    h += '<div style="font-size:12.5px;color:#FF9D9D;font-weight:800;line-height:1.8;margin-top:8px">' +
      '眼下有风波没过去（' + abEsc(c.sub || c.kind) + '）。推广不停，议论会更热；' +
      '先暂停推广能止损，请媒体把整改说清楚能降温。</div>';
    h += '<div>' +
      (b.pausedAll ? _abBrandBtn('resume', '', '恢复推广', true)
        : _abBrandBtn('pause', '', '先暂停推广止损', true)) +
      _abBrandBtn('dampen', 'brief', '请媒体把整改说清楚，花' + abMoney(AB_BRAND_PARAMS.dampenTiers.brief.cost)) +
      _abBrandBtn('dampen', 'full', '开说明会请媒体进后厨看，花' + abMoney(AB_BRAND_PARAMS.dampenTiers.full.cost)) +
      '</div>';
  } else if (b.pausedAll) {
    h += '<div style="font-size:12.5px;color:#F5C86B;font-weight:800;margin-top:8px">推广暂停着，还在期内的活动不招客。</div>' +
      '<div>' + _abBrandBtn('resume', '', '恢复推广', true) + '</div>';
  } else {
    /* 转机宣传：风波刚平息 14 天内趁势请媒体回访；没风波时点了会说明 */
    h += '<div style="font-size:12.5px;color:var(--mut);line-height:1.8;margin-top:8px">' +
      '风波刚平息的那阵子，趁势请媒体回访整改后的门店，客人回来得快些。</div>' +
      '<div>' + _abBrandBtn('recovery', '', '趁势宣传转机，花' + abMoney(AB_BRAND_PARAMS.recoveryCost) + '管 ' + AB_BRAND_PARAMS.recoveryDays + ' 天') + '</div>';
  }
  /* 促销 */
  h += '<div style="font-size:13px;font-weight:900;margin-top:14px">促销活动</div>';
  Object.keys(AB_BRAND_PARAMS.promoKinds).forEach(function (key) {
    var k = AB_BRAND_PARAMS.promoKinds[key];
    var pre = abBrandPromoPreview(key, { days: 7, startOffset: 0, tier: 'normal' });
    h += '<div style="font-size:12.5px;line-height:1.8;margin-top:4px"><b>' + k.name + '</b>：' + k.desc + '。' +
      (pre.ok ? '今天起办 7 天预算约 ' + abMoney(pre.cost) + '（含让利预留）。' : abEsc(pre.reason)) + '</div>';
    if (pre.ok) {
      h += '<div>' + _abBrandBtn('promo', key + '|7|0|normal', '今天开始办 7 天，花' + abMoney(pre.cost), true) +
        _abBrandBtn('promo', key + '|3|1|lean', '明天起省着办 3 天') +
        _abBrandBtn('promo', key + '|14|3|big', '3 天后大办 14 天') + '</div>';
    }
  });
  b.promos.filter(function (x) { return x.status === '进行中'; }).forEach(function (x) {
    h += _abBrandItemLine(x, day < x.startDay ? _abBrandBtn('cancelPromo', x.id, '取消退八成') : '');
  });
  /* 联名 */
  h += '<div style="font-size:13px;font-weight:900;margin-top:14px">品牌联名</div>';
  Object.keys(AB_BRAND_PARAMS.collabPartners).forEach(function (key) {
    var p = AB_BRAND_PARAMS.collabPartners[key];
    var pre = abBrandCollabPreview(key, { days: 14 });
    h += '<div style="font-size:12.5px;line-height:1.8;margin-top:4px"><b>' + p.name + '</b>（' + p.trade + '）：' + p.desc +
      '。合作费 ' + abMoney(p.fee) + ' 管 14 天，联名套餐逐单记账、卖出的那一份分给对方 ' +
      Math.round(p.shareRate * 100) + '%，每 ' + AB_BRAND_PARAMS.collabSettleCycleDays +
      ' 天对一回账。' + (pre.ok ? '' : abEsc(pre.reason)) + '</div>';
    if (pre.ok) h += '<div>' + _abBrandBtn('collab', key + '|14', '和' + p.name + '联名 14 天', true) +
      _abBrandBtn('collab', key + '|30', '联名 30 天') + '</div>';
  });
  b.collabs.filter(function (x) { return x.status === '进行中'; }).forEach(function (x) {
    _abBrandCollabHeal(x);
    var ct = _abBrandCollabTotals(x, x.startDay, x.endDay);
    var last = x.statements.length ? x.statements[x.statements.length - 1] : null;
    h += _abBrandItemLine(x, (x.shareOwed || 0) > 0
      ? ' <span style="color:#FF9D9D;font-weight:800">分成欠着 ' + abMoney(x.shareOwed) + ' 没付上</span>' : '');
    h += '<div style="font-size:12.5px;color:var(--mut);line-height:1.8">联名套餐已卖 ' + ct.orders +
      ' 单、' + abMoney(ct.collabSales) +
      (ct.realPriceOrders ? '（其中 ' + ct.realPriceOrders + ' 单按每单真实成交价算分成' +
        (ct.avgPriceOrders ? '，另 ' + ct.avgPriceOrders + ' 单结账流水没对上、按均价算' : '') + '）' : '') +
      '，逐单分成应付 ' + abMoney(ct.shareDue) +
      '，已付 ' + abMoney(x.sharePaid || 0) +
      (x.shareOwed ? '，欠 ' + abMoney(x.shareOwed) : '') +
      '；每 ' + x.settleCycleDays + ' 天对一回账，下一张对账单 ' +
      abFmtDate(x.cycleStartDay + x.settleCycleDays) + ' 出' +
      (last ? '。上一张（第 ' + last.seq + ' 期）：' + last.orders + ' 单、分成 ' +
        abMoney(last.shareDue) + (last.shareOwed > 0 ? '，欠 ' + abMoney(last.shareOwed) : '，账清了') : '') +
      '。</div>' +
      '<div>' + _abBrandBtn('collabStmt', x.id, '看这家的对账单') + '</div>' +
      '<div id="abBrandStmt-' + abEsc(x.id) + '"></div>';
  });
  /* 代言 */
  h += '<div style="font-size:13px;font-weight:900;margin-top:14px">请人代言</div>';
  var activeEndorser = _abBrandActive(b.endorsers, day)[0];
  if (activeEndorser) {
    var x = activeEndorser;
    h += _abBrandItemLine(x, '');
    if (x.scandal && !x.scandalResolved) {
      h += '<div style="font-size:12.5px;color:#FF9D9D;font-weight:800;line-height:1.8">' +
        '「' + abEsc(x.name) + '」出事了，客人少了，议论还在。解约能追回剩余签约费八成；力挺就等风波过去。</div>' +
        '<div>' + _abBrandBtn('terminate', x.id, '解约追回费用', true) +
        (x.stoodBy ? '' : _abBrandBtn('standby', x.id, '力挺等风波过去')) + '</div>';
    }
  } else {
    Object.keys(AB_BRAND_PARAMS.endorsers).forEach(function (key) {
      var e = AB_BRAND_PARAMS.endorsers[key];
      var pre = abBrandEndorserPreview(key, { days: 30 });
      h += '<div style="font-size:12.5px;line-height:1.8;margin-top:4px"><b>' + e.name + '</b>（' + e.role + '）：' +
        e.desc + '。30 天签约费 ' + abMoney(e.fee30) + '；' + e.riskLabel +
        '。出事可解约追回剩余费用八成。' + (pre.ok ? '' : abEsc(pre.reason)) + '</div>';
      if (pre.ok) h += '<div>' + _abBrandBtn('endorser', key + '|30', '请' + e.name + '代言 30 天', true) +
        _abBrandBtn('endorser', key + '|90', '代言 90 天') + '</div>';
    });
  }
  /* 发布会 */
  h += '<div style="font-size:13px;font-weight:900;margin-top:14px">新品发布会</div>';
  var launchable = abBrandLaunchableDishes();
  if (!launchable.length) {
    h += '<div style="font-size:12.5px;color:var(--mut);line-height:1.8">眼下没有刚上市的新菜。等新菜试卖过关或刚上架，趁热来办发布会。</div>';
  } else {
    launchable.forEach(function (d) {
      h += '<div style="font-size:12.5px;line-height:1.8;margin-top:4px"><b>' + abEsc(d.name) + '</b>（' +
        d.stage + '，售价 ' + abMoney(d.price) + '）</div><div>';
      Object.keys(AB_BRAND_PARAMS.launchTiers).forEach(function (tk, i) {
        var t = AB_BRAND_PARAMS.launchTiers[tk];
        h += _abBrandBtn('launch', d.dishId + '|' + tk, t.name + '，花' + abMoney(t.cost), i === 1);
      });
      h += '</div>';
    });
  }
  b.launches.filter(function (x) { return x.status === '进行中'; }).forEach(function (x) {
    var sold = (x.dailySales || []).reduce(function (n, s) { return n + (s.sold || 0); }, 0);
    h += _abBrandItemLine(x, x.held
      ? '，来了 ' + x.mediaCount + ' 家媒体，首周已卖 ' + sold + ' 份'
      : _abBrandBtn('cancelLaunch', x.id, '取消退七成'));
  });
  /* 媒体投放 */
  h += '<div style="font-size:13px;font-weight:900;margin-top:14px">媒体宣传</div>';
  Object.keys(AB_BRAND_PARAMS.mediaChannels).forEach(function (key) {
    var ch = AB_BRAND_PARAMS.mediaChannels[key];
    var pre = abBrandMediaPreview(key, { days: 7 });
    h += '<div style="font-size:12.5px;line-height:1.8;margin-top:4px"><b>' + ch.name + '</b>：' + ch.desc +
      '。投 7 天 ' + abMoney(ch.perDay * 7) + '。' + (pre.ok ? '' : abEsc(pre.reason)) + '</div>';
    if (pre.ok) h += '<div>' + _abBrandBtn('media', key + '|7', '在' + ch.name + '投 7 天', true) +
      _abBrandBtn('media', key + '|14', '投 14 天') + '</div>';
  });
  b.media.filter(function (x) { return x.status === '进行中'; }).forEach(function (x) {
    h += _abBrandItemLine(x, '');
  });
  /* 最近账目 */
  if (b.log.length) {
    h += '<div style="font-size:13px;font-weight:900;margin-top:14px">最近的品牌账</div>' +
      b.log.slice(0, 6).map(function (e) {
        return '<div style="font-size:12.5px;color:var(--mut);line-height:1.8">' +
          abFmtDate(e.day) + ' ' + abEsc(e.text) + '</div>';
      }).join('');
  }
  h += '<div id="abBrandMsg" style="font-size:12.5px;color:#7BC98F;font-weight:800;margin-top:10px"></div></div>';
  return h;
}
function abBrandBindCenter(el, rerender) {
  if (!el || typeof el.querySelectorAll !== 'function') return;
  function say(text, bad) {
    var m = el.querySelector('#abBrandMsg');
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
  el.querySelectorAll('[data-ab-brand-act]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var act = btn.dataset.abBrandAct;
      var arg = btn.dataset.abBrandArg || '';
      var parts = arg.split('|');
      var r = null;
      var _confirmed = (typeof _abMktConfirmKey !== 'undefined' && _abMktConfirmKey === act + '|' + arg);
      var _fo = _confirmed ? { founderConfirmed: true } : {};
      if (act === 'promo') {
        var pre = abBrandPromoPreview(parts[0], { days: +parts[1], startOffset: +parts[2], tier: parts[3] });
        if (!pre.ok) { say(pre.reason, true); return; }
        if (!confirmDo('办「' + AB_BRAND_PARAMS.promoKinds[parts[0]].name + '」' + pre.days + ' 天，预算 ' +
          abMoney(pre.cost) + ' 现在付清（含让利预留，之后不再另扣）？')) return;
        r = abBrandBookPromo(parts[0], { days: +parts[1], startOffset: +parts[2], tier: parts[3], founderConfirmed: _fo.founderConfirmed });
      } else if (act === 'cancelPromo') {
        if (!confirmDo('取消这一场促销？预算退回八成，定金两成不退。')) return;
        r = abBrandCancelPromo(arg);
      } else if (act === 'collab') {
        var cp = abBrandCollabPreview(parts[0], { days: +parts[1] });
        if (!cp.ok) { say(cp.reason, true); return; }
        if (!confirmDo('和「' + AB_BRAND_PARAMS.collabPartners[parts[0]].name + '」联名 ' + cp.days +
          ' 天，合作费 ' + abMoney(cp.cost) + ' 现在付，联名套餐逐单按约分成、每7天对账？')) return;
        r = abBrandSignCollab(parts[0], { days: +parts[1], founderConfirmed: _fo.founderConfirmed });
      } else if (act === 'endorser') {
        var ep = abBrandEndorserPreview(parts[0], { days: +parts[1] });
        if (!ep.ok) { say(ep.reason, true); return; }
        if (!confirmDo('请「' + AB_BRAND_PARAMS.endorsers[parts[0]].name + '」代言 ' + ep.days +
          ' 天，签约费 ' + abMoney(ep.cost) + ' 现在付清？出事可解约追回剩余费用八成。')) return;
        r = abBrandSignEndorser(parts[0], { days: +parts[1], founderConfirmed: _fo.founderConfirmed });
      } else if (act === 'terminate') {
        if (!confirmDo('和代言人解约？出事解约追回剩余签约费八成，海报立刻撤下。')) return;
        r = abBrandTerminateEndorser(arg);
      } else if (act === 'standby') {
        r = abBrandStandByEndorser(arg);
      } else if (act === 'launch') {
        var lp = abBrandLaunchPreview(parts[0], parts[1], {});
        if (!lp.ok) { say(lp.reason, true); return; }
        if (!confirmDo('给「' + lp.dishName + '」办' + AB_BRAND_PARAMS.launchTiers[parts[1]].name +
          '，花 ' + abMoney(lp.cost) + '，今天就办？')) return;
        r = abBrandScheduleLaunch(parts[0], parts[1], _fo);
      } else if (act === 'cancelLaunch') {
        if (!confirmDo('取消这一场发布会？费用退回七成，场地定金三成不退。')) return;
        r = abBrandCancelLaunch(arg);
      } else if (act === 'media') {
        var mp = abBrandMediaPreview(parts[0], { days: +parts[1] });
        if (!mp.ok) { say(mp.reason, true); return; }
        if (!confirmDo('在「' + AB_BRAND_PARAMS.mediaChannels[parts[0]].name + '」投 ' + mp.days +
          ' 天，花 ' + abMoney(mp.cost) + ' 现在付清？')) return;
        r = abBrandBuyMedia(parts[0], { days: +parts[1], founderConfirmed: _fo.founderConfirmed });
      } else if (act === 'pause') {
        if (!confirmDo('先暂停全部推广？已花的钱不退，还在期内的活动暂停招客，风波过去可恢复。')) return;
        r = abBrandPauseAll();
      } else if (act === 'resume') {
        r = abBrandResumeAll();
      } else if (act === 'dampen') {
        var tier = AB_BRAND_PARAMS.dampenTiers[arg] || AB_BRAND_PARAMS.dampenTiers.brief;
        if (!confirmDo(tier.name + '，花 ' + abMoney(tier.cost) + ' 现在付清？')) return;
        r = abBrandCrisisDampen(null, arg, _fo);
      } else if (act === 'recovery') {
        if (!confirmDo('趁势宣传转机，花 ' + abMoney(AB_BRAND_PARAMS.recoveryCost) + ' 现在付清，请媒体回访整改后的门店 ' + AB_BRAND_PARAMS.recoveryDays + ' 天？')) return;
        r = _confirmed ? abBrandRecoveryBoost({ founderConfirmed: true }) : abBrandRecoveryBoost();
      } else if (act === 'collabStmt') {
        var stmt = abBrandCollabStatement(arg);
        var box = el.querySelector('#abBrandStmt-' + arg);
        if (!stmt.ok) { say(stmt.reason, true); return; }
        if (box) {
          box.innerHTML = '<div style="font-size:12.5px;color:var(--mut);line-height:1.8;margin-top:4px">' +
            '和「' + abEsc(stmt.name) + '」的账：联名套餐一共卖了 ' + stmt.totals.orders + ' 单、' +
            abMoney(stmt.totals.collabSales) + '，分成应付 ' + abMoney(stmt.totals.shareDue) +
            '，已付 ' + abMoney(stmt.sharePaidCash) +
            (stmt.shareOwedCash ? '，还欠 ' + abMoney(stmt.shareOwedCash) : '，不欠') +
            '。这一期（' + abFmtDate(stmt.currentCycle.fromDay) + ' 到 ' + abFmtDate(stmt.currentCycle.toDay) +
            '）已卖 ' + stmt.currentCycle.orders + ' 单，下一张对账单 ' +
            abFmtDate(stmt.currentCycle.nextStatementDay) + ' 出。' +
            (stmt.statements.length
              ? '已出的对账单：' + stmt.statements.map(function (s) {
                  return '第 ' + s.seq + ' 期 ' + s.orders + ' 单、分成 ' + abMoney(s.shareDue) +
                    (s.shareOwed > 0 ? '（欠 ' + abMoney(s.shareOwed) + '）' : '（账清了）');
                }).join('；') + '。'
              : '还没到出第一张对账单的日子。') +
            abEsc(stmt.reconcile.note) + '</div>';
        }
        return;
      }
      if (r && r.needFounderConfirm) _abMktConfirmKey = act + '|' + arg;
      else if (r) _abMktConfirmKey = '';
      if (r && r.ok) refresh('办妥了，账记在下面。');
      else if (r) say(r.reason || '没能办成。', true);
    });
  });
}
/* 品牌营销中心页 = 对照实验（上）+ 品牌活动（下），入口不变 */
function abCenterHTML() {
  return ((typeof mktLedgerCardHTML === 'function') ? mktLedgerCardHTML() : '') +
    ((typeof mktFunnelCardHTML === 'function') ? mktFunnelCardHTML() : '') +
    ((typeof couponCardHTML === 'function') ? couponCardHTML() : '') +
    ((typeof memberDeep336CardHTML === 'function') ? memberDeep336CardHTML() : '') +
    ((typeof rivalSent338CardHTML === 'function') ? rivalSent338CardHTML() : '') +
    ((typeof mktRegionCardHTML === 'function') ? mktRegionCardHTML() : '') +
    ((typeof mktExpect343CardHTML === 'function') ? mktExpect343CardHTML() : '') +
    ((typeof brand344CardHTML === 'function') ? brand344CardHTML() : '') +
    abExperimentHTML() +
    ((typeof abMktPlanHTML === 'function') ? abMktPlanHTML() : '') +
    abBrandCenterHTML() +
    ((typeof abIpCenterHTML === 'function') ? abIpCenterHTML() : '');
}
function abBindCenter(el, rerender) {
  if (typeof mktLedgerBind === 'function') mktLedgerBind(el, rerender);
  if (typeof mktFunnelBind === 'function') mktFunnelBind(el, rerender);
  if (typeof couponBind === 'function') couponBind(el, rerender);
  if (typeof memberDeep336Bind === 'function') memberDeep336Bind(el, rerender);
  if (typeof rivalSent338Bind === 'function') rivalSent338Bind(el, rerender);
  if (typeof mktRegionBind === 'function') mktRegionBind(el, rerender);
  if (typeof mktExpect343Bind === 'function') mktExpect343Bind(el, rerender);
  if (typeof brand344Bind === 'function') brand344Bind(el, rerender);
  abBindExperiment(el, rerender);
  if (typeof abMktBindPlan === 'function') abMktBindPlan(el, rerender);
  abBrandBindCenter(el, rerender);
  if (typeof abIpBindCenter === 'function') abIpBindCenter(el, rerender);
}

/* ================= 注册 GAME.sel / GAME.mut（品牌） ================= */
function abBrandInstall() {
  try {
    if (typeof GAME === 'undefined' || !GAME) return false;
    if (GAME.sel && !GAME.sel.brandMkt) {
      GAME.sel.brandMkt = abBrandView;
      GAME.sel.abBrandTrafficFactor = abBrandTrafficFactor;
    }
    if (GAME.mut && !GAME.mut.brand) {
      GAME.mut.brand = {
        state: abBrandState, view: abBrandView, dayTick: abBrandDayTick, restore: abBrandRestore,
        trafficFactor: abBrandTrafficFactor,
        promoPreview: abBrandPromoPreview, bookPromo: abBrandBookPromo, cancelPromo: abBrandCancelPromo,
        collabPreview: abBrandCollabPreview, signCollab: abBrandSignCollab,
        collabStatement: abBrandCollabStatement, collabReconcile: abBrandCollabReconcile,
        endorserPreview: abBrandEndorserPreview, signEndorser: abBrandSignEndorser,
        scandal: abBrandEndorserScandal, terminateEndorser: abBrandTerminateEndorser,
        standByEndorser: abBrandStandByEndorser,
        launchable: abBrandLaunchableDishes, launchPreview: abBrandLaunchPreview,
        scheduleLaunch: abBrandScheduleLaunch, cancelLaunch: abBrandCancelLaunch,
        mediaPreview: abBrandMediaPreview, buyMedia: abBrandBuyMedia,
        pauseAll: abBrandPauseAll, resumeAll: abBrandResumeAll,
        crisisDampen: abBrandCrisisDampen, recoveryBoost: abBrandRecoveryBoost,
      };
    }
    return true;
  } catch (e) { return false; }
}
abBrandInstall();

/* ================= v3.12 品牌与市场营销中心真实经营校准 =================
 * 在 v2.40 五件事（促销/联名/代言/发布会/媒体）之上补齐真实餐饮
 * 品牌营销的盘子，不另造轮子：
 *   · 预算排期：按自然月 / 自然季度定总盘子，再分到堂食引流、外卖
 *     曝光、团购、社媒、地推、品牌声量六个渠道；各渠道已花多少从
 *     既有活动账现算（促销归堂食、联名/代言/发布会归品牌声量、短
 *     视频与本地生活号归社媒、户外大屏与电台归地推、对照实验归堂
 *     食），不另记一本流水账，免得两本账对不上。没定预算时不拦
 *     任何事；定了之后超渠道份额的花费当场拦下、零副作用。
 *   · 花钱过大事聚合门：与会员（v3.10）、外卖（v3.11）同一口径，
 *     花费报全公司那道门，近 30 天同类累计满 ¥10,000 须老板亲手
 *     拍板；被拦一分不动、什么都不改，确认后带 founderConfirmed
 *     再办。付钱失败回滚门内挂账、付成才确认。
 *   · 活动立项→素材审核→排期开投→复盘：立项先算预估（曝光多少、
 *     预计多来多少客人、按眼下客单预计多卖多少、花出去的钱预计
 *     回来几成），素材送审过不了夸大说法（全城第一/最好吃/包治
 *     等）就驳回改文案，过审才能排期付钱开投；开投后多来的客人
 *     只乘进 abBrandTrafficFactor 这一处既有来客入口、仍受总封顶，
 *     口碑只走既有 addImpulse。外卖曝光渠道增量八成走平台曝光
 *     （abMktDeliveryFactor）、两成顺路到店，同一批客人只算一遍。
 *   · 复盘增量只算一遍：期间门店实账比立项前账面多卖的那一截，
 *     按同一天各活动招客的份量分摊给各活动；同一天会员在发券、
 *     外卖在做活动时先给它们留一份份额，不把它们带来的客人算到
 *     营销头上。各活动分到的增量加起来不超过真多卖的那一截。
 * 状态挂 abtest.brand.plan（budgets/campaigns），随存档整体克隆；
 * 旧档没有 plan 时只读空视图、客流恒 1、开局零变化；坏数据清洗
 * 时只认白名单渠道与状态、数值收回界内、原型键不进账。
 */
var AB_MKT_PARAMS = {
  channels: {
    dinein:   { key: 'dinein',   name: '堂食引流', cpm: 60, visitRate: 0.0030, seg: 'family',  segDelta: 1,
      desc: '周边三公里的人刷到招牌菜，顺路进店吃一顿' },
    delivery: { key: 'delivery', name: '外卖曝光', cpm: 90, visitRate: 0.0040, seg: 'office',  segDelta: 1,
      desc: '外卖平台上把店推到前面，搜到的人多了，也有人顺路到店' },
    groupbuy: { key: 'groupbuy', name: '团购',     cpm: 70, visitRate: 0.0035, seg: 'family',  segDelta: 1,
      desc: '团购套餐摆在本地生活页上，买了券的人约着来吃' },
    social:   { key: 'social',   name: '社媒投放', cpm: 25, visitRate: 0.0012, seg: 'student', segDelta: 1,
      desc: '短视频和本地生活号推一推，年轻人刷着刷着就饿了' },
    ground:   { key: 'ground',   name: '地推',     cpm: 40, visitRate: 0.0018, seg: 'tourist', segDelta: 1,
      desc: '商圈发券、户外大屏轮播，路过的人抬头就看见招牌' },
    brand:    { key: 'brand',    name: '品牌声量', cpm: 50, visitRate: 0.0015, seg: 'family',  segDelta: 1,
      desc: '联名、代言和发布会把牌子做响，客人记住名字才找得来' },
  },
  channelOrder: ['dinein', 'delivery', 'groupbuy', 'social', 'ground', 'brand'],
  recommendAlloc: { dinein: 30, delivery: 20, groupbuy: 15, social: 20, ground: 5, brand: 10 },
  budgetCap: 2000000,       // 单期预算上限，防坏数据天文数
  campaignBudgetMin: 1000,
  campaignBudgetMax: 500000,
  campaignDays: [3, 7, 14],
  campaignOffsets: [0, 1, 3, 7],
  trafficCapEach: 0.15,     // 单场立项活动招客上限（内部计量，不进界面）
  visitCapRate: 0.20,       // 预计多来的客人不超过平时客流两成，店里接得住
  fatigueWindow: 14,        // 同渠道刚投完 14 天内再投，效果打九折
  fatigueMult: 0.9,
  cancelRefundRate: 0.8,    // 排期未开投取消，退八成（物料定金两成不退）
  memberReserve: 0.05,      // 复盘时给会员券留的份额（内部计量）
  historyCap: 24,
  budgetCapList: 12,
  bannedClaims: ['全城第一', '全国第一', '最好吃', '最便宜', '最实惠', '国家级',
    '包治', '根治', '百分之百', '100%', '绝对好吃', '顶级', '无敌', '史上最', '第一名'],
};
var _abMktPendingGateOpts = null;
var _abMktConfirmKey = '';

function abMktChannelDef(key) {
  return (typeof key === 'string' && Object.prototype.hasOwnProperty.call(AB_MKT_PARAMS.channels, key))
    ? AB_MKT_PARAMS.channels[key] : null;
}
function abMktMediaChannel(channelKey) {
  if (channelKey === 'shortVideo' || channelKey === 'localLife') return 'social';
  if (channelKey === 'outdoor' || channelKey === 'radio') return 'ground';
  return 'brand'; // 转机宣传等归品牌声量
}
function _abMktClamp(n, lo, hi) {
  n = +n;
  if (!isFinite(n)) return lo;
  return Math.max(lo, Math.min(hi, n));
}
function _abMktDateOf(day) {
  var dt = new Date(2026, 4, 4); dt.setDate(dt.getDate() + (day - 1));
  return dt;
}
function _abMktDayOf(dt) {
  var base = new Date(2026, 4, 4);
  return Math.round((new Date(dt.getFullYear(), dt.getMonth(), dt.getDate()) - base) / 86400000) + 1;
}
/* 自然月 / 自然季度盘子：起止日按日历算，界面只写年月 */
function abMktPeriodRange(period, day) {
  var dt = _abMktDateOf(day);
  var y = dt.getFullYear(), m = dt.getMonth();
  var start, end, label;
  if (period === 'quarter') {
    var q = Math.floor(m / 3);
    start = new Date(y, q * 3, 1); end = new Date(y, q * 3 + 3, 0);
    label = y + '年第' + (q + 1) + '季度';
  } else {
    start = new Date(y, m, 1); end = new Date(y, m + 1, 0);
    label = y + '年' + (m + 1) + '月';
  }
  return { period: period === 'quarter' ? 'quarter' : 'month', label: label,
    startDay: _abMktDayOf(start), endDay: _abMktDayOf(end) };
}

/* —— 状态清洗：只认白名单、数值收回界内、原型键不进账 —— */
function _abMktCleanAlloc(alloc) {
  var out = {};
  AB_MKT_PARAMS.channelOrder.forEach(function (k) {
    out[k] = _abMktClamp(alloc && alloc[k], 0, 100);
  });
  return out;
}
function _abMktCleanForecast(f) {
  if (!f || typeof f !== 'object') return null;
  return {
    exposure: Math.round(_abMktClamp(f.exposure, 0, 1e9)),
    visits: Math.round(_abMktClamp(f.visits, 0, 1e7)),
    ticket: abR2(_abMktClamp(f.ticket, 0, 10000)),
    revenue: Math.round(_abMktClamp(f.revenue, 0, 1e9)),
    roi: abR2(_abMktClamp(f.roi, 0, 100)),
    capped: !!f.capped,
  };
}
function _abMktNormalizePlan(b) {
  if (!b.plan || typeof b.plan !== 'object' || Array.isArray(b.plan)) { b.plan = null; return null; }
  var plan = b.plan;
  if (typeof plan.seq !== 'number' || !isFinite(plan.seq)) plan.seq = 0;
  plan.seq = Math.max(0, Math.min(1e6, Math.floor(plan.seq)));
  var budgets = Array.isArray(plan.budgets) ? plan.budgets : [];
  plan.budgets = budgets.filter(function (x) { return x && typeof x === 'object'; })
    .slice(-AB_MKT_PARAMS.budgetCapList).map(function (x) {
      var period = x.period === 'quarter' ? 'quarter' : 'month';
      var range = abMktPeriodRange(period, _abMktClamp(x.startDay, 1, 36500));
      /* 原地清洗保身份：守卫/读口反复清洗不能把正在改的对象换成孤儿副本 */
      var clean = { period: period, label: range.label, startDay: range.startDay, endDay: range.endDay,
        total: Math.round(_abMktClamp(x.total, 0, AB_MKT_PARAMS.budgetCap)),
        alloc: _abMktCleanAlloc(x.alloc),
        setDay: Math.round(_abMktClamp(x.setDay, 1, 36500)) };
      Object.keys(x).forEach(function (k) { if (!(k in clean)) delete x[k]; });
      Object.keys(clean).forEach(function (k) { x[k] = clean[k]; });
      return x;
    });
  var camps = Array.isArray(plan.campaigns) ? plan.campaigns : [];
  var statusOk = ['待素材审核', '素材被驳回', '已过审', '进行中', '已结束', '已取消'];
  plan.campaigns = camps.filter(function (x) { return x && typeof x === 'object' && abMktChannelDef(x.mktChannel); })
    .slice(-AB_MKT_PARAMS.historyCap).map(function (x) {
      var def = abMktChannelDef(x.mktChannel);
      var daily = Array.isArray(x.daily) ? x.daily.filter(function (d) { return d && typeof d === 'object'; })
        .slice(-40).map(function (d) {
          return { day: Math.round(_abMktClamp(d.day, 1, 36500)),
            orders: Math.round(_abMktClamp(d.orders, 0, 1e7)),
            revenue: abR2(_abMktClamp(d.revenue, 0, 1e9)),
            source: d.source === 'dayStats' || d.source === 'mixed' ? d.source : 'store-snapshot' };
        }) : [];
      var clean = {
        id: String(x.id || '').slice(0, 40), mktChannel: def.key, name: def.name + '投放',
        status: statusOk.indexOf(x.status) >= 0 ? x.status : '已取消',
        budget: Math.round(_abMktClamp(x.budget, 0, AB_MKT_PARAMS.campaignBudgetMax)),
        cost: Math.round(_abMktClamp(x.cost, 0, AB_MKT_PARAMS.campaignBudgetMax)),
        refund: Math.round(_abMktClamp(x.refund, 0, AB_MKT_PARAMS.campaignBudgetMax)),
        days: Math.round(_abMktClamp(x.days, 1, 30)),
        startOffset: Math.round(_abMktClamp(x.startOffset, 0, 30)),
        startDay: Math.round(_abMktClamp(x.startDay, 0, 36500)),
        endDay: Math.round(_abMktClamp(x.endDay, 0, 36500)),
        traffic: _abMktClamp(x.traffic, 0, AB_MKT_PARAMS.trafficCapEach),
        creative: String(x.creative || '').slice(0, 120),
        reviewNote: String(x.reviewNote || '').slice(0, 160),
        forecast: _abMktCleanForecast(x.forecast),
        baseline: (x.baseline && typeof x.baseline === 'object')
          ? { stores: Math.round(_abMktClamp(x.baseline.stores, 0, 10000)),
              dailyRevenue: abR2(_abMktClamp(x.baseline.dailyRevenue, 0, 1e9)) } : null,
        daily: daily,
        summary: (x.summary && typeof x.summary === 'object') ? x.summary : null,
        review: (x.review && typeof x.review === 'object') ? x.review : null,
        createdDay: Math.round(_abMktClamp(x.createdDay, 0, 36500)),
      };
      Object.keys(x).forEach(function (k) { if (!(k in clean)) delete x[k]; });
      Object.keys(clean).forEach(function (k) { x[k] = clean[k]; });
      return x;
    });
  return plan;
}
function abMktPeekPlan() {
  try {
    var st = (typeof GAME !== 'undefined' && GAME && GAME.state) ? GAME.state.abtest : null;
    if (st && st.brand && st.brand.plan) return _abMktNormalizePlan(st.brand);
  } catch (e) {}
  return null; // 没定过预算、没立过项：不建状态，开局零变化
}
function abMktPlanState() {
  var b = abBrandState();
  if (!b.plan || typeof b.plan !== 'object') b.plan = { seq: 0, budgets: [], campaigns: [] };
  return _abMktNormalizePlan(b);
}
function abMktCampaigns() {
  var plan = abMktPeekPlan();
  return plan ? plan.campaigns : [];
}
/* v3.13 外卖曝光渠道的增量出口：平台曝光系数读这里，把店在
 * 外卖平台上推到前面多来的单算进平台单量（增量八成，另两成
 * 顺路到店进堂食来客）。没投/暂停/风波传开时与堂食口径一致。 */
function abMktDeliveryFactor(day) {
  if (!abBrandHasState()) return 1;
  var b = abBrandPeek();
  if (!b || b.pausedAll || !b.plan || !Array.isArray(b.plan.campaigns)) return 1;
  if (typeof day !== 'number' || !isFinite(day)) day = abDay();
  var bonus = 0;
  _abBrandActive(b.plan.campaigns, day).forEach(function (x) {
    if (x.mktChannel === 'delivery') bonus += Math.max(0, +x.traffic || 0);
  });
  if (bonus > 0 && abBrandCrisisLevel() >= AB_BRAND_PARAMS.crisisBonusHalveLevel) bonus *= 0.5;
  return 1 + Math.min(AB_MKT_PARAMS.trafficCapEach, bonus * 0.8);
}

/* —— 渠道已花：从既有活动账现算，不另记流水 —— */
function _abMktItemNetCost(x) {
  return Math.max(0, Math.round((+x.cost || 0) + (+x.sharePaid || 0) - (+x.refund || 0)));
}
function abMktChannelSpent(fromDay, toDay) {
  var spent = {};
  AB_MKT_PARAMS.channelOrder.forEach(function (k) { spent[k] = 0; });
  var b = abBrandPeek();
  function add(channel, item) {
    /* v3.13：取消退八成、不退的两成是真花掉的钱，预算已花要认，
     * 不许取消后份额全额释放、同一份钱反复占。净额在下面扣退款。 */
    if (!item) return;
    var d = +item.startDay || 0;
    if (d < fromDay || d > toDay) return;
    spent[channel] += _abMktItemNetCost(item);
  }
  b.promos.forEach(function (x) { add('dinein', x); });
  b.collabs.forEach(function (x) { add('brand', x); });
  b.endorsers.forEach(function (x) { add('brand', x); });
  b.launches.forEach(function (x) { add('brand', x); });
  b.media.forEach(function (x) { add(abMktMediaChannel(x.channel), x); });
  if (Array.isArray(b.ipCollabs)) b.ipCollabs.forEach(function (x) { if (x.cost > 0) add('brand', x); });
  abMktCampaigns().forEach(function (x) { if (x.cost > 0) add(x.mktChannel, x); });
  try {
    var st = GAME.state.abtest;
    if (st) {
      var seen = {};
      var exps = [];
      if (st.current) exps.push(st.current);
      (st.history || []).forEach(function (h) { exps.push(h); });
      exps.forEach(function (x) {
        if (!x || seen[x.id]) return; seen[x.id] = true;
        var d = +x.startDay || 0;
        if (d >= fromDay && d <= toDay) spent.dinein += ABTEST_PARAMS.startCost;
      });
      if (st.rollout && st.rollout.startDay >= fromDay && st.rollout.startDay <= toDay) {
        spent.dinein += ABTEST_PARAMS.rolloutCost;
      }
    }
  } catch (e) {}
  return spent;
}
function abMktActiveBudget(day) {
  var plan = abMktPeekPlan();
  if (!plan) return null;
  if (typeof day !== 'number') day = abDay();
  var hit = null;
  plan.budgets.forEach(function (x) {
    if (day >= x.startDay && day <= x.endDay) hit = x; // 后定的覆盖先定的
  });
  return hit;
}
function abMktBudgetView(day) {
  if (typeof day !== 'number') day = abDay();
  var budget = abMktActiveBudget(day);
  if (!budget) return null;
  var spent = abMktChannelSpent(budget.startDay, budget.endDay);
  var totalSpent = 0;
  var rows = AB_MKT_PARAMS.channelOrder.map(function (k) {
    var allocYuan = Math.round(budget.total * (budget.alloc[k] || 0) / 100);
    totalSpent += spent[k];
    return { channel: k, name: AB_MKT_PARAMS.channels[k].name, allocPct: budget.alloc[k] || 0,
      alloc: allocYuan, spent: spent[k], remaining: allocYuan - spent[k] };
  });
  var span = Math.max(1, budget.endDay - budget.startDay + 1);
  var elapsed = Math.max(0, Math.min(span, day - budget.startDay + 1));
  return { period: budget.period, label: budget.label, startDay: budget.startDay, endDay: budget.endDay,
    total: budget.total, spent: totalSpent, remaining: budget.total - totalSpent,
    rows: rows, elapsedDays: elapsed, spanDays: span,
    paceNote: budget.total > 0 && totalSpent / budget.total > elapsed / span + 0.2
      ? '花得比日子走得快，后半段得收着点。'
      : (totalSpent === 0 ? '这一期还没花钱，排期时心里有数就行。' : '花钱的节奏和日子差不多。') };
}

/* —— 定预算：定盘子不花钱、不走大事门；份额必须凑满十成 —— */
function abMktSetBudget(opts) {
  opts = (opts && typeof opts === 'object' && !Array.isArray(opts)) ? opts : {};
  var period = opts.period === 'quarter' ? 'quarter' : (opts.period === 'month' ? 'month' : null);
  if (!period) return { ok: false, reason: '先定是按月排还是按季度排，再定盘子。' };
  var total = Math.round(+opts.total || 0);
  if (!(total >= 1000) || total > AB_MKT_PARAMS.budgetCap) {
    return { ok: false, reason: '这一期的盘子得在 ' + abMoney(1000) + ' 到 ' + abMoney(AB_MKT_PARAMS.budgetCap) + ' 之间，太小排不开、太大看不住。' };
  }
  var alloc = opts.alloc ? _abMktCleanAlloc(opts.alloc) : _abMktCleanAlloc(AB_MKT_PARAMS.recommendAlloc);
  var sum = AB_MKT_PARAMS.channelOrder.reduce(function (n, k) { return n + alloc[k]; }, 0);
  if (Math.abs(sum - 100) > 0.5) {
    return { ok: false, reason: '六个渠道的份额加起来是 ' + Math.round(sum) + ' 成多一点，得正好凑满十成再定。' };
  }
  if (!abEligibleStores().length) return { ok: false, reason: '还没有营业中的门店，预算排了也没地方花。' };
  var day = abDay();
  var range = abMktPeriodRange(period, day);
  var plan = abMktPlanState();
  plan.budgets = plan.budgets.filter(function (x) {
    return !(x.period === period && x.startDay === range.startDay);
  });
  var budget = { period: period, label: range.label, startDay: range.startDay, endDay: range.endDay,
    total: total, alloc: alloc, setDay: day };
  plan.budgets.push(budget);
  if (plan.budgets.length > AB_MKT_PARAMS.budgetCapList) {
    plan.budgets.splice(0, plan.budgets.length - AB_MKT_PARAMS.budgetCapList);
  }
  var b = abBrandState();
  abBrandLog(b, day, '定了' + range.label + '的营销盘子 ' + abMoney(total) + '，六个渠道分好了份额。');
  abBrandEmit('mktBudget');
  return { ok: true, budget: budget, view: abMktBudgetView(day) };
}

/* —— 大事聚合门 + 预算份额守卫：被拦零副作用 —— */
function abMktGateSettle(ok) {
  var opts = _abMktPendingGateOpts;
  _abMktPendingGateOpts = null;
  if (!opts) return;
  try {
    if (ok) { if (typeof governanceMajorGateCommit === 'function') governanceMajorGateCommit(opts); }
    else if (typeof governanceMajorGateRollback === 'function') governanceMajorGateRollback(opts);
  } catch (e) {}
}
function abMktSpendGuard(opts, cost, channel, what) {
  opts = (opts && typeof opts === 'object' && !Array.isArray(opts)) ? opts : {};
  cost = Math.round(+cost || 0);
  what = what || '办这场营销';
  /* 先看预算份额：超了当场拦，不去惊动大事门 */
  var view = abMktBudgetView(abDay());
  if (view && abMktChannelDef(channel)) {
    var row = view.rows.filter(function (r) { return r.channel === channel; })[0];
    if (row && cost > row.remaining) {
      return { ok: false, budgetBlocked: true, cost: cost, channel: channel,
        reason: view.label + '「' + row.name + '」这一份还剩 ' + abMoney(Math.max(0, row.remaining)) +
          '，' + what + '要 ' + abMoney(cost) + '，超了这一份的份额。先挪份额或等下一期，没确认之前一分钱不动。' };
    }
  }
  var block = null;
  if (typeof governanceMajorExecuteGate === 'function') {
    try { block = governanceMajorExecuteGate('invest', cost, opts, { boardCheck: true, boardConsume: true }); }
    catch (e) {
      return { ok: false, blockedBy: ['founder'], majorKind: 'invest', amountYuan: cost, cost: cost,
        reason: '老板那边还没核对清楚，' + what + '这笔钱先放一放，核对完再办。' };
    }
  } else if (opts.founderConfirmed) {
    if (!opts.probe) { try { if (typeof fdr2NoteMajorSpend === 'function') fdr2NoteMajorSpend('invest', cost); } catch (e) {} }
  } else {
    var fn = null;
    try {
      if (typeof GAME !== 'undefined' && GAME && GAME.sel &&
          typeof GAME.sel.fdrBackstageMajorGate === 'function') fn = GAME.sel.fdrBackstageMajorGate;
    } catch (e) {}
    if (!fn && typeof fdr2BackstageMajorGate === 'function') fn = fdr2BackstageMajorGate;
    if (fn) {
      var g = null;
      try { g = fn('invest', cost, opts.probe ? { probe: true } : undefined); } catch (e) {
        return { ok: false, blockedBy: ['founder'], majorKind: 'invest', amountYuan: cost, cost: cost,
          reason: '老板那边还没核对清楚，' + what + '这笔钱先放一放，核对完再办。' };
      }
      if (g && g.founderMustDecide) {
        return { ok: false, needFounderConfirm: true, founderMustDecide: true, blockedBy: ['founder'],
          majorKind: 'invest', amountYuan: cost, cost: cost,
          aggregated: !!g.aggregated, windowSumYuan: g.windowSumYuan, totalYuan: g.totalYuan,
          reason: (g.reason || '这件大事须你亲手拍板') +
            '。确认要办，请再确认一次；没确认之前一分钱不动、什么都不改。' };
      }
      if (!opts.probe) { try { if (typeof fdr2NoteMajorSpend === 'function') fdr2NoteMajorSpend('invest', cost); } catch (e) {} }
    }
  }
  if (block) {
    var out = {};
    Object.keys(block).forEach(function (k) { out[k] = block[k]; });
    out.ok = false; out.cost = cost;
    if (!out.reason) out.reason = '这件大事须你亲手拍板。确认要办，请再确认一次；没确认之前一分钱不动。';
    return out;
  }
  if (!opts.probe) _abMktPendingGateOpts = opts;
  return null;
}

/* —— 立项预估：曝光 → 多来的客人 → 按眼下客单多卖多少 —— */
function abMktForecast(channel, budget, days) {
  var def = abMktChannelDef(channel);
  if (!def) return null;
  var base = abBrandBaseline();
  var ticket = ABTEST_PARAMS.fallbackTicket;
  var baseOrdersDay = base.dailyRevenue > 0 ? base.dailyRevenue / ticket : 0;
  var exposure = Math.round(budget / def.cpm * 1000);
  var fatigue = abMktCampaigns().some(function (x) {
    return x.mktChannel === channel && x.status === '已结束' &&
      abDay() - x.endDay <= AB_MKT_PARAMS.fatigueWindow && x.endDay > 0;
  }) ? AB_MKT_PARAMS.fatigueMult : 1;
  var visits = exposure * def.visitRate * fatigue;
  var cap = baseOrdersDay * days * AB_MKT_PARAMS.visitCapRate;
  var capped = cap > 0 && visits > cap;
  if (capped) visits = cap;
  visits = Math.round(visits);
  var revenue = Math.round(visits * ticket);
  var traffic = baseOrdersDay > 0
    ? Math.min(AB_MKT_PARAMS.trafficCapEach, visits / (baseOrdersDay * days)) : 0;
  return { exposure: exposure, visits: visits, ticket: ticket, revenue: revenue,
    roi: budget > 0 ? abR2(revenue / budget) : 0, capped: capped, fatigue: fatigue,
    traffic: Math.round(traffic * 10000) / 10000, baseline: base };
}
function abMktCampaignPreview(channel, opts) {
  opts = (opts && typeof opts === 'object' && !Array.isArray(opts)) ? opts : {};
  var def = abMktChannelDef(channel);
  var budget = Math.round(+opts.budget || 20000);
  var days = AB_MKT_PARAMS.campaignDays.indexOf(+opts.days) >= 0 ? +opts.days : 7;
  var offset = AB_MKT_PARAMS.campaignOffsets.indexOf(+opts.startOffset) >= 0 ? +opts.startOffset : 0;
  var base = { channel: channel, budget: budget, days: days, startOffset: offset, cash: abCash() };
  if (!def) { base.ok = false; base.reason = '先选一个渠道，再立项算预估。'; return base; }
  base.name = def.name;
  if (budget < AB_MKT_PARAMS.campaignBudgetMin || budget > AB_MKT_PARAMS.campaignBudgetMax) {
    base.ok = false;
    base.reason = '单场预算得在 ' + abMoney(AB_MKT_PARAMS.campaignBudgetMin) + ' 到 ' +
      abMoney(AB_MKT_PARAMS.campaignBudgetMax) + ' 之间。';
    return base;
  }
  if (!abEligibleStores().length) { base.ok = false; base.reason = '还没有营业中的门店，投了也没地方去。'; return base; }
  var dup = abMktCampaigns().some(function (x) {
    return x.mktChannel === channel &&
      ['待素材审核', '素材被驳回', '已过审', '进行中'].indexOf(x.status) >= 0;
  });
  if (dup) {
    base.ok = false;
    base.reason = '「' + def.name + '」已经有一场在排了，同一渠道别叠着投，先把这一场办完看复盘。';
    return base;
  }
  base.forecast = abMktForecast(channel, budget, days);
  base.ok = true; base.reason = '';
  return base;
}
function abMktCreateCampaign(channel, opts) {
  var pre = abMktCampaignPreview(channel, opts);
  if (!pre.ok) return { ok: false, reason: pre.reason };
  var def = abMktChannelDef(channel);
  var plan = abMktPlanState();
  plan.seq++;
  var item = { id: 'mc' + plan.seq, mktChannel: channel, name: def.name + '投放',
    status: '待素材审核', budget: pre.budget, cost: 0, refund: 0, days: pre.days,
    startOffset: pre.startOffset, startDay: 0, endDay: 0, traffic: 0,
    creative: '', reviewNote: '', forecast: _abMktCleanForecast(pre.forecast),
    baseline: pre.forecast.baseline, daily: [], summary: null, review: null,
    createdDay: abDay() };
  plan.campaigns.push(item);
  if (plan.campaigns.length > AB_MKT_PARAMS.historyCap) {
    plan.campaigns.splice(0, plan.campaigns.length - AB_MKT_PARAMS.historyCap);
  }
  var b = abBrandState();
  abBrandLog(b, abDay(), '「' + item.name + '」立项了：预算 ' + abMoney(item.budget) + '、投 ' + item.days +
    ' 天，预计多来约 ' + item.forecast.visits + ' 位客人。素材过审才能排期开投。');
  abBrandEmit('mktCampaign');
  return { ok: true, campaign: item, forecast: item.forecast };
}
/* 素材审核：夸大说法与功效承诺一律驳回，改完再送 */
function abMktReviewCreative(id, creative) {
  var plan = abMktPeekPlan();
  var item = plan ? _abBrandFind(plan.campaigns, id) : null;
  if (!item) return { ok: false, reason: '这一场投放不在排期里了。' };
  if (['待素材审核', '素材被驳回'].indexOf(item.status) < 0) {
    return { ok: false, reason: '这一场的素材已经审过了，不用再送。' };
  }
  var text = String(creative == null ? '' : creative).trim().slice(0, 120);
  if (text.length < 6) {
    return { ok: false, reason: '素材文案太短了，客人看不出卖什么、去哪吃，写清楚再送审。' };
  }
  var hit = AB_MKT_PARAMS.bannedClaims.filter(function (w) { return text.indexOf(w) >= 0; })[0];
  item.creative = text;
  if (hit) {
    item.status = '素材被驳回';
    item.reviewNote = '文案里有「' + hit + '」这类夸大说法，投出去容易被投诉、被平台下架，改成实实在在的说法再送。';
    var b1 = abBrandState();
    abBrandLog(b1, abDay(), '「' + item.name + '」素材被驳回：' + item.reviewNote);
    abBrandEmit('mktCreative');
    return { ok: false, rejected: true, campaign: item, reason: item.reviewNote };
  }
  item.status = '已过审';
  item.reviewNote = '素材过审，可以排期开投了。';
  var b2 = abBrandState();
  abBrandLog(b2, abDay(), '「' + item.name + '」素材过审：「' + text + '」。');
  abBrandEmit('mktCreative');
  return { ok: true, campaign: item };
}
/* 排期开投：过审才付钱，预算份额与大事门都在付款前拦 */
function abMktLaunchCampaign(id, opts) {
  opts = (opts && typeof opts === 'object' && !Array.isArray(opts)) ? opts : {};
  var plan = abMktPeekPlan();
  var item = plan ? _abBrandFind(plan.campaigns, id) : null;
  if (!item) return { ok: false, reason: '这一场投放不在排期里了。' };
  if (item.status !== '已过审') {
    return { ok: false, reason: '素材还没过审，先送审、改好文案再排期开投。' };
  }
  if (abCash() < item.budget) {
    return { ok: false, reason: '手头现金 ' + abMoney(abCash()) + '，还差 ' + abMoney(item.budget - abCash()) +
      '，不够付这一场的预算 ' + abMoney(item.budget) + '。' };
  }
  var guard = abMktSpendGuard(opts, item.budget, item.mktChannel, '开投「' + item.name + '」');
  if (guard) return guard;
  if (!abSpend(item.budget, '「' + item.name + '」投放预算（' + item.days + ' 天，素材已过审）')) {
    return { ok: false, reason: '手头现金不够付这一场的预算 ' + abMoney(item.budget) + '。' };
  }
  var day = abDay();
  var fresh = abMktForecast(item.mktChannel, item.budget, item.days);
  item.cost = item.budget;
  item.startDay = day + item.startOffset;
  item.endDay = item.startDay + item.days - 1;
  item.traffic = fresh.traffic;
  item.baseline = fresh.baseline;
  item.status = '进行中';
  var def = abMktChannelDef(item.mktChannel);
  abBrandImpulse(def.seg, def.segDelta);
  var b = abBrandState();
  abBrandLog(b, day, '「' + item.name + '」排上了：' + abFmtDate(item.startDay) + ' 开始投 ' + item.days +
    ' 天，预算 ' + abMoney(item.cost) + ' 已付清。');
  abBrandFeed('「' + item.name + '」' + abFmtDate(item.startDay) + ' 开始投，投 ' + item.days + ' 天。');
  abBrandEmit('mktLaunch');
  return { ok: true, campaign: item, cost: item.cost };
}
function abMktCancelCampaign(id) {
  var plan = abMktPeekPlan();
  var item = plan ? _abBrandFind(plan.campaigns, id) : null;
  if (!item || ['待素材审核', '素材被驳回', '已过审', '进行中'].indexOf(item.status) < 0) {
    return { ok: false, reason: '这一场投放已经不在排期里了。' };
  }
  if (item.status === '进行中' && abDay() >= item.startDay) {
    return { ok: false, reason: '这一场已经开投了，预算都花出去了，停不下来。' };
  }
  var refund = item.cost > 0 ? Math.round(item.cost * AB_MKT_PARAMS.cancelRefundRate) : 0;
  if (refund > 0 && !abBrandEarn(refund, '取消「' + item.name + '」退回预算（物料定金两成不退）')) {
    return { ok: false, reason: '退款没到账，这一场投放先不取消。' };
  }
  item.status = '已取消';
  item.refund = refund;
  var b = abBrandState();
  abBrandLog(b, abDay(), '取消了「' + item.name + '」' + (refund ? '，预算退回 ' + abMoney(refund) + '。' : '，还没花钱。'));
  abBrandEmit('mktCancel');
  return { ok: true, campaign: item, refund: refund };
}

/* —— 复盘归因：增量按同一天招客份量分摊，会员券/外卖活动先留份额 —— */
function _abMktAllMarketingItems() {
  var b = abBrandPeek();
  var out = [];
  [b.promos, b.collabs, b.endorsers, b.launches, b.media,
   Array.isArray(b.ipCollabs) ? b.ipCollabs : [], abMktCampaigns()].forEach(function (list) {
    list.forEach(function (x) {
      if (x && x.status !== '已取消' && x.startDay > 0 && x.endDay >= x.startDay) out.push(x);
    });
  });
  return out;
}
function _abMktReserveWeight(day) {
  var w = 0;
  try {
    var m = GAME.state.member;
    var camps = m && m.layer && Array.isArray(m.layer.campaigns) ? m.layer.campaigns : [];
    if (camps.some(function (c) {
      return c && c.state === 'open' && day >= c.startDay && day <= c.settleDay;
    })) w += AB_MKT_PARAMS.memberReserve;
  } catch (e) {}
  try {
    var pf = GAME.state.platforms;
    var pc = pf && Array.isArray(pf.campaigns) ? pf.campaigns : [];
    pc.forEach(function (c) {
      if (c && c.status === '进行中' && day >= c.startDay && day <= c.endDay) {
        w += Math.min(0.15, Math.max(0, +c.boost || 0));
      }
    });
  } catch (e) {}
  return w;
}
function abMktReviewOf(item) {
  if (!item) return null;
  var all = _abMktAllMarketingItems();
  var baseRevDay = item.baseline ? (+item.baseline.dailyRevenue || 0) : 0;
  var baseOrdersDay = baseRevDay > 0 ? baseRevDay / ABTEST_PARAMS.fallbackTicket : 0;
  var attributedRevenue = 0, attributedOrders = 0, actualRevenue = 0, actualOrders = 0;
  var days = 0;
  (item.daily || []).forEach(function (d) {
    if (!d || d.day < item.startDay || d.day > item.endDay) return;
    days++;
    actualRevenue += +d.revenue || 0;
    actualOrders += +d.orders || 0;
    var denom = _abMktReserveWeight(d.day);
    all.forEach(function (x) {
      if (d.day >= x.startDay && d.day <= x.endDay) denom += Math.max(0, +x.traffic || 0);
    });
    var share = denom > 0 ? Math.max(0, +item.traffic || 0) / denom : 0;
    attributedRevenue += ((+d.revenue || 0) - baseRevDay) * share;
    attributedOrders += ((+d.orders || 0) - baseOrdersDay) * share;
  });
  var cost = _abMktItemNetCost(item);
  attributedRevenue = Math.round(attributedRevenue);
  attributedOrders = Math.round(attributedOrders);
  var roi = cost > 0 ? abR2(attributedRevenue / cost) : 0;
  var verdict = days === 0 ? '还没记上账，等投完再看'
    : roi >= 1.5 ? '这一场赚回来了，还多赚了一截'
    : roi >= 1 ? '这一场基本回本'
    : roi >= 0.5 ? '这一场没完全回本，下次收着点投'
    : '这一场亏了，下次先想清楚再投';
  var review = {
    days: days, cost: cost,
    actualRevenue: Math.round(actualRevenue), actualOrders: Math.round(actualOrders),
    baselineRevenue: Math.round(baseRevDay * days),
    attributedRevenue: attributedRevenue, attributedOrders: attributedOrders,
    roi: roi, net: attributedRevenue - cost, verdict: verdict,
  };
  if (item.forecast) {
    review.forecastVisits = item.forecast.visits;
    review.forecastRevenue = item.forecast.revenue;
    review.visitRate = item.forecast.visits > 0 ? abR2(attributedOrders / item.forecast.visits) : 0;
  }
  return review;
}
function abMktReviewList(limit) {
  var b = abBrandPeek();
  var rows = [];
  function push(list, labelOf) {
    list.forEach(function (x) {
      if (!x || x.status !== '已结束') return;
      rows.push({ id: x.id, label: labelOf(x), endDay: x.endDay, review: abMktReviewOf(x) });
    });
  }
  push(abMktCampaigns(), function (x) { return x.name; });
  push(b.promos, function (x) { return '「' + x.name + '」促销'; });
  push(b.media, function (x) { return '「' + x.name + '」宣传'; });
  push(b.collabs, function (x) { return '和「' + x.name + '」的联名'; });
  push(b.launches, function (x) { return '「' + x.dishName + '」发布会首周'; });
  push(b.endorsers, function (x) { return '「' + x.name + '」代言'; });
  push(Array.isArray(b.ipCollabs) ? b.ipCollabs : [], function (x) { return '「' + x.name + '」限定活动'; });
  rows.sort(function (a, c) { return c.endDay - a.endDay; });
  return rows.slice(0, limit || 6);
}
function abMktView() {
  var day = abDay();
  return {
    day: day,
    budget: abMktBudgetView(day),
    monthRange: abMktPeriodRange('month', day),
    quarterRange: abMktPeriodRange('quarter', day),
    campaigns: abMktCampaigns().map(function (x) {
      var copy = {};
      Object.keys(x).forEach(function (k) { if (k !== 'daily') copy[k] = x[k]; });
      copy.recordedDays = (x.daily || []).length;
      return copy;
    }),
    reviews: abMktReviewList(6),
  };
}

/* ================= 界面：预算排期卡 + 立项投放 + 活动复盘卡 =================
 * 文案只写店里世界的事：盘子多大、哪个渠道花了多少、预计多来多
 * 少客人、素材为什么被驳回、投完多卖了多少。 */
function _abMktBtn(act, arg, label, hot) {
  return '<button class="actBtn' + (hot ? '' : ' blue') + '" data-ab-mkt-act="' + act + '"' +
    (arg ? ' data-ab-mkt-arg="' + abEsc(arg) + '"' : '') + ' style="margin:4px 6px 0 0">' + label + '</button>';
}
function abMktPlanHTML() {
  var day = abDay();
  var view = abMktBudgetView(day);
  var h = '<div style="border-top:1px solid var(--line);margin-top:16px;padding-top:12px">';
  h += '<h4>这一期的钱怎么排</h4>';
  if (!view) {
    var mr = abMktPeriodRange('month', day);
    h += '<div style="font-size:12.5px;color:var(--mut);line-height:1.8">' +
      '还没定' + mr.label + '的营销盘子。先定个总数，再分到堂食引流、外卖曝光、团购、社媒、地推和品牌声量，' +
      '之后每场活动花哪一份的钱、还剩多少，都看得清清楚楚。</div><div>' +
      _abMktBtn('budget', 'month|30000', '本月盘子 ' + abMoney(30000)) +
      _abMktBtn('budget', 'month|60000', '本月盘子 ' + abMoney(60000), true) +
      _abMktBtn('budget', 'quarter|150000', '本季度盘子 ' + abMoney(150000)) + '</div>';
  } else {
    h += '<div style="font-size:12.5px;line-height:1.8">' + view.label + '盘子 ' + abMoney(view.total) +
      '，已花 ' + abMoney(view.spent) + '，还剩 ' + abMoney(view.remaining) + '。' + view.paceNote + '</div>';
    h += '<table style="width:100%;font-size:12.5px;border-collapse:collapse;margin-top:6px">' +
      '<tr><th style="text-align:left">渠道</th><th style="text-align:right">分到</th>' +
      '<th style="text-align:right">已花</th><th style="text-align:right">还剩</th></tr>' +
      view.rows.map(function (r) {
        return '<tr><td>' + r.name + '（' + Math.round(r.allocPct) + '%）</td>' +
          '<td style="text-align:right">' + abMoney(r.alloc) + '</td>' +
          '<td style="text-align:right">' + abMoney(r.spent) + '</td>' +
          '<td style="text-align:right' + (r.remaining < 0 ? ';color:#FF9D9D;font-weight:800' : '') + '">' +
          abMoney(r.remaining) + '</td></tr>';
      }).join('') + '</table><div>' +
      _abMktBtn('budget', 'month|60000', '改成本月盘子 ' + abMoney(60000)) +
      _abMktBtn('budget', 'quarter|150000', '改成本季度盘子 ' + abMoney(150000)) + '</div>';
  }
  /* 立项投放 */
  h += '<div style="font-size:13px;font-weight:900;margin-top:14px">立项投一场</div>' +
    '<div style="font-size:12.5px;color:var(--mut);line-height:1.8">' +
    '先立项算预估，素材过审再排期付钱；投完逐日对账，多来的客人只算一遍。</div>';
  AB_MKT_PARAMS.channelOrder.forEach(function (k) {
    var def = AB_MKT_PARAMS.channels[k];
    var pre = abMktCampaignPreview(k, { budget: 20000, days: 7 });
    h += '<div style="font-size:12.5px;line-height:1.8;margin-top:4px"><b>' + def.name + '</b>：' + def.desc + '。' +
      (pre.ok
        ? '投 ' + abMoney(20000) + '、7 天，预计约 ' + pre.forecast.exposure.toLocaleString() +
          ' 人看见、多来约 ' + pre.forecast.visits + ' 位客人、多卖约 ' + abMoney(pre.forecast.revenue) + '。'
        : abEsc(pre.reason)) + '</div>';
    if (pre.ok) h += '<div>' + _abMktBtn('create', k + '|20000|7', '立项投 7 天，预算 ' + abMoney(20000), true) +
      _abMktBtn('create', k + '|10000|7', '立项投 7 天，预算 ' + abMoney(10000)) + '</div>';
  });
  abMktCampaigns().filter(function (x) {
    return ['待素材审核', '素材被驳回', '已过审', '进行中'].indexOf(x.status) >= 0;
  }).forEach(function (x) {
    var state = x.status === '进行中'
      ? (day < x.startDay ? abFmtDate(x.startDay) + ' 开始投' : '还剩 ' + Math.max(0, x.endDay - day + 1) + ' 天')
      : x.status;
    h += '<div style="font-size:12.5px;line-height:1.8;margin-top:6px">· <b>' + abEsc(x.name) + '</b>（' + state +
      '，预算 ' + abMoney(x.budget) + '、投 ' + x.days + ' 天' +
      (x.forecast ? '，预计多来约 ' + x.forecast.visits + ' 位客人、多卖约 ' + abMoney(x.forecast.revenue) : '') + '）</div>';
    if (x.status === '待素材审核' || x.status === '素材被驳回') {
      if (x.reviewNote) h += '<div style="font-size:12.5px;color:#FF9D9D;line-height:1.8">' + abEsc(x.reviewNote) + '</div>';
      h += '<div>' + _abMktBtn('creativeOk', x.id, '用稳妥文案送审', true) +
        _abMktBtn('creativeBad', x.id, '用夸大文案送审') +
        _abMktBtn('cancel', x.id, '取消这一场') + '</div>';
    } else if (x.status === '已过审') {
      h += '<div>' + _abMktBtn('launch', x.id, '排期开投，花' + abMoney(x.budget), true) +
        _abMktBtn('cancel', x.id, '取消这一场') + '</div>';
    } else if (x.status === '进行中' && day < x.startDay) {
      h += '<div>' + _abMktBtn('cancel', x.id, '取消退八成') + '</div>';
    }
  });
  /* 复盘 */
  var reviews = abMktReviewList(6);
  h += '<div style="font-size:13px;font-weight:900;margin-top:14px">投完的账，复盘看看</div>';
  if (!reviews.length) {
    h += '<div style="font-size:12.5px;color:var(--mut);line-height:1.8">' +
      '还没有投完的活动。等一场投完，这里会算清花了多少、多来了多少客人、多卖的钱够不够回本。</div>';
  } else {
    reviews.forEach(function (r) {
      var v = r.review;
      h += '<div style="font-size:12.5px;line-height:1.8">· ' + abEsc(r.label) + '（' + abFmtDate(r.endDay) +
        ' 投完）：花了 ' + abMoney(v.cost) + '，多来的客人约 ' + v.attributedOrders +
        ' 单、多卖约 ' + abMoney(v.attributedRevenue) + '，' + v.verdict +
        (v.forecastVisits ? '。立项时预计多来约 ' + v.forecastVisits + ' 位客人，实际约 ' +
          v.attributedOrders + ' 位。' : '') + '</div>';
    });
    h += '<div style="font-size:12.5px;color:var(--mut);line-height:1.8">' +
      '多卖的那一截只算一遍：几场活动同一天在投，就按各自招客的份量分；会员发券、外卖做活动带来的客人，先给它们留一份，不算到营销头上。</div>';
  }
  h += '<div id="abMktMsg" style="font-size:12.5px;color:#7BC98F;font-weight:800;margin-top:10px"></div></div>';
  return h;
}
function abMktBindPlan(el, rerender) {
  if (!el || typeof el.querySelectorAll !== 'function') return;
  function say(text, bad) {
    var m = el.querySelector('#abMktMsg');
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
  el.querySelectorAll('[data-ab-mkt-act]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var act = btn.dataset.abMktAct;
      var arg = btn.dataset.abMktArg || '';
      var parts = arg.split('|');
      var r = null;
      if (act === 'budget') {
        if (!confirmDo('定这一期的营销盘子 ' + abMoney(+parts[1]) + '？定盘子不花钱，之后每场活动按渠道份额花。')) return;
        r = abMktSetBudget({ period: parts[0], total: +parts[1] });
      } else if (act === 'create') {
        r = abMktCreateCampaign(parts[0], { budget: +parts[1], days: +parts[2] });
      } else if (act === 'creativeOk' || act === 'creativeBad') {
        var item = _abBrandFind(abMktCampaigns(), arg);
        var def = item ? abMktChannelDef(item.mktChannel) : null;
        var text = act === 'creativeOk'
          ? '行无疆招牌菜现做现上桌，' + (def ? def.name : '') + '期间到店有惊喜，欢迎来尝。'
          : '行无疆全城第一、最好吃，不来吃就亏大了！';
        r = abMktReviewCreative(arg, text);
      } else if (act === 'launch') {
        var camp = _abBrandFind(abMktCampaigns(), arg);
        if (!camp) { say('这一场投放不在排期里了。', true); return; }
        var confirmed = _abMktConfirmKey === 'launch|' + arg;
        if (!confirmed && !confirmDo('排期开投「' + camp.name + '」，预算 ' + abMoney(camp.budget) +
          ' 现在付清，投 ' + camp.days + ' 天？')) return;
        r = abMktLaunchCampaign(arg, confirmed ? { founderConfirmed: true } : {});
        if (r && r.needFounderConfirm) _abMktConfirmKey = 'launch|' + arg;
        else _abMktConfirmKey = '';
      } else if (act === 'cancel') {
        if (!confirmDo('取消这一场投放？还没开投的预算退回八成，物料定金两成不退。')) return;
        r = abMktCancelCampaign(arg);
      }
      if (r && r.ok) refresh('办妥了，账记在下面。');
      else if (r) say(r.reason || '没能办成。', true);
    });
  });
}

/* —— 注册读口与动作（并入品牌营销既有入口，不另开部门） —— */
function abMktInstall() {
  try {
    if (typeof GAME === 'undefined' || !GAME) return false;
    if (GAME.sel && !GAME.sel.mktPlan) GAME.sel.mktPlan = abMktView;
    if (GAME.mut && GAME.mut.brand && !GAME.mut.brand.setBudget) {
      GAME.mut.brand.setBudget = abMktSetBudget;
      GAME.mut.brand.budgetView = abMktBudgetView;
      GAME.mut.brand.campaignPreview = abMktCampaignPreview;
      GAME.mut.brand.createCampaign = abMktCreateCampaign;
      GAME.mut.brand.reviewCreative = abMktReviewCreative;
      GAME.mut.brand.launchCampaign = abMktLaunchCampaign;
      GAME.mut.brand.cancelCampaign = abMktCancelCampaign;
      GAME.mut.brand.reviewOf = abMktReviewOf;
      GAME.mut.brand.reviewList = abMktReviewList;
      GAME.mut.brand.planView = abMktView;
    }
    return true;
  } catch (e) { return false; }
}
abMktInstall();


/* ================= v3.18 品牌联名限定活动：虚拟IP排期 =================
 * 和 v2.40 普通联名（茶饮/烘焙/便利站/商场，逐单分成）分开记账：
 * 这一档是跟动画/游戏/绘本里的虚拟角色联名，玩法按真实餐饮
 * 联名限定活动的样子走：
 *   · 先排期再送审：选IP、定开场日（提前 3/7/14 天排，素材和
 *     周边都要时间）、定天数与周边备货档；排期不花钱，素材送审
 *     过不了夸大说法就驳回改文案，过审才能付钱开场。
 *   · 授权费真扣现金：开场时授权费 + 限定周边备货费一次付清，
 *     过品牌声量份额与大事聚合门（与会员/外卖/营销同一口径），
 *     被拦一分不动。周边随联名套餐赠送、不另卖钱，免得和门店
 *     营收算两遍；备多了活动结束剩下的印着IP不能再用，作废
 *     多少钱在复盘里明说。
 *   · 限定周边/暗号日：周边逐日按门店真实单量消化（暗号日那天
 *     对暗号多送一截、客人也多来一截），库存剩多少看得见。
 *   · 翻车风险明说：IP调性与店里客人越不合，越容易被议论
 *     「硬凑」；翻车后剩下的日子招客打对折、周边也送不动，
 *     口碑跟着受损。判定按日+活动定种子，快进与逐日一致。
 *   · 增量只算一遍：招客只乘 abBrandTrafficFactor 这一处既有
 *     来客入口、总封顶不变；复盘走 abMktReviewOf 同一本归因账，
 *     同一天会员发券、外卖做活动先给它们留份额，不重复算。
 * 状态挂 abtest.brand.ipCollabs，随存档整体克隆；旧档没有此键
 * 只读空视图、客流恒 1、开局零变化；坏数据清洗只认白名单
 * IP/状态、数值收回界内、原型键不进账。
 */
var AB_IP_PARAMS = {
  ips: {
    xingtu: { key: 'xingtu', name: '星兔漫游记', kind: '动画', fee: 80000, traffic: 0.10,
      fit: 0.85, seg: 'student', segDelta: 2, merchName: '星兔杯套与徽章', code: '星兔喊你吃饭',
      desc: '太空兔子的动画，年轻人追得紧，杯套徽章随套餐送' },
    jianghu: { key: 'jianghu', name: '江湖食客传', kind: '国风游戏', fee: 120000, traffic: 0.12,
      fit: 0.70, seg: 'office', segDelta: 1, merchName: '江湖侠客立牌', code: '江湖人先吃饭',
      desc: '国风武侠游戏，声量最大，可店里客人跟江湖气不算太合' },
    miaozhanggui: { key: 'miaozhanggui', name: '喵掌柜日记', kind: '绘本', fee: 50000, traffic: 0.07,
      fit: 0.95, seg: 'family', segDelta: 2, merchName: '喵掌柜贴纸与餐垫', code: '喵掌柜上菜啦',
      desc: '开饭馆的猫掌柜绘本，跟吃饭这件事最贴，带孩子的家庭最喜欢' },
  },
  days: [7, 14],
  offsets: [3, 7, 14],          // 提前几天排期：素材送审与周边备货都要时间
  merchTiers: {
    lean:   { key: 'lean',   name: '少备一点', perStoreDay: 12 },
    normal: { key: 'normal', name: '照常备',   perStoreDay: 25 },
    big:    { key: 'big',    name: '多备一点', perStoreDay: 45 },
  },
  merchUnitCost: 6,             // 每份周边成本（随套餐赠送，不另卖钱）
  attachRate: 0.08,             // 每日单量里约八成客人带走一份周边
  codeTraffic: 0.04,            // 暗号日多招的那一截（内部计量，不进界面）
  codeDigestMult: 1.5,          // 暗号日周边多送一半
  flopDigestMult: 0.5,          // 翻车后周边送不动，只剩一半速度
  flopDailyBase: 0.06,          // 调性越不合，逐日翻车机会越大
  cancelLicenseRefundRate: 0.8, // 未开场取消：授权费退八成，周边已印IP不退
  historyCap: 24,
};
function abIpDef(key) {
  return (typeof key === 'string' && Object.prototype.hasOwnProperty.call(AB_IP_PARAMS.ips, key))
    ? AB_IP_PARAMS.ips[key] : null;
}
function _abIpTier(key) {
  return (typeof key === 'string' && Object.prototype.hasOwnProperty.call(AB_IP_PARAMS.merchTiers, key))
    ? AB_IP_PARAMS.merchTiers[key] : AB_IP_PARAMS.merchTiers.normal;
}
/* 调性合不合直接写进招客与翻车机会：合的招得满，不合的先打折、
 * 还容易被议论。开场前预览就把这话说在前面，不藏着。 */
function _abIpTrafficOf(def) {
  return Math.round(def.traffic * (0.7 + 0.3 * def.fit) * 10000) / 10000;
}
function _abIpFlopDaily(def) {
  return Math.round((1 - def.fit) * AB_IP_PARAMS.flopDailyBase * 10000) / 10000;
}

/* —— 状态清洗：只认白名单、数值收回界内、原型键不进账 —— */
function _abIpNormalize(b) {
  if (!Array.isArray(b.ipCollabs)) { b.ipCollabs = []; return b.ipCollabs; }
  var statusOk = ['待素材审核', '素材被驳回', '已过审', '进行中', '已结束', '已取消'];
  b.ipCollabs = b.ipCollabs.filter(function (x) {
    return x && typeof x === 'object' && abIpDef(x.ipKey);
  }).slice(-AB_IP_PARAMS.historyCap).map(function (x) {
    var def = abIpDef(x.ipKey);
    var seenDay = Object.create(null);
    var daily = Array.isArray(x.daily) ? x.daily.filter(function (d) {
        if (!d || typeof d !== 'object') return false;
        var dd = Math.round(_abMktClamp(d.day, 1, 36500));
        if (seenDay[dd]) return false; /* 同一天只记一笔账 */
        seenDay[dd] = true;
        return true;
      })
      .slice(-40).map(function (d) {
        return { day: Math.round(_abMktClamp(d.day, 1, 36500)),
          orders: Math.round(_abMktClamp(d.orders, 0, 1e7)),
          revenue: abR2(_abMktClamp(d.revenue, 0, 1e9)),
          source: d.source === 'dayStats' || d.source === 'mixed' ? d.source : 'store-snapshot' };
      }) : [];
    var daysOk = AB_IP_PARAMS.days.indexOf(Math.round(_abMktClamp(x.days, 1, 30))) >= 0
      ? Math.round(_abMktClamp(x.days, 1, 30)) : 7;
    var startOk = Math.round(_abMktClamp(x.startDay, 0, 36500));
    var tierOk = _abIpTier(x.merchTier);
    var stockOk = Math.round(_abMktClamp(x.merchStock, 0,
      tierOk.perStoreDay * 200 * daysOk));
    var clean = {
      id: String(x.id || '').slice(0, 40), ipKey: def.key, name: def.name, kind: def.kind,
      status: statusOk.indexOf(x.status) >= 0 ? x.status : '已取消',
      days: daysOk,
      startOffset: Math.round(_abMktClamp(x.startOffset, 0, 30)),
      startDay: startOk,
      endDay: startOk + daysOk - 1, /* 档期只认排期天数，坏档拉不长 */
      codeDay: startOk + Math.floor(daysOk / 2),
      code: def.code, merchName: def.merchName, merchTier: tierOk.key,
      licenseFee: def.fee, /* 授权费只认名册，改成零也不能白办 */
      merchStock: stockOk,
      merchCost: stockOk * AB_IP_PARAMS.merchUnitCost,
      merchGiven: Math.round(_abMktClamp(x.merchGiven, 0, 1e7)),
      merchLeft: Math.round(_abMktClamp(x.merchLeft, 0, 1e7)),
      merchWaste: Math.round(_abMktClamp(x.merchWaste, 0, 1e7)),
      cost: (x.status === '进行中' || x.status === '已结束'
          || (x.status === '已取消' && _abMktClamp(x.cost, 0, 1e7) > 0))
        ? def.fee + stockOk * AB_IP_PARAMS.merchUnitCost : 0,
      refund: Math.round(_abMktClamp(x.refund, 0,
        Math.round(def.fee * AB_IP_PARAMS.cancelLicenseRefundRate))),
      traffic: _abIpTrafficOf(def), /* 招客只认名册调性，坏档抬不高 */
      codeTraffic: AB_IP_PARAMS.codeTraffic,
      /* 开场印象只给一次：旧档没这格的按已给过算，不重复补 */
      impulseGiven: typeof x.impulseGiven === 'boolean' ? x.impulseGiven
        : x.status !== '待素材审核' && x.status !== '素材被驳回'
          && x.status !== '已过审',
      flop: !!x.flop,
      flopDay: Math.round(_abMktClamp(x.flopDay, 0, 36500)),
      creative: String(x.creative || '').slice(0, 120),
      reviewNote: String(x.reviewNote || '').slice(0, 160),
      baseline: (x.baseline && typeof x.baseline === 'object')
        ? { stores: Math.round(_abMktClamp(x.baseline.stores, 0, 10000)),
            dailyRevenue: abR2(_abMktClamp(x.baseline.dailyRevenue, 0, 1e9)) } : null,
      daily: daily,
      summary: (x.summary && typeof x.summary === 'object') ? x.summary : null,
      review: (x.review && typeof x.review === 'object') ? x.review : null,
      createdDay: Math.round(_abMktClamp(x.createdDay, 0, 36500)),
    };
    if (clean.merchGiven > clean.merchStock) clean.merchGiven = clean.merchStock;
    clean.merchLeft = Math.max(0, clean.merchStock - clean.merchGiven);
    Object.keys(x).forEach(function (k) { if (!(k in clean)) delete x[k]; });
    Object.keys(clean).forEach(function (k) { x[k] = clean[k]; });
    return x;
  });
  return b.ipCollabs;
}
function abIpList() {
  var b = abBrandPeek();
  return Array.isArray(b.ipCollabs) ? b.ipCollabs : [];
}
function _abIpStateList() {
  var b = abBrandState();
  if (!Array.isArray(b.ipCollabs)) b.ipCollabs = [];
  return b.ipCollabs;
}

/* —— 排期预览：授权费、周边备货、预计多来多少客人、翻车话说在前面 —— */
function abIpPreview(ipKey, opts) {
  opts = (opts && typeof opts === 'object' && !Array.isArray(opts)) ? opts : {};
  var def = abIpDef(ipKey);
  var day = abDay();
  var days = AB_IP_PARAMS.days.indexOf(+opts.days) >= 0 ? +opts.days : 7;
  var offset = AB_IP_PARAMS.offsets.indexOf(+opts.startOffset) >= 0 ? +opts.startOffset : 7;
  var tier = _abIpTier(opts.merchTier);
  var base = { ipKey: ipKey, days: days, startOffset: offset, merchTier: tier.key,
    startDay: day + offset, endDay: day + offset + days - 1, cash: abCash() };
  if (!def) { base.ok = false; base.reason = '先选一个想联名的角色，再排期。'; return base; }
  base.name = def.name;
  base.codeDay = base.startDay + Math.floor(days / 2);
  base.code = def.code;
  var stores = abEligibleStores().length;
  if (!stores) { base.ok = false; base.reason = '还没有营业中的门店，联名没地方办。'; return base; }
  var dup = abIpList().some(function (x) {
    return x.ipKey === ipKey && ['待素材审核', '素材被驳回', '已过审', '进行中'].indexOf(x.status) >= 0;
  });
  if (dup) {
    base.ok = false;
    base.reason = '「' + def.name + '」已经排上了，同一角色别叠着办，先把这一场办完看复盘。';
    return base;
  }
  var overlap = abIpList().some(function (x) {
    return x.status !== '已取消' && x.startDay > 0 &&
      base.startDay <= x.endDay && base.endDay >= x.startDay;
  });
  if (overlap) {
    base.ok = false;
    base.reason = '那几天已经排了另一场限定活动，两场撞在一起客人记不住、店里也忙不过来，换个日子。';
    return base;
  }
  base.stores = stores;
  base.licenseFee = def.fee;
  base.merchStock = tier.perStoreDay * stores * days;
  base.merchCost = base.merchStock * AB_IP_PARAMS.merchUnitCost;
  base.cost = base.licenseFee + base.merchCost;
  base.traffic = _abIpTrafficOf(def);
  base.flopDaily = _abIpFlopDaily(def);
  base.fitNote = def.fit >= 0.9 ? '调性和店里客人很合，翻车的机会小。'
    : def.fit >= 0.8 ? '调性和店里客人比较合，偶尔有人议论也压得住。'
    : '调性和店里客人不太合，声量大，可容易被议论是硬凑，翻车后招客打对折、周边也送不动。';
  var baseline = abBrandBaseline();
  var baseOrdersDay = baseline.dailyRevenue > 0 ? baseline.dailyRevenue / ABTEST_PARAMS.fallbackTicket : 0;
  base.baseline = baseline;
  base.forecastVisits = Math.round(baseOrdersDay * days * base.traffic +
    baseOrdersDay * AB_IP_PARAMS.codeTraffic);
  base.forecastRevenue = Math.round(base.forecastVisits * ABTEST_PARAMS.fallbackTicket);
  base.forecastMerchGiven = Math.min(base.merchStock,
    Math.round(baseOrdersDay * days * AB_IP_PARAMS.attachRate));
  if (base.cash < base.cost) {
    base.ok = false;
    base.reason = '手头现金 ' + abMoney(base.cash) + '，还差 ' + abMoney(base.cost - base.cash) +
      '，不够付「' + def.name + '」的授权费加周边备货 ' + abMoney(base.cost) + '。';
    return base;
  }
  base.ok = true; base.reason = '';
  return base;
}
/* 排期：先占日子、送素材，不花钱；付钱在过审开场时 */
function abIpSchedule(ipKey, opts) {
  var pre = abIpPreview(ipKey, opts);
  if (!pre.ok) return { ok: false, reason: pre.reason };
  var def = abIpDef(ipKey);
  var b = abBrandState();
  var list = _abIpStateList();
  b.seq++;
  var item = { id: 'ip' + b.seq, ipKey: ipKey, name: def.name, kind: def.kind,
    status: '待素材审核', days: pre.days, startOffset: pre.startOffset,
    startDay: pre.startDay, endDay: pre.endDay, codeDay: pre.codeDay, code: def.code,
    merchName: def.merchName, merchTier: pre.merchTier,
    licenseFee: pre.licenseFee, merchStock: pre.merchStock, merchCost: pre.merchCost,
    merchGiven: 0, merchLeft: pre.merchStock, merchWaste: 0,
    cost: 0, refund: 0, traffic: pre.traffic, codeTraffic: AB_IP_PARAMS.codeTraffic,
    flop: false, flopDay: 0, impulseGiven: false, creative: '', reviewNote: '',
    baseline: pre.baseline, daily: [], summary: null, review: null, createdDay: abDay() };
  list.push(item);
  if (list.length > AB_IP_PARAMS.historyCap) list.splice(0, list.length - AB_IP_PARAMS.historyCap);
  abBrandLog(b, abDay(), '排上「' + def.name + '」限定活动：' + abFmtDate(item.startDay) + ' 开场、办 ' +
    item.days + ' 天，授权费加周边备货约 ' + abMoney(pre.cost) + '，素材过审才付钱。' + pre.fitNote);
  abBrandEmit('ipSchedule');
  return { ok: true, campaign: item, preview: pre };
}
/* 素材送审：夸大说法一律驳回，改完再送（与立项投放同一把尺） */
function abIpReviewCreative(id, creative) {
  var item = _abBrandFind(abIpList(), id);
  if (!item) return { ok: false, reason: '这一场限定活动不在排期里了。' };
  if (['待素材审核', '素材被驳回'].indexOf(item.status) < 0) {
    return { ok: false, reason: '这一场的素材已经审过了，不用再送。' };
  }
  var text = String(creative == null ? '' : creative).trim().slice(0, 120);
  if (text.length < 6) {
    return { ok: false, reason: '素材文案太短了，客人看不出和谁联名、送什么，写清楚再送审。' };
  }
  var hit = AB_MKT_PARAMS.bannedClaims.filter(function (w) { return text.indexOf(w) >= 0; })[0];
  item.creative = text;
  var b = abBrandState();
  if (hit) {
    item.status = '素材被驳回';
    item.reviewNote = '文案里有「' + hit + '」这类夸大说法，投出去容易被投诉、被平台下架，改成实实在在的说法再送。';
    abBrandLog(b, abDay(), '「' + item.name + '」限定活动素材被驳回：' + item.reviewNote);
    abBrandEmit('ipCreative');
    return { ok: false, rejected: true, campaign: item, reason: item.reviewNote };
  }
  item.status = '已过审';
  item.reviewNote = '素材过审，可以付授权费开场了。';
  abBrandLog(b, abDay(), '「' + item.name + '」限定活动素材过审：「' + text + '」。');
  abBrandEmit('ipCreative');
  return { ok: true, campaign: item };
}
/* 开场付钱：授权费 + 周边备货一次付清，过品牌声量份额与大事门 */
function abIpLaunch(id, opts) {
  opts = (opts && typeof opts === 'object' && !Array.isArray(opts)) ? opts : {};
  var item = _abBrandFind(abIpList(), id);
  if (!item) return { ok: false, reason: '这一场限定活动不在排期里了。' };
  if (item.status !== '已过审') {
    return { ok: false, reason: '素材还没过审，先送审、改好文案再付授权费开场。' };
  }
  var total = item.licenseFee + item.merchCost;
  var day0 = abDay();
  if (day0 >= item.startDay) {
    /* 迟付顺延先看撞不撞已排的另一场，撞了付钱前拒绝、零副作用 */
    var newStart = day0 + 1, newEnd = newStart + item.days - 1;
    var clash = abIpList().some(function (x) {
      return x !== item && x.status !== '已取消' && x.status !== '已结束'
        && newStart <= x.endDay && newEnd >= x.startDay;
    });
    if (clash) {
      return { ok: false, reason: '这一场排的日子已经过了，顺延开场会撞上另一场'
        + '限定活动，两场撞在一起客人记不住。先取消这一场，换个日子重新排。' };
    }
  }
  if (abCash() < total) {
    return { ok: false, reason: '手头现金 ' + abMoney(abCash()) + '，还差 ' + abMoney(total - abCash()) +
      '，不够付授权费加周边备货 ' + abMoney(total) + '。' };
  }
  var guard = abMktSpendGuard(opts, total, 'brand', '办「' + item.name + '」限定活动');
  if (guard) return guard;
  if (!abSpend(total, '「' + item.name + '」联名授权费 ' + abMoney(item.licenseFee) +
      ' 加限定周边备货 ' + abMoney(item.merchCost) + '（' + item.days + ' 天，周边随套餐赠送）')) {
    return { ok: false, reason: '手头现金不够付授权费加周边备货 ' + abMoney(total) + '。' };
  }
  var day = abDay();
  if (day >= item.startDay) { // 排期日子已过才付钱：顺延到明天开场，天数不变
    item.startDay = day + 1;
    item.endDay = item.startDay + item.days - 1;
    item.codeDay = item.startDay + Math.floor(item.days / 2);
  }
  item.cost = total;
  item.baseline = abBrandBaseline();
  item.status = '进行中';
  /* 客人印象开场那天才给（日推进里只给一次）：付了钱又取消的
   * 不给印象，反复排期取消刷不出声望。 */
  var b = abBrandState();
  abBrandLog(b, day, '「' + item.name + '」限定活动定下来了：授权费加周边备货 ' + abMoney(total) +
    ' 已付清，' + abFmtDate(item.startDay) + ' 开场，暗号日是 ' + abFmtDate(item.codeDay) +
    '，对暗号「' + item.code + '」多送一份' + item.merchName + '。');
  abBrandFeed('「' + item.name + '」限定活动' + abFmtDate(item.startDay) + ' 开场，' +
    abFmtDate(item.codeDay) + ' 是暗号日。');
  abBrandEmit('ipLaunch');
  return { ok: true, campaign: item, cost: total };
}
function abIpCancel(id) {
  var item = _abBrandFind(abIpList(), id);
  if (!item || ['待素材审核', '素材被驳回', '已过审', '进行中'].indexOf(item.status) < 0) {
    return { ok: false, reason: '这一场限定活动已经不在排期里了。' };
  }
  if (item.status === '进行中' && abDay() >= item.startDay) {
    return { ok: false, reason: '这一场已经开场了，授权费和周边都花出去了，停不下来。' };
  }
  /* 未付钱取消不花钱；已付未开场：授权费退八成，周边印了IP退不了 */
  var refund = item.cost > 0 ? Math.round(item.licenseFee * AB_IP_PARAMS.cancelLicenseRefundRate) : 0;
  if (refund > 0 && !abBrandEarn(refund, '取消「' + item.name + '」限定活动退回授权费八成（周边已备货不退）')) {
    return { ok: false, reason: '退款没到账，这一场先不取消。' };
  }
  item.status = '已取消';
  item.refund = refund;
  var b = abBrandState();
  abBrandLog(b, abDay(), '取消了「' + item.name + '」限定活动' +
    (refund ? '，授权费退回 ' + abMoney(refund) + '，备好的周边作废。' : '，还没花钱。'));
  abBrandEmit('ipCancel');
  return { ok: true, campaign: item, refund: refund };
}

/* —— 逐日：周边按真实单量消化，暗号日多送、翻车后送不动 —— */
function _abIpDigestDay(b, item, day, actual) {
  if (!actual || day < item.startDay || day > item.endDay) return 0;
  var mult = day === item.codeDay && !item.flop ? AB_IP_PARAMS.codeDigestMult
    : item.flop ? AB_IP_PARAMS.flopDigestMult : 1;
  var want = Math.round((+actual.orders || 0) * AB_IP_PARAMS.attachRate * mult);
  var give = Math.max(0, Math.min(item.merchLeft, want));
  item.merchGiven += give;
  item.merchLeft = Math.max(0, item.merchStock - item.merchGiven);
  if (day === item.codeDay && give > 0) {
    abBrandLog(b, day, '「' + item.name + '」暗号日：对暗号「' + item.code + '」的客人不少，' +
      item.merchName + '送出 ' + give + ' 份，还剩 ' + item.merchLeft + ' 份。');
  }
  if (item.merchLeft === 0 && day < item.endDay) {
    abBrandLog(b, day, '「' + item.name + '」的' + item.merchName + '送完了，后面来的客人只能看海报，店员得好好解释。');
  }
  return give;
}
/* 开场印象：活动真开场那天给一次，付钱未开场取消的不给。 */
function _abIpStartImpulse(b, item, day) {
  var def = abIpDef(item.ipKey);
  item.impulseGiven = true;
  if (def) abBrandImpulse(def.seg, def.segDelta);
  abBrandLog(b, day, '「' + item.name + '」限定活动开场了，'
    + item.merchName + '随套餐送，暗号日是' + abFmtDate(item.codeDay) + '。');
}
/* 翻车：调性不合被议论硬凑；招客打对折在来客入口算，这里记账与口碑 */
function _abIpFlopCheck(b, item, day) {
  if (day < item.startDay || day > item.endDay) return false;
  var def = abIpDef(item.ipKey);
  if (!def) return false;
  if (abBrandSeedRand(day, 'ipFlop|' + item.id) >= _abIpFlopDaily(def)) return false;
  item.flop = true;
  item.flopDay = day;
  abBrandImpulse(def.seg, -2);
  abBrandLog(b, day, '「' + item.name + '」限定活动翻车了：客人议论说和店里不搭、硬凑热闹，' +
    '后面几天来客明显少了，' + item.merchName + '也送不动。');
  abBrandFeed('「' + item.name + '」限定活动被议论硬凑，店里先低调把剩下的日子办完。');
  abBrandEmit('ipFlop');
  return true;
}
/* 收尾：周边剩多少作废多少钱、投入产出复盘，明说不藏 */
function _abIpCloseOut(b, item, day) {
  item.merchWaste = Math.max(0, item.merchLeft) * AB_IP_PARAMS.merchUnitCost;
  if (item.summary) {
    item.summary.merchGiven = item.merchGiven;
    item.summary.merchLeft = item.merchLeft;
    item.summary.merchWaste = item.merchWaste;
    item.summary.flop = item.flop;
  }
  var v = item.review;
  abBrandLog(b, day, '「' + item.name + '」限定活动复盘：授权费加周边一共花了 ' + abMoney(item.cost) +
    '，周边送出 ' + item.merchGiven + ' 份、剩 ' + item.merchLeft + ' 份作废（值 ' +
    abMoney(item.merchWaste) + '）' +
    (item.flop ? '，中途翻过车' : '') +
    (v ? '；多来的客人约 ' + v.attributedOrders + ' 单、多卖约 ' + abMoney(v.attributedRevenue) +
      '，' + v.verdict + '。' : '。'));
  abBrandFeed('「' + item.name + '」限定活动办完了，复盘账记好了。');
  abBrandEmit('ipClose');
}

/* —— 读口：排期与倒计时 —— */
function abIpView() {
  var day = abDay();
  return {
    day: day,
    campaigns: abIpList().map(function (x) {
      var copy = {};
      Object.keys(x).forEach(function (k) { if (k !== 'daily') copy[k] = x[k]; });
      copy.recordedDays = (x.daily || []).length;
      copy.active = x.status === '进行中' && day >= x.startDay && day <= x.endDay;
      copy.daysToStart = x.status !== '已结束' && x.status !== '已取消'
        ? Math.max(0, x.startDay - day) : 0;
      copy.daysLeft = x.status === '进行中' ? Math.max(0, x.endDay - day + 1) : 0;
      copy.isCodeDay = x.status === '进行中' && day === x.codeDay;
      copy.heat = abIpHeatView(x, day);
      if (x.status === '已结束' && !copy.review && typeof abMktReviewOf === 'function') {
        try { copy.review = abMktReviewOf(x); } catch (e) {}
      }
      return copy;
    }),
  };
}

/* ================= 界面：限定活动排期 + 日历条（本版 UI 交互） =================
 * 日历条把往后两周摊开：哪天开场、哪天暗号日、哪天收尾一眼看清，
 * 徽标写还有几天开场/还剩几天。文案只写店里世界的事。 */
function _abIpBtn(act, arg, label, hot) {
  return '<button class="actBtn' + (hot ? '' : ' blue') + '" data-ab-ip-act="' + act + '"' +
    (arg ? ' data-ab-ip-arg="' + abEsc(arg) + '"' : '') + ' style="margin:4px 6px 0 0">' + label + '</button>';
}
function _abIpBadge(x, day) {
  var text = null, color = '#7BC98F';
  if (x.status === '进行中' && day === x.codeDay && !x.flop) { text = '今天暗号日'; color = '#F5C86B'; }
  else if (x.status === '进行中' && day >= x.startDay) text = '还剩 ' + Math.max(0, x.endDay - day + 1) + ' 天';
  else if (x.status === '进行中' || x.status === '已过审') { text = '还有 ' + Math.max(0, x.startDay - day) + ' 天开场'; color = '#F5C86B'; }
  else if (x.status === '待素材审核' || x.status === '素材被驳回') { text = x.status; color = '#FF9D9D'; }
  if (!text) return '';
  return ' <span style="display:inline-block;padding:1px 8px;border:1px solid ' + color +
    ';border-radius:999px;color:' + color + ';font-size:11.5px;font-weight:800">' + text + '</span>';
}
/* —— v3.21 联名热度咬合来客：周边送得越快，排队晒图的人
 * 越多，又带进来一截新客。热度只读周边实账（已送/备货
 * 节奏），只乘进 abBrandTrafficFactor 这一处既有来客
 * 入口、与促销联名投放共用总封顶，风波时同打对折；
 * 不另扣钱、不另记营收，同一批客人只算一遍。开场头
 * 一天、没排期、翻了车、周边照常送，热度恒为 0，
 * 开局与旧档零变化。周边提前送完热度只剩一半：客人
 * 扑空，排队的人散得快。 */
function abIpHeatView(x, day) {
  var view = { pace: 0, bonus: 0, label: '还没热起来', text: '',
    given: 0, stock: 0, left: 0, soldOut: false };
  if (!x || typeof x !== 'object' || x.status !== '进行中' || x.flop) return view;
  if (typeof day !== 'number' || !isFinite(day)) day = abDay();
  var stock = Math.max(0, +x.merchStock || 0);
  var days = Math.max(0, Math.round(+x.days || 0));
  var start = +x.startDay || 0, end = +x.endDay || 0;
  view.stock = stock;
  view.given = Math.max(0, Math.min(stock, +x.merchGiven || 0));
  view.left = Math.max(0, stock - view.given);
  if (!stock || !days || day < start || day > end) return view;
  var elapsed = day - start;
  if (elapsed <= 0) {
    view.label = '开场头一天';
    view.text = '周边备了 ' + stock + ' 份，送得快不快，明天就看得出热不热。';
    return view;
  }
  var expected = stock * elapsed / days;
  view.pace = expected > 0 ? Math.round(view.given / expected * 10000) / 10000 : 0;
  view.soldOut = view.left <= 0 && day < end;
  var bonus = Math.max(0, Math.min(0.02, (view.pace - 1.3) * 0.04));
  if (view.soldOut) bonus *= 0.5;
  view.bonus = Math.round(bonus * 10000) / 10000;
  var pacePct = Math.round((view.pace - 1) * 100);
  if (view.bonus >= 0.015) view.label = '排队晒图，热得很';
  else if (view.bonus > 0) view.label = '热起来了';
  else if (view.pace >= 1.05) view.label = '送得比备货快';
  else view.label = '照常送着';
  if (view.bonus > 0) {
    view.text = '周边已送 ' + view.given + '/' + stock + ' 份，比备货节奏快约 ' +
      pacePct + '%，门口排队晒图的人又带进来一截，今天来客多约 ' +
      (Math.round(view.bonus * 1000) / 10) + '%。' +
      (view.soldOut ? '周边已经送完了，后面来的客人只能看海报，热度只剩一半，店员得好好解释。' : '');
  } else {
    view.text = '周边已送 ' + view.given + '/' + stock + ' 份' +
      (pacePct > 0 ? '，比备货节奏快约 ' + pacePct + '%，' : '，') +
      '还没热到能带新客进门，照常把剩下的日子办好。';
  }
  return view;
}
function abIpHeatBonus(x, day) {
  return abIpHeatView(x, day).bonus;
}
function abIpHeatHTML(x, day) {
  var heat = abIpHeatView(x, day);
  if (!heat.text) return '';
  var width = Math.max(2, Math.min(100, Math.round(heat.pace / 2 * 100)));
  return '<div class="ipHeat321" role="status" aria-label="联名热度：' +
    abEsc(heat.label) + '"><span class="ipHeat321-bar" aria-hidden="true">' +
    '<i style="width:' + width + '%"></i></span>' +
    '<span class="ipHeat321-txt"><b>' + abEsc(heat.label) + '</b> · ' +
    abEsc(heat.text) + '</span></div>';
}
function abIpCalendarHTML() {
  var day = abDay();
  var items = abIpList().filter(function (x) {
    return ['待素材审核', '素材被驳回', '已过审', '进行中'].indexOf(x.status) >= 0;
  });
  var h = '<div style="display:flex;gap:4px;flex-wrap:wrap;margin-top:8px" aria-label="限定活动排期日历">';
  for (var i = 0; i < 14; i++) {
    var d = day + i;
    var dt = _abMktDateOf(d);
    var hit = null, isCode = false;
    items.forEach(function (x) {
      if (d >= x.startDay && d <= x.endDay) { hit = x; if (d === x.codeDay) isCode = true; }
    });
    var bg = isCode ? '#F5C86B' : hit ? 'rgba(123,201,143,.28)' : 'transparent';
    var fg = isCode ? '#231a05' : 'var(--mut)';
    h += '<div style="min-width:44px;text-align:center;padding:4px 2px;border:1px solid var(--line);' +
      'border-radius:8px;background:' + bg + ';color:' + fg + ';font-size:11px;line-height:1.5">' +
      (i === 0 ? '今天<br>' : '') + (dt.getMonth() + 1) + '月' + dt.getDate() + '日' +
      (hit ? '<br><b>' + abEsc(hit.name) + '</b>' + (isCode ? '<br>暗号日' : '') : '') + '</div>';
  }
  return h + '</div>';
}
function abIpCenterHTML() {
  var day = abDay();
  var h = '<div style="border-top:1px solid var(--line);margin-top:16px;padding-top:12px">';
  h += '<h4>和虚拟角色联名，办限定活动</h4>';
  h += '<div style="font-size:12.5px;color:var(--mut);line-height:1.8">' +
    '先排期、素材过审，再付授权费开场。限定周边随套餐送、备多了剩下的作废；' +
    '暗号日对暗号多送一份。调性和店里客人越不合，越容易被议论硬凑、翻车后招客打对折。</div>';
  h += abIpCalendarHTML();
  Object.keys(AB_IP_PARAMS.ips).forEach(function (key) {
    var def = AB_IP_PARAMS.ips[key];
    var pre = abIpPreview(key, { days: 7, startOffset: 7, merchTier: 'normal' });
    h += '<div style="font-size:12.5px;line-height:1.8;margin-top:6px"><b>' + def.name + '</b>（' + def.kind +
      '）：' + def.desc + '。授权费 ' + abMoney(def.fee) + '，周边是' + def.merchName + '。' +
      (pre.ok
        ? abFmtDate(pre.startDay) + ' 开场办 7 天，授权费加周边备货约 ' + abMoney(pre.cost) +
          '，预计多来约 ' + pre.forecastVisits + ' 位客人、多卖约 ' + abMoney(pre.forecastRevenue) +
          '，周边备 ' + pre.merchStock + ' 份预计送出约 ' + pre.forecastMerchGiven + ' 份。' + pre.fitNote
        : abEsc(pre.reason)) + '</div>';
    if (pre.ok) {
      h += '<div>' + _abIpBtn('schedule', key + '|7|7|normal', '排期：7 天后开场办 7 天', true) +
        _abIpBtn('schedule', key + '|14|7|normal', '排期：7 天后开场办 14 天') +
        _abIpBtn('schedule', key + '|7|3|lean', '排期：3 天后开场，周边少备') + '</div>';
    }
  });
  abIpList().filter(function (x) {
    return ['待素材审核', '素材被驳回', '已过审', '进行中'].indexOf(x.status) >= 0;
  }).forEach(function (x) {
    h += '<div style="font-size:12.5px;line-height:1.8;margin-top:6px">· <b>' + abEsc(x.name) + '</b>限定活动' +
      _abIpBadge(x, day) + '（' + abFmtDate(x.startDay) + ' 到 ' + abFmtDate(x.endDay) +
      '，暗号日 ' + abFmtDate(x.codeDay) + ' 对暗号「' + abEsc(x.code) + '」；' +
      (x.cost > 0
        ? '已花 ' + abMoney(x.cost) + '，周边送出 ' + x.merchGiven + ' 份、还剩 ' + x.merchLeft + ' 份'
        : '授权费加周边约 ' + abMoney(x.licenseFee + x.merchCost) + '，还没付') +
      (x.flop ? '；已经翻车了，后面招客打对折' : '') + '）</div>' +
      (x.status === '进行中' ? abIpHeatHTML(x, day) : '');
    if (x.status === '待素材审核' || x.status === '素材被驳回') {
      if (x.reviewNote) h += '<div style="font-size:12.5px;color:#FF9D9D;line-height:1.8">' + abEsc(x.reviewNote) + '</div>';
      h += '<div>' + _abIpBtn('creativeOk', x.id, '用稳妥文案送审', true) +
        _abIpBtn('creativeBad', x.id, '用夸大文案送审') +
        _abIpBtn('cancel', x.id, '取消排期') + '</div>';
    } else if (x.status === '已过审') {
      h += '<div>' + _abIpBtn('launch', x.id,
        '付授权费开场，花' + abMoney(x.licenseFee + x.merchCost), true) +
        _abIpBtn('cancel', x.id, '取消排期') + '</div>';
    } else if (x.status === '进行中' && day < x.startDay) {
      h += '<div>' + _abIpBtn('cancel', x.id, '取消，授权费退八成、周边作废') + '</div>';
    }
  });
  var done = abIpList().filter(function (x) { return x.status === '已结束'; }).slice(-3).reverse();
  done.forEach(function (x) {
    var v = x.review || (typeof abMktReviewOf === 'function' ? abMktReviewOf(x) : null);
    h += '<div style="font-size:12.5px;line-height:1.8;margin-top:6px">· <b>' + abEsc(x.name) + '</b>限定活动复盘（' +
      abFmtDate(x.endDay) + ' 办完）：花了 ' + abMoney(x.cost) + '，周边送出 ' + x.merchGiven +
      ' 份、剩 ' + x.merchLeft + ' 份作废值 ' + abMoney(x.merchWaste || 0) +
      (x.flop ? '，中途翻过车' : '') +
      (v ? '；多来的客人约 ' + v.attributedOrders + ' 单、多卖约 ' + abMoney(v.attributedRevenue) +
        '，' + v.verdict : '') + '。</div>';
  });
  h += '<div style="font-size:12.5px;color:var(--mut);line-height:1.8">' +
    '多卖的那一截只算一遍：同一天会员在发券、外卖在做活动，先给它们留一份，不算到限定活动头上。</div>';
  h += '<div id="abIpMsg" style="font-size:12.5px;color:#7BC98F;font-weight:800;margin-top:10px"></div></div>';
  return h;
}
function abIpBindCenter(el, rerender) {
  if (!el || typeof el.querySelectorAll !== 'function') return;
  function say(text, bad) {
    var m = el.querySelector('#abIpMsg');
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
  el.querySelectorAll('[data-ab-ip-act]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var act = btn.dataset.abIpAct;
      var arg = btn.dataset.abIpArg || '';
      var parts = arg.split('|');
      var r = null;
      if (act === 'schedule') {
        r = abIpSchedule(parts[0], { days: +parts[1], startOffset: +parts[2], merchTier: parts[3] });
      } else if (act === 'creativeOk' || act === 'creativeBad') {
        var item = _abBrandFind(abIpList(), arg);
        var text = act === 'creativeOk'
          ? '行无疆和「' + (item ? item.name : '') + '」联名限定活动开场，套餐送' +
            (item ? item.merchName : '限定周边') + '，暗号日对暗号多送一份，欢迎来尝。'
          : '行无疆全城第一、最好吃，联名限定不来就亏大了！';
        r = abIpReviewCreative(arg, text);
      } else if (act === 'launch') {
        var camp = _abBrandFind(abIpList(), arg);
        if (!camp) { say('这一场限定活动不在排期里了。', true); return; }
        var confirmed = _abMktConfirmKey === 'ipLaunch|' + arg;
        if (!confirmed && !confirmDo('付「' + camp.name + '」授权费加周边备货 ' +
          abMoney(camp.licenseFee + camp.merchCost) + '，' + abFmtDate(camp.startDay) +
          ' 开场办 ' + camp.days + ' 天？周边备多了剩下的作废。')) return;
        r = abIpLaunch(arg, confirmed ? { founderConfirmed: true } : {});
        if (r && r.needFounderConfirm) _abMktConfirmKey = 'ipLaunch|' + arg;
        else _abMktConfirmKey = '';
      } else if (act === 'cancel') {
        if (!confirmDo('取消这一场限定活动？还没付钱的不花钱；已付未开场的授权费退八成，周边作废不退。')) return;
        r = abIpCancel(arg);
      }
      if (r && r.ok) refresh('办妥了，账记在下面。');
      else if (r) say(r.reason || '没能办成。', true);
    });
  });
}

/* —— 注册读口与动作（并入品牌营销既有入口，不另开部门） —— */
function abIpInstall() {
  try {
    if (typeof GAME === 'undefined' || !GAME) return false;
    if (GAME.sel && !GAME.sel.ipCollab) GAME.sel.ipCollab = abIpView;
    if (GAME.mut && GAME.mut.brand && !GAME.mut.brand.ipSchedule) {
      GAME.mut.brand.ipPreview = abIpPreview;
      GAME.mut.brand.ipSchedule = abIpSchedule;
      GAME.mut.brand.ipReviewCreative = abIpReviewCreative;
      GAME.mut.brand.ipLaunch = abIpLaunch;
      GAME.mut.brand.ipCancel = abIpCancel;
      GAME.mut.brand.ipView = abIpView;
      GAME.mut.brand.ipHeatView = abIpHeatView;
    }
    return true;
  } catch (e) { return false; }
}
abIpInstall();


ABTEST_READY = true; // 本文件全部执行完，常量与函数都已就位
