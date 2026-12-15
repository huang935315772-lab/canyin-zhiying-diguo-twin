/* ================= 法务合规中心 · 证照台账校准（sandbox/legal-center.js）v3.15 =================
 * 底账不另建：证照、商标、罚款仍走法务既有台账（proj.js 的
 * GAME.state.cross.law，食品经营许可证五年一续、消防年检、员工健康证、
 * 「行无疆」商标 2027 年到期续展都在那里），本文件只补真实经营里
 * 缺的三块，并把到期提醒与逾期后果收成一个闭环：
 *   ① 营业执照年报进台账：每家详细门店多一张，年报截止日按真实
 *      规矩落在每年 6 月 30 日，代办费 800 元、5 天办结、逾期罚款
 *      2000 元，拖过一个月列入经营异常名录；
 *   ② 逾期后果落到门店：食品经营许可证或消防年检过期满两周，监管
 *      责令停业整顿，门店证照标成「停业整顿中」；年报逾期满一个月
 *      列入经营异常。罚款仍只在法务日结里交一处，这里不重复扣；
 *      后果只经门店健康一处传导，每店每天净变化封顶 2 分，同一张
 *      证同一轮过期只罚一次健康分，补办办结后整顿标记随之解除；
 *   ③ 续办入口收口：单张续办与「临期证照一并续办」、商标续展都先
 *      看现金、再过大额聚合门，被拦或现金不够一分不动；真扣的钱
 *      走公司现金既有账，续办要等的天数照各证照原有天数。
 * 状态挂已持久化的 cross.law.legal315（随全量克隆进存档，存档格式
 * 仍为 1），懒种子：只看不落键、开局全部有效不扰动；旧档没有这一
 * 格、没有年报证照，打开照常，年报按 6 月 30 日截止补进台账。
 * 文案只写游戏世界里的事（哪家店、哪张证、哪天到期、有什么影响）。
 * 集成（集成组）：本文件排在 proj.js 之后拼入；法务页挂
 * legalCenterMount(el, d) 一行；日界在 lawTick(day) 之后调
 * legalCenterTick(day) 一行（不调也不丢账，打开法务页会懒结算）。 */
var LGC = {
  remindDays: 90,        // 提前三个月内可续办并提醒（与法务原有口径一致）
  warnDays: 30,          // 一个月内到期标红提醒
  bizFee: 800,           // 营业执照年报代办费（元/店）
  bizDays: 5,            // 年报递交后办结天数
  bizTermDays: 365,      // 年报一年一报
  bizFine: 2000,         // 年报逾期罚款（元）
  shutdownAfterDays: 14, // 食品/消防证照过期满两周：责令停业整顿
  abnormalAfterDays: 30, // 年报逾期满一个月：列入经营异常名录
  healthCapPerDay: 2,    // 每店每天健康净变化封顶（分），单一出口
  healthShutdown: 2,     // 停业整顿扣健康分
  healthAbnormal: 1,     // 经营异常扣健康分
  fineCap: 50000,        // 坏档里罚款数收回的上限
  incidentCap: 200, logCap: 40,
};
var lgcMsg = '';
/* 营业执照年报作为第四种证照登记进法务证照表，续办/罚款/到期结算
 * 全部复用法务原有路子，不另算一套。只登记种类，不动任何状态。 */
try {
  if (typeof LAW_LICENSE_TYPES !== 'undefined' && LAW_LICENSE_TYPES && !LAW_LICENSE_TYPES.biz) {
    LAW_LICENSE_TYPES.biz = { label: '营业执照年报', fee: LGC.bizFee, days: LGC.bizDays, termDays: LGC.bizTermDays, fine: LGC.bizFine };
  }
} catch (e) {}
function _lgcNum(v, lo, hi, dft) {
  var n = +v;
  if (!isFinite(n)) return dft;
  return Math.max(lo, Math.min(hi, n));
}
function _lgcBadId(id) {
  return id == null || id === '' || id === '__proto__' || id === 'constructor' || id === 'prototype';
}
function _lgcDay() {
  try { if (typeof _lawDay === 'function') return _lawDay(); } catch (e) {}
  try { return GAME.state.time.day; } catch (e) { return 214; }
}
function _lgcDate(day) {
  try { if (typeof _lawDate === 'function') return _lawDate(day); } catch (e) {}
  try { if (typeof fmtDate === 'function') return fmtDate(day); } catch (e) {}
  return '';
}
function _lgcMoney(n) {
  try { if (typeof _lawMoney === 'function') return _lawMoney(n); } catch (e) {}
  return '¥' + Math.round(n || 0).toLocaleString('zh-CN');
}
function _lgcEsc(s) {
  try { if (typeof _lawEsc === 'function') return _lawEsc(s); } catch (e) {}
  return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
function _lgcCash() {
  try { return (typeof GAME !== 'undefined' && GAME.state && GAME.state.money) ? (+GAME.state.money.cash || 0) : null; } catch (e) { return null; }
}
function _lgcStores() {
  try {
    var list = (typeof GAME !== 'undefined' && GAME.state && GAME.state.stores) ? GAME.state.stores.list : null;
    return Array.isArray(list) ? list.filter(function (s) { return s && !_lgcBadId(s.id); }) : [];
  } catch (e) { return []; }
}
function _lgcHasState() {
  try { return !!(typeof GAME !== 'undefined' && GAME.state && GAME.state.cross && GAME.state.cross.law && typeof GAME.state.cross.law === 'object' && !Array.isArray(GAME.state.cross.law)); } catch (e) { return false; }
}
/* 年报截止日：每年 6 月 30 日（真实年报窗口 1 月 1 日至 6 月 30 日）。
 * 今天离截止不足一个月或已过截止，算下一年的截止——刚补进台账的
 * 年报永远是有效的，不一开局就催人。 */
function _lgcBizDayOf(yy) {
  /* 游戏日历锚点：第 214 天 = 2026 年 12 月 3 日 */
  return 214 + Math.round((Date.UTC(yy, 5, 30) - Date.UTC(2026, 11, 3)) / 864e5);
}
function _lgcBizDeadline(today) {
  var y = 2027;
  try { y = gameDate(today).getFullYear(); } catch (e) {}
  var d = _lgcBizDayOf(y);
  if (d - today < 30) d = _lgcBizDayOf(y + 1);
  return d;
}
/* 到期日正落在某年 6 月 30 日的年报是真截止，不许对齐逻辑把它
 * 往后滚——临近截止时 _lgcBizDeadline 给的是下一年，照滚年报
 * 永远不过期。 */
function _lgcIsBizDeadline(day, today) {
  if (typeof day !== 'number' || !isFinite(day)) return false;
  var y = 2027;
  try { y = gameDate(today).getFullYear(); } catch (e) {}
  for (var yy = y - 2; yy <= y + 2; yy++) if (_lgcBizDayOf(yy) === Math.round(day)) return true;
  return false;
}
function _lgcBizSeed(store, today) {
  return {
    id: 'lic-' + store.id + '-biz', storeId: store.id, storeName: String(store.name || '门店'),
    type: 'biz', expiryDay: _lgcBizDeadline(today), status: '有效', dueDay: null,
    renewals: 0, finePaid: 0, fineDue: 0, reminded30: false, lastFee: 0,
  };
}
/* 坏档清洗：原型键、天文数、重复证照收回界内；只在法务台账已经
 * 存在时动它，没有就不建（只看不落键）。 */
function _lgcClean(st, createSub) {
  if (!st || typeof st !== 'object' || Array.isArray(st)) return null;
  if (Array.isArray(st.licenses)) {
    var seen = {}, out = [];
    st.licenses.forEach(function (l) {
      if (!l || typeof l !== 'object' || Array.isArray(l) || _lgcBadId(l.id) || _lgcBadId(l.storeId) || seen[l.id]) return;
      seen[l.id] = 1;
      l.fineDue = Math.round(_lgcNum(l.fineDue, 0, LGC.fineCap, 0));
      l.finePaid = Math.round(_lgcNum(l.finePaid, 0, 10000000, 0));
      l.lastFee = Math.round(_lgcNum(l.lastFee, 0, LGC.fineCap, 0));
      l.renewals = Math.round(_lgcNum(l.renewals, 0, 1000, 0));
      out.push(l);
    });
    st.licenses = out;
  }
  var lg = st.legal315;
  if ((!lg || typeof lg !== 'object' || Array.isArray(lg)) && !createSub) return st; /* 只看不给旧档添新格 */
  if (!lg || typeof lg !== 'object' || Array.isArray(lg)) lg = { v: 1, incidents: {}, causal: { day: 0, byStore: {} }, log: [] };
  var incidents = {};
  var rawInc = (lg.incidents && typeof lg.incidents === 'object' && !Array.isArray(lg.incidents)) ? lg.incidents : {};
  Object.keys(rawInc).slice(0, LGC.incidentCap).forEach(function (k) {
    if (_lgcBadId(k)) return;
    var v = rawInc[k];
    if (!v || typeof v !== 'object' || Array.isArray(v)) return;
    incidents[k] = {
      storeId: _lgcBadId(v.storeId) ? '' : v.storeId,
      type: ['food', 'fire', 'health', 'biz'].indexOf(v.type) >= 0 ? v.type : 'food',
      expiryDay: Math.round(_lgcNum(v.expiryDay, 0, 100000, 0)),
      stage: ['已过期', '停业整顿', '经营异常'].indexOf(v.stage) >= 0 ? v.stage : '已过期',
      day: Math.round(_lgcNum(v.day, 0, 100000, 0)),
      health: Math.round(_lgcNum(v.health, -LGC.healthCapPerDay, 0, 0)),
    };
  });
  var causal = { day: 0, byStore: {} };
  if (lg.causal && typeof lg.causal === 'object' && !Array.isArray(lg.causal)) {
    causal.day = Math.round(_lgcNum(lg.causal.day, 0, 100000, 0));
    var bs = (lg.causal.byStore && typeof lg.causal.byStore === 'object' && !Array.isArray(lg.causal.byStore)) ? lg.causal.byStore : {};
    Object.keys(bs).forEach(function (k) {
      if (_lgcBadId(k) || !/^-?\d+$/.test(String(k))) return;
      causal.byStore[k] = Math.round(_lgcNum(bs[k], -LGC.healthCapPerDay, LGC.healthCapPerDay, 0));
    });
  }
  lg.v = 1;
  lg.incidents = incidents;
  lg.causal = causal;
  lg.log = (Array.isArray(lg.log) ? lg.log : []).filter(function (x) { return x && typeof x === 'object' && x.text; })
    .slice(0, LGC.logCap).map(function (x) { return { day: Math.round(_lgcNum(x.day, 0, 100000, 0)), text: String(x.text).slice(0, 160) }; });
  st.legal315 = lg;
  return st;
}
function _lgcPeekState() {
  if (!_lgcHasState()) return null;
  try { return _lgcClean(GAME.state.cross.law); } catch (e) { return null; }
}
/* 把年报补进已有台账。法务自愈补证时给年报的到期日是随手锚的，
 * 没办过、没交过罚款的年报一律对齐到 6 月 30 日截止，不乱催。 */
function _lgcEnsureBiz(st, today) {
  if (!st || !Array.isArray(st.licenses)) return;
  var deadline = _lgcBizDeadline(today);
  _lgcStores().forEach(function (s) {
    var mine = null;
    st.licenses.forEach(function (l) { if (String(l.storeId) === String(s.id) && l.type === 'biz') mine = l; });
    if (!mine) { st.licenses.push(_lgcBizSeed(s, today)); return; }
    if (mine.status === '有效' && !mine.renewals && !mine.lastFee && !mine.finePaid && !mine.fineDue &&
        mine.expiryDay !== deadline && !_lgcIsBizDeadline(mine.expiryDay, today)) {
      mine.expiryDay = deadline;
      mine.reminded30 = false;
    }
  });
}
/* 因果单一出口：逾期后果只动门店健康，每店每天净变化封顶 2 分；
 * 口碑与评分归别的账，这里不重复动。 */
function _lgcHealth(st, storeId, delta, today) {
  if (!delta) return 0;
  var lg = st.legal315;
  if (lg.causal.day !== today) lg.causal = { day: today, byStore: {} };
  var key = String(storeId);
  var done = lg.causal.byStore[key] || 0;
  var room = delta > 0 ? LGC.healthCapPerDay - done : -LGC.healthCapPerDay - done;
  var applied = delta > 0 ? Math.min(delta, Math.max(0, room)) : Math.max(delta, Math.min(0, room));
  if (!applied) return 0;
  var store = null;
  _lgcStores().forEach(function (s) { if (String(s.id) === key) store = s; });
  if (!store || typeof store.health !== 'number') return 0;
  var next = Math.max(40, Math.min(100, store.health + applied));
  var real = next - store.health;
  if (!real) return 0;
  try {
    if (GAME.mut && GAME.mut.stores && typeof GAME.mut.stores.setHealth === 'function') GAME.mut.stores.setHealth(store.id, next);
    else store.health = next;
  } catch (e) { store.health = next; }
  lg.causal.byStore[key] = done + real;
  return real;
}
function _lgcLog(st, today, text) {
  st.legal315.log.unshift({ day: today, text: text });
  if (st.legal315.log.length > LGC.logCap) st.legal315.log.length = LGC.logCap;
  try { if (typeof _lawLog === 'function') _lawLog(st, text); } catch (e) {}
  try { if (typeof _lawFeed === 'function') _lawFeed(text); } catch (e) {}
}
/* 日界/懒结算：先让法务原有日结处理到期、罚款与续办办结，再落
 * 逾期后果。没有台账就不建键、不罚任何人；重复调用不重复扣。 */
function legalCenterTick(day) {
  var out = { shutdown: [], abnormal: [], cleared: [], healthDelta: 0 };
  if (!_lgcHasState()) return out;
  var today = (day == null) ? _lgcDay() : Math.round(_lgcNum(day, 0, 100000, _lgcDay()));
  _lgcPeekState(); /* 先清洗坏档，再让日结按干净台账结算 */
  try { if (typeof lawTick === 'function') lawTick(today); } catch (e) {}
  var st = _lgcPeekState();
  if (!st) return out;
  _lgcClean(st, true);
  _lgcEnsureBiz(st, today);
  var lg = st.legal315;
  (st.licenses || []).forEach(function (l) {
    var inc = lg.incidents[l.id];
    if (l.status !== '已过期') {
      if (inc && inc.expiryDay !== l.expiryDay) {
        delete lg.incidents[l.id];
        out.cleared.push(l.id);
        var store = null;
        _lgcStores().forEach(function (s) { if (String(s.id) === String(l.storeId)) store = s; });
        if (store && (store.cert === '停业整顿中' || store.cert === '经营异常')) {
          try { if (typeof _lawRefreshStoreCert === 'function') _lawRefreshStoreCert(st, l.storeId, today); } catch (e) {}
          if (store.cert === '停业整顿中' || store.cert === '经营异常') store.cert = '齐全';
        }
        _lgcLog(st, today, l.storeName + '的证照补办办结，' + (inc.stage === '停业整顿' ? '停业整顿解除，恢复营业' : '经营异常移出') + '，吴律师把台账销了这一笔。');
      }
      return;
    }
    var overdue = today - l.expiryDay;
    if (!inc || inc.expiryDay !== l.expiryDay) {
      inc = { storeId: l.storeId, type: l.type, expiryDay: l.expiryDay, stage: '已过期', day: today, health: 0 };
      lg.incidents[l.id] = inc;
    }
    var label = (typeof LAW_LICENSE_TYPES !== 'undefined' && LAW_LICENSE_TYPES[l.type]) ? LAW_LICENSE_TYPES[l.type].label : '证照';
    if ((l.type === 'food' || l.type === 'fire') && overdue >= LGC.shutdownAfterDays && inc.stage !== '停业整顿') {
      inc.stage = '停业整顿';
      inc.day = today;
      var d1 = _lgcHealth(st, l.storeId, -LGC.healthShutdown, today);
      inc.health += d1;
      out.healthDelta += d1;
      out.shutdown.push(l.id);
      _lgcStores().forEach(function (s) { if (String(s.id) === String(l.storeId)) s.cert = '停业整顿中'; });
      _lgcLog(st, today, l.storeName + '的' + label + '过期已满两周还没补办，监管责令停业整顿，补办办结才能恢复营业。');
    } else if (l.type === 'biz' && overdue >= LGC.abnormalAfterDays && inc.stage !== '经营异常') {
      inc.stage = '经营异常';
      inc.day = today;
      var d2 = _lgcHealth(st, l.storeId, -LGC.healthAbnormal, today);
      inc.health += d2;
      out.healthDelta += d2;
      out.abnormal.push(l.id);
      _lgcStores().forEach(function (s) { if (String(s.id) === String(l.storeId) && s.cert !== '停业整顿中') s.cert = '经营异常'; });
      _lgcLog(st, today, l.storeName + '营业执照年报逾期已满一个月，被列入经营异常名录，补报办结后才能移出。');
    }
  });
  return out;
}
/* 台账一屏读数（只读）：各店证照到期日与状态、到期提醒、逾期
 * 后果、临期一并续办要花多少钱、「行无疆」商标哪天到期。
 * 没有台账时看的是种子视图，不落键、不扣钱、不动门店。 */
function legalCenterView() {
  var today = _lgcDay();
  _lgcPeekState(); /* 已有台账先清洗，重复/原型证照不进视图 */
  var licenses = [];
  try {
    /* 只读台账/种子视图，不触发日结：拒绝续办时一分不动、一个标记不改。
     * 到期未结算的证在视图里按日期标过期，罚款与后果等日结/打开页面时落。 */
    var raw = _lgcHasState() ? GAME.state.cross.law
      : ((typeof lawState === 'function') ? lawState(false) : null);
    var rawLics = raw && Array.isArray(raw.licenses) ? raw.licenses : [];
    licenses = rawLics.map(function (l) {
      var v = (typeof _lawLicenseView === 'function') ? _lawLicenseView(l, today) : l;
      var copy = {};
      Object.keys(v).forEach(function (k) { copy[k] = v[k]; });
      if (copy.status === '有效' && copy.daysLeft < 0) copy.status = '已过期';
      return copy;
    });
  } catch (e) { licenses = []; }
  licenses = licenses.filter(function (l) { return l && !_lgcBadId(l.id); });
  /* 年报还没进台账的店，视图里先按 6 月 30 日截止摆出来 */
  _lgcStores().forEach(function (s) {
    var has = licenses.some(function (l) { return String(l.storeId) === String(s.id) && l.type === 'biz'; });
    if (!has) {
      var seed = _lgcBizSeed(s, today);
      seed.typeLabel = '营业执照年报';
      seed.daysLeft = seed.expiryDay - today;
      seed.fee = LGC.bizFee;
      seed.days = LGC.bizDays;
      seed.fine = LGC.bizFine;
      seed.expiringSoon = seed.daysLeft >= 0 && seed.daysLeft <= LGC.remindDays;
      licenses.push(seed);
    }
  });
  var bizDeadline = _lgcBizDeadline(today);
  licenses.forEach(function (l) {
    /* 没办过、没交过罚款的年报，截止日一律对齐每年 6 月 30 日 */
    if (l.type === 'biz' && l.status === '有效' && !l.renewals && !l.lastFee && !l.finePaid && !l.fineDue &&
        l.expiryDay !== bizDeadline && !_lgcIsBizDeadline(l.expiryDay, today)) {
      l.expiryDay = bizDeadline;
      l.daysLeft = bizDeadline - today;
      l.expiringSoon = l.daysLeft >= 0 && l.daysLeft <= LGC.remindDays;
    }
    l.expiryTxt = _lgcDate(l.expiryDay);
    l.overdueDays = l.status === '已过期' ? Math.max(0, today - l.expiryDay) : 0;
    l.renewable = l.status === '已过期' || (l.status === '有效' && l.daysLeft <= LGC.remindDays);
  });
  licenses.sort(function (a, b) { return a.expiryDay - b.expiryDay || String(a.storeId).localeCompare(String(b.storeId)); });
  var st = _lgcPeekState();
  var incidents = (st && st.legal315) ? st.legal315.incidents : {};
  var shutdown = licenses.filter(function (l) { return incidents[l.id] && incidents[l.id].stage === '停业整顿'; });
  var abnormal = licenses.filter(function (l) { return incidents[l.id] && incidents[l.id].stage === '经营异常'; });
  var batch = licenses.filter(function (l) { return l.renewable; });
  var tm = null;
  try {
    var rawSt = _lgcHasState() ? GAME.state.cross.law
      : ((typeof lawState === 'function') ? lawState(false) : null);
    var ip = rawSt && rawSt.ip ? { trademark: Object.assign({}, rawSt.ip.trademark, { daysLeft: rawSt.ip.trademark.expiryDay - today }) } : null;
    if (ip && ip.trademark) {
      tm = {
        name: ip.trademark.name, status: ip.trademark.status,
        expiryDay: ip.trademark.expiryDay, expiryTxt: _lgcDate(ip.trademark.expiryDay),
        daysLeft: ip.trademark.daysLeft, renewals: ip.trademark.renewals || 0,
        fee: (typeof LAW_PARAMS !== 'undefined') ? LAW_PARAMS.trademarkRenewFee : 6000,
        days: (typeof LAW_PARAMS !== 'undefined') ? LAW_PARAMS.trademarkRenewDays : 30,
        renewable: ip.trademark.status !== '续展中' && ip.trademark.daysLeft <= 365,
      };
    }
  } catch (e) {}
  return {
    today: today, dateTxt: _lgcDate(today),
    licenses: licenses, total: licenses.length,
    storeCount: _lgcStores().length,
    expired: licenses.filter(function (l) { return l.status === '已过期'; }),
    renewing: licenses.filter(function (l) { return l.status === '年检中'; }),
    due30: licenses.filter(function (l) { return l.status === '有效' && l.daysLeft >= 0 && l.daysLeft <= LGC.warnDays; }),
    due90: licenses.filter(function (l) { return l.status === '有效' && l.daysLeft >= 0 && l.daysLeft <= LGC.remindDays; }),
    shutdown: shutdown, abnormal: abnormal,
    batch: batch, batchFee: batch.reduce(function (n, l) { return n + (l.fee || 0); }, 0),
    finePaidTotal: licenses.reduce(function (n, l) { return n + (l.finePaid || 0); }, 0),
    trademark: tm,
    log: (st && st.legal315) ? st.legal315.log.slice(0, 6) : [],
  };
}
/* 大额聚合门：与其它部门同一道门。被拦返回结果，没拦返回 null。 */
function _lgcGate(fee, opts, what) {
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
    msg: (gate.reason || '这件大事须你亲手拍板') + '。' + what + '要花 ' + _lgcMoney(fee) + '，没确认之前一分钱不动。',
  };
}
function _lgcGateRollback(opts) {
  try { if (typeof governanceMajorGateRollback === 'function') governanceMajorGateRollback(opts); } catch (e) {}
}
/* 单张续办：先校验、看现金、过大额门，全过了才真扣钱送办；
 * 拒绝时不落键、不动台账。扣钱与等天数走法务原有续办。 */
function legalRenewLicense(id, opts) {
  opts = (opts && typeof opts === 'object' && !Array.isArray(opts)) ? opts : {};
  if (_lgcBadId(id)) return { ok: false, reason: 'none', msg: '没找到这张证照，先看台账再办。' };
  var view = legalCenterView();
  var lic = null;
  view.licenses.forEach(function (l) { if (l.id === String(id)) lic = l; });
  if (!lic) return { ok: false, reason: 'none', msg: '没找到这张证照，先看台账再办。' };
  if (lic.status === '年检中') return { ok: false, reason: 'active', msg: lic.storeName + '的' + lic.typeLabel + '正在办理，办结了吴律师会销账。' };
  if (!lic.renewable) return { ok: false, reason: 'early', daysLeft: lic.daysLeft, msg: lic.storeName + '的' + lic.typeLabel + '还早着呢，' + lic.expiryTxt + ' 才到期，提前三个月内再办不迟。' };
  var cash = _lgcCash();
  if (cash != null && cash < lic.fee) return { ok: false, reason: 'cash', cost: lic.fee, cash: cash, msg: '账上现金只有 ' + _lgcMoney(cash) + '，办' + lic.storeName + '的' + lic.typeLabel + '要 ' + _lgcMoney(lic.fee) + '，先把现金腾出来再办，一分没动。' };
  var blocked = _lgcGate(lic.fee, opts, '给' + lic.storeName + '续办' + lic.typeLabel);
  if (blocked) return blocked;
  /* 全过了才落键：年报先补进台账，再走法务原有续办真扣钱 */
  try {
    if (typeof lawState === 'function') {
      var st = lawState(true);
      _lgcClean(st);
      _lgcEnsureBiz(st, _lgcDay());
    }
  } catch (e) {}
  var r = null;
  try { r = (typeof lawRenewLicense === 'function') ? lawRenewLicense(String(id)) : null; } catch (e) { r = null; }
  if (!r || !r.ok) {
    _lgcGateRollback(opts);
    return { ok: false, reason: (r && r.reason) || 'fail', cost: lic.fee, msg: lic.storeName + '的' + lic.typeLabel + '没办成，钱一分没动，稍后再办。' };
  }
  return {
    ok: true, id: lic.id, cost: r.cost, days: r.days, dueDay: r.dueDay, dueTxt: _lgcDate(r.dueDay),
    msg: '✔ ' + lic.storeName + '的' + lic.typeLabel + '已送办，花了 ' + _lgcMoney(r.cost) + '，' + _lgcDate(r.dueDay) + ' 前办结。',
  };
}
/* 临期与已过期的证照一并续办：总价先算清、现金与大额门按总价
 * 核对，被拦整批不动；放行后逐张真扣钱送办。 */
function legalRenewBatch(opts) {
  opts = (opts && typeof opts === 'object' && !Array.isArray(opts)) ? opts : {};
  var view = legalCenterView();
  var batch = view.batch;
  if (!batch.length) return { ok: false, reason: 'none', msg: '眼下没有临期或过期的证照，各店证照都还稳当，不用花这笔钱。' };
  var total = view.batchFee;
  var cash = _lgcCash();
  if (cash != null && cash < total) return { ok: false, reason: 'cash', cost: total, cash: cash, msg: '账上现金只有 ' + _lgcMoney(cash) + '，临期证照一并续办要 ' + _lgcMoney(total) + '，先把现金腾出来再办，一分没动。' };
  var blocked = _lgcGate(total, opts, '把 ' + batch.length + ' 张临期证照一并续办');
  if (blocked) return blocked;
  try {
    if (typeof lawState === 'function') {
      var st = lawState(true);
      _lgcClean(st);
      _lgcEnsureBiz(st, _lgcDay());
    }
  } catch (e) {}
  var done = [], failed = [], spent = 0;
  batch.forEach(function (l) {
    var r = null;
    try { r = (typeof lawRenewLicense === 'function') ? lawRenewLicense(l.id) : null; } catch (e) { r = null; }
    if (r && r.ok) { done.push(l.id); spent += r.cost || 0; }
    else failed.push(l.id);
  });
  if (!done.length) {
    _lgcGateRollback(opts);
    return { ok: false, reason: 'fail', cost: total, msg: '这批证照没办成，钱一分没动，稍后再办。' };
  }
  return {
    ok: true, count: done.length, failed: failed, cost: spent,
    msg: '✔ 已把 ' + done.length + ' 张临期证照一并送办，共花 ' + _lgcMoney(spent) + '，各张办结日子在台账里盯着' + (failed.length ? '；还有 ' + failed.length + ' 张没办成，单独再办' : '') + '。',
  };
}
/* 「行无疆」商标续展：2027 年到期那条走真账——先看现金、过大额
 * 门，再走法务原有续展（代理加官费真扣、30 天办结、一续十年）。 */
function legalTrademarkRenew(opts) {
  opts = (opts && typeof opts === 'object' && !Array.isArray(opts)) ? opts : {};
  var view = legalCenterView();
  var tm = view.trademark;
  if (!tm) return { ok: false, reason: 'none', msg: '商标台账还没就绪，稍后再办续展。' };
  if (tm.status === '续展中') return { ok: false, reason: 'active', msg: '「' + tm.name + '」商标正在续展，办结了招牌再稳十年。' };
  if (!tm.renewable) return { ok: false, reason: 'early', daysLeft: tm.daysLeft, msg: '「' + tm.name + '」商标还早着呢，' + tm.expiryTxt + ' 才到期，提前一年内再续不迟。' };
  var cash = _lgcCash();
  if (cash != null && cash < tm.fee) return { ok: false, reason: 'cash', cost: tm.fee, cash: cash, msg: '账上现金只有 ' + _lgcMoney(cash) + '，商标续展要 ' + _lgcMoney(tm.fee) + '，先把现金腾出来再办，一分没动。' };
  var blocked = _lgcGate(tm.fee, opts, '续展「' + tm.name + '」商标');
  if (blocked) return blocked;
  var r = null;
  try { r = (typeof lawRenewTrademark === 'function') ? lawRenewTrademark() : null; } catch (e) { r = null; }
  if (!r || !r.ok) {
    _lgcGateRollback(opts);
    return { ok: false, reason: (r && r.reason) || 'fail', cost: tm.fee, msg: '商标续展没办成，钱一分没动，稍后再办。' };
  }
  return {
    ok: true, cost: r.cost, days: r.days, dueDay: r.dueDay, dueTxt: _lgcDate(r.dueDay),
    msg: '✔ 「' + tm.name + '」商标已送续展，花了 ' + _lgcMoney(r.cost) + '，' + _lgcDate(r.dueDay) + ' 前办结，一续十年。',
  };
}
/* 证照台账卡：各店证照到期日、状态与续办按钮，临期提醒与逾期
 * 后果摆在眼前。打开时先懒结算逾期后果，与日界同一套账。 */
function legalCenterHTML() {
  legalCenterTick();
  var v = legalCenterView();
  var msg = lgcMsg;
  lgcMsg = '';
  var kpi = function (label, val, sub) {
    return '<div style="flex:1;min-width:120px"><div style="font-size:11.5px;color:var(--mut);font-weight:700">' + label + '</div>' +
      '<div style="font-size:17px;font-weight:800">' + val + '</div>' +
      '<div style="font-size:11.5px;color:var(--mut);font-weight:700">' + sub + '</div></div>';
  };
  var alerts = [];
  v.shutdown.forEach(function (l) { alerts.push(l.storeName + '的' + l.typeLabel + '过期已满两周，监管责令停业整顿，补办办结才能恢复营业'); });
  v.abnormal.forEach(function (l) { alerts.push(l.storeName + '营业执照年报逾期已满一个月，已列入经营异常名录，补报办结后移出'); });
  v.expired.forEach(function (l) {
    if (v.shutdown.indexOf(l) < 0 && v.abnormal.indexOf(l) < 0) alerts.push(l.storeName + '的' + l.typeLabel + '已于 ' + l.expiryTxt + ' 过期，罚款已交，补办还要加收五成');
  });
  v.due30.forEach(function (l) { alerts.push(l.storeName + '的' + l.typeLabel + '将在 ' + l.expiryTxt + ' 到期，记得提前续办'); });
  if (v.trademark && v.trademark.status !== '续展中' && v.trademark.daysLeft >= 0 && v.trademark.daysLeft <= LGC.remindDays) {
    alerts.push('「' + v.trademark.name + '」商标将在 ' + v.trademark.expiryTxt + ' 到期，续展要等一个月，别拖到最后');
  }
  var rows = v.licenses.map(function (l) {
    var state = l.status === '已过期'
      ? '<b style="color:#FF9D9D">已过期 · ' + l.expiryTxt + ' 到期</b>'
      : l.status === '年检中'
        ? '办理中 · ' + _lgcDate(l.dueDay || v.today) + ' 前办结'
        : (l.daysLeft <= LGC.warnDays ? '<b style="color:#F5C86B">' + l.expiryTxt + ' 到期</b>' : l.expiryTxt + ' 到期');
    var btn = l.renewable
      ? '<button class="actBtn" data-lgc-renew="' + _lgcEsc(l.id) + '">' + (l.status === '已过期' ? '补办' : '续办') + ' · ' + _lgcMoney(l.fee) + '</button>'
      : '<span style="color:var(--mut);font-size:11.5px;font-weight:700">' + (l.status === '年检中' ? '等办结' : '还早') + '</span>';
    return '<div class="kvR"><span>' + _lgcEsc(l.storeName) + ' · ' + _lgcEsc(l.typeLabel) + '<br><small style="color:var(--mut)">' + state + (l.renewals ? ' · 已续办 ' + l.renewals + ' 次' : '') + '</small></span><span>' + btn + '</span></div>';
  }).join('');
  var tmRow = '';
  if (v.trademark) {
    var tm = v.trademark;
    tmRow = '<div class="kvR"><span>「' + _lgcEsc(tm.name) + '」商标<br><small style="color:var(--mut)">' +
      (tm.status === '续展中' ? '续展办理中，办结后一续十年' : tm.expiryTxt + ' 到期' + (tm.daysLeft >= 0 ? '，还剩 ' + tm.daysLeft + ' 天' : '，已经过期，招牌眼下没人护着')) +
      (tm.renewals ? ' · 已续展 ' + tm.renewals + ' 次' : '') + '</small></span><span>' +
      (tm.renewable ? '<button class="actBtn" data-lgc-tm="1">续展商标 · ' + _lgcMoney(tm.fee) + '</button>' : '<span style="color:var(--mut);font-size:11.5px;font-weight:700">' + (tm.status === '续展中' ? '等办结' : '还早') + '</span>') +
      '</span></div>';
  }
  return '<div class="miniCard glass" id="lgcCard" style="margin-bottom:12px"><h4>各店证照台账</h4>' +
    '<div style="display:flex;gap:12px;flex-wrap:wrap;margin:6px 0">' +
    kpi('在册证照', v.total + ' 张', v.storeCount + ' 家详细门店 · ' + v.dateTxt) +
    kpi('临期提醒', v.due90.length + ' 张', '三个月内到期，提前续办不慌') +
    kpi('已过期', v.expired.length + ' 张', v.shutdown.length ? v.shutdown.length + ' 家店停业整顿中' : '过期要交罚款，补办加收五成') +
    kpi('办理中', v.renewing.length + ' 张', '送办后等办结，日子在台账里') +
    '</div>' +
    (alerts.length
      ? '<h4 style="margin-top:10px">到期提醒与逾期处置 · ' + alerts.length + ' 件</h4>' + alerts.slice(0, 8).map(function (a) {
          return '<div style="font-size:12px;font-weight:700;color:#F5C86B;margin-top:4px">' + _lgcEsc(a) + '</div>';
        }).join('')
      : '<div style="font-size:12px;color:var(--mut);font-weight:700;margin-top:8px">各店证照都在有效期内，吴律师盯着到期日子，临近了会提醒。</div>') +
    '<div class="cpNote" style="margin:6px 0">食品经营许可证五年一续，消防年检与员工健康证一年一办，营业执照年报每年 6 月 30 日前报完。续办要花代办费也要等几天，提前三个月内就能办；拖过期先交罚款、补办加收五成，食品与消防证照过期满两周会被责令停业整顿，年报逾期满一个月列入经营异常名录。</div>' +
    '<div class="toolRow">' +
    (v.batch.length ? '<button class="actBtn" data-lgc-batch="1">临期证照一并续办 · ' + v.batch.length + ' 张 · ' + _lgcMoney(v.batchFee) + '</button>' : '') +
    '<span class="cnt lgcMsg">' + _lgcEsc(msg) + '</span></div>' +
    rows + tmRow +
    (v.finePaidTotal ? '<div style="font-size:11.5px;color:var(--mut);font-weight:700;margin-top:8px">到今天为止，证照过期罚款一共交了 ' + _lgcMoney(v.finePaidTotal) + '。</div>' : '') +
    '</div>';
}
function _lgcConfirm(text) {
  try { return typeof confirm === 'function' ? !!confirm(text) : false; } catch (e) { return false; }
}
function legalCenterBind(root, rerender) {
  if (!root || !root.querySelectorAll) return;
  var done = function (m) {
    lgcMsg = m || '';
    if (typeof rerender === 'function') rerender();
  };
  var run = function (fn, confirmText) {
    var r = fn({});
    if (r && r.needFounderConfirm && _lgcConfirm(r.msg + '\n' + confirmText)) r = fn({ founderConfirmed: true });
    done(r && r.msg);
  };
  root.querySelectorAll('[data-lgc-renew]').forEach(function (b) {
    b.addEventListener('click', function () {
      var id = b.dataset.lgcRenew;
      run(function (opts) { return legalRenewLicense(id, opts); }, '确认要续办吗？');
    });
  });
  root.querySelectorAll('[data-lgc-batch]').forEach(function (b) {
    b.addEventListener('click', function () {
      run(function (opts) { return legalRenewBatch(opts); }, '确认要一并续办吗？');
    });
  });
  root.querySelectorAll('[data-lgc-tm]').forEach(function (b) {
    b.addEventListener('click', function () {
      run(function (opts) { return legalTrademarkRenew(opts); }, '确认要续展商标吗？');
    });
  });
}
/* 法务页挂载：把证照台账卡摆到法务合规中心眼前，按钮点完重画。 */
function legalCenterMount(el, d) {
  if (!el || !d || d.id !== 'law' || typeof document === 'undefined' || !document.createElement) return;
  var card = document.createElement('div');
  card.innerHTML = '<div id="lgcBox"></div>';
  el.insertBefore(card, el.firstChild);
  var box = card.querySelector('#lgcBox');
  var draw = function () {
    box.innerHTML = legalCenterHTML();
    legalCenterBind(box, draw);
  };
  draw();
}
