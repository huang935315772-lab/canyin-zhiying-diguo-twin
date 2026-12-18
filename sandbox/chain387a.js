/* ================= 装修停业怎么传到账上（sandbox/chain387a.js）v3.87 =================
 * 跨系统完整链新一条：把一家正在装修、半停业施工或刚
 * 重开的店，从关门几天、停业期少卖多少一路摆到账上
 * ——装修投入多少、往后每月摊多少折旧，重开后客流与
 * 口碑眼下什么样，传到门店与集团现金多少，重开招呼
 * 老客与施工盯场验收两头现金摆哪头，店长、施工队、
 * 老客、总部运营四方谁连着谁，一张卡看清；老板亲手
 * 选一件办，钱真从公司现金出、留单号凭证；一个月后
 * 回看当时与眼下对照。
 *   ① 链条只读现账守卫：门店名单只窥视门店原格（店
 *      名、城市、业态、店长、状态、面积、座位、评分、
 *      店况、昨日营收与单量、装修与设计施工原格里的
 *      开工与重开日子、投入、施工样子）；绝不调会补
 *      种子、会清洗的入口，不替别家的账落键。停业少
 *      卖照账上日营收乘停业天数折算摆数，半停业照来
 *      客少一截的现行规矩折算，明说估算、不另扣现金
 *      ——真少卖多少由门店那本账自己记。折旧照装修
 *      投入分五年摊摆数，只记账不扣现金。重开后头一
 *      个月新样子招客照现行规矩摆，评分店况读现账。
 *      公司本月利润守卫读成本那张卡。哪一环读不到明
 *      说暂缺，不编停业天数、不编投入、不编日营收。
 *   ② 亲手干预两件，选一件办：重开招呼老客（店长提
 *      前给老客报信、重开头几天试吃招呼，把停业期散
 *      了的熟客请回来，办事底钱加照装修投入算的跑动
 *      花费，封顶），或施工盯场验收（总部运营陪店长
 *      盯施工队进度、验收整改清单逐项过，底钱加照装
 *      修投入算的花费，封顶）。先问一句、确认了才真
 *      办。钱只从公司现金一处出（misc 科目、挂这家
 *      店编号），单号凭证留一笔。这一笔只记干预本身
 *      与办时快照：当时施工样子、停业天数、还剩几天、
 *      重开日子、装修投入、日营收、停业少卖估算、评
 *      分、店况、座位，往后回看与眼下对照。不改施工
 *      进度、不改重开日子、不改评分与营收（真卖多少
 *      仍走门店那条路），同一笔钱不在两处算；不保证
 *      重开就爆满，没被选中的店一分一毫不动。没在装
 *      修、重开已久的店不花这笔钱，日常经营就够。
 *   ③ 防重复花钱：同一家店隔三十天再办下一回（两件
 *      合算冷却）。装修投入或日营收暂缺、这家店没在
 *      装修也没刚重开、现金不够，整笔不动并明说为什
 *      么。大额另过既有重大事项核对，没确认之前一分
 *      钱不动。
 *   ④ 一个月回看只读现账：每笔记录办时各环读数对眼
 *      下同一家店各环读数，满没满一个月、哪天回看摆
 *      明；近一个月与再往前一个月办过几回、共花多少
 *      对照。只看变化、不把变化都算到这一笔头上。不
 *      另记一份账。
 * 状态挂 GAME.state.cross.chain387a（随全量克隆进存
 * 档，格式仍为 1），懒种子：只看卡、看链条、选店都
 * 不落键，第一次真确认干预才落键；旧档没有这一格照
 * 常打开，开局零变化。读档清洗只认白名单字段：记录
 * 须种类对、店编号与店名样子对、办时确在施工或重开
 * 一个半月内、停业少卖与办事花费照规矩重算对平、单
 * 号样子对且单号里的日子与记录日子对得上、日子不在
 * 往后，重复单号只留一笔；先按日子新旧排好再留最近
 * 六十笔，公司流水里对得上凭证的先留，假记录挤不掉
 * 真记录；同一家店挨得比三十天还近的后到记录不留；
 * 每家店上回日子与次数一律由留下的记录现算，单独塞
 * 进来的假日子不算数、堵不了真干预。文案只写游戏世
 * 界里的事，日期一律年月日，按钮不小于 44px、带字
 * 带形，深玻璃面板浮在城市之上；行与按钮都能折行、
 * 不写死不换行，窄处也不重叠不裁切。
 * 集成（集成组）：
 *   - 拼版清单加本文件一块，并同步 twin 仓库 sandbox/
 *     镜像再拼版；排在 chain386b.js 之后（门店名单、
 *     成本那张卡都守卫读取，未拼入也不报错：读不到
 *     明说暂缺，干预会被婉拒、零副作用）。区块头尾
 *     标记见文件首尾两行；加块时同步把前一区块的
 *     end 改成本文件区块头，本文件区块 end 写后一区
 *     块头；
 *   - 挂载：总部总览加独立容器 chain387aBox，再
 *     chain387aMount(容器) 一行（第二个参数可给整页
 *     重画回调，不给则卡内自重画）；或
 *     chain387aCardHTML() 摆卡 + chain387aBind(root,
 *     rerender) 绑按钮；
 *   - 读档后调 chain387aRestore(存档里的
 *     cross.chain387a，旧档传 undefined 清残留），与
 *     chain386aRestore 同处调用，save.js 照同法加一
 *     行 chain387a（函数不在场时走 _saveForceSubkey
 *     兜底）。只读看现状调 chain387aView()（可传店编
 *     号或店名选一家）。动作入口：chain387aHelp(店编
 *     号, 'care'|'crew') 先问一句、chain387aHelp(店
 *     编号, 种类, true) 确认真办，或统一走
 *     chain387aAct('care'|'crew', 店编号, confirmed)。
 * 函数名查重：chain387a / _ch387a 前缀在 sandbox 内无
 * 重名（2026-12-18 grep 核过，node_modules 除外）。 */
var _ch387aParams = {
  coolDays: 30,           /* 同一家店隔这么久再办下一回 */
  windowDays: 30,         /* 回看对照：近一个月对再往前一个月 */
  entryCap: 60,           /* 干预记录留最近这么多笔 */
  reopenWindowDays: 45,   /* 重开一个半月内才花这笔钱 */
  boostDays: 30,          /* 重开后头一个月新样子招客（与门店装修账同规矩） */
  boostPct: 6,            /* 头一个月来客多约百分之六（同上） */
  halfTrafficPct: 55,     /* 半停业施工来客约剩百分之五十五（同上） */
  deprMonths: 60,         /* 装修投入分五年摊折旧（与公司账同规矩） */
  care: { baseYuan: 1500, renoPct: 0.02, capYuan: 8000 },
  crew: { baseYuan: 2000, renoPct: 0.03, capYuan: 10000 },
  topRows: 8,             /* 卡上先摆最要紧的这么多家 */
};
var _ch387aKinds = ['care', 'crew'];
var _ch387aKindNames = { care: '重开招呼老客', crew: '施工盯场验收' };
var _ch387aPhaseNames = { full: '关门装修', half: '半停业施工',
  reopened: '刚重开', old: '重开已久', none: '没在装修' };
var _ch387aSelId = '';    /* 卡上点选的店，只存页面变量 */
var _ch387aMsg = '';
var _ch387aConfirm = '';  /* 先问一句时记下种类与店，只记在眼前 */
var _ch387aShowAll = false; /* 排行展开全部店，只存页面变量 */

/* ---------- 小工具 ---------- */
function _ch387aEsc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
  });
}
function _ch387aNum(v, lo, hi, dft) {
  var n = +v;
  if (!isFinite(n)) return dft;
  return Math.max(lo, Math.min(hi, n));
}
function _ch387aRound1(n) { return Math.round((+n || 0) * 10) / 10; }
function _ch387aDay() {
  try {
    var d = +GAME.state.time.day;
    if (isFinite(d) && d >= 1 && d <= 100000) return Math.floor(d);
  } catch (e) {}
  try { return (typeof gDay !== 'undefined' && isFinite(+gDay)) ? Math.floor(+gDay) : 214; }
  catch (e) { return 214; }
}
/* 日历锚点：第 1 天 = 2026年5月4日（store.js 唯一来源） */
function _ch387aDate(day) {
  try { if (typeof fmtDate === 'function') return fmtDate(day); } catch (e) {}
  var dt = new Date(2026, 4, 4 + (Math.floor(day) - 1));
  return dt.getFullYear() + '年' + (dt.getMonth() + 1) + '月' + dt.getDate() + '日';
}
function _ch387aYmd(day) {
  var dt = new Date(2026, 4, 4 + (Math.floor(day) - 1));
  try { if (typeof gameDate === 'function') dt = gameDate(day); } catch (e) {}
  return dt.getFullYear() + String(dt.getMonth() + 1).padStart(2, '0') +
    String(dt.getDate()).padStart(2, '0');
}
function _ch387aMoney(yuan) {
  var n = Math.round(+yuan || 0);
  return (n < 0 ? '-¥' : '¥') + Math.abs(n).toLocaleString('zh-CN');
}
function _ch387aState() {
  try {
    return (typeof GAME !== 'undefined' && GAME && GAME.state &&
      typeof GAME.state === 'object') ? GAME.state : null;
  } catch (e) { return null; }
}
function _ch387aIsObj(v) { return !!v && typeof v === 'object' && !Array.isArray(v); }
/* 账上读到的数：是有限数才认，读不到返回 null（暂缺，不编） */
function _ch387aReadNum(v, lo, hi) {
  if (typeof v !== 'number' || !isFinite(v)) return null;
  if (v < lo || v > hi) return null;
  return v;
}
function _ch387aCash() {
  var st = _ch387aState();
  var c = st && st.money ? st.money.cash : null;
  return (typeof c === 'number' && isFinite(c)) ? c : null;
}
function _ch387aReject(reason, msg, extra) {
  var r = { ok: false, reason: reason, msg: msg };
  if (extra) Object.keys(extra).forEach(function (k) { r[k] = extra[k]; });
  _ch387aMsg = msg;
  return r;
}
function _ch387aKindId(v) {
  if (_ch387aKinds.indexOf(v) >= 0) return v;
  var hit = null;
  _ch387aKinds.forEach(function (k) {
    if (_ch387aKindNames[k] === v) hit = k;
  });
  return hit;
}
function _ch387aBadId(id) {
  return id == null || String(id) === '' || String(id) === '__proto__' ||
    String(id) === 'constructor' || String(id) === 'prototype' ||
    !/^[\w-]{1,64}$/.test(String(id));
}
/* 办事花费：底钱加照装修投入算的跑动花费，封顶；清洗
 * 时照同一规矩重算对平。 */
function _ch387aCost(kind, renoCostYuan) {
  var kp = _ch387aParams[kind];
  var basis = Math.max(0, Math.round(+renoCostYuan || 0));
  var sub = Math.round(basis * kp.renoPct / 100) * 100;
  var total = Math.min(kp.capYuan, kp.baseYuan + sub);
  return { baseYuan: kp.baseYuan, subYuan: total - kp.baseYuan,
    totalYuan: total };
}
/* 停业少卖估算：关门照日营收乘停业天数，半停业照来客
 * 少掉的那截算；施工样子或天数暂缺返回 null 明说暂
 * 缺。清洗时照同一规矩重算对平。 */
function _ch387aLostRev(mode, closeDays, dailyRevYuan) {
  if ((mode !== 'full' && mode !== 'half') ||
      !(closeDays > 0) || !(dailyRevYuan > 0)) return null;
  var pct = mode === 'half'
    ? (100 - _ch387aParams.halfTrafficPct) / 100 : 1;
  return Math.min(1000000000, Math.round(dailyRevYuan * closeDays * pct));
}
function _ch387aMonthlyDepr(renoCostYuan) {
  if (!(renoCostYuan > 0)) return null;
  return Math.round(renoCostYuan / _ch387aParams.deprMonths);
}

/* ---------- 状态：懒种子只看不落键、坏档清洗 ---------- */
function _ch387aHasState() {
  try {
    return !!(typeof GAME !== 'undefined' && GAME.state && GAME.state.cross &&
      GAME.state.cross.chain387a &&
      typeof GAME.state.cross.chain387a === 'object' &&
      !Array.isArray(GAME.state.cross.chain387a));
  } catch (e) { return false; }
}
function _ch387aBlank(today) {
  var stores = {};
  try { Object.setPrototypeOf(stores, null); } catch (e) {}
  return { v: 1, seq: 0, engagedDay: today, stores: stores, entries: [], agg: [] };
}
function _ch387aNextSeq(st0) {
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
 * 件、当时停业几天、装修投入多少；清洗留记录时这类先
 * 留。 */
function _ch387aJournalVerified() {
  var hits = [];
  var st = _ch387aState();
  var journal = st && st.money ? st.money.journal : null;
  if (!Array.isArray(journal)) return hits;
  journal.forEach(function (e) {
    if (!e || typeof e !== 'object') return;
    var memo = String(e.memo || '');
    var kind = memo.indexOf('重开招呼老客 ') === 0 ? 'care'
      : memo.indexOf('施工盯场验收 ') === 0 ? 'crew' : '';
    if (!kind) return;
    var m = /ZX-(\d{8})-(\d{3,9})(?!\d)/.exec(memo);
    if (!m) return;
    var hM = / 停业 (\d+) 天 装修投入 ¥([\d,]+)（单号 /.exec(memo);
    var biz = (e.bizRef && typeof e.bizRef === 'object' &&
      !Array.isArray(e.bizRef)) ? e.bizRef : null;
    if (!biz || biz.type !== 'chain387a' || biz.id == null) return;
    hits.push({
      docNo: m[0], kind: kind,
      day: Math.floor(_ch387aNum(e.day, 0, 100000, 0)),
      amountYuan: Math.round(-_ch387aNum(e.amountC, -10000000000000, 0, 0) / 100),
      closeDays: hM ? +hM[1] : null,
      renoCostYuan: hM ? +hM[2].replace(/,/g, '') : null,
      bizId: String(biz.id),
    });
  });
  /* v4.21审计：办事费退回同单号抵消凭证，已退款不复活、不占冷却；
   * 单号序号仍认原凭证防重用。 */
  journal.forEach(function (e) {
    if (!e || typeof e !== 'object') return;
    var rm = /^办事费退回（单号 ([A-Z]{2}-\d{8}-\d{3,9})）$/
      .exec(String(e.memo || ''));
    if (!rm) return;
    var biz = (e.bizRef && typeof e.bizRef === 'object' &&
      !Array.isArray(e.bizRef)) ? e.bizRef : null;
    if (!biz || biz.type !== 'chain387a' || biz.id == null) return;
    var amt = _ch387aNum(e.amountC, 0, 10000000000000, 0);
    for (var i = 0; i < hits.length; i++) {
      if (!hits[i].refunded && hits[i].docNo === rm[1] &&
          hits[i].bizId === String(biz.id) &&
          Math.round(amt / 100) === hits[i].amountYuan) {
        hits[i].refunded = true;
        break;
      }
    }
  });
  return hits;
}
/* 流水覆盖得到这天没有：总账在场且这天没被滚动淘汰，
 * 真办过的必在流水里留凭证；对不上凭证的记录是假的，
 * 不留、不设冷却。总账不在场或这天已被淘汰，验不了，
 * 不拿它卡记录。 */
function _ch387aJournalCovered(day) {
  var st = _ch387aState();
  var money = st && _ch387aIsObj(st.money) ? st.money : null;
  if (!money || !Array.isArray(money.journal)) return false;
  try {
    if (typeof LEDGER === 'undefined' || !LEDGER ||
        typeof LEDGER.post !== 'function') return false;
  } catch (e) { return false; }
  var dropped = +money.journalDroppedDay;
  return !(isFinite(dropped) && dropped >= day);
}
/* 坏档清洗：只认白名单字段。记录须种类对、店编号与店
 * 名样子对、办时确在施工或重开一个半月内、停业少卖
 * 与办事花费照规矩重算对平、单号样子对且单号里的日
 * 子与记录日子对得上、日子不在往后。合格记录先全筛
 * 出来再排新旧截断，前面堆多少垃圾也挤不掉真记录；
 * 重复单号在流水验真排序之后才去重，同单号优先留流
 * 水对得上的那笔。同一家店挨得比三十天还近的后到记
 * 录不留；每家店上回日子与次数由留下的记录现算，单
 * 独塞的假日子不算数。只清洗已有状态，不给旧档添格。 */
function _ch387aClean(st) {
  if (!st || typeof st !== 'object' || Array.isArray(st)) return null;
  var today = _ch387aDay();
  var P = _ch387aParams;
  var hits = _ch387aJournalVerified();
  var entries = [];
  (Array.isArray(st.entries) ? st.entries : [])
    .forEach(function (o) {
      if (!o || typeof o !== 'object' || Array.isArray(o)) return;
      var kind = _ch387aKindId(o.kind);
      if (!kind || _ch387aBadId(o.storeId)) return;
      var storeName = String(o.storeName || '').trim();
      if (!storeName || storeName.length > 60 || /[<>]/.test(storeName)) return;
      var phase = String(o.phaseBefore || '');
      if (['full', 'half', 'reopened'].indexOf(phase) < 0) return;
      var mode = String(o.modeBefore || '');
      if (['full', 'half', 'unknown'].indexOf(mode) < 0) return;
      if ((phase === 'full' && mode !== 'full') ||
          (phase === 'half' && mode !== 'half')) return;
      var opt = function (v, lo, hi, round1) {
        if (v == null) return null;
        var n = _ch387aReadNum(v, lo, hi);
        if (n == null) return undefined;
        return round1 ? _ch387aRound1(n) : Math.round(n);
      };
      var closeDays = opt(o.closeDaysBefore, 1, 90, false);
      var remainDays = opt(o.remainDaysBefore, 0, 90, false);
      var reopenDay = opt(o.reopenDayBefore, 1, 100000, false);
      var rating = opt(o.ratingBefore, 0, 5, true);
      var health = opt(o.healthBefore, 0, 100, false);
      var seats = opt(o.seatsBefore, 0, 10000, false);
      var lostRev = opt(o.lostRevBefore, 0, 1000000000, false);
      if (closeDays === undefined || remainDays === undefined ||
          reopenDay === undefined || rating === undefined ||
          health === undefined || seats === undefined ||
          lostRev === undefined) return;
      var day = Math.round(_ch387aNum(o.day, 0, 100000, 0));
      if (!(day >= 1) || day > today) return;
      /* 办时须确在施工或重开一个半月内，重开已久还花钱
       * 的记录是假的 */
      if (phase === 'reopened') {
        if (reopenDay == null || reopenDay > day ||
            day - reopenDay > P.reopenWindowDays) return;
      } else if (reopenDay == null || reopenDay < day) return;
      var renoCost = Math.round(_ch387aNum(o.renoCostBefore, 0, 100000000, 0));
      var dailyRev = Math.round(_ch387aNum(o.dailyRevBefore, 0, 100000000, 0));
      if (!(renoCost > 0) || !(dailyRev > 0)) return;
      if (lostRev !== _ch387aLostRev(mode, closeDays, dailyRev)) return;
      if (Math.round(_ch387aNum(o.basisYuan, 0, 1e12, 0)) !== renoCost) return;
      var cost = _ch387aCost(kind, renoCost);
      if (Math.round(_ch387aNum(o.baseYuan, 0, 1e12, 0)) !== cost.baseYuan ||
          Math.round(_ch387aNum(o.subYuan, 0, 1e12, 0)) !== cost.subYuan ||
          Math.round(_ch387aNum(o.totalYuan, 0, 1e12, 0)) !== cost.totalYuan) return;
      var docNo = String(o.docNo || '');
      var m = /^ZX-(\d{8})-(\d{3,9})$/.exec(docNo);
      if (!m || m[1] !== _ch387aYmd(day)) return;
      entries.push({
        id: 'chain387a-' + (+m[2]), docNo: docNo, kind: kind,
        kindName: _ch387aKindNames[kind],
        storeId: String(o.storeId), storeName: storeName,
        phaseBefore: phase, modeBefore: mode,
        closeDaysBefore: closeDays, remainDaysBefore: remainDays,
        reopenDayBefore: reopenDay,
        renoCostBefore: renoCost, dailyRevBefore: dailyRev,
        lostRevBefore: lostRev, ratingBefore: rating,
        healthBefore: health, seatsBefore: seats,
        basisYuan: renoCost,
        baseYuan: cost.baseYuan, subYuan: cost.subYuan,
        totalYuan: cost.totalYuan,
        day: day, basis: String(o.basis || '').slice(0, 240),
        seqNo: +m[2], verified: false,
      });
    });
  /* 公司流水一笔只认一笔记录：认领绑流水上的 bizRef
   * （店编号对上）加单号、日子、金额、摘要里的种类、
   * 停业天数与装修投入，假记录换一家店、换个种类抢不
   * 到真记录那笔流水；认领次序按记录内容定死，不靠存
   * 档里摆的先后。停业天数暂缺的记录摘要里记零天。 */
  var hitsByDoc = Object.create(null);
  hits.forEach(function (h) {
    if (!h.refunded) (hitsByDoc[h.docNo] || (hitsByDoc[h.docNo] = [])).push(h);
  });
  entries.forEach(function (e) { e._sortKey = JSON.stringify(e); });
  entries.slice().sort(function (a, b) {
    if (a.seqNo !== b.seqNo) return a.seqNo - b.seqNo;
    return a._sortKey < b._sortKey ? -1 : a._sortKey > b._sortKey ? 1 : 0;
  }).forEach(function (e) {
    var bucket = hitsByDoc[e.docNo] || [];
    for (var i = 0; i < bucket.length; i++) {
      if (bucket[i].docNo === e.docNo && bucket[i].day === e.day &&
          bucket[i].amountYuan === e.totalYuan &&
          bucket[i].bizId === e.storeId && bucket[i].kind === e.kind &&
          bucket[i].closeDays === (e.closeDaysBefore || 0) &&
          bucket[i].renoCostYuan === e.renoCostBefore) {
        bucket.splice(i, 1);
        e.verified = true;
        break;
      }
    }
  });
  entries.forEach(function (e) { delete e._sortKey; });
  entries = entries.filter(function (e) {
    return e.verified || !_ch387aJournalCovered(e.day);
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
  var _aggSrc425 = entries.slice(); /* v4.25 聚合源：截断前合格记录 */
  /* 截断先保每家店最近一笔、至多留上限四倍：店多记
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
  /* 每家最近一笔至多留上限四倍：按已排好的先后（验真
   * 在前、日子新在前）取，坏档塞十万家也放大不了。 */
  var kept = [];
  var keptSet = new Set();
  var keptDays = Object.create(null);
  var keepOne = function (e) {
    kept.push(e); keptSet.add(e);
    (keptDays[e.storeId] || (keptDays[e.storeId] = [])).push(e.day);
  };
  entries.forEach(function (e) {
    if (kept.length >= P.entryCap * 4) return;
    if (latestByStore[e.storeId] === e) keepOne(e);
  });
  entries.forEach(function (e) {
    if (kept.length >= P.entryCap || keptSet.has(e)) return;
    var days = keptDays[e.storeId] || [];
    var clash = days.some(function (d) {
      return Math.abs(d - e.day) < P.coolDays;
    });
    if (!clash) keepOne(e);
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
  /* v4.25 P2-4：review 聚合计数防 entryCap 丢——被截断但不与
   * 留存记录冷却相撞的合格记录，聚合留单号/日子/金额（只留
   * 近两个回看窗），回看计数不因记录截断缩水；上回落档的
   * 聚合须流水验真或流水已滚动淘汰才留，假聚合不留，已退
   * 款的不复活。 */
  var _agg425 = [];
  var _aggSeen425 = Object.create(null);
  var _keptDoc425 = Object.create(null);
  entries.forEach(function (e) { _keptDoc425[e.docNo] = true; });
  var _aggPush425 = function (docNo, day, totalYuan) {
    if (_aggSeen425[docNo] || _keptDoc425[docNo]) return;
    if (!(day > today - P.windowDays * 2) || day > today) return;
    if (!(totalYuan > 0) || totalYuan > 100000000) return;
    _aggSeen425[docNo] = true;
    _agg425.push({ docNo: docNo, day: day, totalYuan: totalYuan });
    var _s425 = +(String(docNo).match(/-(\d{3,9})$/) || [])[1];
    if (_s425 >= 1) seq = Math.max(seq, _s425);
  };
  var _clash425 = entries.slice();
  (_aggSrc425 || []).slice().sort(function (a, b) {
    return b.day - a.day || b.seqNo - a.seqNo;
  }).forEach(function (e) {
    if (_keptDoc425[e.docNo]) return;
    var _id425 = e.storeId != null ? e.storeId : e.dishId;
    var _bad425 = _clash425.some(function (k) {
      var _kid425 = k.storeId != null ? k.storeId : k.dishId;
      return _kid425 === _id425 && Math.abs(k.day - e.day) < P.coolDays;
    });
    if (_bad425) return;
    _clash425.push(e);
    _aggPush425(e.docNo, e.day, e.totalYuan);
  });
  var _st425 = _ch387aState();
  var _mo425 = _st425 && _ch387aIsObj(_st425.money) ? _st425.money : null;
  (Array.isArray(st.agg) ? st.agg : []).forEach(function (a) {
    if (!a || typeof a !== 'object' || Array.isArray(a)) return;
    var docNo = String(a.docNo || '');
    if (!/^[A-Z]{2}-\d{8}-\d{3,9}$/.test(docNo)) return;
    var day = Math.round(+a.day);
    var totalYuan = Math.round(+a.totalYuan);
    if (!isFinite(day) || !isFinite(totalYuan)) return;
    if (hits.some(function (h) {
      return h.docNo === docNo && h.refunded;
    })) return;
    var _hit425 = hits.some(function (h) {
      return h.docNo === docNo && h.day === day &&
        h.amountYuan === totalYuan && !h.refunded;
    });
    var _drop425 = _mo425 ? +_mo425.journalDroppedDay : NaN;
    if (!_hit425 && _mo425 && Array.isArray(_mo425.journal) &&
        !(isFinite(_drop425) && _drop425 >= day)) return;
    _aggPush425(docNo, day, totalYuan);
  });
  _agg425.sort(function (a, b) { return b.day - a.day; });
  if (_agg425.length > 10000) _agg425 = _agg425.slice(0, 10000);
  return {
    v: 1, seq: seq,
    engagedDay: Math.min(today,
      Math.round(_ch387aNum(st.engagedDay, 0, 100000, 0))),
    stores: storeRecs, entries: entries, agg: _agg425,
  };
}
function _ch387aPeek() {
  if (!_ch387aHasState()) return null;
  try {
    var clean = _ch387aClean(GAME.state.cross.chain387a);
    if (clean) GAME.state.cross.chain387a = clean;
    return clean;
  } catch (e) { return null; }
}
function _ch387aEnsure() {
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return null;
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object' ||
      Array.isArray(GAME.state.cross)) {
    GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  if (!_ch387aHasState()) GAME.state.cross.chain387a = _ch387aBlank(_ch387aDay());
  return _ch387aPeek();
}
/* 读档后以存档为准：传存档里的 chain387a，旧档传
 * undefined 删掉残留，不串档。 */
function chain387aRestore(saved) {
  if (arguments.length === 0) return _ch387aPeek();
  _ch387aMsg = ''; _ch387aConfirm = ''; _ch387aSelId = '';
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return null;
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object' ||
      Array.isArray(GAME.state.cross)) {
    GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  if (saved && typeof saved === 'object' && !Array.isArray(saved)) {
    GAME.state.cross.chain387a =
      _ch387aClean(JSON.parse(JSON.stringify(saved)));
  } else {
    delete GAME.state.cross.chain387a;
  }
  return _ch387aPeek();
}

/* ---------- 读现账（只读，不落键、不替别家的账落键） ---------- */
/* 公司本月利润：守卫读成本那张卡的公司口径，读不到明
 * 说暂缺，不编利润。 */
function _ch387aCompanyProfit() {
  try {
    if (typeof cost354CompanyView !== 'function') return null;
    var pv = cost354CompanyView();
    if (!pv || !pv.known || pv.profitC == null ||
        !isFinite(+pv.profitC)) return null;
    return { ymTxt: String(pv.ymTxt || ''),
      profitYuan: Math.round(+pv.profitC / 100),
      profitPct: pv.profitPct == null ? null : +pv.profitPct };
  } catch (e) { return null; }
}
/* 一家店的装修这一串：施工样子、停业天数、少卖多少、
 * 投入与折旧、重开后客流口碑。只窥视门店原格，装修
 * 原格不在场明说暂缺，绝不调会补种子的入口。 */
function _ch387aRow(s, today) {
  var ld = _ch387aIsObj(s.lastDay) ? s.lastDay : {};
  var lastRev = _ch387aReadNum(ld.revenue, 0, 100000000);
  var todayRev = _ch387aReadNum(s.revenue, 0, 100000000);
  var dailyRev = lastRev > 0 ? Math.round(lastRev)
    : todayRev > 0 ? Math.round(todayRev) : null;
  var dailyRevSrc = lastRev > 0 ? '昨日结算' : todayRev > 0 ? '今日' : '';
  var ordersRaw = lastRev > 0 ? _ch387aReadNum(ld.orders, 0, 1000000)
    : _ch387aReadNum(s.todayCust, 0, 1000000);
  var reno = _ch387aIsObj(s.reno) ? s.reno : null;
  var proj = _ch387aIsObj(s.designProject) ? s.designProject : null;
  var design = _ch387aIsObj(s.design) ? s.design : null;
  var dayOf = function (v) {
    var n = _ch387aReadNum(v, 1, 100000);
    return n == null ? null : Math.floor(n);
  };
  var costOf = function (v) {
    var n = _ch387aReadNum(v, 0, 100000000);
    return n > 0 ? Math.round(n) : null;
  };
  /* 施工中优先：关门装修看 reno 原格，设计施工看
   * designProject 原格（半停业照常开门）；重开日子已
   * 到的按刚重开看，不等牌子翻过来。 */
  var phase = 'none', mode = 'unknown';
  var startDay = null, reopenDay = null, renoCost = null;
  var constructing = false;
  if (proj && dayOf(proj.reopenDay) != null &&
      dayOf(proj.reopenDay) > today) {
    constructing = true;
    mode = proj.mode === 'half' ? 'half' : 'full';
    phase = mode;
    startDay = dayOf(proj.startDay);
    reopenDay = dayOf(proj.reopenDay);
    renoCost = costOf(proj.cost);
  } else if (reno && reno.status === '施工中' &&
      dayOf(reno.reopenDay) != null && dayOf(reno.reopenDay) > today) {
    constructing = true;
    mode = 'full'; phase = 'full';
    startDay = dayOf(reno.startDay);
    reopenDay = dayOf(reno.reopenDay);
    renoCost = costOf(reno.cost);
  } else {
    var doneDay = null;
    [reno && reno.lastDoneDay, reno && reno.doneDay,
     design && design.doneDay,
     proj && proj.reopenDay, reno && reno.reopenDay]
      .forEach(function (v) {
        var d = dayOf(v);
        if (d != null && d <= today &&
            (doneDay == null || d > doneDay)) doneDay = d;
      });
    if (doneDay != null) {
      reopenDay = doneDay;
      phase = today - doneDay <= _ch387aParams.reopenWindowDays
        ? 'reopened' : 'old';
      if (reno && dayOf(reno.reopenDay) === doneDay) {
        mode = 'full';
        startDay = dayOf(reno.startDay);
        renoCost = costOf(reno.cost);
      } else if (proj && dayOf(proj.reopenDay) === doneDay) {
        mode = proj.mode === 'half' ? 'half' : 'full';
        startDay = dayOf(proj.startDay);
        renoCost = costOf(proj.cost);
      } else {
        renoCost = costOf(reno && reno.cost) ||
          costOf(design && design.cost);
      }
    }
  }
  var closeDays = (startDay != null && reopenDay != null &&
    reopenDay > startDay && reopenDay - startDay <= 90)
    ? reopenDay - startDay : null;
  var remainDays = constructing && reopenDay != null
    ? Math.min(90, Math.max(0, reopenDay - today)) : null;
  var elapsedDays = constructing && startDay != null
    ? Math.max(0, today - startDay) : null;
  var sinceReopen = reopenDay != null && !constructing
    ? today - reopenDay : null;
  var lostRev = _ch387aLostRev(mode, closeDays, dailyRev);
  var monthlyDepr = _ch387aMonthlyDepr(renoCost);
  var accumDepr = null, bookYuan = null;
  if (renoCost != null && sinceReopen != null && sinceReopen >= 0) {
    var months = Math.min(_ch387aParams.deprMonths,
      Math.floor(sinceReopen / 30));
    accumDepr = Math.min(renoCost, monthlyDepr * months);
    bookYuan = renoCost - accumDepr;
  }
  var rating0 = _ch387aReadNum(s.rating, 0, 5);
  var health0 = _ch387aReadNum(s.health, 0, 100);
  var rawName = String(s.name || '').trim().slice(0, 60);
  var row = {
    id: String(s.id), rawId: s.id,
    name: rawName || '没名字的店',
    nameOk: !!rawName && !/[<>]/.test(rawName),
    city: String(s.city || '').trim().slice(0, 20),
    kind: String(s.kind || '').trim().slice(0, 20),
    mgr: String(s.mgr || '').trim().slice(0, 24),
    status: String(s.status || '营业中').slice(0, 20),
    open: !s.status || s.status === '营业中',
    area: _ch387aReadNum(s.area, 0, 100000) == null
      ? null : Math.round(s.area),
    seats: _ch387aReadNum(s.seats, 0, 10000) == null
      ? null : Math.round(s.seats),
    rating: rating0 == null ? null : _ch387aRound1(rating0),
    health: health0 == null ? null : Math.round(health0),
    phase: phase, phaseName: _ch387aPhaseNames[phase],
    mode: mode, constructing: constructing,
    eligible: phase === 'full' || phase === 'half' ||
      phase === 'reopened',
    startDay: startDay,
    startTxt: startDay == null ? '' : _ch387aDate(startDay),
    reopenDay: reopenDay,
    reopenTxt: reopenDay == null ? '' : _ch387aDate(reopenDay),
    closeDays: closeDays, remainDays: remainDays,
    elapsedDays: elapsedDays, sinceReopen: sinceReopen,
    inBoost: sinceReopen != null && sinceReopen >= 0 &&
      sinceReopen < _ch387aParams.boostDays,
    renoCostYuan: renoCost,
    dailyRevYuan: dailyRev, dailyRevSrc: dailyRevSrc,
    orders: ordersRaw > 0 ? Math.round(ordersRaw) : null,
    netProfitYuan: _ch387aReadNum(ld.netProfit, -100000000, 100000000) == null
      ? null : Math.round(ld.netProfit),
    lostRevYuan: lostRev,
    monthlyDeprYuan: monthlyDepr,
    accumDeprYuan: accumDepr, bookYuan: bookYuan,
    helpCount: 0, lastDay: 0, lastTxt: '', nextDay: 0, nextTxt: '',
    missing: [],
  };
  if (phase === 'none') row.missing.push('装修记录');
  if (row.eligible && closeDays == null) row.missing.push('停业天数');
  if (row.eligible && renoCost == null) row.missing.push('装修投入');
  if (dailyRev == null) row.missing.push('日营收');
  if (row.rating == null) row.missing.push('评分');
  return row;
}
function _ch387aBook(today, st) {
  var state = _ch387aState();
  var list = state && _ch387aIsObj(state.stores) &&
    Array.isArray(state.stores.list) ? state.stores.list : null;
  var book = { known: false, rows: [], storeCount: null,
    openCount: null, constructingCount: 0, reopenedCount: 0,
    renoCostTotal: null, lostRevTotal: null,
    totalDailyRevYuan: null, missing: [] };
  if (!list) {
    book.missing = ['门店名单', '装修记录', '日营收'];
    return book;
  }
  var seen = Object.create(null);
  var costSum = 0, costKnown = 0, lostSum = 0, lostKnown = 0;
  var revSum = 0, revKnown = 0;
  list.slice(0, 1000).forEach(function (s) {
    if (!_ch387aIsObj(s) || _ch387aBadId(s.id)) return;
    var key = String(s.id);
    if (seen[key]) return;
    seen[key] = true;
    var row = _ch387aRow(s, today);
    var rec = st && st.stores ? st.stores[key] : null;
    if (rec) {
      row.helpCount = rec.count;
      row.lastDay = rec.lastDay;
      row.lastTxt = rec.lastDay ? _ch387aDate(rec.lastDay) : '';
      row.nextDay = rec.lastDay ? rec.lastDay + _ch387aParams.coolDays : 0;
      row.nextTxt = row.nextDay > today ? _ch387aDate(row.nextDay) : '';
    }
    if (row.constructing) book.constructingCount++;
    if (row.phase === 'reopened') book.reopenedCount++;
    if (row.eligible && row.renoCostYuan != null) {
      costSum += row.renoCostYuan; costKnown++;
    }
    if (row.eligible && row.lostRevYuan != null) {
      lostSum += row.lostRevYuan; lostKnown++;
    }
    if (row.open && row.dailyRevYuan != null) {
      revSum += row.dailyRevYuan; revKnown++;
    }
    book.rows.push(row);
  });
  book.storeCount = book.rows.length;
  book.openCount = book.rows.filter(function (r) { return r.open; }).length;
  book.known = book.storeCount > 0;
  if (costKnown) book.renoCostTotal = costSum;
  if (lostKnown) book.lostRevTotal = lostSum;
  if (revKnown) book.totalDailyRevYuan = revSum;
  /* 施工中的排最前（越快重开越靠前），刚重开的其次，
   * 重开已久与没在装修的排后面 */
  var rank = { full: 0, half: 0, reopened: 1, old: 2, none: 3 };
  book.rows.sort(function (a, b) {
    if (rank[a.phase] !== rank[b.phase]) return rank[a.phase] - rank[b.phase];
    if (a.constructing && b.constructing &&
        a.remainDays !== b.remainDays) {
      return (a.remainDays == null ? 999 : a.remainDays) -
        (b.remainDays == null ? 999 : b.remainDays);
    }
    if (a.phase === 'reopened' && b.phase === 'reopened' &&
        a.sinceReopen !== b.sinceReopen) {
      return a.sinceReopen - b.sinceReopen;
    }
    return (b.dailyRevYuan || 0) - (a.dailyRevYuan || 0);
  });
  if (!book.storeCount) book.missing.push('门店名单');
  else if (!book.constructingCount && !book.reopenedCount) {
    book.missing.push('正在装修或刚重开的店');
  }
  return book;
}
/* 干预一回的账：照装修投入算办事花费，能不能办、为什
 * 么不能，都在这里说清。 */
function _ch387aStep(row, kind, today, cash) {
  var cost = row && row.renoCostYuan > 0
    ? _ch387aCost(kind, row.renoCostYuan)
    : { baseYuan: _ch387aParams[kind].baseYuan, subYuan: 0, totalYuan: 0 };
  var why = '';
  if (!row) why = '没认出这是哪家店';
  else if (_ch387aBadId(row.id) || !row.nameOk) {
    why = '这家店的编号或名字暂缺，先把门店账记细了再办';
  } else if (row.phase === 'none') {
    why = row.name + '装修记录暂缺，没在装修也没刚重开，不凭空花钱';
  } else if (row.phase === 'old') {
    why = row.name + row.reopenTxt + '重开、已经 ' + row.sinceReopen +
      ' 天了，眼下' + _ch387aKindNames[kind] +
      '是白花钱，日常经营就够了';
  } else if (row.renoCostYuan == null || row.dailyRevYuan == null) {
    why = row.name + '的装修投入、日营收有一格暂缺，' +
      '先把账记细了再办，免得闭着眼睛花钱';
  } else if (row.nextDay > today) {
    why = '上回' + row.lastTxt + '刚给这家店办过，' +
      row.nextTxt + '之后再办下一回';
  } else if (cash == null) why = '公司现金的账还没对上，先不办';
  else if (cash < cost.totalYuan) {
    why = '这一回要花 ' + _ch387aMoney(cost.totalYuan) +
      '，公司现金只有 ' + _ch387aMoney(cash) + '，还差 ' +
      _ch387aMoney(cost.totalYuan - cash);
  }
  return {
    kind: kind, kindName: _ch387aKindNames[kind],
    baseYuan: cost.baseYuan, subYuan: cost.subYuan,
    totalYuan: cost.totalYuan,
    basisYuan: row ? row.renoCostYuan : null,
    can: !why, why: why || '现在就可以办',
  };
}
/* 选中店的链条逐环摆：每一环读数与一句话，读不到明
 * 说暂缺；现金摆哪头与四方关系各占一环。 */
function _ch387aChain(row, group) {
  var steps = [];
  if (!row) return steps;
  var P = _ch387aParams;
  var mgrTxt = row.mgr ? '店长' + row.mgr : '这家店的店长';
  /* 一、关门几天 */
  var closeText, closeValue;
  if (row.phase === 'none') {
    closeText = row.name + '装修记录暂缺：没记着哪天动工、' +
      '关门几天，不编停业；真动工装修了这里就会摆出来。' +
      '眼下' + row.status +
      (row.dailyRevYuan != null
        ? '，日营收约 ' + _ch387aMoney(row.dailyRevYuan) +
          '（' + row.dailyRevSrc + '）' : '，日营收暂缺') + '。';
    closeValue = '暂缺';
  } else if (row.constructing) {
    closeText = row.name + (row.city ? '在' + row.city : '') +
      (row.startTxt ? '，' + row.startTxt + '动工' : '，动工日子暂缺') +
      (row.closeDays != null
        ? '，这一摊工一共 ' + row.closeDays + ' 天' : '，一共几天暂缺') +
      (row.phase === 'half'
        ? '，半边店面围着施工、照常开门，来客少一截'
        : '，关门停业，客人进不来') +
      '，' + row.reopenTxt + '重开，还剩 ' + row.remainDays + ' 天' +
      (row.elapsedDays != null ? '（已经施工 ' + row.elapsedDays + ' 天）' : '') +
      '。' + mgrTxt + '守着工地与钥匙，施工队赶工期，' +
      '总部运营盯着重开日子别往后拖——多拖一天，就多一天没进账。';
    closeValue = row.closeDays == null ? '还剩 ' + row.remainDays + ' 天'
      : '停业 ' + row.closeDays + ' 天 · 还剩 ' + row.remainDays + ' 天';
  } else {
    closeText = row.name + (row.city ? '在' + row.city : '') +
      (row.startTxt ? '，' + row.startTxt + '动工' : '') +
      (row.closeDays != null
        ? '，这一摊工一共 ' + row.closeDays + ' 天' : '，停业几天暂缺') +
      '，' + row.reopenTxt + '重开，到今天 ' + row.sinceReopen + ' 天' +
      (row.phase === 'old'
        ? '。新样子客人已经看够了，眼下靠日常经营站稳。'
        : '。刚重开这阵子，老客回来瞧新样子，新客顺路进来尝鲜，' +
          '招呼得好不好，这一个月就见分晓。');
    closeValue = row.closeDays == null
      ? '重开 ' + row.sinceReopen + ' 天'
      : '停业 ' + row.closeDays + ' 天 · 重开 ' + row.sinceReopen + ' 天';
  }
  steps.push({ key: 'close', label: '一、关门停业几天',
    known: row.phase !== 'none' && row.closeDays != null,
    value: closeValue, text: closeText });
  /* 二、停业期少卖多少 */
  var lostText;
  if (row.lostRevYuan == null) {
    lostText = row.name + '停业少卖多少暂缺：' +
      (row.phase === 'none' ? '装修记录'
        : row.closeDays == null ? '停业天数'
        : row.dailyRevYuan == null ? '日营收' : '施工样子') +
      '有一格没记上，先算不了，不拿零冒充。';
  } else {
    lostText = row.name + '日营收约 ' + _ch387aMoney(row.dailyRevYuan) +
      '（' + row.dailyRevSrc + '）' +
      (row.orders != null ? '、一天约 ' + row.orders + ' 单' : '') +
      '，停业 ' + row.closeDays + ' 天' +
      (row.mode === 'half'
        ? '半停业来客约剩百分之' + P.halfTrafficPct + '，少卖约 '
        : '关门没进账，少卖约 ') +
      _ch387aMoney(row.lostRevYuan) + '（估算）。' +
      (row.constructing
        ? '这截营收眼下正一天天漏着，工期拖一天就多漏一天；' +
          '房租人工照旧走，少卖的不只是营收。'
        : '这截已经漏过去了，重开后卖得再好也补不回停业那几天，' +
          '只能靠往后多招呼客人慢慢挣回来。') +
      '真少卖多少由门店那本账记，这里不另扣现金。';
  }
  steps.push({ key: 'lost', label: '二、停业期少卖多少',
    known: row.lostRevYuan != null,
    value: row.lostRevYuan == null ? '暂缺'
      : '少卖约 ' + _ch387aMoney(row.lostRevYuan),
    text: lostText });
  /* 三、装修投入与折旧 */
  var deprText;
  if (row.renoCostYuan == null) {
    deprText = row.name + '装修投入暂缺，花了多少、往后每月摊多少' +
      '折旧先算不了，不编投入。';
  } else {
    deprText = row.name + '这一摊装修投入 ' +
      _ch387aMoney(row.renoCostYuan) +
      (row.area != null ? '（店面 ' + row.area + ' 平方米' +
        (row.seats != null ? '、' + row.seats + ' 个座位' : '') + '）' : '') +
      '，钱在动工时已经从公司现金出去了；往后分五年摊，' +
      '每月折旧约 ' + _ch387aMoney(row.monthlyDeprYuan) +
      (row.bookYuan != null
        ? '，已经摊了约 ' + _ch387aMoney(row.accumDeprYuan) +
          '，账面还剩约 ' + _ch387aMoney(row.bookYuan)
        : '，重开后开始摊') +
      '。折旧只记账、不再从现金里扣；投入值不值，看重开后' +
      '客流口碑与营收能不能把停业少卖的那截挣回来。';
  }
  steps.push({ key: 'depr', label: '三、装修投入与折旧',
    known: row.renoCostYuan != null,
    value: row.renoCostYuan == null ? '暂缺'
      : '投入 ' + _ch387aMoney(row.renoCostYuan) +
        ' · 月摊约 ' + _ch387aMoney(row.monthlyDeprYuan),
    text: deprText });
  /* 四、重开后客流口碑 */
  var reopenText;
  if (row.constructing) {
    reopenText = row.name + '还没重开，' + row.reopenTxt + '开门' +
      (row.rating != null ? '；眼下评分 ' + row.rating + ' 分' : '；评分暂缺') +
      (row.health != null ? '、店况 ' + row.health + ' 分' : '') +
      '。重开后头一个月新样子招客，来客约多百分之' + P.boostPct +
      '，老客回来瞧、新客顺路尝，招呼跟不上，这阵热乎劲就散了。';
  } else if (row.phase === 'none') {
    reopenText = row.name + '没在装修，客流口碑照日常走' +
      (row.rating != null ? '，眼下评分 ' + row.rating + ' 分' : '，评分暂缺') +
      (row.health != null ? '、店况 ' + row.health + ' 分' : '') + '。';
  } else {
    reopenText = row.name + row.reopenTxt + '重开，到今天 ' +
      row.sinceReopen + ' 天' +
      (row.inBoost
        ? '，还在头一个月新样子招客的热乎劲里，来客约多百分之' +
          P.boostPct
        : '，头一个月招客的热乎劲已经过去了') +
      (row.rating != null ? '；眼下评分 ' + row.rating + ' 分' : '；评分暂缺') +
      (row.health != null ? '、店况 ' + row.health + ' 分' : '') +
      (row.dailyRevYuan != null
        ? '，日营收约 ' + _ch387aMoney(row.dailyRevYuan) +
          '（' + row.dailyRevSrc + '）' : '，日营收暂缺') +
      '。' + (row.rating != null && row.rating >= 4.5
        ? '口碑立得住，老客愿意替新样子说话，热乎劲散了也留得住人。'
        : row.rating != null && row.rating < 4
          ? '评分偏低，新样子没换来好口碑，先看招呼与出餐哪头拖后腿。'
          : '口碑不差，差的是把瞧新鲜的客人留成回头客。');
  }
  steps.push({ key: 'reopen', label: '四、重开后客流与口碑',
    known: row.phase !== 'none',
    value: row.constructing ? row.reopenTxt + '重开'
      : row.phase === 'none' ? '暂缺'
      : '重开 ' + row.sinceReopen + ' 天' +
        (row.rating != null ? ' · 评分 ' + row.rating : ''),
    text: reopenText });
  /* 五、传到门店与集团账 */
  var moneyText;
  if (row.lostRevYuan == null && row.renoCostYuan == null) {
    moneyText = row.name + '装修投入与停业少卖都暂缺，传到账上多少' +
      '先算不了；公司现金眼下 ' +
      (group.cashYuan == null ? '暂缺' : _ch387aMoney(group.cashYuan)) + '。';
  } else {
    moneyText = row.name +
      (row.renoCostYuan != null
        ? '装修投入 ' + _ch387aMoney(row.renoCostYuan) : '装修投入暂缺') +
      (row.lostRevYuan != null
        ? '、停业少卖约 ' + _ch387aMoney(row.lostRevYuan) + '（估算）'
        : '、停业少卖暂缺') +
      '，两截加起来约 ' +
      _ch387aMoney((row.renoCostYuan || 0) + (row.lostRevYuan || 0)) +
      ' 压在这家店头上' +
      (row.dailyRevYuan != null && row.dailyRevYuan > 0
        ? '，照日营收约 ' + _ch387aMoney(row.dailyRevYuan) +
          ' 算，约是 ' +
          _ch387aRound1(((row.renoCostYuan || 0) +
            (row.lostRevYuan || 0)) / row.dailyRevYuan) + ' 天的营收'
        : '') +
      (group.constructingCount || group.reopenedCount
        ? '；眼下施工中的店 ' + group.constructingCount +
          ' 家、刚重开的 ' + group.reopenedCount + ' 家' +
          (group.renoCostTotal != null
            ? '，这几家装修投入合计 ' +
              _ch387aMoney(group.renoCostTotal) : '') +
          (group.lostRevTotal != null
            ? '、停业少卖合计约 ' + _ch387aMoney(group.lostRevTotal) +
              '（估算）' : '')
        : '') +
      '。公司现金眼下 ' +
      (group.cashYuan == null ? '暂缺' : _ch387aMoney(group.cashYuan)) +
      (group.companyProfit
        ? '，' + (group.companyProfit.ymTxt || '本月') + '公司利润约 ' +
          _ch387aMoney(group.companyProfit.profitYuan)
        : '，公司本月利润暂缺') +
      '。一家店关门，先动的是这家店的营收，再动集团现金与利润，' +
      '重开卖不回来，折旧还每月照摊。';
  }
  steps.push({ key: 'money', label: '五、传到门店与集团账',
    known: row.renoCostYuan != null || row.lostRevYuan != null,
    value: row.renoCostYuan == null ? '暂缺'
      : '投入 ' + _ch387aMoney(row.renoCostYuan),
    text: moneyText });
  /* 六、现金摆哪头 */
  var careCost = row.renoCostYuan > 0
    ? _ch387aCost('care', row.renoCostYuan).totalYuan : null;
  var crewCost = row.renoCostYuan > 0
    ? _ch387aCost('crew', row.renoCostYuan).totalYuan : null;
  var oppText;
  if (careCost == null || !row.eligible) {
    oppText = row.phase === 'old'
      ? '重开已经 ' + row.sinceReopen + ' 天，重开招呼老客与施工盯场' +
        '验收眼下都是白花钱；现金留着，等下一家店动工再比。'
      : '装修投入暂缺或这家店没在装修，重开招呼老客与施工盯场验收' +
        '哪头划算先算不了；现金先留在公司账上，等账记进来再比。';
  } else {
    oppText = '重开招呼老客眼下要花 ' + _ch387aMoney(careCost) +
      '，现金先出去这一截，换的是停业期散了的熟客重开就回来；' +
      '施工盯场验收花 ' + _ch387aMoney(crewCost) +
      '，贵些，盯住工期别拖、验收整改别留尾巴，少漏几天营收。' +
      '什么都不办' +
      (row.constructing && row.dailyRevYuan != null
        ? '，工期每拖一天约少卖 ' +
          _ch387aMoney(row.mode === 'half'
            ? row.dailyRevYuan * (100 - P.halfTrafficPct) / 100
            : row.dailyRevYuan)
        : row.lostRevYuan != null
          ? '，停业少卖的约 ' + _ch387aMoney(row.lostRevYuan) +
            ' 就靠日常慢慢挣' : '') +
      '；招呼老客跟装修投入比约是 ' +
      _ch387aRound1(careCost / Math.max(1, row.renoCostYuan) * 100) +
      '%。哪头划算，看还剩几天重开、少卖多少、评分多少、现金眼下紧不紧。' +
      '真卖多少仍走门店那条路，这一笔不重复算。';
  }
  steps.push({ key: 'opportunity', label: '六、招呼老客还是盯场验收',
    known: careCost != null && row.eligible,
    value: row.lostRevYuan != null
      ? '少卖约 ' + _ch387aMoney(row.lostRevYuan) : '暂缺',
    text: oppText });
  /* 七、四方关系 */
  steps.push({ key: 'people', label: '七、谁和谁连着', known: true,
    value: row.name,
    text: mgrTxt + '守店：施工期盯钥匙与账目，重开招呼老客、' +
      '把队伍重新带顺；施工队赶工期、保质量，拖一天店里就多漏' +
      '一天营收，验收留尾巴往后天天闹心；老客停业期散到别家，' +
      '重开回来瞧新样子，招呼得好留下来、招呼不好转身就走，' +
      '口碑传开又劝来或劝退下一批；总部运营定工期与投入、盯' +
      '重开日子，老板亲手定招呼老客还是盯场验收。装修先动的是' +
      '停业天数，跟着动的是少卖多少与现金，再往后才是重开客流、' +
      '口碑、每月折旧与集团利润；拖着不理，工期越拖、老客散得越远。' });
  return steps;
}
/* ---------- 一个月回看：办时各环读数对眼下同一家店 ---------- */
function _ch387aEntryView(e, rowById, today) {
  var row = rowById[e.storeId] || null;
  var dueDay = e.day + _ch387aParams.windowDays;
  var cmp = function (label, before, now) {
    if (before == null && now == null) return '';
    return label + '办时' + (before == null ? '暂缺' : before) +
      '、眼下' + (now == null ? '暂缺' : now);
  };
  var parts = [
    cmp('施工样子', _ch387aPhaseNames[e.phaseBefore],
      row ? row.phaseName : null),
    cmp('停业天数', e.closeDaysBefore == null ? null
      : e.closeDaysBefore + ' 天',
      row && row.closeDays != null ? row.closeDays + ' 天' : null),
    cmp('日营收', _ch387aMoney(e.dailyRevBefore),
      row && row.dailyRevYuan != null
        ? _ch387aMoney(row.dailyRevYuan) : null),
    cmp('停业少卖', e.lostRevBefore == null ? null
      : _ch387aMoney(e.lostRevBefore),
      row && row.lostRevYuan != null
        ? _ch387aMoney(row.lostRevYuan) : null),
    cmp('评分', e.ratingBefore, row && row.rating != null ? row.rating : null),
    cmp('店况', e.healthBefore, row && row.health != null ? row.health : null),
  ].filter(Boolean);
  var text = _ch387aDate(e.day) + '给' + e.storeName + '办了' + e.kindName +
    '（单号 ' + e.docNo + '），花了' +
    _ch387aMoney(e.totalYuan) + '；' + parts.join('；') +
    (!row ? '。这家店眼下不在门店名单上，变化先对照不了。'
      : today >= dueDay
        ? '。已经满一个月，变化只对照，不都算到这一笔头上。'
        : '。还没满一个月，' + _ch387aDate(dueDay) + '再回看，变化只对照。');
  return {
    docNo: e.docNo, kind: e.kind, kindName: e.kindName,
    storeId: e.storeId, storeName: e.storeName,
    phaseBefore: e.phaseBefore, phaseNow: row ? row.phase : null,
    closeDaysBefore: e.closeDaysBefore,
    closeDaysNow: row ? row.closeDays : null,
    renoCostBefore: e.renoCostBefore,
    renoCostNow: row ? row.renoCostYuan : null,
    dailyRevBefore: e.dailyRevBefore,
    dailyRevNow: row ? row.dailyRevYuan : null,
    lostRevBefore: e.lostRevBefore,
    lostRevNow: row ? row.lostRevYuan : null,
    ratingBefore: e.ratingBefore, ratingNow: row ? row.rating : null,
    totalYuan: e.totalYuan, day: e.day, dateTxt: _ch387aDate(e.day),
    dueTxt: _ch387aDate(dueDay), due: today >= dueDay,
    text: text,
  };
}
function _ch387aReview(st, rowById, today) {
  var P = _ch387aParams;
  var history = st ? st.entries.map(function (e) {
    return _ch387aEntryView(e, rowById, today);
  }) : [];
  var bucket = function (fromDay, toDay) {
    var rows = history.filter(function (e) {
      return e.day > fromDay && e.day <= toDay;
    });
    var _seen425 = Object.create(null);
    rows.forEach(function (e) { _seen425[e.docNo] = true; });
    ((st && Array.isArray(st.agg)) ? st.agg : []).forEach(function (e) {
      if (e && !_seen425[e.docNo] && e.day > fromDay && e.day <= toDay) {
        rows.push(e);
      }
    });
    return {
      count: rows.length,
      totalYuan: rows.reduce(function (n, e) { return n + e.totalYuan; }, 0),
    };
  };
  var recent = bucket(today - P.windowDays, today);
  var earlier = bucket(today - P.windowDays * 2, today - P.windowDays);
  var text = recent.count
    ? '近一个月亲手办过' + recent.count + '回，共花' +
      _ch387aMoney(recent.totalYuan) + '；再往前一个月办过' +
      earlier.count + '回，共花' + _ch387aMoney(earlier.totalYuan) +
      '。每回办时停业几天、少卖多少、评分多少，眼下各是多少，' +
      '都在下面对照。'
    : '近一个月还没亲手给哪家店办重开招呼老客或施工盯场验收' +
      (earlier.count
        ? '；再往前一个月办过' + earlier.count + '回，共花' +
          _ch387aMoney(earlier.totalYuan) + '。'
        : '；哪家店正装修或刚重开，就亲手办一回，一个月后回看。');
  return { recent: recent, earlier: earlier, text: text, history: history };
}

/* ---------- 只读现状 ---------- */
function chain387aView(selId) {
  var P = _ch387aParams;
  var today = _ch387aDay();
  var cash = _ch387aCash();
  var st = _ch387aPeek();
  var book = _ch387aBook(today, st);
  var rowById = Object.create(null);
  book.rows.forEach(function (r) { rowById[r.id] = r; });
  var group = {
    cashYuan: cash,
    storeKnown: book.known,
    storeCount: book.storeCount, openCount: book.openCount,
    constructingCount: book.constructingCount,
    reopenedCount: book.reopenedCount,
    renoCostTotal: book.renoCostTotal, lostRevTotal: book.lostRevTotal,
    totalDailyRevYuan: book.totalDailyRevYuan,
    companyProfit: _ch387aCompanyProfit(),
  };
  var want = selId != null && selId !== '' ? String(selId) : _ch387aSelId;
  var sel = want ? rowById[want] || null : null;
  if (!sel && want) {
    book.rows.forEach(function (r) { if (!sel && r.name === want) sel = r; });
  }
  if (!sel) sel = book.rows[0] || null;
  var missing = [];
  if (!book.storeCount) {
    missing.push('门店名单暂缺，哪家店在装修先看不了，不编停业。');
  } else if (!book.constructingCount && !book.reopenedCount) {
    missing.push('眼下没有正在装修或刚重开的店，这串先摆日常店况，不编停业。');
  }
  if (cash == null) {
    missing.push('公司现金的账还没对上，干预要花多少、够不够付先看不了。');
  }
  if (sel && sel.missing.length) {
    missing.push(sel.name + '的' + sel.missing.join('、') +
      '暂缺，读到多少摆多少，不拿估算数充数。');
  }
  var review = _ch387aReview(st, rowById, today);
  var text;
  if (!book.rows.length) {
    text = '门店名单还没对上，装修停业这串先看不了，不编停业天数、不编投入。';
  } else {
    text = '门店名单上 ' + book.storeCount + ' 家店，施工中的 ' +
      book.constructingCount + ' 家、刚重开的 ' + book.reopenedCount + ' 家' +
      (book.lostRevTotal != null
        ? '，这几家停业少卖合计约 ' + _ch387aMoney(book.lostRevTotal) +
          '（估算）' : '') +
      '。眼下看的是' + sel.name + '（' + sel.phaseName + '）' +
      (sel.closeDays != null ? '，停业 ' + sel.closeDays + ' 天' : '') +
      (sel.lostRevYuan != null
        ? '，少卖约 ' + _ch387aMoney(sel.lostRevYuan) : '') +
      (sel.renoCostYuan != null
        ? '，装修投入 ' + _ch387aMoney(sel.renoCostYuan) : '') +
      '。' + (cash == null ? '' : '公司现金眼下 ' + _ch387aMoney(cash) + '。');
  }
  return {
    known: book.rows.length > 0, day: today, dateTxt: _ch387aDate(today),
    cashYuan: cash, group: group,
    rows: book.rows.slice(0, P.topRows), allRows: book.rows,
    selId: sel ? sel.id : '', sel: sel,
    chain: sel ? _ch387aChain(sel, group) : [],
    steps: sel ? {
      care: _ch387aStep(sel, 'care', today, cash),
      crew: _ch387aStep(sel, 'crew', today, cash),
    } : null,
    history: review.history, review: review,
    missing: missing, text: text,
  };
}

/* ---------- 大额核对（与其它部门同一道门） ---------- */
function _ch387aGate(fee, opts, what) {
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
      _ch387aMoney(fee) + '，没确认之前一分钱不动。',
  };
}
function _ch387aGateRollback(opts) {
  try {
    if (typeof governanceMajorGateRollback === 'function') {
      governanceMajorGateRollback(opts);
    }
  } catch (e) {}
}
function _ch387aGateCommit(opts) {
  try {
    if (typeof governanceMajorGateCommit === 'function') {
      governanceMajorGateCommit(opts);
    }
  } catch (e) {}
}
/* 公司现金一处出口：重开招呼老客与施工盯场验收的办事
 * 费只从这里走，misc 科目、挂这家店编号。付不出去整
 * 笔不动。 */
function _ch387aPayCompany(total, why, storeId) {
  try {
    return !!(typeof GAME !== 'undefined' && GAME.mut && GAME.mut.money &&
      typeof GAME.mut.money.spend === 'function' &&
      GAME.mut.money.spend(total, why,
        { acct: 'misc', bizRef: { type: 'chain387a', id: storeId },
          memo: why }));
  } catch (e) { return false; }
}
/* 付了钱记录却没留住时的退回出口：照原金额退回公司现
 * 金、摘要写清退回与单号，不冒充干预凭证；退不回去
 * 就明说，不装没事。 */
function _ch387aRefundCompany(total, docNo, bizId) {
  try {
    var why = '办事费退回（单号 ' + docNo + '）';
    return !!(typeof GAME !== 'undefined' && GAME.mut && GAME.mut.money &&
      typeof GAME.mut.money.earn === 'function' &&
      GAME.mut.money.earn(total, why,
        { acct: 'misc', bizRef: { type: 'chain387a', id: bizId },
          memo: why }));
  } catch (e) { return false; }
}
/* 付钱后验记录存活：照白名单再收一遍后这张单还在，
 * 才算真办成；不在就是快照越界被清洗丢掉，须退钱。 */
function _ch387aRecordAlive(docNo) {
  var st = _ch387aPeek();
  return !!(st && Array.isArray(st.entries) &&
    st.entries.some(function (e) { return e.docNo === docNo; }));
}

/* ---------- 亲手干预：重开招呼老客 / 施工盯场验收（两步确认） ---------- */
function chain387aHelp(storeId, kindName, confirmed, opts) {
  opts = (opts && typeof opts === 'object' && !Array.isArray(opts)) ? opts : {};
  var kind = _ch387aKindId(kindName);
  if (!kind) {
    return _ch387aReject('kind',
      '没认出办哪一件，先选重开招呼老客还是施工盯场验收再办，钱一分没动。');
  }
  var view0 = chain387aView(storeId);
  var row0 = view0.sel;
  if (!row0 || String(row0.id) !== String(storeId)) {
    return _ch387aReject('store',
      '门店名单上没认出这家店，先选一家再办，钱一分没动。');
  }
  var today = _ch387aDay();
  var view = view0;
  var row = row0;
  var step = view.steps ? view.steps[kind] : null;
  if (!step || !step.can) {
    return _ch387aReject('help',
      row.name + '这一回先办不了：' +
        (step ? step.why : '这家店的账暂缺') + '，钱一分没动。',
      { storeId: row.id, kind: kind, phase: row.phase,
        totalYuan: step ? step.totalYuan : 0 });
  }
  /* v4.21审计：确认绑全快照（整行样子+现金+日子），问后漂移重确认。 */
  var confirmKey421 = kind + ':' +
    (row.id != null ? row.id : row.dishId) + ':' + step.totalYuan +
    ':' + today + ':' + row.phase + ':' +
    JSON.stringify(row) + ':' + view.cashYuan;
  if (confirmed !== true) {
    _ch387aConfirm = confirmKey421;
    _ch387aSelId = row.id;
    return _ch387aReject('confirm',
      '真要给' + row.name + '办' + step.kindName + '吗？这家店眼下' +
      row.phaseName +
      (row.closeDays != null ? '，停业 ' + row.closeDays + ' 天' : '，停业天数暂缺') +
      (row.constructing ? '，' + row.reopenTxt + '重开、还剩 ' +
        row.remainDays + ' 天'
        : '，' + row.reopenTxt + '重开、已经 ' + row.sinceReopen + ' 天') +
      '，装修投入 ' + _ch387aMoney(row.renoCostYuan) +
      '，日营收约 ' + _ch387aMoney(row.dailyRevYuan) +
      (row.lostRevYuan != null
        ? '，停业少卖约 ' + _ch387aMoney(row.lostRevYuan) + '（估算）' : '') +
      (row.rating != null ? '，评分 ' + row.rating + ' 分' : '，评分暂缺') +
      '。' + (kind === 'care'
        ? '店长提前给老客报信、重开头几天试吃招呼，把散了的熟客请回来，办事底钱 '
        : '总部运营陪店长盯施工队进度、验收整改清单逐项过，办事底钱 ') +
      _ch387aMoney(step.baseYuan) + '、跑动花费 ' +
      _ch387aMoney(step.subYuan) + '，一共 ' +
      _ch387aMoney(step.totalYuan) +
      '，钱从公司现金出。这一笔只记你亲手办过这件事和当时停业与投入，' +
      '不改施工进度、不改重开日子与评分，真卖多少仍走门店那条路，' +
      '同一笔钱不算两遍。一个月后回看当时与眼下对照。' +
      '想好了再确认，什么都还没变。',
      { needConfirm: true, storeId: row.id, kind: kind,
        phase: row.phase, closeDays: row.closeDays,
        renoCostYuan: row.renoCostYuan,
        lostRevYuan: row.lostRevYuan,
        totalYuan: step.totalYuan });
  }
  if (_ch387aConfirm.indexOf(kind + ':' +
        (row.id != null ? row.id : row.dishId) + ':') === 0 &&
      _ch387aConfirm !== confirmKey421) {
    var askedYuan421 = +String(_ch387aConfirm).split(':')[2];
    _ch387aConfirm = confirmKey421;
    _ch387aSelId = row.id != null ? row.id : row.dishId;
    return _ch387aReject('confirm',
      '这一回和刚才问你时对不上了：刚才一共 ' +
      _ch387aMoney(isFinite(askedYuan421) ? askedYuan421 : 0) +
      '，眼下一共 ' + _ch387aMoney(step.totalYuan) +
      '，日子或眼下的样子也可能变了，钱一分没动。照眼下再确认一遍，确认了才办。',
      { needConfirm: true, kind: kind,
        askedYuan: isFinite(askedYuan421) ? askedYuan421 : null,
        totalYuan: step.totalYuan });
  }
  var gateOpts = {
    confirm: true, founderConfirmed: opts.founderConfirmed === true,
  };
  var gate = _ch387aGate(step.totalYuan, gateOpts, '这一回干预');
  if (gate) { _ch387aMsg = gate.msg; return gate; }
  /* 确认了才落键；办不成把新格收走，整笔零副作用 */
  var hadKey = _ch387aHasState();
  var st = _ch387aEnsure();
  var undoKey = function () {
    if (!hadKey) {
      try { delete GAME.state.cross.chain387a; } catch (e) {}
    }
  };
  if (!st) {
    _ch387aGateRollback(gateOpts);
    return _ch387aReject('state', '眼下记不下这一笔，过会儿再试，钱一分没动。');
  }
  /* 动手前再对一遍施工样子、投入与日营收，对不上整笔不动 */
  var fresh = chain387aView(row.id);
  var freshRow = fresh.sel;
  var freshStep = fresh.steps ? fresh.steps[kind] : null;
  if (!freshRow || String(freshRow.id) !== String(row.id) ||
      !freshStep || !freshStep.can ||
      JSON.stringify(freshRow) !== JSON.stringify(row) ||
      fresh.cashYuan !== view.cashYuan ||
      freshRow.phase !== row.phase ||
      freshRow.renoCostYuan !== row.renoCostYuan ||
      freshRow.dailyRevYuan !== row.dailyRevYuan ||
      freshRow.lostRevYuan !== row.lostRevYuan ||
      freshStep.totalYuan !== step.totalYuan) {
    undoKey();
    _ch387aGateRollback(gateOpts);
    return _ch387aReject('help',
      row.name + '眼下的账和刚才对不上，先不办，钱一分没动。',
      { storeId: row.id, kind: kind });
  }
  row = freshRow;
  step = freshStep;
  st = _ch387aPeek() || st;
  var seq = _ch387aNextSeq(st);
  var docNo = 'ZX-' + _ch387aYmd(today) + '-' + String(seq).padStart(3, '0');
  var basis = row.name + '眼下' + row.phaseName +
    (row.closeDays != null ? '，停业 ' + row.closeDays + ' 天' : '') +
    '，装修投入 ' + _ch387aMoney(row.renoCostYuan) +
    '，日营收约 ' + _ch387aMoney(row.dailyRevYuan) +
    (row.lostRevYuan != null
      ? '，停业少卖约 ' + _ch387aMoney(row.lostRevYuan) + '（估算）' : '') +
    '；亲手办' + step.kindName + '，底钱 ' +
    _ch387aMoney(step.baseYuan) + '、跑动花费 ' +
    _ch387aMoney(step.subYuan) +
    '，钱从公司现金出，不改施工进度与重开日子，真卖多少仍走门店那条路。';
  var why = step.kindName + ' ' + row.name +
    ' 停业 ' + (row.closeDays || 0) + ' 天' +
    ' 装修投入 ' + _ch387aMoney(row.renoCostYuan) +
    '（单号 ' + docNo + '）';
  if (!_ch387aPayCompany(step.totalYuan, why, row.rawId)) {
    undoKey();
    _ch387aGateRollback(gateOpts);
    return _ch387aReject('settle',
      '这一回的钱没能付出去，干预没办成，钱一分没动，稍后再试。',
      { storeId: row.id, kind: kind });
  }
  st.seq = Math.max(Math.min(st.seq || 0, 999999999), seq);
  st.entries.unshift({
    id: 'chain387a-' + seq, docNo: docNo, kind: kind,
    kindName: step.kindName,
    storeId: row.id, storeName: row.name,
    phaseBefore: row.phase, modeBefore: row.mode,
    closeDaysBefore: row.closeDays,
    remainDaysBefore: row.remainDays,
    reopenDayBefore: row.reopenDay,
    renoCostBefore: row.renoCostYuan,
    dailyRevBefore: row.dailyRevYuan,
    lostRevBefore: row.lostRevYuan,
    ratingBefore: row.rating, healthBefore: row.health,
    seatsBefore: row.seats, basisYuan: row.renoCostYuan,
    baseYuan: step.baseYuan, subYuan: step.subYuan,
    totalYuan: step.totalYuan,
    day: today, basis: basis, seqNo: seq, verified: true,
  });
  _ch387aPeek(); /* 照白名单再收一遍，次数与日子现算 */
  if (!_ch387aRecordAlive(docNo)) {
    var refunded = _ch387aRefundCompany(step.totalYuan, docNo, row.rawId);
    _ch387aGateRollback(gateOpts);
    undoKey();
    _ch387aConfirm = '';
    return _ch387aReject('settle',
      refunded
        ? '这一回的账没能记稳，办事费已退回公司现金，先不办，稍后再试。'
        : '这一回的账没能记稳，办事费退回也失败了，先别重复办，核对公司现金流水（单号 ' + docNo + '）再说。',
      { storeId: row.id, kind: kind });
  }
  _ch387aGateCommit(gateOpts);
  _ch387aConfirm = '';
  _ch387aSelId = row.id;
  try {
    if (typeof feedAdd === 'function') {
      feedAdd('运营管理中心', '门店运营',
        '亲手给' + row.name + '办了' + step.kindName + '，花了 ' +
        _ch387aMoney(step.totalYuan) + '（单号 ' + docNo +
        '）；当时' + row.phaseName +
        (row.closeDays != null ? '、停业 ' + row.closeDays + ' 天' : '') +
        '，一个月后回看对照。',
        '经营');
    }
  } catch (e) {}
  _ch387aMsg = '✓ ' + _ch387aDate(today) + '，给' + row.name +
    '办了' + step.kindName + '（单号 ' + docNo + '），花了 ' +
    _ch387aMoney(step.totalYuan) + '（底钱 ' +
    _ch387aMoney(step.baseYuan) + '、跑动花费 ' +
    _ch387aMoney(step.subYuan) + '）；当时' + row.phaseName +
    '，' + _ch387aDate(today + _ch387aParams.coolDays) +
    '回看当时与眼下对照。同一家店隔三十天再办下一回。';
  return {
    ok: true, docNo: docNo, kind: kind, kindName: step.kindName,
    storeId: row.id, storeName: row.name,
    phaseBefore: row.phase, modeBefore: row.mode,
    closeDaysBefore: row.closeDays,
    remainDaysBefore: row.remainDays,
    reopenDayBefore: row.reopenDay,
    renoCostBefore: row.renoCostYuan,
    dailyRevBefore: row.dailyRevYuan,
    lostRevBefore: row.lostRevYuan,
    ratingBefore: row.rating,
    baseYuan: step.baseYuan, subYuan: step.subYuan,
    totalYuan: step.totalYuan,
    dateTxt: _ch387aDate(today), basis: basis, msg: _ch387aMsg,
  };
}
/* 统一动作入口：卡片按钮与别处调用都走这里 */
function chain387aAct(act, arg, confirmed) {
  var kind = _ch387aKindId(act);
  if (kind) {
    var storeId = arg && typeof arg === 'object' ? arg.storeId : arg;
    return chain387aHelp(storeId, kind, confirmed === true,
      { founderConfirmed: confirmed === true });
  }
  return { ok: false, reason: 'act', msg: '这件事先不做，装修停业这串慢慢看。' };
}

/* ---------- 卡片：装修停业怎么传到账上（只看不落键） ---------- */
function _ch387aBtnStyle(disabled, active) {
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
function _ch387aHeadStyle() {
  return 'margin-top:10px;font-weight:700;color:#E8C87E;overflow-wrap:anywhere';
}
function _ch387aSubStyle() {
  return 'opacity:.82;font-size:12px;color:#D8E2DC;overflow-wrap:anywhere';
}
function _ch387aRowHtml(label, amountTxt, note) {
  return '<div style="box-sizing:border-box;display:flex;flex-wrap:wrap;' +
    'justify-content:space-between;gap:4px 12px;min-width:0;' +
    'padding:4px 0;border-top:1px solid rgba(216,178,106,.28)">' +
    '<span style="flex:1 1 160px;min-width:0;overflow-wrap:anywhere">' +
    _ch387aEsc(label) +
    (note ? ' <span style="' + _ch387aSubStyle() + '">' +
      _ch387aEsc(note) + '</span>' : '') +
    '</span><span style="flex:0 1 auto;min-width:0;text-align:right;' +
    'font-weight:700;overflow-wrap:anywhere;color:#E8C87E">' +
    _ch387aEsc(amountTxt) + '</span></div>';
}
function chain387aCardHTML() {
  var view = chain387aView();
  var html = '<div class="chain387a-card" style="' +
    'box-sizing:border-box;min-width:0;overflow-wrap:anywhere;' +
    'background:linear-gradient(165deg,rgba(20,36,44,.92),' +
    'rgba(24,42,50,.88) 58%,rgba(18,32,40,.92));' +
    'backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);' +
    'border:1px solid rgba(216,178,106,.45);' +
    'border-left:4px solid #C99A3C;border-radius:16px;' +
    'padding:12px;color:#F3EAD8">';
  html += '<div style="' + _ch387aSubStyle() + '">' +
    '总部运营把装修停业这串摆开看：关门几天、停业期少卖多少、' +
    '装修投入与每月折旧多少、重开后客流口碑什么样、' +
    '传到门店与公司账上多少；哪家店正施工或刚重开，' +
    '就亲手办重开招呼老客、或施工盯场验收。' +
    '</div>';
  if (_ch387aMsg) {
    html += '<div role="status" style="margin:6px 0;overflow-wrap:anywhere">' +
      _ch387aEsc(_ch387aMsg) + '</div>';
  }
  html += '<div style="margin:6px 0;overflow-wrap:anywhere">' +
    _ch387aEsc(view.text) + '</div>';
  html += '<div style="' + _ch387aHeadStyle() + '">▲ 哪家店在装修</div>';
  if (!view.rows.length) {
    html += '<div style="' + _ch387aSubStyle() + ';padding:2px 0">' +
      '门店名单暂缺，排行先空着，不编哪家在装修。</div>';
  }
  /* 排行先摆最要紧的几家，其余说清还有多少、点开都能
   * 选，排在后面的一家都不能选不着。 */
  var rowsShown = (_ch387aShowAll && view.allRows) ? view.allRows : view.rows;
  if (view.allRows && view.allRows.length > view.rows.length) {
    html += '<div style="' + _ch387aSubStyle() + ';padding:2px 0">' +
      (_ch387aShowAll
        ? '门店名单上一共 ' + view.allRows.length + ' 家店，全摆出来了。'
        : '先摆最要紧的 ' + view.rows.length + ' 家店，还有 ' +
          (view.allRows.length - view.rows.length) +
          ' 家店没摆出来。') + '</div>';
    html += '<button type="button" data-ch387a-act="more" style="' +
      _ch387aBtnStyle(false, _ch387aShowAll) + '">' +
      (_ch387aShowAll ? '收起，只看最要紧的 ' + view.rows.length + ' 家店'
        : '展开全部 ' + view.allRows.length + ' 家店，挨个都能选') +
      '</button>';
  }
  rowsShown.forEach(function (r) {
    var active = r.id === view.selId;
    html += '<div style="box-sizing:border-box;min-width:0;padding:5px 0;' +
      'border-top:1px solid rgba(216,178,106,.28)">';
    html += _ch387aRowHtml(
      (r.eligible ? '▲ ' : '● ') + r.name,
      r.constructing
        ? r.phaseName + ' · 还剩 ' + r.remainDays + ' 天'
        : r.phase === 'reopened'
          ? '刚重开 ' + r.sinceReopen + ' 天'
          : r.phaseName,
      [[r.city || '', r.mgr ? '店长' + r.mgr : '',
        r.closeDays != null ? '停业 ' + r.closeDays + ' 天' : '',
        r.lostRevYuan != null
          ? '少卖约 ' + _ch387aMoney(r.lostRevYuan) : '',
        r.renoCostYuan != null
          ? '投入 ' + _ch387aMoney(r.renoCostYuan) : '',
        r.rating != null ? '评分 ' + r.rating : '评分暂缺']
        .filter(Boolean).join('，'),
       r.lastDay ? '上回' + r.lastTxt + '办过' +
         (r.nextTxt ? '，' + r.nextTxt + '之后再办' : '') : '',
      ].filter(Boolean).join('；'));
    html += '<button type="button" data-ch387a-act="sel|' +
      _ch387aEsc(encodeURIComponent(r.id)) +
      '" aria-pressed="' + (active ? 'true' : 'false') + '" style="' +
      _ch387aBtnStyle(false, active) + '">' +
      (active ? '● 正在看这家' : '◆ 看这家') + ' · ' +
      _ch387aEsc(r.name) + '</button>';
    html += '</div>';
  });
  /* 选中店的完整链条 */
  if (view.sel) {
    html += '<div style="' + _ch387aHeadStyle() + '">☰ ' +
      _ch387aEsc(view.sel.name) + '这一串</div>';
    view.chain.forEach(function (s) {
      html += _ch387aRowHtml(s.label, s.value, '');
      html += '<div style="' + _ch387aSubStyle() + ';padding:2px 0">' +
        _ch387aEsc(s.text) + '</div>';
    });
  }
  view.missing.forEach(function (m) {
    html += '<div style="' + _ch387aSubStyle() + ';padding:2px 0">' +
      _ch387aEsc(m) + '</div>';
  });
  /* 亲手干预 */
  if (view.sel && view.steps) {
    var sel = view.sel;
    html += '<div style="' + _ch387aHeadStyle() + '">¥ 亲手干预 · ' +
      _ch387aEsc(sel.name) + '</div>';
    html += '<div style="margin:4px 0;overflow-wrap:anywhere">' +
      '钱从公司现金出、记在这家店名下；这一笔只记干预本身与当时停业投入，' +
      '不改施工进度与重开日子，真卖多少仍走门店那条路，' +
      '一个月后回看当时与眼下对照。' +
      '</div>';
    _ch387aKinds.forEach(function (kind) {
      var step = view.steps[kind];
      var confirming = _ch387aConfirm.indexOf(kind + ':' + sel.id + ':') === 0;
      html += '<div style="display:flex;flex-wrap:wrap;min-width:0">';
      if (confirming) {
        html += '<span style="flex:1 1 220px;min-width:0;margin:4px 0;' +
          'overflow-wrap:anywhere">真要给' + _ch387aEsc(sel.name) +
          '办' + step.kindName + '吗？一共 ' + _ch387aMoney(step.totalYuan) +
          '，钱从公司现金出。</span>';
        html += '<button type="button" data-ch387a-act="yes|' + kind + '|' +
          _ch387aEsc(encodeURIComponent(sel.id)) + '" style="' +
          _ch387aBtnStyle(false, true) + '">¥ 就这样办</button>';
        html += '<button type="button" data-ch387a-act="no" style="' +
          _ch387aBtnStyle(false, false) + '">✦ 再想想</button>';
      } else {
        html += '<button type="button" data-ch387a-act="ask|' + kind + '|' +
          _ch387aEsc(encodeURIComponent(sel.id)) + '"' +
          (step.can ? '' : ' disabled') + ' style="' +
          _ch387aBtnStyle(!step.can, false) + '">¥ ' + step.kindName +
          ' · ' + _ch387aMoney(step.totalYuan) + '</button>';
      }
      html += '</div>';
      html += '<div style="' + _ch387aSubStyle() + ';padding:2px 0">' +
        step.kindName + '，底钱 ' +
        _ch387aMoney(step.baseYuan) + '、跑动花费 ' +
        _ch387aMoney(step.subYuan) + '；' +
        _ch387aEsc(step.why) + '。</div>';
    });
  }
  /* 一个月回看 */
  html += '<div style="' + _ch387aHeadStyle() + '">☰ 一个月回看</div>';
  html += '<div style="margin:4px 0;overflow-wrap:anywhere">' +
    _ch387aEsc(view.review.text) + '</div>';
  if (view.history.length > 6) {
    html += '<div style="' + _ch387aSubStyle() + ';padding:2px 0">' +
      '流水一共 ' + view.history.length + ' 笔，先摆最近 6 笔，还有 ' +
      (view.history.length - 6) + ' 笔更早的没摆出来。</div>';
  }
  view.history.slice(0, 6).forEach(function (e) {
    html += '<div style="' + _ch387aSubStyle() + ';padding:2px 0">' +
      _ch387aEsc(e.text) + '</div>';
  });
  html += '</div>';
  return html;
}
function chain387aBind(root, rerender) {
  if (!root || !root.querySelectorAll) return;
  var done = function (m) {
    _ch387aMsg = m || '';
    if (typeof rerender === 'function') rerender();
    else if (root) { root.innerHTML = chain387aCardHTML(); chain387aBind(root); }
  };
  root.querySelectorAll('[data-ch387a-act]').forEach(function (b) {
    if (b._ch387aBound) return; /* 同一按钮绑两次会点一次办两遍 */
    b._ch387aBound = true;
    b.addEventListener('click', function () {
      var act = String(b.getAttribute('data-ch387a-act') || '');
      var parts = act.split('|');
      var r = null;
      var decode = function (v) {
        try { return decodeURIComponent(v || ''); } catch (e) { return v || ''; }
      };
      if (act === 'more') {
        _ch387aShowAll = !_ch387aShowAll;
        done('');
        return;
      } else if (parts[0] === 'sel') {
        _ch387aSelId = decode(parts[1]);
        _ch387aConfirm = '';
        done('');
        return;
      } else if (parts[0] === 'ask') {
        r = chain387aHelp(decode(parts[2]), parts[1]);
        if (!r || !r.needConfirm) _ch387aConfirm = '';
      } else if (parts[0] === 'yes') {
        r = chain387aHelp(decode(parts[2]), parts[1], true,
          { founderConfirmed: true });
        _ch387aConfirm = '';
      } else if (act === 'no') {
        _ch387aConfirm = '';
        done('先不办，钱还留在公司现金里，这家店照原样施工重开。');
        return;
      }
      done(r && r.msg);
    });
  });
}
/* 总部总览挂载：整张卡摆到眼前，办完事重画。 */
function chain387aMount(el, rerender) {
  if (!el || typeof document === 'undefined' || !document.createElement) return false;
  var card = document.createElement('div');
  card.className = 'miniCard glass';
  card.style.marginBottom = '12px';
  card.innerHTML = '<h4>装修停业怎么传到账上</h4><div id="chain387aCardBox"></div>';
  el.appendChild(card);
  var box = card.querySelector ? card.querySelector('#chain387aCardBox') : null;
  if (!box) return false;
  var draw = function () {
    box.innerHTML = chain387aCardHTML();
    chain387aBind(box, typeof rerender === 'function' ? rerender : draw);
  };
  draw();
  return true;
}
/* ================= 装修停业怎么传到账上结束 v3.87 ================= */
