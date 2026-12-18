/* ================= 道路施工封路怎么传到账上（sandbox/chain391a.js）v3.91 =================
 * 五链新一条（夜市、水电、装修、团餐、新菜、加盟、
 * 设备、商圈、人走、抽检、账期、复购、涨价、抽佣、
 * 房租、分流、人手、信用、配送、菜品、外卖差评、中
 * 央厨房延误均已做，道路施工封路未做过完整链）：把
 * 一家店门口道路施工、围挡封路一路摆到账上——工程
 * 哪天开工、围挡立到哪一步、还剩多少天，进店客人
 * 约少几成、一天约少来多少客少卖多少，骑手绕行路
 * 上慢多少、近七天超时赔偿多少，传到门店与集团现
 * 金多少，绕行配送排班与门口迎客引导两头现金摆哪
 * 头，客人、施工围挡、骑手、店长、总部运营谁连着
 * 谁，一张卡看清；老板亲手选一件办，钱真从公司现
 * 金出、留单号凭证；一个月后回看当时与眼下对照。
 *   ① 链条只读现账守卫：门店名单只窥视门店原格（店
 *      名、城市、商圈、业态、店长、状态、评分、店况、
 *      昨日营收与单量）；施工只窥视城里大事那本账的
 *      原格——城市更新大工程的开工与收尾日子、波及
 *      城市与轻重、进店客人读数、工程期每日额外开
 *      支、已经拍过的应对——和路上待办里施工封路的
 *      条数（骑手路上慢两成是配送那本账现成的规矩），
 *      配送只窥视在途单与近七天超时赔偿原格。绝不调
 *      会补种子、会清洗的入口，只看不落键、也不替别
 *      人的账落键。约少来多少客、约少卖多少照进店客
 *      人读数与昨日单量营收折算，明说估算、不另加不
 *      另扣现金——真卖多少由门店那本账自己记，围挡挡
 *      客也已在进店客人那条路算过，不重复算；超时赔
 *      偿是已经付过的钱，照留档摆。公司本月利润守卫
 *      读成本那张卡。哪一环读不到明说暂缺，不编工程、
 *      不编封路、不编少客。
 *   ② 亲手干预两件，选一件办：绕行配送排班（店长跟
 *      骑手把绕行路线、取餐点与饭点排班重新排一遍，
 *      办事底钱加照日营收算的跑动花费，封顶），或门
 *      口迎客引导（围挡外挂指引牌、饭点派人在路口迎
 *      客带路进店，底钱加照日营收算的花费，封顶）。
 *      先问一句、确认了才真办。钱只从公司现金一处出
 *      （misc 科目、挂这家店编号），单号凭证留一笔。
 *      这一笔只记干预本身与办时快照：当时围挡样子、
 *      进店客人约少几成、还剩多少天、封路条数、约少
 *      来客人、约少卖、日营收，往后回看与眼下对照。
 *      不改工程进度、不拆围挡、不改门面动线（那是城
 *      里大事那页已经拍板的事），同一笔钱不在两处算；
 *      不保证客人就回来，没被选中的店一分一毫不动。
 *      门口通畅、没开门的店不花这笔钱，日常招呼就够。
 *   ③ 防重复花钱：同一家店隔三十天再办下一回（两件
 *      合算冷却）。施工账、日营收暂缺、门口通畅、现
 *      金不够，整笔不动并明说为什么。大额另过既有重
 *      大事项核对，没确认之前一分钱不动。
 *   ④ 一个月回看只读现账：每笔记录办时各环读数对眼
 *      下同一家店各环读数，满没满一个月、哪天回看摆
 *      明；近一个月与再往前一个月办过几回、共花多少
 *      对照。只看变化、不把变化都算到这一笔头上。不
 *      另记一份账。
 * 状态挂 GAME.state.cross.chain391a（随全量克隆进存
 * 档，格式仍为 1），懒种子：只看卡、看链条、选店都
 * 不落键，第一次真确认干预才落键；旧档没有这一格照
 * 常打开，开局零变化。读档清洗只认白名单字段：记录
 * 须种类对、店编号与店名样子对、办时确是围挡封路
 * 或绕路少客且与当时进店客人读数、封路条数、还剩
 * 天数对得上、约少来客人约少卖和办事花费照规矩重
 * 算对平、单号样子对且单号里的日子与记录日子对得
 * 上、日子不在往后，重复单号只留一笔；先按日子新
 * 旧排好再留最近六十笔，公司流水里对得上凭证的先
 * 留，假记录挤不掉真记录；同一家店挨得比三十天还
 * 近的后到记录不留；每家店上回日子与次数一律由留
 * 下的记录现算，单独塞进来的假日子不算数、堵不了
 * 真干预。文案只写游戏世界里的事，日期一律年月日，
 * 按钮不小于 44px、带字带形，深玻璃面板浮在城市之
 * 上；行与按钮都能折行、不写死不换行，窄处也不重
 * 叠不裁切。
 * 集成（集成组）：
 *   - 拼版清单加本文件一块，并同步 twin 仓库 sandbox/
 *     镜像再拼版；排在 chain390b.js 之后（门店名单、
 *     城里大事账、路上待办、配送账、成本那张卡都守
 *     卫读取，未拼入也不报错：读不到明说暂缺，干预
 *     会被婉拒、零副作用）。区块头尾标记见文件首尾
 *     两行；加块时同步把前一区块的 end 改成本文件区
 *     块头，本文件区块 end 写后一区块头；
 *   - 挂载：总部总览加独立容器 chain391aBox，再
 *     chain391aMount(容器) 一行（第二个参数可给整页
 *     重画回调，不给则卡内自重画）；或
 *     chain391aCardHTML() 摆卡 + chain391aBind(root,
 *     rerender) 绑按钮；
 *   - 读档后调 chain391aRestore(存档里的
 *     cross.chain391a，旧档传 undefined 清残留），与
 *     chain390bRestore 同处调用；save.js 照同法登记：
 *     深裁豁免表加 chain391a: 1，恢复处加一行
 *     chain391a（函数不在场时走 _saveForceSubkey 兜
 *     底）。只读看现状调 chain391aView()（可传店编号
 *     或店名选一家）。动作入口：chain391aHelp(店编号,
 *     'detour'|'guide') 先问一句、chain391aHelp(店编
 *     号, 种类, true) 确认真办，或统一走
 *     chain391aAct('detour'|'guide', 店编号, confirmed)。
 * 函数名查重：chain391a / _ch391a 前缀在 sandbox 内无
 * 重名（2026-12-18 grep 核过，node_modules 除外）。 */
var _ch391aParams = {
  coolDays: 30,           /* 同一家店隔这么久再办下一回 */
  windowDays: 30,         /* 回看对照：近一个月对再往前一个月 */
  entryCap: 60,           /* 干预记录留最近这么多笔 */
  detour: { baseYuan: 1200, revPct: 7, capYuan: 6000 },
  guide: { baseYuan: 800, revPct: 5, capYuan: 4500 },
  queueSlowdown: 0.8,     /* 施工封路骑手路上慢两成（配送那本账现成规矩） */
  topRows: 8,             /* 卡上先摆最要紧的这么多家 */
};
var _ch391aKinds = ['detour', 'guide'];
var _ch391aKindNames = { detour: '绕行配送排班', guide: '门口迎客引导' };
var _ch391aDocPrefix = { detour: 'RX', guide: 'YK' };
var _ch391aPhaseNames = { severe: '围挡封路', pressed: '绕路少客',
  calm: '门口通畅', closed: '没开门', missing: '施工账暂缺' };
var _ch391aSelId = '';    /* 卡上点选的店，只存页面变量 */
var _ch391aMsg = '';
var _ch391aConfirm = '';  /* 先问一句时记下种类与店，只记在眼前 */
var _ch391aShowAll = false; /* 排行展开全部店，只存页面变量 */

/* ---------- 小工具 ---------- */
function _ch391aEsc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
  });
}
function _ch391aNum(v, lo, hi, dft) {
  var n = +v;
  if (!isFinite(n)) return dft;
  return Math.max(lo, Math.min(hi, n));
}
function _ch391aRound1(n) { return Math.round((+n || 0) * 10) / 10; }
function _ch391aRound3(n) { return Math.round((+n || 0) * 1000) / 1000; }
function _ch391aDay() {
  try {
    var d = +GAME.state.time.day;
    if (isFinite(d) && d >= 1 && d <= 100000) return Math.floor(d);
  } catch (e) {}
  try { return (typeof gDay !== 'undefined' && isFinite(+gDay)) ? Math.floor(+gDay) : 214; }
  catch (e) { return 214; }
}
/* 日历锚点：第 1 天 = 2026年5月4日（store.js 唯一来源） */
function _ch391aDate(day) {
  try { if (typeof fmtDate === 'function') return fmtDate(day); } catch (e) {}
  var dt = new Date(2026, 4, 4 + (Math.floor(day) - 1));
  return dt.getFullYear() + '年' + (dt.getMonth() + 1) + '月' + dt.getDate() + '日';
}
function _ch391aYmd(day) {
  var dt = new Date(2026, 4, 4 + (Math.floor(day) - 1));
  try { if (typeof gameDate === 'function') dt = gameDate(day); } catch (e) {}
  return dt.getFullYear() + String(dt.getMonth() + 1).padStart(2, '0') +
    String(dt.getDate()).padStart(2, '0');
}
function _ch391aMoney(yuan) {
  var n = Math.round(+yuan || 0);
  return (n < 0 ? '-¥' : '¥') + Math.abs(n).toLocaleString('zh-CN');
}
function _ch391aState() {
  try {
    return (typeof GAME !== 'undefined' && GAME && GAME.state &&
      typeof GAME.state === 'object') ? GAME.state : null;
  } catch (e) { return null; }
}
function _ch391aIsObj(v) { return !!v && typeof v === 'object' && !Array.isArray(v); }
/* 账上读到的数：是有限数才认，读不到返回 null（暂缺，不编） */
function _ch391aReadNum(v, lo, hi) {
  if (typeof v !== 'number' || !isFinite(v)) return null;
  if (v < lo || v > hi) return null;
  return v;
}
function _ch391aCash() {
  var st = _ch391aState();
  var c = st && st.money ? st.money.cash : null;
  return (typeof c === 'number' && isFinite(c)) ? c : null;
}
function _ch391aReject(reason, msg, extra) {
  var r = { ok: false, reason: reason, msg: msg };
  if (extra) Object.keys(extra).forEach(function (k) { r[k] = extra[k]; });
  _ch391aMsg = msg;
  return r;
}
function _ch391aKindId(v) {
  if (_ch391aKinds.indexOf(v) >= 0) return v;
  var hit = null;
  _ch391aKinds.forEach(function (k) {
    if (_ch391aKindNames[k] === v) hit = k;
  });
  return hit;
}
function _ch391aBadId(id) {
  return id == null || String(id) === '' || String(id) === '__proto__' ||
    String(id) === 'constructor' || String(id) === 'prototype' ||
    !/^[\w-]{1,64}$/.test(String(id));
}
/* 办事花费：底钱加照日营收算的跑动花费，封顶；清洗
 * 时照同一规矩重算对平。 */
function _ch391aCost(kind, dailyRevYuan) {
  var kp = _ch391aParams[kind];
  var basis = Math.max(0, Math.round(+dailyRevYuan || 0));
  var sub = Math.round(basis * kp.revPct / 100 / 100) * 100;
  var total = Math.min(kp.capYuan, kp.baseYuan + sub);
  return { baseYuan: kp.baseYuan, subYuan: total - kp.baseYuan,
    totalYuan: total };
}
/* 进店客人读数：工程原读数、眼下劲头、这座城轻重三
 * 样折到这家店；清洗时照同一规矩重算。 */
function _ch391aGuestFactor(trafficBase, phaseFactor, cityWeight) {
  if (trafficBase == null || phaseFactor == null || cityWeight == null) return null;
  return _ch391aRound3(1 + (trafficBase - 1) * phaseFactor * cityWeight);
}
function _ch391aLostPct(guestFactor) {
  if (guestFactor == null) return null;
  return _ch391aRound1((1 - guestFactor) * 100);
}
/* 围挡压到什么地步：进店客人约少几成定轻重；客人读
 * 数暂缺时，路上确有封路才算绕路少客。清洗时照同一
 * 规矩对平。 */
function _ch391aPhaseOf(guestFactor, queueCount) {
  var lost = _ch391aLostPct(guestFactor);
  if (lost != null && lost >= 5) return 'severe';
  if (lost != null && lost >= 1.5) return 'pressed';
  if (lost == null && queueCount != null && queueCount >= 1) return 'pressed';
  if (lost == null) return 'missing';
  return 'calm';
}
/* 照眼下围挡约少来多少客、少卖多少：昨日单量营收已
 * 是被挡着之后的量，少掉的那截照读数折回；读数不低
 * 于平常就约不少。哪一格暂缺返回 null 明说暂缺。 */
function _ch391aLostGuests(dailyOrders, guestFactor) {
  if (dailyOrders == null || guestFactor == null || !(guestFactor > 0)) return null;
  if (guestFactor >= 1) return 0;
  return _ch391aRound1(dailyOrders * (1 - guestFactor) / guestFactor);
}
function _ch391aEstLostRev(dailyRevYuan, guestFactor) {
  if (dailyRevYuan == null || guestFactor == null || !(guestFactor > 0)) return null;
  if (guestFactor >= 1) return 0;
  return Math.round(dailyRevYuan * (1 - guestFactor) / guestFactor);
}

/* ---------- 状态：懒种子只看不落键、坏档清洗 ---------- */
function _ch391aHasState() {
  try {
    return !!(typeof GAME !== 'undefined' && GAME.state && GAME.state.cross &&
      GAME.state.cross.chain391a &&
      typeof GAME.state.cross.chain391a === 'object' &&
      !Array.isArray(GAME.state.cross.chain391a));
  } catch (e) { return false; }
}
function _ch391aBlank(today) {
  var stores = {};
  try { Object.setPrototypeOf(stores, null); } catch (e) {}
  return { v: 1, seq: 0, engagedDay: today, stores: stores, entries: [], agg: [] };
}
function _ch391aNextSeq(st0) {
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
 * 件、当时客人约少几成、还剩多少天；清洗留记录时这
 * 类先留。 */
function _ch391aJournalVerified() {
  var hits = [];
  var st = _ch391aState();
  var journal = st && st.money ? st.money.journal : null;
  if (!Array.isArray(journal)) return hits;
  journal.forEach(function (e) {
    if (!e || typeof e !== 'object') return;
    var memo = String(e.memo || '');
    var kind = memo.indexOf('绕行配送排班 ') === 0 ? 'detour'
      : memo.indexOf('门口迎客引导 ') === 0 ? 'guide' : '';
    if (!kind) return;
    var m = /(?:RX|YK)-(\d{8})-(\d{3,9})(?!\d)/.exec(memo);
    if (!m) return;
    var hM = new RegExp('^' + _ch391aKindNames[kind] +
      ' ([\\s\\S]+) 客人约少(暂缺|[\\d.]+%) 还剩(暂缺|\\d+天)（单号 ' + m[0] + '）$').exec(memo);
    var biz = (e.bizRef && typeof e.bizRef === 'object' &&
      !Array.isArray(e.bizRef)) ? e.bizRef : null;
    if (!biz || biz.type !== 'chain391a' || biz.id == null) return;
    hits.push({
      docNo: m[0], kind: kind,
      storeName: hM ? hM[1] : null,
      day: Math.floor(_ch391aNum(e.day, 0, 100000, 0)),
      amountYuan: Math.round(-_ch391aNum(e.amountC, -10000000000000, 0, 0) / 100),
      lostPct: hM && hM[2] !== '暂缺' ? parseFloat(hM[2]) : null,
      remainDays: hM && hM[3] !== '暂缺' ? parseInt(hM[3], 10) : null,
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
    if (!biz || biz.type !== 'chain391a' || biz.id == null) return;
    var amt = _ch391aNum(e.amountC, 0, 10000000000000, 0);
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
function _ch391aJournalCovered(day) {
  var st = _ch391aState();
  var money = st && _ch391aIsObj(st.money) ? st.money : null;
  if (!money || !Array.isArray(money.journal)) return false;
  try {
    if (typeof LEDGER === 'undefined' || !LEDGER ||
        typeof LEDGER.post !== 'function') return false;
  } catch (e) { return false; }
  var dropped = +money.journalDroppedDay;
  return !(isFinite(dropped) && dropped >= day);
}
/* 坏档清洗：只认白名单字段。记录须种类对、店编号与店
 * 名样子对、办时确是围挡封路或绕路少客且与当时进店
 * 客人读数、封路条数、还剩天数对得上、约少来客人约
 * 少卖和办事花费照规矩重算对平、单号样子对且单号里
 * 的日子与记录日子对得上、日子不在往后。合格记录先
 * 全筛出来再排新旧截断，前面堆多少垃圾也挤不掉真记
 * 录；重复单号在流水验真排序之后才去重，同单号优先
 * 留流水对得上的那笔。同一家店挨得比三十天还近的后
 * 到记录不留；每家店上回日子与次数由留下的记录现
 * 算，单独塞的假日子不算数。只清洗已有状态，不给旧
 * 档添格。 */
function _ch391aClean(st) {
  if (!st || typeof st !== 'object' || Array.isArray(st)) return null;
  var today = _ch391aDay();
  var P = _ch391aParams;
  var hits = _ch391aJournalVerified();
  var entries = [];
  (Array.isArray(st.entries) ? st.entries : [])
    .forEach(function (o) {
      if (!o || typeof o !== 'object' || Array.isArray(o)) return;
      var kind = _ch391aKindId(o.kind);
      if (!kind || _ch391aBadId(o.storeId)) return;
      var storeName = String(o.storeName || '').trim();
      if (!storeName || storeName.length > 60 || /[<>]/.test(storeName)) return;
      var phase = String(o.phaseBefore || '');
      if (['severe', 'pressed'].indexOf(phase) < 0) return;
      var opt = function (v, lo, hi, round) {
        if (v == null) return null;
        var n = _ch391aReadNum(v, lo, hi);
        if (n == null) return undefined;
        return round === 3 ? _ch391aRound3(n)
          : round === 1 ? _ch391aRound1(n) : Math.round(n);
      };
      var guestFactor = opt(o.guestFactorBefore, 0.5, 1.15, 3);
      var trafficBase = opt(o.trafficBaseBefore, 0.5, 1.15, 3);
      var phaseFactor = opt(o.phaseFactorBefore, 0, 1, 3);
      var cityWeight = opt(o.cityWeightBefore, 0, 2, 3);
      var queueCount = opt(o.queueCountBefore, 0, 1000, 0);
      var remainDays = opt(o.remainDaysBefore, 0, 100000, 0);
      var eventEndDay = opt(o.eventEndDayBefore, 0, 100000, 0);
      var eventStartDay = opt(o.eventStartDayBefore, 0, 100000, 0);
      var severity = opt(o.severityBefore, 1, 3, 0);
      var dailyOrders = opt(o.dailyOrdersBefore, 0, 1000000, 0);
      var storeRating = opt(o.storeRatingBefore, 0, 5, 1);
      var health = opt(o.healthBefore, 0, 100, 0);
      if ([guestFactor, trafficBase, phaseFactor, cityWeight, queueCount,
        remainDays, eventEndDay, eventStartDay, severity, dailyOrders,
        storeRating, health].indexOf(undefined) >= 0) return;
      if (phaseFactor != null && phaseFactor !== 0 &&
          phaseFactor !== 0.5 && phaseFactor !== 1) return;
      /* 进店客人读数要么三样齐全重算对平，要么整格暂缺
       * 且确有封路条数撑着绕路少客，不许半截编数。 */
      if (guestFactor == null) {
        if (trafficBase != null || phaseFactor != null || cityWeight != null) return;
        if (!(queueCount >= 1)) return;
      } else if (_ch391aGuestFactor(trafficBase, phaseFactor, cityWeight) !==
          guestFactor) return;
      if (_ch391aPhaseOf(guestFactor, queueCount) !== phase) return;
      var lostPct = _ch391aLostPct(guestFactor);
      var lostPctRaw = o.lostPctBefore;
      if (lostPct == null) { if (lostPctRaw != null) return; }
      else if (_ch391aReadNum(lostPctRaw, -100, 100) == null ||
          _ch391aRound1(lostPctRaw) !== lostPct) return;
      var day = Math.round(_ch391aNum(o.day, 0, 100000, 0));
      if (!(day >= 1) || day > today) return;
      if (eventStartDay != null && eventStartDay > day) return;
      if (eventEndDay != null && eventEndDay < day) return;
      if (remainDays != null && eventEndDay != null &&
          remainDays !== eventEndDay - day + 1) return;
      var dailyRev = Math.round(_ch391aNum(o.dailyRevBefore, 0, 100000000, 0));
      if (!(dailyRev > 0)) return;
      if (Math.round(_ch391aNum(o.basisYuan, 0, 1e12, 0)) !== dailyRev) return;
      var lostGuests = _ch391aLostGuests(dailyOrders, guestFactor);
      var lgRaw = o.lostGuestsDayBefore;
      if (lostGuests == null) { if (lgRaw != null) return; }
      else if (_ch391aReadNum(lgRaw, 0, 1000000) == null ||
          _ch391aRound1(lgRaw) !== lostGuests) return;
      var est = _ch391aEstLostRev(dailyRev, guestFactor);
      var estRaw = o.estLostRevBefore;
      if (est == null) { if (estRaw != null) return; }
      else if (Math.round(_ch391aNum(estRaw, -1, 1e12, -1)) !== est) return;
      var cost = _ch391aCost(kind, dailyRev);
      if (Math.round(_ch391aNum(o.baseYuan, 0, 1e12, 0)) !== cost.baseYuan ||
          Math.round(_ch391aNum(o.subYuan, 0, 1e12, 0)) !== cost.subYuan ||
          Math.round(_ch391aNum(o.totalYuan, 0, 1e12, 0)) !== cost.totalYuan) return;
      var docNo = String(o.docNo || '');
      var m = new RegExp('^' + _ch391aDocPrefix[kind] + '-(\\d{8})-(\\d{3,9})$')
        .exec(docNo);
      if (!m || m[1] !== _ch391aYmd(day)) return;
      var eventTitle = String(o.eventTitleBefore || '').trim().slice(0, 60);
      if (/[<>]/.test(eventTitle)) return;
      entries.push({
        id: 'chain391a-' + (+m[2]), docNo: docNo, kind: kind,
        kindName: _ch391aKindNames[kind],
        storeId: String(o.storeId), storeName: storeName,
        phaseBefore: phase, guestFactorBefore: guestFactor,
        lostPctBefore: lostPct, trafficBaseBefore: trafficBase,
        phaseFactorBefore: phaseFactor, cityWeightBefore: cityWeight,
        queueCountBefore: queueCount, remainDaysBefore: remainDays,
        eventStartDayBefore: eventStartDay, eventEndDayBefore: eventEndDay,
        eventTitleBefore: eventTitle, severityBefore: severity,
        dailyOrdersBefore: dailyOrders,
        lostGuestsDayBefore: lostGuests, estLostRevBefore: est,
        dailyRevBefore: dailyRev,
        storeRatingBefore: storeRating, healthBefore: health,
        basisYuan: dailyRev,
        baseYuan: cost.baseYuan, subYuan: cost.subYuan,
        totalYuan: cost.totalYuan,
        day: day, basis: String(o.basis || '').slice(0, 240),
        seqNo: +m[2], verified: false,
      });
    });
  /* 公司流水一笔只认一笔记录：认领绑流水上的 bizRef
   * （店编号对上）加单号、日子、金额、摘要里的种类、
   * 客人约少几成、还剩天数，假记录换一家店、换个种
   * 类抢不到真记录那笔流水；认领次序按记录内容定
   * 死，不靠存档里摆的先后。 */
  var hitsByDoc = Object.create(null);
  hits.forEach(function (h) {
    if (!h.refunded) (hitsByDoc[h.docNo] || (hitsByDoc[h.docNo] = [])).push(h);
  });
  var claimOk = function (h, e) {
    return h.docNo === e.docNo && h.day === e.day &&
          h.amountYuan === e.totalYuan &&
          h.bizId === e.storeId && h.kind === e.kind &&
          h.storeName === e.storeName &&
          h.lostPct === e.lostPctBefore &&
          h.remainDays === e.remainDaysBefore;
  };
  entries.forEach(function (e) {
    e._sortKey = JSON.stringify(e);
    e._full = (hitsByDoc[e.docNo] || []).some(function (h) {
      return claimOk(h, e);
    });
  });
  /* 同单号先认与流水全对平的那笔，假记录抢不走凭证 */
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
  entries.forEach(function (e) {
    delete e._sortKey; delete e._full;
  });
  entries = entries.filter(function (e) {
    return e.verified || !_ch391aJournalCovered(e.day);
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
  var latestCap = Math.max(P.entryCap * 4,
    Object.keys(latestByStore).length);
  var kept = [];
  var keptSet = new Set();
  var keptDays = Object.create(null);
  var keepOne = function (e) {
    kept.push(e); keptSet.add(e);
    (keptDays[e.storeId] || (keptDays[e.storeId] = [])).push(e.day);
  };
  entries.forEach(function (e) {
    if (kept.length >= latestCap) return;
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
  var _st425 = _ch391aState();
  var _mo425 = _st425 && _ch391aIsObj(_st425.money) ? _st425.money : null;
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
      Math.round(_ch391aNum(st.engagedDay, 0, 100000, 0))),
    stores: storeRecs, entries: entries, agg: _agg425,
  };
}
function _ch391aPeek() {
  if (!_ch391aHasState()) return null;
  try {
    var clean = _ch391aClean(GAME.state.cross.chain391a);
    if (clean) GAME.state.cross.chain391a = clean;
    return clean;
  } catch (e) { return null; }
}
function _ch391aEnsure() {
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return null;
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object' ||
      Array.isArray(GAME.state.cross)) {
    GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  if (!_ch391aHasState()) GAME.state.cross.chain391a = _ch391aBlank(_ch391aDay());
  return _ch391aPeek();
}
/* 读档后以存档为准：传存档里的 chain391a，旧档传
 * undefined 删掉残留，不串档。 */
function chain391aRestore(saved) {
  if (arguments.length === 0) return _ch391aPeek();
  _ch391aMsg = ''; _ch391aConfirm = ''; _ch391aSelId = '';
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return null;
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object' ||
      Array.isArray(GAME.state.cross)) {
    GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  if (saved && typeof saved === 'object' && !Array.isArray(saved)) {
    GAME.state.cross.chain391a =
      _ch391aClean(JSON.parse(JSON.stringify(saved)));
  } else {
    delete GAME.state.cross.chain391a;
  }
  return _ch391aPeek();
}

/* ---------- 读现账（只读，不落键、不替别家的账落键） ---------- */
/* 公司本月利润：守卫读成本那张卡的公司口径，读不到明
 * 说暂缺，不编利润。 */
function _ch391aCompanyProfit() {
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
/* 城市更新大工程的原读数与默认天数：守卫读城里大事
 * 那本账的规矩，读不到返回 null 明说暂缺，不编。 */
function _ch391aCityDef() {
  try {
    if (typeof WEV_KINDS === 'undefined' || !WEV_KINDS ||
        !_ch391aIsObj(WEV_KINDS.annualCity)) return null;
    var d = WEV_KINDS.annualCity;
    return {
      name: String(d.name || '城市更新大工程开工').slice(0, 60),
      traffic: _ch391aReadNum(d.traffic, 0.5, 1.15),
      warnDays: _ch391aReadNum(d.warnDays, 0, 1000),
      fermentDays: _ch391aReadNum(d.fermentDays, 0, 1000),
      effectDays: _ch391aReadNum(d.effectDays, 0, 10000),
    };
  } catch (e) { return null; }
}
/* 路上待办里的施工封路：只窥视待办原格的标题与种类，
 * 条数与第一条说法摆出来；待办不在场明说暂缺。 */
function _ch391aQueueBook() {
  var out = { known: false, count: null, labels: [] };
  try {
    if (typeof SIM === 'undefined' || !SIM || !Array.isArray(SIM.queue)) return out;
  } catch (e) { return out; }
  out.known = true;
  out.count = 0;
  SIM.queue.slice(0, 5000).forEach(function (q) {
    if (!_ch391aIsObj(q)) return;
    var t = String(q.label || '') + String(q.kind || '');
    if (t.indexOf('施工') >= 0 || t.indexOf('封路') >= 0 ||
        t.indexOf('管制') >= 0 || t.indexOf('事故') >= 0) {
      out.count++;
      var label = String(q.label || '').trim().slice(0, 40);
      if (label && out.labels.length < 3) out.labels.push(label);
    }
  });
  return out;
}
/* 城里大事账里的城市更新大工程：只窥视原格，不调会
 * 清洗补字段的入口；阶段日子缺了照规矩推算、不写回。 */
function _ch391aRoadBook(today) {
  var state = _ch391aState();
  var wev = state && _ch391aIsObj(state.worldEvents) ? state.worldEvents : null;
  var queue = _ch391aQueueBook();
  var book = { wevKnown: !!(wev && Array.isArray(wev.active)),
    queueKnown: queue.known, queueCount: queue.count,
    queueLabels: queue.labels, event: null };
  if (!book.wevKnown) return book;
  var def = _ch391aCityDef();
  var best = null;
  wev.active.slice(0, 200).forEach(function (ev) {
    if (!_ch391aIsObj(ev) || ev.kind !== 'annualCity') return;
    var startDay = _ch391aReadNum(ev.startDay, 1, 100000);
    if (startDay == null) {
      if (!best) best = { broken: true };
      return;
    }
    startDay = Math.round(startDay);
    if (startDay > today) return;
    var sevRaw = _ch391aReadNum(ev.severity, 1, 3);
    var severity = sevRaw == null ? null : Math.round(sevRaw);
    var warnEnd = _ch391aReadNum(ev.warnEndDay, 0, 100000);
    if (warnEnd == null) {
      var warnDays = _ch391aReadNum(ev.warnDays, 0, 1000);
      if (warnDays == null && def) warnDays = def.warnDays;
      if (warnDays == null) { if (!best) best = { broken: true }; return; }
      warnEnd = startDay + warnDays - 1;
    }
    var fermentEnd = _ch391aReadNum(ev.fermentEndDay, 0, 100000);
    if (fermentEnd == null) {
      var fermentDays = _ch391aReadNum(ev.fermentDays, 0, 1000);
      if (fermentDays == null && def) fermentDays = def.fermentDays;
      if (fermentDays == null) { if (!best) best = { broken: true }; return; }
      fermentEnd = warnEnd + fermentDays;
    }
    var endDay = _ch391aReadNum(ev.endDay, 0, 100000);
    if (endDay == null) {
      var effectDays = _ch391aReadNum(ev.effectDays, 0, 10000);
      if (effectDays == null && def && def.effectDays != null) {
        effectDays = def.effectDays + ((severity || 2) - 1) * 3;
      }
      if (effectDays == null) { if (!best) best = { broken: true }; return; }
      endDay = fermentEnd + effectDays;
    }
    endDay = Math.round(endDay);
    if (today > endDay) return;
    var trafficBase = _ch391aReadNum(ev.trafficBase, 0.5, 1.15);
    if (trafficBase == null && def) trafficBase = def.traffic;
    var cities = null;
    if (Array.isArray(ev.cities)) {
      cities = [];
      ev.cities.slice(0, 50).forEach(function (c) {
        if (!_ch391aIsObj(c) || !c.city) return;
        var w = _ch391aReadNum(c.weight, 0, 2);
        var share = _ch391aReadNum(c.share, 0, 1);
        cities.push({ city: String(c.city).slice(0, 20),
          weight: w == null ? 1 : w, share: share == null ? 0 : share });
      });
      if (!cities.length) cities = null;
    }
    var phaseFactor = today <= warnEnd ? 0 : today <= fermentEnd ? 0.5 : 1;
    var intensity = _ch391aReadNum(ev.intensity, 0, 5);
    var dailyYuan = _ch391aReadNum(ev.dailyYuan, 0, 100000000);
    var cand = {
      broken: false,
      title: String(ev.title || (def && def.name) || '道路施工')
        .trim().slice(0, 60),
      detail: String(ev.detail || '').trim().slice(0, 160),
      startDay: startDay, warnEndDay: Math.round(warnEnd),
      fermentEndDay: Math.round(fermentEnd), endDay: endDay,
      remainDays: endDay - today + 1,
      severity: severity,
      trafficBase: trafficBase == null ? null : _ch391aRound3(trafficBase),
      phaseFactor: phaseFactor,
      phaseTxt: phaseFactor === 0 ? '围挡还没立起来'
        : phaseFactor === 0.5 ? '围挡正在立' : '围挡已经立满',
      cities: cities,
      choiceLabel: _ch391aIsObj(ev.choice)
        ? String(ev.choice.label || '').trim().slice(0, 40) : '',
      dailyExtraYuan: dailyYuan != null && intensity != null
        ? Math.round(dailyYuan * intensity * phaseFactor) : null,
    };
    if (!best || best.broken ||
        (cand.trafficBase != null &&
          (best.trafficBase == null || cand.trafficBase < best.trafficBase))) {
      best = cand;
    }
  });
  book.event = best;
  return book;
}
/* 这座城被工程牵连多重：店在波及城市里照那座城的轻
 * 重，不在就不受牵连；店没登记城市照波及城市平均。 */
function _ch391aCityWeight(event, city) {
  if (!event || event.broken) return null;
  if (!event.cities) return 1;
  if (city) {
    var hit = null;
    event.cities.forEach(function (c) { if (c.city === city) hit = c; });
    return hit ? _ch391aRound3(hit.weight) : 0;
  }
  var wsum = 0, ssum = 0;
  event.cities.forEach(function (c) {
    wsum += c.weight * Math.max(c.share, 0.01);
    ssum += Math.max(c.share, 0.01);
  });
  return ssum > 0 ? _ch391aRound3(wsum / ssum) : 1;
}
/* 配送那本账原格：在途单几单、近七天超时几单赔偿多
 * 少。只窥视，不调会补种子的入口。 */
function _ch391aDeliveryBook(today) {
  var state = _ch391aState();
  var deliv = state && _ch391aIsObj(state.delivery) ? state.delivery : null;
  if (!deliv) return null;
  var out = { activeByStore: Object.create(null),
    timeout7ByStore: Object.create(null), comp7ByStore: Object.create(null) };
  var activeStates = ['placed', 'accepted', 'cooking', 'ready',
    'dispatched', 'picked', 'delivering'];
  (Array.isArray(deliv.orders) ? deliv.orders : [])
    .slice(0, 20000).forEach(function (o) {
      if (!_ch391aIsObj(o) || o.storeId == null) return;
      if (activeStates.indexOf(o.state) < 0) return;
      var k = String(o.storeId);
      out.activeByStore[k] = (out.activeByStore[k] || 0) + 1;
    });
  (Array.isArray(deliv.ledger) ? deliv.ledger : [])
    .slice(0, 50000).forEach(function (l) {
      if (!_ch391aIsObj(l) || l.storeId == null) return;
      var d = _ch391aReadNum(l.day, 0, 100000);
      if (d == null || d > today || today - d >= 7) return;
      var k = String(l.storeId);
      if (l.anomaly === 'timeout') {
        out.timeout7ByStore[k] = (out.timeout7ByStore[k] || 0) + 1;
      }
      var comp = _ch391aReadNum(l.compensation, 0, 1000000);
      if (comp != null) out.comp7ByStore[k] = (out.comp7ByStore[k] || 0) + comp;
    });
  return out;
}
/* 一家店门口施工这一串：围挡样子、客人约少几成、约
 * 少来多少客少卖多少、骑手被拖到哪。只窥视原格。 */
function _ch391aRow(s, today, road, deliv) {
  var ld = _ch391aIsObj(s.lastDay) ? s.lastDay : {};
  var lastRev = _ch391aReadNum(ld.revenue, 0, 100000000);
  var todayRev = _ch391aReadNum(s.revenue, 0, 100000000);
  var dailyRev = lastRev > 0 ? Math.round(lastRev)
    : todayRev > 0 ? Math.round(todayRev) : null;
  var dailyRevSrc = lastRev > 0 ? '昨日结算' : todayRev > 0 ? '今日' : '';
  var lastOrders = _ch391aReadNum(ld.orders, 0, 1000000);
  var dailyOrders = lastOrders > 0 ? Math.round(lastOrders) : null;
  var open = !s.status || s.status === '营业中';
  var key = String(s.id);
  var city = String(s.city || '').trim().slice(0, 20);
  var ev = road.event;
  var eventOk = !!(ev && !ev.broken);
  var cityWeight = eventOk ? _ch391aCityWeight(ev, city) : null;
  var guestFactor = eventOk
    ? _ch391aGuestFactor(ev.trafficBase, ev.phaseFactor, cityWeight) : null;
  var queueCount = road.queueKnown ? road.queueCount : null;
  var phase;
  if (!open) phase = 'closed';
  else if (eventOk && guestFactor != null) {
    phase = _ch391aPhaseOf(guestFactor, queueCount);
  } else if (queueCount != null && queueCount >= 1) phase = 'pressed';
  else if (road.wevKnown && !ev) phase = 'calm';
  else phase = 'missing';
  if (phase === 'calm' && guestFactor == null) guestFactor = 1;
  var lostPct = _ch391aLostPct(guestFactor);
  var rawName = String(s.name || '').trim().slice(0, 60);
  var storeRating0 = _ch391aReadNum(s.rating, 0, 5);
  var health0 = _ch391aReadNum(s.health, 0, 100);
  var row = {
    id: key, rawId: s.id,
    name: rawName || '没名字的店',
    nameOk: !!rawName && !/[<>]/.test(rawName),
    city: city,
    zone: String(s.zone || '').trim().slice(0, 30),
    kind: String(s.kind || '').trim().slice(0, 20),
    mgr: String(s.mgr || '').trim().slice(0, 24),
    status: String(s.status || '营业中').slice(0, 20),
    open: open,
    phase: phase, phaseName: _ch391aPhaseNames[phase],
    eligible: phase === 'severe' || phase === 'pressed',
    guestFactor: phase === 'closed' || phase === 'missing' ? null : guestFactor,
    lostPct: phase === 'closed' || phase === 'missing' ? null : lostPct,
    trafficBase: eventOk ? ev.trafficBase : null,
    phaseFactor: eventOk ? ev.phaseFactor : null,
    cityWeight: cityWeight,
    eventTitle: eventOk ? ev.title : '',
    eventStartDay: eventOk ? ev.startDay : null,
    eventEndDay: eventOk ? ev.endDay : null,
    remainDays: eventOk ? ev.remainDays : null,
    severity: eventOk ? ev.severity : null,
    queueCount: queueCount,
    dailyOrders: dailyOrders,
    lostGuestsDay: _ch391aLostGuests(dailyOrders,
      phase === 'closed' || phase === 'missing' ? null : guestFactor),
    estLostRevYuan: _ch391aEstLostRev(dailyRev,
      phase === 'closed' || phase === 'missing' ? null : guestFactor),
    dailyRevYuan: dailyRev, dailyRevSrc: dailyRevSrc,
    activeDeliv: deliv ? (deliv.activeByStore[key] || 0) : null,
    timeout7: deliv ? (deliv.timeout7ByStore[key] || 0) : null,
    comp7Yuan: deliv ? Math.round(deliv.comp7ByStore[key] || 0) : null,
    storeRating: storeRating0 == null ? null : _ch391aRound1(storeRating0),
    health: health0 == null ? null : Math.round(health0),
    helpCount: 0, lastDay: 0, lastTxt: '', nextDay: 0, nextTxt: '',
    missing: [],
  };
  if (open && phase === 'missing') {
    if (!road.wevKnown && !(queueCount >= 1)) row.missing.push('城里施工账');
    else if (ev && ev.broken) row.missing.push('工程开工日子');
    else if (eventOk && ev.trafficBase == null) row.missing.push('进店客人读数');
    else row.missing.push('城里施工账');
  }
  if (dailyRev == null) row.missing.push('日营收');
  if (dailyOrders == null) row.missing.push('昨日单量');
  if (!deliv) row.missing.push('配送账');
  return row;
}
function _ch391aBook(today, st) {
  var state = _ch391aState();
  var list = state && _ch391aIsObj(state.stores) &&
    Array.isArray(state.stores.list) ? state.stores.list : null;
  var book = { known: false, rows: [], storeCount: null,
    openCount: null, severeCount: 0, pressedCount: 0,
    estLostTotal: null, lostGuestsTotal: null, missing: [],
    road: null };
  if (!list) {
    book.missing = ['门店名单', '城里施工账', '日营收'];
    book.road = _ch391aRoadBook(today);
    return book;
  }
  var road = _ch391aRoadBook(today);
  var deliv = _ch391aDeliveryBook(today);
  book.road = road;
  var seen = Object.create(null);
  var estSum = 0, estKnown = 0, guestSum = 0, guestKnown = 0;
  list.slice(0, 1000).forEach(function (s) {
    if (!_ch391aIsObj(s) || _ch391aBadId(s.id)) return;
    var key = String(s.id);
    if (seen[key]) return;
    seen[key] = true;
    var row = _ch391aRow(s, today, road, deliv);
    var rec = st && st.stores ? st.stores[key] : null;
    if (rec) {
      row.helpCount = rec.count;
      row.lastDay = rec.lastDay;
      row.lastTxt = rec.lastDay ? _ch391aDate(rec.lastDay) : '';
      row.nextDay = rec.lastDay ? rec.lastDay + _ch391aParams.coolDays : 0;
      row.nextTxt = row.nextDay > today ? _ch391aDate(row.nextDay) : '';
    }
    if (row.phase === 'severe') book.severeCount++;
    if (row.phase === 'pressed') book.pressedCount++;
    if (row.eligible) {
      if (row.estLostRevYuan != null) { estSum += row.estLostRevYuan; estKnown++; }
      if (row.lostGuestsDay != null) {
        guestSum += row.lostGuestsDay; guestKnown++;
      }
    }
    book.rows.push(row);
  });
  book.storeCount = book.rows.length;
  book.openCount = book.rows.filter(function (r) { return r.open; }).length;
  book.known = book.storeCount > 0;
  if (book.severeCount || book.pressedCount) {
    if (estKnown) book.estLostTotal = estSum;
    if (guestKnown) book.lostGuestsTotal = _ch391aRound1(guestSum);
  }
  /* 围挡封路的排最前、绕路少客的其次，约少卖越要紧越靠前 */
  var rank = { severe: 0, pressed: 1, calm: 2, closed: 3, missing: 3 };
  book.rows.sort(function (a, b) {
    if (rank[a.phase] !== rank[b.phase]) return rank[a.phase] - rank[b.phase];
    return (b.estLostRevYuan || 0) - (a.estLostRevYuan || 0) ||
      (b.lostPct || 0) - (a.lostPct || 0);
  });
  if (!book.storeCount) book.missing.push('门店名单');
  else if (!book.severeCount && !book.pressedCount) {
    book.missing.push('围挡挡着的店');
  }
  return book;
}
/* 干预一回的账：照日营收算办事花费，能不能办、为什么
 * 不能，都在这里说清。 */
function _ch391aStep(row, kind, today, cash) {
  var cost = row && row.dailyRevYuan > 0
    ? _ch391aCost(kind, row.dailyRevYuan)
    : { baseYuan: _ch391aParams[kind].baseYuan, subYuan: 0, totalYuan: 0 };
  var why = '';
  if (!row) why = '没认出这是哪家店';
  else if (_ch391aBadId(row.id) || !row.nameOk) {
    why = '这家店的编号或名字暂缺，先把门店账记细了再办';
  } else if (row.phase === 'closed') {
    why = row.name + '眼下' + row.status + '，没开门接客，门口围挡再高也先开门再说，不凭空花钱';
  } else if (row.phase === 'missing') {
    why = row.name + '的' + row.missing.join('、') +
      '有一格暂缺，先把账记细了再办，免得闭着眼睛花钱';
  } else if (row.phase === 'calm') {
    why = row.name + '门口通畅' +
      (row.eventTitle ? '，' + row.eventTitle + '没挡着这家店' : '') +
      '，眼下' + _ch391aKindNames[kind] +
      '是白花钱，日常招呼就够了';
  } else if (row.dailyRevYuan == null) {
    why = row.name + '的日营收暂缺，先把账记细了再办，免得闭着眼睛花钱';
  } else if (row.dailyRevYuan != null && !(row.dailyRevYuan > 0)) {
    why = row.name + '的日营收还没记清，先把账记细了再办，免得闭着眼睛花钱';
  } else if (!(cost.totalYuan > 0)) {
    why = row.name + '这一回的办事花费还没算清，先把账记细了再办，免得闭着眼睛花钱';
  } else if (/[<>]/.test(row.eventTitle || '')) {
    why = row.name + '门口工程的名字还没记清，先把城里施工账核细了再办，免得闭着眼睛花钱';
  } else if (row.guestFactor != null &&
      (row.guestFactor < 0.5 || row.guestFactor > 1.15)) {
    why = row.name + '进店客人读数和眼下的账对不上，先把城里施工账核细了再办，免得闭着眼睛花钱';
  } else if (row.lostGuestsDay > 1000000 || row.remainDays > 100000 ||
      row.eventEndDay > 100000 || row.eventStartDay > 100000) {
    why = row.name + '门口工程的账多得和眼下的账对不上，先把城里施工账核细了再办，免得闭着眼睛花钱';
  } else if (row.nextDay > today) {
    why = '上回' + row.lastTxt + '刚给这家店办过，' +
      row.nextTxt + '之后再办下一回';
  } else if (cash == null) why = '公司现金的账还没对上，先不办';
  else if (cash < cost.totalYuan) {
    why = '这一回要花 ' + _ch391aMoney(cost.totalYuan) +
      '，公司现金只有 ' + _ch391aMoney(cash) + '，还差 ' +
      _ch391aMoney(cost.totalYuan - cash);
  }
  return {
    kind: kind, kindName: _ch391aKindNames[kind],
    baseYuan: cost.baseYuan, subYuan: cost.subYuan,
    totalYuan: cost.totalYuan,
    basisYuan: row ? row.dailyRevYuan : null,
    can: !why, why: why || '现在就可以办',
  };
}

/* 选中店的链条逐环摆：每一环读数与一句话，读不到明
 * 说暂缺；现金摆哪头与几方关系各占一环。 */
function _ch391aChain(row, group) {
  var steps = [];
  if (!row) return steps;
  var mgrTxt = row.mgr ? '店长' + row.mgr : '这家店的店长';
  var place = [row.city, row.zone].filter(Boolean).join(' · ');
  var ev = group.event;
  /* 一、围挡封路从哪来 */
  var roadText, roadValue;
  if (row.phase === 'closed') {
    roadText = row.name + '眼下' + row.status + '，没开门接客，' +
      '门口施工先传不到这家店账上；重新开门了这里就会摆出来。';
    roadValue = '没开门';
  } else if (row.phase === 'missing') {
    roadText = row.name + (place ? '在' + place : '') +
      '，门口施工暂缺：' + row.missing.join('、') +
      '有一格没记上，不编工程、不编封路。';
    roadValue = '暂缺';
  } else if (ev && !ev.broken) {
    roadText = row.name + (place ? '在' + place : '') + '，' +
      ev.title + '，' + _ch391aDate(ev.startDay) + '开工，' +
      ev.phaseTxt + '，预计' + _ch391aDate(ev.endDay) +
      '收尾，还剩 ' + ev.remainDays + ' 天' +
      (ev.cities
        ? '；波及' + ev.cities.map(function (c) { return c.city; }).join('、')
        : '') +
      (row.cityWeight === 0
        ? '，这家店不在波及的城市里，围挡挡不着它'
        : '') +
      (group.queueCount >= 1
        ? '；路上还有施工封路 ' + group.queueCount + ' 处' +
          (group.queueLabels.length
            ? '（' + group.queueLabels.join('；') + '）' : '')
        : '') +
      (ev.choiceLabel
        ? '。这件大事已经拍过「' + ev.choiceLabel + '」，那笔钱走那条路，' +
          '这里不重复算' : '') +
      '。围挡一立，门口那条路就窄了：客人要绕、骑手要绕，' +
      '招牌还被挡着，路过的人看不见店门。';
    roadValue = row.phaseName +
      (ev.remainDays != null ? ' · 还剩 ' + ev.remainDays + ' 天' : '');
  } else {
    roadText = row.name + (place ? '在' + place : '') +
      '，城里大事账上没摆着大工程，路上施工封路 ' +
      (group.queueCount == null ? '暂缺' : group.queueCount + ' 处') +
      (group.queueLabels.length
        ? '（' + group.queueLabels.join('；') + '）' : '') +
      '。封路先挡的是骑手与开车来的客人，进店客人约少几成暂缺，不编。';
    roadValue = row.phaseName;
  }
  steps.push({ key: 'road', label: '一、围挡封路从哪来',
    known: row.phase !== 'missing' && row.phase !== 'closed',
    value: roadValue, text: roadText });
  /* 二、进店客人被挡多少 */
  var guestText;
  if (row.lostPct == null) {
    guestText = row.name + '进店客人被挡多少暂缺：' +
      (row.phase === 'closed' ? '没开门' : '施工账') +
      '有一格没记上，先算不了，不拿零冒充。';
  } else if (row.lostPct <= 0) {
    guestText = row.name + '门口通畅，进店客人约不少' +
      (row.storeRating != null
        ? '；门店评分眼下 ' + row.storeRating + ' 分、店况 ' +
          (row.health != null ? row.health + ' 分' : '暂缺') : '') +
      '。围挡没挡着这家店，靠日常招呼维护就够。';
  } else {
    guestText = row.name + '照眼下围挡，进店客人约少 ' + row.lostPct +
      '%（估算）' +
      (row.phase === 'severe'
        ? '，围挡封路压得实：熟客绕得进来，生客看见围挡就转去别家，' +
          '饭点那阵人流先被挡在路口。'
        : '，绕路少客：客人不是不来，是绕一圈嫌麻烦，' +
          '赶时间的先去了顺路的那家。') +
      (row.storeRating != null
        ? '门店评分眼下 ' + row.storeRating + ' 分、店况 ' +
          (row.health != null ? row.health + ' 分' : '暂缺') + '。' : '') +
      '客人少了，后厨与座位先闲下来，房租人工照旧走。';
  }
  steps.push({ key: 'guests', label: '二、进店客人被挡多少',
    known: row.lostPct != null,
    value: row.lostPct == null ? '暂缺'
      : row.lostPct > 0 ? '客人约少 ' + row.lostPct + '%' : '约不少客',
    text: guestText });
  /* 三、约少来多少客、少卖多少 */
  var lostText;
  if (row.estLostRevYuan == null) {
    lostText = row.name + '约少卖多少暂缺：' +
      (row.phase === 'closed' ? '没开门'
        : row.dailyRevYuan == null ? '日营收' : '进店客人读数') +
      '有一格没记上，先算不了，不拿零冒充。';
  } else if (row.estLostRevYuan === 0) {
    lostText = row.name + '门口通畅，照眼下围挡约不少卖；' +
      '施工的账主要压在别家被挡着的店。';
  } else {
    lostText = row.name + '日营收约 ' + _ch391aMoney(row.dailyRevYuan) +
      '（' + row.dailyRevSrc + '）' +
      (row.dailyOrders != null ? '、昨日 ' + row.dailyOrders + ' 单' : '') +
      '，照客人约少 ' + row.lostPct + '% 折算，一天约少来 ' +
      (row.lostGuestsDay != null ? row.lostGuestsDay + ' 位客人、' : '') +
      '约少卖 ' + _ch391aMoney(row.estLostRevYuan) + '（估算）' +
      (row.remainDays != null
        ? '；围挡还剩 ' + row.remainDays + ' 天，照这个样子拖下去' +
          '约少卖 ' + _ch391aMoney(row.estLostRevYuan * row.remainDays) +
          '（估算，围挡轻重会变）' : '') +
      '。少来的客人不会自己补回来：座位空着，备好的料还得处理。' +
      '真卖多少由门店那本账记，这里不另加不另扣现金，' +
      '围挡挡客也不重复算。';
  }
  steps.push({ key: 'lost', label: '三、约少来多少客、少卖多少',
    known: row.estLostRevYuan != null,
    value: row.estLostRevYuan == null ? '暂缺'
      : row.estLostRevYuan > 0
        ? '一天约少卖 ' + _ch391aMoney(row.estLostRevYuan) : '约不少卖',
    text: lostText });
  /* 四、骑手绕行被拖到哪 */
  var delivText;
  if (row.activeDeliv == null && group.queueCount == null) {
    delivText = row.name + '骑手绕行暂缺：配送账与路上待办都没摆上桌，' +
      '先算不了，不编超时。';
  } else {
    delivText = row.name +
      (group.queueCount == null
        ? '路上施工封路暂缺'
        : group.queueCount >= 1
          ? '路上施工封路 ' + group.queueCount +
            ' 处，骑手绕行、路上约慢两成，送到客人手里约多花四分之一时间'
          : '路上眼下没有施工封路，骑手照常走') +
      (row.activeDeliv != null
        ? '；这家店在途外卖单 ' + row.activeDeliv + ' 单' : '') +
      (row.timeout7 != null
        ? '，近七天配送超时 ' + row.timeout7 + ' 单、赔偿一共 ' +
          _ch391aMoney(row.comp7Yuan) + '（已经付过的钱）' : '') +
      '。骑手绕远了，下一单就接得晚，饭点单压着，' +
      '客人等久了给差评、退单，账又绕回门店。' +
      '超时赔偿走配送那条路，这里不重复算。';
  }
  steps.push({ key: 'delivery', label: '四、骑手绕行被拖到哪',
    known: row.activeDeliv != null || group.queueCount != null,
    value: group.queueCount == null ? '暂缺'
      : group.queueCount >= 1
        ? '封路 ' + group.queueCount + ' 处 · 路上约慢两成' : '路上通畅',
    text: delivText });
  /* 五、传到门店与集团账 */
  var moneyText;
  if (row.phase === 'missing' || row.phase === 'closed') {
    moneyText = row.name + '门口施工这串眼下摆不全，传到账上多少先算不了；' +
      '公司现金眼下 ' +
      (group.cashYuan == null ? '暂缺' : _ch391aMoney(group.cashYuan)) + '。';
  } else {
    moneyText = row.name + '日营收约 ' +
      (row.dailyRevYuan == null ? '暂缺'
        : _ch391aMoney(row.dailyRevYuan) + '（' + row.dailyRevSrc + '）') +
      (row.estLostRevYuan != null && row.estLostRevYuan > 0
        ? '，照眼下围挡一天约少卖 ' + _ch391aMoney(row.estLostRevYuan) +
          '（估算）' +
          (row.dailyRevYuan > 0
            ? '，约占一天营收百分之' +
              _ch391aRound1(row.estLostRevYuan / row.dailyRevYuan * 100) : '')
        : '') +
      (group.severeCount || group.pressedCount
        ? '；眼下围挡封路的店 ' + group.severeCount + ' 家、绕路少客的 ' +
          group.pressedCount + ' 家' +
          (group.estLostTotal != null
            ? '，这几家一天合计约少卖 ' +
              _ch391aMoney(group.estLostTotal) + '（估算）' : '')
        : '') +
      (ev && !ev.broken && ev.dailyExtraYuan > 0
        ? '；工程期公司每天另有额外开支约 ' +
          _ch391aMoney(ev.dailyExtraYuan) + '（走城里大事那条路）' : '') +
      '。公司现金眼下 ' +
      (group.cashYuan == null ? '暂缺' : _ch391aMoney(group.cashYuan)) +
      (group.companyProfit
        ? '，' + (group.companyProfit.ymTxt || '本月') + '公司利润约 ' +
          _ch391aMoney(group.companyProfit.profitYuan)
        : '，公司本月利润暂缺') +
      '。一家店门口施工先动的是这家店的客人与骑手，再动集团现金与利润；' +
      '不在波及城市的店，客人不一样，不跟着一起变。';
  }
  steps.push({ key: 'money', label: '五、传到门店与集团账',
    known: row.eligible || row.phase === 'calm',
    value: row.estLostRevYuan != null && row.estLostRevYuan > 0
      ? '一天约少卖 ' + _ch391aMoney(row.estLostRevYuan) : '暂缺',
    text: moneyText });
  /* 六、现金摆哪头 */
  var detourCost = row.dailyRevYuan > 0
    ? _ch391aCost('detour', row.dailyRevYuan).totalYuan : null;
  var guideCost = row.dailyRevYuan > 0
    ? _ch391aCost('guide', row.dailyRevYuan).totalYuan : null;
  var oppText;
  if (detourCost == null || !row.eligible) {
    oppText = row.phase === 'calm'
      ? '门口通畅，绕行配送排班与门口迎客引导眼下都是白花钱；' +
        '现金留着，等哪家店门口立起围挡再比。'
      : '日营收暂缺或这家店施工账暂缺，绕行配送排班与门口迎客引导' +
        '哪头划算先算不了；现金先留在公司账上，等账记进来再比。';
  } else {
    oppText = '绕行配送排班眼下要花 ' + _ch391aMoney(detourCost) +
      '，现金先出去这一截，换的是骑手路线与取餐点排顺、' +
      '饭点不压单、超时赔偿少一些；门口迎客引导花 ' +
      _ch391aMoney(guideCost) +
      '，便宜些，围挡外挂指引牌、派人在路口迎客带路，' +
      '把绕晕的生客领进店。什么都不办，围挡照样立着' +
      (row.estLostRevYuan > 0
        ? '，一天约少卖的 ' + _ch391aMoney(row.estLostRevYuan) +
          ' 就靠日常慢慢补' : '') +
      (row.remainDays != null ? '，还剩 ' + row.remainDays + ' 天' : '') +
      '；迎客引导跟一天营收比约是 ' +
      _ch391aRound1(guideCost / Math.max(1, row.dailyRevYuan) * 100) +
      '%。哪头划算，看客人是被围挡挡在门外、还是外卖单压在路上、' +
      '围挡还剩多少天、现金眼下紧不紧。真卖多少仍走门店那条路，' +
      '这一笔不重复算。';
  }
  steps.push({ key: 'opportunity', label: '六、绕行排班还是门口迎客',
    known: detourCost != null && row.eligible,
    value: row.remainDays != null
      ? '围挡还剩 ' + row.remainDays + ' 天' : '暂缺',
    text: oppText });
  /* 七、几方关系 */
  steps.push({ key: 'people', label: '七、谁和谁连着', known: true,
    value: row.name,
    text: '客人在路口看见围挡，先掂量绕这一圈值不值，熟客绕得进来、' +
      '生客转去顺路的那家；施工围挡按工程日子立、按日子拆，' +
      '不会因为店里生意淡就提前撤，围挡外那条窄路客人骑手一起挤；' +
      '骑手绕行送单，路上慢了下一单就晚，超时赔偿与差评跟着来；' +
      mgrTxt + '守门口与排班，指引牌挂得醒目、迎客的人站对路口、' +
      '绕行路线跟骑手说清，客人就少丢一些，拖着不管生客越绕越少；' +
      '总部运营看各店围挡轻重与还剩天数，老板亲手定绕行排班还是' +
      '门口迎客。施工先动的是门口那条路，跟着动的是进店客人与' +
      '骑手时效，再往后才是少卖多少、赔偿多少、门店营收与集团现金；' +
      '拖着不理，客人习惯了去别家，围挡拆了也未必马上回来。' });
  return steps;
}
/* ---------- 一个月回看：办时各环读数对眼下同一家店 ---------- */
function _ch391aEntryView(e, rowById, today) {
  var row = rowById[e.storeId] || null;
  var dueDay = e.day + _ch391aParams.windowDays;
  var cmp = function (label, before, now) {
    if (before == null && now == null) return '';
    return label + '办时' + (before == null ? '暂缺' : before) +
      '、眼下' + (now == null ? '暂缺' : now);
  };
  var parts = [
    cmp('围挡样子', _ch391aPhaseNames[e.phaseBefore],
      row ? row.phaseName : null),
    cmp('客人约少', e.lostPctBefore == null ? null : e.lostPctBefore + '%',
      row && row.lostPct != null ? row.lostPct + '%' : null),
    cmp('围挡还剩', e.remainDaysBefore == null ? null
        : e.remainDaysBefore + ' 天',
      row && row.remainDays != null ? row.remainDays + ' 天' : null),
    cmp('路上封路', e.queueCountBefore == null ? null
        : e.queueCountBefore + ' 处',
      row && row.queueCount != null ? row.queueCount + ' 处' : null),
    cmp('一天约少卖', e.estLostRevBefore == null ? null
        : _ch391aMoney(e.estLostRevBefore),
      row && row.estLostRevYuan != null
        ? _ch391aMoney(row.estLostRevYuan) : null),
    cmp('日营收', _ch391aMoney(e.dailyRevBefore),
      row && row.dailyRevYuan != null
        ? _ch391aMoney(row.dailyRevYuan) : null),
  ].filter(Boolean);
  var text = _ch391aDate(e.day) + '给' + e.storeName + '办了' + e.kindName +
    '（单号 ' + e.docNo + '），花了' +
    _ch391aMoney(e.totalYuan) + '；' + parts.join('；') +
    (!row ? '。这家店眼下不在门店名单上，变化先对照不了。'
      : today >= dueDay
        ? '。已经满一个月，变化只对照，不都算到这一笔头上。'
        : '。还没满一个月，' + _ch391aDate(dueDay) + '再回看，变化只对照。');
  return {
    docNo: e.docNo, kind: e.kind, kindName: e.kindName,
    storeId: e.storeId, storeName: e.storeName,
    phaseBefore: e.phaseBefore, phaseNow: row ? row.phase : null,
    lostPctBefore: e.lostPctBefore, lostPctNow: row ? row.lostPct : null,
    remainDaysBefore: e.remainDaysBefore,
    remainDaysNow: row ? row.remainDays : null,
    queueCountBefore: e.queueCountBefore,
    queueCountNow: row ? row.queueCount : null,
    estLostRevBefore: e.estLostRevBefore,
    estLostRevNow: row ? row.estLostRevYuan : null,
    dailyRevBefore: e.dailyRevBefore,
    dailyRevNow: row ? row.dailyRevYuan : null,
    totalYuan: e.totalYuan, day: e.day, dateTxt: _ch391aDate(e.day),
    dueTxt: _ch391aDate(dueDay), due: today >= dueDay,
    text: text,
  };
}
function _ch391aReview(st, rowById, today) {
  var P = _ch391aParams;
  var history = st ? st.entries.map(function (e) {
    return _ch391aEntryView(e, rowById, today);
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
      _ch391aMoney(recent.totalYuan) + '；再往前一个月办过' +
      earlier.count + '回，共花' + _ch391aMoney(earlier.totalYuan) +
      '。每回办时围挡什么样子、客人约少几成、还剩多少天、' +
      '一天约少卖多少，眼下各是多少，都在下面对照。'
    : '近一个月还没亲手给哪家店办绕行配送排班或门口迎客引导' +
      (earlier.count
        ? '；再往前一个月办过' + earlier.count + '回，共花' +
          _ch391aMoney(earlier.totalYuan) + '。'
        : '；哪家店门口立起围挡，就亲手办一回，一个月后回看。');
  return { recent: recent, earlier: earlier, text: text, history: history };
}

/* ---------- 只读现状 ---------- */
function chain391aView(selId) {
  var P = _ch391aParams;
  var today = _ch391aDay();
  var cash = _ch391aCash();
  var st = _ch391aPeek();
  var book = _ch391aBook(today, st);
  var rowById = Object.create(null);
  book.rows.forEach(function (r) { rowById[r.id] = r; });
  var road = book.road || { event: null, queueCount: null, queueLabels: [] };
  var group = {
    cashYuan: cash,
    storeKnown: book.known,
    storeCount: book.storeCount, openCount: book.openCount,
    severeCount: book.severeCount, pressedCount: book.pressedCount,
    estLostTotal: book.estLostTotal,
    lostGuestsTotal: book.lostGuestsTotal,
    event: road.event && !road.event.broken ? road.event : null,
    queueCount: road.queueCount, queueLabels: road.queueLabels || [],
    companyProfit: _ch391aCompanyProfit(),
  };
  var want = selId != null && selId !== '' ? String(selId) : _ch391aSelId;
  var sel = want ? rowById[want] || null : null;
  if (!sel && want) {
    book.rows.forEach(function (r) { if (!sel && r.name === want) sel = r; });
  }
  if (!sel) sel = book.rows[0] || null;
  var missing = [];
  if (!book.storeCount) {
    missing.push('门店名单暂缺，哪家店门口被围挡挡着先看不了，不编施工。');
  } else if (!book.severeCount && !book.pressedCount) {
    missing.push('眼下没有围挡挡着的店，这串先摆门口通畅的店，不编施工。');
  }
  if (cash == null) {
    missing.push('公司现金的账还没对上，干预要花多少、够不够付先看不了。');
  }
  if (sel && sel.missing.length) {
    missing.push(sel.name + '的' + sel.missing.join('、') +
      '暂缺，读到多少摆多少，不拿估算数充数。');
  }
  var review = _ch391aReview(st, rowById, today);
  var text;
  if (!book.rows.length) {
    text = '门店名单还没对上，道路施工封路这串先看不了，不编工程、不编少客。';
  } else {
    text = '门店名单上 ' + book.storeCount + ' 家店，围挡封路的 ' +
      book.severeCount + ' 家、绕路少客的 ' + book.pressedCount + ' 家' +
      (group.event
        ? '，' + group.event.title + '还剩 ' + group.event.remainDays + ' 天'
        : '') +
      (book.estLostTotal != null
        ? '，这几家一天合计约少卖 ' + _ch391aMoney(book.estLostTotal) +
          '（估算）' : '') +
      '。眼下看的是' + sel.name + '（' + sel.phaseName + '）' +
      (sel.lostPct != null && sel.lostPct > 0
        ? '，进店客人约少 ' + sel.lostPct + '%' : '') +
      (sel.estLostRevYuan != null && sel.estLostRevYuan > 0
        ? '，一天约少卖 ' + _ch391aMoney(sel.estLostRevYuan) + '（估算）' : '') +
      '。' + (cash == null ? '' : '公司现金眼下 ' + _ch391aMoney(cash) + '。');
  }
  return {
    known: book.rows.length > 0, day: today, dateTxt: _ch391aDate(today),
    cashYuan: cash, group: group,
    rows: book.rows.slice(0, P.topRows), allRows: book.rows,
    selId: sel ? sel.id : '', sel: sel,
    chain: sel ? _ch391aChain(sel, group) : [],
    steps: sel ? {
      detour: _ch391aStep(sel, 'detour', today, cash),
      guide: _ch391aStep(sel, 'guide', today, cash),
    } : null,
    history: review.history, review: review,
    missing: missing, text: text,
  };
}

/* ---------- 大额核对（与其它部门同一道门） ---------- */
function _ch391aGate(fee, opts, what) {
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
      _ch391aMoney(fee) + '，没确认之前一分钱不动。',
  };
}
function _ch391aGateRollback(opts) {
  try {
    if (typeof governanceMajorGateRollback === 'function') {
      governanceMajorGateRollback(opts);
    }
  } catch (e) {}
}
function _ch391aGateCommit(opts) {
  try {
    if (typeof governanceMajorGateCommit === 'function') {
      governanceMajorGateCommit(opts);
    }
  } catch (e) {}
}
/* 公司现金一处出口：绕行配送排班与门口迎客引导的办事
 * 费只从这里走，misc 科目、挂这家店编号。付不出去整
 * 笔不动。 */
function _ch391aPayCompany(total, why, storeId) {
  try {
    return !!(typeof GAME !== 'undefined' && GAME.mut && GAME.mut.money &&
      typeof GAME.mut.money.spend === 'function' &&
      GAME.mut.money.spend(total, why,
        { acct: 'misc', bizRef: { type: 'chain391a', id: storeId },
          memo: why }));
  } catch (e) { return false; }
}
/* 付了钱记录却没留住时的退回出口：照原金额退回公司现
 * 金、摘要写清退回与单号，不冒充干预凭证；退不回去
 * 就明说，不装没事。 */
function _ch391aRefundCompany(total, docNo, bizId) {
  try {
    var why = '办事费退回（单号 ' + docNo + '）';
    return !!(typeof GAME !== 'undefined' && GAME.mut && GAME.mut.money &&
      typeof GAME.mut.money.earn === 'function' &&
      GAME.mut.money.earn(total, why,
        { acct: 'misc', bizRef: { type: 'chain391a', id: bizId },
          memo: why }));
  } catch (e) { return false; }
}
/* 付钱后验记录存活：照白名单再收一遍后这张单还在，
 * 才算真办成；不在就是快照越界被清洗丢掉，须退钱。 */
function _ch391aRecordAlive(docNo) {
  var st = _ch391aPeek();
  return !!(st && Array.isArray(st.entries) &&
    st.entries.some(function (e) { return e.docNo === docNo; }));
}

/* ---------- 亲手干预：绕行配送排班 / 门口迎客引导（两步确认） ---------- */
function chain391aHelp(storeId, kindName, confirmed, opts) {
  opts = (opts && typeof opts === 'object' && !Array.isArray(opts)) ? opts : {};
  var kind = _ch391aKindId(kindName);
  if (!kind) {
    return _ch391aReject('kind',
      '没认出办哪一件，先选绕行配送排班还是门口迎客引导再办，钱一分没动。');
  }
  var view0 = chain391aView(storeId);
  var row0 = view0.sel;
  if (!row0 || (String(row0.id) !== String(storeId) &&
      row0.name !== String(storeId))) {
    return _ch391aReject('store',
      '门店名单上没认出这家店，先选一家再办，钱一分没动。');
  }
  var today = _ch391aDay();
  var view = view0;
  var row = row0;
  var step = view.steps ? view.steps[kind] : null;
  if (!step || !step.can) {
    return _ch391aReject('help',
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
    _ch391aConfirm = confirmKey421;
    _ch391aSelId = row.id;
    return _ch391aReject('confirm',
      '真要给' + row.name + '办' + step.kindName + '吗？' +
      (row.eventTitle
        ? row.eventTitle + '，围挡还剩 ' + row.remainDays + ' 天，' : '') +
      (row.lostPct != null
        ? '进店客人约少 ' + row.lostPct + '%，' : '进店客人约少几成暂缺，') +
      '路上施工封路 ' +
      (row.queueCount == null ? '暂缺' : row.queueCount + ' 处') +
      '，日营收约 ' + _ch391aMoney(row.dailyRevYuan) +
      (row.estLostRevYuan != null && row.estLostRevYuan > 0
        ? '，一天约少卖 ' + _ch391aMoney(row.estLostRevYuan) + '（估算）' : '') +
      '。' + (kind === 'detour'
        ? '店长跟骑手把绕行路线、取餐点与饭点排班重新排一遍，办事底钱 '
        : '围挡外挂指引牌、饭点派人在路口迎客带路进店，办事底钱 ') +
      _ch391aMoney(step.baseYuan) + '、跑动花费 ' +
      _ch391aMoney(step.subYuan) + '，一共 ' +
      _ch391aMoney(step.totalYuan) +
      '，钱从公司现金出。这一笔只记你亲手办过这件事和当时围挡样子，' +
      '不改工程进度、不拆围挡、不改门面动线，真卖多少仍走门店那条路，' +
      '同一笔钱不算两遍。一个月后回看当时与眼下对照。' +
      '想好了再确认，什么都还没变。',
      { needConfirm: true, storeId: row.id, kind: kind,
        phase: row.phase, lostPct: row.lostPct,
        remainDays: row.remainDays, queueCount: row.queueCount,
        dailyRevYuan: row.dailyRevYuan,
        estLostRevYuan: row.estLostRevYuan,
        totalYuan: step.totalYuan });
  }
  var askedKey = kind + ':' + row.id + ':';
  if (_ch391aConfirm.indexOf(askedKey) === 0 &&
      _ch391aConfirm !== confirmKey421) {
    var askedYuan = +String(_ch391aConfirm).split(':')[2];
    _ch391aConfirm = confirmKey421;
    _ch391aSelId = row.id;
    return _ch391aReject('confirm',
      '这一回和刚才问你时对不上了：刚才一共 ' +
      _ch391aMoney(askedYuan) + '，眼下一共 ' +
      _ch391aMoney(step.totalYuan) +
      '，钱一分没动。照眼下再确认一遍，确认了才办。',
      { needConfirm: true, storeId: row.id, kind: kind,
        askedYuan: askedYuan, totalYuan: step.totalYuan });
  }
  var gateOpts = {
    confirm: true, founderConfirmed: opts.founderConfirmed === true,
  };
  var gate = _ch391aGate(step.totalYuan, gateOpts, '这一回干预');
  if (gate) { _ch391aMsg = gate.msg; return gate; }
  /* 确认了才落键；办不成把新格收走，整笔零副作用 */
  var hadKey = _ch391aHasState();
  var st = _ch391aEnsure();
  var undoKey = function () {
    if (!hadKey) {
      try { delete GAME.state.cross.chain391a; } catch (e) {}
    }
  };
  if (!st) {
    _ch391aGateRollback(gateOpts);
    return _ch391aReject('state', '眼下记不下这一笔，过会儿再试，钱一分没动。');
  }
  /* 动手前再对一遍围挡、客人读数与日营收，对不上整笔不动 */
  var fresh = chain391aView(row.id);
  var freshRow = fresh.sel;
  var freshStep = fresh.steps ? fresh.steps[kind] : null;
  if (!freshRow || String(freshRow.id) !== String(row.id) ||
      !freshStep || !freshStep.can ||
      JSON.stringify(freshRow) !== JSON.stringify(row) ||
      fresh.cashYuan !== view.cashYuan ||
      freshRow.phase !== row.phase ||
      freshRow.guestFactor !== row.guestFactor ||
      freshRow.lostPct !== row.lostPct ||
      freshRow.queueCount !== row.queueCount ||
      freshRow.remainDays !== row.remainDays ||
      freshRow.eventEndDay !== row.eventEndDay ||
      freshRow.dailyRevYuan !== row.dailyRevYuan ||
      freshRow.estLostRevYuan !== row.estLostRevYuan ||
      freshStep.totalYuan !== step.totalYuan) {
    undoKey();
    _ch391aGateRollback(gateOpts);
    return _ch391aReject('help',
      row.name + '眼下的账和刚才对不上，先不办，钱一分没动。',
      { storeId: row.id, kind: kind });
  }
  row = freshRow;
  step = freshStep;
  st = _ch391aPeek() || st;
  var seq = _ch391aNextSeq(st);
  var docNo = _ch391aDocPrefix[kind] + '-' + _ch391aYmd(today) + '-' +
    String(seq).padStart(3, '0');
  var basis = row.name +
    (row.eventTitle ? row.eventTitle + '，围挡还剩 ' + row.remainDays + ' 天，' : '') +
    (row.lostPct != null
      ? '进店客人约少 ' + row.lostPct + '%，' : '进店客人约少几成暂缺，') +
    '路上施工封路 ' +
    (row.queueCount == null ? '暂缺' : row.queueCount + ' 处') +
    '，日营收约 ' + _ch391aMoney(row.dailyRevYuan) +
    (row.estLostRevYuan != null && row.estLostRevYuan > 0
      ? '，一天约少卖 ' + _ch391aMoney(row.estLostRevYuan) + '（估算）' : '') +
    '；亲手办' + step.kindName + '，底钱 ' +
    _ch391aMoney(step.baseYuan) + '、跑动花费 ' +
    _ch391aMoney(step.subYuan) +
    '，钱从公司现金出，不改工程进度，真卖多少仍走门店那条路。';
  var why = step.kindName + ' ' + row.name +
    ' 客人约少' + (row.lostPct == null ? '暂缺' : row.lostPct + '%') +
    ' 还剩' + (row.remainDays == null ? '暂缺' : row.remainDays + '天') +
    '（单号 ' + docNo + '）';
  if (!_ch391aPayCompany(step.totalYuan, why, row.rawId)) {
    undoKey();
    _ch391aGateRollback(gateOpts);
    return _ch391aReject('settle',
      '这一回的钱没能付出去，干预没办成，钱一分没动，稍后再试。',
      { storeId: row.id, kind: kind });
  }
  st.seq = Math.max(Math.min(st.seq || 0, 999999999), seq);
  st.entries.unshift({
    id: 'chain391a-' + seq, docNo: docNo, kind: kind,
    kindName: step.kindName,
    storeId: row.id, storeName: row.name,
    phaseBefore: row.phase,
    guestFactorBefore: row.guestFactor,
    lostPctBefore: row.lostPct,
    trafficBaseBefore: row.guestFactor == null ? null : row.trafficBase,
    phaseFactorBefore: row.guestFactor == null ? null : row.phaseFactor,
    cityWeightBefore: row.guestFactor == null ? null : row.cityWeight,
    queueCountBefore: row.queueCount == null ? null
      : Math.min(1000, row.queueCount),
    remainDaysBefore: row.remainDays,
    eventStartDayBefore: row.eventStartDay,
    eventEndDayBefore: row.eventEndDay,
    eventTitleBefore: row.eventTitle,
    severityBefore: row.severity,
    dailyOrdersBefore: row.dailyOrders,
    lostGuestsDayBefore: row.lostGuestsDay,
    estLostRevBefore: row.estLostRevYuan,
    dailyRevBefore: row.dailyRevYuan,
    storeRatingBefore: row.storeRating, healthBefore: row.health,
    basisYuan: row.dailyRevYuan,
    baseYuan: step.baseYuan, subYuan: step.subYuan,
    totalYuan: step.totalYuan,
    day: today, basis: basis, seqNo: seq, verified: true,
  });
  _ch391aPeek(); /* 照白名单再收一遍，次数与日子现算 */
  if (!_ch391aRecordAlive(docNo)) {
    var refunded = _ch391aRefundCompany(step.totalYuan, docNo, row.rawId);
    _ch391aGateRollback(gateOpts);
    undoKey();
    _ch391aConfirm = '';
    return _ch391aReject('settle',
      refunded
        ? '这一回的账没能记稳，办事费已退回公司现金，先不办，稍后再试。'
        : '这一回的账没能记稳，办事费退回也失败了，先别重复办，核对公司现金流水（单号 ' + docNo + '）再说。',
      { storeId: row.id, kind: kind });
  }
  _ch391aGateCommit(gateOpts);
  _ch391aConfirm = '';
  _ch391aSelId = row.id;
  try {
    if (typeof feedAdd === 'function') {
      feedAdd('运营管理中心', '门店运营',
        '亲手给' + row.name + '办了' + step.kindName + '，花了 ' +
        _ch391aMoney(step.totalYuan) + '（单号 ' + docNo +
        '）；当时' +
        (row.lostPct != null
          ? '进店客人约少 ' + row.lostPct + '%' : '路上施工封路') +
        '，一个月后回看对照。',
        '经营');
    }
  } catch (e) {}
  _ch391aMsg = '✓ ' + _ch391aDate(today) + '，给' + row.name +
    '办了' + step.kindName + '（单号 ' + docNo + '），花了 ' +
    _ch391aMoney(step.totalYuan) + '（底钱 ' +
    _ch391aMoney(step.baseYuan) + '、跑动花费 ' +
    _ch391aMoney(step.subYuan) + '）；当时' +
    (row.lostPct != null
      ? '进店客人约少 ' + row.lostPct + '%' : '路上施工封路') + '，' +
    _ch391aDate(today + _ch391aParams.coolDays) +
    '回看当时与眼下对照。同一家店隔三十天再办下一回。';
  return {
    ok: true, docNo: docNo, kind: kind, kindName: step.kindName,
    storeId: row.id, storeName: row.name,
    phaseBefore: row.phase, lostPctBefore: row.lostPct,
    guestFactorBefore: row.guestFactor,
    remainDaysBefore: row.remainDays, queueCountBefore: row.queueCount,
    estLostRevBefore: row.estLostRevYuan,
    dailyRevBefore: row.dailyRevYuan,
    baseYuan: step.baseYuan, subYuan: step.subYuan,
    totalYuan: step.totalYuan,
    dateTxt: _ch391aDate(today), basis: basis, msg: _ch391aMsg,
  };
}
/* 统一动作入口：卡片按钮与别处调用都走这里 */
function chain391aAct(act, arg, confirmed) {
  var kind = _ch391aKindId(act);
  if (kind) {
    var storeId = arg && typeof arg === 'object' ? arg.storeId : arg;
    return chain391aHelp(storeId, kind, confirmed === true,
      { founderConfirmed: confirmed === true });
  }
  return { ok: false, reason: 'act', msg: '这件事先不做，道路施工封路这串慢慢看。' };
}

/* ---------- 卡片：道路施工封路怎么传到账上（只看不落键） ---------- */
function _ch391aBtnStyle(disabled, active) {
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
function _ch391aHeadStyle() {
  return 'margin-top:10px;font-weight:700;color:#E8C87E;overflow-wrap:anywhere';
}
function _ch391aSubStyle() {
  return 'opacity:.82;font-size:12px;color:#D8E2DC;overflow-wrap:anywhere';
}
function _ch391aRowHtml(label, amountTxt, note) {
  return '<div style="box-sizing:border-box;display:flex;flex-wrap:wrap;' +
    'justify-content:space-between;gap:4px 12px;min-width:0;' +
    'padding:4px 0;border-top:1px solid rgba(216,178,106,.28)">' +
    '<span style="flex:1 1 160px;min-width:0;overflow-wrap:anywhere">' +
    _ch391aEsc(label) +
    (note ? ' <span style="' + _ch391aSubStyle() + '">' +
      _ch391aEsc(note) + '</span>' : '') +
    '</span><span style="flex:0 1 auto;min-width:0;text-align:right;' +
    'font-weight:700;overflow-wrap:anywhere;color:#E8C87E">' +
    _ch391aEsc(amountTxt) + '</span></div>';
}
function chain391aCardHTML() {
  var view = chain391aView();
  var html = '<div class="chain391a-card" style="' +
    'box-sizing:border-box;min-width:0;overflow-wrap:anywhere;' +
    'background:linear-gradient(165deg,rgba(20,36,44,.92),' +
    'rgba(24,42,50,.88) 58%,rgba(18,32,40,.92));' +
    'backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);' +
    'border:1px solid rgba(216,178,106,.45);' +
    'border-left:4px solid #C99A3C;border-radius:16px;' +
    'padding:12px;color:#F3EAD8">';
  html += '<div style="' + _ch391aSubStyle() + '">' +
    '总部运营把道路施工封路这串摆开看：围挡立到哪一步、还剩多少天、' +
    '进店客人约少几成、一天约少来多少客少卖多少、' +
    '骑手绕行慢多少、传到门店与公司账上多少；' +
    '哪家店门口被挡着，就亲手办绕行配送排班、或门口迎客引导。' +
    '</div>';
  if (_ch391aMsg) {
    html += '<div role="status" style="margin:6px 0;overflow-wrap:anywhere">' +
      _ch391aEsc(_ch391aMsg) + '</div>';
  }
  html += '<div style="margin:6px 0;overflow-wrap:anywhere">' +
    _ch391aEsc(view.text) + '</div>';
  html += '<div style="' + _ch391aHeadStyle() + '">▲ 哪家店门口被围挡挡着</div>';
  if (!view.rows.length) {
    html += '<div style="' + _ch391aSubStyle() + ';padding:2px 0">' +
      '门店名单暂缺，排行先空着，不编哪家门口施工。' + '</div>';
  }
  var rowsShown = (_ch391aShowAll && view.allRows) ? view.allRows : view.rows;
  if (view.allRows && view.allRows.length > view.rows.length) {
    html += '<div style="' + _ch391aSubStyle() + ';padding:2px 0">' +
      (_ch391aShowAll
        ? '门店名单上一共 ' + view.allRows.length + ' 家店，全摆出来了。'
        : '先摆最要紧的 ' + view.rows.length + ' 家店，还有 ' +
          (view.allRows.length - view.rows.length) +
          ' 家店没摆出来。') + '</div>';
    html += '<button type="button" data-ch391a-act="more" style="' +
      _ch391aBtnStyle(false, _ch391aShowAll) + '">' +
      (_ch391aShowAll ? '收起，只看最要紧的 ' + view.rows.length + ' 家店'
        : '展开全部 ' + view.allRows.length + ' 家店，挨个都能选') +
      '</button>';
  }
  rowsShown.forEach(function (r) {
    var active = r.id === view.selId;
    html += '<div style="box-sizing:border-box;min-width:0;padding:5px 0;' +
      'border-top:1px solid rgba(216,178,106,.28)">';
    html += _ch391aRowHtml(
      (r.eligible ? '▲ ' : '● ') + r.name,
      r.phaseName + (r.lostPct != null && r.lostPct > 0
        ? ' · 客人约少 ' + r.lostPct + '%' : ''),
      [[[r.city, r.zone].filter(Boolean).join(' · '),
        r.mgr ? '店长' + r.mgr : '',
        r.remainDays != null ? '围挡还剩 ' + r.remainDays + ' 天' : '',
        r.queueCount != null && r.queueCount >= 1
          ? '路上封路 ' + r.queueCount + ' 处' : '',
        r.estLostRevYuan != null && r.estLostRevYuan > 0
          ? '一天约少卖 ' + _ch391aMoney(r.estLostRevYuan) : '']
        .filter(Boolean).join('，'),
       r.lastDay ? '上回' + r.lastTxt + '办过' +
         (r.nextTxt ? '，' + r.nextTxt + '之后再办' : '') : '',
      ].filter(Boolean).join('；'));
    html += '<button type="button" data-ch391a-act="sel|' +
      _ch391aEsc(encodeURIComponent(r.id)) +
      '" aria-pressed="' + (active ? 'true' : 'false') + '" style="' +
      _ch391aBtnStyle(false, active) + '">' +
      (active ? '● 正在看这家' : '◆ 看这家') + ' · ' +
      _ch391aEsc(r.name) + '</button>';
    html += '</div>';
  });
  if (view.sel) {
    html += '<div style="' + _ch391aHeadStyle() + '">☰ ' +
      _ch391aEsc(view.sel.name) + '这一串</div>';
    view.chain.forEach(function (s) {
      html += _ch391aRowHtml(s.label, s.value, '');
      html += '<div style="' + _ch391aSubStyle() + ';padding:2px 0">' +
        _ch391aEsc(s.text) + '</div>';
    });
  }
  view.missing.forEach(function (m) {
    html += '<div style="' + _ch391aSubStyle() + ';padding:2px 0">' +
      _ch391aEsc(m) + '</div>';
  });
  if (view.sel && view.steps) {
    var sel = view.sel;
    html += '<div style="' + _ch391aHeadStyle() + '">¥ 亲手干预 · ' +
      _ch391aEsc(sel.name) + '</div>';
    html += '<div style="margin:4px 0;overflow-wrap:anywhere">' +
      '钱从公司现金出、记在这家店名下；这一笔只记干预本身与当时围挡样子，' +
      '不改工程进度、不拆围挡，一个月后回看当时与眼下对照。' +
      '</div>';
    _ch391aKinds.forEach(function (kind) {
      var step = view.steps[kind];
      var confirming = _ch391aConfirm.indexOf(kind + ':' + sel.id + ':') === 0;
      html += '<div style="display:flex;flex-wrap:wrap;min-width:0">';
      if (confirming) {
        html += '<span style="flex:1 1 220px;min-width:0;margin:4px 0;' +
          'overflow-wrap:anywhere">真要给' + _ch391aEsc(sel.name) +
          '办' + step.kindName + '吗？一共 ' + _ch391aMoney(step.totalYuan) +
          '，钱从公司现金出。</span>';
        html += '<button type="button" data-ch391a-act="yes|' + kind + '|' +
          _ch391aEsc(encodeURIComponent(sel.id)) + '" style="' +
          _ch391aBtnStyle(false, true) + '">¥ 就这样办</button>';
        html += '<button type="button" data-ch391a-act="no" style="' +
          _ch391aBtnStyle(false, false) + '">✦ 再想想</button>';
      } else {
        html += '<button type="button" data-ch391a-act="ask|' + kind + '|' +
          _ch391aEsc(encodeURIComponent(sel.id)) + '"' +
          (step.can ? '' : ' disabled') + ' style="' +
          _ch391aBtnStyle(!step.can, false) + '">¥ ' + step.kindName +
          ' · ' + _ch391aMoney(step.totalYuan) + '</button>';
      }
      html += '</div>';
      html += '<div style="' + _ch391aSubStyle() + ';padding:2px 0">' +
        step.kindName + '，底钱 ' +
        _ch391aMoney(step.baseYuan) + '、跑动花费 ' +
        _ch391aMoney(step.subYuan) + '；' +
        _ch391aEsc(step.why) + '。</div>';
    });
  }
  html += '<div style="' + _ch391aHeadStyle() + '">☰ 一个月回看</div>';
  html += '<div style="margin:4px 0;overflow-wrap:anywhere">' +
    _ch391aEsc(view.review.text) + '</div>';
  if (view.history.length > 6) {
    html += '<div style="' + _ch391aSubStyle() + ';padding:2px 0">' +
      '流水一共 ' + view.history.length + ' 笔，先摆最近 6 笔，还有 ' +
      (view.history.length - 6) + ' 笔更早的没摆出来。</div>';
  }
  view.history.slice(0, 6).forEach(function (e) {
    html += '<div style="' + _ch391aSubStyle() + ';padding:2px 0">' +
      _ch391aEsc(e.text) + '</div>';
  });
  html += '</div>';
  return html;
}
function chain391aBind(root, rerender) {
  if (!root || !root.querySelectorAll) return;
  var done = function (m) {
    _ch391aMsg = m || '';
    if (typeof rerender === 'function') rerender();
    else if (root) { root.innerHTML = chain391aCardHTML(); chain391aBind(root); }
  };
  root.querySelectorAll('[data-ch391a-act]').forEach(function (b) {
    if (b._ch391aBound) return; /* 同一按钮绑两次会点一次办两遍 */
    b._ch391aBound = true;
    b.addEventListener('click', function () {
      var act = String(b.getAttribute('data-ch391a-act') || '');
      var parts = act.split('|');
      var r = null;
      var decode = function (v) {
        try { return decodeURIComponent(v || ''); } catch (e) { return v || ''; }
      };
      if (act === 'more') {
        _ch391aShowAll = !_ch391aShowAll;
        done('');
        return;
      } else if (parts[0] === 'sel') {
        _ch391aSelId = decode(parts[1]);
        _ch391aConfirm = '';
        done('');
        return;
      } else if (parts[0] === 'ask') {
        r = chain391aHelp(decode(parts[2]), parts[1]);
        if (!r || !r.needConfirm) _ch391aConfirm = '';
      } else if (parts[0] === 'yes') {
        r = chain391aHelp(decode(parts[2]), parts[1], true,
          { founderConfirmed: true });
        if (!r || !r.needConfirm) _ch391aConfirm = '';
      } else if (act === 'no') {
        _ch391aConfirm = '';
        done('先不办，钱还留在公司现金里，这家店照原样迎客送单。');
        return;
      }
      done(r && r.msg);
    });
  });
}
/* 总部总览挂载：整张卡摆到眼前，办完事重画。 */
function chain391aMount(el, rerender) {
  if (!el || typeof document === 'undefined' || !document.createElement) return false;
  var card = document.createElement('div');
  card.className = 'miniCard glass';
  card.style.marginBottom = '12px';
  card.innerHTML = '<h4>道路施工封路怎么传到账上</h4><div id="chain391aCardBox"></div>';
  el.appendChild(card);
  var box = card.querySelector ? card.querySelector('#chain391aCardBox') : null;
  if (!box) return false;
  var draw = function () {
    box.innerHTML = chain391aCardHTML();
    chain391aBind(box, typeof rerender === 'function' ? rerender : draw);
  };
  draw();
  return true;
}
/* ================= 道路施工封路怎么传到账上结束 v3.91 ================= */
