/* ================= 境外上市流程推进清单（sandbox/offshore446.js）v4.46 =================
 * 境外上市第二步：三条路看清之后，把真要走的路一环一环
 * 摆出来——架构筹备、法律合规、财务规范化、中介聘任、
 * F-1/SEC申报、发行定价、上市后监管。去纳斯达克或纽交
 * 所不是点一下申请就成：境外架子要搭、境内外合规要过、
 * 三年账要理到审计肯签字、律师审计承销要聘齐、F-1 递
 * 上去还要答 SEC 的问询，定价发行之后年年披露、年审、
 * 重大事项公告一样不能落。哪一环没走完，后面那环就只能
 * 干等。
 *   ① 只读现账，读不到明说暂缺、不编数：持股读
 *      GAME.state.capital.equityStruct，上市与否读
 *      capital.listed，协议份数读 vieContracts，董事会
 *      席位、监事会没整改的事、欠费读 governance，财务
 *      流水读 money.journal（记了多少笔、覆盖多少天、
 *      进出各多少），门店数读门店名单，第一步请过律师
 *      评估没有读 cross.offshore428 的记录。审计意见、
 *      合并报表、境外主体登记、F-1 递没递、发行价定没
 *      定，账上没记就明说暂缺，不拿请过一回审计冒充审
 *      计通过，更不拿境内上市冒充境外已经走完。只看不
 *      落键、不替持股账治理账落键。
 *   ② 七环逐环派生走到哪、卡在哪、缺什么：架子立没立
 *      看协议与境外主体登记，合规卡不卡看董事会、监事
 *      会未整改与欠费，财务看流水覆盖凑不凑得齐三年，
 *      中介看律师审计承销请过几头，申报与定价看账上有
 *      没有递交与定价的记录，上市后监管看眼下上市没有。
 *      状态跟着现账走，账变了它才变，不掷骰子。
 *   ③ 亲手干预两件选一件：请审计把三年账理一遍，或请
 *      承销商摸底发行窗口，先问一句确认了才真办，钱只
 *      从公司现金一处出（misc 科目、挂所看那一环的编
 *      号）留单号 OF/OU，只记干预与办时样子，不真上市、
 *      不改持股、不递 F-1——理账是把账理顺，摸底是探探
 *      窗口，离敲钟还隔着好几环。两件合算隔三十天再办
 *      下一回；持股账暂缺、流水暂缺、现金不够整笔不动
 *      明说为什么；大额另过既有重大事项核对。两步确认
 *      绑全快照，样子变了拒绝重确认不扣款。
 *   ④ 一个月回看只读现账对照，只看变化不归因。
 * 防双计（新词回补说明）：本卡新词「境外上市审计理账」
 * 「承销商发行窗口摸底」需回补进旧链各卡的强词排除表，
 * 免得旧卡把本卡干预流水误认成自家那一截重复算；本卡流
 * 水挂 offshore446 编号、不挂门店编号，本就不进门店食材
 * 等花费账。单号前缀 OF/OU 与第一步 OA/OV 不冲突。
 * 状态挂 GAME.state.cross.offshore446（格式仍为 1），懒
 * 种子只看不落键，旧档照常打开，开局零变化。读档清洗白
 * 名单验真同 offshore428 模式。文案只写游戏世界的事，
 * 日期年月日，按钮不小于 44px。集成：拼版排在
 * offshore428.js 之后（加块同步改前一区块 end）；总部
 * hq.js 加 offshore446Box 容器调 offshore446Mount；
 * save.js 登记 offshore446 豁免一行（豁免表加
 * offshore446: 1）与恢复一行（offshore446Restore(
 * _saveClone(g.cross.offshore446))，旧档传 undefined）。
 * 函数名查重：offshore446 / _off446 无重名。 */
var _off446Params = {
  coolDays: 30,
  windowDays: 30,
  entryCap: 60,
  audit: { baseYuan: 120000, perStoreYuan: 1500, capYuan: 300000 },
  underwriter: { baseYuan: 90000, perStoreYuan: 1000, capYuan: 220000 },
};
var _off446Kinds = ['audit', 'underwriter'];
var _off446KindNames = { audit: '境外上市审计理账', underwriter: '承销商发行窗口摸底' };
var _off446DocPrefix = { audit: 'OF', underwriter: 'OU' };
var _off446RingKeys = ['structure', 'legal', 'finance', 'intermediaries',
  'filing', 'pricing', 'post'];
var _off446Rings = {
  structure: { label: '架构筹备' },
  legal: { label: '法律合规' },
  finance: { label: '财务规范化' },
  intermediaries: { label: '中介聘任' },
  filing: { label: 'F-1/SEC申报' },
  pricing: { label: '发行定价' },
  post: { label: '上市后监管' },
};
var _off446StatusNames = {
  done: '已过', doing: '正在走', stuck: '卡住',
  todo: '还没轮到', missing: '暂缺看不了',
};
var _off446Holders = [
  { key: 'founder', pct: 'founderPct', label: '创始人' },
  { key: 'family', pct: 'familyPct', label: '家族' },
  { key: 'platform', pct: 'platformPct', label: '员工持股平台' },
  { key: 'investor', pct: 'investorPct', label: '早期投资人' },
  { key: 'optionPool', pct: 'optionPoolPct', label: '期权池' },
  { key: 'employee', pct: 'employeePct', label: '员工行权持股' },
  { key: 'bondholder', pct: 'bondholderPct', label: '可转债转股股东' },
  { key: 'treasury', pct: 'treasuryPct', label: '库存股（公司自己拿着）' },
  { key: 'esop2', pct: 'esop2Pct', label: '员工持股计划二期' },
  { key: 'public', pct: 'publicPct', label: '上市流通股东' },
  { key: 'placement', pct: 'placementPct', label: '定向增发股东' },
];
var _off446Sel = '';
var _off446Msg = '';
var _off446Confirm = '';

function _off446Esc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
  });
}
function _off446Num(v, lo, hi, dft) {
  var n = +v;
  if (!isFinite(n)) return dft;
  return Math.max(lo, Math.min(hi, n));
}
function _off446Day() {
  try {
    var d = +GAME.state.time.day;
    if (isFinite(d) && d >= 1 && d <= 100000) return Math.floor(d);
  } catch (e) {}
  try { return (typeof gDay !== 'undefined' && isFinite(+gDay)) ? Math.floor(+gDay) : 214; }
  catch (e) { return 214; }
}
function _off446Date(day) {
  try { if (typeof fmtDate === 'function') return fmtDate(day); } catch (e) {}
  var dt = new Date(2026, 4, 4 + (Math.floor(day) - 1));
  return dt.getFullYear() + '年' + (dt.getMonth() + 1) + '月' + dt.getDate() + '日';
}
function _off446Ymd(day) {
  var dt = new Date(2026, 4, 4 + (Math.floor(day) - 1));
  try { if (typeof gameDate === 'function') dt = gameDate(day); } catch (e) {}
  return dt.getFullYear() + String(dt.getMonth() + 1).padStart(2, '0') +
    String(dt.getDate()).padStart(2, '0');
}
function _off446Money(yuan) {
  var n = Math.round(+yuan || 0);
  return (n < 0 ? '-¥' : '¥') + Math.abs(n).toLocaleString('zh-CN');
}
function _off446Pct(p) {
  if (p == null || !isFinite(+p)) return '暂缺';
  var n = Math.round(+p * 100) / 100;
  return (Math.round(n) === n ? String(Math.round(n)) : String(n)) + '%';
}
function _off446State() {
  try {
    return (typeof GAME !== 'undefined' && GAME && GAME.state &&
      typeof GAME.state === 'object') ? GAME.state : null;
  } catch (e) { return null; }
}
function _off446IsObj(v) { return !!v && typeof v === 'object' && !Array.isArray(v); }
function _off446ReadNum(v, lo, hi) {
  if (typeof v !== 'number' || !isFinite(v)) return null;
  if (v < lo || v > hi) return null;
  return v;
}
function _off446Cash() {
  var st = _off446State();
  var c = st && st.money ? st.money.cash : null;
  return (typeof c === 'number' && isFinite(c)) ? c : null;
}
function _off446Reject(reason, msg, extra) {
  var r = { ok: false, reason: reason, msg: msg };
  if (extra) Object.keys(extra).forEach(function (k) { r[k] = extra[k]; });
  _off446Msg = msg;
  return r;
}
function _off446KindId(v) {
  if (_off446Kinds.indexOf(v) >= 0) return v;
  var hit = null;
  _off446Kinds.forEach(function (k) {
    if (_off446KindNames[k] === v) hit = k;
  });
  return hit;
}
function _off446RingId(v) {
  if (_off446RingKeys.indexOf(v) >= 0) return v;
  var hit = null;
  _off446RingKeys.forEach(function (k) {
    if (_off446Rings[k].label === v) hit = k;
  });
  return hit;
}
function _off446BadId(id) {
  return id == null || String(id) === '' || String(id) === '__proto__' ||
    String(id) === 'constructor' || String(id) === 'prototype' ||
    !/^[\w-]{1,64}$/.test(String(id));
}
/* 办事花费：底钱加照门店数算的跑动花费，封顶；清洗时照
 * 同一规矩重算对平。门店越多，要理的账和要探的口径越多。 */
function _off446Cost(kind, stores) {
  var kp = _off446Params[kind];
  var basis = Math.max(0, Math.round(+stores || 0));
  var total = Math.min(kp.capYuan, kp.baseYuan + basis * kp.perStoreYuan);
  return { baseYuan: kp.baseYuan, subYuan: total - kp.baseYuan,
    totalYuan: total };
}
function _off446RiskLevel(score) {
  if (score >= 75) return '高';
  if (score >= 55) return '较高';
  if (score >= 35) return '中';
  return '低';
}
function _off446HasState() {
  try {
    return !!(typeof GAME !== 'undefined' && GAME.state && GAME.state.cross &&
      GAME.state.cross.offshore446 &&
      typeof GAME.state.cross.offshore446 === 'object' &&
      !Array.isArray(GAME.state.cross.offshore446));
  } catch (e) { return false; }
}
function _off446Blank(today) {
  return { v: 1, seq: 0, engagedDay: today, lastDay: 0, count: 0,
    entries: [], agg: [] };
}
function _off446NextSeq(st0) {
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
function _off446JournalVerified() {
  var hits = [];
  var st = _off446State();
  var journal = st && st.money ? st.money.journal : null;
  if (!Array.isArray(journal)) return hits;
  journal.forEach(function (e) {
    if (!e || typeof e !== 'object') return;
    var memo = String(e.memo || '');
    var kind = memo.indexOf('境外上市审计理账 ') === 0 ? 'audit'
      : memo.indexOf('承销商发行窗口摸底 ') === 0 ? 'underwriter' : '';
    if (!kind) return;
    var m = /(?:OF|OU)-(\d{8})-(\d{3,9})(?!\d)/.exec(memo);
    if (!m) return;
    var hM = new RegExp('^' + _off446KindNames[kind] +
      ' ([\\s\\S]+) 创始人持股(\\d+(?:\\.\\d+)?)% 门店(\\d+)家 流水覆盖(\\d+)天（单号 ' +
      m[0] + '）$').exec(memo);
    var biz = (e.bizRef && typeof e.bizRef === 'object' &&
      !Array.isArray(e.bizRef)) ? e.bizRef : null;
    if (!biz || biz.type !== 'offshore446' || biz.id == null) return;
    hits.push({
      docNo: m[0], kind: kind,
      ringLabel: hM ? hM[1] : null,
      day: Math.floor(_off446Num(e.day, 0, 100000, 0)),
      amountYuan: Math.round(-_off446Num(e.amountC, -10000000000000, 0, 0) / 100),
      founderPct: hM ? +hM[2] : null,
      stores: hM ? +hM[3] : null,
      journalDays: hM ? +hM[4] : null,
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
    if (!biz || biz.type !== 'offshore446' || biz.id == null) return;
    var amt = _off446Num(e.amountC, 0, 10000000000000, 0);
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

/* 坏档清洗：只认白名单字段。记录须种类与所看那条路对、
 * 创始人持股与门店数与流水覆盖天数样子对、办事花费照门店数
 * 重算对平、单号样子对且单号里的日子与记录日子对得上、
 * 日子不在往后。合格记录先全筛出来再排新旧截断；重复单
 * 号在流水验真排序之后才去重，同单号优先留流水对得上的
 * 那笔。两件合算挨得比三十天还近的后到记录不留；上回日
 * 子与次数由留下的记录现算。只清洗已有状态，不给旧档添
 * 格。 */
function _off446Clean(st) {
  if (!st || typeof st !== 'object' || Array.isArray(st)) return null;
  var today = _off446Day();
  var P = _off446Params;
  var hits = _off446JournalVerified();
  var entries = [];
  (Array.isArray(st.entries) ? st.entries : [])
    .forEach(function (o) {
      if (!o || typeof o !== 'object' || Array.isArray(o)) return;
      var kind = _off446KindId(o.kind);
      var ring = _off446RingId(o.ring);
      if (!kind || !ring) return;
      if (String(o.ringLabel || '') !== _off446Rings[ring].label) return;
      var founderRaw = _off446ReadNum(o.founderPctBefore, 0, 100);
      var storesRaw = _off446ReadNum(o.storesBefore, 1, 100000);
      var journalRaw = _off446ReadNum(o.journalDaysBefore, 0, 100000);
      if (founderRaw == null || storesRaw == null || journalRaw == null) return;
      var founderPct = Math.round(founderRaw * 100) / 100;
      var stores = Math.round(storesRaw);
      var journalDays = Math.round(journalRaw);
      var opt = function (v, hi) {
        if (v == null) return null;
        var n = _off446ReadNum(v, 0, hi);
        return n == null ? undefined : Math.round(n);
      };
      var boardSeats = opt(o.boardSeatsBefore, 1000);
      var openFindings = opt(o.openFindingsBefore, 100000);
      if (boardSeats === undefined || openFindings === undefined) return;
      var day = Math.round(_off446Num(o.day, 0, 100000, 0));
      if (!(day >= 1) || day > today) return;
      if (Math.round(_off446Num(o.basisYuan, 0, 1e12, 0)) !== stores) return;
      var cost = _off446Cost(kind, stores);
      if (Math.round(_off446Num(o.baseYuan, 0, 1e12, 0)) !== cost.baseYuan ||
          Math.round(_off446Num(o.subYuan, 0, 1e12, 0)) !== cost.subYuan ||
          Math.round(_off446Num(o.totalYuan, 0, 1e12, 0)) !== cost.totalYuan) return;
      var docNo = String(o.docNo || '');
      var m = new RegExp('^' + _off446DocPrefix[kind] + '-(\\d{8})-(\\d{3,9})$')
        .exec(docNo);
      if (!m || m[1] !== _off446Ymd(day)) return;
      entries.push({
        id: 'offshore446-' + (+m[2]), docNo: docNo, kind: kind,
        kindName: _off446KindNames[kind],
        ring: ring, ringLabel: _off446Rings[ring].label,
        founderPctBefore: founderPct, storesBefore: stores,
        journalDaysBefore: journalDays, boardSeatsBefore: boardSeats,
        openFindingsBefore: openFindings, basisYuan: stores,
        baseYuan: cost.baseYuan, subYuan: cost.subYuan,
        totalYuan: cost.totalYuan,
        day: day, basis: String(o.basis || '').slice(0, 240),
        seqNo: +m[2], verified: false,
      });
    });
  /* 记录丢失但流水凭证还在时照凭证重建，冷却与单号不失效。 */
  hits.forEach(function (h) {
    if (entries.some(function (e) { return e.docNo === h.docNo; })) return;
    if (h.refunded) return;
    var ring = _off446RingId(h.bizId);
    if (!ring || _off446Rings[ring].label !== h.ringLabel) return;
    if (!(h.day >= 1) || h.day > today) return;
    if (h.founderPct == null || h.founderPct < 0 || h.founderPct > 100) return;
    if (!(h.stores >= 1) || h.stores > 100000) return;
    if (h.journalDays == null || h.journalDays < 0 || h.journalDays > 100000) return;
    var docM = new RegExp('^' + _off446DocPrefix[h.kind] +
      '-(\\d{8})-(\\d{3,9})$').exec(h.docNo);
    if (!docM || docM[1] !== _off446Ymd(h.day)) return;
    var cost = _off446Cost(h.kind, h.stores);
    if (cost.totalYuan !== h.amountYuan) return;
    entries.push({
      id: 'offshore446-' + (+docM[2]), docNo: h.docNo, kind: h.kind,
      kindName: _off446KindNames[h.kind],
      ring: ring, ringLabel: _off446Rings[ring].label,
      founderPctBefore: Math.round(h.founderPct * 100) / 100,
      storesBefore: h.stores, journalDaysBefore: h.journalDays,
      boardSeatsBefore: null, openFindingsBefore: null,
      basisYuan: h.stores,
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
      h.amountYuan === e.totalYuan && h.bizId === e.ring &&
      h.kind === e.kind && h.ringLabel === e.ringLabel &&
      h.founderPct === e.founderPctBefore && h.stores === e.storesBefore &&
      h.journalDays === e.journalDaysBefore;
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
    var st0 = _off446State();
    var mo = st0 && _off446IsObj(st0.money) ? st0.money : null;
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
  var latestVerified = null, latestUnverified = null;
  entries.forEach(function (e) {
    var cur = e.verified ? latestVerified : latestUnverified;
    if (!cur || e.day > cur.day ||
        (e.day === cur.day && e.seqNo > cur.seqNo)) {
      if (e.verified) latestVerified = e; else latestUnverified = e;
    }
  });
  var kept = [], keptSet = new Set(), keptDays = [];
  var clashOf = function (e) {
    return keptDays.some(function (d) {
      return Math.abs(d - e.day) < P.coolDays;
    });
  };
  var keepOne = function (e) {
    kept.push(e); keptSet.add(e); keptDays.push(e.day);
  };
  if (latestVerified) keepOne(latestVerified);
  entries.forEach(function (e) {
    if (!e.verified || kept.length >= P.entryCap || keptSet.has(e)) return;
    if (!clashOf(e)) keepOne(e);
  });
  if (latestUnverified && kept.length < P.entryCap &&
      !clashOf(latestUnverified)) keepOne(latestUnverified);
  entries.forEach(function (e) {
    if (e.verified || kept.length >= P.entryCap || keptSet.has(e)) return;
    if (!clashOf(e)) keepOne(e);
  });
  entries = kept;
  entries.sort(function (a, b) {
    if (b.day !== a.day) return b.day - a.day;
    return b.seqNo - a.seqNo;
  });
  var seq = Math.round(_off446Num(st.seq, 0, 999999999, 0));
  hits.forEach(function (h) {
    var hs = +(String(h.docNo).match(/-(\d{3,9})$/) || [])[1];
    if (hs >= 1) seq = Math.max(seq, hs);
  });
  var lastDay = 0;
  entries.forEach(function (e) {
    seq = Math.max(seq, e.seqNo);
    if (e.day > lastDay) lastDay = e.day;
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
      return Math.abs(k.day - e.day) < P.coolDays;
    });
    if (bad) return;
    clashList.push(e);
    aggPush(e.docNo, e.day, e.totalYuan);
  });
  var st1 = _off446State();
  var mo1 = st1 && _off446IsObj(st1.money) ? st1.money : null;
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
      Math.round(_off446Num(st.engagedDay, 0, 100000, 0))),
    lastDay: lastDay, count: entries.length,
    entries: entries, agg: agg,
  };
}
function _off446Peek() {
  if (!_off446HasState()) return null;
  try { return _off446Clean(GAME.state.cross.offshore446); }
  catch (e) { return null; }
}
function _off446Ensure() {
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return null;
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object' ||
      Array.isArray(GAME.state.cross)) {
    GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  if (!_off446HasState()) GAME.state.cross.offshore446 = _off446Blank(_off446Day());
  var clean = _off446Peek();
  if (clean) GAME.state.cross.offshore446 = clean;
  return clean;
}
function offshore446Restore(saved) {
  if (arguments.length === 0) return _off446Peek();
  _off446Msg = ''; _off446Confirm = ''; _off446Sel = '';
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return null;
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object' ||
      Array.isArray(GAME.state.cross)) {
    GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  if (saved && typeof saved === 'object' && !Array.isArray(saved)) {
    GAME.state.cross.offshore446 =
      _off446Clean(JSON.parse(JSON.stringify(saved)));
  } else {
    delete GAME.state.cross.offshore446;
  }
  return _off446Peek();
}


/* ---------- 读现账（只读，不唤起播种、不改持股与治理账） ---------- */
function _off446Book(st, today) {
  var state = _off446State();
  var book = {
    stores: 0, storesKnown: false, storesDetailed: 0,
    equityKnown: false, founderPct: null, holders: [],
    holderTotalPct: null, regCapitalYuan: null,
    listed: false, listedCode: '', ipoStage: '',
    boardKnown: false, boardSeats: null, boardVacant: 0,
    openFindings: null, arrearsYuan: null,
    contractKnown: false, contractCount: 0,
    entityName: '', filingKnown: false, pricingKnown: false,
    journalKnown: false, journalCount: 0, journalDays: 0,
    journalFirstDay: null, journalLastDay: null,
    journalInYuan: 0, journalOutYuan: 0,
    lawyerRecent: false, reviewRecent: false,
    auditRecent: false, underwriterRecent: false,
    lastDay: st ? st.lastDay : 0, helpCount: st ? st.count : 0,
    missing: [],
  };
  var list = state && _off446IsObj(state.stores) &&
    Array.isArray(state.stores.list) ? state.stores.list : null;
  book.storesDetailed = list ? Math.min(100000, list.length) : 0;
  var totalStores = state && _off446IsObj(state.stores)
    ? _off446ReadNum(state.stores.total, 0, 100000) : null;
  book.stores = Math.max(book.storesDetailed,
    totalStores == null ? 0 : Math.round(totalStores));
  book.storesKnown = book.stores > 0;
  var cap = state && _off446IsObj(state.capital) ? state.capital : null;
  var eq = cap && _off446IsObj(cap.equityStruct) ? cap.equityStruct : null;
  if (eq) {
    var total = 0, any = false;
    _off446Holders.forEach(function (h) {
      var p = _off446ReadNum(eq[h.pct], 0, 100);
      if (p == null) return;
      any = true;
      total += p;
      if (p > 0) {
        book.holders.push({ key: h.key, label: h.label,
          pct: Math.round(p * 100) / 100 });
      }
      if (h.key === 'founder') book.founderPct = Math.round(p * 100) / 100;
    });
    if (any && book.founderPct != null) {
      book.equityKnown = true;
      book.holderTotalPct = Math.round(total * 100) / 100;
    }
    var regC = _off446ReadNum(eq.regCapitalC, 0, 100000000000000);
    if (regC != null && regC > 0) book.regCapitalYuan = Math.round(regC / 100);
  }
  var L = cap && _off446IsObj(cap.listed) ? cap.listed : null;
  if (L && L.listed && L.code && +L.sharesTotal > 0) {
    book.listed = true;
    book.listedCode = String(L.code).slice(0, 20);
  }
  var ipo = cap && _off446IsObj(cap.ipo) ? cap.ipo : null;
  if (ipo && typeof ipo.stage === 'string') {
    book.ipoStage = ipo.stage.slice(0, 40);
    if (/F-1|SEC/.test(book.ipoStage)) book.filingKnown = true;
  }
  var contracts = cap && Array.isArray(cap.vieContracts) ? cap.vieContracts
    : cap && Array.isArray(cap.offshoreContracts) ? cap.offshoreContracts
    : null;
  if (contracts && contracts.length) {
    book.contractKnown = true;
    book.contractCount = Math.min(10000, contracts.length);
  }
  ['offshoreStruct', 'offshore', 'caymanHoldco'].forEach(function (k) {
    var ent = cap && _off446IsObj(cap[k]) ? cap[k] : null;
    if (ent && typeof ent.name === 'string' && ent.name) {
      book.entityName = ent.name.slice(0, 60);
    }
  });
  if (cap && (_off446IsObj(cap.filing) || _off446IsObj(cap.secFiling))) {
    book.filingKnown = true;
  }
  if (cap && _off446IsObj(cap.pricing) &&
      _off446ReadNum(cap.pricing.priceYuan, 0, 1000000) > 0) {
    book.pricingKnown = true;
  }
  var gov = state && _off446IsObj(state.governance) ? state.governance : null;
  var board = gov && _off446IsObj(gov.board) ? gov.board : null;
  if (board && Array.isArray(board.seats) && board.seats.length) {
    book.boardSeats = 0;
    var validSeats = 0;
    board.seats.slice(0, 1000).forEach(function (s) {
      if (!_off446IsObj(s)) return;
      /* 席位须记着姓名/编号/类别才算一席，全是垃圾不算董事会立了 */
      var named = [s.name, s.id, s.type].some(function (v) {
        return typeof v === 'string' && v.trim();
      });
      if (!named) return;
      validSeats++;
      if (s.vacant) { book.boardVacant++; return; }
      book.boardSeats++;
    });
    book.boardKnown = validSeats > 0;
  }
  var sup = gov && _off446IsObj(gov.supervisory) ? gov.supervisory : null;
  if (sup && Array.isArray(sup.findings)) {
    book.openFindings = sup.findings.filter(function (f) {
      return f && f.status === 'open';
    }).length;
  }
  /* 监事会账不在就留 null 明说暂缺，不写 0 冒充都整改完了 */
  if (gov) {
    var arr = _off446ReadNum(gov.arrears, 0, 100000000000);
    book.arrearsYuan = arr == null ? null : Math.round(arr);
  }
  var journal = state && _off446IsObj(state.money) &&
    Array.isArray(state.money.journal) ? state.money.journal : null;
  if (journal) {
    journal.forEach(function (e) {
      if (!e || typeof e !== 'object') return;
      var day = Math.floor(+e.day);
      var amt = +e.amountC;
      if (!isFinite(day) || day < 1 || day > today) return;
      if (!isFinite(amt) || amt === 0) return;
      book.journalCount++;
      if (book.journalFirstDay == null || day < book.journalFirstDay) {
        book.journalFirstDay = day;
      }
      if (book.journalLastDay == null || day > book.journalLastDay) {
        book.journalLastDay = day;
      }
      if (amt > 0) book.journalInYuan += amt / 100;
      else book.journalOutYuan += -amt / 100;
    });
    book.journalInYuan = Math.round(book.journalInYuan);
    book.journalOutYuan = Math.round(book.journalOutYuan);
    book.journalKnown = book.journalCount > 0;
    book.journalDays = book.journalKnown
      ? book.journalLastDay - book.journalFirstDay + 1 : 0;
  }
  /* 第一步的记录只读引用：请过律师评估、审过协议没有。 */
  var prior = state && _off446IsObj(state.cross) &&
    _off446IsObj(state.cross.offshore428) &&
    Array.isArray(state.cross.offshore428.entries)
    ? state.cross.offshore428.entries : [];
  prior.forEach(function (e) {
    if (!e || typeof e !== 'object') return;
    var day = Math.floor(+e.day);
    if (!isFinite(day) || day < 1 || day > today || today - day > 180) return;
    if (e.kind === 'lawyer') book.lawyerRecent = true;
    if (e.kind === 'review') book.reviewRecent = true;
  });
  (st && Array.isArray(st.entries) ? st.entries : []).forEach(function (e) {
    if (today - e.day > 180 || e.day > today) return;
    if (e.kind === 'audit') book.auditRecent = true;
    if (e.kind === 'underwriter') book.underwriterRecent = true;
  });
  if (!book.equityKnown) book.missing.push('持股账');
  if (!book.storesKnown) book.missing.push('门店名单');
  if (!book.journalKnown) book.missing.push('财务流水');
  if (!book.boardKnown) book.missing.push('董事会');
  if (book.openFindings == null) book.missing.push('监事会账');
  if (book.arrearsYuan == null) book.missing.push('欠费账');
  return book;
}
function _off446Ring(key, status, text, missing) {
  return {
    key: key, label: _off446Rings[key].label,
    status: status, statusLabel: _off446StatusNames[status],
    value: _off446StatusNames[status],
    text: text, missing: missing || [],
  };
}
function _off446RingsOf(book) {
  var rings = [];
  /* 一、架构筹备 */
  if (!book.equityKnown) {
    rings.push(_off446Ring('structure', 'missing',
      '持股账暂缺，谁拿着多少股权都看不清，境外架子往谁名下搭先说不准。',
      ['持股账暂缺', '境外主体登记暂缺']));
  } else if (book.entityName && book.contractKnown) {
    rings.push(_off446Ring('structure', 'doing',
      '境外主体「' + book.entityName + '」记在账上，协议也落了纸（' +
      book.contractCount + ' 份）；股权转没转完、质押登记办没办，' +
      '账上还没记清，架子还不能算搭完。',
      ['股权转让与质押登记的记录暂缺']));
  } else if (book.contractKnown) {
    rings.push(_off446Ring('structure', 'doing',
      '账上记着 ' + book.contractCount + ' 份协议，话语权和收益靠它们' +
      '拴着；境外主体登记暂缺，架子搭了一半，拴得紧不紧要看履行。',
      ['境外主体登记暂缺']));
  } else if (book.lawyerRecent || book.reviewRecent) {
    rings.push(_off446Ring('structure', 'doing',
      '第一步请境外律师把三条路评估过' +
      (book.reviewRecent ? '、协议也逐条审过' : '') +
      '，路看清了，架子还没立：境外公司没登记，境内股权也没转，' +
      '创始人持股 ' + _off446Pct(book.founderPct) + '、全国 ' +
      book.stores + ' 家店还都在境内公司名下。',
      ['境外主体登记暂缺', '股权转让或协议文本暂缺']));
  } else {
    rings.push(_off446Ring('structure', 'stuck',
      '架子还没立，也还没请境外律师评估过：创始人持股 ' +
      _off446Pct(book.founderPct) + '、全国 ' + book.stores +
      ' 家店都在境内公司名下，红筹、协议、开曼走哪条还没定。',
      ['境外主体登记暂缺', '股权转让或协议文本暂缺']));
  }
  /* 二、法律合规 */
  var legalMissing = ['外资准入与境外投资的核对记录暂缺',
    '外汇、税务与数据安全的核对记录暂缺', '境外上市备案记录暂缺'];
  if (!book.boardKnown) {
    rings.push(_off446Ring('legal', 'stuck',
      '董事会席位暂缺，大事没有董事会过一遍；外资能不能进这一行、' +
      '钱怎么合规进出、备案要交什么，都还没人正式核对过。',
      ['董事会暂缺'].concat(legalMissing)));
  } else if (!(book.boardSeats > 0)) {
    rings.push(_off446Ring('legal', 'stuck',
      '董事会席位都空着，没人坐，大事没人过一遍；外资能不能进' +
      '这一行、钱怎么合规进出、备案要交什么，都还没人正式核对过。',
      ['董事会席位空着'].concat(legalMissing)));
  } else if (book.openFindings > 0 || book.arrearsYuan > 0) {
    rings.push(_off446Ring('legal', 'stuck',
      '董事会 ' + book.boardSeats + ' 席有人坐，可' +
      (book.openFindings > 0
        ? '监事会还有 ' + book.openFindings + ' 件查出的事没整改完' : '') +
      (book.openFindings > 0 && book.arrearsYuan > 0 ? '，还' : '') +
      (book.arrearsYuan > 0
        ? '欠着 ' + _off446Money(book.arrearsYuan) + ' 没付' : '') +
      '。自家治理没理顺，境外合规那一摞核对递上去也站不稳。',
      legalMissing));
  } else if (book.openFindings == null || book.arrearsYuan == null) {
    rings.push(_off446Ring('legal', 'stuck',
      '董事会 ' + book.boardSeats + ' 席有人坐，可' +
      (book.openFindings == null
        ? '监事会账暂缺，有没有没整改完的事先看不清' : '') +
      (book.openFindings == null && book.arrearsYuan == null ? '，' : '') +
      (book.arrearsYuan == null
        ? '欠费账暂缺，欠费多少先看不清' : '') +
      '。自家治理这截账没对上，境外合规那一摞核对递上去也站不稳。',
      (book.openFindings == null ? ['监事会账暂缺'] : [])
        .concat(book.arrearsYuan == null ? ['欠费账暂缺'] : [])
        .concat(legalMissing)));
  } else {
    rings.push(_off446Ring('legal', 'doing',
      '董事会 ' + book.boardSeats + ' 席有人坐，监事会查出的事都整改' +
      '完了，也没欠费，治理底子在；可外资准入、外汇、税务、数据' +
      '安全和境外上市备案，账上都还没有核对记录，这一环只走了一半。',
      legalMissing));
  }
  /* 三、财务规范化 */
  var finMissing = ['审计意见暂缺', '合并报表暂缺', '关联交易清单暂缺'];
  if (!book.journalKnown) {
    rings.push(_off446Ring('finance', 'missing',
      '财务流水暂缺，账上没有可查的进出记录；审计要看的三年账，' +
      '眼下一天都摆不出来。',
      ['财务流水暂缺'].concat(finMissing)));
  } else if (book.auditRecent) {
    rings.push(_off446Ring('finance', 'doing',
      '近半年请审计把账理过一遍。流水记了 ' + book.journalCount +
      ' 笔、覆盖 ' + book.journalDays + ' 天（' +
      _off446Date(book.journalFirstDay) + '到' +
      _off446Date(book.journalLastDay) + '），进 ' +
      _off446Money(book.journalInYuan) + '、出 ' +
      _off446Money(book.journalOutYuan) +
      '，流水进出不等于利润。理过一遍不等于审计肯签字：' +
      (book.journalDays < 1095
        ? '覆盖还凑不齐三年，历史账簿要另补，' : '') +
      '审计意见、合并报表、关联交易清单都还没记。',
      finMissing));
  } else if (book.journalDays < 1095) {
    rings.push(_off446Ring('finance', 'stuck',
      '流水记了 ' + book.journalCount + ' 笔、覆盖 ' + book.journalDays +
      ' 天（' + _off446Date(book.journalFirstDay) + '到' +
      _off446Date(book.journalLastDay) + '），进 ' +
      _off446Money(book.journalInYuan) + '、出 ' +
      _off446Money(book.journalOutYuan) +
      '，流水进出不等于利润。申报要看三年账，眼下覆盖凑不齐，' +
      '历史账簿、关联交易、内控整改都还没理到审计肯签字的地步。',
      finMissing));
  } else {
    rings.push(_off446Ring('finance', 'doing',
      '流水覆盖 ' + book.journalDays + ' 天，三年账的底子在；可审计' +
      '意见、合并报表、关联交易清单账上还没记，理没理到能申报' +
      '还说不准。',
      finMissing));
  }
  /* 四、中介聘任 */
  var hired = [];
  if (book.lawyerRecent) hired.push('境外律师评估过');
  if (book.auditRecent) hired.push('审计理过账');
  if (book.underwriterRecent) hired.push('承销商摸过窗口');
  if (hired.length >= 3) {
    rings.push(_off446Ring('intermediaries', 'doing',
      '律师、审计、承销三头近半年都请过（' + hired.join('、') +
      '）；可正式聘任、估值那头请没请，账上没记，中介还没算聘齐。',
      ['正式聘任记录暂缺', '估值记录暂缺']));
  } else if (hired.length) {
    rings.push(_off446Ring('intermediaries', 'doing',
      '中介请过一头：' + hired.join('、') +
      '。律师、审计、承销、估值要一头一头聘齐，缺哪头，申报' +
      '材料就缺哪一截。',
      ['中介还没聘齐', '正式聘任记录暂缺']));
  } else {
    rings.push(_off446Ring('intermediaries', 'todo',
      '律师、审计、承销都还没请过。前面几环没走完，中介请早了' +
      '也是干等着收费；真要推进，先请审计理账最实在。',
      ['中介聘任记录暂缺']));
  }
  /* 五、F-1/SEC申报 */
  if (book.filingKnown) {
    rings.push(_off446Ring('filing', 'doing',
      '账上记着申报在走' +
      (book.ipoStage ? '（「' + book.ipoStage + '」）' : '') +
      '；SEC 问询答没答完、备案过没过，账上还没记清。',
      ['SEC 问询答复记录暂缺', '备案记录暂缺']));
  } else {
    rings.push(_off446Ring('filing', 'todo',
      'F-1 还没递。架子、合规、三年账、中介没齐之前，申报材料' +
      '拼不出来；递上去之后还要一轮一轮答 SEC 的问询，' +
      '审计底稿还可能被 PCAOB 抽查。' +
      (book.listed
        ? '境内已经上市（' + book.listedCode + '），那是境内的申报，' +
          '境外这一份另算。' : ''),
      ['F-1 递交记录暂缺']));
  }
  /* 六、发行定价 */
  if (book.pricingKnown) {
    rings.push(_off446Ring('pricing', 'doing',
      '账上记着发行价定过；发多少股、承销费多少、估值怎么算的，' +
      '账上还没记清，定价还不能算落定。',
      ['发行规模与承销费记录暂缺']));
  } else if (book.underwriterRecent) {
    rings.push(_off446Ring('pricing', 'doing',
      '近半年请承销商摸过发行窗口，探过境外投资人认不认这个价；' +
      '摸底只是探路，发行规模、价格、股份结构都还没定，' +
      '窗口说变就变。',
      ['发行规模与价格暂缺']));
  } else {
    rings.push(_off446Ring('pricing', 'todo',
      '发行规模、价格、股份结构都还没定。定价要看申报过没过、' +
      '那阵子市场认不认餐饮股；现在谈价钱还太早。',
      ['发行规模与价格暂缺']));
  }
  /* 七、上市后监管 */
  if (book.listed) {
    rings.push(_off446Ring('post', 'doing',
      '公司已经在境内上市（' + book.listedCode +
      '），持续披露的规矩在走；境外上市后还要年报、年审、重大' +
      '事项公告，审计底稿交不交得出来还连着 HFCAA 的退市风险，' +
      '两头都要交代。',
      ['境外持续披露记录暂缺']));
  } else {
    rings.push(_off446Ring('post', 'todo',
      '还没上市，谈不上上市后监管。真敲了钟，年年年报年审、' +
      '重大事项公告、关联交易审查一样不能落，账要一直摊给' +
      '外人看，这是长期的事。',
      []));
  }
  return rings;
}
function _off446Step(book, kind, today, cash) {
  var cost = book.stores > 0
    ? _off446Cost(kind, book.stores)
    : { baseYuan: _off446Params[kind].baseYuan, subYuan: 0, totalYuan: 0 };
  var why = '';
  if (!book.equityKnown) {
    why = '持股账暂缺，先把谁拿着多少股权理清了再办，免得闭着眼睛花钱';
  } else if (!book.storesKnown) {
    why = '门店名单暂缺，要理多少家店的账先算不了';
  } else if (!book.journalKnown) {
    /* 流水暂缺两件都挡住：承销摸底也要看流水，不摆覆盖 0 天 */
    why = kind === 'audit'
      ? '财务流水暂缺，没有账可理，先把流水记起来再请审计'
      : '财务流水暂缺，承销商摸底也要先看流水，先把流水记起来再请承销商';
  } else if (!(cost.totalYuan > 0)) {
    why = '这一回的办事花费还没算清，先把账记细了再办';
  } else if (book.lastDay && book.lastDay + _off446Params.coolDays > today) {
    why = '上回' + _off446Date(book.lastDay) + '刚办过，' +
      _off446Date(book.lastDay + _off446Params.coolDays) + '之后再办下一回';
  } else if (cash == null) why = '公司现金的账还没对上，先不办';
  else if (cash < cost.totalYuan) {
    why = '这一回要花 ' + _off446Money(cost.totalYuan) +
      '，公司现金只有 ' + _off446Money(cash) + '，还差 ' +
      _off446Money(cost.totalYuan - cash);
  }
  return {
    kind: kind, kindName: _off446KindNames[kind],
    baseYuan: cost.baseYuan, subYuan: cost.subYuan,
    totalYuan: cost.totalYuan, basisYuan: book.stores || null,
    can: !why, why: why || '现在就可以办',
  };
}
function _off446EntryView(e, book, rings, today) {
  var dueDay = e.day + _off446Params.windowDays;
  var ringNow = null;
  rings.forEach(function (r) { if (r.key === e.ring) ringNow = r; });
  var cmp = function (label, before, now) {
    return label + '办时' + (before == null ? '暂缺' : before) +
      '、眼下' + (now == null ? '暂缺' : now);
  };
  var parts = [
    cmp('看的是哪一环', e.ringLabel,
      ringNow ? e.ringLabel + '（' + ringNow.statusLabel + '）' : null),
    cmp('创始人持股', _off446Pct(e.founderPctBefore),
      book.founderPct != null ? _off446Pct(book.founderPct) : null),
    cmp('门店', e.storesBefore + ' 家',
      book.storesKnown ? book.stores + ' 家' : null),
    cmp('流水覆盖', e.journalDaysBefore + ' 天',
      book.journalKnown ? book.journalDays + ' 天' : null),
  ];
  var text = _off446Date(e.day) + '办了' + e.kindName +
    '（单号 ' + e.docNo + '），花了' + _off446Money(e.totalYuan) +
    '；' + parts.join('；') +
    (today >= dueDay
      ? '。已经满一个月，变化只对照，不都算到这一笔头上。'
      : '。还没满一个月，' + _off446Date(dueDay) + '再回看，变化只对照。');
  return {
    docNo: e.docNo, kind: e.kind, kindName: e.kindName,
    ring: e.ring, ringLabel: e.ringLabel,
    founderPctBefore: e.founderPctBefore, founderPctNow: book.founderPct,
    storesBefore: e.storesBefore,
    storesNow: book.storesKnown ? book.stores : null,
    journalDaysBefore: e.journalDaysBefore,
    journalDaysNow: book.journalKnown ? book.journalDays : null,
    totalYuan: e.totalYuan, day: e.day, dateTxt: _off446Date(e.day),
    dueTxt: _off446Date(dueDay), due: today >= dueDay, text: text,
  };
}
function _off446Review(st, book, rings, today) {
  var P = _off446Params;
  var history = st ? st.entries.map(function (e) {
    return _off446EntryView(e, book, rings, today);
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
      _off446Money(recent.totalYuan) + '；再往前一个月办过' +
      earlier.count + '回，共花' + _off446Money(earlier.totalYuan) +
      '。每回办时创始人持股多少、多少家店、流水覆盖多少天，' +
      '眼下各是多少，都在下面对照。'
    : '近一个月还没请审计理账、也没请承销商摸底' +
      (earlier.count
        ? '；再往前一个月办过' + earlier.count + '回，共花' +
          _off446Money(earlier.totalYuan) + '。'
        : '；想往境外走，就先亲手办一回，一个月后回看。');
  return { recent: recent, earlier: earlier, text: text, history: history };
}
function offshore446View(selRing) {
  var today = _off446Day();
  var cash = _off446Cash();
  var st = _off446Peek();
  var book = _off446Book(st, today);
  var rings = _off446RingsOf(book);
  var want = selRing != null && selRing !== '' ? _off446RingId(selRing)
    : _off446RingId(_off446Sel);
  var current = null;
  rings.forEach(function (r) {
    if (!current && r.status !== 'done') current = r;
  });
  if (!current) current = rings[rings.length - 1];
  var sel = null;
  rings.forEach(function (r) { if (r.key === want) sel = r; });
  if (!sel) sel = current;
  var blocked = rings.filter(function (r) {
    return r.status === 'stuck' || r.status === 'missing';
  });
  var group = {
    cashYuan: cash, stores: book.stores, storesKnown: book.storesKnown,
    storesDetailed: book.storesDetailed,
    founderPct: book.founderPct, holders: book.holders,
    holderTotalPct: book.holderTotalPct,
    regCapitalYuan: book.regCapitalYuan,
    listed: book.listed, listedCode: book.listedCode,
    ipoStage: book.ipoStage,
    boardKnown: book.boardKnown, boardSeats: book.boardSeats,
    openFindings: book.openFindings, arrearsYuan: book.arrearsYuan,
    contractKnown: book.contractKnown, contractCount: book.contractCount,
    journalKnown: book.journalKnown, journalCount: book.journalCount,
    journalDays: book.journalDays,
    journalInYuan: book.journalInYuan, journalOutYuan: book.journalOutYuan,
    lastDay: book.lastDay, helpCount: book.helpCount,
  };
  var missing = [];
  if (!book.equityKnown) {
    missing.push('持股账暂缺，谁拿着多少股权先看不了，不编比例；架子往谁名下搭先说不准。');
  }
  if (!book.storesKnown) {
    missing.push('门店名单暂缺，要理多少家店的账先算不了。');
  }
  if (!book.journalKnown) {
    missing.push('财务流水暂缺，三年账一天都摆不出来，审计先请不了。');
  }
  if (!book.boardKnown) {
    missing.push('董事会暂缺，大事还没有董事会过一遍，合规那环先卡着。');
  } else if (!(book.boardSeats > 0)) {
    missing.push('董事会席位都空着，没人坐，合规那环先卡着。');
  }
  if (book.openFindings == null) {
    missing.push('监事会账暂缺，有没有没整改完的事先看不清。');
  }
  if (book.arrearsYuan == null) {
    missing.push('欠费账暂缺，欠费多少先看不清。');
  }
  if (cash == null) {
    missing.push('公司现金的账还没对上，干预要花多少、够不够付先看不了。');
  }
  var review = _off446Review(st, book, rings, today);
  var text = '眼下 ' + book.stores + ' 家店' +
    (book.equityKnown
      ? '，创始人持股 ' + _off446Pct(book.founderPct) : '，持股账暂缺') +
    (book.listed ? '，已经在境内上市' : '，还没上市') +
    '。境外上市七环，眼下走到' + current.label + '这一环（' +
    current.statusLabel + '）' +
    (blocked.length
      ? '，卡在' + blocked.map(function (r) { return r.label; }).join('、')
      : '，眼下没有卡住的环') +
    '。' + current.text +
    (cash == null ? '' : '公司现金眼下 ' + _off446Money(cash) + '。');
  return {
    known: book.equityKnown && book.storesKnown && book.journalKnown,
    day: today, dateTxt: _off446Date(today),
    cashYuan: cash, group: group, book: book,
    rings: rings, currentKey: current.key, current: current,
    blockedKeys: blocked.map(function (r) { return r.key; }),
    selKey: sel.key, sel: sel,
    steps: {
      audit: _off446Step(book, 'audit', today, cash),
      underwriter: _off446Step(book, 'underwriter', today, cash),
    },
    history: review.history, review: review,
    missing: missing, text: text,
  };
}

function _off446Gate(fee, opts, what) {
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
      _off446Money(fee) + '，没确认之前一分钱不动。',
  };
}
function _off446GateRollback(opts) {
  try {
    if (typeof governanceMajorGateRollback === 'function') {
      governanceMajorGateRollback(opts);
    }
  } catch (e) {}
}
function _off446GateCommit(opts) {
  try {
    if (typeof governanceMajorGateCommit === 'function') {
      governanceMajorGateCommit(opts);
    }
  } catch (e) {}
}
function _off446PayCompany(total, why, ring) {
  try {
    return !!(typeof GAME !== 'undefined' && GAME.mut && GAME.mut.money &&
      typeof GAME.mut.money.spend === 'function' &&
      GAME.mut.money.spend(total, why,
        { acct: 'misc', bizRef: { type: 'offshore446', id: ring },
          memo: why }));
  } catch (e) { return false; }
}
function _off446RefundCompany(total, docNo, ring) {
  try {
    var why = '办事费退回（单号 ' + docNo + '）';
    return !!(typeof GAME !== 'undefined' && GAME.mut && GAME.mut.money &&
      typeof GAME.mut.money.earn === 'function' &&
      GAME.mut.money.earn(total, why,
        { acct: 'misc', bizRef: { type: 'offshore446', id: ring },
          memo: why }));
  } catch (e) { return false; }
}
function _off446RecordAlive(docNo) {
  var st = _off446Peek();
  return !!(st && Array.isArray(st.entries) &&
    st.entries.some(function (e) { return e.docNo === docNo; }));
}
function _off446SnapOf(view) {
  return {
    ring: view.sel.key, currentKey: view.currentKey,
    founderPct: view.group.founderPct,
    stores: view.group.stores,
    journalDays: view.group.journalDays,
    journalCount: view.group.journalCount,
    boardSeats: view.group.boardSeats,
    openFindings: view.group.openFindings,
    listed: view.group.listed,
    cashYuan: view.cashYuan,
  };
}

/* ---------- 亲手干预：境外上市审计理账 / 承销商发行窗口摸底（两步确认） ---------- */
function offshore446Help(ringKey, kindName, confirmed, opts) {
  opts = (opts && typeof opts === 'object' && !Array.isArray(opts)) ? opts : {};
  var kind = _off446KindId(kindName);
  if (!kind) {
    return _off446Reject('kind',
      '没认出办哪一件，先选请审计理账还是请承销商摸底再办，钱一分没动。');
  }
  var ring = _off446RingId(ringKey);
  if (!ring) {
    return _off446Reject('ring',
      '没认出看的是哪一环，先在七环里选一环再办，钱一分没动。');
  }
  var today = _off446Day();
  var view = offshore446View(ring);
  var step = view.steps[kind];
  if (!step.can) {
    return _off446Reject('help',
      '这一回先办不了：' + step.why + '，钱一分没动。',
      { ring: ring, kind: kind, totalYuan: step.totalYuan });
  }
  var snap = _off446SnapOf(view);
  var confirmKey = kind + ':' + ring + ':' + step.totalYuan +
    ':' + today + ':' + JSON.stringify(snap);
  var askedKey = _off446Confirm;
  var yesKey = typeof confirmed === 'string' ? confirmed
    : confirmed === true ? askedKey : '';
  if (!yesKey || !askedKey) {
    _off446Confirm = confirmKey;
    _off446Sel = ring;
    return _off446Reject('confirm',
      '真要办' + step.kindName + '吗？眼下看的是' + view.sel.label +
      '这一环（' + view.sel.statusLabel + '），走到' +
      view.current.label + '，创始人持股 ' +
      _off446Pct(view.group.founderPct) + '、' + view.group.stores +
      ' 家店，流水覆盖 ' + view.group.journalDays + ' 天。' +
      (kind === 'audit'
        ? '请审计把三年账理一遍，看历史账簿、关联交易、内控差在哪，办事底钱 '
        : '请承销商摸底发行窗口，探探境外投资人认不认、那阵子发不发得出去，办事底钱 ') +
      _off446Money(step.baseYuan) + '、跑动花费 ' +
      _off446Money(step.subYuan) + '，一共 ' +
      _off446Money(step.totalYuan) +
      '，钱从公司现金出。这一笔只是往前推一环：不真上市、不改' +
      '持股、不递 F-1，理过账不等于审计签字，摸过窗口不等于' +
      '定得了价，同一笔钱不算两遍。一个月后回看当时与眼下对照。' +
      '想好了再确认，什么都还没变。',
      { needConfirm: true, ring: ring, kind: kind,
        confirmed: confirmKey, confirmKey: confirmKey,
        founderPct: view.group.founderPct, stores: view.group.stores,
        journalDays: view.group.journalDays, totalYuan: step.totalYuan });
  }
  if (yesKey !== askedKey || yesKey !== confirmKey) {
    var askedYuan = +String(askedKey).split(':')[2];
    _off446Confirm = confirmKey;
    _off446Sel = ring;
    return _off446Reject('confirm',
      '这一回和刚才问你时对不上了：刚才一共 ' +
      _off446Money(isFinite(askedYuan) ? askedYuan : 0) + '，眼下一共 ' +
      _off446Money(step.totalYuan) +
      '，日子或持股门店流水眼下的样子也可能变了，钱一分没动。照眼下再确认一遍，确认了才办。',
      { needConfirm: true, ring: ring, kind: kind,
        confirmed: confirmKey, confirmKey: confirmKey,
        askedYuan: isFinite(askedYuan) ? askedYuan : null,
        totalYuan: step.totalYuan });
  }
  var gateOpts = {
    confirm: true, founderConfirmed: opts.founderConfirmed === true,
  };
  var gate = _off446Gate(step.totalYuan, gateOpts, '这一回干预');
  if (gate) { _off446Msg = gate.msg; return gate; }
  var hadKey = _off446HasState();
  var st = _off446Ensure();
  var undoKey = function () {
    if (!hadKey) {
      try { delete GAME.state.cross.offshore446; } catch (e) {}
    }
  };
  if (!st) {
    _off446GateRollback(gateOpts);
    return _off446Reject('state', '眼下记不下这一笔，过会儿再试，钱一分没动。');
  }
  var fresh = offshore446View(ring);
  var freshStep = fresh.steps[kind];
  if (!freshStep.can ||
      JSON.stringify(_off446SnapOf(fresh)) !== JSON.stringify(snap) ||
      freshStep.totalYuan !== step.totalYuan) {
    undoKey();
    _off446GateRollback(gateOpts);
    return _off446Reject('help',
      '眼下的账和刚才对不上，先不办，钱一分没动。',
      { ring: ring, kind: kind });
  }
  view = fresh;
  step = freshStep;
  st = _off446Ensure() || st;
  var seq = _off446NextSeq(st);
  var docNo = _off446DocPrefix[kind] + '-' + _off446Ymd(today) + '-' +
    String(seq).padStart(3, '0');
  var basis = '看的是' + view.sel.label + '这一环（' +
    view.sel.statusLabel + '），走到' + view.current.label +
    '，创始人持股 ' + _off446Pct(view.group.founderPct) + '、' +
    view.group.stores + ' 家店，流水覆盖 ' +
    view.group.journalDays + ' 天；亲手办' + step.kindName +
    '，底钱 ' + _off446Money(step.baseYuan) + '、跑动花费 ' +
    _off446Money(step.subYuan) +
    '，钱从公司现金出，不真上市、不改持股、不递 F-1。';
  var why = step.kindName + ' ' + view.sel.label +
    ' 创始人持股' + String(view.group.founderPct) +
    '% 门店' + view.group.stores + '家 流水覆盖' +
    view.group.journalDays + '天（单号 ' + docNo + '）';
  if (!_off446PayCompany(step.totalYuan, why, ring)) {
    undoKey();
    _off446GateRollback(gateOpts);
    return _off446Reject('settle',
      '这一回的钱没能付出去，干预没办成，钱一分没动，稍后再试。',
      { ring: ring, kind: kind });
  }
  st.seq = Math.max(Math.min(st.seq || 0, 999999999), seq);
  st.entries.unshift({
    id: 'offshore446-' + seq, docNo: docNo, kind: kind,
    kindName: step.kindName,
    ring: ring, ringLabel: view.sel.label,
    founderPctBefore: view.group.founderPct,
    storesBefore: view.group.stores,
    journalDaysBefore: view.group.journalDays,
    boardSeatsBefore: view.group.boardSeats,
    openFindingsBefore: view.group.openFindings,
    basisYuan: view.group.stores,
    baseYuan: step.baseYuan, subYuan: step.subYuan,
    totalYuan: step.totalYuan,
    day: today, basis: basis, seqNo: seq, verified: true,
  });
  var cleaned = _off446Peek();
  if (cleaned) GAME.state.cross.offshore446 = cleaned;
  if (!_off446RecordAlive(docNo)) {
    var refunded = _off446RefundCompany(step.totalYuan, docNo, ring);
    _off446GateRollback(gateOpts);
    undoKey();
    _off446Confirm = '';
    return _off446Reject('settle',
      refunded
        ? '这一回的账没能记稳，办事费已退回公司现金，先不办，稍后再试。'
        : '这一回的账没能记稳，办事费退回也失败了，先别重复办，核对公司现金流水（单号 ' + docNo + '）再说。',
      { ring: ring, kind: kind });
  }
  _off446GateCommit(gateOpts);
  _off446Confirm = '';
  _off446Sel = ring;
  try {
    if (typeof feedAdd === 'function') {
      feedAdd('投资发展中心', '境外上市筹备',
        '亲手办了' + step.kindName + '，花了 ' +
        _off446Money(step.totalYuan) + '（单号 ' + docNo +
        '）；当时看的是' + view.sel.label + '这一环，创始人持股 ' +
        _off446Pct(view.group.founderPct) + '，一个月后回看对照。',
        '经营');
    }
  } catch (e) {}
  _off446Msg = '✓ ' + _off446Date(today) + '，办了' + step.kindName +
    '（单号 ' + docNo + '），花了 ' + _off446Money(step.totalYuan) +
    '（底钱 ' + _off446Money(step.baseYuan) + '、跑动花费 ' +
    _off446Money(step.subYuan) + '）；当时看的是' + view.sel.label +
    '这一环，创始人持股 ' + _off446Pct(view.group.founderPct) + '、' +
    view.group.stores + ' 家店，流水覆盖 ' +
    view.group.journalDays + ' 天。' +
    _off446Date(today + _off446Params.coolDays) +
    '回看当时与眼下对照。两件合算隔三十天再办下一回。';
  return {
    ok: true, docNo: docNo, kind: kind, kindName: step.kindName,
    ring: ring, ringLabel: view.sel.label,
    founderPctBefore: view.group.founderPct,
    storesBefore: view.group.stores,
    journalDaysBefore: view.group.journalDays,
    baseYuan: step.baseYuan, subYuan: step.subYuan,
    totalYuan: step.totalYuan,
    dateTxt: _off446Date(today), basis: basis, msg: _off446Msg,
  };
}
function offshore446Act(act, arg, confirmed) {
  var kind = _off446KindId(act);
  if (kind) {
    var ring = arg && typeof arg === 'object' ? arg.ring : arg;
    return offshore446Help(ring, kind,
      confirmed === true || typeof confirmed === 'string'
        ? confirmed : false,
      { founderConfirmed: !!(arg && typeof arg === 'object' &&
          arg.founderConfirmed === true) });
  }
  return { ok: false, reason: 'act', msg: '这件事先不做，境外上市七环慢慢推。' };
}

/* ---------- 卡片：境外上市流程推进清单（只看不落键） ---------- */
function _off446BtnStyle(disabled, active) {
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
function _off446HeadStyle() {
  return 'margin-top:10px;font-weight:700;color:#E8C87E;overflow-wrap:anywhere';
}
function _off446SubStyle() {
  return 'opacity:.82;font-size:12px;color:#D8E2DC;overflow-wrap:anywhere';
}
function _off446RowHtml(label, amountTxt, note) {
  return '<div style="box-sizing:border-box;display:flex;flex-wrap:wrap;' +
    'justify-content:space-between;gap:4px 12px;min-width:0;' +
    'padding:4px 0;border-top:1px solid rgba(216,178,106,.28)">' +
    '<span style="flex:1 1 160px;min-width:0;overflow-wrap:anywhere">' +
    _off446Esc(label) +
    (note ? ' <span style="' + _off446SubStyle() + '">' +
      _off446Esc(note) + '</span>' : '') +
    '</span><span style="flex:0 1 auto;min-width:0;text-align:right;' +
    'font-weight:700;overflow-wrap:anywhere;color:#E8C87E">' +
    _off446Esc(amountTxt) + '</span></div>';
}
function offshore446CardHTML() {
  var view = offshore446View();
  var html = '<div class="offshore446-card" style="' +
    'box-sizing:border-box;min-width:0;overflow-wrap:anywhere;' +
    'background:linear-gradient(165deg,rgba(20,36,44,.92),' +
    'rgba(24,42,50,.88) 58%,rgba(18,32,40,.92));' +
    'backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);' +
    'border:1px solid rgba(216,178,106,.45);' +
    'border-left:4px solid #C99A3C;border-radius:16px;' +
    'padding:12px;color:#F3EAD8">';
  html += '<div style="' + _off446SubStyle() + '">' +
    '去境外上市要一环一环走：架子、合规、三年账、中介、申报、定价，敲钟之后年年还要交代。' +
    '</div>';
  if (_off446Msg) {
    html += '<div role="status" style="margin:6px 0;overflow-wrap:anywhere">' +
      _off446Esc(_off446Msg) + '</div>';
  }
  html += '<div style="margin:6px 0;overflow-wrap:anywhere">' +
    _off446Esc(view.text) + '</div>';
  html += '<div style="' + _off446HeadStyle() + '">▲ 七环走到哪了</div>';
  view.rings.forEach(function (r, i) {
    var active = r.key === view.selKey;
    var mark = r.status === 'done' ? '✓'
      : r.status === 'stuck' || r.status === 'missing' ? '✦'
      : r.status === 'doing' ? '●' : '◆';
    html += '<div style="box-sizing:border-box;min-width:0;padding:5px 0;' +
      'border-top:1px solid rgba(216,178,106,.28)">';
    html += _off446RowHtml(
      mark + ' ' + '一二三四五六七'[i] + '、' + r.label,
      r.statusLabel,
      r.key === view.currentKey ? '眼下走到这一环' : '');
    html += '<div style="' + _off446SubStyle() + ';padding:2px 0">' +
      _off446Esc(r.text) + '</div>';
    r.missing.forEach(function (m) {
      html += '<div style="' + _off446SubStyle() + ';padding:2px 0">缺：' +
        _off446Esc(m) + '。</div>';
    });
    html += '<button type="button" data-off446-act="sel|' + r.key +
      '" aria-pressed="' + (active ? 'true' : 'false') + '" style="' +
      _off446BtnStyle(false, active) + '">' +
      (active ? '● 正在看这一环' : '◆ 看这一环') + ' · ' +
      _off446Esc(r.label) + '</button>';
    html += '</div>';
  });
  view.missing.forEach(function (m) {
    html += '<div style="' + _off446SubStyle() + ';padding:2px 0">' +
      _off446Esc(m) + '</div>';
  });
  html += '<div style="' + _off446HeadStyle() + '">¥ 亲手干预 · ' +
    _off446Esc(view.sel.label) + '</div>';
  html += '<div style="margin:4px 0;overflow-wrap:anywhere">' +
    '钱从公司现金出。这一笔只是往前推一环：不真上市、不改持股、不递 F-1，一个月后回看当时与眼下对照。' +
    '</div>';
  _off446Kinds.forEach(function (kind) {
    var step = view.steps[kind];
    var confirming = _off446Confirm.indexOf(kind + ':' + view.selKey + ':') === 0;
    html += '<div style="display:flex;flex-wrap:wrap;min-width:0">';
    if (confirming) {
      html += '<span style="flex:1 1 220px;min-width:0;margin:4px 0;' +
        'overflow-wrap:anywhere">真要办' + step.kindName + '吗？一共 ' +
        _off446Money(step.totalYuan) + '，钱从公司现金出。</span>';
      html += '<button type="button" data-off446-act="yes|' + kind + '|' +
        view.selKey + '" style="' +
        _off446BtnStyle(false, true) + '">¥ 就这样办</button>';
      html += '<button type="button" data-off446-act="no" style="' +
        _off446BtnStyle(false, false) + '">✦ 再想想</button>';
    } else {
      html += '<button type="button" data-off446-act="ask|' + kind + '|' +
        view.selKey + '"' +
        (step.can ? '' : ' disabled') + ' style="' +
        _off446BtnStyle(!step.can, false) + '">¥ ' + step.kindName +
        ' · ' + _off446Money(step.totalYuan) + '</button>';
    }
    html += '</div>';
    html += '<div style="' + _off446SubStyle() + ';padding:2px 0">' +
      step.kindName + '，底钱 ' +
      _off446Money(step.baseYuan) + '、跑动花费 ' +
      _off446Money(step.subYuan) + '；' +
      _off446Esc(step.why) + '。</div>';
  });
  html += '<div style="' + _off446HeadStyle() + '">☰ 一个月回看</div>';
  html += '<div style="margin:4px 0;overflow-wrap:anywhere">' +
    _off446Esc(view.review.text) + '</div>';
  if (view.history.length > 6) {
    html += '<div style="' + _off446SubStyle() + ';padding:2px 0">' +
      '流水一共 ' + view.history.length + ' 笔，先摆最近 6 笔，还有 ' +
      (view.history.length - 6) + ' 笔更早的没摆出来。' + '</div>';
  }
  view.history.slice(0, 6).forEach(function (e) {
    html += '<div style="' + _off446SubStyle() + ';padding:2px 0">' +
      _off446Esc(e.text) + '</div>';
  });
  html += '</div>';
  return html;
}
function offshore446Bind(root, rerender) {
  if (!root || !root.querySelectorAll) return;
  var done = function (m) {
    _off446Msg = m || '';
    if (typeof rerender === 'function') rerender();
    else if (root) { root.innerHTML = offshore446CardHTML(); offshore446Bind(root); }
  };
  root.querySelectorAll('[data-off446-act]').forEach(function (b) {
    if (b._off446Bound) return;
    b._off446Bound = true;
    b.addEventListener('click', function () {
      var act = String(b.getAttribute('data-off446-act') || '');
      var parts = act.split('|');
      var r = null;
      if (parts[0] === 'sel') {
        _off446Sel = parts[1];
        _off446Confirm = '';
        done('');
        return;
      } else if (parts[0] === 'ask') {
        r = offshore446Help(parts[2], parts[1]);
        if (!r || !r.needConfirm) _off446Confirm = '';
      } else if (parts[0] === 'yes') {
        r = offshore446Help(parts[2], parts[1], _off446Confirm,
          { founderConfirmed: true });
        if (!r || !r.needConfirm) _off446Confirm = '';
      } else if (act === 'no') {
        _off446Confirm = '';
        done('先不办，钱还留在公司现金里，七环慢慢推。');
        return;
      }
      done(r && r.msg);
    });
  });
}
function offshore446Mount(el, rerender) {
  if (!el || typeof document === 'undefined' || !document.createElement) return false;
  var card = document.createElement('div');
  card.className = 'miniCard glass';
  card.style.marginBottom = '12px';
  card.innerHTML = '<h4>境外上市流程推进清单</h4><div id="offshore446CardBox"></div>';
  el.appendChild(card);
  var box = card.querySelector ? card.querySelector('#offshore446CardBox') : null;
  if (!box) return false;
  var draw = function () {
    box.innerHTML = offshore446CardHTML();
    offshore446Bind(box, typeof rerender === 'function' ? rerender : draw);
  };
  draw();
  return true;
}
/* ================= 境外上市流程推进清单结束 v4.46 ================= */
