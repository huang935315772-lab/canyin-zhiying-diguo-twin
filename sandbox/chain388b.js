/* ================= 水电账单怎么传到账上（sandbox/chain388b.js）v3.88 =================
 * 跨系统完整链新一条：把一家店一张水电燃气账单一路摆
 * 到账上——哪家店哪段日子、用了多少度电多少吨水多少
 * 立方米气、五项各多少钱哪头占大，跟这段日子营收比占
 * 几成、比上一张账单涨了跌了，到期哪天、待付多少、
 * 逾期几天、压着公司现金多少，查表查漏与错峰用能两
 * 头机会成本摆清，供电自来水燃气公司、店长后厨、总
 * 部财务、客人谁和谁连着，一张卡看清；老板亲手选一
 * 件办，钱真从公司现金出、留单号凭证；一个月后回看
 * 当时与眼下对照（下一张账单出来了就对照新账）。水
 * 电看着是小钱，天天转的冷柜空调灶台洗碗机加起来，
 * 一个月就是一笔实打实的现金支出，漏水漏气跑冒滴漏
 * 还会悄悄把账单抬高。
 *   ① 链条只读现账：账单只窥视三表账簿那本账原格
 *      （店名、计量起止、五项用量与金额、账单额、待
 *      付、到期日、付没付）；门店只窥视门店原格（店
 *      况、一天营收、健康分、座位数）算占营收几成。
 *      绝不调会补种子、会清洗的入口（三表账簿的入口
 *      一调就清洗），账簿还没开通、还没出账单就明说
 *      暂缺，不拿预估冒充账单、不替别家的账落键。哪
 *      一项没记到账单上就明说那一项暂缺，不编用量；
 *      日营收没登记就明说占营收几成暂缺；上一张账单
 *      没有就明说没得比，不编涨跌。账单额只摆数，付
 *      账仍走三表账簿原来那条路，这一笔不替付账单、
 *      不在两处算同一笔钱。
 *   ② 亲手干预两件，选一件办：查表查漏一轮（请人
 *      逐表核对读数、查水管阀门冷柜门封灶台火头跑冒
 *      滴漏，办事底钱加照账单额算的跑动花费，封
 *      顶），或错峰用能排班（店长把备菜洗碗制冰挪到
 *      客流低谷、空调冷柜时段排开，底钱加照账单额算
 *      的花费，封顶）。先问一句、确认了才真办。钱只
 *      从公司现金一处出（misc 科目、挂这家门店编
 *      号），单号凭证留一笔。这一笔只记干预本身与办
 *      时快照：当时账单额、电费水费燃气费、到期日，
 *      往后回看与眼下对照。不改账单额与用量、不改到
 *      期日、不替付账单（付账仍走三表账簿原来那条
 *      路，同一笔钱不在两处算）、不保证下一张账单一
 *      定降，没被选中的账单与门店一分一毫不动。这与
 *      付账分工：付不付、何时付在三表账簿那页定，这
 *      一件是老板亲手盯账单传到账上这一截、只记账回
 *      看，不叠加成效。
 *   ③ 防重复花钱：同一家门店隔三十天再办下一回
 *      （两件合算冷却，换一张账单也算同一家店）。这
 *      张账单已经付清、门店没在营业、账单额暂缺、现
 *      金不够，整笔不动并明说为什么。大额另过既有重
 *      大事项核对，没确认之前一分钱不动。
 *   ④ 一个月回看只读现账：每笔记录办时各环读数对眼
 *      下同一张账单各环读数（账单付清了、账上找不着
 *      了就明说眼下暂缺），满没满一个月、哪天回看摆
 *      明；近一个月与再往前一个月办过几回、共花多少
 *      对照。只看变化、不把变化都算到这一笔头上。不
 *      另记一份账。
 * 状态挂 GAME.state.cross.chain388b（随全量克隆进存
 * 档，格式仍为 1），懒种子：只看卡、看链条、选账单
 * 都不落键，第一次真确认干预才落键；旧档没有这一格
 * 照常打开，开局零变化。读档清洗只认白名单字段：记
 * 录须种类对、门店与账单编号样子对、账单额样子对、
 * 电费水费燃气费与到期日子样子对、办事花费照规矩重
 * 算对平、单号样子对且单号里的日子与记录日子对得
 * 上、日子不在往后，重复单号只留一笔；先按日子新旧
 * 排好再留最近六十笔，公司流水里对得上凭证的先留，
 * 假记录挤不掉真记录；同一家店挨得比三十天还近的后
 * 到记录不留；每家店上回日子与次数一律由留下的记录
 * 现算，单独塞进来的假日子不算数、堵不了真干预。文
 * 案只写游戏世界里的事，日期一律年月日，按钮不小于
 * 44px、带字带形，深玻璃面板浮在城市之上；行与按钮
 * 都能折行、不写死不换行，窄处也不重叠不裁切。
 * 集成（集成组）：
 *   - 拼版清单加本文件一块，并同步 twin 仓库 sandbox/
 *     镜像再拼版；排在 chain387b.js 之后（三表账簿与
 *     门店名单都守卫读取，未拼入也不报错：读不到明说
 *     暂缺）；区块头尾标记见文件首尾两行；加块时同步
 *     把前一区块的 end 改成本文件区块头，本文件区块
 *     end 写后一区块头；
 *   - 挂载：总部总览或财务页加独立容器 chain388bBox，
 *     再 chain388bMount(容器) 一行（第二个参数可给整
 *     页重画回调，不给则卡内自重画）；或
 *     chain388bCardHTML() 摆卡 + chain388bBind(root,
 *     rerender) 绑按钮；
 *   - 读档后调 chain388bRestore(存档里的
 *     cross.chain388b，旧档传 undefined 清残留），与
 *     chain387bRestore 同处调用，save.js 照同法加一行
 *     chain388b（登记表加 chain388b: 1 豁免、恢复行
 *     照 chain387b 那行抄，函数不在场时走
 *     _saveForceSubkey 兜底）。只读看现状调
 *     chain388bView()（可传账单 id 选一张）。动作入
 *     口：chain388bHelp(账单id, 'leak'|'shift') 先问
 *     一句、chain388bHelp(账单id, 种类, true) 确认真
 *     办，或统一走 chain388bAct('leak'|'shift', 账单
 *     id, confirmed)。
 * 函数名查重：chain388b / _ch388b 前缀在 sandbox 内无
 * 重名（2026-12-18 grep 核过，node_modules 除外）。 */
var _ch388bParams = {
  coolDays: 30,           /* 同一家门店隔这么久再办下一回 */
  windowDays: 30,         /* 回看对照：近一个月对再往前一个月 */
  entryCap: 60,           /* 干预记录留最近这么多笔 */
  leak: { baseYuan: 900, revPct: 0.02, capYuan: 4000 },
  shift: { baseYuan: 700, revPct: 0.015, capYuan: 3500 },
  topRows: 8,             /* 卡上摆最近到期的这么多张账单 */
};
var _ch388bKinds = ['leak', 'shift'];
var _ch388bKindNames = { leak: '查表查漏一轮', shift: '错峰用能排班' };
var _ch388bLineNames = { elec: '电费', water: '水费', gas: '燃气费',
  sewage: '污水处理费', garbage: '垃圾处理费' };
var _ch388bSelId = '';    /* 卡上点选的账单，只存页面变量 */
var _ch388bMsg = '';
var _ch388bConfirm = '';  /* 先问一句时记下种类与账单，只记在眼前 */
var _ch388bShowAll = false; /* 名单展开全部账单，只存页面变量 */

/* ---------- 小工具 ---------- */
function _ch388bEsc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
  });
}
function _ch388bNum(v, lo, hi, dft) {
  var n = +v;
  if (!isFinite(n)) return dft;
  return Math.max(lo, Math.min(hi, n));
}
function _ch388bRound1(n) { return Math.round((+n || 0) * 10) / 10; }
function _ch388bDay() {
  try {
    var d = +GAME.state.time.day;
    if (isFinite(d) && d >= 1 && d <= 100000) return Math.floor(d);
  } catch (e) {}
  try { return (typeof gDay !== 'undefined' && isFinite(+gDay)) ? Math.floor(+gDay) : 214; }
  catch (e) { return 214; }
}
/* 日历锚点：第 1 天 = 2026年5月4日（store.js 唯一来源） */
function _ch388bDate(day) {
  try { if (typeof fmtDate === 'function') return fmtDate(day); } catch (e) {}
  var dt = new Date(2026, 4, 4 + (Math.floor(day) - 1));
  return dt.getFullYear() + '年' + (dt.getMonth() + 1) + '月' + dt.getDate() + '日';
}
function _ch388bYmd(day) {
  var dt = new Date(2026, 4, 4 + (Math.floor(day) - 1));
  try { if (typeof gameDate === 'function') dt = gameDate(day); } catch (e) {}
  return dt.getFullYear() + String(dt.getMonth() + 1).padStart(2, '0') +
    String(dt.getDate()).padStart(2, '0');
}
function _ch388bMoney(yuan) {
  var n = Math.round(+yuan || 0);
  return (n < 0 ? '-¥' : '¥') + Math.abs(n).toLocaleString('zh-CN');
}
function _ch388bState() {
  try {
    return (typeof GAME !== 'undefined' && GAME && GAME.state &&
      typeof GAME.state === 'object') ? GAME.state : null;
  } catch (e) { return null; }
}
function _ch388bIsObj(v) { return !!v && typeof v === 'object' && !Array.isArray(v); }
/* 账上读到的数：是有限非负数才认，读不到返回 null（暂缺，不编） */
function _ch388bReadNum(v, cap) {
  var n = +v;
  if (v == null || !isFinite(n) || n < 0) return null;
  return Math.min(n, cap == null ? 1000000000000 : cap);
}
function _ch388bCash() {
  var st = _ch388bState();
  var c = st && st.money ? st.money.cash : null;
  return (typeof c === 'number' && isFinite(c)) ? c : null;
}
function _ch388bReject(reason, msg, extra) {
  var r = { ok: false, reason: reason, msg: msg };
  if (extra) Object.keys(extra).forEach(function (k) { r[k] = extra[k]; });
  _ch388bMsg = msg;
  return r;
}
function _ch388bKindId(v) {
  if (_ch388bKinds.indexOf(v) >= 0) return v;
  var hit = null;
  _ch388bKinds.forEach(function (k) {
    if (_ch388bKindNames[k] === v) hit = k;
  });
  return hit;
}
function _ch388bBadId(id) {
  return id == null || String(id) === '' || String(id) === '__proto__' ||
    String(id) === 'constructor' || String(id) === 'prototype';
}
/* 办事花费：底钱加照账单额算的跑动花费，封顶；清洗
 * 时照同一规矩重算对平。 */
function _ch388bCost(kind, totalYuan) {
  var kp = _ch388bParams[kind];
  var rev = Math.max(0, Math.round(+totalYuan || 0));
  var sub = Math.round(rev * kp.revPct / 100) * 100;
  var total = Math.min(kp.capYuan, kp.baseYuan + sub);
  return { baseYuan: kp.baseYuan, subYuan: total - kp.baseYuan,
    totalYuan: total };
}

/* ---------- 状态：懒种子只看不落键、坏档清洗 ---------- */
function _ch388bHasState() {
  try {
    return !!(typeof GAME !== 'undefined' && GAME.state && GAME.state.cross &&
      GAME.state.cross.chain388b &&
      typeof GAME.state.cross.chain388b === 'object' &&
      !Array.isArray(GAME.state.cross.chain388b));
  } catch (e) { return false; }
}
function _ch388bBlank(today) {
  var stores = {};
  try { Object.setPrototypeOf(stores, null); } catch (e) {}
  return { v: 1, seq: 0, engagedDay: today, stores: stores, entries: [], agg: [] };
}
function _ch388bNextSeq(st0) {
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
 * 件、当时账单额多少；清洗留记录时这类先留。 */
function _ch388bJournalVerified() {
  var hits = [];
  var st = _ch388bState();
  var journal = st && st.money ? st.money.journal : null;
  if (!Array.isArray(journal)) return hits;
  journal.forEach(function (e) {
    if (!e || typeof e !== 'object') return;
    var memo = String(e.memo || '');
    var kind = memo.indexOf('查表查漏一轮 ') === 0 ? 'leak'
      : memo.indexOf('错峰用能排班 ') === 0 ? 'shift' : '';
    if (!kind) return;
    var m = /SD-(\d{8})-(\d{3,9})(?!\d)/.exec(memo);
    if (!m) return;
    var revM = / 账单额 ¥([\d,]+)（单号 /.exec(memo);
    var biz = (e.bizRef && typeof e.bizRef === 'object' &&
      !Array.isArray(e.bizRef)) ? e.bizRef : null;
    if (!biz || biz.type !== 'chain388b' || biz.id == null) return;
    hits.push({
      docNo: m[0], kind: kind,
      day: Math.floor(_ch388bNum(e.day, 0, 100000, 0)),
      amountYuan: Math.round(-_ch388bNum(e.amountC, -10000000000000, 0, 0) / 100),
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
    if (!biz || biz.type !== 'chain388b' || biz.id == null) return;
    var amt = _ch388bNum(e.amountC, 0, 10000000000000, 0);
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
function _ch388bJournalCovered(day) {
  var st = _ch388bState();
  var money = st && _ch388bIsObj(st.money) ? st.money : null;
  if (!money || !Array.isArray(money.journal)) return false;
  try {
    if (typeof LEDGER === 'undefined' || !LEDGER ||
        typeof LEDGER.post !== 'function') return false;
  } catch (e) { return false; }
  var dropped = +money.journalDroppedDay;
  return !(isFinite(dropped) && dropped >= day);
}
/* 坏档清洗：只认白名单字段。记录须种类对、门店与账单
 * 编号样子对、账单额样子对、电费水费燃气费与到期日
 * 子样子对、办事花费照规矩重算对平、单号样子对且单
 * 号里的日子与记录日子对得上、日子不在往后。合格记
 * 录先全筛出来再排新旧截断，前面堆多少垃圾也挤不掉
 * 真记录；重复单号在流水验真排序之后才去重，同单号
 * 优先留流水对得上的那笔。同一家店挨得比三十天还近
 * 的后到记录不留；每家店上回日子与次数由留下的记录
 * 现算，单独塞的假日子不算数。只清洗已有状态，不给
 * 旧档添格。 */
function _ch388bClean(st) {
  if (!st || typeof st !== 'object' || Array.isArray(st)) return null;
  var today = _ch388bDay();
  var P = _ch388bParams;
  var hits = _ch388bJournalVerified();
  var entries = [];
  (Array.isArray(st.entries) ? st.entries : [])
    .forEach(function (o) {
      if (!o || typeof o !== 'object' || Array.isArray(o)) return;
      var kind = _ch388bKindId(o.kind);
      if (!kind || _ch388bBadId(o.storeId) || _ch388bBadId(o.billId)) return;
      var totalBefore = Math.round(_ch388bNum(o.totalBefore, 0, 100000000, 0));
      if (!(totalBefore > 0)) return;
      var amt = function (v) {
        if (v == null) return null;
        var n = _ch388bNum(v, -1, 100000000, -1);
        return n >= 0 ? Math.round(n) : undefined;
      };
      var elec = amt(o.elecBefore), water = amt(o.waterBefore),
        gas = amt(o.gasBefore);
      if (elec === undefined || water === undefined || gas === undefined) return;
      var cost = _ch388bCost(kind, totalBefore);
      if (Math.round(_ch388bNum(o.baseYuan, 0, 1e12, 0)) !== cost.baseYuan ||
          Math.round(_ch388bNum(o.subYuan, 0, 1e12, 0)) !== cost.subYuan ||
          Math.round(_ch388bNum(o.totalYuan, 0, 1e12, 0)) !== cost.totalYuan) return;
      var day = Math.round(_ch388bNum(o.day, 0, 100000, 0));
      if (!(day >= 1) || day > today) return;
      var dueDay = null;
      if (o.dueDayBefore != null) {
        var dn = _ch388bNum(o.dueDayBefore, -1, 100000, -1);
        if (!(dn >= day - 366) || dn > day + 60 || Math.round(dn) !== dn) return;
        dueDay = Math.round(dn);
      }
      var docNo = String(o.docNo || '');
      var m = /^SD-(\d{8})-(\d{3,9})$/.exec(docNo);
      if (!m || m[1] !== _ch388bYmd(day)) return;
      entries.push({
        id: 'chain388b-' + (+m[2]), docNo: docNo, kind: kind,
        kindName: _ch388bKindNames[kind],
        storeId: String(o.storeId),
        storeName: String(o.storeName || '门店').slice(0, 60),
        billId: String(o.billId).slice(0, 80),
        totalBefore: totalBefore,
        elecBefore: elec, waterBefore: water, gasBefore: gas,
        dueDayBefore: dueDay,
        baseYuan: cost.baseYuan, subYuan: cost.subYuan,
        totalYuan: cost.totalYuan,
        day: day, basis: String(o.basis || '').slice(0, 240),
        seqNo: +m[2], verified: false,
      });
    });
  /* 公司流水一笔只认一笔记录：认领绑流水上的 bizRef
   * （门店编号对上）加单号、日子、金额、摘要里的种类
   * 与账单额，假记录换一家店、换个种类抢不到真记录那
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
    return e.verified || !_ch388bJournalCovered(e.day);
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
  var _st425 = _ch388bState();
  var _mo425 = _st425 && _ch388bIsObj(_st425.money) ? _st425.money : null;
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
      Math.round(_ch388bNum(st.engagedDay, 0, 100000, 0))),
    stores: storeRecs, entries: entries, agg: _agg425,
  };
}
function _ch388bPeek() {
  if (!_ch388bHasState()) return null;
  try {
    var clean = _ch388bClean(GAME.state.cross.chain388b);
    if (clean) GAME.state.cross.chain388b = clean;
    return clean;
  } catch (e) { return null; }
}
function _ch388bEnsure() {
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return null;
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object' ||
      Array.isArray(GAME.state.cross)) {
    GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  if (!_ch388bHasState()) GAME.state.cross.chain388b = _ch388bBlank(_ch388bDay());
  return _ch388bPeek();
}
/* 读档后以存档为准：传存档里的 chain388b，旧档传
 * undefined 删掉残留，不串档。 */
function chain388bRestore(saved) {
  if (arguments.length === 0) return _ch388bPeek();
  _ch388bMsg = ''; _ch388bConfirm = ''; _ch388bSelId = '';
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return null;
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object' ||
      Array.isArray(GAME.state.cross)) {
    GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  if (saved && typeof saved === 'object' && !Array.isArray(saved)) {
    GAME.state.cross.chain388b =
      _ch388bClean(JSON.parse(JSON.stringify(saved)));
  } else {
    delete GAME.state.cross.chain388b;
  }
  return _ch388bPeek();
}

/* ---------- 读现账（只读，不落键、不替别家的账落键） ---------- */
/* 三表账簿那本账原格窥视：账簿还没开通返回 null 明说
 * 暂缺，绝不调三表账簿入口（那入口一调就清洗）。 */
function _ch388bBills() {
  var st = _ch388bState();
  var cross = st && _ch388bIsObj(st.cross) ? st.cross : null;
  var ut = cross && _ch388bIsObj(cross.utility354) ? cross.utility354 : null;
  if (!ut || !Array.isArray(ut.bills)) return null;
  return ut.bills;
}
function _ch388bStores() {
  var st = _ch388bState();
  var list = st && _ch388bIsObj(st.stores) ? st.stores.list : null;
  if (!Array.isArray(list)) return null;
  var byId = Object.create(null);
  list.slice(0, 1000).forEach(function (s) {
    if (_ch388bIsObj(s) && !_ch388bBadId(s.id)) byId[String(s.id)] = s;
  });
  return byId;
}
/* 一张账单眼下这一串：计量用量→五项金额→占营收几
 * 成→到期待付压现金。读不到的环明说暂缺，不编。 */
function _ch388bRow(b, storeById, today, prevTotal) {
  var store = storeById ? storeById[String(b.storeId)] || null : null;
  var lines = {};
  (Array.isArray(b.lines) ? b.lines.slice(0, 10) : []).forEach(function (l) {
    if (!_ch388bIsObj(l) || !_ch388bLineNames[l.kind] || lines[l.kind]) return;
    var usage = _ch388bReadNum(l.usage, 1000000);
    var amount = _ch388bReadNum(l.amountYuan, 100000000);
    lines[l.kind] = {
      kind: l.kind, name: _ch388bLineNames[l.kind],
      unit: String(l.unit || '').slice(0, 10),
      usage: usage == null ? null : Math.round(usage * 100) / 100,
      amountYuan: amount == null ? null : Math.round(amount),
      supplier: String(l.supplier || '').slice(0, 40),
    };
  });
  var lineSum = null;
  Object.keys(lines).forEach(function (k) {
    if (lines[k].amountYuan != null) {
      lineSum = (lineSum || 0) + lines[k].amountYuan;
    }
  });
  var total = _ch388bReadNum(b.totalYuan, 100000000);
  total = total > 0 ? Math.round(total)
    : (lineSum > 0 ? lineSum : null);
  var diff = _ch388bReadNum(b.diffYuan, 100000000);
  diff = diff == null ? null : Math.round(diff);
  var startDay = _ch388bReadNum(b.periodStartDay, 100000);
  var endDay = _ch388bReadNum(b.periodEndDay, 100000);
  startDay = startDay == null ? null : Math.round(startDay);
  endDay = endDay == null ? null : Math.round(endDay);
  var days = (startDay != null && endDay != null && endDay >= startDay)
    ? endDay - startDay + 1 : null;
  var issuedDay = _ch388bReadNum(b.issuedDay, 100000);
  issuedDay = issuedDay == null ? null : Math.round(issuedDay);
  var dueDay = _ch388bReadNum(b.dueDay, 100000);
  dueDay = dueDay == null ? null : Math.round(dueDay);
  var status = ['unpaid', 'paid'].indexOf(b.status) >= 0 ? b.status : null;
  var paidDay = _ch388bReadNum(b.paidDay, 100000);
  paidDay = paidDay > 0 ? Math.round(paidDay) : null;
  var revenue = store ? _ch388bReadNum(store.revenue, 100000000) : null;
  revenue = revenue > 0 ? Math.round(revenue) : null;
  var overdueDays = (status === 'unpaid' && dueDay != null && today > dueDay)
    ? today - dueDay : 0;
  var row = {
    id: String(b.id), rawId: b.id,
    storeId: String(b.storeId), rawStoreId: b.storeId,
    storeName: String(b.storeName ||
      (store && store.name) || '门店').slice(0, 60),
    city: String(b.city || (store && store.city) || '').slice(0, 20),
    periodStartDay: startDay, periodEndDay: endDay, days: days,
    issuedDay: issuedDay, dueDay: dueDay,
    status: status,
    statusTxt: status === 'paid' ? '已经付清'
      : status === 'unpaid'
        ? (overdueDays > 0 ? '逾期 ' + overdueDays + ' 天没付' : '待付')
        : '付没付暂缺',
    lines: lines, total: total, diffYuan: diff,
    prevTotal: prevTotal > 0 ? Math.round(prevTotal) : null,
    paidDay: paidDay, overdueDays: overdueDays,
    voucherNo: String(b.voucherNo || '').slice(0, 40),
    storeKnown: !!store,
    storeOpen: store ? (!store.status || store.status === '营业中') : null,
    storeStatus: store ? String(store.status || '营业中').slice(0, 20) : '',
    storeRevenue: revenue,
    storeHealth: store ? _ch388bReadNum(store.health, 100) : null,
    revSharePct: (total != null && revenue != null && days)
      ? _ch388bRound1(total / (revenue * days) * 100) : null,
    helpCount: 0, lastDay: 0, lastTxt: '', nextDay: 0, nextTxt: '',
    missing: [],
  };
  row.storeHealth = row.storeHealth == null
    ? null : Math.round(row.storeHealth);
  if (total == null) row.missing.push('账单额');
  if (!lines.elec) row.missing.push('电费这一项');
  if (!lines.water) row.missing.push('水费这一项');
  if (!lines.gas) row.missing.push('燃气费这一项');
  if (dueDay == null) row.missing.push('到期日');
  if (revenue == null) row.missing.push('这家店一天营收');
  return row;
}

/* 干预一回的账：照账单额算办事花费，能不能办、为什
 * 么不能，都在这里说清。 */
function _ch388bStep(row, kind, today, cash) {
  var cost = row && row.total > 0
    ? _ch388bCost(kind, row.total)
    : { baseYuan: _ch388bParams[kind].baseYuan, subYuan: 0, totalYuan: 0 };
  var why = '';
  if (!row) why = '没认出这是哪一张账单';
  else if (row.status === 'paid') {
    why = row.storeName + '这张账单已经付清了，下一张账单出来再看，先不用花这笔钱';
  } else if (row.status !== 'unpaid') {
    why = '这张账单付没付暂缺，先等账记清楚，不凭空花钱';
  } else if (row.storeOpen === false) {
    why = row.storeName + '眼下没在营业（' + row.storeStatus +
      '），只剩冷柜照明在转，先不用花这笔钱';
  } else if (row.total == null) {
    why = '这张账单账单额暂缺，先等账记进来，不凭空花钱';
  } else if (row.nextDay > today) {
    why = '上回' + row.lastTxt + '刚给这家店办过，' +
      row.nextTxt + '之后再办下一回';
  } else if (cash == null) why = '公司现金的账还没对上，先不办';
  else if (cash < cost.totalYuan) {
    why = '这一回要花 ' + _ch388bMoney(cost.totalYuan) +
      '，公司现金只有 ' + _ch388bMoney(cash) + '，还差 ' +
      _ch388bMoney(cost.totalYuan - cash);
  }
  return {
    kind: kind, kindName: _ch388bKindNames[kind],
    baseYuan: cost.baseYuan, subYuan: cost.subYuan,
    totalYuan: cost.totalYuan,
    can: !why, why: why || '现在就可以办',
  };
}
/* 选中账单的链条逐环摆：每一环读数与一句话，读不到
 * 明说暂缺；机会成本与四方关系各占一环。 */
function _ch388bChain(row, group) {
  var steps = [];
  if (!row) return steps;
  var lineTxt = function (k) {
    var l = row.lines[k];
    if (!l) return _ch388bLineNames[k] + '暂缺';
    return l.name + (l.usage != null
        ? '用了约 ' + l.usage.toLocaleString('zh-CN') + ' ' + l.unit : '用量暂缺') +
      (l.amountYuan != null ? '、' + _ch388bMoney(l.amountYuan) : '、金额暂缺');
  };
  /* 一、这张账单多大 */
  steps.push({ key: 'bill', label: '一、这张账单多大',
    known: row.total != null,
    value: row.total == null ? '暂缺' : _ch388bMoney(row.total),
    text: row.storeName +
      (row.periodStartDay != null && row.periodEndDay != null
        ? _ch388bDate(row.periodStartDay) + '至' +
          _ch388bDate(row.periodEndDay) +
          (row.days ? '共 ' + row.days + ' 天' : '') + '的账单'
        : '计量日子暂缺的账单') +
      (row.total != null
        ? '，一共 ' + _ch388bMoney(row.total) : '，账单额暂缺') +
      (row.issuedDay != null ? '，' + _ch388bDate(row.issuedDay) + '出账' : '') +
      (row.dueDay != null ? '，' + _ch388bDate(row.dueDay) + '到期' : '，到期日暂缺') +
      '，眼下' + row.statusTxt +
      (row.status === 'paid' && row.paidDay
        ? '（' + _ch388bDate(row.paidDay) + '付的）' : '') + '。' +
      (row.prevTotal != null && row.total != null
        ? '上一张账单 ' + _ch388bMoney(row.prevTotal) + '，这一张' +
          (row.total > row.prevTotal
            ? '贵了 ' + _ch388bMoney(row.total - row.prevTotal)
            : row.total < row.prevTotal
              ? '便宜了 ' + _ch388bMoney(row.prevTotal - row.total)
              : '跟上一张一样') +
          '——贵了先看是客流旺了、天气热了空调转得多，还是哪儿在漏。'
        : '这家店上一张账单暂缺，这一回没得比，不编涨跌。') });
  /* 二、电水气哪头占大 */
  var big = null;
  Object.keys(row.lines).forEach(function (k) {
    var l = row.lines[k];
    if (l.amountYuan != null && (!big || l.amountYuan > big.amountYuan)) big = l;
  });
  steps.push({ key: 'lines', label: '二、电水气哪头占大',
    known: !!big,
    value: big ? big.name + ' ' + _ch388bMoney(big.amountYuan) : '暂缺',
    text: [lineTxt('elec'), lineTxt('water'), lineTxt('gas'),
        lineTxt('sewage'), lineTxt('garbage')].join('；') + '。' +
      (big && row.total
        ? '最占大头的是' + big.name + '，约占整张账单 ' +
          _ch388bRound1(big.amountYuan / row.total * 100) + '%。'
        : '哪头占大先看不了，不编。') +
      '电是冷柜冷冻空调照明厨房洗碗一起转出来的，客人越多、' +
      '天气越热、设备越老，转得越久；水是厨房餐具卫生间清洁四处用的，' +
      '一处水管阀门漏着，账单上就是天天多几吨；' +
      '燃气随灶台火力走，火头没调好、空烧着，气就白跑。' +
      (row.storeHealth != null
        ? '这家店店况眼下 ' + row.storeHealth + ' 分，' +
          (row.storeHealth < 70
            ? '设备偏老，同样客流用电更费，查漏时顺带看冷柜门封与空调。'
            : '设备还算新，账单贵了先查用量与漏损。')
        : '这家店店况暂缺，设备老不老先看不了。') });
  /* 三、跟营收比占几成 */
  steps.push({ key: 'share', label: '三、跟营收比占几成',
    known: row.revSharePct != null,
    value: row.revSharePct == null ? '暂缺'
      : '约占营收 ' + row.revSharePct + '%',
    text: row.revSharePct == null
      ? '这家店一天营收暂缺，这张账单占营收几成先算不了，不拿别家店冒充；' +
        '水电燃气是开门就花的钱，营收旺时摊得薄，营收淡时同一张账单就压利润。'
      : '这家店寻常一天营收约 ' + _ch388bMoney(row.storeRevenue) +
        (row.days ? '，这 ' + row.days + ' 天营收约 ' +
          _ch388bMoney(row.storeRevenue * row.days) : '') +
        '，这张账单约占营收 ' + row.revSharePct + '%。' +
        '水电燃气是开门就花的钱：冷柜空调不停转，营收旺时摊得薄，' +
        '营收淡了、客流少了，账单降不了多少，同一张账单就压利润；' +
        '反过来账单跟着营收一起涨，多半是生意旺，不是浪费，' +
        '账单涨了营收没涨，才要查漏查空烧。' });
  /* 四、到期付清压现金 */
  var payText;
  if (row.status === 'paid') {
    payText = '这张账单已经付清' +
      (row.paidDay ? '（' + _ch388bDate(row.paidDay) + '付的）' : '') +
      '，钱真从公司现金出去了，付账走的是三表账簿原来那条路，' +
      '这一串只对照、不重复算。下一张账单出来再看用量降没降。';
  } else if (row.diffYuan == null) {
    payText = '这张账单待付多少暂缺，压着多少现金先看不了，不编；' +
      (row.dueDay != null ? _ch388bDate(row.dueDay) + '到期，' : '') +
      '到期不付，供电自来水燃气公司先催缴，拖久了影响这家店信用与供气供电。';
  } else {
    payText = '待付 ' + _ch388bMoney(row.diffYuan) +
      (row.dueDay != null
        ? '，' + _ch388bDate(row.dueDay) + '到期' +
          (row.overdueDays > 0 ? '，已经逾期 ' + row.overdueDays + ' 天' : '')
        : '，到期日暂缺') +
      '。付清那天钱从公司现金整笔出，付账走三表账簿原来那条路，' +
      '这一笔干预不替付、不重复算。到期拖着不付，' +
      '供电自来水燃气公司先催缴，拖久了滞纳、限供、停供都可能来，' +
      '店里没水没电没气就开不了门，省下的现金换的是停业风险。' +
      '公司现金眼下 ' +
      (group && group.cashYuan != null
        ? _ch388bMoney(group.cashYuan) : '暂缺') + '。';
  }
  steps.push({ key: 'pay', label: '四、到期付清压多少现金',
    known: row.diffYuan != null || row.status === 'paid',
    value: row.status === 'paid' ? '已付清'
      : row.diffYuan == null ? '暂缺' : '待付 ' + _ch388bMoney(row.diffYuan),
    text: payText });
  /* 五、省一截的机会成本 */
  var leakCost = row.total > 0
    ? _ch388bCost('leak', row.total).totalYuan : null;
  var shiftCost = row.total > 0
    ? _ch388bCost('shift', row.total).totalYuan : null;
  steps.push({ key: 'save', label: '五、查漏与错峰哪头划算',
    known: leakCost != null,
    value: leakCost != null ? '查漏 ' + _ch388bMoney(leakCost) : '暂缺',
    text: leakCost == null
      ? '这张账单账单额暂缺，查表查漏与错峰用能哪头划算先算不了；' +
        '现金先留在公司账上，等账单额记进来再比。'
      : '亲手查表查漏一轮眼下要花 ' + _ch388bMoney(leakCost) +
        ' 办事费，请人逐表核对读数、查水管阀门冷柜门封灶台火头，' +
        '换的是跑冒滴漏早发现、下一张账单少一截冤枉钱；' +
        '错峰用能排班花 ' + _ch388bMoney(shiftCost) +
        '，便宜些，店长把备菜洗碗制冰挪到客流低谷、空调冷柜时段排开，' +
        '换的是高峰少开几台设备、员工忙得过来。' +
        '什么都不办，漏照样漏、空烧照样烧，下一张账单照样来；' +
        '查漏费跟账单额比约是 ' +
        _ch388bRound1(leakCost / row.total * 100) +
        '%，漏一处水管一个月多花的往往不止这一笔。' +
        '哪头划算，看哪一项占大头、比上一张贵了多少、店况新不新、现金眼下紧不紧。' });
  /* 六、四方关系 */
  steps.push({ key: 'people', label: '六、供电水气公司、店长后厨、总部财务、客人谁连着谁',
    known: true, value: row.storeName,
    text: '供电自来水燃气公司按表计量出账，读数准不准、单价多少他说了算，' +
      '到期不付他催缴限供；店长后厨天天开冷柜空调灶台洗碗机，' +
      '关不关空烧、漏了报不报修、备菜洗碗排不排开，在他手里；' +
      '客人来得越多、坐得越久，空调洗碗用水跟着涨，账单跟着营收一起动；' +
      '总部财务盯到期日与待付金额，老板亲手定查漏还是错峰、这一笔钱花不花。' +
      '账单先动的是表上的用量，跟着动的是五项金额与占营收几成，' +
      '再往后才是到期付清压多少现金；店长日常关得勤、报修快，' +
      '账单就传不到账上。' });
  return steps;
}

/* ---------- 一个月回看：办时各环读数对眼下同一张账单 ---------- */
function _ch388bEntryView(e, rowById, today) {
  var row = rowById[e.billId] || null;
  var dueDay = e.day + _ch388bParams.windowDays;
  var cmp = function (label, before, now) {
    if (before == null && now == null) return '';
    return label + '办时' + (before == null ? '暂缺' : before) +
      '、眼下' + (now == null ? '暂缺' : now);
  };
  var amtNow = function (k) {
    return row && row.lines[k] && row.lines[k].amountYuan != null
      ? _ch388bMoney(row.lines[k].amountYuan) : null;
  };
  var parts = [
    cmp('账单额', _ch388bMoney(e.totalBefore),
      row && row.total != null ? _ch388bMoney(row.total) : null),
    cmp('电费', e.elecBefore == null ? null : _ch388bMoney(e.elecBefore),
      amtNow('elec')),
    cmp('水费', e.waterBefore == null ? null : _ch388bMoney(e.waterBefore),
      amtNow('water')),
    cmp('燃气费', e.gasBefore == null ? null : _ch388bMoney(e.gasBefore),
      amtNow('gas')),
    cmp('这张账单', e.dueDayBefore == null ? null
        : _ch388bDate(e.dueDayBefore) + '到期',
      row ? row.statusTxt : null),
  ].filter(Boolean);
  var text = _ch388bDate(e.day) + '给' + e.storeName + '这张账单' +
    e.kindName + '（单号 ' + e.docNo + '），花了' +
    _ch388bMoney(e.totalYuan) + '；' + parts.join('；') +
    (row ? '' : '；这张账单眼下在账上找不着了，眼下读数暂缺') +
    (today >= dueDay
      ? '。已经满一个月，变化只对照，不都算到这一笔头上。'
      : '。还没满一个月，' + _ch388bDate(dueDay) + '再回看，变化只对照。');
  return {
    docNo: e.docNo, kind: e.kind, kindName: e.kindName,
    storeId: e.storeId, storeName: e.storeName, billId: e.billId,
    totalBefore: e.totalBefore, totalNow: row ? row.total : null,
    elecBefore: e.elecBefore,
    elecNow: row && row.lines.elec ? row.lines.elec.amountYuan : null,
    waterBefore: e.waterBefore,
    waterNow: row && row.lines.water ? row.lines.water.amountYuan : null,
    gasBefore: e.gasBefore,
    gasNow: row && row.lines.gas ? row.lines.gas.amountYuan : null,
    dueDayBefore: e.dueDayBefore,
    statusNow: row ? row.status : null,
    totalYuan: e.totalYuan, day: e.day, dateTxt: _ch388bDate(e.day),
    dueTxt: _ch388bDate(dueDay), due: today >= dueDay,
    text: text,
  };
}
function _ch388bReview(st, rowById, today) {
  var P = _ch388bParams;
  var history = st ? st.entries.map(function (e) {
    return _ch388bEntryView(e, rowById, today);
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
      _ch388bMoney(recent.totalYuan) + '；再往前一个月办过' +
      earlier.count + '回，共花' + _ch388bMoney(earlier.totalYuan) +
      '。每回办时账单额、电费水费燃气费多少，眼下各是多少，都在下面对照。'
    : '近一个月还没亲手给哪张账单查表查漏或错峰用能排班' +
      (earlier.count
        ? '；再往前一个月办过' + earlier.count + '回，共花' +
          _ch388bMoney(earlier.totalYuan) + '。'
        : '；哪张账单比上一张贵得最离谱，就亲手办一回，一个月后回看。');
  return { recent: recent, earlier: earlier, text: text, history: history };
}

/* ---------- 只读现状 ---------- */
function chain388bView(selId) {
  var P = _ch388bParams;
  var today = _ch388bDay();
  var cash = _ch388bCash();
  var st = _ch388bPeek();
  var bills = _ch388bBills();
  var storeById = _ch388bStores();
  var list = bills ? bills.filter(function (b) {
    return _ch388bIsObj(b) && !_ch388bBadId(b.id) && !_ch388bBadId(b.storeId);
  }).slice(0, 1000) : null;
  /* 每家店上一张账单额：同店按出账日子排，前一张的额 */
  var prevById = Object.create(null);
  if (list) {
    var byStore = Object.create(null);
    list.forEach(function (b) {
      var k = String(b.storeId);
      (byStore[k] = byStore[k] || []).push(b);
    });
    Object.keys(byStore).forEach(function (k) {
      var arr = byStore[k].slice().sort(function (a, b2) {
        return (_ch388bReadNum(a.issuedDay, 100000) || 0) -
          (_ch388bReadNum(b2.issuedDay, 100000) || 0);
      });
      arr.forEach(function (b, i) {
        prevById[String(b.id)] = i > 0
          ? _ch388bReadNum(arr[i - 1].totalYuan, 100000000) : null;
      });
    });
  }
  var group = {
    cashYuan: cash,
    billsKnown: !!list,
    billCount: list ? list.length : 0,
    unpaidCount: 0, unpaidYuan: 0, overdueCount: 0, paidCount: 0,
  };
  var rows = (list || []).map(function (b) {
    return _ch388bRow(b, storeById, today, prevById[String(b.id)]);
  });
  rows.forEach(function (r) {
    if (r.status === 'unpaid') {
      group.unpaidCount++;
      if (r.diffYuan != null) group.unpaidYuan += r.diffYuan;
      if (r.overdueDays > 0) group.overdueCount++;
    }
    if (r.status === 'paid') group.paidCount++;
  });
  var rowById = Object.create(null);
  rows.forEach(function (r) {
    rowById[r.id] = r;
    var rec = st && st.stores ? st.stores[r.storeId] : null;
    r.helpCount = rec ? rec.count : 0;
    r.lastDay = rec ? rec.lastDay : 0;
    r.lastTxt = r.lastDay ? _ch388bDate(r.lastDay) : '';
    r.nextDay = r.lastDay ? r.lastDay + P.coolDays : 0;
    r.nextTxt = r.nextDay > today ? _ch388bDate(r.nextDay) : '';
  });
  var rank = function (r) {
    if (r.status === 'unpaid' && r.overdueDays > 0) return 0;
    if (r.status === 'unpaid') return 1;
    if (r.status === 'paid') return 2;
    return 3;
  };
  rows.sort(function (a, b) {
    return rank(a) - rank(b) ||
      (a.dueDay == null ? 100000 : a.dueDay) -
        (b.dueDay == null ? 100000 : b.dueDay) ||
      (b.total || 0) - (a.total || 0);
  });
  var want = selId != null && selId !== '' ? String(selId) : _ch388bSelId;
  var sel = want ? rowById[want] || null : null;
  if (!sel) sel = rows[0] || null;
  var missing = [];
  if (!list) {
    missing.push('三表账簿暂缺，哪张账单最近到期先看不了，不拿预估冒充账单。');
  } else if (!rows.length) {
    missing.push('眼下还没有出过水电燃气账单，这串先空着。');
  }
  if (cash == null) {
    missing.push('公司现金的账还没对上，干预要花多少、够不够付先看不了。');
  }
  if (sel && sel.missing.length) {
    missing.push(sel.storeName + '这张账单的' + sel.missing.join('、') +
      '暂缺，读到多少摆多少，不拿估算数充数。');
  }
  var review = _ch388bReview(st, rowById, today);
  var text;
  if (!rows.length) {
    text = !list
      ? '三表账簿还没对上，水电账单这串先看不了，不编账单额、不编用量。'
      : '眼下还没有出过水电燃气账单，这串先空着，等第一张账单出账再看。';
  } else {
    text = '账单 ' + group.billCount + ' 张，其中待付 ' +
      group.unpaidCount + ' 张、待付共 ' +
      _ch388bMoney(group.unpaidYuan) +
      (group.overdueCount > 0
        ? '，逾期没付的 ' + group.overdueCount + ' 张' : '，没有逾期的') +
      '。眼下看的是' + sel.storeName + '这张账单' +
      (sel.total != null ? '，一共 ' + _ch388bMoney(sel.total) : '，账单额暂缺') +
      (sel.dueDay != null ? '，' + _ch388bDate(sel.dueDay) + '到期' : '') +
      '，' + sel.statusTxt +
      (sel.revSharePct != null ? '，约占营收 ' + sel.revSharePct + '%' : '') +
      '。水电天天转，账单到期整笔压现金。' +
      (cash == null ? '' : '公司现金眼下 ' + _ch388bMoney(cash) + '。');
  }
  return {
    known: rows.length > 0, day: today, dateTxt: _ch388bDate(today),
    cashYuan: cash, group: group,
    rows: rows.slice(0, P.topRows), allRows: rows,
    selId: sel ? sel.id : '', sel: sel,
    chain: sel ? _ch388bChain(sel, group) : [],
    steps: sel ? {
      leak: _ch388bStep(sel, 'leak', today, cash),
      shift: _ch388bStep(sel, 'shift', today, cash),
    } : null,
    history: review.history, review: review,
    missing: missing, text: text,
  };
}

/* ---------- 大额核对（与其它部门同一道门） ---------- */
function _ch388bGate(fee, opts, what) {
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
      _ch388bMoney(fee) + '，没确认之前一分钱不动。',
  };
}
function _ch388bGateRollback(opts) {
  try {
    if (typeof governanceMajorGateRollback === 'function') {
      governanceMajorGateRollback(opts);
    }
  } catch (e) {}
}
function _ch388bGateCommit(opts) {
  try {
    if (typeof governanceMajorGateCommit === 'function') {
      governanceMajorGateCommit(opts);
    }
  } catch (e) {}
}
/* 公司现金一处出口：查漏与错峰的办事费只从这里走，
 * misc 科目、挂这家门店编号。付不出去整笔不动。 */
function _ch388bPayCompany(total, why, storeId) {
  try {
    return !!(typeof GAME !== 'undefined' && GAME.mut && GAME.mut.money &&
      typeof GAME.mut.money.spend === 'function' &&
      GAME.mut.money.spend(total, why,
        { acct: 'misc', bizRef: { type: 'chain388b', id: storeId },
          memo: why }));
  } catch (e) { return false; }
}
/* 付了钱记录却没留住时的退回出口：照原金额退回公司
 * 现金、摘要写清退回与单号，不冒充干预凭证；退不回
 * 去就明说，不装没事。 */
function _ch388bRefundCompany(total, docNo, bizId) {
  try {
    var why = '办事费退回（单号 ' + docNo + '）';
    return !!(typeof GAME !== 'undefined' && GAME.mut && GAME.mut.money &&
      typeof GAME.mut.money.earn === 'function' &&
      GAME.mut.money.earn(total, why,
        { acct: 'misc', bizRef: { type: 'chain388b', id: bizId },
          memo: why }));
  } catch (e) { return false; }
}
/* 付钱后验记录存活：照白名单再收一遍后这张单还在，
 * 才算真办成；不在就是快照越界被清洗丢掉，须退钱。 */
function _ch388bRecordAlive(docNo) {
  var st = _ch388bPeek();
  return !!(st && Array.isArray(st.entries) &&
    st.entries.some(function (e) { return e.docNo === docNo; }));
}

/* ---------- 亲手干预：查表查漏一轮 / 错峰用能排班（两步确认） ---------- */
function chain388bHelp(billId, kindName, confirmed, opts) {
  opts = (opts && typeof opts === 'object' && !Array.isArray(opts)) ? opts : {};
  var kind = _ch388bKindId(kindName);
  if (!kind) {
    return _ch388bReject('kind',
      '没认出办哪一件，先选查表查漏一轮还是错峰用能排班再办，钱一分没动。');
  }
  var view0 = chain388bView(billId);
  var row0 = view0.sel;
  if (!row0 || String(row0.id) !== String(billId)) {
    return _ch388bReject('bill',
      '没认出这是哪一张账单，先选一张再办，钱一分没动。');
  }
  var today = _ch388bDay();
  var view = view0;
  var row = row0;
  var step = view.steps ? view.steps[kind] : null;
  if (!step || !step.can) {
    return _ch388bReject('help',
      row.storeName + '这张账单这一回先办不了：' +
        (step ? step.why : '这张账单的账暂缺') + '，钱一分没动。',
      { billId: row.id, storeId: row.storeId, kind: kind,
        total: row.total, totalYuan: step ? step.totalYuan : 0 });
  }
  /* v4.21审计：确认绑全快照（整行样子+现金+日子），问后漂移重确认。 */
  var confirmKey421 = kind + ':' +
    (row.id != null ? row.id : row.dishId) + ':' + step.totalYuan +
    ':' + today + ':' + row.phase + ':' +
    JSON.stringify(row) + ':' + view.cashYuan;
  if (confirmed !== true) {
    _ch388bConfirm = confirmKey421;
    _ch388bSelId = row.id;
    return _ch388bReject('confirm',
      '真要给' + row.storeName + '这张账单' +
      step.kindName + '吗？账单额 ' + _ch388bMoney(row.total) +
      (row.revSharePct != null ? '、约占营收 ' + row.revSharePct + '%' : '') +
      (row.dueDay != null ? '，' + _ch388bDate(row.dueDay) + '到期' : '') +
      (row.diffYuan != null ? '，待付 ' + _ch388bMoney(row.diffYuan) : '') +
      '。' + (kind === 'leak'
        ? '请人逐表核对读数、查水管阀门冷柜门封灶台火头跑冒滴漏，办事底钱 '
        : '店长把备菜洗碗制冰挪到客流低谷、空调冷柜时段排开，办事底钱 ') +
      _ch388bMoney(step.baseYuan) + '、跑动花费 ' +
      _ch388bMoney(step.subYuan) + '，一共 ' +
      _ch388bMoney(step.totalYuan) +
      '，钱从公司现金出。这一笔只记你亲手办过这件事和当时这张账单，' +
      '不改账单额与用量、不改到期日、不替付账单，' +
      '付账仍走三表账簿原来那条路。' +
      '一个月后回看当时与眼下对照。想好了再确认，什么都还没变。',
      { needConfirm: true, billId: row.id, storeId: row.storeId,
        kind: kind, total: row.total, totalYuan: step.totalYuan });
  }
  if (_ch388bConfirm.indexOf(kind + ':' +
        (row.id != null ? row.id : row.dishId) + ':') === 0 &&
      _ch388bConfirm !== confirmKey421) {
    var askedYuan421 = +String(_ch388bConfirm).split(':')[2];
    _ch388bConfirm = confirmKey421;
    _ch388bSelId = row.id != null ? row.id : row.dishId;
    return _ch388bReject('confirm',
      '这一回和刚才问你时对不上了：刚才一共 ' +
      _ch388bMoney(isFinite(askedYuan421) ? askedYuan421 : 0) +
      '，眼下一共 ' + _ch388bMoney(step.totalYuan) +
      '，日子或眼下的样子也可能变了，钱一分没动。照眼下再确认一遍，确认了才办。',
      { needConfirm: true, kind: kind,
        askedYuan: isFinite(askedYuan421) ? askedYuan421 : null,
        totalYuan: step.totalYuan });
  }
  var gateOpts = {
    confirm: true, founderConfirmed: opts.founderConfirmed === true,
  };
  var gate = _ch388bGate(step.totalYuan, gateOpts, '这一回干预');
  if (gate) { _ch388bMsg = gate.msg; return gate; }
  /* 确认了才落键；办不成把新格收走，整笔零副作用 */
  var hadKey = _ch388bHasState();
  var st = _ch388bEnsure();
  var undoKey = function () {
    if (!hadKey) {
      try { delete GAME.state.cross.chain388b; } catch (e) {}
    }
  };
  if (!st) {
    _ch388bGateRollback(gateOpts);
    return _ch388bReject('state', '眼下记不下这一笔，过会儿再试，钱一分没动。');
  }
  /* 动手前再对一遍账单额与到期日，对不上整笔不动 */
  var fresh = chain388bView(row.id);
  var freshRow = fresh.sel;
  var freshStep = fresh.steps ? fresh.steps[kind] : null;
  if (!freshRow || String(freshRow.id) !== String(row.id) ||
      !freshStep || !freshStep.can ||
      JSON.stringify(freshRow) !== JSON.stringify(row) ||
      fresh.cashYuan !== view.cashYuan ||
      freshRow.total !== row.total ||
      freshRow.dueDay !== row.dueDay ||
      freshStep.totalYuan !== step.totalYuan) {
    undoKey();
    _ch388bGateRollback(gateOpts);
    return _ch388bReject('help',
      row.storeName + '这张账单眼下的账和刚才对不上，先不办，钱一分没动。',
      { billId: row.id, storeId: row.storeId, kind: kind });
  }
  row = freshRow;
  step = freshStep;
  st = _ch388bPeek() || st;
  var seq = _ch388bNextSeq(st);
  var docNo = 'SD-' + _ch388bYmd(today) + '-' + String(seq).padStart(3, '0');
  var amtOf = function (k) {
    return row.lines[k] && row.lines[k].amountYuan != null
      ? row.lines[k].amountYuan : null;
  };
  var basis = row.storeName + '这张账单账单额 ' + _ch388bMoney(row.total) +
    (amtOf('elec') != null ? '，电费 ' + _ch388bMoney(amtOf('elec')) : '') +
    (amtOf('water') != null ? '，水费 ' + _ch388bMoney(amtOf('water')) : '') +
    (amtOf('gas') != null ? '，燃气费 ' + _ch388bMoney(amtOf('gas')) : '') +
    (row.dueDay != null ? '，' + _ch388bDate(row.dueDay) + '到期' : '') +
    '；亲手' + step.kindName + '，底钱 ' +
    _ch388bMoney(step.baseYuan) + '、跑动花费 ' +
    _ch388bMoney(step.subYuan) +
    '，钱从公司现金出，不改账单额用量到期日、不替付账单，付账仍走原来那条路。';
  var why = step.kindName + ' ' + row.storeName +
    ' 账单额 ' + _ch388bMoney(row.total) +
    '（单号 ' + docNo + '）';
  if (!_ch388bPayCompany(step.totalYuan, why, row.rawStoreId)) {
    undoKey();
    _ch388bGateRollback(gateOpts);
    return _ch388bReject('settle',
      '这一回的钱没能付出去，干预没办成，钱一分没动，稍后再试。',
      { billId: row.id, storeId: row.storeId, kind: kind });
  }
  st.seq = Math.max(Math.min(st.seq || 0, 999999999), seq);
  st.entries.unshift({
    id: 'chain388b-' + seq, docNo: docNo, kind: kind,
    kindName: step.kindName,
    storeId: row.storeId, storeName: row.storeName,
    billId: row.id,
    totalBefore: row.total,
    elecBefore: amtOf('elec'), waterBefore: amtOf('water'),
    gasBefore: amtOf('gas'),
    dueDayBefore: row.dueDay,
    baseYuan: step.baseYuan, subYuan: step.subYuan,
    totalYuan: step.totalYuan,
    day: today, basis: basis, seqNo: seq, verified: true,
  });
  _ch388bPeek(); /* 照白名单再收一遍，次数与日子现算 */
  if (!_ch388bRecordAlive(docNo)) {
    var refunded = _ch388bRefundCompany(step.totalYuan, docNo, row.rawStoreId);
    _ch388bGateRollback(gateOpts);
    undoKey();
    _ch388bConfirm = '';
    return _ch388bReject('settle',
      refunded
        ? '这一回的账没能记稳，办事费已退回公司现金，先不办，稍后再试。'
        : '这一回的账没能记稳，办事费退回也失败了，先别重复办，核对公司现金流水（单号 ' + docNo + '）再说。',
      { billId: row.id, storeId: row.storeId, kind: kind });
  }
  _ch388bGateCommit(gateOpts);
  _ch388bConfirm = '';
  _ch388bSelId = row.id;
  try {
    if (typeof feedAdd === 'function') {
      feedAdd('财务管理中心', row.storeName + '店长',
        '亲手给' + row.storeName + '这张账单' + step.kindName + '，花了 ' +
        _ch388bMoney(step.totalYuan) + '（单号 ' + docNo +
        '）；当时账单额 ' + _ch388bMoney(row.total) +
        '，一个月后回看对照。',
        '水电账单');
    }
  } catch (e) {}
  _ch388bMsg = '✓ ' + _ch388bDate(today) + '，给' + row.storeName +
    '这张账单' + step.kindName +
    '（单号 ' + docNo + '），花了 ' +
    _ch388bMoney(step.totalYuan) + '（底钱 ' +
    _ch388bMoney(step.baseYuan) + '、跑动花费 ' +
    _ch388bMoney(step.subYuan) + '）；当时账单额 ' +
    _ch388bMoney(row.total) + '，' +
    _ch388bDate(today + _ch388bParams.coolDays) +
    '回看当时与眼下对照。同一家门店隔三十天再办下一回。';
  return {
    ok: true, docNo: docNo, kind: kind, kindName: step.kindName,
    billId: row.id, storeId: row.storeId, storeName: row.storeName,
    totalBefore: row.total,
    elecBefore: amtOf('elec'), waterBefore: amtOf('water'),
    gasBefore: amtOf('gas'),
    dueDayBefore: row.dueDay,
    baseYuan: step.baseYuan, subYuan: step.subYuan,
    totalYuan: step.totalYuan,
    dateTxt: _ch388bDate(today), basis: basis, msg: _ch388bMsg,
  };
}
/* 统一动作入口：卡片按钮与别处调用都走这里 */
function chain388bAct(act, arg, confirmed) {
  var kind = _ch388bKindId(act);
  if (kind) {
    var billId = arg && typeof arg === 'object' ? arg.billId : arg;
    return chain388bHelp(billId, kind, confirmed === true,
      { founderConfirmed: confirmed === true });
  }
  return { ok: false, reason: 'act', msg: '这件事先不做，水电账单这串慢慢看。' };
}

/* ---------- 卡片：水电账单怎么传到账上（只看不落键） ---------- */
function _ch388bBtnStyle(disabled, active) {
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
function _ch388bHeadStyle() {
  return 'margin-top:10px;font-weight:700;color:#E8C87E;overflow-wrap:anywhere';
}
function _ch388bSubStyle() {
  return 'opacity:.82;font-size:12px;color:#D8E2DC;overflow-wrap:anywhere';
}
function _ch388bRowHtml(label, amountTxt, note) {
  return '<div style="box-sizing:border-box;display:flex;flex-wrap:wrap;' +
    'justify-content:space-between;gap:4px 12px;min-width:0;' +
    'padding:4px 0;border-top:1px solid rgba(216,178,106,.28)">' +
    '<span style="flex:1 1 160px;min-width:0;overflow-wrap:anywhere">' +
    _ch388bEsc(label) +
    (note ? ' <span style="' + _ch388bSubStyle() + '">' +
      _ch388bEsc(note) + '</span>' : '') +
    '</span><span style="flex:0 1 auto;min-width:0;text-align:right;' +
    'font-weight:700;overflow-wrap:anywhere;color:#E8C87E">' +
    _ch388bEsc(amountTxt) + '</span></div>';
}
function chain388bCardHTML() {
  var view = chain388bView();
  var html = '<div class="chain388b-card" style="' +
    'box-sizing:border-box;min-width:0;overflow-wrap:anywhere;' +
    'background:linear-gradient(165deg,rgba(20,36,44,.92),' +
    'rgba(24,42,50,.88) 58%,rgba(18,32,40,.92));' +
    'backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);' +
    'border:1px solid rgba(216,178,106,.45);' +
    'border-left:4px solid #C99A3C;border-radius:16px;' +
    'padding:12px;color:#F3EAD8">';
  html += '<div style="' + _ch388bSubStyle() + '">' +
    '财务与各店店长把水电账单这串摆开看：哪家店哪段日子、' +
    '电水气各用了多少各多少钱、跟营收比占几成、比上一张贵了便宜了、' +
    '到期哪天待付多少压多少现金；哪张账单贵得最离谱，' +
    '就亲手查表查漏一轮、或错峰用能排班。' +
    '水电天天转，账单到期整笔压现金。' +
    '</div>';
  if (_ch388bMsg) {
    html += '<div role="status" style="margin:6px 0;overflow-wrap:anywhere">' +
      _ch388bEsc(_ch388bMsg) + '</div>';
  }
  html += '<div style="margin:6px 0;overflow-wrap:anywhere">' +
    _ch388bEsc(view.text) + '</div>';
  html += '<div style="' + _ch388bHeadStyle() + '">▲ 哪张账单最近到期</div>';
  if (!view.rows.length) {
    html += '<div style="' + _ch388bSubStyle() + ';padding:2px 0">' +
      '水电账单名单暂缺，名单先空着，不编哪张账单最近到期。</div>';
  }
  /* 名单先摆最近到期的几张，其余说清还有多少、点开都能选。 */
  var rowsShown = (_ch388bShowAll && view.allRows) ? view.allRows : view.rows;
  if (view.allRows && view.allRows.length > view.rows.length) {
    html += '<div style="' + _ch388bSubStyle() + ';padding:2px 0">' +
      (_ch388bShowAll
        ? '一共 ' + view.allRows.length + ' 张账单，全摆出来了。'
        : '先摆前 ' + view.rows.length + ' 张账单，还有 ' +
          (view.allRows.length - view.rows.length) +
          ' 张没摆出来。') + '</div>';
    html += '<button type="button" data-ch388b-act="more" style="' +
      _ch388bBtnStyle(false, _ch388bShowAll) + '">' +
      (_ch388bShowAll ? '收起，只看前 ' + view.rows.length + ' 张账单'
        : '展开全部 ' + view.allRows.length + ' 张账单，挨个都能选') +
      '</button>';
  }
  rowsShown.forEach(function (r) {
    var active = r.id === view.selId;
    html += '<div style="box-sizing:border-box;min-width:0;padding:5px 0;' +
      'border-top:1px solid rgba(216,178,106,.28)">';
    html += _ch388bRowHtml(
      (r.status === 'unpaid' ? '● ' : '■ ') + r.storeName + ' · 水电账单',
      r.total == null ? '账单额暂缺' : _ch388bMoney(r.total),
      [[r.city,
        r.days ? r.days + ' 天' : '',
        r.revSharePct != null ? '约占营收 ' + r.revSharePct + '%' : '',
        r.dueDay != null ? _ch388bDate(r.dueDay) + '到期' : '',
        r.diffYuan != null && r.status === 'unpaid'
          ? '待付 ' + _ch388bMoney(r.diffYuan) : '',
        r.statusTxt].filter(Boolean).join('，'),
       r.lastDay ? '上回' + r.lastTxt + '给这家店办过' +
         (r.nextTxt ? '，' + r.nextTxt + '之后再办' : '') : '',
      ].filter(Boolean).join('；'));
    html += '<button type="button" data-ch388b-act="sel|' +
      _ch388bEsc(encodeURIComponent(r.id)) +
      '" aria-pressed="' + (active ? 'true' : 'false') + '" style="' +
      _ch388bBtnStyle(false, active) + '">' +
      (active ? '● 正在看这张账单' : '◆ 看这张账单') + ' · ' +
      _ch388bEsc(r.storeName) + '</button>';
    html += '</div>';
  });
  /* 选中账单的完整链条 */
  if (view.sel) {
    html += '<div style="' + _ch388bHeadStyle() + '">☰ ' +
      _ch388bEsc(view.sel.storeName) + '这张账单这一串</div>';
    view.chain.forEach(function (s) {
      html += _ch388bRowHtml(s.label, s.value, '');
      html += '<div style="' + _ch388bSubStyle() + ';padding:2px 0">' +
        _ch388bEsc(s.text) + '</div>';
    });
  }
  view.missing.forEach(function (m) {
    html += '<div style="' + _ch388bSubStyle() + ';padding:2px 0">' +
      _ch388bEsc(m) + '</div>';
  });
  /* 亲手干预 */
  if (view.sel && view.steps) {
    var sel = view.sel;
    html += '<div style="' + _ch388bHeadStyle() + '">¥ 亲手干预 · ' +
      _ch388bEsc(sel.storeName) + '这张账单</div>';
    html += '<div style="margin:4px 0;overflow-wrap:anywhere">' +
      '钱从公司现金出、记在这家门店名下；这一笔只记干预本身与当时这张账单，' +
      '不改账单额与用量、不改到期日、不替付账单，' +
      '付账仍走三表账簿原来那条路，一个月后回看当时与眼下对照。' +
      '</div>';
    _ch388bKinds.forEach(function (kind) {
      var step = view.steps[kind];
      var confirming = _ch388bConfirm.indexOf(kind + ':' + sel.id + ':') === 0;
      html += '<div style="display:flex;flex-wrap:wrap;min-width:0">';
      if (confirming) {
        html += '<span style="flex:1 1 220px;min-width:0;margin:4px 0;' +
          'overflow-wrap:anywhere">真要给' + _ch388bEsc(sel.storeName) +
          '这张账单' + step.kindName + '吗？一共 ' +
          _ch388bMoney(step.totalYuan) + '，钱从公司现金出。</span>';
        html += '<button type="button" data-ch388b-act="yes|' + kind + '|' +
          _ch388bEsc(encodeURIComponent(sel.id)) + '" style="' +
          _ch388bBtnStyle(false, true) + '">¥ 就这样办</button>';
        html += '<button type="button" data-ch388b-act="no" style="' +
          _ch388bBtnStyle(false, false) + '">✦ 再想想</button>';
      } else {
        html += '<button type="button" data-ch388b-act="ask|' + kind + '|' +
          _ch388bEsc(encodeURIComponent(sel.id)) + '"' +
          (step.can ? '' : ' disabled') + ' style="' +
          _ch388bBtnStyle(!step.can, false) + '">¥ ' + step.kindName +
          ' · ' + _ch388bMoney(step.totalYuan) + '</button>';
      }
      html += '</div>';
      html += '<div style="' + _ch388bSubStyle() + ';padding:2px 0">' +
        step.kindName + '，底钱 ' +
        _ch388bMoney(step.baseYuan) + '、跑动花费 ' +
        _ch388bMoney(step.subYuan) + '；' +
        _ch388bEsc(step.why) + '。</div>';
    });
  }
  /* 一个月回看 */
  html += '<div style="' + _ch388bHeadStyle() + '">☰ 一个月回看</div>';
  html += '<div style="margin:4px 0;overflow-wrap:anywhere">' +
    _ch388bEsc(view.review.text) + '</div>';
  if (view.history.length > 6) {
    html += '<div style="' + _ch388bSubStyle() + ';padding:2px 0">' +
      '流水一共 ' + view.history.length + ' 笔，先摆最近 6 笔，还有 ' +
      (view.history.length - 6) + ' 笔更早的没摆出来。</div>';
  }
  view.history.slice(0, 6).forEach(function (e) {
    html += '<div style="' + _ch388bSubStyle() + ';padding:2px 0">' +
      _ch388bEsc(e.text) + '</div>';
  });
  html += '</div>';
  return html;
}
function chain388bBind(root, rerender) {
  if (!root || !root.querySelectorAll) return;
  var done = function (m) {
    _ch388bMsg = m || '';
    if (typeof rerender === 'function') rerender();
    else if (root) { root.innerHTML = chain388bCardHTML(); chain388bBind(root); }
  };
  root.querySelectorAll('[data-ch388b-act]').forEach(function (b) {
    if (b._ch388bBound) return; /* 同一按钮绑两次会点一次办两遍 */
    b._ch388bBound = true;
    b.addEventListener('click', function () {
      var act = String(b.getAttribute('data-ch388b-act') || '');
      var parts = act.split('|');
      var r = null;
      var decode = function (v) {
        try { return decodeURIComponent(v || ''); } catch (e) { return v || ''; }
      };
      if (act === 'more') {
        _ch388bShowAll = !_ch388bShowAll;
        done('');
        return;
      } else if (parts[0] === 'sel') {
        _ch388bSelId = decode(parts[1]);
        _ch388bConfirm = '';
        done('');
        return;
      } else if (parts[0] === 'ask') {
        r = chain388bHelp(decode(parts[2]), parts[1]);
        if (!r || !r.needConfirm) _ch388bConfirm = '';
      } else if (parts[0] === 'yes') {
        r = chain388bHelp(decode(parts[2]), parts[1], true,
          { founderConfirmed: true });
        _ch388bConfirm = '';
      } else if (act === 'no') {
        _ch388bConfirm = '';
        done('先不办，钱还留在公司现金里，账单照常到期、用量照常转。');
        return;
      }
      done(r && r.msg);
    });
  });
}
/* 总部总览挂载：整张卡摆到眼前，办完事重画。 */
function chain388bMount(el, rerender) {
  if (!el || typeof document === 'undefined' || !document.createElement) return false;
  var card = document.createElement('div');
  card.className = 'miniCard glass';
  card.style.marginBottom = '12px';
  card.innerHTML = '<h4>水电账单怎么传到账上</h4><div id="chain388bCardBox"></div>';
  el.appendChild(card);
  var box = card.querySelector ? card.querySelector('#chain388bCardBox') : null;
  if (!box) return false;
  var draw = function () {
    box.innerHTML = chain388bCardHTML();
    chain388bBind(box, typeof rerender === 'function' ? rerender : draw);
  };
  draw();
  return true;
}
/* ================= 水电账单怎么传到账上结束 v3.88 ================= */
