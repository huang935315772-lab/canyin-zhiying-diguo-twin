/* ================= 储值卡怎么传到账上（sandbox/chain398a.js）v3.98 =================
 * v4.01 深查修复：开着门、本月营收流水真记着就能亲手办，特定花费没单独记明说暂缺不编比例。
 * 五链新一条：老客进门充值、卡里的钱沉着等回头花，
 * 一路摆到账上——本月储值充值约占全店营收几成、储
 * 值赠送让利照真记多少、每单到手摊算估算明说、门
 * 店毛利还剩多少、传到集团现金多少，储值活动筹备
 * 与老客储值回访两头现金摆哪头，持卡老客、收银与
 * 会员岗的伙计、店长、总部运营四方谁连着谁，一张
 * 卡看清；老板亲手选一件办，钱真从公司现金出、留
 * 单号凭证；一个月后回看当时与眼下对照。
 *   ① 只读现账（现账没单独记储值充值时明说暂缺、
 *      不编不办）：门店名单与总账流水原格守卫读取，
 *      储值充值认摘要写储值/会员卡充值/预付卡的进
 *      账，全店营收认门店营收科目（rev_store）进
 *      账，赠送让利认摘要写储值赠送/让利/返现的花
 *      费，退款认储值退款/退卡。现账无储值专用科
 *      目（ledger 科目表无储值项），全公司储值余额
 *      另读会员账 member.stored.balance（退一步读
 *      customers.members.stored），读不到明说暂缺。
 *      账上没单独记储值卡张数、持卡人数与储值毛利
 *      率：占比只拿本月真记储值充值除全店营收流水
 *      现算，哪一头没记就明说暂缺、不估；每单摊算
 *      照全店单量估算明说。只看不落键、不替总账落
 *      键，充值赠送已在总账算过不重复算，卡里的钱
 *      是欠老客的、老客回来花时不再进现金。
 *   ② 亲手干预两件选一件：储值活动筹备或老客储值回访，先
 *      问一句确认了才真办，钱只从公司现金一处出
 *      （misc 科目、挂店编号）留单号，只记干预与办
 *      时快照，不改总账流水、不改会员活动安排、不替门
 *      店记赠送。没记储值、没开门的店不花这笔钱。
 *   ③ 同店隔三十天再办下一回（两件合算冷却）；账暂
 *      缺、现金不够整笔不动明说为什么；大额另过既
 *      有重大事项核对，没确认一分不动。两步确认记
 *      金额，变价拒绝重确认不扣款；办前预检快照越
 *      界钳制。
 *   ④ 一个月回看只读现账对照，只看变化不归因。
 * 状态挂 GAME.state.cross.chain398a（格式仍为 1），懒
 * 种子只看不落键，旧档照常打开。读档清洗白名单验
 * 真：认领绑店名、全对平优先，假记录抢不走流水凭
 * 证、不处置真记录；冷却截断保每店最近一笔；单独
 * 塞的假日子不算数。文案只写游戏世界的事，日期年
 * 月日，按钮不小于 44px。集成：拼版排在 asset397.js（若有）
 * 之后（本版资产块若改名以集成组顺序为准）、加块同
 * 步改前一区块 end；总部 hq.js 加 chain398aBox 容器
 * 调 chain398aMount；save.js 登记 chain398a 豁免一行
 * （豁免表加 chain398a: 1）与恢复一行
 * （chain398aRestore(_saveClone(g.cross.chain398a)，
 * 旧档传 undefined）。函数名查重：chain398a /
 * _ch398a 无重名。 */
var _ch398aParams = {
  coolDays: 30,           /* 同一家店隔这么久再办下一回 */
  windowDays: 30,         /* 回看对照：近一个月对再往前一个月 */
  entryCap: 60,           /* 干预记录留最近这么多笔 */
  heavyRatePct: 20,       /* 储值占比到这条线算储值厚 */
  prep: { baseYuan: 1200, revPct: 5, capYuan: 5000 },
  care: { baseYuan: 800, revPct: 4, capYuan: 4000 },
  topRows: 8,             /* 卡上先摆最要紧的这么多家 */
};
var _ch398aKinds = ['prep', 'care'];
var _ch398aKindNames = { prep: '储值活动筹备', care: '老客储值回访' };
var _ch398aDocPrefix = { prep: 'CZ', care: 'ZK' };
var _ch398aPhaseNames = { heavy: '储值厚', paying: '储值在充',
  calm: '没记储值', closed: '没开门', missing: '储值账暂缺' };
var _ch398aSelId = '';    /* 卡上点选的店，只存页面变量 */
var _ch398aMsg = '';
var _ch398aConfirm = '';  /* 先问一句时记下种类与店，只记在眼前 */
var _ch398aShowAll = false; /* 排行展开全部店，只存页面变量 */

/* ---------- 小工具 ---------- */
function _ch398aEsc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
  });
}
function _ch398aNum(v, lo, hi, dft) {
  var n = +v;
  if (!isFinite(n)) return dft;
  return Math.max(lo, Math.min(hi, n));
}
function _ch398aRound1(n) { return Math.round((+n || 0) * 10) / 10; }
function _ch398aDay() {
  try {
    var d = +GAME.state.time.day;
    if (isFinite(d) && d >= 1 && d <= 100000) return Math.floor(d);
  } catch (e) {}
  try { return (typeof gDay !== 'undefined' && isFinite(+gDay)) ? Math.floor(+gDay) : 214; }
  catch (e) { return 214; }
}
/* 日历锚点：第 1 天 = 2026年5月4日（store.js 唯一来源） */
function _ch398aDate(day) {
  try { if (typeof fmtDate === 'function') return fmtDate(day); } catch (e) {}
  var dt = new Date(2026, 4, 4 + (Math.floor(day) - 1));
  return dt.getFullYear() + '年' + (dt.getMonth() + 1) + '月' + dt.getDate() + '日';
}
function _ch398aYmd(day) {
  var dt = new Date(2026, 4, 4 + (Math.floor(day) - 1));
  try { if (typeof gameDate === 'function') dt = gameDate(day); } catch (e) {}
  return dt.getFullYear() + String(dt.getMonth() + 1).padStart(2, '0') +
    String(dt.getDate()).padStart(2, '0');
}
function _ch398aYm(day) {
  var dt = new Date(2026, 4, 4 + (Math.floor(day) - 1));
  try { if (typeof gameDate === 'function') dt = gameDate(day); } catch (e) {}
  return dt.getFullYear() + '-' + String(dt.getMonth() + 1).padStart(2, '0');
}
function _ch398aMoney(yuan) {
  var n = Math.round(+yuan || 0);
  return (n < 0 ? '-¥' : '¥') + Math.abs(n).toLocaleString('zh-CN');
}
function _ch398aState() {
  try {
    return (typeof GAME !== 'undefined' && GAME && GAME.state &&
      typeof GAME.state === 'object') ? GAME.state : null;
  } catch (e) { return null; }
}
function _ch398aIsObj(v) { return !!v && typeof v === 'object' && !Array.isArray(v); }
/* 账上读到的数：是有限数才认，读不到返回 null（暂缺，不编） */
function _ch398aReadNum(v, lo, hi) {
  if (typeof v !== 'number' || !isFinite(v)) return null;
  if (v < lo || v > hi) return null;
  return v;
}
function _ch398aCash() {
  var st = _ch398aState();
  var c = st && st.money ? st.money.cash : null;
  return (typeof c === 'number' && isFinite(c)) ? c : null;
}
function _ch398aReject(reason, msg, extra) {
  var r = { ok: false, reason: reason, msg: msg };
  if (extra) Object.keys(extra).forEach(function (k) { r[k] = extra[k]; });
  _ch398aMsg = msg;
  return r;
}
function _ch398aKindId(v) {
  if (_ch398aKinds.indexOf(v) >= 0) return v;
  var hit = null;
  _ch398aKinds.forEach(function (k) {
    if (_ch398aKindNames[k] === v) hit = k;
  });
  return hit;
}
function _ch398aBadId(id) {
  return id == null || String(id) === '' || String(id) === '__proto__' ||
    String(id) === 'constructor' || String(id) === 'prototype' ||
    !/^[\w-]{1,64}$/.test(String(id));
}
/* 办事花费：底钱加照日营收算的跑动花费，封顶；清洗
 * 时照同一规矩重算对平。 */
function _ch398aCost(kind, dailyRevYuan) {
  var kp = _ch398aParams[kind];
  var basis = Math.max(0, Math.round(+dailyRevYuan || 0));
  var sub = Math.round(basis * kp.revPct / 100 / 100) * 100;
  var total = Math.min(kp.capYuan, kp.baseYuan + sub);
  return { baseYuan: kp.baseYuan, subYuan: total - kp.baseYuan,
    totalYuan: total };
}
/* 储值厚到什么地步：本月储值充值占全店营收流水百分之
 * 二十以上算储值厚，记着储值但比例低一些算储值在充；清洗
 * 时照同一规矩对平。 */
function _ch398aPhaseOf(ratePct) {
  if (ratePct == null) return 'missing';
  if (ratePct >= _ch398aParams.heavyRatePct) return 'heavy';
  if (ratePct > 0) return 'paying';
  return 'calm';
}
/* 办时快照一句话：特定花费真记着就照真记摆，没单独
 * 记就明说暂缺、不编比例，只摆本月全店营收流水。 */
function _ch398aSnapTxt(row) {
  if (row && row.deductYuan != null && row.ratePct != null) {
    return '本月储值充值 ' + _ch398aMoney(row.deductYuan) +
      '、约占本月全店营收流水的 ' + row.rateTxt;
  }
  return '这一项现账没单独记、暂缺不估比例，本月全店营收流水 ' +
    _ch398aMoney(row ? row.monthRevYuan : null);
}
function _ch398aHasState() {
  try {
    return !!(typeof GAME !== 'undefined' && GAME.state && GAME.state.cross &&
      GAME.state.cross.chain398a &&
      typeof GAME.state.cross.chain398a === 'object' &&
      !Array.isArray(GAME.state.cross.chain398a));
  } catch (e) { return false; }
}
function _ch398aBlank(today) {
  var stores = {};
  try { Object.setPrototypeOf(stores, null); } catch (e) {}
  return { v: 1, seq: 0, engagedDay: today, stores: stores, entries: [], agg: [] };
}
function _ch398aNextSeq(st0) {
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
 * 上，摘要是干预那一处写下的那句，还认得出哪家店、
 * 哪一件、当时储值占比多少、本月储值充值多少；清洗留记
 * 录时这类先留。 */
function _ch398aJournalVerified() {
  var hits = [];
  var st = _ch398aState();
  var journal = st && st.money ? st.money.journal : null;
  if (!Array.isArray(journal)) return hits;
  journal.forEach(function (e) {
    if (!e || typeof e !== 'object') return;
    var memo = String(e.memo || '');
    var kind = memo.indexOf('储值活动筹备 ') === 0 ? 'prep'
      : memo.indexOf('老客储值回访 ') === 0 ? 'care' : '';
    if (!kind) return;
    var m = /(?:CZ|ZK)-(\d{8})-(\d{3,9})(?!\d)/.exec(memo);
    if (!m) return;
    var hM = new RegExp('^' + _ch398aKindNames[kind] +
      ' ([\\s\\S]+) 储值占比(\\d+(?:\\.\\d+)?)% 本月储值充值(\\d+)元(?: 本月营收(\\d+)元 (\\d+)笔 日营收(\\d+)元 (\\d+)单)?（单号 ' +
      m[0] + '）$').exec(memo);
    var hM2 = hM ? null : new RegExp('^' + _ch398aKindNames[kind] +
      ' ([\\s\\S]+) 本月营收(\\d+)元 日营收(\\d+)元 (\\d+)单（单号 ' +
      m[0] + '）$').exec(memo);
    var biz = (e.bizRef && typeof e.bizRef === 'object' &&
      !Array.isArray(e.bizRef)) ? e.bizRef : null;
    if (!biz || biz.type !== 'chain398a' || biz.id == null) return;
    hits.push({
      docNo: m[0], kind: kind,
      storeName: hM ? hM[1] : hM2 ? hM2[1] : null,
      day: Math.floor(_ch398aNum(e.day, 0, 100000, 0)),
      amountYuan: Math.round(-_ch398aNum(e.amountC, -10000000000000, 0, 0) / 100),
      ratePct: hM ? +hM[2] : null,
      deductYuan: hM ? +hM[3] : null,
      monthRevYuan: hM && hM[4] ? +hM[4] : hM2 ? +hM2[2] : null,
      deductCount: hM && hM[5] ? +hM[5] : null,
      dailyRevYuan: hM && hM[6] ? +hM[6] : hM2 ? +hM2[3] : null,
      orders: hM && hM[7] ? +hM[7] : hM2 ? +hM2[4] : null,
      bizId: String(biz.id),
    });
  });
  /* v4.21审计：办事费退回同单号抵消凭证，已退款不复活、不占冷却；
   * 单号序号仍认原凭证防重用。 */
  journal.forEach(function (e) {
    if (!e || typeof e !== 'object') return;
    var rm = /^办事费退回（单号 ([A-Z]{2}-\d{8}-\d{3,9})）$/
      .exec(String(e.memo || ''));
    if (!rm) return;
    var biz = (e.bizRef && typeof e.bizRef === 'object' &&
      !Array.isArray(e.bizRef)) ? e.bizRef : null;
    if (!biz || biz.type !== 'chain398a' || biz.id == null) return;
    var amt = _ch398aNum(e.amountC, 0, 10000000000000, 0);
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
function _ch398aJournalCovered(day) {
  var st = _ch398aState();
  var money = st && _ch398aIsObj(st.money) ? st.money : null;
  if (!money || !Array.isArray(money.journal)) return false;
  try {
    if (typeof LEDGER === 'undefined' || !LEDGER ||
        typeof LEDGER.post !== 'function') return false;
  } catch (e) { return false; }
  var dropped = +money.journalDroppedDay;
  return !(isFinite(dropped) && dropped >= day);
}
/* 坏档清洗：只认白名单字段。记录须种类对、店编号与店
 * 名样子对、办时确记着储值且储值占比照本月储值充值额除
 * 本月全店营收流水对得上、储值样子与比例对得上、办事花
 * 费照规矩重算对平、单号样子对且单号里的日子与记录
 * 日子对得上、日子不在往后。合格记录先全筛出来再排
 * 新旧截断，前面堆多少垃圾也挤不掉真记录；重复单号
 * 在流水验真排序之后才去重，同单号优先留流水对得上
 * 的那笔。同一家店挨得比三十天还近的后到记录不留；
 * 每家店上回日子与次数由留下的记录现算，单独塞的假
 * 日子不算数。只清洗已有状态，不给旧档添格。 */
function _ch398aClean(st) {
  if (!st || typeof st !== 'object' || Array.isArray(st)) return null;
  var today = _ch398aDay();
  var P = _ch398aParams;
  var hits = _ch398aJournalVerified();
  var entries = [];
  (Array.isArray(st.entries) ? st.entries : [])
    .forEach(function (o) {
      if (!o || typeof o !== 'object' || Array.isArray(o)) return;
      var kind = _ch398aKindId(o.kind);
      if (!kind || _ch398aBadId(o.storeId)) return;
      var storeName = String(o.storeName || '').trim();
      if (!storeName || storeName.length > 60 || /[<>]/.test(storeName)) return;
      var phase = String(o.phaseBefore || '');
      if (['heavy', 'paying', 'calm'].indexOf(phase) < 0) return;
      var intOf = function (v, hi) {
        var n = _ch398aReadNum(v, 0, hi);
        return n == null ? null : Math.round(n);
      };
      var deduct = intOf(o.deductYuanBefore, 100000000);
      var deductCount = intOf(o.deductCountBefore, 100000);
      var monthRev = intOf(o.monthRevYuanBefore, 100000000);
      var rateRaw = _ch398aReadNum(o.ratePctBefore, 0, 1000000000000);
      var rate = rateRaw == null ? null : _ch398aRound1(rateRaw);
      if (!(monthRev > 0)) return;
      if (phase === 'calm') {
        /* 没单独记特定花费就办的：三格须同为暂缺，
         * 塞了数冒充 calm 的假记录不留。 */
        if (deduct != null || deductCount != null || rate != null) return;
      } else {
        if (!(deduct > 0) || !(deductCount > 0) ||
            rate == null || !(rate > 0)) return;
        if (rate !== _ch398aRound1(deduct / monthRev * 100)) return;
        if (_ch398aPhaseOf(rate) !== phase) return;
      }
      var opt = function (v, lo, hi, round1) {
        if (v == null) return null;
        var n = _ch398aReadNum(v, lo, hi);
        if (n == null) return undefined;
        return round1 ? _ch398aRound1(n) : Math.round(n);
      };
      var orders = opt(o.ordersBefore, 0, 1000000, false);
      var storeRating = opt(o.storeRatingBefore, 0, 5, true);
      var health = opt(o.healthBefore, 0, 100, false);
      if (orders === undefined || storeRating === undefined ||
          health === undefined) return;
      var day = Math.round(_ch398aNum(o.day, 0, 100000, 0));
      if (!(day >= 1) || day > today) return;
      var dailyRev = Math.round(_ch398aNum(o.dailyRevBefore, 0, 100000000, 0));
      if (!(dailyRev > 0)) return;
      if (Math.round(_ch398aNum(o.basisYuan, 0, 1e12, 0)) !== dailyRev) return;
      var cost = _ch398aCost(kind, dailyRev);
      if (Math.round(_ch398aNum(o.baseYuan, 0, 1e12, 0)) !== cost.baseYuan ||
          Math.round(_ch398aNum(o.subYuan, 0, 1e12, 0)) !== cost.subYuan ||
          Math.round(_ch398aNum(o.totalYuan, 0, 1e12, 0)) !== cost.totalYuan) return;
      var docNo = String(o.docNo || '');
      var m = new RegExp('^' + _ch398aDocPrefix[kind] + '-(\\d{8})-(\\d{3,9})$')
        .exec(docNo);
      if (!m || m[1] !== _ch398aYmd(day)) return;
      entries.push({
        id: 'chain398a-' + (+m[2]), docNo: docNo, kind: kind,
        kindName: _ch398aKindNames[kind],
        storeId: String(o.storeId), storeName: storeName,
        phaseBefore: phase,
        ordersBefore: orders, deductYuanBefore: deduct,
        deductCountBefore: deductCount, ratePctBefore: rate,
        monthRevYuanBefore: monthRev,
        dailyRevBefore: dailyRev,
        storeRatingBefore: storeRating, healthBefore: health,
        basisYuan: dailyRev,
        baseYuan: cost.baseYuan, subYuan: cost.subYuan,
        totalYuan: cost.totalYuan,
        day: day, basis: String(o.basis || '').slice(0, 240),
        seqNo: +m[2], verified: false,
      });
    });
  var hitsByDoc = Object.create(null);
  hits.forEach(function (h) {
    if (!h.refunded) (hitsByDoc[h.docNo] || (hitsByDoc[h.docNo] = [])).push(h);
  });
  var claimOk = function (h, e) {
    return h.docNo === e.docNo && h.day === e.day &&
          h.amountYuan === e.totalYuan &&
          h.bizId === e.storeId && h.kind === e.kind &&
          h.storeName === e.storeName &&
          h.ratePct === e.ratePctBefore &&
          h.deductYuan === e.deductYuanBefore &&
          (h.monthRevYuan == null ||
            (h.monthRevYuan === e.monthRevYuanBefore &&
             h.deductCount === e.deductCountBefore &&
             h.dailyRevYuan === e.dailyRevBefore &&
             h.orders === (e.ordersBefore || 0)));
  };
  entries.forEach(function (e) {
    e._sortKey = JSON.stringify(e);
    e._full = (hitsByDoc[e.docNo] || []).some(function (h) {
      return claimOk(h, e);
    });
  });
  /* 同单号先认与流水全对平的那笔，假记录抢不走凭证 */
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
  entries.forEach(function (e) {
    delete e._sortKey; delete e._full;
  });
  entries = entries.filter(function (e) {
    return e.verified || !_ch398aJournalCovered(e.day);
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
  var _aggSrc425 = entries.slice(); /* v4.25 聚合源：截断前合格记录 */
  /* 截断优先保流水验真过的：验真过的先留（每家店最
   * 近一笔先保、其余照上限补），没验真的后留且不许
   * 挤掉验真过的、也不许占验真记录的冷却日子。 */
  var latestOf = function (wantVerified) {
    var m = Object.create(null);
    entries.forEach(function (e) {
      if (!!e.verified !== wantVerified) return;
      var cur = m[e.storeId];
      if (!cur || e.day > cur.day ||
          (e.day === cur.day && e.seqNo > cur.seqNo)) m[e.storeId] = e;
    });
    return m;
  };
  var latestVerified = latestOf(true);
  var latestUnverified = latestOf(false);
  var latestCap = Math.max(P.entryCap * 4,
    Object.keys(latestVerified).length +
    Object.keys(latestUnverified).length);
  var kept = [];
  var keptSet = new Set();
  var keptDays = Object.create(null);
  var clashOf = function (e) {
    return (keptDays[e.storeId] || []).some(function (d) {
      return Math.abs(d - e.day) < P.coolDays;
    });
  };
  var keepOne = function (e) {
    kept.push(e); keptSet.add(e);
    (keptDays[e.storeId] || (keptDays[e.storeId] = [])).push(e.day);
  };
  entries.forEach(function (e) {
    if (!e.verified || kept.length >= latestCap) return;
    if (latestVerified[e.storeId] === e) keepOne(e);
  });
  entries.forEach(function (e) {
    if (!e.verified || kept.length >= P.entryCap ||
        keptSet.has(e)) return;
    if (!clashOf(e)) keepOne(e);
  });
  entries.forEach(function (e) {
    if (e.verified || kept.length >= latestCap) return;
    if (latestUnverified[e.storeId] === e && !clashOf(e)) keepOne(e);
  });
  entries.forEach(function (e) {
    if (e.verified || kept.length >= P.entryCap ||
        keptSet.has(e)) return;
    if (!clashOf(e)) keepOne(e);
  });
  entries = kept;
  entries.sort(function (a, b) {
    if (b.day !== a.day) return b.day - a.day;
    return b.seqNo - a.seqNo;
  });
  var storeRecs = {};
  try { Object.setPrototypeOf(storeRecs, null); } catch (e) {}
  /* 单号序号保留存档里记的与留存记录里最大的那个，
   * 记录被截断淘汰后也不重用旧单号，免得重复扣款。 */
  var seq = Math.round(_ch398aNum(st.seq, 0, 999999999, 0));
  entries.forEach(function (e) {
    seq = Math.max(seq, e.seqNo);
    var rec = storeRecs[e.storeId] ||
      (storeRecs[e.storeId] = { storeId: e.storeId, lastDay: 0, count: 0 });
    rec.count++;
    if (e.day > rec.lastDay) rec.lastDay = e.day;
  });
  /* v4.25 P2-4：review 聚合计数防 entryCap 丢——被截断但不与
   * 留存记录冷却相撞的合格记录，聚合留单号/日子/金额（只留
   * 近两个回看窗），回看计数不因记录截断缩水；上回落档的
   * 聚合须流水验真或流水已滚动淘汰才留，假聚合不留，已退
   * 款的不复活。 */
  var _agg425 = [];
  var _aggSeen425 = Object.create(null);
  var _keptDoc425 = Object.create(null);
  entries.forEach(function (e) { _keptDoc425[e.docNo] = true; });
  var _aggPush425 = function (docNo, day, totalYuan) {
    if (_aggSeen425[docNo] || _keptDoc425[docNo]) return;
    if (!(day > today - P.windowDays * 2) || day > today) return;
    if (!(totalYuan > 0) || totalYuan > 100000000) return;
    _aggSeen425[docNo] = true;
    _agg425.push({ docNo: docNo, day: day, totalYuan: totalYuan });
    var _s425 = +(String(docNo).match(/-(\d{3,9})$/) || [])[1];
    if (_s425 >= 1) seq = Math.max(seq, _s425);
  };
  var _clash425 = entries.slice();
  (_aggSrc425 || []).slice().sort(function (a, b) {
    return b.day - a.day || b.seqNo - a.seqNo;
  }).forEach(function (e) {
    if (_keptDoc425[e.docNo]) return;
    var _id425 = e.storeId != null ? e.storeId : e.dishId;
    var _bad425 = _clash425.some(function (k) {
      var _kid425 = k.storeId != null ? k.storeId : k.dishId;
      return _kid425 === _id425 && Math.abs(k.day - e.day) < P.coolDays;
    });
    if (_bad425) return;
    _clash425.push(e);
    _aggPush425(e.docNo, e.day, e.totalYuan);
  });
  var _st425 = _ch398aState();
  var _mo425 = _st425 && _ch398aIsObj(_st425.money) ? _st425.money : null;
  (Array.isArray(st.agg) ? st.agg : []).forEach(function (a) {
    if (!a || typeof a !== 'object' || Array.isArray(a)) return;
    var docNo = String(a.docNo || '');
    if (!/^[A-Z]{2}-\d{8}-\d{3,9}$/.test(docNo)) return;
    var day = Math.round(+a.day);
    var totalYuan = Math.round(+a.totalYuan);
    if (!isFinite(day) || !isFinite(totalYuan)) return;
    if (hits.some(function (h) {
      return h.docNo === docNo && h.refunded;
    })) return;
    var _hit425 = hits.some(function (h) {
      return h.docNo === docNo && h.day === day &&
        h.amountYuan === totalYuan && !h.refunded;
    });
    var _drop425 = _mo425 ? +_mo425.journalDroppedDay : NaN;
    if (!_hit425 && _mo425 && Array.isArray(_mo425.journal) &&
        !(isFinite(_drop425) && _drop425 >= day)) return;
    _aggPush425(docNo, day, totalYuan);
  });
  _agg425.sort(function (a, b) { return b.day - a.day; });
  if (_agg425.length > 10000) _agg425 = _agg425.slice(0, 10000);
  return {
    v: 1, seq: seq,
    engagedDay: Math.min(today,
      Math.round(_ch398aNum(st.engagedDay, 0, 100000, 0))),
    stores: storeRecs, entries: entries, agg: _agg425,
  };
}
/* 只看不写回：清洗只在手里算一份，状态原格一字不动，
 * 看卡、看链条、选店都不改存档里的样子。 */
function _ch398aPeek() {
  if (!_ch398aHasState()) return null;
  try { return _ch398aClean(GAME.state.cross.chain398a); }
  catch (e) { return null; }
}
function _ch398aEnsure() {
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return null;
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object' ||
      Array.isArray(GAME.state.cross)) {
    GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  if (!_ch398aHasState()) GAME.state.cross.chain398a = _ch398aBlank(_ch398aDay());
  var clean = _ch398aPeek();
  if (clean) GAME.state.cross.chain398a = clean;
  return clean;
}
/* 读档后以存档为准：传存档里的 chain398a，旧档传
 * undefined 删掉残留，不串档。 */
function chain398aRestore(saved) {
  if (arguments.length === 0) return _ch398aPeek();
  _ch398aMsg = ''; _ch398aConfirm = ''; _ch398aSelId = '';
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return null;
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object' ||
      Array.isArray(GAME.state.cross)) {
    GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  if (saved && typeof saved === 'object' && !Array.isArray(saved)) {
    GAME.state.cross.chain398a =
      _ch398aClean(JSON.parse(JSON.stringify(saved)));
  } else {
    delete GAME.state.cross.chain398a;
  }
  return _ch398aPeek();
}

/* ---------- 读现账（只读，不落键、不替别家的账落键） ---------- */
/* 公司本月利润：守卫读成本那张卡的公司口径，读不到明
 * 说暂缺，不编利润。 */
/* 全公司储值余额：读会员账原格（member.stored.balance，
 * 退一步读 customers.members.stored），只看不落键，
 * 读不到返回 null 明说暂缺。卡里的钱是欠老客的。 */
function _ch398aStoredBalance() {
  var st = _ch398aState();
  if (st && _ch398aIsObj(st.member) && _ch398aIsObj(st.member.stored)) {
    var v = _ch398aReadNum(st.member.stored.balance, 0, 100000000000);
    if (v != null) return Math.round(v);
  }
  if (st && _ch398aIsObj(st.customers) &&
      _ch398aIsObj(st.customers.members)) {
    var v2 = _ch398aReadNum(st.customers.members.stored, 0, 100000000000);
    if (v2 != null) return Math.round(v2);
  }
  return null;
}
function _ch398aCompanyProfit() {
  try {
    if (typeof cost354CompanyView !== 'function') return null;
    var pv = cost354CompanyView();
    if (!pv || !pv.known || pv.profitC == null ||
        !isFinite(+pv.profitC)) return null;
    return { ymTxt: String(pv.ymTxt || ''),
      profitYuan: Math.round(+pv.profitC / 100),
      profitPct: pv.profitPct == null ? null : +pv.profitPct };
  } catch (e) { return null; }
}
/* 本月储值充值、全店营收、储值赠送让利与储值退款流水：
 * 只窥视总账原格里挂店号的流水。储值充值认摘要写储
 * 值/会员卡充值/预付卡的进账，全店营收认门店营收
 * 科目进账，赠送让利认摘要写储值赠送/让利/返现的
 * 花费，退款认储值退款/退卡的花费（最近
 * 一笔日子不限本月）。本卡亲手办的钱挂的是本卡编
 * 号，不在这里重复认。流水不在场返回 null，明说暂
 * 缺；流水在场但没认到储值，就是没记，不摆零。占比
 * 在行里拿本月储值充值除全店营收流水现算。 */
function _ch398aJournalBook(today) {
  var state = _ch398aState();
  var journal = state && _ch398aIsObj(state.money) ? state.money.journal : null;
  if (!Array.isArray(journal)) return null;
  var ym = _ch398aYm(today);
  var byStore = Object.create(null);
  var _trunc425 = journal.length > 20000;
  var _over425 = false;
  journal.slice(0, 20000).forEach(function (e) {
    if (!_ch398aIsObj(e) || !_ch398aIsObj(e.bizRef) ||
        e.bizRef.type !== 'store' || e.bizRef.id == null) return;
    if (typeof e.day !== 'number' || !isFinite(e.day) || e.day < 1 ||
        e.day > today) return;
    var amtC = _ch398aReadNum(e.amountC, -20000000000, 20000000000);
    if (amtC == null) {
      if (typeof e.amountC === 'number' && isFinite(e.amountC) &&
          Math.abs(e.amountC) > 20000000000 &&
          _ch398aYm(e.day) === ym) _over425 = true;
      return;
    }
    if (amtC === 0) return;
    var memo = String(e.memo || '');
    /* v4.21审计：营收科目流水不被链词排除挡掉，分母六链同口径。 */
    var _rev421 = e.acct === 'rev_store' && e.bizRef.type === 'store';
    /* 跨链摘要去重：别条链的流水不进储值账 */
    if (!_rev421 && /团购|扣点|半成品|预制菜|午市|宿舍|排号屏|洗碗机|洗碗设备|音响|音箱|排烟风机|排风机|监控摄像头|摄像头|冰柜|门禁系统|门禁|后厨切片机|切片机|小票打印机|小票机|后厨燃气灶|燃气灶|点餐屏|自助点餐机|烤箱|烤炉|叫号屏|取餐柜|蒸饭柜|自助结账机|结账机|电炸炉|炸炉|冷藏展示柜|展示柜|绞肉机|肉馅机|搅拌机|拌馅机|压缩机|冷机组|门封条|冷库门胶条|洗菜机|蔬菜清洗机|果蔬清洗机|切菜机|切丁机|蔬菜切丁机|高峰时段加派人手|提前启动招聘|封口机|封杯机|杯口封膜机|机构路演|投资者关系材料|微波炉|微波加热炉|商用微波炉|开水器|开水机|商用开水器|电饼铛|豆浆机|现磨豆浆机|商用豆浆机|保温台|热菜保温台|保温售饭台|境外上市审计理账|承销商发行窗口摸底|消毒柜|餐具消毒柜|后厨消毒柜|打蛋|打蛋机|商用打蛋机|后厨打蛋机|电饭煲|商用电饭煲|后厨电饭煲|醒发箱|商用醒发箱|后厨醒发箱|烤鸭炉|商用烤鸭炉|后厨烤鸭炉|请税务顾问核一遍纳税人身份与登记线|逐店对细进项发票台账|派督导去评分最低的区域盯两周|逐区对细本月营收流水再定区域预算|请评分最低的店逐道试吃改口|给昨日单量压得最重的店加派高峰帮手两周|给缺口最重的店加招工补贴|给工资占比最高的店做排班复核|逐店核对租约账|复核菜单定价|双面电饼铛|豆浆机|现磨豆浆机|商用豆浆机|保温台|热菜保温台|保温售饭台|境外上市审计理账|承销商发行窗口摸底|消毒柜|餐具消毒柜|后厨消毒柜|打蛋|打蛋机|商用打蛋机|后厨打蛋机|电饭煲|商用电饭煲|后厨电饭煲|醒发箱|商用醒发箱|后厨醒发箱|烤鸭炉|商用烤鸭炉|后厨烤鸭炉|请税务顾问核一遍纳税人身份与登记线|逐店对细进项发票台账|派督导去评分最低的区域盯两周|逐区对细本月营收流水再定区域预算|请评分最低的店逐道试吃改口|给昨日单量压得最重的店加派高峰帮手两周|给缺口最重的店加招工补贴|给工资占比最高的店做排班复核|逐店核对租约账|复核菜单定价|商用电饼铛|豆浆机|现磨豆浆机|商用豆浆机|保温台|热菜保温台|保温售饭台|境外上市审计理账|承销商发行窗口摸底|消毒柜|餐具消毒柜|后厨消毒柜|打蛋|打蛋机|商用打蛋机|后厨打蛋机|电饭煲|商用电饭煲|后厨电饭煲|醒发箱|商用醒发箱|后厨醒发箱|烤鸭炉|商用烤鸭炉|后厨烤鸭炉|请税务顾问核一遍纳税人身份与登记线|逐店对细进项发票台账|派督导去评分最低的区域盯两周|逐区对细本月营收流水再定区域预算|请评分最低的店逐道试吃改口|给昨日单量压得最重的店加派高峰帮手两周|给缺口最重的店加招工补贴|给工资占比最高的店做排班复核|逐店核对租约账|复核菜单定价|安排轮休|组织培训|请财务把这段长账对一遍|请人把存档读回来核一遍|盯紧高峰出餐并一周后复盘|派人去门店最少的已布局城市踩点看铺|逐店复核昨日单量与评分再定扩张节奏|先对细本月账目再议扩张|临期食材先用调拨|批次盘点核查|压缩机|冷机组|高峰加派|工位疏通|挂单试探|请做市商报价|咖啡机|和面机|压面机|商圈价格应对|新店选址复核|集中锁价|冷链巡检|境外律师架构评估|VIE协议合规审查|逐笔对账|抽查一笔/.test(memo)) return;
    var isNight = memo.indexOf('储值') >= 0 ||
      memo.indexOf('会员卡充值') >= 0 || memo.indexOf('预付卡') >= 0;
    var isRefund = amtC < 0 && isNight &&
      (memo.indexOf('退款') >= 0 || memo.indexOf('退卡') >= 0);
    var isNightCost = amtC < 0 && !isRefund && isNight &&
      /(赠送|让利|返现)/.test(memo);
    var key = String(e.bizRef.id);
    var rec = byStore[key] || (byStore[key] = {
      deductYuan: 0, deductCount: 0, monthRevYuan: 0, revCount: 0,
      rentYuan: 0, rentCount: 0,
      settleYuan: 0, settleCount: 0, lastSettleDay: 0 });
    if (isRefund && Math.floor(e.day) > rec.lastSettleDay) {
      rec.lastSettleDay = Math.floor(e.day);
    }
    if (_ch398aYm(e.day) !== ym) return;
    if (amtC > 0 && isNight) {
      rec.deductYuan += Math.max(1, Math.round(amtC / 100));
      rec.deductCount++;
    } else if (isNightCost) {
      rec.rentYuan += Math.round(-amtC / 100);
      rec.rentCount++;
    }
    /* v4.21审计：营收退款出账冲减分母，带链词也冲。 */
    if (amtC < 0 && (e.acct === 'rev_store' || e.acct === 'refund') &&
        /(退款|退回|退货|赔付|退费|冲回|冲销|冲减|红冲)/.test(memo)) {
      rec.monthRevYuan -= Math.round(-amtC / 100);
    }
    if (amtC > 0 && e.acct === 'rev_store' &&
        !/(退款|退回|退货|赔付|退费|冲回|冲销|冲减|红冲)/.test(memo)) {
      rec.monthRevYuan += Math.round(amtC / 100);
      rec.revCount++;
    }
    if (isRefund) {
      rec.settleYuan += Math.round(-amtC / 100);
      rec.settleCount++;
    }
  });
  /* 账本滚动淘汰过月初流水时，本月合计只剩后半截：
   * 明说不完整，不冒充真记全月，干预也不照半截账办。 */
  var droppedDay = state && _ch398aIsObj(state.money)
    ? +state.money.journalDroppedDay : NaN;
  var _dt = new Date(2026, 4, 4 + (Math.floor(today) - 1));
  try { if (typeof gameDate === 'function') _dt = gameDate(today); } catch (e) {}
  var monthStartDay = Math.round(
    (new Date(_dt.getFullYear(), _dt.getMonth(), 1) -
     new Date(2026, 4, 4)) / 86400000) + 1;
  return { ym: ym, byStore: byStore,
    droppedDay: isFinite(droppedDay) ? droppedDay : null,
    monthStartDay: monthStartDay,
    truncated: _trunc425, overLimit: _over425,
    incomplete: (isFinite(droppedDay) && droppedDay >= monthStartDay) ||
      _trunc425 || _over425 };
}

function _ch398aRow(s, today, jb) {
  var ld = _ch398aIsObj(s.lastDay) ? s.lastDay : {};
  var lastRev = _ch398aReadNum(ld.revenue, 0, 100000000);
  var todayRev = _ch398aReadNum(s.revenue, 0, 100000000);
  var dailyRev = lastRev > 0 ? Math.round(lastRev)
    : todayRev > 0 ? Math.round(todayRev) : null;
  var dailyRevSrc = lastRev > 0 ? '昨日结算' : todayRev > 0 ? '今日' : '';
  var ordersRaw = lastRev > 0 ? _ch398aReadNum(ld.orders, 0, 1000000)
    : _ch398aReadNum(s.todayCust, 0, 1000000);
  var orders = ordersRaw > 0 ? Math.round(ordersRaw) : null;
  var netRaw = lastRev > 0
    ? _ch398aReadNum(ld.netProfit, -100000000, 100000000) : null;
  var netProfit = netRaw == null ? null : Math.round(netRaw);
  var open = !s.status || s.status === '营业中';
  var rec = jb ? jb.byStore[String(s.id)] || null : null;
  var deductYuan = jb && rec && rec.deductCount > 0 ? rec.deductYuan : null;
  var deductCount = jb && rec && rec.deductCount > 0 ? rec.deductCount : null;
  var monthRevYuan = jb && rec && rec.revCount > 0 ? rec.monthRevYuan : null;
  var rentYuan = jb && rec && rec.rentCount > 0 ? rec.rentYuan : null;
  var settleYuan = jb && rec && rec.settleCount > 0 ? rec.settleYuan : null;
  var settleCount = jb && rec && rec.settleCount > 0 ? rec.settleCount : null;
  var lastSettleDay = jb && rec && rec.lastSettleDay > 0
    ? rec.lastSettleDay : null;
  var ratePct = deductYuan != null && monthRevYuan > 0
    ? _ch398aRound1(deductYuan / monthRevYuan * 100) : null;
  if (ratePct != null && !(ratePct >= 0)) ratePct = null;
  var phase = !open ? 'closed'
    : !jb ? 'missing'
    : !(monthRevYuan > 0) ? 'missing'
    : deductYuan != null && ratePct == null ? 'missing'
    : deductYuan == null ? 'calm'
    : ratePct > 0 ? _ch398aPhaseOf(ratePct) : 'paying';
  /* v4.17深查:账本滚动淘汰只降级展示(见下方说明),不封死干预 */
  var rawName = String(s.name || '').trim().slice(0, 60);
  var storeRating0 = _ch398aReadNum(s.rating, 0, 5);
  var health0 = _ch398aReadNum(s.health, 0, 100);
  var seats0 = _ch398aReadNum(s.seats, 0, 10000);
  /* 日营收没单独记、但本月营收流水真记着：照本月
   * 营收摊到每天估算明说，办事花费照这个数算，
   * 不因日营收一格暂缺把干预挡死。 */
  if (dailyRev == null && open && monthRevYuan > 0) {
    var _dt401 = new Date(2026, 4, 4 + (Math.floor(today) - 1));
    try {
      if (typeof gameDate === 'function') _dt401 = gameDate(today);
    } catch (e) {}
    dailyRev = Math.max(1,
      Math.round(monthRevYuan / Math.max(1, _dt401.getDate())));
    dailyRevSrc = '本月营收摊算';
  }
  var ticketYuan = dailyRev != null && orders > 0
    ? Math.round(dailyRev / orders) : null;
  var perOrderDeduct = ticketYuan != null && ratePct != null
    ? Math.round(ticketYuan * ratePct / 100) : null;
  var row = {
    id: String(s.id), rawId: s.id,
    name: rawName || '没名字的店',
    nameOk: !!rawName && !/[<>]/.test(rawName),
    city: String(s.city || '').trim().slice(0, 20),
    zone: String(s.zone || '').trim().slice(0, 30),
    kind: String(s.kind || '').trim().slice(0, 20),
    mgr: String(s.mgr || '').trim().slice(0, 24),
    status: String(s.status || '营业中').slice(0, 20),
    open: open,
    phase: phase, phaseName: _ch398aPhaseNames[phase],
    eligible: phase === 'heavy' || phase === 'paying',
    canHelp: phase === 'calm' ||
      (!(jb && jb.incomplete) && (phase === 'heavy' || phase === 'paying')),
    seats: seats0 > 0 ? Math.floor(seats0) : null,
    deductYuan: open ? deductYuan : null,
    deductCount: open ? deductCount : null,
    ratePct: open ? ratePct : null,
    rateTxt: !open || ratePct == null ? '' : ratePct > 0 ? ratePct + '%' : '<0.1%',
    monthRevYuan: open ? monthRevYuan : null,
    rentYuan: open ? rentYuan : null,
    deductRentPct: deductYuan != null && rentYuan > 0
      ? _ch398aRound1(deductYuan / rentYuan * 100) : null,
    rentDeductPct: rentYuan != null && deductYuan > 0
      ? _ch398aRound1(rentYuan / deductYuan * 100) : null,
    rentCountNote: jb && rec && rec.rentCount > 0
      ? rec.rentCount + ' 笔流水' : '笔数暂缺',
    revCountNote: jb && rec && rec.revCount > 0
      ? rec.revCount + ' 笔流水' : '笔数暂缺',
    settleYuan: open ? settleYuan : null,
    settleCount: open ? settleCount : null,
    lastSettleDay: open ? lastSettleDay : null,
    lastSettleTxt: open && lastSettleDay ? _ch398aDate(lastSettleDay) : '',
    settleGapDays: open && lastSettleDay ? today - lastSettleDay : null,
    dailyRevYuan: dailyRev, dailyRevSrc: dailyRevSrc,
    orders: orders,
    ticketYuan: ticketYuan,
    perOrderDeductYuan: perOrderDeduct,
    perOrderNetYuan: perOrderDeduct != null
      ? ticketYuan - perOrderDeduct : null,
    netProfitYuan: netProfit,
    marginPct: netProfit != null && dailyRev > 0
      ? _ch398aRound1(netProfit / dailyRev * 100) : null,
    storeRating: storeRating0 == null ? null : _ch398aRound1(storeRating0),
    health: health0 == null ? null : Math.round(health0),
    helpCount: 0, lastDay: 0, lastTxt: '', nextDay: 0, nextTxt: '',
    incomplete: !!(jb && jb.incomplete),
    missing: [],
  };
  if (open && jb && jb.incomplete) {
    row.missing.push(jb.truncated ? '本月流水太多没读完（账本截断，合计不完整）'
      : jb.overLimit ? '本月有单笔金额超限没读完（合计不完整）'
      : '本月月初流水（账本只剩后半截，合计不完整）');
  } else if (open && !jb) row.missing.push('总账流水');
  else if (open && !(monthRevYuan > 0)) {
    row.missing.push('本月全店营收流水' +
      (monthRevYuan != null && monthRevYuan <= 0
        ? '（退款冲减后不为正）' : ''));
  }
  if (open && jb && deductYuan == null) row.missing.push('储值充值（现账没单独记）');
  if (dailyRev == null) row.missing.push('日营收');
  return row;
}
function _ch398aBook(today, st) {
  var state = _ch398aState();
  var list = state && _ch398aIsObj(state.stores) &&
    Array.isArray(state.stores.list) ? state.stores.list : null;
  var book = { known: false, rows: [], storeCount: null,
    openCount: null, heavyCount: 0, payingCount: 0,
    deductTotal: null, monthRevTotal: null,
    jb: null, missing: [] };
  if (!list) {
    book.missing = ['门店名单', '总账流水', '日营收'];
    return book;
  }
  var jb = _ch398aJournalBook(today);
  book.jb = jb;
  book.listTruncated = list.length > 1000;
  var seen = Object.create(null);
  var deductSum = 0, monthRevSum = 0, anyDeduct = false;
  list.slice(0, 1000).forEach(function (s) {
    if (!_ch398aIsObj(s) || _ch398aBadId(s.id)) return;
    var key = String(s.id);
    if (seen[key]) return;
    seen[key] = true;
    var row = _ch398aRow(s, today, jb);
    var rec = st && st.stores ? st.stores[key] : null;
    if (rec) {
      row.helpCount = rec.count;
      row.lastDay = rec.lastDay;
      row.lastTxt = rec.lastDay ? _ch398aDate(rec.lastDay) : '';
      row.nextDay = rec.lastDay ? rec.lastDay + _ch398aParams.coolDays : 0;
      row.nextTxt = row.nextDay > today ? _ch398aDate(row.nextDay) : '';
    }
    if (row.phase === 'heavy') book.heavyCount++;
    if (row.phase === 'paying') book.payingCount++;
    if (row.eligible) {
      anyDeduct = true;
      deductSum += row.deductYuan || 0;
      monthRevSum += row.monthRevYuan || 0;
    }
    book.rows.push(row);
  });
  book.storeCount = book.rows.length;
  book.openCount = book.rows.filter(function (r) { return r.open; }).length;
  book.known = book.storeCount > 0;
  if (anyDeduct) {
    book.deductTotal = deductSum;
    book.monthRevTotal = monthRevSum;
  }
  var rank = { heavy: 0, paying: 1, calm: 2, closed: 3, missing: 3 };
  book.rows.sort(function (a, b) {
    if (rank[a.phase] !== rank[b.phase]) return rank[a.phase] - rank[b.phase];
    return (b.ratePct || 0) - (a.ratePct || 0) ||
      (b.deductYuan || 0) - (a.deductYuan || 0);
  });
  if (!book.storeCount) book.missing.push('门店名单');
  else if (!book.heavyCount && !book.payingCount) {
    book.missing.push('记着这一项的店');
  }
  return book;
}
function _ch398aStep(row, kind, today, cash) {
  var cost = row && row.dailyRevYuan > 0
    ? _ch398aCost(kind, row.dailyRevYuan)
    : { baseYuan: _ch398aParams[kind].baseYuan, subYuan: 0, totalYuan: 0 };
  var why = '';
  if (!row) why = '没认出这是哪家店';
  else if (_ch398aBadId(row.id) || !row.nameOk) {
    why = '这家店的编号或名字暂缺，先把门店账记细了再办';
  } else if (row.phase === 'closed') {
    why = row.name + '眼下' + row.status + '，没开门迎客，没有流水可扣，不凭空花钱';
  } else if (row.incomplete && row.phase !== 'calm') {
    why = row.name + '本月月初流水已被账本滚动淘汰、合计只剩后半截，照半截账不办干预，先把总账流水核细了再办，免得闭着眼睛花钱';
  } else if (row.phase === 'missing') {
    why = row.name + '的' + row.missing.join('、') +
      '有一格暂缺，先把账记细了再办，免得闭着眼睛花钱';
  } else if (row.dailyRevYuan == null) {
    why = row.name + '的日营收暂缺，先把账记细了再办，免得闭着眼睛花钱';
  } else if (row.dailyRevYuan != null && !(row.dailyRevYuan > 0)) {
    why = row.name + '的日营收还没记清，先把账记细了再办，免得闭着眼睛花钱';
  } else if (!(cost.totalYuan > 0)) {
    why = row.name + '这一回的办事花费还没算清，先把账记细了再办，免得闭着眼睛花钱';
  } else if (!(row.monthRevYuan > 0) ||
      row.monthRevYuan > 100000000 ||
      (row.deductYuan != null &&
        (!(row.deductYuan > 0) || row.deductYuan > 100000000 ||
         !(row.deductCount > 0) || row.deductCount > 100000 ||
         !(row.ratePct >= 0))) ||
      (row.deductYuan == null &&
        (row.deductCount != null || row.ratePct != null))) {
    why = row.name + (row.monthRevYuan > 100000000
      ? '本月全店营收流水多得和眼下的账对不上'
      : '本月储值充值多得和眼下的账对不上') +
      '，先把总账流水核细了再办，免得闭着眼睛花钱';
  } else if (row.nextDay > today) {
    why = '上回' + row.lastTxt + '刚给这家店办过，' +
      row.nextTxt + '之后再办下一回';
  } else if (cash == null) why = '公司现金的账还没对上，先不办';
  else if (cash < cost.totalYuan) {
    why = '这一回要花 ' + _ch398aMoney(cost.totalYuan) +
      '，公司现金只有 ' + _ch398aMoney(cash) + '，还差 ' +
      _ch398aMoney(cost.totalYuan - cash);
  }
  return {
    kind: kind, kindName: _ch398aKindNames[kind],
    baseYuan: cost.baseYuan, subYuan: cost.subYuan,
    totalYuan: cost.totalYuan,
    basisYuan: row ? row.dailyRevYuan : null,
    can: !why, why: why || '现在就可以办',
  };
}
function _ch398aChain(row, group) {
  var steps = [];
  if (!row) return steps;
  var mgrTxt = row.mgr ? '店长' + row.mgr : '这家店的店长';
  var place = [row.city, row.zone].filter(Boolean).join(' · ');
  var t1, v1;
  if (row.phase === 'closed') {
    t1 = row.name + '眼下' + row.status + '，没开门迎客，储值卡这串眼下传不到这家店账上；重新开门了这里就会摆出来。';
    v1 = '没开门';
  } else if (row.phase === 'missing') {
    t1 = row.name + (place ? '在' + place : '') + '，储值账暂缺：' +
      row.missing.join('、') + '有一格没记上。储值充值或全店营收哪一头没记清就不估占比，不编储值卖了多少张。';
    v1 = '暂缺';
  } else if (!row.eligible) {
    t1 = row.name + (place ? '在' + place : '') + '，本月总账里没记储值充值。这家店是卡里不开、还是储值没单独记账，现账没记，明说暂缺，不估占比；没有储值往账上传，日常安排照常走。';
    v1 = '没记储值';
  } else {
    t1 = row.name + (place ? '在' + place : '') + '，本月储值充值 ' +
      _ch398aMoney(row.deductYuan) + '（' + row.deductCount + ' 笔流水），本月全店营收流水 ' +
      _ch398aMoney(row.monthRevYuan) + '，储值约占全店营收的 ' + row.rateTxt +
      '。这个占比是拿本月真记的储值充值除全店营收流水现算的，哪张卡在哪家店充的、储值卖了多少张，现账没单列，明说暂缺，不估储值卡张数。老客进门把钱充进卡里，这笔钱才算进这家店、同时成了欠老客的，储值占比就是这串的头一环。';
    v1 = '储值约 ' + row.rateTxt;
  }
  steps.push({ key: 'rate', label: '一、储值占营收多少', known: row.eligible, value: v1, text: t1 });
  var t2;
  if (!row.eligible) {
    t2 = row.phase === 'closed' ? row.name + '没开门，每单到手这截眼下用不上。'
      : row.name + '没记储值或占比暂缺，每单卡里到手多少暂缺，不估。';
  } else if (row.ticketYuan == null) {
    t2 = '储值约占营收 ' + row.rateTxt + '，但日营收或单量暂缺，每单到手多少先算不了，不编客单。';
  } else {
    t2 = row.name + '日营收约 ' + _ch398aMoney(row.dailyRevYuan) + '（' + row.dailyRevSrc +
      '）、一天约 ' + row.orders + ' 单，客单约 ' + _ch398aMoney(row.ticketYuan) +
      '。储值卡张数现账没单列，这里照全店单量摊算估算明说：照本月储值占比约 ' + row.rateTxt +
      ' 算，每单里储值约占 ' + _ch398aMoney(row.perOrderDeductYuan) + '，其余约 ' +
      _ch398aMoney(row.perOrderNetYuan) + ' 是散客现付的。持卡老客常是冲着赠送来、一次充一大笔，客单未必跟散客一样，这截只摆在一起看，不把客单变化都算到储值头上。';
  }
  steps.push({ key: 'ticket', label: '二、每单到手多少',
    known: row.eligible && row.perOrderDeductYuan != null,
    value: row.eligible && row.perOrderDeductYuan != null ? '每单储值约占 ' + _ch398aMoney(row.perOrderDeductYuan) : '暂缺', text: t2 });
  var t3;
  if (row.phase === 'closed') {
    t3 = row.name + '没开门，赠送让利花费这截眼下用不上。';
  } else if (row.rentYuan == null && row.settleYuan == null && !row.lastSettleDay) {
    t3 = '现账没记储值赠送让利，也没记储值退款，卡里多开几小时多花多少人工电费、会员岗几个人，现账没单列，明说暂缺，不编持卡人数不编电费。储值的钱进账之前，先要有人招呼老客、赠送的钱真让出去，这截花费记进来，这里就摆得出。';
  } else {
    t3 = (row.rentYuan != null ? '本月储值赠送让利照真记 ' + _ch398aMoney(row.rentYuan) + '（' + row.rentCountNote + '）' : '本月没记储值赠送让利') +
      (row.settleYuan != null ? '；本月储值退款 ' + _ch398aMoney(row.settleYuan) + '，退回去的先从这头出去' : '；本月没记储值退款') +
      (row.lastSettleDay ? '，最近一笔储值退款是' + row.lastSettleTxt + '，距今 ' + row.settleGapDays + ' 天' : '') +
      '。持卡老客多少人、卡里各剩多少，现账没记，明说暂缺，不拿赠送让利花费倒推人数。赠送给得越厚，这截让利越厚，储值充值带来的回头客得先盖过它才谈得上挣钱。';
  }
  steps.push({ key: 'settle', label: '三、储值赠送让利花多少',
    known: row.rentYuan != null || row.settleYuan != null || !!row.lastSettleDay,
    value: row.rentYuan != null ? '本月赠送让利花费 ' + _ch398aMoney(row.rentYuan) : '暂缺', text: t3 });
  var t4;
  if (!row.eligible) {
    t4 = row.name + '没记储值，储值还剩多少毛利暂缺，不编。' +
      (row.marginPct != null ? '昨日净利约 ' + _ch398aMoney(row.netProfitYuan) + '、约占日营收的 ' + row.marginPct + '%，先看这一截。' : '');
  } else {
    t4 = '本月储值充值 ' + _ch398aMoney(row.deductYuan) +
      (row.rentYuan != null ? '，本月储值赠送让利 ' + _ch398aMoney(row.rentYuan) + '，约占储值充值的 ' + row.rentDeductPct + '%，两截只作对照、不重复算' : '，本月储值赠送让利暂缺，储值先盖没盖过赠送让利花费算不了') +
      '。' + (row.marginPct != null ? '昨日净利约 ' + _ch398aMoney(row.netProfitYuan) + '、约占日营收的 ' + row.marginPct + '%。' : '昨日净利暂缺，门店毛利还剩多少先算不了，不编。') +
      '持卡老客回来花卡里的钱时毛利跟散客差多少，现账没单列，明说暂缺，不编储值毛利率。这截营收与花费已在总账那条路算过，这里只摆出来看，不重复算。';
  }
  steps.push({ key: 'margin', label: '四、储值毛利还剩多少', known: row.eligible,
    value: row.eligible && row.ratePct != null ? '储值约 ' + row.rateTxt : '暂缺', text: t4 });
  var t5;
  if (row.phase === 'missing' || row.phase === 'closed') {
    t5 = row.name + '储值卡这串眼下摆不全，传到账上多少先算不了；公司现金眼下 ' +
      (group.cashYuan == null ? '暂缺' : _ch398aMoney(group.cashYuan)) + '。';
  } else if (!row.eligible) {
    t5 = row.name + '没记储值，这串眼下不往账上传；公司现金眼下 ' +
      (group.cashYuan == null ? '暂缺' : _ch398aMoney(group.cashYuan)) +
      (group.companyProfit ? '，' + (group.companyProfit.ymTxt || '本月') + '公司利润约 ' + _ch398aMoney(group.companyProfit.profitYuan) : '，公司本月利润暂缺') + '。';
  } else {
    t5 = row.name + '本月储值充值 ' + _ch398aMoney(row.deductYuan) + '、约占本月全店营收流水的 ' + row.rateTxt +
      (group.heavyCount || group.payingCount ? '；眼下储值厚的店 ' + group.heavyCount + ' 家、储值在充的 ' + group.payingCount + ' 家，这几家本月储值充值一共 ' + _ch398aMoney(group.deductTotal || 0) + '、本月全店营收流水一共 ' + _ch398aMoney(group.monthRevTotal || 0) : '') +
      '。公司现金眼下 ' + (group.cashYuan == null ? '暂缺' : _ch398aMoney(group.cashYuan)) +
      (group.companyProfit ? '，' + (group.companyProfit.ymTxt || '本月') + '公司利润约 ' + _ch398aMoney(group.companyProfit.profitYuan) : '，公司本月利润暂缺') +
      '。' + (group.storedBalanceYuan != null ? '全公司卡里还压着储值 ' + _ch398aMoney(group.storedBalanceYuan) + '，这笔钱早收进来了、是欠老客的，老客回来花掉时不再进现金，别把储值当新营收。' : '全公司储值余额暂缺，卡里一共压着多少先算不了，不编。') + '储值先动的是老客回头与赠送档位，跟着动的是赠送让利、卡里余额与退款，最后才动集团现金；没记储值的店不跟着一起变。';
  }
  steps.push({ key: 'money', label: '五、传到集团现金', known: row.eligible || row.phase === 'calm',
    value: row.ratePct != null && row.eligible ? '储值约 ' + row.rateTxt : '暂缺', text: t5 });
  var c1 = row.dailyRevYuan > 0 ? _ch398aCost('prep', row.dailyRevYuan).totalYuan : null;
  var c2 = row.dailyRevYuan > 0 ? _ch398aCost('care', row.dailyRevYuan).totalYuan : null;
  var t6;
  if (row.phase === 'calm' && c1 != null) {
    t6 = _ch398aKindNames.prep + '眼下要花 ' + _ch398aMoney(c1) + '，' + _ch398aKindNames.care + '花 ' + _ch398aMoney(c2) + '；这一项现账没单独记、暂缺不估比例，店开着、本月全店营收流水 ' + _ch398aMoney(row.monthRevYuan) + ' 真记着，照日营收比哪头划算，现金眼下紧不紧。什么都不办就照原样走。';
  } else if (c1 == null || row.phase === 'missing' ||
      row.phase === 'closed') {
    t6 = '日营收暂缺或这家店储值账暂缺，储值活动筹备与老客储值回访哪头划算先算不了；现金先留在公司账上，等账记进来再比。';
  } else {
    t6 = '储值活动筹备眼下要花 ' + _ch398aMoney(c1) + '，现金先出去这一截，换的是老客扎堆来充时赠品与人手跟得上、不用久等；老客储值回访花 ' +
      _ch398aMoney(c2) + '，便宜些，给卡里还有钱的老客打个招呼、提醒余额，老客留得住、回来把卡里的钱花掉。什么都不办，储值照原样充，约 ' +
      row.rateTxt + ' 的势头靠门店自己接；储值活动筹备跟一天营收比约是 ' +
      _ch398aRound1(c1 / Math.max(1, row.dailyRevYuan) * 100) +
      '%。哪头划算，看是储值赠品怕接不住、该筹备，还是卡里的钱沉着没人花、该回访，现金眼下紧不紧。真办储值活动、真记赠送仍走门店那条路，这一笔不重复算。';
  }
  steps.push({ key: 'opportunity', label: '六、筹备还是老客储值回访', known: c1 != null && row.canHelp,
    value: row.ratePct != null && row.eligible ? '储值约 ' + row.rateTxt : '暂缺', text: t6 });
  steps.push({ key: 'people', label: '七、谁和谁连着', known: true, value: row.name,
    text: '持卡老客多是认店的老客，来不来充、一次充多少，先决定这家店储值充值厚不厚；收银与会员岗的伙计招呼老客、核对卡里余额，招呼得过来招呼不过来、老客认不认这家店，先决定这串接不接得住；' + mgrTxt +
      '办储值活动、定赠送档位、盯着卡里余额与赠送，先决定储值是锁客还是白让利；总部运营算清储值占比与赠送让利花费盖不盖得过、哪家店适合推储值，别让每家店都硬推储值。储值先动的是老客回头与赠送档位，跟着动的是卡里余额、退款与口碑，再往后才是集团现金；拖着不理，卡里的钱越沉越久，老客也越不回来。' });
  return steps;
}

function _ch398aEntryView(e, rowById, today) {
  var row = rowById[e.storeId] || null;
  var dueDay = e.day + _ch398aParams.windowDays;
  var cmp = function (label, before, now) {
    if (before == null && now == null) {
      return label + '办时暂缺、眼下暂缺';
    }
    return label + '办时' + (before == null ? '暂缺' : before) +
      '、眼下' + (now == null ? '暂缺' : now);
  };
  var parts = [
    cmp('储值样子', _ch398aPhaseNames[e.phaseBefore],
      row ? row.phaseName : null),
    cmp('储值占比', e.ratePctBefore == null ? null : (e.ratePctBefore == null ? '暂缺' : e.ratePctBefore > 0 ? e.ratePctBefore + '%' : '<0.1%'),
      row && row.ratePct != null && row.eligible
        ? row.rateTxt : null),
    cmp('本月储值充值', e.deductYuanBefore == null ? null : _ch398aMoney(e.deductYuanBefore),
      row && row.deductYuan != null ? _ch398aMoney(row.deductYuan) : null),
    cmp('本月全店营收流水', _ch398aMoney(e.monthRevYuanBefore),
      row && row.monthRevYuan != null
        ? _ch398aMoney(row.monthRevYuan) : null),
    cmp('日营收', _ch398aMoney(e.dailyRevBefore),
      row && row.dailyRevYuan != null
        ? _ch398aMoney(row.dailyRevYuan) : null),
  ].filter(Boolean);
  var text = _ch398aDate(e.day) + '给' + e.storeName + '办了' + e.kindName +
    '（单号 ' + e.docNo + '），花了' +
    _ch398aMoney(e.totalYuan) + '；' + parts.join('；') +
    (!row ? '。这家店眼下不在门店名单上，变化先对照不了。'
      : today >= dueDay
        ? '。已经满一个月，变化只对照，不都算到这一笔头上。'
        : '。还没满一个月，' + _ch398aDate(dueDay) + '再回看，变化只对照。');
  return {
    docNo: e.docNo, kind: e.kind, kindName: e.kindName,
    storeId: e.storeId, storeName: e.storeName,
    phaseBefore: e.phaseBefore, phaseNow: row ? row.phase : null,
    ordersBefore: e.ordersBefore, ordersNow: row ? row.orders : null,
    deductYuanBefore: e.deductYuanBefore,
    deductYuanNow: row ? row.deductYuan : null,
    ratePctBefore: e.ratePctBefore,
    ratePctNow: row && row.eligible ? row.ratePct : null,
    monthRevYuanBefore: e.monthRevYuanBefore,
    monthRevYuanNow: row ? row.monthRevYuan : null,
    dailyRevBefore: e.dailyRevBefore,
    dailyRevNow: row ? row.dailyRevYuan : null,
    totalYuan: e.totalYuan, day: e.day, dateTxt: _ch398aDate(e.day),
    dueTxt: _ch398aDate(dueDay), due: today >= dueDay,
    text: text,
  };
}
function _ch398aReview(st, rowById, today) {
  var P = _ch398aParams;
  var history = st ? st.entries.map(function (e) {
    return _ch398aEntryView(e, rowById, today);
  }) : [];
  var bucket = function (fromDay, toDay) {
    var rows = history.filter(function (e) {
      return e.day > fromDay && e.day <= toDay;
    });
    var _seen425 = Object.create(null);
    rows.forEach(function (e) { _seen425[e.docNo] = true; });
    ((st && Array.isArray(st.agg)) ? st.agg : []).forEach(function (e) {
      if (e && !_seen425[e.docNo] && e.day > fromDay && e.day <= toDay) {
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
      _ch398aMoney(recent.totalYuan) + '；再往前一个月办过' +
      earlier.count + '回，共花' + _ch398aMoney(earlier.totalYuan) +
      '。每回办时储值占比多少、本月储值充值多少、本月全店营收流水多少，' +
      '眼下各是多少，都在下面对照。'
    : '近一个月还没亲手给哪家店办储值活动筹备或老客储值回访' +
      (earlier.count
        ? '；再往前一个月办过' + earlier.count + '回，共花' +
          _ch398aMoney(earlier.totalYuan) + '。'
        : '；哪家店储值厚，就亲手办一回，一个月后回看。');
  return { recent: recent, earlier: earlier, text: text, history: history };
}

/* ---------- 只读现状 ---------- */
function chain398aView(selId) {
  var P = _ch398aParams;
  var today = _ch398aDay();
  var cash = _ch398aCash();
  var st = _ch398aPeek();
  var book = _ch398aBook(today, st);
  var rowById = Object.create(null);
  book.rows.forEach(function (r) { rowById[r.id] = r; });
  var group = {
    cashYuan: cash,
    storeKnown: book.known,
    storeCount: book.storeCount, openCount: book.openCount,
    heavyCount: book.heavyCount, payingCount: book.payingCount,
    deductTotal: book.deductTotal, monthRevTotal: book.monthRevTotal,
    journalKnown: !!book.jb,
    incomplete: !!(book.jb && book.jb.incomplete),
    listTruncated: !!book.listTruncated,
    companyProfit: _ch398aCompanyProfit(),
    storedBalanceYuan: _ch398aStoredBalance(),
  };
  var want = selId != null && selId !== '' ? String(selId) : _ch398aSelId;
  var sel = want ? rowById[want] || null : null;
  if (!sel && want) {
    book.rows.forEach(function (r) { if (!sel && r.name === want) sel = r; });
  }
  if (!sel) sel = book.rows[0] || null;
  var missing = [];
  if (book.jb && book.jb.incomplete) {
    missing.push(book.jb.truncated ? '本月流水太多、账本截断没读完，合计不完整，不冒充全月；记着花费的店照半截账不办干预，没记花费的店照常能办。'
      : book.jb.overLimit ? '本月有单笔金额超限没读完，合计不完整，不冒充全月；记着花费的店照半截账不办干预，没记花费的店照常能办。'
      : '本月月初的流水已被账本滚动淘汰，本月合计不完整，只摆剩下的后半截，不冒充全月；记着花费的店照半截账不办干预，没记花费的店照常能办。');
  }
  if (book.listTruncated) {
    missing.push('门店名单太多、只摆前一千家，后面的店这次没读完。');
  }
  if (!book.storeCount) {
    missing.push('门店名单暂缺，哪家店储值厚先看不了，不编储值充值。');
  } else if (!book.heavyCount && !book.payingCount) {
    missing.push('眼下没有哪家店把这一项单独记着，暂缺不估比例；开着门、本月营收流水真记着的店照样能亲手办。');
  }
  if (cash == null) {
    missing.push('公司现金的账还没对上，干预要花多少、够不够付先看不了。');
  }
  if (sel && sel.missing.length) {
    missing.push(sel.name + '的' + sel.missing.join('、') +
      '暂缺，读到多少摆多少，不拿估算数充数。');
  }
  var review = _ch398aReview(st, rowById, today);
  var text;
  if (!book.rows.length) {
    text = '门店名单还没对上，储值卡这串先看不了，不编比例、不编储值充值。';
  } else {
    text = '门店名单上 ' + book.storeCount + ' 家店，储值厚的 ' +
      book.heavyCount + ' 家、储值在充的 ' + book.payingCount + ' 家' +
      (book.deductTotal != null
        ? '，这几家本月储值充值一共 ' + _ch398aMoney(book.deductTotal) +
          '、本月全店营收流水一共 ' + _ch398aMoney(book.monthRevTotal) : '') +
      '。眼下看的是' + sel.name + '（' + sel.phaseName + '）' +
      (sel.eligible && sel.ratePct != null
        ? '，本月储值充值 ' + _ch398aMoney(sel.deductYuan) +
          '、约占本月全店营收流水的 ' + sel.rateTxt
        : '') +
      '。' + (cash == null ? '' : '公司现金眼下 ' + _ch398aMoney(cash) + '。');
  }
  return {
    known: book.rows.length > 0, day: today, dateTxt: _ch398aDate(today),
    cashYuan: cash, group: group,
    rows: book.rows.slice(0, P.topRows), allRows: book.rows,
    selId: sel ? sel.id : '', sel: sel,
    chain: sel ? _ch398aChain(sel, group) : [],
    steps: sel ? {
      prep: _ch398aStep(sel, 'prep', today, cash),
      care: _ch398aStep(sel, 'care', today, cash),
    } : null,
    history: review.history, review: review,
    missing: missing, text: text,
  };
}
function _ch398aGate(fee, opts, what) {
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
      _ch398aMoney(fee) + '，没确认之前一分钱不动。',
  };
}
function _ch398aGateRollback(opts) {
  try {
    if (typeof governanceMajorGateRollback === 'function') {
      governanceMajorGateRollback(opts);
    }
  } catch (e) {}
}
function _ch398aGateCommit(opts) {
  try {
    if (typeof governanceMajorGateCommit === 'function') {
      governanceMajorGateCommit(opts);
    }
  } catch (e) {}
}
/* 公司现金一处出钱：储值活动筹备与老客储值回访的办
 * 事费只从这里走，misc 科目、挂这家店编号。付不出去
 * 整笔不动。 */
function _ch398aPayCompany(total, why, storeId) {
  try {
    return !!(typeof GAME !== 'undefined' && GAME.mut && GAME.mut.money &&
      typeof GAME.mut.money.spend === 'function' &&
      GAME.mut.money.spend(total, why,
        { acct: 'misc', bizRef: { type: 'chain398a', id: storeId },
          memo: why }));
  } catch (e) { return false; }
}
/* 付了钱记录却没留住时的退回：照原金额退回公司现金、
 * 摘要写清退回与单号，不冒充干预凭证；退不回去就明
 * 说，不装没事。 */
function _ch398aRefundCompany(total, docNo, bizId) {
  try {
    var why = '办事费退回（单号 ' + docNo + '）';
    return !!(typeof GAME !== 'undefined' && GAME.mut && GAME.mut.money &&
      typeof GAME.mut.money.earn === 'function' &&
      GAME.mut.money.earn(total, why,
        { acct: 'misc', bizRef: { type: 'chain398a', id: bizId },
          memo: why }));
  } catch (e) { return false; }
}
/* 付钱后验记录存活：照白名单再收一遍后这张单还在，
 * 才算真办成；不在就是快照越界被清洗丢掉，须退钱。 */
function _ch398aRecordAlive(docNo) {
  var st = _ch398aPeek();
  return !!(st && Array.isArray(st.entries) &&
    st.entries.some(function (e) { return e.docNo === docNo; }));
}

/* ---------- 亲手干预：储值活动筹备 / 老客储值回访（两步确认） ---------- */
function chain398aHelp(storeId, kindName, confirmed, opts) {
  opts = (opts && typeof opts === 'object' && !Array.isArray(opts)) ? opts : {};
  var kind = _ch398aKindId(kindName);
  if (!kind) {
    return _ch398aReject('kind',
      '没认出办哪一件，先选储值活动筹备还是老客储值回访再办，钱一分没动。');
  }
  var view0 = chain398aView(storeId);
  var row0 = view0.sel;
  if (!row0 || (String(row0.id) !== String(storeId) &&
      row0.name !== String(storeId))) {
    return _ch398aReject('store',
      '门店名单上没认出这家店，先选一家再办，钱一分没动。');
  }
  var today = _ch398aDay();
  var view = view0;
  var row = row0;
  var step = view.steps ? view.steps[kind] : null;
  if (!step || !step.can) {
    return _ch398aReject('help',
      row.name + '这一回先办不了：' +
        (step ? step.why : '这家店的账暂缺') + '，钱一分没动。',
      { storeId: row.id, kind: kind, phase: row.phase,
        totalYuan: step ? step.totalYuan : 0 });
  }
  /* v4.21审计：确认绑全快照（整行样子+现金+日子），问后漂移重确认。 */
  var confirmKey421 = kind + ':' +
    (row.id != null ? row.id : row.dishId) + ':' + step.totalYuan +
    ':' + today + ':' + row.phase + ':' +
    JSON.stringify(row) + ':' + view.cashYuan;
  if (confirmed !== true) {
    _ch398aConfirm = confirmKey421;
    _ch398aSelId = row.id;
    return _ch398aReject('confirm',
      '真要给' + row.name + '办' + step.kindName + '吗？' + _ch398aSnapTxt(row) + '，日营收约 ' + _ch398aMoney(row.dailyRevYuan) +
      '。' + (kind === 'prep'
        ? '把储值赠品与人手排好，办事底钱 '
        : '给卡里还有钱的老客打个招呼、提醒余额，办事底钱 ') +
      _ch398aMoney(step.baseYuan) + '、跑动花费 ' +
      _ch398aMoney(step.subYuan) + '，一共 ' +
      _ch398aMoney(step.totalYuan) +
      '，钱从公司现金出。这一笔只记你亲手办过这件事和当时储值，' +
      '不改总账流水、不改会员活动安排、不替门店记赠送，真办储值活动真记赠送仍走门店那条路，' +
      '同一笔钱不算两遍。一个月后回看当时与眼下对照。' +
      '想好了再确认，什么都还没变。',
      { needConfirm: true, storeId: row.id, kind: kind,
        phase: row.phase, orders: row.orders,
        deductYuan: row.deductYuan, ratePct: row.ratePct,
        monthRevYuan: row.monthRevYuan,
        dailyRevYuan: row.dailyRevYuan,
        totalYuan: step.totalYuan });
  }
  var askedKey = kind + ':' + row.id + ':';
  if (_ch398aConfirm.indexOf(askedKey) === 0 &&
      _ch398aConfirm !== confirmKey421) {
    var askedYuan = +String(_ch398aConfirm).split(':')[2];
    _ch398aConfirm = confirmKey421;
    _ch398aSelId = row.id;
    return _ch398aReject('confirm',
      '这一回和刚才问你时对不上了：刚才一共 ' +
      _ch398aMoney(askedYuan) + '，眼下一共 ' +
      _ch398aMoney(step.totalYuan) +
      '，钱一分没动。照眼下再确认一遍，确认了才办。',
      { needConfirm: true, storeId: row.id, kind: kind,
        askedYuan: askedYuan, totalYuan: step.totalYuan });
  }
  var gateOpts = {
    confirm: true, founderConfirmed: opts.founderConfirmed === true,
  };
  var gate = _ch398aGate(step.totalYuan, gateOpts, '这一回干预');
  if (gate) { _ch398aMsg = gate.msg; return gate; }
  var hadKey = _ch398aHasState();
  var st = _ch398aEnsure();
  var undoKey = function () {
    if (!hadKey) {
      try { delete GAME.state.cross.chain398a; } catch (e) {}
    }
  };
  if (!st) {
    _ch398aGateRollback(gateOpts);
    return _ch398aReject('state', '眼下记不下这一笔，过会儿再试，钱一分没动。');
  }
  var fresh = chain398aView(row.id);
  var freshRow = fresh.sel;
  var freshStep = fresh.steps ? fresh.steps[kind] : null;
  if (!freshRow || String(freshRow.id) !== String(row.id) ||
      !freshStep || !freshStep.can ||
      JSON.stringify(freshRow) !== JSON.stringify(row) ||
      fresh.cashYuan !== view.cashYuan ||
      freshRow.phase !== row.phase ||
      freshRow.orders !== row.orders ||
      freshRow.deductYuan !== row.deductYuan ||
      freshRow.deductCount !== row.deductCount ||
      freshRow.ratePct !== row.ratePct ||
      freshRow.monthRevYuan !== row.monthRevYuan ||
      freshRow.dailyRevYuan !== row.dailyRevYuan ||
      freshStep.totalYuan !== step.totalYuan) {
    undoKey();
    _ch398aGateRollback(gateOpts);
    return _ch398aReject('help',
      row.name + '眼下的账和刚才对不上，先不办，钱一分没动。',
      { storeId: row.id, kind: kind });
  }
  row = freshRow;
  step = freshStep;
  st = _ch398aEnsure() || st;
  var seq = _ch398aNextSeq(st);
  var docNo = _ch398aDocPrefix[kind] + '-' + _ch398aYmd(today) + '-' +
    String(seq).padStart(3, '0');
  var basis = row.name + _ch398aSnapTxt(row) + '，日营收约 ' + _ch398aMoney(row.dailyRevYuan) +
    '；亲手办' + step.kindName + '，底钱 ' +
    _ch398aMoney(step.baseYuan) + '、跑动花费 ' +
    _ch398aMoney(step.subYuan) +
    '，钱从公司现金出，不改总账流水与会员活动安排，真办储值活动真记赠送仍走门店那条路。';
  var why = row.deductYuan != null
    ? step.kindName + ' ' + row.name +
      ' 储值占比' + row.ratePct + '% 本月储值充值' + row.deductYuan + '元' +
      ' 本月营收' + row.monthRevYuan + '元 ' + row.deductCount +
      '笔 日营收' + row.dailyRevYuan + '元 ' + (row.orders || 0) + '单' +
      '（单号 ' + docNo + '）'
    : step.kindName + ' ' + row.name +
      ' 本月营收' + row.monthRevYuan + '元 日营收' + row.dailyRevYuan +
      '元 ' + (row.orders || 0) + '单（单号 ' + docNo + '）';
  if (!_ch398aPayCompany(step.totalYuan, why, row.rawId)) {
    undoKey();
    _ch398aGateRollback(gateOpts);
    return _ch398aReject('settle',
      '这一回的钱没能付出去，干预没办成，钱一分没动，稍后再试。',
      { storeId: row.id, kind: kind });
  }
  st.seq = Math.max(Math.min(st.seq || 0, 999999999), seq);
  st.entries.unshift({
    id: 'chain398a-' + seq, docNo: docNo, kind: kind,
    kindName: step.kindName,
    storeId: row.id, storeName: row.name,
    phaseBefore: row.phase,
    ordersBefore: row.orders, deductYuanBefore: row.deductYuan,
    deductCountBefore: row.deductCount, ratePctBefore: row.ratePct,
    monthRevYuanBefore: row.monthRevYuan,
    dailyRevBefore: row.dailyRevYuan,
    storeRatingBefore: row.storeRating, healthBefore: row.health,
    basisYuan: row.dailyRevYuan,
    baseYuan: step.baseYuan, subYuan: step.subYuan,
    totalYuan: step.totalYuan,
    day: today, basis: basis, seqNo: seq, verified: true,
  });
  var _cleaned = _ch398aPeek();
  if (_cleaned) GAME.state.cross.chain398a = _cleaned;
  if (!_ch398aRecordAlive(docNo)) {
    var refunded = _ch398aRefundCompany(step.totalYuan, docNo, row.rawId);
    _ch398aGateRollback(gateOpts);
    undoKey();
    _ch398aConfirm = '';
    return _ch398aReject('settle',
      refunded
        ? '这一回的账没能记稳，办事费已退回公司现金，先不办，稍后再试。'
        : '这一回的账没能记稳，办事费退回也失败了，先别重复办，核对公司现金流水（单号 ' + docNo + '）再说。',
      { storeId: row.id, kind: kind });
  }
  _ch398aGateCommit(gateOpts);
  _ch398aConfirm = '';
  _ch398aSelId = row.id;
  try {
    if (typeof feedAdd === 'function') {
      feedAdd('运营管理中心', '储值卡',
        '亲手给' + row.name + '办了' + step.kindName + '，花了 ' +
        _ch398aMoney(step.totalYuan) + '（单号 ' + docNo +
        '）；当时' + _ch398aSnapTxt(row) + '，一个月后回看对照。',
        '经营');
    }
  } catch (e) {}
  _ch398aMsg = '✓ ' + _ch398aDate(today) + '，给' + row.name +
    '办了' + step.kindName + '（单号 ' + docNo + '），花了 ' +
    _ch398aMoney(step.totalYuan) + '（底钱 ' +
    _ch398aMoney(step.baseYuan) + '、跑动花费 ' +
    _ch398aMoney(step.subYuan) + '）；当时' + _ch398aSnapTxt(row) + '，' +
    _ch398aDate(today + _ch398aParams.coolDays) +
    '回看当时与眼下对照。同一家店隔三十天再办下一回。';
  return {
    ok: true, docNo: docNo, kind: kind, kindName: step.kindName,
    storeId: row.id, storeName: row.name,
    phaseBefore: row.phase, ordersBefore: row.orders,
    deductYuanBefore: row.deductYuan, ratePctBefore: row.ratePct,
    dailyRevBefore: row.dailyRevYuan,
    baseYuan: step.baseYuan, subYuan: step.subYuan,
    totalYuan: step.totalYuan,
    dateTxt: _ch398aDate(today), basis: basis, msg: _ch398aMsg,
  };
}
function chain398aAct(act, arg, confirmed) {
  var kind = _ch398aKindId(act);
  if (kind) {
    var storeId = arg && typeof arg === 'object' ? arg.storeId : arg;
    return chain398aHelp(storeId, kind, confirmed === true,
      { founderConfirmed: confirmed === true });
  }
  return { ok: false, reason: 'act', msg: '这件事先不做，储值卡这串慢慢看。' };
}

/* ---------- 卡片：储值卡怎么传到账上（只看不落键） ---------- */
function _ch398aBtnStyle(disabled, active) {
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
function _ch398aHeadStyle() {
  return 'margin-top:10px;font-weight:700;color:#E8C87E;overflow-wrap:anywhere';
}
function _ch398aSubStyle() {
  return 'opacity:.82;font-size:12px;color:#D8E2DC;overflow-wrap:anywhere';
}
function _ch398aRowHtml(label, amountTxt, note) {
  return '<div style="box-sizing:border-box;display:flex;flex-wrap:wrap;' +
    'justify-content:space-between;gap:4px 12px;min-width:0;' +
    'padding:4px 0;border-top:1px solid rgba(216,178,106,.28)">' +
    '<span style="flex:1 1 160px;min-width:0;overflow-wrap:anywhere">' +
    _ch398aEsc(label) +
    (note ? ' <span style="' + _ch398aSubStyle() + '">' +
      _ch398aEsc(note) + '</span>' : '') +
    '</span><span style="flex:0 1 auto;min-width:0;text-align:right;' +
    'font-weight:700;overflow-wrap:anywhere;color:#E8C87E">' +
    _ch398aEsc(amountTxt) + '</span></div>';
}
function chain398aCardHTML() {
  var view = chain398aView();
  var html = '<div class="chain398a-card" style="' +
    'box-sizing:border-box;min-width:0;overflow-wrap:anywhere;' +
    'background:linear-gradient(165deg,rgba(20,36,44,.92),' +
    'rgba(24,42,50,.88) 58%,rgba(18,32,40,.92));' +
    'backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);' +
    'border:1px solid rgba(216,178,106,.45);' +
    'border-left:4px solid #C99A3C;border-radius:16px;' +
    'padding:12px;color:#F3EAD8">';
  html += '<div style="' + _ch398aSubStyle() + '">' +
    '总部运营把储值卡这串摆开看：储值占营收多少、储值赠送让利花多少、每单到手多少、' +
    '门店毛利还剩多少、传到集团现金多少；' +
    '哪家店储值厚，就亲手办储值活动筹备、或老客储值回访。' +
    '</div>';
  if (_ch398aMsg) {
    html += '<div role="status" style="margin:6px 0;overflow-wrap:anywhere">' +
      _ch398aEsc(_ch398aMsg) + '</div>';
  }
  html += '<div style="margin:6px 0;overflow-wrap:anywhere">' +
    _ch398aEsc(view.text) + '</div>';
  html += '<div style="' + _ch398aHeadStyle() + '">▲ 哪家店储值厚</div>';
  if (!view.rows.length) {
    html += '<div style="' + _ch398aSubStyle() + ';padding:2px 0">' +
      '门店名单暂缺，排行先空着，不编哪家储值厚。' + '</div>';
  }
  var rowsShown = (_ch398aShowAll && view.allRows) ? view.allRows : view.rows;
  if (view.allRows && view.allRows.length > view.rows.length) {
    html += '<div style="' + _ch398aSubStyle() + ';padding:2px 0">' +
      (_ch398aShowAll
        ? '门店名单上一共 ' + view.allRows.length + ' 家店，全摆出来了。'
        : '先摆最要紧的 ' + view.rows.length + ' 家店，还有 ' +
          (view.allRows.length - view.rows.length) +
          ' 家店没摆出来。') + '</div>';
    html += '<button type="button" data-ch398a-act="more" style="' +
      _ch398aBtnStyle(false, _ch398aShowAll) + '">' +
      (_ch398aShowAll ? '收起，只看最要紧的 ' + view.rows.length + ' 家店'
        : '展开全部 ' + view.allRows.length + ' 家店，挨个都能选') +
      '</button>';
  }
  rowsShown.forEach(function (r) {
    var active = r.id === view.selId;
    html += '<div style="box-sizing:border-box;min-width:0;padding:5px 0;' +
      'border-top:1px solid rgba(216,178,106,.28)">';
    html += _ch398aRowHtml(
      (r.canHelp ? '▲ ' : '● ') + r.name,
      r.phaseName + (r.eligible && r.ratePct != null
        ? ' · 储值约 ' + r.rateTxt : ''),
      [[[r.city, r.zone].filter(Boolean).join(' · '),
        r.mgr ? '店长' + r.mgr : '',
        r.orders ? '一天约 ' + r.orders + ' 单' : '',
        r.deductYuan != null && r.eligible
          ? '本月储值充值 ' + _ch398aMoney(r.deductYuan) : '']
        .filter(Boolean).join('，'),
       r.lastDay ? '上回' + r.lastTxt + '办过' +
         (r.nextTxt ? '，' + r.nextTxt + '之后再办' : '') : '',
      ].filter(Boolean).join('；'));
    html += '<button type="button" data-ch398a-act="sel|' +
      _ch398aEsc(encodeURIComponent(r.id)) +
      '" aria-pressed="' + (active ? 'true' : 'false') + '" style="' +
      _ch398aBtnStyle(false, active) + '">' +
      (active ? '● 正在看这家' : '◆ 看这家') + ' · ' +
      _ch398aEsc(r.name) + '</button>';
    html += '</div>';
  });
  if (view.sel) {
    html += '<div style="' + _ch398aHeadStyle() + '">☰ ' +
      _ch398aEsc(view.sel.name) + '这一串</div>';
    view.chain.forEach(function (s) {
      html += _ch398aRowHtml(s.label, s.value, '');
      html += '<div style="' + _ch398aSubStyle() + ';padding:2px 0">' +
        _ch398aEsc(s.text) + '</div>';
    });
  }
  view.missing.forEach(function (m) {
    html += '<div style="' + _ch398aSubStyle() + ';padding:2px 0">' +
      _ch398aEsc(m) + '</div>';
  });
  if (view.sel && view.steps) {
    var sel = view.sel;
    html += '<div style="' + _ch398aHeadStyle() + '">¥ 亲手干预 · ' +
      _ch398aEsc(sel.name) + '</div>';
    html += '<div style="margin:4px 0;overflow-wrap:anywhere">' +
      '钱从公司现金出、记在这家店名下；这一笔只记干预本身与当时储值占比，' +
      '不改总账流水与会员活动安排，不替门店记赠送，一个月后回看当时与眼下对照。' +
      '</div>';
    _ch398aKinds.forEach(function (kind) {
      var step = view.steps[kind];
      var confirming = _ch398aConfirm.indexOf(kind + ':' + sel.id + ':') === 0;
      html += '<div style="display:flex;flex-wrap:wrap;min-width:0">';
      if (confirming) {
        html += '<span style="flex:1 1 220px;min-width:0;margin:4px 0;' +
          'overflow-wrap:anywhere">真要给' + _ch398aEsc(sel.name) +
          '办' + step.kindName + '吗？一共 ' + _ch398aMoney(step.totalYuan) +
          '，钱从公司现金出。</span>';
        html += '<button type="button" data-ch398a-act="yes|' + kind + '|' +
          _ch398aEsc(encodeURIComponent(sel.id)) + '" style="' +
          _ch398aBtnStyle(false, true) + '">¥ 就这样办</button>';
        html += '<button type="button" data-ch398a-act="no" style="' +
          _ch398aBtnStyle(false, false) + '">✦ 再想想</button>';
      } else {
        html += '<button type="button" data-ch398a-act="ask|' + kind + '|' +
          _ch398aEsc(encodeURIComponent(sel.id)) + '"' +
          (step.can ? '' : ' disabled') + ' style="' +
          _ch398aBtnStyle(!step.can, false) + '">¥ ' + step.kindName +
          ' · ' + _ch398aMoney(step.totalYuan) + '</button>';
      }
      html += '</div>';
      html += '<div style="' + _ch398aSubStyle() + ';padding:2px 0">' +
        step.kindName + '，底钱 ' +
        _ch398aMoney(step.baseYuan) + '、跑动花费 ' +
        _ch398aMoney(step.subYuan) + '；' +
        _ch398aEsc(step.why) + '。</div>';
    });
  }
  html += '<div style="' + _ch398aHeadStyle() + '">☰ 一个月回看</div>';
  html += '<div style="margin:4px 0;overflow-wrap:anywhere">' +
    _ch398aEsc(view.review.text) + '</div>';
  if (view.history.length > 6) {
    html += '<div style="' + _ch398aSubStyle() + ';padding:2px 0">' +
      '流水一共 ' + view.history.length + ' 笔，先摆最近 6 笔，还有 ' +
      (view.history.length - 6) + ' 笔更早的没摆出来。</div>';
  }
  view.history.slice(0, 6).forEach(function (e) {
    html += '<div style="' + _ch398aSubStyle() + ';padding:2px 0">' +
      _ch398aEsc(e.text) + '</div>';
  });
  html += '</div>';
  return html;
}
function chain398aBind(root, rerender) {
  if (!root || !root.querySelectorAll) return;
  var done = function (m) {
    _ch398aMsg = m || '';
    if (typeof rerender === 'function') rerender();
    else if (root) { root.innerHTML = chain398aCardHTML(); chain398aBind(root); }
  };
  root.querySelectorAll('[data-ch398a-act]').forEach(function (b) {
    if (b._ch398aBound) return; /* 同一按钮绑两次会点一次办两遍 */
    b._ch398aBound = true;
    b.addEventListener('click', function () {
      var act = String(b.getAttribute('data-ch398a-act') || '');
      var parts = act.split('|');
      var r = null;
      var decode = function (v) {
        try { return decodeURIComponent(v || ''); } catch (e) { return v || ''; }
      };
      if (act === 'more') {
        _ch398aShowAll = !_ch398aShowAll;
        done('');
        return;
      } else if (parts[0] === 'sel') {
        _ch398aSelId = decode(parts[1]);
        _ch398aConfirm = '';
        done('');
        return;
      } else if (parts[0] === 'ask') {
        r = chain398aHelp(decode(parts[2]), parts[1]);
        if (!r || !r.needConfirm) _ch398aConfirm = '';
      } else if (parts[0] === 'yes') {
        r = chain398aHelp(decode(parts[2]), parts[1], true,
          { founderConfirmed: true });
        if (!r || !r.needConfirm) _ch398aConfirm = '';
      } else if (act === 'no') {
        _ch398aConfirm = '';
        done('先不办，钱还留在公司现金里，这家店储值照原样充。');
        return;
      }
      done(r && r.msg);
    });
  });
}
/* 总部总览挂载：整张卡摆到眼前，办完事重画。 */
function chain398aMount(el, rerender) {
  if (!el || typeof document === 'undefined' || !document.createElement) return false;
  var card = document.createElement('div');
  card.className = 'miniCard glass';
  card.style.marginBottom = '12px';
  card.innerHTML = '<h4>储值卡怎么传到账上</h4><div id="chain398aCardBox"></div>';
  el.appendChild(card);
  var box = card.querySelector ? card.querySelector('#chain398aCardBox') : null;
  if (!box) return false;
  var draw = function () {
    box.innerHTML = chain398aCardHTML();
    chain398aBind(box, typeof rerender === 'function' ? rerender : draw);
  };
  draw();
  return true;
}
/* ================= 储值卡怎么传到账上结束 v3.98 ================= */
