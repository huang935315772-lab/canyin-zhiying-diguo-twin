/* ================= 库存真批次（sandbox/batch436.js）v4.36 =================
 * 阶段二门店运营深化一步（照 design-history/
 * STORE-OPERATIONS.md「库存真批次、标准与实际成本差
 * 异」与 HARDCORE-POSITIONING.md 决策有成本）：仓里不
 * 是一个总数，按食材把批次摆开——哪批哪天到货、多少
 * 量、采购价多少、保质到哪天、先到期先出排第几，临
 * 期与过期的风险照现账派生；老板亲手选一件办——临期
 * 食材先用调拨或批次盘点核查，钱真从公司现金出、留
 * 单号凭证；一个月后回看当时与眼下对照。开局零变
 * 化：只看不落键、不改既有数值口径。
 *   ① 只读现账，暂缺明说：仓里现有量与日耗读库存账
 *      那一行（全公司共用一仓），批次只认两处真实来
 *      历——已到货的采购单（单号、到货日子、订量、
 *      采购价、供应商都是现账，还没到货的不算仓里批
 *      次），没有采购单批次时只摆仓里未分批登记的这
 *      一批（入仓日子与单号暂缺，不编）。保质天数读
 *      供应链现行规矩，读不到用同值兜底，表上没有的
 *      食材保质暂缺、临期先判不了。已报废量认库存损
 *      耗那张卡与食材档案的已处置小账，同一批不在两
 *      处重复处置。先到期先出：能用的批次按到期日子
 *      从早到晚排队出库，已过期的不能上桌、不占队。
 *      临期量照日耗推算保质期内卖不完的那部分，推算
 *      明说是按日耗估的。标准耗用读照配方×销量记的
 *      当日耗用，实际耗用读仓里日耗账面，两头都有才
 *      摆差异，缺一头明说暂缺、不拿估算充数。
 *   ② 亲手干预两件选一件：临期食材先用调拨或批次盘
 *      点核查，先问一句确认了才真办，钱只从公司现金
 *      一处出（misc 科目、挂本卡编号）留单号，只记干
 *      预与办时批次的样子，不改仓里量、不替门店报
 *      损、不改采购单；临期处置仍走原有报损那头，同
 *      一批货不扣两遍。干预可办只认真实账：库存账在
 *      场、真有批次可看，调拨还要真有临期批次；账暂
 *      缺或没有临期批次就不花这笔钱。
 *   ③ 两件合算隔三十天再办下一回；账暂缺、现金不够
 *      整笔不动明说为什么；大额另过既有重大事项核
 *      对，没确认一分不动。两步确认记金额、日子与当
 *      时批次的样子，变价、隔日或样子变了拒绝重确认
 *      不扣款；重复点击被冷却挡下，不双扣。
 *   ④ 一个月回看只读现账对照，只看变化不归因。
 * 状态挂 GAME.state.cross.batch436（格式仍为 1），懒
 * 建只看不落键，旧档照常打开。读档清洗白名单验真：记
 * 录须与公司流水凭证对得上才留（流水已滚动淘汰的除
 * 外），假记录抢不走凭证；entries 丢失但凭证还在时照
 * 凭证重建，冷却与单号不失效重扣；已退回的不复活。
 * 文案只写游戏世界里的事，日期年月日，按钮不小于
 * 44px。
 * 集成（集成组）：
 *   - 拼版位置：排在 trace435.js / chain435.js 之后
 *      （无硬依赖，守卫 typeof）；加块同步改前一区块
 *      end，并同步 twin 仓库 sandbox/ 镜像再拼版；
 *   - 总部 hq.js 加 batch436Box 容器调
 *      batch436Mount(容器)，卡上按钮由本文件自己绑定
 *      处理；
 *   - save.js 登记豁免一行（豁免表加 batch436: 1）与
 *      恢复一行（batch436Restore(_saveClone(
 *      g.cross.batch436))，旧档传 undefined 清残留）；
 *   - 旧 chain 文件排除表回补新词「临期食材先用调
 *      拨/批次盘点核查」，本卡干预流水不进旧链花费、
 *      不进食材花费与损耗重复算（防双计词表）。
 * 函数名查重：batch436 / _b436 前缀在 sandbox 内无重
 * 名（2026-12-18 grep 核过）。 */
var _b436Params = {
  coolDays: 30,           /* 两件合算隔这么久再办下一回 */
  windowDays: 30,         /* 回看对照：近一个月对再往前一个月 */
  entryCap: 60,           /* 干预记录留最近这么多笔 */
  topRows: 8,             /* 卡上先摆最要紧的这么多味料 */
  maxQty: 1000000,        /* 一批货量到顶，坏账不毒读数 */
  transfer: { baseYuan: 800, valuePct: 2, capYuan: 3000 },
  count: { baseYuan: 600, perYuan: 40, capYuan: 2200 },
};
var _b436Kinds = ['transfer', 'count'];
var _b436KindNames = { transfer: '临期食材先用调拨', count: '批次盘点核查' };
var _b436DocPrefix = { transfer: 'BT', count: 'BU' };
/* 保质天数兜底（与供应链现行规矩同值，读得到时以那边为准） */
var _b436ShelfFallback = {
  '青菜（时令）': 2, '五花肉（冷鲜）': 3, '鸡蛋': 14, '冻品虾仁': 90,
  '食用油（大豆）': 180, '面粉（高筋）': 90, '大米（东北）': 180,
  '辣椒（干）': 180, '花椒': 180, '鸡精/调味包': 90,
};
/* 进价兜底（仓里未分批那批估货值用，读得到行情价时以那边为准） */
var _b436PriceFallback = {
  '五花肉（冷鲜）': 17.5, '鸡蛋': 5.05, '食用油（大豆）': 9.7,
  '面粉（高筋）': 3.4, '大米（东北）': 3.2, '青菜（时令）': 4.5,
  '辣椒（干）': 18, '花椒': 32, '鸡精/调味包': 1.1, '冻品虾仁': 26,
};
var _b436SelInv = '';    /* 卡上点选的食材，只存页面变量 */
var _b436Msg = '';
var _b436Confirm = '';   /* 先问一句时记下种类、金额、日子与当时样子，只记在眼前 */
var _b436ShowAll = false; /* 展开全部食材，只存页面变量 */

/* ---------- 小工具 ---------- */
function _b436Esc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
  });
}
function _b436Num(v, lo, hi, dft) {
  var n = +v;
  if (!isFinite(n)) return dft;
  return Math.max(lo, Math.min(hi, n));
}
function _b436Round1(n) { return Math.round((+n || 0) * 10) / 10; }
function _b436Round2(n) { return Math.round((+n || 0) * 100) / 100; }
function _b436Day() {
  try {
    var d = +GAME.state.time.day;
    if (isFinite(d) && d >= 1 && d <= 100000) return Math.floor(d);
  } catch (e) {}
  try { return (typeof gDay !== 'undefined' && isFinite(+gDay)) ? Math.floor(+gDay) : 214; }
  catch (e) { return 214; }
}
/* 日历锚点：第 1 天 = 2026年5月4日（store.js 唯一来源） */
function _b436Date(day) {
  try { if (typeof fmtDate === 'function') return fmtDate(day); } catch (e) {}
  var dt = new Date(2026, 4, 4 + (Math.floor(day) - 1));
  return dt.getFullYear() + '年' + (dt.getMonth() + 1) + '月' + dt.getDate() + '日';
}
function _b436Ymd(day) {
  var dt = new Date(2026, 4, 4 + (Math.floor(day) - 1));
  try { if (typeof gameDate === 'function') dt = gameDate(day); } catch (e) {}
  return dt.getFullYear() + String(dt.getMonth() + 1).padStart(2, '0') +
    String(dt.getDate()).padStart(2, '0');
}
function _b436Money(yuan) {
  var n = Math.round(+yuan || 0);
  return (n < 0 ? '-¥' : '¥') + Math.abs(n).toLocaleString('zh-CN');
}
function _b436Price(yuan) {
  return '¥' + _b436Round2(yuan).toLocaleString('zh-CN',
    { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}
function _b436QtyTxt(q) {
  var n = _b436Round1(q);
  return (n % 1 ? n.toLocaleString('zh-CN') : Math.round(n).toLocaleString('zh-CN'));
}
function _b436State() {
  try {
    return (typeof GAME !== 'undefined' && GAME && GAME.state &&
      typeof GAME.state === 'object') ? GAME.state : null;
  } catch (e) { return null; }
}
function _b436IsObj(v) { return !!v && typeof v === 'object' && !Array.isArray(v); }
function _b436ReadNum(v, lo, hi) {
  if (typeof v !== 'number' || !isFinite(v)) return null;
  if (v < lo || v > hi) return null;
  return v;
}
function _b436Cash() {
  var st = _b436State();
  var c = st && st.money ? st.money.cash : null;
  return (typeof c === 'number' && isFinite(c)) ? c : null;
}
function _b436Reject(reason, msg, extra) {
  var r = { ok: false, reason: reason, msg: msg };
  if (extra) Object.keys(extra).forEach(function (k) { r[k] = extra[k]; });
  _b436Msg = msg;
  return r;
}
function _b436KindId(v) {
  if (_b436Kinds.indexOf(v) >= 0) return v;
  var hit = null;
  _b436Kinds.forEach(function (k) {
    if (_b436KindNames[k] === v) hit = k;
  });
  return hit;
}
/* 办事花费：调拨照临期货值算跑动花费，盘点照批次数
 * 算，都有封顶；清洗时照同一规矩重算对平。 */
function _b436Cost(kind, snap) {
  var kp = _b436Params[kind];
  var sub = kind === 'transfer'
    ? Math.round(Math.max(0, +snap.nearValueYuan || 0) * kp.valuePct / 100)
    : kp.perYuan * Math.min(40, Math.max(0, Math.round(+snap.batchCount || 0)));
  var total = Math.min(kp.capYuan, kp.baseYuan + sub);
  return { baseYuan: kp.baseYuan, subYuan: total - kp.baseYuan,
    totalYuan: total };
}
function _b436HasState() {
  try {
    return !!(typeof GAME !== 'undefined' && GAME.state && GAME.state.cross &&
      GAME.state.cross.batch436 &&
      typeof GAME.state.cross.batch436 === 'object' &&
      !Array.isArray(GAME.state.cross.batch436));
  } catch (e) { return false; }
}
function _b436Blank(today) {
  return { v: 1, seq: 0, engagedDay: today, entries: [] };
}
function _b436NextSeq(st0) {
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
 * 上，摘要是干预那一处写下的那句，还认得出当时几批、
 * 临期几批、过期几批、临期货值多少；清洗留记录时这类
 * 先留。已退回的同单号抵消，不复活。 */
function _b436JournalVerified() {
  var hits = [];
  var st = _b436State();
  var journal = st && st.money ? st.money.journal : null;
  if (!Array.isArray(journal)) return hits;
  journal.forEach(function (e) {
    if (!_b436IsObj(e)) return;
    var memo = String(e.memo || '');
    var kind = memo.indexOf('临期食材先用调拨 ') === 0 ? 'transfer'
      : memo.indexOf('批次盘点核查 ') === 0 ? 'count' : '';
    if (!kind) return;
    var m = /(?:BT|BU)-(\d{8})-(\d{3,9})(?!\d)/.exec(memo);
    if (!m) return;
    var hM = new RegExp('^' + _b436KindNames[kind] +
      ' 批次(\\d+)批 临期(\\d+)批 过期(\\d+)批 临期货值(\\d+)元（单号 ' +
      m[0] + '）$').exec(memo);
    if (!hM) return;
    var biz = _b436IsObj(e.bizRef) ? e.bizRef : null;
    if (!biz || biz.type !== 'batch436' || String(biz.id) !== 'hq') return;
    hits.push({
      docNo: m[0], kind: kind,
      day: Math.floor(_b436Num(e.day, 0, 100000, 0)),
      amountYuan: Math.round(-_b436Num(e.amountC, -10000000000000, 0, 0) / 100),
      batchCount: +hM[1], nearCount: +hM[2], expiredCount: +hM[3],
      nearValueYuan: +hM[4],
    });
  });
  journal.forEach(function (e) {
    if (!_b436IsObj(e)) return;
    var rm = /^办事费退回（单号 ([A-Z]{2}-\d{8}-\d{3,9})）$/
      .exec(String(e.memo || ''));
    if (!rm) return;
    var biz = _b436IsObj(e.bizRef) ? e.bizRef : null;
    if (!biz || biz.type !== 'batch436' || String(biz.id) !== 'hq') return;
    var amt = _b436Num(e.amountC, 0, 10000000000000, 0);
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
 * 当时批次样子重算对平、单号样子对且单号里的日子与记
 * 录日子对得上、日子不在往后。合格记录先全筛出来再排
 * 新旧截断，垃圾挤不掉真记录；重复单号优先留流水对得
 * 上的那笔。挨得比三十天还近的后到记录不留；单独塞的
 * 假日子不算数。只清洗已有状态，不给旧档添格。 */
function _b436Clean(st) {
  if (!st || typeof st !== 'object' || Array.isArray(st)) return null;
  var today = _b436Day();
  var P = _b436Params;
  var hits = _b436JournalVerified();
  var entries = [];
  var intOf = function (v, hi) {
    var n = _b436ReadNum(v, 0, hi);
    return n == null ? null : Math.round(n);
  };
  var snapOk = function (batch, near, expired, nearValue) {
    return batch >= 1 && near != null && expired != null &&
      nearValue != null && near + expired <= batch &&
      (near > 0 || nearValue === 0);
  };
  var pushEntry = function (o) {
    var cost = _b436Cost(o.kind, { batchCount: o.batchCountBefore,
      nearValueYuan: o.nearValueBefore });
    entries.push({
      id: 'batch436-' + o.seqNo, docNo: o.docNo, kind: o.kind,
      kindName: _b436KindNames[o.kind],
      batchCountBefore: o.batchCountBefore,
      nearCountBefore: o.nearCountBefore,
      expiredCountBefore: o.expiredCountBefore,
      nearValueBefore: o.nearValueBefore,
      baseYuan: cost.baseYuan, subYuan: cost.subYuan,
      totalYuan: cost.totalYuan,
      day: o.day, basis: String(o.basis || '').slice(0, 240),
      seqNo: o.seqNo, verified: false,
    });
  };
  (Array.isArray(st.entries) ? st.entries : []).forEach(function (o) {
    if (!_b436IsObj(o)) return;
    var kind = _b436KindId(o.kind);
    if (!kind) return;
    var batch = intOf(o.batchCountBefore, 100000);
    var near = intOf(o.nearCountBefore, 100000);
    var expired = intOf(o.expiredCountBefore, 100000);
    var nearValue = intOf(o.nearValueBefore, 100000000000);
    if (!snapOk(batch, near, expired, nearValue)) return;
    if (kind === 'transfer' && !(near >= 1)) return;
    var day = Math.round(_b436Num(o.day, 0, 100000, 0));
    if (!(day >= 1) || day > today) return;
    var cost = _b436Cost(kind, { batchCount: batch,
      nearValueYuan: nearValue });
    if (Math.round(_b436Num(o.baseYuan, 0, 1e12, 0)) !== cost.baseYuan ||
        Math.round(_b436Num(o.subYuan, 0, 1e12, 0)) !== cost.subYuan ||
        Math.round(_b436Num(o.totalYuan, 0, 1e12, 0)) !== cost.totalYuan) return;
    var docNo = String(o.docNo || '');
    var m = new RegExp('^' + _b436DocPrefix[kind] + '-(\\d{8})-(\\d{3,9})$')
      .exec(docNo);
    if (!m || m[1] !== _b436Ymd(day) || !(+m[2] >= 1)) return;
    pushEntry({ kind: kind, docNo: docNo, day: day, seqNo: +m[2],
      batchCountBefore: batch, nearCountBefore: near,
      expiredCountBefore: expired, nearValueBefore: nearValue,
      basis: o.basis });
  });
  /* entries 丢失但流水凭证还在时，照凭证重建记录，冷
   * 却与单号不因存档丢格失效重扣。 */
  hits.forEach(function (h) {
    if (entries.some(function (e) { return e.docNo === h.docNo; })) return;
    if (h.refunded) return;
    if (!snapOk(h.batchCount, h.nearCount, h.expiredCount,
        h.nearValueYuan)) return;
    if (h.kind === 'transfer' && !(h.nearCount >= 1)) return;
    if (!(h.day >= 1) || h.day > today) return;
    var docM = new RegExp('^' + _b436DocPrefix[h.kind] +
      '-(\\d{8})-(\\d{3,9})$').exec(h.docNo);
    if (!docM || docM[1] !== _b436Ymd(h.day) || !(+docM[2] >= 1)) return;
    if (_b436Cost(h.kind, h).totalYuan !== h.amountYuan) return;
    pushEntry({ kind: h.kind, docNo: h.docNo, day: h.day, seqNo: +docM[2],
      batchCountBefore: h.batchCount, nearCountBefore: h.nearCount,
      expiredCountBefore: h.expiredCount,
      nearValueBefore: h.nearValueYuan, basis: '' });
  });
  var hitsByDoc = Object.create(null);
  hits.forEach(function (h) {
    if (!h.refunded) (hitsByDoc[h.docNo] || (hitsByDoc[h.docNo] = [])).push(h);
  });
  var claimOk = function (h, e) {
    return h.docNo === e.docNo && h.day === e.day &&
      h.amountYuan === e.totalYuan && h.kind === e.kind &&
      h.batchCount === e.batchCountBefore &&
      h.nearCount === e.nearCountBefore &&
      h.expiredCount === e.expiredCountBefore &&
      h.nearValueYuan === e.nearValueBefore;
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
    var st0 = _b436State();
    var mo = st0 && _b436IsObj(st0.money) ? st0.money : null;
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
  var seq = Math.round(_b436Num(st.seq, 0, 999999999, 0));
  hits.forEach(function (h) {
    var hs = +(String(h.docNo).match(/-(\d{3,9})$/) || [])[1];
    if (hs >= 1) seq = Math.max(seq, hs);
  });
  entries.forEach(function (e) { seq = Math.max(seq, e.seqNo); });
  return {
    v: 1, seq: seq,
    engagedDay: Math.min(today,
      Math.round(_b436Num(st.engagedDay, 0, 100000, 0))),
    entries: entries,
  };
}
function _b436Peek() {
  if (!_b436HasState()) return null;
  try { return _b436Clean(GAME.state.cross.batch436); }
  catch (e) { return null; }
}
function _b436Ensure() {
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return null;
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object' ||
      Array.isArray(GAME.state.cross)) {
    GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  if (!_b436HasState()) GAME.state.cross.batch436 = _b436Blank(_b436Day());
  var clean = _b436Peek();
  if (clean) GAME.state.cross.batch436 = clean;
  return clean;
}
function batch436Restore(saved) {
  if (arguments.length === 0) return _b436Peek();
  _b436Msg = ''; _b436Confirm = ''; _b436SelInv = '';
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return null;
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object' ||
      Array.isArray(GAME.state.cross)) {
    GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  if (saved && typeof saved === 'object' && !Array.isArray(saved)) {
    GAME.state.cross.batch436 =
      _b436Clean(JSON.parse(JSON.stringify(saved)));
  } else {
    delete GAME.state.cross.batch436;
  }
  return _b436Peek();
}

/* ---------- 读现账（只读，不落键、不替别家的账落键） ---------- */
function _b436Shelf(inv) {
  try {
    if (typeof EXPIRY_OPS_PARAMS !== 'undefined' && EXPIRY_OPS_PARAMS &&
        EXPIRY_OPS_PARAMS.shelfDays && +EXPIRY_OPS_PARAMS.shelfDays[inv] > 0) {
      return Math.round(+EXPIRY_OPS_PARAMS.shelfDays[inv]);
    }
  } catch (e) {}
  var s = _b436ShelfFallback[inv];
  return (isFinite(+s) && +s > 0) ? Math.round(+s) : null;
}
function _b436Spot(inv, today) {
  try {
    if (typeof dishInvUnitPrice === 'function') {
      var p = +dishInvUnitPrice(inv, today);
      if (isFinite(p) && p > 0) {
        return { price: _b436Round2(Math.min(100000, p)), src: '行情价' };
      }
    }
  } catch (e) {}
  try {
    if (typeof SCMOPS_PRICE !== 'undefined' && SCMOPS_PRICE &&
        +SCMOPS_PRICE[inv] > 0) {
      return { price: _b436Round2(Math.min(100000, +SCMOPS_PRICE[inv])),
        src: '常价' };
    }
  } catch (e) {}
  var f = _b436PriceFallback[inv];
  return (isFinite(+f) && +f > 0)
    ? { price: _b436Round2(+f), src: '常价' } : { price: 0, src: '' };
}
/* 库存账行：[食材名, 现有量, 日耗, 可供天数, 状态]，
 * 也认对象行。负数是坏账，不摆。 */
function _b436StockRows() {
  var st = _b436State();
  var items = st && _b436IsObj(st.inventory) ? st.inventory.items : null;
  if (!Array.isArray(items)) return null;
  var rows = [];
  var seen = Object.create(null);
  items.slice(0, 500).forEach(function (row) {
    var inv = '', qty = null, daily = null, unit = '', status = '';
    if (Array.isArray(row)) {
      inv = String(row[0] || '').trim().slice(0, 60);
      if (/^\s*-/.test(String(row[1] == null ? '' : row[1])) ||
          /^\s*-/.test(String(row[2] == null ? '' : row[2]))) return;
      var qm = String(row[1] == null ? '' : row[1]).match(/[\d,]+(?:\.\d+)?/);
      var dm = String(row[2] == null ? '' : row[2]).match(/[\d,]+(?:\.\d+)?/);
      qty = qm ? Math.min(_b436Params.maxQty, +qm[0].replace(/,/g, '')) : null;
      daily = dm ? Math.min(100000, +dm[0].replace(/,/g, '')) : null;
      unit = qm ? String(row[1]).replace(/[\d,]+(?:\.\d+)?/, '').trim().slice(0, 8) : '';
      status = String(row[4] || '').slice(0, 20);
    } else if (_b436IsObj(row)) {
      inv = String(row.name || row.inv || '').trim().slice(0, 60);
      qty = isFinite(+row.qty)
        ? Math.min(_b436Params.maxQty, Math.max(0, +row.qty)) : null;
      daily = isFinite(+row.daily)
        ? Math.min(100000, Math.max(0, +row.daily)) : null;
      unit = String(row.unit || '').slice(0, 8);
      status = String(row.status || '').slice(0, 20);
    }
    if (!inv || seen[inv]) return;
    seen[inv] = true;
    rows.push({ inv: inv, qty: qty, dailyUse: daily > 0 ? daily : null,
      unit: unit, status: status });
  });
  return rows;
}
/* 已到货的采购单批次：门店采购单那本账为主，采购订单
 * 那头对得上的也认，同单号只算一批。还没到货的不算。 */
function _b436SupplyBatches(today) {
  var st = _b436State();
  var out = [];
  var seen = Object.create(null);
  var take = function (o) {
    if (!_b436IsObj(o)) return;
    var inv = String(o.inv || '').trim().slice(0, 60);
    var docNo = String(o.docNo || o.id || '').slice(0, 40);
    var arrive = Math.round(+o.arriveDay);
    if (!inv || !isFinite(arrive) || arrive > today) return;
    if (!(+o.qty > 0)) return;
    var key = docNo ? docNo + '|' + inv : '';
    if (key && seen[key]) return;
    if (key) seen[key] = true;
    arrive = Math.max(today - 3650, arrive);
    out.push({
      id: 'sup|' + docNo, src: 'supply', inv: inv, docNo: docNo,
      supName: String(o.supName || o.supplier || '').slice(0, 40),
      storeTxt: o.storeId != null && storeName[String(o.storeId)]
        ? storeName[String(o.storeId)] : '',
      inDay: arrive, qty: Math.min(_b436Params.maxQty, +o.qty),
      unitPrice: _b436Round2(_b436Num(o.unitPrice, 0, 100000, 0)),
    });
  };
  var storeName = Object.create(null);
  var slist = st && _b436IsObj(st.stores) && Array.isArray(st.stores.list)
    ? st.stores.list : [];
  slist.forEach(function (x) {
    if (_b436IsObj(x) && x.id != null) {
      storeName[String(x.id)] = String(x.name || '').slice(0, 40);
    }
  });
  var sup = st && _b436IsObj(st.cross) ? st.cross.supply356 : null;
  if (sup && Array.isArray(sup.orders)) sup.orders.slice(0, 2000).forEach(take);
  var orders = st && _b436IsObj(st.inventory) ? st.inventory.orders : null;
  if (Array.isArray(orders)) orders.slice(0, 2000).forEach(take);
  /* 采购单重号时批次号依次加尾巴分开，与库存损耗那张
   * 卡照同一顺序认同一批，两单同号不串成一批处置。 */
  var seenBatch = Object.create(null);
  out.sort(function (a, b) { return a.inDay - b.inDay; });
  out.forEach(function (b) {
    var n = (seenBatch[b.id] || 0) + 1;
    seenBatch[b.id] = n;
    if (n > 1) b.id = b.id + '#' + n;
  });
  return out;
}
/* 已报废量读已处置小账：同一批在别处报废过多少，这里
 * 扣多少，不重复处置、不把剩量写多。 */
function _b436ScrappedByBatch() {
  var map = Object.create(null);
  var put = function (k, q) {
    if (!k || String(k).indexOf('pool|') === 0) return;
    q = +q;
    if (isFinite(q) && q > 0) {
      map[k] = Math.max(map[k] || 0,
        Math.min(_b436Params.maxQty, _b436Round1(q)));
    }
  };
  var st = _b436State();
  var cross = st && _b436IsObj(st.cross) ? st.cross : null;
  if (!cross) return map;
  var inv = _b436IsObj(cross.inv358) ? cross.inv358 : null;
  if (inv && _b436IsObj(inv.scrapped)) {
    Object.keys(inv.scrapped).slice(0, 1000).forEach(function (k) {
      put(k, inv.scrapped[k]);
    });
  }
  var ing = _b436IsObj(cross.ingredient380) ? cross.ingredient380 : null;
  if (ing && _b436IsObj(ing.disposed)) {
    Object.keys(ing.disposed).slice(0, 1000).forEach(function (k) {
      put(k, ing.disposed[k]);
    });
  } else if (ing && Array.isArray(ing.entries)) {
    var sum = Object.create(null);
    ing.entries.forEach(function (e) {
      if (e && e.batchId && e.batchId.indexOf('pool|') !== 0) {
        sum[e.batchId] = _b436Round1((sum[e.batchId] || 0) + (+e.qty || 0));
      }
    });
    Object.keys(sum).forEach(function (k) { put(k, sum[k]); });
  }
  return map;
}
/* 标准耗用：照配方×销量记的当日耗用。没记就暂缺。 */
function _b436StdUse() {
  var st = _b436State();
  var use = st && _b436IsObj(st.dishes) ? st.dishes.stockUse : null;
  if (!_b436IsObj(use)) return null;
  var out = Object.create(null);
  Object.keys(use).slice(0, 500).forEach(function (k) {
    var n = _b436ReadNum(use[k], 0, 1000000);
    if (n != null) out[String(k).slice(0, 60)] = _b436Round2(n);
  });
  return Object.keys(out).length ? out : null;
}
/* 临期提醒线：保质越短提醒越早。 */
function _b436WarnDays(shelf) {
  if (!shelf) return 0;
  return shelf <= 3 ? 1 : shelf <= 14 ? 3 : 7;
}
/* 一味料的批次摆法：能用的按到期日子从早到晚排队先出
 * （到期日暂缺的排队尾），已过期的单列不能上桌，处置
 * 完的排最后；临期量照日耗推算。 */
function _b436Batches(stock, supply, scrapped, today) {
  var inv = stock.inv;
  var shelf = _b436Shelf(inv);
  var daily = stock.dailyUse;
  var spot = _b436Spot(inv, today);
  var raw = supply.filter(function (b) { return b.inv === inv; });
  if (!raw.length && stock.qty != null) {
    raw = [{
      id: 'pool|' + inv, src: 'pool', inv: inv, docNo: '',
      supName: '', inDay: null,
      qty: Math.min(_b436Params.maxQty, stock.qty),
      unitPrice: spot.price,
    }];
  }
  var rows = raw.map(function (b) {
    var gone = b.src === 'pool' ? 0 : (scrapped[b.id] || 0);
    var remain = Math.max(0, _b436Round1(b.qty - gone));
    var expiryDay = (b.inDay != null && shelf) ? b.inDay + shelf : null;
    return {
      id: b.id, src: b.src, docNo: b.docNo, supName: b.supName,
      storeTxt: b.storeTxt || '',
      inDay: b.inDay,
      inTxt: b.inDay != null ? _b436Date(b.inDay) : '入仓日子暂缺',
      shelfDays: shelf, expiryDay: expiryDay,
      expiryTxt: expiryDay != null ? _b436Date(expiryDay)
        : (shelf ? '入仓日子暂缺，到期日算不了' : '保质期暂缺'),
      daysLeft: expiryDay != null ? expiryDay - today : null,
      qty: _b436Round1(b.qty), scrappedQty: gone, remainQty: remain,
      unitPrice: b.unitPrice > 0 ? b.unitPrice : (spot.price || null),
      priceTxt: (b.unitPrice > 0 || spot.price > 0)
        ? _b436Price(b.unitPrice > 0 ? b.unitPrice : spot.price) +
          (!(b.unitPrice > 0) ? '（' + spot.src + '，不是采购价）' : '')
        : '采购价暂缺',
      atRiskQty: 0, atRiskValueYuan: null, finishTxt: '',
      status: '', statusTxt: '', fefoOrder: null, fefoTxt: '',
    };
  });
  /* v4.37深查：订量扣报废不是剩量，日常耗用没逐批记。
   * 照先到期先出，旧批先用掉：仓里现有量从最新批往旧
   * 批分摊封顶，剩量合计不超仓量，临期货值不虚高。 */
  if (stock.qty != null && rows.length && rows[0].src !== 'pool') {
    var capLeft = stock.qty;
    rows.slice().sort(function (a, b) {
      return (b.inDay || 0) - (a.inDay || 0);
    }).forEach(function (r) {
      var keep = Math.max(0, Math.min(r.remainQty, capLeft));
      if (keep < r.remainQty) r.remainCapped = true;
      r.remainQty = _b436Round1(keep);
      capLeft = Math.max(0, capLeft - keep);
    });
  }
  var usable = rows.filter(function (r) {
    return r.remainQty > 0 && !(r.daysLeft != null && r.daysLeft < 0);
  }).sort(function (a, b) {
    var ea = a.expiryDay == null ? Infinity : a.expiryDay;
    var eb = b.expiryDay == null ? Infinity : b.expiryDay;
    if (ea !== eb) return ea - eb;
    return (a.inDay || 0) - (b.inDay || 0);
  });
  var cumBefore = 0;
  usable.forEach(function (r, idx) {
    r.fefoOrder = idx + 1;
    r.fefoTxt = idx === 0 ? '先到期，先出这批' : '第 ' + (idx + 1) + ' 批出';
    var finishDay = daily
      ? today + Math.ceil((cumBefore + r.remainQty) / daily) : null;
    r.finishTxt = finishDay != null
      ? '按日耗估 ' + _b436Date(finishDay) + ' 用完' : '';
    if (shelf) {
      if (r.src === 'pool') {
        /* 仓里未分批这批临期量照现行规矩：保质期内按日
         * 耗卖不完的那部分。 */
        r.atRiskQty = daily
          ? Math.max(0, _b436Round1(r.remainQty - daily * shelf)) : 0;
      } else if (daily && finishDay != null && r.expiryDay != null &&
          finishDay > r.expiryDay) {
        r.atRiskQty = Math.min(r.remainQty,
          _b436Round1((finishDay - r.expiryDay) * daily));
      } else if (!daily && r.daysLeft != null &&
          r.daysLeft <= _b436WarnDays(shelf)) {
        r.atRiskQty = r.remainQty; /* 日耗暂缺，临期这批先按整批提醒 */
      }
    }
    cumBefore = _b436Round1(cumBefore + r.remainQty);
  });
  rows.forEach(function (r) {
    if (r.remainQty > 0 && r.daysLeft != null && r.daysLeft < 0) {
      r.atRiskQty = r.remainQty; /* 已过期，整批不能用 */
      r.fefoTxt = '已过期，不能出库';
    }
    r.atRiskQty = Math.min(r.remainQty, _b436Round1(r.atRiskQty));
    r.atRiskValueYuan = r.unitPrice
      ? Math.round(r.atRiskQty * r.unitPrice) : null;
    if (!shelf) {
      r.status = 'unknown';
      r.statusTxt = '? 保质期暂缺，临期先判不了';
    } else if (r.remainQty <= 0) {
      r.status = 'gone';
      r.statusTxt = '● 这批已经处置完';
      r.fefoTxt = '已经处置完';
    } else if (r.daysLeft != null && r.daysLeft < 0) {
      r.status = 'expired';
      r.statusTxt = '✕ 已过期 ' + (-r.daysLeft) + ' 天，不能上桌';
    } else if (r.atRiskQty > 0 || (r.daysLeft != null &&
        r.daysLeft <= _b436WarnDays(shelf))) {
      r.status = 'near';
      r.statusTxt = '▲ 临期' + (r.daysLeft != null
        ? (r.daysLeft === 0 ? '，今天到期' : '，还剩 ' + r.daysLeft + ' 天到期')
        : '，保质期内卖不完');
    } else {
      r.status = 'ok';
      r.statusTxt = '● 还新鲜' + (r.daysLeft != null
        ? '，还剩 ' + r.daysLeft + ' 天' : '');
    }
  });
  var rank = { near: 0, ok: 1, unknown: 2, expired: 3, gone: 4 };
  rows.sort(function (a, b) {
    var fa = a.fefoOrder == null ? 999 : a.fefoOrder;
    var fb = b.fefoOrder == null ? 999 : b.fefoOrder;
    if (fa !== fb) return fa - fb;
    return (rank[a.status] || 9) - (rank[b.status] || 9);
  });
  return rows;
}
function _b436Book(today) {
  var stockRows = _b436StockRows();
  var book = { known: !!stockRows, rows: [], group: null };
  if (!stockRows) return book;
  var supply = _b436SupplyBatches(today);
  var scrapped = _b436ScrappedByBatch();
  var stdUse = _b436StdUse();
  var group = { invCount: 0, batchCount: 0, nearCount: 0,
    expiredCount: 0, unknownCount: 0, nearValueYuan: 0,
    expiredValueYuan: 0, valueMissing: 0 };
  book.rows = stockRows.map(function (stock) {
    var batches = _b436Batches(stock, supply, scrapped, today);
    var shelf = _b436Shelf(stock.inv);
    var missing = [];
    if (stock.qty == null) {
      missing.push(stock.inv + '仓里现有量暂缺，先不编数。');
    }
    if (!stock.dailyUse) {
      missing.push(stock.inv + '一天用多少暂缺，临期量与能供几天先算不了。');
    }
    if (!shelf) {
      missing.push(stock.inv + '保质多少天暂缺，临期先判不了。');
    }
    if (!batches.length) {
      missing.push(stock.inv + '还没批次登记，批次暂缺。');
    } else if (batches[0].src === 'pool') {
      missing.push(stock.inv + '还没分批登记，只摆仓里这一批，入仓日子与采购单号暂缺。');
    }
    var stdQty = stdUse && stdUse[stock.inv] != null
      ? stdUse[stock.inv] : null;
    var use = { stdQty: stdQty, actualQty: stock.dailyUse,
      diffQty: null, txt: '' };
    if (stdQty != null && stock.dailyUse) {
      use.diffQty = _b436Round2(stock.dailyUse - stdQty);
      use.txt = '昨日配方耗用（照配方×销量记）' + _b436QtyTxt(stdQty) +
        (stock.unit || '') + '，仓里日耗账面 ' +
        _b436QtyTxt(stock.dailyUse) + (stock.unit || '') +
        (use.diffQty > 0
          ? '，账面比昨日配方多 ' + _b436QtyTxt(use.diffQty) + (stock.unit || '')
          : use.diffQty < 0
            ? '，账面比昨日配方少 ' + _b436QtyTxt(-use.diffQty) + (stock.unit || '')
            : '，账面与昨日配方对得上');
    } else if (stdQty == null) {
      use.txt = '昨日配方耗用暂缺（照配方×销量记的耗用还没对上），' +
        '两边差异先看不了，不编差异。';
    } else {
      use.txt = '仓里日耗账面暂缺，两边差异先看不了，不编差异。';
    }
    var row = {
      inv: stock.inv, unit: stock.unit, stockQty: stock.qty,
      dailyUse: stock.dailyUse,
      coverDays: (stock.qty != null && stock.dailyUse)
        ? Math.round(stock.qty / stock.dailyUse * 10) / 10 : null,
      stockStatus: stock.status, shelfDays: shelf,
      batches: batches, batchCount: batches.length,
      nearCount: batches.filter(function (b) { return b.status === 'near'; }).length,
      expiredCount: batches.filter(function (b) { return b.status === 'expired'; }).length,
      unknownCount: batches.filter(function (b) { return b.status === 'unknown'; }).length,
      nearValueYuan: 0, expiredValueYuan: 0,
      use: use, missing: missing,
    };
    batches.forEach(function (b) {
      if (b.status === 'near') {
        if (b.atRiskValueYuan == null) group.valueMissing++;
        else row.nearValueYuan += b.atRiskValueYuan;
      }
      if (b.status === 'expired') {
        if (b.atRiskValueYuan == null) group.valueMissing++;
        else row.expiredValueYuan += b.atRiskValueYuan;
      }
    });
    group.invCount++;
    group.batchCount += row.batchCount;
    group.nearCount += row.nearCount;
    group.expiredCount += row.expiredCount;
    group.unknownCount += row.unknownCount;
    group.nearValueYuan += row.nearValueYuan;
    group.expiredValueYuan += row.expiredValueYuan;
    return row;
  });
  book.rows.sort(function (a, b) {
    if (b.expiredCount !== a.expiredCount) return b.expiredCount - a.expiredCount;
    if (b.nearCount !== a.nearCount) return b.nearCount - a.nearCount;
    return b.nearValueYuan - a.nearValueYuan;
  });
  book.group = group;
  return book;
}
function _b436Step(kind, today, cash, book, st) {
  var g = book.group || { batchCount: 0, nearCount: 0, nearValueYuan: 0 };
  var cost = _b436Cost(kind, g);
  var last = st && st.entries.length ? st.entries[0] : null;
  var nextDay = last ? last.day + _b436Params.coolDays : 0;
  var why = '';
  if (!book.known) why = '库存账暂缺，先把仓里账对上再办';
  else if (!g.batchCount) why = '仓里一味料的批次都没登记，没什么可办的';
  else if (kind === 'transfer' && !g.nearCount) {
    why = '眼下没有临期批次，先不用调拨';
  } else if (cash == null) why = '公司现金的账还没对上，够不够付先看不了';
  else if (cash < cost.totalYuan) {
    why = '公司现金眼下 ' + _b436Money(cash) + '，不够付这一回的 ' +
      _b436Money(cost.totalYuan);
  } else if (today < nextDay) {
    why = '上回' + _b436Date(last.day) + '刚办过' + last.kindName +
      '（单号 ' + last.docNo + '），' + _b436Date(nextDay) +
      '之后再办下一回';
  }
  return { kind: kind, kindName: _b436KindNames[kind],
    can: !why, why: why || (kind === 'transfer'
      ? '临期 ' + g.nearCount + ' 批、临期货值约 ' +
        _b436Money(g.nearValueYuan) + '，照这个样子办'
      : '仓里一共 ' + g.batchCount + ' 批，照这个样子办'),
    baseYuan: cost.baseYuan, subYuan: cost.subYuan,
    totalYuan: cost.totalYuan, nextDay: nextDay || null,
    nextTxt: nextDay ? _b436Date(nextDay) : '' };
}
function _b436EntryView(e, book, today) {
  var g = book.group || { batchCount: 0, nearCount: 0,
    expiredCount: 0, nearValueYuan: 0 };
  var due = today >= e.day + _b436Params.coolDays;
  var text = _b436Date(e.day) + '办了' + e.kindName + '（单号 ' +
    e.docNo + '），花了 ' + _b436Money(e.totalYuan) + '；当时仓里 ' +
    e.batchCountBefore + ' 批，临期 ' + e.nearCountBefore +
    ' 批、过期 ' + e.expiredCountBefore + ' 批，临期货值约 ' +
    _b436Money(e.nearValueBefore) + '。眼下仓里 ' + g.batchCount +
    ' 批，临期 ' + g.nearCount + ' 批、过期 ' + g.expiredCount +
    ' 批，临期货值约 ' + _b436Money(g.nearValueYuan) + '。' +
    (due ? '两头只摆对照，批次变了有进货、用料、报损这些缘故，不都算到这一笔头上。'
      : _b436Date(e.day + _b436Params.coolDays) + '回看当时与眼下对照。');
  return { docNo: e.docNo, kind: e.kind, kindName: e.kindName,
    day: e.day, dateTxt: _b436Date(e.day), totalYuan: e.totalYuan,
    batchCountBefore: e.batchCountBefore,
    nearCountBefore: e.nearCountBefore,
    expiredCountBefore: e.expiredCountBefore,
    nearValueBefore: e.nearValueBefore,
    due: due, text: text };
}
function _b436Review(st, book, today) {
  var history = st ? st.entries.map(function (e) {
    return _b436EntryView(e, book, today);
  }) : [];
  var bucket = function (fromDay, toDay) {
    var rows = history.filter(function (e) {
      return e.day > fromDay && e.day <= toDay;
    });
    return { count: rows.length,
      totalYuan: rows.reduce(function (n, e) { return n + e.totalYuan; }, 0) };
  };
  var recent = bucket(today - _b436Params.windowDays, today);
  var earlier = bucket(today - _b436Params.windowDays * 2,
    today - _b436Params.windowDays);
  var text = history.length
    ? '近一个月亲手办过 ' + recent.count + ' 回、花了 ' +
      _b436Money(recent.totalYuan) + '；再往前一个月办过 ' +
      earlier.count + ' 回、花了 ' + _b436Money(earlier.totalYuan) +
      '。回看只摆当时与眼下对照，不都算到哪一笔头上。'
    : '还没亲手办过临期食材先用调拨或批次盘点核查；哪批临期了，就亲手办一回，一个月后回看。';
  return { history: history, recent: recent, earlier: earlier, text: text };
}
function batch436View(selInv) {
  var P = _b436Params;
  var today = _b436Day();
  var cash = _b436Cash();
  var st = _b436Peek();
  var book = _b436Book(today);
  var want = selInv != null && selInv !== '' ? String(selInv) : _b436SelInv;
  var sel = null;
  book.rows.forEach(function (r) { if (!sel && r.inv === want) sel = r; });
  if (!sel) sel = book.rows[0] || null;
  var g = book.group || { invCount: 0, batchCount: 0, nearCount: 0,
    expiredCount: 0, unknownCount: 0, nearValueYuan: 0,
    expiredValueYuan: 0, valueMissing: 0 };
  var missing = [];
  if (!book.known) {
    missing.push('库存账暂缺，仓里有几批先看不了，不编批次。');
  }
  if (book.known && !g.batchCount) {
    missing.push('仓里一味料的批次都没登记，没什么可办的，不编批数。');
  }
  if (g.unknownCount) {
    missing.push(g.unknownCount + ' 批保质天数暂缺，临期先判不了，读到多少摆多少。');
  }
  if (g.valueMissing) {
    missing.push(g.valueMissing + ' 批临期或过期货值因采购价暂缺没算进合计，不冒充全数。');
  }
  if (cash == null) {
    missing.push('公司现金的账还没对上，干预要花多少、够不够付先看不了。');
  }
  var review = _b436Review(st, book, today);
  var text = !book.known
    ? '库存账还没对上，仓里有几批、哪批临期先看不了，不编来路。'
    : '仓里 ' + g.invCount + ' 味料、一共 ' + g.batchCount +
      ' 批，临期 ' + g.nearCount + ' 批（货值约 ' +
      _b436Money(g.nearValueYuan) + '）、过期 ' + g.expiredCount +
      ' 批（货值约 ' + _b436Money(g.expiredValueYuan) + '）。' +
      (cash == null ? '' : '公司现金眼下 ' + _b436Money(cash) + '。');
  return {
    known: book.known && g.batchCount > 0,
    day: today, dateTxt: _b436Date(today), cashYuan: cash,
    group: g, rows: book.rows.slice(0, P.topRows),
    allRows: book.rows, selInv: sel ? sel.inv : '', sel: sel,
    steps: { transfer: _b436Step('transfer', today, cash, book, st),
      count: _b436Step('count', today, cash, book, st) },
    history: review.history, review: review,
    missing: missing, text: text,
  };
}
function _b436Gate(fee, opts, what) {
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
      _b436Money(fee) + '，没确认之前一分钱不动。',
  };
}
function _b436GateRollback(opts) {
  try {
    if (typeof governanceMajorGateRollback === 'function') {
      governanceMajorGateRollback(opts);
    }
  } catch (e) {}
}
function _b436GateCommit(opts) {
  try {
    if (typeof governanceMajorGateCommit === 'function') {
      governanceMajorGateCommit(opts);
    }
  } catch (e) {}
}
/* 公司现金一处出钱：临期食材先用调拨与批次盘点核查的
 * 办事费只从这里走，misc 科目、挂本卡编号。付不出去
 * 整笔不动。 */
function _b436PayCompany(total, why) {
  try {
    return !!(typeof GAME !== 'undefined' && GAME.mut && GAME.mut.money &&
      typeof GAME.mut.money.spend === 'function' &&
      GAME.mut.money.spend(total, why,
        { acct: 'misc', bizRef: { type: 'batch436', id: 'hq' },
          memo: why }));
  } catch (e) { return false; }
}
function _b436RefundCompany(total, docNo) {
  try {
    var why = '办事费退回（单号 ' + docNo + '）';
    return !!(typeof GAME !== 'undefined' && GAME.mut && GAME.mut.money &&
      typeof GAME.mut.money.earn === 'function' &&
      GAME.mut.money.earn(total, why,
        { acct: 'misc', bizRef: { type: 'batch436', id: 'hq' },
          memo: why }));
  } catch (e) { return false; }
}
function _b436RecordAlive(docNo) {
  var st = _b436Peek();
  return !!(st && Array.isArray(st.entries) &&
    st.entries.some(function (e) { return e.docNo === docNo; }));
}

/* ---------- 亲手干预：临期食材先用调拨 / 批次盘点核查（两步确认） ---------- */
function batch436Help(kindName, confirmed, opts) {
  opts = (opts && typeof opts === 'object' && !Array.isArray(opts)) ? opts : {};
  var kind = _b436KindId(kindName);
  if (!kind) {
    return _b436Reject('kind',
      '没认出办哪一件，先选临期食材先用调拨还是批次盘点核查再办，钱一分没动。');
  }
  var today = _b436Day();
  var view = batch436View();
  var step = view.steps[kind];
  if (!step.can) {
    return _b436Reject('help',
      '这一回先办不了：' + step.why + '，钱一分没动。',
      { kind: kind, totalYuan: step.totalYuan });
  }
  var g = view.group;
  var confirmKey = kind + ':' + step.totalYuan + ':' + today + ':' +
    g.batchCount + ':' + g.nearCount + ':' + g.expiredCount + ':' +
    g.nearValueYuan + ':' + view.cashYuan;
  var askedKey = _b436Confirm;
  var yesKey = typeof confirmed === 'string' ? confirmed
    : confirmed === true ? askedKey : '';
  if (!yesKey || !askedKey) {
    _b436Confirm = confirmKey;
    return _b436Reject('confirm',
      '真要' + step.kindName + '吗？仓里一共 ' + g.batchCount +
      ' 批，临期 ' + g.nearCount + ' 批、过期 ' + g.expiredCount +
      ' 批，临期货值约 ' + _b436Money(g.nearValueYuan) + '。' +
      (kind === 'transfer'
        ? '把临期批次排到先出、先用的位置调拨到用得上的门店，办事底钱 '
        : '把仓里批次挨批盘点核查一遍，量、采购价、保质日子对上，办事底钱 ') +
      _b436Money(step.baseYuan) + '、跑动花费 ' +
      _b436Money(step.subYuan) + '，一共 ' +
      _b436Money(step.totalYuan) +
      '，钱从公司现金出。这一笔只记你亲手办过这件事和当时批次的样子，' +
      '不改仓里量、不替门店报损，同一批货不算两遍。' +
      '一个月后回看当时与眼下对照。想好了再确认，什么都还没变。',
      { needConfirm: true, kind: kind,
        confirmed: confirmKey, confirmKey: confirmKey,
        batchCount: g.batchCount, nearCount: g.nearCount,
        totalYuan: step.totalYuan });
  }
  if (yesKey !== askedKey || yesKey !== confirmKey) {
    var askedYuan = +String(askedKey).split(':')[1];
    _b436Confirm = confirmKey;
    return _b436Reject('confirm',
      '这一回和刚才问你时对不上了：刚才一共 ' +
      _b436Money(isFinite(askedYuan) ? askedYuan : 0) + '，眼下一共 ' +
      _b436Money(step.totalYuan) +
      '，日子或批次的样子也可能变了，钱一分没动。照眼下再确认一遍，确认了才办。',
      { needConfirm: true, kind: kind,
        confirmed: confirmKey, confirmKey: confirmKey,
        askedYuan: isFinite(askedYuan) ? askedYuan : null,
        totalYuan: step.totalYuan });
  }
  var gateOpts = {
    confirm: true, founderConfirmed: opts.founderConfirmed === true,
  };
  var gate = _b436Gate(step.totalYuan, gateOpts, '这一回干预');
  if (gate) { _b436Msg = gate.msg; return gate; }
  var hadKey = _b436HasState();
  var st = _b436Ensure();
  var undoKey = function () {
    if (!hadKey) {
      try { delete GAME.state.cross.batch436; } catch (e) {}
    }
  };
  if (!st) {
    _b436GateRollback(gateOpts);
    return _b436Reject('state', '眼下记不下这一笔，过会儿再试，钱一分没动。');
  }
  var fresh = batch436View();
  var freshStep = fresh.steps[kind];
  if (!freshStep.can || freshStep.totalYuan !== step.totalYuan ||
      fresh.group.batchCount !== g.batchCount ||
      fresh.group.nearCount !== g.nearCount ||
      fresh.group.expiredCount !== g.expiredCount ||
      fresh.group.nearValueYuan !== g.nearValueYuan ||
      fresh.cashYuan !== view.cashYuan) {
    undoKey();
    _b436GateRollback(gateOpts);
    return _b436Reject('help',
      '眼下的批次和刚才对不上，先不办，钱一分没动。', { kind: kind });
  }
  st = _b436Ensure() || st;
  var seq = _b436NextSeq(st);
  var docNo = _b436DocPrefix[kind] + '-' + _b436Ymd(today) + '-' +
    String(seq).padStart(3, '0');
  var basis = '仓里 ' + g.batchCount + ' 批，临期 ' + g.nearCount +
    ' 批、过期 ' + g.expiredCount + ' 批，临期货值约 ' +
    _b436Money(g.nearValueYuan) + '；亲手办' + step.kindName +
    '，底钱 ' + _b436Money(step.baseYuan) + '、跑动花费 ' +
    _b436Money(step.subYuan) + '，钱从公司现金出，不改仓里量。';
  var why = step.kindName + ' 批次' + g.batchCount +
    '批 临期' + g.nearCount + '批 过期' + g.expiredCount +
    '批 临期货值' + g.nearValueYuan + '元（单号 ' + docNo + '）';
  if (!_b436PayCompany(step.totalYuan, why)) {
    undoKey();
    _b436GateRollback(gateOpts);
    return _b436Reject('settle',
      '这一回的钱没能付出去，干预没办成，钱一分没动，稍后再试。',
      { kind: kind });
  }
  st.seq = Math.max(Math.min(st.seq || 0, 999999999), seq);
  st.entries.unshift({
    id: 'batch436-' + seq, docNo: docNo, kind: kind,
    kindName: step.kindName,
    batchCountBefore: g.batchCount,
    nearCountBefore: g.nearCount,
    expiredCountBefore: g.expiredCount,
    nearValueBefore: g.nearValueYuan,
    baseYuan: step.baseYuan, subYuan: step.subYuan,
    totalYuan: step.totalYuan,
    day: today, basis: basis, seqNo: seq, verified: true,
  });
  var cleaned = _b436Peek();
  if (cleaned) GAME.state.cross.batch436 = cleaned;
  if (!_b436RecordAlive(docNo)) {
    var refunded = _b436RefundCompany(step.totalYuan, docNo);
    _b436GateRollback(gateOpts);
    undoKey();
    _b436Confirm = '';
    return _b436Reject('settle',
      refunded
        ? '这一回的账没能记稳，办事费已退回公司现金，先不办，稍后再试。'
        : '这一回的账没能记稳，办事费退回也失败了，先别重复办，核对公司现金流水（单号 ' + docNo + '）再说。',
      { kind: kind });
  }
  _b436GateCommit(gateOpts);
  _b436Confirm = '';
  _b436Msg = '✓ ' + _b436Date(today) + '，办了' + step.kindName +
    '（单号 ' + docNo + '），花了 ' + _b436Money(step.totalYuan) +
    '（底钱 ' + _b436Money(step.baseYuan) + '、跑动花费 ' +
    _b436Money(step.subYuan) + '）；当时仓里 ' + g.batchCount +
    ' 批，临期 ' + g.nearCount + ' 批、过期 ' + g.expiredCount +
    ' 批，' + _b436Date(today + _b436Params.coolDays) +
    '回看当时与眼下对照。两件合算隔三十天再办下一回。';
  return {
    ok: true, docNo: docNo, kind: kind, kindName: step.kindName,
    batchCountBefore: g.batchCount,
    nearCountBefore: g.nearCount,
    expiredCountBefore: g.expiredCount,
    nearValueBefore: g.nearValueYuan,
    baseYuan: step.baseYuan, subYuan: step.subYuan,
    totalYuan: step.totalYuan,
    dateTxt: _b436Date(today), basis: basis, msg: _b436Msg,
  };
}
function batch436Act(act, arg, confirmed) {
  var kind = _b436KindId(act);
  if (kind) {
    return batch436Help(kind,
      confirmed === true || typeof confirmed === 'string'
        ? confirmed : false,
      { founderConfirmed: !!(arg && typeof arg === 'object' &&
          arg.founderConfirmed === true) });
  }
  return { ok: false, reason: 'act', msg: '这件事先不做，仓里的批次慢慢看。' };
}

/* ---------- 卡片：库存真批次（只看不落键） ---------- */
function _b436BtnStyle(disabled, active) {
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
function _b436HeadStyle() {
  return 'margin-top:10px;font-weight:700;color:#E8C87E;overflow-wrap:anywhere';
}
function _b436SubStyle() {
  return 'opacity:.82;font-size:12px;color:#D8E2DC;overflow-wrap:anywhere';
}
function _b436RowHtml(label, amountTxt, note) {
  return '<div style="box-sizing:border-box;display:flex;flex-wrap:wrap;' +
    'justify-content:space-between;gap:4px 12px;min-width:0;' +
    'padding:4px 0;border-top:1px solid rgba(216,178,106,.28)">' +
    '<span style="flex:1 1 160px;min-width:0;overflow-wrap:anywhere">' +
    _b436Esc(label) +
    (note ? ' <span style="' + _b436SubStyle() + '">' +
      _b436Esc(note) + '</span>' : '') +
    '</span><span style="flex:0 1 auto;min-width:0;text-align:right;' +
    'font-weight:700;overflow-wrap:anywhere;color:#E8C87E">' +
    _b436Esc(amountTxt) + '</span></div>';
}
function batch436CardHTML() {
  var view = batch436View();
  var html = '<div class="batch436-card" style="' +
    'box-sizing:border-box;min-width:0;overflow-wrap:anywhere;' +
    'background:linear-gradient(165deg,rgba(20,36,44,.92),' +
    'rgba(24,42,50,.88) 58%,rgba(18,32,40,.92));' +
    'backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);' +
    'border:1px solid rgba(216,178,106,.45);' +
    'border-left:4px solid #C99A3C;border-radius:16px;' +
    'padding:12px;color:#F3EAD8">';
  html += '<div style="font-weight:700;font-size:15px">库存真批次</div>';
  html += '<div style="' + _b436SubStyle() + '">' +
    '仓里哪批货先到期、哪批快放不住，一眼看清；账上没记的明说暂缺。' +
    '</div>';
  if (_b436Msg) {
    html += '<div role="status" style="margin:6px 0;overflow-wrap:anywhere">' +
      _b436Esc(_b436Msg) + '</div>';
  }
  html += '<div style="margin:6px 0;overflow-wrap:anywhere">' +
    _b436Esc(view.text) + '</div>';
  html += '<div style="' + _b436HeadStyle() + '">▲ 按食材看批次，挑一味细看</div>';
  if (!view.rows.length) {
    html += '<div style="' + _b436SubStyle() + ';padding:2px 0">' +
      '库存账暂缺，这里先空着，不编哪一批货。' + '</div>';
  }
  var rowsShown = (_b436ShowAll && view.allRows) ? view.allRows : view.rows;
  if (view.allRows && view.allRows.length > view.rows.length) {
    html += '<div style="' + _b436SubStyle() + ';padding:2px 0">' +
      (_b436ShowAll
        ? '仓里一共 ' + view.allRows.length + ' 味料，全摆出来了。'
        : '先摆最要紧的 ' + view.rows.length + ' 味，还有 ' +
          (view.allRows.length - view.rows.length) +
          ' 味没摆出来。') + '</div>';
    html += '<button type="button" data-b436-act="more" style="' +
      _b436BtnStyle(false, _b436ShowAll) + '">' +
      (_b436ShowAll ? '收起，只看最要紧的 ' + view.rows.length + ' 味'
        : '展开全部 ' + view.allRows.length + ' 味，挨个都能选') +
      '</button>';
  }
  rowsShown.forEach(function (r) {
    var active = r.inv === view.selInv;
    var mark = r.expiredCount ? '✕ ' : r.nearCount ? '▲ ' : '● ';
    html += '<div style="box-sizing:border-box;min-width:0;padding:5px 0;' +
      'border-top:1px solid rgba(216,178,106,.28)">';
    html += _b436RowHtml(
      mark + r.inv,
      (r.stockQty != null
        ? '仓里 ' + _b436QtyTxt(r.stockQty) + (r.unit || '')
        : '仓里量暂缺'),
      [r.batchCount + ' 批',
        r.shelfDays ? '保质 ' + r.shelfDays + ' 天' : '保质天数暂缺',
        r.dailyUse ? '日耗 ' + _b436QtyTxt(r.dailyUse) + (r.unit || '') : '日耗暂缺',
        r.coverDays != null ? '能供约 ' + r.coverDays + ' 天' : '',
        r.nearCount ? '临期 ' + r.nearCount + ' 批' : '',
        r.expiredCount ? '过期 ' + r.expiredCount + ' 批' : '',
      ].filter(Boolean).join('，'));
    html += '<button type="button" data-b436-act="sel|' +
      _b436Esc(encodeURIComponent(r.inv)) +
      '" aria-pressed="' + (active ? 'true' : 'false') + '" style="' +
      _b436BtnStyle(false, active) + '">' +
      (active ? '● 正在看这一味' : '◆ 看这一味') + ' · ' +
      _b436Esc(r.inv) + '</button>';
    html += '</div>';
  });
  if (view.sel) {
    var sel = view.sel;
    html += '<div style="' + _b436HeadStyle() + '">☰ ' +
      _b436Esc(sel.inv) + '的批次，先到期先出</div>';
    sel.batches.forEach(function (b) {
      html += _b436RowHtml(
        b.statusTxt + ' · ' + b.fefoTxt,
        _b436QtyTxt(b.remainQty) + (sel.unit || '') + ' · ' + b.priceTxt +
          (sel.unit ? '/' + sel.unit : ''),
        [b.docNo ? '采购单 ' + b.docNo : '采购单号暂缺',
          b.supName ? '供应商' + b.supName : '',
          b.storeTxt ? '送到' + b.storeTxt : '',
          b.remainCapped ? '剩量照仓里现有量分摊' : '',
          b.inTxt + '到货',
          '保质到' + b.expiryTxt,
          b.atRiskQty > 0
            ? '临期或过期量约 ' + _b436QtyTxt(b.atRiskQty) + (sel.unit || '') +
              (b.atRiskValueYuan != null
                ? '，货值约 ' + _b436Money(b.atRiskValueYuan) : '，货值暂缺')
            : '',
          b.finishTxt,
        ].filter(Boolean).join('，'));
    });
    html += '<div style="' + _b436SubStyle() + ';padding:2px 0">' +
      _b436Esc(sel.use.txt) + '。</div>';
    sel.missing.forEach(function (m) {
      html += '<div style="' + _b436SubStyle() + ';padding:2px 0">' +
        _b436Esc(m) + '</div>';
    });
  }
  view.missing.forEach(function (m) {
    html += '<div style="' + _b436SubStyle() + ';padding:2px 0">' +
      _b436Esc(m) + '</div>';
  });
  html += '<div style="' + _b436HeadStyle() + '">¥ 亲手办一回</div>';
  html += '<div style="margin:4px 0;overflow-wrap:anywhere">' +
    '钱从公司现金出；这一笔只记办的事与当时批次的样子，不改仓里量，一个月后回看对照。' +
    '</div>';
  _b436Kinds.forEach(function (kind) {
    var step = view.steps[kind];
    var confirming = _b436Confirm.indexOf(kind + ':') === 0;
    html += '<div style="display:flex;flex-wrap:wrap;min-width:0">';
    if (confirming) {
      html += '<span style="flex:1 1 220px;min-width:0;margin:4px 0;' +
        'overflow-wrap:anywhere">真要' + step.kindName + '吗？一共 ' +
        _b436Money(step.totalYuan) + '，钱从公司现金出。</span>';
      html += '<button type="button" data-b436-act="yes|' + kind +
        '" style="' + _b436BtnStyle(false, true) + '">¥ 就这样办</button>';
      html += '<button type="button" data-b436-act="no" style="' +
        _b436BtnStyle(false, false) + '">✦ 再想想</button>';
    } else {
      html += '<button type="button" data-b436-act="ask|' + kind + '"' +
        (step.can ? '' : ' disabled') + ' style="' +
        _b436BtnStyle(!step.can, false) + '">¥ ' + step.kindName +
        ' · ' + _b436Money(step.totalYuan) + '</button>';
    }
    html += '</div>';
    html += '<div style="' + _b436SubStyle() + ';padding:2px 0">' +
      step.kindName + '，底钱 ' + _b436Money(step.baseYuan) +
      '、跑动花费 ' + _b436Money(step.subYuan) + '；' +
      _b436Esc(step.why) + '。</div>';
  });
  html += '<div style="' + _b436HeadStyle() + '">☰ 一个月回看</div>';
  html += '<div style="margin:4px 0;overflow-wrap:anywhere">' +
    _b436Esc(view.review.text) + '</div>';
  if (view.history.length > 6) {
    html += '<div style="' + _b436SubStyle() + ';padding:2px 0">' +
      '一共办过 ' + view.history.length + ' 回，先摆最近 6 回，还有 ' +
      (view.history.length - 6) + ' 回更早的没摆出来。</div>';
  }
  view.history.slice(0, 6).forEach(function (e) {
    html += '<div style="' + _b436SubStyle() + ';padding:2px 0">' +
      _b436Esc(e.text) + '</div>';
  });
  html += '</div>';
  return html;
}
function batch436Bind(root, rerender) {
  if (!root || !root.querySelectorAll) return;
  var done = function (m) {
    _b436Msg = m || '';
    if (typeof rerender === 'function') rerender();
    else if (root) { root.innerHTML = batch436CardHTML(); batch436Bind(root); }
  };
  root.querySelectorAll('[data-b436-act]').forEach(function (b) {
    if (b._b436Bound) return; /* 同一按钮绑两次会点一次办两遍 */
    b._b436Bound = true;
    b.addEventListener('click', function () {
      var act = String(b.getAttribute('data-b436-act') || '');
      var parts = act.split('|');
      var r = null;
      var decode = function (v) {
        try { return decodeURIComponent(v || ''); } catch (e) { return v || ''; }
      };
      if (act === 'more') {
        _b436ShowAll = !_b436ShowAll;
        done('');
        return;
      } else if (parts[0] === 'sel') {
        _b436SelInv = decode(parts[1]);
        _b436Confirm = '';
        done('');
        return;
      } else if (parts[0] === 'ask') {
        r = batch436Help(parts[1]);
        if (!r || !r.needConfirm) _b436Confirm = '';
      } else if (parts[0] === 'yes') {
        r = batch436Help(parts[1], _b436Confirm,
          { founderConfirmed: true });
        if (!r || !r.needConfirm) _b436Confirm = '';
      } else if (act === 'no') {
        _b436Confirm = '';
        done('先不办，钱还留在公司现金里，仓里的批次照原样记着。');
        return;
      }
      done(r && r.msg);
    });
  });
}
function batch436Mount(el, rerender) {
  if (!el || typeof document === 'undefined' || !document.createElement) return false;
  var card = document.createElement('div');
  card.className = 'miniCard glass';
  card.style.marginBottom = '12px';
  card.innerHTML = '<h4>库存真批次</h4><div id="batch436CardBox"></div>';
  el.appendChild(card);
  var box = card.querySelector ? card.querySelector('#batch436CardBox') : null;
  if (!box) return false;
  var draw = function () {
    box.innerHTML = batch436CardHTML();
    batch436Bind(box, typeof rerender === 'function' ? rerender : draw);
  };
  draw();
  return true;
}
/* ================= 库存真批次结束 v4.36 ================= */
