/* ================= 哪家店最忙不过来（sandbox/store371.js）v3.71 =================
 * 门店轮动一步，做深已有门店账：全店忙闲排行摆在一张卡
 * 上，哪几家最忙不过来、卡在人手还是厨房还是座位，老板
 * 还能亲手给一家店加一班临时人手。
 *   ① 全店排行只读现账：门店名单读 GAME.state.stores.list；
 *      今日营收读 store.revenue（没有退回上一日结算
 *      lastDay.revenue）、订单读 lastDay.orders、评分读
 *      store.rating、座位读 store.seats、店员读 store.staff
 *      （没有退回班组名册人数）、排队峰值读这两天记下的
 *      peakQueue 与店面 queue/queueLen、到店客流与等位走
 *      掉读这两天记下的 arrived/lost、损耗读上一日结算
 *      wasteCost 或 wastePct。出餐等待、后厨压单在厨房那
 *      张卡已拼入时守卫读 kitchen331View，评价条数与差评
 *      占比守卫读 orderReview336View；今日营收还没记上时
 *      出餐照昨日营收估并明说估算，厨房这一样不整列暂缺；
 *      这两张卡没拼入、或今日昨日营收都暂缺时，出餐与评
 *      价明说暂缺，不拿座位店员的寻常数冒充。单店仓里
 *      还剩多少没有单店账（仓里是全公司共用一仓），明说
 *      暂缺。哪项读不到就逐项
 *      明说暂缺，不编数、不拿零冒充。
 *   ② 忙闲排行与卡在哪只按现账比：厨房看每家出餐约等几
 *      分钟、座位看排队峰值占座位多少、人手看每位店员摊
 *      多少单，三样都在营业店之间排个先后；一家店在哪一
 *      样上排得最靠前，就说它卡在哪儿，并把那笔现账摆出
 *      来。排行先比各家最靠前的那一样、再比次靠前的，不
 *      另设权重。一样都读不到的店明说忙闲先判不了，排在
 *      后面；没在营业的店排最后、明说没在营业。
 *   ③ 亲手动作：给这家店加一班临时人手。真扣公司现金
 *      ¥600，只经 GAME.mut.money.spend 一处出口、科目
 *      labor、挂这家店的店号、临时班单号写进流水摘要留
 *      凭证；这是请临时人手顶一班的工钱。同店隔七天再
 *      加下一班。没认出店、这家店没在营业、隔的日子没
 *      到、公司现金不够，一律整笔不动——不扣钱、不落
 *      键、不留半张凭证。加班只记本卡记录并留一周后回
 *      看对照（加时排队、出餐、订单、到店、等位走掉、
 *      评分各是多少，眼下各是多少，少了多了照实摆），
 *      不另造来客或营收好处：客人来不来、卖多少钱仍由
 *      门店自己的生意说了算，同一份好处不算两遍，也不
 *      改店员总数——临时人手顶一班就走，不冒充店里的人。
 *   ④ 回看近一个月记录：近一个月加过几班、花了多少、
 *      每班加的哪家店、加时与眼下的忙闲对照，摆在一起；
 *      没加过就明说。
 * 状态挂 GAME.state.cross.store371（随全量克隆进存档，
 * 格式仍为 1），懒种子：只看卡、选店看排行都不落键，
 * 第一次真加班才落键；旧档没有这一格照常打开，开局零
 * 变化。读档清洗只认白名单字段：记录须店认得出、金额
 * 正是 ¥600、单号样子对且单号里的日子与记录日子对得
 * 上、日子不在往后，重复单号只留一笔；先按日子新旧排
 * 好再留最近六十笔，流水里对得上单号的先留，假记录挤
 * 不掉真记录；同店上回加班日子与次数一律由留下的记录
 * 现算，单独塞进来的假日子不算数、堵不了真加班。文案
 * 只写游戏世界里的事，日期一律年月日，按钮不小于
 * 44px、带字带形，深玻璃面板浮在城市之上。
 * 集成（集成组）：
 *   - 拼版清单加本文件一块，并同步 twin 仓库 sandbox/
 *     镜像再拼版；排在 fin371 之后（门店名单、排队与客
 *     流记录都守卫读取，厨房与评价两张卡未拼入也不报
 *     错：读不到明说暂缺）；
 *   - 挂载：照同款加独立容器一行，容器 id 用
 *     store371Box，摆在门店几张卡附近：
 *       var _store371Box = document.createElement('div');
 *       _store371Box.id = 'store371Box'; B.appendChild(_store371Box);
 *       try { if (typeof store371Mount === 'function')
 *         store371Mount(_store371Box); } catch (e) {}
 *     或摆 store371CardHTML() 后 store371Bind(box, 重画
 *     函数) 绑按钮。只读数据调 store371View(店id 可省)，
 *     动作调 store371Help(店id)（也认店名），或统一走
 *     store371Act('help', 店id)；
 *   - 日界：不需要。隔的日子、一周后回看都是看卡时按
 *     日子现算；
 *   - 读档后调 store371Restore(存档里的 cross.store371，
 *     旧档传 undefined 清残留)，与其它卡的 Restore 同处
 *     调用。
 * 函数名查重：store371 / _store371 前缀在 sandbox 内无
 * 重名（2026-12-17 grep 核过，node_modules 除外）。 */
var _store371Params = {
  helpCostYuan: 600,     /* 加一班临时人手真扣公司现金 */
  helpCoolDays: 7,       /* 同店隔这么久再加下一班 */
  reviewDays: 7,         /* 加后一周回看对照 */
  windowDays: 30,        /* 回看近一个月记录 */
  entryCap: 60,          /* 记录留最近这么多笔 */
  busyCap: 3,            /* 最忙不过来的先列这么多家 */
};
var _store371Msg = '';
var _store371PickId = null; /* 卡上选中的店，只在眼前，不进存档 */

/* ---------- 小工具 ---------- */
function _store371Esc(s) {
  return String(s == null ? '' : s).replace(/[&<>\"']/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
  });
}
function _store371Num(v, lo, hi, dft) {
  var n = +v;
  if (!isFinite(n)) return dft;
  return Math.max(lo, Math.min(hi, n));
}
/* 现账一格：是正经数字才认，读不到返回 null 明说暂缺 */
function _store371Field(v, lo, hi) {
  if (typeof v !== 'number' || !isFinite(v)) return null;
  if (v < lo || v > hi) return null;
  return v;
}
function _store371Day() {
  try {
    var d = +GAME.state.time.day;
    if (isFinite(d) && d >= 1 && d <= 100000) return Math.floor(d);
  } catch (e) {}
  try { return (typeof gDay !== 'undefined' && isFinite(+gDay)) ? Math.floor(+gDay) : 214; }
  catch (e) { return 214; }
}
/* 日历锚点：第 1 天 = 2026年5月4日（store.js 唯一来源） */
function _store371Date(day) {
  try { if (typeof fmtDate === 'function') return fmtDate(day); } catch (e) {}
  var dt = new Date(2026, 4, 4 + (Math.floor(day) - 1));
  return dt.getFullYear() + '年' + (dt.getMonth() + 1) + '月' + dt.getDate() + '日';
}
function _store371Ymd(day) {
  var dt = new Date(2026, 4, 4 + (Math.floor(day) - 1));
  try { if (typeof gameDate === 'function') dt = gameDate(day); } catch (e) {}
  return dt.getFullYear() + String(dt.getMonth() + 1).padStart(2, '0') +
    String(dt.getDate()).padStart(2, '0');
}
function _store371Money(yuan) {
  var n = Math.round(+yuan || 0);
  return (n < 0 ? '-¥' : '¥') + Math.abs(n).toLocaleString('zh-CN');
}
function _store371Cash() {
  try {
    var c = GAME.state.money.cash;
    return (typeof c === 'number' && isFinite(c)) ? Math.round(c) : null;
  } catch (e) { return null; }
}
function _store371Reject(reason, msg, extra) {
  var r = { ok: false, reason: reason, msg: msg };
  if (extra) Object.keys(extra).forEach(function (k) { r[k] = extra[k]; });
  _store371Msg = msg;
  return r;
}
function _store371BadId(id) {
  return id == null || id === '' || id === '__proto__' ||
    id === 'constructor' || id === 'prototype';
}

/* ---------- 读现账（只读，不落键、不改原账） ---------- */
function _store371Stores() {
  try {
    var list = (typeof GAME !== 'undefined' && GAME.state && GAME.state.stores)
      ? GAME.state.stores.list : null;
    if (!Array.isArray(list)) return [];
    return list.filter(function (s) {
      return s && typeof s === 'object' && !_store371BadId(s.id) && s.name;
    }).slice(0, 500);
  } catch (e) { return []; }
}
function _store371StoreOf(idOrName) {
  if (_store371BadId(idOrName)) return null;
  var hit = null;
  _store371Stores().forEach(function (s) {
    if (String(s.id) === String(idOrName) || String(s.name) === String(idOrName)) {
      hit = s;
    }
  });
  return hit;
}
function _store371Open(s) {
  return !!s && (!s.status || s.status === '营业中');
}
function _store371Staff(s) {
  var n = _store371Field(s.staff, 1, 1000);
  if (n != null) return Math.floor(n);
  try {
    var emp3 = (typeof GAME !== 'undefined' && GAME.state && GAME.state.sim2)
      ? GAME.state.sim2.emp3 : null;
    var crew = (emp3 && emp3.staff && Array.isArray(emp3.staff[s.id]))
      ? emp3.staff[s.id] : null;
    if (crew && crew.length) return Math.min(1000, crew.length);
  } catch (e) {}
  if (Array.isArray(s.employees) && s.employees.length) {
    return Math.min(1000, s.employees.length);
  }
  return null;
}
/* 排队峰值：只认今天或昨天记下的，太久以前的长队不算；
 * 店面眼下排着的人也算。都没有返回 null 明说暂缺。 */
function _store371QueuePeak(s, today) {
  var q = null;
  try {
    var cust = (typeof GAME !== 'undefined' && GAME.state)
      ? GAME.state.customers : null;
    var j = (cust && cust.journey && cust.journey.stores)
      ? cust.journey.stores[String(s.id)] : null;
    if (j && typeof j.peakDay === 'number' &&
        j.peakDay >= today - 1 && j.peakDay <= today) {
      q = _store371Field(j.peakQueue, 0, 100000);
    }
  } catch (e) {}
  [s.queue, s.queueLen].forEach(function (v) {
    var n = _store371Field(v, 0, 100000);
    if (n != null && (q == null || n > q)) q = n;
  });
  return q == null ? null : Math.round(q);
}
/* 到店客流与等位走掉：这两天记下的才算，没有返回 null */
function _store371Arrived(s, today) {
  try {
    var cust = (typeof GAME !== 'undefined' && GAME.state && GAME.state.sim2)
      ? GAME.state.sim2.cust : null;
    var stats = cust && cust.dayStats;
    if (!stats) return null;
    var day = stats[today] && stats[today][s.id] ? today
      : stats[today - 1] && stats[today - 1][s.id] ? today - 1 : null;
    if (day == null) return null;
    var ds = stats[day][s.id];
    var arrived = _store371Field(ds && ds.arrived, 0, 1000000);
    if (arrived == null) return null;
    var lost = _store371Field(ds.lost, 0, 1000000);
    return { day: day, arrived: Math.round(arrived),
      lost: lost == null ? null : Math.round(Math.min(lost, arrived)) };
  } catch (e) { return null; }
}
/* 一家店的忙闲现账逐项摆：读得到的摆数，读不到的留
 * null，卡上明说暂缺。 */
function _store371Row(s, today) {
  var ld = (s.lastDay && typeof s.lastDay === 'object') ? s.lastDay : {};
  var todayRevenue = _store371Field(s.revenue, 0, 100000000);
  var lastRevenue = _store371Field(ld.revenue, 0, 100000000);
  var revenue = todayRevenue == null ? lastRevenue : todayRevenue;
  /* 今日营收还没记上（是零或暂缺）时，出餐照昨日营收估，
   * 明说估算，厨房这一样不整列暂缺、排行照样比得出。 */
  var kitchenApprox = !(todayRevenue > 0) && lastRevenue > 0;
  var orders = _store371Field(ld.orders, 0, 1000000);
  var ordersApprox = false;
  var waitMin = null, kitchenQueue = null, bottleneckName = '';
  var reviews = null, badPct = null;
  /* 出餐与评价读那两张卡现成的账；今日营收没记上就照
   * 昨日营收估（把昨日营收摆给厨房那张卡看，不改原账），
   * 卡上明说照昨日估。今日昨日营收都暂缺时它们只能按寻
   * 常店面估，那就不摆，免得拿估的冒充现账。 */
  if (_store371Open(s) && (todayRevenue > 0 || kitchenApprox)) {
    try {
      if (typeof kitchen331View === 'function') {
        var kitchenStore = s;
        if (kitchenApprox) {
          kitchenStore = {};
          Object.keys(s).forEach(function (k) { kitchenStore[k] = s[k]; });
          kitchenStore.revenue = lastRevenue;
        }
        var kv = kitchen331View(kitchenStore, today);
        if (kv && typeof kv === 'object') {
          waitMin = _store371Field(kv.waitMin, 0, 1000);
          kitchenQueue = _store371Field(kv.kitchenQueue, 0, 100000);
          bottleneckName = String(kv.bottleneckName || '').slice(0, 20);
          if (orders == null) {
            orders = _store371Field(kv.orders, 0, 1000000);
            ordersApprox = orders != null;
          }
        }
      }
    } catch (e) {}
    try {
      if (typeof orderReview336View === 'function') {
        var rv = orderReview336View(s, today);
        if (rv && typeof rv === 'object') {
          reviews = _store371Field(rv.reviews, 0, 1000000);
          badPct = _store371Field(rv.badPct, 0, 100);
        }
      }
    } catch (e) {}
  }
  var arr = _store371Arrived(s, today);
  var wasteYuan = _store371Field(ld.wasteCost, 0, 100000000);
  var wastePct = _store371Field(s.wastePct, 0, 100);
  if (wastePct == null) {
    var wr = _store371Field(s.wasteRate, 0, 1);
    if (wr != null) wastePct = Math.round(wr * 1000) / 10;
  }
  var seats = _store371Field(s.seats, 1, 100000);
  var staff = _store371Staff(s);
  var queuePeak = _store371QueuePeak(s, today);
  var rating = _store371Field(s.rating, 0, 5);
  return {
    id: String(s.id), rawId: s.id, name: String(s.name),
    city: String(s.city || ''), zone: String(s.zone || ''),
    kind: String(s.kind || ''), mgr: String(s.mgr || ''),
    open: _store371Open(s),
    status: String(s.status || '营业中'),
    revenueYuan: revenue == null ? null : Math.round(revenue),
    kitchenApprox: kitchenApprox,
    orders: orders == null ? null : Math.round(orders),
    ordersApprox: ordersApprox,
    arrived: arr ? arr.arrived : null,
    arrivedDay: arr ? arr.day : null,
    arrivedTxt: arr ? _store371Date(arr.day) : '',
    lost: arr ? arr.lost : null,
    queuePeak: queuePeak,
    waitMin: waitMin == null ? null : Math.round(waitMin),
    kitchenQueue: kitchenQueue == null ? null : Math.round(kitchenQueue),
    kitchenBottleneck: bottleneckName,
    rating: rating == null ? null : Math.round(rating * 10) / 10,
    reviews: reviews == null ? null : Math.round(reviews),
    badPct: badPct == null ? null : Math.round(badPct * 10) / 10,
    wasteYuan: wasteYuan == null ? null : Math.round(wasteYuan),
    wastePct: wastePct == null ? null : Math.round(wastePct * 10) / 10,
    seats: seats == null ? null : Math.floor(seats),
    staff: staff,
    health: (function () {
      var h = _store371Field(s.health, 0, 100);
      return h == null ? null : Math.round(h);
    })(),
    /* 三样忙闲比法，都是现账相除，不另设权重 */
    queuePerSeat: (queuePeak != null && seats != null)
      ? Math.round(queuePeak / seats * 100) / 100 : null,
    ordersPerStaff: (orders != null && staff != null)
      ? Math.round(orders / staff * 10) / 10 : null,
    ranks: {}, bottleneck: '', bottleneckLabel: '', bottleneckWhy: '',
    busyRank: null,
  };
}
/* 三样忙闲在营业店之间排先后：排得最靠前（名次最小）
 * 的那一样就是这家店卡住的地方。 */
var _store371Dims = [
  { key: 'kitchen', label: '厨房', field: 'waitMin',
    why: function (r) {
      return '出餐约等' + r.waitMin + '分钟' +
        (r.kitchenApprox ? '（今日营收还没记上，照昨日营收估）' : '') +
        (r.kitchenQueue != null ? '，后厨压着约' + r.kitchenQueue + '单' : '') +
        (r.kitchenBottleneck ? '，' + r.kitchenBottleneck + '那道最堵' : '');
    } },
  { key: 'seat', label: '座位', field: 'queuePerSeat',
    why: function (r) {
      return '排队峰值' + r.queuePeak + '人，座位只有' + r.seats + '个';
    } },
  { key: 'staff', label: '人手', field: 'ordersPerStaff',
    why: function (r) {
      return (r.ordersApprox ? '约' : '') + r.orders + '单摊到' +
        r.staff + '位店员，每人约' + r.ordersPerStaff + '单';
    } },
];
function _store371RankRows(rows) {
  var open = rows.filter(function (r) { return r.open; });
  _store371Dims.forEach(function (dim) {
    var have = open.filter(function (r) { return r[dim.field] != null; })
      .sort(function (a, b) { return b[dim.field] - a[dim.field]; });
    have.forEach(function (r, i) {
      /* 并列同名次：数一数前面有几家比它更忙 */
      var ahead = have.filter(function (x) {
        return x[dim.field] > r[dim.field];
      }).length;
      r.ranks[dim.key] = ahead + 1;
      r.ranks[dim.key + 'Of'] = have.length;
      void i;
    });
  });
  rows.forEach(function (r) {
    if (!r.open) {
      r.bottleneckWhy = '眼下没在营业（' + r.status + '），忙闲先不比。';
      return;
    }
    var best = null;
    _store371Dims.forEach(function (dim) {
      var rank = r.ranks[dim.key];
      if (rank == null) return;
      if (!best || rank < best.rank) best = { dim: dim, rank: rank };
    });
    if (!best) {
      r.bottleneckWhy = '排队、出餐、订单这几样现账都暂缺，忙闲先判不了。';
      return;
    }
    r.bottleneck = best.dim.key;
    r.bottleneckLabel = best.dim.label;
    r.bottleneckWhy = '卡在' + best.dim.label + '：' + best.dim.why(r) +
      '，在' + r.ranks[best.dim.key + 'Of'] + '家有这笔账的店里排第' +
      best.rank + '忙。';
  });
  /* 排行：先比最靠前的那一样名次，再比次靠前的，再比
   * 营收；一样都判不了的排后面，没在营业的排最后。 */
  function vec(r) {
    return _store371Dims.map(function (d) { return r.ranks[d.key]; })
      .filter(function (n) { return n != null; })
      .sort(function (a, b) { return a - b; });
  }
  rows.sort(function (a, b) {
    if (a.open !== b.open) return a.open ? -1 : 1;
    var va = vec(a), vb = vec(b);
    if (!va.length || !vb.length) {
      if (va.length !== vb.length) return va.length ? -1 : 1;
    } else {
      for (var i = 0; i < Math.max(va.length, vb.length); i++) {
        var x = va[i] == null ? 9999 : va[i];
        var y = vb[i] == null ? 9999 : vb[i];
        if (x !== y) return x - y;
      }
    }
    return (b.revenueYuan || 0) - (a.revenueYuan || 0);
  });
  var n = 0;
  rows.forEach(function (r) { if (r.open) r.busyRank = ++n; });
  return rows;
}

/* ---------- 状态：懒种子只看不落键、坏档清洗 ---------- */
function _store371HasState() {
  try {
    return !!(typeof GAME !== 'undefined' && GAME.state && GAME.state.cross &&
      GAME.state.cross.store371 &&
      typeof GAME.state.cross.store371 === 'object' &&
      !Array.isArray(GAME.state.cross.store371));
  } catch (e) { return false; }
}
function _store371Blank(today) {
  return { v: 1, seq: 0, engagedDay: today, stores: {}, entries: [] };
}
/* 下一张单号的序号：至多九位。旧记录序号顶到九位上限
 * 时，挑一个眼下记录没占用的小序号，单号样子始终认得
 * 出，冷却记录不会因为序号太长被清洗丢掉。 */
function _store371NextSeq(st0) {
  var seq = (st0 ? st0.seq : 0) + 1;
  if (isFinite(seq) && seq >= 1 && seq <= 999999999) return seq;
  var used = Object.create(null);
  (st0 && Array.isArray(st0.entries) ? st0.entries : []).forEach(function (e) {
    if (e && isFinite(e.seqNo)) used[e.seqNo] = true;
  });
  seq = 1;
  while (used[seq]) seq++;
  return seq;
}
/* 流水里对得上单号的记录：单号写进摘要、金额正是加班
 * 那 ¥600、挂的正是这家店号（没有店号就认摘要里的店
 * 名），清洗留记录时这类先留；同单号的假记录冒充不了
 * 别的店。流水整本扫，不先截断，前面堆多少别的流水也
 * 挤不掉这笔凭证。 */
function _store371JournalDocNos() {
  var seen = Object.create(null);
  var journal = null;
  try {
    journal = (typeof GAME !== 'undefined' && GAME.state && GAME.state.money)
      ? GAME.state.money.journal : null;
  } catch (e) { journal = null; }
  if (!Array.isArray(journal)) return seen;
  journal.forEach(function (e) {
    if (!e || typeof e !== 'object') return;
    if (Math.round(+e.amountC || 0) !== -_store371Params.helpCostYuan * 100) return;
    var memo = String(e.memo || '');
    var m = /LB-\d{8}-\d{3,9}(?!\d)/.exec(memo);
    if (!m) return;
    var ref = (e.bizRef && typeof e.bizRef === 'object') ? e.bizRef : null;
    var nameM = /：(.+?)加一班临时人手/.exec(memo);
    var hit = {
      storeId: ref && ref.type === 'store' ? String(ref.id) : '',
      storeName: nameM ? nameM[1] : '',
    };
    if (!seen[m[0]] || (!seen[m[0]].storeId && !seen[m[0]].storeName)) {
      seen[m[0]] = hit;
    }
  });
  return seen;
}
/* 流水覆盖得到这天没有：总账在场且这天没被滚动淘汰，
 * 真加过的班必在流水里留凭证；对不上凭证的记录是假
 * 的，不留、不设冷却。总账不在场或这天已被淘汰，验不
 * 了，不拿它卡记录。 */
function _store371JournalCovered(day) {
  var money = null;
  try {
    money = (typeof GAME !== 'undefined' && GAME.state)
      ? GAME.state.money : null;
  } catch (e) {}
  if (!money || typeof money !== 'object' ||
      !Array.isArray(money.journal)) return false;
  try {
    if (typeof LEDGER === 'undefined' || !LEDGER ||
        typeof LEDGER.post !== 'function') return false;
  } catch (e) { return false; }
  var dropped = +money.journalDroppedDay;
  return !(isFinite(dropped) && dropped >= day);
}
/* 人手那张卡亲手给同一家店加的临时班也算同一回：两边
 * 共用一个冷却，换个入口不能再加一班。只读那边台账，
 * 不替它落键。 */
function _store371PeopleShiftDay(storeId, today) {
  var last = 0;
  try {
    var cross = (typeof GAME !== 'undefined' && GAME.state)
      ? GAME.state.cross : null;
    var entries = cross && cross.people378 &&
      Array.isArray(cross.people378.entries)
      ? cross.people378.entries : [];
    entries.forEach(function (e) {
      if (!e || e.kind !== 'shift') return;
      if (String(e.storeId) !== String(storeId)) return;
      var day = Math.round(+e.day || 0);
      if (day >= 1 && day <= today && day > last) last = day;
    });
  } catch (e) {}
  return last;
}
function _store371SnapField(v, lo, hi) {
  var n = _store371Field(v, lo, hi);
  return n == null ? null : Math.round(n * 10) / 10;
}
/* 坏档清洗：只认白名单字段。记录须店认得出、金额正是
 * ¥600、单号样子对（序号至多九位，太长的单号不认，免
 * 得序号撑爆、冷却失效连点重复扣款）且单号里的日子与
 * 记录日子对得上、日子不在往后。合格记录先全筛出来再
 * 排新旧截断，前面堆多少垃圾也挤不掉真记录；重复单号
 * 在流水验真排序之后才去重，同单号优先留流水对得上的
 * 那笔，假记录劫持不了真记录。先排好新旧再留最近六十
 * 笔；同店上回加班日子与次数由留下的记录现算，单独塞
 * 的假日子不算数。只清洗已有状态，不给旧档添格。 */
function _store371Clean(st) {
  if (!st || typeof st !== 'object' || Array.isArray(st)) return null;
  var today = _store371Day();
  var storeById = Object.create(null);
  _store371Stores().forEach(function (s) { storeById[String(s.id)] = s; });
  var verified = _store371JournalDocNos();
  var entries = [];
  (Array.isArray(st.entries) ? st.entries : [])
    .forEach(function (o) {
      if (!o || typeof o !== 'object' || Array.isArray(o)) return;
      if (o.kind !== 'help') return;
      var store = storeById[String(o.storeId || '')];
      if (!store) return;
      if (Math.round(+o.amountYuan || 0) !== _store371Params.helpCostYuan) return;
      var day = Math.round(_store371Num(o.day, 0, 100000, 0));
      if (!(day >= 1) || day > today) return;
      var docNo = String(o.docNo || '');
      var m = /^LB-(\d{8})-(\d{3,9})$/.exec(docNo);
      if (!m || m[1] !== _store371Ymd(day)) return;
      var hit = verified[docNo];
      var before = (o.before && typeof o.before === 'object' &&
        !Array.isArray(o.before)) ? o.before : {};
      entries.push({
        id: 'store371-' + (+m[2]), docNo: docNo, kind: 'help',
        storeId: String(store.id), storeName: String(store.name),
        amountYuan: _store371Params.helpCostYuan, day: day,
        before: {
          queuePeak: _store371SnapField(before.queuePeak, 0, 100000),
          waitMin: _store371SnapField(before.waitMin, 0, 1000),
          orders: _store371SnapField(before.orders, 0, 1000000),
          arrived: _store371SnapField(before.arrived, 0, 1000000),
          lost: _store371SnapField(before.lost, 0, 1000000),
          rating: _store371SnapField(before.rating, 0, 5),
        },
        seqNo: +m[2],
        verified: !!hit && (hit.storeId
          ? hit.storeId === String(store.id)
          : hit.storeName ? hit.storeName === String(store.name) : true),
      });
    });
  /* 流水覆盖得到却对不上凭证的假记录整笔不留，不设冷
   * 却堵真加班；流水验不了的旧记录照留。 */
  entries = entries.filter(function (e) {
    return e.verified || !_store371JournalCovered(e.day);
  });
  entries.sort(function (a, b) {
    if (a.verified !== b.verified) return a.verified ? -1 : 1;
    if (b.day !== a.day) return b.day - a.day;
    return b.seqNo - a.seqNo;
  });
  var seenDoc = Object.create(null);
  entries = entries.filter(function (e) {
    if (seenDoc[e.docNo]) return false;
    seenDoc[e.docNo] = true;
    return true;
  });
  /* 截断先保每家店最近一笔且这部分不受上限截，旧记录
   * 再多也挤不掉上回加班的日子、让冷却提前失效。 */
  var latestByStore = Object.create(null);
  entries.forEach(function (e) {
    var cur = latestByStore[e.storeId];
    if (!cur || e.day > cur.day ||
        (e.day === cur.day && e.seqNo > cur.seqNo)) {
      latestByStore[e.storeId] = e;
    }
  });
  var kept = Object.keys(latestByStore).map(function (k) {
    return latestByStore[k];
  });
  entries.forEach(function (e) {
    if (kept.length >= _store371Params.entryCap ||
        kept.indexOf(e) >= 0) return;
    kept.push(e);
  });
  entries = kept;
  entries.sort(function (a, b) {
    if (b.day !== a.day) return b.day - a.day;
    return b.seqNo - a.seqNo;
  });
  var storeRecs = {};
  var seq = 0;
  entries.forEach(function (e) {
    seq = Math.max(seq, e.seqNo);
    var rec = storeRecs[e.storeId] ||
      (storeRecs[e.storeId] = { storeId: e.storeId, lastHelpDay: 0, helpCount: 0 });
    rec.helpCount++;
    if (e.day > rec.lastHelpDay) rec.lastHelpDay = e.day;
  });
  return {
    v: 1, seq: seq,
    engagedDay: Math.min(today,
      Math.round(_store371Num(st.engagedDay, 0, 100000, 0))),
    stores: storeRecs, entries: entries,
  };
}
function _store371Peek() {
  if (!_store371HasState()) return null;
  try {
    var clean = _store371Clean(GAME.state.cross.store371);
    if (clean) GAME.state.cross.store371 = clean;
    return clean;
  } catch (e) { return null; }
}
function _store371Ensure() {
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return null;
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object' ||
      Array.isArray(GAME.state.cross)) {
    GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  if (!_store371HasState()) GAME.state.cross.store371 = _store371Blank(_store371Day());
  return _store371Peek();
}
/* 读档后以存档为准：传存档里的 store371，旧档传
 * undefined 删掉残留，不串档。 */
function store371Restore(saved) {
  if (arguments.length === 0) return _store371Peek();
  _store371Msg = '';
  _store371PickId = null;
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return null;
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object' ||
      Array.isArray(GAME.state.cross)) {
    GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  if (saved && typeof saved === 'object' && !Array.isArray(saved)) {
    GAME.state.cross.store371 =
      _store371Clean(JSON.parse(JSON.stringify(saved)));
  } else {
    delete GAME.state.cross.store371;
  }
  return _store371Peek();
}

/* ---------- 回看对照：加时忙闲对眼下忙闲 ---------- */
var _store371SnapLabels = [
  ['queuePeak', '排队峰值', '人'], ['waitMin', '出餐约等', '分钟'],
  ['orders', '订单', '单'], ['arrived', '到店客流', '人'],
  ['lost', '等位走掉', '人'], ['rating', '评分', '分'],
];
function _store371EntryView(e, today, rowById) {
  var row = rowById[e.storeId] || null;
  var now = row ? {
    queuePeak: row.queuePeak, waitMin: row.waitMin, orders: row.orders,
    arrived: row.arrived, lost: row.lost, rating: row.rating,
  } : null;
  var parts = [];
  _store371SnapLabels.forEach(function (item) {
    var before = e.before[item[0]];
    var cur = now ? now[item[0]] : null;
    if (before == null && cur == null) return;
    if (before == null || cur == null) {
      parts.push(item[1] + (before == null ? '加时暂缺' : '加时' + before + item[2]) +
        '、眼下' + (cur == null ? '暂缺' : cur + item[2]) + '，对照不了');
      return;
    }
    var diff = Math.round((cur - before) * 10) / 10;
    parts.push(item[1] + '加时' + before + item[2] + '、眼下' + cur + item[2] +
      (diff === 0 ? '，没变'
        : diff > 0 ? '，多了' + diff + item[2]
        : '，少了' + (-diff) + item[2]));
  });
  var reviewDay = e.day + _store371Params.reviewDays;
  var text = _store371Date(e.day) + '给' + e.storeName +
    '加了一班临时人手，花了' + _store371Money(e.amountYuan) +
    '（单号 ' + e.docNo + '）';
  if (!parts.length) {
    text += '；加时与眼下的忙闲现账都暂缺，先对照不了。';
  } else if (today < reviewDay) {
    text += '；' + parts.join('；') + '。' + _store371Date(reviewDay) +
      '满一周再回看对照。';
  } else {
    text += '；一周后回看：' + parts.join('；') +
      '。加班只记这笔记录，客人来不来、卖多少钱仍看这家店自己的生意。';
  }
  return {
    docNo: e.docNo, storeId: e.storeId, storeName: e.storeName,
    amountYuan: e.amountYuan, day: e.day, dateTxt: _store371Date(e.day),
    before: e.before, now: now,
    reviewDay: reviewDay, reviewTxt: _store371Date(reviewDay),
    reviewed: today >= reviewDay, text: text,
  };
}

/* ---------- 只读现状 ---------- */
function store371View(selId) {
  var P = _store371Params;
  var today = _store371Day();
  var stores = _store371Stores();
  var st = _store371Peek();
  var rows = _store371RankRows(stores.map(function (s) {
    return _store371Row(s, today);
  }));
  var rowById = Object.create(null);
  rows.forEach(function (r) {
    rowById[r.id] = r;
    var rec = st && st.stores ? st.stores[r.id] : null;
    r.helpCount = rec ? rec.helpCount : 0;
    r.lastHelpDay = Math.max(rec ? rec.lastHelpDay : 0,
      _store371PeopleShiftDay(r.id, today));
    r.lastHelpTxt = r.lastHelpDay ? _store371Date(r.lastHelpDay) : '';
    r.nextHelpDay = r.lastHelpDay ? r.lastHelpDay + P.helpCoolDays : 0;
    r.nextHelpTxt = r.nextHelpDay > today ? _store371Date(r.nextHelpDay) : '';
    r.canHelp = !!(r.open && !(r.nextHelpDay > today));
    r.helpWhy = !r.open ? '眼下没在营业，先不加班'
      : r.nextHelpDay > today
        ? '上回刚在' + r.lastHelpTxt + '加过一班，' + r.nextHelpTxt + '之后再加'
        : '现在就可以加一班';
  });
  var busy = rows.filter(function (r) { return r.open && r.bottleneck; })
    .slice(0, P.busyCap);
  var missing = [];
  if (!stores.length) {
    missing.push('门店名单的账还没对上，哪家店忙先看不了。');
  } else {
    var gaps = [];
    if (rows.every(function (r) { return r.orders == null; })) gaps.push('订单');
    if (rows.every(function (r) { return r.arrived == null; })) gaps.push('到店客流');
    if (rows.every(function (r) { return r.queuePeak == null; })) gaps.push('排队');
    if (rows.every(function (r) { return r.waitMin == null; })) gaps.push('出餐等待');
    if (rows.every(function (r) { return r.reviews == null; })) gaps.push('评价条数');
    if (rows.every(function (r) {
      return r.wasteYuan == null && r.wastePct == null;
    })) gaps.push('损耗');
    if (gaps.length) {
      missing.push(gaps.join('、') + '的账暂缺，逐项明说，不拿零冒充。');
    }
    missing.push('单店仓里还剩多少暂缺：仓里是全公司共用一仓，没有分到每家店的数。');
  }
  var sel = null;
  if (selId != null && selId !== '') {
    var picked = _store371StoreOf(selId);
    if (picked) sel = rowById[String(picked.id)] || null;
  }
  if (!sel && _store371PickId != null) sel = rowById[String(_store371PickId)] || null;
  if (!sel) sel = busy[0] || rows[0] || null;
  var entries = st ? st.entries.map(function (e) {
    return _store371EntryView(e, today, rowById);
  }) : [];
  var recent = entries.filter(function (e) {
    return e.day > today - P.windowDays && e.day <= today;
  });
  var recentCost = recent.reduce(function (n, e) { return n + e.amountYuan; }, 0);
  var reviewText = recent.length
    ? '近一个月加过' + recent.length + '班，一共花了' +
      _store371Money(recentCost) + '；每班加时与眼下的忙闲都在下面对照。'
    : '近一个月还没给哪家店加过临时人手；哪家店最忙不过来，就给哪家加一班。';
  var openCount = rows.filter(function (r) { return r.open; }).length;
  var text = !stores.length
    ? '门店名单的账还没对上，这里先看不了；账对上了，各家店订单、客流、排队、出餐与评价会一屏摆出来。'
    : openCount + '家店在营业' +
      (busy.length
        ? '，最忙不过来的是' + busy.map(function (r) { return r.name; }).join('、')
        : '，忙闲现账还不够，先判不了哪家最忙') +
      '；给一家店加一班临时人手花' + _store371Money(P.helpCostYuan) +
      '，同店隔七天再加，加后一周回看忙闲变了没有。';
  return {
    known: stores.length > 0, day: today, dateTxt: _store371Date(today),
    cashYuan: _store371Cash(), helpCostYuan: P.helpCostYuan,
    storeCount: rows.length, openCount: openCount,
    stores: rows, busy: busy, selected: sel,
    review: { recent: recent, recentCount: recent.length,
      recentCostYuan: recentCost, text: reviewText },
    history: entries,
    missing: missing, text: text,
  };
}

/* ---------- 亲手动作：给这家店加一班临时人手 ---------- */
function _store371Spend(store, amount, why) {
  try {
    return !!(typeof GAME !== 'undefined' && GAME.mut && GAME.mut.money &&
      typeof GAME.mut.money.spend === 'function' &&
      GAME.mut.money.spend(amount, why,
        { acct: 'labor', bizRef: { type: 'store', id: store.id }, memo: why }));
  } catch (e) { return false; }
}
function store371Help(storeId) {
  var P = _store371Params;
  var today = _store371Day();
  var store = _store371StoreOf(storeId);
  if (!store) {
    return _store371Reject('store',
      '没认出这是哪家店，先选一家店再加班，钱一分没动。');
  }
  if (!_store371Open(store)) {
    return _store371Reject('closed',
      store.name + '眼下没在营业（' + String(store.status || '') +
        '），临时人手去了也没客人招呼，先不加，钱一分没动。',
      { storeId: String(store.id) });
  }
  var st0 = _store371Peek();
  var rec0 = st0 && st0.stores ? st0.stores[String(store.id)] : null;
  var lastHelpDay = Math.max(rec0 ? rec0.lastHelpDay : 0,
    _store371PeopleShiftDay(store.id, today));
  if (lastHelpDay && lastHelpDay + P.helpCoolDays > today) {
    return _store371Reject('helpCooldown',
      store.name + '上回刚在' + _store371Date(lastHelpDay) +
        '加过一班临时人手，' +
        _store371Date(lastHelpDay + P.helpCoolDays) +
        '之后再加，天天加临时班也不是长久办法，钱一分没动。',
      { storeId: String(store.id) });
  }
  var cash = _store371Cash();
  if (cash == null || cash < P.helpCostYuan) {
    return _store371Reject('cash',
      '给' + store.name + '加一班临时人手要花' +
        _store371Money(P.helpCostYuan) + '，公司现金眼下' +
        (cash == null ? '对不上' : '只有' + _store371Money(cash)) +
        '，不够付，先缓一缓，钱一分没动。',
      { storeId: String(store.id), cost: P.helpCostYuan });
  }
  var row = _store371Row(store, today);
  var before = {
    queuePeak: row.queuePeak, waitMin: row.waitMin, orders: row.orders,
    arrived: row.arrived, lost: row.lost, rating: row.rating,
  };
  var seq = _store371NextSeq(st0);
  var docNo = 'LB-' + _store371Ymd(today) + '-' + String(seq).padStart(3, '0');
  var why = '临时班单 ' + docNo + '：' + store.name + '加一班临时人手';
  if (!_store371Spend(store, P.helpCostYuan, why)) {
    return _store371Reject('settle',
      '临时人手的工钱没能付出去，这班人没请成，钱一分没动，稍后再试。');
  }
  var st = _store371Ensure();
  if (!st) {
    return _store371Reject('state',
      '临时人手的工钱已经付出去，记录却没记下，过会儿再来看。',
      { docNo: docNo });
  }
  st.seq = Math.max(Math.min(st.seq || 0, 999999999), seq);
  st.entries.unshift({
    id: 'store371-' + seq, docNo: docNo, kind: 'help',
    storeId: String(store.id), storeName: String(store.name),
    amountYuan: P.helpCostYuan, day: today, before: before,
    seqNo: seq, verified: true,
  });
  _store371Peek();
  var reviewDay = today + P.reviewDays;
  try {
    if (typeof feedAdd === 'function') {
      feedAdd(store.name, String(store.mgr || '店长'),
        '老板给' + store.name + '加了一班临时人手，花了' +
          _store371Money(P.helpCostYuan) + '（单号 ' + docNo + '），' +
          _store371Date(reviewDay) + '回看排队、出餐与订单变了没有。', '门店');
    }
  } catch (e) {}
  _store371Msg = '✓ 已给' + store.name + '加一班临时人手：花了' +
    _store371Money(P.helpCostYuan) + '（单号 ' + docNo + '），' +
    _store371Date(reviewDay) +
    '满一周回看对照。加班只记这笔记录，不另给来客或营收添好处。';
  return {
    ok: true, docNo: docNo, storeId: String(store.id),
    storeName: String(store.name), cost: P.helpCostYuan,
    before: before, reviewDay: reviewDay,
    reviewTxt: _store371Date(reviewDay), msg: _store371Msg,
  };
}
/* 统一动作入口：卡片按钮与别处调用都走这里 */
function store371Act(act, arg) {
  if (act === 'help') return store371Help(arg);
  if (act === 'pick') {
    var store = _store371StoreOf(arg);
    if (!store) return { ok: false, reason: 'store', msg: '没认出这是哪家店。' };
    _store371PickId = String(store.id);
    return { ok: true, storeId: String(store.id), storeName: String(store.name),
      msg: '正在看' + store.name + '的忙闲。' };
  }
  return { ok: false, reason: 'act', msg: '这件事先不做，忙闲排行慢慢看。' };
}

/* ---------- 卡片：哪家店最忙不过来（只看不落键） ---------- */
function _store371BtnStyle(disabled) {
  return 'min-height:44px;padding:8px 14px;margin:4px 6px 4px 0;' +
    'border-radius:999px;border:1px solid rgba(216,178,106,.65);' +
    'background:linear-gradient(165deg,rgba(46,74,84,.92),rgba(28,48,58,.92));' +
    'color:#F3EAD8;font-weight:700;cursor:' +
    (disabled ? 'default' : 'pointer') +
    ';opacity:' + (disabled ? '.55' : '1');
}
function _store371HeadStyle() {
  return 'margin-top:10px;font-weight:700;color:#E8C87E';
}
function _store371SubStyle() {
  return 'opacity:.82;font-size:12px;color:#D8E2DC';
}
function _store371OrMissing(v, suffix) {
  return v == null ? '暂缺' : v + (suffix || '');
}
function _store371RowLine(r) {
  return '今日营收' + (r.revenueYuan == null ? '暂缺' : _store371Money(r.revenueYuan)) +
    ' · 订单' + (r.orders == null ? '暂缺' : (r.ordersApprox ? '约' : '') + r.orders + '单') +
    ' · 到店客流' + _store371OrMissing(r.arrived, '人') +
    ' · 排队峰值' + _store371OrMissing(r.queuePeak, '人') +
    ' · 等位走掉' + _store371OrMissing(r.lost, '人') +
    ' · 出餐约等' + _store371OrMissing(r.waitMin, '分钟') +
    (r.waitMin != null && r.kitchenApprox ? '（照昨日营收估）' : '') +
    ' · 后厨压单' + (r.kitchenQueue == null ? '暂缺' : '约' + r.kitchenQueue + '单') +
    ' · 评分' + _store371OrMissing(r.rating, '分') +
    ' · 评价' + (r.reviews == null ? '暂缺'
      : '约' + r.reviews + '条' + (r.badPct == null ? '' : '，差评约' + r.badPct + '%')) +
    ' · 损耗' + (r.wasteYuan != null ? _store371Money(r.wasteYuan)
      : r.wastePct != null ? '约' + r.wastePct + '%' : '暂缺') +
    ' · 座位' + _store371OrMissing(r.seats, '个') +
    ' · 店员' + _store371OrMissing(r.staff, '人');
}
function store371CardHTML(selId) {
  var view = store371View(selId);
  var html = '<div class="store371-card" style="' +
    'background:linear-gradient(165deg,rgba(20,36,44,.92),' +
    'rgba(24,42,50,.88) 58%,rgba(18,32,40,.92));' +
    'backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);' +
    'border:1px solid rgba(216,178,106,.45);' +
    'border-left:4px solid #C99A3C;border-radius:16px;' +
    'padding:12px;color:#F3EAD8">';
  html += '<div style="' + _store371SubStyle() + '">' +
    '各家店忙闲摆在桌上：订单、客流、排队、出餐、评价与损耗都在下面，' +
    '哪家最忙不过来、卡在人手还是厨房还是座位，一眼看清。' +
    '给一家店加一班临时人手花' + _store371Money(view.helpCostYuan) +
    '，一周后回看忙闲变了没有。' +
    '</div>';
  if (_store371Msg) {
    html += '<div role="status" style="margin:6px 0">' +
      _store371Esc(_store371Msg) + '</div>';
  }
  html += '<div style="margin:6px 0">' + _store371Esc(view.text) +
    (view.cashYuan == null ? ''
      : '公司现金眼下' + _store371Money(view.cashYuan) + '。') + '</div>';
  view.missing.forEach(function (m) {
    html += '<div style="' + _store371SubStyle() + ';padding:2px 0">' +
      _store371Esc(m) + '</div>';
  });
  if (!view.known) {
    html += '</div>';
    return html;
  }
  /* 最忙不过来的几家排前 */
  html += '<div style="' + _store371HeadStyle() + '">⏳ 最忙不过来的几家</div>';
  if (!view.busy.length) {
    html += '<div style="margin:4px 0">' +
      '● 忙闲现账还不够，哪家最忙先判不了；排队、出餐或订单账摆上桌就能排。' +
      '</div>';
  }
  view.busy.forEach(function (r, i) {
    html += '<div style="padding:4px 0;border-top:1px solid rgba(216,178,106,.28)">' +
      '<b>' + (i + 1) + '. ' + _store371Esc(r.name) + '</b>' +
      ' <span style="' + _store371SubStyle() + '">' +
      _store371Esc(r.bottleneckWhy) + '</span></div>';
  });
  /* 选中的一家逐项细看 */
  if (view.selected) {
    var s = view.selected;
    html += '<div style="' + _store371HeadStyle() + '">◎ 正在看：' +
      _store371Esc(s.name) + '</div>';
    html += '<div style="padding:4px 0">' +
      '<span style="' + _store371SubStyle() + '">' +
      _store371Esc([s.city, s.zone, s.kind].filter(Boolean).join(' · ') || '门店') +
      (s.mgr ? ' · 店长' + _store371Esc(s.mgr) : '') +
      ' · ' + _store371Esc(s.status) +
      (s.health == null ? '' : ' · 健康度' + s.health + '分') +
      (s.arrivedTxt ? ' · 客流是' + _store371Esc(s.arrivedTxt) + '记的' : '') +
      '</span><div style="padding:2px 0">' +
      _store371Esc(_store371RowLine(s)) + '。</div>' +
      '<div style="' + _store371SubStyle() + '">' +
      _store371Esc(s.bottleneckWhy) + ' ' + _store371Esc(s.helpWhy) + '。</div>' +
      '<button type="button" data-store371-help="' + _store371Esc(s.id) + '"' +
      (s.canHelp ? '' : ' disabled') + ' style="' +
      _store371BtnStyle(!s.canHelp) + '">✚ 给' + _store371Esc(s.name) +
      '加一班临时人手 · ' + _store371Money(view.helpCostYuan) +
      '</button></div>';
  }
  /* 全店忙闲排行 */
  html += '<div style="' + _store371HeadStyle() + '">◆ 全店忙闲排行</div>';
  view.stores.forEach(function (r) {
    var mark = !r.open ? '●'
      : r.busyRank != null && r.busyRank <= 3 && r.bottleneck ? '✕'
      : r.bottleneck ? '▲' : '?';
    html += '<div style="padding:5px 0;border-top:1px solid rgba(216,178,106,.28)">' +
      '<div style="display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap">' +
      '<span>' + mark + ' <b>' + _store371Esc(r.name) + '</b>' +
      ' <span style="' + _store371SubStyle() + '">' +
      _store371Esc([r.city, r.zone, r.kind].filter(Boolean).join(' · ') || r.status) +
      '</span></span>' +
      '<span style="font-weight:700;color:#E8C87E;white-space:nowrap">' +
      (!r.open ? _store371Esc(r.status)
        : r.bottleneck ? '卡在' + _store371Esc(r.bottleneckLabel)
        : '忙闲暂缺') +
      '</span></div>' +
      '<div style="' + _store371SubStyle() + ';padding:2px 0">' +
      _store371Esc(_store371RowLine(r)) + '。</div>' +
      '<div style="' + _store371SubStyle() + ';padding:2px 0">' +
      _store371Esc(r.bottleneckWhy) +
      (r.lastHelpTxt ? ' 上回' + _store371Esc(r.lastHelpTxt) + '加过一班。' : '') +
      ' ' + _store371Esc(r.helpWhy) + '。</div>' +
      '<button type="button" data-store371-pick="' + _store371Esc(r.id) +
      '" style="' + _store371BtnStyle(false) + '">◎ 看' +
      _store371Esc(r.name) + '</button>' +
      '<button type="button" data-store371-help="' + _store371Esc(r.id) + '"' +
      (r.canHelp ? '' : ' disabled') + ' style="' +
      _store371BtnStyle(!r.canHelp) + '">✚ 给这家店加一班临时人手 · ' +
      _store371Money(view.helpCostYuan) + '</button></div>';
  });
  /* 回看近一个月记录 */
  html += '<div style="' + _store371HeadStyle() + '">☰ 回看近一个月加班</div>';
  html += '<div style="margin:4px 0">' +
    _store371Esc(view.review.text) + '</div>';
  view.review.recent.forEach(function (e) {
    html += '<div style="' + _store371SubStyle() + ';padding:2px 0">' +
      _store371Esc(e.text) + '</div>';
  });
  html += '</div>';
  return html;
}
function store371Bind(root, rerender) {
  if (!root || !root.querySelectorAll) return;
  var done = function (m) {
    _store371Msg = m || '';
    if (typeof rerender === 'function') rerender();
    else if (root) { root.innerHTML = store371CardHTML(); store371Bind(root); }
  };
  root.querySelectorAll('[data-store371-help]').forEach(function (b) {
    if (b._store371HelpBound) return; /* 同一按钮绑两次会点一次办两遍 */
    b._store371HelpBound = true;
    b.addEventListener('click', function () {
      var r = store371Help(b.getAttribute('data-store371-help'));
      done(r && r.msg);
    });
  });
  root.querySelectorAll('[data-store371-pick]').forEach(function (b) {
    if (b._store371PickBound) return;
    b._store371PickBound = true;
    b.addEventListener('click', function () {
      var r = store371Act('pick', b.getAttribute('data-store371-pick'));
      done(r && r.ok ? '' : r && r.msg);
    });
  });
}
/* 挂载：整张卡摆到眼前，加完班重画。 */
function store371Mount(el, rerender) {
  if (!el || typeof document === 'undefined' || !document.createElement) return false;
  var card = document.createElement('div');
  card.className = 'miniCard glass';
  card.style.marginBottom = '12px';
  card.innerHTML = '<h4>哪家店最忙不过来</h4><div id="store371Box"></div>';
  el.appendChild(card);
  var box = card.querySelector ? card.querySelector('#store371Box') : null;
  if (!box) return false;
  var draw = function () {
    box.innerHTML = store371CardHTML();
    store371Bind(box, typeof rerender === 'function' ? rerender : draw);
  };
  draw();
  return true;
}
/* ================= 哪家店最忙不过来结束 v3.71 ================= */
