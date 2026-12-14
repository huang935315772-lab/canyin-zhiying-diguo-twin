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
  if (!abBrandHasState()) return 1;
  var b = abBrandPeek();
  if (typeof day !== 'number') day = abDay();
  var bonus = 0;
  if (!b.pausedAll) {
    _abBrandActive(b.promos, day).forEach(function (x) { bonus += x.traffic || 0; });
    _abBrandActive(b.collabs, day).forEach(function (x) { bonus += x.traffic || 0; });
    _abBrandActive(b.media, day).forEach(function (x) { bonus += x.traffic || 0; });
    _abBrandActive(b.launches, day).forEach(function (x) { if (x.held) bonus += x.traffic || 0; });
    _abBrandActive(b.endorsers, day).forEach(function (x) { if (!(x.scandal && !x.scandalResolved)) bonus += x.traffic || 0; });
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
  item.status = '已取消';
  /* 还没开办就取消：预算退回八成，海报物料的定金两成不退 */
  var refund = Math.round(item.cost * 0.8);
  item.refund = refund;
  if (refund > 0) abBrandEarn(refund, '取消促销「' + item.name + '」退回预算（定金两成不退）');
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
  item.status = '已取消';
  var refund = Math.round(item.cost * (1 - AB_BRAND_PARAMS.launchCancelKeepRate));
  item.refund = refund;
  if (refund > 0) abBrandEarn(refund, '取消「' + item.dishName + '」发布会退回费用（场地定金三成不退）');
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
function abBrandCrisisDampen(caseId, tierKey) {
  var tier = AB_BRAND_PARAMS.dampenTiers[tierKey] || AB_BRAND_PARAMS.dampenTiers.brief;
  var cases = abBrandActiveCrises();
  var c = caseId ? cases.filter(function (x) { return String(x.id) === String(caseId); })[0] : cases[0];
  if (!c) return { ok: false, reason: '眼下没有正在传开的风波，不用花这个钱。' };
  if (abCash() < tier.cost) {
    return { ok: false, reason: '手头现金 ' + abMoney(abCash()) + '，还差 ' + abMoney(tier.cost - abCash()) +
      '，不够「' + tier.name + '」的 ' + abMoney(tier.cost) + '。' };
  }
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
function abBrandRecoveryBoost() {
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
  if (item.partner) {
    item.summary.collabOrders = item.collabOrders;
    item.summary.collabSales = item.collabSales;
    item.summary.shareDue = item.shareDue || 0;
    item.summary.sharePaid = item.sharePaid || 0;
    item.summary.shareOwed = item.shareOwed || 0;
    item.summary.statements = (item.statements || []).length;
  }
  if (item.channel || item.partner || item.kind || item.endorser || item.dishId) {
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
    [b.promos, b.collabs, b.endorsers, b.launches, b.media].forEach(function (list) {
      list.forEach(function (item) {
        if (!item || item.status !== '进行中') return;
        var actual = _abBrandRecordActual(item, ended);
        if (actual && item.partner) _abBrandCollabSettleDay(item, ended);
        if (item.dishId) _abBrandLaunchSales(item);
      });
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
    launches: pub(b.launches), media: pub(b.media), log: b.log.slice(0, 12),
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
      if (act === 'promo') {
        var pre = abBrandPromoPreview(parts[0], { days: +parts[1], startOffset: +parts[2], tier: parts[3] });
        if (!pre.ok) { say(pre.reason, true); return; }
        if (!confirmDo('办「' + AB_BRAND_PARAMS.promoKinds[parts[0]].name + '」' + pre.days + ' 天，预算 ' +
          abMoney(pre.cost) + ' 现在付清（含让利预留，之后不再另扣）？')) return;
        r = abBrandBookPromo(parts[0], { days: +parts[1], startOffset: +parts[2], tier: parts[3] });
      } else if (act === 'cancelPromo') {
        if (!confirmDo('取消这一场促销？预算退回八成，定金两成不退。')) return;
        r = abBrandCancelPromo(arg);
      } else if (act === 'collab') {
        var cp = abBrandCollabPreview(parts[0], { days: +parts[1] });
        if (!cp.ok) { say(cp.reason, true); return; }
        if (!confirmDo('和「' + AB_BRAND_PARAMS.collabPartners[parts[0]].name + '」联名 ' + cp.days +
          ' 天，合作费 ' + abMoney(cp.cost) + ' 现在付，联名套餐逐单按约分成、每7天对账？')) return;
        r = abBrandSignCollab(parts[0], { days: +parts[1] });
      } else if (act === 'endorser') {
        var ep = abBrandEndorserPreview(parts[0], { days: +parts[1] });
        if (!ep.ok) { say(ep.reason, true); return; }
        if (!confirmDo('请「' + AB_BRAND_PARAMS.endorsers[parts[0]].name + '」代言 ' + ep.days +
          ' 天，签约费 ' + abMoney(ep.cost) + ' 现在付清？出事可解约追回剩余费用八成。')) return;
        r = abBrandSignEndorser(parts[0], { days: +parts[1] });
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
        r = abBrandScheduleLaunch(parts[0], parts[1], {});
      } else if (act === 'cancelLaunch') {
        if (!confirmDo('取消这一场发布会？费用退回七成，场地定金三成不退。')) return;
        r = abBrandCancelLaunch(arg);
      } else if (act === 'media') {
        var mp = abBrandMediaPreview(parts[0], { days: +parts[1] });
        if (!mp.ok) { say(mp.reason, true); return; }
        if (!confirmDo('在「' + AB_BRAND_PARAMS.mediaChannels[parts[0]].name + '」投 ' + mp.days +
          ' 天，花 ' + abMoney(mp.cost) + ' 现在付清？')) return;
        r = abBrandBuyMedia(parts[0], { days: +parts[1] });
      } else if (act === 'pause') {
        if (!confirmDo('先暂停全部推广？已花的钱不退，还在期内的活动暂停招客，风波过去可恢复。')) return;
        r = abBrandPauseAll();
      } else if (act === 'resume') {
        r = abBrandResumeAll();
      } else if (act === 'dampen') {
        var tier = AB_BRAND_PARAMS.dampenTiers[arg] || AB_BRAND_PARAMS.dampenTiers.brief;
        if (!confirmDo(tier.name + '，花 ' + abMoney(tier.cost) + ' 现在付清？')) return;
        r = abBrandCrisisDampen(null, arg);
      } else if (act === 'recovery') {
        if (!confirmDo('趁势宣传转机，花 ' + abMoney(AB_BRAND_PARAMS.recoveryCost) + ' 现在付清，请媒体回访整改后的门店 ' + AB_BRAND_PARAMS.recoveryDays + ' 天？')) return;
        r = abBrandRecoveryBoost();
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
      if (r && r.ok) refresh('办妥了，账记在下面。');
      else if (r) say(r.reason || '没能办成。', true);
    });
  });
}
/* 品牌营销中心页 = 对照实验（上）+ 品牌活动（下），入口不变 */
function abCenterHTML() {
  return abExperimentHTML() + abBrandCenterHTML();
}
function abBindCenter(el, rerender) {
  abBindExperiment(el, rerender);
  abBrandBindCenter(el, rerender);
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

ABTEST_READY = true; // 本文件全部执行完，常量与函数都已就位
