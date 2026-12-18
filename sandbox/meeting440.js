/* ================= 会议室（sandbox/meeting440.js）v4.40 =================
 * 阶段五会议室第一步（照 design-history/
 * HQ-3D-INTERACTION.md「会议室场景」与
 * CHARACTER-INTERACTION.md）：总部卡上摆一张「会议室」
 * 卡，先开高管经营会议——财务经理、运营总监、人力经
 * 理坐到一张桌前，按各自职责读真账发言、提不同意
 * 见，老板亲手下达一条决议，钱真从公司现金出、留单
 * 号凭证；一个月后回看当时与眼下对照。部门工作会
 * 议、区域经营分析、新店扩张评审、年度经营计划、重
 * 大经营风险讨论五类明说后续再开，不摆空壳。开局零
 * 变化：只看不落键、不改既有数值口径。
 *   ① 只读现账，暂缺明说：财务经理报账上现金
 *      （money.cash）、本月各店堂食营收流水净额（总
 *      账流水门店营收科目 rev_store，退款冲减照净
 *      额，流水没读完明说不完整，读法照 hqwalk434）、
 *      门店数；运营总监报门店数、昨日单量、顾客评
 *      分均值、集团仓快见底的食材样数；人力经理报
 *      员工名册在职人数、门店名单记的编制合计。姓
 *      名读总部名册（DEPTS 各中心 lead），读不到只
 *      称职务。行事风格读负责人那本账（orgExecOf
 *      的保守/稳健/激进），读不到明说性格账暂缺、
 *      按职责发言，不编性格。只看不落键，不替总账
 *      和门店账落键。
 *   ② 意见由真账派生，不全赞同：现金比本月营收还
 *      紧财务先提醒，评分低或食材快见底运营先提
 *      醒，人手偏紧人力先提醒；账看着好也要留保留
 *      意见（付款别挤在一处、高峰出餐别松劲、缺人
 *      的店还得盯着），账暂缺就先说把账对清楚。风
 *      格不同，同一句话的步子也不同：偏保守的先迈
 *      小步，偏激进的趁早办，稳健的照常推进。
 *   ③ 老板下达决议二选一：盯紧高峰出餐并一周后复
 *      盘，或先对细本月账目再议扩张。先问一句确认
 *      了才真办，钱只从公司现金一处出（misc 科目、
 *      挂本卡编号）留单号，只记决议与当时账面的样
 *      子，不改门店经营账，同一笔钱不算两遍。决议
 *      可办只认真实账：盯高峰要昨日单量与评分读得
 *      到，对细账目要本月营收流水读得到，账暂缺就
 *      不花这笔钱。单号前缀 MT/MR（2026-12-18 grep
 *      核过 sandbox 内无占用）。
 *   ④ 两条决议合算隔三十天再下下一条；账暂缺、现
 *      金不够整笔不动明说为什么；大额另过既有重大
 *      事项核对，没确认一分不动。两步确认记金额、
 *      日子与当时账面的样子，变价、隔日或样子变了
 *      拒绝重确认不扣款；重复点击被冷却挡下，不双
 *      扣。一个月回看只读现账对照，只看变化不归
 *      因。
 * 状态挂 GAME.state.cross.meeting440（格式仍为 1），
 * 懒建只看不落键，旧档照常打开。读档清洗白名单验
 * 真：记录须与公司流水凭证对得上才留（流水已滚动淘
 * 汰的除外），假记录抢不走凭证；entries 丢失但凭证
 * 还在时照凭证重建，冷却与单号不失效重扣；已退回的
 * 不复活。
 * 文案只写游戏世界里的事，日期年月日，按钮不小于
 * 44px。
 * 集成（集成组）：
 *   - 拼版位置：排在 investors439.js 之后（无硬依
 *      赖，守卫 typeof；负责人行事风格在场才读）；
 *      加块同步改前一区块 end，并同步 twin 仓库
 *      sandbox/ 镜像再拼版；
 *   - 总部 hq.js 加 meeting440Box 容器调
 *      meeting440Mount(容器)，卡上按钮由本文件自己
 *      绑定处理；
 *   - save.js 登记豁免一行（豁免表加 meeting440:
 *      1）与恢复一行（meeting440Restore(_saveClone(
 *      g.cross.meeting440))，旧档传 undefined 清残
 *      留）；
 *   - 旧 chain 文件排除表回补新词「盯紧高峰出餐并
 *      一周后复盘|先对细本月账目再议扩张」，本卡决
 *      议流水不进旧链花费重复算（防双计词表）。
 * 函数名查重：meeting440 / _m440 前缀在 sandbox 内
 * 无重名（2026-12-18 grep 核过）。 */
var _m440Params = {
  coolDays: 30,           /* 两条决议合算隔这么久再下下一条 */
  windowDays: 30,         /* 回看对照：近一个月对再往前一个月 */
  entryCap: 60,           /* 决议记录留最近这么多笔 */
  /* 跑动花费照有档案的门店数算：盯高峰每家四十
   * 元、对细账目每家二十五元，都有封顶。 */
  peak: { baseYuan: 1500, perYuan: 40, capYuan: 4500 },
  ledger: { baseYuan: 1000, perYuan: 25, capYuan: 3200 },
};
var _m440Kinds = ['peak', 'ledger'];
var _m440KindNames = { peak: '盯紧高峰出餐并一周后复盘',
  ledger: '先对细本月账目再议扩张' };
var _m440DocPrefix = { peak: 'MT', ledger: 'MR' };
/* 六类会议先真开高管经营会议，其余五类明说后续再开 */
var _m440Types = [
  { key: 'exec', name: '高管经营会议', open: true,
    note: '财务、运营、人力坐到一张桌前，各报各的账，老板当场定一条决议。' },
  { key: 'dept', name: '部门工作会议', open: false,
    note: '后续再开，先把高管经营会议开顺了。' },
  { key: 'region', name: '区域经营分析', open: false,
    note: '后续再开，区域的账先在高管经营会议上一起看。' },
  { key: 'expand', name: '新店扩张评审', open: false,
    note: '后续再开，扩张先在高管经营会议上议。' },
  { key: 'annual', name: '年度经营计划', open: false,
    note: '后续再开，年度的账先一月一月对细了再说。' },
  { key: 'risk', name: '重大经营风险讨论', open: false,
    note: '后续再开，眼下的风险先在高管经营会议上摆出来。' },
];
var _m440Roles = {
  fin: { title: '财务经理', dept: 'fin' },
  ops: { title: '运营总监', dept: 'ops' },
  hr: { title: '人力经理', dept: 'hr' },
};
var _m440Type = 'exec';  /* 眼下开的哪类会议，只记在眼前 */
var _m440Msg = '';
var _m440Confirm = '';   /* 先问一句时记下决议、金额、日子与当时样子，只记在眼前 */

/* ---------- 小工具 ---------- */
function _m440Esc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
  });
}
function _m440Num(v, lo, hi, dft) {
  var n = +v;
  if (!isFinite(n)) return dft;
  return Math.max(lo, Math.min(hi, n));
}
function _m440Day() {
  try {
    var d = +GAME.state.time.day;
    if (isFinite(d) && d >= 1 && d <= 100000) return Math.floor(d);
  } catch (e) {}
  try { return (typeof gDay !== 'undefined' && isFinite(+gDay)) ? Math.floor(+gDay) : 214; }
  catch (e) { return 214; }
}
/* 日历锚点：第 1 天 = 2026年5月4日（store.js 唯一来源） */
function _m440DateObj(day) {
  var dt = new Date(2026, 4, 4 + (Math.floor(day) - 1));
  try { if (typeof gameDate === 'function') dt = gameDate(day); } catch (e) {}
  return dt;
}
function _m440Date(day) {
  try { if (typeof fmtDate === 'function') return fmtDate(day); } catch (e) {}
  var dt = _m440DateObj(day);
  return dt.getFullYear() + '年' + (dt.getMonth() + 1) + '月' + dt.getDate() + '日';
}
function _m440Ym(day) {
  var dt = _m440DateObj(day);
  return dt.getFullYear() + '-' + String(dt.getMonth() + 1).padStart(2, '0');
}
function _m440Ymd(day) {
  var dt = _m440DateObj(day);
  return dt.getFullYear() + String(dt.getMonth() + 1).padStart(2, '0') +
    String(dt.getDate()).padStart(2, '0');
}
function _m440Money(yuan) {
  var n = Math.round(+yuan || 0);
  return (n < 0 ? '-¥' : '¥') + Math.abs(n).toLocaleString('zh-CN');
}
function _m440State() {
  try {
    return (typeof GAME !== 'undefined' && GAME && GAME.state &&
      typeof GAME.state === 'object') ? GAME.state : null;
  } catch (e) { return null; }
}
function _m440IsObj(v) { return !!v && typeof v === 'object' && !Array.isArray(v); }
function _m440ReadNum(v, lo, hi) {
  if (typeof v !== 'number' || !isFinite(v)) return null;
  if (v < lo || v > hi) return null;
  return v;
}
function _m440Cash() {
  var st = _m440State();
  var c = st && st.money ? st.money.cash : null;
  return (typeof c === 'number' && isFinite(c)) ? c : null;
}
function _m440Reject(reason, msg, extra) {
  var r = { ok: false, reason: reason, msg: msg };
  if (extra) Object.keys(extra).forEach(function (k) { r[k] = extra[k]; });
  _m440Msg = msg;
  return r;
}
function _m440KindId(v) {
  if (_m440Kinds.indexOf(v) >= 0) return v;
  var hit = null;
  _m440Kinds.forEach(function (k) {
    if (_m440KindNames[k] === v) hit = k;
  });
  return hit;
}
/* 决议花费：照有档案的门店数算跑动花费，封顶；清洗
 * 时照同一规矩重算对平。 */
function _m440Cost(kind, stores) {
  var kp = _m440Params[kind];
  var sub = kp.perYuan * Math.min(200, Math.max(0, Math.round(+stores || 0)));
  var total = Math.min(kp.capYuan, kp.baseYuan + sub);
  return { baseYuan: kp.baseYuan, subYuan: total - kp.baseYuan,
    totalYuan: total };
}
function _m440HasState() {
  try {
    return !!(typeof GAME !== 'undefined' && GAME.state && GAME.state.cross &&
      GAME.state.cross.meeting440 &&
      typeof GAME.state.cross.meeting440 === 'object' &&
      !Array.isArray(GAME.state.cross.meeting440));
  } catch (e) { return false; }
}
function _m440Blank(today) {
  return { v: 1, seq: 0, engagedDay: today, entries: [] };
}
function _m440NextSeq(st0) {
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
/* 公司流水里对得上凭证的决议：单号、日子、金额都对得
 * 上，摘要是决议那一处写下的那句，还认得出当时几家
 * 门店、昨日单量、评分几分、本月营收多少；清洗留记
 * 录时这类先留。已退回的同单号抵消，不复活。 */
function _m440JournalVerified() {
  var hits = [];
  var st = _m440State();
  var journal = st && st.money ? st.money.journal : null;
  if (!Array.isArray(journal)) return hits;
  journal.forEach(function (e) {
    if (!_m440IsObj(e)) return;
    var memo = String(e.memo || '');
    var kind = memo.indexOf('盯紧高峰出餐并一周后复盘 ') === 0 ? 'peak'
      : memo.indexOf('先对细本月账目再议扩张 ') === 0 ? 'ledger' : '';
    if (!kind) return;
    var m = /(?:MT|MR)-(\d{8})-(\d{3,9})(?!\d)/.exec(memo);
    if (!m) return;
    var hM = new RegExp('^' + _m440KindNames[kind] +
      ' 门店(\\d+)家 单量(\\d+|暂缺) 评分(\\d+|暂缺) ' +
      '营收(-?\\d+|暂缺)（单号 ' + m[0] + '）$').exec(memo);
    if (!hM) return;
    var biz = _m440IsObj(e.bizRef) ? e.bizRef : null;
    if (!biz || biz.type !== 'meeting440' || String(biz.id) !== 'hq') return;
    hits.push({
      docNo: m[0], kind: kind,
      day: Math.floor(_m440Num(e.day, 0, 100000, 0)),
      amountYuan: Math.round(-_m440Num(e.amountC, -10000000000000, 0, 0) / 100),
      stores: +hM[1],
      orders: hM[2] === '暂缺' ? null : +hM[2],
      ratingTenths: hM[3] === '暂缺' ? null : +hM[3],
      revYuan: hM[4] === '暂缺' ? null : +hM[4],
    });
  });
  journal.forEach(function (e) {
    if (!_m440IsObj(e)) return;
    var rm = /^办事费退回（单号 ([A-Z]{2}-\d{8}-\d{3,9})）$/
      .exec(String(e.memo || ''));
    if (!rm) return;
    var biz = _m440IsObj(e.bizRef) ? e.bizRef : null;
    if (!biz || biz.type !== 'meeting440' || String(biz.id) !== 'hq') return;
    var amt = _m440Num(e.amountC, 0, 10000000000000, 0);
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
/* 坏档清洗：只认白名单格子。记录须决议对、花费照当时
 * 门店数重算对平、单号样子对且单号里的日子与记录日
 * 子对得上、日子不在往后。合格记录先全筛出来再排新
 * 旧截断，垃圾挤不掉真记录；重复单号优先留流水对得
 * 上的那笔。挨得比三十天还近的后到记录不留；单独塞
 * 的假日子不算数。只清洗已有状态，不给旧档添格。 */
function _m440Clean(st) {
  if (!st || typeof st !== 'object' || Array.isArray(st)) return null;
  var today = _m440Day();
  var P = _m440Params;
  var hits = _m440JournalVerified();
  var entries = [];
  var intOf = function (v, lo, hi) {
    var n = _m440ReadNum(v, lo, hi);
    return n == null ? null : Math.round(n);
  };
  /* 当时暂缺的单量/评分/营收照实记暂缺（null），不写
   * 0 冒充真记；清洗允许 null，有数时照范围验。 */
  var snapOk = function (stores, orders, ratingTenths, revYuan) {
    return stores != null && stores >= 1 &&
      (orders == null || (orders >= 0 && orders <= 100000000)) &&
      (ratingTenths == null ||
        (ratingTenths >= 0 && ratingTenths <= 50)) &&
      (revYuan == null ||
        (revYuan >= -100000000000 && revYuan <= 100000000000));
  };
  var pushEntry = function (o) {
    var cost = _m440Cost(o.kind, o.storesBefore);
    entries.push({
      id: 'meeting440-' + o.seqNo, docNo: o.docNo, kind: o.kind,
      kindName: _m440KindNames[o.kind],
      storesBefore: o.storesBefore,
      ordersBefore: o.ordersBefore,
      ratingBefore: o.ratingTenths == null ? null : o.ratingTenths / 10,
      revBefore: o.revYuan,
      baseYuan: cost.baseYuan, subYuan: cost.subYuan,
      totalYuan: cost.totalYuan,
      day: o.day, basis: String(o.basis || '').slice(0, 240),
      seqNo: o.seqNo, verified: false,
    });
  };
  (Array.isArray(st.entries) ? st.entries : []).forEach(function (o) {
    if (!_m440IsObj(o)) return;
    var kind = _m440KindId(o.kind);
    if (!kind) return;
    var stores = intOf(o.storesBefore, 0, 100000);
    var orders = intOf(o.ordersBefore, 0, 100000000);
    var rating = _m440ReadNum(o.ratingBefore, 0, 5);
    var ratingTenths = rating == null ? null : Math.round(rating * 10);
    var revYuan = intOf(o.revBefore, -100000000000, 100000000000);
    if (!snapOk(stores, orders, ratingTenths, revYuan)) return;
    var day = Math.round(_m440Num(o.day, 0, 100000, 0));
    if (!(day >= 1) || day > today) return;
    var cost = _m440Cost(kind, stores);
    if (Math.round(_m440Num(o.baseYuan, 0, 1e12, 0)) !== cost.baseYuan ||
        Math.round(_m440Num(o.subYuan, 0, 1e12, 0)) !== cost.subYuan ||
        Math.round(_m440Num(o.totalYuan, 0, 1e12, 0)) !== cost.totalYuan) return;
    var docNo = String(o.docNo || '');
    var m = new RegExp('^' + _m440DocPrefix[kind] + '-(\\d{8})-(\\d{3,9})$')
      .exec(docNo);
    if (!m || m[1] !== _m440Ymd(day) || !(+m[2] >= 1)) return;
    pushEntry({ kind: kind, docNo: docNo, day: day, seqNo: +m[2],
      storesBefore: stores, ordersBefore: orders,
      ratingTenths: ratingTenths, revYuan: revYuan, basis: o.basis });
  });
  /* entries 丢失但流水凭证还在时，照凭证重建记录，冷
   * 却与单号不因存档丢格失效重扣。 */
  hits.forEach(function (h) {
    if (entries.some(function (e) { return e.docNo === h.docNo; })) return;
    if (h.refunded) return;
    if (!snapOk(h.stores, h.orders, h.ratingTenths, h.revYuan)) return;
    if (!(h.day >= 1) || h.day > today) return;
    var docM = new RegExp('^' + _m440DocPrefix[h.kind] +
      '-(\\d{8})-(\\d{3,9})$').exec(h.docNo);
    if (!docM || docM[1] !== _m440Ymd(h.day) || !(+docM[2] >= 1)) return;
    if (_m440Cost(h.kind, h.stores).totalYuan !== h.amountYuan) return;
    pushEntry({ kind: h.kind, docNo: h.docNo, day: h.day, seqNo: +docM[2],
      storesBefore: h.stores, ordersBefore: h.orders,
      ratingTenths: h.ratingTenths, revYuan: h.revYuan, basis: '' });
  });
  var hitsByDoc = Object.create(null);
  hits.forEach(function (h) {
    if (!h.refunded) (hitsByDoc[h.docNo] || (hitsByDoc[h.docNo] = [])).push(h);
  });
  var claimOk = function (h, e) {
    return h.docNo === e.docNo && h.day === e.day &&
      h.amountYuan === e.totalYuan && h.kind === e.kind &&
      h.stores === e.storesBefore &&
      h.orders === e.ordersBefore &&
      (h.ratingTenths == null ? e.ratingBefore == null
        : e.ratingBefore != null &&
          h.ratingTenths === Math.round(e.ratingBefore * 10)) &&
      h.revYuan === e.revBefore;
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
    var st0 = _m440State();
    var mo = st0 && _m440IsObj(st0.money) ? st0.money : null;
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
  var seq = Math.round(_m440Num(st.seq, 0, 999999999, 0));
  hits.forEach(function (h) {
    var hs = +(String(h.docNo).match(/-(\d{3,9})$/) || [])[1];
    if (hs >= 1) seq = Math.max(seq, hs);
  });
  entries.forEach(function (e) { seq = Math.max(seq, e.seqNo); });
  return {
    v: 1, seq: seq,
    engagedDay: Math.min(today,
      Math.round(_m440Num(st.engagedDay, 0, 100000, 0))),
    entries: entries,
  };
}
function _m440Peek() {
  if (!_m440HasState()) return null;
  try { return _m440Clean(GAME.state.cross.meeting440); }
  catch (e) { return null; }
}
function _m440Ensure() {
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return null;
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object' ||
      Array.isArray(GAME.state.cross)) {
    GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  if (!_m440HasState()) GAME.state.cross.meeting440 = _m440Blank(_m440Day());
  var clean = _m440Peek();
  if (clean) GAME.state.cross.meeting440 = clean;
  return clean;
}
function meeting440Restore(saved) {
  if (arguments.length === 0) return _m440Peek();
  _m440Msg = ''; _m440Confirm = '';
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return null;
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object' ||
      Array.isArray(GAME.state.cross)) {
    GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  if (saved && typeof saved === 'object' && !Array.isArray(saved)) {
    GAME.state.cross.meeting440 =
      _m440Clean(JSON.parse(JSON.stringify(saved)));
  } else {
    delete GAME.state.cross.meeting440;
  }
  return _m440Peek();
}

/* ---------- 读现账（只读，不落键、不替别家的账落键） ---------- */
function _m440MonthRev(today) {
  var st = _m440State();
  var journal = st && _m440IsObj(st.money) ? st.money.journal : null;
  if (!Array.isArray(journal)) return null;
  var ym = _m440Ym(today);
  var netYuan = 0, revCount = 0;
  /* 流水截断明说：只读前两万笔、月初流水被账本滚动
   * 淘汰、或本月有单笔金额超限读不了，合计都不完整，
   * 不冒充真记全月。 */
  var truncated = journal.length > 20000;
  var overLimit = false;
  var droppedDay = st && _m440IsObj(st.money)
    ? +st.money.journalDroppedDay : NaN;
  var dt = _m440DateObj(today);
  var monthStartDay = Math.round(
    (new Date(dt.getFullYear(), dt.getMonth(), 1) -
     new Date(2026, 4, 4)) / 86400000) + 1;
  var dropped = isFinite(droppedDay) && droppedDay >= monthStartDay;
  journal.slice(0, 20000).forEach(function (e) {
    if (!_m440IsObj(e) || !_m440IsObj(e.bizRef)) return;
    if (e.bizRef.type !== 'store') return;
    if (e.acct !== 'rev_store') return;
    if (typeof e.day !== 'number' || !isFinite(e.day) ||
        e.day < 1 || e.day > today || _m440Ym(e.day) !== ym) return;
    var amtC = _m440ReadNum(e.amountC, -20000000000, 20000000000);
    if (amtC == null) {
      if (typeof e.amountC === 'number' && isFinite(e.amountC) &&
          Math.abs(e.amountC) > 20000000000) overLimit = true;
      return;
    }
    if (amtC === 0) return;
    var refundWord = /(退款|退回|退货|赔付|退费|冲回|冲销|冲减|红冲)/
      .test(String(e.memo || ''));
    if (amtC > 0 && !refundWord) {
      netYuan += Math.round(amtC / 100);
      revCount++;
    } else if (amtC < 0 && refundWord) {
      netYuan -= Math.round(-amtC / 100);
    }
  });
  return { netYuan: netYuan, revCount: revCount,
    truncated: truncated, overLimit: overLimit, dropped: dropped,
    incomplete: truncated || overLimit || dropped };
}
function _m440IncompleteTxt(rev) {
  return rev.truncated ? '本月流水太多没读完（只读了前两万笔，合计不完整）'
    : rev.overLimit ? '本月有单笔金额超限没读完（合计不完整）'
    : '本月月初流水已被账本滚动淘汰（只剩后半截，合计不完整）';
}
function _m440Facts() {
  var st = _m440State();
  var today = _m440Day();
  var f = { today: today, cashYuan: null, monthRevYuan: null, revCount: null,
    revIncomplete: false, revMissingWhy: '',
    storesTotal: null, storesListed: null, storesOpen: null,
    ordersYesterday: null, ordersStores: 0, ratingAvg: null, ratingStores: 0,
    staffRoster: null, storeStaff: null, storeStaffStores: 0, lowStock: null };
  var cash = st && _m440IsObj(st.money)
    ? _m440ReadNum(st.money.cash, -1000000000000, 1000000000000) : null;
  if (cash != null) f.cashYuan = Math.round(cash);
  var rev = _m440MonthRev(today);
  if (!rev) {
    f.revMissingWhy = '总账流水';
  } else if (!rev.revCount) {
    f.revIncomplete = rev.incomplete;
    f.revMissingWhy = rev.incomplete
      ? '本月营收流水完整合计（' + _m440IncompleteTxt(rev) + '）'
      : '本月堂食营收流水';
  } else {
    f.monthRevYuan = rev.netYuan;
    f.revCount = rev.revCount;
    f.revIncomplete = rev.incomplete;
    if (rev.incomplete) {
      f.revMissingWhy = '本月堂食营收流水完整合计（' +
        _m440IncompleteTxt(rev) + '）';
    }
  }
  var list = st && _m440IsObj(st.stores) && Array.isArray(st.stores.list)
    ? st.stores.list : null;
  if (list) {
    f.storesListed = 0; f.storesOpen = 0;
    var orders = 0, ratingSum = 0, staffSum = 0;
    list.forEach(function (s) {
      if (!_m440IsObj(s) || s.id == null) return;
      f.storesListed++;
      if (String(s.status || '') === '营业中') f.storesOpen++;
      var o = _m440IsObj(s.lastDay)
        ? _m440ReadNum(s.lastDay.orders, 0, 1000000) : null;
      if (o != null && o > 0) { orders += Math.round(o); f.ordersStores++; }
      var r = _m440ReadNum(s.rating, 0, 5);
      if (r != null && r > 0) { ratingSum += r; f.ratingStores++; }
      var n = _m440ReadNum(s.staff, 0, 100000);
      if (n != null && n > 0) { staffSum += Math.round(n); f.storeStaffStores++; }
    });
    if (f.ordersStores) f.ordersYesterday = orders;
    if (f.ratingStores) {
      f.ratingAvg = Math.round(ratingSum / f.ratingStores * 10) / 10;
    }
    if (f.storeStaffStores) f.storeStaff = staffSum;
    var total = _m440ReadNum(st.stores.total, 0, 1000000);
    if (total != null && total >= f.storesListed) {
      f.storesTotal = Math.round(total);
    }
  }
  var roster = st && _m440IsObj(st.employees) &&
    Array.isArray(st.employees.list) ? st.employees.list : null;
  if (roster && roster.length) {
    f.staffRoster = roster.filter(function (p) {
      return _m440IsObj(p) && p.status !== '离职' && p.status !== '已离职';
    }).length;
    if (!f.staffRoster) f.staffRoster = null;
  }
  var items = st && _m440IsObj(st.inventory) ? st.inventory.items : null;
  if (Array.isArray(items) && items.length) {
    var low = 0;
    items.forEach(function (it) {
      if (Array.isArray(it) && typeof it[3] === 'number' && it[3] < 2) low++;
    });
    f.lowStock = low;
  }
  return f;
}
function _m440StoresTxt(f) {
  if (f.storesTotal != null) {
    return '全国 ' + f.storesTotal + ' 家门店，有档案的 ' +
      f.storesListed + ' 家，有档案的营业中 ' + f.storesOpen + ' 家';
  }
  if (f.storesListed != null) {
    return '有档案的门店 ' + f.storesListed + ' 家，有档案的营业中 ' +
      f.storesOpen + ' 家，全国门店总数暂缺';
  }
  return '';
}
/* 负责人姓名读总部名册各中心 lead（「姓名 · 职务」取
 * 姓名，职务在前头的取后头），名册不在场或没记就只
 * 称职务，不编名字。 */
function _m440LeadName(role) {
  var meta = _m440Roles[role];
  try {
    if (typeof DEPTS !== 'undefined' && Array.isArray(DEPTS)) {
      for (var i = 0; i < DEPTS.length; i++) {
        if (DEPTS[i] && DEPTS[i].id === meta.dept && DEPTS[i].lead) {
          var parts = String(DEPTS[i].lead).split('·')
            .map(function (s) { return s.trim(); }).filter(Boolean);
          if (!parts.length) continue;
          var name = (/总监|总裁|秘书|主任|经理/.test(parts[0]) && parts[1]
            ? parts[1] : parts[0]).slice(0, 24);
          if (name) return name;
        }
      }
    }
  } catch (e) {}
  return meta.title;
}
/* 行事风格读负责人那本账，读不到明说按职责发言 */
function _m440Style(role) {
  try {
    if (typeof orgExecOf === 'function') {
      var e = orgExecOf(_m440Roles[role].dept);
      if (e && !e.vacant && e.styleLabel) {
        return { label: String(e.styleLabel).slice(0, 12),
          step: e.style === 'conservative' ? '步子先迈小一点，稳了再放大。'
            : e.style === 'aggressive' ? '要办就趁早办，别拖到客人先抱怨。'
            : '节奏照常推进，该花的花、该等的等。' };
      }
    }
  } catch (e) {}
  return null;
}
function _m440Speaker(role, f) {
  var meta = _m440Roles[role];
  var style = _m440Style(role);
  var lines = [], missing = [], stance = '保留', opinion = '';
  var revLine = function () {
    if (f.monthRevYuan != null) {
      return '本月各店堂食营收流水 ' + _m440Money(f.monthRevYuan) +
        '（' + f.revCount + ' 笔进账，退款已经冲减' +
        (f.revIncomplete ? '；流水没读完、合计不完整，不冒充全月合计' : '') +
        '）。';
    }
    return f.revMissingWhy === '总账流水'
      ? '本月堂食营收流水暂缺：总账流水还没对上，我不敢报数。'
      : '本月堂食营收流水暂缺：总账里还没记到各店本月的堂食营收' +
        (f.revIncomplete ? '，读到的部分也没读完，不敢说全月没有' : '') + '。';
  };
  var storesLine = function () {
    if (f.storesTotal != null || f.storesListed != null) {
      if (f.storesTotal == null) missing.push('全国门店总数');
      return _m440StoresTxt(f) + '。';
    }
    missing.push('门店名单');
    return '门店名单暂缺：门店的账还没对上。';
  };
  if (role === 'fin') {
    if (f.cashYuan != null) {
      lines.push('账上现金 ' + _m440Money(f.cashYuan) + '。');
    } else {
      missing.push('账上现金');
      lines.push('账上现金暂缺：现金账还没对上，我不敢报数。');
    }
    lines.push(revLine());
    if (f.revMissingWhy) missing.push(f.revMissingWhy);
    lines.push(storesLine());
    if (f.cashYuan == null || f.monthRevYuan == null) {
      stance = '提醒';
      opinion = '有几处账暂缺，我先把账对清楚再谈扩张，' +
        '不拿估的数糊弄这张桌子。';
    } else if (f.cashYuan < 0) {
      stance = '提醒';
      opinion = '账上现金已经是负数，先把回款和付款排个先后，' +
        '扩张的钱一分都别先许出去。';
    } else if (f.cashYuan < f.monthRevYuan) {
      stance = '提醒';
      opinion = '账上现金 ' + _m440Money(f.cashYuan) +
        '，比本月营收流水 ' + _m440Money(f.monthRevYuan) +
        ' 还紧，付款别都挤在一处，新店的钱先缓一缓。';
    } else if (f.revIncomplete) {
      stance = '保留';
      opinion = '现金眼下转得开，但本月流水没读完、合计不完整，' +
        '全月数出来之前，大笔的钱先留一手。';
    } else {
      stance = '保留';
      opinion = '现金看着够周转，但本月还没走完，付款别挤在一处，' +
        '扩张的钱先留一手，别把账上抽干。';
    }
  } else if (role === 'ops') {
    lines.push(storesLine());
    if (f.ordersYesterday != null) {
      lines.push('昨日有档案的店一共做了 ' + f.ordersYesterday +
        ' 单（' + f.ordersStores + ' 家店报了单量）。');
    } else {
      missing.push('昨日单量');
      lines.push('昨日单量暂缺：各店昨日单量还没报上来。');
    }
    if (f.ratingAvg != null) {
      lines.push('顾客评分均值 ' + f.ratingAvg + ' 分（' +
        f.ratingStores + ' 家店攒下了评分）。');
    } else {
      missing.push('顾客评分');
      lines.push('顾客评分暂缺：各店还没攒下评分。');
    }
    if (f.lowStock != null) {
      lines.push(f.lowStock > 0
        ? '集团仓里有 ' + f.lowStock + ' 样食材快见底，得赶紧补。'
        : '集团仓食材还够，眼下没有快见底的。');
    } else {
      missing.push('库存');
      lines.push('库存暂缺：集团仓的账还没对上。');
    }
    if (f.storesListed == null || !f.storesListed) {
      stance = '提醒';
      opinion = '门店名单暂缺，我先把名单对清楚，' +
        '哪家店忙哪家店闲说不准之前，决议别下太满。';
    } else if (f.lowStock > 0 || (f.ratingAvg != null && f.ratingAvg < 4)) {
      stance = '提醒';
      opinion = (f.ratingAvg != null && f.ratingAvg < 4
          ? '顾客评分均值只有 ' + f.ratingAvg + ' 分，客人意见不少'
          : '评分还撑得住') +
        (f.lowStock > 0
          ? '，集团仓还有 ' + f.lowStock + ' 样食材快见底，补货得赶在断供前头'
          : '') +
        '；先把高峰出餐盯紧，一周后拿单量和评分复盘。';
    } else if (f.ordersYesterday == null || f.ratingAvg == null) {
      stance = '提醒';
      opinion = '昨日单量或评分暂缺，各店忙不忙、客人满不满意先看不清，' +
        '我催各店把数报上来再下决议。';
    } else {
      stance = '保留';
      opinion = '昨日 ' + f.ordersYesterday + ' 单、评分 ' + f.ratingAvg +
        ' 分，看着稳当，但高峰出餐一松劲客人立马吃得出来，' +
        '盯紧一周再复盘，别光看均值。';
    }
  } else {
    if (f.staffRoster != null) {
      lines.push('员工名册在职 ' + f.staffRoster + ' 人。');
    } else {
      missing.push('员工名册');
      lines.push('员工名册暂缺：名册还没对上，我不敢报人数。');
    }
    if (f.storeStaff != null) {
      /* 名单上记的是各店编制，不是实际在岗店员人数 */
      lines.push('门店名单记的编制合计 ' + f.storeStaff + ' 人（' +
        f.storeStaffStores + ' 家店报了编制' +
        (f.storesOpen ? '，营业中 ' + f.storesOpen + ' 家店' : '') + '）。');
    } else {
      missing.push('门店编制合计');
      lines.push('门店编制暂缺：名单上没记各店编制几人。');
    }
    lines.push(storesLine());
    var avgStaff = (f.storeStaff != null && f.storeStaffStores)
      ? Math.round(f.storeStaff / f.storeStaffStores * 10) / 10 : null;
    if (f.staffRoster == null && f.storeStaff == null) {
      stance = '提醒';
      opinion = '名册和门店编制都暂缺，我先把人数对清楚，' +
        '人手够不够说不准之前，排班的决议别下太满。';
    } else if (avgStaff != null && avgStaff < 8) {
      stance = '提醒';
      opinion = '报了编制的店平均每家编制约 ' + avgStaff +
        ' 人，有些店编制偏小、人手偏紧，高峰容易排队；' +
        '先把缺人的店排个先后，补人比催出餐要紧。';
    } else if (avgStaff == null) {
      stance = '保留';
      opinion = '在职人数报得上来，但各店编制还没收齐，' +
        '平均数出来之前，招人的先后先别拍死。';
    } else {
      stance = '保留';
      opinion = '报了编制的店平均每家编制约 ' + avgStaff +
        ' 人，人手大体转得开，但缺人的店和离职的动静还得盯着，' +
        '高峰那几家别抽人去支援新店。';
    }
  }
  if (style) opinion += style.step;
  return {
    role: role, title: meta.title, name: _m440LeadName(role),
    styleLabel: style ? style.label : null,
    styleNote: style
      ? '行事偏' + style.label + '，发言照这个步子来。'
      : '性格账暂缺，这回按职责发言，不编性格。',
    lines: lines, missing: missing, stance: stance, opinion: opinion,
  };
}
function _m440Step(kind, today, cash, f, st) {
  var stores = f.storesListed || 0;
  var cost = _m440Cost(kind, stores);
  var last = st && st.entries.length ? st.entries[0] : null;
  var nextDay = last ? last.day + _m440Params.coolDays : 0;
  var why = '';
  if (!stores) {
    why = '门店名单暂缺，几家店要盯先看不清，不花这笔钱';
  } else if (kind === 'peak' &&
      (f.ordersYesterday == null || f.ratingAvg == null)) {
    why = '昨日单量或顾客评分暂缺，高峰忙不忙、客人满不满意先看不清，等数报上来再下这条决议';
  } else if (kind === 'ledger' && f.monthRevYuan == null) {
    why = '本月营收流水暂缺，账还没对上，先把流水收齐再下这条决议';
  } else if (cash == null) {
    why = '公司现金的账还没对上，够不够付先看不了';
  } else if (cash < cost.totalYuan) {
    why = '公司现金眼下 ' + _m440Money(cash) + '，不够付这一回的 ' +
      _m440Money(cost.totalYuan);
  } else if (today < nextDay) {
    why = '上回' + _m440Date(last.day) + '刚下过决议' + last.kindName +
      '（单号 ' + last.docNo + '），' + _m440Date(nextDay) +
      '之后再下下一条';
  }
  return { kind: kind, kindName: _m440KindNames[kind],
    can: !why, why: why || (kind === 'peak'
      ? '昨日有档案的店 ' + f.ordersYesterday + ' 单、评分 ' +
        f.ratingAvg + ' 分，照这个样子盯高峰、一周后复盘'
      : '本月堂食营收流水 ' + _m440Money(f.monthRevYuan) +
        '、账上现金 ' + _m440Money(cash) + '，先对细了再议扩张'),
    baseYuan: cost.baseYuan, subYuan: cost.subYuan,
    totalYuan: cost.totalYuan, nextDay: nextDay || null,
    nextTxt: nextDay ? _m440Date(nextDay) : '' };
}
function _m440EntryView(e, f, today) {
  var due = today >= e.day + _m440Params.coolDays;
  var nowTxt = (f.storesListed != null
      ? '眼下有档案的门店 ' + f.storesListed + ' 家' : '眼下门店名单暂缺') +
    (f.ordersYesterday != null ? '、昨日 ' + f.ordersYesterday + ' 单' : '、昨日单量暂缺') +
    (f.ratingAvg != null ? '、评分 ' + f.ratingAvg + ' 分' : '、评分暂缺') +
    (f.monthRevYuan != null
      ? '、本月堂食营收流水 ' + _m440Money(f.monthRevYuan)
      : '、本月营收流水暂缺');
  var text = _m440Date(e.day) + '下了决议' + e.kindName + '（单号 ' +
    e.docNo + '），花了 ' + _m440Money(e.totalYuan) + '；当时有档案的门店 ' +
    e.storesBefore + ' 家、' +
    (e.ordersBefore == null ? '昨日单量暂缺'
      : '昨日 ' + e.ordersBefore + ' 单') + '、' +
    (e.ratingBefore == null ? '评分暂缺'
      : '评分 ' + e.ratingBefore + ' 分') + '、' +
    (e.revBefore == null ? '本月堂食营收流水暂缺'
      : '本月堂食营收流水 ' + _m440Money(e.revBefore)) +
    '。' + nowTxt + '。' + (due
      ? '两头只摆对照，单量评分多了少了有天气、商圈人流这些缘故，不都算到这一笔头上。'
      : _m440Date(e.day + _m440Params.coolDays) + '回看当时与眼下对照。');
  return { docNo: e.docNo, kind: e.kind, kindName: e.kindName,
    day: e.day, dateTxt: _m440Date(e.day), totalYuan: e.totalYuan,
    storesBefore: e.storesBefore,
    ordersBefore: e.ordersBefore,
    ratingBefore: e.ratingBefore,
    revBefore: e.revBefore, due: due, text: text };
}
function _m440Review(st, f, today) {
  var history = st ? st.entries.map(function (e) {
    return _m440EntryView(e, f, today);
  }) : [];
  var bucket = function (fromDay, toDay) {
    var rows = history.filter(function (e) {
      return e.day > fromDay && e.day <= toDay;
    });
    return { count: rows.length,
      totalYuan: rows.reduce(function (n, e) { return n + e.totalYuan; }, 0) };
  };
  var recent = bucket(today - _m440Params.windowDays, today);
  var earlier = bucket(today - _m440Params.windowDays * 2,
    today - _m440Params.windowDays);
  var text = history.length
    ? '近一个月下过 ' + recent.count + ' 条决议、花了 ' +
      _m440Money(recent.totalYuan) + '；再往前一个月下过 ' +
      earlier.count + ' 条、花了 ' + _m440Money(earlier.totalYuan) +
      '。回看只摆当时与眼下对照，不都算到哪一笔头上。'
    : '还没在会议室下过决议；听完三位负责人发言，就亲手定一条，一个月后回看。';
  return { history: history, recent: recent, earlier: earlier, text: text };
}
function meeting440SetType(key) {
  var t = null;
  _m440Types.forEach(function (x) { if (x.key === key) t = x; });
  if (!t) {
    return _m440Reject('type', '没认出开哪类会议，先开高管经营会议。');
  }
  if (!t.open) {
    return _m440Reject('type',
      t.name + '后续再开，这回先开高管经营会议，' +
      '财务、运营、人力都在桌前。');
  }
  _m440Type = t.key;
  _m440Msg = '';
  return { ok: true, type: t.key, msg: '开' + t.name + '。' };
}
function meeting440View() {
  var today = _m440Day();
  var cash = _m440Cash();
  var st = _m440Peek();
  var f = _m440Facts();
  var speakers = ['fin', 'ops', 'hr'].map(function (role) {
    return _m440Speaker(role, f);
  });
  var missing = [];
  speakers.forEach(function (s) {
    s.missing.forEach(function (m) {
      var line = s.title + '那头：' + m + '暂缺，发言里明说了，不编数。';
      if (missing.indexOf(line) < 0) missing.push(line);
    });
  });
  if (cash == null) {
    missing.push('公司现金的账还没对上，决议要花多少、够不够付先看不了。');
  }
  var review = _m440Review(st, f, today);
  var warns = speakers.filter(function (s) { return s.stance === '提醒'; }).length;
  var text = '高管经营会议，' + _m440Date(today) +
    '，财务经理、运营总监、人力经理都在桌前。' +
    (f.storesTotal != null
      ? '全国 ' + f.storesTotal + ' 家门店' : '门店数暂缺') +
    (f.cashYuan != null
      ? '，账上现金 ' + _m440Money(f.cashYuan) : '，账上现金暂缺') +
    (f.monthRevYuan != null
      ? '，本月堂食营收流水 ' + _m440Money(f.monthRevYuan)
      : '，本月营收流水暂缺') +
    '。三位里 ' + warns + ' 位先提醒、' + (3 - warns) +
    ' 位留保留意见，没有一位全赞同。';
  return {
    day: today, dateTxt: _m440Date(today),
    type: _m440Type,
    types: _m440Types.map(function (t) {
      return { key: t.key, name: t.name, open: t.open, note: t.note };
    }),
    cashYuan: cash, facts: f, speakers: speakers,
    steps: { peak: _m440Step('peak', today, cash, f, st),
      ledger: _m440Step('ledger', today, cash, f, st) },
    history: review.history, review: review,
    missing: missing, text: text,
  };
}
function _m440Gate(fee, opts, what) {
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
      _m440Money(fee) + '，没确认之前一分钱不动。',
  };
}
function _m440GateRollback(opts) {
  try {
    if (typeof governanceMajorGateRollback === 'function') {
      governanceMajorGateRollback(opts);
    }
  } catch (e) {}
}
function _m440GateCommit(opts) {
  try {
    if (typeof governanceMajorGateCommit === 'function') {
      governanceMajorGateCommit(opts);
    }
  } catch (e) {}
}
/* 公司现金一处出钱：会议决议的办事费只从这里走，
 * misc 科目、挂本卡编号。付不出去整笔不动。 */
function _m440PayCompany(total, why) {
  try {
    return !!(typeof GAME !== 'undefined' && GAME.mut && GAME.mut.money &&
      typeof GAME.mut.money.spend === 'function' &&
      GAME.mut.money.spend(total, why,
        { acct: 'misc', bizRef: { type: 'meeting440', id: 'hq' },
          memo: why }));
  } catch (e) { return false; }
}
function _m440RefundCompany(total, docNo) {
  try {
    var why = '办事费退回（单号 ' + docNo + '）';
    return !!(typeof GAME !== 'undefined' && GAME.mut && GAME.mut.money &&
      typeof GAME.mut.money.earn === 'function' &&
      GAME.mut.money.earn(total, why,
        { acct: 'misc', bizRef: { type: 'meeting440', id: 'hq' },
          memo: why }));
  } catch (e) { return false; }
}
function _m440RecordAlive(docNo) {
  var st = _m440Peek();
  return !!(st && Array.isArray(st.entries) &&
    st.entries.some(function (e) { return e.docNo === docNo; }));
}
/* 当时账面的样子：暂缺保留 null，不写 0 冒充真记 */
function _m440Snap(f) {
  return {
    stores: f.storesListed == null ? null : f.storesListed,
    orders: f.ordersYesterday == null ? null : f.ordersYesterday,
    ratingTenths: f.ratingAvg != null ? Math.round(f.ratingAvg * 10) : null,
    revYuan: f.monthRevYuan == null ? null : f.monthRevYuan,
  };
}

/* ---------- 老板下达决议：盯高峰 / 对细账目（两步确认） ---------- */
function meeting440Help(kindName, confirmed, opts) {
  opts = (opts && typeof opts === 'object' && !Array.isArray(opts)) ? opts : {};
  var kind = _m440KindId(kindName);
  if (!kind) {
    return _m440Reject('kind',
      '没认出下哪条决议，先选盯紧高峰出餐并一周后复盘还是先对细本月账目再议扩张再办，钱一分没动。');
  }
  var today = _m440Day();
  var view = meeting440View();
  var step = view.steps[kind];
  if (!step.can) {
    return _m440Reject('help',
      '这一回先办不了：' + step.why + '，钱一分没动。',
      { kind: kind, totalYuan: step.totalYuan });
  }
  var f = view.facts;
  var snap = _m440Snap(f);
  var confirmKey = kind + ':' + step.totalYuan + ':' + today + ':' +
    snap.stores + ':' + snap.orders + ':' + snap.ratingTenths + ':' +
    snap.revYuan + ':' + view.cashYuan;
  var askedKey = _m440Confirm;
  var yesKey = typeof confirmed === 'string' ? confirmed
    : confirmed === true ? askedKey : '';
  if (!yesKey || !askedKey) {
    _m440Confirm = confirmKey;
    return _m440Reject('confirm',
      '真要下这条决议吗？' + step.kindName + '。' +
      (kind === 'peak'
        ? '昨日有档案的店 ' + f.ordersYesterday + ' 单、顾客评分均值 ' +
          f.ratingAvg + ' 分，各店盯紧高峰出餐，一周后拿单量和评分复盘，办事底钱 '
        : '本月堂食营收流水 ' + _m440Money(f.monthRevYuan) +
          '、账上现金 ' + _m440Money(f.cashYuan) +
          '，财务先把本月账目对细了，扩张的事对完再议，办事底钱 ') +
      _m440Money(step.baseYuan) + '、跑动花费 ' +
      _m440Money(step.subYuan) + '，一共 ' +
      _m440Money(step.totalYuan) +
      '，钱从公司现金出。这一笔只记你亲手下过这条决议和当时账面的样子，' +
      '不改门店经营账，同一笔钱不算两遍。' +
      '一个月后回看当时与眼下对照。想好了再确认，什么都还没变。',
      { needConfirm: true, kind: kind,
        confirmed: confirmKey, confirmKey: confirmKey,
        totalYuan: step.totalYuan });
  }
  if (yesKey !== askedKey || yesKey !== confirmKey) {
    var askedYuan = +String(askedKey).split(':')[1];
    _m440Confirm = confirmKey;
    return _m440Reject('confirm',
      '这一回和刚才问你时对不上了：刚才一共 ' +
      _m440Money(isFinite(askedYuan) ? askedYuan : 0) + '，眼下一共 ' +
      _m440Money(step.totalYuan) +
      '，日子或账面的样子也可能变了，钱一分没动。照眼下再确认一遍，确认了才办。',
      { needConfirm: true, kind: kind,
        confirmed: confirmKey, confirmKey: confirmKey,
        askedYuan: isFinite(askedYuan) ? askedYuan : null,
        totalYuan: step.totalYuan });
  }
  var gateOpts = {
    confirm: true, founderConfirmed: opts.founderConfirmed === true,
  };
  var gate = _m440Gate(step.totalYuan, gateOpts, '这一条决议');
  if (gate) { _m440Msg = gate.msg; return gate; }
  var hadKey = _m440HasState();
  var st = _m440Ensure();
  var undoKey = function () {
    if (!hadKey) {
      try { delete GAME.state.cross.meeting440; } catch (e) {}
    }
  };
  if (!st) {
    _m440GateRollback(gateOpts);
    return _m440Reject('state', '眼下记不下这一笔，过会儿再试，钱一分没动。');
  }
  var fresh = meeting440View();
  var freshStep = fresh.steps[kind];
  var freshSnap = _m440Snap(fresh.facts);
  if (!freshStep.can || freshStep.totalYuan !== step.totalYuan ||
      freshSnap.stores !== snap.stores ||
      freshSnap.orders !== snap.orders ||
      freshSnap.ratingTenths !== snap.ratingTenths ||
      freshSnap.revYuan !== snap.revYuan ||
      fresh.cashYuan !== view.cashYuan) {
    undoKey();
    _m440GateRollback(gateOpts);
    return _m440Reject('help',
      '眼下的账面和刚才对不上，先不办，钱一分没动。', { kind: kind });
  }
  st = _m440Ensure() || st;
  var seq = _m440NextSeq(st);
  var docNo = _m440DocPrefix[kind] + '-' + _m440Ymd(today) + '-' +
    String(seq).padStart(3, '0');
  var basis = '有档案的门店 ' + snap.stores + ' 家、' +
    (snap.orders == null ? '昨日单量暂缺'
      : '昨日 ' + snap.orders + ' 单') + '、' +
    (snap.ratingTenths == null ? '评分暂缺'
      : '评分 ' + (snap.ratingTenths / 10) + ' 分') + '、' +
    (snap.revYuan == null ? '本月堂食营收流水暂缺'
      : '本月堂食营收流水 ' + _m440Money(snap.revYuan)) +
    '；亲手下决议' + step.kindName +
    '，底钱 ' + _m440Money(step.baseYuan) + '、跑动花费 ' +
    _m440Money(step.subYuan) + '，钱从公司现金出，不改门店经营账。';
  var why = step.kindName + ' 门店' + snap.stores +
    '家 单量' + (snap.orders == null ? '暂缺' : snap.orders) +
    ' 评分' + (snap.ratingTenths == null ? '暂缺' : snap.ratingTenths) +
    ' 营收' + (snap.revYuan == null ? '暂缺' : snap.revYuan) +
    '（单号 ' + docNo + '）';
  if (!_m440PayCompany(step.totalYuan, why)) {
    undoKey();
    _m440GateRollback(gateOpts);
    return _m440Reject('settle',
      '这一回的钱没能付出去，决议没下成，钱一分没动，稍后再试。',
      { kind: kind });
  }
  st.seq = Math.max(Math.min(st.seq || 0, 999999999), seq);
  st.entries.unshift({
    id: 'meeting440-' + seq, docNo: docNo, kind: kind,
    kindName: step.kindName,
    storesBefore: snap.stores,
    ordersBefore: snap.orders,
    ratingBefore: snap.ratingTenths == null ? null
      : snap.ratingTenths / 10,
    revBefore: snap.revYuan,
    baseYuan: step.baseYuan, subYuan: step.subYuan,
    totalYuan: step.totalYuan,
    day: today, basis: basis, seqNo: seq, verified: true,
  });
  var cleaned = _m440Peek();
  if (cleaned) GAME.state.cross.meeting440 = cleaned;
  if (!_m440RecordAlive(docNo)) {
    var refunded = _m440RefundCompany(step.totalYuan, docNo);
    _m440GateRollback(gateOpts);
    undoKey();
    _m440Confirm = '';
    return _m440Reject('settle',
      refunded
        ? '这一回的账没能记稳，办事费已退回公司现金，先不办，稍后再试。'
        : '这一回的账没能记稳，办事费退回也失败了，先别重复办，核对公司现金流水（单号 ' + docNo + '）再说。',
      { kind: kind });
  }
  _m440GateCommit(gateOpts);
  _m440Confirm = '';
  _m440Msg = '✓ ' + _m440Date(today) + '，下了决议' + step.kindName +
    '（单号 ' + docNo + '），花了 ' + _m440Money(step.totalYuan) +
    '（底钱 ' + _m440Money(step.baseYuan) + '、跑动花费 ' +
    _m440Money(step.subYuan) + '）；' +
    (snap.orders == null ? '当时昨日单量暂缺'
      : '当时昨日 ' + snap.orders + ' 单') + '、' +
    (snap.ratingTenths == null ? '评分暂缺'
      : '评分 ' + (snap.ratingTenths / 10) + ' 分') + '，' +
    _m440Date(today + _m440Params.coolDays) +
    '回看当时与眼下对照。两条决议合算隔三十天再下下一条。';
  return {
    ok: true, docNo: docNo, kind: kind, kindName: step.kindName,
    storesBefore: snap.stores,
    ordersBefore: snap.orders,
    ratingBefore: snap.ratingTenths == null ? null
      : snap.ratingTenths / 10,
    revBefore: snap.revYuan,
    baseYuan: step.baseYuan, subYuan: step.subYuan,
    totalYuan: step.totalYuan,
    dateTxt: _m440Date(today), basis: basis, msg: _m440Msg,
  };
}
function meeting440Act(act, arg, confirmed) {
  var kind = _m440KindId(act);
  if (kind) {
    return meeting440Help(kind,
      confirmed === true || typeof confirmed === 'string'
        ? confirmed : false,
      { founderConfirmed: !!(arg && typeof arg === 'object' &&
          arg.founderConfirmed === true) });
  }
  return { ok: false, reason: 'act', msg: '这件事先不做，会议慢慢开。' };
}

/* ---------- 卡片：会议室（只看不落键） ---------- */
function _m440BtnStyle(disabled, active) {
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
function _m440HeadStyle() {
  return 'margin-top:10px;font-weight:700;color:#E8C87E;overflow-wrap:anywhere';
}
function _m440SubStyle() {
  return 'opacity:.82;font-size:12px;color:#D8E2DC;overflow-wrap:anywhere';
}
function meeting440CardHTML() {
  var view = meeting440View();
  var html = '<div class="meeting440-card" style="' +
    'box-sizing:border-box;min-width:0;overflow-wrap:anywhere;' +
    'background:linear-gradient(165deg,rgba(20,36,44,.92),' +
    'rgba(24,42,50,.88) 58%,rgba(18,32,40,.92));' +
    'backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);' +
    'border:1px solid rgba(216,178,106,.45);' +
    'border-left:4px solid #C99A3C;border-radius:16px;' +
    'padding:12px;color:#F3EAD8">';
  html += '<div style="font-weight:700;font-size:15px">会议室</div>';
  html += '<div style="' + _m440SubStyle() + '">' +
    '三位负责人坐到一张桌前，各报各的账、提不同意见，老板当场定一条决议。' +
    '</div>';
  if (_m440Msg) {
    html += '<div role="status" style="margin:6px 0;overflow-wrap:anywhere">' +
      _m440Esc(_m440Msg) + '</div>';
  }
  html += '<div style="margin:6px 0;overflow-wrap:anywhere">' +
    _m440Esc(view.text) + '</div>';
  html += '<div style="' + _m440HeadStyle() + '">☰ 开哪类会议</div>';
  html += '<div style="display:flex;flex-wrap:wrap;min-width:0">';
  view.types.forEach(function (t) {
    html += '<button type="button" data-m440-act="type|' + t.key + '"' +
      (t.open ? '' : ' disabled') + ' style="' +
      _m440BtnStyle(!t.open, view.type === t.key) + '">' +
      _m440Esc(t.name) + (t.open ? '' : ' · 后续再开') + '</button>';
  });
  html += '</div>';
  view.types.forEach(function (t) {
    html += '<div style="' + _m440SubStyle() + ';padding:2px 0">' +
      _m440Esc(t.name + '：' + t.note) + '</div>';
  });
  html += '<div style="' + _m440HeadStyle() + '">● 三位负责人发言</div>';
  view.speakers.forEach(function (s) {
    html += '<div style="box-sizing:border-box;min-width:0;padding:5px 0;' +
      'border-top:1px solid rgba(216,178,106,.28)">';
    html += '<div style="font-weight:700;overflow-wrap:anywhere">' +
      _m440Esc(s.name + ' · ' + s.title) +
      ' <span style="' + _m440SubStyle() + '">' +
      _m440Esc(s.styleNote) + '</span></div>';
    s.lines.forEach(function (line) {
      html += '<div style="padding:2px 0;overflow-wrap:anywhere">' +
        _m440Esc(line) + '</div>';
    });
    html += '<div style="padding:2px 0;overflow-wrap:anywhere">' +
      '<b style="color:#E8C87E">' + _m440Esc(s.stance) + '：</b>' +
      _m440Esc(s.opinion) + '</div>';
    html += '</div>';
  });
  view.missing.forEach(function (m) {
    html += '<div style="' + _m440SubStyle() + ';padding:2px 0">' +
      _m440Esc(m) + '</div>';
  });
  html += '<div style="' + _m440HeadStyle() + '">¥ 老板下决议</div>';
  html += '<div style="margin:4px 0;overflow-wrap:anywhere">' +
    '钱从公司现金出；这一笔只记决议与当时账面的样子，不改门店经营账，一个月后回看对照。' +
    '</div>';
  _m440Kinds.forEach(function (kind) {
    var step = view.steps[kind];
    var confirming = _m440Confirm.indexOf(kind + ':') === 0;
    html += '<div style="display:flex;flex-wrap:wrap;min-width:0">';
    if (confirming) {
      html += '<span style="flex:1 1 220px;min-width:0;margin:4px 0;' +
        'overflow-wrap:anywhere">真要下这条决议吗？' + step.kindName +
        '，一共 ' + _m440Money(step.totalYuan) + '，钱从公司现金出。</span>';
      html += '<button type="button" data-m440-act="yes|' + kind +
        '" style="' + _m440BtnStyle(false, true) + '">¥ 就这样定</button>';
      html += '<button type="button" data-m440-act="no" style="' +
        _m440BtnStyle(false, false) + '">✦ 再想想</button>';
    } else {
      html += '<button type="button" data-m440-act="ask|' + kind + '"' +
        (step.can ? '' : ' disabled') + ' style="' +
        _m440BtnStyle(!step.can, false) + '">¥ ' + step.kindName +
        ' · ' + _m440Money(step.totalYuan) + '</button>';
    }
    html += '</div>';
    html += '<div style="' + _m440SubStyle() + ';padding:2px 0">' +
      step.kindName + '，底钱 ' + _m440Money(step.baseYuan) +
      '、跑动花费 ' + _m440Money(step.subYuan) + '；' +
      _m440Esc(step.why) + '。</div>';
  });
  html += '<div style="' + _m440HeadStyle() + '">☰ 一个月回看</div>';
  html += '<div style="margin:4px 0;overflow-wrap:anywhere">' +
    _m440Esc(view.review.text) + '</div>';
  if (view.history.length > 6) {
    html += '<div style="' + _m440SubStyle() + ';padding:2px 0">' +
      '一共下过 ' + view.history.length + ' 条决议，先摆最近 6 条，还有 ' +
      (view.history.length - 6) + ' 条更早的没摆出来。' + '</div>';
  }
  view.history.slice(0, 6).forEach(function (e) {
    html += '<div style="' + _m440SubStyle() + ';padding:2px 0">' +
      _m440Esc(e.text) + '</div>';
  });
  html += '</div>';
  return html;
}
function meeting440Bind(root, rerender) {
  if (!root || !root.querySelectorAll) return;
  var done = function (m) {
    _m440Msg = m || '';
    if (typeof rerender === 'function') rerender();
    else if (root) { root.innerHTML = meeting440CardHTML(); meeting440Bind(root); }
  };
  root.querySelectorAll('[data-m440-act]').forEach(function (b) {
    if (b._m440Bound) return; /* 同一按钮绑两次会点一次办两遍 */
    b._m440Bound = true;
    b.addEventListener('click', function () {
      var act = String(b.getAttribute('data-m440-act') || '');
      var parts = act.split('|');
      var r = null;
      if (parts[0] === 'type') {
        r = meeting440SetType(parts[1]);
      } else if (parts[0] === 'ask') {
        r = meeting440Help(parts[1]);
        if (!r || !r.needConfirm) _m440Confirm = '';
      } else if (parts[0] === 'yes') {
        r = meeting440Help(parts[1], _m440Confirm,
          { founderConfirmed: true });
        if (!r || !r.needConfirm) _m440Confirm = '';
      } else if (act === 'no') {
        _m440Confirm = '';
        done('先不定，钱还留在公司现金里，三位负责人的话先记着。');
        return;
      }
      done(r && r.msg);
    });
  });
}
function meeting440Mount(el, rerender) {
  if (!el || typeof document === 'undefined' || !document.createElement) return false;
  var card = document.createElement('div');
  card.className = 'miniCard glass';
  card.style.marginBottom = '12px';
  card.innerHTML = '<h4>会议室</h4><div id="meeting440CardBox"></div>';
  el.appendChild(card);
  var box = card.querySelector ? card.querySelector('#meeting440CardBox') : null;
  if (!box) return false;
  var draw = function () {
    box.innerHTML = meeting440CardHTML();
    meeting440Bind(box, typeof rerender === 'function' ? rerender : draw);
  };
  draw();
  return true;
}
/* ================= 会议室结束 v4.40 ================= */
