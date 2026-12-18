/* ================= 商圈热闹怎么传到账上（sandbox/chain383b.js）v3.83 =================
 * 五链新一条：把一家店门口的热闹一路摆到账上——周边
 * 人流往哪儿去、哪个时段最挤，贴着这家店的竞品有几
 * 家、眼下有没有活动在招客，路过的人几成进店、一天
 * 客流多少单、客单价多少，营收多少、扣掉食材钱毛利
 * 剩多少，公司现金眼下多少、这一截热闹折成钱有多
 * 重，街坊、竞品、店长、区域谁和谁连着，街口迎客守
 * 热闹与商圈联动抢客流两头机会成本摆清，一张卡看
 * 清；老板亲手选一件办，钱真从公司现金出、留单号凭
 * 证；一个月后回看当时与眼下对照。
 *   ① 链条只读现账：门店只窥视门店名单原格（店名、
 *      城市商圈、业态、店长、座位、评分、昨日营收与
 *      单量、今日营收与结账客人，昨日成对用昨日、今
 *      日成对用今日，不跨日拼凑客单价）；周边人流守
 *      卫读周边人流那张账（popFlowOf：去向、时段强
 *      弱、粗估与否），竞品只窥视对手名单原格（贴着
 *      这家店开的对手店与牌子），活动守卫读营销活动
 *      账（mktLedgerView 在办的活动），进店率守卫读
 *      街上行人那本账（DynCity.pedSplit 照评分座位反
 *      推、标明约数），毛利守卫读单店成本那张卡
 *      （cost354StoreView 本月营收与食材钱）。绝不调
 *      会补种子、会清洗的入口，账还没摆上桌就明说暂
 *      缺，不拿零冒充、不替别家的账落键。哪一环读不
 *      到明说暂缺，不拿寻常数冒充；热闹本身不折成钱
 *      再加进营收，营收只认门店账上真记的那一笔。
 *   ② 亲手干预两件，选一件办：街口迎客守热闹（店长
 *      带人在街口迎客、试吃牌与等位招呼摆到热闹时
 *      段，办事底钱加照这家店一天营收算的跑动花费，
 *      封顶），或商圈联动抢客流（区域牵头跟商圈里
 *      的商家联动招客、把逛街那拨人往店里引，底钱加
 *      照一天营收算的花费，封顶）。先问一句、确认了
 *      才真办。钱只从公司现金一处出（misc 科目、挂
 *      这家店编号），单号凭证留一笔。这一笔只记干预
 *      本身与办时快照：当时一天营收、单量、客单价、
 *      贴店竞品几家、在办活动几件、毛利率，往后回看
 *      与眼下对照。不改人流、不改竞品、不改活动、不
 *      另加一截来客（招客仍走人流与活动原来那两条
 *      路），同一笔钱不在两处算；不保证往后多来客
 *      人，没被选中的门店一分一毫不动。
 *   ③ 防重复花钱：同一家店隔三十天再办下一回（两件
 *      合算冷却）。这家店没在营业、一天营收与单量暂
 *      缺、现金不够，整笔不动并明说为什么。大额另过
 *      既有重大事项核对，没确认之前一分钱不动。
 *   ④ 一个月回看只读现账：每笔记录办时各环读数对眼
 *      下同一家店各环读数，满没满一个月、哪天回看摆
 *      明；近一个月与再往前一个月办过几回、共花多少
 *      对照。只看变化、不把变化都算到这一笔头上。不
 *      另记一份账。
 * 状态挂 GAME.state.cross.chain383b（随全量克隆进存
 * 档，格式仍为 1），懒种子：只看卡、看链条、选店都
 * 不落键，第一次真确认干预才落键；旧档没有这一格照
 * 常打开，开局零变化。读档清洗只认白名单字段：记录
 * 须种类对、门店编号样子对、客单价正好是一天营收除
 * 单量、竞品与活动件数样子对、毛利率样子对、办事花
 * 费照规矩重算对平、单号样子对且单号里的日子与记录
 * 日子对得上、日子不在往后，重复单号只留一笔；先按
 * 日子新旧排好再留最近六十笔，公司流水里对得上凭证
 * 的先留，假记录挤不掉真记录；同一家店挨得比三十天
 * 还近的后到记录不留；每家店上回日子与次数一律由留
 * 下的记录现算，单独塞进来的假日子不算数、堵不了真
 * 干预。文案只写游戏世界里的事，日期一律年月日，按
 * 钮不小于 44px、带字带形，深玻璃面板浮在城市之
 * 上；行与按钮都能折行、不写死不换行，窄处也不重叠
 * 不裁切。
 * 集成（集成组）：
 *   - 拼版清单加本文件一块，并同步 twin 仓库 sandbox/
 *     镜像再拼版；排在 supplier382.js 之后（人流、竞
 *     品、活动、进店率、毛利都守卫读取，未拼入也不
 *     报错：读不到明说暂缺）；区块头尾标记见文件首尾
 *     两行；加块时同步把前一区块的 end 改成本文件区
 *     块头，本文件区块 end 写后一区块头；
 *   - 挂载：总部总览或运营页加独立容器 chain383bBox，
 *     再 chain383bMount(容器) 一行（第二个参数可给整
 *     页重画回调，不给则卡内自重画）；或
 *     chain383bCardHTML() 摆卡 + chain383bBind(root,
 *     rerender) 绑按钮；
 *   - 读档后调 chain383bRestore(存档里的
 *     cross.chain383b，旧档传 undefined 清残留），与
 *     supplier382Restore 同处调用，save.js 照同法加一
 *     行 chain383b（函数不在场时走 _saveForceSubkey
 *     兜底）。只读看现状调 chain383bView()（可传门店
 *     id 选一家）。动作入口：chain383bHelp(门店id,
 *     'street'|'joint') 先问一句、chain383bHelp(门店
 *     id, 种类, true) 确认真办，或统一走
 *     chain383bAct('street'|'joint', 门店id, confirmed)。
 * 函数名查重：chain383b / _ch383b 前缀在 sandbox 内无
 * 重名（2026-12-17 grep 核过，node_modules 除外）。 */
var _ch383bParams = {
  coolDays: 30,           /* 同一家店隔这么久再办下一回 */
  windowDays: 30,         /* 回看对照：近一个月对再往前一个月 */
  entryCap: 60,           /* 干预记录留最近这么多笔 */
  street: { baseYuan: 1200, revPct: 0.08, capYuan: 6000 },
  joint: { baseYuan: 2000, revPct: 0.12, capYuan: 9000 },
  topRows: 8,             /* 卡上摆客流最旺的这么多家 */
};
var _ch383bKinds = ['street', 'joint'];
var _ch383bKindNames = { street: '街口迎客守热闹', joint: '商圈联动抢客流' };
var _ch383bSelId = '';    /* 卡上点选的门店，只存页面变量 */
var _ch383bMsg = '';
var _ch383bConfirm = '';  /* 先问一句时记下种类与门店，只记在眼前 */
var _ch383bShowAll = false; /* 排行展开全部家店，只存页面变量 */

/* ---------- 小工具 ---------- */
function _ch383bEsc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
  });
}
function _ch383bNum(v, lo, hi, dft) {
  var n = +v;
  if (!isFinite(n)) return dft;
  return Math.max(lo, Math.min(hi, n));
}
function _ch383bRound1(n) { return Math.round((+n || 0) * 10) / 10; }
function _ch383bDay() {
  try {
    var d = +GAME.state.time.day;
    if (isFinite(d) && d >= 1 && d <= 100000) return Math.floor(d);
  } catch (e) {}
  try { return (typeof gDay !== 'undefined' && isFinite(+gDay)) ? Math.floor(+gDay) : 214; }
  catch (e) { return 214; }
}
/* 日历锚点：第 1 天 = 2026年5月4日（store.js 唯一来源） */
function _ch383bDate(day) {
  try { if (typeof fmtDate === 'function') return fmtDate(day); } catch (e) {}
  var dt = new Date(2026, 4, 4 + (Math.floor(day) - 1));
  return dt.getFullYear() + '年' + (dt.getMonth() + 1) + '月' + dt.getDate() + '日';
}
function _ch383bYmd(day) {
  var dt = new Date(2026, 4, 4 + (Math.floor(day) - 1));
  try { if (typeof gameDate === 'function') dt = gameDate(day); } catch (e) {}
  return dt.getFullYear() + String(dt.getMonth() + 1).padStart(2, '0') +
    String(dt.getDate()).padStart(2, '0');
}
function _ch383bMoney(yuan) {
  var n = Math.round(+yuan || 0);
  return (n < 0 ? '-¥' : '¥') + Math.abs(n).toLocaleString('zh-CN');
}
function _ch383bState() {
  try {
    return (typeof GAME !== 'undefined' && GAME && GAME.state &&
      typeof GAME.state === 'object') ? GAME.state : null;
  } catch (e) { return null; }
}
function _ch383bIsObj(v) { return !!v && typeof v === 'object' && !Array.isArray(v); }
/* 账上读到的数：是有限非负数才认，读不到返回 null（暂缺，不编） */
function _ch383bReadNum(v, cap) {
  var n = +v;
  if (v == null || !isFinite(n) || n < 0) return null;
  return Math.min(n, cap == null ? 1000000000000 : cap);
}
function _ch383bCash() {
  var st = _ch383bState();
  var c = st && st.money ? st.money.cash : null;
  return (typeof c === 'number' && isFinite(c)) ? c : null;
}
function _ch383bReject(reason, msg, extra) {
  var r = { ok: false, reason: reason, msg: msg };
  if (extra) Object.keys(extra).forEach(function (k) { r[k] = extra[k]; });
  _ch383bMsg = msg;
  return r;
}
function _ch383bKindId(v) {
  if (_ch383bKinds.indexOf(v) >= 0) return v;
  var hit = null;
  _ch383bKinds.forEach(function (k) {
    if (_ch383bKindNames[k] === v) hit = k;
  });
  return hit;
}
function _ch383bBadId(id) {
  return id == null || String(id) === '' || String(id) === '__proto__' ||
    String(id) === 'constructor' || String(id) === 'prototype';
}
/* 办事花费：底钱加照一天营收算的跑动花费，封顶；清洗
 * 时照同一规矩重算对平。 */
function _ch383bCost(kind, dailyRevYuan) {
  var kp = _ch383bParams[kind];
  var rev = Math.max(0, Math.round(+dailyRevYuan || 0));
  var sub = Math.round(rev * kp.revPct / 100) * 100;
  var total = Math.min(kp.capYuan, kp.baseYuan + sub);
  return { baseYuan: kp.baseYuan, subYuan: total - kp.baseYuan,
    totalYuan: total };
}

/* ---------- 状态：懒种子只看不落键、坏档清洗 ---------- */
function _ch383bHasState() {
  try {
    return !!(typeof GAME !== 'undefined' && GAME.state && GAME.state.cross &&
      GAME.state.cross.chain383b &&
      typeof GAME.state.cross.chain383b === 'object' &&
      !Array.isArray(GAME.state.cross.chain383b));
  } catch (e) { return false; }
}
function _ch383bBlank(today) {
  var stores = {};
  try { Object.setPrototypeOf(stores, null); } catch (e) {}
  return { v: 1, seq: 0, engagedDay: today, stores: stores, entries: [], agg: [] };
}
function _ch383bNextSeq(st0) {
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
function _ch383bJournalVerified() {
  var hits = [];
  var st = _ch383bState();
  var journal = st && st.money ? st.money.journal : null;
  if (!Array.isArray(journal)) return hits;
  journal.forEach(function (e) {
    if (!e || typeof e !== 'object') return;
    var memo = String(e.memo || '');
    var kind = memo.indexOf('街口迎客守热闹 ') === 0 ? 'street'
      : memo.indexOf('商圈联动抢客流 ') === 0 ? 'joint' : '';
    if (!kind) return;
    var m = /DQ-(\d{8})-(\d{3,9})(?!\d)/.exec(memo);
    if (!m) return;
    var revM = / 一天营收 ¥([\d,]+)（单号 /.exec(memo);
    var biz = (e.bizRef && typeof e.bizRef === 'object' &&
      !Array.isArray(e.bizRef)) ? e.bizRef : null;
    if (!biz || biz.type !== 'chain383b' || biz.id == null) return;
    hits.push({
      docNo: m[0], kind: kind,
      day: Math.floor(_ch383bNum(e.day, 0, 100000, 0)),
      amountYuan: Math.round(-_ch383bNum(e.amountC, -10000000000000, 0, 0) / 100),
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
    if (!biz || biz.type !== 'chain383b' || biz.id == null) return;
    var amt = _ch383bNum(e.amountC, 0, 10000000000000, 0);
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
function _ch383bJournalCovered(day) {
  var st = _ch383bState();
  var money = st && _ch383bIsObj(st.money) ? st.money : null;
  if (!money || !Array.isArray(money.journal)) return false;
  try {
    if (typeof LEDGER === 'undefined' || !LEDGER ||
        typeof LEDGER.post !== 'function') return false;
  } catch (e) { return false; }
  var dropped = +money.journalDroppedDay;
  return !(isFinite(dropped) && dropped >= day);
}
/* 坏档清洗：只认白名单字段。记录须种类对、门店编号样
 * 子对、客单价正好是一天营收除单量、竞品与活动件数
 * 样子对、毛利率样子对、办事花费照规矩重算对平、单
 * 号样子对且单号里的日子与记录日子对得上、日子不在
 * 往后。合格记录先全筛出来再排新旧截断，前面堆多少
 * 垃圾也挤不掉真记录；重复单号在流水验真排序之后才
 * 去重，同单号优先留流水对得上的那笔。同一家店挨得
 * 比三十天还近的后到记录不留；每家店上回日子与次数
 * 由留下的记录现算，单独塞的假日子不算数。只清洗已
 * 有状态，不给旧档添格。 */
function _ch383bClean(st) {
  if (!st || typeof st !== 'object' || Array.isArray(st)) return null;
  var today = _ch383bDay();
  var P = _ch383bParams;
  var hits = _ch383bJournalVerified();
  var entries = [];
  (Array.isArray(st.entries) ? st.entries : [])
    .forEach(function (o) {
      if (!o || typeof o !== 'object' || Array.isArray(o)) return;
      var kind = _ch383bKindId(o.kind);
      if (!kind || _ch383bBadId(o.storeId)) return;
      var dailyRev = Math.round(_ch383bNum(o.dailyRevBefore, 0, 100000000, 0));
      var orders = Math.round(_ch383bNum(o.ordersBefore, 0, 1000000, 0));
      if (!(dailyRev > 0) || !(orders > 0)) return;
      if (Math.round(_ch383bNum(o.ticketBefore, 0, 1000000, 0)) !==
          Math.round(dailyRev / orders)) return;
      var rivalCount = null;
      if (o.rivalCountBefore != null) {
        var rn = _ch383bNum(o.rivalCountBefore, -1, 999, -1);
        if (!(rn >= 0)) return;
        rivalCount = Math.round(rn);
      }
      var actCount = null;
      if (o.activityCountBefore != null) {
        var an = _ch383bNum(o.activityCountBefore, -1, 999, -1);
        if (!(an >= 0)) return;
        actCount = Math.round(an);
      }
      var grossPct = null;
      if (o.grossPctBefore != null) {
        var gn = _ch383bNum(o.grossPctBefore, -1000, 100, -1000);
        if (!(gn > -1000)) return;
        grossPct = _ch383bRound1(gn);
      }
      var cost = _ch383bCost(kind, dailyRev);
      if (Math.round(_ch383bNum(o.baseYuan, 0, 1e12, 0)) !== cost.baseYuan ||
          Math.round(_ch383bNum(o.subYuan, 0, 1e12, 0)) !== cost.subYuan ||
          Math.round(_ch383bNum(o.totalYuan, 0, 1e12, 0)) !== cost.totalYuan) return;
      var day = Math.round(_ch383bNum(o.day, 0, 100000, 0));
      if (!(day >= 1) || day > today) return;
      var docNo = String(o.docNo || '');
      var m = /^DQ-(\d{8})-(\d{3,9})$/.exec(docNo);
      if (!m || m[1] !== _ch383bYmd(day)) return;
      entries.push({
        id: 'chain383b-' + (+m[2]), docNo: docNo, kind: kind,
        kindName: _ch383bKindNames[kind],
        storeId: String(o.storeId),
        storeName: String(o.storeName || '门店').slice(0, 60),
        dailyRevBefore: dailyRev, ordersBefore: orders,
        ticketBefore: Math.round(dailyRev / orders),
        rivalCountBefore: rivalCount, activityCountBefore: actCount,
        grossPctBefore: grossPct,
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
    return e.verified || !_ch383bJournalCovered(e.day);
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
  var _st425 = _ch383bState();
  var _mo425 = _st425 && _ch383bIsObj(_st425.money) ? _st425.money : null;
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
      Math.round(_ch383bNum(st.engagedDay, 0, 100000, 0))),
    stores: storeRecs, entries: entries, agg: _agg425,
  };
}
function _ch383bPeek() {
  if (!_ch383bHasState()) return null;
  try {
    var clean = _ch383bClean(GAME.state.cross.chain383b);
    if (clean) GAME.state.cross.chain383b = clean;
    return clean;
  } catch (e) { return null; }
}
function _ch383bEnsure() {
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return null;
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object' ||
      Array.isArray(GAME.state.cross)) {
    GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  if (!_ch383bHasState()) GAME.state.cross.chain383b = _ch383bBlank(_ch383bDay());
  return _ch383bPeek();
}
/* 读档后以存档为准：传存档里的 chain383b，旧档传
 * undefined 删掉残留，不串档。 */
function chain383bRestore(saved) {
  if (arguments.length === 0) return _ch383bPeek();
  _ch383bMsg = ''; _ch383bConfirm = ''; _ch383bSelId = '';
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return null;
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object' ||
      Array.isArray(GAME.state.cross)) {
    GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  if (saved && typeof saved === 'object' && !Array.isArray(saved)) {
    GAME.state.cross.chain383b =
      _ch383bClean(JSON.parse(JSON.stringify(saved)));
  } else {
    delete GAME.state.cross.chain383b;
  }
  return _ch383bPeek();
}

/* ---------- 读现账（只读，不落键、不替别家的账落键） ---------- */
/* 门店名单原格窥视：名单还没摆上桌返回 null 明说暂
 * 缺，绝不调会补种子的入口。 */
function _ch383bStoreList() {
  var st = _ch383bState();
  var list = st && _ch383bIsObj(st.stores) && Array.isArray(st.stores.list)
    ? st.stores.list : null;
  if (!list) return null;
  return list.filter(function (s) {
    return _ch383bIsObj(s) && !_ch383bBadId(s.id);
  }).slice(0, 1000);
}
function _ch383bOpen(s) {
  return !!s && (!s.status || s.status === '营业中');
}
/* 一家店一天的生意成对读：昨日营收与单量齐全用昨日、
 * 今日营收与结账客人齐全用今日；不跨日拼凑，拼出来
 * 的客单价是假的。 */
function _ch383bDayTrade(s) {
  var ld = _ch383bIsObj(s.lastDay) ? s.lastDay : {};
  var lastRev = _ch383bReadNum(ld.revenue, 100000000);
  var lastOrders = _ch383bReadNum(ld.orders, 1000000);
  if (lastRev > 0 && lastOrders > 0) {
    return { dailyRev: Math.round(lastRev),
      orders: Math.round(lastOrders), src: '昨日' };
  }
  var todayRev = _ch383bReadNum(s.revenue, 100000000);
  var todayCust = _ch383bReadNum(s.todayCust, 1000000);
  if (todayRev > 0 && todayCust > 0) {
    return { dailyRev: Math.round(todayRev),
      orders: Math.round(todayCust), src: '今日' };
  }
  return { dailyRev: null, orders: null, src: '' };
}
/* 周边人流：守卫读周边人流那张账，读不到返回 null 明
 * 说暂缺；粗估的照实标粗估。 */
function _ch383bFlow(store, today) {
  try {
    if (typeof popFlowOf !== 'function') return null;
    var v = popFlowOf(store, today);
    if (!v || typeof v !== 'object') return null;
    var topPeriod = null;
    (Array.isArray(v.periods) ? v.periods : []).forEach(function (p) {
      if (p && (!topPeriod || (+p.share || 0) > (+topPeriod.share || 0))) {
        topPeriod = p;
      }
    });
    return {
      topDestName: String(v.topDestName || '').slice(0, 20),
      topModeName: String(v.topModeName || '').slice(0, 20),
      topPeriodName: String(v.topPeriodName ||
        (topPeriod && topPeriod.name) || '').slice(0, 20),
      topSharePct: topPeriod && isFinite(+topPeriod.share)
        ? _ch383bRound1(+topPeriod.share * 100) : null,
      topStrength: topPeriod && isFinite(+topPeriod.strength)
        ? Math.round(+topPeriod.strength) : null,
      dayName: String(v.dayName || '').slice(0, 20),
      rough: !!v.rough,
      progName: v.prog ? String(v.prog.progName || '').slice(0, 30) : '',
      progUntilTxt: v.prog ? String(v.prog.untilTxt || '').slice(0, 30) : '',
    };
  } catch (e) { return null; }
}
/* 贴店竞品：只窥视对手名单原格，贴着这家店开的对手店
 * 算一家；对手账还没摆上桌返回 null 明说暂缺，不编对
 * 手名字。 */
function _ch383bRivals(storeId) {
  var st = _ch383bState();
  var rivals = st && _ch383bIsObj(st.rivals) ? st.rivals : null;
  if (!rivals || !Array.isArray(rivals.brands) ||
      !Array.isArray(rivals.stores)) return null;
  var nameById = Object.create(null);
  rivals.brands.slice(0, 500).forEach(function (b) {
    if (_ch383bIsObj(b) && !_ch383bBadId(b.id) && b.name &&
        !b.exited && b.stance !== '已并入' && b.stance !== '已退出') {
      nameById[String(b.id)] = String(b.name).slice(0, 40);
    }
  });
  var near = Object.create(null);
  var nearStores = 0;
  rivals.stores.slice(0, 2000).forEach(function (rs) {
    if (!_ch383bIsObj(rs) || rs.state !== '营业中' ||
        _ch383bBadId(rs.brandId) || rs.anchorStoreId == null ||
        String(rs.anchorStoreId) !== String(storeId) ||
        !nameById[String(rs.brandId)]) return;
    nearStores++;
    near[String(rs.brandId)] = nameById[String(rs.brandId)];
  });
  var names = Object.keys(near).map(function (k) { return near[k]; });
  return { count: names.length, storeCount: nearStores, names: names.slice(0, 6) };
}
/* 在办活动：守卫读营销活动账，在办且管到这家店的算一
 * 件；活动账不在场返回 null 明说暂缺。 */
function _ch383bActivities(storeId) {
  try {
    if (typeof mktLedgerView !== 'function') return null;
    var v = mktLedgerView();
    if (!v || !Array.isArray(v.running)) return null;
    var rows = [];
    v.running.slice(0, 200).forEach(function (c) {
      if (!_ch383bIsObj(c)) return;
      var ids = Array.isArray(c.storeIds) ? c.storeIds.map(String) : [];
      if (ids.length && ids.indexOf(String(storeId)) < 0) return;
      rows.push({
        name: String(c.name || '未命名活动').slice(0, 40),
        endTxt: (typeof c.endDay === 'number' && isFinite(c.endDay) &&
          c.endDay >= 1) ? _ch383bDate(c.endDay) : '',
      });
    });
    return { count: rows.length, rows: rows.slice(0, 6) };
  } catch (e) { return null; }
}
/* 进店率：守卫读街上行人那本账，照评分与座位反推路过
 * 的人、几成进店，标明约数；不在场返回 null 明说暂
 * 缺，不拿单量硬编一个进店率。 */
function _ch383bEnter(store, orders) {
  try {
    if (typeof DynCity === 'undefined' || !DynCity ||
        typeof DynCity.pedSplit !== 'function' || !(orders > 0)) return null;
    var rating = _ch383bReadNum(store.rating, 100);
    var seats = _ch383bReadNum(store.seats, 1000);
    var split = DynCity.pedSplit({
      arrived: orders,
      rating: rating == null ? undefined : rating,
      seats: seats == null ? undefined : seats,
    });
    if (!split || !isFinite(+split.rate) || !(+split.rate > 0)) return null;
    return {
      ratePct: _ch383bRound1(Math.max(0, Math.min(1, +split.rate)) * 100),
      passersby: isFinite(+split.passersby)
        ? Math.round(+split.passersby) : null,
      entered: isFinite(+split.entered) ? Math.round(+split.entered) : orders,
    };
  } catch (e) { return null; }
}
/* 单店毛利：守卫读单店成本那张卡，本月营收减食材钱；
 * 读不到返回 null 明说暂缺，不编毛利率。 */
function _ch383bGross(storeId) {
  try {
    if (typeof cost354StoreView !== 'function') return null;
    var pv = cost354StoreView(storeId);
    if (!pv || !pv.known || pv.revC == null || !(pv.revC > 0)) return null;
    var foodRow = null;
    if (pv.variable && Array.isArray(pv.variable.rows)) {
      pv.variable.rows.forEach(function (r) {
        if (r && r.acct === 'food') foodRow = r;
      });
    }
    if (!foodRow || foodRow.amtC == null) return null;
    var revYuan = Math.round(pv.revC / 100);
    var foodYuan = Math.round(foodRow.amtC / 100);
    if (!(revYuan > 0)) return null;
    return {
      ymTxt: String(pv.ymTxt || ''),
      revYuan: revYuan, foodYuan: foodYuan,
      grossYuan: revYuan - foodYuan,
      grossPct: _ch383bRound1((revYuan - foodYuan) / revYuan * 100),
    };
  } catch (e) { return null; }
}
/* 一家店眼下这一串：人流→竞品活动→进店客流→订单客
 * 单→营收毛利→现金。读不到的环明说暂缺，不编。 */
function _ch383bRow(s, today, group) {
  var trade = _ch383bDayTrade(s);
  var flow = _ch383bOpen(s) ? _ch383bFlow(s, today) : null;
  var rivals = _ch383bRivals(s.id);
  var acts = _ch383bActivities(s.id);
  var enter = _ch383bEnter(s, trade.orders);
  var gross = _ch383bGross(s.id);
  var row = {
    id: String(s.id), rawId: s.id,
    name: String(s.name || '门店').slice(0, 60),
    city: String(s.city || '').slice(0, 20),
    zone: String(s.zone || '').slice(0, 30),
    kind: String(s.kind || '').slice(0, 20),
    mgr: String(s.mgr || '').trim().slice(0, 24),
    seats: _ch383bReadNum(s.seats, 1000),
    rating: _ch383bReadNum(s.rating, 100),
    status: String(s.status || '营业中').slice(0, 20),
    open: _ch383bOpen(s),
    dailyRev: trade.dailyRev, orders: trade.orders, tradeSrc: trade.src,
    ticket: trade.dailyRev != null && trade.orders > 0
      ? Math.round(trade.dailyRev / trade.orders) : null,
    flow: flow, rivals: rivals, activities: acts, enter: enter,
    gross: gross,
    grossPct: gross ? gross.grossPct : null,
    dailyGrossYuan: gross && trade.dailyRev != null
      ? Math.round(trade.dailyRev * gross.grossPct / 100) : null,
    revShareCashPct: group && group.cashYuan > 0 && trade.dailyRev != null
      ? _ch383bRound1(trade.dailyRev / group.cashYuan * 100) : null,
    helpCount: 0, lastDay: 0, lastTxt: '', nextDay: 0, nextTxt: '',
    missing: [],
  };
  if (!flow) row.missing.push('周边人流');
  if (!rivals) row.missing.push('贴店竞品');
  if (!acts) row.missing.push('在办活动');
  if (!enter) row.missing.push('进店率');
  if (trade.dailyRev == null) row.missing.push('一天营收与单量');
  if (!gross) row.missing.push('本月毛利');
  return row;
}

/* 干预一回的账：照一天营收算办事花费，能不能办、为什
 * 么不能，都在这里说清。 */
function _ch383bStep(row, kind, today, cash) {
  var cost = row && row.dailyRev > 0
    ? _ch383bCost(kind, row.dailyRev)
    : { baseYuan: _ch383bParams[kind].baseYuan, subYuan: 0, totalYuan: 0 };
  var why = '';
  if (!row) why = '没认出这是哪家店';
  else if (!row.open) {
    why = row.name + '眼下没在营业（' + row.status +
      '），门口热闹传不到账上，先不用花这笔钱';
  } else if (row.dailyRev == null || !(row.orders > 0)) {
    why = row.name + '一天营收与单量暂缺，先等账记进来，不凭空花钱';
  } else if (row.nextDay > today) {
    why = '上回' + row.lastTxt + '刚给这家店办过，' +
      row.nextTxt + '之后再办下一回';
  } else if (cash == null) why = '公司现金的账还没对上，先不办';
  else if (cash < cost.totalYuan) {
    why = '这一回要花 ' + _ch383bMoney(cost.totalYuan) +
      '，公司现金只有 ' + _ch383bMoney(cash) + '，还差 ' +
      _ch383bMoney(cost.totalYuan - cash);
  }
  return {
    kind: kind, kindName: _ch383bKindNames[kind],
    baseYuan: cost.baseYuan, subYuan: cost.subYuan,
    totalYuan: cost.totalYuan,
    can: !why, why: why || '现在就可以办',
  };
}
/* 选中门店的链条逐环摆：每一环读数与一句话，读不到
 * 明说暂缺；机会成本与四方关系各占一环。 */
function _ch383bChain(row, group) {
  var steps = [];
  if (!row) return steps;
  var place = [row.city, row.zone].filter(Boolean).join(' · ');
  /* 一、周边人流 */
  var flowText;
  if (!row.flow) {
    flowText = row.name + '门口周边人流暂缺，人流那本账还没记到这家店，' +
      '不编门口多少人；单量摆在下面，热闹传到账上先看那一截。';
  } else {
    flowText = (place ? place + '这一带，' : '') + row.name +
      '门口的人多半是去' + (row.flow.topDestName || '各处') + '的' +
      (row.flow.topModeName ? '，多半' + row.flow.topModeName + '来' : '') +
      '；' + (row.flow.dayName || '今天') + '最挤的是' +
      (row.flow.topPeriodName || '热闹时段') +
      (row.flow.topSharePct != null
        ? '，约占全天人流 ' + row.flow.topSharePct + '%' : '') +
      (row.flow.topStrength != null
        ? '，热闹程度 ' + row.flow.topStrength + ' 分' : '') +
      (row.flow.rough ? '（街坊构成是粗估，摆个大概样子）' : '') +
      (row.flow.progName
        ? '。眼下正开通着' + row.flow.progName +
          (row.flow.progUntilTxt ? '，管到' + row.flow.progUntilTxt : '') +
          '，多引的那一小截已经在来客里，不在这里再算一遍'
        : '。没开通时段引流，门口人流照平日来') +
      '。人流是底子：门口先有人，店里才谈得上进店。';
  }
  steps.push({ key: 'flow', label: '一、周边人流热不热闹',
    known: !!row.flow,
    value: row.flow
      ? (row.flow.topPeriodName || '热闹时段') + '最挤' : '暂缺',
    text: flowText });
  /* 二、竞品与活动 */
  var rivalText;
  if (!row.rivals && !row.activities) {
    rivalText = '贴店竞品与在办活动都暂缺，对手与活动两本账还没记到这家店，' +
      '不编谁在抢客；热闹先看人流与单量那两环。';
  } else {
    rivalText = row.rivals
      ? (row.rivals.count > 0
        ? '贴着' + row.name + '开的竞品有 ' + row.rivals.count + ' 家（' +
          row.rivals.names.join('、') + '），对手店 ' +
          row.rivals.storeCount + ' 家在营业，门口那拨人先被他们分一截'
        : '贴着' + row.name + '开的竞品眼下没有，门口那拨人不用先被分一截')
      : '贴店竞品暂缺，不编谁在抢客';
    rivalText += '；' + (row.activities
      ? (row.activities.count > 0
        ? '眼下有 ' + row.activities.count + ' 件活动在招客（' +
          row.activities.rows.map(function (a) {
            return a.name + (a.endTxt ? '，到' + a.endTxt : '');
          }).join('；') + '），活动招来的客已经在单量里，不在这里再加一遍'
        : '眼下没有活动在招客，来客全靠门口人流与街坊口碑')
      : '在办活动暂缺') + '。竞品分人、活动引人，两头都在进店之前先动。';
  }
  steps.push({ key: 'rival', label: '二、竞品分人、活动引人',
    known: !!(row.rivals || row.activities),
    value: row.rivals
      ? '贴店竞品 ' + row.rivals.count + ' 家' : '暂缺',
    text: rivalText });
  /* 三、进店率与客流 */
  var enterText;
  if (row.orders == null) {
    enterText = row.name + '一天单量暂缺，进店客流这一环先空着，不编来了多少人。';
  } else if (!row.enter) {
    enterText = row.tradeSrc + row.name + '接了 ' +
      row.orders.toLocaleString('zh-CN') + ' 单，客流落到账上就是这一截；' +
      '路过的人几成进店暂缺，街上行人那本账还没记到这家店，不拿单量硬编进店率。';
  } else {
    enterText = '路过' + row.name + '门口的人约 ' +
      (row.enter.passersby != null
        ? row.enter.passersby.toLocaleString('zh-CN') + ' 人' : '暂缺') +
      '，约 ' + row.enter.ratePct + '% 进店（照评分与座位反推的约数，' +
      '不是逐个数的）；' + row.tradeSrc + '接了 ' +
      row.orders.toLocaleString('zh-CN') +
      ' 单。进店率先动的是单量：门口人再多，进不来就传不到账上；' +
      '评分高、等位不吓人，路过的人才肯推门。';
  }
  steps.push({ key: 'enter', label: '三、几成进店、客流多少',
    known: row.orders != null,
    value: row.orders == null ? '暂缺'
      : row.orders.toLocaleString('zh-CN') + ' 单' +
        (row.enter ? ' · 进店约 ' + row.enter.ratePct + '%' : ''),
    text: enterText });
  /* 四、订单与客单 */
  steps.push({ key: 'orders', label: '四、订单多少、客单价多少',
    known: row.ticket != null,
    value: row.ticket == null ? '暂缺'
      : '客单约 ' + _ch383bMoney(row.ticket),
    text: row.ticket == null
      ? row.name + '一天营收与单量暂缺，客单价先算不了，不跨日拼凑。'
      : row.tradeSrc + row.name + '一天 ' +
        row.orders.toLocaleString('zh-CN') + ' 单、营收 ' +
        _ch383bMoney(row.dailyRev) + '，客单价约 ' +
        _ch383bMoney(row.ticket) +
        '。客流定单量、点什么定客单：热闹时段来的人赶时间，客单未必高；' +
        '逛街那拨人坐得住，客单才撑得起来。' });
  /* 五、营收与毛利 */
  var grossText;
  if (row.dailyRev == null) {
    grossText = row.name + '一天营收暂缺，热闹传到账上多少先看不了，不拿零冒充。';
  } else if (!row.gross) {
    grossText = row.tradeSrc + row.name + '营收 ' +
      _ch383bMoney(row.dailyRev) + '；本月毛利暂缺，单店成本那张卡还没记到这家店，' +
      '不编毛利率。营收先到账，扣掉食材钱剩多少要等成本账记进来。';
  } else {
    grossText = row.tradeSrc + row.name + '营收 ' +
      _ch383bMoney(row.dailyRev) + '；' +
      (row.gross.ymTxt ? row.gross.ymTxt : '本月') + '营收 ' +
      _ch383bMoney(row.gross.revYuan) + '、食材钱 ' +
      _ch383bMoney(row.gross.foodYuan) + '，毛利 ' +
      _ch383bMoney(row.gross.grossYuan) + '（每卖一百块钱，扣掉食材钱剩约 ' +
      row.gross.grossPct + ' 元）；照这个毛利率折，' + row.tradeSrc +
      '这一天毛利约 ' + _ch383bMoney(row.dailyGrossYuan) +
      '。热闹传到账上先看营收、再看毛利：人多但全是低价单，营收涨了毛利未必跟。';
  }
  steps.push({ key: 'gross', label: '五、营收多少、毛利剩多少',
    known: row.dailyRev != null,
    value: row.dailyRev == null ? '暂缺'
      : _ch383bMoney(row.dailyRev) +
        (row.grossPct != null ? ' · 毛利率 ' + row.grossPct + '%' : ''),
    text: grossText });
  /* 六、现金与机会成本 */
  var streetCost = row.dailyRev > 0
    ? _ch383bCost('street', row.dailyRev).totalYuan : null;
  var jointCost = row.dailyRev > 0
    ? _ch383bCost('joint', row.dailyRev).totalYuan : null;
  var cashText;
  if (streetCost == null) {
    cashText = '这家店一天营收暂缺，街口迎客与商圈联动哪头划算先算不了；' +
      '现金先留在公司账上，等营收记进来再比。';
  } else {
    cashText = '公司现金眼下 ' +
      (group && group.cashYuan != null
        ? _ch383bMoney(group.cashYuan) : '暂缺') +
      (row.revShareCashPct != null
        ? '，' + row.name + row.tradeSrc + '营收 ' +
          _ch383bMoney(row.dailyRev) + ' 相当于公司现金约 ' +
          row.revShareCashPct + '%' : '') +
      (group && group.dailyRevYuan > 0
        ? '；营业店一天营收加起来约 ' + _ch383bMoney(group.dailyRevYuan)
        : '') +
      '。街口迎客守热闹眼下要花 ' + _ch383bMoney(streetCost) +
      ' 办事费，现金先出去这一截，换的是热闹时段门口有人招呼、' +
      '路过的人多推一回门；商圈联动抢客流花 ' + _ch383bMoney(jointCost) +
      '，贵些，把逛街那拨人往店里引。什么都不办，门口热闹照平日传，' +
      '竞品分走的那截也照样分走；办事费跟这家店一天营收比约是 ' +
      _ch383bRound1(streetCost / row.dailyRev * 100) +
      '%。哪头划算，看热闹时段挤不挤、竞品贴得紧不紧、活动在不在招客、现金眼下紧不紧。';
  }
  steps.push({ key: 'cash', label: '六、现金与两头机会成本',
    known: streetCost != null,
    value: group && group.cashYuan != null
      ? '现金 ' + _ch383bMoney(group.cashYuan) : '暂缺',
    text: cashText });
  /* 七、四方关系 */
  var regionTxt = row.city
    ? row.city + '这一片' +
      (group && group.cityStoreCount > 1
        ? '自家营业店 ' + group.cityStoreCount + ' 家、一天营收加起来约 ' +
          _ch383bMoney(group.cityDailyRevYuan) : '就这一家营业店')
    : '这一片区域';
  steps.push({ key: 'people', label: '七、街坊、竞品、店长、区域谁连着谁',
    known: true, value: row.name,
    text: '街坊与逛街的人是门口人流的底子，去哪儿、哪个时段挤先定热闹；' +
      (row.rivals && row.rivals.count > 0
        ? '贴店竞品' + row.rivals.names.join('、') + '在同一条街上分人，'
        : '竞品在同一条街上分人，') +
      '店长' + (row.mgr || '（店长暂缺）') +
      '守着出品、等位与门口招呼，路过的人肯不肯进店先看他；' +
      regionTxt + '，区域牵头商圈联动、盯各店热闹传没传到账上，' +
      '老板亲手定街口迎客还是商圈联动、这一笔钱花不花。' +
      '热闹先动的是进店，跟着动的是单量与客单，再往后才是营收、毛利与现金；' +
      '门口再热闹，店长守不住出品与等位，热闹也传不到账上。' });
  return steps;
}
/* ---------- 一个月回看：办时各环读数对眼下同一家店 ---------- */
function _ch383bEntryView(e, rowById, today) {
  var row = rowById[e.storeId] || null;
  var dueDay = e.day + _ch383bParams.windowDays;
  var cmp = function (label, before, now) {
    if (before == null && now == null) return '';
    return label + '办时' + (before == null ? '暂缺' : before) +
      '、眼下' + (now == null ? '暂缺' : now);
  };
  var parts = [
    cmp('一天营收', _ch383bMoney(e.dailyRevBefore),
      row && row.dailyRev != null ? _ch383bMoney(row.dailyRev) : null),
    cmp('单量', e.ordersBefore + ' 单',
      row && row.orders != null ? row.orders + ' 单' : null),
    cmp('客单价', _ch383bMoney(e.ticketBefore),
      row && row.ticket != null ? _ch383bMoney(row.ticket) : null),
    cmp('贴店竞品', e.rivalCountBefore == null ? null : e.rivalCountBefore + ' 家',
      row && row.rivals ? row.rivals.count + ' 家' : null),
    cmp('在办活动', e.activityCountBefore == null ? null : e.activityCountBefore + ' 件',
      row && row.activities ? row.activities.count + ' 件' : null),
    cmp('毛利率', e.grossPctBefore == null ? null : e.grossPctBefore + '%',
      row && row.grossPct != null ? row.grossPct + '%' : null),
  ].filter(Boolean);
  var text = _ch383bDate(e.day) + '给' + e.storeName + e.kindName +
    '（单号 ' + e.docNo + '），花了' +
    _ch383bMoney(e.totalYuan) + '；' + parts.join('；') +
    (today >= dueDay
      ? '。已经满一个月，变化只对照，不都算到这一笔头上。'
      : '。还没满一个月，' + _ch383bDate(dueDay) + '再回看，变化只对照。');
  return {
    docNo: e.docNo, kind: e.kind, kindName: e.kindName,
    storeId: e.storeId, storeName: e.storeName,
    dailyRevBefore: e.dailyRevBefore,
    dailyRevNow: row ? row.dailyRev : null,
    ordersBefore: e.ordersBefore, ordersNow: row ? row.orders : null,
    ticketBefore: e.ticketBefore, ticketNow: row ? row.ticket : null,
    rivalCountBefore: e.rivalCountBefore,
    rivalCountNow: row && row.rivals ? row.rivals.count : null,
    activityCountBefore: e.activityCountBefore,
    activityCountNow: row && row.activities ? row.activities.count : null,
    grossPctBefore: e.grossPctBefore,
    grossPctNow: row ? row.grossPct : null,
    totalYuan: e.totalYuan, day: e.day, dateTxt: _ch383bDate(e.day),
    dueTxt: _ch383bDate(dueDay), due: today >= dueDay,
    text: text,
  };
}
function _ch383bReview(st, rowById, today) {
  var P = _ch383bParams;
  var history = st ? st.entries.map(function (e) {
    return _ch383bEntryView(e, rowById, today);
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
      _ch383bMoney(recent.totalYuan) + '；再往前一个月办过' +
      earlier.count + '回，共花' + _ch383bMoney(earlier.totalYuan) +
      '。每回办时营收、单量、客单、竞品、活动、毛利率多少，眼下各是多少，都在下面对照。'
    : '近一个月还没亲手给哪家店街口迎客守热闹或商圈联动抢客流' +
      (earlier.count
        ? '；再往前一个月办过' + earlier.count + '回，共花' +
          _ch383bMoney(earlier.totalYuan) + '。'
        : '；哪家店门口最热闹、哪家被竞品分得最狠，就亲手办一回，一个月后回看。');
  return { recent: recent, earlier: earlier, text: text, history: history };
}

/* ---------- 只读现状 ---------- */
function chain383bView(selId) {
  var P = _ch383bParams;
  var today = _ch383bDay();
  var cash = _ch383bCash();
  var st = _ch383bPeek();
  var list = _ch383bStoreList();
  var group = {
    cashYuan: cash,
    storesKnown: !!list,
    storeCount: list ? list.length : 0,
    openCount: 0, dailyRevYuan: 0, orders: 0,
    cityStoreCount: 0, cityDailyRevYuan: 0,
  };
  var rows = (list || []).map(function (s) {
    return _ch383bRow(s, today, group);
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
      ? _ch383bRound1(r.dailyRev / cash * 100) : null;
  });
  var rowById = Object.create(null);
  rows.forEach(function (r) {
    rowById[r.id] = r;
    var rec = st && st.stores ? st.stores[r.id] : null;
    r.helpCount = rec ? rec.count : 0;
    r.lastDay = rec ? rec.lastDay : 0;
    r.lastTxt = r.lastDay ? _ch383bDate(r.lastDay) : '';
    r.nextDay = r.lastDay ? r.lastDay + P.coolDays : 0;
    r.nextTxt = r.nextDay > today ? _ch383bDate(r.nextDay) : '';
  });
  rows.sort(function (a, b) {
    if (a.open !== b.open) return a.open ? -1 : 1;
    return (b.orders || 0) - (a.orders || 0) ||
      (b.dailyRev || 0) - (a.dailyRev || 0);
  });
  var want = selId != null && selId !== '' ? String(selId) : _ch383bSelId;
  var sel = want ? rowById[want] || null : null;
  if (!sel) sel = rows.filter(function (r) { return r.open; })[0] ||
    rows[0] || null;
  if (sel && sel.city) {
    rows.forEach(function (r) {
      if (r.open && r.city === sel.city) {
        group.cityStoreCount++;
        if (r.dailyRev != null) group.cityDailyRevYuan += r.dailyRev;
      }
    });
  }
  var missing = [];
  if (!list) {
    missing.push('门店名单的账暂缺，哪家店门口热闹先看不了，不编店名。');
  }
  if (cash == null) {
    missing.push('公司现金的账还没对上，干预要花多少、够不够付先看不了。');
  }
  if (sel && sel.missing.length) {
    missing.push(sel.name + '的' + sel.missing.join('、') +
      '暂缺，读到多少摆多少，不拿估算数充数。');
  }
  var review = _ch383bReview(st, rowById, today);
  var text;
  if (!rows.length) {
    text = '门店名单还没对上，商圈热闹这串先看不了，不编人流、不编营收。';
  } else {
    text = '营业店 ' + group.openCount + ' 家' +
      (group.dailyRevYuan > 0
        ? '，一天营收加起来约 ' + _ch383bMoney(group.dailyRevYuan) +
          '、' + group.orders.toLocaleString('zh-CN') + ' 单'
        : '，一天营收暂缺') +
      '。眼下看的是' + sel.name +
      (sel.flow ? '，门口' + (sel.flow.topPeriodName || '热闹时段') + '最挤'
        : '，周边人流暂缺') +
      (sel.rivals ? '，贴店竞品 ' + sel.rivals.count + ' 家' : '') +
      (sel.activities && sel.activities.count > 0
        ? '，有 ' + sel.activities.count + ' 件活动在招客' : '') +
      (sel.dailyRev != null
        ? '，' + sel.tradeSrc + '营收 ' + _ch383bMoney(sel.dailyRev) +
          '、客单约 ' + _ch383bMoney(sel.ticket) : '，一天营收暂缺') +
      '。' + (cash == null ? '' : '公司现金眼下 ' + _ch383bMoney(cash) + '。');
  }
  return {
    known: rows.length > 0, day: today, dateTxt: _ch383bDate(today),
    cashYuan: cash, group: group,
    rows: rows.slice(0, P.topRows), allRows: rows,
    selId: sel ? sel.id : '', sel: sel,
    chain: sel ? _ch383bChain(sel, group) : [],
    steps: sel ? {
      street: _ch383bStep(sel, 'street', today, cash),
      joint: _ch383bStep(sel, 'joint', today, cash),
    } : null,
    history: review.history, review: review,
    missing: missing, text: text,
  };
}

/* ---------- 大额核对（与其它部门同一道门） ---------- */
function _ch383bGate(fee, opts, what) {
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
      _ch383bMoney(fee) + '，没确认之前一分钱不动。',
  };
}
function _ch383bGateRollback(opts) {
  try {
    if (typeof governanceMajorGateRollback === 'function') {
      governanceMajorGateRollback(opts);
    }
  } catch (e) {}
}
function _ch383bGateCommit(opts) {
  try {
    if (typeof governanceMajorGateCommit === 'function') {
      governanceMajorGateCommit(opts);
    }
  } catch (e) {}
}
/* 公司现金一处出口：街口迎客与商圈联动的办事费只从这
 * 里走，misc 科目、挂这家店编号。付不出去整笔不动。 */
function _ch383bPayCompany(total, why, storeId) {
  try {
    return !!(typeof GAME !== 'undefined' && GAME.mut && GAME.mut.money &&
      typeof GAME.mut.money.spend === 'function' &&
      GAME.mut.money.spend(total, why,
        { acct: 'misc', bizRef: { type: 'chain383b', id: storeId },
          memo: why }));
  } catch (e) { return false; }
}
/* 快照界与清洗同口径（v3.85 深查）：毛利率越界记暂缺。 */
function _ch383bSnapGross(v) {
  return (typeof v === 'number' && isFinite(v) && v > -1000 && v <= 100)
    ? v : null;
}
/* 付了钱记录却没留住时的退回出口（v3.85 深查）：照原
 * 金额退回公司现金、摘要写清退回与单号，不冒充干预
 * 凭证；退不回去就明说，不装没事。 */
function _ch383bRefundCompany(total, docNo, bizId) {
  try {
    var why = '办事费退回（单号 ' + docNo + '）';
    return !!(typeof GAME !== 'undefined' && GAME.mut && GAME.mut.money &&
      typeof GAME.mut.money.earn === 'function' &&
      GAME.mut.money.earn(total, why,
        { acct: 'misc', bizRef: { type: 'chain383b', id: bizId },
          memo: why }));
  } catch (e) { return false; }
}
/* 付钱后验记录存活：照白名单再收一遍后这张单还在，
 * 才算真办成；不在就是快照越界被清洗丢掉，须退钱。 */
function _ch383bRecordAlive(docNo) {
  var st = _ch383bPeek();
  return !!(st && Array.isArray(st.entries) &&
    st.entries.some(function (e) { return e.docNo === docNo; }));
}

/* ---------- 亲手干预：街口迎客守热闹 / 商圈联动抢客流（两步确认） ---------- */
function chain383bHelp(storeId, kindName, confirmed, opts) {
  opts = (opts && typeof opts === 'object' && !Array.isArray(opts)) ? opts : {};
  var kind = _ch383bKindId(kindName);
  if (!kind) {
    return _ch383bReject('kind',
      '没认出办哪一件，先选街口迎客守热闹还是商圈联动抢客流再办，钱一分没动。');
  }
  var view0 = chain383bView(storeId);
  var row0 = view0.sel;
  if (!row0 || String(row0.id) !== String(storeId)) {
    return _ch383bReject('store',
      '没认出这是哪家店，先选一家再办，钱一分没动。');
  }
  var today = _ch383bDay();
  var view = view0;
  var row = row0;
  var step = view.steps ? view.steps[kind] : null;
  if (!step || !step.can) {
    return _ch383bReject('help',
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
    _ch383bConfirm = confirmKey421;
    _ch383bSelId = row.id;
    return _ch383bReject('confirm',
      '真要给' + row.name + step.kindName + '吗？这家店' +
      (row.flow ? '门口' + (row.flow.topPeriodName || '热闹时段') + '最挤，' : '') +
      (row.rivals ? '贴店竞品 ' + row.rivals.count + ' 家，' : '') +
      row.tradeSrc + '营收 ' + _ch383bMoney(row.dailyRev) + '、' +
      row.orders.toLocaleString('zh-CN') + ' 单、客单约 ' +
      _ch383bMoney(row.ticket) +
      (row.grossPct != null ? '，毛利率 ' + row.grossPct + '%' : '') +
      '。' + (kind === 'street'
        ? '店长' + (row.mgr || '') + '带人在街口迎客、试吃牌与等位招呼摆到热闹时段，办事底钱 '
        : '区域牵头跟商圈里的商家联动招客、把逛街那拨人往店里引，办事底钱 ') +
      _ch383bMoney(step.baseYuan) + '、跑动花费 ' +
      _ch383bMoney(step.subYuan) + '，一共 ' +
      _ch383bMoney(step.totalYuan) +
      '，钱从公司现金出。这一笔只记你亲手办过这件事和当时营收单量，' +
      '不改人流、不改竞品、不改活动、不另加一截来客，' +
      '招客仍走人流与活动原来那两条路，同一笔钱不算两遍。' +
      '一个月后回看当时与眼下对照。想好了再确认，什么都还没变。',
      { needConfirm: true, storeId: row.id, kind: kind,
        dailyRev: row.dailyRev, orders: row.orders, ticket: row.ticket,
        totalYuan: step.totalYuan });
  }
  if (_ch383bConfirm.indexOf(kind + ':' +
        (row.id != null ? row.id : row.dishId) + ':') === 0 &&
      _ch383bConfirm !== confirmKey421) {
    var askedYuan421 = +String(_ch383bConfirm).split(':')[2];
    _ch383bConfirm = confirmKey421;
    _ch383bSelId = row.id != null ? row.id : row.dishId;
    return _ch383bReject('confirm',
      '这一回和刚才问你时对不上了：刚才一共 ' +
      _ch383bMoney(isFinite(askedYuan421) ? askedYuan421 : 0) +
      '，眼下一共 ' + _ch383bMoney(step.totalYuan) +
      '，日子或眼下的样子也可能变了，钱一分没动。照眼下再确认一遍，确认了才办。',
      { needConfirm: true, kind: kind,
        askedYuan: isFinite(askedYuan421) ? askedYuan421 : null,
        totalYuan: step.totalYuan });
  }
  var gateOpts = {
    confirm: true, founderConfirmed: opts.founderConfirmed === true,
  };
  var gate = _ch383bGate(step.totalYuan, gateOpts, '这一回干预');
  if (gate) { _ch383bMsg = gate.msg; return gate; }
  /* 确认了才落键；办不成把新格收走，整笔零副作用 */
  var hadKey = _ch383bHasState();
  var st = _ch383bEnsure();
  var undoKey = function () {
    if (!hadKey) {
      try { delete GAME.state.cross.chain383b; } catch (e) {}
    }
  };
  if (!st) {
    _ch383bGateRollback(gateOpts);
    return _ch383bReject('state', '眼下记不下这一笔，过会儿再试，钱一分没动。');
  }
  /* 动手前再对一遍营收单量，对不上整笔不动 */
  var fresh = chain383bView(row.id);
  var freshRow = fresh.sel;
  var freshStep = fresh.steps ? fresh.steps[kind] : null;
  if (!freshRow || String(freshRow.id) !== String(row.id) ||
      !freshStep || !freshStep.can ||
      JSON.stringify(freshRow) !== JSON.stringify(row) ||
      fresh.cashYuan !== view.cashYuan ||
      freshRow.dailyRev !== row.dailyRev ||
      freshRow.orders !== row.orders ||
      freshStep.totalYuan !== step.totalYuan) {
    undoKey();
    _ch383bGateRollback(gateOpts);
    return _ch383bReject('help',
      row.name + '眼下的账和刚才对不上，先不办，钱一分没动。',
      { storeId: row.id, kind: kind });
  }
  row = freshRow;
  step = freshStep;
  st = _ch383bPeek() || st;
  var seq = _ch383bNextSeq(st);
  var docNo = 'DQ-' + _ch383bYmd(today) + '-' + String(seq).padStart(3, '0');
  var basis = row.name + row.tradeSrc + '营收 ' +
    _ch383bMoney(row.dailyRev) + '、' +
    row.orders.toLocaleString('zh-CN') + ' 单、客单约 ' +
    _ch383bMoney(row.ticket) +
    (row.rivals ? '，贴店竞品 ' + row.rivals.count + ' 家' : '') +
    '；亲手' + step.kindName + '，底钱 ' +
    _ch383bMoney(step.baseYuan) + '、跑动花费 ' +
    _ch383bMoney(step.subYuan) +
    '，钱从公司现金出，不改人流竞品活动、不另加来客，招客仍走原来那两条路。';
  var why = step.kindName + ' ' + row.name +
    ' 一天营收 ' + _ch383bMoney(row.dailyRev) +
    '（单号 ' + docNo + '）';
  if (!_ch383bPayCompany(step.totalYuan, why, row.rawId)) {
    undoKey();
    _ch383bGateRollback(gateOpts);
    return _ch383bReject('settle',
      '这一回的钱没能付出去，干预没办成，钱一分没动，稍后再试。',
      { storeId: row.id, kind: kind });
  }
  st.seq = Math.max(Math.min(st.seq || 0, 999999999), seq);
  st.entries.unshift({
    id: 'chain383b-' + seq, docNo: docNo, kind: kind,
    kindName: step.kindName,
    storeId: row.id, storeName: row.name,
    dailyRevBefore: row.dailyRev, ordersBefore: row.orders,
    ticketBefore: row.ticket,
    rivalCountBefore: row.rivals ? row.rivals.count : null,
    activityCountBefore: row.activities ? row.activities.count : null,
    grossPctBefore: _ch383bSnapGross(row.grossPct),
    baseYuan: step.baseYuan, subYuan: step.subYuan,
    totalYuan: step.totalYuan,
    day: today, basis: basis, seqNo: seq, verified: true,
  });
  _ch383bPeek(); /* 照白名单再收一遍，次数与日子现算 */
  if (!_ch383bRecordAlive(docNo)) {
    var refunded = _ch383bRefundCompany(step.totalYuan, docNo, row.rawId);
    _ch383bGateRollback(gateOpts);
    undoKey();
    _ch383bConfirm = '';
    return _ch383bReject('settle',
      refunded
        ? '这一回的账没能记稳，办事费已退回公司现金，先不办，稍后再试。'
        : '这一回的账没能记稳，办事费退回也失败了，先别重复办，核对公司现金流水（单号 ' + docNo + '）再说。',
      { storeId: row.id, kind: kind });
  }
  _ch383bGateCommit(gateOpts);
  _ch383bConfirm = '';
  _ch383bSelId = row.id;
  try {
    if (typeof feedAdd === 'function') {
      feedAdd('运营管理中心',
        row.mgr ? row.name + '店长' + row.mgr : row.name,
        '亲手给' + row.name + step.kindName + '，花了 ' +
        _ch383bMoney(step.totalYuan) + '（单号 ' + docNo +
        '）；当时一天营收 ' + _ch383bMoney(row.dailyRev) +
        '，一个月后回看对照。',
        '经营');
    }
  } catch (e) {}
  _ch383bMsg = '✓ ' + _ch383bDate(today) + '，给' + row.name +
    step.kindName + '（单号 ' + docNo + '），花了 ' +
    _ch383bMoney(step.totalYuan) + '（底钱 ' +
    _ch383bMoney(step.baseYuan) + '、跑动花费 ' +
    _ch383bMoney(step.subYuan) + '）；当时一天营收 ' +
    _ch383bMoney(row.dailyRev) + '，' +
    _ch383bDate(today + _ch383bParams.coolDays) +
    '回看当时与眼下对照。同一家店隔三十天再办下一回。';
  return {
    ok: true, docNo: docNo, kind: kind, kindName: step.kindName,
    storeId: row.id, storeName: row.name,
    dailyRevBefore: row.dailyRev, ordersBefore: row.orders,
    ticketBefore: row.ticket,
    rivalCountBefore: row.rivals ? row.rivals.count : null,
    activityCountBefore: row.activities ? row.activities.count : null,
    grossPctBefore: _ch383bSnapGross(row.grossPct),
    baseYuan: step.baseYuan, subYuan: step.subYuan,
    totalYuan: step.totalYuan,
    dateTxt: _ch383bDate(today), basis: basis, msg: _ch383bMsg,
  };
}
/* 统一动作入口：卡片按钮与别处调用都走这里 */
function chain383bAct(act, arg, confirmed) {
  var kind = _ch383bKindId(act);
  if (kind) {
    var storeId = arg && typeof arg === 'object' ? arg.storeId : arg;
    return chain383bHelp(storeId, kind, confirmed === true,
      { founderConfirmed: confirmed === true });
  }
  return { ok: false, reason: 'act', msg: '这件事先不做，商圈热闹这串慢慢看。' };
}

/* ---------- 卡片：商圈热闹怎么传到账上（只看不落键） ---------- */
function _ch383bBtnStyle(disabled, active) {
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
function _ch383bHeadStyle() {
  return 'margin-top:10px;font-weight:700;color:#E8C87E;overflow-wrap:anywhere';
}
function _ch383bSubStyle() {
  return 'opacity:.82;font-size:12px;color:#D8E2DC;overflow-wrap:anywhere';
}
function _ch383bRowHtml(label, amountTxt, note) {
  return '<div style="box-sizing:border-box;display:flex;flex-wrap:wrap;' +
    'justify-content:space-between;gap:4px 12px;min-width:0;' +
    'padding:4px 0;border-top:1px solid rgba(216,178,106,.28)">' +
    '<span style="flex:1 1 160px;min-width:0;overflow-wrap:anywhere">' +
    _ch383bEsc(label) +
    (note ? ' <span style="' + _ch383bSubStyle() + '">' +
      _ch383bEsc(note) + '</span>' : '') +
    '</span><span style="flex:0 1 auto;min-width:0;text-align:right;' +
    'font-weight:700;overflow-wrap:anywhere;color:#E8C87E">' +
    _ch383bEsc(amountTxt) + '</span></div>';
}
function chain383bCardHTML() {
  var view = chain383bView();
  var html = '<div class="chain383b-card" style="' +
    'box-sizing:border-box;min-width:0;overflow-wrap:anywhere;' +
    'background:linear-gradient(165deg,rgba(20,36,44,.92),' +
    'rgba(24,42,50,.88) 58%,rgba(18,32,40,.92));' +
    'backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);' +
    'border:1px solid rgba(216,178,106,.45);' +
    'border-left:4px solid #C99A3C;border-radius:16px;' +
    'padding:12px;color:#F3EAD8">';
  html += '<div style="' + _ch383bSubStyle() + '">' +
    '区域与各店店长把商圈热闹这串摆开看：周边人流热不热闹、' +
    '竞品分走多少、活动引来多少、几成进店、订单客单多少、' +
    '营收毛利剩多少、现金眼下多少；哪家店门口最热闹，' +
    '就亲手街口迎客守热闹、或商圈联动抢客流。' +
    '</div>';
  if (_ch383bMsg) {
    html += '<div role="status" style="margin:6px 0;overflow-wrap:anywhere">' +
      _ch383bEsc(_ch383bMsg) + '</div>';
  }
  html += '<div style="margin:6px 0;overflow-wrap:anywhere">' +
    _ch383bEsc(view.text) + '</div>';
  html += '<div style="' + _ch383bHeadStyle() + '">▲ 哪家店客流最旺</div>';
  if (!view.rows.length) {
    html += '<div style="' + _ch383bSubStyle() + ';padding:2px 0">' +
      '门店名单暂缺，排行先空着，不编哪家店门口最热闹。</div>';
  }
  /* 排行先摆前几家店，其余说清还有多少、点开都能选
   * （v3.85 深查：此前排在后面的一家都选不着）。 */
  var rowsShown = (_ch383bShowAll && view.allRows) ? view.allRows : view.rows;
  if (view.allRows && view.allRows.length > view.rows.length) {
    html += '<div style="' + _ch383bSubStyle() + ';padding:2px 0">' +
      (_ch383bShowAll
        ? '一共 ' + view.allRows.length + ' 家店，全摆出来了。'
        : '先摆前 ' + view.rows.length + ' 家店，还有 ' +
          (view.allRows.length - view.rows.length) +
          ' 家店没摆出来。') + '</div>';
    html += '<button type="button" data-ch383b-act="more" style="' +
      _ch383bBtnStyle(false, _ch383bShowAll) + '">' +
      (_ch383bShowAll ? '收起，只看前 ' + view.rows.length + ' 家店'
        : '展开全部 ' + view.allRows.length + ' 家店，挨个都能选') +
      '</button>';
  }
  rowsShown.forEach(function (r) {
    var active = r.id === view.selId;
    html += '<div style="box-sizing:border-box;min-width:0;padding:5px 0;' +
      'border-top:1px solid rgba(216,178,106,.28)">';
    html += _ch383bRowHtml(
      (r.open ? '● ' : '■ ') + r.name,
      r.dailyRev == null ? '营收暂缺'
        : r.tradeSrc + '营收 ' + _ch383bMoney(r.dailyRev),
      [[[r.city, r.zone].filter(Boolean).join(' · '),
        r.flow ? '门口' + (r.flow.topPeriodName || '热闹时段') + '最挤' : '',
        r.rivals ? '贴店竞品 ' + r.rivals.count + ' 家' : '',
        r.activities && r.activities.count > 0
          ? '活动 ' + r.activities.count + ' 件在招客' : '',
        r.orders != null ? r.orders.toLocaleString('zh-CN') + ' 单' : '',
        r.ticket != null ? '客单约 ' + _ch383bMoney(r.ticket) : '',
        r.open ? '' : r.status].filter(Boolean).join('，'),
       r.lastDay ? '上回' + r.lastTxt + '办过' +
         (r.nextTxt ? '，' + r.nextTxt + '之后再办' : '') : '',
      ].filter(Boolean).join('；'));
    html += '<button type="button" data-ch383b-act="sel|' +
      _ch383bEsc(encodeURIComponent(r.id)) +
      '" aria-pressed="' + (active ? 'true' : 'false') + '" style="' +
      _ch383bBtnStyle(false, active) + '">' +
      (active ? '● 正在看这家' : '◆ 看这家') + ' · ' +
      _ch383bEsc(r.name) + '</button>';
    html += '</div>';
  });
  /* 选中门店的完整链条 */
  if (view.sel) {
    html += '<div style="' + _ch383bHeadStyle() + '">☰ ' +
      _ch383bEsc(view.sel.name) + '这一串</div>';
    view.chain.forEach(function (s) {
      html += _ch383bRowHtml(s.label, s.value, '');
      html += '<div style="' + _ch383bSubStyle() + ';padding:2px 0">' +
        _ch383bEsc(s.text) + '</div>';
    });
  }
  view.missing.forEach(function (m) {
    html += '<div style="' + _ch383bSubStyle() + ';padding:2px 0">' +
      _ch383bEsc(m) + '</div>';
  });
  /* 亲手干预 */
  if (view.sel && view.steps) {
    var sel = view.sel;
    html += '<div style="' + _ch383bHeadStyle() + '">¥ 亲手干预 · ' +
      _ch383bEsc(sel.name) + '</div>';
    html += '<div style="margin:4px 0;overflow-wrap:anywhere">' +
      '钱从公司现金出、记在这家店名下；这一笔只记干预本身与当时营收单量，' +
      '不改人流、不改竞品、不改活动、不另加一截来客，' +
      '招客仍走人流与活动原来那两条路，一个月后回看当时与眼下对照。' +
      '</div>';
    _ch383bKinds.forEach(function (kind) {
      var step = view.steps[kind];
      var confirming = _ch383bConfirm.indexOf(kind + ':' + sel.id + ':') === 0;
      html += '<div style="display:flex;flex-wrap:wrap;min-width:0">';
      if (confirming) {
        html += '<span style="flex:1 1 220px;min-width:0;margin:4px 0;' +
          'overflow-wrap:anywhere">真要给' + _ch383bEsc(sel.name) +
          step.kindName + '吗？一共 ' + _ch383bMoney(step.totalYuan) +
          '，钱从公司现金出。</span>';
        html += '<button type="button" data-ch383b-act="yes|' + kind + '|' +
          _ch383bEsc(encodeURIComponent(sel.id)) + '" style="' +
          _ch383bBtnStyle(false, true) + '">¥ 就这样办</button>';
        html += '<button type="button" data-ch383b-act="no" style="' +
          _ch383bBtnStyle(false, false) + '">✦ 再想想</button>';
      } else {
        html += '<button type="button" data-ch383b-act="ask|' + kind + '|' +
          _ch383bEsc(encodeURIComponent(sel.id)) + '"' +
          (step.can ? '' : ' disabled') + ' style="' +
          _ch383bBtnStyle(!step.can, false) + '">¥ ' + step.kindName +
          ' · ' + _ch383bMoney(step.totalYuan) + '</button>';
      }
      html += '</div>';
      html += '<div style="' + _ch383bSubStyle() + ';padding:2px 0">' +
        step.kindName + '，底钱 ' +
        _ch383bMoney(step.baseYuan) + '、跑动花费 ' +
        _ch383bMoney(step.subYuan) + '；' +
        _ch383bEsc(step.why) + '。</div>';
    });
  }
  /* 一个月回看 */
  html += '<div style="' + _ch383bHeadStyle() + '">☰ 一个月回看</div>';
  html += '<div style="margin:4px 0;overflow-wrap:anywhere">' +
    _ch383bEsc(view.review.text) + '</div>';
  if (view.history.length > 6) {
    html += '<div style="' + _ch383bSubStyle() + ';padding:2px 0">' +
      '流水一共 ' + view.history.length + ' 笔，先摆最近 6 笔，还有 ' +
      (view.history.length - 6) + ' 笔更早的没摆出来。</div>';
  }
  view.history.slice(0, 6).forEach(function (e) {
    html += '<div style="' + _ch383bSubStyle() + ';padding:2px 0">' +
      _ch383bEsc(e.text) + '</div>';
  });
  html += '</div>';
  return html;
}
function chain383bBind(root, rerender) {
  if (!root || !root.querySelectorAll) return;
  var done = function (m) {
    _ch383bMsg = m || '';
    if (typeof rerender === 'function') rerender();
    else if (root) { root.innerHTML = chain383bCardHTML(); chain383bBind(root); }
  };
  root.querySelectorAll('[data-ch383b-act]').forEach(function (b) {
    if (b._ch383bBound) return; /* 同一按钮绑两次会点一次办两遍 */
    b._ch383bBound = true;
    b.addEventListener('click', function () {
      var act = String(b.getAttribute('data-ch383b-act') || '');
      var parts = act.split('|');
      var r = null;
      var decode = function (v) {
        try { return decodeURIComponent(v || ''); } catch (e) { return v || ''; }
      };
      if (act === 'more') {
        _ch383bShowAll = !_ch383bShowAll;
        done('');
        return;
      } else if (parts[0] === 'sel') {
        _ch383bSelId = decode(parts[1]);
        _ch383bConfirm = '';
        done('');
        return;
      } else if (parts[0] === 'ask') {
        r = chain383bHelp(decode(parts[2]), parts[1]);
        if (!r || !r.needConfirm) _ch383bConfirm = '';
      } else if (parts[0] === 'yes') {
        r = chain383bHelp(decode(parts[2]), parts[1], true,
          { founderConfirmed: true });
        _ch383bConfirm = '';
      } else if (act === 'no') {
        _ch383bConfirm = '';
        done('先不办，钱还留在公司现金里，门口热闹照平日传。');
        return;
      }
      done(r && r.msg);
    });
  });
}
/* 总部总览挂载：整张卡摆到眼前，办完事重画。 */
function chain383bMount(el, rerender) {
  if (!el || typeof document === 'undefined' || !document.createElement) return false;
  var card = document.createElement('div');
  card.className = 'miniCard glass';
  card.style.marginBottom = '12px';
  card.innerHTML = '<h4>商圈热闹怎么传到账上</h4><div id="chain383bCardBox"></div>';
  el.appendChild(card);
  var box = card.querySelector ? card.querySelector('#chain383bCardBox') : null;
  if (!box) return false;
  var draw = function () {
    box.innerHTML = chain383bCardHTML();
    chain383bBind(box, typeof rerender === 'function' ? rerender : draw);
  };
  draw();
  return true;
}
/* ================= 商圈热闹怎么传到账上结束 v3.83 ================= */
