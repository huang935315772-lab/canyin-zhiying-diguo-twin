/* ================= 停水停电怎么传到账上（sandbox/chain392a.js）v3.92 =================
 * 五链新一条（封路、联名、夜市、水电账单、装修、团
 * 餐、新菜、加盟、设备、商圈、人走、抽检、账期、复
 * 购、涨价、抽佣、房租、分流、人手、信用、配送、菜
 * 品、外卖差评、中央厨房延误均已做，停水停电未做过
 * 完整链；天气那条讲下雨刮风，这条讲店里真断水断
 * 电）：把一家店停水停电一路摆到账上——哪天断的、
 * 预计哪天恢复、还剩多少天，来客大约只剩平常几成、
 * 一天约少来多少客少卖多少，冷柜食材报废与停业固定
 * 开支一共损失多少、已经付了多少、还欠多少、理赔走
 * 到哪一步，传到门店与集团现金多少，临时发电供水与
 * 食材转存邻店两头现金摆哪头，客人、物业供电、邻
 * 店、店长、总部运营谁连着谁，一张卡看清；老板亲手
 * 选一件办，钱真从公司现金出、留单号凭证；一个月后
 * 回看当时与眼下对照。
 *   ① 链条只读现账守卫：门店名单只窥视门店原格（店
 *      名、城市、商圈、业态、店长、状态、评分、店况、
 *      昨日营收与单量）；停水停电只窥视门店出事那本
 *      账的原格——停水停电那几起的出事与恢复日子、来
 *      客还剩几成、财产与停业损失、已付与欠账、挂着
 *      的理赔单走到哪一步。绝不调会补种子、会清洗的
 *      入口，只看不落键、也不替出事账落键。出事账上
 *      没登记过停水停电，就明说水电正常；账摆得不成
 *      样子才明说事故账暂缺。约少来多少客、约少卖多
 *      少照来客还剩几成与出事前平常日营收折算，明说估
 *      算、不另加不另扣现金——真卖多少由门店那本账
 *      自己记，来客变少也已在客流那条路算过，不重复
 *      算；财产与停业损失、已付欠账、理赔赔付是出事
 *      账已经记过的钱，照留档摆，不在这里再扣再赔。
 *      公司本月利润守卫读成本那张卡。哪一环读不到明
 *      说暂缺，不编停电、不编损失、不编理赔。
 *   ② 亲手干预两件，选一件办：临时发电供水（租发电
 *      机、拉临时水电、保冷柜与灶台先转起来，办事底
 *      钱加照日营收算的跑动花费，封顶），或食材转存
 *      邻店（冷柜里的食材连夜转到邻近门店冷藏、回来
 *      再取，底钱加照日营收算的花费，封顶）。先问一
 *      句、确认了才真办。钱只从公司现金一处出（misc
 *      科目、挂这家店编号），单号凭证留一笔。这一笔
 *      只记干预本身与办时快照：当时断水断电的样子、
 *      来客还剩几成、还剩多少天、损失与理赔、约少来
 *      客人、约少卖、日营收，往后回看与眼下对照。不
 *      改恢复日子、不替物业抢修、不改出事账与理赔单
 *      （损失结算与理赔仍走出事账那页），同一笔钱不
 *      在两处算；不保证客人就回来，没被选中的店一分
 *      一毫不动。水电正常、刚恢复、没开门的店不花这
 *      笔钱，日常招呼就够。
 *   ③ 防重复花钱：同一家店隔三十天再办下一回（两件
 *      合算冷却）。事故账、日营收暂缺、水电正常、现
 *      金不够，整笔不动并明说为什么。大额另过既有重
 *      大事项核对，没确认之前一分钱不动。
 *   ④ 一个月回看只读现账：每笔记录办时各环读数对眼
 *      下同一家店各环读数，满没满一个月、哪天回看摆
 *      明；近一个月与再往前一个月办过几回、共花多少
 *      对照。只看变化、不把变化都算到这一笔头上。不
 *      另记一份账。
 * 状态挂 GAME.state.cross.chain392a（随全量克隆进存
 * 档，格式仍为 1），懒种子：只看卡、看链条、选店都
 * 不落键，第一次真确认干预才落键；旧档没有这一格照
 * 常打开，开局零变化。读档清洗只认白名单字段：记录
 * 须种类对、店编号与店名样子对、办时确在停水停电且
 * 与当时来客还剩几成、出事与恢复日子、还剩天数对得
 * 上、损失三笔对得平、约少来客人约少卖和办事花费照
 * 规矩重算对平、单号样子对且单号里的日子与记录日子
 * 对得上、日子不在往后，重复单号只留一笔；先按日子
 * 新旧排好再留最近六十笔，公司流水里对得上凭证的先
 * 留，假记录挤不掉真记录；同一家店挨得比三十天还近
 * 的后到记录不留；每家店上回日子与次数一律由留下的
 * 记录现算，单独塞进来的假日子不算数、堵不了真干
 * 预。文案只写游戏世界里的事，日期一律年月日，按钮
 * 不小于 44px、带字带形，深玻璃面板浮在城市之上；
 * 行与按钮都能折行、不写死不换行，窄处也不重叠不裁
 * 切。
 * 集成（集成组）：
 *   - 拼版清单加本文件一块，并同步 twin 仓库 sandbox/
 *     镜像再拼版；排在 chain391b.js 之后（门店名单、
 *     门店出事账、成本那张卡都守卫读取，未拼入也不
 *     报错：读不到明说暂缺，干预会被婉拒、零副作
 *     用）。区块头尾标记见文件首尾两行；加块时同步
 *     把前一区块的 end 改成本文件区块头，本文件区块
 *     end 写后一区块头；
 *   - 挂载：总部总览加独立容器 chain392aBox，再
 *     chain392aMount(容器) 一行（第二个参数可给整页
 *     重画回调，不给则卡内自重画）；或
 *     chain392aCardHTML() 摆卡 + chain392aBind(root,
 *     rerender) 绑按钮；
 *   - 读档后调 chain392aRestore(存档里的
 *     cross.chain392a，旧档传 undefined 清残留），与
 *     chain391bRestore 同处调用；save.js 照同法登记：
 *     深裁豁免表加 chain392a: 1，恢复处加一行
 *     chain392a（函数不在场时走 _saveForceSubkey 兜
 *     底）。只读看现状调 chain392aView()（可传店编号
 *     或店名选一家）。动作入口：chain392aHelp(店编号,
 *     'generator'|'transfer') 先问一句、chain392aHelp
 *     (店编号, 种类, true) 确认真办，或统一走
 *     chain392aAct('generator'|'transfer', 店编号,
 *     confirmed)。
 * 函数名查重：chain392a / _ch392a 前缀在 sandbox 内无
 * 重名（2026-12-18 grep 核过，node_modules 除外）。 */
var _ch392aParams = {
  coolDays: 30,           /* 同一家店隔这么久再办下一回 */
  windowDays: 30,         /* 回看对照：近一个月对再往前一个月 */
  entryCap: 60,           /* 干预记录留最近这么多笔 */
  generator: { baseYuan: 1800, revPct: 8, capYuan: 8000 },
  transfer: { baseYuan: 900, revPct: 5, capYuan: 4500 },
  recentDays: 7,          /* 恢复后这么多天内算刚恢复水电 */
  topRows: 8,             /* 卡上先摆最要紧的这么多家 */
};
var _ch392aKinds = ['generator', 'transfer'];
var _ch392aKindNames = { generator: '临时发电供水', transfer: '食材转存邻店' };
var _ch392aDocPrefix = { generator: 'FD', transfer: 'ZC' };
var _ch392aPhaseNames = { outage: '停水停电中', recent: '刚恢复水电',
  calm: '水电正常', closed: '没开门', missing: '事故账暂缺' };
var _ch392aSelId = '';    /* 卡上点选的店，只存页面变量 */
var _ch392aMsg = '';
var _ch392aConfirm = '';  /* 先问一句时记下种类与店，只记在眼前 */
var _ch392aShowAll = false; /* 排行展开全部店，只存页面变量 */

/* ---------- 小工具 ---------- */
function _ch392aEsc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
  });
}
function _ch392aNum(v, lo, hi, dft) {
  var n = +v;
  if (!isFinite(n)) return dft;
  return Math.max(lo, Math.min(hi, n));
}
function _ch392aRound1(n) { return Math.round((+n || 0) * 10) / 10; }
function _ch392aRound3(n) { return Math.round((+n || 0) * 1000) / 1000; }
function _ch392aDay() {
  try {
    var d = +GAME.state.time.day;
    if (isFinite(d) && d >= 1 && d <= 100000) return Math.floor(d);
  } catch (e) {}
  try { return (typeof gDay !== 'undefined' && isFinite(+gDay)) ? Math.floor(+gDay) : 214; }
  catch (e) { return 214; }
}
/* 日历锚点：第 1 天 = 2026年5月4日（store.js 唯一来源） */
function _ch392aDate(day) {
  try { if (typeof fmtDate === 'function') return fmtDate(day); } catch (e) {}
  var dt = new Date(2026, 4, 4 + (Math.floor(day) - 1));
  return dt.getFullYear() + '年' + (dt.getMonth() + 1) + '月' + dt.getDate() + '日';
}
function _ch392aYmd(day) {
  var dt = new Date(2026, 4, 4 + (Math.floor(day) - 1));
  try { if (typeof gameDate === 'function') dt = gameDate(day); } catch (e) {}
  return dt.getFullYear() + String(dt.getMonth() + 1).padStart(2, '0') +
    String(dt.getDate()).padStart(2, '0');
}
function _ch392aMoney(yuan) {
  var n = Math.round(+yuan || 0);
  return (n < 0 ? '-¥' : '¥') + Math.abs(n).toLocaleString('zh-CN');
}
function _ch392aState() {
  try {
    return (typeof GAME !== 'undefined' && GAME && GAME.state &&
      typeof GAME.state === 'object') ? GAME.state : null;
  } catch (e) { return null; }
}
function _ch392aIsObj(v) { return !!v && typeof v === 'object' && !Array.isArray(v); }
/* 账上读到的数：是有限数才认，读不到返回 null（暂缺，不编） */
function _ch392aReadNum(v, lo, hi) {
  if (typeof v !== 'number' || !isFinite(v)) return null;
  if (v < lo || v > hi) return null;
  return v;
}
function _ch392aCash() {
  var st = _ch392aState();
  var c = st && st.money ? st.money.cash : null;
  return (typeof c === 'number' && isFinite(c)) ? c : null;
}
function _ch392aReject(reason, msg, extra) {
  var r = { ok: false, reason: reason, msg: msg };
  if (extra) Object.keys(extra).forEach(function (k) { r[k] = extra[k]; });
  _ch392aMsg = msg;
  return r;
}
function _ch392aKindId(v) {
  if (_ch392aKinds.indexOf(v) >= 0) return v;
  var hit = null;
  _ch392aKinds.forEach(function (k) {
    if (_ch392aKindNames[k] === v) hit = k;
  });
  return hit;
}
function _ch392aBadId(id) {
  return id == null || String(id) === '' || String(id) === '__proto__' ||
    String(id) === 'constructor' || String(id) === 'prototype' ||
    !/^[\w-]{1,64}$/.test(String(id));
}
/* 办事花费：底钱加照日营收算的跑动花费，封顶；清洗
 * 时照同一规矩重算对平。 */
function _ch392aCost(kind, dailyRevYuan) {
  var kp = _ch392aParams[kind];
  var basis = Math.max(0, Math.round(+dailyRevYuan || 0));
  var sub = Math.round(basis * kp.revPct / 100 / 100) * 100;
  var total = Math.min(kp.capYuan, kp.baseYuan + sub);
  return { baseYuan: kp.baseYuan, subYuan: total - kp.baseYuan,
    totalYuan: total };
}
/* 来客还剩几成：出事账记下的来客比例；清洗时照同一
 * 规矩重算约少几成。 */
function _ch392aTrafficPct(trafficFactor) {
  if (trafficFactor == null) return null;
  return _ch392aRound1(trafficFactor * 100);
}
function _ch392aLostPct(trafficFactor) {
  if (trafficFactor == null) return null;
  return _ch392aRound1((1 - trafficFactor) * 100);
}
/* 照眼下来客还剩几成约少卖多少：照出事前平常日营收
 * 折算（出事账记下的那笔；没记就照昨日营收，明说估
 * 算），昨日营收本身已被停水停电压低，拿它折回会把
 * 少卖的钱算得比平常一天还多。约少来多少客照少卖
 * 的钱除以昨日客单价折。哪一格暂缺返回 null 明说。 */
function _ch392aEstLostRev(basisRevYuan, trafficFactor) {
  if (basisRevYuan == null || trafficFactor == null) return null;
  if (trafficFactor >= 1) return 0;
  return Math.round(basisRevYuan * (1 - trafficFactor));
}
function _ch392aLostGuests(dailyOrders, dailyRevYuan, basisRevYuan,
    trafficFactor) {
  var est = _ch392aEstLostRev(basisRevYuan, trafficFactor);
  if (est == null || dailyOrders == null || !(dailyOrders > 0) ||
      dailyRevYuan == null || !(dailyRevYuan > 0)) return null;
  return _ch392aRound1(est / (dailyRevYuan / dailyOrders));
}

/* ---------- 状态：懒种子只看不落键、坏档清洗 ---------- */
function _ch392aHasState() {
  try {
    return !!(typeof GAME !== 'undefined' && GAME.state && GAME.state.cross &&
      GAME.state.cross.chain392a &&
      typeof GAME.state.cross.chain392a === 'object' &&
      !Array.isArray(GAME.state.cross.chain392a));
  } catch (e) { return false; }
}
function _ch392aBlank(today) {
  var stores = {};
  try { Object.setPrototypeOf(stores, null); } catch (e) {}
  return { v: 1, seq: 0, engagedDay: today, stores: stores, entries: [], agg: [] };
}
function _ch392aNextSeq(st0) {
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
 * 件、当时来客约剩几成、还剩多少天；清洗留记录时这
 * 类先留。 */
function _ch392aJournalVerified() {
  var hits = [];
  var st = _ch392aState();
  var journal = st && st.money ? st.money.journal : null;
  if (!Array.isArray(journal)) return hits;
  journal.forEach(function (e) {
    if (!e || typeof e !== 'object') return;
    var memo = String(e.memo || '');
    var kind = memo.indexOf('临时发电供水 ') === 0 ? 'generator'
      : memo.indexOf('食材转存邻店 ') === 0 ? 'transfer' : '';
    if (!kind) return;
    var m = /(?:FD|ZC)-(\d{8})-(\d{3,9})(?!\d)/.exec(memo);
    if (!m) return;
    var hM = new RegExp('^' + _ch392aKindNames[kind] +
      ' ([\\s\\S]+) 来客约剩(暂缺|[\\d.]+%) 还剩(暂缺|\\d+天)（单号 ' + m[0] + '）$').exec(memo);
    var biz = (e.bizRef && typeof e.bizRef === 'object' &&
      !Array.isArray(e.bizRef)) ? e.bizRef : null;
    if (!biz || biz.type !== 'chain392a' || biz.id == null) return;
    hits.push({
      docNo: m[0], kind: kind,
      storeName: hM ? hM[1] : null,
      day: Math.floor(_ch392aNum(e.day, 0, 100000, 0)),
      amountYuan: Math.round(-_ch392aNum(e.amountC, -10000000000000, 0, 0) / 100),
      trafficPct: hM && hM[2] !== '暂缺' ? parseFloat(hM[2]) : null,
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
    if (!biz || biz.type !== 'chain392a' || biz.id == null) return;
    var amt = _ch392aNum(e.amountC, 0, 10000000000000, 0);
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
function _ch392aJournalCovered(day) {
  var st = _ch392aState();
  var money = st && _ch392aIsObj(st.money) ? st.money : null;
  if (!money || !Array.isArray(money.journal)) return false;
  try {
    if (typeof LEDGER === 'undefined' || !LEDGER ||
        typeof LEDGER.post !== 'function') return false;
  } catch (e) { return false; }
  var dropped = +money.journalDroppedDay;
  return !(isFinite(dropped) && dropped >= day);
}
/* 坏档清洗：只认白名单字段。记录须种类对、店编号与店
 * 名样子对、办时确在停水停电且与当时来客还剩几成、
 * 出事与恢复日子、还剩天数对得上、损失三笔对得平、
 * 约少来客人约少卖和办事花费照规矩重算对平、单号样
 * 子对且单号里的日子与记录日子对得上、日子不在往
 * 后。合格记录先全筛出来再排新旧截断，前面堆多少垃
 * 圾也挤不掉真记录；重复单号在流水验真排序之后才去
 * 重，同单号优先留流水对得上的那笔。同一家店挨得比
 * 三十天还近的后到记录不留；每家店上回日子与次数由
 * 留下的记录现算，单独塞的假日子不算数。只清洗已有
 * 状态，不给旧档添格。 */
function _ch392aClean(st) {
  if (!st || typeof st !== 'object' || Array.isArray(st)) return null;
  var today = _ch392aDay();
  var P = _ch392aParams;
  var hits = _ch392aJournalVerified();
  var entries = [];
  (Array.isArray(st.entries) ? st.entries : [])
    .forEach(function (o) {
      if (!o || typeof o !== 'object' || Array.isArray(o)) return;
      var kind = _ch392aKindId(o.kind);
      if (!kind || _ch392aBadId(o.storeId)) return;
      var storeName = String(o.storeName || '').trim();
      if (!storeName || storeName.length > 60 || /[<>]/.test(storeName)) return;
      var phase = String(o.phaseBefore || '');
      if (phase !== 'outage') return;
      var opt = function (v, lo, hi, round) {
        if (v == null) return null;
        var n = _ch392aReadNum(v, lo, hi);
        if (n == null) return undefined;
        return round === 3 ? _ch392aRound3(n)
          : round === 1 ? _ch392aRound1(n) : Math.round(n);
      };
      var trafficFactor = opt(o.trafficFactorBefore, 0, 1, 3);
      var incidentDay = opt(o.incidentDayBefore, 1, 100000, 0);
      var untilDay = opt(o.untilDayBefore, 1, 100000, 0);
      var affectedDays = opt(o.affectedDaysBefore, 1, 30, 0);
      var remainDays = opt(o.remainDaysBefore, 1, 30, 0);
      var propertyLoss = opt(o.propertyLossBefore, 0, 100000000, 0);
      var interruptionLoss = opt(o.interruptionLossBefore, 0, 100000000, 0);
      var totalLoss = opt(o.totalLossBefore, 0, 200000000, 0);
      var paidLoss = opt(o.paidLossBefore, 0, 200000000, 0);
      var arrearsLeft = opt(o.arrearsLeftBefore, 0, 200000000, 0);
      var claimPaid = opt(o.claimPaidBefore, 0, 200000000, 0);
      var claimPending = opt(o.claimPendingBefore, 0, 200000000, 0);
      var claimPendingCount = opt(o.claimPendingCountBefore, 0, 100, 0);
      var dailyOrders = opt(o.dailyOrdersBefore, 0, 1000000, 0);
      var storeRating = opt(o.storeRatingBefore, 0, 5, 1);
      var health = opt(o.healthBefore, 0, 100, 0);
      if ([trafficFactor, incidentDay, untilDay, affectedDays, remainDays,
        propertyLoss, interruptionLoss, totalLoss, paidLoss, arrearsLeft,
        claimPaid, claimPending, claimPendingCount, dailyOrders,
        storeRating, health].indexOf(undefined) >= 0) return;
      if (incidentDay == null) return;
      var trafficPct = _ch392aTrafficPct(trafficFactor);
      var tpRaw = o.trafficPctBefore;
      if (trafficPct == null) { if (tpRaw != null) return; }
      else if (_ch392aReadNum(tpRaw, 0, 100) == null ||
          _ch392aRound1(tpRaw) !== trafficPct) return;
      var lostPct = _ch392aLostPct(trafficFactor);
      var lostPctRaw = o.lostPctBefore;
      if (lostPct == null) { if (lostPctRaw != null) return; }
      else if (_ch392aReadNum(lostPctRaw, 0, 100) == null ||
          _ch392aRound1(lostPctRaw) !== lostPct) return;
      var day = Math.round(_ch392aNum(o.day, 0, 100000, 0));
      if (!(day >= 1) || day > today) return;
      if (incidentDay > day) return;
      /* 办时确在停水停电：恢复日子罩得住办时日子、还剩
       * 天数与受影响天数对得平；恢复日子暂缺时只认出
       * 事当天办的，不许拿旧事故冒充正在停电。 */
      if (untilDay != null) {
        if (!(day < untilDay)) return;
        if (remainDays !== untilDay - day) return;
        if (affectedDays != null && affectedDays !== untilDay - incidentDay) return;
      } else {
        if (remainDays != null || incidentDay !== day) return;
      }
      /* 损失三笔要么对得平，要么整格暂缺，不许半截编数；
       * 已付与欠账不许超过总损失。 */
      if (propertyLoss != null && interruptionLoss != null &&
          totalLoss != null &&
          propertyLoss + interruptionLoss !== totalLoss) return;
      if (totalLoss != null && paidLoss != null && paidLoss > totalLoss) return;
      if (totalLoss != null && arrearsLeft != null &&
          arrearsLeft > totalLoss) return;
      if ((claimPending == null) !== (claimPendingCount == null)) return;
      var dailyRev = opt(o.dailyRevBefore, 0, 100000000, 0);
      var basisRev = Math.round(_ch392aNum(o.basisRevBefore, 0, 100000000, 0));
      if (dailyRev === undefined || !(basisRev > 0)) return;
      if (Math.round(_ch392aNum(o.basisYuan, 0, 1e12, 0)) !== basisRev) return;
      var lostGuests = _ch392aLostGuests(dailyOrders, dailyRev, basisRev,
        trafficFactor);
      var lgRaw = o.lostGuestsDayBefore;
      if (lostGuests == null) { if (lgRaw != null) return; }
      else if (_ch392aReadNum(lgRaw, 0, 1000000) == null ||
          _ch392aRound1(lgRaw) !== lostGuests) return;
      var est = _ch392aEstLostRev(basisRev, trafficFactor);
      var estRaw = o.estLostRevBefore;
      if (est == null) { if (estRaw != null) return; }
      else if (Math.round(_ch392aNum(estRaw, -1, 1e12, -1)) !== est) return;
      var cost = _ch392aCost(kind, basisRev);
      if (Math.round(_ch392aNum(o.baseYuan, 0, 1e12, 0)) !== cost.baseYuan ||
          Math.round(_ch392aNum(o.subYuan, 0, 1e12, 0)) !== cost.subYuan ||
          Math.round(_ch392aNum(o.totalYuan, 0, 1e12, 0)) !== cost.totalYuan) return;
      var docNo = String(o.docNo || '');
      var m = new RegExp('^' + _ch392aDocPrefix[kind] + '-(\\d{8})-(\\d{3,9})$')
        .exec(docNo);
      if (!m || m[1] !== _ch392aYmd(day)) return;
      var incidentId = String(o.incidentIdBefore || '').trim().slice(0, 80);
      if (incidentId && !/^[\w-]{1,80}$/.test(incidentId)) return;
      entries.push({
        id: 'chain392a-' + (+m[2]), docNo: docNo, kind: kind,
        kindName: _ch392aKindNames[kind],
        storeId: String(o.storeId), storeName: storeName,
        phaseBefore: phase, trafficFactorBefore: trafficFactor,
        trafficPctBefore: trafficPct, lostPctBefore: lostPct,
        incidentIdBefore: incidentId, incidentDayBefore: incidentDay,
        untilDayBefore: untilDay, affectedDaysBefore: affectedDays,
        remainDaysBefore: remainDays,
        propertyLossBefore: propertyLoss,
        interruptionLossBefore: interruptionLoss,
        totalLossBefore: totalLoss, paidLossBefore: paidLoss,
        arrearsLeftBefore: arrearsLeft,
        claimPaidBefore: claimPaid, claimPendingBefore: claimPending,
        claimPendingCountBefore: claimPendingCount,
        dailyOrdersBefore: dailyOrders,
        lostGuestsDayBefore: lostGuests, estLostRevBefore: est,
        dailyRevBefore: dailyRev, basisRevBefore: basisRev,
        storeRatingBefore: storeRating, healthBefore: health,
        basisYuan: basisRev,
        baseYuan: cost.baseYuan, subYuan: cost.subYuan,
        totalYuan: cost.totalYuan,
        day: day, basis: String(o.basis || '').slice(0, 240),
        seqNo: +m[2], verified: false,
      });
    });
  /* 公司流水一笔只认一笔记录：认领绑流水上的 bizRef
   * （店编号对上）加单号、日子、金额、摘要里的种类、
   * 来客约剩几成、还剩天数，假记录换一家店、换个种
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
          h.trafficPct === e.trafficPctBefore &&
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
    return e.verified || !_ch392aJournalCovered(e.day);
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
  var _st425 = _ch392aState();
  var _mo425 = _st425 && _ch392aIsObj(_st425.money) ? _st425.money : null;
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
      Math.round(_ch392aNum(st.engagedDay, 0, 100000, 0))),
    stores: storeRecs, entries: entries, agg: _agg425,
  };
}
function _ch392aPeek() {
  if (!_ch392aHasState()) return null;
  try {
    var clean = _ch392aClean(GAME.state.cross.chain392a);
    if (clean) GAME.state.cross.chain392a = clean;
    return clean;
  } catch (e) { return null; }
}
function _ch392aEnsure() {
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return null;
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object' ||
      Array.isArray(GAME.state.cross)) {
    GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  if (!_ch392aHasState()) GAME.state.cross.chain392a = _ch392aBlank(_ch392aDay());
  return _ch392aPeek();
}
/* 读档后以存档为准：传存档里的 chain392a，旧档传
 * undefined 删掉残留，不串档。 */
function chain392aRestore(saved) {
  if (arguments.length === 0) return _ch392aPeek();
  _ch392aMsg = ''; _ch392aConfirm = ''; _ch392aSelId = '';
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return null;
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object' ||
      Array.isArray(GAME.state.cross)) {
    GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  if (saved && typeof saved === 'object' && !Array.isArray(saved)) {
    GAME.state.cross.chain392a =
      _ch392aClean(JSON.parse(JSON.stringify(saved)));
  } else {
    delete GAME.state.cross.chain392a;
  }
  return _ch392aPeek();
}

/* ---------- 读现账（只读，不落键、不替别家的账落键） ---------- */
/* 公司本月利润：守卫读成本那张卡的公司口径，读不到明
 * 说暂缺，不编利润。 */
function _ch392aCompanyProfit() {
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
/* 门店出事那本账原格：只窥视停水停电那几起与挂着的
 * 理赔单，不调会清洗补字段的入口。出事账还没落键，
 * 说明还没登记过停水停电，水电正常；账摆得不成样子
 * 才明说事故账暂缺。 */
function _ch392aRiskBook(today) {
  var state = _ch392aState();
  var risk = state && _ch392aIsObj(state.riskmgmt) ? state.riskmgmt : null;
  var book = { known: true, absent: !risk, claimsKnown: false,
    incidents: [], claimsByEvent: Object.create(null) };
  if (!risk) return book;
  if (!Array.isArray(risk.incidents)) { book.known = false; return book; }
  if (Array.isArray(risk.claims)) {
    book.claimsKnown = true;
    risk.claims.slice(0, 5000).forEach(function (c) {
      if (!_ch392aIsObj(c) || c.eventId == null) return;
      var k = String(c.eventId);
      (book.claimsByEvent[k] || (book.claimsByEvent[k] = [])).push(c);
    });
  }
  risk.incidents.slice(0, 5000).forEach(function (x) {
    if (!_ch392aIsObj(x) || x.type !== 'utility') return;
    var day = _ch392aReadNum(x.day, 1, 100000);
    if (day == null) return;
    day = Math.round(day);
    if (day > today) return;
    var affected = _ch392aReadNum(x.affectedDays, 1, 30);
    affected = affected == null ? null : Math.round(affected);
    var until = _ch392aReadNum(x.untilDay, 1, 100000);
    until = until == null
      ? (affected == null ? null : day + affected) : Math.round(until);
    if (until != null && affected == null && until > day) {
      affected = until - day;
    }
    var tf = _ch392aReadNum(x.trafficFactor, 0, 1);
    var money = function (v, hi) {
      var n = _ch392aReadNum(v, 0, hi || 200000000);
      return n == null ? null : Math.round(n);
    };
    var id = String(x.id || '').trim().slice(0, 80);
    book.incidents.push({
      id: /^[\w-]{1,80}$/.test(id) ? id : '',
      storeKey: String(x.storeKey || '').slice(0, 80),
      storeName: String(x.storeName || '').trim().slice(0, 60),
      day: day, untilDay: until, affectedDays: affected,
      trafficFactor: tf == null ? null : _ch392aRound3(tf),
      propertyLossYuan: money(x.propertyLossYuan, 100000000),
      interruptionLossYuan: money(x.interruptionLossYuan, 100000000),
      totalLossYuan: money(x.totalLossYuan),
      paidYuan: money(x.paidYuan),
      arrearsLeftYuan: money(x.arrearsLeftYuan),
      normalRevYuan: money(x.dailyRevenueYuan, 100000000),
      claimEventIds: Array.isArray(x.claimEventIds)
        ? x.claimEventIds.slice(0, 10).map(function (v) {
            return String(v).slice(0, 100);
          }) : [],
      text: String(x.text || '').trim().slice(0, 200),
    });
  });
  return book;
}
/* 这家店挂着的那起停水停电：先认店编号对上的，再认
 * 店名对上的（与出事账认店的口径一致）；正在停的排
 * 前，其次刚恢复的，日子越新越靠前。 */
function _ch392aIncidentFor(risk, storeId, storeName, today) {
  var keyHit = [], nameHit = [];
  risk.incidents.forEach(function (x) {
    if (x.storeKey && (x.storeKey === 'id' + storeId ||
        x.storeKey === String(storeId))) keyHit.push(x);
    else if (!x.storeKey && x.storeName && x.storeName === storeName) {
      nameHit.push(x);
    }
  });
  var pool = keyHit.length ? keyHit : nameHit;
  var best = null, bestPhase = '';
  pool.forEach(function (x) {
    var phase = '';
    if (x.untilDay != null) {
      if (today < x.untilDay) phase = 'outage';
      else if (today < x.untilDay + _ch392aParams.recentDays) phase = 'recent';
    } else if (x.day === today) phase = 'outage';
    if (!phase) return;
    if (!best || (phase === 'outage' && bestPhase !== 'outage') ||
        (phase === bestPhase && x.day > best.day)) {
      best = x; bestPhase = phase;
    }
  });
  return best ? { incident: best, phase: bestPhase } : null;
}
/* 挂在这起事故上的理赔走到哪：已赔多少、待审几笔共
 * 多少、拒赔几笔。理赔单不在场明说暂缺，不编。 */
function _ch392aClaimsFor(risk, incident) {
  if (!risk.claimsKnown || !incident) return null;
  var ids = incident.claimEventIds.slice();
  if (incident.id) {
    ids.push(incident.id + '-property', incident.id + '-interruption');
  }
  var seen = Object.create(null), out = { paidYuan: 0, pendingYuan: 0,
    pendingCount: 0, rejectedCount: 0, count: 0 };
  ids.forEach(function (id) {
    if (seen[id]) return;
    seen[id] = true;
    (risk.claimsByEvent[id] || []).forEach(function (c) {
      out.count++;
      var payout = _ch392aReadNum(c.payoutYuan, 0, 200000000);
      payout = payout == null ? 0 : Math.round(payout);
      if (c.status === '已赔') out.paidYuan += payout;
      else if (c.status === '待审') {
        out.pendingYuan += payout; out.pendingCount++;
      } else if (c.status === '拒赔') out.rejectedCount++;
    });
  });
  return out;
}
/* 一家店停水停电这一串：断了多久、来客还剩几成、约
 * 少来多少客少卖多少、损失与理赔走到哪。只窥视原格。 */
function _ch392aRow(s, today, risk) {
  var ld = _ch392aIsObj(s.lastDay) ? s.lastDay : {};
  var lastRev = _ch392aReadNum(ld.revenue, 0, 100000000);
  var todayRev = _ch392aReadNum(s.revenue, 0, 100000000);
  var dailyRev = lastRev > 0 ? Math.round(lastRev)
    : todayRev > 0 ? Math.round(todayRev) : null;
  var dailyRevSrc = lastRev > 0 ? '昨日结算' : todayRev > 0 ? '今日' : '';
  var lastOrders = _ch392aReadNum(ld.orders, 0, 1000000);
  var dailyOrders = lastOrders > 0 ? Math.round(lastOrders) : null;
  var open = !s.status || s.status === '营业中';
  var key = String(s.id);
  var rawName = String(s.name || '').trim().slice(0, 60);
  var hit = risk.known ? _ch392aIncidentFor(risk, key, rawName, today) : null;
  var inc = hit ? hit.incident : null;
  var phase;
  if (!open) phase = 'closed';
  else if (!risk.known) phase = 'missing';
  else if (hit) phase = hit.phase;
  else phase = 'calm';
  var tf = inc ? inc.trafficFactor : null;
  var basisRev = inc && inc.normalRevYuan > 0 ? inc.normalRevYuan : dailyRev;
  var basisRevSrc = inc && inc.normalRevYuan > 0 ? '出事前平常日营收'
    : dailyRevSrc;
  var claims = inc ? _ch392aClaimsFor(risk, inc) : null;
  var storeRating0 = _ch392aReadNum(s.rating, 0, 5);
  var health0 = _ch392aReadNum(s.health, 0, 100);
  var row = {
    id: key, rawId: s.id,
    name: rawName || '没名字的店',
    nameOk: !!rawName && !/[<>]/.test(rawName),
    city: String(s.city || '').trim().slice(0, 20),
    zone: String(s.zone || '').trim().slice(0, 30),
    kind: String(s.kind || '').trim().slice(0, 20),
    mgr: String(s.mgr || '').trim().slice(0, 24),
    status: String(s.status || '营业中').slice(0, 20),
    open: open,
    phase: phase, phaseName: _ch392aPhaseNames[phase],
    eligible: phase === 'outage',
    trafficFactor: phase === 'closed' || phase === 'missing' ? null : tf,
    trafficPct: phase === 'closed' || phase === 'missing'
      ? null : _ch392aTrafficPct(tf),
    lostPct: phase === 'closed' || phase === 'missing'
      ? null : _ch392aLostPct(tf),
    incidentId: inc ? inc.id : '',
    incidentDay: inc ? inc.day : null,
    untilDay: inc ? inc.untilDay : null,
    affectedDays: inc ? inc.affectedDays : null,
    remainDays: inc && inc.untilDay != null && phase === 'outage'
      ? inc.untilDay - today : null,
    propertyLossYuan: inc ? inc.propertyLossYuan : null,
    interruptionLossYuan: inc ? inc.interruptionLossYuan : null,
    totalLossYuan: inc ? inc.totalLossYuan : null,
    paidLossYuan: inc ? inc.paidYuan : null,
    arrearsLeftYuan: inc ? inc.arrearsLeftYuan : null,
    claimPaidYuan: claims ? claims.paidYuan : null,
    claimPendingYuan: claims ? claims.pendingYuan : null,
    claimPendingCount: claims ? claims.pendingCount : null,
    claimRejectedCount: claims ? claims.rejectedCount : null,
    dailyOrders: dailyOrders,
    lostGuestsDay: _ch392aLostGuests(dailyOrders, dailyRev, basisRev,
      phase === 'outage' ? tf : null),
    estLostRevYuan: _ch392aEstLostRev(basisRev,
      phase === 'outage' ? tf : null),
    dailyRevYuan: dailyRev, dailyRevSrc: dailyRevSrc,
    basisRevYuan: basisRev, basisRevSrc: basisRevSrc,
    storeRating: storeRating0 == null ? null : _ch392aRound1(storeRating0),
    health: health0 == null ? null : Math.round(health0),
    helpCount: 0, lastDay: 0, lastTxt: '', nextDay: 0, nextTxt: '',
    missing: [],
  };
  if (open && phase === 'missing') row.missing.push('门店出事账');
  if (phase === 'outage' && tf == null) row.missing.push('来客还剩几成');
  if (phase === 'outage' && inc && inc.totalLossYuan == null) {
    row.missing.push('损失账');
  }
  if (phase === 'outage' && !claims) row.missing.push('理赔账');
  if (basisRev == null) row.missing.push('日营收');
  if (dailyOrders == null) row.missing.push('昨日单量');
  return row;
}
function _ch392aBook(today, st) {
  var state = _ch392aState();
  var list = state && _ch392aIsObj(state.stores) &&
    Array.isArray(state.stores.list) ? state.stores.list : null;
  var risk = _ch392aRiskBook(today);
  var book = { known: false, rows: [], storeCount: null,
    openCount: null, outageCount: 0, recentCount: 0,
    estLostTotal: null, lostGuestsTotal: null, totalLossTotal: null,
    missing: [], risk: risk };
  if (!list) {
    book.missing = ['门店名单', '门店出事账', '日营收'];
    return book;
  }
  var seen = Object.create(null);
  var estSum = 0, estKnown = 0, guestSum = 0, guestKnown = 0;
  var lossSum = 0, lossKnown = 0;
  list.slice(0, 1000).forEach(function (s) {
    if (!_ch392aIsObj(s) || _ch392aBadId(s.id)) return;
    var key = String(s.id);
    if (seen[key]) return;
    seen[key] = true;
    var row = _ch392aRow(s, today, risk);
    var rec = st && st.stores ? st.stores[key] : null;
    if (rec) {
      row.helpCount = rec.count;
      row.lastDay = rec.lastDay;
      row.lastTxt = rec.lastDay ? _ch392aDate(rec.lastDay) : '';
      row.nextDay = rec.lastDay ? rec.lastDay + _ch392aParams.coolDays : 0;
      row.nextTxt = row.nextDay > today ? _ch392aDate(row.nextDay) : '';
    }
    if (row.phase === 'outage') book.outageCount++;
    if (row.phase === 'recent') book.recentCount++;
    if (row.eligible) {
      if (row.estLostRevYuan != null) { estSum += row.estLostRevYuan; estKnown++; }
      if (row.lostGuestsDay != null) {
        guestSum += row.lostGuestsDay; guestKnown++;
      }
      if (row.totalLossYuan != null) { lossSum += row.totalLossYuan; lossKnown++; }
    }
    book.rows.push(row);
  });
  book.storeCount = book.rows.length;
  book.openCount = book.rows.filter(function (r) { return r.open; }).length;
  book.known = book.storeCount > 0;
  if (book.outageCount) {
    if (estKnown) book.estLostTotal = estSum;
    if (guestKnown) book.lostGuestsTotal = _ch392aRound1(guestSum);
    if (lossKnown) book.totalLossTotal = lossSum;
  }
  /* 正在停水停电的排最前、刚恢复的其次，约少卖越要紧越靠前 */
  var rank = { outage: 0, recent: 1, calm: 2, closed: 3, missing: 3 };
  book.rows.sort(function (a, b) {
    if (rank[a.phase] !== rank[b.phase]) return rank[a.phase] - rank[b.phase];
    return (b.estLostRevYuan || 0) - (a.estLostRevYuan || 0) ||
      (b.totalLossYuan || 0) - (a.totalLossYuan || 0);
  });
  if (!book.storeCount) book.missing.push('门店名单');
  else if (!book.outageCount) book.missing.push('正在停水停电的店');
  return book;
}
/* 干预一回的账：照日营收算办事花费，能不能办、为什么
 * 不能，都在这里说清。 */
function _ch392aStep(row, kind, today, cash) {
  var cost = row && row.basisRevYuan > 0
    ? _ch392aCost(kind, row.basisRevYuan)
    : { baseYuan: _ch392aParams[kind].baseYuan, subYuan: 0, totalYuan: 0 };
  var why = '';
  if (!row) why = '没认出这是哪家店';
  else if (_ch392aBadId(row.id) || !row.nameOk) {
    why = '这家店的编号或名字暂缺，先把门店账记细了再办';
  } else if (row.phase === 'closed') {
    why = row.name + '眼下' + row.status + '，没开门接客，水电断不断先开门再说，不凭空花钱';
  } else if (row.phase === 'missing') {
    why = row.name + '的' + row.missing.join('、') +
      '有一格暂缺，先把账记细了再办，免得闭着眼睛花钱';
  } else if (row.phase === 'recent') {
    why = row.name + '刚恢复水电' +
      (row.untilDay != null ? '（' + _ch392aDate(row.untilDay) + '恢复）' : '') +
      '，眼下' + _ch392aKindNames[kind] +
      '是白花钱，日常招呼、把冷柜温度盯紧就够了';
  } else if (row.phase === 'calm') {
    why = row.name + '水电正常，出事账上没登记这家店停水停电，眼下' +
      _ch392aKindNames[kind] + '是白花钱，日常招呼就够了';
  } else if (row.basisRevYuan == null) {
    why = row.name + '的日营收暂缺，先把账记细了再办，免得闭着眼睛花钱';
  } else if (row.basisRevYuan != null && !(row.basisRevYuan > 0)) {
    why = row.name + '的日营收还没记清，先把账记细了再办，免得闭着眼睛花钱';
  } else if (!(cost.totalYuan > 0)) {
    why = row.name + '这一回的办事花费还没算清，先把账记细了再办，免得闭着眼睛花钱';
  } else if (row.affectedDays > 30 || row.remainDays > 30) {
    why = row.name + '这一回停水停电的日子拉得太长、和眼下的账对不上，先把出事账核细了再办，免得闭着眼睛花钱';
  } else if (row.lostGuestsDay > 1000000) {
    why = row.name + '约少来的客人多得和眼下的账对不上，先把出事账核细了再办，免得闭着眼睛花钱';
  } else if (row.nextDay > today) {
    why = '上回' + row.lastTxt + '刚给这家店办过，' +
      row.nextTxt + '之后再办下一回';
  } else if (cash == null) why = '公司现金的账还没对上，先不办';
  else if (cash < cost.totalYuan) {
    why = '这一回要花 ' + _ch392aMoney(cost.totalYuan) +
      '，公司现金只有 ' + _ch392aMoney(cash) + '，还差 ' +
      _ch392aMoney(cost.totalYuan - cash);
  }
  return {
    kind: kind, kindName: _ch392aKindNames[kind],
    baseYuan: cost.baseYuan, subYuan: cost.subYuan,
    totalYuan: cost.totalYuan,
    basisYuan: row ? row.basisRevYuan : null,
    can: !why, why: why || '现在就可以办',
  };
}

/* 选中店的链条逐环摆：每一环读数与一句话，读不到明
 * 说暂缺；现金摆哪头与几方关系各占一环。 */
function _ch392aChain(row, group) {
  var steps = [];
  if (!row) return steps;
  var mgrTxt = row.mgr ? '店长' + row.mgr : '这家店的店长';
  var place = [row.city, row.zone].filter(Boolean).join(' · ');
  /* 一、停水停电从哪来 */
  var outageText, outageValue;
  if (row.phase === 'closed') {
    outageText = row.name + '眼下' + row.status + '，没开门接客，' +
      '水电断不断先传不到这家店账上；重新开门了这里就会摆出来。';
    outageValue = '没开门';
  } else if (row.phase === 'missing') {
    outageText = row.name + (place ? '在' + place : '') +
      '，停水停电暂缺：' + row.missing.join('、') +
      '有一格没记上，不编停电、不编恢复日子。';
    outageValue = '暂缺';
  } else if (row.phase === 'calm') {
    outageText = row.name + (place ? '在' + place : '') +
      '，出事账上没登记这家店停水停电，水电正常，冷柜灶台照常转。' +
      '真断了水电，出事账登记上，这里就会摆出断了多久、损失多少。';
    outageValue = '水电正常';
  } else {
    outageText = row.name + (place ? '在' + place : '') + '，' +
      (row.incidentDay != null
        ? _ch392aDate(row.incidentDay) + '停水又停电' : '停水又停电') +
      '，冷柜里的食材报废一批，店里只能关门等恢复' +
      (row.untilDay != null
        ? '；预计' + _ch392aDate(row.untilDay) + '恢复' +
          (row.phase === 'outage' && row.remainDays != null
            ? '，还剩 ' + row.remainDays + ' 天（含今天）' : '')
        : '；恢复日子暂缺') +
      (row.affectedDays != null
        ? '，这一回一共受影响 ' + row.affectedDays + ' 天' : '') +
      '。水电一断，后厨开不了火、冷柜保不住温、收银与外卖也跟着停，' +
      '客人走到门口看见黑着灯，多半转去别家。';
    outageValue = row.phaseName +
      (row.phase === 'outage' && row.remainDays != null
        ? ' · 还剩 ' + row.remainDays + ' 天' : '');
  }
  steps.push({ key: 'outage', label: '一、停水停电从哪来',
    known: row.phase !== 'missing' && row.phase !== 'closed',
    value: outageValue, text: outageText });
  /* 二、来客还剩多少 */
  var guestText;
  if (row.trafficPct == null) {
    guestText = row.name + '来客还剩多少暂缺：' +
      (row.phase === 'closed' ? '没开门'
        : row.phase === 'calm' ? '水电正常、没登记停水停电'
        : '出事账') +
      '有一格没记上，先算不了，不拿零冒充。' +
      (row.phase === 'calm' && row.storeRating != null
        ? '门店评分眼下 ' + row.storeRating + ' 分、店况 ' +
          (row.health != null ? row.health + ' 分' : '暂缺') +
          '，靠日常招呼维护就够。' : '');
  } else {
    guestText = row.name + '停水停电期间，来客大约只剩平时的 ' +
      row.trafficPct + '%（约少 ' + row.lostPct + '%）' +
      (row.trafficPct <= 10
        ? '，几乎没有来客：黑着灯、没水没火，熟客也只能改天再来。'
        : '，剩下的多半是路过看看、或是提前订了餐的客人。') +
      (row.storeRating != null
        ? '门店评分眼下 ' + row.storeRating + ' 分、店况 ' +
          (row.health != null ? row.health + ' 分' : '暂缺') + '。' : '') +
      '客人少了，座位与后厨先闲下来，房租人工照旧走。';
  }
  steps.push({ key: 'guests', label: '二、来客还剩多少',
    known: row.trafficPct != null || row.phase === 'calm',
    value: row.phase === 'calm' ? '水电正常'
      : row.trafficPct == null ? '暂缺'
      : '来客约剩 ' + row.trafficPct + '%',
    text: guestText });
  /* 三、约少来多少客、少卖多少 */
  var lostText;
  if (row.phase !== 'outage') {
    lostText = row.phase === 'calm'
      ? row.name + '水电正常，照眼下约不少卖；停水停电的账主要压在正在断水断电的店。'
      : row.name + '约少卖多少暂缺：' +
        (row.phase === 'closed' ? '没开门'
          : row.phase === 'recent' ? '刚恢复水电、眼下不再少卖'
          : '事故账') +
        '，先算不了，不拿零冒充。';
  } else if (row.estLostRevYuan == null) {
    lostText = row.name + '约少卖多少暂缺：' +
      (row.basisRevYuan == null ? '日营收' : '来客还剩几成') +
      '有一格没记上，先算不了，不拿零冒充。';
  } else {
    lostText = row.name + '平常日营收约 ' + _ch392aMoney(row.basisRevYuan) +
      '（' + row.basisRevSrc + '）' +
      (row.dailyOrders != null ? '、昨日 ' + row.dailyOrders + ' 单' : '') +
      '，照来客约剩 ' + row.trafficPct + '% 折算，一天约少来 ' +
      (row.lostGuestsDay != null ? row.lostGuestsDay + ' 位客人、' : '') +
      '约少卖 ' + _ch392aMoney(row.estLostRevYuan) + '（估算）' +
      (row.remainDays != null
        ? '；还剩 ' + row.remainDays + ' 天，照这个样子拖下去' +
          '约少卖 ' + _ch392aMoney(row.estLostRevYuan * row.remainDays) +
          '（估算，恢复日子会变）' : '') +
      '。少来的客人不会自己补回来：座位空着，备好的料还得处理。' +
      '真卖多少由门店那本账记，这里不另加不另扣现金，' +
      '来客变少也不重复算。';
  }
  steps.push({ key: 'lost', label: '三、约少来多少客、少卖多少',
    known: row.estLostRevYuan != null || row.phase === 'calm',
    value: row.phase === 'calm' ? '约不少卖'
      : row.estLostRevYuan == null ? '暂缺'
      : '一天约少卖 ' + _ch392aMoney(row.estLostRevYuan),
    text: lostText });
  /* 四、损失与理赔走到哪 */
  var claimText;
  if (row.phase === 'calm') {
    claimText = row.name + '没登记停水停电，这家店没有这笔损失与理赔；' +
      '真出事时财产损失、停业损失与理赔会记在出事账上，这里照摆。';
  } else if (row.totalLossYuan == null && row.claimPaidYuan == null) {
    claimText = row.name + '损失与理赔暂缺：出事账有一格没记上，' +
      '先算不了，不编损失、不编赔付。';
  } else {
    claimText = row.name + '这一回' +
      (row.propertyLossYuan != null
        ? '财产损失 ' + _ch392aMoney(row.propertyLossYuan) +
          '（冷柜食材报废、设备受损）' : '财产损失暂缺') +
      (row.interruptionLossYuan != null
        ? '、停业损失 ' + _ch392aMoney(row.interruptionLossYuan) +
          '（停业期间照付的房租人工）' : '、停业损失暂缺') +
      (row.totalLossYuan != null
        ? '，一共 ' + _ch392aMoney(row.totalLossYuan) : '') +
      (row.paidLossYuan != null
        ? '；已经付了 ' + _ch392aMoney(row.paidLossYuan) : '') +
      (row.arrearsLeftYuan != null && row.arrearsLeftYuan > 0
        ? '，还欠 ' + _ch392aMoney(row.arrearsLeftYuan) + ' 没付清' : '') +
      (row.claimPaidYuan != null
        ? '。理赔已赔 ' + _ch392aMoney(row.claimPaidYuan) +
          (row.claimPendingCount
            ? '，还有 ' + row.claimPendingCount + ' 笔待审、预计赔 ' +
              _ch392aMoney(row.claimPendingYuan) : '') +
          (row.claimRejectedCount
            ? '，拒赔 ' + row.claimRejectedCount + ' 笔' : '')
        : '。理赔走到哪暂缺') +
      '。损失结算与理赔走出事账那条路，这里不重复扣、不重复赔。';
  }
  steps.push({ key: 'claims', label: '四、损失与理赔走到哪',
    known: row.totalLossYuan != null || row.phase === 'calm',
    value: row.phase === 'calm' ? '没有这笔'
      : row.totalLossYuan == null ? '暂缺'
      : '损失一共 ' + _ch392aMoney(row.totalLossYuan),
    text: claimText });
  /* 五、传到门店与集团账 */
  var moneyText;
  if (row.phase === 'missing' || row.phase === 'closed') {
    moneyText = row.name + '停水停电这串眼下摆不全，传到账上多少先算不了；' +
      '公司现金眼下 ' +
      (group.cashYuan == null ? '暂缺' : _ch392aMoney(group.cashYuan)) + '。';
  } else {
    moneyText = row.name + '平常日营收约 ' +
      (row.basisRevYuan == null ? '暂缺'
        : _ch392aMoney(row.basisRevYuan) + '（' + row.basisRevSrc + '）') +
      (row.estLostRevYuan != null && row.estLostRevYuan > 0
        ? '，照眼下来客一天约少卖 ' + _ch392aMoney(row.estLostRevYuan) +
          '（估算）' : '') +
      (row.totalLossYuan != null
        ? '，这一回损失一共 ' + _ch392aMoney(row.totalLossYuan) +
          '（出事账已记）' : '') +
      (group.outageCount
        ? '；眼下正在停水停电的店 ' + group.outageCount + ' 家' +
          (group.estLostTotal != null
            ? '，这几家一天合计约少卖 ' +
              _ch392aMoney(group.estLostTotal) + '（估算）' : '') +
          (group.totalLossTotal != null
            ? '，损失合计 ' + _ch392aMoney(group.totalLossTotal) : '')
        : '') +
      '。公司现金眼下 ' +
      (group.cashYuan == null ? '暂缺' : _ch392aMoney(group.cashYuan)) +
      (group.companyProfit
        ? '，' + (group.companyProfit.ymTxt || '本月') + '公司利润约 ' +
          _ch392aMoney(group.companyProfit.profitYuan)
        : '，公司本月利润暂缺') +
      '。一家店停水停电先动的是这家店的客人与冷柜，再动集团现金与利润；' +
      '水电正常的店，客人不一样，不跟着一起变。';
  }
  steps.push({ key: 'money', label: '五、传到门店与集团账',
    known: row.eligible || row.phase === 'calm',
    value: row.estLostRevYuan != null && row.estLostRevYuan > 0
      ? '一天约少卖 ' + _ch392aMoney(row.estLostRevYuan) : '暂缺',
    text: moneyText });
  /* 六、现金摆哪头 */
  var genCost = row.basisRevYuan > 0
    ? _ch392aCost('generator', row.basisRevYuan).totalYuan : null;
  var trCost = row.basisRevYuan > 0
    ? _ch392aCost('transfer', row.basisRevYuan).totalYuan : null;
  var oppText;
  if (genCost == null || !row.eligible) {
    oppText = row.phase === 'calm' || row.phase === 'recent'
      ? '水电' + (row.phase === 'recent' ? '刚恢复' : '正常') +
        '，临时发电供水与食材转存邻店眼下都是白花钱；' +
        '现金留着，等哪家店真断了水电再比。'
      : '日营收暂缺或这家店事故账暂缺，临时发电供水与食材转存邻店' +
        '哪头划算先算不了；现金先留在公司账上，等账记进来再比。';
  } else {
    oppText = '临时发电供水眼下要花 ' + _ch392aMoney(genCost) +
      '，现金先出去这一截，换的是冷柜与灶台先转起来、' +
      '能接多少客接多少；食材转存邻店花 ' +
      _ch392aMoney(trCost) +
      '，便宜些，把冷柜里的食材连夜转到邻近门店冷藏，' +
      '先保住料、恢复了再取回来。什么都不办，水电照样断着' +
      (row.estLostRevYuan > 0
        ? '，一天约少卖的 ' + _ch392aMoney(row.estLostRevYuan) +
          ' 就靠日常慢慢补' : '') +
      (row.remainDays != null ? '，还剩 ' + row.remainDays + ' 天' : '') +
      '；食材转存跟一天营收比约是 ' +
      _ch392aRound1(trCost / Math.max(1, row.basisRevYuan) * 100) +
      '%。哪头划算，看冷柜里压着多少料、还剩多少天恢复、' +
      '邻店离得远不远、现金眼下紧不紧。真卖多少仍走门店那条路，' +
      '这一笔不重复算。';
  }
  steps.push({ key: 'opportunity', label: '六、临时发电还是转存食材',
    known: genCost != null && row.eligible,
    value: row.remainDays != null
      ? '还剩 ' + row.remainDays + ' 天' : '暂缺',
    text: oppText });
  /* 七、几方关系 */
  steps.push({ key: 'people', label: '七、谁和谁连着', known: true,
    value: row.name,
    text: '客人走到门口看见黑着灯，先掂量等不等得起，熟客改天再来、' +
      '生客转去亮着灯的那家；物业供电按抢修进度恢复，' +
      '不会因为店里生意淡就提前送电，恢复日子说变就变；' +
      '邻店借冷柜位置与人手，转存的食材占着人家的柜、' +
      '取回来还要再跑一趟，邻里关系平时就得维护；' +
      mgrTxt + '守店里，冷柜温度盯紧、食材转得及时、' +
      '门口跟客人说清哪天恢复，客人就少丢一些，拖着不管料先坏了；' +
      '总部运营看各店断了多久、损失与理赔走到哪，老板亲手定' +
      '临时发电供水还是食材转存邻店。停水停电先动的是冷柜与灶台，' +
      '跟着动的是进店客人，再往后才是少卖多少、损失多少、' +
      '门店营收与集团现金；拖着不理，食材报废更多，' +
      '恢复了客人也未必马上回来。' });
  return steps;
}
/* ---------- 一个月回看：办时各环读数对眼下同一家店 ---------- */
function _ch392aEntryView(e, rowById, today) {
  var row = rowById[e.storeId] || null;
  var dueDay = e.day + _ch392aParams.windowDays;
  var cmp = function (label, before, now) {
    if (before == null && now == null) return '';
    return label + '办时' + (before == null ? '暂缺' : before) +
      '、眼下' + (now == null ? '暂缺' : now);
  };
  var parts = [
    cmp('水电样子', _ch392aPhaseNames[e.phaseBefore],
      row ? row.phaseName : null),
    cmp('来客约剩', e.trafficPctBefore == null ? null
        : e.trafficPctBefore + '%',
      row && row.trafficPct != null ? row.trafficPct + '%' : null),
    cmp('还剩', e.remainDaysBefore == null ? null
        : e.remainDaysBefore + ' 天',
      row && row.remainDays != null ? row.remainDays + ' 天' : null),
    cmp('损失一共', e.totalLossBefore == null ? null
        : _ch392aMoney(e.totalLossBefore),
      row && row.totalLossYuan != null
        ? _ch392aMoney(row.totalLossYuan) : null),
    cmp('理赔已赔', e.claimPaidBefore == null ? null
        : _ch392aMoney(e.claimPaidBefore),
      row && row.claimPaidYuan != null
        ? _ch392aMoney(row.claimPaidYuan) : null),
    cmp('一天约少卖', e.estLostRevBefore == null ? null
        : _ch392aMoney(e.estLostRevBefore),
      row && row.estLostRevYuan != null
        ? _ch392aMoney(row.estLostRevYuan) : null),
    cmp('日营收', e.dailyRevBefore == null ? null
        : _ch392aMoney(e.dailyRevBefore),
      row && row.dailyRevYuan != null
        ? _ch392aMoney(row.dailyRevYuan) : null),
  ].filter(Boolean);
  var text = _ch392aDate(e.day) + '给' + e.storeName + '办了' + e.kindName +
    '（单号 ' + e.docNo + '），花了' +
    _ch392aMoney(e.totalYuan) + '；' + parts.join('；') +
    (!row ? '。这家店眼下不在门店名单上，变化先对照不了。'
      : today >= dueDay
        ? '。已经满一个月，变化只对照，不都算到这一笔头上。'
        : '。还没满一个月，' + _ch392aDate(dueDay) + '再回看，变化只对照。');
  return {
    docNo: e.docNo, kind: e.kind, kindName: e.kindName,
    storeId: e.storeId, storeName: e.storeName,
    phaseBefore: e.phaseBefore, phaseNow: row ? row.phase : null,
    trafficPctBefore: e.trafficPctBefore,
    trafficPctNow: row ? row.trafficPct : null,
    lostPctBefore: e.lostPctBefore, lostPctNow: row ? row.lostPct : null,
    remainDaysBefore: e.remainDaysBefore,
    remainDaysNow: row ? row.remainDays : null,
    totalLossBefore: e.totalLossBefore,
    totalLossNow: row ? row.totalLossYuan : null,
    claimPaidBefore: e.claimPaidBefore,
    claimPaidNow: row ? row.claimPaidYuan : null,
    estLostRevBefore: e.estLostRevBefore,
    estLostRevNow: row ? row.estLostRevYuan : null,
    dailyRevBefore: e.dailyRevBefore,
    dailyRevNow: row ? row.dailyRevYuan : null,
    totalYuan: e.totalYuan, day: e.day, dateTxt: _ch392aDate(e.day),
    dueTxt: _ch392aDate(dueDay), due: today >= dueDay,
    text: text,
  };
}
function _ch392aReview(st, rowById, today) {
  var P = _ch392aParams;
  var history = st ? st.entries.map(function (e) {
    return _ch392aEntryView(e, rowById, today);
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
      _ch392aMoney(recent.totalYuan) + '；再往前一个月办过' +
      earlier.count + '回，共花' + _ch392aMoney(earlier.totalYuan) +
      '。每回办时水电什么样子、来客约剩几成、还剩多少天、' +
      '损失与理赔多少，眼下各是多少，都在下面对照。'
    : '近一个月还没亲手给哪家店办临时发电供水或食材转存邻店' +
      (earlier.count
        ? '；再往前一个月办过' + earlier.count + '回，共花' +
          _ch392aMoney(earlier.totalYuan) + '。'
        : '；哪家店真断了水电，就亲手办一回，一个月后回看。');
  return { recent: recent, earlier: earlier, text: text, history: history };
}

/* ---------- 只读现状 ---------- */
function chain392aView(selId) {
  var P = _ch392aParams;
  var today = _ch392aDay();
  var cash = _ch392aCash();
  var st = _ch392aPeek();
  var book = _ch392aBook(today, st);
  var rowById = Object.create(null);
  book.rows.forEach(function (r) { rowById[r.id] = r; });
  var group = {
    cashYuan: cash,
    storeKnown: book.known,
    storeCount: book.storeCount, openCount: book.openCount,
    outageCount: book.outageCount, recentCount: book.recentCount,
    estLostTotal: book.estLostTotal,
    lostGuestsTotal: book.lostGuestsTotal,
    totalLossTotal: book.totalLossTotal,
    riskKnown: book.risk ? book.risk.known : false,
    companyProfit: _ch392aCompanyProfit(),
  };
  var want = selId != null && selId !== '' ? String(selId) : _ch392aSelId;
  var sel = want ? rowById[want] || null : null;
  if (!sel && want) {
    book.rows.forEach(function (r) { if (!sel && r.name === want) sel = r; });
  }
  if (!sel) sel = book.rows[0] || null;
  var missing = [];
  if (!book.storeCount) {
    missing.push('门店名单暂缺，哪家店停水停电先看不了，不编停电。');
  } else if (!book.outageCount) {
    missing.push('眼下没有正在停水停电的店，这串先摆水电正常的店，不编停电。');
  }
  if (cash == null) {
    missing.push('公司现金的账还没对上，干预要花多少、够不够付先看不了。');
  }
  if (sel && sel.missing.length) {
    missing.push(sel.name + '的' + sel.missing.join('、') +
      '暂缺，读到多少摆多少，不拿估算数充数。');
  }
  var review = _ch392aReview(st, rowById, today);
  var text;
  if (!book.rows.length) {
    text = '门店名单还没对上，停水停电这串先看不了，不编停电、不编损失。';
  } else {
    text = '门店名单上 ' + book.storeCount + ' 家店，正在停水停电的 ' +
      book.outageCount + ' 家、刚恢复水电的 ' + book.recentCount + ' 家' +
      (book.estLostTotal != null
        ? '，这几家一天合计约少卖 ' + _ch392aMoney(book.estLostTotal) +
          '（估算）' : '') +
      (book.totalLossTotal != null
        ? '，损失合计 ' + _ch392aMoney(book.totalLossTotal) : '') +
      '。眼下看的是' + sel.name + '（' + sel.phaseName + '）' +
      (sel.trafficPct != null && sel.phase === 'outage'
        ? '，来客大约只剩平时的 ' + sel.trafficPct + '%' : '') +
      (sel.estLostRevYuan != null && sel.estLostRevYuan > 0
        ? '，一天约少卖 ' + _ch392aMoney(sel.estLostRevYuan) + '（估算）' : '') +
      '。' + (cash == null ? '' : '公司现金眼下 ' + _ch392aMoney(cash) + '。');
  }
  return {
    known: book.rows.length > 0, day: today, dateTxt: _ch392aDate(today),
    cashYuan: cash, group: group,
    rows: book.rows.slice(0, P.topRows), allRows: book.rows,
    selId: sel ? sel.id : '', sel: sel,
    chain: sel ? _ch392aChain(sel, group) : [],
    steps: sel ? {
      generator: _ch392aStep(sel, 'generator', today, cash),
      transfer: _ch392aStep(sel, 'transfer', today, cash),
    } : null,
    history: review.history, review: review,
    missing: missing, text: text,
  };
}

/* ---------- 大额核对（与其它部门同一道门） ---------- */
function _ch392aGate(fee, opts, what) {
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
      _ch392aMoney(fee) + '，没确认之前一分钱不动。',
  };
}
function _ch392aGateRollback(opts) {
  try {
    if (typeof governanceMajorGateRollback === 'function') {
      governanceMajorGateRollback(opts);
    }
  } catch (e) {}
}
function _ch392aGateCommit(opts) {
  try {
    if (typeof governanceMajorGateCommit === 'function') {
      governanceMajorGateCommit(opts);
    }
  } catch (e) {}
}
/* 公司现金一处出口：临时发电供水与食材转存邻店的办事
 * 费只从这里走，misc 科目、挂这家店编号。付不出去整
 * 笔不动。 */
function _ch392aPayCompany(total, why, storeId) {
  try {
    return !!(typeof GAME !== 'undefined' && GAME.mut && GAME.mut.money &&
      typeof GAME.mut.money.spend === 'function' &&
      GAME.mut.money.spend(total, why,
        { acct: 'misc', bizRef: { type: 'chain392a', id: storeId },
          memo: why }));
  } catch (e) { return false; }
}
/* 付了钱记录却没留住时的退回出口：照原金额退回公司现
 * 金、摘要写清退回与单号，不冒充干预凭证；退不回去
 * 就明说，不装没事。 */
function _ch392aRefundCompany(total, docNo, bizId) {
  try {
    var why = '办事费退回（单号 ' + docNo + '）';
    return !!(typeof GAME !== 'undefined' && GAME.mut && GAME.mut.money &&
      typeof GAME.mut.money.earn === 'function' &&
      GAME.mut.money.earn(total, why,
        { acct: 'misc', bizRef: { type: 'chain392a', id: bizId },
          memo: why }));
  } catch (e) { return false; }
}
/* 付钱后验记录存活：照白名单再收一遍后这张单还在，
 * 才算真办成；不在就是快照越界被清洗丢掉，须退钱。 */
function _ch392aRecordAlive(docNo) {
  var st = _ch392aPeek();
  return !!(st && Array.isArray(st.entries) &&
    st.entries.some(function (e) { return e.docNo === docNo; }));
}

/* ---------- 亲手干预：临时发电供水 / 食材转存邻店（两步确认） ---------- */
function chain392aHelp(storeId, kindName, confirmed, opts) {
  opts = (opts && typeof opts === 'object' && !Array.isArray(opts)) ? opts : {};
  var kind = _ch392aKindId(kindName);
  if (!kind) {
    return _ch392aReject('kind',
      '没认出办哪一件，先选临时发电供水还是食材转存邻店再办，钱一分没动。');
  }
  var view0 = chain392aView(storeId);
  var row0 = view0.sel;
  if (!row0 || (String(row0.id) !== String(storeId) &&
      row0.name !== String(storeId))) {
    return _ch392aReject('store',
      '门店名单上没认出这家店，先选一家再办，钱一分没动。');
  }
  var today = _ch392aDay();
  var view = view0;
  var row = row0;
  var step = view.steps ? view.steps[kind] : null;
  if (!step || !step.can) {
    return _ch392aReject('help',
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
    _ch392aConfirm = confirmKey421;
    _ch392aSelId = row.id;
    return _ch392aReject('confirm',
      '真要给' + row.name + '办' + step.kindName + '吗？' +
      (row.incidentDay != null
        ? _ch392aDate(row.incidentDay) + '停水停电，' : '停水停电，') +
      (row.untilDay != null
        ? '预计' + _ch392aDate(row.untilDay) + '恢复、还剩 ' +
          row.remainDays + ' 天，' : '恢复日子暂缺，') +
      (row.trafficPct != null
        ? '来客大约只剩平时的 ' + row.trafficPct + '%，'
        : '来客还剩几成暂缺，') +
      (row.totalLossYuan != null
        ? '这一回损失一共 ' + _ch392aMoney(row.totalLossYuan) + '，'
        : '损失暂缺，') +
      '，平常日营收约 ' + _ch392aMoney(row.basisRevYuan) +
      (row.estLostRevYuan != null && row.estLostRevYuan > 0
        ? '，一天约少卖 ' + _ch392aMoney(row.estLostRevYuan) + '（估算）' : '') +
      '。' + (kind === 'generator'
        ? '租发电机、拉临时水电、保冷柜与灶台先转起来，办事底钱 '
        : '冷柜里的食材连夜转到邻近门店冷藏、恢复了再取回来，办事底钱 ') +
      _ch392aMoney(step.baseYuan) + '、跑动花费 ' +
      _ch392aMoney(step.subYuan) + '，一共 ' +
      _ch392aMoney(step.totalYuan) +
      '，钱从公司现金出。这一笔只记你亲手办过这件事和当时断水断电的样子，' +
      '不改恢复日子、不替物业抢修、不改出事账与理赔单，真卖多少仍走门店那条路，' +
      '同一笔钱不算两遍。一个月后回看当时与眼下对照。' +
      '想好了再确认，什么都还没变。',
      { needConfirm: true, storeId: row.id, kind: kind,
        phase: row.phase, trafficPct: row.trafficPct,
        lostPct: row.lostPct,
        remainDays: row.remainDays, totalLossYuan: row.totalLossYuan,
        dailyRevYuan: row.dailyRevYuan, basisRevYuan: row.basisRevYuan,
        estLostRevYuan: row.estLostRevYuan,
        totalYuan: step.totalYuan });
  }
  var askedKey = kind + ':' + row.id + ':';
  if (_ch392aConfirm.indexOf(askedKey) === 0 &&
      _ch392aConfirm !== confirmKey421) {
    var askedYuan = +String(_ch392aConfirm).split(':')[2];
    _ch392aConfirm = confirmKey421;
    _ch392aSelId = row.id;
    return _ch392aReject('confirm',
      '这一回和刚才问你时对不上了：刚才一共 ' +
      _ch392aMoney(askedYuan) + '，眼下一共 ' +
      _ch392aMoney(step.totalYuan) +
      '，钱一分没动。照眼下再确认一遍，确认了才办。',
      { needConfirm: true, storeId: row.id, kind: kind,
        askedYuan: askedYuan, totalYuan: step.totalYuan });
  }
  var gateOpts = {
    confirm: true, founderConfirmed: opts.founderConfirmed === true,
  };
  var gate = _ch392aGate(step.totalYuan, gateOpts, '这一回干预');
  if (gate) { _ch392aMsg = gate.msg; return gate; }
  /* 确认了才落键；办不成把新格收走，整笔零副作用 */
  var hadKey = _ch392aHasState();
  var st = _ch392aEnsure();
  var undoKey = function () {
    if (!hadKey) {
      try { delete GAME.state.cross.chain392a; } catch (e) {}
    }
  };
  if (!st) {
    _ch392aGateRollback(gateOpts);
    return _ch392aReject('state', '眼下记不下这一笔，过会儿再试，钱一分没动。');
  }
  /* 动手前再对一遍水电、来客比例与日营收，对不上整笔不动 */
  var fresh = chain392aView(row.id);
  var freshRow = fresh.sel;
  var freshStep = fresh.steps ? fresh.steps[kind] : null;
  if (!freshRow || String(freshRow.id) !== String(row.id) ||
      !freshStep || !freshStep.can ||
      JSON.stringify(freshRow) !== JSON.stringify(row) ||
      fresh.cashYuan !== view.cashYuan ||
      freshRow.phase !== row.phase ||
      freshRow.trafficFactor !== row.trafficFactor ||
      freshRow.lostPct !== row.lostPct ||
      freshRow.incidentId !== row.incidentId ||
      freshRow.remainDays !== row.remainDays ||
      freshRow.untilDay !== row.untilDay ||
      freshRow.totalLossYuan !== row.totalLossYuan ||
      freshRow.dailyRevYuan !== row.dailyRevYuan ||
      freshRow.basisRevYuan !== row.basisRevYuan ||
      freshRow.estLostRevYuan !== row.estLostRevYuan ||
      freshStep.totalYuan !== step.totalYuan) {
    undoKey();
    _ch392aGateRollback(gateOpts);
    return _ch392aReject('help',
      row.name + '眼下的账和刚才对不上，先不办，钱一分没动。',
      { storeId: row.id, kind: kind });
  }
  row = freshRow;
  step = freshStep;
  st = _ch392aPeek() || st;
  var seq = _ch392aNextSeq(st);
  var docNo = _ch392aDocPrefix[kind] + '-' + _ch392aYmd(today) + '-' +
    String(seq).padStart(3, '0');
  var basis = row.name +
    (row.incidentDay != null
      ? _ch392aDate(row.incidentDay) + '停水停电，' : '停水停电，') +
    (row.untilDay != null
      ? '预计' + _ch392aDate(row.untilDay) + '恢复、还剩 ' +
        row.remainDays + ' 天，' : '恢复日子暂缺，') +
    (row.trafficPct != null
      ? '来客大约只剩平时的 ' + row.trafficPct + '%，'
      : '来客还剩几成暂缺，') +
    (row.totalLossYuan != null
      ? '损失一共 ' + _ch392aMoney(row.totalLossYuan) + '，'
      : '损失暂缺，') +
    '，平常日营收约 ' + _ch392aMoney(row.basisRevYuan) +
    (row.estLostRevYuan != null && row.estLostRevYuan > 0
      ? '，一天约少卖 ' + _ch392aMoney(row.estLostRevYuan) + '（估算）' : '') +
    '；亲手办' + step.kindName + '，底钱 ' +
    _ch392aMoney(step.baseYuan) + '、跑动花费 ' +
    _ch392aMoney(step.subYuan) +
    '，钱从公司现金出，不改恢复日子，真卖多少仍走门店那条路。';
  var why = step.kindName + ' ' + row.name +
    ' 来客约剩' + (row.trafficPct == null ? '暂缺' : row.trafficPct + '%') +
    ' 还剩' + (row.remainDays == null ? '暂缺' : row.remainDays + '天') +
    '（单号 ' + docNo + '）';
  if (!_ch392aPayCompany(step.totalYuan, why, row.rawId)) {
    undoKey();
    _ch392aGateRollback(gateOpts);
    return _ch392aReject('settle',
      '这一回的钱没能付出去，干预没办成，钱一分没动，稍后再试。',
      { storeId: row.id, kind: kind });
  }
  st.seq = Math.max(Math.min(st.seq || 0, 999999999), seq);
  var snapTotalLoss = row.totalLossYuan;
  if (row.propertyLossYuan != null &&
      row.interruptionLossYuan != null && snapTotalLoss != null &&
      row.propertyLossYuan + row.interruptionLossYuan !== snapTotalLoss) {
    snapTotalLoss = null;
  }
  var snapPaidLoss = snapTotalLoss != null &&
    row.paidLossYuan > snapTotalLoss ? null : row.paidLossYuan;
  var snapArrears = snapTotalLoss != null &&
    row.arrearsLeftYuan > snapTotalLoss ? null : row.arrearsLeftYuan;
  var snapClaimPaid = row.claimPaidYuan != null &&
    row.claimPaidYuan <= 200000000 ? row.claimPaidYuan : null;
  var snapClaimPending = row.claimPendingYuan != null &&
    row.claimPendingYuan <= 200000000 &&
    row.claimPendingCount != null && row.claimPendingCount <= 100
    ? row.claimPendingYuan : null;
  var snapClaimPendingCount = snapClaimPending == null
    ? null : row.claimPendingCount;
  st.entries.unshift({
    id: 'chain392a-' + seq, docNo: docNo, kind: kind,
    kindName: step.kindName,
    storeId: row.id, storeName: row.name,
    phaseBefore: row.phase,
    trafficFactorBefore: row.trafficFactor,
    trafficPctBefore: row.trafficPct,
    lostPctBefore: row.lostPct,
    incidentIdBefore: row.incidentId,
    incidentDayBefore: row.incidentDay,
    untilDayBefore: row.untilDay,
    affectedDaysBefore: row.affectedDays,
    remainDaysBefore: row.remainDays,
    propertyLossBefore: row.propertyLossYuan,
    interruptionLossBefore: row.interruptionLossYuan,
    totalLossBefore: snapTotalLoss,
    paidLossBefore: snapPaidLoss,
    arrearsLeftBefore: snapArrears,
    claimPaidBefore: snapClaimPaid,
    claimPendingBefore: snapClaimPending,
    claimPendingCountBefore: snapClaimPendingCount,
    dailyOrdersBefore: row.dailyOrders,
    lostGuestsDayBefore: row.lostGuestsDay,
    estLostRevBefore: row.estLostRevYuan,
    dailyRevBefore: row.dailyRevYuan, basisRevBefore: row.basisRevYuan,
    storeRatingBefore: row.storeRating, healthBefore: row.health,
    basisYuan: row.basisRevYuan,
    baseYuan: step.baseYuan, subYuan: step.subYuan,
    totalYuan: step.totalYuan,
    day: today, basis: basis, seqNo: seq, verified: true,
  });
  _ch392aPeek(); /* 照白名单再收一遍，次数与日子现算 */
  if (!_ch392aRecordAlive(docNo)) {
    var refunded = _ch392aRefundCompany(step.totalYuan, docNo, row.rawId);
    _ch392aGateRollback(gateOpts);
    undoKey();
    _ch392aConfirm = '';
    return _ch392aReject('settle',
      refunded
        ? '这一回的账没能记稳，办事费已退回公司现金，先不办，稍后再试。'
        : '这一回的账没能记稳，办事费退回也失败了，先别重复办，核对公司现金流水（单号 ' + docNo + '）再说。',
      { storeId: row.id, kind: kind });
  }
  _ch392aGateCommit(gateOpts);
  _ch392aConfirm = '';
  _ch392aSelId = row.id;
  try {
    if (typeof feedAdd === 'function') {
      feedAdd('运营管理中心', '门店运营',
        '亲手给' + row.name + '办了' + step.kindName + '，花了 ' +
        _ch392aMoney(step.totalYuan) + '（单号 ' + docNo +
        '）；当时' +
        (row.trafficPct != null
          ? '来客大约只剩平时的 ' + row.trafficPct + '%' : '正在停水停电') +
        '，一个月后回看对照。',
        '经营');
    }
  } catch (e) {}
  _ch392aMsg = '✓ ' + _ch392aDate(today) + '，给' + row.name +
    '办了' + step.kindName + '（单号 ' + docNo + '），花了 ' +
    _ch392aMoney(step.totalYuan) + '（底钱 ' +
    _ch392aMoney(step.baseYuan) + '、跑动花费 ' +
    _ch392aMoney(step.subYuan) + '）；当时' +
    (row.trafficPct != null
      ? '来客大约只剩平时的 ' + row.trafficPct + '%' : '正在停水停电') + '，' +
    _ch392aDate(today + _ch392aParams.coolDays) +
    '回看当时与眼下对照。同一家店隔三十天再办下一回。';
  return {
    ok: true, docNo: docNo, kind: kind, kindName: step.kindName,
    storeId: row.id, storeName: row.name,
    phaseBefore: row.phase, lostPctBefore: row.lostPct,
    trafficFactorBefore: row.trafficFactor,
    trafficPctBefore: row.trafficPct,
    remainDaysBefore: row.remainDays, totalLossBefore: row.totalLossYuan,
    estLostRevBefore: row.estLostRevYuan,
    dailyRevBefore: row.dailyRevYuan,
    baseYuan: step.baseYuan, subYuan: step.subYuan,
    totalYuan: step.totalYuan,
    dateTxt: _ch392aDate(today), basis: basis, msg: _ch392aMsg,
  };
}
/* 统一动作入口：卡片按钮与别处调用都走这里 */
function chain392aAct(act, arg, confirmed) {
  var kind = _ch392aKindId(act);
  if (kind) {
    var storeId = arg && typeof arg === 'object' ? arg.storeId : arg;
    return chain392aHelp(storeId, kind, confirmed === true,
      { founderConfirmed: confirmed === true });
  }
  return { ok: false, reason: 'act', msg: '这件事先不做，停水停电这串慢慢看。' };
}

/* ---------- 卡片：停水停电怎么传到账上（只看不落键） ---------- */
function _ch392aBtnStyle(disabled, active) {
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
function _ch392aHeadStyle() {
  return 'margin-top:10px;font-weight:700;color:#E8C87E;overflow-wrap:anywhere';
}
function _ch392aSubStyle() {
  return 'opacity:.82;font-size:12px;color:#D8E2DC;overflow-wrap:anywhere';
}
function _ch392aRowHtml(label, amountTxt, note) {
  return '<div style="box-sizing:border-box;display:flex;flex-wrap:wrap;' +
    'justify-content:space-between;gap:4px 12px;min-width:0;' +
    'padding:4px 0;border-top:1px solid rgba(216,178,106,.28)">' +
    '<span style="flex:1 1 160px;min-width:0;overflow-wrap:anywhere">' +
    _ch392aEsc(label) +
    (note ? ' <span style="' + _ch392aSubStyle() + '">' +
      _ch392aEsc(note) + '</span>' : '') +
    '</span><span style="flex:0 1 auto;min-width:0;text-align:right;' +
    'font-weight:700;overflow-wrap:anywhere;color:#E8C87E">' +
    _ch392aEsc(amountTxt) + '</span></div>';
}
function chain392aCardHTML() {
  var view = chain392aView();
  var html = '<div class="chain392a-card" style="' +
    'box-sizing:border-box;min-width:0;overflow-wrap:anywhere;' +
    'background:linear-gradient(165deg,rgba(20,36,44,.92),' +
    'rgba(24,42,50,.88) 58%,rgba(18,32,40,.92));' +
    'backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);' +
    'border:1px solid rgba(216,178,106,.45);' +
    'border-left:4px solid #C99A3C;border-radius:16px;' +
    'padding:12px;color:#F3EAD8">';
  html += '<div style="' + _ch392aSubStyle() + '">' +
    '总部运营把停水停电这串摆开看：哪天断的、预计哪天恢复、还剩多少天、' +
    '来客大约只剩平常几成、一天约少来多少客少卖多少、' +
    '损失与理赔走到哪、传到门店与公司账上多少；' +
    '哪家店正在断水断电，就亲手办临时发电供水、或食材转存邻店。' +
    '</div>';
  if (_ch392aMsg) {
    html += '<div role="status" style="margin:6px 0;overflow-wrap:anywhere">' +
      _ch392aEsc(_ch392aMsg) + '</div>';
  }
  html += '<div style="margin:6px 0;overflow-wrap:anywhere">' +
    _ch392aEsc(view.text) + '</div>';
  html += '<div style="' + _ch392aHeadStyle() + '">▲ 哪家店正在停水停电</div>';
  if (!view.rows.length) {
    html += '<div style="' + _ch392aSubStyle() + ';padding:2px 0">' +
      '门店名单暂缺，排行先空着，不编哪家停水停电。' + '</div>';
  }
  var rowsShown = (_ch392aShowAll && view.allRows) ? view.allRows : view.rows;
  if (view.allRows && view.allRows.length > view.rows.length) {
    html += '<div style="' + _ch392aSubStyle() + ';padding:2px 0">' +
      (_ch392aShowAll
        ? '门店名单上一共 ' + view.allRows.length + ' 家店，全摆出来了。'
        : '先摆最要紧的 ' + view.rows.length + ' 家店，还有 ' +
          (view.allRows.length - view.rows.length) +
          ' 家店没摆出来。') + '</div>';
    html += '<button type="button" data-ch392a-act="more" style="' +
      _ch392aBtnStyle(false, _ch392aShowAll) + '">' +
      (_ch392aShowAll ? '收起，只看最要紧的 ' + view.rows.length + ' 家店'
        : '展开全部 ' + view.allRows.length + ' 家店，挨个都能选') +
      '</button>';
  }
  rowsShown.forEach(function (r) {
    var active = r.id === view.selId;
    html += '<div style="box-sizing:border-box;min-width:0;padding:5px 0;' +
      'border-top:1px solid rgba(216,178,106,.28)">';
    html += _ch392aRowHtml(
      (r.eligible ? '▲ ' : '● ') + r.name,
      r.phaseName + (r.trafficPct != null && r.phase === 'outage'
        ? ' · 来客约剩 ' + r.trafficPct + '%' : ''),
      [[[r.city, r.zone].filter(Boolean).join(' · '),
        r.mgr ? '店长' + r.mgr : '',
        r.remainDays != null ? '还剩 ' + r.remainDays + ' 天' : '',
        r.totalLossYuan != null
          ? '损失一共 ' + _ch392aMoney(r.totalLossYuan) : '',
        r.estLostRevYuan != null && r.estLostRevYuan > 0
          ? '一天约少卖 ' + _ch392aMoney(r.estLostRevYuan) : '']
        .filter(Boolean).join('，'),
       r.lastDay ? '上回' + r.lastTxt + '办过' +
         (r.nextTxt ? '，' + r.nextTxt + '之后再办' : '') : '',
      ].filter(Boolean).join('；'));
    html += '<button type="button" data-ch392a-act="sel|' +
      _ch392aEsc(encodeURIComponent(r.id)) +
      '" aria-pressed="' + (active ? 'true' : 'false') + '" style="' +
      _ch392aBtnStyle(false, active) + '">' +
      (active ? '● 正在看这家' : '◆ 看这家') + ' · ' +
      _ch392aEsc(r.name) + '</button>';
    html += '</div>';
  });
  if (view.sel) {
    html += '<div style="' + _ch392aHeadStyle() + '">☰ ' +
      _ch392aEsc(view.sel.name) + '这一串</div>';
    view.chain.forEach(function (s) {
      html += _ch392aRowHtml(s.label, s.value, '');
      html += '<div style="' + _ch392aSubStyle() + ';padding:2px 0">' +
        _ch392aEsc(s.text) + '</div>';
    });
  }
  view.missing.forEach(function (m) {
    html += '<div style="' + _ch392aSubStyle() + ';padding:2px 0">' +
      _ch392aEsc(m) + '</div>';
  });
  if (view.sel && view.steps) {
    var sel = view.sel;
    html += '<div style="' + _ch392aHeadStyle() + '">¥ 亲手干预 · ' +
      _ch392aEsc(sel.name) + '</div>';
    html += '<div style="margin:4px 0;overflow-wrap:anywhere">' +
      '钱从公司现金出、记在这家店名下；这一笔只记干预本身与当时断水断电的样子，' +
      '不改恢复日子、不改出事账与理赔单，一个月后回看当时与眼下对照。' +
      '</div>';
    _ch392aKinds.forEach(function (kind) {
      var step = view.steps[kind];
      var confirming = _ch392aConfirm.indexOf(kind + ':' + sel.id + ':') === 0;
      html += '<div style="display:flex;flex-wrap:wrap;min-width:0">';
      if (confirming) {
        html += '<span style="flex:1 1 220px;min-width:0;margin:4px 0;' +
          'overflow-wrap:anywhere">真要给' + _ch392aEsc(sel.name) +
          '办' + step.kindName + '吗？一共 ' + _ch392aMoney(step.totalYuan) +
          '，钱从公司现金出。</span>';
        html += '<button type="button" data-ch392a-act="yes|' + kind + '|' +
          _ch392aEsc(encodeURIComponent(sel.id)) + '" style="' +
          _ch392aBtnStyle(false, true) + '">¥ 就这样办</button>';
        html += '<button type="button" data-ch392a-act="no" style="' +
          _ch392aBtnStyle(false, false) + '">✦ 再想想</button>';
      } else {
        html += '<button type="button" data-ch392a-act="ask|' + kind + '|' +
          _ch392aEsc(encodeURIComponent(sel.id)) + '"' +
          (step.can ? '' : ' disabled') + ' style="' +
          _ch392aBtnStyle(!step.can, false) + '">¥ ' + step.kindName +
          ' · ' + _ch392aMoney(step.totalYuan) + '</button>';
      }
      html += '</div>';
      html += '<div style="' + _ch392aSubStyle() + ';padding:2px 0">' +
        step.kindName + '，底钱 ' +
        _ch392aMoney(step.baseYuan) + '、跑动花费 ' +
        _ch392aMoney(step.subYuan) + '；' +
        _ch392aEsc(step.why) + '。</div>';
    });
  }
  html += '<div style="' + _ch392aHeadStyle() + '">☰ 一个月回看</div>';
  html += '<div style="margin:4px 0;overflow-wrap:anywhere">' +
    _ch392aEsc(view.review.text) + '</div>';
  if (view.history.length > 6) {
    html += '<div style="' + _ch392aSubStyle() + ';padding:2px 0">' +
      '流水一共 ' + view.history.length + ' 笔，先摆最近 6 笔，还有 ' +
      (view.history.length - 6) + ' 笔更早的没摆出来。</div>';
  }
  view.history.slice(0, 6).forEach(function (e) {
    html += '<div style="' + _ch392aSubStyle() + ';padding:2px 0">' +
      _ch392aEsc(e.text) + '</div>';
  });
  html += '</div>';
  return html;
}
function chain392aBind(root, rerender) {
  if (!root || !root.querySelectorAll) return;
  var done = function (m) {
    _ch392aMsg = m || '';
    if (typeof rerender === 'function') rerender();
    else if (root) { root.innerHTML = chain392aCardHTML(); chain392aBind(root); }
  };
  root.querySelectorAll('[data-ch392a-act]').forEach(function (b) {
    if (b._ch392aBound) return; /* 同一按钮绑两次会点一次办两遍 */
    b._ch392aBound = true;
    b.addEventListener('click', function () {
      var act = String(b.getAttribute('data-ch392a-act') || '');
      var parts = act.split('|');
      var r = null;
      var decode = function (v) {
        try { return decodeURIComponent(v || ''); } catch (e) { return v || ''; }
      };
      if (act === 'more') {
        _ch392aShowAll = !_ch392aShowAll;
        done('');
        return;
      } else if (parts[0] === 'sel') {
        _ch392aSelId = decode(parts[1]);
        _ch392aConfirm = '';
        done('');
        return;
      } else if (parts[0] === 'ask') {
        r = chain392aHelp(decode(parts[2]), parts[1]);
        if (!r || !r.needConfirm) _ch392aConfirm = '';
      } else if (parts[0] === 'yes') {
        r = chain392aHelp(decode(parts[2]), parts[1], true,
          { founderConfirmed: true });
        if (!r || !r.needConfirm) _ch392aConfirm = '';
      } else if (act === 'no') {
        _ch392aConfirm = '';
        done('先不办，钱还留在公司现金里，这家店照原样等水电恢复。');
        return;
      }
      done(r && r.msg);
    });
  });
}
/* 总部总览挂载：整张卡摆到眼前，办完事重画。 */
function chain392aMount(el, rerender) {
  if (!el || typeof document === 'undefined' || !document.createElement) return false;
  var card = document.createElement('div');
  card.className = 'miniCard glass';
  card.style.marginBottom = '12px';
  card.innerHTML = '<h4>停水停电怎么传到账上</h4><div id="chain392aCardBox"></div>';
  el.appendChild(card);
  var box = card.querySelector ? card.querySelector('#chain392aCardBox') : null;
  if (!box) return false;
  var draw = function () {
    box.innerHTML = chain392aCardHTML();
    chain392aBind(box, typeof rerender === 'function' ? rerender : draw);
  };
  draw();
  return true;
}
/* ================= 停水停电怎么传到账上结束 v3.92 ================= */
