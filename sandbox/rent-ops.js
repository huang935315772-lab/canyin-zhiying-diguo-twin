/* ================= 商业地产阶梯租金与销售额提成谈判 · v3.22（sandbox/rent-ops.js） =================
 * 每家详细门店的租金可以跟商场/房东重谈成三种样子，老板亲手谈：
 *   ① 固定租金（现状默认，开局零变化）：每月照旧交那一份，不谈不动；
 *   ② 保底加提成：保底是现月租的七成，再按月营收提 6%；
 *   ③ 纯提成：没有保底，按月营收提 9%，商场每季抽查营收对账。
 * 谈不谈得成看这家店真实的营收、口碑与店况：生意越旺，商场越
 * 愿意把租金绑在营收上；把握中等的店商场会还价，提成率多要
 * 一个点；生意太弱的店商场怕收不回租金，直接谈崩，隔一个月
 * 再谈。谈判花几天、交一笔谈判费，真扣钱、过大额聚合门，被拦
 * 或现金不够一分不动、不落键。
 *
 * 账怎么走（防双计，集成组照此接，不要另开扣款路）：
 * 现有固定租金照旧每天在门店日结里按面积扣（sim.js settleDay 的
 * rent 科目），物业那边（storeops/property.js propDayTick）照旧把
 * 实际月租与开局口径的差额补进 rent 科目——这两处本文件都不碰。
 * 本文件只在每个对账月（30 天）到期时算一笔差额、只经
 * _roPost 一处进 rent 科目/公司现金：本月应交（保底 + 提成，
 * 封顶为固定月租的 2.5 倍）减去这个月已按固定租金交掉的那份，
 * 多了补交、少了退回。切到提成后固定租金那份就是这样被抵掉的，
 * 同一份租金不在两处交。签约时把当时的固定月租定格在合同里，
 * 之后续租涨租的差额仍归物业那摊走，不在本文件重复算。
 * 月营收读门店真实累计营收（store.revTotal，日结逐日累进去的
 * 那本账）的对账月增量，不另造营收账；签约与每次对账时只记一
 * 个起算数。公司层面的月损益仍归 finMonthPL，这里只读单店数。
 *
 * 合同规矩：签下后 90 天内不许改；90 天后、12 个月合同期满前
 * 硬要改，谈成时另付一个月保底作违约金（纯提成按固定月租一半）；
 * 到期自动回到固定租金，可免费重谈。纯提成店商场按季抽查流水
 * 与对账单，账实相符就无事（不做虚报营收的玩法）。
 * 因果：提成把固定现金流压力换成随营收走——淡季少交、旺季多
 * 交，交多少全看这家店这个月真实卖了多少。
 *
 * 状态挂 GAME.state.cross.rentops（随全量克隆进存档，存档格式
 * 仍为 1），懒种子：只看不落键、开局零变化；旧档没有这一格照
 * 常打开。文案只写游戏世界里的事（哪家店、商场、保底、提成、
 * 到期日），日期一律年月日。
 * 集成（集成组）：本文件排在 storeops/property.js 之后拼入
 * （读 propLeaseOf 拿现月租与租约样子，读不到时按面积现算）；
 * 拓展建设中心页挂 rentOpsMount(el, d) 一行；日界调
 * rentOpsTick(day) 一行（不调也不丢账，打开拓展页会懒结算，
 * 快进多日按对账月逐月补结、不重复扣）；读档后调
 * rentOpsRestore(存档里的 cross.rentops，旧档传 undefined)。
 * 租金分账点就是上面说的对账月差额一处，不要再去改日结或
 * 物业差额那两处。 */
var RENT_OPS_PARAMS = {
  baseRatio: 0.7,          /* 保底加提成：保底 = 现月租七成 */
  shareRate: 0.06,         /* 保底加提成：月营收提 6% */
  pureRate: 0.09,          /* 纯提成：月营收提 9%，无保底 */
  counterAdd: 0.01,        /* 把握中等时商场还价：提成率多要一个点 */
  counterFixedUp: 0.05,    /* 谈回固定租金被还价时：另收月租 5% 改约费 */
  feeByMode: { fixed: 2000, baseShare: 3000, pureShare: 5000 }, /* 谈判费（元）：跑商场、对流水、改合同 */
  daysByMode: { fixed: 3, baseShare: 5, pureShare: 7 },          /* 谈判要等的天数 */
  cycleDays: 30,           /* 对账月：30 天结一次提成 */
  termDays: 360,           /* 合同期 12 个月（按对账月计） */
  switchCooldownDays: 90,  /* 签下后 90 天内不许改 */
  failCooldownDays: 30,    /* 谈崩后隔一个月再谈 */
  dueCapMul: 2.5,          /* 月应交封顶：固定月租的 2.5 倍，旺季也不交天文数 */
  checkEveryDays: 90,      /* 纯提成店商场按季抽查营收对账 */
  scoreSure: 60,           /* 把握分到这条线：按报价谈成 */
  scoreCounter: 45,        /* 把握分到这条线：商场还价后谈成；再低谈崩 */
  contractCap: 60, talkCap: 40, logCap: 40,
};
var RENT_OPS_MODES = [
  { id: 'fixed', name: '固定租金', desc: '每月照旧交固定那一份，生意好坏都一样' },
  { id: 'baseShare', name: '保底加提成', desc: '保底是现月租七成，再按月营收提 6%，淡季少交、旺季多交' },
  { id: 'pureShare', name: '纯提成', desc: '没有保底，按月营收提 9%，商场每季抽查营收对账' },
];
var roMsg = '';
function _roNum(v, lo, hi, dft) {
  var n = +v;
  if (!isFinite(n)) return dft;
  return Math.max(lo, Math.min(hi, n));
}
function _roBadId(id) {
  return id == null || id === '' || id === '__proto__' || id === 'constructor' || id === 'prototype';
}
function _roDay() {
  try { return Math.floor(GAME.state.time.day); } catch (e) {}
  try { return (typeof gDay !== 'undefined' && isFinite(+gDay)) ? Math.floor(+gDay) : 214; } catch (e) { return 214; }
}
function _roDate(day) {
  try { if (typeof fmtDate === 'function') return fmtDate(day); } catch (e) {}
  var dt = new Date(2026, 4, 4 + (Math.floor(day) - 1));
  return dt.getFullYear() + '年' + (dt.getMonth() + 1) + '月' + dt.getDate() + '日';
}
function _roMoney(n) {
  return '¥' + Math.round(n || 0).toLocaleString('zh-CN');
}
function _roEsc(s) {
  return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
function _roCash() {
  try { return (typeof GAME !== 'undefined' && GAME.state && GAME.state.money) ? (+GAME.state.money.cash || 0) : null; } catch (e) { return null; }
}
function _roStores() {
  try {
    var list = (typeof GAME !== 'undefined' && GAME.state && GAME.state.stores) ? GAME.state.stores.list : null;
    if (Array.isArray(list) && list.length) return list.filter(function (s) { return s && !_roBadId(s.id); });
  } catch (e) {}
  try { return (typeof BIZ !== 'undefined' && BIZ && Array.isArray(BIZ.storesX)) ? BIZ.storesX.filter(function (s) { return s && !_roBadId(s.id); }) : []; } catch (e) { return []; }
}
function _roStore(storeId) {
  var found = null;
  _roStores().forEach(function (s) { if (String(s.id) === String(storeId)) found = s; });
  return found;
}
function _roMode(modeId) {
  var found = null;
  RENT_OPS_MODES.forEach(function (m) { if (m.id === modeId) found = m; });
  return found;
}
/* 这家店现在的租约样子：优先读物业那摊的台账（现月租、自有/
 * 综合体/免租期都在那里），读不到就按开局口径面积现算。 */
function _roLease(store) {
  try {
    if (typeof propLeaseOf === 'function') {
      var l = propLeaseOf(store);
      if (l) return l;
    }
  } catch (e) {}
  var area = Math.max(0, _roNum(store && store.area, 0, 100000, 0));
  return { mode: 'lease', monthlyRent: Math.round(area * 120), freeDaysLeft: 0, endDay: null };
}
function _roFixedMonthly(store) {
  var l = _roLease(store);
  var rent = _roNum(l && l.monthlyRent, 0, 5000000, 0);
  if (rent > 0) return Math.round(rent);
  return Math.round(Math.max(0, _roNum(store && store.area, 0, 100000, 0)) * 120);
}
/* 近月营收推算：按最近一天真实营收推一个月，只用来谈判估价与
 * 界面摆数；真正对账结提成读的是累计营收增量（见文件头）。 */
function _roEstMonthRev(store) {
  return Math.round(Math.max(0, _roNum(store && store.revenue, 0, 10000000, 0)) * RENT_OPS_PARAMS.cycleDays);
}
function _roRevTotal(store) {
  return Math.max(0, _roNum(store && store.revTotal, 0, 1e12, 0));
}
/* 商场愿不愿意谈：营收越旺、口碑越好、店况越稳，把握越大；
 * 纯提成商场担的风险最大，把握先扣一截；谈回固定租金商场最乐意。 */
function _roScore(store, modeId, fixedMonthly) {
  var estRev = _roEstMonthRev(store);
  var ratio = fixedMonthly > 0 ? estRev / fixedMonthly : 0;
  var score = 30 + Math.min(40, ratio * 6);
  score += Math.max(-10, Math.min(15, (_roNum(store && store.rating, 0, 5, 4.2) - 4.0) * 20));
  score += Math.max(-8, Math.min(5, (_roNum(store && store.health, 0, 100, 80) - 75) * 0.2));
  if (modeId === 'pureShare') score -= 15;
  else if (modeId === 'baseShare') score -= 5;
  else score += 20;
  return Math.round(Math.max(5, Math.min(97, score)));
}
/* 一个对账月应交多少：保底 + 提成，封顶固定月租 2.5 倍。
 * 差额 = 应交 − 已按固定租金交掉的那份，只记这一笔差额。 */
function rentOpsDueFor(modeId, baseMonthly, rate, fixedMonthly, monthRev) {
  var fixed = Math.max(0, Math.round(_roNum(fixedMonthly, 0, 5000000, 0)));
  var rev = Math.max(0, _roNum(monthRev, 0, 50000000, 0));
  var base = modeId === 'baseShare' ? Math.max(0, Math.round(_roNum(baseMonthly, 0, 5000000, 0))) : 0;
  var r = modeId === 'fixed' ? 0 : _roNum(rate, 0, 0.3, 0);
  var raw = modeId === 'fixed' ? fixed : Math.round(base + rev * r);
  var cap = Math.round(fixed * RENT_OPS_PARAMS.dueCapMul);
  var due = Math.min(raw, cap);
  return { due: due, rawDue: raw, capped: raw > cap, cap: cap, adj: due - fixed, monthRev: Math.round(rev) };
}
function _roHasState() {
  try { return !!(typeof GAME !== 'undefined' && GAME.state && GAME.state.cross && GAME.state.cross.rentops && typeof GAME.state.cross.rentops === 'object' && !Array.isArray(GAME.state.cross.rentops)); } catch (e) { return false; }
}
function _roBlank() {
  return { v: 1, seq: 0, contracts: {}, talks: [], failUntil: {}, lastSwitch: {},
    stats: { talksDone: 0, signed: 0, broken: 0, settled: 0, adjTotal: 0, checks: 0 },
    log: [] };
}
/* 坏档清洗：原型键、天文数、重复谈判、假合同收回界内。
 * 只清洗已有状态、不给旧档添新格（只看不落键）。 */
function _roClean(st) {
  if (!st || typeof st !== 'object' || Array.isArray(st)) return null;
  st.v = 1;
  st.seq = Math.round(_roNum(st.seq, 0, 1000000, 0));
  var contracts = {};
  var rawC = (st.contracts && typeof st.contracts === 'object' && !Array.isArray(st.contracts)) ? st.contracts : {};
  Object.keys(rawC).slice(0, 200).forEach(function (k) {
    if (_roBadId(k) || Object.keys(contracts).length >= RENT_OPS_PARAMS.contractCap) return;
    var c = rawC[k];
    if (!c || typeof c !== 'object' || Array.isArray(c)) return;
    if (c.mode !== 'baseShare' && c.mode !== 'pureShare') return;
    var startDay = Math.round(_roNum(c.startDay, 0, 100000, 0));
    var fixedM = Math.round(_roNum(c.fixedMonthly, 0, 5000000, 0));
    if (fixedM <= 0) return; /* 没有固定月租的提成合同是假合同，不进账 */
    var rateFloor = c.mode === 'pureShare' ? RENT_OPS_PARAMS.pureRate : RENT_OPS_PARAMS.shareRate;
    contracts[k] = {
      storeId: k, mode: c.mode,
      fixedMonthly: fixedM,
      baseMonthly: c.mode === 'baseShare'
        ? Math.round(_roNum(c.baseMonthly, Math.round(fixedM * RENT_OPS_PARAMS.baseRatio), 5000000,
            Math.round(fixedM * RENT_OPS_PARAMS.baseRatio))) : 0,
      rate: _roNum(c.rate, rateFloor, 0.3, rateFloor),
      startDay: startDay,
      endDay: Math.round(_roNum(c.endDay, startDay, startDay + RENT_OPS_PARAMS.termDays,
        startDay + RENT_OPS_PARAMS.termDays)),
      cycleStartDay: Math.round(_roNum(c.cycleStartDay, startDay, startDay + RENT_OPS_PARAMS.termDays, startDay)),
      revBase: _roNum(c.revBase, 0, 1e12, 0),
      lastSettleDay: c.lastSettleDay == null ? null : Math.round(_roNum(c.lastSettleDay, 0, 100000, 0)),
      lastMonthRev: c.lastMonthRev == null ? null : Math.round(_roNum(c.lastMonthRev, 0, 50000000, 0)),
      lastDue: c.lastDue == null ? null : Math.round(_roNum(c.lastDue, 0, 12500000, 0)),
      lastAdj: c.lastAdj == null ? null : Math.round(_roNum(c.lastAdj, -5000000, 12500000, 0)),
      lastCheckDay: Math.min(_roDay(), Math.round(_roNum(c.lastCheckDay, 0, 100000, startDay))),
      warned: !!c.warned,
    };
  });
  st.contracts = contracts;
  var seenTalk = {}, seenStore = {}, talks = [];
  (Array.isArray(st.talks) ? st.talks : []).forEach(function (t) {
    if (!t || typeof t !== 'object' || Array.isArray(t) || _roBadId(t.id) || seenTalk[t.id]) return;
    if (_roBadId(t.storeId) || seenStore[String(t.storeId)]) return;
    if (!_roMode(t.mode)) return;
    seenTalk[t.id] = 1;
    seenStore[String(t.storeId)] = 1;
    talks.push({
      id: String(t.id), storeId: String(t.storeId), mode: t.mode,
      fee: Math.round(_roNum(t.fee, 0, 1000000, 0)),
      earlyFee: Math.round(_roNum(t.earlyFee, 0,
        Math.round(_roNum(t.fixedMonthly, 0, 5000000, 0)), 0)),
      score: Math.round(_roNum(t.score, 0, 100, 0)),
      fixedMonthly: Math.round(_roNum(t.fixedMonthly, 0, 5000000, 0)),
      startDay: Math.round(_roNum(t.startDay, 0, 100000, 0)),
      dueDay: Math.round(_roNum(t.dueDay, 0, 100000, 0)),
    });
  });
  st.talks = talks.slice(0, RENT_OPS_PARAMS.talkCap);
  var cleanDayMap = function (raw) {
    var out = {};
    var src = (raw && typeof raw === 'object' && !Array.isArray(raw)) ? raw : {};
    Object.keys(src).slice(0, 200).forEach(function (k) {
      if (_roBadId(k) || Object.keys(out).length >= RENT_OPS_PARAMS.contractCap) return;
      out[k] = Math.round(_roNum(src[k], 0, 100000, 0));
    });
    return out;
  };
  st.failUntil = cleanDayMap(st.failUntil);
  st.lastSwitch = cleanDayMap(st.lastSwitch);
  var stats = (st.stats && typeof st.stats === 'object' && !Array.isArray(st.stats)) ? st.stats : {};
  st.stats = {
    talksDone: Math.round(_roNum(stats.talksDone, 0, 100000, 0)),
    signed: Math.round(_roNum(stats.signed, 0, 100000, 0)),
    broken: Math.round(_roNum(stats.broken, 0, 100000, 0)),
    settled: Math.round(_roNum(stats.settled, 0, 100000, 0)),
    adjTotal: Math.round(_roNum(stats.adjTotal, -100000000, 100000000, 0)),
    checks: Math.round(_roNum(stats.checks, 0, 100000, 0)),
  };
  st.log = (Array.isArray(st.log) ? st.log : []).filter(function (x) { return x && typeof x === 'object' && x.text; })
    .slice(0, RENT_OPS_PARAMS.logCap).map(function (x) { return { day: Math.round(_roNum(x.day, 0, 100000, 0)), text: String(x.text).slice(0, 220) }; });
  return st;
}
function _roPeek() {
  if (!_roHasState()) return null;
  try { return _roClean(GAME.state.cross.rentops); } catch (e) { return null; }
}
function _roEnsure() {
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return null;
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object' || Array.isArray(GAME.state.cross)) {
    GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  if (!_roHasState()) GAME.state.cross.rentops = _roBlank();
  return _roClean(GAME.state.cross.rentops);
}
/* 读档后以存档为准：传存档里的 rentops，旧档传 undefined 删掉残留。 */
function rentOpsRestore(saved) {
  if (arguments.length === 0) return _roPeek();
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return null;
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object' || Array.isArray(GAME.state.cross)) {
    GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  if (saved && typeof saved === 'object' && !Array.isArray(saved)) {
    GAME.state.cross.rentops = _roClean(JSON.parse(JSON.stringify(saved)));
  } else {
    delete GAME.state.cross.rentops;
  }
  return _roPeek();
}
function _roLog(st, today, text) {
  st.log.unshift({ day: today, text: text });
  if (st.log.length > RENT_OPS_PARAMS.logCap) st.log.length = RENT_OPS_PARAMS.logCap;
  try { if (typeof feedAdd === 'function') feedAdd('拓展建设中心', '物业', text, '经营'); } catch (e) {}
}
function _roSpend(amount, why) {
  try {
    return !!(typeof GAME !== 'undefined' && GAME.mut && GAME.mut.money &&
      typeof GAME.mut.money.spend === 'function' &&
      GAME.mut.money.spend(amount, why, { acct: 'misc', bizRef: { type: 'rentops', id: '' }, memo: why }));
  } catch (e) { return false; }
}
/* 对账差额与违约金只经这一处进租金账：优先走资金总账落 rent
 * 科目（与日结租金、物业差额同一科目，月损益里只出现一份租金），
 * 总账不在场时退回现金进出，付不出返回 false 交上层留单重试。 */
function _roPost(adjToPay, store, memo) {
  var amount = Math.round(adjToPay || 0);
  if (!amount) return true;
  try {
    if (typeof LEDGER !== 'undefined' && LEDGER && typeof LEDGER.post === 'function') {
      var entry = LEDGER.post({ acct: 'rent', amountC: -amount * 100,
        bizRef: { type: 'rentops', id: store ? store.id : '' }, memo: memo || '' });
      if (entry) {
        try { if (typeof GAME !== 'undefined' && GAME && GAME.emit) GAME.emit('money', { type: 'rentops', amount: -amount, cash: _roCash() }); } catch (e) {}
        return true;
      }
    }
  } catch (e) {}
  try {
    if (amount > 0) return !!(GAME.mut.money.spend(amount, memo, { acct: 'rent', bizRef: { type: 'rentops', id: store ? store.id : '' }, memo: memo }));
    return !!(GAME.mut.money.earn(-amount, memo, { acct: 'rent', bizRef: { type: 'rentops', id: store ? store.id : '' }, memo: memo }));
  } catch (e) { return false; }
}
/* 大额聚合门：与其它部门同一道门。被拦返回结果，没拦返回 null。 */
function _roGate(fee, opts, what) {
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
    msg: (gate.reason || '这件大事须你亲手拍板') + '。' + what + '要花 ' + _roMoney(fee) + '，没确认之前一分钱不动。',
  };
}
function _roGateRollback(opts) {
  try { if (typeof governanceMajorGateRollback === 'function') governanceMajorGateRollback(opts); } catch (e) {}
}
function _roOpts(opts) {
  return (opts && typeof opts === 'object' && !Array.isArray(opts)) ? opts : {};
}
function _roContractOf(st, storeId) {
  if (!st) return null;
  return st.contracts[String(storeId)] || null;
}
function _roTalkOf(st, storeId) {
  if (!st) return null;
  for (var i = 0; i < st.talks.length; i++) if (String(st.talks[i].storeId) === String(storeId)) return st.talks[i];
  return null;
}
/* 谈判报价（只读不落键）：这家店现在是什么租约、想谈的样子保底
 * 多少、提成几个点、按近月营收推算每月交多少、商场点头的把握
 * 多大、眼下能不能谈、不能谈是为什么。 */
function rentOpsQuote(storeId, modeId) {
  var store = _roStore(storeId);
  var mode = _roMode(modeId);
  if (!store || !mode) return null;
  var today = _roDay();
  var st = _roPeek();
  var contract = _roContractOf(st, store.id);
  var curMode = contract ? contract.mode : 'fixed';
  var fixedMonthly = contract ? contract.fixedMonthly : _roFixedMonthly(store);
  /* v3.27 宏观形势：楼市景气决定新签/续签报价的月租，只乘报价
   * 这一处（谈成后按这个数签新合同）；已签合同的应付走
   * rentOpsDueFor 读合同价，不回头改。开局形势平稳恒 1。 */
  try {
    if (typeof macroRentFactor === 'function') {
      var _macR = macroRentFactor();
      if (typeof _macR === 'number' && isFinite(_macR) && _macR > 0) {
        fixedMonthly = Math.round(fixedMonthly * _macR);
      }
    }
  } catch (e) {}
  var baseMonthly = modeId === 'baseShare' ? Math.round(fixedMonthly * RENT_OPS_PARAMS.baseRatio) : 0;
  var rate = modeId === 'baseShare' ? RENT_OPS_PARAMS.shareRate
    : modeId === 'pureShare' ? RENT_OPS_PARAMS.pureRate : 0;
  var estMonthRev = _roEstMonthRev(store);
  var est = rentOpsDueFor(modeId, baseMonthly, rate, fixedMonthly, estMonthRev);
  var score = _roScore(store, modeId, fixedMonthly);
  var lease = _roLease(store);
  var talk = _roTalkOf(st, store.id);
  var earlyFee = 0;
  var can = true, reason = '';
  if (store.status === '已关店') { can = false; reason = '这家店已经关了，租约不用再谈。'; }
  else if (lease.mode === 'owned') { can = false; reason = '这家店的铺面是自家的，只交物业费和房产税，没有租金可谈。'; }
  else if (lease.mode === 'selfDev') { can = false; reason = '这家店住在自家楼里免租金，没有租金可谈。'; }
  else if (lease.mode === 'closed') { can = false; reason = '这家店已经撤了，租约不用再谈。'; }
  else if (lease.mode === 'mall') { can = false; reason = '这家店在综合体里本来就是保底加营业额分成，续约时跟招商部谈保底与分成。'; }
  else if (lease.freeDaysLeft > 0) { can = false; reason = '这家店还在免租期里，免租用完再谈提成，免得两头占便宜商场不认。'; }
  else if (fixedMonthly <= 0) { can = false; reason = '这家店的月租还没定下来，先把租约谈定再说提成。'; }
  else if (modeId === curMode) { can = false; reason = '这家店现在就是' + mode.name + '，不用重谈。'; }
  else if (talk) {
    can = false;
    reason = '正在跟商场谈' + (_roMode(talk.mode) || {}).name + '，' + _roDate(talk.dueDay) + ' 出结果，先等这一轮。';
  } else if (st && st.failUntil[String(store.id)] != null && today < st.failUntil[String(store.id)]) {
    can = false;
    reason = '上次跟商场谈崩了，' + _roDate(st.failUntil[String(store.id)]) + ' 之后再去谈，商场才肯坐下来。';
  } else if (contract && today < contract.startDay + RENT_OPS_PARAMS.switchCooldownDays) {
    can = false;
    reason = '这份' + (_roMode(contract.mode) || {}).name + '合同' + _roDate(contract.startDay) +
      '才签，' + _roDate(contract.startDay + RENT_OPS_PARAMS.switchCooldownDays) + ' 之前不许改，商场不陪天天改合同。';
  } else if (!contract && st && st.lastSwitch[String(store.id)] != null &&
      today < st.lastSwitch[String(store.id)] + RENT_OPS_PARAMS.switchCooldownDays) {
    can = false;
    reason = '这家店的租约刚改过，' + _roDate(st.lastSwitch[String(store.id)] + RENT_OPS_PARAMS.switchCooldownDays) + ' 之后再谈下一次。';
  } else if (contract && today < contract.endDay) {
    earlyFee = contract.baseMonthly > 0 ? contract.baseMonthly : Math.round(contract.fixedMonthly / 2);
    reason = '合同要到' + _roDate(contract.endDay) + '才到期，提前改谈成了要另付违约金 ' + _roMoney(earlyFee) + '。';
  }
  var outlook = score >= RENT_OPS_PARAMS.scoreSure ? '商场多半点头'
    : score >= RENT_OPS_PARAMS.scoreCounter ? '商场会还价，提成率怕要多给一个点'
    : '商场多半不点头，这家店营收还撑不起提成';
  return {
    storeId: store.id, storeName: String(store.name || '未命名门店'),
    mode: modeId, modeName: mode.name, curMode: curMode,
    fixedMonthly: fixedMonthly, baseMonthly: baseMonthly, rate: rate,
    estMonthRev: estMonthRev, estDue: est.due, estAdj: est.adj, estCapped: est.capped,
    score: score, outlook: outlook,
    fee: RENT_OPS_PARAMS.feeByMode[modeId], days: RENT_OPS_PARAMS.daysByMode[modeId],
    earlyFee: earlyFee, can: can, reason: reason,
    contract: contract, talk: talk,
  };
}
/* 一屏读数（只读）：每家店现在的租约样子、上月对账交了多少、
 * 合同哪天到期、三种样子各能不能谈。不落键。 */
function rentOpsView() {
  var today = _roDay();
  var st = _roPeek();
  var rows = _roStores().map(function (store) {
    var contract = _roContractOf(st, store.id);
    var curMode = contract ? contract.mode : 'fixed';
    var fixedMonthly = contract ? contract.fixedMonthly : _roFixedMonthly(store);
    return {
      storeId: store.id, storeName: String(store.name || '未命名门店'),
      city: String(store.city || ''), status: String(store.status || ''),
      mode: curMode, modeName: (_roMode(curMode) || {}).name || '固定租金',
      fixedMonthly: fixedMonthly,
      baseMonthly: contract ? contract.baseMonthly : 0,
      rate: contract ? contract.rate : 0,
      estMonthRev: _roEstMonthRev(store),
      lastMonthRev: contract ? contract.lastMonthRev : null,
      lastDue: contract ? contract.lastDue : null,
      lastAdj: contract ? contract.lastAdj : null,
      startDay: contract ? contract.startDay : null,
      startTxt: contract ? _roDate(contract.startDay) : '',
      endDay: contract ? contract.endDay : null,
      endTxt: contract ? _roDate(contract.endDay) : '',
      nextSettleDay: contract ? contract.cycleStartDay + RENT_OPS_PARAMS.cycleDays : null,
      nextSettleTxt: contract ? _roDate(contract.cycleStartDay + RENT_OPS_PARAMS.cycleDays) : '',
      talk: _roTalkOf(st, store.id),
      quotes: RENT_OPS_MODES.map(function (m) { return rentOpsQuote(store.id, m.id); }),
    };
  });
  return {
    today: today, dateTxt: _roDate(today),
    engaged: !!st,
    rows: rows,
    shareCount: rows.filter(function (r) { return r.mode !== 'fixed'; }).length,
    talking: rows.filter(function (r) { return r.talk; }).length,
    stats: st ? st.stats : { talksDone: 0, signed: 0, broken: 0, settled: 0, adjTotal: 0, checks: 0 },
    log: st ? st.log.slice(0, 6) : [],
  };
}
function rentOpsKpis() {
  var v = rentOpsView();
  return [
    ['提成租约', v.shareCount + ' 家'],
    ['正在谈', v.talking + ' 家'],
    ['累计对账差额', v.stats.adjTotal === 0 ? '还没对过账'
      : (v.stats.adjTotal > 0 ? '多交 ' : '少交 ') + _roMoney(Math.abs(v.stats.adjTotal))],
    ['谈成合同', v.stats.signed + ' 份'],
  ];
}
/* 谈判办结：把握够按报价签，把握中等商场还价后签（提成多一个
 * 点，谈回固定则月租上浮定格），把握不够谈崩进冷却。签约日以
 * 办结当天计，营收起算数以签约当天累计营收计。 */
function _roFinishTalk(st, talk, today, out) {
  var store = _roStore(talk.storeId);
  var name = store ? String(store.name || '这家店') : '这家店';
  var mode = _roMode(talk.mode);
  if (talk.score < RENT_OPS_PARAMS.scoreCounter) {
    st.stats.talksDone++;
    st.stats.broken++;
    st.failUntil[String(talk.storeId)] = today + RENT_OPS_PARAMS.failCooldownDays;
    _roLog(st, today, name + '跟商场谈' + mode.name + '谈崩了：商场说这家店营收还撑不起提成，租金绑在营收上他们怕收不回。谈判费 ' +
      _roMoney(talk.fee) + ' 花出去了，' + _roDate(today + RENT_OPS_PARAMS.failCooldownDays) + ' 之后再去谈，或者先把营收做上去。');
    out.broken++;
    return true;
  }
  var counter = talk.score < RENT_OPS_PARAMS.scoreSure;
  var counterFee = (counter && talk.mode === 'fixed')
    ? Math.round(talk.fixedMonthly * RENT_OPS_PARAMS.counterFixedUp) : 0;
  if (talk.earlyFee + counterFee > 0) {
    var memo = name + (counterFee > 0 ? '改回固定租金改约费' : '提前改租约违约金');
    if (!_roPost(talk.earlyFee + counterFee, store, memo)) return false; /* 没付出去就留单下次再办，计数也不涨 */
  }
  st.stats.talksDone++;
  st.stats.signed++;
  st.lastSwitch[String(talk.storeId)] = today;
  delete st.failUntil[String(talk.storeId)];
  if (talk.mode === 'fixed') {
    delete st.contracts[String(talk.storeId)];
    _roLog(st, today, name + '跟商场谈回固定租金了' + (counter ? '（商场还价，另收改约费 ' + _roMoney(counterFee) + ' 才肯签）' : '') +
      '：每月照旧交固定那一份，' + _roDate(today + RENT_OPS_PARAMS.switchCooldownDays) + ' 之前不再改。' +
      (talk.earlyFee > 0 ? '提前改合同的违约金 ' + _roMoney(talk.earlyFee) + ' 已付。' : ''));
    out.signed++;
    return true;
  }
  var fixedMonthly = talk.fixedMonthly;
  var baseMonthly = talk.mode === 'baseShare' ? Math.round(fixedMonthly * RENT_OPS_PARAMS.baseRatio) : 0;
  var rate = (talk.mode === 'baseShare' ? RENT_OPS_PARAMS.shareRate : RENT_OPS_PARAMS.pureRate)
    + (counter ? RENT_OPS_PARAMS.counterAdd : 0);
  st.contracts[String(talk.storeId)] = {
    storeId: String(talk.storeId), mode: talk.mode,
    fixedMonthly: fixedMonthly, baseMonthly: baseMonthly, rate: rate,
    startDay: today, endDay: today + RENT_OPS_PARAMS.termDays,
    cycleStartDay: today, revBase: store ? _roRevTotal(store) : 0,
    lastSettleDay: null, lastMonthRev: null, lastDue: null, lastAdj: null,
    lastCheckDay: today, warned: false,
  };
  _roLog(st, today, name + '跟商场谈成' + mode.name + '了' + (counter ? '（商场还价，提成率多要了一个点）' : '') + '：' +
    (talk.mode === 'baseShare' ? '保底 ' + _roMoney(baseMonthly) + '，再按月营收提 ' : '没有保底，按月营收提 ') +
    Math.round(rate * 100) + '%，合同到' + _roDate(today + RENT_OPS_PARAMS.termDays) +
    '到期。每月对账多退少补，淡季少交、旺季多交。' +
    (talk.earlyFee > 0 ? '提前改合同的违约金 ' + _roMoney(talk.earlyFee) + ' 已付。' : ''));
  out.signed++;
  return true;
}
/* 一个对账月（或快进跨过的几个对账月）结算：月营收读累计营收
 * 增量，跨月时按月均分（提成线性、封顶按月均营收算），差额只
 * 记一笔。付不出就整笔留到下次，不推进对账日、不重复扣。 */
function _roSettleContract(st, contract, today, out) {
  var store = _roStore(contract.storeId);
  if (!store) { delete st.contracts[contract.storeId]; return; }
  var name = String(store.name || '这家店');
  var cycles = Math.floor((today - contract.cycleStartDay) / RENT_OPS_PARAMS.cycleDays);
  var cyclesToEnd = Math.floor((contract.endDay - contract.cycleStartDay) / RENT_OPS_PARAMS.cycleDays);
  cycles = Math.min(cycles, Math.max(0, cyclesToEnd), 24);
  if (cycles > 0) {
    var totalRev = Math.max(0, _roRevTotal(store) - contract.revBase);
    var monthRev = totalRev / cycles;
    var q = rentOpsDueFor(contract.mode, contract.baseMonthly, contract.rate, contract.fixedMonthly, monthRev);
    var adjTotal = q.adj * cycles;
    var memo = name + '租金对账（' + (_roMode(contract.mode) || {}).name + '，' +
      (cycles > 1 ? cycles + ' 个月' : '本月') + '营收 ' + _roMoney(totalRev) +
      '，应交 ' + _roMoney(q.due * cycles) + '，已按固定租金交 ' + _roMoney(contract.fixedMonthly * cycles) + '）';
    if (!_roPost(adjTotal, store, memo)) return; /* 差额没记上就留着下次对账，不假装结了 */
    contract.cycleStartDay += cycles * RENT_OPS_PARAMS.cycleDays;
    contract.revBase = _roRevTotal(store);
    contract.lastSettleDay = today;
    contract.lastMonthRev = Math.round(monthRev);
    contract.lastDue = q.due;
    contract.lastAdj = q.adj;
    st.stats.settled += cycles;
    st.stats.adjTotal += adjTotal;
    out.settled += cycles;
    out.adjTotal += adjTotal;
    _roLog(st, today, name + '租金对账结了：' + (cycles > 1 ? cycles + ' 个月' : '这个月') +
      '营收 ' + _roMoney(totalRev) + '，按' + (_roMode(contract.mode) || {}).name +
      '应交 ' + _roMoney(q.due * cycles) + (q.capped ? '（已按固定月租 2.5 倍封顶）' : '') +
      '，已按固定租金交了 ' + _roMoney(contract.fixedMonthly * cycles) + '，' +
      (adjTotal > 0 ? '差额补交 ' + _roMoney(adjTotal) + '。旺季多交，商场跟着沾光。'
        : adjTotal < 0 ? '差额退回 ' + _roMoney(-adjTotal) + '。淡季少交，现金流松一截。'
        : '不多不少，正好抵平。'));
  }
  /* 纯提成按季抽查：商场翻流水对对账单，账实相符无事 */
  if (contract.mode === 'pureShare' && today - contract.lastCheckDay >= RENT_OPS_PARAMS.checkEveryDays) {
    var checks = Math.floor((today - contract.lastCheckDay) / RENT_OPS_PARAMS.checkEveryDays);
    contract.lastCheckDay += checks * RENT_OPS_PARAMS.checkEveryDays;
    st.stats.checks += checks;
    out.checks += checks;
    _roLog(st, today, '商场抽查了' + name + '的营收流水，跟每月对账单逐笔对得上，账实相符，纯提成照旧走。');
  }
  if (!contract.warned && contract.endDay - today <= RENT_OPS_PARAMS.cycleDays && today < contract.endDay) {
    contract.warned = true;
    _roLog(st, today, name + '的' + (_roMode(contract.mode) || {}).name + '合同' + _roDate(contract.endDay) +
      '到期，到期自动回到固定租金。想续提成、换样子或者就此固定，到期后跟商场重谈。');
  }
  if (today >= contract.endDay && contract.cycleStartDay + RENT_OPS_PARAMS.cycleDays > contract.endDay) {
    delete st.contracts[contract.storeId];
    out.expired++;
    _roLog(st, today, name + '的' + (_roMode(contract.mode) || {}).name + '合同到期了，租金回到每月固定 ' +
      _roMoney(contract.fixedMonthly) + '。想再谈提成，随时找商场。');
  }
}
/* 日界/懒结算：到期的谈判办结、到期的对账月结差额、纯提成季
 * 抽查、合同到期回固定。重复调用不重复入账；没动过这摊事时
 * 直接返回、不落键。 */
function rentOpsTick(day) {
  var out = { signed: 0, broken: 0, settled: 0, adjTotal: 0, checks: 0, expired: 0 };
  if (!_roHasState()) return out;
  var today = (day == null) ? _roDay() : Math.round(_roNum(day, 0, 100000, _roDay()));
  var st = _roEnsure();
  if (!st) return out;
  var remain = [];
  st.talks.forEach(function (talk) {
    if (talk.dueDay > today) { remain.push(talk); return; }
    if (!_roFinishTalk(st, talk, today, out)) remain.push(talk);
  });
  st.talks = remain;
  Object.keys(st.contracts).forEach(function (k) {
    var contract = st.contracts[k];
    if (contract) _roSettleContract(st, contract, today, out);
  });
  return out;
}
/* 开谈：先校验、看现金、过大额门，全过了才落键真扣谈判费。
 * 拒绝时不落键、一分不动。 */
function rentOpsNegotiate(storeId, modeId, opts) {
  opts = _roOpts(opts);
  if (_roBadId(storeId) || !_roMode(modeId)) {
    return { ok: false, reason: 'none', msg: '没找着这家店或这种租约样子，先看各店租约再谈。' };
  }
  rentOpsTick();
  var q = rentOpsQuote(storeId, modeId);
  if (!q) return { ok: false, reason: 'none', msg: '没找着这家店，先看各店租约再谈。' };
  var what = '跟商场谈' + q.storeName + '的' + q.modeName;
  if (!q.can) return { ok: false, reason: 'active', cost: q.fee, msg: q.reason };
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) {
    return { ok: false, reason: 'state', cost: q.fee, msg: what + '眼下办不了，钱一分没动。' };
  }
  var cash = _roCash();
  if (cash != null && cash < q.fee) {
    return { ok: false, reason: 'cash', cost: q.fee, cash: cash, msg: '账上现金只有 ' + _roMoney(cash) + '，谈判费要 ' + _roMoney(q.fee) + '，先把现金腾出来再谈，一分没动。' };
  }
  /* 大额门看整笔承诺：谈判费加上谈成后要付的提前改约违约金，
   * 不能只拿谈判费过门、违约金在办结日绕过去。 */
  var blocked = _roGate(q.fee + q.earlyFee, opts, what);
  if (blocked) { blocked.cost = q.fee + q.earlyFee; return blocked; }
  if (!_roSpend(q.fee, what + '谈判费')) {
    _roGateRollback(opts);
    return { ok: false, reason: 'cash', cost: q.fee, msg: what + '没办成，钱一分没动，稍后再谈。' };
  }
  var st = _roEnsure();
  var today = _roDay();
  var talk = {
    id: 'ro-' + (++st.seq), storeId: String(q.storeId), mode: modeId,
    fee: q.fee, earlyFee: q.earlyFee, score: q.score,
    fixedMonthly: q.fixedMonthly, startDay: today, dueDay: today + q.days,
  };
  st.talks.push(talk);
  try { if (typeof governanceMajorGateCommit === 'function') governanceMajorGateCommit(opts); } catch (e) {}
  var msg = q.storeName + '跟商场谈' + q.modeName + '开谈了：谈判费 ' + _roMoney(q.fee) + ' 已付，' +
    _roDate(talk.dueDay) + ' 出结果。' + q.outlook + '（把握 ' + q.score + ' 分）。' +
    (q.earlyFee > 0 ? '合同还没到期，谈成了要另付违约金 ' + _roMoney(q.earlyFee) + '。' : '');
  _roLog(st, today, msg);
  return { ok: true, id: talk.id, cost: q.fee, days: q.days, dueDay: talk.dueDay, dueTxt: _roDate(talk.dueDay),
    score: q.score, earlyFee: q.earlyFee, msg: '✔ ' + msg };
}
/* 租约卡：各店现在的租约样子、上月对账、合同到期日摆在眼前，
 * 三种样子都能点着谈。打开时先懒结算，与日界同一套账；没动过
 * 这摊事时只看不落键。 */
function rentOpsHTML() {
  rentOpsTick();
  var v = rentOpsView();
  var msg = roMsg;
  roMsg = '';
  var kpi = function (label, val, sub) {
    return '<div style="flex:1;min-width:120px"><div style="font-size:11.5px;color:var(--mut);font-weight:700">' + label + '</div>' +
      '<div style="font-size:17px;font-weight:800">' + val + '</div>' +
      '<div style="font-size:11px;color:var(--mut);font-weight:700">' + sub + '</div></div>';
  };
  var rows = v.rows.map(function (r) {
    var cur = r.mode === 'fixed'
      ? '每月固定交 ' + _roMoney(r.fixedMonthly)
      : (r.mode === 'baseShare'
        ? '保底 ' + _roMoney(r.baseMonthly) + ' + 月营收提 ' + Math.round(r.rate * 100) + '%'
        : '没有保底，月营收提 ' + Math.round(r.rate * 100) + '%，商场每季抽查对账') +
        ' · 合同' + r.endTxt + '到期 · 下次对账' + r.nextSettleTxt;
    var last = r.lastDue == null ? ''
      : '<br><small style="color:var(--mut)">上月营收 ' + _roMoney(r.lastMonthRev) + '，应交租金 ' + _roMoney(r.lastDue) +
        (r.lastAdj > 0 ? '，比固定租金多交 ' + _roMoney(r.lastAdj)
          : r.lastAdj < 0 ? '，比固定租金少交 ' + _roMoney(-r.lastAdj) : '，与固定租金抵平') + '</small>';
    var btns = r.quotes.map(function (q) {
      var isCur = q.mode === r.mode;
      var label = (isCur ? '✓ 当前租约 · ' : '') + q.modeName +
        (isCur ? '' : ' · 谈判费 ' + _roMoney(q.fee) + ' / ' + q.days + ' 天');
      var style = 'min-height:44px;padding:10px 14px;margin:4px 6px 4px 0;border-radius:10px;' +
        (isCur ? 'border:2px solid var(--acc,#F5C86B);font-weight:800;' : 'border:1px solid var(--line,#888);');
      if (isCur || !q.can) {
        return '<button class="actBtn" disabled aria-pressed="' + (isCur ? 'true' : 'false') + '" style="' + style + '">' + _roEsc(label) + '</button>';
      }
      return '<button class="actBtn" data-ro-talk="' + _roEsc(String(r.storeId)) + '|' + q.mode +
        '" aria-pressed="false" style="' + style + '">' + _roEsc(label) + '</button>';
    }).join('');
    var hints = r.quotes.filter(function (q) { return q.mode !== r.mode; }).map(function (q) {
      if (!q.can) return q.modeName + '：' + q.reason;
      return q.modeName + '：' + (q.mode === 'baseShare' ? '保底 ' + _roMoney(q.baseMonthly) + ' + 提 ' + Math.round(q.rate * 100) + '%'
        : q.mode === 'pureShare' ? '无保底，提 ' + Math.round(q.rate * 100) + '%'
        : '每月固定 ' + _roMoney(q.fixedMonthly)) +
        '，按近月营收推算每月约交 ' + _roMoney(q.estDue) + '，' + q.outlook + '（把握 ' + q.score + ' 分）' +
        (q.reason ? '。' + q.reason : '');
    }).join('<br>');
    return '<div style="padding:10px 0;border-bottom:1px solid var(--line,rgba(128,128,128,.25))">' +
      '<div><b>' + _roEsc(r.storeName) + '</b> <span class="pill">' + _roEsc(r.modeName) + '</span><br>' +
      '<small style="color:var(--mut)">' + _roEsc(cur) + '</small>' + last + '</div>' +
      '<div style="margin-top:6px">' + btns + '</div>' +
      (hints ? '<div style="font-size:11.5px;color:var(--mut);font-weight:700;line-height:1.7">' + _roEsc(hints).replace(/&lt;br&gt;/g, '<br>') + '</div>' : '') +
      '</div>';
  }).join('');
  return '<div class="miniCard glass" id="roCard" style="margin-bottom:12px"><h4>门店租约 · 跟商场谈提成</h4>' +
    '<div style="display:flex;gap:12px;flex-wrap:wrap;margin:6px 0">' +
    kpi('提成租约', v.shareCount + ' 家', '其余照旧固定租金') +
    kpi('正在谈', v.talking + ' 家', '谈判要等几天才出结果') +
    kpi('累计对账差额', v.stats.adjTotal === 0 ? '还没对过账' : _roMoney(Math.abs(v.stats.adjTotal)),
      v.stats.adjTotal > 0 ? '旺季多交出去的' : v.stats.adjTotal < 0 ? '淡季少交省下的' : '每月对账多退少补') +
    kpi('谈成合同', v.stats.signed + ' 份', v.stats.broken ? '谈崩过 ' + v.stats.broken + ' 次' : '还没谈崩过') +
    '</div>' +
    '<div class="cpNote" style="margin:6px 0">固定租金每月照旧交；谈成提成后，每月拿真实营收对账，应交多少与已按固定租金交的差额多退少补，只记一笔，同一份租金不交两遍。淡季少交、旺季多交，应交封顶为固定月租的 2.5 倍。合同签 12 个月，签下 90 天内不许改，提前改要付违约金，到期自动回到固定租金可重谈。</div>' +
    '<div class="toolRow"><span class="cnt roMsg">' + _roEsc(msg) + '</span></div>' +
    (rows || '<div style="font-size:12px;color:var(--mut);font-weight:700">眼下还没有详细门店，租约无从谈起。</div>') +
    (v.log.length ? '<div style="font-size:11.5px;color:var(--mut);font-weight:700;margin-top:8px;line-height:1.7">' +
      v.log.slice(0, 3).map(function (x) { return _roEsc(_roDate(x.day) + ' · ' + x.text); }).join('<br>') + '</div>' : '') +
    '</div>';
}
function _roConfirm(text) {
  try { return typeof confirm === 'function' ? !!confirm(text) : false; } catch (e) { return false; }
}
function rentOpsBind(root, rerender) {
  if (!root || !root.querySelectorAll) return;
  var done = function (m) {
    roMsg = m || '';
    if (typeof rerender === 'function') rerender();
  };
  root.querySelectorAll('[data-ro-talk]').forEach(function (b) {
    b.addEventListener('click', function () {
      var parts = String(b.dataset.roTalk || '').split('|');
      var run = function (opts) { return rentOpsNegotiate(parts[0], parts[1], opts); };
      var r = run({});
      if (r && r.needFounderConfirm && _roConfirm(r.msg + '\n确认要开谈吗？')) r = run({ founderConfirmed: true });
      done(r && r.msg);
    });
  });
}
/* 拓展建设中心页挂载：把租约卡摆到眼前，按钮点完重画。 */
function rentOpsMount(el, d) {
  if (!el || (d && d.id !== 'exp') || typeof document === 'undefined' || !document.createElement) return;
  var card = document.createElement('div');
  card.innerHTML = '<div id="roBox"></div>';
  el.insertBefore(card, el.firstChild);
  var box = card.querySelector('#roBox');
  var draw = function () {
    box.innerHTML = rentOpsHTML();
    rentOpsBind(box, draw);
  };
  draw();
}
