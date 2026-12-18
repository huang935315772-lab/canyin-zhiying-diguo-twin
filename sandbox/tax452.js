/* ================= 增值税：小规模还是一般纳税人（sandbox/tax452.js）v4.52 =================
 * 阶段二税制用工成本第一步（照 design-history/
 * CHINA-TAX-LABOR-COST.md「增值税与附加税：区分小
 * 规模纳税人与一般纳税人」）：总部卡上摆纳税人身
 * 份、各店与本月营收流水、距年应税销售额登记线多
 * 远、附加税怎么叠、进项抵扣账到哪一步；老板亲手
 * 办一件事，钱真从公司现金出、留单号凭证；一个月
 * 后回看当时与眼下对照。开局零变化：只看不落键、
 * 不改既有数值口径、不替财务那本账改身份。
 *   ① 只读现账，暂缺明说：纳税人身份读财务现账
 *      （SIM.tax.taxpayerType，一般/小规模），账上
 *      没记或记的不是这两类就明说暂缺，不假称身
 *      份。各店与本月营收读总账门店营收科目
 *      rev_store 净额（退款冲减照净额，流水没读完
 *      明说不完整），对不上门店的流水单列没分到
 *      店，不摊进各店；某店本月还没记到流水明说
 *      暂缺，不写 0 冒充真记。进项抵扣：逐店进项
 *      发票台账账上没有，明说暂缺；待申报增值税单
 *      上写明的销项进项、账上挂的留抵，照原账摆。
 *   ② 税率照官方政策摆，不编：餐饮服务一般纳税人
 *      适用 6% 税率，销项减进项算应纳；小规模征
 *      收率 3%，现行阶段性政策减按 1% 征收（政策
 *      期限至 2027年12月31日，期满以届时政策为
 *      准），小规模进项不抵扣。年应税销售额登记
 *      标准 500 万元（连续 12 个月或 4 个季度累
 *      计），超过要登记为一般纳税人。距登记线多远
 *      照近十二个月营收流水净额推算，标明推算口
 *      径：流水净额未拆含税不含税、未扣免税项目，
 *      正式应税销售额以申报口径为准，推算不等于
 *      认定。附加税以实际缴纳的增值税为计税依
 *      据：城建税按所在地市区 7%、县城建制镇 5%、
 *      其他地区 1%，教育费附加 3%、地方教育附加
 *      2%；各店所在地档位账上没单独记，明说暂缺，
 *      不替哪家店选档。
 *   ③ 亲手办一件事二选一：请税务顾问核一遍纳税人
 *      身份与登记线，或逐店对细进项发票台账。先问
 *      一句确认了才真办，钱只从公司现金一处出
 *      （misc 科目、挂本卡编号）留单号，只记办的
 *      事与当时账面的样子，不改纳税人身份、不改营
 *      收流水，同一笔钱不算两遍。办哪件只认真实
 *      账：要有门店名单、本月营收流水读得到，账暂
 *      缺就不花这笔钱。单号前缀 TA/TE（2026-12-19
 *      grep 核过 sandbox 内无占用；TB 已被
 *      employee362 占用，不用）。
 *   ④ 两件事合算隔三十天再办下一件；账暂缺、现金
 *      不够整笔不动明说为什么；大额另过既有重大事
 *      项核对，没确认一分不动。两步确认记金额、日
 *      子与当时账面的样子，变价、隔日或样子变了拒
 *      绝重确认不扣款；重复点击被冷却挡下，不双
 *      扣。一个月回看只读现账对照，只看变化不归
 *      因。
 * 状态挂 GAME.state.cross.tax452（格式仍为 1），懒
 * 建只看不落键，旧档照常打开。读档清洗白名单验
 * 真：记录须与公司流水凭证对得上才留（流水已滚动
 * 淘汰的除外），假记录抢不走凭证；entries 丢失但
 * 凭证还在时照凭证重建，冷却与单号不失效重扣；已
 * 退回的不复活。
 * 文案只写游戏世界里的事，日期年月日，按钮不小于
 * 44px。
 * 集成（集成组）：
 *   - 拼版位置：排在 meeting451.js 之后（无硬依
 *     赖，守卫 typeof；财务现账 SIM.tax 在场才
 *     读）；加块同步改前一区块 end，并同步 twin
 *     仓库 sandbox/ 镜像再拼版；
 *   - 总部 hq.js 加 tax452Box 容器调
 *     tax452Mount(容器)，卡上按钮由本文件自己绑
 *     定处理；
 *   - save.js 登记豁免一行（豁免表加 tax452: 1）
 *     与恢复一行（tax452Restore(_saveClone(
 *     g.cross.tax452))，旧档传 undefined 清残
 *     留）；
 *   - 旧 chain 文件排除表回补新词「请税务顾问核一
 *     遍纳税人身份与登记线|逐店对细进项发票台
 *     账」，本卡流水不进旧链花费重复算（防双计词
 *     表）。
 * 函数名查重：tax452 / _t452 前缀在 sandbox 内无
 * 重名（2026-12-19 grep 核过）。 */
var _t452Params = {
  coolDays: 30,           /* 两件事合算隔这么久再办下一件 */
  windowDays: 30,         /* 回看对照：近一个月对再往前一个月 */
  entryCap: 60,           /* 办事记录留最近这么多笔 */
  topRows: 8,             /* 卡上先摆本月营收最高的这么多家店 */
  registerLineYuan: 5000000, /* 年应税销售额登记标准五百万元 */
  /* 办事花费照有档案的门店数算，都有封顶。 */
  advisor: { baseYuan: 3000, perYuan: 30, capYuan: 6000 },
  invoice: { baseYuan: 1500, perYuan: 25, capYuan: 4000 },
};
var _t452Kinds = ['advisor', 'invoice'];
var _t452KindNames = { advisor: '请税务顾问核一遍纳税人身份与登记线',
  invoice: '逐店对细进项发票台账' };
var _t452DocPrefix = { advisor: 'TA', invoice: 'TE' };
var _t452Msg = '';
var _t452Confirm = '';   /* 先问一句时记下事、金额、日子与当时样子，只记在眼前 */
var _t452ShowAll = false; /* 展开全部店，只存页面变量 */

/* ---------- 小工具 ---------- */
function _t452Esc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
  });
}
function _t452Num(v, lo, hi, dft) {
  var n = +v;
  if (!isFinite(n)) return dft;
  return Math.max(lo, Math.min(hi, n));
}
function _t452Day() {
  try {
    var d = +GAME.state.time.day;
    if (isFinite(d) && d >= 1 && d <= 100000) return Math.floor(d);
  } catch (e) {}
  try { return (typeof gDay !== 'undefined' && isFinite(+gDay)) ? Math.floor(+gDay) : 214; }
  catch (e) { return 214; }
}
/* 日历锚点：第 1 天 = 2026年5月4日（store.js 唯一来源） */
function _t452DateObj(day) {
  var dt = new Date(2026, 4, 4 + (Math.floor(day) - 1));
  try { if (typeof gameDate === 'function') dt = gameDate(day); } catch (e) {}
  return dt;
}
function _t452Date(day) {
  try { if (typeof fmtDate === 'function') return fmtDate(day); } catch (e) {}
  var dt = _t452DateObj(day);
  return dt.getFullYear() + '年' + (dt.getMonth() + 1) + '月' + dt.getDate() + '日';
}
function _t452Ym(day) {
  var dt = _t452DateObj(day);
  return dt.getFullYear() + '-' + String(dt.getMonth() + 1).padStart(2, '0');
}
function _t452Ymd(day) {
  var dt = _t452DateObj(day);
  return dt.getFullYear() + String(dt.getMonth() + 1).padStart(2, '0') +
    String(dt.getDate()).padStart(2, '0');
}
function _t452Money(yuan) {
  var n = Math.round(+yuan || 0);
  return (n < 0 ? '-¥' : '¥') + Math.abs(n).toLocaleString('zh-CN');
}
function _t452State() {
  try {
    return (typeof GAME !== 'undefined' && GAME && GAME.state &&
      typeof GAME.state === 'object') ? GAME.state : null;
  } catch (e) { return null; }
}
function _t452IsObj(v) { return !!v && typeof v === 'object' && !Array.isArray(v); }
function _t452ReadNum(v, lo, hi) {
  if (typeof v !== 'number' || !isFinite(v)) return null;
  if (v < lo || v > hi) return null;
  return v;
}
function _t452Cash() {
  var st = _t452State();
  var c = st && st.money ? st.money.cash : null;
  return (typeof c === 'number' && isFinite(c)) ? c : null;
}
function _t452Reject(reason, msg, extra) {
  var r = { ok: false, reason: reason, msg: msg };
  if (extra) Object.keys(extra).forEach(function (k) { r[k] = extra[k]; });
  _t452Msg = msg;
  return r;
}
function _t452KindId(v) {
  if (_t452Kinds.indexOf(v) >= 0) return v;
  var hit = null;
  _t452Kinds.forEach(function (k) {
    if (_t452KindNames[k] === v) hit = k;
  });
  return hit;
}
/* 办事花费：照有档案的门店数算跑动花费，封顶；清洗
 * 时照同一规矩重算对平。 */
function _t452Cost(kind, stores) {
  var kp = _t452Params[kind];
  var sub = kp.perYuan * Math.min(200, Math.max(0, Math.round(+stores || 0)));
  var total = Math.min(kp.capYuan, kp.baseYuan + sub);
  return { baseYuan: kp.baseYuan, subYuan: total - kp.baseYuan,
    totalYuan: total };
}
function _t452HasState() {
  try {
    return !!(typeof GAME !== 'undefined' && GAME.state && GAME.state.cross &&
      GAME.state.cross.tax452 &&
      typeof GAME.state.cross.tax452 === 'object' &&
      !Array.isArray(GAME.state.cross.tax452));
  } catch (e) { return false; }
}
function _t452Blank(today) {
  return { v: 1, seq: 0, engagedDay: today, entries: [] };
}
function _t452NextSeq(st0) {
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
function _t452TaxpayerTxt(type) {
  return type === 'general' ? '一般纳税人'
    : type === 'small' ? '小规模纳税人' : '暂缺';
}
/* 公司流水里对得上凭证的办事记录：单号、日子、金额都
 * 对得上，摘要是办事那一处写下的那句，还认得出当时
 * 几家门店、本月营收、近十二个月营收、纳税人身份；
 * 清洗留记录时这类先留。已退回的同单号抵消，不复
 * 活。 */
function _t452JournalVerified() {
  var hits = [];
  var st = _t452State();
  var journal = st && st.money ? st.money.journal : null;
  if (!Array.isArray(journal)) return hits;
  journal.forEach(function (e) {
    if (!_t452IsObj(e)) return;
    var memo = String(e.memo || '');
    var kind = memo.indexOf(_t452KindNames.advisor + ' ') === 0 ? 'advisor'
      : memo.indexOf(_t452KindNames.invoice + ' ') === 0 ? 'invoice' : '';
    if (!kind) return;
    var m = /(?:TA|TE)-(\d{8})-(\d{3,9})(?!\d)/.exec(memo);
    if (!m) return;
    var hM = new RegExp('^' + _t452KindNames[kind] +
      ' 门店(\\d+)家 本月营收(-?\\d+|暂缺) 近年营收(-?\\d+|暂缺) ' +
      '身份(一般纳税人|小规模纳税人|暂缺)（单号 ' + m[0] + '）$').exec(memo);
    if (!hM) return;
    var biz = _t452IsObj(e.bizRef) ? e.bizRef : null;
    if (!biz || biz.type !== 'tax452' || String(biz.id) !== 'hq') return;
    hits.push({
      docNo: m[0], kind: kind,
      day: Math.floor(_t452Num(e.day, 0, 100000, 0)),
      amountYuan: Math.round(-_t452Num(e.amountC, -10000000000000, 0, 0) / 100),
      stores: +hM[1],
      monthRevYuan: hM[2] === '暂缺' ? null : +hM[2],
      yearRevYuan: hM[3] === '暂缺' ? null : +hM[3],
      taxpayerType: hM[4] === '一般纳税人' ? 'general'
        : hM[4] === '小规模纳税人' ? 'small' : null,
    });
  });
  journal.forEach(function (e) {
    if (!_t452IsObj(e)) return;
    var rm = /^办事费退回（单号 ([A-Z]{2}-\d{8}-\d{3,9})）$/
      .exec(String(e.memo || ''));
    if (!rm) return;
    var biz = _t452IsObj(e.bizRef) ? e.bizRef : null;
    if (!biz || biz.type !== 'tax452' || String(biz.id) !== 'hq') return;
    var amt = _t452Num(e.amountC, 0, 10000000000000, 0);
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
/* 坏档清洗：只认白名单格子。记录须种类对、花费照当时
 * 门店数重算对平、单号样子对且单号里的日子与记录日
 * 子对得上、日子不在往后。合格记录先全筛出来再排新
 * 旧截断，垃圾挤不掉真记录；重复单号优先留流水对得
 * 上的那笔。挨得比三十天还近的后到记录不留；单独塞
 * 的假日子不算数。只清洗已有状态，不给旧档添格。 */
function _t452Clean(st) {
  if (!st || typeof st !== 'object' || Array.isArray(st)) return null;
  var today = _t452Day();
  var P = _t452Params;
  var hits = _t452JournalVerified();
  var entries = [];
  var intOf = function (v, lo, hi) {
    var n = _t452ReadNum(v, lo, hi);
    return n == null ? null : Math.round(n);
  };
  /* 当时暂缺的营收照实记暂缺（null），不写 0 冒充真
   * 记；身份只认一般/小规模/暂缺。 */
  var snapOk = function (stores, monthRev, yearRev, taxpayerType) {
    return stores != null && stores >= 1 &&
      (monthRev == null ||
        (monthRev >= -100000000000 && monthRev <= 100000000000)) &&
      (yearRev == null ||
        (yearRev >= -100000000000 && yearRev <= 100000000000)) &&
      (taxpayerType == null || taxpayerType === 'general' ||
        taxpayerType === 'small');
  };
  var pushEntry = function (o) {
    var cost = _t452Cost(o.kind, o.storesBefore);
    entries.push({
      id: 'tax452-' + o.seqNo, docNo: o.docNo, kind: o.kind,
      kindName: _t452KindNames[o.kind],
      storesBefore: o.storesBefore,
      monthRevBefore: o.monthRevYuan,
      yearRevBefore: o.yearRevYuan,
      taxpayerBefore: o.taxpayerType,
      baseYuan: cost.baseYuan, subYuan: cost.subYuan,
      totalYuan: cost.totalYuan,
      day: o.day, basis: String(o.basis || '').slice(0, 240),
      seqNo: o.seqNo, verified: false,
    });
  };
  (Array.isArray(st.entries) ? st.entries : []).forEach(function (o) {
    if (!_t452IsObj(o)) return;
    var kind = _t452KindId(o.kind);
    if (!kind) return;
    var stores = intOf(o.storesBefore, 0, 100000);
    var monthRev = intOf(o.monthRevBefore, -100000000000, 100000000000);
    var yearRev = intOf(o.yearRevBefore, -100000000000, 100000000000);
    var taxpayerType = (o.taxpayerBefore === 'general' ||
      o.taxpayerBefore === 'small') ? o.taxpayerBefore : null;
    if (o.taxpayerBefore != null && !taxpayerType) return;
    if (!snapOk(stores, monthRev, yearRev, taxpayerType)) return;
    var day = Math.round(_t452Num(o.day, 0, 100000, 0));
    if (!(day >= 1) || day > today) return;
    var cost = _t452Cost(kind, stores);
    if (Math.round(_t452Num(o.baseYuan, 0, 1e12, 0)) !== cost.baseYuan ||
        Math.round(_t452Num(o.subYuan, 0, 1e12, 0)) !== cost.subYuan ||
        Math.round(_t452Num(o.totalYuan, 0, 1e12, 0)) !== cost.totalYuan) return;
    var docNo = String(o.docNo || '');
    var m = new RegExp('^' + _t452DocPrefix[kind] + '-(\\d{8})-(\\d{3,9})$')
      .exec(docNo);
    if (!m || m[1] !== _t452Ymd(day) || !(+m[2] >= 1)) return;
    pushEntry({ kind: kind, docNo: docNo, day: day, seqNo: +m[2],
      storesBefore: stores, monthRevYuan: monthRev,
      yearRevYuan: yearRev, taxpayerType: taxpayerType,
      basis: o.basis });
  });
  /* entries 丢失但流水凭证还在时，照凭证重建记录，冷
   * 却与单号不因存档丢格失效重扣。 */
  hits.forEach(function (h) {
    if (entries.some(function (e) { return e.docNo === h.docNo; })) return;
    if (h.refunded) return;
    if (!snapOk(h.stores, h.monthRevYuan, h.yearRevYuan,
        h.taxpayerType)) return;
    if (!(h.day >= 1) || h.day > today) return;
    var docM = new RegExp('^' + _t452DocPrefix[h.kind] +
      '-(\\d{8})-(\\d{3,9})$').exec(h.docNo);
    if (!docM || docM[1] !== _t452Ymd(h.day) || !(+docM[2] >= 1)) return;
    if (_t452Cost(h.kind, h.stores).totalYuan !== h.amountYuan) return;
    pushEntry({ kind: h.kind, docNo: h.docNo, day: h.day, seqNo: +docM[2],
      storesBefore: h.stores, monthRevYuan: h.monthRevYuan,
      yearRevYuan: h.yearRevYuan, taxpayerType: h.taxpayerType,
      basis: '' });
  });
  var hitsByDoc = Object.create(null);
  hits.forEach(function (h) {
    if (!h.refunded) (hitsByDoc[h.docNo] || (hitsByDoc[h.docNo] = [])).push(h);
  });
  var claimOk = function (h, e) {
    return h.docNo === e.docNo && h.day === e.day &&
      h.amountYuan === e.totalYuan && h.kind === e.kind &&
      h.stores === e.storesBefore &&
      h.monthRevYuan === e.monthRevBefore &&
      h.yearRevYuan === e.yearRevBefore &&
      h.taxpayerType === e.taxpayerBefore;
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
    var st0 = _t452State();
    var mo = st0 && _t452IsObj(st0.money) ? st0.money : null;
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
  var seq = Math.round(_t452Num(st.seq, 0, 999999999, 0));
  hits.forEach(function (h) {
    var hs = +(String(h.docNo).match(/-(\d{3,9})$/) || [])[1];
    if (hs >= 1) seq = Math.max(seq, hs);
  });
  entries.forEach(function (e) { seq = Math.max(seq, e.seqNo); });
  return {
    v: 1, seq: seq,
    engagedDay: Math.min(today,
      Math.round(_t452Num(st.engagedDay, 0, 100000, 0))),
    entries: entries,
  };
}
function _t452Peek() {
  if (!_t452HasState()) return null;
  try { return _t452Clean(GAME.state.cross.tax452); }
  catch (e) { return null; }
}
function _t452Ensure() {
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return null;
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object' ||
      Array.isArray(GAME.state.cross)) {
    GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  if (!_t452HasState()) GAME.state.cross.tax452 = _t452Blank(_t452Day());
  var clean = _t452Peek();
  if (clean) GAME.state.cross.tax452 = clean;
  return clean;
}
function tax452Restore(saved) {
  if (arguments.length === 0) return _t452Peek();
  _t452Msg = ''; _t452Confirm = ''; _t452ShowAll = false;
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return null;
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object' ||
      Array.isArray(GAME.state.cross)) {
    GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  if (saved && typeof saved === 'object' && !Array.isArray(saved)) {
    GAME.state.cross.tax452 =
      _t452Clean(JSON.parse(JSON.stringify(saved)));
  } else {
    delete GAME.state.cross.tax452;
  }
  return _t452Peek();
}

/* ---------- 读现账（只读，不落键、不替财务的账落键） ---------- */
function _t452SimTax() {
  try {
    var tx = (typeof SIM !== 'undefined' && SIM && SIM.tax &&
      typeof SIM.tax === 'object' && !Array.isArray(SIM.tax)) ? SIM.tax : null;
    return tx;
  } catch (e) { return null; }
}
/* 营收流水：本月与近十二个月（登记线推算用）同读总账
 * 门店营收科目 rev_store 净额，退款冲减照净额；按流
 * 水挂的门店对到各店，对不上门店的单列没分到店，不
 * 摊进各店。流水截断明说：只读前两万笔、月初或近十
 * 二个月内流水被账本滚动淘汰、单笔金额超限读不了，
 * 合计都不完整，不冒充真记。 */
function _t452RevBook(today, storeIds) {
  var st = _t452State();
  var journal = st && _t452IsObj(st.money) ? st.money.journal : null;
  if (!Array.isArray(journal)) return null;
  var ym = _t452Ym(today);
  var yearFrom = today - 365;
  var book = { monthYuan: 0, monthCount: 0, monthEntries: 0,
    yearYuan: 0, yearCount: 0, yearEntries: 0,
    byStore: Object.create(null),
    unassignedYuan: 0, unassignedCount: 0, unassignedEntries: 0,
    truncated: journal.length > 20000, overLimit: false,
    monthDropped: false, yearDropped: false };
  var droppedDay = st && _t452IsObj(st.money)
    ? +st.money.journalDroppedDay : NaN;
  var dt = _t452DateObj(today);
  var monthStartDay = Math.round(
    (new Date(dt.getFullYear(), dt.getMonth(), 1) -
     new Date(2026, 4, 4)) / 86400000) + 1;
  if (isFinite(droppedDay)) {
    book.monthDropped = droppedDay >= monthStartDay;
    book.yearDropped = droppedDay > yearFrom;
  }
  journal.slice(0, 20000).forEach(function (e) {
    if (!_t452IsObj(e) || !_t452IsObj(e.bizRef)) return;
    if (e.bizRef.type !== 'store' || e.acct !== 'rev_store') return;
    if (typeof e.day !== 'number' || !isFinite(e.day) ||
        e.day < 1 || e.day > today || e.day <= yearFrom) return;
    var amtC = _t452ReadNum(e.amountC, -20000000000, 20000000000);
    if (amtC == null) {
      if (typeof e.amountC === 'number' && isFinite(e.amountC) &&
          Math.abs(e.amountC) > 20000000000) book.overLimit = true;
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
    book.yearYuan += signed; book.yearEntries++;
    if (isRev) book.yearCount++;
    if (_t452Ym(Math.floor(e.day)) !== ym) return;
    book.monthYuan += signed; book.monthEntries++;
    if (isRev) book.monthCount++;
    var key = String(e.bizRef.id);
    if (storeIds[key]) {
      var rec = book.byStore[key] ||
        (book.byStore[key] = { netYuan: 0, revCount: 0, entries: 0 });
      rec.netYuan += signed; rec.entries++;
      if (isRev) rec.revCount++;
    } else {
      book.unassignedYuan += signed; book.unassignedEntries++;
      if (isRev) book.unassignedCount++;
    }
  });
  book.monthIncomplete = book.truncated || book.overLimit ||
    book.monthDropped;
  book.yearIncomplete = book.truncated || book.overLimit ||
    book.yearDropped;
  return book;
}
function _t452IncompleteTxt(book, year) {
  return book.truncated ? '流水太多没读完（只读了前两万笔，合计不完整）'
    : book.overLimit ? '有单笔金额超限没读完（合计不完整）'
    : year ? '近十二个月内流水已被账本滚动淘汰（只剩后半截，合计不完整）'
    : '本月月初流水已被账本滚动淘汰（只剩后半截，合计不完整）';
}
/* 进项抵扣账：逐店进项发票台账账上没有，明说暂缺；待
 * 申报增值税单上写明的销项进项、账上挂的留抵照原账
 * 摆（读法照 tax363）。 */
function _t452InputBook(tx) {
  var out = { known: false, outputYuan: null, inputYuan: null,
    counted: 0, carryoverYuan: null,
    text: '进项抵扣的细账暂缺：逐店进项发票台账还没建起来，眼下也没有写明销项进项的待申报增值税单，先不编进项数。' };
  if (tx && typeof tx.carryoverCredit === 'number' &&
      isFinite(tx.carryoverCredit)) {
    out.carryoverYuan = Math.max(0, Math.round(tx.carryoverCredit));
  }
  var pending = tx && Array.isArray(tx.pendingReturns)
    ? tx.pendingReturns : null;
  if (pending) {
    var outSum = 0, inSum = 0;
    pending.slice(0, 200).forEach(function (r) {
      if (!_t452IsObj(r) || r.kind !== 'vat') return;
      var detail = String(r.detail || '');
      var mo = /销项\s*([\d,]+)/.exec(detail);
      var mi = /进项\s*([\d,]+)/.exec(detail);
      if (!mo || !mi) return;
      outSum += Math.round(_t452Num(mo[1].replace(/,/g, ''), 0, 1000000000, 0));
      inSum += Math.round(_t452Num(mi[1].replace(/,/g, ''), 0, 1000000000, 0));
      out.counted++;
    });
    if (out.counted > 0) {
      out.known = true;
      out.outputYuan = outSum;
      out.inputYuan = inSum;
      out.text = '待申报增值税单上写明销项 ' + _t452Money(outSum) +
        '、进项 ' + _t452Money(inSum) + '（' + out.counted +
        ' 张单合计，照原单摆）；逐店进项发票台账还没建起来，' +
        '哪家店的进项发票齐不齐先看不了，明说暂缺。';
    }
  }
  if (out.carryoverYuan != null && out.carryoverYuan > 0) {
    out.text += '另有留抵 ' + _t452Money(out.carryoverYuan) +
      ' 挂在账上，往后申报时抵。';
  }
  return out;
}
function _t452Facts() {
  var st = _t452State();
  var today = _t452Day();
  var tx = _t452SimTax();
  var f = { today: today, cashYuan: _t452Cash(),
    taxpayerType: (tx && (tx.taxpayerType === 'general' ||
      tx.taxpayerType === 'small')) ? tx.taxpayerType : null,
    storesListed: null, storesOpen: null, rows: [],
    monthRevYuan: null, monthRevCount: null, monthIncomplete: false,
    yearRevYuan: null, yearRevCount: null, yearIncomplete: false,
    revMissingWhy: '', unassignedRevYuan: null, unassignedRevCount: 0,
    registerLineYuan: _t452Params.registerLineYuan,
    distanceYuan: null, overLine: null,
    input: _t452InputBook(tx) };
  f.taxpayerTxt = _t452TaxpayerTxt(f.taxpayerType);
  var list = st && _t452IsObj(st.stores) && Array.isArray(st.stores.list)
    ? st.stores.list : null;
  var storeIds = Object.create(null);
  var seen = Object.create(null);
  var stores = [];
  if (list) {
    list.slice(0, 2000).forEach(function (s) {
      if (!_t452IsObj(s) || s.id == null || seen[String(s.id)]) return;
      seen[String(s.id)] = true;
      storeIds[String(s.id)] = true;
      stores.push(s);
    });
    f.storesListed = stores.length;
    f.storesOpen = stores.filter(function (s) {
      return !s.status || s.status === '营业中';
    }).length;
  }
  var book = _t452RevBook(today, storeIds);
  if (!book) {
    f.revMissingWhy = '总账流水';
  } else {
    f.monthIncomplete = book.monthIncomplete;
    f.yearIncomplete = book.yearIncomplete;
    if (book.monthEntries) {
      f.monthRevYuan = book.monthYuan;
      f.monthRevCount = book.monthCount;
    }
    if (book.yearEntries) {
      f.yearRevYuan = book.yearYuan;
      f.yearRevCount = book.yearCount;
      f.distanceYuan = f.registerLineYuan - book.yearYuan;
      f.overLine = book.yearYuan > f.registerLineYuan;
    }
    if (!book.monthEntries && !book.yearEntries) {
      f.revMissingWhy = book.yearIncomplete
        ? '营收流水完整合计（' + _t452IncompleteTxt(book, true) + '）'
        : '堂食营收流水';
    } else if (book.monthIncomplete || book.yearIncomplete) {
      f.revMissingWhy = '营收流水完整合计（' +
        _t452IncompleteTxt(book, book.yearIncomplete) + '）';
    }
    if (book.unassignedEntries) {
      f.unassignedRevYuan = book.unassignedYuan;
      f.unassignedRevCount = book.unassignedCount;
    }
  }
  f.rows = stores.map(function (s) {
    var rec = book ? book.byStore[String(s.id)] || null : null;
    var name = String(s.name || '').trim().slice(0, 60) || '没名字的店';
    var city = String(s.city || '').trim().slice(0, 20);
    var status = String(s.status || '营业中').slice(0, 20);
    var revYuan = rec && rec.entries ? rec.netYuan : null;
    return { id: String(s.id), name: name, city: city, status: status,
      open: !s.status || s.status === '营业中',
      monthRevYuan: revYuan, monthRevCount: rec ? rec.revCount : 0,
      text: name + (city ? '（' + city + '）' : '') + '：' + status + '，' +
        (revYuan != null
          ? '本月营收流水 ' + _t452Money(revYuan) + '（' + rec.revCount +
            ' 笔进账，退款已经冲减）'
          : '本月营收流水暂缺（这家店本月还没记到流水）') + '。' };
  });
  f.rows.sort(function (a, b) {
    if (a.open !== b.open) return a.open ? -1 : 1;
    var ra = a.monthRevYuan, rb = b.monthRevYuan;
    if (ra != null && rb != null && ra !== rb) return rb - ra;
    if (ra != null && rb == null) return -1;
    if (ra == null && rb != null) return 1;
    return a.name < b.name ? -1 : a.name > b.name ? 1 : 0;
  });
  return f;
}
function _t452Chain(f) {
  var steps = [];
  steps.push({ key: 'identity', label: '一、纳税人身份与税率',
    known: f.taxpayerType != null,
    value: f.taxpayerTxt,
    text: (f.taxpayerType
      ? '财务现账上记的是' + f.taxpayerTxt + '，照账摆。'
      : '纳税人身份暂缺：财务现账上没记清是一般纳税人还是小规模纳税人，先不假称身份，核清楚再申报。') +
      '餐饮服务一般纳税人适用 6% 税率，应纳增值税是销项税额减进项税额；' +
      '小规模纳税人征收率 3%，现行阶段性政策减按 1% 征收' +
      '（政策期限至 2027年12月31日，期满以届时政策为准），' +
      '按销售额乘征收率算，进项不抵扣。身份不同，算税的路子完全不同。' });
  steps.push({ key: 'line', label: '二、距登记线多远（推算）',
    known: f.yearRevYuan != null,
    value: f.yearRevYuan == null ? '暂缺'
      : f.overLine ? '推算已过线' : '还差 ' + _t452Money(f.distanceYuan),
    text: '年应税销售额登记标准 ' + _t452Money(f.registerLineYuan) +
      '（连续 12 个月或 4 个季度累计），超过要登记为一般纳税人。' +
      (f.yearRevYuan != null
        ? '照近十二个月营收流水净额 ' + _t452Money(f.yearRevYuan) + '（' +
          f.yearRevCount + ' 笔进账，退款已经冲减' +
          (f.yearIncomplete ? '；流水没读完、合计不完整' : '') +
          '）推算，' + (f.overLine
            ? '已经超过登记线 ' + _t452Money(-f.distanceYuan) + '。'
            : '距登记线还差 ' + _t452Money(f.distanceYuan) + '。')
        : '近十二个月营收流水暂缺，距登记线多远先推算不了，不编数。') +
      '推算口径：流水净额未拆含税不含税、未扣免税项目，' +
      '正式应税销售额以申报口径为准，推算不等于认定。' +
      (f.monthRevYuan != null
        ? '本月营收流水 ' + _t452Money(f.monthRevYuan) + '（' +
          f.monthRevCount + ' 笔进账' +
          (f.monthIncomplete ? '，流水没读完、合计不完整' : '') + '）。'
        : '本月营收流水暂缺。') });
  steps.push({ key: 'surtax', label: '三、附加税怎么叠',
    known: false, value: '档位暂缺',
    text: '城建税、教育费附加、地方教育附加都以实际缴纳的增值税为计税依据：' +
      '城建税按所在地分档，市区 7%、县城和建制镇 5%、其他地区 1%；' +
      '教育费附加 3%，地方教育附加 2%。增值税缴多少，附加税就照这个比例叠多少。' +
      '各店所在地档位账上没单独记，明说暂缺，不替哪家店选 7% 还是 5%、1%，' +
      '核清楚所在地再算附加税。' });
  steps.push({ key: 'input', label: '四、进项抵扣账',
    known: f.input.known,
    value: f.input.known ? '进项 ' + _t452Money(f.input.inputYuan) : '暂缺',
    text: f.input.text +
      (f.taxpayerType === 'small'
        ? '眼下是小规模纳税人，进项本来就不抵扣；真登记成一般纳税人，' +
          '进项发票台账就得逐店对细，抵多少全看发票齐不齐。'
        : '一般纳税人抵扣全看进项发票：食材、房租、水电的专票拿齐，' +
          '销项减进项才算得准，发票缺一截，应纳就多一截。') });
  return steps;
}
function _t452Step(kind, today, cash, f, st) {
  var stores = f.storesListed || 0;
  var cost = _t452Cost(kind, stores);
  var last = st && st.entries.length ? st.entries[0] : null;
  var nextDay = last ? last.day + _t452Params.coolDays : 0;
  var why = '';
  if (!stores) {
    why = '门店名单暂缺，各店营收先看不清，不花这笔钱';
  } else if (f.yearRevYuan == null) {
    why = '近十二个月营收流水暂缺，身份与登记线先核不了、进项台账也对不细，不花这笔钱';
  } else if (cash == null) {
    why = '公司现金的账还没对上，够不够付先看不了';
  } else if (cash < cost.totalYuan) {
    why = '公司现金眼下 ' + _t452Money(cash) + '，不够付这一回的 ' +
      _t452Money(cost.totalYuan);
  } else if (today < nextDay) {
    why = '上回' + _t452Date(last.day) + '刚办过' + last.kindName +
      '（单号 ' + last.docNo + '），' + _t452Date(nextDay) +
      '之后再办下一回';
  }
  return { kind: kind, kindName: _t452KindNames[kind],
    can: !why, why: why || (kind === 'advisor'
      ? '眼下身份' + (f.taxpayerType ? '记的是' + f.taxpayerTxt : '暂缺') +
        '、近十二个月营收流水推算' +
        (f.yearRevYuan != null
          ? (f.overLine ? '已过登记线' : '距登记线还差 ' +
            _t452Money(f.distanceYuan))
          : '暂缺') + '，请顾问核一遍再定申报路子'
      : '有档案的门店 ' + stores + ' 家、近十二个月营收流水 ' +
        _t452Money(f.yearRevYuan) + '，逐店把进项发票台账对细'),
    baseYuan: cost.baseYuan, subYuan: cost.subYuan,
    totalYuan: cost.totalYuan, nextDay: nextDay || null,
    nextTxt: nextDay ? _t452Date(nextDay) : '' };
}
function _t452EntryView(e, f, today) {
  var due = today >= e.day + _t452Params.coolDays;
  var text = _t452Date(e.day) + '办了' + e.kindName + '（单号 ' +
    e.docNo + '），花了 ' + _t452Money(e.totalYuan) +
    '；当时有档案的门店 ' + e.storesBefore + ' 家、身份' +
    _t452TaxpayerTxt(e.taxpayerBefore) + '、' +
    (e.monthRevBefore == null ? '本月营收流水暂缺'
      : '本月营收流水 ' + _t452Money(e.monthRevBefore)) + '、' +
    (e.yearRevBefore == null ? '近十二个月营收流水暂缺'
      : '近十二个月营收流水 ' + _t452Money(e.yearRevBefore)) +
    '。眼下身份' + f.taxpayerTxt + '、' +
    (f.monthRevYuan == null ? '本月营收流水暂缺'
      : '本月营收流水 ' + _t452Money(f.monthRevYuan)) + '、' +
    (f.yearRevYuan == null ? '近十二个月营收流水暂缺'
      : '近十二个月营收流水 ' + _t452Money(f.yearRevYuan) +
        (f.overLine ? '、推算已过登记线'
          : '、距登记线还差 ' + _t452Money(f.distanceYuan))) +
    '。' + (due
      ? '两头只摆对照，营收涨落有客流、价格、开店这些缘故，不都算到这一笔头上。'
      : _t452Date(e.day + _t452Params.coolDays) + '回看当时与眼下对照。');
  return { docNo: e.docNo, kind: e.kind, kindName: e.kindName,
    day: e.day, dateTxt: _t452Date(e.day), totalYuan: e.totalYuan,
    storesBefore: e.storesBefore,
    monthRevBefore: e.monthRevBefore,
    yearRevBefore: e.yearRevBefore,
    taxpayerBefore: e.taxpayerBefore, due: due, text: text };
}
function _t452Review(st, f, today) {
  var history = st ? st.entries.map(function (e) {
    return _t452EntryView(e, f, today);
  }) : [];
  var bucket = function (fromDay, toDay) {
    var rows = history.filter(function (e) {
      return e.day > fromDay && e.day <= toDay;
    });
    return { count: rows.length,
      totalYuan: rows.reduce(function (n, e) { return n + e.totalYuan; }, 0) };
  };
  var recent = bucket(today - _t452Params.windowDays, today);
  var earlier = bucket(today - _t452Params.windowDays * 2,
    today - _t452Params.windowDays);
  var text = history.length
    ? '近一个月亲手办过 ' + recent.count + ' 回、花了 ' +
      _t452Money(recent.totalYuan) + '；再往前一个月办过 ' +
      earlier.count + ' 回、花了 ' + _t452Money(earlier.totalYuan) +
      '。回看只摆当时与眼下对照，不都算到哪一笔头上。'
    : '还没亲手办过核身份登记线或对进项台账；身份与登记线摆在这里，就亲手办一回，一个月后回看。';
  return { history: history, recent: recent, earlier: earlier, text: text };
}
function tax452View() {
  var today = _t452Day();
  var cash = _t452Cash();
  var st = _t452Peek();
  var f = _t452Facts();
  var missing = [];
  if (f.storesListed == null) {
    missing.push('门店名单暂缺，各店营收先看不了，不编门店数。');
  }
  if (!f.taxpayerType) {
    missing.push('纳税人身份暂缺：财务现账上没记清一般还是小规模，不假称身份。');
  }
  if (f.revMissingWhy) {
    missing.push(f.revMissingWhy + '暂缺，登记线推算与各店营收读到多少摆多少，不编数。');
  }
  if (f.unassignedRevYuan != null) {
    missing.push('本月有 ' + _t452Money(f.unassignedRevYuan) +
      ' 营收流水对不上门店、没分到店，没摊进各店。');
  }
  missing.push('各店所在地城建税档位暂缺（市区 7%、县城建制镇 5%、其他地区 1%），不替哪家店选档。');
  if (!f.input.known) {
    missing.push('逐店进项发票台账暂缺，哪家店进项发票齐不齐先看不了。');
  }
  if (cash == null) {
    missing.push('公司现金的账还没对上，办事要花多少、够不够付先看不了。');
  }
  var review = _t452Review(st, f, today);
  var text = '增值税这本账，' + _t452Date(today) + '：纳税人身份' +
    (f.taxpayerType ? '记的是' + f.taxpayerTxt : '暂缺，不假称') +
    (f.storesListed != null
      ? '，有档案的门店 ' + f.storesListed + ' 家（营业中 ' +
        f.storesOpen + ' 家）' : '，门店名单暂缺') +
    (f.monthRevYuan != null
      ? '，本月营收流水 ' + _t452Money(f.monthRevYuan)
      : '，本月营收流水暂缺') +
    (f.yearRevYuan != null
      ? '，近十二个月营收流水推算' +
        (f.overLine ? '已超过登记线 ' + _t452Money(-f.distanceYuan)
          : '距 ' + _t452Money(f.registerLineYuan) + ' 登记线还差 ' +
            _t452Money(f.distanceYuan))
      : '，距登记线多远暂缺') +
    (cash != null ? '，公司现金眼下 ' + _t452Money(cash) : '') + '。';
  return {
    known: f.storesListed != null && f.storesListed > 0,
    day: today, dateTxt: _t452Date(today), cashYuan: cash,
    facts: f, taxpayerType: f.taxpayerType, taxpayerTxt: f.taxpayerTxt,
    rows: f.rows.slice(0, _t452Params.topRows), allRows: f.rows,
    chain: _t452Chain(f),
    steps: { advisor: _t452Step('advisor', today, cash, f, st),
      invoice: _t452Step('invoice', today, cash, f, st) },
    history: review.history, review: review,
    missing: missing, text: text,
  };
}
function _t452Gate(fee, opts, what) {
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
      _t452Money(fee) + '，没确认之前一分钱不动。',
  };
}
function _t452GateRollback(opts) {
  try {
    if (typeof governanceMajorGateRollback === 'function') {
      governanceMajorGateRollback(opts);
    }
  } catch (e) {}
}
function _t452GateCommit(opts) {
  try {
    if (typeof governanceMajorGateCommit === 'function') {
      governanceMajorGateCommit(opts);
    }
  } catch (e) {}
}
/* 公司现金一处出钱：请顾问与对台账的办事费只从这里
 * 走，misc 科目、挂本卡编号。付不出去整笔不动。 */
function _t452PayCompany(total, why) {
  try {
    return !!(typeof GAME !== 'undefined' && GAME.mut && GAME.mut.money &&
      typeof GAME.mut.money.spend === 'function' &&
      GAME.mut.money.spend(total, why,
        { acct: 'misc', bizRef: { type: 'tax452', id: 'hq' },
          memo: why }));
  } catch (e) { return false; }
}
function _t452RefundCompany(total, docNo) {
  try {
    var why = '办事费退回（单号 ' + docNo + '）';
    return !!(typeof GAME !== 'undefined' && GAME.mut && GAME.mut.money &&
      typeof GAME.mut.money.earn === 'function' &&
      GAME.mut.money.earn(total, why,
        { acct: 'misc', bizRef: { type: 'tax452', id: 'hq' },
          memo: why }));
  } catch (e) { return false; }
}
function _t452RecordAlive(docNo) {
  var st = _t452Peek();
  return !!(st && Array.isArray(st.entries) &&
    st.entries.some(function (e) { return e.docNo === docNo; }));
}
function _t452Snap(f) {
  return { stores: f.storesListed, monthRevYuan: f.monthRevYuan,
    yearRevYuan: f.yearRevYuan, taxpayerType: f.taxpayerType };
}

/* ---------- 亲手办事：请顾问核身份 / 逐店对进项台账（两步确认） ---------- */
function tax452Help(kindName, confirmed, opts) {
  opts = (opts && typeof opts === 'object' && !Array.isArray(opts)) ? opts : {};
  var kind = _t452KindId(kindName);
  if (!kind) {
    return _t452Reject('kind',
      '没认出办哪一件，先选请税务顾问核一遍纳税人身份与登记线还是逐店对细进项发票台账再办，钱一分没动。');
  }
  var today = _t452Day();
  var view = tax452View();
  var step = view.steps[kind];
  if (!step.can) {
    return _t452Reject('help',
      '这一回先办不了：' + step.why + '，钱一分没动。',
      { kind: kind, totalYuan: step.totalYuan });
  }
  var f = view.facts;
  var snap = _t452Snap(f);
  var confirmKey = kind + ':' + step.totalYuan + ':' + today + ':' +
    snap.stores + ':' + snap.monthRevYuan + ':' + snap.yearRevYuan +
    ':' + snap.taxpayerType + ':' + view.cashYuan;
  var askedKey = _t452Confirm;
  var yesKey = typeof confirmed === 'string' ? confirmed
    : confirmed === true ? askedKey : '';
  if (!yesKey || !askedKey) {
    _t452Confirm = confirmKey;
    return _t452Reject('confirm',
      '真要' + step.kindName + '吗？' + step.why + '。' +
      (kind === 'advisor'
        ? '顾问把身份、登记线、附加税档位逐项核一遍，申报路子定清楚，办事底钱 '
        : '财务逐店把食材、房租、水电的进项发票对细，缺票的店列出来补，办事底钱 ') +
      _t452Money(step.baseYuan) + '、跑动花费 ' +
      _t452Money(step.subYuan) + '，一共 ' +
      _t452Money(step.totalYuan) +
      '，钱从公司现金出。这一笔只记你亲手办过这件事和当时账面的样子，' +
      '不改纳税人身份、不改营收流水，同一笔钱不算两遍。' +
      '一个月后回看当时与眼下对照。想好了再确认，什么都还没变。',
      { needConfirm: true, kind: kind,
        confirmed: confirmKey, confirmKey: confirmKey,
        totalYuan: step.totalYuan });
  }
  if (yesKey !== askedKey || yesKey !== confirmKey) {
    var askedYuan = +String(askedKey).split(':')[1];
    _t452Confirm = confirmKey;
    return _t452Reject('confirm',
      '这一回和刚才问你时对不上了：刚才一共 ' +
      _t452Money(isFinite(askedYuan) ? askedYuan : 0) + '，眼下一共 ' +
      _t452Money(step.totalYuan) +
      '，日子或账面的样子也可能变了，钱一分没动。照眼下再确认一遍，确认了才办。',
      { needConfirm: true, kind: kind,
        confirmed: confirmKey, confirmKey: confirmKey,
        askedYuan: isFinite(askedYuan) ? askedYuan : null,
        totalYuan: step.totalYuan });
  }
  var gateOpts = {
    confirm: true, founderConfirmed: opts.founderConfirmed === true,
  };
  var gate = _t452Gate(step.totalYuan, gateOpts, '这一回办事');
  if (gate) { _t452Msg = gate.msg; return gate; }
  var hadKey = _t452HasState();
  var st = _t452Ensure();
  var undoKey = function () {
    if (!hadKey) {
      try { delete GAME.state.cross.tax452; } catch (e) {}
    }
  };
  if (!st) {
    _t452GateRollback(gateOpts);
    return _t452Reject('state', '眼下记不下这一笔，过会儿再试，钱一分没动。');
  }
  var fresh = tax452View();
  var freshStep = fresh.steps[kind];
  var freshSnap = _t452Snap(fresh.facts);
  if (!freshStep.can || freshStep.totalYuan !== step.totalYuan ||
      freshSnap.stores !== snap.stores ||
      freshSnap.monthRevYuan !== snap.monthRevYuan ||
      freshSnap.yearRevYuan !== snap.yearRevYuan ||
      freshSnap.taxpayerType !== snap.taxpayerType ||
      fresh.cashYuan !== view.cashYuan) {
    undoKey();
    _t452GateRollback(gateOpts);
    return _t452Reject('help',
      '眼下的账面和刚才对不上，先不办，钱一分没动。', { kind: kind });
  }
  st = _t452Ensure() || st;
  var seq = _t452NextSeq(st);
  var docNo = _t452DocPrefix[kind] + '-' + _t452Ymd(today) + '-' +
    String(seq).padStart(3, '0');
  var basis = '有档案的门店 ' + snap.stores + ' 家、身份' +
    _t452TaxpayerTxt(snap.taxpayerType) + '、本月营收流水 ' +
    (snap.monthRevYuan == null ? '暂缺' : _t452Money(snap.monthRevYuan)) +
    '、近十二个月营收流水 ' +
    (snap.yearRevYuan == null ? '暂缺' : _t452Money(snap.yearRevYuan)) +
    '；亲手办' + step.kindName + '，底钱 ' +
    _t452Money(step.baseYuan) + '、跑动花费 ' +
    _t452Money(step.subYuan) + '，钱从公司现金出，不改纳税人身份。';
  var why = step.kindName + ' 门店' + snap.stores +
    '家 本月营收' + (snap.monthRevYuan == null ? '暂缺' : snap.monthRevYuan) +
    ' 近年营收' + (snap.yearRevYuan == null ? '暂缺' : snap.yearRevYuan) +
    ' 身份' + _t452TaxpayerTxt(snap.taxpayerType) +
    '（单号 ' + docNo + '）';
  if (!_t452PayCompany(step.totalYuan, why)) {
    undoKey();
    _t452GateRollback(gateOpts);
    return _t452Reject('settle',
      '这一回的钱没能付出去，事没办成，钱一分没动，稍后再试。',
      { kind: kind });
  }
  st.seq = Math.max(Math.min(st.seq || 0, 999999999), seq);
  st.entries.unshift({
    id: 'tax452-' + seq, docNo: docNo, kind: kind,
    kindName: step.kindName,
    storesBefore: snap.stores,
    monthRevBefore: snap.monthRevYuan,
    yearRevBefore: snap.yearRevYuan,
    taxpayerBefore: snap.taxpayerType,
    baseYuan: step.baseYuan, subYuan: step.subYuan,
    totalYuan: step.totalYuan,
    day: today, basis: basis, seqNo: seq, verified: true,
  });
  var cleaned = _t452Peek();
  if (cleaned) GAME.state.cross.tax452 = cleaned;
  if (!_t452RecordAlive(docNo)) {
    var refunded = _t452RefundCompany(step.totalYuan, docNo);
    _t452GateRollback(gateOpts);
    undoKey();
    _t452Confirm = '';
    return _t452Reject('settle',
      refunded
        ? '这一回的账没能记稳，办事费已退回公司现金，先不办，稍后再试。'
        : '这一回的账没能记稳，办事费退回也失败了，先别重复办，核对公司现金流水（单号 ' + docNo + '）再说。',
      { kind: kind });
  }
  _t452GateCommit(gateOpts);
  _t452Confirm = '';
  _t452Msg = '✓ ' + _t452Date(today) + '，办了' + step.kindName +
    '（单号 ' + docNo + '），花了 ' + _t452Money(step.totalYuan) +
    '（底钱 ' + _t452Money(step.baseYuan) + '、跑动花费 ' +
    _t452Money(step.subYuan) + '）；当时身份' +
    _t452TaxpayerTxt(snap.taxpayerType) + '、本月营收流水 ' +
    (snap.monthRevYuan == null ? '暂缺' : _t452Money(snap.monthRevYuan)) +
    '，' +
    _t452Date(today + _t452Params.coolDays) +
    '回看当时与眼下对照。两件事合算隔三十天再办下一件。';
  return {
    ok: true, docNo: docNo, kind: kind, kindName: step.kindName,
    storesBefore: snap.stores,
    monthRevBefore: snap.monthRevYuan,
    yearRevBefore: snap.yearRevYuan,
    taxpayerBefore: snap.taxpayerType,
    baseYuan: step.baseYuan, subYuan: step.subYuan,
    totalYuan: step.totalYuan,
    dateTxt: _t452Date(today), basis: basis, msg: _t452Msg,
  };
}
function tax452Act(act, arg, confirmed) {
  var kind = _t452KindId(act);
  if (kind) {
    return tax452Help(kind,
      confirmed === true || typeof confirmed === 'string'
        ? confirmed : false,
      { founderConfirmed: !!(arg && typeof arg === 'object' &&
          arg.founderConfirmed === true) });
  }
  if (act === 'showAll') {
    _t452ShowAll = !_t452ShowAll;
    return { ok: true, msg: _t452ShowAll ? '各店都摆出来了。' : '先摆前几家店。' };
  }
  return { ok: false, reason: 'act', msg: '这件事先不做，税账慢慢看。' };
}

/* ---------- 卡片：增值税小规模还是一般纳税人（只看不落键） ---------- */
function _t452BtnStyle(disabled, active) {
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
function _t452HeadStyle() {
  return 'margin-top:10px;font-weight:700;color:#E8C87E;overflow-wrap:anywhere';
}
function _t452SubStyle() {
  return 'opacity:.82;font-size:12px;color:#D8E2DC;overflow-wrap:anywhere';
}
function tax452CardHTML() {
  var view = tax452View();
  var html = '<div class="tax452-card" style="' +
    'box-sizing:border-box;min-width:0;overflow-wrap:anywhere;' +
    'background:linear-gradient(165deg,rgba(20,36,44,.92),' +
    'rgba(24,42,50,.88) 58%,rgba(18,32,40,.92));' +
    'backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);' +
    'border:1px solid rgba(216,178,106,.45);' +
    'border-left:4px solid #C99A3C;border-radius:16px;' +
    'padding:12px;color:#F3EAD8">';
  html += '<div style="font-weight:700;font-size:15px">增值税：小规模还是一般纳税人</div>';
  html += '<div style="' + _t452SubStyle() + '">' +
    '身份、登记线、附加税、进项抵扣摆在一张卡上，账上记了多少摆多少。' +
    '</div>';
  if (_t452Msg) {
    html += '<div role="status" style="margin:6px 0;overflow-wrap:anywhere">' +
      _t452Esc(_t452Msg) + '</div>';
  }
  html += '<div style="margin:6px 0;overflow-wrap:anywhere">' +
    _t452Esc(view.text) + '</div>';
  view.chain.forEach(function (c) {
    html += '<div style="' + _t452HeadStyle() + '">● ' +
      _t452Esc(c.label) + ' · ' + _t452Esc(c.value) + '</div>';
    html += '<div style="padding:2px 0;overflow-wrap:anywhere">' +
      _t452Esc(c.text) + '</div>';
  });
  html += '<div style="' + _t452HeadStyle() + '">● 各店本月营收流水</div>';
  var rows = _t452ShowAll ? view.allRows : view.rows;
  if (!rows.length) {
    html += '<div style="padding:2px 0;overflow-wrap:anywhere">' +
      '门店名单暂缺，各店营收先看不了，不编门店数。</div>';
  }
  rows.forEach(function (r) {
    html += '<div style="padding:2px 0;overflow-wrap:anywhere">' +
      _t452Esc(r.text) + '</div>';
  });
  if (view.allRows.length > view.rows.length) {
    html += '<button type="button" data-t452-act="showAll" style="' +
      _t452BtnStyle(false, _t452ShowAll) + '">' +
      (_t452ShowAll ? '先摆前几家店'
        : '摆出全部 ' + view.allRows.length + ' 家店') + '</button>';
  }
  view.missing.forEach(function (m) {
    html += '<div style="' + _t452SubStyle() + ';padding:2px 0">' +
      _t452Esc(m) + '</div>';
  });
  html += '<div style="' + _t452HeadStyle() + '">¥ 老板亲手办一件事</div>';
  html += '<div style="margin:4px 0;overflow-wrap:anywhere">' +
    '钱从公司现金出；这一笔只记办的事与当时账面的样子，不改纳税人身份，一个月后回看对照。' +
    '</div>';
  _t452Kinds.forEach(function (kind) {
    var step = view.steps[kind];
    var confirming = _t452Confirm.indexOf(kind + ':') === 0;
    html += '<div style="display:flex;flex-wrap:wrap;min-width:0">';
    if (confirming) {
      html += '<span style="flex:1 1 220px;min-width:0;margin:4px 0;' +
        'overflow-wrap:anywhere">真要办吗？' + step.kindName +
        '，一共 ' + _t452Money(step.totalYuan) + '，钱从公司现金出。</span>';
      html += '<button type="button" data-t452-act="yes|' + kind +
        '" style="' + _t452BtnStyle(false, true) + '">¥ 就这样办</button>';
      html += '<button type="button" data-t452-act="no" style="' +
        _t452BtnStyle(false, false) + '">✦ 再想想</button>';
    } else {
      html += '<button type="button" data-t452-act="ask|' + kind + '"' +
        (step.can ? '' : ' disabled') + ' style="' +
        _t452BtnStyle(!step.can, false) + '">¥ ' + step.kindName +
        ' · ' + _t452Money(step.totalYuan) + '</button>';
    }
    html += '</div>';
    html += '<div style="' + _t452SubStyle() + ';padding:2px 0">' +
      step.kindName + '，底钱 ' + _t452Money(step.baseYuan) +
      '、跑动花费 ' + _t452Money(step.subYuan) + '；' +
      _t452Esc(step.why) + '。</div>';
  });
  html += '<div style="' + _t452HeadStyle() + '">☰ 一个月回看</div>';
  html += '<div style="margin:4px 0;overflow-wrap:anywhere">' +
    _t452Esc(view.review.text) + '</div>';
  if (view.history.length > 6) {
    html += '<div style="' + _t452SubStyle() + ';padding:2px 0">' +
      '一共办过 ' + view.history.length + ' 回，先摆最近 6 回，还有 ' +
      (view.history.length - 6) + ' 回更早的没摆出来。' + '</div>';
  }
  view.history.slice(0, 6).forEach(function (e) {
    html += '<div style="' + _t452SubStyle() + ';padding:2px 0">' +
      _t452Esc(e.text) + '</div>';
  });
  html += '</div>';
  return html;
}
function tax452Bind(root, rerender) {
  if (!root || !root.querySelectorAll) return;
  var done = function (m) {
    _t452Msg = m || '';
    if (typeof rerender === 'function') rerender();
    else if (root) { root.innerHTML = tax452CardHTML(); tax452Bind(root); }
  };
  root.querySelectorAll('[data-t452-act]').forEach(function (b) {
    if (b._t452Bound) return; /* 同一按钮绑两次会点一次办两遍 */
    b._t452Bound = true;
    b.addEventListener('click', function () {
      var act = String(b.getAttribute('data-t452-act') || '');
      var parts = act.split('|');
      var r = null;
      if (parts[0] === 'ask') {
        r = tax452Help(parts[1]);
        if (!r || !r.needConfirm) _t452Confirm = '';
      } else if (parts[0] === 'yes') {
        r = tax452Help(parts[1], _t452Confirm,
          { founderConfirmed: true });
        if (!r || !r.needConfirm) _t452Confirm = '';
      } else if (act === 'showAll') {
        r = tax452Act('showAll');
      } else if (act === 'no') {
        _t452Confirm = '';
        done('先不办，钱还留在公司现金里，税账先记着。');
        return;
      }
      done(r && r.msg);
    });
  });
}
function tax452Mount(el, rerender) {
  if (!el || typeof document === 'undefined' || !document.createElement) return false;
  var card = document.createElement('div');
  card.className = 'miniCard glass';
  card.style.marginBottom = '12px';
  card.innerHTML = '<h4>增值税：小规模还是一般纳税人</h4><div id="tax452CardBox"></div>';
  el.appendChild(card);
  var box = card.querySelector ? card.querySelector('#tax452CardBox') : null;
  if (!box) return false;
  var draw = function () {
    box.innerHTML = tax452CardHTML();
    tax452Bind(box, typeof rerender === 'function' ? rerender : draw);
  };
  draw();
  return true;
}
/* ================= 增值税小规模还是一般纳税人结束 v4.52 ================= */
