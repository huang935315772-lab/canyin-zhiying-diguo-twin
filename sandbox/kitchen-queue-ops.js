/* ================= 门店厨房队列（sandbox/kitchen-queue-ops.js）v3.31 =================
 * 门店经营模拟第二小步：在 v3.28 订单流之上，把厨房手里压着
 * 的单拆到三道工序上看清楚，再给老板一个亲手能办的动作，
 * 不另造一本营收账：
 *   ① 三道工序只读现账现算：座位、排班厨师数、外卖档口、
 *      堂食/自取/外卖占比、门口排队峰值、后厨占店面多少，
 *      派生备菜/烹制/打包各压多少单、哪道最堵、出餐大约等
 *      几分钟、等不及走掉的风险多高、哪几家店压单最厉害。
 *      同样的一天同样的店，读数每次都一样；看牌子不落键、
 *      不动钱。后厨占店面太小，灶台转不开，出餐就慢一截；
 *      后厨宽敞则快一截——只影响等待这一处，至多一成半；
 *   ② 老板亲手一动作：高峰压单时加派临时帮厨，花一笔钱管
 *      四天（明天高峰起），备菜烹制多两双手，客人少等一会
 *      儿，来客只经 kitchen331TrafficFactor 一处多一截、至
 *      多多 1.5%。没加派恒为 1，开局数字与旧版一致；厨房
 *      跟得上、已经加派着、刚撤下还在歇、现金不够，都拒绝
 *      且一分不动、不落键；
 *   ③ 防双计：帮厨与 v3.28 打包台帮的是同一批等出餐的客
 *      人，两截来客合起来至多多 2%——本文件算好处时先看
 *      打包台已经多带了多少，只补到合起来多 2% 为止，同一
 *      批客人不重复算。钱只经 GAME.mut.money.spend 真扣一
 *      次；工序读数只是把现账说成人话，不另外发客人、不另
 *      外算营收。同一家店同一时间只加派一轮，全公司同时至
 *      多三家，撤下后歇五天才能再加派，防连点刷来客。
 * 状态挂 GAME.state.cross.kitchen331（随全量克隆进存档，格
 * 式仍为 1），只在真加派成功后才建；旧档没有这一格照常打
 * 开。选哪家店看牌子只记在界面里，不进存档。
 * 文案只写游戏世界里的事（哪道工序压了多少单、等几分钟、
 * 花多少钱、哪天起管用）。
 * 集成（集成组）：本文件排在 store-order-ops.js 之后拼入
 * （只读门店/排队/排班记录，并读打包台的好处算合起来多
 * 多少；打包台没拼入也不报错）；门店/运营页挂
 * kitchenMount(el) 一行；日界调 kitchen331Tick(day) 一行
 * （不调也不丢账，打开牌子会把撤下的日子补记）；读档后调
 * kitchen331Restore(存档里的 cross.kitchen331，旧档传
 * undefined)。来客影响接在 storeops/storeops.js 的
 * storeOpsTrafficFactor 里、打包台 storeOrderTrafficFactor
 * 那一行旁加
 *   try { if (typeof kitchen331TrafficFactor === 'function')
 *     f *= kitchen331TrafficFactor(store, d); } catch (e) {}
 * 不要再叠一层上限（本文件已与打包台合算至多多 2%），也
 * 不要接到营收或翻台的别处——帮厨的好处只从这一处进来。
 * 函数名查重：kitchen 前缀已被中央厨房占用（kitchenRestore
 * 等），本文件除牌子 kitchenCardHTML/kitchenMount 外一律
 * kitchen331 前缀，无重名。 */
var KITCHEN331_PARAMS = {
  days: 4,              /* 临时帮厨一轮管四天，明天高峰起 */
  cooldownDays: 5,      /* 撤下后歇五天才能再加派 */
  maxStores: 3,         /* 全公司同时至多三家店加派着 */
  bonusCap: 0.015,      /* 帮厨来客至多多 1.5% */
  sharedCap: 0.02,      /* 与打包台合起来至多多 2%，同一批客人不重复算 */
  bonusBase: 0.006,     /* 压单越厉害好处越接近上限 */
  bonusSlope: 0.010,
  costBasePerDay: 360,  /* 两名临时帮厨：每天底子 360 元 */
  costPerSeatPerDay: 2, /* 店越大单越多，每天再按座位加 2 元 */
  minKitchenQueue: 6,   /* 厨房至少压 6 单才值得加派 */
  queueSeatRate: 0.12,  /* 或压单达到座位的一成二，取高者 */
  waitLine: 15,         /* 出餐等到 15 分钟也算压得厉害 */
  avgTicket: 33,        /* 每单大约花的钱，与日结算同一把尺 */
  kitchenPctBase: 25,   /* 后厨占店面四分之一是寻常样子 */
  roundCap: 60, logCap: 40,
};
var _k331PickId = null;   /* 牌子上选中的店，只在界面里 */
var _k331Msg = '';
function _k331Num(v, lo, hi, dft) {
  var n = +v;
  if (!isFinite(n)) return dft;
  return Math.max(lo, Math.min(hi, n));
}
function _k331BadId(id) {
  return id == null || id === '' || id === '__proto__' || id === 'constructor' || id === 'prototype';
}
function _k331Day() {
  try { return Math.floor(GAME.state.time.day); } catch (e) {}
  try { return (typeof gDay !== 'undefined' && isFinite(+gDay)) ? Math.floor(+gDay) : 214; } catch (e) { return 214; }
}
function _k331Date(day) {
  try { if (typeof fmtDate === 'function') return fmtDate(day); } catch (e) {}
  var dt = new Date(2026, 4, 4 + (Math.round(day) - 1)); /* 开业那天是 2026年5月4日 */
  return dt.getFullYear() + '年' + (dt.getMonth() + 1) + '月' + dt.getDate() + '日';
}
function _k331Money(n) { return '¥' + Math.round(n || 0).toLocaleString('zh-CN'); }
function _k331Esc(s) {
  return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;')
    .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
function _k331Stores() {
  try {
    var list = (typeof GAME !== 'undefined' && GAME.state && GAME.state.stores) ? GAME.state.stores.list : null;
    return Array.isArray(list) ? list.filter(function (s) { return s && !_k331BadId(s.id); }) : [];
  } catch (e) { return []; }
}
function _k331StoreById(id) {
  var found = null;
  _k331Stores().forEach(function (s) { if (String(s.id) === String(id)) found = s; });
  return found;
}
function _k331Open(store) { return !!store && (!store.status || store.status === '营业中'); }
function _k331Seats(store) {
  return (store && typeof store.seats === 'number' && isFinite(store.seats) && store.seats > 0)
    ? Math.min(1000, Math.floor(store.seats)) : 60;
}
function _k331Staff(store) {
  return (store && typeof store.staff === 'number' && isFinite(store.staff) && store.staff > 0)
    ? Math.min(200, Math.floor(store.staff)) : 12;
}
/* 门口排队峰值：只认今天或昨天记下的，太久以前的长队不算。 */
function _k331QueuePeak(store, day) {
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
function _k331Lost(store, day) {
  try {
    var cust = (typeof GAME !== 'undefined' && GAME.state && GAME.state.sim2) ? GAME.state.sim2.cust : null;
    var stats = cust && cust.dayStats;
    if (!stats) return null;
    var ds = (stats[day] && stats[day][store.id]) || (stats[day - 1] && stats[day - 1][store.id]) || null;
    if (!ds || !(ds.arrived > 0)) return null;
    var arrived = Math.min(1000000, Math.round(ds.arrived));
    return { arrived: arrived,
      lost: Math.max(0, Math.min(arrived, Math.round(ds.lost || 0))) };
  } catch (e) { return null; }
}
function _k331RosterMode(storeId, day) {
  try {
    var so = (typeof GAME !== 'undefined' && GAME.state) ? GAME.state.storeops : null;
    var rec = (so && so.roster && so.roster.byStore) ? so.roster.byStore[String(storeId)] : null;
    if (!rec || ['lean', 'standard', 'full'].indexOf(rec.mode) < 0) return 'standard';
    if (typeof rec.sinceDay === 'number' && day <= rec.sinceDay) return 'standard';
    return rec.mode;
  } catch (e) { return 'standard'; }
}
/* 店面怎么分的：设计过的店读它的样子（外卖档口、后厨各占
 * 多少），没设计过按寻常样子。 */
function _k331LayoutPct(store, key, dft) {
  try {
    var lay = store && store.design && store.design.layout;
    if (lay && typeof lay[key] === 'number' && isFinite(lay[key])) {
      return Math.max(0, Math.min(60, lay[key]));
    }
  } catch (e) {}
  return dft;
}

/* ---------- 状态：挂 cross.kitchen331，懒种子、坏档清洗 ---------- */
function _k331HasState() {
  try { return !!(typeof GAME !== 'undefined' && GAME.state && GAME.state.cross && GAME.state.cross.kitchen331 && typeof GAME.state.cross.kitchen331 === 'object' && !Array.isArray(GAME.state.cross.kitchen331)); } catch (e) { return false; }
}
function _k331Blank(today) {
  return { v: 1, seq: 0, lastTickDay: today, rounds: [], cooldowns: {},
    stats: { arranged: 0, spent: 0 }, log: [] };
}
function _k331StoreKeyOk(k) {
  if (_k331BadId(k)) return false;
  if (/^-?\d+$/.test(String(k))) return true;
  return _k331Stores().some(function (x) { return String(x.id) === String(k); });
}
/* 坏档清洗：原型键、天文数、重复轮次、同一家店日子重叠的
 * 轮次收回界内。只清洗已有状态、不给旧档添新格。 */
function _k331Clean(st) {
  if (!st || typeof st !== 'object' || Array.isArray(st)) return null;
  var P = KITCHEN331_PARAMS, today = _k331Day();
  st.v = 1;
  st.seq = Math.round(_k331Num(st.seq, 0, 1000000, 0));
  st.lastTickDay = Math.min(today, Math.round(_k331Num(st.lastTickDay, 0, 100000, today)));
  var seen = Object.create(null), rounds = [];
  (Array.isArray(st.rounds) ? st.rounds : []).forEach(function (r) {
    if (!r || typeof r !== 'object' || Array.isArray(r) || _k331BadId(r.id) || seen[r.id]) return;
    if (_k331BadId(r.storeId)) return;
    var startDay = Math.round(_k331Num(r.startDay, today - 60, today + 7, today + 1));
    var endDay = startDay + P.days;
    var overlap = rounds.some(function (x) {
      return String(x.storeId) === String(r.storeId) && startDay < x.endDay && x.startDay < endDay;
    });
    if (overlap) return;
    seen[r.id] = 1;
    rounds.push({
      id: String(r.id), storeId: r.storeId,
      storeName: String(r.storeName || '门店').slice(0, 60),
      day: Math.round(_k331Num(r.day, startDay - 7, startDay, startDay - 1)),
      startDay: startDay, endDay: endDay,
      cost: Math.round(_k331Num(r.cost, 0, 100000, 0)),
      bonus: Math.round(_k331Num(r.bonus, 0, P.bonusCap, 0) * 10000) / 10000,
      kitchenQueue: Math.round(_k331Num(r.kitchenQueue, 0, 1000, 0)),
      waitMin: Math.round(_k331Num(r.waitMin, 0, 120, 0)),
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
  /* 台账超上限只挤已经撤下的轮次，还没开/正管着的不挤掉。 */
  while (keptRounds.length > P.roundCap) {
    var endedIx = -1;
    for (var ri = 0; ri < keptRounds.length; ri++) {
      if (keptRounds[ri].endDay <= today) { endedIx = ri; break; }
    }
    if (endedIx < 0) break;
    keptRounds.splice(endedIx, 1);
  }
  st.rounds = keptRounds;
  st.rounds.forEach(function (r) {
    var m = String(r.id).match(/^k331-(\d+)$/);
    if (m) st.seq = Math.max(st.seq, Math.round(+m[1]) || 0);
  });
  var cooldowns = {};
  var rawC = (st.cooldowns && typeof st.cooldowns === 'object' && !Array.isArray(st.cooldowns)) ? st.cooldowns : {};
  Object.keys(rawC).slice(0, 200).forEach(function (k) {
    if (!_k331StoreKeyOk(k)) return;
    cooldowns[k] = Math.round(_k331Num(rawC[k], 0, today + P.days + P.cooldownDays + 7, 0));
  });
  st.cooldowns = cooldowns;
  var stats = (st.stats && typeof st.stats === 'object' && !Array.isArray(st.stats)) ? st.stats : {};
  st.stats = {
    arranged: Math.round(_k331Num(stats.arranged, 0, 100000, 0)),
    spent: Math.round(_k331Num(stats.spent, 0, 100000000, 0)),
  };
  st.log = (Array.isArray(st.log) ? st.log : []).filter(function (x) { return x && typeof x === 'object' && x.text; })
    .slice(0, P.logCap).map(function (x) {
      return { day: Math.round(_k331Num(x.day, 0, 100000, 0)), text: String(x.text).slice(0, 420) };
    });
  return st;
}
function _k331Peek() {
  if (!_k331HasState()) return null;
  try { return _k331Clean(GAME.state.cross.kitchen331); } catch (e) { return null; }
}
function _k331Ensure() {
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return null;
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object' || Array.isArray(GAME.state.cross)) {
    GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  if (!_k331HasState()) GAME.state.cross.kitchen331 = _k331Blank(_k331Day());
  return _k331Clean(GAME.state.cross.kitchen331);
}
/* 读档后以存档为准：传存档里的 kitchen331，旧档传 undefined 删掉残留。 */
function kitchen331Restore(saved) {
  if (arguments.length === 0) return _k331Peek();
  _k331PickId = null; _k331Msg = ''; /* 上一局选的店与话不带进这一局 */
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return null;
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object' || Array.isArray(GAME.state.cross)) {
    GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  if (saved && typeof saved === 'object' && !Array.isArray(saved)) {
    GAME.state.cross.kitchen331 = _k331Clean(JSON.parse(JSON.stringify(saved)));
  } else {
    delete GAME.state.cross.kitchen331;
  }
  return _k331Peek();
}
function _k331Log(st, day, text) {
  st.log.unshift({ day: day, text: text });
  if (st.log.length > KITCHEN331_PARAMS.logCap) st.log.length = KITCHEN331_PARAMS.logCap;
  try { if (typeof feedAdd === 'function') feedAdd('运营管理中心', '运营', text, '门店'); } catch (e) {}
}
function _k331RoundFor(st, storeId, day) {
  if (!st) return null;
  var found = null;
  st.rounds.forEach(function (r) {
    if (String(r.storeId) === String(storeId) && day >= r.startDay && day < r.endDay) found = r;
  });
  return found;
}
function _k331PendingFor(st, storeId, day) {
  if (!st) return null;
  var found = null;
  st.rounds.forEach(function (r) {
    if (String(r.storeId) === String(storeId) && r.startDay > day) found = r;
  });
  return found;
}

/* 一家店今天的后厨三道工序（只读现算）：备菜/烹制/打包各压
 * 多少单、哪道最堵、出餐等几分钟、走掉的风险多高，能不能
 * 加派帮厨、花多少钱、来客约多几成也一并说清。只看不落键。
 * 单量与占比和订单流同一把尺，两块牌子对得上。 */
function kitchen331View(storeOrId, day) {
  var P = KITCHEN331_PARAMS;
  var store = (storeOrId && typeof storeOrId === 'object') ? storeOrId : _k331StoreById(storeOrId);
  var today = (day == null) ? _k331Day() : Math.round(_k331Num(day, 0, 100000, _k331Day()));
  var view = { store: store || null, today: today, dateText: _k331Date(today),
    seats: 0, staff: 0, cooks: 0, revenue: 0, orders: 0, periodName: '',
    dinePct: 0, pickupPct: 0, deliveryPct: 0,
    queuePeak: 0, kitchenQueue: 0, waitMin: 0,
    stages: [], bottleneck: '', bottleneckName: '',
    abandon: 0, abandonFromReal: false, abandonRiskPct: 0, abandonRiskName: '低',
    kitchenPct: P.kitchenPctBase,
    need: 0, pressed: false, cost: 0, bonus: 0, bonusPct: 0,
    can: false, active: false, pending: false, cooldownUntil: 0,
    startDay: today + 1, endDay: today + 1 + P.days, why: '' };
  if (!store) { view.why = '没找到这家店。'; return view; }
  var dow = ((today - 1) % 7 + 7) % 7; /* 0 周一 … 5 周六 6 周日 */
  var weekend = dow >= 5;
  view.periodName = weekend ? '周末全天都忙' : (dow === 4 ? '周五晚高峰' : '工作日午晚高峰');
  view.seats = _k331Seats(store);
  view.staff = _k331Staff(store);
  view.revenue = Math.round(_k331Num(store.revenue, 0, 10000000, 0));
  view.orders = view.revenue > 0
    ? Math.max(1, Math.round(view.revenue / P.avgTicket))
    : Math.round(view.seats * (weekend ? 2.6 : 2.2));
  /* 三种单的占比：外卖档口越大、外卖自取越多；工作日上班族
   * 点外卖多，周末一家人进店吃的多。与订单流同一口径。 */
  var take = _k331LayoutPct(store, 'take', 10);
  var delivery = _k331Num(0.18 + (take - 10) * 0.008 + (weekend ? -0.02 : 0.03), 0.08, 0.45, 0.2);
  var pickup = _k331Num(0.12 + (take - 10) * 0.004, 0.05, 0.25, 0.12);
  view.deliveryPct = Math.round(delivery * 100);
  view.pickupPct = Math.round(pickup * 100);
  view.dinePct = 100 - view.deliveryPct - view.pickupPct;
  /* 排班厨师数：后厨人手按店员的约三分之一算，排班精简时
   * 上灶的人更少、充足时更多。 */
  var roster = _k331RosterMode(store.id, today);
  var cooks = Math.max(2, view.staff / 3) * (roster === 'lean' ? 0.85 : roster === 'full' ? 1.15 : 1);
  view.cooks = Math.round(cooks * 10) / 10;
  /* 厨房手里压着多少单：单越多、门口排得越长压得越厉害。 */
  view.queuePeak = _k331QueuePeak(store, today);
  var kitchenQueue = Math.round(view.orders * 0.045 + view.queuePeak * 0.15);
  kitchenQueue = Math.max(0, Math.min(Math.round(view.seats * 0.6), kitchenQueue));
  /* 出餐等几分钟：压单除以灶上人手，再看后厨宽不宽敞——
   * 后厨占店面太小转不开身就慢，宽敞就快，至多一成半。 */
  view.kitchenPct = _k331LayoutPct(store, 'kitchen', P.kitchenPctBase);
  var roomFactor = _k331Num(1 + (P.kitchenPctBase - view.kitchenPct) * 0.008, 0.85, 1.15, 1);
  var waitMin = (6 + kitchenQueue / cooks * 2.2) * roomFactor;
  waitMin = Math.round(_k331Num(waitMin, 4, 45, 8));
  var st = _k331Peek();
  var activeRound = _k331RoundFor(st, store.id, today);
  view.active = !!activeRound;
  view.pending = !!_k331PendingFor(st, store.id, today);
  view.cooldownUntil = st ? Math.round(_k331Num(st.cooldowns[String(store.id)], 0, 100000, 0)) : 0;
  /* 帮厨在的日子备菜烹制多两双手，压单和等待都轻一截。 */
  if (view.active) {
    kitchenQueue = Math.round(kitchenQueue * 0.8);
    waitMin = Math.max(4, Math.round(waitMin * 0.85));
  }
  view.kitchenQueue = kitchenQueue;
  view.waitMin = waitMin;
  /* 三道工序各压多少单：打包的单跟着外卖自取走，堂食现炒
   * 的单多压在备菜和烹制；灶上人手越紧，烹制那道堵得越
   * 厉害。分完正好是厨房压着的总数，不多不少。 */
  var packShare = 0.08 + (view.deliveryPct + view.pickupPct) / 100 * 0.30;
  var cookShare = 0.44 + Math.max(0, 0.10 - cooks / Math.max(1, view.seats) * 0.6);
  var prepShare = Math.max(0.10, 1 - packShare - cookShare);
  var shareSum = prepShare + cookShare + packShare;
  var rawStages = [
    { key: 'prep', name: '备菜', share: prepShare / shareSum, hands: Math.max(1, cooks * 0.35), minPer: 1.6 },
    { key: 'cook', name: '烹制', share: cookShare / shareSum, hands: Math.max(1, cooks * 0.45), minPer: 3.2 },
    { key: 'pack', name: '打包', share: packShare / shareSum, hands: Math.max(1, view.staff * 0.12 + take / 20), minPer: 1.2 },
  ];
  var assigned = 0;
  rawStages.forEach(function (s) {
    s.exact = kitchenQueue * s.share;
    s.queue = Math.floor(s.exact);
    assigned += s.queue;
  });
  rawStages.slice().sort(function (a, b) { return (b.exact - b.queue) - (a.exact - a.queue); })
    .forEach(function (s) { if (assigned < kitchenQueue) { s.queue += 1; assigned += 1; } });
  /* 每道工序大约占等待的几分钟：压单越多、一单做得越久、
   * 这道上的人越少，占的等待越长；三道加起来约是总等待。 */
  var weightSum = 0;
  rawStages.forEach(function (s) { s.weight = s.queue * s.minPer / s.hands; weightSum += s.weight; });
  var worst = null;
  view.stages = rawStages.map(function (s) {
    var stageWait = weightSum > 0 ? Math.round(waitMin * s.weight / weightSum * 10) / 10 : 0;
    var out = { key: s.key, name: s.name, queue: s.queue, waitMin: stageWait };
    if (!worst || stageWait > worst.waitMin) worst = out;
    return out;
  });
  view.bottleneck = kitchenQueue > 0 && worst ? worst.key : '';
  view.bottleneckName = kitchenQueue > 0 && worst ? worst.name : '';
  /* 等不及走掉的单与风险：有真记录就用真记录，没有就按等
   * 待长短估；风险高低只看等待。 */
  var lost = _k331Lost(store, today);
  var rate = waitMin <= 10 ? 0.01 : Math.min(0.18, 0.01 + (waitMin - 10) * 0.006);
  view.abandonRiskPct = Math.round(rate * 1000) / 10;
  view.abandonRiskName = waitMin <= 10 ? '低' : waitMin <= 16 ? '中' : '高';
  if (lost) {
    view.abandon = lost.lost;
    view.abandonFromReal = true;
  } else {
    view.abandon = Math.round(view.orders * rate);
  }
  view.need = Math.max(P.minKitchenQueue, Math.ceil(view.seats * P.queueSeatRate));
  view.pressed = kitchenQueue >= view.need || waitMin >= P.waitLine;
  var pressure = Math.min(1, view.queuePeak / view.seats + waitMin / 60);
  view.bonus = Math.round(Math.min(P.bonusCap, P.bonusBase + pressure * P.bonusSlope) * 10000) / 10000;
  view.bonusPct = Math.round(view.bonus * 1000) / 10;
  view.cost = (P.costBasePerDay + view.seats * P.costPerSeatPerDay) * P.days;
  /* 同时至多三家只数与本轮日子重叠的轮次：未来才开的轮次
   * 不占今天这轮的名额，与清洗时的口径一致。 */
  view.concurrent = 0;
  if (st) st.rounds.forEach(function (r) {
    if (view.startDay < r.endDay && r.startDay < view.endDay) view.concurrent++;
  });
  if (!_k331Open(store)) view.why = '这家店眼下没在营业，后厨没单可做。';
  else if (view.active) view.why = '临时帮厨已经在后厨了，备菜烹制有人搭手，这几天不用再加。';
  else if (view.pending) view.why = '已经安排好了，' + _k331Date(view.startDay) + '高峰起临时帮厨就到后厨搭手。';
  else if (view.cooldownUntil > today)
    view.why = '上一轮帮厨刚撤下，人先歇一歇，' + _k331Date(view.cooldownUntil) + '之后再看要不要加。';
  else if (!view.pressed)
    view.why = '后厨三道工序一共压着约 ' + kitchenQueue + ' 单、出餐约等 ' + waitMin +
      ' 分钟，还跟得上，不用花这笔钱。';
  else if (view.concurrent >= P.maxStores)
    view.why = '这几天已经有三家店加派着临时帮厨了，人手就这么多，先紧着最忙的那几家。';
  else view.can = true;
  return view;
}
/* 压单店名单：营业中压得厉害的店，按出餐等待从久到短排。 */
function kitchen331Pressed(day) {
  return _k331Stores().filter(_k331Open)
    .map(function (s) { return kitchen331View(s, day); })
    .filter(function (v) { return v.pressed; })
    .sort(function (a, b) { return b.waitMin - a.waitMin || b.kitchenQueue - a.kitchenQueue; });
}
/* 因果单一出口：帮厨只从这里多带一截来客，至多多 1.5%，
 * 且与打包台合起来至多多 2%。没加派、日子不对、店没营业
 * 恒为 1。
 * v3.34 逐单备料账：加急补货多带的那截也只从这里进来做差
 * 额合并——补货单独至多多 0.8 个百分点，与打包台、帮厨三
 * 截合起来仍至多多 2%。补货那份只在 orderInvRestockBonus
 * 在场时才读；没补货（增量为 0）时本函数返回值与旧版逐位
 * 一致，补货文件没拼入也照常。 */
function kitchen331TrafficFactor(storeOrId, day) {
  var st = _k331Peek();
  var store = (storeOrId && typeof storeOrId === 'object') ? storeOrId : _k331StoreById(storeOrId);
  if (!store || _k331BadId(store.id) || !_k331Open(store)) return 1;
  var d = (day == null) ? _k331Day() : Math.round(_k331Num(day, 0, 100000, _k331Day()));
  var round = st ? _k331RoundFor(st, store.id, d) : null;
  var helperBonus = round ? Math.min(KITCHEN331_PARAMS.bonusCap, round.bonus) : 0;
  var restockBonus = 0;
  try {
    if (typeof orderInvRestockBonus === 'function') {
      var rb = +orderInvRestockBonus(store, d);
      if (isFinite(rb) && rb > 0) restockBonus = Math.min(0.008, rb);
    }
  } catch (e) { restockBonus = 0; }
  if (!round && restockBonus <= 0) return 1;
  var bonus = helperBonus + restockBonus;
  /* 三截合算封顶：帮厨+补货先守合起来多 2%（没补货时帮厨
   * 至多多 1.5%，这道封顶不 binding、数字不变）。 */
  if (restockBonus > 0) bonus = Math.min(bonus, KITCHEN331_PARAMS.sharedCap);
  /* 与打包台合算：打包台已经多带的那截先算，这里只补到合
   * 起来多 2% 为止，同一批客人（等出餐的、怕扑空的）不重
   * 复算。 */
  var packF = 1;
  try {
    if (typeof storeOrderTrafficFactor === 'function') {
      packF = +storeOrderTrafficFactor(store, d);
      if (isFinite(packF) && packF > 1) {
        bonus = Math.min(bonus, Math.max(0, (1 + KITCHEN331_PARAMS.sharedCap) / packF - 1));
      } else packF = 1;
    }
  } catch (e) { packF = 1; }
  /* 补货在场时再守与宏观形势合起来至多多一成：打包台那截
   * 只预留了帮厨的余量，补货这截在这里自己让出来，向下取
   * 四位小数免得四舍五入顶过一成。没补货不走这道，数字与
   * 旧版逐位一致。 */
  if (restockBonus > 0) {
    try {
      if (typeof macroDemandFactor === 'function') {
        var macF = +macroDemandFactor();
        if (isFinite(macF) && macF > 1) {
          var cap = 1.10 / (macF * packF) - 1;
          bonus = Math.floor((Math.min(bonus, Math.max(0, cap)) + 1e-9) * 10000) / 10000;
        }
      }
    } catch (e) {}
  }
  return Math.round((1 + bonus) * 10000) / 10000;
}
/* 大额聚合门：与其它部门同一道门。被拦返回结果，没拦返回 null。 */
function _k331Gate(fee, opts, what) {
  if (typeof governanceMajorExecuteGate !== 'function') return null;
  var gate = null;
  try { gate = governanceMajorExecuteGate('invest', fee, opts, { boardCheck: true, boardConsume: true }); }
  catch (e) {
    return { ok: false, reason: 'gate', cost: fee, msg: '老板那边还没核对清楚，' + what + '先放一放，核对完再办，钱一分没动。' };
  }
  if (!gate) return null;
  return {
    ok: false, reason: 'gate', cost: fee,
    needFounderConfirm: !!gate.needFounderConfirm,
    founderMustDecide: !!gate.founderMustDecide,
    blockedBy: gate.blockedBy || [],
    msg: (gate.reason || '这件大事须你亲手拍板') + '。' + what + '要花 ' + _k331Money(fee) + '，没确认之前一分钱不动。',
  };
}
function _k331GateRollback(opts) {
  try { if (typeof governanceMajorGateRollback === 'function') governanceMajorGateRollback(opts); } catch (e) {}
}
function _k331GateCommit(opts) {
  try { if (typeof governanceMajorGateCommit === 'function') governanceMajorGateCommit(opts); } catch (e) {}
}
function _k331Opts(opts) {
  return (opts && typeof opts === 'object' && !Array.isArray(opts)) ? opts : {};
}
/* 老板亲手加派临时帮厨：先核压单与重复，全过了才真扣钱、
 * 才落键；拒绝时一分不动。 */
function kitchen331AddHelper(storeId, opts) {
  opts = _k331Opts(opts);
  var view = kitchen331View(storeId);
  if (!view.can) return { ok: false, reason: 'blocked', msg: view.why, view: view };
  var blocked = _k331Gate(view.cost, opts, '给' + view.store.name + '加派临时帮厨');
  if (blocked) { blocked.view = view; return blocked; }
  var why = '加派临时帮厨：' + view.store.name + '后厨压着约 ' + view.kitchenQueue +
    ' 单、出餐约等 ' + view.waitMin + ' 分钟，加派两名临时帮厨管四天';
  var paid = false;
  try {
    paid = !!(typeof GAME !== 'undefined' && GAME.mut && GAME.mut.money &&
      typeof GAME.mut.money.spend === 'function' &&
      GAME.mut.money.spend(view.cost, why,
        { acct: 'labor', bizRef: { type: 'kitchen331', id: String(view.store.id) }, memo: why }));
  } catch (e) { paid = false; }
  if (!paid) {
    _k331GateRollback(opts);
    return { ok: false, reason: 'cash', view: view,
      msg: '现金不够，这轮帮厨先放一放，高峰先靠后厨人手顶着。' };
  }
  _k331GateCommit(opts);
  var st = _k331Ensure();
  var round = { id: 'k331-' + (++st.seq), storeId: view.store.id,
    storeName: String(view.store.name || '门店'), day: view.today,
    startDay: view.startDay, endDay: view.endDay, cost: view.cost,
    bonus: view.bonus, kitchenQueue: view.kitchenQueue,
    waitMin: view.waitMin, endedLogged: false };
  st.rounds.unshift(round);
  while (st.rounds.length > KITCHEN331_PARAMS.roundCap) {
    var endedIx = -1;
    for (var ri = st.rounds.length - 1; ri >= 0; ri--) {
      if (st.rounds[ri].endDay <= view.today) { endedIx = ri; break; }
    }
    if (endedIx < 0) break;
    st.rounds.splice(endedIx, 1);
  }
  st.cooldowns[String(view.store.id)] = view.endDay + KITCHEN331_PARAMS.cooldownDays;
  st.stats.arranged += 1;
  st.stats.spent += view.cost;
  var text = view.store.name + '后厨压着约 ' + view.kitchenQueue + ' 单、出餐约等 ' +
    view.waitMin + ' 分钟，临时帮厨加派上了，花了 ' + _k331Money(view.cost) +
    '。' + _k331Date(view.startDay) + '高峰起备菜烹制多两双手，客人少等一会儿，来客约多 ' +
    view.bonusPct + '%（与打包台合起来至多多 2%），管到' + _k331Date(view.endDay - 1) + '。';
  _k331Log(st, view.today, text);
  _k331Msg = '✔ ' + text;
  return { ok: true, round: round, cost: view.cost, bonus: view.bonus, msg: _k331Msg };
}
/* 日界：把撤下的轮次补记一笔。没加派过不建状态、不落键；
 * 重复调、跳天调都只记一次。 */
function kitchen331Tick(day) {
  var st = _k331Peek();
  if (!st) return { ended: 0 };
  var today = (day == null) ? _k331Day() : Math.round(_k331Num(day, 0, 100000, _k331Day()));
  var ended = 0;
  st.rounds.forEach(function (r) {
    if (!r.endedLogged && r.endDay <= today) {
      r.endedLogged = true;
      ended++;
      _k331Log(st, r.endDay, r.storeName + '的临时帮厨到' + _k331Date(r.endDay - 1) +
        '就撤下了，后厨回到平常的人手。');
    }
  });
  if (today > st.lastTickDay) st.lastTickDay = today;
  return { ended: ended };
}

/* ---------- 牌子：压单名单 + 三道工序 + 动作按钮 ---------- */
function kitchen331Pick(storeId) {
  _k331PickId = (_k331PickId != null && String(_k331PickId) === String(storeId)) ? null : storeId;
  return _k331PickId;
}
function _k331WaitWords(v) {
  if (v.waitMin <= 8) return '出餐挺利索，客人基本不用干等';
  if (v.waitMin <= 14) return '高峰时要等一会儿，还在客人能接受的份上';
  if (v.waitMin <= 22) return '高峰压单明显，' + (v.bottleneckName || '后厨') + '那道最堵';
  return '后厨堵得厉害，等不及走掉的客人不会少';
}
function kitchenCardHTML() {
  kitchen331Tick();
  var stores = _k331Stores().filter(_k331Open);
  var h = '<div class="k331">';
  h += '<div class="k331-note">看看每家店后厨三道工序忙成什么样：备菜、烹制、打包各压了多少单，' +
    '哪道最堵、出餐要等几分钟。压得厉害的店，可以加派临时帮厨管四天，客人少等一会儿，' +
    '来客约多一截（至多多 1.5%，与打包台合起来至多多 2%）。点一家店，先看清再决定。</div>';
  if (_k331Msg) h += '<div class="k331-msg" role="status">' + _k331Esc(_k331Msg) + '</div>';
  if (!stores.length) {
    h += '<div class="k331-note">眼下没有营业中的门店，后厨没单可做。</div></div>';
    return h;
  }
  var pressed = kitchen331Pressed();
  h += '<div class="k331-note">' + (pressed.length
    ? '眼下压单最厉害的是' + pressed.slice(0, 3).map(function (v) {
        return _k331Esc(v.store.name) + '（压约 ' + v.kitchenQueue + ' 单 · 等约 ' + v.waitMin + ' 分钟）';
      }).join('、') + '。'
    : '眼下各家店后厨都还跟得上，没有压单厉害的店。') + '</div>';
  stores.forEach(function (s) {
    var v = kitchen331View(s);
    var picked = _k331PickId != null && String(_k331PickId) === String(s.id);
    h += '<div class="k331-row' + (picked ? ' on' : '') + '">' +
      '<button class="k331-pick" style="min-height:44px" aria-pressed="' + (picked ? 'true' : 'false') +
      '" title="' + _k331Esc(s.name) + '" onclick="kitchen331Pick(\'' +
      _k331Esc(String(s.id)).replace(/'/g, '') + '\');kitchen331Refresh()">' +
      (picked ? '● ' : '○ ') + '<span class="k331-name">' + _k331Esc(s.name) + '</span>' +
      '<span class="k331-amt">后厨压约 ' + v.kitchenQueue + ' 单 · 等约 ' + v.waitMin + ' 分钟' +
      (v.bottleneckName ? ' · ' + _k331Esc(v.bottleneckName) + '最堵' : '') + '</span></button>';
    if (picked) {
      h += '<div class="k331-detail" role="status">' +
        '<div class="k331-line"><span>' + _k331Esc(v.dateText) + ' · ' + _k331Esc(v.periodName) +
        '</span><b>今天约 ' + v.orders + ' 单</b></div>' +
        '<div class="k331-line"><span>堂食 ' + v.dinePct + '%</span>' +
        '<span>自取 ' + v.pickupPct + '%</span>' +
        '<span>外卖 ' + v.deliveryPct + '%</span>' +
        '<span>灶上约 ' + v.cooks + ' 人</span></div>';
      v.stages.forEach(function (stage) {
        var pct = v.kitchenQueue > 0 ? Math.round(stage.queue / v.kitchenQueue * 100) : 0;
        h += '<div class="k331-line"><span>' + _k331Esc(stage.name) +
          (stage.key === v.bottleneck ? '（最堵）' : '') + '</span><b>压约 ' + stage.queue +
          ' 单 · 约占等待 ' + stage.waitMin + ' 分钟</b></div>' +
          '<div class="k331-bar" aria-hidden="true" style="height:10px;border-radius:5px;background:#e8e0d0;overflow:hidden">' +
          '<i style="display:block;height:10px;width:' + pct + '%;background:' +
          (stage.key === v.bottleneck ? '#b23a2e' : '#c96f2e') + '"></i></div>';
      });
      h += '<div class="k331-line"><span>出餐大约等</span><b>' + v.waitMin + ' 分钟</b></div>' +
        '<div class="k331-note">' + _k331WaitWords(v) + '。</div>' +
        /* v3.33 门店轮动一小步：按最堵那道工序给备料供需一句实话，只读现账不另算。 */
        (v.bottleneck ? '<div class="k331-note">眼下' + _k331Esc(v.bottleneckName) +
          '最吃紧：' + (v.bottleneck === 'prep' ? '开餐前先把主料切配齐，免得高峰现切现等。'
            : v.bottleneck === 'pack' ? '打包台先备足餐盒袋子，外卖单别堵在最后一道。'
            : '灶上火力就是瓶颈，加派帮厨或错峰接单才解得开。') + '</div>' : '') +
        '<div class="k331-line"><span>等不及走掉</span><b>约 ' + v.abandon + ' 单' +
        (v.abandonFromReal ? '（这两天真记下的）' : '') + ' · 风险' + _k331Esc(v.abandonRiskName) + '</b></div>' +
        '<div class="k331-line"><span>座位 / 门口排队峰值</span><b>' + v.seats + ' / ' + v.queuePeak + ' 人</b></div>' +
        (v.can
          ? '<div class="k331-line"><span>加派临时帮厨管四天要花</span><b>' + _k331Money(v.cost) + '</b></div>' +
            '<div class="k331-line"><span>' + _k331Esc(_k331Date(v.startDay)) +
            '起，来客约多</span><b>' + v.bonusPct + '%</b></div>' +
            '<button class="actBtn k331-go" style="min-height:44px" onclick="kitchen331Act(\'' +
            _k331Esc(String(s.id)).replace(/'/g, '') + '\')">加派临时帮厨 · ' +
            _k331Money(v.cost) + '</button>'
          : '<div class="k331-note">' + _k331Esc(v.why) + '</div>') +
        '</div>';
    }
    h += '</div>';
  });
  var st = _k331Peek();
  if (st && st.log.length) {
    h += '<div class="k331-log">';
    st.log.slice(0, 4).forEach(function (e) {
      h += '<div class="k331-note">' + _k331Esc(e.text) + '</div>';
    });
    h += '</div>';
  }
  h += '</div>';
  return h;
}
function kitchen331Refresh() {
  try {
    var box = (typeof document !== 'undefined') ? document.getElementById('kitchen331Box') : null;
    if (box) box.innerHTML = kitchenCardHTML();
  } catch (e) {}
}
function kitchen331Act(storeId) {
  var r = kitchen331AddHelper(storeId, {});
  if (r && r.needFounderConfirm) {
    var yes = false;
    try { yes = typeof confirm === 'function' && !!confirm(r.msg + '\n确认要办吗？'); } catch (e) {}
    if (yes) r = kitchen331AddHelper(storeId, { founderConfirmed: true });
  }
  if (!r.ok) _k331Msg = r.msg;
  kitchen331Refresh();
  return r;
}
function kitchenMount(el) {
  if (!el || typeof document === 'undefined') return false;
  var card = document.createElement('div');
  card.className = 'miniCard glass';
  card.style.marginBottom = '12px';
  card.innerHTML = '<h4>后厨三道工序</h4><div id="kitchen331Box">' + kitchenCardHTML() + '</div>';
  el.appendChild(card);
  return true;
}
