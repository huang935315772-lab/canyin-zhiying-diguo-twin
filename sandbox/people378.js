/* ================= 人手不够怎么传到账上（sandbox/people378.js）v3.78 =================
 * 跨系统完整链一步：把一家店人手不够这件事，从缺岗一路
 * 摆到账上——当班缺几人、缺在哪一岗，排班怎么排，出餐
 * 要等多久，差评里多少是气等太久，评分与复购、到店客
 * 流眼下多少，日营收与本月利润拆开各是多少，店长、员
 * 工、客人、总部人事四方各站在哪一环，一张卡看清；老
 * 板亲手给这家店加一班临时人手、或安排店长带教，钱真
 * 从公司现金出、留单号凭证；一周后回看当时与眼下对照。
 *   ① 链条只读现账：店员、座位、业态、店长、评分、日
 *      营收读门店名单；五岗应到/当班/缺口与排班档守卫
 *      读班组那张卡的现算（storeCrew344View），出餐等
 *      待与后厨压单守卫读厨房那张卡（kitchen331View），
 *      差评条数、占比、主因与评分守卫读评价那张卡
 *      （orderReview336View），本月营收与利润拆解守卫
 *      读成本那张卡（cost354StoreView，只认挂店号的流
 *      水逐分对平的那一份）；到店客流与等位走掉读这两
 *      天记下的客流账；复购读外卖账的现成读数并明说
 *      是全公司的、不是这一家店的。哪一环读不到就明说
 *      暂缺，不拿寻常数、估算数冒充，也不替别家的账
 *      落键（绝不调会补种子的入口）。这家店最近走了几
 *      个人没有单店离职账，明说暂缺、不编离职数，只报
 *      近一个月流水里认到的离职替补花费（认不到就说没
 *      认到，不等于没人走）。同店同日各环对照摆，不把
 *      等待、差评、营收的变化全算到缺人头上。
 *   ② 亲手干预两件，选一件办：加一班临时人手（照当班
 *      缺口请人、最多四人，调度底钱加每人一班工钱），
 *      或安排店长带教（照缺口带人、最多三人，安排底钱
 *      加每人带教补贴）。先问一句、确认了才真办。钱只
 *      从公司现金一处出（labor 科目、挂这家店店号，与
 *      人力账、单店成本同账），单号凭证留一笔。效果只
 *      记在这一笔记录里：办时缺几人、出餐等多久、差评
 *      占多少、评分、到店客流、日营收各是多少，往后回
 *      看与眼下对照。不造任何好处：不添来客、不记营
 *      收、不改评分与复购、不改店员总数与排班，临时人
 *      手顶一班就走、带教不涨能力分，同一份好处不在两
 *      处算；没被选中的店一分一毫不动。
 *   ③ 防重复花钱：同一家店隔七天再办下一回（两件合算
 *      冷却）；借调支援、替班班组、临时帮厨已经办着，
 *      或这几天刚加过临时班，就不再另请临时人手，同一
 *      批人不补两遍。缺口太小、生意太淡、营收或班组账
 *      暂缺、现金不够、店没营业，整笔不动并明说为什么。
 *      大额另过既有重大事项核对，没确认之前一分钱不动。
 *   ④ 一周回看只读现账：每笔记录办时各环读数对眼下同
 *      一家店各环读数，满没满一周、哪天回看摆明；近一
 *      周与再往前一周办过几回、共花多少对照。只看变
 *      化、不把变化都算到这一笔头上。不另记一份账。
 * 状态挂 GAME.state.cross.people378（随全量克隆进存档，
 * 格式仍为 1），懒种子：只看卡、看链条、选店都不落键，
 * 第一次真确认干预才落键；旧档没有这一格照常打开，开
 * 局零变化。读档清洗只认白名单字段：记录须种类对、店号
 * 样子对、请人人数照缺口重算对平、底钱与工钱照规矩重
 * 算对平、单号样子对且单号里的日子与记录日子对得上、
 * 日子不在往后，重复单号只留一笔；先按日子新旧排好再
 * 留最近六十笔，公司流水里对得上凭证的先留，假记录挤
 * 不掉真记录；同一家店挨得比七天还近的后到记录不留；
 * 每店上回日子与次数一律由留下的记录现算，单独塞进来
 * 的假日子不算数、堵不了真干预。文案只写游戏世界里的
 * 事，日期一律年月日，按钮不小于 44px、带字带形，深玻
 * 璃面板浮在城市之上；行与按钮都能折行、不写死不换
 * 行，窄处也不重叠不裁切。
 * 集成（集成组）：
 *   - 拼版清单加本文件一块，并同步 twin 仓库 sandbox/
 *     镜像再拼版；排在 store-crew-ops.js、kitchen-queue-
 *     ops.js、order-review-ops.js、cost354.js 之后（四
 *     张卡与门店名单都守卫读取，未拼入也不报错：读不到
 *     明说暂缺，干预会被婉拒、零副作用）。区块头尾标
 *     记见文件首尾两行；加块时同步把前一区块的 end 改
 *     成本文件区块头，本文件区块 end 写后一区块头；
 *   - 挂载：总部总览 hq.js 里加独立容器 people378Box，
 *     再 people378Mount(容器) 一行（第二个参数可给整页
 *     重画回调，不给则卡内自重画）；或 people378CardHTML()
 *     摆卡 + people378Bind(root, rerender) 绑按钮；
 *   - 读档后调 people378Restore(存档里的 cross.people378，
 *     旧档传 undefined 清残留），与 delivery376Restore
 *     同处调用，save.js 照同法加一行 people378（函数不
 *     在场时走 _saveForceSubkey 兜底）。只读看现状调
 *     people378View()（可传店 id 选店）。动作入口：
 *     people378Help(店id, 'shift'|'mentor') 先问一句、
 *     people378Help(店id, 种类, true) 确认真办，或统一
 *     走 people378Act('shift'|'mentor', 店id, confirmed)。
 * 函数名查重：people378 / _ppl378 前缀在 sandbox 内无
 * 重名（2026-12-17 grep 核过，node_modules 除外）。 */
var _ppl378Params = {
  coolDays: 7,            /* 同一家店隔这么久再办下一回 */
  windowDays: 7,          /* 回看对照：近一周对再往前一周 */
  entryCap: 60,           /* 干预记录留最近这么多笔 */
  minGap: 2,              /* 当班缺口少于这么多人不值得专门花钱 */
  idleRevenue: 1500,      /* 日营收低于这条线算生意淡，先别花这笔钱 */
  shift: { handsCap: 4, baseYuan: 400, perYuan: 300 },
  mentor: { handsCap: 3, baseYuan: 300, perYuan: 200 },
  topRows: 8,             /* 卡上摆缺口最大的这么多家店 */
};
var _ppl378Kinds = ['shift', 'mentor'];
var _ppl378KindNames = { shift: '加一班临时人手', mentor: '安排店长带教' };
var _ppl378SelId = '';    /* 卡上点选的店，只存页面变量 */
var _ppl378Msg = '';
var _ppl378Confirm = '';  /* 先问一句时记下种类与店，只记在眼前 */

/* ---------- 小工具 ---------- */
function _ppl378Esc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
  });
}
function _ppl378Num(v, lo, hi, dft) {
  var n = +v;
  if (!isFinite(n)) return dft;
  return Math.max(lo, Math.min(hi, n));
}
function _ppl378Round1(n) { return Math.round((+n || 0) * 10) / 10; }
function _ppl378Day() {
  try {
    var d = +GAME.state.time.day;
    if (isFinite(d) && d >= 1 && d <= 100000) return Math.floor(d);
  } catch (e) {}
  try { return (typeof gDay !== 'undefined' && isFinite(+gDay)) ? Math.floor(+gDay) : 214; }
  catch (e) { return 214; }
}
/* 日历锚点：第 1 天 = 2026年5月4日（store.js 唯一来源） */
function _ppl378Date(day) {
  try { if (typeof fmtDate === 'function') return fmtDate(day); } catch (e) {}
  var dt = new Date(2026, 4, 4 + (Math.floor(day) - 1));
  return dt.getFullYear() + '年' + (dt.getMonth() + 1) + '月' + dt.getDate() + '日';
}
function _ppl378Ymd(day) {
  var dt = new Date(2026, 4, 4 + (Math.floor(day) - 1));
  try { if (typeof gameDate === 'function') dt = gameDate(day); } catch (e) {}
  return dt.getFullYear() + String(dt.getMonth() + 1).padStart(2, '0') +
    String(dt.getDate()).padStart(2, '0');
}
function _ppl378Money(yuan) {
  var n = Math.round(+yuan || 0);
  return (n < 0 ? '-¥' : '¥') + Math.abs(n).toLocaleString('zh-CN');
}
function _ppl378State() {
  try {
    return (typeof GAME !== 'undefined' && GAME && GAME.state &&
      typeof GAME.state === 'object') ? GAME.state : null;
  } catch (e) { return null; }
}
function _ppl378IsObj(v) { return !!v && typeof v === 'object' && !Array.isArray(v); }
/* 账上读到的数：是有限非负数才认，读不到返回 null（暂缺，不编） */
function _ppl378ReadNum(v, cap) {
  var n = +v;
  if (v == null || !isFinite(n) || n < 0) return null;
  return Math.min(n, cap == null ? 1000000000000 : cap);
}
function _ppl378Cash() {
  var st = _ppl378State();
  var c = st && st.money ? st.money.cash : null;
  return (typeof c === 'number' && isFinite(c)) ? c : null;
}
function _ppl378Reject(reason, msg, extra) {
  var r = { ok: false, reason: reason, msg: msg };
  if (extra) Object.keys(extra).forEach(function (k) { r[k] = extra[k]; });
  _ppl378Msg = msg;
  return r;
}
function _ppl378KindId(v) {
  if (_ppl378Kinds.indexOf(v) >= 0) return v;
  var hit = null;
  _ppl378Kinds.forEach(function (k) {
    if (_ppl378KindNames[k] === v) hit = k;
  });
  return hit;
}
function _ppl378HandsFor(kind, gap) {
  var kp = _ppl378Params[kind];
  return Math.max(1, Math.min(kp.handsCap, Math.round(+gap || 0)));
}
function _ppl378Cost(kind, hands) {
  var kp = _ppl378Params[kind];
  var sub = hands * kp.perYuan;
  return { baseYuan: kp.baseYuan, perYuan: kp.perYuan, subYuan: sub,
    totalYuan: kp.baseYuan + sub };
}
function _ppl378BadId(id) {
  return id == null || String(id) === '' || String(id) === '__proto__' ||
    String(id) === 'constructor' || String(id) === 'prototype';
}
function _ppl378Stores() {
  var st = _ppl378State();
  var list = st && _ppl378IsObj(st.stores) && Array.isArray(st.stores.list)
    ? st.stores.list : [];
  return list.filter(function (s) {
    return _ppl378IsObj(s) && !_ppl378BadId(s.id);
  }).slice(0, 1000);
}
function _ppl378StoreById(id) {
  var found = null;
  _ppl378Stores().forEach(function (s) {
    if (String(s.id) === String(id)) found = s;
  });
  return found;
}
function _ppl378Open(store) {
  return !!store && (!store.status || store.status === '营业中');
}
/* 总部人事负责人：读总部名单里人力资源中心那位，读不到
 * 就只说总部人事，不编人名。 */
function _ppl378HrName() {
  try {
    if (typeof DEPTS !== 'undefined' && Array.isArray(DEPTS)) {
      for (var i = 0; i < DEPTS.length; i++) {
        if (DEPTS[i] && DEPTS[i].id === 'hr' && DEPTS[i].lead) {
          var name = String(DEPTS[i].lead).split('·')[0].trim();
          if (name) return name.slice(0, 24);
        }
      }
    }
  } catch (e) {}
  return '';
}

/* ---------- 状态：懒种子只看不落键、坏档清洗 ---------- */
function _ppl378HasState() {
  try {
    return !!(typeof GAME !== 'undefined' && GAME.state && GAME.state.cross &&
      GAME.state.cross.people378 &&
      typeof GAME.state.cross.people378 === 'object' &&
      !Array.isArray(GAME.state.cross.people378));
  } catch (e) { return false; }
}
function _ppl378Blank(today) {
  var stores = {};
  try { Object.setPrototypeOf(stores, null); } catch (e) {}
  return { v: 1, seq: 0, engagedDay: today, stores: stores, entries: [] };
}
/* 下一张单号的序号：至多九位，旧记录序号顶到上限时挑
 * 一个眼下没占用的小序号，单号样子始终认得出。 */
function _ppl378NextSeq(st0) {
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
 * 上，摘要是干预出口写下的那句，还认得出哪家店、哪一
 * 件、几个人；清洗留记录时这类先留。流水整本扫。 */
function _ppl378JournalVerified() {
  var hits = [];
  var st = _ppl378State();
  var journal = st && st.money ? st.money.journal : null;
  if (!Array.isArray(journal)) return hits;
  journal.forEach(function (e) {
    if (!e || typeof e !== 'object') return;
    var memo = String(e.memo || '');
    var kind = memo.indexOf('临时人手加班 ') === 0 ? 'shift'
      : memo.indexOf('店长带教 ') === 0 ? 'mentor' : '';
    if (!kind) return;
    var m = /RS-(\d{8})-(\d{3,9})(?!\d)/.exec(memo);
    if (!m) return;
    var handM = / (\d+) 人（单号 /.exec(memo);
    var biz = (e.bizRef && typeof e.bizRef === 'object' &&
      !Array.isArray(e.bizRef)) ? e.bizRef : null;
    if (!biz || biz.type !== 'people378' || biz.id == null) return;
    hits.push({
      docNo: m[0], kind: kind,
      day: Math.floor(_ppl378Num(e.day, 0, 100000, 0)),
      amountYuan: Math.round(-_ppl378Num(e.amountC, -10000000000000, 0, 0) / 100),
      hands: handM ? +handM[1] : 0,
      bizId: String(biz.id),
    });
  });
  return hits;
}
/* 流水覆盖得到这天没有：总账在场且这天没被滚动淘汰，
 * 真办过的必在流水里留凭证；对不上凭证的记录是假的，
 * 不留、不设冷却（照信用那张卡原账对不上的口径）。总
 * 账不在场或这天已被淘汰，验不了，不拿它卡记录。 */
function _ppl378JournalCovered(day) {
  var st = _ppl378State();
  var money = st && _ppl378IsObj(st.money) ? st.money : null;
  if (!money || !Array.isArray(money.journal)) return false;
  try {
    if (typeof LEDGER === 'undefined' || !LEDGER ||
        typeof LEDGER.post !== 'function') return false;
  } catch (e) { return false; }
  var dropped = +money.journalDroppedDay;
  return !(isFinite(dropped) && dropped >= day);
}
/* 办时各环读数：读不到记 null，清洗时逐格验范围，假格
 * 子整笔不留。 */
function _ppl378SnapField(o, key, cap, round1) {
  if (o[key] == null) return null;
  var n = _ppl378Num(o[key], -1, cap, -1);
  if (!(n >= 0)) return undefined;
  return round1 ? _ppl378Round1(n) : Math.round(n);
}
/* 坏档清洗：只认白名单字段。记录须种类对、店号样子对、
 * 请人人数照缺口重算对平、底钱与工钱照规矩重算正好对
 * 平、单号样子对且单号里的日子与记录日子对得上、日子
 * 不在往后。合格记录先全筛出来再排新旧截断，前面堆多
 * 少垃圾也挤不掉真记录；重复单号在流水验真排序之后才
 * 去重，同单号优先留流水对得上的那笔。同一家店挨得比
 * 七天还近的后到记录不留；每店上回日子与次数由留下的
 * 记录现算，单独塞的假日子不算数。只清洗已有状态，不
 * 给旧档添格。 */
function _ppl378Clean(st) {
  if (!st || typeof st !== 'object' || Array.isArray(st)) return null;
  var today = _ppl378Day();
  var P = _ppl378Params;
  var hits = _ppl378JournalVerified();
  var entries = [];
  (Array.isArray(st.entries) ? st.entries : [])
    .forEach(function (o) {
      if (!o || typeof o !== 'object' || Array.isArray(o)) return;
      var kind = _ppl378KindId(o.kind);
      if (!kind || _ppl378BadId(o.storeId)) return;
      var gap = Math.round(_ppl378Num(o.gapBefore, 0, 200, 0));
      if (!(gap >= P.minGap)) return;
      var hands = Math.round(_ppl378Num(o.hands, 0, 100, 0));
      if (hands !== _ppl378HandsFor(kind, gap)) return;
      var cost = _ppl378Cost(kind, hands);
      if (Math.round(_ppl378Num(o.baseYuan, 0, 1e12, 0)) !== cost.baseYuan ||
          Math.round(_ppl378Num(o.subYuan, 0, 1e12, 0)) !== cost.subYuan ||
          Math.round(_ppl378Num(o.totalYuan, 0, 1e12, 0)) !== cost.totalYuan) return;
      var wait = _ppl378SnapField(o, 'waitBefore', 120, false);
      var badPct = _ppl378SnapField(o, 'badPctBefore', 100, true);
      var score = _ppl378SnapField(o, 'scoreBefore', 5, true);
      var rating = _ppl378SnapField(o, 'ratingBefore', 5, true);
      var arrived = _ppl378SnapField(o, 'arrivedBefore', 1000000, false);
      var revenue = _ppl378SnapField(o, 'revenueBefore', 100000000, false);
      if (wait === undefined || badPct === undefined || score === undefined ||
          rating === undefined || arrived === undefined ||
          revenue === undefined) return;
      var day = Math.round(_ppl378Num(o.day, 0, 100000, 0));
      if (!(day >= 1) || day > today) return;
      var docNo = String(o.docNo || '');
      var m = /^RS-(\d{8})-(\d{3,9})$/.exec(docNo);
      if (!m || m[1] !== _ppl378Ymd(day)) return;
      entries.push({
        id: 'people378-' + (+m[2]), docNo: docNo, kind: kind,
        kindName: _ppl378KindNames[kind],
        storeId: String(o.storeId),
        storeName: String(o.storeName || '门店').slice(0, 60),
        hands: hands, gapBefore: gap,
        waitBefore: wait, badPctBefore: badPct, scoreBefore: score,
        ratingBefore: rating, arrivedBefore: arrived,
        revenueBefore: revenue,
        baseYuan: cost.baseYuan, subYuan: cost.subYuan,
        totalYuan: cost.totalYuan,
        day: day, basis: String(o.basis || '').slice(0, 240),
        seqNo: +m[2], verified: false,
      });
    });
  /* 公司流水一笔只认一笔记录：认领绑流水上的 bizRef
   * （店号对上）加单号、日子、金额、摘要里的种类与人
   * 数，假记录换家店、换个种类抢不到真记录那笔流水；
   * 认领次序按记录内容定死，不靠存档里摆的先后。 */
  entries.slice().sort(function (a, b) {
    if (a.seqNo !== b.seqNo) return a.seqNo - b.seqNo;
    var ja = JSON.stringify(a), jb = JSON.stringify(b);
    return ja < jb ? -1 : ja > jb ? 1 : 0;
  }).forEach(function (e) {
    for (var i = 0; i < hits.length; i++) {
      if (hits[i].docNo === e.docNo && hits[i].day === e.day &&
          hits[i].amountYuan === e.totalYuan &&
          hits[i].bizId === e.storeId && hits[i].kind === e.kind &&
          hits[i].hands === e.hands) {
        hits.splice(i, 1);
        e.verified = true;
        break;
      }
    }
  });
  /* 流水覆盖得到却对不上凭证的假记录整笔不留，不设冷
   * 却堵真干预；流水验不了的旧记录照留。 */
  entries = entries.filter(function (e) {
    return e.verified || !_ppl378JournalCovered(e.day);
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
  /* 截断先保每家店最近一笔且这部分不受上限截：店多记
   * 录多时，旧记录再多也挤不掉某家店上回办理的日子、
   * 让冷却提前失效；其余记录再照上限补。 */
  var latestByStore = Object.create(null);
  entries.forEach(function (e) {
    var cur = latestByStore[e.storeId];
    if (!cur || e.day > cur.day ||
        (e.day === cur.day && e.seqNo > cur.seqNo)) {
      latestByStore[e.storeId] = e;
    }
  });
  var kept = Object.keys(latestByStore).map(function (k) {
    return latestByStore[k];
  });
  entries.forEach(function (e) {
    if (kept.length >= P.entryCap || kept.indexOf(e) >= 0) return;
    var clash = kept.some(function (k) {
      return k.storeId === e.storeId && Math.abs(k.day - e.day) < P.coolDays;
    });
    if (!clash) kept.push(e);
  });
  entries = kept;
  entries.sort(function (a, b) {
    if (b.day !== a.day) return b.day - a.day;
    return b.seqNo - a.seqNo;
  });
  var storeRecs = {};
  try { Object.setPrototypeOf(storeRecs, null); } catch (e) {}
  var seq = 0;
  entries.forEach(function (e) {
    seq = Math.max(seq, e.seqNo);
    var rec = storeRecs[e.storeId] ||
      (storeRecs[e.storeId] = { storeId: e.storeId, lastDay: 0, count: 0 });
    rec.count++;
    if (e.day > rec.lastDay) rec.lastDay = e.day;
  });
  return {
    v: 1, seq: seq,
    engagedDay: Math.min(today,
      Math.round(_ppl378Num(st.engagedDay, 0, 100000, 0))),
    stores: storeRecs, entries: entries,
  };
}
function _ppl378Peek() {
  if (!_ppl378HasState()) return null;
  try {
    var clean = _ppl378Clean(GAME.state.cross.people378);
    if (clean) GAME.state.cross.people378 = clean;
    return clean;
  } catch (e) { return null; }
}
function _ppl378Ensure() {
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return null;
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object' ||
      Array.isArray(GAME.state.cross)) {
    GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  if (!_ppl378HasState()) GAME.state.cross.people378 = _ppl378Blank(_ppl378Day());
  return _ppl378Peek();
}
/* 读档后以存档为准：传存档里的 people378，旧档传
 * undefined 删掉残留，不串档。 */
function people378Restore(saved) {
  if (arguments.length === 0) return _ppl378Peek();
  _ppl378Msg = ''; _ppl378Confirm = ''; _ppl378SelId = '';
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return null;
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object' ||
      Array.isArray(GAME.state.cross)) {
    GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  if (saved && typeof saved === 'object' && !Array.isArray(saved)) {
    GAME.state.cross.people378 =
      _ppl378Clean(JSON.parse(JSON.stringify(saved)));
  } else {
    delete GAME.state.cross.people378;
  }
  return _ppl378Peek();
}

/* ---------- 读现账（只读，不落键、不替别家的账落键） ---------- */
/* 近一个月流水里这家店的离职替补花费：只认挂店号、摘
 * 要写着离职的出账。流水不在场返回 null；认不到返回零
 * 笔——只说没认到，不等于没人走。 */
function _ppl378Turnover(storeId, today) {
  var st = _ppl378State();
  var journal = st && st.money ? st.money.journal : null;
  if (!Array.isArray(journal)) return null;
  var count = 0, yuan = 0;
  journal.forEach(function (e) {
    if (!e || typeof e !== 'object') return;
    var biz = _ppl378IsObj(e.bizRef) ? e.bizRef : null;
    if (!biz || String(biz.id) !== String(storeId)) return;
    if (String(e.memo || '').indexOf('离职') < 0) return;
    var day = Math.round(_ppl378Num(e.day, 0, 100000, 0));
    if (!(day > today - 30 && day <= today)) return;
    var amt = _ppl378Num(e.amountC, -10000000000, 0, 0);
    if (!(amt < 0)) return;
    count++;
    yuan += Math.round(-amt / 100);
  });
  return { count: count, yuan: yuan };
}
/* 到店客流与等位走掉：这两天记下的才算，没有返回 null */
function _ppl378Arrived(store, today) {
  try {
    var st = _ppl378State();
    var cust = st && _ppl378IsObj(st.sim2) ? st.sim2.cust : null;
    var stats = cust && _ppl378IsObj(cust.dayStats) ? cust.dayStats : null;
    if (!stats) return null;
    var day = stats[today] && stats[today][store.id] ? today
      : stats[today - 1] && stats[today - 1][store.id] ? today - 1 : null;
    if (day == null) return null;
    var ds = stats[day][store.id];
    var arrived = _ppl378ReadNum(ds && ds.arrived, 1000000);
    if (arrived == null) return null;
    var lost = _ppl378ReadNum(ds.lost, 1000000);
    return { day: day, arrived: Math.round(arrived),
      lost: lost == null ? null : Math.round(Math.min(lost, arrived)) };
  } catch (e) { return null; }
}
/* 复购读数：只窥外卖账原样，账不在场明说暂缺，绝不调
 * 会补种子的入口。这是全公司的读数，不是单店的。 */
function _ppl378Repurchase() {
  var st = _ppl378State();
  var d = st && _ppl378IsObj(st.delivery) ? st.delivery : null;
  var stats = d && _ppl378IsObj(d.stats) ? d.stats : null;
  var v = stats ? _ppl378ReadNum(stats.repurchase, 100) : null;
  return v == null ? null : _ppl378Round1(v);
}
/* 已经有人在帮这家店吗：借调/替班、临时帮厨办着，或这
 * 几天刚加过临时班。只窥各家记录原样，不替人家清洗、
 * 不落键；日子对不上的记录不算数。 */
function _ppl378ExistingHelp(storeId, today) {
  var st = _ppl378State();
  var cross = st && _ppl378IsObj(st.cross) ? st.cross : null;
  if (!cross) return '';
  var roundsOf = function (key) {
    var box = _ppl378IsObj(cross[key]) ? cross[key] : null;
    return box && Array.isArray(box.rounds) ? box.rounds.slice(0, 200) : [];
  };
  var crewHelp = '';
  roundsOf('storecrew344').forEach(function (r) {
    if (!_ppl378IsObj(r) || String(r.storeId) !== String(storeId)) return;
    var start = Math.round(_ppl378Num(r.startDay, 0, 100000, 0));
    var end = Math.round(_ppl378Num(r.endDay, 0, 100000, 0));
    if (start > 0 && end > start && today >= start - 1 && today < end) {
      crewHelp = r.kind === 'relief' ? '替班班组' : '跨店借调支援';
    }
  });
  if (crewHelp) return crewHelp + '已经办着了';
  var kitchenHelp = false;
  roundsOf('kitchen331').forEach(function (r) {
    if (!_ppl378IsObj(r) || String(r.storeId) !== String(storeId)) return;
    var start = Math.round(_ppl378Num(r.startDay, 0, 100000, 0));
    var end = Math.round(_ppl378Num(r.endDay, 0, 100000, 0));
    if (start > 0 && end > start && today >= start - 1 && today < end) {
      kitchenHelp = true;
    }
  });
  if (kitchenHelp) return '临时帮厨已经在后厨了';
  var box371 = _ppl378IsObj(cross.store371) ? cross.store371 : null;
  var entries = box371 && Array.isArray(box371.entries)
    ? box371.entries.slice(0, 200) : [];
  var recentShift = false;
  entries.forEach(function (e) {
    if (!_ppl378IsObj(e) || String(e.storeId) !== String(storeId)) return;
    var day = Math.round(_ppl378Num(e.day, 0, 100000, 0));
    if (day > 0 && day <= today && today - day < _ppl378Params.coolDays) {
      recentShift = true;
    }
  });
  if (recentShift) return '这几天刚加过一班临时人手';
  return '';
}
/* 一家店眼下这一串：缺岗→排班→出餐→差评口碑→复购客
 * 流→营收利润，逐环读现账。班组/厨房/评价三张卡只在
 * 营收记上了才读——营收暂缺时它们只能拿寻常店面估，
 * 那就不摆，免得拿估的冒充现账。 */
function _ppl378Row(store, today) {
  var ld = _ppl378IsObj(store.lastDay) ? store.lastDay : {};
  var todayRevenue = _ppl378ReadNum(store.revenue, 100000000);
  var lastRevenue = _ppl378ReadNum(ld.revenue, 100000000);
  var revenue = todayRevenue == null ? lastRevenue : todayRevenue;
  var revenueApprox = !(todayRevenue > 0) && lastRevenue > 0;
  var row = {
    id: String(store.id), rawId: store.id,
    name: String(store.name || '门店').slice(0, 60),
    city: String(store.city || '').slice(0, 20),
    kind: String(store.kind || '').slice(0, 20),
    mgr: String(store.mgr || '').trim().slice(0, 24),
    open: _ppl378Open(store),
    status: String(store.status || '营业中').slice(0, 20),
    seats: null, staffTotal: null, onDuty: null, needTotal: null,
    gap: null, worstRoleName: '', worstGap: 0, roles: [],
    rosterText: '', crewKnown: false,
    turnover: null,
    waitMin: null, kitchenQueue: null, bottleneckName: '',
    orders: null, ordersApprox: false,
    reviews: null, badCount: null, badPct: null, score: null,
    mainCauseName: '', waitBadCount: null,
    rating: null, arrived: null, arrivedTxt: '', lost: null,
    revenueYuan: revenue == null ? null : Math.round(revenue),
    revenueApprox: revenueApprox,
    profit: null, existingHelp: '',
    helpCount: 0, lastDay: 0, lastTxt: '', nextDay: 0, nextTxt: '',
    missing: [],
  };
  var rating = _ppl378ReadNum(store.rating, 5);
  row.rating = rating == null ? null : _ppl378Round1(rating);
  var orders = _ppl378ReadNum(ld.orders, 1000000);
  row.orders = orders == null ? null : Math.round(orders);
  if (!row.open) return row;
  row.turnover = _ppl378Turnover(store.id, today);
  row.existingHelp = _ppl378ExistingHelp(store.id, today);
  /* 班组五岗与排班档 */
  try {
    if (typeof storeCrew344View === 'function') {
      var cv = storeCrew344View(store, today);
      if (cv && cv.known) {
        row.crewKnown = true;
        row.seats = cv.seats;
        row.staffTotal = cv.staffTotal;
        row.onDuty = cv.onDuty;
        row.needTotal = cv.needTotal;
        row.gap = cv.gapTotal;
        row.rosterText = String(cv.rosterText || '');
        row.roles = (Array.isArray(cv.roles) ? cv.roles : []).map(function (r) {
          return { key: String(r.key || ''), name: String(r.name || ''),
            need: r.need, have: r.have, gap: r.gap };
        });
        if (cv.worstRole) {
          row.worstRoleName = String(cv.worstRole.name || '');
          row.worstGap = cv.worstRole.gap || 0;
        }
      }
    }
  } catch (e) {}
  if (!row.crewKnown) {
    var seats = _ppl378ReadNum(store.seats, 1000);
    var staff = _ppl378ReadNum(store.staff, 200);
    row.seats = seats == null ? null : Math.floor(seats);
    row.staffTotal = staff == null ? null : Math.floor(staff);
    row.missing.push('五岗应到与当班缺口');
  }
  /* 出餐等待与差评：营收记上了才读那两张卡 */
  if (todayRevenue > 0 || revenueApprox) {
    var viewStore = store;
    if (revenueApprox) {
      viewStore = {};
      Object.keys(store).forEach(function (k) { viewStore[k] = store[k]; });
      viewStore.revenue = lastRevenue;
    }
    try {
      if (typeof kitchen331View === 'function') {
        var kv = kitchen331View(viewStore, today);
        if (kv && typeof kv === 'object') {
          var wait = _ppl378ReadNum(kv.waitMin, 120);
          var queue = _ppl378ReadNum(kv.kitchenQueue, 100000);
          row.waitMin = wait == null ? null : Math.round(wait);
          row.kitchenQueue = queue == null ? null : Math.round(queue);
          row.bottleneckName = String(kv.bottleneckName || '').slice(0, 20);
          if (row.orders == null) {
            var kOrders = _ppl378ReadNum(kv.orders, 1000000);
            row.orders = kOrders == null ? null : Math.round(kOrders);
            row.ordersApprox = row.orders != null;
          }
        }
      }
    } catch (e) {}
    try {
      if (typeof orderReview336View === 'function') {
        var rv = orderReview336View(viewStore, today);
        if (rv && typeof rv === 'object' && rv.open) {
          var reviews = _ppl378ReadNum(rv.reviews, 1000000);
          var badCount = _ppl378ReadNum(rv.badCount, 1000000);
          var badPct = _ppl378ReadNum(rv.badPct, 100);
          var score = _ppl378ReadNum(rv.score, 5);
          row.reviews = reviews == null ? null : Math.round(reviews);
          row.badCount = badCount == null ? null : Math.round(badCount);
          row.badPct = badPct == null ? null : _ppl378Round1(badPct);
          row.score = score == null ? null : _ppl378Round1(score);
          row.mainCauseName = String(rv.mainCauseName || '').slice(0, 20);
          (Array.isArray(rv.causes) ? rv.causes : []).forEach(function (c) {
            if (c && c.key === 'wait') {
              var n = _ppl378ReadNum(c.count, 1000000);
              row.waitBadCount = n == null ? null : Math.round(n);
            }
          });
        }
      }
    } catch (e) {}
  }
  if (row.waitMin == null) row.missing.push('出餐等待');
  if (row.badPct == null) row.missing.push('差评与评分');
  var arr = _ppl378Arrived(store, today);
  if (arr) {
    row.arrived = arr.arrived;
    row.arrivedTxt = _ppl378Date(arr.day);
    row.lost = arr.lost;
  } else row.missing.push('到店客流');
  /* 本月利润拆解：只认挂店号流水逐分对平的那一份 */
  try {
    if (typeof cost354StoreView === 'function') {
      var pv = cost354StoreView(store.id);
      if (pv && pv.known && pv.revC != null && pv.profitC != null) {
        row.profit = {
          ymTxt: String(pv.ymTxt || ''),
          revYuan: Math.round(pv.revC / 100),
          variableYuan: pv.variable && pv.variable.totalC != null
            ? Math.round(pv.variable.totalC / 100) : null,
          fixedYuan: pv.fixed && pv.fixed.totalC != null
            ? Math.round(pv.fixed.totalC / 100) : null,
          periodYuan: pv.period && pv.period.totalC != null
            ? Math.round(pv.period.totalC / 100) : null,
          profitYuan: Math.round(pv.profitC / 100),
          profitPct: pv.profitPct == null ? null : pv.profitPct,
        };
      }
    }
  } catch (e) {}
  if (!row.profit) row.missing.push('本月利润拆解');
  if (row.revenueYuan == null) row.missing.push('日营收');
  return row;
}

/* 干预一回的账：照当班缺口算请几人，底钱与工钱拆开。
 * 能不能办、为什么不能，都在这里说清。 */
function _ppl378Step(row, kind, today, cash) {
  var P = _ppl378Params;
  var hands = row && row.gap > 0 ? _ppl378HandsFor(kind, row.gap) : 0;
  var cost = hands ? _ppl378Cost(kind, hands)
    : { baseYuan: 0, perYuan: P[kind].perYuan, subYuan: 0, totalYuan: 0 };
  var why = '';
  if (!row) why = '没认出这是哪家店';
  else if (!row.open) {
    why = '这家店眼下没在营业（' + row.status + '），人去了也没客人招呼';
  } else if (!row.crewKnown || row.gap == null) {
    why = '这家店五岗应到与当班缺口暂缺，先等店员和座位的账记进来，不凭空花钱';
  } else if (row.revenueYuan == null) {
    why = '这家店日营收的账暂缺，还看不出忙不忙，先等营收记进来，不凭空花钱';
  } else if (row.revenueYuan < P.idleRevenue) {
    why = '这家店眼下生意淡、日营收约 ' + _ppl378Money(row.revenueYuan) +
      '，当班的人还招呼得过来，这笔钱等单子多了再花';
  } else if (row.gap < P.minGap) {
    why = row.gap === 0
      ? '五岗都齐了、当班 ' + row.onDuty + ' 人正好够用，眼下花这笔钱是白花'
      : '当班只缺 ' + row.gap + ' 人，班组自己顶一顶就过去了，眼下花这笔钱是白花';
  } else if (kind === 'shift' && row.existingHelp) {
    why = row.existingHelp + '，同一批人不补两遍';
  } else if (row.nextDay > today) {
    why = '上回' + row.lastTxt + '刚给这家店办过，' +
      row.nextTxt + '之后再办下一回';
  } else if (cash == null) why = '公司现金的账还没对上，先不办';
  else if (cash < cost.totalYuan) {
    why = '这一回要花 ' + _ppl378Money(cost.totalYuan) +
      '，公司现金只有 ' + _ppl378Money(cash) + '，还差 ' +
      _ppl378Money(cost.totalYuan - cash);
  }
  return {
    kind: kind, kindName: _ppl378KindNames[kind], hands: hands,
    perYuan: cost.perYuan, baseYuan: cost.baseYuan,
    subYuan: cost.subYuan, totalYuan: cost.totalYuan,
    can: !why, why: why || '现在就可以办',
  };
}
/* 选中店的链条逐环摆：每一环读数与一句话，读不到明说
 * 暂缺；最后一环把四方关系摆清。 */
function _ppl378Chain(row, repurchase, hrName) {
  var steps = [];
  if (!row) return steps;
  var mgrTxt = row.mgr ? '店长' + row.mgr : '店长还没登记';
  if (!row.open) {
    steps.push({ key: 'closed', label: '这家店眼下没在营业',
      value: row.status, known: true,
      text: mgrTxt + '带着的这家店眼下没在营业，人手这串先摆不了，等开起来再看。' });
    return steps;
  }
  /* 一、缺岗 */
  var gapText;
  if (row.gap == null) {
    gapText = '五岗应到与当班缺口暂缺，缺几人先看不了，不编缺口；' +
      mgrTxt + '手下店员总数' +
      (row.staffTotal == null ? '也暂缺' : '记着 ' + row.staffTotal + ' 人') + '。';
  } else {
    gapText = mgrTxt + '手下店员共 ' + row.staffTotal + ' 人，五岗应到 ' +
      row.needTotal + ' 人、当班 ' + row.onDuty + ' 人，缺 ' + row.gap + ' 人' +
      (row.worstRoleName && row.worstGap > 0
        ? '，最缺' + row.worstRoleName + '（缺 ' + row.worstGap + ' 人）' : '') +
      '。这家店最近走了几个人没有单店的账，暂缺不编；' +
      (row.turnover == null
        ? '离职替补花了多少也暂缺。'
        : row.turnover.count
          ? '近一个月流水里认到 ' + row.turnover.count +
            ' 笔离职替补花费，共 ' + _ppl378Money(row.turnover.yuan) + '。'
          : '近一个月流水里没认到这家店的离职替补花费，没认到不等于没人走。');
  }
  steps.push({ key: 'gap', label: '一、缺岗', known: row.gap != null,
    value: row.gap == null ? '暂缺' : '当班缺 ' + row.gap + ' 人',
    text: gapText });
  /* 二、排班 */
  var rosterText = row.gap == null
    ? '排班档与各岗当班人数暂缺，班怎么排的先看不了。'
    : '眼下是' + (row.rosterText || '标准排班') + '，' +
      row.roles.map(function (r) {
        return r.name + '应到 ' + r.need + '、当班 ' + r.have +
          (r.gap > 0 ? '、缺 ' + r.gap : '');
      }).join('；') +
      '。缺口落在哪个岗，哪一摊活就摊到剩下的人头上，' +
      mgrTxt + '排班时先紧着客人跟前的岗。';
  steps.push({ key: 'roster', label: '二、排班缺口', known: row.gap != null,
    value: row.rosterText || '暂缺', text: rosterText });
  /* 三、出餐等待 */
  var waitText = row.waitMin == null
    ? '出餐要等多久暂缺，缺人有没有拖慢出餐先对照不了，不拿寻常数冒充。'
    : '出餐约等 ' + row.waitMin + ' 分钟' +
      (row.kitchenQueue != null ? '，后厨压着约 ' + row.kitchenQueue + ' 单' : '') +
      (row.bottleneckName ? '，' + row.bottleneckName + '那道最堵' : '') +
      (row.orders != null
        ? '；今日约 ' + row.orders + ' 单' + (row.ordersApprox ? '（照营收估）' : '')
        : '') +
      (row.revenueApprox ? '。今日营收还没记上，出餐照昨日营收估' : '') +
      '。人手紧时每双手摊的单多，等待就容易拉长；这是同店同日的对照，不把等待全算到缺人头上。';
  steps.push({ key: 'wait', label: '三、出餐等待', known: row.waitMin != null,
    value: row.waitMin == null ? '暂缺' : '约等 ' + row.waitMin + ' 分钟',
    text: waitText });
  /* 四、差评与口碑 */
  var reviewText = row.badPct == null
    ? '差评与评分暂缺，客人气不气先看不了' +
      (row.rating != null ? '；门店评分记着 ' + row.rating + ' 分' : '') + '。'
    : '今日约 ' + row.reviews + ' 条评价里差评约 ' + row.badCount +
      ' 条、占 ' + row.badPct + '%' +
      (row.waitBadCount != null
        ? '，其中气等太久的约 ' + row.waitBadCount + ' 条' : '') +
      (row.mainCauseName ? '，差评多半在气' + row.mainCauseName : '') +
      '；评分约 ' + row.score + ' 分' +
      (row.rating != null ? '，门店评分记着 ' + row.rating + ' 分' : '') +
      '。等得久的那股气最先变成差评，评分跟着往下走。';
  steps.push({ key: 'review', label: '四、差评与口碑',
    known: row.badPct != null,
    value: row.badPct == null ? '暂缺'
      : '差评 ' + row.badPct + '% · 评分约 ' + row.score + ' 分',
    text: reviewText });
  /* 五、复购与客流 */
  var flowText = (row.arrived == null
    ? '到店客流这两天没记上，暂缺不编；'
    : row.arrivedTxt + '到店 ' + row.arrived + ' 人' +
      (row.lost != null ? '，等位走掉 ' + row.lost + ' 人' : '') + '；') +
    (repurchase == null
      ? '复购读数暂缺。'
      : '全公司外卖复购眼下 ' + repurchase +
        '%，这是全公司的读数、不是这一家店的，摆在这里只作对照。') +
    '口碑往下走，老客人回来的意愿先受影响，新客人也先看评分再进门。';
  steps.push({ key: 'flow', label: '五、复购与客流',
    known: row.arrived != null || repurchase != null,
    value: row.arrived == null ? '到店暂缺' : '到店 ' + row.arrived + ' 人',
    text: flowText });
  /* 六、营收与利润 */
  var moneyText;
  if (row.revenueYuan == null && !row.profit) {
    moneyText = '日营收与本月利润拆解都暂缺，人手这串传到账上多少先算不了，不编数。';
  } else {
    moneyText = (row.revenueYuan == null
      ? '日营收暂缺；'
      : (row.revenueApprox ? '昨日日营收约 ' : '今日日营收约 ') +
        _ppl378Money(row.revenueYuan) + '；') +
      (row.profit
        ? row.profit.ymTxt + '挂这家店号的流水拆开：营收 ' +
          _ppl378Money(row.profit.revYuan) +
          (row.profit.variableYuan != null
            ? '，变动成本 ' + _ppl378Money(row.profit.variableYuan) : '') +
          (row.profit.fixedYuan != null
            ? '，固定及半固定成本 ' + _ppl378Money(row.profit.fixedYuan) : '') +
          (row.profit.periodYuan != null
            ? '，期间及其他费用 ' + _ppl378Money(row.profit.periodYuan) : '') +
          '，经营利润 ' + _ppl378Money(row.profit.profitYuan) +
          (row.profit.profitPct != null
            ? '（利润率 ' + row.profit.profitPct + '%）' : '') +
          '。请临时人手、带教补贴都记进这家店的人力花费，利润当月就少这一截，换不换得回客人要看往后回看。'
        : '本月利润拆解暂缺，挂店号的流水还没认到，不编拆分。');
  }
  steps.push({ key: 'money', label: '六、营收与利润拆解',
    known: row.revenueYuan != null || !!row.profit,
    value: row.revenueYuan == null ? '暂缺'
      : '日营收约 ' + _ppl378Money(row.revenueYuan),
    text: moneyText });
  /* 七、四方关系 */
  var hrTxt = hrName ? '总部人事' + hrName : '总部人事';
  steps.push({ key: 'people', label: '七、谁和谁连着', known: true,
    value: mgrTxt,
    text: mgrTxt + '排班带队，当班的员工把缺口那份活摊着干；客人等得久不久、给不给差评，' +
      '先落在这家店的评分与客流上；' + hrTxt +
      '管补人与带教安排，老板亲手批这一笔钱。补人没到之前，缺口每天都在班表上，' +
      '账上先少的是人力、后动的是客人那一头。' });
  return steps;
}
/* ---------- 一周回看：办时各环读数对眼下同一家店 ---------- */
function _ppl378EntryView(e, rowById, today) {
  var row = rowById[e.storeId] || null;
  var dueDay = e.day + _ppl378Params.coolDays;
  var cmp = function (label, before, now, unit) {
    if (before == null && now == null) return '';
    return label + '办时' + (before == null ? '暂缺' : before + unit) +
      '、眼下' + (now == null ? '暂缺' : now + unit);
  };
  var parts = [
    cmp('缺口', e.gapBefore, row ? row.gap : null, ' 人'),
    cmp('出餐等待', e.waitBefore, row ? row.waitMin : null, ' 分钟'),
    cmp('差评占比', e.badPctBefore, row ? row.badPct : null, '%'),
    cmp('评分', e.scoreBefore, row ? row.score : null, ' 分'),
    cmp('到店客流', e.arrivedBefore, row ? row.arrived : null, ' 人'),
    cmp('日营收', e.revenueBefore == null ? null : _ppl378Money(e.revenueBefore),
      row && row.revenueYuan != null ? _ppl378Money(row.revenueYuan) : null, ''),
  ].filter(Boolean);
  var text = _ppl378Date(e.day) + '给' + e.storeName + e.kindName +
    '（' + e.hands + ' 人，单号 ' + e.docNo + '），花了' +
    _ppl378Money(e.totalYuan) + '；' + parts.join('；') +
    (today >= dueDay
      ? '。已经满一周，变化只对照，不都算到这一笔头上。'
      : '。还没满一周，' + _ppl378Date(dueDay) + '再回看，变化只对照。');
  return {
    docNo: e.docNo, kind: e.kind, kindName: e.kindName,
    storeId: e.storeId, storeName: e.storeName, hands: e.hands,
    totalYuan: e.totalYuan, day: e.day, dateTxt: _ppl378Date(e.day),
    dueTxt: _ppl378Date(dueDay), due: today >= dueDay,
    gapBefore: e.gapBefore, gapNow: row ? row.gap : null,
    waitBefore: e.waitBefore, waitNow: row ? row.waitMin : null,
    badPctBefore: e.badPctBefore, badPctNow: row ? row.badPct : null,
    scoreBefore: e.scoreBefore, scoreNow: row ? row.score : null,
    text: text,
  };
}
function _ppl378Review(st, rowById, today) {
  var P = _ppl378Params;
  var history = st ? st.entries.map(function (e) {
    return _ppl378EntryView(e, rowById, today);
  }) : [];
  var bucket = function (fromDay, toDay) {
    var rows = history.filter(function (e) {
      return e.day > fromDay && e.day <= toDay;
    });
    return {
      count: rows.length,
      totalYuan: rows.reduce(function (n, e) { return n + e.totalYuan; }, 0),
    };
  };
  var recent = bucket(today - P.windowDays, today);
  var earlier = bucket(today - P.windowDays * 2, today - P.windowDays);
  var text = recent.count
    ? '近一周亲手办过' + recent.count + '回，共花' +
      _ppl378Money(recent.totalYuan) + '；再往前一周办过' +
      earlier.count + '回，共花' + _ppl378Money(earlier.totalYuan) +
      '。每回办时缺几人、等多久、差评多少，眼下各是多少，都在下面对照。'
    : '近一周还没亲手给哪家店加过临时人手或安排过带教' +
      (earlier.count
        ? '；再往前一周办过' + earlier.count + '回，共花' +
          _ppl378Money(earlier.totalYuan) + '。'
        : '；哪家店缺口堆起来，就亲手办一回，一周后回看。');
  return { recent: recent, earlier: earlier, text: text, history: history };
}

/* ---------- 只读现状 ---------- */
function people378View(selId) {
  var P = _ppl378Params;
  var today = _ppl378Day();
  var cash = _ppl378Cash();
  var st = _ppl378Peek();
  var repurchase = _ppl378Repurchase();
  var hrName = _ppl378HrName();
  var rows = _ppl378Stores().map(function (s) {
    return _ppl378Row(s, today);
  });
  var rowById = Object.create(null);
  rows.forEach(function (r) {
    rowById[r.id] = r;
    var rec = st && st.stores ? st.stores[r.id] : null;
    r.helpCount = rec ? rec.count : 0;
    r.lastDay = rec ? rec.lastDay : 0;
    r.lastTxt = r.lastDay ? _ppl378Date(r.lastDay) : '';
    r.nextDay = r.lastDay ? r.lastDay + P.coolDays : 0;
    r.nextTxt = r.nextDay > today ? _ppl378Date(r.nextDay) : '';
  });
  rows.sort(function (a, b) {
    if (a.open !== b.open) return a.open ? -1 : 1;
    var ag = a.gap == null ? -1 : a.gap;
    var bg = b.gap == null ? -1 : b.gap;
    if (bg !== ag) return bg - ag;
    return (b.revenueYuan || 0) - (a.revenueYuan || 0);
  });
  var want = selId != null && selId !== '' ? String(selId) : _ppl378SelId;
  var sel = want ? rowById[want] || null : null;
  if (!sel) {
    sel = rows.filter(function (r) { return r.open; })[0] || rows[0] || null;
  }
  var missing = [];
  if (cash == null) {
    missing.push('公司现金的账还没对上，干预要花多少、够不够付先看不了。');
  }
  if (!rows.length) {
    missing.push('门店名单暂缺，哪家店缺人先看不了；门店记进来，这里就会摆出来。');
  } else if (sel && sel.open && sel.missing.length) {
    missing.push(sel.name + '的' + sel.missing.join('、') +
      '暂缺，读到多少摆多少，不拿估算数充数。');
  }
  if (repurchase == null) {
    missing.push('全公司复购读数暂缺，复购这一环先只摆到店客流。');
  }
  var tight = rows.filter(function (r) {
    return r.open && r.gap != null && r.gap >= P.minGap;
  });
  var review = _ppl378Review(st, rowById, today);
  var text;
  if (!rows.length) {
    text = '门店名单还没对上，哪家店人手不够这里先看不了，不编缺口。';
  } else if (!sel) {
    text = '眼下没有门店可看。';
  } else if (!sel.open) {
    text = sel.name + '眼下没在营业（' + sel.status +
      '），人手这串先摆不了。' +
      (cash == null ? '' : '公司现金眼下 ' + _ppl378Money(cash) + '。');
  } else {
    text = '营业店里当班缺口到 ' + P.minGap + ' 人以上的有 ' +
      tight.length + ' 家' +
      (tight.length
        ? '，最缺的是' + tight[0].name + '（缺 ' + tight[0].gap + ' 人）'
        : '') +
      '。眼下看的是' + sel.name +
      (sel.gap == null
        ? '，当班缺口暂缺'
        : '，当班缺 ' + sel.gap + ' 人' +
          (sel.worstRoleName && sel.worstGap > 0
            ? '、最缺' + sel.worstRoleName : '')) +
      (sel.waitMin != null ? '，出餐约等 ' + sel.waitMin + ' 分钟' : '') +
      (sel.badPct != null ? '，差评占 ' + sel.badPct + '%' : '') +
      (sel.revenueYuan != null
        ? '，日营收约 ' + _ppl378Money(sel.revenueYuan) : '') +
      '。' + (cash == null ? '' : '公司现金眼下 ' + _ppl378Money(cash) + '。');
  }
  return {
    known: rows.length > 0, day: today, dateTxt: _ppl378Date(today),
    cashYuan: cash, repurchase: repurchase, hrName: hrName,
    rows: rows.slice(0, P.topRows), allRows: rows,
    tightCount: tight.length,
    selId: sel ? sel.id : '', sel: sel,
    chain: sel ? _ppl378Chain(sel, repurchase, hrName) : [],
    steps: sel ? {
      shift: _ppl378Step(sel, 'shift', today, cash),
      mentor: _ppl378Step(sel, 'mentor', today, cash),
    } : null,
    history: review.history, review: review,
    missing: missing, text: text,
  };
}

/* ---------- 大额核对（与其它部门同一道门） ---------- */
function _ppl378Gate(fee, opts, what) {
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
      _ppl378Money(fee) + '，没确认之前一分钱不动。',
  };
}
function _ppl378GateRollback(opts) {
  try {
    if (typeof governanceMajorGateRollback === 'function') {
      governanceMajorGateRollback(opts);
    }
  } catch (e) {}
}
function _ppl378GateCommit(opts) {
  try {
    if (typeof governanceMajorGateCommit === 'function') {
      governanceMajorGateCommit(opts);
    }
  } catch (e) {}
}
/* 公司现金一处出口：临时人手工钱与带教补贴只从这里
 * 走，labor 科目、挂这家店店号。付不出去整笔不动。 */
function _ppl378PayCompany(total, why, storeId) {
  try {
    return !!(typeof GAME !== 'undefined' && GAME.mut && GAME.mut.money &&
      typeof GAME.mut.money.spend === 'function' &&
      GAME.mut.money.spend(total, why,
        { acct: 'labor', bizRef: { type: 'people378', id: storeId },
          memo: why }));
  } catch (e) { return false; }
}

/* ---------- 亲手干预：加一班临时人手 / 安排店长带教（两步确认） ---------- */
function people378Help(storeId, kindName, confirmed, opts) {
  opts = (opts && typeof opts === 'object' && !Array.isArray(opts)) ? opts : {};
  var kind = _ppl378KindId(kindName);
  if (!kind) {
    return _ppl378Reject('kind',
      '没认出办哪一件，先选加一班临时人手还是安排店长带教再办，钱一分没动。');
  }
  var store = _ppl378StoreById(storeId);
  if (!store) {
    return _ppl378Reject('store',
      '没认出这是哪家店，先选一家店再办，钱一分没动。');
  }
  var today = _ppl378Day();
  var view = people378View(store.id);
  var row = view.sel;
  var step = view.steps ? view.steps[kind] : null;
  if (!row || String(row.id) !== String(store.id) || !step || !step.can) {
    return _ppl378Reject('help',
      row && String(row.id) === String(store.id)
        ? row.name + '这一回先办不了：' + (step ? step.why : '这家店的账暂缺') +
          '，钱一分没动。'
        : '这家店的账暂缺，先不办，钱一分没动。',
      { storeId: String(store.id), kind: kind,
        gap: row ? row.gap : null,
        totalYuan: step ? step.totalYuan : 0 });
  }
  var mgrTxt = row.mgr ? '店长' + row.mgr : '店长';
  if (confirmed !== true) {
    _ppl378Confirm = kind + ':' + row.id;
    _ppl378SelId = row.id;
    return _ppl378Reject('confirm',
      '真要给' + row.name + step.kindName + '吗？这家店当班缺 ' +
      row.gap + ' 人' +
      (row.worstRoleName ? '、最缺' + row.worstRoleName : '') +
      (row.waitMin != null ? '，出餐约等 ' + row.waitMin + ' 分钟' : '') +
      (row.badPct != null ? '，差评占 ' + row.badPct + '%' : '') +
      '。' + (kind === 'shift'
        ? '请 ' + step.hands + ' 名临时人手顶一班，调度底钱 '
        : mgrTxt + '带 ' + step.hands + ' 个人跟岗练，安排底钱 ') +
      _ppl378Money(step.baseYuan) + '、每人 ' +
      _ppl378Money(step.perYuan) + ' 共 ' +
      _ppl378Money(step.subYuan) + '，一共 ' +
      _ppl378Money(step.totalYuan) +
      '，钱从公司现金出。这一笔只记干预本身，不添来客、不记营收、不改评分，' +
      '客人来不来仍由这家店自己的生意说了算；一周后回看当时与眼下对照。' +
      '想好了再确认，什么都还没变。',
      { needConfirm: true, storeId: row.id, kind: kind, gap: row.gap,
        hands: step.hands, totalYuan: step.totalYuan });
  }
  var gateOpts = {
    confirm: true, founderConfirmed: opts.founderConfirmed === true,
  };
  var gate = _ppl378Gate(step.totalYuan, gateOpts, '这一回干预');
  if (gate) { _ppl378Msg = gate.msg; return gate; }
  /* 确认了才落键；办不成把新格收走，整笔零副作用 */
  var hadKey = _ppl378HasState();
  var st = _ppl378Ensure();
  var undoKey = function () {
    if (!hadKey) {
      try { delete GAME.state.cross.people378; } catch (e) {}
    }
  };
  if (!st) {
    _ppl378GateRollback(gateOpts);
    return _ppl378Reject('state', '眼下记不下这一笔，过会儿再试，钱一分没动。');
  }
  /* 动手前再对一遍缺口与现金，对不上整笔不动 */
  var fresh = people378View(store.id);
  var freshRow = fresh.sel;
  var freshStep = fresh.steps ? fresh.steps[kind] : null;
  if (!freshRow || String(freshRow.id) !== String(store.id) ||
      !freshStep || !freshStep.can || freshRow.gap !== row.gap ||
      freshStep.hands !== step.hands ||
      freshStep.totalYuan !== step.totalYuan) {
    undoKey();
    _ppl378GateRollback(gateOpts);
    return _ppl378Reject('help',
      row.name + '眼下的账和刚才对不上，先不办，钱一分没动。',
      { storeId: row.id, kind: kind });
  }
  row = freshRow;
  step = freshStep;
  mgrTxt = row.mgr ? '店长' + row.mgr : '店长';
  st = _ppl378Peek() || st;
  var seq = _ppl378NextSeq(st);
  var docNo = 'RS-' + _ppl378Ymd(today) + '-' + String(seq).padStart(3, '0');
  var basis = row.name + '当班缺 ' + row.gap + ' 人' +
    (row.worstRoleName ? '、最缺' + row.worstRoleName : '') +
    (row.waitMin != null ? '、出餐约等 ' + row.waitMin + ' 分钟' : '') +
    (row.badPct != null ? '、差评占 ' + row.badPct + '%' : '') +
    (row.revenueYuan != null
      ? '、日营收约 ' + _ppl378Money(row.revenueYuan) : '') +
    '；亲手' + step.kindName + ' ' + step.hands + ' 人，底钱 ' +
    _ppl378Money(step.baseYuan) + '、' +
    (kind === 'shift' ? '工钱 ' : '补贴 ') +
    _ppl378Money(step.subYuan) +
    '，钱从公司现金出，客人来不来仍由这家店自己的生意说了算。';
  var why = (kind === 'shift' ? '临时人手加班 ' : '店长带教 ') +
    row.name + ' ' + step.hands + ' 人（单号 ' + docNo + '）';
  if (!_ppl378PayCompany(step.totalYuan, why, store.id)) {
    undoKey();
    _ppl378GateRollback(gateOpts);
    return _ppl378Reject('settle',
      '这一回的钱没能付出去，干预没办成，钱一分没动，稍后再试。',
      { storeId: row.id, kind: kind });
  }
  _ppl378GateCommit(gateOpts);
  st.seq = Math.max(Math.min(st.seq || 0, 999999999), seq);
  st.entries.unshift({
    id: 'people378-' + seq, docNo: docNo, kind: kind,
    kindName: step.kindName,
    storeId: row.id, storeName: row.name, hands: step.hands,
    gapBefore: row.gap, waitBefore: row.waitMin,
    badPctBefore: row.badPct, scoreBefore: row.score,
    ratingBefore: row.rating, arrivedBefore: row.arrived,
    revenueBefore: row.revenueYuan,
    baseYuan: step.baseYuan, subYuan: step.subYuan,
    totalYuan: step.totalYuan,
    day: today, basis: basis, seqNo: seq, verified: true,
  });
  _ppl378Peek(); /* 照白名单再收一遍，次数与日子现算 */
  _ppl378Confirm = '';
  _ppl378SelId = row.id;
  try {
    if (typeof feedAdd === 'function') {
      var hrName = _ppl378HrName();
      feedAdd('人力资源中心', hrName ? '人力资源总监' + hrName : '人力资源中心',
        '亲手给' + row.name + step.kindName + '（' + step.hands +
        ' 人），花了 ' + _ppl378Money(step.totalYuan) +
        '（单号 ' + docNo + '）；当时当班缺 ' + row.gap +
        ' 人，一周后回看对照。',
        '经营');
    }
  } catch (e) {}
  _ppl378Msg = '✓ ' + _ppl378Date(today) + '，给' + row.name +
    step.kindName + '（' + step.hands + ' 人，单号 ' + docNo +
    '），花了 ' + _ppl378Money(step.totalYuan) + '（底钱 ' +
    _ppl378Money(step.baseYuan) + '、' +
    (kind === 'shift' ? '工钱 ' : '补贴 ') +
    _ppl378Money(step.subYuan) + '）；当时当班缺 ' + row.gap +
    ' 人，' + _ppl378Date(today + _ppl378Params.coolDays) +
    '回看当时与眼下对照。同一家店隔七天再办下一回。';
  return {
    ok: true, docNo: docNo, kind: kind, kindName: step.kindName,
    storeId: row.id, storeName: row.name, hands: step.hands,
    gapBefore: row.gap, waitBefore: row.waitMin,
    badPctBefore: row.badPct, scoreBefore: row.score,
    ratingBefore: row.rating, arrivedBefore: row.arrived,
    revenueBefore: row.revenueYuan,
    baseYuan: step.baseYuan, subYuan: step.subYuan,
    totalYuan: step.totalYuan,
    dateTxt: _ppl378Date(today), basis: basis, msg: _ppl378Msg,
  };
}
/* 统一动作入口：卡片按钮与别处调用都走这里 */
function people378Act(act, arg, confirmed) {
  var kind = _ppl378KindId(act);
  if (kind) {
    var storeId = arg && typeof arg === 'object' ? arg.storeId : arg;
    return people378Help(storeId, kind, confirmed === true,
      { founderConfirmed: confirmed === true });
  }
  return { ok: false, reason: 'act', msg: '这件事先不做，人手这串慢慢看。' };
}

/* ---------- 卡片：人手不够怎么传到账上（只看不落键） ---------- */
function _ppl378BtnStyle(disabled, active) {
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
function _ppl378HeadStyle() {
  return 'margin-top:10px;font-weight:700;color:#E8C87E;overflow-wrap:anywhere';
}
function _ppl378SubStyle() {
  return 'opacity:.82;font-size:12px;color:#D8E2DC;overflow-wrap:anywhere';
}
function _ppl378RowHtml(label, amountTxt, note) {
  return '<div style="box-sizing:border-box;display:flex;flex-wrap:wrap;' +
    'justify-content:space-between;gap:4px 12px;min-width:0;' +
    'padding:4px 0;border-top:1px solid rgba(216,178,106,.28)">' +
    '<span style="flex:1 1 160px;min-width:0;overflow-wrap:anywhere">' +
    _ppl378Esc(label) +
    (note ? ' <span style="' + _ppl378SubStyle() + '">' +
      _ppl378Esc(note) + '</span>' : '') +
    '</span><span style="flex:0 1 auto;min-width:0;text-align:right;' +
    'font-weight:700;overflow-wrap:anywhere;color:#E8C87E">' +
    _ppl378Esc(amountTxt) + '</span></div>';
}
function people378CardHTML() {
  var view = people378View();
  var html = '<div class="people378-card" style="' +
    'box-sizing:border-box;min-width:0;overflow-wrap:anywhere;' +
    'background:linear-gradient(165deg,rgba(20,36,44,.92),' +
    'rgba(24,42,50,.88) 58%,rgba(18,32,40,.92));' +
    'backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);' +
    'border:1px solid rgba(216,178,106,.45);' +
    'border-left:4px solid #C99A3C;border-radius:16px;' +
    'padding:12px;color:#F3EAD8">';
  html += '<div style="' + _ppl378SubStyle() + '">' +
    (view.hrName ? '总部人事' + _ppl378Esc(view.hrName) + '把' : '总部人事把') +
    '各家店人手不够这串摆开看：缺几人、出餐等多久、差评多少、' +
    '客流与营收利润各是多少；哪家缺口堆起来，就亲手加一班临时人手、或安排店长带教。' +
    '</div>';
  if (_ppl378Msg) {
    html += '<div role="status" style="margin:6px 0;overflow-wrap:anywhere">' +
      _ppl378Esc(_ppl378Msg) + '</div>';
  }
  html += '<div style="margin:6px 0;overflow-wrap:anywhere">' +
    _ppl378Esc(view.text) + '</div>';
  html += '<div style="' + _ppl378HeadStyle() + '">▲ 哪家店最缺人</div>';
  if (!view.rows.length) {
    html += '<div style="' + _ppl378SubStyle() + ';padding:2px 0">' +
      '门店名单暂缺，排行先空着，不编哪家缺人。</div>';
  }
  view.rows.forEach(function (r) {
    var active = r.id === view.selId;
    html += '<div style="box-sizing:border-box;min-width:0;padding:5px 0;' +
      'border-top:1px solid rgba(216,178,106,.28)">';
    html += _ppl378RowHtml(
      (r.open && r.gap >= _ppl378Params.minGap ? '▲ ' : '● ') + r.name,
      !r.open ? r.status
        : r.gap == null ? '缺口暂缺' : '当班缺 ' + r.gap + ' 人',
      [!r.open ? '没在营业'
        : (r.mgr ? '店长' + r.mgr : '店长还没登记') +
          (r.worstRoleName && r.worstGap > 0
            ? '，最缺' + r.worstRoleName : '') +
          (r.waitMin != null ? '，出餐约等 ' + r.waitMin + ' 分钟' : '') +
          (r.badPct != null ? '，差评 ' + r.badPct + '%' : '') +
          (r.revenueYuan != null
            ? '，日营收约 ' + _ppl378Money(r.revenueYuan) : ''),
       r.lastDay ? '上回' + r.lastTxt + '办过' +
         (r.nextTxt ? '，' + r.nextTxt + '之后再办' : '') : '',
       r.existingHelp].filter(Boolean).join('；'));
    html += '<button type="button" data-ppl378-act="sel|' +
      _ppl378Esc(encodeURIComponent(r.id)) +
      '" aria-pressed="' + (active ? 'true' : 'false') + '" style="' +
      _ppl378BtnStyle(false, active) + '">' +
      (active ? '● 正在看这家店' : '◆ 看这家店') + ' · ' +
      _ppl378Esc(r.name) + '</button>';
    html += '</div>';
  });
  /* 选中店的完整链条 */
  if (view.sel) {
    html += '<div style="' + _ppl378HeadStyle() + '">☰ ' +
      _ppl378Esc(view.sel.name) + '这一串</div>';
    view.chain.forEach(function (s) {
      html += _ppl378RowHtml(s.label, s.value, '');
      html += '<div style="' + _ppl378SubStyle() + ';padding:2px 0">' +
        _ppl378Esc(s.text) + '</div>';
    });
  }
  view.missing.forEach(function (m) {
    html += '<div style="' + _ppl378SubStyle() + ';padding:2px 0">' +
      _ppl378Esc(m) + '</div>';
  });
  /* 亲手干预 */
  if (view.sel && view.steps) {
    var sel = view.sel;
    html += '<div style="' + _ppl378HeadStyle() + '">¥ 亲手干预 · ' +
      _ppl378Esc(sel.name) + '</div>';
    html += '<div style="margin:4px 0;overflow-wrap:anywhere">' +
      '钱从公司现金出、记进这家店的人力花费；这一笔只记干预本身，' +
      '不添来客、不记营收、不改评分，一周后回看当时与眼下对照。' +
      '</div>';
    _ppl378Kinds.forEach(function (kind) {
      var step = view.steps[kind];
      var confirming = _ppl378Confirm === kind + ':' + sel.id;
      html += '<div style="display:flex;flex-wrap:wrap;min-width:0">';
      if (confirming) {
        html += '<span style="flex:1 1 220px;min-width:0;margin:4px 0;' +
          'overflow-wrap:anywhere">真要给' + _ppl378Esc(sel.name) +
          step.kindName + '吗？一共 ' + _ppl378Money(step.totalYuan) +
          '，钱从公司现金出。</span>';
        html += '<button type="button" data-ppl378-act="yes|' + kind + '|' +
          _ppl378Esc(encodeURIComponent(sel.id)) + '" style="' +
          _ppl378BtnStyle(false, true) + '">¥ 就这样办</button>';
        html += '<button type="button" data-ppl378-act="no" style="' +
          _ppl378BtnStyle(false, false) + '">✦ 再想想</button>';
      } else {
        html += '<button type="button" data-ppl378-act="ask|' + kind + '|' +
          _ppl378Esc(encodeURIComponent(sel.id)) + '"' +
          (step.can ? '' : ' disabled') + ' style="' +
          _ppl378BtnStyle(!step.can, false) + '">¥ ' + step.kindName +
          ' ' + step.hands + ' 人 · ' +
          _ppl378Money(step.totalYuan) + '</button>';
      }
      html += '</div>';
      html += '<div style="' + _ppl378SubStyle() + ';padding:2px 0">' +
        step.kindName + ' ' + step.hands + ' 人，底钱 ' +
        _ppl378Money(step.baseYuan) + '、每人 ' +
        _ppl378Money(step.perYuan) + ' 共 ' +
        _ppl378Money(step.subYuan) + '；' +
        _ppl378Esc(step.why) + '。</div>';
    });
  }
  /* 一周回看 */
  html += '<div style="' + _ppl378HeadStyle() + '">☰ 一周回看</div>';
  html += '<div style="margin:4px 0;overflow-wrap:anywhere">' +
    _ppl378Esc(view.review.text) + '</div>';
  view.history.slice(0, 6).forEach(function (e) {
    html += '<div style="' + _ppl378SubStyle() + ';padding:2px 0">' +
      _ppl378Esc(e.text) + '</div>';
  });
  html += '</div>';
  return html;
}
function people378Bind(root, rerender) {
  if (!root || !root.querySelectorAll) return;
  var done = function (m) {
    _ppl378Msg = m || '';
    if (typeof rerender === 'function') rerender();
    else if (root) { root.innerHTML = people378CardHTML(); people378Bind(root); }
  };
  root.querySelectorAll('[data-ppl378-act]').forEach(function (b) {
    if (b._ppl378Bound) return; /* 同一按钮绑两次会点一次办两遍 */
    b._ppl378Bound = true;
    b.addEventListener('click', function () {
      var act = String(b.getAttribute('data-ppl378-act') || '');
      var parts = act.split('|');
      var r = null;
      var decode = function (v) {
        try { return decodeURIComponent(v || ''); } catch (e) { return v || ''; }
      };
      if (parts[0] === 'sel') {
        _ppl378SelId = decode(parts[1]);
        _ppl378Confirm = '';
        done('');
        return;
      } else if (parts[0] === 'ask') {
        r = people378Help(decode(parts[2]), parts[1]);
        if (!r || !r.needConfirm) _ppl378Confirm = '';
      } else if (parts[0] === 'yes') {
        r = people378Help(decode(parts[2]), parts[1], true,
          { founderConfirmed: true });
        _ppl378Confirm = '';
      } else if (act === 'no') {
        _ppl378Confirm = '';
        done('先不办，钱还留在公司现金里，班照常排。');
        return;
      }
      done(r && r.msg);
    });
  });
}
/* 总部总览挂载：整张卡摆到眼前，办完事重画。 */
function people378Mount(el, rerender) {
  if (!el || typeof document === 'undefined' || !document.createElement) return false;
  var card = document.createElement('div');
  card.className = 'miniCard glass';
  card.style.marginBottom = '12px';
  card.innerHTML = '<h4>人手不够怎么传到账上</h4><div id="people378CardBox"></div>';
  el.appendChild(card);
  var box = card.querySelector ? card.querySelector('#people378CardBox') : null;
  if (!box) return false;
  var draw = function () {
    box.innerHTML = people378CardHTML();
    people378Bind(box, typeof rerender === 'function' ? rerender : draw);
  };
  draw();
  return true;
}
/* ================= 人手不够怎么传到账上结束 v3.78 ================= */
