/* ================= 门店订单流（sandbox/store-order-ops.js）v3.28 =================
 * 门店经营模拟第一小步：先把一家店今天的订单长什么样看清楚，
 * 再给老板一个亲手能办的动作，不另造一本营收账：
 *   ① 今日订单流只读现账现算：座位、日营收、门口排队峰值、
 *      等位走掉的人数、店面外卖档口大小、排班松紧、周几，
 *      派生堂食/自取/外卖占比、厨房手里压着多少单、出餐
 *      大约等几分钟、等不及走掉大约几单。同样的一天同样的
 *      店，读数每次都一样；看牌子不落键、不动钱；
 *   ② 老板亲手一动作：出餐压单时加派打包台/出餐口，花一笔
 *      小钱管三天（明天高峰起），打包出餐有人专管、客人少
 *      等一会儿，来客只经 storeOrderTrafficFactor 一处多一
 *      截、至多多 2%。没加派恒为 1，开局数字与旧版一致；
 *      出餐跟得上、已经加派着、刚撤下还在歇、现金不够，
 *      都拒绝且一分不动、不落键；
 *   ③ 防双计：好处只走上面那一处来客，钱只经
 *      GAME.mut.money.spend 真扣一次；订单流读数只是把现账
 *      说成人话，不另外发客人、不另外算营收。同一家店同一
 *      时间只加派一轮，全公司同时至多三家，撤下后歇四天
 *      才能再加派，防连点刷来客。
 * 状态挂 GAME.state.cross.storeorder328（随全量克隆进存档，
 * 格式仍为 1），只在真加派成功后才建；旧档没有这一格照常
 * 打开。选哪家店看牌子只记在界面里，不进存档。
 * 文案只写游戏世界里的事（哪家店压了多少单、等几分钟、
 * 花多少钱、哪天起管用）。
 * 集成（集成组）：本文件排在 storeops/storeops.js 之后拼入
 * （只读门店/排队/排班记录，不调它的函数，未拼入也不报错）；
 * 门店/运营页挂 storeOrderMount(el) 一行；日界调
 * storeOrderTick(day) 一行（不调也不丢账，打开牌子会把撤下
 * 的日子补记）；读档后调 storeOrderRestore(存档里的
 * cross.storeorder328，旧档传 undefined)。来客影响接在
 * storeops/storeops.js 的 storeOpsTrafficFactor 里、等位安抚
 * queueCareTrafficFactor 那一行旁加
 *   try { if (typeof storeOrderTrafficFactor === 'function')
 *     f *= storeOrderTrafficFactor(store, d); } catch (e) {}
 * 不要再叠一层封顶（本文件已封顶多 2%），也不要接到营收或
 * 翻台的别处——打包台的好处只从这一处进来。 */
var STORE_ORDER_PARAMS = {
  days: 3,              /* 加派一轮管三天，明天高峰起 */
  cooldownDays: 4,      /* 撤下后歇四天才能再加派 */
  maxStores: 3,         /* 全公司同时至多三家店加派着 */
  bonusCap: 0.02,       /* 来客至多多 2%，封顶 */
  bonusBase: 0.008,     /* 压单越厉害好处越接近封顶 */
  bonusSlope: 0.014,
  costBasePerDay: 260,  /* 打包台/出餐口加派：每天底子 260 元 */
  costPerSeatPerDay: 2, /* 店越大单越多，每天再按座位加 2 元 */
  minKitchenQueue: 6,   /* 厨房至少压 6 单才值得加派 */
  queueSeatRate: 0.12,  /* 或压单达到座位的一成二，取高者 */
  waitLine: 15,         /* 出餐等到 15 分钟也算压得厉害 */
  avgTicket: 33,        /* 每单大约花的钱，与日结算同一把尺 */
  roundCap: 60, logCap: 40,
};
var _ord328PickId = null;   /* 牌子上选中的店，只在界面里 */
var _ord328Msg = '';
function _ord328Num(v, lo, hi, dft) {
  var n = +v;
  if (!isFinite(n)) return dft;
  return Math.max(lo, Math.min(hi, n));
}
function _ord328BadId(id) {
  return id == null || id === '' || id === '__proto__' || id === 'constructor' || id === 'prototype';
}
function _ord328Day() {
  try { return Math.floor(GAME.state.time.day); } catch (e) {}
  try { return (typeof gDay !== 'undefined' && isFinite(+gDay)) ? Math.floor(+gDay) : 214; } catch (e) { return 214; }
}
function _ord328Date(day) {
  try { if (typeof fmtDate === 'function') return fmtDate(day); } catch (e) {}
  var dt = new Date(2026, 4, 4 + (Math.round(day) - 1)); /* 开业那天是 2026年5月4日 */
  return dt.getFullYear() + '年' + (dt.getMonth() + 1) + '月' + dt.getDate() + '日';
}
function _ord328Money(n) { return '¥' + Math.round(n || 0).toLocaleString('zh-CN'); }
function _ord328Esc(s) {
  return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;')
    .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
function _ord328Stores() {
  try {
    var list = (typeof GAME !== 'undefined' && GAME.state && GAME.state.stores) ? GAME.state.stores.list : null;
    return Array.isArray(list) ? list.filter(function (s) { return s && !_ord328BadId(s.id); }) : [];
  } catch (e) { return []; }
}
function _ord328StoreById(id) {
  var found = null;
  _ord328Stores().forEach(function (s) { if (String(s.id) === String(id)) found = s; });
  return found;
}
function _ord328Open(store) { return !!store && (!store.status || store.status === '营业中'); }
function _ord328Seats(store) {
  return (store && typeof store.seats === 'number' && isFinite(store.seats) && store.seats > 0)
    ? Math.min(1000, Math.floor(store.seats)) : 60;
}
function _ord328Staff(store) {
  return (store && typeof store.staff === 'number' && isFinite(store.staff) && store.staff > 0)
    ? Math.min(200, Math.floor(store.staff)) : 12;
}
/* 门口排队峰值：只认今天或昨天记下的，太久以前的长队不算。 */
function _ord328QueuePeak(store, day) {
  var q = 0;
  try {
    var cust = (typeof GAME !== 'undefined' && GAME.state) ? GAME.state.customers : null;
    var j = (cust && cust.journey && cust.journey.stores) ? cust.journey.stores[String(store.id)] : null;
    if (j && typeof j.peakQueue === 'number' && isFinite(j.peakQueue) &&
        typeof j.peakDay === 'number' && j.peakDay >= day - 1 && j.peakDay <= day) {
      q = Math.max(q, j.peakQueue);
    }
  } catch (e) {}
  if (typeof store.queue === 'number' && isFinite(store.queue)) q = Math.max(q, store.queue);
  if (typeof store.queueLen === 'number' && isFinite(store.queueLen)) q = Math.max(q, store.queueLen);
  return Math.max(0, Math.min(1000, Math.round(q)));
}
/* 等位走掉的真人数：这两天记下的才算，没有记录就没有。 */
function _ord328Lost(store, day) {
  try {
    var cust = (typeof GAME !== 'undefined' && GAME.state && GAME.state.sim2) ? GAME.state.sim2.cust : null;
    var stats = cust && cust.dayStats;
    if (!stats) return null;
    var ds = (stats[day] && stats[day][store.id]) || (stats[day - 1] && stats[day - 1][store.id]) || null;
    if (!ds || !(ds.arrived > 0)) return null;
    var arrived = Math.min(1000000, Math.round(ds.arrived));
    /* 走掉的人不可能比到店的人还多，坏记录收回这个界内 */
    return { arrived: arrived,
      lost: Math.max(0, Math.min(arrived, Math.round(ds.lost || 0))) };
  } catch (e) { return null; }
}
function _ord328RosterMode(storeId, day) {
  try {
    var so = (typeof GAME !== 'undefined' && GAME.state) ? GAME.state.storeops : null;
    var rec = (so && so.roster && so.roster.byStore) ? so.roster.byStore[String(storeId)] : null;
    if (!rec || ['lean', 'standard', 'full'].indexOf(rec.mode) < 0) return 'standard';
    if (typeof rec.sinceDay === 'number' && day <= rec.sinceDay) return 'standard';
    return rec.mode;
  } catch (e) { return 'standard'; }
}
/* 外卖档口占店面多少：设计过的店读它的样子，没设计过按寻常样子。 */
function _ord328TakePct(store) {
  try {
    var lay = store && store.design && store.design.layout;
    if (lay && typeof lay.take === 'number' && isFinite(lay.take)) {
      return Math.max(0, Math.min(40, lay.take));
    }
  } catch (e) {}
  return 10;
}

/* ---------- 状态：挂 cross.storeorder328，懒种子、坏档清洗 ---------- */
function _ord328HasState() {
  try { return !!(typeof GAME !== 'undefined' && GAME.state && GAME.state.cross && GAME.state.cross.storeorder328 && typeof GAME.state.cross.storeorder328 === 'object' && !Array.isArray(GAME.state.cross.storeorder328)); } catch (e) { return false; }
}
function _ord328Blank(today) {
  return { v: 1, seq: 0, lastTickDay: today, rounds: [], cooldowns: {},
    stats: { arranged: 0, spent: 0 }, log: [] };
}
function _ord328StoreKeyOk(k) {
  if (_ord328BadId(k)) return false;
  if (/^-?\d+$/.test(String(k))) return true;
  return _ord328Stores().some(function (x) { return String(x.id) === String(k); });
}
/* 坏档清洗：原型键、天文数、重复轮次、同一家店日子重叠的
 * 轮次收回界内。只清洗已有状态、不给旧档添新格。 */
function _ord328Clean(st) {
  if (!st || typeof st !== 'object' || Array.isArray(st)) return null;
  var P = STORE_ORDER_PARAMS, today = _ord328Day();
  st.v = 1;
  st.seq = Math.round(_ord328Num(st.seq, 0, 1000000, 0));
  st.lastTickDay = Math.min(today, Math.round(_ord328Num(st.lastTickDay, 0, 100000, today)));
  var seen = {}, rounds = [];
  (Array.isArray(st.rounds) ? st.rounds : []).forEach(function (r) {
    if (!r || typeof r !== 'object' || Array.isArray(r) || _ord328BadId(r.id) || seen[r.id]) return;
    if (_ord328BadId(r.storeId)) return;
    var startDay = Math.round(_ord328Num(r.startDay, today - 60, today + 7, today + 1));
    var endDay = startDay + P.days;
    var overlap = rounds.some(function (x) {
      return String(x.storeId) === String(r.storeId) && startDay < x.endDay && x.startDay < endDay;
    });
    if (overlap) return;
    seen[r.id] = 1;
    rounds.push({
      id: String(r.id), storeId: r.storeId,
      storeName: String(r.storeName || '门店').slice(0, 60),
      day: Math.round(_ord328Num(r.day, startDay - 7, startDay, startDay - 1)),
      startDay: startDay, endDay: endDay,
      cost: Math.round(_ord328Num(r.cost, 0, 100000, 0)),
      bonus: Math.round(_ord328Num(r.bonus, 0, P.bonusCap, 0) * 10000) / 10000,
      kitchenQueue: Math.round(_ord328Num(r.kitchenQueue, 0, 1000, 0)),
      waitMin: Math.round(_ord328Num(r.waitMin, 0, 120, 0)),
      endedLogged: !!r.endedLogged,
    });
  });
  /* 全公司同时至多三家加派着：坏档塞十家同时生效的轮次，
   * 按先后只留三家，多的丢掉，不绕过人手上限刷来客。 */
  var keptRounds = [];
  rounds.forEach(function (r) {
    var concurrent = keptRounds.filter(function (x) {
      return r.startDay < x.endDay && x.startDay < r.endDay;
    }).length;
    if (concurrent < P.maxStores) keptRounds.push(r);
  });
  st.rounds = keptRounds.slice(0, P.roundCap);
  var cooldowns = {};
  var rawC = (st.cooldowns && typeof st.cooldowns === 'object' && !Array.isArray(st.cooldowns)) ? st.cooldowns : {};
  Object.keys(rawC).slice(0, 200).forEach(function (k) {
    if (!_ord328StoreKeyOk(k)) return;
    cooldowns[k] = Math.round(_ord328Num(rawC[k], 0, today + P.days + P.cooldownDays + 7, 0));
  });
  st.cooldowns = cooldowns;
  var stats = (st.stats && typeof st.stats === 'object' && !Array.isArray(st.stats)) ? st.stats : {};
  st.stats = {
    arranged: Math.round(_ord328Num(stats.arranged, 0, 100000, 0)),
    spent: Math.round(_ord328Num(stats.spent, 0, 100000000, 0)),
  };
  st.log = (Array.isArray(st.log) ? st.log : []).filter(function (x) { return x && typeof x === 'object' && x.text; })
    .slice(0, P.logCap).map(function (x) {
      return { day: Math.round(_ord328Num(x.day, 0, 100000, 0)), text: String(x.text).slice(0, 420) };
    });
  return st;
}
function _ord328Peek() {
  if (!_ord328HasState()) return null;
  try { return _ord328Clean(GAME.state.cross.storeorder328); } catch (e) { return null; }
}
function _ord328Ensure() {
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return null;
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object' || Array.isArray(GAME.state.cross)) {
    GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  if (!_ord328HasState()) GAME.state.cross.storeorder328 = _ord328Blank(_ord328Day());
  return _ord328Clean(GAME.state.cross.storeorder328);
}
/* 读档后以存档为准：传存档里的 storeorder328，旧档传 undefined 删掉残留。 */
function storeOrderRestore(saved) {
  if (arguments.length === 0) return _ord328Peek();
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return null;
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object' || Array.isArray(GAME.state.cross)) {
    GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  if (saved && typeof saved === 'object' && !Array.isArray(saved)) {
    GAME.state.cross.storeorder328 = _ord328Clean(JSON.parse(JSON.stringify(saved)));
  } else {
    delete GAME.state.cross.storeorder328;
  }
  return _ord328Peek();
}
function _ord328Log(st, day, text) {
  st.log.unshift({ day: day, text: text });
  if (st.log.length > STORE_ORDER_PARAMS.logCap) st.log.length = STORE_ORDER_PARAMS.logCap;
  try { if (typeof feedAdd === 'function') feedAdd('运营管理中心', '运营', text, '门店'); } catch (e) {}
}
function _ord328RoundFor(st, storeId, day) {
  if (!st) return null;
  var found = null;
  st.rounds.forEach(function (r) {
    if (String(r.storeId) === String(storeId) && day >= r.startDay && day < r.endDay) found = r;
  });
  return found;
}
function _ord328PendingFor(st, storeId, day) {
  if (!st) return null;
  var found = null;
  st.rounds.forEach(function (r) {
    if (String(r.storeId) === String(storeId) && r.startDay > day) found = r;
  });
  return found;
}

/* 一家店今天的订单流（只读现算）：占比、压单、等待、走掉的
 * 单，全部从现账派生；能不能加派、花多少钱、来客约多几成
 * 也一并说清。只看不落键。 */
function storeOrderView(storeOrId, day) {
  var P = STORE_ORDER_PARAMS;
  var store = (storeOrId && typeof storeOrId === 'object') ? storeOrId : _ord328StoreById(storeOrId);
  var today = (day == null) ? _ord328Day() : Math.round(_ord328Num(day, 0, 100000, _ord328Day()));
  var view = { store: store || null, today: today, dateText: _ord328Date(today),
    seats: 0, staff: 0, revenue: 0, orders: 0, periodName: '',
    dinePct: 0, pickupPct: 0, deliveryPct: 0,
    dineOrders: 0, pickupOrders: 0, deliveryOrders: 0,
    queuePeak: 0, kitchenQueue: 0, waitMin: 0, abandon: 0, abandonFromReal: false,
    need: 0, pressed: false, cost: 0, bonus: 0, bonusPct: 0,
    can: false, active: false, pending: false, cooldownUntil: 0,
    startDay: today + 1, endDay: today + 1 + P.days, why: '' };
  if (!store) { view.why = '没找到这家店。'; return view; }
  var dow = ((today - 1) % 7 + 7) % 7; /* 0 周一 … 5 周六 6 周日 */
  var weekend = dow >= 5;
  view.periodName = weekend ? '周末全天都忙' : (dow === 4 ? '周五晚高峰' : '工作日午晚高峰');
  view.seats = _ord328Seats(store);
  view.staff = _ord328Staff(store);
  view.revenue = Math.round(_ord328Num(store.revenue, 0, 10000000, 0));
  /* 今天大约多少单：有日营收就按每单花的钱折，没有就按座位
   * 和翻台的寻常样子估——只是把现账说成人话，不另记一笔。 */
  view.orders = view.revenue > 0
    ? Math.max(1, Math.round(view.revenue / P.avgTicket))
    : Math.round(view.seats * (weekend ? 2.6 : 2.2));
  /* 三种单的占比：外卖档口越大、外卖自取越多；工作日上班族
   * 点外卖多，周末一家人进店吃的多。 */
  var take = _ord328TakePct(store);
  var delivery = _ord328Num(0.18 + (take - 10) * 0.008 + (weekend ? -0.02 : 0.03), 0.08, 0.45, 0.2);
  var pickup = _ord328Num(0.12 + (take - 10) * 0.004, 0.05, 0.25, 0.12);
  view.deliveryPct = Math.round(delivery * 100);
  view.pickupPct = Math.round(pickup * 100);
  view.dinePct = 100 - view.deliveryPct - view.pickupPct;
  view.deliveryOrders = Math.round(view.orders * view.deliveryPct / 100);
  view.pickupOrders = Math.round(view.orders * view.pickupPct / 100);
  view.dineOrders = Math.max(0, view.orders - view.deliveryOrders - view.pickupOrders);
  /* 厨房手里压着多少单、出餐等几分钟：单越多、门口排得越长
   * 压得越厉害；后厨人手按店员的约三分之一算，排班松紧也算。 */
  view.queuePeak = _ord328QueuePeak(store, today);
  var roster = _ord328RosterMode(store.id, today);
  var kitchenQueue = Math.round(view.orders * 0.045 + view.queuePeak * 0.15);
  kitchenQueue = Math.max(0, Math.min(Math.round(view.seats * 0.6), kitchenQueue));
  var cooks = Math.max(2, view.staff / 3);
  var waitMin = 6 + kitchenQueue / cooks * 2.2 + (roster === 'lean' ? 3 : roster === 'full' ? -2 : 0);
  waitMin = Math.round(_ord328Num(waitMin, 4, 45, 8));
  var st = _ord328Peek();
  var activeRound = _ord328RoundFor(st, store.id, today);
  view.active = !!activeRound;
  view.pending = !!_ord328PendingFor(st, store.id, today);
  view.cooldownUntil = st ? Math.round(_ord328Num(st.cooldowns[String(store.id)], 0, 100000, 0)) : 0;
  /* 加派着的日子打包出餐有人专管，压单和等待都轻一截。 */
  if (view.active) {
    kitchenQueue = Math.round(kitchenQueue * 0.75);
    waitMin = Math.max(4, Math.round(waitMin * 0.75));
  }
  view.kitchenQueue = kitchenQueue;
  view.waitMin = waitMin;
  /* 等不及走掉的单：有真记录就用真记录，没有就按等待长短估。 */
  var lost = _ord328Lost(store, today);
  if (lost) {
    view.abandon = lost.lost;
    view.abandonFromReal = true;
  } else {
    var rate = waitMin <= 10 ? 0.01 : Math.min(0.18, 0.01 + (waitMin - 10) * 0.006);
    view.abandon = Math.round(view.orders * rate);
  }
  view.need = Math.max(P.minKitchenQueue, Math.ceil(view.seats * P.queueSeatRate));
  view.pressed = kitchenQueue >= view.need || waitMin >= P.waitLine;
  var pressure = Math.min(1, view.queuePeak / view.seats + waitMin / 60);
  view.bonus = Math.round(Math.min(P.bonusCap, P.bonusBase + pressure * P.bonusSlope) * 10000) / 10000;
  view.bonusPct = Math.round(view.bonus * 1000) / 10;
  view.cost = (P.costBasePerDay + view.seats * P.costPerSeatPerDay) * P.days;
  if (!_ord328Open(store)) view.why = '这家店眼下没在营业，厨房没单可出。';
  else if (view.active) view.why = '打包台已经加派着了，出餐口有人专管，这几天不用再加。';
  else if (view.pending) view.why = '已经安排好了，' + _ord328Date(view.startDay) + '高峰起打包台就有人专管。';
  else if (view.cooldownUntil > today)
    view.why = '上一轮加派刚撤下，人先歇一歇，' + _ord328Date(view.cooldownUntil) + '之后再看要不要加。';
  else if (!view.pressed)
    view.why = '厨房手里压着约 ' + kitchenQueue + ' 单、出餐约等 ' + waitMin +
      ' 分钟，还跟得上，不用花这笔钱。';
  else view.can = true;
  return view;
}
/* 因果单一出口：加派只从这里多带一截来客，至多多 2%。
 * 没加派、日子不对、店没营业恒为 1。 */
function storeOrderTrafficFactor(storeOrId, day) {
  var st = _ord328Peek();
  if (!st) return 1;
  var store = (storeOrId && typeof storeOrId === 'object') ? storeOrId : _ord328StoreById(storeOrId);
  if (!store || _ord328BadId(store.id) || !_ord328Open(store)) return 1;
  var d = (day == null) ? _ord328Day() : Math.round(_ord328Num(day, 0, 100000, _ord328Day()));
  var round = _ord328RoundFor(st, store.id, d);
  if (!round) return 1;
  var bonus = Math.min(STORE_ORDER_PARAMS.bonusCap, round.bonus);
  /* 与宏观形势合算封顶：城里形势已经把客人往店里推时，打包台
   * 那截不再全额叠上去，两截合起来至多多一成，同一批客人
   * 不重复算。形势平稳或转冷时打包台好处照常（仍至多多 2%）。
   * v3.33 三截合算：帮厨那截只守「打包台+帮厨至多多 2%」，
   * 宏观拉满时三截乘积会冲过一成（1.08×1.0185×1.0015≈1.1016）。
   * 打包台先给同店同日正在办的帮厨轮次预留余量：上限再与
   * 1.10/(宏观×(1+帮厨增量))−1 取小，帮厨实际增量不超过它
   * 轮次里记的增量（且与打包台合算仍守 +2%），三截乘积守
   * 一成。只读帮厨台账算余量、不调它的系数出口（它算好处时
   * 要读打包台系数，互调会绕圈）。宏观 ≤1.078 或没帮厨时
   * 余量不 binding、数字不变。封顶后向下取四位小数，免得
   * 四舍五入把乘积顶过 1.10。 */
  try {
    if (typeof macroDemandFactor === 'function') {
      var macF = +macroDemandFactor();
      if (isFinite(macF) && macF > 1) {
        var cap = 1.10 / macF - 1;
        if (typeof kitchen331TrafficFactor === 'function') {
          var kSt = null;
          try {
            var kCross = (typeof GAME !== 'undefined' && GAME.state) ? GAME.state.cross : null;
            kSt = kCross ? kCross.kitchen331 : null;
          } catch (e2) { kSt = null; }
          if (kSt && typeof kSt === 'object' && Array.isArray(kSt.rounds)) {
            var kBonus = 0;
            kSt.rounds.forEach(function (r) {
              if (r && String(r.storeId) === String(store.id) &&
                  d >= r.startDay && d < r.endDay) {
                /* 与帮厨出口同口径：增量按它的封顶钳，多轮取最后一轮 */
                var kCap = (typeof KITCHEN331_PARAMS !== 'undefined' && KITCHEN331_PARAMS &&
                  typeof KITCHEN331_PARAMS.bonusCap === 'number') ? KITCHEN331_PARAMS.bonusCap : 0.015;
                kBonus = Math.max(0, Math.min(kCap, +r.bonus || 0));
              }
            });
            if (kBonus > 0) cap = Math.min(cap, 1.10 / (macF * (1 + kBonus)) - 1);
          }
        }
        bonus = Math.floor((Math.min(bonus, Math.max(0, cap)) + 1e-9) * 10000) / 10000;
      }
    }
  } catch (e) {}
  return Math.round((1 + bonus) * 10000) / 10000;
}
/* 老板亲手加派打包台/出餐口：先核压单与重复，全过了才真
 * 扣钱、才落键；拒绝时一分不动。 */
function storeOrderAddPacking(storeId) {
  var view = storeOrderView(storeId);
  if (!view.can) return { ok: false, reason: 'blocked', msg: view.why, view: view };
  var st0 = _ord328Peek();
  var live = 0;
  if (st0) st0.rounds.forEach(function (r) { if (r.endDay > view.today) live++; });
  if (live >= STORE_ORDER_PARAMS.maxStores) {
    return { ok: false, reason: 'blocked', view: view,
      msg: '已经有三家店加派着打包台了，人手就这么多，先紧着最忙的那几家。' };
  }
  var why = '加派打包台：' + view.store.name + '厨房压着约 ' + view.kitchenQueue +
    ' 单、出餐约等 ' + view.waitMin + ' 分钟，加派打包台与出餐口管三天';
  var paid = false;
  try {
    paid = !!(typeof GAME !== 'undefined' && GAME.mut && GAME.mut.money &&
      typeof GAME.mut.money.spend === 'function' &&
      GAME.mut.money.spend(view.cost, why,
        { acct: 'labor', bizRef: { type: 'storeorder328', id: String(view.store.id) }, memo: why }));
  } catch (e) { paid = false; }
  if (!paid) return { ok: false, reason: 'cash', view: view,
    msg: '现金不够，这轮加派先放一放，高峰先靠店里人手顶着。' };
  var st = _ord328Ensure();
  var round = { id: 'ord328-' + (++st.seq), storeId: view.store.id,
    storeName: String(view.store.name || '门店'), day: view.today,
    startDay: view.startDay, endDay: view.endDay, cost: view.cost,
    bonus: view.bonus, kitchenQueue: view.kitchenQueue,
    waitMin: view.waitMin, endedLogged: false };
  st.rounds.unshift(round);
  if (st.rounds.length > STORE_ORDER_PARAMS.roundCap) st.rounds.length = STORE_ORDER_PARAMS.roundCap;
  st.cooldowns[String(view.store.id)] = view.endDay + STORE_ORDER_PARAMS.cooldownDays;
  st.stats.arranged += 1;
  st.stats.spent += view.cost;
  var text = view.store.name + '厨房压着约 ' + view.kitchenQueue + ' 单、出餐约等 ' +
    view.waitMin + ' 分钟，打包台和出餐口加派上了，花了 ' + _ord328Money(view.cost) +
    '。' + _ord328Date(view.startDay) + '高峰起有人专管打包出餐，客人少等一会儿，来客约多 ' +
    view.bonusPct + '%，管到' + _ord328Date(view.endDay - 1) + '。';
  _ord328Log(st, view.today, text);
  _ord328Msg = '✔ ' + text;
  return { ok: true, round: round, cost: view.cost, bonus: view.bonus, msg: _ord328Msg };
}
/* 日界：把撤下的轮次补记一笔。没加派过不建状态、不落键；
 * 重复调、跳天调都只记一次。 */
function storeOrderTick(day) {
  var st = _ord328Peek();
  if (!st) return { ended: 0 };
  var today = (day == null) ? _ord328Day() : Math.round(_ord328Num(day, 0, 100000, _ord328Day()));
  var ended = 0;
  st.rounds.forEach(function (r) {
    if (!r.endedLogged && r.endDay <= today) {
      r.endedLogged = true;
      ended++;
      /* 日志日子落在撤下那天：逐日走与快进跳天补记同一天 */
      _ord328Log(st, r.endDay, r.storeName + '的打包台加派到' + _ord328Date(r.endDay - 1) +
        '就撤下了，出餐口回到平常的人手。');
    }
  });
  if (today > st.lastTickDay) st.lastTickDay = today;
  return { ended: ended };
}

/* ---------- 牌子：订单流三段条 + 队列等待人话 + 动作按钮 ---------- */
function storeOrderPick(storeId) {
  _ord328PickId = (_ord328PickId != null && String(_ord328PickId) === String(storeId)) ? null : storeId;
  return _ord328PickId;
}
function _ord328WaitWords(v) {
  if (v.waitMin <= 8) return '出餐挺利索，客人基本不用干等';
  if (v.waitMin <= 14) return '高峰时要等一会儿，还在客人能接受的份上';
  if (v.waitMin <= 22) return '高峰压单明显，不少客人站在出餐口等';
  return '出餐口堵得厉害，等不及走掉的客人不会少';
}
function storeOrderCardHTML() {
  storeOrderTick();
  var stores = _ord328Stores().filter(_ord328Open);
  var h = '<div class="ord328">';
  h += '<div class="ord328-note">看看每家店今天的单子长什么样：堂食、自取、外卖各占多少，' +
    '厨房手里压了多少单、出餐要等几分钟。压得厉害的店，可以加派打包台和出餐口管三天，' +
    '客人少等一会儿，来客约多一截（至多多 2%）。点一家店，先看清它今天忙成什么样再决定。</div>';
  if (_ord328Msg) h += '<div class="ord328-msg" role="status">' + _ord328Esc(_ord328Msg) + '</div>';
  if (!stores.length) {
    h += '<div class="ord328-note">眼下没有营业中的门店，厨房没单可出。</div></div>';
    return h;
  }
  stores.forEach(function (s) {
    var v = storeOrderView(s);
    var picked = _ord328PickId != null && String(_ord328PickId) === String(s.id);
    h += '<div class="ord328-row' + (picked ? ' on' : '') + '">' +
      '<button class="ord328-pick" style="min-height:44px" aria-pressed="' + (picked ? 'true' : 'false') +
      '" title="' + _ord328Esc(s.name) + '" onclick="storeOrderPick(\'' +
      _ord328Esc(String(s.id)).replace(/'/g, '') + '\');storeOrderRefresh()">' +
      (picked ? '● ' : '○ ') + '<span class="ord328-name">' + _ord328Esc(s.name) + '</span>' +
      '<span class="ord328-amt">压单约 ' + v.kitchenQueue + ' 单 · 等约 ' + v.waitMin + ' 分钟</span></button>';
    if (picked) {
      h += '<div class="ord328-detail" role="status">' +
        '<div class="ord328-line"><span>' + _ord328Esc(v.dateText) + ' · ' + _ord328Esc(v.periodName) +
        '</span><b>今天约 ' + v.orders + ' 单</b></div>' +
        '<div class="ord328-bar" aria-hidden="true" style="display:flex;height:14px;border-radius:7px;overflow:hidden">' +
        '<i style="display:block;width:' + v.dinePct + '%;background:#c96f2e"></i>' +
        '<i style="display:block;width:' + v.pickupPct + '%;background:#d9a441"></i>' +
        '<i style="display:block;width:' + v.deliveryPct + '%;background:#4a7c59"></i></div>' +
        '<div class="ord328-line"><span>堂食 ' + v.dinePct + '% · 约 ' + v.dineOrders + ' 单</span>' +
        '<span>自取 ' + v.pickupPct + '% · 约 ' + v.pickupOrders + ' 单</span>' +
        '<span>外卖 ' + v.deliveryPct + '% · 约 ' + v.deliveryOrders + ' 单</span></div>' +
        '<div class="ord328-line"><span>厨房手里压着</span><b>约 ' + v.kitchenQueue + ' 单</b></div>' +
        '<div class="ord328-line"><span>出餐大约等</span><b>' + v.waitMin + ' 分钟</b></div>' +
        '<div class="ord328-note">' + _ord328WaitWords(v) + '。</div>' +
        '<div class="ord328-line"><span>等不及走掉</span><b>约 ' + v.abandon + ' 单' +
        (v.abandonFromReal ? '（这两天真记下的）' : '') + '</b></div>' +
        '<div class="ord328-line"><span>座位 / 门口排队峰值</span><b>' + v.seats + ' / ' + v.queuePeak + ' 人</b></div>' +
        (v.can
          ? '<div class="ord328-line"><span>加派打包台管三天要花</span><b>' + _ord328Money(v.cost) + '</b></div>' +
            '<div class="ord328-line"><span>' + _ord328Esc(_ord328Date(v.startDay)) +
            '起，来客约多</span><b>' + v.bonusPct + '%</b></div>' +
            '<button class="actBtn ord328-go" style="min-height:44px" onclick="storeOrderAct(\'' +
            _ord328Esc(String(s.id)).replace(/'/g, '') + '\')">加派打包台 / 出餐口 · ' +
            _ord328Money(v.cost) + '</button>'
          : '<div class="ord328-note">' + _ord328Esc(v.why) + '</div>') +
        '</div>';
    }
    h += '</div>';
  });
  var st = _ord328Peek();
  if (st && st.log.length) {
    h += '<div class="ord328-log">';
    st.log.slice(0, 4).forEach(function (e) {
      h += '<div class="ord328-note">' + _ord328Esc(e.text) + '</div>';
    });
    h += '</div>';
  }
  h += '</div>';
  return h;
}
function storeOrderRefresh() {
  try {
    var box = (typeof document !== 'undefined') ? document.getElementById('storeOrder328Box') : null;
    if (box) box.innerHTML = storeOrderCardHTML();
  } catch (e) {}
}
function storeOrderAct(storeId) {
  var r = storeOrderAddPacking(storeId);
  if (!r.ok) _ord328Msg = r.msg;
  storeOrderRefresh();
  return r;
}
function storeOrderMount(el) {
  if (!el || typeof document === 'undefined') return false;
  var card = document.createElement('div');
  card.className = 'miniCard glass';
  card.style.marginBottom = '12px';
  card.innerHTML = '<h4>今日订单流</h4><div id="storeOrder328Box">' + storeOrderCardHTML() + '</div>';
  el.appendChild(card);
  return true;
}
