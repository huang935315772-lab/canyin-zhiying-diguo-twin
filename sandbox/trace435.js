/* ================= 一笔钱从哪来到哪去（sandbox/trace435.js）v4.35 =================
 * 阶段一底层架构一步（照 design-history/
 * CORE-SIMULATION-ARCHITECTURE.md「统一实体、事件可
 * 追溯、一笔订单可追溯到凭证」与 HARDCORE-POSITIONING
 * 决策有成本）：先不改任何既有账的记法，只把现账里已
 * 经记下的流水摆到总部卡上逐笔查清——哪天、哪家店或
 * 哪个部门、什么事由、多少钱、单号多少、关联着哪几
 * 笔，点选一笔看它上下游关联的记录；现账没记的环节
 * 逐项明说暂缺，不编单号、不编部门、不编关联。老板亲
 * 手选一件办——请会计逐笔对账或抽查一笔流水，钱真从
 * 公司现金出、留单号凭证；一个月后回看当时与眼下对
 * 照。开局零变化：只看不落键、不改既有数值口径。
 *   ① 只读现账，暂缺明说：总账流水原格守卫读取（日
 *      子、科目、金额、事由、挂的门店或部门、记完余
 *      额、事由里写的单号），门店名单对店名，事件记
 *      录按顺序号对上下游，采购订单按单号对供应商与
 *      到货样子。哪一环没记就逐项写暂缺：单号暂缺、
 *      事由暂缺、店名或部门暂缺、记完余额暂缺、采购
 *      订单没对上、关联记录暂缺。近三十天进账出账合
 *      计照流水现算，本卡亲手办的钱挂本卡编号、不进
 *      合计重复算；流水没读完或月初已被账本滚动淘汰
 *      就明说合计不完整，照半截账不办干预。
 *   ② 亲手干预两件选一件：请会计逐笔对账或抽查一笔
 *      流水，先问一句确认了才真办，钱只从公司现金一
 *      处出（misc 科目、挂本卡编号）留单号，只记干预
 *      与办时账的样子，不改总账流水、不替会计改账。
 *      干预可办只认真实账：流水在场、近三十天真有流
 *      水可查、现金够付；流水暂缺或一笔都没有就不花
 *      这笔钱。
 *   ③ 两件合算隔三十天再办下一回；账暂缺、现金不够
 *      整笔不动明说为什么；大额另过既有重大事项核
 *      对，没确认一分不动。两步确认记金额、日子与当
 *      时账的样子，变价、隔日或账变了拒绝重确认不扣
 *      款；重复点击被冷却挡下，不双扣。
 *   ④ 一个月回看只读现账对照，只看变化不归因。
 * 状态挂 GAME.state.cross.trace435（格式仍为 1），懒
 * 建只看不落键，旧档照常打开。读档清洗白名单验真：记
 * 录须与公司流水凭证对得上才留（流水已滚动淘汰的除
 * 外），假记录抢不走凭证；entries 丢失但凭证还在时照
 * 凭证重建，冷却与单号不失效重扣；已退回的不复活。
 * 文案只写游戏世界里的事，日期年月日，按钮不小于
 * 44px。
 * 集成（集成组）：
 *   - 拼版位置：排在 chain434.js / hqwalk434.js 之后
 *      （无硬依赖，守卫 typeof）；加块同步改前一区块
 *      end，并同步 twin 仓库 sandbox/ 镜像再拼版；
 *   - 总部 hq.js 加 trace435Box 容器调
 *      trace435Mount(容器)，卡上按钮由本文件自己绑定
 *      处理；
 *   - save.js 登记豁免一行（豁免表加 trace435: 1）与
 *      恢复一行（trace435Restore(_saveClone(
 *      g.cross.trace435))，旧档传 undefined 清残留）；
 *   - 旧 chain 文件排除表已回补新词「逐笔对账/抽查一
 *      笔」，本卡干预流水不进旧链花费重复算。
 * 函数名查重：trace435 / _t435 前缀在 sandbox 内无重
 * 名（2026-12-18 grep 核过）。 */
var _t435Params = {
  coolDays: 30,           /* 两件合算隔这么久再办下一回 */
  windowDays: 30,         /* 近三十天流水与回看对照 */
  entryCap: 60,           /* 干预记录留最近这么多笔 */
  topRows: 8,             /* 卡上先摆最近这么多笔 */
  audit: { baseYuan: 1200, perYuan: 60, capYuan: 3600 },
  spot: { baseYuan: 600, perYuan: 30, capYuan: 1800 },
};
var _t435Kinds = ['audit', 'spot'];
var _t435KindNames = { audit: '请会计逐笔对账', spot: '抽查一笔流水' };
var _t435DocPrefix = { audit: 'QA', spot: 'QB' };
var _t435AcctNames = {
  rev_store: '门店营收', rev_dlv: '外卖营收', food: '食材花费',
  labor: '人工花费', rent: '房租', util: '水电燃气', tax: '税费',
  loan_in: '借款到账', loan_out: '偿还借款', interest: '借款利息',
  capex: '装修设备投入', refund: '退款赔付', misc: '其他收支',
  opening: '期初账目',
};
var _t435SelKey = '';    /* 卡上点选的那一笔，只存页面变量 */
var _t435Msg = '';
var _t435Confirm = '';   /* 先问一句时记下种类、金额、日子与当时账的样子，只记在眼前 */
var _t435ShowAll = false; /* 展开全部流水，只存页面变量 */

/* ---------- 小工具 ---------- */
function _t435Esc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
  });
}
function _t435Num(v, lo, hi, dft) {
  var n = +v;
  if (!isFinite(n)) return dft;
  return Math.max(lo, Math.min(hi, n));
}
function _t435Day() {
  try {
    var d = +GAME.state.time.day;
    if (isFinite(d) && d >= 1 && d <= 100000) return Math.floor(d);
  } catch (e) {}
  try { return (typeof gDay !== 'undefined' && isFinite(+gDay)) ? Math.floor(+gDay) : 214; }
  catch (e) { return 214; }
}
/* 日历锚点：第 1 天 = 2026年5月4日（store.js 唯一来源） */
function _t435Date(day) {
  try { if (typeof fmtDate === 'function') return fmtDate(day); } catch (e) {}
  var dt = new Date(2026, 4, 4 + (Math.floor(day) - 1));
  return dt.getFullYear() + '年' + (dt.getMonth() + 1) + '月' + dt.getDate() + '日';
}
function _t435Ymd(day) {
  var dt = new Date(2026, 4, 4 + (Math.floor(day) - 1));
  try { if (typeof gameDate === 'function') dt = gameDate(day); } catch (e) {}
  return dt.getFullYear() + String(dt.getMonth() + 1).padStart(2, '0') +
    String(dt.getDate()).padStart(2, '0');
}
function _t435Money(yuan) {
  var n = Math.round(+yuan || 0);
  return (n < 0 ? '-¥' : '¥') + Math.abs(n).toLocaleString('zh-CN');
}
function _t435State() {
  try {
    return (typeof GAME !== 'undefined' && GAME && GAME.state &&
      typeof GAME.state === 'object') ? GAME.state : null;
  } catch (e) { return null; }
}
function _t435IsObj(v) { return !!v && typeof v === 'object' && !Array.isArray(v); }
function _t435ReadNum(v, lo, hi) {
  if (typeof v !== 'number' || !isFinite(v)) return null;
  if (v < lo || v > hi) return null;
  return v;
}
function _t435Cash() {
  var st = _t435State();
  var c = st && st.money ? st.money.cash : null;
  return (typeof c === 'number' && isFinite(c)) ? c : null;
}
function _t435Reject(reason, msg, extra) {
  var r = { ok: false, reason: reason, msg: msg };
  if (extra) Object.keys(extra).forEach(function (k) { r[k] = extra[k]; });
  _t435Msg = msg;
  return r;
}
function _t435KindId(v) {
  if (_t435Kinds.indexOf(v) >= 0) return v;
  var hit = null;
  _t435Kinds.forEach(function (k) {
    if (_t435KindNames[k] === v) hit = k;
  });
  return hit;
}
/* 办事花费：底钱加照近三十天要查的笔数算的跑动花费，
 * 封顶；清洗时照同一规矩重算对平。 */
function _t435Cost(kind, checkedCount) {
  var kp = _t435Params[kind];
  var basis = Math.min(40, Math.max(0, Math.round(+checkedCount || 0)));
  var sub = kp.perYuan * basis;
  var total = Math.min(kp.capYuan, kp.baseYuan + sub);
  return { baseYuan: kp.baseYuan, subYuan: total - kp.baseYuan,
    totalYuan: total };
}
function _t435HasState() {
  try {
    return !!(typeof GAME !== 'undefined' && GAME.state && GAME.state.cross &&
      GAME.state.cross.trace435 &&
      typeof GAME.state.cross.trace435 === 'object' &&
      !Array.isArray(GAME.state.cross.trace435));
  } catch (e) { return false; }
}
function _t435Blank(today) {
  return { v: 1, seq: 0, engagedDay: today, entries: [] };
}
function _t435NextSeq(st0) {
  var seq = (st0 ? st0.seq : 0) + 1;
  if (isFinite(seq) && seq >= 1 && seq <= 999999999) return seq;
  var used = Object.create(null);
  (st0 && Array.isArray(st0.entries) ? st0.entries : []).forEach(function (e) {
    if (e && isFinite(e.seqNo)) used[e.seqNo] = true;
  });
  seq = 1;
  while (used[seq]) seq++;
  return seq;
}
/* 公司流水里对得上凭证的干预：单号、日子、金额都对得
 * 上，摘要是干预那一处写下的那句，还认得出当时近三十
 * 天流水几笔、暂缺环节几处、进账出账各多少；清洗留
 * 记录时这类先留。已退回的同单号抵消，不复活。 */
function _t435JournalVerified() {
  var hits = [];
  var st = _t435State();
  var journal = st && st.money ? st.money.journal : null;
  if (!Array.isArray(journal)) return hits;
  journal.forEach(function (e) {
    if (!_t435IsObj(e)) return;
    var memo = String(e.memo || '');
    var kind = memo.indexOf('请会计逐笔对账 ') === 0 ? 'audit'
      : memo.indexOf('抽查一笔流水 ') === 0 ? 'spot' : '';
    if (!kind) return;
    var m = /(?:QA|QB)-(\d{8})-(\d{3,9})(?!\d)/.exec(memo);
    if (!m) return;
    var hM = new RegExp('^' + _t435KindNames[kind] +
      ' 近30天流水(\\d+)笔 暂缺环节(\\d+)处 进账(\\d+)元 出账(\\d+)元（单号 ' +
      m[0] + '）$').exec(memo);
    if (!hM) return;
    var biz = _t435IsObj(e.bizRef) ? e.bizRef : null;
    if (!biz || biz.type !== 'trace435' || String(biz.id) !== 'hq') return;
    hits.push({
      docNo: m[0], kind: kind,
      day: Math.floor(_t435Num(e.day, 0, 100000, 0)),
      amountYuan: Math.round(-_t435Num(e.amountC, -10000000000000, 0, 0) / 100),
      checkedCount: +hM[1], missingRows: +hM[2],
      inYuan: +hM[3], outYuan: +hM[4],
    });
  });
  journal.forEach(function (e) {
    if (!_t435IsObj(e)) return;
    var rm = /^办事费退回（单号 ([A-Z]{2}-\d{8}-\d{3,9})）$/
      .exec(String(e.memo || ''));
    if (!rm) return;
    var biz = _t435IsObj(e.bizRef) ? e.bizRef : null;
    if (!biz || biz.type !== 'trace435' || String(biz.id) !== 'hq') return;
    var amt = _t435Num(e.amountC, 0, 10000000000000, 0);
    for (var i = 0; i < hits.length; i++) {
      if (!hits[i].refunded && hits[i].docNo === rm[1] &&
          Math.round(amt / 100) === hits[i].amountYuan) {
        hits[i].refunded = true;
        break;
      }
    }
  });
  return hits;
}
/* 坏档清洗：只认白名单字段。记录须种类对、办事花费照
 * 近三十天笔数重算对平、单号样子对且单号里的日子与记
 * 录日子对得上、日子不在往后。合格记录先全筛出来再排
 * 新旧截断，垃圾挤不掉真记录；重复单号优先留流水对得
 * 上的那笔。挨得比三十天还近的后到记录不留；单独塞的
 * 假日子不算数。只清洗已有状态，不给旧档添格。 */
function _t435Clean(st) {
  if (!st || typeof st !== 'object' || Array.isArray(st)) return null;
  var today = _t435Day();
  var P = _t435Params;
  var hits = _t435JournalVerified();
  var entries = [];
  var intOf = function (v, hi) {
    var n = _t435ReadNum(v, 0, hi);
    return n == null ? null : Math.round(n);
  };
  var pushEntry = function (o) {
    var cost = _t435Cost(o.kind, o.checkedCountBefore);
    entries.push({
      id: 'trace435-' + o.seqNo, docNo: o.docNo, kind: o.kind,
      kindName: _t435KindNames[o.kind],
      checkedCountBefore: o.checkedCountBefore,
      missingRowsBefore: o.missingRowsBefore,
      inYuanBefore: o.inYuanBefore, outYuanBefore: o.outYuanBefore,
      basisCount: o.checkedCountBefore,
      baseYuan: cost.baseYuan, subYuan: cost.subYuan,
      totalYuan: cost.totalYuan,
      day: o.day, basis: String(o.basis || '').slice(0, 240),
      seqNo: o.seqNo, verified: false,
    });
  };
  (Array.isArray(st.entries) ? st.entries : []).forEach(function (o) {
    if (!_t435IsObj(o)) return;
    var kind = _t435KindId(o.kind);
    if (!kind) return;
    var checked = intOf(o.checkedCountBefore, 100000);
    var missing = intOf(o.missingRowsBefore, 100000);
    var inYuan = intOf(o.inYuanBefore, 100000000000);
    var outYuan = intOf(o.outYuanBefore, 100000000000);
    if (!(checked >= 1) || missing == null || missing > checked ||
        inYuan == null || outYuan == null) return;
    var day = Math.round(_t435Num(o.day, 0, 100000, 0));
    if (!(day >= 1) || day > today) return;
    var cost = _t435Cost(kind, checked);
    if (Math.round(_t435Num(o.baseYuan, 0, 1e12, 0)) !== cost.baseYuan ||
        Math.round(_t435Num(o.subYuan, 0, 1e12, 0)) !== cost.subYuan ||
        Math.round(_t435Num(o.totalYuan, 0, 1e12, 0)) !== cost.totalYuan) return;
    var docNo = String(o.docNo || '');
    var m = new RegExp('^' + _t435DocPrefix[kind] + '-(\\d{8})-(\\d{3,9})$')
      .exec(docNo);
    if (!m || m[1] !== _t435Ymd(day) || !(+m[2] >= 1)) return;
    pushEntry({ kind: kind, docNo: docNo, day: day, seqNo: +m[2],
      checkedCountBefore: checked, missingRowsBefore: missing,
      inYuanBefore: inYuan, outYuanBefore: outYuan, basis: o.basis });
  });
  /* entries 丢失但流水凭证还在时，照凭证重建记录，冷
   * 却与单号不因存档丢格失效重扣。 */
  hits.forEach(function (h) {
    if (entries.some(function (e) { return e.docNo === h.docNo; })) return;
    if (h.refunded) return;
    if (!(h.checkedCount >= 1) || h.checkedCount > 100000) return;
    if (h.missingRows > h.checkedCount) return;
    if (!(h.day >= 1) || h.day > today) return;
    var docM = new RegExp('^' + _t435DocPrefix[h.kind] +
      '-(\\d{8})-(\\d{3,9})$').exec(h.docNo);
    if (!docM || docM[1] !== _t435Ymd(h.day) || !(+docM[2] >= 1)) return;
    if (_t435Cost(h.kind, h.checkedCount).totalYuan !== h.amountYuan) return;
    pushEntry({ kind: h.kind, docNo: h.docNo, day: h.day, seqNo: +docM[2],
      checkedCountBefore: h.checkedCount, missingRowsBefore: h.missingRows,
      inYuanBefore: h.inYuan, outYuanBefore: h.outYuan, basis: '' });
  });
  var hitsByDoc = Object.create(null);
  hits.forEach(function (h) {
    if (!h.refunded) (hitsByDoc[h.docNo] || (hitsByDoc[h.docNo] = [])).push(h);
  });
  var claimOk = function (h, e) {
    return h.docNo === e.docNo && h.day === e.day &&
      h.amountYuan === e.totalYuan && h.kind === e.kind &&
      h.checkedCount === e.checkedCountBefore &&
      h.missingRows === e.missingRowsBefore &&
      h.inYuan === e.inYuanBefore && h.outYuan === e.outYuanBefore;
  };
  entries.forEach(function (e) {
    e._sortKey = JSON.stringify(e);
    e._full = (hitsByDoc[e.docNo] || []).some(function (h) {
      return claimOk(h, e);
    });
  });
  entries.slice().sort(function (a, b) {
    if (a.seqNo !== b.seqNo) return a.seqNo - b.seqNo;
    if (a._full !== b._full) return a._full ? -1 : 1;
    return a._sortKey < b._sortKey ? -1 : a._sortKey > b._sortKey ? 1 : 0;
  }).forEach(function (e) {
    var bucket = hitsByDoc[e.docNo] || [];
    for (var i = 0; i < bucket.length; i++) {
      if (claimOk(bucket[i], e)) {
        bucket.splice(i, 1);
        e.verified = true;
        break;
      }
    }
  });
  entries.forEach(function (e) { delete e._sortKey; delete e._full; });
  entries = entries.filter(function (e) {
    if (e.verified) return true;
    var st0 = _t435State();
    var mo = st0 && _t435IsObj(st0.money) ? st0.money : null;
    if (!mo || !Array.isArray(mo.journal)) return false;
    var dropped = +mo.journalDroppedDay;
    return isFinite(dropped) && dropped >= e.day;
  });
  entries.sort(function (a, b) {
    if (a.verified !== b.verified) return a.verified ? -1 : 1;
    if (b.day !== a.day) return b.day - a.day;
    return b.seqNo - a.seqNo;
  });
  var seenDoc = Object.create(null);
  entries = entries.filter(function (e) {
    if (seenDoc[e.docNo]) return false;
    seenDoc[e.docNo] = true;
    return true;
  });
  var kept = [];
  entries.forEach(function (e) {
    if (kept.length >= P.entryCap) return;
    var clash = kept.some(function (k) {
      return Math.abs(k.day - e.day) < P.coolDays;
    });
    if (!clash) kept.push(e);
  });
  entries = kept.sort(function (a, b) {
    if (b.day !== a.day) return b.day - a.day;
    return b.seqNo - a.seqNo;
  });
  var seq = Math.round(_t435Num(st.seq, 0, 999999999, 0));
  hits.forEach(function (h) {
    var hs = +(String(h.docNo).match(/-(\d{3,9})$/) || [])[1];
    if (hs >= 1) seq = Math.max(seq, hs);
  });
  entries.forEach(function (e) { seq = Math.max(seq, e.seqNo); });
  return {
    v: 1, seq: seq,
    engagedDay: Math.min(today,
      Math.round(_t435Num(st.engagedDay, 0, 100000, 0))),
    entries: entries,
  };
}
function _t435Peek() {
  if (!_t435HasState()) return null;
  try { return _t435Clean(GAME.state.cross.trace435); }
  catch (e) { return null; }
}
function _t435Ensure() {
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return null;
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object' ||
      Array.isArray(GAME.state.cross)) {
    GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  if (!_t435HasState()) GAME.state.cross.trace435 = _t435Blank(_t435Day());
  var clean = _t435Peek();
  if (clean) GAME.state.cross.trace435 = clean;
  return clean;
}
function trace435Restore(saved) {
  if (arguments.length === 0) return _t435Peek();
  _t435Msg = ''; _t435Confirm = ''; _t435SelKey = '';
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return null;
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object' ||
      Array.isArray(GAME.state.cross)) {
    GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  if (saved && typeof saved === 'object' && !Array.isArray(saved)) {
    GAME.state.cross.trace435 =
      _t435Clean(JSON.parse(JSON.stringify(saved)));
  } else {
    delete GAME.state.cross.trace435;
  }
  return _t435Peek();
}

/* ---------- 读现账（只读，不落键、不替别家的账落键） ---------- */
function _t435DocOf(memo) {
  var m = /单号\s*([A-Za-z]{2}-\d{8}-\d{3,9})/.exec(memo) ||
    /\b([A-Z]{2}-\d{8}-\d{3,9})\b/.exec(memo);
  return m ? m[1] : null;
}
function _t435Book(today) {
  var st = _t435State();
  var journal = st && _t435IsObj(st.money) ? st.money.journal : null;
  var book = { known: Array.isArray(journal), rows: [], checkedCount: 0,
    missingRows: 0, inYuan30: 0, outYuan30: 0, incomplete: false,
    incompleteTxt: '', lastDay: 0 };
  if (!book.known) return book;
  var truncated = journal.length > 20000;
  var droppedDay = +st.money.journalDroppedDay;
  var dropped = isFinite(droppedDay) &&
    droppedDay >= today - _t435Params.windowDays + 1;
  book.incomplete = truncated || dropped;
  book.incompleteTxt = truncated
    ? '流水太多没读完（只读了最近两万笔，合计不完整）'
    : dropped ? '近三十天月初流水已被账本滚动淘汰（只剩后半截，合计不完整）' : '';
  var stores = st && _t435IsObj(st.stores) && Array.isArray(st.stores.list)
    ? st.stores.list : [];
  var storeById = Object.create(null);
  stores.slice(0, 1000).forEach(function (s) {
    if (_t435IsObj(s) && s.id != null && s.name) {
      storeById[String(s.id)] = String(s.name).slice(0, 60);
    }
  });
  var orders = st && _t435IsObj(st.inventory) &&
    Array.isArray(st.inventory.orders) ? st.inventory.orders : null;
  var evlog = st && Array.isArray(st.evlog) ? st.evlog : null;
  var raw = truncated ? journal.slice(-20000) : journal;
  var baseIdx = journal.length - raw.length;
  var rows = [];
  raw.forEach(function (e, i) {
    if (!_t435IsObj(e)) return;
    var day = _t435ReadNum(e.day, 1, today);
    var amountC = _t435ReadNum(e.amountC, -1000000000000, 1000000000000);
    if (day == null || amountC == null || amountC === 0) return;
    if (String(e.acct || '') === 'opening') return;
    day = Math.floor(day);
    var memo = String(e.memo || '').trim().slice(0, 160);
    var acct = String(e.acct || '');
    var acctName = _t435AcctNames[acct] || null;
    var biz = _t435IsObj(e.bizRef) ? e.bizRef : null;
    var bizType = biz && biz.type != null ? String(biz.type) : '';
    var bizId = biz && biz.id != null ? String(biz.id) : '';
    var own = bizType === 'trace435';
    var who = '', whoMissing = '';
    if (bizType === 'store' && bizId && storeById[bizId]) {
      who = storeById[bizId];
    } else if (bizType === 'store') {
      who = '一家门店';
      whoMissing = '店名暂缺（门店名单上没对上这家）';
    } else if (bizType === 'loan') {
      who = '银行借款那头';
    } else if (own) {
      who = '总部财务';
    } else if (bizType) {
      who = '总部';
      whoMissing = '部门暂缺（账上没写清哪一处）';
    } else {
      who = '来路去向那头';
      whoMissing = '门店或部门暂缺（账上没挂是哪一处）';
    }
    if (!whoMissing && memo) {
      Object.keys(storeById).forEach(function (id) {
        if (memo.indexOf(storeById[id]) >= 0) who = storeById[id];
      });
    }
    var seq = _t435ReadNum(e.seq, 1, 1000000000);
    var balanceC = _t435ReadNum(e.balanceAfterC,
      -1000000000000, 1000000000000);
    var docNo = _t435DocOf(memo);
    var amountYuan = Math.round(amountC) / 100;
    var row = {
      key: seq != null ? 's' + Math.floor(seq) : 'j' + (baseIdx + i),
      idx: baseIdx + i, seq: seq == null ? null : Math.floor(seq),
      day: day, dateTxt: _t435Date(day),
      acct: acct, acctName: acctName || '科目暂缺',
      amountYuan: amountYuan,
      direction: amountYuan > 0 ? '进账' : '出账',
      memo: memo, who: who, docNo: docNo,
      bizType: bizType, bizId: bizId, own: own,
      balanceYuan: balanceC == null ? null : Math.round(balanceC) / 100,
      orderTxt: '', related: [], upstream: [], downstream: [],
      relatedDocs: [], missing: [],
    };
    row.chainTxt = amountYuan > 0
      ? who + ' → 公司现金（' + row.acctName + ' ' +
        _t435Money(amountYuan) + '）'
      : '公司现金 → ' + who + '（' + row.acctName + ' ' +
        _t435Money(-amountYuan) + '）';
    if (!docNo) {
      row.missing.push(seq != null
        ? '单号暂缺（账上只记了顺序号 ' + row.seq + '）'
        : '单号暂缺（账上连顺序号也没记）');
    }
    if (!memo) row.missing.push('事由暂缺（账上没写这笔为什么）');
    if (whoMissing) row.missing.push(whoMissing);
    if (!acctName) row.missing.push('科目暂缺（账上科目认不出）');
    if (balanceC == null) row.missing.push('记完这笔账上现金暂缺');
    rows.push(row);
  });
  /* 采购订单对单号：对得上摆供应商与样子，对不上明说 */
  rows.forEach(function (row) {
    if (row.acct !== 'food') return;
    var hit = null;
    if (orders) {
      orders.slice(0, 2000).forEach(function (o) {
        if (hit || !_t435IsObj(o)) return;
        var oid = o.docNo != null ? String(o.docNo)
          : o.id != null ? String(o.id) : '';
        if (oid && (oid === row.docNo || oid === row.bizId)) hit = o;
      });
    }
    if (hit) {
      var parts = [];
      if (hit.supplier) parts.push('供应商' + String(hit.supplier).slice(0, 40));
      if (hit.status) parts.push(String(hit.status).slice(0, 20));
      var tot = _t435ReadNum(hit.totalYuan, 0, 100000000000);
      if (tot != null) parts.push('订单 ' + _t435Money(tot));
      row.orderTxt = '采购订单' + (row.docNo ? ' ' + row.docNo : '') +
        (parts.length ? '：' + parts.join('，') : '对上了');
    } else {
      row.missing.push('采购订单暂缺（订单那头没对上这笔）');
    }
  });
  /* 上下游关联：同单号、同门店或部门、事件记录顺序号 */
  var relOf = function (row) {
    var rel = [];
    rows.forEach(function (o) {
      if (o === row) return;
      var why = '';
      if (row.docNo && o.docNo === row.docNo) why = '同一单号';
      else if (row.bizType && row.bizId &&
          o.bizType === row.bizType && o.bizId === row.bizId) {
        why = row.bizType === 'store' ? '同一家店的流水' : '同一处的流水';
      }
      if (!why) return;
      rel.push({ key: o.key, day: o.day, dateTxt: o.dateTxt,
        docNo: o.docNo, amountYuan: o.amountYuan,
        before: o.day < row.day ||
          (o.day === row.day && o.idx < row.idx),
        text: o.dateTxt + ' ' + (o.memo || o.acctName) + ' ' +
          (o.amountYuan > 0 ? '进账 ' : '出账 ') +
          _t435Money(Math.abs(o.amountYuan)) +
          (o.docNo ? '（单号 ' + o.docNo + '）' : '（单号暂缺）') +
          '，' + why });
    });
    if (evlog && row.seq != null) {
      evlog.slice(-5000).forEach(function (ev) {
        if (!_t435IsObj(ev)) return;
        var cause = _t435ReadNum(ev.causeSeq, 1, 1000000000);
        var eseq = _t435ReadNum(ev.seq, 1, 1000000000);
        if (cause !== row.seq && eseq !== row.seq) return;
        var eday = _t435ReadNum(ev.day, 1, today);
        if (eday == null) return;
        var actor = String(ev.actor || '').trim().slice(0, 40);
        if (!/[\u4e00-\u9fff]/.test(actor)) actor = '';
        var storeName = ev.storeId != null
          ? storeById[String(ev.storeId)] || '' : '';
        rel.push({ key: 'e' + (eseq || ''), day: Math.floor(eday),
          dateTxt: _t435Date(Math.floor(eday)), docNo: null,
          amountYuan: null, before: Math.floor(eday) < row.day,
          text: _t435Date(Math.floor(eday)) + ' ' +
            (actor || storeName || '当时记下的一件事') +
            '，和这笔流水对得上' });
      });
    }
    rel.sort(function (a, b) { return a.day - b.day; });
    return rel.slice(0, 8);
  };
  rows.forEach(function (row) {
    row.related = relOf(row);
    row.upstream = row.related.filter(function (r) { return r.before; });
    row.downstream = row.related.filter(function (r) { return !r.before; });
    var docs = [];
    row.related.forEach(function (r) {
      if (r.docNo && r.docNo !== row.docNo && docs.indexOf(r.docNo) < 0) {
        docs.push(r.docNo);
      }
    });
    row.relatedDocs = docs;
    if (!row.related.length) {
      row.missing.push('关联的上下游记录暂缺（现账里没对上别的记录）');
    }
  });
  rows.sort(function (a, b) {
    if (b.day !== a.day) return b.day - a.day;
    return b.idx - a.idx;
  });
  book.rows = rows;
  var fromDay = today - _t435Params.windowDays + 1;
  rows.forEach(function (row) {
    if (row.own || row.day < fromDay) return;
    book.checkedCount++;
    if (row.missing.length) book.missingRows++;
    if (row.amountYuan > 0) book.inYuan30 += row.amountYuan;
    else book.outYuan30 += -row.amountYuan;
  });
  book.inYuan30 = Math.round(book.inYuan30);
  book.outYuan30 = Math.round(book.outYuan30);
  return book;
}
function _t435Step(kind, today, cash, book, st) {
  var cost = _t435Cost(kind, book.checkedCount);
  var last = st && st.entries.length ? st.entries[0] : null;
  var nextDay = last ? last.day + _t435Params.coolDays : 0;
  var why = '';
  if (!book.known) why = '总账流水暂缺，先把流水对上再办';
  else if (book.incomplete) {
    why = '流水没读完、合计不完整，照半截账不办，先把总账流水核细了再办';
  } else if (!book.checkedCount) why = '近三十天一笔流水都没记，没什么可查的';
  else if (cash == null) why = '公司现金的账还没对上，够不够付先看不了';
  else if (cash < cost.totalYuan) {
    why = '公司现金眼下 ' + _t435Money(cash) + '，不够付这一回的 ' +
      _t435Money(cost.totalYuan);
  } else if (today < nextDay) {
    why = '上回' + _t435Date(last.day) + '刚办过' + last.kindName +
      '（单号 ' + last.docNo + '），' + _t435Date(nextDay) +
      '之后再办下一回';
  }
  return { kind: kind, kindName: _t435KindNames[kind],
    can: !why, why: why || '近三十天 ' + book.checkedCount +
      ' 笔流水、' + book.missingRows + ' 笔有暂缺环节，照这个样子办',
    baseYuan: cost.baseYuan, subYuan: cost.subYuan,
    totalYuan: cost.totalYuan, nextDay: nextDay || null,
    nextTxt: nextDay ? _t435Date(nextDay) : '' };
}
function _t435EntryView(e, book, today) {
  var due = today >= e.day + _t435Params.coolDays;
  var text = _t435Date(e.day) + '办了' + e.kindName + '（单号 ' +
    e.docNo + '），花了 ' + _t435Money(e.totalYuan) + '；当时近三十天 ' +
    e.checkedCountBefore + ' 笔流水、' + e.missingRowsBefore +
    ' 笔有暂缺环节，进账 ' + _t435Money(e.inYuanBefore) + '、出账 ' +
    _t435Money(e.outYuanBefore) + '。眼下近三十天 ' +
    book.checkedCount + ' 笔流水、' + book.missingRows +
    ' 笔有暂缺环节，进账 ' + _t435Money(book.inYuan30) + '、出账 ' +
    _t435Money(book.outYuan30) + '。' +
    (due ? '两头只摆对照，账变了有生意进出、门店增减这些缘故，不都算到这一笔头上。'
      : _t435Date(e.day + _t435Params.coolDays) + '回看当时与眼下对照。');
  return { docNo: e.docNo, kind: e.kind, kindName: e.kindName,
    day: e.day, dateTxt: _t435Date(e.day), totalYuan: e.totalYuan,
    checkedCountBefore: e.checkedCountBefore,
    missingRowsBefore: e.missingRowsBefore,
    inYuanBefore: e.inYuanBefore, outYuanBefore: e.outYuanBefore,
    due: due, text: text };
}
function _t435Review(st, book, today) {
  var history = st ? st.entries.map(function (e) {
    return _t435EntryView(e, book, today);
  }) : [];
  var bucket = function (fromDay, toDay) {
    var rows = history.filter(function (e) {
      return e.day > fromDay && e.day <= toDay;
    });
    return { count: rows.length,
      totalYuan: rows.reduce(function (n, e) { return n + e.totalYuan; }, 0) };
  };
  var recent = bucket(today - _t435Params.windowDays, today);
  var earlier = bucket(today - _t435Params.windowDays * 2,
    today - _t435Params.windowDays);
  var text = history.length
    ? '近一个月亲手办过 ' + recent.count + ' 回、花了 ' +
      _t435Money(recent.totalYuan) + '；再往前一个月办过 ' +
      earlier.count + ' 回、花了 ' + _t435Money(earlier.totalYuan) +
      '。回看只摆当时与眼下对照，不都算到哪一笔头上。'
    : '还没亲手请会计逐笔对账或抽查一笔流水；哪一笔钱来路去向看不清，就亲手办一回，一个月后回看。';
  return { history: history, recent: recent, earlier: earlier, text: text };
}
function trace435View(selKey) {
  var P = _t435Params;
  var today = _t435Day();
  var cash = _t435Cash();
  var st = _t435Peek();
  var book = _t435Book(today);
  var want = selKey != null && selKey !== '' ? String(selKey) : _t435SelKey;
  var sel = null;
  book.rows.forEach(function (r) { if (!sel && r.key === want) sel = r; });
  if (!sel) sel = book.rows[0] || null;
  var group = { cashYuan: cash, journalKnown: book.known,
    checkedCount: book.checkedCount, missingRows: book.missingRows,
    inYuan30: book.inYuan30, outYuan30: book.outYuan30,
    incomplete: book.incomplete, rowCount: book.rows.length };
  var missing = [];
  if (!book.known) {
    missing.push('总账流水暂缺，一笔钱从哪来到哪去先看不了，不编流水。');
  }
  if (book.incomplete) {
    missing.push(book.incompleteTxt + '，不冒充全月；照半截账不办干预。');
  }
  if (book.known && !book.checkedCount) {
    missing.push('近三十天一笔流水都没记，没什么可查的，不编笔数。');
  }
  if (cash == null) {
    missing.push('公司现金的账还没对上，干预要花多少、够不够付先看不了。');
  }
  if (sel && sel.missing.length) {
    missing.push('这一笔有暂缺环节：' + sel.missing.join('；') +
      '。读到多少摆多少，不拿估算充数。');
  }
  var review = _t435Review(st, book, today);
  var text = !book.known
    ? '总账流水还没对上，一笔钱从哪来到哪去先看不了，不编来路去向。'
    : '近三十天 ' + book.checkedCount + ' 笔流水，进账 ' +
      _t435Money(book.inYuan30) + '、出账 ' + _t435Money(book.outYuan30) +
      '，其中 ' + book.missingRows + ' 笔有暂缺环节。' +
      (sel ? '眼下看的是' + sel.dateTxt + '那笔：' + sel.chainTxt +
        (sel.docNo ? '，单号 ' + sel.docNo : '，单号暂缺') + '。' : '') +
      (cash == null ? '' : '公司现金眼下 ' + _t435Money(cash) + '。');
  return {
    known: book.known && book.rows.length > 0,
    day: today, dateTxt: _t435Date(today), cashYuan: cash,
    group: group, rows: book.rows.slice(0, P.topRows),
    allRows: book.rows, selKey: sel ? sel.key : '', sel: sel,
    steps: { audit: _t435Step('audit', today, cash, book, st),
      spot: _t435Step('spot', today, cash, book, st) },
    history: review.history, review: review,
    missing: missing, text: text,
  };
}
function _t435Gate(fee, opts, what) {
  if (typeof governanceMajorExecuteGate !== 'function') return null;
  var gate = null;
  try {
    gate = governanceMajorExecuteGate('invest', fee, opts,
      { boardCheck: true, boardConsume: true });
  } catch (e) {
    return { ok: false, reason: 'gate', cost: fee,
      msg: '老板那边还没核对清楚，' + what + '先放一放，核对完再办，钱一分没动。' };
  }
  if (!gate) return null;
  return {
    ok: false, reason: 'gate', cost: fee,
    needFounderConfirm: !!gate.needFounderConfirm,
    founderMustDecide: !!gate.founderMustDecide,
    blockedBy: gate.blockedBy || [],
    msg: (gate.reason || '这件大事须你亲手拍板') + '。' + what + '要花 ' +
      _t435Money(fee) + '，没确认之前一分钱不动。',
  };
}
function _t435GateRollback(opts) {
  try {
    if (typeof governanceMajorGateRollback === 'function') {
      governanceMajorGateRollback(opts);
    }
  } catch (e) {}
}
function _t435GateCommit(opts) {
  try {
    if (typeof governanceMajorGateCommit === 'function') {
      governanceMajorGateCommit(opts);
    }
  } catch (e) {}
}
/* 公司现金一处出钱：请会计逐笔对账与抽查一笔流水的办
 * 事费只从这里走，misc 科目、挂本卡编号。付不出去整
 * 笔不动。 */
function _t435PayCompany(total, why) {
  try {
    return !!(typeof GAME !== 'undefined' && GAME.mut && GAME.mut.money &&
      typeof GAME.mut.money.spend === 'function' &&
      GAME.mut.money.spend(total, why,
        { acct: 'misc', bizRef: { type: 'trace435', id: 'hq' },
          memo: why }));
  } catch (e) { return false; }
}
function _t435RefundCompany(total, docNo) {
  try {
    var why = '办事费退回（单号 ' + docNo + '）';
    return !!(typeof GAME !== 'undefined' && GAME.mut && GAME.mut.money &&
      typeof GAME.mut.money.earn === 'function' &&
      GAME.mut.money.earn(total, why,
        { acct: 'misc', bizRef: { type: 'trace435', id: 'hq' },
          memo: why }));
  } catch (e) { return false; }
}
function _t435RecordAlive(docNo) {
  var st = _t435Peek();
  return !!(st && Array.isArray(st.entries) &&
    st.entries.some(function (e) { return e.docNo === docNo; }));
}

/* ---------- 亲手干预：请会计逐笔对账 / 抽查一笔流水（两步确认） ---------- */
function trace435Help(kindName, confirmed, opts) {
  opts = (opts && typeof opts === 'object' && !Array.isArray(opts)) ? opts : {};
  var kind = _t435KindId(kindName);
  if (!kind) {
    return _t435Reject('kind',
      '没认出办哪一件，先选请会计逐笔对账还是抽查一笔流水再办，钱一分没动。');
  }
  var today = _t435Day();
  var view = trace435View();
  var step = view.steps[kind];
  if (!step.can) {
    return _t435Reject('help',
      '这一回先办不了：' + step.why + '，钱一分没动。',
      { kind: kind, totalYuan: step.totalYuan });
  }
  var g = view.group;
  var confirmKey = kind + ':' + step.totalYuan + ':' + today + ':' +
    g.checkedCount + ':' + g.missingRows + ':' + g.inYuan30 + ':' +
    g.outYuan30 + ':' + view.cashYuan;
  var askedKey = _t435Confirm;
  var yesKey = typeof confirmed === 'string' ? confirmed
    : confirmed === true ? askedKey : '';
  if (!yesKey || !askedKey) {
    _t435Confirm = confirmKey;
    return _t435Reject('confirm',
      '真要' + step.kindName + '吗？近三十天 ' + g.checkedCount +
      ' 笔流水、' + g.missingRows + ' 笔有暂缺环节，进账 ' +
      _t435Money(g.inYuan30) + '、出账 ' + _t435Money(g.outYuan30) +
      '。' + (kind === 'audit'
        ? '请会计把近三十天流水逐笔对细了，单号、事由、来路去向挨个对上，办事底钱 '
        : '抽一笔流水从头查到尾，上下游关联记录挨个对上，办事底钱 ') +
      _t435Money(step.baseYuan) + '、跑动花费 ' +
      _t435Money(step.subYuan) + '，一共 ' +
      _t435Money(step.totalYuan) +
      '，钱从公司现金出。这一笔只记你亲手办过这件事和当时账的样子，' +
      '不改总账流水、不替会计改账，同一笔钱不算两遍。' +
      '一个月后回看当时与眼下对照。想好了再确认，什么都还没变。',
      { needConfirm: true, kind: kind,
        confirmed: confirmKey, confirmKey: confirmKey,
        checkedCount: g.checkedCount, missingRows: g.missingRows,
        totalYuan: step.totalYuan });
  }
  if (yesKey !== askedKey || yesKey !== confirmKey) {
    var askedYuan = +String(askedKey).split(':')[1];
    _t435Confirm = confirmKey;
    return _t435Reject('confirm',
      '这一回和刚才问你时对不上了：刚才一共 ' +
      _t435Money(isFinite(askedYuan) ? askedYuan : 0) + '，眼下一共 ' +
      _t435Money(step.totalYuan) +
      '，日子或账的样子也可能变了，钱一分没动。照眼下再确认一遍，确认了才办。',
      { needConfirm: true, kind: kind,
        confirmed: confirmKey, confirmKey: confirmKey,
        askedYuan: isFinite(askedYuan) ? askedYuan : null,
        totalYuan: step.totalYuan });
  }
  var gateOpts = {
    confirm: true, founderConfirmed: opts.founderConfirmed === true,
  };
  var gate = _t435Gate(step.totalYuan, gateOpts, '这一回干预');
  if (gate) { _t435Msg = gate.msg; return gate; }
  var hadKey = _t435HasState();
  var st = _t435Ensure();
  var undoKey = function () {
    if (!hadKey) {
      try { delete GAME.state.cross.trace435; } catch (e) {}
    }
  };
  if (!st) {
    _t435GateRollback(gateOpts);
    return _t435Reject('state', '眼下记不下这一笔，过会儿再试，钱一分没动。');
  }
  var fresh = trace435View();
  var freshStep = fresh.steps[kind];
  if (!freshStep.can || freshStep.totalYuan !== step.totalYuan ||
      fresh.group.checkedCount !== g.checkedCount ||
      fresh.group.missingRows !== g.missingRows ||
      fresh.group.inYuan30 !== g.inYuan30 ||
      fresh.group.outYuan30 !== g.outYuan30 ||
      fresh.cashYuan !== view.cashYuan) {
    undoKey();
    _t435GateRollback(gateOpts);
    return _t435Reject('help',
      '眼下的账和刚才对不上，先不办，钱一分没动。', { kind: kind });
  }
  st = _t435Ensure() || st;
  var seq = _t435NextSeq(st);
  var docNo = _t435DocPrefix[kind] + '-' + _t435Ymd(today) + '-' +
    String(seq).padStart(3, '0');
  var basis = '近三十天 ' + g.checkedCount + ' 笔流水、' +
    g.missingRows + ' 笔有暂缺环节，进账 ' + _t435Money(g.inYuan30) +
    '、出账 ' + _t435Money(g.outYuan30) + '；亲手办' + step.kindName +
    '，底钱 ' + _t435Money(step.baseYuan) + '、跑动花费 ' +
    _t435Money(step.subYuan) + '，钱从公司现金出，不改总账流水。';
  var why = step.kindName + ' 近30天流水' + g.checkedCount +
    '笔 暂缺环节' + g.missingRows + '处 进账' + g.inYuan30 +
    '元 出账' + g.outYuan30 + '元（单号 ' + docNo + '）';
  if (!_t435PayCompany(step.totalYuan, why)) {
    undoKey();
    _t435GateRollback(gateOpts);
    return _t435Reject('settle',
      '这一回的钱没能付出去，干预没办成，钱一分没动，稍后再试。',
      { kind: kind });
  }
  st.seq = Math.max(Math.min(st.seq || 0, 999999999), seq);
  st.entries.unshift({
    id: 'trace435-' + seq, docNo: docNo, kind: kind,
    kindName: step.kindName,
    checkedCountBefore: g.checkedCount,
    missingRowsBefore: g.missingRows,
    inYuanBefore: g.inYuan30, outYuanBefore: g.outYuan30,
    basisCount: g.checkedCount,
    baseYuan: step.baseYuan, subYuan: step.subYuan,
    totalYuan: step.totalYuan,
    day: today, basis: basis, seqNo: seq, verified: true,
  });
  var cleaned = _t435Peek();
  if (cleaned) GAME.state.cross.trace435 = cleaned;
  if (!_t435RecordAlive(docNo)) {
    var refunded = _t435RefundCompany(step.totalYuan, docNo);
    _t435GateRollback(gateOpts);
    undoKey();
    _t435Confirm = '';
    return _t435Reject('settle',
      refunded
        ? '这一回的账没能记稳，办事费已退回公司现金，先不办，稍后再试。'
        : '这一回的账没能记稳，办事费退回也失败了，先别重复办，核对公司现金流水（单号 ' + docNo + '）再说。',
      { kind: kind });
  }
  _t435GateCommit(gateOpts);
  _t435Confirm = '';
  _t435Msg = '✓ ' + _t435Date(today) + '，办了' + step.kindName +
    '（单号 ' + docNo + '），花了 ' + _t435Money(step.totalYuan) +
    '（底钱 ' + _t435Money(step.baseYuan) + '、跑动花费 ' +
    _t435Money(step.subYuan) + '）；当时近三十天 ' + g.checkedCount +
    ' 笔流水、' + g.missingRows + ' 笔有暂缺环节，' +
    _t435Date(today + _t435Params.coolDays) +
    '回看当时与眼下对照。两件合算隔三十天再办下一回。';
  return {
    ok: true, docNo: docNo, kind: kind, kindName: step.kindName,
    checkedCountBefore: g.checkedCount,
    missingRowsBefore: g.missingRows,
    baseYuan: step.baseYuan, subYuan: step.subYuan,
    totalYuan: step.totalYuan,
    dateTxt: _t435Date(today), basis: basis, msg: _t435Msg,
  };
}
function trace435Act(act, arg, confirmed) {
  var kind = _t435KindId(act);
  if (kind) {
    return trace435Help(kind,
      confirmed === true || typeof confirmed === 'string'
        ? confirmed : false,
      { founderConfirmed: !!(arg && typeof arg === 'object' &&
          arg.founderConfirmed === true) });
  }
  return { ok: false, reason: 'act', msg: '这件事先不做，这笔钱慢慢查。' };
}

/* ---------- 卡片：一笔钱从哪来到哪去（只看不落键） ---------- */
function _t435BtnStyle(disabled, active) {
  return 'box-sizing:border-box;max-width:100%;min-height:44px;' +
    'padding:8px 14px;margin:4px 6px 4px 0;white-space:normal;' +
    'overflow-wrap:anywhere;text-align:center;' +
    'border-radius:999px;border:1px solid rgba(216,178,106,.65);' +
    'background:' + (active
      ? 'linear-gradient(165deg,rgba(96,74,34,.95),rgba(74,56,26,.95))'
      : 'linear-gradient(165deg,rgba(46,74,84,.92),rgba(28,48,58,.92))') +
    ';color:#F3EAD8;font-weight:700;cursor:' +
    (disabled ? 'default' : 'pointer') +
    ';opacity:' + (disabled ? '.55' : '1');
}
function _t435HeadStyle() {
  return 'margin-top:10px;font-weight:700;color:#E8C87E;overflow-wrap:anywhere';
}
function _t435SubStyle() {
  return 'opacity:.82;font-size:12px;color:#D8E2DC;overflow-wrap:anywhere';
}
function _t435RowHtml(label, amountTxt, note) {
  return '<div style="box-sizing:border-box;display:flex;flex-wrap:wrap;' +
    'justify-content:space-between;gap:4px 12px;min-width:0;' +
    'padding:4px 0;border-top:1px solid rgba(216,178,106,.28)">' +
    '<span style="flex:1 1 160px;min-width:0;overflow-wrap:anywhere">' +
    _t435Esc(label) +
    (note ? ' <span style="' + _t435SubStyle() + '">' +
      _t435Esc(note) + '</span>' : '') +
    '</span><span style="flex:0 1 auto;min-width:0;text-align:right;' +
    'font-weight:700;overflow-wrap:anywhere;color:#E8C87E">' +
    _t435Esc(amountTxt) + '</span></div>';
}
function trace435CardHTML() {
  var view = trace435View();
  var html = '<div class="trace435-card" style="' +
    'box-sizing:border-box;min-width:0;overflow-wrap:anywhere;' +
    'background:linear-gradient(165deg,rgba(20,36,44,.92),' +
    'rgba(24,42,50,.88) 58%,rgba(18,32,40,.92));' +
    'backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);' +
    'border:1px solid rgba(216,178,106,.45);' +
    'border-left:4px solid #C99A3C;border-radius:16px;' +
    'padding:12px;color:#F3EAD8">';
  html += '<div style="font-weight:700;font-size:15px">一笔钱从哪来到哪去</div>';
  html += '<div style="' + _t435SubStyle() + '">' +
    '挑一笔最近的流水，看看它哪天来的、从哪儿到哪儿、单号多少、关联着哪几笔；账上没记的环节明说暂缺。' +
    '</div>';
  if (_t435Msg) {
    html += '<div role="status" style="margin:6px 0;overflow-wrap:anywhere">' +
      _t435Esc(_t435Msg) + '</div>';
  }
  html += '<div style="margin:6px 0;overflow-wrap:anywhere">' +
    _t435Esc(view.text) + '</div>';
  html += '<div style="' + _t435HeadStyle() + '">▲ 最近的流水，挑一笔看</div>';
  if (!view.rows.length) {
    html += '<div style="' + _t435SubStyle() + ';padding:2px 0">' +
      '总账流水暂缺，这里先空着，不编哪一笔钱的来路去向。' + '</div>';
  }
  var rowsShown = (_t435ShowAll && view.allRows) ? view.allRows : view.rows;
  if (view.allRows && view.allRows.length > view.rows.length) {
    html += '<div style="' + _t435SubStyle() + ';padding:2px 0">' +
      (_t435ShowAll
        ? '账上一共 ' + view.allRows.length + ' 笔流水，全摆出来了。'
        : '先摆最近 ' + view.rows.length + ' 笔，还有 ' +
          (view.allRows.length - view.rows.length) +
          ' 笔更早的没摆出来。') + '</div>';
    html += '<button type="button" data-t435-act="more" style="' +
      _t435BtnStyle(false, _t435ShowAll) + '">' +
      (_t435ShowAll ? '收起，只看最近 ' + view.rows.length + ' 笔'
        : '展开全部 ' + view.allRows.length + ' 笔，挨个都能选') +
      '</button>';
  }
  rowsShown.forEach(function (r) {
    var active = r.key === view.selKey;
    html += '<div style="box-sizing:border-box;min-width:0;padding:5px 0;' +
      'border-top:1px solid rgba(216,178,106,.28)">';
    html += _t435RowHtml(
      (r.missing.length ? '▲ ' : '● ') + r.dateTxt + ' ' +
        (r.memo || r.acctName),
      r.direction + ' ' + _t435Money(Math.abs(r.amountYuan)),
      [r.who, r.acctName,
        r.docNo ? '单号 ' + r.docNo : '单号暂缺',
        r.own ? '这张卡亲手办的' : '',
        r.missing.length ? '暂缺环节 ' + r.missing.length + ' 处' : '环节齐全',
      ].filter(Boolean).join('，'));
    html += '<button type="button" data-t435-act="sel|' +
      _t435Esc(encodeURIComponent(r.key)) +
      '" aria-pressed="' + (active ? 'true' : 'false') + '" style="' +
      _t435BtnStyle(false, active) + '">' +
      (active ? '● 正在看这一笔' : '◆ 看这一笔') + ' · ' +
      _t435Esc(r.dateTxt + ' ' + (r.memo || r.acctName)) + '</button>';
    html += '</div>';
  });
  if (view.sel) {
    var sel = view.sel;
    html += '<div style="' + _t435HeadStyle() + '">☰ 这一笔的来路去向</div>';
    html += '<div style="margin:4px 0;overflow-wrap:anywhere">' +
      _t435Esc(sel.chainTxt) + '。日子' + _t435Esc(sel.dateTxt) +
      '，事由' + _t435Esc(sel.memo || '暂缺') +
      '，' + (sel.docNo ? '单号 ' + _t435Esc(sel.docNo) : '单号暂缺') +
      (sel.relatedDocs.length
        ? '，关联单号 ' + _t435Esc(sel.relatedDocs.join('、')) : '') +
      (sel.balanceYuan != null
        ? '，记完这笔账上现金 ' + _t435Money(sel.balanceYuan)
        : '，记完这笔账上现金暂缺') + '。</div>';
    if (sel.orderTxt) {
      html += '<div style="' + _t435SubStyle() + ';padding:2px 0">' +
        _t435Esc(sel.orderTxt) + '。</div>';
    }
    html += '<div style="' + _t435SubStyle() + ';padding:2px 0">' +
      '上游关联 ' + sel.upstream.length + ' 笔，下游关联 ' +
      sel.downstream.length + ' 笔。</div>';
    sel.related.forEach(function (r) {
      html += '<div style="' + _t435SubStyle() + ';padding:2px 0">' +
        _t435Esc((r.before ? '上游：' : '下游：') + r.text) + '</div>';
    });
    sel.missing.forEach(function (m) {
      html += '<div style="' + _t435SubStyle() + ';padding:2px 0">' +
        _t435Esc(m) + '。</div>';
    });
  }
  view.missing.forEach(function (m) {
    html += '<div style="' + _t435SubStyle() + ';padding:2px 0">' +
      _t435Esc(m) + '</div>';
  });
  html += '<div style="' + _t435HeadStyle() + '">¥ 亲手干预</div>';
  html += '<div style="margin:4px 0;overflow-wrap:anywhere">' +
    '钱从公司现金出；这一笔只记干预本身与当时账的样子，不改总账流水，一个月后回看当时与眼下对照。' +
    '</div>';
  _t435Kinds.forEach(function (kind) {
    var step = view.steps[kind];
    var confirming = _t435Confirm.indexOf(kind + ':') === 0;
    html += '<div style="display:flex;flex-wrap:wrap;min-width:0">';
    if (confirming) {
      html += '<span style="flex:1 1 220px;min-width:0;margin:4px 0;' +
        'overflow-wrap:anywhere">真要' + step.kindName + '吗？一共 ' +
        _t435Money(step.totalYuan) + '，钱从公司现金出。</span>';
      html += '<button type="button" data-t435-act="yes|' + kind +
        '" style="' + _t435BtnStyle(false, true) + '">¥ 就这样办</button>';
      html += '<button type="button" data-t435-act="no" style="' +
        _t435BtnStyle(false, false) + '">✦ 再想想</button>';
    } else {
      html += '<button type="button" data-t435-act="ask|' + kind + '"' +
        (step.can ? '' : ' disabled') + ' style="' +
        _t435BtnStyle(!step.can, false) + '">¥ ' + step.kindName +
        ' · ' + _t435Money(step.totalYuan) + '</button>';
    }
    html += '</div>';
    html += '<div style="' + _t435SubStyle() + ';padding:2px 0">' +
      step.kindName + '，底钱 ' + _t435Money(step.baseYuan) +
      '、跑动花费 ' + _t435Money(step.subYuan) + '；' +
      _t435Esc(step.why) + '。</div>';
  });
  html += '<div style="' + _t435HeadStyle() + '">☰ 一个月回看</div>';
  html += '<div style="margin:4px 0;overflow-wrap:anywhere">' +
    _t435Esc(view.review.text) + '</div>';
  if (view.history.length > 6) {
    html += '<div style="' + _t435SubStyle() + ';padding:2px 0">' +
      '一共办过 ' + view.history.length + ' 回，先摆最近 6 回，还有 ' +
      (view.history.length - 6) + ' 回更早的没摆出来。</div>';
  }
  view.history.slice(0, 6).forEach(function (e) {
    html += '<div style="' + _t435SubStyle() + ';padding:2px 0">' +
      _t435Esc(e.text) + '</div>';
  });
  html += '</div>';
  return html;
}
function trace435Bind(root, rerender) {
  if (!root || !root.querySelectorAll) return;
  var done = function (m) {
    _t435Msg = m || '';
    if (typeof rerender === 'function') rerender();
    else if (root) { root.innerHTML = trace435CardHTML(); trace435Bind(root); }
  };
  root.querySelectorAll('[data-t435-act]').forEach(function (b) {
    if (b._t435Bound) return; /* 同一按钮绑两次会点一次办两遍 */
    b._t435Bound = true;
    b.addEventListener('click', function () {
      var act = String(b.getAttribute('data-t435-act') || '');
      var parts = act.split('|');
      var r = null;
      var decode = function (v) {
        try { return decodeURIComponent(v || ''); } catch (e) { return v || ''; }
      };
      if (act === 'more') {
        _t435ShowAll = !_t435ShowAll;
        done('');
        return;
      } else if (parts[0] === 'sel') {
        _t435SelKey = decode(parts[1]);
        _t435Confirm = '';
        done('');
        return;
      } else if (parts[0] === 'ask') {
        r = trace435Help(parts[1]);
        if (!r || !r.needConfirm) _t435Confirm = '';
      } else if (parts[0] === 'yes') {
        r = trace435Help(parts[1], _t435Confirm,
          { founderConfirmed: true });
        if (!r || !r.needConfirm) _t435Confirm = '';
      } else if (act === 'no') {
        _t435Confirm = '';
        done('先不办，钱还留在公司现金里，账照原样记着。');
        return;
      }
      done(r && r.msg);
    });
  });
}
function trace435Mount(el, rerender) {
  if (!el || typeof document === 'undefined' || !document.createElement) return false;
  var card = document.createElement('div');
  card.className = 'miniCard glass';
  card.style.marginBottom = '12px';
  card.innerHTML = '<h4>一笔钱从哪来到哪去</h4><div id="trace435CardBox"></div>';
  el.appendChild(card);
  var box = card.querySelector ? card.querySelector('#trace435CardBox') : null;
  if (!box) return false;
  var draw = function () {
    box.innerHTML = trace435CardHTML();
    trace435Bind(box, typeof rerender === 'function' ? rerender : draw);
  };
  draw();
  return true;
}
/* ================= 一笔钱从哪来到哪去结束 v4.35 ================= */
