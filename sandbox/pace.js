/* ================= 难度与节奏（sandbox/pace.js）v2.52 =================
 * 老板自己定的三件事，全部玩家亲手开关，默认开局零变化：
 *  1) 开局难度三档（轻松 / 标准 / 挑战）：标准就是眼下这样，一分不改。
 *     选档本身什么都不动；只有亲手点「按这个难度重新开始」才算数——
 *     开局现金按档调整，对手下手的轻重、麻烦事来得勤不勤，分别从
 *     paceRivalFactor() / paceEventFactor() 两个出口读（没选、选标准
 *     恒为 1）。本文件不去改对手和事件那边的账，免得同一份影响算两遍。
 *     已经按某档开过局再点确认，只按新旧两档的差额找平，不会叠着套。
 *  2) 日子过得快慢（慢 / 常 / 快 / 极快）：本文件只记老板选的档，
 *     paceSpeedFactor() 给出快慢（常 = 1），时钟那边读这个数走。
 *  3) 区域经理代管：老板开启后，经理每天替老板跑一趟——巡店是真巡
 *     （哪家店状态差记下来）；补货真办：库房里不够用四天的东西，
 *     向对口的供应商下单补到约七天的量（走供应链那边的下单口，
 *     货款按账期挂账、到货真进库房），一天下的单合计不超过
 *     ¥20,000，账上现金不够付这笔货款就不下单并明说，已经在路上
 *     的不重复下；促销排期真办：约每 14 天排一场（走品牌营销那边
 *     的排期口，预算当场真扣），一场预算不超过 ¥20,000，已有促销
 *     在办、风波正盛、推广正停着或现金不够时不硬排并明说。两边的
 *     入口若没接上，如实记「这项还没人接」，不假装办了。代管费按天真扣，
 *     现金不够自动停并明说；老板关掉立即停。每天做了什么、花了多少，
 *     都记在托管日志里。
 * 状态挂 GAME.state.pace，玩家第一次动手才落键；只读与渲染不落键、
 * 不动现金；旧档没有这个键照常读（paceRestore 自愈残缺字段）。
 * 日界推进走 paceV252Tick(day)，幂等；没这个键时直接返回、零变化。
 * 界面文案只写游戏世界里的事（难度、快慢、经理代管），不写实现说法。
 * 加载位置建议：store.js 之后即可，其余全守卫。
 */

/* ---- 难度三档：开局现金、对手机灵程度、麻烦事频率（标准恒为 1） ---- */
var PACE_PARAMS = {
  easy:     { id: 'easy',     label: '轻松', cashFactor: 1.5, rivalFactor: 0.8,  eventFactor: 0.7,
    desc: '开局手头宽裕些，对手下手轻，麻烦事也来得少，慢慢把店做起来。' },
  standard: { id: 'standard', label: '标准', cashFactor: 1,   rivalFactor: 1,    eventFactor: 1,
    desc: '就是眼下这样，不多不少，靠真本事把生意做大。' },
  hard:     { id: 'hard',     label: '挑战', cashFactor: 0.7, rivalFactor: 1.25, eventFactor: 1.4,
    desc: '开局手头紧，对手盯得死，麻烦事一茬接一茬，熬过去就是本事。' }
};
/* ---- 日子快慢四档（常 = 1） ---- */
var PACE_SPEEDS = [
  { id: 'slow',   label: '慢',   factor: 0.5 },
  { id: 'normal', label: '常',   factor: 1 },
  { id: 'fast',   label: '快',   factor: 2 },
  { id: 'turbo',  label: '极快', factor: 4 }
];
/* ---- 区域经理代管：每天的服务费、能替老板管的事、日志留多少条 ---- */
var PACE_DELEGATE_FEE = 800;
var PACE_SCOPES = [
  { id: 'restock', label: '补货提醒处理' },
  { id: 'patrol',  label: '日常巡店' },
  { id: 'promo',   label: '促销排期' }
];
var PACE_LOG_CAP = 60;
/* ---- v2.54 托管日志分类：补货 / 巡店 / 促销 / 费用 / 其他。
 * 新条目落 kind（主类）与 kinds（这条涵盖的全部类，如一天的代管
 * 日志同时有费用与各范围的事）；旧条目没有这两个字段，按文字认
 * 类（paceLogKinds），认不出的归「其他」，不改旧条目本身。
 * 筛选状态只记在本次打开期间（_paceLogFilter），不进存档：读档
 * 后回到「全部」，筛选本身只读渲染、不落键、不动现金。 ---- */
var PACE_LOG_KINDS = [
  { id: 'all', label: '全部' },
  { id: 'restock', label: '补货' },
  { id: 'patrol', label: '巡店' },
  { id: 'promo', label: '促销' },
  { id: 'fee', label: '费用' },
  { id: 'other', label: '其他' }
];
var _paceLogFilter = 'all';
/* 上屏日子写年月日；日期函数不在场时按开局日子现算，不裸报天数。 */
function _paceDateTxt(day) {
  try { if (typeof fmtDate === 'function') return fmtDate(day); } catch (e) {}
  var dt = new Date(2026, 4, 4 + (Math.floor(day) - 1));
  return dt.getFullYear() + '年' + (dt.getMonth() + 1) + '月' + dt.getDate() + '日';
}
function _paceLogKindDef(id) {
  for (var i = 0; i < PACE_LOG_KINDS.length; i++) if (PACE_LOG_KINDS[i].id === id) return PACE_LOG_KINDS[i];
  return null;
}
/* 一条日志属于哪几类：先认条目自带的 kinds/kind；旧条目按文字认。 */
function paceLogKinds(entry) {
  if (!entry || typeof entry !== 'object') return ['other'];
  var known = function (id) { return id && id !== 'all' && !!_paceLogKindDef(id); };
  var kinds = [];
  if (Array.isArray(entry.kinds)) entry.kinds.forEach(function (id) {
    if (known(id) && kinds.indexOf(id) < 0) kinds.push(id);
  });
  if (known(entry.kind) && kinds.indexOf(entry.kind) < 0) kinds.unshift(entry.kind);
  if (kinds.length) return kinds;
  var t = String(entry.text || '');
  if (/补货|库房|订了|下单|供应商/.test(t)) kinds.push('restock');
  if (/巡了|巡店/.test(t)) kinds.push('patrol');
  if (/促销/.test(t)) kinds.push('promo');
  if (/代管费|服务费/.test(t)) kinds.push('fee');
  return kinds.length ? kinds : ['other'];
}
/* 按类筛日志（只读：不落键、不改条目、不动现金）。 */
function paceLogFiltered(filter) {
  var f = _paceLogKindDef(filter) ? filter : _paceLogFilter;
  var p = _pacePeek();
  var log = (p && Array.isArray(p.log)) ? p.log : [];
  if (f === 'all') return log.slice();
  return log.filter(function (e) { return paceLogKinds(e).indexOf(f) >= 0; });
}
function paceLogFilter() { return _paceLogFilter; }
/* 点筛选：只记本次打开期间看哪一类，不进存档、不落 pace 键。 */
function paceSetLogFilter(id) {
  if (!_paceLogKindDef(id)) return { ok: false, reason: '没有这一类日志。' };
  _paceLogFilter = id;
  _paceBump();
  return { ok: true, filter: id, count: paceLogFiltered(id).length };
}
/* ---- 代管真办的规矩：补货补到约七天的量、单日封顶；促销约每 14 天
 * 一场、单场预算封顶。经理只在这两条线里面花钱，超了就明说不办。 ---- */
var PACE_RESTOCK_LOW_DAYS = 4;    // 不够用四天算快见底，要补
var PACE_RESTOCK_TARGET_DAYS = 7; // 一次补到约七天的量
var PACE_RESTOCK_DAY_CAP = 20000; // 一天补货下的单合计不超过这个数
var PACE_PROMO_EVERY_DAYS = 14;   // 约每 14 天排一场促销
var PACE_PROMO_BUDGET_CAP = 20000; // 一场促销预算不超过这个数

function _paceState() {
  try { return (typeof GAME !== 'undefined' && GAME && GAME.state) ? GAME.state : null; } catch (e) { return null; }
}
function _paceDay() { var st = _paceState(); return (st && st.time && typeof st.time.day === 'number') ? st.time.day : 0; }
function _paceNum(v) { return (typeof v === 'number' && isFinite(v)) ? v : null; }
function _paceMoney(yuan) {
  if (yuan == null) return '暂无';
  var n = Math.round(yuan);
  return (n < 0 ? '-¥' : '¥') + Math.abs(n).toLocaleString('en-US');
}
function _paceEsc(s) {
  return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
function _paceDiff(id) { return (id && PACE_PARAMS[id]) ? PACE_PARAMS[id] : null; }
function _paceSpeedDef(id) {
  for (var i = 0; i < PACE_SPEEDS.length; i++) if (PACE_SPEEDS[i].id === id) return PACE_SPEEDS[i];
  return null;
}
function _paceCash() { var st = _paceState(); return st && st.money ? _paceNum(st.money.cash) : null; }
/* 真扣 / 真补：走公司总账，办不动返回 false、什么都不改。 */
function _paceSpend(amount, why) {
  amount = Math.round(+amount || 0);
  if (amount <= 0) return true;
  try {
    if (typeof GAME !== 'undefined' && GAME && GAME.mut && GAME.mut.money && typeof GAME.mut.money.spend === 'function') {
      return !!GAME.mut.money.spend(amount, why, { acct: 'misc', bizRef: { type: 'pace' }, memo: why });
    }
  } catch (e) {}
  return false;
}
function _paceEarn(amount, why) {
  amount = Math.round(+amount || 0);
  if (amount <= 0) return true;
  try {
    if (typeof GAME !== 'undefined' && GAME && GAME.mut && GAME.mut.money && typeof GAME.mut.money.earn === 'function') {
      return !!GAME.mut.money.earn(amount, why, { acct: 'misc', bizRef: { type: 'pace' }, memo: why });
    }
  } catch (e) {}
  return false;
}
function _paceBump() { try { if (typeof GAME !== 'undefined' && GAME && GAME._bump) GAME._bump(); } catch (e) {} }

/* 只读现有状态（不落键）；动手时才 _paceEnsure 落键。 */
function _pacePeek() {
  var st = _paceState();
  return (st && st.pace && typeof st.pace === 'object' && !Array.isArray(st.pace)) ? st.pace : null;
}
function _paceDefaultScopes() { return { restock: true, patrol: true, promo: true }; }
function _paceEnsure() {
  var st = _paceState();
  if (!st) return null;
  if (!st.pace || typeof st.pace !== 'object' || Array.isArray(st.pace)) {
    st.pace = { difficulty: 'standard', pendingDifficulty: null, startedDay: null,
      speed: 'normal',
      delegate: { on: false, scopes: _paceDefaultScopes(), sinceDay: null, stoppedReason: '' },
      log: [], lastDay: _paceDay(), lastTickDay: _paceDay(), seq: 0 };
  }
  _paceHeal(st.pace);
  return st.pace;
}
/* 自愈残缺字段（原地修，不新建键）。 */
function _paceHeal(p) {
  if (!_paceDiff(p.difficulty)) p.difficulty = 'standard';
  if (p.pendingDifficulty != null && !_paceDiff(p.pendingDifficulty)) p.pendingDifficulty = null;
  if (_paceNum(p.startedDay) == null) p.startedDay = null;
  if (!_paceSpeedDef(p.speed)) p.speed = 'normal';
  if (!p.delegate || typeof p.delegate !== 'object' || Array.isArray(p.delegate)) {
    p.delegate = { on: false, scopes: _paceDefaultScopes(), sinceDay: null, stoppedReason: '' };
  }
  var d = p.delegate;
  d.on = !!d.on;
  if (!d.scopes || typeof d.scopes !== 'object' || Array.isArray(d.scopes)) d.scopes = _paceDefaultScopes();
  for (var i = 0; i < PACE_SCOPES.length; i++) d.scopes[PACE_SCOPES[i].id] = !!d.scopes[PACE_SCOPES[i].id];
  if (_paceNum(d.sinceDay) == null) d.sinceDay = null;
  if (_paceNum(d.lastPromoDay) == null) d.lastPromoDay = null; /* 上回代管排促销的日子，老档没有就当没排过 */
  if (typeof d.stoppedReason !== 'string') d.stoppedReason = '';
  if (!Array.isArray(p.log)) p.log = [];
  p.log = p.log.filter(function (e) { return e && typeof e === 'object' && typeof e.text === 'string'; });
  /* v2.54 日志分类字段自愈：认得的留下，乱写的剔掉（旧条目没有
   * 这两个字段照常读，按文字认类，不强行补写）。 */
  p.log.forEach(function (e) {
    if (e.kind != null && (e.kind === 'all' || !_paceLogKindDef(e.kind))) delete e.kind;
    if (e.kinds != null) {
      if (!Array.isArray(e.kinds)) delete e.kinds;
      else {
        e.kinds = e.kinds.filter(function (id, idx) {
          return id !== 'all' && !!_paceLogKindDef(id) && e.kinds.indexOf(id) === idx;
        });
        if (!e.kinds.length) delete e.kinds;
      }
    }
  });
  if (p.log.length > PACE_LOG_CAP) p.log = p.log.slice(p.log.length - PACE_LOG_CAP);
  if (_paceNum(p.lastDay) == null) p.lastDay = _paceDay();
  if (_paceNum(p.lastTickDay) == null) p.lastTickDay = _paceDay();
  if (_paceNum(p.seq) == null) p.seq = 0;
  return p;
}
function paceRestore() {
  var p = _pacePeek();
  if (!p) return false; /* 没这个键就不落键，开局样子照旧 */
  _paceHeal(p);
  return true;
}
function _paceLog(p, day, text, cost, kinds) {
  p.seq += 1;
  var list = (Array.isArray(kinds) ? kinds : [kinds]).filter(function (id) {
    return id && id !== 'all' && !!_paceLogKindDef(id);
  });
  if (!list.length) list = ['other'];
  p.log.push({ id: 'pace' + p.seq, day: day, text: text, cost: Math.round(+cost || 0),
    kind: list[0], kinds: list });
  if (p.log.length > PACE_LOG_CAP) p.log.splice(0, p.log.length - PACE_LOG_CAP);
}

/* ================= 难度：选档不动钱，确认重开才算数 ================= */
/* 当前生效的档（没选过、没确认过，都是标准）。 */
function paceDifficulty() {
  var p = _pacePeek();
  return (p && _paceDiff(p.difficulty)) ? p.difficulty : 'standard';
}
/* 老板刚点选、还没确认重开的档（没点选返回 null）。 */
function pacePendingDifficulty() {
  var p = _pacePeek();
  return (p && _paceDiff(p.pendingDifficulty)) ? p.pendingDifficulty : null;
}
/* 对手下手轻重 / 麻烦事频率的出口：没确认、标准档恒为 1。 */
function paceRivalFactor() {
  var d = _paceDiff(paceDifficulty());
  return d ? d.rivalFactor : 1;
}
function paceEventFactor() {
  var d = _paceDiff(paceDifficulty());
  return d ? d.eventFactor : 1;
}
/* 点选一档：只记下意向，现金一分不动，也不算开局。 */
function paceSelectDifficulty(id) {
  var d = _paceDiff(id);
  if (!d) return { ok: false, reason: '没有这一档难度。' };
  var p = _paceEnsure();
  if (!p) return { ok: false, reason: '眼下还定不了难度。' };
  p.pendingDifficulty = id;
  p.lastDay = _paceDay();
  _paceBump();
  return { ok: true, difficulty: id, pending: true,
    text: '先记下了：' + d.label + '。还没真正换——点「按这个难度重新开始」才算数，眼下现金一分没动。' };
}
/* 确认按选好的档重新开始：开局现金按档找平。
 * 第一次确认按该档调整；之后再确认同一档什么都不动（防叠加），
 * 换另一档只补新旧两档之间的差额。 */
function paceConfirmRestart() {
  var p = _paceEnsure();
  if (!p) return { ok: false, reason: '眼下还开不了新局。' };
  var targetId = _paceDiff(p.pendingDifficulty) ? p.pendingDifficulty : p.difficulty;
  var target = _paceDiff(targetId), current = _paceDiff(p.difficulty);
  if (p.startedDay != null && targetId === p.difficulty) {
    p.pendingDifficulty = null;
    return { ok: false, already: true, difficulty: targetId,
      reason: '已经是按「' + target.label + '」开的局了，不会再叠一层。' };
  }
  var cash = _paceCash();
  if (cash == null) return { ok: false, reason: '账上现金读不到，先不开新局。' };
  /* 以标准档的开局现金为底：目标现金 = 现金 ÷ 现档倍数 × 目标倍数 */
  var base = p.startedDay == null ? cash : cash / current.cashFactor;
  var want = Math.round(base * target.cashFactor);
  var delta = want - cash;
  if (delta > 0 && !_paceEarn(delta, '按「' + target.label + '」难度开局，现金补足')) {
    return { ok: false, reason: '现金没补上，新局先不开。' };
  }
  if (delta < 0 && !_paceSpend(-delta, '按「' + target.label + '」难度开局，现金收紧')) {
    return { ok: false, reason: '现金没收紧成，新局先不开。' };
  }
  p.difficulty = targetId;
  p.pendingDifficulty = null;
  p.startedDay = _paceDay();
  p.lastDay = _paceDay();
  _paceLog(p, _paceDay(), '按「' + target.label + '」难度重新开始，开局现金' +
    (delta === 0 ? '不变，还是 ' + _paceMoney(want) : '调到 ' + _paceMoney(want)) + '。', 0);
  _paceBump();
  return { ok: true, difficulty: targetId, cash: want, delta: delta,
    text: '好，按「' + target.label + '」重新开始，开局现金 ' + _paceMoney(want) + '。' };
}

/* ================= 日子快慢 ================= */
function paceSpeed() {
  var p = _pacePeek();
  return (p && _paceSpeedDef(p.speed)) ? p.speed : 'normal';
}
function paceSpeedFactor() {
  var s = _paceSpeedDef(paceSpeed());
  return s ? s.factor : 1;
}
function paceSetSpeed(id) {
  var s = _paceSpeedDef(id);
  if (!s) return { ok: false, reason: '没有这一档快慢。' };
  var p = _paceEnsure();
  if (!p) return { ok: false, reason: '眼下还调不了快慢。' };
  p.speed = id;
  p.lastDay = _paceDay();
  _paceBump();
  return { ok: true, speed: id, factor: s.factor, text: '日子改成「' + s.label + '」了。' };
}

/* ================= 区域经理代管 ================= */
function paceDelegateOn() {
  var p = _pacePeek();
  return !!(p && p.delegate && p.delegate.on);
}
function paceSetDelegateScope(scopeId, on) {
  var known = false;
  for (var i = 0; i < PACE_SCOPES.length; i++) if (PACE_SCOPES[i].id === scopeId) known = true;
  if (!known) return { ok: false, reason: '没有这件可代管的事。' };
  var p = _paceEnsure();
  if (!p) return { ok: false, reason: '眼下还定不了代管的范围。' };
  p.delegate.scopes[scopeId] = !!on;
  p.lastDay = _paceDay();
  _paceBump();
  return { ok: true, scope: scopeId, on: !!on };
}
function paceStartDelegate() {
  var p = _paceEnsure();
  if (!p) return { ok: false, reason: '眼下还请不了区域经理。' };
  if (p.delegate.on) return { ok: false, already: true, reason: '区域经理已经在代管了。' };
  p.delegate.on = true;
  p.delegate.sinceDay = _paceDay();
  p.delegate.stoppedReason = '';
  p.lastTickDay = Math.max(p.lastTickDay, _paceDay()); /* 从明天起算，不补扣过去的日子 */
  p.lastDay = _paceDay();
  _paceLog(p, _paceDay(), '区域经理接手代管，每天服务费 ' + _paceMoney(PACE_DELEGATE_FEE) + '，从明天起按天扣。', 0);
  _paceBump();
  return { ok: true, feePerDay: PACE_DELEGATE_FEE,
    text: '区域经理接手了，每天 ' + _paceMoney(PACE_DELEGATE_FEE) + '，从明天起按天扣。' };
}
function paceStopDelegate() {
  var p = _pacePeek();
  if (!p || !p.delegate || !p.delegate.on) return { ok: false, reason: '区域经理眼下没在代管。' };
  p.delegate.on = false;
  p.delegate.stoppedReason = '老板亲手关的';
  p.lastDay = _paceDay();
  _paceLog(p, _paceDay(), '老板把代管关了，区域经理停下，往后不再扣服务费。', 0);
  _paceBump();
  return { ok: true, text: '代管关了，往后不再扣服务费。' };
}
/* ---- 代管真办：补货走供应链的下单口、促销走品牌营销的排期口，
 * 都是只读调用别人家的入口，本文件不另造一套账。入口没接上时
 * 如实记「这项还没人接」。每项返回 { text, cost }：cost 是这项
 * 今天定下来的钱（补货是货款，账期到了才从现金里付；促销预算
 * 当场付清），并进当天托管日志的「花了多少」。 ---- */
function _paceMut(path) {
  try {
    var parts = path.split('.'), obj = (typeof GAME !== 'undefined') ? GAME : null;
    for (var i = 0; i < parts.length && obj; i++) obj = obj[parts[i]];
    return (typeof obj === 'function') ? obj : null;
  } catch (e) { return null; }
}
function _paceParseQty(v) {
  if (typeof v === 'number' && isFinite(v)) return v;
  var m = String(v == null ? '' : v).match(/[\d,]+(?:\.\d+)?/);
  return m ? +m[0].replace(/,/g, '') : null;
}
function _paceQtyUnit(v) {
  var m = String(v == null ? '' : v).replace(/^[\d,]+(?:\.\d+)?/, '').trim();
  return m || '';
}
/* 库房现况：行是 [名字, 现有量, 一天用多少, 还够几天, 状态]，
 * 也认对象行（qty / daily / min）。只读，不改库房。 */
function _paceInvRows() {
  var st = _paceState();
  var items = (st && st.inventory && Array.isArray(st.inventory.items)) ? st.inventory.items : null;
  if (!items) return null;
  var rows = [];
  items.forEach(function (it) {
    if (Array.isArray(it) && it[0]) {
      var qty = _paceParseQty(it[1]), daily = _paceParseQty(it[2]);
      var days = _paceNum(it[3]);
      if (days == null && qty != null && daily > 0) days = qty / daily;
      rows.push({ name: String(it[0]), qty: qty, daily: daily, days: days,
        unit: _paceQtyUnit(it[1]), status: String(it[4] || '') });
    } else if (it && typeof it === 'object' && (it.name || it.inv)) {
      var q2 = _paceNum(it.qty) != null ? it.qty : _paceNum(it.stock);
      var d2 = _paceNum(it.daily);
      var min2 = _paceNum(it.min) != null ? it.min : _paceNum(it.safeStock);
      rows.push({ name: String(it.name || it.inv), qty: q2, daily: d2, min: min2,
        days: (q2 != null && d2 > 0) ? q2 / d2 : null, unit: String(it.unit || ''), status: '' });
    }
  });
  return rows;
}
function _paceIsLow(row) {
  if (row.days != null) return row.days < PACE_RESTOCK_LOW_DAYS;
  if (row.qty != null && row.min != null) return row.qty < row.min;
  return row.status === '告急' || row.status === '偏低';
}
/* 对口的供应商名册：读供应链那边的现成名册；那边还没开过张时
 * 请它把名册摆出来（它自己的懒种子），本文件不另抄一份名单。 */
function _paceSuppliers() {
  var st = _paceState();
  var list = (st && st.kitchen && Array.isArray(st.kitchen.suppliers)) ? st.kitchen.suppliers : null;
  if ((!list || !list.length) && typeof kitchenState === 'function') {
    try { var ks = kitchenState(); if (ks && Array.isArray(ks.suppliers)) list = ks.suppliers; } catch (e) {}
  }
  return list || [];
}
function _paceInTransit(inv) {
  var st = _paceState();
  var ds = (st && st.kitchen && st.kitchen.supply && Array.isArray(st.kitchen.supply.deliveries))
    ? st.kitchen.supply.deliveries : [];
  return ds.some(function (d) { return d && d.inv === inv && d.state === '在途'; });
}
/* 下单前先问清到手价，好算现金够不够、超没超单日封顶；
 * 问不到价就不下单，不蒙着花钱。 */
function _paceUnitPrice(sup) {
  try {
    if (typeof kitchenSupplyUnitPrice === 'function') {
      var p = kitchenSupplyUnitPrice(sup);
      if (p > 0) return p;
    }
  } catch (e) {}
  try {
    if (typeof dishInvUnitPrice === 'function') {
      var p2 = dishInvUnitPrice(sup.inv, _paceDay());
      if (p2 > 0) return p2;
    }
  } catch (e) {}
  return null;
}
function _paceDoRestock() {
  var rows = _paceInvRows();
  var low = rows ? rows.filter(_paceIsLow) : [];
  var placeOrder = _paceMut('mut.kitchen.placeOrder');
  if (!placeOrder) {
    if (low.length) return { text: '库房里有 ' + low.length + ' 样东西快见底，补货这项还没人接，等老板拿主意。', cost: 0 };
    if (rows && rows.length) return { text: '库房看过了，眼下没有快见底的东西。', cost: 0 };
    return { text: '补货提醒这项还没人接，经理没敢乱下单。', cost: 0 };
  }
  if (!rows || !rows.length) return { text: '库房里眼下没记着东西，经理没敢乱下单。', cost: 0 };
  if (!low.length) return { text: '库房看过了，眼下没有快见底的东西，不用补。', cost: 0 };
  low.sort(function (a, b) { return (a.days == null ? 99 : a.days) - (b.days == null ? 99 : b.days); });
  var suppliers = _paceSuppliers();
  var notes = [], spent = 0, committed = 0;
  for (var i = 0; i < low.length; i++) {
    var row = low[i];
    var sup = null;
    for (var j = 0; j < suppliers.length; j++) {
      if (suppliers[j] && suppliers[j].inv === row.name) { sup = suppliers[j]; break; }
    }
    if (!sup) {
      notes.push(row.name + '快见底，可眼下没有对口的供应商，经理没敢乱下单，等老板拿主意。');
      continue;
    }
    if (_paceInTransit(row.name)) {
      notes.push(row.name + '已经在路上了，这回不重复下单。');
      continue;
    }
    var target = row.daily > 0 ? row.daily * PACE_RESTOCK_TARGET_DAYS
      : (row.min != null ? row.min * 3 : null);
    var need = (target != null && row.qty != null) ? Math.ceil(target - row.qty) : null;
    if (!(need > 0)) {
      notes.push(row.name + '快见底，可一天用多少没记清，经理没敢乱下单。');
      continue;
    }
    var unit = _paceUnitPrice(sup);
    if (!(unit > 0)) {
      notes.push(row.name + '快见底，可今天问不到价，经理没敢乱下单。');
      continue;
    }
    var qty = need, amount = Math.round(unit * qty);
    var room = PACE_RESTOCK_DAY_CAP - spent;
    if (amount > room) {
      qty = Math.floor(room / unit);
      amount = Math.round(unit * qty);
      if (!(qty > 0) || (row.daily > 0 && qty < row.daily)) {
        notes.push(row.name + '也快见底，可今天补货已经下到 ' + _paceMoney(PACE_RESTOCK_DAY_CAP) +
          ' 的上限了，剩下的明天再补。');
        continue;
      }
    }
    var cash = _paceCash();
    if (cash == null || cash - committed < amount) {
      notes.push(row.name + '快见底，补 ' + qty + (row.unit || '') + ' 要 ' + _paceMoney(amount) +
        '，账上现金不够付这笔货款，今天先不下单，等现金宽裕了再补。');
      continue;
    }
    var r = null;
    try { r = placeOrder(sup.id, qty); } catch (e) { r = null; }
    if (!r || !r.ok || !r.order) {
      notes.push(row.name + '的单没下成：' + ((r && r.reason) ? r.reason : '供应商那边没接') + '。');
      continue;
    }
    var o = r.order;
    spent += o.amount || amount;
    committed += o.amount || amount;
    notes.push('向' + (o.supName || sup.name) + '订了 ' + o.qty + (row.unit || '') + row.name +
      '，货款 ' + _paceMoney(o.amount) +
      (o.termsDays > 0 ? '，' + o.termsDays + ' 天账期，到期从账上付' : '，现款已付') +
      '，' + _paceDateTxt(o.arriveDay) + '到货进库房。');
  }
  return { text: notes.join(''), cost: spent };
}
function _paceDoPatrol() {
  var st = _paceState();
  var list = (st && st.stores && Array.isArray(st.stores.list)) ? st.stores.list.filter(function (s) { return s && typeof s === 'object'; }) : [];
  if (!list.length) return { text: '巡店这项还没人接——眼下还没有开着的店可巡。', cost: 0 };
  var weak = list.filter(function (s) { var h = _paceNum(s.health); return h != null && h < 60; });
  if (weak.length) {
    var names = weak.slice(0, 3).map(function (s) { return s.name || '一家店'; }).join('、');
    return { text: '巡了 ' + list.length + ' 家店，' + names + (weak.length > 3 ? ' 等 ' + weak.length + ' 家' : '') + '状态不太好，记下来等老板看。', cost: 0 };
  }
  return { text: '巡了 ' + list.length + ' 家店，都还稳当。', cost: 0 };
}
/* 眼下有没有已经排上、还没办完的促销（只读品牌营销那边的排期）。 */
function _paceRunningPromo(day) {
  var st = _paceState();
  var promos = (st && st.abtest && st.abtest.brand && Array.isArray(st.abtest.brand.promos))
    ? st.abtest.brand.promos : [];
  for (var i = 0; i < promos.length; i++) {
    var x = promos[i];
    if (x && x.status === '进行中' && (x.endDay == null || x.endDay >= day)) return x;
  }
  return null;
}
function _pacePromoPaused() {
  var st = _paceState();
  return !!(st && st.abtest && st.abtest.brand && st.abtest.brand.pausedAll);
}
/* 风波正盛时不排促销：有进行中且已传开的风波就避开（只读现况）。 */
function _paceStormOn() {
  var st = _paceState();
  var active = (st && st.crisis && Array.isArray(st.crisis.active)) ? st.crisis.active : [];
  return active.some(function (c) { return c && c.state === '进行中' && (c.level || 0) >= 2; });
}
function _paceDoPromo(p, day) {
  var book = _paceMut('mut.brand.bookPromo');
  var preview = _paceMut('mut.brand.promoPreview');
  if (!book || !preview) return { text: '促销排期这项还没人接，经理没敢自己定。', cost: 0 };
  var running = _paceRunningPromo(day);
  if (running) {
    return { text: '「' + (running.name || '促销') + '」已经排上了，这回不叠着办，等这一场办完再排下一场。', cost: 0 };
  }
  if (_pacePromoPaused()) return { text: '推广正停着，促销这回不排，等风波过去再说。', cost: 0 };
  if (_paceStormOn()) return { text: '眼下风波正盛，促销先不排，免得客人看着别扭，等平息了再办。', cost: 0 };
  var last = p && p.delegate ? p.delegate.lastPromoDay : null;
  if (last != null && day - last < PACE_PROMO_EVERY_DAYS) {
    return { text: '促销上一场是' + _paceDateTxt(last) + '排的，还没到排下一场的时候（约每 ' +
      PACE_PROMO_EVERY_DAYS + ' 天一场）。', cost: 0 };
  }
  /* 先省着办、预算封顶内挑一场：七天的不行就三天，现金不够也不硬排。 */
  var tries = [
    { kind: 'setMeal', days: 7 }, { kind: 'memberDay', days: 7 },
    { kind: 'setMeal', days: 3 }, { kind: 'memberDay', days: 3 }
  ];
  var firstReason = '', overCap = false;
  for (var i = 0; i < tries.length; i++) {
    var opts = { days: tries[i].days, startOffset: 1, tier: 'lean' };
    var pre = null;
    try { pre = preview(tries[i].kind, opts); } catch (e) { pre = null; }
    if (!pre) continue;
    if (!pre.ok) { if (!firstReason) firstReason = pre.reason || ''; continue; }
    if (pre.cost > PACE_PROMO_BUDGET_CAP) { overCap = true; continue; }
    var r = null;
    try { r = book(tries[i].kind, opts); } catch (e) { r = null; }
    if (!r || !r.ok || !r.promo) {
      return { text: '促销这回没排成：' + ((r && r.reason) ? r.reason : '品牌那边没接') + '，经理没敢硬排。', cost: 0 };
    }
    if (p && p.delegate) p.delegate.lastPromoDay = day;
    return { text: '排上了「' + r.promo.name + '」：' + _paceDateTxt(r.promo.startDay) + '开始办 ' +
      r.promo.days + ' 天，预算 ' + _paceMoney(r.cost) + ' 已付清。', cost: r.cost || 0 };
  }
  if (overCap && !firstReason) {
    return { text: '促销这回没排：省着办一场也要超过 ' + _paceMoney(PACE_PROMO_BUDGET_CAP) +
      ' 的预算上限，经理没敢超着花。', cost: 0 };
  }
  return { text: '促销这回没排：' + (firstReason || '眼下条件不合适') + '经理没敢硬排。', cost: 0 };
}
var _PACE_SCOPE_DO = { restock: _paceDoRestock, patrol: _paceDoPatrol, promo: _paceDoPromo };

/* 日界推进：代管按天扣费办事。同一天重复调不重复扣（幂等）；
 * 现金不够付当天服务费就自动停托管并明说，那天不办事、不扣钱。 */
function paceV252Tick(day) {
  var p = _pacePeek();
  if (!p) return { ok: true, changed: false }; /* 没动过就零变化 */
  _paceHeal(p);
  var target = _paceNum(day) != null ? Math.floor(day) : _paceDay();
  if (target > 36500) target = 36500; /* v3.29 B 组：与存档天数同界 */
  if (target <= p.lastTickDay) return { ok: true, changed: false };
  /* v3.29 B 组：补跑窗封顶 370 天（与资本域同口径）。毒档把
   * lastTickDay 写到一万天前时逐日补跑会真扣一万天服务费；
   * 窗外的日子不补扣、不办事，直接对齐到窗边。 */
  if (target - p.lastTickDay > 370) p.lastTickDay = target - 370;
  var charged = 0, stopped = false;
  while (p.lastTickDay < target) {
    var d = p.lastTickDay + 1;
    if (!p.delegate.on) { p.lastTickDay = d; continue; }
    var cash = _paceCash();
    if (cash == null || cash < PACE_DELEGATE_FEE) {
      p.delegate.on = false;
      p.delegate.stoppedReason = '现金不够付代管费，自动停了';
      _paceLog(p, d, '账上现金不够付区域经理的代管费（每天 ' + _paceMoney(PACE_DELEGATE_FEE) +
        '），代管自动停了。等现金宽裕了，老板再亲手开。', 0, 'fee');
      stopped = true;
      p.lastTickDay = d;
      break;
    }
    if (!_paceSpend(PACE_DELEGATE_FEE, '区域经理代管服务费')) {
      p.delegate.on = false;
      p.delegate.stoppedReason = '代管费没扣成，自动停了';
      _paceLog(p, d, '区域经理的代管费没扣成，代管先停了，等老板看看账。', 0, 'fee');
      stopped = true;
      p.lastTickDay = d;
      break;
    }
    charged += PACE_DELEGATE_FEE;
    var notes = [], dayCost = PACE_DELEGATE_FEE, dayKinds = ['fee'];
    for (var i = 0; i < PACE_SCOPES.length; i++) {
      var sc = PACE_SCOPES[i];
      if (!p.delegate.scopes[sc.id]) continue;
      var done = _PACE_SCOPE_DO[sc.id](p, d);
      notes.push(done.text);
      dayCost += done.cost || 0;
      dayKinds.push(sc.id); /* 这条日志涵盖费用与今天管的每一件事，筛选时哪类都找得到 */
    }
    _paceLog(p, d, '区域经理代管一天（服务费 ' + _paceMoney(PACE_DELEGATE_FEE) + '）：' +
      (notes.length ? notes.join('') : '老板没圈定要管的事，今天就守着。'), dayCost, dayKinds);
    p.lastTickDay = d;
  }
  if (target > p.lastTickDay) p.lastTickDay = target;
  p.lastDay = Math.max(p.lastDay, target);
  if (charged || stopped) _paceBump();
  return { ok: true, changed: !!(charged || stopped), charged: charged, stopped: stopped };
}

/* ================= 界面 ================= */
/* v3.21 B 组：按钮直调全局绕过了卡片挂载处的失败提示包装，
 * 已按这档开局再确认、代管已开再点都像没点中。按钮统一
 * 走这里：办不成把原因当场说给老板听。 */
function paceBtnClick(act, a, b) {
  var fn = { selectDifficulty: paceSelectDifficulty, confirmRestart: paceConfirmRestart,
    setSpeed: paceSetSpeed, startDelegate: paceStartDelegate,
    stopDelegate: paceStopDelegate, setDelegateScope: paceSetDelegateScope,
    setLogFilter: paceSetLogFilter }[act];
  if (!fn) return { ok: false, reason: '这一项眼下定不了。' };
  var r = fn(a, b);
  if (r && r.ok === false && r.reason && typeof toastMsg === 'function') {
    try { toastMsg('⚠ ' + r.reason); } catch (e) {}
  }
  return r;
}
function paceHTML() {
  var p = _pacePeek();
  var cur = paceDifficulty(), pending = pacePendingDifficulty();
  var speed = paceSpeed();
  var del = (p && p.delegate) ? p.delegate : { on: false, scopes: _paceDefaultScopes(), stoppedReason: '' };
  var h = '<div class="pace-card">';
  h += '<h3>难度与节奏</h3>';
  h += '<p>这一局想多难、日子过得多快、忙不过来时谁替你盯着，都在这里定。</p>';

  h += '<h4>开局难度</h4>';
  h += '<p>眼下这一局是「' + _paceEsc(PACE_PARAMS[cur].label) + '」。' +
    (pending && pending !== cur ? '你刚点了「' + _paceEsc(PACE_PARAMS[pending].label) + '」，还没真正换。' : '') + '</p>';
  ['easy', 'standard', 'hard'].forEach(function (id) {
    var d = PACE_PARAMS[id];
    var mark = pending === id ? '（已点选）' : (cur === id ? '（眼下这一局）' : '');
    h += '<div><button onclick="paceBtnClick(\'selectDifficulty\',\'' + id + '\')">' + _paceEsc(d.label) + mark + '</button> ' +
      _paceEsc(d.desc) + '</div>';
  });
  h += '<p><button onclick="paceBtnClick(\'confirmRestart\')">按这个难度重新开始</button> ' +
    '点选不算数，点了这个才按新难度开局，开局现金也跟着调。</p>';

  h += '<h4>日子快慢</h4><p>';
  PACE_SPEEDS.forEach(function (s) {
    h += '<button onclick="paceBtnClick(\'setSpeed\',\'' + s.id + '\')">' + _paceEsc(s.label) +
      (speed === s.id ? '（眼下）' : '') + '</button> ';
  });
  h += '</p>';

  h += '<h4>区域经理代管</h4>';
  if (del.on) {
    h += '<p>区域经理正在替你盯着，每天服务费 ' + _paceMoney(PACE_DELEGATE_FEE) + '，按天从账上扣。</p>';
    h += '<p><button onclick="paceBtnClick(\'stopDelegate\')">关掉代管</button></p>';
  } else {
    h += '<p>忙不过来时，可以请区域经理替你盯着日常的事，每天服务费 ' + _paceMoney(PACE_DELEGATE_FEE) +
      '。现金不够付时会自动停，不会硬扣。</p>';
    if (del.stoppedReason) h += '<p>上回停下的原因：' + _paceEsc(del.stoppedReason) + '。</p>';
    h += '<p><button onclick="paceBtnClick(\'startDelegate\')">请区域经理代管</button></p>';
  }
  h += '<p>替你管哪些事：';
  PACE_SCOPES.forEach(function (sc) {
    var on = !!(del.scopes && del.scopes[sc.id]);
    h += '<button onclick="paceBtnClick(\'setDelegateScope\',\'' + sc.id + '\',' + (on ? 'false' : 'true') + ')">' +
      _paceEsc(sc.label) + (on ? '（管）' : '（不管）') + '</button> ';
  });
  h += '</p>';
  h += '<p>经理花钱有规矩：补货一天下的单合计不超过 ' + _paceMoney(PACE_RESTOCK_DAY_CAP) +
    '，现金不够就不下单；促销约每 ' + PACE_PROMO_EVERY_DAYS + ' 天排一场，一场预算不超过 ' +
    _paceMoney(PACE_PROMO_BUDGET_CAP) + '，已有促销在办或风波正盛时不硬排。办了什么、花了多少，都记在下面的日志里。</p>';

  var log = (p && Array.isArray(p.log)) ? p.log : [];
  h += '<h4>托管日志</h4>';
  if (!log.length) {
    h += '<p>还没有托管记录。区域经理替你办过的事、花掉的钱，都会一笔笔记在这里。</p>';
  } else {
    /* v2.54 按类筛选：点哪类看哪类，条数摆明；筛选只在本次打开
     * 期间记着，不进存档。 */
    h += '<p>只看哪一类：';
    PACE_LOG_KINDS.forEach(function (k) {
      var n = paceLogFiltered(k.id).length;
      h += '<button onclick="paceBtnClick(\'setLogFilter\',\'' + k.id + '\')">' + _paceEsc(k.label) +
        '（' + n + '）' + (_paceLogFilter === k.id ? '·眼下' : '') + '</button> ';
    });
    h += '</p>';
    var shown = paceLogFiltered(_paceLogFilter);
    if (!shown.length) {
      var curKind = _paceLogKindDef(_paceLogFilter);
      h += '<p>「' + _paceEsc(curKind ? curKind.label : '') + '」这一类还没有记录，换一类看看。</p>';
    } else {
      h += '<ul>';
      shown.slice(-10).reverse().forEach(function (e) {
        h += '<li>' + _paceDateTxt(e.day) + '：' + _paceEsc(e.text) +
          (e.cost ? '（花了 ' + _paceMoney(e.cost) + '）' : '') + '</li>';
      });
      h += '</ul>';
      if (shown.length > 10) h += '<p>这一类更早的还有 ' + (shown.length - 10) + ' 条，先收着。</p>';
    }
  }
  h += '</div>';
  return h;
}

/* ---------------- sel / mut 薄注册（同 annual.js 手法） ---------------- */
try {
  if (typeof GAME !== 'undefined' && GAME) {
    if (GAME.sel && !GAME.sel.paceDifficulty) {
      GAME.sel.paceDifficulty = paceDifficulty;
      GAME.sel.paceRivalFactor = paceRivalFactor;
      GAME.sel.paceEventFactor = paceEventFactor;
      GAME.sel.paceSpeedFactor = paceSpeedFactor;
      GAME.sel.paceDelegateOn = paceDelegateOn;
      GAME.sel.paceLogFiltered = paceLogFiltered;
      GAME.sel.paceLogFilter = paceLogFilter;
    }
    if (GAME.mut && !GAME.mut.pace) {
      GAME.mut.pace = { selectDifficulty: paceSelectDifficulty, confirmRestart: paceConfirmRestart,
        setSpeed: paceSetSpeed, startDelegate: paceStartDelegate, stopDelegate: paceStopDelegate,
        setDelegateScope: paceSetDelegateScope, setLogFilter: paceSetLogFilter };
    }
    if (GAME.mut && GAME.mut.pace && !GAME.mut.pace.setLogFilter) GAME.mut.pace.setLogFilter = paceSetLogFilter;
  }
} catch (e) {}

/* 接线说明（集成组）：
 * 1) build-twin.mjs 加区块 sandbox/pace.js，store.js 之后即可（全守卫）。
 *    全局名：PACE_PARAMS / PACE_SPEEDS / pace* 函数 / paceV252Tick /
 *    paceRestore / paceHTML。
 * 2) 难度出口：对手下手轻重读 paceRivalFactor()（轻松 0.8 / 标准 1 /
 *    挑战 1.25），麻烦事频率读 paceEventFactor()（0.7 / 1 / 1.4）；
 *    没确认重开、标准档恒为 1，直接乘进现有算法即可，不要再叠一份。
 * 3) 速度出口：时钟推进时把每跳的游戏分钟数乘 paceSpeedFactor()
 *    （慢 0.5 / 常 1 / 快 2 / 极快 4）；本文件只记档位，不碰时钟。
 * 4) 日界 tick：在日界推进处调 paceV252Tick(day)（幂等；玩家没动过
 *    时零变化）。代管费、自动停、托管日志都在里面。
 * 5) save.js 恢复段加一行（format 仍为 1）：
 *      if (g && g.pace) { try { GAME.state.pace = _saveClone(g.pace);
 *        if (typeof paceRestore === 'function') paceRestore(); } catch (e) {} }
 *    需持久化的状态键只有 GAME.state.pace 一个。不加这一行，难度与
 *    代管只在本次打开期间有效，读档回开局样子（不丢档）。
 * 6) 界面挂载：设置或总览拼 paceHTML()；按钮 onclick 直调 pace 前缀
 *    全局函数（paceSelectDifficulty / paceConfirmRestart / paceSetSpeed /
 *    paceStartDelegate / paceStopDelegate / paceSetDelegateScope /
 *    paceSetLogFilter），宿主在调用后重渲染本卡片，失败时把返回的
 *    reason 显示给老板。托管日志筛选（v2.54）：全部/补货/巡店/促销/
 *    费用/其他，新条目带 kind/kinds、旧条目按文字认类；筛选状态只
 *    在本次打开期间记着、不进存档（save.js 无需新增键），只读渲染
 *    不落键不动现金。
 * 7) 代管真办的入口（v2.53 起真办）：补货读 GAME.state.inventory.items
 *    找不够用四天的东西，向对口供应商走 GAME.mut.kitchen.placeOrder
 *    下单补到约七天的量（单价先问 kitchenSupplyUnitPrice 算现金与
 *    单日 ¥20,000 封顶，现金不够不下单、在途不重复下，货款按账期
 *    挂账、到货由供应链那边真进库房）；促销排期走
 *    GAME.mut.brand.promoPreview 先算预算、GAME.mut.brand.bookPromo
 *    真排（约每 14 天一场、省着办、单场预算封顶 ¥20,000，已有促销
 *    在办 / 推广暂停 / 风波正盛 / 现金不够不硬排，上回排期日记在
 *    delegate.lastPromoDay，老档没有当没排过）；巡店是本文件真巡
 *    （读门店状态）。入口没接上时日志如实记「这项还没人接」。
 *    加载顺序无新要求：两边入口都是运行时守卫读取，pace.js 在
 *    store.js 之后即可。 */
