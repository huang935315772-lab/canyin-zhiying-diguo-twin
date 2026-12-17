/* ================= 门店配送时效（sandbox/store-delivery-ops.js）v3.42 =================
 * 门店经营模拟主线：在外卖订单/配送台账、v3.28 订单流、
 * v3.31 厨房队列之上，把每家店的外卖送得快不快摆到总部
 * 总览上，再给老板两个亲手能办的动作，不另造一本账：
 *   ① 每店配送时效只读现账现算：外卖单量占比与单量读订单
 *      流现账（storeOrderView 的外卖占比/档口），平均送达
 *      分钟、准时率、超时单先读这家店已送到的外卖单原账
 *      （GAME.state.delivery.orders 的下单/签收时刻与预计
 *      送达，只读原账、不调 delivState，免得只看一眼就替
 *      人家把骑手和范围建出来）；送到的单太少时按厨房压
 *      单等待（kitchen331View，读不到退订单流的出餐等待）
 *      + 配送范围远近 + 天气（SIM.weatherFactor，读得到才
 *      用，雨天路上慢一截）确定性演算，同样的一天同样的
 *      店读数每次一样。超时预计赔付按现行一单赔 ¥10 算
 *      （配送中心时效页同口径）。外卖账和营收账都没有的
 *      店明说暂缺、不摆假数。只看不落键、不动钱，开局零
 *      变化；
 *   ② 老板亲手两动作：外卖送得慢的店高峰加派骑手（高峰
 *      时段多两名骑手守着这家店，管四天），慢得更厉害的
 *      店开专送小队（几名骑手只跑这家店的单、门槛更高，
 *      管七天），都真扣钱、明天起管用。送得还稳、生意太
 *      淡的闲店、已经办着、刚办完还在歇、现金不够、店没
 *      营业、外卖账暂缺，都拒绝且一分不动、不落键；同一
 *      家店同一时间只办一轮，全公司同时至多三家，办完歇
 *      一阵才能再办，防连点刷来客。大额走与其它部门同一
 *      道核对门；
 *   ③ 因果单一出口：两动作的好处本质是外卖送得准、老客
 *      更愿意再点、差评少一截，数值只经
 *      delivery342TrafficFactor 一处进账，加派骑手单独至
 *      多多 0.5 个百分点、专送小队单独至多多 0.7 个百分
 *      点；算好处时先看打包台、帮厨补货、差评回访、设备
 *      食安已经多带了多少（读 storeOrderTrafficFactor、
 *      kitchen331TrafficFactor、orderReview336TrafficFactor、
 *      equipSafe339TrafficFactor 四个既有出口的返回值），
 *      只补到合起来至多多 2% 为止，与宏观形势合起来至多
 *      多一成，同一批客人不重复算。没办恒为 1、且不去读
 *      那四个出口，开局与旧版逐位一致。钱只经
 *      GAME.mut.money.spend 真扣一次。既有出口都不读本文
 *      件，无互调绕圈；不往营收、复购率、评分别处再记一
 *      笔。
 * 状态挂 GAME.state.cross.delivery342（随全量克隆进存档，
 * 格式仍为 1），只在真办成后才建；旧档没有这一格照常打
 * 开。好处只认本文件真扣钱记下的轮次：清洗时轮次号须是
 * 本文件发的样子、花费至少够这一轮的起步价、开办日不许
 * 排到明天以后、安排日须是开办日前一天，管几天写死不随
 * 坏档拉长，自报状态零成本白拿好处一律清掉。文案只写游
 * 戏世界里的事（哪家店外卖慢、骑手不够、花多少钱、哪天
 * 起管用）。
 * 集成（集成组）：
 *   - 拼入顺序：排在 store-equipsafe-ops.js 之后（只读外
 *     卖原账/订单流/厨房压单/天气与四个既有来客出口，任
 *     一没拼入也不报错、账缺明说暂缺）；
 *   - 总部总览（hq.js secHQ 总览段，equipSafe339Mount 那
 *     一行旁）加一行：
 *       if (typeof delivery342Mount === 'function') delivery342Mount(B);
 *   - 日界（sim.js，equipSafe339Tick 那一行旁）加一行：
 *       try { if (typeof delivery342Tick === 'function') delivery342Tick(day); } catch (e) {}
 *     不调也不丢账，打开牌子会把办完的日子补记；
 *   - 读档（save.js，equipsafe339 那一行旁）加一行：
 *       try { if (typeof delivery342Restore === 'function') delivery342Restore(g && g.cross ? _saveClone(g.cross.delivery342) : undefined); else _saveForceSubkey(GAME.state.cross, g && g.cross, 'delivery342'); } catch (e) { notePartial('domain:cross:restore-threw'); }
 *   - 来客影响只接一处：storeops/storeops.js 的
 *     storeOpsTrafficFactor 里、设备食安
 *     equipSafe339TrafficFactor 那一行之后（同一段 try
 *     内或紧随其后）加
 *       try { if (typeof delivery342TrafficFactor === 'function') { var _dvF = delivery342TrafficFactor(store, d); if (typeof _dvF === 'number' && isFinite(_dvF) && _dvF > 0) f *= _dvF; } } catch (e) {}
 *     不要再叠一层上限（本文件已与打包台/帮厨/补货/回访/
 *     设备食安合算至多多 2%、与宏观合算至多多一成），也
 *     不要再往厨房、评价或设备食安出口里合并一遍——加派
 *     骑手与专送小队的好处只从这一处进来，乘两次就是双
 *     计。不要接到营收、复购率或评分的别处。
 * 函数名查重：delivery342 / DELIVERY342 / _dv342 前缀在
 * sandbox 内无重名（2026-12-16 grep 核过）。 */
var DELIVERY342_PARAMS = {
  maxStores: 3,          /* 全公司同时至多三家店办着 */
  sharedCap: 0.02,       /* 与打包台/帮厨/补货/回访/设备食安合起来至多多 2% */
  idleRevenue: 1500,     /* 日营收低于这条线算闲店，先别花这笔钱 */
  latePayPerOrder: 10,   /* 超时一单赔顾客 ¥10，与配送中心时效页同口径 */
  peak: {
    days: 4, cooldownDays: 6, bonusCap: 0.005,
    onTimeLine: 92,      /* 准时率低于这条线算送得慢 */
    avgLine: 38,         /* 或平均送达慢到这分钟 */
    lateLine: 5,         /* 或超时单到这么多 */
    costBase: 1200, costPerSeat: 6, costCap: 5000,
    bonusBase: 0.0015, bonusSlope: 0.00006,
    avgGain: 4,          /* 办了平均送达约快几分钟（只摆数） */
  },
  dedicated: {
    days: 7, cooldownDays: 10, bonusCap: 0.007,
    onTimeLine: 82,      /* 门槛更高：准时率跌到这条线下 */
    avgLine: 44,         /* 或平均送达慢到这分钟 */
    lateLine: 18,        /* 或超时单堆到这么多 */
    costBase: 3200, costPerSeat: 14, costCap: 12000,
    bonusBase: 0.0025, bonusSlope: 0.00007,
    avgGain: 7,
  },
  roundCap: 60, logCap: 40,
};
var DELIVERY342_KINDS = [
  { key: 'peak', name: '高峰加派骑手' },
  { key: 'dedicated', name: '开专送小队' },
];
var _dv342Msg = '';
function _dv342Num(v, lo, hi, dft) {
  var n = +v;
  if (!isFinite(n)) return dft;
  return Math.max(lo, Math.min(hi, n));
}
function _dv342BadId(id) {
  return id == null || id === '' || id === '__proto__' || id === 'constructor' || id === 'prototype';
}
function _dv342Day() {
  try { return Math.floor(GAME.state.time.day); } catch (e) {}
  try { return (typeof gDay !== 'undefined' && isFinite(+gDay)) ? Math.floor(+gDay) : 214; } catch (e) { return 214; }
}
function _dv342Date(day) {
  try { if (typeof fmtDate === 'function') return fmtDate(day); } catch (e) {}
  var dt = new Date(2026, 4, 4 + (Math.round(day) - 1)); /* 开业那天是 2026年5月4日 */
  return dt.getFullYear() + '年' + (dt.getMonth() + 1) + '月' + dt.getDate() + '日';
}
function _dv342Money(n) { return '¥' + Math.round(n || 0).toLocaleString('zh-CN'); }
function _dv342Esc(s) {
  return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;')
    .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
function _dv342Stores() {
  try {
    var list = (typeof GAME !== 'undefined' && GAME.state && GAME.state.stores) ? GAME.state.stores.list : null;
    return Array.isArray(list) ? list.filter(function (s) { return s && !_dv342BadId(s.id); }) : [];
  } catch (e) { return []; }
}
function _dv342StoreById(id) {
  var found = null;
  _dv342Stores().forEach(function (s) { if (String(s.id) === String(id)) found = s; });
  return found;
}
/* 直传门店对象也只认真实名单里那一家：名单上没有的假店
 * 对象一律当没找到，假店自带的营收单量不算数、不花钱。 */
function _dv342ResolveStore(storeOrId) {
  if (storeOrId && typeof storeOrId === 'object') {
    return _dv342BadId(storeOrId.id) ? null : _dv342StoreById(storeOrId.id);
  }
  return _dv342StoreById(storeOrId);
}
function _dv342Open(store) { return !!store && (!store.status || store.status === '营业中'); }
function _dv342Seats(store) {
  return (store && typeof store.seats === 'number' && isFinite(store.seats) && store.seats > 0)
    ? Math.min(1000, Math.floor(store.seats)) : 60;
}
function _dv342KindOk(k) {
  return DELIVERY342_KINDS.some(function (x) { return x.key === k; });
}
function _dv342KindName(k) {
  var found = '';
  DELIVERY342_KINDS.forEach(function (x) { if (x.key === k) found = x.name; });
  return found;
}

/* ---------- 外卖原账：只读不建账 ---------- */
/* 只读 GAME.state.delivery 原账，不调 delivState——那会替
 * 人家把骑手、配送范围建出来，只看一眼不该动账。账不在
 * 就明说暂缺。 */
function _dv342Ledger() {
  var st = null;
  try {
    st = (typeof GAME !== 'undefined' && GAME.state) ? GAME.state.delivery : null;
  } catch (e) { st = null; }
  if (!st || typeof st !== 'object' || Array.isArray(st)) return null;
  return st;
}
function _dv342NowAbs(today) {
  try {
    var t = GAME.state.time;
    if (t && isFinite(+t.day) && isFinite(+t.min)) return Math.floor(+t.day) * 1440 + Math.floor(+t.min);
  } catch (e) {}
  return today * 1440 + 630;
}
/* 这家店外卖单原账：已送到的平均用了几分钟、几单准时几单
 * 超时、已经赔了多少；还在路上的有几单已经超了预计。 */
function _dv342RealOrders(store, today) {
  var led = _dv342Ledger();
  var out = { known: false, signed: 0, active: 0, avgMin: null, onTimePct: null,
    late: 0, activeLate: 0, paidComp: 0, riders: null, ridersIdle: null, radiusKm: null };
  if (!led) return out;
  var nowAbs = _dv342NowAbs(today);
  var elapsedSum = 0, onTime = 0;
  (Array.isArray(led.orders) ? led.orders : []).forEach(function (o) {
    if (!o || typeof o !== 'object' || String(o.storeId) !== String(store.id)) return;
    if (o.type === 'pickup') return; /* 自取单不算配送 */
    var tl = (o.timeline && typeof o.timeline === 'object') ? o.timeline : {};
    var eta = (typeof o.etaMin === 'number' && isFinite(o.etaMin) && o.etaMin > 0)
      ? Math.min(240, o.etaMin) : null;
    if (o.state === 'signed' && isFinite(+tl.placed) && isFinite(+tl.signed)) {
      var elapsed = Math.round(_dv342Num(+tl.signed - +tl.placed, 1, 240, 30));
      out.signed++;
      elapsedSum += elapsed;
      if (eta != null && elapsed > eta) out.late++; else onTime++;
      var comp = (o.cost && typeof o.cost === 'object') ? +o.cost.compensation : NaN;
      if (isFinite(comp) && comp > 0) out.paidComp += Math.min(10000, comp);
    } else if (['placed', 'accepted', 'cooking', 'ready', 'dispatched', 'picked', 'delivering'].indexOf(o.state) >= 0) {
      out.active++;
      if (eta != null && isFinite(+tl.placed) && nowAbs - (+tl.placed) > eta) out.activeLate++;
    }
  });
  if (out.signed > 0) {
    out.known = true;
    out.avgMin = Math.round(elapsedSum / out.signed);
    out.onTimePct = Math.round(onTime / out.signed * 100);
  }
  if (Array.isArray(led.riders)) {
    var mine = led.riders.filter(function (r) {
      return r && typeof r === 'object' && String(r.storeId) === String(store.id);
    });
    if (mine.length) {
      out.riders = Math.min(10000, mine.length);
      out.ridersIdle = mine.filter(function (r) { return r.status === 'idle'; }).length;
    }
  }
  (Array.isArray(led.zones) ? led.zones : []).forEach(function (z) {
    if (z && String(z.storeId) === String(store.id) &&
        typeof z.radiusKm === 'number' && isFinite(z.radiusKm) && z.radiusKm > 0) {
      out.radiusKm = Math.round(Math.min(15, z.radiusKm) * 10) / 10;
    }
  });
  out.paidComp = Math.min(1000000, Math.round(out.paidComp));
  return out;
}
/* 订单流/厨房压单现账：读得到才用，读不到返回 null 明说。 */
function _dv342Flow(store, today) {
  var flow = null;
  try {
    if (typeof storeOrderView === 'function') {
      var v = storeOrderView(store, today);
      if (v && typeof v.deliveryPct === 'number') {
        flow = { deliveryPct: Math.round(_dv342Num(v.deliveryPct, 0, 100, 0)),
          deliveryOrders: Math.max(0, Math.round(_dv342Num(v.deliveryOrders, 0, 100000, 0))),
          orders: Math.max(0, Math.round(_dv342Num(v.orders, 0, 100000, 0))),
          kitchenQueue: (typeof v.kitchenQueue === 'number')
            ? Math.round(_dv342Num(v.kitchenQueue, 0, 1000, 0)) : null,
          waitMin: (typeof v.waitMin === 'number')
            ? Math.round(_dv342Num(v.waitMin, 0, 120, 0)) : null };
      }
    }
  } catch (e) { flow = null; }
  try {
    if (typeof kitchen331View === 'function') {
      var k = kitchen331View(store, today);
      if (k && typeof k.waitMin === 'number') {
        if (!flow) flow = { deliveryPct: null, deliveryOrders: null, orders: null,
          kitchenQueue: null, waitMin: null };
        flow.kitchenQueue = Math.round(_dv342Num(k.kitchenQueue, 0, 1000, 0));
        flow.waitMin = Math.round(_dv342Num(k.waitMin, 0, 120, 0));
      }
    }
  } catch (e) {}
  return flow;
}
/* 天气：读得到才算，雨天路上慢。读不到明说暂缺、不编。 */
function _dv342Weather(today) {
  try {
    if (typeof SIM !== 'undefined' && SIM && typeof SIM.weatherFactor === 'function') {
      var wf = +SIM.weatherFactor(today);
      if (isFinite(wf) && wf > 0) {
        if (wf < 0.8) return { known: true, slowMin: 6, text: '今天雨大路滑，骑手路上要多花几分钟' };
        if (wf < 0.92) return { known: true, slowMin: 3, text: '今天有雨，骑手路上慢一截' };
        return { known: true, slowMin: 0, text: '今天天气不拖后腿' };
      }
    }
  } catch (e) {}
  return { known: false, slowMin: 0, text: '今天天气的账暂缺，路上快慢先不算天气那截' };
}

/* ---------- 状态：挂 cross.delivery342，懒种子、坏档清洗 ---------- */
function _dv342HasState() {
  try { return !!(typeof GAME !== 'undefined' && GAME.state && GAME.state.cross && GAME.state.cross.delivery342 && typeof GAME.state.cross.delivery342 === 'object' && !Array.isArray(GAME.state.cross.delivery342)); } catch (e) { return false; }
}
function _dv342Blank(today) {
  return { v: 1, seq: 0, lastTickDay: today, rounds: [], cooldowns: {},
    stats: { peak: 0, dedicated: 0, spent: 0 }, log: [] };
}
function _dv342StoreKeyOk(k) {
  if (_dv342BadId(k)) return false;
  var list = _dv342Stores();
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
function _dv342Clean(st) {
  if (!st || typeof st !== 'object' || Array.isArray(st)) return null;
  var P = DELIVERY342_PARAMS, today = _dv342Day();
  st.v = 1;
  st.seq = Math.round(_dv342Num(st.seq, 0, 1000000, 0));
  st.lastTickDay = Math.min(today, Math.round(_dv342Num(st.lastTickDay, 0, 100000, today)));
  var seen = Object.create(null), rounds = [];
  (Array.isArray(st.rounds) ? st.rounds : []).forEach(function (r) {
    if (!r || typeof r !== 'object' || Array.isArray(r) || _dv342BadId(r.id) || seen[r.id]) return;
    if (!/^dv342-\d+$/.test(String(r.id))) return; /* 不是本文件发的轮次号，不算数 */
    if (!_dv342KindOk(r.kind)) return;
    if (!_dv342StoreKeyOk(r.storeId)) return; /* 名单上没有的店，轮次不算数、不占三家名额 */
    var kp = P[r.kind];
    if (!(+r.cost >= kp.costBase)) return; /* 没真花过钱不白给来客好处 */
    if (!isFinite(+r.startDay)) return;
    var startDay = Math.round(+r.startDay);
    if (startDay > today + 1) return; /* 真办的轮次明天就开，排更远的是自报的 */
    /* 早办完且已补记过的轮次不复活；还没补记的先留九十
     * 天，快进跳过几十天也要把办完那笔补上，记完再走。 */
    if (startDay < today - 60 - kp.days &&
        (r.endedLogged || startDay + kp.days < today - 90)) return;
    if (Math.round(_dv342Num(r.day, -1, 100000, -1)) !== startDay - 1) return;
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
      cost: Math.round(_dv342Num(r.cost, 0, kp.costCap, 0)),
      bonus: Math.round(_dv342Num(r.bonus, 0, kp.bonusCap, 0) * 10000) / 10000,
      avgMin: (r.avgMin == null || !isFinite(+r.avgMin)) ? null
        : Math.round(_dv342Num(r.avgMin, 0, 240, 0)),
      onTimePct: (r.onTimePct == null || !isFinite(+r.onTimePct)) ? null
        : Math.round(_dv342Num(r.onTimePct, 0, 100, 0)),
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
    var m = String(r.id).match(/^dv342-(\d+)$/);
    if (m) st.seq = Math.max(st.seq, Math.round(+m[1]) || 0);
  });
  var cooldowns = {};
  var rawC = (st.cooldowns && typeof st.cooldowns === 'object' && !Array.isArray(st.cooldowns)) ? st.cooldowns : {};
  Object.keys(rawC).forEach(function (k) { /* 假格子再多也不挤真冷却 */
    if (!_dv342StoreKeyOk(k)) return;
    var raw = (rawC[k] && typeof rawC[k] === 'object' && !Array.isArray(rawC[k])) ? rawC[k] : {};
    cooldowns[k] = {
      peak: Math.round(_dv342Num(raw.peak, 0, today + P.peak.days + P.peak.cooldownDays + 7, 0)),
      dedicated: Math.round(_dv342Num(raw.dedicated, 0, today + P.dedicated.days + P.dedicated.cooldownDays + 7, 0)),
    };
  });
  /* 冷却从轮次本身派生：坏档把冷却格子抹掉，也绕不过
   * 办完歇一阵——轮次还在，歇到哪天就还认哪天。 */
  st.rounds.forEach(function (r) {
    var key = String(r.storeId);
    if (!cooldowns[key]) cooldowns[key] = { peak: 0, dedicated: 0 };
    var until = r.endDay + P[r.kind].cooldownDays;
    if (until > cooldowns[key][r.kind]) cooldowns[key][r.kind] = until;
  });
  st.cooldowns = cooldowns;
  var stats = (st.stats && typeof st.stats === 'object' && !Array.isArray(st.stats)) ? st.stats : {};
  st.stats = {
    peak: Math.round(_dv342Num(stats.peak, 0, 100000, 0)),
    dedicated: Math.round(_dv342Num(stats.dedicated, 0, 100000, 0)),
    spent: Math.round(_dv342Num(stats.spent, 0, 100000000, 0)),
  };
  st.log = (Array.isArray(st.log) ? st.log : []).filter(function (x) { return x && typeof x === 'object' && x.text; })
    .map(function (x) {
      return { day: Math.min(today, Math.round(_dv342Num(x.day, 0, 100000, 0))), text: String(x.text).slice(0, 420) };
    }).sort(function (a, b) { return b.day - a.day; }).slice(0, P.logCap);
  Object.keys(st).forEach(function (k) {
    if (['v', 'seq', 'lastTickDay', 'rounds', 'cooldowns', 'stats', 'log'].indexOf(k) < 0) delete st[k];
  });
  return st;
}
function _dv342Peek() {
  if (!_dv342HasState()) return null;
  /* 只看不改原账：清洗的是副本，原账一个字不动。 */
  try { return _dv342Clean(JSON.parse(JSON.stringify(GAME.state.cross.delivery342))); }
  catch (e) { return null; }
}
function _dv342Ensure() {
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return null;
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object' || Array.isArray(GAME.state.cross)) {
    GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  if (!_dv342HasState()) GAME.state.cross.delivery342 = _dv342Blank(_dv342Day());
  return _dv342Clean(GAME.state.cross.delivery342);
}
/* 读档后以存档为准：传存档里的 delivery342，旧档传 undefined 删掉残留。 */
function delivery342Restore(saved) {
  if (arguments.length === 0) return _dv342Peek();
  _dv342Msg = ''; /* 上一局的话不带进这一局 */
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return null;
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object' || Array.isArray(GAME.state.cross)) {
    GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  if (saved && typeof saved === 'object' && !Array.isArray(saved)) {
    GAME.state.cross.delivery342 = _dv342Clean(JSON.parse(JSON.stringify(saved)));
  } else {
    delete GAME.state.cross.delivery342;
  }
  return _dv342Peek();
}
function _dv342Log(st, day, text) {
  st.log.unshift({ day: day, text: text });
  if (st.log.length > DELIVERY342_PARAMS.logCap) st.log.length = DELIVERY342_PARAMS.logCap;
  try { if (typeof feedAdd === 'function') feedAdd('配送管理中心', '配送', text, '门店'); } catch (e) {}
}
function _dv342RoundFor(st, storeId, day) {
  if (!st) return null;
  var found = null;
  st.rounds.forEach(function (r) {
    if (String(r.storeId) === String(storeId) && day >= r.startDay && day < r.endDay) found = r;
  });
  return found;
}
function _dv342PendingFor(st, storeId, day) {
  if (!st) return null;
  var found = null;
  st.rounds.forEach(function (r) {
    if (String(r.storeId) === String(storeId) && r.startDay > day) found = r;
  });
  return found;
}
function _dv342SlowLabel(v) {
  if (!v.known) return '暂缺';
  if (v.onTimePct < DELIVERY342_PARAMS.dedicated.onTimeLine ||
      v.avgMin >= DELIVERY342_PARAMS.dedicated.avgLine) return '送得很慢';
  if (v.onTimePct < DELIVERY342_PARAMS.peak.onTimeLine ||
      v.avgMin >= DELIVERY342_PARAMS.peak.avgLine ||
      v.lateOrders >= DELIVERY342_PARAMS.peak.lateLine) return '送得偏慢';
  return '送得还稳';
}

/* 一家店今天的配送时效（只读现算）：外卖占比多少、平均送
 * 达几分钟、准时率多少、超时几单预计赔多少，两个动作能
 * 不能办、花多少钱、来客约多几成也一并说清。只看不落键。 */
function delivery342View(storeOrId, day) {
  var P = DELIVERY342_PARAMS;
  var store = _dv342ResolveStore(storeOrId);
  var today = (day == null) ? _dv342Day() : Math.round(_dv342Num(day, 0, 100000, _dv342Day()));
  var view = { store: store || null, today: today, dateText: _dv342Date(today),
    open: false, seats: 0, revenue: null, idle: false,
    known: false, fromReal: false, sourceText: '',
    deliveryPct: null, deliveryOrders: null, orders: null,
    avgMin: null, onTimePct: null, lateOrders: null, expectedComp: null,
    paidComp: 0, signed: 0, active: 0, activeLate: 0,
    kitchenQueue: null, kitchenWaitMin: null,
    riders: null, ridersIdle: null, radiusKm: null,
    weatherKnown: false, weatherText: '', slowScore: 0, slowLabel: '暂缺',
    activeRound: false, activeKind: '', pending: false, concurrent: 0,
    actions: {}, why: '' };
  DELIVERY342_KINDS.forEach(function (k) {
    view.actions[k.key] = { kind: k.key, name: k.name, can: false, why: '',
      cost: 0, bonus: 0, bonusPct: 0, days: P[k.key].days,
      startDay: today + 1, endDay: today + 1 + P[k.key].days,
      avgAfter: null, onTimeAfter: null,
      cooldownUntil: 0, concurrent: 0 };
  });
  if (!store) { view.why = '没找到这家店。'; return view; }
  view.open = _dv342Open(store);
  view.seats = _dv342Seats(store);
  view.revenue = (typeof store.revenue === 'number' && isFinite(store.revenue))
    ? Math.round(_dv342Num(store.revenue, 0, 100000000, 0)) : null;
  view.idle = view.revenue != null && view.revenue < P.idleRevenue;
  if (!view.open) {
    view.why = '这家店眼下没在营业，外卖没单可送，等开起来再看。';
    DELIVERY342_KINDS.forEach(function (k) { view.actions[k.key].why = view.why; });
    return view;
  }
  var real = _dv342RealOrders(store, today);
  var flow = _dv342Flow(store, today);
  var wx = _dv342Weather(today);
  view.weatherKnown = wx.known;
  view.weatherText = wx.text;
  view.signed = real.signed;
  view.active = real.active;
  view.activeLate = real.activeLate;
  view.paidComp = real.paidComp;
  view.riders = real.riders;
  view.ridersIdle = real.ridersIdle;
  view.radiusKm = real.radiusKm;
  if (flow) {
    view.kitchenQueue = flow.kitchenQueue;
    view.kitchenWaitMin = flow.waitMin;
    if (view.revenue != null && view.revenue > 0) {
      view.deliveryPct = flow.deliveryPct;
      view.deliveryOrders = flow.deliveryOrders;
      view.orders = flow.orders;
    }
  }
  /* 平均送达与准时率：送到的单够三单就按原账算；不够时按
   * 厨房出餐等待 + 路上远近 + 天气演算，并明说是预计。 */
  var derived = null;
  if (view.revenue != null && view.revenue > 0 && flow && flow.waitMin != null) {
    var distKm = real.radiusKm != null ? Math.max(0.8, real.radiusKm * 0.55) : 1.8;
    var avg = Math.round(_dv342Num(flow.waitMin + 16 + distKm * 3 + wx.slowMin, 18, 90, 35));
    var onTime = Math.round(_dv342Num(98 - Math.max(0, avg - 30) * 2.2, 35, 99, 90));
    derived = { avgMin: avg, onTimePct: onTime };
  }
  if (real.known && real.signed >= 3) {
    view.known = true;
    view.fromReal = true;
    view.avgMin = real.avgMin;
    view.onTimePct = real.onTimePct;
    view.lateOrders = real.late + real.activeLate;
    view.sourceText = '按这家店已送到的 ' + real.signed + ' 单外卖算';
  } else if (derived) {
    view.known = true;
    view.avgMin = derived.avgMin;
    view.onTimePct = derived.onTimePct;
    view.lateOrders = Math.max(real.late + real.activeLate,
      Math.round((view.deliveryOrders || 0) * (100 - derived.onTimePct) / 100));
    view.sourceText = real.signed > 0
      ? '已送到的单还少，先按厨房出餐和路上远近预计'
      : '今天还没送到的单记进来，先按厨房出餐和路上远近预计';
  } else if (real.known) {
    view.known = true;
    view.fromReal = true;
    view.avgMin = real.avgMin;
    view.onTimePct = real.onTimePct;
    view.lateOrders = real.late + real.activeLate;
    view.sourceText = '按这家店已送到的 ' + real.signed + ' 单外卖算，单还少、只作参考';
  }
  if (view.known) {
    view.expectedComp = Math.min(100000, view.lateOrders) * P.latePayPerOrder;
    view.slowScore = Math.round(_dv342Num(
      (100 - view.onTimePct) * 1.2 + Math.max(0, view.avgMin - 32) * 1.5 +
      Math.min(20, view.lateOrders), 0, 100, 0));
  }
  view.slowLabel = _dv342SlowLabel(view);
  var st = _dv342Peek();
  var activeRound = _dv342RoundFor(st, store.id, today);
  view.activeRound = !!activeRound;
  view.activeKind = activeRound ? activeRound.kind : '';
  view.pending = !!_dv342PendingFor(st, store.id, today);
  DELIVERY342_KINDS.forEach(function (k) {
    var a = view.actions[k.key], kp = P[k.key];
    a.cooldownUntil = (st && st.cooldowns[String(store.id)])
      ? Math.round(_dv342Num(st.cooldowns[String(store.id)][k.key], 0, 100000, 0)) : 0;
    if (st) st.rounds.forEach(function (r) {
      if (a.startDay < r.endDay && r.startDay < a.endDay) a.concurrent++;
    });
    a.cost = Math.min(kp.costCap, kp.costBase + view.seats * kp.costPerSeat);
    if (view.known) {
      a.bonus = Math.round(Math.min(kp.bonusCap,
        kp.bonusBase + view.slowScore * kp.bonusSlope) * 10000) / 10000;
      a.avgAfter = Math.max(18, view.avgMin - kp.avgGain);
      a.onTimeAfter = Math.min(99, view.onTimePct + (k.key === 'peak' ? 5 : 9));
    }
    a.bonusPct = Math.round(a.bonus * 1000) / 10;
    var slowEnough = view.known && (view.onTimePct < kp.onTimeLine ||
      view.avgMin >= kp.avgLine || view.lateOrders >= kp.lateLine);
    if (view.activeRound) {
      a.why = _dv342KindName(view.activeKind) + '已经办着了，这几天骑手先把这一轮跑完，不用再安排。';
    } else if (view.pending) {
      a.why = '已经安排好了，' + _dv342Date(today + 1) + '起骑手就到，这几天先等他们到岗。';
    } else if (a.cooldownUntil > today) {
      a.why = '上一轮' + k.name + '刚办完，先缓一缓，' + _dv342Date(a.cooldownUntil) +
        '之后再看要不要办。';
    } else if (!view.known) {
      a.why = '这家店外卖送得快慢的账暂缺，先等外卖单记进来再看要不要' + k.name + '，不凭空花钱。';
    } else if (view.idle) {
      a.why = '这家店眼下生意淡、日营收约 ' + _dv342Money(view.revenue) +
        '，外卖单还少，先把客人招回来，' + k.name + '这笔钱等单子多了再花。';
    } else if (!slowEnough && k.key === 'peak') {
      a.why = '外卖平均约 ' + view.avgMin + ' 分钟送达、准时率约 ' + view.onTimePct +
        '%、超时约 ' + view.lateOrders + ' 单，骑手还跟得上，眼下加派是白花钱。';
    } else if (!slowEnough) {
      a.why = '外卖平均约 ' + view.avgMin + ' 分钟送达、准时率约 ' + view.onTimePct +
        '%，还没慢到要养一支专送小队' +
        (view.actions.peak.can || view.onTimePct < P.peak.onTimeLine ||
          view.avgMin >= P.peak.avgLine || view.lateOrders >= P.peak.lateLine
          ? '，先高峰加派骑手就够了。' : '，眼下开小队是白花钱。');
    } else if (a.concurrent >= P.maxStores) {
      a.why = '这几天已经有三家店加派着骑手或开着专送小队了，骑手分身乏术，先紧着最慢的那几家。';
    } else a.can = true;
  });
  view.concurrent = Math.max(view.actions.peak.concurrent, view.actions.dedicated.concurrent);
  return view;
}
/* 外卖送得最慢的营业店（只读）：准时率越低、送达越久排越前。 */
function delivery342Slowest(day) {
  return _dv342Stores().filter(_dv342Open)
    .map(function (s) { return delivery342View(s, day); })
    .sort(function (a, b) {
      var ao = a.onTimePct == null ? 100 : a.onTimePct;
      var bo = b.onTimePct == null ? 100 : b.onTimePct;
      var am = a.avgMin == null ? 0 : a.avgMin;
      var bm = b.avgMin == null ? 0 : b.avgMin;
      return (ao - am) - (bo - bm);
    });
}
/* 办着的那轮增量（只摆数、不进账）：没办、日子不对、店没
 * 营业恒 0。 */
function delivery342Bonus(storeOrId, day) {
  var st = _dv342Peek();
  if (!st) return 0;
  var store = _dv342ResolveStore(storeOrId);
  if (!store || _dv342BadId(store.id) || !_dv342Open(store)) return 0;
  var d = (day == null) ? _dv342Day() : Math.round(_dv342Num(day, 0, 100000, _dv342Day()));
  var round = _dv342RoundFor(st, store.id, d);
  if (!round) return 0;
  return Math.max(0, Math.min(DELIVERY342_PARAMS[round.kind].bonusCap, round.bonus));
}
/* 因果单一出口：加派骑手/专送小队只从这里多带一截来客，
 * 单独至多多 0.5/0.7 个百分点，且与打包台、帮厨、补货、
 * 差评回访、设备食安合起来至多多 2%，与宏观形势合起来至
 * 多多一成。没办恒为 1（且不读那四个既有出口，开局零变
 * 化）；那几截已经把客人带满时，这里一截不多带。向下取四
 * 位小数，免得四舍五入顶过上限。 */
function delivery342TrafficFactor(storeOrId, day) {
  var bonus = delivery342Bonus(storeOrId, day);
  if (!(bonus > 0)) return 1;
  var store = _dv342ResolveStore(storeOrId);
  var d = (day == null) ? _dv342Day() : Math.round(_dv342Num(day, 0, 100000, _dv342Day()));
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
  var cap = (1 + DELIVERY342_PARAMS.sharedCap) / others - 1;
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
function _dv342Gate(fee, opts, what) {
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
    msg: (gate.reason || '这件大事须你亲手拍板') + '。' + what + '要花 ' + _dv342Money(fee) + '，没确认之前一分钱不动。',
  };
}
function _dv342GateRollback(opts) {
  try { if (typeof governanceMajorGateRollback === 'function') governanceMajorGateRollback(opts); } catch (e) {}
}
function _dv342GateCommit(opts) {
  try { if (typeof governanceMajorGateCommit === 'function') governanceMajorGateCommit(opts); } catch (e) {}
}
function _dv342Opts(opts) {
  return (opts && typeof opts === 'object' && !Array.isArray(opts)) ? opts : {};
}
/* 老板亲手安排一轮：先核够不够格与重复，全过了才真扣钱、
 * 才落键；拒绝时一分不动。明天起管用，管四到七天。 */
function delivery342Arrange(storeId, kind, opts) {
  opts = _dv342Opts(opts);
  if (!_dv342KindOk(kind)) {
    return { ok: false, reason: 'none', msg: '没找着这种办法，先看各店外卖送得快慢再安排。' };
  }
  var view = delivery342View(storeId);
  var a = view.actions[kind];
  if (!a.can) return { ok: false, reason: 'blocked', msg: a.why, view: view };
  var what = '给' + view.store.name + a.name;
  var blocked = _dv342Gate(a.cost, opts, what);
  if (blocked) { blocked.view = view; return blocked; }
  var why = kind === 'peak'
    ? '高峰加派骑手：' + view.store.name + '外卖平均约 ' + view.avgMin +
      ' 分钟送达、准时率约 ' + view.onTimePct + '%、超时约 ' + view.lateOrders +
      ' 单，高峰时段多两名骑手守着这家店，管四天'
    : '开专送小队：' + view.store.name + '外卖平均约 ' + view.avgMin +
      ' 分钟送达、准时率约 ' + view.onTimePct + '%、超时约 ' + view.lateOrders +
      ' 单，几名骑手只跑这家店的单，管七天';
  var paid = false;
  try {
    paid = !!(typeof GAME !== 'undefined' && GAME.mut && GAME.mut.money &&
      typeof GAME.mut.money.spend === 'function' &&
      GAME.mut.money.spend(a.cost, why,
        { acct: 'misc',
          bizRef: { type: 'delivery342', id: String(view.store.id) }, memo: why }));
  } catch (e) { paid = false; }
  if (!paid) {
    _dv342GateRollback(opts);
    return { ok: false, reason: 'cash', view: view,
      msg: '现金不够，这轮' + a.name + '先放一放，店里先把出餐和取餐衔接做扎实。' };
  }
  _dv342GateCommit(opts);
  var st = _dv342Ensure();
  var round = { id: 'dv342-' + (++st.seq), kind: kind, storeId: view.store.id,
    storeName: String(view.store.name || '门店'), day: view.today,
    startDay: a.startDay, endDay: a.endDay, cost: a.cost, bonus: a.bonus,
    avgMin: view.avgMin, onTimePct: view.onTimePct, endedLogged: false };
  st.rounds.unshift(round);
  while (st.rounds.length > DELIVERY342_PARAMS.roundCap) {
    var endedIx = -1;
    for (var ri = st.rounds.length - 1; ri >= 0; ri--) {
      if (st.rounds[ri].endDay <= view.today) { endedIx = ri; break; }
    }
    if (endedIx < 0) break;
    st.rounds.splice(endedIx, 1);
  }
  if (!st.cooldowns[String(view.store.id)]) {
    st.cooldowns[String(view.store.id)] = { peak: 0, dedicated: 0 };
  }
  st.cooldowns[String(view.store.id)][kind] =
    a.endDay + DELIVERY342_PARAMS[kind].cooldownDays;
  if (kind === 'peak') st.stats.peak += 1; else st.stats.dedicated += 1;
  st.stats.spent += a.cost;
  var text = view.store.name + '外卖平均约 ' + view.avgMin + ' 分钟送达、准时率约 ' +
    view.onTimePct + '%、超时约 ' + view.lateOrders + ' 单（预计赔付约 ' +
    _dv342Money(view.expectedComp) + '），老板' +
    (kind === 'peak'
      ? '安排了高峰加派骑手：高峰时段多两名骑手守着这家店'
      : '开了专送小队：几名骑手只跑这家店的单') +
    '，花了 ' + _dv342Money(a.cost) + '。' + _dv342Date(a.startDay) +
    '起外卖约快到 ' + a.avgAfter + ' 分钟、准时率约抬到 ' + a.onTimeAfter +
    '%，送得准了老客更愿意再点、差评少一截，来客约多 ' + a.bonusPct +
    '%（与打包台、帮厨、回访、设备食安合起来至多多 2%），管到' +
    _dv342Date(a.endDay - 1) + '。';
  _dv342Log(st, view.today, text);
  _dv342Msg = '✔ ' + text;
  return { ok: true, round: round, cost: a.cost, bonus: a.bonus, msg: _dv342Msg };
}
function delivery342PeakRiders(storeId, opts) { return delivery342Arrange(storeId, 'peak', opts); }
function delivery342DedicatedTeam(storeId, opts) { return delivery342Arrange(storeId, 'dedicated', opts); }
/* 日界：把办完的轮次补记一笔。没办过不建状态、不落键；重
 * 复调、跳天调都只记一次。 */
function delivery342Tick(day) {
  if (!_dv342HasState()) return { ended: 0 };
  var st = _dv342Ensure();
  if (!st) return { ended: 0 };
  var today = (day == null) ? _dv342Day()
    : Math.min(_dv342Day(), Math.round(_dv342Num(day, 0, 100000, _dv342Day())));
  var ended = 0;
  st.rounds.forEach(function (r) {
    if (!r.endedLogged && r.endDay <= today) {
      r.endedLogged = true;
      ended++;
      _dv342Log(st, r.endDay, r.storeName + '的' + _dv342KindName(r.kind) + '到' +
        _dv342Date(r.endDay - 1) + '就办完了，骑手回到平常的排班，外卖快慢再看这几天的单。');
    }
  });
  if (today > st.lastTickDay) st.lastTickDay = today;
  return { ended: ended };
}

/* ---------- 总部总览卡：各店配送时效 + 两个亲手动作 ---------- */
function _dv342Pill(v) {
  if (!v.known) return { cls: 'dv342-pill dv342-mid', mark: '■', label: '时效暂缺' };
  if (v.slowLabel === '送得很慢') return { cls: 'dv342-pill dv342-warn', mark: '▲', label: '送得很慢' };
  if (v.slowLabel === '送得偏慢') return { cls: 'dv342-pill dv342-mid', mark: '▲', label: '送得偏慢' };
  return { cls: 'dv342-pill dv342-good', mark: '●', label: '送得还稳' };
}
function delivery342CardHTML() {
  delivery342Tick();
  var stores = _dv342Stores().filter(_dv342Open);
  var h = '<style>' +
    '.dv342{font-size:13px;line-height:1.55}' +
    '.dv342-note{opacity:.82;margin:4px 0}' +
    '.dv342-msg{margin:6px 0;padding:8px 10px;border:1px solid rgba(128,128,128,.45);border-radius:8px}' +
    '.dv342-row{padding:8px 0;border-top:1px solid rgba(128,128,128,.28)}' +
    '.dv342-line{display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap;margin:2px 0}' +
    '.dv342-pill{display:inline-block;padding:1px 8px;border:1px solid currentColor;border-radius:999px;font-size:12px}' +
    '.dv342-good{color:#2e7d4f}.dv342-mid{color:#9a6b12}.dv342-warn{color:#b3372c}' +
    '.dv342-go{min-height:44px;margin:4px 6px 4px 0;padding:8px 14px;cursor:pointer}' +
    '.dv342-log{margin-top:8px;border-top:1px solid rgba(128,128,128,.28);padding-top:6px}' +
    '</style>';
  h += '<div class="dv342">';
  h += '<div class="dv342-note">看看每家店的外卖送得快不快：外卖占多少单、平均几分钟' +
    '送达、准时率多少、超时几单预计赔多少，哪家账暂缺就明说暂缺。送得慢的店可以高峰' +
    '加派骑手管四天，慢得更厉害的店可以开专送小队管七天，送得准了老客更愿意再点、差' +
    '评少一截，来客约多一截（至多多 0.7%，与打包台、帮厨、回访、设备食安合起来至多' +
    '多 2%）。</div>';
  if (_dv342Msg) h += '<div class="dv342-msg" role="status" aria-live="polite">' + _dv342Esc(_dv342Msg) + '</div>';
  if (!stores.length) {
    h += '<div class="dv342-note">眼下没有营业中的门店，外卖没单可送，等门店开起来再看。</div></div>';
    return h;
  }
  var views = stores.map(function (s) { return delivery342View(s); });
  var worst = delivery342Slowest()[0];
  h += '<div class="dv342-note">' + _dv342Esc(worst.dateText) + ' · 眼下外卖送得最慢的是' +
    _dv342Esc(worst.store.name) + '：' +
    (worst.known
      ? '平均约 ' + worst.avgMin + ' 分钟送达、准时率约 ' + worst.onTimePct +
        '%、超时约 ' + worst.lateOrders + ' 单（' + _dv342Esc(worst.slowLabel) + '）。'
      : '外卖快慢的账暂缺。') + '</div>';
  views.forEach(function (v) {
    var pill = _dv342Pill(v);
    h += '<div class="dv342-row">' +
      '<div class="dv342-line"><span><b>' + _dv342Esc(v.store.name) + '</b></span>' +
      '<span><span class="' + pill.cls + '">' + pill.mark + ' ' + _dv342Esc(pill.label) + '</span> <b>' +
      (v.known
        ? '平均约 ' + v.avgMin + ' 分钟 · 准时率约 ' + v.onTimePct + '%'
        : '配送时效暂缺') +
      '</b></span></div>';
    if (v.known) {
      h += '<div class="dv342-line"><span>' +
        (v.deliveryPct != null
          ? '外卖约占 ' + v.deliveryPct + '%、约 ' + v.deliveryOrders + ' 单'
          : '外卖占比暂缺') +
        ' · 超时约 ' + v.lateOrders + ' 单、预计赔付约 ' + _dv342Money(v.expectedComp) +
        (v.paidComp > 0 ? '（已经赔了 ' + _dv342Money(v.paidComp) + '）' : '') +
        '</span></div>' +
        '<div class="dv342-note">' + _dv342Esc(v.sourceText) + '；' +
        (v.kitchenWaitMin != null
          ? '厨房出餐约等 ' + v.kitchenWaitMin + ' 分钟' +
            (v.kitchenQueue != null ? '、压着约 ' + v.kitchenQueue + ' 单' : '')
          : '厨房压单的账暂缺') +
        (v.riders != null
          ? '；这家店骑手 ' + v.riders + ' 名、眼下待命 ' + v.ridersIdle + ' 名'
          : '；这家店骑手人数暂缺') +
        (v.radiusKm != null ? '；配送范围约 ' + v.radiusKm + ' 公里' : '') +
        '；' + _dv342Esc(v.weatherText) + '。</div>';
    } else {
      h += '<div class="dv342-note">这家店外卖送得快慢的账暂缺，先等外卖单记进来再看，不摆假数。</div>';
    }
    DELIVERY342_KINDS.forEach(function (k) {
      var a = v.actions[k.key];
      if (a.can) {
        h += '<div class="dv342-line"><span>' + _dv342Esc(_dv342Date(a.startDay)) + '起外卖约快到 ' +
          a.avgAfter + ' 分钟、准时率约抬到 ' + a.onTimeAfter +
          '%，老客更愿意再点，来客约多</span><b>' + a.bonusPct + '%</b></div>' +
          '<button class="actBtn dv342-go" style="min-height:44px" onclick="delivery342Act(\'' +
          _dv342Esc(String(v.store.id)).replace(/'/g, '') + '\',\'' + k.key + '\')">' +
          _dv342Esc(k.name) + ' · ' + _dv342Money(a.cost) + '</button>';
      } else {
        h += '<div class="dv342-note">' + _dv342Esc(k.name) + '：' + _dv342Esc(a.why) + '</div>';
      }
    });
    h += '</div>';
  });
  var st = _dv342Peek();
  if (st && st.log.length) {
    h += '<div class="dv342-log">';
    st.log.slice(0, 4).forEach(function (e) {
      h += '<div class="dv342-note">' + _dv342Esc(e.text) + '</div>';
    });
    h += '</div>';
  }
  h += '</div>';
  return h;
}
function delivery342Refresh() {
  try {
    var box = (typeof document !== 'undefined') ? document.getElementById('delivery342Box') : null;
    if (box) box.innerHTML = delivery342CardHTML();
  } catch (e) {}
}
function delivery342Act(storeId, kind) {
  var r = delivery342Arrange(storeId, kind, {});
  if (r && r.needFounderConfirm) {
    var yes = false;
    try { yes = typeof confirm === 'function' && !!confirm(r.msg + '\n确认要办吗？'); } catch (e) {}
    if (yes) r = delivery342Arrange(storeId, kind, { founderConfirmed: true });
  }
  if (!r.ok) _dv342Msg = r.msg;
  delivery342Refresh();
  return r;
}
function delivery342Mount(el) {
  if (!el || typeof document === 'undefined') return false;
  var card = document.createElement('div');
  card.className = 'miniCard glass';
  card.style.marginBottom = '12px';
  card.innerHTML = '<h4>配送时效</h4><div id="delivery342Box">' + delivery342CardHTML() + '</div>';
  el.appendChild(card);
  return true;
}
