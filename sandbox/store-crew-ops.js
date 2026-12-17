/* ================= 门店班组岗位（sandbox/store-crew-ops.js）v3.44 =================
 * 门店经营模拟主线：在 v3.28 订单流、排班定档、v3.43 收银
 * 结算之上，把每家店班组岗位齐不齐摆到总部总览上，再给老
 * 板两个亲手能办的动作，不另造一本账：
 *   ① 每店岗位构成只读现账现算：店员总数读门店现账
 *      （store.staff）、座位读 store.seats、业态读
 *      store.kind、外卖档口大小读店面样子（design.layout.
 *      take，没设计过按寻常样子），排班松紧读排班现账
 *      （GAME.state.storeops.roster.byStore，只读原账、不
 *      调它的函数，免得只看一眼就替人家把排班账建出来；
 *      没定过档就是标准班，明说）。现账只有店员总数、没
 *      有分岗名册，所以店长/厨师/服务员/收银/打包五岗各
 *      应到几人按座位与业态算（火锅服务员多、茶饮打包收
 *      银多），当班约到几人按店员总数与排班档算（精简班
 *      到岗少一截、充足班全员到岗），再按各岗缺的比例摊
 *      到五岗上，同样的一天同样的店读数每次一样，并明说
 *      是分岗。店员数或座位账没有的店明说暂缺、不编人；
 *      营收账没有的店岗位照摆、但先不花钱，明说暂缺。最
 *      缺哪岗、哪家店最吃紧在卡上摆明。只看不落键、不动
 *      钱，开局零变化；
 *   ② 老板亲手两动作：缺口明显的店跨店借调支援（从人手宽
 *      裕的店借两个人过来顶岗，管五天），缺口更大的店加
 *      派替班班组（一整班四个人轮着顶，门槛更高，管四
 *      天），都真扣钱、明天起管用。岗位已齐、生意太淡的
 *      闲店、已经办着、刚办完还在歇、现金不够、店没营
 *      业、岗位账暂缺，都拒绝且一分不动、不落键；同一家
 *      店同一时间只办一轮，全公司同时至多三家，办完歇一
 *      阵才能再办，防连点刷来客。大额走与其它部门同一道
 *      核对门；
 *   ③ 因果单一出口：两动作的好处本质是人手够了招呼跟得
 *      上、客人愿意再来，数值只经
 *      storeCrew344TrafficFactor 一处进账，借调支援单独至
 *      多多 0.5 个百分点、替班班组单独至多多 0.7 个百分
 *      点；算好处时先看打包台、帮厨补货、差评回访、设备
 *      食安、配送、收银已经多带了多少（读
 *      storeOrderTrafficFactor、kitchen331TrafficFactor、
 *      orderReview336TrafficFactor、equipSafe339TrafficFactor、
 *      delivery342TrafficFactor、storeCheckout343TrafficFactor
 *      六个既有出口的返回值），只补到合起来至多多 2% 为
 *      止，与宏观形势合起来至多多一成，同一批客人不重复
 *      算。没办恒为 1、且不去读那六个出口，开局与旧版逐
 *      位一致。钱只经 GAME.mut.money.spend 真扣一次。既
 *      有出口都不读本文件，无互调绕圈；不往营收、复购
 *      率、评分别处再记一笔，也不改店员总数与排班账——
 *      借来的人管几天就走，不冒充这家店自己的人。
 * 状态挂 GAME.state.cross.storecrew344（随全量克隆进存
 * 档，格式仍为 1），只在真办成后才建；旧档没有这一格照常
 * 打开。好处只认本文件真扣钱记下的轮次：清洗时轮次号须是
 * 本文件发的样子、花费至少够这一轮的起步价、开办日不许排
 * 到明天以后、安排日须是开办日前一天，管几天写死不随坏档
 * 拉长，自报状态零成本白拿好处一律清掉。文案只写游戏世界
 * 里的事（哪家店哪岗缺几人、花多少钱、哪天起管用）。
 * 集成（集成组）：
 *   - 拼入顺序：排在 store-checkout-ops.js 之后（只读门
 *     店/排班原账与六个既有来客出口，任一没拼入也不报
 *     错、账缺明说暂缺）；拼版清单里在收银那块之后加本
 *     文件一块，并同步 twin 仓库 sandbox/ 镜像再拼版；
 *   - 总部总览（hq.js secHQ 总览段，storeCheckout343Mount
 *     那一行旁）加一行：
 *       if (typeof storeCrew344Mount === 'function') storeCrew344Mount(B);
 *   - 日界（sim.js，storeCheckout343Tick 那一行旁）加一行：
 *       try { if (typeof storeCrew344Tick === 'function') storeCrew344Tick(day); } catch (e) {}
 *     不调也不丢账，打开牌子会把办完的日子补记；
 *   - 读档（save.js，storecheckout343 那一行旁）加一行，
 *     强制以存档为准覆盖、旧档无键清残留：
 *       try { if (typeof storeCrew344Restore === 'function') storeCrew344Restore(g && g.cross ? _saveClone(g.cross.storecrew344) : undefined); else _saveForceSubkey(GAME.state.cross, g && g.cross, 'storecrew344'); } catch (e) { notePartial('domain:cross:restore-threw'); }
 *   - 来客影响只接一处：storeops/storeops.js 的
 *     storeOpsTrafficFactor 里、收银
 *     storeCheckout343TrafficFactor 那一行之后（同一段
 *     try 内或紧随其后）加
 *       try { if (typeof storeCrew344TrafficFactor === 'function') { var _scwF = storeCrew344TrafficFactor(store, d); if (typeof _scwF === 'number' && isFinite(_scwF) && _scwF > 0) f *= _scwF; } } catch (e) {}
 *     不要再叠一层上限（本文件已与打包台/帮厨/补货/回
 *     访/设备食安/配送/收银合算至多多 2%、与宏观合算至
 *     多多一成），也不要再往打包台、厨房、评价、设备食
 *     安、配送或收银出口里合并一遍——借调与替班的好处只
 *     从这一处进来，乘两次就是双计。不要接到营收、复购
 *     率或评分的别处。
 *   - 残差指纹登记：customer/cust2.js 的
 *     _CUST2_RESID_CROSS_KEYS 数组里加 'storecrew344'
 *     （与 'storecheckout343' 同列）。本摊好处明天才生
 *     效、安排时 seq 会变，登记后同日预读过明天需求再安
 *     排，明天需求不会吃旧缓存；不登记则最迟次日才刷新。
 * 函数名查重：storeCrew344 / STORECREW344 / _scw344 /
 * storecrew344 / storecrew- 前缀在 sandbox 内无重名
 * （2026-12-16 grep 核过）。 */
var STORECREW344_PARAMS = {
  maxStores: 3,          /* 全公司同时至多三家店办着 */
  sharedCap: 0.02,       /* 与打包台/帮厨/补货/回访/设备食安/配送/收银合起来至多多 2% */
  idleRevenue: 1500,     /* 日营收低于这条线算闲店，先别花这笔钱 */
  borrow: {
    days: 5, cooldownDays: 7, bonusCap: 0.005,
    gapLine: 2,          /* 当班缺到这么多人算缺口明显 */
    hands: 2,            /* 借两个人过来顶岗 */
    costBase: 1100, costPerSeat: 6, costCap: 4500,
    bonusBase: 0.0015, bonusSlope: 0.000045,
  },
  relief: {
    days: 4, cooldownDays: 8, bonusCap: 0.007,
    gapLine: 5,          /* 门槛更高：当班缺到这么多人 */
    hands: 4,            /* 一整班四个人轮着顶 */
    costBase: 2600, costPerSeat: 14, costCap: 9000,
    bonusBase: 0.0025, bonusSlope: 0.00005,
  },
  roundCap: 60, logCap: 40,
};
var STORECREW344_KINDS = [
  { key: 'borrow', name: '跨店借调支援' },
  { key: 'relief', name: '加派替班班组' },
];
var STORECREW344_ROLES = [
  { key: 'manager', name: '店长' },
  { key: 'chef', name: '厨师' },
  { key: 'server', name: '服务员' },
  { key: 'cashier', name: '收银' },
  { key: 'packer', name: '打包' },
];
var _scw344Msg = '';
function _scw344Num(v, lo, hi, dft) {
  var n = +v;
  if (!isFinite(n)) return dft;
  return Math.max(lo, Math.min(hi, n));
}
function _scw344BadId(id) {
  return id == null || id === '' || id === '__proto__' || id === 'constructor' || id === 'prototype';
}
function _scw344Day() {
  try { return Math.floor(GAME.state.time.day); } catch (e) {}
  try { return (typeof gDay !== 'undefined' && isFinite(+gDay)) ? Math.floor(+gDay) : 214; } catch (e) { return 214; }
}
function _scw344Date(day) {
  try { if (typeof fmtDate === 'function') return fmtDate(day); } catch (e) {}
  var dt = new Date(2026, 4, 4 + (Math.round(day) - 1)); /* 开业那天是 2026年5月4日 */
  return dt.getFullYear() + '年' + (dt.getMonth() + 1) + '月' + dt.getDate() + '日';
}
function _scw344Money(n) { return '¥' + Math.round(_scw344Num(n, -1000000000000, 1000000000000, 0)).toLocaleString('zh-CN'); }
function _scw344Esc(s) {
  return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;')
    .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
function _scw344Stores() {
  try {
    var list = (typeof GAME !== 'undefined' && GAME.state && GAME.state.stores) ? GAME.state.stores.list : null;
    return Array.isArray(list) ? list.filter(function (s) { return s && !_scw344BadId(s.id); }) : [];
  } catch (e) { return []; }
}
function _scw344StoreById(id) {
  var found = null;
  _scw344Stores().forEach(function (s) { if (String(s.id) === String(id)) found = s; });
  return found;
}
/* 直传门店对象也只认真实名单里那一家：名单上没有的假店
 * 对象一律当没找到，假店自带的店员座位不算数、不花钱。 */
function _scw344ResolveStore(storeOrId) {
  if (storeOrId && typeof storeOrId === 'object') {
    return _scw344BadId(storeOrId.id) ? null : _scw344StoreById(storeOrId.id);
  }
  return _scw344StoreById(storeOrId);
}
function _scw344Open(store) { return !!store && (!store.status || store.status === '营业中'); }
function _scw344KindOk(k) {
  return STORECREW344_KINDS.some(function (x) { return x.key === k; });
}
function _scw344KindName(k) {
  var found = '';
  STORECREW344_KINDS.forEach(function (x) { if (x.key === k) found = x.name; });
  return found;
}
function _scw344RoleName(k) {
  var found = '';
  STORECREW344_ROLES.forEach(function (x) { if (x.key === k) found = x.name; });
  return found;
}

/* ---------- 现账：店员/座位/业态/排班，只读不建账 ---------- */
/* 排班档：只读排班原账，没定过档就是标准班。 */
function _scw344RosterMode(storeId, day) {
  try {
    var so = (typeof GAME !== 'undefined' && GAME.state) ? GAME.state.storeops : null;
    var rec = (so && so.roster && so.roster.byStore) ? so.roster.byStore[String(storeId)] : null;
    if (!rec || ['lean', 'standard', 'full'].indexOf(rec.mode) < 0) return 'standard';
    if (typeof rec.sinceDay === 'number' && day <= rec.sinceDay) return 'standard';
    return rec.mode;
  } catch (e) { return 'standard'; }
}
/* 外卖档口占店面多少：设计过的店读它的样子，没设计过按寻常样子。 */
function _scw344TakePct(store) {
  try {
    var lay = store && store.design && store.design.layout;
    if (lay && typeof lay.take === 'number' && isFinite(lay.take)) {
      return Math.max(0, Math.min(40, lay.take));
    }
  } catch (e) {}
  return 10;
}
/* 五岗各应到几人：按座位与业态算。火锅桌边服务重、服务员
 * 多；茶饮快餐外带多、打包收银多；烘焙后场与柜台为主。 */
function _scw344Need(store, seats) {
  var kind = String(store.kind || '');
  var need = {
    manager: seats >= 120 ? 2 : 1,
    chef: Math.max(2, Math.ceil(seats / 14)),
    server: Math.max(2, Math.ceil(seats / 12)),
    cashier: seats >= 90 ? 2 : 1,
    packer: Math.max(1, Math.ceil(seats / 36)),
  };
  if (kind.indexOf('火锅') >= 0) {
    need.chef = Math.max(2, Math.ceil(seats / 16));
    need.server = Math.max(2, Math.ceil(seats / 10));
  } else if (kind.indexOf('茶饮') >= 0 || kind.indexOf('咖啡') >= 0) {
    need.chef = Math.max(1, Math.ceil(seats / 30));
    need.server = Math.max(1, Math.ceil(seats / 24));
    need.cashier = seats >= 50 ? 2 : 1;
    need.packer = Math.max(1, Math.ceil(seats / 36)) + 1;
  } else if (kind.indexOf('烘焙') >= 0) {
    need.chef = Math.max(2, Math.ceil(seats / 18));
    need.server = Math.max(1, Math.ceil(seats / 20));
    need.packer = 1;
  } else if (kind.indexOf('快餐') >= 0) {
    need.chef = Math.max(2, Math.ceil(seats / 16));
    need.server = Math.max(1, Math.ceil(seats / 18));
    need.cashier = seats >= 60 ? 2 : 1;
    need.packer = Math.max(1, Math.ceil(seats / 36)) + 1;
  }
  if (_scw344TakePct(store) >= 25) need.packer += 1; /* 外卖档口大，打包多一个人 */
  return need;
}
/* 当班的人摊到五岗：先紧着缺的比例最大的岗补，补满应到为
 * 止；人比应到还多时多出来的人在前厅招呼。确定性分岗。 */
function _scw344Allocate(need, onDuty) {
  var have = { manager: 0, chef: 0, server: 0, cashier: 0, packer: 0 };
  var left = Math.max(0, Math.round(onDuty));
  while (left > 0) {
    var best = null, bestRatio = 0;
    STORECREW344_ROLES.forEach(function (r) {
      if (have[r.key] >= need[r.key]) return;
      var ratio = (need[r.key] - have[r.key]) / need[r.key];
      if (ratio > bestRatio) { bestRatio = ratio; best = r.key; }
    });
    if (!best) break;
    have[best]++;
    left--;
  }
  if (left > 0) have.server += left;
  return have;
}

/* ---------- 状态：挂 cross.storecrew344，懒种子、坏档清洗 ---------- */
function _scw344HasState() {
  try { return !!(typeof GAME !== 'undefined' && GAME.state && GAME.state.cross && GAME.state.cross.storecrew344 && typeof GAME.state.cross.storecrew344 === 'object' && !Array.isArray(GAME.state.cross.storecrew344)); } catch (e) { return false; }
}
function _scw344Blank(today) {
  return { v: 1, seq: 0, lastTickDay: today, rounds: [], cooldowns: {},
    stats: { borrow: 0, relief: 0, spent: 0 }, log: [] };
}
function _scw344StoreKeyOk(k) {
  if (_scw344BadId(k)) return false;
  return _scw344Stores().some(function (x) { return String(x.id) === String(k); });
}
/* 坏档清洗：原型键、天文数、假动作、重复轮次、同一家店日
 * 子重叠、早已过期的轮次收回界内。好处只认本文件真扣钱记
 * 下的轮次——轮次号须是本文件发的样子、花费至少够起步
 * 价、开办日不许排到明天以后（防把过期轮次改个日子复
 * 活）、安排日须是开办日前一天；管几天写死。只清洗已有
 * 状态、不给旧档添新格。 */
function _scw344Clean(st) {
  if (!st || typeof st !== 'object' || Array.isArray(st)) return null;
  var P = STORECREW344_PARAMS, today = _scw344Day();
  st.v = 1;
  st.seq = Math.round(_scw344Num(st.seq, 0, 1000000000000, 0)); /* 上限远大于真办次数，免序号撞号指纹不变 */
  st.lastTickDay = Math.min(today, Math.round(_scw344Num(st.lastTickDay, 0, 100000, today)));
  var seen = Object.create(null), rounds = [];
  (Array.isArray(st.rounds) ? st.rounds : []).forEach(function (r) {
    if (!r || typeof r !== 'object' || Array.isArray(r) || _scw344BadId(r.id) || seen[r.id]) return;
    if (!/^scw344-\d+$/.test(String(r.id))) return; /* 不是本文件发的轮次号，不算数 */
    if (!_scw344KindOk(r.kind)) return;
    if (!_scw344StoreKeyOk(r.storeId)) return; /* 名单上没有的店，轮次不算数、不占三家名额 */
    var kp = P[r.kind];
    if (!(+r.cost >= kp.costBase)) return; /* 没真花过钱不白给来客好处 */
    if (!isFinite(+r.startDay)) return;
    var startDay = Math.round(+r.startDay);
    if (startDay > today + 1) return; /* 真办的轮次明天就开，排更远的是自报的 */
    if (startDay < today - 60 - kp.days) return; /* 早办完的轮次不复活 */
    if (Math.round(_scw344Num(r.day, -1, 100000, -1)) !== startDay - 1) return;
    var endDay = startDay + kp.days;
    if (endDay < today - 60) return;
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
      cost: Math.round(_scw344Num(r.cost, 0, kp.costCap, 0)),
      bonus: Math.round(_scw344Num(r.bonus, 0, kp.bonusCap, 0) * 10000) / 10000,
      gap: (r.gap == null || !isFinite(+r.gap)) ? null
        : Math.round(_scw344Num(r.gap, 0, 200, 0)),
      worstRole: _scw344RoleName(r.worstRole) ? r.worstRole : '',
      endedLogged: !!r.endedLogged,
    });
  });
  /* 全公司同时至多三家办着：坏档塞十家同时生效的轮次，按先
   * 后只留三家，多的丢掉，不绕过上限刷来客。 */
  var keptRounds = [];
  rounds.forEach(function (r) {
    var rStore = _scw344StoreById(r.storeId);
    if (!rStore || !_scw344Open(rStore)) { keptRounds.push(r); return; }
    var concurrent = keptRounds.filter(function (x) {
      var xs = _scw344StoreById(x.storeId);
      return xs && _scw344Open(xs) && r.startDay < x.endDay && x.startDay < r.endDay;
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
  /* 轮次须与总账对得上：真办一轮 stats 同步记一笔，条数/
   * 花费超过总账的是自报的。按轮次号从新到旧认，假台账
   * 塞在前面也挤不掉真轮次。 */
  var rawStats = (st.stats && typeof st.stats === 'object' && !Array.isArray(st.stats)) ? st.stats : {};
  var budget = {
    borrow: Math.round(_scw344Num(rawStats.borrow, 0, 100000, 0)),
    relief: Math.round(_scw344Num(rawStats.relief, 0, 100000, 0)),
    spent: Math.round(_scw344Num(rawStats.spent, 0, 100000000, 0)),
  };
  var byNew = keptRounds.slice().sort(function (a, b) {
    return (+String(b.id).slice(7) || 0) - (+String(a.id).slice(7) || 0);
  });
  var recognized = Object.create(null), usedKind = { borrow: 0, relief: 0 }, usedSpent = 0;
  byNew.forEach(function (r) {
    if (usedKind[r.kind] >= budget[r.kind]) return;
    if (usedSpent + r.cost > budget.spent) return;
    recognized[r.id] = 1;
    usedKind[r.kind]++;
    usedSpent += r.cost;
  });
  keptRounds = keptRounds.filter(function (r) { return recognized[r.id]; });
  st.rounds = keptRounds;
  st.rounds.forEach(function (r) {
    var m = String(r.id).match(/^scw344-(\d+)$/);
    if (m) st.seq = Math.max(st.seq, Math.round(+m[1]) || 0);
  });
  var cooldowns = {};
  var rawC = (st.cooldowns && typeof st.cooldowns === 'object' && !Array.isArray(st.cooldowns)) ? st.cooldowns : {};
  Object.keys(rawC).slice(0, 200).forEach(function (k) {
    if (!_scw344StoreKeyOk(k)) return;
    var raw = (rawC[k] && typeof rawC[k] === 'object' && !Array.isArray(rawC[k])) ? rawC[k] : {};
    cooldowns[k] = {
      borrow: Math.round(_scw344Num(raw.borrow, 0, today + P.borrow.days + P.borrow.cooldownDays + 7, 0)),
      relief: Math.round(_scw344Num(raw.relief, 0, today + P.relief.days + P.relief.cooldownDays + 7, 0)),
    };
  });
  /* 冷却以轮次本身为准：冷却表被自报清零也绕不过，办完
   * 的轮次照样歇满。轮次被台账挤出后冷却表仍在，两处取大。 */
  st.rounds.forEach(function (r) {
    var key = String(r.storeId);
    if (!cooldowns[key]) cooldowns[key] = { borrow: 0, relief: 0 };
    var until = r.endDay + P[r.kind].cooldownDays;
    if (until > cooldowns[key][r.kind]) cooldowns[key][r.kind] = until;
  });
  st.cooldowns = cooldowns;
  var stats = (st.stats && typeof st.stats === 'object' && !Array.isArray(st.stats)) ? st.stats : {};
  st.stats = {
    borrow: Math.round(_scw344Num(stats.borrow, 0, 100000, 0)),
    relief: Math.round(_scw344Num(stats.relief, 0, 100000, 0)),
    spent: Math.round(_scw344Num(stats.spent, 0, 100000000, 0)),
  };
  st.log = (Array.isArray(st.log) ? st.log : []).filter(function (x) { return x && typeof x === 'object' && x.text; })
    .slice(0, P.logCap).map(function (x) {
      return { day: Math.round(_scw344Num(x.day, 0, 100000, 0)), text: String(x.text).slice(0, 420) };
    });
  Object.keys(st).forEach(function (k) {
    if (['v', 'seq', 'lastTickDay', 'rounds', 'cooldowns', 'stats', 'log'].indexOf(k) < 0) delete st[k];
  });
  return st;
}
function _scw344Peek() {
  if (!_scw344HasState()) return null;
  try { return _scw344Clean(GAME.state.cross.storecrew344); } catch (e) { return null; }
}
function _scw344Ensure() {
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return null;
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object' || Array.isArray(GAME.state.cross)) {
    GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  if (!_scw344HasState()) GAME.state.cross.storecrew344 = _scw344Blank(_scw344Day());
  return _scw344Clean(GAME.state.cross.storecrew344);
}
/* 读档后以存档为准：传存档里的 storecrew344，旧档传 undefined 删掉残留。 */
function storeCrew344Restore(saved) {
  if (arguments.length === 0) return _scw344Peek();
  _scw344Msg = ''; /* 上一局的话不带进这一局 */
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return null;
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object' || Array.isArray(GAME.state.cross)) {
    GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  if (saved && typeof saved === 'object' && !Array.isArray(saved)) {
    GAME.state.cross.storecrew344 = _scw344Clean(JSON.parse(JSON.stringify(saved)));
  } else {
    delete GAME.state.cross.storecrew344;
  }
  return _scw344Peek();
}
function _scw344Log(st, day, text) {
  st.log.unshift({ day: day, text: text });
  if (st.log.length > STORECREW344_PARAMS.logCap) st.log.length = STORECREW344_PARAMS.logCap;
  try { if (typeof feedAdd === 'function') feedAdd('运营管理中心', '班组', text, '门店'); } catch (e) {}
}
function _scw344RoundFor(st, storeId, day) {
  if (!st) return null;
  var found = null;
  st.rounds.forEach(function (r) {
    if (String(r.storeId) === String(storeId) && day >= r.startDay && day < r.endDay) found = r;
  });
  return found;
}
function _scw344PendingFor(st, storeId, day) {
  if (!st) return null;
  var found = null;
  st.rounds.forEach(function (r) {
    if (String(r.storeId) === String(storeId) && r.startDay > day) found = r;
  });
  return found;
}
function _scw344TightLabel(v) {
  if (!v.known) return '暂缺';
  if (v.gapTotal >= STORECREW344_PARAMS.relief.gapLine) return '人手吃紧';
  if (v.gapTotal >= STORECREW344_PARAMS.borrow.gapLine) return '人手偏紧';
  if (v.gapTotal >= 1) return '差一个人';
  /* v3.81：当班比应到多出一大截不叫齐整，明说人手宽裕，
   * 免得当班 26 人、应到 12 人还写岗位齐整正好够。 */
  if ((v.surplus || 0) >= 4) return '人手宽裕';
  return '岗位齐整';
}

/* 一家店今天的班组岗位（只读现算）：五岗应到/当班/缺口、
 * 最缺哪岗，两个动作能不能办、花多少钱、来客约多几成也
 * 一并说清。只看不落键。 */
function storeCrew344View(storeOrId, day) {
  var P = STORECREW344_PARAMS;
  var store = _scw344ResolveStore(storeOrId);
  var today = (day == null) ? _scw344Day() : Math.round(_scw344Num(day, 0, 100000, _scw344Day()));
  var view = { store: store || null, today: today, dateText: _scw344Date(today),
    open: false, seats: 0, revenue: null, revenueKnown: false, idle: false,
    known: false, sourceText: '', kindText: '',
    staffTotal: null, onDuty: null, rosterMode: 'standard', rosterText: '',
    roles: [], needTotal: null, gapTotal: null, surplus: 0,
    worstRole: null, tightScore: 0, tightLabel: '暂缺',
    activeRound: false, activeKind: '', pending: false, concurrent: 0,
    actions: {}, why: '' };
  STORECREW344_KINDS.forEach(function (k) {
    view.actions[k.key] = { kind: k.key, name: k.name, can: false, why: '',
      cost: 0, bonus: 0, bonusPct: 0, days: P[k.key].days, hands: P[k.key].hands,
      startDay: today + 1, endDay: today + 1 + P[k.key].days,
      gapAfter: null, cooldownUntil: 0, concurrent: 0 };
  });
  if (!store) { view.why = '没找到这家店。'; return view; }
  view.open = _scw344Open(store);
  view.kindText = String(store.kind || '');
  view.revenue = (typeof store.revenue === 'number' && isFinite(store.revenue))
    ? Math.round(_scw344Num(store.revenue, 0, 100000000, 0)) : null;
  view.revenueKnown = view.revenue != null;
  view.idle = view.revenueKnown && view.revenue < P.idleRevenue;
  if (!view.open) {
    view.why = '这家店眼下没在营业，班组没班可上，等开起来再看。';
    STORECREW344_KINDS.forEach(function (k) { view.actions[k.key].why = view.why; });
    return view;
  }
  var staffOk = typeof store.staff === 'number' && isFinite(store.staff) && store.staff > 0;
  var seatsOk = typeof store.seats === 'number' && isFinite(store.seats) && store.seats > 0;
  if (staffOk && seatsOk) {
    view.known = true;
    view.seats = Math.min(1000, Math.floor(store.seats));
    view.staffTotal = Math.min(200, Math.floor(store.staff));
    view.rosterMode = _scw344RosterMode(store.id, today);
    view.rosterText = view.rosterMode === 'lean' ? '精简排班'
      : view.rosterMode === 'full' ? '充足排班' : '标准排班';
    /* 当班人数：精简班到岗少一截、标准班留一截轮休、充足
     * 班全员到岗。不超过店员总数，不编人。 */
    var dutyRate = view.rosterMode === 'lean' ? 0.8
      : view.rosterMode === 'full' ? 1 : 0.92;
    view.onDuty = Math.max(1, Math.min(view.staffTotal, Math.round(view.staffTotal * dutyRate)));
    var need = _scw344Need(store, view.seats);
    var have = _scw344Allocate(need, view.onDuty);
    view.needTotal = 0;
    view.gapTotal = 0;
    view.roles = STORECREW344_ROLES.map(function (r) {
      var gap = Math.max(0, need[r.key] - have[r.key]);
      view.needTotal += need[r.key];
      view.gapTotal += gap;
      return { key: r.key, name: r.name, need: need[r.key], have: have[r.key], gap: gap };
    });
    view.roles.forEach(function (r) {
      if (r.gap > 0 && (!view.worstRole || r.gap > view.worstRole.gap ||
          (r.gap === view.worstRole.gap &&
            r.gap / r.need > view.worstRole.gap / view.worstRole.need))) {
        view.worstRole = { key: r.key, name: r.name, need: r.need, have: r.have, gap: r.gap };
      }
    });
    view.surplus = Math.max(0, view.onDuty - view.needTotal);
    view.tightScore = Math.round(_scw344Num(
      (view.needTotal > 0 ? view.gapTotal / view.needTotal : 0) * 220 +
      (view.rosterMode === 'lean' ? 10 : 0), 0, 100, 0));
    view.sourceText = '各岗应到按座位' +
      (view.kindText ? '和' + view.kindText + '业态' : '') +
      '算，当班人数按店员总数和' + view.rosterText + '分到各岗';
  }
  view.tightLabel = _scw344TightLabel(view);
  var st = _scw344Peek();
  var activeRound = _scw344RoundFor(st, store.id, today);
  view.activeRound = !!activeRound;
  view.activeKind = activeRound ? activeRound.kind : '';
  view.pending = !!_scw344PendingFor(st, store.id, today);
  STORECREW344_KINDS.forEach(function (k) {
    var a = view.actions[k.key], kp = P[k.key];
    a.cooldownUntil = (st && st.cooldowns[String(store.id)])
      ? Math.round(_scw344Num(st.cooldowns[String(store.id)][k.key], 0, 100000, 0)) : 0;
    if (st) st.rounds.forEach(function (r) {
      if (!(a.startDay < r.endDay && r.startDay < a.endDay)) return;
      var rs = _scw344StoreById(r.storeId);
      if (rs && _scw344Open(rs)) a.concurrent++; /* 停业店不占三家名额 */
    });
    a.cost = Math.min(kp.costCap, kp.costBase + view.seats * kp.costPerSeat);
    if (view.known) {
      a.bonus = Math.round(Math.min(kp.bonusCap,
        kp.bonusBase + view.tightScore * kp.bonusSlope) * 10000) / 10000;
      a.gapAfter = Math.max(0, view.gapTotal - kp.hands);
    }
    a.bonusPct = Math.round(a.bonus * 1000) / 10;
    if (view.activeRound) {
      a.why = _scw344KindName(view.activeKind) + '已经办着了，这几天先把这一轮用完，不用再安排。';
    } else if (view.pending) {
      a.why = '已经安排好了，' + _scw344Date(today + 1) + '起就管用，这几天先等着。';
    } else if (a.cooldownUntil > today) {
      a.why = '上一轮' + k.name + '刚办完，先缓一缓，' + _scw344Date(a.cooldownUntil) +
        '之后再看要不要办。';
    } else if (!view.known) {
      a.why = '这家店店员和座位的账暂缺，先等人数记进来再看要不要' + k.name + '，不凭空花钱。';
    } else if (!view.revenueKnown) {
      a.why = '这家店营收的账暂缺，还看不出忙不忙，先等营收记进来再看要不要' + k.name + '，不凭空花钱。';
    } else if (view.idle) {
      a.why = '这家店眼下生意淡、日营收约 ' + _scw344Money(view.revenue) +
        '，班组还招呼得过来，先把客人招回来，' + k.name + '这笔钱等单子多了再花。';
    } else if (view.gapTotal < kp.gapLine && k.key === 'borrow') {
      a.why = view.gapTotal === 0
        ? '五岗都齐了、当班 ' + view.onDuty + ' 人' +
          (view.surplus > 0 ? '、比应到多 ' + view.surplus + ' 人' : '正好够用') +
          '，眼下借调是白花钱。'
        : '当班只缺 ' + view.gapTotal + ' 人，班组自己顶一顶就过去了，眼下借调是白花钱。';
    } else if (view.gapTotal < kp.gapLine) {
      a.why = view.gapTotal === 0
        ? '五岗都齐了、当班 ' + view.onDuty + ' 人' +
          (view.surplus > 0 ? '、比应到多 ' + view.surplus + ' 人' : '正好够用') +
          '，眼下加派替班班组是白花钱。'
        : '当班缺 ' + view.gapTotal + ' 人，还没缺到要加派一整班替班班组' +
          (view.gapTotal >= P.borrow.gapLine
            ? '，先跨店借调支援就够了。' : '，眼下加派是白花钱。');
    } else if (a.concurrent >= P.maxStores) {
      a.why = '这几天已经有三家店借调着人手或加派着替班班组了，能抽的人就这么多，先紧着最吃紧的那几家。';
    } else a.can = true;
  });
  view.concurrent = Math.max(view.actions.borrow.concurrent, view.actions.relief.concurrent);
  return view;
}
/* 人手最吃紧的营业店（只读）：缺的人越多、缺的比例越高排越前。 */
function storeCrew344Tightest(day) {
  return _scw344Stores().filter(_scw344Open)
    .map(function (s) { return storeCrew344View(s, day); })
    .sort(function (a, b) {
      var ag = a.gapTotal == null ? -1 : a.gapTotal;
      var bg = b.gapTotal == null ? -1 : b.gapTotal;
      return (bg - ag) || (b.tightScore - a.tightScore);
    });
}
/* 办着的那轮增量（只摆数、不进账）：没办、日子不对、店没
 * 营业恒 0。 */
function storeCrew344Bonus(storeOrId, day) {
  var st = _scw344Peek();
  if (!st) return 0;
  var store = _scw344ResolveStore(storeOrId);
  if (!store || _scw344BadId(store.id) || !_scw344Open(store)) return 0;
  var d = (day == null) ? _scw344Day() : Math.round(_scw344Num(day, 0, 100000, _scw344Day()));
  var round = _scw344RoundFor(st, store.id, d);
  if (!round) return 0;
  return Math.max(0, Math.min(STORECREW344_PARAMS[round.kind].bonusCap, round.bonus));
}
/* 因果单一出口：借调支援/替班班组只从这里多带一截来客，
 * 单独至多多 0.5/0.7 个百分点，且与打包台、帮厨、补货、
 * 差评回访、设备食安、配送、收银合起来至多多 2%，与宏观
 * 形势合起来至多多一成。没办恒为 1（且不读那六个既有出
 * 口，开局零变化）；那几截已经把客人带满时，这里一截不多
 * 带。向下取四位小数，免得四舍五入顶过上限。 */
function storeCrew344TrafficFactor(storeOrId, day) {
  var bonus = storeCrew344Bonus(storeOrId, day);
  if (!(bonus > 0)) return 1;
  var store = _scw344ResolveStore(storeOrId);
  var d = (day == null) ? _scw344Day() : Math.round(_scw344Num(day, 0, 100000, _scw344Day()));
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
  try {
    if (typeof storeCheckout343TrafficFactor === 'function') {
      var checkoutF = +storeCheckout343TrafficFactor(store, d);
      if (isFinite(checkoutF) && checkoutF > 0) others *= checkoutF;
    }
  } catch (e) {}
  var cap = (1 + STORECREW344_PARAMS.sharedCap) / others - 1;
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
function _scw344Gate(fee, opts, what) {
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
    msg: (gate.reason || '这件大事须你亲手拍板') + '。' + what + '要花 ' + _scw344Money(fee) + '，没确认之前一分钱不动。',
  };
}
function _scw344GateRollback(opts) {
  try { if (typeof governanceMajorGateRollback === 'function') governanceMajorGateRollback(opts); } catch (e) {}
}
function _scw344GateCommit(opts) {
  try { if (typeof governanceMajorGateCommit === 'function') governanceMajorGateCommit(opts); } catch (e) {}
}
function _scw344Opts(opts) {
  return (opts && typeof opts === 'object' && !Array.isArray(opts)) ? opts : {};
}
/* 老板亲手安排一轮：先核够不够格与重复，全过了才真扣钱、
 * 才落键；拒绝时一分不动。明天起管用，管四到五天。 */
var _scw344Busy = false;
function storeCrew344Arrange(storeId, kind, opts) {
  if (_scw344Busy) {
    return { ok: false, reason: 'busy', msg: '上一轮借调替班的事还在办，先等它办完再安排，钱一分没动。' };
  }
  _scw344Busy = true;
  try { return _scw344ArrangeInner(storeId, kind, opts); }
  finally { _scw344Busy = false; }
}
function _scw344ArrangeInner(storeId, kind, opts) {
  opts = _scw344Opts(opts);
  if (!_scw344KindOk(kind)) {
    return { ok: false, reason: 'none', msg: '没找着这种办法，先看各店哪岗缺人再安排。' };
  }
  var view = storeCrew344View(storeId);
  var a = view.actions[kind];
  if (!a.can) return { ok: false, reason: 'blocked', msg: a.why, view: view };
  var what = '给' + view.store.name + a.name;
  var blocked = _scw344Gate(a.cost, opts, what);
  if (blocked) { blocked.view = view; return blocked; }
  var gapText = '当班缺 ' + view.gapTotal + ' 人' +
    (view.worstRole ? '、最缺' + view.worstRole.name + '（缺 ' + view.worstRole.gap + ' 人）' : '');
  var why = kind === 'borrow'
    ? '跨店借调支援：' + view.store.name + gapText +
      '，从人手宽裕的店借两个人过来顶岗，管五天'
    : '加派替班班组：' + view.store.name + gapText +
      '，加派一整班四个人轮着顶岗，管四天';
  var paid = false;
  try {
    paid = !!(typeof GAME !== 'undefined' && GAME.mut && GAME.mut.money &&
      typeof GAME.mut.money.spend === 'function' &&
      GAME.mut.money.spend(a.cost, why,
        { acct: 'misc',
          bizRef: { type: 'storecrew344', id: String(view.store.id) }, memo: why }));
  } catch (e) { paid = false; }
  if (!paid) {
    _scw344GateRollback(opts);
    return { ok: false, reason: 'cash', view: view,
      msg: '现金不够，这轮' + a.name + '先放一放，店里先把排班排扎实。' };
  }
  _scw344GateCommit(opts);
  var st = _scw344Ensure();
  var round = { id: 'scw344-' + (++st.seq), kind: kind, storeId: view.store.id,
    storeName: String(view.store.name || '门店'), day: view.today,
    startDay: a.startDay, endDay: a.endDay, cost: a.cost, bonus: a.bonus,
    gap: view.gapTotal, worstRole: view.worstRole ? view.worstRole.key : '',
    endedLogged: false };
  st.rounds.unshift(round);
  while (st.rounds.length > STORECREW344_PARAMS.roundCap) {
    var endedIx = -1;
    for (var ri = st.rounds.length - 1; ri >= 0; ri--) {
      if (st.rounds[ri].endDay <= view.today) { endedIx = ri; break; }
    }
    if (endedIx < 0) break;
    st.rounds.splice(endedIx, 1);
  }
  if (!st.cooldowns[String(view.store.id)]) {
    st.cooldowns[String(view.store.id)] = { borrow: 0, relief: 0 };
  }
  st.cooldowns[String(view.store.id)][kind] =
    a.endDay + STORECREW344_PARAMS[kind].cooldownDays;
  if (kind === 'borrow') st.stats.borrow += 1; else st.stats.relief += 1;
  st.stats.spent += a.cost;
  var text = view.store.name + gapText + '（店员 ' + view.staffTotal +
    ' 人、' + view.rosterText + '当班约 ' + view.onDuty + ' 人、应到 ' +
    view.needTotal + ' 人），老板' +
    (kind === 'borrow'
      ? '安排了跨店借调支援：从人手宽裕的店借两个人过来顶岗'
      : '加派了替班班组：一整班四个人轮着顶岗') +
    '，花了 ' + _scw344Money(a.cost) + '。' + _scw344Date(a.startDay) +
    '起当班缺口约剩 ' + a.gapAfter + ' 人，人手够了招呼跟得上，客人愿意再来，来客约多 ' +
    a.bonusPct + '%（与打包台、帮厨、回访、设备食安、配送、收银合起来至多多 2%），管到' +
    _scw344Date(a.endDay - 1) + '。';
  _scw344Log(st, view.today, text);
  _scw344Msg = '✔ ' + text;
  return { ok: true, round: round, cost: a.cost, bonus: a.bonus, msg: _scw344Msg };
}
function storeCrew344Borrow(storeId, opts) { return storeCrew344Arrange(storeId, 'borrow', opts); }
function storeCrew344Relief(storeId, opts) { return storeCrew344Arrange(storeId, 'relief', opts); }
/* 日界：把办完的轮次补记一笔。没办过不建状态、不落键；重
 * 复调、跳天调都只记一次。 */
function storeCrew344Tick(day) {
  var st = _scw344Peek();
  if (!st) return { ended: 0 };
  var today = (day == null) ? _scw344Day()
    : Math.min(_scw344Day(), Math.round(_scw344Num(day, 0, 100000, _scw344Day())));
  var ended = 0;
  st.rounds.forEach(function (r) {
    if (!r.endedLogged && r.endDay <= today) {
      r.endedLogged = true;
      ended++;
      _scw344Log(st, r.endDay, r.storeName + '的' + _scw344KindName(r.kind) + '到' +
        _scw344Date(r.endDay - 1) + '就办完了，借来的人回原店，班组回到平常的样子，缺不缺人再看这几天的班。');
    }
  });
  if (today > st.lastTickDay) st.lastTickDay = today;
  return { ended: ended };
}

/* ---------- 总部总览卡：各店班组岗位 + 两个亲手动作 ---------- */
function _scw344Pill(v) {
  if (!v.known) return { cls: 'storecrew-pill storecrew-mid', mark: '■', label: '岗位暂缺' };
  if (v.tightLabel === '人手吃紧') return { cls: 'storecrew-pill storecrew-warn', mark: '▲', label: '人手吃紧' };
  if (v.tightLabel === '岗位齐整') return { cls: 'storecrew-pill storecrew-good', mark: '●', label: '岗位齐整' };
  if (v.tightLabel === '人手宽裕') return { cls: 'storecrew-pill storecrew-good', mark: '●', label: '人手宽裕' };
  return { cls: 'storecrew-pill storecrew-mid', mark: '▲', label: v.tightLabel };
}
function storeCrew344CardHTML() {
  storeCrew344Tick();
  var stores = _scw344Stores().filter(_scw344Open);
  var h = '<style>' +
    '.storecrew{font-size:13px;line-height:1.55}' +
    '.storecrew-note{opacity:.82;margin:4px 0}' +
    '.storecrew-msg{margin:6px 0;padding:8px 10px;border:1px solid rgba(128,128,128,.45);border-radius:8px}' +
    '.storecrew-row{padding:8px 0;border-top:1px solid rgba(128,128,128,.28)}' +
    '.storecrew-line{display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap;margin:2px 0}' +
    '.storecrew-pill{display:inline-block;padding:1px 8px;border:1px solid currentColor;border-radius:999px;font-size:12px}' +
    '.storecrew-good{color:#2e7d4f}.storecrew-mid{color:#9a6b12}.storecrew-warn{color:#b3372c}' +
    '.storecrew-go{min-height:44px;margin:4px 6px 4px 0;padding:8px 14px;cursor:pointer}' +
    '.storecrew-log{margin-top:8px;border-top:1px solid rgba(128,128,128,.28);padding-top:6px}' +
    '</style>';
  h += '<div class="storecrew">';
  h += '<div class="storecrew-note">看看每家店班组岗位齐不齐：店长、厨师、服务员、收银、' +
    '打包五岗各应到几人、当班几人、缺几人，哪家账暂缺就明说暂缺。缺口明显的店可以跨店' +
    '借调支援管五天，缺口更大的店可以加派替班班组管四天，人手够了招呼跟得上、客人愿意' +
    '再来，来客约多一截（至多多 0.7%，与打包台、帮厨、回访、设备食安、配送、收银合起来' +
    '至多多 2%）。</div>';
  if (_scw344Msg) h += '<div class="storecrew-msg" role="status" aria-live="polite">' + _scw344Esc(_scw344Msg) + '</div>';
  if (!stores.length) {
    h += '<div class="storecrew-note">眼下没有营业中的门店，班组没班可上，等门店开起来再看。</div></div>';
    return h;
  }
  var views = stores.map(function (s) { return storeCrew344View(s); });
  var worst = storeCrew344Tightest()[0];
  var roleGap = {};
  STORECREW344_ROLES.forEach(function (r) { roleGap[r.key] = 0; });
  views.forEach(function (v) {
    v.roles.forEach(function (r) { roleGap[r.key] += r.gap; });
  });
  var worstRoleAll = null;
  STORECREW344_ROLES.forEach(function (r) {
    if (roleGap[r.key] > 0 && (!worstRoleAll || roleGap[r.key] > worstRoleAll.gap)) {
      worstRoleAll = { name: r.name, gap: roleGap[r.key] };
    }
  });
  h += '<div class="storecrew-note">' + _scw344Esc(worst.dateText) + ' · 眼下人手最吃紧的是' +
    _scw344Esc(worst.store.name) + '：' +
    (worst.known
      ? '当班缺 ' + worst.gapTotal + ' 人（' + _scw344Esc(worst.tightLabel) + '）' +
        (worst.worstRole
          ? '，最缺' + _scw344Esc(worst.worstRole.name) + '、缺 ' + worst.worstRole.gap + ' 人'
          : '') + '。'
      : '岗位的账暂缺。') +
    (worstRoleAll
      ? '全公司最缺的是' + _scw344Esc(worstRoleAll.name) + '，各店合计缺 ' + worstRoleAll.gap + ' 人。'
      : '全公司五岗都齐了。') + '</div>';
  views.forEach(function (v) {
    var pill = _scw344Pill(v);
    h += '<div class="storecrew-row">' +
      '<div class="storecrew-line"><span><b>' + _scw344Esc(v.store.name) + '</b></span>' +
      '<span><span class="' + pill.cls + '">' + pill.mark + ' ' + _scw344Esc(pill.label) + '</span> <b>' +
      (v.known
        ? '当班 ' + v.onDuty + ' 人 · 应到 ' + v.needTotal + ' 人 · 缺 ' + v.gapTotal + ' 人' +
          (v.surplus > 0 ? ' · 多出 ' + v.surplus + ' 人' : '')
        : '班组岗位暂缺') +
      '</b></span></div>';
    if (v.known) {
      h += '<div class="storecrew-line"><span>' +
        v.roles.map(function (r) {
          return _scw344Esc(r.name) + ' ' + r.have + '/' + r.need +
            (r.gap > 0 ? '（缺 ' + r.gap + '）' : '');
        }).join(' · ') + '</span></div>' +
        '<div class="storecrew-note">店员 ' + v.staffTotal + ' 人、' + v.seats + ' 个座位' +
        (v.kindText ? '、' + _scw344Esc(v.kindText) : '') + '，' + _scw344Esc(v.rosterText) +
        (v.worstRole
          ? '；最缺' + _scw344Esc(v.worstRole.name) + '、缺 ' + v.worstRole.gap + ' 人'
          : v.surplus > 0
            ? '；五岗都齐了，多出的 ' + v.surplus + ' 人在前厅招呼、轮着支援'
            : '；五岗都齐了') +
        (v.revenueKnown ? '' : '；营收的账暂缺') +
        '。' + _scw344Esc(v.sourceText) + '。</div>';
    } else {
      h += '<div class="storecrew-note">这家店店员和座位的账暂缺，先等人数记进来再看，不摆假数。</div>';
    }
    STORECREW344_KINDS.forEach(function (k) {
      var a = v.actions[k.key];
      if (a.can) {
        h += '<div class="storecrew-line"><span>' + _scw344Esc(_scw344Date(a.startDay)) +
          '起借来 ' + a.hands + ' 人顶岗，当班缺口约剩 ' + a.gapAfter +
          ' 人，招呼跟得上、客人愿意再来，来客约多</span><b>' +
          a.bonusPct + '%</b></div>' +
          '<button class="actBtn storecrew-go" style="min-height:44px" onclick="storeCrew344Act(\'' +
          _scw344Esc(String(v.store.id)).replace(/'/g, '') + '\',\'' + k.key + '\')">' +
          _scw344Esc(k.name) + ' · ' + _scw344Money(a.cost) + '</button>';
      } else {
        h += '<div class="storecrew-note">' + _scw344Esc(k.name) + '：' + _scw344Esc(a.why) + '</div>';
      }
    });
    h += '</div>';
  });
  var st = _scw344Peek();
  if (st && st.log.length) {
    h += '<div class="storecrew-log">';
    st.log.slice(0, 4).forEach(function (e) {
      h += '<div class="storecrew-note">' + _scw344Esc(e.text) + '</div>';
    });
    h += '</div>';
  }
  h += '</div>';
  return h;
}
function storeCrew344Refresh() {
  try {
    var box = (typeof document !== 'undefined') ? document.getElementById('storecrew344Box') : null;
    if (box) box.innerHTML = storeCrew344CardHTML();
  } catch (e) {}
}
function storeCrew344Act(storeId, kind) {
  var r = storeCrew344Arrange(storeId, kind, {});
  if (r && r.needFounderConfirm) {
    var yes = false;
    try { yes = typeof confirm === 'function' && !!confirm(r.msg + '\n确认要办吗？'); } catch (e) {}
    if (yes) r = storeCrew344Arrange(storeId, kind, { founderConfirmed: true });
  }
  if (!r.ok) _scw344Msg = r.msg;
  storeCrew344Refresh();
  return r;
}
function storeCrew344Mount(el) {
  if (!el || typeof document === 'undefined') return false;
  var card = document.createElement('div');
  card.className = 'miniCard glass';
  card.style.marginBottom = '12px';
  card.innerHTML = '<h4>班组岗位</h4><div id="storecrew344Box">' + storeCrew344CardHTML() + '</div>';
  el.appendChild(card);
  return true;
}
