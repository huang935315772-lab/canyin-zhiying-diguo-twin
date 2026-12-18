/* ================= 新菜上架怎么传到账上（sandbox/chain386a.js）v3.86 =================
 * 跨系统完整链新一条：把一道刚上架的新菜，从上架几
 * 天、卖了多少份一路摆到账上——每份挣多少、一天挣多
 * 少，客人打多少分、买不买账，这道菜占菜单一天毛利
 * 几成、摊到每家营业店多少，公司现金与本月利润多少，
 * 上架推一把与后厨备稳两头机会成本摆清，产品研发、
 * 店长后厨、客人、老板四方谁连着谁，一张卡看清；老
 * 板亲手选一件办，钱真从公司现金出、留单号凭证；一
 * 个月后回看当时与眼下对照。
 *   ① 链条只读现账守卫：菜单与菜品库只窥视菜品账原
 *      格（菜名、品类、阶段、上架日子、售价、配方、
 *      食材钱占售价几成、销量、客人打分），门店名单
 *      只窥视门店原格数营业店与日营收；绝不调会补种
 *      子、会清洗的入口，不替别家的账落键。单份食材
 *      钱先照配方现算（与菜单上摆的同一口径，只传配
 *      方不碰菜本身），配方算不出退回账上记着的食材
 *      钱占售价几成换算，两头都读不到明说暂缺。日均
 *      销量近七天有三天以上记录用记录均值，没有用今
 *      日卖出；没人评过的菜打分明说暂缺，不拿菜单平
 *      均冒充这道菜的读数。公司本月利润守卫读成本那
 *      张卡。摊到每家店、占菜单几成都是照现账折算摆
 *      数，明说估算、不另扣现金——真卖多少、真挣多
 *      少由菜品与门店那两本账自己记。哪一环读不到明
 *      说暂缺。
 *   ② 亲手干预两件，选一件办：上架推一把（菜单牌、
 *      店员推荐、首尝小份把客人引到这道新菜跟前，办
 *      事底钱加照这道菜一天营收算的跑动花费，封顶），
 *      或后厨备稳（备料、出餐演练、主料多备一档，卖
 *      起来不断货、出餐不拖，底钱加照一天营收算的花
 *      费，封顶）。还没卖出份数的新菜，跑动花费照一
 *      天先备三十份的营收估，明说估算。先问一句、确
 *      认了才真办。钱只从公司现金一处出（misc 科目、
 *      挂这道菜编号），单号凭证留一笔。这一笔只记干
 *      预本身与办时快照：当时上架天数、阶段、售价、
 *      单份食材钱、日均销量、一天营收与毛利、客人打
 *      分、菜单道数，往后回看与眼下对照。不改售价、
 *      不改销量与打分（真卖多少仍走菜品那条路）、不
 *      改菜单，同一笔钱不在两处算；不保证往后卖爆，
 *      没被选中的菜一分一毫不动。上架超过一个半月的
 *      菜不花这笔钱，日常卖就够。
 *   ③ 防重复花钱：同一道菜隔三十天再办下一回（两件
 *      合算冷却）。上架日子、售价、食材钱或销量暂缺、
 *      这道菜没在菜单上、上架已久、现金不够，整笔不
 *      动并明说为什么。大额另过既有重大事项核对，没
 *      确认之前一分钱不动。
 *   ④ 一个月回看只读现账：每笔记录办时各环读数对眼
 *      下同一道菜各环读数，满没满一个月、哪天回看摆
 *      明；近一个月与再往前一个月办过几回、共花多少
 *      对照。只看变化、不把变化都算到这一笔头上。不
 *      另记一份账。
 * 状态挂 GAME.state.cross.chain386a（随全量克隆进存
 * 档，格式仍为 1），懒种子：只看卡、看链条、选菜都
 * 不落键，第一次真确认干预才落键；旧档没有这一格照
 * 常打开，开局零变化。读档清洗只认白名单字段：记录
 * 须种类对、菜编号与菜名样子对、办时确在上架一个半
 * 月内、售价食材钱销量一天营收毛利照规矩重算对平、
 * 办事花费照规矩重算对平、单号样子对且单号里的日子
 * 与记录日子对得上、日子不在往后，重复单号只留一
 * 笔；先按日子新旧排好再留最近六十笔，公司流水里对
 * 得上凭证的先留，假记录挤不掉真记录；同一道菜挨得
 * 比三十天还近的后到记录不留；每道菜上回日子与次数
 * 一律由留下的记录现算，单独塞进来的假日子不算数、
 * 堵不了真干预。文案只写游戏世界里的事，日期一律年
 * 月日，按钮不小于 44px、带字带形，深玻璃面板浮在
 * 城市之上；行与按钮都能折行、不写死不换行，窄处也
 * 不重叠不裁切。
 * 集成（集成组）：
 *   - 拼版清单加本文件一块，并同步 twin 仓库 sandbox/
 *     镜像再拼版；排在 chain384b.js 之后（菜品账、门
 *     店名单、成本那张卡都守卫读取，未拼入也不报错：
 *     读不到明说暂缺，干预会被婉拒、零副作用）。区块
 *     头尾标记见文件首尾两行；加块时同步把前一区块的
 *     end 改成本文件区块头，本文件区块 end 写后一区
 *     块头；
 *   - 挂载：总部总览加独立容器 chain386aBox，再
 *     chain386aMount(容器) 一行（第二个参数可给整页
 *     重画回调，不给则卡内自重画）；或
 *     chain386aCardHTML() 摆卡 + chain386aBind(root,
 *     rerender) 绑按钮；
 *   - 读档后调 chain386aRestore(存档里的
 *     cross.chain386a，旧档传 undefined 清残留），与
 *     chain384aRestore 同处调用，save.js 照同法加一
 *     行 chain386a（函数不在场时走 _saveForceSubkey
 *     兜底）。只读看现状调 chain386aView()（可传菜编
 *     号或菜名选一道）。动作入口：chain386aHelp(菜编
 *     号, 'push'|'prep') 先问一句、chain386aHelp(菜
 *     编号, 种类, true) 确认真办，或统一走
 *     chain386aAct('push'|'prep', 菜编号, confirmed)。
 * 函数名查重：chain386a / _ch386a 前缀在 sandbox 内无
 * 重名（2026-12-18 grep 核过，node_modules 除外）。 */
var _ch386aParams = {
  coolDays: 30,           /* 同一道菜隔这么久再办下一回 */
  windowDays: 30,         /* 回看对照：近一个月对再往前一个月 */
  entryCap: 60,           /* 干预记录留最近这么多笔 */
  newWindowDays: 45,      /* 上架一个半月内才花这笔钱 */
  freshDays: 7,           /* 刚上架头七天客人图新鲜（与菜品账同规矩） */
  trialServings: 30,      /* 还没卖出份数时照一天先备这么多份估花费 */
  push: { baseYuan: 1800, revPct: 0.10, capYuan: 9000 },
  prep: { baseYuan: 1200, revPct: 0.06, capYuan: 6000 },
  topRows: 8,             /* 卡上摆上架最新的这么多道 */
};
var _ch386aKinds = ['push', 'prep'];
var _ch386aKindNames = { push: '上架推一把', prep: '后厨备稳' };
var _ch386aStageNames = { '新品': '刚上架', '爆款': '卖爆了',
  '稳定': '在售', '衰退': '卖不动了', '试卖中': '试卖中',
  '研发中': '在研', '已下架': '已下架' };
var _ch386aSelId = '';    /* 卡上点选的菜，只存页面变量 */
var _ch386aMsg = '';
var _ch386aConfirm = '';  /* 先问一句时记下种类与菜，只记在眼前 */
var _ch386aShowAll = false; /* 排行展开全部道菜，只存页面变量 */

/* ---------- 小工具 ---------- */
function _ch386aEsc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
  });
}
function _ch386aNum(v, lo, hi, dft) {
  var n = +v;
  if (!isFinite(n)) return dft;
  return Math.max(lo, Math.min(hi, n));
}
function _ch386aRound1(n) { return Math.round((+n || 0) * 10) / 10; }
function _ch386aRound2(n) { return Math.round((+n || 0) * 100) / 100; }
function _ch386aDay() {
  try {
    var d = +GAME.state.time.day;
    if (isFinite(d) && d >= 1 && d <= 100000) return Math.floor(d);
  } catch (e) {}
  try { return (typeof gDay !== 'undefined' && isFinite(+gDay)) ? Math.floor(+gDay) : 214; }
  catch (e) { return 214; }
}
/* 日历锚点：第 1 天 = 2026年5月4日（store.js 唯一来源） */
function _ch386aDate(day) {
  try { if (typeof fmtDate === 'function') return fmtDate(day); } catch (e) {}
  var dt = new Date(2026, 4, 4 + (Math.floor(day) - 1));
  return dt.getFullYear() + '年' + (dt.getMonth() + 1) + '月' + dt.getDate() + '日';
}
function _ch386aYmd(day) {
  var dt = new Date(2026, 4, 4 + (Math.floor(day) - 1));
  try { if (typeof gameDate === 'function') dt = gameDate(day); } catch (e) {}
  return dt.getFullYear() + String(dt.getMonth() + 1).padStart(2, '0') +
    String(dt.getDate()).padStart(2, '0');
}
function _ch386aMoney(yuan) {
  var n = Math.round(+yuan || 0);
  return (n < 0 ? '-¥' : '¥') + Math.abs(n).toLocaleString('zh-CN');
}
function _ch386aYuan2(yuan) {
  var n = _ch386aRound2(yuan);
  return (n < 0 ? '-¥' : '¥') + Math.abs(n).toLocaleString('zh-CN',
    { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}
function _ch386aState() {
  try {
    return (typeof GAME !== 'undefined' && GAME && GAME.state &&
      typeof GAME.state === 'object') ? GAME.state : null;
  } catch (e) { return null; }
}
function _ch386aIsObj(v) { return !!v && typeof v === 'object' && !Array.isArray(v); }
/* 账上读到的数：是有限数才认，读不到返回 null（暂缺，不编） */
function _ch386aReadNum(v, lo, hi) {
  if (typeof v !== 'number' || !isFinite(v)) return null;
  if (v < lo || v > hi) return null;
  return v;
}
function _ch386aCash() {
  var st = _ch386aState();
  var c = st && st.money ? st.money.cash : null;
  return (typeof c === 'number' && isFinite(c)) ? c : null;
}
function _ch386aReject(reason, msg, extra) {
  var r = { ok: false, reason: reason, msg: msg };
  if (extra) Object.keys(extra).forEach(function (k) { r[k] = extra[k]; });
  _ch386aMsg = msg;
  return r;
}
function _ch386aKindId(v) {
  if (_ch386aKinds.indexOf(v) >= 0) return v;
  var hit = null;
  _ch386aKinds.forEach(function (k) {
    if (_ch386aKindNames[k] === v) hit = k;
  });
  return hit;
}
function _ch386aBadId(id) {
  return id == null || String(id) === '' || String(id) === '__proto__' ||
    String(id) === 'constructor' || String(id) === 'prototype' ||
    !/^[\w-]{1,64}$/.test(String(id));
}
/* 办事花费：底钱加照一天营收算的跑动花费，封顶；清洗
 * 时照同一规矩重算对平。 */
function _ch386aCost(kind, basisYuan) {
  var kp = _ch386aParams[kind];
  var rev = Math.max(0, Math.round(+basisYuan || 0));
  var sub = Math.round(rev * kp.revPct / 100) * 100;
  var total = Math.min(kp.capYuan, kp.baseYuan + sub);
  return { baseYuan: kp.baseYuan, subYuan: total - kp.baseYuan,
    totalYuan: total };
}
/* 花费照哪笔营收算：卖出份数了照一天营收，还没卖出照
 * 一天先备三十份估；清洗时照同一规矩重算对平。 */
function _ch386aBasis(price, dayRevYuan) {
  if (dayRevYuan > 0) return Math.round(dayRevYuan);
  return Math.round((+price || 0) * _ch386aParams.trialServings);
}
function _ch386aAgeWord(ageDays) {
  if (ageDays == null) return '上架日子暂缺';
  if (ageDays <= _ch386aParams.freshDays) return '刚上架，客人还图新鲜';
  if (ageDays <= _ch386aParams.newWindowDays) return '上架不久，还在站稳脚跟';
  return '上架已久，日常在售';
}

/* ---------- 状态：懒种子只看不落键、坏档清洗 ---------- */
function _ch386aHasState() {
  try {
    return !!(typeof GAME !== 'undefined' && GAME.state && GAME.state.cross &&
      GAME.state.cross.chain386a &&
      typeof GAME.state.cross.chain386a === 'object' &&
      !Array.isArray(GAME.state.cross.chain386a));
  } catch (e) { return false; }
}
function _ch386aBlank(today) {
  var dishes = {};
  try { Object.setPrototypeOf(dishes, null); } catch (e) {}
  return { v: 1, seq: 0, engagedDay: today, dishes: dishes, entries: [], agg: [] };
}
function _ch386aNextSeq(st0) {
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
 * 上，摘要是干预出口写下的那句，还认得出哪道菜、哪一
 * 件、当时上架几天、一天营收多少；清洗留记录时这类先
 * 留。 */
function _ch386aJournalVerified() {
  var hits = [];
  var st = _ch386aState();
  var journal = st && st.money ? st.money.journal : null;
  if (!Array.isArray(journal)) return hits;
  journal.forEach(function (e) {
    if (!e || typeof e !== 'object') return;
    var memo = String(e.memo || '');
    var kind = memo.indexOf('上架推一把 ') === 0 ? 'push'
      : memo.indexOf('后厨备稳 ') === 0 ? 'prep' : '';
    if (!kind) return;
    var m = /ND-(\d{8})-(\d{3,9})(?!\d)/.exec(memo);
    if (!m) return;
    var hM = / 上架 (\d+) 天 一天营收 ¥([\d,]+)（单号 /.exec(memo);
    var biz = (e.bizRef && typeof e.bizRef === 'object' &&
      !Array.isArray(e.bizRef)) ? e.bizRef : null;
    if (!biz || biz.type !== 'chain386a' || biz.id == null) return;
    hits.push({
      docNo: m[0], kind: kind,
      day: Math.floor(_ch386aNum(e.day, 0, 100000, 0)),
      amountYuan: Math.round(-_ch386aNum(e.amountC, -10000000000000, 0, 0) / 100),
      ageDays: hM ? +hM[1] : null,
      dayRevYuan: hM ? +hM[2].replace(/,/g, '') : null,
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
    if (!biz || biz.type !== 'chain386a' || biz.id == null) return;
    var amt = _ch386aNum(e.amountC, 0, 10000000000000, 0);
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
function _ch386aJournalCovered(day) {
  var st = _ch386aState();
  var money = st && _ch386aIsObj(st.money) ? st.money : null;
  if (!money || !Array.isArray(money.journal)) return false;
  try {
    if (typeof LEDGER === 'undefined' || !LEDGER ||
        typeof LEDGER.post !== 'function') return false;
  } catch (e) { return false; }
  var dropped = +money.journalDroppedDay;
  return !(isFinite(dropped) && dropped >= day);
}
/* 坏档清洗：只认白名单字段。记录须种类对、菜编号与菜
 * 名样子对、办时确在上架一个半月内、售价食材钱销量
 * 一天营收毛利与办事花费照规矩重算对平、单号样子对
 * 且单号里的日子与记录日子对得上、日子不在往后。合
 * 格记录先全筛出来再排新旧截断，前面堆多少垃圾也挤
 * 不掉真记录；重复单号在流水验真排序之后才去重，同
 * 单号优先留流水对得上的那笔。同一道菜挨得比三十天
 * 还近的后到记录不留；每道菜上回日子与次数由留下的
 * 记录现算，单独塞的假日子不算数。只清洗已有状态，
 * 不给旧档添格。 */
function _ch386aClean(st) {
  if (!st || typeof st !== 'object' || Array.isArray(st)) return null;
  var today = _ch386aDay();
  var P = _ch386aParams;
  var hits = _ch386aJournalVerified();
  var entries = [];
  (Array.isArray(st.entries) ? st.entries : [])
    .forEach(function (o) {
      if (!o || typeof o !== 'object' || Array.isArray(o)) return;
      var kind = _ch386aKindId(o.kind);
      if (!kind || _ch386aBadId(o.dishId)) return;
      var dishName = String(o.dishName || '').trim();
      if (!dishName || dishName.length > 40 || /[<>]/.test(dishName)) return;
      var opt = function (v, lo, hi, round1) {
        if (v == null) return null;
        var n = _ch386aReadNum(v, lo, hi);
        if (n == null) return undefined;
        return round1 ? _ch386aRound1(n) : Math.round(n);
      };
      var ageDays = opt(o.ageDaysBefore, 0, 100000, false);
      var rating = opt(o.ratingBefore, 0, 5, true);
      var menuCount = opt(o.menuCountBefore, 0, 10000, false);
      if (ageDays === undefined || ageDays == null ||
          rating === undefined || menuCount === undefined) return;
      /* 办时须确在上架一个半月内，上架已久还花钱的记录是假的 */
      if (ageDays > P.newWindowDays) return;
      var stage = String(o.stageBefore || '').slice(0, 12);
      if (['新品', '爆款', '稳定', '衰退'].indexOf(stage) < 0) return;
      var price = _ch386aRound2(_ch386aNum(o.priceBefore, 0, 10000, 0));
      var unitCost = _ch386aRound2(_ch386aNum(o.unitCostBefore, 0, 10000, 0));
      var avgSold = _ch386aRound1(_ch386aNum(o.avgSoldBefore, -1, 1000000, -1));
      if (!(price > 0) || !(unitCost > 0) || avgSold < 0) return;
      var dayRev = Math.round(avgSold * price);
      var dayMargin = Math.round(avgSold * _ch386aRound2(price - unitCost));
      if (Math.round(_ch386aNum(o.dayRevBefore, -1e12, 1e12, -1)) !== dayRev ||
          Math.round(_ch386aNum(o.dayMarginBefore, -1e12, 1e12, 1e12)) !== dayMargin) return;
      var basis = _ch386aBasis(price, dayRev);
      if (Math.round(_ch386aNum(o.basisYuan, 0, 1e12, 0)) !== basis) return;
      var cost = _ch386aCost(kind, basis);
      if (Math.round(_ch386aNum(o.baseYuan, 0, 1e12, 0)) !== cost.baseYuan ||
          Math.round(_ch386aNum(o.subYuan, 0, 1e12, 0)) !== cost.subYuan ||
          Math.round(_ch386aNum(o.totalYuan, 0, 1e12, 0)) !== cost.totalYuan) return;
      var day = Math.round(_ch386aNum(o.day, 0, 100000, 0));
      if (!(day >= 1) || day > today) return;
      var docNo = String(o.docNo || '');
      var m = /^ND-(\d{8})-(\d{3,9})$/.exec(docNo);
      if (!m || m[1] !== _ch386aYmd(day)) return;
      entries.push({
        id: 'chain386a-' + (+m[2]), docNo: docNo, kind: kind,
        kindName: _ch386aKindNames[kind],
        dishId: String(o.dishId), dishName: dishName,
        ageDaysBefore: ageDays, stageBefore: stage,
        priceBefore: price, unitCostBefore: unitCost,
        avgSoldBefore: avgSold, dayRevBefore: dayRev,
        dayMarginBefore: dayMargin, ratingBefore: rating,
        menuCountBefore: menuCount, basisYuan: basis,
        baseYuan: cost.baseYuan, subYuan: cost.subYuan,
        totalYuan: cost.totalYuan,
        day: day, basis: String(o.basis || '').slice(0, 240),
        seqNo: +m[2], verified: false,
      });
    });
  /* 公司流水一笔只认一笔记录：认领绑流水上的 bizRef
   * （菜编号对上）加单号、日子、金额、摘要里的种类、
   * 上架天数与一天营收，假记录换一道菜、换个种类抢不
   * 到真记录那笔流水；认领次序按记录内容定死，不靠存
   * 档里摆的先后。 */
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
          bucket[i].bizId === e.dishId && bucket[i].kind === e.kind &&
          bucket[i].ageDays === e.ageDaysBefore &&
          bucket[i].dayRevYuan === e.dayRevBefore) {
        bucket.splice(i, 1);
        e.verified = true;
        break;
      }
    }
  });
  entries.forEach(function (e) { delete e._sortKey; });
  entries = entries.filter(function (e) {
    return e.verified || !_ch386aJournalCovered(e.day);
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
  /* 截断先保每道菜最近一笔、至多留上限四倍：菜多记
   * 录多时，旧记录再多也挤不掉某道菜上回办理的日子、
   * 让冷却提前失效；其余记录再照上限补。 */
  var latestByDish = Object.create(null);
  entries.forEach(function (e) {
    var cur = latestByDish[e.dishId];
    if (!cur || e.day > cur.day ||
        (e.day === cur.day && e.seqNo > cur.seqNo)) {
      latestByDish[e.dishId] = e;
    }
  });
  /* 每家最近一笔至多留上限四倍：按已排好的先后（验真
   * 在前、日子新在前）取，坏档塞十万家也放大不了。 */
  var kept = [];
  var keptSet = new Set();
  var keptDays = Object.create(null);
  var keepOne = function (e) {
    kept.push(e); keptSet.add(e);
    (keptDays[e.dishId] || (keptDays[e.dishId] = [])).push(e.day);
  };
  entries.forEach(function (e) {
    if (kept.length >= P.entryCap * 4) return;
    if (latestByDish[e.dishId] === e) keepOne(e);
  });
  entries.forEach(function (e) {
    if (kept.length >= P.entryCap || keptSet.has(e)) return;
    var days = keptDays[e.dishId] || [];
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
  var dishRecs = {};
  try { Object.setPrototypeOf(dishRecs, null); } catch (e) {}
  var seq = 0;
  entries.forEach(function (e) {
    seq = Math.max(seq, e.seqNo);
    var rec = dishRecs[e.dishId] ||
      (dishRecs[e.dishId] = { dishId: e.dishId, lastDay: 0, count: 0 });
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
  var _st425 = _ch386aState();
  var _mo425 = _st425 && _ch386aIsObj(_st425.money) ? _st425.money : null;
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
      Math.round(_ch386aNum(st.engagedDay, 0, 100000, 0))),
    dishes: dishRecs, entries: entries, agg: _agg425,
  };
}
function _ch386aPeek() {
  if (!_ch386aHasState()) return null;
  try {
    var clean = _ch386aClean(GAME.state.cross.chain386a);
    if (clean) GAME.state.cross.chain386a = clean;
    return clean;
  } catch (e) { return null; }
}
function _ch386aEnsure() {
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return null;
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object' ||
      Array.isArray(GAME.state.cross)) {
    GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  if (!_ch386aHasState()) GAME.state.cross.chain386a = _ch386aBlank(_ch386aDay());
  return _ch386aPeek();
}
/* 读档后以存档为准：传存档里的 chain386a，旧档传
 * undefined 删掉残留，不串档。 */
function chain386aRestore(saved) {
  if (arguments.length === 0) return _ch386aPeek();
  _ch386aMsg = ''; _ch386aConfirm = ''; _ch386aSelId = '';
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return null;
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object' ||
      Array.isArray(GAME.state.cross)) {
    GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  if (saved && typeof saved === 'object' && !Array.isArray(saved)) {
    GAME.state.cross.chain386a =
      _ch386aClean(JSON.parse(JSON.stringify(saved)));
  } else {
    delete GAME.state.cross.chain386a;
  }
  return _ch386aPeek();
}

/* ---------- 读现账（只读，不落键、不替别家的账落键） ---------- */
/* 单份食材钱：配方在场按配方现算（与菜单上摆的食材钱
 * 同一口径，只传配方不碰菜本身）；配方不在场、算出来
 * 是零（食材价还没记上），退回账上记着的食材钱占售价
 * 几成换算；两头都读不到返回 null 明说暂缺，不编。 */
function _ch386aUnitCost(d, price, today) {
  if (Array.isArray(d.recipe) && d.recipe.length &&
      typeof dishUnitCost === 'function') {
    try {
      var v = dishUnitCost({ recipe: d.recipe }, today);
      if (typeof v === 'number' && isFinite(v) && v > 0) {
        return _ch386aRound2(Math.min(v, 10000));
      }
    } catch (e) {}
  }
  var rate = +d.costRate;
  if (price != null && price > 0 && isFinite(rate) && rate > 0 && rate <= 3) {
    return _ch386aRound2(Math.min(price * rate, 10000));
  }
  return null;
}
/* 日均销量：近七天有三天以上记录用记录均值，没有用今
 * 日卖出（与菜单上同一口径）；两头都读不到暂缺。 */
function _ch386aAvgSold(d) {
  if (Array.isArray(d.hist)) {
    var rows = d.hist.slice(-7).filter(function (h) {
      return _ch386aIsObj(h) && _ch386aReadNum(h.sold, 0, 1000000) != null;
    });
    if (rows.length >= 3) {
      var sum = rows.reduce(function (n, h) { return n + (+h.sold); }, 0);
      return _ch386aRound1(sum / rows.length);
    }
  }
  var today = _ch386aReadNum(d.soldToday, 0, 1000000);
  return today == null ? null : _ch386aRound1(today);
}
/* 营业店与日营收：只窥视门店名单原格，账还没摆上桌
 * 返回暂缺，不编门店数。 */
function _ch386aStores() {
  var st = _ch386aState();
  var list = st && _ch386aIsObj(st.stores) && Array.isArray(st.stores.list)
    ? st.stores.list : null;
  if (!list) return { known: false, openCount: null, totalDailyRevYuan: null };
  var open = list.filter(function (s) {
    return _ch386aIsObj(s) && (!s.status || s.status === '营业中');
  });
  var rev = 0, revKnown = 0;
  open.forEach(function (s) {
    var ld = _ch386aIsObj(s.lastDay) ? s.lastDay : {};
    var v = _ch386aReadNum(ld.revenue, 0, 100000000);
    if (!(v > 0)) v = _ch386aReadNum(s.revenue, 0, 100000000);
    if (v > 0) { rev += v; revKnown++; }
  });
  return { known: true, openCount: open.length,
    totalDailyRevYuan: revKnown ? Math.round(rev) : null };
}
/* 公司本月利润：守卫读成本那张卡的公司口径，读不到明
 * 说暂缺，不编利润。 */
function _ch386aCompanyProfit() {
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
/* 菜单上在卖的菜逐道读：上架几天、卖多少、每份挣多
 * 少、客人打多少分。账不在场返回空排行并明说暂缺，
 * 绝不调会补种子的入口。 */
function _ch386aBook(today, st) {
  var state = _ch386aState();
  var book0 = state && _ch386aIsObj(state.dishes) ? state.dishes : null;
  var book = { known: false, rows: [], menuCount: null,
    libraryCount: null, newCount: 0, dayMarginTotal: null,
    dayRevTotal: null, avgRating: null, missing: [] };
  if (!book0 || !Array.isArray(book0.library) || !Array.isArray(book0.menu)) {
    book.missing = ['菜单', '上架日子', '售价', '销量'];
    return book;
  }
  book.libraryCount = book0.library.length;
  var byId = Object.create(null);
  book0.library.forEach(function (d) {
    if (_ch386aIsObj(d) && d.id != null && String(d.id)) {
      byId[String(d.id)] = d;
    }
  });
  var seen = Object.create(null);
  var marginSum = 0, marginKnown = 0, revSum = 0, revKnown = 0;
  var ratingSum = 0, ratingKnown = 0;
  book0.menu.slice(0, 200).forEach(function (id) {
    var key = String(id);
    if (seen[key]) return;
    seen[key] = true;
    var d = byId[key];
    if (!d) return;
    var price0 = _ch386aReadNum(d.price, 0, 10000);
    var price = (price0 != null && price0 > 0)
      ? _ch386aRound2(price0) : null;
    var unitCost = _ch386aUnitCost(d, price, today);
    var unitMargin = (price != null && unitCost != null)
      ? _ch386aRound2(price - unitCost) : null;
    var avgSold = _ch386aAvgSold(d);
    var onDay0 = _ch386aReadNum(d.onDay, 1, 100000);
    var onDay = (onDay0 != null && Math.floor(onDay0) <= today)
      ? Math.floor(onDay0) : null;
    var ageDays = onDay == null ? null : today - onDay;
    var ratingCnt0 = _ch386aReadNum(d.ratingCnt, 0, 100000000);
    var rating0 = _ch386aReadNum(d.rating, 0, 5);
    var rating = (ratingCnt0 > 0 && rating0 != null && rating0 > 0)
      ? _ch386aRound1(rating0) : null;
    var rawName = String(d.name || '').trim().slice(0, 40);
    var stage = String(d.stage || '').trim().slice(0, 12);
    var row = {
      dishId: key, rawId: d.id,
      name: rawName || '没名字的菜',
      nameOk: !!rawName && !/[<>]/.test(rawName),
      cat: String(d.cat || '').trim().slice(0, 12),
      stage: stage,
      stageName: _ch386aStageNames[stage] || stage || '在售',
      onDay: onDay, onTxt: onDay == null ? '' : _ch386aDate(onDay),
      ageDays: ageDays, ageWord: _ch386aAgeWord(ageDays),
      isNew: ageDays != null && ageDays <= _ch386aParams.newWindowDays,
      price: price, unitCost: unitCost, unitMargin: unitMargin,
      costRatePct: (price != null && unitCost != null)
        ? _ch386aRound1(unitCost / price * 100) : null,
      marginRate: (price != null && unitMargin != null)
        ? _ch386aRound1(unitMargin / price * 100) : null,
      avgSold: avgSold,
      soldToday: _ch386aReadNum(d.soldToday, 0, 1000000) == null
        ? null : Math.round(d.soldToday),
      soldTotal: _ch386aReadNum(d.soldTotal, 0, 100000000) == null
        ? null : Math.round(d.soldTotal),
      dayRevYuan: (avgSold != null && price != null)
        ? Math.round(avgSold * price) : null,
      dayMarginYuan: (avgSold != null && unitMargin != null)
        ? Math.round(avgSold * unitMargin) : null,
      rating: rating,
      ratingCnt: ratingCnt0 == null ? null : Math.round(ratingCnt0),
      inRd: !!(_ch386aIsObj(d.rd) && d.rd.result === '在研'),
      basisYuan: (price != null && avgSold != null)
        ? _ch386aBasis(price, Math.round(avgSold * price)) : null,
      helpCount: 0, lastDay: 0, lastTxt: '', nextDay: 0, nextTxt: '',
      missing: [],
    };
    if (row.ageDays == null) row.missing.push('上架日子');
    if (row.price == null) row.missing.push('售价');
    if (row.unitCost == null) row.missing.push('单份食材钱');
    if (row.avgSold == null) row.missing.push('销量');
    if (row.rating == null) row.missing.push('客人打分');
    var rec = st && st.dishes ? st.dishes[key] : null;
    if (rec) {
      row.helpCount = rec.count;
      row.lastDay = rec.lastDay;
      row.lastTxt = rec.lastDay ? _ch386aDate(rec.lastDay) : '';
      row.nextDay = rec.lastDay ? rec.lastDay + _ch386aParams.coolDays : 0;
      row.nextTxt = row.nextDay > today ? _ch386aDate(row.nextDay) : '';
    }
    if (row.dayMarginYuan != null) { marginSum += row.dayMarginYuan; marginKnown++; }
    if (row.dayRevYuan != null) { revSum += row.dayRevYuan; revKnown++; }
    if (row.rating != null) { ratingSum += row.rating; ratingKnown++; }
    if (row.isNew) book.newCount++;
    book.rows.push(row);
  });
  book.menuCount = book.rows.length;
  book.known = book.menuCount > 0;
  if (marginKnown) book.dayMarginTotal = marginSum;
  if (revKnown) book.dayRevTotal = revSum;
  if (ratingKnown) book.avgRating = _ch386aRound1(ratingSum / ratingKnown);
  /* 上架最新的排最前，上架日子暂缺的排后面 */
  book.rows.sort(function (a, b) {
    var aa = a.ageDays == null ? 999999 : a.ageDays;
    var bb = b.ageDays == null ? 999999 : b.ageDays;
    if (aa !== bb) return aa - bb;
    return (b.dayMarginYuan || 0) - (a.dayMarginYuan || 0);
  });
  if (!book.menuCount) book.missing.push('菜单上在卖的菜');
  else {
    if (book.rows.some(function (r) { return r.ageDays == null; })) {
      book.missing.push('有菜的上架日子');
    }
    if (book.rows.some(function (r) { return r.price == null; })) {
      book.missing.push('有菜的售价');
    }
    if (book.rows.some(function (r) { return r.avgSold == null; })) {
      book.missing.push('有菜的销量');
    }
  }
  return book;
}
/* 干预一回的账：照一天营收算办事花费，能不能办、为什
 * 么不能，都在这里说清。 */
function _ch386aStep(row, kind, today, cash) {
  var cost = row && row.basisYuan > 0
    ? _ch386aCost(kind, row.basisYuan)
    : { baseYuan: _ch386aParams[kind].baseYuan, subYuan: 0, totalYuan: 0 };
  var why = '';
  if (!row) why = '菜单上没认出这道菜';
  else if (_ch386aBadId(row.dishId) || !row.nameOk) {
    why = '这道菜的编号或名字暂缺，先把菜品账记细了再办';
  } else if (row.ageDays == null) {
    why = '「' + row.name + '」上架日子暂缺，是不是新菜先定不了，不凭空花钱';
  } else if (!row.isNew) {
    why = '「' + row.name + '」' + row.onTxt + '上架、已经 ' +
      row.ageDays + ' 天了，眼下' + _ch386aKindNames[kind] +
      '是白花钱，日常卖就够了';
  } else if (['新品', '爆款', '稳定', '衰退'].indexOf(row.stage) < 0) {
    why = '「' + row.name + '」眼下是' + row.stageName +
      '，还没正式上架开卖，等上架了再办';
  } else if (row.inRd) {
    why = '「' + row.name + '」正研发回炉，同一道菜不折腾两遍，等回炉完了再办';
  } else if (row.price == null || row.unitCost == null ||
      !(row.unitCost > 0) || row.avgSold == null) {
    why = '「' + row.name + '」的售价、单份食材钱、销量有一格暂缺，' +
      '先把账记细了再办，免得闭着眼睛推';
  } else if (row.nextDay > today) {
    why = '上回' + row.lastTxt + '刚给这道菜办过，' +
      row.nextTxt + '之后再办下一回';
  } else if (cash == null) why = '公司现金的账还没对上，先不办';
  else if (cash < cost.totalYuan) {
    why = '这一回要花 ' + _ch386aMoney(cost.totalYuan) +
      '，公司现金只有 ' + _ch386aMoney(cash) + '，还差 ' +
      _ch386aMoney(cost.totalYuan - cash);
  }
  return {
    kind: kind, kindName: _ch386aKindNames[kind],
    baseYuan: cost.baseYuan, subYuan: cost.subYuan,
    totalYuan: cost.totalYuan, basisYuan: row ? row.basisYuan : null,
    can: !why, why: why || '现在就可以办',
  };
}
/* 选中新菜的链条逐环摆：每一环读数与一句话，读不到明
 * 说暂缺；机会成本与四方关系各占一环。 */
function _ch386aChain(row, group) {
  var steps = [];
  if (!row) return steps;
  /* 一、上架几天 */
  var launchText;
  if (row.ageDays == null) {
    launchText = '「' + row.name + '」上架日子暂缺：菜单上摆着，' +
      '哪天摆上去的没记，不编新旧；上架日子记进来这里就会摆出来。';
  } else {
    launchText = '「' + row.name + '」' + (row.cat ? '是' + row.cat + '，' : '') +
      row.onTxt + '上架开卖，到今天 ' + row.ageDays + ' 天（' +
      row.stageName + '）。' +
      (row.ageDays <= _ch386aParams.freshDays
        ? '刚上架头七天客人图新鲜，愿意先尝一口，这阵子卖得好不好，' +
          '一半看菜、一半看客人有没有瞧见它。'
        : row.isNew
          ? '新鲜劲过了，客人开始照口味与价钱复购，站不站得稳就看这阵子。'
          : '上架已经一个半月往上，新鲜劲早过了，靠的是回头客与口碑。') +
      '菜单上眼下 ' + group.menuCount + ' 道菜在卖，上架一个半月内的新菜 ' +
      group.newCount + ' 道，菜单位子就这么多，新菜占一位，老菜就少一位。';
  }
  steps.push({ key: 'launch', label: '一、上架几天了',
    known: row.ageDays != null,
    value: row.ageDays == null ? '暂缺'
      : '上架 ' + row.ageDays + ' 天 · ' + row.stageName,
    text: launchText });
  /* 二、卖了多少 */
  var soldText;
  if (row.avgSold == null || row.price == null) {
    soldText = '「' + row.name + '」销量或售价暂缺，一天卖多少份、' +
      '卖多少钱先算不了，不拿零冒充。';
  } else {
    soldText = '「' + row.name + '」售价 ' + _ch386aYuan2(row.price) +
      '，日均卖约 ' + row.avgSold + ' 份' +
      (row.soldToday != null ? '（今日卖了 ' + row.soldToday + ' 份）' : '') +
      (row.soldTotal != null ? '，上架以来一共卖了 ' + row.soldTotal + ' 份' : '') +
      '，一天营收约 ' + _ch386aMoney(row.dayRevYuan) +
      (group.dayRevTotal > 0
        ? '，约占菜单一天营收的 ' +
          _ch386aRound1(row.dayRevYuan / group.dayRevTotal * 100) + '%（估算）'
        : '') +
      '。' + (row.avgSold > 0
        ? '卖出去的每一份，都先占后厨一份工时、一份主料，卖得越快备料越要跟上。'
        : '还没卖出份数，客人要么没瞧见它，要么瞧见了没下手。');
  }
  steps.push({ key: 'sales', label: '二、卖了多少份',
    known: row.avgSold != null && row.price != null,
    value: row.dayRevYuan == null ? '暂缺'
      : '日均 ' + row.avgSold + ' 份 · ' + _ch386aMoney(row.dayRevYuan),
    text: soldText });
  /* 三、每份挣多少 */
  var marginText;
  if (row.unitMargin == null || row.dayMarginYuan == null) {
    marginText = '「' + row.name + '」单份食材钱或销量暂缺，每份剩多少、' +
      '一天挣多少先算不了，不编毛利。';
  } else {
    marginText = '「' + row.name + '」每份食材钱约 ' +
      _ch386aYuan2(row.unitCost) + '（占售价约 ' + row.costRatePct +
      '%），每份剩约 ' + _ch386aYuan2(row.unitMargin) + '，毛利率约 ' +
      row.marginRate + '%；照日均 ' + row.avgSold + ' 份算，一天毛利约 ' +
      _ch386aMoney(row.dayMarginYuan) +
      (group.dayMarginTotal > 0
        ? '，约占菜单一天毛利的 ' +
          _ch386aRound1(row.dayMarginYuan / group.dayMarginTotal * 100) +
          '%（估算）' : '') +
      '。' + (row.unitMargin < 0
        ? '卖一份亏一份，卖得越多亏得越快，先看售价与食材钱哪头不对。'
        : row.costRatePct > 50
          ? '食材钱占售价过半，毛利过薄，推得再热闹也剩不下多少。'
          : '毛利还站得住，卖多一份就多剩一份，值得让更多客人瞧见。') +
      '真挣多少由菜品与门店那两本账记，这里不另扣现金。';
  }
  steps.push({ key: 'margin', label: '三、每份挣多少',
    known: row.dayMarginYuan != null,
    value: row.dayMarginYuan == null ? '暂缺'
      : '一天毛利约 ' + _ch386aMoney(row.dayMarginYuan),
    text: marginText });
  /* 四、客人买不买账 */
  var ratingText;
  if (row.rating == null) {
    ratingText = '「' + row.name + '」客人打分暂缺：还没人评过，' +
      '合不合口味先说不准，不拿菜单平均冒充这道菜的读数' +
      (group.avgRating != null
        ? '（菜单上有打分的菜平均约 ' + group.avgRating + ' 分，只作对照）'
        : '') + '。';
  } else {
    ratingText = '「' + row.name + '」客人打约 ' + row.rating + ' 分（' +
      row.ratingCnt + ' 人评过）' +
      (group.avgRating != null
        ? '，菜单上有打分的菜平均约 ' + group.avgRating + ' 分' : '') +
      '。' + (row.rating >= 4.5
        ? '口碑已经立起来了，客人愿意替它说话，推一把容易卖爆，后厨别断货。'
        : row.rating >= 4
          ? '口碑不差，差的是更多客人先尝到它，尝过的人里会留下一批回头客。'
          : '打分偏低，客人尝过不回头，推得越用力，差评传得越快，先看口味与价钱。');
  }
  steps.push({ key: 'rating', label: '四、客人买不买账',
    known: row.rating != null,
    value: row.rating == null ? '暂缺' : '打分 ' + row.rating,
    text: ratingText });
  /* 五、传到门店与集团账 */
  var moneyText;
  if (row.dayMarginYuan == null) {
    moneyText = '「' + row.name + '」一天毛利暂缺，传到账上多少先算不了；' +
      '公司现金眼下 ' +
      (group.cashYuan == null ? '暂缺' : _ch386aMoney(group.cashYuan)) +
      '。销量与食材钱记进来这里就会摆出来。';
  } else {
    moneyText = '「' + row.name + '」一天毛利约 ' +
      _ch386aMoney(row.dayMarginYuan) +
      (group.openCount > 0
        ? '，摊到 ' + group.openCount + ' 家营业店，每家一天约 ' +
          _ch386aMoney(row.dayMarginYuan / group.openCount) + '（估算）'
        : '，营业店数暂缺，摊到每家多少先算不了') +
      (group.totalDailyRevYuan != null
        ? '；各家店一天营收合计约 ' + _ch386aMoney(group.totalDailyRevYuan)
        : '；各家店日营收暂缺') +
      '。公司现金眼下 ' +
      (group.cashYuan == null ? '暂缺' : _ch386aMoney(group.cashYuan)) +
      (group.companyProfit
        ? '，' + (group.companyProfit.ymTxt || '本月') + '公司利润约 ' +
          _ch386aMoney(group.companyProfit.profitYuan)
        : '，公司本月利润暂缺') +
      '。一道新菜先动菜单的毛利，再动每家店的营收与后厨备料，' +
      '最后才在公司利润与现金里见分晓；卖不动还占着菜单位子，' +
      '老菜少卖的那截也算它的账。';
  }
  steps.push({ key: 'money', label: '五、传到门店与集团账',
    known: row.dayMarginYuan != null,
    value: row.dayMarginYuan == null ? '暂缺'
      : '一天毛利约 ' + _ch386aMoney(row.dayMarginYuan),
    text: moneyText });
  /* 六、机会成本 */
  var pushCost = row.basisYuan > 0
    ? _ch386aCost('push', row.basisYuan).totalYuan : null;
  var prepCost = row.basisYuan > 0
    ? _ch386aCost('prep', row.basisYuan).totalYuan : null;
  var oppText;
  if (pushCost == null || row.ageDays == null) {
    oppText = '上架日子、售价或销量暂缺，上架推一把与后厨备稳哪头划算' +
      '先算不了；现金先留在公司账上，等账记进来再比。';
  } else if (!row.isNew) {
    oppText = '上架已经 ' + row.ageDays + ' 天，上架推一把要花 ' +
      _ch386aMoney(pushCost) + '、后厨备稳 ' + _ch386aMoney(prepCost) +
      '，眼下都是白花钱；现金留着，等下一道新菜上架再比。';
  } else {
    oppText = '上架推一把眼下要花 ' + _ch386aMoney(pushCost) +
      '，现金先出去这一截，换的是更多客人先瞧见、先尝到这道新菜；' +
      '后厨备稳花 ' + _ch386aMoney(prepCost) +
      '，便宜些，卖起来不断货、出餐不拖，口碑不砸在等待上。' +
      '什么都不办' +
      (row.dayMarginYuan != null
        ? '，这道菜一天毛利约 ' + _ch386aMoney(row.dayMarginYuan) +
          ' 照现样走' : '') +
      (row.rating != null && row.rating < 4
        ? '；打分偏低时推一把要慎重，差评传得比客人快' : '') +
      '；推一把跟这道菜一天营收比约是 ' +
      _ch386aRound1(pushCost / Math.max(1, row.basisYuan) * 100) +
      '%。哪头划算，看上架几天、卖了多少、打分多少、现金眼下紧不紧。' +
      '真卖多少仍走菜品那条路，这一笔不重复算。';
  }
  steps.push({ key: 'opportunity', label: '六、推一把还是后厨备稳',
    known: pushCost != null && row.ageDays != null,
    value: row.dayMarginYuan != null
      ? '一天毛利约 ' + _ch386aMoney(row.dayMarginYuan) : '暂缺',
    text: oppText });
  /* 七、四方关系 */
  steps.push({ key: 'people', label: '七、谁和谁连着', known: true,
    value: row.name,
    text: '产品研发把菜做出来、定价上架，口味与食材钱在他们手里见分晓；' +
      '各家店店长与后厨备料出餐，备少了断货、备多了损耗，出餐慢了客人' +
      '等不及；客人尝过打分、决定回不回头，口碑传开又劝来或劝退下一批；' +
      '老板亲手定上架推一把还是后厨备稳。新菜先动的是菜单位子，跟着动' +
      '的是销量与打分，再往后才是每家店营收、公司利润与现金；拖着不理，' +
      '新鲜劲过了还没站稳，这道菜就成了菜单上的摆设。' });
  return steps;
}
/* ---------- 一个月回看：办时各环读数对眼下同一道菜 ---------- */
function _ch386aEntryView(e, rowById, today) {
  var row = rowById[e.dishId] || null;
  var dueDay = e.day + _ch386aParams.windowDays;
  var cmp = function (label, before, now) {
    if (before == null && now == null) return '';
    return label + '办时' + (before == null ? '暂缺' : before) +
      '、眼下' + (now == null ? '暂缺' : now);
  };
  var parts = [
    cmp('上架天数', e.ageDaysBefore + ' 天',
      row && row.ageDays != null ? row.ageDays + ' 天' : null),
    cmp('阶段', _ch386aStageNames[e.stageBefore] || e.stageBefore,
      row ? row.stageName : null),
    cmp('日均销量', e.avgSoldBefore + ' 份',
      row && row.avgSold != null ? row.avgSold + ' 份' : null),
    cmp('一天营收', _ch386aMoney(e.dayRevBefore),
      row && row.dayRevYuan != null ? _ch386aMoney(row.dayRevYuan) : null),
    cmp('一天毛利', _ch386aMoney(e.dayMarginBefore),
      row && row.dayMarginYuan != null ? _ch386aMoney(row.dayMarginYuan) : null),
    cmp('客人打分', e.ratingBefore,
      row && row.rating != null ? row.rating : null),
  ].filter(Boolean);
  var text = _ch386aDate(e.day) + '给「' + e.dishName + '」办了' + e.kindName +
    '（单号 ' + e.docNo + '），花了' +
    _ch386aMoney(e.totalYuan) + '；' + parts.join('；') +
    (!row ? '。这道菜眼下不在菜单上，变化先对照不了。'
      : today >= dueDay
        ? '。已经满一个月，变化只对照，不都算到这一笔头上。'
        : '。还没满一个月，' + _ch386aDate(dueDay) + '再回看，变化只对照。');
  return {
    docNo: e.docNo, kind: e.kind, kindName: e.kindName,
    dishId: e.dishId, dishName: e.dishName,
    ageDaysBefore: e.ageDaysBefore,
    ageDaysNow: row ? row.ageDays : null,
    stageBefore: e.stageBefore, stageNow: row ? row.stage : null,
    avgSoldBefore: e.avgSoldBefore, avgSoldNow: row ? row.avgSold : null,
    dayRevBefore: e.dayRevBefore, dayRevNow: row ? row.dayRevYuan : null,
    dayMarginBefore: e.dayMarginBefore,
    dayMarginNow: row ? row.dayMarginYuan : null,
    ratingBefore: e.ratingBefore, ratingNow: row ? row.rating : null,
    totalYuan: e.totalYuan, day: e.day, dateTxt: _ch386aDate(e.day),
    dueTxt: _ch386aDate(dueDay), due: today >= dueDay,
    text: text,
  };
}
function _ch386aReview(st, rowById, today) {
  var P = _ch386aParams;
  var history = st ? st.entries.map(function (e) {
    return _ch386aEntryView(e, rowById, today);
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
      _ch386aMoney(recent.totalYuan) + '；再往前一个月办过' +
      earlier.count + '回，共花' + _ch386aMoney(earlier.totalYuan) +
      '。每回办时上架几天、卖多少、一天毛利多少，眼下各是多少，' +
      '都在下面对照。'
    : '近一个月还没亲手给哪道新菜办上架推一把或后厨备稳' +
      (earlier.count
        ? '；再往前一个月办过' + earlier.count + '回，共花' +
          _ch386aMoney(earlier.totalYuan) + '。'
        : '；哪道新菜刚上架，就亲手办一回，一个月后回看。');
  return { recent: recent, earlier: earlier, text: text, history: history };
}

/* ---------- 只读现状 ---------- */
function chain386aView(selId) {
  var P = _ch386aParams;
  var today = _ch386aDay();
  var cash = _ch386aCash();
  var st = _ch386aPeek();
  var book = _ch386aBook(today, st);
  var stores = _ch386aStores();
  var rowById = Object.create(null);
  book.rows.forEach(function (r) { rowById[r.dishId] = r; });
  var group = {
    cashYuan: cash,
    menuKnown: book.known,
    menuCount: book.menuCount, libraryCount: book.libraryCount,
    newCount: book.newCount,
    dayMarginTotal: book.dayMarginTotal, dayRevTotal: book.dayRevTotal,
    avgRating: book.avgRating,
    openCount: stores.openCount,
    totalDailyRevYuan: stores.totalDailyRevYuan,
    companyProfit: _ch386aCompanyProfit(),
  };
  var want = selId != null && selId !== '' ? String(selId) : _ch386aSelId;
  var sel = want ? rowById[want] || null : null;
  if (!sel && want) {
    book.rows.forEach(function (r) { if (!sel && r.name === want) sel = r; });
  }
  if (!sel) sel = book.rows[0] || null;
  var missing = [];
  if (!book.menuCount) {
    missing.push('菜品账暂缺，菜单上在卖哪些菜先看不了，不编新菜。');
  }
  if (cash == null) {
    missing.push('公司现金的账还没对上，干预要花多少、够不够付先看不了。');
  }
  if (sel && sel.missing.length) {
    missing.push('「' + sel.name + '」的' + sel.missing.join('、') +
      '暂缺，读到多少摆多少，不拿估算数充数。');
  }
  var review = _ch386aReview(st, rowById, today);
  var text;
  if (!book.rows.length) {
    text = '菜品账还没对上，新菜这串先看不了，不编上架日子、不编销量。';
  } else {
    text = '菜单上在卖 ' + book.menuCount + ' 道菜，上架一个半月内的新菜 ' +
      book.newCount + ' 道' +
      (book.dayMarginTotal != null
        ? '，菜单一天毛利合计约 ' + _ch386aMoney(book.dayMarginTotal) : '') +
      '。眼下看的是「' + sel.name + '」' +
      (sel.ageDays == null ? '，上架日子暂缺'
        : '，上架 ' + sel.ageDays + ' 天（' + sel.stageName + '）') +
      (sel.avgSold != null ? '，日均卖约 ' + sel.avgSold + ' 份' : '，销量暂缺') +
      (sel.dayMarginYuan != null
        ? '，一天毛利约 ' + _ch386aMoney(sel.dayMarginYuan) : '') +
      '。' + (cash == null ? '' : '公司现金眼下 ' + _ch386aMoney(cash) + '。');
  }
  return {
    known: book.rows.length > 0, day: today, dateTxt: _ch386aDate(today),
    cashYuan: cash, group: group,
    rows: book.rows.slice(0, P.topRows), allRows: book.rows,
    selId: sel ? sel.dishId : '', sel: sel,
    chain: sel ? _ch386aChain(sel, group) : [],
    steps: sel ? {
      push: _ch386aStep(sel, 'push', today, cash),
      prep: _ch386aStep(sel, 'prep', today, cash),
    } : null,
    history: review.history, review: review,
    missing: missing, text: text,
  };
}

/* ---------- 大额核对（与其它部门同一道门） ---------- */
function _ch386aGate(fee, opts, what) {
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
      _ch386aMoney(fee) + '，没确认之前一分钱不动。',
  };
}
function _ch386aGateRollback(opts) {
  try {
    if (typeof governanceMajorGateRollback === 'function') {
      governanceMajorGateRollback(opts);
    }
  } catch (e) {}
}
function _ch386aGateCommit(opts) {
  try {
    if (typeof governanceMajorGateCommit === 'function') {
      governanceMajorGateCommit(opts);
    }
  } catch (e) {}
}
/* 公司现金一处出口：上架推一把与后厨备稳的办事费只从
 * 这里走，misc 科目、挂这道菜编号。付不出去整笔不动。 */
function _ch386aPayCompany(total, why, dishId) {
  try {
    return !!(typeof GAME !== 'undefined' && GAME.mut && GAME.mut.money &&
      typeof GAME.mut.money.spend === 'function' &&
      GAME.mut.money.spend(total, why,
        { acct: 'misc', bizRef: { type: 'chain386a', id: dishId },
          memo: why }));
  } catch (e) { return false; }
}
/* 付了钱记录却没留住时的退回出口：照原金额退回公司现
 * 金、摘要写清退回与单号，不冒充干预凭证；退不回去
 * 就明说，不装没事。 */
function _ch386aRefundCompany(total, docNo, bizId) {
  try {
    var why = '办事费退回（单号 ' + docNo + '）';
    return !!(typeof GAME !== 'undefined' && GAME.mut && GAME.mut.money &&
      typeof GAME.mut.money.earn === 'function' &&
      GAME.mut.money.earn(total, why,
        { acct: 'misc', bizRef: { type: 'chain386a', id: bizId },
          memo: why }));
  } catch (e) { return false; }
}
/* 付钱后验记录存活：照白名单再收一遍后这张单还在，
 * 才算真办成；不在就是快照越界被清洗丢掉，须退钱。 */
function _ch386aRecordAlive(docNo) {
  var st = _ch386aPeek();
  return !!(st && Array.isArray(st.entries) &&
    st.entries.some(function (e) { return e.docNo === docNo; }));
}

/* ---------- 亲手干预：上架推一把 / 后厨备稳（两步确认） ---------- */
function chain386aHelp(dishId, kindName, confirmed, opts) {
  opts = (opts && typeof opts === 'object' && !Array.isArray(opts)) ? opts : {};
  var kind = _ch386aKindId(kindName);
  if (!kind) {
    return _ch386aReject('kind',
      '没认出办哪一件，先选上架推一把还是后厨备稳再办，钱一分没动。');
  }
  var view0 = chain386aView(dishId);
  var row0 = view0.sel;
  if (!row0 || String(row0.dishId) !== String(dishId)) {
    return _ch386aReject('dish',
      '菜单上没认出这道菜，先选一道再办，钱一分没动。');
  }
  var today = _ch386aDay();
  var view = view0;
  var row = row0;
  var step = view.steps ? view.steps[kind] : null;
  if (!step || !step.can) {
    return _ch386aReject('help',
      '「' + row.name + '」这一回先办不了：' +
        (step ? step.why : '这道菜的账暂缺') + '，钱一分没动。',
      { dishId: row.dishId, kind: kind, ageDays: row.ageDays,
        totalYuan: step ? step.totalYuan : 0 });
  }
  /* v4.21审计：确认绑全快照（整行样子+现金+日子），问后漂移重确认。 */
  var confirmKey421 = kind + ':' +
    (row.id != null ? row.id : row.dishId) + ':' + step.totalYuan +
    ':' + today + ':' + row.phase + ':' +
    JSON.stringify(row) + ':' + view.cashYuan;
  if (confirmed !== true) {
    _ch386aConfirm = confirmKey421;
    _ch386aSelId = row.dishId;
    return _ch386aReject('confirm',
      '真要给「' + row.name + '」办' + step.kindName + '吗？这道菜' +
      row.onTxt + '上架、已经 ' + row.ageDays + ' 天（' + row.stageName +
      '），售价 ' + _ch386aYuan2(row.price) + '、日均卖约 ' + row.avgSold +
      ' 份，一天营收约 ' + _ch386aMoney(row.dayRevYuan) +
      (row.dayRevYuan > 0 ? '' : '（还没卖出份数，跑动花费照一天先备三十份估）') +
      '，一天毛利约 ' + _ch386aMoney(row.dayMarginYuan) +
      (row.rating != null ? '，客人打约 ' + row.rating + ' 分' : '，客人打分暂缺') +
      '。' + (kind === 'push'
        ? '菜单牌、店员推荐、首尝小份把客人引到这道新菜跟前，办事底钱 '
        : '备料、出餐演练、主料多备一档，卖起来不断货、出餐不拖，办事底钱 ') +
      _ch386aMoney(step.baseYuan) + '、跑动花费 ' +
      _ch386aMoney(step.subYuan) + '，一共 ' +
      _ch386aMoney(step.totalYuan) +
      '，钱从公司现金出。这一笔只记你亲手办过这件事和当时销量毛利，' +
      '不改售价、不改销量与打分，真卖多少仍走菜品那条路，' +
      '同一笔钱不算两遍。一个月后回看当时与眼下对照。' +
      '想好了再确认，什么都还没变。',
      { needConfirm: true, dishId: row.dishId, kind: kind,
        ageDays: row.ageDays, dayRevYuan: row.dayRevYuan,
        dayMarginYuan: row.dayMarginYuan,
        totalYuan: step.totalYuan });
  }
  if (_ch386aConfirm.indexOf(kind + ':' +
        (row.id != null ? row.id : row.dishId) + ':') === 0 &&
      _ch386aConfirm !== confirmKey421) {
    var askedYuan421 = +String(_ch386aConfirm).split(':')[2];
    _ch386aConfirm = confirmKey421;
    _ch386aSelId = row.id != null ? row.id : row.dishId;
    return _ch386aReject('confirm',
      '这一回和刚才问你时对不上了：刚才一共 ' +
      _ch386aMoney(isFinite(askedYuan421) ? askedYuan421 : 0) +
      '，眼下一共 ' + _ch386aMoney(step.totalYuan) +
      '，日子或眼下的样子也可能变了，钱一分没动。照眼下再确认一遍，确认了才办。',
      { needConfirm: true, kind: kind,
        askedYuan: isFinite(askedYuan421) ? askedYuan421 : null,
        totalYuan: step.totalYuan });
  }
  var gateOpts = {
    confirm: true, founderConfirmed: opts.founderConfirmed === true,
  };
  var gate = _ch386aGate(step.totalYuan, gateOpts, '这一回干预');
  if (gate) { _ch386aMsg = gate.msg; return gate; }
  /* 确认了才落键；办不成把新格收走，整笔零副作用 */
  var hadKey = _ch386aHasState();
  var st = _ch386aEnsure();
  var undoKey = function () {
    if (!hadKey) {
      try { delete GAME.state.cross.chain386a; } catch (e) {}
    }
  };
  if (!st) {
    _ch386aGateRollback(gateOpts);
    return _ch386aReject('state', '眼下记不下这一笔，过会儿再试，钱一分没动。');
  }
  /* 动手前再对一遍上架天数、销量与一天营收，对不上整笔不动 */
  var fresh = chain386aView(row.dishId);
  var freshRow = fresh.sel;
  var freshStep = fresh.steps ? fresh.steps[kind] : null;
  if (!freshRow || String(freshRow.dishId) !== String(row.dishId) ||
      !freshStep || !freshStep.can ||
      JSON.stringify(freshRow) !== JSON.stringify(row) ||
      fresh.cashYuan !== view.cashYuan ||
      freshRow.ageDays !== row.ageDays ||
      freshRow.avgSold !== row.avgSold ||
      freshRow.dayRevYuan !== row.dayRevYuan ||
      freshRow.dayMarginYuan !== row.dayMarginYuan ||
      freshStep.totalYuan !== step.totalYuan) {
    undoKey();
    _ch386aGateRollback(gateOpts);
    return _ch386aReject('help',
      '「' + row.name + '」眼下的账和刚才对不上，先不办，钱一分没动。',
      { dishId: row.dishId, kind: kind });
  }
  row = freshRow;
  step = freshStep;
  st = _ch386aPeek() || st;
  var seq = _ch386aNextSeq(st);
  var docNo = 'ND-' + _ch386aYmd(today) + '-' + String(seq).padStart(3, '0');
  var basis = '「' + row.name + '」' + row.onTxt + '上架、已经 ' +
    row.ageDays + ' 天（' + row.stageName + '），售价 ' +
    _ch386aYuan2(row.price) + '、日均卖约 ' + row.avgSold +
    ' 份，一天营收约 ' + _ch386aMoney(row.dayRevYuan) +
    '、一天毛利约 ' + _ch386aMoney(row.dayMarginYuan) +
    '；亲手办' + step.kindName + '，底钱 ' +
    _ch386aMoney(step.baseYuan) + '、跑动花费 ' +
    _ch386aMoney(step.subYuan) +
    '，钱从公司现金出，不改售价与销量，真卖多少仍走菜品那条路。';
  var why = step.kindName + ' 「' + row.name + '」' +
    ' 上架 ' + row.ageDays + ' 天' +
    ' 一天营收 ' + _ch386aMoney(row.dayRevYuan) +
    '（单号 ' + docNo + '）';
  if (!_ch386aPayCompany(step.totalYuan, why, row.rawId)) {
    undoKey();
    _ch386aGateRollback(gateOpts);
    return _ch386aReject('settle',
      '这一回的钱没能付出去，干预没办成，钱一分没动，稍后再试。',
      { dishId: row.dishId, kind: kind });
  }
  st.seq = Math.max(Math.min(st.seq || 0, 999999999), seq);
  st.entries.unshift({
    id: 'chain386a-' + seq, docNo: docNo, kind: kind,
    kindName: step.kindName,
    dishId: row.dishId, dishName: row.name,
    ageDaysBefore: row.ageDays, stageBefore: row.stage,
    priceBefore: row.price, unitCostBefore: row.unitCost,
    avgSoldBefore: row.avgSold, dayRevBefore: row.dayRevYuan,
    dayMarginBefore: row.dayMarginYuan, ratingBefore: row.rating,
    menuCountBefore: fresh.group.menuCount, basisYuan: row.basisYuan,
    baseYuan: step.baseYuan, subYuan: step.subYuan,
    totalYuan: step.totalYuan,
    day: today, basis: basis, seqNo: seq, verified: true,
  });
  _ch386aPeek(); /* 照白名单再收一遍，次数与日子现算 */
  if (!_ch386aRecordAlive(docNo)) {
    var refunded = _ch386aRefundCompany(step.totalYuan, docNo, row.rawId);
    _ch386aGateRollback(gateOpts);
    undoKey();
    _ch386aConfirm = '';
    return _ch386aReject('settle',
      refunded
        ? '这一回的账没能记稳，办事费已退回公司现金，先不办，稍后再试。'
        : '这一回的账没能记稳，办事费退回也失败了，先别重复办，核对公司现金流水（单号 ' + docNo + '）再说。',
      { dishId: row.dishId, kind: kind });
  }
  _ch386aGateCommit(gateOpts);
  _ch386aConfirm = '';
  _ch386aSelId = row.dishId;
  try {
    if (typeof feedAdd === 'function') {
      feedAdd('产品研发中心', '产品研发',
        '亲手给「' + row.name + '」办了' + step.kindName + '，花了 ' +
        _ch386aMoney(step.totalYuan) + '（单号 ' + docNo +
        '）；当时上架 ' + row.ageDays + ' 天、日均卖约 ' + row.avgSold +
        ' 份，一个月后回看对照。',
        '经营');
    }
  } catch (e) {}
  _ch386aMsg = '✓ ' + _ch386aDate(today) + '，给「' + row.name +
    '」办了' + step.kindName + '（单号 ' + docNo + '），花了 ' +
    _ch386aMoney(step.totalYuan) + '（底钱 ' +
    _ch386aMoney(step.baseYuan) + '、跑动花费 ' +
    _ch386aMoney(step.subYuan) + '）；当时上架 ' + row.ageDays +
    ' 天，' + _ch386aDate(today + _ch386aParams.coolDays) +
    '回看当时与眼下对照。同一道菜隔三十天再办下一回。';
  return {
    ok: true, docNo: docNo, kind: kind, kindName: step.kindName,
    dishId: row.dishId, dishName: row.name,
    ageDaysBefore: row.ageDays, stageBefore: row.stage,
    priceBefore: row.price, unitCostBefore: row.unitCost,
    avgSoldBefore: row.avgSold, dayRevBefore: row.dayRevYuan,
    dayMarginBefore: row.dayMarginYuan, ratingBefore: row.rating,
    baseYuan: step.baseYuan, subYuan: step.subYuan,
    totalYuan: step.totalYuan,
    dateTxt: _ch386aDate(today), basis: basis, msg: _ch386aMsg,
  };
}
/* 统一动作入口：卡片按钮与别处调用都走这里 */
function chain386aAct(act, arg, confirmed) {
  var kind = _ch386aKindId(act);
  if (kind) {
    var dishId = arg && typeof arg === 'object' ? arg.dishId : arg;
    return chain386aHelp(dishId, kind, confirmed === true,
      { founderConfirmed: confirmed === true });
  }
  return { ok: false, reason: 'act', msg: '这件事先不做，新菜这串慢慢看。' };
}

/* ---------- 卡片：新菜上架怎么传到账上（只看不落键） ---------- */
function _ch386aBtnStyle(disabled, active) {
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
function _ch386aHeadStyle() {
  return 'margin-top:10px;font-weight:700;color:#E8C87E;overflow-wrap:anywhere';
}
function _ch386aSubStyle() {
  return 'opacity:.82;font-size:12px;color:#D8E2DC;overflow-wrap:anywhere';
}
function _ch386aRowHtml(label, amountTxt, note) {
  return '<div style="box-sizing:border-box;display:flex;flex-wrap:wrap;' +
    'justify-content:space-between;gap:4px 12px;min-width:0;' +
    'padding:4px 0;border-top:1px solid rgba(216,178,106,.28)">' +
    '<span style="flex:1 1 160px;min-width:0;overflow-wrap:anywhere">' +
    _ch386aEsc(label) +
    (note ? ' <span style="' + _ch386aSubStyle() + '">' +
      _ch386aEsc(note) + '</span>' : '') +
    '</span><span style="flex:0 1 auto;min-width:0;text-align:right;' +
    'font-weight:700;overflow-wrap:anywhere;color:#E8C87E">' +
    _ch386aEsc(amountTxt) + '</span></div>';
}
function chain386aCardHTML() {
  var view = chain386aView();
  var html = '<div class="chain386a-card" style="' +
    'box-sizing:border-box;min-width:0;overflow-wrap:anywhere;' +
    'background:linear-gradient(165deg,rgba(20,36,44,.92),' +
    'rgba(24,42,50,.88) 58%,rgba(18,32,40,.92));' +
    'backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);' +
    'border:1px solid rgba(216,178,106,.45);' +
    'border-left:4px solid #C99A3C;border-radius:16px;' +
    'padding:12px;color:#F3EAD8">';
  html += '<div style="' + _ch386aSubStyle() + '">' +
    '产品研发把刚上架的新菜这串摆开看：上架几天、卖了多少份、' +
    '每份挣多少、客人打多少分、传到每家店与公司账上多少；' +
    '哪道新菜还在站稳脚跟，就亲手办上架推一把、或后厨备稳。' +
    '</div>';
  if (_ch386aMsg) {
    html += '<div role="status" style="margin:6px 0;overflow-wrap:anywhere">' +
      _ch386aEsc(_ch386aMsg) + '</div>';
  }
  html += '<div style="margin:6px 0;overflow-wrap:anywhere">' +
    _ch386aEsc(view.text) + '</div>';
  html += '<div style="' + _ch386aHeadStyle() + '">▲ 哪道菜刚上架</div>';
  if (!view.rows.length) {
    html += '<div style="' + _ch386aSubStyle() + ';padding:2px 0">' +
      '菜品账暂缺，排行先空着，不编哪道是新菜。</div>';
  }
  /* 排行先摆上架最新的几道，其余说清还有多少、点开都
   * 能选，排在后面的一道都不能选不着。 */
  var rowsShown = (_ch386aShowAll && view.allRows) ? view.allRows : view.rows;
  if (view.allRows && view.allRows.length > view.rows.length) {
    html += '<div style="' + _ch386aSubStyle() + ';padding:2px 0">' +
      (_ch386aShowAll
        ? '菜单上一共 ' + view.allRows.length + ' 道菜，全摆出来了。'
        : '先摆上架最新的 ' + view.rows.length + ' 道菜，还有 ' +
          (view.allRows.length - view.rows.length) +
          ' 道菜没摆出来。') + '</div>';
    html += '<button type="button" data-ch386a-act="more" style="' +
      _ch386aBtnStyle(false, _ch386aShowAll) + '">' +
      (_ch386aShowAll ? '收起，只看上架最新的 ' + view.rows.length + ' 道菜'
        : '展开全部 ' + view.allRows.length + ' 道菜，挨个都能选') +
      '</button>';
  }
  rowsShown.forEach(function (r) {
    var active = r.dishId === view.selId;
    html += '<div style="box-sizing:border-box;min-width:0;padding:5px 0;' +
      'border-top:1px solid rgba(216,178,106,.28)">';
    html += _ch386aRowHtml(
      (r.isNew ? '▲ ' : '● ') + r.name,
      r.ageDays == null ? '上架日子暂缺'
        : '上架 ' + r.ageDays + ' 天 · ' + r.stageName,
      [[r.cat || '',
        r.price != null ? '售价 ' + _ch386aYuan2(r.price) : '售价暂缺',
        r.avgSold != null ? '日均卖约 ' + r.avgSold + ' 份' : '销量暂缺',
        r.dayMarginYuan != null
          ? '一天毛利约 ' + _ch386aMoney(r.dayMarginYuan) : '一天毛利暂缺',
        r.rating != null ? '打分 ' + r.rating : '打分暂缺'].filter(Boolean).join('，'),
       r.lastDay ? '上回' + r.lastTxt + '办过' +
         (r.nextTxt ? '，' + r.nextTxt + '之后再办' : '') : '',
      ].filter(Boolean).join('；'));
    html += '<button type="button" data-ch386a-act="sel|' +
      _ch386aEsc(encodeURIComponent(r.dishId)) +
      '" aria-pressed="' + (active ? 'true' : 'false') + '" style="' +
      _ch386aBtnStyle(false, active) + '">' +
      (active ? '● 正在看这道' : '◆ 看这道') + ' · ' +
      _ch386aEsc(r.name) + '</button>';
    html += '</div>';
  });
  /* 选中新菜的完整链条 */
  if (view.sel) {
    html += '<div style="' + _ch386aHeadStyle() + '">☰ 「' +
      _ch386aEsc(view.sel.name) + '」这一串</div>';
    view.chain.forEach(function (s) {
      html += _ch386aRowHtml(s.label, s.value, '');
      html += '<div style="' + _ch386aSubStyle() + ';padding:2px 0">' +
        _ch386aEsc(s.text) + '</div>';
    });
  }
  view.missing.forEach(function (m) {
    html += '<div style="' + _ch386aSubStyle() + ';padding:2px 0">' +
      _ch386aEsc(m) + '</div>';
  });
  /* 亲手干预 */
  if (view.sel && view.steps) {
    var sel = view.sel;
    html += '<div style="' + _ch386aHeadStyle() + '">¥ 亲手干预 · 「' +
      _ch386aEsc(sel.name) + '」</div>';
    html += '<div style="margin:4px 0;overflow-wrap:anywhere">' +
      '钱从公司现金出、记在这道菜名下；这一笔只记干预本身与当时销量毛利，' +
      '不改售价与销量，真卖多少仍走菜品那条路，一个月后回看当时与眼下对照。' +
      '</div>';
    _ch386aKinds.forEach(function (kind) {
      var step = view.steps[kind];
      var confirming = _ch386aConfirm.indexOf(kind + ':' + sel.dishId + ':') === 0;
      html += '<div style="display:flex;flex-wrap:wrap;min-width:0">';
      if (confirming) {
        html += '<span style="flex:1 1 220px;min-width:0;margin:4px 0;' +
          'overflow-wrap:anywhere">真要给「' + _ch386aEsc(sel.name) +
          '」办' + step.kindName + '吗？一共 ' + _ch386aMoney(step.totalYuan) +
          '，钱从公司现金出。</span>';
        html += '<button type="button" data-ch386a-act="yes|' + kind + '|' +
          _ch386aEsc(encodeURIComponent(sel.dishId)) + '" style="' +
          _ch386aBtnStyle(false, true) + '">¥ 就这样办</button>';
        html += '<button type="button" data-ch386a-act="no" style="' +
          _ch386aBtnStyle(false, false) + '">✦ 再想想</button>';
      } else {
        html += '<button type="button" data-ch386a-act="ask|' + kind + '|' +
          _ch386aEsc(encodeURIComponent(sel.dishId)) + '"' +
          (step.can ? '' : ' disabled') + ' style="' +
          _ch386aBtnStyle(!step.can, false) + '">¥ ' + step.kindName +
          ' · ' + _ch386aMoney(step.totalYuan) + '</button>';
      }
      html += '</div>';
      html += '<div style="' + _ch386aSubStyle() + ';padding:2px 0">' +
        step.kindName + '，底钱 ' +
        _ch386aMoney(step.baseYuan) + '、跑动花费 ' +
        _ch386aMoney(step.subYuan) + '；' +
        _ch386aEsc(step.why) + '。</div>';
    });
  }
  /* 一个月回看 */
  html += '<div style="' + _ch386aHeadStyle() + '">☰ 一个月回看</div>';
  html += '<div style="margin:4px 0;overflow-wrap:anywhere">' +
    _ch386aEsc(view.review.text) + '</div>';
  if (view.history.length > 6) {
    html += '<div style="' + _ch386aSubStyle() + ';padding:2px 0">' +
      '流水一共 ' + view.history.length + ' 笔，先摆最近 6 笔，还有 ' +
      (view.history.length - 6) + ' 笔更早的没摆出来。</div>';
  }
  view.history.slice(0, 6).forEach(function (e) {
    html += '<div style="' + _ch386aSubStyle() + ';padding:2px 0">' +
      _ch386aEsc(e.text) + '</div>';
  });
  html += '</div>';
  return html;
}
function chain386aBind(root, rerender) {
  if (!root || !root.querySelectorAll) return;
  var done = function (m) {
    _ch386aMsg = m || '';
    if (typeof rerender === 'function') rerender();
    else if (root) { root.innerHTML = chain386aCardHTML(); chain386aBind(root); }
  };
  root.querySelectorAll('[data-ch386a-act]').forEach(function (b) {
    if (b._ch386aBound) return; /* 同一按钮绑两次会点一次办两遍 */
    b._ch386aBound = true;
    b.addEventListener('click', function () {
      var act = String(b.getAttribute('data-ch386a-act') || '');
      var parts = act.split('|');
      var r = null;
      var decode = function (v) {
        try { return decodeURIComponent(v || ''); } catch (e) { return v || ''; }
      };
      if (act === 'more') {
        _ch386aShowAll = !_ch386aShowAll;
        done('');
        return;
      } else if (parts[0] === 'sel') {
        _ch386aSelId = decode(parts[1]);
        _ch386aConfirm = '';
        done('');
        return;
      } else if (parts[0] === 'ask') {
        r = chain386aHelp(decode(parts[2]), parts[1]);
        if (!r || !r.needConfirm) _ch386aConfirm = '';
      } else if (parts[0] === 'yes') {
        r = chain386aHelp(decode(parts[2]), parts[1], true,
          { founderConfirmed: true });
        _ch386aConfirm = '';
      } else if (act === 'no') {
        _ch386aConfirm = '';
        done('先不办，钱还留在公司现金里，新菜照日常卖。');
        return;
      }
      done(r && r.msg);
    });
  });
}
/* 总部总览挂载：整张卡摆到眼前，办完事重画。 */
function chain386aMount(el, rerender) {
  if (!el || typeof document === 'undefined' || !document.createElement) return false;
  var card = document.createElement('div');
  card.className = 'miniCard glass';
  card.style.marginBottom = '12px';
  card.innerHTML = '<h4>新菜上架怎么传到账上</h4><div id="chain386aCardBox"></div>';
  el.appendChild(card);
  var box = card.querySelector ? card.querySelector('#chain386aCardBox') : null;
  if (!box) return false;
  var draw = function () {
    box.innerHTML = chain386aCardHTML();
    chain386aBind(box, typeof rerender === 'function' ? rerender : draw);
  };
  draw();
  return true;
}
/* ================= 新菜上架怎么传到账上结束 v3.86 ================= */
