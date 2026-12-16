/* ================= 街坊出行路线（sandbox/pop-route-ops.js）v3.42 B组 =================
 * 店门口的街坊不是凭空到店的：有人从地铁口出来步行、有人在
 * 公交站下车、有人骑车沿街、有人开车停在附近再走过来。本
 * 文件把一家店「街坊今天怎么来」摆到老板眼前：
 *   ① 三条主要来路按周边人流的来法构成派生（优先读
 *      popFlowOf 的步行/地铁公交/开车/骑行占比与四时段强弱，
 *      地铁与公交再按街坊画像 popProfileOf 的地铁/公交两格
 *      拆开；人流账不在场时退读画像出行四格；画像也不在场
 *      时按商圈确定性派生并明说粗估）。每条路摆清人流强弱、
 *      早高峰/午市/晚高峰/夜宵哪段人多、路上最堵的一段在哪
 *      里。同一家店同一天每次打开都是同一副样子，不掷骰子；
 *      天气只读城里现成的天气账（DynCity.wxForecast），读得
 *      到才影响拥堵并在卡上明说，读不到明说天气账暂缺、照
 *      平日算，绝不编天气。
 *   ② 老板亲手一件事：「路口招呼」——派店员到人多又堵的那
 *      条路的路口发试吃小样、指路招呼，真扣钱一次
 *      （GAME.mut.money.spend 一处、过大额核对门），管 7 天；
 *      一轮到期后歇 3 天才能再办，同时至多 3 家店在办。闲店
 *      （没在营业、店里没人手可派）、正办着、歇着还没满、
 *      已有 3 家在办、现金不够、大额门没确认一律拒绝且零
 *      副作用：一分不动、不落键。
 *   ③ 因果单一出口、防双计：路上的人平日本来就在既有来客
 *      里，路口招呼只多招一小截，增量至多 0.6 个百分点，
 *      只经 popRoute342TrafficFactor 一处交给来客账：它内部
 *      读既有出口（popFlowCombinedTrafficFactor，已含街坊/
 *      结伴/人流那几截，退级同 pop-flow）再加试吃招呼那一
 *      截（popNearTrafficClaim）与本文件这一截，三截与既有
 *      出口共用 0.94–1.06 总封顶、只补差额——原出口已顶到
 *      1.06 时一分不加。popRoute342TrafficClaim 只供摆数，
 *      集成处不要拿它再加一遍。没办、到期、关了的店增量恒
 *      零，开局与旧档零变化。本文件不直接乘任何账、不另记
 *      营收。
 * 状态挂 GAME.state.cross.poproute342（随全量克隆进存档，格
 * 式仍为 1），懒种子：只看不落键，第一次真办成才建；旧档没
 * 有这一格照常打开。好处只认真扣钱记下的轮次：没花够一轮
 * 钱的记录增量恒零，起止日、假店、原型键、天文数在清洗时
 * 收回界内（同时在办超过 3 家的假账只留 3 家）。文案只写游
 * 戏世界里的事（街坊怎么来、哪段路堵、花多少钱管到哪天、
 * 来客约多几成），日期一律年月日，按钮不小于 44px，状态带
 * 字带形。
 * 集成（集成组）接线，逐行照做：
 *   - 拼版：本文件排在 pop-near-ops.js 之后拼入（pop-flow
 *     在更前面；三者都不在场时本文件守卫读取、按商圈粗估
 *     照常打开，不报错）。
 *   - 运营页挂载行：popRoute342Mount(el, d)（d.id 为 'ops'），
 *     或摆 popRoute342CardHTML() 并 popRoute342Bind(box, draw)
 *     绑按钮。
 *   - 日界行：popRoute342Tick(day)（到期提醒一次，不调也不
 *     丢账，打开卡片会懒结算）。
 *   - 读档行：popRoute342Restore(存档里的 cross.poproute342，
 *     旧档传 undefined)，仿 popNearRestore 那一行加。
 *   - 来客出口接线行：storeops/storeops.js 里原来乘
 *     popFlowCombinedTrafficFactor 并再加 popNearTrafficClaim
 *     压 0.94–1.06 的那一段，整段换成下面一行（本函数内部
 *     已含人流出口与试吃那一截，不要保留旧的试吃加法、不要
 *     再叠一层封顶，否则试吃那截会算两遍）：
 *       if (typeof popRoute342TrafficFactor === 'function')
 *         _popF = popRoute342TrafficFactor(store, d);
 *     本文件不在场时旧出口逐位不变。
 *   - 残差指纹登记（v3.37 教训：同日办的招客事若没登记，
 *     当天来客读数还用旧缓存、招呼白办）：把 'poproute342'
 *     添进 customer/cust2.js 的 _CUST2_RESID_CROSS_KEYS 清单
 *     （与 popnear335 同列）。本文件办成时 seq 自增一格，指
 *     纹随之变化、同日立刻重算；只加清单一行，不要改指纹
 *     算法。 */
var _pr342Params = {
  claimCap: 0.006,        /* 路口招呼来客增量至多多 0.6 个百分点 */
  factorFloor: 0.94,      /* 与街坊/结伴/人流/试吃共用总封顶下限 */
  factorCap: 1.06,        /* 与街坊/结伴/人流/试吃共用总封顶上限 */
  actDays: 7,             /* 一轮路口招呼管 7 天 */
  cooldownDays: 3,        /* 一轮到期后歇 3 天才能再办 */
  maxRunning: 3,          /* 同时至多 3 家店在办路口招呼 */
  costBase: 320,          /* 试吃小样与路口人手：底子 320 元 */
  costPerSeat: 2,         /* 每座 2 元（店大路上招呼的人多） */
  minPaid: 320,           /* 没花够一轮的钱不算真办过、不给好处 */
  storeCap: 160, logCap: 40,
};
var _pr342Slots = [
  { id: 'morning', name: '早高峰' },
  { id: 'lunch', name: '午市' },
  { id: 'evening', name: '晚高峰' },
  { id: 'night', name: '夜宵' },
];
/* 五种来法：路上怎么走、常在哪个时段、最堵的一段常在哪。
 * slotW 是这条路自己的人流时段脾气，再与全店四时段强弱咬合。 */
var _pr342Routes = [
  { id: 'metro', name: '地铁口出来步行', short: '地铁口那条路',
    how: '从地铁口出来，沿街步行到店门口',
    slotW: { morning: 0.32, lunch: 0.22, evening: 0.34, night: 0.12 },
    jams: ['地铁口到店门口的路口', '出站通道口', '商场连廊入口'] },
  { id: 'bus', name: '公交站下车步行', short: '公交站那条路',
    how: '在公交站下车，穿过路口走到店门口',
    slotW: { morning: 0.30, lunch: 0.26, evening: 0.32, night: 0.12 },
    jams: ['公交站旁的路口', '站台边的人行道窄口', '过街斑马线口'] },
  { id: 'walk', name: '沿街步行', short: '沿街步行那条路',
    how: '住在附近或在周边办事，沿街步行过来',
    slotW: { morning: 0.18, lunch: 0.34, evening: 0.32, night: 0.16 },
    jams: ['店前人行道窄口', '街角斑马线', '巷口转弯处'] },
  { id: 'ride', name: '骑车沿街', short: '骑车沿街那条路',
    how: '骑自行车或电动车沿街过来，在店前停下',
    slotW: { morning: 0.26, lunch: 0.28, evening: 0.30, night: 0.16 },
    jams: ['沿街骑行道与路口交汇处', '店前停车带旁', '街角转弯处'] },
  { id: 'car', name: '开车停附近步行', short: '停车场那条路',
    how: '开车停在附近停车场，再步行到店门口',
    slotW: { morning: 0.20, lunch: 0.24, evening: 0.38, night: 0.18 },
    jams: ['附近停车场入口', '店前路口掉头处', '沿街临停路段'] },
];
var _pr342WeatherNames = {
  sun: '晴天', sunny: '晴天', clear: '晴天', cloud: '多云', cloudy: '多云',
  overcast: '阴天', rain: '下雨', storm: '暴雨', snow: '下雪',
  heat: '天热', cold: '天冷', fog: '有雾',
};
var _pr342Msg = '';
var _pr342Sel = null; /* 卡上眼下选的店，只记在眼前、不进存档 */
function _pr342Num(v, lo, hi, dft) {
  var n = +v;
  if (!isFinite(n)) return dft;
  return Math.max(lo, Math.min(hi, n));
}
function _pr342Clamp01(v) { return _pr342Num(v, 0, 1, 0); }
function _pr342BadId(id) {
  return id == null || id === '' || id === '__proto__' || id === 'constructor' || id === 'prototype';
}
function _pr342Day() {
  try { return Math.floor(GAME.state.time.day); } catch (e) {}
  try { return (typeof gDay !== 'undefined' && isFinite(+gDay)) ? Math.floor(+gDay) : 214; } catch (e) { return 214; }
}
function _pr342Date(day) {
  try { if (typeof fmtDate === 'function') return fmtDate(day); } catch (e) {}
  var dt = new Date(2026, 4, 4 + (Math.floor(day) - 1));
  return dt.getFullYear() + '年' + (dt.getMonth() + 1) + '月' + dt.getDate() + '日';
}
function _pr342Money(n) { return '¥' + Math.round(n || 0).toLocaleString('zh-CN'); }
function _pr342Esc(s) {
  return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;')
    .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
function _pr342Cash() {
  try { return (typeof GAME !== 'undefined' && GAME.state && GAME.state.money) ? (+GAME.state.money.cash || 0) : null; } catch (e) { return null; }
}
function _pr342Stores() {
  try {
    var list = (typeof GAME !== 'undefined' && GAME.state && GAME.state.stores) ? GAME.state.stores.list : null;
    return Array.isArray(list) ? list.filter(function (s) { return s && !_pr342BadId(s.id); }) : [];
  } catch (e) { return []; }
}
function _pr342StoreById(id) {
  if (_pr342BadId(id)) return null;
  var found = null;
  _pr342Stores().forEach(function (s) { if (String(s.id) === String(id)) found = s; });
  return found;
}
function _pr342Open(s) {
  /* 白名单：只有营业中算开门（缺失状态按旧档兼容）；筹备中、
   * 停业等未知状态一律算闲店。 */
  return !!s && (!s.status || s.status === '营业中');
}
function _pr342Seats(s) {
  return (s && typeof s.seats === 'number' && isFinite(s.seats) && s.seats > 0)
    ? Math.min(1000, Math.floor(s.seats)) : 60;
}
function _pr342Hash(str) {
  var h = 2166136261, s = String(str);
  for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}
function _pr342Jitter(key, salt) {
  return ((_pr342Hash(key + '|' + salt) % 2001) - 1000) / 1000;
}
function _pr342Opts(opts) {
  return (opts && typeof opts === 'object' && !Array.isArray(opts)) ? opts : {};
}
function _pr342RouteDef(routeId) {
  var found = null;
  _pr342Routes.forEach(function (r) { if (r.id === routeId) found = r; });
  return found;
}
function _pr342Calendar(day) {
  var dt;
  try { dt = (typeof gameDate === 'function') ? gameDate(day) : new Date(2026, 4, 4 + (day - 1)); }
  catch (e) { dt = new Date(2026, 4, 4 + (day - 1)); }
  var m = dt.getMonth() + 1, d = dt.getDate(), wd = dt.getDay();
  return {
    weekday: wd, friday: wd === 5, weekend: wd === 0 || wd === 6,
    holiday: (m === 10 && d <= 7) || (m === 1 && d >= 28) || (m === 2 && d <= 4) || (m === 5 && d <= 5),
  };
}
/* 天气只读现账：读不到或读到不认识的样子，一律按暂缺处理、
 * 不影响任何数，卡上明说。 */
function _pr342Weather(city, day) {
  try {
    if (typeof DynCity !== 'undefined' && DynCity && typeof DynCity.wxForecast === 'function') {
      var w = String(DynCity.wxForecast(day, { city: city || '广州' }) || '');
      if (_pr342WeatherNames[w]) return w;
    }
  } catch (e) {}
  return '';
}
/* 占比归一凑满一整份（同 pop-flow）：差额补给最大的一项。 */
function _pr342Shares(raw) {
  var keys = Object.keys(raw), total = 0;
  keys.forEach(function (k) { raw[k] = Math.max(0, +raw[k] || 0); total += raw[k]; });
  if (!(total > 0)) { raw[keys[0]] = 1; total = 1; }
  var out = {}, sum = 0, top = keys[0];
  keys.forEach(function (k) {
    out[k] = Math.round(raw[k] / total * 1000) / 1000;
    sum += out[k];
    if (out[k] > out[top]) top = k;
  });
  out[top] = Math.round((out[top] + (1 - sum)) * 1000) / 1000;
  return out;
}

/* ---------- 状态：懒种子只看不落键、坏档清洗 ---------- */
function _pr342HasState() {
  try { return !!(typeof GAME !== 'undefined' && GAME.state && GAME.state.cross && GAME.state.cross.poproute342 && typeof GAME.state.cross.poproute342 === 'object' && !Array.isArray(GAME.state.cross.poproute342)); } catch (e) { return false; }
}
function _pr342Blank(today) {
  return { v: 1, seq: 0, engagedDay: today, programs: {},
    stats: { launches: 0, costTotal: 0 }, log: [] };
}
/* 坏档清洗：原型键、假店（名单里没这家店）、不认识的来路、
 * 起止日对不上（还没开始就记着在办、管期超过一轮）、天文数
 * 一律收回界内；同时在办超过 3 家只留 3 家，多余格子删掉。
 * 只清洗已有状态、不给旧档添新格（只看不落键）。名单还没载
 * 入（空名单）时不按假店删，免得读档顺序误伤真轮次，好处那
 * 边仍逐店核真实名单。 */
function _pr342Clean(st) {
  if (!st || typeof st !== 'object' || Array.isArray(st)) return null;
  var today = _pr342Day();
  st.v = 1;
  st.seq = Math.round(_pr342Num(st.seq, 0, 1000000, 0));
  st.engagedDay = Math.min(today, Math.round(_pr342Num(st.engagedDay, 0, 100000, 0)));
  var known = {};
  var storeList = _pr342Stores();
  storeList.forEach(function (s) { known[String(s.id)] = 1; });
  var raw = (st.programs && typeof st.programs === 'object' && !Array.isArray(st.programs)) ? st.programs : {};
  var cleaned = [];
  Object.keys(raw).forEach(function (k) { /* 假格子再多也不挤真轮次 */
    if (_pr342BadId(k)) return;
    if (storeList.length && !known[k]) return; /* 假店不留 */
    var r = raw[k];
    if (!r || typeof r !== 'object' || Array.isArray(r) || !_pr342RouteDef(r.route)) return;
    var start = Math.round(_pr342Num(r.startDay, 0, 100000, -1));
    if (start < 0 || start > today) return; /* 还没办的日子记着在办，不认 */
    var until = Math.round(_pr342Num(r.untilDay, start, start + _pr342Params.actDays - 1,
      start + _pr342Params.actDays - 1));
    cleaned.push({ key: k, prog: {
      route: r.route, startDay: start, untilDay: until,
      cost: Math.round(_pr342Num(r.cost, 0, 100000, 0)),
      fit: Math.round(_pr342Clamp01(r.fit) * 1000) / 1000,
      expiredNotified: r.expiredNotified ? 1 : 0,
    } });
  });
  /* 先留正办着的（同时至多 3 家，超出的假账丢掉），早已到期
   * 的排后面腾位，不顶掉在办的。 */
  cleaned.sort(function (a, b) {
    var aa = a.prog.untilDay >= today ? 1 : 0, bb = b.prog.untilDay >= today ? 1 : 0;
    if (bb !== aa) return bb - aa;
    return b.prog.startDay - a.prog.startDay;
  });
  var programs = {}, runningKept = 0;
  cleaned.forEach(function (x) {
    if (Object.keys(programs).length >= _pr342Params.storeCap) return;
    if (x.prog.untilDay >= today && x.prog.cost >= _pr342Params.minPaid) {
      /* 没真花够钱的记录留着摆数，但不占三家名额。 */
      if (runningKept >= _pr342Params.maxRunning) return;
      runningKept++;
    }
    programs[x.key] = x.prog;
  });
  st.programs = programs;
  var stats = (st.stats && typeof st.stats === 'object' && !Array.isArray(st.stats)) ? st.stats : {};
  st.stats = {
    launches: Math.round(_pr342Num(stats.launches, 0, 100000, 0)),
    costTotal: Math.round(_pr342Num(stats.costTotal, 0, 100000000, 0)),
  };
  /* 序号跟着办过次数走：坏档把序号抹回零，下一轮也不会
   * 撞上旧号、当天来客读数不会吃旧样子。 */
  st.seq = Math.max(st.seq, st.stats.launches);
  st.log = (Array.isArray(st.log) ? st.log : []).filter(function (x) { return x && typeof x === 'object' && x.text; })
    .map(function (x) { return { day: Math.min(today, Math.round(_pr342Num(x.day, 0, 100000, 0))), text: String(x.text).slice(0, 320) }; })
    .sort(function (a, b) { return b.day - a.day; }).slice(0, _pr342Params.logCap);
  Object.keys(st).forEach(function (k) {
    if (['v', 'seq', 'engagedDay', 'programs', 'stats', 'log'].indexOf(k) < 0) delete st[k];
  });
  return st;
}
function _pr342Peek() {
  if (!_pr342HasState()) return null;
  /* 只看不改原账：清洗的是副本，原账一个字不动。 */
  try { return _pr342Clean(JSON.parse(JSON.stringify(GAME.state.cross.poproute342))); }
  catch (e) { return null; }
}
function _pr342Ensure() {
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return null;
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object' || Array.isArray(GAME.state.cross)) {
    GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  if (!_pr342HasState()) GAME.state.cross.poproute342 = _pr342Blank(_pr342Day());
  return _pr342Clean(GAME.state.cross.poproute342);
}
/* 读档后以存档为准：传存档里的 poproute342，旧档传 undefined
 * 删掉残留。 */
function popRoute342Restore(saved) {
  if (arguments.length === 0) return _pr342Peek();
  _pr342Msg = ''; _pr342Sel = null; /* 读档不串档：卡上话与选店回默认 */
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return null;
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object' || Array.isArray(GAME.state.cross)) {
    GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  if (saved && typeof saved === 'object' && !Array.isArray(saved)) {
    GAME.state.cross.poproute342 = _pr342Clean(JSON.parse(JSON.stringify(saved)));
  } else {
    delete GAME.state.cross.poproute342;
  }
  return _pr342Peek();
}
function _pr342Log(st, day, text) {
  st.log.unshift({ day: day, text: text });
  if (st.log.length > _pr342Params.logCap) st.log.length = _pr342Params.logCap;
  try { if (typeof feedAdd === 'function') feedAdd('运营管理中心', '运营', text, '经营'); } catch (e) {}
}
function _pr342Spend(amount, why, storeId) {
  try {
    return !!(typeof GAME !== 'undefined' && GAME.mut && GAME.mut.money &&
      typeof GAME.mut.money.spend === 'function' &&
      GAME.mut.money.spend(amount, why,
        { acct: 'misc', bizRef: { type: 'poproute342', id: String(storeId == null ? '' : storeId) }, memo: why }));
  } catch (e) { return false; }
}
/* 大额聚合门：与其它部门同一道门。被拦返回结果，没拦返回 null。 */
function _pr342Gate(fee, opts, what) {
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
    msg: (gate.reason || '这件大事须你亲手拍板') + '。' + what + '要花 ' + _pr342Money(fee) + '，没确认之前一分钱不动。',
  };
}
function _pr342GateRollback(opts) {
  try { if (typeof governanceMajorGateRollback === 'function') governanceMajorGateRollback(opts); } catch (e) {}
}
function _pr342GateCommit(opts) {
  try { if (typeof governanceMajorGateCommit === 'function') governanceMajorGateCommit(opts); } catch (e) {}
}

/* ---------- 来法构成：优先读人流账，退画像，再退商圈粗估 ---------- */
function _pr342Profile(store, day) {
  try {
    if (typeof popProfileOf === 'function') {
      var p = popProfileOf(store, day);
      if (p && typeof p === 'object') return p;
    }
  } catch (e) {}
  return null;
}
/* 画像不在场时的粗构成：商圈关键词定大盘，与街坊画像同方向。 */
function _pr342DeriveMix(store) {
  var zone = String(store.zone || ''), key = String(store.city || '') + '|' + zone;
  var base = { youth: 0.42, income: 0.55, office: 0.30, family: 0.30, student: 0.06 };
  if (/大学|下沙|五角场|学生/.test(zone)) base = { youth: 0.62, income: 0.38, office: 0.16, family: 0.12, student: 0.45 };
  else if (/陆家嘴|福田中心|科技园|高新|滨江|金融|CBD|写字楼/.test(zone)) base = { youth: 0.45, income: 0.78, office: 0.62, family: 0.18, student: 0.04 };
  else if (/社区|客村|员村|同和|嘉禾|市桥|闵行|通州|宝安|龙岗|白云/.test(zone)) base = { youth: 0.38, income: 0.52, office: 0.28, family: 0.46, student: 0.05 };
  else if (/天河|静安寺|徐家汇|三里屯|湖滨|太古里|春熙路|海岸城|中关村|望京|西湖/.test(zone)) base = { youth: 0.52, income: 0.66, office: 0.36, family: 0.24, student: 0.08 };
  var income = _pr342Clamp01(base.income + _pr342Jitter(key, 'inc') * 0.03);
  var office = _pr342Clamp01(base.office + _pr342Jitter(key, 'office') * 0.03);
  var car = _pr342Clamp01(0.10 + income * 0.42 - base.student * 0.12);
  var metro = _pr342Clamp01(0.22 + office * 0.30 - car * 0.15);
  var walk = _pr342Clamp01(1 - car - metro - 0.08);
  return {
    youth: _pr342Clamp01(base.youth + _pr342Jitter(key, 'youth') * 0.04),
    income: income, office: office,
    family: _pr342Clamp01(base.family + _pr342Jitter(key, 'family') * 0.03),
    student: base.student,
    night: _pr342Clamp01(0.12 + base.youth * 0.58 - base.family * 0.10),
    walk: walk, car: car, metro: metro, bus: _pr342Clamp01(1 - car - metro - walk),
  };
}
function _pr342MixOf(store, day, profile) {
  var p = profile || _pr342Profile(store, day);
  if (p) {
    return { rough: false, mix: {
      youth: _pr342Clamp01(p.youth), income: _pr342Clamp01(p.income),
      office: _pr342Clamp01(p.office), family: _pr342Clamp01(p.family),
      student: _pr342Clamp01(p.student), night: _pr342Clamp01(p.night),
      walk: _pr342Clamp01(p.walk), car: _pr342Clamp01(p.car),
      metro: _pr342Clamp01(p.metro), bus: _pr342Clamp01(p.bus),
    } };
  }
  return { rough: true, mix: _pr342DeriveMix(store) };
}
/* 四时段占比：人流账在场读它的时段占比，不在场按街坊构成与
 * 日子现算（同 pop-flow 方向：工作日早晚齐、周末散）。 */
function _pr342PeriodShares(store, mix, day) {
  try {
    if (typeof popFlowOf === 'function') {
      var f = popFlowOf(store, day);
      if (f && Array.isArray(f.periods) && f.periods.length === 4) {
        var got = {};
        f.periods.forEach(function (x) { got[x.id] = _pr342Clamp01(x.share); });
        if (got.morning + got.lunch + got.evening + got.night > 0.5) {
          return { shares: _pr342Shares(got), rough: !!f.rough, flow: f };
        }
      }
    }
  } catch (e) {}
  var cal = _pr342Calendar(day);
  var rest = cal.weekend || cal.holiday;
  return { rough: true, flow: null, shares: _pr342Shares({
    morning: (0.10 + mix.office * 0.42 + mix.student * 0.38) * (rest ? 0.38 : 1),
    lunch: (0.16 + mix.office * 0.34 + mix.family * 0.08) * (rest ? (mix.office >= 0.45 ? 0.62 : 1.15) : 1),
    evening: (0.18 + mix.office * 0.16 + mix.youth * 0.16 + mix.family * 0.14) * (rest ? 1.30 : cal.friday ? 1.18 : 1),
    night: (0.03 + mix.night * 0.30 + mix.youth * 0.08) * (cal.friday || cal.weekend ? 1.35 : 1),
  }) };
}
/* 五种来法占比：人流账在场读它的来法（步行/地铁公交/开车/
 * 骑行），地铁公交再按画像两格拆；不在场按画像出行四格拆
 * 出骑行（年轻人学生多骑得多，同 pop-flow）。 */
function _pr342ModeShares(store, mix, day, flow) {
  var rideShare = _pr342Num(0.18 + mix.youth * 0.35 + mix.student * 0.25, 0.10, 0.65, 0.3);
  if (flow && Array.isArray(flow.modes) && flow.modes.length) {
    var m = {};
    flow.modes.forEach(function (x) { m[x.id] = _pr342Clamp01(x.share); });
    if ((m.walk || 0) + (m.transit || 0) + (m.car || 0) + (m.ride || 0) > 0.5) {
      var transit = m.transit || 0;
      var metroFrac = (mix.metro + mix.bus > 0.02)
        ? _pr342Num(mix.metro / (mix.metro + mix.bus), 0.15, 0.9, 0.6)
        : _pr342Num(0.45 + mix.office * 0.35, 0.3, 0.8, 0.55);
      return { fromFlow: true, shares: _pr342Shares({
        metro: transit * metroFrac, bus: transit * (1 - metroFrac),
        walk: m.walk || 0, ride: m.ride || 0, car: m.car || 0,
      }) };
    }
  }
  var walkAll = mix.walk, car = mix.car, metro = mix.metro, bus = mix.bus;
  if (walkAll + car + metro + bus < 0.05) {
    car = _pr342Clamp01(0.10 + mix.income * 0.42 - mix.student * 0.12);
    metro = _pr342Clamp01(0.22 + mix.office * 0.30 - car * 0.15);
    walkAll = Math.max(0.05, 1 - car - metro - 0.08);
    bus = Math.max(0.02, 1 - car - metro - walkAll);
  }
  return { fromFlow: false, shares: _pr342Shares({
    metro: metro, bus: bus, walk: walkAll * (1 - rideShare),
    ride: walkAll * rideShare, car: car,
  }) };
}
/* 天气对路上拥堵的影响（只在天气账读得到时算）：下雨开车骑
 * 车步行都慢、站口挤；天热步行骑车的人躲阴凉走得慢；天冷
 * 路口人挤着赶路。晴天多云照平日。 */
function _pr342WeatherJam(routeId, weather) {
  if (!weather) return 0;
  if (weather === 'rain' || weather === 'storm' || weather === 'snow') {
    return { car: 10, ride: 8, bus: 7, walk: 6, metro: 5 }[routeId] || 0;
  }
  if (weather === 'fog') return routeId === 'car' ? 8 : routeId === 'ride' ? 5 : 2;
  if (weather === 'heat') return (routeId === 'walk' || routeId === 'ride') ? 3 : 0;
  if (weather === 'cold') return 2;
  return 0;
}
function _pr342WeatherNote(weather) {
  if (!weather) return '天气账暂缺，今天路上照平日算，不拿天气说事。';
  var name = _pr342WeatherNames[weather] || weather;
  if (weather === 'rain' || weather === 'storm' || weather === 'snow') {
    return '今天' + name + '，路上更堵：开车骑车步行都慢，地铁口公交站挤着人，拥堵已按这个算。';
  }
  if (weather === 'fog') return '今天' + name + '，开车骑车都得放慢，拥堵已按这个算。';
  if (weather === 'heat') return '今天' + name + '，步行骑车的人躲阴凉走得慢，那两条路略堵一点。';
  if (weather === 'cold') return '今天' + name + '，路口的人挤着赶路，各条路略堵一点。';
  return '今天' + name + '，路上照平日走。';
}
function _pr342ActiveProg(storeId, day) {
  var st = _pr342Peek();
  if (!st) return null;
  var prog = st.programs[String(storeId)];
  if (!prog || !(prog.cost >= _pr342Params.minPaid) ||
      day < prog.startDay || day > prog.untilDay) return null;
  return prog;
}
function _pr342RunningCount(day) {
  var st = _pr342Peek();
  if (!st) return 0;
  return Object.keys(st.programs).filter(function (k) {
    var p = st.programs[k];
    return p.cost >= _pr342Params.minPaid && day >= p.startDay && day <= p.untilDay;
  }).length;
}
/* 一家店今天的出行路线（只读，不落键不动账）：三条主要来路
 * 的人流强弱、时段脾气、最堵的一段，与人多又堵、最值得派
 * 人招呼的那条。关店与坏输入返回 null。 */
function popRoute342Of(storeOrId, day) {
  /* 先核真实名单：传进来的假店对象不认，以名单里那家为准。 */
  var store = _pr342StoreById(
    (storeOrId && typeof storeOrId === 'object') ? storeOrId.id : storeOrId);
  if (!store || _pr342BadId(store.id) || !_pr342Open(store)) return null;
  var d = (day == null) ? _pr342Day() : Math.round(_pr342Num(day, 0, 100000, _pr342Day()));
  var profile = _pr342Profile(store, d);
  var gotMix = _pr342MixOf(store, d, profile);
  var mix = gotMix.mix;
  var periods = _pr342PeriodShares(store, mix, d);
  var modes = _pr342ModeShares(store, mix, d, periods.flow);
  var cal = _pr342Calendar(d);
  var weather = _pr342Weather(String(store.city || ''), d);
  var storeKey = String(store.city || '') + '|' + String(store.zone || '') + '|' + String(store.id);
  var all = _pr342Routes.map(function (def) {
    var share = modes.shares[def.id] || 0;
    var slotRaw = {};
    _pr342Slots.forEach(function (s) {
      slotRaw[s.id] = def.slotW[s.id] * (0.55 + (periods.shares[s.id] || 0) * 1.8);
    });
    var slotShares = _pr342Shares(slotRaw);
    var slots = _pr342Slots.map(function (s) {
      return { id: s.id, name: s.name, share: slotShares[s.id] };
    });
    var peak = slots.slice().sort(function (a, b) { return b.share - a.share; })[0];
    var jamSeg = def.jams[_pr342Hash(storeKey + '|' + def.id + '|jam') % def.jams.length];
    var congestion = Math.round(_pr342Num(
      26 + share * 95 + peak.share * 42
      + _pr342Jitter(storeKey + '|' + def.id, 'jam' + d) * 5
      + _pr342WeatherJam(def.id, weather)
      + ((cal.weekend || cal.holiday) && (def.id === 'metro' || def.id === 'bus') ? -6 : 0),
      5, 98, 50));
    return {
      id: def.id, name: def.name, short: def.short, how: def.how,
      share: share,
      strengthName: share >= 0.30 ? '人最多' : share >= 0.20 ? '人多'
        : share >= 0.12 ? '人不少' : '人较少',
      strengthMark: share >= 0.30 ? '▲' : share >= 0.20 ? '●' : share >= 0.12 ? '◆' : '▽',
      slots: slots, peakSlot: peak.id, peakSlotName: peak.name,
      peakShare: peak.share,
      jamSegment: jamSeg, congestion: congestion,
      congestionName: congestion >= 75 ? '很堵' : congestion >= 60 ? '偏堵'
        : congestion >= 45 ? '平稳' : '通畅',
      congestionMark: congestion >= 75 ? '✕' : congestion >= 60 ? '▲'
        : congestion >= 45 ? '●' : '○',
      /* 路口招呼使劲程度：这条路上人越多、越堵，招呼越管用 */
      fit: Math.round(_pr342Clamp01(share * 0.95 + congestion / 100 * 0.42) * 1000) / 1000,
    };
  });
  var routes = all.slice().sort(function (a, b) { return b.share - a.share; }).slice(0, 3);
  var bottleneck = routes.slice().sort(function (a, b) {
    return b.congestion - a.congestion || b.share - a.share;
  })[0];
  var target = routes.slice().sort(function (a, b) {
    return (b.share * (0.5 + b.congestion / 100)) - (a.share * (0.5 + a.congestion / 100));
  })[0];
  routes.forEach(function (r) {
    r.isBottleneck = r.id === bottleneck.id;
    r.isTarget = r.id === target.id;
  });
  var prog = _pr342ActiveProg(store.id, d);
  return {
    storeId: store.id, storeName: String(store.name || '未命名门店'),
    city: String(store.city || ''), zone: String(store.zone || ''),
    kind: String(store.kind || ''),
    day: d, dateTxt: _pr342Date(d),
    weekend: cal.weekend, holiday: cal.holiday, friday: cal.friday,
    dayName: cal.holiday ? '节假日' : cal.weekend ? '周末' : cal.friday ? '周五' : '工作日',
    weather: weather, weatherName: weather ? _pr342WeatherNames[weather] : '',
    weatherNote: _pr342WeatherNote(weather),
    rough: gotMix.rough || periods.rough,
    fromFlow: modes.fromFlow,
    mix: mix, periodShares: periods.shares, modeShares: modes.shares,
    routes: routes,
    topRoute: routes[0].id, topRouteName: routes[0].name,
    bottleneckRoute: bottleneck.id, bottleneckRouteName: bottleneck.name,
    bottleneckSegment: bottleneck.jamSegment,
    bottleneckCongestion: bottleneck.congestion,
    bottleneckName: bottleneck.congestionName,
    targetRoute: target.id, targetRouteName: target.name,
    targetSegment: target.jamSegment,
    prog: prog ? {
      route: prog.route, routeName: _pr342RouteDef(prog.route).name,
      startDay: prog.startDay, untilDay: prog.untilDay,
      untilTxt: _pr342Date(prog.untilDay), cost: prog.cost, fit: prog.fit,
    } : null,
    running: !!prog,
  };
}

/* ---------- 增量：只交一小截，出口只补差额 ---------- */
function _pr342ClaimFor(route, weather) {
  if (!route) return 0;
  var adj = 1;
  if (weather === 'rain' || weather === 'storm' || weather === 'snow') {
    /* 雨雪天步行骑车的人赶路不停，站口躲雨的人反倒好招呼 */
    adj = (route.id === 'metro' || route.id === 'bus') ? 1.04
      : route.id === 'car' ? 0.95 : 0.90;
  } else if (weather === 'heat' && (route.id === 'walk' || route.id === 'ride')) {
    adj = 0.96;
  }
  var claim = _pr342Params.claimCap * _pr342Num(0.45 + 0.55 * _pr342Clamp01(route.fit), 0.45, 1, 0.6) * adj;
  return Math.round(_pr342Num(claim, 0.002, _pr342Params.claimCap, 0) * 10000) / 10000;
}
/* 路口招呼增量单独看（只供摆数）：正办着的店今天至多多招
 * 0.6 个百分点的客；没办、到期、关了的店、没真花过钱的记
 * 录恒 0。集成处不要拿它再加一遍——用下面的出口函数。 */
function popRoute342TrafficClaim(storeOrId, day) {
  var store = _pr342StoreById(
    (storeOrId && typeof storeOrId === 'object') ? storeOrId.id : storeOrId);
  if (!store || _pr342BadId(store.id) || !_pr342Open(store)) return 0;
  var d = (day == null) ? _pr342Day() : Math.round(_pr342Num(day, 0, 100000, _pr342Day()));
  var prog = _pr342ActiveProg(store.id, d);
  if (!prog || !(prog.cost >= _pr342Params.minPaid)) return 0; /* 没真花过钱不白招客 */
  var r = popRoute342Of(store, d);
  if (!r) return 0;
  var route = null;
  r.routes.forEach(function (x) { if (x.id === prog.route) route = x; });
  if (!route) route = { id: prog.route, fit: prog.fit }; /* 那条路今天没进前三，按办时使劲程度算 */
  return _pr342ClaimFor(route, r.weather);
}
function _pr342ClampFactor(f) {
  return Math.round(_pr342Num(f, _pr342Params.factorFloor, _pr342Params.factorCap, 1) * 10000) / 10000;
}
/* 因果单一出口（来客）：既有出口（人流那截，已含街坊/结伴；
 * 它不在场时逐级退）+ 试吃招呼那一截 + 路口招呼这一截，
 * 共用 0.94–1.06 总封顶、只补差额。没办路口招呼时等于既有
 * 出口加试吃那截压回封顶，与接线前逐位一致；都没动过恒 1。 */
function popRoute342TrafficFactor(storeOrId, day) {
  var store = _pr342StoreById(
    (storeOrId && typeof storeOrId === 'object') ? storeOrId.id : storeOrId);
  if (!store || _pr342BadId(store.id) || !_pr342Open(store)) return 1;
  var d = (day == null) ? _pr342Day() : Math.round(_pr342Num(day, 0, 100000, _pr342Day()));
  var base = 1;
  try {
    var f = null;
    if (typeof popFlowCombinedTrafficFactor === 'function') f = +popFlowCombinedTrafficFactor(store, d);
    else if (typeof popSocialCombinedTrafficFactor === 'function') f = +popSocialCombinedTrafficFactor(store, d);
    else if (typeof popEnvCombinedFactor === 'function') f = +popEnvCombinedFactor(store, d);
    else if (typeof popTrafficFactor === 'function') f = +popTrafficFactor(store, d);
    if (f != null && isFinite(f) && f > 0) base = f;
  } catch (e) {}
  var near = 0;
  try {
    if (typeof popNearTrafficClaim === 'function') {
      var n = +popNearTrafficClaim(store, d);
      if (isFinite(n) && n > 0) near = Math.min(0.008, n);
    }
  } catch (e) {}
  return _pr342ClampFactor(base + near + popRoute342TrafficClaim(store, d));
}

/* ---------- 老板亲手：路口招呼 ---------- */
/* 报价（只读）：在人多又堵的那条路的路口招呼，花多少钱、管
 * 到哪天、管期内平均约多招多少客（按未来 7 天的日子逐日演
 * 算平均），以及眼下能不能办、不能办是为什么。 */
function popRoute342Quote(storeId) {
  var store = _pr342StoreById(storeId);
  if (!store) return { ok: false, reason: 'none', msg: '没找着这家店，先看门店名单再定。' };
  var today = _pr342Day();
  var seats = _pr342Seats(store);
  var cost = Math.round((_pr342Params.costBase + seats * _pr342Params.costPerSeat) / 10) * 10;
  var r = _pr342Open(store) ? popRoute342Of(store, today) : null;
  var target = null, gainPct = 0;
  if (r) {
    r.routes.forEach(function (x) { if (x.id === r.targetRoute) target = x; });
    var sum = 0;
    for (var i = 0; i < _pr342Params.actDays; i++) {
      var dayR = popRoute342Of(store, today + i);
      var dayRoute = null;
      if (dayR) dayR.routes.forEach(function (x) { if (x.id === r.targetRoute) dayRoute = x; });
      sum += _pr342ClaimFor(dayRoute || target, dayR ? dayR.weather : '');
    }
    gainPct = Math.round(sum / _pr342Params.actDays * 1000) / 10;
  }
  var st = _pr342Peek();
  var prog = st ? st.programs[String(store.id)] : null;
  var active = !!(prog && prog.cost >= _pr342Params.minPaid && today >= prog.startDay && today <= prog.untilDay);
  var cooling = !!(prog && prog.cost >= _pr342Params.minPaid && !active && today > prog.untilDay
    && today <= prog.untilDay + _pr342Params.cooldownDays);
  var runningCount = _pr342RunningCount(today);
  var untilDay = today + _pr342Params.actDays - 1;
  var can = true, reason = '';
  if (!_pr342Open(store)) {
    can = false;
    reason = String(store.name || '这家店') + '眼下没在营业，是家闲店，路口招呼等开起来再办。';
  } else if (typeof store.staff === 'number' && isFinite(store.staff) && store.staff <= 0) {
    can = false;
    reason = String(store.name || '这家店') + '店里眼下没人手可派去路口，先把人招齐再办。';
  } else if (active) {
    can = false;
    reason = String(store.name || '这家店') + '正办着路口招呼（管到' + _pr342Date(prog.untilDay) +
      '），别重复花钱；到期后歇 ' + _pr342Params.cooldownDays + ' 天再办下一轮。';
  } else if (cooling) {
    can = false;
    reason = String(store.name || '这家店') + '上一轮路口招呼刚到期，歇一歇，' +
      _pr342Date(prog.untilDay + _pr342Params.cooldownDays + 1) + '起再办，免得路口天天摆摊街坊看腻。';
  } else if (runningCount >= _pr342Params.maxRunning) {
    can = false;
    reason = '眼下已有 ' + runningCount + ' 家店在办路口招呼，人手小样都排满了，' +
      String(store.name || '这家店') + '等一轮到期再办。';
  }
  return {
    ok: true, can: can, reason: reason, today: today,
    storeId: store.id, storeName: String(store.name || '未命名门店'),
    route: target ? target.id : '', routeName: target ? target.name : '',
    segment: target ? target.jamSegment : '',
    fit: target ? target.fit : 0,
    cost: cost, days: _pr342Params.actDays,
    startDay: today, untilDay: untilDay, untilTxt: _pr342Date(untilDay),
    trafficGainPct: gainPct,
    running: active, cooling: cooling, runningCount: runningCount,
    rough: r ? r.rough : true,
  };
}
function popRoute342Do(storeId, opts) {
  opts = _pr342Opts(opts);
  var q = popRoute342Quote(storeId);
  if (!q.ok) return q;
  var what = '给' + q.storeName + '办路口招呼';
  if (!q.can) return { ok: false, reason: 'blocked', cost: q.cost, msg: q.reason };
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) {
    return { ok: false, reason: 'state', cost: q.cost, msg: what + '眼下办不了，钱一分没动。' };
  }
  var cash = _pr342Cash();
  if (cash != null && cash < q.cost) {
    return { ok: false, reason: 'cash', cost: q.cost, cash: cash,
      msg: '账上现金只有 ' + _pr342Money(cash) + '，' + what + '要 ' + _pr342Money(q.cost) + '，先把现金腾出来再办，一分没动。' };
  }
  var blocked = _pr342Gate(q.cost, opts, what);
  if (blocked) return blocked;
  var why = '路口招呼：' + q.storeName + '派店员到' + q.segment + '发试吃小样指路';
  if (!_pr342Spend(q.cost, why, q.storeId)) {
    _pr342GateRollback(opts);
    return { ok: false, reason: 'cash', cost: q.cost, msg: what + '没办成，钱一分没动，稍后再办。' };
  }
  _pr342GateCommit(opts);
  var st = _pr342Ensure();
  st.seq++; /* 同日办成：指纹随序号变，当天来客立刻算上这一截 */
  st.programs[String(q.storeId)] = {
    route: q.route, startDay: q.today, untilDay: q.untilDay,
    cost: q.cost, fit: q.fit, expiredNotified: 0,
  };
  st.stats.launches++;
  st.stats.costTotal += q.cost;
  var text = what + '办上了：店员到' + q.segment + '（' + q.routeName +
    '那条路）发试吃小样、给街坊指路，花了 ' + _pr342Money(q.cost) +
    '，管到' + q.untilTxt + '。路上的人平日本来就在来客里，这件事只多招一小截——' +
    '管期内来客平均约多 ' + q.trafficGainPct + '%（与街坊、结伴、人流、试吃合起来至多多 6%）。';
  _pr342Log(st, q.today, text);
  return { ok: true, storeId: q.storeId, route: q.route, routeName: q.routeName,
    segment: q.segment, cost: q.cost, fit: q.fit,
    untilDay: q.untilDay, untilTxt: q.untilTxt,
    trafficGainPct: q.trafficGainPct,
    msg: '✔ ' + text };
}
/* 日界/懒结算：到期提醒一次，重复调不重复记；没办过直接
 * 返回不落键。 */
function popRoute342Tick(day) {
  var out = { programsExpired: 0 };
  if (!_pr342HasState()) return out;
  /* 目标日钳到今天：传未来日子等同今天，不提前到期。 */
  var today = (day == null) ? _pr342Day()
    : Math.min(_pr342Day(), Math.round(_pr342Num(day, 0, 100000, _pr342Day())));
  var st = _pr342Ensure();
  if (!st) return out;
  Object.keys(st.programs).forEach(function (k) {
    var prog = st.programs[k];
    if (prog.cost >= _pr342Params.minPaid && today > prog.untilDay && !prog.expiredNotified) {
      prog.expiredNotified = 1;
      out.programsExpired++;
      var store = _pr342StoreById(k);
      _pr342Log(st, prog.untilDay + 1, (store ? String(store.name || '门店') : '门店') +
        '的路口招呼到期了，路口那摊收起来，多招的那一小截街坊回落了；歇 ' +
        _pr342Params.cooldownDays + ' 天，想接着吃这口再办一轮。');
    }
  });
  return out;
}
/* 一屏读数（只读）：营业门店名单与眼下选的那家的路线、报价。
 * 不落键。 */
function popRoute342View(selectedId) {
  var today = _pr342Day();
  var st = _pr342Peek();
  var open = _pr342Stores().filter(_pr342Open);
  var sel = null;
  open.forEach(function (s) {
    if (selectedId != null && String(s.id) === String(selectedId)) sel = s;
  });
  if (!sel && _pr342Sel != null) {
    open.forEach(function (s) { if (String(s.id) === String(_pr342Sel)) sel = s; });
  }
  if (!sel) sel = open[0] || null;
  var stores = open.map(function (s) {
    var prog = _pr342ActiveProg(s.id, today);
    return {
      storeId: s.id, storeName: String(s.name || '未命名门店'),
      city: String(s.city || ''), zone: String(s.zone || ''),
      kind: String(s.kind || ''),
      selected: !!sel && String(s.id) === String(sel.id),
      running: !!prog,
      routeName: prog ? _pr342RouteDef(prog.route).name : '',
      untilTxt: prog ? _pr342Date(prog.untilDay) : '',
      trafficClaim: popRoute342TrafficClaim(s, today),
    };
  });
  var route = sel ? popRoute342Of(sel, today) : null;
  if (route) route.quote = popRoute342Quote(sel.id);
  var stats = st ? st.stats : { launches: 0, costTotal: 0 };
  return {
    today: today, dateTxt: _pr342Date(today), engaged: !!st,
    stores: stores, selectedId: sel ? sel.id : null, route: route,
    runningCount: stores.filter(function (x) { return x.running; }).length,
    stats: stats,
    log: st ? st.log.slice(0, 6) : [],
  };
}
function popRoute342Kpis() {
  var v = popRoute342View();
  return [
    ['正办路口招呼的店', v.runningCount ? v.runningCount + ' 家' : '还没有'],
    ['眼下这家人最多的来路', v.route ? v.route.topRouteName : '没有营业门店'],
    ['今天最堵的一段', v.route ? v.route.bottleneckSegment : '暂无'],
    ['路口招呼已花', v.stats.costTotal ? _pr342Money(v.stats.costTotal) : '还没花过'],
  ];
}
function popRoute342Effect() {
  var v = popRoute342View();
  var byStore = {};
  v.stores.forEach(function (x) {
    if (x.running) byStore[String(x.storeId)] = { routeName: x.routeName, trafficClaim: x.trafficClaim };
  });
  return { engaged: v.engaged, running: v.runningCount, byStore: byStore, stats: v.stats };
}

/* 街坊出行路线卡：选一家店，三条主要来路与最堵的一段摆在眼
 * 前，路口招呼按钮在路线底下。打开时先懒结算；没办过时只看
 * 不落键。样式自带，不靠外面的排版。 */
function popRoute342CardHTML(selectedId) {
  popRoute342Tick();
  var v = popRoute342View(selectedId);
  var msg = _pr342Msg;
  _pr342Msg = '';
  var kpi = function (label, val, sub) {
    return '<div style="flex:1;min-width:120px"><div style="font-size:11.5px;color:var(--mut);font-weight:700">' + label + '</div>' +
      '<div style="font-size:17px;font-weight:800">' + val + '</div>' +
      '<div style="font-size:11px;color:var(--mut);font-weight:700">' + sub + '</div></div>';
  };
  var pct = function (x) { return Math.round(x * 100) + '%'; };
  var btnStyle = 'min-height:44px;padding:10px 14px;margin:4px 6px 4px 0;border-radius:10px;border:1px solid var(--line,#888);cursor:pointer;';
  var selBtns = v.stores.map(function (x) {
    var hot = x.selected ? 'border:2px solid var(--acc,#F5C86B);font-weight:800;' : '';
    return '<button type="button" class="actBtn" data-poproute342-store="' + _pr342Esc(String(x.storeId)) +
      '" aria-pressed="' + (x.selected ? 'true' : 'false') + '" style="' + btnStyle + hot + '">' +
      _pr342Esc(x.storeName) + (x.running ? ' · ●正办路口招呼' : '') + '</button>';
  }).join('');
  var body = '';
  if (v.route) {
    var r = v.route;
    var head = '<div style="margin-top:6px"><b>' + _pr342Esc(r.storeName) + '的街坊怎么来</b> ' +
      '<span class="pill">今天' + _pr342Esc(r.dayName) + ' · ' + _pr342Esc(r.dateTxt) + '</span><br>' +
      '<small style="color:var(--mut)">' + _pr342Esc(r.city) +
      (r.zone ? ' · ' + _pr342Esc(r.zone) : ' · 商圈暂缺') +
      (r.kind ? ' · 本店业态' + _pr342Esc(r.kind) : '') +
      ' · ' + _pr342Esc(r.weatherNote) +
      (r.rough ? '（来路构成粗估）' : '') + '</small></div>';
    var cards = r.routes.map(function (x) {
      var slotTxt = x.slots.map(function (s) {
        return (s.id === x.peakSlot ? '★' : '') + s.name + '约' + pct(s.share);
      }).join(' · ');
      return '<div style="flex:1;min-width:230px;max-width:360px;padding:8px 10px;border:1px solid var(--line,rgba(128,128,128,.3));border-radius:10px' +
        (x.isTarget ? ';border:2px solid var(--acc,#F5C86B)' : '') + '">' +
        '<b>' + _pr342Esc(x.name) + '</b> ' +
        '<span class="pill' + (x.strengthName === '人最多' ? ' gold' : '') + '">' +
        x.strengthMark + ' ' + _pr342Esc(x.strengthName) + ' · 约占来客 ' + pct(x.share) + '</span>' +
        (x.isTarget ? ' <span class="pill gold">★路口招呼就摆这条路</span>' : '') +
        '<div style="height:8px;border:1px solid var(--line,#888);border-radius:4px;overflow:hidden;margin:6px 0" aria-hidden="true">' +
        '<span style="display:block;height:100%;width:' + Math.round(x.share * 100) + '%;background:var(--acc,#F5C86B)"></span></div>' +
        '<div style="font-size:11.5px;color:var(--mut);font-weight:700;line-height:1.7">' +
        _pr342Esc(x.how) + '<br>哪段人多：' + _pr342Esc(slotTxt) + '（★' +
        _pr342Esc(x.peakSlotName) + '人最多）<br>' +
        '最堵的一段：' + _pr342Esc(x.jamSegment) + ' · ' + x.congestionMark + ' ' +
        _pr342Esc(x.congestionName) + '（堵 ' + x.congestion + '）' +
        (x.isBottleneck ? ' · 今天三条路里就数这段最堵' : '') + '</div></div>';
    }).join('');
    var status = r.running
      ? '<div style="font-size:11.5px;font-weight:700;margin-top:6px">● 正办着路口招呼（' +
        _pr342Esc(r.prog.routeName) + '那条路），管到' + _pr342Esc(r.prog.untilTxt) +
        '；今天来客约多 ' + (Math.round(popRoute342TrafficClaim(r.storeId) * 1000) / 10) + '%。</div>'
      : '<div style="font-size:11.5px;color:var(--mut);font-weight:700;margin-top:6px">○ 还没办路口招呼，街坊照平日的路来，来客一分不变；人多又堵的是' +
        _pr342Esc(r.targetRouteName) + '那条路，最堵的一段在' + _pr342Esc(r.bottleneckSegment) + '。</div>';
    var label = '办路口招呼 · ' + r.quote.routeName + ' · 花 ' + _pr342Money(r.quote.cost) +
      ' · 管 7 天 · 来客约多 ' + r.quote.trafficGainPct + '%';
    var btn = r.quote.can
      ? '<button type="button" class="actBtn" data-poproute342-do="' + _pr342Esc(String(r.storeId)) +
        '" aria-pressed="false" style="' + btnStyle + 'border:2px solid var(--acc,#F5C86B);font-weight:800;">★ ' +
        _pr342Esc(label) + '</button>'
      : '<button type="button" class="actBtn" disabled aria-pressed="false" style="' + btnStyle + '">✕ ' +
        _pr342Esc(label) + '</button>';
    var whyNot = r.quote.can ? ''
      : '<div style="font-size:11.5px;color:var(--mut);font-weight:700;line-height:1.7">' + _pr342Esc(r.quote.reason) + '</div>';
    body = head +
      '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:8px">' + cards + '</div>' +
      status + '<div style="margin-top:6px">' + btn + '</div>' + whyNot;
  }
  return '<div class="miniCard glass" id="popRoute342Card" style="margin-bottom:12px"><h4>街坊出行路线</h4>' +
    '<div style="display:flex;gap:12px;flex-wrap:wrap;margin:6px 0">' +
    kpi('正办路口招呼的店', v.runningCount ? v.runningCount + ' 家' : '还没有', '一轮管 7 天，到期歇 3 天；同时至多 3 家') +
    kpi('眼下这家人最多的来路', v.route ? _pr342Esc(v.route.topRouteName) : '暂无', '街坊多半从这条路来') +
    kpi('今天最堵的一段', v.route ? _pr342Esc(v.route.bottleneckSegment) : '暂无',
      v.route ? v.route.bottleneckName + '（堵 ' + v.route.bottleneckCongestion + '）' : '有营业门店后摆在这里') +
    kpi('路口招呼已花', v.stats.costTotal ? _pr342Money(v.stats.costTotal) : '还没花过', '只多招一小截，不重复算路上平日的街坊') +
    '</div>' +
    '<div class="cpNote" style="margin:6px 0">选一家店，看看街坊今天怎么来：三条主要来路各有多少人、早高峰午市晚高峰夜宵哪段人多、路上最堵的一段在哪。派店员到人多又堵的那条路的路口发试吃小样指路，只多招一小截，没办一分不变。</div>' +
    '<div class="toolRow"><span class="cnt popRoute342Msg" role="status" aria-live="polite">' + _pr342Esc(msg) + '</span></div>' +
    (v.stores.length
      ? '<div style="margin-top:4px">' + selBtns + '</div>' + body
      : '<div style="font-size:12px;color:var(--mut);font-weight:700">眼下没有营业中的门店，街坊出行路线的事等门店开起来再办。</div>') +
    (v.log.length ? '<div style="font-size:11.5px;color:var(--mut);font-weight:700;margin-top:8px;line-height:1.7">' +
      v.log.slice(0, 3).map(function (x) { return _pr342Esc(_pr342Date(x.day) + ' · ' + x.text); }).join('<br>') + '</div>' : '') +
    '</div>';
}
function _pr342Confirm(text) {
  try { return typeof confirm === 'function' ? !!confirm(text) : false; } catch (e) { return false; }
}
function popRoute342Bind(root, rerender) {
  if (!root || !root.querySelectorAll) return;
  var done = function (m) {
    _pr342Msg = m || '';
    if (typeof rerender === 'function') rerender();
  };
  root.querySelectorAll('[data-poproute342-store]').forEach(function (b) {
    b.addEventListener('click', function () {
      _pr342Sel = b.getAttribute('data-poproute342-store');
      done('');
    });
  });
  root.querySelectorAll('[data-poproute342-do]').forEach(function (b) {
    b.addEventListener('click', function () {
      var id = b.getAttribute('data-poproute342-do');
      var q = popRoute342Quote(id);
      if (!q.ok || !q.can) { done(q.msg || q.reason); return; }
      if (!_pr342Confirm('给' + q.storeName + '办路口招呼：派店员到' + q.segment +
        '发试吃小样指路，花 ' + _pr342Money(q.cost) + '，管到' + q.untilTxt +
        '，管期内来客平均约多 ' + q.trafficGainPct + '%。确认吗？')) return;
      var run = function (opts) { return popRoute342Do(id, opts); };
      var r = run({});
      if (r && r.needFounderConfirm && _pr342Confirm(r.msg + '\n确认要办吗？')) r = run({ founderConfirmed: true });
      done(r && r.msg);
    });
  });
}
/* 运营管理中心页挂载：把街坊出行路线卡摆到眼前，按钮点完重画。 */
function popRoute342Mount(el, d) {
  if (!el || (d && d.id !== 'ops') || typeof document === 'undefined' || !document.createElement) return;
  var card = document.createElement('div');
  card.innerHTML = '<div id="popRoute342Box"></div>';
  el.insertBefore(card, el.firstChild);
  var box = card.querySelector('#popRoute342Box');
  if (!box) return;
  var draw = function () {
    box.innerHTML = popRoute342CardHTML();
    popRoute342Bind(box, draw);
  };
  draw();
}
