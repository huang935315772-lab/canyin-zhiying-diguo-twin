/* ================= 加盟店口碑怎么传到账上（sandbox/chain386b.js）v3.86 =================
 * 跨系统完整链新一条：把一家加盟店口碑好坏一路摆到
 * 账上——巡店均分多少、最近一趟哪一维最弱、整改项
 * 几项几项逾期、摘牌警告几级，牌子在客人心里多少分、
 * 想加盟的人还踊不踊跃，加盟商满意不满意、续约意愿
 * 多少，这家店一个月报数多少，月结权利金与供货款到
 * 账多少、欠着多少，公司现金眼下多少，加盟商、总部
 * 督导、街坊客人、想加盟的人谁和谁连着，督导陪改整
 * 改项与街坊试吃回访两头机会成本摆清，一张卡看清；
 * 老板亲手选一件办，钱真从公司现金出、留单号凭证；
 * 一个月后回看当时与眼下对照。加盟店是加盟商自己投
 * 钱开的店，月报数先是他的生意，传到咱们账上的是权
 * 利金与供货款，口碑坏了先缩的是他的客人、再缩月结，
 * 整改逾期拖着不改，月结还会先记欠款不进现金。
 *   ① 链条只读现账：加盟店只窥视加盟那本账原格
 *      （店名、城市商圈、加盟商、店况、月报数、巡店
 *      均分与次数、最近巡店日子、处置、摘牌警告、整
 *      改任务、欠款、最近一趟巡店五维）；加盟商满意
 *      度与续约意愿只窥视合同原格；月结只窥视最近一
 *      次月结单里这家店那一行（月报数、权利金、供货
 *      款、实收、欠缴）；牌子口碑守卫读客人评价那张
 *      账（GAME.sel.brandRep 四层客人），读不到明说
 *      暂缺。绝不调会补种子、会清洗的入口（加盟那本
 *      账的入口一调就补齐清洗），账还没摆上桌就明说
 *      暂缺，不拿零冒充、不替别家的账落键。还没巡过
 *      店就明说巡店分暂缺，不拿寻常分冒充；口碑本身
 *      不折成钱再加进月结，月结只认月结单上真记的那
 *      一行，欠款只认账上挂的那一笔。
 *   ② 亲手干预两件，选一件办：督导陪改整改项（总
 *      部督导到店陪加盟商把没改完的整改项逐项改到
 *      位、出品服务卫生台账当场过一遍，办事底钱加照
 *      这家店月报数算的跑动花费，封顶；还没巡过店的
 *      先不陪改，先巡店看清问题在哪），或街坊试吃回
 *      访（请周边街坊与老客人试吃回访、把意见一条条
 *      记下来当场改给客人看，底钱加照月报数算的花
 *      费，封顶）。先问一句、确认了才真办。钱只从公
 *      司现金一处出（misc 科目、挂这家加盟店编号），
 *      单号凭证留一笔。这一笔只记干预本身与办时快
 *      照：当时月报数、巡店均分、摘牌警告、欠款、加
 *      盟商满意度、牌子口碑，往后回看与眼下对照。不
 *      改巡店分与整改任务（改没改好仍看下一次巡店复
 *      检）、不改月报数与月结、不替加盟商缴欠款（欠
 *      款催收仍走加盟原来那条路，同一笔钱不在两处
 *      算）、不保证口碑一定涨、客人一定回来，没被选
 *      中的加盟店一分一毫不动。这与经营辅导、临时帮
 *      扶分工：那两件是派人带店涨本事涨人气，这一件
 *      是老板亲手盯口碑这一截、只记账回看，不叠加成
 *      效。
 *   ③ 防重复花钱：同一家加盟店隔三十天再办下一回
 *      （两件合算冷却）。这家店没在营业、月报数暂
 *      缺、现金不够，整笔不动并明说为什么。大额另过
 *      既有重大事项核对，没确认之前一分钱不动。
 *   ④ 一个月回看只读现账：每笔记录办时各环读数对眼
 *      下同一家店各环读数，满没满一个月、哪天回看摆
 *      明；近一个月与再往前一个月办过几回、共花多少
 *      对照。只看变化、不把变化都算到这一笔头上。不
 *      另记一份账。
 * 状态挂 GAME.state.cross.chain386b（随全量克隆进存
 * 档，格式仍为 1），懒种子：只看卡、看链条、选店都
 * 不落键，第一次真确认干预才落键；旧档没有这一格照
 * 常打开，开局零变化。读档清洗只认白名单字段：记录
 * 须种类对、加盟店编号样子对、月报数样子对、巡店均
 * 分与警告与欠款与满意度与牌子口碑样子对、办事花费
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
 *     镜像再拼版；排在 chain384b.js 之后（加盟账与客
 *     人评价都守卫读取，未拼入也不报错：读不到明说暂
 *     缺）；区块头尾标记见文件首尾两行；加块时同步把
 *     前一区块的 end 改成本文件区块头，本文件区块
 *     end 写后一区块头；
 *   - 挂载：总部总览或加盟页加独立容器 chain386bBox，
 *     再 chain386bMount(容器) 一行（第二个参数可给整
 *     页重画回调，不给则卡内自重画）；或
 *     chain386bCardHTML() 摆卡 + chain386bBind(root,
 *     rerender) 绑按钮；
 *   - 读档后调 chain386bRestore(存档里的
 *     cross.chain386b，旧档传 undefined 清残留），与
 *     chain384bRestore 同处调用，save.js 照同法加一
 *     行 chain386b（函数不在场时走 _saveForceSubkey
 *     兜底）。只读看现状调 chain386bView()（可传加盟
 *     店 id 选一家）。动作入口：chain386bHelp(加盟店
 *     id, 'accompany'|'tasting') 先问一句、
 *     chain386bHelp(加盟店id, 种类, true) 确认真办，
 *     或统一走 chain386bAct('accompany'|'tasting', 加
 *     盟店id, confirmed)。
 * 函数名查重：chain386b / _ch386b 前缀在 sandbox 内无
 * 重名（2026-12-18 grep 核过，node_modules 除外）。 */
var _ch386bParams = {
  coolDays: 30,           /* 同一家加盟店隔这么久再办下一回 */
  windowDays: 30,         /* 回看对照：近一个月对再往前一个月 */
  entryCap: 60,           /* 干预记录留最近这么多笔 */
  accompany: { baseYuan: 1800, revPct: 0.01, capYuan: 6500 },
  tasting: { baseYuan: 3000, revPct: 0.016, capYuan: 10000 },
  topRows: 8,             /* 卡上摆口碑最要紧的这么多家 */
};
var _ch386bKinds = ['accompany', 'tasting'];
var _ch386bKindNames = { accompany: '督导陪改整改项', tasting: '街坊试吃回访' };
var _ch386bSelId = '';    /* 卡上点选的加盟店，只存页面变量 */
var _ch386bMsg = '';
var _ch386bConfirm = '';  /* 先问一句时记下种类与加盟店，只记在眼前 */
var _ch386bShowAll = false; /* 排行展开全部家店，只存页面变量 */

/* ---------- 小工具 ---------- */
function _ch386bEsc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
  });
}
function _ch386bNum(v, lo, hi, dft) {
  var n = +v;
  if (!isFinite(n)) return dft;
  return Math.max(lo, Math.min(hi, n));
}
function _ch386bRound1(n) { return Math.round((+n || 0) * 10) / 10; }
function _ch386bDay() {
  try {
    var d = +GAME.state.time.day;
    if (isFinite(d) && d >= 1 && d <= 100000) return Math.floor(d);
  } catch (e) {}
  try { return (typeof gDay !== 'undefined' && isFinite(+gDay)) ? Math.floor(+gDay) : 214; }
  catch (e) { return 214; }
}
/* 日历锚点：第 1 天 = 2026年5月4日（store.js 唯一来源） */
function _ch386bDate(day) {
  try { if (typeof fmtDate === 'function') return fmtDate(day); } catch (e) {}
  var dt = new Date(2026, 4, 4 + (Math.floor(day) - 1));
  return dt.getFullYear() + '年' + (dt.getMonth() + 1) + '月' + dt.getDate() + '日';
}
function _ch386bYmd(day) {
  var dt = new Date(2026, 4, 4 + (Math.floor(day) - 1));
  try { if (typeof gameDate === 'function') dt = gameDate(day); } catch (e) {}
  return dt.getFullYear() + String(dt.getMonth() + 1).padStart(2, '0') +
    String(dt.getDate()).padStart(2, '0');
}
function _ch386bMoney(yuan) {
  var n = Math.round(+yuan || 0);
  return (n < 0 ? '-¥' : '¥') + Math.abs(n).toLocaleString('zh-CN');
}
function _ch386bState() {
  try {
    return (typeof GAME !== 'undefined' && GAME && GAME.state &&
      typeof GAME.state === 'object') ? GAME.state : null;
  } catch (e) { return null; }
}
function _ch386bIsObj(v) { return !!v && typeof v === 'object' && !Array.isArray(v); }
/* 账上读到的数：是有限非负数才认，读不到返回 null（暂缺，不编） */
function _ch386bReadNum(v, cap) {
  var n = +v;
  if (v == null || !isFinite(n) || n < 0) return null;
  return Math.min(n, cap == null ? 1000000000000 : cap);
}
function _ch386bCash() {
  var st = _ch386bState();
  var c = st && st.money ? st.money.cash : null;
  return (typeof c === 'number' && isFinite(c)) ? c : null;
}
function _ch386bReject(reason, msg, extra) {
  var r = { ok: false, reason: reason, msg: msg };
  if (extra) Object.keys(extra).forEach(function (k) { r[k] = extra[k]; });
  _ch386bMsg = msg;
  return r;
}
function _ch386bKindId(v) {
  if (_ch386bKinds.indexOf(v) >= 0) return v;
  var hit = null;
  _ch386bKinds.forEach(function (k) {
    if (_ch386bKindNames[k] === v) hit = k;
  });
  return hit;
}
function _ch386bBadId(id) {
  return id == null || String(id) === '' || String(id) === '__proto__' ||
    String(id) === 'constructor' || String(id) === 'prototype';
}
/* 办事花费：底钱加照月报数算的跑动花费，封顶；清洗
 * 时照同一规矩重算对平。 */
function _ch386bCost(kind, monthlyRevYuan) {
  var kp = _ch386bParams[kind];
  var rev = Math.max(0, Math.round(+monthlyRevYuan || 0));
  var sub = Math.round(rev * kp.revPct / 100) * 100;
  var total = Math.min(kp.capYuan, kp.baseYuan + sub);
  return { baseYuan: kp.baseYuan, subYuan: total - kp.baseYuan,
    totalYuan: total };
}

/* ---------- 状态：懒种子只看不落键、坏档清洗 ---------- */
function _ch386bHasState() {
  try {
    return !!(typeof GAME !== 'undefined' && GAME.state && GAME.state.cross &&
      GAME.state.cross.chain386b &&
      typeof GAME.state.cross.chain386b === 'object' &&
      !Array.isArray(GAME.state.cross.chain386b));
  } catch (e) { return false; }
}
function _ch386bBlank(today) {
  var stores = {};
  try { Object.setPrototypeOf(stores, null); } catch (e) {}
  return { v: 1, seq: 0, engagedDay: today, stores: stores, entries: [], agg: [] };
}
function _ch386bNextSeq(st0) {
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
 * 件、当时月报数多少；清洗留记录时这类先留。 */
function _ch386bJournalVerified() {
  var hits = [];
  var st = _ch386bState();
  var journal = st && st.money ? st.money.journal : null;
  if (!Array.isArray(journal)) return hits;
  journal.forEach(function (e) {
    if (!e || typeof e !== 'object') return;
    var memo = String(e.memo || '');
    var kind = memo.indexOf('督导陪改整改项 ') === 0 ? 'accompany'
      : memo.indexOf('街坊试吃回访 ') === 0 ? 'tasting' : '';
    if (!kind) return;
    var m = /JM-(\d{8})-(\d{3,9})(?!\d)/.exec(memo);
    if (!m) return;
    var revM = / 月报数 ¥([\d,]+)（单号 /.exec(memo);
    var biz = (e.bizRef && typeof e.bizRef === 'object' &&
      !Array.isArray(e.bizRef)) ? e.bizRef : null;
    if (!biz || biz.type !== 'chain386b' || biz.id == null) return;
    hits.push({
      docNo: m[0], kind: kind,
      day: Math.floor(_ch386bNum(e.day, 0, 100000, 0)),
      amountYuan: Math.round(-_ch386bNum(e.amountC, -10000000000000, 0, 0) / 100),
      monthlyRevYuan: revM ? +revM[1].replace(/,/g, '') : 0,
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
    if (!biz || biz.type !== 'chain386b' || biz.id == null) return;
    var amt = _ch386bNum(e.amountC, 0, 10000000000000, 0);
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
function _ch386bJournalCovered(day) {
  var st = _ch386bState();
  var money = st && _ch386bIsObj(st.money) ? st.money : null;
  if (!money || !Array.isArray(money.journal)) return false;
  try {
    if (typeof LEDGER === 'undefined' || !LEDGER ||
        typeof LEDGER.post !== 'function') return false;
  } catch (e) { return false; }
  var dropped = +money.journalDroppedDay;
  return !(isFinite(dropped) && dropped >= day);
}
/* 坏档清洗：只认白名单字段。记录须种类对、加盟店编号
 * 样子对、月报数样子对、巡店均分与警告与欠款与满意度
 * 与牌子口碑样子对、办事花费照规矩重算对平、单号样子
 * 对且单号里的日子与记录日子对得上、日子不在往后。合
 * 格记录先全筛出来再排新旧截断，前面堆多少垃圾也挤不
 * 掉真记录；重复单号在流水验真排序之后才去重，同单号
 * 优先留流水对得上的那笔。同一家店挨得比三十天还近的
 * 后到记录不留；每家店上回日子与次数由留下的记录现
 * 算，单独塞的假日子不算数。只清洗已有状态，不给旧档
 * 添格。 */
function _ch386bClean(st) {
  if (!st || typeof st !== 'object' || Array.isArray(st)) return null;
  var today = _ch386bDay();
  var P = _ch386bParams;
  var hits = _ch386bJournalVerified();
  var entries = [];
  (Array.isArray(st.entries) ? st.entries : [])
    .forEach(function (o) {
      if (!o || typeof o !== 'object' || Array.isArray(o)) return;
      var kind = _ch386bKindId(o.kind);
      if (!kind || _ch386bBadId(o.storeId)) return;
      var monthlyRev = Math.round(_ch386bNum(o.monthlyRevBefore, 0, 100000000, 0));
      if (!(monthlyRev > 0)) return;
      var inspectAvg = null;
      if (o.inspectAvgBefore != null) {
        var inN = _ch386bNum(o.inspectAvgBefore, -1, 100, -1);
        if (!(inN >= 0)) return;
        inspectAvg = Math.round(inN);
      }
      var warn = null;
      if (o.warnBefore != null) {
        var wn = _ch386bNum(o.warnBefore, -1, 3, -1);
        if (!(wn >= 0) || Math.round(wn) !== wn) return;
        warn = Math.round(wn);
      }
      var arrears = null;
      if (o.arrearsBefore != null) {
        var an = _ch386bNum(o.arrearsBefore, -1, 100000000, -1);
        if (!(an >= 0)) return;
        arrears = Math.round(an);
      }
      var satisfaction = null;
      if (o.satisfactionBefore != null) {
        var sn = _ch386bNum(o.satisfactionBefore, -1, 100, -1);
        if (!(sn >= 0)) return;
        satisfaction = Math.round(sn);
      }
      var brandAvg = null;
      if (o.brandAvgBefore != null) {
        var bn = _ch386bNum(o.brandAvgBefore, -1, 100, -1);
        if (!(bn >= 0)) return;
        brandAvg = _ch386bRound1(bn);
      }
      var cost = _ch386bCost(kind, monthlyRev);
      if (Math.round(_ch386bNum(o.baseYuan, 0, 1e12, 0)) !== cost.baseYuan ||
          Math.round(_ch386bNum(o.subYuan, 0, 1e12, 0)) !== cost.subYuan ||
          Math.round(_ch386bNum(o.totalYuan, 0, 1e12, 0)) !== cost.totalYuan) return;
      var day = Math.round(_ch386bNum(o.day, 0, 100000, 0));
      if (!(day >= 1) || day > today) return;
      var docNo = String(o.docNo || '');
      var m = /^JM-(\d{8})-(\d{3,9})$/.exec(docNo);
      if (!m || m[1] !== _ch386bYmd(day)) return;
      entries.push({
        id: 'chain386b-' + (+m[2]), docNo: docNo, kind: kind,
        kindName: _ch386bKindNames[kind],
        storeId: String(o.storeId),
        storeName: String(o.storeName || '加盟店').slice(0, 60),
        monthlyRevBefore: monthlyRev,
        inspectAvgBefore: inspectAvg, warnBefore: warn,
        arrearsBefore: arrears, satisfactionBefore: satisfaction,
        brandAvgBefore: brandAvg,
        baseYuan: cost.baseYuan, subYuan: cost.subYuan,
        totalYuan: cost.totalYuan,
        day: day, basis: String(o.basis || '').slice(0, 240),
        seqNo: +m[2], verified: false,
      });
    });
  /* 公司流水一笔只认一笔记录：认领绑流水上的 bizRef
   * （加盟店编号对上）加单号、日子、金额、摘要里的种类
   * 与月报数，假记录换一家店、换个种类抢不到真记录那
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
          bucket[i].monthlyRevYuan === e.monthlyRevBefore) {
        bucket.splice(i, 1);
        e.verified = true;
        break;
      }
    }
  });
  entries.forEach(function (e) { delete e._sortKey; });
  entries = entries.filter(function (e) {
    return e.verified || !_ch386bJournalCovered(e.day);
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
  var _st425 = _ch386bState();
  var _mo425 = _st425 && _ch386bIsObj(_st425.money) ? _st425.money : null;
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
      Math.round(_ch386bNum(st.engagedDay, 0, 100000, 0))),
    stores: storeRecs, entries: entries, agg: _agg425,
  };
}
function _ch386bPeek() {
  if (!_ch386bHasState()) return null;
  try {
    var clean = _ch386bClean(GAME.state.cross.chain386b);
    if (clean) GAME.state.cross.chain386b = clean;
    return clean;
  } catch (e) { return null; }
}
function _ch386bEnsure() {
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return null;
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object' ||
      Array.isArray(GAME.state.cross)) {
    GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  if (!_ch386bHasState()) GAME.state.cross.chain386b = _ch386bBlank(_ch386bDay());
  return _ch386bPeek();
}
/* 读档后以存档为准：传存档里的 chain386b，旧档传
 * undefined 删掉残留，不串档。 */
function chain386bRestore(saved) {
  if (arguments.length === 0) return _ch386bPeek();
  _ch386bMsg = ''; _ch386bConfirm = ''; _ch386bSelId = '';
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return null;
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object' ||
      Array.isArray(GAME.state.cross)) {
    GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  if (saved && typeof saved === 'object' && !Array.isArray(saved)) {
    GAME.state.cross.chain386b =
      _ch386bClean(JSON.parse(JSON.stringify(saved)));
  } else {
    delete GAME.state.cross.chain386b;
  }
  return _ch386bPeek();
}

/* ---------- 读现账（只读，不落键、不替别家的账落键） ---------- */
/* 加盟那本账原格窥视：账还没摆上桌返回 null 明说暂
 * 缺，绝不调加盟入口（那入口一调就补种子、清洗）。 */
function _ch386bFranchise() {
  var st = _ch386bState();
  var fr = st && _ch386bIsObj(st.franchise) ? st.franchise : null;
  if (!fr || !Array.isArray(fr.stores)) return null;
  return fr;
}
function _ch386bPartner(fr, partnerId) {
  if (!fr || !Array.isArray(fr.partners) || partnerId == null) return null;
  var hit = null;
  fr.partners.slice(0, 1000).forEach(function (p) {
    if (_ch386bIsObj(p) && String(p.id) === String(partnerId)) hit = p;
  });
  return hit;
}
/* 最近一次月结单里这家店那一行：月报数、权利金、供
 * 货款、实收、欠缴；还没月结过返回 null 明说暂缺，
 * 不拿估算冒充到账。 */
function _ch386bSettlement(fr, storeId) {
  if (!fr || !_ch386bIsObj(fr.settlements)) return null;
  var keys = Object.keys(fr.settlements).filter(function (k) {
    return /^\d{6}$/.test(k) && _ch386bIsObj(fr.settlements[k]) &&
      Array.isArray(fr.settlements[k].rows);
  }).sort();
  for (var i = keys.length - 1; i >= 0; i--) {
    var rows = fr.settlements[keys[i]].rows;
    for (var j = 0; j < rows.length; j++) {
      var r = rows[j];
      if (_ch386bIsObj(r) && String(r.storeId) === String(storeId)) {
        return {
          monthKey: keys[i],
          day: _ch386bReadNum(fr.settlements[keys[i]].day, 100000),
          rev: _ch386bReadNum(r.rev, 100000000),
          royalty: _ch386bReadNum(r.royalty, 100000000),
          supply: _ch386bReadNum(r.supply, 100000000),
          paid: _ch386bReadNum(r.paid, 100000000),
          arrears: _ch386bReadNum(r.arrears, 100000000),
        };
      }
    }
  }
  return null;
}
/* 牌子口碑：守卫读客人评价那张账，四层客人各多少分；
 * 读不到或样子不对返回 null 明说暂缺，不编口碑。 */
function _ch386bBrandRep() {
  try {
    if (typeof GAME === 'undefined' || !GAME || !GAME.sel ||
        typeof GAME.sel.brandRep !== 'function') return null;
    var segs = [
      ['office', '上班族'], ['student', '学生'],
      ['family', '家庭客'], ['tourist', '游客'],
    ];
    var per = [];
    var sum = 0, min = null, minLabel = '';
    for (var i = 0; i < segs.length; i++) {
      var v = GAME.sel.brandRep(segs[i][0]);
      if (typeof v !== 'number' || !isFinite(v) || v < 0 || v > 100) return null;
      v = _ch386bRound1(v);
      per.push({ label: segs[i][1], score: v });
      sum += v;
      if (min == null || v < min) { min = v; minLabel = segs[i][1]; }
    }
    return { avg: _ch386bRound1(sum / segs.length), min: min,
      minLabel: minLabel, per: per };
  } catch (e) { return null; }
}
/* 一家加盟店眼下这一串：巡店口碑→整改警告→品牌招
 * 商→加盟商信心→月报数→月结欠款现金。读不到的环明
 * 说暂缺，不编。 */
function _ch386bRow(s, fr, brand, group) {
  var partner = _ch386bPartner(fr, s.partnerId);
  var inspectCount = _ch386bReadNum(s.inspectCount, 100000);
  inspectCount = inspectCount == null ? null : Math.round(inspectCount);
  var inspectAvg = inspectCount > 0
    ? _ch386bReadNum(s.inspectAvg, 100) : null;
  inspectAvg = inspectAvg == null ? null : Math.round(inspectAvg);
  var tasks = Array.isArray(s.rectifyTasks)
    ? s.rectifyTasks.filter(_ch386bIsObj) : [];
  var openTasks = tasks.filter(function (t) {
    return t.state === '待整改' || t.state === '已逾期';
  });
  var overdueTasks = tasks.filter(function (t) { return t.state === '已逾期'; });
  var hist = Array.isArray(s.inspectHistory)
    ? s.inspectHistory.filter(_ch386bIsObj) : [];
  var lastHist = hist.length ? hist[hist.length - 1] : null;
  var worstDim = null;
  if (lastHist && Array.isArray(lastHist.dimensions)) {
    lastHist.dimensions.filter(_ch386bIsObj).forEach(function (d) {
      var pct = _ch386bReadNum(d.pct, 100);
      if (pct == null) return;
      if (!worstDim || pct < worstDim.pct) {
        worstDim = { label: String(d.label || '').slice(0, 20),
          pct: Math.round(pct) };
      }
    });
  }
  var monthlyRev = _ch386bReadNum(s.lastRev, 100000000);
  monthlyRev = monthlyRev > 0 ? Math.round(monthlyRev) : null;
  var settle = _ch386bSettlement(fr, s.id);
  var row = {
    id: String(s.id), rawId: s.id,
    name: String(s.name || '加盟店').slice(0, 60),
    city: String(s.city || '').slice(0, 20),
    zone: String(s.zone || '').slice(0, 30),
    partnerName: String(s.partnerName ||
      (partner && partner.name) || '').trim().slice(0, 24),
    brandName: String(s.brandName || '行无疆').slice(0, 30),
    status: String(s.state || '营业中').slice(0, 20),
    open: !s.state || s.state === '营业中',
    disposition: String(s.disposition || '').slice(0, 20),
    monthlyRev: monthlyRev,
    inspectAvg: inspectAvg, inspectCount: inspectCount,
    lastInspectDay: _ch386bReadNum(s.lastInspectDay, 100000),
    lastScore: lastHist ? _ch386bReadNum(lastHist.score, 100) : null,
    worstDim: worstDim,
    warnLevel: _ch386bReadNum(s.warnLevel, 3),
    openTaskCount: openTasks.length,
    overdueTaskCount: overdueTasks.length,
    rectifyDue: _ch386bReadNum(s.rectifyDue, 100000),
    arrears: _ch386bReadNum(s.arrears, 100000000),
    satisfaction: partner
      ? _ch386bReadNum(partner.satisfaction, 100) : null,
    renewIntent: partner
      ? _ch386bReadNum(partner.renewIntent, 100) : null,
    contractEndDay: partner
      ? _ch386bReadNum(partner.contractEndDay, 1000000) : null,
    settle: settle, brand: brand,
    helpCount: 0, lastDay: 0, lastTxt: '', nextDay: 0, nextTxt: '',
    missing: [],
  };
  row.warnLevel = row.warnLevel == null ? null : Math.round(row.warnLevel);
  row.arrears = row.arrears == null ? null : Math.round(row.arrears);
  row.satisfaction = row.satisfaction == null
    ? null : Math.round(row.satisfaction);
  row.renewIntent = row.renewIntent == null
    ? null : Math.round(row.renewIntent);
  row.lastScore = row.lastScore == null ? null : Math.round(row.lastScore);
  if (inspectAvg == null) row.missing.push('巡店分');
  if (!brand) row.missing.push('牌子口碑');
  if (row.satisfaction == null) row.missing.push('加盟商满意度');
  if (monthlyRev == null) row.missing.push('月报数');
  if (!settle) row.missing.push('月结单');
  return row;
}

/* 干预一回的账：照月报数算办事花费，能不能办、为什
 * 么不能，都在这里说清。 */
function _ch386bStep(row, kind, today, cash) {
  var cost = row && row.monthlyRev > 0
    ? _ch386bCost(kind, row.monthlyRev)
    : { baseYuan: _ch386bParams[kind].baseYuan, subYuan: 0, totalYuan: 0 };
  var why = '';
  if (!row) why = '没认出这是哪家加盟店';
  else if (!row.open) {
    why = row.name + '眼下没在营业（' + row.status +
      '），口碑这串先传不到账上，先不用花这笔钱';
  } else if (row.monthlyRev == null) {
    why = row.name + '月报数暂缺，先等账记进来，不凭空花钱';
  } else if (kind === 'accompany' && row.inspectAvg == null) {
    why = row.name + '还没巡过店，问题在哪先看不清，先巡店看清再陪改，不凭空花钱';
  } else if (row.nextDay > today) {
    why = '上回' + row.lastTxt + '刚给这家店办过，' +
      row.nextTxt + '之后再办下一回';
  } else if (cash == null) why = '公司现金的账还没对上，先不办';
  else if (cash < cost.totalYuan) {
    why = '这一回要花 ' + _ch386bMoney(cost.totalYuan) +
      '，公司现金只有 ' + _ch386bMoney(cash) + '，还差 ' +
      _ch386bMoney(cost.totalYuan - cash);
  }
  return {
    kind: kind, kindName: _ch386bKindNames[kind],
    baseYuan: cost.baseYuan, subYuan: cost.subYuan,
    totalYuan: cost.totalYuan,
    can: !why, why: why || '现在就可以办',
  };
}
/* 选中加盟店的链条逐环摆：每一环读数与一句话，读不
 * 到明说暂缺；机会成本与四方关系各占一环。 */
function _ch386bChain(row, group) {
  var steps = [];
  if (!row) return steps;
  /* 一、巡店口碑 */
  var inspectText;
  if (row.inspectAvg == null) {
    inspectText = row.name + '还没巡过店，巡店分暂缺，不拿寻常分冒充；' +
      '口碑好坏先看牌子在客人心里的分与月报数，巡店走过一趟再看这一环。';
  } else {
    inspectText = row.name + '巡店均分 ' + row.inspectAvg + ' 分，一共巡过 ' +
      row.inspectCount + ' 趟' +
      (row.lastInspectDay
        ? '，最近一趟在' + _ch386bDate(row.lastInspectDay) +
          (row.lastScore != null ? '、得了 ' + row.lastScore + ' 分' : '')
        : '') +
      (row.disposition ? '，眼下处置是「' + row.disposition + '」' : '') +
      (row.worstDim && row.worstDim.label
        ? '；最近一趟最弱的是' + row.worstDim.label +
          '，只拿到这一项满分的约 ' + row.worstDim.pct + '%' : '') +
      '。巡店看的是食品安全、出品、服务、卫生、台账五样，' +
      '分低先动的是客人进门那一口与那一眼——出品走样、桌面没擦净、' +
      '台账缺页，街坊记在心里，下回先绕开走。';
  }
  steps.push({ key: 'inspect', label: '一、巡店口碑多少分',
    known: row.inspectAvg != null,
    value: row.inspectAvg == null ? '暂缺' : row.inspectAvg + ' 分',
    text: inspectText });
  /* 二、整改与摘牌警告 */
  var rectifyText;
  if (row.openTaskCount === 0 && !(row.warnLevel > 0)) {
    rectifyText = row.name + '眼下没有没改完的整改项，也没挂摘牌警告，' +
      '这一环先不压人；巡店照常走，分稳得住，口碑就传不到账上。';
  } else {
    rectifyText = row.name + '眼下有 ' + row.openTaskCount +
      ' 项整改还没改完' +
      (row.overdueTaskCount > 0
        ? '，其中 ' + row.overdueTaskCount + ' 项已经逾期' : '') +
      (row.rectifyDue ? '，整改期限到' + _ch386bDate(row.rectifyDue) : '') +
      (row.warnLevel > 0
        ? '；摘牌警告挂到 ' + row.warnLevel + ' 级' +
          (row.warnLevel >= 2
            ? '，已经是正式警告，警告不解除，合同到期也续不了'
            : '，再查出问题就要发正式摘牌警告')
        : '') +
      '。整改拖着不改，先动的是月结：逾期未改的店，月结权利金与供货款' +
      '先记欠款不进现金，催收回款才到账；再拖下去停业整顿、摘牌都摆在后头，' +
      '那时缩的不只是这一家店的月结，还有周边人对这块牌子的看法。';
  }
  steps.push({ key: 'rectify', label: '二、整改几项、警告几级',
    known: true,
    value: row.openTaskCount + ' 项整改' +
      (row.warnLevel > 0 ? ' · 警告 ' + row.warnLevel + ' 级' : ''),
    text: rectifyText });
  /* 三、牌子口碑与招商 */
  var brandText;
  if (!row.brand) {
    brandText = '牌子在客人心里的分暂缺，客人评价那本账还没记进来，' +
      '不编口碑高低；这一家店的巡店分与月报数摆在上下，口碑传到账上先看那两截。';
  } else {
    brandText = '「' + row.brandName + '」这块牌子在客人心里综合约 ' +
      row.brand.avg + ' 分，最低一层是' + row.brand.minLabel +
      '、约 ' + row.brand.min + ' 分（' +
      row.brand.per.map(function (p) {
        return p.label + ' ' + p.score + ' 分';
      }).join('、') + '）。' +
      (group && group.inspectedCount > 0
        ? '在营加盟店巡检均分约 ' + group.inspectedAvg + ' 分' +
          (group.warnedCount > 0
            ? '、有 ' + group.warnedCount + ' 家挂着正式摘牌警告' : '') +
          '，' + (group.appealFactor > 1.02
            ? '想跟着干的人更踊跃'
            : group.appealFactor < 0.98
              ? '想加盟的人先观望'
              : '想加盟的人按寻常热度来登记') + '。'
        : '还没巡过加盟店，想加盟的人先按寻常热度来登记。') +
      '加盟店挂的是同一块牌子：一家店出品走样，客人骂的是牌子，' +
      '连直营店的客人也跟着犹豫；店开得像样，想加盟的人才肯掏钱，' +
      '加盟费与往后的权利金才有下一笔。';
  }
  steps.push({ key: 'brand', label: '三、牌子口碑与想加盟的人',
    known: !!row.brand,
    value: row.brand ? '综合约 ' + row.brand.avg + ' 分' : '暂缺',
    text: brandText });
  /* 四、加盟商信心 */
  var partnerText;
  if (row.satisfaction == null) {
    partnerText = (row.partnerName || '这家店的加盟商') +
      '满意不满意暂缺，合同那本账还没记到他，不编他心里怎么想。';
  } else {
    partnerText = '加盟商' + (row.partnerName || '（姓名暂缺）') +
      '满意度约 ' + row.satisfaction + ' 分' +
      (row.renewIntent != null
        ? '、续约意愿约 ' + row.renewIntent + ' 分' : '') +
      (row.contractEndDay
        ? '，合同到' + _ch386bDate(row.contractEndDay) : '') +
      '。店是他自己投钱开的，口碑坏了先亏的是他的客人，' +
      '他心里没底，改整改项就拖、月结就欠、到期就不续；' +
      '店开得顺、总部有人陪着改，他才肯把店当长久生意做，' +
      '权利金与供货款才月月有着落。';
  }
  steps.push({ key: 'partner', label: '四、加盟商还想不想干下去',
    known: row.satisfaction != null,
    value: row.satisfaction == null ? '暂缺'
      : '满意约 ' + row.satisfaction + ' 分',
    text: partnerText });
  /* 五、月报数 */
  steps.push({ key: 'monthly', label: '五、一个月报数多少',
    known: row.monthlyRev != null,
    value: row.monthlyRev == null ? '暂缺' : _ch386bMoney(row.monthlyRev),
    text: row.monthlyRev == null
      ? row.name + '月报数暂缺，口碑传到账上多少先看不了，不拿零冒充。'
      : row.name + '一个月报数约 ' + _ch386bMoney(row.monthlyRev) +
        '，这是加盟商自己的生意。口碑先动的是进店：出品稳、服务好、' +
        '街坊肯天天来，月报数才撑得住；巡店分往下掉、整改拖着，' +
        '先缩的是这一截，月结跟着缩。' +
        (group && group.monthlyRevYuan > 0
          ? '在营加盟店月报数加起来约 ' +
            _ch386bMoney(group.monthlyRevYuan) + '，这一家占约 ' +
            _ch386bRound1(row.monthlyRev / group.monthlyRevYuan * 100) + '%。'
          : '') });
  /* 六、月结到账、欠款、现金与两头机会成本 */
  var accCost = row.monthlyRev > 0
    ? _ch386bCost('accompany', row.monthlyRev).totalYuan : null;
  var tasCost = row.monthlyRev > 0
    ? _ch386bCost('tasting', row.monthlyRev).totalYuan : null;
  var settleText;
  if (accCost == null) {
    settleText = '这家店月报数暂缺，陪改与试吃哪头划算先算不了；' +
      '现金先留在公司账上，等月报数记进来再比。' +
      '月结只认月结单上真记的那一行，欠款只认账上挂的那一笔。';
  } else {
    settleText = row.settle
      ? '最近一次月结（' + (row.settle.day
          ? _ch386bDate(row.settle.day) : '日子暂缺') + '）这家店月报数 ' +
        _ch386bMoney(row.settle.rev || 0) + '，权利金 ' +
        _ch386bMoney(row.settle.royalty || 0) + '、供货款 ' +
        _ch386bMoney(row.settle.supply || 0) + '，实收 ' +
        _ch386bMoney(row.settle.paid || 0) +
        (row.settle.arrears > 0
          ? '、欠缴 ' + _ch386bMoney(row.settle.arrears) + ' 记了欠款' : '、没欠缴') +
        '；'
      : '这家店还没月结过，权利金与供货款到账多少先看不了，不拿估算冒充；';
    settleText += (row.arrears > 0
        ? '眼下账上还挂着欠款 ' + _ch386bMoney(row.arrears) +
          '，催收回款才进现金；'
        : '眼下没挂欠款；') +
      '公司现金眼下 ' +
      (group && group.cashYuan != null
        ? _ch386bMoney(group.cashYuan) : '暂缺') +
      '。亲手督导陪改整改项眼下要花 ' + _ch386bMoney(accCost) +
      ' 办事费，督导到店陪加盟商把没改完的整改项逐项改到位，' +
      '换的是下一次巡店复检拿得出改好的样子、月结不再因逾期记欠款；' +
      '街坊试吃回访花 ' + _ch386bMoney(tasCost) + '，贵些，' +
      '请周边街坊与老客人试吃、把意见一条条记下来当场改给客人看，' +
      '换的是街坊肯再进门、牌子在这一片先立住。' +
      '什么都不办，整改照样拖、警告照样挂，月结该记欠款的照样记，' +
      '加盟商信心与想加盟的人那一截也照样受影响；' +
      '陪改费跟这家店月报数比约是 ' +
      _ch386bRound1(accCost / row.monthlyRev * 100) +
      '%。哪头划算，看整改逾期几项、警告几级、欠款多少、现金眼下紧不紧。';
  }
  steps.push({ key: 'settle', label: '六、月结到账多少、欠着多少',
    known: accCost != null,
    value: row.settle
      ? '实收 ' + _ch386bMoney(row.settle.paid || 0)
      : accCost != null ? '陪改 ' + _ch386bMoney(accCost) : '暂缺',
    text: settleText });
  /* 七、四方关系 */
  steps.push({ key: 'people', label: '七、加盟商、督导、街坊、想加盟的人谁连着谁',
    known: true, value: row.name,
    text: '加盟商' + (row.partnerName || '（姓名暂缺）') +
      '自己投钱开店，守着出品、服务与台账，口碑先亏的是他的客人；' +
      '总部督导巡店打分、立整改项、复检销项，改没改好他说了算，' +
      '咱们只能陪着改、不能替他把分改高；' +
      '街坊客人天天进门，记的是这一口这一眼，口碑在他们嘴里传，' +
      '牌子好不好先在这一片定；' +
      '想加盟的人在旁边看着，在营店开得像样才肯掏钱，' +
      '老板亲手定陪改还是试吃、这一笔钱花不花。' +
      '口碑先动的是街坊肯不肯再来，跟着动的是月报数与月结，' +
      '再往后才是加盟商续不续约、下一家加盟费有没有着落；' +
      '加盟商日常守得住，口碑就传不到账上。' });
  return steps;
}

/* ---------- 一个月回看：办时各环读数对眼下同一家店 ---------- */
function _ch386bEntryView(e, rowById, today) {
  var row = rowById[e.storeId] || null;
  var dueDay = e.day + _ch386bParams.windowDays;
  var cmp = function (label, before, now) {
    if (before == null && now == null) return '';
    return label + '办时' + (before == null ? '暂缺' : before) +
      '、眼下' + (now == null ? '暂缺' : now);
  };
  var parts = [
    cmp('月报数', _ch386bMoney(e.monthlyRevBefore),
      row && row.monthlyRev != null ? _ch386bMoney(row.monthlyRev) : null),
    cmp('巡店均分', e.inspectAvgBefore == null ? null : e.inspectAvgBefore + ' 分',
      row && row.inspectAvg != null ? row.inspectAvg + ' 分' : null),
    cmp('摘牌警告', e.warnBefore == null ? null : e.warnBefore + ' 级',
      row && row.warnLevel != null ? row.warnLevel + ' 级' : null),
    cmp('欠款', e.arrearsBefore == null ? null : _ch386bMoney(e.arrearsBefore),
      row && row.arrears != null ? _ch386bMoney(row.arrears) : null),
    cmp('加盟商满意度', e.satisfactionBefore == null ? null : e.satisfactionBefore + ' 分',
      row && row.satisfaction != null ? row.satisfaction + ' 分' : null),
    cmp('牌子口碑', e.brandAvgBefore == null ? null : e.brandAvgBefore + ' 分',
      row && row.brand ? row.brand.avg + ' 分' : null),
  ].filter(Boolean);
  var text = _ch386bDate(e.day) + '给' + e.storeName + e.kindName +
    '（单号 ' + e.docNo + '），花了' +
    _ch386bMoney(e.totalYuan) + '；' + parts.join('；') +
    (today >= dueDay
      ? '。已经满一个月，变化只对照，不都算到这一笔头上。'
      : '。还没满一个月，' + _ch386bDate(dueDay) + '再回看，变化只对照。');
  return {
    docNo: e.docNo, kind: e.kind, kindName: e.kindName,
    storeId: e.storeId, storeName: e.storeName,
    monthlyRevBefore: e.monthlyRevBefore,
    monthlyRevNow: row ? row.monthlyRev : null,
    inspectAvgBefore: e.inspectAvgBefore,
    inspectAvgNow: row ? row.inspectAvg : null,
    warnBefore: e.warnBefore, warnNow: row ? row.warnLevel : null,
    arrearsBefore: e.arrearsBefore,
    arrearsNow: row ? row.arrears : null,
    satisfactionBefore: e.satisfactionBefore,
    satisfactionNow: row ? row.satisfaction : null,
    brandAvgBefore: e.brandAvgBefore,
    brandAvgNow: row && row.brand ? row.brand.avg : null,
    totalYuan: e.totalYuan, day: e.day, dateTxt: _ch386bDate(e.day),
    dueTxt: _ch386bDate(dueDay), due: today >= dueDay,
    text: text,
  };
}
function _ch386bReview(st, rowById, today) {
  var P = _ch386bParams;
  var history = st ? st.entries.map(function (e) {
    return _ch386bEntryView(e, rowById, today);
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
      _ch386bMoney(recent.totalYuan) + '；再往前一个月办过' +
      earlier.count + '回，共花' + _ch386bMoney(earlier.totalYuan) +
      '。每回办时月报数、巡店均分、警告、欠款、满意度、牌子口碑多少，' +
      '眼下各是多少，都在下面对照。'
    : '近一个月还没亲手给哪家加盟店督导陪改整改项或街坊试吃回访' +
      (earlier.count
        ? '；再往前一个月办过' + earlier.count + '回，共花' +
          _ch386bMoney(earlier.totalYuan) + '。'
        : '；哪家店口碑最要紧、整改拖得最久，就亲手办一回，一个月后回看。');
  return { recent: recent, earlier: earlier, text: text, history: history };
}

/* ---------- 只读现状 ---------- */
function chain386bView(selId) {
  var P = _ch386bParams;
  var today = _ch386bDay();
  var cash = _ch386bCash();
  var st = _ch386bPeek();
  var fr = _ch386bFranchise();
  var brand = _ch386bBrandRep();
  var list = fr ? fr.stores.filter(function (s) {
    return _ch386bIsObj(s) && !_ch386bBadId(s.id);
  }).slice(0, 1000) : null;
  var group = {
    cashYuan: cash,
    storesKnown: !!list,
    enabled: fr ? !!fr.enabled : null,
    storeCount: list ? list.length : 0,
    openCount: 0, monthlyRevYuan: 0, arrearsYuan: 0,
    inspectedCount: 0, inspectedAvg: null, warnedCount: 0,
    appealFactor: 1,
    brandAvg: brand ? brand.avg : null,
  };
  var rows = (list || []).map(function (s) {
    return _ch386bRow(s, fr, brand, group);
  });
  var inspectedSum = 0;
  rows.forEach(function (r) {
    if (!r.open) return;
    group.openCount++;
    if (r.monthlyRev != null) group.monthlyRevYuan += r.monthlyRev;
    if (r.arrears != null) group.arrearsYuan += r.arrears;
    if (r.inspectAvg != null) {
      group.inspectedCount++;
      inspectedSum += r.inspectAvg;
    }
    if (r.warnLevel >= 2) group.warnedCount++;
  });
  if (group.inspectedCount > 0) {
    group.inspectedAvg = Math.round(inspectedSum / group.inspectedCount);
    /* 想加盟的人踊不踊跃与加盟招商同一把尺：巡检均分
     * 偏离七十分与正式警告店数共同决定，封顶摆数，
     * 不另开第二条因果、不折成钱。 */
    group.appealFactor = Math.round(Math.max(0.85, Math.min(1.15,
      1 + (group.inspectedAvg - 70) * 0.005 -
      group.warnedCount * 0.03)) * 1000) / 1000;
  }
  var rowById = Object.create(null);
  rows.forEach(function (r) {
    rowById[r.id] = r;
    var rec = st && st.stores ? st.stores[r.id] : null;
    r.helpCount = rec ? rec.count : 0;
    r.lastDay = rec ? rec.lastDay : 0;
    r.lastTxt = r.lastDay ? _ch386bDate(r.lastDay) : '';
    r.nextDay = r.lastDay ? r.lastDay + P.coolDays : 0;
    r.nextTxt = r.nextDay > today ? _ch386bDate(r.nextDay) : '';
  });
  rows.sort(function (a, b) {
    if (a.open !== b.open) return a.open ? -1 : 1;
    var wa = (a.warnLevel || 0) * 100 + a.overdueTaskCount * 10 +
      (a.inspectAvg == null ? 0 : 100 - a.inspectAvg);
    var wb = (b.warnLevel || 0) * 100 + b.overdueTaskCount * 10 +
      (b.inspectAvg == null ? 0 : 100 - b.inspectAvg);
    return wb - wa || (b.arrears || 0) - (a.arrears || 0);
  });
  var want = selId != null && selId !== '' ? String(selId) : _ch386bSelId;
  var sel = want ? rowById[want] || null : null;
  if (!sel) sel = rows.filter(function (r) { return r.open; })[0] ||
    rows[0] || null;
  var missing = [];
  if (!list) {
    missing.push('加盟店的账暂缺，哪家店口碑最要紧先看不了，不编店名。');
  } else if (!rows.length) {
    missing.push(fr && fr.enabled
      ? '加盟已经开放，还没有加盟店开业，口碑这串先空着。'
      : '加盟还没开放，没有加盟店，口碑这串先空着。');
  }
  if (cash == null) {
    missing.push('公司现金的账还没对上，干预要花多少、够不够付先看不了。');
  }
  if (sel && sel.missing.length) {
    missing.push(sel.name + '的' + sel.missing.join('、') +
      '暂缺，读到多少摆多少，不拿估算数充数。');
  }
  var review = _ch386bReview(st, rowById, today);
  var text;
  if (!rows.length) {
    text = !list
      ? '加盟店的账还没对上，口碑这串先看不了，不编巡店分、不编月结。'
      : '眼下没有加盟店，口碑这串先空着，等第一家加盟店开业再看。';
  } else {
    text = '在营加盟店 ' + group.openCount + ' 家，月报数加起来约 ' +
      _ch386bMoney(group.monthlyRevYuan) +
      (group.arrearsYuan > 0
        ? '，账上挂着欠款共 ' + _ch386bMoney(group.arrearsYuan) : '，没挂欠款') +
      '。眼下看的是' + sel.name +
      (sel.inspectAvg != null
        ? '，巡店均分 ' + sel.inspectAvg + ' 分' : '，还没巡过店') +
      (sel.warnLevel > 0 ? '，摘牌警告 ' + sel.warnLevel + ' 级' : '') +
      (sel.openTaskCount > 0
        ? '，' + sel.openTaskCount + ' 项整改没改完' : '') +
      (brand ? '，牌子口碑综合约 ' + brand.avg + ' 分' : '') +
      (sel.monthlyRev != null
        ? '，月报数约 ' + _ch386bMoney(sel.monthlyRev) : '，月报数暂缺') +
      '。月结只认月结单，欠款催收才进现金。' +
      (cash == null ? '' : '公司现金眼下 ' + _ch386bMoney(cash) + '。');
  }
  return {
    known: rows.length > 0, day: today, dateTxt: _ch386bDate(today),
    cashYuan: cash, group: group, brand: brand,
    rows: rows.slice(0, P.topRows), allRows: rows,
    selId: sel ? sel.id : '', sel: sel,
    chain: sel ? _ch386bChain(sel, group) : [],
    steps: sel ? {
      accompany: _ch386bStep(sel, 'accompany', today, cash),
      tasting: _ch386bStep(sel, 'tasting', today, cash),
    } : null,
    history: review.history, review: review,
    missing: missing, text: text,
  };
}

/* ---------- 大额核对（与其它部门同一道门） ---------- */
function _ch386bGate(fee, opts, what) {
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
      _ch386bMoney(fee) + '，没确认之前一分钱不动。',
  };
}
function _ch386bGateRollback(opts) {
  try {
    if (typeof governanceMajorGateRollback === 'function') {
      governanceMajorGateRollback(opts);
    }
  } catch (e) {}
}
function _ch386bGateCommit(opts) {
  try {
    if (typeof governanceMajorGateCommit === 'function') {
      governanceMajorGateCommit(opts);
    }
  } catch (e) {}
}
/* 公司现金一处出口：督导陪改与街坊试吃的办事费只从这
 * 里走，misc 科目、挂这家加盟店编号。付不出去整笔不
 * 动。 */
function _ch386bPayCompany(total, why, storeId) {
  try {
    return !!(typeof GAME !== 'undefined' && GAME.mut && GAME.mut.money &&
      typeof GAME.mut.money.spend === 'function' &&
      GAME.mut.money.spend(total, why,
        { acct: 'misc', bizRef: { type: 'chain386b', id: storeId },
          memo: why }));
  } catch (e) { return false; }
}
/* 付了钱记录却没留住时的退回出口：照原金额退回公司
 * 现金、摘要写清退回与单号，不冒充干预凭证；退不回
 * 去就明说，不装没事。 */
function _ch386bRefundCompany(total, docNo, bizId) {
  try {
    var why = '办事费退回（单号 ' + docNo + '）';
    return !!(typeof GAME !== 'undefined' && GAME.mut && GAME.mut.money &&
      typeof GAME.mut.money.earn === 'function' &&
      GAME.mut.money.earn(total, why,
        { acct: 'misc', bizRef: { type: 'chain386b', id: bizId },
          memo: why }));
  } catch (e) { return false; }
}
/* 付钱后验记录存活：照白名单再收一遍后这张单还在，
 * 才算真办成；不在就是快照越界被清洗丢掉，须退钱。 */
function _ch386bRecordAlive(docNo) {
  var st = _ch386bPeek();
  return !!(st && Array.isArray(st.entries) &&
    st.entries.some(function (e) { return e.docNo === docNo; }));
}

/* ---------- 亲手干预：督导陪改整改项 / 街坊试吃回访（两步确认） ---------- */
function chain386bHelp(storeId, kindName, confirmed, opts) {
  opts = (opts && typeof opts === 'object' && !Array.isArray(opts)) ? opts : {};
  var kind = _ch386bKindId(kindName);
  if (!kind) {
    return _ch386bReject('kind',
      '没认出办哪一件，先选督导陪改整改项还是街坊试吃回访再办，钱一分没动。');
  }
  var view0 = chain386bView(storeId);
  var row0 = view0.sel;
  if (!row0 || String(row0.id) !== String(storeId)) {
    return _ch386bReject('store',
      '没认出这是哪家加盟店，先选一家再办，钱一分没动。');
  }
  var today = _ch386bDay();
  var view = view0;
  var row = row0;
  var step = view.steps ? view.steps[kind] : null;
  if (!step || !step.can) {
    return _ch386bReject('help',
      row.name + '这一回先办不了：' + (step ? step.why : '这家店的账暂缺') +
        '，钱一分没动。',
      { storeId: row.id, kind: kind, monthlyRev: row.monthlyRev,
        totalYuan: step ? step.totalYuan : 0 });
  }
  /* v4.21审计：确认绑全快照（整行样子+现金+日子），问后漂移重确认。 */
  var confirmKey421 = kind + ':' +
    (row.id != null ? row.id : row.dishId) + ':' + step.totalYuan +
    ':' + today + ':' + row.phase + ':' +
    JSON.stringify(row) + ':' + view.cashYuan;
  if (confirmed !== true) {
    _ch386bConfirm = confirmKey421;
    _ch386bSelId = row.id;
    return _ch386bReject('confirm',
      '真要给' + row.name + step.kindName + '吗？' +
      (row.inspectAvg != null
        ? '巡店均分 ' + row.inspectAvg + ' 分' +
          (row.openTaskCount > 0
            ? '、' + row.openTaskCount + ' 项整改没改完' : '') +
          (row.warnLevel > 0 ? '、摘牌警告 ' + row.warnLevel + ' 级' : '') +
          '，' : '还没巡过店，') +
      '月报数约 ' + _ch386bMoney(row.monthlyRev) +
      (row.arrears > 0 ? '，账上挂着欠款 ' + _ch386bMoney(row.arrears) : '') +
      (row.brand ? '，牌子口碑综合约 ' + row.brand.avg + ' 分' : '') +
      '。' + (kind === 'accompany'
        ? '总部督导到店陪加盟商' + (row.partnerName || '') +
          '把没改完的整改项逐项改到位、出品服务卫生台账当场过一遍，办事底钱 '
        : '请周边街坊与老客人试吃回访、把意见一条条记下来当场改给客人看，办事底钱 ') +
      _ch386bMoney(step.baseYuan) + '、跑动花费 ' +
      _ch386bMoney(step.subYuan) + '，一共 ' +
      _ch386bMoney(step.totalYuan) +
      '，钱从公司现金出。这一笔只记你亲手办过这件事和当时口碑，' +
      '不改巡店分与整改任务、不改月报数与月结、不替加盟商缴欠款，' +
      '改没改好仍看下一次巡店复检，欠款催收仍走加盟原来那条路。' +
      '一个月后回看当时与眼下对照。想好了再确认，什么都还没变。',
      { needConfirm: true, storeId: row.id, kind: kind,
        monthlyRev: row.monthlyRev, inspectAvg: row.inspectAvg,
        totalYuan: step.totalYuan });
  }
  if (_ch386bConfirm.indexOf(kind + ':' +
        (row.id != null ? row.id : row.dishId) + ':') === 0 &&
      _ch386bConfirm !== confirmKey421) {
    var askedYuan421 = +String(_ch386bConfirm).split(':')[2];
    _ch386bConfirm = confirmKey421;
    _ch386bSelId = row.id != null ? row.id : row.dishId;
    return _ch386bReject('confirm',
      '这一回和刚才问你时对不上了：刚才一共 ' +
      _ch386bMoney(isFinite(askedYuan421) ? askedYuan421 : 0) +
      '，眼下一共 ' + _ch386bMoney(step.totalYuan) +
      '，日子或眼下的样子也可能变了，钱一分没动。照眼下再确认一遍，确认了才办。',
      { needConfirm: true, kind: kind,
        askedYuan: isFinite(askedYuan421) ? askedYuan421 : null,
        totalYuan: step.totalYuan });
  }
  var gateOpts = {
    confirm: true, founderConfirmed: opts.founderConfirmed === true,
  };
  var gate = _ch386bGate(step.totalYuan, gateOpts, '这一回干预');
  if (gate) { _ch386bMsg = gate.msg; return gate; }
  /* 确认了才落键；办不成把新格收走，整笔零副作用 */
  var hadKey = _ch386bHasState();
  var st = _ch386bEnsure();
  var undoKey = function () {
    if (!hadKey) {
      try { delete GAME.state.cross.chain386b; } catch (e) {}
    }
  };
  if (!st) {
    _ch386bGateRollback(gateOpts);
    return _ch386bReject('state', '眼下记不下这一笔，过会儿再试，钱一分没动。');
  }
  /* 动手前再对一遍月报数与巡店分，对不上整笔不动 */
  var fresh = chain386bView(row.id);
  var freshRow = fresh.sel;
  var freshStep = fresh.steps ? fresh.steps[kind] : null;
  if (!freshRow || String(freshRow.id) !== String(row.id) ||
      !freshStep || !freshStep.can ||
      JSON.stringify(freshRow) !== JSON.stringify(row) ||
      fresh.cashYuan !== view.cashYuan ||
      freshRow.monthlyRev !== row.monthlyRev ||
      freshRow.inspectAvg !== row.inspectAvg ||
      freshStep.totalYuan !== step.totalYuan) {
    undoKey();
    _ch386bGateRollback(gateOpts);
    return _ch386bReject('help',
      row.name + '眼下的账和刚才对不上，先不办，钱一分没动。',
      { storeId: row.id, kind: kind });
  }
  row = freshRow;
  step = freshStep;
  st = _ch386bPeek() || st;
  var seq = _ch386bNextSeq(st);
  var docNo = 'JM-' + _ch386bYmd(today) + '-' + String(seq).padStart(3, '0');
  var basis = row.name + '月报数约 ' +
    _ch386bMoney(row.monthlyRev) +
    (row.inspectAvg != null ? '，巡店均分 ' + row.inspectAvg + ' 分' : '') +
    (row.warnLevel > 0 ? '，摘牌警告 ' + row.warnLevel + ' 级' : '') +
    (row.arrears > 0 ? '，欠款 ' + _ch386bMoney(row.arrears) : '') +
    '；亲手' + step.kindName + '，底钱 ' +
    _ch386bMoney(step.baseYuan) + '、跑动花费 ' +
    _ch386bMoney(step.subYuan) +
    '，钱从公司现金出，不改巡店分整改月结、不替加盟商缴欠款，复检与催收仍走原来那条路。';
  var why = step.kindName + ' ' + row.name +
    ' 月报数 ' + _ch386bMoney(row.monthlyRev) +
    '（单号 ' + docNo + '）';
  if (!_ch386bPayCompany(step.totalYuan, why, row.rawId)) {
    undoKey();
    _ch386bGateRollback(gateOpts);
    return _ch386bReject('settle',
      '这一回的钱没能付出去，干预没办成，钱一分没动，稍后再试。',
      { storeId: row.id, kind: kind });
  }
  st.seq = Math.max(Math.min(st.seq || 0, 999999999), seq);
  st.entries.unshift({
    id: 'chain386b-' + seq, docNo: docNo, kind: kind,
    kindName: step.kindName,
    storeId: row.id, storeName: row.name,
    monthlyRevBefore: row.monthlyRev,
    inspectAvgBefore: row.inspectAvg, warnBefore: row.warnLevel,
    arrearsBefore: row.arrears,
    satisfactionBefore: row.satisfaction,
    brandAvgBefore: row.brand ? row.brand.avg : null,
    baseYuan: step.baseYuan, subYuan: step.subYuan,
    totalYuan: step.totalYuan,
    day: today, basis: basis, seqNo: seq, verified: true,
  });
  _ch386bPeek(); /* 照白名单再收一遍，次数与日子现算 */
  if (!_ch386bRecordAlive(docNo)) {
    var refunded = _ch386bRefundCompany(step.totalYuan, docNo, row.rawId);
    _ch386bGateRollback(gateOpts);
    undoKey();
    _ch386bConfirm = '';
    return _ch386bReject('settle',
      refunded
        ? '这一回的账没能记稳，办事费已退回公司现金，先不办，稍后再试。'
        : '这一回的账没能记稳，办事费退回也失败了，先别重复办，核对公司现金流水（单号 ' + docNo + '）再说。',
      { storeId: row.id, kind: kind });
  }
  _ch386bGateCommit(gateOpts);
  _ch386bConfirm = '';
  _ch386bSelId = row.id;
  try {
    if (typeof feedAdd === 'function') {
      feedAdd('加盟事业中心',
        row.partnerName ? row.name + '加盟商' + row.partnerName : '加盟督导',
        '亲手给' + row.name + step.kindName + '，花了 ' +
        _ch386bMoney(step.totalYuan) + '（单号 ' + docNo +
        '）；当时巡店均分 ' +
        (row.inspectAvg != null ? row.inspectAvg + ' 分' : '暂缺') +
        '，一个月后回看对照。',
        '加盟');
    }
  } catch (e) {}
  _ch386bMsg = '✓ ' + _ch386bDate(today) + '，给' + row.name +
    step.kindName + '（单号 ' + docNo + '），花了 ' +
    _ch386bMoney(step.totalYuan) + '（底钱 ' +
    _ch386bMoney(step.baseYuan) + '、跑动花费 ' +
    _ch386bMoney(step.subYuan) + '）；当时巡店均分 ' +
    (row.inspectAvg != null ? row.inspectAvg + ' 分' : '暂缺') + '，' +
    _ch386bDate(today + _ch386bParams.coolDays) +
    '回看当时与眼下对照。同一家加盟店隔三十天再办下一回。';
  return {
    ok: true, docNo: docNo, kind: kind, kindName: step.kindName,
    storeId: row.id, storeName: row.name,
    monthlyRevBefore: row.monthlyRev,
    inspectAvgBefore: row.inspectAvg, warnBefore: row.warnLevel,
    arrearsBefore: row.arrears,
    satisfactionBefore: row.satisfaction,
    brandAvgBefore: row.brand ? row.brand.avg : null,
    baseYuan: step.baseYuan, subYuan: step.subYuan,
    totalYuan: step.totalYuan,
    dateTxt: _ch386bDate(today), basis: basis, msg: _ch386bMsg,
  };
}
/* 统一动作入口：卡片按钮与别处调用都走这里 */
function chain386bAct(act, arg, confirmed) {
  var kind = _ch386bKindId(act);
  if (kind) {
    var storeId = arg && typeof arg === 'object' ? arg.storeId : arg;
    return chain386bHelp(storeId, kind, confirmed === true,
      { founderConfirmed: confirmed === true });
  }
  return { ok: false, reason: 'act', msg: '这件事先不做，加盟店口碑这串慢慢看。' };
}

/* ---------- 卡片：加盟店口碑怎么传到账上（只看不落键） ---------- */
function _ch386bBtnStyle(disabled, active) {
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
function _ch386bHeadStyle() {
  return 'margin-top:10px;font-weight:700;color:#E8C87E;overflow-wrap:anywhere';
}
function _ch386bSubStyle() {
  return 'opacity:.82;font-size:12px;color:#D8E2DC;overflow-wrap:anywhere';
}
function _ch386bRowHtml(label, amountTxt, note) {
  return '<div style="box-sizing:border-box;display:flex;flex-wrap:wrap;' +
    'justify-content:space-between;gap:4px 12px;min-width:0;' +
    'padding:4px 0;border-top:1px solid rgba(216,178,106,.28)">' +
    '<span style="flex:1 1 160px;min-width:0;overflow-wrap:anywhere">' +
    _ch386bEsc(label) +
    (note ? ' <span style="' + _ch386bSubStyle() + '">' +
      _ch386bEsc(note) + '</span>' : '') +
    '</span><span style="flex:0 1 auto;min-width:0;text-align:right;' +
    'font-weight:700;overflow-wrap:anywhere;color:#E8C87E">' +
    _ch386bEsc(amountTxt) + '</span></div>';
}
function chain386bCardHTML() {
  var view = chain386bView();
  var html = '<div class="chain386b-card" style="' +
    'box-sizing:border-box;min-width:0;overflow-wrap:anywhere;' +
    'background:linear-gradient(165deg,rgba(20,36,44,.92),' +
    'rgba(24,42,50,.88) 58%,rgba(18,32,40,.92));' +
    'backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);' +
    'border:1px solid rgba(216,178,106,.45);' +
    'border-left:4px solid #C99A3C;border-radius:16px;' +
    'padding:12px;color:#F3EAD8">';
  html += '<div style="' + _ch386bSubStyle() + '">' +
    '加盟事业与各店督导把口碑这串摆开看：巡店均分多少、' +
    '整改几项警告几级、牌子在客人心里多少分、加盟商还想不想干、' +
    '月报数多少、月结到账欠着多少；哪家店口碑最要紧，' +
    '就亲手督导陪改整改项、或街坊试吃回访。' +
    '月结只认月结单，欠款催收才进现金。' +
    '</div>';
  if (_ch386bMsg) {
    html += '<div role="status" style="margin:6px 0;overflow-wrap:anywhere">' +
      _ch386bEsc(_ch386bMsg) + '</div>';
  }
  html += '<div style="margin:6px 0;overflow-wrap:anywhere">' +
    _ch386bEsc(view.text) + '</div>';
  html += '<div style="' + _ch386bHeadStyle() + '">▲ 哪家加盟店口碑最要紧</div>';
  if (!view.rows.length) {
    html += '<div style="' + _ch386bSubStyle() + ';padding:2px 0">' +
      '加盟店名单暂缺，排行先空着，不编哪家店口碑最要紧。</div>';
  }
  /* 排行先摆前几家店，其余说清还有多少、点开都能选。 */
  var rowsShown = (_ch386bShowAll && view.allRows) ? view.allRows : view.rows;
  if (view.allRows && view.allRows.length > view.rows.length) {
    html += '<div style="' + _ch386bSubStyle() + ';padding:2px 0">' +
      (_ch386bShowAll
        ? '一共 ' + view.allRows.length + ' 家加盟店，全摆出来了。'
        : '先摆前 ' + view.rows.length + ' 家加盟店，还有 ' +
          (view.allRows.length - view.rows.length) +
          ' 家没摆出来。') + '</div>';
    html += '<button type="button" data-ch386b-act="more" style="' +
      _ch386bBtnStyle(false, _ch386bShowAll) + '">' +
      (_ch386bShowAll ? '收起，只看前 ' + view.rows.length + ' 家加盟店'
        : '展开全部 ' + view.allRows.length + ' 家加盟店，挨个都能选') +
      '</button>';
  }
  rowsShown.forEach(function (r) {
    var active = r.id === view.selId;
    html += '<div style="box-sizing:border-box;min-width:0;padding:5px 0;' +
      'border-top:1px solid rgba(216,178,106,.28)">';
    html += _ch386bRowHtml(
      (r.open ? '● ' : '■ ') + r.name,
      r.inspectAvg == null ? '还没巡过店'
        : '巡店均分 ' + r.inspectAvg + ' 分',
      [[[r.city, r.zone].filter(Boolean).join(' · '),
        r.partnerName ? '加盟商' + r.partnerName : '',
        r.openTaskCount > 0 ? r.openTaskCount + ' 项整改没改完' : '',
        r.warnLevel > 0 ? '摘牌警告 ' + r.warnLevel + ' 级' : '',
        r.arrears > 0 ? '欠款 ' + _ch386bMoney(r.arrears) : '',
        r.monthlyRev != null
          ? '月报数约 ' + _ch386bMoney(r.monthlyRev) : '',
        r.open ? '' : r.status].filter(Boolean).join('，'),
       r.lastDay ? '上回' + r.lastTxt + '办过' +
         (r.nextTxt ? '，' + r.nextTxt + '之后再办' : '') : '',
      ].filter(Boolean).join('；'));
    html += '<button type="button" data-ch386b-act="sel|' +
      _ch386bEsc(encodeURIComponent(r.id)) +
      '" aria-pressed="' + (active ? 'true' : 'false') + '" style="' +
      _ch386bBtnStyle(false, active) + '">' +
      (active ? '● 正在看这家' : '◆ 看这家') + ' · ' +
      _ch386bEsc(r.name) + '</button>';
    html += '</div>';
  });
  /* 选中加盟店的完整链条 */
  if (view.sel) {
    html += '<div style="' + _ch386bHeadStyle() + '">☰ ' +
      _ch386bEsc(view.sel.name) + '这一串</div>';
    view.chain.forEach(function (s) {
      html += _ch386bRowHtml(s.label, s.value, '');
      html += '<div style="' + _ch386bSubStyle() + ';padding:2px 0">' +
        _ch386bEsc(s.text) + '</div>';
    });
  }
  view.missing.forEach(function (m) {
    html += '<div style="' + _ch386bSubStyle() + ';padding:2px 0">' +
      _ch386bEsc(m) + '</div>';
  });
  /* 亲手干预 */
  if (view.sel && view.steps) {
    var sel = view.sel;
    html += '<div style="' + _ch386bHeadStyle() + '">¥ 亲手干预 · ' +
      _ch386bEsc(sel.name) + '</div>';
    html += '<div style="margin:4px 0;overflow-wrap:anywhere">' +
      '钱从公司现金出、记在这家加盟店名下；这一笔只记干预本身与当时口碑，' +
      '不改巡店分与整改任务、不改月报数与月结、不替加盟商缴欠款，' +
      '改没改好仍看下一次巡店复检，一个月后回看当时与眼下对照。' +
      '</div>';
    _ch386bKinds.forEach(function (kind) {
      var step = view.steps[kind];
      var confirming = _ch386bConfirm.indexOf(kind + ':' + sel.id + ':') === 0;
      html += '<div style="display:flex;flex-wrap:wrap;min-width:0">';
      if (confirming) {
        html += '<span style="flex:1 1 220px;min-width:0;margin:4px 0;' +
          'overflow-wrap:anywhere">真要给' + _ch386bEsc(sel.name) +
          step.kindName + '吗？一共 ' + _ch386bMoney(step.totalYuan) +
          '，钱从公司现金出。</span>';
        html += '<button type="button" data-ch386b-act="yes|' + kind + '|' +
          _ch386bEsc(encodeURIComponent(sel.id)) + '" style="' +
          _ch386bBtnStyle(false, true) + '">¥ 就这样办</button>';
        html += '<button type="button" data-ch386b-act="no" style="' +
          _ch386bBtnStyle(false, false) + '">✦ 再想想</button>';
      } else {
        html += '<button type="button" data-ch386b-act="ask|' + kind + '|' +
          _ch386bEsc(encodeURIComponent(sel.id)) + '"' +
          (step.can ? '' : ' disabled') + ' style="' +
          _ch386bBtnStyle(!step.can, false) + '">¥ ' + step.kindName +
          ' · ' + _ch386bMoney(step.totalYuan) + '</button>';
      }
      html += '</div>';
      html += '<div style="' + _ch386bSubStyle() + ';padding:2px 0">' +
        step.kindName + '，底钱 ' +
        _ch386bMoney(step.baseYuan) + '、跑动花费 ' +
        _ch386bMoney(step.subYuan) + '；' +
        _ch386bEsc(step.why) + '。</div>';
    });
  }
  /* 一个月回看 */
  html += '<div style="' + _ch386bHeadStyle() + '">☰ 一个月回看</div>';
  html += '<div style="margin:4px 0;overflow-wrap:anywhere">' +
    _ch386bEsc(view.review.text) + '</div>';
  if (view.history.length > 6) {
    html += '<div style="' + _ch386bSubStyle() + ';padding:2px 0">' +
      '流水一共 ' + view.history.length + ' 笔，先摆最近 6 笔，还有 ' +
      (view.history.length - 6) + ' 笔更早的没摆出来。</div>';
  }
  view.history.slice(0, 6).forEach(function (e) {
    html += '<div style="' + _ch386bSubStyle() + ';padding:2px 0">' +
      _ch386bEsc(e.text) + '</div>';
  });
  html += '</div>';
  return html;
}
function chain386bBind(root, rerender) {
  if (!root || !root.querySelectorAll) return;
  var done = function (m) {
    _ch386bMsg = m || '';
    if (typeof rerender === 'function') rerender();
    else if (root) { root.innerHTML = chain386bCardHTML(); chain386bBind(root); }
  };
  root.querySelectorAll('[data-ch386b-act]').forEach(function (b) {
    if (b._ch386bBound) return; /* 同一按钮绑两次会点一次办两遍 */
    b._ch386bBound = true;
    b.addEventListener('click', function () {
      var act = String(b.getAttribute('data-ch386b-act') || '');
      var parts = act.split('|');
      var r = null;
      var decode = function (v) {
        try { return decodeURIComponent(v || ''); } catch (e) { return v || ''; }
      };
      if (act === 'more') {
        _ch386bShowAll = !_ch386bShowAll;
        done('');
        return;
      } else if (parts[0] === 'sel') {
        _ch386bSelId = decode(parts[1]);
        _ch386bConfirm = '';
        done('');
        return;
      } else if (parts[0] === 'ask') {
        r = chain386bHelp(decode(parts[2]), parts[1]);
        if (!r || !r.needConfirm) _ch386bConfirm = '';
      } else if (parts[0] === 'yes') {
        r = chain386bHelp(decode(parts[2]), parts[1], true,
          { founderConfirmed: true });
        _ch386bConfirm = '';
      } else if (act === 'no') {
        _ch386bConfirm = '';
        done('先不办，钱还留在公司现金里，整改照常盯着、月结照常走。');
        return;
      }
      done(r && r.msg);
    });
  });
}
/* 总部总览挂载：整张卡摆到眼前，办完事重画。 */
function chain386bMount(el, rerender) {
  if (!el || typeof document === 'undefined' || !document.createElement) return false;
  var card = document.createElement('div');
  card.className = 'miniCard glass';
  card.style.marginBottom = '12px';
  card.innerHTML = '<h4>加盟店口碑怎么传到账上</h4><div id="chain386bCardBox"></div>';
  el.appendChild(card);
  var box = card.querySelector ? card.querySelector('#chain386bCardBox') : null;
  if (!box) return false;
  var draw = function () {
    box.innerHTML = chain386bCardHTML();
    chain386bBind(box, typeof rerender === 'function' ? rerender : draw);
  };
  draw();
  return true;
}
/* ================= 加盟店口碑怎么传到账上结束 v3.86 ================= */
