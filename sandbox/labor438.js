/* ================= 劳动力市场（sandbox/labor438.js）v4.38 =================
 * 阶段三市场经济·劳动力市场一步（照 design-history/
 * HARDCORE-POSITIONING.md 决策有成本、动态经济环境）：
 * 各店要几个人、眼下在岗几个人、缺几个人摆在一张卡
 * 上，本月工资花了多少、占堂食营收几成，招聘与离职
 * 现账记了什么，人手紧一路怎么连到排班、出餐与营收
 * 只摆现账对照；老板亲手选一件办——高峰时段加派人
 * 手或提前启动招聘，钱真从公司现金出、留单号凭证；
 * 一个月后回看当时与眼下对照。开局零变化：只看不落
 * 键、不改既有数值口径。
 *   ① 只读现账，暂缺明说：门店名单读现账，编制读每
 *      家店名单上记的人数（现行编制口径），在岗人数读
 *      各店在岗名单，缺口优先认招聘缺口记账、没有记
 *      账时照编制减在岗现算；编制或在岗读不到就明说
 *      暂缺，不编人数、不编缺口。工资流水认本月人工
 *      科目里写发薪/工资/薪酬/加班费的流水（含总部与
 *      门店发薪，组织办事那类人工花费不算工资），堂
 *      食营收认门店营收科目进账，两头都有才摆占比，
 *      缺一头明说暂缺。招聘认各店缺口、正在招的进度
 *      与招聘日志，离职认近七天各店离职记数，现账没
 *      记就明说暂缺。传导链只摆对照：人手紧的店缺几
 *      人、每位在岗店员昨日接多少单（排班压力）、出
 *      餐等待现账没单列明说暂缺、工资占营收几成，不
 *      编因果数、不把营收变化都算到人手头上。
 *   ② 亲手干预两件选一件：高峰时段加派人手或提前启
 *      动招聘，先问一句确认了才真办，钱只从公司现金
 *      一处出（misc 科目、挂本卡编号）留单号，只记干
 *      预与办时缺口的样子，不改在岗名单、不替门店发
 *      招聘、不改工资流水；真招人真加班仍走门店那条
 *      路，同一笔钱不算两遍。干预可办只认真实账：真
 *      有缺口记着才办，人齐或缺口暂缺就不花这笔钱。
 *      单号前缀 LC/LD（LB 已被哪家店最忙不过来那张卡
 *      占用，故不用）。
 *   ③ 两件合算隔三十天再办下一回；账暂缺、现金不够
 *      整笔不动明说为什么；大额另过既有重大事项核
 *      对，没确认一分不动。两步确认记金额、日子与当
 *      时缺口的样子，变价、隔日或样子变了拒绝重确认
 *      不扣款；重复点击被冷却挡下，不双扣。
 *   ④ 一个月回看只读现账对照，只看变化不归因。
 * 状态挂 GAME.state.cross.labor438（格式仍为 1），懒
 * 建只看不落键，旧档照常打开。读档清洗白名单验真：记
 * 录须与公司流水凭证对得上才留（流水已滚动淘汰的除
 * 外），假记录抢不走凭证；entries 丢失但凭证还在时照
 * 凭证重建，冷却与单号不失效重扣；已退回的不复活。
 * 文案只写游戏世界里的事，日期年月日，按钮不小于
 * 44px。
 * 集成（集成组）：
 *   - 拼版位置：排在 batch436.js / chain436.js 之后
 *      （无硬依赖，守卫 typeof）；加块同步改前一区块
 *      end，并同步 twin 仓库 sandbox/ 镜像再拼版；
 *   - 总部 hq.js 加 labor438Box 容器调
 *      labor438Mount(容器)，卡上按钮由本文件自己绑定
 *      处理；
 *   - save.js 登记豁免一行（豁免表加 labor438: 1）与
 *      恢复一行（labor438Restore(_saveClone(
 *      g.cross.labor438))，旧档传 undefined 清残留）；
 *   - 旧 chain 文件排除表回补新词「切菜机/切丁机/蔬
 *      菜切丁机|高峰时段加派人手|提前启动招聘」，本卡
 *      干预流水不进旧链花费、不进食材对照重复算（防
 *      双计词表；chain438 本文件已带劳动力词）。
 * 函数名查重：labor438 / _l438 前缀在 sandbox 内无重
 * 名（2026-12-18 grep 核过）。 */
var _l438Params = {
  coolDays: 30,           /* 两件合算隔这么久再办下一回 */
  windowDays: 30,         /* 回看对照：近一个月对再往前一个月 */
  entryCap: 60,           /* 干预记录留最近这么多笔 */
  topRows: 8,             /* 卡上先摆最要紧的这么多家店 */
  peak: { baseYuan: 1200, perYuan: 300, capYuan: 3600 },
  recruit: { baseYuan: 900, perYuan: 250, capYuan: 3000 },
};
var _l438Kinds = ['peak', 'recruit'];
var _l438KindNames = { peak: '高峰时段加派人手', recruit: '提前启动招聘' };
var _l438DocPrefix = { peak: 'LC', recruit: 'LD' };
var _l438PhaseNames = { tight: '人手紧', full: '人齐',
  unknown: '缺口暂缺', closed: '没开门' };
var _l438RoleNames = { manager: '店长', chef: '厨师',
  cashier: '收银员', server: '服务员' };
var _l438SelId = '';     /* 卡上点选的店，只存页面变量 */
var _l438Msg = '';
var _l438Confirm = '';   /* 先问一句时记下种类、金额、日子与当时样子，只记在眼前 */
var _l438ShowAll = false; /* 展开全部店，只存页面变量 */

/* ---------- 小工具 ---------- */
function _l438Esc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
  });
}
function _l438Num(v, lo, hi, dft) {
  var n = +v;
  if (!isFinite(n)) return dft;
  return Math.max(lo, Math.min(hi, n));
}
function _l438Round1(n) { return Math.round((+n || 0) * 10) / 10; }
function _l438Day() {
  try {
    var d = +GAME.state.time.day;
    if (isFinite(d) && d >= 1 && d <= 100000) return Math.floor(d);
  } catch (e) {}
  try { return (typeof gDay !== 'undefined' && isFinite(+gDay)) ? Math.floor(+gDay) : 214; }
  catch (e) { return 214; }
}
/* 日历锚点：第 1 天 = 2026年5月4日（store.js 唯一来源） */
function _l438Date(day) {
  try { if (typeof fmtDate === 'function') return fmtDate(day); } catch (e) {}
  var dt = new Date(2026, 4, 4 + (Math.floor(day) - 1));
  return dt.getFullYear() + '年' + (dt.getMonth() + 1) + '月' + dt.getDate() + '日';
}
function _l438Ymd(day) {
  var dt = new Date(2026, 4, 4 + (Math.floor(day) - 1));
  try { if (typeof gameDate === 'function') dt = gameDate(day); } catch (e) {}
  return dt.getFullYear() + String(dt.getMonth() + 1).padStart(2, '0') +
    String(dt.getDate()).padStart(2, '0');
}
function _l438Ym(day) {
  var dt = new Date(2026, 4, 4 + (Math.floor(day) - 1));
  try { if (typeof gameDate === 'function') dt = gameDate(day); } catch (e) {}
  return dt.getFullYear() + '-' + String(dt.getMonth() + 1).padStart(2, '0');
}
function _l438Money(yuan) {
  var n = Math.round(+yuan || 0);
  return (n < 0 ? '-¥' : '¥') + Math.abs(n).toLocaleString('zh-CN');
}
function _l438State() {
  try {
    return (typeof GAME !== 'undefined' && GAME && GAME.state &&
      typeof GAME.state === 'object') ? GAME.state : null;
  } catch (e) { return null; }
}
function _l438IsObj(v) { return !!v && typeof v === 'object' && !Array.isArray(v); }
function _l438ReadNum(v, lo, hi) {
  if (typeof v !== 'number' || !isFinite(v)) return null;
  if (v < lo || v > hi) return null;
  return v;
}
function _l438Cash() {
  var st = _l438State();
  var c = st && st.money ? st.money.cash : null;
  return (typeof c === 'number' && isFinite(c)) ? c : null;
}
function _l438Reject(reason, msg, extra) {
  var r = { ok: false, reason: reason, msg: msg };
  if (extra) Object.keys(extra).forEach(function (k) { r[k] = extra[k]; });
  _l438Msg = msg;
  return r;
}
function _l438KindId(v) {
  if (_l438Kinds.indexOf(v) >= 0) return v;
  var hit = null;
  _l438Kinds.forEach(function (k) {
    if (_l438KindNames[k] === v) hit = k;
  });
  return hit;
}
/* 办事花费：照缺口人数算跑动花费，都有封顶；清洗时照
 * 同一规矩重算对平。 */
function _l438Cost(kind, snap) {
  var kp = _l438Params[kind];
  var sub = kp.perYuan * Math.min(40, Math.max(0, Math.round(+snap.gap || 0)));
  var total = Math.min(kp.capYuan, kp.baseYuan + sub);
  return { baseYuan: kp.baseYuan, subYuan: total - kp.baseYuan,
    totalYuan: total };
}
function _l438HasState() {
  try {
    return !!(typeof GAME !== 'undefined' && GAME.state && GAME.state.cross &&
      GAME.state.cross.labor438 &&
      typeof GAME.state.cross.labor438 === 'object' &&
      !Array.isArray(GAME.state.cross.labor438));
  } catch (e) { return false; }
}
function _l438Blank(today) {
  return { v: 1, seq: 0, engagedDay: today, entries: [] };
}
function _l438NextSeq(st0) {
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
 * 上，摘要是干预那一处写下的那句，还认得出当时缺几
 * 人、几家店人手紧、几家在营；清洗留记录时这类先
 * 留。已退回的同单号抵消，不复活。 */
function _l438JournalVerified() {
  var hits = [];
  var st = _l438State();
  var journal = st && st.money ? st.money.journal : null;
  if (!Array.isArray(journal)) return hits;
  journal.forEach(function (e) {
    if (!_l438IsObj(e)) return;
    var memo = String(e.memo || '');
    var kind = memo.indexOf('高峰时段加派人手 ') === 0 ? 'peak'
      : memo.indexOf('提前启动招聘 ') === 0 ? 'recruit' : '';
    if (!kind) return;
    var m = /(?:LC|LD)-(\d{8})-(\d{3,9})(?!\d)/.exec(memo);
    if (!m) return;
    var hM = new RegExp('^' + _l438KindNames[kind] +
      ' 缺口(\\d+)人 紧店(\\d+)家 在营(\\d+)家（单号 ' +
      m[0] + '）$').exec(memo);
    if (!hM) return;
    var biz = _l438IsObj(e.bizRef) ? e.bizRef : null;
    if (!biz || biz.type !== 'labor438' || String(biz.id) !== 'hq') return;
    hits.push({
      docNo: m[0], kind: kind,
      day: Math.floor(_l438Num(e.day, 0, 100000, 0)),
      amountYuan: Math.round(-_l438Num(e.amountC, -10000000000000, 0, 0) / 100),
      gap: +hM[1], tight: +hM[2], open: +hM[3],
    });
  });
  journal.forEach(function (e) {
    if (!_l438IsObj(e)) return;
    var rm = /^办事费退回（单号 ([A-Z]{2}-\d{8}-\d{3,9})）$/
      .exec(String(e.memo || ''));
    if (!rm) return;
    var biz = _l438IsObj(e.bizRef) ? e.bizRef : null;
    if (!biz || biz.type !== 'labor438' || String(biz.id) !== 'hq') return;
    var amt = _l438Num(e.amountC, 0, 10000000000000, 0);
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
 * 当时缺口重算对平、单号样子对且单号里的日子与记录
 * 日子对得上、日子不在往后。合格记录先全筛出来再排
 * 新旧截断，垃圾挤不掉真记录；重复单号优先留流水对
 * 得上的那笔。挨得比三十天还近的后到记录不留；单独
 * 塞的假日子不算数。只清洗已有状态，不给旧档添格。 */
function _l438Clean(st) {
  if (!st || typeof st !== 'object' || Array.isArray(st)) return null;
  var today = _l438Day();
  var P = _l438Params;
  var hits = _l438JournalVerified();
  var entries = [];
  var intOf = function (v, hi) {
    var n = _l438ReadNum(v, 0, hi);
    return n == null ? null : Math.round(n);
  };
  var snapOk = function (gap, tight, open) {
    return gap != null && gap >= 1 && tight != null && tight >= 1 &&
      open != null && open >= tight;
  };
  var pushEntry = function (o) {
    var cost = _l438Cost(o.kind, { gap: o.gapBefore });
    entries.push({
      id: 'labor438-' + o.seqNo, docNo: o.docNo, kind: o.kind,
      kindName: _l438KindNames[o.kind],
      gapBefore: o.gapBefore, tightBefore: o.tightBefore,
      openBefore: o.openBefore,
      baseYuan: cost.baseYuan, subYuan: cost.subYuan,
      totalYuan: cost.totalYuan,
      day: o.day, basis: String(o.basis || '').slice(0, 240),
      seqNo: o.seqNo, verified: false,
    });
  };
  (Array.isArray(st.entries) ? st.entries : []).forEach(function (o) {
    if (!_l438IsObj(o)) return;
    var kind = _l438KindId(o.kind);
    if (!kind) return;
    var gap = intOf(o.gapBefore, 100000);
    var tight = intOf(o.tightBefore, 100000);
    var open = intOf(o.openBefore, 100000);
    if (!snapOk(gap, tight, open)) return;
    var day = Math.round(_l438Num(o.day, 0, 100000, 0));
    if (!(day >= 1) || day > today) return;
    var cost = _l438Cost(kind, { gap: gap });
    if (Math.round(_l438Num(o.baseYuan, 0, 1e12, 0)) !== cost.baseYuan ||
        Math.round(_l438Num(o.subYuan, 0, 1e12, 0)) !== cost.subYuan ||
        Math.round(_l438Num(o.totalYuan, 0, 1e12, 0)) !== cost.totalYuan) return;
    var docNo = String(o.docNo || '');
    var m = new RegExp('^' + _l438DocPrefix[kind] + '-(\\d{8})-(\\d{3,9})$')
      .exec(docNo);
    if (!m || m[1] !== _l438Ymd(day) || !(+m[2] >= 1)) return;
    pushEntry({ kind: kind, docNo: docNo, day: day, seqNo: +m[2],
      gapBefore: gap, tightBefore: tight, openBefore: open,
      basis: o.basis });
  });
  /* entries 丢失但流水凭证还在时，照凭证重建记录，冷
   * 却与单号不因存档丢格失效重扣。 */
  hits.forEach(function (h) {
    if (entries.some(function (e) { return e.docNo === h.docNo; })) return;
    if (h.refunded) return;
    if (!snapOk(h.gap, h.tight, h.open)) return;
    if (!(h.day >= 1) || h.day > today) return;
    var docM = new RegExp('^' + _l438DocPrefix[h.kind] +
      '-(\\d{8})-(\\d{3,9})$').exec(h.docNo);
    if (!docM || docM[1] !== _l438Ymd(h.day) || !(+docM[2] >= 1)) return;
    if (_l438Cost(h.kind, h).totalYuan !== h.amountYuan) return;
    pushEntry({ kind: h.kind, docNo: h.docNo, day: h.day, seqNo: +docM[2],
      gapBefore: h.gap, tightBefore: h.tight, openBefore: h.open,
      basis: '' });
  });
  var hitsByDoc = Object.create(null);
  hits.forEach(function (h) {
    if (!h.refunded) (hitsByDoc[h.docNo] || (hitsByDoc[h.docNo] = [])).push(h);
  });
  var claimOk = function (h, e) {
    return h.docNo === e.docNo && h.day === e.day &&
      h.amountYuan === e.totalYuan && h.kind === e.kind &&
      h.gap === e.gapBefore && h.tight === e.tightBefore &&
      h.open === e.openBefore;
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
    var st0 = _l438State();
    var mo = st0 && _l438IsObj(st0.money) ? st0.money : null;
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
  var seq = Math.round(_l438Num(st.seq, 0, 999999999, 0));
  hits.forEach(function (h) {
    var hs = +(String(h.docNo).match(/-(\d{3,9})$/) || [])[1];
    if (hs >= 1) seq = Math.max(seq, hs);
  });
  entries.forEach(function (e) { seq = Math.max(seq, e.seqNo); });
  return {
    v: 1, seq: seq,
    engagedDay: Math.min(today,
      Math.round(_l438Num(st.engagedDay, 0, 100000, 0))),
    entries: entries,
  };
}
function _l438Peek() {
  if (!_l438HasState()) return null;
  try { return _l438Clean(GAME.state.cross.labor438); }
  catch (e) { return null; }
}
function _l438Ensure() {
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return null;
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object' ||
      Array.isArray(GAME.state.cross)) {
    GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  if (!_l438HasState()) GAME.state.cross.labor438 = _l438Blank(_l438Day());
  var clean = _l438Peek();
  if (clean) GAME.state.cross.labor438 = clean;
  return clean;
}
function labor438Restore(saved) {
  if (arguments.length === 0) return _l438Peek();
  _l438Msg = ''; _l438Confirm = ''; _l438SelId = '';
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return null;
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object' ||
      Array.isArray(GAME.state.cross)) {
    GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  if (saved && typeof saved === 'object' && !Array.isArray(saved)) {
    GAME.state.cross.labor438 =
      _l438Clean(JSON.parse(JSON.stringify(saved)));
  } else {
    delete GAME.state.cross.labor438;
  }
  return _l438Peek();
}

/* ---------- 读现账（只读，不落键、不替别家的账落键） ---------- */
function _l438Emp3() {
  var st = _l438State();
  var e3 = st && _l438IsObj(st.sim2) ? st.sim2.emp3 : null;
  return _l438IsObj(e3) ? e3 : null;
}
/* 本月工资与堂食营收流水：工资认人工科目里写发薪/工
 * 资/薪酬/加班费的（本卡干预词不算工资），营收认门店
 * 营收科目；退款冲减照净额。流水不在场返回 null。 */
function _l438JournalBook(today) {
  var st = _l438State();
  var journal = st && _l438IsObj(st.money) ? st.money.journal : null;
  if (!Array.isArray(journal)) return null;
  var ym = _l438Ym(today);
  var byStore = Object.create(null);
  var book = { wageYuan: 0, wageCount: 0, revYuan: 0, revCount: 0,
    byStore: byStore, incomplete: false };
  var truncated = journal.length > 20000;
  journal.slice(0, 20000).forEach(function (e) {
    if (!_l438IsObj(e)) return;
    if (typeof e.day !== 'number' || !isFinite(e.day) || e.day < 1 ||
        e.day > today || _l438Ym(Math.floor(e.day)) !== ym) return;
    var amtC = _l438ReadNum(e.amountC, -20000000000, 20000000000);
    if (amtC == null || amtC === 0) return;
    var memo = String(e.memo || '');
    var refundWord = /(退款|退回|退货|赔付|退费|冲回|冲销|冲减|红冲)/
      .test(memo);
    var amt = Math.max(1, Math.round(Math.abs(amtC) / 100));
    var biz = _l438IsObj(e.bizRef) ? e.bizRef : null;
    var storeKey = biz && biz.type === 'store' && biz.id != null
      ? String(biz.id) : '';
    var rec = storeKey ? (byStore[storeKey] ||
      (byStore[storeKey] = { wageYuan: 0, wageCount: 0,
        revYuan: 0, revCount: 0 })) : null;
    var isWage = e.acct === 'labor' &&
      /(发薪|工资|薪酬|加班费)/.test(memo) &&
      memo.indexOf('高峰时段加派人手') < 0 &&
      memo.indexOf('提前启动招聘') < 0;
    if (isWage) {
      if (amtC < 0 && !refundWord) {
        book.wageYuan += amt; book.wageCount++;
        if (rec) { rec.wageYuan += amt; rec.wageCount++; }
      } else if (amtC > 0 && refundWord) {
        book.wageYuan -= amt;
        if (rec) rec.wageYuan -= amt;
      }
      return;
    }
    if (e.acct === 'rev_store' && storeKey) {
      if (amtC > 0 && !refundWord) {
        book.revYuan += amt; book.revCount++;
        if (rec) { rec.revYuan += amt; rec.revCount++; }
      } else if (amtC < 0 && refundWord) {
        book.revYuan -= amt;
        if (rec) rec.revYuan -= amt;
      }
    }
  });
  var droppedDay = st && _l438IsObj(st.money)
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
function _l438Row(s, today, jb, e3) {
  var open = !s.status || s.status === '营业中';
  var quotaRaw = _l438ReadNum(s.staff, 0, 100000);
  var quota = quotaRaw > 0 ? Math.round(quotaRaw) : null;
  var staffMap = e3 && _l438IsObj(e3.staff) ? e3.staff : null;
  var list = staffMap && Array.isArray(staffMap[String(s.id)])
    ? staffMap[String(s.id)] : null;
  var onDuty = list ? list.filter(function (x) {
    return _l438IsObj(x);
  }).length : null;
  var recruitStores = e3 && _l438IsObj(e3.recruit) &&
    _l438IsObj(e3.recruit.stores) ? e3.recruit.stores : null;
  var rs = recruitStores && _l438IsObj(recruitStores[String(s.id)])
    ? recruitStores[String(s.id)] : null;
  var vacancies = rs && Array.isArray(rs.vacancies)
    ? rs.vacancies.filter(function (v) {
        return _l438IsObj(v) &&
          (v.role === 'chef' || v.role === 'cashier' || v.role === 'server');
      }).slice(0, 200) : null;
  var gap = null, gapSrc = '';
  if (vacancies) { gap = vacancies.length; gapSrc = '招聘缺口记账'; }
  else if (quota != null && onDuty != null) {
    gap = Math.max(0, quota - onDuty); gapSrc = '编制减在岗现算';
  }
  var vacancyTxt = '';
  if (vacancies && vacancies.length) {
    var byRole = Object.create(null);
    vacancies.forEach(function (v) {
      byRole[v.role] = (byRole[v.role] || 0) + 1;
    });
    vacancyTxt = '缺' + Object.keys(byRole).map(function (r) {
      return _l438RoleNames[r] + byRole[r] + '人';
    }).join('、');
  } else if (gap === 0) vacancyTxt = '人齐';
  else if (gap != null && gap > 0) vacancyTxt = '缺 ' + gap + ' 人，缺哪个岗位暂缺';
  var posting = rs && _l438IsObj(rs.posting) ? rs.posting : null;
  var postingTxt = '';
  if (posting && posting.status === 'waiting' &&
      isFinite(+posting.arriveDay)) {
    postingTxt = '正在招，候选人' + _l438Date(Math.floor(+posting.arriveDay)) + '到店';
  } else if (posting && posting.status === 'arrived') {
    postingTxt = '候选人已到店，等着店里挑';
  }
  var logs = rs && Array.isArray(rs.log) ? rs.log.filter(function (x) {
    return _l438IsObj(x) && typeof x.text === 'string' &&
      isFinite(+x.day) && +x.day >= 1 && +x.day <= today;
  }).slice(-4).map(function (x) {
    return { day: Math.floor(+x.day), dateTxt: _l438Date(Math.floor(+x.day)),
      text: String(x.text).slice(0, 160) };
  }) : [];
  var ld = _l438IsObj(s.lastDay) ? s.lastDay : {};
  var ordersRaw = _l438ReadNum(ld.orders, 0, 1000000);
  var orders = ordersRaw > 0 ? Math.round(ordersRaw) : null;
  var dailyRevRaw = _l438ReadNum(ld.revenue, 0, 100000000);
  var dailyRev = dailyRevRaw > 0 ? Math.round(dailyRevRaw) : null;
  var rec = jb ? jb.byStore[String(s.id)] || null : null;
  var wageYuan = rec && rec.wageCount > 0 && rec.wageYuan > 0
    ? rec.wageYuan : null;
  var revYuan = rec && rec.revCount > 0 && rec.revYuan > 0
    ? rec.revYuan : null;
  var phase = !open ? 'closed'
    : gap == null ? 'unknown'
    : gap > 0 ? 'tight' : 'full';
  var missing = [];
  if (open && quota == null) {
    missing.push(String(s.name || '这家店') + '编制人数暂缺，先不编编制。');
  }
  if (open && onDuty == null) {
    missing.push(String(s.name || '这家店') + '在岗名单暂缺，在岗几个人先看不了，不编人数。');
  }
  if (open && gap == null) {
    missing.push(String(s.name || '这家店') + '缺口暂缺，缺几个人先算不了。');
  }
  if (open && wageYuan == null) {
    missing.push(String(s.name || '这家店') + '本月工资流水没单独记到这家店，暂缺。');
  }
  if (open && revYuan == null) {
    missing.push(String(s.name || '这家店') + '本月堂食营收流水暂缺。');
  }
  return {
    id: String(s.id), rawId: s.id,
    name: String(s.name || '').trim().slice(0, 60) || '没名字的店',
    city: String(s.city || '').trim().slice(0, 20),
    zone: String(s.zone || '').trim().slice(0, 30),
    mgr: String(s.mgr || '').trim().slice(0, 24),
    status: String(s.status || '营业中').slice(0, 20),
    open: open, phase: phase, phaseName: _l438PhaseNames[phase],
    quota: quota, onDuty: onDuty, gap: open ? gap : null,
    gapSrc: gapSrc, vacancyTxt: vacancyTxt,
    postingTxt: postingTxt, posting: !!postingTxt, logs: logs,
    orders: orders, dailyRevYuan: dailyRev,
    ordersPerStaff: orders != null && onDuty > 0
      ? _l438Round1(orders / onDuty) : null,
    wageYuan: open ? wageYuan : null,
    revYuan: open ? revYuan : null,
    wageRatePct: wageYuan != null && revYuan > 0
      ? _l438Round1(wageYuan / revYuan * 100) : null,
    missing: missing,
  };
}
function _l438Book(today) {
  var st = _l438State();
  var list = st && _l438IsObj(st.stores) &&
    Array.isArray(st.stores.list) ? st.stores.list : null;
  var book = { known: !!list, rows: [], group: null,
    recruitLogs: [], recentQuits: null };
  if (!list) return book;
  var jb = _l438JournalBook(today);
  var e3 = _l438Emp3();
  var seen = Object.create(null);
  book.rows = list.slice(0, 2000).filter(function (s) {
    if (!_l438IsObj(s) || s.id == null || seen[String(s.id)]) return false;
    seen[String(s.id)] = true;
    return true;
  }).map(function (s) { return _l438Row(s, today, jb, e3); });
  var rank = { tight: 0, unknown: 1, full: 2, closed: 3 };
  book.rows.sort(function (a, b) {
    if (rank[a.phase] !== rank[b.phase]) return rank[a.phase] - rank[b.phase];
    return (b.gap || 0) - (a.gap || 0);
  });
  var openRows = book.rows.filter(function (r) { return r.open; });
  var wageYuan = jb && jb.wageCount > 0 && jb.wageYuan > 0
    ? jb.wageYuan : null;
  var revYuan = jb && jb.revCount > 0 && jb.revYuan > 0
    ? jb.revYuan : null;
  /* 近七天离职：各店离职记数有则摆，没有明说暂缺 */
  var dayStats = e3 && _l438IsObj(e3.dayStats) ? e3.dayStats : null;
  if (dayStats) {
    var quits = 0, quitsKnown = false;
    for (var d = today - 6; d <= today; d++) {
      var byDay = _l438IsObj(dayStats[String(d)]) ? dayStats[String(d)] : null;
      if (!byDay) continue;
      Object.keys(byDay).slice(0, 2000).forEach(function (sid) {
        var ds = byDay[sid];
        if (_l438IsObj(ds) && isFinite(+ds.quits) && +ds.quits >= 0) {
          quits += Math.round(+ds.quits);
          quitsKnown = true;
        }
      });
    }
    if (quitsKnown) book.recentQuits = quits;
  }
  openRows.forEach(function (r) {
    r.logs.forEach(function (x) {
      book.recruitLogs.push({ day: x.day, dateTxt: x.dateTxt,
        storeName: r.name, text: x.text });
    });
  });
  book.recruitLogs.sort(function (a, b) { return b.day - a.day; });
  book.recruitLogs = book.recruitLogs.slice(0, 6);
  book.group = {
    storeCount: book.rows.length,
    openCount: openRows.length,
    quotaTotal: openRows.reduce(function (n, r) {
      return n + (r.quota || 0);
    }, 0),
    quotaKnownCount: openRows.filter(function (r) {
      return r.quota != null;
    }).length,
    onDutyTotal: openRows.reduce(function (n, r) {
      return n + (r.onDuty || 0);
    }, 0),
    onDutyKnownCount: openRows.filter(function (r) {
      return r.onDuty != null;
    }).length,
    gapTotal: openRows.reduce(function (n, r) {
      return n + (r.gap || 0);
    }, 0),
    tightCount: openRows.filter(function (r) {
      return r.phase === 'tight';
    }).length,
    unknownGapCount: openRows.filter(function (r) {
      return r.phase === 'unknown';
    }).length,
    postingCount: openRows.filter(function (r) {
      return r.posting;
    }).length,
    wageYuan: wageYuan, revYuan: revYuan,
    wageRatePct: wageYuan != null && revYuan > 0
      ? _l438Round1(wageYuan / revYuan * 100) : null,
    recentQuits: book.recentQuits,
    journalKnown: !!jb,
    journalIncomplete: !!(jb && jb.incomplete),
  };
  return book;
}
function _l438Chain(book) {
  var g = book.group;
  var steps = [];
  if (!g) return steps;
  var tightRows = book.rows.filter(function (r) {
    return r.phase === 'tight';
  });
  var tightTxt = tightRows.length
    ? tightRows.slice(0, 4).map(function (r) {
        return r.name + '编制 ' + (r.quota == null ? '暂缺' : r.quota + ' 人') +
          '、在岗 ' + (r.onDuty == null ? '暂缺' : r.onDuty + ' 人') +
          '、' + (r.vacancyTxt || '缺 ' + r.gap + ' 人');
      }).join('；')
    : '眼下没有记着缺口的店';
  steps.push({ key: 'gap', label: '一、人手紧不紧',
    known: g.gapTotal > 0 || g.unknownGapCount === 0,
    value: g.gapTotal > 0 ? '缺 ' + g.gapTotal + ' 人' : '暂缺',
    text: '在营 ' + g.openCount + ' 家店，编制合计 ' + g.quotaTotal +
      ' 人（' + g.quotaKnownCount + ' 家读得到编制），在岗合计 ' +
      g.onDutyTotal + ' 人（' + g.onDutyKnownCount +
      ' 家读得到在岗名单），缺口一共 ' + g.gapTotal + ' 人、' +
      g.tightCount + ' 家店人手紧' +
      (g.unknownGapCount
        ? '，还有 ' + g.unknownGapCount + ' 家缺口暂缺先算不了' : '') +
      '。' + tightTxt + '。' });
  var pressureTxt = tightRows.length
    ? tightRows.slice(0, 4).map(function (r) {
        return r.name + (r.ordersPerStaff != null
          ? '昨日 ' + r.orders + ' 单、在岗 ' + r.onDuty +
            ' 人，每位在岗店员约接 ' + r.ordersPerStaff + ' 单'
          : '昨日单量或在岗人数暂缺，每位店员接多少单算不了');
      }).join('；')
    : '没有人手紧的店，排班压力这截先摆不出来';
  var fullRow = book.rows.filter(function (r) {
    return r.phase === 'full' && r.ordersPerStaff != null;
  })[0];
  steps.push({ key: 'pressure', label: '二、排班压力',
    known: tightRows.some(function (r) {
      return r.ordersPerStaff != null;
    }),
    value: tightRows.length && tightRows[0].ordersPerStaff != null
      ? '每人约 ' + tightRows[0].ordersPerStaff + ' 单' : '暂缺',
    text: pressureTxt +
      (fullRow ? '；人齐的' + fullRow.name + '每位在岗店员约接 ' +
        fullRow.ordersPerStaff + ' 单，摆在一起对照' : '') +
      '。缺口没补上，在岗的人顶班，排班压力先压在这几个人身上；' +
      '这只是现账对照，不编排班表。' });
  steps.push({ key: 'wait', label: '三、出餐等待',
    known: false, value: '暂缺',
    text: '出餐等待几分钟现账没单列，暂缺，不编等待时间。' +
      '人手紧时厨房与前台都更忙，客人等得久不久要看当班怎么排，' +
      '这里只把缺口与每位店员接单量摆出来对照，不把等待都算到人手头上。' });
  steps.push({ key: 'revenue', label: '四、工资与营收',
    known: g.wageRatePct != null,
    value: g.wageRatePct != null ? '工资约占 ' + g.wageRatePct + '%' : '暂缺',
    text: (g.wageYuan != null && g.revYuan != null
      ? '本月工资流水 ' + _l438Money(g.wageYuan) +
        '（含总部与门店发薪、缺口顶班加班费），本月堂食营收流水 ' +
        _l438Money(g.revYuan) + '，工资约占堂食营收的 ' +
        g.wageRatePct + '%，照本月真记流水现算。'
      : '本月工资流水或堂食营收流水有一头暂缺，工资占营收几成先算不了，不编占比。') +
      (g.recentQuits != null
        ? '近七天各店离职记了 ' + g.recentQuits + ' 人。'
        : '近七天离职记数暂缺。') +
      '营收涨落有客流、价格、天气这些缘故，只摆对照，不都算到人手头上。' });
  return steps;
}
function _l438Step(kind, today, cash, book, st) {
  var g = book.group || { gapTotal: 0, tightCount: 0, openCount: 0,
    unknownGapCount: 0 };
  var cost = _l438Cost(kind, { gap: g.gapTotal });
  var last = st && st.entries.length ? st.entries[0] : null;
  var nextDay = last ? last.day + _l438Params.coolDays : 0;
  var why = '';
  if (!book.known || !g.openCount) why = '门店名单暂缺，先把各店人手对上再办';
  else if (!g.gapTotal && g.unknownGapCount) {
    why = '各店缺口暂缺，缺几个人先算不了，不花这笔钱';
  } else if (!g.gapTotal) why = '各店人齐了，没有缺口，先不用办';
  else if (cash == null) why = '公司现金的账还没对上，够不够付先看不了';
  else if (cash < cost.totalYuan) {
    why = '公司现金眼下 ' + _l438Money(cash) + '，不够付这一回的 ' +
      _l438Money(cost.totalYuan);
  } else if (today < nextDay) {
    why = '上回' + _l438Date(last.day) + '刚办过' + last.kindName +
      '（单号 ' + last.docNo + '），' + _l438Date(nextDay) +
      '之后再办下一回';
  }
  return { kind: kind, kindName: _l438KindNames[kind],
    can: !why, why: why || ('缺口一共 ' + g.gapTotal + ' 人、' +
      g.tightCount + ' 家店人手紧，照这个样子办'),
    baseYuan: cost.baseYuan, subYuan: cost.subYuan,
    totalYuan: cost.totalYuan, nextDay: nextDay || null,
    nextTxt: nextDay ? _l438Date(nextDay) : '' };
}
function _l438EntryView(e, book, today) {
  var g = book.group || { gapTotal: 0, tightCount: 0, openCount: 0,
    wageRatePct: null };
  var due = today >= e.day + _l438Params.coolDays;
  var text = _l438Date(e.day) + '办了' + e.kindName + '（单号 ' +
    e.docNo + '），花了 ' + _l438Money(e.totalYuan) + '；当时缺口 ' +
    e.gapBefore + ' 人、' + e.tightBefore + ' 家店人手紧、在营 ' +
    e.openBefore + ' 家。眼下缺口 ' + g.gapTotal + ' 人、' +
    g.tightCount + ' 家店人手紧、在营 ' + g.openCount + ' 家' +
    (g.wageRatePct != null
      ? '，本月工资约占堂食营收的 ' + g.wageRatePct + '%' : '') +
    '。' + (due
      ? '两头只摆对照，缺口变了有招人、离职、编制调整这些缘故，不都算到这一笔头上。'
      : _l438Date(e.day + _l438Params.coolDays) + '回看当时与眼下对照。');
  return { docNo: e.docNo, kind: e.kind, kindName: e.kindName,
    day: e.day, dateTxt: _l438Date(e.day), totalYuan: e.totalYuan,
    gapBefore: e.gapBefore, tightBefore: e.tightBefore,
    openBefore: e.openBefore, due: due, text: text };
}
function _l438Review(st, book, today) {
  var history = st ? st.entries.map(function (e) {
    return _l438EntryView(e, book, today);
  }) : [];
  var bucket = function (fromDay, toDay) {
    var rows = history.filter(function (e) {
      return e.day > fromDay && e.day <= toDay;
    });
    return { count: rows.length,
      totalYuan: rows.reduce(function (n, e) { return n + e.totalYuan; }, 0) };
  };
  var recent = bucket(today - _l438Params.windowDays, today);
  var earlier = bucket(today - _l438Params.windowDays * 2,
    today - _l438Params.windowDays);
  var text = history.length
    ? '近一个月亲手办过 ' + recent.count + ' 回、花了 ' +
      _l438Money(recent.totalYuan) + '；再往前一个月办过 ' +
      earlier.count + ' 回、花了 ' + _l438Money(earlier.totalYuan) +
      '。回看只摆当时与眼下对照，不都算到哪一笔头上。'
    : '还没亲手办过高峰时段加派人手或提前启动招聘；哪家店人手紧了，就亲手办一回，一个月后回看。';
  return { history: history, recent: recent, earlier: earlier, text: text };
}
function labor438View(selId) {
  var P = _l438Params;
  var today = _l438Day();
  var cash = _l438Cash();
  var st = _l438Peek();
  var book = _l438Book(today);
  var want = selId != null && selId !== '' ? String(selId) : _l438SelId;
  var sel = null;
  book.rows.forEach(function (r) { if (!sel && r.id === want) sel = r; });
  if (!sel) sel = book.rows[0] || null;
  var g = book.group || { storeCount: 0, openCount: 0, quotaTotal: 0,
    quotaKnownCount: 0, onDutyTotal: 0, onDutyKnownCount: 0,
    gapTotal: 0, tightCount: 0, unknownGapCount: 0, postingCount: 0,
    wageYuan: null, revYuan: null, wageRatePct: null,
    recentQuits: null, journalKnown: false, journalIncomplete: false };
  var missing = [];
  if (!book.known) {
    missing.push('门店名单暂缺，各店缺几个人先看不了，不编人数。');
  }
  if (book.known && !g.openCount) {
    missing.push('眼下没有在营的店，人手这串先摆不出来。');
  }
  if (g.unknownGapCount) {
    missing.push(g.unknownGapCount + ' 家店缺口暂缺（编制或在岗名单没读到），读到多少摆多少。');
  }
  if (book.known && !g.journalKnown) {
    missing.push('公司流水暂缺，本月工资占堂食营收几成先看不了。');
  } else if (book.known && g.wageYuan == null) {
    missing.push('本月工资流水暂缺（没记到发薪/工资/薪酬/加班费），占比先算不了。');
  } else if (book.known && g.revYuan == null) {
    missing.push('本月堂食营收流水暂缺，工资占比先算不了。');
  }
  if (g.journalIncomplete) {
    missing.push('本月流水只剩后半截，工资与营收合计不完整，明说不冒充全月。');
  }
  if (book.known && g.recentQuits == null) {
    missing.push('近七天离职记数暂缺，先不编走了几个人。');
  }
  if (cash == null) {
    missing.push('公司现金的账还没对上，干预要花多少、够不够付先看不了。');
  }
  var recruitText = book.recruitLogs.length
    ? book.recruitLogs.map(function (x) {
        return x.dateTxt + ' ' + x.storeName + '：' + x.text;
      }).join(' ')
    : '招聘日志暂缺，各店招没招人先看不了，不编进度。';
  if (g.postingCount) {
    recruitText += ' 眼下 ' + g.postingCount + ' 家店正在招人。';
  }
  var review = _l438Review(st, book, today);
  var text = !book.known
    ? '门店名单还没对上，各店编制、在岗与缺口先看不了，不编人数。'
    : '在营 ' + g.openCount + ' 家店，编制合计 ' + g.quotaTotal +
      ' 人（' + g.quotaKnownCount + ' 家读得到编制）、在岗合计 ' +
      g.onDutyTotal + ' 人（' + g.onDutyKnownCount +
      ' 家读得到在岗名单），缺口一共 ' +
      g.gapTotal + ' 人（' + g.tightCount + ' 家店人手紧' +
      (g.unknownGapCount ? '、' + g.unknownGapCount + ' 家缺口暂缺' : '') +
      '）。' + (g.wageRatePct != null
        ? '本月工资流水 ' + _l438Money(g.wageYuan) +
          '，约占堂食营收的 ' + g.wageRatePct + '%。'
        : '本月工资占堂食营收几成暂缺。') +
      (cash == null ? '' : '公司现金眼下 ' + _l438Money(cash) + '。');
  return {
    known: book.known && g.openCount > 0,
    day: today, dateTxt: _l438Date(today), cashYuan: cash,
    group: g, rows: book.rows.slice(0, P.topRows),
    allRows: book.rows, selId: sel ? sel.id : '', sel: sel,
    chain: _l438Chain(book),
    recruitLogs: book.recruitLogs, recruitText: recruitText,
    steps: { peak: _l438Step('peak', today, cash, book, st),
      recruit: _l438Step('recruit', today, cash, book, st) },
    history: review.history, review: review,
    missing: missing, text: text,
  };
}
function _l438Gate(fee, opts, what) {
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
      _l438Money(fee) + '，没确认之前一分钱不动。',
  };
}
function _l438GateRollback(opts) {
  try {
    if (typeof governanceMajorGateRollback === 'function') {
      governanceMajorGateRollback(opts);
    }
  } catch (e) {}
}
function _l438GateCommit(opts) {
  try {
    if (typeof governanceMajorGateCommit === 'function') {
      governanceMajorGateCommit(opts);
    }
  } catch (e) {}
}
/* 公司现金一处出钱：高峰时段加派人手与提前启动招聘的
 * 办事费只从这里走，misc 科目、挂本卡编号。付不出去
 * 整笔不动。 */
function _l438PayCompany(total, why) {
  try {
    return !!(typeof GAME !== 'undefined' && GAME.mut && GAME.mut.money &&
      typeof GAME.mut.money.spend === 'function' &&
      GAME.mut.money.spend(total, why,
        { acct: 'misc', bizRef: { type: 'labor438', id: 'hq' },
          memo: why }));
  } catch (e) { return false; }
}
function _l438RefundCompany(total, docNo) {
  try {
    var why = '办事费退回（单号 ' + docNo + '）';
    return !!(typeof GAME !== 'undefined' && GAME.mut && GAME.mut.money &&
      typeof GAME.mut.money.earn === 'function' &&
      GAME.mut.money.earn(total, why,
        { acct: 'misc', bizRef: { type: 'labor438', id: 'hq' },
          memo: why }));
  } catch (e) { return false; }
}
function _l438RecordAlive(docNo) {
  var st = _l438Peek();
  return !!(st && Array.isArray(st.entries) &&
    st.entries.some(function (e) { return e.docNo === docNo; }));
}

/* ---------- 亲手干预：高峰时段加派人手 / 提前启动招聘（两步确认） ---------- */
function labor438Help(kindName, confirmed, opts) {
  opts = (opts && typeof opts === 'object' && !Array.isArray(opts)) ? opts : {};
  var kind = _l438KindId(kindName);
  if (!kind) {
    return _l438Reject('kind',
      '没认出办哪一件，先选高峰时段加派人手还是提前启动招聘再办，钱一分没动。');
  }
  var today = _l438Day();
  var view = labor438View();
  var step = view.steps[kind];
  if (!step.can) {
    return _l438Reject('help',
      '这一回先办不了：' + step.why + '，钱一分没动。',
      { kind: kind, totalYuan: step.totalYuan });
  }
  var g = view.group;
  var confirmKey = kind + ':' + step.totalYuan + ':' + today + ':' +
    g.gapTotal + ':' + g.tightCount + ':' + g.openCount + ':' +
    g.wageYuan + ':' + g.revYuan + ':' + view.cashYuan;
  var askedKey = _l438Confirm;
  var yesKey = typeof confirmed === 'string' ? confirmed
    : confirmed === true ? askedKey : '';
  if (!yesKey || !askedKey) {
    _l438Confirm = confirmKey;
    return _l438Reject('confirm',
      '真要' + step.kindName + '吗？缺口一共 ' + g.gapTotal +
      ' 人、' + g.tightCount + ' 家店人手紧、在营 ' + g.openCount +
      ' 家' + (g.wageRatePct != null
        ? '，本月工资约占堂食营收的 ' + g.wageRatePct + '%' : '') +
      '。' + (kind === 'peak'
        ? '把高峰时段的人手先加派上，顶过饭点最忙的那一阵，办事底钱 '
        : '把招聘先提前启动，缺口岗位早点有人来应，办事底钱 ') +
      _l438Money(step.baseYuan) + '、跑动花费 ' +
      _l438Money(step.subYuan) + '，一共 ' +
      _l438Money(step.totalYuan) +
      '，钱从公司现金出。这一笔只记你亲手办过这件事和当时缺口的样子，' +
      '不改在岗名单、不替门店发招聘，同一笔钱不算两遍。' +
      '一个月后回看当时与眼下对照。想好了再确认，什么都还没变。',
      { needConfirm: true, kind: kind,
        confirmed: confirmKey, confirmKey: confirmKey,
        gapTotal: g.gapTotal, tightCount: g.tightCount,
        totalYuan: step.totalYuan });
  }
  if (yesKey !== askedKey || yesKey !== confirmKey) {
    var askedYuan = +String(askedKey).split(':')[1];
    _l438Confirm = confirmKey;
    return _l438Reject('confirm',
      '这一回和刚才问你时对不上了：刚才一共 ' +
      _l438Money(isFinite(askedYuan) ? askedYuan : 0) + '，眼下一共 ' +
      _l438Money(step.totalYuan) +
      '，日子或缺口的样子也可能变了，钱一分没动。照眼下再确认一遍，确认了才办。',
      { needConfirm: true, kind: kind,
        confirmed: confirmKey, confirmKey: confirmKey,
        askedYuan: isFinite(askedYuan) ? askedYuan : null,
        totalYuan: step.totalYuan });
  }
  var gateOpts = {
    confirm: true, founderConfirmed: opts.founderConfirmed === true,
  };
  var gate = _l438Gate(step.totalYuan, gateOpts, '这一回干预');
  if (gate) { _l438Msg = gate.msg; return gate; }
  var hadKey = _l438HasState();
  var st = _l438Ensure();
  var undoKey = function () {
    if (!hadKey) {
      try { delete GAME.state.cross.labor438; } catch (e) {}
    }
  };
  if (!st) {
    _l438GateRollback(gateOpts);
    return _l438Reject('state', '眼下记不下这一笔，过会儿再试，钱一分没动。');
  }
  var fresh = labor438View();
  var freshStep = fresh.steps[kind];
  if (!freshStep.can || freshStep.totalYuan !== step.totalYuan ||
      fresh.group.gapTotal !== g.gapTotal ||
      fresh.group.tightCount !== g.tightCount ||
      fresh.group.openCount !== g.openCount ||
      fresh.group.wageYuan !== g.wageYuan ||
      fresh.group.revYuan !== g.revYuan ||
      fresh.cashYuan !== view.cashYuan) {
    undoKey();
    _l438GateRollback(gateOpts);
    return _l438Reject('help',
      '眼下的缺口和刚才对不上，先不办，钱一分没动。', { kind: kind });
  }
  st = _l438Ensure() || st;
  var seq = _l438NextSeq(st);
  var docNo = _l438DocPrefix[kind] + '-' + _l438Ymd(today) + '-' +
    String(seq).padStart(3, '0');
  var basis = '缺口 ' + g.gapTotal + ' 人、' + g.tightCount +
    ' 家店人手紧、在营 ' + g.openCount + ' 家' +
    (g.wageRatePct != null
      ? '，本月工资约占堂食营收的 ' + g.wageRatePct + '%' : '') +
    '；亲手办' + step.kindName + '，底钱 ' +
    _l438Money(step.baseYuan) + '、跑动花费 ' +
    _l438Money(step.subYuan) + '，钱从公司现金出，不改在岗名单。';
  var why = step.kindName + ' 缺口' + g.gapTotal +
    '人 紧店' + g.tightCount + '家 在营' + g.openCount +
    '家（单号 ' + docNo + '）';
  if (!_l438PayCompany(step.totalYuan, why)) {
    undoKey();
    _l438GateRollback(gateOpts);
    return _l438Reject('settle',
      '这一回的钱没能付出去，干预没办成，钱一分没动，稍后再试。',
      { kind: kind });
  }
  st.seq = Math.max(Math.min(st.seq || 0, 999999999), seq);
  st.entries.unshift({
    id: 'labor438-' + seq, docNo: docNo, kind: kind,
    kindName: step.kindName,
    gapBefore: g.gapTotal, tightBefore: g.tightCount,
    openBefore: g.openCount,
    baseYuan: step.baseYuan, subYuan: step.subYuan,
    totalYuan: step.totalYuan,
    day: today, basis: basis, seqNo: seq, verified: true,
  });
  var cleaned = _l438Peek();
  if (cleaned) GAME.state.cross.labor438 = cleaned;
  if (!_l438RecordAlive(docNo)) {
    var refunded = _l438RefundCompany(step.totalYuan, docNo);
    _l438GateRollback(gateOpts);
    undoKey();
    _l438Confirm = '';
    return _l438Reject('settle',
      refunded
        ? '这一回的账没能记稳，办事费已退回公司现金，先不办，稍后再试。'
        : '这一回的账没能记稳，办事费退回也失败了，先别重复办，核对公司现金流水（单号 ' + docNo + '）再说。',
      { kind: kind });
  }
  _l438GateCommit(gateOpts);
  _l438Confirm = '';
  _l438Msg = '✓ ' + _l438Date(today) + '，办了' + step.kindName +
    '（单号 ' + docNo + '），花了 ' + _l438Money(step.totalYuan) +
    '（底钱 ' + _l438Money(step.baseYuan) + '、跑动花费 ' +
    _l438Money(step.subYuan) + '）；当时缺口 ' + g.gapTotal +
    ' 人、' + g.tightCount + ' 家店人手紧，' +
    _l438Date(today + _l438Params.coolDays) +
    '回看当时与眼下对照。两件合算隔三十天再办下一回。';
  return {
    ok: true, docNo: docNo, kind: kind, kindName: step.kindName,
    gapBefore: g.gapTotal, tightBefore: g.tightCount,
    openBefore: g.openCount,
    baseYuan: step.baseYuan, subYuan: step.subYuan,
    totalYuan: step.totalYuan,
    dateTxt: _l438Date(today), basis: basis, msg: _l438Msg,
  };
}
function labor438Act(act, arg, confirmed) {
  var kind = _l438KindId(act);
  if (kind) {
    return labor438Help(kind,
      confirmed === true || typeof confirmed === 'string'
        ? confirmed : false,
      { founderConfirmed: !!(arg && typeof arg === 'object' &&
          arg.founderConfirmed === true) });
  }
  return { ok: false, reason: 'act', msg: '这件事先不做，各店人手慢慢看。' };
}

/* ---------- 卡片：劳动力市场（只看不落键） ---------- */
function _l438BtnStyle(disabled, active) {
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
function _l438HeadStyle() {
  return 'margin-top:10px;font-weight:700;color:#E8C87E;overflow-wrap:anywhere';
}
function _l438SubStyle() {
  return 'opacity:.82;font-size:12px;color:#D8E2DC;overflow-wrap:anywhere';
}
function _l438RowHtml(label, amountTxt, note) {
  return '<div style="box-sizing:border-box;display:flex;flex-wrap:wrap;' +
    'justify-content:space-between;gap:4px 12px;min-width:0;' +
    'padding:4px 0;border-top:1px solid rgba(216,178,106,.28)">' +
    '<span style="flex:1 1 160px;min-width:0;overflow-wrap:anywhere">' +
    _l438Esc(label) +
    (note ? ' <span style="' + _l438SubStyle() + '">' +
      _l438Esc(note) + '</span>' : '') +
    '</span><span style="flex:0 1 auto;min-width:0;text-align:right;' +
    'font-weight:700;overflow-wrap:anywhere;color:#E8C87E">' +
    _l438Esc(amountTxt) + '</span></div>';
}
function labor438CardHTML() {
  var view = labor438View();
  var html = '<div class="labor438-card" style="' +
    'box-sizing:border-box;min-width:0;overflow-wrap:anywhere;' +
    'background:linear-gradient(165deg,rgba(20,36,44,.92),' +
    'rgba(24,42,50,.88) 58%,rgba(18,32,40,.92));' +
    'backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);' +
    'border:1px solid rgba(216,178,106,.45);' +
    'border-left:4px solid #C99A3C;border-radius:16px;' +
    'padding:12px;color:#F3EAD8">';
  html += '<div style="font-weight:700;font-size:15px">劳动力市场</div>';
  html += '<div style="' + _l438SubStyle() + '">' +
    '各店要几个人、眼下在岗几个人、缺几个人，一眼看清；账上没记的明说暂缺。' +
    '</div>';
  if (_l438Msg) {
    html += '<div role="status" style="margin:6px 0;overflow-wrap:anywhere">' +
      _l438Esc(_l438Msg) + '</div>';
  }
  html += '<div style="margin:6px 0;overflow-wrap:anywhere">' +
    _l438Esc(view.text) + '</div>';
  html += '<div style="' + _l438HeadStyle() + '">▲ 按店看人手，挑一家细看</div>';
  if (!view.rows.length) {
    html += '<div style="' + _l438SubStyle() + ';padding:2px 0">' +
      '门店名单暂缺，这里先空着，不编哪家店缺人。' + '</div>';
  }
  var rowsShown = (_l438ShowAll && view.allRows) ? view.allRows : view.rows;
  if (view.allRows && view.allRows.length > view.rows.length) {
    html += '<div style="' + _l438SubStyle() + ';padding:2px 0">' +
      (_l438ShowAll
        ? '一共 ' + view.allRows.length + ' 家店，全摆出来了。'
        : '先摆最要紧的 ' + view.rows.length + ' 家，还有 ' +
          (view.allRows.length - view.rows.length) +
          ' 家没摆出来。') + '</div>';
    html += '<button type="button" data-l438-act="more" style="' +
      _l438BtnStyle(false, _l438ShowAll) + '">' +
      (_l438ShowAll ? '收起，只看最要紧的 ' + view.rows.length + ' 家'
        : '展开全部 ' + view.allRows.length + ' 家，挨个都能选') +
      '</button>';
  }
  rowsShown.forEach(function (r) {
    var active = r.id === view.selId;
    var mark = r.phase === 'tight' ? '▲ ' : r.phase === 'full' ? '● ' : '? ';
    html += '<div style="box-sizing:border-box;min-width:0;padding:5px 0;' +
      'border-top:1px solid rgba(216,178,106,.28)">';
    html += _l438RowHtml(
      mark + r.name + ' · ' + r.phaseName,
      (r.gap != null ? '缺 ' + r.gap + ' 人' : '缺口暂缺'),
      ['编制 ' + (r.quota == null ? '暂缺' : r.quota + ' 人'),
        '在岗 ' + (r.onDuty == null ? '暂缺' : r.onDuty + ' 人'),
        r.vacancyTxt,
        r.postingTxt,
        r.ordersPerStaff != null
          ? '每位在岗店员昨日约接 ' + r.ordersPerStaff + ' 单' : '',
        r.wageRatePct != null
          ? '本月工资约占营收 ' + r.wageRatePct + '%' : '',
      ].filter(Boolean).join('，'));
    html += '<button type="button" data-l438-act="sel|' +
      _l438Esc(encodeURIComponent(r.id)) +
      '" aria-pressed="' + (active ? 'true' : 'false') + '" style="' +
      _l438BtnStyle(false, active) + '">' +
      (active ? '● 正在看这一家' : '◆ 看这一家') + ' · ' +
      _l438Esc(r.name) + '</button>';
    html += '</div>';
  });
  if (view.sel) {
    var sel = view.sel;
    html += '<div style="' + _l438HeadStyle() + '">☰ ' +
      _l438Esc(sel.name) + '的人手</div>';
    html += _l438RowHtml('编制与在岗',
      (sel.quota == null ? '编制暂缺' : '编制 ' + sel.quota + ' 人') +
      ' · ' + (sel.onDuty == null ? '在岗暂缺' : '在岗 ' + sel.onDuty + ' 人'),
      [sel.vacancyTxt, sel.postingTxt,
        sel.gapSrc ? '缺口照' + sel.gapSrc : '',
        sel.mgr ? '店长' + sel.mgr : ''].filter(Boolean).join('，'));
    html += _l438RowHtml('本月工资与营收',
      sel.wageRatePct != null
        ? '工资约占 ' + sel.wageRatePct + '%' : '占比暂缺',
      ['工资流水 ' + (sel.wageYuan == null ? '暂缺' : _l438Money(sel.wageYuan)),
        '堂食营收流水 ' + (sel.revYuan == null ? '暂缺' : _l438Money(sel.revYuan)),
        sel.ordersPerStaff != null
          ? '每位在岗店员昨日约接 ' + sel.ordersPerStaff + ' 单' : '',
      ].filter(Boolean).join('，'));
    sel.logs.forEach(function (x) {
      html += '<div style="' + _l438SubStyle() + ';padding:2px 0">' +
        _l438Esc(x.dateTxt + '：' + x.text) + '</div>';
    });
    sel.missing.forEach(function (m) {
      html += '<div style="' + _l438SubStyle() + ';padding:2px 0">' +
        _l438Esc(m) + '</div>';
    });
  }
  html += '<div style="' + _l438HeadStyle() + '">☰ 人手紧一路连到哪</div>';
  view.chain.forEach(function (s) {
    html += _l438RowHtml(s.label, s.value, '');
    html += '<div style="' + _l438SubStyle() + ';padding:2px 0">' +
      _l438Esc(s.text) + '</div>';
  });
  html += '<div style="' + _l438HeadStyle() + '">☰ 招聘与离职</div>';
  html += '<div style="margin:4px 0;overflow-wrap:anywhere">' +
    _l438Esc(view.recruitText) + '</div>';
  html += '<div style="' + _l438SubStyle() + ';padding:2px 0">' +
    _l438Esc(view.group.recentQuits != null
      ? '近七天各店离职记了 ' + view.group.recentQuits + ' 人。'
      : '近七天离职记数暂缺。') + '</div>';
  view.missing.forEach(function (m) {
    html += '<div style="' + _l438SubStyle() + ';padding:2px 0">' +
      _l438Esc(m) + '</div>';
  });
  html += '<div style="' + _l438HeadStyle() + '">¥ 亲手办一回</div>';
  html += '<div style="margin:4px 0;overflow-wrap:anywhere">' +
    '钱从公司现金出；这一笔只记办的事与当时缺口的样子，不改在岗名单，一个月后回看对照。' +
    '</div>';
  _l438Kinds.forEach(function (kind) {
    var step = view.steps[kind];
    var confirming = _l438Confirm.indexOf(kind + ':') === 0;
    html += '<div style="display:flex;flex-wrap:wrap;min-width:0">';
    if (confirming) {
      html += '<span style="flex:1 1 220px;min-width:0;margin:4px 0;' +
        'overflow-wrap:anywhere">真要' + step.kindName + '吗？一共 ' +
        _l438Money(step.totalYuan) + '，钱从公司现金出。</span>';
      html += '<button type="button" data-l438-act="yes|' + kind +
        '" style="' + _l438BtnStyle(false, true) + '">¥ 就这样办</button>';
      html += '<button type="button" data-l438-act="no" style="' +
        _l438BtnStyle(false, false) + '">✦ 再想想</button>';
    } else {
      html += '<button type="button" data-l438-act="ask|' + kind + '"' +
        (step.can ? '' : ' disabled') + ' style="' +
        _l438BtnStyle(!step.can, false) + '">¥ ' + step.kindName +
        ' · ' + _l438Money(step.totalYuan) + '</button>';
    }
    html += '</div>';
    html += '<div style="' + _l438SubStyle() + ';padding:2px 0">' +
      step.kindName + '，底钱 ' + _l438Money(step.baseYuan) +
      '、跑动花费 ' + _l438Money(step.subYuan) + '；' +
      _l438Esc(step.why) + '。</div>';
  });
  html += '<div style="' + _l438HeadStyle() + '">☰ 一个月回看</div>';
  html += '<div style="margin:4px 0;overflow-wrap:anywhere">' +
    _l438Esc(view.review.text) + '</div>';
  if (view.history.length > 6) {
    html += '<div style="' + _l438SubStyle() + ';padding:2px 0">' +
      '一共办过 ' + view.history.length + ' 回，先摆最近 6 回，还有 ' +
      (view.history.length - 6) + ' 回更早的没摆出来。</div>';
  }
  view.history.slice(0, 6).forEach(function (e) {
    html += '<div style="' + _l438SubStyle() + ';padding:2px 0">' +
      _l438Esc(e.text) + '</div>';
  });
  html += '</div>';
  return html;
}
function labor438Bind(root, rerender) {
  if (!root || !root.querySelectorAll) return;
  var done = function (m) {
    _l438Msg = m || '';
    if (typeof rerender === 'function') rerender();
    else if (root) { root.innerHTML = labor438CardHTML(); labor438Bind(root); }
  };
  root.querySelectorAll('[data-l438-act]').forEach(function (b) {
    if (b._l438Bound) return; /* 同一按钮绑两次会点一次办两遍 */
    b._l438Bound = true;
    b.addEventListener('click', function () {
      var act = String(b.getAttribute('data-l438-act') || '');
      var parts = act.split('|');
      var r = null;
      var decode = function (v) {
        try { return decodeURIComponent(v || ''); } catch (e) { return v || ''; }
      };
      if (act === 'more') {
        _l438ShowAll = !_l438ShowAll;
        done('');
        return;
      } else if (parts[0] === 'sel') {
        _l438SelId = decode(parts[1]);
        _l438Confirm = '';
        done('');
        return;
      } else if (parts[0] === 'ask') {
        r = labor438Help(parts[1]);
        if (!r || !r.needConfirm) _l438Confirm = '';
      } else if (parts[0] === 'yes') {
        r = labor438Help(parts[1], _l438Confirm,
          { founderConfirmed: true });
        if (!r || !r.needConfirm) _l438Confirm = '';
      } else if (act === 'no') {
        _l438Confirm = '';
        done('先不办，钱还留在公司现金里，各店缺口照原样记着。');
        return;
      }
      done(r && r.msg);
    });
  });
}
function labor438Mount(el, rerender) {
  if (!el || typeof document === 'undefined' || !document.createElement) return false;
  var card = document.createElement('div');
  card.className = 'miniCard glass';
  card.style.marginBottom = '12px';
  card.innerHTML = '<h4>劳动力市场</h4><div id="labor438CardBox"></div>';
  el.appendChild(card);
  var box = card.querySelector ? card.querySelector('#labor438CardBox') : null;
  if (!box) return false;
  var draw = function () {
    box.innerHTML = labor438CardHTML();
    labor438Bind(box, typeof rerender === 'function' ? rerender : draw);
  };
  draw();
  return true;
}
/* ================= 劳动力市场结束 v4.38 ================= */
