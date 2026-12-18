/* ================= 新店扩张评审会议（sandbox/meeting451.js）v4.51 =================
 * 阶段五会议深化第三种（照 design-history/
 * HQ-3D-INTERACTION.md「会议室场景」，在 meeting440
 * 高管经营会议、meeting447 区域经营分析会议基础上
 * 开）：总部卡上摆一张「新店扩张评审会议」卡，拓展
 * 总监、财务经理、运营总监坐到一张桌前，摆现有门店
 * 数、各城市门店分布、本月营收流水、昨日单量、顾客
 * 评分、公司现金，各按职责发言提不同意见，老板亲手
 * 下达一条决议，钱真从公司现金出、留单号凭证；一个
 * 月后回看当时与眼下对照。高管经营会议、区域经营分
 * 析会议已在各自卡上开，部门工作会议、年度经营计
 * 划、重大经营风险讨论三类明说后续再开，不摆空壳。
 * 开局零变化：只看不落键、不改既有数值口径。
 *   ① 只读现账，暂缺明说：门店按名单上的城市摆分
 *      布，城市还没对上的店单列明说，不硬塞进哪座
 *      城；全国门店总数与有档案门店数对不上时，差
 *      额的分布明说暂缺。本月营收流水读总账门店营
 *      收科目 rev_store 净额（退款冲减照净额，流水
 *      没读完明说不完整，读法照 meeting447），按流
 *      水挂的门店对到城市，对不上门店的流水明说没
 *      分到城市，不摊进各城。某城还没记到流水、单
 *      量还没报上来、还没攒下评分，都明说暂缺，不
 *      写 0 冒充真记。姓名读总部名册（DEPTS 各中心
 *      lead），读不到只称职务；行事风格读负责人那
 *      本账（orgExecOf 的保守/稳健/激进），读不到明
 *      说性格账暂缺、按职责发言，不编性格。只看不
 *      落键，不替总账和门店账落键。
 *   ② 意见由真账派生，不全赞同：布局太集中或最薄
 *      的城市只有一家店拓展先提醒，现金紧、流水没
 *      分到城市或没读完财务先提醒，评分低或单量评
 *      分暂缺运营先提醒；账看着好也要留保留意见
 *      （踩点看铺不等于签约、装修押金是大钱别照一
 *      个月流水拍死、评分均值别掩盖单店），账暂缺
 *      就先说把账对清楚。风格不同，同一句话的步子
 *      也不同。
 *   ③ 老板下达决议二选一：派人去门店最少的已布局
 *      城市踩点看铺，或逐店复核昨日单量与评分再定
 *      扩张节奏。先问一句确认了才真办，钱只从公司
 *      现金一处出（misc 科目、挂本卡编号）留单号，
 *      只记决议、去的城市与当时账面的样子，不改门
 *      店经营账，同一笔钱不算两遍。决议可办只认真
 *      实账：派人踩点要认得出门店最少的已布局城
 *      市，逐店复核要昨日单量与评分都读得到，账暂
 *      缺就不花这笔钱。单号前缀 KA/KB（2026-12-19
 *      grep 核过 sandbox 内无占用）。
 *   ④ 两条决议合算隔三十天再下下一条；账暂缺、现
 *      金不够整笔不动明说为什么；大额另过既有重大
 *      事项核对，没确认一分不动。两步确认记金额、
 *      日子、去的城市与当时账面的样子，变价、隔日
 *      或样子变了拒绝重确认不扣款；重复点击被冷却
 *      挡下，不双扣。一个月回看只读现账对照，只看
 *      变化不归因。
 * 状态挂 GAME.state.cross.meeting451（格式仍为 1），
 * 懒建只看不落键，旧档照常打开。读档清洗白名单验
 * 真：记录须与公司流水凭证对得上才留（流水已滚动淘
 * 汰的除外），假记录抢不走凭证；entries 丢失但凭证
 * 还在时照凭证重建，冷却与单号不失效重扣；已退回的
 * 不复活。
 * 文案只写游戏世界里的事，日期年月日，按钮不小于
 * 44px。
 * 集成（集成组）：
 *   - 拼版位置：排在 meeting447.js 之后（无硬依赖，
 *     守卫 typeof；负责人行事风格在场才读）；加块同
 *     步改前一区块 end，并同步 twin 仓库 sandbox/
 *     镜像再拼版；
 *   - 总部 hq.js 加 meeting451Box 容器调
 *     meeting451Mount(容器)，卡上按钮由本文件自己绑
 *     定处理；
 *   - save.js 登记豁免一行（豁免表加 meeting451:
 *     1）与恢复一行（meeting451Restore(_saveClone(
 *     g.cross.meeting451))，旧档传 undefined 清残
 *     留）；
 *   - 旧 chain 文件排除表回补新词「派人去门店最少
 *     的已布局城市踩点看铺|逐店复核昨日单量与评分
 *     再定扩张节奏」，本卡决议流水不进旧链花费重复
 *     算（防双计词表）。
 * 函数名查重：meeting451 / _m451 前缀在 sandbox 内
 * 无重名（2026-12-19 grep 核过）。 */
var _m451Params = {
  coolDays: 30,           /* 两条决议合算隔这么久再下下一条 */
  windowDays: 30,         /* 回看对照：近一个月对再往前一个月 */
  entryCap: 60,           /* 决议记录留最近这么多笔 */
  /* 跑动花费照有档案的门店数算：派人踩点看铺每家三十
   * 元、逐店复核每家二十五元，都有封顶。 */
  scout: { baseYuan: 2000, perYuan: 30, capYuan: 5000 },
  review: { baseYuan: 1200, perYuan: 25, capYuan: 3500 },
};
var _m451Kinds = ['scout', 'review'];
var _m451KindNames = { scout: '派人去门店最少的已布局城市踩点看铺',
  review: '逐店复核昨日单量与评分再定扩张节奏' };
var _m451DocPrefix = { scout: 'KA', review: 'KB' };
/* 六类会议高管经营、区域经营分析与新店扩张评审已开，
 * 其余三类明说后续再开 */
var _m451Types = [
  { key: 'exec', name: '高管经营会议', open: true,
    note: '在会议室那张卡上开，财务、运营、人力各报各的账。' },
  { key: 'dept', name: '部门工作会议', open: false,
    note: '后续再开，先把新店扩张评审会议开顺了。' },
  { key: 'region', name: '区域经营分析会议', open: true,
    note: '在区域经营分析会议那张卡上开，运营、财务、人力按区域摆账。' },
  { key: 'expand', name: '新店扩张评审', open: true,
    note: '拓展、财务、运营摆门店分布与现金，老板当场定一条决议。' },
  { key: 'annual', name: '年度经营计划', open: false,
    note: '后续再开，年度的账先一月一月对细了再说。' },
  { key: 'risk', name: '重大经营风险讨论', open: false,
    note: '后续再开，眼下的风险先在高管经营会议上摆出来。' },
];
var _m451Roles = {
  exp: { title: '拓展总监', dept: 'exp' },
  fin: { title: '财务经理', dept: 'fin' },
  ops: { title: '运营总监', dept: 'ops' },
};
var _m451Type = 'expand';  /* 眼下开的哪类会议，只记在眼前 */
var _m451Msg = '';
var _m451Confirm = '';   /* 先问一句时记下决议、金额、日子与当时样子，只记在眼前 */

/* ---------- 小工具 ---------- */
function _m451Esc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
  });
}
function _m451Num(v, lo, hi, dft) {
  var n = +v;
  if (!isFinite(n)) return dft;
  return Math.max(lo, Math.min(hi, n));
}
function _m451Day() {
  try {
    var d = +GAME.state.time.day;
    if (isFinite(d) && d >= 1 && d <= 100000) return Math.floor(d);
  } catch (e) {}
  try { return (typeof gDay !== 'undefined' && isFinite(+gDay)) ? Math.floor(+gDay) : 214; }
  catch (e) { return 214; }
}
/* 日历锚点：第 1 天 = 2026年5月4日（store.js 唯一来源） */
function _m451DateObj(day) {
  var dt = new Date(2026, 4, 4 + (Math.floor(day) - 1));
  try { if (typeof gameDate === 'function') dt = gameDate(day); } catch (e) {}
  return dt;
}
function _m451Date(day) {
  try { if (typeof fmtDate === 'function') return fmtDate(day); } catch (e) {}
  var dt = _m451DateObj(day);
  return dt.getFullYear() + '年' + (dt.getMonth() + 1) + '月' + dt.getDate() + '日';
}
function _m451Ym(day) {
  var dt = _m451DateObj(day);
  return dt.getFullYear() + '-' + String(dt.getMonth() + 1).padStart(2, '0');
}
function _m451Ymd(day) {
  var dt = _m451DateObj(day);
  return dt.getFullYear() + String(dt.getMonth() + 1).padStart(2, '0') +
    String(dt.getDate()).padStart(2, '0');
}
function _m451Money(yuan) {
  var n = Math.round(+yuan || 0);
  return (n < 0 ? '-¥' : '¥') + Math.abs(n).toLocaleString('zh-CN');
}
function _m451State() {
  try {
    return (typeof GAME !== 'undefined' && GAME && GAME.state &&
      typeof GAME.state === 'object') ? GAME.state : null;
  } catch (e) { return null; }
}
function _m451IsObj(v) { return !!v && typeof v === 'object' && !Array.isArray(v); }
function _m451ReadNum(v, lo, hi) {
  if (typeof v !== 'number' || !isFinite(v)) return null;
  if (v < lo || v > hi) return null;
  return v;
}
function _m451Cash() {
  var st = _m451State();
  var c = st && st.money ? st.money.cash : null;
  return (typeof c === 'number' && isFinite(c)) ? c : null;
}
function _m451Reject(reason, msg, extra) {
  var r = { ok: false, reason: reason, msg: msg };
  if (extra) Object.keys(extra).forEach(function (k) { r[k] = extra[k]; });
  _m451Msg = msg;
  return r;
}
function _m451KindId(v) {
  if (_m451Kinds.indexOf(v) >= 0) return v;
  var hit = null;
  _m451Kinds.forEach(function (k) {
    if (_m451KindNames[k] === v) hit = k;
  });
  return hit;
}
/* 决议花费：照有档案的门店数算跑动花费，封顶；清洗
 * 时照同一规矩重算对平。 */
function _m451Cost(kind, stores) {
  var kp = _m451Params[kind];
  var sub = kp.perYuan * Math.min(200, Math.max(0, Math.round(+stores || 0)));
  var total = Math.min(kp.capYuan, kp.baseYuan + sub);
  return { baseYuan: kp.baseYuan, subYuan: total - kp.baseYuan,
    totalYuan: total };
}
function _m451HasState() {
  try {
    return !!(typeof GAME !== 'undefined' && GAME.state && GAME.state.cross &&
      GAME.state.cross.meeting451 &&
      typeof GAME.state.cross.meeting451 === 'object' &&
      !Array.isArray(GAME.state.cross.meeting451));
  } catch (e) { return false; }
}
function _m451Blank(today) {
  return { v: 1, seq: 0, engagedDay: today, entries: [] };
}
function _m451NextSeq(st0) {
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
function _m451JournalVerified() {
  var hits = [];
  var st = _m451State();
  var journal = st && st.money ? st.money.journal : null;
  if (!Array.isArray(journal)) return hits;
  journal.forEach(function (e) {
    if (!_m451IsObj(e)) return;
    var memo = String(e.memo || '');
    var kind = memo.indexOf('派人去门店最少的已布局城市踩点看铺 ') === 0 ? 'scout'
      : memo.indexOf('逐店复核昨日单量与评分再定扩张节奏 ') === 0 ? 'review' : '';
    if (!kind) return;
    var m = /(?:KA|KB)-(\d{8})-(\d{3,9})(?!\d)/.exec(memo);
    if (!m) return;
    var hM = new RegExp('^' + _m451KindNames[kind] +
      ' 门店(\\d+)家 单量(\\d+|暂缺) 评分(\\d+|暂缺) ' +
      '营收(-?\\d+|暂缺) 城市([^\\s（）]{1,12})' +
      '（单号 ' + m[0] + '）$').exec(memo);
    if (!hM) return;
    var biz = _m451IsObj(e.bizRef) ? e.bizRef : null;
    if (!biz || biz.type !== 'meeting451' || String(biz.id) !== 'hq') return;
    hits.push({
      docNo: m[0], kind: kind,
      day: Math.floor(_m451Num(e.day, 0, 100000, 0)),
      amountYuan: Math.round(-_m451Num(e.amountC, -10000000000000, 0, 0) / 100),
      stores: +hM[1],
      orders: hM[2] === '暂缺' ? null : +hM[2],
      ratingTenths: hM[3] === '暂缺' ? null : +hM[3],
      revYuan: hM[4] === '暂缺' ? null : +hM[4],
      targetCity: hM[5],
    });
  });
  journal.forEach(function (e) {
    if (!_m451IsObj(e)) return;
    var rm = /^办事费退回（单号 ([A-Z]{2}-\d{8}-\d{3,9})）$/
      .exec(String(e.memo || ''));
    if (!rm) return;
    var biz = _m451IsObj(e.bizRef) ? e.bizRef : null;
    if (!biz || biz.type !== 'meeting451' || String(biz.id) !== 'hq') return;
    var amt = _m451Num(e.amountC, 0, 10000000000000, 0);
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
function _m451Clean(st) {
  if (!st || typeof st !== 'object' || Array.isArray(st)) return null;
  var today = _m451Day();
  var P = _m451Params;
  var hits = _m451JournalVerified();
  var entries = [];
  var intOf = function (v, lo, hi) {
    var n = _m451ReadNum(v, lo, hi);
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
    var cost = _m451Cost(o.kind, o.storesBefore);
    entries.push({
      id: 'meeting451-' + o.seqNo, docNo: o.docNo, kind: o.kind,
      kindName: _m451KindNames[o.kind],
      storesBefore: o.storesBefore,
      ordersBefore: o.ordersBefore,
      ratingBefore: o.ratingTenths == null ? null : o.ratingTenths / 10,
      revBefore: o.revYuan,
      baseYuan: cost.baseYuan, subYuan: cost.subYuan,
      totalYuan: cost.totalYuan,
      targetCity: o.targetCity,
      day: o.day, basis: String(o.basis || '').slice(0, 240),
      seqNo: o.seqNo, verified: false,
    });
  };
  (Array.isArray(st.entries) ? st.entries : []).forEach(function (o) {
    if (!_m451IsObj(o)) return;
    var kind = _m451KindId(o.kind);
    if (!kind) return;
    var stores = intOf(o.storesBefore, 0, 100000);
    var orders = intOf(o.ordersBefore, 0, 100000000);
    var rating = _m451ReadNum(o.ratingBefore, 0, 5);
    var ratingTenths = rating == null ? null : Math.round(rating * 10);
    var revYuan = intOf(o.revBefore, -100000000000, 100000000000);
    if (!snapOk(stores, orders, ratingTenths, revYuan)) return;
    var day = Math.round(_m451Num(o.day, 0, 100000, 0));
    if (!(day >= 1) || day > today) return;
    var cost = _m451Cost(kind, stores);
    if (Math.round(_m451Num(o.baseYuan, 0, 1e12, 0)) !== cost.baseYuan ||
        Math.round(_m451Num(o.subYuan, 0, 1e12, 0)) !== cost.subYuan ||
        Math.round(_m451Num(o.totalYuan, 0, 1e12, 0)) !== cost.totalYuan) return;
    var docNo = String(o.docNo || '');
    var m = new RegExp('^' + _m451DocPrefix[kind] + '-(\\d{8})-(\\d{3,9})$')
      .exec(docNo);
    if (!m || m[1] !== _m451Ymd(day) || !(+m[2] >= 1)) return;
    var target = String(o.targetCity || '');
    if (!target || target.length > 12 || /[\s（）]/.test(target)) return;
    if (kind === 'review' && target !== '各店') return;
    if (kind === 'scout' && target === '各店') return;
    pushEntry({ kind: kind, docNo: docNo, day: day, seqNo: +m[2],
      targetCity: target,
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
    var docM = new RegExp('^' + _m451DocPrefix[h.kind] +
      '-(\\d{8})-(\\d{3,9})$').exec(h.docNo);
    if (!docM || docM[1] !== _m451Ymd(h.day) || !(+docM[2] >= 1)) return;
    if (_m451Cost(h.kind, h.stores).totalYuan !== h.amountYuan) return;
    if (h.kind === 'review' && h.targetCity !== '各店') return;
    if (h.kind === 'scout' && h.targetCity === '各店') return;
    pushEntry({ kind: h.kind, docNo: h.docNo, day: h.day, seqNo: +docM[2],
      targetCity: h.targetCity,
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
      h.revYuan === e.revBefore &&
      h.targetCity === e.targetCity;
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
    var st0 = _m451State();
    var mo = st0 && _m451IsObj(st0.money) ? st0.money : null;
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
  var seq = Math.round(_m451Num(st.seq, 0, 999999999, 0));
  hits.forEach(function (h) {
    var hs = +(String(h.docNo).match(/-(\d{3,9})$/) || [])[1];
    if (hs >= 1) seq = Math.max(seq, hs);
  });
  entries.forEach(function (e) { seq = Math.max(seq, e.seqNo); });
  return {
    v: 1, seq: seq,
    engagedDay: Math.min(today,
      Math.round(_m451Num(st.engagedDay, 0, 100000, 0))),
    entries: entries,
  };
}
function _m451Peek() {
  if (!_m451HasState()) return null;
  try { return _m451Clean(GAME.state.cross.meeting451); }
  catch (e) { return null; }
}
function _m451Ensure() {
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return null;
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object' ||
      Array.isArray(GAME.state.cross)) {
    GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  if (!_m451HasState()) GAME.state.cross.meeting451 = _m451Blank(_m451Day());
  var clean = _m451Peek();
  if (clean) GAME.state.cross.meeting451 = clean;
  return clean;
}
function meeting451Restore(saved) {
  if (arguments.length === 0) return _m451Peek();
  _m451Msg = ''; _m451Confirm = '';
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return null;
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object' ||
      Array.isArray(GAME.state.cross)) {
    GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  if (saved && typeof saved === 'object' && !Array.isArray(saved)) {
    GAME.state.cross.meeting451 =
      _m451Clean(JSON.parse(JSON.stringify(saved)));
  } else {
    delete GAME.state.cross.meeting451;
  }
  return _m451Peek();
}

/* ---------- 读现账（只读，不落键、不替别家的账落键） ---------- */
function _m451CityOf(s) {
  var c = String((s && s.city) || '').trim().replace(/市$/, '');
  return (c && c.length <= 12 && !/[\s（）]/.test(c)) ? c : '';
}
/* 本月营收流水按流水挂的门店对到城市；对不上门店、
 * 或门店城市还没对上的，单列没分到城市，不摊进各城。
 * 流水截断明说：只读前两万笔、月初流水被账本滚动淘
 * 汰、或本月有单笔金额超限读不了，合计都不完整，不
 * 冒充真记全月。 */
function _m451MonthRev(today, cityOfStore) {
  var st = _m451State();
  var journal = st && _m451IsObj(st.money) ? st.money.journal : null;
  if (!Array.isArray(journal)) return null;
  var ym = _m451Ym(today);
  var netYuan = 0, revCount = 0, entries = 0;
  var byCity = {}, unassigned = { netYuan: 0, revCount: 0, entries: 0 };
  var truncated = journal.length > 20000;
  var overLimit = false;
  var droppedDay = st && _m451IsObj(st.money)
    ? +st.money.journalDroppedDay : NaN;
  var dt = _m451DateObj(today);
  var monthStartDay = Math.round(
    (new Date(dt.getFullYear(), dt.getMonth(), 1) -
     new Date(2026, 4, 4)) / 86400000) + 1;
  var dropped = isFinite(droppedDay) && droppedDay >= monthStartDay;
  journal.slice(0, 20000).forEach(function (e) {
    if (!_m451IsObj(e) || !_m451IsObj(e.bizRef)) return;
    if (e.bizRef.type !== 'store') return;
    if (e.acct !== 'rev_store') return;
    if (typeof e.day !== 'number' || !isFinite(e.day) ||
        e.day < 1 || e.day > today || _m451Ym(e.day) !== ym) return;
    var amtC = _m451ReadNum(e.amountC, -20000000000, 20000000000);
    if (amtC == null) {
      if (typeof e.amountC === 'number' && isFinite(e.amountC) &&
          Math.abs(e.amountC) > 20000000000) overLimit = true;
      return;
    }
    if (amtC === 0) return;
    var refundWord = /(退款|退回|退货|赔付|退费|冲回|冲销|冲减|红冲)/
      .test(String(e.memo || ''));
    var signed = 0, isRev = false;
    if (amtC > 0 && !refundWord) {
      signed = Math.round(amtC / 100); isRev = true;
    } else if (amtC < 0 && refundWord) {
      signed = -Math.round(-amtC / 100);
    } else return;
    var city = cityOfStore[String(e.bizRef.id)];
    var bucket = city
      ? (byCity[city] || (byCity[city] = { netYuan: 0, revCount: 0, entries: 0 }))
      : unassigned;
    bucket.netYuan += signed; bucket.entries++;
    if (isRev) bucket.revCount++;
    netYuan += signed; entries++;
    if (isRev) revCount++;
  });
  return { netYuan: netYuan, revCount: revCount, entries: entries,
    byCity: byCity, unassigned: unassigned,
    truncated: truncated, overLimit: overLimit, dropped: dropped,
    incomplete: truncated || overLimit || dropped };
}
function _m451IncompleteTxt(rev) {
  return rev.truncated ? '本月流水太多没读完（只读了前两万笔，合计不完整）'
    : rev.overLimit ? '本月有单笔金额超限没读完（合计不完整）'
    : '本月月初流水已被账本滚动淘汰（只剩后半截，合计不完整）';
}
function _m451CityText(c) {
  return c.city + '：有档案的门店 ' + c.storesListed + ' 家（营业中 ' +
    c.storesOpen + ' 家），' +
    (c.revYuan != null
      ? '本月营收流水 ' + _m451Money(c.revYuan) + '（' + c.revCount +
        ' 笔进账，退款已经冲减）'
      : '本月营收流水暂缺（这座城还没记到流水）') + '，' +
    (c.ordersYesterday != null
      ? '昨日 ' + c.ordersYesterday + ' 单（营业中 ' + c.ordersStores + ' 家店报了单量，只算营业中店）'
      : '昨日单量暂缺（各店还没报上来）') + '，' +
    (c.ratingAvg != null
      ? '顾客评分均值 ' + c.ratingAvg + ' 分（营业中 ' + c.ratingStores + ' 家店攒下了评分，只算营业中店）'
      : '顾客评分暂缺（各店还没攒下评分）') + '。';
}
function _m451Facts() {
  var st = _m451State();
  var today = _m451Day();
  var f = { today: today, cashYuan: null, monthRevYuan: null, revCount: null,
    revIncomplete: false, revMissingWhy: '',
    storesTotal: null, storesListed: null, storesOpen: null,
    ordersYesterday: null, ordersStores: 0, ratingAvg: null, ratingStores: 0,
    cities: [], citiesOpen: 0, unassignedStores: 0,
    unassignedRevYuan: null, unassignedRevCount: 0,
    sparsest: null, densest: null, lowestRating: null, busiest: null };
  var cash = st && _m451IsObj(st.money)
    ? _m451ReadNum(st.money.cash, -1000000000000, 1000000000000) : null;
  if (cash != null) f.cashYuan = Math.round(cash);
  var rows = {};
  var cityOfStore = {};
  var list = st && _m451IsObj(st.stores) && Array.isArray(st.stores.list)
    ? st.stores.list : null;
  if (list) {
    f.storesListed = 0; f.storesOpen = 0;
    var orders = 0, ratingSum = 0;
    list.forEach(function (s) {
      if (!_m451IsObj(s) || s.id == null) return;
      f.storesListed++;
      var open = String(s.status || '') === '营业中';
      if (open) f.storesOpen++;
      var city = _m451CityOf(s);
      if (city) cityOfStore[String(s.id)] = city;
      else f.unassignedStores++;
      var row = city ? (rows[city] || (rows[city] = {
        city: city, storesListed: 0, storesOpen: 0,
        orders: 0, ordersStores: 0, ratingSum: 0, ratingStores: 0 })) : null;
      if (row) {
        row.storesListed++;
        if (open) row.storesOpen++;
      }
      /* 各城单量/评分只算已对上城市且营业中的店：城市
       * 还没对上的店单列明说、不混入各城合计，没开门
       * 的店也不算进城市经营数。 */
      var o = _m451IsObj(s.lastDay)
        ? _m451ReadNum(s.lastDay.orders, 0, 1000000) : null;
      if (row && open && o != null && o > 0) {
        orders += Math.round(o); f.ordersStores++;
        row.orders += Math.round(o); row.ordersStores++;
      }
      var r = _m451ReadNum(s.rating, 0, 5);
      if (row && open && r != null && r > 0) {
        ratingSum += r; f.ratingStores++;
        row.ratingSum += r; row.ratingStores++;
      }
    });
    if (f.ordersStores) f.ordersYesterday = orders;
    if (f.ratingStores) {
      f.ratingAvg = Math.round(ratingSum / f.ratingStores * 10) / 10;
    }
    var total = _m451ReadNum(st.stores.total, 0, 1000000);
    if (total != null && total >= f.storesListed) {
      f.storesTotal = Math.round(total);
    }
  }
  var rev = _m451MonthRev(today, cityOfStore);
  if (!rev) {
    f.revMissingWhy = '总账流水';
  } else if (!rev.entries) {
    f.revIncomplete = rev.incomplete;
    f.revMissingWhy = rev.incomplete
      ? '本月营收流水完整合计（' + _m451IncompleteTxt(rev) + '）'
      : '本月堂食营收流水';
  } else {
    f.monthRevYuan = rev.netYuan;
    f.revCount = rev.revCount;
    f.revIncomplete = rev.incomplete;
    if (rev.incomplete) {
      f.revMissingWhy = '本月堂食营收流水完整合计（' +
        _m451IncompleteTxt(rev) + '）';
    }
    if (rev.unassigned.entries) {
      f.unassignedRevYuan = rev.unassigned.netYuan;
      f.unassignedRevCount = rev.unassigned.revCount;
    }
  }
  f.cities = Object.keys(rows).sort().map(function (city) {
    var row = rows[city];
    var bucket = rev ? rev.byCity[city] : null;
    var out = {
      city: city,
      storesListed: row.storesListed, storesOpen: row.storesOpen,
      ordersYesterday: row.ordersStores ? row.orders : null,
      ordersStores: row.ordersStores,
      ratingAvg: row.ratingStores
        ? Math.round(row.ratingSum / row.ratingStores * 10) / 10 : null,
      ratingStores: row.ratingStores,
      revYuan: bucket && bucket.entries ? bucket.netYuan : null,
      revCount: bucket ? bucket.revCount : 0,
    };
    out.text = _m451CityText(out);
    f.citiesOpen++;
    /* 门店最少的已布局城市：有档案门店数最少，并列时
     * 营业中更少的先，再按城名排，认法固定不飘。 */
    if (!f.sparsest || out.storesListed < f.sparsest.storesListed ||
        (out.storesListed === f.sparsest.storesListed &&
         out.storesOpen < f.sparsest.storesOpen)) {
      f.sparsest = out;
    }
    if (!f.densest || out.storesListed > f.densest.storesListed) {
      f.densest = out;
    }
    if (out.ratingAvg != null &&
        (!f.lowestRating || out.ratingAvg < f.lowestRating.ratingAvg)) {
      f.lowestRating = out;
    }
    if (out.ordersYesterday != null &&
        (!f.busiest || out.ordersYesterday > f.busiest.ordersYesterday)) {
      f.busiest = out;
    }
    return out;
  });
  /* 分布摆法：门店多的城市排前头，少的排后头 */
  f.cities.sort(function (a, b) {
    if (b.storesListed !== a.storesListed) return b.storesListed - a.storesListed;
    return a.city < b.city ? -1 : a.city > b.city ? 1 : 0;
  });
  return f;
}
function _m451StoresTxt(f) {
  if (f.storesTotal != null) {
    var rest = f.storesTotal - f.storesListed;
    return '全国 ' + f.storesTotal + ' 家门店，有档案的 ' +
      f.storesListed + ' 家（营业中 ' + f.storesOpen + ' 家，分布在 ' +
      f.citiesOpen + ' 座城市' +
      (f.unassignedStores
        ? '，另有 ' + f.unassignedStores + ' 家城市还没对上、没分到城市' : '') +
      '）' + (rest > 0
        ? '，其余 ' + rest + ' 家还没建档案、分布暂缺，不硬塞进哪座城' : '');
  }
  if (f.storesListed != null) {
    return '有档案的门店 ' + f.storesListed + ' 家（营业中 ' +
      f.storesOpen + ' 家，分布在 ' + f.citiesOpen + ' 座城市' +
      (f.unassignedStores
        ? '，另有 ' + f.unassignedStores + ' 家城市还没对上、没分到城市' : '') +
      '），全国门店总数暂缺';
  }
  return '';
}
/* 负责人姓名读总部名册各中心 lead（「姓名 · 职务」取
 * 姓名，职务在前头的取后头），名册不在场或没记就只
 * 称职务，不编名字。 */
function _m451LeadName(role) {
  var meta = _m451Roles[role];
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
function _m451Style(role) {
  try {
    if (typeof orgExecOf === 'function') {
      var e = orgExecOf(_m451Roles[role].dept);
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
function _m451Speaker(role, f) {
  var meta = _m451Roles[role];
  var style = _m451Style(role);
  var lines = [], missing = [], stance = '保留', opinion = '';
  var storesLine = function () {
    if (f.storesTotal != null || f.storesListed != null) {
      if (f.storesTotal == null) missing.push('全国门店总数');
      if (f.unassignedStores) missing.push('城市还没对上的门店归属');
      return _m451StoresTxt(f) + '。';
    }
    missing.push('门店名单');
    return '门店名单暂缺：门店的账还没对上，各城市几家店先摆不出来。';
  };
  var distLine = function () {
    if (!f.cities.length) {
      missing.push('各城市门店分布');
      return '各城市门店分布暂缺：有档案的店还没对上城市，哪座城薄哪座城厚先看不清。';
    }
    return '各城市分布：' + f.cities.map(function (c) {
      return c.city + ' ' + c.storesListed + ' 家';
    }).join('、') + '；门店最少的是' + f.sparsest.city + '，' +
      f.sparsest.storesListed + ' 家（营业中 ' + f.sparsest.storesOpen +
      ' 家），门店最多的是' + f.densest.city + '，' +
      f.densest.storesListed + ' 家。';
  };
  if (role === 'exp') {
    lines.push(storesLine());
    lines.push(distLine());
    if (f.storesListed == null || !f.storesListed || !f.sparsest) {
      stance = '提醒';
      opinion = '门店名单或城市分布暂缺，我先把各城市名单对清楚，' +
        '哪座城薄说不准之前，踩点的决议别下太满。';
    } else if (f.citiesOpen === 1) {
      stance = '提醒';
      opinion = '有档案的店全挤在' + f.sparsest.city + '一座城，布局太集中，' +
        '这座城一有风吹草动全盘受影响；先派人把这座城的铺面摸透，' +
        '新城市开不开另开会定，别一拍脑袋铺摊子。';
    } else if (f.sparsest.storesListed <= 1) {
      stance = '提醒';
      opinion = f.sparsest.city + '只有 ' + f.sparsest.storesListed +
        ' 家店，孤零零一家撑不起一座城的招牌，' +
        '先派人去踩点看铺，人流和租金摸清楚再谈签约，' +
        '看铺不等于定下来。';
    } else {
      stance = '保留';
      opinion = '各城市都有几家店垫底，但' + f.sparsest.city + '最薄、只有 ' +
        f.sparsest.storesListed + ' 家，踩点看铺可以先去，' +
        '铺面租金和周边人流没摸清之前，签约的钱别先许出去。';
    }
  } else if (role === 'fin') {
    if (f.cashYuan != null) {
      lines.push('账上现金 ' + _m451Money(f.cashYuan) + '。');
    } else {
      missing.push('账上现金');
      lines.push('账上现金暂缺：现金账还没对上，我不敢报数。');
    }
    if (f.monthRevYuan != null) {
      lines.push('本月各店堂食营收流水 ' + _m451Money(f.monthRevYuan) +
        '（' + f.revCount + ' 笔进账，退款已经冲减' +
        (f.revIncomplete ? '；流水没读完、合计不完整，不冒充全月合计' : '') +
        '）。');
    } else {
      lines.push(f.revMissingWhy === '总账流水'
        ? '本月营收流水暂缺：总账流水还没对上，我不敢报数。'
        : '本月营收流水暂缺：总账里还没记到各店本月的堂食营收' +
          (f.revIncomplete ? '，读到的部分也没读完，不敢说全月没有' : '') + '。');
    }
    if (f.revMissingWhy) missing.push(f.revMissingWhy);
    if (f.unassignedRevYuan != null) {
      missing.push('没分到城市的营收流水归属');
      lines.push('另有 ' + _m451Money(f.unassignedRevYuan) +
        ' 本月流水对不上门店、没分到城市，我没摊进各城，先对清楚再谈扩张的钱。');
    }
    lines.push(storesLine());
    if (f.cashYuan == null || f.monthRevYuan == null) {
      stance = '提醒';
      opinion = '有几处账暂缺，我先把现金和本月流水对清楚再定扩张节奏，' +
        '不拿估的数糊弄这张桌子。';
    } else if (f.cashYuan < 0) {
      stance = '提醒';
      opinion = '账上现金已经是负数，新店的押金装修钱一分都别先许出去，' +
        '先把回款和付款排个先后。';
    } else if (f.cashYuan < f.monthRevYuan) {
      stance = '提醒';
      opinion = '账上现金 ' + _m451Money(f.cashYuan) +
        '，比本月营收流水 ' + _m451Money(f.monthRevYuan) +
        ' 还紧，踩点看铺是小钱可以花，签约装修是大钱，' +
        '节奏先放慢、逐店复核完再定。';
    } else if (f.unassignedRevYuan != null || f.revIncomplete) {
      stance = '提醒';
      opinion = '现金眼下转得开，但还有流水' +
        (f.unassignedRevYuan != null ? '没分到城市' : '没读完、合计不完整') +
        '，各城进账对齐之前，扩张的钱先留一手。';
    } else {
      stance = '保留';
      opinion = '现金和本月流水看着对得上，但本月还没走完，' +
        '新店押金装修是大钱，别照一个月流水拍死开几家，' +
        '付款也别挤在一处。';
    }
  } else {
    lines.push(storesLine());
    if (f.busiest) {
      lines.push('昨日单量最高的是' + f.busiest.city + '，' +
        f.busiest.ordersYesterday + ' 单；各城市昨日一共 ' +
        f.ordersYesterday + ' 单（营业中 ' + f.ordersStores + ' 家店报了单量，城市没对上和没开门的店不算进来）。');
    } else {
      missing.push('昨日单量');
      lines.push('昨日单量暂缺：各店昨日单量还没报上来。');
    }
    if (f.lowestRating) {
      lines.push('顾客评分最低的是' + f.lowestRating.city + '，均值 ' +
        f.lowestRating.ratingAvg + ' 分（' + f.lowestRating.ratingStores +
        ' 家营业中店攒下了评分）；各城市均值 ' + f.ratingAvg + ' 分（只算已对上城市的营业中店）。');
    } else {
      missing.push('顾客评分');
      lines.push('顾客评分暂缺：各店还没攒下评分。');
    }
    var noOrders = f.cities.filter(function (c) {
      return c.ordersYesterday == null;
    }).map(function (c) { return c.city; });
    if (noOrders.length && f.busiest) {
      missing.push(noOrders.join('、') + '昨日单量');
      lines.push(noOrders.join('、') + '昨日单量暂缺，那几座城忙不忙先看不清。');
    }
    if (f.storesListed == null || !f.storesListed) {
      stance = '提醒';
      opinion = '门店名单暂缺，我先把各店名单对清楚，' +
        '老店忙不忙、客人满不满意说不准之前，扩张决议别下太满。';
    } else if (f.lowestRating && f.lowestRating.ratingAvg < 4) {
      stance = '提醒';
      opinion = f.lowestRating.city + '评分均值只有 ' +
        f.lowestRating.ratingAvg + ' 分，老店客人意见不少，' +
        '先逐店复核单量与评分、把老店稳住，再谈开新店，' +
        '别带着差评去新城市。';
    } else if (!f.busiest || !f.lowestRating) {
      stance = '提醒';
      opinion = '昨日单量或顾客评分暂缺，老店忙不忙、客人满不满意先看不清，' +
        '我催各店把数报上来再定扩张节奏。';
    } else {
      stance = '保留';
      opinion = '老店单量和评分看着稳当，但评分均值会掩盖单店，' +
        f.lowestRating.city + '最低 ' + f.lowestRating.ratingAvg +
        ' 分还得盯着，新店一开人手抽走，高峰一松劲客人立马吃得出来。';
    }
  }
  if (style) opinion += style.step;
  return {
    role: role, title: meta.title, name: _m451LeadName(role),
    styleLabel: style ? style.label : null,
    styleNote: style
      ? '行事偏' + style.label + '，发言照这个步子来。'
      : '性格账暂缺，这回按职责发言，不编性格。',
    lines: lines, missing: missing, stance: stance, opinion: opinion,
  };
}
function _m451Step(kind, today, cash, f, st) {
  var stores = f.storesListed || 0;
  var cost = _m451Cost(kind, stores);
  var last = st && st.entries.length ? st.entries[0] : null;
  var nextDay = last ? last.day + _m451Params.coolDays : 0;
  var targetCity = kind === 'scout'
    ? (f.sparsest ? f.sparsest.city : '') : '各店';
  var why = '';
  if (!stores) {
    why = '门店名单暂缺，各城市几家店先看不清，不花这笔钱';
  } else if (kind === 'scout' && !f.sparsest) {
    why = '各城市门店分布暂缺，门店最少的已布局城市先认不出，等各店城市对上再下这条决议';
  } else if (kind === 'review' &&
      (f.ordersYesterday == null || f.ratingAvg == null)) {
    why = '昨日单量或顾客评分暂缺，各店账还没报齐，先把单量评分收齐再下这条决议';
  } else if (cash == null) {
    why = '公司现金的账还没对上，够不够付先看不了';
  } else if (cash < cost.totalYuan) {
    why = '公司现金眼下 ' + _m451Money(cash) + '，不够付这一回的 ' +
      _m451Money(cost.totalYuan);
  } else if (today < nextDay) {
    why = '上回' + _m451Date(last.day) + '刚下过决议' + last.kindName +
      '（单号 ' + last.docNo + '），' + _m451Date(nextDay) +
      '之后再下下一条';
  }
  return { kind: kind, kindName: _m451KindNames[kind],
    targetCity: targetCity,
    can: !why, why: why || (kind === 'scout'
      ? f.sparsest.city + '只有 ' + f.sparsest.storesListed +
        ' 家店，是已布局城市里门店最少的，派人去踩点看铺'
      : '昨日 ' + f.ordersYesterday + ' 单、评分 ' + f.ratingAvg +
        ' 分、账上现金 ' + _m451Money(cash) + '，逐店复核完再定扩张节奏'),
    baseYuan: cost.baseYuan, subYuan: cost.subYuan,
    totalYuan: cost.totalYuan, nextDay: nextDay || null,
    nextTxt: nextDay ? _m451Date(nextDay) : '' };
}
function _m451EntryView(e, f, today) {
  var due = today >= e.day + _m451Params.coolDays;
  var nowTxt = (f.storesListed != null
      ? '眼下有档案的门店 ' + f.storesListed + ' 家、分布在 ' +
        f.citiesOpen + ' 座城市' : '眼下门店名单暂缺') +
    (f.ordersYesterday != null ? '、昨日 ' + f.ordersYesterday + ' 单' : '、昨日单量暂缺') +
    (f.ratingAvg != null ? '、评分 ' + f.ratingAvg + ' 分' : '、评分暂缺') +
    (f.monthRevYuan != null
      ? '、本月堂食营收流水 ' + _m451Money(f.monthRevYuan)
      : '、本月营收流水暂缺') +
    (f.sparsest
      ? '、门店最少的已布局城市是' + f.sparsest.city + ' ' +
        f.sparsest.storesListed + ' 家' : '、各城市分布暂缺');
  var text = _m451Date(e.day) + '下了决议' + e.kindName + '（单号 ' +
    e.docNo + '），花了 ' + _m451Money(e.totalYuan) + '，' +
    (e.kind === 'scout' ? '去的是' + e.targetCity : '复核的是各店') +
    '；当时有档案的门店 ' +
    e.storesBefore + ' 家、' +
    (e.ordersBefore == null ? '昨日单量暂缺'
      : '昨日 ' + e.ordersBefore + ' 单') + '、' +
    (e.ratingBefore == null ? '评分暂缺'
      : '评分 ' + e.ratingBefore + ' 分') + '、' +
    (e.revBefore == null ? '本月堂食营收流水暂缺'
      : '本月堂食营收流水 ' + _m451Money(e.revBefore)) +
    '。' + nowTxt + '。' + (due
      ? '两头只摆对照，单量评分多了少了有天气、商圈人流这些缘故，不都算到这一笔头上。'
      : _m451Date(e.day + _m451Params.coolDays) + '回看当时与眼下对照。');
  return { docNo: e.docNo, kind: e.kind, kindName: e.kindName,
    targetCity: e.targetCity,
    day: e.day, dateTxt: _m451Date(e.day), totalYuan: e.totalYuan,
    storesBefore: e.storesBefore,
    ordersBefore: e.ordersBefore,
    ratingBefore: e.ratingBefore,
    revBefore: e.revBefore, due: due, text: text };
}
function _m451Review(st, f, today) {
  var history = st ? st.entries.map(function (e) {
    return _m451EntryView(e, f, today);
  }) : [];
  var bucket = function (fromDay, toDay) {
    var rows = history.filter(function (e) {
      return e.day > fromDay && e.day <= toDay;
    });
    return { count: rows.length,
      totalYuan: rows.reduce(function (n, e) { return n + e.totalYuan; }, 0) };
  };
  var recent = bucket(today - _m451Params.windowDays, today);
  var earlier = bucket(today - _m451Params.windowDays * 2,
    today - _m451Params.windowDays);
  var text = history.length
    ? '近一个月下过 ' + recent.count + ' 条决议、花了 ' +
      _m451Money(recent.totalYuan) + '；再往前一个月下过 ' +
      earlier.count + ' 条、花了 ' + _m451Money(earlier.totalYuan) +
      '。回看只摆当时与眼下对照，不都算到哪一笔头上。'
    : '还没在新店扩张评审会议下过决议；听完三位负责人发言，就亲手定一条，一个月后回看。';
  return { history: history, recent: recent, earlier: earlier, text: text };
}
function meeting451SetType(key) {
  var t = null;
  _m451Types.forEach(function (x) { if (x.key === key) t = x; });
  if (!t) {
    return _m451Reject('type', '没认出开哪类会议，先开新店扩张评审会议。');
  }
  if (!t.open) {
    return _m451Reject('type',
      t.name + '后续再开，这回先开新店扩张评审会议，' +
      '拓展、财务、运营都在桌前。');
  }
  if (t.key !== 'expand') {
    return _m451Reject('type',
      t.name + '在它自己那张卡上开，这回先开新店扩张评审会议，' +
      '各城市的分布都在桌上。');
  }
  _m451Type = t.key;
  _m451Msg = '';
  return { ok: true, type: t.key, msg: '开' + t.name + '。' };
}
function meeting451View() {
  var today = _m451Day();
  var cash = _m451Cash();
  var st = _m451Peek();
  var f = _m451Facts();
  var speakers = ['exp', 'fin', 'ops'].map(function (role) {
    return _m451Speaker(role, f);
  });
  var missing = [];
  speakers.forEach(function (s) {
    s.missing.forEach(function (m) {
      var line = s.title + '那头：' + m + '暂缺，发言里明说了，不编数。';
      if (missing.indexOf(line) < 0) missing.push(line);
    });
  });
  if (f.unassignedStores) {
    missing.push('有 ' + f.unassignedStores +
      ' 家有档案的店城市还没对上、没分到城市，先摆明了，不硬塞。');
  }
  if (f.unassignedRevYuan != null) {
    missing.push('本月有 ' + _m451Money(f.unassignedRevYuan) +
      ' 营收流水对不上门店、没分到城市，没摊进各城。');
  }
  if (f.storesTotal != null && f.storesListed != null &&
      f.storesTotal > f.storesListed) {
    missing.push('全国 ' + f.storesTotal + ' 家门店里有档案的 ' +
      f.storesListed + ' 家，其余 ' + (f.storesTotal - f.storesListed) +
      ' 家分布暂缺，不硬塞进哪座城。');
  }
  if (cash == null) {
    missing.push('公司现金的账还没对上，决议要花多少、够不够付先看不了。');
  }
  var review = _m451Review(st, f, today);
  var warns = speakers.filter(function (s) { return s.stance === '提醒'; }).length;
  var text = '新店扩张评审会议，' + _m451Date(today) +
    '，拓展总监、财务经理、运营总监都在桌前。' +
    (f.storesTotal != null
      ? '全国 ' + f.storesTotal + ' 家门店' : '门店数暂缺') +
    (f.storesListed != null
      ? '，有档案的 ' + f.storesListed + ' 家分布在 ' + f.citiesOpen + ' 座城市'
      : '') +
    (f.cashYuan != null
      ? '，账上现金 ' + _m451Money(f.cashYuan) : '，账上现金暂缺') +
    (f.monthRevYuan != null
      ? '，本月堂食营收流水 ' + _m451Money(f.monthRevYuan)
      : '，本月营收流水暂缺') +
    '。三位里 ' + warns + ' 位先提醒、' + (3 - warns) +
    ' 位留保留意见，没有一位全赞同。';
  return {
    day: today, dateTxt: _m451Date(today),
    type: _m451Type,
    types: _m451Types.map(function (t) {
      return { key: t.key, name: t.name, open: t.open, note: t.note };
    }),
    cashYuan: cash, facts: f, cities: f.cities,
    unassignedStores: f.unassignedStores,
    unassignedRevYuan: f.unassignedRevYuan,
    speakers: speakers,
    steps: { scout: _m451Step('scout', today, cash, f, st),
      review: _m451Step('review', today, cash, f, st) },
    history: review.history, review: review,
    missing: missing, text: text,
  };
}
function _m451Gate(fee, opts, what) {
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
      _m451Money(fee) + '，没确认之前一分钱不动。',
  };
}
function _m451GateRollback(opts) {
  try {
    if (typeof governanceMajorGateRollback === 'function') {
      governanceMajorGateRollback(opts);
    }
  } catch (e) {}
}
function _m451GateCommit(opts) {
  try {
    if (typeof governanceMajorGateCommit === 'function') {
      governanceMajorGateCommit(opts);
    }
  } catch (e) {}
}
/* 公司现金一处出钱：会议决议的办事费只从这里走，
 * misc 科目、挂本卡编号。付不出去整笔不动。 */
function _m451PayCompany(total, why) {
  try {
    return !!(typeof GAME !== 'undefined' && GAME.mut && GAME.mut.money &&
      typeof GAME.mut.money.spend === 'function' &&
      GAME.mut.money.spend(total, why,
        { acct: 'misc', bizRef: { type: 'meeting451', id: 'hq' },
          memo: why }));
  } catch (e) { return false; }
}
function _m451RefundCompany(total, docNo) {
  try {
    var why = '办事费退回（单号 ' + docNo + '）';
    return !!(typeof GAME !== 'undefined' && GAME.mut && GAME.mut.money &&
      typeof GAME.mut.money.earn === 'function' &&
      GAME.mut.money.earn(total, why,
        { acct: 'misc', bizRef: { type: 'meeting451', id: 'hq' },
          memo: why }));
  } catch (e) { return false; }
}
function _m451RecordAlive(docNo) {
  var st = _m451Peek();
  return !!(st && Array.isArray(st.entries) &&
    st.entries.some(function (e) { return e.docNo === docNo; }));
}
/* 当时账面的样子：暂缺保留 null，不写 0 冒充真记 */
function _m451Snap(f) {
  return {
    stores: f.storesListed == null ? null : f.storesListed,
    orders: f.ordersYesterday == null ? null : f.ordersYesterday,
    ratingTenths: f.ratingAvg != null ? Math.round(f.ratingAvg * 10) : null,
    revYuan: f.monthRevYuan == null ? null : f.monthRevYuan,
  };
}

/* ---------- 老板下达决议：派人踩点 / 逐店复核（两步确认） ---------- */
function meeting451Help(kindName, confirmed, opts) {
  opts = (opts && typeof opts === 'object' && !Array.isArray(opts)) ? opts : {};
  var kind = _m451KindId(kindName);
  if (!kind) {
    return _m451Reject('kind',
      '没认出下哪条决议，先选派人去门店最少的已布局城市踩点看铺还是逐店复核昨日单量与评分再定扩张节奏再办，钱一分没动。');
  }
  var today = _m451Day();
  var view = meeting451View();
  var step = view.steps[kind];
  if (!step.can) {
    return _m451Reject('help',
      '这一回先办不了：' + step.why + '，钱一分没动。',
      { kind: kind, totalYuan: step.totalYuan });
  }
  var f = view.facts;
  var snap = _m451Snap(f);
  var confirmKey = kind + ':' + step.totalYuan + ':' + today + ':' +
    step.targetCity + ':' +
    snap.stores + ':' + snap.orders + ':' + snap.ratingTenths + ':' +
    snap.revYuan + ':' + view.cashYuan;
  var askedKey = _m451Confirm;
  var yesKey = typeof confirmed === 'string' ? confirmed
    : confirmed === true ? askedKey : '';
  if (!yesKey || !askedKey) {
    _m451Confirm = confirmKey;
    return _m451Reject('confirm',
      '真要下这条决议吗？' + step.kindName + '。' +
      (kind === 'scout'
        ? f.sparsest.city + '只有 ' + f.sparsest.storesListed +
          ' 家店，是已布局城市里门店最少的，派人去' + step.targetCity +
          '踩点看铺，人流租金周边同行一起看，看铺不等于签约，办事底钱 '
        : '昨日 ' + f.ordersYesterday + ' 单、评分 ' + f.ratingAvg +
          ' 分、账上现金 ' + _m451Money(f.cashYuan) +
          '，运营逐店把昨日单量与评分复核一遍，扩张节奏复核完再定，办事底钱 ') +
      _m451Money(step.baseYuan) + '、跑动花费 ' +
      _m451Money(step.subYuan) + '，一共 ' +
      _m451Money(step.totalYuan) +
      '，钱从公司现金出。这一笔只记你亲手下过这条决议和当时账面的样子，' +
      '不改门店经营账，同一笔钱不算两遍。' +
      '一个月后回看当时与眼下对照。想好了再确认，什么都还没变。',
      { needConfirm: true, kind: kind,
        confirmed: confirmKey, confirmKey: confirmKey,
        totalYuan: step.totalYuan });
  }
  if (yesKey !== askedKey || yesKey !== confirmKey) {
    var askedYuan = +String(askedKey).split(':')[1];
    _m451Confirm = confirmKey;
    return _m451Reject('confirm',
      '这一回和刚才问你时对不上了：刚才一共 ' +
      _m451Money(isFinite(askedYuan) ? askedYuan : 0) + '，眼下一共 ' +
      _m451Money(step.totalYuan) +
      '，日子或账面的样子也可能变了，钱一分没动。照眼下再确认一遍，确认了才办。',
      { needConfirm: true, kind: kind,
        confirmed: confirmKey, confirmKey: confirmKey,
        askedYuan: isFinite(askedYuan) ? askedYuan : null,
        totalYuan: step.totalYuan });
  }
  var gateOpts = {
    confirm: true, founderConfirmed: opts.founderConfirmed === true,
  };
  var gate = _m451Gate(step.totalYuan, gateOpts, '这一条决议');
  if (gate) { _m451Msg = gate.msg; return gate; }
  var hadKey = _m451HasState();
  var st = _m451Ensure();
  var undoKey = function () {
    if (!hadKey) {
      try { delete GAME.state.cross.meeting451; } catch (e) {}
    }
  };
  if (!st) {
    _m451GateRollback(gateOpts);
    return _m451Reject('state', '眼下记不下这一笔，过会儿再试，钱一分没动。');
  }
  var fresh = meeting451View();
  var freshStep = fresh.steps[kind];
  var freshSnap = _m451Snap(fresh.facts);
  if (!freshStep.can || freshStep.totalYuan !== step.totalYuan ||
      freshSnap.stores !== snap.stores ||
      freshSnap.orders !== snap.orders ||
      freshSnap.ratingTenths !== snap.ratingTenths ||
      freshSnap.revYuan !== snap.revYuan ||
      freshStep.targetCity !== step.targetCity ||
      fresh.cashYuan !== view.cashYuan) {
    undoKey();
    _m451GateRollback(gateOpts);
    return _m451Reject('help',
      '眼下的账面和刚才对不上，先不办，钱一分没动。', { kind: kind });
  }
  st = _m451Ensure() || st;
  var seq = _m451NextSeq(st);
  var docNo = _m451DocPrefix[kind] + '-' + _m451Ymd(today) + '-' +
    String(seq).padStart(3, '0');
  var basis = '有档案的门店 ' + snap.stores + ' 家、' +
    (snap.orders == null ? '昨日单量暂缺'
      : '昨日 ' + snap.orders + ' 单') + '、' +
    (snap.ratingTenths == null ? '评分暂缺'
      : '评分 ' + (snap.ratingTenths / 10) + ' 分') + '、' +
    (snap.revYuan == null ? '本月堂食营收流水暂缺'
      : '本月堂食营收流水 ' + _m451Money(snap.revYuan)) +
    '；亲手下决议' + step.kindName +
    (kind === 'scout' ? '，去的是' + step.targetCity : '，复核的是各店') +
    '，底钱 ' + _m451Money(step.baseYuan) + '、跑动花费 ' +
    _m451Money(step.subYuan) + '，钱从公司现金出，不改门店经营账。';
  var why = step.kindName + ' 门店' + snap.stores +
    '家 单量' + (snap.orders == null ? '暂缺' : snap.orders) +
    ' 评分' + (snap.ratingTenths == null ? '暂缺' : snap.ratingTenths) +
    ' 营收' + (snap.revYuan == null ? '暂缺' : snap.revYuan) +
    ' 城市' + step.targetCity + '（单号 ' + docNo + '）';
  if (!_m451PayCompany(step.totalYuan, why)) {
    undoKey();
    _m451GateRollback(gateOpts);
    return _m451Reject('settle',
      '这一回的钱没能付出去，决议没下成，钱一分没动，稍后再试。',
      { kind: kind });
  }
  st.seq = Math.max(Math.min(st.seq || 0, 999999999), seq);
  st.entries.unshift({
    id: 'meeting451-' + seq, docNo: docNo, kind: kind,
    kindName: step.kindName, targetCity: step.targetCity,
    storesBefore: snap.stores,
    ordersBefore: snap.orders,
    ratingBefore: snap.ratingTenths == null ? null
      : snap.ratingTenths / 10,
    revBefore: snap.revYuan,
    baseYuan: step.baseYuan, subYuan: step.subYuan,
    totalYuan: step.totalYuan,
    day: today, basis: basis, seqNo: seq, verified: true,
  });
  var cleaned = _m451Peek();
  if (cleaned) GAME.state.cross.meeting451 = cleaned;
  if (!_m451RecordAlive(docNo)) {
    var refunded = _m451RefundCompany(step.totalYuan, docNo);
    _m451GateRollback(gateOpts);
    undoKey();
    _m451Confirm = '';
    return _m451Reject('settle',
      refunded
        ? '这一回的账没能记稳，办事费已退回公司现金，先不办，稍后再试。'
        : '这一回的账没能记稳，办事费退回也失败了，先别重复办，核对公司现金流水（单号 ' + docNo + '）再说。',
      { kind: kind });
  }
  _m451GateCommit(gateOpts);
  _m451Confirm = '';
  _m451Msg = '✓ ' + _m451Date(today) + '，下了决议' + step.kindName +
    (kind === 'scout' ? '，去的是' + step.targetCity : '') +
    '（单号 ' + docNo + '），花了 ' + _m451Money(step.totalYuan) +
    '（底钱 ' + _m451Money(step.baseYuan) + '、跑动花费 ' +
    _m451Money(step.subYuan) + '）；' +
    (snap.orders == null ? '当时昨日单量暂缺'
      : '当时昨日 ' + snap.orders + ' 单') + '、' +
    (snap.ratingTenths == null ? '评分暂缺'
      : '评分 ' + (snap.ratingTenths / 10) + ' 分') + '，' +
    _m451Date(today + _m451Params.coolDays) +
    '回看当时与眼下对照。两条决议合算隔三十天再下下一条。';
  return {
    ok: true, docNo: docNo, kind: kind, kindName: step.kindName,
    targetCity: step.targetCity,
    storesBefore: snap.stores,
    ordersBefore: snap.orders,
    ratingBefore: snap.ratingTenths == null ? null
      : snap.ratingTenths / 10,
    revBefore: snap.revYuan,
    baseYuan: step.baseYuan, subYuan: step.subYuan,
    totalYuan: step.totalYuan,
    dateTxt: _m451Date(today), basis: basis, msg: _m451Msg,
  };
}
function meeting451Act(act, arg, confirmed) {
  var kind = _m451KindId(act);
  if (kind) {
    return meeting451Help(kind,
      confirmed === true || typeof confirmed === 'string'
        ? confirmed : false,
      { founderConfirmed: !!(arg && typeof arg === 'object' &&
          arg.founderConfirmed === true) });
  }
  return { ok: false, reason: 'act', msg: '这件事先不做，会议慢慢开。' };
}

/* ---------- 卡片：新店扩张评审会议（只看不落键） ---------- */
function _m451BtnStyle(disabled, active) {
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
function _m451HeadStyle() {
  return 'margin-top:10px;font-weight:700;color:#E8C87E;overflow-wrap:anywhere';
}
function _m451SubStyle() {
  return 'opacity:.82;font-size:12px;color:#D8E2DC;overflow-wrap:anywhere';
}
function meeting451CardHTML() {
  var view = meeting451View();
  var html = '<div class="meeting451-card" style="' +
    'box-sizing:border-box;min-width:0;overflow-wrap:anywhere;' +
    'background:linear-gradient(165deg,rgba(20,36,44,.92),' +
    'rgba(24,42,50,.88) 58%,rgba(18,32,40,.92));' +
    'backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);' +
    'border:1px solid rgba(216,178,106,.45);' +
    'border-left:4px solid #C99A3C;border-radius:16px;' +
    'padding:12px;color:#F3EAD8">';
  html += '<div style="font-weight:700;font-size:15px">新店扩张评审会议</div>';
  html += '<div style="' + _m451SubStyle() + '">' +
    '三位负责人坐到一张桌前，摆门店分布与现金、提不同意见，老板当场定一条决议。' +
    '</div>';
  if (_m451Msg) {
    html += '<div role="status" style="margin:6px 0;overflow-wrap:anywhere">' +
      _m451Esc(_m451Msg) + '</div>';
  }
  html += '<div style="margin:6px 0;overflow-wrap:anywhere">' +
    _m451Esc(view.text) + '</div>';
  html += '<div style="' + _m451HeadStyle() + '">☰ 开哪类会议</div>';
  html += '<div style="display:flex;flex-wrap:wrap;min-width:0">';
  view.types.forEach(function (t) {
    html += '<button type="button" data-m451-act="type|' + t.key + '"' +
      (t.open ? '' : ' disabled') + ' style="' +
      _m451BtnStyle(!t.open, view.type === t.key) + '">' +
      _m451Esc(t.name) + (t.open ? '' : ' · 后续再开') + '</button>';
  });
  html += '</div>';
  view.types.forEach(function (t) {
    html += '<div style="' + _m451SubStyle() + ';padding:2px 0">' +
      _m451Esc(t.name + '：' + t.note) + '</div>';
  });
  html += '<div style="' + _m451HeadStyle() + '">● 各城市的分布</div>';
  view.cities.forEach(function (r) {
    html += '<div style="padding:2px 0;overflow-wrap:anywhere">' +
      _m451Esc(r.text) + '</div>';
  });
  if (view.unassignedStores) {
    html += '<div style="padding:2px 0;overflow-wrap:anywhere">' +
      '另有 ' + view.unassignedStores +
      ' 家有档案的店城市还没对上、没分到城市，先摆明了，不硬塞。' + '</div>';
  }
  html += '<div style="' + _m451HeadStyle() + '">● 三位负责人发言</div>';
  view.speakers.forEach(function (s) {
    html += '<div style="box-sizing:border-box;min-width:0;padding:5px 0;' +
      'border-top:1px solid rgba(216,178,106,.28)">';
    html += '<div style="font-weight:700;overflow-wrap:anywhere">' +
      _m451Esc(s.name + ' · ' + s.title) +
      ' <span style="' + _m451SubStyle() + '">' +
      _m451Esc(s.styleNote) + '</span></div>';
    s.lines.forEach(function (line) {
      html += '<div style="padding:2px 0;overflow-wrap:anywhere">' +
        _m451Esc(line) + '</div>';
    });
    html += '<div style="padding:2px 0;overflow-wrap:anywhere">' +
      '<b style="color:#E8C87E">' + _m451Esc(s.stance) + '：</b>' +
      _m451Esc(s.opinion) + '</div>';
    html += '</div>';
  });
  view.missing.forEach(function (m) {
    html += '<div style="' + _m451SubStyle() + ';padding:2px 0">' +
      _m451Esc(m) + '</div>';
  });
  html += '<div style="' + _m451HeadStyle() + '">¥ 老板下决议</div>';
  html += '<div style="margin:4px 0;overflow-wrap:anywhere">' +
    '钱从公司现金出；这一笔只记决议与当时账面的样子，不改门店经营账，一个月后回看对照。' +
    '</div>';
  _m451Kinds.forEach(function (kind) {
    var step = view.steps[kind];
    var confirming = _m451Confirm.indexOf(kind + ':') === 0;
    html += '<div style="display:flex;flex-wrap:wrap;min-width:0">';
    if (confirming) {
      html += '<span style="flex:1 1 220px;min-width:0;margin:4px 0;' +
        'overflow-wrap:anywhere">真要下这条决议吗？' + step.kindName +
        '，一共 ' + _m451Money(step.totalYuan) + '，钱从公司现金出。</span>';
      html += '<button type="button" data-m451-act="yes|' + kind +
        '" style="' + _m451BtnStyle(false, true) + '">¥ 就这样定</button>';
      html += '<button type="button" data-m451-act="no" style="' +
        _m451BtnStyle(false, false) + '">✦ 再想想</button>';
    } else {
      html += '<button type="button" data-m451-act="ask|' + kind + '"' +
        (step.can ? '' : ' disabled') + ' style="' +
        _m451BtnStyle(!step.can, false) + '">¥ ' + step.kindName +
        ' · ' + _m451Money(step.totalYuan) + '</button>';
    }
    html += '</div>';
    html += '<div style="' + _m451SubStyle() + ';padding:2px 0">' +
      step.kindName + '，底钱 ' + _m451Money(step.baseYuan) +
      '、跑动花费 ' + _m451Money(step.subYuan) + '；' +
      _m451Esc(step.why) + '。</div>';
  });
  html += '<div style="' + _m451HeadStyle() + '">☰ 一个月回看</div>';
  html += '<div style="margin:4px 0;overflow-wrap:anywhere">' +
    _m451Esc(view.review.text) + '</div>';
  if (view.history.length > 6) {
    html += '<div style="' + _m451SubStyle() + ';padding:2px 0">' +
      '一共下过 ' + view.history.length + ' 条决议，先摆最近 6 条，还有 ' +
      (view.history.length - 6) + ' 条更早的没摆出来。' + '</div>';
  }
  view.history.slice(0, 6).forEach(function (e) {
    html += '<div style="' + _m451SubStyle() + ';padding:2px 0">' +
      _m451Esc(e.text) + '</div>';
  });
  html += '</div>';
  return html;
}
function meeting451Bind(root, rerender) {
  if (!root || !root.querySelectorAll) return;
  var done = function (m) {
    _m451Msg = m || '';
    if (typeof rerender === 'function') rerender();
    else if (root) { root.innerHTML = meeting451CardHTML(); meeting451Bind(root); }
  };
  root.querySelectorAll('[data-m451-act]').forEach(function (b) {
    if (b._m451Bound) return; /* 同一按钮绑两次会点一次办两遍 */
    b._m451Bound = true;
    b.addEventListener('click', function () {
      var act = String(b.getAttribute('data-m451-act') || '');
      var parts = act.split('|');
      var r = null;
      if (parts[0] === 'type') {
        r = meeting451SetType(parts[1]);
      } else if (parts[0] === 'ask') {
        r = meeting451Help(parts[1]);
        if (!r || !r.needConfirm) _m451Confirm = '';
      } else if (parts[0] === 'yes') {
        r = meeting451Help(parts[1], _m451Confirm,
          { founderConfirmed: true });
        if (!r || !r.needConfirm) _m451Confirm = '';
      } else if (act === 'no') {
        _m451Confirm = '';
        done('先不定，钱还留在公司现金里，三位负责人的话先记着。');
        return;
      }
      done(r && r.msg);
    });
  });
}
function meeting451Mount(el, rerender) {
  if (!el || typeof document === 'undefined' || !document.createElement) return false;
  var card = document.createElement('div');
  card.className = 'miniCard glass';
  card.style.marginBottom = '12px';
  card.innerHTML = '<h4>新店扩张评审会议</h4><div id="meeting451CardBox"></div>';
  el.appendChild(card);
  var box = card.querySelector ? card.querySelector('#meeting451CardBox') : null;
  if (!box) return false;
  var draw = function () {
    box.innerHTML = meeting451CardHTML();
    meeting451Bind(box, typeof rerender === 'function' ? rerender : draw);
  };
  draw();
  return true;
}
/* ================= 新店扩张评审会议结束 v4.51 ================= */
