/* ================= 盘口撮合怎么成价（sandbox/orderbook432.js）v4.32 =================
 * 阶段四证券市场深化第一步（照 design-history/
 * SECURITIES-MARKET.md「股价由真实交易形成、K线是成交
 * 结果不是行情生成器」）：总部卡上把一家同业公司的盘口
 * 摆开看——买卖五档各挂了多少、席位彼此撮合成交了哪几
 * 笔（买方是谁、卖方是谁、什么价、多少股、哪一天），今
 * 日这根K线的开、高、低、收照成交一笔笔算，不拿参考价
 * 凑数；老板亲手选一件办——挂单试探或请做市商报价，钱
 * 真从公司现金出、留单号凭证；一个月后回看当时与眼下
 * 对照。
 *   ① 只读现账，暂缺明说不编数：同业名单与参考价读同
 *      业账，买卖五档、席位挂单与撮合成交读盘口账原格
 *      守卫读取（orderBookView / orderBookSeatOrders /
 *      orderBookMatch 在场才读，不在场明说盘口暂缺）。
 *      成交只记到日子，盘中几点几分现账没记，明说暂缺
 *      不编时分；今日K线只照读到的成交算开高低收与量
 *      额，没有成交就明说这根还没成形。只看不落键，不
 *      替盘口账、同业投资账落键，不冻钱、不落持仓。
 *   ② 亲手干预两件选一件：挂单试探（在买一卖一之间探
 *      一探两边肯不肯让价）或请做市商报价（请人把买卖
 *      两边报价摆密些），先问一句确认了才真办，钱只从
 *      公司现金一处出（misc 科目、挂本卡编号）留单号，
 *      只记干预与办时盘口样子；这笔钱不进证券账户、不
 *      算买股成交、不冻挂单钱、不进今日成交额重复算，
 *      真买真卖仍走盘口挂单那条路。干预可办只认真实
 *      账：买卖两边都有挂单、今日真有成交才办；一边空
 *      着或还没成交的，明说先看不清、不花这笔钱。
 *   ③ 同一家公司隔三十天再办下一回（两件合算冷却）；
 *      账暂缺、现金不够整笔不动明说为什么；大额另过既
 *      有重大事项核对，没确认一分不动。两步确认记金
 *      额、日子与当时盘口样子，变价、隔日或样子变了拒
 *      绝重确认不扣款。
 *   ④ 一个月回看只读现账对照，只看变化不归因：价差宽
 *      了窄了、成交多了少了，都不都算到这一笔头上。
 * 状态挂 GAME.state.cross.orderbook432（格式仍为 1），
 * 懒建只看不落键，旧档照常打开。读档清洗白名单验真：
 * 记录须与公司流水凭证对得上才留（流水已滚动淘汰的除
 * 外），假记录抢不走凭证；entries 丢失但凭证还在时照
 * 凭证重建，冷却与单号不失效重扣；已退回的不复活。
 * 防双计：干预流水挂本卡编号（bizRef.type=
 * 'orderbook432'）、摘要以「挂单试探 /请做市商报价 」
 * 开头，旧链只认挂店编号的流水、本就不进旧链账；集成
 * 时旧链排除表回补「挂单试探|请做市商报价」两词更稳。
 * 文案只写游戏世界里的事，日期年月日，按钮不小于
 * 44px。
 * 集成（集成组）：
 *   - 拼版位置：排在 orderbook-ops.js、sector-invest-
 *     ops.js 之后（守卫 typeof，无硬依赖）；加块同步改
 *     前一区块 end，并同步 twin 仓库 sandbox/ 镜像再
 *     拼版；
 *   - 总部 hq.js 加 orderbook432Box 容器调
 *     orderbook432Mount(容器)，卡上按钮由本文件自己绑
 *     定处理；
 *   - save.js 登记豁免一行（豁免表加 orderbook432: 1）
 *     与恢复一行（orderbook432Restore(_saveClone(
 *     g.cross.orderbook432))，旧档传 undefined 清残
 *     留）。
 * 函数名查重：orderbook432 / _ob432 前缀在 sandbox 内
 * 无重名（2026-12-18 grep 核过）。 */
var _ob432Params = {
  coolDays: 30,           /* 同一家公司隔这么久再办下一回 */
  windowDays: 30,         /* 回看对照：近一个月对再往前一个月 */
  entryCap: 60,           /* 干预记录留最近这么多笔 */
  topRows: 8,             /* 公司名单先摆这么多家 */
  /* 跑动花费照今日成交额算：试探每五百万元成交额约一
   * 百元、请做市商每四百万元约一百元，封顶。 */
  probe: { baseYuan: 800, perYuan: 5000000, capYuan: 3600 },
  maker: { baseYuan: 1500, perYuan: 4000000, capYuan: 4800 },
};
var _ob432Kinds = ['probe', 'maker'];
var _ob432KindNames = { probe: '挂单试探', maker: '请做市商报价' };
var _ob432DocPrefix = { probe: 'OB', maker: 'OM' };
var _ob432PhaseNames = { trading: '买卖都有价、今日有成交',
  quiet: '盘口还没成价', missing: '盘口账暂缺' };
var _ob432SelSym = '';    /* 卡上点选的公司，只存页面变量 */
var _ob432Msg = '';
var _ob432Confirm = '';   /* 先问一句时记下种类、公司、金额、日子与当时样子，只记在眼前 */
var _ob432ShowAll = false; /* 公司名单展开全部，只存页面变量 */

/* ---------- 小工具 ---------- */
function _ob432Esc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
  });
}
function _ob432Num(v, lo, hi, dft) {
  var n = +v;
  if (!isFinite(n)) return dft;
  return Math.max(lo, Math.min(hi, n));
}
function _ob432Day() {
  try {
    var d = +GAME.state.time.day;
    if (isFinite(d) && d >= 1 && d <= 100000) return Math.floor(d);
  } catch (e) {}
  try { return (typeof gDay !== 'undefined' && isFinite(+gDay)) ? Math.floor(+gDay) : 214; }
  catch (e) { return 214; }
}
/* 日历锚点：第 1 天 = 2026年5月4日（store.js 唯一来源） */
function _ob432Date(day) {
  try { if (typeof fmtDate === 'function') return fmtDate(day); } catch (e) {}
  var dt = new Date(2026, 4, 4 + (Math.floor(day) - 1));
  return dt.getFullYear() + '年' + (dt.getMonth() + 1) + '月' + dt.getDate() + '日';
}
function _ob432Ymd(day) {
  var dt = new Date(2026, 4, 4 + (Math.floor(day) - 1));
  try { if (typeof gameDate === 'function') dt = gameDate(day); } catch (e) {}
  return dt.getFullYear() + String(dt.getMonth() + 1).padStart(2, '0') +
    String(dt.getDate()).padStart(2, '0');
}
function _ob432Money(yuan) {
  var n = Math.round(+yuan || 0);
  return (n < 0 ? '-¥' : '¥') + Math.abs(n).toLocaleString('zh-CN');
}
function _ob432PriceC(c) {
  if (c == null || !isFinite(+c)) return '暂缺';
  return '¥' + (+c / 100).toLocaleString('zh-CN',
    { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}
function _ob432State() {
  try {
    return (typeof GAME !== 'undefined' && GAME && GAME.state &&
      typeof GAME.state === 'object') ? GAME.state : null;
  } catch (e) { return null; }
}
function _ob432IsObj(v) { return !!v && typeof v === 'object' && !Array.isArray(v); }
/* 账上读到的数：是有限数才认，读不到返回 null（暂缺，不编） */
function _ob432ReadNum(v, lo, hi) {
  if (typeof v !== 'number' || !isFinite(v)) return null;
  if (v < lo || v > hi) return null;
  return v;
}
function _ob432Cash() {
  var st = _ob432State();
  var c = st && st.money ? st.money.cash : null;
  return (typeof c === 'number' && isFinite(c)) ? c : null;
}
function _ob432Reject(reason, msg, extra) {
  var r = { ok: false, reason: reason, msg: msg };
  if (extra) Object.keys(extra).forEach(function (k) { r[k] = extra[k]; });
  _ob432Msg = msg;
  return r;
}
function _ob432KindId(v) {
  if (_ob432Kinds.indexOf(v) >= 0) return v;
  var hit = null;
  _ob432Kinds.forEach(function (k) {
    if (_ob432KindNames[k] === v) hit = k;
  });
  return hit;
}
function _ob432BadId(id) {
  return id == null || String(id) === '' || String(id) === '__proto__' ||
    String(id) === 'constructor' || String(id) === 'prototype' ||
    !/^[\w.-]{1,64}$/.test(String(id));
}
/* 办事花费：底钱加照今日成交额算的跑动花费，封顶；清
 * 洗时照同一规矩重算对平。 */
function _ob432Cost(kind, amountYuan) {
  var kp = _ob432Params[kind];
  var basis = Math.max(0, Math.round(+amountYuan || 0));
  var sub = Math.round(basis / kp.perYuan * 100 / 100) * 100;
  var total = Math.min(kp.capYuan, kp.baseYuan + sub);
  return { baseYuan: kp.baseYuan, subYuan: total - kp.baseYuan,
    totalYuan: total };
}
function _ob432SnapTxt(row) {
  if (!row) return '盘口账暂缺';
  return '买一 ' + _ob432PriceC(row.bid1C) + '、卖一 ' +
    _ob432PriceC(row.ask1C) + '，中间差 ' + row.spreadC + ' 分' +
    (row.crossed ? '（卖一比买一还低、买卖价交叉）' : '') +
    '，今日成交 ' +
    row.tradeCount + ' 笔、' + row.volumeQty.toLocaleString('zh-CN') +
    ' 股、成交额 ' + _ob432Money(row.amountYuan) + '，均价 ' +
    _ob432PriceC(row.vwapC);
}
function _ob432HasState() {
  try {
    return !!(typeof GAME !== 'undefined' && GAME.state && GAME.state.cross &&
      GAME.state.cross.orderbook432 &&
      typeof GAME.state.cross.orderbook432 === 'object' &&
      !Array.isArray(GAME.state.cross.orderbook432));
  } catch (e) { return false; }
}
function _ob432Blank(today) {
  var syms = {};
  try { Object.setPrototypeOf(syms, null); } catch (e) {}
  return { v: 1, seq: 0, engagedDay: today, syms: syms, entries: [] };
}
function _ob432NextSeq(st0) {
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
 * 上，摘要是干预那一处写下的那句，还认得出哪家公司、
 * 办的哪一件、办时买一卖一多少、成交几笔多少股成交额
 * 多少；清洗留记录时这类先留。已退回的同单号抵消，不
 * 复活。 */
function _ob432JournalVerified() {
  var hits = [];
  var st = _ob432State();
  var journal = st && st.money ? st.money.journal : null;
  if (!Array.isArray(journal)) return hits;
  journal.forEach(function (e) {
    if (!e || typeof e !== 'object') return;
    var memo = String(e.memo || '');
    var kind = memo.indexOf('挂单试探 ') === 0 ? 'probe'
      : memo.indexOf('请做市商报价 ') === 0 ? 'maker' : '';
    if (!kind) return;
    var m = /(?:OB|OM)-(\d{8})-(\d{3,9})(?!\d)/.exec(memo);
    if (!m) return;
    var hM = new RegExp('^' + _ob432KindNames[kind] +
      ' ([\\s\\S]+)（([\\w.-]+)） 买一(\\d+)分 卖一(\\d+)分 成交(\\d+)笔 (\\d+)股 成交额(\\d+)元（单号 ' +
      m[0] + '）$').exec(memo);
    if (!hM) return;
    var biz = (e.bizRef && typeof e.bizRef === 'object' &&
      !Array.isArray(e.bizRef)) ? e.bizRef : null;
    if (!biz || biz.type !== 'orderbook432' || biz.id == null) return;
    if (String(biz.id) !== hM[2]) return;
    hits.push({
      docNo: m[0], kind: kind, name: hM[1], sym: hM[2],
      bid1C: +hM[3], ask1C: +hM[4], tradeCount: +hM[5],
      volumeQty: +hM[6], amountYuan: +hM[7],
      day: Math.floor(_ob432Num(e.day, 0, 100000, 0)),
      totalYuan: Math.round(-_ob432Num(e.amountC, -10000000000000, 0, 0) / 100),
      bizId: String(biz.id),
    });
  });
  journal.forEach(function (e) {
    if (!e || typeof e !== 'object') return;
    var rm = /^办事费退回（单号 ([A-Z]{2}-\d{8}-\d{3,9})\)$/
      .exec(String(e.memo || ''));
    if (!rm) return;
    var biz = (e.bizRef && typeof e.bizRef === 'object' &&
      !Array.isArray(e.bizRef)) ? e.bizRef : null;
    if (!biz || biz.type !== 'orderbook432' || biz.id == null) return;
    var amt = _ob432Num(e.amountC, 0, 10000000000000, 0);
    for (var i = 0; i < hits.length; i++) {
      if (!hits[i].refunded && hits[i].docNo === rm[1] &&
          hits[i].bizId === String(biz.id) &&
          Math.round(amt / 100) === hits[i].totalYuan) {
        hits[i].refunded = true;
        break;
      }
    }
  });
  return hits;
}
/* 办时盘口样子自洽才认：价差对得上、K线开高低收不打
 * 架、均价落在高低之间、成交额与量价对得上。 */
function _ob432SnapOk(o) {
  var intOf = function (v, hi) {
    var n = _ob432ReadNum(v, 0, hi);
    return n == null ? null : Math.round(n);
  };
  var bid1C = intOf(o.bid1CBefore, 10000000);
  var ask1C = intOf(o.ask1CBefore, 10000000);
  var refPriceC = intOf(o.refPriceCBefore, 10000000);
  var tradeCount = intOf(o.tradeCountBefore, 100000);
  var volumeQty = intOf(o.volumeQtyBefore, 100000000);
  var amountYuan = intOf(o.amountYuanBefore, 100000000000);
  var vwapC = intOf(o.vwapCBefore, 10000000);
  var openC = intOf(o.openCBefore, 10000000);
  var highC = intOf(o.highCBefore, 10000000);
  var lowC = intOf(o.lowCBefore, 10000000);
  var closeC = intOf(o.closeCBefore, 10000000);
  if (!(bid1C > 0) || !(ask1C >= bid1C) || !(refPriceC > 0) ||
      !(tradeCount > 0) || !(volumeQty > 0) || !(amountYuan > 0) ||
      !(vwapC > 0) || !(openC > 0) || !(closeC > 0) ||
      !(highC >= Math.max(openC, closeC)) ||
      !(lowC > 0) || !(lowC <= Math.min(openC, closeC)) ||
      vwapC < lowC - 1 || vwapC > highC + 1) return null;
  if (Math.abs(amountYuan * 100 - volumeQty * vwapC) >
      volumeQty / 2 + 100) return null;
  return { bid1C: bid1C, ask1C: ask1C, spreadC: ask1C - bid1C,
    refPriceC: refPriceC, tradeCount: tradeCount,
    volumeQty: volumeQty, amountYuan: amountYuan, vwapC: vwapC,
    openC: openC, highC: highC, lowC: lowC, closeC: closeC };
}
/* 坏档清洗：只认白名单字段。记录须种类对、公司代码与
 * 名字样子对、办时盘口样子自洽、办事花费照规矩重算对
 * 平、单号样子对且单号里的日子与记录日子对得上、日子
 * 不在往后。合格记录先全筛出来再排新旧截断，垃圾挤不
 * 掉真记录；重复单号优先留流水对得上的那笔。同一家公
 * 司挨得比三十天还近的后到记录不留；每家公司上回日子
 * 与次数由留下的记录现算，单独塞的假日子不算数。只清
 * 洗已有状态，不给旧档添格。 */
function _ob432Clean(st) {
  if (!st || typeof st !== 'object' || Array.isArray(st)) return null;
  var today = _ob432Day();
  var P = _ob432Params;
  var hits = _ob432JournalVerified();
  var entries = [];
  (Array.isArray(st.entries) ? st.entries : [])
    .forEach(function (o) {
      if (!o || typeof o !== 'object' || Array.isArray(o)) return;
      var kind = _ob432KindId(o.kind);
      if (!kind || _ob432BadId(o.sym)) return;
      var name = String(o.name || '').trim();
      if (!name || name.length > 60 || /[<>]/.test(name)) return;
      var snap = _ob432SnapOk(o);
      if (!snap) return;
      var day = Math.round(_ob432Num(o.day, 0, 100000, 0));
      if (!(day >= 1) || day > today) return;
      if (Math.round(_ob432Num(o.basisYuan, 0, 1e12, 0)) !== snap.amountYuan) return;
      var cost = _ob432Cost(kind, snap.amountYuan);
      if (Math.round(_ob432Num(o.baseYuan, 0, 1e12, 0)) !== cost.baseYuan ||
          Math.round(_ob432Num(o.subYuan, 0, 1e12, 0)) !== cost.subYuan ||
          Math.round(_ob432Num(o.totalYuan, 0, 1e12, 0)) !== cost.totalYuan) return;
      var docNo = String(o.docNo || '');
      var m = new RegExp('^' + _ob432DocPrefix[kind] + '-(\\d{8})-(\\d{3,9})$')
        .exec(docNo);
      if (!m || m[1] !== _ob432Ymd(day)) return;
      entries.push({
        id: 'orderbook432-' + (+m[2]), docNo: docNo, kind: kind,
        kindName: _ob432KindNames[kind],
        sym: String(o.sym), name: name,
        refPriceCBefore: snap.refPriceC,
        bid1CBefore: snap.bid1C, ask1CBefore: snap.ask1C,
        spreadCBefore: snap.spreadC,
        tradeCountBefore: snap.tradeCount,
        volumeQtyBefore: snap.volumeQty,
        amountYuanBefore: snap.amountYuan, vwapCBefore: snap.vwapC,
        openCBefore: snap.openC, highCBefore: snap.highC,
        lowCBefore: snap.lowC, closeCBefore: snap.closeC,
        basisYuan: snap.amountYuan,
        baseYuan: cost.baseYuan, subYuan: cost.subYuan,
        totalYuan: cost.totalYuan,
        day: day, basis: String(o.basis || '').slice(0, 240),
        seqNo: +m[2], verified: false,
      });
    });
  /* entries 丢失但流水凭证还在时，照凭证重建记录，冷
   * 却与单号不因存档丢格失效重扣。凭证只记了买一卖一
   * 与成交量额，参考价与K线开高低收照均价摆、明说重
   * 建；花费照规矩须与凭证金额对平。 */
  hits.forEach(function (h) {
    if (entries.some(function (e) { return e.docNo === h.docNo; })) return;
    if (h.refunded || _ob432BadId(h.sym)) return;
    if (!h.name || h.name.length > 60 || /[<>]/.test(h.name)) return;
    if (!(h.day >= 1) || h.day > today) return;
    var docM = new RegExp('^' + _ob432DocPrefix[h.kind] +
      '-(\\d{8})-(\\d{3,9})$').exec(h.docNo);
    if (!docM || docM[1] !== _ob432Ymd(h.day)) return;
    var vwapC = h.volumeQty > 0
      ? Math.round(h.amountYuan * 100 / h.volumeQty) : 0;
    var snap = _ob432SnapOk({
      bid1CBefore: h.bid1C, ask1CBefore: h.ask1C,
      refPriceCBefore: vwapC, tradeCountBefore: h.tradeCount,
      volumeQtyBefore: h.volumeQty, amountYuanBefore: h.amountYuan,
      vwapCBefore: vwapC, openCBefore: vwapC, highCBefore: vwapC,
      lowCBefore: vwapC, closeCBefore: vwapC });
    if (!snap) return;
    var cost = _ob432Cost(h.kind, h.amountYuan);
    if (cost.totalYuan !== h.totalYuan) return;
    var seqNo = +docM[2];
    if (!(seqNo >= 1)) return;
    entries.push({
      id: 'orderbook432-' + seqNo, docNo: h.docNo, kind: h.kind,
      kindName: _ob432KindNames[h.kind],
      sym: h.sym, name: h.name,
      refPriceCBefore: snap.refPriceC,
      bid1CBefore: snap.bid1C, ask1CBefore: snap.ask1C,
      spreadCBefore: snap.spreadC,
      tradeCountBefore: snap.tradeCount,
      volumeQtyBefore: snap.volumeQty,
      amountYuanBefore: snap.amountYuan, vwapCBefore: snap.vwapC,
      openCBefore: snap.openC, highCBefore: snap.highC,
      lowCBefore: snap.lowC, closeCBefore: snap.closeC,
      basisYuan: snap.amountYuan,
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
      h.totalYuan === e.totalYuan &&
      h.sym === e.sym && h.kind === e.kind &&
      h.name === e.name &&
      h.bid1C === e.bid1CBefore && h.ask1C === e.ask1CBefore &&
      h.tradeCount === e.tradeCountBefore &&
      h.volumeQty === e.volumeQtyBefore &&
      h.amountYuan === e.amountYuanBefore;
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
    var st0 = _ob432State();
    var mo = st0 && _ob432IsObj(st0.money) ? st0.money : null;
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
  /* 截断优先保流水验真过的：每家公司最近一笔先保，其
   * 余照上限补；没验真的后留且不许挤掉验真过的、也不
   * 许占验真记录的冷却日子。 */
  var latestOf = function (wantVerified) {
    var m = Object.create(null);
    entries.forEach(function (e) {
      if (!!e.verified !== wantVerified) return;
      var cur = m[e.sym];
      if (!cur || e.day > cur.day ||
          (e.day === cur.day && e.seqNo > cur.seqNo)) m[e.sym] = e;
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
    return (keptDays[e.sym] || []).some(function (d) {
      return Math.abs(d - e.day) < P.coolDays;
    });
  };
  var keepOne = function (e) {
    kept.push(e); keptSet.add(e);
    (keptDays[e.sym] || (keptDays[e.sym] = [])).push(e.day);
  };
  entries.forEach(function (e) {
    if (!e.verified || kept.length >= latestCap) return;
    if (latestVerified[e.sym] === e) keepOne(e);
  });
  entries.forEach(function (e) {
    if (!e.verified || kept.length >= P.entryCap || keptSet.has(e)) return;
    if (!clashOf(e)) keepOne(e);
  });
  entries.forEach(function (e) {
    if (e.verified || kept.length >= latestCap) return;
    if (latestUnverified[e.sym] === e && !clashOf(e)) keepOne(e);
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
  var symRecs = {};
  try { Object.setPrototypeOf(symRecs, null); } catch (e) {}
  /* 单号序号保留存档里记的与留存记录里最大的那个，记
   * 录被截断淘汰后也不重用旧单号，免得重复扣款。 */
  var seq = Math.round(_ob432Num(st.seq, 0, 999999999, 0));
  hits.forEach(function (h) {
    var hs = +(String(h.docNo).match(/-(\d{3,9})$/) || [])[1];
    if (hs >= 1) seq = Math.max(seq, hs);
  });
  entries.forEach(function (e) {
    seq = Math.max(seq, e.seqNo);
    var rec = symRecs[e.sym] ||
      (symRecs[e.sym] = { sym: e.sym, lastDay: 0, count: 0 });
    rec.count++;
    if (e.day > rec.lastDay) rec.lastDay = e.day;
  });
  return {
    v: 1, seq: seq,
    engagedDay: Math.min(today,
      Math.round(_ob432Num(st.engagedDay, 0, 100000, 0))),
    syms: symRecs, entries: entries,
  };
}
/* 只看不写回：清洗只在手里算一份，状态原格一字不动，
 * 看卡、选公司都不改存档里的样子。 */
function _ob432Peek() {
  if (!_ob432HasState()) return null;
  try { return _ob432Clean(GAME.state.cross.orderbook432); }
  catch (e) { return null; }
}
function _ob432Ensure() {
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return null;
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object' ||
      Array.isArray(GAME.state.cross)) {
    GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  if (!_ob432HasState()) GAME.state.cross.orderbook432 = _ob432Blank(_ob432Day());
  var clean = _ob432Peek();
  if (clean) GAME.state.cross.orderbook432 = clean;
  return clean;
}
/* 读档后以存档为准：传存档里的 orderbook432，旧档传
 * undefined 删掉残留，不串档。 */
function orderbook432Restore(saved) {
  if (arguments.length === 0) return _ob432Peek();
  _ob432Msg = ''; _ob432Confirm = ''; _ob432SelSym = '';
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return null;
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object' ||
      Array.isArray(GAME.state.cross)) {
    GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  if (saved && typeof saved === 'object' && !Array.isArray(saved)) {
    GAME.state.cross.orderbook432 =
      _ob432Clean(JSON.parse(JSON.stringify(saved)));
  } else {
    delete GAME.state.cross.orderbook432;
  }
  return _ob432Peek();
}

/* ---------- 读现账（只读，不落键、不替别家的账落键） ---------- */
function _ob432Companies(today) {
  var list = null;
  try {
    if (typeof sectorInvCompanies === 'function') {
      list = sectorInvCompanies(today);
    }
  } catch (e) { list = null; }
  if (!Array.isArray(list)) return null;
  var seen = Object.create(null);
  var out = [];
  list.slice(0, 200).forEach(function (c) {
    if (!_ob432IsObj(c) || _ob432BadId(c.sym)) return;
    var sym = String(c.sym);
    if (seen[sym]) return;
    seen[sym] = true;
    var name = String(c.name || '').trim().slice(0, 60);
    out.push({ sym: sym, name: name || '没名字的公司',
      nameOk: !!name && !/[<>]/.test(name),
      sectorName: String(c.sectorName || '').trim().slice(0, 20),
      priceC: _ob432ReadNum(c.priceC, 0, 10000000),
      changePct: _ob432ReadNum(c.changePct, -100, 100) });
  });
  return out;
}
function _ob432Levels(raw) {
  if (!Array.isArray(raw)) return [];
  return raw.slice(0, 5).filter(function (l) {
    return _ob432IsObj(l) && _ob432ReadNum(l.priceC, 0, 10000000) > 0 &&
      _ob432ReadNum(l.qty, 0, 100000000) > 0;
  }).map(function (l) {
    return { priceC: Math.round(l.priceC), qty: Math.round(l.qty),
      orders: Math.round(_ob432Num(l.orders, 0, 100000, 0)),
      mineQty: Math.round(_ob432Num(l.mineQty, 0, 100000000, 0)) };
  });
}
/* 一家公司的盘口底账：五档读盘口账，成交优先照席位挂
 * 单彼此撮合的每一笔读全（买方、卖方、价、量都在），
 * 读不到全笔就用盘口账摆出的成交并明说只摆了前几笔。
 * 哪一头不在场就明说暂缺，不拿参考价编挂单成交。 */
function _ob432Book(wantSym, today, st) {
  var companies = _ob432Companies(today);
  var book = { known: false, companies: companies || [],
    sel: null, bids: [], asks: [], trades: [], seats: [],
    kline: null, missing: [] };
  if (!companies || !companies.length) {
    book.missing = ['同业名单', '买卖挂单', '成交记录'];
    return book;
  }
  var want = wantSym != null && wantSym !== '' ? String(wantSym) : _ob432SelSym;
  var comp = null;
  companies.forEach(function (c) { if (!comp && c.sym === want) comp = c; });
  if (!comp && want) {
    companies.forEach(function (c) { if (!comp && c.name === want) comp = c; });
  }
  if (!comp && want) {
    book.missing = ['这家公司的盘口（同业名单上没认出，暂缺不编）'];
    return book;
  }
  if (!comp) comp = companies[0];
  var v = null;
  try {
    if (typeof orderBookView === 'function') v = orderBookView(comp.sym, today);
  } catch (e) { v = null; }
  if (!v || !v.ok) {
    book.known = true;
    book.sel = {
      sym: comp.sym, name: comp.name, nameOk: comp.nameOk,
      sectorName: comp.sectorName,
      refPriceC: comp.priceC > 0 ? comp.priceC : null,
      changePct: comp.changePct, phase: 'missing',
      phaseName: _ob432PhaseNames.missing, canHelp: false,
      bid1C: null, ask1C: null, spreadC: null, tradeCount: null,
      volumeQty: null, amountYuan: null, vwapC: null,
      crossed: false,
      refMissing: !(comp.priceC > 0),
      helpCount: 0, lastDay: 0, lastTxt: '', nextDay: 0, nextTxt: '',
      missing: ['买卖挂单', '成交记录']
        .concat(comp.priceC > 0 ? [] : ['参考价']),
    };
    book.missing = ['买卖挂单与成交记录暂缺，只读到同业名单与参考价，不编盘口。'];
    return book;
  }
  var bids = _ob432Levels(v.bids);
  var asks = _ob432Levels(v.asks);
  var trades = null;
  var tradesNote = '';
  var tradesFromSeats = false;
  try {
    if (typeof orderBookSeatOrders === 'function' &&
        typeof orderBookMatch === 'function') {
      var matched = orderBookMatch(orderBookSeatOrders(comp.sym, today));
      if (matched && Array.isArray(matched.trades)) {
        trades = matched.trades;
        tradesFromSeats = true;
        tradesNote = '席位彼此撮合的每一笔都在这里；你自己挂单的成交另记在盘口挂单那张卡，不在这里重复算。';
      }
    }
  } catch (e) { trades = null; }
  if (!trades) {
    trades = Array.isArray(v.trades) ? v.trades : [];
    tradesNote = trades.length >= 20
      ? '盘口账只摆出前 20 笔成交，整日的开高低收先不下结论，暂缺不编。'
      : '成交照盘口账摆出的每一笔读。';
  }
  var cleanTrades = trades.slice(0, 200).filter(function (t) {
    return _ob432IsObj(t) && _ob432ReadNum(t.priceC, 0, 10000000) > 0 &&
      _ob432ReadNum(t.qty, 0, 100000000) > 0;
  }).map(function (t) {
    var priceC = Math.round(t.priceC);
    var qty = Math.round(t.qty);
    return { buySeatName: String(t.buySeatName || '买方暂缺').slice(0, 24),
      sellSeatName: String(t.sellSeatName || '卖方暂缺').slice(0, 24),
      priceC: priceC, qty: qty,
      amountYuan: Math.round(priceC * qty / 100),
      day: today, dateTxt: _ob432Date(today),
      timeTxt: '盘中时分现账没记、暂缺' };
  });
  var volumeQty = cleanTrades.reduce(function (n, t) { return n + t.qty; }, 0);
  var amountYuan = cleanTrades.reduce(function (n, t) { return n + t.amountYuan; }, 0);
  var vwapC = volumeQty > 0
    ? Math.round(amountYuan * 100 / volumeQty) : null;
  var bid1C = bids.length ? bids[0].priceC : null;
  var ask1C = asks.length ? asks[0].priceC : null;
  var refPriceRaw = _ob432ReadNum(v.refPriceC, 0, 10000000);
  var refPriceC = refPriceRaw > 0 ? refPriceRaw
    : comp.priceC > 0 ? comp.priceC : null;
  /* 交叉盘（卖一低于买一）与参考价暂缺：盘口对不上，
   * 明说并拦在付钱前，不照坏盘口办干预。 */
  var crossed = bid1C != null && ask1C != null && ask1C < bid1C;
  var refMissing = !(refPriceC > 0);
  var phase = bid1C != null && ask1C != null && cleanTrades.length &&
    !crossed && !refMissing
    ? 'trading' : 'quiet';
  var sel = {
    sym: comp.sym, name: String(v.name || comp.name).slice(0, 60),
    nameOk: comp.nameOk,
    sectorName: String(v.sectorName || comp.sectorName || '').slice(0, 20),
    refPriceC: refPriceC,
    changePct: _ob432ReadNum(v.changePct, -100, 100),
    capYi: _ob432ReadNum(v.capYi, 0, 1000000000),
    phase: phase, phaseName: _ob432PhaseNames[phase],
    canHelp: phase === 'trading',
    crossed: crossed, refMissing: refMissing,
    bid1C: bid1C, ask1C: ask1C,
    spreadC: bid1C != null && ask1C != null ? ask1C - bid1C : null,
    tradeCount: cleanTrades.length, volumeQty: volumeQty,
    amountYuan: amountYuan, vwapC: vwapC,
    helpCount: 0, lastDay: 0, lastTxt: '', nextDay: 0, nextTxt: '',
    missing: [],
  };
  if (bid1C == null) sel.missing.push('买盘挂单');
  if (ask1C == null) sel.missing.push('卖盘挂单');
  if (crossed) sel.missing.push('买卖价交叉（卖一低于买一）');
  if (refMissing) sel.missing.push('参考价');
  if (!cleanTrades.length) sel.missing.push('今日成交');
  var rec = st && st.syms ? st.syms[comp.sym] : null;
  if (rec) {
    sel.helpCount = rec.count;
    sel.lastDay = rec.lastDay;
    sel.lastTxt = rec.lastDay ? _ob432Date(rec.lastDay) : '';
    sel.nextDay = rec.lastDay ? rec.lastDay + _ob432Params.coolDays : 0;
    sel.nextTxt = sel.nextDay > today ? _ob432Date(sel.nextDay) : '';
  }
  book.known = true;
  book.sel = sel;
  book.bids = bids;
  book.asks = asks;
  book.trades = cleanTrades;
  book.tradesNote = tradesNote;
  book.seats = (Array.isArray(v.seats) ? v.seats : []).slice(0, 16)
    .filter(_ob432IsObj).map(function (s) {
      return { seatName: String(s.seatName || '').slice(0, 24),
        stance: String(s.stance || '').slice(0, 60),
        active: !!s.active,
        netYuan: Math.round(_ob432Num(s.netC, -1e13, 1e13, 0) / 100),
        stanceTxt: String(s.stanceTxt || '').slice(0, 80) };
    });
  if (cleanTrades.length) {
    var prices = cleanTrades.map(function (t) { return t.priceC; });
    book.kline = {
      openC: prices[0], closeC: prices[prices.length - 1],
      highC: Math.max.apply(null, prices),
      lowC: Math.min.apply(null, prices),
      volumeQty: volumeQty, amountYuan: amountYuan, vwapC: vwapC,
      tradeCount: cleanTrades.length,
      basis: '今日这根照成交一笔笔算：第一笔的价是开、最后一笔的价是收、' +
        '最高最低照每一笔比，量与额照每一笔加。开和收照撮合先后排、' +
        '不是照盘中时分排（盘中时分现账没记、暂缺）；' +
        (tradesFromSeats
          ? '这根只算席位彼此撮合的成交，不含你自己挂单的成交，' +
            '你自己的成交另记在盘口挂单那张卡，不在这里重复算。'
          : '这根照盘口账摆出的成交算，你自己挂单的成交在不在里头' +
            '现账没单列，不冒充全含。') +
        'K线是成交摆出来的样子，不是先画好再找成交来凑；参考价 ' +
        _ob432PriceC(refPriceC) +
        ' 只作对照，不进这根的开高低收，同一笔成交不重复算。' +
        '成交只记到' + _ob432Date(today) + '。',
    };
    sel.openC = book.kline.openC;
    sel.highC = book.kline.highC;
    sel.lowC = book.kline.lowC;
    sel.closeC = book.kline.closeC;
  } else {
    book.kline = null;
    sel.openC = sel.highC = sel.lowC = sel.closeC = null;
  }
  return book;
}
function _ob432Step(row, kind, today, cash) {
  var cost = row && row.amountYuan > 0
    ? _ob432Cost(kind, row.amountYuan)
    : { baseYuan: _ob432Params[kind].baseYuan, subYuan: 0, totalYuan: 0 };
  var why = '';
  if (!row) why = '没认出这是哪家公司';
  else if (_ob432BadId(row.sym) || !row.nameOk) {
    why = '这家公司的代码或名字暂缺，先把同业账记细了再办';
  } else if (row.phase === 'missing') {
    why = row.name + '的买卖挂单与成交记录暂缺，盘口看不清，先把账记细了再办，免得闭着眼睛花钱';
  } else if (row.crossed) {
    why = row.name + '眼下卖一 ' + _ob432PriceC(row.ask1C) +
      ' 比买一 ' + _ob432PriceC(row.bid1C) +
      ' 还低、买卖价交叉，盘口对不上，先把盘口账核细了再办，不照交叉盘花钱';
  } else if (row.refMissing) {
    why = row.name + '的参考价暂缺，盘口成价没个对照，先把同业账记细了再办，不凭空花钱';
  } else if (row.phase === 'quiet') {
    why = row.name + '的' + row.missing.join('、') +
      '有一头暂缺，买卖还没成价，先等盘口有价有成交再办，不凭空花钱';
  } else if (!(cost.totalYuan > 0)) {
    why = row.name + '这一回的办事花费还没算清，先把账记细了再办，免得闭着眼睛花钱';
  } else if (row.nextDay > today) {
    why = '上回' + row.lastTxt + '刚给这家公司办过，' +
      row.nextTxt + '之后再办下一回';
  } else if (cash == null) why = '公司现金的账还没对上，先不办';
  else if (cash < cost.totalYuan) {
    why = '这一回要花 ' + _ob432Money(cost.totalYuan) +
      '，公司现金只有 ' + _ob432Money(cash) + '，还差 ' +
      _ob432Money(cost.totalYuan - cash);
  }
  return {
    kind: kind, kindName: _ob432KindNames[kind],
    baseYuan: cost.baseYuan, subYuan: cost.subYuan,
    totalYuan: cost.totalYuan,
    basisYuan: row ? row.amountYuan : null,
    can: !why, why: why || '现在就可以办',
  };
}
function _ob432EntryView(e, sel, today) {
  var row = sel && sel.sym === e.sym ? sel : null;
  var dueDay = e.day + _ob432Params.windowDays;
  var cmp = function (label, before, now) {
    return label + '办时' + (before == null ? '暂缺' : before) +
      '、眼下' + (now == null ? '暂缺' : now);
  };
  var parts = [
    cmp('买一卖一价差', e.spreadCBefore + ' 分',
      row && row.spreadC != null ? row.spreadC + ' 分' : null),
    cmp('成交笔数', e.tradeCountBefore + ' 笔',
      row && row.tradeCount != null ? row.tradeCount + ' 笔' : null),
    cmp('成交量', e.volumeQtyBefore.toLocaleString('zh-CN') + ' 股',
      row && row.volumeQty != null
        ? row.volumeQty.toLocaleString('zh-CN') + ' 股' : null),
    cmp('成交额', _ob432Money(e.amountYuanBefore),
      row && row.amountYuan != null ? _ob432Money(row.amountYuan) : null),
    cmp('成交均价', _ob432PriceC(e.vwapCBefore),
      row && row.vwapC != null ? _ob432PriceC(row.vwapC) : null),
  ];
  var text = _ob432Date(e.day) + '给' + e.name + '办了' + e.kindName +
    '（单号 ' + e.docNo + '），花了' +
    _ob432Money(e.totalYuan) + '；' + parts.join('；') +
    (!row ? '。眼下看的不是这家公司，变化先对照不了。'
      : today >= dueDay
        ? '。已经满一个月，变化只对照，不都算到这一笔头上。'
        : '。还没满一个月，' + _ob432Date(dueDay) + '再回看，变化只对照。');
  return {
    docNo: e.docNo, kind: e.kind, kindName: e.kindName,
    sym: e.sym, name: e.name,
    spreadCBefore: e.spreadCBefore,
    spreadCNow: row ? row.spreadC : null,
    tradeCountBefore: e.tradeCountBefore,
    tradeCountNow: row ? row.tradeCount : null,
    volumeQtyBefore: e.volumeQtyBefore,
    volumeQtyNow: row ? row.volumeQty : null,
    amountYuanBefore: e.amountYuanBefore,
    amountYuanNow: row ? row.amountYuan : null,
    vwapCBefore: e.vwapCBefore, vwapCNow: row ? row.vwapC : null,
    totalYuan: e.totalYuan, day: e.day, dateTxt: _ob432Date(e.day),
    dueTxt: _ob432Date(dueDay), due: today >= dueDay,
    text: text,
  };
}
function _ob432Review(st, sel, today) {
  var P = _ob432Params;
  var history = st ? st.entries.map(function (e) {
    return _ob432EntryView(e, sel, today);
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
      _ob432Money(recent.totalYuan) + '；再往前一个月办过' +
      earlier.count + '回，共花' + _ob432Money(earlier.totalYuan) +
      '。每回办时买一卖一差几分、成交几笔多少股，眼下各是多少，都在下面对照。'
    : '近一个月还没亲手给哪家公司办挂单试探或请做市商报价' +
      (earlier.count
        ? '；再往前一个月办过' + earlier.count + '回，共花' +
          _ob432Money(earlier.totalYuan) + '。'
        : '；哪家公司盘口价差宽、成交稀，就亲手办一回，一个月后回看。');
  return { recent: recent, earlier: earlier, text: text, history: history };
}

/* ---------- 只读现状 ---------- */
function orderbook432View(selSym) {
  var P = _ob432Params;
  var today = _ob432Day();
  var cash = _ob432Cash();
  var st = _ob432Peek();
  var book = _ob432Book(selSym, today, st);
  var sel = book.sel;
  var missing = book.missing.slice();
  if (!book.companies.length) {
    missing.push('同业名单暂缺，哪家公司盘口怎么成价先看不了，不编挂单成交。');
  }
  if (cash == null) {
    missing.push('公司现金的账还没对上，干预要花多少、够不够付先看不了。');
  }
  if (sel && sel.missing.length && sel.phase !== 'missing') {
    missing.push(sel.crossed
      ? sel.name + '眼下买卖价交叉（卖一低于买一），盘口对不上，' +
        '先核细盘口账再办干预，钱先不动。'
      : sel.name + '的' + sel.missing.join('、') +
        '暂缺，读到多少摆多少，不拿估算数充数。');
  }
  var review = _ob432Review(st, sel, today);
  var text;
  if (!sel) {
    text = '同业名单还没对上，盘口撮合这串先看不了，不编挂单、不编成交。';
  } else if (sel.phase === 'missing') {
    text = '同业名单上 ' + book.companies.length + ' 家公司，眼下看的是' +
      sel.name + '（' + sel.sym + '），参考价 ' +
      _ob432PriceC(sel.refPriceC) + '；买卖挂单与成交记录暂缺，' +
      '这家公司今天怎么成价先看不清。';
  } else {
    text = '同业名单上 ' + book.companies.length + ' 家公司，眼下看的是' +
      sel.name + '（' + sel.sym + '，' + sel.sectorName + '），参考价 ' +
      _ob432PriceC(sel.refPriceC) + '；' + _ob432SnapTxt(sel) + '。' +
      (cash == null ? '' : '公司现金眼下 ' + _ob432Money(cash) + '。');
  }
  return {
    known: !!sel, day: today, dateTxt: _ob432Date(today),
    cashYuan: cash,
    companies: book.companies.slice(0, P.topRows),
    allCompanies: book.companies,
    companyCount: book.companies.length,
    selSym: sel ? sel.sym : '', sel: sel,
    bids: book.bids, asks: book.asks, trades: book.trades,
    tradesNote: book.tradesNote || '', seats: book.seats,
    kline: book.kline,
    steps: sel ? {
      probe: _ob432Step(sel, 'probe', today, cash),
      maker: _ob432Step(sel, 'maker', today, cash),
    } : null,
    history: review.history, review: review,
    missing: missing, text: text,
  };
}
function _ob432Gate(fee, opts, what) {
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
      _ob432Money(fee) + '，没确认之前一分钱不动。',
  };
}
function _ob432GateRollback(opts) {
  try {
    if (typeof governanceMajorGateRollback === 'function') {
      governanceMajorGateRollback(opts);
    }
  } catch (e) {}
}
function _ob432GateCommit(opts) {
  try {
    if (typeof governanceMajorGateCommit === 'function') {
      governanceMajorGateCommit(opts);
    }
  } catch (e) {}
}
/* 公司现金一处出钱：挂单试探与请做市商报价的办事费只
 * 从这里走，misc 科目、挂本卡编号。付不出去整笔不动。 */
function _ob432PayCompany(total, why, sym) {
  try {
    return !!(typeof GAME !== 'undefined' && GAME.mut && GAME.mut.money &&
      typeof GAME.mut.money.spend === 'function' &&
      GAME.mut.money.spend(total, why,
        { acct: 'misc', bizRef: { type: 'orderbook432', id: sym },
          memo: why }));
  } catch (e) { return false; }
}
/* 付了钱记录却没留住时的退回：照原金额退回公司现金、
 * 摘要写清退回与单号，不冒充干预凭证；退不回去就明
 * 说，不装没事。 */
function _ob432RefundCompany(total, docNo, sym) {
  try {
    var why = '办事费退回（单号 ' + docNo + '）';
    return !!(typeof GAME !== 'undefined' && GAME.mut && GAME.mut.money &&
      typeof GAME.mut.money.earn === 'function' &&
      GAME.mut.money.earn(total, why,
        { acct: 'misc', bizRef: { type: 'orderbook432', id: sym },
          memo: why }));
  } catch (e) { return false; }
}
/* 付钱后验记录存活：照白名单再收一遍后这张单还在，
 * 才算真办成；不在就是样子越界被清洗丢掉，须退钱。 */
function _ob432RecordAlive(docNo) {
  var st = _ob432Peek();
  return !!(st && Array.isArray(st.entries) &&
    st.entries.some(function (e) { return e.docNo === docNo; }));
}

/* ---------- 亲手干预：挂单试探 / 请做市商报价（两步确认） ---------- */
function orderbook432Help(sym, kindName, confirmed, opts) {
  opts = (opts && typeof opts === 'object' && !Array.isArray(opts)) ? opts : {};
  var kind = _ob432KindId(kindName);
  if (!kind) {
    return _ob432Reject('kind',
      '没认出办哪一件，先选挂单试探还是请做市商报价再办，钱一分没动。');
  }
  var view0 = orderbook432View(sym);
  var row0 = view0.sel;
  if (!row0 || (String(row0.sym) !== String(sym) &&
      row0.name !== String(sym))) {
    return _ob432Reject('sym',
      '同业名单上没认出这家公司，先选一家再办，钱一分没动。');
  }
  var today = _ob432Day();
  var view = view0;
  var row = row0;
  var step = view.steps ? view.steps[kind] : null;
  if (!step || !step.can) {
    return _ob432Reject('help',
      row.name + '这一回先办不了：' +
        (step ? step.why : '这家公司的盘口账暂缺') + '，钱一分没动。',
      { sym: row.sym, kind: kind, phase: row.phase,
        totalYuan: step ? step.totalYuan : 0 });
  }
  /* 先问时把种类、公司、金额、日子与当时盘口样子记成
   * 一串，确认时整串对得上才办；变价、隔日、样子变了
   * 或拿旧串来，都重新问一遍，钱一分不动。 */
  var confirmKey = kind + ':' + row.sym + ':' + step.totalYuan +
    ':' + today + ':' + row.phase + ':' +
    JSON.stringify(row) + ':' + view.cashYuan;
  var askedKey = _ob432Confirm;
  var yesKey = typeof confirmed === 'string' ? confirmed
    : confirmed === true ? askedKey : '';
  if (!yesKey || !askedKey) {
    _ob432Confirm = confirmKey;
    _ob432SelSym = row.sym;
    return _ob432Reject('confirm',
      '真要给' + row.name + '办' + step.kindName + '吗？' +
      _ob432SnapTxt(row) + '。' + (kind === 'probe'
        ? '在买一卖一之间探一探两边肯不肯让价，办事底钱 '
        : '请做市商把买卖两边报价摆密些、价差收一收，办事底钱 ') +
      _ob432Money(step.baseYuan) + '、跑动花费 ' +
      _ob432Money(step.subYuan) + '，一共 ' +
      _ob432Money(step.totalYuan) +
      '，钱从公司现金出。这一笔只记你亲手办过这件事和当时盘口的样子，' +
      '不进证券账户、不算买股成交、不冻挂单钱、不进今日成交额，' +
      '真买真卖仍走盘口挂单那条路，同一笔钱不算两遍。' +
      '一个月后回看当时与眼下对照。想好了再确认，什么都还没变。',
      { needConfirm: true, sym: row.sym, kind: kind,
        confirmed: confirmKey, confirmKey: confirmKey,
        phase: row.phase, spreadC: row.spreadC,
        tradeCount: row.tradeCount, volumeQty: row.volumeQty,
        amountYuan: row.amountYuan,
        totalYuan: step.totalYuan });
  }
  if (yesKey !== askedKey || yesKey !== confirmKey) {
    var askedYuan = +String(askedKey).split(':')[2];
    _ob432Confirm = confirmKey;
    _ob432SelSym = row.sym;
    return _ob432Reject('confirm',
      '这一回和刚才问你时对不上了：刚才一共 ' +
      _ob432Money(isFinite(askedYuan) ? askedYuan : 0) + '，眼下一共 ' +
      _ob432Money(step.totalYuan) +
      '，日子或这家公司眼下的盘口也可能变了，钱一分没动。照眼下再确认一遍，确认了才办。',
      { needConfirm: true, sym: row.sym, kind: kind,
        confirmed: confirmKey, confirmKey: confirmKey,
        askedYuan: isFinite(askedYuan) ? askedYuan : null,
        totalYuan: step.totalYuan });
  }
  var gateOpts = {
    confirm: true, founderConfirmed: opts.founderConfirmed === true,
  };
  var gate = _ob432Gate(step.totalYuan, gateOpts, '这一回干预');
  if (gate) { _ob432Msg = gate.msg; return gate; }
  var hadKey = _ob432HasState();
  var st = _ob432Ensure();
  var undoKey = function () {
    if (!hadKey) {
      try { delete GAME.state.cross.orderbook432; } catch (e) {}
    }
  };
  if (!st) {
    _ob432GateRollback(gateOpts);
    return _ob432Reject('state', '眼下记不下这一笔，过会儿再试，钱一分没动。');
  }
  var fresh = orderbook432View(row.sym);
  var freshRow = fresh.sel;
  var freshStep = fresh.steps ? fresh.steps[kind] : null;
  if (!freshRow || String(freshRow.sym) !== String(row.sym) ||
      !freshStep || !freshStep.can ||
      JSON.stringify(freshRow) !== JSON.stringify(row) ||
      fresh.cashYuan !== view.cashYuan ||
      freshStep.totalYuan !== step.totalYuan) {
    undoKey();
    _ob432GateRollback(gateOpts);
    return _ob432Reject('help',
      row.name + '眼下的盘口和刚才对不上，先不办，钱一分没动。',
      { sym: row.sym, kind: kind });
  }
  row = freshRow;
  step = freshStep;
  st = _ob432Ensure() || st;
  var seq = _ob432NextSeq(st);
  var docNo = _ob432DocPrefix[kind] + '-' + _ob432Ymd(today) + '-' +
    String(seq).padStart(3, '0');
  var basis = row.name + '（' + row.sym + '），' + _ob432SnapTxt(row) +
    '；亲手办' + step.kindName + '，底钱 ' +
    _ob432Money(step.baseYuan) + '、跑动花费 ' +
    _ob432Money(step.subYuan) +
    '，钱从公司现金出，不进证券账户、不算买股成交，真买真卖仍走盘口挂单那条路。';
  var why = step.kindName + ' ' + row.name + '（' + row.sym + '）' +
    ' 买一' + row.bid1C + '分 卖一' + row.ask1C +
    '分 成交' + row.tradeCount + '笔 ' + row.volumeQty +
    '股 成交额' + row.amountYuan + '元（单号 ' + docNo + '）';
  if (!_ob432PayCompany(step.totalYuan, why, row.sym)) {
    undoKey();
    _ob432GateRollback(gateOpts);
    return _ob432Reject('settle',
      '这一回的钱没能付出去，干预没办成，钱一分没动，稍后再试。',
      { sym: row.sym, kind: kind });
  }
  st.seq = Math.max(Math.min(st.seq || 0, 999999999), seq);
  st.entries.unshift({
    id: 'orderbook432-' + seq, docNo: docNo, kind: kind,
    kindName: step.kindName,
    sym: row.sym, name: row.name,
    refPriceCBefore: row.refPriceC,
    bid1CBefore: row.bid1C, ask1CBefore: row.ask1C,
    spreadCBefore: row.spreadC,
    tradeCountBefore: row.tradeCount,
    volumeQtyBefore: row.volumeQty,
    amountYuanBefore: row.amountYuan, vwapCBefore: row.vwapC,
    openCBefore: row.openC, highCBefore: row.highC,
    lowCBefore: row.lowC, closeCBefore: row.closeC,
    basisYuan: row.amountYuan,
    baseYuan: step.baseYuan, subYuan: step.subYuan,
    totalYuan: step.totalYuan,
    day: today, basis: basis, seqNo: seq, verified: true,
  });
  var cleaned = _ob432Peek();
  if (cleaned) GAME.state.cross.orderbook432 = cleaned;
  if (!_ob432RecordAlive(docNo)) {
    var refunded = _ob432RefundCompany(step.totalYuan, docNo, row.sym);
    _ob432GateRollback(gateOpts);
    undoKey();
    _ob432Confirm = '';
    return _ob432Reject('settle',
      refunded
        ? '这一回的账没能记稳，办事费已退回公司现金，先不办，稍后再试。'
        : '这一回的账没能记稳，办事费退回也失败了，先别重复办，核对公司现金流水（单号 ' + docNo + '）再说。',
      { sym: row.sym, kind: kind });
  }
  _ob432GateCommit(gateOpts);
  _ob432Confirm = '';
  _ob432SelSym = row.sym;
  _ob432Msg = '✓ ' + _ob432Date(today) + '，给' + row.name +
    '办了' + step.kindName + '（单号 ' + docNo + '），花了 ' +
    _ob432Money(step.totalYuan) + '（底钱 ' +
    _ob432Money(step.baseYuan) + '、跑动花费 ' +
    _ob432Money(step.subYuan) + '）；当时' + _ob432SnapTxt(row) + '，' +
    _ob432Date(today + _ob432Params.coolDays) +
    '回看当时与眼下对照。同一家公司隔三十天再办下一回。';
  return {
    ok: true, docNo: docNo, kind: kind, kindName: step.kindName,
    sym: row.sym, name: row.name,
    spreadCBefore: row.spreadC, phaseBefore: row.phase,
    tradeCountBefore: row.tradeCount,
    volumeQtyBefore: row.volumeQty,
    amountYuanBefore: row.amountYuan,
    baseYuan: step.baseYuan, subYuan: step.subYuan,
    totalYuan: step.totalYuan,
    dateTxt: _ob432Date(today), basis: basis, msg: _ob432Msg,
  };
}
function orderbook432Act(act, arg, confirmed) {
  var kind = _ob432KindId(act);
  if (kind) {
    var sym = arg && typeof arg === 'object' ? arg.sym : arg;
    return orderbook432Help(sym, kind,
      confirmed === true || typeof confirmed === 'string'
        ? confirmed : false,
      { founderConfirmed: !!(arg && typeof arg === 'object' &&
          arg.founderConfirmed === true) });
  }
  return { ok: false, reason: 'act', msg: '这件事先不做，盘口撮合这串慢慢看。' };
}

/* ---------- 卡片：盘口撮合怎么成价（只看不落键） ---------- */
function _ob432BtnStyle(disabled, active) {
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
function _ob432HeadStyle() {
  return 'margin-top:10px;font-weight:700;color:#E8C87E;overflow-wrap:anywhere';
}
function _ob432SubStyle() {
  return 'opacity:.82;font-size:12px;color:#D8E2DC;overflow-wrap:anywhere';
}
function _ob432RowHtml(label, amountTxt, note) {
  return '<div style="box-sizing:border-box;display:flex;flex-wrap:wrap;' +
    'justify-content:space-between;gap:4px 12px;min-width:0;' +
    'padding:4px 0;border-top:1px solid rgba(216,178,106,.28)">' +
    '<span style="flex:1 1 160px;min-width:0;overflow-wrap:anywhere">' +
    _ob432Esc(label) +
    (note ? ' <span style="' + _ob432SubStyle() + '">' +
      _ob432Esc(note) + '</span>' : '') +
    '</span><span style="flex:0 1 auto;min-width:0;text-align:right;' +
    'font-weight:700;overflow-wrap:anywhere;color:#E8C87E">' +
    _ob432Esc(amountTxt) + '</span></div>';
}
function orderbook432CardHTML() {
  var view = orderbook432View();
  var html = '<div class="orderbook432-card" style="' +
    'box-sizing:border-box;min-width:0;overflow-wrap:anywhere;' +
    'background:linear-gradient(165deg,rgba(20,36,44,.92),' +
    'rgba(24,42,50,.88) 58%,rgba(18,32,40,.92));' +
    'backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);' +
    'border:1px solid rgba(216,178,106,.45);' +
    'border-left:4px solid #C99A3C;border-radius:16px;' +
    'padding:12px;color:#F3EAD8">';
  html += '<div style="' + _ob432SubStyle() + '">' +
    '买卖两边各挂各的价，价对上了才成交；今日这根K线照成交一笔笔摆出来。' +
    '</div>';
  if (_ob432Msg) {
    html += '<div role="status" style="margin:6px 0;overflow-wrap:anywhere">' +
      _ob432Esc(_ob432Msg) + '</div>';
  }
  html += '<div style="margin:6px 0;overflow-wrap:anywhere">' +
    _ob432Esc(view.text) + '</div>';
  html += '<div style="' + _ob432HeadStyle() + '">▲ 看哪家公司的盘口</div>';
  if (!view.allCompanies.length) {
    html += '<div style="' + _ob432SubStyle() + ';padding:2px 0">' +
      '同业名单暂缺，名单先空着，不编哪家公司盘口成价。' + '</div>';
  }
  var rowsShown = (_ob432ShowAll && view.allCompanies)
    ? view.allCompanies : view.companies;
  if (view.allCompanies && view.allCompanies.length > view.companies.length) {
    html += '<div style="' + _ob432SubStyle() + ';padding:2px 0">' +
      (_ob432ShowAll
        ? '同业名单上一共 ' + view.allCompanies.length + ' 家公司，全摆出来了。'
        : '先摆前 ' + view.companies.length + ' 家公司，还有 ' +
          (view.allCompanies.length - view.companies.length) +
          ' 家公司没摆出来。') + '</div>';
    html += '<button type="button" data-ob432-act="more" style="' +
      _ob432BtnStyle(false, _ob432ShowAll) + '">' +
      (_ob432ShowAll ? '收起，只看前 ' + view.companies.length + ' 家公司'
        : '展开全部 ' + view.allCompanies.length + ' 家公司，挨个都能选') +
      '</button>';
  }
  rowsShown.forEach(function (c) {
    var active = c.sym === view.selSym;
    html += '<div style="box-sizing:border-box;min-width:0;padding:5px 0;' +
      'border-top:1px solid rgba(216,178,106,.28)">';
    html += _ob432RowHtml(
      (active ? '▲ ' : '● ') + c.name,
      '参考价 ' + _ob432PriceC(c.priceC),
      [c.sym, c.sectorName,
        c.changePct != null
          ? '今日' + (c.changePct >= 0 ? '涨 ' : '跌 ') +
            Math.abs(c.changePct) + '%' : ''].filter(Boolean).join('，'));
    html += '<button type="button" data-ob432-act="sel|' +
      _ob432Esc(encodeURIComponent(c.sym)) +
      '" aria-pressed="' + (active ? 'true' : 'false') + '" style="' +
      _ob432BtnStyle(false, active) + '">' +
      (active ? '● 正在看这家' : '◆ 看这家') + ' · ' +
      _ob432Esc(c.name) + '</button>';
    html += '</div>';
  });
  if (view.sel) {
    var sel = view.sel;
    html += '<div style="' + _ob432HeadStyle() + '">☰ ' +
      _ob432Esc(sel.name) + '买卖五档</div>';
    if (sel.phase === 'missing') {
      html += '<div style="' + _ob432SubStyle() + ';padding:2px 0">' +
        '买卖挂单与成交记录暂缺，只读到参考价，不编盘口。' + '</div>';
    } else {
      var levelRows = function (levels, sideName, reversed) {
        if (!levels.length) {
          return '<div style="' + _ob432SubStyle() + ';padding:2px 0">' +
            sideName + '眼下没人挂单，暂缺不编。</div>';
        }
        return levels.map(function (l, i) {
          return _ob432RowHtml(
            sideName + ['一', '二', '三', '四', '五']
              [reversed ? levels.length - 1 - i : i],
            _ob432PriceC(l.priceC),
            l.qty.toLocaleString('zh-CN') + ' 股' +
              (l.mineQty > 0
                ? '，其中你的 ' + l.mineQty.toLocaleString('zh-CN') + ' 股'
                : ''));
        }).join('');
      };
      html += levelRows(view.asks.slice().reverse(), '卖', true);
      html += levelRows(view.bids, '买');
      html += '<div style="' + _ob432SubStyle() + ';padding:2px 0">' +
        _ob432Esc(sel.bid1C != null && sel.ask1C != null
          ? '买一 ' + _ob432PriceC(sel.bid1C) + '、卖一 ' +
            _ob432PriceC(sel.ask1C) + '，中间差 ' + sel.spreadC +
            ' 分：买方肯出的最高价还没够着卖方肯卖的最低价，' +
            '剩下的挂单就这么对望着；已经成交的在下面。'
          : '买卖有一边空着，今天还没成价。') + '</div>';
    }
    html += '<div style="' + _ob432HeadStyle() + '">☰ 今日成交记录</div>';
    if (!view.trades.length) {
      html += '<div style="' + _ob432SubStyle() + ';padding:2px 0">' +
        '今日还没有成交，买卖两边都在等价；没有成交就没有价，暂缺不编。' +
        '</div>';
    }
    view.trades.slice(0, 12).forEach(function (t) {
      html += _ob432RowHtml(
        t.buySeatName + ' 从 ' + t.sellSeatName + ' 手里接了 ' +
          t.qty.toLocaleString('zh-CN') + ' 股',
        _ob432PriceC(t.priceC),
        t.dateTxt + ' · 一笔 ' + _ob432Money(t.amountYuan) +
          ' · ' + t.timeTxt);
    });
    if (view.trades.length > 12) {
      html += '<div style="' + _ob432SubStyle() + ';padding:2px 0">' +
        '成交一共 ' + view.trades.length + ' 笔，先摆前 12 笔，还有 ' +
        (view.trades.length - 12) + ' 笔没摆出来。</div>';
    }
    if (view.tradesNote) {
      html += '<div style="' + _ob432SubStyle() + ';padding:2px 0">' +
        _ob432Esc(view.tradesNote) + '</div>';
    }
    html += '<div style="' + _ob432HeadStyle() + '">☰ 今日这根K线怎么来的</div>';
    if (view.kline) {
      var k = view.kline;
      html += _ob432RowHtml('开 / 高 / 低 / 收',
        _ob432PriceC(k.openC) + ' / ' + _ob432PriceC(k.highC) + ' / ' +
          _ob432PriceC(k.lowC) + ' / ' + _ob432PriceC(k.closeC),
        '成交 ' + k.tradeCount + ' 笔、' +
          k.volumeQty.toLocaleString('zh-CN') + ' 股、成交额 ' +
          _ob432Money(k.amountYuan) + '、均价 ' + _ob432PriceC(k.vwapC));
      html += '<div style="' + _ob432SubStyle() + ';padding:2px 0">' +
        _ob432Esc(k.basis) + '</div>';
    } else {
      html += '<div style="' + _ob432SubStyle() + ';padding:2px 0">' +
        '今日还没有成交，这根还没成形；有成交了，开高低收照每一笔摆出来。' +
        '</div>';
    }
    var activeSeats = view.seats.filter(function (s) { return s.active; });
    if (activeSeats.length) {
      html += '<div style="' + _ob432HeadStyle() + '">☰ 今天谁在盘口上出手</div>';
      activeSeats.forEach(function (s) {
        html += _ob432RowHtml(s.seatName,
          s.netYuan > 0 ? '净买入 ' + _ob432Money(s.netYuan)
            : s.netYuan < 0 ? '净卖出 ' + _ob432Money(-s.netYuan)
            : '买卖相抵', s.stance);
      });
    }
  }
  view.missing.forEach(function (m) {
    html += '<div style="' + _ob432SubStyle() + ';padding:2px 0">' +
      _ob432Esc(m) + '</div>';
  });
  if (view.sel && view.steps) {
    var sel2 = view.sel;
    html += '<div style="' + _ob432HeadStyle() + '">¥ 亲手干预 · ' +
      _ob432Esc(sel2.name) + '</div>';
    html += '<div style="margin:4px 0;overflow-wrap:anywhere">' +
      '钱从公司现金出、记在这家公司名下；这一笔只记干预本身与当时盘口的样子，' +
      '不进证券账户、不算买股成交、不冻挂单钱，一个月后回看当时与眼下对照。' +
      '</div>';
    _ob432Kinds.forEach(function (kind) {
      var step = view.steps[kind];
      var confirming = _ob432Confirm.indexOf(kind + ':' + sel2.sym + ':') === 0;
      html += '<div style="display:flex;flex-wrap:wrap;min-width:0">';
      if (confirming) {
        html += '<span style="flex:1 1 220px;min-width:0;margin:4px 0;' +
          'overflow-wrap:anywhere">真要给' + _ob432Esc(sel2.name) +
          '办' + step.kindName + '吗？一共 ' + _ob432Money(step.totalYuan) +
          '，钱从公司现金出。</span>';
        html += '<button type="button" data-ob432-act="yes|' + kind + '|' +
          _ob432Esc(encodeURIComponent(sel2.sym)) + '" style="' +
          _ob432BtnStyle(false, true) + '">¥ 就这样办</button>';
        html += '<button type="button" data-ob432-act="no" style="' +
          _ob432BtnStyle(false, false) + '">✦ 再想想</button>';
      } else {
        html += '<button type="button" data-ob432-act="ask|' + kind + '|' +
          _ob432Esc(encodeURIComponent(sel2.sym)) + '"' +
          (step.can ? '' : ' disabled') + ' style="' +
          _ob432BtnStyle(!step.can, false) + '">¥ ' + step.kindName +
          ' · ' + _ob432Money(step.totalYuan) + '</button>';
      }
      html += '</div>';
      html += '<div style="' + _ob432SubStyle() + ';padding:2px 0">' +
        step.kindName + '，底钱 ' +
        _ob432Money(step.baseYuan) + '、跑动花费 ' +
        _ob432Money(step.subYuan) + '；' +
        _ob432Esc(step.why) + '。</div>';
    });
  }
  html += '<div style="' + _ob432HeadStyle() + '">☰ 一个月回看</div>';
  html += '<div style="margin:4px 0;overflow-wrap:anywhere">' +
    _ob432Esc(view.review.text) + '</div>';
  if (view.history.length > 6) {
    html += '<div style="' + _ob432SubStyle() + ';padding:2px 0">' +
      '流水一共 ' + view.history.length + ' 笔，先摆最近 6 笔，还有 ' +
      (view.history.length - 6) + ' 笔更早的没摆出来。</div>';
  }
  view.history.slice(0, 6).forEach(function (e) {
    html += '<div style="' + _ob432SubStyle() + ';padding:2px 0">' +
      _ob432Esc(e.text) + '</div>';
  });
  html += '</div>';
  return html;
}
function orderbook432Bind(root, rerender) {
  if (!root || !root.querySelectorAll) return;
  var done = function (m) {
    _ob432Msg = m || '';
    if (typeof rerender === 'function') rerender();
    else if (root) { root.innerHTML = orderbook432CardHTML(); orderbook432Bind(root); }
  };
  root.querySelectorAll('[data-ob432-act]').forEach(function (b) {
    if (b._ob432Bound) return; /* 同一按钮绑两次会点一次办两遍 */
    b._ob432Bound = true;
    b.addEventListener('click', function () {
      var act = String(b.getAttribute('data-ob432-act') || '');
      var parts = act.split('|');
      var r = null;
      var decode = function (v) {
        try { return decodeURIComponent(v || ''); } catch (e) { return v || ''; }
      };
      if (act === 'more') {
        _ob432ShowAll = !_ob432ShowAll;
        done('');
        return;
      } else if (parts[0] === 'sel') {
        _ob432SelSym = decode(parts[1]);
        _ob432Confirm = '';
        done('');
        return;
      } else if (parts[0] === 'ask') {
        r = orderbook432Help(decode(parts[2]), parts[1]);
        if (!r || !r.needConfirm) _ob432Confirm = '';
      } else if (parts[0] === 'yes') {
        r = orderbook432Help(decode(parts[2]), parts[1], _ob432Confirm,
          { founderConfirmed: true });
        if (!r || !r.needConfirm) _ob432Confirm = '';
      } else if (act === 'no') {
        _ob432Confirm = '';
        done('先不办，钱还留在公司现金里，这家公司盘口照原样挂着。');
        return;
      }
      done(r && r.msg);
    });
  });
}
/* 总部总览挂载：整张卡摆到眼前，办完事重画。 */
function orderbook432Mount(el, rerender) {
  if (!el || typeof document === 'undefined' || !document.createElement) return false;
  var card = document.createElement('div');
  card.className = 'miniCard glass';
  card.style.marginBottom = '12px';
  card.innerHTML = '<h4>盘口撮合怎么成价</h4><div id="orderbook432CardBox"></div>';
  el.appendChild(card);
  var box = card.querySelector ? card.querySelector('#orderbook432CardBox') : null;
  if (!box) return false;
  var draw = function () {
    box.innerHTML = orderbook432CardHTML();
    orderbook432Bind(box, typeof rerender === 'function' ? rerender : draw);
  };
  draw();
  return true;
}
/* ================= 盘口撮合怎么成价结束 v4.32 ================= */
