/* ================= 运营管理中心 · 高峰跨店支援队（sandbox/peak-ops.js）v3.23 =================
 * 周末和节假日一家店门口排起长队、翻台跟不上，隔壁街那家店却
 * 闲着——真实连锁餐饮这时就跨店调人。本文件把这件事做成老板
 * 亲手的一笔账，不做点按小游戏：
 *   ① 老板亲手组队：从闲店抽调人手两档（小队 3 人 / 中队 5 人），
 *      指定支援哪家高峰门店、支援几天（1–5 天），明天出发。
 *      支援补贴与交通费按人头按天真扣现金（同城交通便宜、跨城
 *      贵且人更累），先过大额聚合门；抽调店本身在高峰、排班已
 *      精简、人手留底不够或店员太累时抽不出人，明说原因；
 *   ② 受援店的好处只经 peakOpsTrafficFactor 一处进既有来客账：
 *      人手补上，排队少等、翻台跟得上，来客小队约多百分之三、
 *      中队约多百分之五封顶。与排班档共用同一道封顶防双计：
 *      充足排班已经多排了兼职，支援只补到两者合计多百分之六
 *      为止，同一批人手不在两处重复算；精简排班的店支援先把
 *      人手紧的窟窿补上。没接上之前只经 peakOpsEffect 读数；
 *   ③ 代价明说：抽调店支援那几天人少了，来客约少百分之一点五
 *      （小队）到百分之二点五（中队）；支援的人天天高强度，
 *      疲劳按天累积，回店后要休整一到三天，休整完之前这家店
 *      不能再抽人，疲劳也真落到回店店员身上；
 *   ④ 高峰判定读真实样子：周末、门口排队人数、日营收、等位
 *      流失、排班松紧一起看。真高峰支援全额兑现；只是有点忙
 *      兑现约七成；淡季派人过去大半闲着，只兑现约三成半，
 *      界面与派队回执都明说，钱照样全花，值不值老板自己定。
 * 状态挂 GAME.state.cross.peakops（随全量克隆进存档，格式仍
 * 为 1），懒种子：只看不落键、开局零变化（没派过队来客系数
 * 恒 1、不扣一分钱）；旧档没有这一格照常打开。同一家店同一
 * 时间只能有一支支援队进出，全公司同时至多三支，防叠支援
 * 刷来客；拒绝时不落键、一分不动。
 * 文案只写游戏世界里的事（哪家店抽人、去哪家、哪天回来）。
 * 集成（集成组）：本文件排在 storeops/storeops.js 之后拼入
 * （只读排班定档与排队记录，不调它的函数，未拼入也不报错）；
 * 运营管理中心页挂 peakOpsMount(el, d) 一行；日界调
 * peakOpsTick(day) 一行（不调也不丢账，打开运营页或再派队
 * 会懒结算出发与回店）；读档后调 peakOpsRestore(存档里的
 * cross.peakops，旧档传 undefined)。来客影响接在
 * storeops/storeops.js 的 storeOpsTrafficFactor 里：排班系数
 * _soRosterTrafficFactor 那一行旁加
 * f *= peakOpsTrafficFactor(store, d) 一行——排班算老板定的
 * 松紧、这里算真有人跨店支援或被抽走，两者共用百分之六封顶
 * 已在本处算好，集成处不要再叠一层封顶。账目出口：补贴与
 * 交通费只走 GAME.mut.money.spend 一处（labor 科目），好处
 * 只走上面那一处来客系数，不另发钱、不另算营收。 */
var PEAK_OPS_PARAMS = {
  subsidyPerHeadDay: 120,   /* 支援补贴：每人每天 120 元，出发前整笔发 */
  transportSameCity: 30,    /* 交通费：同城每人每天 30 元 */
  transportCrossCity: 90,   /* 跨城每人每天 90 元，人也更累 */
  minDays: 1, maxDays: 5,   /* 一支队支援 1–5 天，太久原店撑不住 */
  maxTeams: 3,              /* 全公司同时至多三支队在外 */
  donorKeepStaff: 6,        /* 抽调店至少留 6 人看店 */
  donorFatigueLine: 75,     /* 店员平均疲劳到这条线就抽不出人 */
  donorPeakLine: 0.6,       /* 抽调店自己也在高峰就不抽人 */
  sharedGainCap: 0.06,      /* 与充足排班合计来客增益封顶多 6%，防双计 */
  fatigueCap: 60,
  teamCap: 60, logCap: 40,
};
var PEAK_OPS_TIERS = [
  { id: 'small', name: '小队', heads: 3, gain: 0.03, donorPenalty: 0.015, fatiguePerDay: 9,
    desc: '抽 3 个人过去，排队少等一些、翻台跟得上；原店人手紧一截。' },
  { id: 'medium', name: '中队', heads: 5, gain: 0.05, donorPenalty: 0.025, fatiguePerDay: 11,
    desc: '抽 5 个人过去，高峰招呼和出餐都跟得上；原店明显紧，回来要多休整。' },
];
var pkMsg = '';
function _pkNum(v, lo, hi, dft) {
  var n = +v;
  if (!isFinite(n)) return dft;
  return Math.max(lo, Math.min(hi, n));
}
function _pkBadId(id) {
  return id == null || id === '' || id === '__proto__' || id === 'constructor' || id === 'prototype';
}
function _pkDay() {
  try { return Math.floor(GAME.state.time.day); } catch (e) {}
  try { return (typeof gDay !== 'undefined' && isFinite(+gDay)) ? Math.floor(+gDay) : 214; } catch (e) { return 214; }
}
function _pkDate(day) {
  try { if (typeof fmtDate === 'function') return fmtDate(day); } catch (e) {}
  return '';
}
function _pkMoney(n) {
  return '¥' + Math.round(n || 0).toLocaleString('zh-CN');
}
function _pkEsc(s) {
  return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
function _pkCash() {
  try { return (typeof GAME !== 'undefined' && GAME.state && GAME.state.money) ? (+GAME.state.money.cash || 0) : null; } catch (e) { return null; }
}
function _pkStores() {
  try {
    var list = (typeof GAME !== 'undefined' && GAME.state && GAME.state.stores) ? GAME.state.stores.list : null;
    return Array.isArray(list) ? list.filter(function (s) { return s && !_pkBadId(s.id); }) : [];
  } catch (e) { return []; }
}
function _pkStoreById(id) {
  var found = null;
  _pkStores().forEach(function (s) { if (String(s.id) === String(id)) found = s; });
  return found;
}
function _pkOpen(store) {
  return !!store && (!store.status || store.status === '营业中');
}
function _pkCrew(storeId) {
  try {
    var emp3 = (typeof GAME !== 'undefined' && GAME.state && GAME.state.sim2) ? GAME.state.sim2.emp3 : null;
    var crew = (emp3 && emp3.staff && Array.isArray(emp3.staff[storeId])) ? emp3.staff[storeId] : null;
    return crew ? crew.filter(function (e) { return e && typeof e === 'object'; }) : [];
  } catch (e) { return []; }
}
function _pkStaff(store) {
  if (store && typeof store.staff === 'number' && isFinite(store.staff) && store.staff > 0) {
    return Math.min(200, Math.floor(store.staff));
  }
  var crew = _pkCrew(store ? store.id : '').length;
  return crew > 0 ? Math.min(200, crew) : 12;
}
function _pkSeats(store) {
  return (store && typeof store.seats === 'number' && isFinite(store.seats) && store.seats > 0)
    ? Math.min(1000, store.seats) : 60;
}
function _pkTier(id) {
  var found = null;
  PEAK_OPS_TIERS.forEach(function (t) { if (t.id === id) found = t; });
  return found;
}
function _pkRosterMode(storeId, day) {
  try {
    var so = (typeof GAME !== 'undefined' && GAME.state) ? GAME.state.storeops : null;
    var rec = (so && so.roster && so.roster.byStore) ? so.roster.byStore[String(storeId)] : null;
    if (!rec || ['lean', 'standard', 'full'].indexOf(rec.mode) < 0) return 'standard';
    if (typeof rec.sinceDay === 'number' && day <= rec.sinceDay) return 'standard';
    return rec.mode;
  } catch (e) { return 'standard'; }
}
/* 排班档自己带来的来客增益（与 storeops 同口径，只读复述，
 * 用来算共用封顶还剩多少；精简档是负的，支援先补窟窿）。 */
function _pkRosterGain(storeId, day) {
  var mode = _pkRosterMode(storeId, day);
  var weekend = ((day - 1) % 7 + 7) % 7 >= 5;
  if (mode === 'full') return weekend ? 0.05 : 0.03;
  if (mode === 'lean') return weekend ? -0.05 : -0.03;
  return 0;
}
function _pkAvgFatigue(storeId) {
  var crew = _pkCrew(storeId).filter(function (e) { return typeof e.fatigue === 'number' && isFinite(e.fatigue); });
  if (!crew.length) return null;
  return crew.reduce(function (n, e) { return n + Math.max(0, Math.min(100, e.fatigue)); }, 0) / crew.length;
}
/* 门口排队人数：先看排队记录里这两天最挤的时候，再看店面
 * 眼下排着的人，都没有就是没排队。 */
function _pkQueueOf(store, day) {
  var q = 0;
  try {
    var cust = (typeof GAME !== 'undefined' && GAME.state) ? GAME.state.customers : null;
    var j = (cust && cust.journey && cust.journey.stores) ? cust.journey.stores[String(store.id)] : null;
    if (j && typeof j.peakQueue === 'number' && isFinite(j.peakQueue) &&
        typeof j.peakDay === 'number' && j.peakDay >= day - 1 && j.peakDay <= day) {
      q = Math.max(q, j.peakQueue);
    }
  } catch (e) {}
  try {
    if (typeof SIM !== 'undefined' && SIM && typeof SIM.flowState === 'function') {
      var f = SIM.flowState(store);
      if (f && typeof f.queue === 'number' && isFinite(f.queue)) q = Math.max(q, f.queue);
    }
  } catch (e) {}
  if (typeof store.queue === 'number' && isFinite(store.queue)) q = Math.max(q, store.queue);
  if (typeof store.queueLen === 'number' && isFinite(store.queueLen)) q = Math.max(q, store.queueLen);
  return Math.max(0, Math.min(1000, q));
}
/* 等位流失：这两天到店客人里等不及走掉的占比，没有记录就没有。 */
function _pkLostRate(store, day) {
  try {
    var cust = (typeof GAME !== 'undefined' && GAME.state && GAME.state.sim2) ? GAME.state.sim2.cust : null;
    var stats = cust && cust.dayStats;
    if (!stats) return null;
    var ds = (stats[day] && stats[day][store.id]) || (stats[day - 1] && stats[day - 1][store.id]) || null;
    if (!ds || !(ds.arrived > 0)) return null;
    return Math.max(0, Math.min(1, (ds.lost || 0) / ds.arrived));
  } catch (e) { return null; }
}
/* 一家店某天忙不忙（只读现算）：周末、排队、日营收、等位流失、
 * 排班松紧一起看。真高峰支援全额兑现，淡季只兑现约三成半。 */
function peakOpsPeakOf(storeOrId, day) {
  var store = (storeOrId && typeof storeOrId === 'object') ? storeOrId : _pkStoreById(storeOrId);
  if (!store) return null;
  var d = (day == null) ? _pkDay() : Math.round(_pkNum(day, 0, 100000, _pkDay()));
  var dow = ((d - 1) % 7 + 7) % 7; /* 0 周一 … 5 周六 6 周日 */
  var weekend = dow >= 5;
  var seats = _pkSeats(store);
  var queue = _pkQueueOf(store, d);
  var revenue = Math.max(0, _pkNum(store.revenue, 0, 10000000, 0));
  var revPerSeat = revenue / seats;
  var lostRate = _pkLostRate(store, d);
  var roster = _pkRosterMode(store.id, d);
  var score = 0, reasons = [];
  if (weekend) { score += 0.35; reasons.push(dow === 5 ? '周六，逛街吃饭的人多' : '周日，逛街吃饭的人多'); }
  else if (dow === 4) { score += 0.15; reasons.push('周五晚上人渐渐多起来'); }
  var queueRatio = queue / seats;
  if (queueRatio >= 0.5) { score += 0.35; reasons.push('门口排到 ' + Math.round(queue) + ' 人'); }
  else if (queueRatio >= 0.25) { score += 0.25; reasons.push('门口排着 ' + Math.round(queue) + ' 人'); }
  else if (queueRatio >= 0.1) { score += 0.12; reasons.push('门口有人等位'); }
  if (revPerSeat >= 120) { score += 0.3; reasons.push('日营收 ' + _pkMoney(revenue) + '，桌子转得飞快'); }
  else if (revPerSeat >= 90) { score += 0.2; reasons.push('日营收 ' + _pkMoney(revenue) + '，生意挺旺'); }
  else if (revPerSeat >= 65) { score += 0.1; reasons.push('日营收 ' + _pkMoney(revenue) + '，生意平稳'); }
  else if (revenue > 0 && revPerSeat < 45) { score -= 0.1; reasons.push('日营收只有 ' + _pkMoney(revenue) + '，店里偏淡'); }
  if (lostRate != null && lostRate >= 0.12) { score += 0.2; reasons.push('等位流失多，不少客人等不及走了'); }
  else if (lostRate != null && lostRate >= 0.06) { score += 0.1; reasons.push('有些客人等不及走了'); }
  if (roster === 'lean') { score += 0.1; reasons.push('精简排班，高峰人手更紧'); }
  else if (roster === 'full') { score -= 0.1; reasons.push('充足排班，人手已经加过了'); }
  score = Math.max(0, Math.min(1, Math.round(score * 100) / 100));
  var level = score >= 0.6 ? 'peak' : score >= 0.35 ? 'busy' : 'off';
  return {
    storeId: store.id, storeName: String(store.name || '未命名门店'),
    city: String(store.city || ''), day: d, weekend: weekend,
    score: score, level: level,
    levelName: level === 'peak' ? '高峰' : level === 'busy' ? '有点忙' : '偏淡',
    mul: level === 'peak' ? 1 : level === 'busy' ? 0.7 : 0.35,
    queue: Math.round(queue), revenue: Math.round(revenue),
    revPerSeat: Math.round(revPerSeat),
    lostRate: lostRate == null ? null : Math.round(lostRate * 1000) / 1000,
    roster: roster, staff: _pkStaff(store), seats: seats,
    reasons: reasons, open: _pkOpen(store),
  };
}

function _pkHasState() {
  try { return !!(typeof GAME !== 'undefined' && GAME.state && GAME.state.cross && GAME.state.cross.peakops && typeof GAME.state.cross.peakops === 'object' && !Array.isArray(GAME.state.cross.peakops)); } catch (e) { return false; }
}
function _pkBlank(today) {
  return { v: 1, seq: 0, lastTickDay: today, teams: [], cooldowns: {},
    stats: { dispatched: 0, teamsDone: 0, spent: 0, subsidyTotal: 0, transportTotal: 0, personDays: 0 },
    log: [] };
}
function _pkStoreKeyOk(k) {
  if (_pkBadId(k)) return false;
  if (/^-?\d+$/.test(String(k))) return true;
  return _pkStores().some(function (x) { return String(x.id) === String(k); });
}
function _pkFatigueOf(team) {
  return Math.min(PEAK_OPS_PARAMS.fatigueCap, team.days * team.fatiguePerDay);
}
function _pkRestDays(team) {
  return Math.max(1, Math.min(3, Math.ceil(_pkFatigueOf(team) / 22)));
}
/* 坏档清洗：原型键、天文数、重复队、同一家店时间重叠的队
 * 收回界内。只清洗已有状态、不给旧档添新格（只看不落键）。 */
function _pkClean(st) {
  if (!st || typeof st !== 'object' || Array.isArray(st)) return null;
  var today = _pkDay();
  st.v = 1;
  st.seq = Math.round(_pkNum(st.seq, 0, 1000000, 0));
  st.lastTickDay = Math.min(today, Math.round(_pkNum(st.lastTickDay, 0, 100000, today)));
  var seen = {}, teams = [];
  (Array.isArray(st.teams) ? st.teams : []).forEach(function (t) {
    if (!t || typeof t !== 'object' || Array.isArray(t) || _pkBadId(t.id) || seen[t.id]) return;
    var tier = _pkTier(t.tier);
    if (!tier || _pkBadId(t.donorId) || _pkBadId(t.targetId)) return;
    if (String(t.donorId) === String(t.targetId)) return;
    var days = Math.round(_pkNum(t.days, PEAK_OPS_PARAMS.minDays, PEAK_OPS_PARAMS.maxDays, 1));
    var startDay = Math.round(_pkNum(t.startDay, 0, today + 7, today + 1));
    var endDay = startDay + days;
    var overlap = teams.some(function (x) {
      var sameStore = String(x.donorId) === String(t.donorId) || String(x.targetId) === String(t.targetId) ||
        String(x.donorId) === String(t.targetId) || String(x.targetId) === String(t.donorId);
      return sameStore && startDay < x.endDay && x.startDay < endDay;
    });
    if (overlap) return;
    seen[t.id] = 1;
    var subsidy = Math.round(_pkNum(t.subsidy, 0, 1000000,
      tier.heads * days * PEAK_OPS_PARAMS.subsidyPerHeadDay));
    var transport = Math.round(_pkNum(t.transport, 0, 1000000,
      tier.heads * days * PEAK_OPS_PARAMS.transportSameCity));
    var team = {
      id: String(t.id), tier: tier.id, heads: tier.heads,
      donorId: t.donorId, donorName: String(t.donorName || '门店').slice(0, 60),
      targetId: t.targetId, targetName: String(t.targetName || '门店').slice(0, 60),
      crossCity: !!t.crossCity,
      days: days, startDay: startDay, endDay: endDay,
      subsidy: subsidy, transport: transport, cost: subsidy + transport,
      fatiguePerDay: Math.round(_pkNum(t.fatiguePerDay, 1, 30,
        tier.fatiguePerDay + (t.crossCity ? 3 : 0))),
      fatigue: 0,
      departedLogged: !!t.departedLogged, returned: !!t.returned,
      fatigueApplied: !!t.fatigueApplied,
      restUntilDay: t.restUntilDay == null ? null
        : Math.round(_pkNum(t.restUntilDay, endDay, endDay + 7, endDay + 1)),
    };
    team.fatigue = team.returned ? _pkFatigueOf(team)
      : Math.min(PEAK_OPS_PARAMS.fatigueCap,
          Math.max(0, Math.min(days, today - startDay)) * team.fatiguePerDay);
    teams.push(team);
  });
  st.teams = teams.slice(0, PEAK_OPS_PARAMS.teamCap);
  var cooldowns = {};
  var rawC = (st.cooldowns && typeof st.cooldowns === 'object' && !Array.isArray(st.cooldowns)) ? st.cooldowns : {};
  Object.keys(rawC).slice(0, 200).forEach(function (k) {
    if (!_pkStoreKeyOk(k)) return;
    var v = rawC[k];
    if (!v || typeof v !== 'object' || Array.isArray(v)) return;
    cooldowns[k] = {
      untilDay: Math.round(_pkNum(v.untilDay, 0, today + 30, 0)),
      fatigue: Math.round(_pkNum(v.fatigue, 0, PEAK_OPS_PARAMS.fatigueCap, 0)),
    };
  });
  st.cooldowns = cooldowns;
  var stats = (st.stats && typeof st.stats === 'object' && !Array.isArray(st.stats)) ? st.stats : {};
  st.stats = {
    dispatched: Math.round(_pkNum(stats.dispatched, 0, 100000, 0)),
    teamsDone: Math.round(_pkNum(stats.teamsDone, 0, 100000, 0)),
    spent: Math.round(_pkNum(stats.spent, 0, 100000000, 0)),
    subsidyTotal: Math.round(_pkNum(stats.subsidyTotal, 0, 100000000, 0)),
    transportTotal: Math.round(_pkNum(stats.transportTotal, 0, 100000000, 0)),
    personDays: Math.round(_pkNum(stats.personDays, 0, 1000000, 0)),
  };
  st.log = (Array.isArray(st.log) ? st.log : []).filter(function (x) { return x && typeof x === 'object' && x.text; })
    .slice(0, PEAK_OPS_PARAMS.logCap).map(function (x) { return { day: Math.round(_pkNum(x.day, 0, 100000, 0)), text: String(x.text).slice(0, 420) }; });
  return st;
}
function _pkPeek() {
  if (!_pkHasState()) return null;
  try { return _pkClean(GAME.state.cross.peakops); } catch (e) { return null; }
}
function _pkEnsure() {
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return null;
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object' || Array.isArray(GAME.state.cross)) {
    GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  if (!_pkHasState()) GAME.state.cross.peakops = _pkBlank(_pkDay());
  return _pkClean(GAME.state.cross.peakops);
}
/* 读档后以存档为准：传存档里的 peakops，旧档传 undefined 删掉残留。 */
function peakOpsRestore(saved) {
  if (arguments.length === 0) return _pkPeek();
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return null;
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object' || Array.isArray(GAME.state.cross)) {
    GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  if (saved && typeof saved === 'object' && !Array.isArray(saved)) {
    GAME.state.cross.peakops = _pkClean(JSON.parse(JSON.stringify(saved)));
  } else {
    delete GAME.state.cross.peakops;
  }
  return _pkPeek();
}
function _pkLog(st, day, text) {
  st.log.unshift({ day: day, text: text });
  if (st.log.length > PEAK_OPS_PARAMS.logCap) st.log.length = PEAK_OPS_PARAMS.logCap;
  try { if (typeof feedAdd === 'function') feedAdd('运营管理中心', '运营', text, '门店'); } catch (e) {}
}
function _pkSpend(amount, why) {
  try {
    return !!(typeof GAME !== 'undefined' && GAME.mut && GAME.mut.money &&
      typeof GAME.mut.money.spend === 'function' &&
      GAME.mut.money.spend(amount, why, { acct: 'labor', bizRef: { type: 'peakops', id: '' }, memo: why }));
  } catch (e) { return false; }
}
/* 大额聚合门：与其它部门同一道门。被拦返回结果，没拦返回 null。 */
function _pkGate(fee, opts, what) {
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
    msg: (gate.reason || '这件大事须你亲手拍板') + '。' + what + '要花 ' + _pkMoney(fee) + '，没确认之前一分钱不动。',
  };
}
function _pkGateRollback(opts) {
  try { if (typeof governanceMajorGateRollback === 'function') governanceMajorGateRollback(opts); } catch (e) {}
}
function _pkOpts(opts) {
  return (opts && typeof opts === 'object' && !Array.isArray(opts)) ? opts : {};
}
function _pkTeamRow(t, today) {
  var tier = _pkTier(t.tier);
  var status = t.returned ? 'done' : today < t.startDay ? 'scheduled' : today < t.endDay ? 'active' : 'returning';
  return {
    id: t.id, tier: t.tier, tierName: tier.name, heads: t.heads,
    donorId: t.donorId, donorName: t.donorName,
    targetId: t.targetId, targetName: t.targetName, crossCity: t.crossCity,
    days: t.days, startDay: t.startDay, startTxt: _pkDate(t.startDay),
    endDay: t.endDay, endTxt: _pkDate(t.endDay - 1),
    backTxt: _pkDate(t.endDay),
    subsidy: t.subsidy, transport: t.transport, cost: t.cost,
    fatigue: t.fatigue, restUntilDay: t.restUntilDay,
    restUntilTxt: t.restUntilDay == null ? '' : _pkDate(t.restUntilDay),
    status: status,
    statusTxt: status === 'scheduled' ? _pkDate(t.startDay) + ' 出发'
      : status === 'active' ? '支援中，' + _pkDate(t.endDay) + ' 回店'
      : status === 'returning' ? '支援完了，等回店休整'
      : '已回店，休整到 ' + _pkDate(t.restUntilDay || t.endDay),
  };
}
/* 一屏读数（只读）：各店忙闲、在外支援队、休整中的店。不落键。 */
function peakOpsView() {
  var today = _pkDay();
  var st = _pkPeek();
  var teams = (st ? st.teams : []).map(function (t) { return _pkTeamRow(t, today); });
  teams.sort(function (a, b) { return b.startDay - a.startDay; });
  var live = teams.filter(function (t) { return t.status === 'scheduled' || t.status === 'active' || t.status === 'returning'; });
  var cooldowns = [];
  if (st) {
    Object.keys(st.cooldowns).forEach(function (k) {
      var c = st.cooldowns[k];
      if (c.untilDay <= today) return;
      var s = _pkStoreById(k);
      cooldowns.push({ storeId: s ? s.id : k, storeName: s ? String(s.name || '门店') : '门店',
        untilDay: c.untilDay, untilTxt: _pkDate(c.untilDay), fatigue: c.fatigue });
    });
  }
  var storeRows = _pkStores().map(function (s) {
    var peak = peakOpsPeakOf(s, today);
    var asTarget = null, asDonor = null;
    live.forEach(function (t) {
      if (String(t.targetId) === String(s.id)) asTarget = t;
      if (String(t.donorId) === String(s.id)) asDonor = t;
    });
    var cd = null;
    cooldowns.forEach(function (c) { if (String(c.storeId) === String(s.id)) cd = c; });
    return {
      storeId: s.id, storeName: String(s.name || '未命名门店'),
      city: String(s.city || ''), staff: _pkStaff(s), peak: peak,
      asTarget: asTarget, asDonor: asDonor, cooldown: cd,
      avgFatigue: (function () { var f = _pkAvgFatigue(s.id); return f == null ? null : Math.round(f); })(),
      factor: Math.round(peakOpsTrafficFactor(s, today) * 10000) / 10000,
    };
  });
  storeRows.sort(function (a, b) { return (b.peak ? b.peak.score : 0) - (a.peak ? a.peak.score : 0); });
  return {
    today: today, dateTxt: _pkDate(today), engaged: !!st,
    tiers: PEAK_OPS_TIERS.map(function (t) {
      return { id: t.id, name: t.name, heads: t.heads, desc: t.desc,
        gainPct: Math.round(t.gain * 100), donorPenaltyPct: Math.round(t.donorPenalty * 1000) / 10 };
    }),
    teams: teams, liveTeams: live,
    activeTeams: live.filter(function (t) { return t.status === 'active'; }),
    cooldowns: cooldowns, stores: storeRows,
    stats: st ? st.stats : { dispatched: 0, teamsDone: 0, spent: 0, subsidyTotal: 0, transportTotal: 0, personDays: 0 },
    log: st ? st.log.slice(0, 6) : [],
  };
}
function peakOpsKpis() {
  var v = peakOpsView();
  var peakStore = v.stores.length && v.stores[0].peak && v.stores[0].peak.level === 'peak'
    ? v.stores[0].storeName : '暂无高峰店';
  return [
    ['在外支援队', v.liveTeams.length ? v.liveTeams.length + ' 支' : '暂无'],
    ['眼下最忙', peakStore],
    ['休整中的店', v.cooldowns.length ? v.cooldowns.length + ' 家' : '暂无'],
    ['累计支援花费', v.stats.spent ? _pkMoney(v.stats.spent) : '还没花过'],
  ];
}
/* 因果单一出口：受援店来客增益与抽调店人手紧只从这里读。
 * 没派过队恒为 1。增益按当天忙闲兑现（淡季打折），并与充足
 * 排班共用百分之六封顶，同一批人手不重复算。 */
function peakOpsTrafficFactor(storeOrId, day) {
  var st = _pkPeek();
  if (!st) return 1;
  var store = (storeOrId && typeof storeOrId === 'object') ? storeOrId : _pkStoreById(storeOrId);
  if (!store || _pkBadId(store.id) || !_pkOpen(store)) return 1;
  var d = (day == null) ? _pkDay() : Math.round(_pkNum(day, 0, 100000, _pkDay()));
  var f = 1;
  st.teams.forEach(function (t) {
    if (d < t.startDay || d >= t.endDay) return;
    var tier = _pkTier(t.tier);
    if (String(t.targetId) === String(store.id)) {
      var peak = peakOpsPeakOf(store, d);
      var gain = tier.gain * (peak ? peak.mul : 0.35);
      var rosterGain = Math.max(0, _pkRosterGain(store.id, d));
      gain = Math.min(gain, Math.max(0, PEAK_OPS_PARAMS.sharedGainCap - rosterGain));
      f *= 1 + gain;
    } else if (String(t.donorId) === String(store.id)) {
      f *= 1 - tier.donorPenalty;
    }
  });
  return Math.round(Math.max(0.95, Math.min(1 + PEAK_OPS_PARAMS.sharedGainCap, f)) * 10000) / 10000;
}
function peakOpsEffect() {
  var v = peakOpsView();
  var byStore = {};
  v.stores.forEach(function (s) {
    if (s.factor !== 1) byStore[String(s.storeId)] = s.factor;
  });
  return {
    engaged: v.engaged, liveTeams: v.liveTeams.length,
    activeTeams: v.activeTeams.length, cooldownStores: v.cooldowns.length,
    trafficByStore: byStore,
    spent: v.stats.spent, subsidyTotal: v.stats.subsidyTotal,
    transportTotal: v.stats.transportTotal, personDays: v.stats.personDays,
  };
}
/* 派队预检（纯读，不动钱不落键）：能不能抽、要花多少、明天
 * 受援店忙不忙、好处兑现几成、原店代价多少，一次算清。 */
function peakOpsPlan(donorId, targetId, tierId, days) {
  var today = _pkDay();
  var tier = _pkTier(tierId);
  var fail = function (msg) { return { ok: false, reason: 'none', msg: msg, today: today }; };
  if (_pkBadId(donorId) || _pkBadId(targetId)) return fail('先定好从哪家店抽人、去支援哪家店。');
  if (!tier) return fail('先定组小队还是中队。');
  if (!Number.isInteger(days) || days < PEAK_OPS_PARAMS.minDays || days > PEAK_OPS_PARAMS.maxDays) {
    return fail('支援天数定 1 到 5 天，太久原店撑不住、回来的人也累垮了。');
  }
  var donor = _pkStoreById(donorId), target = _pkStoreById(targetId);
  if (!donor) return fail('没找着抽调的那家店，先看门店名单再定。');
  if (!target) return fail('没找着要支援的那家店，先看门店名单再定。');
  var donorName = String(donor.name || '门店'), targetName = String(target.name || '门店');
  if (String(donor.id) === String(target.id)) return fail('同一家店自己支援自己没意义，换一家闲店抽人。');
  if (!_pkOpen(donor)) return fail(donorName + '眼下没在营业，抽不出人。');
  if (!_pkOpen(target)) return fail(targetName + '眼下没在营业，不用派人过去。');
  var st = _pkPeek();
  var live = st ? st.teams.filter(function (t) { return t.endDay > today; }) : [];
  if (live.length >= PEAK_OPS_PARAMS.maxTeams) {
    return fail('全公司已经有 ' + PEAK_OPS_PARAMS.maxTeams + ' 支支援队在外了，再抽各店都要紧，等一支回来再派。');
  }
  var busy = null;
  live.forEach(function (t) {
    if (String(t.targetId) === String(target.id)) busy = targetName + '已经有一支支援队在帮了，不能再叠一支，人多了也招呼不过来。';
    else if (String(t.donorId) === String(donor.id)) busy = donorName + '已经抽了人出去支援，再抽原店就没人看店了。';
    else if (String(t.targetId) === String(donor.id)) busy = donorName + '眼下正被支援，说明它自己也忙，抽不出人。';
    else if (String(t.donorId) === String(target.id)) busy = targetName + '刚抽了人出去支援别的店，再派人进去两头折腾，先等它的人回来。';
  });
  if (busy) return fail(busy);
  var cd = st && st.cooldowns[String(donor.id)];
  var restUntil = cd ? cd.untilDay : 0;
  if (st) st.teams.forEach(function (t) {
    if (String(t.donorId) === String(donor.id) && t.restUntilDay && t.restUntilDay > restUntil) {
      restUntil = t.restUntilDay;
    }
  });
  if (restUntil > today) {
    return fail(donorName + '上次支援的人还没休整完，休整到 ' + _pkDate(restUntil) + ' 才能再抽人，硬抽人要累垮。');
  }
  var staff = _pkStaff(donor);
  if (staff - tier.heads < PEAK_OPS_PARAMS.donorKeepStaff) {
    return fail(donorName + '在岗 ' + staff + ' 人，抽走 ' + tier.heads + ' 人就剩 ' + (staff - tier.heads) +
      ' 人看店，至少要留 ' + PEAK_OPS_PARAMS.donorKeepStaff + ' 人，换一家店抽或组小队。');
  }
  if (_pkRosterMode(donor.id, today) === 'lean') {
    return fail(donorName + '是精简排班，高峰人手本来就紧，抽不出人；先把它的排班定回标准或换一家闲店。');
  }
  var avgFatigue = _pkAvgFatigue(donor.id);
  if (avgFatigue != null && avgFatigue >= PEAK_OPS_PARAMS.donorFatigueLine) {
    return fail(donorName + '店里人已经很累了，再抽去支援高峰要出岔子，先让他们缓一缓。');
  }
  var donorPeak = peakOpsPeakOf(donor, today);
  if (donorPeak && donorPeak.score >= PEAK_OPS_PARAMS.donorPeakLine) {
    return fail(donorName + '自己也在高峰（' + donorPeak.reasons.join('、') + '），抽不出人，换一家闲店。');
  }
  var startDay = today + 1, endDay = startDay + days;
  var donorPeakStart = peakOpsPeakOf(donor, startDay);
  if (donorPeakStart && donorPeakStart.score >= PEAK_OPS_PARAMS.donorPeakLine) {
    return fail(donorName + '明天自己也要进高峰（' + donorPeakStart.reasons.join('、') + '），人抽走了它自己顶不住，换一家闲店。');
  }
  var crossCity = String(donor.city || '') !== String(target.city || '');
  var subsidy = tier.heads * days * PEAK_OPS_PARAMS.subsidyPerHeadDay;
  var transport = tier.heads * days * (crossCity
    ? PEAK_OPS_PARAMS.transportCrossCity : PEAK_OPS_PARAMS.transportSameCity);
  var targetPeak = peakOpsPeakOf(target, startDay);
  var rosterGain = Math.max(0, _pkRosterGain(target.id, startDay));
  var gain = Math.min(tier.gain * (targetPeak ? targetPeak.mul : 0.35),
    Math.max(0, PEAK_OPS_PARAMS.sharedGainCap - rosterGain));
  var fatiguePerDay = tier.fatiguePerDay + (crossCity ? 3 : 0);
  var probe = { days: days, fatiguePerDay: fatiguePerDay };
  return {
    ok: true, today: today, startDay: startDay, endDay: endDay,
    startTxt: _pkDate(startDay), backTxt: _pkDate(endDay),
    donorId: donor.id, donorName: donorName, targetId: target.id, targetName: targetName,
    tier: tier.id, tierName: tier.name, heads: tier.heads, days: days,
    crossCity: crossCity, subsidy: subsidy, transport: transport, cost: subsidy + transport,
    donorStaff: staff, donorPeak: donorPeak, targetPeak: targetPeak,
    gainPct: Math.round(gain * 10000) / 100,
    donorPenaltyPct: Math.round(tier.donorPenalty * 1000) / 10,
    fatigue: _pkFatigueOf(probe), restDays: _pkRestDays(probe),
    restUntilTxt: _pkDate(endDay + _pkRestDays(probe)),
  };
}
/* 老板亲手派队：先预检、看现金、过大额门，全过了才落键真扣钱。
 * 补贴与交通费整笔预付，拒绝时不落键、一分不动。 */
function peakOpsDispatch(donorId, targetId, tierId, days, opts) {
  opts = _pkOpts(opts);
  peakOpsTick();
  var plan = peakOpsPlan(donorId, targetId, tierId, days);
  if (!plan.ok) return plan;
  var what = '组' + plan.tierName + '支援' + plan.targetName;
  var cash = _pkCash();
  if (cash != null && cash < plan.cost) {
    return { ok: false, reason: 'cash', cost: plan.cost, cash: cash, msg: '账上现金只有 ' + _pkMoney(cash) + '，' + what + '补贴加交通要 ' + _pkMoney(plan.cost) + '，先把现金腾出来再派，一分没动。' };
  }
  var blocked = _pkGate(plan.cost, opts, what);
  if (blocked) return blocked;
  if (!_pkSpend(plan.cost, '高峰跨店支援：' + plan.donorName + '抽' + plan.heads + '人支援' +
      plan.targetName + '（补贴 ' + _pkMoney(plan.subsidy) + '、交通 ' + _pkMoney(plan.transport) + '）')) {
    _pkGateRollback(opts);
    return { ok: false, reason: 'cash', cost: plan.cost, msg: what + '没办成，钱一分没动，稍后再办。' };
  }
  try { if (typeof governanceMajorGateCommit === 'function') governanceMajorGateCommit(opts); } catch (e) {}
  var st = _pkEnsure();
  var tier = _pkTier(plan.tier);
  var team = {
    id: 'pk-' + (++st.seq), tier: plan.tier, heads: plan.heads,
    donorId: plan.donorId, donorName: plan.donorName,
    targetId: plan.targetId, targetName: plan.targetName,
    crossCity: plan.crossCity, days: plan.days,
    startDay: plan.startDay, endDay: plan.endDay,
    subsidy: plan.subsidy, transport: plan.transport, cost: plan.cost,
    fatiguePerDay: tier.fatiguePerDay + (plan.crossCity ? 3 : 0),
    fatigue: 0, departedLogged: false, returned: false,
    fatigueApplied: false, restUntilDay: null,
  };
  st.teams.unshift(team);
  if (st.teams.length > PEAK_OPS_PARAMS.teamCap) st.teams.length = PEAK_OPS_PARAMS.teamCap;
  st.stats.dispatched++;
  st.stats.spent += plan.cost;
  st.stats.subsidyTotal += plan.subsidy;
  st.stats.transportTotal += plan.transport;
  st.stats.personDays += plan.heads * plan.days;
  var peakTxt = plan.targetPeak.level === 'peak'
    ? plan.targetName + '明天正是高峰（' + plan.targetPeak.reasons.join('、') + '），人过去正好顶上，排队少等、翻台跟得上，来客约多百分之' + plan.gainPct + '。'
    : plan.targetPeak.level === 'busy'
      ? plan.targetName + '明天有点忙（' + plan.targetPeak.reasons.join('、') + '），支援好处兑现约七成，来客约多百分之' + plan.gainPct + '。'
      : plan.targetName + '明天偏淡，派人过去大半闲着，好处只兑现约三成半，来客约多百分之' + plan.gainPct + '，钱照样全花。';
  var text = plan.donorName + '抽 ' + plan.heads + ' 人组' + plan.tierName + '，' + plan.startTxt +
    ' 出发支援' + plan.targetName + ' ' + plan.days + ' 天，' + plan.backTxt + ' 回店。补贴 ' +
    _pkMoney(plan.subsidy) + '、交通 ' + _pkMoney(plan.transport) + ' 已发' +
    (plan.crossCity ? '（跨城跑，交通贵、人也更累）' : '') + '。' + peakTxt +
    '代价也明说：' + plan.donorName + '这几天人少了，来客约少百分之' + plan.donorPenaltyPct +
    '；支援的人回来要休整到 ' + plan.restUntilTxt + '，休整完之前这家店不能再抽人。';
  _pkLog(st, plan.today, text);
  return { ok: true, id: team.id, cost: plan.cost, subsidy: plan.subsidy,
    transport: plan.transport, startDay: plan.startDay, endDay: plan.endDay,
    gainPct: plan.gainPct, msg: '✔ ' + text };
}
/* 日界 / 懒结算：支援队出发、回店休整、疲劳落到店员身上。
 * 重复调用不重复记账；没派过队时只看不落键。 */
function peakOpsTick(day) {
  var out = { departed: 0, returned: 0 };
  if (!_pkHasState()) return out;
  var st = _pkEnsure();
  if (!st) return out;
  var today = (day == null) ? _pkDay() : Math.round(_pkNum(day, 0, 100000, _pkDay()));
  st.teams.slice().sort(function (a, b) { return a.startDay - b.startDay; }).forEach(function (t) {
    if (today >= t.startDay && !t.departedLogged) {
      t.departedLogged = true;
      out.departed++;
      _pkLog(st, t.startDay, t.donorName + '的' + _pkTier(t.tier).name + '（' + t.heads + ' 人）今天出发去支援' +
        t.targetName + '，' + _pkDate(t.endDay) + ' 回店。这几天' + t.donorName + '人手紧一些，' +
        t.targetName + '排队和翻台有人顶上了。');
    }
    if (today >= t.endDay && !t.returned) {
      t.returned = true;
      t.fatigue = _pkFatigueOf(t);
      t.restUntilDay = t.endDay + _pkRestDays(t);
      st.cooldowns[String(t.donorId)] = { untilDay: t.restUntilDay, fatigue: t.fatigue };
      st.stats.teamsDone++;
      out.returned++;
      if (!t.fatigueApplied) {
        t.fatigueApplied = true;
        var add = Math.min(20, Math.round(t.fatigue * 0.4));
        _pkCrew(t.donorId).slice(0, t.heads).forEach(function (e) {
          if (typeof e.fatigue === 'number' && isFinite(e.fatigue)) {
            e.fatigue = Math.max(0, Math.min(100, e.fatigue + add));
          }
        });
      }
      _pkLog(st, t.endDay, t.donorName + '支援' + t.targetName + '的 ' + t.heads +
        ' 人回店了：连着忙了 ' + t.days + ' 天，人累得不轻，先休整到 ' + _pkDate(t.restUntilDay) +
        '，休整完之前' + t.donorName + '不能再抽人出去。');
    }
  });
  if (today > st.lastTickDay) st.lastTickDay = today;
  return out;
}

/* 支援队卡：各店忙闲、组队派人、在外队伍、休整中的店摆在眼前。
 * 打开时先懒结算，与日界同一套账；没派过队时只看不落键。 */
function peakOpsHTML() {
  peakOpsTick();
  var v = peakOpsView();
  var msg = pkMsg;
  pkMsg = '';
  var kpi = function (label, val, sub) {
    return '<div style="flex:1;min-width:120px"><div style="font-size:11.5px;color:var(--mut);font-weight:700">' + label + '</div>' +
      '<div style="font-size:17px;font-weight:800">' + val + '</div>' +
      '<div style="font-size:11px;color:var(--mut);font-weight:700">' + sub + '</div></div>';
  };
  var selStyle = 'min-height:44px;background:rgba(18,40,68,.7);border:1px solid var(--line);border-radius:7px;color:#EAF2FB;font-family:inherit;font-size:12.5px;font-weight:600;padding:7px 10px;max-width:100%';
  var donorDefault = null, targetDefault = null;
  v.stores.forEach(function (s) {
    if (!targetDefault && s.peak && s.peak.open) targetDefault = s;
    if (s.peak && s.peak.open && s.peak.score < PEAK_OPS_PARAMS.donorPeakLine &&
        !s.asDonor && !s.asTarget && !s.cooldown) donorDefault = s;
  });
  var storeOptions = function (picked) {
    return v.stores.map(function (s) {
      return '<option value="' + _pkEsc(s.storeId) + '"' +
        (picked && String(picked.storeId) === String(s.storeId) ? ' selected' : '') + '>' +
        _pkEsc(s.storeName) + '（' + _pkEsc(s.city) + ' · 在岗 ' + s.staff + ' 人 · ' +
        (s.peak ? s.peak.levelName : '偏淡') + '）</option>';
    }).join('');
  };
  var tierOptions = v.tiers.map(function (t) {
    return '<option value="' + t.id + '">' + t.name + ' · ' + t.heads + ' 人（受援来客约多百分之' +
      t.gainPct + '，原店约少百分之' + t.donorPenaltyPct + '）</option>';
  }).join('');
  var dayOptions = [1, 2, 3, 4, 5].map(function (n) {
    return '<option value="' + n + '"' + (n === 2 ? ' selected' : '') + '>支援 ' + n + ' 天</option>';
  }).join('');
  var storeRows = v.stores.slice(0, 8).map(function (s) {
    var state = s.asTarget ? '支援队在帮这家店（' + s.asTarget.tierName + ' ' + s.asTarget.heads + ' 人，' + s.asTarget.backTxt + ' 回去）'
      : s.asDonor ? '抽了 ' + s.asDonor.heads + ' 人去支援' + s.asDonor.targetName + '，这几天人手紧'
      : s.cooldown ? '支援的人休整到 ' + s.cooldown.untilTxt + '，暂时抽不出人'
      : (s.peak && s.peak.score >= PEAK_OPS_PARAMS.donorPeakLine) ? '自己也在高峰，适合被支援'
      : '店里不忙，能抽人出去';
    var reasons = s.peak && s.peak.reasons.length ? s.peak.reasons.join('、') : '排班与生意都平稳';
    return '<div class="kvR"><span><b>' + _pkEsc(s.storeName) + '</b> <small style="color:var(--mut)">' +
      _pkEsc(s.city) + ' · 在岗 ' + s.staff + ' 人 · ' + (s.peak ? s.peak.levelName : '偏淡') +
      (s.avgFatigue != null ? ' · 店员疲劳约 ' + s.avgFatigue : '') + '</small><br>' +
      '<small style="color:var(--mut)">' + _pkEsc(reasons) + '；' + _pkEsc(state) + '。</small></span></div>';
  }).join('');
  var teamRows = v.teams.slice(0, 6).map(function (t) {
    return '<div class="kvR"><span><b>' + _pkEsc(t.donorName) + ' → ' + _pkEsc(t.targetName) + '</b> ' +
      '<small style="color:var(--mut)">' + t.tierName + ' ' + t.heads + ' 人 · 支援 ' + t.days + ' 天' +
      (t.crossCity ? ' · 跨城' : '') + '</small><br><small style="color:var(--mut)">' +
      t.startTxt + ' 出发，' + t.backTxt + ' 回店；补贴 ' + _pkMoney(t.subsidy) + '、交通 ' +
      _pkMoney(t.transport) + '；' + _pkEsc(t.statusTxt) +
      (t.fatigue ? '，支援的人疲劳约 ' + t.fatigue : '') + '。</small></span></div>';
  }).join('');
  return '<div class="miniCard glass" id="pkCard" style="margin-bottom:12px"><h4>高峰跨店支援队</h4>' +
    '<div style="display:flex;gap:12px;flex-wrap:wrap;margin:6px 0">' +
    kpi('在外支援队', v.liveTeams.length ? v.liveTeams.length + ' 支' : '暂无',
      v.activeTeams.length ? v.activeTeams.length + ' 支正在支援' : '哪家店排起长队就派人过去') +
    kpi('眼下最忙', v.stores.length ? _pkEsc(v.stores[0].storeName) : '暂无门店',
      v.stores.length && v.stores[0].peak ? v.stores[0].peak.levelName + '：' + _pkEsc(v.stores[0].peak.reasons.join('、') || '生意平稳') : '') +
    kpi('休整中的店', v.cooldowns.length ? v.cooldowns.length + ' 家' : '暂无',
      v.cooldowns.length ? v.cooldowns.map(function (c) { return _pkEsc(c.storeName) + '到 ' + c.untilTxt; }).join('、') : '支援回来的人要休整') +
    kpi('累计支援花费', v.stats.spent ? _pkMoney(v.stats.spent) : '还没花过',
      v.stats.spent ? '补贴 ' + _pkMoney(v.stats.subsidyTotal) + '、交通 ' + _pkMoney(v.stats.transportTotal) : '补贴与交通按人头按天算') +
    '</div>' +
    '<div class="cpNote" style="margin:6px 0">哪家店周末排起长队、翻台跟不上，就从闲店抽人过去顶几天：小队 3 人、中队 5 人，明天出发，支援 1 到 5 天。' +
    '补贴每人每天 ' + _pkMoney(PEAK_OPS_PARAMS.subsidyPerHeadDay) + '、交通同城每人每天 ' + _pkMoney(PEAK_OPS_PARAMS.transportSameCity) +
    '（跨城 ' + _pkMoney(PEAK_OPS_PARAMS.transportCrossCity) + '，人也更累），出发前整笔发。真高峰时人过去正好顶上；店里偏淡时派人过去大半闲着，好处只兑现约三成半，钱照样全花。' +
    '抽调店这几天人少了来客会少一截，支援的人回来要休整，休整完之前不能再抽。同一家店同一时间只能有一支队进出，全公司同时至多三支。</div>' +
    '<div class="toolRow"><span class="cnt pkMsg">' + _pkEsc(msg) + '</span></div>' +
    '<div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin:8px 0">' +
    '<label style="font-size:12px;font-weight:700;color:var(--mut)">从哪家店抽人 <select data-pk-donor style="' + selStyle + '">' + storeOptions(donorDefault) + '</select></label>' +
    '<label style="font-size:12px;font-weight:700;color:var(--mut)">去支援哪家店 <select data-pk-target style="' + selStyle + '">' + storeOptions(targetDefault) + '</select></label>' +
    '<label style="font-size:12px;font-weight:700;color:var(--mut)">组多大 <select data-pk-tier style="' + selStyle + '">' + tierOptions + '</select></label>' +
    '<label style="font-size:12px;font-weight:700;color:var(--mut)">支援多久 <select data-pk-days style="' + selStyle + '">' + dayOptions + '</select></label>' +
    '<button class="actBtn" data-pk-go="1" style="min-height:44px">组队派人</button></div>' +
    '<h4 style="margin-top:14px">各店忙闲</h4>' +
    (storeRows || '<div style="font-size:12px;color:var(--mut);font-weight:700">眼下还没有详细门店，支援队无从组起。</div>') +
    (v.stores.length > 8 ? '<div style="font-size:11.5px;color:var(--mut);font-weight:700;margin-top:6px">还有 ' +
      (v.stores.length - 8) + ' 家店没摆出来，上面先摆最忙的。</div>' : '') +
    '<h4 style="margin-top:14px">支援队台账</h4>' +
    (teamRows || '<div style="font-size:12px;color:var(--mut);font-weight:700">台账眼下是空的，还没派过支援队。等哪家店排起长队，再从闲店抽人过去。</div>') +
    (v.log.length ? '<div style="font-size:11.5px;color:var(--mut);font-weight:700;margin-top:8px">' +
      v.log.slice(0, 3).map(function (x) { return _pkEsc(_pkDate(x.day) + ' · ' + x.text); }).join('<br>') + '</div>' : '') +
    '</div>';
}
function _pkConfirm(text) {
  try { return typeof confirm === 'function' ? !!confirm(text) : false; } catch (e) { return false; }
}
function peakOpsBind(root, rerender) {
  if (!root || !root.querySelectorAll) return;
  var done = function (m) {
    pkMsg = m || '';
    if (typeof rerender === 'function') rerender();
  };
  root.querySelectorAll('[data-pk-go]').forEach(function (b) {
    b.addEventListener('click', function () {
      var pick = function (sel) {
        var el = root.querySelector ? root.querySelector(sel) : null;
        return el ? el.value : '';
      };
      var donorId = pick('[data-pk-donor]'), targetId = pick('[data-pk-target]');
      var tierId = pick('[data-pk-tier]'), days = parseInt(pick('[data-pk-days]'), 10);
      var run = function (opts) { return peakOpsDispatch(donorId, targetId, tierId, days, opts); };
      var r = run({});
      if (r && r.needFounderConfirm && _pkConfirm(r.msg + '\n确认要派这支支援队吗？')) {
        r = run({ founderConfirmed: true });
      }
      done(r && r.msg);
    });
  });
}
/* 运营管理中心页挂载：把支援队卡摆到运营眼前，按钮点完重画。 */
function peakOpsMount(el, d) {
  if (!el || (d && d.id !== 'ops') || typeof document === 'undefined' || !document.createElement) return;
  var card = document.createElement('div');
  card.innerHTML = '<div id="pkBox"></div>';
  el.insertBefore(card, el.firstChild);
  var box = card.querySelector('#pkBox');
  var draw = function () {
    box.innerHTML = peakOpsHTML();
    peakOpsBind(box, draw);
  };
  draw();
}
