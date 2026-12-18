/* ================= 退菜重做怎么传到账上（sandbox/chain399a.js）v3.99 =================
 * 五链新一条（照 398 结构、单号前缀 TC/TH 与旧条分开）：客人吃着不对退了菜、后厨重做一遍再上桌，一
 * 路摆到账上——本月退菜重做花费约占全店营收几成、食
 * 材配送照真记多少作对照、每单到手摊算估算明说、门
 * 店毛利还剩多少、传到集团现金多少，出餐复核加派与退菜客人回访两头现金摆哪头，退菜的客人、店长、后厨与采购配送、总部运营四方谁连着谁，一张卡看清；老
 * 板亲手选一件办，钱真从公司现金出、留单号凭证；一
 * 个月后回看当时与眼下对照。
 *   ① 只读现账（现账没单独记退菜重做花费时明说暂缺、
 *      不编不办）：门店名单与总账流水原格守卫读取，
 *      退菜重做花费认摘要写退菜/重做/返工的
 *      花费（退菜/重做/返工），全店营收认门店营收科
 *      目（rev_store）进账，食材配送对照认食材科目
 *      （food）与摘要写食材/配送/冷链/运费的花费
 *      （退菜重做本身不进对照、免双计），退菜退款类
 *      （摘要写退菜/重做/返工又写退款/退
 *      回/赔付）单列、不进退菜重做花费。现账无退菜重做
 *      专用科目。账上没单独记退菜份数与单份重做钱：占
 *      比只拿本月真记退菜重做花费除全店营收流水现算，
 *      哪一头没记就明说暂缺、不估单份重做钱；店员人数
 *      读门店名单现数摆对照。每单摊算照全店单量估算
 *      明说。只看不落键、不替总账落键，退菜重做花费已
 *      在总账算过不重复算。
 *   ② 亲手干预两件选一件：出餐复核加派或退菜客人回访，
 *      先问一句确认了才真办，钱只从公司现金一处出
 *      （misc 科目、挂店编号）留单号，只记干预与办
 *      时快照，不改总账流水、不改出餐安排、不替门
 *      店记食材配送。没记退菜重做、没开门的店不花这笔
 *      钱。本卡干预流水挂本卡编号、不进退菜重做花费重
 *      复认。
 *   ③ 同店隔三十天再办下一回（两件合算冷却）；账暂
 *      缺、现金不够整笔不动明说为什么；大额另过既
 *      有重大事项核对，没确认一分不动。两步确认记
 *      金额，变价拒绝重确认不扣款；办前预检快照越
 *      界钳制。
 *   ④ 一个月回看只读现账对照，只看变化不归因。
 * 状态挂 GAME.state.cross.chain399a（格式仍为 1），懒
 * 种子只看不落键，旧档照常打开。读档清洗白名单验
 * 真：认领绑店名、全对平优先，假记录抢不走流水凭
 * 证、不处置真记录；冷却截断保每店最近一笔；单独
 * 塞的假日子不算数。文案只写游戏世界的事，日期年
 * 月日，按钮不小于 44px。集成：拼版排在 asset398.js（若有）
 * 之后（本版资产块若改名以集成组顺序为准）、加块同
 * 步改前一区块 end；总部 hq.js 加 chain399aBox 容器
 * 调 chain399aMount；save.js 登记 chain399a 豁免一行
 * （豁免表加 chain399a: 1）与恢复一行
 * （chain399aRestore(_saveClone(g.cross.chain399a)，
 * 旧档传 undefined）。函数名查重：chain399a /
 * _ch399a 无重名。 */
var _ch399aParams = {
  coolDays: 30,           /* 同一家店隔这么久再办下一回 */
  windowDays: 30,         /* 回看对照：近一个月对再往前一个月 */
  entryCap: 60,           /* 干预记录留最近这么多笔 */
  heavyRatePct: 15,       /* 退菜重做占比到这条线算退菜重做偏厚 */
  prep: { baseYuan: 1200, revPct: 5, capYuan: 5000 },
  care: { baseYuan: 800, revPct: 4, capYuan: 4000 },
  topRows: 8,             /* 卡上先摆最要紧的这么多家 */
};
var _ch399aKinds = ['prep', 'care'];
var _ch399aKindNames = { prep: '出餐复核加派', care: '退菜客人回访' };
var _ch399aDocPrefix = { prep: 'TC', care: 'TH' };
var _ch399aPhaseNames = { heavy: '退菜重做偏厚', paying: '退菜重做在记',
  calm: '没记退菜重做', closed: '没开门', missing: '退菜重做账暂缺' };
var _ch399aSelId = '';    /* 卡上点选的店，只存页面变量 */
var _ch399aMsg = '';
var _ch399aConfirm = '';  /* 先问一句时记下种类与店，只记在眼前 */
var _ch399aShowAll = false; /* 排行展开全部店，只存页面变量 */

/* ---------- 小工具 ---------- */
function _ch399aEsc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
  });
}
function _ch399aNum(v, lo, hi, dft) {
  var n = +v;
  if (!isFinite(n)) return dft;
  return Math.max(lo, Math.min(hi, n));
}
function _ch399aRound1(n) { return Math.round((+n || 0) * 10) / 10; }
function _ch399aDay() {
  try {
    var d = +GAME.state.time.day;
    if (isFinite(d) && d >= 1 && d <= 100000) return Math.floor(d);
  } catch (e) {}
  try { return (typeof gDay !== 'undefined' && isFinite(+gDay)) ? Math.floor(+gDay) : 214; }
  catch (e) { return 214; }
}
/* 日历锚点：第 1 天 = 2026年5月4日（store.js 唯一来源） */
function _ch399aDate(day) {
  try { if (typeof fmtDate === 'function') return fmtDate(day); } catch (e) {}
  var dt = new Date(2026, 4, 4 + (Math.floor(day) - 1));
  return dt.getFullYear() + '年' + (dt.getMonth() + 1) + '月' + dt.getDate() + '日';
}
function _ch399aYmd(day) {
  var dt = new Date(2026, 4, 4 + (Math.floor(day) - 1));
  try { if (typeof gameDate === 'function') dt = gameDate(day); } catch (e) {}
  return dt.getFullYear() + String(dt.getMonth() + 1).padStart(2, '0') +
    String(dt.getDate()).padStart(2, '0');
}
function _ch399aYm(day) {
  var dt = new Date(2026, 4, 4 + (Math.floor(day) - 1));
  try { if (typeof gameDate === 'function') dt = gameDate(day); } catch (e) {}
  return dt.getFullYear() + '-' + String(dt.getMonth() + 1).padStart(2, '0');
}
function _ch399aMoney(yuan) {
  var n = Math.round(+yuan || 0);
  return (n < 0 ? '-¥' : '¥') + Math.abs(n).toLocaleString('zh-CN');
}
function _ch399aState() {
  try {
    return (typeof GAME !== 'undefined' && GAME && GAME.state &&
      typeof GAME.state === 'object') ? GAME.state : null;
  } catch (e) { return null; }
}
function _ch399aIsObj(v) { return !!v && typeof v === 'object' && !Array.isArray(v); }
/* 账上读到的数：是有限数才认，读不到返回 null（暂缺，不编） */
function _ch399aReadNum(v, lo, hi) {
  if (typeof v !== 'number' || !isFinite(v)) return null;
  if (v < lo || v > hi) return null;
  return v;
}
function _ch399aCash() {
  var st = _ch399aState();
  var c = st && st.money ? st.money.cash : null;
  return (typeof c === 'number' && isFinite(c)) ? c : null;
}
function _ch399aReject(reason, msg, extra) {
  var r = { ok: false, reason: reason, msg: msg };
  if (extra) Object.keys(extra).forEach(function (k) { r[k] = extra[k]; });
  _ch399aMsg = msg;
  return r;
}
function _ch399aKindId(v) {
  if (_ch399aKinds.indexOf(v) >= 0) return v;
  var hit = null;
  _ch399aKinds.forEach(function (k) {
    if (_ch399aKindNames[k] === v) hit = k;
  });
  return hit;
}
function _ch399aBadId(id) {
  return id == null || String(id) === '' || String(id) === '__proto__' ||
    String(id) === 'constructor' || String(id) === 'prototype' ||
    !/^[\w-]{1,64}$/.test(String(id));
}
/* 办事花费：底钱加照日营收算的跑动花费，封顶；清洗
 * 时照同一规矩重算对平。 */
function _ch399aCost(kind, dailyRevYuan) {
  var kp = _ch399aParams[kind];
  var basis = Math.max(0, Math.round(+dailyRevYuan || 0));
  var sub = Math.round(basis * kp.revPct / 100 / 100) * 100;
  var total = Math.min(kp.capYuan, kp.baseYuan + sub);
  return { baseYuan: kp.baseYuan, subYuan: total - kp.baseYuan,
    totalYuan: total };
}
/* 退菜重做偏厚到什么地步：本月退菜重做花费占全店营收流水百分之
 * 十五以上算退菜重做偏厚，记着退菜重做但比例低一些算退菜重做在记；清洗
 * 时照同一规矩对平。 */
function _ch399aPhaseOf(ratePct) {
  if (ratePct == null) return 'missing';
  if (ratePct >= _ch399aParams.heavyRatePct) return 'heavy';
  if (ratePct > 0) return 'paying';
  return 'calm';
}
/* 办时快照一句话：特定花费真记着就照真记摆，没单独
 * 记就明说暂缺、不编比例，只摆本月全店营收流水。 */
function _ch399aSnapTxt(row) {
  if (row && row.deductYuan != null && row.ratePct != null) {
    return '本月退菜重做花费 ' + _ch399aMoney(row.deductYuan) +
      '、约占本月全店营收流水的 ' + row.rateTxt;
  }
  return '这一项现账没单独记、暂缺不估比例，本月全店营收流水 ' +
    _ch399aMoney(row ? row.monthRevYuan : null);
}
function _ch399aHasState() {
  try {
    return !!(typeof GAME !== 'undefined' && GAME.state && GAME.state.cross &&
      GAME.state.cross.chain399a &&
      typeof GAME.state.cross.chain399a === 'object' &&
      !Array.isArray(GAME.state.cross.chain399a));
  } catch (e) { return false; }
}
function _ch399aBlank(today) {
  var stores = {};
  try { Object.setPrototypeOf(stores, null); } catch (e) {}
  return { v: 1, seq: 0, engagedDay: today, stores: stores, entries: [], agg: [] };
}
function _ch399aNextSeq(st0) {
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
 * 哪一件、当时退菜重做占比多少、本月退菜重做花费多少；清洗留记
 * 录时这类先留。 */
function _ch399aJournalVerified() {
  var hits = [];
  var st = _ch399aState();
  var journal = st && st.money ? st.money.journal : null;
  if (!Array.isArray(journal)) return hits;
  journal.forEach(function (e) {
    if (!e || typeof e !== 'object') return;
    var memo = String(e.memo || '');
    var kind = memo.indexOf('出餐复核加派 ') === 0 ? 'prep'
      : memo.indexOf('退菜客人回访 ') === 0 ? 'care' : '';
    if (!kind) return;
    var m = /(?:TC|TH)-(\d{8})-(\d{3,9})(?!\d)/.exec(memo);
    if (!m) return;
    var hM = new RegExp('^' + _ch399aKindNames[kind] +
      ' ([\\s\\S]+) 退菜重做占比(\\d+(?:\\.\\d+)?)% 本月退菜重做花费(\\d+)元(?: 本月营收(\\d+)元 (\\d+)笔 日营收(\\d+)元 (\\d+)单)?（单号 ' +
      m[0] + '）$').exec(memo);
    var hM2 = hM ? null : new RegExp('^' + _ch399aKindNames[kind] +
      ' ([\\s\\S]+) 本月营收(\\d+)元 日营收(\\d+)元 (\\d+)单（单号 ' +
      m[0] + '）$').exec(memo);
    var biz = (e.bizRef && typeof e.bizRef === 'object' &&
      !Array.isArray(e.bizRef)) ? e.bizRef : null;
    if (!biz || biz.type !== 'chain399a' || biz.id == null) return;
    hits.push({
      docNo: m[0], kind: kind,
      storeName: hM ? hM[1] : hM2 ? hM2[1] : null,
      day: Math.floor(_ch399aNum(e.day, 0, 100000, 0)),
      amountYuan: Math.round(-_ch399aNum(e.amountC, -10000000000000, 0, 0) / 100),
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
    if (!biz || biz.type !== 'chain399a' || biz.id == null) return;
    var amt = _ch399aNum(e.amountC, 0, 10000000000000, 0);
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
function _ch399aJournalCovered(day) {
  var st = _ch399aState();
  var money = st && _ch399aIsObj(st.money) ? st.money : null;
  if (!money || !Array.isArray(money.journal)) return false;
  try {
    if (typeof LEDGER === 'undefined' || !LEDGER ||
        typeof LEDGER.post !== 'function') return false;
  } catch (e) { return false; }
  var dropped = +money.journalDroppedDay;
  return !(isFinite(dropped) && dropped >= day);
}
/* 坏档清洗：只认白名单字段。记录须种类对、店编号与店
 * 名样子对、办时确记着退菜重做且退菜重做占比照本月退菜重做花费额除
 * 本月全店营收流水对得上、退菜重做样子与比例对得上、办事花
 * 费照规矩重算对平、单号样子对且单号里的日子与记录
 * 日子对得上、日子不在往后。合格记录先全筛出来再排
 * 新旧截断，前面堆多少垃圾也挤不掉真记录；重复单号
 * 在流水验真排序之后才去重，同单号优先留流水对得上
 * 的那笔。同一家店挨得比三十天还近的后到记录不留；
 * 每家店上回日子与次数由留下的记录现算，单独塞的假
 * 日子不算数。只清洗已有状态，不给旧档添格。 */
function _ch399aClean(st) {
  if (!st || typeof st !== 'object' || Array.isArray(st)) return null;
  var today = _ch399aDay();
  var P = _ch399aParams;
  var hits = _ch399aJournalVerified();
  var entries = [];
  (Array.isArray(st.entries) ? st.entries : [])
    .forEach(function (o) {
      if (!o || typeof o !== 'object' || Array.isArray(o)) return;
      var kind = _ch399aKindId(o.kind);
      if (!kind || _ch399aBadId(o.storeId)) return;
      var storeName = String(o.storeName || '').trim();
      if (!storeName || storeName.length > 60 || /[<>]/.test(storeName)) return;
      var phase = String(o.phaseBefore || '');
      if (['heavy', 'paying', 'calm'].indexOf(phase) < 0) return;
      var intOf = function (v, hi) {
        var n = _ch399aReadNum(v, 0, hi);
        return n == null ? null : Math.round(n);
      };
      var deduct = intOf(o.deductYuanBefore, 100000000);
      var deductCount = intOf(o.deductCountBefore, 100000);
      var monthRev = intOf(o.monthRevYuanBefore, 100000000);
      var rateRaw = _ch399aReadNum(o.ratePctBefore, 0, 1000000000000);
      var rate = rateRaw == null ? null : _ch399aRound1(rateRaw);
      if (!(monthRev > 0)) return;
      if (phase === 'calm') {
        /* 没单独记特定花费就办的：三格须同为暂缺，
         * 塞了数冒充 calm 的假记录不留。 */
        if (deduct != null || deductCount != null || rate != null) return;
      } else {
        if (!(deduct > 0) || !(deductCount > 0) ||
            rate == null || !(rate > 0)) return;
        if (rate !== _ch399aRound1(deduct / monthRev * 100)) return;
        if (_ch399aPhaseOf(rate) !== phase) return;
      }
      var opt = function (v, lo, hi, round1) {
        if (v == null) return null;
        var n = _ch399aReadNum(v, lo, hi);
        if (n == null) return undefined;
        return round1 ? _ch399aRound1(n) : Math.round(n);
      };
      var orders = opt(o.ordersBefore, 0, 1000000, false);
      var storeRating = opt(o.storeRatingBefore, 0, 5, true);
      var health = opt(o.healthBefore, 0, 100, false);
      if (orders === undefined || storeRating === undefined ||
          health === undefined) return;
      var day = Math.round(_ch399aNum(o.day, 0, 100000, 0));
      if (!(day >= 1) || day > today) return;
      var dailyRev = Math.round(_ch399aNum(o.dailyRevBefore, 0, 100000000, 0));
      if (!(dailyRev > 0)) return;
      if (Math.round(_ch399aNum(o.basisYuan, 0, 1e12, 0)) !== dailyRev) return;
      var cost = _ch399aCost(kind, dailyRev);
      if (Math.round(_ch399aNum(o.baseYuan, 0, 1e12, 0)) !== cost.baseYuan ||
          Math.round(_ch399aNum(o.subYuan, 0, 1e12, 0)) !== cost.subYuan ||
          Math.round(_ch399aNum(o.totalYuan, 0, 1e12, 0)) !== cost.totalYuan) return;
      var docNo = String(o.docNo || '');
      var m = new RegExp('^' + _ch399aDocPrefix[kind] + '-(\\d{8})-(\\d{3,9})$')
        .exec(docNo);
      if (!m || m[1] !== _ch399aYmd(day)) return;
      entries.push({
        id: 'chain399a-' + (+m[2]), docNo: docNo, kind: kind,
        kindName: _ch399aKindNames[kind],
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
    return e.verified || !_ch399aJournalCovered(e.day);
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
  var seq = Math.round(_ch399aNum(st.seq, 0, 999999999, 0));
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
  var _st425 = _ch399aState();
  var _mo425 = _st425 && _ch399aIsObj(_st425.money) ? _st425.money : null;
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
      Math.round(_ch399aNum(st.engagedDay, 0, 100000, 0))),
    stores: storeRecs, entries: entries, agg: _agg425,
  };
}
/* 只看不写回：清洗只在手里算一份，状态原格一字不动，
 * 看卡、看链条、选店都不改存档里的样子。 */
function _ch399aPeek() {
  if (!_ch399aHasState()) return null;
  try { return _ch399aClean(GAME.state.cross.chain399a); }
  catch (e) { return null; }
}
function _ch399aEnsure() {
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return null;
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object' ||
      Array.isArray(GAME.state.cross)) {
    GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  if (!_ch399aHasState()) GAME.state.cross.chain399a = _ch399aBlank(_ch399aDay());
  var clean = _ch399aPeek();
  if (clean) GAME.state.cross.chain399a = clean;
  return clean;
}
/* 读档后以存档为准：传存档里的 chain399a，旧档传
 * undefined 删掉残留，不串档。 */
function chain399aRestore(saved) {
  if (arguments.length === 0) return _ch399aPeek();
  _ch399aMsg = ''; _ch399aConfirm = ''; _ch399aSelId = '';
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return null;
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object' ||
      Array.isArray(GAME.state.cross)) {
    GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  if (saved && typeof saved === 'object' && !Array.isArray(saved)) {
    GAME.state.cross.chain399a =
      _ch399aClean(JSON.parse(JSON.stringify(saved)));
  } else {
    delete GAME.state.cross.chain399a;
  }
  return _ch399aPeek();
}

/* ---------- 读现账（只读，不落键、不替别家的账落键） ---------- */
/* 公司本月利润：守卫读成本那张卡的公司口径，读不到明
 * 说暂缺，不编利润。 */
function _ch399aCompanyProfit() {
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
/* 本月退菜重做花费、全店营收、食材配送对照与退菜退款流
 * 水：只窥视总账原格里挂店号的流水。退菜重做花费认摘
 * 要写退菜/重做/返工的花费（employee362 员
 * 工餐同口径），全店营收认门店营收科目进账，食材配
 * 送对照认食材科目（food）与摘要写食材/配送/冷链/
 * 运费的花费（退菜重做本身不进对照、免双计，只作对
 * 照），退菜退款类单列、不进退菜重做花费（最近一笔日
 * 子不限本月）。本卡亲手办的钱挂的是本卡编号，不在
 * 这里重复认。流水不在场返回 null，明说暂缺；流水
 * 在场但没认到退菜重做，就是没记，不摆零。占比在行里
 * 拿本月退菜重做花费除全店营收流水现算。 */
function _ch399aJournalBook(today) {
  var state = _ch399aState();
  var journal = state && _ch399aIsObj(state.money) ? state.money.journal : null;
  if (!Array.isArray(journal)) return null;
  var ym = _ch399aYm(today);
  var byStore = Object.create(null);
  var _trunc425 = journal.length > 20000;
  var _over425 = false;
  journal.slice(0, 20000).forEach(function (e) {
    if (!_ch399aIsObj(e) || !_ch399aIsObj(e.bizRef) ||
        e.bizRef.type !== 'store' || e.bizRef.id == null) return;
    if (typeof e.day !== 'number' || !isFinite(e.day) || e.day < 1 ||
        e.day > today) return;
    var amtC = _ch399aReadNum(e.amountC, -20000000000, 20000000000);
    if (amtC == null) {
      if (typeof e.amountC === 'number' && isFinite(e.amountC) &&
          Math.abs(e.amountC) > 20000000000 &&
          _ch399aYm(e.day) === ym) _over425 = true;
      return;
    }
    if (amtC === 0) return;
    var memo = String(e.memo || '');
    /* v4.21审计：营收科目流水不被链词排除挡掉，分母六链同口径。 */
    var _rev421 = e.acct === 'rev_store' && e.bizRef.type === 'store';
    /* 跨链摘要去重：别条链的流水不进退菜重做账 */
    if (!_rev421 && /团购|扣点|半成品|预制菜|午市|储值|员工餐|排号屏|洗碗机|洗碗设备|音响|音箱|排烟风机|排风机|监控摄像头|摄像头|冰柜|门禁系统|门禁|后厨切片机|切片机|小票打印机|小票机|后厨燃气灶|燃气灶|打包|餐盒|团餐|宴会预订|停车|招牌|灯箱|门头|儿童餐|赠品|亲子|保洁|清洁外包|保温箱|送餐箱|保温袋|绿植|盆栽|夜宵|等位|排队|叫号|骑手|消防|灭火器|工服|洗涤|洗消|消毒|餐具|碗碟|破损更换|油烟|净化器|烟道清洗|空调|制冷(?!压缩机)|加氟|刀具|磨刀|菜刀|净水|滤芯|直饮水|灭蝇|捕蝇|粘蝇|制冰|冰机|热水器|热泵|收银机|收银台|蒸箱|蒸柜|点餐屏|自助点餐机|烤箱|烤炉|叫号屏|宿舍|取餐柜|蒸饭柜|自助结账机|结账机|电炸炉|炸炉|咖啡机|和面机|压面机|冷藏展示柜|展示柜|绞肉机|肉馅机|高峰加派|工位疏通|商圈价格应对|新店选址复核|集中锁价|冷链巡检|境外律师架构评估|VIE协议合规审查|逐笔对账|抽查一笔|搅拌机|拌馅机|压缩机|冷机组|门封条|冷库门胶条|洗菜机|蔬菜清洗机|果蔬清洗机|切菜机|切丁机|蔬菜切丁机|高峰时段加派人手|提前启动招聘|封口机|封杯机|杯口封膜机|机构路演|投资者关系材料|微波炉|微波加热炉|商用微波炉|开水器|开水机|商用开水器|电饼铛|豆浆机|现磨豆浆机|商用豆浆机|保温台|热菜保温台|保温售饭台|境外上市审计理账|承销商发行窗口摸底|消毒柜|餐具消毒柜|后厨消毒柜|打蛋|打蛋机|商用打蛋机|后厨打蛋机|电饭煲|商用电饭煲|后厨电饭煲|醒发箱|商用醒发箱|后厨醒发箱|烤鸭炉|商用烤鸭炉|后厨烤鸭炉|请税务顾问核一遍纳税人身份与登记线|逐店对细进项发票台账|派督导去评分最低的区域盯两周|逐区对细本月营收流水再定区域预算|请评分最低的店逐道试吃改口|给昨日单量压得最重的店加派高峰帮手两周|给缺口最重的店加招工补贴|给工资占比最高的店做排班复核|逐店核对租约账|复核菜单定价|双面电饼铛|豆浆机|现磨豆浆机|商用豆浆机|保温台|热菜保温台|保温售饭台|境外上市审计理账|承销商发行窗口摸底|消毒柜|餐具消毒柜|后厨消毒柜|打蛋|打蛋机|商用打蛋机|后厨打蛋机|电饭煲|商用电饭煲|后厨电饭煲|醒发箱|商用醒发箱|后厨醒发箱|烤鸭炉|商用烤鸭炉|后厨烤鸭炉|请税务顾问核一遍纳税人身份与登记线|逐店对细进项发票台账|派督导去评分最低的区域盯两周|逐区对细本月营收流水再定区域预算|请评分最低的店逐道试吃改口|给昨日单量压得最重的店加派高峰帮手两周|给缺口最重的店加招工补贴|给工资占比最高的店做排班复核|逐店核对租约账|复核菜单定价|商用电饼铛|豆浆机|现磨豆浆机|商用豆浆机|保温台|热菜保温台|保温售饭台|境外上市审计理账|承销商发行窗口摸底|消毒柜|餐具消毒柜|后厨消毒柜|打蛋|打蛋机|商用打蛋机|后厨打蛋机|电饭煲|商用电饭煲|后厨电饭煲|醒发箱|商用醒发箱|后厨醒发箱|烤鸭炉|商用烤鸭炉|后厨烤鸭炉|请税务顾问核一遍纳税人身份与登记线|逐店对细进项发票台账|派督导去评分最低的区域盯两周|逐区对细本月营收流水再定区域预算|请评分最低的店逐道试吃改口|给昨日单量压得最重的店加派高峰帮手两周|给缺口最重的店加招工补贴|给工资占比最高的店做排班复核|逐店核对租约账|复核菜单定价|安排轮休|组织培训|请财务把这段长账对一遍|请人把存档读回来核一遍|盯紧高峰出餐并一周后复盘|派人去门店最少的已布局城市踩点看铺|逐店复核昨日单量与评分再定扩张节奏|先对细本月账目再议扩张|临期食材先用调拨|批次盘点核查|挂单试探|请做市商报价/.test(memo)) return;
    var isMeal = /(退菜|重做|返工)/.test(memo);
    var isRefund = amtC > 0 && isMeal &&
      (/(退款|退回|退货|退订|赔付|退费|冲回|冲销|冲减|红冲)/.test(memo) ||
        e.acct === 'refund');
    var isFoodCost = amtC < 0 && !isMeal && !isRefund && !_rev421 &&
      (e.acct === 'food' || /(食材|配送|冷链|运费)/.test(memo));
    var key = String(e.bizRef.id);
    var rec = byStore[key] || (byStore[key] = {
      deductYuan: 0, deductCount: 0, monthRevYuan: 0, revCount: 0,
      foodYuan: 0, foodCount: 0,
      refundYuan: 0, refundCount: 0, lastRefundDay: 0 });
    if (isRefund && Math.floor(e.day) > rec.lastRefundDay) {
      rec.lastRefundDay = Math.floor(e.day);
    }
    if (_ch399aYm(e.day) !== ym) return;
    /* v4.25 P2-2：退款净额冲减——本链花费与食材花费照净额记
     * （退款/冲销进账冲减花费并单列退回一栏；负额退款出账不进花费，v4.29），营收照净额记
     * （rev_store 退款冲销出账、refund 科目出账都冲减营收；
     * 本链/食材的退款出账只进花费、不再冲营收，免双计）。 */
    var _rw425 = /(退款|退回|退货|退订|赔付|退费|冲回|冲销|冲减|红冲)/.test(memo) ||
      e.acct === 'refund';
    var _foodId425 = e.acct === 'food' || /(食材|配送|冷链|运费)/.test(memo);
    var _amt425 = Math.max(1, Math.round(Math.abs(amtC) / 100));
    if (!_rev421 && isMeal) {
      if (amtC < 0 && !_rw425) {
        rec.deductYuan += _amt425;
        rec.deductCount++;
        } else if (amtC > 0 && _rw425) rec.deductYuan -= _amt425;
    } else if (!_rev421 && _foodId425) {
      if (amtC < 0 && !_rw425) {
        rec.foodYuan += _amt425;
        rec.foodCount++;
        } else if (amtC > 0 && _rw425) rec.foodYuan -= _amt425;
    }
    if (amtC < 0 && _rw425 &&
        (e.acct === 'rev_store' ||
          (e.acct === 'refund' && !isMeal && !_foodId425))) {
      rec.monthRevYuan -= Math.round(-amtC / 100);
    }
    if (amtC > 0 && e.acct === 'rev_store' && !_rw425) {
      rec.monthRevYuan += Math.round(amtC / 100);
      rec.revCount++;
    }
    if (isRefund || (amtC > 0 && !_rev421 && isMeal && _rw425)) {
      rec.refundYuan += _amt425;
      rec.refundCount++;
    }
  });
  /* 账本滚动淘汰过月初流水时，本月合计只剩后半截：
   * 明说不完整，不冒充真记全月，干预也不照半截账办。 */
  var droppedDay = state && _ch399aIsObj(state.money)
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

function _ch399aRow(s, today, jb) {
  var ld = _ch399aIsObj(s.lastDay) ? s.lastDay : {};
  var lastRev = _ch399aReadNum(ld.revenue, 0, 100000000);
  var todayRev = _ch399aReadNum(s.revenue, 0, 100000000);
  var dailyRev = lastRev > 0 ? Math.round(lastRev)
    : todayRev > 0 ? Math.round(todayRev) : null;
  var dailyRevSrc = lastRev > 0 ? '昨日结算' : todayRev > 0 ? '今日' : '';
  var ordersRaw = lastRev > 0 ? _ch399aReadNum(ld.orders, 0, 1000000)
    : _ch399aReadNum(s.todayCust, 0, 1000000);
  var orders = ordersRaw > 0 ? Math.round(ordersRaw) : null;
  var netRaw = lastRev > 0
    ? _ch399aReadNum(ld.netProfit, -100000000, 100000000) : null;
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
    ? _ch399aRound1(deductYuan / monthRevYuan * 100) : null;
  if (ratePct != null && !(ratePct >= 0)) ratePct = null;
  var phase = !open ? 'closed'
    : !jb ? 'missing'
    : !(monthRevYuan > 0) ? 'missing'
    : deductYuan != null && ratePct == null ? 'missing'
    : deductYuan == null ? 'calm'
    : ratePct > 0 ? _ch399aPhaseOf(ratePct) : 'paying';
  /* v4.17深查:账本滚动淘汰只降级展示(见下方说明),不封死干预 */
  var rawName = String(s.name || '').trim().slice(0, 60);
  var storeRating0 = _ch399aReadNum(s.rating, 0, 5);
  var health0 = _ch399aReadNum(s.health, 0, 100);
  var seats0 = _ch399aReadNum(s.seats, 0, 10000);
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
    phase: phase, phaseName: _ch399aPhaseNames[phase],
    eligible: phase === 'heavy' || phase === 'paying',
    canHelp: phase === 'calm' ||
      (!(jb && jb.incomplete) && (phase === 'heavy' || phase === 'paying')),
    seats: seats0 > 0 ? Math.floor(seats0) : null,
    staff: (function () { var n = _ch399aReadNum(s.staff, 0, 100000); return n > 0 ? Math.round(n) : null; })(),
    deductYuan: open ? deductYuan : null,
    deductCount: open ? deductCount : null,
    ratePct: open ? ratePct : null,
    rateTxt: !open || ratePct == null ? '' : ratePct > 0 ? ratePct + '%' : '<0.1%',
    monthRevYuan: open ? monthRevYuan : null,
    foodYuan: open ? foodYuan : null,
    deductFoodPct: deductYuan != null && foodYuan > 0
      ? _ch399aRound1(deductYuan / foodYuan * 100) : null,
    foodDeductPct: foodYuan != null && deductYuan > 0
      ? _ch399aRound1(foodYuan / deductYuan * 100) : null,
    foodCountNote: jb && rec && rec.foodCount > 0
      ? rec.foodCount + ' 笔流水' : '笔数暂缺',
    revCountNote: jb && rec && rec.revCount > 0
      ? rec.revCount + ' 笔流水' : '笔数暂缺',
    refundYuan: open ? refundYuan : null,
    refundCount: open ? refundCount : null,
    lastRefundDay: open ? lastRefundDay : null,
    lastRefundTxt: open && lastRefundDay ? _ch399aDate(lastRefundDay) : '',
    refundGapDays: open && lastRefundDay ? today - lastRefundDay : null,
    dailyRevYuan: dailyRev, dailyRevSrc: dailyRevSrc,
    orders: orders,
    ticketYuan: ticketYuan,
    perOrderDeductYuan: perOrderDeduct,
    perOrderNetYuan: perOrderDeduct != null
      ? ticketYuan - perOrderDeduct : null,
    netProfitYuan: netProfit,
    marginPct: netProfit != null && dailyRev > 0
      ? _ch399aRound1(netProfit / dailyRev * 100) : null,
    storeRating: storeRating0 == null ? null : _ch399aRound1(storeRating0),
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
  if (open && jb && deductYuan == null) row.missing.push('退菜重做花费（现账没单独记）');
  if (dailyRev == null) row.missing.push('日营收');
  return row;
}
function _ch399aBook(today, st) {
  var state = _ch399aState();
  var list = state && _ch399aIsObj(state.stores) &&
    Array.isArray(state.stores.list) ? state.stores.list : null;
  var book = { known: false, rows: [], storeCount: null,
    openCount: null, heavyCount: 0, payingCount: 0,
    deductTotal: null, monthRevTotal: null,
    jb: null, missing: [] };
  if (!list) {
    book.missing = ['门店名单', '总账流水', '日营收'];
    return book;
  }
  var jb = _ch399aJournalBook(today);
  book.jb = jb;
  book.listTruncated = list.length > 1000;
  var seen = Object.create(null);
  var deductSum = 0, monthRevSum = 0, anyDeduct = false;
  list.slice(0, 1000).forEach(function (s) {
    if (!_ch399aIsObj(s) || _ch399aBadId(s.id)) return;
    var key = String(s.id);
    if (seen[key]) return;
    seen[key] = true;
    var row = _ch399aRow(s, today, jb);
    var rec = st && st.stores ? st.stores[key] : null;
    if (rec) {
      row.helpCount = rec.count;
      row.lastDay = rec.lastDay;
      row.lastTxt = rec.lastDay ? _ch399aDate(rec.lastDay) : '';
      row.nextDay = rec.lastDay ? rec.lastDay + _ch399aParams.coolDays : 0;
      row.nextTxt = row.nextDay > today ? _ch399aDate(row.nextDay) : '';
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
function _ch399aStep(row, kind, today, cash) {
  var cost = row && row.dailyRevYuan > 0
    ? _ch399aCost(kind, row.dailyRevYuan)
    : { baseYuan: _ch399aParams[kind].baseYuan, subYuan: 0, totalYuan: 0 };
  var why = '';
  if (!row) why = '没认出这是哪家店';
  else if (_ch399aBadId(row.id) || !row.nameOk) {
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
      : '本月退菜重做花费多得和眼下的账对不上') +
      '，先把总账流水核细了再办，免得闭着眼睛花钱';
  } else if (row.nextDay > today) {
    why = '上回' + row.lastTxt + '刚给这家店办过，' +
      row.nextTxt + '之后再办下一回';
  } else if (cash == null) why = '公司现金的账还没对上，先不办';
  else if (cash < cost.totalYuan) {
    why = '这一回要花 ' + _ch399aMoney(cost.totalYuan) +
      '，公司现金只有 ' + _ch399aMoney(cash) + '，还差 ' +
      _ch399aMoney(cost.totalYuan - cash);
  }
  return {
    kind: kind, kindName: _ch399aKindNames[kind],
    baseYuan: cost.baseYuan, subYuan: cost.subYuan,
    totalYuan: cost.totalYuan,
    basisYuan: row ? row.dailyRevYuan : null,
    can: !why, why: why || '现在就可以办',
  };
}
function _ch399aChain(row, group) {
  var steps = [];
  if (!row) return steps;
  var mgrTxt = row.mgr ? '店长' + row.mgr : '这家店的店长';
  var place = [row.city, row.zone].filter(Boolean).join(' · ');
  var t1, v1;
  if (row.phase === 'closed') {
    t1 = row.name + '眼下' + row.status + '，没开门迎客，退菜重做这串眼下传不到这家店账上；重新开门了这里就会摆出来。';
    v1 = '没开门';
  } else if (row.phase === 'missing') {
    t1 = row.name + (place ? '在' + place : '') + '，退菜重做账暂缺：' +
      row.missing.join('、') + '有一格没记上。退菜重做花费或全店营收哪一头没记清就不估占比，不编退了几份菜、单份重做钱多少。';
    v1 = '暂缺';
  } else if (!row.eligible) {
    t1 = row.name + (place ? '在' + place : '') + '，本月总账里没记退菜重做花费。这家店是没退过菜、还是退菜重做没单独记账，现账没记，明说暂缺，不估占比；没有退菜重做往账上传，日常安排照常走。';
    v1 = '没记退菜重做';
  } else {
    t1 = row.name + (place ? '在' + place : '') + '，本月退菜重做花费 ' +
      _ch399aMoney(row.deductYuan) + '（' + row.deductCount + ' 笔流水），本月全店营收流水 ' +
      _ch399aMoney(row.monthRevYuan) + '，退菜重做约占全店营收的 ' + row.rateTxt +
      '。这个占比是拿本月真记的退菜重做花费除全店营收流水现算的，退了几份菜、单份重做钱多少，现账没单列，明说暂缺，不估单份重做钱。退菜重做的钱一道道从这家店账上出去，退菜重做占比就是这串的头一环。';
    v1 = '退菜重做约 ' + row.rateTxt;
  }
  steps.push({ key: 'rate', label: '一、退菜重做占营收多少', known: row.eligible, value: v1, text: t1 });
  var t2;
  if (!row.eligible) {
    t2 = row.phase === 'closed' ? row.name + '没开门，每单到手这截眼下用不上。'
      : row.name + '没记退菜重做或占比暂缺，每单里退菜重做占多少暂缺，不估。';
  } else if (row.ticketYuan == null) {
    t2 = '退菜重做约占营收 ' + row.rateTxt + '，但日营收或单量暂缺，每单到手多少先算不了，不编客单。';
  } else {
    t2 = row.name + '日营收约 ' + _ch399aMoney(row.dailyRevYuan) + '（' + row.dailyRevSrc +
      '）、一天约 ' + row.orders + ' 单，客单约 ' + _ch399aMoney(row.ticketYuan) +
      '。退菜份数现账没单列，这里照全店单量摊算估算明说：照本月退菜重做占比约 ' + row.rateTxt +
      ' 算，每单里退菜重做约占 ' + _ch399aMoney(row.perOrderDeductYuan) + '，其余约 ' +
      _ch399aMoney(row.perOrderNetYuan) + ' 是食材人工那些的。退菜重做钱是按道出去的、跟单量没直接关系，客单未必跟退菜重做花费同涨同落，这截只摆在一起看，不把客单变化都算到退菜重做头上。';
  }
  steps.push({ key: 'ticket', label: '二、每单到手多少',
    known: row.eligible && row.perOrderDeductYuan != null,
    value: row.eligible && row.perOrderDeductYuan != null ? '每单退菜重做约占 ' + _ch399aMoney(row.perOrderDeductYuan) : '暂缺', text: t2 });
  var t3;
  if (row.phase === 'closed') {
    t3 = row.name + '没开门，食材配送花费这截眼下用不上。';
  } else if (row.foodYuan == null && row.refundYuan == null && !row.lastRefundDay) {
    t3 = '现账没记食材配送，也没记退菜退款，退了几份菜、单份重做钱多少，现账没单列，明说暂缺，不编退菜份数不编单份重做钱。重做的食材先要采购配送进店，这截花费记进来，这里就摆得出对照。';
  } else {
    t3 = (row.foodYuan != null ? '本月食材配送照真记 ' + _ch399aMoney(row.foodYuan) + '（' + row.foodCountNote + '）' : '本月没记食材配送') +
      (row.refundYuan != null ? '；本月退菜退款 ' + _ch399aMoney(row.refundYuan) + '，退回去的先从这头出去' : '；本月没记退菜退款') +
      (row.lastRefundDay ? '，最近一笔退菜退款是' + row.lastRefundTxt + '，距今 ' + row.refundGapDays + ' 天' : '') +
      '。退了几份菜、单份重做钱多少，现账没记，明说暂缺，不拿食材配送花费倒推退菜份数。退的菜越多、重做的食材越贵，这截花费越厚，门店营收得先盖过它才谈得上挣钱。';
  }
  steps.push({ key: 'food', label: '三、食材配送花多少',
    known: row.foodYuan != null || row.refundYuan != null || !!row.lastRefundDay,
    value: row.foodYuan != null ? '本月食材配送花费 ' + _ch399aMoney(row.foodYuan) : '暂缺', text: t3 });
  var t4;
  if (!row.eligible) {
    t4 = row.name + '没记退菜重做，退菜重做这截还剩多少毛利暂缺，不编。' +
      (row.marginPct != null ? '昨日净利约 ' + _ch399aMoney(row.netProfitYuan) + '、约占日营收的 ' + row.marginPct + '%，先看这一截。' : '');
  } else {
    t4 = '本月退菜重做花费 ' + _ch399aMoney(row.deductYuan) +
      (row.foodYuan != null ? '，本月食材配送 ' + _ch399aMoney(row.foodYuan) + '，退菜重做约占食材配送的 ' + row.deductFoodPct + '%，两截只作对照、不重复算' : '，本月食材配送暂缺，退菜重做跟食材配送比厚不厚算不了') +
      '。' + (row.marginPct != null ? '昨日净利约 ' + _ch399aMoney(row.netProfitYuan) + '、约占日营收的 ' + row.marginPct + '%。' : '昨日净利暂缺，门店毛利还剩多少先算不了，不编。') +
      '退菜的客人回头率跟没退菜的差多少，现账没单列，明说暂缺，不编退菜重做分摊的毛利率。这截营收与花费已在总账那条路算过，这里只摆出来看，不重复算。';
  }
  steps.push({ key: 'margin', label: '四、门店毛利还剩多少', known: row.eligible,
    value: row.eligible && row.ratePct != null ? '退菜重做约 ' + row.rateTxt : '暂缺', text: t4 });
  var t5;
  if (row.phase === 'missing' || row.phase === 'closed') {
    t5 = row.name + '退菜重做这串眼下摆不全，传到账上多少先算不了；公司现金眼下 ' +
      (group.cashYuan == null ? '暂缺' : _ch399aMoney(group.cashYuan)) + '。';
  } else if (!row.eligible) {
    t5 = row.name + '没记退菜重做，这串眼下不往账上传；公司现金眼下 ' +
      (group.cashYuan == null ? '暂缺' : _ch399aMoney(group.cashYuan)) +
      (group.companyProfit ? '，' + (group.companyProfit.ymTxt || '本月') + '公司利润约 ' + _ch399aMoney(group.companyProfit.profitYuan) : '，公司本月利润暂缺') + '。';
  } else {
    t5 = row.name + '本月退菜重做花费 ' + _ch399aMoney(row.deductYuan) + '、约占本月全店营收流水的 ' + row.rateTxt +
      (group.heavyCount || group.payingCount ? '；眼下退菜重做偏厚的店 ' + group.heavyCount + ' 家、退菜重做在记的 ' + group.payingCount + ' 家，这几家本月退菜重做花费一共 ' + _ch399aMoney(group.deductTotal || 0) + '、本月全店营收流水一共 ' + _ch399aMoney(group.monthRevTotal || 0) : '') +
      '。公司现金眼下 ' + (group.cashYuan == null ? '暂缺' : _ch399aMoney(group.cashYuan)) +
      (group.companyProfit ? '，' + (group.companyProfit.ymTxt || '本月') + '公司利润约 ' + _ch399aMoney(group.companyProfit.profitYuan) : '，公司本月利润暂缺') +
      '。退菜重做先动的是客人还愿不愿意等、还回不回来，跟着动的是食材配送、退菜退款与口碑，最后才动集团现金；没记退菜重做的店不跟着一起变。';
  }
  steps.push({ key: 'money', label: '五、传到集团现金', known: row.eligible || row.phase === 'calm',
    value: row.ratePct != null && row.eligible ? '退菜重做约 ' + row.rateTxt : '暂缺', text: t5 });
  var c1 = row.dailyRevYuan > 0 ? _ch399aCost('prep', row.dailyRevYuan).totalYuan : null;
  var c2 = row.dailyRevYuan > 0 ? _ch399aCost('care', row.dailyRevYuan).totalYuan : null;
  var t6;
  if (row.phase === 'calm' && c1 != null) {
    t6 = _ch399aKindNames.prep + '眼下要花 ' + _ch399aMoney(c1) + '，' + _ch399aKindNames.care + '花 ' + _ch399aMoney(c2) + '；这一项现账没单独记、暂缺不估比例，店开着、本月全店营收流水 ' + _ch399aMoney(row.monthRevYuan) + ' 真记着，照日营收比哪头划算，现金眼下紧不紧。什么都不办就照原样走。';
  } else if (c1 == null || row.phase === 'missing' ||
      row.phase === 'closed') {
    t6 = '日营收暂缺或这家店退菜重做账暂缺，出餐复核加派与退菜客人回访哪头划算先算不了；现金先留在公司账上，等账记进来再比。';
  } else {
    t6 = '出餐复核加派眼下要花 ' + _ch399aMoney(c1) + '，现金先出去这一截，换的是出餐前多一双眼睛复核，少退几道菜；退菜客人回访花 ' +
      _ch399aMoney(c2) + '，便宜些，挨个回访退菜的客人、把话说开，客人愿意再来。什么都不办，退菜重做照原样接，约 ' +
      row.rateTxt + ' 的势头靠门店自己接；出餐复核加派跟一天营收比约是 ' +
      _ch399aRound1(c1 / Math.max(1, row.dailyRevYuan) * 100) +
      '%。哪头划算，看是出餐口复核接得住、退菜多在上桌前，还是客人已经生气、回访更实在，现金眼下紧不紧。真退菜重做、真记食材配送仍走门店那条路，这一笔不重复算。';
  }
  steps.push({ key: 'opportunity', label: '六、复核还是回访', known: c1 != null && row.canHelp,
    value: row.ratePct != null && row.eligible ? '退菜重做约 ' + row.rateTxt : '暂缺', text: t6 });
  steps.push({ key: 'people', label: '七、谁和谁连着', known: true, value: row.name,
    text: '退菜的客人多是吃着不对、等得太久的客人，菜对不对、等得久不久，先决定这家店退菜重做花费厚不厚；退菜的客人等重做的一道菜上桌，还愿不愿意再来，先决定这串接不接得住；' + mgrTxt +
      '盯着后厨出餐、定退菜怎么处置，先决定退菜重做是留客还是白花钱；后厨把退回的菜重做出来、后厨与采购配送把食材补进店，食材贵不贵、配送顺不顺，先决定重做一遍花多少钱；总部运营算清退菜重做占比与食材配送对照、哪家店适合加派复核哪家适合回访，别让每家店都硬扛。退菜重做先动的是客人还愿不愿意等与回不回来，跟着动的是出餐速度、口碑与回头客，再往后才是集团现金；拖着不理，退菜越退越多，客人越走越多。' });
  return steps;
}

function _ch399aEntryView(e, rowById, today) {
  var row = rowById[e.storeId] || null;
  var dueDay = e.day + _ch399aParams.windowDays;
  var cmp = function (label, before, now) {
    if (before == null && now == null) {
      return label + '办时暂缺、眼下暂缺';
    }
    return label + '办时' + (before == null ? '暂缺' : before) +
      '、眼下' + (now == null ? '暂缺' : now);
  };
  var parts = [
    cmp('退菜重做样子', _ch399aPhaseNames[e.phaseBefore],
      row ? row.phaseName : null),
    cmp('退菜重做占比', e.ratePctBefore == null ? null : (e.ratePctBefore == null ? '暂缺' : e.ratePctBefore > 0 ? e.ratePctBefore + '%' : '<0.1%'),
      row && row.ratePct != null && row.eligible
        ? row.rateTxt : null),
    cmp('本月退菜重做花费', e.deductYuanBefore == null ? null : _ch399aMoney(e.deductYuanBefore),
      row && row.deductYuan != null ? _ch399aMoney(row.deductYuan) : null),
    cmp('本月全店营收流水', _ch399aMoney(e.monthRevYuanBefore),
      row && row.monthRevYuan != null
        ? _ch399aMoney(row.monthRevYuan) : null),
    cmp('日营收', _ch399aMoney(e.dailyRevBefore),
      row && row.dailyRevYuan != null
        ? _ch399aMoney(row.dailyRevYuan) : null),
  ].filter(Boolean);
  var text = _ch399aDate(e.day) + '给' + e.storeName + '办了' + e.kindName +
    '（单号 ' + e.docNo + '），花了' +
    _ch399aMoney(e.totalYuan) + '；' + parts.join('；') +
    (!row ? '。这家店眼下不在门店名单上，变化先对照不了。'
      : today >= dueDay
        ? '。已经满一个月，变化只对照，不都算到这一笔头上。'
        : '。还没满一个月，' + _ch399aDate(dueDay) + '再回看，变化只对照。');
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
    totalYuan: e.totalYuan, day: e.day, dateTxt: _ch399aDate(e.day),
    dueTxt: _ch399aDate(dueDay), due: today >= dueDay,
    text: text,
  };
}
function _ch399aReview(st, rowById, today) {
  var P = _ch399aParams;
  var history = st ? st.entries.map(function (e) {
    return _ch399aEntryView(e, rowById, today);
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
      _ch399aMoney(recent.totalYuan) + '；再往前一个月办过' +
      earlier.count + '回，共花' + _ch399aMoney(earlier.totalYuan) +
      '。每回办时退菜重做占比多少、本月退菜重做花费多少、本月全店营收流水多少，' +
      '眼下各是多少，都在下面对照。'
    : '近一个月还没亲手给哪家店办出餐复核加派或退菜客人回访' +
      (earlier.count
        ? '；再往前一个月办过' + earlier.count + '回，共花' +
          _ch399aMoney(earlier.totalYuan) + '。'
        : '；哪家店退菜重做偏厚，就亲手办一回，一个月后回看。');
  return { recent: recent, earlier: earlier, text: text, history: history };
}

/* ---------- 只读现状 ---------- */
function chain399aView(selId) {
  var P = _ch399aParams;
  var today = _ch399aDay();
  var cash = _ch399aCash();
  var st = _ch399aPeek();
  var book = _ch399aBook(today, st);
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
    companyProfit: _ch399aCompanyProfit(),
  };
  var want = selId != null && selId !== '' ? String(selId) : _ch399aSelId;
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
    missing.push('门店名单暂缺，哪家店退菜重做偏厚先看不了，不编退菜重做花费。');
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
  var review = _ch399aReview(st, rowById, today);
  var text;
  if (!book.rows.length) {
    text = '门店名单还没对上，退菜重做这串先看不了，不编比例、不编退菜重做花费。';
  } else {
    text = '门店名单上 ' + book.storeCount + ' 家店，退菜重做偏厚的 ' +
      book.heavyCount + ' 家、退菜重做在记的 ' + book.payingCount + ' 家' +
      (book.deductTotal != null
        ? '，这几家本月退菜重做花费一共 ' + _ch399aMoney(book.deductTotal) +
          '、本月全店营收流水一共 ' + _ch399aMoney(book.monthRevTotal) : '') +
      '。眼下看的是' + sel.name + '（' + sel.phaseName + '）' +
      (sel.eligible && sel.ratePct != null
        ? '，本月退菜重做花费 ' + _ch399aMoney(sel.deductYuan) +
          '、约占本月全店营收流水的 ' + sel.rateTxt
        : '') +
      '。' + (cash == null ? '' : '公司现金眼下 ' + _ch399aMoney(cash) + '。');
  }
  return {
    known: book.rows.length > 0, day: today, dateTxt: _ch399aDate(today),
    cashYuan: cash, group: group,
    rows: book.rows.slice(0, P.topRows), allRows: book.rows,
    selId: sel ? sel.id : '', sel: sel,
    chain: sel ? _ch399aChain(sel, group) : [],
    steps: sel ? {
      prep: _ch399aStep(sel, 'prep', today, cash),
      care: _ch399aStep(sel, 'care', today, cash),
    } : null,
    history: review.history, review: review,
    missing: missing, text: text,
  };
}
function _ch399aGate(fee, opts, what) {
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
      _ch399aMoney(fee) + '，没确认之前一分钱不动。',
  };
}
function _ch399aGateRollback(opts) {
  try {
    if (typeof governanceMajorGateRollback === 'function') {
      governanceMajorGateRollback(opts);
    }
  } catch (e) {}
}
function _ch399aGateCommit(opts) {
  try {
    if (typeof governanceMajorGateCommit === 'function') {
      governanceMajorGateCommit(opts);
    }
  } catch (e) {}
}
/* 公司现金一处出钱：出餐复核加派与退菜客人回访的办
 * 事费只从这里走，misc 科目、挂这家店编号。付不出去
 * 整笔不动。 */
function _ch399aPayCompany(total, why, storeId) {
  try {
    return !!(typeof GAME !== 'undefined' && GAME.mut && GAME.mut.money &&
      typeof GAME.mut.money.spend === 'function' &&
      GAME.mut.money.spend(total, why,
        { acct: 'misc', bizRef: { type: 'chain399a', id: storeId },
          memo: why }));
  } catch (e) { return false; }
}
/* 付了钱记录却没留住时的退回：照原金额退回公司现金、
 * 摘要写清退回与单号，不冒充干预凭证；退不回去就明
 * 说，不装没事。 */
function _ch399aRefundCompany(total, docNo, bizId) {
  try {
    var why = '办事费退回（单号 ' + docNo + '）';
    return !!(typeof GAME !== 'undefined' && GAME.mut && GAME.mut.money &&
      typeof GAME.mut.money.earn === 'function' &&
      GAME.mut.money.earn(total, why,
        { acct: 'misc', bizRef: { type: 'chain399a', id: bizId },
          memo: why }));
  } catch (e) { return false; }
}
/* 付钱后验记录存活：照白名单再收一遍后这张单还在，
 * 才算真办成；不在就是快照越界被清洗丢掉，须退钱。 */
function _ch399aRecordAlive(docNo) {
  var st = _ch399aPeek();
  return !!(st && Array.isArray(st.entries) &&
    st.entries.some(function (e) { return e.docNo === docNo; }));
}

/* ---------- 亲手干预：出餐复核加派 / 退菜客人回访（两步确认） ---------- */
function chain399aHelp(storeId, kindName, confirmed, opts) {
  opts = (opts && typeof opts === 'object' && !Array.isArray(opts)) ? opts : {};
  var kind = _ch399aKindId(kindName);
  if (!kind) {
    return _ch399aReject('kind',
      '没认出办哪一件，先选出餐复核加派还是退菜客人回访再办，钱一分没动。');
  }
  var view0 = chain399aView(storeId);
  var row0 = view0.sel;
  if (!row0 || (String(row0.id) !== String(storeId) &&
      row0.name !== String(storeId))) {
    return _ch399aReject('store',
      '门店名单上没认出这家店，先选一家再办，钱一分没动。');
  }
  var today = _ch399aDay();
  var view = view0;
  var row = row0;
  var step = view.steps ? view.steps[kind] : null;
  if (!step || !step.can) {
    return _ch399aReject('help',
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
    _ch399aConfirm = confirmKey421;
    _ch399aSelId = row.id;
    return _ch399aReject('confirm',
      '真要给' + row.name + '办' + step.kindName + '吗？' + _ch399aSnapTxt(row) + '，日营收约 ' + _ch399aMoney(row.dailyRevYuan) +
      '。' + (kind === 'prep'
        ? '给退菜重做加一道菜、后厨人手排好，办事底钱 '
        : '给退菜的客人回访安抚，办事底钱 ') +
      _ch399aMoney(step.baseYuan) + '、跑动花费 ' +
      _ch399aMoney(step.subYuan) + '，一共 ' +
      _ch399aMoney(step.totalYuan) +
      '，钱从公司现金出。这一笔只记你亲手办过这件事和当时退菜重做，' +
      '不改总账流水、不改出餐安排、不替门店记食材配送，真退菜重做真记食材配送仍走门店那条路，' +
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
  if (_ch399aConfirm.indexOf(askedKey) === 0 &&
      _ch399aConfirm !== confirmKey421) {
    var askedYuan = +String(_ch399aConfirm).split(':')[2];
    _ch399aConfirm = confirmKey421;
    _ch399aSelId = row.id;
    return _ch399aReject('confirm',
      '这一回和刚才问你时对不上了：刚才一共 ' +
      _ch399aMoney(askedYuan) + '，眼下一共 ' +
      _ch399aMoney(step.totalYuan) +
      '，钱一分没动。照眼下再确认一遍，确认了才办。',
      { needConfirm: true, storeId: row.id, kind: kind,
        askedYuan: askedYuan, totalYuan: step.totalYuan });
  }
  var gateOpts = {
    confirm: true, founderConfirmed: opts.founderConfirmed === true,
  };
  var gate = _ch399aGate(step.totalYuan, gateOpts, '这一回干预');
  if (gate) { _ch399aMsg = gate.msg; return gate; }
  var hadKey = _ch399aHasState();
  var st = _ch399aEnsure();
  var undoKey = function () {
    if (!hadKey) {
      try { delete GAME.state.cross.chain399a; } catch (e) {}
    }
  };
  if (!st) {
    _ch399aGateRollback(gateOpts);
    return _ch399aReject('state', '眼下记不下这一笔，过会儿再试，钱一分没动。');
  }
  var fresh = chain399aView(row.id);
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
    _ch399aGateRollback(gateOpts);
    return _ch399aReject('help',
      row.name + '眼下的账和刚才对不上，先不办，钱一分没动。',
      { storeId: row.id, kind: kind });
  }
  row = freshRow;
  step = freshStep;
  st = _ch399aEnsure() || st;
  var seq = _ch399aNextSeq(st);
  var docNo = _ch399aDocPrefix[kind] + '-' + _ch399aYmd(today) + '-' +
    String(seq).padStart(3, '0');
  var basis = row.name + _ch399aSnapTxt(row) + '，日营收约 ' + _ch399aMoney(row.dailyRevYuan) +
    '；亲手办' + step.kindName + '，底钱 ' +
    _ch399aMoney(step.baseYuan) + '、跑动花费 ' +
    _ch399aMoney(step.subYuan) +
    '，钱从公司现金出，不改总账流水与退菜重做安排，真退菜重做真记食材配送仍走门店那条路。';
  var why = row.deductYuan != null
    ? step.kindName + ' ' + row.name +
      ' 退菜重做占比' + row.ratePct + '% 本月退菜重做花费' + row.deductYuan + '元' +
      ' 本月营收' + row.monthRevYuan + '元 ' + row.deductCount +
      '笔 日营收' + row.dailyRevYuan + '元 ' + (row.orders || 0) + '单' +
      '（单号 ' + docNo + '）'
    : step.kindName + ' ' + row.name +
      ' 本月营收' + row.monthRevYuan + '元 日营收' + row.dailyRevYuan +
      '元 ' + (row.orders || 0) + '单（单号 ' + docNo + '）';
  if (!_ch399aPayCompany(step.totalYuan, why, row.rawId)) {
    undoKey();
    _ch399aGateRollback(gateOpts);
    return _ch399aReject('settle',
      '这一回的钱没能付出去，干预没办成，钱一分没动，稍后再试。',
      { storeId: row.id, kind: kind });
  }
  st.seq = Math.max(Math.min(st.seq || 0, 999999999), seq);
  st.entries.unshift({
    id: 'chain399a-' + seq, docNo: docNo, kind: kind,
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
  var _cleaned = _ch399aPeek();
  if (_cleaned) GAME.state.cross.chain399a = _cleaned;
  if (!_ch399aRecordAlive(docNo)) {
    var refunded = _ch399aRefundCompany(step.totalYuan, docNo, row.rawId);
    _ch399aGateRollback(gateOpts);
    undoKey();
    _ch399aConfirm = '';
    return _ch399aReject('settle',
      refunded
        ? '这一回的账没能记稳，办事费已退回公司现金，先不办，稍后再试。'
        : '这一回的账没能记稳，办事费退回也失败了，先别重复办，核对公司现金流水（单号 ' + docNo + '）再说。',
      { storeId: row.id, kind: kind });
  }
  _ch399aGateCommit(gateOpts);
  _ch399aConfirm = '';
  _ch399aSelId = row.id;
  try {
    if (typeof feedAdd === 'function') {
      feedAdd('运营管理中心', '退菜重做',
        '亲手给' + row.name + '办了' + step.kindName + '，花了 ' +
        _ch399aMoney(step.totalYuan) + '（单号 ' + docNo +
        '）；当时' + _ch399aSnapTxt(row) + '，一个月后回看对照。',
        '经营');
    }
  } catch (e) {}
  _ch399aMsg = '✓ ' + _ch399aDate(today) + '，给' + row.name +
    '办了' + step.kindName + '（单号 ' + docNo + '），花了 ' +
    _ch399aMoney(step.totalYuan) + '（底钱 ' +
    _ch399aMoney(step.baseYuan) + '、跑动花费 ' +
    _ch399aMoney(step.subYuan) + '）；当时' + _ch399aSnapTxt(row) + '，' +
    _ch399aDate(today + _ch399aParams.coolDays) +
    '回看当时与眼下对照。同一家店隔三十天再办下一回。';
  return {
    ok: true, docNo: docNo, kind: kind, kindName: step.kindName,
    storeId: row.id, storeName: row.name,
    phaseBefore: row.phase, ordersBefore: row.orders,
    deductYuanBefore: row.deductYuan, ratePctBefore: row.ratePct,
    dailyRevBefore: row.dailyRevYuan,
    baseYuan: step.baseYuan, subYuan: step.subYuan,
    totalYuan: step.totalYuan,
    dateTxt: _ch399aDate(today), basis: basis, msg: _ch399aMsg,
  };
}
function chain399aAct(act, arg, confirmed) {
  var kind = _ch399aKindId(act);
  if (kind) {
    var storeId = arg && typeof arg === 'object' ? arg.storeId : arg;
    return chain399aHelp(storeId, kind, confirmed === true,
      { founderConfirmed: confirmed === true });
  }
  return { ok: false, reason: 'act', msg: '这件事先不做，退菜重做这串慢慢看。' };
}

/* ---------- 卡片：退菜重做怎么传到账上（只看不落键） ---------- */
function _ch399aBtnStyle(disabled, active) {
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
function _ch399aHeadStyle() {
  return 'margin-top:10px;font-weight:700;color:#E8C87E;overflow-wrap:anywhere';
}
function _ch399aSubStyle() {
  return 'opacity:.82;font-size:12px;color:#D8E2DC;overflow-wrap:anywhere';
}
function _ch399aRowHtml(label, amountTxt, note) {
  return '<div style="box-sizing:border-box;display:flex;flex-wrap:wrap;' +
    'justify-content:space-between;gap:4px 12px;min-width:0;' +
    'padding:4px 0;border-top:1px solid rgba(216,178,106,.28)">' +
    '<span style="flex:1 1 160px;min-width:0;overflow-wrap:anywhere">' +
    _ch399aEsc(label) +
    (note ? ' <span style="' + _ch399aSubStyle() + '">' +
      _ch399aEsc(note) + '</span>' : '') +
    '</span><span style="flex:0 1 auto;min-width:0;text-align:right;' +
    'font-weight:700;overflow-wrap:anywhere;color:#E8C87E">' +
    _ch399aEsc(amountTxt) + '</span></div>';
}
function chain399aCardHTML() {
  var view = chain399aView();
  var html = '<div class="chain399a-card" style="' +
    'box-sizing:border-box;min-width:0;overflow-wrap:anywhere;' +
    'background:linear-gradient(165deg,rgba(20,36,44,.92),' +
    'rgba(24,42,50,.88) 58%,rgba(18,32,40,.92));' +
    'backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);' +
    'border:1px solid rgba(216,178,106,.45);' +
    'border-left:4px solid #C99A3C;border-radius:16px;' +
    'padding:12px;color:#F3EAD8">';
  html += '<div style="' + _ch399aSubStyle() + '">' +
    '总部运营把退菜重做这串摆开看：退菜重做占营收多少、食材配送花多少作对照、每单到手多少、' +
    '门店毛利还剩多少、传到集团现金多少；' +
    '哪家店退菜重做偏厚，就亲手办出餐复核加派、或退菜客人回访。' +
    '</div>';
  if (_ch399aMsg) {
    html += '<div role="status" style="margin:6px 0;overflow-wrap:anywhere">' +
      _ch399aEsc(_ch399aMsg) + '</div>';
  }
  html += '<div style="margin:6px 0;overflow-wrap:anywhere">' +
    _ch399aEsc(view.text) + '</div>';
  html += '<div style="' + _ch399aHeadStyle() + '">▲ 哪家店退菜重做偏厚</div>';
  if (!view.rows.length) {
    html += '<div style="' + _ch399aSubStyle() + ';padding:2px 0">' +
      '门店名单暂缺，排行先空着，不编哪家退菜重做偏厚。' + '</div>';
  }
  var rowsShown = (_ch399aShowAll && view.allRows) ? view.allRows : view.rows;
  if (view.allRows && view.allRows.length > view.rows.length) {
    html += '<div style="' + _ch399aSubStyle() + ';padding:2px 0">' +
      (_ch399aShowAll
        ? '门店名单上一共 ' + view.allRows.length + ' 家店，全摆出来了。'
        : '先摆最要紧的 ' + view.rows.length + ' 家店，还有 ' +
          (view.allRows.length - view.rows.length) +
          ' 家店没摆出来。') + '</div>';
    html += '<button type="button" data-ch399a-act="more" style="' +
      _ch399aBtnStyle(false, _ch399aShowAll) + '">' +
      (_ch399aShowAll ? '收起，只看最要紧的 ' + view.rows.length + ' 家店'
        : '展开全部 ' + view.allRows.length + ' 家店，挨个都能选') +
      '</button>';
  }
  rowsShown.forEach(function (r) {
    var active = r.id === view.selId;
    html += '<div style="box-sizing:border-box;min-width:0;padding:5px 0;' +
      'border-top:1px solid rgba(216,178,106,.28)">';
    html += _ch399aRowHtml(
      (r.canHelp ? '▲ ' : '● ') + r.name,
      r.phaseName + (r.eligible && r.ratePct != null
        ? ' · 退菜重做约 ' + r.rateTxt : ''),
      [[[r.city, r.zone].filter(Boolean).join(' · '),
        r.mgr ? '店长' + r.mgr : '',
        r.orders ? '一天约 ' + r.orders + ' 单' : '',
        r.staff ? '店员 ' + r.staff + ' 人（退菜几份现账没记）' : '',
        r.deductYuan != null && r.eligible
          ? '本月退菜重做花费 ' + _ch399aMoney(r.deductYuan) : '']
        .filter(Boolean).join('，'),
       r.lastDay ? '上回' + r.lastTxt + '办过' +
         (r.nextTxt ? '，' + r.nextTxt + '之后再办' : '') : '',
      ].filter(Boolean).join('；'));
    html += '<button type="button" data-ch399a-act="sel|' +
      _ch399aEsc(encodeURIComponent(r.id)) +
      '" aria-pressed="' + (active ? 'true' : 'false') + '" style="' +
      _ch399aBtnStyle(false, active) + '">' +
      (active ? '● 正在看这家' : '◆ 看这家') + ' · ' +
      _ch399aEsc(r.name) + '</button>';
    html += '</div>';
  });
  if (view.sel) {
    html += '<div style="' + _ch399aHeadStyle() + '">☰ ' +
      _ch399aEsc(view.sel.name) + '这一串</div>';
    view.chain.forEach(function (s) {
      html += _ch399aRowHtml(s.label, s.value, '');
      html += '<div style="' + _ch399aSubStyle() + ';padding:2px 0">' +
        _ch399aEsc(s.text) + '</div>';
    });
  }
  view.missing.forEach(function (m) {
    html += '<div style="' + _ch399aSubStyle() + ';padding:2px 0">' +
      _ch399aEsc(m) + '</div>';
  });
  if (view.sel && view.steps) {
    var sel = view.sel;
    html += '<div style="' + _ch399aHeadStyle() + '">¥ 亲手干预 · ' +
      _ch399aEsc(sel.name) + '</div>';
    html += '<div style="margin:4px 0;overflow-wrap:anywhere">' +
      '钱从公司现金出、记在这家店名下；这一笔只记干预本身与当时退菜重做占比，' +
      '不改总账流水与退菜重做安排，不替门店记食材配送，一个月后回看当时与眼下对照。' +
      '</div>';
    _ch399aKinds.forEach(function (kind) {
      var step = view.steps[kind];
      var confirming = _ch399aConfirm.indexOf(kind + ':' + sel.id + ':') === 0;
      html += '<div style="display:flex;flex-wrap:wrap;min-width:0">';
      if (confirming) {
        html += '<span style="flex:1 1 220px;min-width:0;margin:4px 0;' +
          'overflow-wrap:anywhere">真要给' + _ch399aEsc(sel.name) +
          '办' + step.kindName + '吗？一共 ' + _ch399aMoney(step.totalYuan) +
          '，钱从公司现金出。</span>';
        html += '<button type="button" data-ch399a-act="yes|' + kind + '|' +
          _ch399aEsc(encodeURIComponent(sel.id)) + '" style="' +
          _ch399aBtnStyle(false, true) + '">¥ 就这样办</button>';
        html += '<button type="button" data-ch399a-act="no" style="' +
          _ch399aBtnStyle(false, false) + '">✦ 再想想</button>';
      } else {
        html += '<button type="button" data-ch399a-act="ask|' + kind + '|' +
          _ch399aEsc(encodeURIComponent(sel.id)) + '"' +
          (step.can ? '' : ' disabled') + ' style="' +
          _ch399aBtnStyle(!step.can, false) + '">¥ ' + step.kindName +
          ' · ' + _ch399aMoney(step.totalYuan) + '</button>';
      }
      html += '</div>';
      html += '<div style="' + _ch399aSubStyle() + ';padding:2px 0">' +
        step.kindName + '，底钱 ' +
        _ch399aMoney(step.baseYuan) + '、跑动花费 ' +
        _ch399aMoney(step.subYuan) + '；' +
        _ch399aEsc(step.why) + '。</div>';
    });
  }
  html += '<div style="' + _ch399aHeadStyle() + '">☰ 一个月回看</div>';
  html += '<div style="margin:4px 0;overflow-wrap:anywhere">' +
    _ch399aEsc(view.review.text) + '</div>';
  if (view.history.length > 6) {
    html += '<div style="' + _ch399aSubStyle() + ';padding:2px 0">' +
      '流水一共 ' + view.history.length + ' 笔，先摆最近 6 笔，还有 ' +
      (view.history.length - 6) + ' 笔更早的没摆出来。</div>';
  }
  view.history.slice(0, 6).forEach(function (e) {
    html += '<div style="' + _ch399aSubStyle() + ';padding:2px 0">' +
      _ch399aEsc(e.text) + '</div>';
  });
  html += '</div>';
  return html;
}
function chain399aBind(root, rerender) {
  if (!root || !root.querySelectorAll) return;
  var done = function (m) {
    _ch399aMsg = m || '';
    if (typeof rerender === 'function') rerender();
    else if (root) { root.innerHTML = chain399aCardHTML(); chain399aBind(root); }
  };
  root.querySelectorAll('[data-ch399a-act]').forEach(function (b) {
    if (b._ch399aBound) return; /* 同一按钮绑两次会点一次办两遍 */
    b._ch399aBound = true;
    b.addEventListener('click', function () {
      var act = String(b.getAttribute('data-ch399a-act') || '');
      var parts = act.split('|');
      var r = null;
      var decode = function (v) {
        try { return decodeURIComponent(v || ''); } catch (e) { return v || ''; }
      };
      if (act === 'more') {
        _ch399aShowAll = !_ch399aShowAll;
        done('');
        return;
      } else if (parts[0] === 'sel') {
        _ch399aSelId = decode(parts[1]);
        _ch399aConfirm = '';
        done('');
        return;
      } else if (parts[0] === 'ask') {
        r = chain399aHelp(decode(parts[2]), parts[1]);
        if (!r || !r.needConfirm) _ch399aConfirm = '';
      } else if (parts[0] === 'yes') {
        r = chain399aHelp(decode(parts[2]), parts[1], true,
          { founderConfirmed: true });
        if (!r || !r.needConfirm) _ch399aConfirm = '';
      } else if (act === 'no') {
        _ch399aConfirm = '';
        done('先不办，钱还留在公司现金里，这家店退菜重做照原样接。');
        return;
      }
      done(r && r.msg);
    });
  });
}
/* 总部总览挂载：整张卡摆到眼前，办完事重画。 */
function chain399aMount(el, rerender) {
  if (!el || typeof document === 'undefined' || !document.createElement) return false;
  var card = document.createElement('div');
  card.className = 'miniCard glass';
  card.style.marginBottom = '12px';
  card.innerHTML = '<h4>退菜重做怎么传到账上</h4><div id="chain399aCardBox"></div>';
  el.appendChild(card);
  var box = card.querySelector ? card.querySelector('#chain399aCardBox') : null;
  if (!box) return false;
  var draw = function () {
    box.innerHTML = chain399aCardHTML();
    chain399aBind(box, typeof rerender === 'function' ? rerender : draw);
  };
  draw();
  return true;
}
/* ================= 退菜重做怎么传到账上结束 v3.99 ================= */
