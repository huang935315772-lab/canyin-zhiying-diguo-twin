/* ================= 对手自己怎么做生意（sandbox/rival427.js）v4.27 =================
 * 竞争对手独立经营决策一步：每家对手是自己过日子的公司——
 * 手里有多少现金、广州多少家店多少员工、什么打法、势头如
 * 何，照储备够撑几个月派生它眼下多半怎么拿主意：钱宽裕就
 * 扩张开店、承压就降价抢客或上新、枯竭就关店止血乃至倒闭
 * 退出，调价/开店关店/扩张收缩/破产风险摆一张卡；老板亲手
 * 选商圈价格应对或新店选址复核一件办，钱真从公司现金出、
 * 留单号凭证；一个月后回看。
 *   ① 只读现账，读不到明说暂缺、不编数：对手账读
 *      GAME.state.rivals 的 brands（cash/storesGZ/priceIdx/
 *      quality/stance/company 的 strategy/staff/momentum/
 *      opened/closed/distressDays/lastMove）与 stores（贴着
 *      我们哪家店），绝不唤起对手播种、不改对手一分钱一
 *      家店；对手账还没记到就明说暂缺，不摆假对手。储备
 *      月数照对手自家口径现算：现金除以广州店数乘单店月
 *      开销五万五。只看不落键、不替对手账落键。
 *   ② 亲手干预两件选一件：商圈价格应对或新店选址复
 *      核，先问一句确认了才真办，钱只从公司现金一处出
 *      （misc 科目、挂对手编号）留单号 RW/RV，只记干预
 *      与办时快照，不改对手现金门店、不替我们改价、不替
 *      新店选址落子。对手在营、现金与店数真记着就能办；
 *      已退出或账暂缺明说不办。
 *   ③ 同一对手隔三十天再办下一回（两件合算冷却）；账
 *      暂缺、现金不够整笔不动明说为什么；大额另过既有重
 *      大事项核对。两步确认绑全快照，样子变了拒绝重确认
 *      不扣款。
 *   ④ 一个月回看只读现账对照，只看变化不归因。
 * 防双计（新词回补说明，集成组处理）：本卡新词「商圈价格
 * 应对」「新店选址复核」与摘要里的「对手现金」「储备…个
 * 月」是新出现的花费说法，集成组须把「商圈价格应对|新店
 * 选址复核」回补进旧链各卡的强词排除表，免得旧卡把本卡
 * 干预流水误认成自家那一截重复算；本卡流水挂 rival427
 * 编号、不挂门店编号，本就不进门店食材等花费账。对手自
 * 己的开店关店调价花费只在对手账里走，本卡只摆出来看、
 * 不重复算。
 * 状态挂 GAME.state.cross.rival427（格式仍为 1），懒种子
 * 只看不落键，旧档照常打开，开局零变化。读档清洗白名单
 * 验真同 supply426 模式。文案只写游戏世界的事，日期年月
 * 日，按钮不小于 44px。集成：拼版排在 supply426.js 之后
 * （加块同步改前一区块 end）；总部 hq.js 加 rival427Box
 * 容器调 rival427Mount；save.js 登记 rival427 豁免一行
 * （豁免表加 rival427: 1）与恢复一行（rival427Restore(
 * _saveClone(g.cross.rival427)，旧档传 undefined）。函数
 * 名查重：rival427 / _riv427 无重名。 */
var _riv427Params = {
  coolDays: 30,
  windowDays: 30,
  entryCap: 60,
  reservePerStoreMonth: 55000, /* 单店每月开销估算，与对手自家口径一致 */
  expandReserve: 4.5,          /* 储备够撑这么多月才谈扩张 */
  pressureReserve: 2.2,        /* 低于此算承压 */
  distressReserve: 1.2,        /* 低于此或现金低于下行算枯竭 */
  distressCash: 150000,
  price: { baseYuan: 1500, perStoreYuan: 100, capYuan: 6000 },
  site: { baseYuan: 1000, perStoreYuan: 80, capYuan: 4500 },
  topRows: 8,
};
var _riv427Kinds = ['price', 'site'];
var _riv427KindNames = { price: '商圈价格应对', site: '新店选址复核' };
var _riv427DocPrefix = { price: 'RW', site: 'RV' };
var _riv427PhaseNames = { expanding: '钱宽裕想扩张', steady: '平稳经营',
  pressured: '承压抢客', distress: '钱枯竭收缩', exited: '已退出',
  missing: '对手账暂缺' };
var _riv427SelId = '';
var _riv427Msg = '';
var _riv427Confirm = '';
var _riv427ShowAll = false;

function _riv427Esc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
  });
}
function _riv427Num(v, lo, hi, dft) {
  var n = +v;
  if (!isFinite(n)) return dft;
  return Math.max(lo, Math.min(hi, n));
}
function _riv427Round1(n) { return Math.round((+n || 0) * 10) / 10; }
function _riv427Day() {
  try {
    var d = +GAME.state.time.day;
    if (isFinite(d) && d >= 1 && d <= 100000) return Math.floor(d);
  } catch (e) {}
  try { return (typeof gDay !== 'undefined' && isFinite(+gDay)) ? Math.floor(+gDay) : 214; }
  catch (e) { return 214; }
}
function _riv427Date(day) {
  try { if (typeof fmtDate === 'function') return fmtDate(day); } catch (e) {}
  var dt = new Date(2026, 4, 4 + (Math.floor(day) - 1));
  return dt.getFullYear() + '年' + (dt.getMonth() + 1) + '月' + dt.getDate() + '日';
}
function _riv427Ymd(day) {
  var dt = new Date(2026, 4, 4 + (Math.floor(day) - 1));
  try { if (typeof gameDate === 'function') dt = gameDate(day); } catch (e) {}
  return dt.getFullYear() + String(dt.getMonth() + 1).padStart(2, '0') +
    String(dt.getDate()).padStart(2, '0');
}
function _riv427Money(yuan) {
  var n = Math.round(+yuan || 0);
  return (n < 0 ? '-¥' : '¥') + Math.abs(n).toLocaleString('zh-CN');
}
function _riv427State() {
  try {
    return (typeof GAME !== 'undefined' && GAME && GAME.state &&
      typeof GAME.state === 'object') ? GAME.state : null;
  } catch (e) { return null; }
}
function _riv427IsObj(v) { return !!v && typeof v === 'object' && !Array.isArray(v); }
function _riv427ReadNum(v, lo, hi) {
  if (typeof v !== 'number' || !isFinite(v)) return null;
  if (v < lo || v > hi) return null;
  return v;
}
function _riv427Cash() {
  var st = _riv427State();
  var c = st && st.money ? st.money.cash : null;
  return (typeof c === 'number' && isFinite(c)) ? c : null;
}
function _riv427Reject(reason, msg, extra) {
  var r = { ok: false, reason: reason, msg: msg };
  if (extra) Object.keys(extra).forEach(function (k) { r[k] = extra[k]; });
  _riv427Msg = msg;
  return r;
}
function _riv427KindId(v) {
  if (_riv427Kinds.indexOf(v) >= 0) return v;
  var hit = null;
  _riv427Kinds.forEach(function (k) {
    if (_riv427KindNames[k] === v) hit = k;
  });
  return hit;
}
function _riv427BadId(id) {
  return id == null || String(id) === '' || String(id) === '__proto__' ||
    String(id) === 'constructor' || String(id) === 'prototype' ||
    !/^[\w-]{1,64}$/.test(String(id));
}
/* 办事花费：底钱加照对手广州店数算的跑动花费，封顶；清
 * 洗时照同一规矩重算对平。 */
function _riv427Cost(kind, stores) {
  var kp = _riv427Params[kind];
  var basis = Math.max(0, Math.round(+stores || 0));
  var total = Math.min(kp.capYuan, kp.baseYuan + basis * kp.perStoreYuan);
  return { baseYuan: kp.baseYuan, subYuan: total - kp.baseYuan,
    totalYuan: total };
}
function _riv427Reserve(cashYuan, stores) {
  if (!(cashYuan >= 0) || !(stores > 0)) return null;
  return _riv427Round1(cashYuan /
    (stores * _riv427Params.reservePerStoreMonth));
}
function _riv427PhaseOf(cashYuan, stores) {
  var reserve = _riv427Reserve(cashYuan, stores);
  if (reserve == null) return 'missing';
  if (reserve < _riv427Params.distressReserve ||
      cashYuan < _riv427Params.distressCash) return 'distress';
  if (reserve < _riv427Params.pressureReserve) return 'pressured';
  if (reserve >= _riv427Params.expandReserve) return 'expanding';
  return 'steady';
}
function _riv427SnapTxt(row) {
  return '对手现金 ' + _riv427Money(row ? row.cashYuan : null) +
    '、广州 ' + (row ? row.storesGZ : 0) + ' 家店、储备约撑 ' +
    (row && row.reserveMonths != null ? row.reserveMonths : '暂缺') + ' 个月';
}
function _riv427HasState() {
  try {
    return !!(typeof GAME !== 'undefined' && GAME.state && GAME.state.cross &&
      GAME.state.cross.rival427 &&
      typeof GAME.state.cross.rival427 === 'object' &&
      !Array.isArray(GAME.state.cross.rival427));
  } catch (e) { return false; }
}
function _riv427Blank(today) {
  var rivals = {};
  try { Object.setPrototypeOf(rivals, null); } catch (e) {}
  return { v: 1, seq: 0, engagedDay: today, rivals: rivals, entries: [], agg: [] };
}
function _riv427NextSeq(st0) {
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
function _riv427JournalVerified() {
  var hits = [];
  var st = _riv427State();
  var journal = st && st.money ? st.money.journal : null;
  if (!Array.isArray(journal)) return hits;
  journal.forEach(function (e) {
    if (!e || typeof e !== 'object') return;
    var memo = String(e.memo || '');
    var kind = memo.indexOf('商圈价格应对 ') === 0 ? 'price'
      : memo.indexOf('新店选址复核 ') === 0 ? 'site' : '';
    if (!kind) return;
    var m = /(?:RW|RV|RX)-(\d{8})-(\d{3,9})(?!\d)/.exec(memo);
    if (!m) return;
    var hM = new RegExp('^' + _riv427KindNames[kind] +
      ' ([\\s\\S]+) 对手现金(\\d+)元 广州(\\d+)店 储备(\\d+(?:\\.\\d+)?)个月（单号 ' +
      m[0] + '）$').exec(memo);
    var biz = (e.bizRef && typeof e.bizRef === 'object' &&
      !Array.isArray(e.bizRef)) ? e.bizRef : null;
    if (!biz || biz.type !== 'rival427' || biz.id == null) return;
    hits.push({
      docNo: m[0], kind: kind,
      rivalName: hM ? hM[1] : null,
      day: Math.floor(_riv427Num(e.day, 0, 100000, 0)),
      amountYuan: Math.round(-_riv427Num(e.amountC, -10000000000000, 0, 0) / 100),
      cashYuan: hM ? +hM[2] : null,
      stores: hM ? +hM[3] : null,
      reserve: hM ? +hM[4] : null,
      bizId: String(biz.id),
    });
  });
  journal.forEach(function (e) {
    if (!e || typeof e !== 'object') return;
    var rm = /^办事费退回（单号 ([A-Z]{2}-\d{8}-\d{3,9})）$/
      .exec(String(e.memo || ''));
    if (!rm) return;
    var biz = (e.bizRef && typeof e.bizRef === 'object' &&
      !Array.isArray(e.bizRef)) ? e.bizRef : null;
    if (!biz || biz.type !== 'rival427' || biz.id == null) return;
    var amt = _riv427Num(e.amountC, 0, 10000000000000, 0);
    for (var i = 0; i < hits.length; i++) {
      if (!hits[i].refunded && hits[i].docNo === rm[1] &&
          hits[i].bizId === String(biz.id) &&
          Math.round(amt / 100) === hits[i].amountYuan) {
        hits[i].refunded = true;
        break;
      }
    }
  });
  return hits;
}

/* 坏档清洗：只认白名单字段。记录须种类对、对手编号与名
 * 字样子对、样子照现金与店数派生对得上、储备照同一口径
 * 现算对平、办事花费照店数重算对平、单号样子对且单号里
 * 的日子与记录日子对得上、日子不在往后。合格记录先全筛
 * 出来再排新旧截断；重复单号在流水验真排序之后才去重，
 * 同单号优先留流水对得上的那笔。同一对手挨得比三十天还
 * 近的后到记录不留；每家上回日子与次数由留下的记录现
 * 算。只清洗已有状态，不给旧档添格。 */
function _riv427Clean(st) {
  if (!st || typeof st !== 'object' || Array.isArray(st)) return null;
  var today = _riv427Day();
  var P = _riv427Params;
  var hits = _riv427JournalVerified();
  var entries = [];
  var validSnap = function (cash, stores, reserve, phase) {
    if (!(cash >= 0) || cash > 1000000000) return false;
    if (!(stores > 0) || stores > 100000) return false;
    if (reserve !== _riv427Reserve(cash, stores)) return false;
    return _riv427PhaseOf(cash, stores) === phase;
  };
  (Array.isArray(st.entries) ? st.entries : [])
    .forEach(function (o) {
      if (!o || typeof o !== 'object' || Array.isArray(o)) return;
      var kind = _riv427KindId(o.kind);
      if (!kind || _riv427BadId(o.rivalId)) return;
      var rivalName = String(o.rivalName || '').trim();
      if (!rivalName || rivalName.length > 60 || /[<>]/.test(rivalName)) return;
      var phase = String(o.phaseBefore || '');
      if (['expanding', 'steady', 'pressured', 'distress']
          .indexOf(phase) < 0) return;
      var intOf = function (v, hi) {
        var n = _riv427ReadNum(v, 0, hi);
        return n == null ? null : Math.round(n);
      };
      var cash = intOf(o.cashBefore, 1000000000);
      var stores = intOf(o.storesBefore, 100000);
      var reserveRaw = _riv427ReadNum(o.reserveBefore, 0, 1000000000);
      var reserve = reserveRaw == null ? null : _riv427Round1(reserveRaw);
      if (cash == null || stores == null || reserve == null) return;
      if (!validSnap(cash, stores, reserve, phase)) return;
      var opt = function (v, lo, hi, round2) {
        if (v == null) return null;
        var n = _riv427ReadNum(v, lo, hi);
        if (n == null) return undefined;
        return round2 ? Math.round(n * 100) / 100 : Math.round(n);
      };
      var priceIdx = opt(o.priceIdxBefore, 0, 10, true);
      var momentum = opt(o.momentumBefore, 0, 100, false);
      if (priceIdx === undefined || momentum === undefined) return;
      var day = Math.round(_riv427Num(o.day, 0, 100000, 0));
      if (!(day >= 1) || day > today) return;
      if (Math.round(_riv427Num(o.basisYuan, 0, 1e12, 0)) !== stores) return;
      var cost = _riv427Cost(kind, stores);
      if (Math.round(_riv427Num(o.baseYuan, 0, 1e12, 0)) !== cost.baseYuan ||
          Math.round(_riv427Num(o.subYuan, 0, 1e12, 0)) !== cost.subYuan ||
          Math.round(_riv427Num(o.totalYuan, 0, 1e12, 0)) !== cost.totalYuan) return;
      var docNo = String(o.docNo || '');
      var m = new RegExp('^' + _riv427DocPrefix[kind] + '-(\\d{8})-(\\d{3,9})$')
        .exec(docNo);
      if (!m || m[1] !== _riv427Ymd(day)) return;
      entries.push({
        id: 'rival427-' + (+m[2]), docNo: docNo, kind: kind,
        kindName: _riv427KindNames[kind],
        rivalId: String(o.rivalId), rivalName: rivalName,
        phaseBefore: phase,
        cashBefore: cash, storesBefore: stores, reserveBefore: reserve,
        priceIdxBefore: priceIdx, momentumBefore: momentum,
        basisYuan: stores,
        baseYuan: cost.baseYuan, subYuan: cost.subYuan,
        totalYuan: cost.totalYuan,
        day: day, basis: String(o.basis || '').slice(0, 240),
        seqNo: +m[2], verified: false,
      });
    });
  /* 记录丢失但流水凭证还在时照凭证重建，冷却与单号不失效。 */
  hits.forEach(function (h) {
    if (entries.some(function (e) { return e.docNo === h.docNo; })) return;
    if (h.refunded || _riv427BadId(h.bizId)) return;
    if (!h.rivalName || h.rivalName.length > 60 || /[<>]/.test(h.rivalName)) return;
    if (!(h.day >= 1) || h.day > today) return;
    var phase = _riv427PhaseOf(h.cashYuan, h.stores);
    if (phase === 'missing') return;
    if (!validSnap(h.cashYuan, h.stores, h.reserve, phase)) return;
    var docM = new RegExp('^' + _riv427DocPrefix[h.kind] +
      '-(\\d{8})-(\\d{3,9})$').exec(h.docNo);
    if (!docM || docM[1] !== _riv427Ymd(h.day)) return;
    var cost = _riv427Cost(h.kind, h.stores);
    if (cost.totalYuan !== h.amountYuan) return;
    entries.push({
      id: 'rival427-' + (+docM[2]), docNo: h.docNo, kind: h.kind,
      kindName: _riv427KindNames[h.kind],
      rivalId: h.bizId, rivalName: h.rivalName, phaseBefore: phase,
      cashBefore: h.cashYuan, storesBefore: h.stores,
      reserveBefore: h.reserve, priceIdxBefore: null,
      momentumBefore: null, basisYuan: h.stores,
      baseYuan: cost.baseYuan, subYuan: cost.subYuan,
      totalYuan: cost.totalYuan, day: h.day, basis: '',
      seqNo: +docM[2], verified: false,
    });
  });
  var hitsByDoc = Object.create(null);
  hits.forEach(function (h) {
    if (!h.refunded) (hitsByDoc[h.docNo] || (hitsByDoc[h.docNo] = [])).push(h);
  });
  var claimOk = function (h, e) {
    return h.docNo === e.docNo && h.day === e.day &&
      h.amountYuan === e.totalYuan && h.bizId === e.rivalId &&
      h.kind === e.kind && h.rivalName === e.rivalName &&
      h.cashYuan === e.cashBefore && h.stores === e.storesBefore &&
      h.reserve === e.reserveBefore;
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
    var st0 = _riv427State();
    var mo = st0 && _riv427IsObj(st0.money) ? st0.money : null;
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
  var aggSrc = entries.slice();
  var latestOf = function (wantVerified) {
    var map = Object.create(null);
    entries.forEach(function (e) {
      if (!!e.verified !== wantVerified) return;
      var cur = map[e.rivalId];
      if (!cur || e.day > cur.day ||
          (e.day === cur.day && e.seqNo > cur.seqNo)) map[e.rivalId] = e;
    });
    return map;
  };
  var latestVerified = latestOf(true);
  var latestUnverified = latestOf(false);
  var latestCap = Math.max(P.entryCap * 4,
    Object.keys(latestVerified).length +
    Object.keys(latestUnverified).length);
  var kept = [], keptSet = new Set(), keptDays = Object.create(null);
  var clashOf = function (e) {
    return (keptDays[e.rivalId] || []).some(function (d) {
      return Math.abs(d - e.day) < P.coolDays;
    });
  };
  var keepOne = function (e) {
    kept.push(e); keptSet.add(e);
    (keptDays[e.rivalId] || (keptDays[e.rivalId] = [])).push(e.day);
  };
  entries.forEach(function (e) {
    if (!e.verified || kept.length >= latestCap) return;
    if (latestVerified[e.rivalId] === e) keepOne(e);
  });
  entries.forEach(function (e) {
    if (!e.verified || kept.length >= P.entryCap || keptSet.has(e)) return;
    if (!clashOf(e)) keepOne(e);
  });
  entries.forEach(function (e) {
    if (e.verified || kept.length >= latestCap) return;
    if (latestUnverified[e.rivalId] === e && !clashOf(e)) keepOne(e);
  });
  entries.forEach(function (e) {
    if (e.verified || kept.length >= P.entryCap || keptSet.has(e)) return;
    if (!clashOf(e)) keepOne(e);
  });
  entries = kept;
  entries.sort(function (a, b) {
    if (b.day !== a.day) return b.day - a.day;
    return b.seqNo - a.seqNo;
  });
  var rivalRecs = {};
  try { Object.setPrototypeOf(rivalRecs, null); } catch (e) {}
  var seq = Math.round(_riv427Num(st.seq, 0, 999999999, 0));
  hits.forEach(function (h) {
    var hs = +(String(h.docNo).match(/-(\d{3,9})$/) || [])[1];
    if (hs >= 1) seq = Math.max(seq, hs);
  });
  entries.forEach(function (e) {
    seq = Math.max(seq, e.seqNo);
    var rec = rivalRecs[e.rivalId] ||
      (rivalRecs[e.rivalId] = { rivalId: e.rivalId, lastDay: 0, count: 0 });
    rec.count++;
    if (e.day > rec.lastDay) rec.lastDay = e.day;
  });
  /* 回看聚合计数防截断丢：被截断但不与留存记录冷却相撞的
   * 合格记录聚合留单号/日子/金额（只留近两个回看窗）。 */
  var agg = [], aggSeen = Object.create(null), keptDoc = Object.create(null);
  entries.forEach(function (e) { keptDoc[e.docNo] = true; });
  var aggPush = function (docNo, day, totalYuan) {
    if (aggSeen[docNo] || keptDoc[docNo]) return;
    if (!(day > today - P.windowDays * 2) || day > today) return;
    if (!(totalYuan > 0) || totalYuan > 100000000) return;
    aggSeen[docNo] = true;
    agg.push({ docNo: docNo, day: day, totalYuan: totalYuan });
    var s = +(String(docNo).match(/-(\d{3,9})$/) || [])[1];
    if (s >= 1) seq = Math.max(seq, s);
  };
  var clashList = entries.slice();
  aggSrc.slice().sort(function (a, b) {
    return b.day - a.day || b.seqNo - a.seqNo;
  }).forEach(function (e) {
    if (keptDoc[e.docNo]) return;
    var bad = clashList.some(function (k) {
      return k.rivalId === e.rivalId && Math.abs(k.day - e.day) < P.coolDays;
    });
    if (bad) return;
    clashList.push(e);
    aggPush(e.docNo, e.day, e.totalYuan);
  });
  var st1 = _riv427State();
  var mo1 = st1 && _riv427IsObj(st1.money) ? st1.money : null;
  (Array.isArray(st.agg) ? st.agg : []).forEach(function (a) {
    if (!a || typeof a !== 'object' || Array.isArray(a)) return;
    var docNo = String(a.docNo || '');
    if (!/^[A-Z]{2}-\d{8}-\d{3,9}$/.test(docNo)) return;
    var day = Math.round(+a.day), totalYuan = Math.round(+a.totalYuan);
    if (!isFinite(day) || !isFinite(totalYuan)) return;
    if (hits.some(function (h) { return h.docNo === docNo && h.refunded; })) return;
    var hit = hits.some(function (h) {
      return h.docNo === docNo && h.day === day &&
        h.amountYuan === totalYuan && !h.refunded;
    });
    var dropped = mo1 ? +mo1.journalDroppedDay : NaN;
    if (!hit && mo1 && Array.isArray(mo1.journal) &&
        !(isFinite(dropped) && dropped >= day)) return;
    aggPush(docNo, day, totalYuan);
  });
  agg.sort(function (a, b) { return b.day - a.day; });
  if (agg.length > 10000) agg = agg.slice(0, 10000);
  return {
    v: 1, seq: seq,
    engagedDay: Math.min(today,
      Math.round(_riv427Num(st.engagedDay, 0, 100000, 0))),
    rivals: rivalRecs, entries: entries, agg: agg,
  };
}
function _riv427Peek() {
  if (!_riv427HasState()) return null;
  try { return _riv427Clean(GAME.state.cross.rival427); }
  catch (e) { return null; }
}
function _riv427Ensure() {
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return null;
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object' ||
      Array.isArray(GAME.state.cross)) {
    GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  if (!_riv427HasState()) GAME.state.cross.rival427 = _riv427Blank(_riv427Day());
  var clean = _riv427Peek();
  if (clean) GAME.state.cross.rival427 = clean;
  return clean;
}
function rival427Restore(saved) {
  if (arguments.length === 0) return _riv427Peek();
  _riv427Msg = ''; _riv427Confirm = ''; _riv427SelId = '';
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return null;
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object' ||
      Array.isArray(GAME.state.cross)) {
    GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  if (saved && typeof saved === 'object' && !Array.isArray(saved)) {
    GAME.state.cross.rival427 =
      _riv427Clean(JSON.parse(JSON.stringify(saved)));
  } else {
    delete GAME.state.cross.rival427;
  }
  return _riv427Peek();
}

/* ---------- 读现账（只读，不唤起播种、不改对手账） ---------- */
function _riv427Decision(row) {
  if (!row || row.phase === 'missing') return '账暂缺，先看不了它怎么拿主意';
  if (row.phase === 'exited') return '已经退出广州，不再开店调价';
  if (row.phase === 'distress') {
    return row.storesGZ > 1
      ? '先关店止血、四处找钱，撑不住就倒闭退出'
      : '只剩一家店硬撑，钱再枯竭下去就倒闭退出';
  }
  if (row.phase === 'pressured') {
    if (row.strategy === '品质型') return '承压先上新菜抢客，不敢大降价烧钱';
    if (row.strategy === '保守型') return '承压收紧排班省钱，守着现有门店';
    return '承压降价做活动抢客，价钱先动';
  }
  if (row.stance === '守势') {
    return '手头紧先守着现有门店，不扩张也不大降价抢客';
  }
  if (row.phase === 'expanding') {
    return row.strategy === '品质型'
      ? '钱宽裕投研发上新，也盘算再开新店'
      : '钱宽裕盘算扩张开店，盯上好铺位就下手';
  }
  return row.strategy === '价格型'
    ? '平稳经营，时不时降价做活动抢客'
    : row.strategy === '保守型'
      ? '平稳经营，守着现有门店慢慢攒钱'
      : '平稳经营，盯着周边动静再拿主意';
}
function _riv427Row(b, near, promoCount) {
  var co = _riv427IsObj(b.company) ? b.company : null;
  var exited = !!(b.exited || b.stance === '已并入' || b.stance === '已退出');
  var cashRaw = _riv427ReadNum(b.cash, 0, 1000000000);
  var storesRaw = _riv427ReadNum(b.storesGZ, 0, 100000);
  var cashYuan = cashRaw == null ? null : Math.round(cashRaw);
  var storesGZ = storesRaw == null ? null : Math.round(storesRaw);
  var reserve = cashYuan != null && storesGZ > 0
    ? _riv427Reserve(cashYuan, storesGZ) : null;
  var phase = exited ? 'exited'
    : cashYuan == null || !(storesGZ > 0) ? 'missing'
    : _riv427PhaseOf(cashYuan, storesGZ);
  var intOrNull = function (v, hi) {
    var n = co ? _riv427ReadNum(co[v], 0, hi) : null;
    return n == null ? null : Math.round(n);
  };
  var priceRaw = _riv427ReadNum(b.priceIdx, 0, 10);
  var qualityRaw = _riv427ReadNum(b.quality, 0, 100);
  var rawName = String(b.name || '').trim().slice(0, 60);
  var row = {
    id: String(b.id), rawId: b.id,
    name: rawName || '没名字的对手',
    nameOk: !!rawName && !/[<>]/.test(rawName),
    trait: String(b.trait || '').trim().slice(0, 30),
    kind: String(b.kind || '').trim().slice(0, 20),
    stance: String(b.stance || '').trim().slice(0, 20),
    dynamic: String(b.dynamic || '').trim().slice(0, 80),
    strategy: co && typeof co.strategy === 'string'
      ? co.strategy.slice(0, 20) : '',
    lastMove: co && typeof co.lastMove === 'string'
      ? co.lastMove.slice(0, 100) : '',
    exited: exited, phase: phase, phaseName: _riv427PhaseNames[phase],
    eligible: phase !== 'exited' && phase !== 'missing',
    canHelp: phase !== 'exited' && phase !== 'missing',
    cashYuan: exited ? cashYuan : cashYuan,
    storesGZ: storesGZ,
    reserveMonths: exited ? null : reserve,
    staff: intOrNull('staff', 1000000),
    momentum: intOrNull('momentum', 100),
    opened: intOrNull('opened', 100000),
    closed: intOrNull('closed', 100000),
    distressDays: intOrNull('distressDays', 100000),
    priceIdx: priceRaw == null ? null : Math.round(priceRaw * 100) / 100,
    quality: qualityRaw == null ? null : Math.round(qualityRaw),
    nearCount: near ? near.count : 0,
    nearZones: near ? near.zones : [],
    promoCount: promoCount || 0,
    helpCount: 0, lastDay: 0, lastTxt: '', nextDay: 0, nextTxt: '',
    missing: [],
  };
  row.decision = _riv427Decision(row);
  if (!exited && cashYuan == null) row.missing.push('对手现金');
  if (!exited && !(storesGZ > 0)) row.missing.push('广州门店数');
  if (!exited && !co) row.missing.push('员工与打法');
  return row;
}
function _riv427Book(today, st) {
  var state = _riv427State();
  var rivals = state && _riv427IsObj(state.rivals) ? state.rivals : null;
  var brands = rivals && Array.isArray(rivals.brands) ? rivals.brands : null;
  var book = { known: false, rows: [], rivalCount: null, activeCount: null,
    expandingCount: 0, pressuredCount: 0, distressCount: 0,
    cashTotal: null, storesTotal: null, knownCount: 0, missingCount: 0, missing: [] };
  if (!brands || !brands.length) {
    book.missing = ['对手账'];
    return book;
  }
  var ourIds = Object.create(null);
  var ourList = state && _riv427IsObj(state.stores) &&
    Array.isArray(state.stores.list) ? state.stores.list : [];
  ourList.slice(0, 1000).forEach(function (s) {
    if (_riv427IsObj(s) && s.id != null) ourIds[String(s.id)] = true;
  });
  var nearBy = Object.create(null), promoBy = Object.create(null);
  var rStores = Array.isArray(rivals.stores) ? rivals.stores : [];
  rStores.slice(0, 1000).forEach(function (rs) {
    if (!_riv427IsObj(rs) || _riv427BadId(rs.brandId)) return;
    if (rs.state && rs.state !== '营业中') return;
    var key = String(rs.brandId);
    if (rs.anchorStoreId != null && ourIds[String(rs.anchorStoreId)]) {
      var rec = nearBy[key] || (nearBy[key] = { count: 0, zones: [] });
      rec.count++;
      var zone = String(rs.zone || '').trim().slice(0, 30);
      if (zone && rec.zones.indexOf(zone) < 0 && rec.zones.length < 4) {
        rec.zones.push(zone);
      }
    }
    if (+rs.promoUntil >= today) promoBy[key] = (promoBy[key] || 0) + 1;
  });
  book.listTruncated = brands.length > 1000;
  var seen = Object.create(null);
  var cashSum = 0, storesSum = 0, anyKnown = false;
  brands.slice(0, 1000).forEach(function (b) {
    if (!_riv427IsObj(b) || _riv427BadId(b.id)) return;
    var key = String(b.id);
    if (seen[key]) return;
    seen[key] = true;
    var row = _riv427Row(b, nearBy[key], promoBy[key]);
    var rec = st && st.rivals ? st.rivals[key] : null;
    if (rec) {
      row.helpCount = rec.count;
      row.lastDay = rec.lastDay;
      row.lastTxt = rec.lastDay ? _riv427Date(rec.lastDay) : '';
      row.nextDay = rec.lastDay ? rec.lastDay + _riv427Params.coolDays : 0;
      row.nextTxt = row.nextDay > today ? _riv427Date(row.nextDay) : '';
    }
    if (row.phase === 'expanding') book.expandingCount++;
    if (row.phase === 'pressured') book.pressuredCount++;
    if (row.phase === 'distress') book.distressCount++;
    if (row.phase === 'missing') book.missingCount++;
    if (row.eligible) {
      anyKnown = true; book.knownCount++;
      cashSum += row.cashYuan || 0;
      storesSum += row.storesGZ || 0;
    }
    book.rows.push(row);
  });
  book.rivalCount = book.rows.length;
  book.activeCount = book.rows.filter(function (r) {
    return !r.exited;
  }).length;
  book.known = book.rivalCount > 0;
  if (anyKnown) { book.cashTotal = cashSum; book.storesTotal = storesSum; }
  var rank = { distress: 0, expanding: 1, pressured: 2, steady: 3,
    missing: 4, exited: 5 };
  book.rows.sort(function (a, b) {
    if (rank[a.phase] !== rank[b.phase]) return rank[a.phase] - rank[b.phase];
    return (b.nearCount - a.nearCount) ||
      ((b.cashYuan || 0) - (a.cashYuan || 0));
  });
  if (!book.rivalCount) book.missing.push('对手账');
  return book;
}
function _riv427Step(row, kind, today, cash) {
  var cost = row && row.storesGZ > 0
    ? _riv427Cost(kind, row.storesGZ)
    : { baseYuan: _riv427Params[kind].baseYuan, subYuan: 0, totalYuan: 0 };
  var why = '';
  if (!row) why = '没认出这是哪家对手';
  else if (_riv427BadId(row.id) || !row.nameOk) {
    why = '这家对手的编号或名字暂缺，先把对手账记细了再办';
  } else if (row.phase === 'exited') {
    why = row.name + '已经退出广州，不再开店调价，不凭空花钱应对';
  } else if (row.phase === 'missing') {
    why = row.name + '的' + row.missing.join('、') +
      '有一格暂缺，先把账记细了再办，免得闭着眼睛花钱';
  } else if (!(cost.totalYuan > 0)) {
    why = row.name + '这一回的办事花费还没算清，先把账记细了再办';
  } else if (row.nextDay > today) {
    why = '上回' + row.lastTxt + '刚对这家对手办过，' +
      row.nextTxt + '之后再办下一回';
  } else if (cash == null) why = '公司现金的账还没对上，先不办';
  else if (cash < cost.totalYuan) {
    why = '这一回要花 ' + _riv427Money(cost.totalYuan) +
      '，公司现金只有 ' + _riv427Money(cash) + '，还差 ' +
      _riv427Money(cost.totalYuan - cash);
  }
  return {
    kind: kind, kindName: _riv427KindNames[kind],
    baseYuan: cost.baseYuan, subYuan: cost.subYuan,
    totalYuan: cost.totalYuan,
    basisYuan: row ? row.storesGZ : null,
    can: !why, why: why || '现在就可以办',
  };
}
function _riv427Chain(row, group) {
  var steps = [];
  if (!row) return steps;
  var t1 = row.phase === 'missing'
    ? row.name + '手里有多少钱暂缺：' + row.missing.join('、') +
      '没记上，不编现金不编储备。这一环读到了，这里就摆出来。'
    : row.exited
      ? row.name + '已经退出广州，手里的钱与门店不再往下算。'
      : row.name + '自己账上有现金 ' + _riv427Money(row.cashYuan) +
        '，广州 ' + row.storesGZ + ' 家店，照单店每月开销约五万五摊算，' +
        '储备约撑 ' + row.reserveMonths + ' 个月。钱是它自己的，' +
        '开店关店调价都先动这笔钱，不进我们的账、这里只摆出来看不重复算。';
  steps.push({ key: 'funds', label: '一、对手自有资金', known: row.eligible,
    value: row.eligible ? '储备约 ' + row.reserveMonths + ' 个月'
      : row.phaseName, text: t1 });
  var t2 = row.phase === 'missing'
    ? row.name + '广州多少家店、多少员工暂缺，不编店数。'
    : row.name + '广州 ' + row.storesGZ + ' 家店' +
      (row.staff != null ? '、员工约 ' + row.staff + ' 人' : '、员工数暂缺') +
      (row.opened != null || row.closed != null
        ? '，记着新开 ' + (row.opened || 0) + ' 家、关掉 ' +
          (row.closed || 0) + ' 家' : '') +
      (row.strategy ? '，打法是' + row.strategy : '') +
      (row.momentum != null ? '，势头 ' + row.momentum : '') +
      '。店开得多，房租人工每月烧得越厚，储备掉得越快。';
  steps.push({ key: 'stores', label: '二、门店与员工', known: row.eligible,
    value: row.storesGZ != null ? '广州 ' + row.storesGZ + ' 家店' : '暂缺',
    text: t2 });
  var t3 = row.priceIdx == null
    ? row.name + '价钱定在什么水位暂缺，不编它降没降价。'
    : row.name + '价钱水位约是周边均价的 ' + row.priceIdx + ' 倍' +
      (row.quality != null ? '，出品水准约 ' + row.quality : '') +
      (row.promoCount ? '，眼下有 ' + row.promoCount + ' 家店在做活动' : '') +
      '。' + (row.phase === 'pressured'
        ? '储备承压时它多半先降价做活动抢客，价钱先动、毛利跟着薄。'
        : row.phase === 'distress'
          ? '钱枯竭时降价也救不回现金，它先想的是关店止血。'
          : '钱不紧时它不大打价格战，价钱大体稳着。');
  steps.push({ key: 'price', label: '三、它怎么调价', known: row.priceIdx != null,
    value: row.priceIdx != null ? '价钱约 ' + row.priceIdx + ' 倍' : '暂缺',
    text: t3 });
  steps.push({ key: 'decision', label: '四、它眼下怎么拿主意',
    known: row.phase !== 'missing', value: row.phaseName,
    text: row.name + '眼下' + row.phaseName + '：' + row.decision + '。' +
      (row.lastMove ? '最近记着的一步是「' + row.lastMove + '」。' : '') +
      (row.dynamic ? '城里传的是「' + row.dynamic + '」。' : '') +
      '它拿主意看的是自家现金与店数，不看我们脸色；我们只能提前应对。' });
  var t5 = row.phase === 'distress'
    ? row.name + '储备只够撑约 ' + row.reserveMonths + ' 个月' +
      (row.distressDays ? '，钱枯竭已经 ' + row.distressDays + ' 天' : '') +
      '。先关店止血，关到只剩一家还撑不住，满一个月就倒闭退出广州；' +
      '它退出的铺位与客人，才是我们接得住的机会。'
    : row.phase === 'pressured'
      ? row.name + '储备约撑 ' + row.reserveMonths + ' 个月，离枯竭还有一截，' +
        '眼下倒闭风险不高；再承压下去，先收缩关店、后谈倒闭。'
      : row.exited
        ? row.name + '已经退出，破产这截已经落定，不再往下算。'
        : row.phase === 'missing'
          ? row.name + '现金店数暂缺，倒闭风险先算不了，不编。'
          : row.name + '储备约撑 ' + row.reserveMonths + ' 个月，倒闭风险低，' +
            '眼下想的是怎么抢客扩张，不是能不能活下去。';
  steps.push({ key: 'risk', label: '五、收缩与倒闭风险',
    known: row.phase !== 'missing',
    value: row.phase === 'distress' ? '倒闭风险高' : row.phaseName, text: t5 });
  var t6 = row.nearCount
    ? row.name + '有 ' + row.nearCount + ' 家店贴着我们的店' +
      (row.nearZones.length ? '（' + row.nearZones.join('、') + '）' : '') +
      '。它降价、新开店或关店，先动的是这几家店周边的客人，再往后才是我们这几家店的营收；' +
      '没贴着的店不跟着一起变。公司现金眼下 ' +
      (group.cashYuan == null ? '暂缺' : _riv427Money(group.cashYuan)) + '。'
    : row.name + '眼下没有店贴着我们的店，它开店关店调价先动的是它自家账，' +
      '传到我们营收上要绕一圈。公司现金眼下 ' +
      (group.cashYuan == null ? '暂缺' : _riv427Money(group.cashYuan)) + '。';
  steps.push({ key: 'impact', label: '六、传到我们这边', known: true,
    value: row.nearCount ? '贴着我们 ' + row.nearCount + ' 家店' : '没贴着',
    text: t6 });
  var c1 = row.storesGZ > 0 ? _riv427Cost('price', row.storesGZ).totalYuan : null;
  var c2 = row.storesGZ > 0 ? _riv427Cost('site', row.storesGZ).totalYuan : null;
  var t7 = c1 == null || !row.canHelp
    ? '这家对手账暂缺或已退出，商圈价格应对与新店选址复核哪头划算先算不了；现金先留在公司账上。'
    : '商圈价格应对眼下要花 ' + _riv427Money(c1) +
      '，把贴着它的商圈价钱与活动挨个对一遍、该跟的跟该守的守；新店选址复核花 ' +
      _riv427Money(c2) + '，便宜些，把它可能下手的铺位与我们下一家店的位置再核一遍。' +
      '什么都不办，它照自家账拿主意，我们照原样接。哪头划算，看它是降价抢客凶、' +
      '还是扩张下手快，现金眼下紧不紧。真改价真选址仍走各自那条路，这一笔不重复算。';
  steps.push({ key: 'opportunity', label: '七、价格应对还是选址复核',
    known: c1 != null && row.canHelp,
    value: row.eligible ? row.phaseName : '暂缺', text: t7 });
  steps.push({ key: 'people', label: '八、谁和谁连着', known: true,
    value: row.name,
    text: row.name + '的老板与店长先看自家现金，决定开店关店还是降价；' +
      '我们贴着它的店长先感受到客人被抢走多少；总部算清哪家对手值得商圈价格应对、' +
      '哪家值得新店选址复核，别一家一家硬扛。它先动的是自家现金，跟着动的是周边客人，' +
      '再往后才是我们的营收与集团现金。' });
  return steps;
}
function _riv427EntryView(e, rowById, today) {
  var row = rowById[e.rivalId] || null;
  var dueDay = e.day + _riv427Params.windowDays;
  var cmp = function (label, before, now) {
    return label + '办时' + (before == null ? '暂缺' : before) +
      '、眼下' + (now == null ? '暂缺' : now);
  };
  var parts = [
    cmp('对手样子', _riv427PhaseNames[e.phaseBefore],
      row ? row.phaseName : null),
    cmp('对手现金', _riv427Money(e.cashBefore),
      row && row.cashYuan != null ? _riv427Money(row.cashYuan) : null),
    cmp('广州门店', e.storesBefore + ' 家',
      row && row.storesGZ != null ? row.storesGZ + ' 家' : null),
    cmp('储备', '约 ' + e.reserveBefore + ' 个月',
      row && row.reserveMonths != null
        ? '约 ' + row.reserveMonths + ' 个月' : null),
  ];
  var text = _riv427Date(e.day) + '对' + e.rivalName + '办了' + e.kindName +
    '（单号 ' + e.docNo + '），花了' + _riv427Money(e.totalYuan) +
    '；' + parts.join('；') +
    (!row ? '。这家对手眼下不在对手账上，变化先对照不了。'
      : today >= dueDay
        ? '。已经满一个月，变化只对照，不都算到这一笔头上。'
        : '。还没满一个月，' + _riv427Date(dueDay) + '再回看，变化只对照。');
  return {
    docNo: e.docNo, kind: e.kind, kindName: e.kindName,
    rivalId: e.rivalId, rivalName: e.rivalName,
    phaseBefore: e.phaseBefore, phaseNow: row ? row.phase : null,
    cashBefore: e.cashBefore, cashNow: row ? row.cashYuan : null,
    storesBefore: e.storesBefore, storesNow: row ? row.storesGZ : null,
    reserveBefore: e.reserveBefore,
    reserveNow: row ? row.reserveMonths : null,
    totalYuan: e.totalYuan, day: e.day, dateTxt: _riv427Date(e.day),
    dueTxt: _riv427Date(dueDay), due: today >= dueDay, text: text,
  };
}
function _riv427Review(st, rowById, today) {
  var P = _riv427Params;
  var history = st ? st.entries.map(function (e) {
    return _riv427EntryView(e, rowById, today);
  }) : [];
  var bucket = function (fromDay, toDay) {
    var rows = history.filter(function (e) {
      return e.day > fromDay && e.day <= toDay;
    });
    var seen = Object.create(null);
    rows.forEach(function (e) { seen[e.docNo] = true; });
    ((st && Array.isArray(st.agg)) ? st.agg : []).forEach(function (e) {
      if (e && !seen[e.docNo] && e.day > fromDay && e.day <= toDay) {
        rows.push(e);
      }
    });
    return {
      count: rows.length,
      totalYuan: rows.reduce(function (n, e) { return n + e.totalYuan; }, 0),
    };
  };
  var recent = bucket(today - P.windowDays, today);
  var earlier = bucket(today - P.windowDays * 2, today - P.windowDays);
  var text = recent.count
    ? '近一个月亲手办过' + recent.count + '回，共花' +
      _riv427Money(recent.totalYuan) + '；再往前一个月办过' +
      earlier.count + '回，共花' + _riv427Money(earlier.totalYuan) +
      '。每回办时对手现金多少、广州多少家店、储备够撑几个月，' +
      '眼下各是多少，都在下面对照。'
    : '近一个月还没亲手对哪家对手办商圈价格应对或新店选址复核' +
      (earlier.count
        ? '；再往前一个月办过' + earlier.count + '回，共花' +
          _riv427Money(earlier.totalYuan) + '。'
        : '；哪家对手动静大，就亲手办一回，一个月后回看。');
  return { recent: recent, earlier: earlier, text: text, history: history };
}
function rival427View(selId) {
  var P = _riv427Params;
  var today = _riv427Day();
  var cash = _riv427Cash();
  var st = _riv427Peek();
  var book = _riv427Book(today, st);
  var rowById = Object.create(null);
  book.rows.forEach(function (r) { rowById[r.id] = r; });
  var group = {
    cashYuan: cash, rivalKnown: book.known,
    rivalCount: book.rivalCount, activeCount: book.activeCount,
    expandingCount: book.expandingCount,
    pressuredCount: book.pressuredCount,
    distressCount: book.distressCount,
    rivalCashTotal: book.cashTotal, rivalStoresTotal: book.storesTotal,
    rivalKnownCount: book.knownCount, rivalMissingCount: book.missingCount,
    listTruncated: !!book.listTruncated,
  };
  var want = selId != null && selId !== '' ? String(selId) : _riv427SelId;
  var sel = want ? rowById[want] || null : null;
  if (!sel && want) {
    book.rows.forEach(function (r) { if (!sel && r.name === want) sel = r; });
  }
  if (!sel) sel = book.rows[0] || null;
  var missing = [];
  if (!book.rows.length) {
    missing.push('对手账暂缺，哪家对手钱宽裕、哪家快撑不住先看不了，不编现金不编店数。');
  }
  if (book.listTruncated) {
    missing.push('对手名单太多、只摆前一千家，后面的这次没读完。');
  }
  if (cash == null) {
    missing.push('公司现金的账还没对上，干预要花多少、够不够付先看不了。');
  }
  if (sel && sel.missing.length) {
    missing.push(sel.name + '的' + sel.missing.join('、') +
      '暂缺，读到多少摆多少，不拿估算数充数。');
  }
  var review = _riv427Review(st, rowById, today);
  var text;
  if (!book.rows.length) {
    text = '对手账还没对上，对手自己怎么做生意先看不了，不编现金、不编店数。';
  } else {
    text = '对手账上 ' + book.rivalCount + ' 家对手，在营 ' +
      book.activeCount + ' 家，钱宽裕想扩张的 ' + book.expandingCount +
      ' 家、承压抢客的 ' + book.pressuredCount + ' 家、钱枯竭收缩的 ' +
      book.distressCount + ' 家' +
      (book.cashTotal != null
        ? '，已记清现金的 ' + book.knownCount + ' 家合计 ' +
          _riv427Money(book.cashTotal) + '、广州合计 ' + book.storesTotal +
          ' 家店' + (book.missingCount
            ? '（另有 ' + book.missingCount + ' 家现金或店数暂缺，没计进合计）' : '') : '') +
      '。眼下看的是' + sel.name + '（' + sel.phaseName + '）' +
      (sel.eligible
        ? '，' + _riv427SnapTxt(sel) : '') +
      '。' + (cash == null ? '' : '公司现金眼下 ' + _riv427Money(cash) + '。');
  }
  return {
    known: book.rows.length > 0, day: today, dateTxt: _riv427Date(today),
    cashYuan: cash, group: group,
    rows: book.rows.slice(0, P.topRows), allRows: book.rows,
    selId: sel ? sel.id : '', sel: sel,
    chain: sel ? _riv427Chain(sel, group) : [],
    steps: sel ? {
      price: _riv427Step(sel, 'price', today, cash),
      site: _riv427Step(sel, 'site', today, cash),
    } : null,
    history: review.history, review: review,
    missing: missing, text: text,
  };
}

function _riv427Gate(fee, opts, what) {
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
      _riv427Money(fee) + '，没确认之前一分钱不动。',
  };
}
function _riv427GateRollback(opts) {
  try {
    if (typeof governanceMajorGateRollback === 'function') {
      governanceMajorGateRollback(opts);
    }
  } catch (e) {}
}
function _riv427GateCommit(opts) {
  try {
    if (typeof governanceMajorGateCommit === 'function') {
      governanceMajorGateCommit(opts);
    }
  } catch (e) {}
}
function _riv427PayCompany(total, why, rivalId) {
  try {
    return !!(typeof GAME !== 'undefined' && GAME.mut && GAME.mut.money &&
      typeof GAME.mut.money.spend === 'function' &&
      GAME.mut.money.spend(total, why,
        { acct: 'misc', bizRef: { type: 'rival427', id: rivalId },
          memo: why }));
  } catch (e) { return false; }
}
function _riv427RefundCompany(total, docNo, bizId) {
  try {
    var why = '办事费退回（单号 ' + docNo + '）';
    return !!(typeof GAME !== 'undefined' && GAME.mut && GAME.mut.money &&
      typeof GAME.mut.money.earn === 'function' &&
      GAME.mut.money.earn(total, why,
        { acct: 'misc', bizRef: { type: 'rival427', id: bizId },
          memo: why }));
  } catch (e) { return false; }
}
function _riv427RecordAlive(docNo) {
  var st = _riv427Peek();
  return !!(st && Array.isArray(st.entries) &&
    st.entries.some(function (e) { return e.docNo === docNo; }));
}

/* ---------- 亲手干预：商圈价格应对 / 新店选址复核（两步确认） ---------- */
function rival427Help(rivalId, kindName, confirmed, opts) {
  opts = (opts && typeof opts === 'object' && !Array.isArray(opts)) ? opts : {};
  var kind = _riv427KindId(kindName);
  if (!kind) {
    return _riv427Reject('kind',
      '没认出办哪一件，先选商圈价格应对还是新店选址复核再办，钱一分没动。');
  }
  var view0 = rival427View(rivalId);
  var row0 = view0.sel;
  if (!row0 || (String(row0.id) !== String(rivalId) &&
      row0.name !== String(rivalId))) {
    return _riv427Reject('rival',
      '对手账上没认出这家对手，先选一家再办，钱一分没动。');
  }
  var today = _riv427Day();
  var view = view0;
  var row = row0;
  var step = view.steps ? view.steps[kind] : null;
  if (!step || !step.can) {
    return _riv427Reject('help',
      row.name + '这一回先办不了：' +
        (step ? step.why : '这家对手的账暂缺') + '，钱一分没动。',
      { rivalId: row.id, kind: kind, phase: row.phase,
        totalYuan: step ? step.totalYuan : 0 });
  }
  var confirmKey = kind + ':' + row.id + ':' + step.totalYuan +
    ':' + today + ':' + row.phase + ':' +
    JSON.stringify(row) + ':' + view.cashYuan;
  var askedKey = _riv427Confirm;
  var yesKey = typeof confirmed === 'string' ? confirmed
    : confirmed === true ? askedKey : '';
  if (!yesKey || !askedKey) {
    _riv427Confirm = confirmKey;
    _riv427SelId = row.id;
    return _riv427Reject('confirm',
      '真要对' + row.name + '办' + step.kindName + '吗？' +
      _riv427SnapTxt(row) + '，它眼下' + row.phaseName + '、' +
      row.decision + '。' + (kind === 'price'
        ? '把贴着它的商圈价钱与活动挨个对一遍，办事底钱 '
        : '把它可能下手的铺位与我们下一家店的位置再核一遍，办事底钱 ') +
      _riv427Money(step.baseYuan) + '、跑动花费 ' +
      _riv427Money(step.subYuan) + '，一共 ' +
      _riv427Money(step.totalYuan) +
      '，钱从公司现金出。这一笔只记你亲手办过这件事和当时对手的样子，' +
      '不改对手现金门店、不替我们改价、不替新店选址落子，' +
      '真改价真选址仍走各自那条路，同一笔钱不算两遍。' +
      '一个月后回看当时与眼下对照。想好了再确认，什么都还没变。',
      { needConfirm: true, rivalId: row.id, kind: kind,
        confirmed: confirmKey, confirmKey: confirmKey,
        phase: row.phase, cashYuan: row.cashYuan,
        storesGZ: row.storesGZ, reserveMonths: row.reserveMonths,
        totalYuan: step.totalYuan });
  }
  if (yesKey !== askedKey || yesKey !== confirmKey) {
    var askedYuan = +String(askedKey).split(':')[2];
    _riv427Confirm = confirmKey;
    _riv427SelId = row.id;
    return _riv427Reject('confirm',
      '这一回和刚才问你时对不上了：刚才一共 ' +
      _riv427Money(isFinite(askedYuan) ? askedYuan : 0) + '，眼下一共 ' +
      _riv427Money(step.totalYuan) +
      '，日子或这家对手眼下的样子也可能变了，钱一分没动。照眼下再确认一遍，确认了才办。',
      { needConfirm: true, rivalId: row.id, kind: kind,
        confirmed: confirmKey, confirmKey: confirmKey,
        askedYuan: isFinite(askedYuan) ? askedYuan : null,
        totalYuan: step.totalYuan });
  }
  var gateOpts = {
    confirm: true, founderConfirmed: opts.founderConfirmed === true,
  };
  var gate = _riv427Gate(step.totalYuan, gateOpts, '这一回干预');
  if (gate) { _riv427Msg = gate.msg; return gate; }
  var hadKey = _riv427HasState();
  var st = _riv427Ensure();
  var undoKey = function () {
    if (!hadKey) {
      try { delete GAME.state.cross.rival427; } catch (e) {}
    }
  };
  if (!st) {
    _riv427GateRollback(gateOpts);
    return _riv427Reject('state', '眼下记不下这一笔，过会儿再试，钱一分没动。');
  }
  var fresh = rival427View(row.id);
  var freshRow = fresh.sel;
  var freshStep = fresh.steps ? fresh.steps[kind] : null;
  if (!freshRow || String(freshRow.id) !== String(row.id) ||
      !freshStep || !freshStep.can ||
      JSON.stringify(freshRow) !== JSON.stringify(row) ||
      fresh.cashYuan !== view.cashYuan ||
      freshStep.totalYuan !== step.totalYuan) {
    undoKey();
    _riv427GateRollback(gateOpts);
    return _riv427Reject('help',
      row.name + '眼下的账和刚才对不上，先不办，钱一分没动。',
      { rivalId: row.id, kind: kind });
  }
  row = freshRow;
  step = freshStep;
  st = _riv427Ensure() || st;
  var seq = _riv427NextSeq(st);
  var docNo = _riv427DocPrefix[kind] + '-' + _riv427Ymd(today) + '-' +
    String(seq).padStart(3, '0');
  var basis = row.name + _riv427SnapTxt(row) + '，眼下' + row.phaseName +
    '；亲手办' + step.kindName + '，底钱 ' +
    _riv427Money(step.baseYuan) + '、跑动花费 ' +
    _riv427Money(step.subYuan) +
    '，钱从公司现金出，不改对手账，真改价真选址仍走各自那条路。';
  var why = step.kindName + ' ' + row.name +
    ' 对手现金' + row.cashYuan + '元 广州' + row.storesGZ +
    '店 储备' + row.reserveMonths + '个月（单号 ' + docNo + '）';
  if (!_riv427PayCompany(step.totalYuan, why, row.rawId)) {
    undoKey();
    _riv427GateRollback(gateOpts);
    return _riv427Reject('settle',
      '这一回的钱没能付出去，干预没办成，钱一分没动，稍后再试。',
      { rivalId: row.id, kind: kind });
  }
  st.seq = Math.max(Math.min(st.seq || 0, 999999999), seq);
  st.entries.unshift({
    id: 'rival427-' + seq, docNo: docNo, kind: kind,
    kindName: step.kindName,
    rivalId: row.id, rivalName: row.name,
    phaseBefore: row.phase,
    cashBefore: row.cashYuan, storesBefore: row.storesGZ,
    reserveBefore: row.reserveMonths,
    priceIdxBefore: row.priceIdx, momentumBefore: row.momentum,
    basisYuan: row.storesGZ,
    baseYuan: step.baseYuan, subYuan: step.subYuan,
    totalYuan: step.totalYuan,
    day: today, basis: basis, seqNo: seq, verified: true,
  });
  var cleaned = _riv427Peek();
  if (cleaned) GAME.state.cross.rival427 = cleaned;
  if (!_riv427RecordAlive(docNo)) {
    var refunded = _riv427RefundCompany(step.totalYuan, docNo, row.rawId);
    _riv427GateRollback(gateOpts);
    undoKey();
    _riv427Confirm = '';
    return _riv427Reject('settle',
      refunded
        ? '这一回的账没能记稳，办事费已退回公司现金，先不办，稍后再试。'
        : '这一回的账没能记稳，办事费退回也失败了，先别重复办，核对公司现金流水（单号 ' + docNo + '）再说。',
      { rivalId: row.id, kind: kind });
  }
  _riv427GateCommit(gateOpts);
  _riv427Confirm = '';
  _riv427SelId = row.id;
  try {
    if (typeof feedAdd === 'function') {
      feedAdd('品牌营销中心', '竞品情报',
        '亲手对' + row.name + '办了' + step.kindName + '，花了 ' +
        _riv427Money(step.totalYuan) + '（单号 ' + docNo +
        '）；当时' + _riv427SnapTxt(row) + '，一个月后回看对照。',
        '经营');
    }
  } catch (e) {}
  _riv427Msg = '✓ ' + _riv427Date(today) + '，对' + row.name +
    '办了' + step.kindName + '（单号 ' + docNo + '），花了 ' +
    _riv427Money(step.totalYuan) + '（底钱 ' +
    _riv427Money(step.baseYuan) + '、跑动花费 ' +
    _riv427Money(step.subYuan) + '）；当时' + _riv427SnapTxt(row) + '，' +
    _riv427Date(today + _riv427Params.coolDays) +
    '回看当时与眼下对照。同一家对手隔三十天再办下一回。';
  return {
    ok: true, docNo: docNo, kind: kind, kindName: step.kindName,
    rivalId: row.id, rivalName: row.name,
    phaseBefore: row.phase, cashBefore: row.cashYuan,
    storesBefore: row.storesGZ, reserveBefore: row.reserveMonths,
    baseYuan: step.baseYuan, subYuan: step.subYuan,
    totalYuan: step.totalYuan,
    dateTxt: _riv427Date(today), basis: basis, msg: _riv427Msg,
  };
}
function rival427Act(act, arg, confirmed) {
  var kind = _riv427KindId(act);
  if (kind) {
    var rivalId = arg && typeof arg === 'object' ? arg.rivalId : arg;
    return rival427Help(rivalId, kind,
      confirmed === true || typeof confirmed === 'string'
        ? confirmed : false,
      { founderConfirmed: !!(arg && typeof arg === 'object' &&
          arg.founderConfirmed === true) });
  }
  return { ok: false, reason: 'act', msg: '这件事先不做，对手这串慢慢看。' };
}

/* ---------- 卡片：对手自己怎么做生意（只看不落键） ---------- */
function _riv427BtnStyle(disabled, active) {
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
function _riv427HeadStyle() {
  return 'margin-top:10px;font-weight:700;color:#E8C87E;overflow-wrap:anywhere';
}
function _riv427SubStyle() {
  return 'opacity:.82;font-size:12px;color:#D8E2DC;overflow-wrap:anywhere';
}
function _riv427RowHtml(label, amountTxt, note) {
  return '<div style="box-sizing:border-box;display:flex;flex-wrap:wrap;' +
    'justify-content:space-between;gap:4px 12px;min-width:0;' +
    'padding:4px 0;border-top:1px solid rgba(216,178,106,.28)">' +
    '<span style="flex:1 1 160px;min-width:0;overflow-wrap:anywhere">' +
    _riv427Esc(label) +
    (note ? ' <span style="' + _riv427SubStyle() + '">' +
      _riv427Esc(note) + '</span>' : '') +
    '</span><span style="flex:0 1 auto;min-width:0;text-align:right;' +
    'font-weight:700;overflow-wrap:anywhere;color:#E8C87E">' +
    _riv427Esc(amountTxt) + '</span></div>';
}
function rival427CardHTML() {
  var view = rival427View();
  var html = '<div class="rival427-card" style="' +
    'box-sizing:border-box;min-width:0;overflow-wrap:anywhere;' +
    'background:linear-gradient(165deg,rgba(20,36,44,.92),' +
    'rgba(24,42,50,.88) 58%,rgba(18,32,40,.92));' +
    'backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);' +
    'border:1px solid rgba(216,178,106,.45);' +
    'border-left:4px solid #C99A3C;border-radius:16px;' +
    'padding:12px;color:#F3EAD8">';
  html += '<div style="' + _riv427SubStyle() + '">' +
    '哪家对手动静大，就亲手办商圈价格应对、或新店选址复核。' +
    '</div>';
  if (_riv427Msg) {
    html += '<div role="status" style="margin:6px 0;overflow-wrap:anywhere">' +
      _riv427Esc(_riv427Msg) + '</div>';
  }
  html += '<div style="margin:6px 0;overflow-wrap:anywhere">' +
    _riv427Esc(view.text) + '</div>';
  html += '<div style="' + _riv427HeadStyle() + '">▲ 哪家对手动静大</div>';
  if (!view.rows.length) {
    html += '<div style="' + _riv427SubStyle() + ';padding:2px 0">' +
      '对手账暂缺，排行先空着，不编哪家钱宽裕哪家快撑不住。' + '</div>';
  }
  var rowsShown = (_riv427ShowAll && view.allRows) ? view.allRows : view.rows;
  if (view.allRows && view.allRows.length > view.rows.length) {
    html += '<div style="' + _riv427SubStyle() + ';padding:2px 0">' +
      (_riv427ShowAll
        ? '对手账上一共 ' + view.allRows.length + ' 家对手，全摆出来了。'
        : '先摆最要紧的 ' + view.rows.length + ' 家对手，还有 ' +
          (view.allRows.length - view.rows.length) +
          ' 家没摆出来。') + '</div>';
    html += '<button type="button" data-riv427-act="more" style="' +
      _riv427BtnStyle(false, _riv427ShowAll) + '">' +
      (_riv427ShowAll ? '收起，只看最要紧的 ' + view.rows.length + ' 家对手'
        : '展开全部 ' + view.allRows.length + ' 家对手，挨个都能选') +
      '</button>';
  }
  rowsShown.forEach(function (r) {
    var active = r.id === view.selId;
    html += '<div style="box-sizing:border-box;min-width:0;padding:5px 0;' +
      'border-top:1px solid rgba(216,178,106,.28)">';
    html += _riv427RowHtml(
      (r.canHelp ? '▲ ' : '● ') + r.name,
      r.phaseName + (r.eligible
        ? ' · 储备约 ' + r.reserveMonths + ' 个月' : ''),
      [[[r.kind, r.trait].filter(Boolean).join(' · '),
        r.strategy ? r.strategy : '',
        r.storesGZ != null ? '广州 ' + r.storesGZ + ' 家店' : '',
        r.nearCount ? '贴着我们 ' + r.nearCount + ' 家店' : '',
        r.eligible ? '现金 ' + _riv427Money(r.cashYuan) : '']
        .filter(Boolean).join('，'),
       r.lastDay ? '上回' + r.lastTxt + '办过' +
         (r.nextTxt ? '，' + r.nextTxt + '之后再办' : '') : '',
      ].filter(Boolean).join('；'));
    html += '<button type="button" data-riv427-act="sel|' +
      _riv427Esc(encodeURIComponent(r.id)) +
      '" aria-pressed="' + (active ? 'true' : 'false') + '" style="' +
      _riv427BtnStyle(false, active) + '">' +
      (active ? '● 正在看这家' : '◆ 看这家') + ' · ' +
      _riv427Esc(r.name) + '</button>';
    html += '</div>';
  });
  if (view.sel) {
    html += '<div style="' + _riv427HeadStyle() + '">☰ ' +
      _riv427Esc(view.sel.name) + '这一串</div>';
    view.chain.forEach(function (s) {
      html += _riv427RowHtml(s.label, s.value, '');
      html += '<div style="' + _riv427SubStyle() + ';padding:2px 0">' +
        _riv427Esc(s.text) + '</div>';
    });
  }
  view.missing.forEach(function (m) {
    html += '<div style="' + _riv427SubStyle() + ';padding:2px 0">' +
      _riv427Esc(m) + '</div>';
  });
  if (view.sel && view.steps) {
    var sel = view.sel;
    html += '<div style="' + _riv427HeadStyle() + '">¥ 亲手干预 · ' +
      _riv427Esc(sel.name) + '</div>';
    html += '<div style="margin:4px 0;overflow-wrap:anywhere">' +
      '钱从公司现金出、记在这家对手名下；这一笔只记干预本身与当时对手的样子，' +
      '不改对手现金门店、不替我们改价、不替新店选址落子，一个月后回看当时与眼下对照。' +
      '</div>';
    _riv427Kinds.forEach(function (kind) {
      var step = view.steps[kind];
      var confirming = _riv427Confirm.indexOf(kind + ':' + sel.id + ':') === 0;
      html += '<div style="display:flex;flex-wrap:wrap;min-width:0">';
      if (confirming) {
        html += '<span style="flex:1 1 220px;min-width:0;margin:4px 0;' +
          'overflow-wrap:anywhere">真要对' + _riv427Esc(sel.name) +
          '办' + step.kindName + '吗？一共 ' + _riv427Money(step.totalYuan) +
          '，钱从公司现金出。</span>';
        html += '<button type="button" data-riv427-act="yes|' + kind + '|' +
          _riv427Esc(encodeURIComponent(sel.id)) + '" style="' +
          _riv427BtnStyle(false, true) + '">¥ 就这样办</button>';
        html += '<button type="button" data-riv427-act="no" style="' +
          _riv427BtnStyle(false, false) + '">✦ 再想想</button>';
      } else {
        html += '<button type="button" data-riv427-act="ask|' + kind + '|' +
          _riv427Esc(encodeURIComponent(sel.id)) + '"' +
          (step.can ? '' : ' disabled') + ' style="' +
          _riv427BtnStyle(!step.can, false) + '">¥ ' + step.kindName +
          ' · ' + _riv427Money(step.totalYuan) + '</button>';
      }
      html += '</div>';
      html += '<div style="' + _riv427SubStyle() + ';padding:2px 0">' +
        step.kindName + '，底钱 ' +
        _riv427Money(step.baseYuan) + '、跑动花费 ' +
        _riv427Money(step.subYuan) + '；' +
        _riv427Esc(step.why) + '。</div>';
    });
  }
  html += '<div style="' + _riv427HeadStyle() + '">☰ 一个月回看</div>';
  html += '<div style="margin:4px 0;overflow-wrap:anywhere">' +
    _riv427Esc(view.review.text) + '</div>';
  if (view.history.length > 6) {
    html += '<div style="' + _riv427SubStyle() + ';padding:2px 0">' +
      '流水一共 ' + view.history.length + ' 笔，先摆最近 6 笔，还有 ' +
      (view.history.length - 6) + ' 笔更早的没摆出来。' + '</div>';
  }
  view.history.slice(0, 6).forEach(function (e) {
    html += '<div style="' + _riv427SubStyle() + ';padding:2px 0">' +
      _riv427Esc(e.text) + '</div>';
  });
  html += '</div>';
  return html;
}
function rival427Bind(root, rerender) {
  if (!root || !root.querySelectorAll) return;
  var done = function (m) {
    _riv427Msg = m || '';
    if (typeof rerender === 'function') rerender();
    else if (root) { root.innerHTML = rival427CardHTML(); rival427Bind(root); }
  };
  root.querySelectorAll('[data-riv427-act]').forEach(function (b) {
    if (b._riv427Bound) return;
    b._riv427Bound = true;
    b.addEventListener('click', function () {
      var act = String(b.getAttribute('data-riv427-act') || '');
      var parts = act.split('|');
      var r = null;
      var decode = function (v) {
        try { return decodeURIComponent(v || ''); } catch (e) { return v || ''; }
      };
      if (act === 'more') {
        _riv427ShowAll = !_riv427ShowAll;
        done('');
        return;
      } else if (parts[0] === 'sel') {
        _riv427SelId = decode(parts[1]);
        _riv427Confirm = '';
        done('');
        return;
      } else if (parts[0] === 'ask') {
        r = rival427Help(decode(parts[2]), parts[1]);
        if (!r || !r.needConfirm) _riv427Confirm = '';
      } else if (parts[0] === 'yes') {
        r = rival427Help(decode(parts[2]), parts[1], _riv427Confirm,
          { founderConfirmed: true });
        if (!r || !r.needConfirm) _riv427Confirm = '';
      } else if (act === 'no') {
        _riv427Confirm = '';
        done('先不办，钱还留在公司现金里，这家对手照自家账拿主意。');
        return;
      }
      done(r && r.msg);
    });
  });
}
function rival427Mount(el, rerender) {
  if (!el || typeof document === 'undefined' || !document.createElement) return false;
  var card = document.createElement('div');
  card.className = 'miniCard glass';
  card.style.marginBottom = '12px';
  card.innerHTML = '<h4>对手自己怎么做生意</h4><div id="rival427CardBox"></div>';
  el.appendChild(card);
  var box = card.querySelector ? card.querySelector('#rival427CardBox') : null;
  if (!box) return false;
  var draw = function () {
    box.innerHTML = rival427CardHTML();
    rival427Bind(box, typeof rerender === 'function' ? rerender : draw);
  };
  draw();
  return true;
}
/* ================= 对手自己怎么做生意结束 v4.27 ================= */
