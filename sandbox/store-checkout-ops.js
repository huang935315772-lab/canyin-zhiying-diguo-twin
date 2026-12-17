/* ================= 门店收银结算（sandbox/store-checkout-ops.js）v3.43 =================
 * 门店经营模拟主线：在 v3.28 订单流、会员储值账、客单之上，
 * 把每家店结账顺不顺摆到总部总览上，再给老板两个亲手能办
 * 的动作，不另造一本账：
 *   ① 每店结账只读现账现算：单量、堂食/自取/外卖占比、门口
 *      排队峰值、厨房等待、等不及走掉的单读订单流现账
 *      （storeOrderView），客单按日营收除以单量；结账方式构
 *      成（扫码/刷卡/现金/储值）由外卖占比（外卖多在下单时
 *      就付了）、会员储值余额相对全公司月营收的厚薄、这家
 *      店的口碑与客单确定性演算，同样的一天同样的店读数每
 *      次一样；会员储值账读不到时构成明说暂缺、不摆假数，
 *      排队等待照样按订单流算。高峰结账排队与等待按门口排
 *      队峰值、到柜台结账的单量（堂食+自取）、厨房等待与前
 *      厅人手演算，现金占比越高结账越慢一截。退款退单率：
 *      外卖那截先读这家店外卖单原账（GAME.state.delivery.
 *      orders 里已取消/丢失占已了结的比例，只读原账、不调
 *      delivState，免得只看一眼就替人家把骑手和范围建出
 *      来），按外卖占比并进来；其余按厨房等待、口碑、等不
 *      及走掉的比例预计并明说是预计，原账单太少时全按预计
 *      算。日营收账或订单流账没有的店明说暂缺、不摆假
 *      数。只看不落键、不动钱，开局零变化；
 *   ② 老板亲手两动作：高峰结账排得久的店加派收银（高峰时
 *      段多开一个收银口、专人守着，管四天），排得更厉害的
 *      店上自助结账（摆两台自助结账机、客人自己扫码付钱，
 *      门槛更高，管十四天），都真扣钱、明天起管用。结账已
 *      顺畅、生意太淡的闲店、已经办着、刚办完还在歇、现金
 *      不够、店没营业、结账账暂缺，都拒绝且一分不动、不落
 *      键；同一家店同一时间只办一轮，全公司同时至多三家，
 *      办完歇一阵才能再办，防连点刷来客。大额走与其它部门
 *      同一道核对门；
 *   ③ 因果单一出口：两动作的好处本质是结账不用久等、客人
 *      愿意再来、退单少一截，数值只经
 *      storeCheckout343TrafficFactor 一处进账，加派收银单独
 *      至多多 0.5 个百分点、自助结账单独至多多 0.7 个百分
 *      点；算好处时先看打包台、帮厨补货、差评回访、设备食
 *      安、配送已经多带了多少（读 storeOrderTrafficFactor、
 *      kitchen331TrafficFactor、orderReview336TrafficFactor、
 *      equipSafe339TrafficFactor、delivery342TrafficFactor
 *      五个既有出口的返回值），只补到合起来至多多 2% 为
 *      止，与宏观形势合起来至多多一成，同一批客人不重复
 *      算。没办恒为 1、且不去读那五个出口，开局与旧版逐位
 *      一致。钱只经 GAME.mut.money.spend 真扣一次。既有出
 *      口都不读本文件，无互调绕圈；不往营收、复购率、评分
 *      别处再记一笔。
 * 状态挂 GAME.state.cross.storecheckout343（随全量克隆进存
 * 档，格式仍为 1），只在真办成后才建；旧档没有这一格照常
 * 打开。好处只认本文件真扣钱记下的轮次：清洗时轮次号须是
 * 本文件发的样子、花费至少够这一轮的起步价、开办日不许排
 * 到明天以后、安排日须是开办日前一天，管几天写死不随坏档
 * 拉长，自报状态零成本白拿好处一律清掉。文案只写游戏世界
 * 里的事（哪家店结账排多久、退单多少、花多少钱、哪天起管
 * 用）。
 * 集成（集成组）：
 *   - 拼入顺序：排在 store-delivery-ops.js 之后（只读订单
 *     流/会员储值/外卖原账与五个既有来客出口，任一没拼入
 *     也不报错、账缺明说暂缺）；拼版清单里在配送那块之后
 *     加本文件一块，并同步 twin 仓库 sandbox/ 镜像再拼版；
 *   - 总部总览（hq.js secHQ 总览段，delivery342Mount 那一
 *     行旁）加一行：
 *       if (typeof storeCheckout343Mount === 'function') storeCheckout343Mount(B);
 *   - 日界（sim.js，delivery342Tick 那一行旁）加一行：
 *       try { if (typeof storeCheckout343Tick === 'function') storeCheckout343Tick(day); } catch (e) {}
 *     不调也不丢账，打开牌子会把办完的日子补记；
 *   - 读档（save.js，delivery342 那一行旁）加一行，强制以
 *     存档为准覆盖、旧档无键清残留：
 *       try { if (typeof storeCheckout343Restore === 'function') storeCheckout343Restore(g && g.cross ? _saveClone(g.cross.storecheckout343) : undefined); else _saveForceSubkey(GAME.state.cross, g && g.cross, 'storecheckout343'); } catch (e) { notePartial('domain:cross:restore-threw'); }
 *   - 来客影响只接一处：storeops/storeops.js 的
 *     storeOpsTrafficFactor 里、配送
 *     delivery342TrafficFactor 那一行之后（同一段 try 内
 *     或紧随其后）加
 *       try { if (typeof storeCheckout343TrafficFactor === 'function') { var _scoF = storeCheckout343TrafficFactor(store, d); if (typeof _scoF === 'number' && isFinite(_scoF) && _scoF > 0) f *= _scoF; } } catch (e) {}
 *     不要再叠一层上限（本文件已与打包台/帮厨/补货/回访/
 *     设备食安/配送合算至多多 2%、与宏观合算至多多一
 *     成），也不要再往打包台、厨房、评价、设备食安或配送
 *     出口里合并一遍——加派收银与自助结账的好处只从这一
 *     处进来，乘两次就是双计。不要接到营收、复购率或评分
 *     的别处。
 *   - 残差指纹登记：customer/cust2.js 的
 *     _CUST2_RESID_CROSS_KEYS 数组里加 'storecheckout343'
 *     （与 'delivery342' 同列）。本摊好处明天才生效、安排
 *     时 seq 会变，登记后同日预读过明天需求再安排，明天需
 *     求不会吃旧缓存；不登记则最迟次日才刷新。
 * 函数名查重：storeCheckout343 / STORECHECKOUT343 /
 * _sco343 / storecheckout- 前缀在 sandbox 内无重名
 * （2026-12-16 grep 核过）。 */
var STORECHECKOUT343_PARAMS = {
  maxStores: 3,          /* 全公司同时至多三家店办着 */
  sharedCap: 0.02,       /* 与打包台/帮厨/补货/回访/设备食安/配送合起来至多多 2% */
  idleRevenue: 1500,     /* 日营收低于这条线算闲店，先别花这笔钱 */
  cashier: {
    days: 4, cooldownDays: 6, bonusCap: 0.005,
    waitLine: 5,         /* 高峰结账等到这分钟算排得久 */
    queueLine: 10,       /* 或高峰结账排到这么多人 */
    refundLine: 2.4,     /* 或退款退单率到这个百分比 */
    costBase: 900, costPerSeat: 5, costCap: 4000,
    bonusBase: 0.0015, bonusSlope: 0.000045,
    waitKeep: 0.55,      /* 办了等待约剩几成（只摆数） */
    refundKeep: 0.8,
  },
  self: {
    days: 14, cooldownDays: 10, bonusCap: 0.007,
    waitLine: 9,         /* 门槛更高：等到这分钟 */
    queueLine: 20,       /* 或排到这么多人 */
    refundLine: 3.4,     /* 或退款退单率到这个百分比 */
    costBase: 5200, costPerSeat: 35, costCap: 14000,
    bonusBase: 0.0025, bonusSlope: 0.00005,
    waitKeep: 0.4,
    refundKeep: 0.7,
  },
  roundCap: 60, logCap: 40,
};
var STORECHECKOUT343_KINDS = [
  { key: 'cashier', name: '加派收银' },
  { key: 'self', name: '上自助结账' },
];
var _sco343Msg = '';
function _sco343Num(v, lo, hi, dft) {
  var n = +v;
  if (!isFinite(n)) return dft;
  return Math.max(lo, Math.min(hi, n));
}
function _sco343BadId(id) {
  return id == null || id === '' || id === '__proto__' || id === 'constructor' || id === 'prototype';
}
function _sco343Day() {
  try { return Math.floor(GAME.state.time.day); } catch (e) {}
  try { return (typeof gDay !== 'undefined' && isFinite(+gDay)) ? Math.floor(+gDay) : 214; } catch (e) { return 214; }
}
function _sco343Date(day) {
  try { if (typeof fmtDate === 'function') return fmtDate(day); } catch (e) {}
  var dt = new Date(2026, 4, 4 + (Math.round(day) - 1)); /* 开业那天是 2026年5月4日 */
  return dt.getFullYear() + '年' + (dt.getMonth() + 1) + '月' + dt.getDate() + '日';
}
function _sco343Money(n) { return '¥' + Math.round(n || 0).toLocaleString('zh-CN'); }
function _sco343Esc(s) {
  return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;')
    .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
function _sco343Stores() {
  try {
    var list = (typeof GAME !== 'undefined' && GAME.state && GAME.state.stores) ? GAME.state.stores.list : null;
    return Array.isArray(list) ? list.filter(function (s) { return s && !_sco343BadId(s.id); }) : [];
  } catch (e) { return []; }
}
function _sco343StoreById(id) {
  var found = null;
  _sco343Stores().forEach(function (s) { if (String(s.id) === String(id)) found = s; });
  return found;
}
/* 直传门店对象也只认真实名单里那一家：名单上没有的假店
 * 对象一律当没找到，假店自带的营收单量不算数、不花钱。 */
function _sco343ResolveStore(storeOrId) {
  if (storeOrId && typeof storeOrId === 'object') {
    return _sco343BadId(storeOrId.id) ? null : _sco343StoreById(storeOrId.id);
  }
  return _sco343StoreById(storeOrId);
}
function _sco343Open(store) { return !!store && (!store.status || store.status === '营业中'); }
function _sco343Seats(store) {
  return (store && typeof store.seats === 'number' && isFinite(store.seats) && store.seats > 0)
    ? Math.min(1000, Math.floor(store.seats)) : 60;
}
function _sco343KindOk(k) {
  return STORECHECKOUT343_KINDS.some(function (x) { return x.key === k; });
}
function _sco343KindName(k) {
  var found = '';
  STORECHECKOUT343_KINDS.forEach(function (x) { if (x.key === k) found = x.name; });
  return found;
}

/* ---------- 现账：订单流 / 会员储值 / 外卖原账，只读不建账 ---------- */
/* 订单流现账：读得到才用，读不到返回 null 明说暂缺。 */
function _sco343Flow(store, today) {
  try {
    if (typeof storeOrderView === 'function') {
      var v = storeOrderView(store, today);
      if (v && typeof v.orders === 'number' && v.orders > 0) {
        return {
          orders: Math.max(1, Math.round(_sco343Num(v.orders, 0, 100000, 0))),
          dinePct: Math.round(_sco343Num(v.dinePct, 0, 100, 0)),
          pickupPct: Math.round(_sco343Num(v.pickupPct, 0, 100, 0)),
          deliveryPct: Math.round(_sco343Num(v.deliveryPct, 0, 100, 0)),
          dineOrders: Math.max(0, Math.round(_sco343Num(v.dineOrders, 0, 100000, 0))),
          pickupOrders: Math.max(0, Math.round(_sco343Num(v.pickupOrders, 0, 100000, 0))),
          deliveryOrders: Math.max(0, Math.round(_sco343Num(v.deliveryOrders, 0, 100000, 0))),
          queuePeak: Math.max(0, Math.round(_sco343Num(v.queuePeak, 0, 1000, 0))),
          kitchenWaitMin: (typeof v.waitMin === 'number') ? Math.round(_sco343Num(v.waitMin, 0, 120, 0)) : null,
          abandon: Math.max(0, Math.round(_sco343Num(v.abandon, 0, 100000, 0))),
          staff: (typeof v.staff === 'number' && v.staff > 0) ? Math.min(200, Math.round(v.staff)) : null,
        };
      }
    }
  } catch (e) {}
  return null;
}
/* 会员储值余额：先读会员账、再退一步读顾客账里的储值，
 * 都读不到返回 null，构成明说暂缺、不编。只读原账。 */
function _sco343StoredBalance() {
  try {
    var st = (typeof GAME !== 'undefined' && GAME.state) ? GAME.state : null;
    if (!st) return null;
    if (st.member && typeof st.member === 'object' && !Array.isArray(st.member) &&
        st.member.stored && typeof st.member.stored === 'object' &&
        typeof st.member.stored.balance === 'number' && isFinite(st.member.stored.balance) &&
        st.member.stored.balance >= 0) {
      return Math.min(100000000000, st.member.stored.balance);
    }
    if (st.customers && typeof st.customers === 'object' &&
        st.customers.members && typeof st.customers.members === 'object' &&
        typeof st.customers.members.stored === 'number' &&
        isFinite(st.customers.members.stored) && st.customers.members.stored >= 0) {
      return Math.min(100000000000, st.customers.members.stored);
    }
  } catch (e) {}
  return null;
}
/* 这家店外卖单原账里的退单：已取消/丢失占已了结多少。
 * 只读 GAME.state.delivery 原账，不调 delivState——那会替
 * 人家把骑手、配送范围建出来，只看一眼不该动账。 */
function _sco343RealRefund(store) {
  var out = { known: false, finished: 0, refunded: 0, refundPct: null };
  var led = null;
  try {
    led = (typeof GAME !== 'undefined' && GAME.state) ? GAME.state.delivery : null;
  } catch (e) { led = null; }
  if (!led || typeof led !== 'object' || Array.isArray(led)) return out;
  (Array.isArray(led.orders) ? led.orders : []).forEach(function (o) {
    if (!o || typeof o !== 'object' || String(o.storeId) !== String(store.id)) return;
    if (o.state === 'signed') out.finished++;
    else if (o.state === 'cancelled' || o.state === 'lost') { out.finished++; out.refunded++; }
  });
  if (out.finished >= 8) {
    out.known = true;
    out.refundPct = Math.round(out.refunded / out.finished * 1000) / 10;
  }
  return out;
}
/* 结账方式构成：到柜台结账的单（堂食+自取）按储值厚薄、
 * 口碑、客单、店面大小分扫码/刷卡/现金/储值；外卖单多在
 * 下单时就付了，扫码占绝大多数。再按外卖占比合起来，四
 * 样加起来正好一百。储值账读不到返回 null 明说暂缺。 */
function _sco343Mix(store, flow, ticket, storedBalance) {
  if (storedBalance == null || !flow) return null;
  var monthRevenue = 0;
  _sco343Stores().filter(_sco343Open).forEach(function (s) {
    if (typeof s.revenue === 'number' && isFinite(s.revenue) && s.revenue > 0) {
      monthRevenue += Math.min(10000000, s.revenue) * 30;
    }
  });
  if (!(monthRevenue > 0)) return null;
  var rating = (typeof store.rating === 'number' && isFinite(store.rating))
    ? _sco343Num(store.rating, 1, 5, 4.2) : 4.2;
  var health = (typeof store.health === 'number' && isFinite(store.health))
    ? _sco343Num(store.health, 0, 100, 80) : 80;
  var storedCounter = _sco343Num(storedBalance / monthRevenue * 55 + (rating - 4.2) * 3, 2, 28, 10);
  var cashCounter = _sco343Num(15 - (rating - 4) * 4 + (health < 70 ? 2 : 0), 6, 24, 14);
  var cardCounter = _sco343Num(9 + (ticket - 33) * 0.25 + (_sco343Seats(store) >= 80 ? 3 : 0), 5, 20, 9);
  var scanCounter = Math.max(20, 100 - storedCounter - cashCounter - cardCounter);
  var d = flow.deliveryPct / 100, c = 1 - d;
  var raw = {
    scan: c * scanCounter + d * 94,
    card: c * cardCounter + d * 2,
    cash: c * cashCounter + d * 1,
    stored: c * storedCounter + d * 3,
  };
  var mix = {
    scan: Math.round(raw.scan), card: Math.round(raw.card),
    cash: Math.round(raw.cash), stored: Math.round(raw.stored),
  };
  mix.scan += 100 - (mix.scan + mix.card + mix.cash + mix.stored);
  if (mix.scan < 0) mix.scan = 0;
  return mix;
}

/* ---------- 状态：挂 cross.storecheckout343，懒种子、坏档清洗 ---------- */
function _sco343HasState() {
  try { return !!(typeof GAME !== 'undefined' && GAME.state && GAME.state.cross && GAME.state.cross.storecheckout343 && typeof GAME.state.cross.storecheckout343 === 'object' && !Array.isArray(GAME.state.cross.storecheckout343)); } catch (e) { return false; }
}
function _sco343Blank(today) {
  return { v: 1, seq: 0, lastTickDay: today, rounds: [], cooldowns: {},
    stats: { cashier: 0, self: 0, spent: 0 }, log: [] };
}
function _sco343StoreKeyOk(k) {
  if (_sco343BadId(k)) return false;
  var list = _sco343Stores();
  /* 名单还没载入（空名单）时不按假店删，免得读档顺序误伤
   * 真轮次；好处那边仍逐店核真实名单，名单空着一分不给。 */
  if (!list.length) return true;
  return list.some(function (x) { return String(x.id) === String(k); });
}
/* 坏档清洗：原型键、天文数、假动作、重复轮次、同一家店日
 * 子重叠、早已过期的轮次收回界内。好处只认本文件真扣钱记
 * 下的轮次——轮次号须是本文件发的样子、花费至少够起步
 * 价、开办日不许排到明天以后（防把过期轮次改个日子复
 * 活）、安排日须是开办日前一天；管几天写死。只清洗已有
 * 状态、不给旧档添新格。 */
function _sco343Clean(st) {
  if (!st || typeof st !== 'object' || Array.isArray(st)) return null;
  var P = STORECHECKOUT343_PARAMS, today = _sco343Day();
  st.v = 1;
  st.seq = Math.round(_sco343Num(st.seq, 0, 1000000, 0));
  st.lastTickDay = Math.min(today, Math.round(_sco343Num(st.lastTickDay, 0, 100000, today)));
  var seen = Object.create(null), rounds = [];
  (Array.isArray(st.rounds) ? st.rounds : []).forEach(function (r) {
    if (!r || typeof r !== 'object' || Array.isArray(r) || _sco343BadId(r.id) || seen[r.id]) return;
    if (!/^sco343-\d+$/.test(String(r.id))) return; /* 不是本文件发的轮次号，不算数 */
    if (!_sco343KindOk(r.kind)) return;
    if (!_sco343StoreKeyOk(r.storeId)) return; /* 名单上没有的店，轮次不算数、不占三家名额 */
    var kp = P[r.kind];
    if (!(+r.cost >= kp.costBase)) return; /* 没真花过钱不白给来客好处 */
    if (!isFinite(+r.startDay)) return;
    var startDay = Math.round(+r.startDay);
    if (startDay > today + 1) return; /* 真办的轮次明天就开，排更远的是自报的 */
    /* 早办完且已补记过的轮次不复活；还没补记的先留九十
     * 天，快进跳过几十天也要把办完那笔补上，记完再走。 */
    if (startDay < today - 60 - kp.days &&
        (r.endedLogged || startDay + kp.days < today - 90)) return;
    if (Math.round(_sco343Num(r.day, -1, 100000, -1)) !== startDay - 1) return;
    var endDay = startDay + kp.days;
    if (endDay < today - 60 && (r.endedLogged || endDay < today - 90)) return;
    var overlap = rounds.some(function (x) {
      return String(x.storeId) === String(r.storeId) && startDay < x.endDay && x.startDay < endDay;
    });
    if (overlap) return;
    seen[r.id] = 1;
    rounds.push({
      id: String(r.id), kind: r.kind, storeId: r.storeId,
      storeName: String(r.storeName || '门店').slice(0, 60),
      day: startDay - 1,
      startDay: startDay, endDay: endDay,
      cost: Math.round(_sco343Num(r.cost, 0, kp.costCap, 0)),
      bonus: Math.round(_sco343Num(r.bonus, 0, kp.bonusCap, 0) * 10000) / 10000,
      waitMin: (r.waitMin == null || !isFinite(+r.waitMin)) ? null
        : Math.round(_sco343Num(r.waitMin, 0, 120, 0)),
      queue: (r.queue == null || !isFinite(+r.queue)) ? null
        : Math.round(_sco343Num(r.queue, 0, 1000, 0)),
      refundPct: (r.refundPct == null || !isFinite(+r.refundPct)) ? null
        : Math.round(_sco343Num(r.refundPct, 0, 100, 0) * 10) / 10,
      endedLogged: !!r.endedLogged,
    });
  });
  /* 全公司同时至多三家办着：坏档塞十家同时生效的轮次，按先
   * 后只留三家，多的丢掉，不绕过上限刷来客。 */
  var keptRounds = [];
  rounds.forEach(function (r) {
    var concurrent = keptRounds.filter(function (x) {
      return r.startDay < x.endDay && x.startDay < r.endDay;
    }).length;
    if (concurrent < P.maxStores) keptRounds.push(r);
  });
  while (keptRounds.length > P.roundCap) {
    /* 先腾已补记完的最早一轮，未补记的尽量留给日界补记；
     * 还超才腾未补记的最早一轮，在办与待办的永不挤掉。 */
    var endedIx = -1;
    for (var ri = 0; ri < keptRounds.length; ri++) {
      if (keptRounds[ri].endDay <= today && keptRounds[ri].endedLogged &&
          (endedIx < 0 || keptRounds[ri].endDay < keptRounds[endedIx].endDay)) endedIx = ri;
    }
    if (endedIx < 0) {
      for (var rj = 0; rj < keptRounds.length; rj++) {
        if (keptRounds[rj].endDay <= today &&
            (endedIx < 0 || keptRounds[rj].endDay < keptRounds[endedIx].endDay)) endedIx = rj;
      }
    }
    if (endedIx < 0) break;
    keptRounds.splice(endedIx, 1);
  }
  st.rounds = keptRounds;
  st.rounds.forEach(function (r) {
    var m = String(r.id).match(/^sco343-(\d+)$/);
    if (m) st.seq = Math.max(st.seq, Math.round(+m[1]) || 0);
  });
  var cooldowns = {};
  var rawC = (st.cooldowns && typeof st.cooldowns === 'object' && !Array.isArray(st.cooldowns)) ? st.cooldowns : {};
  Object.keys(rawC).forEach(function (k) { /* 假格子再多也不挤真冷却 */
    if (!_sco343StoreKeyOk(k)) return;
    var raw = (rawC[k] && typeof rawC[k] === 'object' && !Array.isArray(rawC[k])) ? rawC[k] : {};
    cooldowns[k] = {
      cashier: Math.round(_sco343Num(raw.cashier, 0, today + P.cashier.days + P.cashier.cooldownDays + 7, 0)),
      self: Math.round(_sco343Num(raw.self, 0, today + P.self.days + P.self.cooldownDays + 7, 0)),
    };
  });
  /* 冷却从轮次本身派生：坏档把冷却格子抹掉，也绕不过
   * 办完歇一阵——轮次还在，歇到哪天就还认哪天。 */
  st.rounds.forEach(function (r) {
    var key = String(r.storeId);
    if (!cooldowns[key]) cooldowns[key] = { cashier: 0, self: 0 };
    var until = r.endDay + P[r.kind].cooldownDays;
    if (until > cooldowns[key][r.kind]) cooldowns[key][r.kind] = until;
  });
  st.cooldowns = cooldowns;
  var stats = (st.stats && typeof st.stats === 'object' && !Array.isArray(st.stats)) ? st.stats : {};
  st.stats = {
    cashier: Math.round(_sco343Num(stats.cashier, 0, 100000, 0)),
    self: Math.round(_sco343Num(stats.self, 0, 100000, 0)),
    spent: Math.round(_sco343Num(stats.spent, 0, 100000000, 0)),
  };
  st.log = (Array.isArray(st.log) ? st.log : []).filter(function (x) { return x && typeof x === 'object' && x.text; })
    .map(function (x) {
      return { day: Math.min(today, Math.round(_sco343Num(x.day, 0, 100000, 0))), text: String(x.text).slice(0, 420) };
    }).sort(function (a, b) { return b.day - a.day; }).slice(0, P.logCap);
  Object.keys(st).forEach(function (k) {
    if (['v', 'seq', 'lastTickDay', 'rounds', 'cooldowns', 'stats', 'log'].indexOf(k) < 0) delete st[k];
  });
  return st;
}
function _sco343Peek() {
  if (!_sco343HasState()) return null;
  /* 只看不改原账：清洗的是副本，原账一个字不动。 */
  try { return _sco343Clean(JSON.parse(JSON.stringify(GAME.state.cross.storecheckout343))); }
  catch (e) { return null; }
}
function _sco343Ensure() {
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return null;
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object' || Array.isArray(GAME.state.cross)) {
    GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  if (!_sco343HasState()) GAME.state.cross.storecheckout343 = _sco343Blank(_sco343Day());
  return _sco343Clean(GAME.state.cross.storecheckout343);
}
/* 读档后以存档为准：传存档里的 storecheckout343，旧档传 undefined 删掉残留。 */
function storeCheckout343Restore(saved) {
  if (arguments.length === 0) return _sco343Peek();
  _sco343Msg = ''; /* 上一局的话不带进这一局 */
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return null;
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object' || Array.isArray(GAME.state.cross)) {
    GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  if (saved && typeof saved === 'object' && !Array.isArray(saved)) {
    GAME.state.cross.storecheckout343 = _sco343Clean(JSON.parse(JSON.stringify(saved)));
  } else {
    delete GAME.state.cross.storecheckout343;
  }
  return _sco343Peek();
}
function _sco343Log(st, day, text) {
  st.log.unshift({ day: day, text: text });
  if (st.log.length > STORECHECKOUT343_PARAMS.logCap) st.log.length = STORECHECKOUT343_PARAMS.logCap;
  try { if (typeof feedAdd === 'function') feedAdd('运营管理中心', '收银', text, '门店'); } catch (e) {}
}
function _sco343RoundFor(st, storeId, day) {
  if (!st) return null;
  var found = null;
  st.rounds.forEach(function (r) {
    if (String(r.storeId) === String(storeId) && day >= r.startDay && day < r.endDay) found = r;
  });
  return found;
}
function _sco343PendingFor(st, storeId, day) {
  if (!st) return null;
  var found = null;
  st.rounds.forEach(function (r) {
    if (String(r.storeId) === String(storeId) && r.startDay > day) found = r;
  });
  return found;
}
function _sco343SlowLabel(v) {
  if (!v.known) return '暂缺';
  var P = STORECHECKOUT343_PARAMS;
  if (v.waitMin >= P.self.waitLine || v.queue >= P.self.queueLine ||
      v.refundPct >= P.self.refundLine) return '结账排长队';
  if (v.waitMin >= P.cashier.waitLine || v.queue >= P.cashier.queueLine ||
      v.refundPct >= P.cashier.refundLine) return '结账偏慢';
  return '结账顺畅';
}

/* 一家店今天的收银结算（只读现算）：结账方式构成、高峰排
 * 队等待、退款退单率，两个动作能不能办、花多少钱、来客约
 * 多几成也一并说清。只看不落键。 */
function storeCheckout343View(storeOrId, day) {
  var P = STORECHECKOUT343_PARAMS;
  var store = _sco343ResolveStore(storeOrId);
  var today = (day == null) ? _sco343Day() : Math.round(_sco343Num(day, 0, 100000, _sco343Day()));
  var view = { store: store || null, today: today, dateText: _sco343Date(today),
    open: false, seats: 0, revenue: null, idle: false,
    known: false, mixKnown: false, refundFromReal: false, sourceText: '',
    orders: null, ticket: null, dinePct: null, pickupPct: null, deliveryPct: null,
    mix: null, storedBalance: null,
    queue: null, waitMin: null, cashiers: null, queuePeak: null, kitchenWaitMin: null,
    refundPct: null, refundOrders: null, refundAmount: null,
    slowScore: 0, slowLabel: '暂缺',
    activeRound: false, activeKind: '', pending: false, concurrent: 0,
    actions: {}, why: '' };
  STORECHECKOUT343_KINDS.forEach(function (k) {
    view.actions[k.key] = { kind: k.key, name: k.name, can: false, why: '',
      cost: 0, bonus: 0, bonusPct: 0, days: P[k.key].days,
      startDay: today + 1, endDay: today + 1 + P[k.key].days,
      waitAfter: null, queueAfter: null, refundAfter: null,
      cooldownUntil: 0, concurrent: 0 };
  });
  if (!store) { view.why = '没找到这家店。'; return view; }
  view.open = _sco343Open(store);
  view.seats = _sco343Seats(store);
  view.revenue = (typeof store.revenue === 'number' && isFinite(store.revenue))
    ? Math.round(_sco343Num(store.revenue, 0, 100000000, 0)) : null;
  view.idle = view.revenue != null && view.revenue < P.idleRevenue;
  if (!view.open) {
    view.why = '这家店眼下没在营业，收银台没单可结，等开起来再看。';
    STORECHECKOUT343_KINDS.forEach(function (k) { view.actions[k.key].why = view.why; });
    return view;
  }
  var flow = _sco343Flow(store, today);
  if (view.revenue != null && view.revenue > 0 && flow) {
    view.known = true;
    view.orders = flow.orders;
    view.ticket = Math.round(view.revenue / flow.orders * 10) / 10;
    view.dinePct = flow.dinePct;
    view.pickupPct = flow.pickupPct;
    view.deliveryPct = flow.deliveryPct;
    view.queuePeak = flow.queuePeak;
    view.kitchenWaitMin = flow.kitchenWaitMin;
    view.storedBalance = _sco343StoredBalance();
    view.mix = _sco343Mix(store, flow, view.ticket, view.storedBalance);
    view.mixKnown = !!view.mix;
    /* 高峰结账排队：门口排队峰值里一截是等着结账的，到柜台
     * 结账的单（堂食+自取）超出座位寻常吞吐的也往队里添，
     * 厨房等得久客人攒到一起结账。前厅收银口按店员数算，
     * 现金占比越高找零越慢、每单结得越久。 */
    var counterOrders = flow.dineOrders + flow.pickupOrders;
    var staff = flow.staff != null ? flow.staff
      : ((typeof store.staff === 'number' && isFinite(store.staff) && store.staff > 0)
        ? Math.min(200, Math.round(store.staff)) : 12);
    view.cashiers = Math.max(1, Math.min(4, Math.round(staff / 7)));
    view.queue = Math.max(0, Math.round(
      flow.queuePeak * 0.32 +
      Math.max(0, counterOrders - view.seats * 2.2) / 18 +
      Math.max(0, (flow.kitchenWaitMin == null ? 10 : flow.kitchenWaitMin) - 10) * 0.25));
    var serviceMin = view.mix ? 0.5 + view.mix.cash * 0.01 : 0.6;
    view.waitMin = Math.max(0, Math.round(view.queue / view.cashiers * serviceMin));
    /* 退款退单率：先按厨房等待、口碑、等不及走掉的比例预
     * 计一截；外卖原账已了结的单够多时，外卖那截换成原账
     * 里已取消/丢失的比例、按外卖占比并进来，不拿外卖的
     * 退单率冒充全店的。 */
    var rating = (typeof store.rating === 'number' && isFinite(store.rating))
      ? _sco343Num(store.rating, 1, 5, 4.2) : 4.2;
    var abandonRate = flow.orders > 0 ? flow.abandon / flow.orders : 0;
    var derivedRefund = _sco343Num(
      0.8 + Math.max(0, (flow.kitchenWaitMin == null ? 10 : flow.kitchenWaitMin) - 9) * 0.18 +
      Math.max(0, 4.3 - rating) * 1.8 + abandonRate * 6, 0.3, 8, 1);
    var real = _sco343RealRefund(store);
    if (real.known) {
      view.refundFromReal = true;
      var dShare = flow.deliveryPct / 100;
      view.refundPct = Math.round(_sco343Num(
        derivedRefund * (1 - dShare) + real.refundPct * dShare, 0, 12, derivedRefund) * 10) / 10;
      view.sourceText = '退单外卖那截按这家店已了结的 ' + real.finished +
        ' 单外卖算、其余按厨房等待和口碑预计';
    } else {
      view.refundPct = Math.round(derivedRefund * 10) / 10;
      view.sourceText = '退单先按厨房等待、口碑和等不及走掉的单预计';
    }
    view.refundOrders = Math.round(flow.orders * view.refundPct / 100);
    view.refundAmount = Math.round(view.revenue * view.refundPct / 100);
    view.slowScore = Math.round(_sco343Num(
      view.waitMin * 6 + view.queue * 1.2 + view.refundPct * 8, 0, 100, 0));
  }
  view.slowLabel = _sco343SlowLabel(view);
  var st = _sco343Peek();
  var activeRound = _sco343RoundFor(st, store.id, today);
  view.activeRound = !!activeRound;
  view.activeKind = activeRound ? activeRound.kind : '';
  view.pending = !!_sco343PendingFor(st, store.id, today);
  STORECHECKOUT343_KINDS.forEach(function (k) {
    var a = view.actions[k.key], kp = P[k.key];
    a.cooldownUntil = (st && st.cooldowns[String(store.id)])
      ? Math.round(_sco343Num(st.cooldowns[String(store.id)][k.key], 0, 100000, 0)) : 0;
    if (st) st.rounds.forEach(function (r) {
      if (a.startDay < r.endDay && r.startDay < a.endDay) a.concurrent++;
    });
    a.cost = Math.min(kp.costCap, kp.costBase + view.seats * kp.costPerSeat);
    if (view.known) {
      a.bonus = Math.round(Math.min(kp.bonusCap,
        kp.bonusBase + view.slowScore * kp.bonusSlope) * 10000) / 10000;
      a.waitAfter = Math.max(0, Math.round(view.waitMin * kp.waitKeep));
      a.queueAfter = Math.max(0, Math.round(view.queue * kp.waitKeep));
      a.refundAfter = Math.round(view.refundPct * kp.refundKeep * 10) / 10;
    }
    a.bonusPct = Math.round(a.bonus * 1000) / 10;
    var slowEnough = view.known && (view.waitMin >= kp.waitLine ||
      view.queue >= kp.queueLine || view.refundPct >= kp.refundLine);
    if (view.activeRound) {
      a.why = _sco343KindName(view.activeKind) + '已经办着了，这几天先把这一轮用完，不用再安排。';
    } else if (view.pending) {
      a.why = '已经安排好了，' + _sco343Date(today + 1) + '起就管用，这几天先等着。';
    } else if (a.cooldownUntil > today) {
      a.why = '上一轮' + k.name + '刚办完，先缓一缓，' + _sco343Date(a.cooldownUntil) +
        '之后再看要不要办。';
    } else if (!view.known) {
      a.why = '这家店结账排队和退单的账暂缺，先等营收和订单记进来再看要不要' + k.name + '，不凭空花钱。';
    } else if (view.idle) {
      a.why = '这家店眼下生意淡、日营收约 ' + _sco343Money(view.revenue) +
        '，结账的单还少，先把客人招回来，' + k.name + '这笔钱等单子多了再花。';
    } else if (!slowEnough && k.key === 'cashier') {
      a.why = '高峰结账约排 ' + view.queue + ' 人、等约 ' + view.waitMin +
        ' 分钟，退款退单率约 ' + view.refundPct + '%，收银台还跟得上，眼下加派是白花钱。';
    } else if (!slowEnough) {
      a.why = '高峰结账约排 ' + view.queue + ' 人、等约 ' + view.waitMin +
        ' 分钟，还没排到要摆自助结账机' +
        (view.actions.cashier.can || view.waitMin >= P.cashier.waitLine ||
          view.queue >= P.cashier.queueLine || view.refundPct >= P.cashier.refundLine
          ? '，先加派收银就够了。' : '，眼下上自助结账是白花钱。');
    } else if (a.concurrent >= P.maxStores) {
      a.why = '这几天已经有三家店加派着收银或上着自助结账了，人手和机器分不过来，先紧着排得最久的那几家。';
    } else a.can = true;
  });
  view.concurrent = Math.max(view.actions.cashier.concurrent, view.actions.self.concurrent);
  return view;
}
/* 结账排得最久的营业店（只读）：等得越久、排得越长排越前。 */
function storeCheckout343Busiest(day) {
  return _sco343Stores().filter(_sco343Open)
    .map(function (s) { return storeCheckout343View(s, day); })
    .sort(function (a, b) {
      var aw = a.waitMin == null ? -1 : a.waitMin;
      var bw = b.waitMin == null ? -1 : b.waitMin;
      var aq = a.queue == null ? -1 : a.queue;
      var bq = b.queue == null ? -1 : b.queue;
      return (bw - aw) || (bq - aq);
    });
}
/* 办着的那轮增量（只摆数、不进账）：没办、日子不对、店没
 * 营业恒 0。 */
function storeCheckout343Bonus(storeOrId, day) {
  var st = _sco343Peek();
  if (!st) return 0;
  var store = _sco343ResolveStore(storeOrId);
  if (!store || _sco343BadId(store.id) || !_sco343Open(store)) return 0;
  var d = (day == null) ? _sco343Day() : Math.round(_sco343Num(day, 0, 100000, _sco343Day()));
  var round = _sco343RoundFor(st, store.id, d);
  if (!round) return 0;
  return Math.max(0, Math.min(STORECHECKOUT343_PARAMS[round.kind].bonusCap, round.bonus));
}
/* 因果单一出口：加派收银/自助结账只从这里多带一截来客，
 * 单独至多多 0.5/0.7 个百分点，且与打包台、帮厨、补货、
 * 差评回访、设备食安、配送合起来至多多 2%，与宏观形势合
 * 起来至多多一成。没办恒为 1（且不读那五个既有出口，开局
 * 零变化）；那几截已经把客人带满时，这里一截不多带。向下
 * 取四位小数，免得四舍五入顶过上限。 */
function storeCheckout343TrafficFactor(storeOrId, day) {
  var bonus = storeCheckout343Bonus(storeOrId, day);
  if (!(bonus > 0)) return 1;
  var store = _sco343ResolveStore(storeOrId);
  var d = (day == null) ? _sco343Day() : Math.round(_sco343Num(day, 0, 100000, _sco343Day()));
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
  try {
    if (typeof orderReview336TrafficFactor === 'function') {
      var reviewF = +orderReview336TrafficFactor(store, d);
      if (isFinite(reviewF) && reviewF > 0) others *= reviewF;
    }
  } catch (e) {}
  try {
    if (typeof equipSafe339TrafficFactor === 'function') {
      var safeF = +equipSafe339TrafficFactor(store, d);
      if (isFinite(safeF) && safeF > 0) others *= safeF;
    }
  } catch (e) {}
  try {
    if (typeof delivery342TrafficFactor === 'function') {
      var deliveryF = +delivery342TrafficFactor(store, d);
      if (isFinite(deliveryF) && deliveryF > 0) others *= deliveryF;
    }
  } catch (e) {}
  var cap = (1 + STORECHECKOUT343_PARAMS.sharedCap) / others - 1;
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
function _sco343Gate(fee, opts, what) {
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
    msg: (gate.reason || '这件大事须你亲手拍板') + '。' + what + '要花 ' + _sco343Money(fee) + '，没确认之前一分钱不动。',
  };
}
function _sco343GateRollback(opts) {
  try { if (typeof governanceMajorGateRollback === 'function') governanceMajorGateRollback(opts); } catch (e) {}
}
function _sco343GateCommit(opts) {
  try { if (typeof governanceMajorGateCommit === 'function') governanceMajorGateCommit(opts); } catch (e) {}
}
function _sco343Opts(opts) {
  return (opts && typeof opts === 'object' && !Array.isArray(opts)) ? opts : {};
}
/* 老板亲手安排一轮：先核够不够格与重复，全过了才真扣钱、
 * 才落键；拒绝时一分不动。明天起管用，管四到十四天。 */
function storeCheckout343Arrange(storeId, kind, opts) {
  opts = _sco343Opts(opts);
  if (!_sco343KindOk(kind)) {
    return { ok: false, reason: 'none', msg: '没找着这种办法，先看各店结账排得久不久再安排。' };
  }
  var view = storeCheckout343View(storeId);
  var a = view.actions[kind];
  if (!a.can) return { ok: false, reason: 'blocked', msg: a.why, view: view };
  var what = '给' + view.store.name + a.name;
  var blocked = _sco343Gate(a.cost, opts, what);
  if (blocked) { blocked.view = view; return blocked; }
  var why = kind === 'cashier'
    ? '加派收银：' + view.store.name + '高峰结账约排 ' + view.queue +
      ' 人、等约 ' + view.waitMin + ' 分钟，退款退单率约 ' + view.refundPct +
      '%，高峰时段多开一个收银口专人守着，管四天'
    : '上自助结账：' + view.store.name + '高峰结账约排 ' + view.queue +
      ' 人、等约 ' + view.waitMin + ' 分钟，退款退单率约 ' + view.refundPct +
      '%，摆两台自助结账机客人自己扫码付钱，管十四天';
  var paid = false;
  try {
    paid = !!(typeof GAME !== 'undefined' && GAME.mut && GAME.mut.money &&
      typeof GAME.mut.money.spend === 'function' &&
      GAME.mut.money.spend(a.cost, why,
        { acct: 'misc',
          bizRef: { type: 'storecheckout343', id: String(view.store.id) }, memo: why }));
  } catch (e) { paid = false; }
  if (!paid) {
    _sco343GateRollback(opts);
    return { ok: false, reason: 'cash', view: view,
      msg: '现金不够，这轮' + a.name + '先放一放，店里先把高峰结账的人手排扎实。' };
  }
  _sco343GateCommit(opts);
  var st = _sco343Ensure();
  var round = { id: 'sco343-' + (++st.seq), kind: kind, storeId: view.store.id,
    storeName: String(view.store.name || '门店'), day: view.today,
    startDay: a.startDay, endDay: a.endDay, cost: a.cost, bonus: a.bonus,
    waitMin: view.waitMin, queue: view.queue, refundPct: view.refundPct,
    endedLogged: false };
  st.rounds.unshift(round);
  while (st.rounds.length > STORECHECKOUT343_PARAMS.roundCap) {
    var endedIx = -1;
    for (var ri = st.rounds.length - 1; ri >= 0; ri--) {
      if (st.rounds[ri].endDay <= view.today) { endedIx = ri; break; }
    }
    if (endedIx < 0) break;
    st.rounds.splice(endedIx, 1);
  }
  if (!st.cooldowns[String(view.store.id)]) {
    st.cooldowns[String(view.store.id)] = { cashier: 0, self: 0 };
  }
  st.cooldowns[String(view.store.id)][kind] =
    a.endDay + STORECHECKOUT343_PARAMS[kind].cooldownDays;
  if (kind === 'cashier') st.stats.cashier += 1; else st.stats.self += 1;
  st.stats.spent += a.cost;
  var text = view.store.name + '高峰结账约排 ' + view.queue + ' 人、等约 ' +
    view.waitMin + ' 分钟，退款退单率约 ' + view.refundPct + '%（约 ' +
    view.refundOrders + ' 单、' + _sco343Money(view.refundAmount) + '），老板' +
    (kind === 'cashier'
      ? '安排了加派收银：高峰时段多开一个收银口专人守着'
      : '上了自助结账：摆两台自助结账机，客人自己扫码付钱') +
    '，花了 ' + _sco343Money(a.cost) + '。' + _sco343Date(a.startDay) +
    '起高峰结账约等 ' + a.waitAfter + ' 分钟、排约 ' + a.queueAfter +
    ' 人，退单率约降到 ' + a.refundAfter +
    '%，结账顺了客人愿意再来，来客约多 ' + a.bonusPct +
    '%（与打包台、帮厨、回访、设备食安、配送合起来至多多 2%），管到' +
    _sco343Date(a.endDay - 1) + '。';
  _sco343Log(st, view.today, text);
  _sco343Msg = '✔ ' + text;
  return { ok: true, round: round, cost: a.cost, bonus: a.bonus, msg: _sco343Msg };
}
function storeCheckout343AddCashier(storeId, opts) { return storeCheckout343Arrange(storeId, 'cashier', opts); }
function storeCheckout343SelfCheckout(storeId, opts) { return storeCheckout343Arrange(storeId, 'self', opts); }
/* 日界：把办完的轮次补记一笔。没办过不建状态、不落键；重
 * 复调、跳天调都只记一次。 */
function storeCheckout343Tick(day) {
  if (!_sco343HasState()) return { ended: 0 };
  var st = _sco343Ensure();
  if (!st) return { ended: 0 };
  var today = (day == null) ? _sco343Day()
    : Math.min(_sco343Day(), Math.round(_sco343Num(day, 0, 100000, _sco343Day())));
  var ended = 0;
  st.rounds.forEach(function (r) {
    if (!r.endedLogged && r.endDay <= today) {
      r.endedLogged = true;
      ended++;
      _sco343Log(st, r.endDay, r.storeName + '的' + _sco343KindName(r.kind) + '到' +
        _sco343Date(r.endDay - 1) + '就办完了，收银回到平常的样子，结账排队再看这几天的单。');
    }
  });
  if (today > st.lastTickDay) st.lastTickDay = today;
  return { ended: ended };
}

/* ---------- 总部总览卡：各店收银结算 + 两个亲手动作 ---------- */
function _sco343Pill(v) {
  if (!v.known) return { cls: 'storecheckout-pill storecheckout-mid', mark: '■', label: '结算暂缺' };
  if (v.slowLabel === '结账排长队') return { cls: 'storecheckout-pill storecheckout-warn', mark: '▲', label: '结账排长队' };
  if (v.slowLabel === '结账偏慢') return { cls: 'storecheckout-pill storecheckout-mid', mark: '▲', label: '结账偏慢' };
  return { cls: 'storecheckout-pill storecheckout-good', mark: '●', label: '结账顺畅' };
}
function storeCheckout343CardHTML() {
  storeCheckout343Tick();
  var stores = _sco343Stores().filter(_sco343Open);
  var h = '<style>' +
    '.storecheckout{font-size:13px;line-height:1.55}' +
    '.storecheckout-note{opacity:.82;margin:4px 0}' +
    '.storecheckout-msg{margin:6px 0;padding:8px 10px;border:1px solid rgba(128,128,128,.45);border-radius:8px}' +
    '.storecheckout-row{padding:8px 0;border-top:1px solid rgba(128,128,128,.28)}' +
    '.storecheckout-line{display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap;margin:2px 0}' +
    '.storecheckout-pill{display:inline-block;padding:1px 8px;border:1px solid currentColor;border-radius:999px;font-size:12px}' +
    '.storecheckout-good{color:#2e7d4f}.storecheckout-mid{color:#9a6b12}.storecheckout-warn{color:#b3372c}' +
    '.storecheckout-go{min-height:44px;margin:4px 6px 4px 0;padding:8px 14px;cursor:pointer}' +
    '.storecheckout-log{margin-top:8px;border-top:1px solid rgba(128,128,128,.28);padding-top:6px}' +
    '</style>';
  h += '<div class="storecheckout">';
  h += '<div class="storecheckout-note">看看每家店结账顺不顺：客人扫码、刷卡、现金、' +
    '储值各占多少，高峰结账排多少人等几分钟，退款退单率多少，哪家账暂缺就明说暂缺。' +
    '排得久的店可以加派收银管四天，排得更厉害的店可以上自助结账管十四天，结账顺了' +
    '客人愿意再来，来客约多一截（至多多 0.7%，与打包台、帮厨、回访、设备食安、配送' +
    '合起来至多多 2%）。</div>';
  if (_sco343Msg) h += '<div class="storecheckout-msg" role="status" aria-live="polite">' + _sco343Esc(_sco343Msg) + '</div>';
  if (!stores.length) {
    h += '<div class="storecheckout-note">眼下没有营业中的门店，收银台没单可结，等门店开起来再看。</div></div>';
    return h;
  }
  var views = stores.map(function (s) { return storeCheckout343View(s); });
  var worst = storeCheckout343Busiest()[0];
  h += '<div class="storecheckout-note">' + _sco343Esc(worst.dateText) + ' · 眼下结账排得最久的是' +
    _sco343Esc(worst.store.name) + '：' +
    (worst.known
      ? '高峰约排 ' + worst.queue + ' 人、等约 ' + worst.waitMin +
        ' 分钟，退款退单率约 ' + worst.refundPct + '%（' + _sco343Esc(worst.slowLabel) + '）。'
      : '结账排队和退单的账暂缺。') + '</div>';
  views.forEach(function (v) {
    var pill = _sco343Pill(v);
    h += '<div class="storecheckout-row">' +
      '<div class="storecheckout-line"><span><b>' + _sco343Esc(v.store.name) + '</b></span>' +
      '<span><span class="' + pill.cls + '">' + pill.mark + ' ' + _sco343Esc(pill.label) + '</span> <b>' +
      (v.known
        ? '高峰约排 ' + v.queue + ' 人 · 等约 ' + v.waitMin + ' 分钟'
        : '收银结算暂缺') +
      '</b></span></div>';
    if (v.known) {
      h += '<div class="storecheckout-line"><span>' +
        (v.mixKnown
          ? '扫码约 ' + v.mix.scan + '% · 刷卡约 ' + v.mix.card +
            '% · 现金约 ' + v.mix.cash + '% · 储值约 ' + v.mix.stored + '%'
          : '结账方式构成暂缺（会员储值账还没记进来）') +
        '</span></div>' +
        '<div class="storecheckout-line"><span>今天约 ' + v.orders + ' 单、客单约 ' +
        _sco343Money(v.ticket) + '（堂食约 ' + v.dinePct + '%、自取约 ' + v.pickupPct +
        '%、外卖约 ' + v.deliveryPct + '%） · 退款退单率约 ' + v.refundPct +
        '%、约 ' + v.refundOrders + ' 单、' + _sco343Money(v.refundAmount) +
        '</span></div>' +
        '<div class="storecheckout-note">' + _sco343Esc(v.sourceText) + '；高峰收银口 ' +
        v.cashiers + ' 个' +
        (v.kitchenWaitMin != null
          ? '，厨房出餐约等 ' + v.kitchenWaitMin + ' 分钟'
          : '，厨房等待的账暂缺') +
        (v.mixKnown
          ? '；全公司会员储值余额约 ' + _sco343Money(v.storedBalance)
          : '') + '。</div>';
    } else {
      h += '<div class="storecheckout-note">这家店结账排队和退单的账暂缺，先等营收和订单记进来再看，不摆假数。</div>';
    }
    STORECHECKOUT343_KINDS.forEach(function (k) {
      var a = v.actions[k.key];
      if (a.can) {
        h += '<div class="storecheckout-line"><span>' + _sco343Esc(_sco343Date(a.startDay)) +
          '起高峰结账约等 ' + a.waitAfter + ' 分钟、排约 ' + a.queueAfter +
          ' 人，退单率约降到 ' + a.refundAfter + '%，客人愿意再来，来客约多</span><b>' +
          a.bonusPct + '%</b></div>' +
          '<button class="actBtn storecheckout-go" style="min-height:44px" onclick="storeCheckout343Act(\'' +
          _sco343Esc(String(v.store.id)).replace(/'/g, '') + '\',\'' + k.key + '\')">' +
          _sco343Esc(k.name) + ' · ' + _sco343Money(a.cost) + '</button>';
      } else {
        h += '<div class="storecheckout-note">' + _sco343Esc(k.name) + '：' + _sco343Esc(a.why) + '</div>';
      }
    });
    h += '</div>';
  });
  var st = _sco343Peek();
  if (st && st.log.length) {
    h += '<div class="storecheckout-log">';
    st.log.slice(0, 4).forEach(function (e) {
      h += '<div class="storecheckout-note">' + _sco343Esc(e.text) + '</div>';
    });
    h += '</div>';
  }
  h += '</div>';
  return h;
}
function storeCheckout343Refresh() {
  try {
    var box = (typeof document !== 'undefined') ? document.getElementById('storecheckout343Box') : null;
    if (box) box.innerHTML = storeCheckout343CardHTML();
  } catch (e) {}
}
function storeCheckout343Act(storeId, kind) {
  var r = storeCheckout343Arrange(storeId, kind, {});
  if (r && r.needFounderConfirm) {
    var yes = false;
    try { yes = typeof confirm === 'function' && !!confirm(r.msg + '\n确认要办吗？'); } catch (e) {}
    if (yes) r = storeCheckout343Arrange(storeId, kind, { founderConfirmed: true });
  }
  if (!r.ok) _sco343Msg = r.msg;
  storeCheckout343Refresh();
  return r;
}
function storeCheckout343Mount(el) {
  if (!el || typeof document === 'undefined') return false;
  var card = document.createElement('div');
  card.className = 'miniCard glass';
  card.style.marginBottom = '12px';
  card.innerHTML = '<h4>收银结算</h4><div id="storecheckout343Box">' + storeCheckout343CardHTML() + '</div>';
  el.appendChild(card);
  return true;
}
