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
 *     （哪家店状态差记下来），补货、促销排期能找到现成入口就真办，
 *     找不到就如实记「这项还没人接」，不假装办了。代管费按天真扣，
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
  if (typeof d.stoppedReason !== 'string') d.stoppedReason = '';
  if (!Array.isArray(p.log)) p.log = [];
  p.log = p.log.filter(function (e) { return e && typeof e === 'object' && typeof e.text === 'string'; });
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
function _paceLog(p, day, text, cost) {
  p.seq += 1;
  p.log.push({ id: 'pace' + p.seq, day: day, text: text, cost: Math.round(+cost || 0) });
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
/* 找现成入口：找到就真办，找不到返回 null（调用方如实记「还没人接」）。 */
function _paceTryEntry(paths) {
  try {
    for (var i = 0; i < paths.length; i++) {
      var parts = paths[i].split('.'), obj = (typeof GAME !== 'undefined') ? GAME : null;
      for (var j = 0; j < parts.length && obj; j++) obj = obj[parts[j]];
      if (typeof obj === 'function') return obj();
    }
  } catch (e) { return { error: true }; }
  return null;
}
function _paceDoRestock() {
  var done = _paceTryEntry(['mut.inventory.restock', 'mut.supply.restock', 'mut.supply.handleRestockAlerts']);
  if (done && !done.error) return '补货提醒处理过了。';
  var st = _paceState(), items = (st && st.inventory && Array.isArray(st.inventory.items)) ? st.inventory.items : null;
  if (items && items.length) {
    var low = items.filter(function (it) {
      if (!it || typeof it !== 'object') return false;
      var qty = _paceNum(it.qty) != null ? it.qty : _paceNum(it.stock);
      var min = _paceNum(it.min) != null ? it.min : _paceNum(it.safeStock);
      return qty != null && min != null && qty < min;
    });
    if (low.length) return '库房里有 ' + low.length + ' 样东西快见底，补货这项还没人接，等老板拿主意。';
    return '库房看过了，眼下没有快见底的东西。';
  }
  return '补货提醒这项还没人接，经理没敢乱下单。';
}
function _paceDoPatrol() {
  var st = _paceState();
  var list = (st && st.stores && Array.isArray(st.stores.list)) ? st.stores.list.filter(function (s) { return s && typeof s === 'object'; }) : [];
  if (!list.length) return '巡店这项还没人接——眼下还没有开着的店可巡。';
  var weak = list.filter(function (s) { var h = _paceNum(s.health); return h != null && h < 60; });
  if (weak.length) {
    var names = weak.slice(0, 3).map(function (s) { return s.name || '一家店'; }).join('、');
    return '巡了 ' + list.length + ' 家店，' + names + (weak.length > 3 ? ' 等 ' + weak.length + ' 家' : '') + '状态不太好，记下来等老板看。';
  }
  return '巡了 ' + list.length + ' 家店，都还稳当。';
}
function _paceDoPromo() {
  var done = _paceTryEntry(['mut.promo.schedule', 'mut.marketing.schedulePromo', 'mut.brand.schedulePromo']);
  if (done && !done.error) return '促销排期排好了。';
  return '促销排期这项还没人接，经理没敢自己定。';
}
var _PACE_SCOPE_DO = { restock: _paceDoRestock, patrol: _paceDoPatrol, promo: _paceDoPromo };

/* 日界推进：代管按天扣费办事。同一天重复调不重复扣（幂等）；
 * 现金不够付当天服务费就自动停托管并明说，那天不办事、不扣钱。 */
function paceV252Tick(day) {
  var p = _pacePeek();
  if (!p) return { ok: true, changed: false }; /* 没动过就零变化 */
  _paceHeal(p);
  var target = _paceNum(day) != null ? Math.floor(day) : _paceDay();
  if (target <= p.lastTickDay) return { ok: true, changed: false };
  var charged = 0, stopped = false;
  while (p.lastTickDay < target) {
    var d = p.lastTickDay + 1;
    if (!p.delegate.on) { p.lastTickDay = d; continue; }
    var cash = _paceCash();
    if (cash == null || cash < PACE_DELEGATE_FEE) {
      p.delegate.on = false;
      p.delegate.stoppedReason = '现金不够付代管费，自动停了';
      _paceLog(p, d, '账上现金不够付区域经理的代管费（每天 ' + _paceMoney(PACE_DELEGATE_FEE) +
        '），代管自动停了。等现金宽裕了，老板再亲手开。', 0);
      stopped = true;
      p.lastTickDay = d;
      break;
    }
    if (!_paceSpend(PACE_DELEGATE_FEE, '区域经理代管服务费')) {
      p.delegate.on = false;
      p.delegate.stoppedReason = '代管费没扣成，自动停了';
      _paceLog(p, d, '区域经理的代管费没扣成，代管先停了，等老板看看账。', 0);
      stopped = true;
      p.lastTickDay = d;
      break;
    }
    charged += PACE_DELEGATE_FEE;
    var notes = [];
    for (var i = 0; i < PACE_SCOPES.length; i++) {
      var sc = PACE_SCOPES[i];
      if (p.delegate.scopes[sc.id]) notes.push(_PACE_SCOPE_DO[sc.id]());
    }
    _paceLog(p, d, '区域经理代管一天（服务费 ' + _paceMoney(PACE_DELEGATE_FEE) + '）：' +
      (notes.length ? notes.join('') : '老板没圈定要管的事，今天就守着。'), PACE_DELEGATE_FEE);
    p.lastTickDay = d;
  }
  if (target > p.lastTickDay) p.lastTickDay = target;
  p.lastDay = Math.max(p.lastDay, target);
  if (charged || stopped) _paceBump();
  return { ok: true, changed: !!(charged || stopped), charged: charged, stopped: stopped };
}

/* ================= 界面 ================= */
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
    h += '<div><button onclick="paceSelectDifficulty(\'' + id + '\')">' + _paceEsc(d.label) + mark + '</button> ' +
      _paceEsc(d.desc) + '</div>';
  });
  h += '<p><button onclick="paceConfirmRestart()">按这个难度重新开始</button> ' +
    '点选不算数，点了这个才按新难度开局，开局现金也跟着调。</p>';

  h += '<h4>日子快慢</h4><p>';
  PACE_SPEEDS.forEach(function (s) {
    h += '<button onclick="paceSetSpeed(\'' + s.id + '\')">' + _paceEsc(s.label) +
      (speed === s.id ? '（眼下）' : '') + '</button> ';
  });
  h += '</p>';

  h += '<h4>区域经理代管</h4>';
  if (del.on) {
    h += '<p>区域经理正在替你盯着，每天服务费 ' + _paceMoney(PACE_DELEGATE_FEE) + '，按天从账上扣。</p>';
    h += '<p><button onclick="paceStopDelegate()">关掉代管</button></p>';
  } else {
    h += '<p>忙不过来时，可以请区域经理替你盯着日常的事，每天服务费 ' + _paceMoney(PACE_DELEGATE_FEE) +
      '。现金不够付时会自动停，不会硬扣。</p>';
    if (del.stoppedReason) h += '<p>上回停下的原因：' + _paceEsc(del.stoppedReason) + '。</p>';
    h += '<p><button onclick="paceStartDelegate()">请区域经理代管</button></p>';
  }
  h += '<p>替你管哪些事：';
  PACE_SCOPES.forEach(function (sc) {
    var on = !!(del.scopes && del.scopes[sc.id]);
    h += '<button onclick="paceSetDelegateScope(\'' + sc.id + '\',' + (on ? 'false' : 'true') + ')">' +
      _paceEsc(sc.label) + (on ? '（管）' : '（不管）') + '</button> ';
  });
  h += '</p>';

  var log = (p && Array.isArray(p.log)) ? p.log : [];
  h += '<h4>托管日志</h4>';
  if (!log.length) {
    h += '<p>还没有托管记录。区域经理替你办过的事、花掉的钱，都会一笔笔记在这里。</p>';
  } else {
    h += '<ul>';
    log.slice(-10).reverse().forEach(function (e) {
      h += '<li>第 ' + _paceEsc(e.day) + ' 天：' + _paceEsc(e.text) +
        (e.cost ? '（花了 ' + _paceMoney(e.cost) + '）' : '') + '</li>';
    });
    h += '</ul>';
    if (log.length > 10) h += '<p>更早的还有 ' + (log.length - 10) + ' 条，先收着。</p>';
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
    }
    if (GAME.mut && !GAME.mut.pace) {
      GAME.mut.pace = { selectDifficulty: paceSelectDifficulty, confirmRestart: paceConfirmRestart,
        setSpeed: paceSetSpeed, startDelegate: paceStartDelegate, stopDelegate: paceStopDelegate,
        setDelegateScope: paceSetDelegateScope };
    }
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
 *    paceStartDelegate / paceStopDelegate / paceSetDelegateScope），
 *    宿主在调用后重渲染本卡片，失败时把返回的 reason 显示给老板。
 * 7) 代管真办的入口：补货找 GAME.mut.inventory.restock /
 *    GAME.mut.supply.restock / .handleRestockAlerts，促销排期找
 *    GAME.mut.promo.schedule / GAME.mut.marketing.schedulePromo /
 *    GAME.mut.brand.schedulePromo；巡店是本文件真巡（读门店状态）。
 *    入口没接上时日志如实记「这项还没人接」，接上后自动真办。 */
