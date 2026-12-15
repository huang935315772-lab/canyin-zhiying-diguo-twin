/* ================= 等位安抚（sandbox/queue-care-ops.js）v3.25 =================
 * 门口排起长队时，老板亲手安排一轮安抚：迎宾端茶、送一小份
 * 试吃、把还要等多久说清楚。客人愿意多等一会儿、回去还会
 * 跟人提这家店会做人，明天来客多一截。这一条因果只咬一处：
 *   ① 触发只看真观测：这家店今天（或昨天收尾时记下的）排队
 *      峰值人数，读顾客旅程台账 peakQueue/peakDay，不估算、
 *      不编人数；峰值没过门槛（座位的一成半、至少 8 人）
 *      就不让安排，拒绝时一分不动、不落键；
 *   ② 传导只进一个出口：queueCareTrafficFactor(store, day)
 *      只在安排的次日乘进既有来客账，封顶 +3%；茶水试吃钱
 *      只经 GAME.mut.money.spend 真扣一次，不另记营收、
 *      不另发客人；
 *   ③ 防双计：同店同次日只安排一轮，重复点拒绝不重复扣；
 *      店里已经用取号叫号（客人不在门口干等）时，安抚的
 *      边际打折——取号叫号剩四分之三、手机取号剩一半，
 *      不与叫号带来的耐心重复算满；
 *   ④ 开局零变化：没安排过恒为 1，只看牌子不落键、不建
 *      状态；旧档没有这一格照常打开。
 * 状态挂 GAME.state.cross.queuecare325（随全量克隆进存档，
 * 格式仍为 1），只在真安排成功后才建。选哪家店看对账牌
 * 只记在界面里，不进存档。
 * 文案只写游戏世界里的事（哪家店排了多少人、花多少钱、
 * 明天来客约多几成）。
 * 集成（集成组）：本文件排在 customer/customers.js 之后拼入
 * （只读它的台账字段，不调它的函数，未拼入也不报错）；
 * 顾客/运营中心页挂 queueCareMount(el) 一行；来客影响接在
 * storeops/storeops.js 的 storeOpsTrafficFactor 里加一行
 *   try { if (typeof queueCareTrafficFactor === 'function')
 *     f *= queueCareTrafficFactor(store, d); } catch (e) {}
 * 不要再叠一层封顶（本文件已封顶 +3%）。读档后调
 * queueCareRestore(存档里的 cross.queuecare325，旧档传
 * undefined)——save.js 恢复清单已登记这一格（v3.33 补：
 * 此前漏登记，同会话读旧档残留串档、读新档旧账不被覆盖，
 * 且毒档不清洗）。 */
var _qcareParams = {
  minPeak: 8,          /* 排队峰值至少 8 人才值得安排安抚 */
  peakSeatRate: 0.15,  /* 或达到座位的一成半，取高者为门槛 */
  bonusCap: 0.03,      /* 次日来客至多多 3%，封顶 */
  bonusSlope: 0.06,    /* 峰值占座每高一成，来客约多 0.6 个百分点 */
  teaPerGuest: 6,      /* 茶水试吃：按排队峰值每人约 6 元 */
  baseCost: 120,       /* 迎宾加班与物料底子 120 元 */
  logCap: 40,
};
var _qcarePickId = null;   /* 对账牌选中的店，只在界面里 */
var _qcareMsg = '';
function _qcareNum(v, lo, hi, dft) {
  var n = +v;
  if (!isFinite(n)) return dft;
  return Math.max(lo, Math.min(hi, n));
}
function _qcareBadId(id) {
  return id == null || id === '' || id === '__proto__' || id === 'constructor' || id === 'prototype';
}
function _qcareDay() {
  try { return Math.floor(GAME.state.time.day); } catch (e) {}
  try { return (typeof gDay !== 'undefined' && isFinite(+gDay)) ? Math.floor(+gDay) : 214; } catch (e) { return 214; }
}
function _qcareDate(day) {
  try { if (typeof fmtDate === 'function') return fmtDate(day); } catch (e) {}
  return '';
}
function _qcareMoney(n) { return '¥' + Math.round(n || 0).toLocaleString('zh-CN'); }
function _qcareEsc(s) {
  return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;')
    .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
function _qcareStores() {
  try {
    var list = (typeof GAME !== 'undefined' && GAME.state && GAME.state.stores) ? GAME.state.stores.list : null;
    return Array.isArray(list) ? list.filter(function (s) { return s && !_qcareBadId(s.id); }) : [];
  } catch (e) { return []; }
}
function _qcareStoreById(id) {
  var found = null;
  _qcareStores().forEach(function (s) { if (String(s.id) === String(id)) found = s; });
  return found;
}
function _qcareOpen(store) { return !!store && (!store.status || store.status === '营业中'); }
function _qcareSeats(store) {
  return (store && typeof store.seats === 'number' && isFinite(store.seats) && store.seats > 0)
    ? Math.min(1000, Math.floor(store.seats)) : 60;
}
/* 只读窥视排队台账：不建条目、不触发任何种子 */
function _qcareJourney(storeId) {
  try {
    var st = (typeof GAME !== 'undefined' && GAME.state) ? GAME.state.customers : null;
    if (!st || !st.journey || !st.journey.stores) return null;
    var j = st.journey.stores[storeId];
    return (j && typeof j === 'object') ? j : null;
  } catch (e) { return null; }
}
/* 坏档清洗：轮次至多 80 条、增量钳回 +3% 封顶、序号/累计花费
 * 钳成有限数、日志截断；只保留已知字段，原型键与多余键丢弃。
 * 只清洗已有状态、不给旧档添新格。 */
function _qcareClean(st) {
  if (!st || typeof st !== 'object' || Array.isArray(st)) return null;
  var seen = {}, rounds = [], maxSeq = 0;
  (Array.isArray(st.rounds) ? st.rounds : []).forEach(function (r) {
    if (!r || typeof r !== 'object' || Array.isArray(r) || _qcareBadId(r.storeId)) return;
    var id = (r.id != null && !_qcareBadId(r.id)) ? String(r.id).slice(0, 60) : '';
    if (id && seen[id]) return;
    if (id) {
      seen[id] = 1;
      var m = /^qcare-(\d+)$/.exec(id);
      if (m) maxSeq = Math.max(maxSeq, Math.min(1000000, +m[1] || 0));
    }
    var forDay = Math.round(_qcareNum(r.forDay, 0, 36501, 0));
    rounds.push({
      id: id, storeId: r.storeId,
      storeName: String(r.storeName || '门店').slice(0, 60),
      day: Math.round(_qcareNum(r.day, 0, 36500, Math.max(0, forDay - 1))),
      forDay: forDay,
      peak: Math.round(_qcareNum(r.peak, 0, 100000, 0)),
      seats: Math.round(_qcareNum(r.seats, 0, 1000, 0)),
      queueLevel: Math.max(0, Math.min(2, Math.floor(_qcareNum(r.queueLevel, 0, 2, 0)))),
      cost: Math.round(_qcareNum(r.cost, 0, 100000, 0)),
      bonus: Math.round(_qcareNum(r.bonus, 0, _qcareParams.bonusCap, 0) * 10000) / 10000,
    });
  });
  return {
    rounds: rounds.slice(0, 80),
    /* 序号写坏回落 0，但不许小于已有轮次编号，下一次安排不重号 */
    seq: Math.max(maxSeq, Math.round(_qcareNum(st.seq, 0, 1000000, 0))),
    spentTotal: Math.round(_qcareNum(st.spentTotal, 0, 100000000, 0)),
    log: (Array.isArray(st.log) ? st.log : [])
      .filter(function (x) { return x && typeof x === 'object' && x.text; })
      .slice(0, _qcareParams.logCap).map(function (x) {
        return { day: Math.round(_qcareNum(x.day, 0, 36500, 0)),
          text: String(x.text).slice(0, 420) };
      }),
  };
}
function _qcarePeek() {
  try {
    var cross = (typeof GAME !== 'undefined' && GAME.state) ? GAME.state.cross : null;
    var st = cross ? cross.queuecare325 : null;
    if (!st || typeof st !== 'object' || Array.isArray(st)) return null;
    /* 读时清洗并写回：毒档轮次不逐切片遍历、坏序号不进下一次安排 */
    var clean = _qcareClean(st);
    if (clean) cross.queuecare325 = clean;
    return clean;
  } catch (e) { return null; }
}
function _qcareEnsure() {
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object' || Array.isArray(GAME.state.cross)) {
    GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  var st = _qcarePeek();
  if (!st) {
    st = { rounds: [], seq: 0, spentTotal: 0, log: [] };
    GAME.state.cross.queuecare325 = st;
  }
  return st;
}
/* 读档后以存档为准：传存档里的 queuecare325，旧档传 undefined
 * 删掉残留（同会话先玩一局再读旧档不串档）。 */
function queueCareRestore(saved) {
  if (arguments.length === 0) return _qcarePeek();
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return null;
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object' || Array.isArray(GAME.state.cross)) {
    GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  _qcarePickId = null;
  _qcareMsg = '';
  if (saved && typeof saved === 'object' && !Array.isArray(saved)) {
    GAME.state.cross.queuecare325 = _qcareClean(JSON.parse(JSON.stringify(saved)));
  } else {
    delete GAME.state.cross.queuecare325;
  }
  return _qcarePeek();
}
/* 一家店眼下能不能安排安抚：峰值、门槛、花多少钱、明天多几成，
 * 全部现算现说，只读不落键。 */
function queueCareView(storeOrId, day) {
  var store = (storeOrId && typeof storeOrId === 'object') ? storeOrId : _qcareStoreById(storeOrId);
  var today = (day == null) ? _qcareDay() : Math.round(_qcareNum(day, 0, 100000, _qcareDay()));
  var view = { store: store || null, today: today, forDay: today + 1, peak: 0,
    peakDay: -1, seats: 0, need: 0, queueLevel: 0, queueName: '现场排队',
    cost: 0, bonus: 0, bonusPct: 0, can: false, done: false, why: '' };
  if (!store) { view.why = '没找到这家店。'; return view; }
  view.seats = _qcareSeats(store);
  view.need = Math.max(_qcareParams.minPeak, Math.ceil(view.seats * _qcareParams.peakSeatRate));
  var j = _qcareJourney(store.id);
  if (j) {
    view.peakDay = (typeof j.peakDay === 'number') ? j.peakDay : -1;
    /* 只认今天或昨天记下的峰值，太久以前的长队不拿来算今天的账 */
    if (view.peakDay === today || view.peakDay === today - 1)
      view.peak = Math.max(0, Math.floor(_qcareNum(j.peakQueue, 0, 100000, 0)));
    view.queueLevel = Math.max(0, Math.min(2, Math.floor(_qcareNum(j.queueLevel, 0, 2, 0))));
  }
  view.queueName = ['现场排队', '取号叫号', '手机取号 · 到号提醒'][view.queueLevel];
  var st = _qcarePeek();
  if (st) view.done = st.rounds.some(function (r) {
    return r && String(r.storeId) === String(store.id) && r.forDay === view.forDay;
  });
  var over = view.seats > 0 ? (view.peak / view.seats - _qcareParams.peakSeatRate) : 0;
  var edge = [1, 0.75, 0.5][view.queueLevel];
  view.bonus = Math.round(Math.max(0, Math.min(_qcareParams.bonusCap,
    over * _qcareParams.bonusSlope * edge)) * 10000) / 10000;
  view.bonusPct = Math.round(view.bonus * 1000) / 10;
  view.cost = _qcareParams.baseCost + view.peak * _qcareParams.teaPerGuest;
  if (!_qcareOpen(store)) view.why = '这家店眼下没在营业，门口没人等位。';
  else if (view.done) view.why = '明天那一轮已经安排好了，茶水试吃都备下了。';
  else if (view.peak < view.need)
    view.why = view.peak > 0
      ? '门口最多排了 ' + view.peak + ' 人，还没到要专门安抚的份上（' + view.need + ' 人起）。'
      : '这家店还没记下排队峰值，门口不挤就不用花这笔钱。';
  else view.can = true;
  return view;
}
/* 因果单一出口：安抚只在次日从这里多带一截来客，封顶 +3%。
 * 没安排过、日子不对、店没营业恒为 1。 */
function queueCareTrafficFactor(storeOrId, day) {
  var st = _qcarePeek();
  if (!st) return 1;
  var store = (storeOrId && typeof storeOrId === 'object') ? storeOrId : _qcareStoreById(storeOrId);
  if (!store || _qcareBadId(store.id) || !_qcareOpen(store)) return 1;
  var d = (day == null) ? _qcareDay() : Math.round(_qcareNum(day, 0, 100000, _qcareDay()));
  var bonus = 0;
  st.rounds.forEach(function (r) {
    if (r && String(r.storeId) === String(store.id) && r.forDay === d)
      bonus = Math.max(bonus, _qcareNum(r.bonus, 0, _qcareParams.bonusCap, 0));
  });
  return Math.round((1 + Math.min(_qcareParams.bonusCap, bonus)) * 10000) / 10000;
}
/* 老板亲手安排一轮：先核峰值与重复，全过了才真扣钱、才落键。 */
function queueCareArrange(storeId) {
  var view = queueCareView(storeId);
  if (!view.can) return { ok: false, reason: 'blocked', msg: view.why, view: view };
  var why = '等位安抚：' + view.store.name + '门口排到 ' + view.peak +
    ' 人，迎宾端茶送试吃、把等候时长说清楚';
  var paid = false;
  try {
    paid = !!(typeof GAME !== 'undefined' && GAME.mut && GAME.mut.money &&
      typeof GAME.mut.money.spend === 'function' &&
      GAME.mut.money.spend(view.cost, why,
        { acct: 'misc', bizRef: { type: 'queuecare325', id: String(view.store.id) }, memo: why }));
  } catch (e) { paid = false; }
  if (!paid) return { ok: false, reason: 'cash',
    msg: '现金不够，这轮安抚先放一放，门口先靠迎宾口头招呼。', view: view };
  var st = _qcareEnsure();
  var round = { id: 'qcare-' + (++st.seq), storeId: view.store.id,
    storeName: view.store.name, day: view.today, forDay: view.forDay,
    peak: view.peak, seats: view.seats, queueLevel: view.queueLevel,
    cost: view.cost, bonus: view.bonus };
  st.rounds.unshift(round);
  if (st.rounds.length > 80) st.rounds.length = 80;
  st.spentTotal += view.cost;
  var when = _qcareDate(view.forDay);
  var text = view.store.name + '门口排到 ' + view.peak + ' 人，安抚安排上了：' +
    '迎宾端茶、送试吃、报清还要等多久，花了 ' + _qcareMoney(view.cost) +
    '。客人愿意多等、回去还会提这家店会做人，' +
    (when ? when : '明天') + '来客约多 ' + view.bonusPct + '%。' +
    (view.queueLevel > 0 ? '店里已经在用' + view.queueName + '，客人不全在门口干等，这份安抚只算边际一截。' : '');
  st.log.unshift({ day: view.today, text: text });
  if (st.log.length > _qcareParams.logCap) st.log.length = _qcareParams.logCap;
  _qcareMsg = '✔ ' + text;
  return { ok: true, round: round, cost: view.cost, bonus: view.bonus, msg: _qcareMsg };
}
/* 对账牌：点一家店，看清峰值、座位、排队法子、要花多少、
 * 明天多几成——全是现账，只读不改。 */
function queueCarePick(storeId) {
  _qcarePickId = (_qcarePickId != null && String(_qcarePickId) === String(storeId)) ? null : storeId;
  return _qcarePickId;
}
function queueCareHTML() {
  var stores = _qcareStores().filter(_qcareOpen);
  var h = '<div class="qcare325">';
  h += '<div class="qcare325-note">门口排起长队时安排一轮安抚：迎宾端茶、送一小份试吃、把还要等多久说清楚。客人愿意多等，明天来客多一截（至多多 3%）。点一家店，先看清它门口到底排了多少人再决定。</div>';
  if (_qcareMsg) h += '<div class="qcare325-msg" role="status">' + _qcareEsc(_qcareMsg) + '</div>';
  if (!stores.length) {
    h += '<div class="qcare325-note">眼下没有营业中的门店，门口没人等位。</div></div>';
    return h;
  }
  stores.forEach(function (s) {
    var v = queueCareView(s);
    var picked = _qcarePickId != null && String(_qcarePickId) === String(s.id);
    h += '<div class="qcare325-row' + (picked ? ' on' : '') + '">' +
      '<button class="qcare325-pick" aria-pressed="' + (picked ? 'true' : 'false') +
      '" title="' + _qcareEsc(s.name) + '" onclick="queueCarePick(\'' +
      _qcareEsc(String(s.id)).replace(/'/g, '') + '\');queueCareRefresh()">' +
      (picked ? '● ' : '○ ') + '<span class="qcare325-name">' + _qcareEsc(s.name) + '</span>' +
      '<span class="qcare325-amt">' + (v.peak > 0 ? '峰值 ' + v.peak + ' 人' : '没记下排队') + '</span></button>';
    if (picked) {
      var barPct = v.seats > 0 ? Math.max(0, Math.min(100, Math.round(v.peak / v.seats * 100))) : 0;
      h += '<div class="qcare325-detail" role="status">' +
        '<div class="qcare325-bar" aria-hidden="true"><i style="width:' + barPct + '%"></i></div>' +
        '<div class="qcare325-line"><span>排队峰值 / 座位</span><b>' + v.peak + ' / ' + v.seats + ' 人</b></div>' +
        '<div class="qcare325-line"><span>现在怎么排队</span><b>' + _qcareEsc(v.queueName) + '</b></div>' +
        '<div class="qcare325-line"><span>安排一轮要花</span><b>' + _qcareMoney(v.cost) + '</b></div>' +
        '<div class="qcare325-line"><span>明天来客约多</span><b>' + v.bonusPct + '%</b></div>' +
        (v.can
          ? '<button class="actBtn qcare325-go" onclick="queueCareAct(\'' +
            _qcareEsc(String(s.id)).replace(/'/g, '') + '\')">安排等位安抚 · ' + _qcareMoney(v.cost) + '</button>'
          : '<div class="qcare325-note">' + _qcareEsc(v.why) + '</div>') +
        '</div>';
    }
    h += '</div>';
  });
  var st = _qcarePeek();
  if (st && st.log.length) {
    h += '<div class="qcare325-log">';
    st.log.slice(0, 4).forEach(function (e) {
      h += '<div class="qcare325-note">' + _qcareEsc(e.text) + '</div>';
    });
    h += '</div>';
  }
  h += '</div>';
  return h;
}
function queueCareRefresh() {
  try {
    var box = (typeof document !== 'undefined') ? document.getElementById('qcare325Box') : null;
    if (box) box.innerHTML = queueCareHTML();
  } catch (e) {}
}
function queueCareAct(storeId) {
  var r = queueCareArrange(storeId);
  if (!r.ok) _qcareMsg = r.msg;
  queueCareRefresh();
  return r;
}
function queueCareMount(el) {
  if (!el || typeof document === 'undefined') return false;
  var card = document.createElement('div');
  card.className = 'miniCard glass';
  card.style.marginBottom = '12px';
  card.innerHTML = '<h4>等位安抚</h4><div id="qcare325Box">' + queueCareHTML() + '</div>';
  el.appendChild(card);
  return true;
}
