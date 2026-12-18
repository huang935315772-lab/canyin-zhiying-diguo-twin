/* ================= 工资涨了，账怎么传（sandbox/labor450.js）v4.50 =================
 * 阶段三劳动力深化一步（照 design-history/
 * HARDCORE-POSITIONING.md 决策有成本、动态经济环境，
 * 接着 v4.38 劳动力市场往下走）：工资这笔钱从哪儿
 * 出、占堂食营收几成、哪家店最吃紧，摆在一张总部
 * 卡上；老板亲手办一件事，钱真从公司现金出、留单
 * 号凭证；一个月后回看当时与眼下对照。开局零变
 * 化：只看不落键、不改既有数值口径。
 *   ① 只读现账，暂缺明说：各店与集团工资占堂食营
 *      收照本月流水现算（工资认人工科目里写发薪/
 *      工资/薪酬/加班费的，堂食营收认门店营收科
 *      目，退款冲减照净额；本卡两件事的花费不算工
 *      资），哪头没记到哪头明说暂缺，不写 0 冒充
 *      真记。编制读每家店名单上记的人数，在岗读各
 *      店在岗名单，缺口优先认招聘缺口记账、没有记
 *      账时照编制减在岗现算；读不到明说暂缺。近七
 *      天离职认各店离职记数，没记明说暂缺。本月工
 *      资流水逐笔摆最近几笔，流水不在场明说暂缺。
 *   ② 传导只摆对照，不编因果数：工资占比最高的店
 *      与集团占比摆在一起，缺口最重的店与近七天离
 *      职摆在一起；工资涨了利润怎么走、营收涨落算
 *      谁的，这里不替账下结论，只把两头的真数摆清
 *      楚，老板自己掂量。
 *   ③ 亲手办一件事二选一：给缺口最重的店加招工补
 *      贴，或给工资占比最高的店做排班复核。先问一
 *      句确认了才真办，钱只从公司现金一处出（misc
 *      科目、挂本卡编号）留单号，只记办的事、去的
 *      店与当时账面的样子，不改在岗名单、不改工资
 *      流水，同一笔钱不算两遍。办哪件只认真实账：
 *      加补贴要认得出缺口最重的店，做复核要认得出
 *      工资占比最高的店，账暂缺就不花这笔钱。单号
 *      前缀 LE/LF（2026-12-19 grep 核过 sandbox 内
 *      无占用）。
 *   ④ 两件事合算隔三十天再办下一件；账暂缺、现金
 *      不够整笔不动明说为什么；大额另过既有重大事
 *      项核对，没确认一分不动。两步确认记金额、日
 *      子、去的店与当时账面的样子，变价、隔日或样
 *      子变了拒绝重确认不扣款；重复点击被冷却挡
 *      下，不双扣。一个月回看只读现账对照，只看变
 *      化不归因。
 * 状态挂 GAME.state.cross.labor450（格式仍为 1），
 * 懒建只看不落键，旧档照常打开。读档清洗白名单验
 * 真：记录须与公司流水凭证对得上才留（流水已滚动
 * 淘汰的除外），假记录抢不走凭证；entries 丢失但
 * 凭证还在时照凭证重建，冷却与单号不失效重扣；已
 * 退回的不复活。
 * 文案只写游戏世界里的事，日期年月日，按钮不小于
 * 44px。
 * 集成（集成组）：
 *   - 拼版位置：排在 choice448.js / fix448.js 之后
 *     （无硬依赖，守卫 typeof）；加块同步改前一区
 *     块 end，并同步 twin 仓库 sandbox/ 镜像再拼
 *     版；
 *   - 总部 hq.js 加 labor450Box 容器调
 *     labor450Mount(容器)，卡上按钮由本文件自己绑
 *     定处理；
 *   - save.js 登记豁免一行（豁免表加 labor450: 1）
 *     与恢复一行（labor450Restore(_saveClone(
 *     g.cross.labor450))，旧档传 undefined 清残
 *     留）；
 *   - 旧 chain 文件排除表回补新词「给缺口最重的店
 *     加招工补贴|给工资占比最高的店做排班复核」，
 *     本卡流水不进旧链花费重复算（防双计词表）。
 * 函数名查重：labor450 / _l450 前缀在 sandbox 内无
 * 重名（2026-12-19 grep 核过）。 */
var _l450Params = {
  coolDays: 30,           /* 两件事合算隔这么久再办下一件 */
  windowDays: 30,         /* 回看对照：近一个月对再往前一个月 */
  entryCap: 60,           /* 办事记录留最近这么多笔 */
  topRows: 8,             /* 卡上先摆最吃紧的这么多家店 */
  /* 加补贴照那家店缺几个人算，排班复核照那家店工资
   * 占比高低算（占比乘十记账面数），都有封顶。 */
  subsidy: { baseYuan: 1000, perYuan: 250, capYuan: 3400, snapCap: 40 },
  roster: { baseYuan: 900, perYuan: 6, capYuan: 3200, snapCap: 600 },
};
var _l450Kinds = ['subsidy', 'roster'];
var _l450KindNames = { subsidy: '给缺口最重的店加招工补贴',
  roster: '给工资占比最高的店做排班复核' };
var _l450DocPrefix = { subsidy: 'LE', roster: 'LF' };
var _l450SelId = '';     /* 卡上点选的店，只存页面变量 */
var _l450Msg = '';
var _l450Confirm = '';   /* 先问一句时记下事、金额、日子与当时样子，只记在眼前 */
var _l450ShowAll = false; /* 展开全部店，只存页面变量 */

/* ---------- 小工具 ---------- */
function _l450Esc(s) {
  return String(s == null ? '' : s).replace(/[&<>\"']/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
  });
}
function _l450Num(v, lo, hi, dft) {
  var n = +v;
  if (!isFinite(n)) return dft;
  return Math.max(lo, Math.min(hi, n));
}
function _l450Round1(n) { return Math.round((+n || 0) * 10) / 10; }
function _l450Day() {
  try {
    var d = +GAME.state.time.day;
    if (isFinite(d) && d >= 1 && d <= 100000) return Math.floor(d);
  } catch (e) {}
  try { return (typeof gDay !== 'undefined' && isFinite(+gDay)) ? Math.floor(+gDay) : 214; }
  catch (e) { return 214; }
}
/* 日历锚点：第 1 天 = 2026年5月4日（store.js 唯一来源） */
function _l450DateObj(day) {
  var dt = new Date(2026, 4, 4 + (Math.floor(day) - 1));
  try { if (typeof gameDate === 'function') dt = gameDate(day); } catch (e) {}
  return dt;
}
function _l450Date(day) {
  try { if (typeof fmtDate === 'function') return fmtDate(day); } catch (e) {}
  var dt = _l450DateObj(day);
  return dt.getFullYear() + '年' + (dt.getMonth() + 1) + '月' + dt.getDate() + '日';
}
function _l450Ymd(day) {
  var dt = _l450DateObj(day);
  return dt.getFullYear() + String(dt.getMonth() + 1).padStart(2, '0') +
    String(dt.getDate()).padStart(2, '0');
}
function _l450Ym(day) {
  var dt = _l450DateObj(day);
  return dt.getFullYear() + '-' + String(dt.getMonth() + 1).padStart(2, '0');
}
function _l450Money(yuan) {
  var n = Math.round(+yuan || 0);
  return (n < 0 ? '-¥' : '¥') + Math.abs(n).toLocaleString('zh-CN');
}
function _l450State() {
  try {
    return (typeof GAME !== 'undefined' && GAME && GAME.state &&
      typeof GAME.state === 'object') ? GAME.state : null;
  } catch (e) { return null; }
}
function _l450IsObj(v) { return !!v && typeof v === 'object' && !Array.isArray(v); }
function _l450ReadNum(v, lo, hi) {
  if (typeof v !== 'number' || !isFinite(v)) return null;
  if (v < lo || v > hi) return null;
  return v;
}
function _l450Cash() {
  var st = _l450State();
  var c = st && st.money ? st.money.cash : null;
  return (typeof c === 'number' && isFinite(c)) ? c : null;
}
function _l450Reject(reason, msg, extra) {
  var r = { ok: false, reason: reason, msg: msg };
  if (extra) Object.keys(extra).forEach(function (k) { r[k] = extra[k]; });
  _l450Msg = msg;
  return r;
}
function _l450KindId(v) {
  if (_l450Kinds.indexOf(v) >= 0) return v;
  var hit = null;
  _l450Kinds.forEach(function (k) {
    if (_l450KindNames[k] === v) hit = k;
  });
  return hit;
}
/* 办事花费：照当时账面数算跑动花费，都有封顶；清洗时
 * 照同一规矩重算对平。 */
function _l450Cost(kind, snapNum) {
  var kp = _l450Params[kind];
  var sub = kp.perYuan *
    Math.min(kp.snapCap, Math.max(0, Math.round(+snapNum || 0)));
  var total = Math.min(kp.capYuan, kp.baseYuan + sub);
  return { baseYuan: kp.baseYuan, subYuan: total - kp.baseYuan,
    totalYuan: total };
}
function _l450HasState() {
  try {
    return !!(typeof GAME !== 'undefined' && GAME.state && GAME.state.cross &&
      GAME.state.cross.labor450 &&
      typeof GAME.state.cross.labor450 === 'object' &&
      !Array.isArray(GAME.state.cross.labor450));
  } catch (e) { return false; }
}
function _l450Blank(today) {
  return { v: 1, seq: 0, engagedDay: today, entries: [] };
}
function _l450NextSeq(st0) {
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
/* 公司流水里对得上凭证的办事记录：单号、日子、金额都
 * 对得上，摘要是办事那一处写下的那句，还认得出当时
 * 去的哪家店、账面数、缺口几人、几家店人手紧、几家
 * 在营；清洗留记录时这类先留。已退回的同单号抵消，
 * 不复活。 */
function _l450JournalVerified() {
  var hits = [];
  var st = _l450State();
  var journal = st && st.money ? st.money.journal : null;
  if (!Array.isArray(journal)) return hits;
  journal.forEach(function (e) {
    if (!_l450IsObj(e)) return;
    var memo = String(e.memo || '');
    var kind = memo.indexOf(_l450KindNames.subsidy + ' ') === 0 ? 'subsidy'
      : memo.indexOf(_l450KindNames.roster + ' ') === 0 ? 'roster' : '';
    if (!kind) return;
    var m = /(?:LE|LF)-(\d{8})-(\d{3,9})(?!\d)/.exec(memo);
    if (!m) return;
    var hM = new RegExp('^' + _l450KindNames[kind] +
      ' 店(\\S+) 账面(\\d+) 缺口(\\d+)人 紧店(\\d+)家 在营(\\d+)家（单号 ' +
      m[0] + '）$').exec(memo);
    if (!hM) return;
    var biz = _l450IsObj(e.bizRef) ? e.bizRef : null;
    if (!biz || biz.type !== 'labor450' || String(biz.id) !== 'hq') return;
    var targetId = hM[1];
    try { targetId = decodeURIComponent(hM[1]); } catch (err) {}
    hits.push({
      docNo: m[0], kind: kind, targetId: targetId,
      day: Math.floor(_l450Num(e.day, 0, 100000, 0)),
      amountYuan: Math.round(-_l450Num(e.amountC, -10000000000000, 0, 0) / 100),
      snapNum: +hM[2], gap: +hM[3], tight: +hM[4], open: +hM[5],
    });
  });
  journal.forEach(function (e) {
    if (!_l450IsObj(e)) return;
    var rm = /^办事费退回（单号 ([A-Z]{2}-\d{8}-\d{3,9})）$/
      .exec(String(e.memo || ''));
    if (!rm) return;
    var biz = _l450IsObj(e.bizRef) ? e.bizRef : null;
    if (!biz || biz.type !== 'labor450' || String(biz.id) !== 'hq') return;
    var amt = _l450Num(e.amountC, 0, 10000000000000, 0);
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
function _l450StoreName(id) {
  var st = _l450State();
  var list = st && _l450IsObj(st.stores) &&
    Array.isArray(st.stores.list) ? st.stores.list : null;
  if (list) {
    for (var i = 0; i < list.length; i++) {
      if (_l450IsObj(list[i]) && String(list[i].id) === String(id)) {
        return String(list[i].name || '').trim().slice(0, 60) || '没名字的店';
      }
    }
  }
  return '那家店';
}
/* 坏档清洗：只认白名单格子。记录须种类对、办事花费照
 * 当时账面数重算对平、单号样子对且单号里的日子与记
 * 录日子对得上、日子不在往后。合格记录先全筛出来再
 * 排新旧截断，垃圾挤不掉真记录；重复单号优先留流水
 * 对得上的那笔。挨得比三十天还近的后到记录不留；单
 * 独塞的假日子不算数。只清洗已有状态，不给旧档添
 * 格。 */
function _l450Clean(st) {
  if (!st || typeof st !== 'object' || Array.isArray(st)) return null;
  var today = _l450Day();
  var P = _l450Params;
  var hits = _l450JournalVerified();
  var entries = [];
  var intOf = function (v, hi) {
    var n = _l450ReadNum(v, 0, hi);
    return n == null ? null : Math.round(n);
  };
  var snapOk = function (snapNum, gap, tight, open) {
    return snapNum != null && snapNum >= 1 && gap != null &&
      tight != null && open != null && open >= 1 && open >= tight;
  };
  var pushEntry = function (o) {
    var cost = _l450Cost(o.kind, o.snapNum);
    entries.push({
      id: 'labor450-' + o.seqNo, docNo: o.docNo, kind: o.kind,
      kindName: _l450KindNames[o.kind],
      targetId: String(o.targetId), targetName: o.targetName,
      snapNum: o.snapNum, gapBefore: o.gap,
      tightBefore: o.tight, openBefore: o.open,
      baseYuan: cost.baseYuan, subYuan: cost.subYuan,
      totalYuan: cost.totalYuan,
      day: o.day, basis: String(o.basis || '').slice(0, 240),
      seqNo: o.seqNo, verified: false,
    });
  };
  (Array.isArray(st.entries) ? st.entries : []).forEach(function (o) {
    if (!_l450IsObj(o)) return;
    var kind = _l450KindId(o.kind);
    if (!kind) return;
    if (o.targetId == null || String(o.targetId) === '') return;
    var snapNum = intOf(o.snapNum, 100000);
    var gap = intOf(o.gapBefore, 100000);
    var tight = intOf(o.tightBefore, 100000);
    var open = intOf(o.openBefore, 100000);
    if (!snapOk(snapNum, gap, tight, open)) return;
    var day = Math.round(_l450Num(o.day, 0, 100000, 0));
    if (!(day >= 1) || day > today) return;
    var cost = _l450Cost(kind, snapNum);
    if (Math.round(_l450Num(o.baseYuan, 0, 1e12, 0)) !== cost.baseYuan ||
        Math.round(_l450Num(o.subYuan, 0, 1e12, 0)) !== cost.subYuan ||
        Math.round(_l450Num(o.totalYuan, 0, 1e12, 0)) !== cost.totalYuan) return;
    var docNo = String(o.docNo || '');
    var m = new RegExp('^' + _l450DocPrefix[kind] + '-(\\d{8})-(\\d{3,9})$')
      .exec(docNo);
    if (!m || m[1] !== _l450Ymd(day) || !(+m[2] >= 1)) return;
    pushEntry({ kind: kind, docNo: docNo, day: day, seqNo: +m[2],
      targetId: o.targetId,
      targetName: String(o.targetName || '').trim().slice(0, 60) ||
        _l450StoreName(o.targetId),
      snapNum: snapNum, gap: gap, tight: tight, open: open,
      basis: o.basis });
  });
  /* entries 丢失但流水凭证还在时，照凭证重建记录，冷
   * 却与单号不因存档丢格失效重扣。 */
  hits.forEach(function (h) {
    if (entries.some(function (e) { return e.docNo === h.docNo; })) return;
    if (h.refunded) return;
    if (!snapOk(h.snapNum, h.gap, h.tight, h.open)) return;
    if (!(h.day >= 1) || h.day > today) return;
    var docM = new RegExp('^' + _l450DocPrefix[h.kind] +
      '-(\\d{8})-(\\d{3,9})$').exec(h.docNo);
    if (!docM || docM[1] !== _l450Ymd(h.day) || !(+docM[2] >= 1)) return;
    if (_l450Cost(h.kind, h.snapNum).totalYuan !== h.amountYuan) return;
    pushEntry({ kind: h.kind, docNo: h.docNo, day: h.day, seqNo: +docM[2],
      targetId: h.targetId, targetName: _l450StoreName(h.targetId),
      snapNum: h.snapNum, gap: h.gap, tight: h.tight, open: h.open,
      basis: '' });
  });
  var hitsByDoc = Object.create(null);
  hits.forEach(function (h) {
    if (!h.refunded) (hitsByDoc[h.docNo] || (hitsByDoc[h.docNo] = [])).push(h);
  });
  var claimOk = function (h, e) {
    return h.docNo === e.docNo && h.day === e.day &&
      h.amountYuan === e.totalYuan && h.kind === e.kind &&
      String(h.targetId) === String(e.targetId) &&
      h.snapNum === e.snapNum && h.gap === e.gapBefore &&
      h.tight === e.tightBefore && h.open === e.openBefore;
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
        var realName = _l450StoreName(e.targetId);
        if (realName !== '那家店') e.targetName = realName;
        break;
      }
    }
  });
  entries.forEach(function (e) { delete e._sortKey; delete e._full; });
  entries = entries.filter(function (e) {
    if (e.verified) return true;
    var st0 = _l450State();
    var mo = st0 && _l450IsObj(st0.money) ? st0.money : null;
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
  var seq = Math.round(_l450Num(st.seq, 0, 999999999, 0));
  hits.forEach(function (h) {
    var hs = +(String(h.docNo).match(/-(\d{3,9})$/) || [])[1];
    if (hs >= 1) seq = Math.max(seq, hs);
  });
  entries.forEach(function (e) { seq = Math.max(seq, e.seqNo); });
  return {
    v: 1, seq: seq,
    engagedDay: Math.min(today,
      Math.round(_l450Num(st.engagedDay, 0, 100000, 0))),
    entries: entries,
  };
}
function _l450Peek() {
  if (!_l450HasState()) return null;
  try { return _l450Clean(GAME.state.cross.labor450); }
  catch (e) { return null; }
}
function _l450Ensure() {
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return null;
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object' ||
      Array.isArray(GAME.state.cross)) {
    GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  if (!_l450HasState()) GAME.state.cross.labor450 = _l450Blank(_l450Day());
  var clean = _l450Peek();
  if (clean) GAME.state.cross.labor450 = clean;
  return clean;
}
function labor450Restore(saved) {
  if (arguments.length === 0) return _l450Peek();
  _l450Msg = ''; _l450Confirm = ''; _l450SelId = '';
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return null;
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object' ||
      Array.isArray(GAME.state.cross)) {
    GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  if (saved && typeof saved === 'object' && !Array.isArray(saved)) {
    GAME.state.cross.labor450 =
      _l450Clean(JSON.parse(JSON.stringify(saved)));
  } else {
    delete GAME.state.cross.labor450;
  }
  return _l450Peek();
}

/* ---------- 读现账（只读，不落键、不替别家的账落键） ---------- */
function _l450Emp3() {
  var st = _l450State();
  var e3 = st && _l450IsObj(st.sim2) ? st.sim2.emp3 : null;
  return _l450IsObj(e3) ? e3 : null;
}
/* 本月工资与堂食营收流水：工资认人工科目里写发薪/工
 * 资/薪酬/加班费的（本卡两件事的花费不算工资），营
 * 收认门店营收科目；退款冲减照净额。工资流水逐笔留
 * 最近几笔摆卡上。流水不在场返回 null。 */
function _l450JournalBook(today) {
  var st = _l450State();
  var journal = st && _l450IsObj(st.money) ? st.money.journal : null;
  if (!Array.isArray(journal)) return null;
  var ym = _l450Ym(today);
  var byStore = Object.create(null);
  var book = { wageYuan: 0, wageCount: 0, revYuan: 0, revCount: 0,
    byStore: byStore, flows: [], incomplete: false };
  var truncated = journal.length > 20000;
  journal.slice(0, 20000).forEach(function (e) {
    if (!_l450IsObj(e)) return;
    if (typeof e.day !== 'number' || !isFinite(e.day) || e.day < 1 ||
        e.day > today || _l450Ym(Math.floor(e.day)) !== ym) return;
    var amtC = _l450ReadNum(e.amountC, -20000000000, 20000000000);
    if (amtC == null || amtC === 0) return;
    var memo = String(e.memo || '');
    var refundWord = /(退款|退回|退货|赔付|退费|冲回|冲销|冲减|红冲)/
      .test(memo);
    var amt = Math.max(1, Math.round(Math.abs(amtC) / 100));
    var biz = _l450IsObj(e.bizRef) ? e.bizRef : null;
    var storeKey = biz && biz.type === 'store' && biz.id != null
      ? String(biz.id) : '';
    var rec = storeKey ? (byStore[storeKey] ||
      (byStore[storeKey] = { wageYuan: 0, wageCount: 0,
        revYuan: 0, revCount: 0 })) : null;
    var isWage = e.acct === 'labor' &&
      /(发薪|工资|薪酬|加班费)/.test(memo) &&
      memo.indexOf(_l450KindNames.subsidy) < 0 &&
      memo.indexOf(_l450KindNames.roster) < 0;
    if (isWage) {
      if (amtC < 0 && !refundWord) {
        book.wageYuan += amt; book.wageCount++;
        if (rec) { rec.wageYuan += amt; rec.wageCount++; }
        book.flows.push({ day: Math.floor(e.day),
          dateTxt: _l450Date(Math.floor(e.day)),
          memo: memo.slice(0, 80), amountYuan: amt,
          storeId: storeKey });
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
  book.flows.sort(function (a, b) { return b.day - a.day; });
  book.flows = book.flows.slice(0, 6);
  var droppedDay = st && _l450IsObj(st.money)
    ? +st.money.journalDroppedDay : NaN;
  var dt = _l450DateObj(today);
  var monthStartDay = Math.round(
    (new Date(dt.getFullYear(), dt.getMonth(), 1) -
     new Date(2026, 4, 4)) / 86400000) + 1;
  book.incomplete = truncated ||
    (isFinite(droppedDay) && droppedDay >= monthStartDay);
  return book;
}
function _l450Row(s, today, jb, e3, quitsByStore) {
  var open = !s.status || s.status === '营业中';
  var quotaRaw = _l450ReadNum(s.staff, 0, 100000);
  var quota = quotaRaw > 0 ? Math.round(quotaRaw) : null;
  var staffMap = e3 && _l450IsObj(e3.staff) ? e3.staff : null;
  var list = staffMap && Array.isArray(staffMap[String(s.id)])
    ? staffMap[String(s.id)] : null;
  var onDuty = list ? list.filter(function (x) {
    return _l450IsObj(x);
  }).length : null;
  var recruitStores = e3 && _l450IsObj(e3.recruit) &&
    _l450IsObj(e3.recruit.stores) ? e3.recruit.stores : null;
  var rs = recruitStores && _l450IsObj(recruitStores[String(s.id)])
    ? recruitStores[String(s.id)] : null;
  var vacancies = rs && Array.isArray(rs.vacancies)
    ? rs.vacancies.filter(function (v) { return _l450IsObj(v); })
      .slice(0, 200) : null;
  var gap = null, gapSrc = '';
  if (vacancies) { gap = vacancies.length; gapSrc = '招聘缺口记账'; }
  else if (quota != null && onDuty != null) {
    gap = Math.max(0, quota - onDuty); gapSrc = '编制减在岗现算';
  }
  var rec = jb ? jb.byStore[String(s.id)] || null : null;
  var wageYuan = rec && rec.wageCount > 0 && rec.wageYuan > 0
    ? rec.wageYuan : null;
  var revYuan = rec && rec.revCount > 0 && rec.revYuan > 0
    ? rec.revYuan : null;
  var name = String(s.name || '').trim().slice(0, 60) || '没名字的店';
  var missing = [];
  if (open && quota == null) {
    missing.push(name + '编制人数暂缺，先不编编制。');
  }
  if (open && onDuty == null) {
    missing.push(name + '在岗名单暂缺，在岗几个人先看不了，不编人数。');
  }
  if (open && gap == null) {
    missing.push(name + '缺口暂缺，缺几个人先算不了。');
  }
  if (open && wageYuan == null) {
    missing.push(name + '本月工资流水没单独记到这家店，暂缺。');
  }
  if (open && revYuan == null) {
    missing.push(name + '本月堂食营收流水暂缺。');
  }
  return {
    id: String(s.id), rawId: s.id, name: name,
    city: String(s.city || '').trim().slice(0, 20),
    mgr: String(s.mgr || '').trim().slice(0, 24),
    status: String(s.status || '营业中').slice(0, 20),
    open: open, quota: quota, onDuty: onDuty,
    gap: open ? gap : null, gapSrc: gapSrc,
    quits7: quitsByStore && quitsByStore[String(s.id)] != null
      ? quitsByStore[String(s.id)] : null,
    wageYuan: open ? wageYuan : null,
    revYuan: open ? revYuan : null,
    wageRatePct: wageYuan != null && revYuan > 0
      ? _l450Round1(wageYuan / revYuan * 100) : null,
    missing: missing,
  };
}
function _l450Book(today) {
  var st = _l450State();
  var list = st && _l450IsObj(st.stores) &&
    Array.isArray(st.stores.list) ? st.stores.list : null;
  var book = { known: !!list, rows: [], group: null, flows: [] };
  if (!list) return book;
  var jb = _l450JournalBook(today);
  var e3 = _l450Emp3();
  /* 近七天离职：各店离职记数有则摆，没有明说暂缺 */
  var dayStats = e3 && _l450IsObj(e3.dayStats) ? e3.dayStats : null;
  var quitsByStore = null, recentQuits = null;
  if (dayStats) {
    quitsByStore = Object.create(null);
    var quits = 0, quitsKnown = false;
    for (var d = today - 6; d <= today; d++) {
      var byDay = _l450IsObj(dayStats[String(d)]) ? dayStats[String(d)] : null;
      if (!byDay) continue;
      Object.keys(byDay).slice(0, 2000).forEach(function (sid) {
        var ds = byDay[sid];
        if (_l450IsObj(ds) && isFinite(+ds.quits) && +ds.quits >= 0) {
          var q = Math.round(+ds.quits);
          quits += q;
          quitsByStore[sid] = (quitsByStore[sid] || 0) + q;
          quitsKnown = true;
        }
      });
    }
    if (quitsKnown) recentQuits = quits;
    else quitsByStore = null;
  }
  var seen = Object.create(null);
  book.rows = list.slice(0, 2000).filter(function (s) {
    if (!_l450IsObj(s) || s.id == null || seen[String(s.id)]) return false;
    seen[String(s.id)] = true;
    return true;
  }).map(function (s) { return _l450Row(s, today, jb, e3, quitsByStore); });
  /* 最吃紧的排前面：工资占比高的在前，占比暂缺的看缺口 */
  book.rows.sort(function (a, b) {
    if (a.open !== b.open) return a.open ? -1 : 1;
    var ra = a.wageRatePct, rb = b.wageRatePct;
    if (ra != null && rb != null && ra !== rb) return rb - ra;
    if (ra != null && rb == null) return -1;
    if (ra == null && rb != null) return 1;
    return (b.gap || 0) - (a.gap || 0);
  });
  var openRows = book.rows.filter(function (r) { return r.open; });
  var wageYuan = jb && jb.wageCount > 0 && jb.wageYuan > 0
    ? jb.wageYuan : null;
  var revYuan = jb && jb.revCount > 0 && jb.revYuan > 0
    ? jb.revYuan : null;
  var topGap = null, topRate = null;
  openRows.forEach(function (r) {
    if (r.gap != null && r.gap > 0 &&
        (!topGap || r.gap > topGap.gap)) topGap = r;
    if (r.wageRatePct != null &&
        (!topRate || r.wageRatePct > topRate.wageRatePct)) topRate = r;
  });
  book.flows = jb ? jb.flows.map(function (f) {
    return { day: f.day, dateTxt: f.dateTxt, memo: f.memo,
      amountYuan: f.amountYuan,
      storeName: f.storeId ? _l450StoreName(f.storeId) : '' };
  }) : [];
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
      return r.gap != null && r.gap > 0;
    }).length,
    unknownGapCount: openRows.filter(function (r) {
      return r.gap == null;
    }).length,
    rateKnownCount: openRows.filter(function (r) {
      return r.wageRatePct != null;
    }).length,
    wageYuan: wageYuan, revYuan: revYuan,
    wageRatePct: wageYuan != null && revYuan > 0
      ? _l450Round1(wageYuan / revYuan * 100) : null,
    recentQuits: recentQuits,
    journalKnown: !!jb,
    journalIncomplete: !!(jb && jb.incomplete),
    topGapId: topGap ? topGap.id : '',
    topGapName: topGap ? topGap.name : '',
    topGapNum: topGap ? topGap.gap : null,
    topRateId: topRate ? topRate.id : '',
    topRateName: topRate ? topRate.name : '',
    topRatePct: topRate ? topRate.wageRatePct : null,
  };
  return book;
}
function _l450Chain(book) {
  var g = book.group;
  var steps = [];
  if (!g) return steps;
  steps.push({ key: 'rate', label: '一、工资占堂食营收几成',
    known: g.wageRatePct != null,
    value: g.wageRatePct != null ? '约占 ' + g.wageRatePct + '%' : '暂缺',
    text: (g.wageYuan != null && g.revYuan != null
      ? '本月工资流水 ' + _l450Money(g.wageYuan) +
        '（含总部与门店发薪、加班费），本月堂食营收流水 ' +
        _l450Money(g.revYuan) + '，工资约占堂食营收的 ' +
        g.wageRatePct + '%，照本月真记流水现算。'
      : '本月工资流水或堂食营收流水有一头暂缺，工资占营收几成先算不了，不编占比。') +
      (g.topRateName
        ? '各店里' + g.topRateName + '占比最高，约 ' + g.topRatePct +
          '%（' + g.rateKnownCount + ' 家店两头流水都记到了）。'
        : '各店工资占比暂缺，哪家最吃紧先看不了。') });
  steps.push({ key: 'gap', label: '二、编制、在岗与缺口',
    known: g.openCount > 0 && g.unknownGapCount < g.openCount,
    value: g.gapTotal > 0 ? '缺 ' + g.gapTotal + ' 人'
      : g.unknownGapCount ? '暂缺' : '人齐',
    text: '在营 ' + g.openCount + ' 家店，编制合计 ' + g.quotaTotal +
      ' 人（' + g.quotaKnownCount + ' 家读得到编制），在岗合计 ' +
      g.onDutyTotal + ' 人（' + g.onDutyKnownCount +
      ' 家读得到在岗名单），缺口一共 ' + g.gapTotal + ' 人、' +
      g.tightCount + ' 家店人手紧' +
      (g.unknownGapCount
        ? '，还有 ' + g.unknownGapCount + ' 家缺口暂缺先算不了' : '') +
      '。' + (g.topGapName
        ? '缺口最重的是' + g.topGapName + '，缺 ' + g.topGapNum + ' 人。'
        : '眼下没有记着缺口的店。') +
      (g.recentQuits != null
        ? '近七天各店离职记了 ' + g.recentQuits + ' 人。'
        : '近七天离职记数暂缺，先不编走了几个人。') });
  steps.push({ key: 'pass', label: '三、工资涨了，账往哪传',
    known: g.wageRatePct != null || g.topGapName !== '',
    value: '只摆对照',
    text: '工资多发一笔，现金先少一笔，占比就往上走；' +
      '营收那头涨不涨，有客流、价格、天气这些缘故。' +
      (g.topRateName && g.wageRatePct != null
        ? g.topRateName + '约 ' + g.topRatePct + '%，集团约 ' +
          g.wageRatePct + '%，两头摆在一起看差距。'
        : '占比那头暂缺，差距先摆不出来。') +
      (g.topGapName
        ? '缺口最重的' + g.topGapName + '缺 ' + g.topGapNum +
          ' 人，顶班加班费往往先记在这类店头上，账上记没记到要看流水。'
        : '') +
      '这里只摆现账对照，不编工资涨多少利润就少多少的因果数。' });
  steps.push({ key: 'flows', label: '四、本月工资流水',
    known: g.journalKnown && g.wageYuan != null,
    value: g.wageYuan != null ? _l450Money(g.wageYuan) : '暂缺',
    text: book.flows.length
      ? '最近几笔：' + book.flows.map(function (f) {
          return f.dateTxt + ' ' + f.memo + ' ' + _l450Money(f.amountYuan) +
            (f.storeName ? '（' + f.storeName + '）' : '');
        }).join('；') + '。'
      : '本月工资流水暂缺，一笔都没记到，先不编发了多少。' });
  return steps;
}
function _l450Step(kind, today, cash, book, st) {
  var g = book.group || { gapTotal: 0, tightCount: 0, openCount: 0,
    unknownGapCount: 0, topGapId: '', topRateId: '' };
  var targetId = kind === 'subsidy' ? g.topGapId : g.topRateId;
  var targetName = kind === 'subsidy' ? g.topGapName : g.topRateName;
  var snapNum = kind === 'subsidy'
    ? (g.topGapNum || 0)
    : (g.topRatePct != null ? Math.round(g.topRatePct * 10) : 0);
  var cost = _l450Cost(kind, snapNum);
  var last = st && st.entries.length ? st.entries[0] : null;
  var nextDay = last ? last.day + _l450Params.coolDays : 0;
  var why = '';
  if (!book.known || !g.openCount) why = '门店名单暂缺，先把各店账对上再办';
  else if (!targetId) {
    why = kind === 'subsidy'
      ? (g.unknownGapCount
        ? '各店缺口暂缺，缺几个人先算不了，不花这笔钱'
        : '各店人齐了，没有缺口，先不用办')
      : '各店工资占比暂缺，哪家最高先算不了，不花这笔钱';
  } else if (cash == null) why = '公司现金的账还没对上，够不够付先看不了';
  else if (cash < cost.totalYuan) {
    why = '公司现金眼下 ' + _l450Money(cash) + '，不够付这一回的 ' +
      _l450Money(cost.totalYuan);
  } else if (today < nextDay) {
    why = '上回' + _l450Date(last.day) + '刚办过' + last.kindName +
      '（单号 ' + last.docNo + '），' + _l450Date(nextDay) +
      '之后再办下一回';
  }
  return { kind: kind, kindName: _l450KindNames[kind],
    can: !why, why: why || (kind === 'subsidy'
      ? targetName + '缺 ' + g.topGapNum + ' 人，是各店里缺口最重的，照这个样子办'
      : targetName + '本月工资约占堂食营收的 ' + g.topRatePct +
        '%，是各店里最高的，照这个样子办'),
    targetId: targetId || '', targetName: targetName || '',
    snapNum: snapNum,
    baseYuan: cost.baseYuan, subYuan: cost.subYuan,
    totalYuan: cost.totalYuan, nextDay: nextDay || null,
    nextTxt: nextDay ? _l450Date(nextDay) : '' };
}
function _l450EntryView(e, book, today) {
  var g = book.group || { gapTotal: 0, tightCount: 0, openCount: 0,
    wageRatePct: null };
  var due = today >= e.day + _l450Params.coolDays;
  var thenTxt = e.kind === 'subsidy'
    ? '当时' + e.targetName + '缺 ' + e.snapNum + ' 人'
    : '当时' + e.targetName + '工资约占堂食营收的 ' +
      _l450Round1(e.snapNum / 10) + '%';
  var text = _l450Date(e.day) + '办了' + e.kindName + '（单号 ' +
    e.docNo + '），花了 ' + _l450Money(e.totalYuan) + '；' + thenTxt +
    '，各店缺口一共 ' + e.gapBefore + ' 人、' + e.tightBefore +
    ' 家店人手紧、在营 ' + e.openBefore + ' 家。眼下缺口 ' +
    g.gapTotal + ' 人、' + g.tightCount + ' 家店人手紧、在营 ' +
    g.openCount + ' 家' +
    (g.wageRatePct != null
      ? '，本月工资约占堂食营收的 ' + g.wageRatePct + '%' : '') +
    '。' + (due
      ? '两头只摆对照，账面变了有招人、离职、营收涨落这些缘故，不都算到这一笔头上。'
      : _l450Date(e.day + _l450Params.coolDays) + '回看当时与眼下对照。');
  return { docNo: e.docNo, kind: e.kind, kindName: e.kindName,
    targetId: e.targetId, targetName: e.targetName,
    day: e.day, dateTxt: _l450Date(e.day), totalYuan: e.totalYuan,
    snapNum: e.snapNum, gapBefore: e.gapBefore,
    tightBefore: e.tightBefore, openBefore: e.openBefore,
    due: due, text: text };
}
function _l450Review(st, book, today) {
  var history = st ? st.entries.map(function (e) {
    return _l450EntryView(e, book, today);
  }) : [];
  var bucket = function (fromDay, toDay) {
    var rows = history.filter(function (e) {
      return e.day > fromDay && e.day <= toDay;
    });
    return { count: rows.length,
      totalYuan: rows.reduce(function (n, e) { return n + e.totalYuan; }, 0) };
  };
  var recent = bucket(today - _l450Params.windowDays, today);
  var earlier = bucket(today - _l450Params.windowDays * 2,
    today - _l450Params.windowDays);
  var text = history.length
    ? '近一个月亲手办过 ' + recent.count + ' 回、花了 ' +
      _l450Money(recent.totalYuan) + '；再往前一个月办过 ' +
      earlier.count + ' 回、花了 ' + _l450Money(earlier.totalYuan) +
      '。回看只摆当时与眼下对照，不都算到哪一笔头上。'
    : '还没亲手办过加招工补贴或排班复核；哪家店最吃紧，就亲手办一回，一个月后回看。';
  return { history: history, recent: recent, earlier: earlier, text: text };
}
function labor450View(selId) {
  var P = _l450Params;
  var today = _l450Day();
  var cash = _l450Cash();
  var st = _l450Peek();
  var book = _l450Book(today);
  var want = selId != null && selId !== '' ? String(selId) : _l450SelId;
  var sel = null;
  book.rows.forEach(function (r) { if (!sel && r.id === want) sel = r; });
  if (!sel) sel = book.rows[0] || null;
  var g = book.group || { storeCount: 0, openCount: 0, quotaTotal: 0,
    quotaKnownCount: 0, onDutyTotal: 0, onDutyKnownCount: 0,
    gapTotal: 0, tightCount: 0, unknownGapCount: 0, rateKnownCount: 0,
    wageYuan: null, revYuan: null, wageRatePct: null,
    recentQuits: null, journalKnown: false, journalIncomplete: false,
    topGapId: '', topGapName: '', topGapNum: null,
    topRateId: '', topRateName: '', topRatePct: null };
  var missing = [];
  if (!book.known) {
    missing.push('门店名单暂缺，各店工资占比与缺口先看不了，不编人数。');
  }
  if (book.known && !g.openCount) {
    missing.push('眼下没有在营的店，工资这串先摆不出来。');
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
    missing.push('公司现金的账还没对上，办事要花多少、够不够付先看不了。');
  }
  var review = _l450Review(st, book, today);
  var text = !book.known
    ? '门店名单还没对上，各店工资占比、编制与缺口先看不了，不编人数。'
    : '在营 ' + g.openCount + ' 家店，编制合计 ' + g.quotaTotal +
      ' 人（' + g.quotaKnownCount + ' 家读得到编制）、在岗合计 ' +
      g.onDutyTotal + ' 人（' + g.onDutyKnownCount +
      ' 家读得到在岗名单），缺口一共 ' +
      g.gapTotal + ' 人（' + g.tightCount + ' 家店人手紧' +
      (g.unknownGapCount ? '、' + g.unknownGapCount + ' 家缺口暂缺' : '') +
      '）。' + (g.wageRatePct != null
        ? '本月工资流水 ' + _l450Money(g.wageYuan) +
          '，约占堂食营收的 ' + g.wageRatePct + '%。'
        : '本月工资占堂食营收几成暂缺。') +
      (g.recentQuits != null
        ? '近七天离职记了 ' + g.recentQuits + ' 人。' : '') +
      (cash == null ? '' : '公司现金眼下 ' + _l450Money(cash) + '。');
  return {
    known: book.known && g.openCount > 0,
    day: today, dateTxt: _l450Date(today), cashYuan: cash,
    group: g, rows: book.rows.slice(0, P.topRows),
    allRows: book.rows, selId: sel ? sel.id : '', sel: sel,
    chain: _l450Chain(book), flows: book.flows,
    steps: { subsidy: _l450Step('subsidy', today, cash, book, st),
      roster: _l450Step('roster', today, cash, book, st) },
    history: review.history, review: review,
    missing: missing, text: text,
  };
}
function _l450Gate(fee, opts, what) {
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
      _l450Money(fee) + '，没确认之前一分钱不动。',
  };
}
function _l450GateRollback(opts) {
  try {
    if (typeof governanceMajorGateRollback === 'function') {
      governanceMajorGateRollback(opts);
    }
  } catch (e) {}
}
function _l450GateCommit(opts) {
  try {
    if (typeof governanceMajorGateCommit === 'function') {
      governanceMajorGateCommit(opts);
    }
  } catch (e) {}
}
/* 公司现金一处出钱：加招工补贴与排班复核的办事费只
 * 从这里走，misc 科目、挂本卡编号。付不出去整笔不
 * 动。 */
function _l450PayCompany(total, why) {
  try {
    return !!(typeof GAME !== 'undefined' && GAME.mut && GAME.mut.money &&
      typeof GAME.mut.money.spend === 'function' &&
      GAME.mut.money.spend(total, why,
        { acct: 'misc', bizRef: { type: 'labor450', id: 'hq' },
          memo: why }));
  } catch (e) { return false; }
}
function _l450RefundCompany(total, docNo) {
  try {
    var why = '办事费退回（单号 ' + docNo + '）';
    return !!(typeof GAME !== 'undefined' && GAME.mut && GAME.mut.money &&
      typeof GAME.mut.money.earn === 'function' &&
      GAME.mut.money.earn(total, why,
        { acct: 'misc', bizRef: { type: 'labor450', id: 'hq' },
          memo: why }));
  } catch (e) { return false; }
}
function _l450RecordAlive(docNo) {
  var st = _l450Peek();
  return !!(st && Array.isArray(st.entries) &&
    st.entries.some(function (e) { return e.docNo === docNo; }));
}

/* ---------- 亲手办事：加招工补贴 / 排班复核（两步确认） ---------- */
function labor450Help(kindName, confirmed, opts) {
  opts = (opts && typeof opts === 'object' && !Array.isArray(opts)) ? opts : {};
  var kind = _l450KindId(kindName);
  if (!kind) {
    return _l450Reject('kind',
      '没认出办哪一件，先选给缺口最重的店加招工补贴还是给工资占比最高的店做排班复核再办，钱一分没动。');
  }
  var today = _l450Day();
  var view = labor450View();
  var step = view.steps[kind];
  if (!step.can) {
    return _l450Reject('help',
      '这一回先办不了：' + step.why + '，钱一分没动。',
      { kind: kind, totalYuan: step.totalYuan });
  }
  var g = view.group;
  var confirmKey = kind + ':' + step.totalYuan + ':' + today + ':' +
    step.targetId + ':' + step.snapNum + ':' + g.gapTotal + ':' +
    g.tightCount + ':' + g.openCount + ':' + g.wageYuan + ':' +
    g.revYuan + ':' + view.cashYuan;
  var askedKey = _l450Confirm;
  var yesKey = typeof confirmed === 'string' ? confirmed
    : confirmed === true ? askedKey : '';
  if (!yesKey || !askedKey) {
    _l450Confirm = confirmKey;
    return _l450Reject('confirm',
      '真要' + step.kindName + '吗？' + step.why + '。' +
      (kind === 'subsidy'
        ? '补贴先给到这家店，招人时多一分底气，办事底钱 '
        : '把这家店的排班逐班复核一遍，哪班人多哪班人少对清楚，办事底钱 ') +
      _l450Money(step.baseYuan) + '、跑动花费 ' +
      _l450Money(step.subYuan) + '，一共 ' +
      _l450Money(step.totalYuan) +
      '，钱从公司现金出。这一笔只记你亲手办过这件事和当时账面的样子，' +
      '不改在岗名单、不改工资流水，同一笔钱不算两遍。' +
      '一个月后回看当时与眼下对照。想好了再确认，什么都还没变。',
      { needConfirm: true, kind: kind,
        confirmed: confirmKey, confirmKey: confirmKey,
        targetId: step.targetId, targetName: step.targetName,
        totalYuan: step.totalYuan });
  }
  if (yesKey !== askedKey || yesKey !== confirmKey) {
    var askedYuan = +String(askedKey).split(':')[1];
    _l450Confirm = confirmKey;
    return _l450Reject('confirm',
      '这一回和刚才问你时对不上了：刚才一共 ' +
      _l450Money(isFinite(askedYuan) ? askedYuan : 0) + '，眼下一共 ' +
      _l450Money(step.totalYuan) +
      '，日子或账面的样子也可能变了，钱一分没动。照眼下再确认一遍，确认了才办。',
      { needConfirm: true, kind: kind,
        confirmed: confirmKey, confirmKey: confirmKey,
        askedYuan: isFinite(askedYuan) ? askedYuan : null,
        totalYuan: step.totalYuan });
  }
  var gateOpts = {
    confirm: true, founderConfirmed: opts.founderConfirmed === true,
  };
  var gate = _l450Gate(step.totalYuan, gateOpts, '这一回办事');
  if (gate) { _l450Msg = gate.msg; return gate; }
  var hadKey = _l450HasState();
  var st = _l450Ensure();
  var undoKey = function () {
    if (!hadKey) {
      try { delete GAME.state.cross.labor450; } catch (e) {}
    }
  };
  if (!st) {
    _l450GateRollback(gateOpts);
    return _l450Reject('state', '眼下记不下这一笔，过会儿再试，钱一分没动。');
  }
  var fresh = labor450View();
  var freshStep = fresh.steps[kind];
  if (!freshStep.can || freshStep.totalYuan !== step.totalYuan ||
      freshStep.targetId !== step.targetId ||
      freshStep.snapNum !== step.snapNum ||
      fresh.group.gapTotal !== g.gapTotal ||
      fresh.group.tightCount !== g.tightCount ||
      fresh.group.openCount !== g.openCount ||
      fresh.group.wageYuan !== g.wageYuan ||
      fresh.group.revYuan !== g.revYuan ||
      fresh.cashYuan !== view.cashYuan) {
    undoKey();
    _l450GateRollback(gateOpts);
    return _l450Reject('help',
      '眼下的账面和刚才对不上，先不办，钱一分没动。', { kind: kind });
  }
  st = _l450Ensure() || st;
  var seq = _l450NextSeq(st);
  var docNo = _l450DocPrefix[kind] + '-' + _l450Ymd(today) + '-' +
    String(seq).padStart(3, '0');
  var basis = step.why + '；各店缺口一共 ' + g.gapTotal + ' 人、' +
    g.tightCount + ' 家店人手紧、在营 ' + g.openCount + ' 家' +
    (g.wageRatePct != null
      ? '，本月工资约占堂食营收的 ' + g.wageRatePct + '%' : '') +
    '；亲手办' + step.kindName + '，底钱 ' +
    _l450Money(step.baseYuan) + '、跑动花费 ' +
    _l450Money(step.subYuan) + '，钱从公司现金出，不改在岗名单。';
  var why = step.kindName + ' 店' + encodeURIComponent(step.targetId) +
    ' 账面' + step.snapNum + ' 缺口' + g.gapTotal +
    '人 紧店' + g.tightCount + '家 在营' + g.openCount +
    '家（单号 ' + docNo + '）';
  if (!_l450PayCompany(step.totalYuan, why)) {
    undoKey();
    _l450GateRollback(gateOpts);
    return _l450Reject('settle',
      '这一回的钱没能付出去，事没办成，钱一分没动，稍后再试。',
      { kind: kind });
  }
  st.seq = Math.max(Math.min(st.seq || 0, 999999999), seq);
  st.entries.unshift({
    id: 'labor450-' + seq, docNo: docNo, kind: kind,
    kindName: step.kindName,
    targetId: step.targetId, targetName: step.targetName,
    snapNum: step.snapNum, gapBefore: g.gapTotal,
    tightBefore: g.tightCount, openBefore: g.openCount,
    baseYuan: step.baseYuan, subYuan: step.subYuan,
    totalYuan: step.totalYuan,
    day: today, basis: basis, seqNo: seq, verified: true,
  });
  var cleaned = _l450Peek();
  if (cleaned) GAME.state.cross.labor450 = cleaned;
  if (!_l450RecordAlive(docNo)) {
    var refunded = _l450RefundCompany(step.totalYuan, docNo);
    _l450GateRollback(gateOpts);
    undoKey();
    _l450Confirm = '';
    return _l450Reject('settle',
      refunded
        ? '这一回的账没能记稳，办事费已退回公司现金，先不办，稍后再试。'
        : '这一回的账没能记稳，办事费退回也失败了，先别重复办，核对公司现金流水（单号 ' + docNo + '）再说。',
      { kind: kind });
  }
  _l450GateCommit(gateOpts);
  _l450Confirm = '';
  _l450Msg = '✓ ' + _l450Date(today) + '，办了' + step.kindName +
    '（单号 ' + docNo + '），花了 ' + _l450Money(step.totalYuan) +
    '（底钱 ' + _l450Money(step.baseYuan) + '、跑动花费 ' +
    _l450Money(step.subYuan) + '）；' + step.why + '，' +
    _l450Date(today + _l450Params.coolDays) +
    '回看当时与眼下对照。两件事合算隔三十天再办下一件。';
  return {
    ok: true, docNo: docNo, kind: kind, kindName: step.kindName,
    targetId: step.targetId, targetName: step.targetName,
    snapNum: step.snapNum, gapBefore: g.gapTotal,
    tightBefore: g.tightCount, openBefore: g.openCount,
    baseYuan: step.baseYuan, subYuan: step.subYuan,
    totalYuan: step.totalYuan,
    dateTxt: _l450Date(today), basis: basis, msg: _l450Msg,
  };
}
function labor450Act(act, arg, confirmed) {
  var kind = _l450KindId(act);
  if (kind) {
    return labor450Help(kind,
      confirmed === true || typeof confirmed === 'string'
        ? confirmed : false,
      { founderConfirmed: !!(arg && typeof arg === 'object' &&
          arg.founderConfirmed === true) });
  }
  return { ok: false, reason: 'act', msg: '这件事先不做，各店工资慢慢看。' };
}

/* ---------- 卡片：工资涨了，账怎么传（只看不落键） ---------- */
function _l450BtnStyle(disabled, active) {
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
function _l450HeadStyle() {
  return 'margin-top:10px;font-weight:700;color:#E8C87E;overflow-wrap:anywhere';
}
function _l450SubStyle() {
  return 'opacity:.82;font-size:12px;color:#D8E2DC;overflow-wrap:anywhere';
}
function _l450RowHtml(label, amountTxt, note) {
  return '<div style="box-sizing:border-box;display:flex;flex-wrap:wrap;' +
    'justify-content:space-between;gap:4px 12px;min-width:0;' +
    'padding:4px 0;border-top:1px solid rgba(216,178,106,.28)">' +
    '<span style="flex:1 1 160px;min-width:0;overflow-wrap:anywhere">' +
    _l450Esc(label) +
    (note ? ' <span style="' + _l450SubStyle() + '">' +
      _l450Esc(note) + '</span>' : '') +
    '</span><span style="flex:0 1 auto;min-width:0;text-align:right;' +
    'font-weight:700;overflow-wrap:anywhere;color:#E8C87E">' +
    _l450Esc(amountTxt) + '</span></div>';
}
function labor450CardHTML() {
  var view = labor450View();
  var html = '<div class="labor450-card" style="' +
    'box-sizing:border-box;min-width:0;overflow-wrap:anywhere;' +
    'background:linear-gradient(165deg,rgba(20,36,44,.92),' +
    'rgba(24,42,50,.88) 58%,rgba(18,32,40,.92));' +
    'backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);' +
    'border:1px solid rgba(216,178,106,.45);' +
    'border-left:4px solid #C99A3C;border-radius:16px;' +
    'padding:12px;color:#F3EAD8">';
  html += '<div style="font-weight:700;font-size:15px">工资涨了，账怎么传</div>';
  html += '<div style="' + _l450SubStyle() + '">' +
    '工资占堂食营收几成、哪家店最吃紧，摆在一起看；账上没记的明说暂缺。' +
    '</div>';
  if (_l450Msg) {
    html += '<div role="status" style="margin:6px 0;overflow-wrap:anywhere">' +
      _l450Esc(_l450Msg) + '</div>';
  }
  html += '<div style="margin:6px 0;overflow-wrap:anywhere">' +
    _l450Esc(view.text) + '</div>';
  html += '<div style="' + _l450HeadStyle() + '">▲ 按店看工资与缺口，挑一家细看</div>';
  if (!view.rows.length) {
    html += '<div style="' + _l450SubStyle() + ';padding:2px 0">' +
      '门店名单暂缺，这里先空着，不编哪家店工资高。' + '</div>';
  }
  var rowsShown = (_l450ShowAll && view.allRows) ? view.allRows : view.rows;
  if (view.allRows && view.allRows.length > view.rows.length) {
    html += '<div style="' + _l450SubStyle() + ';padding:2px 0">' +
      (_l450ShowAll
        ? '一共 ' + view.allRows.length + ' 家店，全摆出来了。'
        : '先摆最吃紧的 ' + view.rows.length + ' 家，还有 ' +
          (view.allRows.length - view.rows.length) +
          ' 家没摆出来。') + '</div>';
    html += '<button type="button" data-l450-act="more" style="' +
      _l450BtnStyle(false, _l450ShowAll) + '">' +
      (_l450ShowAll ? '收起，只看最吃紧的 ' + view.rows.length + ' 家'
        : '展开全部 ' + view.allRows.length + ' 家，挨个都能选') +
      '</button>';
  }
  rowsShown.forEach(function (r) {
    var active = r.id === view.selId;
    var mark = r.wageRatePct != null && r.id === view.group.topRateId
      ? '▲ ' : r.gap != null && r.gap > 0 ? '◆ ' : '● ';
    html += '<div style="box-sizing:border-box;min-width:0;padding:5px 0;' +
      'border-top:1px solid rgba(216,178,106,.28)">';
    html += _l450RowHtml(
      mark + r.name,
      r.wageRatePct != null
        ? '工资约占 ' + r.wageRatePct + '%' : '占比暂缺',
      ['编制 ' + (r.quota == null ? '暂缺' : r.quota + ' 人'),
        '在岗 ' + (r.onDuty == null ? '暂缺' : r.onDuty + ' 人'),
        r.gap == null ? '缺口暂缺'
          : r.gap > 0 ? '缺 ' + r.gap + ' 人' : '人齐',
        r.quits7 == null ? '近七天离职暂缺'
          : '近七天离职 ' + r.quits7 + ' 人',
        '本月工资 ' + (r.wageYuan == null ? '暂缺' : _l450Money(r.wageYuan)),
        '堂食营收 ' + (r.revYuan == null ? '暂缺' : _l450Money(r.revYuan)),
      ].join('，'));
    html += '<button type="button" data-l450-act="sel|' +
      _l450Esc(encodeURIComponent(r.id)) +
      '" aria-pressed="' + (active ? 'true' : 'false') + '" style="' +
      _l450BtnStyle(false, active) + '">' +
      (active ? '● 正在看这一家' : '◆ 看这一家') + ' · ' +
      _l450Esc(r.name) + '</button>';
    html += '</div>';
  });
  if (view.sel) {
    var sel = view.sel;
    html += '<div style="' + _l450HeadStyle() + '">☰ ' +
      _l450Esc(sel.name) + '的工资账</div>';
    html += _l450RowHtml('本月工资与堂食营收',
      sel.wageRatePct != null
        ? '工资约占 ' + sel.wageRatePct + '%' : '占比暂缺',
      ['工资流水 ' + (sel.wageYuan == null ? '暂缺' : _l450Money(sel.wageYuan)),
        '堂食营收流水 ' + (sel.revYuan == null ? '暂缺' : _l450Money(sel.revYuan)),
      ].join('，'));
    html += _l450RowHtml('编制、在岗与缺口',
      sel.gap == null ? '缺口暂缺'
        : sel.gap > 0 ? '缺 ' + sel.gap + ' 人' : '人齐',
      ['编制 ' + (sel.quota == null ? '暂缺' : sel.quota + ' 人'),
        '在岗 ' + (sel.onDuty == null ? '暂缺' : sel.onDuty + ' 人'),
        sel.gapSrc ? '缺口照' + sel.gapSrc : '',
        sel.quits7 == null ? '近七天离职暂缺'
          : '近七天离职 ' + sel.quits7 + ' 人',
        sel.mgr ? '店长' + sel.mgr : ''].filter(Boolean).join('，'));
    sel.missing.forEach(function (m) {
      html += '<div style="' + _l450SubStyle() + ';padding:2px 0">' +
        _l450Esc(m) + '</div>';
    });
  }
  html += '<div style="' + _l450HeadStyle() + '">☰ 账怎么传，只摆对照</div>';
  view.chain.forEach(function (s) {
    html += _l450RowHtml(s.label, s.value, '');
    html += '<div style="' + _l450SubStyle() + ';padding:2px 0">' +
      _l450Esc(s.text) + '</div>';
  });
  view.missing.forEach(function (m) {
    html += '<div style="' + _l450SubStyle() + ';padding:2px 0">' +
      _l450Esc(m) + '</div>';
  });
  html += '<div style="' + _l450HeadStyle() + '">¥ 亲手办一件事</div>';
  html += '<div style="margin:4px 0;overflow-wrap:anywhere">' +
    '钱从公司现金出；这一笔只记办的事、去的店与当时账面的样子，不改在岗名单，一个月后回看对照。' +
    '</div>';
  _l450Kinds.forEach(function (kind) {
    var step = view.steps[kind];
    var confirming = _l450Confirm.indexOf(kind + ':') === 0;
    html += '<div style="display:flex;flex-wrap:wrap;min-width:0">';
    if (confirming) {
      html += '<span style="flex:1 1 220px;min-width:0;margin:4px 0;' +
        'overflow-wrap:anywhere">真要' + _l450Esc(step.kindName) +
        '吗？一共 ' + _l450Money(step.totalYuan) +
        '，钱从公司现金出。</span>';
      html += '<button type="button" data-l450-act="yes|' + kind +
        '" style="' + _l450BtnStyle(false, true) + '">¥ 就这样办</button>';
      html += '<button type="button" data-l450-act="no" style="' +
        _l450BtnStyle(false, false) + '">✦ 再想想</button>';
    } else {
      html += '<button type="button" data-l450-act="ask|' + kind + '"' +
        (step.can ? '' : ' disabled') + ' style="' +
        _l450BtnStyle(!step.can, false) + '">¥ ' +
        _l450Esc(step.kindName) + ' · ' +
        _l450Money(step.totalYuan) + '</button>';
    }
    html += '</div>';
    html += '<div style="' + _l450SubStyle() + ';padding:2px 0">' +
      _l450Esc(step.kindName) + '，底钱 ' + _l450Money(step.baseYuan) +
      '、跑动花费 ' + _l450Money(step.subYuan) + '；' +
      _l450Esc(step.why) + '。</div>';
  });
  html += '<div style="' + _l450HeadStyle() + '">☰ 一个月回看</div>';
  html += '<div style="margin:4px 0;overflow-wrap:anywhere">' +
    _l450Esc(view.review.text) + '</div>';
  if (view.history.length > 6) {
    html += '<div style="' + _l450SubStyle() + ';padding:2px 0">' +
      '一共办过 ' + view.history.length + ' 回，先摆最近 6 回，还有 ' +
      (view.history.length - 6) + ' 回更早的没摆出来。</div>';
  }
  view.history.slice(0, 6).forEach(function (e) {
    html += '<div style="' + _l450SubStyle() + ';padding:2px 0">' +
      _l450Esc(e.text) + '</div>';
  });
  html += '</div>';
  return html;
}
function labor450Bind(root, rerender) {
  if (!root || !root.querySelectorAll) return;
  var done = function (m) {
    _l450Msg = m || '';
    if (typeof rerender === 'function') rerender();
    else if (root) { root.innerHTML = labor450CardHTML(); labor450Bind(root); }
  };
  root.querySelectorAll('[data-l450-act]').forEach(function (b) {
    if (b._l450Bound) return; /* 同一按钮绑两次会点一次办两遍 */
    b._l450Bound = true;
    b.addEventListener('click', function () {
      var act = String(b.getAttribute('data-l450-act') || '');
      var parts = act.split('|');
      var r = null;
      var decode = function (v) {
        try { return decodeURIComponent(v || ''); } catch (e) { return v || ''; }
      };
      if (act === 'more') {
        _l450ShowAll = !_l450ShowAll;
        done('');
        return;
      } else if (parts[0] === 'sel') {
        _l450SelId = decode(parts[1]);
        _l450Confirm = '';
        done('');
        return;
      } else if (parts[0] === 'ask') {
        r = labor450Help(parts[1]);
        if (!r || !r.needConfirm) _l450Confirm = '';
      } else if (parts[0] === 'yes') {
        r = labor450Help(parts[1], _l450Confirm,
          { founderConfirmed: true });
        if (!r || !r.needConfirm) _l450Confirm = '';
      } else if (act === 'no') {
        _l450Confirm = '';
        done('先不办，钱还留在公司现金里，各店工资账照原样记着。');
        return;
      }
      done(r && r.msg);
    });
  });
}
function labor450Mount(el, rerender) {
  if (!el || typeof document === 'undefined' || !document.createElement) return false;
  var card = document.createElement('div');
  card.className = 'miniCard glass';
  card.style.marginBottom = '12px';
  card.innerHTML = '<h4>工资涨了，账怎么传</h4><div id="labor450CardBox"></div>';
  el.appendChild(card);
  var box = card.querySelector ? card.querySelector('#labor450CardBox') : null;
  if (!box) return false;
  var draw = function () {
    box.innerHTML = labor450CardHTML();
    labor450Bind(box, typeof rerender === 'function' ? rerender : draw);
  };
  draw();
  return true;
}
/* ================= 工资涨了，账怎么传结束 v4.50 ================= */
