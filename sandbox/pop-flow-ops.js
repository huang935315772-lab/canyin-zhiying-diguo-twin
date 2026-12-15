/* ================= 周边人流（sandbox/pop-flow-ops.js）v3.32 A组 =================
 * 店门口那条街上的人不是凭空冒出来的：早上赶去上班上学、中午
 * 出来吃饭办事、傍晚逛街回家、深夜还有一拨吃夜宵的。本文件把
 * 「周边人流去哪儿、怎么来、哪个时段最挤」摆到老板眼前：
 *   ① 六类去向（上班/上学/购物逛街/就医办事/休闲娱乐/回家）、
 *      四种来法（步行/地铁公交/开车/骑行）、四个时段（早高峰/
 *      午市/晚高峰/夜宵）的强弱，按街坊构成（上班族/学生/家庭/
 *      年轻人/收入/夜宵旺度，读街坊画像 popProfileOf，画像不在
 *      场时按商圈确定性派生粗构成并明说粗估）与日子（工作日通勤
 *      潮汐齐、周末节假日上班上学散了、逛街休闲旺）确定性演算：
 *      同一家店同一天每次打开都是同一副样子，不掷骰子。各去向
 *      占比凑满一整份、各来法占比凑满一整份。
 *   ② 防双计（关键）：这些人流平日本来就在既有来客里，上面的
 *      构成只是摆给老板看清门口人流的样子，绝不整份再乘进经营
 *      账。老板亲手开通一档时段引流（早高峰通勤招呼/午市接驳/
 *      晚市商圈联动/夜宵接驳四选一、真扣钱、管 14 天）之后，才
 *      多引一小截增量：来客增量封顶 1.5 个百分点，且随日子走——
 *      午市接驳撞上周末写字楼空了就引得少，晚市联动周末最旺。
 *      没开通、到期、关了的店增量恒为 0，开局与旧档零变化。
 *   ③ 单一出口、共用总封顶：来客只经
 *      popFlowCombinedTrafficFactor 一处出口 = 结伴那一截
 *      （popSocialCombinedTrafficFactor，已含街坊与环境两截；
 *      它不在场时退 popEnvCombinedFactor，再退 popTrafficFactor）
 *      + 本文件引流增量，仍共用 0.94–1.06 总封顶，不另开一层。
 *      增量单独看的函数只供摆数，集成处不要拿它再乘一遍。
 *   ④ 一家店同时只开通一档，还剩 3 天内可续或换一档（再花一份
 *      钱、日子顺延）；正开通着且还剩多于 3 天时拒绝重复花钱。
 *      现金不够、大额门没确认、关店、坏输入一律拒绝且零副作用
 *      （一分不动、不落键）。只看构成与卡片不落键。
 * 状态挂 GAME.state.cross.popflow332（随全量克隆进存档，格式
 * 仍为 1），懒种子：只看不落键；旧档没有这一格照常打开。
 * 文案只写游戏世界里的事（门口人去哪儿、怎么来、哪个时段挤、
 * 引流花多少钱管到哪天、来客约多几成），日期一律年月日。
 * 集成（集成组）：本文件排在 pop-social-ops.js 之后拼入。来客
 * 接线只改一处：storeops/storeops.js 里原来乘
 * popSocialCombinedTrafficFactor(store, d)（或更早的
 * popEnvCombinedFactor）的那一行，换成
 * popFlowCombinedTrafficFactor(store, d)（它内部已含前面几截），
 * 不要几个系数相乘、不要再叠封顶。运营页可摆
 * popFlowCardHTML() 并 popFlowBind 绑按钮，或 popFlowMount(el, d)
 * 一行；日界调 popFlowTick(day) 一行（引流到期提醒，不调也不
 * 丢账，打开卡片会懒结算）；读档后调 popFlowRestore(存档里的
 * cross.popflow332，旧档传 undefined)。引流的钱只经
 * GAME.mut.money.spend 一处真扣、过大额聚合门，不另记营收。 */
var _pflowParams = {
  factorFloor: 0.94,       /* 与街坊/结伴共用总封顶下限 */
  factorCap: 1.06,         /* 与街坊/结伴共用总封顶上限 */
  deltaCap: 0.015,         /* 时段引流来客增量封顶 1.5 个百分点 */
  progBaseCost: 500,       /* 时段引流：底子 500 元 + 按座位 */
  progPerSeat: 4,          /* 每座 4 元（接驳牌、联动物料、迎宾人手） */
  progDays: 14,            /* 一档引流管 14 天，够过两个周末与工作日 */
  progRenewWindow: 3,      /* 还剩 3 天内可以续或换一档 */
  storeCap: 160, logCap: 40,
};
var _pflowDests = [
  { id: 'work', name: '上班', when: '工作日早晚两头最齐，周末节假日散了' },
  { id: 'school', name: '上学', when: '开学日子早晚齐，假期里少一大截' },
  { id: 'shopping', name: '购物逛街', when: '周末与节假日最旺，傍晚也有一拨' },
  { id: 'errand', name: '就医办事', when: '工作日白天稳当，周末少一些' },
  { id: 'leisure', name: '休闲娱乐', when: '周五晚上与周末最齐，夜里也热闹' },
  { id: 'home', name: '回家', when: '傍晚往居民区回的那一拨，顺路买吃的' },
];
var _pflowModes = [
  { id: 'walk', name: '步行' },
  { id: 'transit', name: '地铁公交' },
  { id: 'car', name: '开车' },
  { id: 'ride', name: '骑行' },
];
var _pflowSlots = [
  { id: 'morning', name: '早高峰', progName: '早高峰通勤招呼', costMul: 0.9,
    dest: 'work', when: '工作日早上赶上班上学的人流最齐，周末散了',
    kindFit: { '烘焙': 0.95, '粉面': 0.85, '快餐': 0.80, '粤菜': 0.60, '川湘菜': 0.50, '西餐': 0.45, '日料': 0.40, '火锅': 0.35 } },
  { id: 'lunch', name: '午市', progName: '午市接驳引流', costMul: 1.0,
    dest: 'work', when: '工作日中午上班族与办事的人出来吃饭，周末写字楼空了',
    kindFit: { '快餐': 0.95, '粉面': 0.90, '川湘菜': 0.80, '粤菜': 0.75, '西餐': 0.65, '日料': 0.60, '烘焙': 0.55, '火锅': 0.50 } },
  { id: 'evening', name: '晚高峰', progName: '晚市商圈联动引流', costMul: 1.15,
    dest: 'shopping', when: '傍晚下班逛街回家的人流最齐，周末更旺',
    kindFit: { '火锅': 0.95, '粤菜': 0.90, '川湘菜': 0.85, '西餐': 0.85, '日料': 0.80, '烘焙': 0.55, '粉面': 0.50, '快餐': 0.45 } },
  { id: 'night', name: '夜宵', progName: '夜宵接驳引流', costMul: 1.05,
    dest: 'leisure', when: '年轻人多的街坊夜里热闹，周五周六最旺',
    kindFit: { '火锅': 0.95, '川湘菜': 0.90, '粉面': 0.75, '粤菜': 0.65, '西餐': 0.55, '日料': 0.55, '快餐': 0.50, '烘焙': 0.40 } },
];
var _pflowMsg = '';
function _pflowNum(v, lo, hi, dft) {
  var n = +v;
  if (!isFinite(n)) return dft;
  return Math.max(lo, Math.min(hi, n));
}
function _pflowClamp01(v) { return _pflowNum(v, 0, 1, 0); }
function _pflowBadId(id) {
  return id == null || id === '' || id === '__proto__' || id === 'constructor' || id === 'prototype';
}
function _pflowDay() {
  try { return Math.floor(GAME.state.time.day); } catch (e) {}
  try { return (typeof gDay !== 'undefined' && isFinite(+gDay)) ? Math.floor(+gDay) : 214; } catch (e) { return 214; }
}
function _pflowDate(day) {
  try { if (typeof fmtDate === 'function') return fmtDate(day); } catch (e) {}
  var dt = new Date(2026, 4, 4 + (Math.floor(day) - 1));
  return dt.getFullYear() + '年' + (dt.getMonth() + 1) + '月' + dt.getDate() + '日';
}
function _pflowMoney(n) { return '¥' + Math.round(n || 0).toLocaleString('zh-CN'); }
function _pflowEsc(s) {
  return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;')
    .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
function _pflowCash() {
  try { return (typeof GAME !== 'undefined' && GAME.state && GAME.state.money) ? (+GAME.state.money.cash || 0) : null; } catch (e) { return null; }
}
function _pflowStores() {
  try {
    var list = (typeof GAME !== 'undefined' && GAME.state && GAME.state.stores) ? GAME.state.stores.list : null;
    return Array.isArray(list) ? list.filter(function (s) { return s && !_pflowBadId(s.id); }) : [];
  } catch (e) { return []; }
}
function _pflowStoreById(id) {
  if (_pflowBadId(id)) return null;
  var found = null;
  _pflowStores().forEach(function (s) { if (String(s.id) === String(id)) found = s; });
  return found;
}
function _pflowOpen(s) {
  return !!s && s.status !== '已关店' && s.status !== '停业整顿' && s.status !== '装修中' && s.status !== 'closed';
}
function _pflowSeats(s) {
  return (s && typeof s.seats === 'number' && isFinite(s.seats) && s.seats > 0)
    ? Math.min(1000, Math.floor(s.seats)) : 60;
}
function _pflowHash(str) {
  var h = 2166136261, s = String(str);
  for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}
function _pflowJitter(key, salt) {
  return ((_pflowHash(key + '|' + salt) % 2001) - 1000) / 1000;
}
function _pflowOpts(opts) {
  return (opts && typeof opts === 'object' && !Array.isArray(opts)) ? opts : {};
}
function _pflowSlot(slotId) {
  var found = null;
  _pflowSlots.forEach(function (s) { if (s.id === slotId) found = s; });
  return found;
}
function _pflowCalendar(day) {
  var dt;
  try { dt = (typeof gameDate === 'function') ? gameDate(day) : new Date(2026, 4, 4 + (day - 1)); }
  catch (e) { dt = new Date(2026, 4, 4 + (day - 1)); }
  var m = dt.getMonth() + 1, d = dt.getDate(), wd = dt.getDay();
  return {
    weekday: wd, friday: wd === 5, weekend: wd === 0 || wd === 6,
    holiday: (m === 10 && d <= 7) || (m === 1 && d >= 28) || (m === 2 && d <= 4) || (m === 5 && d <= 5),
  };
}
/* 占比归一凑满一整份：四舍五入到千分位后，差额补给最大的一项，
 * 保证各占比加起来正好是 1，不多不少。 */
function _pflowShares(raw) {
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
function _pflowHasState() {
  try { return !!(typeof GAME !== 'undefined' && GAME.state && GAME.state.cross && GAME.state.cross.popflow332 && typeof GAME.state.cross.popflow332 === 'object' && !Array.isArray(GAME.state.cross.popflow332)); } catch (e) { return false; }
}
function _pflowBlank(today) {
  return { v: 1, seq: 0, engagedDay: today, programs: {},
    stats: { launches: 0, costTotal: 0 }, log: [] };
}
/* 坏档清洗：原型键、天文数、假引流（不认识的时段档、管到天荒
 * 地老）收回界内。只清洗已有状态、不给旧档添新格。 */
function _pflowClean(st) {
  if (!st || typeof st !== 'object' || Array.isArray(st)) return null;
  var today = _pflowDay();
  st.v = 1;
  st.seq = Math.round(_pflowNum(st.seq, 0, 1000000, 0));
  st.engagedDay = Math.min(today, Math.round(_pflowNum(st.engagedDay, 0, 100000, 0)));
  var programs = {};
  var raw = (st.programs && typeof st.programs === 'object' && !Array.isArray(st.programs)) ? st.programs : {};
  Object.keys(raw).slice(0, 400).forEach(function (k) {
    if (_pflowBadId(k) || Object.keys(programs).length >= _pflowParams.storeCap) return;
    var r = raw[k];
    if (!r || typeof r !== 'object' || Array.isArray(r) || !_pflowSlot(r.slot)) return;
    var start = Math.min(today, Math.round(_pflowNum(r.startDay, 0, 100000, 0)));
    programs[k] = {
      slot: r.slot, startDay: start,
      /* 续档管到旧到期日之后 14 天：上限按今天算（临到期续最
       * 多管到今天之后 17 天），不能按首档开始日算。 */
      untilDay: Math.round(_pflowNum(r.untilDay, start, today + _pflowParams.progDays + _pflowParams.progRenewWindow, start + _pflowParams.progDays - 1)),
      cost: Math.round(_pflowNum(r.cost, 0, 100000, 0)),
      fit: Math.round(_pflowClamp01(r.fit) * 1000) / 1000,
      expiredNotified: r.expiredNotified ? 1 : 0,
    };
  });
  st.programs = programs;
  var stats = (st.stats && typeof st.stats === 'object' && !Array.isArray(st.stats)) ? st.stats : {};
  st.stats = {
    launches: Math.round(_pflowNum(stats.launches, 0, 100000, 0)),
    costTotal: Math.round(_pflowNum(stats.costTotal, 0, 100000000, 0)),
  };
  st.log = (Array.isArray(st.log) ? st.log : []).filter(function (x) { return x && typeof x === 'object' && x.text; })
    .slice(0, _pflowParams.logCap).map(function (x) { return { day: Math.round(_pflowNum(x.day, 0, 100000, 0)), text: String(x.text).slice(0, 320) }; });
  return st;
}
function _pflowPeek() {
  if (!_pflowHasState()) return null;
  try { return _pflowClean(GAME.state.cross.popflow332); } catch (e) { return null; }
}
function _pflowEnsure() {
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return null;
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object' || Array.isArray(GAME.state.cross)) {
    GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  if (!_pflowHasState()) GAME.state.cross.popflow332 = _pflowBlank(_pflowDay());
  return _pflowClean(GAME.state.cross.popflow332);
}
/* 读档后以存档为准：传存档里的 popflow332，旧档传 undefined 删掉残留。 */
function popFlowRestore(saved) {
  if (arguments.length === 0) return _pflowPeek();
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return null;
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object' || Array.isArray(GAME.state.cross)) {
    GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  if (saved && typeof saved === 'object' && !Array.isArray(saved)) {
    GAME.state.cross.popflow332 = _pflowClean(JSON.parse(JSON.stringify(saved)));
  } else {
    delete GAME.state.cross.popflow332;
  }
  return _pflowPeek();
}
function _pflowLog(st, day, text) {
  st.log.unshift({ day: day, text: text });
  if (st.log.length > _pflowParams.logCap) st.log.length = _pflowParams.logCap;
  try { if (typeof feedAdd === 'function') feedAdd('运营管理中心', '运营', text, '经营'); } catch (e) {}
}
function _pflowSpend(amount, why, storeId) {
  try {
    return !!(typeof GAME !== 'undefined' && GAME.mut && GAME.mut.money &&
      typeof GAME.mut.money.spend === 'function' &&
      GAME.mut.money.spend(amount, why,
        { acct: 'misc', bizRef: { type: 'popflow332', id: String(storeId == null ? '' : storeId) }, memo: why }));
  } catch (e) { return false; }
}
/* 大额聚合门：与其它部门同一道门。被拦返回结果，没拦返回 null。 */
function _pflowGate(fee, opts, what) {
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
    msg: (gate.reason || '这件大事须你亲手拍板') + '。' + what + '要花 ' + _pflowMoney(fee) + '，没确认之前一分钱不动。',
  };
}
function _pflowGateRollback(opts) {
  try { if (typeof governanceMajorGateRollback === 'function') governanceMajorGateRollback(opts); } catch (e) {}
}
function _pflowGateCommit(opts) {
  try { if (typeof governanceMajorGateCommit === 'function') governanceMajorGateCommit(opts); } catch (e) {}
}

/* ---------- 街坊构成：优先读街坊画像，缺席确定性派生 ---------- */
function _pflowCleanMix(raw) {
  var m = {
    youth: _pflowClamp01(raw.youth), income: _pflowClamp01(raw.income),
    office: _pflowClamp01(raw.office), family: _pflowClamp01(raw.family),
    student: _pflowClamp01(raw.student), priceSens: _pflowClamp01(raw.priceSens),
    night: _pflowClamp01(raw.night), takeout: _pflowClamp01(raw.takeout),
    walk: _pflowClamp01(raw.walk), car: _pflowClamp01(raw.car),
    metro: _pflowClamp01(raw.metro), bus: _pflowClamp01(raw.bus),
  };
  Object.keys(m).forEach(function (k) { m[k] = Math.round(m[k] * 1000) / 1000; });
  return m;
}
/* 画像不在场时的粗构成：商圈关键词定大盘，与街坊画像同方向。 */
function _pflowDeriveMix(store) {
  var zone = String(store.zone || ''), key = String(store.city || '') + '|' + zone;
  var base = { youth: 0.42, income: 0.55, office: 0.30, family: 0.30, student: 0.06 };
  if (/大学|下沙|五角场|学生/.test(zone)) base = { youth: 0.62, income: 0.38, office: 0.16, family: 0.12, student: 0.45 };
  else if (/陆家嘴|福田中心|科技园|高新|滨江|金融|CBD|写字楼/.test(zone)) base = { youth: 0.45, income: 0.78, office: 0.62, family: 0.18, student: 0.04 };
  else if (/社区|客村|员村|同和|嘉禾|市桥|闵行|通州|宝安|龙岗|白云/.test(zone)) base = { youth: 0.38, income: 0.52, office: 0.28, family: 0.46, student: 0.05 };
  else if (/天河|静安寺|徐家汇|三里屯|湖滨|太古里|春熙路|海岸城|中关村|望京|西湖/.test(zone)) base = { youth: 0.52, income: 0.66, office: 0.36, family: 0.24, student: 0.08 };
  var income = _pflowClamp01(base.income + _pflowJitter(key, 'inc') * 0.03);
  var youth = _pflowClamp01(base.youth + _pflowJitter(key, 'youth') * 0.04);
  var office = _pflowClamp01(base.office + _pflowJitter(key, 'office') * 0.03);
  var family = _pflowClamp01(base.family + _pflowJitter(key, 'family') * 0.03);
  var car = _pflowClamp01(0.10 + income * 0.42 - base.student * 0.12);
  var metro = _pflowClamp01(0.22 + office * 0.30 - car * 0.15);
  var walk = _pflowClamp01(1 - car - metro - 0.08);
  return _pflowCleanMix({
    youth: youth, income: income, office: office, family: family, student: base.student,
    priceSens: _pflowClamp01(0.92 - income * 0.62 + base.student * 0.28),
    takeout: _pflowClamp01(0.22 + youth * 0.48 + office * 0.18 - family * 0.14),
    night: _pflowClamp01(0.12 + youth * 0.58 - family * 0.10),
    walk: walk, car: car, metro: metro, bus: 1 - car - metro - walk,
  });
}
function _pflowMixOf(store, day) {
  try {
    if (typeof popProfileOf === 'function') {
      var p = popProfileOf(store, day);
      if (p && typeof p === 'object') return { mix: _pflowCleanMix(p), profile: p, rough: false };
    }
  } catch (e) {}
  return { mix: _pflowDeriveMix(store), profile: null, rough: true };
}

/* ---------- 人流构成：去向、来法、时段潮汐 ---------- */
/* 业态与座位对不对这档时段：烘焙粉面招早高峰、快餐招午市、
 * 火锅粤菜招晚市、火锅川湘招夜宵；店大晚市联动摆得开。 */
function _pflowFitOf(store, slot) {
  var kind = String(store.kind || '');
  var fit = (slot.kindFit[kind] != null) ? slot.kindFit[kind] : 0.55;
  var seats = _pflowSeats(store);
  if ((slot.id === 'evening' || slot.id === 'lunch') && seats >= 90) fit += 0.04;
  if (slot.id === 'evening' && seats < 45) fit -= 0.06;
  if (slot.id === 'morning' && seats < 60) fit += 0.03;
  return Math.round(_pflowNum(fit, 0.25, 0.98, 0.55) * 1000) / 1000;
}
/* 某一天门口人流的构成（纯算）：街坊构成定底子，日子挪份额——
 * 工作日上班上学齐、周末节假日散了，逛街休闲周末旺，回家那拨
 * 傍晚往居民区回。去向与来法各自凑满一整份；时段给出强弱
 * （0–100 的热闹程度）与全天占比。 */
function _pflowFlowOf(store, mix, day) {
  var cal = _pflowCalendar(day);
  var rest = cal.weekend || cal.holiday;
  var destShares = _pflowShares({
    work: (0.06 + mix.office * 0.55) * (rest ? 0.22 : 1),
    school: (0.02 + mix.student * 0.55) * (cal.holiday ? 0.30 : rest ? 0.45 : 1),
    shopping: (0.05 + mix.youth * 0.16 + mix.income * 0.14) * (rest ? 1.70 : cal.friday ? 1.25 : 1),
    errand: (0.04 + mix.family * 0.10 + (1 - mix.youth) * 0.06) * (rest ? 0.65 : 1),
    leisure: (0.04 + mix.youth * 0.20 + mix.night * 0.12) * (rest ? 1.55 : cal.friday ? 1.35 : 1),
    home: (0.06 + mix.family * 0.28 + mix.office * 0.10) * (rest ? 0.85 : 1),
  });
  /* 来法：画像里的步行那截拆出骑行（年轻人学生多骑得多），
   * 地铁与公交合为一拨；画像出行四项缺席时按构成现算。 */
  var car = mix.car, transit = mix.metro + mix.bus, walkAll = mix.walk;
  if (car + transit + walkAll < 0.05) {
    car = _pflowClamp01(0.10 + mix.income * 0.42 - mix.student * 0.12);
    transit = _pflowClamp01(0.30 + mix.office * 0.25 - car * 0.15);
    walkAll = Math.max(0.05, 1 - car - transit);
  }
  var rideShare = _pflowNum(0.18 + mix.youth * 0.35 + mix.student * 0.25, 0.10, 0.65, 0.3);
  var modeShares = _pflowShares({
    walk: walkAll * (1 - rideShare),
    transit: transit,
    car: car,
    ride: walkAll * rideShare,
  });
  /* 时段潮汐：早高峰看上班上学、午市看上班族与办事、晚高峰看
   * 下班逛街回家、夜宵看年轻人夜里热闹；周末早高峰塌下去，
   * 午市晚市反倒旺。 */
  var slotRaw = {
    morning: (0.10 + mix.office * 0.42 + mix.student * 0.38) * (rest ? 0.38 : 1),
    lunch: (0.16 + mix.office * 0.34 + mix.family * 0.08) * (rest ? (mix.office >= 0.45 ? 0.62 : 1.15) : 1),
    evening: (0.18 + mix.office * 0.16 + mix.youth * 0.16 + mix.family * 0.14) * (rest ? 1.30 : cal.friday ? 1.18 : 1),
    night: (0.03 + mix.night * 0.30 + mix.youth * 0.08) * (cal.friday || cal.weekend ? 1.35 : 1),
  };
  var slotShares = _pflowShares(slotRaw);
  var topRaw = Math.max(slotRaw.morning, slotRaw.lunch, slotRaw.evening, slotRaw.night);
  var periods = _pflowSlots.map(function (s) {
    var strength = Math.round(_pflowNum(slotRaw[s.id] / topRaw * 100, 5, 100, 50));
    return {
      id: s.id, name: s.name, progName: s.progName, when: s.when,
      share: slotShares[s.id], strength: strength,
      strengthName: strength >= 85 ? '最挤' : strength >= 65 ? '偏挤' : strength >= 45 ? '平稳' : '清淡',
      fit: _pflowFitOf(store, s),
    };
  });
  return {
    dests: _pflowDests.map(function (d) {
      return { id: d.id, name: d.name, when: d.when, share: destShares[d.id] };
    }),
    modes: _pflowModes.map(function (m) {
      return { id: m.id, name: m.name, share: modeShares[m.id] };
    }),
    periods: periods,
    destShares: destShares, modeShares: modeShares, slotShares: slotShares,
  };
}
/* 引流增量（纯算）：只多引一小截，绝不把整份人流再乘一遍。
 * 那个时段当天越挤、对应去向的人越多、业态越对路，引得越多；
 * 午市接驳撞上周末时段塌下去，增量跟着塌。封顶 1.5 个百分点。 */
function _pflowDelta(flow, slot, fit) {
  var slotShare = flow.slotShares[slot.id] || 0;
  var destShare = flow.destShares[slot.dest] || 0;
  var fitAdj = 0.60 + 0.60 * _pflowClamp01(fit);
  var delta = (0.002 + slotShare * 0.022 + destShare * 0.012) * fitAdj;
  return Math.round(Math.min(_pflowParams.deltaCap, Math.max(0, delta)) * 10000) / 10000;
}
function _pflowActiveProg(storeId, day) {
  var st = _pflowPeek();
  if (!st) return null;
  var prog = st.programs[String(storeId)];
  if (!prog || day < prog.startDay || day > prog.untilDay) return null;
  return prog;
}
/* 今天这家店门口人流的构成（只读，不落键不动账）：去向、来法、
 * 时段强弱与业态契合摆给老板看；正开通着引流时 trafficDelta
 * 才是真正进经营账的增量，没开通恒 0。关店与坏输入返回 null。 */
function popFlowOf(storeOrId, day) {
  var store = (storeOrId && typeof storeOrId === 'object') ? storeOrId : _pflowStoreById(storeOrId);
  if (!store || _pflowBadId(store.id) || !_pflowOpen(store)) return null;
  var d = (day == null) ? _pflowDay() : Math.round(_pflowNum(day, 0, 100000, _pflowDay()));
  var got = _pflowMixOf(store, d);
  var cal = _pflowCalendar(d);
  var flow = _pflowFlowOf(store, got.mix, d);
  var topDest = flow.dests.slice().sort(function (a, b) { return b.share - a.share; })[0];
  var topMode = flow.modes.slice().sort(function (a, b) { return b.share - a.share; })[0];
  var topPeriod = flow.periods.slice().sort(function (a, b) { return b.share - a.share; })[0];
  var bestSlot = flow.periods.slice().sort(function (a, b) {
    return (b.fit * (0.5 + b.share)) - (a.fit * (0.5 + a.share));
  })[0];
  var prog = _pflowActiveProg(store.id, d);
  var delta = 0, progInfo = null;
  if (prog) {
    var slot = _pflowSlot(prog.slot);
    delta = _pflowDelta(flow, slot, prog.fit);
    progInfo = {
      slot: prog.slot, progName: slot.progName, slotName: slot.name,
      startDay: prog.startDay, untilDay: prog.untilDay,
      untilTxt: _pflowDate(prog.untilDay), cost: prog.cost, fit: prog.fit,
    };
  }
  return {
    storeId: store.id, storeName: String(store.name || '未命名门店'),
    city: String(store.city || ''), zone: String(store.zone || ''),
    kind: String(store.kind || ''),
    day: d, dateTxt: _pflowDate(d),
    weekend: cal.weekend, holiday: cal.holiday, friday: cal.friday,
    dayName: cal.holiday ? '节假日' : cal.weekend ? '周末' : cal.friday ? '周五' : '工作日',
    rough: got.rough, mix: got.mix,
    dests: flow.dests, modes: flow.modes, periods: flow.periods,
    topDest: topDest.id, topDestName: topDest.name,
    topMode: topMode.id, topModeName: topMode.name,
    topPeriod: topPeriod.id, topPeriodName: topPeriod.name,
    bestSlot: bestSlot.id, bestSlotName: bestSlot.name,
    prog: progInfo, running: !!prog,
    trafficDelta: delta,
  };
}
/* 增量单独看（只供摆数）：没开通恒 0。集成处不要拿它再乘
 * 前面的系数——用下面的 popFlowCombinedTrafficFactor。 */
function popFlowTrafficDelta(storeOrId, day) {
  var store = (storeOrId && typeof storeOrId === 'object') ? storeOrId : _pflowStoreById(storeOrId);
  if (!store || _pflowBadId(store.id) || !_pflowOpen(store)) return 0;
  var d = (day == null) ? _pflowDay() : Math.round(_pflowNum(day, 0, 100000, _pflowDay()));
  if (!_pflowActiveProg(store.id, d)) return 0;
  var r = popFlowOf(store, d);
  return r ? r.trafficDelta : 0;
}
function _pflowClampFactor(f) {
  return Math.round(_pflowNum(f, _pflowParams.factorFloor, _pflowParams.factorCap, 1) * 10000) / 10000;
}
/* 因果单一出口（来客）：结伴那一截（含街坊与环境）+ 引流增量，
 * 共用 0.94–1.06 总封顶。前面几截不在场时逐级退，退到最后
 * 按 1。没开通引流时原样返回前面的系数；都没动过恒 1。 */
function popFlowCombinedTrafficFactor(storeOrId, day) {
  var store = (storeOrId && typeof storeOrId === 'object') ? storeOrId : _pflowStoreById(storeOrId);
  if (!store || _pflowBadId(store.id) || !_pflowOpen(store)) return 1;
  var base = 1;
  try {
    var f = null;
    if (typeof popSocialCombinedTrafficFactor === 'function') f = +popSocialCombinedTrafficFactor(store, day);
    else if (typeof popEnvCombinedFactor === 'function') f = +popEnvCombinedFactor(store, day);
    else if (typeof popTrafficFactor === 'function') f = +popTrafficFactor(store, day);
    if (f != null && isFinite(f) && f > 0) base = f;
  } catch (e) {}
  var delta = popFlowTrafficDelta(store, day);
  if (!delta) return _pflowClampFactor(base);
  return _pflowClampFactor(base + delta);
}

/* ---------- 老板亲手：开通一档时段引流 ---------- */
/* 报价（只读）：四档引流各自的花费、契合、管期内平均约多引
 * 多少来客（按未来 14 天的日子逐日演算平均，周末与工作日都
 * 算进去），并点出最划算的一档。slotId 不传时按最划算的那档
 * 报价。 */
function popFlowQuote(storeId, slotId) {
  var store = _pflowStoreById(storeId);
  if (!store) return { ok: false, reason: 'none', msg: '没找着这家店，先看门店名单再定。' };
  if (slotId != null && !_pflowSlot(slotId)) {
    return { ok: false, reason: 'slot', msg: '引流只有早高峰通勤招呼、午市接驳、晚市商圈联动、夜宵接驳四档，选一档再开通。' };
  }
  var today = _pflowDay();
  var got = _pflowMixOf(store, today);
  var seats = _pflowSeats(store);
  var options = _pflowSlots.map(function (s) {
    var fit = _pflowFitOf(store, s);
    var cost = Math.round((_pflowParams.progBaseCost + seats * _pflowParams.progPerSeat) * s.costMul / 10) * 10;
    var dSum = 0, shareSum = 0;
    for (var i = 0; i < _pflowParams.progDays; i++) {
      var flow = _pflowFlowOf(store, got.mix, today + i);
      dSum += _pflowDelta(flow, s, fit);
      shareSum += flow.slotShares[s.id];
    }
    var todayFlow = _pflowFlowOf(store, got.mix, today);
    var todayPeriod = todayFlow.periods.filter(function (x) { return x.id === s.id; })[0];
    return {
      slot: s.id, name: s.name, progName: s.progName, when: s.when,
      cost: cost, fit: fit,
      shareToday: todayPeriod.share, strengthToday: todayPeriod.strength,
      avgShare: Math.round(shareSum / _pflowParams.progDays * 1000) / 1000,
      trafficGainPct: Math.round(dSum / _pflowParams.progDays * 1000) / 10,
    };
  });
  var best = options.slice().sort(function (a, b) {
    return b.trafficGainPct - a.trafficGainPct;
  })[0];
  var chosen = slotId ? options.filter(function (o) { return o.slot === slotId; })[0] : best;
  var st = _pflowPeek();
  var prog = st ? st.programs[String(store.id)] : null;
  var active = !!(prog && today >= prog.startDay && today <= prog.untilDay);
  /* 同档续开接旧到期日往后延；换档从今天起算自己那一轮，
   * 旧档剩下的天数不白送给新档 */
  var renewing = !!(active && prog.slot === chosen.slot);
  var switching = !!(active && prog.slot !== chosen.slot);
  var untilDay = renewing ? prog.untilDay + _pflowParams.progDays : today + _pflowParams.progDays - 1;
  var can = true, reason = '';
  if (!_pflowOpen(store)) {
    can = false;
    reason = String(store.name || '这家店') + '眼下没在营业，时段引流等开起来再开通。';
  } else if (active && prog.untilDay - today > _pflowParams.progRenewWindow) {
    can = false;
    reason = String(store.name || '这家店') + '正开通着' + _pflowSlot(prog.slot).progName +
      '（管到' + _pflowDate(prog.untilDay) + '），还剩 ' + (prog.untilDay - today) +
      ' 天，临到期再续或换一档，别重复花钱。';
  }
  return {
    ok: true, can: can, reason: reason, today: today,
    storeId: store.id, storeName: String(store.name || '未命名门店'),
    slot: chosen.slot, progName: chosen.progName, slotName: chosen.name,
    cost: chosen.cost, fit: chosen.fit, days: _pflowParams.progDays,
    renewing: renewing, switching: switching,
    startDay: renewing ? prog.startDay : today,
    untilDay: untilDay, untilTxt: _pflowDate(untilDay),
    trafficGainPct: chosen.trafficGainPct,
    recommended: best.slot, recommendedName: best.progName,
    options: options, rough: got.rough,
  };
}
function popFlowOpenDo(storeId, slotId, opts) {
  /* 兼容 popFlowOpenDo(id, { founderConfirmed: true }) 写法 */
  if (slotId && typeof slotId === 'object' && !Array.isArray(slotId)) {
    opts = slotId; slotId = null;
  }
  opts = _pflowOpts(opts);
  var q = popFlowQuote(storeId, slotId);
  if (!q.ok) return q;
  var what = '给' + q.storeName + '开通' + q.progName;
  if (!q.can) return { ok: false, reason: 'blocked', cost: q.cost, msg: q.reason };
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) {
    return { ok: false, reason: 'state', cost: q.cost, msg: what + '眼下办不了，钱一分没动。' };
  }
  var cash = _pflowCash();
  if (cash != null && cash < q.cost) {
    return { ok: false, reason: 'cash', cost: q.cost, cash: cash,
      msg: '账上现金只有 ' + _pflowMoney(cash) + '，' + what + '要 ' + _pflowMoney(q.cost) + '，先把现金腾出来再办，一分没动。' };
  }
  var blocked = _pflowGate(q.cost, opts, what);
  if (blocked) return blocked;
  var why = '时段引流：' + q.storeName + '开通' + q.progName + '，接驳牌与联动物料跟上';
  if (!_pflowSpend(q.cost, why, q.storeId)) {
    _pflowGateRollback(opts);
    return { ok: false, reason: 'cash', cost: q.cost, msg: what + '没办成，钱一分没动，稍后再办。' };
  }
  _pflowGateCommit(opts);
  var st = _pflowEnsure();
  st.seq++;
  var prev = st.programs[String(q.storeId)];
  st.programs[String(q.storeId)] = {
    slot: q.slot,
    startDay: (prev && prev.slot === q.slot && q.today <= prev.untilDay) ? prev.startDay : q.today,
    untilDay: q.untilDay, cost: q.cost, fit: q.fit, expiredNotified: 0,
  };
  st.stats.launches++;
  st.stats.costTotal += q.cost;
  var text = what + '开通了：' + q.slotName + '那拨人流往店里招呼，花了 ' + _pflowMoney(q.cost) +
    (q.switching ? '，旧档到今天为止、新档从今天起算' : '') +
    '，管到' + q.untilTxt + '。门口人流平日本来就在来客里，这档引流只多引一小截——' +
    '管期内来客平均约多 ' + q.trafficGainPct + '%（哪天那个时段挤，哪天多得明显；与街坊结伴合起来至多多 6%）。';
  _pflowLog(st, q.today, text);
  return { ok: true, storeId: q.storeId, slot: q.slot, progName: q.progName,
    cost: q.cost, fit: q.fit, untilDay: q.untilDay, untilTxt: q.untilTxt,
    trafficGainPct: q.trafficGainPct,
    msg: '✔ ' + text };
}
/* 日界/懒结算：引流到期提醒一次，重复调不重复记；没动过这
 * 摊事直接返回不落键。 */
function popFlowTick(day) {
  var out = { programsExpired: 0 };
  if (!_pflowHasState()) return out;
  var today = (day == null) ? _pflowDay() : Math.round(_pflowNum(day, 0, 100000, _pflowDay()));
  var st = _pflowEnsure();
  if (!st) return out;
  Object.keys(st.programs).forEach(function (k) {
    var prog = st.programs[k];
    if (today > prog.untilDay && !prog.expiredNotified) {
      prog.expiredNotified = 1;
      out.programsExpired++;
      var store = _pflowStoreById(k);
      _pflowLog(st, prog.untilDay + 1, (store ? String(store.name || '门店') : '门店') +
        '的' + _pflowSlot(prog.slot).progName + '到期了，接驳牌撤下来，多引的那一小截人流回落了；想接着吃这口，再开通一档。');
    }
  });
  return out;
}
/* 一屏读数（只读）：每家营业门店今天的人流构成与引流报价。
 * 不落键。 */
function popFlowView() {
  var today = _pflowDay();
  var st = _pflowPeek();
  var rows = _pflowStores().filter(_pflowOpen).map(function (s) {
    var r = popFlowOf(s, today);
    r.quote = popFlowQuote(s.id);
    r.trafficFactor = popFlowCombinedTrafficFactor(s, today);
    return r;
  }).filter(Boolean);
  rows.sort(function (a, b) { return b.periods[2].share - a.periods[2].share; });
  var stats = st ? st.stats : { launches: 0, costTotal: 0 };
  return {
    today: today, dateTxt: _pflowDate(today), engaged: !!st,
    stores: rows,
    runningCount: rows.filter(function (r) { return r.running; }).length,
    stats: stats,
    log: st ? st.log.slice(0, 6) : [],
  };
}
function popFlowKpis() {
  var v = popFlowView();
  return [
    ['正开通时段引流的店', v.runningCount ? v.runningCount + ' 家' : '还没有'],
    ['今天晚高峰最挤的店', v.stores.length
      ? v.stores[0].storeName + ' · 晚高峰约占全天人流 ' + Math.round(v.stores[0].periods[2].share * 100) + '%'
      : '没有营业门店'],
    ['今天最旺的去向', v.stores.length ? v.stores[0].topDestName : '暂无'],
    ['时段引流已花', v.stats.costTotal ? _pflowMoney(v.stats.costTotal) : '还没花过'],
  ];
}
function popFlowEffect() {
  var v = popFlowView();
  var byStore = {};
  v.stores.forEach(function (r) {
    if (r.running) {
      byStore[String(r.storeId)] = {
        slot: r.prog.slot, trafficDelta: r.trafficDelta,
        trafficFactor: r.trafficFactor,
      };
    }
  });
  return { engaged: v.engaged, running: v.runningCount, byStore: byStore, stats: v.stats };
}

/* 周边人流卡：去向、来法、时段强弱与引流按钮摆在眼前。打开
 * 时先懒结算；没动过这摊事时只看不落键。 */
function popFlowCardHTML() {
  popFlowTick();
  var v = popFlowView();
  var msg = _pflowMsg;
  _pflowMsg = '';
  var kpi = function (label, val, sub) {
    return '<div style="flex:1;min-width:120px"><div style="font-size:11.5px;color:var(--mut);font-weight:700">' + label + '</div>' +
      '<div style="font-size:17px;font-weight:800">' + val + '</div>' +
      '<div style="font-size:11px;color:var(--mut);font-weight:700">' + sub + '</div></div>';
  };
  var pct = function (x) { return Math.round(x * 100) + '%'; };
  var bar = function (label, share, tail) {
    return '<div style="display:flex;align-items:center;gap:8px;font-size:11.5px;font-weight:700;line-height:1.7">' +
      '<span style="min-width:64px">' + _pflowEsc(label) + '</span>' +
      '<span style="flex:1;height:8px;border:1px solid var(--line,#888);border-radius:4px;overflow:hidden" aria-hidden="true">' +
      '<span style="display:block;height:100%;width:' + Math.round(share * 100) + '%;background:var(--acc,#F5C86B)"></span></span>' +
      '<span>' + _pflowEsc(tail) + '</span></div>';
  };
  var rows = v.stores.map(function (r) {
    var head = '<b>' + _pflowEsc(r.storeName) + '</b> <span class="pill">今天' + _pflowEsc(r.dayName) +
      ' · 门口人流多半是去' + _pflowEsc(r.topDestName) + '的</span><br>' +
      '<small style="color:var(--mut)">' + _pflowEsc(r.city) +
      (r.zone ? ' · ' + _pflowEsc(r.zone) : ' · 商圈暂缺') +
      (r.kind ? ' · 本店业态' + _pflowEsc(r.kind) : '') +
      ' · 最合本店的是' + _pflowEsc(r.bestSlotName) + '那拨人' +
      (r.rough ? '（街坊构成粗估）' : '') + '</small>';
    var destBars = r.dests.map(function (d) {
      return bar(d.name, d.share, '约占 ' + pct(d.share));
    }).join('');
    var modeTxt = '<div style="font-size:11.5px;color:var(--mut);font-weight:700;line-height:1.7;margin-top:2px">怎么来：' +
      r.modes.map(function (m) { return _pflowEsc(m.name) + '约' + pct(m.share); }).join(' · ') + '</div>';
    var periodBars = r.periods.map(function (p) {
      return bar(p.name, p.share, '约占全天 ' + pct(p.share) + ' · ' + p.strengthName + '（热闹 ' + p.strength + '）· 与本店契合 ' + Math.round(p.fit * 100) + ' 分');
    }).join('');
    var status = r.running
      ? '<div style="font-size:11.5px;font-weight:700;margin-top:2px">正开通着' + _pflowEsc(r.prog.progName) +
        '，管到' + _pflowEsc(r.prog.untilTxt) + '；今天来客约多 ' +
        (Math.round(r.trafficDelta * 1000) / 10) + '%。</div>'
      : '<div style="font-size:11.5px;color:var(--mut);font-weight:700;margin-top:2px">还没开通时段引流，门口人流照平日来，来客一分不变；最划算的是' +
        _pflowEsc(r.quote.recommendedName) + '。</div>';
    var btnStyle = 'min-height:44px;padding:10px 14px;margin:4px 6px 4px 0;border-radius:10px;border:1px solid var(--line,#888);';
    var btns = r.quote.options.map(function (o) {
      var label = '开通' + o.progName + ' · 花 ' + _pflowMoney(o.cost) +
        ' · 来客约多 ' + o.trafficGainPct + '%';
      if (!r.quote.can) {
        return '<button class="actBtn" disabled aria-pressed="false" style="' + btnStyle + '">✕ ' + _pflowEsc(label) + '</button>';
      }
      var hot = o.slot === r.quote.recommended
        ? 'border:2px solid var(--acc,#F5C86B);font-weight:800;' : '';
      return '<button class="actBtn" data-popflow-open="' + _pflowEsc(String(r.storeId)) + '|' + o.slot +
        '" aria-pressed="false" style="' + btnStyle + hot + '">' + _pflowEsc(label) + '</button>';
    }).join('');
    var whyNot = r.quote.can ? ''
      : '<div style="font-size:11.5px;color:var(--mut);font-weight:700;line-height:1.7">' + _pflowEsc(r.quote.reason) + '</div>';
    return '<div style="padding:10px 0;border-bottom:1px solid var(--line,rgba(128,128,128,.25))">' +
      '<div>' + head + '</div>' + destBars + modeTxt + periodBars + status +
      '<div style="margin-top:6px">' + btns + '</div>' + whyNot + '</div>';
  }).join('');
  return '<div class="miniCard glass" id="popFlowCard" style="margin-bottom:12px"><h4>周边人流</h4>' +
    '<div style="display:flex;gap:12px;flex-wrap:wrap;margin:6px 0">' +
    kpi('正开通时段引流的店', v.runningCount ? v.runningCount + ' 家' : '还没有', '一档管 14 天，到期自动回落') +
    kpi('今天晚高峰最挤的店', v.stores.length ? _pflowEsc(v.stores[0].storeName) : '暂无',
      v.stores.length ? '晚高峰约占全天人流 ' + pct(v.stores[0].periods[2].share) : '有营业门店后摆在这里') +
    kpi('今天最旺的去向', v.stores.length ? _pflowEsc(v.stores[0].topDestName) : '暂无', '工作日上班齐，周末逛街休闲旺') +
    kpi('时段引流已花', v.stats.costTotal ? _pflowMoney(v.stats.costTotal) : '还没花过', '引流只多引一小截，不重复算平日的人流') +
    '</div>' +
    '<div class="cpNote" style="margin:6px 0">门口的人去哪儿、怎么来、哪个时段最挤，看街坊构成，也看日子：工作日早晚通勤潮汐齐、午市上班族出来吃饭，周末上班上学散了、逛街休闲旺，年轻人多的街坊夜宵热闹。门口人流平日本来就在来客里，开通一档时段引流只多引一小截，没开通一分不变。</div>' +
    '<div class="toolRow"><span class="cnt popFlowMsg">' + _pflowEsc(msg) + '</span></div>' +
    (rows || '<div style="font-size:12px;color:var(--mut);font-weight:700">眼下没有营业中的门店，人流的事等门店开起来再办。</div>') +
    (v.log.length ? '<div style="font-size:11.5px;color:var(--mut);font-weight:700;margin-top:8px;line-height:1.7">' +
      v.log.slice(0, 3).map(function (x) { return _pflowEsc(_pflowDate(x.day) + ' · ' + x.text); }).join('<br>') + '</div>' : '') +
    '</div>';
}
function _pflowConfirm(text) {
  try { return typeof confirm === 'function' ? !!confirm(text) : false; } catch (e) { return false; }
}
function popFlowBind(root, rerender) {
  if (!root || !root.querySelectorAll) return;
  var done = function (m) {
    _pflowMsg = m || '';
    if (typeof rerender === 'function') rerender();
  };
  root.querySelectorAll('[data-popflow-open]').forEach(function (b) {
    b.addEventListener('click', function () {
      var parts = String(b.getAttribute('data-popflow-open') || '').split('|');
      var id = parts[0], slotId = parts[1];
      var q = popFlowQuote(id, slotId);
      if (!q.ok || !q.can) { done(q.msg || q.reason); return; }
      if (!_pflowConfirm('给' + q.storeName + '开通' + q.progName + '，花 ' + _pflowMoney(q.cost) +
        '，管到' + q.untilTxt + '，管期内来客平均约多 ' + q.trafficGainPct + '%。确认吗？')) return;
      var run = function (opts) { return popFlowOpenDo(id, slotId, opts); };
      var r = run({});
      if (r && r.needFounderConfirm && _pflowConfirm(r.msg + '\n确认要办吗？')) r = run({ founderConfirmed: true });
      done(r && r.msg);
    });
  });
}
/* 运营管理中心页挂载：把周边人流卡摆到眼前，按钮点完重画。 */
function popFlowMount(el, d) {
  if (!el || (d && d.id !== 'ops') || typeof document === 'undefined' || !document.createElement) return;
  var card = document.createElement('div');
  card.innerHTML = '<div id="popFlowBox"></div>';
  el.insertBefore(card, el.firstChild);
  var box = card.querySelector('#popFlowBox');
  var draw = function () {
    box.innerHTML = popFlowCardHTML();
    popFlowBind(box, draw);
  };
  draw();
}
