/* ================= 抽检怎么传到账上（sandbox/chain384b.js）v3.84 =================
 * 五链新一条：把仓里压着的临期、过期批次一路摆到账
 * 上——总部仓里几批临期、几批过了处置期限、货值多
 * 少，这家店食安风险多高、市监下一轮巡查排在哪天、
 * 眼下几条线索几件案件在办，真查实了整改要花多少、
 * 眼下亲手自查清仓又要花多少，顾客评分与投诉线索怎
 * 么样、客流订单多少、营收多少，公司现金眼下多少、
 * 这一截风险折成钱有多重，店长、仓管、市监、总部合
 * 规谁和谁连着，全店自查清临期与临期清仓去化两头机
 * 会成本摆清，一张卡看清；老板亲手选一件办，钱真从
 * 公司现金出、留单号凭证；一个月后回看当时与眼下对
 * 照。投诉不等于违法，预警不等于违法：线索、提示、
 * 风险分都只是先摆出来提醒，认定看查实的证据，咱们
 * 不替市监下认定，市监也不归咱们使唤。
 *   ① 链条只读现账：门店只窥视门店名单原格（店名、
 *      城市商圈、业态、店长、座位、评分、昨日营收与
 *      单量、今日营收与结账客人，昨日成对用昨日、今
 *      日成对用今日，不跨日拼凑客单价）；临期批次守
 *      卫读临期处置那张账（expiryOpsView：总部仓共享
 *      池里几批临期、几批过期、货值多少、哪味食材最
 *      要紧，照实说是总部仓的货、不硬摊到某一家店头
 *      上）；食安风险守卫读合规那张卡
 *      （compliance360View：风险分、最要紧一项、过期
 *      证照）；巡查排期与投诉线索守卫读市监巡查那张
 *      卡（reg366View，只给选中店细看：下一轮哪天、
 *      几条线索、几件案件在办、整改预估多少）。绝不
 *      调会补种子、会清洗的入口，账还没摆上桌就明说
 *      暂缺，不拿零冒充、不替别家的账落键。哪一环读
 *      不到明说暂缺，不拿寻常数冒充；风险本身不折成
 *      钱再扣进营收，营收只认门店账上真记的那一笔，
 *      罚款整改只认认定后账上挂的那一笔。
 *   ② 亲手干预两件，选一件办：全店自查清临期（店长
 *      带人把后厨、冷藏、留样与临期货逐样自查一遍、
 *      台账补齐，办事底钱加照这家店一天营收算的跑动
 *      花费，封顶），或临期清仓去化（仓管把临期批次
 *      逐批核对、能去化的排上特价与员工餐、过期的一
 *      律封存等报损，底钱加照一天营收算的花费，封
 *      顶）。先问一句、确认了才真办。钱只从公司现金
 *      一处出（misc 科目、挂这家店编号），单号凭证留
 *      一笔。这一笔只记干预本身与办时快照：当时一天
 *      营收、单量、客单价、临期几批、过期几批、临期
 *      货值、食安风险分、顾客评分，往后回看与眼下对
 *      照。不改仓里批次与仓量（去化报损仍走临期处置
 *      原来那条路，同一批货不在两处扣）、不改风险
 *      分、不改巡查排期、不替市监认定，同一笔钱不在
 *      两处算；不保证抽检一定过、投诉一定少，没被选
 *      中的门店一分一毫不动。仓里眼下没有临期批次
 *      时，清仓没货可清、整笔不办；临期账暂缺时清仓
 *      也不凭空花钱，自查照常可办。
 *   ③ 防重复花钱：同一家店隔三十天再办下一回（两件
 *      合算冷却）。这家店没在营业、一天营收与单量暂
 *      缺、现金不够，整笔不动并明说为什么。大额另过
 *      既有重大事项核对，没确认之前一分钱不动。
 *   ④ 一个月回看只读现账：每笔记录办时各环读数对眼
 *      下同一家店各环读数，满没满一个月、哪天回看摆
 *      明；近一个月与再往前一个月办过几回、共花多少
 *      对照。只看变化、不把变化都算到这一笔头上。不
 *      另记一份账。
 * 状态挂 GAME.state.cross.chain384b（随全量克隆进存
 * 档，格式仍为 1），懒种子：只看卡、看链条、选店都
 * 不落键，第一次真确认干预才落键；旧档没有这一格照
 * 常打开，开局零变化。读档清洗只认白名单字段：记录
 * 须种类对、门店编号样子对、客单价正好是一天营收除
 * 单量、临期过期批数样子对且过期不多于临期、临期货
 * 值样子对、风险分与评分样子对、办事花费照规矩重算
 * 对平、单号样子对且单号里的日子与记录日子对得上、
 * 日子不在往后，重复单号只留一笔；先按日子新旧排好
 * 再留最近六十笔，公司流水里对得上凭证的先留，假记
 * 录挤不掉真记录；同一家店挨得比三十天还近的后到记
 * 录不留；每家店上回日子与次数一律由留下的记录现
 * 算，单独塞进来的假日子不算数、堵不了真干预。文案
 * 只写游戏世界里的事，日期一律年月日，按钮不小于
 * 44px、带字带形，深玻璃面板浮在城市之上；行与按钮
 * 都能折行、不写死不换行，窄处也不重叠不裁切。
 * 集成（集成组）：
 *   - 拼版清单加本文件一块，并同步 twin 仓库 sandbox/
 *     镜像再拼版；排在 chain383b.js 之后（临期、合
 *     规、巡查都守卫读取，未拼入也不报错：读不到明
 *     说暂缺）；区块头尾标记见文件首尾两行；加块时同
 *     步把前一区块的 end 改成本文件区块头，本文件区
 *     块 end 写后一区块头；
 *   - 挂载：总部总览或运营页加独立容器 chain384bBox，
 *     再 chain384bMount(容器) 一行（第二个参数可给整
 *     页重画回调，不给则卡内自重画）；或
 *     chain384bCardHTML() 摆卡 + chain384bBind(root,
 *     rerender) 绑按钮；
 *   - 读档后调 chain384bRestore(存档里的
 *     cross.chain384b，旧档传 undefined 清残留），与
 *     chain383bRestore 同处调用，save.js 照同法加一
 *     行 chain384b（函数不在场时走 _saveForceSubkey
 *     兜底）。只读看现状调 chain384bView()（可传门店
 *     id 选一家）。动作入口：chain384bHelp(门店id,
 *     'selfcheck'|'clearance') 先问一句、
 *     chain384bHelp(门店id, 种类, true) 确认真办，或
 *     统一走 chain384bAct('selfcheck'|'clearance', 门
 *     店id, confirmed)。
 * 函数名查重：chain384b / _ch384b 前缀在 sandbox 内无
 * 重名（2026-12-17 grep 核过，node_modules 除外）。 */
var _ch384bParams = {
  coolDays: 30,           /* 同一家店隔这么久再办下一回 */
  windowDays: 30,         /* 回看对照：近一个月对再往前一个月 */
  entryCap: 60,           /* 干预记录留最近这么多笔 */
  selfcheck: { baseYuan: 900, revPct: 0.05, capYuan: 4500 },
  clearance: { baseYuan: 1500, revPct: 0.08, capYuan: 7000 },
  topRows: 8,             /* 卡上摆抽检风险最要紧的这么多家 */
};
var _ch384bKinds = ['selfcheck', 'clearance'];
var _ch384bKindNames = { selfcheck: '全店自查清临期', clearance: '临期清仓去化' };
var _ch384bSelId = '';    /* 卡上点选的门店，只存页面变量 */
var _ch384bMsg = '';
var _ch384bConfirm = '';  /* 先问一句时记下种类与门店，只记在眼前 */
var _ch384bShowAll = false; /* 排行展开全部家店，只存页面变量 */

/* ---------- 小工具 ---------- */
function _ch384bEsc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
  });
}
function _ch384bNum(v, lo, hi, dft) {
  var n = +v;
  if (!isFinite(n)) return dft;
  return Math.max(lo, Math.min(hi, n));
}
function _ch384bRound1(n) { return Math.round((+n || 0) * 10) / 10; }
function _ch384bDay() {
  try {
    var d = +GAME.state.time.day;
    if (isFinite(d) && d >= 1 && d <= 100000) return Math.floor(d);
  } catch (e) {}
  try { return (typeof gDay !== 'undefined' && isFinite(+gDay)) ? Math.floor(+gDay) : 214; }
  catch (e) { return 214; }
}
/* 日历锚点：第 1 天 = 2026年5月4日（store.js 唯一来源） */
function _ch384bDate(day) {
  try { if (typeof fmtDate === 'function') return fmtDate(day); } catch (e) {}
  var dt = new Date(2026, 4, 4 + (Math.floor(day) - 1));
  return dt.getFullYear() + '年' + (dt.getMonth() + 1) + '月' + dt.getDate() + '日';
}
function _ch384bYmd(day) {
  var dt = new Date(2026, 4, 4 + (Math.floor(day) - 1));
  try { if (typeof gameDate === 'function') dt = gameDate(day); } catch (e) {}
  return dt.getFullYear() + String(dt.getMonth() + 1).padStart(2, '0') +
    String(dt.getDate()).padStart(2, '0');
}
function _ch384bMoney(yuan) {
  var n = Math.round(+yuan || 0);
  return (n < 0 ? '-¥' : '¥') + Math.abs(n).toLocaleString('zh-CN');
}
function _ch384bState() {
  try {
    return (typeof GAME !== 'undefined' && GAME && GAME.state &&
      typeof GAME.state === 'object') ? GAME.state : null;
  } catch (e) { return null; }
}
function _ch384bIsObj(v) { return !!v && typeof v === 'object' && !Array.isArray(v); }
/* 账上读到的数：是有限非负数才认，读不到返回 null（暂缺，不编） */
function _ch384bReadNum(v, cap) {
  var n = +v;
  if (v == null || !isFinite(n) || n < 0) return null;
  return Math.min(n, cap == null ? 1000000000000 : cap);
}
function _ch384bCash() {
  var st = _ch384bState();
  var c = st && st.money ? st.money.cash : null;
  return (typeof c === 'number' && isFinite(c)) ? c : null;
}
function _ch384bReject(reason, msg, extra) {
  var r = { ok: false, reason: reason, msg: msg };
  if (extra) Object.keys(extra).forEach(function (k) { r[k] = extra[k]; });
  _ch384bMsg = msg;
  return r;
}
function _ch384bKindId(v) {
  if (_ch384bKinds.indexOf(v) >= 0) return v;
  var hit = null;
  _ch384bKinds.forEach(function (k) {
    if (_ch384bKindNames[k] === v) hit = k;
  });
  return hit;
}
function _ch384bBadId(id) {
  return id == null || String(id) === '' || String(id) === '__proto__' ||
    String(id) === 'constructor' || String(id) === 'prototype';
}
/* 办事花费：底钱加照一天营收算的跑动花费，封顶；清洗
 * 时照同一规矩重算对平。 */
function _ch384bCost(kind, dailyRevYuan) {
  var kp = _ch384bParams[kind];
  var rev = Math.max(0, Math.round(+dailyRevYuan || 0));
  var sub = Math.round(rev * kp.revPct / 100) * 100;
  var total = Math.min(kp.capYuan, kp.baseYuan + sub);
  return { baseYuan: kp.baseYuan, subYuan: total - kp.baseYuan,
    totalYuan: total };
}

/* ---------- 状态：懒种子只看不落键、坏档清洗 ---------- */
function _ch384bHasState() {
  try {
    return !!(typeof GAME !== 'undefined' && GAME.state && GAME.state.cross &&
      GAME.state.cross.chain384b &&
      typeof GAME.state.cross.chain384b === 'object' &&
      !Array.isArray(GAME.state.cross.chain384b));
  } catch (e) { return false; }
}
function _ch384bBlank(today) {
  var stores = {};
  try { Object.setPrototypeOf(stores, null); } catch (e) {}
  return { v: 1, seq: 0, engagedDay: today, stores: stores, entries: [], agg: [] };
}
function _ch384bNextSeq(st0) {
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
 * 件、当时一天营收多少；清洗留记录时这类先留。 */
function _ch384bJournalVerified() {
  var hits = [];
  var st = _ch384bState();
  var journal = st && st.money ? st.money.journal : null;
  if (!Array.isArray(journal)) return hits;
  journal.forEach(function (e) {
    if (!e || typeof e !== 'object') return;
    var memo = String(e.memo || '');
    var kind = memo.indexOf('全店自查清临期 ') === 0 ? 'selfcheck'
      : memo.indexOf('临期清仓去化 ') === 0 ? 'clearance' : '';
    if (!kind) return;
    var m = /CJ-(\d{8})-(\d{3,9})(?!\d)/.exec(memo);
    if (!m) return;
    var revM = / 一天营收 ¥([\d,]+)（单号 /.exec(memo);
    var biz = (e.bizRef && typeof e.bizRef === 'object' &&
      !Array.isArray(e.bizRef)) ? e.bizRef : null;
    if (!biz || biz.type !== 'chain384b' || biz.id == null) return;
    hits.push({
      docNo: m[0], kind: kind,
      day: Math.floor(_ch384bNum(e.day, 0, 100000, 0)),
      amountYuan: Math.round(-_ch384bNum(e.amountC, -10000000000000, 0, 0) / 100),
      dailyRevYuan: revM ? +revM[1].replace(/,/g, '') : 0,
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
    if (!biz || biz.type !== 'chain384b' || biz.id == null) return;
    var amt = _ch384bNum(e.amountC, 0, 10000000000000, 0);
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
function _ch384bJournalCovered(day) {
  var st = _ch384bState();
  var money = st && _ch384bIsObj(st.money) ? st.money : null;
  if (!money || !Array.isArray(money.journal)) return false;
  try {
    if (typeof LEDGER === 'undefined' || !LEDGER ||
        typeof LEDGER.post !== 'function') return false;
  } catch (e) { return false; }
  var dropped = +money.journalDroppedDay;
  return !(isFinite(dropped) && dropped >= day);
}
/* 坏档清洗：只认白名单字段。记录须种类对、门店编号样
 * 子对、客单价正好是一天营收除单量、临期过期批数样
 * 子对且过期不多于临期、临期货值样子对、风险分与评
 * 分样子对、办事花费照规矩重算对平、单号样子对且单
 * 号里的日子与记录日子对得上、日子不在往后。合格记
 * 录先全筛出来再排新旧截断，前面堆多少垃圾也挤不掉
 * 真记录；重复单号在流水验真排序之后才去重，同单号
 * 优先留流水对得上的那笔。同一家店挨得比三十天还近
 * 的后到记录不留；每家店上回日子与次数由留下的记录
 * 现算，单独塞的假日子不算数。只清洗已有状态，不给
 * 旧档添格。 */
function _ch384bClean(st) {
  if (!st || typeof st !== 'object' || Array.isArray(st)) return null;
  var today = _ch384bDay();
  var P = _ch384bParams;
  var hits = _ch384bJournalVerified();
  var entries = [];
  (Array.isArray(st.entries) ? st.entries : [])
    .forEach(function (o) {
      if (!o || typeof o !== 'object' || Array.isArray(o)) return;
      var kind = _ch384bKindId(o.kind);
      if (!kind || _ch384bBadId(o.storeId)) return;
      var dailyRev = Math.round(_ch384bNum(o.dailyRevBefore, 0, 100000000, 0));
      var orders = Math.round(_ch384bNum(o.ordersBefore, 0, 1000000, 0));
      if (!(dailyRev > 0) || !(orders > 0)) return;
      if (Math.round(_ch384bNum(o.ticketBefore, 0, 1000000, 0)) !==
          Math.round(dailyRev / orders)) return;
      var batchCount = null;
      if (o.batchCountBefore != null) {
        var bn = _ch384bNum(o.batchCountBefore, -1, 999, -1);
        if (!(bn >= 0)) return;
        batchCount = Math.round(bn);
      }
      var expiredCount = null;
      if (o.expiredCountBefore != null) {
        var en = _ch384bNum(o.expiredCountBefore, -1, 999, -1);
        if (!(en >= 0) || batchCount == null || Math.round(en) > batchCount) return;
        expiredCount = Math.round(en);
      }
      var batchValue = null;
      if (o.batchValueBefore != null) {
        var vn = _ch384bNum(o.batchValueBefore, -1, 100000000, -1);
        if (!(vn >= 0) || batchCount == null ||
            (batchCount === 0 && Math.round(vn) > 0)) return;
        batchValue = Math.round(vn);
      }
      var riskScore = null;
      if (o.riskScoreBefore != null) {
        var rn = _ch384bNum(o.riskScoreBefore, -1, 100, -1);
        if (!(rn >= 0)) return;
        riskScore = Math.round(rn);
      }
      var rating = null;
      if (o.ratingBefore != null) {
        var gn = _ch384bNum(o.ratingBefore, -1, 5, -1);
        if (!(gn >= 0)) return;
        rating = _ch384bRound1(gn);
      }
      var cost = _ch384bCost(kind, dailyRev);
      if (Math.round(_ch384bNum(o.baseYuan, 0, 1e12, 0)) !== cost.baseYuan ||
          Math.round(_ch384bNum(o.subYuan, 0, 1e12, 0)) !== cost.subYuan ||
          Math.round(_ch384bNum(o.totalYuan, 0, 1e12, 0)) !== cost.totalYuan) return;
      var day = Math.round(_ch384bNum(o.day, 0, 100000, 0));
      if (!(day >= 1) || day > today) return;
      var docNo = String(o.docNo || '');
      var m = /^CJ-(\d{8})-(\d{3,9})$/.exec(docNo);
      if (!m || m[1] !== _ch384bYmd(day)) return;
      entries.push({
        id: 'chain384b-' + (+m[2]), docNo: docNo, kind: kind,
        kindName: _ch384bKindNames[kind],
        storeId: String(o.storeId),
        storeName: String(o.storeName || '门店').slice(0, 60),
        dailyRevBefore: dailyRev, ordersBefore: orders,
        ticketBefore: Math.round(dailyRev / orders),
        batchCountBefore: batchCount, expiredCountBefore: expiredCount,
        batchValueBefore: batchValue,
        riskScoreBefore: riskScore, ratingBefore: rating,
        baseYuan: cost.baseYuan, subYuan: cost.subYuan,
        totalYuan: cost.totalYuan,
        day: day, basis: String(o.basis || '').slice(0, 240),
        seqNo: +m[2], verified: false,
      });
    });
  /* 公司流水一笔只认一笔记录：认领绑流水上的 bizRef
   * （门店编号对上）加单号、日子、金额、摘要里的种类
   * 与一天营收，假记录换一家店、换个种类抢不到真记录
   * 那笔流水；认领次序按记录内容定死，不靠存档里摆的
   * 先后。 */
  entries.slice().sort(function (a, b) {
    if (a.seqNo !== b.seqNo) return a.seqNo - b.seqNo;
    var ja = JSON.stringify(a), jb = JSON.stringify(b);
    return ja < jb ? -1 : ja > jb ? 1 : 0;
  }).forEach(function (e) {
    for (var i = 0; i < hits.length; i++) {
      if (!hits[i].refunded && hits[i].docNo === e.docNo && hits[i].day === e.day &&
          hits[i].amountYuan === e.totalYuan &&
          hits[i].bizId === e.storeId && hits[i].kind === e.kind &&
          hits[i].dailyRevYuan === e.dailyRevBefore) {
        hits.splice(i, 1);
        e.verified = true;
        break;
      }
    }
  });
  entries = entries.filter(function (e) {
    return e.verified || !_ch384bJournalCovered(e.day);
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
  /* 截断先保每家店最近一笔且这部分不受上限截：店数多
   * 记录多时，旧记录再多也挤不掉某家店上回办理的日
   * 子、让冷却提前失效；其余记录再照上限补。 */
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
  var _st425 = _ch384bState();
  var _mo425 = _st425 && _ch384bIsObj(_st425.money) ? _st425.money : null;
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
      Math.round(_ch384bNum(st.engagedDay, 0, 100000, 0))),
    stores: storeRecs, entries: entries, agg: _agg425,
  };
}
function _ch384bPeek() {
  if (!_ch384bHasState()) return null;
  try {
    var clean = _ch384bClean(GAME.state.cross.chain384b);
    if (clean) GAME.state.cross.chain384b = clean;
    return clean;
  } catch (e) { return null; }
}
function _ch384bEnsure() {
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return null;
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object' ||
      Array.isArray(GAME.state.cross)) {
    GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  if (!_ch384bHasState()) GAME.state.cross.chain384b = _ch384bBlank(_ch384bDay());
  return _ch384bPeek();
}
/* 读档后以存档为准：传存档里的 chain384b，旧档传
 * undefined 删掉残留，不串档。 */
function chain384bRestore(saved) {
  if (arguments.length === 0) return _ch384bPeek();
  _ch384bMsg = ''; _ch384bConfirm = ''; _ch384bSelId = '';
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return null;
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object' ||
      Array.isArray(GAME.state.cross)) {
    GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  if (saved && typeof saved === 'object' && !Array.isArray(saved)) {
    GAME.state.cross.chain384b =
      _ch384bClean(JSON.parse(JSON.stringify(saved)));
  } else {
    delete GAME.state.cross.chain384b;
  }
  return _ch384bPeek();
}

/* ---------- 读现账（只读，不落键、不替别家的账落键） ---------- */
/* 门店名单原格窥视：名单还没摆上桌返回 null 明说暂
 * 缺，绝不调会补种子的入口。 */
function _ch384bStoreList() {
  var st = _ch384bState();
  var list = st && _ch384bIsObj(st.stores) && Array.isArray(st.stores.list)
    ? st.stores.list : null;
  if (!list) return null;
  return list.filter(function (s) {
    return _ch384bIsObj(s) && !_ch384bBadId(s.id);
  }).slice(0, 1000);
}
function _ch384bOpen(s) {
  return !!s && (!s.status || s.status === '营业中');
}
/* 一家店一天的生意成对读：昨日营收与单量齐全用昨日、
 * 今日营收与结账客人齐全用今日；不跨日拼凑，拼出来
 * 的客单价是假的。 */
function _ch384bDayTrade(s) {
  var ld = _ch384bIsObj(s.lastDay) ? s.lastDay : {};
  var lastRev = _ch384bReadNum(ld.revenue, 100000000);
  var lastOrders = _ch384bReadNum(ld.orders, 1000000);
  if (lastRev > 0 && lastOrders > 0) {
    return { dailyRev: Math.round(lastRev),
      orders: Math.round(lastOrders), src: '昨日' };
  }
  var todayRev = _ch384bReadNum(s.revenue, 100000000);
  var todayCust = _ch384bReadNum(s.todayCust, 1000000);
  if (todayRev > 0 && todayCust > 0) {
    return { dailyRev: Math.round(todayRev),
      orders: Math.round(todayCust), src: '今日' };
  }
  return { dailyRev: null, orders: null, src: '' };
}
/* 顾客评分：五分制，读不到或样子不对返回 null 明说暂
 * 缺，不编口碑。 */
function _ch384bRating(s) {
  var r = _ch384bReadNum(s.rating, 5);
  return r == null ? null : _ch384bRound1(r);
}
/* 临期过期批次：守卫读临期处置那张账，总部仓共享池里
 * 几批临期、几批过了处置期限、货值多少、最要紧哪味；
 * 账不在场返回 null 明说暂缺，不编仓里压了什么货。 */
function _ch384bBatch() {
  try {
    if (typeof expiryOpsView !== 'function') return null;
    var v = expiryOpsView();
    if (!v || !Array.isArray(v.batches)) return null;
    var rows = v.batches.slice(0, 50).filter(function (b) {
      return _ch384bIsObj(b);
    }).map(function (b) {
      return {
        inv: String(b.inv || '食材').slice(0, 30),
        qty: _ch384bReadNum(b.qty, 1000000),
        unit: String(b.unit || '').slice(0, 10),
        valueYuan: _ch384bReadNum(b.value, 100000000),
        expired: !!b.expired,
        deadlineTxt: String(b.deadlineTxt || '').slice(0, 30),
      };
    });
    var expired = rows.filter(function (b) { return b.expired; }).length;
    var total = _ch384bReadNum(v.totalValue, 100000000);
    if (total == null) {
      total = rows.reduce(function (n, b) { return n + (b.valueYuan || 0); }, 0);
    }
    return {
      count: rows.length, expiredCount: expired,
      valueYuan: Math.round(total), rows: rows.slice(0, 6),
      worst: rows[0] || null,
    };
  } catch (e) { return null; }
}
/* 食安风险：守卫读合规那张卡，风险分、最要紧一项、过
 * 期证照几张；读不到返回 null 明说暂缺，不编风险。 */
function _ch384bCompliance(storeId) {
  try {
    if (typeof compliance360View !== 'function') return null;
    var v = compliance360View(storeId);
    if (!v || typeof v !== 'object') return null;
    var risk = (typeof v.riskScore === 'number' && isFinite(v.riskScore))
      ? Math.max(0, Math.min(100, Math.round(v.riskScore))) : null;
    var health = (typeof v.health === 'number' && isFinite(v.health))
      ? Math.max(0, Math.min(100, Math.round(v.health))) : null;
    return {
      riskScore: risk,
      riskLevelName: String(v.riskLevelName || '').slice(0, 20),
      worstName: v.worstRisk && v.worstRisk.name
        ? String(v.worstRisk.name).slice(0, 40) : '',
      health: health,
      expiredLicenses: _ch384bReadNum(v.expiredCount, 99),
      dueSoonLicenses: _ch384bReadNum(v.due30Count, 99),
      govClues: v.gov && Array.isArray(v.gov.clues) ? v.gov.clues.length : null,
      govCases: v.gov && Array.isArray(v.gov.cases) ? v.gov.cases.length : null,
    };
  } catch (e) { return null; }
}
/* 巡查排期与投诉线索：守卫读市监巡查那张卡，只给选中
 * 店细看——下一轮哪天、几条线索、几件案件在办、整改
 * 预估多少、投诉线索几条；读不到返回 null 明说暂缺，
 * 不编排期、不替市监认定。 */
function _ch384bPatrol(storeId) {
  try {
    if (typeof reg366View !== 'function') return null;
    var v = reg366View(storeId);
    if (!v || typeof v !== 'object') return null;
    var p = _ch384bIsObj(v.patrol) ? v.patrol : null;
    var cases = Array.isArray(v.cases) ? v.cases : [];
    var openCases = cases.filter(function (c) {
      return _ch384bIsObj(c) && c.status !== 'closed';
    });
    var rectifyYuan = openCases.reduce(function (n, c) {
      var r = _ch384bReadNum(c.rectifyCost, 500000);
      return n + (r == null ? 0 : Math.round(r));
    }, 0);
    var fineYuan = openCases.reduce(function (n, c) {
      var f = _ch384bReadNum(c.fineYuan, 5000000);
      return n + (f == null ? 0 : Math.round(f));
    }, 0);
    return {
      nextTxt: p ? String(p.nextDateTxt || '').slice(0, 30) : '',
      daysUntil: p ? _ch384bReadNum(p.daysUntil, 100000) : null,
      cycleDays: p ? _ch384bReadNum(p.cycleDays, 100000) : null,
      focus: p && Array.isArray(p.focus)
        ? p.focus.slice(0, 6).map(function (f) {
            return String(f || '').slice(0, 30);
          }).filter(Boolean) : [],
      clueCount: Array.isArray(v.clues) ? v.clues.length : null,
      openCaseCount: openCases.length,
      rectifyYuan: rectifyYuan, fineYuan: fineYuan,
      complaintClues: v.complaint && typeof v.complaint.clueCount === 'number'
        ? Math.max(0, Math.round(v.complaint.clueCount)) : null,
      complaintCases: v.complaint &&
        typeof v.complaint.openCaseCount === 'number'
        ? Math.max(0, Math.round(v.complaint.openCaseCount)) : null,
    };
  } catch (e) { return null; }
}
/* 一家店眼下这一串：临期批次→抽检风险→整改成本→口
 * 碑客流→营收现金。读不到的环明说暂缺，不编。巡查排
 * 期只给选中店补上（patrol 先空着）。 */
function _ch384bRow(s, batch, group) {
  var trade = _ch384bDayTrade(s);
  var comp = _ch384bCompliance(s.id);
  var row = {
    id: String(s.id), rawId: s.id,
    name: String(s.name || '门店').slice(0, 60),
    city: String(s.city || '').slice(0, 20),
    zone: String(s.zone || '').slice(0, 30),
    kind: String(s.kind || '').slice(0, 20),
    mgr: String(s.mgr || '').trim().slice(0, 24),
    seats: _ch384bReadNum(s.seats, 1000),
    rating: _ch384bRating(s),
    status: String(s.status || '营业中').slice(0, 20),
    open: _ch384bOpen(s),
    dailyRev: trade.dailyRev, orders: trade.orders, tradeSrc: trade.src,
    ticket: trade.dailyRev != null && trade.orders > 0
      ? Math.round(trade.dailyRev / trade.orders) : null,
    batch: batch, compliance: comp, patrol: null,
    riskScore: comp ? comp.riskScore : null,
    revShareCashPct: group && group.cashYuan > 0 && trade.dailyRev != null
      ? _ch384bRound1(trade.dailyRev / group.cashYuan * 100) : null,
    helpCount: 0, lastDay: 0, lastTxt: '', nextDay: 0, nextTxt: '',
    missing: [],
  };
  if (!batch) row.missing.push('临期过期批次');
  if (!comp || comp.riskScore == null) row.missing.push('食安风险');
  if (row.rating == null) row.missing.push('顾客评分');
  if (trade.dailyRev == null) row.missing.push('一天营收与单量');
  return row;
}

/* 干预一回的账：照一天营收算办事花费，能不能办、为什
 * 么不能，都在这里说清。 */
function _ch384bStep(row, kind, today, cash) {
  var cost = row && row.dailyRev > 0
    ? _ch384bCost(kind, row.dailyRev)
    : { baseYuan: _ch384bParams[kind].baseYuan, subYuan: 0, totalYuan: 0 };
  var why = '';
  if (!row) why = '没认出这是哪家店';
  else if (!row.open) {
    why = row.name + '眼下没在营业（' + row.status +
      '），抽检这串先传不到账上，先不用花这笔钱';
  } else if (row.dailyRev == null || !(row.orders > 0)) {
    why = row.name + '一天营收与单量暂缺，先等账记进来，不凭空花钱';
  } else if (kind === 'clearance' && !row.batch) {
    why = '临期批次的账暂缺，仓里压了什么货先看不清，清仓不凭空花钱';
  } else if (kind === 'clearance' && row.batch.count === 0) {
    why = '仓里眼下没有临期批次，清仓没货可清，先不用花这笔钱';
  } else if (row.nextDay > today) {
    why = '上回' + row.lastTxt + '刚给这家店办过，' +
      row.nextTxt + '之后再办下一回';
  } else if (cash == null) why = '公司现金的账还没对上，先不办';
  else if (cash < cost.totalYuan) {
    why = '这一回要花 ' + _ch384bMoney(cost.totalYuan) +
      '，公司现金只有 ' + _ch384bMoney(cash) + '，还差 ' +
      _ch384bMoney(cost.totalYuan - cash);
  }
  return {
    kind: kind, kindName: _ch384bKindNames[kind],
    baseYuan: cost.baseYuan, subYuan: cost.subYuan,
    totalYuan: cost.totalYuan,
    can: !why, why: why || '现在就可以办',
  };
}
/* 选中门店的链条逐环摆：每一环读数与一句话，读不到
 * 明说暂缺；机会成本与四方关系各占一环。 */
function _ch384bChain(row, group) {
  var steps = [];
  if (!row) return steps;
  /* 一、临期过期批次 */
  var batchText;
  if (!row.batch) {
    batchText = '临期过期批次暂缺，仓里那本账还没记进来，' +
      '不编压了什么货；食安风险与营收摆在下面，抽检传到账上先看那两截。';
  } else if (row.batch.count === 0) {
    batchText = '总部仓里眼下没有临期批次，备的货按现在的日耗在保质期内卖得完，' +
      '这一环先不压人；抽检来了照常配合，进货台账与留样记录摆齐就是。';
  } else {
    batchText = '总部仓里压着 ' + row.batch.count + ' 批临期食材，货值约 ' +
      _ch384bMoney(row.batch.valueYuan) + '，其中 ' +
      row.batch.expiredCount + ' 批已经过了处置期限' +
      (row.batch.worst
        ? '；最要紧的是' + row.batch.worst.inv +
          (row.batch.worst.qty != null
            ? ' ' + row.batch.worst.qty + ' ' + row.batch.worst.unit : '') +
          '，货值约 ' + _ch384bMoney(row.batch.worst.valueYuan || 0) +
          (row.batch.worst.deadlineTxt
            ? '，处置期限到' + row.batch.worst.deadlineTxt : '')
        : '') +
      '。这是总部仓共享的货、各店共用一池，不硬摊到' + row.name +
      '一家头上；能去化的赶在期限前做成特价菜或员工餐，' +
      '过了期限的一律封存报损销毁、不上桌、不进员工餐。' +
      '临期先动的是货值与处置花费，拖到过期就只剩报损这一条路。';
  }
  steps.push({ key: 'batch', label: '一、临期过期批次压多少',
    known: !!row.batch,
    value: row.batch
      ? '临期 ' + row.batch.count + ' 批 · 过期 ' +
        row.batch.expiredCount + ' 批' : '暂缺',
    text: batchText });
  /* 二、抽检风险与巡查排期 */
  var inspectText;
  var comp = row.compliance;
  var patrol = row.patrol;
  if ((!comp || comp.riskScore == null) && !patrol) {
    inspectText = row.name + '食安风险与巡查排期都暂缺，合规与市监两本账' +
      '还没记到这家店，不编风险高低、不编哪天来查；' +
      '预警不等于违法，账记进来再看。';
  } else {
    inspectText = comp && comp.riskScore != null
      ? row.name + '食安风险约 ' + comp.riskScore + ' 分' +
        (comp.riskLevelName ? '（' + comp.riskLevelName + '）' : '') +
        (comp.worstName ? '，最要紧的一项是' + comp.worstName : '') +
        (comp.expiredLicenses > 0
          ? '，有 ' + comp.expiredLicenses + ' 张证已经过期，得赶紧补办' : '') +
        (comp.dueSoonLicenses > 0
          ? '，有 ' + comp.dueSoonLicenses + ' 张证三十天内到期' : '')
      : row.name + '食安风险暂缺，不编风险高低';
    inspectText += '；' + (patrol
      ? (patrol.nextTxt
          ? '市监下一轮巡查排在' + patrol.nextTxt +
            (patrol.daysUntil != null
              ? (patrol.daysUntil === 0 ? '（就是今天）'
                : '（还有 ' + Math.round(patrol.daysUntil) + ' 天）') : '') +
            (patrol.cycleDays
              ? '，约每 ' + Math.round(patrol.cycleDays) + ' 天一轮' : '') +
            (patrol.focus.length
              ? '，这一轮先看' + patrol.focus.join('、') : '')
          : '市监巡查排期暂缺，不编哪天来查') +
        (patrol.clueCount != null
          ? '；眼下挂着 ' + patrol.clueCount + ' 条线索待核查、' +
            patrol.openCaseCount + ' 件案件在办' : '')
      : '巡查排期暂缺，不编哪天来查') +
      '。排期由市监按辖区风险定，咱们改不了，也不用去改；' +
      '预警不等于违法、线索不等于违法，查实了才谈得上整改与处罚，' +
      '没查实的核查完就归档。风险先动的是巡查盯得紧不紧，' +
      '再往后才是整改花费。';
  }
  steps.push({ key: 'inspect', label: '二、抽检风险与巡查排期',
    known: !!((comp && comp.riskScore != null) || patrol),
    value: comp && comp.riskScore != null
      ? '风险约 ' + comp.riskScore + ' 分' : '暂缺',
    text: inspectText });
  /* 三、整改成本与两头机会成本 */
  var selfCost = row.dailyRev > 0
    ? _ch384bCost('selfcheck', row.dailyRev).totalYuan : null;
  var clearCost = row.dailyRev > 0
    ? _ch384bCost('clearance', row.dailyRev).totalYuan : null;
  var rectifyText;
  if (selfCost == null) {
    rectifyText = '这家店一天营收暂缺，自查与清仓哪头划算先算不了；' +
      '现金先留在公司账上，等营收记进来再比。' +
      '整改与罚款只认认定后账上挂的那一笔，没认定之前不先扣钱。';
  } else {
    rectifyText = patrol && patrol.openCaseCount > 0
      ? '眼下有 ' + patrol.openCaseCount + ' 件案件在办，账上挂的整改预估约 ' +
        _ch384bMoney(patrol.rectifyYuan) +
        (patrol.fineYuan > 0
          ? '、罚款 ' + _ch384bMoney(patrol.fineYuan) : '') +
        '，认定结果出来照账办、复查过了才归档；'
      : '眼下没有案件在办，整改与罚款都还没挂到账上，' +
        '没认定之前不先扣一分钱；';
    rectifyText += '亲手全店自查清临期眼下要花 ' + _ch384bMoney(selfCost) +
      ' 办事费，店长带人把后厨、冷藏、留样与临期货逐样查一遍、台账补齐，' +
      '换的是巡查来了拿得出记录、问题先在自家手里改掉；' +
      '临期清仓去化花 ' + _ch384bMoney(clearCost) + '，贵些，' +
      '仓管把临期批次逐批核对、能去化的排上特价与员工餐、过期的一律封存等报损' +
      (row.batch && row.batch.valueYuan > 0
        ? '，对着的是仓里约 ' + _ch384bMoney(row.batch.valueYuan) +
          ' 的临期货值，拖到全过期就整批报损' : '') +
      '。什么都不办，临期照样往过期走、巡查照排期来，' +
      '查实了整改花费照账出、口碑那一截也照样受影响；' +
      '自查费跟这家店一天营收比约是 ' +
      _ch384bRound1(selfCost / row.dailyRev * 100) +
      '%。哪头划算，看临期压得多不多、过期几批、巡查还有几天、现金眼下紧不紧。';
  }
  steps.push({ key: 'rectify', label: '三、整改成本与两头机会成本',
    known: selfCost != null,
    value: patrol && patrol.openCaseCount > 0
      ? '整改预估 ' + _ch384bMoney(patrol.rectifyYuan)
      : selfCost != null ? '自查 ' + _ch384bMoney(selfCost) : '暂缺',
    text: rectifyText });
  /* 四、口碑评分与投诉 */
  var repText;
  if (row.rating == null && !patrol) {
    repText = row.name + '顾客评分与投诉线索都暂缺，口碑这一环先空着，不编客人怎么看。';
  } else {
    repText = row.rating != null
      ? row.name + '顾客评分 ' + row.rating.toFixed(1) + ' 分'
      : row.name + '顾客评分暂缺，不编客人怎么看';
    repText += patrol && patrol.complaintClues != null
      ? (patrol.complaintClues > 0
          ? '，眼下有 ' + patrol.complaintClues +
            ' 条消费者投诉线索待核查' +
            (patrol.complaintCases > 0
              ? '、' + patrol.complaintCases + ' 件投诉案件在办' : '')
          : '，眼下没有消费者投诉线索待核查')
      : '，投诉线索暂缺';
    repText += '。投诉不等于违法：核查后可能未发现违法、不予立案，' +
      '也可能查实问题责令整改，结果看证据；' +
      '可口碑先动的是客人肯不肯再来——评分往下掉、投诉攒多了，' +
      '街坊先绕开走，客流跟着缩，抽检还没认定，账上已经先有动静。';
  }
  steps.push({ key: 'reputation', label: '四、口碑评分与投诉',
    known: row.rating != null || !!patrol,
    value: row.rating != null ? row.rating.toFixed(1) + ' 分' : '暂缺',
    text: repText });
  /* 五、客流与订单 */
  steps.push({ key: 'traffic', label: '五、客流多少、订单多少',
    known: row.orders != null,
    value: row.orders == null ? '暂缺'
      : row.orders.toLocaleString('zh-CN') + ' 单' +
        (row.ticket != null ? ' · 客单约 ' + _ch384bMoney(row.ticket) : ''),
    text: row.orders == null
      ? row.name + '一天单量暂缺，客流这一环先空着，不编来了多少人。'
      : row.tradeSrc + row.name + '接了 ' +
        row.orders.toLocaleString('zh-CN') + ' 单、客单约 ' +
        _ch384bMoney(row.ticket) +
        '。口碑与食安先动的是进店：后厨干净、留样齐全、评分稳得住，' +
        '街坊才肯天天来；真出了查实的问题上了公示，' +
        '先缩的是这一截单量，客单未必动。' });
  /* 六、营收与现金 */
  var cashText;
  if (row.dailyRev == null) {
    cashText = row.name + '一天营收暂缺，抽检传到账上多少先看不了，不拿零冒充。';
  } else {
    cashText = row.tradeSrc + row.name + '营收 ' +
      _ch384bMoney(row.dailyRev) + '；公司现金眼下 ' +
      (group && group.cashYuan != null
        ? _ch384bMoney(group.cashYuan) : '暂缺') +
      (row.revShareCashPct != null
        ? '，这家店' + row.tradeSrc + '营收相当于公司现金约 ' +
          row.revShareCashPct + '%' : '') +
      (group && group.dailyRevYuan > 0
        ? '；营业店一天营收加起来约 ' + _ch384bMoney(group.dailyRevYuan)
        : '') +
      (row.batch && row.batch.valueYuan > 0
        ? '；仓里临期货值约 ' + _ch384bMoney(row.batch.valueYuan) +
          '，全拖到过期报损，相当于这家店' +
          _ch384bRound1(row.batch.valueYuan / row.dailyRev * 100) +
          '% 的一天营收白扔' : '') +
      '。抽检传到账上有三条路：临期报损先吃货值、查实整改再吃花费、' +
      '口碑缩了客流营收跟着缩；三条都不在这张卡上另算一遍，' +
      '营收只认门店账上真记的那一笔。';
  }
  steps.push({ key: 'cash', label: '六、营收多少、现金多少',
    known: row.dailyRev != null,
    value: row.dailyRev == null ? '暂缺' : _ch384bMoney(row.dailyRev),
    text: cashText });
  /* 七、四方关系 */
  steps.push({ key: 'people', label: '七、店长、仓管、市监、总部合规谁连着谁',
    known: true, value: row.name,
    text: '店长' + (row.mgr || '（店长暂缺）') +
      '守着后厨、冷藏温度、食品留样与进货台账，抽检先看的是他手里的记录；' +
      '仓管守着总部仓的批次与期限，哪批临期、哪批过期、能去化还是只能报损先经他的手；' +
      '市监按辖区风险排巡查、接投诉线索、抽检取证，认定看证据，' +
      '咱们只能配合检查、提交材料、整改复查，使唤不了他、也不用去使唤；' +
      '总部合规把各店风险与证照摆在一起盯，过期证照催补办、要紧的店先安排自查，' +
      '老板亲手定自查还是清仓、这一笔钱花不花。' +
      '临期先动的是货值，跟着动的是抽检风险与整改花费，' +
      '再往后才是口碑、客流与营收；店长与仓管日常守得住，' +
      '市监来了也只是配合一趟，传不到账上。' });
  return steps;
}

/* ---------- 一个月回看：办时各环读数对眼下同一家店 ---------- */
function _ch384bEntryView(e, rowById, today) {
  var row = rowById[e.storeId] || null;
  var dueDay = e.day + _ch384bParams.windowDays;
  var cmp = function (label, before, now) {
    if (before == null && now == null) return '';
    return label + '办时' + (before == null ? '暂缺' : before) +
      '、眼下' + (now == null ? '暂缺' : now);
  };
  var parts = [
    cmp('一天营收', _ch384bMoney(e.dailyRevBefore),
      row && row.dailyRev != null ? _ch384bMoney(row.dailyRev) : null),
    cmp('单量', e.ordersBefore + ' 单',
      row && row.orders != null ? row.orders + ' 单' : null),
    cmp('客单价', _ch384bMoney(e.ticketBefore),
      row && row.ticket != null ? _ch384bMoney(row.ticket) : null),
    cmp('临期批次', e.batchCountBefore == null ? null : e.batchCountBefore + ' 批',
      row && row.batch ? row.batch.count + ' 批' : null),
    cmp('过期批次', e.expiredCountBefore == null ? null : e.expiredCountBefore + ' 批',
      row && row.batch ? row.batch.expiredCount + ' 批' : null),
    cmp('食安风险', e.riskScoreBefore == null ? null : e.riskScoreBefore + ' 分',
      row && row.riskScore != null ? row.riskScore + ' 分' : null),
    cmp('顾客评分', e.ratingBefore == null ? null : e.ratingBefore.toFixed(1) + ' 分',
      row && row.rating != null ? row.rating.toFixed(1) + ' 分' : null),
  ].filter(Boolean);
  var text = _ch384bDate(e.day) + '给' + e.storeName + e.kindName +
    '（单号 ' + e.docNo + '），花了' +
    _ch384bMoney(e.totalYuan) + '；' + parts.join('；') +
    (today >= dueDay
      ? '。已经满一个月，变化只对照，不都算到这一笔头上。'
      : '。还没满一个月，' + _ch384bDate(dueDay) + '再回看，变化只对照。');
  return {
    docNo: e.docNo, kind: e.kind, kindName: e.kindName,
    storeId: e.storeId, storeName: e.storeName,
    dailyRevBefore: e.dailyRevBefore,
    dailyRevNow: row ? row.dailyRev : null,
    ordersBefore: e.ordersBefore, ordersNow: row ? row.orders : null,
    ticketBefore: e.ticketBefore, ticketNow: row ? row.ticket : null,
    batchCountBefore: e.batchCountBefore,
    batchCountNow: row && row.batch ? row.batch.count : null,
    expiredCountBefore: e.expiredCountBefore,
    expiredCountNow: row && row.batch ? row.batch.expiredCount : null,
    riskScoreBefore: e.riskScoreBefore,
    riskScoreNow: row ? row.riskScore : null,
    ratingBefore: e.ratingBefore, ratingNow: row ? row.rating : null,
    totalYuan: e.totalYuan, day: e.day, dateTxt: _ch384bDate(e.day),
    dueTxt: _ch384bDate(dueDay), due: today >= dueDay,
    text: text,
  };
}
function _ch384bReview(st, rowById, today) {
  var P = _ch384bParams;
  var history = st ? st.entries.map(function (e) {
    return _ch384bEntryView(e, rowById, today);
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
      _ch384bMoney(recent.totalYuan) + '；再往前一个月办过' +
      earlier.count + '回，共花' + _ch384bMoney(earlier.totalYuan) +
      '。每回办时营收、单量、临期过期批数、食安风险、顾客评分多少，' +
      '眼下各是多少，都在下面对照。'
    : '近一个月还没亲手给哪家店全店自查清临期或临期清仓去化' +
      (earlier.count
        ? '；再往前一个月办过' + earlier.count + '回，共花' +
          _ch384bMoney(earlier.totalYuan) + '。'
        : '；哪家店风险最要紧、仓里临期压得最狠，就亲手办一回，一个月后回看。');
  return { recent: recent, earlier: earlier, text: text, history: history };
}

/* ---------- 只读现状 ---------- */
function chain384bView(selId) {
  var P = _ch384bParams;
  var today = _ch384bDay();
  var cash = _ch384bCash();
  var st = _ch384bPeek();
  var list = _ch384bStoreList();
  var batch = _ch384bBatch();
  var group = {
    cashYuan: cash,
    storesKnown: !!list,
    storeCount: list ? list.length : 0,
    openCount: 0, dailyRevYuan: 0, orders: 0,
    batchCount: batch ? batch.count : null,
    expiredCount: batch ? batch.expiredCount : null,
    batchValueYuan: batch ? batch.valueYuan : null,
  };
  var rows = (list || []).map(function (s) {
    return _ch384bRow(s, batch, group);
  });
  rows.forEach(function (r) {
    if (!r.open) return;
    group.openCount++;
    if (r.dailyRev != null) {
      group.dailyRevYuan += r.dailyRev;
      group.orders += r.orders || 0;
    }
  });
  /* 营收占现金比要等全公司数齐了再算，逐店补一遍 */
  rows.forEach(function (r) {
    r.revShareCashPct = cash > 0 && r.dailyRev != null
      ? _ch384bRound1(r.dailyRev / cash * 100) : null;
  });
  var rowById = Object.create(null);
  rows.forEach(function (r) {
    rowById[r.id] = r;
    var rec = st && st.stores ? st.stores[r.id] : null;
    r.helpCount = rec ? rec.count : 0;
    r.lastDay = rec ? rec.lastDay : 0;
    r.lastTxt = r.lastDay ? _ch384bDate(r.lastDay) : '';
    r.nextDay = r.lastDay ? r.lastDay + P.coolDays : 0;
    r.nextTxt = r.nextDay > today ? _ch384bDate(r.nextDay) : '';
  });
  rows.sort(function (a, b) {
    if (a.open !== b.open) return a.open ? -1 : 1;
    var ra = a.riskScore == null ? -1 : a.riskScore;
    var rb = b.riskScore == null ? -1 : b.riskScore;
    return rb - ra || (b.dailyRev || 0) - (a.dailyRev || 0);
  });
  var want = selId != null && selId !== '' ? String(selId) : _ch384bSelId;
  var sel = want ? rowById[want] || null : null;
  if (!sel) sel = rows.filter(function (r) { return r.open; })[0] ||
    rows[0] || null;
  /* 巡查排期只给选中店细看，读不到明说暂缺 */
  if (sel) {
    sel.patrol = _ch384bPatrol(sel.rawId);
    if (!sel.patrol && sel.missing.indexOf('巡查排期') < 0) {
      sel.missing.push('巡查排期');
    }
  }
  var missing = [];
  if (!list) {
    missing.push('门店名单的账暂缺，哪家店抽检风险最要紧先看不了，不编店名。');
  }
  if (cash == null) {
    missing.push('公司现金的账还没对上，干预要花多少、够不够付先看不了。');
  }
  if (sel && sel.missing.length) {
    missing.push(sel.name + '的' + sel.missing.join('、') +
      '暂缺，读到多少摆多少，不拿估算数充数。');
  }
  var review = _ch384bReview(st, rowById, today);
  var text;
  if (!rows.length) {
    text = '门店名单还没对上，抽检这串先看不了，不编批次、不编风险。';
  } else {
    text = '营业店 ' + group.openCount + ' 家' +
      (batch
        ? '，总部仓里临期 ' + batch.count + ' 批、过期 ' +
          batch.expiredCount + ' 批、货值约 ' +
          _ch384bMoney(batch.valueYuan)
        : '，临期批次暂缺') +
      '。眼下看的是' + sel.name +
      (sel.riskScore != null
        ? '，食安风险约 ' + sel.riskScore + ' 分' : '，食安风险暂缺') +
      (sel.patrol && sel.patrol.nextTxt
        ? '，市监下一轮巡查排在' + sel.patrol.nextTxt : '') +
      (sel.rating != null ? '，顾客评分 ' + sel.rating.toFixed(1) + ' 分' : '') +
      (sel.dailyRev != null
        ? '，' + sel.tradeSrc + '营收 ' + _ch384bMoney(sel.dailyRev) +
          '、' + sel.orders.toLocaleString('zh-CN') + ' 单'
        : '，一天营收暂缺') +
      '。投诉不等于违法、预警不等于违法，认定看证据。' +
      (cash == null ? '' : '公司现金眼下 ' + _ch384bMoney(cash) + '。');
  }
  return {
    known: rows.length > 0, day: today, dateTxt: _ch384bDate(today),
    cashYuan: cash, group: group, batch: batch,
    rows: rows.slice(0, P.topRows), allRows: rows,
    selId: sel ? sel.id : '', sel: sel,
    chain: sel ? _ch384bChain(sel, group) : [],
    steps: sel ? {
      selfcheck: _ch384bStep(sel, 'selfcheck', today, cash),
      clearance: _ch384bStep(sel, 'clearance', today, cash),
    } : null,
    history: review.history, review: review,
    missing: missing, text: text,
  };
}

/* ---------- 大额核对（与其它部门同一道门） ---------- */
function _ch384bGate(fee, opts, what) {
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
      _ch384bMoney(fee) + '，没确认之前一分钱不动。',
  };
}
function _ch384bGateRollback(opts) {
  try {
    if (typeof governanceMajorGateRollback === 'function') {
      governanceMajorGateRollback(opts);
    }
  } catch (e) {}
}
function _ch384bGateCommit(opts) {
  try {
    if (typeof governanceMajorGateCommit === 'function') {
      governanceMajorGateCommit(opts);
    }
  } catch (e) {}
}
/* 公司现金一处出口：全店自查与临期清仓的办事费只从这
 * 里走，misc 科目、挂这家店编号。付不出去整笔不动。 */
function _ch384bPayCompany(total, why, storeId) {
  try {
    return !!(typeof GAME !== 'undefined' && GAME.mut && GAME.mut.money &&
      typeof GAME.mut.money.spend === 'function' &&
      GAME.mut.money.spend(total, why,
        { acct: 'misc', bizRef: { type: 'chain384b', id: storeId },
          memo: why }));
  } catch (e) { return false; }
}
/* 付了钱记录却没留住时的退回出口（v3.85 深查）：照原
 * 金额退回公司现金、摘要写清退回与单号，不冒充干预
 * 凭证；退不回去就明说，不装没事。 */
function _ch384bRefundCompany(total, docNo, bizId) {
  try {
    var why = '办事费退回（单号 ' + docNo + '）';
    return !!(typeof GAME !== 'undefined' && GAME.mut && GAME.mut.money &&
      typeof GAME.mut.money.earn === 'function' &&
      GAME.mut.money.earn(total, why,
        { acct: 'misc', bizRef: { type: 'chain384b', id: bizId },
          memo: why }));
  } catch (e) { return false; }
}
/* 付钱后验记录存活：照白名单再收一遍后这张单还在，
 * 才算真办成；不在就是快照越界被清洗丢掉，须退钱。 */
function _ch384bRecordAlive(docNo) {
  var st = _ch384bPeek();
  return !!(st && Array.isArray(st.entries) &&
    st.entries.some(function (e) { return e.docNo === docNo; }));
}

/* ---------- 亲手干预：全店自查清临期 / 临期清仓去化（两步确认） ---------- */
function chain384bHelp(storeId, kindName, confirmed, opts) {
  opts = (opts && typeof opts === 'object' && !Array.isArray(opts)) ? opts : {};
  var kind = _ch384bKindId(kindName);
  if (!kind) {
    return _ch384bReject('kind',
      '没认出办哪一件，先选全店自查清临期还是临期清仓去化再办，钱一分没动。');
  }
  var view0 = chain384bView(storeId);
  var row0 = view0.sel;
  if (!row0 || String(row0.id) !== String(storeId)) {
    return _ch384bReject('store',
      '没认出这是哪家店，先选一家再办，钱一分没动。');
  }
  var today = _ch384bDay();
  var view = view0;
  var row = row0;
  var step = view.steps ? view.steps[kind] : null;
  if (!step || !step.can) {
    return _ch384bReject('help',
      row.name + '这一回先办不了：' + (step ? step.why : '这家店的账暂缺') +
        '，钱一分没动。',
      { storeId: row.id, kind: kind, dailyRev: row.dailyRev,
        totalYuan: step ? step.totalYuan : 0 });
  }
  /* v4.21审计：确认绑全快照（整行样子+现金+日子），问后漂移重确认。 */
  var confirmKey421 = kind + ':' +
    (row.id != null ? row.id : row.dishId) + ':' + step.totalYuan +
    ':' + today + ':' + row.phase + ':' +
    JSON.stringify(row) + ':' + view.cashYuan;
  if (confirmed !== true) {
    _ch384bConfirm = confirmKey421;
    _ch384bSelId = row.id;
    return _ch384bReject('confirm',
      '真要给' + row.name + step.kindName + '吗？' +
      (row.batch
        ? '仓里临期 ' + row.batch.count + ' 批、过期 ' +
          row.batch.expiredCount + ' 批、货值约 ' +
          _ch384bMoney(row.batch.valueYuan) + '，' : '') +
      (row.riskScore != null ? '食安风险约 ' + row.riskScore + ' 分，' : '') +
      row.tradeSrc + '营收 ' + _ch384bMoney(row.dailyRev) + '、' +
      row.orders.toLocaleString('zh-CN') + ' 单、客单约 ' +
      _ch384bMoney(row.ticket) +
      (row.rating != null ? '，顾客评分 ' + row.rating.toFixed(1) + ' 分' : '') +
      '。' + (kind === 'selfcheck'
        ? '店长' + (row.mgr || '') +
          '带人把后厨、冷藏、留样与临期货逐样自查一遍、台账补齐，办事底钱 '
        : '仓管把临期批次逐批核对、能去化的排上特价与员工餐、' +
          '过期的一律封存等报损，办事底钱 ') +
      _ch384bMoney(step.baseYuan) + '、跑动花费 ' +
      _ch384bMoney(step.subYuan) + '，一共 ' +
      _ch384bMoney(step.totalYuan) +
      '，钱从公司现金出。这一笔只记你亲手办过这件事和当时批次风险，' +
      '不改仓里批次与仓量、不改风险分、不改巡查排期、不替市监认定，' +
      '去化报损仍走临期处置原来那条路，同一批货不在两处扣。' +
      '投诉不等于违法、预警不等于违法，认定看证据。' +
      '一个月后回看当时与眼下对照。想好了再确认，什么都还没变。',
      { needConfirm: true, storeId: row.id, kind: kind,
        dailyRev: row.dailyRev, orders: row.orders, ticket: row.ticket,
        totalYuan: step.totalYuan });
  }
  if (_ch384bConfirm.indexOf(kind + ':' +
        (row.id != null ? row.id : row.dishId) + ':') === 0 &&
      _ch384bConfirm !== confirmKey421) {
    var askedYuan421 = +String(_ch384bConfirm).split(':')[2];
    _ch384bConfirm = confirmKey421;
    _ch384bSelId = row.id != null ? row.id : row.dishId;
    return _ch384bReject('confirm',
      '这一回和刚才问你时对不上了：刚才一共 ' +
      _ch384bMoney(isFinite(askedYuan421) ? askedYuan421 : 0) +
      '，眼下一共 ' + _ch384bMoney(step.totalYuan) +
      '，日子或眼下的样子也可能变了，钱一分没动。照眼下再确认一遍，确认了才办。',
      { needConfirm: true, kind: kind,
        askedYuan: isFinite(askedYuan421) ? askedYuan421 : null,
        totalYuan: step.totalYuan });
  }
  var gateOpts = {
    confirm: true, founderConfirmed: opts.founderConfirmed === true,
  };
  var gate = _ch384bGate(step.totalYuan, gateOpts, '这一回干预');
  if (gate) { _ch384bMsg = gate.msg; return gate; }
  /* 确认了才落键；办不成把新格收走，整笔零副作用 */
  var hadKey = _ch384bHasState();
  var st = _ch384bEnsure();
  var undoKey = function () {
    if (!hadKey) {
      try { delete GAME.state.cross.chain384b; } catch (e) {}
    }
  };
  if (!st) {
    _ch384bGateRollback(gateOpts);
    return _ch384bReject('state', '眼下记不下这一笔，过会儿再试，钱一分没动。');
  }
  /* 动手前再对一遍营收单量与仓里批数，对不上整笔不动 */
  var fresh = chain384bView(row.id);
  var freshRow = fresh.sel;
  var freshStep = fresh.steps ? fresh.steps[kind] : null;
  var batchSame = !!freshRow &&
    ((!row.batch && !freshRow.batch) ||
    (row.batch && freshRow.batch &&
      row.batch.count === freshRow.batch.count &&
      row.batch.expiredCount === freshRow.batch.expiredCount));
  if (!freshRow || String(freshRow.id) !== String(row.id) ||
      !freshStep || !freshStep.can ||
      JSON.stringify(freshRow) !== JSON.stringify(row) ||
      fresh.cashYuan !== view.cashYuan ||
      freshRow.dailyRev !== row.dailyRev ||
      freshRow.orders !== row.orders ||
      freshStep.totalYuan !== step.totalYuan || !batchSame) {
    undoKey();
    _ch384bGateRollback(gateOpts);
    return _ch384bReject('help',
      row.name + '眼下的账和刚才对不上，先不办，钱一分没动。',
      { storeId: row.id, kind: kind });
  }
  row = freshRow;
  step = freshStep;
  st = _ch384bPeek() || st;
  var seq = _ch384bNextSeq(st);
  var docNo = 'CJ-' + _ch384bYmd(today) + '-' + String(seq).padStart(3, '0');
  var basis = row.name + row.tradeSrc + '营收 ' +
    _ch384bMoney(row.dailyRev) + '、' +
    row.orders.toLocaleString('zh-CN') + ' 单、客单约 ' +
    _ch384bMoney(row.ticket) +
    (row.batch
      ? '，仓里临期 ' + row.batch.count + ' 批、过期 ' +
        row.batch.expiredCount + ' 批' : '') +
    (row.riskScore != null ? '，食安风险约 ' + row.riskScore + ' 分' : '') +
    '；亲手' + step.kindName + '，底钱 ' +
    _ch384bMoney(step.baseYuan) + '、跑动花费 ' +
    _ch384bMoney(step.subYuan) +
    '，钱从公司现金出，不改仓量风险排期、不替市监认定，去化报损仍走原来那条路。';
  var why = step.kindName + ' ' + row.name +
    ' 一天营收 ' + _ch384bMoney(row.dailyRev) +
    '（单号 ' + docNo + '）';
  if (!_ch384bPayCompany(step.totalYuan, why, row.rawId)) {
    undoKey();
    _ch384bGateRollback(gateOpts);
    return _ch384bReject('settle',
      '这一回的钱没能付出去，干预没办成，钱一分没动，稍后再试。',
      { storeId: row.id, kind: kind });
  }
  st.seq = Math.max(Math.min(st.seq || 0, 999999999), seq);
  st.entries.unshift({
    id: 'chain384b-' + seq, docNo: docNo, kind: kind,
    kindName: step.kindName,
    storeId: row.id, storeName: row.name,
    dailyRevBefore: row.dailyRev, ordersBefore: row.orders,
    ticketBefore: row.ticket,
    batchCountBefore: row.batch ? row.batch.count : null,
    expiredCountBefore: row.batch ? row.batch.expiredCount : null,
    batchValueBefore: row.batch ? row.batch.valueYuan : null,
    riskScoreBefore: row.riskScore, ratingBefore: row.rating,
    baseYuan: step.baseYuan, subYuan: step.subYuan,
    totalYuan: step.totalYuan,
    day: today, basis: basis, seqNo: seq, verified: true,
  });
  _ch384bPeek(); /* 照白名单再收一遍，次数与日子现算 */
  if (!_ch384bRecordAlive(docNo)) {
    var refunded = _ch384bRefundCompany(step.totalYuan, docNo, row.rawId);
    _ch384bGateRollback(gateOpts);
    undoKey();
    _ch384bConfirm = '';
    return _ch384bReject('settle',
      refunded
        ? '这一回的账没能记稳，办事费已退回公司现金，先不办，稍后再试。'
        : '这一回的账没能记稳，办事费退回也失败了，先别重复办，核对公司现金流水（单号 ' + docNo + '）再说。',
      { storeId: row.id, kind: kind });
  }
  _ch384bGateCommit(gateOpts);
  _ch384bConfirm = '';
  _ch384bSelId = row.id;
  try {
    if (typeof feedAdd === 'function') {
      feedAdd('质量安全中心',
        row.mgr ? row.name + '店长' + row.mgr : '周敏',
        '亲手给' + row.name + step.kindName + '，花了 ' +
        _ch384bMoney(step.totalYuan) + '（单号 ' + docNo +
        '）；当时仓里临期 ' +
        (row.batch ? row.batch.count + ' 批、过期 ' +
          row.batch.expiredCount + ' 批' : '批次暂缺') +
        '，一个月后回看对照。',
        '品控');
    }
  } catch (e) {}
  _ch384bMsg = '✓ ' + _ch384bDate(today) + '，给' + row.name +
    step.kindName + '（单号 ' + docNo + '），花了 ' +
    _ch384bMoney(step.totalYuan) + '（底钱 ' +
    _ch384bMoney(step.baseYuan) + '、跑动花费 ' +
    _ch384bMoney(step.subYuan) + '）；当时仓里临期 ' +
    (row.batch ? row.batch.count + ' 批、过期 ' +
      row.batch.expiredCount + ' 批' : '批次暂缺') + '，' +
    _ch384bDate(today + _ch384bParams.coolDays) +
    '回看当时与眼下对照。同一家店隔三十天再办下一回。';
  return {
    ok: true, docNo: docNo, kind: kind, kindName: step.kindName,
    storeId: row.id, storeName: row.name,
    dailyRevBefore: row.dailyRev, ordersBefore: row.orders,
    ticketBefore: row.ticket,
    batchCountBefore: row.batch ? row.batch.count : null,
    expiredCountBefore: row.batch ? row.batch.expiredCount : null,
    batchValueBefore: row.batch ? row.batch.valueYuan : null,
    riskScoreBefore: row.riskScore, ratingBefore: row.rating,
    baseYuan: step.baseYuan, subYuan: step.subYuan,
    totalYuan: step.totalYuan,
    dateTxt: _ch384bDate(today), basis: basis, msg: _ch384bMsg,
  };
}
/* 统一动作入口：卡片按钮与别处调用都走这里 */
function chain384bAct(act, arg, confirmed) {
  var kind = _ch384bKindId(act);
  if (kind) {
    var storeId = arg && typeof arg === 'object' ? arg.storeId : arg;
    return chain384bHelp(storeId, kind, confirmed === true,
      { founderConfirmed: confirmed === true });
  }
  return { ok: false, reason: 'act', msg: '这件事先不做，抽检这串慢慢看。' };
}

/* ---------- 卡片：抽检怎么传到账上（只看不落键） ---------- */
function _ch384bBtnStyle(disabled, active) {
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
function _ch384bHeadStyle() {
  return 'margin-top:10px;font-weight:700;color:#E8C87E;overflow-wrap:anywhere';
}
function _ch384bSubStyle() {
  return 'opacity:.82;font-size:12px;color:#D8E2DC;overflow-wrap:anywhere';
}
function _ch384bRowHtml(label, amountTxt, note) {
  return '<div style="box-sizing:border-box;display:flex;flex-wrap:wrap;' +
    'justify-content:space-between;gap:4px 12px;min-width:0;' +
    'padding:4px 0;border-top:1px solid rgba(216,178,106,.28)">' +
    '<span style="flex:1 1 160px;min-width:0;overflow-wrap:anywhere">' +
    _ch384bEsc(label) +
    (note ? ' <span style="' + _ch384bSubStyle() + '">' +
      _ch384bEsc(note) + '</span>' : '') +
    '</span><span style="flex:0 1 auto;min-width:0;text-align:right;' +
    'font-weight:700;overflow-wrap:anywhere;color:#E8C87E">' +
    _ch384bEsc(amountTxt) + '</span></div>';
}
function chain384bCardHTML() {
  var view = chain384bView();
  var html = '<div class="chain384b-card" style="' +
    'box-sizing:border-box;min-width:0;overflow-wrap:anywhere;' +
    'background:linear-gradient(165deg,rgba(20,36,44,.92),' +
    'rgba(24,42,50,.88) 58%,rgba(18,32,40,.92));' +
    'backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);' +
    'border:1px solid rgba(216,178,106,.45);' +
    'border-left:4px solid #C99A3C;border-radius:16px;' +
    'padding:12px;color:#F3EAD8">';
  html += '<div style="' + _ch384bSubStyle() + '">' +
    '总部合规与各店店长把抽检这串摆开看：仓里临期过期几批、' +
    '食安风险多高、市监巡查排在哪天、整改要花多少、' +
    '口碑客流怎么样、营收现金多少；哪家店风险最要紧，' +
    '就亲手全店自查清临期、或临期清仓去化。' +
    '投诉不等于违法、预警不等于违法，认定看证据。' +
    '</div>';
  if (_ch384bMsg) {
    html += '<div role="status" style="margin:6px 0;overflow-wrap:anywhere">' +
      _ch384bEsc(_ch384bMsg) + '</div>';
  }
  html += '<div style="margin:6px 0;overflow-wrap:anywhere">' +
    _ch384bEsc(view.text) + '</div>';
  html += '<div style="' + _ch384bHeadStyle() + '">▲ 哪家店抽检风险最要紧</div>';
  if (!view.rows.length) {
    html += '<div style="' + _ch384bSubStyle() + ';padding:2px 0">' +
      '门店名单暂缺，排行先空着，不编哪家店风险最要紧。</div>';
  }
  /* 排行先摆前几家店，其余说清还有多少、点开都能选
   * （v3.85 深查：此前排在后面的一家都选不着）。 */
  var rowsShown = (_ch384bShowAll && view.allRows) ? view.allRows : view.rows;
  if (view.allRows && view.allRows.length > view.rows.length) {
    html += '<div style="' + _ch384bSubStyle() + ';padding:2px 0">' +
      (_ch384bShowAll
        ? '一共 ' + view.allRows.length + ' 家店，全摆出来了。'
        : '先摆前 ' + view.rows.length + ' 家店，还有 ' +
          (view.allRows.length - view.rows.length) +
          ' 家店没摆出来。') + '</div>';
    html += '<button type="button" data-ch384b-act="more" style="' +
      _ch384bBtnStyle(false, _ch384bShowAll) + '">' +
      (_ch384bShowAll ? '收起，只看前 ' + view.rows.length + ' 家店'
        : '展开全部 ' + view.allRows.length + ' 家店，挨个都能选') +
      '</button>';
  }
  rowsShown.forEach(function (r) {
    var active = r.id === view.selId;
    html += '<div style="box-sizing:border-box;min-width:0;padding:5px 0;' +
      'border-top:1px solid rgba(216,178,106,.28)">';
    html += _ch384bRowHtml(
      (r.open ? '● ' : '■ ') + r.name,
      r.riskScore == null ? '风险暂缺'
        : '食安风险约 ' + r.riskScore + ' 分',
      [[[r.city, r.zone].filter(Boolean).join(' · '),
        r.batch ? '仓里临期 ' + r.batch.count + ' 批、过期 ' +
          r.batch.expiredCount + ' 批' : '',
        r.compliance && r.compliance.worstName
          ? '最要紧：' + r.compliance.worstName : '',
        r.rating != null ? '评分 ' + r.rating.toFixed(1) + ' 分' : '',
        r.dailyRev != null
          ? r.tradeSrc + '营收 ' + _ch384bMoney(r.dailyRev) : '',
        r.open ? '' : r.status].filter(Boolean).join('，'),
       r.lastDay ? '上回' + r.lastTxt + '办过' +
         (r.nextTxt ? '，' + r.nextTxt + '之后再办' : '') : '',
      ].filter(Boolean).join('；'));
    html += '<button type="button" data-ch384b-act="sel|' +
      _ch384bEsc(encodeURIComponent(r.id)) +
      '" aria-pressed="' + (active ? 'true' : 'false') + '" style="' +
      _ch384bBtnStyle(false, active) + '">' +
      (active ? '● 正在看这家' : '◆ 看这家') + ' · ' +
      _ch384bEsc(r.name) + '</button>';
    html += '</div>';
  });
  /* 选中门店的完整链条 */
  if (view.sel) {
    html += '<div style="' + _ch384bHeadStyle() + '">☰ ' +
      _ch384bEsc(view.sel.name) + '这一串</div>';
    view.chain.forEach(function (s) {
      html += _ch384bRowHtml(s.label, s.value, '');
      html += '<div style="' + _ch384bSubStyle() + ';padding:2px 0">' +
        _ch384bEsc(s.text) + '</div>';
    });
  }
  view.missing.forEach(function (m) {
    html += '<div style="' + _ch384bSubStyle() + ';padding:2px 0">' +
      _ch384bEsc(m) + '</div>';
  });
  /* 亲手干预 */
  if (view.sel && view.steps) {
    var sel = view.sel;
    html += '<div style="' + _ch384bHeadStyle() + '">¥ 亲手干预 · ' +
      _ch384bEsc(sel.name) + '</div>';
    html += '<div style="margin:4px 0;overflow-wrap:anywhere">' +
      '钱从公司现金出、记在这家店名下；这一笔只记干预本身与当时批次风险，' +
      '不改仓里批次与仓量、不改风险分、不改巡查排期、不替市监认定，' +
      '去化报损仍走临期处置原来那条路，一个月后回看当时与眼下对照。' +
      '</div>';
    _ch384bKinds.forEach(function (kind) {
      var step = view.steps[kind];
      var confirming = _ch384bConfirm.indexOf(kind + ':' + sel.id + ':') === 0;
      html += '<div style="display:flex;flex-wrap:wrap;min-width:0">';
      if (confirming) {
        html += '<span style="flex:1 1 220px;min-width:0;margin:4px 0;' +
          'overflow-wrap:anywhere">真要给' + _ch384bEsc(sel.name) +
          step.kindName + '吗？一共 ' + _ch384bMoney(step.totalYuan) +
          '，钱从公司现金出。</span>';
        html += '<button type="button" data-ch384b-act="yes|' + kind + '|' +
          _ch384bEsc(encodeURIComponent(sel.id)) + '" style="' +
          _ch384bBtnStyle(false, true) + '">¥ 就这样办</button>';
        html += '<button type="button" data-ch384b-act="no" style="' +
          _ch384bBtnStyle(false, false) + '">✦ 再想想</button>';
      } else {
        html += '<button type="button" data-ch384b-act="ask|' + kind + '|' +
          _ch384bEsc(encodeURIComponent(sel.id)) + '"' +
          (step.can ? '' : ' disabled') + ' style="' +
          _ch384bBtnStyle(!step.can, false) + '">¥ ' + step.kindName +
          ' · ' + _ch384bMoney(step.totalYuan) + '</button>';
      }
      html += '</div>';
      html += '<div style="' + _ch384bSubStyle() + ';padding:2px 0">' +
        step.kindName + '，底钱 ' +
        _ch384bMoney(step.baseYuan) + '、跑动花费 ' +
        _ch384bMoney(step.subYuan) + '；' +
        _ch384bEsc(step.why) + '。</div>';
    });
  }
  /* 一个月回看 */
  html += '<div style="' + _ch384bHeadStyle() + '">☰ 一个月回看</div>';
  html += '<div style="margin:4px 0;overflow-wrap:anywhere">' +
    _ch384bEsc(view.review.text) + '</div>';
  if (view.history.length > 6) {
    html += '<div style="' + _ch384bSubStyle() + ';padding:2px 0">' +
      '流水一共 ' + view.history.length + ' 笔，先摆最近 6 笔，还有 ' +
      (view.history.length - 6) + ' 笔更早的没摆出来。</div>';
  }
  view.history.slice(0, 6).forEach(function (e) {
    html += '<div style="' + _ch384bSubStyle() + ';padding:2px 0">' +
      _ch384bEsc(e.text) + '</div>';
  });
  html += '</div>';
  return html;
}
function chain384bBind(root, rerender) {
  if (!root || !root.querySelectorAll) return;
  var done = function (m) {
    _ch384bMsg = m || '';
    if (typeof rerender === 'function') rerender();
    else if (root) { root.innerHTML = chain384bCardHTML(); chain384bBind(root); }
  };
  root.querySelectorAll('[data-ch384b-act]').forEach(function (b) {
    if (b._ch384bBound) return; /* 同一按钮绑两次会点一次办两遍 */
    b._ch384bBound = true;
    b.addEventListener('click', function () {
      var act = String(b.getAttribute('data-ch384b-act') || '');
      var parts = act.split('|');
      var r = null;
      var decode = function (v) {
        try { return decodeURIComponent(v || ''); } catch (e) { return v || ''; }
      };
      if (act === 'more') {
        _ch384bShowAll = !_ch384bShowAll;
        done('');
        return;
      } else if (parts[0] === 'sel') {
        _ch384bSelId = decode(parts[1]);
        _ch384bConfirm = '';
        done('');
        return;
      } else if (parts[0] === 'ask') {
        r = chain384bHelp(decode(parts[2]), parts[1]);
        if (!r || !r.needConfirm) _ch384bConfirm = '';
      } else if (parts[0] === 'yes') {
        r = chain384bHelp(decode(parts[2]), parts[1], true,
          { founderConfirmed: true });
        _ch384bConfirm = '';
      } else if (act === 'no') {
        _ch384bConfirm = '';
        done('先不办，钱还留在公司现金里，临期照常盯着、巡查照排期配合。');
        return;
      }
      done(r && r.msg);
    });
  });
}
/* 总部总览挂载：整张卡摆到眼前，办完事重画。 */
function chain384bMount(el, rerender) {
  if (!el || typeof document === 'undefined' || !document.createElement) return false;
  var card = document.createElement('div');
  card.className = 'miniCard glass';
  card.style.marginBottom = '12px';
  card.innerHTML = '<h4>抽检怎么传到账上</h4><div id="chain384bCardBox"></div>';
  el.appendChild(card);
  var box = card.querySelector ? card.querySelector('#chain384bCardBox') : null;
  if (!box) return false;
  var draw = function () {
    box.innerHTML = chain384bCardHTML();
    chain384bBind(box, typeof rerender === 'function' ? rerender : draw);
  };
  draw();
  return true;
}
/* ================= 抽检怎么传到账上结束 v3.84 ================= */
