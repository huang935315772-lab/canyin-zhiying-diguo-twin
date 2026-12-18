/* ================= 中央厨房送货延误怎么传到账上（sandbox/chain390b.js）v3.90 =================
 * 五链新一条（夜市、水电、装修、团餐、新菜、加盟、
 * 设备、商圈、人走、抽检、账期、复购、涨价、抽佣、
 * 房租、分流、人手、信用、配送、菜品均已做，中央厨
 * 房送货延误未做过完整链）：把一家店中央厨房送货迟
 * 到一路摆到账上——货几点出发、几点到、迟到多少分
 * 钟，午市缺货多少份、路上损耗多少份，店里临时找
 * 供应商补料多付了多少价差，出餐与日营收被拖到什么
 * 地步，传到门店与集团现金多少，加急专车补送与门店
 * 备料缓冲两头现金摆哪头，中央厨房、司机、店长、供
 * 应商四方谁连着谁，一张卡看清；老板亲手选一件办，
 * 钱真从公司现金出、留单号凭证；一个月后回看当时与
 * 眼下对照。
 *   ① 链条只读现账守卫：门店名单只窥视门店原格（店
 *      名、城市、商圈、业态、店长、状态、评分、店况、
 *      昨日营收与单量）；送货只窥视中央厨房那本账的
 *      原格——厨房名单与状态、近七天送货记录里的出
 *      发与到店时刻、迟到分钟、缺货与损耗份数、这一
 *      趟运费，近三十天临时补料的单数、金额与多付的
 *      价差，供应商名册的准时与备选。绝不调会补种
 *      子、会清洗的入口，只看不落键、也不替中央厨房
 *      账落键。缺货份数与客单对不上，不硬折少卖多少
 *      钱，明说暂缺——真卖多少由门店那本账自己记，
 *      运费与损耗钱也已在配送日结那条路算过，不重复
 *      算；临时补料价差照留档多付的那截摆，是已经付
 *      过的钱。公司本月利润守卫读成本那张卡。哪一环
 *      读不到明说暂缺，不编迟到、不编缺货、不编价差。
 *   ② 亲手干预两件，选一件办：央厨加急专车补送（中
 *      央厨房排一辆专车先送这家店、司机线路盯紧，办
 *      事底钱加照日营收算的跑动花费，封顶），或门店
 *      备料缓冲一轮（店长提前备一轮缓冲料、跟就近供
 *      应商把临时补料的价与量先谈清，底钱加照日营收
 *      算的花费，封顶）。先问一句、确认了才真办。钱
 *      只从公司现金一处出（misc 科目、挂这家店编号），
 *      单号凭证留一笔。这一笔只记干预本身与办时快
 *      照：当时迟到分钟、到店时刻、缺货与损耗份数、
 *      这一趟运费、日营收，往后回看与眼下对照。不改
 *      送货记录、不改缺货损耗、不替店里买料（排车、
 *      采购仍走中央厨房那页），同一笔钱不在两处算；
 *      不保证明天就不迟到，没被选中的店一分一毫不
 *      动。送货准时、没开门的店不花这笔钱，日常排车
 *      就够。
 *   ③ 防重复花钱：同一家店隔三十天再办下一回（两件
 *      合算冷却）。中央厨房账、日营收暂缺、送货准时、
 *      现金不够，整笔不动并明说为什么。大额另过既有
 *      重大事项核对，没确认之前一分钱不动。
 *   ④ 一个月回看只读现账：每笔记录办时各环读数对眼
 *      下同一家店各环读数，满没满一个月、哪天回看摆
 *      明；近一个月与再往前一个月办过几回、共花多少
 *      对照。只看变化、不把变化都算到这一笔头上。不
 *      另记一份账。
 * 状态挂 GAME.state.cross.chain390b（随全量克隆进存
 * 档，格式仍为 1），懒种子：只看卡、看链条、选店都
 * 不落键，第一次真确认干预才落键；旧档没有这一格照
 * 常打开，开局零变化。读档清洗只认白名单字段：记录
 * 须种类对、店编号与店名样子对、办时确是送货迟到或
 * 延误缺货且与当时迟到分钟、缺货份数对得上、送货日
 * 子就在办时近七天内、办事花费照规矩重算对平、单号
 * 样子对且单号里的日子与记录日子对得上、日子不在往
 * 后，重复单号只留一笔；先按日子新旧排好再留最近六
 * 十笔，公司流水里对得上凭证的先留，假记录挤不掉真
 * 记录；同一家店挨得比三十天还近的后到记录不留；每
 * 家店上回日子与次数一律由留下的记录现算，单独塞进
 * 来的假日子不算数、堵不了真干预。文案只写游戏世界
 * 里的事，日期一律年月日，按钮不小于 44px、带字带
 * 形，深玻璃面板浮在城市之上；行与按钮都能折行、不
 * 写死不换行，窄处也不重叠不裁切。
 * 集成（集成组）：
 *   - 拼版清单加本文件一块，并同步 twin 仓库 sandbox/
 *     镜像再拼版；排在 chain390a.js 之后（门店名单、
 *     中央厨房账、成本那张卡都守卫读取，未拼入也不
 *     报错：读不到明说暂缺，干预会被婉拒、零副作用）。
 *     区块头尾标记见文件首尾两行；加块时同步把前一
 *     区块的 end 改成本文件区块头，本文件区块 end
 *     写后一区块头；
 *   - 挂载：总部总览加独立容器 chain390bBox，再
 *     chain390bMount(容器) 一行（第二个参数可给整页
 *     重画回调，不给则卡内自重画）；或
 *     chain390bCardHTML() 摆卡 + chain390bBind(root,
 *     rerender) 绑按钮；
 *   - 读档后调 chain390bRestore(存档里的
 *     cross.chain390b，旧档传 undefined 清残留），与
 *     chain390aRestore 同处调用；save.js 照同法登记：
 *     深裁豁免表加 chain390b: 1，恢复处加一行
 *     chain390b（函数不在场时走 _saveForceSubkey 兜
 *     底）。只读看现状调 chain390bView()（可传店编号
 *     或店名选一家）。动作入口：chain390bHelp(店编号,
 *     'expedite'|'buffer') 先问一句、chain390bHelp(店
 *     编号, 种类, true) 确认真办，或统一走
 *     chain390bAct('expedite'|'buffer', 店编号, confirmed)。
 * 函数名查重：chain390b / _ch390b 前缀在 sandbox 内无
 * 重名（2026-12-18 grep 核过，node_modules 除外）。 */
var _ch390bParams = {
  coolDays: 30,           /* 同一家店隔这么久再办下一回 */
  windowDays: 30,         /* 回看对照：近一个月对再往前一个月 */
  entryCap: 60,           /* 干预记录留最近这么多笔 */
  expedite: { baseYuan: 1500, revPct: 8, capYuan: 6500 },
  buffer: { baseYuan: 900, revPct: 5, capYuan: 4500 },
  topRows: 8,             /* 卡上先摆最要紧的这么多家 */
};
var _ch390bKinds = ['expedite', 'buffer'];
var _ch390bKindNames = { expedite: '央厨加急专车补送', buffer: '门店备料缓冲一轮' };
var _ch390bDocPrefix = { expedite: 'JC', buffer: 'BL' };
var _ch390bPhaseNames = { severe: '延误缺货', late: '送货迟到',
  calm: '送货准时', closed: '没开门', missing: '送货账暂缺' };
var _ch390bSelId = '';    /* 卡上点选的店，只存页面变量 */
var _ch390bMsg = '';
var _ch390bConfirm = '';  /* 先问一句时记下种类与店，只记在眼前 */
var _ch390bShowAll = false; /* 排行展开全部店，只存页面变量 */

/* ---------- 小工具 ---------- */
function _ch390bEsc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
  });
}
function _ch390bNum(v, lo, hi, dft) {
  var n = +v;
  if (!isFinite(n)) return dft;
  return Math.max(lo, Math.min(hi, n));
}
function _ch390bRound1(n) { return Math.round((+n || 0) * 10) / 10; }
function _ch390bRound2(n) { return Math.round((+n || 0) * 100) / 100; }
function _ch390bDay() {
  try {
    var d = +GAME.state.time.day;
    if (isFinite(d) && d >= 1 && d <= 100000) return Math.floor(d);
  } catch (e) {}
  try { return (typeof gDay !== 'undefined' && isFinite(+gDay)) ? Math.floor(+gDay) : 214; }
  catch (e) { return 214; }
}
/* 日历锚点：第 1 天 = 2026年5月4日（store.js 唯一来源） */
function _ch390bDate(day) {
  try { if (typeof fmtDate === 'function') return fmtDate(day); } catch (e) {}
  var dt = new Date(2026, 4, 4 + (Math.floor(day) - 1));
  return dt.getFullYear() + '年' + (dt.getMonth() + 1) + '月' + dt.getDate() + '日';
}
function _ch390bYmd(day) {
  var dt = new Date(2026, 4, 4 + (Math.floor(day) - 1));
  try { if (typeof gameDate === 'function') dt = gameDate(day); } catch (e) {}
  return dt.getFullYear() + String(dt.getMonth() + 1).padStart(2, '0') +
    String(dt.getDate()).padStart(2, '0');
}
function _ch390bClock(min) {
  if (min == null) return '暂缺';
  var m = Math.max(0, Math.min(1439, Math.round(min)));
  var h = Math.floor(m / 60), mm = m % 60;
  return (h < 10 ? '0' : '') + h + ':' + (mm < 10 ? '0' : '') + mm;
}
function _ch390bMoney(yuan) {
  var n = Math.round(+yuan || 0);
  return (n < 0 ? '-¥' : '¥') + Math.abs(n).toLocaleString('zh-CN');
}
function _ch390bState() {
  try {
    return (typeof GAME !== 'undefined' && GAME && GAME.state &&
      typeof GAME.state === 'object') ? GAME.state : null;
  } catch (e) { return null; }
}
function _ch390bIsObj(v) { return !!v && typeof v === 'object' && !Array.isArray(v); }
/* 账上读到的数：是有限数才认，读不到返回 null（暂缺，不编） */
function _ch390bReadNum(v, lo, hi) {
  if (typeof v !== 'number' || !isFinite(v)) return null;
  if (v < lo || v > hi) return null;
  return v;
}
function _ch390bCash() {
  var st = _ch390bState();
  var c = st && st.money ? st.money.cash : null;
  return (typeof c === 'number' && isFinite(c)) ? c : null;
}
function _ch390bReject(reason, msg, extra) {
  var r = { ok: false, reason: reason, msg: msg };
  if (extra) Object.keys(extra).forEach(function (k) { r[k] = extra[k]; });
  _ch390bMsg = msg;
  return r;
}
function _ch390bKindId(v) {
  if (_ch390bKinds.indexOf(v) >= 0) return v;
  var hit = null;
  _ch390bKinds.forEach(function (k) {
    if (_ch390bKindNames[k] === v) hit = k;
  });
  return hit;
}
function _ch390bBadId(id) {
  return id == null || String(id) === '' || String(id) === '__proto__' ||
    String(id) === 'constructor' || String(id) === 'prototype' ||
    !/^[\w-]{1,64}$/.test(String(id));
}
/* 办事花费：底钱加照日营收算的跑动花费，封顶；清洗
 * 时照同一规矩重算对平。 */
function _ch390bCost(kind, dailyRevYuan) {
  var kp = _ch390bParams[kind];
  var basis = Math.max(0, Math.round(+dailyRevYuan || 0));
  var sub = Math.round(basis * kp.revPct / 100 / 100) * 100;
  var total = Math.min(kp.capYuan, kp.baseYuan + sub);
  return { baseYuan: kp.baseYuan, subYuan: total - kp.baseYuan,
    totalYuan: total };
}
/* 延误到什么地步：迟到分钟与缺货份数一起看，迟到三
 * 刻钟以上或已经缺货算延误缺货；清洗时照同一规矩对平。 */
function _ch390bPhaseOf(lateMin, stockout) {
  if (lateMin == null || stockout == null) return 'missing';
  if (lateMin >= 45 || stockout > 0) return 'severe';
  if (lateMin > 0) return 'late';
  return 'calm';
}

/* ---------- 状态：懒种子只看不落键、坏档清洗 ---------- */
function _ch390bHasState() {
  try {
    return !!(typeof GAME !== 'undefined' && GAME.state && GAME.state.cross &&
      GAME.state.cross.chain390b &&
      typeof GAME.state.cross.chain390b === 'object' &&
      !Array.isArray(GAME.state.cross.chain390b));
  } catch (e) { return false; }
}
function _ch390bBlank(today) {
  var stores = {};
  try { Object.setPrototypeOf(stores, null); } catch (e) {}
  return { v: 1, seq: 0, engagedDay: today, stores: stores, entries: [], agg: [] };
}
function _ch390bNextSeq(st0) {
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
 * 件、当时迟到多少分钟、缺货多少份；清洗留记录时这
 * 类先留。 */
function _ch390bJournalVerified() {
  var hits = [];
  var st = _ch390bState();
  var journal = st && st.money ? st.money.journal : null;
  if (!Array.isArray(journal)) return hits;
  journal.forEach(function (e) {
    if (!e || typeof e !== 'object') return;
    var memo = String(e.memo || '');
    var kind = memo.indexOf('央厨加急专车补送 ') === 0 ? 'expedite'
      : memo.indexOf('门店备料缓冲一轮 ') === 0 ? 'buffer' : '';
    if (!kind) return;
    var m = /(?:JC|BL)-(\d{8})-(\d{3,9})(?!\d)/.exec(memo);
    if (!m) return;
    var hM = new RegExp('^' + _ch390bKindNames[kind] +
      ' ([\\s\\S]+) 迟到(\\d+)分钟 缺货(\\d+)份（单号 ' + m[0] + '）$').exec(memo);
    var biz = (e.bizRef && typeof e.bizRef === 'object' &&
      !Array.isArray(e.bizRef)) ? e.bizRef : null;
    if (!biz || biz.type !== 'chain390b' || biz.id == null) return;
    hits.push({
      docNo: m[0], kind: kind,
      storeName: hM ? hM[1] : null,
      day: Math.floor(_ch390bNum(e.day, 0, 100000, 0)),
      amountYuan: Math.round(-_ch390bNum(e.amountC, -10000000000000, 0, 0) / 100),
      lateMin: hM ? +hM[2] : null,
      stockout: hM ? +hM[3] : null,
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
    if (!biz || biz.type !== 'chain390b' || biz.id == null) return;
    var amt = _ch390bNum(e.amountC, 0, 10000000000000, 0);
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
function _ch390bJournalCovered(day) {
  var st = _ch390bState();
  var money = st && _ch390bIsObj(st.money) ? st.money : null;
  if (!money || !Array.isArray(money.journal)) return false;
  try {
    if (typeof LEDGER === 'undefined' || !LEDGER ||
        typeof LEDGER.post !== 'function') return false;
  } catch (e) { return false; }
  var dropped = +money.journalDroppedDay;
  return !(isFinite(dropped) && dropped >= day);
}
/* 坏档清洗：只认白名单字段。记录须种类对、店编号与店
 * 名样子对、办时确是送货迟到或延误缺货且与当时迟到
 * 分钟、缺货份数对得上、送货日子就在办时近七天内、
 * 办事花费照规矩重算对平、单号样子对且单号里的日子
 * 与记录日子对得上、日子不在往后。合格记录先全筛出
 * 来再排新旧截断，前面堆多少垃圾也挤不掉真记录；重
 * 复单号在流水验真排序之后才去重，同单号优先留流水
 * 对得上的那笔。同一家店挨得比三十天还近的后到记录
 * 不留；每家店上回日子与次数由留下的记录现算，单独
 * 塞的假日子不算数。只清洗已有状态，不给旧档添格。 */
function _ch390bClean(st) {
  if (!st || typeof st !== 'object' || Array.isArray(st)) return null;
  var today = _ch390bDay();
  var P = _ch390bParams;
  var hits = _ch390bJournalVerified();
  var entries = [];
  (Array.isArray(st.entries) ? st.entries : [])
    .forEach(function (o) {
      if (!o || typeof o !== 'object' || Array.isArray(o)) return;
      var kind = _ch390bKindId(o.kind);
      if (!kind || _ch390bBadId(o.storeId)) return;
      var storeName = String(o.storeName || '').trim();
      if (!storeName || storeName.length > 60 || /[<>]/.test(storeName)) return;
      var kitchenName = String(o.kitchenNameBefore || '').trim();
      if (kitchenName.length > 60 || /[<>]/.test(kitchenName)) return;
      var phase = String(o.phaseBefore || '');
      if (['severe', 'late'].indexOf(phase) < 0) return;
      var intOf = function (v, hi) {
        var n = _ch390bReadNum(v, 0, hi);
        return n == null ? null : Math.round(n);
      };
      var lateMin = intOf(o.lateMinBefore, 1440);
      var stockout = intOf(o.stockoutBefore, 1000000);
      var waste = intOf(o.wasteBefore, 1000000);
      var arriveMin = intOf(o.arriveMinBefore, 1439);
      var routeDay = intOf(o.routeDayBefore, 100000);
      if (lateMin == null || stockout == null || waste == null ||
          arriveMin == null || routeDay == null) return;
      if (_ch390bPhaseOf(lateMin, stockout) !== phase) return;
      var opt = function (v, lo, hi, round2) {
        if (v == null) return null;
        var n = _ch390bReadNum(v, lo, hi);
        if (n == null) return undefined;
        return round2 ? _ch390bRound2(n) : Math.round(n);
      };
      var departMin = opt(o.departMinBefore, 0, 1439, false);
      var lossRatePct = opt(o.lossRatePctBefore, 0, 100, true);
      var costPerTrip = opt(o.costPerTripBefore, 0, 100000000, false);
      var storeRating = opt(o.storeRatingBefore, 0, 5, true);
      var health = opt(o.healthBefore, 0, 100, false);
      if (departMin === undefined || lossRatePct === undefined ||
          costPerTrip === undefined || storeRating === undefined ||
          health === undefined) return;
      var day = Math.round(_ch390bNum(o.day, 0, 100000, 0));
      if (!(day >= 1) || day > today) return;
      if (routeDay > day || day - routeDay >= 7) return;
      var dailyRev = Math.round(_ch390bNum(o.dailyRevBefore, 0, 100000000, 0));
      if (!(dailyRev > 0)) return;
      if (Math.round(_ch390bNum(o.basisYuan, 0, 1e12, 0)) !== dailyRev) return;
      var cost = _ch390bCost(kind, dailyRev);
      if (Math.round(_ch390bNum(o.baseYuan, 0, 1e12, 0)) !== cost.baseYuan ||
          Math.round(_ch390bNum(o.subYuan, 0, 1e12, 0)) !== cost.subYuan ||
          Math.round(_ch390bNum(o.totalYuan, 0, 1e12, 0)) !== cost.totalYuan) return;
      var docNo = String(o.docNo || '');
      var m = new RegExp('^' + _ch390bDocPrefix[kind] + '-(\\d{8})-(\\d{3,9})$')
        .exec(docNo);
      if (!m || m[1] !== _ch390bYmd(day)) return;
      entries.push({
        id: 'chain390b-' + (+m[2]), docNo: docNo, kind: kind,
        kindName: _ch390bKindNames[kind],
        storeId: String(o.storeId), storeName: storeName,
        phaseBefore: phase, kitchenNameBefore: kitchenName,
        routeDayBefore: routeDay, departMinBefore: departMin,
        arriveMinBefore: arriveMin, lateMinBefore: lateMin,
        stockoutBefore: stockout, wasteBefore: waste,
        lossRatePctBefore: lossRatePct, costPerTripBefore: costPerTrip,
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
   * 迟到分钟与缺货份数，假记录换一家店、换个种类抢不
   * 到真记录那笔流水；认领次序按记录内容定死，不靠存
   * 档里摆的先后。 */
  var hitsByDoc = Object.create(null);
  hits.forEach(function (h) {
    if (!h.refunded) (hitsByDoc[h.docNo] || (hitsByDoc[h.docNo] = [])).push(h);
  });
  var claimOk = function (h, e) {
    return h.docNo === e.docNo && h.day === e.day &&
          h.amountYuan === e.totalYuan &&
          h.bizId === e.storeId && h.kind === e.kind &&
          h.storeName === e.storeName &&
          h.lateMin === e.lateMinBefore &&
          h.stockout === e.stockoutBefore;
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
    return e.verified || !_ch390bJournalCovered(e.day);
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
  var _st425 = _ch390bState();
  var _mo425 = _st425 && _ch390bIsObj(_st425.money) ? _st425.money : null;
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
      Math.round(_ch390bNum(st.engagedDay, 0, 100000, 0))),
    stores: storeRecs, entries: entries, agg: _agg425,
  };
}
function _ch390bPeek() {
  if (!_ch390bHasState()) return null;
  try {
    var clean = _ch390bClean(GAME.state.cross.chain390b);
    if (clean) GAME.state.cross.chain390b = clean;
    return clean;
  } catch (e) { return null; }
}
function _ch390bEnsure() {
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return null;
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object' ||
      Array.isArray(GAME.state.cross)) {
    GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  if (!_ch390bHasState()) GAME.state.cross.chain390b = _ch390bBlank(_ch390bDay());
  return _ch390bPeek();
}
/* 读档后以存档为准：传存档里的 chain390b，旧档传
 * undefined 删掉残留，不串档。 */
function chain390bRestore(saved) {
  if (arguments.length === 0) return _ch390bPeek();
  _ch390bMsg = ''; _ch390bConfirm = ''; _ch390bSelId = '';
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return null;
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object' ||
      Array.isArray(GAME.state.cross)) {
    GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  if (saved && typeof saved === 'object' && !Array.isArray(saved)) {
    GAME.state.cross.chain390b =
      _ch390bClean(JSON.parse(JSON.stringify(saved)));
  } else {
    delete GAME.state.cross.chain390b;
  }
  return _ch390bPeek();
}

/* ---------- 读现账（只读，不落键、不替别家的账落键） ---------- */
/* 公司本月利润：守卫读成本那张卡的公司口径，读不到明
 * 说暂缺，不编利润。 */
function _ch390bCompanyProfit() {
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
/* 中央厨房账原格：厨房名单、近七天送货记录、近三十天
 * 临时补料、供应商名册。只窥视，不调会补种子的入口。 */
function _ch390bKitchenBook(today) {
  var state = _ch390bState();
  var k = state && _ch390bIsObj(state.kitchen) ? state.kitchen : null;
  if (!k) return null;
  var kitchenById = Object.create(null);
  (Array.isArray(k.kitchens) ? k.kitchens : []).slice(0, 200)
    .forEach(function (kk) {
      if (!_ch390bIsObj(kk) || kk.id == null) return;
      kitchenById[String(kk.id)] = {
        name: String(kk.name || '').trim().slice(0, 60),
        state: String(kk.state || '').trim().slice(0, 20),
      };
    });
  var routeByStore = Object.create(null);
  (Array.isArray(k.routes) ? k.routes : []).slice(0, 20000)
    .forEach(function (r) {
      if (!_ch390bIsObj(r) || r.storeId == null) return;
      var d = _ch390bReadNum(r.lastDay, 0, 100000);
      if (d == null || d > today || today - d >= 7) return;
      var key = String(r.storeId);
      var cur = routeByStore[key];
      if (!cur || d > cur._day) {
        var copy = {};
        Object.keys(r).forEach(function (f) { copy[f] = r[f]; });
        copy._day = d;
        routeByStore[key] = copy;
      }
    });
  var supply = _ch390bIsObj(k.supply) ? k.supply : {};
  var emgCount = 0, emgAmount = 0, emgPremium = 0, emgKnown = false;
  if (Array.isArray(supply.emergencies)) {
    emgKnown = true;
    supply.emergencies.slice(0, 5000).forEach(function (e) {
      if (!_ch390bIsObj(e)) return;
      var d = _ch390bReadNum(e.day, 0, 100000);
      if (d == null || d > today || today - d >= 30) return;
      emgCount++;
      var amt = _ch390bReadNum(e.amount, 0, 100000000);
      var prem = _ch390bReadNum(e.premium, 0, 100000000);
      if (amt != null) emgAmount += Math.round(amt);
      if (prem != null) emgPremium += Math.round(prem);
    });
  }
  var suppliers = [];
  (Array.isArray(k.suppliers) ? k.suppliers : []).slice(0, 200)
    .forEach(function (sup) {
      if (!_ch390bIsObj(sup)) return;
      suppliers.push({
        name: String(sup.name || '').trim().slice(0, 40),
        cat: String(sup.cat || '').trim().slice(0, 20),
        alt: String(sup.alt || '').trim().slice(0, 40),
        onTime: _ch390bReadNum(sup.onTime, 0, 100),
        priceIdx: _ch390bReadNum(sup.priceIdx, 0, 3),
        status: String(sup.status || '').trim().slice(0, 20),
      });
    });
  var worstSup = null;
  suppliers.forEach(function (sup) {
    if (sup.onTime == null) return;
    if (!worstSup || sup.onTime < worstSup.onTime) worstSup = sup;
  });
  return {
    kitchenById: kitchenById,
    kitchenCount: Object.keys(kitchenById).length,
    routeByStore: routeByStore,
    emgKnown: emgKnown, emgCount30: emgCount,
    emgAmount30: emgAmount, emgPremium30: emgPremium,
    suppliers: suppliers, worstSupplier: worstSup,
    fleetMode: _ch390bIsObj(k.fleet)
      ? String(k.fleet.mode || '').trim().slice(0, 20) : '',
    strategy: _ch390bIsObj(k.schedule)
      ? String(k.schedule.strategy || '').trim().slice(0, 20) : '',
  };
}
/* 一家店送货这一串：几点到、迟到多久、缺货损耗多少、
 * 这一趟运费多少。只窥视门店与中央厨房账原格。 */
function _ch390bRow(s, today, kb) {
  var ld = _ch390bIsObj(s.lastDay) ? s.lastDay : {};
  var lastRev = _ch390bReadNum(ld.revenue, 0, 100000000);
  var todayRev = _ch390bReadNum(s.revenue, 0, 100000000);
  var dailyRev = lastRev > 0 ? Math.round(lastRev)
    : todayRev > 0 ? Math.round(todayRev) : null;
  var dailyRevSrc = lastRev > 0 ? '昨日结算' : todayRev > 0 ? '今日' : '';
  var ordersRaw = lastRev > 0 ? _ch390bReadNum(ld.orders, 0, 1000000)
    : _ch390bReadNum(s.todayCust, 0, 1000000);
  var orders = ordersRaw > 0 ? Math.round(ordersRaw) : null;
  var open = !s.status || s.status === '营业中';
  var route = kb ? (kb.routeByStore[String(s.id)] || null) : null;
  var lateMin = route ? _ch390bReadNum(route.lateMin, 0, 1440) : null;
  var stockout = route ? _ch390bReadNum(route.stockoutPortions, 0, 1000000) : null;
  var waste = route ? _ch390bReadNum(route.wastePortions, 0, 1000000) : null;
  var arriveMin = route ? _ch390bReadNum(route.arriveMin, 0, 1439) : null;
  var hasRoute = !!(route && lateMin != null && stockout != null &&
    waste != null && arriveMin != null);
  var kitchen = route && kb && route.kitchenId != null
    ? (kb.kitchenById[String(route.kitchenId)] || null) : null;
  var phase = !open ? 'closed'
    : !hasRoute ? 'missing'
    : _ch390bPhaseOf(Math.round(lateMin), Math.round(stockout));
  var rawName = String(s.name || '').trim().slice(0, 60);
  var storeRating0 = _ch390bReadNum(s.rating, 0, 5);
  var health0 = _ch390bReadNum(s.health, 0, 100);
  var row = {
    id: String(s.id), rawId: s.id,
    name: rawName || '没名字的店',
    nameOk: !!rawName && !/[<>]/.test(rawName),
    city: String(s.city || '').trim().slice(0, 20),
    zone: String(s.zone || '').trim().slice(0, 30),
    kind: String(s.kind || '').trim().slice(0, 20),
    mgr: String(s.mgr || '').trim().slice(0, 24),
    status: String(s.status || '营业中').slice(0, 20),
    open: open,
    phase: phase, phaseName: _ch390bPhaseNames[phase],
    eligible: phase === 'severe' || phase === 'late',
    kitchenName: kitchen ? kitchen.name : '',
    kitchenState: kitchen ? kitchen.state : '',
    routeDay: hasRoute ? Math.round(route._day) : null,
    routeDateTxt: hasRoute ? _ch390bDate(route._day) : '',
    departMin: route ? _ch390bReadNum(route.departMin, 0, 1439) : null,
    arriveMin: hasRoute ? Math.round(arriveMin) : null,
    lateMin: hasRoute ? Math.round(lateMin) : null,
    stockout: hasRoute ? Math.round(stockout) : null,
    waste: hasRoute ? Math.round(waste) : null,
    lossRatePct: route && _ch390bReadNum(route.lossRate, 0, 1) != null
      ? _ch390bRound2(route.lossRate * 100) : null,
    costPerTrip: route && _ch390bReadNum(route.costPerTrip, 0, 100000000) != null
      ? Math.round(route.costPerTrip) : null,
    dailyRevYuan: dailyRev, dailyRevSrc: dailyRevSrc,
    orders: orders,
    ticketYuan: dailyRev != null && orders > 0
      ? Math.round(dailyRev / orders) : null,
    storeRating: storeRating0 == null ? null : _ch390bRound1(storeRating0),
    health: health0 == null ? null : Math.round(health0),
    helpCount: 0, lastDay: 0, lastTxt: '', nextDay: 0, nextTxt: '',
    missing: [],
  };
  if (open && !kb) row.missing.push('中央厨房账');
  else if (open && !route) row.missing.push('近七天送货记录');
  else if (open && !hasRoute) row.missing.push('送货迟到与缺货读数');
  if (dailyRev == null) row.missing.push('日营收');
  return row;
}
function _ch390bBook(today, st) {
  var state = _ch390bState();
  var list = state && _ch390bIsObj(state.stores) &&
    Array.isArray(state.stores.list) ? state.stores.list : null;
  var book = { known: false, rows: [], storeCount: null,
    openCount: null, severeCount: 0, lateCount: 0,
    stockoutTotal: null, wasteTotal: null, kb: null, missing: [] };
  if (!list) {
    book.missing = ['门店名单', '中央厨房账', '日营收'];
    return book;
  }
  var kb = _ch390bKitchenBook(today);
  book.kb = kb;
  var seen = Object.create(null);
  var stockSum = 0, wasteSum = 0;
  list.slice(0, 1000).forEach(function (s) {
    if (!_ch390bIsObj(s) || _ch390bBadId(s.id)) return;
    var key = String(s.id);
    if (seen[key]) return;
    seen[key] = true;
    var row = _ch390bRow(s, today, kb);
    var rec = st && st.stores ? st.stores[key] : null;
    if (rec) {
      row.helpCount = rec.count;
      row.lastDay = rec.lastDay;
      row.lastTxt = rec.lastDay ? _ch390bDate(rec.lastDay) : '';
      row.nextDay = rec.lastDay ? rec.lastDay + _ch390bParams.coolDays : 0;
      row.nextTxt = row.nextDay > today ? _ch390bDate(row.nextDay) : '';
    }
    if (row.phase === 'severe') book.severeCount++;
    if (row.phase === 'late') book.lateCount++;
    if (row.eligible) {
      stockSum += row.stockout || 0;
      wasteSum += row.waste || 0;
    }
    book.rows.push(row);
  });
  book.storeCount = book.rows.length;
  book.openCount = book.rows.filter(function (r) { return r.open; }).length;
  book.known = book.storeCount > 0;
  if (book.severeCount || book.lateCount) {
    book.stockoutTotal = stockSum;
    book.wasteTotal = wasteSum;
  }
  /* 延误缺货的排最前、迟到的其次，缺货越多越靠前 */
  var rank = { severe: 0, late: 1, calm: 2, closed: 3, missing: 3 };
  book.rows.sort(function (a, b) {
    if (rank[a.phase] !== rank[b.phase]) return rank[a.phase] - rank[b.phase];
    return (b.stockout || 0) - (a.stockout || 0) ||
      (b.lateMin || 0) - (a.lateMin || 0);
  });
  if (!book.storeCount) book.missing.push('门店名单');
  else if (!book.severeCount && !book.lateCount) {
    book.missing.push('送货迟到的店');
  }
  return book;
}
/* 干预一回的账：照日营收算办事花费，能不能办、为什么
 * 不能，都在这里说清。 */
function _ch390bStep(row, kind, today, cash) {
  var cost = row && row.dailyRevYuan > 0
    ? _ch390bCost(kind, row.dailyRevYuan)
    : { baseYuan: _ch390bParams[kind].baseYuan, subYuan: 0, totalYuan: 0 };
  var why = '';
  if (!row) why = '没认出这是哪家店';
  else if (_ch390bBadId(row.id) || !row.nameOk) {
    why = '这家店的编号或名字暂缺，先把门店账记细了再办';
  } else if (row.phase === 'closed') {
    why = row.name + '眼下' + row.status + '，没开门备午市，货送得再急也用不上，不凭空花钱';
  } else if (row.phase === 'missing') {
    why = row.name + '的' + row.missing.join('、') +
      '有一格暂缺，先把账记细了再办，免得闭着眼睛花钱';
  } else if (row.phase === 'calm') {
    why = row.name + '最近一趟货' + _ch390bClock(row.arriveMin) +
      '就到了、没迟到，眼下' + _ch390bKindNames[kind] +
      '是白花钱，日常排车就够了';
  } else if (row.dailyRevYuan == null) {
    why = row.name + '的日营收暂缺，先把账记细了再办，免得闭着眼睛花钱';
  } else if (row.dailyRevYuan != null && !(row.dailyRevYuan > 0)) {
    why = row.name + '的日营收还没记清，先把账记细了再办，免得闭着眼睛花钱';
  } else if (!(cost.totalYuan > 0)) {
    why = row.name + '这一回的办事花费还没算清，先把账记细了再办，免得闭着眼睛花钱';
  } else if (/[<>]/.test(row.kitchenName || '')) {
    why = row.name + '送货的中央厨房名字还没记清，先把厨房账核细了再办，免得闭着眼睛花钱';
  } else if (row.nextDay > today) {
    why = '上回' + row.lastTxt + '刚给这家店办过，' +
      row.nextTxt + '之后再办下一回';
  } else if (cash == null) why = '公司现金的账还没对上，先不办';
  else if (cash < cost.totalYuan) {
    why = '这一回要花 ' + _ch390bMoney(cost.totalYuan) +
      '，公司现金只有 ' + _ch390bMoney(cash) + '，还差 ' +
      _ch390bMoney(cost.totalYuan - cash);
  }
  return {
    kind: kind, kindName: _ch390bKindNames[kind],
    baseYuan: cost.baseYuan, subYuan: cost.subYuan,
    totalYuan: cost.totalYuan,
    basisYuan: row ? row.dailyRevYuan : null,
    can: !why, why: why || '现在就可以办',
  };
}
/* 选中店的链条逐环摆：每一环读数与一句话，读不到明
 * 说暂缺；现金摆哪头与四方关系各占一环。 */
function _ch390bChain(row, group) {
  var steps = [];
  if (!row) return steps;
  var mgrTxt = row.mgr ? '店长' + row.mgr : '这家店的店长';
  var place = [row.city, row.zone].filter(Boolean).join(' · ');
  /* 一、货几点出发、几点到 */
  var shipText, shipValue;
  if (row.phase === 'closed') {
    shipText = row.name + '眼下' + row.status + '，没开门备午市，' +
      '中央厨房送货迟不迟先传不到这家店账上；重新开门了这里就会摆出来。';
    shipValue = '没开门';
  } else if (row.lateMin == null) {
    shipText = row.name + (place ? '在' + place : '') +
      '，中央厨房送货暂缺：' + row.missing.join('、') +
      '有一格没记上，不编迟到分钟。';
    shipValue = '暂缺';
  } else {
    shipText = row.name + (place ? '在' + place : '') + '，' +
      (row.kitchenName ? row.kitchenName : '中央厨房') +
      (row.kitchenState ? '（' + row.kitchenState + '）' : '') +
      '最近一趟货' + row.routeDateTxt +
      (row.departMin != null ? ' ' + _ch390bClock(row.departMin) + ' 出发、' : '') +
      _ch390bClock(row.arriveMin) + ' 到店' +
      (row.lateMin > 0
        ? '，迟到 ' + row.lateMin + ' 分钟。门店九点前要收到货备午市，' +
          '货晚一截，后厨备料、切配、出餐全跟着往后挤。'
        : '，没迟到，备午市的节奏稳得住。') +
      (group.strategy ? '眼下送货排法是「' + group.strategy + '」' +
        (group.fleetMode ? '、车队是' + group.fleetMode : '') + '。' : '');
    shipValue = _ch390bClock(row.arriveMin) + ' 到店' +
      (row.lateMin > 0 ? ' · 迟到 ' + row.lateMin + ' 分钟' : ' · 没迟到');
  }
  steps.push({ key: 'ship', label: '一、货几点出发、几点到',
    known: row.lateMin != null, value: shipValue, text: shipText });
  /* 二、缺货与损耗多少 */
  var stockText;
  if (row.stockout == null) {
    stockText = row.name + '缺货与损耗暂缺：送货记录还没摆上桌，' +
      '先算不了，不拿零冒充。';
  } else {
    stockText = row.name + '最近一趟货缺货 ' + row.stockout +
      ' 份、路上损耗 ' + row.waste + ' 份' +
      (row.lossRatePct != null ? '，损耗约占百分之' + row.lossRatePct : '') +
      (row.costPerTrip != null
        ? '，这一趟运费 ' + _ch390bMoney(row.costPerTrip) : '') +
      '。' + (row.stockout > 0
        ? '缺的份数午市就卖不出去，客人点到没有的菜，要么换菜要么走人；' +
          '损耗的份数是真金白银买的料，烂在路上最可惜。'
        : row.lateMin > 0
          ? '还没缺到卖不出去，但后厨是赶着备的，忙中出错、' +
            '出餐变慢都从这里来。'
          : '货到得准时，缺货损耗都在平常范围里。') +
      '运费与损耗钱已在配送日结那条路算过，这里不另加不另扣现金，' +
      '不重复算。';
  }
  steps.push({ key: 'stockout', label: '二、缺货与损耗多少',
    known: row.stockout != null,
    value: row.stockout == null ? '暂缺'
      : '缺货 ' + row.stockout + ' 份 · 损耗 ' + row.waste + ' 份',
    text: stockText });
  /* 三、临时补料多付多少价差 */
  var emgText;
  if (!group.emgKnown) {
    emgText = '临时补料的账暂缺：中央厨房账里还没记到这一格，' +
      '多付多少价差先算不了，不编。';
  } else if (group.emgCount30 > 0) {
    emgText = '近三十天全集团临时找备选供应商补料 ' + group.emgCount30 +
      ' 回，一共付了 ' + _ch390bMoney(group.emgAmount30) +
      '，比平常价多付的价差一共 ' + _ch390bMoney(group.emgPremium30) +
      '。货到晚了、断了，店里等不起，只能现款买贵料，' +
      '价差就是延误传到账上的真金白银。' +
      (group.worstSupplier
        ? '供应商里' + group.worstSupplier.name + '（' +
          group.worstSupplier.cat + '）准时约百分之' +
          group.worstSupplier.onTime +
          (group.worstSupplier.alt
            ? '，备选是' + group.worstSupplier.alt : '') + '。' : '') +
      '这截价差已经付过、记在中央厨房账上，这里只摆出来看，' +
      '不重复算。';
  } else {
    emgText = '近三十天没有临时找备选供应商补料的记录，' +
      '价差这一截眼下没花钱；货再晚下去、缺到午市卖不出去，' +
      '店里就得现款买贵料了。' +
      (group.worstSupplier
        ? '供应商里' + group.worstSupplier.name + '（' +
          group.worstSupplier.cat + '）准时约百分之' +
          group.worstSupplier.onTime +
          (group.worstSupplier.alt
            ? '，备选是' + group.worstSupplier.alt : '') + '。' : '');
  }
  steps.push({ key: 'premium', label: '三、临时补料多付多少价差',
    known: !!group.emgKnown,
    value: !group.emgKnown ? '暂缺'
      : group.emgCount30 > 0
        ? '近三十天多付 ' + _ch390bMoney(group.emgPremium30)
        : '近三十天没补料',
    text: emgText });
  /* 四、出餐与日营收被拖到哪 */
  var revText;
  if (row.phase === 'closed') {
    revText = row.name + '没开门，出餐与营收眼下都用不上这趟货。';
  } else {
    revText = row.name + '日营收约 ' +
      (row.dailyRevYuan == null ? '暂缺'
        : _ch390bMoney(row.dailyRevYuan) + '（' + row.dailyRevSrc + '）') +
      (row.orders != null ? '、一天约 ' + row.orders + ' 单' : '') +
      (row.ticketYuan != null ? '、客单约 ' + _ch390bMoney(row.ticketYuan) : '') +
      (row.storeRating != null ? '，评分 ' + row.storeRating + ' 分' : '，评分暂缺') +
      (row.health != null ? '、店况 ' + row.health + ' 分' : '') + '。' +
      (row.phase === 'severe'
        ? '货晚到缺货，午市能卖的菜先少一截，出餐再赶也变不出料来；' +
          '缺货份数与客单对不上，少卖多少钱不硬折，明说暂缺，' +
          '真卖多少由门店那本账记。'
        : row.phase === 'late'
          ? '货迟到但还没缺货，后厨赶工备料，出餐慢一截、' +
            '客人等久了口碑跟着动。'
          : '货准时到，出餐与营收照平常走。');
  }
  steps.push({ key: 'revenue', label: '四、出餐与日营收被拖到哪',
    known: row.open && row.dailyRevYuan != null,
    value: row.dailyRevYuan == null ? '暂缺'
      : '日营收约 ' + _ch390bMoney(row.dailyRevYuan),
    text: revText });
  /* 五、传到门店与集团账 */
  var moneyText;
  if (row.phase === 'missing' || row.phase === 'closed') {
    moneyText = row.name + '送货延误这串眼下摆不全，传到账上多少先算不了；' +
      '公司现金眼下 ' +
      (group.cashYuan == null ? '暂缺' : _ch390bMoney(group.cashYuan)) + '。';
  } else {
    moneyText = row.name + '最近一趟货迟到 ' + row.lateMin +
      ' 分钟、缺货 ' + row.stockout + ' 份、损耗 ' + row.waste + ' 份' +
      (row.costPerTrip != null
        ? '，这一趟运费 ' + _ch390bMoney(row.costPerTrip) : '') +
      (group.severeCount || group.lateCount
        ? '；眼下延误缺货的店 ' + group.severeCount + ' 家、送货迟到的 ' +
          group.lateCount + ' 家，这几家缺货一共 ' + group.stockoutTotal +
          ' 份、损耗一共 ' + group.wasteTotal + ' 份'
        : '') +
      (group.emgKnown && group.emgPremium30 > 0
        ? '，近三十天临时补料价差一共多付 ' +
          _ch390bMoney(group.emgPremium30) : '') +
      '。公司现金眼下 ' +
      (group.cashYuan == null ? '暂缺' : _ch390bMoney(group.cashYuan)) +
      (group.companyProfit
        ? '，' + (group.companyProfit.ymTxt || '本月') + '公司利润约 ' +
          _ch390bMoney(group.companyProfit.profitYuan)
        : '，公司本月利润暂缺') +
      '。一趟货晚到，先动的是这家店的备料与出餐，再动损耗、' +
      '临时补料价差与集团现金；别家店货到得准时，不跟着一起变。';
  }
  steps.push({ key: 'money', label: '五、传到门店与集团账',
    known: row.eligible || row.phase === 'calm',
    value: row.stockout != null
      ? '缺货 ' + row.stockout + ' 份 · 损耗 ' + row.waste + ' 份' : '暂缺',
    text: moneyText });
  /* 六、现金摆哪头 */
  var expCost = row.dailyRevYuan > 0
    ? _ch390bCost('expedite', row.dailyRevYuan).totalYuan : null;
  var bufCost = row.dailyRevYuan > 0
    ? _ch390bCost('buffer', row.dailyRevYuan).totalYuan : null;
  var oppText;
  if (expCost == null || !row.eligible) {
    oppText = row.phase === 'calm'
      ? '送货准时，央厨加急专车补送与门店备料缓冲眼下都是白花钱；' +
        '现金留着，等哪家店货晚到再比。'
      : '日营收暂缺或这家店送货账暂缺，央厨加急专车补送与门店备料缓冲' +
        '哪头划算先算不了；现金先留在公司账上，等账记进来再比。';
  } else {
    oppText = '央厨加急专车补送眼下要花 ' + _ch390bMoney(expCost) +
      '，现金先出去这一截，换的是专车先送这家店、司机线路盯紧，' +
      '货别再晚到午市；门店备料缓冲一轮花 ' + _ch390bMoney(bufCost) +
      '，便宜些，店里提前备一轮缓冲料、跟就近供应商把临时补料' +
      '的价与量先谈清，货晚了也有料顶上、价差少付些。' +
      '什么都不办，下一趟货照原线路走' +
      (row.stockout > 0
        ? '，缺货 ' + row.stockout + ' 份的窟窿还得靠临场补' : '') +
      '；加急专车跟一天营收比约是 ' +
      _ch390bRound1(expCost / Math.max(1, row.dailyRevYuan) * 100) +
      '%。哪头划算，看是路上堵、排车不合理，还是店里一点缓冲都没有、' +
      '现金眼下紧不紧。真卖多少仍走门店那条路，这一笔不重复算。';
  }
  steps.push({ key: 'opportunity', label: '六、加急专车还是备料缓冲',
    known: expCost != null && row.eligible,
    value: row.lateMin != null
      ? '迟到 ' + row.lateMin + ' 分钟' : '暂缺',
    text: oppText });
  /* 七、四方关系 */
  steps.push({ key: 'people', label: '七、谁和谁连着', known: true,
    value: row.name,
    text: '中央厨房排产出货、定线路与出发时刻，货出得晚、' +
      '一趟串太多家，后面的店全跟着晚；司机在路上跑，堵车、' +
      '卸货慢、线路不顺都变成迟到分钟，货在车上越久损耗越高；' +
      mgrTxt + '守备料与出餐，货没到只能改菜单、赶工、' +
      '临时找供应商补料，客人等久了口碑跟着动；供应商与备选' +
      '在旁边候着，平常价供货、临时补料现款贵一截，价差多少' +
      '看关系与量。延误先动的是到店时刻，跟着动的是缺货损耗' +
      '与出餐，再往后才是临时补料价差、门店营收与集团现金；' +
      '拖着不理，天天午市手忙脚乱。' });
  return steps;
}
/* ---------- 一个月回看：办时各环读数对眼下同一家店 ---------- */
function _ch390bEntryView(e, rowById, today) {
  var row = rowById[e.storeId] || null;
  var dueDay = e.day + _ch390bParams.windowDays;
  var cmp = function (label, before, now) {
    if (before == null && now == null) return '';
    return label + '办时' + (before == null ? '暂缺' : before) +
      '、眼下' + (now == null ? '暂缺' : now);
  };
  var parts = [
    cmp('送货样子', _ch390bPhaseNames[e.phaseBefore],
      row ? row.phaseName : null),
    cmp('到店时刻', _ch390bClock(e.arriveMinBefore),
      row && row.arriveMin != null ? _ch390bClock(row.arriveMin) : null),
    cmp('迟到', e.lateMinBefore + ' 分钟',
      row && row.lateMin != null ? row.lateMin + ' 分钟' : null),
    cmp('缺货', e.stockoutBefore + ' 份',
      row && row.stockout != null ? row.stockout + ' 份' : null),
    cmp('损耗', e.wasteBefore + ' 份',
      row && row.waste != null ? row.waste + ' 份' : null),
    cmp('日营收', _ch390bMoney(e.dailyRevBefore),
      row && row.dailyRevYuan != null
        ? _ch390bMoney(row.dailyRevYuan) : null),
  ].filter(Boolean);
  var text = _ch390bDate(e.day) + '给' + e.storeName + '办了' + e.kindName +
    '（单号 ' + e.docNo + '），花了' +
    _ch390bMoney(e.totalYuan) + '；' + parts.join('；') +
    (!row ? '。这家店眼下不在门店名单上，变化先对照不了。'
      : today >= dueDay
        ? '。已经满一个月，变化只对照，不都算到这一笔头上。'
        : '。还没满一个月，' + _ch390bDate(dueDay) + '再回看，变化只对照。');
  return {
    docNo: e.docNo, kind: e.kind, kindName: e.kindName,
    storeId: e.storeId, storeName: e.storeName,
    phaseBefore: e.phaseBefore, phaseNow: row ? row.phase : null,
    lateMinBefore: e.lateMinBefore, lateMinNow: row ? row.lateMin : null,
    stockoutBefore: e.stockoutBefore,
    stockoutNow: row ? row.stockout : null,
    wasteBefore: e.wasteBefore, wasteNow: row ? row.waste : null,
    arriveMinBefore: e.arriveMinBefore,
    arriveMinNow: row ? row.arriveMin : null,
    dailyRevBefore: e.dailyRevBefore,
    dailyRevNow: row ? row.dailyRevYuan : null,
    totalYuan: e.totalYuan, day: e.day, dateTxt: _ch390bDate(e.day),
    dueTxt: _ch390bDate(dueDay), due: today >= dueDay,
    text: text,
  };
}
function _ch390bReview(st, rowById, today) {
  var P = _ch390bParams;
  var history = st ? st.entries.map(function (e) {
    return _ch390bEntryView(e, rowById, today);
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
      _ch390bMoney(recent.totalYuan) + '；再往前一个月办过' +
      earlier.count + '回，共花' + _ch390bMoney(earlier.totalYuan) +
      '。每回办时货几点到、迟到多少分钟、缺货损耗多少份，' +
      '眼下各是多少，都在下面对照。'
    : '近一个月还没亲手给哪家店办央厨加急专车补送或门店备料缓冲一轮' +
      (earlier.count
        ? '；再往前一个月办过' + earlier.count + '回，共花' +
          _ch390bMoney(earlier.totalYuan) + '。'
        : '；哪家店货晚到，就亲手办一回，一个月后回看。');
  return { recent: recent, earlier: earlier, text: text, history: history };
}

/* ---------- 只读现状 ---------- */
function chain390bView(selId) {
  var P = _ch390bParams;
  var today = _ch390bDay();
  var cash = _ch390bCash();
  var st = _ch390bPeek();
  var book = _ch390bBook(today, st);
  var rowById = Object.create(null);
  book.rows.forEach(function (r) { rowById[r.id] = r; });
  var kb = book.kb;
  var group = {
    cashYuan: cash,
    storeKnown: book.known,
    storeCount: book.storeCount, openCount: book.openCount,
    severeCount: book.severeCount, lateCount: book.lateCount,
    stockoutTotal: book.stockoutTotal, wasteTotal: book.wasteTotal,
    kitchenCount: kb ? kb.kitchenCount : null,
    fleetMode: kb ? kb.fleetMode : '',
    strategy: kb ? kb.strategy : '',
    emgKnown: kb ? kb.emgKnown : false,
    emgCount30: kb ? kb.emgCount30 : null,
    emgAmount30: kb ? kb.emgAmount30 : null,
    emgPremium30: kb ? kb.emgPremium30 : null,
    worstSupplier: kb ? kb.worstSupplier : null,
    companyProfit: _ch390bCompanyProfit(),
  };
  var want = selId != null && selId !== '' ? String(selId) : _ch390bSelId;
  var sel = want ? rowById[want] || null : null;
  if (!sel && want) {
    book.rows.forEach(function (r) { if (!sel && r.name === want) sel = r; });
  }
  if (!sel) sel = book.rows[0] || null;
  var missing = [];
  if (!book.storeCount) {
    missing.push('门店名单暂缺，哪家店货晚到先看不了，不编迟到。');
  } else if (!book.severeCount && !book.lateCount) {
    missing.push('眼下没有送货迟到的店，这串先摆送货准时的店，不编迟到。');
  }
  if (cash == null) {
    missing.push('公司现金的账还没对上，干预要花多少、够不够付先看不了。');
  }
  if (sel && sel.missing.length) {
    missing.push(sel.name + '的' + sel.missing.join('、') +
      '暂缺，读到多少摆多少，不拿估算数充数。');
  }
  var review = _ch390bReview(st, rowById, today);
  var text;
  if (!book.rows.length) {
    text = '门店名单还没对上，中央厨房送货延误这串先看不了，不编迟到、不编缺货。';
  } else {
    text = '门店名单上 ' + book.storeCount + ' 家店，延误缺货的 ' +
      book.severeCount + ' 家、送货迟到的 ' + book.lateCount + ' 家' +
      (book.stockoutTotal != null
        ? '，这几家缺货一共 ' + book.stockoutTotal + ' 份、损耗一共 ' +
          book.wasteTotal + ' 份' : '') +
      '。眼下看的是' + sel.name + '（' + sel.phaseName + '）' +
      (sel.lateMin != null
        ? '，最近一趟货' + _ch390bClock(sel.arriveMin) + ' 到店、迟到 ' +
          sel.lateMin + ' 分钟、缺货 ' + sel.stockout + ' 份' : '') +
      '。' + (cash == null ? '' : '公司现金眼下 ' + _ch390bMoney(cash) + '。');
  }
  return {
    known: book.rows.length > 0, day: today, dateTxt: _ch390bDate(today),
    cashYuan: cash, group: group,
    rows: book.rows.slice(0, P.topRows), allRows: book.rows,
    selId: sel ? sel.id : '', sel: sel,
    chain: sel ? _ch390bChain(sel, group) : [],
    steps: sel ? {
      expedite: _ch390bStep(sel, 'expedite', today, cash),
      buffer: _ch390bStep(sel, 'buffer', today, cash),
    } : null,
    history: review.history, review: review,
    missing: missing, text: text,
  };
}
/* ---------- 大额核对（与其它部门同一道门） ---------- */
function _ch390bGate(fee, opts, what) {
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
      _ch390bMoney(fee) + '，没确认之前一分钱不动。',
  };
}
function _ch390bGateRollback(opts) {
  try {
    if (typeof governanceMajorGateRollback === 'function') {
      governanceMajorGateRollback(opts);
    }
  } catch (e) {}
}
function _ch390bGateCommit(opts) {
  try {
    if (typeof governanceMajorGateCommit === 'function') {
      governanceMajorGateCommit(opts);
    }
  } catch (e) {}
}
/* 公司现金一处出口：央厨加急专车补送与出餐打包整改一
 * 轮的办事费只从这里走，misc 科目、挂这家店编号。付
 * 不出去整笔不动。 */
function _ch390bPayCompany(total, why, storeId) {
  try {
    return !!(typeof GAME !== 'undefined' && GAME.mut && GAME.mut.money &&
      typeof GAME.mut.money.spend === 'function' &&
      GAME.mut.money.spend(total, why,
        { acct: 'misc', bizRef: { type: 'chain390b', id: storeId },
          memo: why }));
  } catch (e) { return false; }
}
/* 付了钱记录却没留住时的退回出口：照原金额退回公司现
 * 金、摘要写清退回与单号，不冒充干预凭证；退不回去
 * 就明说，不装没事。 */
function _ch390bRefundCompany(total, docNo, bizId) {
  try {
    var why = '办事费退回（单号 ' + docNo + '）';
    return !!(typeof GAME !== 'undefined' && GAME.mut && GAME.mut.money &&
      typeof GAME.mut.money.earn === 'function' &&
      GAME.mut.money.earn(total, why,
        { acct: 'misc', bizRef: { type: 'chain390b', id: bizId },
          memo: why }));
  } catch (e) { return false; }
}
/* 付钱后验记录存活：照白名单再收一遍后这张单还在，
 * 才算真办成；不在就是快照越界被清洗丢掉，须退钱。 */
function _ch390bRecordAlive(docNo) {
  var st = _ch390bPeek();
  return !!(st && Array.isArray(st.entries) &&
    st.entries.some(function (e) { return e.docNo === docNo; }));
}

/* ---------- 亲手干预：央厨加急专车补送 / 门店备料缓冲一轮（两步确认） ---------- */
function chain390bHelp(storeId, kindName, confirmed, opts) {
  opts = (opts && typeof opts === 'object' && !Array.isArray(opts)) ? opts : {};
  var kind = _ch390bKindId(kindName);
  if (!kind) {
    return _ch390bReject('kind',
      '没认出办哪一件，先选央厨加急专车补送还是门店备料缓冲一轮再办，钱一分没动。');
  }
  var view0 = chain390bView(storeId);
  var row0 = view0.sel;
  if (!row0 || (String(row0.id) !== String(storeId) &&
      row0.name !== String(storeId))) {
    return _ch390bReject('store',
      '门店名单上没认出这家店，先选一家再办，钱一分没动。');
  }
  var today = _ch390bDay();
  var view = view0;
  var row = row0;
  var step = view.steps ? view.steps[kind] : null;
  if (!step || !step.can) {
    return _ch390bReject('help',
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
    _ch390bConfirm = confirmKey421;
    _ch390bSelId = row.id;
    return _ch390bReject('confirm',
      '真要给' + row.name + '办' + step.kindName + '吗？最近一趟货' +
      _ch390bClock(row.arriveMin) + ' 到店、迟到 ' + row.lateMin +
      ' 分钟、缺货 ' + row.stockout + ' 份、损耗 ' + row.waste +
      ' 份，日营收约 ' + _ch390bMoney(row.dailyRevYuan) +
      '。' + (kind === 'expedite'
        ? '中央厨房排一辆专车先送这家店、司机线路盯紧，办事底钱 '
        : '店长提前备一轮缓冲料、跟就近供应商把临时补料的价与量先谈清，办事底钱 ') +
      _ch390bMoney(step.baseYuan) + '、跑动花费 ' +
      _ch390bMoney(step.subYuan) + '，一共 ' +
      _ch390bMoney(step.totalYuan) +
      '，钱从公司现金出。这一笔只记你亲手办过这件事和当时迟到缺货，' +
      '不改送货记录、不改缺货损耗、不替店里买料，真卖多少仍走门店那条路，' +
      '同一笔钱不算两遍。一个月后回看当时与眼下对照。' +
      '想好了再确认，什么都还没变。',
      { needConfirm: true, storeId: row.id, kind: kind,
        phase: row.phase, lateMin: row.lateMin, stockout: row.stockout,
        waste: row.waste, arriveMin: row.arriveMin,
        dailyRevYuan: row.dailyRevYuan,
        totalYuan: step.totalYuan });
  }
  var askedKey = kind + ':' + row.id + ':';
  if (_ch390bConfirm.indexOf(askedKey) === 0 &&
      _ch390bConfirm !== confirmKey421) {
    var askedYuan = +String(_ch390bConfirm).split(':')[2];
    _ch390bConfirm = confirmKey421;
    _ch390bSelId = row.id;
    return _ch390bReject('confirm',
      '这一回和刚才问你时对不上了：刚才一共 ' +
      _ch390bMoney(askedYuan) + '，眼下一共 ' +
      _ch390bMoney(step.totalYuan) +
      '，钱一分没动。照眼下再确认一遍，确认了才办。',
      { needConfirm: true, storeId: row.id, kind: kind,
        askedYuan: askedYuan, totalYuan: step.totalYuan });
  }
  var gateOpts = {
    confirm: true, founderConfirmed: opts.founderConfirmed === true,
  };
  var gate = _ch390bGate(step.totalYuan, gateOpts, '这一回干预');
  if (gate) { _ch390bMsg = gate.msg; return gate; }
  /* 确认了才落键；办不成把新格收走，整笔零副作用 */
  var hadKey = _ch390bHasState();
  var st = _ch390bEnsure();
  var undoKey = function () {
    if (!hadKey) {
      try { delete GAME.state.cross.chain390b; } catch (e) {}
    }
  };
  if (!st) {
    _ch390bGateRollback(gateOpts);
    return _ch390bReject('state', '眼下记不下这一笔，过会儿再试，钱一分没动。');
  }
  /* 动手前再对一遍迟到、缺货与日营收，对不上整笔不动 */
  var fresh = chain390bView(row.id);
  var freshRow = fresh.sel;
  var freshStep = fresh.steps ? fresh.steps[kind] : null;
  if (!freshRow || String(freshRow.id) !== String(row.id) ||
      !freshStep || !freshStep.can ||
      JSON.stringify(freshRow) !== JSON.stringify(row) ||
      fresh.cashYuan !== view.cashYuan ||
      freshRow.phase !== row.phase ||
      freshRow.lateMin !== row.lateMin ||
      freshRow.stockout !== row.stockout ||
      freshRow.waste !== row.waste ||
      freshRow.arriveMin !== row.arriveMin ||
      freshRow.routeDay !== row.routeDay ||
      freshRow.dailyRevYuan !== row.dailyRevYuan ||
      freshStep.totalYuan !== step.totalYuan) {
    undoKey();
    _ch390bGateRollback(gateOpts);
    return _ch390bReject('help',
      row.name + '眼下的账和刚才对不上，先不办，钱一分没动。',
      { storeId: row.id, kind: kind });
  }
  row = freshRow;
  step = freshStep;
  st = _ch390bPeek() || st;
  var seq = _ch390bNextSeq(st);
  var docNo = _ch390bDocPrefix[kind] + '-' + _ch390bYmd(today) + '-' +
    String(seq).padStart(3, '0');
  var basis = row.name + '最近一趟货' + _ch390bClock(row.arriveMin) +
    ' 到店、迟到 ' + row.lateMin + ' 分钟、缺货 ' + row.stockout +
    ' 份、损耗 ' + row.waste + ' 份，日营收约 ' +
    _ch390bMoney(row.dailyRevYuan) +
    '；亲手办' + step.kindName + '，底钱 ' +
    _ch390bMoney(step.baseYuan) + '、跑动花费 ' +
    _ch390bMoney(step.subYuan) +
    '，钱从公司现金出，不改送货记录与缺货损耗，真卖多少仍走门店那条路。';
  var why = step.kindName + ' ' + row.name +
    ' 迟到' + row.lateMin + '分钟 缺货' + row.stockout + '份' +
    '（单号 ' + docNo + '）';
  if (!_ch390bPayCompany(step.totalYuan, why, row.rawId)) {
    undoKey();
    _ch390bGateRollback(gateOpts);
    return _ch390bReject('settle',
      '这一回的钱没能付出去，干预没办成，钱一分没动，稍后再试。',
      { storeId: row.id, kind: kind });
  }
  st.seq = Math.max(Math.min(st.seq || 0, 999999999), seq);
  st.entries.unshift({
    id: 'chain390b-' + seq, docNo: docNo, kind: kind,
    kindName: step.kindName,
    storeId: row.id, storeName: row.name,
    phaseBefore: row.phase, kitchenNameBefore: row.kitchenName,
    routeDayBefore: row.routeDay, departMinBefore: row.departMin,
    arriveMinBefore: row.arriveMin, lateMinBefore: row.lateMin,
    stockoutBefore: row.stockout, wasteBefore: row.waste,
    lossRatePctBefore: row.lossRatePct,
    costPerTripBefore: row.costPerTrip,
    dailyRevBefore: row.dailyRevYuan,
    storeRatingBefore: row.storeRating, healthBefore: row.health,
    basisYuan: row.dailyRevYuan,
    baseYuan: step.baseYuan, subYuan: step.subYuan,
    totalYuan: step.totalYuan,
    day: today, basis: basis, seqNo: seq, verified: true,
  });
  _ch390bPeek(); /* 照白名单再收一遍，次数与日子现算 */
  if (!_ch390bRecordAlive(docNo)) {
    var refunded = _ch390bRefundCompany(step.totalYuan, docNo, row.rawId);
    _ch390bGateRollback(gateOpts);
    undoKey();
    _ch390bConfirm = '';
    return _ch390bReject('settle',
      refunded
        ? '这一回的账没能记稳，办事费已退回公司现金，先不办，稍后再试。'
        : '这一回的账没能记稳，办事费退回也失败了，先别重复办，核对公司现金流水（单号 ' + docNo + '）再说。',
      { storeId: row.id, kind: kind });
  }
  _ch390bGateCommit(gateOpts);
  _ch390bConfirm = '';
  _ch390bSelId = row.id;
  try {
    if (typeof feedAdd === 'function') {
      feedAdd('运营管理中心', '门店运营',
        '亲手给' + row.name + '办了' + step.kindName + '，花了 ' +
        _ch390bMoney(step.totalYuan) + '（单号 ' + docNo +
        '）；当时迟到 ' + row.lateMin + ' 分钟、缺货 ' +
        row.stockout + ' 份，一个月后回看对照。',
        '经营');
    }
  } catch (e) {}
  _ch390bMsg = '✓ ' + _ch390bDate(today) + '，给' + row.name +
    '办了' + step.kindName + '（单号 ' + docNo + '），花了 ' +
    _ch390bMoney(step.totalYuan) + '（底钱 ' +
    _ch390bMoney(step.baseYuan) + '、跑动花费 ' +
    _ch390bMoney(step.subYuan) + '）；当时迟到 ' + row.lateMin +
    ' 分钟、缺货 ' + row.stockout + ' 份，' +
    _ch390bDate(today + _ch390bParams.coolDays) +
    '回看当时与眼下对照。同一家店隔三十天再办下一回。';
  return {
    ok: true, docNo: docNo, kind: kind, kindName: step.kindName,
    storeId: row.id, storeName: row.name,
    phaseBefore: row.phase, lateMinBefore: row.lateMin,
    stockoutBefore: row.stockout, wasteBefore: row.waste,
    arriveMinBefore: row.arriveMin, routeDayBefore: row.routeDay,
    dailyRevBefore: row.dailyRevYuan,
    baseYuan: step.baseYuan, subYuan: step.subYuan,
    totalYuan: step.totalYuan,
    dateTxt: _ch390bDate(today), basis: basis, msg: _ch390bMsg,
  };
}
/* 统一动作入口：卡片按钮与别处调用都走这里 */
function chain390bAct(act, arg, confirmed) {
  var kind = _ch390bKindId(act);
  if (kind) {
    var storeId = arg && typeof arg === 'object' ? arg.storeId : arg;
    return chain390bHelp(storeId, kind, confirmed === true,
      { founderConfirmed: confirmed === true });
  }
  return { ok: false, reason: 'act', msg: '这件事先不做，中央厨房送货延误这串慢慢看。' };
}

/* ---------- 卡片：中央厨房送货延误怎么传到账上（只看不落键） ---------- */
function _ch390bBtnStyle(disabled, active) {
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
function _ch390bHeadStyle() {
  return 'margin-top:10px;font-weight:700;color:#E8C87E;overflow-wrap:anywhere';
}
function _ch390bSubStyle() {
  return 'opacity:.82;font-size:12px;color:#D8E2DC;overflow-wrap:anywhere';
}
function _ch390bRowHtml(label, amountTxt, note) {
  return '<div style="box-sizing:border-box;display:flex;flex-wrap:wrap;' +
    'justify-content:space-between;gap:4px 12px;min-width:0;' +
    'padding:4px 0;border-top:1px solid rgba(216,178,106,.28)">' +
    '<span style="flex:1 1 160px;min-width:0;overflow-wrap:anywhere">' +
    _ch390bEsc(label) +
    (note ? ' <span style="' + _ch390bSubStyle() + '">' +
      _ch390bEsc(note) + '</span>' : '') +
    '</span><span style="flex:0 1 auto;min-width:0;text-align:right;' +
    'font-weight:700;overflow-wrap:anywhere;color:#E8C87E">' +
    _ch390bEsc(amountTxt) + '</span></div>';
}
function chain390bCardHTML() {
  var view = chain390bView();
  var html = '<div class="chain390b-card" style="' +
    'box-sizing:border-box;min-width:0;overflow-wrap:anywhere;' +
    'background:linear-gradient(165deg,rgba(20,36,44,.92),' +
    'rgba(24,42,50,.88) 58%,rgba(18,32,40,.92));' +
    'backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);' +
    'border:1px solid rgba(216,178,106,.45);' +
    'border-left:4px solid #C99A3C;border-radius:16px;' +
    'padding:12px;color:#F3EAD8">';
  html += '<div style="' + _ch390bSubStyle() + '">' +
    '总部运营把中央厨房送货延误这串摆开看：货几点出发几点到、' +
    '迟到多少分钟、缺货损耗多少份、临时补料多付多少价差、' +
    '出餐与日营收被拖到哪、传到门店与公司账上多少；' +
    '哪家店货晚到，就亲手办央厨加急专车补送、或门店备料缓冲一轮。' +
    '</div>';
  if (_ch390bMsg) {
    html += '<div role="status" style="margin:6px 0;overflow-wrap:anywhere">' +
      _ch390bEsc(_ch390bMsg) + '</div>';
  }
  html += '<div style="margin:6px 0;overflow-wrap:anywhere">' +
    _ch390bEsc(view.text) + '</div>';
  html += '<div style="' + _ch390bHeadStyle() + '">▲ 哪家店货晚到</div>';
  if (!view.rows.length) {
    html += '<div style="' + _ch390bSubStyle() + ';padding:2px 0">' +
      '门店名单暂缺，排行先空着，不编哪家货晚到。' + '</div>';
  }
  var rowsShown = (_ch390bShowAll && view.allRows) ? view.allRows : view.rows;
  if (view.allRows && view.allRows.length > view.rows.length) {
    html += '<div style="' + _ch390bSubStyle() + ';padding:2px 0">' +
      (_ch390bShowAll
        ? '门店名单上一共 ' + view.allRows.length + ' 家店，全摆出来了。'
        : '先摆最要紧的 ' + view.rows.length + ' 家店，还有 ' +
          (view.allRows.length - view.rows.length) +
          ' 家店没摆出来。') + '</div>';
    html += '<button type="button" data-ch390b-act="more" style="' +
      _ch390bBtnStyle(false, _ch390bShowAll) + '">' +
      (_ch390bShowAll ? '收起，只看最要紧的 ' + view.rows.length + ' 家店'
        : '展开全部 ' + view.allRows.length + ' 家店，挨个都能选') +
      '</button>';
  }
  rowsShown.forEach(function (r) {
    var active = r.id === view.selId;
    html += '<div style="box-sizing:border-box;min-width:0;padding:5px 0;' +
      'border-top:1px solid rgba(216,178,106,.28)">';
    html += _ch390bRowHtml(
      (r.eligible ? '▲ ' : '● ') + r.name,
      r.phaseName + (r.lateMin != null
        ? ' · 迟到 ' + r.lateMin + ' 分钟' : ''),
      [[[r.city, r.zone].filter(Boolean).join(' · '),
        r.mgr ? '店长' + r.mgr : '',
        r.arriveMin != null ? _ch390bClock(r.arriveMin) + ' 到店' : '到店时刻暂缺',
        r.kitchenName ? r.kitchenName + '送货' : '',
        r.stockout != null ? '缺货 ' + r.stockout + ' 份' : '',
        r.waste != null ? '损耗 ' + r.waste + ' 份' : '']
        .filter(Boolean).join('，'),
       r.lastDay ? '上回' + r.lastTxt + '办过' +
         (r.nextTxt ? '，' + r.nextTxt + '之后再办' : '') : '',
      ].filter(Boolean).join('；'));
    html += '<button type="button" data-ch390b-act="sel|' +
      _ch390bEsc(encodeURIComponent(r.id)) +
      '" aria-pressed="' + (active ? 'true' : 'false') + '" style="' +
      _ch390bBtnStyle(false, active) + '">' +
      (active ? '● 正在看这家' : '◆ 看这家') + ' · ' +
      _ch390bEsc(r.name) + '</button>';
    html += '</div>';
  });
  if (view.sel) {
    html += '<div style="' + _ch390bHeadStyle() + '">☰ ' +
      _ch390bEsc(view.sel.name) + '这一串</div>';
    view.chain.forEach(function (s) {
      html += _ch390bRowHtml(s.label, s.value, '');
      html += '<div style="' + _ch390bSubStyle() + ';padding:2px 0">' +
        _ch390bEsc(s.text) + '</div>';
    });
  }
  view.missing.forEach(function (m) {
    html += '<div style="' + _ch390bSubStyle() + ';padding:2px 0">' +
      _ch390bEsc(m) + '</div>';
  });
  if (view.sel && view.steps) {
    var sel = view.sel;
    html += '<div style="' + _ch390bHeadStyle() + '">¥ 亲手干预 · ' +
      _ch390bEsc(sel.name) + '</div>';
    html += '<div style="margin:4px 0;overflow-wrap:anywhere">' +
      '钱从公司现金出、记在这家店名下；这一笔只记干预本身与当时迟到缺货，' +
      '不改送货记录与缺货损耗，不替店里买料，一个月后回看当时与眼下对照。' +
      '</div>';
    _ch390bKinds.forEach(function (kind) {
      var step = view.steps[kind];
      var confirming = _ch390bConfirm.indexOf(kind + ':' + sel.id + ':') === 0;
      html += '<div style="display:flex;flex-wrap:wrap;min-width:0">';
      if (confirming) {
        html += '<span style="flex:1 1 220px;min-width:0;margin:4px 0;' +
          'overflow-wrap:anywhere">真要给' + _ch390bEsc(sel.name) +
          '办' + step.kindName + '吗？一共 ' + _ch390bMoney(step.totalYuan) +
          '，钱从公司现金出。</span>';
        html += '<button type="button" data-ch390b-act="yes|' + kind + '|' +
          _ch390bEsc(encodeURIComponent(sel.id)) + '" style="' +
          _ch390bBtnStyle(false, true) + '">¥ 就这样办</button>';
        html += '<button type="button" data-ch390b-act="no" style="' +
          _ch390bBtnStyle(false, false) + '">✦ 再想想</button>';
      } else {
        html += '<button type="button" data-ch390b-act="ask|' + kind + '|' +
          _ch390bEsc(encodeURIComponent(sel.id)) + '"' +
          (step.can ? '' : ' disabled') + ' style="' +
          _ch390bBtnStyle(!step.can, false) + '">¥ ' + step.kindName +
          ' · ' + _ch390bMoney(step.totalYuan) + '</button>';
      }
      html += '</div>';
      html += '<div style="' + _ch390bSubStyle() + ';padding:2px 0">' +
        step.kindName + '，底钱 ' +
        _ch390bMoney(step.baseYuan) + '、跑动花费 ' +
        _ch390bMoney(step.subYuan) + '；' +
        _ch390bEsc(step.why) + '。</div>';
    });
  }
  html += '<div style="' + _ch390bHeadStyle() + '">☰ 一个月回看</div>';
  html += '<div style="margin:4px 0;overflow-wrap:anywhere">' +
    _ch390bEsc(view.review.text) + '</div>';
  if (view.history.length > 6) {
    html += '<div style="' + _ch390bSubStyle() + ';padding:2px 0">' +
      '流水一共 ' + view.history.length + ' 笔，先摆最近 6 笔，还有 ' +
      (view.history.length - 6) + ' 笔更早的没摆出来。</div>';
  }
  view.history.slice(0, 6).forEach(function (e) {
    html += '<div style="' + _ch390bSubStyle() + ';padding:2px 0">' +
      _ch390bEsc(e.text) + '</div>';
  });
  html += '</div>';
  return html;
}
function chain390bBind(root, rerender) {
  if (!root || !root.querySelectorAll) return;
  var done = function (m) {
    _ch390bMsg = m || '';
    if (typeof rerender === 'function') rerender();
    else if (root) { root.innerHTML = chain390bCardHTML(); chain390bBind(root); }
  };
  root.querySelectorAll('[data-ch390b-act]').forEach(function (b) {
    if (b._ch390bBound) return; /* 同一按钮绑两次会点一次办两遍 */
    b._ch390bBound = true;
    b.addEventListener('click', function () {
      var act = String(b.getAttribute('data-ch390b-act') || '');
      var parts = act.split('|');
      var r = null;
      var decode = function (v) {
        try { return decodeURIComponent(v || ''); } catch (e) { return v || ''; }
      };
      if (act === 'more') {
        _ch390bShowAll = !_ch390bShowAll;
        done('');
        return;
      } else if (parts[0] === 'sel') {
        _ch390bSelId = decode(parts[1]);
        _ch390bConfirm = '';
        done('');
        return;
      } else if (parts[0] === 'ask') {
        r = chain390bHelp(decode(parts[2]), parts[1]);
        if (!r || !r.needConfirm) _ch390bConfirm = '';
      } else if (parts[0] === 'yes') {
        r = chain390bHelp(decode(parts[2]), parts[1], true,
          { founderConfirmed: true });
        if (!r || !r.needConfirm) _ch390bConfirm = '';
      } else if (act === 'no') {
        _ch390bConfirm = '';
        done('先不办，钱还留在公司现金里，这家店照原样等货。');
        return;
      }
      done(r && r.msg);
    });
  });
}
/* 总部总览挂载：整张卡摆到眼前，办完事重画。 */
function chain390bMount(el, rerender) {
  if (!el || typeof document === 'undefined' || !document.createElement) return false;
  var card = document.createElement('div');
  card.className = 'miniCard glass';
  card.style.marginBottom = '12px';
  card.innerHTML = '<h4>中央厨房送货延误怎么传到账上</h4><div id="chain390bCardBox"></div>';
  el.appendChild(card);
  var box = card.querySelector ? card.querySelector('#chain390bCardBox') : null;
  if (!box) return false;
  var draw = function () {
    box.innerHTML = chain390bCardHTML();
    chain390bBind(box, typeof rerender === 'function' ? rerender : draw);
  };
  draw();
  return true;
}
/* ================= 中央厨房送货延误怎么传到账上结束 v3.90 ================= */
