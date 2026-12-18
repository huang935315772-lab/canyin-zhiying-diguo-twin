/* ================= 团餐大单怎么传到账上（sandbox/chain387b.js）v3.87 =================
 * 跨系统完整链新一条：把一单企业团餐/包场大单一路
 * 摆到账上——哪家企业客户订的、几桌多少人、人均多
 * 少、合同额多少、哪天办，后厨那天要多出多少份菜、
 * 占了大厅几成座位、堂食散客被挤掉多少，食材批量
 * 备货要花多少钱、备多了损耗备少了缺菜，定金入了
 * 多少、尾款多少哪天回、账期压着多少现金，这单毛
 * 利多少、现金眼下多少，企业客户、店长后厨、供应
 * 商、总部财务谁和谁连着，后厨加开备餐台与企业客
 * 户专人跟单两头机会成本摆清，一张卡看清；老板亲
 * 手选一件办，钱真从公司现金出、留单号凭证；一个
 * 月后回看当时与眼下对照。大单看着是一笔大进账，
 * 传到账上先动的是后厨与座位：那天灶台全开、散客
 * 让座，食材提前批量备下，尾款却要等办完才回，毛
 * 利好看不等于现金到手。
 *   ① 链条只读现账：大单只窥视宴会团餐那本账原格
 *      （客户、店名、桌数人数、人均、合同额、定金
 *      尾款、食材钱、加班人工、举办日子、办没办、
 *      尾款食材人工结没结）；门店只窥视门店原格
 *      （座位数、店况、一天营收、健康分）算占座几
 *      成；旧团餐包场只窥视它在订的那一格，同一家
 *      店另有一单包场就明说。绝不调会补种子、会清
 *      洗的入口（宴会团餐那本账的入口一调就补齐清
 *      洗、还会懒结算），账还没摆上桌就明说暂缺，
 *      不拿零冒充、不替别家的账落键。座位数没登记
 *      就明说占座几成暂缺，不拿寻常座位数冒充；这
 *      一单食材批量采购的到手价没单列到单上，明说
 *      暂缺，只认账上记着的食材钱；团餐应收还没单
 *      列账，尾款只认这一单上记着的尾款与结没结，
 *      不另编应收账龄。毛利只照合同额减食材钱减加
 *      班人工摆数，不折成现金再加进公司现金。
 *   ② 亲手干预两件，选一件办：后厨加开备餐台（举
 *      办日临时加开备餐台、请帮厨把团餐菜与堂食菜
 *      分开出，散客那桌不跟着等，办事底钱加照合同
 *      额算的跑动花费，封顶），或企业客户专人跟单
 *      （专人对接企业行政部，人数菜单提前核准、尾
 *      款账期盯紧，底钱加照合同额算的花费，封
 *      顶）。先问一句、确认了才真办。钱只从公司现
 *      金一处出（misc 科目、挂这家门店编号），单号
 *      凭证留一笔。这一笔只记干预本身与办时快照：
 *      当时合同额、人数、食材钱、尾款、占座几成、
 *      举办日子，往后回看与眼下对照。不改合同额与
 *      桌数、不改定金尾款（回款仍走宴会团餐原来那
 *      条路，同一笔钱不在两处算）、不替企业客户缴
 *      尾款、不保证散客一定不流失、尾款一定按时
 *      回，没被选中的大单与门店一分一毫不动。这与
 *      接单婉拒分工：接不接单在宴会团餐那页定，这
 *      一件是老板亲手盯已接大单传到账上这一截、只
 *      记账回看，不叠加成效。
 *   ③ 防重复花钱：同一家门店隔三十天再办下一回
 *      （两件合算冷却，换一单大单也算同一家店）。
 *      这单已经办完或取消、举办日子已过、门店没在
 *      营业、合同额暂缺、现金不够，整笔不动并明说
 *      为什么。大额另过既有重大事项核对，没确认之
 *      前一分钱不动。
 *   ④ 一个月回看只读现账：每笔记录办时各环读数对眼
 *      下同一单各环读数（这单办完取消或账上找不着
 *      了就明说眼下暂缺），满没满一个月、哪天回看
 *      摆明；近一个月与再往前一个月办过几回、共花
 *      多少对照。只看变化、不把变化都算到这一笔头
 *      上。不另记一份账。
 * 状态挂 GAME.state.cross.chain387b（随全量克隆进存
 * 档，格式仍为 1），懒种子：只看卡、看链条、选单都
 * 不落键，第一次真确认干预才落键；旧档没有这一格照
 * 常打开，开局零变化。读档清洗只认白名单字段：记录
 * 须种类对、门店与大单编号样子对、合同额样子对、人
 * 数与食材钱与尾款与占座与举办日子样子对、办事花费
 * 照规矩重算对平、单号样子对且单号里的日子与记录日
 * 子对得上、日子不在往后，重复单号只留一笔；先按日
 * 子新旧排好再留最近六十笔，公司流水里对得上凭证的
 * 先留，假记录挤不掉真记录；同一家店挨得比三十天还
 * 近的后到记录不留；每家店上回日子与次数一律由留下
 * 的记录现算，单独塞进来的假日子不算数、堵不了真干
 * 预。文案只写游戏世界里的事，日期一律年月日，按钮
 * 不小于 44px、带字带形，深玻璃面板浮在城市之上；
 * 行与按钮都能折行、不写死不换行，窄处也不重叠不裁
 * 切。
 * 集成（集成组）：
 *   - 拼版清单加本文件一块，并同步 twin 仓库 sandbox/
 *     镜像再拼版；排在 chain386b.js 之后（宴会团餐账
 *     与门店名单都守卫读取，未拼入也不报错：读不到明
 *     说暂缺）；区块头尾标记见文件首尾两行；加块时同
 *     步把前一区块的 end 改成本文件区块头，本文件区
 *     块 end 写后一区块头；
 *   - 挂载：总部总览或运营页加独立容器 chain387bBox，
 *     再 chain387bMount(容器) 一行（第二个参数可给整
 *     页重画回调，不给则卡内自重画）；或
 *     chain387bCardHTML() 摆卡 + chain387bBind(root,
 *     rerender) 绑按钮；
 *   - 读档后调 chain387bRestore(存档里的
 *     cross.chain387b，旧档传 undefined 清残留），与
 *     chain386bRestore 同处调用，save.js 照同法加一
 *     行 chain387b（函数不在场时走 _saveForceSubkey
 *     兜底）。只读看现状调 chain387bView()（可传大单
 *     id 选一单）。动作入口：chain387bHelp(大单id,
 *     'prep'|'follow') 先问一句、chain387bHelp(大单
 *     id, 种类, true) 确认真办，或统一走
 *     chain387bAct('prep'|'follow', 大单id, confirmed)。
 * 函数名查重：chain387b / _ch387b 前缀在 sandbox 内无
 * 重名（2026-12-18 grep 核过，node_modules 除外）。 */
var _ch387bParams = {
  coolDays: 30,           /* 同一家门店隔这么久再办下一回 */
  windowDays: 30,         /* 回看对照：近一个月对再往前一个月 */
  entryCap: 60,           /* 干预记录留最近这么多笔 */
  prep: { baseYuan: 1500, revPct: 0.02, capYuan: 6000 },
  follow: { baseYuan: 1200, revPct: 0.015, capYuan: 5000 },
  topRows: 8,             /* 卡上摆最近要办的这么多单 */
};
var _ch387bKinds = ['prep', 'follow'];
var _ch387bKindNames = { prep: '后厨加开备餐台', follow: '企业客户专人跟单' };
var _ch387bOrderKinds = { company: '公司团餐', wedding: '婚宴', birthday: '生日宴' };
var _ch387bSelId = '';    /* 卡上点选的大单，只存页面变量 */
var _ch387bMsg = '';
var _ch387bConfirm = '';  /* 先问一句时记下种类与大单，只记在眼前 */
var _ch387bShowAll = false; /* 名单展开全部大单，只存页面变量 */

/* ---------- 小工具 ---------- */
function _ch387bEsc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
  });
}
function _ch387bNum(v, lo, hi, dft) {
  var n = +v;
  if (!isFinite(n)) return dft;
  return Math.max(lo, Math.min(hi, n));
}
function _ch387bRound1(n) { return Math.round((+n || 0) * 10) / 10; }
function _ch387bDay() {
  try {
    var d = +GAME.state.time.day;
    if (isFinite(d) && d >= 1 && d <= 100000) return Math.floor(d);
  } catch (e) {}
  try { return (typeof gDay !== 'undefined' && isFinite(+gDay)) ? Math.floor(+gDay) : 214; }
  catch (e) { return 214; }
}
/* 日历锚点：第 1 天 = 2026年5月4日（store.js 唯一来源） */
function _ch387bDate(day) {
  try { if (typeof fmtDate === 'function') return fmtDate(day); } catch (e) {}
  var dt = new Date(2026, 4, 4 + (Math.floor(day) - 1));
  return dt.getFullYear() + '年' + (dt.getMonth() + 1) + '月' + dt.getDate() + '日';
}
function _ch387bYmd(day) {
  var dt = new Date(2026, 4, 4 + (Math.floor(day) - 1));
  try { if (typeof gameDate === 'function') dt = gameDate(day); } catch (e) {}
  return dt.getFullYear() + String(dt.getMonth() + 1).padStart(2, '0') +
    String(dt.getDate()).padStart(2, '0');
}
function _ch387bMoney(yuan) {
  var n = Math.round(+yuan || 0);
  return (n < 0 ? '-¥' : '¥') + Math.abs(n).toLocaleString('zh-CN');
}
function _ch387bState() {
  try {
    return (typeof GAME !== 'undefined' && GAME && GAME.state &&
      typeof GAME.state === 'object') ? GAME.state : null;
  } catch (e) { return null; }
}
function _ch387bIsObj(v) { return !!v && typeof v === 'object' && !Array.isArray(v); }
/* 账上读到的数：是有限非负数才认，读不到返回 null（暂缺，不编） */
function _ch387bReadNum(v, cap) {
  var n = +v;
  if (v == null || !isFinite(n) || n < 0) return null;
  return Math.min(n, cap == null ? 1000000000000 : cap);
}
function _ch387bCash() {
  var st = _ch387bState();
  var c = st && st.money ? st.money.cash : null;
  return (typeof c === 'number' && isFinite(c)) ? c : null;
}
function _ch387bReject(reason, msg, extra) {
  var r = { ok: false, reason: reason, msg: msg };
  if (extra) Object.keys(extra).forEach(function (k) { r[k] = extra[k]; });
  _ch387bMsg = msg;
  return r;
}
function _ch387bKindId(v) {
  if (_ch387bKinds.indexOf(v) >= 0) return v;
  var hit = null;
  _ch387bKinds.forEach(function (k) {
    if (_ch387bKindNames[k] === v) hit = k;
  });
  return hit;
}
function _ch387bBadId(id) {
  return id == null || String(id) === '' || String(id) === '__proto__' ||
    String(id) === 'constructor' || String(id) === 'prototype';
}
/* 办事花费：底钱加照合同额算的跑动花费，封顶；清洗
 * 时照同一规矩重算对平。 */
function _ch387bCost(kind, totalYuan) {
  var kp = _ch387bParams[kind];
  var rev = Math.max(0, Math.round(+totalYuan || 0));
  var sub = Math.round(rev * kp.revPct / 100) * 100;
  var total = Math.min(kp.capYuan, kp.baseYuan + sub);
  return { baseYuan: kp.baseYuan, subYuan: total - kp.baseYuan,
    totalYuan: total };
}

/* ---------- 状态：懒种子只看不落键、坏档清洗 ---------- */
function _ch387bHasState() {
  try {
    return !!(typeof GAME !== 'undefined' && GAME.state && GAME.state.cross &&
      GAME.state.cross.chain387b &&
      typeof GAME.state.cross.chain387b === 'object' &&
      !Array.isArray(GAME.state.cross.chain387b));
  } catch (e) { return false; }
}
function _ch387bBlank(today) {
  var stores = {};
  try { Object.setPrototypeOf(stores, null); } catch (e) {}
  return { v: 1, seq: 0, engagedDay: today, stores: stores, entries: [], agg: [] };
}
function _ch387bNextSeq(st0) {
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
 * 件、当时合同额多少；清洗留记录时这类先留。 */
function _ch387bJournalVerified() {
  var hits = [];
  var st = _ch387bState();
  var journal = st && st.money ? st.money.journal : null;
  if (!Array.isArray(journal)) return hits;
  journal.forEach(function (e) {
    if (!e || typeof e !== 'object') return;
    var memo = String(e.memo || '');
    var kind = memo.indexOf('后厨加开备餐台 ') === 0 ? 'prep'
      : memo.indexOf('企业客户专人跟单 ') === 0 ? 'follow' : '';
    if (!kind) return;
    var m = /TC-(\d{8})-(\d{3,9})(?!\d)/.exec(memo);
    if (!m) return;
    var revM = / 合同额 ¥([\d,]+)（单号 /.exec(memo);
    var biz = (e.bizRef && typeof e.bizRef === 'object' &&
      !Array.isArray(e.bizRef)) ? e.bizRef : null;
    if (!biz || biz.type !== 'chain387b' || biz.id == null) return;
    hits.push({
      docNo: m[0], kind: kind,
      day: Math.floor(_ch387bNum(e.day, 0, 100000, 0)),
      amountYuan: Math.round(-_ch387bNum(e.amountC, -10000000000000, 0, 0) / 100),
      totalYuan: revM ? +revM[1].replace(/,/g, '') : 0,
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
    if (!biz || biz.type !== 'chain387b' || biz.id == null) return;
    var amt = _ch387bNum(e.amountC, 0, 10000000000000, 0);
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
function _ch387bJournalCovered(day) {
  var st = _ch387bState();
  var money = st && _ch387bIsObj(st.money) ? st.money : null;
  if (!money || !Array.isArray(money.journal)) return false;
  try {
    if (typeof LEDGER === 'undefined' || !LEDGER ||
        typeof LEDGER.post !== 'function') return false;
  } catch (e) { return false; }
  var dropped = +money.journalDroppedDay;
  return !(isFinite(dropped) && dropped >= day);
}
/* 坏档清洗：只认白名单字段。记录须种类对、门店与大单
 * 编号样子对、合同额样子对、人数与食材钱与尾款与占
 * 座与举办日子样子对、办事花费照规矩重算对平、单号
 * 样子对且单号里的日子与记录日子对得上、日子不在往
 * 后。合格记录先全筛出来再排新旧截断，前面堆多少垃
 * 圾也挤不掉真记录；重复单号在流水验真排序之后才去
 * 重，同单号优先留流水对得上的那笔。同一家店挨得比
 * 三十天还近的后到记录不留；每家店上回日子与次数由
 * 留下的记录现算，单独塞的假日子不算数。只清洗已有
 * 状态，不给旧档添格。 */
function _ch387bClean(st) {
  if (!st || typeof st !== 'object' || Array.isArray(st)) return null;
  var today = _ch387bDay();
  var P = _ch387bParams;
  var hits = _ch387bJournalVerified();
  var entries = [];
  (Array.isArray(st.entries) ? st.entries : [])
    .forEach(function (o) {
      if (!o || typeof o !== 'object' || Array.isArray(o)) return;
      var kind = _ch387bKindId(o.kind);
      if (!kind || _ch387bBadId(o.storeId) || _ch387bBadId(o.orderId)) return;
      var totalBefore = Math.round(_ch387bNum(o.totalBefore, 0, 100000000, 0));
      if (!(totalBefore > 0)) return;
      var guests = null;
      if (o.guestsBefore != null) {
        var gn = _ch387bNum(o.guestsBefore, -1, 10000, -1);
        if (!(gn > 0) || Math.round(gn) !== gn) return;
        guests = Math.round(gn);
      }
      var food = null;
      if (o.foodBefore != null) {
        var fn = _ch387bNum(o.foodBefore, -1, 100000000, -1);
        if (!(fn >= 0)) return;
        food = Math.round(fn);
      }
      var balance = null;
      if (o.balanceBefore != null) {
        var bn = _ch387bNum(o.balanceBefore, -1, 100000000, -1);
        if (!(bn >= 0)) return;
        balance = Math.round(bn);
      }
      var occupy = null;
      if (o.occupyBefore != null) {
        var on = _ch387bNum(o.occupyBefore, -1, 1000000, -1);
        if (!(on >= 0)) return;
        occupy = Math.round(on);
      }
      var cost = _ch387bCost(kind, totalBefore);
      if (Math.round(_ch387bNum(o.baseYuan, 0, 1e12, 0)) !== cost.baseYuan ||
          Math.round(_ch387bNum(o.subYuan, 0, 1e12, 0)) !== cost.subYuan ||
          Math.round(_ch387bNum(o.totalYuan, 0, 1e12, 0)) !== cost.totalYuan) return;
      var day = Math.round(_ch387bNum(o.day, 0, 100000, 0));
      if (!(day >= 1) || day > today) return;
      var eventDay = null;
      if (o.eventDayBefore != null) {
        var en = _ch387bNum(o.eventDayBefore, -1, 100000, -1);
        if (!(en >= day) || en > day + 60 || Math.round(en) !== en) return;
        eventDay = Math.round(en);
      }
      var docNo = String(o.docNo || '');
      var m = /^TC-(\d{8})-(\d{3,9})$/.exec(docNo);
      if (!m || m[1] !== _ch387bYmd(day)) return;
      entries.push({
        id: 'chain387b-' + (+m[2]), docNo: docNo, kind: kind,
        kindName: _ch387bKindNames[kind],
        storeId: String(o.storeId),
        storeName: String(o.storeName || '门店').slice(0, 60),
        orderId: String(o.orderId).slice(0, 80),
        guestName: String(o.guestName || '企业客户').slice(0, 60),
        totalBefore: totalBefore,
        guestsBefore: guests, foodBefore: food,
        balanceBefore: balance, occupyBefore: occupy,
        eventDayBefore: eventDay,
        baseYuan: cost.baseYuan, subYuan: cost.subYuan,
        totalYuan: cost.totalYuan,
        day: day, basis: String(o.basis || '').slice(0, 240),
        seqNo: +m[2], verified: false,
      });
    });
  /* 公司流水一笔只认一笔记录：认领绑流水上的 bizRef
   * （门店编号对上）加单号、日子、金额、摘要里的种类
   * 与合同额，假记录换一家店、换个种类抢不到真记录那
   * 笔流水；认领次序按记录内容定死，不靠存档里摆的先
   * 后。 */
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
          bucket[i].totalYuan === e.totalBefore) {
        bucket.splice(i, 1);
        e.verified = true;
        break;
      }
    }
  });
  entries.forEach(function (e) { delete e._sortKey; });
  entries = entries.filter(function (e) {
    return e.verified || !_ch387bJournalCovered(e.day);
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
  /* 截断先保每家店最近一笔、至多留上限四倍：店数多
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
  var _st425 = _ch387bState();
  var _mo425 = _st425 && _ch387bIsObj(_st425.money) ? _st425.money : null;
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
      Math.round(_ch387bNum(st.engagedDay, 0, 100000, 0))),
    stores: storeRecs, entries: entries, agg: _agg425,
  };
}
function _ch387bPeek() {
  if (!_ch387bHasState()) return null;
  try {
    var clean = _ch387bClean(GAME.state.cross.chain387b);
    if (clean) GAME.state.cross.chain387b = clean;
    return clean;
  } catch (e) { return null; }
}
function _ch387bEnsure() {
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return null;
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object' ||
      Array.isArray(GAME.state.cross)) {
    GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  if (!_ch387bHasState()) GAME.state.cross.chain387b = _ch387bBlank(_ch387bDay());
  return _ch387bPeek();
}
/* 读档后以存档为准：传存档里的 chain387b，旧档传
 * undefined 删掉残留，不串档。 */
function chain387bRestore(saved) {
  if (arguments.length === 0) return _ch387bPeek();
  _ch387bMsg = ''; _ch387bConfirm = ''; _ch387bSelId = '';
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return null;
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object' ||
      Array.isArray(GAME.state.cross)) {
    GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  if (saved && typeof saved === 'object' && !Array.isArray(saved)) {
    GAME.state.cross.chain387b =
      _ch387bClean(JSON.parse(JSON.stringify(saved)));
  } else {
    delete GAME.state.cross.chain387b;
  }
  return _ch387bPeek();
}

/* ---------- 读现账（只读，不落键、不替别家的账落键） ---------- */
/* 宴会团餐那本账原格窥视：账还没摆上桌返回 null 明说
 * 暂缺，绝不调宴会团餐入口（那入口一调就补种子、清
 * 洗、懒结算）。 */
function _ch387bBanquet() {
  var st = _ch387bState();
  var cross = st && _ch387bIsObj(st.cross) ? st.cross : null;
  var bq = cross && _ch387bIsObj(cross.banquetops) ? cross.banquetops : null;
  if (!bq || !Array.isArray(bq.bookings)) return null;
  return bq;
}
function _ch387bStores() {
  var st = _ch387bState();
  var list = st && _ch387bIsObj(st.stores) ? st.stores.list : null;
  if (!Array.isArray(list)) return null;
  var byId = Object.create(null);
  list.slice(0, 1000).forEach(function (s) {
    if (_ch387bIsObj(s) && !_ch387bBadId(s.id)) byId[String(s.id)] = s;
  });
  return byId;
}
/* 旧团餐包场在订的那一格：同一家店另有一单包场占座
 * 就摆出来，不调它的入口、不替它建档。 */
function _ch387bLegacyActive(storeId) {
  var st = _ch387bState();
  var so = st && _ch387bIsObj(st.storeops) ? st.storeops : null;
  var b = so && _ch387bIsObj(so.banquet) ? so.banquet : null;
  var rec = b && _ch387bIsObj(b.active) ? b.active[String(storeId)] : null;
  if (!_ch387bIsObj(rec) || rec.cancelled) return null;
  var eventDay = _ch387bReadNum(rec.eventDay, 100000);
  if (eventDay == null) return null;
  return { eventDay: Math.round(eventDay),
    guests: _ch387bReadNum(rec.guests, 10000),
    revenue: _ch387bReadNum(rec.revenue, 100000000) };
}
/* 一单大单眼下这一串：企业客户下单→后厨座位被挤→
 * 食材批量备货→定金尾款账期→毛利现金。读不到的环明
 * 说暂缺，不编。 */
function _ch387bRow(b, storeById, today) {
  var store = storeById ? storeById[String(b.storeId)] || null : null;
  var seats = store ? _ch387bReadNum(store.seats, 1000) : null;
  seats = seats > 0 ? Math.max(1, Math.round(seats)) : null;
  var guests = _ch387bReadNum(b.guests, 10000);
  guests = guests > 0 ? Math.round(guests) : null;
  var total = _ch387bReadNum(b.total, 100000000);
  total = total > 0 ? Math.round(total) : null;
  var food = _ch387bReadNum(b.foodCost, 100000000);
  food = food == null ? null : Math.round(food);
  var labor = _ch387bReadNum(b.laborCost, 100000000);
  labor = labor == null ? null : Math.round(labor);
  var status = ['booked', 'done', 'cancelled'].indexOf(b.status) >= 0
    ? b.status : null;
  var eventDay = _ch387bReadNum(b.eventDay, 100000);
  eventDay = eventDay == null ? null : Math.round(eventDay);
  var row = {
    id: String(b.id), rawId: b.id,
    storeId: String(b.storeId), rawStoreId: b.storeId,
    storeName: String(b.storeName ||
      (store && store.name) || '门店').slice(0, 60),
    city: store ? String(store.city || '').slice(0, 20) : '',
    kind: b.kind, kindName: _ch387bOrderKinds[b.kind],
    guestName: String(b.guestName || '企业客户').slice(0, 60),
    tables: _ch387bReadNum(b.tables, 1000),
    guests: guests,
    perGuest: _ch387bReadNum(b.perGuest, 100000),
    total: total,
    deposit: _ch387bReadNum(b.deposit, 100000000),
    balance: _ch387bReadNum(b.balance, 100000000),
    foodCost: food, laborCost: labor,
    net: (total != null && food != null && labor != null)
      ? total - food - labor : null,
    bookDay: _ch387bReadNum(b.bookDay, 100000),
    eventDay: eventDay, status: status,
    statusTxt: status === 'done' ? '已经办完'
      : status === 'cancelled' ? '已经取消'
      : status === 'booked'
        ? (eventDay != null && eventDay < today ? '日子已过、等结算' : '还没办')
        : '办没办暂缺',
    balancePaid: !!b.balancePaid, foodPaid: !!b.foodPaid,
    laborPaid: !!b.laborPaid,
    settledDay: _ch387bReadNum(b.settledDay, 100000),
    storeKnown: !!store,
    storeOpen: store ? (!store.status || store.status === '营业中') : null,
    storeStatus: store ? String(store.status || '营业中').slice(0, 20) : '',
    seats: seats,
    occupyPct: (guests != null && seats != null)
      ? Math.min(1000000, Math.round(guests / seats * 100)) : null,
    storeRevenue: store ? _ch387bReadNum(store.revenue, 100000000) : null,
    storeHealth: store ? _ch387bReadNum(store.health, 100) : null,
    legacy: _ch387bLegacyActive(b.storeId),
    helpCount: 0, lastDay: 0, lastTxt: '', nextDay: 0, nextTxt: '',
    missing: [],
  };
  row.tables = row.tables == null ? null : Math.round(row.tables);
  row.perGuest = row.perGuest == null ? null : Math.round(row.perGuest);
  row.deposit = row.deposit == null ? null : Math.round(row.deposit);
  row.balance = row.balance == null ? null : Math.round(row.balance);
  row.bookDay = row.bookDay == null ? null : Math.round(row.bookDay);
  row.settledDay = row.settledDay == null ? null : Math.round(row.settledDay);
  row.storeRevenue = row.storeRevenue == null
    ? null : Math.round(row.storeRevenue);
  row.storeHealth = row.storeHealth == null
    ? null : Math.round(row.storeHealth);
  if (total == null) row.missing.push('合同额');
  if (eventDay == null) row.missing.push('举办日子');
  if (seats == null) row.missing.push('座位数');
  if (food == null) row.missing.push('食材钱');
  if (row.balance == null) row.missing.push('尾款');
  return row;
}

/* 干预一回的账：照合同额算办事花费，能不能办、为什
 * 么不能，都在这里说清。 */
function _ch387bStep(row, kind, today, cash) {
  var cost = row && row.total > 0
    ? _ch387bCost(kind, row.total)
    : { baseYuan: _ch387bParams[kind].baseYuan, subYuan: 0, totalYuan: 0 };
  var why = '';
  if (!row) why = '没认出这是哪一单大单';
  else if (row.status === 'done') {
    why = row.guestName + '这一单已经办完了，后厨与回款都走完了，先不用花这笔钱';
  } else if (row.status === 'cancelled') {
    why = row.guestName + '这一单已经取消了，先不用花这笔钱';
  } else if (row.status !== 'booked' || row.eventDay == null) {
    why = '这一单办没办、哪天办暂缺，先等账记清楚，不凭空花钱';
  } else if (row.eventDay < today) {
    why = '这一单举办日子已经过了、等结算尾款，先不用花这笔钱';
  } else if (row.storeOpen === false) {
    why = row.storeName + '眼下没在营业（' + row.storeStatus +
      '），大单这串先传不到账上，先不用花这笔钱';
  } else if (row.total == null) {
    why = '这一单合同额暂缺，先等账记进来，不凭空花钱';
  } else if (row.nextDay > today) {
    why = '上回' + row.lastTxt + '刚给这家店办过，' +
      row.nextTxt + '之后再办下一回';
  } else if (cash == null) why = '公司现金的账还没对上，先不办';
  else if (cash < cost.totalYuan) {
    why = '这一回要花 ' + _ch387bMoney(cost.totalYuan) +
      '，公司现金只有 ' + _ch387bMoney(cash) + '，还差 ' +
      _ch387bMoney(cost.totalYuan - cash);
  }
  return {
    kind: kind, kindName: _ch387bKindNames[kind],
    baseYuan: cost.baseYuan, subYuan: cost.subYuan,
    totalYuan: cost.totalYuan,
    can: !why, why: why || '现在就可以办',
  };
}
/* 选中大单的链条逐环摆：每一环读数与一句话，读不到
 * 明说暂缺；机会成本与四方关系各占一环。 */
function _ch387bChain(row, group) {
  var steps = [];
  if (!row) return steps;
  /* 一、企业客户这一单多大 */
  steps.push({ key: 'order', label: '一、企业客户这一单多大',
    known: row.total != null,
    value: row.total == null ? '暂缺' : _ch387bMoney(row.total),
    text: row.guestName + '在' + row.storeName + '订了' + row.kindName +
      (row.tables != null ? '，' + row.tables + ' 桌' : '') +
      (row.guests != null ? '、约 ' + row.guests + ' 人' : '、人数暂缺') +
      (row.perGuest != null ? '，人均约 ' + _ch387bMoney(row.perGuest) : '') +
      (row.total != null
        ? '，合同额 ' + _ch387bMoney(row.total) : '，合同额暂缺') +
      (row.eventDay != null
        ? '，' + _ch387bDate(row.eventDay) + '办' : '，举办日子暂缺') +
      '，眼下' + row.statusTxt + '。' +
      (row.kind === 'company'
        ? '企业客户订团餐图的是省心：行政部对接、人数菜单提前定、' +
          '发票尾款走公司账，办得顺下回年会聚餐还找咱们，办砸了整家公司都记着。'
        : '大单客人图的是体面省心，办得顺口碑传开，办砸了这一片都知道。') });
  /* 二、后厨产能挤占堂食 */
  var kitchenText;
  if (row.occupyPct == null) {
    kitchenText = row.storeName + '座位数暂缺，这一单占大厅几成先看不了，' +
      '不拿寻常座位数冒充；' +
      (row.guests != null
        ? '光人数就约 ' + row.guests + ' 人，后厨那天要多出这么多份菜，' +
          '堂食散客的菜跟着排队，出餐慢了散客先走人。'
        : '人数也暂缺，后厨那天多忙先看不了。');
  } else {
    kitchenText = '这一单约 ' + row.guests + ' 人，' + row.storeName +
      '大厅约 ' + row.seats + ' 个座位，一单就占了约 ' + row.occupyPct +
      '%。举办日后厨灶台先紧着团餐出菜，堂食散客的菜跟着排队，' +
      '座位也被团餐客人占去大半，散客进门没地方坐、出餐又慢，' +
      '那天堂食先缩一截——这就是大单挤占堂食的代价，合同额里没写，' +
      '账上少的是那天散客的营收。' +
      (row.storeRevenue != null
        ? '这家店寻常一天营收约 ' + _ch387bMoney(row.storeRevenue) +
          '，举办日散客少来多少，就从这一截里少。' : '') +
      (row.legacy
        ? '这家店另有一单包场订在' + _ch387bDate(row.legacy.eventDay) +
          (row.legacy.guests != null
            ? '、约 ' + Math.round(row.legacy.guests) + ' 人' : '') +
          '，两单别撞在同一天挤后厨。' : '');
  }
  steps.push({ key: 'kitchen', label: '二、后厨与座位被挤多少',
    known: row.occupyPct != null,
    value: row.occupyPct == null ? '暂缺' : '占座约 ' + row.occupyPct + '%',
    text: kitchenText });
  /* 三、食材批量采购价与损耗 */
  var supplyText;
  if (row.foodCost == null) {
    supplyText = '这一单食材钱暂缺，批量备货要花多少先看不了，不编采购价；' +
      '备货照人数菜单提前下单，备多了鲜货放不住是损耗，备少了当天缺菜砸场子。';
  } else {
    supplyText = '这一单食材钱约 ' + _ch387bMoney(row.foodCost) +
      (row.total != null
        ? '，占合同额约 ' + _ch387bRound1(row.foodCost / row.total * 100) + '%'
        : '') +
      (row.laborCost != null
        ? '，加班人工约 ' + _ch387bMoney(row.laborCost) : '') +
      '。大单食材是批量备的：提前跟供应商订整批，量大价能谈下来一截，' +
      '可这一单批量采购的到手价没单列到单上，先看不了便宜了多少，不编；' +
      '只认账上记着的食材钱。备货的难处在损耗：人数报多了、菜单定多了，' +
      '鲜货备下放不住，办完剩下的就是损耗；备少了当天缺菜，' +
      '企业客户当场不满意。人数菜单核得越准，损耗越小，毛利越实。';
  }
  steps.push({ key: 'supply', label: '三、食材批量备货与损耗',
    known: row.foodCost != null,
    value: row.foodCost == null ? '暂缺' : _ch387bMoney(row.foodCost),
    text: supplyText });
  /* 四、回款账期 */
  var recvText;
  if (row.balance == null) {
    recvText = '这一单尾款暂缺，账期压着多少现金先看不了，不编回款日子；' +
      '团餐应收还没单列账，尾款只认这一单上记着的数。';
  } else if (row.status === 'done') {
    recvText = '这一单已经办完，定金 ' +
      _ch387bMoney(row.deposit || 0) + '、尾款 ' +
      _ch387bMoney(row.balance) +
      (row.balancePaid
        ? '都结清了' + (row.settledDay
            ? '（' + _ch387bDate(row.settledDay) + '结算）' : '') +
          '，钱真进了公司现金。'
        : '还没结清，尾款还压在企业客户账上，催收回款才进现金。') +
      '食材钱与加班人工' +
      (row.foodPaid && row.laborPaid ? '也都付清了。' : '还有没付清的，付出去才算这单走完。');
  } else {
    recvText = '定金 ' + _ch387bMoney(row.deposit || 0) +
      '接单时先入公司现金，尾款 ' + _ch387bMoney(row.balance) +
      '要等' + (row.eventDay != null
        ? _ch387bDate(row.eventDay) + '办完' : '办完') +
      '才结。中间这段账期，食材钱与加班人工先从咱们现金里出，' +
      '尾款压在企业客户账上——合同额再大，没回款之前都是垫着的。' +
      '团餐应收还没单列账，尾款只认这一单上记着的数与结没结，' +
      '不另编应收账龄；企业客户走公司账付款，行政部核单慢几天，' +
      '现金就晚回来几天。';
  }
  steps.push({ key: 'receivable', label: '四、定金尾款与回款账期',
    known: row.balance != null,
    value: row.balance == null ? '暂缺'
      : '尾款 ' + _ch387bMoney(row.balance),
    text: recvText });
  /* 五、毛利、现金与两头机会成本 */
  var prepCost = row.total > 0
    ? _ch387bCost('prep', row.total).totalYuan : null;
  var followCost = row.total > 0
    ? _ch387bCost('follow', row.total).totalYuan : null;
  var marginText;
  if (prepCost == null) {
    marginText = '这一单合同额暂缺，加开备餐台与专人跟单哪头划算先算不了；' +
      '现金先留在公司账上，等合同额记进来再比。' +
      '毛利只照合同额减食材钱减加班人工摆数，不折成现金。';
  } else {
    marginText = (row.net != null
        ? '这一单合同额 ' + _ch387bMoney(row.total) + ' 减食材钱 ' +
          _ch387bMoney(row.foodCost) + '、减加班人工 ' +
          _ch387bMoney(row.laborCost) + '，毛利约 ' +
          _ch387bMoney(row.net) + '（约占合同额 ' +
          _ch387bRound1(row.net / row.total * 100) + '%），' +
          '还没算举办日散客被挤掉的那一截堂食营收。'
        : '这一单食材钱或加班人工暂缺，毛利先算不了，不编。') +
      '公司现金眼下 ' +
      (group && group.cashYuan != null
        ? _ch387bMoney(group.cashYuan) : '暂缺') +
      '。亲手后厨加开备餐台眼下要花 ' + _ch387bMoney(prepCost) +
      ' 办事费，举办日团餐菜与堂食菜分开出，换的是散客那桌不跟着等、' +
      '堂食那一截少缩些；企业客户专人跟单花 ' + _ch387bMoney(followCost) +
      '，便宜些，专人核准人数菜单、盯紧尾款账期，' +
      '换的是备货损耗小、尾款早几天回来。' +
      '什么都不办，后厨照样挤、散客照样让座，人数菜单照样靠店长自己核，' +
      '尾款照样等企业客户慢慢核单；' +
      '备餐台费跟合同额比约是 ' +
      _ch387bRound1(prepCost / row.total * 100) +
      '%。哪头划算，看占座几成、离举办还有几天、尾款多少、现金眼下紧不紧。';
  }
  steps.push({ key: 'margin', label: '五、毛利多少、现金压多少',
    known: prepCost != null,
    value: row.net != null ? '毛利约 ' + _ch387bMoney(row.net)
      : prepCost != null ? '备餐台 ' + _ch387bMoney(prepCost) : '暂缺',
    text: marginText });
  /* 六、四方关系 */
  steps.push({ key: 'people', label: '六、企业客户、店长后厨、供应商、总部财务谁连着谁',
    known: true, value: row.guestName,
    text: '企业客户' + row.guestName + '出钱订场，人数菜单他说了算，' +
      '尾款走他公司账，核单快慢决定咱们现金哪天回来；' +
      '店长后厨接单排班备菜，举办日灶台座位先紧着大单，' +
      '堂食散客挤不挤、菜出得快不快在他手里；' +
      '供应商按批量备货送食材，量大价能谈，送晚了缺菜、备多了损耗，' +
      '账期长短也压着咱们现金；' +
      '总部财务盯定金尾款与食材人工几笔真进真出，' +
      '老板亲手定加开备餐台还是专人跟单、这一笔钱花不花。' +
      '大单先动的是后厨与座位，跟着动的是食材备货与损耗，' +
      '再往后才是尾款回没回、毛利实不实；' +
      '店长日常核得准、后厨出得稳，大单就传不到账上。' });
  return steps;
}

/* ---------- 一个月回看：办时各环读数对眼下同一单 ---------- */
function _ch387bEntryView(e, rowById, today) {
  var row = rowById[e.orderId] || null;
  var dueDay = e.day + _ch387bParams.windowDays;
  var cmp = function (label, before, now) {
    if (before == null && now == null) return '';
    return label + '办时' + (before == null ? '暂缺' : before) +
      '、眼下' + (now == null ? '暂缺' : now);
  };
  var parts = [
    cmp('合同额', _ch387bMoney(e.totalBefore),
      row && row.total != null ? _ch387bMoney(row.total) : null),
    cmp('人数', e.guestsBefore == null ? null : e.guestsBefore + ' 人',
      row && row.guests != null ? row.guests + ' 人' : null),
    cmp('食材钱', e.foodBefore == null ? null : _ch387bMoney(e.foodBefore),
      row && row.foodCost != null ? _ch387bMoney(row.foodCost) : null),
    cmp('尾款', e.balanceBefore == null ? null : _ch387bMoney(e.balanceBefore),
      row && row.balance != null
        ? _ch387bMoney(row.balance) +
          (row.balancePaid ? '（已结清）' : '（还没结清）') : null),
    cmp('占座', e.occupyBefore == null ? null : '约 ' + e.occupyBefore + '%',
      row && row.occupyPct != null ? '约 ' + row.occupyPct + '%' : null),
    cmp('这一单', e.eventDayBefore == null ? null
        : _ch387bDate(e.eventDayBefore) + '办',
      row ? row.statusTxt : null),
  ].filter(Boolean);
  var text = _ch387bDate(e.day) + '给' + e.storeName + '的' + e.guestName +
    '这一单' + e.kindName + '（单号 ' + e.docNo + '），花了' +
    _ch387bMoney(e.totalYuan) + '；' + parts.join('；') +
    (row ? '' : '；这一单眼下在账上找不着了，眼下读数暂缺') +
    (today >= dueDay
      ? '。已经满一个月，变化只对照，不都算到这一笔头上。'
      : '。还没满一个月，' + _ch387bDate(dueDay) + '再回看，变化只对照。');
  return {
    docNo: e.docNo, kind: e.kind, kindName: e.kindName,
    storeId: e.storeId, storeName: e.storeName,
    orderId: e.orderId, guestName: e.guestName,
    totalBefore: e.totalBefore, totalNow: row ? row.total : null,
    guestsBefore: e.guestsBefore, guestsNow: row ? row.guests : null,
    foodBefore: e.foodBefore, foodNow: row ? row.foodCost : null,
    balanceBefore: e.balanceBefore, balanceNow: row ? row.balance : null,
    balancePaidNow: row ? row.balancePaid : null,
    occupyBefore: e.occupyBefore, occupyNow: row ? row.occupyPct : null,
    eventDayBefore: e.eventDayBefore,
    statusNow: row ? row.status : null,
    totalYuan: e.totalYuan, day: e.day, dateTxt: _ch387bDate(e.day),
    dueTxt: _ch387bDate(dueDay), due: today >= dueDay,
    text: text,
  };
}
function _ch387bReview(st, rowById, today) {
  var P = _ch387bParams;
  var history = st ? st.entries.map(function (e) {
    return _ch387bEntryView(e, rowById, today);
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
      _ch387bMoney(recent.totalYuan) + '；再往前一个月办过' +
      earlier.count + '回，共花' + _ch387bMoney(earlier.totalYuan) +
      '。每回办时合同额、人数、食材钱、尾款、占座多少，' +
      '眼下各是多少，都在下面对照。'
    : '近一个月还没亲手给哪一单大单后厨加开备餐台或企业客户专人跟单' +
      (earlier.count
        ? '；再往前一个月办过' + earlier.count + '回，共花' +
          _ch387bMoney(earlier.totalYuan) + '。'
        : '；哪一单占座最满、尾款压得最久，就亲手办一回，一个月后回看。');
  return { recent: recent, earlier: earlier, text: text, history: history };
}

/* ---------- 只读现状 ---------- */
function chain387bView(selId) {
  var P = _ch387bParams;
  var today = _ch387bDay();
  var cash = _ch387bCash();
  var st = _ch387bPeek();
  var bq = _ch387bBanquet();
  var storeById = _ch387bStores();
  var list = bq ? bq.bookings.filter(function (b) {
    return _ch387bIsObj(b) && !_ch387bBadId(b.id) &&
      !_ch387bBadId(b.storeId) && _ch387bOrderKinds[b.kind];
  }).slice(0, 1000) : null;
  var group = {
    cashYuan: cash,
    ordersKnown: !!list,
    orderCount: list ? list.length : 0,
    upcomingCount: 0, upcomingTotalYuan: 0, balanceYuan: 0,
    doneCount: 0, companyCount: 0,
  };
  var rows = (list || []).map(function (b) {
    return _ch387bRow(b, storeById, today);
  });
  rows.forEach(function (r) {
    if (r.kind === 'company') group.companyCount++;
    if (r.status === 'booked' && r.eventDay != null && r.eventDay >= today) {
      group.upcomingCount++;
      if (r.total != null) group.upcomingTotalYuan += r.total;
      if (r.balance != null && !r.balancePaid) group.balanceYuan += r.balance;
    }
    if (r.status === 'done') group.doneCount++;
  });
  var rowById = Object.create(null);
  rows.forEach(function (r) {
    rowById[r.id] = r;
    var rec = st && st.stores ? st.stores[r.storeId] : null;
    r.helpCount = rec ? rec.count : 0;
    r.lastDay = rec ? rec.lastDay : 0;
    r.lastTxt = r.lastDay ? _ch387bDate(r.lastDay) : '';
    r.nextDay = r.lastDay ? r.lastDay + P.coolDays : 0;
    r.nextTxt = r.nextDay > today ? _ch387bDate(r.nextDay) : '';
  });
  var rank = function (r) {
    if (r.status === 'booked' && r.eventDay != null && r.eventDay >= today) return 0;
    if (r.status === 'booked') return 1;
    if (r.status === 'done') return 2;
    return 3;
  };
  rows.sort(function (a, b) {
    return rank(a) - rank(b) ||
      (a.eventDay == null ? 100000 : a.eventDay) -
        (b.eventDay == null ? 100000 : b.eventDay) ||
      (b.total || 0) - (a.total || 0);
  });
  var want = selId != null && selId !== '' ? String(selId) : _ch387bSelId;
  var sel = want ? rowById[want] || null : null;
  if (!sel) sel = rows[0] || null;
  var missing = [];
  if (!list) {
    missing.push('宴会团餐的账暂缺，哪一单大单最近要办先看不了，不编客户名。');
  } else if (!rows.length) {
    missing.push('眼下还没有接下的团餐大单，这串先空着。');
  }
  if (cash == null) {
    missing.push('公司现金的账还没对上，干预要花多少、够不够付先看不了。');
  }
  if (sel && sel.missing.length) {
    missing.push(sel.guestName + '这一单的' + sel.missing.join('、') +
      '暂缺，读到多少摆多少，不拿估算数充数。');
  }
  var review = _ch387bReview(st, rowById, today);
  var text;
  if (!rows.length) {
    text = !list
      ? '宴会团餐的账还没对上，团餐大单这串先看不了，不编合同额、不编尾款。'
      : '眼下没有接下的团餐大单，这串先空着，等第一单企业团餐接进来再看。';
  } else {
    text = '接下的大单 ' + group.orderCount + ' 单，其中还没办的 ' +
      group.upcomingCount + ' 单、合同额加起来约 ' +
      _ch387bMoney(group.upcomingTotalYuan) +
      (group.balanceYuan > 0
        ? '，尾款还压着共 ' + _ch387bMoney(group.balanceYuan)
        : '，没压着尾款') +
      '。眼下看的是' + sel.guestName + '在' + sel.storeName + '的' +
      sel.kindName +
      (sel.total != null ? '，合同额 ' + _ch387bMoney(sel.total) : '，合同额暂缺') +
      (sel.eventDay != null ? '，' + _ch387bDate(sel.eventDay) + '办' : '') +
      '，' + sel.statusTxt +
      (sel.occupyPct != null ? '，占座约 ' + sel.occupyPct + '%' : '') +
      (sel.net != null ? '，毛利约 ' + _ch387bMoney(sel.net) : '') +
      '。尾款办完才回，毛利好看不等于现金到手。' +
      (cash == null ? '' : '公司现金眼下 ' + _ch387bMoney(cash) + '。');
  }
  return {
    known: rows.length > 0, day: today, dateTxt: _ch387bDate(today),
    cashYuan: cash, group: group,
    rows: rows.slice(0, P.topRows), allRows: rows,
    selId: sel ? sel.id : '', sel: sel,
    chain: sel ? _ch387bChain(sel, group) : [],
    steps: sel ? {
      prep: _ch387bStep(sel, 'prep', today, cash),
      follow: _ch387bStep(sel, 'follow', today, cash),
    } : null,
    history: review.history, review: review,
    missing: missing, text: text,
  };
}

/* ---------- 大额核对（与其它部门同一道门） ---------- */
function _ch387bGate(fee, opts, what) {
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
      _ch387bMoney(fee) + '，没确认之前一分钱不动。',
  };
}
function _ch387bGateRollback(opts) {
  try {
    if (typeof governanceMajorGateRollback === 'function') {
      governanceMajorGateRollback(opts);
    }
  } catch (e) {}
}
function _ch387bGateCommit(opts) {
  try {
    if (typeof governanceMajorGateCommit === 'function') {
      governanceMajorGateCommit(opts);
    }
  } catch (e) {}
}
/* 公司现金一处出口：加开备餐台与专人跟单的办事费只从
 * 这里走，misc 科目、挂这家门店编号。付不出去整笔不
 * 动。 */
function _ch387bPayCompany(total, why, storeId) {
  try {
    return !!(typeof GAME !== 'undefined' && GAME.mut && GAME.mut.money &&
      typeof GAME.mut.money.spend === 'function' &&
      GAME.mut.money.spend(total, why,
        { acct: 'misc', bizRef: { type: 'chain387b', id: storeId },
          memo: why }));
  } catch (e) { return false; }
}
/* 付了钱记录却没留住时的退回出口：照原金额退回公司
 * 现金、摘要写清退回与单号，不冒充干预凭证；退不回
 * 去就明说，不装没事。 */
function _ch387bRefundCompany(total, docNo, bizId) {
  try {
    var why = '办事费退回（单号 ' + docNo + '）';
    return !!(typeof GAME !== 'undefined' && GAME.mut && GAME.mut.money &&
      typeof GAME.mut.money.earn === 'function' &&
      GAME.mut.money.earn(total, why,
        { acct: 'misc', bizRef: { type: 'chain387b', id: bizId },
          memo: why }));
  } catch (e) { return false; }
}
/* 付钱后验记录存活：照白名单再收一遍后这张单还在，
 * 才算真办成；不在就是快照越界被清洗丢掉，须退钱。 */
function _ch387bRecordAlive(docNo) {
  var st = _ch387bPeek();
  return !!(st && Array.isArray(st.entries) &&
    st.entries.some(function (e) { return e.docNo === docNo; }));
}

/* ---------- 亲手干预：后厨加开备餐台 / 企业客户专人跟单（两步确认） ---------- */
function chain387bHelp(orderId, kindName, confirmed, opts) {
  opts = (opts && typeof opts === 'object' && !Array.isArray(opts)) ? opts : {};
  var kind = _ch387bKindId(kindName);
  if (!kind) {
    return _ch387bReject('kind',
      '没认出办哪一件，先选后厨加开备餐台还是企业客户专人跟单再办，钱一分没动。');
  }
  var view0 = chain387bView(orderId);
  var row0 = view0.sel;
  if (!row0 || String(row0.id) !== String(orderId)) {
    return _ch387bReject('order',
      '没认出这是哪一单大单，先选一单再办，钱一分没动。');
  }
  var today = _ch387bDay();
  var view = view0;
  var row = row0;
  var step = view.steps ? view.steps[kind] : null;
  if (!step || !step.can) {
    return _ch387bReject('help',
      row.guestName + '这一单这一回先办不了：' +
        (step ? step.why : '这一单的账暂缺') + '，钱一分没动。',
      { orderId: row.id, storeId: row.storeId, kind: kind,
        total: row.total, totalYuan: step ? step.totalYuan : 0 });
  }
  /* v4.21审计：确认绑全快照（整行样子+现金+日子），问后漂移重确认。 */
  var confirmKey421 = kind + ':' +
    (row.id != null ? row.id : row.dishId) + ':' + step.totalYuan +
    ':' + today + ':' + row.phase + ':' +
    JSON.stringify(row) + ':' + view.cashYuan;
  if (confirmed !== true) {
    _ch387bConfirm = confirmKey421;
    _ch387bSelId = row.id;
    return _ch387bReject('confirm',
      '真要给' + row.storeName + '的' + row.guestName + '这一单' +
      step.kindName + '吗？' + row.kindName +
      (row.guests != null ? '约 ' + row.guests + ' 人' : '') +
      (row.occupyPct != null ? '、占座约 ' + row.occupyPct + '%' : '') +
      '，合同额 ' + _ch387bMoney(row.total) +
      (row.balance != null ? '，尾款 ' + _ch387bMoney(row.balance) +
        '办完才回' : '') +
      (row.eventDay != null ? '，' + _ch387bDate(row.eventDay) + '办' : '') +
      '。' + (kind === 'prep'
        ? '举办日临时加开备餐台、请帮厨把团餐菜与堂食菜分开出，散客那桌不跟着等，办事底钱 '
        : '专人对接企业行政部，人数菜单提前核准、尾款账期盯紧，办事底钱 ') +
      _ch387bMoney(step.baseYuan) + '、跑动花费 ' +
      _ch387bMoney(step.subYuan) + '，一共 ' +
      _ch387bMoney(step.totalYuan) +
      '，钱从公司现金出。这一笔只记你亲手办过这件事和当时这一单，' +
      '不改合同额与桌数、不改定金尾款、不替企业客户缴尾款，' +
      '回款仍走宴会团餐原来那条路。' +
      '一个月后回看当时与眼下对照。想好了再确认，什么都还没变。',
      { needConfirm: true, orderId: row.id, storeId: row.storeId,
        kind: kind, total: row.total, guests: row.guests,
        totalYuan: step.totalYuan });
  }
  if (_ch387bConfirm.indexOf(kind + ':' +
        (row.id != null ? row.id : row.dishId) + ':') === 0 &&
      _ch387bConfirm !== confirmKey421) {
    var askedYuan421 = +String(_ch387bConfirm).split(':')[2];
    _ch387bConfirm = confirmKey421;
    _ch387bSelId = row.id != null ? row.id : row.dishId;
    return _ch387bReject('confirm',
      '这一回和刚才问你时对不上了：刚才一共 ' +
      _ch387bMoney(isFinite(askedYuan421) ? askedYuan421 : 0) +
      '，眼下一共 ' + _ch387bMoney(step.totalYuan) +
      '，日子或眼下的样子也可能变了，钱一分没动。照眼下再确认一遍，确认了才办。',
      { needConfirm: true, kind: kind,
        askedYuan: isFinite(askedYuan421) ? askedYuan421 : null,
        totalYuan: step.totalYuan });
  }
  var gateOpts = {
    confirm: true, founderConfirmed: opts.founderConfirmed === true,
  };
  var gate = _ch387bGate(step.totalYuan, gateOpts, '这一回干预');
  if (gate) { _ch387bMsg = gate.msg; return gate; }
  /* 确认了才落键；办不成把新格收走，整笔零副作用 */
  var hadKey = _ch387bHasState();
  var st = _ch387bEnsure();
  var undoKey = function () {
    if (!hadKey) {
      try { delete GAME.state.cross.chain387b; } catch (e) {}
    }
  };
  if (!st) {
    _ch387bGateRollback(gateOpts);
    return _ch387bReject('state', '眼下记不下这一笔，过会儿再试，钱一分没动。');
  }
  /* 动手前再对一遍合同额与举办日子，对不上整笔不动 */
  var fresh = chain387bView(row.id);
  var freshRow = fresh.sel;
  var freshStep = fresh.steps ? fresh.steps[kind] : null;
  if (!freshRow || String(freshRow.id) !== String(row.id) ||
      !freshStep || !freshStep.can ||
      JSON.stringify(freshRow) !== JSON.stringify(row) ||
      fresh.cashYuan !== view.cashYuan ||
      freshRow.total !== row.total ||
      freshRow.eventDay !== row.eventDay ||
      freshStep.totalYuan !== step.totalYuan) {
    undoKey();
    _ch387bGateRollback(gateOpts);
    return _ch387bReject('help',
      row.guestName + '这一单眼下的账和刚才对不上，先不办，钱一分没动。',
      { orderId: row.id, storeId: row.storeId, kind: kind });
  }
  row = freshRow;
  step = freshStep;
  st = _ch387bPeek() || st;
  var seq = _ch387bNextSeq(st);
  var docNo = 'TC-' + _ch387bYmd(today) + '-' + String(seq).padStart(3, '0');
  var basis = row.guestName + '在' + row.storeName + '的' + row.kindName +
    '合同额 ' + _ch387bMoney(row.total) +
    (row.guests != null ? '，约 ' + row.guests + ' 人' : '') +
    (row.occupyPct != null ? '，占座约 ' + row.occupyPct + '%' : '') +
    (row.balance != null ? '，尾款 ' + _ch387bMoney(row.balance) : '') +
    '；亲手' + step.kindName + '，底钱 ' +
    _ch387bMoney(step.baseYuan) + '、跑动花费 ' +
    _ch387bMoney(step.subYuan) +
    '，钱从公司现金出，不改合同额桌数定金尾款、不替企业客户缴尾款，回款仍走原来那条路。';
  var why = step.kindName + ' ' + row.storeName +
    ' 合同额 ' + _ch387bMoney(row.total) +
    '（单号 ' + docNo + '）';
  if (!_ch387bPayCompany(step.totalYuan, why, row.rawStoreId)) {
    undoKey();
    _ch387bGateRollback(gateOpts);
    return _ch387bReject('settle',
      '这一回的钱没能付出去，干预没办成，钱一分没动，稍后再试。',
      { orderId: row.id, storeId: row.storeId, kind: kind });
  }
  st.seq = Math.max(Math.min(st.seq || 0, 999999999), seq);
  st.entries.unshift({
    id: 'chain387b-' + seq, docNo: docNo, kind: kind,
    kindName: step.kindName,
    storeId: row.storeId, storeName: row.storeName,
    orderId: row.id, guestName: row.guestName,
    totalBefore: row.total,
    guestsBefore: row.guests, foodBefore: row.foodCost,
    balanceBefore: row.balance, occupyBefore: row.occupyPct,
    eventDayBefore: row.eventDay,
    baseYuan: step.baseYuan, subYuan: step.subYuan,
    totalYuan: step.totalYuan,
    day: today, basis: basis, seqNo: seq, verified: true,
  });
  _ch387bPeek(); /* 照白名单再收一遍，次数与日子现算 */
  if (!_ch387bRecordAlive(docNo)) {
    var refunded = _ch387bRefundCompany(step.totalYuan, docNo, row.rawStoreId);
    _ch387bGateRollback(gateOpts);
    undoKey();
    _ch387bConfirm = '';
    return _ch387bReject('settle',
      refunded
        ? '这一回的账没能记稳，办事费已退回公司现金，先不办，稍后再试。'
        : '这一回的账没能记稳，办事费退回也失败了，先别重复办，核对公司现金流水（单号 ' + docNo + '）再说。',
      { orderId: row.id, storeId: row.storeId, kind: kind });
  }
  _ch387bGateCommit(gateOpts);
  _ch387bConfirm = '';
  _ch387bSelId = row.id;
  try {
    if (typeof feedAdd === 'function') {
      feedAdd('运营管理中心', row.storeName + '店长',
        '亲手给' + row.guestName + '这一单' + step.kindName + '，花了 ' +
        _ch387bMoney(step.totalYuan) + '（单号 ' + docNo +
        '）；当时合同额 ' + _ch387bMoney(row.total) +
        '，一个月后回看对照。',
        '团餐');
    }
  } catch (e) {}
  _ch387bMsg = '✓ ' + _ch387bDate(today) + '，给' + row.storeName +
    '的' + row.guestName + '这一单' + step.kindName +
    '（单号 ' + docNo + '），花了 ' +
    _ch387bMoney(step.totalYuan) + '（底钱 ' +
    _ch387bMoney(step.baseYuan) + '、跑动花费 ' +
    _ch387bMoney(step.subYuan) + '）；当时合同额 ' +
    _ch387bMoney(row.total) + '，' +
    _ch387bDate(today + _ch387bParams.coolDays) +
    '回看当时与眼下对照。同一家门店隔三十天再办下一回。';
  return {
    ok: true, docNo: docNo, kind: kind, kindName: step.kindName,
    orderId: row.id, storeId: row.storeId, storeName: row.storeName,
    guestName: row.guestName,
    totalBefore: row.total,
    guestsBefore: row.guests, foodBefore: row.foodCost,
    balanceBefore: row.balance, occupyBefore: row.occupyPct,
    eventDayBefore: row.eventDay,
    baseYuan: step.baseYuan, subYuan: step.subYuan,
    totalYuan: step.totalYuan,
    dateTxt: _ch387bDate(today), basis: basis, msg: _ch387bMsg,
  };
}
/* 统一动作入口：卡片按钮与别处调用都走这里 */
function chain387bAct(act, arg, confirmed) {
  var kind = _ch387bKindId(act);
  if (kind) {
    var orderId = arg && typeof arg === 'object' ? arg.orderId : arg;
    return chain387bHelp(orderId, kind, confirmed === true,
      { founderConfirmed: confirmed === true });
  }
  return { ok: false, reason: 'act', msg: '这件事先不做，团餐大单这串慢慢看。' };
}

/* ---------- 卡片：团餐大单怎么传到账上（只看不落键） ---------- */
function _ch387bBtnStyle(disabled, active) {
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
function _ch387bHeadStyle() {
  return 'margin-top:10px;font-weight:700;color:#E8C87E;overflow-wrap:anywhere';
}
function _ch387bSubStyle() {
  return 'opacity:.82;font-size:12px;color:#D8E2DC;overflow-wrap:anywhere';
}
function _ch387bRowHtml(label, amountTxt, note) {
  return '<div style="box-sizing:border-box;display:flex;flex-wrap:wrap;' +
    'justify-content:space-between;gap:4px 12px;min-width:0;' +
    'padding:4px 0;border-top:1px solid rgba(216,178,106,.28)">' +
    '<span style="flex:1 1 160px;min-width:0;overflow-wrap:anywhere">' +
    _ch387bEsc(label) +
    (note ? ' <span style="' + _ch387bSubStyle() + '">' +
      _ch387bEsc(note) + '</span>' : '') +
    '</span><span style="flex:0 1 auto;min-width:0;text-align:right;' +
    'font-weight:700;overflow-wrap:anywhere;color:#E8C87E">' +
    _ch387bEsc(amountTxt) + '</span></div>';
}
function chain387bCardHTML() {
  var view = chain387bView();
  var html = '<div class="chain387b-card" style="' +
    'box-sizing:border-box;min-width:0;overflow-wrap:anywhere;' +
    'background:linear-gradient(165deg,rgba(20,36,44,.92),' +
    'rgba(24,42,50,.88) 58%,rgba(18,32,40,.92));' +
    'backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);' +
    'border:1px solid rgba(216,178,106,.45);' +
    'border-left:4px solid #C99A3C;border-radius:16px;' +
    'padding:12px;color:#F3EAD8">';
  html += '<div style="' + _ch387bSubStyle() + '">' +
    '运营与各店店长把团餐大单这串摆开看：哪家企业客户订的、' +
    '几桌多少人合同额多少、后厨座位被挤多少、食材批量备货损耗多少、' +
    '定金尾款账期压多少现金、毛利多少；哪一单占座最满，' +
    '就亲手后厨加开备餐台、或企业客户专人跟单。' +
    '尾款办完才回，毛利好看不等于现金到手。' +
    '</div>';
  if (_ch387bMsg) {
    html += '<div role="status" style="margin:6px 0;overflow-wrap:anywhere">' +
      _ch387bEsc(_ch387bMsg) + '</div>';
  }
  html += '<div style="margin:6px 0;overflow-wrap:anywhere">' +
    _ch387bEsc(view.text) + '</div>';
  html += '<div style="' + _ch387bHeadStyle() + '">▲ 哪一单大单最近要办</div>';
  if (!view.rows.length) {
    html += '<div style="' + _ch387bSubStyle() + ';padding:2px 0">' +
      '团餐大单名单暂缺，名单先空着，不编哪一单最近要办。</div>';
  }
  /* 名单先摆最近要办的几单，其余说清还有多少、点开都能选。 */
  var rowsShown = (_ch387bShowAll && view.allRows) ? view.allRows : view.rows;
  if (view.allRows && view.allRows.length > view.rows.length) {
    html += '<div style="' + _ch387bSubStyle() + ';padding:2px 0">' +
      (_ch387bShowAll
        ? '一共 ' + view.allRows.length + ' 单大单，全摆出来了。'
        : '先摆前 ' + view.rows.length + ' 单大单，还有 ' +
          (view.allRows.length - view.rows.length) +
          ' 单没摆出来。') + '</div>';
    html += '<button type="button" data-ch387b-act="more" style="' +
      _ch387bBtnStyle(false, _ch387bShowAll) + '">' +
      (_ch387bShowAll ? '收起，只看前 ' + view.rows.length + ' 单大单'
        : '展开全部 ' + view.allRows.length + ' 单大单，挨个都能选') +
      '</button>';
  }
  rowsShown.forEach(function (r) {
    var active = r.id === view.selId;
    html += '<div style="box-sizing:border-box;min-width:0;padding:5px 0;' +
      'border-top:1px solid rgba(216,178,106,.28)">';
    html += _ch387bRowHtml(
      (r.status === 'booked' ? '● ' : '■ ') + r.guestName + ' · ' + r.kindName,
      r.total == null ? '合同额暂缺' : _ch387bMoney(r.total),
      [[[r.storeName, r.city].filter(Boolean).join(' · '),
        r.tables != null ? r.tables + ' 桌' : '',
        r.guests != null ? '约 ' + r.guests + ' 人' : '',
        r.occupyPct != null ? '占座约 ' + r.occupyPct + '%' : '',
        r.eventDay != null ? _ch387bDate(r.eventDay) + '办' : '',
        r.balance != null && !r.balancePaid
          ? '尾款 ' + _ch387bMoney(r.balance) + '没回' : '',
        r.statusTxt].filter(Boolean).join('，'),
       r.lastDay ? '上回' + r.lastTxt + '给这家店办过' +
         (r.nextTxt ? '，' + r.nextTxt + '之后再办' : '') : '',
      ].filter(Boolean).join('；'));
    html += '<button type="button" data-ch387b-act="sel|' +
      _ch387bEsc(encodeURIComponent(r.id)) +
      '" aria-pressed="' + (active ? 'true' : 'false') + '" style="' +
      _ch387bBtnStyle(false, active) + '">' +
      (active ? '● 正在看这一单' : '◆ 看这一单') + ' · ' +
      _ch387bEsc(r.guestName) + '</button>';
    html += '</div>';
  });
  /* 选中大单的完整链条 */
  if (view.sel) {
    html += '<div style="' + _ch387bHeadStyle() + '">☰ ' +
      _ch387bEsc(view.sel.guestName) + '这一单这一串</div>';
    view.chain.forEach(function (s) {
      html += _ch387bRowHtml(s.label, s.value, '');
      html += '<div style="' + _ch387bSubStyle() + ';padding:2px 0">' +
        _ch387bEsc(s.text) + '</div>';
    });
  }
  view.missing.forEach(function (m) {
    html += '<div style="' + _ch387bSubStyle() + ';padding:2px 0">' +
      _ch387bEsc(m) + '</div>';
  });
  /* 亲手干预 */
  if (view.sel && view.steps) {
    var sel = view.sel;
    html += '<div style="' + _ch387bHeadStyle() + '">¥ 亲手干预 · ' +
      _ch387bEsc(sel.guestName) + '这一单</div>';
    html += '<div style="margin:4px 0;overflow-wrap:anywhere">' +
      '钱从公司现金出、记在这家门店名下；这一笔只记干预本身与当时这一单，' +
      '不改合同额与桌数、不改定金尾款、不替企业客户缴尾款，' +
      '回款仍走宴会团餐原来那条路，一个月后回看当时与眼下对照。' +
      '</div>';
    _ch387bKinds.forEach(function (kind) {
      var step = view.steps[kind];
      var confirming = _ch387bConfirm.indexOf(kind + ':' + sel.id + ':') === 0;
      html += '<div style="display:flex;flex-wrap:wrap;min-width:0">';
      if (confirming) {
        html += '<span style="flex:1 1 220px;min-width:0;margin:4px 0;' +
          'overflow-wrap:anywhere">真要给' + _ch387bEsc(sel.guestName) +
          '这一单' + step.kindName + '吗？一共 ' +
          _ch387bMoney(step.totalYuan) + '，钱从公司现金出。</span>';
        html += '<button type="button" data-ch387b-act="yes|' + kind + '|' +
          _ch387bEsc(encodeURIComponent(sel.id)) + '" style="' +
          _ch387bBtnStyle(false, true) + '">¥ 就这样办</button>';
        html += '<button type="button" data-ch387b-act="no" style="' +
          _ch387bBtnStyle(false, false) + '">✦ 再想想</button>';
      } else {
        html += '<button type="button" data-ch387b-act="ask|' + kind + '|' +
          _ch387bEsc(encodeURIComponent(sel.id)) + '"' +
          (step.can ? '' : ' disabled') + ' style="' +
          _ch387bBtnStyle(!step.can, false) + '">¥ ' + step.kindName +
          ' · ' + _ch387bMoney(step.totalYuan) + '</button>';
      }
      html += '</div>';
      html += '<div style="' + _ch387bSubStyle() + ';padding:2px 0">' +
        step.kindName + '，底钱 ' +
        _ch387bMoney(step.baseYuan) + '、跑动花费 ' +
        _ch387bMoney(step.subYuan) + '；' +
        _ch387bEsc(step.why) + '。</div>';
    });
  }
  /* 一个月回看 */
  html += '<div style="' + _ch387bHeadStyle() + '">☰ 一个月回看</div>';
  html += '<div style="margin:4px 0;overflow-wrap:anywhere">' +
    _ch387bEsc(view.review.text) + '</div>';
  if (view.history.length > 6) {
    html += '<div style="' + _ch387bSubStyle() + ';padding:2px 0">' +
      '流水一共 ' + view.history.length + ' 笔，先摆最近 6 笔，还有 ' +
      (view.history.length - 6) + ' 笔更早的没摆出来。</div>';
  }
  view.history.slice(0, 6).forEach(function (e) {
    html += '<div style="' + _ch387bSubStyle() + ';padding:2px 0">' +
      _ch387bEsc(e.text) + '</div>';
  });
  html += '</div>';
  return html;
}
function chain387bBind(root, rerender) {
  if (!root || !root.querySelectorAll) return;
  var done = function (m) {
    _ch387bMsg = m || '';
    if (typeof rerender === 'function') rerender();
    else if (root) { root.innerHTML = chain387bCardHTML(); chain387bBind(root); }
  };
  root.querySelectorAll('[data-ch387b-act]').forEach(function (b) {
    if (b._ch387bBound) return; /* 同一按钮绑两次会点一次办两遍 */
    b._ch387bBound = true;
    b.addEventListener('click', function () {
      var act = String(b.getAttribute('data-ch387b-act') || '');
      var parts = act.split('|');
      var r = null;
      var decode = function (v) {
        try { return decodeURIComponent(v || ''); } catch (e) { return v || ''; }
      };
      if (act === 'more') {
        _ch387bShowAll = !_ch387bShowAll;
        done('');
        return;
      } else if (parts[0] === 'sel') {
        _ch387bSelId = decode(parts[1]);
        _ch387bConfirm = '';
        done('');
        return;
      } else if (parts[0] === 'ask') {
        r = chain387bHelp(decode(parts[2]), parts[1]);
        if (!r || !r.needConfirm) _ch387bConfirm = '';
      } else if (parts[0] === 'yes') {
        r = chain387bHelp(decode(parts[2]), parts[1], true,
          { founderConfirmed: true });
        _ch387bConfirm = '';
      } else if (act === 'no') {
        _ch387bConfirm = '';
        done('先不办，钱还留在公司现金里，后厨照常排、尾款照常等。');
        return;
      }
      done(r && r.msg);
    });
  });
}
/* 总部总览挂载：整张卡摆到眼前，办完事重画。 */
function chain387bMount(el, rerender) {
  if (!el || typeof document === 'undefined' || !document.createElement) return false;
  var card = document.createElement('div');
  card.className = 'miniCard glass';
  card.style.marginBottom = '12px';
  card.innerHTML = '<h4>团餐大单怎么传到账上</h4><div id="chain387bCardBox"></div>';
  el.appendChild(card);
  var box = card.querySelector ? card.querySelector('#chain387bCardBox') : null;
  if (!box) return false;
  var draw = function () {
    box.innerHTML = chain387bCardHTML();
    chain387bBind(box, typeof rerender === 'function' ? rerender : draw);
  };
  draw();
  return true;
}
/* ================= 团餐大单怎么传到账上结束 v3.87 ================= */
