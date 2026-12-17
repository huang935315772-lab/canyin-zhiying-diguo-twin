/* ================= 门店逐单备料账（sandbox/order-inv-ops.js）v3.34 =================
 * 门店经营模拟第三小步：在 v3.28 订单流、v3.31 厨房三道工序
 * 之上，把每一单吃掉多少料摆到台面上，再给老板一个亲手能办
 * 的动作，不另造一本营收账：
 *   ① 逐单扣减只读现账现算：日订单量读订单流现账（有订单流
 *      就读它的单量与堂食/自取/外卖占比，没有就按同一把尺
 *      折），每单用料分主料/辅料/调料/包装四类、按业态克数
 *      不同（火锅主料重、烘焙饮品包装重），算出当日四类料各
 *      扣多少克；当日备料量按店规模座位派生，两边一比得出备
 *      料充足率、哪类料先见底、预计哪个时段售罄（午市/晚市/
 *      夜宵）、缺口多少。同样的一天同样的店，读数每次都一样；
 *      只摆数时不乘任何账、不落键、不动钱，开局数字零变化；
 *      关着门的店、没有营业店都明说，不摆假数；
 *   ② 老板亲手一动作：备料吃紧（预计售罄）的店可加急补货，
 *      补的正是先见底那类料的缺口，花一笔钱管三天（明天起），
 *      大额走与其它部门同一道核对门。备料够用、已经补着、刚
 *      补完还在歇、现金不够、店没营业，都拒绝且一分不动、不
 *      落键；同一家店同一时间只补一轮，全公司同时至多三家，
 *      补完歇四天才能再补，防连点刷来客；
 *   ③ 因果单一出口：补货多带的来客不从本文件直接进账，只把
 *      增量摆给厨房那一处（kitchen331TrafficFactor）做差额合
 *      并——补货单独至多多 0.8 个百分点，与打包台、帮厨合起
 *      来仍至多多 2%，同一批客人不重复算。没补货时增量恒为
 *      0，厨房那一处的返回值与旧版逐位一致。钱只经
 *      GAME.mut.money.spend 真扣一次。
 * 状态挂 GAME.state.cross.orderinv334（随全量克隆进存档，格
 * 式仍为 1），只在真补货成功后才建；旧档没有这一格照常打
 * 开。文案只写游戏世界里的事（哪类料先见底、哪个时段售罄、
 * 花多少钱、哪天起管用）。
 * 集成（集成组）：本文件排在 kitchen-queue-ops.js 之后拼入；
 * 总部总览挂 orderInvMount(el) 一行；日界调 orderInvTick(day)
 * 一行（不调也不丢账，打开牌子会把补完的日子补记）；读档后
 * 调 orderInvRestore(存档里的 cross.orderinv334，旧档传
 * undefined)。来客影响已在 kitchen331TrafficFactor 里做差额
 * 合并（读 orderInvRestockBonus），集成组不要再另接一处。 */
var ORDERINV334_PARAMS = {
  days: 3,               /* 加急补货一轮管三天，明天起 */
  cooldownDays: 4,       /* 补完后歇四天才能再补 */
  maxStores: 3,          /* 全公司同时至多三家店补着货 */
  bonusCap: 0.008,       /* 补货来客单独至多多 0.8 个百分点 */
  bonusBase: 0.003,      /* 缺口越大好处越接近上限 */
  bonusSlope: 0.010,
  avgTicket: 33,         /* 每单大约花的钱，与订单流同一把尺 */
  prepOrdersPerSeat: 2.75, /* 备料底子：每座位按这么多单的量备（见下四类克数） */
  costBase: 180,         /* 加急一趟的底子钱（叫车、加急费） */
  costCap: 20000,
  /* 全天单量在三个时段的分布：午市约三成八、晚市约四成二、
   * 夜宵约两成；备料只够撑到哪一段，就预计那一段售罄。 */
  lunchShare: 0.38, dinnerCumShare: 0.80,
  roundCap: 60, logCap: 40,
};
/* 四类料：每座位当日备多少克（店越大备得越多），缺口补货每
 * 公斤大约多少钱。备料量只认座位，用料量认单量与业态，两边
 * 一比，忙店自然吃紧、闲店自然宽裕。 */
var ORDERINV334_CATS = [
  { key: 'main',   name: '主料', prepPerSeatG: 560, pricePerKg: 38 },
  { key: 'side',   name: '辅料', prepPerSeatG: 360, pricePerKg: 16 },
  { key: 'season', name: '调料', prepPerSeatG: 64,  pricePerKg: 45 },
  { key: 'pack',   name: '包装', prepPerSeatG: 44,  pricePerKg: 12 },
];
/* 每单用料按业态（克）：火锅烧烤主料重，烘焙饮品快餐包装重，
 * 日料轻、饮品主料最轻。包装那类还要看外带多少，另行折算。 */
var ORDERINV334_KINDS = [
  { key: 'huoguo',  name: '火锅', words: ['火锅', '涮'],           per: { main: 260, side: 150, season: 28, pack: 10 } },
  { key: 'shaokao', name: '烧烤', words: ['烧烤', '烤肉', '烤串'], per: { main: 240, side: 90,  season: 22, pack: 12 } },
  { key: 'hongbei', name: '烘焙', words: ['烘焙', '面包', '甜品', '蛋糕'], per: { main: 120, side: 70, season: 10, pack: 24 } },
  { key: 'yinpin',  name: '饮品', words: ['饮品', '咖啡', '茶饮', '奶茶'], per: { main: 40,  side: 30,  season: 6,  pack: 28 } },
  { key: 'rishi',   name: '日料', words: ['日料', '寿司', '日本'], per: { main: 140, side: 80,  season: 10, pack: 18 } },
  { key: 'xican',   name: '西餐', words: ['西餐', '牛排', '披萨'], per: { main: 170, side: 110, season: 12, pack: 16 } },
  { key: 'kuaican', name: '快餐', words: ['快餐', '简餐', '小吃'], per: { main: 150, side: 90,  season: 14, pack: 26 } },
  { key: 'zhongcan', name: '中餐', words: [],                      per: { main: 190, side: 130, season: 16, pack: 14 } },
];
var _oi334Msg = '';
function _oi334Num(v, lo, hi, dft) {
  var n = +v;
  if (!isFinite(n)) return dft;
  return Math.max(lo, Math.min(hi, n));
}
function _oi334BadId(id) {
  return id == null || id === '' || id === '__proto__' || id === 'constructor' || id === 'prototype';
}
function _oi334Day() {
  try { return Math.floor(GAME.state.time.day); } catch (e) {}
  try { return (typeof gDay !== 'undefined' && isFinite(+gDay)) ? Math.floor(+gDay) : 214; } catch (e) { return 214; }
}
function _oi334Date(day) {
  try { if (typeof fmtDate === 'function') return fmtDate(day); } catch (e) {}
  var dt = new Date(2026, 4, 4 + (Math.round(day) - 1)); /* 开业那天是 2026年5月4日 */
  return dt.getFullYear() + '年' + (dt.getMonth() + 1) + '月' + dt.getDate() + '日';
}
function _oi334Money(n) { return '¥' + Math.round(n || 0).toLocaleString('zh-CN'); }
function _oi334Esc(s) {
  return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;')
    .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
function _oi334Stores() {
  try {
    var list = (typeof GAME !== 'undefined' && GAME.state && GAME.state.stores) ? GAME.state.stores.list : null;
    return Array.isArray(list) ? list.filter(function (s) { return s && !_oi334BadId(s.id); }) : [];
  } catch (e) { return []; }
}
function _oi334StoreById(id) {
  var found = null;
  _oi334Stores().forEach(function (s) { if (String(s.id) === String(id)) found = s; });
  return found;
}
/* 直传门店对象也只认真实名单里那一家：名单上没有的假店
 * 对象一律当没找到，假店自带的座位营收不算数、不花钱。 */
function _oi334ResolveStore(storeOrId) {
  if (storeOrId && typeof storeOrId === 'object') {
    return _oi334BadId(storeOrId.id) ? null : _oi334StoreById(storeOrId.id);
  }
  return _oi334StoreById(storeOrId);
}
function _oi334Open(store) { return !!store && (!store.status || store.status === '营业中'); }
function _oi334Seats(store) {
  return (store && typeof store.seats === 'number' && isFinite(store.seats) && store.seats > 0)
    ? Math.min(1000, Math.floor(store.seats)) : 60;
}
function _oi334KindOf(store) {
  var raw = String((store && (store.kind || store.format || store.type || store.业态)) || '');
  for (var i = 0; i < ORDERINV334_KINDS.length; i++) {
    var k = ORDERINV334_KINDS[i];
    for (var j = 0; j < k.words.length; j++) {
      if (raw.indexOf(k.words[j]) >= 0) return k;
    }
  }
  return ORDERINV334_KINDS[ORDERINV334_KINDS.length - 1];
}
/* 日订单量与三种单占比：先读订单流现账，读不到按同一把尺折
 * （日营收÷每单约 33 元，没有营收按座位翻台估），不另记账。 */
function _oi334Orders(store, day) {
  /* 日单量钳到门店量级：每座位一天至多按二十单算，坏账
   * 塞进天文单量也不把四类料读数毒成无穷大。 */
  var cap = _oi334Seats(store) * 20;
  try {
    if (typeof storeOrderView === 'function') {
      var v = storeOrderView(store, day);
      if (v && typeof v.orders === 'number' && isFinite(v.orders) && v.orders > 0) {
        return { orders: Math.min(cap, Math.round(v.orders)),
          takeawayPct: Math.round(_oi334Num((+v.pickupPct || 0) + (+v.deliveryPct || 0), 0, 100, 33)) };
      }
    }
  } catch (e) {}
  var P = ORDERINV334_PARAMS;
  var dow = ((day - 1) % 7 + 7) % 7;
  var weekend = dow >= 5;
  var revenue = Math.round(_oi334Num(store.revenue, 0, 10000000, 0));
  var orders = revenue > 0
    ? Math.max(1, Math.round(revenue / P.avgTicket))
    : Math.round(_oi334Seats(store) * (weekend ? 2.6 : 2.2));
  return { orders: Math.min(cap, orders), takeawayPct: weekend ? 31 : 33 };
}

/* ---------- 状态：挂 cross.orderinv334，懒种子、坏档清洗 ---------- */
function _oi334HasState() {
  try { return !!(typeof GAME !== 'undefined' && GAME.state && GAME.state.cross && GAME.state.cross.orderinv334 && typeof GAME.state.cross.orderinv334 === 'object' && !Array.isArray(GAME.state.cross.orderinv334)); } catch (e) { return false; }
}
function _oi334Blank(today) {
  return { v: 1, seq: 0, lastTickDay: today, rounds: [], cooldowns: {},
    stats: { restocked: 0, spent: 0 }, log: [] };
}
function _oi334StoreKeyOk(k) {
  if (_oi334BadId(k)) return false;
  return _oi334Stores().some(function (x) { return String(x.id) === String(k); });
}
function _oi334CatKeyOk(k) {
  return ORDERINV334_CATS.some(function (c) { return c.key === k; });
}
/* 坏档清洗：原型键、天文数、重复轮次、同一家店日子重叠、早
 * 已过期的轮次收回界内。只清洗已有状态、不给旧档添新格。 */
function _oi334Clean(st) {
  if (!st || typeof st !== 'object' || Array.isArray(st)) return null;
  var P = ORDERINV334_PARAMS, today = _oi334Day();
  st.v = 1;
  st.seq = Math.round(_oi334Num(st.seq, 0, 1000000, 0));
  st.lastTickDay = Math.min(today, Math.round(_oi334Num(st.lastTickDay, 0, 100000, today)));
  var seen = Object.create(null), rounds = [];
  (Array.isArray(st.rounds) ? st.rounds : []).forEach(function (r) {
    if (!r || typeof r !== 'object' || Array.isArray(r) || _oi334BadId(r.id) || seen[r.id]) return;
    if (!_oi334StoreKeyOk(r.storeId)) return; /* 名单上没有的店，轮次不算数、不占三家名额 */
    if (!(+r.cost >= P.costBase)) return; /* 没真花过钱的轮次不白给来客好处 */
    if (isFinite(+r.startDay) && +r.startDay < today - 60 - P.days) return; /* 早已过期的轮次清掉 */
    var startDay = Math.round(_oi334Num(r.startDay, today - 60, today + 7, today + 1));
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
      day: Math.round(_oi334Num(r.day, startDay - 7, startDay, startDay - 1)),
      startDay: startDay, endDay: endDay,
      cost: Math.round(_oi334Num(r.cost, 0, P.costCap, 0)),
      bonus: Math.round(_oi334Num(r.bonus, 0, P.bonusCap, 0) * 10000) / 10000,
      cat: _oi334CatKeyOk(r.cat) ? r.cat : 'main',
      gapG: Math.round(_oi334Num(r.gapG, 0, 10000000, 0)),
      suffPct: Math.round(_oi334Num(r.suffPct, 0, 1000, 0) * 10) / 10,
      endedLogged: !!r.endedLogged,
    });
  });
  /* 全公司同时至多三家补着货：坏档塞十家同时生效的轮次，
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
    var m = String(r.id).match(/^oi334-(\d+)$/);
    if (m) st.seq = Math.max(st.seq, Math.round(+m[1]) || 0);
  });
  var cooldowns = {};
  var rawC = (st.cooldowns && typeof st.cooldowns === 'object' && !Array.isArray(st.cooldowns)) ? st.cooldowns : {};
  Object.keys(rawC).slice(0, 200).forEach(function (k) {
    if (!_oi334StoreKeyOk(k)) return;
    cooldowns[k] = Math.round(_oi334Num(rawC[k], 0, today + P.days + P.cooldownDays + 7, 0));
  });
  st.cooldowns = cooldowns;
  var stats = (st.stats && typeof st.stats === 'object' && !Array.isArray(st.stats)) ? st.stats : {};
  st.stats = {
    restocked: Math.round(_oi334Num(stats.restocked, 0, 100000, 0)),
    spent: Math.round(_oi334Num(stats.spent, 0, 100000000, 0)),
  };
  st.log = (Array.isArray(st.log) ? st.log : []).filter(function (x) { return x && typeof x === 'object' && x.text; })
    .slice(0, P.logCap).map(function (x) {
      return { day: Math.round(_oi334Num(x.day, 0, 100000, 0)), text: String(x.text).slice(0, 420) };
    });
  /* 坏档塞进来的多余格子一律不留 */
  Object.keys(st).forEach(function (k) {
    if (['v', 'seq', 'lastTickDay', 'rounds', 'cooldowns', 'stats', 'log'].indexOf(k) < 0) delete st[k];
  });
  return st;
}
function _oi334Peek() {
  if (!_oi334HasState()) return null;
  try { return _oi334Clean(GAME.state.cross.orderinv334); } catch (e) { return null; }
}
function _oi334Ensure() {
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return null;
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object' || Array.isArray(GAME.state.cross)) {
    GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  if (!_oi334HasState()) GAME.state.cross.orderinv334 = _oi334Blank(_oi334Day());
  return _oi334Clean(GAME.state.cross.orderinv334);
}
/* 读档后以存档为准：传存档里的 orderinv334，旧档传 undefined 删掉残留。 */
function orderInvRestore(saved) {
  if (arguments.length === 0) return _oi334Peek();
  _oi334Msg = ''; /* 上一局的话不带进这一局 */
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return null;
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object' || Array.isArray(GAME.state.cross)) {
    GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  if (saved && typeof saved === 'object' && !Array.isArray(saved)) {
    GAME.state.cross.orderinv334 = _oi334Clean(JSON.parse(JSON.stringify(saved)));
  } else {
    delete GAME.state.cross.orderinv334;
  }
  return _oi334Peek();
}
function _oi334Log(st, day, text) {
  st.log.unshift({ day: day, text: text });
  if (st.log.length > ORDERINV334_PARAMS.logCap) st.log.length = ORDERINV334_PARAMS.logCap;
  try { if (typeof feedAdd === 'function') feedAdd('运营管理中心', '运营', text, '门店'); } catch (e) {}
}
function _oi334RoundFor(st, storeId, day) {
  if (!st) return null;
  var found = null;
  st.rounds.forEach(function (r) {
    if (String(r.storeId) === String(storeId) && day >= r.startDay && day < r.endDay) found = r;
  });
  return found;
}
function _oi334PendingFor(st, storeId, day) {
  if (!st) return null;
  var found = null;
  st.rounds.forEach(function (r) {
    if (String(r.storeId) === String(storeId) && r.startDay > day) found = r;
  });
  return found;
}

/* 一家店今天的逐单备料账（只读现算）：四类料各扣多少、备了
 * 多少、够不够、哪类先见底、预计哪个时段售罄、缺口多少，
 * 能不能加急补货、花多少钱、来客约多几成也一并说清。只看
 * 不落键、不动钱。 */
function orderInvView(storeId, day) {
  var P = ORDERINV334_PARAMS;
  var store = _oi334ResolveStore(storeId);
  var today = (day == null) ? _oi334Day() : Math.round(_oi334Num(day, 0, 100000, _oi334Day()));
  var view = { store: store || null, today: today, dateText: _oi334Date(today),
    open: false, seats: 0, orders: 0, takeawayPct: 0, kind: '', kindName: '',
    cats: [], suffPct: 0, tightCat: '', tightCatName: '',
    selloutPeriod: '', selloutText: '', gapG: 0, gapKg: 0, gapOrders: 0,
    tight: false, cost: 0, bonus: 0, bonusPct: 0,
    can: false, active: false, pending: false, cooldownUntil: 0, concurrent: 0,
    startDay: today + 1, endDay: today + 1 + P.days, why: '' };
  if (!store) { view.why = '没找到这家店。'; return view; }
  view.open = _oi334Open(store);
  view.seats = _oi334Seats(store);
  var kind = _oi334KindOf(store);
  view.kind = kind.key;
  view.kindName = kind.name;
  if (!view.open) { view.why = '这家店眼下没在营业，没单可出、料也不用备。'; return view; }
  var od = _oi334Orders(store, today);
  view.orders = od.orders;
  view.takeawayPct = od.takeawayPct;
  var st = _oi334Peek();
  var activeRound = _oi334RoundFor(st, store.id, today);
  view.active = !!activeRound;
  view.pending = !!_oi334PendingFor(st, store.id, today);
  view.cooldownUntil = st ? Math.round(_oi334Num(st.cooldowns[String(store.id)], 0, 100000, 0)) : 0;
  if (st) st.rounds.forEach(function (r) {
    if (view.startDay < r.endDay && r.startDay < view.endDay) view.concurrent++;
  });
  /* 逐单扣减：每单克数 × 当日单量；包装跟着外带走，外带越
   * 多每单摊到的餐盒袋子越多，堂食为主的店包装扣得少。加急
   * 补货管着的日子，先见底那类料的备料把缺口补上再比。 */
  var worst = null;
  view.cats = ORDERINV334_CATS.map(function (c) {
    var perG = kind.per[c.key];
    if (c.key === 'pack') perG = Math.round(perG * (0.35 + view.takeawayPct / 100) * 10) / 10;
    var needG = Math.round(perG * view.orders);
    var prepG = Math.round(c.prepPerSeatG * view.seats);
    if (activeRound && activeRound.cat === c.key) prepG += activeRound.gapG;
    var suff = needG > 0 ? prepG / needG : 9;
    var out = { key: c.key, name: c.name, perOrderG: perG, needG: needG, prepG: prepG,
      suffPct: Math.round(Math.min(9, suff) * 1000) / 10,
      gapG: Math.max(0, needG - prepG) };
    out.gapKg = Math.round(out.gapG / 100) / 10;
    if (!worst || suff < worst.suff) worst = { suff: suff, cat: out };
    return out;
  });
  view.suffPct = worst.cat.suffPct;
  view.tightCat = worst.cat.key;
  view.tightCatName = worst.cat.name;
  view.gapG = worst.cat.gapG;
  view.gapKg = worst.cat.gapKg;
  view.gapOrders = worst.cat.perOrderG > 0 ? Math.ceil(view.gapG / worst.cat.perOrderG) : 0;
  view.tight = worst.suff < 1;
  if (!view.tight) {
    view.selloutPeriod = '';
    view.selloutText = '四类料全天都够用，不用担心售罄';
  } else if (worst.suff < P.lunchShare) {
    view.selloutPeriod = '午市';
    view.selloutText = worst.cat.name + '撑不过午市，午市高峰还没过完就得挂售罄牌';
  } else if (worst.suff < P.dinnerCumShare) {
    view.selloutPeriod = '晚市';
    view.selloutText = worst.cat.name + '午市够用，晚市高峰里会先见底、得挂售罄牌';
  } else {
    view.selloutPeriod = '夜宵';
    view.selloutText = worst.cat.name + '能撑到夜宵，夜宵时段会先见底';
  }
  if (view.tight) {
    var catDef = ORDERINV334_CATS.filter(function (c) { return c.key === view.tightCat; })[0];
    view.cost = Math.min(P.costCap,
      Math.round(P.costBase + view.gapKg * catDef.pricePerKg * P.days));
    view.bonus = Math.round(Math.min(P.bonusCap,
      P.bonusBase + (1 - worst.suff) * P.bonusSlope) * 10000) / 10000;
    view.bonusPct = Math.round(view.bonus * 1000) / 10;
  }
  if (view.active) view.why = '加急补的' + view.tightCatName + '已经在店里了，这几天备料有着落，不用再补。';
  else if (view.pending) view.why = '已经安排好了，' + _oi334Date(view.startDay) + '加急补的料就到店。';
  else if (view.cooldownUntil > today)
    view.why = '上一轮加急补货刚补完，店里先歇一歇把料用顺，' + _oi334Date(view.cooldownUntil) + '之后再看要不要补。';
  else if (!view.tight)
    view.why = '备料充足率约 ' + view.suffPct + '%，' + view.selloutText + '，不用花这笔钱。';
  else if (view.concurrent >= P.maxStores)
    view.why = '这几天已经有三家店加急补着货了，车和人手就这么多，先紧着最吃紧的那几家。';
  else view.can = true;
  return view;
}
/* 备料最吃紧的营业店（只读）：充足率从低到高排。 */
function orderInvTightest(day) {
  return _oi334Stores().filter(_oi334Open)
    .map(function (s) { return orderInvView(s, day); })
    .sort(function (a, b) { return a.suffPct - b.suffPct; });
}
/* 补货增量（只摆数、不进账）：厨房那一处做差额合并时读这
 * 里。没补货、日子不对、店没营业恒为 0。 */
function orderInvRestockBonus(storeOrId, day) {
  var st = _oi334Peek();
  if (!st) return 0;
  var store = _oi334ResolveStore(storeOrId);
  if (!store || _oi334BadId(store.id) || !_oi334Open(store)) return 0;
  var d = (day == null) ? _oi334Day() : Math.round(_oi334Num(day, 0, 100000, _oi334Day()));
  var round = _oi334RoundFor(st, store.id, d);
  if (!round) return 0;
  return Math.max(0, Math.min(ORDERINV334_PARAMS.bonusCap, round.bonus));
}
/* 大额聚合门：与其它部门同一道门。被拦返回结果，没拦返回 null。 */
function _oi334Gate(fee, opts, what) {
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
    msg: (gate.reason || '这件大事须你亲手拍板') + '。' + what + '要花 ' + _oi334Money(fee) + '，没确认之前一分钱不动。',
  };
}
function _oi334GateRollback(opts) {
  try { if (typeof governanceMajorGateRollback === 'function') governanceMajorGateRollback(opts); } catch (e) {}
}
function _oi334GateCommit(opts) {
  try { if (typeof governanceMajorGateCommit === 'function') governanceMajorGateCommit(opts); } catch (e) {}
}
function _oi334Opts(opts) {
  return (opts && typeof opts === 'object' && !Array.isArray(opts)) ? opts : {};
}
/* 老板亲手加急补货：先核吃紧与重复，全过了才真扣钱、才落
 * 键；拒绝时一分不动。补的是先见底那类料的缺口，管三天。 */
function orderInvRestock(storeId, opts) {
  opts = _oi334Opts(opts);
  var view = orderInvView(storeId);
  if (!view.can) return { ok: false, reason: 'blocked', msg: view.why, view: view };
  var blocked = _oi334Gate(view.cost, opts, '给' + view.store.name + '加急补' + view.tightCatName);
  if (blocked) { blocked.view = view; return blocked; }
  var why = '加急补货：' + view.store.name + view.tightCatName + '备料充足率约 ' + view.suffPct +
    '%、缺口约 ' + view.gapKg + ' 公斤，加急补齐管三天';
  var paid = false;
  try {
    paid = !!(typeof GAME !== 'undefined' && GAME.mut && GAME.mut.money &&
      typeof GAME.mut.money.spend === 'function' &&
      GAME.mut.money.spend(view.cost, why,
        { acct: 'food', bizRef: { type: 'orderinv334', id: String(view.store.id) }, memo: why }));
  } catch (e) { paid = false; }
  if (!paid) {
    _oi334GateRollback(opts);
    return { ok: false, reason: 'cash', view: view,
      msg: '现金不够，这轮加急补货先放一放，售罄牌先挂着、紧着现有备料卖。' };
  }
  _oi334GateCommit(opts);
  var st = _oi334Ensure();
  var round = { id: 'oi334-' + (++st.seq), storeId: view.store.id,
    storeName: String(view.store.name || '门店'), day: view.today,
    startDay: view.startDay, endDay: view.endDay, cost: view.cost,
    bonus: view.bonus, cat: view.tightCat, gapG: view.gapG,
    suffPct: view.suffPct, endedLogged: false };
  st.rounds.unshift(round);
  while (st.rounds.length > ORDERINV334_PARAMS.roundCap) {
    var endedIx = -1;
    for (var ri = st.rounds.length - 1; ri >= 0; ri--) {
      if (st.rounds[ri].endDay <= view.today) { endedIx = ri; break; }
    }
    if (endedIx < 0) break;
    st.rounds.splice(endedIx, 1);
  }
  st.cooldowns[String(view.store.id)] = view.endDay + ORDERINV334_PARAMS.cooldownDays;
  st.stats.restocked += 1;
  st.stats.spent += view.cost;
  var catName = view.tightCatName;
  var text = view.store.name + catName + '备料充足率约 ' + view.suffPct + '%、缺口约 ' +
    view.gapKg + ' 公斤（约够 ' + view.gapOrders + ' 单），加急补货安排上了，花了 ' +
    _oi334Money(view.cost) + '。' + _oi334Date(view.startDay) + '起' + catName +
    '补齐，' + view.selloutPeriod + '不用挂售罄牌，客人少扑空，来客约多 ' +
    view.bonusPct + '%（与打包台、帮厨合起来至多多 2%），管到' +
    _oi334Date(view.endDay - 1) + '。';
  _oi334Log(st, view.today, text);
  _oi334Msg = '✔ ' + text;
  return { ok: true, round: round, cost: view.cost, bonus: view.bonus, msg: _oi334Msg };
}
/* 日界：把补完的轮次补记一笔。没补过货不建状态、不落键；
 * 重复调、跳天调都只记一次。 */
function orderInvTick(day) {
  var st = _oi334Peek();
  if (!st) return { ended: 0 };
  var today = (day == null) ? _oi334Day()
    : Math.min(_oi334Day(), Math.round(_oi334Num(day, 0, 100000, _oi334Day())));
  var ended = 0;
  st.rounds.forEach(function (r) {
    if (!r.endedLogged && r.endDay <= today) {
      r.endedLogged = true;
      ended++;
      var catDef = ORDERINV334_CATS.filter(function (c) { return c.key === r.cat; })[0];
      _oi334Log(st, r.endDay, r.storeName + '的加急补货到' + _oi334Date(r.endDay - 1) +
        '就补完了，' + (catDef ? catDef.name : '备料') + '回到平常的备料量。');
    }
  });
  if (today > st.lastTickDay) st.lastTickDay = today;
  return { ended: ended };
}

/* ---------- 总部总览卡：各店充足率条 + 最吃紧店四类料 ---------- */
function _oi334SuffWords(v) {
  if (v.suffPct >= 120) return '备料宽裕';
  if (v.suffPct >= 100) return '备料够用';
  if (v.suffPct >= 80) return '备料吃紧';
  return '备料很紧';
}
/* 状态签变体：宽裕金星、够用绿签、吃紧黄三角、很紧红叉，
 * 不只靠颜色分好坏。 */
function _oi334SuffPill(v) {
  if (v.suffPct >= 120) return 'pill gold';
  if (v.suffPct >= 100) return 'pill';
  if (v.suffPct >= 80) return 'pill warn';
  return 'pill red';
}
function orderInvCardHTML() {
  orderInvTick();
  var stores = _oi334Stores().filter(_oi334Open);
  var h = '<div class="oi334">';
  h += '<div class="oi334-note">看看每家店今天的料够不够卖：每一单吃掉的主料、辅料、调料、' +
    '包装逐单扣下来，和开餐前备下的量一比，哪类料先见底、预计哪个时段售罄，一眼看清。' +
    '备料吃紧的店可以加急补货管三天，客人少扑空，来客约多一截（至多多 0.8%，' +
    '与打包台、帮厨合起来至多多 2%）。</div>';
  if (_oi334Msg) h += '<div class="oi334-msg" role="status" aria-live="polite">' + _oi334Esc(_oi334Msg) + '</div>';
  if (!stores.length) {
    h += '<div class="oi334-note">眼下没有营业中的门店，没单可出、料也不用备。</div></div>';
    return h;
  }
  var views = stores.map(function (s) { return orderInvView(s); });
  var tightest = views.slice().sort(function (a, b) { return a.suffPct - b.suffPct; })[0];
  h += '<div class="oi334-note">' + _oi334Esc(tightest.dateText) + ' · 眼下备料最吃紧的是' +
    _oi334Esc(tightest.store.name) + '：' + _oi334Esc(tightest.tightCatName) +
    '充足率约 ' + tightest.suffPct + '%，' + _oi334Esc(tightest.selloutText) + '。</div>';
  views.forEach(function (v) {
    var barPct = Math.max(0, Math.min(100, Math.round(v.suffPct)));
    h += '<div class="oi334-row">' +
      '<div class="oi334-line"><span>' + _oi334Esc(v.store.name) + '（' + _oi334Esc(v.kindName) +
      ' · 今天约 ' + v.orders + ' 单）</span><span><span class="' + _oi334SuffPill(v) + '">' +
      _oi334SuffWords(v) + '</span> <b>充足率约 ' + v.suffPct + '%</b></span></div>' +
      '<div class="oi334-bar" aria-hidden="true" style="height:10px;border-radius:5px;background:#e8e0d0;overflow:hidden">' +
      '<i style="display:block;height:10px;width:' + barPct + '%;background:' +
      (v.tight ? '#b23a2e' : '#4a7c59') + '"></i></div>' +
      '<div class="oi334-line"><span>' + _oi334Esc(v.tightCatName) + '先见底' +
      (v.tight ? ' · 缺口约 ' + v.gapKg + ' 公斤（约够 ' + v.gapOrders + ' 单）· 预计' +
        _oi334Esc(v.selloutPeriod) + '售罄' : ' · 全天够用') + '</span></div>' +
      (v.can
        ? '<button class="actBtn oi334-go" style="min-height:44px" onclick="orderInvAct(\'' +
          _oi334Esc(String(v.store.id)).replace(/'/g, '') + '\')">加急补' + _oi334Esc(v.tightCatName) +
          '管三天 · ' + _oi334Money(v.cost) + '</button>'
        : '<div class="oi334-note">' + _oi334Esc(v.why) + '</div>') +
      '</div>';
  });
  /* 最吃紧店四类料逐单扣减摆细账 */
  h += '<div class="oi334-detail">' +
    '<div class="oi334-line"><span>' + _oi334Esc(tightest.store.name) + '四类料今天怎么扣</span>' +
    '<b>今天约 ' + tightest.orders + ' 单</b></div>';
  tightest.cats.forEach(function (c) {
    h += '<div class="oi334-line"><span>' + _oi334Esc(c.name) +
      (c.key === tightest.tightCat ? '（先见底）' : '') + ' · 每单约 ' + c.perOrderG +
      ' 克</span><b>逐单扣约 ' + (Math.round(c.needG / 100) / 10) + ' 公斤 · 备了约 ' +
      (Math.round(c.prepG / 100) / 10) + ' 公斤 · 充足率约 ' + c.suffPct + '%' +
      (c.gapG > 0 ? ' · 缺约 ' + c.gapKg + ' 公斤' : '') + '</b></div>';
  });
  h += '<div class="oi334-note">' + _oi334Esc(tightest.selloutText) + '。</div></div>';
  var st = _oi334Peek();
  if (st && st.log.length) {
    h += '<div class="oi334-log">';
    st.log.slice(0, 4).forEach(function (e) {
      h += '<div class="oi334-note">' + _oi334Esc(e.text) + '</div>';
    });
    h += '</div>';
  }
  h += '</div>';
  return h;
}
function orderInvRefresh() {
  try {
    var box = (typeof document !== 'undefined') ? document.getElementById('orderInv334Box') : null;
    if (box) box.innerHTML = orderInvCardHTML();
  } catch (e) {}
}
function orderInvAct(storeId) {
  var r = orderInvRestock(storeId, {});
  if (r && r.needFounderConfirm) {
    var yes = false;
    try { yes = typeof confirm === 'function' && !!confirm(r.msg + '\n确认要办吗？'); } catch (e) {}
    if (yes) r = orderInvRestock(storeId, { founderConfirmed: true });
  }
  if (!r.ok) _oi334Msg = r.msg;
  orderInvRefresh();
  return r;
}
function orderInvMount(el) {
  if (!el || typeof document === 'undefined') return false;
  var card = document.createElement('div');
  card.className = 'miniCard glass';
  card.style.marginBottom = '12px';
  card.innerHTML = '<h4>逐单备料账</h4><div id="orderInv334Box">' + orderInvCardHTML() + '</div>';
  el.appendChild(card);
  return true;
}
