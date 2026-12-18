/* ================= 租金传导（sandbox/rent444.js）v4.44 =================
 * 阶段三租金传导一步：每家店月租多少、占一个月营收
 * 几成（租售比）、租约哪天到期摆在一张卡上，房东已
 * 经开价要涨的，每月多交多少、传到毛利与菜单价上怎
 * 么摆，只对照不编因果数；老板亲手选一件办——逐店核
 * 对租约账或复核菜单定价，钱真从公司现金出、留单号
 * 凭证；一个月后回看当时与眼下对照。开局零变化：只
 * 看不落键、不改既有数值口径。
 *   ① 只读现账，暂缺明说：逐店认租约台账（守卫读、
 *      只读不落键）记的铺面样子/现月租/到期日/押金/
 *      欠租，台账不在场只认门店对象上记着的租约字
 *      段，认不到明说暂缺，不按面积现算冒充。续租报
 *      价只认房东已经开口的那一份（街铺进了到期前半
 *      年窗口、综合体招商部已经开口），没开口明说报
 *      价暂缺。租售比照眼下日营收折算一个月现算，话
 *      说在明处；到一成五往上算租售比偏高。毛利守卫
 *      读成本那张卡（营收减变动成本），客单照日营收
 *      除单量现算，读不到明说暂缺。传导只摆对照：涨
 *      租每月多交多少、其他不变利润每月少这一截是照
 *      报价的一笔算术，菜单价调了客人还来不来现账没
 *      记，不编调价能补回多少、不把营收变化都算到租
 *      金头上。本月交租流水认租金科目写租金/房租的
 *      （本卡与提前续约那张卡办事费不算交租），堂食
 *      营收认门店营收科目，两头都有才摆占比。房东姓
 *      名与联系方式现账没记，明说暂缺不编人名。
 *   ② 亲手干预两件选一件：逐店核对租约账或复核菜
 *      单定价，先问一句确认了才真办，钱只从公司现金
 *      一处出（misc 科目、挂本卡编号）留单号，只记干
 *      预与办时租金的样子，不改租约、不改菜单价；真
 *      续签仍走租约签约那条路、真调价仍走菜单那条
 *      路，同一笔钱不算两遍。干预可办只认真实账：真
 *      有店租售比到一成五往上才逐店核对租约账，真有
 *      店房东开价要涨才复核菜单定价，租约账暂缺或没
 *      这回事就不花这笔钱。单号前缀 QU/QV（2026-12-19
 *      grep 核过 sandbox 内无占用）。
 *   ③ 两件合算隔三十天再办下一回；账暂缺、现金不
 *      够整笔不动明说为什么；大额另过既有重大事项
 *      核对，没确认一分不动。两步确认记金额、日子
 *      与当时租金的样子，变价、隔日或样子变了拒绝
 *      重确认不扣款；重复点击被冷却挡下，不双扣。
 *   ④ 一个月回看只读现账对照，只看变化不归因。
 * 状态挂 GAME.state.cross.rent444（格式仍为 1），懒
 * 建只看不落键，旧档照常打开。读档清洗白名单验真：
 * 记录须与公司流水凭证对得上才留（流水已滚动淘汰的
 * 除外），假记录抢不走凭证；entries 丢失但凭证还在
 * 时照凭证重建，冷却与单号不失效重扣；已退回的不复
 * 活。
 * 文案只写游戏世界里的事，日期年月日，按钮不小于
 * 44px。
 * 集成（集成组）：
 *   - 拼版位置：排在 staff443.js 之后（租约台账与成
 *     本卡都守卫读取，未拼入也不报错：读不到明说暂
 *     缺）；加块同步改前一区块 end，并同步 twin 仓
 *     库 sandbox/ 镜像再拼版；
 *   - 总部 hq.js 加 rent444Box 容器调
 *     rent444Mount(容器)，照 staff443Box 的挂法，卡
 *     上按钮由本文件自己绑定处理；
 *   - save.js 登记豁免一行（豁免表加 rent444: 1）与
 *     恢复一行（rent444Restore(_saveClone(
 *     g.cross.rent444))，旧档传 undefined 清残留）；
 *   - 旧 chain 文件排除表回补新词「逐店核对租约账|
 *     复核菜单定价」，本卡干预流水不进旧链花费重复
 *     算（防双计词表）；chain444 排除表已带这两词。
 * 函数名查重：rent444 / _r444 前缀在 sandbox 内无
 * 重名（2026-12-19 grep 核过）。 */
var _r444Params = {
  coolDays: 30,           /* 两件合算隔这么久再办下一回 */
  windowDays: 30,         /* 回看对照：近一个月对再往前一个月 */
  entryCap: 60,           /* 干预记录留最近这么多笔 */
  topRows: 8,             /* 卡上先摆最要紧的这么多家店 */
  highRatioPct: 15,       /* 租售比到此算偏高 */
  expiringDays: 180,      /* 半年内到期 */
  audit: { baseYuan: 900, perYuan: 120, capYuan: 3000 },
  price: { baseYuan: 1200, perYuan: 180, capYuan: 3600 },
};
var _r444Kinds = ['audit', 'price'];
var _r444KindNames = { audit: '逐店核对租约账', price: '复核菜单定价' };
var _r444DocPrefix = { audit: 'QU', price: 'QV' };
var _r444SelId = '';     /* 卡上点选的店，只存页面变量 */
var _r444Msg = '';
var _r444Confirm = '';   /* 先问一句时记下种类、金额、日子与当时样子，只记在眼前 */
var _r444ShowAll = false; /* 展开全部店，只存页面变量 */

/* ---------- 小工具 ---------- */
function _r444Esc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
  });
}
function _r444Num(v, lo, hi, dft) {
  var n = +v;
  if (!isFinite(n)) return dft;
  return Math.max(lo, Math.min(hi, n));
}
function _r444Round1(n) { return Math.round((+n || 0) * 10) / 10; }
function _r444Day() {
  try {
    var d = +GAME.state.time.day;
    if (isFinite(d) && d >= 1 && d <= 100000) return Math.floor(d);
  } catch (e) {}
  try { return (typeof gDay !== 'undefined' && isFinite(+gDay)) ? Math.floor(+gDay) : 214; }
  catch (e) { return 214; }
}
/* 日历锚点：第 1 天 = 2026年5月4日（store.js 唯一来源） */
function _r444Date(day) {
  try { if (typeof fmtDate === 'function') return fmtDate(day); } catch (e) {}
  var dt = new Date(2026, 4, 4 + (Math.floor(day) - 1));
  return dt.getFullYear() + '年' + (dt.getMonth() + 1) + '月' + dt.getDate() + '日';
}
function _r444Ymd(day) {
  var dt = new Date(2026, 4, 4 + (Math.floor(day) - 1));
  try { if (typeof gameDate === 'function') dt = gameDate(day); } catch (e) {}
  return dt.getFullYear() + String(dt.getMonth() + 1).padStart(2, '0') +
    String(dt.getDate()).padStart(2, '0');
}
function _r444Ym(day) {
  var dt = new Date(2026, 4, 4 + (Math.floor(day) - 1));
  try { if (typeof gameDate === 'function') dt = gameDate(day); } catch (e) {}
  return dt.getFullYear() + '-' + String(dt.getMonth() + 1).padStart(2, '0');
}
function _r444Money(yuan) {
  var n = Math.round(+yuan || 0);
  return (n < 0 ? '-¥' : '¥') + Math.abs(n).toLocaleString('zh-CN');
}
function _r444State() {
  try {
    return (typeof GAME !== 'undefined' && GAME && GAME.state &&
      typeof GAME.state === 'object') ? GAME.state : null;
  } catch (e) { return null; }
}
function _r444IsObj(v) { return !!v && typeof v === 'object' && !Array.isArray(v); }
function _r444ReadNum(v, lo, hi) {
  if (typeof v !== 'number' || !isFinite(v)) return null;
  if (v < lo || v > hi) return null;
  return v;
}
function _r444Cash() {
  var st = _r444State();
  var c = st && st.money ? st.money.cash : null;
  return (typeof c === 'number' && isFinite(c)) ? c : null;
}
function _r444Reject(reason, msg, extra) {
  var r = { ok: false, reason: reason, msg: msg };
  if (extra) Object.keys(extra).forEach(function (k) { r[k] = extra[k]; });
  _r444Msg = msg;
  return r;
}
function _r444KindId(v) {
  if (_r444Kinds.indexOf(v) >= 0) return v;
  var hit = null;
  _r444Kinds.forEach(function (k) {
    if (_r444KindNames[k] === v) hit = k;
  });
  return hit;
}
/* 办事花费：逐店核对租约账照租售比偏高的家数算、复
 * 核菜单定价照房东开价要涨的家数算，都有封顶；清洗
 * 时照同一规矩重算对平。 */
function _r444Cost(kind, snap) {
  var kp = _r444Params[kind];
  var n = kind === 'audit' ? snap.high : snap.quote;
  var sub = kp.perYuan * Math.min(40, Math.max(0, Math.round(+n || 0)));
  var total = Math.min(kp.capYuan, kp.baseYuan + sub);
  return { baseYuan: kp.baseYuan, subYuan: total - kp.baseYuan,
    totalYuan: total };
}
function _r444HasState() {
  try {
    return !!(typeof GAME !== 'undefined' && GAME.state && GAME.state.cross &&
      GAME.state.cross.rent444 &&
      typeof GAME.state.cross.rent444 === 'object' &&
      !Array.isArray(GAME.state.cross.rent444));
  } catch (e) { return false; }
}
function _r444Blank(today) {
  return { v: 1, seq: 0, engagedDay: today, entries: [] };
}
function _r444NextSeq(st0) {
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
 * 上，摘要是干预那一处写下的那句，还认得出当时几家
 * 租售比偏高、几家房东开价要涨、几家读得到月租；清
 * 洗留记录时这类先留。已退回的同单号抵消，不复活。 */
function _r444JournalVerified() {
  var hits = [];
  var st = _r444State();
  var journal = st && st.money ? st.money.journal : null;
  if (!Array.isArray(journal)) return hits;
  journal.forEach(function (e) {
    if (!_r444IsObj(e)) return;
    var memo = String(e.memo || '');
    var kind = memo.indexOf('逐店核对租约账 ') === 0 ? 'audit'
      : memo.indexOf('复核菜单定价 ') === 0 ? 'price' : '';
    if (!kind) return;
    var m = /(?:QU|QV)-(\d{8})-(\d{3,9})(?!\d)/.exec(memo);
    if (!m) return;
    var hM = new RegExp('^' + _r444KindNames[kind] +
      ' 高租(\\d+)家 涨租(\\d+)家 有租(\\d+)家（单号 ' +
      m[0] + '）$').exec(memo);
    if (!hM) return;
    var biz = _r444IsObj(e.bizRef) ? e.bizRef : null;
    if (!biz || biz.type !== 'rent444' || String(biz.id) !== 'hq') return;
    hits.push({
      docNo: m[0], kind: kind,
      day: Math.floor(_r444Num(e.day, 0, 100000, 0)),
      amountYuan: Math.round(-_r444Num(e.amountC, -10000000000000, 0, 0) / 100),
      high: +hM[1], quote: +hM[2], rentStores: +hM[3],
    });
  });
  journal.forEach(function (e) {
    if (!_r444IsObj(e)) return;
    var rm = /^办事费退回（单号 ([A-Z]{2}-\d{8}-\d{3,9})）$/
      .exec(String(e.memo || ''));
    if (!rm) return;
    var biz = _r444IsObj(e.bizRef) ? e.bizRef : null;
    if (!biz || biz.type !== 'rent444' || String(biz.id) !== 'hq') return;
    var amt = _r444Num(e.amountC, 0, 10000000000000, 0);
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
/* 坏档清洗：只认白名单格子。记录须种类对、办事花费照
 * 当时人数重算对平、单号样子对且单号里的日子与记录
 * 日子对得上、日子不在往后。合格记录先全筛出来再排
 * 新旧截断，垃圾挤不掉真记录；重复单号优先留流水对
 * 得上的那笔。挨得比三十天还近的后到记录不留；单独
 * 塞的假日子不算数。只清洗已有状态，不给旧档添格。 */
function _r444Clean(st) {
  if (!st || typeof st !== 'object' || Array.isArray(st)) return null;
  var today = _r444Day();
  var P = _r444Params;
  var hits = _r444JournalVerified();
  var entries = [];
  var intOf = function (v, hi) {
    var n = _r444ReadNum(v, 0, hi);
    return n == null ? null : Math.round(n);
  };
  var snapOk = function (kind, high, quote, rentStores) {
    if (high == null || quote == null || rentStores == null) return false;
    if (rentStores < 1 || high > rentStores || quote > rentStores) return false;
    return kind === 'audit' ? high >= 1 : quote >= 1;
  };
  var pushEntry = function (o) {
    var cost = _r444Cost(o.kind, o);
    entries.push({
      id: 'rent444-' + o.seqNo, docNo: o.docNo, kind: o.kind,
      kindName: _r444KindNames[o.kind],
      highBefore: o.high, quoteBefore: o.quote,
      rentBefore: o.rentStores,
      baseYuan: cost.baseYuan, subYuan: cost.subYuan,
      totalYuan: cost.totalYuan,
      day: o.day, basis: String(o.basis || '').slice(0, 240),
      seqNo: o.seqNo, verified: false,
    });
  };
  (Array.isArray(st.entries) ? st.entries : []).forEach(function (o) {
    if (!_r444IsObj(o)) return;
    var kind = _r444KindId(o.kind);
    if (!kind) return;
    var high = intOf(o.highBefore, 100000);
    var quote = intOf(o.quoteBefore, 100000);
    var rentStores = intOf(o.rentBefore, 100000);
    if (!snapOk(kind, high, quote, rentStores)) return;
    var day = Math.round(_r444Num(o.day, 0, 100000, 0));
    if (!(day >= 1) || day > today) return;
    var cost = _r444Cost(kind, { high: high, quote: quote });
    if (Math.round(_r444Num(o.baseYuan, 0, 1e12, 0)) !== cost.baseYuan ||
        Math.round(_r444Num(o.subYuan, 0, 1e12, 0)) !== cost.subYuan ||
        Math.round(_r444Num(o.totalYuan, 0, 1e12, 0)) !== cost.totalYuan) return;
    var docNo = String(o.docNo || '');
    var m = new RegExp('^' + _r444DocPrefix[kind] + '-(\\d{8})-(\\d{3,9})$')
      .exec(docNo);
    if (!m || m[1] !== _r444Ymd(day) || !(+m[2] >= 1)) return;
    pushEntry({ kind: kind, docNo: docNo, day: day, seqNo: +m[2],
      high: high, quote: quote, rentStores: rentStores, basis: o.basis });
  });
  /* entries 丢失但流水凭证还在时，照凭证重建记录，冷
   * 却与单号不因存档丢格失效重扣。 */
  hits.forEach(function (h) {
    if (entries.some(function (e) { return e.docNo === h.docNo; })) return;
    if (h.refunded) return;
    if (!snapOk(h.kind, h.high, h.quote, h.rentStores)) return;
    if (!(h.day >= 1) || h.day > today) return;
    var docM = new RegExp('^' + _r444DocPrefix[h.kind] +
      '-(\\d{8})-(\\d{3,9})$').exec(h.docNo);
    if (!docM || docM[1] !== _r444Ymd(h.day) || !(+docM[2] >= 1)) return;
    if (_r444Cost(h.kind, h).totalYuan !== h.amountYuan) return;
    pushEntry({ kind: h.kind, docNo: h.docNo, day: h.day, seqNo: +docM[2],
      high: h.high, quote: h.quote, rentStores: h.rentStores, basis: '' });
  });
  var hitsByDoc = Object.create(null);
  hits.forEach(function (h) {
    if (!h.refunded) (hitsByDoc[h.docNo] || (hitsByDoc[h.docNo] = [])).push(h);
  });
  var claimOk = function (h, e) {
    return h.docNo === e.docNo && h.day === e.day &&
      h.amountYuan === e.totalYuan && h.kind === e.kind &&
      h.high === e.highBefore && h.quote === e.quoteBefore &&
      h.rentStores === e.rentBefore;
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
    var st0 = _r444State();
    var mo = st0 && _r444IsObj(st0.money) ? st0.money : null;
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
  var seq = Math.round(_r444Num(st.seq, 0, 999999999, 0));
  hits.forEach(function (h) {
    var hs = +(String(h.docNo).match(/-(\d{3,9})$/) || [])[1];
    if (hs >= 1) seq = Math.max(seq, hs);
  });
  entries.forEach(function (e) { seq = Math.max(seq, e.seqNo); });
  return {
    v: 1, seq: seq,
    engagedDay: Math.min(today,
      Math.round(_r444Num(st.engagedDay, 0, 100000, 0))),
    entries: entries,
  };
}
function _r444Peek() {
  if (!_r444HasState()) return null;
  try { return _r444Clean(GAME.state.cross.rent444); }
  catch (e) { return null; }
}
function _r444Ensure() {
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return null;
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object' ||
      Array.isArray(GAME.state.cross)) {
    GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  if (!_r444HasState()) GAME.state.cross.rent444 = _r444Blank(_r444Day());
  var clean = _r444Peek();
  if (clean) GAME.state.cross.rent444 = clean;
  return clean;
}
function rent444Restore(saved) {
  if (arguments.length === 0) return _r444Peek();
  _r444Msg = ''; _r444Confirm = ''; _r444SelId = '';
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return null;
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object' ||
      Array.isArray(GAME.state.cross)) {
    GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  if (saved && typeof saved === 'object' && !Array.isArray(saved)) {
    GAME.state.cross.rent444 =
      _r444Clean(JSON.parse(JSON.stringify(saved)));
  } else {
    delete GAME.state.cross.rent444;
  }
  return _r444Peek();
}

/* ---------- 读现账（只读，不落键、不替别家的账落键） ---------- */
var _r444ModeNames = { lease: '租来的铺面', mall: '综合体里的铺面',
  owned: '自家铺面', selfDev: '住在自家楼里免租金', closed: '已经撤了' };
function _r444Pressure(daysLeft) {
  if (daysLeft == null) return '到期日子暂缺';
  if (daysLeft < 0) return '已经到期';
  if (daysLeft <= 30) return '一个月内到期';
  if (daysLeft <= 90) return '三个月内到期';
  if (daysLeft <= _r444Params.expiringDays) return '半年内到期';
  return '离到期还早';
}
/* 本月租金与堂食营收流水：租金认租金科目里写租金/房租
 * 的（本卡与提前续约那张卡的办事费不算交租），营收认
 * 门店营收科目；退款冲减照净额。流水不在场返回 null。 */
function _r444JournalBook(today) {
  var st = _r444State();
  var journal = st && _r444IsObj(st.money) ? st.money.journal : null;
  if (!Array.isArray(journal)) return null;
  var ym = _r444Ym(today);
  var book = { rentPaidYuan: 0, rentPaidCount: 0, revYuan: 0,
    revCount: 0, incomplete: false };
  var truncated = journal.length > 20000;
  journal.slice(0, 20000).forEach(function (e) {
    if (!_r444IsObj(e)) return;
    if (typeof e.day !== 'number' || !isFinite(e.day) || e.day < 1 ||
        e.day > today || _r444Ym(Math.floor(e.day)) !== ym) return;
    var amtC = _r444ReadNum(e.amountC, -20000000000, 20000000000);
    if (amtC == null || amtC === 0) return;
    var memo = String(e.memo || '');
    var refundWord = /(退款|退回|退货|赔付|退费|冲回|冲销|冲减|红冲)/
      .test(memo);
    var amt = Math.max(1, Math.round(Math.abs(amtC) / 100));
    var isRent = e.acct === 'rent' && /(租金|房租)/.test(memo) &&
      memo.indexOf('逐店核对租约账') < 0 &&
      memo.indexOf('复核菜单定价') < 0 &&
      memo.indexOf('提前续约锁价') < 0 &&
      memo.indexOf('请人谈判压价') < 0;
    if (isRent) {
      if (amtC < 0 && !refundWord) {
        book.rentPaidYuan += amt; book.rentPaidCount++;
      } else if (amtC > 0 && refundWord) book.rentPaidYuan -= amt;
      return;
    }
    if (e.acct === 'rev_store') {
      if (amtC > 0 && !refundWord) { book.revYuan += amt; book.revCount++; }
      else if (amtC < 0 && refundWord) book.revYuan -= amt;
    }
  });
  var droppedDay = st && _r444IsObj(st.money)
    ? +st.money.journalDroppedDay : NaN;
  var dt = new Date(2026, 4, 4 + (Math.floor(today) - 1));
  try { if (typeof gameDate === 'function') dt = gameDate(today); } catch (e) {}
  var monthStartDay = Math.round(
    (new Date(dt.getFullYear(), dt.getMonth(), 1) -
     new Date(2026, 4, 4)) / 86400000) + 1;
  book.incomplete = truncated ||
    (isFinite(droppedDay) && droppedDay >= monthStartDay);
  return book;
}
/* 一家店的租约样子：先认租约台账（守卫读、只读不落
 * 键），台账不在场只认门店对象上记着的租约字段，认不
 * 到明说暂缺，不按面积现算一份冒充现账。续租报价只认
 * 房东已经开口的那一份：街铺进了到期前半年窗口、或综
 * 合体招商部已经开口，才摆报价；没开口明说暂缺。 */
function _r444Row(s, today) {
  var P = _r444Params;
  var open = !s.status || s.status === '营业中';
  var ld = _r444IsObj(s.lastDay) ? s.lastDay : {};
  var revRaw = _r444ReadNum(s.revenue, 0, 100000000);
  if (!(revRaw > 0)) revRaw = _r444ReadNum(ld.revenue, 0, 100000000);
  var dailyRevYuan = revRaw > 0 ? Math.round(revRaw) : null;
  var ordersRaw = _r444ReadNum(ld.orders, 0, 1000000);
  var orders = ordersRaw > 0 ? Math.round(ordersRaw) : null;
  var areaRaw = _r444ReadNum(s.area, 0, 100000);
  var row = {
    id: String(s.id), rawId: s.id,
    name: String(s.name || '').trim().slice(0, 60) || '没名字的店',
    city: String(s.city || '').trim().slice(0, 20),
    zone: String(s.zone || '').trim().slice(0, 30),
    status: String(s.status || '营业中').slice(0, 20),
    open: open, area: areaRaw > 0 ? Math.round(areaRaw) : null,
    mode: '', modeName: '', leaseKnown: false,
    monthlyRent: null, endDay: null, endTxt: '', daysLeft: null,
    pressureName: '到期日子暂缺', depositHeld: null, arrears: null,
    quoteKnown: false, quotePct: null, quoteRent: null, deltaYuan: null,
    dailyRevYuan: dailyRevYuan, orders: orders,
    ticketYuan: dailyRevYuan != null && orders
      ? Math.round(dailyRevYuan / orders) : null,
    ratioPct: null, quoteRatioPct: null,
    highRatio: false, expiring: false, quoteUp: false,
    grossYuan: null, grossPct: null, grossRevYuan: null,
    profitYuan: null, missing: [], detailLines: [],
  };
  var ledger = null, lease = null;
  try {
    if (typeof propLeaseLedger === 'function') ledger = propLeaseLedger(s);
  } catch (e) {}
  try {
    if (typeof propLeaseOf === 'function') lease = propLeaseOf(s);
  } catch (e) {}
  if (ledger && _r444IsObj(ledger)) {
    row.leaseKnown = true;
    row.mode = String(ledger.mode || '');
    if (typeof ledger.endDay === 'number' && isFinite(ledger.endDay)) {
      row.endDay = Math.floor(ledger.endDay);
    }
    var rent = _r444ReadNum(ledger.monthlyRent, 0, 5000000);
    row.monthlyRent = rent > 0 ? Math.round(rent) : null;
    var dep = _r444ReadNum(ledger.depositHeld, 0, 100000000);
    row.depositHeld = dep == null ? null : Math.round(dep);
    var arr = +ledger.arrears;
    row.arrears = isFinite(arr) ? Math.round(arr) : null;
    var quotePct = null;
    if (row.mode === 'lease' && ledger.window && ledger.window.open &&
        ledger.ask && isFinite(+ledger.ask.pct)) {
      quotePct = +ledger.ask.pct;
    } else if (row.mode === 'mall' && lease && _r444IsObj(lease.mallTalk)) {
      var mt = lease.mallTalk;
      var terms = mt.status === 'agreed' && _r444IsObj(mt.agreed)
        ? mt.agreed : _r444IsObj(mt.counter) ? mt.counter : null;
      if (terms && isFinite(+terms.basePct) &&
          (mt.status === 'talking' || mt.status === 'broken' ||
           mt.status === 'agreed')) {
        quotePct = +terms.basePct;
      }
    }
    if (quotePct != null && row.monthlyRent > 0) {
      row.quotePct = Math.round(_r444Num(quotePct, -0.5, 1, 0) * 10000) / 10000;
      row.quoteRent = Math.round(row.monthlyRent * (1 + row.quotePct));
      row.deltaYuan = row.quoteRent - row.monthlyRent;
      row.quoteKnown = true;
    }
  } else {
    var p = _r444IsObj(s.property) ? s.property : null;
    var rentRaw = _r444ReadNum(s.rentMonthly, 0, 5000000);
    if (!(rentRaw > 0)) {
      var daily = _r444ReadNum(s.dailyRent, 0, 1000000);
      if (daily > 0) rentRaw = daily * 30;
    }
    if (p || rentRaw > 0) {
      row.leaseKnown = true;
      row.mode = p ? String(p.mode || 'lease') : 'lease';
      row.monthlyRent = rentRaw > 0 ? Math.round(rentRaw) : null;
      if (p && typeof p.endDay === 'number' && isFinite(p.endDay)) {
        row.endDay = Math.floor(p.endDay);
      } else if (typeof s.leaseEndDay === 'number' &&
          isFinite(s.leaseEndDay)) {
        row.endDay = Math.floor(s.leaseEndDay);
      } else if (typeof s.leaseDaysLeft === 'number' &&
          isFinite(s.leaseDaysLeft)) {
        row.endDay = today + Math.round(s.leaseDaysLeft);
      }
      if (p) {
        var dep2 = _r444ReadNum(p.depositHeld, 0, 100000000);
        row.depositHeld = dep2 == null ? null : Math.round(dep2);
        var arr2 = +p.arrears;
        row.arrears = isFinite(arr2) ? Math.round(arr2) : null;
      }
    }
  }
  row.modeName = _r444ModeNames[row.mode] || '';
  if (row.endDay != null) {
    row.daysLeft = row.endDay - today;
    row.endTxt = _r444Date(row.endDay);
  }
  row.pressureName = _r444Pressure(row.daysLeft);
  row.expiring = row.daysLeft != null &&
    row.daysLeft <= P.expiringDays && row.daysLeft >= -720;
  if (row.monthlyRent != null && dailyRevYuan > 0) {
    row.ratioPct = _r444Round1(
      row.monthlyRent / (dailyRevYuan * 30) * 100);
    if (row.quoteRent != null) {
      row.quoteRatioPct = _r444Round1(
        row.quoteRent / (dailyRevYuan * 30) * 100);
    }
  }
  row.highRatio = row.ratioPct != null && row.ratioPct >= P.highRatioPct;
  row.quoteUp = row.quoteKnown && row.deltaYuan > 0;
  /* 本月毛利：守卫读成本那张卡，营收减变动成本那截；
   * 读不到明说暂缺，不拿寻常毛利率冒充。 */
  if (open) {
    try {
      if (typeof cost354StoreView === 'function') {
        var pv = cost354StoreView(s.id);
        if (pv && pv.known && pv.revC > 0 && pv.variable &&
            pv.variable.totalC != null) {
          row.grossRevYuan = Math.round(pv.revC / 100);
          row.grossYuan = Math.round((pv.revC - pv.variable.totalC) / 100);
          row.grossPct = _r444Round1(
            (pv.revC - pv.variable.totalC) / pv.revC * 100);
          row.profitYuan = pv.profitC == null
            ? null : Math.round(pv.profitC / 100);
        }
      }
    } catch (e) {}
  }
  if (open && !row.leaseKnown) {
    row.missing.push(row.name + '租约账暂缺，月租与到期先看不了，不编租金。');
  } else if (open) {
    if (row.monthlyRent == null && row.mode !== 'owned' &&
        row.mode !== 'selfDev') {
      row.missing.push(row.name + '现月租暂缺，租售比先算不了。');
    }
    if (row.endDay == null && row.mode !== 'owned' &&
        row.mode !== 'selfDev') {
      row.missing.push(row.name + '租约到期日暂缺。');
    }
    if (!row.quoteKnown && (row.mode === 'lease' || row.mode === 'mall')) {
      row.missing.push(row.name + '房东还没正式开价，续租报价暂缺。');
    }
  }
  if (open && dailyRevYuan == null) {
    row.missing.push(row.name + '日营收暂缺，租售比先算不了。');
  }
  if (open && row.grossPct == null) {
    row.missing.push(row.name + '本月毛利暂缺，涨租压不压得住先看不了。');
  }
  row.detailLines = [
    '铺面样子：' + (row.modeName || '暂缺') +
      (row.area ? '，' + row.area + ' 平方米' : '，面积暂缺') + '。',
    '现月租：' + (row.monthlyRent != null
      ? _r444Money(row.monthlyRent) : '暂缺') +
      (row.depositHeld != null
        ? '，押金压在房东那儿 ' + _r444Money(row.depositHeld) : '') +
      (row.arrears > 0 ? '，还欠着租 ' + _r444Money(row.arrears) : '') + '。',
    '租约到期：' + (row.endTxt
      ? row.endTxt + '（' + row.pressureName +
        (row.daysLeft >= 0 ? '，还剩 ' + row.daysLeft + ' 天' : '') + '）'
      : '暂缺') + '。',
    '续租报价：' + (row.quoteKnown
      ? '房东开到每月 ' + _r444Money(row.quoteRent) + '，比现月租' +
        (row.deltaYuan > 0
          ? '每月多交 ' + _r444Money(row.deltaYuan)
          : row.deltaYuan < 0
            ? '每月少交 ' + _r444Money(-row.deltaYuan) : '一样多')
      : '房东还没正式开价，暂缺') + '。',
    '租售比：' + (row.ratioPct != null
      ? '月租约占一个月营收的 ' + row.ratioPct + '%' +
        (row.quoteRatioPct != null
          ? '，照报价续租约占 ' + row.quoteRatioPct + '%' : '') +
        '（照眼下日营收折算一个月摆）'
      : '暂缺，月租或日营收有一头没记') + '。',
    '毛利与客单：' + (row.grossPct != null
      ? '本月毛利约 ' + _r444Money(row.grossYuan) + '、毛利率约 ' +
        row.grossPct + '%'
      : '本月毛利暂缺') +
      (row.ticketYuan != null
        ? '，眼下客单约 ' + _r444Money(row.ticketYuan) : '，客单暂缺') +
      '。涨租多交的钱先从门店利润里出，这里只摆对照，不编调价能补回多少。',
  ];
  return row;
}
function _r444Book(today) {
  var st = _r444State();
  var list = st && _r444IsObj(st.stores) &&
    Array.isArray(st.stores.list) ? st.stores.list : null;
  var book = { known: !!list, rows: [], group: null };
  if (!list) return book;
  var jb = _r444JournalBook(today);
  var seen = Object.create(null);
  book.rows = list.slice(0, 2000).filter(function (s) {
    if (!_r444IsObj(s) || s.id == null || seen[String(s.id)]) return false;
    seen[String(s.id)] = true;
    return true;
  }).map(function (s) { return _r444Row(s, today); });
  book.rows.sort(function (a, b) {
    if (a.open !== b.open) return a.open ? -1 : 1;
    if (a.highRatio !== b.highRatio) return a.highRatio ? -1 : 1;
    if ((b.ratioPct || 0) !== (a.ratioPct || 0)) {
      return (b.ratioPct || 0) - (a.ratioPct || 0);
    }
    var ad = a.daysLeft == null ? 1e9 : a.daysLeft;
    var bd = b.daysLeft == null ? 1e9 : b.daysLeft;
    return ad - bd;
  });
  var openRows = book.rows.filter(function (r) { return r.open; });
  var rentRows = openRows.filter(function (r) {
    return r.monthlyRent != null;
  });
  var rentTotal = rentRows.reduce(function (n, r) {
    return n + r.monthlyRent;
  }, 0);
  /* v4.45深查：集团租售比分子分母同口径——只算有日营收
   * 的店的月租，没日营收的店月租不进分子免虚高。 */
  var ratioRows = rentRows.filter(function (r) {
    return r.dailyRevYuan > 0;
  });
  var ratioRentTotal = ratioRows.reduce(function (n, r) {
    return n + r.monthlyRent;
  }, 0);
  var monthRevBase = ratioRows.reduce(function (n, r) {
    return n + r.dailyRevYuan * 30;
  }, 0);
  var grossRows = openRows.filter(function (r) {
    return r.grossPct != null && r.grossRevYuan > 0;
  });
  var grossSum = grossRows.reduce(function (n, r) {
    return n + r.grossYuan;
  }, 0);
  var grossRevSum = grossRows.reduce(function (n, r) {
    return n + r.grossRevYuan;
  }, 0);
  var ticketRows = openRows.filter(function (r) {
    return r.ticketYuan != null && r.orders > 0;
  });
  var rentPaidYuan = jb && jb.rentPaidCount > 0 && jb.rentPaidYuan > 0
    ? jb.rentPaidYuan : null;
  var revYuan = jb && jb.revCount > 0 && jb.revYuan > 0
    ? jb.revYuan : null;
  book.group = {
    storeCount: book.rows.length,
    openCount: openRows.length,
    rentStores: rentRows.length,
    unknownRentStores: openRows.length - rentRows.length,
    rentTotalYuan: rentRows.length ? rentTotal : null,
    highTotal: openRows.filter(function (r) { return r.highRatio; }).length,
    quoteTotal: openRows.filter(function (r) { return r.quoteUp; }).length,
    expiringTotal: openRows.filter(function (r) {
      return r.expiring;
    }).length,
    deltaTotalYuan: openRows.reduce(function (n, r) {
      return n + (r.quoteUp ? r.deltaYuan : 0);
    }, 0),
    ratioStores: ratioRows.length,
    ratioRentYuan: ratioRows.length ? ratioRentTotal : null,
    groupRatioPct: ratioRows.length && monthRevBase > 0
      ? _r444Round1(ratioRentTotal / monthRevBase * 100) : null,
    grossStores: grossRows.length,
    grossPct: grossRevSum > 0
      ? _r444Round1(grossSum / grossRevSum * 100) : null,
    ticketYuan: ticketRows.length
      ? Math.round(ticketRows.reduce(function (n, r) {
          return n + r.dailyRevYuan;
        }, 0) / ticketRows.reduce(function (n, r) {
          return n + r.orders;
        }, 0))
      : null,
    rentPaidYuan: rentPaidYuan, revYuan: revYuan,
    rentRatePct: rentPaidYuan != null && revYuan > 0
      ? _r444Round1(rentPaidYuan / revYuan * 100) : null,
    journalKnown: !!jb,
    journalIncomplete: !!(jb && jb.incomplete),
  };
  return book;
}
function _r444Chain(book) {
  var g = book.group;
  var steps = [];
  if (!g) return steps;
  var nearRow = book.rows.filter(function (r) {
    return r.open && r.daysLeft != null;
  }).sort(function (a, b) { return a.daysLeft - b.daysLeft; })[0];
  steps.push({ key: 'rent', label: '一、月租与到期',
    known: g.rentStores > 0,
    value: g.rentStores > 0
      ? '月租一共 ' + _r444Money(g.rentTotalYuan) : '暂缺',
    text: g.rentStores > 0
      ? '在营 ' + g.openCount + ' 家店里读得到月租的 ' + g.rentStores +
        ' 家，月租一共 ' + _r444Money(g.rentTotalYuan) +
        (g.unknownRentStores
          ? '，还有 ' + g.unknownRentStores + ' 家租约账暂缺' : '') +
        '。半年内到期的 ' + g.expiringTotal + ' 家' +
        (nearRow
          ? '，最紧的是' + nearRow.name + '，' + nearRow.endTxt +
            '到期（' + nearRow.pressureName + '）'
          : '') + '。'
      : '各店租约账暂缺，月租与到期先看不了，不编租金。' });
  var highRows = book.rows.filter(function (r) {
    return r.open && r.highRatio;
  });
  steps.push({ key: 'ratio', label: '二、租售比',
    known: g.groupRatioPct != null,
    value: g.groupRatioPct != null
      ? '月租约占营收 ' + g.groupRatioPct + '%' : '暂缺',
    text: g.groupRatioPct != null
      ? '有日营收的 ' + g.ratioStores + ' 家合算（读得到月租的 ' +
        g.rentStores + ' 家里' +
        (g.rentStores > g.ratioStores
          ? '，其余 ' + (g.rentStores - g.ratioStores) +
            ' 家日营收暂缺、不进合算' : '') +
        '），月租约占一个月营收的 ' +
        g.groupRatioPct + '%（照眼下日营收折算一个月摆）。租售比到一成五往上的 ' +
        g.highTotal + ' 家' +
        (highRows.length
          ? '：' + highRows.slice(0, 4).map(function (r) {
              return r.name + '月租 ' + _r444Money(r.monthlyRent) +
                '、约占 ' + r.ratioPct + '%';
            }).join('；')
          : '') +
        '。房东已经开价且要涨的 ' + g.quoteTotal + ' 家，照报价续租每月一共多交 ' +
        _r444Money(g.deltaTotalYuan) +
        '。租售比高有地段贵、也有营收没跟上的缘故，只摆对照，不都算到租金头上。'
      : '月租或日营收有一头暂缺，租售比先算不了，不编占比。' });
  steps.push({ key: 'margin', label: '三、涨租传到毛利与定价',
    known: g.grossPct != null || g.ticketYuan != null,
    value: g.grossPct != null
      ? '毛利率约 ' + g.grossPct + '%' : '暂缺',
    text: (g.grossPct != null
      ? '读得到本月毛利的 ' + g.grossStores + ' 家店合算，毛利率约 ' +
        g.grossPct + '%。'
      : '本月毛利暂缺，涨租压不压得住先看不了。') +
      (g.quoteTotal > 0
        ? '房东报价照单全收的话，每月多交 ' +
          _r444Money(g.deltaTotalYuan) +
          '，其他都不变时门店利润每月就少这一截，这是照报价做的一笔算术，不替往后生意打包票。'
        : '眼下没有房东开价要涨的店，涨租这一截先没有数可摆。') +
      (g.ticketYuan != null
        ? '眼下客单约 ' + _r444Money(g.ticketYuan) +
          '。菜单价调不调、调了客人还来不来，现账没记这条路，只把客单与涨租摆在一起对照，不编调价能补回多少。'
        : '客单暂缺，定价那头先看不了。') +
      (g.rentPaidYuan != null && g.revYuan != null
        ? '本月真记交租流水 ' + _r444Money(g.rentPaidYuan) +
          '，本月堂食营收流水 ' + _r444Money(g.revYuan) +
          '，交租约占堂食营收的 ' + g.rentRatePct + '%，照本月真记流水现算。'
        : '本月交租流水或堂食营收流水有一头暂缺，交租占营收几成先算不了。') });
  return steps;
}
function _r444Step(kind, today, cash, book, st) {
  var g = book.group || { openCount: 0, rentStores: 0,
    highTotal: 0, quoteTotal: 0 };
  var cost = _r444Cost(kind, { high: g.highTotal, quote: g.quoteTotal });
  var last = st && st.entries.length ? st.entries[0] : null;
  var nextDay = last ? last.day + _r444Params.coolDays : 0;
  var why = '';
  if (!book.known || !g.openCount || !g.rentStores) {
    why = '各店租约账暂缺，月租先看不清，不花这笔钱';
  } else if (kind === 'audit' && !g.highTotal) {
    why = '眼下没有租售比到一成五往上的店，先不用逐店核对租约账';
  } else if (kind === 'price' && !g.quoteTotal) {
    why = '眼下没有房东开价要涨的店，先不用复核菜单定价';
  } else if (cash == null) {
    why = '公司现金的账还没对上，够不够付先看不了';
  } else if (cash < cost.totalYuan) {
    why = '公司现金眼下 ' + _r444Money(cash) + '，不够付这一回的 ' +
      _r444Money(cost.totalYuan);
  } else if (today < nextDay) {
    why = '上回' + _r444Date(last.day) + '刚办过' + last.kindName +
      '（单号 ' + last.docNo + '），' + _r444Date(nextDay) +
      '之后再办下一回';
  }
  return { kind: kind, kindName: _r444KindNames[kind],
    can: !why, why: why || (kind === 'audit'
      ? '租售比到一成五往上的 ' + g.highTotal + ' 家，照这个样子逐店核对租约账'
      : '房东开价要涨的 ' + g.quoteTotal + ' 家，照这个样子复核菜单定价'),
    baseYuan: cost.baseYuan, subYuan: cost.subYuan,
    totalYuan: cost.totalYuan, nextDay: nextDay || null,
    nextTxt: nextDay ? _r444Date(nextDay) : '' };
}
function _r444EntryView(e, book, today) {
  var g = book.group || { highTotal: 0, quoteTotal: 0,
    rentStores: 0, groupRatioPct: null };
  var due = today >= e.day + _r444Params.coolDays;
  var text = _r444Date(e.day) + '办了' + e.kindName + '（单号 ' +
    e.docNo + '），花了 ' + _r444Money(e.totalYuan) + '；当时租售比到一成五往上的 ' +
    e.highBefore + ' 家、房东开价要涨的 ' + e.quoteBefore +
    ' 家、读得到月租的 ' + e.rentBefore + ' 家。眼下租售比到一成五往上的 ' +
    g.highTotal + ' 家、房东开价要涨的 ' + g.quoteTotal +
    ' 家、读得到月租的 ' + g.rentStores + ' 家' +
    (g.groupRatioPct != null
      ? '，月租约占一个月营收的 ' + g.groupRatioPct + '%' : '') +
    '。' + (due
      ? '两头只摆对照，租售比变了有营收、续租、关店这些缘故，不都算到这一笔头上。'
      : _r444Date(e.day + _r444Params.coolDays) + '回看当时与眼下对照。');
  return { docNo: e.docNo, kind: e.kind, kindName: e.kindName,
    day: e.day, dateTxt: _r444Date(e.day), totalYuan: e.totalYuan,
    highBefore: e.highBefore, quoteBefore: e.quoteBefore,
    rentBefore: e.rentBefore, due: due, text: text };
}
function _r444Review(st, book, today) {
  var history = st ? st.entries.map(function (e) {
    return _r444EntryView(e, book, today);
  }) : [];
  var bucket = function (fromDay, toDay) {
    var rows = history.filter(function (e) {
      return e.day > fromDay && e.day <= toDay;
    });
    return { count: rows.length,
      totalYuan: rows.reduce(function (n, e) { return n + e.totalYuan; }, 0) };
  };
  var recent = bucket(today - _r444Params.windowDays, today);
  var earlier = bucket(today - _r444Params.windowDays * 2,
    today - _r444Params.windowDays);
  var text = history.length
    ? '近一个月亲手办过 ' + recent.count + ' 回、花了 ' +
      _r444Money(recent.totalYuan) + '；再往前一个月办过 ' +
      earlier.count + ' 回、花了 ' + _r444Money(earlier.totalYuan) +
      '。回看只摆当时与眼下对照，不都算到哪一笔头上。'
    : '还没亲手办过逐店核对租约账或复核菜单定价；哪家店租售比高了、房东开价要涨了，就亲手办一回，一个月后回看。';
  return { history: history, recent: recent, earlier: earlier, text: text };
}
function rent444View(selId) {
  var P = _r444Params;
  var today = _r444Day();
  var cash = _r444Cash();
  var st = _r444Peek();
  var book = _r444Book(today);
  var want = selId != null && selId !== '' ? String(selId) : _r444SelId;
  var sel = null;
  book.rows.forEach(function (r) { if (!sel && r.id === want) sel = r; });
  if (!sel) {
    sel = book.rows.filter(function (r) {
      return r.open && r.monthlyRent != null;
    })[0] || book.rows[0] || null;
  }
  var g = book.group || { storeCount: 0, openCount: 0, rentStores: 0,
    unknownRentStores: 0, rentTotalYuan: null, highTotal: 0,
    quoteTotal: 0, expiringTotal: 0, deltaTotalYuan: 0,
    groupRatioPct: null, grossStores: 0, grossPct: null,
    ticketYuan: null, rentPaidYuan: null, revYuan: null,
    rentRatePct: null, journalKnown: false, journalIncomplete: false };
  var missing = [];
  if (!book.known) {
    missing.push('门店名单暂缺，各店月租与到期先看不了，不编租金。');
  }
  if (book.known && !g.openCount) {
    missing.push('眼下没有在营的店，租金传导先摆不出来。');
  }
  if (g.unknownRentStores) {
    missing.push(g.unknownRentStores +
      ' 家店租约账暂缺，月租读到多少摆多少。');
  }
  if (book.known && g.openCount && !g.quoteTotal) {
    missing.push('房东续租报价暂缺或没涨，涨租传到毛利那截先没有数可摆。');
  }
  if (book.known && g.openCount && g.grossPct == null) {
    missing.push('本月毛利暂缺，涨租压不压得住先看不了。');
  }
  if (book.known && !g.journalKnown) {
    missing.push('公司流水暂缺，本月交租占堂食营收几成先看不了。');
  } else if (book.known && g.rentPaidYuan == null) {
    missing.push('本月交租流水暂缺（没记到租金/房租出账），占比先算不了。');
  } else if (book.known && g.revYuan == null) {
    missing.push('本月堂食营收流水暂缺，交租占比先算不了。');
  }
  if (g.journalIncomplete) {
    missing.push('本月流水只剩后半截，交租与营收合计不完整，明说不冒充全月。');
  }
  missing.push('房东姓名与联系方式现账没记，暂缺，不编人名。');
  if (cash == null) {
    missing.push('公司现金的账还没对上，干预要花多少、够不够付先看不了。');
  }
  var review = _r444Review(st, book, today);
  var text = !book.known
    ? '门店名单还没对上，各店月租与到期先看不了，不编租金。'
    : '在营 ' + g.openCount + ' 家店，读得到月租的 ' +
      g.rentStores + ' 家、月租一共 ' +
      (g.rentTotalYuan != null ? _r444Money(g.rentTotalYuan) : '暂缺') +
      (g.unknownRentStores
        ? '（' + g.unknownRentStores + ' 家租约账暂缺）' : '') +
      '；租售比到一成五往上的 ' + g.highTotal +
      ' 家、房东开价要涨的 ' + g.quoteTotal +
      ' 家、半年内到期的 ' + g.expiringTotal + ' 家。' +
      (g.groupRatioPct != null
        ? '照有日营收的 ' + g.ratioStores +
          ' 家合算，月租约占一个月营收的 ' + g.groupRatioPct + '%。'
        : '租售比暂缺。') +
      (cash == null ? '' : '公司现金眼下 ' + _r444Money(cash) + '。');
  var strip = function (r) {
    var copy = {};
    Object.keys(r).forEach(function (k) {
      if (k !== 'detailLines') copy[k] = r[k];
    });
    return copy;
  };
  return {
    known: book.known && g.openCount > 0 && g.rentStores > 0,
    day: today, dateTxt: _r444Date(today), cashYuan: cash,
    group: g, rows: book.rows.slice(0, P.topRows).map(strip),
    allRows: book.rows.map(strip),
    selId: sel ? sel.id : '', sel: sel,
    chain: _r444Chain(book),
    steps: { audit: _r444Step('audit', today, cash, book, st),
      price: _r444Step('price', today, cash, book, st) },
    history: review.history, review: review,
    missing: missing, text: text,
  };
}

function _r444Gate(fee, opts, what) {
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
      _r444Money(fee) + '，没确认之前一分钱不动。',
  };
}
function _r444GateRollback(opts) {
  try {
    if (typeof governanceMajorGateRollback === 'function') {
      governanceMajorGateRollback(opts);
    }
  } catch (e) {}
}
function _r444GateCommit(opts) {
  try {
    if (typeof governanceMajorGateCommit === 'function') {
      governanceMajorGateCommit(opts);
    }
  } catch (e) {}
}
/* 公司现金一处出钱：逐店核对租约账与复核菜单定价的
 * 办事费只从这里走，misc 科目、挂本卡编号。付不出去
 * 整笔不动。 */
function _r444PayCompany(total, why) {
  try {
    return !!(typeof GAME !== 'undefined' && GAME.mut && GAME.mut.money &&
      typeof GAME.mut.money.spend === 'function' &&
      GAME.mut.money.spend(total, why,
        { acct: 'misc', bizRef: { type: 'rent444', id: 'hq' },
          memo: why }));
  } catch (e) { return false; }
}
function _r444RefundCompany(total, docNo) {
  try {
    var why = '办事费退回（单号 ' + docNo + '）';
    return !!(typeof GAME !== 'undefined' && GAME.mut && GAME.mut.money &&
      typeof GAME.mut.money.earn === 'function' &&
      GAME.mut.money.earn(total, why,
        { acct: 'misc', bizRef: { type: 'rent444', id: 'hq' },
          memo: why }));
  } catch (e) { return false; }
}
function _r444RecordAlive(docNo) {
  var st = _r444Peek();
  return !!(st && Array.isArray(st.entries) &&
    st.entries.some(function (e) { return e.docNo === docNo; }));
}

/* ---------- 亲手干预：逐店核对租约账 / 复核菜单定价（两步确认） ---------- */
function rent444Help(kindName, confirmed, opts) {
  opts = (opts && typeof opts === 'object' && !Array.isArray(opts)) ? opts : {};
  var kind = _r444KindId(kindName);
  if (!kind) {
    return _r444Reject('kind',
      '没认出办哪一件，先选逐店核对租约账还是复核菜单定价再办，钱一分没动。');
  }
  var today = _r444Day();
  var view = rent444View();
  var step = view.steps[kind];
  if (!step.can) {
    return _r444Reject('help',
      '这一回先办不了：' + step.why + '，钱一分没动。',
      { kind: kind, totalYuan: step.totalYuan });
  }
  var g = view.group;
  var confirmKey = kind + ':' + step.totalYuan + ':' + today + ':' +
    g.highTotal + ':' + g.quoteTotal + ':' + g.rentStores + ':' +
    g.rentPaidYuan + ':' + g.revYuan + ':' + view.cashYuan;
  var askedKey = _r444Confirm;
  var yesKey = typeof confirmed === 'string' ? confirmed
    : confirmed === true ? askedKey : '';
  if (!yesKey || !askedKey) {
    _r444Confirm = confirmKey;
    return _r444Reject('confirm',
      '真要' + step.kindName + '吗？租售比到一成五往上的 ' + g.highTotal +
      ' 家、房东开价要涨的 ' + g.quoteTotal + ' 家、读得到月租的 ' +
      g.rentStores + ' 家' + (g.groupRatioPct != null
        ? '，月租约占一个月营收的 ' + g.groupRatioPct + '%' : '') +
      '。' + (kind === 'audit'
        ? '把租售比高的店逐家把租约账核对一遍，月租、到期、押金对不对得上，办事底钱 '
        : '把房东开价要涨的店菜单价逐家复核一遍，客单盖不盖得住多交的租，办事底钱 ') +
      _r444Money(step.baseYuan) + '、跑动花费 ' +
      _r444Money(step.subYuan) + '，一共 ' +
      _r444Money(step.totalYuan) +
      '，钱从公司现金出。这一笔只记你亲手办过这件事和当时租金的样子，' +
      '不改租约、不改菜单价，同一笔钱不算两遍。' +
      '一个月后回看当时与眼下对照。想好了再确认，什么都还没变。',
      { needConfirm: true, kind: kind,
        confirmed: confirmKey, confirmKey: confirmKey,
        highTotal: g.highTotal, quoteTotal: g.quoteTotal,
        totalYuan: step.totalYuan });
  }
  if (yesKey !== askedKey || yesKey !== confirmKey) {
    var askedYuan = +String(askedKey).split(':')[1];
    _r444Confirm = confirmKey;
    return _r444Reject('confirm',
      '这一回和刚才问你时对不上了：刚才一共 ' +
      _r444Money(isFinite(askedYuan) ? askedYuan : 0) + '，眼下一共 ' +
      _r444Money(step.totalYuan) +
      '，日子或租金的样子也可能变了，钱一分没动。照眼下再确认一遍，确认了才办。',
      { needConfirm: true, kind: kind,
        confirmed: confirmKey, confirmKey: confirmKey,
        askedYuan: isFinite(askedYuan) ? askedYuan : null,
        totalYuan: step.totalYuan });
  }
  var gateOpts = {
    confirm: true, founderConfirmed: opts.founderConfirmed === true,
  };
  var gate = _r444Gate(step.totalYuan, gateOpts, '这一回干预');
  if (gate) { _r444Msg = gate.msg; return gate; }
  var hadKey = _r444HasState();
  var st = _r444Ensure();
  var undoKey = function () {
    if (!hadKey) {
      try { delete GAME.state.cross.rent444; } catch (e) {}
    }
  };
  if (!st) {
    _r444GateRollback(gateOpts);
    return _r444Reject('state', '眼下记不下这一笔，过会儿再试，钱一分没动。');
  }
  var fresh = rent444View();
  var freshStep = fresh.steps[kind];
  if (!freshStep.can || freshStep.totalYuan !== step.totalYuan ||
      fresh.group.highTotal !== g.highTotal ||
      fresh.group.quoteTotal !== g.quoteTotal ||
      fresh.group.rentStores !== g.rentStores ||
      fresh.group.rentPaidYuan !== g.rentPaidYuan ||
      fresh.group.revYuan !== g.revYuan ||
      fresh.cashYuan !== view.cashYuan) {
    undoKey();
    _r444GateRollback(gateOpts);
    return _r444Reject('help',
      '眼下的租金和刚才对不上，先不办，钱一分没动。', { kind: kind });
  }
  st = _r444Ensure() || st;
  var seq = _r444NextSeq(st);
  var docNo = _r444DocPrefix[kind] + '-' + _r444Ymd(today) + '-' +
    String(seq).padStart(3, '0');
  var basis = '租售比到一成五往上的 ' + g.highTotal +
    ' 家、房东开价要涨的 ' + g.quoteTotal + ' 家、读得到月租的 ' +
    g.rentStores + ' 家' +
    (g.groupRatioPct != null
      ? '，月租约占一个月营收的 ' + g.groupRatioPct + '%' : '') +
    '；亲手办' + step.kindName + '，底钱 ' +
    _r444Money(step.baseYuan) + '、跑动花费 ' +
    _r444Money(step.subYuan) + '，钱从公司现金出，不改租约不改菜单价。';
  var why = step.kindName + ' 高租' + g.highTotal +
    '家 涨租' + g.quoteTotal + '家 有租' + g.rentStores +
    '家（单号 ' + docNo + '）';
  if (!_r444PayCompany(step.totalYuan, why)) {
    undoKey();
    _r444GateRollback(gateOpts);
    return _r444Reject('settle',
      '这一回的钱没能付出去，干预没办成，钱一分没动，稍后再试。',
      { kind: kind });
  }
  st.seq = Math.max(Math.min(st.seq || 0, 999999999), seq);
  st.entries.unshift({
    id: 'rent444-' + seq, docNo: docNo, kind: kind,
    kindName: step.kindName,
    highBefore: g.highTotal, quoteBefore: g.quoteTotal,
    rentBefore: g.rentStores,
    baseYuan: step.baseYuan, subYuan: step.subYuan,
    totalYuan: step.totalYuan,
    day: today, basis: basis, seqNo: seq, verified: true,
  });
  var cleaned = _r444Peek();
  if (cleaned) GAME.state.cross.rent444 = cleaned;
  if (!_r444RecordAlive(docNo)) {
    var refunded = _r444RefundCompany(step.totalYuan, docNo);
    _r444GateRollback(gateOpts);
    undoKey();
    _r444Confirm = '';
    return _r444Reject('settle',
      refunded
        ? '这一回的账没能记稳，办事费已退回公司现金，先不办，稍后再试。'
        : '这一回的账没能记稳，办事费退回也失败了，先别重复办，核对公司现金流水（单号 ' + docNo + '）再说。',
      { kind: kind });
  }
  _r444GateCommit(gateOpts);
  _r444Confirm = '';
  _r444Msg = '✓ ' + _r444Date(today) + '，办了' + step.kindName +
    '（单号 ' + docNo + '），花了 ' + _r444Money(step.totalYuan) +
    '（底钱 ' + _r444Money(step.baseYuan) + '、跑动花费 ' +
    _r444Money(step.subYuan) + '）；当时租售比到一成五往上的 ' +
    g.highTotal + ' 家、房东开价要涨的 ' + g.quoteTotal + ' 家，' +
    _r444Date(today + _r444Params.coolDays) +
    '回看当时与眼下对照。两件合算隔三十天再办下一回。';
  return {
    ok: true, docNo: docNo, kind: kind, kindName: step.kindName,
    highBefore: g.highTotal, quoteBefore: g.quoteTotal,
    rentBefore: g.rentStores,
    baseYuan: step.baseYuan, subYuan: step.subYuan,
    totalYuan: step.totalYuan,
    dateTxt: _r444Date(today), basis: basis, msg: _r444Msg,
  };
}
function rent444Act(act, arg, confirmed) {
  var kind = _r444KindId(act);
  if (kind) {
    return rent444Help(kind,
      confirmed === true || typeof confirmed === 'string'
        ? confirmed : false,
      { founderConfirmed: !!(arg && typeof arg === 'object' &&
          arg.founderConfirmed === true) });
  }
  return { ok: false, reason: 'act', msg: '这件事先不做，各店的租慢慢看。' };
}

/* ---------- 卡片：租金传导（只看不落键） ---------- */
function _r444BtnStyle(disabled, active) {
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
function _r444HeadStyle() {
  return 'margin-top:10px;font-weight:700;color:#E8C87E;overflow-wrap:anywhere';
}
function _r444SubStyle() {
  return 'opacity:.82;font-size:12px;color:#D8E2DC;overflow-wrap:anywhere';
}
function rent444CardHTML() {
  var P = _r444Params;
  var view = rent444View();
  var html = '<div class="rent444-card" style="' +
    'box-sizing:border-box;min-width:0;overflow-wrap:anywhere;' +
    'background:linear-gradient(165deg,rgba(20,36,44,.92),' +
    'rgba(24,42,50,.88) 58%,rgba(18,32,40,.92));' +
    'backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);' +
    'border:1px solid rgba(216,178,106,.45);' +
    'border-left:4px solid #C99A3C;border-radius:16px;' +
    'padding:12px;color:#F3EAD8">';
  html += '<div style="font-weight:700;font-size:15px">租金传导</div>';
  html += '<div style="' + _r444SubStyle() + '">' +
    '每家店月租多少、占营收几成、租约哪天到期，房东涨租又怎么压到毛利与菜单价上。' +
    '没记到的明说暂缺，不编租金。' +
    '</div>';
  if (_r444Msg) {
    html += '<div role="status" style="margin:6px 0;overflow-wrap:anywhere">' +
      _r444Esc(_r444Msg) + '</div>';
  }
  html += '<div style="margin:6px 0;overflow-wrap:anywhere">' +
    _r444Esc(view.text) + '</div>';
  html += '<div style="' + _r444HeadStyle() + '">☰ 逐店看租</div>';
  var rows = _r444ShowAll ? view.allRows : view.rows;
  if (!rows.length) {
    html += '<div style="padding:4px 0;overflow-wrap:anywhere">' +
      '门店名单暂缺，各店月租与到期先看不了。</div>';
  }
  rows.forEach(function (r) {
    html += '<div style="box-sizing:border-box;min-width:0;padding:5px 0;' +
      'border-top:1px solid rgba(216,178,106,.28)">';
    html += '<div style="display:flex;flex-wrap:wrap;min-width:0;' +
      'align-items:center;gap:2px 8px">';
    html += '<span style="flex:1 1 180px;min-width:0;font-weight:700;' +
      'overflow-wrap:anywhere">' + _r444Esc(r.name) +
      (r.open ? '' : ' <span style="' + _r444SubStyle() + '">' +
        _r444Esc(r.status) + '</span>') + '</span>';
    if (r.open && r.monthlyRent != null) {
      html += '<button type="button" data-r444-act="sel|' +
        _r444Esc(r.id) + '" style="' +
        _r444BtnStyle(false, view.selId === r.id) + '">细看这家</button>';
    }
    html += '</div>';
    html += '<div style="padding:2px 0;overflow-wrap:anywhere">' +
      (r.monthlyRent == null
        ? '租约账暂缺，月租与到期先看不了。'
        : '月租 ' + _r444Money(r.monthlyRent) +
          (r.ratioPct != null
            ? '，约占一个月营收的 ' + r.ratioPct + '%' +
              (r.highRatio ? '，租售比偏高' : '')
            : '，租售比暂缺') +
          '；' + (r.endTxt
            ? r.endTxt + '到期（' + r.pressureName + '）'
            : '到期日暂缺') +
          (r.quoteKnown
            ? '；房东开价每月 ' + _r444Money(r.quoteRent) +
              (r.deltaYuan > 0
                ? '，每月多交 ' + _r444Money(r.deltaYuan) : '')
            : '；房东还没正式开价') +
          (r.grossPct != null
            ? '；本月毛利率约 ' + r.grossPct + '%' : '；本月毛利暂缺') +
          (r.ticketYuan != null
            ? '，客单约 ' + _r444Money(r.ticketYuan) : '') + '。') +
      '</div>';
    html += '</div>';
  });
  if (view.allRows.length > P.topRows) {
    html += '<div style="display:flex;flex-wrap:wrap;min-width:0">' +
      '<button type="button" data-r444-act="all" style="' +
      _r444BtnStyle(false, _r444ShowAll) + '">' +
      (_r444ShowAll ? '先摆要紧的店' : '展开全部 ' +
        view.allRows.length + ' 家店') + '</button></div>';
  }
  if (view.sel && view.sel.detailLines && view.sel.detailLines.length) {
    html += '<div style="' + _r444HeadStyle() + '">☰ ' +
      _r444Esc(view.sel.name) + '细看</div>';
    view.sel.detailLines.forEach(function (line) {
      html += '<div style="padding:3px 0;border-top:1px solid ' +
        'rgba(216,178,106,.28);overflow-wrap:anywhere">' +
        _r444Esc(line) + '</div>';
    });
  }
  html += '<div style="' + _r444HeadStyle() + '">☰ 租金怎么传到毛利与定价</div>';
  view.chain.forEach(function (s) {
    html += '<div style="padding:4px 0;border-top:1px solid ' +
      'rgba(216,178,106,.28);overflow-wrap:anywhere">' +
      '<span style="font-weight:700">' + _r444Esc(s.label) + '</span> ' +
      '<span style="color:#E8C87E;font-weight:700">' +
      _r444Esc(s.value) + '</span><br>' + _r444Esc(s.text) + '</div>';
  });
  if (view.missing.length) {
    html += '<div style="' + _r444HeadStyle() + '">☰ 还缺的账</div>';
    view.missing.forEach(function (m) {
      html += '<div style="' + _r444SubStyle() + ';padding:2px 0">' +
        _r444Esc(m) + '</div>';
    });
  }
  html += '<div style="' + _r444HeadStyle() + '">¥ 老板定一件办</div>';
  html += '<div style="margin:4px 0;overflow-wrap:anywhere">' +
    '钱从公司现金出；这一笔只记办过这一件和当时租金的样子，不改租约、不改菜单价，一个月后回看对照。' +
    '</div>';
  _r444Kinds.forEach(function (kind) {
    var step = view.steps[kind];
    var confirming = _r444Confirm.indexOf(kind + ':') === 0;
    html += '<div style="display:flex;flex-wrap:wrap;min-width:0">';
    if (confirming) {
      html += '<span style="flex:1 1 220px;min-width:0;margin:4px 0;' +
        'overflow-wrap:anywhere">真要办这一件吗？' + step.kindName +
        '，一共 ' + _r444Money(step.totalYuan) + '，钱从公司现金出。</span>';
      html += '<button type="button" data-r444-act="yes|' + kind +
        '" style="' + _r444BtnStyle(false, true) + '">¥ 就这样定</button>';
      html += '<button type="button" data-r444-act="no" style="' +
        _r444BtnStyle(false, false) + '">✦ 再想想</button>';
    } else {
      html += '<button type="button" data-r444-act="ask|' + kind + '"' +
        (step.can ? '' : ' disabled') + ' style="' +
        _r444BtnStyle(!step.can, false) + '">¥ ' + step.kindName +
        ' · ' + _r444Money(step.totalYuan) + '</button>';
    }
    html += '</div>';
    html += '<div style="' + _r444SubStyle() + ';padding:2px 0">' +
      step.kindName + '，底钱 ' + _r444Money(step.baseYuan) +
      '、跑动花费 ' + _r444Money(step.subYuan) + '；' +
      _r444Esc(step.why) + '。</div>';
  });
  html += '<div style="' + _r444HeadStyle() + '">☰ 一个月回看</div>';
  html += '<div style="margin:4px 0;overflow-wrap:anywhere">' +
    _r444Esc(view.review.text) + '</div>';
  if (view.history.length > 6) {
    html += '<div style="' + _r444SubStyle() + ';padding:2px 0">' +
      '一共办过 ' + view.history.length + ' 回，先摆最近 6 回，还有 ' +
      (view.history.length - 6) + ' 回更早的没摆出来。' + '</div>';
  }
  view.history.slice(0, 6).forEach(function (e) {
    html += '<div style="' + _r444SubStyle() + ';padding:2px 0">' +
      _r444Esc(e.text) + '</div>';
  });
  html += '</div>';
  return html;
}
function rent444Bind(root, rerender) {
  if (!root || !root.querySelectorAll) return;
  var done = function (m) {
    _r444Msg = m || '';
    if (typeof rerender === 'function') rerender();
    else if (root) { root.innerHTML = rent444CardHTML(); rent444Bind(root); }
  };
  root.querySelectorAll('[data-r444-act]').forEach(function (b) {
    if (b._r444Bound) return; /* 同一按钮绑两次会点一次办两遍 */
    b._r444Bound = true;
    b.addEventListener('click', function () {
      var act = String(b.getAttribute('data-r444-act') || '');
      var parts = act.split('|');
      var r = null;
      if (parts[0] === 'sel') {
        _r444SelId = parts.slice(1).join('|');
        done(_r444Msg);
        return;
      } else if (act === 'all') {
        _r444ShowAll = !_r444ShowAll;
        done(_r444Msg);
        return;
      } else if (parts[0] === 'ask') {
        r = rent444Help(parts[1]);
        if (!r || !r.needConfirm) _r444Confirm = '';
      } else if (parts[0] === 'yes') {
        r = rent444Help(parts[1], _r444Confirm,
          { founderConfirmed: true });
        if (!r || !r.needConfirm) _r444Confirm = '';
      } else if (act === 'no') {
        _r444Confirm = '';
        done('先不办，钱还留在公司现金里，各店的租先看着。');
        return;
      }
      done(r && r.msg);
    });
  });
}
function rent444Mount(el, rerender) {
  if (!el || typeof document === 'undefined' || !document.createElement) return false;
  var card = document.createElement('div');
  card.className = 'miniCard glass';
  card.style.marginBottom = '12px';
  card.innerHTML = '<h4>租金传导</h4><div id="rent444CardBox"></div>';
  el.appendChild(card);
  var box = card.querySelector ? card.querySelector('#rent444CardBox') : null;
  if (!box) return false;
  var draw = function () {
    box.innerHTML = rent444CardHTML();
    rent444Bind(box, typeof rerender === 'function' ? rerender : draw);
  };
  draw();
  return true;
}
/* ================= 租金传导结束 v4.44 ================= */
