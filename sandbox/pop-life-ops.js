/* ================= 街坊生活圈（sandbox/pop-life-ops.js）v3.44 A组 =================
 * 居民模拟主线：周边街坊不是一串走动的人，他们有自己的
 * 一周——工作日赶着通勤、午休出来吃顿午餐，周末一家人逛
 * 街下馆子，月中发了工资手头松一截、等发薪那几天手头紧
 * 一截，年轻人夜里出来吃夜宵。本文件把选定门店周边居民
 * 的一周生活节奏摆到运营/总部卡片上，再给老板一件亲手能
 * 办的事，不另造一本账：
 *   ① 一周节奏只读现账现算：街坊构成（上班族/家庭/年轻
 *      人/学生、收入、价格敏感、夜里热闹程度）读街坊画像
 *      popProfileOf，门口人流四时段与去向读人流现账
 *      popFlowOf；工作日通勤午餐、周末家庭逛街、发薪日前
 *      后手头松紧、夜宵时段四截强弱由构成与日子确定性派
 *      生，同一家店同一天每次打开都是同一副样子。画像不在
 *      场时按商圈派生构成并明说构成粗估，人流账不在场时
 *      明说人流账暂缺、时段强弱按街坊构成粗估，营收账没
 *      有的店明说暂缺、不摆假数。只看不落键、不动钱，开局
 *      零变化；
 *   ② 老板亲手一件事：「社区便民日」——在店门口摆便民摊，
 *      给周边街坊备平价套餐、免费热茶与座椅，街坊顺路进
 *      店吃一顿，真扣钱一次（GAME.mut.money.spend 一处、
 *      过大额核对门），管 7 天；一轮到期后歇 7 天才能再
 *      办，全公司同时至多 3 家店在办。闲店（没在营业、店
 *      里没人手、生意太淡）、营收账暂缺、正办着、歇着还没
 *      满、已有 3 家在办、现金不够、大额门没确认一律拒绝
 *      且零副作用：一分不动、不落键；
 *   ③ 因果单一出口、防双计：周边街坊平日本来就在既有来客
 *      里，便民日只多招一小截，增量至多 0.7 个百分点，只
 *      经 popLife344TrafficFactor 一处交给来客账：它内部先
 *      读既有出口 popRoute342TrafficFactor（已含街坊/结
 *      伴/人流/试吃/路口招呼那几截；它不在场时逐级退
 *      popFlowCombinedTrafficFactor / popSocialCombined-
 *      TrafficFactor / popEnvCombinedFactor / popTraffic-
 *      Factor 并补试吃那一截 popNearTrafficClaim），算清已
 *      占多少，再只补差额，与那几截共用 0.94–1.06 总封
 *      顶——原出口已顶到 1.06 时一分不加，同一批街坊不重
 *      复算。popLife344Bonus 只供摆数，集成处不要拿它再加
 *      一遍。没办、到期、关了的店增量恒零，出口原样等于既
 *      有出口，开局与旧档零变化。本文件不直接乘任何账、不
 *      另记营收。
 * 状态挂 GAME.state.cross.poplife344（随全量克隆进存档，格
 * 式仍为 1），懒种子：只看不落键，第一次真办成才建；旧档
 * 没有这一格照常打开。好处只认真扣钱记下的轮次：没花够一
 * 轮钱的记录增量恒零，起止日、假店、原型键、天文数在清洗
 * 时收回界内（管几天写死不随坏档拉长、同时在办超过 3 家
 * 的假账只留 3 家），自报状态零成本白拿好处一律清掉。文案
 * 只写游戏世界里的事（街坊一周怎么过、哪天手头松、花多少
 * 钱管到哪天、来客约多几成），日期一律年月日，按钮不小于
 * 44px，状态带字带形。
 * 集成（集成组）接线，逐行照做：
 *   - 拼版：本文件排在 pop-route-ops.js 之后拼入（画像/人
 *     流/试吃/路口招呼都在更前面；任一不在场时本文件守卫
 *     读取、按商圈粗估照常打开，不报错）；拼版清单里在路口
 *     招呼那块之后加本文件一块，并同步 twin 仓库 sandbox/
 *     镜像再拼版；
 *   - 运营/总部挂载行：popLife344Mount(el, d)（d.id 为
 *     'ops' 或 'hq'，不传 d 也挂），或摆
 *     popLife344CardHTML() 并 popLife344Bind(box, draw)
 *     绑按钮；
 *   - 日界行（sim.js，popRoute342Tick 那一行旁）：
 *       try { if (typeof popLife344Tick === 'function') popLife344Tick(day); } catch (e) {}
 *     到期提醒一次，不调也不丢账，打开卡片会懒结算；
 *   - 读档行（save.js，poproute342 那一行旁），强制以存档
 *     为准覆盖、旧档无键清残留：
 *       try { if (typeof popLife344Restore === 'function') popLife344Restore(g && g.cross ? _saveClone(g.cross.poplife344) : undefined); else _saveForceSubkey(GAME.state.cross, g && g.cross, 'poplife344'); } catch (e) { notePartial('domain:cross:restore-threw'); }
 *   - 来客出口接线行：storeops/storeops.js 的
 *     storeOpsTrafficFactor 里原来认
 *     popRoute342TrafficFactor 的那一段（if
 *     popRoute342TrafficFactor … else 退级合算并补试吃截），
 *     整段换成下面一行（本函数内部已含路口招呼出口与前面
 *     几截、只补便民日差额，不要保留旧段、不要再加
 *     popLife344Bonus、不要再叠一层封顶，否则同一批街坊会
 *     算两遍）：
 *       if (typeof popLife344TrafficFactor === 'function') _popF = popLife344TrafficFactor(store, d);
 *       else if (typeof popRoute342TrafficFactor === 'function') _popF = popRoute342TrafficFactor(store, d);
 *     （else 退级旧段原样保留在本文件不在场时用。）不要接
 *     到营收、复购率或评分的别处。
 *   - 残差指纹登记（同日办的招客事若没登记，当天来客读数
 *     还用旧缓存、便民日白办）：把 'poplife344' 添进
 *     customer/cust2.js 的 _CUST2_RESID_CROSS_KEYS 数组
 *     （与 'poproute342'、'storecheckout343' 同列）。本文件
 *     办成时 seq 自增一格，指纹随之变化、同日立刻重算；只
 *     加清单一行，不要改指纹算法。
 * 函数名查重：popLife344 / POPLIFE344 / _pl344 / poplife344
 * / 社区便民日 / 街坊生活圈在 sandbox 内无重名（2026-12-16
 * grep 核过）。 */
var POPLIFE344_PARAMS = {
  claimCap: 0.007,        /* 社区便民日来客增量至多多 0.7 个百分点 */
  factorFloor: 0.94,      /* 与街坊/结伴/人流/试吃/路口招呼共用总封顶下限 */
  factorCap: 1.06,        /* 与街坊/结伴/人流/试吃/路口招呼共用总封顶上限 */
  actDays: 7,             /* 一轮社区便民日管 7 天 */
  cooldownDays: 7,        /* 一轮到期后歇 7 天才能再办 */
  maxRunning: 3,          /* 同时至多 3 家店在办社区便民日 */
  idleRevenue: 1500,      /* 日营收低于这条线算闲店，先别花这笔钱 */
  costBase: 600,          /* 便民摊与平价套餐备料：底子 600 元 */
  costPerSeat: 4,         /* 每座 4 元（店大摊子摆得开、备料多） */
  minPaid: 600,           /* 没花够一轮的钱不算真办过、不给好处 */
  storeCap: 160, logCap: 40,
};
var _pl344Msg = '';
var _pl344Sel = null; /* 卡上眼下选的店，只记在眼前、不进存档 */
function _pl344Num(v, lo, hi, dft) {
  var n = +v;
  if (!isFinite(n)) return dft;
  return Math.max(lo, Math.min(hi, n));
}
function _pl344Clamp01(v) { return _pl344Num(v, 0, 1, 0); }
function _pl344BadId(id) {
  return id == null || id === '' || id === '__proto__' || id === 'constructor' || id === 'prototype';
}
function _pl344Day() {
  try { return Math.floor(GAME.state.time.day); } catch (e) {}
  try { return (typeof gDay !== 'undefined' && isFinite(+gDay)) ? Math.floor(+gDay) : 214; } catch (e) { return 214; }
}
function _pl344DateObj(day) {
  try { if (typeof gameDate === 'function') return gameDate(day); } catch (e) {}
  return new Date(2026, 4, 4 + (Math.floor(day) - 1)); /* 开业那天是 2026年5月4日 */
}
function _pl344Date(day) {
  try { if (typeof fmtDate === 'function') return fmtDate(day); } catch (e) {}
  var dt = _pl344DateObj(day);
  return dt.getFullYear() + '年' + (dt.getMonth() + 1) + '月' + dt.getDate() + '日';
}
function _pl344Money(n) { return '¥' + Math.round(_pl344Num(n, -1000000000000, 1000000000000, 0)).toLocaleString('zh-CN'); }
function _pl344Esc(s) {
  return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;')
    .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
function _pl344Cash() {
  try { return (typeof GAME !== 'undefined' && GAME.state && GAME.state.money) ? (+GAME.state.money.cash || 0) : null; } catch (e) { return null; }
}
function _pl344Stores() {
  try {
    var list = (typeof GAME !== 'undefined' && GAME.state && GAME.state.stores) ? GAME.state.stores.list : null;
    return Array.isArray(list) ? list.filter(function (s) { return s && !_pl344BadId(s.id); }) : [];
  } catch (e) { return []; }
}
function _pl344StoreById(id) {
  if (_pl344BadId(id)) return null;
  var found = null;
  _pl344Stores().forEach(function (s) { if (String(s.id) === String(id)) found = s; });
  return found;
}
/* 直传门店对象也只认真实名单里那一家：名单上没有的假店
 * 对象一律当没找到，假店自带的营收座位不算数、不花钱。 */
function _pl344ResolveStore(storeOrId) {
  if (storeOrId && typeof storeOrId === 'object') {
    return _pl344BadId(storeOrId.id) ? null : _pl344StoreById(storeOrId.id);
  }
  return _pl344StoreById(storeOrId);
}
function _pl344Open(s) {
  /* 白名单：只有营业中算开门（缺失状态按旧档兼容）；筹备中、
   * 停业等未知状态一律算闲店。 */
  return !!s && (!s.status || s.status === '营业中');
}
function _pl344Seats(s) {
  return (s && typeof s.seats === 'number' && isFinite(s.seats) && s.seats > 0)
    ? Math.min(1000, Math.floor(s.seats)) : 60;
}
function _pl344Hash(str) {
  var h = 2166136261, s = String(str);
  for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}
function _pl344Jitter(key, salt) {
  return ((_pl344Hash(key + '|' + salt) % 2001) - 1000) / 1000;
}
function _pl344Opts(opts) {
  return (opts && typeof opts === 'object' && !Array.isArray(opts)) ? opts : {};
}
var _pl344WeekNames = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];
function _pl344Calendar(day) {
  var dt = _pl344DateObj(day);
  var m = dt.getMonth() + 1, d = dt.getDate(), wd = dt.getDay();
  return {
    weekday: wd, weekdayName: _pl344WeekNames[wd],
    friday: wd === 5, weekend: wd === 0 || wd === 6,
    holiday: (m === 10 && d <= 7) || (m === 1 && d >= 28) || (m === 2 && d <= 4) || (m === 5 && d <= 5),
    monthDay: d,
  };
}
/* 发薪日前后手头松紧：多数单位月中前后发工资（与街坊需求
 * 那边同一口径），刚发薪那旬手头松、等发薪那几天手头紧。 */
function _pl344Payday(day) {
  var md = _pl344Calendar(day).monthDay;
  if (md >= 10 && md <= 16) {
    return { phase: 'loose', name: '刚发薪，手头松', mark: '●', mood: 1,
      note: '月中前后街坊刚发工资，下馆子舍得一截，平价套餐之外也愿意点两道好的。' };
  }
  if (md >= 17 && md <= 25) {
    return { phase: 'steady', name: '手头平稳', mark: '■', mood: 0.55,
      note: '离发薪还有些日子，街坊花钱照平常，套餐价格实在就愿意进门。' };
  }
  return { phase: 'tight', name: '等发薪，手头偏紧', mark: '▲', mood: 0.2,
    note: '还没到发薪的日子，街坊手头偏紧，盯着平价套餐和优惠看，贵了就改天再来。' };
}

/* ---------- 状态：挂 cross.poplife344，懒种子、坏档清洗 ---------- */
function _pl344HasState() {
  try { return !!(typeof GAME !== 'undefined' && GAME.state && GAME.state.cross && GAME.state.cross.poplife344 && typeof GAME.state.cross.poplife344 === 'object' && !Array.isArray(GAME.state.cross.poplife344)); } catch (e) { return false; }
}
function _pl344Blank(today) {
  return { v: 1, seq: 0, engagedDay: today, programs: {},
    stats: { launches: 0, costTotal: 0 }, log: [] };
}
/* 坏档清洗：原型键、假店（名单里没这家店）、起止日对不上
 * （还没开始就记着在办、管期超过一轮写死收回）、天文数一
 * 律收回界内；同时在办超过 3 家只留 3 家，多余格子删掉。
 * 只清洗已有状态、不给旧档添新格（只看不落键）。名单还没载
 * 入（空名单）时不按假店删，免得读档顺序误伤真轮次，好处
 * 那边仍逐店核真实名单。 */
function _pl344Clean(st) {
  if (!st || typeof st !== 'object' || Array.isArray(st)) return null;
  var P = POPLIFE344_PARAMS, today = _pl344Day();
  st.v = 1;
  st.seq = Math.round(_pl344Num(st.seq, 0, 1000000000000, 0)); /* 上限须远大于真办次数：钳回旧值会让下一次安排序号撞号、同日来客指纹不变 */
  st.engagedDay = Math.min(today, Math.round(_pl344Num(st.engagedDay, 0, 100000, 0)));
  var known = {};
  var storeList = _pl344Stores();
  storeList.forEach(function (s) { known[String(s.id)] = 1; });
  var raw = (st.programs && typeof st.programs === 'object' && !Array.isArray(st.programs)) ? st.programs : {};
  var cleaned = [];
  Object.keys(raw).slice(0, 400).forEach(function (k) {
    if (_pl344BadId(k)) return;
    if (storeList.length && !known[k]) return; /* 假店不留 */
    var r = raw[k];
    if (!r || typeof r !== 'object' || Array.isArray(r)) return;
    var start = Math.round(_pl344Num(r.startDay, 0, 100000, -1));
    if (start < 0 || start > today) return; /* 还没办的日子记着在办，不认 */
    if (start < today - 90) return; /* 早办完的轮次不复活 */
    var until = Math.round(_pl344Num(r.untilDay, start, start + P.actDays - 1,
      start + P.actDays - 1));
    cleaned.push({ key: k, prog: {
      startDay: start, untilDay: until,
      cost: Math.round(_pl344Num(r.cost, 0, 100000, 0)),
      fit: Math.round(_pl344Clamp01(r.fit) * 1000) / 1000,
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
  var stats = (st.stats && typeof st.stats === 'object' && !Array.isArray(st.stats)) ? st.stats : {};
  st.stats = {
    launches: Math.round(_pl344Num(stats.launches, 0, 100000, 0)),
    costTotal: Math.round(_pl344Num(stats.costTotal, 0, 100000000, 0)),
  };
  /* 轮次须与总账对得上：真办一轮 launches 与 costTotal 同步
   * 记一笔，轮次条数/花费合计超过总账的是自报的，不认——
   * 免得只写一条花了钱的记录就白招客。 */
  var programs = {}, runningKept = 0, keptCount = 0, keptCost = 0;
  cleaned.forEach(function (x) {
    if (Object.keys(programs).length >= P.storeCap) return;
    if (keptCount >= st.stats.launches) return;
    if (keptCost + x.prog.cost > st.stats.costTotal) return;
    if (x.prog.untilDay >= today) {
      if (runningKept >= P.maxRunning) return;
      runningKept++;
    }
    programs[x.key] = x.prog;
    keptCount++;
    keptCost += x.prog.cost;
  });
  st.programs = programs;
  st.log = (Array.isArray(st.log) ? st.log.slice(0, 400) : []).filter(function (x) { return x && typeof x === 'object' && x.text; })
    .slice(0, P.logCap).map(function (x) {
      return { day: Math.round(_pl344Num(x.day, 0, 100000, 0)), text: String(x.text).slice(0, 420) };
    });
  Object.keys(st).forEach(function (k) {
    if (['v', 'seq', 'engagedDay', 'programs', 'stats', 'log'].indexOf(k) < 0) delete st[k];
  });
  return st;
}
function _pl344Peek() {
  if (!_pl344HasState()) return null;
  try { return _pl344Clean(GAME.state.cross.poplife344); } catch (e) { return null; }
}
function _pl344Ensure() {
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return null;
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object' || Array.isArray(GAME.state.cross)) {
    GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  if (!_pl344HasState()) GAME.state.cross.poplife344 = _pl344Blank(_pl344Day());
  return _pl344Clean(GAME.state.cross.poplife344);
}
/* 读档后以存档为准：传存档里的 poplife344，旧档传 undefined
 * 删掉残留，上一局的话与选店不带进这一局。 */
function popLife344Restore(saved) {
  if (arguments.length === 0) return _pl344Peek();
  _pl344Msg = ''; _pl344Sel = null;
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return null;
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object' || Array.isArray(GAME.state.cross)) {
    GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  if (saved && typeof saved === 'object' && !Array.isArray(saved)) {
    GAME.state.cross.poplife344 = _pl344Clean(JSON.parse(JSON.stringify(saved)));
  } else {
    delete GAME.state.cross.poplife344;
  }
  return _pl344Peek();
}
function _pl344Log(st, day, text) {
  st.log.unshift({ day: day, text: text });
  if (st.log.length > POPLIFE344_PARAMS.logCap) st.log.length = POPLIFE344_PARAMS.logCap;
  try { if (typeof feedAdd === 'function') feedAdd('运营管理中心', '街坊', text, '经营'); } catch (e) {}
}
function _pl344Spend(amount, why, storeId) {
  try {
    return !!(typeof GAME !== 'undefined' && GAME.mut && GAME.mut.money &&
      typeof GAME.mut.money.spend === 'function' &&
      GAME.mut.money.spend(amount, why,
        { acct: 'misc', bizRef: { type: 'poplife344', id: String(storeId == null ? '' : storeId) }, memo: why }));
  } catch (e) { return false; }
}
/* 大额聚合门：与其它部门同一道门。被拦返回结果，没拦返回 null。 */
function _pl344Gate(fee, opts, what) {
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
    msg: (gate.reason || '这件大事须你亲手拍板') + '。' + what + '要花 ' + _pl344Money(fee) + '，没确认之前一分钱不动。',
  };
}
function _pl344GateRollback(opts) {
  try { if (typeof governanceMajorGateRollback === 'function') governanceMajorGateRollback(opts); } catch (e) {}
}
function _pl344GateCommit(opts) {
  try { if (typeof governanceMajorGateCommit === 'function') governanceMajorGateCommit(opts); } catch (e) {}
}
function _pl344ActiveProg(storeId, day) {
  var st = _pl344Peek();
  if (!st) return null;
  var prog = st.programs[String(storeId)];
  if (!prog || day < prog.startDay || day > prog.untilDay) return null;
  return prog;
}
function _pl344RunningCount(day) {
  var st = _pl344Peek();
  if (!st) return 0;
  return Object.keys(st.programs).filter(function (k) {
    var p = st.programs[k];
    if (!(day >= p.startDay && day <= p.untilDay)) return false;
    var s = _pl344StoreById(k);
    return !!s && _pl344Open(s); /* 停业店的轮次招不到客，也不占三家名额 */
  }).length;
}

/* ---------- 现账：街坊画像 / 门口人流，只读不建账 ---------- */
function _pl344Profile(store, day) {
  try {
    if (typeof popProfileOf === 'function') {
      var p = popProfileOf(store, day);
      if (p && typeof p === 'object') return p;
    }
  } catch (e) {}
  return null;
}
function _pl344Flow(store, day) {
  try {
    if (typeof popFlowOf === 'function') {
      var f = popFlowOf(store, day);
      if (f && typeof f === 'object' && Array.isArray(f.periods) && f.periods.length) return f;
    }
  } catch (e) {}
  return null;
}
/* 画像不在场时的粗构成：商圈关键词定大盘，与街坊画像同方向，
 * 卡上明说构成粗估。 */
function _pl344DeriveMix(store) {
  var zone = String(store.zone || ''), key = String(store.city || '') + '|' + zone;
  var base = { youth: 0.42, income: 0.55, office: 0.30, family: 0.30, student: 0.06 };
  if (/大学|下沙|五角场|学生/.test(zone)) base = { youth: 0.62, income: 0.38, office: 0.16, family: 0.12, student: 0.45 };
  else if (/陆家嘴|福田中心|科技园|高新|滨江|金融|CBD|写字楼/.test(zone)) base = { youth: 0.45, income: 0.78, office: 0.62, family: 0.18, student: 0.04 };
  else if (/社区|客村|员村|同和|嘉禾|市桥|闵行|通州|宝安|龙岗|白云/.test(zone)) base = { youth: 0.38, income: 0.52, office: 0.28, family: 0.46, student: 0.05 };
  else if (/天河|静安寺|徐家汇|三里屯|湖滨|太古里|春熙路|海岸城|中关村|望京|西湖/.test(zone)) base = { youth: 0.52, income: 0.66, office: 0.36, family: 0.24, student: 0.08 };
  var income = _pl344Clamp01(base.income + _pl344Jitter(key, 'inc') * 0.03);
  var youth = _pl344Clamp01(base.youth + _pl344Jitter(key, 'youth') * 0.04);
  var office = _pl344Clamp01(base.office + _pl344Jitter(key, 'office') * 0.03);
  var family = _pl344Clamp01(base.family + _pl344Jitter(key, 'family') * 0.03);
  var car = _pl344Clamp01(0.10 + income * 0.42 - base.student * 0.12);
  var metro = _pl344Clamp01(0.22 + office * 0.30 - car * 0.15);
  var walk = _pl344Clamp01(1 - car - metro - 0.08);
  return {
    youth: youth, income: income, office: office, family: family,
    student: base.student,
    priceSens: _pl344Clamp01(0.92 - income * 0.62 + base.student * 0.28),
    takeout: _pl344Clamp01(0.22 + youth * 0.48 + office * 0.18 - family * 0.14),
    night: _pl344Clamp01(0.12 + youth * 0.58 - family * 0.10),
    walk: walk, car: car, metro: metro, bus: _pl344Clamp01(1 - car - metro - walk),
    avgSpend: Math.round(36 + income * 88 - base.student * 10),
  };
}
function _pl344MixOf(store, day) {
  var p = _pl344Profile(store, day);
  if (p) {
    return { rough: false, profile: p, mix: {
      youth: _pl344Clamp01(p.youth), income: _pl344Clamp01(p.income),
      office: _pl344Clamp01(p.office), family: _pl344Clamp01(p.family),
      student: _pl344Clamp01(p.student), priceSens: _pl344Clamp01(p.priceSens),
      takeout: _pl344Clamp01(p.takeout), night: _pl344Clamp01(p.night),
      walk: _pl344Clamp01(p.walk), car: _pl344Clamp01(p.car),
      metro: _pl344Clamp01(p.metro), bus: _pl344Clamp01(p.bus),
      avgSpend: (typeof p.avgSpend === 'number' && isFinite(p.avgSpend)) ? Math.round(_pl344Num(p.avgSpend, 0, 100000, 0)) : null,
    } };
  }
  return { rough: true, profile: null, mix: _pl344DeriveMix(store) };
}
function _pl344PeriodShare(flow, id) {
  if (!flow) return null;
  var found = null;
  flow.periods.forEach(function (x) { if (x.id === id) found = _pl344Clamp01(x.share); });
  return found;
}
function _pl344DestShare(flow, id) {
  if (!flow || !Array.isArray(flow.dests)) return null;
  var found = null;
  flow.dests.forEach(function (x) { if (x.id === id) found = _pl344Clamp01(x.share); });
  return found;
}
function _pl344Strength(v) {
  var n = Math.round(_pl344Num(v, 2, 100, 50));
  return { strength: n,
    strengthName: n >= 72 ? '旺' : n >= 56 ? '偏旺' : n >= 40 ? '平稳' : '清淡',
    strengthMark: n >= 72 ? '▲' : n >= 56 ? '●' : n >= 40 ? '■' : '○' };
}
/* 某一天四截生活节奏的强弱（纯算）：构成定底子，日子挪强
 * 弱——工作日通勤午餐看上班族与午市人流，周末家庭逛街看
 * 家庭住户与逛街去向，发薪那截看手头松紧与价格敏感，夜宵
 * 看年轻人夜里热闹与夜宵时段人流。人流账在场时时段/去向
 * 占比并进来，不在场只按构成算、卡上明说粗估。 */
function _pl344Segments(store, mix, day) {
  var cal = _pl344Calendar(day);
  var pay = _pl344Payday(day);
  var flow = _pl344Flow(store, day);
  var rest = cal.weekend || cal.holiday;
  var lunchShare = _pl344PeriodShare(flow, 'lunch');
  var nightShare = _pl344PeriodShare(flow, 'night');
  var shopShare = _pl344DestShare(flow, 'shopping');
  var lunch = _pl344Strength(
    (18 + mix.office * 95 + mix.student * 30) * (rest ? (mix.office >= 0.45 ? 0.45 : 0.85) : 1) +
    (lunchShare != null ? (lunchShare - 0.28) * 60 : 0));
  var family = _pl344Strength(
    (16 + mix.family * 105 + mix.youth * 18) * (rest ? 1.25 : cal.friday ? 0.95 : 0.62) +
    (shopShare != null ? (shopShare - 0.18) * 70 : 0));
  var payday = _pl344Strength(
    22 + pay.mood * 48 + mix.income * 22 - mix.priceSens * 14 +
    (pay.phase === 'loose' ? (1 - mix.income) * 10 : 0));
  var night = _pl344Strength(
    (10 + mix.night * 95 + mix.youth * 28 - mix.family * 12) *
    (cal.friday || cal.weekend ? 1.22 : 1) +
    (nightShare != null ? (nightShare - 0.14) * 70 : 0));
  return [
    { id: 'commute', name: '工作日通勤午餐', strength: lunch.strength,
      strengthName: lunch.strengthName, strengthMark: lunch.strengthMark,
      when: '工作日午休那一阵',
      note: mix.office >= 0.45
        ? '上班族多，工作日午休涌出来吃午餐，出餐快、套餐实在最招人；周末写字楼清净，这截客人不在。'
        : '上班族不算多，工作日午餐多是周边办事与住户顺路吃一顿，午市不挤、胜在稳。' },
    { id: 'weekend', name: '周末家庭逛街', strength: family.strength,
      strengthName: family.strengthName, strengthMark: family.strengthMark,
      when: '周末白天到晚市',
      note: mix.family >= 0.38
        ? '家庭住户多，周末一家人逛街顺路下馆子，大桌与儿童餐椅备齐，这截最值得使劲。'
        : '家庭住户不算多，周末逛街的人里年轻人占大头，家庭大桌用得少、双人桌转得快。' },
    { id: 'payday', name: '发薪日前后手头松紧', strength: payday.strength,
      strengthName: payday.strengthName, strengthMark: payday.strengthMark,
      when: pay.name, note: pay.note },
    { id: 'night', name: '夜宵时段', strength: night.strength,
      strengthName: night.strengthName, strengthMark: night.strengthMark,
      when: '夜里九点往后',
      note: mix.night >= 0.42
        ? '年轻人多，夜里出来吃夜宵喝冰饮的旺，晚档别太早收，外卖打包要跟得上。'
        : '夜里出来的人不多，夜宵时段以熟客与晚归的人为主，备料别贪多。' },
  ];
}
/* 这一周（周一到周日）逐日节奏：哪天通勤午餐旺、哪天家庭
 * 逛街旺、哪天手头松哪天紧、夜宵哪天热闹，一眼摆清。 */
function _pl344Week(store, mix, today) {
  var cal = _pl344Calendar(today);
  var monday = today - ((cal.weekday + 6) % 7);
  var out = [];
  for (var i = 0; i < 7; i++) {
    var day = monday + i;
    var c = _pl344Calendar(day);
    var pay = _pl344Payday(day);
    var segs = _pl344Segments(store, mix, day);
    var byId = {};
    segs.forEach(function (s) { byId[s.id] = s; });
    var headline = segs.slice().sort(function (a, b) { return b.strength - a.strength; })[0];
    out.push({
      day: day, dateTxt: _pl344Date(day), weekdayName: c.weekdayName,
      isToday: day === today, weekend: c.weekend, holiday: c.holiday,
      dayName: c.holiday ? '节假日' : c.weekend ? '周末' : c.friday ? '周五' : '工作日',
      commuteStrength: byId.commute.strength,
      familyStrength: byId.weekend.strength,
      nightStrength: byId.night.strength,
      paydayPhase: pay.phase, paydayName: pay.name, paydayMark: pay.mark,
      headline: headline.name, headlineStrength: headline.strength,
    });
  }
  return out;
}
/* 便民日对这片街坊使不使劲：家庭住户、步行来的、对价格敏
 * 感的街坊越多，便民摊越招人；写字楼那片上班族午休赶时间，
 * 摊子使劲小一截。 */
function _pl344FitOf(mix) {
  var fit = 0.18 + mix.family * 0.42 + mix.walk * 0.28 + mix.priceSens * 0.30
    - Math.max(0, mix.office - 0.45) * 0.25;
  return Math.round(_pl344Num(fit, 0.15, 0.98, 0.5) * 1000) / 1000;
}
function _pl344ClaimFor(fit, day) {
  var cal = _pl344Calendar(day);
  var pay = _pl344Payday(day);
  var adj = 1;
  if (cal.weekend || cal.holiday) adj += 0.08;      /* 周末街坊逛街，便民摊前热闹 */
  if (pay.phase === 'tight') adj += 0.04;           /* 手头紧时平价套餐更招人 */
  else if (pay.phase === 'loose') adj += 0.02;      /* 刚发薪愿意顺路下馆子 */
  var claim = POPLIFE344_PARAMS.claimCap *
    _pl344Num(0.45 + 0.55 * _pl344Clamp01(fit), 0.45, 1, 0.6) * adj;
  return Math.round(_pl344Num(claim, 0.002, POPLIFE344_PARAMS.claimCap, 0) * 10000) / 10000;
}
/* 一家店周边居民的一周生活节奏（只读，不落键不动账）：四截
 * 强弱、这一周逐日样子、眼下手头松紧摆给老板看；正办着便
 * 民日时 prog 摆清管到哪天。关店与坏输入返回 null。 */
function popLife344Of(storeOrId, day) {
  var store = _pl344ResolveStore(storeOrId);
  if (!store || !_pl344Open(store)) return null;
  var d = (day == null) ? _pl344Day() : Math.round(_pl344Num(day, 0, 100000, _pl344Day()));
  var got = _pl344MixOf(store, d);
  var mix = got.mix;
  var flow = _pl344Flow(store, d);
  var cal = _pl344Calendar(d);
  var pay = _pl344Payday(d);
  var segments = _pl344Segments(store, mix, d);
  var top = segments.slice().sort(function (a, b) { return b.strength - a.strength; })[0];
  var prog = _pl344ActiveProg(store.id, d);
  var revenue = (typeof store.revenue === 'number' && isFinite(store.revenue))
    ? Math.round(_pl344Num(store.revenue, 0, 100000000, 0)) : null;
  return {
    storeId: store.id, storeName: String(store.name || '未命名门店'),
    city: String(store.city || ''), zone: String(store.zone || ''),
    kind: String(store.kind || ''), seats: _pl344Seats(store),
    revenue: revenue, revenueKnown: revenue != null,
    idle: revenue != null && revenue < POPLIFE344_PARAMS.idleRevenue,
    day: d, dateTxt: _pl344Date(d),
    weekend: cal.weekend, holiday: cal.holiday, friday: cal.friday,
    dayName: cal.holiday ? '节假日' : cal.weekend ? '周末' : cal.friday ? '周五' : '工作日',
    rough: got.rough, flowKnown: !!flow,
    sourceText: got.rough
      ? '街坊构成粗估（按商圈估的，调研过才准）' +
        (flow ? '' : '；人流账暂缺，时段强弱按街坊构成粗估')
      : flow
        ? '按周边街坊画像与门口人流摆的'
        : '按周边街坊画像摆的；人流账暂缺，时段强弱按街坊构成粗估',
    mix: {
      officePct: Math.round(mix.office * 100), familyPct: Math.round(mix.family * 100),
      youthPct: Math.round(mix.youth * 100), studentPct: Math.round(mix.student * 100),
      walkPct: Math.round(mix.walk * 100),
      incomeName: mix.income >= 0.72 ? '收入偏高' : mix.income >= 0.58 ? '收入中上' : mix.income >= 0.45 ? '收入中等' : '收入偏紧',
      priceName: mix.priceSens >= 0.62 ? '对价格敏感' : mix.priceSens >= 0.45 ? '价格适中就好' : '不太计较价格',
      avgSpend: mix.avgSpend,
    },
    segments: segments,
    topSegment: top.id, topSegmentName: top.name,
    payday: { phase: pay.phase, name: pay.name, mark: pay.mark, note: pay.note },
    week: _pl344Week(store, mix, d),
    fit: _pl344FitOf(mix),
    prog: prog ? {
      startDay: prog.startDay, untilDay: prog.untilDay,
      untilTxt: _pl344Date(prog.untilDay), cost: prog.cost, fit: prog.fit,
    } : null,
    running: !!prog,
  };
}

/* ---------- 增量：只交一小截，出口只补差额 ---------- */
/* 便民日增量单独看（只供摆数）：正办着的店今天至多多招 0.7
 * 个百分点的客；没办、到期、关了的店、没真花过钱的记录恒
 * 0。集成处不要拿它再加一遍——用下面的出口函数。 */
function popLife344Bonus(storeOrId, day) {
  var store = _pl344ResolveStore(storeOrId);
  if (!store || !_pl344Open(store)) return 0;
  var d = (day == null) ? _pl344Day() : Math.round(_pl344Num(day, 0, 100000, _pl344Day()));
  var prog = _pl344ActiveProg(store.id, d);
  if (!prog || !(prog.cost >= POPLIFE344_PARAMS.minPaid)) return 0; /* 没真花过钱不白招客 */
  return _pl344ClaimFor(prog.fit, d);
}
function _pl344ClampFactor(f) {
  return Math.round(_pl344Num(f, POPLIFE344_PARAMS.factorFloor, POPLIFE344_PARAMS.factorCap, 1) * 10000) / 10000;
}
/* 既有出口已占多少：先读路口招呼出口（已含街坊/结伴/人流/
 * 试吃/路口招呼），它不在场时逐级退并补试吃那一截。 */
function _pl344BaseFactor(store, d) {
  var base = 1, got = false;
  try {
    var f = null;
    if (typeof popRoute342TrafficFactor === 'function') {
      f = +popRoute342TrafficFactor(store, d); got = true;
    } else if (typeof popFlowCombinedTrafficFactor === 'function') {
      f = +popFlowCombinedTrafficFactor(store, d);
    } else if (typeof popSocialCombinedTrafficFactor === 'function') {
      f = +popSocialCombinedTrafficFactor(store, d);
    } else if (typeof popEnvCombinedFactor === 'function') {
      f = +popEnvCombinedFactor(store, d);
    } else if (typeof popTrafficFactor === 'function') {
      f = +popTrafficFactor(store, d);
    }
    if (f != null && isFinite(f) && f > 0) base = f;
  } catch (e) {}
  if (!got) {
    try {
      if (typeof popNearTrafficClaim === 'function') {
        var n = +popNearTrafficClaim(store, d);
        if (isFinite(n) && n > 0) base += Math.min(0.008, n);
      }
    } catch (e) {}
  }
  return _pl344ClampFactor(base);
}
/* 因果单一出口（来客）：既有出口（街坊/结伴/人流/试吃/路口
 * 招呼那几截）+ 社区便民日这一截，共用 0.94–1.06 总封顶、
 * 只补差额。没办便民日时原样等于既有出口，与接线前逐位一
 * 致；都没动过恒 1。 */
function popLife344TrafficFactor(storeOrId, day) {
  var store = _pl344ResolveStore(storeOrId);
  if (!store || !_pl344Open(store)) return 1;
  var d = (day == null) ? _pl344Day() : Math.round(_pl344Num(day, 0, 100000, _pl344Day()));
  var base = _pl344BaseFactor(store, d);
  var bonus = popLife344Bonus(store, d);
  if (!(bonus > 0)) return base;
  return _pl344ClampFactor(base + bonus);
}

/* ---------- 老板亲手：社区便民日 ---------- */
/* 报价（只读）：办一轮社区便民日花多少钱、管到哪天、管期内
 * 平均约多招多少客（按未来 7 天的日子逐日演算平均，周末与
 * 发薪日前后都算进去），以及眼下能不能办、不能办是为什么。 */
function popLife344Quote(storeId) {
  var store = _pl344ResolveStore(storeId);
  if (!store) return { ok: false, reason: 'none', msg: '没找着这家店，先看门店名单再定。' };
  var P = POPLIFE344_PARAMS;
  var today = _pl344Day();
  var seats = _pl344Seats(store);
  var cost = Math.round((P.costBase + seats * P.costPerSeat) / 10) * 10;
  var life = _pl344Open(store) ? popLife344Of(store, today) : null;
  var gainPct = 0;
  if (life) {
    var sum = 0;
    for (var i = 0; i < P.actDays; i++) sum += _pl344ClaimFor(life.fit, today + i);
    gainPct = Math.round(sum / P.actDays * 1000) / 10;
  }
  var st = _pl344Peek();
  var prog = st ? st.programs[String(store.id)] : null;
  var active = !!(prog && today >= prog.startDay && today <= prog.untilDay);
  var cooling = !!(prog && !active && today > prog.untilDay
    && today <= prog.untilDay + P.cooldownDays);
  var runningCount = _pl344RunningCount(today);
  var untilDay = today + P.actDays - 1;
  var can = true, reason = '';
  if (!_pl344Open(store)) {
    can = false;
    reason = String(store.name || '这家店') + '眼下没在营业，是家闲店，社区便民日等开起来再办。';
  } else if (typeof store.staff === 'number' && isFinite(store.staff) && store.staff <= 0) {
    can = false;
    reason = String(store.name || '这家店') + '店里眼下没人手可摆便民摊，先把人招齐再办。';
  } else if (!life.revenueKnown) {
    can = false;
    reason = String(store.name || '这家店') + '的营收账暂缺，先等营收记进来再看要不要办社区便民日，不凭空花钱。';
  } else if (life.idle) {
    can = false;
    reason = String(store.name || '这家店') + '眼下生意淡、日营收约 ' + _pl344Money(life.revenue) +
      '，是家闲店，先把客人招回来，社区便民日这笔钱等生意热起来再花。';
  } else if (active) {
    can = false;
    reason = String(store.name || '这家店') + '正办着社区便民日（管到' + _pl344Date(prog.untilDay) +
      '），别重复花钱；到期后歇 ' + P.cooldownDays + ' 天再办下一轮。';
  } else if (cooling) {
    can = false;
    reason = String(store.name || '这家店') + '上一轮社区便民日刚到期，歇一歇，' +
      _pl344Date(prog.untilDay + P.cooldownDays + 1) + '起再办，免得天天摆摊街坊看腻。';
  } else if (runningCount >= P.maxRunning) {
    can = false;
    reason = '眼下已有 ' + runningCount + ' 家店在办社区便民日，人手备料都排满了，' +
      String(store.name || '这家店') + '等一轮到期再办。';
  }
  return {
    ok: true, can: can, reason: reason, today: today,
    storeId: store.id, storeName: String(store.name || '未命名门店'),
    fit: life ? life.fit : 0,
    cost: cost, days: P.actDays,
    startDay: today, untilDay: untilDay, untilTxt: _pl344Date(untilDay),
    trafficGainPct: gainPct,
    running: active, cooling: cooling, runningCount: runningCount,
    rough: life ? life.rough : true,
  };
}
var _pl344Busy = false;
function popLife344Arrange(storeId, opts) {
  /* 扣钱/核对回调里重入安排：内层一律拒，免得同日并发绕过
   * 同时三家与冷却、重复扣钱。 */
  if (_pl344Busy) {
    return { ok: false, reason: 'busy', msg: '上一件社区便民日的事还在办，先等它办完再安排，钱一分没动。' };
  }
  _pl344Busy = true;
  try { return _pl344ArrangeInner(storeId, opts); }
  finally { _pl344Busy = false; }
}
function _pl344ArrangeInner(storeId, opts) {
  opts = _pl344Opts(opts);
  var q = popLife344Quote(storeId);
  if (!q.ok) return q;
  var what = '给' + q.storeName + '办社区便民日';
  if (!q.can) return { ok: false, reason: 'blocked', cost: q.cost, msg: q.reason };
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) {
    return { ok: false, reason: 'state', cost: q.cost, msg: what + '眼下办不了，钱一分没动。' };
  }
  var cash = _pl344Cash();
  if (cash != null && cash < q.cost) {
    return { ok: false, reason: 'cash', cost: q.cost, cash: cash,
      msg: '账上现金只有 ' + _pl344Money(cash) + '，' + what + '要 ' + _pl344Money(q.cost) + '，先把现金腾出来再办，一分没动。' };
  }
  var blocked = _pl344Gate(q.cost, opts, what);
  if (blocked) return blocked;
  var why = '社区便民日：' + q.storeName + '在店门口摆便民摊，备平价套餐、免费热茶与座椅招呼周边街坊';
  if (!_pl344Spend(q.cost, why, q.storeId)) {
    _pl344GateRollback(opts);
    return { ok: false, reason: 'cash', cost: q.cost, msg: what + '没办成，钱一分没动，稍后再办。' };
  }
  _pl344GateCommit(opts);
  var st = _pl344Ensure();
  st.seq++; /* 同日办成：指纹随序号变，当天来客立刻算上这一截 */
  st.programs[String(q.storeId)] = {
    startDay: q.today, untilDay: q.untilDay,
    cost: q.cost, fit: q.fit, expiredNotified: 0,
  };
  st.stats.launches++;
  st.stats.costTotal += q.cost;
  var text = what + '办上了：店门口摆起便民摊，平价套餐、免费热茶与座椅招呼周边街坊，花了 ' +
    _pl344Money(q.cost) + '，管到' + q.untilTxt + '。周边街坊平日本来就在来客里，这件事只多招一小截——' +
    '管期内来客平均约多 ' + q.trafficGainPct + '%（与街坊、结伴、人流、试吃、路口招呼合起来至多多 6%）。';
  _pl344Log(st, q.today, text);
  _pl344Msg = '✔ ' + text;
  return { ok: true, storeId: q.storeId, cost: q.cost, fit: q.fit,
    untilDay: q.untilDay, untilTxt: q.untilTxt,
    trafficGainPct: q.trafficGainPct, msg: _pl344Msg };
}
/* 日界/懒结算：到期提醒一次，重复调不重复记；没办过直接
 * 返回不落键。 */
function popLife344Tick(day) {
  var out = { programsExpired: 0 };
  var st = _pl344Peek();
  if (!st) return out;
  /* 目标日钳到今天：传未来日子等同今天，不提前到期。 */
  var today = (day == null) ? _pl344Day()
    : Math.min(_pl344Day(), Math.round(_pl344Num(day, 0, 100000, _pl344Day())));
  Object.keys(st.programs).forEach(function (k) {
    var prog = st.programs[k];
    if (today > prog.untilDay && !prog.expiredNotified) {
      prog.expiredNotified = 1;
      out.programsExpired++;
      var store = _pl344StoreById(k);
      _pl344Log(st, prog.untilDay + 1, (store ? String(store.name || '门店') : '门店') +
        '的社区便民日到期了，门口的便民摊收起来，多招的那一小截街坊回落了；歇 ' +
        POPLIFE344_PARAMS.cooldownDays + ' 天，想接着吃这口再办一轮。');
    }
  });
  return out;
}
/* 一屏读数（只读）：营业门店名单与眼下选的那家的生活圈、报价。
 * 不落键。 */
function popLife344View(selectedId) {
  var today = _pl344Day();
  var st = _pl344Peek();
  var open = _pl344Stores().filter(_pl344Open);
  var sel = null;
  open.forEach(function (s) {
    if (selectedId != null && String(s.id) === String(selectedId)) sel = s;
  });
  if (!sel && _pl344Sel != null) {
    open.forEach(function (s) {
      if (String(s.id) === String(_pl344Sel)) sel = s;
    });
  }
  if (!sel) sel = open[0] || null;
  var stores = open.map(function (s) {
    var prog = _pl344ActiveProg(s.id, today);
    return {
      storeId: s.id, storeName: String(s.name || '未命名门店'),
      city: String(s.city || ''), zone: String(s.zone || ''),
      kind: String(s.kind || ''),
      selected: !!sel && String(s.id) === String(sel.id),
      running: !!prog,
      untilTxt: prog ? _pl344Date(prog.untilDay) : '',
      bonus: popLife344Bonus(s, today),
    };
  });
  var life = sel ? popLife344Of(sel, today) : null;
  if (life) life.quote = popLife344Quote(sel.id);
  var stats = st ? st.stats : { launches: 0, costTotal: 0 };
  return {
    today: today, dateTxt: _pl344Date(today), engaged: !!st,
    stores: stores, selectedId: sel ? sel.id : null, life: life,
    runningCount: stores.filter(function (x) { return x.running; }).length,
    stats: stats,
    log: st ? st.log.slice(0, 6) : [],
  };
}
function popLife344Kpis() {
  var v = popLife344View();
  return [
    ['正办社区便民日的店', v.runningCount ? v.runningCount + ' 家' : '还没有'],
    ['眼下这家最旺的一截', v.life ? v.life.topSegmentName : '没有营业门店'],
    ['街坊手头松紧', v.life ? v.life.payday.name : '暂无'],
    ['社区便民日已花', v.stats.costTotal ? _pl344Money(v.stats.costTotal) : '还没花过'],
  ];
}
function popLife344Effect() {
  var v = popLife344View();
  var byStore = {};
  v.stores.forEach(function (x) {
    if (x.running) byStore[String(x.storeId)] = { untilTxt: x.untilTxt, bonus: x.bonus };
  });
  return { engaged: v.engaged, running: v.runningCount, byStore: byStore, stats: v.stats };
}

/* ---------- 运营/总部卡：选店看生活圈 + 亲手办便民日 ---------- */
function popLife344CardHTML(selectedId) {
  popLife344Tick();
  var v = popLife344View(selectedId);
  var msg = _pl344Msg;
  _pl344Msg = '';
  var kpi = function (label, val, sub) {
    return '<div style="flex:1;min-width:120px"><div style="font-size:11.5px;color:var(--mut);font-weight:700">' + label + '</div>' +
      '<div style="font-size:17px;font-weight:800">' + val + '</div>' +
      '<div style="font-size:11px;color:var(--mut);font-weight:700">' + sub + '</div></div>';
  };
  var btnStyle = 'min-height:44px;padding:10px 14px;margin:4px 6px 4px 0;border-radius:10px;border:1px solid var(--line,#888);cursor:pointer;';
  var selBtns = v.stores.map(function (x) {
    var hot = x.selected ? 'border:2px solid var(--acc,#F5C86B);font-weight:800;' : '';
    return '<button type="button" class="actBtn" data-poplife344-store="' + _pl344Esc(String(x.storeId)) +
      '" aria-pressed="' + (x.selected ? 'true' : 'false') + '" style="' + btnStyle + hot + '">' +
      _pl344Esc(x.storeName) + (x.running ? ' · ●正办社区便民日' : '') + '</button>';
  }).join('');
  var body = '';
  if (v.life) {
    var r = v.life;
    var head = '<div style="margin-top:6px"><b>' + _pl344Esc(r.storeName) + '周边街坊的一周</b> ' +
      '<span class="pill">今天' + _pl344Esc(r.dayName) + ' · ' + _pl344Esc(r.dateTxt) + '</span> ' +
      '<span class="pill">' + r.payday.mark + ' ' + _pl344Esc(r.payday.name) + '</span><br>' +
      '<small style="color:var(--mut)">' + _pl344Esc(r.city) +
      (r.zone ? ' · ' + _pl344Esc(r.zone) : ' · 商圈暂缺') +
      (r.kind ? ' · 本店业态' + _pl344Esc(r.kind) : '') +
      ' · 上班族约占 ' + r.mix.officePct + '%、家庭住户约占 ' + r.mix.familyPct +
      '%、年轻人约占 ' + r.mix.youthPct + '%、步行来的约占 ' + r.mix.walkPct + '%' +
      ' · ' + _pl344Esc(r.mix.incomeName) + '，' + _pl344Esc(r.mix.priceName) +
      (r.mix.avgSpend != null ? '，一顿饭人均约 ' + _pl344Money(r.mix.avgSpend) : '') +
      ' · ' + _pl344Esc(r.sourceText) +
      (r.revenueKnown ? '' : ' · 营收账暂缺') + '</small></div>';
    var cards = r.segments.map(function (s) {
      return '<div style="flex:1;min-width:230px;max-width:360px;padding:8px 10px;border:1px solid var(--line,rgba(128,128,128,.3));border-radius:10px' +
        (s.id === r.topSegment ? ';border:2px solid var(--acc,#F5C86B)' : '') + '">' +
        '<b>' + _pl344Esc(s.name) + '</b> ' +
        '<span class="pill' + (s.strengthName === '旺' ? ' gold' : '') + '">' +
        s.strengthMark + ' ' + _pl344Esc(s.strengthName) + ' · ' + s.strength + '</span>' +
        (s.id === r.topSegment ? ' <span class="pill gold">★眼下最旺的一截</span>' : '') +
        '<div style="height:8px;border:1px solid var(--line,#888);border-radius:4px;overflow:hidden;margin:6px 0" aria-hidden="true">' +
        '<span style="display:block;height:100%;width:' + s.strength + '%;background:var(--acc,#F5C86B)"></span></div>' +
        '<div style="font-size:11.5px;color:var(--mut);font-weight:700;line-height:1.7">' +
        _pl344Esc(s.when) + '<br>' + _pl344Esc(s.note) + '</div></div>';
    }).join('');
    var week = '<div style="margin-top:8px"><b>这一周逐日看</b>' +
      r.week.map(function (w) {
        return '<div style="font-size:11.5px;color:var(--mut);font-weight:700;line-height:1.7">' +
          (w.isToday ? '★今天 · ' : '') + _pl344Esc(w.weekdayName) + ' ' + _pl344Esc(w.dateTxt) +
          '（' + _pl344Esc(w.dayName) + '）：通勤午餐 ' + w.commuteStrength +
          ' · 家庭逛街 ' + w.familyStrength + ' · 夜宵 ' + w.nightStrength +
          ' · ' + w.paydayMark + ' ' + _pl344Esc(w.paydayName) +
          ' · 最旺的是' + _pl344Esc(w.headline) + '</div>';
      }).join('') + '</div>';
    var status = r.running
      ? '<div style="font-size:11.5px;font-weight:700;margin-top:6px">● 正办着社区便民日，管到' +
        _pl344Esc(r.prog.untilTxt) + '；今天来客约多 ' +
        (Math.round(popLife344Bonus(r.storeId) * 1000) / 10) + '%。</div>'
      : '<div style="font-size:11.5px;color:var(--mut);font-weight:700;margin-top:6px">○ 还没办社区便民日，街坊照平日的节奏来，来客一分不变；眼下最旺的一截是' +
        _pl344Esc(r.topSegmentName) + '。</div>';
    var label = '办社区便民日 · 花 ' + _pl344Money(r.quote.cost) +
      ' · 管 7 天 · 来客约多 ' + r.quote.trafficGainPct + '%';
    var btn = r.quote.can
      ? '<button type="button" class="actBtn" data-poplife344-do="' + _pl344Esc(String(r.storeId)) +
        '" aria-pressed="false" style="' + btnStyle + 'border:2px solid var(--acc,#F5C86B);font-weight:800;">★ ' +
        _pl344Esc(label) + '</button>'
      : '<button type="button" class="actBtn" disabled aria-pressed="false" style="' + btnStyle + '">✕ ' +
        _pl344Esc(label) + '</button>';
    var whyNot = r.quote.can ? ''
      : '<div style="font-size:11.5px;color:var(--mut);font-weight:700;line-height:1.7">' + _pl344Esc(r.quote.reason) + '</div>';
    body = head +
      '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:8px">' + cards + '</div>' +
      week + status + '<div style="margin-top:6px">' + btn + '</div>' + whyNot;
  }
  return '<div class="miniCard glass" id="popLife344Card" style="margin-bottom:12px"><h4>街坊生活圈</h4>' +
    '<div style="display:flex;gap:12px;flex-wrap:wrap;margin:6px 0">' +
    kpi('正办社区便民日的店', v.runningCount ? v.runningCount + ' 家' : '还没有', '一轮管 7 天，到期歇 7 天；同时至多 3 家') +
    kpi('眼下这家最旺的一截', v.life ? _pl344Esc(v.life.topSegmentName) : '暂无', '街坊这一周就数这截最热闹') +
    kpi('街坊手头松紧', v.life ? v.life.payday.mark + ' ' + _pl344Esc(v.life.payday.name) : '暂无', '发薪日前后下馆子的舍得程度不一样') +
    kpi('社区便民日已花', v.stats.costTotal ? _pl344Money(v.stats.costTotal) : '还没花过', '只多招一小截，不重复算平日的街坊') +
    '</div>' +
    '<div class="cpNote" style="margin:6px 0">选一家店，看看周边街坊一周怎么过：工作日通勤午餐、周末家庭逛街、发薪日前后手头松紧、夜宵时段哪截旺哪截淡。在店门口摆便民摊备平价套餐，只多招一小截，没办一分不变。</div>' +
    '<div class="toolRow"><span class="cnt popLife344Msg" role="status" aria-live="polite">' + _pl344Esc(msg) + '</span></div>' +
    (v.stores.length
      ? '<div style="margin-top:4px">' + selBtns + '</div>' + body
      : '<div style="font-size:12px;color:var(--mut);font-weight:700">眼下没有营业中的门店，街坊生活圈的事等门店开起来再办。</div>') +
    (v.log.length ? '<div style="font-size:11.5px;color:var(--mut);font-weight:700;margin-top:8px;line-height:1.7">' +
      v.log.slice(0, 3).map(function (x) { return _pl344Esc(_pl344Date(x.day) + ' · ' + x.text); }).join('<br>') + '</div>' : '') +
    '</div>';
}
function popLife344Refresh() {
  try {
    var box = (typeof document !== 'undefined') ? document.getElementById('popLife344Box') : null;
    if (box) {
      box.innerHTML = popLife344CardHTML();
      popLife344Bind(box, popLife344Refresh);
    }
  } catch (e) {}
}
function popLife344Act(storeId) {
  var r = popLife344Arrange(storeId, {});
  if (r && r.needFounderConfirm) {
    var yes = false;
    try { yes = typeof confirm === 'function' && !!confirm(r.msg + '\n确认要办吗？'); } catch (e) {}
    if (yes) r = popLife344Arrange(storeId, { founderConfirmed: true });
  }
  if (!r.ok) _pl344Msg = r.msg;
  popLife344Refresh();
  return r;
}
function _pl344Confirm(text) {
  try { return typeof confirm === 'function' ? !!confirm(text) : false; } catch (e) { return false; }
}
function popLife344Bind(root, rerender) {
  if (!root || !root.querySelectorAll) return;
  var done = function (m) {
    _pl344Msg = m || '';
    if (typeof rerender === 'function') rerender();
  };
  root.querySelectorAll('[data-poplife344-store]').forEach(function (b) {
    b.addEventListener('click', function () {
      _pl344Sel = b.getAttribute('data-poplife344-store');
      done('');
    });
  });
  root.querySelectorAll('[data-poplife344-do]').forEach(function (b) {
    b.addEventListener('click', function () {
      var id = b.getAttribute('data-poplife344-do');
      var q = popLife344Quote(id);
      if (!q.ok || !q.can) { done(q.msg || q.reason); return; }
      if (!_pl344Confirm('给' + q.storeName + '办社区便民日：在店门口摆便民摊，备平价套餐、免费热茶与座椅，花 ' +
        _pl344Money(q.cost) + '，管到' + q.untilTxt +
        '，管期内来客平均约多 ' + q.trafficGainPct + '%。确认吗？')) return;
      var r = popLife344Arrange(id, {});
      if (r && r.needFounderConfirm && _pl344Confirm(r.msg + '\n确认要办吗？')) {
        r = popLife344Arrange(id, { founderConfirmed: true });
      }
      done(r && r.msg);
    });
  });
}
/* 运营/总部挂载：把街坊生活圈卡摆到眼前，按钮点完重画。 */
function popLife344Mount(el, d) {
  if (!el || (d && d.id !== 'ops' && d.id !== 'hq') ||
      typeof document === 'undefined' || !document.createElement) return false;
  var card = document.createElement('div');
  card.innerHTML = '<div id="popLife344Box"></div>';
  if (el.insertBefore) el.insertBefore(card, el.firstChild || null);
  else if (el.appendChild) el.appendChild(card);
  var box = card.querySelector ? card.querySelector('#popLife344Box') : null;
  if (!box) return false;
  var draw = function () {
    box.innerHTML = popLife344CardHTML();
    popLife344Bind(box, draw);
  };
  draw();
  return true;
}
