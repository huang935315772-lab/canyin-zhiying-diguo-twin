/* ================= 后厨工位哪一环最吃紧（sandbox/kitchen431.js）v4.31 =================
 * 阶段二门店运营深化一步（照 design-history/
 * STORE-OPERATIONS.md「厨房真生产」与
 * HARDCORE-POSITIONING.md 决策有成本风险收益）：后厨不是
 * 一个效率数字，备料、烹制、装盘、出餐四个工位挨个看，
 * 哪一环压得最紧摆到总部卡上；老板亲手选一件办——高峰
 * 加派或工位疏通，钱真从公司现金出、留单号凭证；一个
 * 月后回看当时与眼下对照。
 *   ① 只读现账，暂缺明说不编数：门店名单与总账流水原
 *      格守卫读取。单量读昨日结算单量、没有再读今日进
 *      店人数；店员人数读门店名单这家店记的人数；每人
 *      一天约多少单拿单量除人数现算；本月营收认门店营
 *      收科目（rev_store）进账、退款冲减照净额；本月
 *      设备维保花费认摘要写设备/维保/检修/维修的花费、
 *      退款冲减照净额，只作对照——这笔钱已在总账算
 *      过，这里不重复算。四个工位各自做了多少单、等了
 *      多久，现账没单列，明说暂缺；工位吃紧不吃紧照单
 *      量、人手、设备维保花费与顾客评分这几样真账看，
 *      不编工位单量、不编出餐分钟数。只看不落键，不替
 *      总账和门店账落键。
 *   ② 亲手干预两件选一件：高峰加派或工位疏通，先问一
 *      句确认了才真办，钱只从公司现金一处出（misc 科
 *      目、挂本卡编号）留单号，只记干预与办时样子，不
 *      改总账流水、不改排班、不替门店记维保花费；本卡
 *      干预流水挂本卡编号、不进设备维保花费重复认。干
 *      预可办只认真实账：店开着门、本月营收真流水大于
 *      零、单量与店员人数都记着（瓶颈看得清）就能办，
 *      没单独记设备维保花费就明说暂缺、不挡干预；没开
 *      门、营收或单量人手暂缺的店不花这笔钱。
 *   ③ 同店隔三十天再办下一回（两件合算冷却）；账暂
 *      缺、现金不够整笔不动明说为什么；大额另过既有重
 *      大事项核对，没确认一分不动。两步确认记金额、日
 *      子与当时样子，变价、隔日或样子变了拒绝重确认不
 *      扣款。
 *   ④ 一个月回看只读现账对照，只看变化不归因。
 * 状态挂 GAME.state.cross.kitchen431（格式仍为 1），懒
 * 建只看不落键，旧档照常打开。读档清洗白名单验真：记
 * 录须与公司流水凭证对得上才留（流水已滚动淘汰的除
 * 外），假记录抢不走凭证；entries 丢失但凭证还在时照
 * 凭证重建，冷却与单号不失效重扣；已退回的不复活。
 * 文案只写游戏世界里的事，日期年月日，按钮不小于
 * 44px。
 * 集成（集成组）：
 *   - 拼版位置：排在 chain430.js 之后（无硬依赖，守卫
 *      typeof）；加块同步改前一区块 end，并同步 twin
 *      仓库 sandbox/ 镜像再拼版；
 *   - 总部 hq.js 加 kitchen431Box 容器调
 *      kitchen431Mount(容器)，卡上按钮由本文件自己绑
 *      定处理；
 *   - save.js 登记豁免一行（豁免表加 kitchen431: 1）
 *      与恢复一行（kitchen431Restore(_saveClone(
 *      g.cross.kitchen431))，旧档传 undefined 清残留）。
 * 函数名查重：kitchen431 / _k431 前缀在 sandbox 内无重
 * 名（2026-12-18 grep 核过）。 */
var _k431Params = {
  coolDays: 30,           /* 同一家店隔这么久再办下一回 */
  windowDays: 30,         /* 回看对照：近一个月对再往前一个月 */
  entryCap: 60,           /* 干预记录留最近这么多笔 */
  topRows: 8,             /* 卡上先摆最要紧的这么多家 */
  peak: { baseYuan: 900, revPct: 3, capYuan: 3600 },
  flow: { baseYuan: 650, revPct: 3, capYuan: 2600 },
};
var _k431Kinds = ['peak', 'flow'];
var _k431KindNames = { peak: '高峰加派', flow: '工位疏通' };
var _k431DocPrefix = { peak: 'KQ', flow: 'KS' };
var _k431Stations = [
  { key: 'prep', name: '备料' },
  { key: 'cook', name: '烹制' },
  { key: 'plate', name: '装盘' },
  { key: 'serve', name: '出餐' },
];
var _k431LevelNames = { 3: '吃紧', 2: '偏紧', 1: '转得开' };
var _k431PhaseNames = { tight: '瓶颈吃紧', busy: '瓶颈偏紧',
  calm: '后厨转得开', closed: '没开门', missing: '后厨账暂缺' };
var _k431SelId = '';    /* 卡上点选的店，只存页面变量 */
var _k431Msg = '';
var _k431Confirm = '';  /* 先问一句时记下种类、店、金额、日子与当时样子，只记在眼前 */
var _k431ShowAll = false; /* 排行展开全部店，只存页面变量 */

/* ---------- 小工具 ---------- */
function _k431Esc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
  });
}
function _k431Num(v, lo, hi, dft) {
  var n = +v;
  if (!isFinite(n)) return dft;
  return Math.max(lo, Math.min(hi, n));
}
function _k431Round1(n) { return Math.round((+n || 0) * 10) / 10; }
function _k431Day() {
  try {
    var d = +GAME.state.time.day;
    if (isFinite(d) && d >= 1 && d <= 100000) return Math.floor(d);
  } catch (e) {}
  try { return (typeof gDay !== 'undefined' && isFinite(+gDay)) ? Math.floor(+gDay) : 214; }
  catch (e) { return 214; }
}
/* 日历锚点：第 1 天 = 2026年5月4日（store.js 唯一来源） */
function _k431Date(day) {
  try { if (typeof fmtDate === 'function') return fmtDate(day); } catch (e) {}
  var dt = new Date(2026, 4, 4 + (Math.floor(day) - 1));
  return dt.getFullYear() + '年' + (dt.getMonth() + 1) + '月' + dt.getDate() + '日';
}
function _k431Ymd(day) {
  var dt = new Date(2026, 4, 4 + (Math.floor(day) - 1));
  try { if (typeof gameDate === 'function') dt = gameDate(day); } catch (e) {}
  return dt.getFullYear() + String(dt.getMonth() + 1).padStart(2, '0') +
    String(dt.getDate()).padStart(2, '0');
}
function _k431Ym(day) {
  var dt = new Date(2026, 4, 4 + (Math.floor(day) - 1));
  try { if (typeof gameDate === 'function') dt = gameDate(day); } catch (e) {}
  return dt.getFullYear() + '-' + String(dt.getMonth() + 1).padStart(2, '0');
}
function _k431Money(yuan) {
  var n = Math.round(+yuan || 0);
  return (n < 0 ? '-¥' : '¥') + Math.abs(n).toLocaleString('zh-CN');
}
function _k431State() {
  try {
    return (typeof GAME !== 'undefined' && GAME && GAME.state &&
      typeof GAME.state === 'object') ? GAME.state : null;
  } catch (e) { return null; }
}
function _k431IsObj(v) { return !!v && typeof v === 'object' && !Array.isArray(v); }
/* 账上读到的数：是有限数才认，读不到返回 null（暂缺，不编） */
function _k431ReadNum(v, lo, hi) {
  if (typeof v !== 'number' || !isFinite(v)) return null;
  if (v < lo || v > hi) return null;
  return v;
}
function _k431Cash() {
  var st = _k431State();
  var c = st && st.money ? st.money.cash : null;
  return (typeof c === 'number' && isFinite(c)) ? c : null;
}
function _k431Reject(reason, msg, extra) {
  var r = { ok: false, reason: reason, msg: msg };
  if (extra) Object.keys(extra).forEach(function (k) { r[k] = extra[k]; });
  _k431Msg = msg;
  return r;
}
function _k431KindId(v) {
  if (_k431Kinds.indexOf(v) >= 0) return v;
  var hit = null;
  _k431Kinds.forEach(function (k) {
    if (_k431KindNames[k] === v) hit = k;
  });
  return hit;
}
function _k431BadId(id) {
  return id == null || String(id) === '' || String(id) === '__proto__' ||
    String(id) === 'constructor' || String(id) === 'prototype' ||
    !/^[\w-]{1,64}$/.test(String(id));
}
function _k431StationName(key) {
  var hit = '';
  _k431Stations.forEach(function (s) { if (s.key === key) hit = s.name; });
  return hit;
}
function _k431StationKey(name) {
  var hit = null;
  _k431Stations.forEach(function (s) { if (s.name === name) hit = s.key; });
  return hit;
}
/* 办事花费：底钱加照日营收算的跑动花费，封顶；清洗
 * 时照同一规矩重算对平。 */
function _k431Cost(kind, dailyRevYuan) {
  var kp = _k431Params[kind];
  var basis = Math.max(0, Math.round(+dailyRevYuan || 0));
  var sub = Math.round(basis * kp.revPct / 100 / 100) * 100;
  var total = Math.min(kp.capYuan, kp.baseYuan + sub);
  return { baseYuan: kp.baseYuan, subYuan: total - kp.baseYuan,
    totalYuan: total };
}
/* 四个工位吃紧不吃紧：照单量、人手、设备维保花费、
 * 顾客评分这几样真账看。单量人手有一头暂缺就整串暂
 * 缺，不编工位单量。同一套规矩清洗时重算对平。 */
function _k431StationLevels(orders, staff, maintYuan, monthRevYuan, rating) {
  if (!(orders > 0) || !(staff > 0)) return null;
  var ops = orders / staff; /* 每人一天约多少单，现算 */
  var maintRate = maintYuan != null && monthRevYuan > 0
    ? maintYuan / monthRevYuan * 100 : null;
  var lv = {};
  lv.prep = ops >= 20 ? 3 : ops >= 13 ? 2 : 1;
  lv.cook = ops >= 15 ? 3 : ops >= 10 ? 2 : 1;
  if (maintRate != null && maintRate >= 3) lv.cook = Math.min(3, lv.cook + 1);
  else if (maintRate != null && maintRate >= 1.5 && ops >= 10) lv.cook = 3;
  lv.plate = ops >= 17 ? 3 : ops >= 11 ? 2 : 1;
  lv.serve = ops >= 19 ? 3 : ops >= 12 ? 2 : 1;
  if (rating != null && rating > 0 && rating < 4 && ops >= 10) {
    lv.serve = Math.max(lv.serve, 2);
  }
  var order = ['cook', 'plate', 'prep', 'serve']; /* 一样吃紧先认靠前这一环 */
  var bottle = order[0];
  order.forEach(function (k) { if (lv[k] > lv[bottle]) bottle = k; });
  return { levels: lv, bottleneck: bottle, level: lv[bottle],
    ops: _k431Round1(ops),
    maintRatePct: maintRate == null ? null : _k431Round1(maintRate) };
}
function _k431PhaseOfLevel(level) {
  return level >= 3 ? 'tight' : level === 2 ? 'busy' : 'calm';
}
function _k431SnapTxt(row) {
  if (!row) return '后厨账暂缺';
  return '瓶颈在' + row.bottleneckName + '（' +
    _k431LevelNames[row.bottleneckLevel] + '），一天约 ' + row.orders +
    ' 单、' + row.staff + ' 个人在岗，每人一天约 ' + row.ops + ' 单' +
    (row.maintYuan != null
      ? '，本月设备维保花费 ' + _k431Money(row.maintYuan) +
        (row.maintRatePct != null
          ? '、约占本月营收流水的 ' + row.maintRatePct + '%' : '')
      : '，本月设备维保花费现账没单独记、暂缺');
}
function _k431HasState() {
  try {
    return !!(typeof GAME !== 'undefined' && GAME.state && GAME.state.cross &&
      GAME.state.cross.kitchen431 &&
      typeof GAME.state.cross.kitchen431 === 'object' &&
      !Array.isArray(GAME.state.cross.kitchen431));
  } catch (e) { return false; }
}
function _k431Blank(today) {
  var stores = {};
  try { Object.setPrototypeOf(stores, null); } catch (e) {}
  return { v: 1, seq: 0, engagedDay: today, stores: stores, entries: [] };
}
function _k431NextSeq(st0) {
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
 * 哪一件、瓶颈在哪一环、当时单量人手多少；清洗留记
 * 录时这类先留。已退回的同单号抵消，不复活。 */
function _k431JournalVerified() {
  var hits = [];
  var st = _k431State();
  var journal = st && st.money ? st.money.journal : null;
  if (!Array.isArray(journal)) return hits;
  journal.forEach(function (e) {
    if (!e || typeof e !== 'object') return;
    var memo = String(e.memo || '');
    var kind = memo.indexOf('高峰加派 ') === 0 ? 'peak'
      : memo.indexOf('工位疏通 ') === 0 ? 'flow' : '';
    if (!kind) return;
    var m = /(?:KQ|KS)-(\d{8})-(\d{3,9})(?!\d)/.exec(memo);
    if (!m) return;
    var hM = new RegExp('^' + _k431KindNames[kind] +
      ' ([\\s\\S]+) 瓶颈(备料|烹制|装盘|出餐) 本月营收(\\d+)元 日营收(\\d+)元 (\\d+)单 (\\d+)人（单号 ' +
      m[0] + '）$').exec(memo);
    if (!hM) return;
    var biz = (e.bizRef && typeof e.bizRef === 'object' &&
      !Array.isArray(e.bizRef)) ? e.bizRef : null;
    if (!biz || biz.type !== 'kitchen431' || biz.id == null) return;
    hits.push({
      docNo: m[0], kind: kind, storeName: hM[1],
      bottleneck: _k431StationKey(hM[2]),
      day: Math.floor(_k431Num(e.day, 0, 100000, 0)),
      amountYuan: Math.round(-_k431Num(e.amountC, -10000000000000, 0, 0) / 100),
      monthRevYuan: +hM[3], dailyRevYuan: +hM[4],
      orders: +hM[5], staff: +hM[6],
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
    if (!biz || biz.type !== 'kitchen431' || biz.id == null) return;
    var amt = _k431Num(e.amountC, 0, 10000000000000, 0);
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
/* 坏档清洗：只认白名单字段。记录须种类对、店编号与店
 * 名样子对、瓶颈与吃紧程度照办时单量人手维保评分重算
 * 对得上、办事花费照规矩重算对平、单号样子对且单号里
 * 的日子与记录日子对得上、日子不在往后。合格记录先全
 * 筛出来再排新旧截断，垃圾挤不掉真记录；重复单号优先
 * 留流水对得上的那笔。同一家店挨得比三十天还近的后到
 * 记录不留；每家店上回日子与次数由留下的记录现算，单
 * 独塞的假日子不算数。只清洗已有状态，不给旧档添格。 */
function _k431Clean(st) {
  if (!st || typeof st !== 'object' || Array.isArray(st)) return null;
  var today = _k431Day();
  var P = _k431Params;
  var hits = _k431JournalVerified();
  var entries = [];
  (Array.isArray(st.entries) ? st.entries : [])
    .forEach(function (o) {
      if (!o || typeof o !== 'object' || Array.isArray(o)) return;
      var kind = _k431KindId(o.kind);
      if (!kind || _k431BadId(o.storeId)) return;
      var storeName = String(o.storeName || '').trim();
      if (!storeName || storeName.length > 60 || /[<>]/.test(storeName)) return;
      var intOf = function (v, hi) {
        var n = _k431ReadNum(v, 0, hi);
        return n == null ? null : Math.round(n);
      };
      var orders = intOf(o.ordersBefore, 1000000);
      var staff = intOf(o.staffBefore, 100000);
      var monthRev = intOf(o.monthRevYuanBefore, 100000000);
      var dailyRev = intOf(o.dailyRevBefore, 100000000);
      if (!(orders > 0) || !(staff > 0) ||
          !(monthRev > 0) || !(dailyRev > 0)) return;
      var maint = o.maintYuanBefore == null ? null
        : intOf(o.maintYuanBefore, 100000000);
      var maintCount = o.maintCountBefore == null ? null
        : intOf(o.maintCountBefore, 100000);
      if (o.maintYuanBefore != null && !(maint > 0)) return;
      if ((maint == null) !== (maintCount == null)) return;
      if (maint != null && !(maintCount > 0)) return;
      var rating = null;
      if (o.ratingBefore != null) {
        var rRaw = _k431ReadNum(o.ratingBefore, 0, 5);
        if (rRaw == null) return;
        rating = _k431Round1(rRaw);
      }
      var lv = _k431StationLevels(orders, staff, maint, monthRev, rating);
      if (!lv) return;
      if (String(o.bottleneckBefore || '') !== lv.bottleneck) return;
      if (Math.round(_k431Num(o.bottleneckLevelBefore, 0, 9, 0)) !== lv.level) return;
      if (String(o.phaseBefore || '') !== _k431PhaseOfLevel(lv.level)) return;
      var day = Math.round(_k431Num(o.day, 0, 100000, 0));
      if (!(day >= 1) || day > today) return;
      if (Math.round(_k431Num(o.basisYuan, 0, 1e12, 0)) !== dailyRev) return;
      var cost = _k431Cost(kind, dailyRev);
      if (Math.round(_k431Num(o.baseYuan, 0, 1e12, 0)) !== cost.baseYuan ||
          Math.round(_k431Num(o.subYuan, 0, 1e12, 0)) !== cost.subYuan ||
          Math.round(_k431Num(o.totalYuan, 0, 1e12, 0)) !== cost.totalYuan) return;
      var docNo = String(o.docNo || '');
      var m = new RegExp('^' + _k431DocPrefix[kind] + '-(\\d{8})-(\\d{3,9})$')
        .exec(docNo);
      if (!m || m[1] !== _k431Ymd(day)) return;
      entries.push({
        id: 'kitchen431-' + (+m[2]), docNo: docNo, kind: kind,
        kindName: _k431KindNames[kind],
        storeId: String(o.storeId), storeName: storeName,
        bottleneckBefore: lv.bottleneck,
        bottleneckNameBefore: _k431StationName(lv.bottleneck),
        bottleneckLevelBefore: lv.level,
        phaseBefore: _k431PhaseOfLevel(lv.level),
        ordersBefore: orders, staffBefore: staff, opsBefore: lv.ops,
        maintYuanBefore: maint, maintCountBefore: maintCount,
        maintRatePctBefore: lv.maintRatePct,
        monthRevYuanBefore: monthRev, dailyRevBefore: dailyRev,
        ratingBefore: rating,
        basisYuan: dailyRev,
        baseYuan: cost.baseYuan, subYuan: cost.subYuan,
        totalYuan: cost.totalYuan,
        day: day, basis: String(o.basis || '').slice(0, 240),
        seqNo: +m[2], verified: false,
      });
    });
  /* entries 丢失但流水凭证还在时，照凭证重建记录，冷
   * 却与单号不因存档丢格失效重扣。凭证对不平的不重
   * 建；重建时维保与评分暂缺，瓶颈照单量人手重算须与
   * 凭证上写的对得上。 */
  hits.forEach(function (h) {
    if (entries.some(function (e) { return e.docNo === h.docNo; })) return;
    if (h.refunded || _k431BadId(h.bizId)) return;
    if (!h.storeName || h.storeName.length > 60 || /[<>]/.test(h.storeName)) return;
    if (!(h.monthRevYuan > 0) || h.monthRevYuan > 100000000) return;
    if (!(h.dailyRevYuan > 0) || h.dailyRevYuan > 100000000) return;
    if (!(h.orders > 0) || h.orders > 1000000) return;
    if (!(h.staff > 0) || h.staff > 100000) return;
    if (!(h.day >= 1) || h.day > today) return;
    var docM = new RegExp('^' + _k431DocPrefix[h.kind] +
      '-(\\d{8})-(\\d{3,9})$').exec(h.docNo);
    if (!docM || docM[1] !== _k431Ymd(h.day)) return;
    var lv = _k431StationLevels(h.orders, h.staff, null, h.monthRevYuan, null);
    if (!lv || lv.bottleneck !== h.bottleneck) return;
    var cost = _k431Cost(h.kind, h.dailyRevYuan);
    if (cost.totalYuan !== h.amountYuan) return;
    var seqNo = +docM[2];
    if (!(seqNo >= 1)) return;
    entries.push({
      id: 'kitchen431-' + seqNo, docNo: h.docNo, kind: h.kind,
      kindName: _k431KindNames[h.kind],
      storeId: h.bizId, storeName: h.storeName,
      bottleneckBefore: lv.bottleneck,
      bottleneckNameBefore: _k431StationName(lv.bottleneck),
      bottleneckLevelBefore: lv.level,
      phaseBefore: _k431PhaseOfLevel(lv.level),
      ordersBefore: h.orders, staffBefore: h.staff, opsBefore: lv.ops,
      maintYuanBefore: null, maintCountBefore: null,
      maintRatePctBefore: null,
      monthRevYuanBefore: h.monthRevYuan, dailyRevBefore: h.dailyRevYuan,
      ratingBefore: null,
      basisYuan: h.dailyRevYuan,
      baseYuan: cost.baseYuan, subYuan: cost.subYuan,
      totalYuan: cost.totalYuan,
      day: h.day, basis: '', seqNo: seqNo, verified: false,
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
      h.bottleneck === e.bottleneckBefore &&
      h.monthRevYuan === e.monthRevYuanBefore &&
      h.dailyRevYuan === e.dailyRevBefore &&
      h.orders === e.ordersBefore && h.staff === e.staffBefore;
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
  entries.forEach(function (e) { delete e._sortKey; delete e._full; });
  entries = entries.filter(function (e) {
    if (e.verified) return true;
    /* 没验真的记录只在流水已滚动淘汰、真假不可区分时
     * 留；流水缺失或总账不在场时不凭未验记录占冷却。 */
    var st0 = _k431State();
    var mo = st0 && _k431IsObj(st0.money) ? st0.money : null;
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
  /* 截断优先保流水验真过的：每家店最近一笔先保，其余
   * 照上限补；没验真的后留且不许挤掉验真过的、也不许
   * 占验真记录的冷却日子。 */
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
    if (!e.verified || kept.length >= P.entryCap || keptSet.has(e)) return;
    if (!clashOf(e)) keepOne(e);
  });
  entries.forEach(function (e) {
    if (e.verified || kept.length >= latestCap) return;
    if (latestUnverified[e.storeId] === e && !clashOf(e)) keepOne(e);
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
  var storeRecs = {};
  try { Object.setPrototypeOf(storeRecs, null); } catch (e) {}
  /* 单号序号保留存档里记的与留存记录里最大的那个，记
   * 录被截断淘汰后也不重用旧单号，免得重复扣款。 */
  var seq = Math.round(_k431Num(st.seq, 0, 999999999, 0));
  hits.forEach(function (h) {
    var hs = +(String(h.docNo).match(/-(\d{3,9})$/) || [])[1];
    if (hs >= 1) seq = Math.max(seq, hs);
  });
  entries.forEach(function (e) {
    seq = Math.max(seq, e.seqNo);
    var rec = storeRecs[e.storeId] ||
      (storeRecs[e.storeId] = { storeId: e.storeId, lastDay: 0, count: 0 });
    rec.count++;
    if (e.day > rec.lastDay) rec.lastDay = e.day;
  });
  return {
    v: 1, seq: seq,
    engagedDay: Math.min(today,
      Math.round(_k431Num(st.engagedDay, 0, 100000, 0))),
    stores: storeRecs, entries: entries,
  };
}
/* 只看不写回：清洗只在手里算一份，状态原格一字不动，
 * 看卡、选店都不改存档里的样子。 */
function _k431Peek() {
  if (!_k431HasState()) return null;
  try { return _k431Clean(GAME.state.cross.kitchen431); }
  catch (e) { return null; }
}
function _k431Ensure() {
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return null;
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object' ||
      Array.isArray(GAME.state.cross)) {
    GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  if (!_k431HasState()) GAME.state.cross.kitchen431 = _k431Blank(_k431Day());
  var clean = _k431Peek();
  if (clean) GAME.state.cross.kitchen431 = clean;
  return clean;
}
/* 读档后以存档为准：传存档里的 kitchen431，旧档传
 * undefined 删掉残留，不串档。 */
function kitchen431Restore(saved) {
  if (arguments.length === 0) return _k431Peek();
  _k431Msg = ''; _k431Confirm = ''; _k431SelId = '';
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return null;
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object' ||
      Array.isArray(GAME.state.cross)) {
    GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  if (saved && typeof saved === 'object' && !Array.isArray(saved)) {
    GAME.state.cross.kitchen431 =
      _k431Clean(JSON.parse(JSON.stringify(saved)));
  } else {
    delete GAME.state.cross.kitchen431;
  }
  return _k431Peek();
}

/* ---------- 读现账（只读，不落键、不替别家的账落键） ---------- */
/* 本月营收与设备维保花费：只窥视总账原格里挂店号的流
 * 水。营收认门店营收科目进账、退款冲减照净额；设备维
 * 保认摘要写设备/维保/检修/维修的花费、退款冲减照净
 * 额，只作对照不重复算。本卡亲手办的钱挂本卡编号，不
 * 在这里重复认。流水不在场返回 null，明说暂缺；流水
 * 在场但没认到设备维保，就是没单独记，不摆零。 */
function _k431JournalBook(today) {
  var state = _k431State();
  var journal = state && _k431IsObj(state.money) ? state.money.journal : null;
  if (!Array.isArray(journal)) return null;
  var ym = _k431Ym(today);
  var byStore = Object.create(null);
  var trunc = journal.length > 20000;
  var overLimit = false;
  journal.slice(0, 20000).forEach(function (e) {
    if (!_k431IsObj(e) || !_k431IsObj(e.bizRef) ||
        e.bizRef.type !== 'store' || e.bizRef.id == null) return;
    if (typeof e.day !== 'number' || !isFinite(e.day) || e.day < 1 ||
        e.day > today) return;
    var amtC = _k431ReadNum(e.amountC, -20000000000, 20000000000);
    if (amtC == null) {
      if (typeof e.amountC === 'number' && isFinite(e.amountC) &&
          Math.abs(e.amountC) > 20000000000 &&
          _k431Ym(e.day) === ym) overLimit = true;
      return;
    }
    if (amtC === 0) return;
    var memo = String(e.memo || '');
    var isRev = e.acct === 'rev_store';
    var isMaint = !isRev && /(设备|维保|检修|维修)/.test(memo);
    var refundWord = /(退款|退回|退货|退订|赔付|退费|冲回|冲销|冲减|红冲)/
      .test(memo) || e.acct === 'refund';
    var key = String(e.bizRef.id);
    var rec = byStore[key] || (byStore[key] = {
      maintYuan: 0, maintCount: 0, monthRevYuan: 0, revCount: 0,
      refundYuan: 0, refundCount: 0, lastMaintDay: 0 });
    if (isMaint && amtC < 0 && !refundWord &&
        Math.floor(e.day) > rec.lastMaintDay) {
      rec.lastMaintDay = Math.floor(e.day);
    }
    if (_k431Ym(e.day) !== ym) return;
    var amt = Math.max(1, Math.round(Math.abs(amtC) / 100));
    if (isMaint) {
      if (amtC < 0 && !refundWord) {
        rec.maintYuan += amt;
        rec.maintCount++;
      } else if (amtC > 0 && refundWord) {
        rec.maintYuan -= amt;
        rec.refundYuan += amt;
        rec.refundCount++;
      }
    }
    if (amtC < 0 && refundWord &&
        (e.acct === 'rev_store' || (e.acct === 'refund' && !isMaint))) {
      rec.monthRevYuan -= Math.round(-amtC / 100);
    }
    if (amtC > 0 && isRev && !refundWord) {
      rec.monthRevYuan += Math.round(amtC / 100);
      rec.revCount++;
    }
  });
  /* 账本滚动淘汰过月初流水时，本月合计只剩后半截：明
   * 说不完整，不冒充真记全月，干预也不照半截账办。 */
  var droppedDay = state && _k431IsObj(state.money)
    ? +state.money.journalDroppedDay : NaN;
  var dt = new Date(2026, 4, 4 + (Math.floor(today) - 1));
  try { if (typeof gameDate === 'function') dt = gameDate(today); } catch (e) {}
  var monthStartDay = Math.round(
    (new Date(dt.getFullYear(), dt.getMonth(), 1) -
     new Date(2026, 4, 4)) / 86400000) + 1;
  return { ym: ym, byStore: byStore,
    droppedDay: isFinite(droppedDay) ? droppedDay : null,
    monthStartDay: monthStartDay,
    truncated: trunc, overLimit: overLimit,
    incomplete: (isFinite(droppedDay) && droppedDay >= monthStartDay) ||
      trunc || overLimit };
}
function _k431StationRows(row) {
  var maintTxt = row.maintYuan != null
    ? '本月设备维保花费 ' + _k431Money(row.maintYuan) +
      (row.maintRatePct != null
        ? '、约占本月营收流水的 ' + row.maintRatePct + '%' : '') +
      '，这笔钱已在总账算过，这里只摆对照、不重复算'
    : '本月设备维保花费现账没单独记、暂缺，不估设备几台、单次维保钱多少';
  var basis = {
    prep: '照一天约 ' + row.orders + ' 单、' + row.staff +
      ' 个人在岗看，备料这一环' +
      _k431LevelNames[row.levels.prep] +
      '；备料工位各自备了多少现账没单列，暂缺不编。',
    cook: '每人一天约 ' + row.ops + ' 单，' + maintTxt +
      '；灶台几眼、每道菜烹制多久现账没单列，暂缺不编。',
    plate: '照每人一天约 ' + row.ops + ' 单看，装盘这一环' +
      _k431LevelNames[row.levels.plate] +
      '；装盘工位压了多少盘现账没单列，暂缺不编。',
    serve: '照一天约 ' + row.orders + ' 单看，出餐这一环' +
      _k431LevelNames[row.levels.serve] +
      (row.rating != null
        ? '，顾客评分 ' + row.rating + ' 分摆在一起看'
        : '，顾客评分暂缺') +
      '；出餐口等了多久现账没单列，暂缺不编。',
  };
  /* 瓶颈口径明说：只能照全店一天单量与在岗人手看
   * （设备维保、顾客评分只作对照），各工位自己的单量
   * 现账没单列，不冒充逐工位量出来的。 */
  var caliber = '瓶颈只能照全店一天单量与在岗人手看' +
    '（设备维保、顾客评分只作对照），各工位自己的单量现账没单列。';
  return _k431Stations.map(function (s) {
    return { key: s.key, name: s.name,
      level: row.levels[s.key],
      levelName: _k431LevelNames[row.levels[s.key]],
      isBottleneck: s.key === row.bottleneck,
      basis: basis[s.key] + caliber };
  });
}
function _k431Row(s, today, jb) {
  var ld = _k431IsObj(s.lastDay) ? s.lastDay : {};
  var lastRev = _k431ReadNum(ld.revenue, 0, 100000000);
  var todayRev = _k431ReadNum(s.revenue, 0, 100000000);
  var dailyRev = lastRev > 0 ? Math.round(lastRev)
    : todayRev > 0 ? Math.round(todayRev) : null;
  var dailyRevSrc = lastRev > 0 ? '昨日结算' : todayRev > 0 ? '今日' : '';
  var ordersRaw = lastRev > 0 ? _k431ReadNum(ld.orders, 0, 1000000)
    : _k431ReadNum(s.todayCust, 0, 1000000);
  var orders = ordersRaw > 0 ? Math.round(ordersRaw) : null;
  var ordersSrc = orders == null ? '' : lastRev > 0 ? '昨日' : '今日进店';
  var open = !s.status || s.status === '营业中';
  var rec = jb ? jb.byStore[String(s.id)] || null : null;
  var maintYuan = jb && rec && rec.maintCount > 0 &&
    rec.maintYuan > 0 ? rec.maintYuan : null;
  var maintCount = jb && rec && rec.maintCount > 0 &&
    rec.maintYuan > 0 ? rec.maintCount : null;
  var monthRevYuan = jb && rec && rec.revCount > 0 ? rec.monthRevYuan : null;
  var staffRaw = _k431ReadNum(s.staff, 0, 100000);
  var staff = staffRaw > 0 ? Math.round(staffRaw) : null;
  var ratingRaw = _k431ReadNum(s.rating, 0, 5);
  var rating = ratingRaw == null ? null : _k431Round1(ratingRaw);
  var lv = open ? _k431StationLevels(orders, staff, maintYuan,
    monthRevYuan, rating) : null;
  var phase = !open ? 'closed'
    : !jb || !(monthRevYuan > 0) || !lv ? 'missing'
    : _k431PhaseOfLevel(lv.level);
  var rawName = String(s.name || '').trim().slice(0, 60);
  /* 日营收没单独记、但本月营收流水真记着：照本月营收
   * 摊到每天估算明说，办事花费照这个数算，不因日营收
   * 一格暂缺把干预挡死。 */
  if (dailyRev == null && open && monthRevYuan > 0) {
    var dt = new Date(2026, 4, 4 + (Math.floor(today) - 1));
    try { if (typeof gameDate === 'function') dt = gameDate(today); } catch (e) {}
    dailyRev = Math.max(1,
      Math.round(monthRevYuan / Math.max(1, dt.getDate())));
    dailyRevSrc = '本月营收摊算';
  }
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
    phase: phase, phaseName: _k431PhaseNames[phase],
    eligible: phase === 'tight' || phase === 'busy' || phase === 'calm',
    canHelp: (phase === 'tight' || phase === 'busy' || phase === 'calm') &&
      !(jb && jb.incomplete),
    staff: staff, orders: open ? orders : null, ordersSrc: ordersSrc,
    ops: lv ? lv.ops : null,
    levels: lv ? lv.levels : null,
    bottleneck: lv ? lv.bottleneck : null,
    bottleneckName: lv ? _k431StationName(lv.bottleneck) : '',
    bottleneckLevel: lv ? lv.level : null,
    maintYuan: open ? maintYuan : null,
    maintCount: open ? maintCount : null,
    maintRatePct: lv ? lv.maintRatePct : null,
    lastMaintDay: open && rec && rec.lastMaintDay > 0
      ? rec.lastMaintDay : null,
    monthRevYuan: open ? monthRevYuan : null,
    dailyRevYuan: dailyRev, dailyRevSrc: dailyRevSrc,
    rating: rating,
    helpCount: 0, lastDay: 0, lastTxt: '', nextDay: 0, nextTxt: '',
    incomplete: !!(jb && jb.incomplete),
    missing: [],
  };
  row.stations = lv ? _k431StationRows(row) : [];
  row.flowTxt = lv ? _k431Stations.map(function (s) {
    return s.name + _k431LevelNames[lv.levels[s.key]] +
      (s.key === lv.bottleneck ? '（瓶颈）' : '');
  }).join(' → ') : '';
  if (open && jb && jb.incomplete) {
    row.missing.push(jb.truncated ? '本月流水太多没读完（账本截断，合计不完整）'
      : jb.overLimit ? '本月有单笔金额超限没读完（合计不完整）'
      : '本月月初流水（账本只剩后半截，合计不完整）');
  } else if (open && !jb) row.missing.push('总账流水');
  else if (open && !(monthRevYuan > 0)) {
    row.missing.push('本月营收流水' +
      (monthRevYuan != null && monthRevYuan <= 0
        ? '（退款冲减后不为正）' : ''));
  }
  if (open && orders == null) row.missing.push('单量');
  if (open && staff == null) row.missing.push('店员人数');
  if (open && jb && maintYuan == null) {
    row.missing.push('设备维保花费（现账没单独记）');
  }
  if (dailyRev == null) row.missing.push('日营收');
  return row;
}
function _k431Book(today, st) {
  var state = _k431State();
  var list = state && _k431IsObj(state.stores) &&
    Array.isArray(state.stores.list) ? state.stores.list : null;
  var book = { known: false, rows: [], storeCount: null,
    openCount: null, tightCount: 0, busyCount: 0, calmCount: 0,
    jb: null, missing: [] };
  if (!list) {
    book.missing = ['门店名单', '总账流水', '单量', '店员人数'];
    return book;
  }
  var jb = _k431JournalBook(today);
  book.jb = jb;
  book.listTruncated = list.length > 1000;
  var seen = Object.create(null);
  list.slice(0, 1000).forEach(function (s) {
    if (!_k431IsObj(s) || _k431BadId(s.id)) return;
    var key = String(s.id);
    if (seen[key]) return;
    seen[key] = true;
    var row = _k431Row(s, today, jb);
    var rec = st && st.stores ? st.stores[key] : null;
    if (rec) {
      row.helpCount = rec.count;
      row.lastDay = rec.lastDay;
      row.lastTxt = rec.lastDay ? _k431Date(rec.lastDay) : '';
      row.nextDay = rec.lastDay ? rec.lastDay + _k431Params.coolDays : 0;
      row.nextTxt = row.nextDay > today ? _k431Date(row.nextDay) : '';
    }
    if (row.phase === 'tight') book.tightCount++;
    if (row.phase === 'busy') book.busyCount++;
    if (row.phase === 'calm') book.calmCount++;
    book.rows.push(row);
  });
  book.storeCount = book.rows.length;
  book.openCount = book.rows.filter(function (r) { return r.open; }).length;
  book.known = book.storeCount > 0;
  var rank = { tight: 0, busy: 1, calm: 2, closed: 3, missing: 3 };
  book.rows.sort(function (a, b) {
    if (rank[a.phase] !== rank[b.phase]) return rank[a.phase] - rank[b.phase];
    return (b.ops || 0) - (a.ops || 0) ||
      (b.orders || 0) - (a.orders || 0);
  });
  if (!book.storeCount) book.missing.push('门店名单');
  return book;
}
function _k431Step(row, kind, today, cash) {
  var cost = row && row.dailyRevYuan > 0
    ? _k431Cost(kind, row.dailyRevYuan)
    : { baseYuan: _k431Params[kind].baseYuan, subYuan: 0, totalYuan: 0 };
  var why = '';
  if (!row) why = '没认出这是哪家店';
  else if (_k431BadId(row.id) || !row.nameOk) {
    why = '这家店的编号或名字暂缺，先把门店账记细了再办';
  } else if (row.phase === 'closed') {
    why = row.name + '眼下' + row.status + '，没开门迎客，后厨没在转，不凭空花钱';
  } else if (row.incomplete) {
    why = row.name + '本月流水没读完、合计不完整，照半截账不办干预，先把总账流水核细了再办，免得闭着眼睛花钱';
  } else if (row.phase === 'missing') {
    why = row.name + '的' + row.missing.join('、') +
      '有一格暂缺，瓶颈看不清，先把账记细了再办，免得闭着眼睛花钱';
  } else if (row.dailyRevYuan == null || !(row.dailyRevYuan > 0)) {
    why = row.name + '的日营收暂缺，先把账记细了再办，免得闭着眼睛花钱';
  } else if (!(cost.totalYuan > 0)) {
    why = row.name + '这一回的办事花费还没算清，先把账记细了再办，免得闭着眼睛花钱';
  } else if (!(row.monthRevYuan > 0) || row.monthRevYuan > 100000000 ||
      !(row.orders > 0) || !(row.staff > 0) ||
      (row.maintYuan != null &&
        (!(row.maintYuan > 0) || row.maintYuan > 100000000 ||
         !(row.maintCount > 0) || row.maintCount > 100000))) {
    why = row.name + '账上的数和眼下的账对不上，先把总账流水核细了再办，免得闭着眼睛花钱';
  } else if (row.nextDay > today) {
    why = '上回' + row.lastTxt + '刚给这家店办过，' +
      row.nextTxt + '之后再办下一回';
  } else if (cash == null) why = '公司现金的账还没对上，先不办';
  else if (cash < cost.totalYuan) {
    why = '这一回要花 ' + _k431Money(cost.totalYuan) +
      '，公司现金只有 ' + _k431Money(cash) + '，还差 ' +
      _k431Money(cost.totalYuan - cash);
  }
  return {
    kind: kind, kindName: _k431KindNames[kind],
    baseYuan: cost.baseYuan, subYuan: cost.subYuan,
    totalYuan: cost.totalYuan,
    basisYuan: row ? row.dailyRevYuan : null,
    can: !why, why: why || '现在就可以办',
  };
}
function _k431EntryView(e, rowById, today) {
  var row = rowById[e.storeId] || null;
  var dueDay = e.day + _k431Params.windowDays;
  var cmp = function (label, before, now) {
    return label + '办时' + (before == null ? '暂缺' : before) +
      '、眼下' + (now == null ? '暂缺' : now);
  };
  var parts = [
    cmp('瓶颈', e.bottleneckNameBefore + '（' +
      _k431LevelNames[e.bottleneckLevelBefore] + '）',
      row && row.bottleneckName
        ? row.bottleneckName + '（' +
          _k431LevelNames[row.bottleneckLevel] + '）' : null),
    cmp('一天单量', e.ordersBefore + ' 单',
      row && row.orders != null ? row.orders + ' 单' : null),
    cmp('在岗人数', e.staffBefore + ' 人',
      row && row.staff != null ? row.staff + ' 人' : null),
    cmp('每人一天单量', '约 ' + e.opsBefore + ' 单',
      row && row.ops != null ? '约 ' + row.ops + ' 单' : null),
    cmp('本月设备维保花费',
      e.maintYuanBefore == null ? null : _k431Money(e.maintYuanBefore),
      row && row.maintYuan != null ? _k431Money(row.maintYuan) : null),
    cmp('本月营收流水', _k431Money(e.monthRevYuanBefore),
      row && row.monthRevYuan != null
        ? _k431Money(row.monthRevYuan) : null),
  ];
  var text = _k431Date(e.day) + '给' + e.storeName + '办了' + e.kindName +
    '（单号 ' + e.docNo + '），花了' +
    _k431Money(e.totalYuan) + '；' + parts.join('；') +
    (!row ? '。这家店眼下不在门店名单上，变化先对照不了。'
      : today >= dueDay
        ? '。已经满一个月，变化只对照，不都算到这一笔头上。'
        : '。还没满一个月，' + _k431Date(dueDay) + '再回看，变化只对照。');
  return {
    docNo: e.docNo, kind: e.kind, kindName: e.kindName,
    storeId: e.storeId, storeName: e.storeName,
    bottleneckBefore: e.bottleneckBefore,
    bottleneckNow: row ? row.bottleneck : null,
    ordersBefore: e.ordersBefore, ordersNow: row ? row.orders : null,
    staffBefore: e.staffBefore, staffNow: row ? row.staff : null,
    opsBefore: e.opsBefore, opsNow: row ? row.ops : null,
    maintYuanBefore: e.maintYuanBefore,
    maintYuanNow: row ? row.maintYuan : null,
    monthRevYuanBefore: e.monthRevYuanBefore,
    monthRevYuanNow: row ? row.monthRevYuan : null,
    totalYuan: e.totalYuan, day: e.day, dateTxt: _k431Date(e.day),
    dueTxt: _k431Date(dueDay), due: today >= dueDay,
    text: text,
  };
}
function _k431Review(st, rowById, today) {
  var P = _k431Params;
  var history = st ? st.entries.map(function (e) {
    return _k431EntryView(e, rowById, today);
  }) : [];
  var bucket = function (fromDay, toDay) {
    var rows = history.filter(function (e) {
      return e.day > fromDay && e.day <= toDay;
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
      _k431Money(recent.totalYuan) + '；再往前一个月办过' +
      earlier.count + '回，共花' + _k431Money(earlier.totalYuan) +
      '。每回办时瓶颈在哪一环、一天多少单、几个人在岗，眼下各是多少，都在下面对照。'
    : '近一个月还没亲手给哪家店办高峰加派或工位疏通' +
      (earlier.count
        ? '；再往前一个月办过' + earlier.count + '回，共花' +
          _k431Money(earlier.totalYuan) + '。'
        : '；哪家店后厨瓶颈吃紧，就亲手办一回，一个月后回看。');
  return { recent: recent, earlier: earlier, text: text, history: history };
}

/* ---------- 只读现状 ---------- */
function kitchen431View(selId) {
  var P = _k431Params;
  var today = _k431Day();
  var cash = _k431Cash();
  var st = _k431Peek();
  var book = _k431Book(today, st);
  var rowById = Object.create(null);
  book.rows.forEach(function (r) { rowById[r.id] = r; });
  var group = {
    cashYuan: cash,
    storeKnown: book.known,
    storeCount: book.storeCount, openCount: book.openCount,
    tightCount: book.tightCount, busyCount: book.busyCount,
    calmCount: book.calmCount,
    journalKnown: !!book.jb,
    incomplete: !!(book.jb && book.jb.incomplete),
    listTruncated: !!book.listTruncated,
  };
  var want = selId != null && selId !== '' ? String(selId) : _k431SelId;
  var sel = want ? rowById[want] || null : null;
  if (!sel && want) {
    book.rows.forEach(function (r) { if (!sel && r.name === want) sel = r; });
  }
  if (!sel) sel = book.rows[0] || null;
  var missing = [];
  if (book.jb && book.jb.incomplete) {
    missing.push('本月流水没读完，合计不完整，不冒充全月；照半截账不办干预，先把总账流水核细了再办。');
  }
  if (book.listTruncated) {
    missing.push('门店名单太多、只摆前一千家，后面的店这次没读完。');
  }
  if (!book.storeCount) {
    missing.push('门店名单暂缺，哪家店后厨最吃紧先看不了，不编单量人手。');
  }
  if (cash == null) {
    missing.push('公司现金的账还没对上，干预要花多少、够不够付先看不了。');
  }
  if (sel && sel.missing.length) {
    missing.push(sel.name + '的' + sel.missing.join('、') +
      '暂缺，读到多少摆多少，不拿估算数充数。');
  }
  var review = _k431Review(st, rowById, today);
  var text;
  if (!book.rows.length) {
    text = '门店名单还没对上，后厨工位这串先看不了，不编瓶颈、不编单量人手。';
  } else {
    text = '门店名单上 ' + book.storeCount + ' 家店，瓶颈吃紧的 ' +
      book.tightCount + ' 家、瓶颈偏紧的 ' + book.busyCount +
      ' 家、后厨转得开的 ' + book.calmCount + ' 家。眼下看的是' +
      sel.name + '（' + sel.phaseName + '）' +
      (sel.flowTxt ? '，' + sel.flowTxt : '') +
      (sel.flowTxt
        ? '。瓶颈只能照全店一天单量与在岗人手看，各工位单量没单列'
        : '') +
      '。' + (cash == null ? '' : '公司现金眼下 ' + _k431Money(cash) + '。');
  }
  return {
    known: book.rows.length > 0, day: today, dateTxt: _k431Date(today),
    cashYuan: cash, group: group,
    rows: book.rows.slice(0, P.topRows), allRows: book.rows,
    selId: sel ? sel.id : '', sel: sel,
    stations: sel ? sel.stations : [],
    steps: sel ? {
      peak: _k431Step(sel, 'peak', today, cash),
      flow: _k431Step(sel, 'flow', today, cash),
    } : null,
    history: review.history, review: review,
    missing: missing, text: text,
  };
}
function _k431Gate(fee, opts, what) {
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
      _k431Money(fee) + '，没确认之前一分钱不动。',
  };
}
function _k431GateRollback(opts) {
  try {
    if (typeof governanceMajorGateRollback === 'function') {
      governanceMajorGateRollback(opts);
    }
  } catch (e) {}
}
function _k431GateCommit(opts) {
  try {
    if (typeof governanceMajorGateCommit === 'function') {
      governanceMajorGateCommit(opts);
    }
  } catch (e) {}
}
/* 公司现金一处出钱：高峰加派与工位疏通的办事费只从这
 * 里走，misc 科目、挂本卡编号。付不出去整笔不动。 */
function _k431PayCompany(total, why, storeId) {
  try {
    return !!(typeof GAME !== 'undefined' && GAME.mut && GAME.mut.money &&
      typeof GAME.mut.money.spend === 'function' &&
      GAME.mut.money.spend(total, why,
        { acct: 'misc', bizRef: { type: 'kitchen431', id: storeId },
          memo: why }));
  } catch (e) { return false; }
}
/* 付了钱记录却没留住时的退回：照原金额退回公司现金、
 * 摘要写清退回与单号，不冒充干预凭证；退不回去就明
 * 说，不装没事。 */
function _k431RefundCompany(total, docNo, bizId) {
  try {
    var why = '办事费退回（单号 ' + docNo + '）';
    return !!(typeof GAME !== 'undefined' && GAME.mut && GAME.mut.money &&
      typeof GAME.mut.money.earn === 'function' &&
      GAME.mut.money.earn(total, why,
        { acct: 'misc', bizRef: { type: 'kitchen431', id: bizId },
          memo: why }));
  } catch (e) { return false; }
}
/* 付钱后验记录存活：照白名单再收一遍后这张单还在，
 * 才算真办成；不在就是样子越界被清洗丢掉，须退钱。 */
function _k431RecordAlive(docNo) {
  var st = _k431Peek();
  return !!(st && Array.isArray(st.entries) &&
    st.entries.some(function (e) { return e.docNo === docNo; }));
}

/* ---------- 亲手干预：高峰加派 / 工位疏通（两步确认） ---------- */
function kitchen431Help(storeId, kindName, confirmed, opts) {
  opts = (opts && typeof opts === 'object' && !Array.isArray(opts)) ? opts : {};
  var kind = _k431KindId(kindName);
  if (!kind) {
    return _k431Reject('kind',
      '没认出办哪一件，先选高峰加派还是工位疏通再办，钱一分没动。');
  }
  var view0 = kitchen431View(storeId);
  var row0 = view0.sel;
  if (!row0 || (String(row0.id) !== String(storeId) &&
      row0.name !== String(storeId))) {
    return _k431Reject('store',
      '门店名单上没认出这家店，先选一家再办，钱一分没动。');
  }
  var today = _k431Day();
  var view = view0;
  var row = row0;
  var step = view.steps ? view.steps[kind] : null;
  if (!step || !step.can) {
    return _k431Reject('help',
      row.name + '这一回先办不了：' +
        (step ? step.why : '这家店的账暂缺') + '，钱一分没动。',
      { storeId: row.id, kind: kind, phase: row.phase,
        totalYuan: step ? step.totalYuan : 0 });
  }
  /* 先问时把种类、店、金额、日子与当时样子记成一串，
   * 确认时整串对得上才办；变价、隔日、样子变了或拿旧
   * 串来，都重新问一遍，钱一分不动。 */
  var confirmKey = kind + ':' + row.id + ':' + step.totalYuan +
    ':' + today + ':' + row.phase + ':' +
    JSON.stringify(row) + ':' + view.cashYuan;
  var askedKey = _k431Confirm;
  var yesKey = typeof confirmed === 'string' ? confirmed
    : confirmed === true ? askedKey : '';
  if (!yesKey || !askedKey) {
    _k431Confirm = confirmKey;
    _k431SelId = row.id;
    return _k431Reject('confirm',
      '真要给' + row.name + '办' + step.kindName + '吗？' +
      _k431SnapTxt(row) + '，日营收约 ' + _k431Money(row.dailyRevYuan) +
      '。' + (kind === 'peak'
        ? '高峰时段给后厨加派人手盯紧' + row.bottleneckName + '这一环，办事底钱 '
        : '把备料、烹制、装盘、出餐挨个疏通一遍、' + row.bottleneckName +
          '这一环先理顺，办事底钱 ') +
      _k431Money(step.baseYuan) + '、跑动花费 ' +
      _k431Money(step.subYuan) + '，一共 ' +
      _k431Money(step.totalYuan) +
      '，钱从公司现金出。这一笔只记你亲手办过这件事和当时后厨的样子，' +
      '不改总账流水、不改排班、不替门店记维保花费，真排班真修设备仍走门店那条路，' +
      '同一笔钱不算两遍。一个月后回看当时与眼下对照。' +
      '想好了再确认，什么都还没变。',
      { needConfirm: true, storeId: row.id, kind: kind,
        confirmed: confirmKey, confirmKey: confirmKey,
        phase: row.phase, bottleneck: row.bottleneck,
        orders: row.orders, staff: row.staff, ops: row.ops,
        maintYuan: row.maintYuan, monthRevYuan: row.monthRevYuan,
        dailyRevYuan: row.dailyRevYuan,
        totalYuan: step.totalYuan });
  }
  if (yesKey !== askedKey || yesKey !== confirmKey) {
    var askedYuan = +String(askedKey).split(':')[2];
    _k431Confirm = confirmKey;
    _k431SelId = row.id;
    return _k431Reject('confirm',
      '这一回和刚才问你时对不上了：刚才一共 ' +
      _k431Money(isFinite(askedYuan) ? askedYuan : 0) + '，眼下一共 ' +
      _k431Money(step.totalYuan) +
      '，日子或这家店眼下的样子也可能变了，钱一分没动。照眼下再确认一遍，确认了才办。',
      { needConfirm: true, storeId: row.id, kind: kind,
        confirmed: confirmKey, confirmKey: confirmKey,
        askedYuan: isFinite(askedYuan) ? askedYuan : null,
        totalYuan: step.totalYuan });
  }
  var gateOpts = {
    confirm: true, founderConfirmed: opts.founderConfirmed === true,
  };
  var gate = _k431Gate(step.totalYuan, gateOpts, '这一回干预');
  if (gate) { _k431Msg = gate.msg; return gate; }
  var hadKey = _k431HasState();
  var st = _k431Ensure();
  var undoKey = function () {
    if (!hadKey) {
      try { delete GAME.state.cross.kitchen431; } catch (e) {}
    }
  };
  if (!st) {
    _k431GateRollback(gateOpts);
    return _k431Reject('state', '眼下记不下这一笔，过会儿再试，钱一分没动。');
  }
  var fresh = kitchen431View(row.id);
  var freshRow = fresh.sel;
  var freshStep = fresh.steps ? fresh.steps[kind] : null;
  if (!freshRow || String(freshRow.id) !== String(row.id) ||
      !freshStep || !freshStep.can ||
      JSON.stringify(freshRow) !== JSON.stringify(row) ||
      fresh.cashYuan !== view.cashYuan ||
      freshStep.totalYuan !== step.totalYuan) {
    undoKey();
    _k431GateRollback(gateOpts);
    return _k431Reject('help',
      row.name + '眼下的账和刚才对不上，先不办，钱一分没动。',
      { storeId: row.id, kind: kind });
  }
  row = freshRow;
  step = freshStep;
  st = _k431Ensure() || st;
  var seq = _k431NextSeq(st);
  var docNo = _k431DocPrefix[kind] + '-' + _k431Ymd(today) + '-' +
    String(seq).padStart(3, '0');
  var basis = row.name + '，' + _k431SnapTxt(row) + '，日营收约 ' +
    _k431Money(row.dailyRevYuan) +
    '；亲手办' + step.kindName + '，底钱 ' +
    _k431Money(step.baseYuan) + '、跑动花费 ' +
    _k431Money(step.subYuan) +
    '，钱从公司现金出，不改总账流水与排班，真排班真修设备仍走门店那条路。';
  var why = step.kindName + ' ' + row.name +
    ' 瓶颈' + row.bottleneckName +
    ' 本月营收' + row.monthRevYuan + '元 日营收' + row.dailyRevYuan +
    '元 ' + row.orders + '单 ' + row.staff + '人（单号 ' + docNo + '）';
  if (!_k431PayCompany(step.totalYuan, why, row.rawId)) {
    undoKey();
    _k431GateRollback(gateOpts);
    return _k431Reject('settle',
      '这一回的钱没能付出去，干预没办成，钱一分没动，稍后再试。',
      { storeId: row.id, kind: kind });
  }
  st.seq = Math.max(Math.min(st.seq || 0, 999999999), seq);
  st.entries.unshift({
    id: 'kitchen431-' + seq, docNo: docNo, kind: kind,
    kindName: step.kindName,
    storeId: row.id, storeName: row.name,
    bottleneckBefore: row.bottleneck,
    bottleneckNameBefore: row.bottleneckName,
    bottleneckLevelBefore: row.bottleneckLevel,
    phaseBefore: row.phase,
    ordersBefore: row.orders, staffBefore: row.staff, opsBefore: row.ops,
    maintYuanBefore: row.maintYuan, maintCountBefore: row.maintCount,
    maintRatePctBefore: row.maintRatePct,
    monthRevYuanBefore: row.monthRevYuan,
    dailyRevBefore: row.dailyRevYuan,
    ratingBefore: row.rating,
    basisYuan: row.dailyRevYuan,
    baseYuan: step.baseYuan, subYuan: step.subYuan,
    totalYuan: step.totalYuan,
    day: today, basis: basis, seqNo: seq, verified: true,
  });
  var cleaned = _k431Peek();
  if (cleaned) GAME.state.cross.kitchen431 = cleaned;
  if (!_k431RecordAlive(docNo)) {
    var refunded = _k431RefundCompany(step.totalYuan, docNo, row.rawId);
    _k431GateRollback(gateOpts);
    undoKey();
    _k431Confirm = '';
    return _k431Reject('settle',
      refunded
        ? '这一回的账没能记稳，办事费已退回公司现金，先不办，稍后再试。'
        : '这一回的账没能记稳，办事费退回也失败了，先别重复办，核对公司现金流水（单号 ' + docNo + '）再说。',
      { storeId: row.id, kind: kind });
  }
  _k431GateCommit(gateOpts);
  _k431Confirm = '';
  _k431SelId = row.id;
  _k431Msg = '✓ ' + _k431Date(today) + '，给' + row.name +
    '办了' + step.kindName + '（单号 ' + docNo + '），花了 ' +
    _k431Money(step.totalYuan) + '（底钱 ' +
    _k431Money(step.baseYuan) + '、跑动花费 ' +
    _k431Money(step.subYuan) + '）；当时' + _k431SnapTxt(row) + '，' +
    _k431Date(today + _k431Params.coolDays) +
    '回看当时与眼下对照。同一家店隔三十天再办下一回。';
  return {
    ok: true, docNo: docNo, kind: kind, kindName: step.kindName,
    storeId: row.id, storeName: row.name,
    bottleneckBefore: row.bottleneck, phaseBefore: row.phase,
    ordersBefore: row.orders, staffBefore: row.staff, opsBefore: row.ops,
    maintYuanBefore: row.maintYuan,
    dailyRevBefore: row.dailyRevYuan,
    baseYuan: step.baseYuan, subYuan: step.subYuan,
    totalYuan: step.totalYuan,
    dateTxt: _k431Date(today), basis: basis, msg: _k431Msg,
  };
}
function kitchen431Act(act, arg, confirmed) {
  var kind = _k431KindId(act);
  if (kind) {
    var storeId = arg && typeof arg === 'object' ? arg.storeId : arg;
    return kitchen431Help(storeId, kind,
      confirmed === true || typeof confirmed === 'string'
        ? confirmed : false,
      { founderConfirmed: !!(arg && typeof arg === 'object' &&
          arg.founderConfirmed === true) });
  }
  return { ok: false, reason: 'act', msg: '这件事先不做，后厨工位这串慢慢看。' };
}

/* ---------- 卡片：后厨工位哪一环最吃紧（只看不落键） ---------- */
function _k431BtnStyle(disabled, active) {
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
function _k431HeadStyle() {
  return 'margin-top:10px;font-weight:700;color:#E8C87E;overflow-wrap:anywhere';
}
function _k431SubStyle() {
  return 'opacity:.82;font-size:12px;color:#D8E2DC;overflow-wrap:anywhere';
}
function _k431RowHtml(label, amountTxt, note) {
  return '<div style="box-sizing:border-box;display:flex;flex-wrap:wrap;' +
    'justify-content:space-between;gap:4px 12px;min-width:0;' +
    'padding:4px 0;border-top:1px solid rgba(216,178,106,.28)">' +
    '<span style="flex:1 1 160px;min-width:0;overflow-wrap:anywhere">' +
    _k431Esc(label) +
    (note ? ' <span style="' + _k431SubStyle() + '">' +
      _k431Esc(note) + '</span>' : '') +
    '</span><span style="flex:0 1 auto;min-width:0;text-align:right;' +
    'font-weight:700;overflow-wrap:anywhere;color:#E8C87E">' +
    _k431Esc(amountTxt) + '</span></div>';
}
function kitchen431CardHTML() {
  var view = kitchen431View();
  var html = '<div class="kitchen431-card" style="' +
    'box-sizing:border-box;min-width:0;overflow-wrap:anywhere;' +
    'background:linear-gradient(165deg,rgba(20,36,44,.92),' +
    'rgba(24,42,50,.88) 58%,rgba(18,32,40,.92));' +
    'backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);' +
    'border:1px solid rgba(216,178,106,.45);' +
    'border-left:4px solid #C99A3C;border-radius:16px;' +
    'padding:12px;color:#F3EAD8">';
  html += '<div style="' + _k431SubStyle() + '">' +
    '备料、烹制、装盘、出餐挨个看，哪一环压得最紧，就亲手办高峰加派、或工位疏通。' +
    '</div>';
  if (_k431Msg) {
    html += '<div role="status" style="margin:6px 0;overflow-wrap:anywhere">' +
      _k431Esc(_k431Msg) + '</div>';
  }
  html += '<div style="margin:6px 0;overflow-wrap:anywhere">' +
    _k431Esc(view.text) + '</div>';
  html += '<div style="' + _k431HeadStyle() + '">▲ 哪家店后厨最吃紧</div>';
  if (!view.rows.length) {
    html += '<div style="' + _k431SubStyle() + ';padding:2px 0">' +
      '门店名单暂缺，排行先空着，不编哪家店后厨吃紧。' + '</div>';
  }
  var rowsShown = (_k431ShowAll && view.allRows) ? view.allRows : view.rows;
  if (view.allRows && view.allRows.length > view.rows.length) {
    html += '<div style="' + _k431SubStyle() + ';padding:2px 0">' +
      (_k431ShowAll
        ? '门店名单上一共 ' + view.allRows.length + ' 家店，全摆出来了。'
        : '先摆最要紧的 ' + view.rows.length + ' 家店，还有 ' +
          (view.allRows.length - view.rows.length) +
          ' 家店没摆出来。') + '</div>';
    html += '<button type="button" data-k431-act="more" style="' +
      _k431BtnStyle(false, _k431ShowAll) + '">' +
      (_k431ShowAll ? '收起，只看最要紧的 ' + view.rows.length + ' 家店'
        : '展开全部 ' + view.allRows.length + ' 家店，挨个都能选') +
      '</button>';
  }
  rowsShown.forEach(function (r) {
    var active = r.id === view.selId;
    html += '<div style="box-sizing:border-box;min-width:0;padding:5px 0;' +
      'border-top:1px solid rgba(216,178,106,.28)">';
    html += _k431RowHtml(
      (r.canHelp ? '▲ ' : '● ') + r.name,
      r.phaseName + (r.bottleneckName
        ? ' · 瓶颈在' + r.bottleneckName : ''),
      [[[r.city, r.zone].filter(Boolean).join(' · '),
        r.mgr ? '店长' + r.mgr : '',
        r.orders ? '一天约 ' + r.orders + ' 单' : '',
        r.staff ? r.staff + ' 个人在岗' : '',
        r.ops != null ? '每人一天约 ' + r.ops + ' 单' : '',
        r.maintYuan != null
          ? '本月设备维保花费 ' + _k431Money(r.maintYuan) : '',
        r.flowTxt].filter(Boolean).join('，'),
       r.lastDay ? '上回' + r.lastTxt + '办过' +
         (r.nextTxt ? '，' + r.nextTxt + '之后再办' : '') : '',
      ].filter(Boolean).join('；'));
    html += '<button type="button" data-k431-act="sel|' +
      _k431Esc(encodeURIComponent(r.id)) +
      '" aria-pressed="' + (active ? 'true' : 'false') + '" style="' +
      _k431BtnStyle(false, active) + '">' +
      (active ? '● 正在看这家' : '◆ 看这家') + ' · ' +
      _k431Esc(r.name) + '</button>';
    html += '</div>';
  });
  if (view.sel) {
    html += '<div style="' + _k431HeadStyle() + '">☰ ' +
      _k431Esc(view.sel.name) + '后厨四环</div>';
    if (!view.stations.length) {
      html += '<div style="' + _k431SubStyle() + ';padding:2px 0">' +
        _k431Esc(view.sel.phase === 'closed'
          ? '这家店没开门，后厨没在转；重新开门了这里就会摆出来。'
          : '单量或店员人数暂缺，四环哪一环吃紧先看不清，不编工位单量。') +
        '</div>';
    }
    view.stations.forEach(function (s) {
      html += _k431RowHtml(
        (s.isBottleneck ? '▲ ' : '● ') + s.name +
          (s.isBottleneck ? '（瓶颈）' : ''),
        s.levelName, '');
      html += '<div style="' + _k431SubStyle() + ';padding:2px 0">' +
        _k431Esc(s.basis) + '</div>';
    });
  }
  view.missing.forEach(function (m) {
    html += '<div style="' + _k431SubStyle() + ';padding:2px 0">' +
      _k431Esc(m) + '</div>';
  });
  if (view.sel && view.steps) {
    var sel = view.sel;
    html += '<div style="' + _k431HeadStyle() + '">¥ 亲手干预 · ' +
      _k431Esc(sel.name) + '</div>';
    html += '<div style="margin:4px 0;overflow-wrap:anywhere">' +
      '钱从公司现金出、记在这家店名下；这一笔只记干预本身与当时后厨的样子，' +
      '不改总账流水与排班，不替门店记维保花费，一个月后回看当时与眼下对照。' +
      '</div>';
    _k431Kinds.forEach(function (kind) {
      var step = view.steps[kind];
      var confirming = _k431Confirm.indexOf(kind + ':' + sel.id + ':') === 0;
      html += '<div style="display:flex;flex-wrap:wrap;min-width:0">';
      if (confirming) {
        html += '<span style="flex:1 1 220px;min-width:0;margin:4px 0;' +
          'overflow-wrap:anywhere">真要给' + _k431Esc(sel.name) +
          '办' + step.kindName + '吗？一共 ' + _k431Money(step.totalYuan) +
          '，钱从公司现金出。</span>';
        html += '<button type="button" data-k431-act="yes|' + kind + '|' +
          _k431Esc(encodeURIComponent(sel.id)) + '" style="' +
          _k431BtnStyle(false, true) + '">¥ 就这样办</button>';
        html += '<button type="button" data-k431-act="no" style="' +
          _k431BtnStyle(false, false) + '">✦ 再想想</button>';
      } else {
        html += '<button type="button" data-k431-act="ask|' + kind + '|' +
          _k431Esc(encodeURIComponent(sel.id)) + '"' +
          (step.can ? '' : ' disabled') + ' style="' +
          _k431BtnStyle(!step.can, false) + '">¥ ' + step.kindName +
          ' · ' + _k431Money(step.totalYuan) + '</button>';
      }
      html += '</div>';
      html += '<div style="' + _k431SubStyle() + ';padding:2px 0">' +
        step.kindName + '，底钱 ' +
        _k431Money(step.baseYuan) + '、跑动花费 ' +
        _k431Money(step.subYuan) + '；' +
        _k431Esc(step.why) + '。</div>';
    });
  }
  html += '<div style="' + _k431HeadStyle() + '">☰ 一个月回看</div>';
  html += '<div style="margin:4px 0;overflow-wrap:anywhere">' +
    _k431Esc(view.review.text) + '</div>';
  if (view.history.length > 6) {
    html += '<div style="' + _k431SubStyle() + ';padding:2px 0">' +
      '流水一共 ' + view.history.length + ' 笔，先摆最近 6 笔，还有 ' +
      (view.history.length - 6) + ' 笔更早的没摆出来。</div>';
  }
  view.history.slice(0, 6).forEach(function (e) {
    html += '<div style="' + _k431SubStyle() + ';padding:2px 0">' +
      _k431Esc(e.text) + '</div>';
  });
  html += '</div>';
  return html;
}
function kitchen431Bind(root, rerender) {
  if (!root || !root.querySelectorAll) return;
  var done = function (m) {
    _k431Msg = m || '';
    if (typeof rerender === 'function') rerender();
    else if (root) { root.innerHTML = kitchen431CardHTML(); kitchen431Bind(root); }
  };
  root.querySelectorAll('[data-k431-act]').forEach(function (b) {
    if (b._k431Bound) return; /* 同一按钮绑两次会点一次办两遍 */
    b._k431Bound = true;
    b.addEventListener('click', function () {
      var act = String(b.getAttribute('data-k431-act') || '');
      var parts = act.split('|');
      var r = null;
      var decode = function (v) {
        try { return decodeURIComponent(v || ''); } catch (e) { return v || ''; }
      };
      if (act === 'more') {
        _k431ShowAll = !_k431ShowAll;
        done('');
        return;
      } else if (parts[0] === 'sel') {
        _k431SelId = decode(parts[1]);
        _k431Confirm = '';
        done('');
        return;
      } else if (parts[0] === 'ask') {
        r = kitchen431Help(decode(parts[2]), parts[1]);
        if (!r || !r.needConfirm) _k431Confirm = '';
      } else if (parts[0] === 'yes') {
        r = kitchen431Help(decode(parts[2]), parts[1], _k431Confirm,
          { founderConfirmed: true });
        if (!r || !r.needConfirm) _k431Confirm = '';
      } else if (act === 'no') {
        _k431Confirm = '';
        done('先不办，钱还留在公司现金里，这家店后厨照原样转着。');
        return;
      }
      done(r && r.msg);
    });
  });
}
/* 总部总览挂载：整张卡摆到眼前，办完事重画。 */
function kitchen431Mount(el, rerender) {
  if (!el || typeof document === 'undefined' || !document.createElement) return false;
  var card = document.createElement('div');
  card.className = 'miniCard glass';
  card.style.marginBottom = '12px';
  card.innerHTML = '<h4>后厨工位哪一环最吃紧</h4><div id="kitchen431CardBox"></div>';
  el.appendChild(card);
  var box = card.querySelector ? card.querySelector('#kitchen431CardBox') : null;
  if (!box) return false;
  var draw = function () {
    box.innerHTML = kitchen431CardHTML();
    kitchen431Bind(box, typeof rerender === 'function' ? rerender : draw);
  };
  draw();
  return true;
}
/* ================= 后厨工位哪一环最吃紧结束 v4.31 ================= */
