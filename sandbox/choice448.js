/* ================= 客人为什么选这家店（sandbox/choice448.js）v4.48 =================
 * 阶段二消费者动态选择一步（照 design-history/
 * STORE-OPERATIONS.md「消费者动态互动」与
 * CORE-SIMULATION-ARCHITECTURE.md 阶段三）：总部卡上
 * 摆一张「客人为什么选这家店」卡，按现账把客人挑店
 * 时掂量的六样摆出来——价格、距离、品质、等待、品
 * 牌偏好、天气节假日——哪样帮衬、哪样拖后腿，老板
 * 一眼看清，再亲手办一件事，钱真从公司现金出、留单
 * 号凭证；一个月后回看当时与眼下对照。开局零变化：
 * 只看不落键、不改既有数值口径。
 *   ① 只读现账，暂缺明说：价格读各店昨日营收除以昨
 *      日单量（两样都报了的店才算），距离读门店坐标
 *      （客人住哪儿账上没记，只摆坐标齐不齐、最近两
 *      家店相距多远，不编客人到店多远），品质读顾客
 *      评分，等待读各店眼下排着的单（没记排队就明
 *      说、拿昨日单量压在编制上作旁证），品牌偏好读
 *      外卖回头指数（开局 41、不是实测，标清），天气读天气那本账（不在场明
 *      说暂缺）、节假日与星期照日历。缺哪样明说暂
 *      缺，不写 0 冒充真记，不替别家的账落键。
 *   ② 六样各说一句实在话：客单高了客人掂量、店挨得
 *      近自家分自家客、评分低客人绕着走、排队长客人
 *      等不及、回头客多说明认这个牌子、天气节假日带
 *      动或拖累出门吃饭的人。话照账面派生，账暂缺就
 *      先说把账对清楚，不编好听的。
 *   ③ 老板亲手办一件事二选一：请评分最低的店逐道试
 *      吃改口，或给昨日单量压得最重的店加派高峰帮手
 *      两周。先问一句确认了才真办，钱只从公司现金一
 *      处出（misc 科目、挂本卡编号）留单号，只记办的
 *      事、去的店与当时账面的样子，不改门店经营账，
 *      同一笔钱不算两遍。办哪件只认真实账：试吃改口
 *      要认得出评分最低的店，加派帮手要认得出单量压
 *      得最重的店，账暂缺就不花这笔钱。单号前缀
 *      XA/XB（2026-12-19 grep 核过 sandbox 内无占
 *      用）。
 *   ④ 两件事合算隔三十天再办下一件；账暂缺、现金不
 *      够整笔不动明说为什么；大额另过既有重大事项核
 *      对，没确认一分不动。两步确认记金额、日子、去
 *      的店与当时账面的样子，变价、隔日或样子变了拒
 *      绝重确认不扣款；重复点击被冷却挡下，不双扣。
 *      一个月回看只读现账对照，只看变化不归因。
 * 状态挂 GAME.state.cross.choice448（格式仍为 1），
 * 懒建只看不落键，旧档照常打开。读档清洗白名单验
 * 真：记录须与公司流水凭证对得上才留（流水已滚动淘
 * 汰的除外），假记录抢不走凭证；entries 丢失但凭证
 * 还在时照凭证重建，冷却与单号不失效重扣；已退回的
 * 不复活。
 * 文案只写游戏世界里的事，日期年月日，按钮不小于
 * 44px。
 * 集成（集成组）：
 *   - 拼版位置：排在 meeting447.js 之后（无硬依赖，
 *     守卫 typeof；天气那本账在场才读）；加块同步改
 *     前一区块 end，并同步 twin 仓库 sandbox/ 镜像
 *     再拼版；
 *   - 总部 hq.js 加 choice448Box 容器调
 *     choice448Mount(容器)，卡上按钮由本文件自己绑
 *     定处理；
 *   - save.js 登记豁免一行（豁免表加 choice448: 1）
 *     与恢复一行（choice448Restore(_saveClone(
 *     g.cross.choice448))，旧档传 undefined 清残
 *     留）；
 *   - 旧 chain 文件排除表回补新词「请评分最低的店逐
 *     道试吃改口|给昨日单量压得最重的店加派高峰帮手
 *     两周」，本卡流水不进旧链花费重复算（防双计词
 *     表）。
 * 函数名查重：choice448 / _c448 前缀在 sandbox 内
 * 无重名（2026-12-19 grep 核过）。 */
var _c448Params = {
  coolDays: 30,           /* 两件事合算隔这么久再办下一件 */
  windowDays: 30,         /* 回看对照：近一个月对再往前一个月 */
  entryCap: 60,           /* 办事记录留最近这么多笔 */
  /* 跑动花费照有档案的门店数算：试吃改口每家三十五
   * 元、加派帮手每家四十五元，都有封顶。 */
  taste: { baseYuan: 1200, perYuan: 35, capYuan: 3800 },
  help: { baseYuan: 1600, perYuan: 45, capYuan: 4600 },
};
var _c448Kinds = ['taste', 'help'];
var _c448KindNames = { taste: '请评分最低的店逐道试吃改口',
  help: '给昨日单量压得最重的店加派高峰帮手两周' };
var _c448DocPrefix = { taste: 'XA', help: 'XB' };
var _c448Msg = '';
var _c448Confirm = '';   /* 先问一句时记下事、金额、日子与当时样子，只记在眼前 */

/* ---------- 小工具 ---------- */
function _c448Esc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
  });
}
function _c448Num(v, lo, hi, dft) {
  var n = +v;
  if (!isFinite(n)) return dft;
  return Math.max(lo, Math.min(hi, n));
}
function _c448Day() {
  try {
    var d = +GAME.state.time.day;
    if (isFinite(d) && d >= 1 && d <= 100000) return Math.floor(d);
  } catch (e) {}
  try { return (typeof gDay !== 'undefined' && isFinite(+gDay)) ? Math.floor(+gDay) : 214; }
  catch (e) { return 214; }
}
/* 日历锚点：第 1 天 = 2026年5月4日（store.js 唯一来源） */
function _c448DateObj(day) {
  var dt = new Date(2026, 4, 4 + (Math.floor(day) - 1));
  try { if (typeof gameDate === 'function') dt = gameDate(day); } catch (e) {}
  return dt;
}
function _c448Date(day) {
  try { if (typeof fmtDate === 'function') return fmtDate(day); } catch (e) {}
  var dt = _c448DateObj(day);
  return dt.getFullYear() + '年' + (dt.getMonth() + 1) + '月' + dt.getDate() + '日';
}
function _c448Ymd(day) {
  var dt = _c448DateObj(day);
  return dt.getFullYear() + String(dt.getMonth() + 1).padStart(2, '0') +
    String(dt.getDate()).padStart(2, '0');
}
function _c448Money(yuan) {
  var n = Math.round(+yuan || 0);
  return (n < 0 ? '-¥' : '¥') + Math.abs(n).toLocaleString('zh-CN');
}
function _c448State() {
  try {
    return (typeof GAME !== 'undefined' && GAME && GAME.state &&
      typeof GAME.state === 'object') ? GAME.state : null;
  } catch (e) { return null; }
}
function _c448IsObj(v) { return !!v && typeof v === 'object' && !Array.isArray(v); }
function _c448ReadNum(v, lo, hi) {
  if (typeof v !== 'number' || !isFinite(v)) return null;
  if (v < lo || v > hi) return null;
  return v;
}
function _c448Cash() {
  var st = _c448State();
  var c = st && st.money ? st.money.cash : null;
  return (typeof c === 'number' && isFinite(c)) ? c : null;
}
function _c448Reject(reason, msg, extra) {
  var r = { ok: false, reason: reason, msg: msg };
  if (extra) Object.keys(extra).forEach(function (k) { r[k] = extra[k]; });
  _c448Msg = msg;
  return r;
}
function _c448KindId(v) {
  if (_c448Kinds.indexOf(v) >= 0) return v;
  var hit = null;
  _c448Kinds.forEach(function (k) {
    if (_c448KindNames[k] === v) hit = k;
  });
  return hit;
}
/* 办事花费：照有档案的门店数算跑动花费，封顶；清洗
 * 时照同一规矩重算对平。 */
function _c448Cost(kind, stores) {
  var kp = _c448Params[kind];
  var sub = kp.perYuan * Math.min(200, Math.max(0, Math.round(+stores || 0)));
  var total = Math.min(kp.capYuan, kp.baseYuan + sub);
  return { baseYuan: kp.baseYuan, subYuan: total - kp.baseYuan,
    totalYuan: total };
}
function _c448HasState() {
  try {
    return !!(typeof GAME !== 'undefined' && GAME.state && GAME.state.cross &&
      GAME.state.cross.choice448 &&
      typeof GAME.state.cross.choice448 === 'object' &&
      !Array.isArray(GAME.state.cross.choice448));
  } catch (e) { return false; }
}
function _c448Blank(today) {
  return { v: 1, seq: 0, engagedDay: today, entries: [] };
}
function _c448NextSeq(st0) {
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
/* 公司流水里对得上凭证的办事：单号、日子、金额都对得
 * 上，摘要是本卡那一处写下的那句，还认得出当时几家
 * 门店、昨日单量、评分几分、客单多少、去的哪家店；
 * 清洗留记录时这类先留。已退回的同单号抵消，不复
 * 活。 */
function _c448JournalVerified() {
  var hits = [];
  var st = _c448State();
  var journal = st && st.money ? st.money.journal : null;
  if (!Array.isArray(journal)) return hits;
  journal.forEach(function (e) {
    if (!_c448IsObj(e)) return;
    var memo = String(e.memo || '');
    var kind = memo.indexOf('请评分最低的店逐道试吃改口 ') === 0 ? 'taste'
      : memo.indexOf('给昨日单量压得最重的店加派高峰帮手两周 ') === 0 ? 'help' : '';
    if (!kind) return;
    var m = /(?:XA|XB)-(\d{8})-(\d{3,9})(?!\d)/.exec(memo);
    if (!m) return;
    var hM = new RegExp('^' + _c448KindNames[kind] +
      ' 门店(\\d+)家 单量(\\d+|暂缺) 评分(\\d+|暂缺) ' +
      '客单(\\d+|暂缺) 去店([\\w-]{1,32})' +
      '（单号 ' + m[0] + '）$').exec(memo);
    if (!hM) return;
    var biz = _c448IsObj(e.bizRef) ? e.bizRef : null;
    if (!biz || biz.type !== 'choice448' || String(biz.id) !== 'hq') return;
    hits.push({
      docNo: m[0], kind: kind,
      day: Math.floor(_c448Num(e.day, 0, 100000, 0)),
      amountYuan: Math.round(-_c448Num(e.amountC, -10000000000000, 0, 0) / 100),
      stores: +hM[1],
      orders: hM[2] === '暂缺' ? null : +hM[2],
      ratingTenths: hM[3] === '暂缺' ? null : +hM[3],
      ticketYuan: hM[4] === '暂缺' ? null : +hM[4],
      targetId: hM[5],
    });
  });
  journal.forEach(function (e) {
    if (!_c448IsObj(e)) return;
    var rm = /^办事费退回（单号 ([A-Z]{2}-\d{8}-\d{3,9})）$/
      .exec(String(e.memo || ''));
    if (!rm) return;
    var biz = _c448IsObj(e.bizRef) ? e.bizRef : null;
    if (!biz || biz.type !== 'choice448' || String(biz.id) !== 'hq') return;
    var amt = _c448Num(e.amountC, 0, 10000000000000, 0);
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
/* 坏档清洗：只认白名单格子。记录须事对、花费照当时
 * 门店数重算对平、单号样子对且单号里的日子与记录日
 * 子对得上、日子不在往后。合格记录先全筛出来再排新
 * 旧截断，垃圾挤不掉真记录；重复单号优先留流水对得
 * 上的那笔。挨得比三十天还近的后到记录不留；单独塞
 * 的假日子不算数。只清洗已有状态，不给旧档添格。 */
function _c448Clean(st) {
  if (!st || typeof st !== 'object' || Array.isArray(st)) return null;
  var today = _c448Day();
  var P = _c448Params;
  var hits = _c448JournalVerified();
  var entries = [];
  var intOf = function (v, lo, hi) {
    var n = _c448ReadNum(v, lo, hi);
    return n == null ? null : Math.round(n);
  };
  /* 当时暂缺的单量/评分/客单照实记暂缺（null），不写
   * 0 冒充真记；清洗允许 null，有数时照范围验。 */
  var snapOk = function (stores, orders, ratingTenths, ticketYuan) {
    return stores != null && stores >= 1 &&
      (orders == null || (orders >= 0 && orders <= 100000000)) &&
      (ratingTenths == null ||
        (ratingTenths >= 0 && ratingTenths <= 50)) &&
      (ticketYuan == null ||
        (ticketYuan >= 0 && ticketYuan <= 1000000));
  };
  var pushEntry = function (o) {
    var cost = _c448Cost(o.kind, o.storesBefore);
    entries.push({
      id: 'choice448-' + o.seqNo, docNo: o.docNo, kind: o.kind,
      kindName: _c448KindNames[o.kind],
      storesBefore: o.storesBefore,
      ordersBefore: o.ordersBefore,
      ratingBefore: o.ratingTenths == null ? null : o.ratingTenths / 10,
      ticketBefore: o.ticketYuan,
      baseYuan: cost.baseYuan, subYuan: cost.subYuan,
      totalYuan: cost.totalYuan,
      targetId: o.targetId,
      targetName: String(o.targetName || '').slice(0, 40),
      day: o.day, basis: String(o.basis || '').slice(0, 240),
      seqNo: o.seqNo, verified: false,
    });
  };
  (Array.isArray(st.entries) ? st.entries : []).forEach(function (o) {
    if (!_c448IsObj(o)) return;
    var kind = _c448KindId(o.kind);
    if (!kind) return;
    var stores = intOf(o.storesBefore, 0, 100000);
    var orders = intOf(o.ordersBefore, 0, 100000000);
    var rating = _c448ReadNum(o.ratingBefore, 0, 5);
    var ratingTenths = rating == null ? null : Math.round(rating * 10);
    var ticketYuan = intOf(o.ticketBefore, 0, 1000000);
    if (!snapOk(stores, orders, ratingTenths, ticketYuan)) return;
    var day = Math.round(_c448Num(o.day, 0, 100000, 0));
    if (!(day >= 1) || day > today) return;
    var cost = _c448Cost(kind, stores);
    if (Math.round(_c448Num(o.baseYuan, 0, 1e12, 0)) !== cost.baseYuan ||
        Math.round(_c448Num(o.subYuan, 0, 1e12, 0)) !== cost.subYuan ||
        Math.round(_c448Num(o.totalYuan, 0, 1e12, 0)) !== cost.totalYuan) return;
    var docNo = String(o.docNo || '');
    var m = new RegExp('^' + _c448DocPrefix[kind] + '-(\\d{8})-(\\d{3,9})$')
      .exec(docNo);
    if (!m || m[1] !== _c448Ymd(day) || !(+m[2] >= 1)) return;
    var targetId = String(o.targetId == null ? '' : o.targetId);
    if (!/^[\w-]{1,32}$/.test(targetId)) return;
    pushEntry({ kind: kind, docNo: docNo, day: day, seqNo: +m[2],
      targetId: targetId, targetName: o.targetName,
      storesBefore: stores, ordersBefore: orders,
      ratingTenths: ratingTenths, ticketYuan: ticketYuan, basis: o.basis });
  });
  /* entries 丢失但流水凭证还在时，照凭证重建记录，冷
   * 却与单号不因存档丢格失效重扣。店名照眼下名单补，
   * 补不到只说那家店。 */
  hits.forEach(function (h) {
    if (entries.some(function (e) { return e.docNo === h.docNo; })) return;
    if (h.refunded) return;
    if (!snapOk(h.stores, h.orders, h.ratingTenths, h.ticketYuan)) return;
    if (!(h.day >= 1) || h.day > today) return;
    var docM = new RegExp('^' + _c448DocPrefix[h.kind] +
      '-(\\d{8})-(\\d{3,9})$').exec(h.docNo);
    if (!docM || docM[1] !== _c448Ymd(h.day) || !(+docM[2] >= 1)) return;
    if (_c448Cost(h.kind, h.stores).totalYuan !== h.amountYuan) return;
    pushEntry({ kind: h.kind, docNo: h.docNo, day: h.day, seqNo: +docM[2],
      targetId: h.targetId, targetName: _c448StoreName(h.targetId),
      storesBefore: h.stores, ordersBefore: h.orders,
      ratingTenths: h.ratingTenths, ticketYuan: h.ticketYuan, basis: '' });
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
      h.ticketYuan === e.ticketBefore &&
      h.targetId === e.targetId;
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
    var st0 = _c448State();
    var mo = st0 && _c448IsObj(st0.money) ? st0.money : null;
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
  var seq = Math.round(_c448Num(st.seq, 0, 999999999, 0));
  hits.forEach(function (h) {
    var hs = +(String(h.docNo).match(/-(\d{3,9})$/) || [])[1];
    if (hs >= 1) seq = Math.max(seq, hs);
  });
  entries.forEach(function (e) { seq = Math.max(seq, e.seqNo); });
  return {
    v: 1, seq: seq,
    engagedDay: Math.min(today,
      Math.round(_c448Num(st.engagedDay, 0, 100000, 0))),
    entries: entries,
  };
}
function _c448Peek() {
  if (!_c448HasState()) return null;
  try { return _c448Clean(GAME.state.cross.choice448); }
  catch (e) { return null; }
}
function _c448Ensure() {
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return null;
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object' ||
      Array.isArray(GAME.state.cross)) {
    GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  if (!_c448HasState()) GAME.state.cross.choice448 = _c448Blank(_c448Day());
  var clean = _c448Peek();
  if (clean) GAME.state.cross.choice448 = clean;
  return clean;
}
function choice448Restore(saved) {
  if (arguments.length === 0) return _c448Peek();
  _c448Msg = ''; _c448Confirm = '';
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return null;
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object' ||
      Array.isArray(GAME.state.cross)) {
    GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  if (saved && typeof saved === 'object' && !Array.isArray(saved)) {
    GAME.state.cross.choice448 =
      _c448Clean(JSON.parse(JSON.stringify(saved)));
  } else {
    delete GAME.state.cross.choice448;
  }
  return _c448Peek();
}
function _c448StoreName(id) {
  var st = _c448State();
  var list = st && _c448IsObj(st.stores) && Array.isArray(st.stores.list)
    ? st.stores.list : null;
  if (list) {
    for (var i = 0; i < list.length; i++) {
      if (list[i] && String(list[i].id) === String(id) && list[i].name) {
        return String(list[i].name).slice(0, 40);
      }
    }
  }
  return '';
}

/* ---------- 读现账（只读，不落键、不替别家的账落键） ---------- */
function _c448Km(a, b) {
  var rad = Math.PI / 180;
  var dLat = (b.lat - a.lat) * rad, dLng = (b.lng - a.lng) * rad;
  var h = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(a.lat * rad) * Math.cos(b.lat * rad) *
    Math.sin(dLng / 2) * Math.sin(dLng / 2);
  return 6371 * 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
}
/* 节假日照日历认（国庆/春节/五一），星期照日子算 */
function _c448Holiday(day) {
  var dt = _c448DateObj(day);
  var m = dt.getMonth() + 1, d = dt.getDate();
  if (m === 10 && d <= 7) return '国庆假期';
  if ((m === 1 && d >= 28) || (m === 2 && d <= 4)) return '春节假期';
  if (m === 5 && d <= 5) return '五一假期';
  return '';
}
function _c448Facts() {
  var st = _c448State();
  var today = _c448Day();
  var f = { today: today, cashYuan: null,
    storesTotal: null, storesListed: null, storesOpen: null,
    ordersYesterday: null, ordersStores: 0,
    ratingAvg: null, ratingStores: 0, lowestRating: null,
    ticketYuan: null, ticketStores: 0,
    coordsStores: 0, nearestKm: null, nearestPair: null,
    queueTotal: null, queueStores: 0, busiestQueue: null,
    pressureTop: null, repurchasePct: null,
    weatherKnown: false, weatherDrag: null,
    holiday: _c448Holiday(today),
    weekday: '日一二三四五六'[_c448DateObj(today).getDay()] };
  var cash = st && _c448IsObj(st.money)
    ? _c448ReadNum(st.money.cash, -1000000000000, 1000000000000) : null;
  if (cash != null) f.cashYuan = Math.round(cash);
  var list = st && _c448IsObj(st.stores) && Array.isArray(st.stores.list)
    ? st.stores.list : null;
  if (list) {
    f.storesListed = 0; f.storesOpen = 0;
    var orders = 0, ratingSum = 0, revSum = 0, revOrders = 0, queue = 0;
    var coords = [];
    list.forEach(function (s) {
      if (!_c448IsObj(s) || s.id == null) return;
      f.storesListed++;
      var open = String(s.status || '') === '营业中';
      if (open) f.storesOpen++;
      var name = String(s.name || '').slice(0, 40) ||
        (String(s.city || '') ? String(s.city) + '的店' : '一家店');
      var o = _c448IsObj(s.lastDay)
        ? _c448ReadNum(s.lastDay.orders, 0, 1000000) : null;
      if (o != null && o > 0) { orders += Math.round(o); f.ordersStores++; }
      var rev = _c448IsObj(s.lastDay)
        ? _c448ReadNum(s.lastDay.revenue, 0, 100000000) : null;
      if (o != null && o > 0 && rev != null && rev > 0) {
        revSum += rev; revOrders += o; f.ticketStores++;
      }
      var r = _c448ReadNum(s.rating, 0, 5);
      if (r != null && r > 0) {
        ratingSum += r; f.ratingStores++;
        /* 干预目标只选营业中店：没开门的店评分再低也不派人去 */
        if (open && (!f.lowestRating || r < f.lowestRating.rating)) {
          f.lowestRating = { id: String(s.id), name: name, rating: r };
        }
      }
      var lat = _c448ReadNum(s.lat, -90, 90);
      var lng = _c448ReadNum(s.lng, -180, 180);
      if (lat != null && lng != null && (lat !== 0 || lng !== 0)) {
        coords.push({ name: name, lat: lat, lng: lng });
      }
      var q1 = _c448ReadNum(s.queue, 0, 100000);
      var q2 = _c448ReadNum(s.queueLen, 0, 100000);
      var q = Math.max(q1 == null ? -1 : q1, q2 == null ? -1 : q2);
      if (q >= 0) {
        queue += Math.round(q); f.queueStores++;
        if (!f.busiestQueue || q > f.busiestQueue.queue) {
          f.busiestQueue = { id: String(s.id), name: name,
            queue: Math.round(q) };
        }
      }
      var staff = _c448ReadNum(s.staff, 0, 100000);
      if (open && o != null && o > 0 && staff != null && staff > 0) {
        var per = o / staff;
        if (!f.pressureTop || per > f.pressureTop.perStaff) {
          f.pressureTop = { id: String(s.id), name: name,
            orders: Math.round(o), staff: Math.round(staff),
            perStaff: Math.round(per * 10) / 10 };
        }
      }
    });
    if (f.ordersStores) f.ordersYesterday = orders;
    if (f.ratingStores) {
      f.ratingAvg = Math.round(ratingSum / f.ratingStores * 10) / 10;
    }
    if (f.ticketStores && revOrders > 0) {
      f.ticketYuan = Math.round(revSum / revOrders);
    }
    f.coordsStores = coords.length;
    for (var i = 0; i < coords.length; i++) {
      for (var j = i + 1; j < coords.length; j++) {
        var km = _c448Km(coords[i], coords[j]);
        if (f.nearestKm == null || km < f.nearestKm) {
          f.nearestKm = Math.round(km * 10) / 10;
          f.nearestPair = coords[i].name + '与' + coords[j].name;
        }
      }
    }
    if (f.queueStores) f.queueTotal = queue;
    var total = _c448ReadNum(st.stores.total, 0, 1000000);
    if (total != null && total >= f.storesListed) {
      f.storesTotal = Math.round(total);
    }
  }
  /* 品牌偏好读配送账的外卖回头指数：它开局就是 41、
   * 靠差评好评推着走，不是实测复购率（fix431 口径），
   * 摆出来标清；读不到就明说暂缺，不读别处的死数。 */
  var rep = null;
  try {
    if (typeof GAME !== 'undefined' && GAME && GAME.sel &&
        typeof GAME.sel.delivRepurchase === 'function') {
      rep = _c448ReadNum(GAME.sel.delivRepurchase(), 0, 100);
    }
  } catch (e) { rep = null; }
  if (rep != null && rep > 0) f.repurchasePct = Math.round(rep * 10) / 10;
  /* 天气那本账在场才读：拖累还是帮衬，只说方向不报数 */
  try {
    if (typeof SIM !== 'undefined' && SIM &&
        typeof SIM.weatherFactor === 'function') {
      var wf = +SIM.weatherFactor(today);
      if (isFinite(wf) && wf >= 0.5 && wf <= 1.5) {
        f.weatherKnown = true;
        f.weatherDrag = wf < 0.97 ? 'drag' : wf > 1.03 ? 'help' : 'flat';
      }
    }
  } catch (e) {}
  return f;
}
function _c448Factors(f) {
  var out = [];
  var push = function (key, name, known, text, missing) {
    out.push({ key: key, name: name, known: !!known, text: text,
      missing: missing || '' });
  };
  if (f.ticketYuan != null) {
    push('price', '价格', true,
      '昨日客人平均每单花 ' + _c448Money(f.ticketYuan) + '（' +
      f.ticketStores + ' 家店报了昨日营收和单量）。' +
      (f.ticketYuan >= 80
        ? '这个价位客人进门前要掂量一下，味道和服务得对得起这张单。'
        : f.ticketYuan <= 35
          ? '价钱不贵，客人图个实惠顺路就来，量大才撑得起这张单。'
          : '价钱在中间，客人更看味道和顺不顺路。'));
  } else {
    push('price', '价格', false,
      '价格暂缺：各店昨日营收或单量还没报齐，客人平均每单花多少先看不清，不拿估的数糊弄。',
      '各店昨日营收与单量');
  }
  if (f.nearestKm != null) {
    push('distance', '距离', true,
      '有档案的店里 ' + f.coordsStores + ' 家在地图上找得到位置，最近的两家' +
      f.nearestPair + '相距约 ' + f.nearestKm + ' 公里。' +
      (f.nearestKm < 1
        ? '挨得这么近，两家店分的是同一片客人，客人挑近的、挑顺路的。'
        : '店与店拉得开，各守一片客人，客人图近就近进。') +
      '客人住在哪儿账上没记，到店多远先不编。');
  } else if (f.coordsStores === 1) {
    push('distance', '距离', false,
      '距离暂缺：只有 1 家店在地图上找得到位置，店与店相距多远、客人到店多远都先看不清。',
      '门店位置');
  } else {
    push('distance', '距离', false,
      '距离暂缺：门店位置还没对上，客人离店多远先看不清，不编距离。',
      '门店位置');
  }
  if (f.ratingAvg != null) {
    push('quality', '品质', true,
      '顾客评分均值 ' + f.ratingAvg + ' 分（' + f.ratingStores +
      ' 家店攒下了评分）' +
      (f.lowestRating
        ? '，营业中店里最低的是' + f.lowestRating.name + '，' +
          f.lowestRating.rating + ' 分。' +
          (f.lowestRating.rating < 4
            ? '那家店客人意见不少，路过的人看一眼评分就绕开了。'
            : '评分看着稳当，客人愿意为味道多走两步。')
        : '；营业中店还没攒下评分，最低的是哪家先看不清。'));
  } else {
    push('quality', '品质', false,
      '品质暂缺：各店还没攒下顾客评分，味道在客人心里排第几先看不清。',
      '顾客评分');
  }
  if (f.queueTotal != null) {
    push('wait', '等待', true,
      '眼下各店一共排着 ' + f.queueTotal + ' 单（' + f.queueStores +
      ' 家店报了排队），排得最长的是' + f.busiestQueue.name + '，' +
      f.busiestQueue.queue + ' 单。' +
      (f.busiestQueue.queue >= 10
        ? '等得久客人就转身去隔壁了，高峰那阵最伤客。'
        : '眼下等得不算久，客人还愿意站着等出餐。'));
  } else if (f.pressureTop) {
    push('wait', '等待', false,
      '等待暂缺：各店眼下排多少单还没记上来。旁证是昨日单量压得最重的是' +
      f.pressureTop.name + '，昨日 ' + f.pressureTop.orders + ' 单、编制 ' +
      f.pressureTop.staff + ' 人，平均每人摊约 ' +
      f.pressureTop.perStaff + ' 单，那家店高峰多半要排队。',
      '各店排队单量');
  } else {
    push('wait', '等待', false,
      '等待暂缺：各店排队和昨日单量都还没报上来，客人要等多久先看不清。',
      '各店排队单量');
  }
  if (f.repurchasePct != null) {
    push('brand', '品牌偏好', true,
      '外卖回头指数 ' + f.repurchasePct + '%（开局 41 · 不是实测）；' +
      '实测买过又回来买的客人占多少暂缺，这个指数只作旁证，' +
      '客人认不认这个牌子还得看评分和回头客的真账。');
  } else {
    push('brand', '品牌偏好', false,
      '品牌偏好暂缺：外卖回头指数还没对上，客人认不认这个牌子先看不清，不编占比。',
      '外卖回头指数');
  }
  var dayTxt = '今天周' + f.weekday +
    (f.holiday ? '，正赶上' + f.holiday + '，出门吃饭的人多' :
      (f.weekday === '六' || f.weekday === '日'
        ? '，周末出门吃饭的人多' : '，是平常工作日，午市靠周边上班的人'));
  if (f.weatherKnown) {
    push('weather', '天气节假日', true,
      dayTxt + '。' +
      (f.weatherDrag === 'drag'
        ? '今天天气拖累出门，客人更挑近的店，外卖会多一些。'
        : f.weatherDrag === 'help'
          ? '今天天气帮衬出门，客人愿意多走两步挑想吃的店。'
          : '今天天气不拖不帮，客人照常挑店。'));
  } else {
    push('weather', '天气节假日', false,
      dayTxt + '。天气暂缺：天气那本账还没对上，今天出门吃饭的人受不受天气影响先看不清。',
      '天气');
  }
  return out;
}
function _c448Step(kind, today, cash, f, st) {
  var stores = f.storesListed || 0;
  var cost = _c448Cost(kind, stores);
  var last = st && st.entries.length ? st.entries[0] : null;
  var nextDay = last ? last.day + _c448Params.coolDays : 0;
  var target = kind === 'taste' ? f.lowestRating : f.pressureTop;
  var why = '';
  if (!stores) {
    why = '门店名单暂缺，客人挑哪家店先看不清，不花这笔钱';
  } else if (kind === 'taste' && !f.lowestRating) {
    why = '营业中门店的顾客评分暂缺，评分最低的营业中店先认不出，等评分攒下来再办这件事';
  } else if (kind === 'help' && !f.pressureTop) {
    why = '营业中门店昨日单量或编制暂缺，单量压得最重的营业中店先认不出，先把数报齐再办这件事';
  } else if (!/^[\w-]{1,32}$/.test(target.id)) {
    why = '要去的那家店编号对不上，先把门店名单对清楚再办这件事';
  } else if (cash == null) {
    why = '公司现金的账还没对上，够不够付先看不了';
  } else if (cash < cost.totalYuan) {
    why = '公司现金眼下 ' + _c448Money(cash) + '，不够付这一回的 ' +
      _c448Money(cost.totalYuan);
  } else if (today < nextDay) {
    why = '上回' + _c448Date(last.day) + '刚办过' + last.kindName +
      '（单号 ' + last.docNo + '），' + _c448Date(nextDay) +
      '之后再办下一件';
  }
  return { kind: kind, kindName: _c448KindNames[kind],
    targetId: target ? target.id : '',
    targetName: target ? target.name : '',
    can: !why, why: why || (kind === 'taste'
      ? f.lowestRating.name + '评分 ' + f.lowestRating.rating +
        ' 分是各店最低，请人去逐道试吃、把口改过来'
      : f.pressureTop.name + '昨日 ' + f.pressureTop.orders +
        ' 单压在编制 ' + f.pressureTop.staff +
        ' 人身上最重，加派高峰帮手两周，别让客人等不及走掉'),
    baseYuan: cost.baseYuan, subYuan: cost.subYuan,
    totalYuan: cost.totalYuan, nextDay: nextDay || null,
    nextTxt: nextDay ? _c448Date(nextDay) : '' };
}
function _c448EntryView(e, f, today) {
  var due = today >= e.day + _c448Params.coolDays;
  var nowTxt = (f.storesListed != null
      ? '眼下有档案的门店 ' + f.storesListed + ' 家' : '眼下门店名单暂缺') +
    (f.ordersYesterday != null ? '、昨日 ' + f.ordersYesterday + ' 单' : '、昨日单量暂缺') +
    (f.ratingAvg != null ? '、评分 ' + f.ratingAvg + ' 分' : '、评分暂缺') +
    (f.ticketYuan != null
      ? '、客人平均每单花 ' + _c448Money(f.ticketYuan)
      : '、客单暂缺') +
    (f.repurchasePct != null
      ? '、外卖回头指数 ' + f.repurchasePct + '%（开局 41 · 不是实测）'
      : '、外卖回头指数暂缺');
  var text = _c448Date(e.day) + '办了' + e.kindName + '（单号 ' +
    e.docNo + '），花了 ' + _c448Money(e.totalYuan) + '，去的是' +
    (e.targetName || '那家店') + '；当时有档案的门店 ' +
    e.storesBefore + ' 家、' +
    (e.ordersBefore == null ? '昨日单量暂缺'
      : '昨日 ' + e.ordersBefore + ' 单') + '、' +
    (e.ratingBefore == null ? '评分暂缺'
      : '评分 ' + e.ratingBefore + ' 分') + '、' +
    (e.ticketBefore == null ? '客单暂缺'
      : '客人平均每单花 ' + _c448Money(e.ticketBefore)) +
    '。' + nowTxt + '。' + (due
      ? '两头只摆对照，单量评分多了少了有天气、商圈人流这些缘故，不都算到这一笔头上。'
      : _c448Date(e.day + _c448Params.coolDays) + '回看当时与眼下对照。');
  return { docNo: e.docNo, kind: e.kind, kindName: e.kindName,
    targetId: e.targetId, targetName: e.targetName,
    day: e.day, dateTxt: _c448Date(e.day), totalYuan: e.totalYuan,
    storesBefore: e.storesBefore,
    ordersBefore: e.ordersBefore,
    ratingBefore: e.ratingBefore,
    ticketBefore: e.ticketBefore, due: due, text: text };
}
function _c448Review(st, f, today) {
  var history = st ? st.entries.map(function (e) {
    return _c448EntryView(e, f, today);
  }) : [];
  var bucket = function (fromDay, toDay) {
    var rows = history.filter(function (e) {
      return e.day > fromDay && e.day <= toDay;
    });
    return { count: rows.length,
      totalYuan: rows.reduce(function (n, e) { return n + e.totalYuan; }, 0) };
  };
  var recent = bucket(today - _c448Params.windowDays, today);
  var earlier = bucket(today - _c448Params.windowDays * 2,
    today - _c448Params.windowDays);
  var text = history.length
    ? '近一个月办过 ' + recent.count + ' 件事、花了 ' +
      _c448Money(recent.totalYuan) + '；再往前一个月办过 ' +
      earlier.count + ' 件事、花了 ' + _c448Money(earlier.totalYuan) +
      '。回看只摆当时与眼下对照，不都算到哪一笔头上。'
    : '还没为客人挑店这件事花过钱；看完六样，再亲手办一件，一个月后回看。';
  return { history: history, recent: recent, earlier: earlier, text: text };
}
function choice448View() {
  var today = _c448Day();
  var cash = _c448Cash();
  var st = _c448Peek();
  var f = _c448Facts();
  var factors = _c448Factors(f);
  var missing = [];
  factors.forEach(function (x) {
    if (x.missing) {
      missing.push(x.name + '那头：' + x.missing + '暂缺，卡上明说了，不编数。');
    }
  });
  if (f.storesTotal != null && f.storesListed != null &&
      f.storesTotal > f.storesListed) {
    missing.push('全国 ' + f.storesTotal + ' 家门店里有档案的 ' +
      f.storesListed + ' 家，其余 ' + (f.storesTotal - f.storesListed) +
      ' 家客人怎么挑暂缺，不硬算进来。');
  }
  if (cash == null) {
    missing.push('公司现金的账还没对上，办一件事要花多少、够不够付先看不了。');
  }
  var review = _c448Review(st, f, today);
  var known = factors.filter(function (x) { return x.known; }).length;
  var text = '客人为什么选这家店，' + _c448Date(today) + '，周' +
    f.weekday + (f.holiday ? '，' + f.holiday : '') + '。' +
    (f.storesTotal != null
      ? '全国 ' + f.storesTotal + ' 家门店' : '门店数暂缺') +
    (f.storesListed != null
      ? '，有档案的 ' + f.storesListed + ' 家（营业中 ' +
        f.storesOpen + ' 家）' : '') +
    (f.ordersYesterday != null
      ? '，昨日 ' + f.ordersYesterday + ' 单' : '，昨日单量暂缺') +
    (f.cashYuan != null
      ? '，账上现金 ' + _c448Money(f.cashYuan) : '，账上现金暂缺') +
    '。客人挑店掂量的六样里，眼下 ' + known + ' 样看得清、' +
    (6 - known) + ' 样暂缺明说。';
  return {
    day: today, dateTxt: _c448Date(today),
    cashYuan: cash, facts: f, factors: factors,
    steps: { taste: _c448Step('taste', today, cash, f, st),
      help: _c448Step('help', today, cash, f, st) },
    history: review.history, review: review,
    missing: missing, text: text,
  };
}

function _c448Gate(fee, opts, what) {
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
      _c448Money(fee) + '，没确认之前一分钱不动。',
  };
}
function _c448GateRollback(opts) {
  try {
    if (typeof governanceMajorGateRollback === 'function') {
      governanceMajorGateRollback(opts);
    }
  } catch (e) {}
}
function _c448GateCommit(opts) {
  try {
    if (typeof governanceMajorGateCommit === 'function') {
      governanceMajorGateCommit(opts);
    }
  } catch (e) {}
}
/* 公司现金一处出钱：本卡办事费只从这里走，misc 科
 * 目、挂本卡编号。付不出去整笔不动。 */
function _c448PayCompany(total, why) {
  try {
    return !!(typeof GAME !== 'undefined' && GAME.mut && GAME.mut.money &&
      typeof GAME.mut.money.spend === 'function' &&
      GAME.mut.money.spend(total, why,
        { acct: 'misc', bizRef: { type: 'choice448', id: 'hq' },
          memo: why }));
  } catch (e) { return false; }
}
function _c448RefundCompany(total, docNo) {
  try {
    var why = '办事费退回（单号 ' + docNo + '）';
    return !!(typeof GAME !== 'undefined' && GAME.mut && GAME.mut.money &&
      typeof GAME.mut.money.earn === 'function' &&
      GAME.mut.money.earn(total, why,
        { acct: 'misc', bizRef: { type: 'choice448', id: 'hq' },
          memo: why }));
  } catch (e) { return false; }
}
function _c448RecordAlive(docNo) {
  var st = _c448Peek();
  return !!(st && Array.isArray(st.entries) &&
    st.entries.some(function (e) { return e.docNo === docNo; }));
}
/* 当时账面的样子：暂缺保留 null，不写 0 冒充真记 */
function _c448Snap(f) {
  return {
    stores: f.storesListed == null ? null : f.storesListed,
    orders: f.ordersYesterday == null ? null : f.ordersYesterday,
    ratingTenths: f.ratingAvg != null ? Math.round(f.ratingAvg * 10) : null,
    ticketYuan: f.ticketYuan == null ? null : f.ticketYuan,
  };
}

/* ---------- 老板亲手办一件事：试吃改口 / 加派帮手（两步确认） ---------- */
function choice448Help(kindName, confirmed, opts) {
  opts = (opts && typeof opts === 'object' && !Array.isArray(opts)) ? opts : {};
  var kind = _c448KindId(kindName);
  if (!kind) {
    return _c448Reject('kind',
      '没认出办哪件事，先选请评分最低的店逐道试吃改口还是给昨日单量压得最重的店加派高峰帮手两周再办，钱一分没动。');
  }
  var today = _c448Day();
  var view = choice448View();
  var step = view.steps[kind];
  if (!step.can) {
    return _c448Reject('help',
      '这一回先办不了：' + step.why + '，钱一分没动。',
      { kind: kind, totalYuan: step.totalYuan });
  }
  var f = view.facts;
  var snap = _c448Snap(f);
  var confirmKey = kind + ':' + step.totalYuan + ':' + today + ':' +
    step.targetId + ':' +
    snap.stores + ':' + snap.orders + ':' + snap.ratingTenths + ':' +
    snap.ticketYuan + ':' + view.cashYuan;
  var askedKey = _c448Confirm;
  var yesKey = typeof confirmed === 'string' ? confirmed
    : confirmed === true ? askedKey : '';
  if (!yesKey || !askedKey) {
    _c448Confirm = confirmKey;
    return _c448Reject('confirm',
      '真要办这件事吗？' + step.kindName + '，去的是' + step.targetName +
      '。' + step.why + '。办事底钱 ' +
      _c448Money(step.baseYuan) + '、跑动花费 ' +
      _c448Money(step.subYuan) + '，一共 ' +
      _c448Money(step.totalYuan) +
      '，钱从公司现金出。这一笔只记你亲手办过这件事和当时账面的样子，' +
      '不改门店经营账，同一笔钱不算两遍。' +
      '一个月后回看当时与眼下对照。想好了再确认，什么都还没变。',
      { needConfirm: true, kind: kind,
        confirmed: confirmKey, confirmKey: confirmKey,
        totalYuan: step.totalYuan });
  }
  if (yesKey !== askedKey || yesKey !== confirmKey) {
    var askedYuan = +String(askedKey).split(':')[1];
    _c448Confirm = confirmKey;
    return _c448Reject('confirm',
      '这一回和刚才问你时对不上了：刚才一共 ' +
      _c448Money(isFinite(askedYuan) ? askedYuan : 0) + '，眼下一共 ' +
      _c448Money(step.totalYuan) +
      '，日子或账面的样子也可能变了，钱一分没动。照眼下再确认一遍，确认了才办。',
      { needConfirm: true, kind: kind,
        confirmed: confirmKey, confirmKey: confirmKey,
        askedYuan: isFinite(askedYuan) ? askedYuan : null,
        totalYuan: step.totalYuan });
  }
  var gateOpts = {
    confirm: true, founderConfirmed: opts.founderConfirmed === true,
  };
  var gate = _c448Gate(step.totalYuan, gateOpts, '这一件事');
  if (gate) { _c448Msg = gate.msg; return gate; }
  var hadKey = _c448HasState();
  var st = _c448Ensure();
  var undoKey = function () {
    if (!hadKey) {
      try { delete GAME.state.cross.choice448; } catch (e) {}
    }
  };
  if (!st) {
    _c448GateRollback(gateOpts);
    return _c448Reject('state', '眼下记不下这一笔，过会儿再试，钱一分没动。');
  }
  var fresh = choice448View();
  var freshStep = fresh.steps[kind];
  var freshSnap = _c448Snap(fresh.facts);
  if (!freshStep.can || freshStep.totalYuan !== step.totalYuan ||
      freshSnap.stores !== snap.stores ||
      freshSnap.orders !== snap.orders ||
      freshSnap.ratingTenths !== snap.ratingTenths ||
      freshSnap.ticketYuan !== snap.ticketYuan ||
      freshStep.targetId !== step.targetId ||
      fresh.cashYuan !== view.cashYuan) {
    undoKey();
    _c448GateRollback(gateOpts);
    return _c448Reject('help',
      '眼下的账面和刚才对不上，先不办，钱一分没动。', { kind: kind });
  }
  st = _c448Ensure() || st;
  var seq = _c448NextSeq(st);
  var docNo = _c448DocPrefix[kind] + '-' + _c448Ymd(today) + '-' +
    String(seq).padStart(3, '0');
  var basis = '有档案的门店 ' + snap.stores + ' 家、' +
    (snap.orders == null ? '昨日单量暂缺'
      : '昨日 ' + snap.orders + ' 单') + '、' +
    (snap.ratingTenths == null ? '评分暂缺'
      : '评分 ' + (snap.ratingTenths / 10) + ' 分') + '、' +
    (snap.ticketYuan == null ? '客单暂缺'
      : '客人平均每单花 ' + _c448Money(snap.ticketYuan)) +
    '；亲手办' + step.kindName + '，去的是' + step.targetName +
    '，底钱 ' + _c448Money(step.baseYuan) + '、跑动花费 ' +
    _c448Money(step.subYuan) + '，钱从公司现金出，不改门店经营账。';
  var why = step.kindName + ' 门店' + snap.stores +
    '家 单量' + (snap.orders == null ? '暂缺' : snap.orders) +
    ' 评分' + (snap.ratingTenths == null ? '暂缺' : snap.ratingTenths) +
    ' 客单' + (snap.ticketYuan == null ? '暂缺' : snap.ticketYuan) +
    ' 去店' + step.targetId + '（单号 ' + docNo + '）';
  if (!_c448PayCompany(step.totalYuan, why)) {
    undoKey();
    _c448GateRollback(gateOpts);
    return _c448Reject('settle',
      '这一回的钱没能付出去，事没办成，钱一分没动，稍后再试。',
      { kind: kind });
  }
  st.seq = Math.max(Math.min(st.seq || 0, 999999999), seq);
  st.entries.unshift({
    id: 'choice448-' + seq, docNo: docNo, kind: kind,
    kindName: step.kindName, targetId: step.targetId,
    targetName: step.targetName,
    storesBefore: snap.stores,
    ordersBefore: snap.orders,
    ratingBefore: snap.ratingTenths == null ? null
      : snap.ratingTenths / 10,
    ticketBefore: snap.ticketYuan,
    baseYuan: step.baseYuan, subYuan: step.subYuan,
    totalYuan: step.totalYuan,
    day: today, basis: basis, seqNo: seq, verified: true,
  });
  var cleaned = _c448Peek();
  if (cleaned) GAME.state.cross.choice448 = cleaned;
  if (!_c448RecordAlive(docNo)) {
    var refunded = _c448RefundCompany(step.totalYuan, docNo);
    _c448GateRollback(gateOpts);
    undoKey();
    _c448Confirm = '';
    return _c448Reject('settle',
      refunded
        ? '这一回的账没能记稳，办事费已退回公司现金，先不办，稍后再试。'
        : '这一回的账没能记稳，办事费退回也失败了，先别重复办，核对公司现金流水（单号 ' + docNo + '）再说。',
      { kind: kind });
  }
  _c448GateCommit(gateOpts);
  _c448Confirm = '';
  _c448Msg = '✓ ' + _c448Date(today) + '，办了' + step.kindName +
    '，去的是' + step.targetName +
    '（单号 ' + docNo + '），花了 ' + _c448Money(step.totalYuan) +
    '（底钱 ' + _c448Money(step.baseYuan) + '、跑动花费 ' +
    _c448Money(step.subYuan) + '）；' +
    (snap.orders == null ? '当时昨日单量暂缺'
      : '当时昨日 ' + snap.orders + ' 单') + '、' +
    (snap.ratingTenths == null ? '评分暂缺'
      : '评分 ' + (snap.ratingTenths / 10) + ' 分') + '，' +
    _c448Date(today + _c448Params.coolDays) +
    '回看当时与眼下对照。两件事合算隔三十天再办下一件。';
  return {
    ok: true, docNo: docNo, kind: kind, kindName: step.kindName,
    targetId: step.targetId, targetName: step.targetName,
    storesBefore: snap.stores,
    ordersBefore: snap.orders,
    ratingBefore: snap.ratingTenths == null ? null
      : snap.ratingTenths / 10,
    ticketBefore: snap.ticketYuan,
    baseYuan: step.baseYuan, subYuan: step.subYuan,
    totalYuan: step.totalYuan,
    dateTxt: _c448Date(today), basis: basis, msg: _c448Msg,
  };
}
function choice448Act(act, arg, confirmed) {
  var kind = _c448KindId(act);
  if (kind) {
    return choice448Help(kind,
      confirmed === true || typeof confirmed === 'string'
        ? confirmed : false,
      { founderConfirmed: !!(arg && typeof arg === 'object' &&
          arg.founderConfirmed === true) });
  }
  return { ok: false, reason: 'act', msg: '这件事先不做，慢慢看客人怎么挑店。' };
}

/* ---------- 卡片：客人为什么选这家店（只看不落键） ---------- */
function _c448BtnStyle(disabled, active) {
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
function _c448HeadStyle() {
  return 'margin-top:10px;font-weight:700;color:#E8C87E;overflow-wrap:anywhere';
}
function _c448SubStyle() {
  return 'opacity:.82;font-size:12px;color:#D8E2DC;overflow-wrap:anywhere';
}
function choice448CardHTML() {
  var view = choice448View();
  var html = '<div class="choice448-card" style="' +
    'box-sizing:border-box;min-width:0;overflow-wrap:anywhere;' +
    'background:linear-gradient(165deg,rgba(20,36,44,.92),' +
    'rgba(24,42,50,.88) 58%,rgba(18,32,40,.92));' +
    'backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);' +
    'border:1px solid rgba(216,178,106,.45);' +
    'border-left:4px solid #C99A3C;border-radius:16px;' +
    'padding:12px;color:#F3EAD8">';
  html += '<div style="font-weight:700;font-size:15px">客人为什么选这家店</div>';
  html += '<div style="' + _c448SubStyle() + '">' +
    '客人进门前掂量的六样摆在桌上，哪样帮衬、哪样拖后腿，一眼看清。' +
    '</div>';
  if (_c448Msg) {
    html += '<div role="status" style="margin:6px 0;overflow-wrap:anywhere">' +
      _c448Esc(_c448Msg) + '</div>';
  }
  html += '<div style="margin:6px 0;overflow-wrap:anywhere">' +
    _c448Esc(view.text) + '</div>';
  html += '<div style="' + _c448HeadStyle() + '">● 客人掂量的六样</div>';
  view.factors.forEach(function (x) {
    html += '<div style="box-sizing:border-box;min-width:0;padding:5px 0;' +
      'border-top:1px solid rgba(216,178,106,.28)">';
    html += '<div style="font-weight:700;overflow-wrap:anywhere">' +
      _c448Esc(x.name) +
      ' <span style="' + _c448SubStyle() + '">' +
      (x.known ? '看得清' : '暂缺明说') + '</span></div>';
    html += '<div style="padding:2px 0;overflow-wrap:anywhere">' +
      _c448Esc(x.text) + '</div>';
    html += '</div>';
  });
  view.missing.forEach(function (m) {
    html += '<div style="' + _c448SubStyle() + ';padding:2px 0">' +
      _c448Esc(m) + '</div>';
  });
  html += '<div style="' + _c448HeadStyle() + '">¥ 老板亲手办一件事</div>';
  html += '<div style="margin:4px 0;overflow-wrap:anywhere">' +
    '钱从公司现金出；这一笔只记办的事与当时账面的样子，不改门店经营账，一个月后回看对照。' +
    '</div>';
  _c448Kinds.forEach(function (kind) {
    var step = view.steps[kind];
    var confirming = _c448Confirm.indexOf(kind + ':') === 0;
    html += '<div style="display:flex;flex-wrap:wrap;min-width:0">';
    if (confirming) {
      html += '<span style="flex:1 1 220px;min-width:0;margin:4px 0;' +
        'overflow-wrap:anywhere">真要办这件事吗？' + step.kindName +
        '，一共 ' + _c448Money(step.totalYuan) + '，钱从公司现金出。</span>';
      html += '<button type="button" data-c448-act="yes|' + kind +
        '" style="' + _c448BtnStyle(false, true) + '">¥ 就这样办</button>';
      html += '<button type="button" data-c448-act="no" style="' +
        _c448BtnStyle(false, false) + '">✦ 再想想</button>';
    } else {
      html += '<button type="button" data-c448-act="ask|' + kind + '"' +
        (step.can ? '' : ' disabled') + ' style="' +
        _c448BtnStyle(!step.can, false) + '">¥ ' + step.kindName +
        ' · ' + _c448Money(step.totalYuan) + '</button>';
    }
    html += '</div>';
    html += '<div style="' + _c448SubStyle() + ';padding:2px 0">' +
      step.kindName + '，底钱 ' + _c448Money(step.baseYuan) +
      '、跑动花费 ' + _c448Money(step.subYuan) + '；' +
      _c448Esc(step.why) + '。</div>';
  });
  html += '<div style="' + _c448HeadStyle() + '">☰ 一个月回看</div>';
  html += '<div style="margin:4px 0;overflow-wrap:anywhere">' +
    _c448Esc(view.review.text) + '</div>';
  if (view.history.length > 6) {
    html += '<div style="' + _c448SubStyle() + ';padding:2px 0">' +
      '一共办过 ' + view.history.length + ' 件事，先摆最近 6 件，还有 ' +
      (view.history.length - 6) + ' 件更早的没摆出来。' + '</div>';
  }
  view.history.slice(0, 6).forEach(function (e) {
    html += '<div style="' + _c448SubStyle() + ';padding:2px 0">' +
      _c448Esc(e.text) + '</div>';
  });
  html += '</div>';
  return html;
}
function choice448Bind(root, rerender) {
  if (!root || !root.querySelectorAll) return;
  var done = function (m) {
    _c448Msg = m || '';
    if (typeof rerender === 'function') rerender();
    else if (root) { root.innerHTML = choice448CardHTML(); choice448Bind(root); }
  };
  root.querySelectorAll('[data-c448-act]').forEach(function (b) {
    if (b._c448Bound) return; /* 同一按钮绑两次会点一次办两遍 */
    b._c448Bound = true;
    b.addEventListener('click', function () {
      var act = String(b.getAttribute('data-c448-act') || '');
      var parts = act.split('|');
      var r = null;
      if (parts[0] === 'ask') {
        r = choice448Help(parts[1]);
        if (!r || !r.needConfirm) _c448Confirm = '';
      } else if (parts[0] === 'yes') {
        r = choice448Help(parts[1], _c448Confirm,
          { founderConfirmed: true });
        if (!r || !r.needConfirm) _c448Confirm = '';
      } else if (act === 'no') {
        _c448Confirm = '';
        done('先不办，钱还留在公司现金里，六样先记着。');
        return;
      }
      done(r && r.msg);
    });
  });
}
function choice448Mount(el, rerender) {
  if (!el || typeof document === 'undefined' || !document.createElement) return false;
  var card = document.createElement('div');
  card.className = 'miniCard glass';
  card.style.marginBottom = '12px';
  card.innerHTML = '<h4>客人为什么选这家店</h4><div id="choice448CardBox"></div>';
  el.appendChild(card);
  var box = card.querySelector ? card.querySelector('#choice448CardBox') : null;
  if (!box) return false;
  var draw = function () {
    box.innerHTML = choice448CardHTML();
    choice448Bind(box, typeof rerender === 'function' ? rerender : draw);
  };
  draw();
  return true;
}
/* ================= 客人为什么选这家店结束 v4.48 ================= */
