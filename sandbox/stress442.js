/* ================= 长跑对账（sandbox/stress442.js）v4.42 =================
 * 阶段六全系统集成与压力测试第一步（照 design-history/
 * CORE-SIMULATION-ARCHITECTURE.md 阶段六与 ACCEPTANCE-
 * STANDARDS.md 功能/数据因果验收）：店开得久了，账也
 * 记长了。总部卡上把六处挨个对一遍——现金与流水净额
 * 对不对得上、门店数与名单、员工名册、食材见底、存
 * 档读回来对不对、走到今天多少天多少笔流水；对得上
 * 的放心，对不上的摆出来差多少，暂缺的逐项明说不编
 * 数。老板亲手选一件办，钱真从公司现金出、留单号凭
 * 证；一个月后回看当时与眼下对照。开局零变化：只看
 * 不落键、不改既有数值口径。
 *   ① 只读现账，暂缺明说：现金对账认期初现金、已滚
 *      动淘汰流水的累计净额与在册流水净额三头相加，
 *      和账上现金比，差多少摆多少（逐分对，差额照元
 *      摆）；期初或流水读不到就明说暂缺，不拿估的数
 *      凑。门店认全国总数与有档案名单（名单比总数还
 *      多、同一家店记了两遍都摆对不上），名册认在职
 *      与离职人数、门店名单记的编制合计，食材认集团
 *      仓可供天数快见底的样数（现有量记成负数的摆对
 *      不上）。存档这头把日子、现金、门店名单、名册
 *      人数、库存样数、流水条数与净额抄一份再读回
 *      来逐样比对，不动真档，读回来对不上的摆出来。
 *      长跑这头摆走到今天多少天、在册流水多少笔、早
 *      先的流水淘汰到哪一天。只看不落键，不替总账和
 *      门店账落键。
 *   ② 老板选一件办二选一：请财务把这段长账对一遍，
 *      或请人把存档读回来核一遍。先问一句确认了才真
 *      办，钱只从公司现金一处出（misc 科目、挂本卡编
 *      号）留单号，只记办了什么与当时对账的样子，不
 *      改门店经营账，同一笔钱不算两遍。可办只认真实
 *      账：对长账要现金与流水这头读得到，核存档要存
 *      档这头读得到，账暂缺就不花这笔钱。单号前缀
 *      ZD/CD（2026-12-19 grep 核过 sandbox 内无占用；
 *      ST 虽空着不用，SU/DZ 已有主）。
 *   ③ 两件合算隔三十天再办下一回；账暂缺、现金不够
 *      整笔不动明说为什么；大额另过既有重大事项核
 *      对，没确认一分不动。两步确认记金额、日子与当
 *      时对账的样子，变价、隔日或样子变了拒绝重确认
 *      不扣款；重复点击被冷却挡下，不双扣。一个月回
 *      看只读现账对照，只看变化不归因。
 * 状态挂 GAME.state.cross.stress442（格式仍为 1），懒
 * 建只看不落键，旧档照常打开。读档清洗白名单验真：
 * 记录须与公司流水凭证对得上才留（流水已滚动淘汰的
 * 除外），假记录抢不走凭证；entries 丢失但凭证还在
 * 时照凭证重建，冷却与单号不失效重扣；已退回的不复
 * 活。
 * 文案只写游戏世界里的事，日期年月日，按钮不小于
 * 44px。
 * 集成（集成组）：
 *   - 拼版位置：排在 v4.41 主功能之后（无硬依赖，守
 *      卫 typeof）；加块同步改前一区块 end，并同步
 *      twin 仓库 sandbox/ 镜像再拼版；
 *   - 总部 hq.js 加 stress442Box 容器调
 *      stress442Mount(容器)，卡上按钮由本文件自己绑
 *      定处理；
 *   - save.js 登记豁免一行（豁免表加 stress442: 1）与
 *      恢复一行（stress442Restore(_saveClone(
 *      g.cross.stress442))，旧档传 undefined 清残留）；
 *   - 旧 chain 文件排除表回补新词「请财务把这段长账
 *      对一遍|请人把存档读回来核一遍」，本卡流水不进
 *      旧链花费重复算（防双计词表）。
 * 函数名查重：stress442 / _s442 前缀在 sandbox 内无重
 * 名（2026-12-19 grep 核过）。 */
var _s442Params = {
  coolDays: 30,           /* 两件合算隔这么久再办下一回 */
  windowDays: 30,         /* 回看对照：近一个月对再往前一个月 */
  entryCap: 60,           /* 记录留最近这么多笔 */
  /* 跑动花费照有档案的门店数算：对长账每家三十元、
   * 核存档每家二十元，都有封顶。 */
  ledger: { baseYuan: 1200, perYuan: 30, capYuan: 3600 },
  archive: { baseYuan: 900, perYuan: 20, capYuan: 2800 },
};
var _s442Kinds = ['ledger', 'archive'];
var _s442KindNames = { ledger: '请财务把这段长账对一遍',
  archive: '请人把存档读回来核一遍' };
var _s442DocPrefix = { ledger: 'ZD', archive: 'CD' };
var _s442Msg = '';
var _s442Confirm = '';   /* 先问一句时记下办哪件、金额、日子与当时样子，只记在眼前 */

/* ---------- 小工具 ---------- */
function _s442Esc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
  });
}
function _s442Num(v, lo, hi, dft) {
  var n = +v;
  if (!isFinite(n)) return dft;
  return Math.max(lo, Math.min(hi, n));
}
function _s442Day() {
  try {
    var d = +GAME.state.time.day;
    if (isFinite(d) && d >= 1 && d <= 100000) return Math.floor(d);
  } catch (e) {}
  try { return (typeof gDay !== 'undefined' && isFinite(+gDay)) ? Math.floor(+gDay) : 214; }
  catch (e) { return 214; }
}
/* 日历锚点：第 1 天 = 2026年5月4日（store.js 唯一来源） */
function _s442DateObj(day) {
  var dt = new Date(2026, 4, 4 + (Math.floor(day) - 1));
  try { if (typeof gameDate === 'function') dt = gameDate(day); } catch (e) {}
  return dt;
}
function _s442Date(day) {
  try { if (typeof fmtDate === 'function') return fmtDate(day); } catch (e) {}
  var dt = _s442DateObj(day);
  return dt.getFullYear() + '年' + (dt.getMonth() + 1) + '月' + dt.getDate() + '日';
}
function _s442Ymd(day) {
  var dt = _s442DateObj(day);
  return dt.getFullYear() + String(dt.getMonth() + 1).padStart(2, '0') +
    String(dt.getDate()).padStart(2, '0');
}
function _s442Money(yuan) {
  var n = Math.round(+yuan || 0);
  return (n < 0 ? '-¥' : '¥') + Math.abs(n).toLocaleString('zh-CN');
}
/* 照分摆钱：整元不带角分，有角分摆到分；差额 alwaysCents
 * 时角分照摆（差四角就是 ¥0.40，不圆成 ¥0 或 ¥1）。 */
function _s442MoneyC(cents, alwaysCents) {
  var c = Math.round(+cents || 0);
  var a = Math.abs(c);
  var yuan = Math.floor(a / 100), fen = a % 100;
  var txt = (c < 0 ? '-¥' : '¥') + yuan.toLocaleString('zh-CN');
  if (fen || alwaysCents) {
    txt += '.' + String(fen).padStart(2, '0');
  }
  return txt;
}
function _s442State() {
  try {
    return (typeof GAME !== 'undefined' && GAME && GAME.state &&
      typeof GAME.state === 'object') ? GAME.state : null;
  } catch (e) { return null; }
}
function _s442IsObj(v) { return !!v && typeof v === 'object' && !Array.isArray(v); }
function _s442ReadNum(v, lo, hi) {
  if (typeof v !== 'number' || !isFinite(v)) return null;
  if (v < lo || v > hi) return null;
  return v;
}
function _s442Cash() {
  var st = _s442State();
  var c = st && st.money ? st.money.cash : null;
  return (typeof c === 'number' && isFinite(c)) ? c : null;
}
function _s442Reject(reason, msg, extra) {
  var r = { ok: false, reason: reason, msg: msg };
  if (extra) Object.keys(extra).forEach(function (k) { r[k] = extra[k]; });
  _s442Msg = msg;
  return r;
}
function _s442KindId(v) {
  if (_s442Kinds.indexOf(v) >= 0) return v;
  var hit = null;
  _s442Kinds.forEach(function (k) {
    if (_s442KindNames[k] === v) hit = k;
  });
  return hit;
}
/* 办事花费：照有档案的门店数算跑动花费，封顶；清洗
 * 时照同一规矩重算对平。 */
function _s442Cost(kind, stores) {
  var kp = _s442Params[kind];
  var sub = kp.perYuan * Math.min(200, Math.max(0, Math.round(+stores || 0)));
  var total = Math.min(kp.capYuan, kp.baseYuan + sub);
  return { baseYuan: kp.baseYuan, subYuan: total - kp.baseYuan,
    totalYuan: total };
}
function _s442HasState() {
  try {
    return !!(typeof GAME !== 'undefined' && GAME.state && GAME.state.cross &&
      GAME.state.cross.stress442 &&
      typeof GAME.state.cross.stress442 === 'object' &&
      !Array.isArray(GAME.state.cross.stress442));
  } catch (e) { return false; }
}
function _s442Blank(today) {
  return { v: 1, seq: 0, engagedDay: today, entries: [] };
}
function _s442NextSeq(st0) {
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
/* 公司流水里对得上凭证的记录：单号、日子、金额都对得
 * 上，摘要是办那一处写下的那句，还认得出当时几家门
 * 店、流水几笔、六处对上几处对不上几处暂缺几处、现
 * 金多少；清洗留记录时这类先留。已退回的同单号抵
 * 消，不复活。 */
function _s442JournalVerified() {
  var hits = [];
  var st = _s442State();
  var journal = st && st.money ? st.money.journal : null;
  if (!Array.isArray(journal)) return hits;
  journal.forEach(function (e) {
    if (!_s442IsObj(e)) return;
    var memo = String(e.memo || '');
    var kind = memo.indexOf('请财务把这段长账对一遍 ') === 0 ? 'ledger'
      : memo.indexOf('请人把存档读回来核一遍 ') === 0 ? 'archive' : '';
    if (!kind) return;
    var m = /(?:ZD|CD)-(\d{8})-(\d{3,9})(?!\d)/.exec(memo);
    if (!m) return;
    var hM = new RegExp('^' + _s442KindNames[kind] +
      ' 门店(\\d+)家 流水(\\d+|暂缺)笔 对上(\\d+)处 ' +
      '对不上(\\d+)处 暂缺(\\d+)处 现金(-?\\d+|暂缺)' +
      '（单号 ' + m[0] + '）$').exec(memo);
    if (!hM) return;
    var biz = _s442IsObj(e.bizRef) ? e.bizRef : null;
    if (!biz || biz.type !== 'stress442' || String(biz.id) !== 'hq') return;
    hits.push({
      docNo: m[0], kind: kind,
      day: Math.floor(_s442Num(e.day, 0, 100000, 0)),
      amountYuan: Math.round(-_s442Num(e.amountC, -10000000000000, 0, 0) / 100),
      stores: +hM[1],
      journalCount: hM[2] === '暂缺' ? null : +hM[2],
      okCount: +hM[3], badCount: +hM[4], missingCount: +hM[5],
      cashYuan: hM[6] === '暂缺' ? null : +hM[6],
    });
  });
  journal.forEach(function (e) {
    if (!_s442IsObj(e)) return;
    var rm = /^办事费退回（单号 ([A-Z]{2}-\d{8}-\d{3,9})）$/
      .exec(String(e.memo || ''));
    if (!rm) return;
    var biz = _s442IsObj(e.bizRef) ? e.bizRef : null;
    if (!biz || biz.type !== 'stress442' || String(biz.id) !== 'hq') return;
    var amt = _s442Num(e.amountC, 0, 10000000000000, 0);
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
/* 坏档清洗：只认白名单格子。记录须办的哪件对、花费照
 * 当时门店数重算对平、单号样子对且单号里的日子与记
 * 录日子对得上、日子不在往后、六处对上对不上暂缺三
 * 数加起来正好六。合格记录先全筛出来再排新旧截断，
 * 垃圾挤不掉真记录；重复单号优先留流水对得上的那
 * 笔。挨得比三十天还近的后到记录不留；单独塞的假日
 * 子不算数。只清洗已有状态，不给旧档添格。 */
function _s442Clean(st) {
  if (!st || typeof st !== 'object' || Array.isArray(st)) return null;
  var today = _s442Day();
  var P = _s442Params;
  var hits = _s442JournalVerified();
  var entries = [];
  var intOf = function (v, lo, hi) {
    var n = _s442ReadNum(v, lo, hi);
    return n == null ? null : Math.round(n);
  };
  /* 当时暂缺的流水笔数/现金照实记暂缺（null），不写 0
   * 冒充真记；清洗允许 null，有数时照范围验。 */
  var snapOk = function (o) {
    return o.stores != null && o.stores >= 1 &&
      (o.journalCount == null ||
        (o.journalCount >= 0 && o.journalCount <= 100000000)) &&
      o.okCount != null && o.badCount != null && o.missingCount != null &&
      o.okCount >= 0 && o.badCount >= 0 && o.missingCount >= 0 &&
      o.okCount + o.badCount + o.missingCount === 6 &&
      (o.cashYuan == null ||
        (o.cashYuan >= -100000000000 && o.cashYuan <= 100000000000));
  };
  var pushEntry = function (o) {
    var cost = _s442Cost(o.kind, o.stores);
    entries.push({
      id: 'stress442-' + o.seqNo, docNo: o.docNo, kind: o.kind,
      kindName: _s442KindNames[o.kind],
      storesBefore: o.stores,
      journalBefore: o.journalCount,
      okBefore: o.okCount, badBefore: o.badCount,
      missingBefore: o.missingCount,
      cashBefore: o.cashYuan,
      baseYuan: cost.baseYuan, subYuan: cost.subYuan,
      totalYuan: cost.totalYuan,
      day: o.day, basis: String(o.basis || '').slice(0, 240),
      seqNo: o.seqNo, verified: false,
    });
  };
  (Array.isArray(st.entries) ? st.entries : []).forEach(function (o) {
    if (!_s442IsObj(o)) return;
    var kind = _s442KindId(o.kind);
    if (!kind) return;
    var snap = {
      stores: intOf(o.storesBefore, 0, 100000),
      journalCount: intOf(o.journalBefore, 0, 100000000),
      okCount: intOf(o.okBefore, 0, 6),
      badCount: intOf(o.badBefore, 0, 6),
      missingCount: intOf(o.missingBefore, 0, 6),
      cashYuan: intOf(o.cashBefore, -100000000000, 100000000000),
    };
    if (!snapOk(snap)) return;
    var day = Math.round(_s442Num(o.day, 0, 100000, 0));
    if (!(day >= 1) || day > today) return;
    var cost = _s442Cost(kind, snap.stores);
    if (Math.round(_s442Num(o.baseYuan, 0, 1e12, 0)) !== cost.baseYuan ||
        Math.round(_s442Num(o.subYuan, 0, 1e12, 0)) !== cost.subYuan ||
        Math.round(_s442Num(o.totalYuan, 0, 1e12, 0)) !== cost.totalYuan) return;
    var docNo = String(o.docNo || '');
    var m = new RegExp('^' + _s442DocPrefix[kind] + '-(\\d{8})-(\\d{3,9})$')
      .exec(docNo);
    if (!m || m[1] !== _s442Ymd(day) || !(+m[2] >= 1)) return;
    snap.kind = kind; snap.docNo = docNo; snap.day = day;
    snap.seqNo = +m[2]; snap.basis = o.basis;
    pushEntry(snap);
  });
  /* entries 丢失但流水凭证还在时，照凭证重建记录，冷
   * 却与单号不因存档丢格失效重扣。 */
  hits.forEach(function (h) {
    if (entries.some(function (e) { return e.docNo === h.docNo; })) return;
    if (h.refunded) return;
    if (!snapOk(h)) return;
    if (!(h.day >= 1) || h.day > today) return;
    var docM = new RegExp('^' + _s442DocPrefix[h.kind] +
      '-(\\d{8})-(\\d{3,9})$').exec(h.docNo);
    if (!docM || docM[1] !== _s442Ymd(h.day) || !(+docM[2] >= 1)) return;
    if (_s442Cost(h.kind, h.stores).totalYuan !== h.amountYuan) return;
    pushEntry({ kind: h.kind, docNo: h.docNo, day: h.day, seqNo: +docM[2],
      stores: h.stores, journalCount: h.journalCount,
      okCount: h.okCount, badCount: h.badCount,
      missingCount: h.missingCount, cashYuan: h.cashYuan, basis: '' });
  });
  var hitsByDoc = Object.create(null);
  hits.forEach(function (h) {
    if (!h.refunded) (hitsByDoc[h.docNo] || (hitsByDoc[h.docNo] = [])).push(h);
  });
  var claimOk = function (h, e) {
    return h.docNo === e.docNo && h.day === e.day &&
      h.amountYuan === e.totalYuan && h.kind === e.kind &&
      h.stores === e.storesBefore &&
      h.journalCount === e.journalBefore &&
      h.okCount === e.okBefore && h.badCount === e.badBefore &&
      h.missingCount === e.missingBefore &&
      h.cashYuan === e.cashBefore;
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
    var st0 = _s442State();
    var mo = st0 && _s442IsObj(st0.money) ? st0.money : null;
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
  var seq = Math.round(_s442Num(st.seq, 0, 999999999, 0));
  hits.forEach(function (h) {
    var hs = +(String(h.docNo).match(/-(\d{3,9})$/) || [])[1];
    if (hs >= 1) seq = Math.max(seq, hs);
  });
  entries.forEach(function (e) { seq = Math.max(seq, e.seqNo); });
  return {
    v: 1, seq: seq,
    engagedDay: Math.min(today,
      Math.round(_s442Num(st.engagedDay, 0, 100000, 0))),
    entries: entries,
  };
}
function _s442Peek() {
  if (!_s442HasState()) return null;
  try { return _s442Clean(GAME.state.cross.stress442); }
  catch (e) { return null; }
}
function _s442Ensure() {
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return null;
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object' ||
      Array.isArray(GAME.state.cross)) {
    GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  if (!_s442HasState()) GAME.state.cross.stress442 = _s442Blank(_s442Day());
  var clean = _s442Peek();
  if (clean) GAME.state.cross.stress442 = clean;
  return clean;
}
function stress442Restore(saved) {
  if (arguments.length === 0) return _s442Peek();
  _s442Msg = ''; _s442Confirm = '';
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return null;
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object' ||
      Array.isArray(GAME.state.cross)) {
    GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  if (saved && typeof saved === 'object' && !Array.isArray(saved)) {
    GAME.state.cross.stress442 =
      _s442Clean(JSON.parse(JSON.stringify(saved)));
  } else {
    delete GAME.state.cross.stress442;
  }
  return _s442Peek();
}

/* ---------- 读现账对六处（只读，不落键、不替别家的账落键） ---------- */
function _s442Facts() {
  var st = _s442State();
  var today = _s442Day();
  var f = { today: today, cashYuan: null, openingYuan: null,
    journalNetYuan: null, journalCount: null, expectedYuan: null,
    cashDiffYuan: null, cashMissingWhy: '',
    storesTotal: null, storesListed: null, storesOpen: null,
    storeDup: 0, staffRoster: null, staffLeft: null,
    storeStaff: null, storeStaffStores: 0,
    stockKinds: null, lowStock: null, stockNegative: 0,
    archiveOk: null, archiveBad: [], archiveMissing: [],
    journalDroppedYuan: null, journalDroppedC: null,
    openingC: null, journalNetC: null, expectedC: null,
    runtimeDays: today,
    journalEarliestDay: null, journalLatestDay: null,
    journalDroppedDay: null };
  var mo = st && _s442IsObj(st.money) ? st.money : null;
  var cash = mo ? _s442ReadNum(mo.cash, -1000000000000, 1000000000000) : null;
  if (cash != null) f.cashYuan = Math.round(cash);
  var journal = mo && Array.isArray(mo.journal) ? mo.journal : null;
  var netC = null, badAmt = 0;
  if (journal) {
    f.journalCount = journal.length;
    if (journal.length <= 20000) {
      netC = 0;
      journal.forEach(function (e) {
        if (!_s442IsObj(e)) { badAmt++; return; }
        var amtC = _s442ReadNum(e.amountC, -10000000000000, 10000000000000);
        if (amtC == null) { badAmt++; return; }
        netC += Math.round(amtC);
        var d = _s442ReadNum(e.day, 1, 100000);
        if (d != null) {
          d = Math.floor(d);
          if (f.journalEarliestDay == null || d < f.journalEarliestDay) {
            f.journalEarliestDay = d;
          }
          if (f.journalLatestDay == null || d > f.journalLatestDay) {
            f.journalLatestDay = d;
          }
        }
      });
      if (badAmt) netC = null;
    }
    var droppedDay = _s442ReadNum(mo.journalDroppedDay, 1, 100000);
    if (droppedDay != null) f.journalDroppedDay = Math.floor(droppedDay);
  }
  if (netC != null) f.journalNetYuan = Math.round(netC / 100);
  /* 现金对账三头：期初 + 已淘汰流水累计净额 + 在册流水
   * 净额，逐分和账上现金比。期初读不到明说暂缺，不反
   * 推凑数；淘汰累计没记过照没淘汰过算（总账接管时也
   * 是这么补的），记坏了明说暂缺。 */
  var openingC = mo ? _s442ReadNum(mo.openingC, -100000000000000, 100000000000000) : null;
  var droppedC = mo && mo.journalDroppedC === undefined ? 0
    : mo ? _s442ReadNum(mo.journalDroppedC, -100000000000000, 100000000000000) : null;
  if (openingC != null) {
    f.openingYuan = Math.round(openingC / 100);
    f.openingC = Math.round(openingC);
  }
  if (droppedC != null) {
    f.journalDroppedC = Math.round(droppedC);
    f.journalDroppedYuan = Math.round(droppedC / 100);
  }
  if (netC != null) f.journalNetC = netC;
  if (cash == null) {
    f.cashMissingWhy = '账上现金';
  } else if (!journal) {
    f.cashMissingWhy = '总账流水';
  } else if (journal.length > 20000) {
    f.cashMissingWhy = '在册流水完整净额（流水太多没读完，只读了前两万笔不算数）';
  } else if (badAmt) {
    f.cashMissingWhy = '在册流水完整净额（有 ' + badAmt + ' 笔金额读不了）';
  } else if (openingC == null) {
    f.cashMissingWhy = '期初现金';
  } else if (droppedC == null) {
    f.cashMissingWhy = '已淘汰流水的累计净额';
  } else {
    var expectedC = Math.round(openingC) + Math.round(droppedC) + netC;
    f.expectedC = expectedC;
    f.expectedYuan = Math.round(expectedC / 100);
    f.cashDiffYuan = Math.round((Math.round(cash * 100) - expectedC) / 100);
    f.cashDiffC = Math.round(cash * 100) - expectedC;
  }
  var list = st && _s442IsObj(st.stores) && Array.isArray(st.stores.list)
    ? st.stores.list : null;
  var storeIds = [];
  if (list) {
    f.storesListed = 0; f.storesOpen = 0;
    var seen = Object.create(null), staffSum = 0;
    list.forEach(function (s) {
      if (!_s442IsObj(s) || s.id == null) return;
      f.storesListed++;
      storeIds.push(String(s.id));
      if (seen[String(s.id)]) f.storeDup++;
      seen[String(s.id)] = true;
      if (String(s.status || '') === '营业中') f.storesOpen++;
      var n = _s442ReadNum(s.staff, 0, 100000);
      if (n != null && n > 0) { staffSum += Math.round(n); f.storeStaffStores++; }
    });
    if (f.storeStaffStores) f.storeStaff = staffSum;
    var total = _s442ReadNum(st.stores.total, 0, 1000000);
    if (total != null) f.storesTotal = Math.round(total);
  }
  var roster = st && _s442IsObj(st.employees) &&
    Array.isArray(st.employees.list) ? st.employees.list : null;
  if (roster && roster.length) {
    f.staffLeft = roster.filter(function (p) {
      return _s442IsObj(p) && (p.status === '离职' || p.status === '已离职');
    }).length;
    f.staffRoster = roster.filter(function (p) {
      return _s442IsObj(p) && p.status !== '离职' && p.status !== '已离职';
    }).length;
    if (!f.staffRoster) { f.staffRoster = null; f.staffLeft = null; }
  }
  var items = st && _s442IsObj(st.inventory) ? st.inventory.items : null;
  if (Array.isArray(items) && items.length) {
    f.stockKinds = 0; f.lowStock = 0;
    items.forEach(function (it) {
      if (!Array.isArray(it)) return;
      f.stockKinds++;
      if (typeof it[3] === 'number' && isFinite(it[3]) && it[3] < 2) f.lowStock++;
      if (typeof it[1] === 'number' && isFinite(it[1]) && it[1] < 0) {
        f.stockNegative++;
      }
    });
    if (!f.stockKinds) { f.stockKinds = null; f.lowStock = null; }
  }
  /* 存档读回来：把关键几样抄一份再读回来逐样比对，不
   * 动真档。现金记成不是数的样子、名单里混进抄不下来
   * 的东西，读回来就对不上，摆出来。 */
  if (st) {
    var payload = {
      day: st.time ? st.time.day : null,
      cash: mo ? mo.cash : null,
      loan: mo ? mo.loan : null,
      storesTotal: st.stores ? st.stores.total : null,
      storeIds: storeIds,
      staffRoster: f.staffRoster,
      stockKinds: f.stockKinds,
      journalCount: f.journalCount,
      journalNetYuan: f.journalNetYuan,
    };
    var labels = { day: '日子', cash: '现金', loan: '借款',
      storesTotal: '门店总数', storeIds: '门店名单',
      staffRoster: '名册人数', stockKinds: '库存样数',
      journalCount: '流水条数', journalNetYuan: '流水净额' };
    /* v4.45深查：关键项本身暂缺（null/undefined）记暂缺，
     * 不因抄回来还是空的就算对得上；全有数且往返一致
     * archiveOk 才为 true。 */
    Object.keys(payload).forEach(function (k) {
      if (payload[k] == null) f.archiveMissing.push(labels[k]);
    });
    if (!list && f.archiveMissing.indexOf(labels.storeIds) < 0) {
      f.archiveMissing.push(labels.storeIds);
    }
    try {
      var back = JSON.parse(JSON.stringify(payload));
      Object.keys(payload).forEach(function (k) {
        var a = payload[k], b = back[k];
        if (a == null) return;
        var same = Array.isArray(a)
          ? Array.isArray(b) && a.length === b.length &&
            a.every(function (x, i) { return x === b[i]; })
          : a === b;
        if (!same) f.archiveBad.push(labels[k]);
      });
      f.archiveOk = f.archiveBad.length ? false
        : f.archiveMissing.length ? null : true;
    } catch (e) {
      f.archiveOk = false;
      f.archiveBad = ['整份抄不下来'];
    }
  }
  return f;
}
function _s442Checks(f) {
  var checks = [];
  if (f.cashDiffYuan == null) {
    checks.push({ key: 'cash', label: '现金与流水', status: 'missing',
      text: f.cashMissingWhy + '暂缺，现金和流水净额对不对得上先看不了，不编数。' });
  } else if (f.cashDiffC === 0) {
    checks.push({ key: 'cash', label: '现金与流水', status: 'ok',
      text: '账上现金 ' + _s442Money(f.cashYuan) + '，期初 ' +
        _s442MoneyC(f.openingC) + ' 加已淘汰流水净额 ' +
        _s442MoneyC(f.journalDroppedC) + ' 加在册流水净额 ' +
        _s442MoneyC(f.journalNetC) + '（' + f.journalCount +
        ' 笔），三头一共 ' + _s442MoneyC(f.expectedC) +
        '，正好对得上。' });
  } else {
    checks.push({ key: 'cash', label: '现金与流水', status: 'bad',
      text: '账上现金 ' + _s442Money(f.cashYuan) + '，期初 ' +
        _s442MoneyC(f.openingC) + ' 加已淘汰流水净额 ' +
        _s442MoneyC(f.journalDroppedC) + ' 加在册流水净额 ' +
        _s442MoneyC(f.journalNetC) + '（' + f.journalCount +
        ' 笔），三头一共 ' + _s442MoneyC(f.expectedC) + '，差 ' +
        _s442MoneyC(Math.abs(f.cashDiffC), true) +
        (f.cashDiffC > 0 ? '（账上比三头算出来的多）'
          : '（账上比三头算出来的少）') +
        '，对不上，得有人把这段长账对一遍。' });
  }
  if (f.storesListed == null) {
    checks.push({ key: 'stores', label: '门店数与名单', status: 'missing',
      text: '门店名单暂缺，全国几家、有档案的几家先看不了。' });
  } else if (f.storeDup > 0) {
    checks.push({ key: 'stores', label: '门店数与名单', status: 'bad',
      text: '有档案的门店 ' + f.storesListed + ' 家，里头有 ' + f.storeDup +
        ' 家记了两遍，名单对不上。' });
  } else if (f.storesTotal != null && f.storesListed > f.storesTotal) {
    checks.push({ key: 'stores', label: '门店数与名单', status: 'bad',
      text: '全国记 ' + f.storesTotal + ' 家，有档案的名单上却有 ' +
        f.storesListed + ' 家，名单比总数还多，对不上。' });
  } else if (f.storesTotal == null) {
    checks.push({ key: 'stores', label: '门店数与名单', status: 'missing',
      text: '有档案的门店 ' + f.storesListed + ' 家（营业中 ' + f.storesOpen +
        ' 家），全国门店总数暂缺，两头对不对得上先看不了。' });
  } else {
    checks.push({ key: 'stores', label: '门店数与名单', status: 'ok',
      text: '全国 ' + f.storesTotal + ' 家门店，有档案的 ' + f.storesListed +
        ' 家（营业中 ' + f.storesOpen + ' 家），名单没记重，对得上。' });
  }
  if (f.staffRoster == null) {
    checks.push({ key: 'staff', label: '员工名册', status: 'missing',
      text: '员工名册暂缺，在职几人先看不了，不编人数。' });
  } else {
    checks.push({ key: 'staff', label: '员工名册', status: 'ok',
      text: '名册在职 ' + f.staffRoster + ' 人、离职 ' + f.staffLeft + ' 人' +
        (f.storeStaff != null
          ? '；门店名单记的编制合计 ' + f.storeStaff + ' 人（' +
            f.storeStaffStores + ' 家店报了编制）。'
          : '；门店编制暂缺，名单上没记各店编制几人。') });
  }
  if (f.stockKinds == null) {
    checks.push({ key: 'stock', label: '食材见底', status: 'missing',
      text: '库存暂缺，集团仓里几样食材、几样快见底先看不了。' });
  } else if (f.stockNegative > 0) {
    checks.push({ key: 'stock', label: '食材见底', status: 'bad',
      text: '集团仓记 ' + f.stockKinds + ' 样食材，里头有 ' + f.stockNegative +
        ' 样现有量记成了负数，库存账对不上。' });
  } else {
    checks.push({ key: 'stock', label: '食材见底', status: 'ok',
      text: '集团仓记 ' + f.stockKinds + ' 样食材，' + (f.lowStock > 0
        ? '有 ' + f.lowStock + ' 样食材快见底，得赶紧补。'
        : '眼下没有快见底的。') });
  }
  if (f.archiveOk == null) {
    checks.push({ key: 'archive', label: '存档读回来', status: 'missing',
      text: f.archiveMissing && f.archiveMissing.length
        ? '存档里' + f.archiveMissing.join('、') +
          '暂缺，读回来对不对先看不了，不编数。'
        : '存档暂缺，读回来对不对先看不了。' });
  } else if (!f.archiveOk) {
    checks.push({ key: 'archive', label: '存档读回来', status: 'bad',
      text: '把日子、现金、门店名单、名册人数、库存样数、流水条数抄一份读回来，' +
        f.archiveBad.join('、') + '对不上，真档没动，得有人核一遍。' });
  } else {
    checks.push({ key: 'archive', label: '存档读回来', status: 'ok',
      text: '把日子、现金、门店名单、名册人数、库存样数、流水条数抄一份读回来，' +
        '逐样都对得上，真档没动。' });
  }
  if (f.journalCount == null) {
    checks.push({ key: 'runtime', label: '走到今天', status: 'missing',
      text: '总账流水暂缺，走到今天记了多少笔流水先看不了。' });
  } else {
    checks.push({ key: 'runtime', label: '走到今天', status: 'ok',
      text: '开业以来走到' + _s442Date(f.today) +
        '，在册流水 ' + f.journalCount + ' 笔' +
        (f.journalEarliestDay != null
          ? '，最早一笔记在' + _s442Date(f.journalEarliestDay)
          : '') +
        (f.journalDroppedDay != null
          ? '；早先的流水已滚动淘汰到' + _s442Date(f.journalDroppedDay) +
            '，淘汰掉的净额还记在账上，现金照样对得回来'
          : '') + '。' });
  }
  return checks;
}
function _s442Counts(checks) {
  var c = { ok: 0, bad: 0, missing: 0 };
  checks.forEach(function (x) { c[x.status]++; });
  return c;
}
function _s442Step(kind, today, cash, f, counts, st) {
  var stores = f.storesListed || 0;
  var cost = _s442Cost(kind, stores);
  var last = st && st.entries.length ? st.entries[0] : null;
  var nextDay = last ? last.day + _s442Params.coolDays : 0;
  var why = '';
  if (!stores) {
    why = '门店名单暂缺，几家店的账要对先看不清，不花这笔钱';
  } else if (kind === 'ledger' && f.cashDiffYuan == null) {
    why = '现金和流水这头暂缺（' + f.cashMissingWhy +
      '还没对上），先把账收齐再请财务对这段长账';
  } else if (kind === 'archive' && f.archiveOk == null) {
    why = '存档这头暂缺，读回来对不对先看不了，等存档齐了再核';
  } else if (cash == null) {
    why = '公司现金的账还没对上，够不够付先看不了';
  } else if (cash < cost.totalYuan) {
    why = '公司现金眼下 ' + _s442Money(cash) + '，不够付这一回的 ' +
      _s442Money(cost.totalYuan);
  } else if (today < nextDay) {
    why = '上回' + _s442Date(last.day) + '刚办过' + last.kindName +
      '（单号 ' + last.docNo + '），' + _s442Date(nextDay) +
      '之后再办下一回';
  }
  return { kind: kind, kindName: _s442KindNames[kind],
    can: !why, why: why || (kind === 'ledger'
      ? '六处里对上 ' + counts.ok + ' 处、对不上 ' + counts.bad +
        ' 处、暂缺 ' + counts.missing + ' 处，财务把期初到今天这段长账对一遍'
      : '存档读回来' + (f.archiveOk ? '逐样对得上' : '有对不上的') +
        '，请人把存档读回来核一遍，日子现金名单名册都过一遍'),
    baseYuan: cost.baseYuan, subYuan: cost.subYuan,
    totalYuan: cost.totalYuan, nextDay: nextDay || null,
    nextTxt: nextDay ? _s442Date(nextDay) : '' };
}
function _s442EntryView(e, f, counts, today) {
  var due = today >= e.day + _s442Params.coolDays;
  var nowTxt = '眼下六处对上 ' + counts.ok + ' 处、对不上 ' + counts.bad +
    ' 处、暂缺 ' + counts.missing + ' 处' +
    (f.journalCount != null ? '、在册流水 ' + f.journalCount + ' 笔'
      : '、流水条数暂缺') +
    (f.cashYuan != null ? '、账上现金 ' + _s442Money(f.cashYuan)
      : '、账上现金暂缺');
  var text = _s442Date(e.day) + '办了' + e.kindName + '（单号 ' +
    e.docNo + '），花了 ' + _s442Money(e.totalYuan) + '；当时有档案的门店 ' +
    e.storesBefore + ' 家、' +
    (e.journalBefore == null ? '流水条数暂缺'
      : '在册流水 ' + e.journalBefore + ' 笔') +
    '、六处对上 ' + e.okBefore + ' 处对不上 ' + e.badBefore +
    ' 处暂缺 ' + e.missingBefore + ' 处、' +
    (e.cashBefore == null ? '账上现金暂缺'
      : '账上现金 ' + _s442Money(e.cashBefore)) +
    '。' + nowTxt + '。' + (due
      ? '两头只摆对照，账面对上对不上多了少了有生意进出这些缘故，不都算到这一笔头上。'
      : _s442Date(e.day + _s442Params.coolDays) + '回看当时与眼下对照。');
  return { docNo: e.docNo, kind: e.kind, kindName: e.kindName,
    day: e.day, dateTxt: _s442Date(e.day), totalYuan: e.totalYuan,
    storesBefore: e.storesBefore,
    journalBefore: e.journalBefore,
    okBefore: e.okBefore, badBefore: e.badBefore,
    missingBefore: e.missingBefore,
    cashBefore: e.cashBefore, due: due, text: text };
}
function _s442Review(st, f, counts, today) {
  var history = st ? st.entries.map(function (e) {
    return _s442EntryView(e, f, counts, today);
  }) : [];
  var bucket = function (fromDay, toDay) {
    var rows = history.filter(function (e) {
      return e.day > fromDay && e.day <= toDay;
    });
    return { count: rows.length,
      totalYuan: rows.reduce(function (n, e) { return n + e.totalYuan; }, 0) };
  };
  var recent = bucket(today - _s442Params.windowDays, today);
  var earlier = bucket(today - _s442Params.windowDays * 2,
    today - _s442Params.windowDays);
  var text = history.length
    ? '近一个月办过 ' + recent.count + ' 回、花了 ' +
      _s442Money(recent.totalYuan) + '；再往前一个月办过 ' +
      earlier.count + ' 回、花了 ' + _s442Money(earlier.totalYuan) +
      '。回看只摆当时与眼下对照，不都算到哪一笔头上。'
    : '还没请人对过这段长账；六处先看一遍，就亲手定一件办，一个月后回看。';
  return { history: history, recent: recent, earlier: earlier, text: text };
}
function stress442View() {
  var today = _s442Day();
  var cash = _s442Cash();
  var st = _s442Peek();
  var f = _s442Facts();
  var checks = _s442Checks(f);
  var counts = _s442Counts(checks);
  var missing = checks.filter(function (c) { return c.status === 'missing'; })
    .map(function (c) { return c.label + '那头：' + c.text; });
  if (cash == null) {
    missing.push('公司现金的账还没对上，办一回要花多少、够不够付先看不了。');
  }
  var review = _s442Review(st, f, counts, today);
  var text = '长跑对账，开业以来走到' + _s442Date(today) +
    (f.journalCount != null ? '、在册流水 ' + f.journalCount + ' 笔'
      : '、流水条数暂缺') +
    '。六处挨个对：对上 ' + counts.ok + ' 处、对不上 ' + counts.bad +
    ' 处、暂缺 ' + counts.missing + ' 处' +
    (counts.bad ? '，对不上的摆在下头，差多少写清楚了'
      : counts.missing ? '，暂缺的明说了，不编数'
      : '，账面看着齐整') + '。';
  return {
    day: today, dateTxt: _s442Date(today),
    cashYuan: cash, facts: f, checks: checks, counts: counts,
    steps: { ledger: _s442Step('ledger', today, cash, f, counts, st),
      archive: _s442Step('archive', today, cash, f, counts, st) },
    history: review.history, review: review,
    missing: missing, text: text,
  };
}

function _s442Gate(fee, opts, what) {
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
      _s442Money(fee) + '，没确认之前一分钱不动。',
  };
}
function _s442GateRollback(opts) {
  try {
    if (typeof governanceMajorGateRollback === 'function') {
      governanceMajorGateRollback(opts);
    }
  } catch (e) {}
}
function _s442GateCommit(opts) {
  try {
    if (typeof governanceMajorGateCommit === 'function') {
      governanceMajorGateCommit(opts);
    }
  } catch (e) {}
}
/* 公司现金一处出钱：对账办事费只从这里走，misc 科目、
 * 挂本卡编号。付不出去整笔不动。 */
function _s442PayCompany(total, why) {
  try {
    return !!(typeof GAME !== 'undefined' && GAME.mut && GAME.mut.money &&
      typeof GAME.mut.money.spend === 'function' &&
      GAME.mut.money.spend(total, why,
        { acct: 'misc', bizRef: { type: 'stress442', id: 'hq' },
          memo: why }));
  } catch (e) { return false; }
}
function _s442RefundCompany(total, docNo) {
  try {
    var why = '办事费退回（单号 ' + docNo + '）';
    return !!(typeof GAME !== 'undefined' && GAME.mut && GAME.mut.money &&
      typeof GAME.mut.money.earn === 'function' &&
      GAME.mut.money.earn(total, why,
        { acct: 'misc', bizRef: { type: 'stress442', id: 'hq' },
          memo: why }));
  } catch (e) { return false; }
}
function _s442RecordAlive(docNo) {
  var st = _s442Peek();
  return !!(st && Array.isArray(st.entries) &&
    st.entries.some(function (e) { return e.docNo === docNo; }));
}
/* 当时对账的样子：暂缺保留 null，不写 0 冒充真记 */
function _s442Snap(view) {
  var f = view.facts, c = view.counts;
  return {
    stores: f.storesListed == null ? null : f.storesListed,
    journalCount: f.journalCount == null ? null : f.journalCount,
    okCount: c.ok, badCount: c.bad, missingCount: c.missing,
    cashYuan: f.cashYuan == null ? null : f.cashYuan,
  };
}
function _s442SnapKey(snap) {
  return [snap.stores, snap.journalCount, snap.okCount, snap.badCount,
    snap.missingCount, snap.cashYuan].join(':');
}

/* ---------- 老板选一件办：对长账 / 核存档（两步确认） ---------- */
function stress442Help(kindName, confirmed, opts) {
  opts = (opts && typeof opts === 'object' && !Array.isArray(opts)) ? opts : {};
  var kind = _s442KindId(kindName);
  if (!kind) {
    return _s442Reject('kind',
      '没认出办哪件，先选请财务把这段长账对一遍还是请人把存档读回来核一遍再办，钱一分没动。');
  }
  var today = _s442Day();
  var view = stress442View();
  var step = view.steps[kind];
  if (!step.can) {
    return _s442Reject('help',
      '这一回先办不了：' + step.why + '，钱一分没动。',
      { kind: kind, totalYuan: step.totalYuan });
  }
  var f = view.facts, counts = view.counts;
  var snap = _s442Snap(view);
  var confirmKey = kind + ':' + step.totalYuan + ':' + today + ':' +
    _s442SnapKey(snap) + ':' + view.cashYuan;
  var askedKey = _s442Confirm;
  var yesKey = typeof confirmed === 'string' ? confirmed
    : confirmed === true ? askedKey : '';
  if (!yesKey || !askedKey) {
    _s442Confirm = confirmKey;
    return _s442Reject('confirm',
      '真要办这一件吗？' + step.kindName + '。' +
      (kind === 'ledger'
        ? '开业以来走到' + _s442Date(today) + '、在册流水 ' +
          f.journalCount + ' 笔，六处对上 ' + counts.ok + ' 处、对不上 ' +
          counts.bad + ' 处、暂缺 ' + counts.missing +
          ' 处，财务把期初到今天这段长账对一遍，办事底钱 '
        : '存档读回来' + (f.archiveOk ? '逐样对得上' : '有对不上的') +
          '，请人把日子、现金、门店名单、名册、库存、流水读回来核一遍，办事底钱 ') +
      _s442Money(step.baseYuan) + '、跑动花费 ' +
      _s442Money(step.subYuan) + '，一共 ' +
      _s442Money(step.totalYuan) +
      '，钱从公司现金出。这一笔只记你亲手办过这一件和当时对账的样子，' +
      '不改门店经营账，同一笔钱不算两遍。' +
      '一个月后回看当时与眼下对照。想好了再确认，什么都还没变。',
      { needConfirm: true, kind: kind,
        confirmed: confirmKey, confirmKey: confirmKey,
        totalYuan: step.totalYuan });
  }
  if (yesKey !== askedKey || yesKey !== confirmKey) {
    var askedYuan = +String(askedKey).split(':')[1];
    _s442Confirm = confirmKey;
    return _s442Reject('confirm',
      '这一回和刚才问你时对不上了：刚才一共 ' +
      _s442Money(isFinite(askedYuan) ? askedYuan : 0) + '，眼下一共 ' +
      _s442Money(step.totalYuan) +
      '，日子或对账的样子也可能变了，钱一分没动。照眼下再确认一遍，确认了才办。',
      { needConfirm: true, kind: kind,
        confirmed: confirmKey, confirmKey: confirmKey,
        askedYuan: isFinite(askedYuan) ? askedYuan : null,
        totalYuan: step.totalYuan });
  }
  var gateOpts = {
    confirm: true, founderConfirmed: opts.founderConfirmed === true,
  };
  var gate = _s442Gate(step.totalYuan, gateOpts, '这一件');
  if (gate) { _s442Msg = gate.msg; return gate; }
  var hadKey = _s442HasState();
  var st = _s442Ensure();
  var undoKey = function () {
    if (!hadKey) {
      try { delete GAME.state.cross.stress442; } catch (e) {}
    }
  };
  if (!st) {
    _s442GateRollback(gateOpts);
    return _s442Reject('state', '眼下记不下这一笔，过会儿再试，钱一分没动。');
  }
  var fresh = stress442View();
  var freshStep = fresh.steps[kind];
  if (!freshStep.can || freshStep.totalYuan !== step.totalYuan ||
      _s442SnapKey(_s442Snap(fresh)) !== _s442SnapKey(snap) ||
      fresh.cashYuan !== view.cashYuan) {
    undoKey();
    _s442GateRollback(gateOpts);
    return _s442Reject('help',
      '眼下的账面和刚才对不上，先不办，钱一分没动。', { kind: kind });
  }
  st = _s442Ensure() || st;
  var seq = _s442NextSeq(st);
  var docNo = _s442DocPrefix[kind] + '-' + _s442Ymd(today) + '-' +
    String(seq).padStart(3, '0');
  var basis = '有档案的门店 ' + snap.stores + ' 家、' +
    (snap.journalCount == null ? '流水条数暂缺'
      : '在册流水 ' + snap.journalCount + ' 笔') +
    '、六处对上 ' + snap.okCount + ' 处对不上 ' + snap.badCount +
    ' 处暂缺 ' + snap.missingCount + ' 处、' +
    (snap.cashYuan == null ? '账上现金暂缺'
      : '账上现金 ' + _s442Money(snap.cashYuan)) +
    '；亲手办' + step.kindName +
    '，底钱 ' + _s442Money(step.baseYuan) + '、跑动花费 ' +
    _s442Money(step.subYuan) + '，钱从公司现金出，不改门店经营账。';
  var why = step.kindName + ' 门店' + snap.stores +
    '家 流水' + (snap.journalCount == null ? '暂缺' : snap.journalCount) +
    '笔 对上' + snap.okCount + '处 对不上' + snap.badCount +
    '处 暂缺' + snap.missingCount + '处 现金' +
    (snap.cashYuan == null ? '暂缺' : snap.cashYuan) +
    '（单号 ' + docNo + '）';
  if (!_s442PayCompany(step.totalYuan, why)) {
    undoKey();
    _s442GateRollback(gateOpts);
    return _s442Reject('settle',
      '这一回的钱没能付出去，事没办成，钱一分没动，稍后再试。',
      { kind: kind });
  }
  st.seq = Math.max(Math.min(st.seq || 0, 999999999), seq);
  st.entries.unshift({
    id: 'stress442-' + seq, docNo: docNo, kind: kind,
    kindName: step.kindName,
    storesBefore: snap.stores,
    journalBefore: snap.journalCount,
    okBefore: snap.okCount, badBefore: snap.badCount,
    missingBefore: snap.missingCount,
    cashBefore: snap.cashYuan,
    baseYuan: step.baseYuan, subYuan: step.subYuan,
    totalYuan: step.totalYuan,
    day: today, basis: basis, seqNo: seq, verified: true,
  });
  var cleaned = _s442Peek();
  if (cleaned) GAME.state.cross.stress442 = cleaned;
  if (!_s442RecordAlive(docNo)) {
    var refunded = _s442RefundCompany(step.totalYuan, docNo);
    _s442GateRollback(gateOpts);
    undoKey();
    _s442Confirm = '';
    return _s442Reject('settle',
      refunded
        ? '这一回的账没能记稳，办事费已退回公司现金，先不办，稍后再试。'
        : '这一回的账没能记稳，办事费退回也失败了，先别重复办，核对公司现金流水（单号 ' + docNo + '）再说。',
      { kind: kind });
  }
  _s442GateCommit(gateOpts);
  _s442Confirm = '';
  _s442Msg = '✓ ' + _s442Date(today) + '，办了' + step.kindName +
    '（单号 ' + docNo + '），花了 ' + _s442Money(step.totalYuan) +
    '（底钱 ' + _s442Money(step.baseYuan) + '、跑动花费 ' +
    _s442Money(step.subYuan) + '）；当时六处对上 ' + snap.okCount +
    ' 处、对不上 ' + snap.badCount + ' 处、暂缺 ' + snap.missingCount +
    ' 处，' + _s442Date(today + _s442Params.coolDays) +
    '回看当时与眼下对照。两件合算隔三十天再办下一回。';
  return {
    ok: true, docNo: docNo, kind: kind, kindName: step.kindName,
    storesBefore: snap.stores,
    journalBefore: snap.journalCount,
    okBefore: snap.okCount, badBefore: snap.badCount,
    missingBefore: snap.missingCount,
    cashBefore: snap.cashYuan,
    baseYuan: step.baseYuan, subYuan: step.subYuan,
    totalYuan: step.totalYuan,
    dateTxt: _s442Date(today), basis: basis, msg: _s442Msg,
  };
}
function stress442Act(act, arg, confirmed) {
  var kind = _s442KindId(act);
  if (kind) {
    return stress442Help(kind,
      confirmed === true || typeof confirmed === 'string'
        ? confirmed : false,
      { founderConfirmed: !!(arg && typeof arg === 'object' &&
          arg.founderConfirmed === true) });
  }
  return { ok: false, reason: 'act', msg: '这件事先不做，账慢慢对。' };
}

/* ---------- 卡片：长跑对账（只看不落键） ---------- */
function _s442BtnStyle(disabled, active) {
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
function _s442HeadStyle() {
  return 'margin-top:10px;font-weight:700;color:#E8C87E;overflow-wrap:anywhere';
}
function _s442SubStyle() {
  return 'opacity:.82;font-size:12px;color:#D8E2DC;overflow-wrap:anywhere';
}
function stress442CardHTML() {
  var view = stress442View();
  var statusWord = { ok: '对得上', bad: '对不上', missing: '暂缺' };
  var html = '<div class="stress442-card" style="' +
    'box-sizing:border-box;min-width:0;overflow-wrap:anywhere;' +
    'background:linear-gradient(165deg,rgba(20,36,44,.92),' +
    'rgba(24,42,50,.88) 58%,rgba(18,32,40,.92));' +
    'backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);' +
    'border:1px solid rgba(216,178,106,.45);' +
    'border-left:4px solid #C99A3C;border-radius:16px;' +
    'padding:12px;color:#F3EAD8">';
  html += '<div style="font-weight:700;font-size:15px">长跑对账</div>';
  html += '<div style="' + _s442SubStyle() + '">' +
    '店开得久了，账也记长了。现金、名单、名册、库存、存档挨个对一遍，' +
    '对得上的放心，对不上的摆出来，暂缺的明说。' +
    '</div>';
  if (_s442Msg) {
    html += '<div role="status" style="margin:6px 0;overflow-wrap:anywhere">' +
      _s442Esc(_s442Msg) + '</div>';
  }
  html += '<div style="margin:6px 0;overflow-wrap:anywhere">' +
    _s442Esc(view.text) + '</div>';
  html += '<div style="' + _s442HeadStyle() + '">☰ 六处挨个对</div>';
  view.checks.forEach(function (c) {
    html += '<div style="box-sizing:border-box;min-width:0;padding:5px 0;' +
      'border-top:1px solid rgba(216,178,106,.28)">';
    html += '<div style="font-weight:700;overflow-wrap:anywhere">' +
      _s442Esc(c.label) +
      ' <span style="' + _s442SubStyle() + '">' +
      _s442Esc(statusWord[c.status]) + '</span></div>';
    html += '<div style="padding:2px 0;overflow-wrap:anywhere">' +
      _s442Esc(c.text) + '</div>';
    html += '</div>';
  });
  html += '<div style="' + _s442HeadStyle() + '">¥ 老板定一件办</div>';
  html += '<div style="margin:4px 0;overflow-wrap:anywhere">' +
    '钱从公司现金出；这一笔只记办过这一件和当时对账的样子，不改门店经营账，一个月后回看对照。' +
    '</div>';
  _s442Kinds.forEach(function (kind) {
    var step = view.steps[kind];
    var confirming = _s442Confirm.indexOf(kind + ':') === 0;
    html += '<div style="display:flex;flex-wrap:wrap;min-width:0">';
    if (confirming) {
      html += '<span style="flex:1 1 220px;min-width:0;margin:4px 0;' +
        'overflow-wrap:anywhere">真要办这一件吗？' + step.kindName +
        '，一共 ' + _s442Money(step.totalYuan) + '，钱从公司现金出。</span>';
      html += '<button type="button" data-s442-act="yes|' + kind +
        '" style="' + _s442BtnStyle(false, true) + '">¥ 就这样定</button>';
      html += '<button type="button" data-s442-act="no" style="' +
        _s442BtnStyle(false, false) + '">✦ 再想想</button>';
    } else {
      html += '<button type="button" data-s442-act="ask|' + kind + '"' +
        (step.can ? '' : ' disabled') + ' style="' +
        _s442BtnStyle(!step.can, false) + '">¥ ' + step.kindName +
        ' · ' + _s442Money(step.totalYuan) + '</button>';
    }
    html += '</div>';
    html += '<div style="' + _s442SubStyle() + ';padding:2px 0">' +
      step.kindName + '，底钱 ' + _s442Money(step.baseYuan) +
      '、跑动花费 ' + _s442Money(step.subYuan) + '；' +
      _s442Esc(step.why) + '。</div>';
  });
  html += '<div style="' + _s442HeadStyle() + '">☰ 一个月回看</div>';
  html += '<div style="margin:4px 0;overflow-wrap:anywhere">' +
    _s442Esc(view.review.text) + '</div>';
  if (view.history.length > 6) {
    html += '<div style="' + _s442SubStyle() + ';padding:2px 0">' +
      '一共办过 ' + view.history.length + ' 回，先摆最近 6 回，还有 ' +
      (view.history.length - 6) + ' 回更早的没摆出来。' + '</div>';
  }
  view.history.slice(0, 6).forEach(function (e) {
    html += '<div style="' + _s442SubStyle() + ';padding:2px 0">' +
      _s442Esc(e.text) + '</div>';
  });
  html += '</div>';
  return html;
}
function stress442Bind(root, rerender) {
  if (!root || !root.querySelectorAll) return;
  var done = function (m) {
    _s442Msg = m || '';
    if (typeof rerender === 'function') rerender();
    else if (root) { root.innerHTML = stress442CardHTML(); stress442Bind(root); }
  };
  root.querySelectorAll('[data-s442-act]').forEach(function (b) {
    if (b._s442Bound) return; /* 同一按钮绑两次会点一次办两遍 */
    b._s442Bound = true;
    b.addEventListener('click', function () {
      var act = String(b.getAttribute('data-s442-act') || '');
      var parts = act.split('|');
      var r = null;
      if (parts[0] === 'ask') {
        r = stress442Help(parts[1]);
        if (!r || !r.needConfirm) _s442Confirm = '';
      } else if (parts[0] === 'yes') {
        r = stress442Help(parts[1], _s442Confirm,
          { founderConfirmed: true });
        if (!r || !r.needConfirm) _s442Confirm = '';
      } else if (act === 'no') {
        _s442Confirm = '';
        done('先不办，钱还留在公司现金里，对账的样子先记着。');
        return;
      }
      done(r && r.msg);
    });
  });
}
function stress442Mount(el, rerender) {
  if (!el || typeof document === 'undefined' || !document.createElement) return false;
  var card = document.createElement('div');
  card.className = 'miniCard glass';
  card.style.marginBottom = '12px';
  card.innerHTML = '<h4>长跑对账</h4><div id="stress442CardBox"></div>';
  el.appendChild(card);
  var box = card.querySelector ? card.querySelector('#stress442CardBox') : null;
  if (!box) return false;
  var draw = function () {
    box.innerHTML = stress442CardHTML();
    stress442Bind(box, typeof rerender === 'function' ? rerender : draw);
  };
  draw();
  return true;
}
/* ================= 长跑对账结束 v4.42 ================= */
