/* ================= 门店逐单评价（sandbox/order-review-ops.js）v3.36 =================
 * 门店经营模拟第四小步：在 v3.28 订单流、v3.31 厨房队列、
 * v3.34 逐单备料账之上，把每一单客人吃完怎么评价摆到台面
 * 上，再给老板一个亲手能办的动作，不另造一本营收账：
 *   ① 逐单评价只读现账现算：日订单量与出餐等待读订单流/厨
 *      房现账，备料充足率读逐单备料账（哪一样没拼入就按同
 *      一把尺折），再看店面健康与人手松紧，派生好评/中评/
 *      差评占比与条数、五分制评分、差评主因（等太久/售罄
 *      扑空/口味不合各占多少）。同样的一天同样的店，读数每
 *      次都一样；只摆数时不乘任何账、不落键、不动钱，开局
 *      数字零变化；关着门的店、没有营业店都明说，不摆假数；
 *   ② 老板亲手一动作：差评够多的店，老板亲手回访差评客人
 *      ——逐个致歉、送致歉券，花一笔钱管四天（明天起），
 *      被回访的客人气消了、口碑回暖，评分约能修回一截。
 *      差评很少/没有差评、已经回访着、刚回访完还在歇、现
 *      金不够、店没营业，都拒绝且一分不动、不落键；同一家
 *      店同一时间只回访一轮，全公司同时至多三家，回访完歇
 *      六天才能再回访，防连点刷来客。大额走与其它部门同一
 *      道核对门；
 *   ③ 因果单一出口：回访多带的来客只经
 *      orderReview336TrafficFactor 一处进账，单独至多多 0.6
 *      个百分点；算好处时先看打包台、帮厨、补货已经多带了
 *      多少（读 storeOrderTrafficFactor 与
 *      kitchen331TrafficFactor 两个既有出口的返回值，补货那
 *      截已含在厨房出口里），只补到四截合起来至多多 2% 为
 *      止，与宏观形势合起来至多多一成，同一批客人不重复
 *      算。没回访恒为 1、且不去读那两个出口，开局与旧版逐
 *      位一致。钱只经 GAME.mut.money.spend 真扣一次。两个
 *      既有出口都不读本文件，无互调绕圈。
 * 状态挂 GAME.state.cross.orderreview336（随全量克隆进存
 * 档，格式仍为 1），只在真回访成功后才建；旧档没有这一格
 * 照常打开。文案只写游戏世界里的事（哪家店差评多、差评客
 * 人在气什么、花多少钱、哪天起管用、评分约修回多少）。
 * 集成（集成组）：
 *   - 拼入顺序：排在 order-inv-ops.js 之后（只读它的备料
 *     充足率与厨房/订单流的等待，任一没拼入也不报错）；
 *   - 总部总览（hq.js secHQ 总览段，orderInvMount 那一行
 *     旁）加一行：
 *       if (typeof orderReview336Mount === 'function') orderReview336Mount(B);
 *   - 日界（sim.js，kitchen331Tick 那一行旁）加一行：
 *       try { if (typeof orderReview336Tick === 'function') orderReview336Tick(day); } catch (e) {}
 *     不调也不丢账，打开牌子会把回访完的日子补记；
 *   - 读档（save.js，orderinv334 那一行旁）加一行：
 *       try { if (typeof orderReview336Restore === 'function') orderReview336Restore(g && g.cross ? _saveClone(g.cross.orderreview336) : undefined); else _saveForceSubkey(GAME.state.cross, g && g.cross, 'orderreview336'); } catch (e) { notePartial('domain:cross:restore-threw'); }
 *   - 来客影响只接一处：storeops/storeops.js 的
 *     storeOpsTrafficFactor 里、厨房 kitchen331TrafficFactor
 *     那一行之后（同一段 try 内或紧随其后）加
 *       try { if (typeof orderReview336TrafficFactor === 'function') { var _orF = orderReview336TrafficFactor(store, d); if (typeof _orF === 'number' && isFinite(_orF) && _orF > 0) f *= _orF; } } catch (e) {}
 *     不要再叠一层上限（本文件已与打包台/帮厨/补货合算至
 *     多多 2%、与宏观合算至多多一成），也不要再往厨房出口
 *     里合并一遍——回访的好处只从这一处进来，乘两次就是双
 *     计。不要接到营收、翻台或评分的别处。
 * 函数名查重：orderReview336 / ORDERREVIEW336 / _or336 前缀
 * 在 sandbox 内无重名（2026-12-16 grep 核过）。 */
var ORDERREVIEW336_PARAMS = {
  days: 4,               /* 回访一轮管四天，明天起口碑回暖 */
  cooldownDays: 6,       /* 回访完后歇六天才能再回访 */
  maxStores: 3,          /* 全公司同时至多三家店回访着 */
  bonusCap: 0.006,       /* 回访来客单独至多多 0.6 个百分点 */
  sharedCap: 0.02,       /* 与打包台/帮厨/补货合起来至多多 2% */
  bonusBase: 0.002,      /* 差评越多，回访挽回的客人越接近上限 */
  bonusSlope: 0.0004,    /* 差评占比每多一个百分点，好处多这么多 */
  reviewRate: 0.32,      /* 约三成二的单子客人会留评价 */
  minBadCount: 4,        /* 差评至少这么多条才值得老板亲手回访 */
  minBadPct: 5,          /* 差评占比至少这么高才值得回访 */
  repairKeep: 0.6,       /* 回访管着的日子，差评约只剩六成 */
  visitCap: 24,          /* 一轮至多亲手回访这么多位差评客人 */
  costBase: 150,         /* 回访一轮的底子钱（致歉券、茶水点心） */
  costPerGuest: 60,      /* 每回访一位客人约花这么多 */
  costCap: 3000,
  avgTicket: 33,         /* 每单大约花的钱，与订单流同一把尺 */
  roundCap: 60, logCap: 40,
};
var ORDERREVIEW336_CAUSES = [
  { key: 'wait',    name: '等太久' },
  { key: 'sellout', name: '售罄扑空' },
  { key: 'taste',   name: '口味不合' },
];
var _or336Msg = '';
function _or336Num(v, lo, hi, dft) {
  var n = +v;
  if (!isFinite(n)) return dft;
  return Math.max(lo, Math.min(hi, n));
}
function _or336BadId(id) {
  return id == null || id === '' || id === '__proto__' || id === 'constructor' || id === 'prototype';
}
function _or336Day() {
  try { return Math.floor(GAME.state.time.day); } catch (e) {}
  try { return (typeof gDay !== 'undefined' && isFinite(+gDay)) ? Math.floor(+gDay) : 214; } catch (e) { return 214; }
}
function _or336Date(day) {
  try { if (typeof fmtDate === 'function') return fmtDate(day); } catch (e) {}
  var dt = new Date(2026, 4, 4 + (Math.round(day) - 1)); /* 开业那天是 2026年5月4日 */
  return dt.getFullYear() + '年' + (dt.getMonth() + 1) + '月' + dt.getDate() + '日';
}
function _or336Money(n) { return '¥' + Math.round(n || 0).toLocaleString('zh-CN'); }
function _or336Esc(s) {
  return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;')
    .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
function _or336Stores() {
  try {
    var list = (typeof GAME !== 'undefined' && GAME.state && GAME.state.stores) ? GAME.state.stores.list : null;
    return Array.isArray(list) ? list.filter(function (s) { return s && !_or336BadId(s.id); }) : [];
  } catch (e) { return []; }
}
function _or336StoreById(id) {
  var found = null;
  _or336Stores().forEach(function (s) { if (String(s.id) === String(id)) found = s; });
  return found;
}
/* 直传门店对象也只认真实名单里那一家：名单上没有的假店
 * 对象一律当没找到，假店自带的座位营收不算数、不花钱。 */
function _or336ResolveStore(storeOrId) {
  if (storeOrId && typeof storeOrId === 'object') {
    return _or336BadId(storeOrId.id) ? null : _or336StoreById(storeOrId.id);
  }
  return _or336StoreById(storeOrId);
}
function _or336Open(store) { return !!store && (!store.status || store.status === '营业中'); }
function _or336Seats(store) {
  return (store && typeof store.seats === 'number' && isFinite(store.seats) && store.seats > 0)
    ? Math.min(1000, Math.floor(store.seats)) : 60;
}
function _or336Staff(store) {
  return (store && typeof store.staff === 'number' && isFinite(store.staff) && store.staff > 0)
    ? Math.min(200, Math.floor(store.staff)) : 12;
}
function _or336CauseOk(k) {
  return ORDERREVIEW336_CAUSES.some(function (c) { return c.key === k; });
}
function _or336CauseName(k) {
  var found = '';
  ORDERREVIEW336_CAUSES.forEach(function (c) { if (c.key === k) found = c.name; });
  return found;
}
/* 把总数按权重分成整数份，分完正好是总数，不多不少；
 * 余数给零头最大的那份，同样输入每次分得一样。 */
function _or336Allocate(total, weights) {
  var out = weights.map(function () { return 0; });
  total = Math.max(0, Math.round(total));
  if (!total) return out;
  var sum = 0;
  weights.forEach(function (w) { sum += Math.max(0, w); });
  if (!(sum > 0)) { out[0] = total; return out; }
  var assigned = 0;
  var exact = weights.map(function (w, i) {
    var e = total * Math.max(0, w) / sum;
    out[i] = Math.floor(e);
    assigned += out[i];
    return { i: i, frac: e - out[i] };
  });
  exact.sort(function (a, b) { return b.frac - a.frac || a.i - b.i; });
  for (var k = 0; assigned < total && k < exact.length; k++) {
    out[exact[k].i] += 1;
    assigned += 1;
  }
  return out;
}
/* 日订单量与出餐等待：先读厨房现账，再读订单流现账，读不到
 * 按同一把尺折（日营收÷每单约 33 元、座位翻台、压单等待），
 * 不另记账。 */
function _or336OrdersWait(store, day) {
  /* 日单量钳到门店量级：每座位一天至多按二十单算，坏账
   * 塞进天文单量也不把评价条数毒成无穷大。 */
  var cap = _or336Seats(store) * 20;
  try {
    if (typeof kitchen331View === 'function') {
      var kv = kitchen331View(store, day);
      if (kv && typeof kv.orders === 'number' && isFinite(kv.orders) && kv.orders > 0) {
        return { orders: Math.min(cap, Math.round(kv.orders)),
          waitMin: Math.round(_or336Num(kv.waitMin, 0, 120, 8)),
          kitchenQueue: Math.round(_or336Num(kv.kitchenQueue, 0, 1000, 0)) };
      }
    }
  } catch (e) {}
  try {
    if (typeof storeOrderView === 'function') {
      var ov = storeOrderView(store, day);
      if (ov && typeof ov.orders === 'number' && isFinite(ov.orders) && ov.orders > 0) {
        return { orders: Math.min(cap, Math.round(ov.orders)),
          waitMin: Math.round(_or336Num(ov.waitMin, 0, 120, 8)),
          kitchenQueue: Math.round(_or336Num(ov.kitchenQueue, 0, 1000, 0)) };
      }
    }
  } catch (e) {}
  var P = ORDERREVIEW336_PARAMS;
  var dow = ((day - 1) % 7 + 7) % 7;
  var weekend = dow >= 5;
  var seats = _or336Seats(store);
  var revenue = Math.round(_or336Num(store.revenue, 0, 10000000, 0));
  var orders = revenue > 0
    ? Math.max(1, Math.round(revenue / P.avgTicket))
    : Math.round(seats * (weekend ? 2.6 : 2.2));
  var kitchenQueue = Math.max(0, Math.min(Math.round(seats * 0.6), Math.round(orders * 0.045)));
  var cooks = Math.max(2, _or336Staff(store) / 3);
  var waitMin = Math.round(_or336Num(6 + kitchenQueue / cooks * 2.2, 4, 45, 8));
  return { orders: Math.min(cap, orders), waitMin: waitMin, kitchenQueue: kitchenQueue };
}
/* 备料充足率：先读逐单备料账，读不到按座位备料量与单量比
 * （每座位按约 2.75 单的量备，与备料账同一把尺）。 */
function _or336Suff(store, day, orders) {
  try {
    if (typeof orderInvView === 'function') {
      var iv = orderInvView(store, day);
      if (iv && iv.open && typeof iv.suffPct === 'number' && isFinite(iv.suffPct)) {
        return { suffPct: Math.round(_or336Num(iv.suffPct, 0, 1000, 100) * 10) / 10,
          selloutPeriod: String(iv.selloutPeriod || '') };
      }
    }
  } catch (e) {}
  var suff = orders > 0 ? _or336Seats(store) * 2.75 / orders * 100 : 100;
  suff = Math.round(_or336Num(suff, 0, 1000, 100) * 10) / 10;
  return { suffPct: suff,
    selloutPeriod: suff >= 100 ? '' : suff < 38 ? '午市' : suff < 80 ? '晚市' : '夜宵' };
}

/* ---------- 状态：挂 cross.orderreview336，懒种子、坏档清洗 ---------- */
function _or336HasState() {
  try { return !!(typeof GAME !== 'undefined' && GAME.state && GAME.state.cross && GAME.state.cross.orderreview336 && typeof GAME.state.cross.orderreview336 === 'object' && !Array.isArray(GAME.state.cross.orderreview336)); } catch (e) { return false; }
}
function _or336Blank(today) {
  return { v: 1, seq: 0, lastTickDay: today, rounds: [], cooldowns: {},
    stats: { followUps: 0, spent: 0 }, log: [] };
}
function _or336StoreKeyOk(k) {
  if (_or336BadId(k)) return false;
  return _or336Stores().some(function (x) { return String(x.id) === String(k); });
}
/* 坏档清洗：原型键、天文数、重复轮次、同一家店日子重叠、早
 * 已过期的轮次收回界内。只清洗已有状态、不给旧档添新格。 */
function _or336Clean(st) {
  if (!st || typeof st !== 'object' || Array.isArray(st)) return null;
  var P = ORDERREVIEW336_PARAMS, today = _or336Day();
  st.v = 1;
  st.seq = Math.round(_or336Num(st.seq, 0, 1000000, 0));
  st.lastTickDay = Math.min(today, Math.round(_or336Num(st.lastTickDay, 0, 100000, today)));
  var seen = Object.create(null), rounds = [];
  (Array.isArray(st.rounds) ? st.rounds : []).forEach(function (r) {
    if (!r || typeof r !== 'object' || Array.isArray(r) || _or336BadId(r.id) || seen[r.id]) return;
    if (!_or336StoreKeyOk(r.storeId)) return; /* 名单上没有的店，轮次不算数、不占三家名额 */
    if (!(+r.cost >= P.costBase + P.costPerGuest)) return; /* 没真花过钱的轮次不白给来客好处 */
    if (isFinite(+r.startDay) && +r.startDay < today - 60 - P.days) return; /* 早已过期的轮次清掉 */
    var startDay = Math.round(_or336Num(r.startDay, today - 60, today + 7, today + 1));
    var endDay = startDay + P.days;
    if (endDay < today - 60) return; /* 过期太久的轮次直接清掉 */
    var overlap = rounds.some(function (x) {
      return String(x.storeId) === String(r.storeId) && startDay < x.endDay && x.startDay < endDay;
    });
    if (overlap) return;
    seen[r.id] = 1;
    rounds.push({
      id: String(r.id), storeId: r.storeId,
      storeName: String(r.storeName || '门店').slice(0, 60),
      day: Math.round(_or336Num(r.day, startDay - 7, startDay, startDay - 1)),
      startDay: startDay, endDay: endDay,
      cost: Math.round(_or336Num(r.cost, 0, P.costCap, 0)),
      bonus: Math.round(_or336Num(r.bonus, 0, P.bonusCap, 0) * 10000) / 10000,
      badCount: Math.round(_or336Num(r.badCount, 0, 100000, 0)),
      badPct: Math.round(_or336Num(r.badPct, 0, 100, 0) * 10) / 10,
      visited: Math.round(_or336Num(r.visited, 0, P.visitCap, 0)),
      mainCause: _or336CauseOk(r.mainCause) ? r.mainCause : 'wait',
      endedLogged: !!r.endedLogged,
    });
  });
  /* 全公司同时至多三家回访着：坏档塞十家同时生效的轮次，
   * 按先后只留三家，多的丢掉，不绕过上限刷来客。 */
  var keptRounds = [];
  rounds.forEach(function (r) {
    var concurrent = keptRounds.filter(function (x) {
      return r.startDay < x.endDay && x.startDay < r.endDay;
    }).length;
    if (concurrent < P.maxStores) keptRounds.push(r);
  });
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
    var m = String(r.id).match(/^or336-(\d+)$/);
    if (m) st.seq = Math.max(st.seq, Math.round(+m[1]) || 0);
  });
  var cooldowns = {};
  var rawC = (st.cooldowns && typeof st.cooldowns === 'object' && !Array.isArray(st.cooldowns)) ? st.cooldowns : {};
  Object.keys(rawC).slice(0, 200).forEach(function (k) {
    if (!_or336StoreKeyOk(k)) return;
    cooldowns[k] = Math.round(_or336Num(rawC[k], 0, today + P.days + P.cooldownDays + 7, 0));
  });
  st.cooldowns = cooldowns;
  var stats = (st.stats && typeof st.stats === 'object' && !Array.isArray(st.stats)) ? st.stats : {};
  st.stats = {
    followUps: Math.round(_or336Num(stats.followUps, 0, 100000, 0)),
    spent: Math.round(_or336Num(stats.spent, 0, 100000000, 0)),
  };
  st.log = (Array.isArray(st.log) ? st.log : []).filter(function (x) { return x && typeof x === 'object' && x.text; })
    .slice(0, P.logCap).map(function (x) {
      return { day: Math.round(_or336Num(x.day, 0, 100000, 0)), text: String(x.text).slice(0, 420) };
    });
  /* 坏档塞进来的多余格子一律不留 */
  Object.keys(st).forEach(function (k) {
    if (['v', 'seq', 'lastTickDay', 'rounds', 'cooldowns', 'stats', 'log'].indexOf(k) < 0) delete st[k];
  });
  return st;
}
function _or336Peek() {
  if (!_or336HasState()) return null;
  try { return _or336Clean(GAME.state.cross.orderreview336); } catch (e) { return null; }
}
function _or336Ensure() {
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return null;
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object' || Array.isArray(GAME.state.cross)) {
    GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  if (!_or336HasState()) GAME.state.cross.orderreview336 = _or336Blank(_or336Day());
  return _or336Clean(GAME.state.cross.orderreview336);
}
/* 读档后以存档为准：传存档里的 orderreview336，旧档传 undefined 删掉残留。 */
function orderReview336Restore(saved) {
  if (arguments.length === 0) return _or336Peek();
  _or336Msg = ''; /* 上一局的话不带进这一局 */
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return null;
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object' || Array.isArray(GAME.state.cross)) {
    GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  if (saved && typeof saved === 'object' && !Array.isArray(saved)) {
    GAME.state.cross.orderreview336 = _or336Clean(JSON.parse(JSON.stringify(saved)));
  } else {
    delete GAME.state.cross.orderreview336;
  }
  return _or336Peek();
}
function _or336Log(st, day, text) {
  st.log.unshift({ day: day, text: text });
  if (st.log.length > ORDERREVIEW336_PARAMS.logCap) st.log.length = ORDERREVIEW336_PARAMS.logCap;
  try { if (typeof feedAdd === 'function') feedAdd('运营管理中心', '运营', text, '门店'); } catch (e) {}
}
function _or336RoundFor(st, storeId, day) {
  if (!st) return null;
  var found = null;
  st.rounds.forEach(function (r) {
    if (String(r.storeId) === String(storeId) && day >= r.startDay && day < r.endDay) found = r;
  });
  return found;
}
function _or336PendingFor(st, storeId, day) {
  if (!st) return null;
  var found = null;
  st.rounds.forEach(function (r) {
    if (String(r.storeId) === String(storeId) && r.startDay > day) found = r;
  });
  return found;
}
function _or336Score(goodPct, midPct, badPct) {
  /* 好评约五星、中评约三星、差评约一星，折成五分制评分 */
  return Math.round((goodPct * 5 + midPct * 3 + badPct * 1) / 100 * 100) / 100;
}

/* 一家店今天的逐单评价（只读现算）：好评/中评/差评占比与条
 * 数、评分、差评主因，能不能亲手回访、花多少钱、来客约多几
 * 成、评分约修回多少也一并说清。只看不落键、不动钱。 */
function orderReview336View(storeOrId, day) {
  var P = ORDERREVIEW336_PARAMS;
  var store = _or336ResolveStore(storeOrId);
  var today = (day == null) ? _or336Day() : Math.round(_or336Num(day, 0, 100000, _or336Day()));
  var view = { store: store || null, today: today, dateText: _or336Date(today),
    open: false, seats: 0, staff: 0, orders: 0, reviews: 0,
    waitMin: 0, kitchenQueue: 0, suffPct: 0, selloutPeriod: '',
    goodPct: 0, midPct: 0, badPct: 0,
    goodCount: 0, midCount: 0, badCount: 0, score: 0, scoreFixEst: 0,
    causes: [], mainCause: '', mainCauseName: '',
    visited: 0, cost: 0, bonus: 0, bonusPct: 0,
    can: false, active: false, pending: false, cooldownUntil: 0, concurrent: 0,
    startDay: today + 1, endDay: today + 1 + P.days, why: '' };
  if (!store) { view.why = '没找到这家店。'; return view; }
  view.open = _or336Open(store);
  view.seats = _or336Seats(store);
  view.staff = _or336Staff(store);
  if (!view.open) { view.why = '这家店眼下没在营业，没客人吃饭，也就没有新评价。'; return view; }
  var ow = _or336OrdersWait(store, today);
  view.orders = ow.orders;
  view.waitMin = ow.waitMin;
  view.kitchenQueue = ow.kitchenQueue;
  var sf = _or336Suff(store, today, view.orders);
  view.suffPct = sf.suffPct;
  view.selloutPeriod = sf.selloutPeriod;
  var st = _or336Peek();
  var activeRound = _or336RoundFor(st, store.id, today);
  view.active = !!activeRound;
  view.pending = !!_or336PendingFor(st, store.id, today);
  view.cooldownUntil = st ? Math.round(_or336Num(st.cooldowns[String(store.id)], 0, 100000, 0)) : 0;
  if (st) st.rounds.forEach(function (r) {
    if (view.startDay < r.endDay && r.startDay < view.endDay) view.concurrent++;
  });
  /* 差评从哪来，分三股算清：出餐等得越久，气等太久的越多；
   * 备料越吃紧、越早售罄，扑空的越多；店面状态越差、人手
   * 越紧，出品越不稳，嫌口味的越多。三股相加就是差评占比。 */
  var health = (typeof store.health === 'number' && isFinite(store.health))
    ? _or336Num(store.health, 0, 100, 80) : 80;
  var waitBad = _or336Num((view.waitMin - 8) * 0.55, 0, 12, 0);
  var selloutBad = view.suffPct < 100
    ? _or336Num((100 - view.suffPct) * 0.09, 0, 7, 0) : 0;
  var tasteBad = _or336Num(1.2 + Math.max(0, 82 - health) * 0.08 +
    Math.max(0, 0.20 - view.staff / Math.max(1, view.seats)) * 18, 0.8, 6, 1.2);
  var badRaw = _or336Num(waitBad + selloutBad + tasteBad, 0, 28, 0);
  var midRaw = _or336Num(6 + view.waitMin * 0.35 +
    (view.suffPct < 100 ? (100 - view.suffPct) * 0.05 : 0), 5, 26, 10);
  /* 回访管着的日子，被回访的客人气消了、改了口，差评约只剩
   * 六成，腾出来的那截回到好评里。 */
  if (view.active) badRaw = badRaw * P.repairKeep;
  view.badPct = Math.round(badRaw * 10) / 10;
  view.midPct = Math.round(midRaw * 10) / 10;
  view.goodPct = Math.round((100 - view.badPct - view.midPct) * 10) / 10;
  view.score = _or336Score(view.goodPct, view.midPct, view.badPct);
  /* 若现在回访，差评约只剩六成，评分约能修回到多少，先摆清 */
  var badAfter = Math.round(view.badPct * P.repairKeep * 10) / 10;
  view.scoreFixEst = (view.active || view.badPct <= 0) ? view.score
    : _or336Score(Math.round((view.goodPct + view.badPct - badAfter) * 10) / 10,
        view.midPct, badAfter);
  /* 留评价的单数与三档条数：约三成二的单子留评价，条数按占
   * 比分，分完正好是留评价的总数。 */
  view.reviews = Math.max(0, Math.round(view.orders * P.reviewRate));
  var counts = _or336Allocate(view.reviews, [view.goodPct, view.midPct, view.badPct]);
  view.goodCount = counts[0];
  view.midCount = counts[1];
  view.badCount = counts[2];
  /* 差评主因：三股气各占多少条，主因就是气得最厉害的那股 */
  var causeWeights = [waitBad, selloutBad, tasteBad];
  var causeCounts = _or336Allocate(view.badCount, causeWeights);
  var causeSum = waitBad + selloutBad + tasteBad;
  var worstIx = 0;
  view.causes = ORDERREVIEW336_CAUSES.map(function (c, i) {
    if (causeWeights[i] > causeWeights[worstIx]) worstIx = i;
    return { key: c.key, name: c.name, count: causeCounts[i],
      pct: (view.badCount > 0 && causeSum > 0)
        ? Math.round(causeWeights[i] / causeSum * 1000) / 10 : 0 };
  });
  if (view.badCount > 0) {
    view.mainCause = ORDERREVIEW336_CAUSES[worstIx].key;
    view.mainCauseName = ORDERREVIEW336_CAUSES[worstIx].name;
  }
  view.visited = Math.min(view.badCount, P.visitCap);
  if (view.visited > 0) {
    view.cost = Math.min(P.costCap, P.costBase + view.visited * P.costPerGuest);
    view.bonus = Math.round(Math.min(P.bonusCap,
      P.bonusBase + view.badPct * P.bonusSlope) * 10000) / 10000;
    view.bonusPct = Math.round(view.bonus * 1000) / 10;
  }
  if (view.active) view.why = '差评客人已经回访过了，这几天口碑正回暖，不用再回访。';
  else if (view.pending) view.why = '已经安排好了，' + _or336Date(view.startDay) + '起被回访的客人气就消了。';
  else if (view.cooldownUntil > today)
    view.why = '上一轮回访刚办完，客人先缓一缓，' + _or336Date(view.cooldownUntil) + '之后再看差评多不多。';
  else if (view.badCount <= 0)
    view.why = '今天约 ' + view.reviews + ' 条评价里没有差评，客人吃得满意，不用花这笔钱。';
  else if (view.badCount < P.minBadCount || view.badPct < P.minBadPct)
    view.why = '差评只有约 ' + view.badCount + ' 条、占 ' + view.badPct +
      '%，客人总体满意，不用花这笔钱回访。';
  else if (view.concurrent >= P.maxStores)
    view.why = '这几天已经有三家店回访着差评客人了，老板分身乏术，先紧着差评最多的那几家。';
  else view.can = true;
  return view;
}
/* 差评最厉害的营业店（只读）：差评条数从多到少排。 */
function orderReview336Worst(day) {
  return _or336Stores().filter(_or336Open)
    .map(function (s) { return orderReview336View(s, day); })
    .sort(function (a, b) { return b.badCount - a.badCount || b.badPct - a.badPct; });
}
/* 回访增量（只摆数、不进账）：没回访、日子不对、店没营业恒 0。 */
function orderReview336Bonus(storeOrId, day) {
  var st = _or336Peek();
  if (!st) return 0;
  var store = _or336ResolveStore(storeOrId);
  if (!store || _or336BadId(store.id) || !_or336Open(store)) return 0;
  var d = (day == null) ? _or336Day() : Math.round(_or336Num(day, 0, 100000, _or336Day()));
  var round = _or336RoundFor(st, store.id, d);
  if (!round) return 0;
  return Math.max(0, Math.min(ORDERREVIEW336_PARAMS.bonusCap, round.bonus));
}
/* 因果单一出口：回访只从这里多带一截来客，单独至多多 0.6
 * 个百分点，且与打包台、帮厨、补货合起来至多多 2%，与宏
 * 观形势合起来至多多一成。没回访恒为 1（且不读那两个既有
 * 出口，开局零变化）；打包台帮厨补货已经把客人带满时，这里
 * 一截不多带。向下取四位小数，免得四舍五入顶过上限。 */
function orderReview336TrafficFactor(storeOrId, day) {
  var bonus = orderReview336Bonus(storeOrId, day);
  if (!(bonus > 0)) return 1;
  var store = _or336ResolveStore(storeOrId);
  var d = (day == null) ? _or336Day() : Math.round(_or336Num(day, 0, 100000, _or336Day()));
  var others = 1;
  try {
    if (typeof storeOrderTrafficFactor === 'function') {
      var packF = +storeOrderTrafficFactor(store, d);
      if (isFinite(packF) && packF > 0) others *= packF;
    }
  } catch (e) {}
  try {
    if (typeof kitchen331TrafficFactor === 'function') {
      var kitchenF = +kitchen331TrafficFactor(store, d);
      if (isFinite(kitchenF) && kitchenF > 0) others *= kitchenF;
    }
  } catch (e) {}
  var cap = (1 + ORDERREVIEW336_PARAMS.sharedCap) / others - 1;
  try {
    if (typeof macroDemandFactor === 'function') {
      var macF = +macroDemandFactor();
      if (isFinite(macF) && macF > 1) cap = Math.min(cap, 1.10 / (macF * others) - 1);
    }
  } catch (e) {}
  bonus = Math.floor((Math.min(bonus, Math.max(0, cap)) + 1e-9) * 10000) / 10000;
  return Math.round((1 + bonus) * 10000) / 10000;
}
/* 大额聚合门：与其它部门同一道门。被拦返回结果，没拦返回 null。 */
function _or336Gate(fee, opts, what) {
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
    msg: (gate.reason || '这件大事须你亲手拍板') + '。' + what + '要花 ' + _or336Money(fee) + '，没确认之前一分钱不动。',
  };
}
function _or336GateRollback(opts) {
  try { if (typeof governanceMajorGateRollback === 'function') governanceMajorGateRollback(opts); } catch (e) {}
}
function _or336GateCommit(opts) {
  try { if (typeof governanceMajorGateCommit === 'function') governanceMajorGateCommit(opts); } catch (e) {}
}
function _or336Opts(opts) {
  return (opts && typeof opts === 'object' && !Array.isArray(opts)) ? opts : {};
}
/* 老板亲手回访差评客人：先核差评够不够多与重复，全过了才真
 * 扣钱、才落键；拒绝时一分不动。回访管四天，明天起口碑回暖。 */
function orderReview336FollowUp(storeId, opts) {
  opts = _or336Opts(opts);
  var view = orderReview336View(storeId);
  if (!view.can) return { ok: false, reason: 'blocked', msg: view.why, view: view };
  var blocked = _or336Gate(view.cost, opts, '回访' + view.store.name + '的差评客人');
  if (blocked) { blocked.view = view; return blocked; }
  var why = '回访差评客人：' + view.store.name + '今天约 ' + view.badCount +
    ' 条差评、多半是' + view.mainCauseName + '，老板亲手回访 ' + view.visited +
    ' 位客人致歉送券，管四天';
  var paid = false;
  try {
    paid = !!(typeof GAME !== 'undefined' && GAME.mut && GAME.mut.money &&
      typeof GAME.mut.money.spend === 'function' &&
      GAME.mut.money.spend(view.cost, why,
        { acct: 'misc', bizRef: { type: 'orderreview336', id: String(view.store.id) }, memo: why }));
  } catch (e) { paid = false; }
  if (!paid) {
    _or336GateRollback(opts);
    return { ok: false, reason: 'cash', view: view,
      msg: '现金不够，这轮回访先放一放，差评客人先由店长在评价底下致歉。' };
  }
  _or336GateCommit(opts);
  var st = _or336Ensure();
  var round = { id: 'or336-' + (++st.seq), storeId: view.store.id,
    storeName: String(view.store.name || '门店'), day: view.today,
    startDay: view.startDay, endDay: view.endDay, cost: view.cost,
    bonus: view.bonus, badCount: view.badCount, badPct: view.badPct,
    visited: view.visited, mainCause: view.mainCause, endedLogged: false };
  st.rounds.unshift(round);
  while (st.rounds.length > ORDERREVIEW336_PARAMS.roundCap) {
    var endedIx = -1;
    for (var ri = st.rounds.length - 1; ri >= 0; ri--) {
      if (st.rounds[ri].endDay <= view.today) { endedIx = ri; break; }
    }
    if (endedIx < 0) break;
    st.rounds.splice(endedIx, 1);
  }
  st.cooldowns[String(view.store.id)] = view.endDay + ORDERREVIEW336_PARAMS.cooldownDays;
  st.stats.followUps += 1;
  st.stats.spent += view.cost;
  var text = view.store.name + '今天约 ' + view.reviews + ' 条评价里差评约 ' +
    view.badCount + ' 条、多半是' + view.mainCauseName + '，老板亲手回访了 ' +
    view.visited + ' 位差评客人致歉送券，花了 ' + _or336Money(view.cost) +
    '。' + _or336Date(view.startDay) + '起客人气消了、口碑回暖，评分约从 ' +
    view.score + ' 分修回 ' + view.scoreFixEst + ' 分，来客约多 ' +
    view.bonusPct + '%（与打包台、帮厨、补货合起来至多多 2%），管到' +
    _or336Date(view.endDay - 1) + '。';
  _or336Log(st, view.today, text);
  _or336Msg = '✔ ' + text;
  return { ok: true, round: round, cost: view.cost, bonus: view.bonus, msg: _or336Msg };
}
/* 日界：把回访完的轮次补记一笔。没回访过不建状态、不落键；
 * 重复调、跳天调都只记一次。 */
function orderReview336Tick(day) {
  var st = _or336Peek();
  if (!st) return { ended: 0 };
  var today = (day == null) ? _or336Day()
    : Math.min(_or336Day(), Math.round(_or336Num(day, 0, 100000, _or336Day())));
  var ended = 0;
  st.rounds.forEach(function (r) {
    if (!r.endedLogged && r.endDay <= today) {
      r.endedLogged = true;
      ended++;
      _or336Log(st, r.endDay, r.storeName + '的差评客人回访到' + _or336Date(r.endDay - 1) +
        '就办完了，口碑回到平常的样子。');
    }
  });
  if (today > st.lastTickDay) st.lastTickDay = today;
  return { ended: ended };
}

/* ---------- 总部总览卡：各店好中差三段条 + 差评最多店细账 ---------- */
function _or336ScoreWords(v) {
  if (v.score >= 4.6) return '口碑很好';
  if (v.score >= 4.3) return '口碑不错';
  if (v.score >= 4.0) return '口碑平平';
  return '口碑吃紧';
}
/* 状态签变体：很好金星、不错绿签、平平中性点、吃紧黄三角，
 * 不只靠颜色分好坏。 */
function _or336ScorePill(v) {
  if (v.score >= 4.6) return 'pill gold';
  if (v.score >= 4.3) return 'pill';
  if (v.score >= 4.0) return 'pill mid';
  return 'pill warn';
}
function orderReview336CardHTML() {
  orderReview336Tick();
  var stores = _or336Stores().filter(_or336Open);
  var h = '<div class="or336">';
  h += '<div class="or336-note">看看每家店今天的逐单评价：好评、中评、差评各占多少，' +
    '差评客人多半在气什么——等太久、售罄扑空，还是口味不合。差评够多的店，老板可以亲手' +
    '回访差评客人致歉送券管四天，客人气消了、评分修回一截，来客约多一截（至多多 0.6%，' +
    '与打包台、帮厨、补货合起来至多多 2%）。</div>';
  if (_or336Msg) h += '<div class="or336-msg" role="status" aria-live="polite">' + _or336Esc(_or336Msg) + '</div>';
  if (!stores.length) {
    h += '<div class="or336-note">眼下没有营业中的门店，没客人吃饭，也就没有新评价。</div></div>';
    return h;
  }
  var views = stores.map(function (s) { return orderReview336View(s); });
  var worst = views.slice().sort(function (a, b) {
    return b.badCount - a.badCount || b.badPct - a.badPct;
  })[0];
  h += '<div class="or336-note">' + _or336Esc(worst.dateText) + ' · 眼下差评最多的是' +
    _or336Esc(worst.store.name) + '：约 ' + worst.badCount + ' 条差评、占 ' +
    worst.badPct + '%' + (worst.mainCauseName ? '，多半是' + _or336Esc(worst.mainCauseName) : '') +
    '，评分约 ' + worst.score + ' 分。</div>';
  views.forEach(function (v) {
    h += '<div class="or336-row">' +
      '<div class="or336-line"><span>' + _or336Esc(v.store.name) + '（今天约 ' + v.orders +
      ' 单 · 约 ' + v.reviews + ' 条评价）</span><span><span class="' + _or336ScorePill(v) + '">' +
      _or336ScoreWords(v) + '</span> <b>评分约 ' + v.score + ' 分</b></span></div>' +
      '<div class="or336-bar" aria-hidden="true" style="display:flex;height:14px;border-radius:7px;overflow:hidden">' +
      '<i style="display:block;width:' + v.goodPct + '%;background:#4a7c59"></i>' +
      '<i style="display:block;width:' + v.midPct + '%;background:#d9a441"></i>' +
      '<i style="display:block;width:' + v.badPct + '%;background:#b23a2e"></i></div>' +
      '<div class="or336-line"><span>好评 ' + v.goodPct + '% · 约 ' + v.goodCount + ' 条</span>' +
      '<span>中评 ' + v.midPct + '% · 约 ' + v.midCount + ' 条</span>' +
      '<span>差评 ' + v.badPct + '% · 约 ' + v.badCount + ' 条' +
      (v.mainCauseName ? ' · 多半是' + _or336Esc(v.mainCauseName) : '') + '</span></div>' +
      (v.can
        ? '<div class="or336-line"><span>亲手回访 ' + v.visited + ' 位差评客人管四天要花</span><b>' +
          _or336Money(v.cost) + '</b></div>' +
          '<div class="or336-line"><span>' + _or336Esc(_or336Date(v.startDay)) +
          '起评分约修回 ' + v.scoreFixEst + ' 分，来客约多</span><b>' + v.bonusPct + '%</b></div>' +
          '<button class="actBtn or336-go" style="min-height:44px" onclick="orderReview336Act(\'' +
          _or336Esc(String(v.store.id)).replace(/'/g, '') + '\')">亲手回访差评客人 · ' +
          _or336Money(v.cost) + '</button>'
        : '<div class="or336-note">' + _or336Esc(v.why) + '</div>') +
      '</div>';
  });
  /* 差评最多店的差评细账：三股气各多少条、为什么气 */
  h += '<div class="or336-detail">' +
    '<div class="or336-line"><span>' + _or336Esc(worst.store.name) + '差评客人在气什么</span>' +
    '<b>差评约 ' + worst.badCount + ' 条</b></div>';
  worst.causes.forEach(function (c) {
    h += '<div class="or336-line"><span>' + _or336Esc(c.name) +
      (c.key === worst.mainCause ? '（主因）' : '') + '</span><b>约 ' + c.count +
      ' 条 · 占差评 ' + c.pct + '%</b></div>';
  });
  h += '<div class="or336-note">这家店出餐约等 ' + worst.waitMin + ' 分钟，备料充足率约 ' +
    worst.suffPct + '%' + (worst.selloutPeriod
      ? '，预计' + _or336Esc(worst.selloutPeriod) + '售罄'
      : '，全天够用') + '——等得久、扑了空，差评自然多。</div></div>';
  var st = _or336Peek();
  if (st && st.log.length) {
    h += '<div class="or336-log">';
    st.log.slice(0, 4).forEach(function (e) {
      h += '<div class="or336-note">' + _or336Esc(e.text) + '</div>';
    });
    h += '</div>';
  }
  h += '</div>';
  return h;
}
function orderReview336Refresh() {
  try {
    var box = (typeof document !== 'undefined') ? document.getElementById('orderReview336Box') : null;
    if (box) box.innerHTML = orderReview336CardHTML();
  } catch (e) {}
}
function orderReview336Act(storeId) {
  var r = orderReview336FollowUp(storeId, {});
  if (r && r.needFounderConfirm) {
    var yes = false;
    try { yes = typeof confirm === 'function' && !!confirm(r.msg + '\n确认要办吗？'); } catch (e) {}
    if (yes) r = orderReview336FollowUp(storeId, { founderConfirmed: true });
  }
  if (!r.ok) _or336Msg = r.msg;
  orderReview336Refresh();
  return r;
}
function orderReview336Mount(el) {
  if (!el || typeof document === 'undefined') return false;
  var card = document.createElement('div');
  card.className = 'miniCard glass';
  card.style.marginBottom = '12px';
  card.innerHTML = '<h4>逐单评价</h4><div id="orderReview336Box">' + orderReview336CardHTML() + '</div>';
  el.appendChild(card);
  return true;
}
