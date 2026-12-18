/* ================= 产业链怎么传到门店账上（sandbox/supply426.js）v4.26 =================
 * 产业链因果深化一步：供应商采购价涨跌、仓里损耗与冷链
 * 配送运费，一路传到每家店的出品成本占比——采购价近一个
 * 月照仓里日耗加权涨了还是跌了、本月中央厨房冷链配送运
 * 费与损耗真记多少、每家店本月食材花费约占堂食营收几
 * 成、每单食材占多少、门店毛利还剩多少、传到集团现金多
 * 少，集中锁价谈判与冷链巡检加派两头现金摆哪头，采购、
 * 中央仓、店长、总部谁连着谁，一张卡看清；老板亲手选一
 * 件办，钱真从公司现金出、留单号凭证；一个月后回看。
 *   ① 只读现账，读不到明说暂缺、不编数：采购价读城里行
 *      情价（dishInvUnitPrice，今价对三十天前价），照仓
 *      里每样食材日耗（inventory.items）加权，读不到三
 *      样以上就明说暂缺；仓储损耗与配送成本读中央厨房
 *      冷链配送流水（摘要「中央厨房冷链配送·…（运费 X
 *      + 损耗 Y）」，kitchen.js 真记），本月没记就明说
 *      暂缺、现账无此流水不估；门店出品成本认食材科目
 *      （food）与摘要写食材/进货的花费除堂食营收科目
 *      （rev_store）进账，摘要先写了别条链强词的流水归
 *      先写到的那条、本卡让行免双计（食材花费在各维保
 *      卡里只作对照、本卡是主账，不重复扣）。只看不落
 *      键、不替别家的账落键。
 *   ② 亲手干预两件选一件：集中锁价谈判或冷链巡检加
 *      派，先问一句确认了才真办，钱只从公司现金一处出
 *      （misc 科目、挂店编号）留单号 SU/SV，只记干预
 *      与办时快照，不改总账流水、不改采购安排、不替门
 *      店记食材花费。店开着门、本月营收真流水大于零就
 *      能办，没记食材花费就明说暂缺不估占比、不挡干
 *      预。本卡干预流水挂本卡编号、不进食材花费重复认。
 *   ③ 同店隔三十天再办下一回（两件合算冷却）；账暂
 *      缺、现金不够整笔不动明说为什么；大额另过既有重
 *      大事项核对。两步确认绑全快照，变价隔日样子变了
 *      拒绝重确认不扣款。
 *   ④ 一个月回看只读现账对照，只看变化不归因。
 * 状态挂 GAME.state.cross.supply426（格式仍为 1），懒种
 * 子只看不落键，旧档照常打开，开局零变化。读档清洗白名
 * 单验真同 chain424 模式。文案只写游戏世界的事，日期年
 * 月日，按钮不小于 44px。集成：拼版排在 chain424b.js
 * 之后、chain426.js 之前，加块同步改前一区块 end；总部
 * hq.js 加 supply426Box 容器调 supply426Mount；save.js
 * 登记 supply426 豁免一行（豁免表加 supply426: 1）与恢
 * 复一行（supply426Restore(_saveClone(g.cross.supply426)，
 * 旧档传 undefined）。函数名查重：supply426 / _sup426 无
 * 重名。 */
var _sup426Params = {
  coolDays: 30,           /* 同一家店隔这么久再办下一回 */
  windowDays: 30,         /* 回看对照：近一个月对再往前一个月 */
  entryCap: 60,           /* 干预记录留最近这么多笔 */
  heavyRatePct: 38,       /* 出品成本占比到这条线算出品成本占比偏厚 */
  prep: { baseYuan: 1500, revPct: 3, capYuan: 6000 },
  care: { baseYuan: 1000, revPct: 3, capYuan: 4500 },
  topRows: 8,             /* 卡上先摆最要紧的这么多家 */
};
var _sup426Kinds = ['prep', 'care'];
var _sup426KindNames = { prep: '集中锁价谈判', care: '冷链巡检加派' };
var _sup426DocPrefix = { prep: 'SU', care: 'SV' };
var _sup426PhaseNames = { heavy: '出品成本占比偏厚', paying: '出品成本在记',
  calm: '没记食材花费', closed: '没开门', missing: '出品成本账暂缺' };
var _sup426SelId = '';    /* 卡上点选的店，只存页面变量 */
var _sup426Msg = '';
var _sup426Confirm = '';  /* 先问一句时记下种类、店、金额、日子与当时样子，只记在眼前 */
var _sup426ShowAll = false; /* 排行展开全部店，只存页面变量 */

/* ---------- 小工具 ---------- */
function _sup426Esc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
  });
}
function _sup426Num(v, lo, hi, dft) {
  var n = +v;
  if (!isFinite(n)) return dft;
  return Math.max(lo, Math.min(hi, n));
}
function _sup426Round1(n) { return Math.round((+n || 0) * 10) / 10; }
function _sup426Day() {
  try {
    var d = +GAME.state.time.day;
    if (isFinite(d) && d >= 1 && d <= 100000) return Math.floor(d);
  } catch (e) {}
  try { return (typeof gDay !== 'undefined' && isFinite(+gDay)) ? Math.floor(+gDay) : 214; }
  catch (e) { return 214; }
}
/* 日历锚点：第 1 天 = 2026年5月4日（store.js 唯一来源） */
function _sup426Date(day) {
  try { if (typeof fmtDate === 'function') return fmtDate(day); } catch (e) {}
  var dt = new Date(2026, 4, 4 + (Math.floor(day) - 1));
  return dt.getFullYear() + '年' + (dt.getMonth() + 1) + '月' + dt.getDate() + '日';
}
function _sup426Ymd(day) {
  var dt = new Date(2026, 4, 4 + (Math.floor(day) - 1));
  try { if (typeof gameDate === 'function') dt = gameDate(day); } catch (e) {}
  return dt.getFullYear() + String(dt.getMonth() + 1).padStart(2, '0') +
    String(dt.getDate()).padStart(2, '0');
}
function _sup426Ym(day) {
  var dt = new Date(2026, 4, 4 + (Math.floor(day) - 1));
  try { if (typeof gameDate === 'function') dt = gameDate(day); } catch (e) {}
  return dt.getFullYear() + '-' + String(dt.getMonth() + 1).padStart(2, '0');
}
function _sup426Money(yuan) {
  var n = Math.round(+yuan || 0);
  return (n < 0 ? '-¥' : '¥') + Math.abs(n).toLocaleString('zh-CN');
}
function _sup426State() {
  try {
    return (typeof GAME !== 'undefined' && GAME && GAME.state &&
      typeof GAME.state === 'object') ? GAME.state : null;
  } catch (e) { return null; }
}
function _sup426IsObj(v) { return !!v && typeof v === 'object' && !Array.isArray(v); }
/* 账上读到的数：是有限数才认，读不到返回 null（暂缺，不编） */
function _sup426ReadNum(v, lo, hi) {
  if (typeof v !== 'number' || !isFinite(v)) return null;
  if (v < lo || v > hi) return null;
  return v;
}
function _sup426Cash() {
  var st = _sup426State();
  var c = st && st.money ? st.money.cash : null;
  return (typeof c === 'number' && isFinite(c)) ? c : null;
}
function _sup426Reject(reason, msg, extra) {
  var r = { ok: false, reason: reason, msg: msg };
  if (extra) Object.keys(extra).forEach(function (k) { r[k] = extra[k]; });
  _sup426Msg = msg;
  return r;
}
function _sup426KindId(v) {
  if (_sup426Kinds.indexOf(v) >= 0) return v;
  var hit = null;
  _sup426Kinds.forEach(function (k) {
    if (_sup426KindNames[k] === v) hit = k;
  });
  return hit;
}
function _sup426BadId(id) {
  return id == null || String(id) === '' || String(id) === '__proto__' ||
    String(id) === 'constructor' || String(id) === 'prototype' ||
    !/^[\w-]{1,64}$/.test(String(id));
}
/* 办事花费：底钱加照日营收算的跑动花费，封顶；清洗
 * 时照同一规矩重算对平。 */
function _sup426Cost(kind, dailyRevYuan) {
  var kp = _sup426Params[kind];
  var basis = Math.max(0, Math.round(+dailyRevYuan || 0));
  var sub = Math.round(basis * kp.revPct / 100 / 100) * 100;
  var total = Math.min(kp.capYuan, kp.baseYuan + sub);
  return { baseYuan: kp.baseYuan, subYuan: total - kp.baseYuan,
    totalYuan: total };
}
/* 出品成本占比偏厚到什么地步：本月食材花费占堂食营收流水百分之
 * 三以上算出品成本占比偏厚，记着出品成本但比例低一些算出品成本在记；清洗
 * 时照同一规矩对平。 */
function _sup426PhaseOf(ratePct) {
  if (ratePct == null) return 'missing';
  if (ratePct >= _sup426Params.heavyRatePct) return 'heavy';
  if (ratePct > 0) return 'paying';
  return 'calm';
}
/* 办时快照一句话：特定花费真记着就照真记摆，没单独
 * 记就明说暂缺、不编比例，只摆本月堂食营收流水。 */
function _sup426SnapTxt(row) {
  if (row && row.deductYuan != null && row.ratePct != null) {
    return '本月食材花费 ' + _sup426Money(row.deductYuan) +
      '、约占本月堂食营收流水的 ' + row.rateTxt;
  }
  return '这一项现账没单独记、暂缺不估比例，本月堂食营收流水 ' +
    _sup426Money(row ? row.monthRevYuan : null);
}
function _sup426HasState() {
  try {
    return !!(typeof GAME !== 'undefined' && GAME.state && GAME.state.cross &&
      GAME.state.cross.supply426 &&
      typeof GAME.state.cross.supply426 === 'object' &&
      !Array.isArray(GAME.state.cross.supply426));
  } catch (e) { return false; }
}
function _sup426Blank(today) {
  var stores = {};
  try { Object.setPrototypeOf(stores, null); } catch (e) {}
  return { v: 1, seq: 0, engagedDay: today, stores: stores, entries: [], agg: [] };
}
function _sup426NextSeq(st0) {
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
 * 哪一件、当时出品成本占比多少、本月食材花费多少；清洗留记
 * 录时这类先留。 */
function _sup426JournalVerified() {
  var hits = [];
  var st = _sup426State();
  var journal = st && st.money ? st.money.journal : null;
  if (!Array.isArray(journal)) return hits;
  journal.forEach(function (e) {
    if (!e || typeof e !== 'object') return;
    var memo = String(e.memo || '');
    var kind = memo.indexOf('集中锁价谈判 ') === 0 ? 'prep'
      : memo.indexOf('冷链巡检加派 ') === 0 ? 'care' : '';
    if (!kind) return;
    var m = /(?:SU|SV)-(\d{8})-(\d{3,9})(?!\d)/.exec(memo);
    if (!m) return;
    var hM = new RegExp('^' + _sup426KindNames[kind] +
      ' ([\\s\\S]+) 出品成本占比(\\d+(?:\\.\\d+)?)% 本月食材花费(\\d+)元(?: 本月营收(\\d+)元 (\\d+)笔 日营收(\\d+)元 (\\d+)单)?（单号 ' +
      m[0] + '）$').exec(memo);
    var hM2 = hM ? null : new RegExp('^' + _sup426KindNames[kind] +
      ' ([\\s\\S]+) 本月营收(\\d+)元 日营收(\\d+)元 (\\d+)单（单号 ' +
      m[0] + '）$').exec(memo);
    var biz = (e.bizRef && typeof e.bizRef === 'object' &&
      !Array.isArray(e.bizRef)) ? e.bizRef : null;
    if (!biz || biz.type !== 'supply426' || biz.id == null) return;
    hits.push({
      docNo: m[0], kind: kind,
      storeName: hM ? hM[1] : hM2 ? hM2[1] : null,
      day: Math.floor(_sup426Num(e.day, 0, 100000, 0)),
      amountYuan: Math.round(-_sup426Num(e.amountC, -10000000000000, 0, 0) / 100),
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
    if (!biz || biz.type !== 'supply426' || biz.id == null) return;
    var amt = _sup426Num(e.amountC, 0, 10000000000000, 0);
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
function _sup426JournalCovered(day) {
  var st = _sup426State();
  var money = st && _sup426IsObj(st.money) ? st.money : null;
  if (!money || !Array.isArray(money.journal)) return false;
  try {
    if (typeof LEDGER === 'undefined' || !LEDGER ||
        typeof LEDGER.post !== 'function') return false;
  } catch (e) { return false; }
  var dropped = +money.journalDroppedDay;
  return !(isFinite(dropped) && dropped >= day);
}
/* 坏档清洗：只认白名单字段。记录须种类对、店编号与店
 * 名样子对、办时确记着出品成本且出品成本占比照本月食材花费额除
 * 本月堂食营收流水对得上、出品成本样子与比例对得上、办事花
 * 费照规矩重算对平、单号样子对且单号里的日子与记录
 * 日子对得上、日子不在往后。合格记录先全筛出来再排
 * 新旧截断，前面堆多少垃圾也挤不掉真记录；重复单号
 * 在流水验真排序之后才去重，同单号优先留流水对得上
 * 的那笔。同一家店挨得比三十天还近的后到记录不留；
 * 每家店上回日子与次数由留下的记录现算，单独塞的假
 * 日子不算数。只清洗已有状态，不给旧档添格。 */
function _sup426Clean(st) {
  if (!st || typeof st !== 'object' || Array.isArray(st)) return null;
  var today = _sup426Day();
  var P = _sup426Params;
  var hits = _sup426JournalVerified();
  var entries = [];
  (Array.isArray(st.entries) ? st.entries : [])
    .forEach(function (o) {
      if (!o || typeof o !== 'object' || Array.isArray(o)) return;
      var kind = _sup426KindId(o.kind);
      if (!kind || _sup426BadId(o.storeId)) return;
      var storeName = String(o.storeName || '').trim();
      if (!storeName || storeName.length > 60 || /[<>]/.test(storeName)) return;
      var phase = String(o.phaseBefore || '');
      if (['heavy', 'paying', 'calm'].indexOf(phase) < 0) return;
      var intOf = function (v, hi) {
        var n = _sup426ReadNum(v, 0, hi);
        return n == null ? null : Math.round(n);
      };
      var deduct = intOf(o.deductYuanBefore, 100000000);
      var deductCount = intOf(o.deductCountBefore, 100000);
      var monthRev = intOf(o.monthRevYuanBefore, 100000000);
      var rateRaw = _sup426ReadNum(o.ratePctBefore, 0, 1000000000000);
      var rate = rateRaw == null ? null : _sup426Round1(rateRaw);
      if (!(monthRev > 0)) return;
      if (phase === 'calm') {
        /* 没单独记特定花费就办的：三格须同为暂缺，
         * 塞了数冒充 calm 的假记录不留。 */
        if (deduct != null || deductCount != null || rate != null) return;
      } else {
        if (!(deduct > 0) || !(deductCount > 0) ||
            rate == null || !(rate >= 0)) return;
        if (rate !== _sup426Round1(deduct / monthRev * 100)) return;
        if ((rate > 0 ? _sup426PhaseOf(rate) : 'paying') !== phase) return;
      }
      var opt = function (v, lo, hi, round1) {
        if (v == null) return null;
        var n = _sup426ReadNum(v, lo, hi);
        if (n == null) return undefined;
        return round1 ? _sup426Round1(n) : Math.round(n);
      };
      var orders = opt(o.ordersBefore, 0, 1000000, false);
      var storeRating = opt(o.storeRatingBefore, 0, 5, true);
      var health = opt(o.healthBefore, 0, 100, false);
      if (orders === undefined || storeRating === undefined ||
          health === undefined) return;
      var day = Math.round(_sup426Num(o.day, 0, 100000, 0));
      if (!(day >= 1) || day > today) return;
      var dailyRev = Math.round(_sup426Num(o.dailyRevBefore, 0, 100000000, 0));
      if (!(dailyRev > 0)) return;
      if (Math.round(_sup426Num(o.basisYuan, 0, 1e12, 0)) !== dailyRev) return;
      var cost = _sup426Cost(kind, dailyRev);
      if (Math.round(_sup426Num(o.baseYuan, 0, 1e12, 0)) !== cost.baseYuan ||
          Math.round(_sup426Num(o.subYuan, 0, 1e12, 0)) !== cost.subYuan ||
          Math.round(_sup426Num(o.totalYuan, 0, 1e12, 0)) !== cost.totalYuan) return;
      var docNo = String(o.docNo || '');
      var m = new RegExp('^' + _sup426DocPrefix[kind] + '-(\\d{8})-(\\d{3,9})$')
        .exec(docNo);
      if (!m || m[1] !== _sup426Ymd(day)) return;
      entries.push({
        id: 'supply426-' + (+m[2]), docNo: docNo, kind: kind,
        kindName: _sup426KindNames[kind],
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
  /* v4.13深查：entries 丢失但流水凭证还在时，照凭证重建记录，
   * 冷却与单号不因存档丢格失效重扣。凭证对不平的不重建。 */
  hits.forEach(function (h) {
    if (entries.some(function (e) { return e.docNo === h.docNo; })) return;
    /* v4.21审计：重建同直读校验，rate/前缀/日期/店号/monthRev 对不平不重建。 */
    if (h.refunded || _sup426BadId(h.bizId)) return;
    if (!h.storeName || h.storeName.length > 60 || /[<>]/.test(h.storeName)) return;
    if (!(h.monthRevYuan > 0) || h.monthRevYuan > 100000000) return;
    if (!(h.dailyRevYuan > 0) || h.dailyRevYuan > 100000000) return;
    var _docM421 = new RegExp('^' + _sup426DocPrefix[h.kind] +
      '-(\\d{8})-(\\d{3,9})$').exec(h.docNo);
    if (!_docM421 || _docM421[1] !== _sup426Ymd(h.day)) return;
    if (h.ratePct == null) {
      if (h.deductYuan != null || h.deductCount != null) return;
    } else if (!(h.deductYuan > 0) || h.deductYuan > 100000000 ||
        !(h.deductCount > 0) || h.deductCount > 100000 ||
        h.ratePct !== _sup426Round1(h.deductYuan / h.monthRevYuan * 100)) return;
    if (h.orders != null && !(h.orders >= 0 && h.orders <= 1000000)) return;
    if (!h.storeName || !(h.dailyRevYuan > 0) || !(h.day >= 1) ||
        h.day > today) return;
    var _cost413 = _sup426Cost(h.kind, h.dailyRevYuan);
    if (_cost413.totalYuan !== h.amountYuan) return;
    var _seq413 = +(String(h.docNo).match(/-(\d{3,9})$/) || [])[1];
    if (!(_seq413 >= 1)) return;
    var _phase413 = h.ratePct == null ? 'calm'
      : h.ratePct > 0 ? _sup426PhaseOf(h.ratePct) : 'paying';
    entries.push({
      id: 'supply426-' + _seq413, docNo: h.docNo, kind: h.kind,
      kindName: _sup426KindNames[h.kind],
      storeId: h.bizId, storeName: h.storeName,
      phaseBefore: _phase413,
      ordersBefore: h.orders, deductYuanBefore: h.deductYuan,
      deductCountBefore: h.deductCount, ratePctBefore: h.ratePct,
      monthRevYuanBefore: h.monthRevYuan,
      dailyRevBefore: h.dailyRevYuan,
      storeRatingBefore: null, healthBefore: null,
      basisYuan: h.dailyRevYuan,
      baseYuan: _cost413.baseYuan, subYuan: _cost413.subYuan,
      totalYuan: _cost413.totalYuan,
      day: h.day, basis: '', seqNo: _seq413, verified: false,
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
    e._fullScore413 = (e.storeRatingBefore != null ? 1 : 0) +
      (e.healthBefore != null ? 1 : 0) + (e.basis ? 1 : 0);
    e._full = (hitsByDoc[e.docNo] || []).some(function (h) {
      return claimOk(h, e);
    });
  });
  /* 同单号先认与流水全对平的那笔，假记录抢不走凭证 */
  entries.slice().sort(function (a, b) {
    if (a.seqNo !== b.seqNo) return a.seqNo - b.seqNo;
    if (a._full !== b._full) return a._full ? -1 : 1;
    if (a._fullScore413 !== b._fullScore413) {
      return b._fullScore413 - a._fullScore413;
    }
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
    delete e._sortKey; delete e._full; delete e._fullScore413;
  });
  entries = entries.filter(function (e) {
    if (e.verified) return true;
    /* v4.13深查：没验真的记录只在流水已滚动淘汰、真假不可区分时留；
     * 流水缺失或总账不在场时不凭未验记录占冷却。 */
    var _st413 = _sup426State();
    var _mo413 = _st413 && _sup426IsObj(_st413.money) ? _st413.money : null;
    if (!_mo413 || !Array.isArray(_mo413.journal)) return false;
    var _dr413 = +_mo413.journalDroppedDay;
    return isFinite(_dr413) && _dr413 >= e.day;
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
  var seq = Math.round(_sup426Num(st.seq, 0, 999999999, 0));
  hits.forEach(function (h) {
    var _hs413 = +(String(h.docNo).match(/-(\d{3,9})$/) || [])[1];
    if (_hs413 >= 1) seq = Math.max(seq, _hs413);
  });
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
  var _st425 = _sup426State();
  var _mo425 = _st425 && _sup426IsObj(_st425.money) ? _st425.money : null;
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
      Math.round(_sup426Num(st.engagedDay, 0, 100000, 0))),
    stores: storeRecs, entries: entries, agg: _agg425,
  };
}
/* 只看不写回：清洗只在手里算一份，状态原格一字不动，
 * 看卡、看链条、选店都不改存档里的样子。 */
function _sup426Peek() {
  if (!_sup426HasState()) return null;
  try { return _sup426Clean(GAME.state.cross.supply426); }
  catch (e) { return null; }
}
function _sup426Ensure() {
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return null;
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object' ||
      Array.isArray(GAME.state.cross)) {
    GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  if (!_sup426HasState()) GAME.state.cross.supply426 = _sup426Blank(_sup426Day());
  var clean = _sup426Peek();
  if (clean) GAME.state.cross.supply426 = clean;
  return clean;
}
/* 读档后以存档为准：传存档里的 supply426，旧档传
 * undefined 删掉残留，不串档。 */
function supply426Restore(saved) {
  if (arguments.length === 0) return _sup426Peek();
  _sup426Msg = ''; _sup426Confirm = ''; _sup426SelId = '';
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return null;
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object' ||
      Array.isArray(GAME.state.cross)) {
    GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  if (saved && typeof saved === 'object' && !Array.isArray(saved)) {
    GAME.state.cross.supply426 =
      _sup426Clean(JSON.parse(JSON.stringify(saved)));
  } else {
    delete GAME.state.cross.supply426;
  }
  return _sup426Peek();
}

/* ---------- 读现账（只读，不落键、不替别家的账落键） ---------- */
/* 公司本月利润：守卫读成本那张卡的公司口径，读不到明
 * 说暂缺，不编利润。 */
function _sup426CompanyProfit() {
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
/* 本月食材花费与堂食营收：只窥视总账原格里挂店号的
 * 流水。食材花费认食材科目（food）与摘要写食材/进货
 * 的花费，摘要先写了别条链强词的让行免双计；堂食营
 * 收认门店营收科目进账，退款照净额冲减。本卡亲手办
 * 的钱挂本卡编号，不在这里重复认。流水不在场返回
 * null 明说暂缺；没认到食材花费就是没记，不摆零。出
 * 品成本占比在行里拿食材花费除堂食营收流水现算。 */
function _sup426JournalBook(today) {
  var state = _sup426State();
  var journal = state && _sup426IsObj(state.money) ? state.money.journal : null;
  if (!Array.isArray(journal)) return null;
  var ym = _sup426Ym(today);
  var byStore = Object.create(null);
  var _trunc425 = journal.length > 20000;
  var _over425 = false;
  var chainWord = /(打包|餐盒|团餐|宴会预订|停车|招牌|灯箱|门头|儿童餐|赠品|亲子|保洁|清洁外包|保温箱|送餐箱|保温袋|绿植|盆栽|团购|扣点|半成品|预制菜|午市|储值|员工餐|退菜|重做|返工|等位|排队|叫号|骑手|消防|灭火器|工服|洗涤|洗消|消毒|餐具|碗碟|破损更换|油烟|净化器|烟道清洗|空调|制冷(?!压缩机)|加氟|刀具|磨刀|菜刀|净水|滤芯|直饮水|灭蝇|捕蝇|粘蝇|制冰|冰机|热水器|热泵|收银机|收银台|蒸箱|蒸柜|点餐屏|自助点餐机|烤箱|烤炉|洗碗机|洗碗设备|叫号屏|排号屏|排烟风机|排风机|音响|音箱|冰柜|监控摄像头|摄像头|后厨切片机|切片机|门禁系统|门禁|后厨燃气灶|燃气灶|小票打印机|小票机|取餐柜|蒸饭柜|自助结账机|结账机|电炸炉|炸炉|咖啡机|和面机|压面机|冷藏展示柜|展示柜|绞肉机|肉馅机|高峰加派|工位疏通|商圈价格应对|新店选址复核|集中锁价|冷链巡检|境外律师架构评估|VIE协议合规审查|搅拌机|拌馅机|挂单试探|请做市商报价|夜宵|宿舍)/;
  journal.slice(0, 20000).forEach(function (e) {
    if (!_sup426IsObj(e) || !_sup426IsObj(e.bizRef) ||
        e.bizRef.type !== 'store' || e.bizRef.id == null) return;
    if (typeof e.day !== 'number' || !isFinite(e.day) || e.day < 1 ||
        e.day > today) return;
    var amtC = _sup426ReadNum(e.amountC, -20000000000, 20000000000);
    if (amtC == null) {
      if (typeof e.amountC === 'number' && isFinite(e.amountC) &&
          Math.abs(e.amountC) > 20000000000 &&
          _sup426Ym(e.day) === ym) _over425 = true;
      return;
    }
    if (amtC === 0) return;
    var memo = String(e.memo || '');
    var _rev421 = e.acct === 'rev_store';
    /* 食材花费主账：食材科目或摘要写食材/进货；摘要先写了
     * 别条链强词的归先写到的那条，本卡让行免双计。 */
    var foodAt = memo.search(/(食材|进货)/);
    var isFood = (e.acct === 'food' || foodAt >= 0);
    if (isFood) {
      var cwAt = memo.search(chainWord);
      if (cwAt >= 0 && (foodAt < 0 || cwAt < foodAt)) isFood = false;
    }
    var isRefundWord = /(退款|退回|退货|赔付|退费|冲回|冲销|冲减|红冲)/.test(memo);
    var isRefund = amtC > 0 && isFood && isRefundWord;
    var key = String(e.bizRef.id);
    var rec = byStore[key] || (byStore[key] = {
      deductYuan: 0, deductCount: 0, monthRevYuan: 0, revCount: 0,
      foodYuan: 0, foodCount: 0,
      refundYuan: 0, refundCount: 0, lastRefundDay: 0 });
    if (isRefund && Math.floor(e.day) > rec.lastRefundDay) {
      rec.lastRefundDay = Math.floor(e.day);
    }
    if (_sup426Ym(e.day) !== ym) return;
    var _rw425 = /(退款|退回|退货|退订|赔付|退费|冲回|冲销|冲减|红冲)/.test(memo) ||
      e.acct === 'refund';
    var _amt425 = Math.max(1, Math.round(Math.abs(amtC) / 100));
    if (!_rev421 && isFood) {
      if (amtC < 0 && !_rw425) { rec.deductYuan += _amt425; rec.deductCount++; }
    }
    if (amtC < 0 && _rw425 &&
        (e.acct === 'rev_store' ||
          (e.acct === 'refund' && !isFood))) {
      rec.monthRevYuan -= Math.round(-amtC / 100);
    }
    if (amtC > 0 && e.acct === 'rev_store' && !_rw425) {
      rec.monthRevYuan += Math.round(amtC / 100);
      rec.revCount++;
    }
    if (isRefund || (amtC > 0 && !_rev421 && isFood && _rw425)) {
      rec.refundYuan += _amt425;
      rec.refundCount++;
    }
  });
  var droppedDay = state && _sup426IsObj(state.money)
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
/* 采购价波动：仓里每样食材今价对三十天前价，照日耗加
 * 权；行情价读不到或不足三样明说暂缺，不编涨跌。 */
function _sup426PriceSwing(today) {
  var st = _sup426State();
  var items = st && st.inventory ? st.inventory.items : null;
  if (!Array.isArray(items)) return null;
  try {
    if (typeof dishInvUnitPrice !== 'function') return null;
  } catch (e) { return null; }
  var base = 0, now = 0, count = 0, topName = '', topPct = null;
  var seen = Object.create(null);
  items.slice(0, 500).forEach(function (row) {
    var name = '', daily = null;
    if (Array.isArray(row)) {
      name = String(row[0] || '');
      var dm = String(row[2] == null ? '' : row[2]).match(/[\d,]+(?:\.\d+)?/);
      daily = dm ? +dm[0].replace(/,/g, '') : null;
    } else if (row && typeof row === 'object') {
      name = String(row.name || '');
      daily = (typeof row.daily === 'number' && isFinite(row.daily))
        ? row.daily : null;
    }
    if (!name || seen[name] || !(daily > 0) || daily > 100000) return;
    seen[name] = true;
    try {
      if (typeof dishInvHasMarket === 'function' && !dishInvHasMarket(name)) return;
    } catch (e) { return; }
    var p0 = 0, p1 = 0;
    try {
      p0 = +dishInvUnitPrice(name, Math.max(1, today - 30));
      p1 = +dishInvUnitPrice(name, today);
    } catch (e) { return; }
    if (!(p0 > 0) || !(p1 > 0) || p0 > 100000 || p1 > 100000) return;
    base += daily * p0; now += daily * p1; count++;
    var pct = (p1 - p0) / p0 * 100;
    if (topPct == null || pct > topPct) { topPct = pct; topName = name; }
  });
  if (count < 3 || !(base > 0)) return null;
  return { pct: _sup426Round1((now - base) / base * 100), count: count,
    topName: topName.slice(0, 30),
    topPct: topPct == null ? null : _sup426Round1(topPct) };
}
/* 仓储损耗与配送成本：本月中央厨房冷链配送流水真记的
 * 运费与损耗；没记明说暂缺，不估。 */
function _sup426ColdChain(today) {
  var st = _sup426State();
  var journal = st && _sup426IsObj(st.money) ? st.money.journal : null;
  if (!Array.isArray(journal)) return null;
  var ym = _sup426Ym(today);
  var freight = 0, waste = 0, count = 0;
  journal.slice(0, 20000).forEach(function (e) {
    if (!_sup426IsObj(e) || typeof e.day !== 'number' ||
        !isFinite(e.day) || e.day < 1 || e.day > today) return;
    if (_sup426Ym(e.day) !== ym) return;
    if (!(+e.amountC < 0)) return;
    var m = /^中央厨房冷链配送·.*（运费 (\d+) \+ 损耗 (\d+)）$/
      .exec(String(e.memo || ''));
    if (!m) return;
    freight += Math.min(100000000, +m[1]);
    waste += Math.min(100000000, +m[2]);
    count++;
  });
  if (!count) return null;
  var _dropCC = +st.money.journalDroppedDay;
  var _dtCC = new Date(2026, 4, 4 + (Math.floor(today) - 1));
  try { if (typeof gameDate === 'function') _dtCC = gameDate(today); } catch (e) {}
  var _msCC = Math.round((new Date(_dtCC.getFullYear(), _dtCC.getMonth(), 1) -
    new Date(2026, 4, 4)) / 86400000) + 1;
  return { freightYuan: freight, wasteYuan: waste, count: count,
    incomplete: isFinite(_dropCC) && _dropCC >= _msCC,
    wastePct: freight + waste > 0
      ? _sup426Round1(waste / (freight + waste) * 100) : null };
}

function _sup426Row(s, today, jb) {
  var ld = _sup426IsObj(s.lastDay) ? s.lastDay : {};
  var lastRev = _sup426ReadNum(ld.revenue, 0, 100000000);
  var todayRev = _sup426ReadNum(s.revenue, 0, 100000000);
  var dailyRev = lastRev > 0 ? Math.round(lastRev)
    : todayRev > 0 ? Math.round(todayRev) : null;
  var dailyRevSrc = lastRev > 0 ? '昨日结算' : todayRev > 0 ? '今日' : '';
  var ordersRaw = lastRev > 0 ? _sup426ReadNum(ld.orders, 0, 1000000)
    : _sup426ReadNum(s.todayCust, 0, 1000000);
  var orders = ordersRaw > 0 ? Math.round(ordersRaw) : null;
  var netRaw = lastRev > 0
    ? _sup426ReadNum(ld.netProfit, -100000000, 100000000) : null;
  var netProfit = netRaw == null ? null : Math.round(netRaw);
  var open = !s.status || s.status === '营业中';
  var rec = jb ? jb.byStore[String(s.id)] || null : null;
  var deductYuan = jb && rec && rec.deductCount > 0 &&
    rec.deductYuan > 0 ? rec.deductYuan : null;
  var deductCount = jb && rec && rec.deductCount > 0 &&
    rec.deductYuan > 0 ? rec.deductCount : null;
  var monthRevYuan = jb && rec && rec.revCount > 0 ? rec.monthRevYuan : null;
  var foodYuan = jb && rec && rec.foodCount > 0 &&
    rec.foodYuan > 0 ? rec.foodYuan : null;
  var refundYuan = jb && rec && rec.refundCount > 0 ? rec.refundYuan : null;
  var refundCount = jb && rec && rec.refundCount > 0 ? rec.refundCount : null;
  var lastRefundDay = jb && rec && rec.lastRefundDay > 0
    ? rec.lastRefundDay : null;
  var ratePct = deductYuan != null && monthRevYuan > 0
    ? _sup426Round1(deductYuan / monthRevYuan * 100) : null;
  if (ratePct != null && !(ratePct >= 0)) ratePct = null;
  var phase = !open ? 'closed'
    : !jb ? 'missing'
    : !(monthRevYuan > 0) ? 'missing'
    : deductYuan != null && ratePct == null ? 'missing'
    : deductYuan == null ? 'calm'
    : ratePct > 0 ? _sup426PhaseOf(ratePct) : 'paying';
  /* v4.17深查:账本滚动淘汰只降级展示(见下方说明),不封死干预 */
  var rawName = String(s.name || '').trim().slice(0, 60);
  var storeRating0 = _sup426ReadNum(s.rating, 0, 5);
  var health0 = _sup426ReadNum(s.health, 0, 100);
  var seats0 = _sup426ReadNum(s.seats, 0, 10000);
  /* 日营收没单独记、但本月营收流水真记着：照本月
   * 营收摊到每天估算明说，办事花费照这个数算，
   * 不因日营收一格暂缺把干预挡死。 */
  if (dailyRev == null && open && monthRevYuan > 0) {
    var _dt414 = new Date(2026, 4, 4 + (Math.floor(today) - 1));
    try {
      if (typeof gameDate === 'function') _dt414 = gameDate(today);
    } catch (e) {}
    dailyRev = Math.max(1,
      Math.round(monthRevYuan / Math.max(1, _dt414.getDate())));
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
    phase: phase, phaseName: _sup426PhaseNames[phase],
    eligible: phase === 'heavy' || phase === 'paying',
    canHelp: phase === 'calm' ||
      (!(jb && jb.incomplete) && (phase === 'heavy' || phase === 'paying')),
    seats: seats0 > 0 ? Math.floor(seats0) : null,
    staff: (function () { var n = _sup426ReadNum(s.staff, 0, 100000); return n > 0 ? Math.round(n) : null; })(),
    deductYuan: open ? deductYuan : null,
    deductCount: open ? deductCount : null,
    ratePct: open ? ratePct : null,
    rateTxt: !open || ratePct == null ? '' : ratePct > 0 ? ratePct + '%' : '<0.1%',
    monthRevYuan: open ? monthRevYuan : null,
    foodYuan: open ? foodYuan : null,
    deductFoodPct: deductYuan != null && foodYuan > 0
      ? _sup426Round1(deductYuan / foodYuan * 100) : null,
    foodDeductPct: foodYuan != null && deductYuan > 0
      ? _sup426Round1(foodYuan / deductYuan * 100) : null,
    foodCountNote: jb && rec && rec.foodCount > 0
      ? rec.foodCount + ' 笔流水' : '笔数暂缺',
    revCountNote: jb && rec && rec.revCount > 0
      ? rec.revCount + ' 笔流水' : '笔数暂缺',
    refundYuan: open ? refundYuan : null,
    refundCount: open ? refundCount : null,
    lastRefundDay: open ? lastRefundDay : null,
    lastRefundTxt: open && lastRefundDay ? _sup426Date(lastRefundDay) : '',
    refundGapDays: open && lastRefundDay ? today - lastRefundDay : null,
    dailyRevYuan: dailyRev, dailyRevSrc: dailyRevSrc,
    orders: orders,
    ticketYuan: ticketYuan,
    perOrderDeductYuan: perOrderDeduct,
    perOrderNetYuan: perOrderDeduct != null
      ? ticketYuan - perOrderDeduct : null,
    netProfitYuan: netProfit,
    marginPct: netProfit != null && dailyRev > 0
      ? _sup426Round1(netProfit / dailyRev * 100) : null,
    storeRating: storeRating0 == null ? null : _sup426Round1(storeRating0),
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
    row.missing.push('本月堂食营收流水' +
      (monthRevYuan != null && monthRevYuan <= 0
        ? '（退款冲减后不为正）' : ''));
  }
  if (open && jb && deductYuan == null) row.missing.push('食材花费（现账没单独记）');
  if (dailyRev == null) row.missing.push('日营收');
  return row;
}
function _sup426Book(today, st) {
  var state = _sup426State();
  var list = state && _sup426IsObj(state.stores) &&
    Array.isArray(state.stores.list) ? state.stores.list : null;
  var book = { known: false, rows: [], storeCount: null,
    openCount: null, heavyCount: 0, payingCount: 0,
    deductTotal: null, monthRevTotal: null,
    jb: null, missing: [] };
  if (!list) {
    book.missing = ['门店名单', '总账流水', '日营收'];
    return book;
  }
  var jb = _sup426JournalBook(today);
  book.jb = jb;
  book.listTruncated = list.length > 1000;
  var seen = Object.create(null);
  var deductSum = 0, monthRevSum = 0, anyDeduct = false;
  list.slice(0, 1000).forEach(function (s) {
    if (!_sup426IsObj(s) || _sup426BadId(s.id)) return;
    var key = String(s.id);
    if (seen[key]) return;
    seen[key] = true;
    var row = _sup426Row(s, today, jb);
    var rec = st && st.stores ? st.stores[key] : null;
    if (rec) {
      row.helpCount = rec.count;
      row.lastDay = rec.lastDay;
      row.lastTxt = rec.lastDay ? _sup426Date(rec.lastDay) : '';
      row.nextDay = rec.lastDay ? rec.lastDay + _sup426Params.coolDays : 0;
      row.nextTxt = row.nextDay > today ? _sup426Date(row.nextDay) : '';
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
function _sup426Step(row, kind, today, cash) {
  var cost = row && row.dailyRevYuan > 0
    ? _sup426Cost(kind, row.dailyRevYuan)
    : { baseYuan: _sup426Params[kind].baseYuan, subYuan: 0, totalYuan: 0 };
  var why = '';
  if (!row) why = '没认出这是哪家店';
  else if (_sup426BadId(row.id) || !row.nameOk) {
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
      ? '本月堂食营收流水多得和眼下的账对不上'
      : '本月食材花费多得和眼下的账对不上') +
      '，先把总账流水核细了再办，免得闭着眼睛花钱';
  } else if (row.nextDay > today) {
    why = '上回' + row.lastTxt + '刚给这家店办过，' +
      row.nextTxt + '之后再办下一回';
  } else if (cash == null) why = '公司现金的账还没对上，先不办';
  else if (cash < cost.totalYuan) {
    why = '这一回要花 ' + _sup426Money(cost.totalYuan) +
      '，公司现金只有 ' + _sup426Money(cash) + '，还差 ' +
      _sup426Money(cost.totalYuan - cash);
  }
  return {
    kind: kind, kindName: _sup426KindNames[kind],
    baseYuan: cost.baseYuan, subYuan: cost.subYuan,
    totalYuan: cost.totalYuan,
    basisYuan: row ? row.dailyRevYuan : null,
    can: !why, why: why || '现在就可以办',
  };
}
function _sup426Chain(row, group) {
  var steps = [];
  if (!row) return steps;
  var mgrTxt = row.mgr ? '店长' + row.mgr : '这家店的店长';
  var place = [row.city, row.zone].filter(Boolean).join(' · ');
  var sup = (group && group.supply426) || {};
  var ps = sup.priceSwing || null, cc = sup.coldChain || null;
  var t1 = ps
    ? '仓里常备的 ' + ps.count + ' 样食材，采购价照日耗加权，近一个月' +
      (ps.pct > 0 ? '涨了约 ' + ps.pct + '%' : ps.pct < 0
        ? '跌了约 ' + Math.abs(ps.pct) + '%' : '大体没动') +
      (ps.topName && ps.topPct > 0
        ? '，涨得最凶的是' + ps.topName + '、约 ' + ps.topPct + '%' : '') +
      '。采购价先动，仓里这批货的进价跟着动，再往后才是每家店出品成本厚不厚。'
    : '采购价近一个月涨了还是跌了，暂缺：仓里食材日耗或行情价没记全，不编涨跌。这一环读到了，这里就摆出来。';
  steps.push({ key: 'price', label: '一、供应商采购价波动', known: !!ps,
    value: ps ? (ps.pct > 0 ? '涨约 ' + ps.pct + '%'
      : ps.pct < 0 ? '跌约 ' + Math.abs(ps.pct) + '%' : '大体没动') : '暂缺',
    text: t1 });
  var t2 = cc
    ? '本月中央厨房冷链配送真记 ' + cc.count + ' 笔，运费 ' +
      _sup426Money(cc.freightYuan) + '、路上仓里损耗 ' +
      _sup426Money(cc.wasteYuan) +
      (cc.wastePct != null ? '，损耗约占这两截的 ' + cc.wastePct + '%' : '') +
      '。货在仓里放得越久、车跑得越远，这两截越厚，最后都摊进每家店的出品成本里。'
    : '本月仓储损耗与冷链配送运费暂缺：现账没记中央厨房冷链配送流水，不估运费不估损耗。配送真记进账，这里就摆得出。';
  steps.push({ key: 'cold', label: '二、仓储损耗与配送成本', known: !!cc,
    value: cc ? '运费 ' + _sup426Money(cc.freightYuan) +
      ' · 损耗 ' + _sup426Money(cc.wasteYuan) : '暂缺', text: t2 });
  var t3, v3;
  if (row.phase === 'closed') {
    t3 = row.name + '眼下' + row.status + '，没开门迎客，出品成本这串眼下传不到这家店账上；重新开门了这里就会摆出来。';
    v3 = '没开门';
  } else if (row.phase === 'missing') {
    t3 = row.name + (place ? '在' + place : '') + '，出品成本账暂缺：' +
      row.missing.join('、') + '有一格没记上。食材花费或堂食营收哪一头没记清就不估占比。';
    v3 = '暂缺';
  } else if (!row.eligible) {
    t3 = row.name + (place ? '在' + place : '') + '，本月总账里没记食材花费。采购价与配送那两截传没传到这家店，现账没记，明说暂缺，不估占比。';
    v3 = '没记食材花费';
  } else {
    t3 = row.name + (place ? '在' + place : '') + '，本月食材花费 ' +
      _sup426Money(row.deductYuan) + '（' + row.deductCount + ' 笔流水），本月堂食营收流水 ' +
      _sup426Money(row.monthRevYuan) + '，出品成本约占堂食营收的 ' + row.rateTxt +
      '。这个占比是拿本月真记的食材花费除堂食营收流水现算的' +
      (row.refundYuan != null ? '，本月食材退款 ' + _sup426Money(row.refundYuan) + ' 已照净额冲减' : '') +
      '。采购价涨、损耗厚、配送远，最后都落到这个占比上。';
    v3 = '出品成本约 ' + row.rateTxt;
  }
  steps.push({ key: 'rate', label: '三、门店出品成本占比', known: row.eligible,
    value: v3, text: t3 });
  var t4;
  if (!row.eligible) {
    t4 = row.phase === 'closed' ? row.name + '没开门，每单食材占多少这截眼下用不上。'
      : row.name + '没记食材花费或占比暂缺，每单里食材占多少暂缺，不估。';
  } else if (row.ticketYuan == null) {
    t4 = '出品成本约占营收 ' + row.rateTxt + '，但日营收或单量暂缺，每单到手多少先算不了，不编客单。';
  } else {
    t4 = row.name + '日营收约 ' + _sup426Money(row.dailyRevYuan) + '（' + row.dailyRevSrc +
      '）、一天约 ' + row.orders + ' 单，客单约 ' + _sup426Money(row.ticketYuan) +
      '。照本月出品成本占比约 ' + row.rateTxt + ' 摊算估算明说：每单里食材约占 ' +
      _sup426Money(row.perOrderDeductYuan) + '，其余约 ' +
      _sup426Money(row.perOrderNetYuan) + ' 是人工房租那些的。客单未必跟采购价同涨同落，这截只摆在一起看，不把客单变化都算到采购头上。';
  }
  steps.push({ key: 'ticket', label: '四、每单食材占多少',
    known: row.eligible && row.perOrderDeductYuan != null,
    value: row.eligible && row.perOrderDeductYuan != null
      ? '每单食材约占 ' + _sup426Money(row.perOrderDeductYuan) : '暂缺', text: t4 });
  var t5;
  if (!row.eligible) {
    t5 = row.name + '没记食材花费，出品成本这截还剩多少毛利暂缺，不编。' +
      (row.marginPct != null ? '昨日净利约 ' + _sup426Money(row.netProfitYuan) + '、约占日营收的 ' + row.marginPct + '%，先看这一截。' : '');
  } else {
    t5 = '本月食材花费 ' + _sup426Money(row.deductYuan) + '、出品成本约 ' + row.rateTxt + '。' +
      (row.marginPct != null ? '昨日净利约 ' + _sup426Money(row.netProfitYuan) + '、约占日营收的 ' + row.marginPct + '%。' : '昨日净利暂缺，门店毛利还剩多少先算不了，不编。') +
      '食材花费已在总账那条路算过，这里只摆出来看，不重复算。';
  }
  steps.push({ key: 'margin', label: '五、门店毛利还剩多少', known: row.eligible,
    value: row.eligible && row.ratePct != null ? '出品成本约 ' + row.rateTxt : '暂缺', text: t5 });
  var t6;
  if (row.phase === 'missing' || row.phase === 'closed') {
    t6 = row.name + '产业链这串眼下摆不全，传到账上多少先算不了；公司现金眼下 ' +
      (group.cashYuan == null ? '暂缺' : _sup426Money(group.cashYuan)) + '。';
  } else if (!row.eligible) {
    t6 = row.name + '没记食材花费，这串眼下不往账上传；公司现金眼下 ' +
      (group.cashYuan == null ? '暂缺' : _sup426Money(group.cashYuan)) +
      (group.companyProfit ? '，' + (group.companyProfit.ymTxt || '本月') + '公司利润约 ' + _sup426Money(group.companyProfit.profitYuan) : '，公司本月利润暂缺') + '。';
  } else {
    t6 = row.name + '本月食材花费 ' + _sup426Money(row.deductYuan) + '、约占本月堂食营收流水的 ' + row.rateTxt +
      (group.heavyCount || group.payingCount ? '；眼下出品成本占比偏厚的店 ' + group.heavyCount + ' 家、出品成本在记的 ' + group.payingCount + ' 家，这几家本月食材花费一共 ' + _sup426Money(group.deductTotal || 0) + '、本月堂食营收流水一共 ' + _sup426Money(group.monthRevTotal || 0) : '') +
      '。公司现金眼下 ' + (group.cashYuan == null ? '暂缺' : _sup426Money(group.cashYuan)) +
      (group.companyProfit ? '，' + (group.companyProfit.ymTxt || '本月') + '公司利润约 ' + _sup426Money(group.companyProfit.profitYuan) : '，公司本月利润暂缺') +
      '。采购价与损耗先动的是出品成本占比，跟着动的是毛利，最后才动集团现金；没记食材花费的店不跟着一起变。';
  }
  steps.push({ key: 'money', label: '六、传到集团现金', known: row.eligible || row.phase === 'calm',
    value: row.ratePct != null && row.eligible ? '出品成本约 ' + row.rateTxt : '暂缺', text: t6 });
  var c1 = row.dailyRevYuan > 0 ? _sup426Cost('prep', row.dailyRevYuan).totalYuan : null;
  var c2 = row.dailyRevYuan > 0 ? _sup426Cost('care', row.dailyRevYuan).totalYuan : null;
  var t7;
  if (row.phase === 'calm' && c1 != null) {
    t7 = _sup426KindNames.prep + '眼下要花 ' + _sup426Money(c1) + '，' + _sup426KindNames.care + '花 ' + _sup426Money(c2) + '；食材花费现账没单独记、暂缺不估占比，店开着、本月堂食营收流水 ' + _sup426Money(row.monthRevYuan) + ' 真记着。什么都不办就照原样走。';
  } else if (c1 == null || row.phase === 'missing' || row.phase === 'closed') {
    t7 = '日营收暂缺或这家店出品成本账暂缺，集中锁价谈判与冷链巡检加派哪头划算先算不了；现金先留在公司账上，等账记进来再比。';
  } else {
    t7 = '集中锁价谈判眼下要花 ' + _sup426Money(c1) + '，现金先出去这一截，换的是跟供应商把这家店常用料的价谈定一阵、采购价再涨也不慌；冷链巡检加派花 ' +
      _sup426Money(c2) + '，便宜些，把仓里温度、车上损耗挨个巡一遍补好，货少坏一些。什么都不办，采购价与损耗照原样走，约 ' +
      row.rateTxt + ' 的势头靠门店自己接；集中锁价谈判跟一天营收比约是 ' +
      _sup426Round1(c1 / Math.max(1, row.dailyRevYuan) * 100) +
      '%。哪头划算，看是采购价涨得凶、还是损耗配送厚，现金眼下紧不紧。真采购、真记食材花费仍走供应链那条路，这一笔不重复算。';
  }
  steps.push({ key: 'opportunity', label: '七、锁价谈判还是冷链巡检', known: c1 != null && row.canHelp,
    value: row.ratePct != null && row.eligible ? '出品成本约 ' + row.rateTxt : '暂缺', text: t7 });
  steps.push({ key: 'people', label: '八、谁和谁连着', known: true, value: row.name,
    text: '采购谈价谈得住不住，先决定进价厚不厚；中央仓管得细不细、冷链车跑得稳不稳，先决定损耗与运费厚不厚；' + mgrTxt +
      '盯着后厨用料与备货，先决定这家店出品成本占比压不压得住；总部算清哪家店适合集中锁价谈判、哪家适合冷链巡检加派，别让每家店都硬扛。产业链先动的是出品成本占比，跟着动的是毛利，再往后才是集团现金；拖着不理，采购价越涨、损耗越厚，毛利一截截被吃掉。' });
  return steps;
}

function _sup426EntryView(e, rowById, today) {
  var row = rowById[e.storeId] || null;
  var dueDay = e.day + _sup426Params.windowDays;
  var cmp = function (label, before, now) {
    if (before == null && now == null) {
      return label + '办时暂缺、眼下暂缺';
    }
    return label + '办时' + (before == null ? '暂缺' : before) +
      '、眼下' + (now == null ? '暂缺' : now);
  };
  var parts = [
    cmp('出品成本样子', _sup426PhaseNames[e.phaseBefore],
      row ? row.phaseName : null),
    cmp('出品成本占比', e.ratePctBefore == null ? null : (e.ratePctBefore == null ? '暂缺' : e.ratePctBefore > 0 ? e.ratePctBefore + '%' : '<0.1%'),
      row && row.ratePct != null && row.eligible
        ? row.rateTxt : null),
    cmp('本月食材花费', e.deductYuanBefore == null ? null : _sup426Money(e.deductYuanBefore),
      row && row.deductYuan != null ? _sup426Money(row.deductYuan) : null),
    cmp('本月堂食营收流水', _sup426Money(e.monthRevYuanBefore),
      row && row.monthRevYuan != null
        ? _sup426Money(row.monthRevYuan) : null),
    cmp('日营收', _sup426Money(e.dailyRevBefore),
      row && row.dailyRevYuan != null
        ? _sup426Money(row.dailyRevYuan) : null),
  ].filter(Boolean);
  var text = _sup426Date(e.day) + '给' + e.storeName + '办了' + e.kindName +
    '（单号 ' + e.docNo + '），花了' +
    _sup426Money(e.totalYuan) + '；' + parts.join('；') +
    (!row ? '。这家店眼下不在门店名单上，变化先对照不了。'
      : today >= dueDay
        ? '。已经满一个月，变化只对照，不都算到这一笔头上。'
        : '。还没满一个月，' + _sup426Date(dueDay) + '再回看，变化只对照。');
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
    totalYuan: e.totalYuan, day: e.day, dateTxt: _sup426Date(e.day),
    dueTxt: _sup426Date(dueDay), due: today >= dueDay,
    text: text,
  };
}
function _sup426Review(st, rowById, today) {
  var P = _sup426Params;
  var history = st ? st.entries.map(function (e) {
    return _sup426EntryView(e, rowById, today);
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
      _sup426Money(recent.totalYuan) + '；再往前一个月办过' +
      earlier.count + '回，共花' + _sup426Money(earlier.totalYuan) +
      '。每回办时出品成本占比多少、本月食材花费多少、本月堂食营收流水多少，' +
      '眼下各是多少，都在下面对照。'
    : '近一个月还没亲手给哪家店办集中锁价谈判或冷链巡检加派' +
      (earlier.count
        ? '；再往前一个月办过' + earlier.count + '回，共花' +
          _sup426Money(earlier.totalYuan) + '。'
        : '；哪家店出品成本占比偏厚，就亲手办一回，一个月后回看。');
  return { recent: recent, earlier: earlier, text: text, history: history };
}

/* ---------- 只读现状 ---------- */
function supply426View(selId) {
  var P = _sup426Params;
  var today = _sup426Day();
  var cash = _sup426Cash();
  var st = _sup426Peek();
  var book = _sup426Book(today, st);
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
    companyProfit: _sup426CompanyProfit(),
    supply426: { priceSwing: _sup426PriceSwing(today),
      coldChain: _sup426ColdChain(today) },
  };
  var want = selId != null && selId !== '' ? String(selId) : _sup426SelId;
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
    missing.push('门店名单暂缺，哪家店出品成本占比偏厚先看不了，不编食材花费。');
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
  if (!group.supply426.priceSwing) missing.push('采购价波动暂缺：仓里食材日耗或行情价没记全，不编涨跌。');
  if (!group.supply426.coldChain) missing.push('本月仓储损耗与冷链配送运费暂缺：现账没记中央厨房冷链配送流水，不估。');
  var review = _sup426Review(st, rowById, today);
  var text;
  if (!book.rows.length) {
    text = '门店名单还没对上，产业链这串先看不了，不编比例、不编食材花费。';
  } else {
    text = '门店名单上 ' + book.storeCount + ' 家店，出品成本占比偏厚的 ' +
      book.heavyCount + ' 家、出品成本在记的 ' + book.payingCount + ' 家' +
      (book.deductTotal != null
        ? '，这几家本月食材花费一共 ' + _sup426Money(book.deductTotal) +
          '、本月堂食营收流水一共 ' + _sup426Money(book.monthRevTotal) : '') +
      '。眼下看的是' + sel.name + '（' + sel.phaseName + '）' +
      (sel.eligible && sel.ratePct != null
        ? '，本月食材花费 ' + _sup426Money(sel.deductYuan) +
          '、约占本月堂食营收流水的 ' + sel.rateTxt
        : '') +
      '。' + (cash == null ? '' : '公司现金眼下 ' + _sup426Money(cash) + '。');
  }
  return {
    known: book.rows.length > 0, day: today, dateTxt: _sup426Date(today),
    cashYuan: cash, group: group,
    rows: book.rows.slice(0, P.topRows), allRows: book.rows,
    selId: sel ? sel.id : '', sel: sel,
    chain: sel ? _sup426Chain(sel, group) : [],
    steps: sel ? {
      prep: _sup426Step(sel, 'prep', today, cash),
      care: _sup426Step(sel, 'care', today, cash),
    } : null,
    history: review.history, review: review,
    missing: missing, text: text,
  };
}
function _sup426Gate(fee, opts, what) {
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
      _sup426Money(fee) + '，没确认之前一分钱不动。',
  };
}
function _sup426GateRollback(opts) {
  try {
    if (typeof governanceMajorGateRollback === 'function') {
      governanceMajorGateRollback(opts);
    }
  } catch (e) {}
}
function _sup426GateCommit(opts) {
  try {
    if (typeof governanceMajorGateCommit === 'function') {
      governanceMajorGateCommit(opts);
    }
  } catch (e) {}
}
/* 公司现金一处出钱：集中锁价谈判与冷链巡检加派的办
 * 事费只从这里走，misc 科目、挂这家店编号。付不出去
 * 整笔不动。 */
function _sup426PayCompany(total, why, storeId) {
  try {
    return !!(typeof GAME !== 'undefined' && GAME.mut && GAME.mut.money &&
      typeof GAME.mut.money.spend === 'function' &&
      GAME.mut.money.spend(total, why,
        { acct: 'misc', bizRef: { type: 'supply426', id: storeId },
          memo: why }));
  } catch (e) { return false; }
}
/* 付了钱记录却没留住时的退回：照原金额退回公司现金、
 * 摘要写清退回与单号，不冒充干预凭证；退不回去就明
 * 说，不装没事。 */
function _sup426RefundCompany(total, docNo, bizId) {
  try {
    var why = '办事费退回（单号 ' + docNo + '）';
    return !!(typeof GAME !== 'undefined' && GAME.mut && GAME.mut.money &&
      typeof GAME.mut.money.earn === 'function' &&
      GAME.mut.money.earn(total, why,
        { acct: 'misc', bizRef: { type: 'supply426', id: bizId },
          memo: why }));
  } catch (e) { return false; }
}
/* 付钱后验记录存活：照白名单再收一遍后这张单还在，
 * 才算真办成；不在就是快照越界被清洗丢掉，须退钱。 */
function _sup426RecordAlive(docNo) {
  var st = _sup426Peek();
  return !!(st && Array.isArray(st.entries) &&
    st.entries.some(function (e) { return e.docNo === docNo; }));
}

/* ---------- 亲手干预：集中锁价谈判 / 冷链巡检加派（两步确认） ---------- */
function supply426Help(storeId, kindName, confirmed, opts) {
  opts = (opts && typeof opts === 'object' && !Array.isArray(opts)) ? opts : {};
  var kind = _sup426KindId(kindName);
  if (!kind) {
    return _sup426Reject('kind',
      '没认出办哪一件，先选集中锁价谈判还是冷链巡检加派再办，钱一分没动。');
  }
  var view0 = supply426View(storeId);
  var row0 = view0.sel;
  if (!row0 || (String(row0.id) !== String(storeId) &&
      row0.name !== String(storeId))) {
    return _sup426Reject('store',
      '门店名单上没认出这家店，先选一家再办，钱一分没动。');
  }
  var today = _sup426Day();
  var view = view0;
  var row = row0;
  var step = view.steps ? view.steps[kind] : null;
  if (!step || !step.can) {
    return _sup426Reject('help',
      row.name + '这一回先办不了：' +
        (step ? step.why : '这家店的账暂缺') + '，钱一分没动。',
      { storeId: row.id, kind: kind, phase: row.phase,
        totalYuan: step ? step.totalYuan : 0 });
  }
  /* 先问时把种类、店、金额、日子与当时样子记成一串，
   * 确认时整串对得上才办；变价、隔日、样子变了或拿
   * 旧串来，都重新问一遍，钱一分不动。 */
  /* v4.21审计：确认绑全快照（整行样子+现金+日子），问后漂移重确认。 */
  var confirmKey = kind + ':' + row.id + ':' + step.totalYuan +
    ':' + today + ':' + row.phase + ':' +
    JSON.stringify(row) + ':' + view.cashYuan;
  var askedKey = _sup426Confirm;
  var yesKey = typeof confirmed === 'string' ? confirmed
    : confirmed === true ? askedKey : '';
  if (!yesKey || !askedKey) {
    _sup426Confirm = confirmKey;
    _sup426SelId = row.id;
    return _sup426Reject('confirm',
      '真要给' + row.name + '办' + step.kindName + '吗？' + _sup426SnapTxt(row) + '，日营收约 ' + _sup426Money(row.dailyRevYuan) +
      '。' + (kind === 'prep'
        ? '给这家店集中谈锁价，办事底钱 '
        : '给这家店加派冷链巡检，办事底钱 ') +
      _sup426Money(step.baseYuan) + '、跑动花费 ' +
      _sup426Money(step.subYuan) + '，一共 ' +
      _sup426Money(step.totalYuan) +
      '，钱从公司现金出。这一笔只记你亲手办过这件事和当时出品成本占比，' +
      '不改总账流水、不改采购安排、不替门店记食材花费，真采购真记食材花费仍走供应链那条路，' +
      '同一笔钱不算两遍。一个月后回看当时与眼下对照。' +
      '想好了再确认，什么都还没变。',
      { needConfirm: true, storeId: row.id, kind: kind,
        confirmed: confirmKey, confirmKey: confirmKey,
        phase: row.phase, orders: row.orders,
        deductYuan: row.deductYuan, ratePct: row.ratePct,
        monthRevYuan: row.monthRevYuan,
        dailyRevYuan: row.dailyRevYuan,
        totalYuan: step.totalYuan });
  }
  if (yesKey !== askedKey || yesKey !== confirmKey) {
    var askedYuan = +String(askedKey).split(':')[2];
    _sup426Confirm = confirmKey;
    _sup426SelId = row.id;
    return _sup426Reject('confirm',
      '这一回和刚才问你时对不上了：刚才一共 ' +
      _sup426Money(isFinite(askedYuan) ? askedYuan : 0) + '，眼下一共 ' +
      _sup426Money(step.totalYuan) +
      '，日子或这家店眼下的样子也可能变了，钱一分没动。照眼下再确认一遍，确认了才办。',
      { needConfirm: true, storeId: row.id, kind: kind,
        confirmed: confirmKey, confirmKey: confirmKey,
        askedYuan: isFinite(askedYuan) ? askedYuan : null,
        totalYuan: step.totalYuan });
  }
  var gateOpts = {
    confirm: true, founderConfirmed: opts.founderConfirmed === true,
  };
  var gate = _sup426Gate(step.totalYuan, gateOpts, '这一回干预');
  if (gate) { _sup426Msg = gate.msg; return gate; }
  var hadKey = _sup426HasState();
  var st = _sup426Ensure();
  var undoKey = function () {
    if (!hadKey) {
      try { delete GAME.state.cross.supply426; } catch (e) {}
    }
  };
  if (!st) {
    _sup426GateRollback(gateOpts);
    return _sup426Reject('state', '眼下记不下这一笔，过会儿再试，钱一分没动。');
  }
  var fresh = supply426View(row.id);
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
    _sup426GateRollback(gateOpts);
    return _sup426Reject('help',
      row.name + '眼下的账和刚才对不上，先不办，钱一分没动。',
      { storeId: row.id, kind: kind });
  }
  row = freshRow;
  step = freshStep;
  st = _sup426Ensure() || st;
  var seq = _sup426NextSeq(st);
  var docNo = _sup426DocPrefix[kind] + '-' + _sup426Ymd(today) + '-' +
    String(seq).padStart(3, '0');
  var basis = row.name + _sup426SnapTxt(row) + '，日营收约 ' + _sup426Money(row.dailyRevYuan) +
    '；亲手办' + step.kindName + '，底钱 ' +
    _sup426Money(step.baseYuan) + '、跑动花费 ' +
    _sup426Money(step.subYuan) +
    '，钱从公司现金出，不改总账流水与采购安排，真采购真记食材花费仍走供应链那条路。';
  var why = row.deductYuan != null
    ? step.kindName + ' ' + row.name +
      ' 出品成本占比' + row.ratePct + '% 本月食材花费' + row.deductYuan + '元' +
      ' 本月营收' + row.monthRevYuan + '元 ' + row.deductCount +
      '笔 日营收' + row.dailyRevYuan + '元 ' + (row.orders || 0) + '单' +
      '（单号 ' + docNo + '）'
    : step.kindName + ' ' + row.name +
      ' 本月营收' + row.monthRevYuan + '元 日营收' + row.dailyRevYuan +
      '元 ' + (row.orders || 0) + '单（单号 ' + docNo + '）';
  if (!_sup426PayCompany(step.totalYuan, why, row.rawId)) {
    undoKey();
    _sup426GateRollback(gateOpts);
    return _sup426Reject('settle',
      '这一回的钱没能付出去，干预没办成，钱一分没动，稍后再试。',
      { storeId: row.id, kind: kind });
  }
  st.seq = Math.max(Math.min(st.seq || 0, 999999999), seq);
  st.entries.unshift({
    id: 'supply426-' + seq, docNo: docNo, kind: kind,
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
  var _cleaned = _sup426Peek();
  if (_cleaned) GAME.state.cross.supply426 = _cleaned;
  if (!_sup426RecordAlive(docNo)) {
    var refunded = _sup426RefundCompany(step.totalYuan, docNo, row.rawId);
    _sup426GateRollback(gateOpts);
    undoKey();
    _sup426Confirm = '';
    return _sup426Reject('settle',
      refunded
        ? '这一回的账没能记稳，办事费已退回公司现金，先不办，稍后再试。'
        : '这一回的账没能记稳，办事费退回也失败了，先别重复办，核对公司现金流水（单号 ' + docNo + '）再说。',
      { storeId: row.id, kind: kind });
  }
  _sup426GateCommit(gateOpts);
  _sup426Confirm = '';
  _sup426SelId = row.id;
  try {
    if (typeof feedAdd === 'function') {
      feedAdd('供应链管理中心', '产业链',
        '亲手给' + row.name + '办了' + step.kindName + '，花了 ' +
        _sup426Money(step.totalYuan) + '（单号 ' + docNo +
        '）；当时' + _sup426SnapTxt(row) + '，一个月后回看对照。',
        '经营');
    }
  } catch (e) {}
  _sup426Msg = '✓ ' + _sup426Date(today) + '，给' + row.name +
    '办了' + step.kindName + '（单号 ' + docNo + '），花了 ' +
    _sup426Money(step.totalYuan) + '（底钱 ' +
    _sup426Money(step.baseYuan) + '、跑动花费 ' +
    _sup426Money(step.subYuan) + '）；当时' + _sup426SnapTxt(row) + '，' +
    _sup426Date(today + _sup426Params.coolDays) +
    '回看当时与眼下对照。同一家店隔三十天再办下一回。';
  return {
    ok: true, docNo: docNo, kind: kind, kindName: step.kindName,
    storeId: row.id, storeName: row.name,
    phaseBefore: row.phase, ordersBefore: row.orders,
    deductYuanBefore: row.deductYuan, ratePctBefore: row.ratePct,
    dailyRevBefore: row.dailyRevYuan,
    baseYuan: step.baseYuan, subYuan: step.subYuan,
    totalYuan: step.totalYuan,
    dateTxt: _sup426Date(today), basis: basis, msg: _sup426Msg,
  };
}
function supply426Act(act, arg, confirmed) {
  var kind = _sup426KindId(act);
  if (kind) {
    var storeId = arg && typeof arg === 'object' ? arg.storeId : arg;
    return supply426Help(storeId, kind,
      confirmed === true || typeof confirmed === 'string'
        ? confirmed : false,
      { founderConfirmed: !!(arg && typeof arg === 'object' &&
          arg.founderConfirmed === true) });
  }
  return { ok: false, reason: 'act', msg: '这件事先不做，产业链这串慢慢看。' };
}

/* ---------- 卡片：产业链怎么传到门店账上（只看不落键） ---------- */
function _sup426BtnStyle(disabled, active) {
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
function _sup426HeadStyle() {
  return 'margin-top:10px;font-weight:700;color:#E8C87E;overflow-wrap:anywhere';
}
function _sup426SubStyle() {
  return 'opacity:.82;font-size:12px;color:#D8E2DC;overflow-wrap:anywhere';
}
function _sup426RowHtml(label, amountTxt, note) {
  return '<div style="box-sizing:border-box;display:flex;flex-wrap:wrap;' +
    'justify-content:space-between;gap:4px 12px;min-width:0;' +
    'padding:4px 0;border-top:1px solid rgba(216,178,106,.28)">' +
    '<span style="flex:1 1 160px;min-width:0;overflow-wrap:anywhere">' +
    _sup426Esc(label) +
    (note ? ' <span style="' + _sup426SubStyle() + '">' +
      _sup426Esc(note) + '</span>' : '') +
    '</span><span style="flex:0 1 auto;min-width:0;text-align:right;' +
    'font-weight:700;overflow-wrap:anywhere;color:#E8C87E">' +
    _sup426Esc(amountTxt) + '</span></div>';
}
function supply426CardHTML() {
  var view = supply426View();
  var html = '<div class="supply426-card" style="' +
    'box-sizing:border-box;min-width:0;overflow-wrap:anywhere;' +
    'background:linear-gradient(165deg,rgba(20,36,44,.92),' +
    'rgba(24,42,50,.88) 58%,rgba(18,32,40,.92));' +
    'backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);' +
    'border:1px solid rgba(216,178,106,.45);' +
    'border-left:4px solid #C99A3C;border-radius:16px;' +
    'padding:12px;color:#F3EAD8">';
  html += '<div style="' + _sup426SubStyle() + '">' +
    '哪家店出品成本占比偏厚，就亲手办集中锁价谈判、或冷链巡检加派。' +
    '</div>';
  if (_sup426Msg) {
    html += '<div role="status" style="margin:6px 0;overflow-wrap:anywhere">' +
      _sup426Esc(_sup426Msg) + '</div>';
  }
  html += '<div style="margin:6px 0;overflow-wrap:anywhere">' +
    _sup426Esc(view.text) + '</div>';
  html += '<div style="' + _sup426HeadStyle() + '">▲ 哪家店出品成本占比偏厚</div>';
  if (!view.rows.length) {
    html += '<div style="' + _sup426SubStyle() + ';padding:2px 0">' +
      '门店名单暂缺，排行先空着，不编哪家出品成本占比偏厚。' + '</div>';
  }
  var rowsShown = (_sup426ShowAll && view.allRows) ? view.allRows : view.rows;
  if (view.allRows && view.allRows.length > view.rows.length) {
    html += '<div style="' + _sup426SubStyle() + ';padding:2px 0">' +
      (_sup426ShowAll
        ? '门店名单上一共 ' + view.allRows.length + ' 家店，全摆出来了。'
        : '先摆最要紧的 ' + view.rows.length + ' 家店，还有 ' +
          (view.allRows.length - view.rows.length) +
          ' 家店没摆出来。') + '</div>';
    html += '<button type="button" data-sup426-act="more" style="' +
      _sup426BtnStyle(false, _sup426ShowAll) + '">' +
      (_sup426ShowAll ? '收起，只看最要紧的 ' + view.rows.length + ' 家店'
        : '展开全部 ' + view.allRows.length + ' 家店，挨个都能选') +
      '</button>';
  }
  rowsShown.forEach(function (r) {
    var active = r.id === view.selId;
    html += '<div style="box-sizing:border-box;min-width:0;padding:5px 0;' +
      'border-top:1px solid rgba(216,178,106,.28)">';
    html += _sup426RowHtml(
      (r.canHelp ? '▲ ' : '● ') + r.name,
      r.phaseName + (r.eligible && r.ratePct != null
        ? ' · 出品成本约 ' + r.rateTxt : ''),
      [[[r.city, r.zone].filter(Boolean).join(' · '),
        r.mgr ? '店长' + r.mgr : '',
        r.orders ? '一天约 ' + r.orders + ' 单' : '',
        r.staff ? '店员 ' + r.staff + ' 人（压仓量现账没记）' : '',
        r.deductYuan != null && r.eligible
          ? '本月食材花费 ' + _sup426Money(r.deductYuan) : '']
        .filter(Boolean).join('，'),
       r.lastDay ? '上回' + r.lastTxt + '办过' +
         (r.nextTxt ? '，' + r.nextTxt + '之后再办' : '') : '',
      ].filter(Boolean).join('；'));
    html += '<button type="button" data-sup426-act="sel|' +
      _sup426Esc(encodeURIComponent(r.id)) +
      '" aria-pressed="' + (active ? 'true' : 'false') + '" style="' +
      _sup426BtnStyle(false, active) + '">' +
      (active ? '● 正在看这家' : '◆ 看这家') + ' · ' +
      _sup426Esc(r.name) + '</button>';
    html += '</div>';
  });
  if (view.sel) {
    html += '<div style="' + _sup426HeadStyle() + '">☰ ' +
      _sup426Esc(view.sel.name) + '这一串</div>';
    view.chain.forEach(function (s) {
      html += _sup426RowHtml(s.label, s.value, '');
      html += '<div style="' + _sup426SubStyle() + ';padding:2px 0">' +
        _sup426Esc(s.text) + '</div>';
    });
  }
  view.missing.forEach(function (m) {
    html += '<div style="' + _sup426SubStyle() + ';padding:2px 0">' +
      _sup426Esc(m) + '</div>';
  });
  if (view.sel && view.steps) {
    var sel = view.sel;
    html += '<div style="' + _sup426HeadStyle() + '">¥ 亲手干预 · ' +
      _sup426Esc(sel.name) + '</div>';
    html += '<div style="margin:4px 0;overflow-wrap:anywhere">' +
      '钱从公司现金出、记在这家店名下；这一笔只记干预本身与当时出品成本占比，' +
      '不改总账流水与采购安排，不替门店记食材花费，一个月后回看当时与眼下对照。' +
      '</div>';
    _sup426Kinds.forEach(function (kind) {
      var step = view.steps[kind];
      var confirming = _sup426Confirm.indexOf(kind + ':' + sel.id + ':') === 0;
      html += '<div style="display:flex;flex-wrap:wrap;min-width:0">';
      if (confirming) {
        html += '<span style="flex:1 1 220px;min-width:0;margin:4px 0;' +
          'overflow-wrap:anywhere">真要给' + _sup426Esc(sel.name) +
          '办' + step.kindName + '吗？一共 ' + _sup426Money(step.totalYuan) +
          '，钱从公司现金出。</span>';
        html += '<button type="button" data-sup426-act="yes|' + kind + '|' +
          _sup426Esc(encodeURIComponent(sel.id)) + '" style="' +
          _sup426BtnStyle(false, true) + '">¥ 就这样办</button>';
        html += '<button type="button" data-sup426-act="no" style="' +
          _sup426BtnStyle(false, false) + '">✦ 再想想</button>';
      } else {
        html += '<button type="button" data-sup426-act="ask|' + kind + '|' +
          _sup426Esc(encodeURIComponent(sel.id)) + '"' +
          (step.can ? '' : ' disabled') + ' style="' +
          _sup426BtnStyle(!step.can, false) + '">¥ ' + step.kindName +
          ' · ' + _sup426Money(step.totalYuan) + '</button>';
      }
      html += '</div>';
      html += '<div style="' + _sup426SubStyle() + ';padding:2px 0">' +
        step.kindName + '，底钱 ' +
        _sup426Money(step.baseYuan) + '、跑动花费 ' +
        _sup426Money(step.subYuan) + '；' +
        _sup426Esc(step.why) + '。</div>';
    });
  }
  html += '<div style="' + _sup426HeadStyle() + '">☰ 一个月回看</div>';
  html += '<div style="margin:4px 0;overflow-wrap:anywhere">' +
    _sup426Esc(view.review.text) + '</div>';
  if (view.history.length > 6) {
    html += '<div style="' + _sup426SubStyle() + ';padding:2px 0">' +
      '流水一共 ' + view.history.length + ' 笔，先摆最近 6 笔，还有 ' +
      (view.history.length - 6) + ' 笔更早的没摆出来。</div>';
  }
  view.history.slice(0, 6).forEach(function (e) {
    html += '<div style="' + _sup426SubStyle() + ';padding:2px 0">' +
      _sup426Esc(e.text) + '</div>';
  });
  html += '</div>';
  return html;
}
function supply426Bind(root, rerender) {
  if (!root || !root.querySelectorAll) return;
  var done = function (m) {
    _sup426Msg = m || '';
    if (typeof rerender === 'function') rerender();
    else if (root) { root.innerHTML = supply426CardHTML(); supply426Bind(root); }
  };
  root.querySelectorAll('[data-sup426-act]').forEach(function (b) {
    if (b._sup426Bound) return; /* 同一按钮绑两次会点一次办两遍 */
    b._sup426Bound = true;
    b.addEventListener('click', function () {
      var act = String(b.getAttribute('data-sup426-act') || '');
      var parts = act.split('|');
      var r = null;
      var decode = function (v) {
        try { return decodeURIComponent(v || ''); } catch (e) { return v || ''; }
      };
      if (act === 'more') {
        _sup426ShowAll = !_sup426ShowAll;
        done('');
        return;
      } else if (parts[0] === 'sel') {
        _sup426SelId = decode(parts[1]);
        _sup426Confirm = '';
        done('');
        return;
      } else if (parts[0] === 'ask') {
        r = supply426Help(decode(parts[2]), parts[1]);
        if (!r || !r.needConfirm) _sup426Confirm = '';
      } else if (parts[0] === 'yes') {
        r = supply426Help(decode(parts[2]), parts[1], _sup426Confirm,
          { founderConfirmed: true });
        if (!r || !r.needConfirm) _sup426Confirm = '';
      } else if (act === 'no') {
        _sup426Confirm = '';
        done('先不办，钱还留在公司现金里，这家店采购照原样走。');
        return;
      }
      done(r && r.msg);
    });
  });
}
/* 总部总览挂载：整张卡摆到眼前，办完事重画。 */
function supply426Mount(el, rerender) {
  if (!el || typeof document === 'undefined' || !document.createElement) return false;
  var card = document.createElement('div');
  card.className = 'miniCard glass';
  card.style.marginBottom = '12px';
  card.innerHTML = '<h4>产业链怎么传到门店账上</h4><div id="supply426CardBox"></div>';
  el.appendChild(card);
  var box = card.querySelector ? card.querySelector('#supply426CardBox') : null;
  if (!box) return false;
  var draw = function () {
    box.innerHTML = supply426CardHTML();
    supply426Bind(box, typeof rerender === 'function' ? rerender : draw);
  };
  draw();
  return true;
}
/* ================= 产业链怎么传到门店账上结束 v4.26 ================= */
