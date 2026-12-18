/* ================= 外卖差评怎么传到账上（sandbox/chain390a.js）v3.90 =================
 * 五链新一条（夜市、水电、装修、团餐、新菜、加盟、
 * 设备、商圈、人走、抽检、账期、复购、涨价、抽佣、
 * 房租、分流、人手、信用、配送、菜品均已做，外卖差
 * 评未做过完整链）：把一家店外卖差评一路摆到账上——
 * 近七天差评几条、待处理几条、客人为什么不满意，平
 * 台评分与排位被拖到什么地步，照眼下排位约少来多少
 * 单、少卖多少，待处理那几单若整单退约要退多少、安
 * 抚客人要花多少，传到门店与集团现金多少，逐条回访
 * 安抚与出餐打包整改两头现金摆哪头，客人、平台、店
 * 长、总部运营四方谁连着谁，一张卡看清；老板亲手选
 * 一件办，钱真从公司现金出、留单号凭证；一个月后回
 * 看当时与眼下对照。
 *   ① 链条只读现账守卫：门店名单只窥视门店原格（店
 *      名、城市、商圈、业态、店长、状态、评分、店况、
 *      昨日营收与单量）；外卖只窥视平台那本账的原格
 *      ——各家线上店的评分、排位读数、履约分与近七天
 *      单子里的差评、超时，差评留档里的条数、原因、
 *      单子金额与待处理，平台单的净应收。绝不调会补
 *      种子、会清洗的入口，只看不落键、也不替平台账
 *      落键。约少来多少单照近七天单量与排位读数折
 *      算、约少卖照平台单客单折算，明说估算、不另加
 *      不另扣现金——真卖多少由门店与平台那本账自己
 *      记，排位涨落也已在外卖单量那条路算过，不重复
 *      算。待处理差评若整单退约退多少照留档金额加
 *      总，明说这是上限、真退多少走平台与配送那条
 *      路。公司本月利润守卫读成本那张卡。哪一环读不
 *      到明说暂缺，不编差评、不编评分、不编单量。
 *   ② 亲手干预两件，选一件办：差评逐条回访安抚（店
 *      长带人逐条回访不满意的客人、把问题问清记下、
 *      该安抚的安抚，办事底钱加照日营收算的跑动花
 *      费，封顶），或出餐打包整改一轮（后厨与打包台
 *      一起整改出餐时长、封签与漏放错放，底钱加照日
 *      营收算的花费，封顶）。先问一句、确认了才真
 *      办。钱只从公司现金一处出（misc 科目、挂这家店
 *      编号），单号凭证留一笔。这一笔只记干预本身与
 *      办时快照：当时差评与待处理条数、评分、排位读
 *      数、近七天单量、约少来单量与约少卖、待退上限、
 *      日营收，往后回看与眼下对照。不改差评、不改评
 *      分与排位、不替客人退款（回差评、申诉、退款仍
 *      走平台那页），同一笔钱不在两处算；不保证评分
 *      就涨回来，没被选中的店一分一毫不动。差评不多、
 *      没开门的店不花这笔钱，日常招呼就够。
 *   ③ 防重复花钱：同一家店隔三十天再办下一回（两件
 *      合算冷却）。平台账、日营收暂缺、差评不多、现
 *      金不够，整笔不动并明说为什么。大额另过既有重
 *      大事项核对，没确认之前一分钱不动。
 *   ④ 一个月回看只读现账：每笔记录办时各环读数对眼
 *      下同一家店各环读数，满没满一个月、哪天回看摆
 *      明；近一个月与再往前一个月办过几回、共花多少
 *      对照。只看变化、不把变化都算到这一笔头上。不
 *      另记一份账。
 * 状态挂 GAME.state.cross.chain390a（随全量克隆进存
 * 档，格式仍为 1），懒种子：只看卡、看链条、选店都
 * 不落键，第一次真确认干预才落键；旧档没有这一格照
 * 常打开，开局零变化。读档清洗只认白名单字段：记录
 * 须种类对、店编号与店名样子对、办时确是差评压着或
 * 差评成串且与当时差评条数、待处理条数、评分对得
 * 上、约少来单量与约少卖和办事花费照规矩重算对平、
 * 单号样子对且单号里的日子与记录日子对得上、日子不
 * 在往后，重复单号只留一笔；先按日子新旧排好再留最
 * 近六十笔，公司流水里对得上凭证的先留，假记录挤不
 * 掉真记录；同一家店挨得比三十天还近的后到记录不
 * 留；每家店上回日子与次数一律由留下的记录现算，单
 * 独塞进来的假日子不算数、堵不了真干预。文案只写游
 * 戏世界里的事，日期一律年月日，按钮不小于 44px、
 * 带字带形，深玻璃面板浮在城市之上；行与按钮都能折
 * 行、不写死不换行，窄处也不重叠不裁切。
 * 集成（集成组）：
 *   - 拼版清单加本文件一块，并同步 twin 仓库 sandbox/
 *     镜像再拼版；排在 chain388b.js 之后（门店名单、
 *     平台账、成本那张卡都守卫读取，未拼入也不报错：
 *     读不到明说暂缺，干预会被婉拒、零副作用）。区块
 *     头尾标记见文件首尾两行；加块时同步把前一区块的
 *     end 改成本文件区块头，本文件区块 end 写后一区
 *     块头；
 *   - 挂载：总部总览加独立容器 chain390aBox，再
 *     chain390aMount(容器) 一行（第二个参数可给整页
 *     重画回调，不给则卡内自重画）；或
 *     chain390aCardHTML() 摆卡 + chain390aBind(root,
 *     rerender) 绑按钮；
 *   - 读档后调 chain390aRestore(存档里的
 *     cross.chain390a，旧档传 undefined 清残留），与
 *     chain388aRestore 同处调用；save.js 照同法登记：
 *     深裁豁免表加 chain390a: 1，恢复处加一行
 *     chain390a（函数不在场时走 _saveForceSubkey 兜
 *     底）。只读看现状调 chain390aView()（可传店编号
 *     或店名选一家）。动作入口：chain390aHelp(店编号,
 *     'reply'|'rectify') 先问一句、chain390aHelp(店编
 *     号, 种类, true) 确认真办，或统一走
 *     chain390aAct('reply'|'rectify', 店编号, confirmed)。
 * 函数名查重：chain390a / _ch390a 前缀在 sandbox 内无
 * 重名（2026-12-18 grep 核过，node_modules 除外）。 */
var _ch390aParams = {
  coolDays: 30,           /* 同一家店隔这么久再办下一回 */
  windowDays: 30,         /* 回看对照：近一个月对再往前一个月 */
  entryCap: 60,           /* 干预记录留最近这么多笔 */
  reply: { baseYuan: 1000, revPct: 6, capYuan: 5000 },
  rectify: { baseYuan: 1600, revPct: 10, capYuan: 7000 },
  topRows: 8,             /* 卡上先摆最要紧的这么多家 */
};
var _ch390aKinds = ['reply', 'rectify'];
var _ch390aKindNames = { reply: '差评逐条回访安抚', rectify: '出餐打包整改一轮' };
var _ch390aDocPrefix = { reply: 'HF', rectify: 'ZG' };
var _ch390aPhaseNames = { heavy: '差评成串', bad: '差评压着',
  calm: '差评不多', closed: '没开门', missing: '外卖账暂缺' };
var _ch390aSelId = '';    /* 卡上点选的店，只存页面变量 */
var _ch390aMsg = '';
var _ch390aConfirm = '';  /* 先问一句时记下种类与店，只记在眼前 */
var _ch390aShowAll = false; /* 排行展开全部店，只存页面变量 */

/* ---------- 小工具 ---------- */
function _ch390aEsc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
  });
}
function _ch390aNum(v, lo, hi, dft) {
  var n = +v;
  if (!isFinite(n)) return dft;
  return Math.max(lo, Math.min(hi, n));
}
function _ch390aRound1(n) { return Math.round((+n || 0) * 10) / 10; }
function _ch390aRound2(n) { return Math.round((+n || 0) * 100) / 100; }
function _ch390aDay() {
  try {
    var d = +GAME.state.time.day;
    if (isFinite(d) && d >= 1 && d <= 100000) return Math.floor(d);
  } catch (e) {}
  try { return (typeof gDay !== 'undefined' && isFinite(+gDay)) ? Math.floor(+gDay) : 214; }
  catch (e) { return 214; }
}
/* 日历锚点：第 1 天 = 2026年5月4日（store.js 唯一来源） */
function _ch390aDate(day) {
  try { if (typeof fmtDate === 'function') return fmtDate(day); } catch (e) {}
  var dt = new Date(2026, 4, 4 + (Math.floor(day) - 1));
  return dt.getFullYear() + '年' + (dt.getMonth() + 1) + '月' + dt.getDate() + '日';
}
function _ch390aYmd(day) {
  var dt = new Date(2026, 4, 4 + (Math.floor(day) - 1));
  try { if (typeof gameDate === 'function') dt = gameDate(day); } catch (e) {}
  return dt.getFullYear() + String(dt.getMonth() + 1).padStart(2, '0') +
    String(dt.getDate()).padStart(2, '0');
}
function _ch390aMoney(yuan) {
  var n = Math.round(+yuan || 0);
  return (n < 0 ? '-¥' : '¥') + Math.abs(n).toLocaleString('zh-CN');
}
function _ch390aState() {
  try {
    return (typeof GAME !== 'undefined' && GAME && GAME.state &&
      typeof GAME.state === 'object') ? GAME.state : null;
  } catch (e) { return null; }
}
function _ch390aIsObj(v) { return !!v && typeof v === 'object' && !Array.isArray(v); }
/* 账上读到的数：是有限数才认，读不到返回 null（暂缺，不编） */
function _ch390aReadNum(v, lo, hi) {
  if (typeof v !== 'number' || !isFinite(v)) return null;
  if (v < lo || v > hi) return null;
  return v;
}
function _ch390aCash() {
  var st = _ch390aState();
  var c = st && st.money ? st.money.cash : null;
  return (typeof c === 'number' && isFinite(c)) ? c : null;
}
function _ch390aReject(reason, msg, extra) {
  var r = { ok: false, reason: reason, msg: msg };
  if (extra) Object.keys(extra).forEach(function (k) { r[k] = extra[k]; });
  _ch390aMsg = msg;
  return r;
}
function _ch390aKindId(v) {
  if (_ch390aKinds.indexOf(v) >= 0) return v;
  var hit = null;
  _ch390aKinds.forEach(function (k) {
    if (_ch390aKindNames[k] === v) hit = k;
  });
  return hit;
}
function _ch390aBadId(id) {
  return id == null || String(id) === '' || String(id) === '__proto__' ||
    String(id) === 'constructor' || String(id) === 'prototype' ||
    !/^[\w-]{1,64}$/.test(String(id));
}
/* 办事花费：底钱加照日营收算的跑动花费，封顶；清洗
 * 时照同一规矩重算对平。 */
function _ch390aCost(kind, dailyRevYuan) {
  var kp = _ch390aParams[kind];
  var basis = Math.max(0, Math.round(+dailyRevYuan || 0));
  var sub = Math.round(basis * kp.revPct / 100 / 100) * 100;
  var total = Math.min(kp.capYuan, kp.baseYuan + sub);
  return { baseYuan: kp.baseYuan, subYuan: total - kp.baseYuan,
    totalYuan: total };
}
/* 差评压到什么地步：近七天差评、待处理条数、平台评
 * 分三样一起看；清洗时照同一规矩对平。 */
function _ch390aPhaseOf(bad7, pending, rating) {
  if (rating == null) return 'missing';
  if (bad7 >= 5 || pending >= 3 || rating < 4.0) return 'heavy';
  if (bad7 >= 2 || pending >= 1 || rating < 4.4) return 'bad';
  return 'calm';
}
/* 照眼下排位约少来多少单：排位读数低于平常那一档
 * （1）时，近七天单量是被压着之后的量，少来的约按
 * 压下去的那截折回；读数不低于平常就约不少来。哪一
 * 格暂缺返回 null 明说暂缺。清洗时照同一规矩重算。 */
function _ch390aLostOrders(orders7, exposure) {
  if (orders7 == null || exposure == null || !(exposure > 0)) return null;
  if (exposure >= 1) return 0;
  return _ch390aRound1(orders7 / 7 * (1 - exposure) / exposure);
}
function _ch390aEstLostRev(lostOrdersDay, ticketYuan) {
  if (lostOrdersDay == null || ticketYuan == null) return null;
  return Math.round(lostOrdersDay * ticketYuan);
}
function _ch390aPosition(exposure) {
  if (exposure == null) return '';
  return exposure >= 1.1 ? '靠前' : exposure >= 0.9 ? '中段' : '靠后';
}

/* ---------- 状态：懒种子只看不落键、坏档清洗 ---------- */
function _ch390aHasState() {
  try {
    return !!(typeof GAME !== 'undefined' && GAME.state && GAME.state.cross &&
      GAME.state.cross.chain390a &&
      typeof GAME.state.cross.chain390a === 'object' &&
      !Array.isArray(GAME.state.cross.chain390a));
  } catch (e) { return false; }
}
function _ch390aBlank(today) {
  var stores = {};
  try { Object.setPrototypeOf(stores, null); } catch (e) {}
  return { v: 1, seq: 0, engagedDay: today, stores: stores, entries: [], agg: [] };
}
function _ch390aNextSeq(st0) {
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
 * 件、当时近七天差评与待处理几条、评分多少；清洗留
 * 记录时这类先留。 */
function _ch390aJournalVerified() {
  var hits = [];
  var st = _ch390aState();
  var journal = st && st.money ? st.money.journal : null;
  if (!Array.isArray(journal)) return hits;
  journal.forEach(function (e) {
    if (!e || typeof e !== 'object') return;
    var memo = String(e.memo || '');
    var kind = memo.indexOf('差评逐条回访安抚 ') === 0 ? 'reply'
      : memo.indexOf('出餐打包整改一轮 ') === 0 ? 'rectify' : '';
    if (!kind) return;
    var m = /(?:HF|ZG)-(\d{8})-(\d{3,9})(?!\d)/.exec(memo);
    if (!m) return;
    var hM = new RegExp('^' + _ch390aKindNames[kind] +
      ' ([\\s\\S]+) 近七天差评(\\d+)条 待处理(\\d+)条 评分([\\d.]+)（单号 ' + m[0] + '）$').exec(memo);
    var biz = (e.bizRef && typeof e.bizRef === 'object' &&
      !Array.isArray(e.bizRef)) ? e.bizRef : null;
    if (!biz || biz.type !== 'chain390a' || biz.id == null) return;
    hits.push({
      docNo: m[0], kind: kind,
      storeName: hM ? hM[1] : null,
      day: Math.floor(_ch390aNum(e.day, 0, 100000, 0)),
      amountYuan: Math.round(-_ch390aNum(e.amountC, -10000000000000, 0, 0) / 100),
      bad7: hM ? +hM[2] : null,
      pending: hM ? +hM[3] : null,
      rating: hM ? +hM[4] : null,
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
    if (!biz || biz.type !== 'chain390a' || biz.id == null) return;
    var amt = _ch390aNum(e.amountC, 0, 10000000000000, 0);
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
function _ch390aJournalCovered(day) {
  var st = _ch390aState();
  var money = st && _ch390aIsObj(st.money) ? st.money : null;
  if (!money || !Array.isArray(money.journal)) return false;
  try {
    if (typeof LEDGER === 'undefined' || !LEDGER ||
        typeof LEDGER.post !== 'function') return false;
  } catch (e) { return false; }
  var dropped = +money.journalDroppedDay;
  return !(isFinite(dropped) && dropped >= day);
}
/* 坏档清洗：只认白名单字段。记录须种类对、店编号与店
 * 名样子对、办时确是差评压着或成串且与当时差评条数、
 * 待处理条数、评分对得上、约少来单量与约少卖和办事
 * 花费照规矩重算对平、单号样子对且单号里的日子与记
 * 录日子对得上、日子不在往后。合格记录先全筛出来再
 * 排新旧截断，前面堆多少垃圾也挤不掉真记录；重复单
 * 号在流水验真排序之后才去重，同单号优先留流水对得
 * 上的那笔。同一家店挨得比三十天还近的后到记录不
 * 留；每家店上回日子与次数由留下的记录现算，单独塞
 * 的假日子不算数。只清洗已有状态，不给旧档添格。 */
function _ch390aClean(st) {
  if (!st || typeof st !== 'object' || Array.isArray(st)) return null;
  var today = _ch390aDay();
  var P = _ch390aParams;
  var hits = _ch390aJournalVerified();
  var entries = [];
  (Array.isArray(st.entries) ? st.entries : [])
    .forEach(function (o) {
      if (!o || typeof o !== 'object' || Array.isArray(o)) return;
      var kind = _ch390aKindId(o.kind);
      if (!kind || _ch390aBadId(o.storeId)) return;
      var storeName = String(o.storeName || '').trim();
      if (!storeName || storeName.length > 60 || /[<>]/.test(storeName)) return;
      var phase = String(o.phaseBefore || '');
      if (['heavy', 'bad'].indexOf(phase) < 0) return;
      var intOf = function (v, hi) {
        var n = _ch390aReadNum(v, 0, hi);
        return n == null ? null : Math.round(n);
      };
      var bad7 = intOf(o.bad7Before, 100000);
      var pending = intOf(o.pendingBefore, 100000);
      var orders7 = intOf(o.orders7Before, 1000000);
      var bad30 = intOf(o.bad30Before, 100000);
      var pendingAmt = intOf(o.pendingAmountBefore, 100000000);
      if (bad7 == null || pending == null || orders7 == null ||
          bad30 == null || pendingAmt == null) return;
      var ratingRaw = _ch390aReadNum(o.ratingBefore, 0, 5);
      if (ratingRaw == null) return;
      var rating = _ch390aRound2(ratingRaw);
      if (_ch390aPhaseOf(bad7, pending, rating) !== phase) return;
      var opt = function (v, lo, hi, round2) {
        if (v == null) return null;
        var n = _ch390aReadNum(v, lo, hi);
        if (n == null) return undefined;
        return round2 ? _ch390aRound2(n) : Math.round(n);
      };
      var exposure = opt(o.exposureBefore, 0, 3, true);
      var ticket = opt(o.ticketBefore, 0, 100000, false);
      var storeRating = opt(o.storeRatingBefore, 0, 5, true);
      var health = opt(o.healthBefore, 0, 100, false);
      if (exposure === undefined || ticket === undefined ||
          storeRating === undefined || health === undefined) return;
      var lost = _ch390aLostOrders(orders7, exposure);
      var lostRaw = o.lostOrdersDayBefore;
      if (lost == null) { if (lostRaw != null) return; }
      else if (_ch390aReadNum(lostRaw, 0, 100000) == null ||
          _ch390aRound1(lostRaw) !== lost) return;
      var est = _ch390aEstLostRev(lost, ticket);
      var estRaw = o.estLostRevBefore;
      if (est == null) { if (estRaw != null) return; }
      else if (Math.round(_ch390aNum(estRaw, -1, 1e12, -1)) !== est) return;
      var day = Math.round(_ch390aNum(o.day, 0, 100000, 0));
      if (!(day >= 1) || day > today) return;
      var dailyRev = Math.round(_ch390aNum(o.dailyRevBefore, 0, 100000000, 0));
      if (!(dailyRev > 0)) return;
      if (Math.round(_ch390aNum(o.basisYuan, 0, 1e12, 0)) !== dailyRev) return;
      var cost = _ch390aCost(kind, dailyRev);
      if (Math.round(_ch390aNum(o.baseYuan, 0, 1e12, 0)) !== cost.baseYuan ||
          Math.round(_ch390aNum(o.subYuan, 0, 1e12, 0)) !== cost.subYuan ||
          Math.round(_ch390aNum(o.totalYuan, 0, 1e12, 0)) !== cost.totalYuan) return;
      var docNo = String(o.docNo || '');
      var m = new RegExp('^' + _ch390aDocPrefix[kind] + '-(\\d{8})-(\\d{3,9})$')
        .exec(docNo);
      if (!m || m[1] !== _ch390aYmd(day)) return;
      entries.push({
        id: 'chain390a-' + (+m[2]), docNo: docNo, kind: kind,
        kindName: _ch390aKindNames[kind],
        storeId: String(o.storeId), storeName: storeName,
        phaseBefore: phase, bad7Before: bad7, pendingBefore: pending,
        ratingBefore: rating, exposureBefore: exposure,
        orders7Before: orders7, bad30Before: bad30,
        pendingAmountBefore: pendingAmt, ticketBefore: ticket,
        lostOrdersDayBefore: lost, estLostRevBefore: est,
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
   * 差评与待处理条数、评分，假记录换一家店、换个种类
   * 抢不到真记录那笔流水；认领次序按记录内容定死，不
   * 靠存档里摆的先后。 */
  var hitsByDoc = Object.create(null);
  hits.forEach(function (h) {
    if (!h.refunded) (hitsByDoc[h.docNo] || (hitsByDoc[h.docNo] = [])).push(h);
  });
  var claimOk = function (h, e) {
    return h.docNo === e.docNo && h.day === e.day &&
          h.amountYuan === e.totalYuan &&
          h.bizId === e.storeId && h.kind === e.kind &&
          h.storeName === e.storeName &&
          h.bad7 === e.bad7Before &&
          h.pending === e.pendingBefore &&
          h.rating === e.ratingBefore;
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
    return e.verified || !_ch390aJournalCovered(e.day);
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
  var _st425 = _ch390aState();
  var _mo425 = _st425 && _ch390aIsObj(_st425.money) ? _st425.money : null;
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
      Math.round(_ch390aNum(st.engagedDay, 0, 100000, 0))),
    stores: storeRecs, entries: entries, agg: _agg425,
  };
}
function _ch390aPeek() {
  if (!_ch390aHasState()) return null;
  try {
    var clean = _ch390aClean(GAME.state.cross.chain390a);
    if (clean) GAME.state.cross.chain390a = clean;
    return clean;
  } catch (e) { return null; }
}
function _ch390aEnsure() {
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return null;
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object' ||
      Array.isArray(GAME.state.cross)) {
    GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  if (!_ch390aHasState()) GAME.state.cross.chain390a = _ch390aBlank(_ch390aDay());
  return _ch390aPeek();
}
/* 读档后以存档为准：传存档里的 chain390a，旧档传
 * undefined 删掉残留，不串档。 */
function chain390aRestore(saved) {
  if (arguments.length === 0) return _ch390aPeek();
  _ch390aMsg = ''; _ch390aConfirm = ''; _ch390aSelId = '';
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return null;
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object' ||
      Array.isArray(GAME.state.cross)) {
    GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  if (saved && typeof saved === 'object' && !Array.isArray(saved)) {
    GAME.state.cross.chain390a =
      _ch390aClean(JSON.parse(JSON.stringify(saved)));
  } else {
    delete GAME.state.cross.chain390a;
  }
  return _ch390aPeek();
}

/* ---------- 读现账（只读，不落键、不替别家的账落键） ---------- */
/* 公司本月利润：守卫读成本那张卡的公司口径，读不到明
 * 说暂缺，不编利润。 */
function _ch390aCompanyProfit() {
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
/* 回一条差评附的安抚券多少钱：守卫读平台那本账的规
 * 矩，读不到返回 null 明说暂缺，不编券钱。 */
function _ch390aReplyCoupon() {
  try {
    if (typeof PLAT_PARAMS === 'undefined' || !PLAT_PARAMS) return null;
    var v = _ch390aReadNum(PLAT_PARAMS.replyCoupon, 0, 100000);
    return v == null ? null : Math.round(v);
  } catch (e) { return null; }
}
/* 一家店外卖这一串：差评几条、评分排位、约少来多少
 * 单、待退上限多少。只窥视门店与平台账原格。 */
function _ch390aRow(s, today, plat) {
  var ld = _ch390aIsObj(s.lastDay) ? s.lastDay : {};
  var lastRev = _ch390aReadNum(ld.revenue, 0, 100000000);
  var todayRev = _ch390aReadNum(s.revenue, 0, 100000000);
  var dailyRev = lastRev > 0 ? Math.round(lastRev)
    : todayRev > 0 ? Math.round(todayRev) : null;
  var dailyRevSrc = lastRev > 0 ? '昨日结算' : todayRev > 0 ? '今日' : '';
  var open = !s.status || s.status === '营业中';
  var key = String(s.id);
  var fronts = plat ? (plat.frontsByStore[key] || []) : [];
  var online = fronts.filter(function (f) { return f.status === '营业中'; });
  var ratingSum = 0, ratingN = 0, expSum = 0, expN = 0, scoreSum = 0, scoreN = 0;
  var bad7 = 0, orders7 = 0, late7 = 0, histKnown = false;
  online.forEach(function (f) {
    var r = _ch390aReadNum(f.rating, 0, 5);
    if (r != null) { ratingSum += r; ratingN++; }
    var x = _ch390aReadNum(f.exposure, 0, 3);
    if (x != null) { expSum += x; expN++; }
    var sc = _ch390aReadNum(f.score, 0, 100);
    if (sc != null) { scoreSum += sc; scoreN++; }
    if (Array.isArray(f._hist)) {
      histKnown = true;
      f._hist.forEach(function (h) {
        if (!_ch390aIsObj(h)) return;
        var d = _ch390aReadNum(h.day, 0, 100000);
        if (d == null || d > today || today - d >= 7) return;
        orders7++;
        if (h.bad) bad7++;
        if (h.onTime === false) late7++;
      });
    }
  });
  var rating = ratingN ? _ch390aRound2(ratingSum / ratingN) : null;
  var exposure = expN ? _ch390aRound2(expSum / expN) : null;
  var reviews = plat ? (plat.reviewsByStore[key] || []) : [];
  var pending = 0, pendingAmt = 0, bad30 = 0;
  var reasonCount = Object.create(null);
  reviews.forEach(function (rv) {
    var d = _ch390aReadNum(rv.day, 0, 100000);
    if (d != null && d <= today && today - d < 30) {
      bad30++;
      var reason = String(rv.reason || '').trim().slice(0, 20);
      if (reason) reasonCount[reason] = (reasonCount[reason] || 0) + 1;
    }
    if (rv.status !== '已移除' && typeof rv.repliedDay !== 'number') {
      pending++;
      var amt = _ch390aReadNum(rv.amount, 0, 1000000);
      if (amt != null) pendingAmt += Math.round(amt);
    }
  });
  var topReason = '', topReasonN = 0;
  Object.keys(reasonCount).forEach(function (k) {
    if (reasonCount[k] > topReasonN) { topReason = k; topReasonN = reasonCount[k]; }
  });
  var platOrders = plat ? (plat.ordersByStore[key] || []) : [];
  var net7 = 0, netN = 0;
  platOrders.forEach(function (o) {
    var d = _ch390aReadNum(o.day, 0, 100000);
    if (d == null || d > today || today - d >= 7) return;
    var net = _ch390aReadNum(o.netReceivable, -1000000, 1000000);
    if (net != null) { net7 += net; netN++; }
  });
  var ticket = netN > 0 && net7 > 0 ? Math.round(net7 / netN) : null;
  var hasPlat = open && online.length > 0 && rating != null && histKnown;
  var phase = !open ? 'closed'
    : !hasPlat ? 'missing' : _ch390aPhaseOf(bad7, pending, rating);
  var lost = hasPlat ? _ch390aLostOrders(orders7, exposure) : null;
  var rawName = String(s.name || '').trim().slice(0, 60);
  var storeRating0 = _ch390aReadNum(s.rating, 0, 5);
  var health0 = _ch390aReadNum(s.health, 0, 100);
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
    onlineCount: online.length,
    phase: phase, phaseName: _ch390aPhaseNames[phase],
    eligible: phase === 'heavy' || phase === 'bad',
    rating: hasPlat ? rating : null,
    exposure: hasPlat ? exposure : null,
    position: hasPlat ? _ch390aPosition(exposure) : '',
    score: scoreN ? Math.round(scoreSum / scoreN) : null,
    bad7: hasPlat ? bad7 : null,
    orders7: hasPlat ? orders7 : null,
    late7: hasPlat ? late7 : null,
    pending: plat ? pending : null,
    bad30: plat ? bad30 : null,
    pendingAmountYuan: plat ? pendingAmt : null,
    topReason: topReason, topReasonN: topReasonN,
    ticketYuan: ticket,
    lostOrdersDay: lost,
    estLostRevYuan: _ch390aEstLostRev(lost, ticket),
    dailyRevYuan: dailyRev, dailyRevSrc: dailyRevSrc,
    storeRating: storeRating0 == null ? null : _ch390aRound1(storeRating0),
    health: health0 == null ? null : Math.round(health0),
    helpCount: 0, lastDay: 0, lastTxt: '', nextDay: 0, nextTxt: '',
    missing: [],
  };
  if (open && !plat) row.missing.push('平台外卖账');
  else if (open && !online.length) row.missing.push('这家店的线上店');
  else if (open && rating == null) row.missing.push('平台评分');
  else if (open && !histKnown) row.missing.push('近七天外卖单子');
  if (dailyRev == null) row.missing.push('日营收');
  if (ticket == null) row.missing.push('平台单客单');
  return row;
}
function _ch390aPlatBook() {
  var state = _ch390aState();
  var plat = state && _ch390aIsObj(state.platforms) ? state.platforms : null;
  if (!plat) return null;
  var out = { frontsByStore: Object.create(null),
    reviewsByStore: Object.create(null), ordersByStore: Object.create(null) };
  var put = function (map, item) {
    if (!_ch390aIsObj(item) || item.storeId == null) return;
    var k = String(item.storeId);
    (map[k] || (map[k] = [])).push(item);
  };
  (Array.isArray(plat.storefronts) ? plat.storefronts : [])
    .slice(0, 5000).forEach(function (f) { put(out.frontsByStore, f); });
  (Array.isArray(plat.reviews) ? plat.reviews : [])
    .slice(0, 20000).forEach(function (r) { put(out.reviewsByStore, r); });
  (Array.isArray(plat.orders) ? plat.orders : [])
    .slice(0, 50000).forEach(function (o) { put(out.ordersByStore, o); });
  return out;
}
function _ch390aBook(today, st) {
  var state = _ch390aState();
  var list = state && _ch390aIsObj(state.stores) &&
    Array.isArray(state.stores.list) ? state.stores.list : null;
  var book = { known: false, rows: [], storeCount: null,
    openCount: null, heavyCount: 0, badCount: 0,
    pendingTotal: null, bad7Total: null,
    pendingAmountTotal: null, estLostTotal: null, missing: [] };
  if (!list) {
    book.missing = ['门店名单', '平台外卖账', '日营收'];
    return book;
  }
  var plat = _ch390aPlatBook();
  var seen = Object.create(null);
  var pendSum = 0, badSum = 0, amtSum = 0, estSum = 0, estKnown = 0;
  list.slice(0, 1000).forEach(function (s) {
    if (!_ch390aIsObj(s) || _ch390aBadId(s.id)) return;
    var key = String(s.id);
    if (seen[key]) return;
    seen[key] = true;
    var row = _ch390aRow(s, today, plat);
    var rec = st && st.stores ? st.stores[key] : null;
    if (rec) {
      row.helpCount = rec.count;
      row.lastDay = rec.lastDay;
      row.lastTxt = rec.lastDay ? _ch390aDate(rec.lastDay) : '';
      row.nextDay = rec.lastDay ? rec.lastDay + _ch390aParams.coolDays : 0;
      row.nextTxt = row.nextDay > today ? _ch390aDate(row.nextDay) : '';
    }
    if (row.phase === 'heavy') book.heavyCount++;
    if (row.phase === 'bad') book.badCount++;
    if (row.eligible) {
      pendSum += row.pending || 0;
      badSum += row.bad7 || 0;
      amtSum += row.pendingAmountYuan || 0;
      if (row.estLostRevYuan != null) { estSum += row.estLostRevYuan; estKnown++; }
    }
    book.rows.push(row);
  });
  book.storeCount = book.rows.length;
  book.openCount = book.rows.filter(function (r) { return r.open; }).length;
  book.known = book.storeCount > 0;
  if (book.heavyCount || book.badCount) {
    book.pendingTotal = pendSum;
    book.bad7Total = badSum;
    book.pendingAmountTotal = amtSum;
    if (estKnown) book.estLostTotal = estSum;
  }
  /* 差评成串的排最前、压着的其次，约少卖越要紧越靠前 */
  var rank = { heavy: 0, bad: 1, calm: 2, closed: 3, missing: 3 };
  book.rows.sort(function (a, b) {
    if (rank[a.phase] !== rank[b.phase]) return rank[a.phase] - rank[b.phase];
    return (b.estLostRevYuan || 0) - (a.estLostRevYuan || 0) ||
      (b.pending || 0) - (a.pending || 0);
  });
  if (!book.storeCount) book.missing.push('门店名单');
  else if (!book.heavyCount && !book.badCount) {
    book.missing.push('差评压着的店');
  }
  return book;
}
/* 干预一回的账：照日营收算办事花费，能不能办、为什么
 * 不能，都在这里说清。 */
function _ch390aStep(row, kind, today, cash) {
  var cost = row && row.dailyRevYuan > 0
    ? _ch390aCost(kind, row.dailyRevYuan)
    : { baseYuan: _ch390aParams[kind].baseYuan, subYuan: 0, totalYuan: 0 };
  var why = '';
  if (!row) why = '没认出这是哪家店';
  else if (_ch390aBadId(row.id) || !row.nameOk) {
    why = '这家店的编号或名字暂缺，先把门店账记细了再办';
  } else if (row.phase === 'closed') {
    why = row.name + '眼下' + row.status + '，没开门接单，差评再多也先开门再说，不凭空花钱';
  } else if (row.phase === 'missing') {
    why = row.name + '的' + row.missing.join('、') +
      '有一格暂缺，先把账记细了再办，免得闭着眼睛花钱';
  } else if (row.phase === 'calm') {
    why = row.name + '近七天差评 ' + row.bad7 + ' 条、待处理 ' +
      row.pending + ' 条、平台评分 ' + row.rating +
      ' 分，差评不多，眼下' + _ch390aKindNames[kind] +
      '是白花钱，日常招呼就够了';
  } else if (row.dailyRevYuan == null) {
    why = row.name + '的日营收暂缺，先把账记细了再办，免得闭着眼睛花钱';
  } else if (row.dailyRevYuan != null && !(row.dailyRevYuan > 0)) {
    why = row.name + '的日营收还没记清，先把账记细了再办，免得闭着眼睛花钱';
  } else if (!(cost.totalYuan > 0)) {
    why = row.name + '这一回的办事花费还没算清，先把账记细了再办，免得闭着眼睛花钱';
  } else if (row.bad7 > 100000 || row.pending > 100000 ||
      row.orders7 > 1000000 || row.bad30 > 100000 ||
      row.pendingAmountYuan > 100000000 || row.lostOrdersDay > 100000) {
    why = row.name + '外卖账上的条数多得和眼下的账对不上，先把平台账核细了再办，免得闭着眼睛花钱';
  } else if (row.nextDay > today) {
    why = '上回' + row.lastTxt + '刚给这家店办过，' +
      row.nextTxt + '之后再办下一回';
  } else if (cash == null) why = '公司现金的账还没对上，先不办';
  else if (cash < cost.totalYuan) {
    why = '这一回要花 ' + _ch390aMoney(cost.totalYuan) +
      '，公司现金只有 ' + _ch390aMoney(cash) + '，还差 ' +
      _ch390aMoney(cost.totalYuan - cash);
  }
  return {
    kind: kind, kindName: _ch390aKindNames[kind],
    baseYuan: cost.baseYuan, subYuan: cost.subYuan,
    totalYuan: cost.totalYuan,
    basisYuan: row ? row.dailyRevYuan : null,
    can: !why, why: why || '现在就可以办',
  };
}
/* 选中店的链条逐环摆：每一环读数与一句话，读不到明
 * 说暂缺；现金摆哪头与四方关系各占一环。 */
function _ch390aChain(row, group) {
  var steps = [];
  if (!row) return steps;
  var mgrTxt = row.mgr ? '店长' + row.mgr : '这家店的店长';
  var place = [row.city, row.zone].filter(Boolean).join(' · ');
  /* 一、差评从哪来 */
  var revText, revValue;
  if (row.phase === 'closed') {
    revText = row.name + '眼下' + row.status + '，没开门接单，' +
      '外卖差评先传不到这家店账上；重新开门了这里就会摆出来。';
    revValue = '没开门';
  } else if (row.bad7 == null) {
    revText = row.name + (place ? '在' + place : '') +
      '，外卖差评暂缺：' + row.missing.join('、') +
      '有一格没记上，不编差评条数。';
    revValue = '暂缺';
  } else {
    revText = row.name + (place ? '在' + place : '') +
      '，近七天外卖 ' + row.orders7 + ' 单里差评 ' + row.bad7 +
      ' 条、超时 ' + row.late7 + ' 单，差评留档待处理 ' +
      row.pending + ' 条、近三十天一共 ' + row.bad30 + ' 条' +
      (row.topReason
        ? '，客人最常说的是「' + row.topReason + '」（' +
          row.topReasonN + ' 条）' : '') +
      '。差评不是凭空来的：出餐慢、送晚了、漏放错放、口味不合，' +
      '客人吃一回不满意，就在平台上留一句，后面的人点单前都看得见。';
    revValue = '近七天差评 ' + row.bad7 + ' 条 · 待处理 ' + row.pending + ' 条';
  }
  steps.push({ key: 'reviews', label: '一、差评从哪来',
    known: row.bad7 != null, value: revValue, text: revText });
  /* 二、评分与排位被拖到哪 */
  var rateText;
  if (row.rating == null) {
    rateText = row.name + '平台评分与排位暂缺：线上店的账还没摆上桌，' +
      '先算不了，不拿门店评分冒充平台评分。';
  } else {
    rateText = row.name + '在平台上开着 ' + row.onlineCount +
      ' 家线上店，评分 ' + row.rating + ' 分' +
      (row.score != null ? '、履约分 ' + row.score + ' 分' : '') +
      '，排位读数 ' + row.exposure + '、排在' + row.position + '。' +
      (row.phase === 'heavy'
        ? '差评成串，评分与排位一起往下掉，客人刷外卖时先看见别家，' +
          '这家店被划过去的次数越来越多。'
        : row.phase === 'bad'
          ? '差评压着，评分不算难看也经不起再来几条，排位一靠后，' +
            '新客人就少进门。'
          : '差评不多，评分与排位稳得住，靠日常招呼维护就够。') +
      (row.storeRating != null
        ? '门店评分眼下 ' + row.storeRating + ' 分、店况 ' +
          (row.health != null ? row.health + ' 分' : '暂缺') + '。' : '');
  }
  steps.push({ key: 'rating', label: '二、评分与排位被拖到哪',
    known: row.rating != null,
    value: row.rating == null ? '暂缺'
      : '评分 ' + row.rating + ' · 排位' + row.position,
    text: rateText });
  /* 三、约少来多少单、少卖多少 */
  var lostText;
  if (row.lostOrdersDay == null) {
    lostText = row.name + '约少来多少单暂缺：' +
      (row.phase === 'closed' ? '没开门' : '平台评分排位或近七天单量') +
      '有一格没记上，先算不了，不拿零冒充。';
  } else if (row.lostOrdersDay === 0) {
    lostText = row.name + '排位读数 ' + row.exposure +
      '，不低于平常那一档，照眼下排位约不少来单；' +
      '差评的账主要压在评分与待处理上。';
  } else {
    lostText = row.name + '近七天外卖 ' + row.orders7 +
      ' 单、排位读数 ' + row.exposure + '，照眼下排位折算，' +
      '一天约少来 ' + row.lostOrdersDay + ' 单' +
      (row.estLostRevYuan != null
        ? '，平台单客单约 ' + _ch390aMoney(row.ticketYuan) +
          '，约少卖 ' + _ch390aMoney(row.estLostRevYuan) + ' 一天（估算）'
        : '，平台单客单暂缺，约少卖多少先算不了') +
      '。少来的单不会自己回来：客人没点进来，后厨再闲也卖不出去，' +
      '房租人工照旧走。真卖多少由门店与平台那本账记，这里不另加' +
      '不另扣现金，排位涨落也不重复算。';
  }
  steps.push({ key: 'lost', label: '三、约少来多少单、少卖多少',
    known: row.lostOrdersDay != null,
    value: row.lostOrdersDay == null ? '暂缺'
      : row.lostOrdersDay > 0
        ? '一天约少来 ' + row.lostOrdersDay + ' 单' +
          (row.estLostRevYuan != null
            ? ' · 约少卖 ' + _ch390aMoney(row.estLostRevYuan) : '')
        : '约不少来单',
    text: lostText });
  /* 四、退款与安抚要花多少 */
  var refundText;
  if (row.pending == null) {
    refundText = row.name + '待处理差评暂缺，退款与安抚要花多少先算不了，不编。';
  } else {
    refundText = row.name + '待处理差评 ' + row.pending + ' 条' +
      (row.pending > 0
        ? '，这几单金额一共 ' + _ch390aMoney(row.pendingAmountYuan) +
          '，若整单退约退这么多（上限，真退多少看平台与客人怎么谈、' +
          '走平台与配送那条路）'
        : '，眼下没有压着没处理的差评单') +
      (group.replyCouponYuan != null && row.pending > 0
        ? '；逐条回话附安抚券，一条 ' +
          _ch390aMoney(group.replyCouponYuan) + '，全回一遍约 ' +
          _ch390aMoney(group.replyCouponYuan * row.pending)
        : '') +
      '。拖着不处理，客人气不过去投诉、去别家，差评还挂在店面上' +
      '给后面的人看；处理得快，钱花在明处，客人还可能回来。' +
      '这一笔干预不替客人退款，回差评与退款仍走平台那页，不重复算。';
  }
  steps.push({ key: 'refund', label: '四、退款与安抚要花多少',
    known: row.pending != null,
    value: row.pending == null ? '暂缺'
      : '待处理 ' + row.pending + ' 条 · 待退上限 ' +
        _ch390aMoney(row.pendingAmountYuan),
    text: refundText });
  /* 五、传到门店与集团账 */
  var moneyText;
  if (row.phase === 'missing' || row.phase === 'closed') {
    moneyText = row.name + '外卖差评这串眼下摆不全，传到账上多少先算不了；' +
      '公司现金眼下 ' +
      (group.cashYuan == null ? '暂缺' : _ch390aMoney(group.cashYuan)) + '。';
  } else {
    moneyText = row.name + '日营收约 ' +
      (row.dailyRevYuan == null ? '暂缺'
        : _ch390aMoney(row.dailyRevYuan) + '（' + row.dailyRevSrc + '）') +
      (row.estLostRevYuan != null && row.estLostRevYuan > 0
        ? '，照眼下排位一天约少卖 ' + _ch390aMoney(row.estLostRevYuan) +
          '（估算）' +
          (row.dailyRevYuan > 0
            ? '，约占一天营收百分之' +
              _ch390aRound1(row.estLostRevYuan / row.dailyRevYuan * 100) : '')
        : '') +
      (group.heavyCount || group.badCount
        ? '；眼下差评成串的店 ' + group.heavyCount + ' 家、压着的 ' +
          group.badCount + ' 家，待处理一共 ' + group.pendingTotal +
          ' 条、待退上限一共 ' + _ch390aMoney(group.pendingAmountTotal) +
          (group.estLostTotal != null
            ? '，这几家一天合计约少卖 ' +
              _ch390aMoney(group.estLostTotal) + '（估算）' : '')
        : '') +
      '。公司现金眼下 ' +
      (group.cashYuan == null ? '暂缺' : _ch390aMoney(group.cashYuan)) +
      (group.companyProfit
        ? '，' + (group.companyProfit.ymTxt || '本月') + '公司利润约 ' +
          _ch390aMoney(group.companyProfit.profitYuan)
        : '，公司本月利润暂缺') +
      '。一家店差评先动的是这家店的排位与单量，再动集团现金与利润；' +
      '别家店评分不一样，不跟着一起变。';
  }
  steps.push({ key: 'money', label: '五、传到门店与集团账',
    known: row.eligible || row.phase === 'calm',
    value: row.estLostRevYuan != null && row.estLostRevYuan > 0
      ? '一天约少卖 ' + _ch390aMoney(row.estLostRevYuan) : '暂缺',
    text: moneyText });
  /* 六、现金摆哪头 */
  var replyCost = row.dailyRevYuan > 0
    ? _ch390aCost('reply', row.dailyRevYuan).totalYuan : null;
  var rectifyCost = row.dailyRevYuan > 0
    ? _ch390aCost('rectify', row.dailyRevYuan).totalYuan : null;
  var oppText;
  if (replyCost == null || !row.eligible) {
    oppText = row.phase === 'calm'
      ? '差评不多，逐条回访安抚与出餐打包整改眼下都是白花钱；' +
        '现金留着，等哪家店差评压上来再比。'
      : '日营收暂缺或这家店外卖账暂缺，逐条回访安抚与出餐打包整改' +
        '哪头划算先算不了；现金先留在公司账上，等账记进来再比。';
  } else {
    oppText = '差评逐条回访安抚眼下要花 ' + _ch390aMoney(replyCost) +
      '，现金先出去这一截，换的是把不满意的客人逐个问清、' +
      '该安抚的安抚，别让差评继续发酵；出餐打包整改一轮花 ' +
      _ch390aMoney(rectifyCost) +
      '，贵些，后厨与打包台一起改出餐时长、封签与漏放错放，' +
      '从根上少招差评。什么都不办，待处理 ' + row.pending +
      ' 条继续挂着' +
      (row.estLostRevYuan > 0
        ? '，一天约少卖的 ' + _ch390aMoney(row.estLostRevYuan) +
          ' 就靠日常慢慢补' : '') +
      '；回访安抚跟一天营收比约是 ' +
      _ch390aRound1(replyCost / Math.max(1, row.dailyRevYuan) * 100) +
      '%。哪头划算，看差评是客人气没消、还是出餐打包真有毛病、' +
      '评分多少、现金眼下紧不紧。真卖多少仍走门店与平台那条路，' +
      '这一笔不重复算。';
  }
  steps.push({ key: 'opportunity', label: '六、回访安抚还是整改出餐',
    known: replyCost != null && row.eligible,
    value: row.pending != null
      ? '待处理 ' + row.pending + ' 条' : '暂缺',
    text: oppText });
  /* 七、四方关系 */
  steps.push({ key: 'people', label: '七、谁和谁连着', known: true,
    value: row.name,
    text: '客人在平台上点单、吃饭、留评，吃得不满意就写差评，' +
      '后面的人点单前先看评分；平台照差评、超时与出餐快慢排位，' +
      '排位靠后客人就少看见这家店，平台抽成照单走、不会替店里' +
      '安抚客人；' + mgrTxt + '守出餐打包与差评处理，回得快、' +
      '改得真，客人气消了还可能回来，拖着不管差评越挂越多；' +
      '总部运营看各店评分排位与待处理条数，老板亲手定回访安抚' +
      '还是整改出餐。差评先动的是评分与排位，跟着动的是单量与' +
      '少卖多少，再往后才是退款安抚、门店营收与集团现金；' +
      '拖着不理，排位越靠后、客人越少、差评占比越高。' });
  return steps;
}
/* ---------- 一个月回看：办时各环读数对眼下同一家店 ---------- */
function _ch390aEntryView(e, rowById, today) {
  var row = rowById[e.storeId] || null;
  var dueDay = e.day + _ch390aParams.windowDays;
  var cmp = function (label, before, now) {
    if (before == null && now == null) return '';
    return label + '办时' + (before == null ? '暂缺' : before) +
      '、眼下' + (now == null ? '暂缺' : now);
  };
  var parts = [
    cmp('差评样子', _ch390aPhaseNames[e.phaseBefore],
      row ? row.phaseName : null),
    cmp('近七天差评', e.bad7Before + ' 条',
      row && row.bad7 != null ? row.bad7 + ' 条' : null),
    cmp('待处理', e.pendingBefore + ' 条',
      row && row.pending != null ? row.pending + ' 条' : null),
    cmp('平台评分', e.ratingBefore,
      row && row.rating != null ? row.rating : null),
    cmp('排位', e.exposureBefore == null ? null
        : e.exposureBefore + '（' + _ch390aPosition(e.exposureBefore) + '）',
      row && row.exposure != null
        ? row.exposure + '（' + row.position + '）' : null),
    cmp('一天约少卖', e.estLostRevBefore == null ? null
        : _ch390aMoney(e.estLostRevBefore),
      row && row.estLostRevYuan != null
        ? _ch390aMoney(row.estLostRevYuan) : null),
    cmp('日营收', _ch390aMoney(e.dailyRevBefore),
      row && row.dailyRevYuan != null
        ? _ch390aMoney(row.dailyRevYuan) : null),
  ].filter(Boolean);
  var text = _ch390aDate(e.day) + '给' + e.storeName + '办了' + e.kindName +
    '（单号 ' + e.docNo + '），花了' +
    _ch390aMoney(e.totalYuan) + '；' + parts.join('；') +
    (!row ? '。这家店眼下不在门店名单上，变化先对照不了。'
      : today >= dueDay
        ? '。已经满一个月，变化只对照，不都算到这一笔头上。'
        : '。还没满一个月，' + _ch390aDate(dueDay) + '再回看，变化只对照。');
  return {
    docNo: e.docNo, kind: e.kind, kindName: e.kindName,
    storeId: e.storeId, storeName: e.storeName,
    phaseBefore: e.phaseBefore, phaseNow: row ? row.phase : null,
    bad7Before: e.bad7Before, bad7Now: row ? row.bad7 : null,
    pendingBefore: e.pendingBefore, pendingNow: row ? row.pending : null,
    ratingBefore: e.ratingBefore, ratingNow: row ? row.rating : null,
    exposureBefore: e.exposureBefore,
    exposureNow: row ? row.exposure : null,
    estLostRevBefore: e.estLostRevBefore,
    estLostRevNow: row ? row.estLostRevYuan : null,
    dailyRevBefore: e.dailyRevBefore,
    dailyRevNow: row ? row.dailyRevYuan : null,
    totalYuan: e.totalYuan, day: e.day, dateTxt: _ch390aDate(e.day),
    dueTxt: _ch390aDate(dueDay), due: today >= dueDay,
    text: text,
  };
}
function _ch390aReview(st, rowById, today) {
  var P = _ch390aParams;
  var history = st ? st.entries.map(function (e) {
    return _ch390aEntryView(e, rowById, today);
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
      _ch390aMoney(recent.totalYuan) + '；再往前一个月办过' +
      earlier.count + '回，共花' + _ch390aMoney(earlier.totalYuan) +
      '。每回办时差评几条、评分多少、排位在哪、一天约少卖多少，' +
      '眼下各是多少，都在下面对照。'
    : '近一个月还没亲手给哪家店办差评逐条回访安抚或出餐打包整改一轮' +
      (earlier.count
        ? '；再往前一个月办过' + earlier.count + '回，共花' +
          _ch390aMoney(earlier.totalYuan) + '。'
        : '；哪家店差评压着，就亲手办一回，一个月后回看。');
  return { recent: recent, earlier: earlier, text: text, history: history };
}

/* ---------- 只读现状 ---------- */
function chain390aView(selId) {
  var P = _ch390aParams;
  var today = _ch390aDay();
  var cash = _ch390aCash();
  var st = _ch390aPeek();
  var book = _ch390aBook(today, st);
  var rowById = Object.create(null);
  book.rows.forEach(function (r) { rowById[r.id] = r; });
  var group = {
    cashYuan: cash,
    storeKnown: book.known,
    storeCount: book.storeCount, openCount: book.openCount,
    heavyCount: book.heavyCount, badCount: book.badCount,
    pendingTotal: book.pendingTotal, bad7Total: book.bad7Total,
    pendingAmountTotal: book.pendingAmountTotal,
    estLostTotal: book.estLostTotal,
    replyCouponYuan: _ch390aReplyCoupon(),
    companyProfit: _ch390aCompanyProfit(),
  };
  var want = selId != null && selId !== '' ? String(selId) : _ch390aSelId;
  var sel = want ? rowById[want] || null : null;
  if (!sel && want) {
    book.rows.forEach(function (r) { if (!sel && r.name === want) sel = r; });
  }
  if (!sel) sel = book.rows[0] || null;
  var missing = [];
  if (!book.storeCount) {
    missing.push('门店名单暂缺，哪家店差评压着先看不了，不编差评。');
  } else if (!book.heavyCount && !book.badCount) {
    missing.push('眼下没有差评压着的店，这串先摆差评不多的店，不编差评。');
  }
  if (cash == null) {
    missing.push('公司现金的账还没对上，干预要花多少、够不够付先看不了。');
  }
  if (sel && sel.missing.length) {
    missing.push(sel.name + '的' + sel.missing.join('、') +
      '暂缺，读到多少摆多少，不拿估算数充数。');
  }
  var review = _ch390aReview(st, rowById, today);
  var text;
  if (!book.rows.length) {
    text = '门店名单还没对上，外卖差评这串先看不了，不编差评、不编评分。';
  } else {
    text = '门店名单上 ' + book.storeCount + ' 家店，差评成串的 ' +
      book.heavyCount + ' 家、压着的 ' + book.badCount + ' 家' +
      (book.pendingTotal != null
        ? '，待处理一共 ' + book.pendingTotal + ' 条、待退上限一共 ' +
          _ch390aMoney(book.pendingAmountTotal) : '') +
      '。眼下看的是' + sel.name + '（' + sel.phaseName + '）' +
      (sel.bad7 != null
        ? '，近七天差评 ' + sel.bad7 + ' 条、待处理 ' + sel.pending + ' 条' : '') +
      (sel.rating != null ? '，平台评分 ' + sel.rating + ' 分' : '') +
      (sel.estLostRevYuan != null && sel.estLostRevYuan > 0
        ? '，一天约少卖 ' + _ch390aMoney(sel.estLostRevYuan) + '（估算）' : '') +
      '。' + (cash == null ? '' : '公司现金眼下 ' + _ch390aMoney(cash) + '。');
  }
  return {
    known: book.rows.length > 0, day: today, dateTxt: _ch390aDate(today),
    cashYuan: cash, group: group,
    rows: book.rows.slice(0, P.topRows), allRows: book.rows,
    selId: sel ? sel.id : '', sel: sel,
    chain: sel ? _ch390aChain(sel, group) : [],
    steps: sel ? {
      reply: _ch390aStep(sel, 'reply', today, cash),
      rectify: _ch390aStep(sel, 'rectify', today, cash),
    } : null,
    history: review.history, review: review,
    missing: missing, text: text,
  };
}

/* ---------- 大额核对（与其它部门同一道门） ---------- */
function _ch390aGate(fee, opts, what) {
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
      _ch390aMoney(fee) + '，没确认之前一分钱不动。',
  };
}
function _ch390aGateRollback(opts) {
  try {
    if (typeof governanceMajorGateRollback === 'function') {
      governanceMajorGateRollback(opts);
    }
  } catch (e) {}
}
function _ch390aGateCommit(opts) {
  try {
    if (typeof governanceMajorGateCommit === 'function') {
      governanceMajorGateCommit(opts);
    }
  } catch (e) {}
}
/* 公司现金一处出口：差评逐条回访安抚与出餐打包整改一
 * 轮的办事费只从这里走，misc 科目、挂这家店编号。付
 * 不出去整笔不动。 */
function _ch390aPayCompany(total, why, storeId) {
  try {
    return !!(typeof GAME !== 'undefined' && GAME.mut && GAME.mut.money &&
      typeof GAME.mut.money.spend === 'function' &&
      GAME.mut.money.spend(total, why,
        { acct: 'misc', bizRef: { type: 'chain390a', id: storeId },
          memo: why }));
  } catch (e) { return false; }
}
/* 付了钱记录却没留住时的退回出口：照原金额退回公司现
 * 金、摘要写清退回与单号，不冒充干预凭证；退不回去
 * 就明说，不装没事。 */
function _ch390aRefundCompany(total, docNo, bizId) {
  try {
    var why = '办事费退回（单号 ' + docNo + '）';
    return !!(typeof GAME !== 'undefined' && GAME.mut && GAME.mut.money &&
      typeof GAME.mut.money.earn === 'function' &&
      GAME.mut.money.earn(total, why,
        { acct: 'misc', bizRef: { type: 'chain390a', id: bizId },
          memo: why }));
  } catch (e) { return false; }
}
/* 付钱后验记录存活：照白名单再收一遍后这张单还在，
 * 才算真办成；不在就是快照越界被清洗丢掉，须退钱。 */
function _ch390aRecordAlive(docNo) {
  var st = _ch390aPeek();
  return !!(st && Array.isArray(st.entries) &&
    st.entries.some(function (e) { return e.docNo === docNo; }));
}

/* ---------- 亲手干预：差评逐条回访安抚 / 出餐打包整改一轮（两步确认） ---------- */
function chain390aHelp(storeId, kindName, confirmed, opts) {
  opts = (opts && typeof opts === 'object' && !Array.isArray(opts)) ? opts : {};
  var kind = _ch390aKindId(kindName);
  if (!kind) {
    return _ch390aReject('kind',
      '没认出办哪一件，先选差评逐条回访安抚还是出餐打包整改一轮再办，钱一分没动。');
  }
  var view0 = chain390aView(storeId);
  var row0 = view0.sel;
  if (!row0 || (String(row0.id) !== String(storeId) &&
      row0.name !== String(storeId))) {
    return _ch390aReject('store',
      '门店名单上没认出这家店，先选一家再办，钱一分没动。');
  }
  var today = _ch390aDay();
  var view = view0;
  var row = row0;
  var step = view.steps ? view.steps[kind] : null;
  if (!step || !step.can) {
    return _ch390aReject('help',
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
    _ch390aConfirm = confirmKey421;
    _ch390aSelId = row.id;
    return _ch390aReject('confirm',
      '真要给' + row.name + '办' + step.kindName + '吗？近七天差评 ' +
      row.bad7 + ' 条、待处理 ' + row.pending + ' 条，平台评分 ' +
      row.rating + ' 分、排位' + row.position +
      '，日营收约 ' + _ch390aMoney(row.dailyRevYuan) +
      (row.estLostRevYuan != null && row.estLostRevYuan > 0
        ? '，一天约少卖 ' + _ch390aMoney(row.estLostRevYuan) + '（估算）' : '') +
      '，待退上限 ' + _ch390aMoney(row.pendingAmountYuan) +
      '。' + (kind === 'reply'
        ? '店长带人逐条回访不满意的客人、把问题问清记下该安抚的安抚，办事底钱 '
        : '后厨与打包台一起整改出餐时长、封签与漏放错放，办事底钱 ') +
      _ch390aMoney(step.baseYuan) + '、跑动花费 ' +
      _ch390aMoney(step.subYuan) + '，一共 ' +
      _ch390aMoney(step.totalYuan) +
      '，钱从公司现金出。这一笔只记你亲手办过这件事和当时差评评分，' +
      '不改差评、不改评分与排位、不替客人退款，真卖多少仍走门店与平台那条路，' +
      '同一笔钱不算两遍。一个月后回看当时与眼下对照。' +
      '想好了再确认，什么都还没变。',
      { needConfirm: true, storeId: row.id, kind: kind,
        phase: row.phase, bad7: row.bad7, pending: row.pending,
        rating: row.rating, exposure: row.exposure,
        dailyRevYuan: row.dailyRevYuan,
        estLostRevYuan: row.estLostRevYuan,
        totalYuan: step.totalYuan });
  }
  var askedKey = kind + ':' + row.id + ':';
  if (_ch390aConfirm.indexOf(askedKey) === 0 &&
      _ch390aConfirm !== confirmKey421) {
    var askedYuan = +String(_ch390aConfirm).split(':')[2];
    _ch390aConfirm = confirmKey421;
    _ch390aSelId = row.id;
    return _ch390aReject('confirm',
      '这一回和刚才问你时对不上了：刚才一共 ' +
      _ch390aMoney(askedYuan) + '，眼下一共 ' +
      _ch390aMoney(step.totalYuan) +
      '，钱一分没动。照眼下再确认一遍，确认了才办。',
      { needConfirm: true, storeId: row.id, kind: kind,
        askedYuan: askedYuan, totalYuan: step.totalYuan });
  }
  var gateOpts = {
    confirm: true, founderConfirmed: opts.founderConfirmed === true,
  };
  var gate = _ch390aGate(step.totalYuan, gateOpts, '这一回干预');
  if (gate) { _ch390aMsg = gate.msg; return gate; }
  /* 确认了才落键；办不成把新格收走，整笔零副作用 */
  var hadKey = _ch390aHasState();
  var st = _ch390aEnsure();
  var undoKey = function () {
    if (!hadKey) {
      try { delete GAME.state.cross.chain390a; } catch (e) {}
    }
  };
  if (!st) {
    _ch390aGateRollback(gateOpts);
    return _ch390aReject('state', '眼下记不下这一笔，过会儿再试，钱一分没动。');
  }
  /* 动手前再对一遍差评、评分与日营收，对不上整笔不动 */
  var fresh = chain390aView(row.id);
  var freshRow = fresh.sel;
  var freshStep = fresh.steps ? fresh.steps[kind] : null;
  if (!freshRow || String(freshRow.id) !== String(row.id) ||
      !freshStep || !freshStep.can ||
      JSON.stringify(freshRow) !== JSON.stringify(row) ||
      fresh.cashYuan !== view.cashYuan ||
      freshRow.phase !== row.phase ||
      freshRow.bad7 !== row.bad7 ||
      freshRow.pending !== row.pending ||
      freshRow.rating !== row.rating ||
      freshRow.exposure !== row.exposure ||
      freshRow.orders7 !== row.orders7 ||
      freshRow.dailyRevYuan !== row.dailyRevYuan ||
      freshRow.estLostRevYuan !== row.estLostRevYuan ||
      freshStep.totalYuan !== step.totalYuan) {
    undoKey();
    _ch390aGateRollback(gateOpts);
    return _ch390aReject('help',
      row.name + '眼下的账和刚才对不上，先不办，钱一分没动。',
      { storeId: row.id, kind: kind });
  }
  row = freshRow;
  step = freshStep;
  st = _ch390aPeek() || st;
  var seq = _ch390aNextSeq(st);
  var docNo = _ch390aDocPrefix[kind] + '-' + _ch390aYmd(today) + '-' +
    String(seq).padStart(3, '0');
  var basis = row.name + '近七天差评 ' + row.bad7 + ' 条、待处理 ' +
    row.pending + ' 条，平台评分 ' + row.rating + ' 分、排位' +
    row.position + '，日营收约 ' + _ch390aMoney(row.dailyRevYuan) +
    (row.estLostRevYuan != null && row.estLostRevYuan > 0
      ? '，一天约少卖 ' + _ch390aMoney(row.estLostRevYuan) + '（估算）' : '') +
    '；亲手办' + step.kindName + '，底钱 ' +
    _ch390aMoney(step.baseYuan) + '、跑动花费 ' +
    _ch390aMoney(step.subYuan) +
    '，钱从公司现金出，不改差评与评分，真卖多少仍走门店与平台那条路。';
  var why = step.kindName + ' ' + row.name +
    ' 近七天差评' + row.bad7 + '条 待处理' + row.pending +
    '条 评分' + row.rating +
    '（单号 ' + docNo + '）';
  if (!_ch390aPayCompany(step.totalYuan, why, row.rawId)) {
    undoKey();
    _ch390aGateRollback(gateOpts);
    return _ch390aReject('settle',
      '这一回的钱没能付出去，干预没办成，钱一分没动，稍后再试。',
      { storeId: row.id, kind: kind });
  }
  st.seq = Math.max(Math.min(st.seq || 0, 999999999), seq);
  st.entries.unshift({
    id: 'chain390a-' + seq, docNo: docNo, kind: kind,
    kindName: step.kindName,
    storeId: row.id, storeName: row.name,
    phaseBefore: row.phase, bad7Before: row.bad7,
    pendingBefore: row.pending, ratingBefore: row.rating,
    exposureBefore: row.exposure, orders7Before: row.orders7,
    bad30Before: row.bad30, pendingAmountBefore: row.pendingAmountYuan,
    ticketBefore: row.ticketYuan != null && row.ticketYuan <= 100000
      ? row.ticketYuan : null,
    lostOrdersDayBefore: row.lostOrdersDay,
    estLostRevBefore: row.ticketYuan != null && row.ticketYuan <= 100000
      ? row.estLostRevYuan : null,
    dailyRevBefore: row.dailyRevYuan,
    storeRatingBefore: row.storeRating, healthBefore: row.health,
    basisYuan: row.dailyRevYuan,
    baseYuan: step.baseYuan, subYuan: step.subYuan,
    totalYuan: step.totalYuan,
    day: today, basis: basis, seqNo: seq, verified: true,
  });
  _ch390aPeek(); /* 照白名单再收一遍，次数与日子现算 */
  if (!_ch390aRecordAlive(docNo)) {
    var refunded = _ch390aRefundCompany(step.totalYuan, docNo, row.rawId);
    _ch390aGateRollback(gateOpts);
    undoKey();
    _ch390aConfirm = '';
    return _ch390aReject('settle',
      refunded
        ? '这一回的账没能记稳，办事费已退回公司现金，先不办，稍后再试。'
        : '这一回的账没能记稳，办事费退回也失败了，先别重复办，核对公司现金流水（单号 ' + docNo + '）再说。',
      { storeId: row.id, kind: kind });
  }
  _ch390aGateCommit(gateOpts);
  _ch390aConfirm = '';
  _ch390aSelId = row.id;
  try {
    if (typeof feedAdd === 'function') {
      feedAdd('运营管理中心', '门店运营',
        '亲手给' + row.name + '办了' + step.kindName + '，花了 ' +
        _ch390aMoney(step.totalYuan) + '（单号 ' + docNo +
        '）；当时近七天差评 ' + row.bad7 + ' 条、平台评分 ' +
        row.rating + ' 分，一个月后回看对照。',
        '经营');
    }
  } catch (e) {}
  _ch390aMsg = '✓ ' + _ch390aDate(today) + '，给' + row.name +
    '办了' + step.kindName + '（单号 ' + docNo + '），花了 ' +
    _ch390aMoney(step.totalYuan) + '（底钱 ' +
    _ch390aMoney(step.baseYuan) + '、跑动花费 ' +
    _ch390aMoney(step.subYuan) + '）；当时近七天差评 ' + row.bad7 +
    ' 条、平台评分 ' + row.rating + ' 分，' +
    _ch390aDate(today + _ch390aParams.coolDays) +
    '回看当时与眼下对照。同一家店隔三十天再办下一回。';
  return {
    ok: true, docNo: docNo, kind: kind, kindName: step.kindName,
    storeId: row.id, storeName: row.name,
    phaseBefore: row.phase, bad7Before: row.bad7,
    pendingBefore: row.pending, ratingBefore: row.rating,
    exposureBefore: row.exposure, orders7Before: row.orders7,
    pendingAmountBefore: row.pendingAmountYuan,
    estLostRevBefore: row.estLostRevYuan,
    dailyRevBefore: row.dailyRevYuan,
    baseYuan: step.baseYuan, subYuan: step.subYuan,
    totalYuan: step.totalYuan,
    dateTxt: _ch390aDate(today), basis: basis, msg: _ch390aMsg,
  };
}
/* 统一动作入口：卡片按钮与别处调用都走这里 */
function chain390aAct(act, arg, confirmed) {
  var kind = _ch390aKindId(act);
  if (kind) {
    var storeId = arg && typeof arg === 'object' ? arg.storeId : arg;
    return chain390aHelp(storeId, kind, confirmed === true,
      { founderConfirmed: confirmed === true });
  }
  return { ok: false, reason: 'act', msg: '这件事先不做，外卖差评这串慢慢看。' };
}

/* ---------- 卡片：外卖差评怎么传到账上（只看不落键） ---------- */
function _ch390aBtnStyle(disabled, active) {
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
function _ch390aHeadStyle() {
  return 'margin-top:10px;font-weight:700;color:#E8C87E;overflow-wrap:anywhere';
}
function _ch390aSubStyle() {
  return 'opacity:.82;font-size:12px;color:#D8E2DC;overflow-wrap:anywhere';
}
function _ch390aRowHtml(label, amountTxt, note) {
  return '<div style="box-sizing:border-box;display:flex;flex-wrap:wrap;' +
    'justify-content:space-between;gap:4px 12px;min-width:0;' +
    'padding:4px 0;border-top:1px solid rgba(216,178,106,.28)">' +
    '<span style="flex:1 1 160px;min-width:0;overflow-wrap:anywhere">' +
    _ch390aEsc(label) +
    (note ? ' <span style="' + _ch390aSubStyle() + '">' +
      _ch390aEsc(note) + '</span>' : '') +
    '</span><span style="flex:0 1 auto;min-width:0;text-align:right;' +
    'font-weight:700;overflow-wrap:anywhere;color:#E8C87E">' +
    _ch390aEsc(amountTxt) + '</span></div>';
}
function chain390aCardHTML() {
  var view = chain390aView();
  var html = '<div class="chain390a-card" style="' +
    'box-sizing:border-box;min-width:0;overflow-wrap:anywhere;' +
    'background:linear-gradient(165deg,rgba(20,36,44,.92),' +
    'rgba(24,42,50,.88) 58%,rgba(18,32,40,.92));' +
    'backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);' +
    'border:1px solid rgba(216,178,106,.45);' +
    'border-left:4px solid #C99A3C;border-radius:16px;' +
    'padding:12px;color:#F3EAD8">';
  html += '<div style="' + _ch390aSubStyle() + '">' +
    '总部运营把外卖差评这串摆开看：近七天差评几条、待处理几条、' +
    '平台评分与排位被拖到哪、一天约少来多少单少卖多少、' +
    '待退与安抚要花多少、传到门店与公司账上多少；' +
    '哪家店差评压着，就亲手办差评逐条回访安抚、或出餐打包整改一轮。' +
    '</div>';
  if (_ch390aMsg) {
    html += '<div role="status" style="margin:6px 0;overflow-wrap:anywhere">' +
      _ch390aEsc(_ch390aMsg) + '</div>';
  }
  html += '<div style="margin:6px 0;overflow-wrap:anywhere">' +
    _ch390aEsc(view.text) + '</div>';
  html += '<div style="' + _ch390aHeadStyle() + '">▲ 哪家店差评压着</div>';
  if (!view.rows.length) {
    html += '<div style="' + _ch390aSubStyle() + ';padding:2px 0">' +
      '门店名单暂缺，排行先空着，不编哪家差评多。' + '</div>';
  }
  var rowsShown = (_ch390aShowAll && view.allRows) ? view.allRows : view.rows;
  if (view.allRows && view.allRows.length > view.rows.length) {
    html += '<div style="' + _ch390aSubStyle() + ';padding:2px 0">' +
      (_ch390aShowAll
        ? '门店名单上一共 ' + view.allRows.length + ' 家店，全摆出来了。'
        : '先摆最要紧的 ' + view.rows.length + ' 家店，还有 ' +
          (view.allRows.length - view.rows.length) +
          ' 家店没摆出来。') + '</div>';
    html += '<button type="button" data-ch390a-act="more" style="' +
      _ch390aBtnStyle(false, _ch390aShowAll) + '">' +
      (_ch390aShowAll ? '收起，只看最要紧的 ' + view.rows.length + ' 家店'
        : '展开全部 ' + view.allRows.length + ' 家店，挨个都能选') +
      '</button>';
  }
  rowsShown.forEach(function (r) {
    var active = r.id === view.selId;
    html += '<div style="box-sizing:border-box;min-width:0;padding:5px 0;' +
      'border-top:1px solid rgba(216,178,106,.28)">';
    html += _ch390aRowHtml(
      (r.eligible ? '▲ ' : '● ') + r.name,
      r.phaseName + (r.bad7 != null
        ? ' · 近七天差评 ' + r.bad7 + ' 条' : ''),
      [[[r.city, r.zone].filter(Boolean).join(' · '),
        r.mgr ? '店长' + r.mgr : '',
        r.rating != null ? '平台评分 ' + r.rating : '平台评分暂缺',
        r.position ? '排位' + r.position : '',
        r.pending != null ? '待处理 ' + r.pending + ' 条' : '',
        r.estLostRevYuan != null && r.estLostRevYuan > 0
          ? '一天约少卖 ' + _ch390aMoney(r.estLostRevYuan) : '']
        .filter(Boolean).join('，'),
       r.lastDay ? '上回' + r.lastTxt + '办过' +
         (r.nextTxt ? '，' + r.nextTxt + '之后再办' : '') : '',
      ].filter(Boolean).join('；'));
    html += '<button type="button" data-ch390a-act="sel|' +
      _ch390aEsc(encodeURIComponent(r.id)) +
      '" aria-pressed="' + (active ? 'true' : 'false') + '" style="' +
      _ch390aBtnStyle(false, active) + '">' +
      (active ? '● 正在看这家' : '◆ 看这家') + ' · ' +
      _ch390aEsc(r.name) + '</button>';
    html += '</div>';
  });
  if (view.sel) {
    html += '<div style="' + _ch390aHeadStyle() + '">☰ ' +
      _ch390aEsc(view.sel.name) + '这一串</div>';
    view.chain.forEach(function (s) {
      html += _ch390aRowHtml(s.label, s.value, '');
      html += '<div style="' + _ch390aSubStyle() + ';padding:2px 0">' +
        _ch390aEsc(s.text) + '</div>';
    });
  }
  view.missing.forEach(function (m) {
    html += '<div style="' + _ch390aSubStyle() + ';padding:2px 0">' +
      _ch390aEsc(m) + '</div>';
  });
  if (view.sel && view.steps) {
    var sel = view.sel;
    html += '<div style="' + _ch390aHeadStyle() + '">¥ 亲手干预 · ' +
      _ch390aEsc(sel.name) + '</div>';
    html += '<div style="margin:4px 0;overflow-wrap:anywhere">' +
      '钱从公司现金出、记在这家店名下；这一笔只记干预本身与当时差评评分，' +
      '不改差评与评分，不替客人退款，一个月后回看当时与眼下对照。' +
      '</div>';
    _ch390aKinds.forEach(function (kind) {
      var step = view.steps[kind];
      var confirming = _ch390aConfirm.indexOf(kind + ':' + sel.id + ':') === 0;
      html += '<div style="display:flex;flex-wrap:wrap;min-width:0">';
      if (confirming) {
        html += '<span style="flex:1 1 220px;min-width:0;margin:4px 0;' +
          'overflow-wrap:anywhere">真要给' + _ch390aEsc(sel.name) +
          '办' + step.kindName + '吗？一共 ' + _ch390aMoney(step.totalYuan) +
          '，钱从公司现金出。</span>';
        html += '<button type="button" data-ch390a-act="yes|' + kind + '|' +
          _ch390aEsc(encodeURIComponent(sel.id)) + '" style="' +
          _ch390aBtnStyle(false, true) + '">¥ 就这样办</button>';
        html += '<button type="button" data-ch390a-act="no" style="' +
          _ch390aBtnStyle(false, false) + '">✦ 再想想</button>';
      } else {
        html += '<button type="button" data-ch390a-act="ask|' + kind + '|' +
          _ch390aEsc(encodeURIComponent(sel.id)) + '"' +
          (step.can ? '' : ' disabled') + ' style="' +
          _ch390aBtnStyle(!step.can, false) + '">¥ ' + step.kindName +
          ' · ' + _ch390aMoney(step.totalYuan) + '</button>';
      }
      html += '</div>';
      html += '<div style="' + _ch390aSubStyle() + ';padding:2px 0">' +
        step.kindName + '，底钱 ' +
        _ch390aMoney(step.baseYuan) + '、跑动花费 ' +
        _ch390aMoney(step.subYuan) + '；' +
        _ch390aEsc(step.why) + '。</div>';
    });
  }
  html += '<div style="' + _ch390aHeadStyle() + '">☰ 一个月回看</div>';
  html += '<div style="margin:4px 0;overflow-wrap:anywhere">' +
    _ch390aEsc(view.review.text) + '</div>';
  if (view.history.length > 6) {
    html += '<div style="' + _ch390aSubStyle() + ';padding:2px 0">' +
      '流水一共 ' + view.history.length + ' 笔，先摆最近 6 笔，还有 ' +
      (view.history.length - 6) + ' 笔更早的没摆出来。</div>';
  }
  view.history.slice(0, 6).forEach(function (e) {
    html += '<div style="' + _ch390aSubStyle() + ';padding:2px 0">' +
      _ch390aEsc(e.text) + '</div>';
  });
  html += '</div>';
  return html;
}
function chain390aBind(root, rerender) {
  if (!root || !root.querySelectorAll) return;
  var done = function (m) {
    _ch390aMsg = m || '';
    if (typeof rerender === 'function') rerender();
    else if (root) { root.innerHTML = chain390aCardHTML(); chain390aBind(root); }
  };
  root.querySelectorAll('[data-ch390a-act]').forEach(function (b) {
    if (b._ch390aBound) return; /* 同一按钮绑两次会点一次办两遍 */
    b._ch390aBound = true;
    b.addEventListener('click', function () {
      var act = String(b.getAttribute('data-ch390a-act') || '');
      var parts = act.split('|');
      var r = null;
      var decode = function (v) {
        try { return decodeURIComponent(v || ''); } catch (e) { return v || ''; }
      };
      if (act === 'more') {
        _ch390aShowAll = !_ch390aShowAll;
        done('');
        return;
      } else if (parts[0] === 'sel') {
        _ch390aSelId = decode(parts[1]);
        _ch390aConfirm = '';
        done('');
        return;
      } else if (parts[0] === 'ask') {
        r = chain390aHelp(decode(parts[2]), parts[1]);
        if (!r || !r.needConfirm) _ch390aConfirm = '';
      } else if (parts[0] === 'yes') {
        r = chain390aHelp(decode(parts[2]), parts[1], true,
          { founderConfirmed: true });
        if (!r || !r.needConfirm) _ch390aConfirm = '';
      } else if (act === 'no') {
        _ch390aConfirm = '';
        done('先不办，钱还留在公司现金里，这家店照原样接外卖单。');
        return;
      }
      done(r && r.msg);
    });
  });
}
/* 总部总览挂载：整张卡摆到眼前，办完事重画。 */
function chain390aMount(el, rerender) {
  if (!el || typeof document === 'undefined' || !document.createElement) return false;
  var card = document.createElement('div');
  card.className = 'miniCard glass';
  card.style.marginBottom = '12px';
  card.innerHTML = '<h4>外卖差评怎么传到账上</h4><div id="chain390aCardBox"></div>';
  el.appendChild(card);
  var box = card.querySelector ? card.querySelector('#chain390aCardBox') : null;
  if (!box) return false;
  var draw = function () {
    box.innerHTML = chain390aCardHTML();
    chain390aBind(box, typeof rerender === 'function' ? rerender : draw);
  };
  draw();
  return true;
}
/* ================= 外卖差评怎么传到账上结束 v3.90 ================= */
