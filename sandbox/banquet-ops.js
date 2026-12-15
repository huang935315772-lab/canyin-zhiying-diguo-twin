/* ================= 运营管理中心 · 宴会团餐预订（sandbox/banquet-ops.js）v3.24 =================
 * 大厅能摆多少桌、评分多高、生意多旺，客人就按这个样子找上门
 * 来问宴会：婚宴、公司团餐、生日宴，桌数、人均、举办日子、
 * 定金几成一次说清。本文件把这件事做成老板亲手的一笔账，
 * 不造平行账、不点按小游戏：
 *   ① 询单按营业门店真实座位/面积/评分/营收确定性派生，
 *      同一家店同一天问的总是同一单；询单当天有效，老板不
 *      回话，客人明天就另找别家。老板亲手接单或婉拒；
 *   ② 接单先过大额聚合门，定金真入现金一处（rev_store）；
 *      举办日结算：尾款真入、食材钱真扣（food）、加班人工
 *      真扣（labor），净额只经这几笔进出现金一次，绝不另
 *      记门店日结营收，同一笔钱不在两处算；
 *   ③ 包场占座的代价只经 banquetOpsTrafficFactor(storeId,
 *      day) 一处进既有来客账：举办日散客来客按占座比例下
 *      调，整店坐满也只压到八成半封顶（≥0.85）；没接单恒
 *      为 1，开局零变化。与旧团餐包场同店同日互斥（接单时
 *      只读核对），同一天不在两处重复压散客；
 *   ④ 取消规则接单前明说：客人提前 7 天以上取消定金全退，
 *      提前 3–6 天退一半，提前不到 3 天定金不退；老板毁约
 *      定金全退再赔合同额两成，真扣现金，伤口碑只经既有
 *      顾客印象一处封顶（每层客人印象至多降 2 分），印象
 *      入口读不到就只记台账并在回执里明说；
 *   ⑤ 同店同日不可叠两场，桌数乘每桌人数超了座位（或面积
 *      摆不下）拒绝，拒绝时不落键、一分不动。
 * 状态挂 GAME.state.cross.banquetops（随全量克隆进存档，
 * 格式仍为 1），懒种子：只看不落键、开局零变化；旧档没有
 * 这一格照常打开。台账里的统计只是现金已动过的汇总读数，
 * 不是另一本账。
 * 文案只写游戏世界里的事（谁家办什么宴、哪天办、退多少）。
 * 集成（集成组）：本文件排在 storeops/storeops.js 之后拼入
 * （只读旧团餐包场记录防同日双压，不调它的函数，未拼入也
 * 不报错）；运营管理中心页挂 banquetOpsMount(el, d) 一行；
 * 日界调 banquetOpsTick(day) 一行（不调也不丢账，打开运营
 * 页会懒结算，跳天补结只结一次）；读档后调
 * banquetOpsRestore(存档里的 cross.banquetops，旧档传
 * undefined)。来客影响接在 storeops/storeops.js 的
 * storeOpsTrafficFactor 里：旧团餐包场那一行旁加
 * f *= banquetOpsTrafficFactor(store, d) 一行——旧包场与本
 * 宴会同店同日已在接单时互斥，不会同一天叠两层占座，集成
 * 处不要再叠一层封顶。账目出口：定金与尾款只走
 * GAME.mut.money.earn 一处，食材/人工/退定金/赔付只走
 * GAME.mut.money.spend 一处，不另发钱、不另算营收。 */
var _bqoParams = {
  guestsPerTable: 10,      /* 每桌 10 人，桌数乘它就是宴会人数 */
  areaPerGuest: 1.2,       /* 大厅每位客人约占 1.2 平米，面积摆不下也算超座 */
  foodRate: 0.32,          /* 食材钱约占合同额三成二，举办日真扣 */
  laborPerGuest: 20,       /* 加班人工：每位客人 20 元 */
  laborPerTable: 100,      /* 摆台收台：每桌 100 元 */
  trafficFloor: 0.85,      /* 占座压散客封顶：整店坐满来客也只压到八成半 */
  trafficCut: 0.15,        /* 占满全部座位时散客来客约少一成半 */
  maxLeadDays: 30,         /* 举办日最远定到 30 天后，再远客人也定不准 */
  maxTables: 60,
  bossPenaltyRate: 0.2,    /* 老板毁约赔合同额两成 */
  breachImpulse: -2,       /* 毁约伤印象封顶：每层客人至多降 2 分 */
  bookingCap: 80, declinedCap: 60, logCap: 40,
  inquiryCap: 8,           /* 一天至多摆 8 张询单到老板眼前 */
};
var _bqoKinds = [
  { id: 'wedding', name: '婚宴', basePerGuest: 268, depositRate: 0.3,
    occupyRatio: 0.8, minTables: 4, leadBonus: 4,
    desc: '大厅大半摆开，迎宾、敬酒都要地方，定金三成先锁日子。' },
  { id: 'company', name: '公司团餐', basePerGuest: 168, depositRate: 0.2,
    occupyRatio: 0.5, minTables: 3, leadBonus: 0,
    desc: '公司聚餐年会，行政部对接，定金两成，尾款当天结清。' },
  { id: 'birthday', name: '生日宴', basePerGuest: 198, depositRate: 0.25,
    occupyRatio: 0.35, minTables: 2, leadBonus: 0,
    desc: '一家人给长辈或孩子过生日，定金两成半，图个热闹体面。' },
];
var _bqoSurnames = ['陈', '林', '王', '李', '张', '刘', '黄', '周', '吴', '郑'];
var _bqoCompanies = ['恒达贸易', '明州科技', '嘉禾物流', '安途汽车', '青禾食品', '远桥地产'];
var _bqoMsg = '';
function _bqoNum(v, lo, hi, dft) {
  var n = +v;
  if (!isFinite(n)) return dft;
  return Math.max(lo, Math.min(hi, n));
}
function _bqoBadId(id) {
  return id == null || id === '' || id === '__proto__' || id === 'constructor' || id === 'prototype';
}
function _bqoDay() {
  try { return Math.floor(GAME.state.time.day); } catch (e) {}
  try { return (typeof gDay !== 'undefined' && isFinite(+gDay)) ? Math.floor(+gDay) : 214; } catch (e) { return 214; }
}
function _bqoDate(day) {
  try { if (typeof fmtDate === 'function') return fmtDate(day); } catch (e) {}
  return '';
}
function _bqoMoney(n) {
  return '¥' + Math.round(n || 0).toLocaleString('zh-CN');
}
function _bqoEsc(s) {
  return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
function _bqoCash() {
  try { return (typeof GAME !== 'undefined' && GAME.state && GAME.state.money) ? (+GAME.state.money.cash || 0) : null; } catch (e) { return null; }
}
function _bqoStores() {
  try {
    var list = (typeof GAME !== 'undefined' && GAME.state && GAME.state.stores) ? GAME.state.stores.list : null;
    return Array.isArray(list) ? list.filter(function (s) { return s && !_bqoBadId(s.id); }) : [];
  } catch (e) { return []; }
}
function _bqoStoreById(id) {
  var found = null;
  _bqoStores().forEach(function (s) { if (String(s.id) === String(id)) found = s; });
  return found;
}
function _bqoOpen(store) {
  return !!store && (!store.status || store.status === '营业中');
}
function _bqoSeats(store) {
  return (store && typeof store.seats === 'number' && isFinite(store.seats) && store.seats > 0)
    ? Math.min(1000, Math.floor(store.seats)) : 60;
}
function _bqoArea(store) {
  return (store && typeof store.area === 'number' && isFinite(store.area) && store.area > 0)
    ? Math.min(100000, store.area) : 0;
}
/* 大厅真能坐下多少人：座位与面积取小，面积没登记就只看座位。 */
function _bqoCapacity(store) {
  var seats = _bqoSeats(store);
  var area = _bqoArea(store);
  if (!area) return seats;
  return Math.max(0, Math.min(seats, Math.floor(area / _bqoParams.areaPerGuest)));
}
function _bqoKind(id) {
  var found = null;
  _bqoKinds.forEach(function (k) { if (k.id === id) found = k; });
  return found;
}
function _bqoHash(str) {
  var h = 2166136261;
  var s = String(str);
  for (var i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}
function _bqoOpts(opts) {
  return (opts && typeof opts === 'object' && !Array.isArray(opts)) ? opts : {};
}

/* ---------- 状态：懒种子只看不落键、坏档清洗 ---------- */
function _bqoHasState() {
  try { return !!(typeof GAME !== 'undefined' && GAME.state && GAME.state.cross && GAME.state.cross.banquetops && typeof GAME.state.cross.banquetops === 'object' && !Array.isArray(GAME.state.cross.banquetops)); } catch (e) { return false; }
}
function _bqoBlank(today) {
  return { v: 1, seq: 0, lastTickDay: today, bookings: [], declined: [],
    stats: { accepted: 0, declined: 0, done: 0, cancelled: 0,
      depositIn: 0, balanceIn: 0, foodCost: 0, laborCost: 0,
      refundOut: 0, penaltyOut: 0 },
    log: [] };
}
/* 一单的钱按桌数/人均/宴种复算：改坏的合同额不能直接变现金。 */
function _bqoPrice(kind, tables, perGuest) {
  var guests = tables * _bqoParams.guestsPerTable;
  var total = guests * perGuest;
  var deposit = Math.round(total * kind.depositRate);
  return {
    guests: guests, total: total, deposit: deposit, balance: total - deposit,
    foodCost: Math.round(total * _bqoParams.foodRate),
    laborCost: guests * _bqoParams.laborPerGuest + tables * _bqoParams.laborPerTable,
  };
}
/* 坏档清洗：原型键、天文数、重复单、同店同日叠单收回界内。
 * 只清洗已有状态、不给旧档添新格（只看不落键）。 */
function _bqoClean(st) {
  if (!st || typeof st !== 'object' || Array.isArray(st)) return null;
  var today = _bqoDay();
  st.v = 1;
  st.seq = Math.round(_bqoNum(st.seq, 0, 1000000, 0));
  st.lastTickDay = Math.min(today, Math.round(_bqoNum(st.lastTickDay, 0, 100000, today)));
  var seen = {}, dayTaken = {}, bookings = [];
  (Array.isArray(st.bookings) ? st.bookings : []).forEach(function (b) {
    if (!b || typeof b !== 'object' || Array.isArray(b) || _bqoBadId(b.id) || seen[b.id]) return;
    var kind = _bqoKind(b.kind);
    if (!kind || _bqoBadId(b.storeId)) return;
    var status = ['booked', 'done', 'cancelled'].indexOf(b.status) >= 0 ? b.status : 'booked';
    var tables = Math.round(_bqoNum(b.tables, 1, _bqoParams.maxTables, kind.minTables));
    var perGuest = Math.round(_bqoNum(b.perGuest, 50, 2000, kind.basePerGuest));
    var eventDay = Math.round(_bqoNum(b.eventDay, 0, today + _bqoParams.maxLeadDays, today + 3));
    if (status === 'booked') {
      var key = String(b.storeId) + '|' + eventDay;
      if (dayTaken[key]) return; /* 同店同日叠单只留先到的一单 */
      dayTaken[key] = 1;
    }
    seen[b.id] = 1;
    var p = _bqoPrice(kind, tables, perGuest);
    bookings.push({
      id: String(b.id),
      inquiryId: _bqoBadId(b.inquiryId) ? '' : String(b.inquiryId).slice(0, 80),
      storeId: b.storeId, storeName: String(b.storeName || '门店').slice(0, 60),
      kind: kind.id, guestName: String(b.guestName || '客人').slice(0, 60),
      tables: tables, guests: p.guests, perGuest: perGuest,
      total: p.total, deposit: p.deposit, balance: p.balance,
      foodCost: p.foodCost, laborCost: p.laborCost,
      bookDay: Math.round(_bqoNum(b.bookDay, 0, today, today)),
      eventDay: eventDay, status: status,
      balancePaid: !!b.balancePaid, foodPaid: !!b.foodPaid, laborPaid: !!b.laborPaid,
      settledDay: b.settledDay == null ? null
        : Math.round(_bqoNum(b.settledDay, 0, today, today)),
      settleWarned: !!b.settleWarned, cancelWarned: !!b.cancelWarned,
      cancelBy: b.cancelBy === 'boss' ? 'boss' : b.cancelBy === 'customer' ? 'customer' : null,
      refund: Math.round(_bqoNum(b.refund, 0, 10000000, 0)),
      penalty: Math.round(_bqoNum(b.penalty, 0, 10000000, 0)),
      impulseApplied: !!b.impulseApplied,
    });
  });
  st.bookings = bookings.slice(0, _bqoParams.bookingCap);
  var seenD = {}, declined = [];
  (Array.isArray(st.declined) ? st.declined : []).forEach(function (x) {
    if (!x || typeof x !== 'object' || Array.isArray(x) || _bqoBadId(x.id) || seenD[x.id]) return;
    seenD[x.id] = 1;
    declined.push({ id: String(x.id).slice(0, 80),
      day: Math.round(_bqoNum(x.day, 0, today, today)) });
  });
  st.declined = declined.slice(0, _bqoParams.declinedCap);
  var stats = (st.stats && typeof st.stats === 'object' && !Array.isArray(st.stats)) ? st.stats : {};
  st.stats = {
    accepted: Math.round(_bqoNum(stats.accepted, 0, 100000, 0)),
    declined: Math.round(_bqoNum(stats.declined, 0, 100000, 0)),
    done: Math.round(_bqoNum(stats.done, 0, 100000, 0)),
    cancelled: Math.round(_bqoNum(stats.cancelled, 0, 100000, 0)),
    depositIn: Math.round(_bqoNum(stats.depositIn, 0, 100000000, 0)),
    balanceIn: Math.round(_bqoNum(stats.balanceIn, 0, 100000000, 0)),
    foodCost: Math.round(_bqoNum(stats.foodCost, 0, 100000000, 0)),
    laborCost: Math.round(_bqoNum(stats.laborCost, 0, 100000000, 0)),
    refundOut: Math.round(_bqoNum(stats.refundOut, 0, 100000000, 0)),
    penaltyOut: Math.round(_bqoNum(stats.penaltyOut, 0, 100000000, 0)),
  };
  st.log = (Array.isArray(st.log) ? st.log : []).filter(function (x) { return x && typeof x === 'object' && x.text; })
    .slice(0, _bqoParams.logCap).map(function (x) { return { day: Math.round(_bqoNum(x.day, 0, 100000, 0)), text: String(x.text).slice(0, 420) }; });
  return st;
}
function _bqoPeek() {
  if (!_bqoHasState()) return null;
  try { return _bqoClean(GAME.state.cross.banquetops); } catch (e) { return null; }
}
function _bqoEnsure() {
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return null;
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object' || Array.isArray(GAME.state.cross)) {
    GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  if (!_bqoHasState()) GAME.state.cross.banquetops = _bqoBlank(_bqoDay());
  return _bqoClean(GAME.state.cross.banquetops);
}
/* 读档后以存档为准：传存档里的 banquetops，旧档传 undefined 删掉残留。 */
function banquetOpsRestore(saved) {
  if (arguments.length === 0) return _bqoPeek();
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return null;
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object' || Array.isArray(GAME.state.cross)) {
    GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  if (saved && typeof saved === 'object' && !Array.isArray(saved)) {
    GAME.state.cross.banquetops = _bqoClean(JSON.parse(JSON.stringify(saved)));
  } else {
    delete GAME.state.cross.banquetops;
  }
  return _bqoPeek();
}
function _bqoLog(st, day, text) {
  st.log.unshift({ day: day, text: text });
  if (st.log.length > _bqoParams.logCap) st.log.length = _bqoParams.logCap;
  try { if (typeof feedAdd === 'function') feedAdd('运营管理中心', '运营', text, '门店'); } catch (e) {}
}
function _bqoEarn(amount, why) {
  try {
    return !!(typeof GAME !== 'undefined' && GAME.mut && GAME.mut.money &&
      typeof GAME.mut.money.earn === 'function' &&
      GAME.mut.money.earn(amount, why, { acct: 'rev_store', bizRef: { type: 'banquetops', id: '' }, memo: why }));
  } catch (e) { return false; }
}
function _bqoSpend(amount, why, acct) {
  try {
    return !!(typeof GAME !== 'undefined' && GAME.mut && GAME.mut.money &&
      typeof GAME.mut.money.spend === 'function' &&
      GAME.mut.money.spend(amount, why, { acct: acct || 'misc', bizRef: { type: 'banquetops', id: '' }, memo: why }));
  } catch (e) { return false; }
}
/* 大额聚合门：与其它部门同一道门。被拦返回结果，没拦返回 null。 */
function _bqoGate(fee, opts, what) {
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
    msg: (gate.reason || '这件大事须你亲手拍板') + '。' + what + '合同额 ' + _bqoMoney(fee) + '，没确认之前一分钱不动。',
  };
}
function _bqoGateRollback(opts) {
  try { if (typeof governanceMajorGateRollback === 'function') governanceMajorGateRollback(opts); } catch (e) {}
}
function _bqoGateCommit(opts) {
  try { if (typeof governanceMajorGateCommit === 'function') governanceMajorGateCommit(opts); } catch (e) {}
}

/* ---------- 询单派生：座位/面积/评分/营收说了算 ---------- */
function _bqoGuestName(kind, h) {
  var a = _bqoSurnames[h % _bqoSurnames.length];
  var b = _bqoSurnames[Math.floor(h / 7) % _bqoSurnames.length];
  if (kind.id === 'wedding') return a + '先生与' + (b === a ? '林' : b) + '小姐';
  if (kind.id === 'company') return _bqoCompanies[h % _bqoCompanies.length] + '行政部';
  return h % 2 ? a + '阿姨家' : a + '先生家';
}
function _bqoInquiryOf(store, issuedDay) {
  var h = _bqoHash(String(store.id) + '|' + issuedDay);
  var seats = _bqoSeats(store), area = _bqoArea(store);
  var capacity = _bqoCapacity(store);
  var rating = _bqoNum(store.rating, 0, 5, 4.2);
  var revenue = Math.max(0, _bqoNum(store.revenue, 0, 10000000, 0));
  var revPerSeat = seats ? revenue / seats : 0;
  /* 大店高评分更招婚宴，小店多是生日宴，公司团餐哪家都有。 */
  var r = h % 100, kind;
  if (capacity >= 100 && rating >= 4.3 && r < 45) kind = _bqoKinds[0];
  else if (capacity < 50 && r < 45) kind = _bqoKinds[2];
  else kind = _bqoKinds[h % 3];
  var capTables = Math.floor(capacity / _bqoParams.guestsPerTable);
  var jitter = 0.85 + ((h >>> 5) % 26) / 100; /* 0.85–1.10 */
  var tables = Math.max(kind.minTables, Math.round(capTables * kind.occupyRatio * jitter));
  tables = Math.min(_bqoParams.maxTables, tables);
  var perGuest = Math.round(kind.basePerGuest *
    (0.92 + Math.max(0, rating - 4) * 0.12 + Math.min(0.15, revPerSeat / 1000)));
  var lead = 3 + ((h >>> 9) % 10) + kind.leadBonus;
  var eventDay = issuedDay + lead;
  var p = _bqoPrice(kind, tables, perGuest);
  var why = [];
  why.push('大厅 ' + seats + ' 个座' + (area ? '、' + Math.round(area) + ' 平米' : '') +
    '，能摆约 ' + capTables + ' 桌');
  if (rating >= 4.5) why.push('评分 ' + rating.toFixed(1) + '，客人冲着口碑来的');
  else if (rating > 0) why.push('评分 ' + rating.toFixed(1));
  if (revPerSeat >= 100) why.push('平日生意旺，客人觉得场面撑得起来');
  else if (revenue > 0 && revPerSeat < 45) why.push('平日偏淡，客人想包场图清净');
  return {
    id: 'bq-' + String(store.id) + '-' + issuedDay + '-' + kind.id,
    storeId: store.id, storeName: String(store.name || '未命名门店'),
    city: String(store.city || ''), kind: kind.id, kindName: kind.name,
    guestName: _bqoGuestName(kind, h),
    issuedDay: issuedDay, eventDay: eventDay, eventTxt: _bqoDate(eventDay),
    tables: tables, guests: p.guests, perGuest: perGuest,
    total: p.total, deposit: p.deposit, balance: p.balance,
    depositRate: kind.depositRate,
    foodCost: p.foodCost, laborCost: p.laborCost,
    net: p.total - p.foodCost - p.laborCost,
    seats: seats, area: Math.round(area), capacity: capacity,
    capTables: capTables, rating: Math.round(rating * 10) / 10,
    revenue: Math.round(revenue),
    occupyPct: seats ? Math.round(p.guests / seats * 100) : 0,
    why: why, desc: kind.desc,
  };
}
function _bqoParseInquiryId(id) {
  if (_bqoBadId(id)) return null;
  var m = /^bq-(.+)-(\d+)-(wedding|company|birthday)$/.exec(String(id));
  if (!m || _bqoBadId(m[1])) return null;
  return { storeId: m[1], issuedDay: Math.floor(+m[2]), kind: m[3] };
}
/* 同店同日已有宴会（本处已接单或旧团餐包场）就不能再叠。只读核对。 */
function _bqoClash(storeId, eventDay, exceptId) {
  var st = _bqoPeek();
  if (st) {
    var hit = null;
    st.bookings.forEach(function (b) {
      if (b.status === 'booked' && String(b.storeId) === String(storeId) &&
          b.eventDay === eventDay && b.id !== exceptId) hit = b;
    });
    if (hit) return { type: 'banquet', booking: hit };
  }
  try {
    var so = (typeof GAME !== 'undefined' && GAME.state) ? GAME.state.storeops : null;
    var rec = (so && so.banquet && so.banquet.active) ? so.banquet.active[String(storeId)] : null;
    if (rec && typeof rec.eventDay === 'number' && rec.eventDay === eventDay && !rec.cancelled) {
      return { type: 'legacy', booking: null };
    }
  } catch (e) {}
  return null;
}
function _bqoCancelTermsText() {
  return '客人提前 7 天以上取消定金全退，提前 3 到 6 天退一半，提前不到 3 天定金不退；' +
    '我们毁约定金全退、再赔合同额两成，还伤客人印象。';
}
/* 报价预检（纯读，不动钱不落键）：桌数/日期可按与客人谈定的
 * 改（opts.tables / opts.eventDay），超座、叠单、过期都明说。 */
function banquetOpsQuote(inquiryId, opts) {
  opts = _bqoOpts(opts);
  var today = _bqoDay();
  var fail = function (msg) { return { ok: false, reason: 'none', msg: msg, today: today }; };
  var parsed = _bqoParseInquiryId(inquiryId);
  if (!parsed) return fail('这张询单没找着，先看今天的询单名单再定。');
  var store = _bqoStoreById(parsed.storeId);
  if (!store) return fail('询单里那家店没找着，先看门店名单再定。');
  if (parsed.issuedDay !== today) {
    return fail('这张询单是 ' + _bqoDate(parsed.issuedDay) + ' 问的，当天没回话客人已经另找别家了，看今天的新询单。');
  }
  if (!_bqoOpen(store)) return fail(String(store.name || '这家店') + '眼下没在营业，接不了宴会。');
  var q = _bqoInquiryOf(store, today);
  var kind = _bqoKind(q.kind);
  var tables = q.tables, eventDay = q.eventDay;
  if (opts.tables != null) {
    if (!Number.isInteger(opts.tables) || opts.tables < 1 || opts.tables > _bqoParams.maxTables) {
      return fail('桌数定 1 到 ' + _bqoParams.maxTables + ' 桌，定准了再接。');
    }
    tables = opts.tables;
  }
  if (opts.eventDay != null) {
    if (!Number.isInteger(opts.eventDay) || opts.eventDay <= today ||
        opts.eventDay > today + _bqoParams.maxLeadDays) {
      return fail('举办日子定在明天到 ' + _bqoParams.maxLeadDays + ' 天内，太近备不了菜、太远客人也定不准。');
    }
    eventDay = opts.eventDay;
  }
  var p = _bqoPrice(kind, tables, q.perGuest);
  var overSeat = p.guests > q.capacity;
  var clash = _bqoClash(store.id, eventDay, null);
  var st = _bqoPeek();
  var already = !!(st && st.bookings.some(function (b) {
    return b.inquiryId === q.id;
  }));
  var alreadyCancelled = !!(st && st.bookings.some(function (b) {
    return b.inquiryId === q.id && b.status === 'cancelled';
  }));
  var declined = !!(st && st.declined.some(function (x) { return x.id === q.id; }));
  var factor = Math.max(_bqoParams.trafficFloor,
    1 - _bqoParams.trafficCut * Math.min(1, q.seats ? p.guests / q.seats : 1));
  var canAccept = !overSeat && !clash && !already && !declined;
  var blockMsg = alreadyCancelled ? '这单已经取消了，客人另找别家了，不能再接。'
    : already ? '这单已经接下了，台账里能看到，别重复接。'
    : declined ? '这单已经婉拒了，客人另找别家了。'
    : overSeat ? q.storeName + '大厅真能坐下约 ' + q.capacity + ' 人（' + q.seats + ' 个座' +
        (q.area ? '、' + q.area + ' 平米' : '') + '），' + tables + ' 桌 ' + p.guests +
        ' 人坐不下，要么减桌数、要么婉拒，别硬接。'
    : clash ? q.storeName + _bqoDate(eventDay) + '已经订了' +
        (clash.type === 'legacy' ? '团餐包场' : _bqoKind(clash.booking.kind).name) +
        '，同一家店同一天摆不了两场，换个日子或婉拒。'
    : '';
  return {
    ok: true, canAccept: canAccept, blockMsg: blockMsg, today: today,
    id: q.id, storeId: q.storeId, storeName: q.storeName, city: q.city,
    kind: q.kind, kindName: q.kindName, guestName: q.guestName,
    issuedDay: q.issuedDay, eventDay: eventDay, eventTxt: _bqoDate(eventDay),
    tables: tables, guests: p.guests, perGuest: q.perGuest,
    total: p.total, deposit: p.deposit, balance: p.balance,
    depositRate: kind.depositRate,
    depositPct: Math.round(kind.depositRate * 100),
    foodCost: p.foodCost, laborCost: p.laborCost,
    net: p.total - p.foodCost - p.laborCost,
    seats: q.seats, area: q.area, capacity: q.capacity, capTables: q.capTables,
    rating: q.rating, revenue: q.revenue,
    occupyPct: q.seats ? Math.round(p.guests / q.seats * 100) : 0,
    trafficFactor: Math.round(factor * 10000) / 10000,
    trafficCutPct: Math.round((1 - factor) * 1000) / 10,
    overSeat: overSeat, clash: !!clash, alreadyBooked: already, declined: declined,
    why: q.why, desc: q.desc, cancelTerms: _bqoCancelTermsText(),
  };
}
function _bqoBookingRow(b, today) {
  var kind = _bqoKind(b.kind);
  var daysBefore = b.eventDay - today;
  var refundNow = daysBefore >= 7 ? b.deposit
    : daysBefore >= 3 ? Math.round(b.deposit / 2) : 0;
  return {
    id: b.id, inquiryId: b.inquiryId, storeId: b.storeId, storeName: b.storeName,
    kind: b.kind, kindName: kind.name, guestName: b.guestName,
    tables: b.tables, guests: b.guests, perGuest: b.perGuest,
    total: b.total, deposit: b.deposit, balance: b.balance,
    depositPct: Math.round(kind.depositRate * 100),
    foodCost: b.foodCost, laborCost: b.laborCost,
    net: b.total - b.foodCost - b.laborCost,
    bookDay: b.bookDay, bookTxt: _bqoDate(b.bookDay),
    eventDay: b.eventDay, eventTxt: _bqoDate(b.eventDay),
    status: b.status,
    statusTxt: b.status === 'done' ? '已办完，尾款与食材人工都结清了'
      : b.status === 'cancelled'
        ? (b.cancelBy === 'boss' ? '我们毁约了，定金退回、赔付已付' : '客人取消了，定金按规矩处理了')
        : b.eventDay < today ? '已办完，等结算尾款'
        : b.eventDay === today ? '今天举办，散客座位留少一些'
        : '已接单，' + (b.eventDay - today) + ' 天后举办',
    daysBefore: daysBefore,
    customerRefundNow: b.status === 'booked' ? refundNow : 0,
    bossRefundNow: b.status === 'booked' ? b.deposit : 0,
    bossPenaltyNow: b.status === 'booked' ? Math.round(b.total * _bqoParams.bossPenaltyRate) : 0,
    refund: b.refund, penalty: b.penalty, cancelBy: b.cancelBy,
    settledDay: b.settledDay,
    settledTxt: b.settledDay == null ? '' : _bqoDate(b.settledDay),
  };
}
/* 一屏读数（只读）：今天的询单、已接的宴会、台账。不落键。 */
function banquetOpsView() {
  var today = _bqoDay();
  var st = _bqoPeek();
  var declinedIds = {}, bookedInquiryIds = {};
  if (st) {
    st.declined.forEach(function (x) { declinedIds[x.id] = 1; });
    st.bookings.forEach(function (b) {
      if (b.inquiryId) bookedInquiryIds[b.inquiryId] = 1;
    });
  }
  var inquiries = _bqoStores().filter(_bqoOpen).map(function (s) {
    return banquetOpsQuote(_bqoInquiryOf(s, today).id);
  }).filter(function (q) {
    return q.ok && !declinedIds[q.id] && !bookedInquiryIds[q.id];
  });
  inquiries.sort(function (a, b) { return b.total - a.total; });
  inquiries = inquiries.slice(0, _bqoParams.inquiryCap);
  var bookings = (st ? st.bookings : []).map(function (b) { return _bqoBookingRow(b, today); });
  bookings.sort(function (a, b) { return b.eventDay - a.eventDay; });
  var upcoming = bookings.filter(function (b) { return b.status === 'booked'; });
  upcoming.sort(function (a, b) { return a.eventDay - b.eventDay; });
  var stats = st ? st.stats : _bqoBlank(today).stats;
  return {
    today: today, dateTxt: _bqoDate(today), engaged: !!st,
    inquiries: inquiries, bookings: bookings, upcoming: upcoming,
    kinds: _bqoKinds.map(function (k) {
      return { id: k.id, name: k.name, desc: k.desc,
        depositPct: Math.round(k.depositRate * 100) };
    }),
    cancelTerms: _bqoCancelTermsText(),
    stats: stats,
    netCash: stats.depositIn + stats.balanceIn - stats.foodCost -
      stats.laborCost - stats.refundOut - stats.penaltyOut,
    log: st ? st.log.slice(0, 6) : [],
  };
}
function banquetOpsKpis() {
  var v = banquetOpsView();
  var next = v.upcoming.length ? v.upcoming[0] : null;
  return [
    ['今天待回询单', v.inquiries.length ? v.inquiries.length + ' 单' : '暂无'],
    ['已订未办', v.upcoming.length ? v.upcoming.length + ' 场' : '暂无'],
    ['下一场', next ? next.storeName + ' ' + next.eventTxt : '还没订下'],
    ['宴会净进账', v.stats.accepted ? _bqoMoney(v.netCash) : '还没接过单'],
  ];
}
/* 因果单一出口：举办日包场占座只从这里压散客来客，封顶八成
 * 半。没接过单恒为 1；取消的单不占座，办完的单举办日照样
 * 算占过座（那天座位确实留给了宴会客人）。 */
function banquetOpsTrafficFactor(storeOrId, day) {
  var st = _bqoPeek();
  if (!st) return 1;
  var store = (storeOrId && typeof storeOrId === 'object') ? storeOrId : _bqoStoreById(storeOrId);
  if (!store || _bqoBadId(store.id) || !_bqoOpen(store)) return 1;
  var d = (day == null) ? _bqoDay() : Math.round(_bqoNum(day, 0, 100000, _bqoDay()));
  var seats = _bqoSeats(store);
  var f = 1;
  st.bookings.forEach(function (b) {
    if (b.eventDay !== d || String(b.storeId) !== String(store.id)) return;
    if (b.status !== 'booked' && b.status !== 'done') return;
    var occupy = Math.min(1, seats ? b.guests / seats : 1);
    f *= Math.max(_bqoParams.trafficFloor, 1 - _bqoParams.trafficCut * occupy);
  });
  return Math.round(Math.max(_bqoParams.trafficFloor, Math.min(1, f)) * 10000) / 10000;
}
function banquetOpsEffect() {
  var v = banquetOpsView();
  var byStore = {};
  _bqoStores().forEach(function (s) {
    var f = banquetOpsTrafficFactor(s, v.today);
    if (f !== 1) byStore[String(s.id)] = f;
  });
  return {
    engaged: v.engaged, inquiries: v.inquiries.length,
    upcoming: v.upcoming.length, trafficByStore: byStore,
    netCash: v.netCash, stats: v.stats,
  };
}
/* 老板亲手接单：先报价预检、过大额门，全过了定金才真入现金。
 * 拒绝时不落键、一分不动。 */
function banquetOpsAccept(inquiryId, opts) {
  opts = _bqoOpts(opts);
  var q = banquetOpsQuote(inquiryId, opts);
  if (!q.ok) return q;
  if (!q.canAccept) return { ok: false, reason: 'blocked', msg: q.blockMsg, today: q.today };
  var stCap = _bqoPeek();
  if (stCap && stCap.bookings.length >= _bqoParams.bookingCap &&
      !stCap.bookings.some(function (b) { return b.status !== 'booked'; })) {
    return { ok: false, reason: 'blocked', today: q.today,
      msg: '台账里没办完的宴会已经排满了，先把手头的办完再接新单。' };
  }
  var what = '接下' + q.storeName + '的' + q.kindName;
  var blocked = _bqoGate(q.total, opts, what);
  if (blocked) return blocked;
  var why = '宴会定金：' + q.guestName + '在' + q.storeName + '订' + q.kindName +
    ' ' + q.tables + ' 桌（' + q.eventTxt + '举办，合同额 ' + _bqoMoney(q.total) + '）';
  if (!_bqoEarn(q.deposit, why)) {
    _bqoGateRollback(opts);
    return { ok: false, reason: 'cash', msg: what + '没办成，定金没入账，稍后再办。' };
  }
  _bqoGateCommit(opts);
  var st = _bqoEnsure();
  var booking = {
    id: 'bqo-' + (++st.seq), inquiryId: q.id,
    storeId: q.storeId, storeName: q.storeName, kind: q.kind,
    guestName: q.guestName, tables: q.tables, guests: q.guests,
    perGuest: q.perGuest, total: q.total, deposit: q.deposit,
    balance: q.balance, foodCost: q.foodCost, laborCost: q.laborCost,
    bookDay: q.today, eventDay: q.eventDay, status: 'booked',
    balancePaid: false, foodPaid: false, laborPaid: false,
    settledDay: null, settleWarned: false, cancelWarned: false,
    cancelBy: null, refund: 0, penalty: 0, impulseApplied: false,
  };
  st.bookings.unshift(booking);
  while (st.bookings.length > _bqoParams.bookingCap) {
    var evictAt = -1;
    for (var ei = st.bookings.length - 1; ei >= 0; ei--) {
      if (st.bookings[ei].status !== 'booked') { evictAt = ei; break; }
    }
    if (evictAt < 0) break; /* 没办完的单不许挤掉，定金义务不能凭空没了 */
    st.bookings.splice(evictAt, 1);
  }
  st.stats.accepted++;
  st.stats.depositIn += q.deposit;
  var text = q.guestName + '在' + q.storeName + '订下' + q.kindName + '：' + q.eventTxt +
    '举办，' + q.tables + ' 桌 ' + q.guests + ' 人，人均 ' + _bqoMoney(q.perGuest) +
    '，合同额 ' + _bqoMoney(q.total) + '。定金 ' + q.depositPct + '% 共 ' +
    _bqoMoney(q.deposit) + ' 已入账，尾款 ' + _bqoMoney(q.balance) + ' 举办日结清；' +
    '食材约 ' + _bqoMoney(q.foodCost) + '、加班人工约 ' + _bqoMoney(q.laborCost) +
    ' 举办日真扣，整单约净进 ' + _bqoMoney(q.net) + '。代价也明说：举办日大厅约' +
    q.occupyPct + '% 座位留给宴会客人，散客来客约少百分之' + q.trafficCutPct + '。' +
    '取消规矩：' + _bqoCancelTermsText();
  _bqoLog(st, q.today, text);
  return { ok: true, id: booking.id, deposit: q.deposit, total: q.total,
    balance: q.balance, eventDay: q.eventDay, eventTxt: q.eventTxt,
    msg: '✔ ' + text };
}
/* 老板亲手婉拒：不收钱、不伤印象，只是这单没了。 */
function banquetOpsDecline(inquiryId) {
  var q = banquetOpsQuote(inquiryId);
  if (!q.ok) return q;
  if (q.alreadyBooked) return { ok: false, reason: 'blocked', msg: '这单已经接下了，定金都收了；真办不了走毁约，规矩在台账里明说。' };
  if (q.declined) return { ok: false, reason: 'blocked', msg: '这单已经婉拒了，客人另找别家了。' };
  var st = _bqoEnsure();
  st.declined.unshift({ id: q.id, day: q.today });
  if (st.declined.length > _bqoParams.declinedCap) st.declined.length = _bqoParams.declinedCap;
  st.stats.declined++;
  var text = '婉拒了' + q.guestName + '在' + q.storeName + '的' + q.kindName + '询单（' +
    q.eventTxt + '、' + q.tables + ' 桌、合同额 ' + _bqoMoney(q.total) +
    '），没收一分钱，客人另找别家；' + q.eventTxt + '的大厅照常接散客。';
  _bqoLog(st, q.today, text);
  return { ok: true, id: q.id, msg: '✔ ' + text };
}
/* 取消预览（纯读）：现在取消退多少、赔多少，先说清再动手。 */
function banquetOpsCancelPreview(bookingId, by) {
  var today = _bqoDay();
  var st = _bqoPeek();
  var b = null;
  if (st) st.bookings.forEach(function (x) { if (x.id === bookingId) b = x; });
  if (!b) return { ok: false, reason: 'none', msg: '这单宴会没找着，先看台账再定。' };
  var row = _bqoBookingRow(b, today);
  var boss = by === 'boss';
  return {
    ok: true, id: b.id, by: boss ? 'boss' : 'customer', booking: row,
    refund: boss ? row.bossRefundNow : row.customerRefundNow,
    penalty: boss ? row.bossPenaltyNow : 0,
    daysBefore: row.daysBefore,
    msg: b.status !== 'booked' ? '这单已经' + (b.status === 'done' ? '办完了' : '取消了') + '，不用再取消。'
      : boss ? '我们毁约：定金 ' + _bqoMoney(row.bossRefundNow) + ' 全退，再赔合同额两成 ' +
          _bqoMoney(row.bossPenaltyNow) + '，共出 ' +
          _bqoMoney(row.bossRefundNow + row.bossPenaltyNow) + '，还伤客人印象。'
      : row.daysBefore >= 7 ? '客人提前 ' + row.daysBefore + ' 天取消，定金 ' +
          _bqoMoney(b.deposit) + ' 全退。'
      : row.daysBefore >= 3 ? '客人提前 ' + row.daysBefore + ' 天取消，定金退一半 ' +
          _bqoMoney(row.customerRefundNow) + '，另一半留下补备菜排班的损失。'
      : '离举办只剩 ' + Math.max(0, row.daysBefore) + ' 天，菜都备下了，定金 ' +
          _bqoMoney(b.deposit) + ' 按规矩不退。',
  };
}
/* 取消一单：客人取消按提前天数退定金；老板毁约全退加赔两成、
 * 伤印象只经既有顾客印象一处封顶。钱不够退就先不取消，
 * 一分不动、单子还在。 */
function banquetOpsCancel(bookingId, opts) {
  opts = _bqoOpts(opts);
  var by = opts.by === 'boss' ? 'boss' : 'customer';
  var today = _bqoDay();
  var st0 = _bqoPeek();
  var b0 = null;
  if (st0) st0.bookings.forEach(function (x) { if (x.id === bookingId) b0 = x; });
  if (!b0) return { ok: false, reason: 'none', msg: '这单宴会没找着，先看台账再定。' };
  if (b0.status === 'booked' && b0.eventDay < today) {
    banquetOpsTick(today); /* 已办完的先结算，不能拿取消赖尾款 */
    return { ok: false, reason: 'done', msg: b0.guestName + '的' + _bqoKind(b0.kind).name +
      _bqoDate(b0.eventDay) + '已经办完了，尾款与食材人工按账结算，不能再取消。' };
  }
  if (b0.status !== 'booked') {
    return { ok: false, reason: 'done', msg: '这单已经' +
      (b0.status === 'done' ? '办完了' : '取消了') + '，不用再取消。' };
  }
  var prev = banquetOpsCancelPreview(bookingId, by);
  var out = prev.refund + prev.penalty;
  var what = by === 'boss' ? '毁约' + b0.guestName + '的' + _bqoKind(b0.kind).name
    : '给' + b0.guestName + '退定金';
  if (by === 'boss' && out > 0) {
    var blocked = _bqoGate(out, opts, what);
    if (blocked) return blocked;
  }
  var cash = _bqoCash();
  if (out > 0 && cash != null && cash < out) {
    if (by === 'boss') _bqoGateRollback(opts);
    return { ok: false, reason: 'cash', cost: out, cash: cash,
      msg: '账上现金只有 ' + _bqoMoney(cash) + '，' + what + '要出 ' + _bqoMoney(out) +
        '，先把现金腾出来再办，单子还在、一分没动。' };
  }
  if (prev.refund > 0 && !_bqoSpend(prev.refund,
      '宴会退定金：' + b0.guestName + '在' + b0.storeName + '的' + _bqoKind(b0.kind).name +
      (by === 'boss' ? '我们毁约，定金全退' : '客人取消，按规矩退'), 'refund')) {
    if (by === 'boss') _bqoGateRollback(opts);
    return { ok: false, reason: 'cash', msg: what + '没办成，钱一分没动，单子还在。' };
  }
  if (prev.penalty > 0 && !_bqoSpend(prev.penalty,
      '宴会毁约赔付：' + b0.guestName + '在' + b0.storeName + '的' + _bqoKind(b0.kind).name +
      '我们毁约，赔合同额两成', 'misc')) {
    /* 定金已退、赔付没出成：台账如实记，单子照样取消，不重复退。 */
    prev.penalty = 0;
  }
  if (by === 'boss') _bqoGateCommit(opts);
  var st = _bqoEnsure();
  var b = null;
  st.bookings.forEach(function (x) { if (x.id === bookingId) b = x; });
  b.status = 'cancelled';
  b.cancelBy = by;
  b.refund = prev.refund;
  b.penalty = prev.penalty;
  st.stats.cancelled++;
  st.stats.refundOut += prev.refund;
  st.stats.penaltyOut += prev.penalty;
  var impulseTxt = '';
  if (by === 'boss' && !b.impulseApplied) {
    b.impulseApplied = true;
    var applied = 0;
    try {
      if (typeof GAME !== 'undefined' && GAME.mut && GAME.mut.customers &&
          typeof GAME.mut.customers.addImpulse === 'function') {
        applied = GAME.mut.customers.addImpulse(b.storeId, null,
          _bqoParams.breachImpulse, null, 'banquetBreach') || 0;
      }
    } catch (e) {}
    if (!applied) {
      try {
        if (typeof CUST !== 'undefined' && CUST && typeof CUST.addImpulse === 'function') {
          applied = CUST.addImpulse(b.storeId, null,
            _bqoParams.breachImpulse, null, 'banquetBreach') || 0;
        }
      } catch (e) {}
    }
    impulseTxt = applied
      ? '客人对' + b.storeName + '的印象伤了一截，往后一阵子散客会记着这事。'
      : '客人印象那边眼下记不上，只在台账里留了这笔毁约，往后接单要更谨慎。';
  }
  var text = by === 'boss'
    ? '我们毁约了' + b.guestName + '在' + b.storeName + '的' + _bqoKind(b.kind).name +
      '（原定' + _bqoDate(b.eventDay) + '、' + b.tables + ' 桌）：定金 ' +
      _bqoMoney(prev.refund) + ' 全退，再赔 ' + _bqoMoney(prev.penalty) + '。' + impulseTxt
    : b.guestName + '取消了在' + b.storeName + '的' + _bqoKind(b.kind).name +
      '（原定' + _bqoDate(b.eventDay) + '、' + b.tables + ' 桌）：' + prev.msg +
      _bqoDate(b.eventDay) + '的大厅空出来了，照常接散客。';
  _bqoLog(st, today, text);
  return { ok: true, id: b.id, by: by, refund: prev.refund, penalty: prev.penalty,
    msg: '✔ ' + text };
}
/* 日界 / 懒结算：举办日到的宴会结算尾款、食材、人工，只结
 * 一次；跳天补结不重复。现金连尾款一起都不够付食材人工时
 * 先挂着等现金回来，不硬扣、不重复入账。没接过单只看不落键。 */
function banquetOpsTick(day) {
  var out = { settled: 0, pending: 0 };
  if (!_bqoHasState()) return out;
  var st = _bqoEnsure();
  if (!st) return out;
  var today = (day == null) ? _bqoDay() : Math.round(_bqoNum(day, 0, 100000, _bqoDay()));
  /* 客人取消是客人的事，不是老板能点的：少数单子客人会自己改主意，
   * 哪天取消由这张询单定死，同一单每次算都一样；退款按取消那天
   * 离举办还有几天算，退不出就挂着下次再退，不假装取消了。 */
  st.bookings.forEach(function (b) {
    if (b.status !== 'booked' || today >= b.eventDay) return;
    var span = b.eventDay - b.bookDay;
    if (span < 3) return;
    var h = _bqoHash((b.inquiryId || b.id) + '|cancel');
    if (h % 100 >= 8) return;
    var cancelDay = b.bookDay + 1 + (h % (span - 1));
    if (today < cancelDay) return;
    var daysBefore = b.eventDay - cancelDay;
    var refund = daysBefore >= 7 ? b.deposit
      : daysBefore >= 3 ? Math.round(b.deposit / 2) : 0;
    if (refund > 0 && !_bqoSpend(refund,
        '宴会退定金：' + b.guestName + '在' + b.storeName + '的' +
        _bqoKind(b.kind).name + '客人取消，按规矩退', 'refund')) {
      if (!b.cancelWarned) {
        b.cancelWarned = true;
        _bqoLog(st, today, b.guestName + '取消了在' + b.storeName + '的' +
          _bqoKind(b.kind).name + '，该退定金 ' + _bqoMoney(refund) +
          '，可账上现金不够退，先挂着，现金回来再退。');
      }
      out.pending++;
      return;
    }
    b.status = 'cancelled';
    b.cancelBy = 'customer';
    b.refund = refund;
    st.stats.cancelled++;
    st.stats.refundOut += refund;
    out.cancelled = (out.cancelled || 0) + 1;
    _bqoLog(st, cancelDay, b.guestName + '取消了在' + b.storeName + '的' +
      _bqoKind(b.kind).name + '（原定' + _bqoDate(b.eventDay) + '、' + b.tables +
      ' 桌）：' + (refund >= b.deposit ? '提前够久，定金 ' + _bqoMoney(refund) + ' 全退。'
        : refund > 0 ? '定金退一半 ' + _bqoMoney(refund) + '，另一半留下补备菜排班的损失。'
        : '离举办太近，定金 ' + _bqoMoney(b.deposit) + ' 按规矩不退。') +
      _bqoDate(b.eventDay) + '的大厅空出来了，照常接散客。');
  });
  st.bookings.slice().sort(function (a, b) { return a.eventDay - b.eventDay; }).forEach(function (b) {
    if (b.status !== 'booked' || b.eventDay > today) return;
    var kind = _bqoKind(b.kind);
    var need = (b.foodPaid ? 0 : b.foodCost) + (b.laborPaid ? 0 : b.laborCost);
    var cash = _bqoCash();
    var incoming = b.balancePaid ? 0 : b.balance;
    if (cash != null && cash + incoming < need) {
      out.pending++;
      if (!b.settleWarned) {
        b.settleWarned = true;
        _bqoLog(st, today, b.guestName + '在' + b.storeName + '的' + kind.name +
          _bqoDate(b.eventDay) + '办完了，可账上现金加上尾款 ' + _bqoMoney(b.balance) +
          ' 还不够付食材 ' + _bqoMoney(b.foodCost) + ' 与人工 ' + _bqoMoney(b.laborCost) +
          '，先挂着，现金回来再结算，不重复入账。');
      }
      return;
    }
    if (!b.balancePaid) {
      if (!_bqoEarn(b.balance, '宴会尾款：' + b.guestName + '在' + b.storeName + '的' +
          kind.name + '办完结清（' + b.tables + ' 桌，合同额 ' + _bqoMoney(b.total) + '）')) {
        out.pending++;
        return;
      }
      b.balancePaid = true;
      st.stats.balanceIn += b.balance;
    }
    if (!b.foodPaid) {
      if (!_bqoSpend(b.foodCost, '宴会食材：' + b.storeName + kind.name + ' ' +
          b.tables + ' 桌备菜', 'food')) { out.pending++; return; }
      b.foodPaid = true;
      st.stats.foodCost += b.foodCost;
    }
    if (!b.laborPaid) {
      if (!_bqoSpend(b.laborCost, '宴会人工：' + b.storeName + kind.name +
          '加班摆台收台', 'labor')) { out.pending++; return; }
      b.laborPaid = true;
      st.stats.laborCost += b.laborCost;
    }
    b.status = 'done';
    b.settledDay = today;
    st.stats.done++;
    out.settled++;
    _bqoLog(st, b.eventDay, b.guestName + '在' + b.storeName + '的' + kind.name +
      '办完了：' + b.tables + ' 桌 ' + b.guests + ' 人，尾款 ' + _bqoMoney(b.balance) +
      ' 入账，食材 ' + _bqoMoney(b.foodCost) + '、加班人工 ' + _bqoMoney(b.laborCost) +
      ' 已扣；加上先收的定金 ' + _bqoMoney(b.deposit) + '，整单净进 ' +
      _bqoMoney(b.total - b.foodCost - b.laborCost) + '。那天大厅座位留给了宴会客人，散客少来了一截。');
  });
  if (today > st.lastTickDay) st.lastTickDay = today;
  return out;
}

/* 宴会卡：今天的询单、已接的宴会、取消规矩摆在眼前。打开时
 * 先懒结算，与日界同一套账；没接过单时只看不落键。 */
function banquetOpsHTML() {
  banquetOpsTick();
  var v = banquetOpsView();
  var msg = _bqoMsg;
  _bqoMsg = '';
  var kpi = function (label, val, sub) {
    return '<div style="flex:1;min-width:120px"><div style="font-size:11.5px;color:var(--mut);font-weight:700">' + label + '</div>' +
      '<div style="font-size:17px;font-weight:800">' + val + '</div>' +
      '<div style="font-size:11px;color:var(--mut);font-weight:700">' + sub + '</div></div>';
  };
  var btn = 'min-height:44px';
  var inquiryRows = v.inquiries.map(function (q) {
    var block = q.canAccept ? ''
      : '<br><small style="color:var(--mut)"><b>⚠ 接不了：</b>' + _bqoEsc(q.blockMsg) + '</small>';
    return '<div class="kvR"><span><b>' + _bqoEsc(q.storeName) + ' · ' + q.kindName + '</b> ' +
      '<small style="color:var(--mut)">' + _bqoEsc(q.guestName) + ' · ' + q.eventTxt + '举办 · ' +
      q.tables + ' 桌 ' + q.guests + ' 人 · 人均 ' + _bqoMoney(q.perGuest) + '</small><br>' +
      '<small style="color:var(--mut)">合同额 ' + _bqoMoney(q.total) + '，定金 ' + q.depositPct +
      '% 先收 ' + _bqoMoney(q.deposit) + '，尾款 ' + _bqoMoney(q.balance) + ' 举办日结清；食材约 ' +
      _bqoMoney(q.foodCost) + '、人工约 ' + _bqoMoney(q.laborCost) + '，约净进 ' + _bqoMoney(q.net) +
      '。举办日占座约' + q.occupyPct + '%，散客来客约少百分之' + q.trafficCutPct + '。' +
      _bqoEsc(q.why.join('；')) + '。</small>' + block + '</span>' +
      '<span style="display:flex;gap:6px;flex-wrap:wrap">' +
      '<button class="actBtn" data-bqo-accept="' + _bqoEsc(q.id) + '" style="' + btn + '"' +
      (q.canAccept ? '' : ' disabled aria-disabled="true"') + '>接单收定金</button>' +
      '<button class="actBtn" data-bqo-decline="' + _bqoEsc(q.id) + '" style="' + btn + '">婉拒</button>' +
      '</span></div>';
  }).join('');
  var bookingRows = v.bookings.slice(0, 6).map(function (b) {
    var actions = b.status === 'booked'
      ? '<span style="display:flex;gap:6px;flex-wrap:wrap">' +
        '<button class="actBtn" data-bqo-cancel-boss="' + _bqoEsc(b.id) + '" style="' + btn + '">我们毁约</button></span>'
      : '';
    return '<div class="kvR"><span><b>' + _bqoEsc(b.storeName) + ' · ' + b.kindName + '</b> ' +
      '<small style="color:var(--mut)">' + _bqoEsc(b.guestName) + ' · ' + b.eventTxt + ' · ' +
      b.tables + ' 桌 ' + b.guests + ' 人</small><br><small style="color:var(--mut)">合同额 ' +
      _bqoMoney(b.total) + '，定金已收 ' + _bqoMoney(b.deposit) + '，尾款 ' + _bqoMoney(b.balance) +
      '；' + _bqoEsc(b.statusTxt) +
      (b.status === 'booked' ? '。现在客人取消退 ' + _bqoMoney(b.customerRefundNow) +
        '，我们毁约退 ' + _bqoMoney(b.bossRefundNow) + ' 再赔 ' + _bqoMoney(b.bossPenaltyNow) : '') +
      '。</small></span>' + actions + '</div>';
  }).join('');
  var next = v.upcoming.length ? v.upcoming[0] : null;
  return '<div class="miniCard glass" id="bqoCard" style="margin-bottom:12px"><h4>宴会团餐预订</h4>' +
    '<div style="display:flex;gap:12px;flex-wrap:wrap;margin:6px 0">' +
    kpi('今天待回询单', v.inquiries.length ? v.inquiries.length + ' 单' : '暂无',
      v.inquiries.length ? '询单当天有效，不回话客人另找别家' : '有客人问宴会会摆在这里') +
    kpi('已订未办', v.upcoming.length ? v.upcoming.length + ' 场' : '暂无',
      next ? '下一场 ' + _bqoEsc(next.storeName) + ' ' + next.eventTxt : '接单先收定金锁日子') +
    kpi('宴会净进账', v.stats.accepted ? _bqoMoney(v.netCash) : '还没接过单',
      v.stats.accepted ? '定金尾款减食材人工退赔后的现金净额' : '婚宴定金三成、公司团餐两成、生日宴两成半') +
    kpi('办完 / 取消', v.stats.done + ' 场 / ' + v.stats.cancelled + ' 单',
      v.stats.declined ? '婉拒过 ' + v.stats.declined + ' 单' : '婉拒不收钱不伤印象') +
    '</div>' +
    '<div class="cpNote" style="margin:6px 0">客人按大厅座位、面积、评分找上门问宴会，桌数、人均、日子、定金几成一次说清。' +
    '接单定金先入账，举办日尾款入账、食材与加班人工真扣，整单只算这一笔账；举办日座位留给宴会客人，散客来客会少一截，整店坐满也只压到八成半。' +
    '同一家店同一天摆不了两场，桌数超了大厅能坐下的人数就别硬接。取消规矩：' + _bqoEsc(v.cancelTerms) + '</div>' +
    '<div class="toolRow"><span class="cnt bqoMsg">' + _bqoEsc(msg) + '</span></div>' +
    '<h4 style="margin-top:14px">今天的询单</h4>' +
    (inquiryRows || '<div style="font-size:12px;color:var(--mut);font-weight:700">今天还没有客人问宴会。等大厅口碑再旺些，婚宴团餐会自己找上门。</div>') +
    '<h4 style="margin-top:14px">宴会台账</h4>' +
    (bookingRows || '<div style="font-size:12px;color:var(--mut);font-weight:700">台账眼下是空的，还没接过宴会单。接下第一单，定金先入账、日子先锁住。</div>') +
    (v.log.length ? '<div style="font-size:11.5px;color:var(--mut);font-weight:700;margin-top:8px">' +
      v.log.slice(0, 3).map(function (x) { return _bqoEsc(_bqoDate(x.day) + ' · ' + x.text); }).join('<br>') + '</div>' : '') +
    '</div>';
}
function _bqoConfirm(text) {
  try { return typeof confirm === 'function' ? !!confirm(text) : false; } catch (e) { return false; }
}
function banquetOpsBind(root, rerender) {
  if (!root || !root.querySelectorAll) return;
  var done = function (m) {
    _bqoMsg = m || '';
    if (typeof rerender === 'function') rerender();
  };
  root.querySelectorAll('[data-bqo-accept]').forEach(function (b) {
    b.addEventListener('click', function () {
      var id = b.getAttribute('data-bqo-accept');
      var q = banquetOpsQuote(id);
      if (!q.ok || !q.canAccept) { done(q.msg || q.blockMsg); return; }
      var text = q.guestName + '在' + q.storeName + '订' + q.kindName + '：' + q.eventTxt +
        '、' + q.tables + ' 桌 ' + q.guests + ' 人、人均 ' + _bqoMoney(q.perGuest) +
        '，合同额 ' + _bqoMoney(q.total) + '。定金 ' + q.depositPct + '% 共 ' +
        _bqoMoney(q.deposit) + ' 先入账，尾款举办日结清，食材人工举办日真扣，约净进 ' +
        _bqoMoney(q.net) + '；举办日散客来客约少百分之' + q.trafficCutPct + '。\n' +
        '取消规矩：' + q.cancelTerms + '\n确认接这单吗？';
      if (!_bqoConfirm(text)) return;
      var r = banquetOpsAccept(id, {});
      if (r && r.needFounderConfirm && _bqoConfirm(r.msg + '\n确认要接这单吗？')) {
        r = banquetOpsAccept(id, { founderConfirmed: true });
      }
      done(r && r.msg);
    });
  });
  root.querySelectorAll('[data-bqo-decline]').forEach(function (b) {
    b.addEventListener('click', function () {
      var r = banquetOpsDecline(b.getAttribute('data-bqo-decline'));
      done(r && r.msg);
    });
  });
  var bindCancel = function (attr, by) {
    root.querySelectorAll('[' + attr + ']').forEach(function (b) {
      b.addEventListener('click', function () {
        var id = b.getAttribute(attr);
        var prev = banquetOpsCancelPreview(id, by);
        if (!prev.ok) { done(prev.msg); return; }
        if (!_bqoConfirm(prev.msg + '\n确认这样办吗？')) return;
        var r = banquetOpsCancel(id, { by: by });
        if (r && r.needFounderConfirm && _bqoConfirm(r.msg + '\n确认要毁约吗？')) {
          r = banquetOpsCancel(id, { by: by, founderConfirmed: true });
        }
        done(r && r.msg);
      });
    });
  };
  bindCancel('data-bqo-cancel-boss', 'boss');
}
/* 运营管理中心页挂载：把宴会卡摆到运营眼前，按钮点完重画。 */
function banquetOpsMount(el, d) {
  if (!el || (d && d.id !== 'ops') || typeof document === 'undefined' || !document.createElement) return;
  var card = document.createElement('div');
  card.innerHTML = '<div id="bqoBox"></div>';
  el.insertBefore(card, el.firstChild);
  var box = card.querySelector('#bqoBox');
  var draw = function () {
    box.innerHTML = banquetOpsHTML();
    banquetOpsBind(box, draw);
  };
  draw();
}
