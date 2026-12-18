/* ================= 区域经营分析会议（sandbox/meeting447.js）v4.47 =================
 * 阶段五会议深化第二种（照 design-history/
 * HQ-3D-INTERACTION.md「会议室场景」，在 meeting440
 * 高管经营会议基础上开）：总部卡上摆一张「区域经营分
 * 析会议」卡，运营总监、财务经理、人力经理坐到一张桌
 * 前，按六大区（华南/华东/华北/华中/西南/西北，城市归
 * 区照区域事业部那本账）摆门店数、本月营收流水、昨日
 * 单量、顾客评分，各按职责发言提不同意见，老板亲手下
 * 达一条决议，钱真从公司现金出、留单号凭证；一个月后
 * 回看当时与眼下对照。高管经营会议已在会议室那张卡上
 * 开，部门工作会议、新店扩张评审、年度经营计划、重大
 * 经营风险讨论四类明说后续再开，不摆空壳。开局零变
 * 化：只看不落键、不改既有数值口径。
 *   ① 只读现账，暂缺明说：门店按名单上的城市归区，
 *      城市还没对上或不在六大区的店单列明说，不硬分
 *      到各区；全国门店总数与有档案门店数对不上时，
 *      差额的分布明说暂缺。本月营收流水读总账门店营
 *      收科目 rev_store 净额（退款冲减照净额，流水没
 *      读完明说不完整，读法照 meeting440），按流水挂
 *      的门店对到区域，对不上门店的流水明说明没分到
 *      区域，不摊进各区。某区还没记到流水、单量还没
 *      报上来、还没攒下评分，都明说暂缺，不写 0 冒充
 *      真记。姓名读总部名册（DEPTS 各中心 lead），读
 *      不到只称职务；行事风格读负责人那本账
 *      （orgExecOf 的保守/稳健/激进），读不到明说性格
 *      账暂缺、按职责发言，不编性格。只看不落键，不
 *      替总账和门店账落键。
 *   ② 意见由真账派生，不全赞同：某区评分低或单量暂
 *      缺运营先提醒，现金紧、流水没分到区域或没读完
 *      财务先提醒，某区编制偏小或编制没收齐人力先提
 *      醒；各区账看着好也要留保留意见（评分均值别掩
 *      盖单店、预算别照一个月流水拍死、支援别把人手
 *      抽空），账暂缺就先说把账对清楚。风格不同，同
 *      一句话的步子也不同。
 *   ③ 老板下达决议二选一：派督导去评分最低的区域盯
 *      两周，或逐区对细本月营收流水再定区域预算。先
 *      问一句确认了才真办，钱只从公司现金一处出
 *      （misc 科目、挂本卡编号）留单号，只记决议、盯
 *      的区域与当时账面的样子，不改门店经营账，同一
 *      笔钱不算两遍。决议可办只认真实账：派督导要认得
 *     出评分最低的区域，逐区对账要本月营收流水读
 *      得到，账暂缺就不花这笔钱。单号前缀 RA/RB
 *      （2026-12-19 grep 核过 sandbox 内无占用）。
 *   ④ 两条决议合算隔三十天再下下一条；账暂缺、现金
 *      不够整笔不动明说为什么；大额另过既有重大事项
 *      核对，没确认一分不动。两步确认记金额、日子、
 *      盯的区域与当时账面的样子，变价、隔日或样子变
 *      了拒绝重确认不扣款；重复点击被冷却挡下，不双
 *      扣。一个月回看只读现账对照，只看变化不归因。
 * 状态挂 GAME.state.cross.meeting447（格式仍为 1），
 * 懒建只看不落键，旧档照常打开。读档清洗白名单验
 * 真：记录须与公司流水凭证对得上才留（流水已滚动淘
 * 汰的除外），假记录抢不走凭证；entries 丢失但凭证
 * 还在时照凭证重建，冷却与单号不失效重扣；已退回的
 * 不复活。
 * 文案只写游戏世界里的事，日期年月日，按钮不小于
 * 44px。
 * 集成（集成组）：
 *   - 拼版位置：排在 meeting440.js 之后（无硬依赖，
 *     守卫 typeof；负责人行事风格在场才读）；加块同
 *     步改前一区块 end，并同步 twin 仓库 sandbox/
 *     镜像再拼版；
 *   - 总部 hq.js 加 meeting447Box 容器调
 *     meeting447Mount(容器)，卡上按钮由本文件自己绑
 *     定处理；
 *   - save.js 登记豁免一行（豁免表加 meeting447:
 *     1）与恢复一行（meeting447Restore(_saveClone(
 *     g.cross.meeting447))，旧档传 undefined 清残
 *     留）；
 *   - 旧 chain 文件排除表回补新词「派督导去评分最低
 *     的区域盯两周|逐区对细本月营收流水再定区域预
 *     算」，本卡决议流水不进旧链花费重复算（防双计
 *     词表）。
 * 函数名查重：meeting447 / _m447 前缀在 sandbox 内
 * 无重名（2026-12-19 grep 核过）。 */
var _m447Params = {
  coolDays: 30,           /* 两条决议合算隔这么久再下下一条 */
  windowDays: 30,         /* 回看对照：近一个月对再往前一个月 */
  entryCap: 60,           /* 决议记录留最近这么多笔 */
  /* 跑动花费照有档案的门店数算：派督导每家四十元、
   * 逐区对账每家二十五元，都有封顶。 */
  support: { baseYuan: 1500, perYuan: 40, capYuan: 4500 },
  budget: { baseYuan: 1000, perYuan: 25, capYuan: 3200 },
};
var _m447Kinds = ['support', 'budget'];
var _m447KindNames = { support: '派督导去评分最低的区域盯两周',
  budget: '逐区对细本月营收流水再定区域预算' };
var _m447DocPrefix = { support: 'RA', budget: 'RB' };
/* 六大区与城市归属照区域事业部那本账 */
var _m447Regions = [
  { key: 'south', name: '华南',
    cities: ['广州', '深圳', '东莞', '佛山', '珠海', '中山', '惠州', '汕头', '湛江', '海口', '三亚', '南宁', '桂林', '柳州'] },
  { key: 'east', name: '华东',
    cities: ['上海', '杭州', '南京', '苏州', '宁波', '无锡', '常州', '南通', '扬州', '徐州', '温州', '合肥', '福州', '厦门', '泉州', '济南', '青岛', '烟台', '潍坊'] },
  { key: 'north', name: '华北',
    cities: ['北京', '天津', '石家庄', '唐山', '保定', '太原', '大同', '呼和浩特', '包头'] },
  { key: 'central', name: '华中',
    cities: ['武汉', '长沙', '郑州', '洛阳', '南昌', '赣州', '襄阳', '宜昌', '岳阳'] },
  { key: 'southwest', name: '西南',
    cities: ['成都', '重庆', '昆明', '大理', '贵阳', '遵义', '绵阳'] },
  { key: 'northwest', name: '西北',
    cities: ['西安', '宝鸡', '榆林', '兰州', '天水', '银川', '西宁', '乌鲁木齐'] },
];
var _m447RegionNames = _m447Regions.map(function (r) { return r.name; });
/* 六类会议高管经营与区域经营分析已开，其余四类明说后续再开 */
var _m447Types = [
  { key: 'exec', name: '高管经营会议', open: true,
    note: '在会议室那张卡上开，财务、运营、人力各报各的账。' },
  { key: 'dept', name: '部门工作会议', open: false,
    note: '后续再开，先把区域经营分析会议开顺了。' },
  { key: 'region', name: '区域经营分析会议', open: true,
    note: '运营、财务、人力按区域摆账，老板当场定一条决议。' },
  { key: 'expand', name: '新店扩张评审', open: false,
    note: '后续再开，扩张先在高管经营会议上议。' },
  { key: 'annual', name: '年度经营计划', open: false,
    note: '后续再开，年度的账先一月一月对细了再说。' },
  { key: 'risk', name: '重大经营风险讨论', open: false,
    note: '后续再开，眼下的风险先在高管经营会议上摆出来。' },
];
var _m447Roles = {
  ops: { title: '运营总监', dept: 'ops' },
  fin: { title: '财务经理', dept: 'fin' },
  hr: { title: '人力经理', dept: 'hr' },
};
var _m447Type = 'region';  /* 眼下开的哪类会议，只记在眼前 */
var _m447Msg = '';
var _m447Confirm = '';   /* 先问一句时记下决议、金额、日子与当时样子，只记在眼前 */

/* ---------- 小工具 ---------- */
function _m447Esc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
  });
}
function _m447Num(v, lo, hi, dft) {
  var n = +v;
  if (!isFinite(n)) return dft;
  return Math.max(lo, Math.min(hi, n));
}
function _m447Day() {
  try {
    var d = +GAME.state.time.day;
    if (isFinite(d) && d >= 1 && d <= 100000) return Math.floor(d);
  } catch (e) {}
  try { return (typeof gDay !== 'undefined' && isFinite(+gDay)) ? Math.floor(+gDay) : 214; }
  catch (e) { return 214; }
}
/* 日历锚点：第 1 天 = 2026年5月4日（store.js 唯一来源） */
function _m447DateObj(day) {
  var dt = new Date(2026, 4, 4 + (Math.floor(day) - 1));
  try { if (typeof gameDate === 'function') dt = gameDate(day); } catch (e) {}
  return dt;
}
function _m447Date(day) {
  try { if (typeof fmtDate === 'function') return fmtDate(day); } catch (e) {}
  var dt = _m447DateObj(day);
  return dt.getFullYear() + '年' + (dt.getMonth() + 1) + '月' + dt.getDate() + '日';
}
function _m447Ym(day) {
  var dt = _m447DateObj(day);
  return dt.getFullYear() + '-' + String(dt.getMonth() + 1).padStart(2, '0');
}
function _m447Ymd(day) {
  var dt = _m447DateObj(day);
  return dt.getFullYear() + String(dt.getMonth() + 1).padStart(2, '0') +
    String(dt.getDate()).padStart(2, '0');
}
function _m447Money(yuan) {
  var n = Math.round(+yuan || 0);
  return (n < 0 ? '-¥' : '¥') + Math.abs(n).toLocaleString('zh-CN');
}
function _m447State() {
  try {
    return (typeof GAME !== 'undefined' && GAME && GAME.state &&
      typeof GAME.state === 'object') ? GAME.state : null;
  } catch (e) { return null; }
}
function _m447IsObj(v) { return !!v && typeof v === 'object' && !Array.isArray(v); }
function _m447ReadNum(v, lo, hi) {
  if (typeof v !== 'number' || !isFinite(v)) return null;
  if (v < lo || v > hi) return null;
  return v;
}
function _m447Cash() {
  var st = _m447State();
  var c = st && st.money ? st.money.cash : null;
  return (typeof c === 'number' && isFinite(c)) ? c : null;
}
function _m447Reject(reason, msg, extra) {
  var r = { ok: false, reason: reason, msg: msg };
  if (extra) Object.keys(extra).forEach(function (k) { r[k] = extra[k]; });
  _m447Msg = msg;
  return r;
}
function _m447KindId(v) {
  if (_m447Kinds.indexOf(v) >= 0) return v;
  var hit = null;
  _m447Kinds.forEach(function (k) {
    if (_m447KindNames[k] === v) hit = k;
  });
  return hit;
}
/* 决议花费：照有档案的门店数算跑动花费，封顶；清洗
 * 时照同一规矩重算对平。 */
function _m447Cost(kind, stores) {
  var kp = _m447Params[kind];
  var sub = kp.perYuan * Math.min(200, Math.max(0, Math.round(+stores || 0)));
  var total = Math.min(kp.capYuan, kp.baseYuan + sub);
  return { baseYuan: kp.baseYuan, subYuan: total - kp.baseYuan,
    totalYuan: total };
}
function _m447HasState() {
  try {
    return !!(typeof GAME !== 'undefined' && GAME.state && GAME.state.cross &&
      GAME.state.cross.meeting447 &&
      typeof GAME.state.cross.meeting447 === 'object' &&
      !Array.isArray(GAME.state.cross.meeting447));
  } catch (e) { return false; }
}
function _m447Blank(today) {
  return { v: 1, seq: 0, engagedDay: today, entries: [] };
}
function _m447NextSeq(st0) {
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
function _m447JournalVerified() {
  var hits = [];
  var st = _m447State();
  var journal = st && st.money ? st.money.journal : null;
  if (!Array.isArray(journal)) return hits;
  journal.forEach(function (e) {
    if (!_m447IsObj(e)) return;
    var memo = String(e.memo || '');
    var kind = memo.indexOf('派督导去评分最低的区域盯两周 ') === 0 ? 'support'
      : memo.indexOf('逐区对细本月营收流水再定区域预算 ') === 0 ? 'budget' : '';
    if (!kind) return;
    var m = /(?:RA|RB)-(\d{8})-(\d{3,9})(?!\d)/.exec(memo);
    if (!m) return;
    var hM = new RegExp('^' + _m447KindNames[kind] +
      ' 门店(\\d+)家 单量(\\d+|暂缺) 评分(\\d+|暂缺) ' +
      '营收(-?\\d+|暂缺) 区域(华南|华东|华北|华中|西南|西北|各区)' +
      '（单号 ' + m[0] + '）$').exec(memo);
    if (!hM) return;
    var biz = _m447IsObj(e.bizRef) ? e.bizRef : null;
    if (!biz || biz.type !== 'meeting447' || String(biz.id) !== 'hq') return;
    hits.push({
      docNo: m[0], kind: kind,
      day: Math.floor(_m447Num(e.day, 0, 100000, 0)),
      amountYuan: Math.round(-_m447Num(e.amountC, -10000000000000, 0, 0) / 100),
      stores: +hM[1],
      orders: hM[2] === '暂缺' ? null : +hM[2],
      ratingTenths: hM[3] === '暂缺' ? null : +hM[3],
      revYuan: hM[4] === '暂缺' ? null : +hM[4],
      targetRegion: hM[5],
    });
  });
  journal.forEach(function (e) {
    if (!_m447IsObj(e)) return;
    var rm = /^办事费退回（单号 ([A-Z]{2}-\d{8}-\d{3,9})）$/
      .exec(String(e.memo || ''));
    if (!rm) return;
    var biz = _m447IsObj(e.bizRef) ? e.bizRef : null;
    if (!biz || biz.type !== 'meeting447' || String(biz.id) !== 'hq') return;
    var amt = _m447Num(e.amountC, 0, 10000000000000, 0);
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
function _m447Clean(st) {
  if (!st || typeof st !== 'object' || Array.isArray(st)) return null;
  var today = _m447Day();
  var P = _m447Params;
  var hits = _m447JournalVerified();
  var entries = [];
  var intOf = function (v, lo, hi) {
    var n = _m447ReadNum(v, lo, hi);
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
    var cost = _m447Cost(o.kind, o.storesBefore);
    entries.push({
      id: 'meeting447-' + o.seqNo, docNo: o.docNo, kind: o.kind,
      kindName: _m447KindNames[o.kind],
      storesBefore: o.storesBefore,
      ordersBefore: o.ordersBefore,
      ratingBefore: o.ratingTenths == null ? null : o.ratingTenths / 10,
      revBefore: o.revYuan,
      baseYuan: cost.baseYuan, subYuan: cost.subYuan,
      totalYuan: cost.totalYuan,
      targetRegion: o.targetRegion,
      day: o.day, basis: String(o.basis || '').slice(0, 240),
      seqNo: o.seqNo, verified: false,
    });
  };
  (Array.isArray(st.entries) ? st.entries : []).forEach(function (o) {
    if (!_m447IsObj(o)) return;
    var kind = _m447KindId(o.kind);
    if (!kind) return;
    var stores = intOf(o.storesBefore, 0, 100000);
    var orders = intOf(o.ordersBefore, 0, 100000000);
    var rating = _m447ReadNum(o.ratingBefore, 0, 5);
    var ratingTenths = rating == null ? null : Math.round(rating * 10);
    var revYuan = intOf(o.revBefore, -100000000000, 100000000000);
    if (!snapOk(stores, orders, ratingTenths, revYuan)) return;
    var day = Math.round(_m447Num(o.day, 0, 100000, 0));
    if (!(day >= 1) || day > today) return;
    var cost = _m447Cost(kind, stores);
    if (Math.round(_m447Num(o.baseYuan, 0, 1e12, 0)) !== cost.baseYuan ||
        Math.round(_m447Num(o.subYuan, 0, 1e12, 0)) !== cost.subYuan ||
        Math.round(_m447Num(o.totalYuan, 0, 1e12, 0)) !== cost.totalYuan) return;
    var docNo = String(o.docNo || '');
    var m = new RegExp('^' + _m447DocPrefix[kind] + '-(\\d{8})-(\\d{3,9})$')
      .exec(docNo);
    if (!m || m[1] !== _m447Ymd(day) || !(+m[2] >= 1)) return;
    var target = String(o.targetRegion || '');
    if (_m447RegionNames.indexOf(target) < 0 && target !== '各区') return;
    if (kind === 'budget' && target !== '各区') return;
    if (kind === 'support' && target === '各区') return;
    pushEntry({ kind: kind, docNo: docNo, day: day, seqNo: +m[2],
      targetRegion: target,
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
    var docM = new RegExp('^' + _m447DocPrefix[h.kind] +
      '-(\\d{8})-(\\d{3,9})$').exec(h.docNo);
    if (!docM || docM[1] !== _m447Ymd(h.day) || !(+docM[2] >= 1)) return;
    if (_m447Cost(h.kind, h.stores).totalYuan !== h.amountYuan) return;
    pushEntry({ kind: h.kind, docNo: h.docNo, day: h.day, seqNo: +docM[2],
      targetRegion: h.targetRegion,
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
      h.targetRegion === e.targetRegion;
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
    var st0 = _m447State();
    var mo = st0 && _m447IsObj(st0.money) ? st0.money : null;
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
  var seq = Math.round(_m447Num(st.seq, 0, 999999999, 0));
  hits.forEach(function (h) {
    var hs = +(String(h.docNo).match(/-(\d{3,9})$/) || [])[1];
    if (hs >= 1) seq = Math.max(seq, hs);
  });
  entries.forEach(function (e) { seq = Math.max(seq, e.seqNo); });
  return {
    v: 1, seq: seq,
    engagedDay: Math.min(today,
      Math.round(_m447Num(st.engagedDay, 0, 100000, 0))),
    entries: entries,
  };
}
function _m447Peek() {
  if (!_m447HasState()) return null;
  try { return _m447Clean(GAME.state.cross.meeting447); }
  catch (e) { return null; }
}
function _m447Ensure() {
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return null;
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object' ||
      Array.isArray(GAME.state.cross)) {
    GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  if (!_m447HasState()) GAME.state.cross.meeting447 = _m447Blank(_m447Day());
  var clean = _m447Peek();
  if (clean) GAME.state.cross.meeting447 = clean;
  return clean;
}
function meeting447Restore(saved) {
  if (arguments.length === 0) return _m447Peek();
  _m447Msg = ''; _m447Confirm = '';
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return null;
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object' ||
      Array.isArray(GAME.state.cross)) {
    GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  if (saved && typeof saved === 'object' && !Array.isArray(saved)) {
    GAME.state.cross.meeting447 =
      _m447Clean(JSON.parse(JSON.stringify(saved)));
  } else {
    delete GAME.state.cross.meeting447;
  }
  return _m447Peek();
}

/* ---------- 读现账（只读，不落键、不替别家的账落键） ---------- */
function _m447RegionOfCity(city) {
  var c = String(city || '').trim().replace(/市$/, '');
  if (!c) return null;
  for (var i = 0; i < _m447Regions.length; i++) {
    if (_m447Regions[i].cities.indexOf(c) >= 0) return _m447Regions[i].key;
  }
  return null;
}
/* 本月营收流水按流水挂的门店对到区域；对不上门店、
 * 或门店城市还没对上的，单列没分到区域，不摊进各区。
 * 流水截断明说：只读前两万笔、月初流水被账本滚动淘
 * 汰、或本月有单笔金额超限读不了，合计都不完整，不
 * 冒充真记全月。 */
function _m447MonthRev(today, regionOfStore) {
  var st = _m447State();
  var journal = st && _m447IsObj(st.money) ? st.money.journal : null;
  if (!Array.isArray(journal)) return null;
  var ym = _m447Ym(today);
  var netYuan = 0, revCount = 0, entries = 0;
  var byRegion = {}, unassigned = { netYuan: 0, revCount: 0, entries: 0 };
  _m447Regions.forEach(function (r) {
    byRegion[r.key] = { netYuan: 0, revCount: 0, entries: 0 };
  });
  var truncated = journal.length > 20000;
  var overLimit = false;
  var droppedDay = st && _m447IsObj(st.money)
    ? +st.money.journalDroppedDay : NaN;
  var dt = _m447DateObj(today);
  var monthStartDay = Math.round(
    (new Date(dt.getFullYear(), dt.getMonth(), 1) -
     new Date(2026, 4, 4)) / 86400000) + 1;
  var dropped = isFinite(droppedDay) && droppedDay >= monthStartDay;
  journal.slice(0, 20000).forEach(function (e) {
    if (!_m447IsObj(e) || !_m447IsObj(e.bizRef)) return;
    if (e.bizRef.type !== 'store') return;
    if (e.acct !== 'rev_store') return;
    if (typeof e.day !== 'number' || !isFinite(e.day) ||
        e.day < 1 || e.day > today || _m447Ym(e.day) !== ym) return;
    var amtC = _m447ReadNum(e.amountC, -20000000000, 20000000000);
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
    var key = regionOfStore[String(e.bizRef.id)];
    var bucket = key && byRegion[key] ? byRegion[key] : unassigned;
    bucket.netYuan += signed; bucket.entries++;
    if (isRev) bucket.revCount++;
    netYuan += signed; entries++;
    if (isRev) revCount++;
  });
  return { netYuan: netYuan, revCount: revCount, entries: entries,
    byRegion: byRegion, unassigned: unassigned,
    truncated: truncated, overLimit: overLimit, dropped: dropped,
    incomplete: truncated || overLimit || dropped };
}
function _m447IncompleteTxt(rev) {
  return rev.truncated ? '本月流水太多没读完（只读了前两万笔，合计不完整）'
    : rev.overLimit ? '本月有单笔金额超限没读完（合计不完整）'
    : '本月月初流水已被账本滚动淘汰（只剩后半截，合计不完整）';
}
function _m447RegionText(r) {
  if (!r.storesListed) {
    return r.name + '：有档案的店还没开到这一区，门店数、本月营收流水、' +
      '昨日单量、顾客评分都暂缺，不拿别的区顶替。';
  }
  var cities = r.cities.map(function (c) {
    return c.city + ' ' + c.stores + ' 家';
  }).join('、');
  return r.name + '：有档案的门店 ' + r.storesListed + ' 家（营业中 ' +
    r.storesOpen + ' 家' + (cities ? '，' + cities : '') + '），' +
    (r.revYuan != null
      ? '本月营收流水 ' + _m447Money(r.revYuan) + '（' + r.revCount +
        ' 笔进账，退款已经冲减）'
      : '本月营收流水暂缺（这一区还没记到流水）') + '，' +
    (r.ordersYesterday != null
      ? '昨日 ' + r.ordersYesterday + ' 单（营业中 ' + r.ordersStores + ' 家店报了单量，只算营业中店）'
      : '昨日单量暂缺（各店还没报上来）') + '，' +
    (r.ratingAvg != null
      ? '顾客评分均值 ' + r.ratingAvg + ' 分（营业中 ' + r.ratingStores + ' 家店攒下了评分，只算营业中店）'
      : '顾客评分暂缺（各店还没攒下评分）') + '。';
}
function _m447Facts() {
  var st = _m447State();
  var today = _m447Day();
  var f = { today: today, cashYuan: null, monthRevYuan: null, revCount: null,
    revIncomplete: false, revMissingWhy: '',
    storesTotal: null, storesListed: null, storesOpen: null,
    ordersYesterday: null, ordersStores: 0, ratingAvg: null, ratingStores: 0,
    staffRoster: null, storeStaff: null, storeStaffStores: 0,
    regions: [], regionsOpen: 0, unassignedStores: 0,
    unassignedRevYuan: null, unassignedRevCount: 0,
    lowestRating: null, busiest: null, highestRev: null, leanestStaff: null };
  var cash = st && _m447IsObj(st.money)
    ? _m447ReadNum(st.money.cash, -1000000000000, 1000000000000) : null;
  if (cash != null) f.cashYuan = Math.round(cash);
  var rows = {};
  _m447Regions.forEach(function (r) {
    rows[r.key] = { key: r.key, name: r.name, cityMap: {},
      storesListed: 0, storesOpen: 0, orders: 0, ordersStores: 0,
      ratingSum: 0, ratingStores: 0, staffSum: 0, staffStores: 0 };
  });
  var regionOfStore = {};
  var list = st && _m447IsObj(st.stores) && Array.isArray(st.stores.list)
    ? st.stores.list : null;
  if (list) {
    f.storesListed = 0; f.storesOpen = 0;
    var orders = 0, ratingSum = 0, staffSum = 0;
    list.forEach(function (s) {
      if (!_m447IsObj(s) || s.id == null) return;
      f.storesListed++;
      var open = String(s.status || '') === '营业中';
      if (open) f.storesOpen++;
      var key = _m447RegionOfCity(s.city);
      if (key) regionOfStore[String(s.id)] = key;
      else f.unassignedStores++;
      var row = key ? rows[key] : null;
      var city = String(s.city || '').trim().replace(/市$/, '');
      if (row) {
        row.storesListed++;
        if (open) row.storesOpen++;
        if (city) row.cityMap[city] = (row.cityMap[city] || 0) + 1;
      }
      /* 各区单量/评分/编制只算已归区且营业中的店：
       * 未归区的店单列明说、不混入各区合计，没开门的
       * 店也不算进区域经营数。 */
      var o = _m447IsObj(s.lastDay)
        ? _m447ReadNum(s.lastDay.orders, 0, 1000000) : null;
      if (row && open && o != null && o > 0) {
        orders += Math.round(o); f.ordersStores++;
        row.orders += Math.round(o); row.ordersStores++;
      }
      var r = _m447ReadNum(s.rating, 0, 5);
      if (row && open && r != null && r > 0) {
        ratingSum += r; f.ratingStores++;
        row.ratingSum += r; row.ratingStores++;
      }
      var n = _m447ReadNum(s.staff, 0, 100000);
      if (row && open && n != null && n > 0) {
        staffSum += Math.round(n); f.storeStaffStores++;
        row.staffSum += Math.round(n); row.staffStores++;
      }
    });
    if (f.ordersStores) f.ordersYesterday = orders;
    if (f.ratingStores) {
      f.ratingAvg = Math.round(ratingSum / f.ratingStores * 10) / 10;
    }
    if (f.storeStaffStores) f.storeStaff = staffSum;
    var total = _m447ReadNum(st.stores.total, 0, 1000000);
    if (total != null && total >= f.storesListed) {
      f.storesTotal = Math.round(total);
    }
  }
  var rev = _m447MonthRev(today, regionOfStore);
  if (!rev) {
    f.revMissingWhy = '总账流水';
  } else if (!rev.entries) {
    f.revIncomplete = rev.incomplete;
    f.revMissingWhy = rev.incomplete
      ? '本月营收流水完整合计（' + _m447IncompleteTxt(rev) + '）'
      : '本月堂食营收流水';
  } else {
    f.monthRevYuan = rev.netYuan;
    f.revCount = rev.revCount;
    f.revIncomplete = rev.incomplete;
    if (rev.incomplete) {
      f.revMissingWhy = '本月堂食营收流水完整合计（' +
        _m447IncompleteTxt(rev) + '）';
    }
    if (rev.unassigned.entries) {
      f.unassignedRevYuan = rev.unassigned.netYuan;
      f.unassignedRevCount = rev.unassigned.revCount;
    }
  }
  f.regions = _m447Regions.map(function (meta) {
    var row = rows[meta.key];
    var bucket = rev ? rev.byRegion[meta.key] : null;
    var out = {
      key: meta.key, name: meta.name,
      cities: Object.keys(row.cityMap).sort().map(function (city) {
        return { city: city, stores: row.cityMap[city] };
      }),
      storesListed: row.storesListed, storesOpen: row.storesOpen,
      ordersYesterday: row.ordersStores ? row.orders : null,
      ordersStores: row.ordersStores,
      ratingAvg: row.ratingStores
        ? Math.round(row.ratingSum / row.ratingStores * 10) / 10 : null,
      ratingStores: row.ratingStores,
      revYuan: bucket && bucket.entries ? bucket.netYuan : null,
      revCount: bucket ? bucket.revCount : 0,
      staffSum: row.staffStores ? row.staffSum : null,
      staffStores: row.staffStores,
      avgStaff: row.staffStores
        ? Math.round(row.staffSum / row.staffStores * 10) / 10 : null,
    };
    out.text = _m447RegionText(out);
    if (out.storesListed) f.regionsOpen++;
    if (out.ratingAvg != null &&
        (!f.lowestRating || out.ratingAvg < f.lowestRating.ratingAvg)) {
      f.lowestRating = out;
    }
    if (out.ordersYesterday != null &&
        (!f.busiest || out.ordersYesterday > f.busiest.ordersYesterday)) {
      f.busiest = out;
    }
    if (out.revYuan != null &&
        (!f.highestRev || out.revYuan > f.highestRev.revYuan)) {
      f.highestRev = out;
    }
    if (out.avgStaff != null &&
        (!f.leanestStaff || out.avgStaff < f.leanestStaff.avgStaff)) {
      f.leanestStaff = out;
    }
    return out;
  });
  var roster = st && _m447IsObj(st.employees) &&
    Array.isArray(st.employees.list) ? st.employees.list : null;
  if (roster && roster.length) {
    f.staffRoster = roster.filter(function (p) {
      return _m447IsObj(p) && p.status !== '离职' && p.status !== '已离职';
    }).length;
    if (!f.staffRoster) f.staffRoster = null;
  }
  return f;
}
function _m447StoresTxt(f) {
  if (f.storesTotal != null) {
    var rest = f.storesTotal - f.storesListed;
    return '全国 ' + f.storesTotal + ' 家门店，有档案的 ' +
      f.storesListed + ' 家（营业中 ' + f.storesOpen + ' 家，分布在 ' +
      f.regionsOpen + ' 个区域' +
      (f.unassignedStores
        ? '，另有 ' + f.unassignedStores + ' 家城市还没对上、没分到区域' : '') +
      '）' + (rest > 0
        ? '，其余 ' + rest + ' 家还没建档案、分布暂缺，不硬分到各区' : '');
  }
  if (f.storesListed != null) {
    return '有档案的门店 ' + f.storesListed + ' 家（营业中 ' +
      f.storesOpen + ' 家，分布在 ' + f.regionsOpen + ' 个区域' +
      (f.unassignedStores
        ? '，另有 ' + f.unassignedStores + ' 家城市还没对上、没分到区域' : '') +
      '），全国门店总数暂缺';
  }
  return '';
}
/* 负责人姓名读总部名册各中心 lead（「姓名 · 职务」取
 * 姓名，职务在前头的取后头），名册不在场或没记就只
 * 称职务，不编名字。 */
function _m447LeadName(role) {
  var meta = _m447Roles[role];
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
function _m447Style(role) {
  try {
    if (typeof orgExecOf === 'function') {
      var e = orgExecOf(_m447Roles[role].dept);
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
function _m447Speaker(role, f) {
  var meta = _m447Roles[role];
  var style = _m447Style(role);
  var lines = [], missing = [], stance = '保留', opinion = '';
  var storesLine = function () {
    if (f.storesTotal != null || f.storesListed != null) {
      if (f.storesTotal == null) missing.push('全国门店总数');
      if (f.unassignedStores) missing.push('城市还没对上的门店归属');
      return _m447StoresTxt(f) + '。';
    }
    missing.push('门店名单');
    return '门店名单暂缺：门店的账还没对上，各区几家店先摆不出来。';
  };
  if (role === 'ops') {
    lines.push(storesLine());
    if (f.busiest) {
      lines.push('昨日单量最高的是' + f.busiest.name + '，' +
        f.busiest.ordersYesterday + ' 单；各区昨日一共 ' +
        f.ordersYesterday + ' 单（营业中 ' + f.ordersStores + ' 家店报了单量，未归区和没开门的店不算进来）。');
    } else {
      missing.push('各区昨日单量');
      lines.push('各区昨日单量暂缺：各店昨日单量还没报上来。');
    }
    if (f.lowestRating) {
      lines.push('顾客评分最低的是' + f.lowestRating.name + '，均值 ' +
        f.lowestRating.ratingAvg + ' 分（' + f.lowestRating.ratingStores +
        ' 家营业中店攒下了评分）；各区均值 ' + f.ratingAvg + ' 分（只算已归区营业中店）。');
    } else {
      missing.push('各区顾客评分');
      lines.push('各区顾客评分暂缺：各店还没攒下评分。');
    }
    var noOrders = f.regions.filter(function (r) {
      return r.storesListed && r.ordersYesterday == null;
    }).map(function (r) { return r.name; });
    if (noOrders.length) {
      missing.push(noOrders.join('、') + '昨日单量');
      lines.push(noOrders.join('、') + '昨日单量暂缺，那几区忙不忙先看不清。');
    }
    if (f.storesListed == null || !f.storesListed) {
      stance = '提醒';
      opinion = '门店名单暂缺，我先把各区名单对清楚，' +
        '哪区忙哪区闲说不准之前，决议别下太满。';
    } else if (f.lowestRating && f.lowestRating.ratingAvg < 4) {
      stance = '提醒';
      opinion = f.lowestRating.name + '评分均值只有 ' +
        f.lowestRating.ratingAvg + ' 分，客人意见不少，' +
        '先派督导去那一区盯两周，出餐和服务一起看，别等差评攒满了再动。';
    } else if (!f.busiest || !f.lowestRating) {
      stance = '提醒';
      opinion = '各区单量或评分暂缺，哪区忙、客人满不满意先看不清，' +
        '我催各店把数报上来再下决议。';
    } else {
      stance = '保留';
      opinion = '各区单量和评分看着稳当，但评分均值会掩盖单店，' +
        f.lowestRating.name + '最低 ' + f.lowestRating.ratingAvg +
        ' 分还得盯着，高峰一松劲客人立马吃得出来。';
    }
  } else if (role === 'fin') {
    if (f.cashYuan != null) {
      lines.push('账上现金 ' + _m447Money(f.cashYuan) + '。');
    } else {
      missing.push('账上现金');
      lines.push('账上现金暂缺：现金账还没对上，我不敢报数。');
    }
    if (f.monthRevYuan != null) {
      lines.push('本月各店堂食营收流水 ' + _m447Money(f.monthRevYuan) +
        '（' + f.revCount + ' 笔进账，退款已经冲减' +
        (f.revIncomplete ? '；流水没读完、合计不完整，不冒充全月合计' : '') +
        '）' + (f.highestRev
          ? '，其中' + f.highestRev.name + '最高，' +
            _m447Money(f.highestRev.revYuan)
          : '') + '。');
    } else {
      lines.push(f.revMissingWhy === '总账流水'
        ? '本月各区营收流水暂缺：总账流水还没对上，我不敢报数。'
        : '本月各区营收流水暂缺：总账里还没记到各店本月的堂食营收' +
          (f.revIncomplete ? '，读到的部分也没读完，不敢说全月没有' : '') + '。');
    }
    if (f.revMissingWhy) missing.push(f.revMissingWhy);
    if (f.unassignedRevYuan != null) {
      missing.push('没分到区域的营收流水归属');
      lines.push('另有 ' + _m447Money(f.unassignedRevYuan) +
        ' 本月流水对不上门店、没分到区域，我没摊进各区，先对清楚再定预算。');
    }
    var noRev = f.regions.filter(function (r) {
      return r.storesListed && r.revYuan == null;
    }).map(function (r) { return r.name; });
    if (noRev.length && f.monthRevYuan != null) {
      missing.push(noRev.join('、') + '本月营收流水');
      lines.push(noRev.join('、') + '本月营收流水暂缺，那几区这个月进账多少先看不清。');
    }
    lines.push(storesLine());
    if (f.cashYuan == null || f.monthRevYuan == null) {
      stance = '提醒';
      opinion = '有几处账暂缺，我先把各区流水对清楚再定区域预算，' +
        '不拿估的数糊弄这张桌子。';
    } else if (f.cashYuan < 0) {
      stance = '提醒';
      opinion = '账上现金已经是负数，各区预算先把回款和付款排个先后，' +
        '扩张的钱一分都别先许出去。';
    } else if (f.cashYuan < f.monthRevYuan) {
      stance = '提醒';
      opinion = '账上现金 ' + _m447Money(f.cashYuan) +
        '，比本月营收流水 ' + _m447Money(f.monthRevYuan) +
        ' 还紧，各区付款别都挤在一处，区域预算逐区对细了再定。';
    } else if (f.unassignedRevYuan != null || f.revIncomplete) {
      stance = '提醒';
      opinion = '现金眼下转得开，但还有流水' +
        (f.unassignedRevYuan != null ? '没分到区域' : '没读完、合计不完整') +
        '，各区数对齐之前，预算先留一手。';
    } else {
      stance = '保留';
      opinion = '现金和各区流水看着对得上，但本月还没走完，' +
        '区域预算别照一个月流水拍死，付款也别挤在一处。';
    }
  } else {
    if (f.staffRoster != null) {
      lines.push('员工名册在职 ' + f.staffRoster + ' 人。');
    } else {
      missing.push('员工名册');
      lines.push('员工名册暂缺：名册还没对上，我不敢报人数。');
    }
    if (f.leanestStaff) {
      /* 名单上记的是各店编制，不是实际在岗店员人数 */
      lines.push('编制最紧的是' + f.leanestStaff.name + '，报了编制的店平均每家约 ' +
        f.leanestStaff.avgStaff + ' 人（' + f.leanestStaff.staffStores +
        ' 家营业中店报了编制）；各区编制合计 ' + f.storeStaff + ' 人（只算已归区营业中店）。');
    } else {
      missing.push('各区门店编制');
      lines.push('各区门店编制暂缺：名单上没记各店编制几人。');
    }
    var noStaff = f.regions.filter(function (r) {
      return r.storesListed && r.staffSum == null;
    }).map(function (r) { return r.name; });
    if (noStaff.length && f.leanestStaff) {
      missing.push(noStaff.join('、') + '门店编制');
      lines.push(noStaff.join('、') + '门店编制暂缺，那几区人手够不够先看不清。');
    }
    lines.push(storesLine());
    if (f.staffRoster == null && f.storeStaff == null) {
      stance = '提醒';
      opinion = '名册和各区编制都暂缺，我先把人数对清楚，' +
        '哪区缺人说不准之前，支援的决议别下太满。';
    } else if (f.leanestStaff && f.leanestStaff.avgStaff < 8) {
      stance = '提醒';
      opinion = f.leanestStaff.name + '平均每家编制约 ' +
        f.leanestStaff.avgStaff + ' 人，人手偏紧，高峰容易排队；' +
        '督导去盯之前先把缺人的店排个先后，补人比催出餐要紧。';
    } else if (!f.leanestStaff) {
      stance = '保留';
      opinion = '在职人数报得上来，但各区编制还没收齐，' +
        '平均数出来之前，招人的先后先别拍死。';
    } else {
      stance = '保留';
      opinion = '各区编制大体转得开，但' + f.leanestStaff.name +
        '最紧、缺人的店和离职的动静还得盯着，' +
        '支援别把那一区的人手抽空。';
    }
  }
  if (style) opinion += style.step;
  return {
    role: role, title: meta.title, name: _m447LeadName(role),
    styleLabel: style ? style.label : null,
    styleNote: style
      ? '行事偏' + style.label + '，发言照这个步子来。'
      : '性格账暂缺，这回按职责发言，不编性格。',
    lines: lines, missing: missing, stance: stance, opinion: opinion,
  };
}
function _m447Step(kind, today, cash, f, st) {
  var stores = f.storesListed || 0;
  var cost = _m447Cost(kind, stores);
  var last = st && st.entries.length ? st.entries[0] : null;
  var nextDay = last ? last.day + _m447Params.coolDays : 0;
  var targetRegion = kind === 'support'
    ? (f.lowestRating ? f.lowestRating.name : '') : '各区';
  var why = '';
  if (!stores) {
    why = '门店名单暂缺，各区几家店先看不清，不花这笔钱';
  } else if (kind === 'support' && !f.lowestRating) {
    why = '各区顾客评分暂缺，评分最低的是哪一区先认不出，等评分攒下来再下这条决议';
  } else if (kind === 'budget' && f.monthRevYuan == null) {
    why = '本月营收流水暂缺，各区账还没对上，先把流水收齐再下这条决议';
  } else if (cash == null) {
    why = '公司现金的账还没对上，够不够付先看不了';
  } else if (cash < cost.totalYuan) {
    why = '公司现金眼下 ' + _m447Money(cash) + '，不够付这一回的 ' +
      _m447Money(cost.totalYuan);
  } else if (today < nextDay) {
    why = '上回' + _m447Date(last.day) + '刚下过决议' + last.kindName +
      '（单号 ' + last.docNo + '），' + _m447Date(nextDay) +
      '之后再下下一条';
  }
  return { kind: kind, kindName: _m447KindNames[kind],
    targetRegion: targetRegion,
    can: !why, why: why || (kind === 'support'
      ? f.lowestRating.name + '评分均值 ' + f.lowestRating.ratingAvg +
        ' 分是各区最低，派督导去那一区盯两周'
      : '本月堂食营收流水 ' + _m447Money(f.monthRevYuan) +
        '、账上现金 ' + _m447Money(cash) + '，逐区对细了再定区域预算'),
    baseYuan: cost.baseYuan, subYuan: cost.subYuan,
    totalYuan: cost.totalYuan, nextDay: nextDay || null,
    nextTxt: nextDay ? _m447Date(nextDay) : '' };
}
function _m447EntryView(e, f, today) {
  var due = today >= e.day + _m447Params.coolDays;
  var nowTxt = (f.storesListed != null
      ? '眼下有档案的门店 ' + f.storesListed + ' 家、分布在 ' +
        f.regionsOpen + ' 个区域' : '眼下门店名单暂缺') +
    (f.ordersYesterday != null ? '、昨日 ' + f.ordersYesterday + ' 单' : '、昨日单量暂缺') +
    (f.ratingAvg != null ? '、评分 ' + f.ratingAvg + ' 分' : '、评分暂缺') +
    (f.monthRevYuan != null
      ? '、本月堂食营收流水 ' + _m447Money(f.monthRevYuan)
      : '、本月营收流水暂缺') +
    (f.lowestRating
      ? '、评分最低的是' + f.lowestRating.name + ' ' +
        f.lowestRating.ratingAvg + ' 分' : '、各区评分暂缺');
  var text = _m447Date(e.day) + '下了决议' + e.kindName + '（单号 ' +
    e.docNo + '），花了 ' + _m447Money(e.totalYuan) + '，' +
    (e.kind === 'support' ? '盯的是' + e.targetRegion : '对的是各区') +
    '；当时有档案的门店 ' +
    e.storesBefore + ' 家、' +
    (e.ordersBefore == null ? '昨日单量暂缺'
      : '昨日 ' + e.ordersBefore + ' 单') + '、' +
    (e.ratingBefore == null ? '评分暂缺'
      : '评分 ' + e.ratingBefore + ' 分') + '、' +
    (e.revBefore == null ? '本月堂食营收流水暂缺'
      : '本月堂食营收流水 ' + _m447Money(e.revBefore)) +
    '。' + nowTxt + '。' + (due
      ? '两头只摆对照，单量评分多了少了有天气、商圈人流这些缘故，不都算到这一笔头上。'
      : _m447Date(e.day + _m447Params.coolDays) + '回看当时与眼下对照。');
  return { docNo: e.docNo, kind: e.kind, kindName: e.kindName,
    targetRegion: e.targetRegion,
    day: e.day, dateTxt: _m447Date(e.day), totalYuan: e.totalYuan,
    storesBefore: e.storesBefore,
    ordersBefore: e.ordersBefore,
    ratingBefore: e.ratingBefore,
    revBefore: e.revBefore, due: due, text: text };
}
function _m447Review(st, f, today) {
  var history = st ? st.entries.map(function (e) {
    return _m447EntryView(e, f, today);
  }) : [];
  var bucket = function (fromDay, toDay) {
    var rows = history.filter(function (e) {
      return e.day > fromDay && e.day <= toDay;
    });
    return { count: rows.length,
      totalYuan: rows.reduce(function (n, e) { return n + e.totalYuan; }, 0) };
  };
  var recent = bucket(today - _m447Params.windowDays, today);
  var earlier = bucket(today - _m447Params.windowDays * 2,
    today - _m447Params.windowDays);
  var text = history.length
    ? '近一个月下过 ' + recent.count + ' 条决议、花了 ' +
      _m447Money(recent.totalYuan) + '；再往前一个月下过 ' +
      earlier.count + ' 条、花了 ' + _m447Money(earlier.totalYuan) +
      '。回看只摆当时与眼下对照，不都算到哪一笔头上。'
    : '还没在区域经营分析会议下过决议；听完三位负责人发言，就亲手定一条，一个月后回看。';
  return { history: history, recent: recent, earlier: earlier, text: text };
}
function meeting447SetType(key) {
  var t = null;
  _m447Types.forEach(function (x) { if (x.key === key) t = x; });
  if (!t) {
    return _m447Reject('type', '没认出开哪类会议，先开区域经营分析会议。');
  }
  if (!t.open) {
    return _m447Reject('type',
      t.name + '后续再开，这回先开区域经营分析会议，' +
      '运营、财务、人力都在桌前。');
  }
  if (t.key !== 'region') {
    return _m447Reject('type',
      t.name + '在会议室那张卡上开，这回先开区域经营分析会议，' +
      '各区的账都在桌上。');
  }
  _m447Type = t.key;
  _m447Msg = '';
  return { ok: true, type: t.key, msg: '开' + t.name + '。' };
}
function meeting447View() {
  var today = _m447Day();
  var cash = _m447Cash();
  var st = _m447Peek();
  var f = _m447Facts();
  var speakers = ['ops', 'fin', 'hr'].map(function (role) {
    return _m447Speaker(role, f);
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
      ' 家有档案的店城市还没对上、没分到区域，先摆明了，不硬分。');
  }
  if (f.unassignedRevYuan != null) {
    missing.push('本月有 ' + _m447Money(f.unassignedRevYuan) +
      ' 营收流水对不上门店、没分到区域，没摊进各区。');
  }
  if (f.storesTotal != null && f.storesListed != null &&
      f.storesTotal > f.storesListed) {
    missing.push('全国 ' + f.storesTotal + ' 家门店里有档案的 ' +
      f.storesListed + ' 家，其余 ' + (f.storesTotal - f.storesListed) +
      ' 家分布暂缺，不硬分到各区。');
  }
  if (cash == null) {
    missing.push('公司现金的账还没对上，决议要花多少、够不够付先看不了。');
  }
  var review = _m447Review(st, f, today);
  var warns = speakers.filter(function (s) { return s.stance === '提醒'; }).length;
  var text = '区域经营分析会议，' + _m447Date(today) +
    '，运营总监、财务经理、人力经理都在桌前。' +
    (f.storesTotal != null
      ? '全国 ' + f.storesTotal + ' 家门店' : '门店数暂缺') +
    (f.storesListed != null
      ? '，有档案的 ' + f.storesListed + ' 家分布在 ' + f.regionsOpen + ' 个区域'
      : '') +
    (f.cashYuan != null
      ? '，账上现金 ' + _m447Money(f.cashYuan) : '，账上现金暂缺') +
    (f.monthRevYuan != null
      ? '，本月堂食营收流水 ' + _m447Money(f.monthRevYuan)
      : '，本月营收流水暂缺') +
    '。三位里 ' + warns + ' 位先提醒、' + (3 - warns) +
    ' 位留保留意见，没有一位全赞同。';
  return {
    day: today, dateTxt: _m447Date(today),
    type: _m447Type,
    types: _m447Types.map(function (t) {
      return { key: t.key, name: t.name, open: t.open, note: t.note };
    }),
    cashYuan: cash, facts: f, regions: f.regions,
    unassignedStores: f.unassignedStores,
    unassignedRevYuan: f.unassignedRevYuan,
    speakers: speakers,
    steps: { support: _m447Step('support', today, cash, f, st),
      budget: _m447Step('budget', today, cash, f, st) },
    history: review.history, review: review,
    missing: missing, text: text,
  };
}
function _m447Gate(fee, opts, what) {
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
      _m447Money(fee) + '，没确认之前一分钱不动。',
  };
}
function _m447GateRollback(opts) {
  try {
    if (typeof governanceMajorGateRollback === 'function') {
      governanceMajorGateRollback(opts);
    }
  } catch (e) {}
}
function _m447GateCommit(opts) {
  try {
    if (typeof governanceMajorGateCommit === 'function') {
      governanceMajorGateCommit(opts);
    }
  } catch (e) {}
}
/* 公司现金一处出钱：会议决议的办事费只从这里走，
 * misc 科目、挂本卡编号。付不出去整笔不动。 */
function _m447PayCompany(total, why) {
  try {
    return !!(typeof GAME !== 'undefined' && GAME.mut && GAME.mut.money &&
      typeof GAME.mut.money.spend === 'function' &&
      GAME.mut.money.spend(total, why,
        { acct: 'misc', bizRef: { type: 'meeting447', id: 'hq' },
          memo: why }));
  } catch (e) { return false; }
}
function _m447RefundCompany(total, docNo) {
  try {
    var why = '办事费退回（单号 ' + docNo + '）';
    return !!(typeof GAME !== 'undefined' && GAME.mut && GAME.mut.money &&
      typeof GAME.mut.money.earn === 'function' &&
      GAME.mut.money.earn(total, why,
        { acct: 'misc', bizRef: { type: 'meeting447', id: 'hq' },
          memo: why }));
  } catch (e) { return false; }
}
function _m447RecordAlive(docNo) {
  var st = _m447Peek();
  return !!(st && Array.isArray(st.entries) &&
    st.entries.some(function (e) { return e.docNo === docNo; }));
}
/* 当时账面的样子：暂缺保留 null，不写 0 冒充真记 */
function _m447Snap(f) {
  return {
    stores: f.storesListed == null ? null : f.storesListed,
    orders: f.ordersYesterday == null ? null : f.ordersYesterday,
    ratingTenths: f.ratingAvg != null ? Math.round(f.ratingAvg * 10) : null,
    revYuan: f.monthRevYuan == null ? null : f.monthRevYuan,
  };
}

/* ---------- 老板下达决议：派督导 / 逐区对账（两步确认） ---------- */
function meeting447Help(kindName, confirmed, opts) {
  opts = (opts && typeof opts === 'object' && !Array.isArray(opts)) ? opts : {};
  var kind = _m447KindId(kindName);
  if (!kind) {
    return _m447Reject('kind',
      '没认出下哪条决议，先选派督导去评分最低的区域盯两周还是逐区对细本月营收流水再定区域预算再办，钱一分没动。');
  }
  var today = _m447Day();
  var view = meeting447View();
  var step = view.steps[kind];
  if (!step.can) {
    return _m447Reject('help',
      '这一回先办不了：' + step.why + '，钱一分没动。',
      { kind: kind, totalYuan: step.totalYuan });
  }
  var f = view.facts;
  var snap = _m447Snap(f);
  var confirmKey = kind + ':' + step.totalYuan + ':' + today + ':' +
    step.targetRegion + ':' +
    snap.stores + ':' + snap.orders + ':' + snap.ratingTenths + ':' +
    snap.revYuan + ':' + view.cashYuan;
  var askedKey = _m447Confirm;
  var yesKey = typeof confirmed === 'string' ? confirmed
    : confirmed === true ? askedKey : '';
  if (!yesKey || !askedKey) {
    _m447Confirm = confirmKey;
    return _m447Reject('confirm',
      '真要下这条决议吗？' + step.kindName + '。' +
      (kind === 'support'
        ? f.lowestRating.name + '评分均值 ' + f.lowestRating.ratingAvg +
          ' 分是各区最低，派督导去' + step.targetRegion +
          '盯两周，出餐和服务一起看，办事底钱 '
        : '本月堂食营收流水 ' + _m447Money(f.monthRevYuan) +
          '、账上现金 ' + _m447Money(f.cashYuan) +
          '，财务逐区把本月流水对细了，区域预算对完再定，办事底钱 ') +
      _m447Money(step.baseYuan) + '、跑动花费 ' +
      _m447Money(step.subYuan) + '，一共 ' +
      _m447Money(step.totalYuan) +
      '，钱从公司现金出。这一笔只记你亲手下过这条决议和当时账面的样子，' +
      '不改门店经营账，同一笔钱不算两遍。' +
      '一个月后回看当时与眼下对照。想好了再确认，什么都还没变。',
      { needConfirm: true, kind: kind,
        confirmed: confirmKey, confirmKey: confirmKey,
        totalYuan: step.totalYuan });
  }
  if (yesKey !== askedKey || yesKey !== confirmKey) {
    var askedYuan = +String(askedKey).split(':')[1];
    _m447Confirm = confirmKey;
    return _m447Reject('confirm',
      '这一回和刚才问你时对不上了：刚才一共 ' +
      _m447Money(isFinite(askedYuan) ? askedYuan : 0) + '，眼下一共 ' +
      _m447Money(step.totalYuan) +
      '，日子或账面的样子也可能变了，钱一分没动。照眼下再确认一遍，确认了才办。',
      { needConfirm: true, kind: kind,
        confirmed: confirmKey, confirmKey: confirmKey,
        askedYuan: isFinite(askedYuan) ? askedYuan : null,
        totalYuan: step.totalYuan });
  }
  var gateOpts = {
    confirm: true, founderConfirmed: opts.founderConfirmed === true,
  };
  var gate = _m447Gate(step.totalYuan, gateOpts, '这一条决议');
  if (gate) { _m447Msg = gate.msg; return gate; }
  var hadKey = _m447HasState();
  var st = _m447Ensure();
  var undoKey = function () {
    if (!hadKey) {
      try { delete GAME.state.cross.meeting447; } catch (e) {}
    }
  };
  if (!st) {
    _m447GateRollback(gateOpts);
    return _m447Reject('state', '眼下记不下这一笔，过会儿再试，钱一分没动。');
  }
  var fresh = meeting447View();
  var freshStep = fresh.steps[kind];
  var freshSnap = _m447Snap(fresh.facts);
  if (!freshStep.can || freshStep.totalYuan !== step.totalYuan ||
      freshSnap.stores !== snap.stores ||
      freshSnap.orders !== snap.orders ||
      freshSnap.ratingTenths !== snap.ratingTenths ||
      freshSnap.revYuan !== snap.revYuan ||
      freshStep.targetRegion !== step.targetRegion ||
      fresh.cashYuan !== view.cashYuan) {
    undoKey();
    _m447GateRollback(gateOpts);
    return _m447Reject('help',
      '眼下的账面和刚才对不上，先不办，钱一分没动。', { kind: kind });
  }
  st = _m447Ensure() || st;
  var seq = _m447NextSeq(st);
  var docNo = _m447DocPrefix[kind] + '-' + _m447Ymd(today) + '-' +
    String(seq).padStart(3, '0');
  var basis = '有档案的门店 ' + snap.stores + ' 家、' +
    (snap.orders == null ? '昨日单量暂缺'
      : '昨日 ' + snap.orders + ' 单') + '、' +
    (snap.ratingTenths == null ? '评分暂缺'
      : '评分 ' + (snap.ratingTenths / 10) + ' 分') + '、' +
    (snap.revYuan == null ? '本月堂食营收流水暂缺'
      : '本月堂食营收流水 ' + _m447Money(snap.revYuan)) +
    '；亲手下决议' + step.kindName +
    (kind === 'support' ? '，盯的是' + step.targetRegion : '，对的是各区') +
    '，底钱 ' + _m447Money(step.baseYuan) + '、跑动花费 ' +
    _m447Money(step.subYuan) + '，钱从公司现金出，不改门店经营账。';
  var why = step.kindName + ' 门店' + snap.stores +
    '家 单量' + (snap.orders == null ? '暂缺' : snap.orders) +
    ' 评分' + (snap.ratingTenths == null ? '暂缺' : snap.ratingTenths) +
    ' 营收' + (snap.revYuan == null ? '暂缺' : snap.revYuan) +
    ' 区域' + step.targetRegion + '（单号 ' + docNo + '）';
  if (!_m447PayCompany(step.totalYuan, why)) {
    undoKey();
    _m447GateRollback(gateOpts);
    return _m447Reject('settle',
      '这一回的钱没能付出去，决议没下成，钱一分没动，稍后再试。',
      { kind: kind });
  }
  st.seq = Math.max(Math.min(st.seq || 0, 999999999), seq);
  st.entries.unshift({
    id: 'meeting447-' + seq, docNo: docNo, kind: kind,
    kindName: step.kindName, targetRegion: step.targetRegion,
    storesBefore: snap.stores,
    ordersBefore: snap.orders,
    ratingBefore: snap.ratingTenths == null ? null
      : snap.ratingTenths / 10,
    revBefore: snap.revYuan,
    baseYuan: step.baseYuan, subYuan: step.subYuan,
    totalYuan: step.totalYuan,
    day: today, basis: basis, seqNo: seq, verified: true,
  });
  var cleaned = _m447Peek();
  if (cleaned) GAME.state.cross.meeting447 = cleaned;
  if (!_m447RecordAlive(docNo)) {
    var refunded = _m447RefundCompany(step.totalYuan, docNo);
    _m447GateRollback(gateOpts);
    undoKey();
    _m447Confirm = '';
    return _m447Reject('settle',
      refunded
        ? '这一回的账没能记稳，办事费已退回公司现金，先不办，稍后再试。'
        : '这一回的账没能记稳，办事费退回也失败了，先别重复办，核对公司现金流水（单号 ' + docNo + '）再说。',
      { kind: kind });
  }
  _m447GateCommit(gateOpts);
  _m447Confirm = '';
  _m447Msg = '✓ ' + _m447Date(today) + '，下了决议' + step.kindName +
    (kind === 'support' ? '，盯的是' + step.targetRegion : '') +
    '（单号 ' + docNo + '），花了 ' + _m447Money(step.totalYuan) +
    '（底钱 ' + _m447Money(step.baseYuan) + '、跑动花费 ' +
    _m447Money(step.subYuan) + '）；' +
    (snap.orders == null ? '当时昨日单量暂缺'
      : '当时昨日 ' + snap.orders + ' 单') + '、' +
    (snap.ratingTenths == null ? '评分暂缺'
      : '评分 ' + (snap.ratingTenths / 10) + ' 分') + '，' +
    _m447Date(today + _m447Params.coolDays) +
    '回看当时与眼下对照。两条决议合算隔三十天再下下一条。';
  return {
    ok: true, docNo: docNo, kind: kind, kindName: step.kindName,
    targetRegion: step.targetRegion,
    storesBefore: snap.stores,
    ordersBefore: snap.orders,
    ratingBefore: snap.ratingTenths == null ? null
      : snap.ratingTenths / 10,
    revBefore: snap.revYuan,
    baseYuan: step.baseYuan, subYuan: step.subYuan,
    totalYuan: step.totalYuan,
    dateTxt: _m447Date(today), basis: basis, msg: _m447Msg,
  };
}
function meeting447Act(act, arg, confirmed) {
  var kind = _m447KindId(act);
  if (kind) {
    return meeting447Help(kind,
      confirmed === true || typeof confirmed === 'string'
        ? confirmed : false,
      { founderConfirmed: !!(arg && typeof arg === 'object' &&
          arg.founderConfirmed === true) });
  }
  return { ok: false, reason: 'act', msg: '这件事先不做，会议慢慢开。' };
}

/* ---------- 卡片：区域经营分析会议（只看不落键） ---------- */
function _m447BtnStyle(disabled, active) {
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
function _m447HeadStyle() {
  return 'margin-top:10px;font-weight:700;color:#E8C87E;overflow-wrap:anywhere';
}
function _m447SubStyle() {
  return 'opacity:.82;font-size:12px;color:#D8E2DC;overflow-wrap:anywhere';
}
function meeting447CardHTML() {
  var view = meeting447View();
  var html = '<div class="meeting447-card" style="' +
    'box-sizing:border-box;min-width:0;overflow-wrap:anywhere;' +
    'background:linear-gradient(165deg,rgba(20,36,44,.92),' +
    'rgba(24,42,50,.88) 58%,rgba(18,32,40,.92));' +
    'backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);' +
    'border:1px solid rgba(216,178,106,.45);' +
    'border-left:4px solid #C99A3C;border-radius:16px;' +
    'padding:12px;color:#F3EAD8">';
  html += '<div style="font-weight:700;font-size:15px">区域经营分析会议</div>';
  html += '<div style="' + _m447SubStyle() + '">' +
    '三位负责人坐到一张桌前，按区域摆账、提不同意见，老板当场定一条决议。' +
    '</div>';
  if (_m447Msg) {
    html += '<div role="status" style="margin:6px 0;overflow-wrap:anywhere">' +
      _m447Esc(_m447Msg) + '</div>';
  }
  html += '<div style="margin:6px 0;overflow-wrap:anywhere">' +
    _m447Esc(view.text) + '</div>';
  html += '<div style="' + _m447HeadStyle() + '">☰ 开哪类会议</div>';
  html += '<div style="display:flex;flex-wrap:wrap;min-width:0">';
  view.types.forEach(function (t) {
    html += '<button type="button" data-m447-act="type|' + t.key + '"' +
      (t.open ? '' : ' disabled') + ' style="' +
      _m447BtnStyle(!t.open, view.type === t.key) + '">' +
      _m447Esc(t.name) + (t.open ? '' : ' · 后续再开') + '</button>';
  });
  html += '</div>';
  view.types.forEach(function (t) {
    html += '<div style="' + _m447SubStyle() + ';padding:2px 0">' +
      _m447Esc(t.name + '：' + t.note) + '</div>';
  });
  html += '<div style="' + _m447HeadStyle() + '">● 各区域的账</div>';
  view.regions.forEach(function (r) {
    html += '<div style="padding:2px 0;overflow-wrap:anywhere">' +
      _m447Esc(r.text) + '</div>';
  });
  if (view.unassignedStores) {
    html += '<div style="padding:2px 0;overflow-wrap:anywhere">' +
      '另有 ' + view.unassignedStores +
      ' 家有档案的店城市还没对上、没分到区域，先摆明了，不硬分。' + '</div>';
  }
  html += '<div style="' + _m447HeadStyle() + '">● 三位负责人发言</div>';
  view.speakers.forEach(function (s) {
    html += '<div style="box-sizing:border-box;min-width:0;padding:5px 0;' +
      'border-top:1px solid rgba(216,178,106,.28)">';
    html += '<div style="font-weight:700;overflow-wrap:anywhere">' +
      _m447Esc(s.name + ' · ' + s.title) +
      ' <span style="' + _m447SubStyle() + '">' +
      _m447Esc(s.styleNote) + '</span></div>';
    s.lines.forEach(function (line) {
      html += '<div style="padding:2px 0;overflow-wrap:anywhere">' +
        _m447Esc(line) + '</div>';
    });
    html += '<div style="padding:2px 0;overflow-wrap:anywhere">' +
      '<b style="color:#E8C87E">' + _m447Esc(s.stance) + '：</b>' +
      _m447Esc(s.opinion) + '</div>';
    html += '</div>';
  });
  view.missing.forEach(function (m) {
    html += '<div style="' + _m447SubStyle() + ';padding:2px 0">' +
      _m447Esc(m) + '</div>';
  });
  html += '<div style="' + _m447HeadStyle() + '">¥ 老板下决议</div>';
  html += '<div style="margin:4px 0;overflow-wrap:anywhere">' +
    '钱从公司现金出；这一笔只记决议与当时账面的样子，不改门店经营账，一个月后回看对照。' +
    '</div>';
  _m447Kinds.forEach(function (kind) {
    var step = view.steps[kind];
    var confirming = _m447Confirm.indexOf(kind + ':') === 0;
    html += '<div style="display:flex;flex-wrap:wrap;min-width:0">';
    if (confirming) {
      html += '<span style="flex:1 1 220px;min-width:0;margin:4px 0;' +
        'overflow-wrap:anywhere">真要下这条决议吗？' + step.kindName +
        '，一共 ' + _m447Money(step.totalYuan) + '，钱从公司现金出。</span>';
      html += '<button type="button" data-m447-act="yes|' + kind +
        '" style="' + _m447BtnStyle(false, true) + '">¥ 就这样定</button>';
      html += '<button type="button" data-m447-act="no" style="' +
        _m447BtnStyle(false, false) + '">✦ 再想想</button>';
    } else {
      html += '<button type="button" data-m447-act="ask|' + kind + '"' +
        (step.can ? '' : ' disabled') + ' style="' +
        _m447BtnStyle(!step.can, false) + '">¥ ' + step.kindName +
        ' · ' + _m447Money(step.totalYuan) + '</button>';
    }
    html += '</div>';
    html += '<div style="' + _m447SubStyle() + ';padding:2px 0">' +
      step.kindName + '，底钱 ' + _m447Money(step.baseYuan) +
      '、跑动花费 ' + _m447Money(step.subYuan) + '；' +
      _m447Esc(step.why) + '。</div>';
  });
  html += '<div style="' + _m447HeadStyle() + '">☰ 一个月回看</div>';
  html += '<div style="margin:4px 0;overflow-wrap:anywhere">' +
    _m447Esc(view.review.text) + '</div>';
  if (view.history.length > 6) {
    html += '<div style="' + _m447SubStyle() + ';padding:2px 0">' +
      '一共下过 ' + view.history.length + ' 条决议，先摆最近 6 条，还有 ' +
      (view.history.length - 6) + ' 条更早的没摆出来。' + '</div>';
  }
  view.history.slice(0, 6).forEach(function (e) {
    html += '<div style="' + _m447SubStyle() + ';padding:2px 0">' +
      _m447Esc(e.text) + '</div>';
  });
  html += '</div>';
  return html;
}
function meeting447Bind(root, rerender) {
  if (!root || !root.querySelectorAll) return;
  var done = function (m) {
    _m447Msg = m || '';
    if (typeof rerender === 'function') rerender();
    else if (root) { root.innerHTML = meeting447CardHTML(); meeting447Bind(root); }
  };
  root.querySelectorAll('[data-m447-act]').forEach(function (b) {
    if (b._m447Bound) return; /* 同一按钮绑两次会点一次办两遍 */
    b._m447Bound = true;
    b.addEventListener('click', function () {
      var act = String(b.getAttribute('data-m447-act') || '');
      var parts = act.split('|');
      var r = null;
      if (parts[0] === 'type') {
        r = meeting447SetType(parts[1]);
      } else if (parts[0] === 'ask') {
        r = meeting447Help(parts[1]);
        if (!r || !r.needConfirm) _m447Confirm = '';
      } else if (parts[0] === 'yes') {
        r = meeting447Help(parts[1], _m447Confirm,
          { founderConfirmed: true });
        if (!r || !r.needConfirm) _m447Confirm = '';
      } else if (act === 'no') {
        _m447Confirm = '';
        done('先不定，钱还留在公司现金里，三位负责人的话先记着。');
        return;
      }
      done(r && r.msg);
    });
  });
}
function meeting447Mount(el, rerender) {
  if (!el || typeof document === 'undefined' || !document.createElement) return false;
  var card = document.createElement('div');
  card.className = 'miniCard glass';
  card.style.marginBottom = '12px';
  card.innerHTML = '<h4>区域经营分析会议</h4><div id="meeting447CardBox"></div>';
  el.appendChild(card);
  var box = card.querySelector ? card.querySelector('#meeting447CardBox') : null;
  if (!box) return false;
  var draw = function () {
    box.innerHTML = meeting447CardHTML();
    meeting447Bind(box, typeof rerender === 'function' ? rerender : draw);
  };
  draw();
  return true;
}
/* ================= 区域经营分析会议结束 v4.47 ================= */
