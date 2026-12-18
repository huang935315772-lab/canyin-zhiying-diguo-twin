/* ================= 商场扣点怎么传到账上（sandbox/chain394b.js）v3.94 =================
 * 五链新一条：把一家开在商场里的店、商场按联营扣点
 * 抽走的那一截，一路摆到账上——商场扣几个点、每单
 * 客人付的钱到手剩多少、对账结算周期压着多少钱多久、
 * 门店毛利还剩多少、传到集团现金多少，扣点谈判准备
 * 与对账催结跑动两头现金摆哪头，商场物业、店长、总
 * 部运营财务、客人四方谁连着谁，一张卡看清；老板亲
 * 手选一件办，钱真从公司现金出、留单号凭证；一个月
 * 后回看当时与眼下对照。
 *   ① 链条只读现账守卫（v3.97 起扣点认提成租约租金
 *      对账流水：应交减合同保底为提成那截）：门店名单只窥视门店原格（店
 *      名、城市、商圈、业态、店长、状态、座位、评
 *      分、店况、昨日营收单量与净利）；本月扣点、营
 *      收、租金、商场结算到账只窥视总账流水原格里
 *      挂这家店号的流水（扣点认摘要写扣点的花费，
 *      营收认门店营收科目进账，租金认租金科目且摘
 *      要不写扣点，结算认摘要写商场结算、联营结
 *      算、对账结算的进账）。绝不调会补种子、会清
 *      洗的入口，只看不落键、也不替总账落键。现账
 *      没有单独的扣点比例字段、没有结算周期与压款
 *      金额字段：比例只拿本月真记的扣点额除本月真
 *      记的营收流水现算，扣点或营收哪一头没记就明
 *      说暂缺、不估比例；结算只摆真记的到账笔数金
 *      额与最近一笔日子，没记就明说压款暂缺、不编
 *      天数不编压款。扣点已在总账那条路算过，不重
 *      复算。公司本月利润守卫读成本那张卡。哪一环
 *      读不到明说暂缺，不编扣点、不编到手、不编毛
 *      利。
 *   ② 亲手干预两件，选一件办：扣点谈判准备（把这
 *      家店流水、周边租金、续约条件整理成谈判材料，
 *      底钱加照日营收算的跑动花费，封顶），或对账
 *      催结跑动（拿对账单去商场财务对数催结算，底
 *      钱加照日营收算的花费，封顶）。先问一句、确
 *      认了才真办。钱只从公司现金一处出（misc 科
 *      目、挂这家店编号），单号凭证留一笔。这一笔
 *      只记干预本身与办时快照：当时扣点样子、本月
 *      扣点额与笔数、本月营收流水、扣点比例、日营
 *      收与单量，往后回看与眼下对照。不改总账流
 *      水、不改扣点比例、不替商场结算到账（比例与
 *      结算仍走合同与商场财务那条路），同一笔钱不
 *      在两处算；不保证谈得下来、催得回来，没被选
 *      中的店一分一毫不动。没记扣点、没开门的店不
 *      花这笔钱，日常安排就够。
 *   ③ 防重复花钱：同一家店隔三十天再办下一回（两件
 *      合算冷却）。总账流水、本月营收流水、日营收
 *      暂缺、没记扣点、现金不够，整笔不动并明说为
 *      什么。大额另过既有重大事项核对，没确认之前
 *      一分钱不动。
 *   ④ 一个月回看只读现账：每笔记录办时各环读数对眼
 *      下同一家店各环读数，满没满一个月、哪天回看
 *      摆明；近一个月与再往前一个月办过几回、共花
 *      多少对照。只看变化、不把变化都算到这一笔头
 *      上。不另记一份账。
 * 状态挂 GAME.state.cross.chain394b（随全量克隆进存
 * 档，格式仍为 1），懒种子：只看卡、看链条、选店都
 * 不落键，第一次真确认干预才落键；旧档没有这一格照
 * 常打开，开局零变化。读档清洗只认白名单字段：记录
 * 须种类对、店编号与店名样子对、办时确记着扣点且
 * 比例照本月扣点除本月营收对得上、扣点样子与比例
 * 对得上、办事花费照规矩重算对平、单号样子对且单
 * 号里的日子与记录日子对得上、日子不在往后，重复
 * 单号只留一笔；先按日子新旧排好再留最近六十笔，
 * 公司流水里对得上凭证的先留，假记录挤不掉真记
 * 录；同一家店挨得比三十天还近的后到记录不留；每
 * 家店上回日子与次数一律由留下的记录现算，单独塞
 * 进来的假日子不算数、堵不了真干预。文案只写游戏
 * 世界里的事，日期一律年月日，按钮不小于 44px、带
 * 字带形，深玻璃面板浮在城市之上；行与按钮都能折
 * 行、不写死不换行，窄处也不重叠不裁切。
 * 集成（集成组）：
 *   - 拼版清单加本文件一块，并同步 twin 仓库 sandbox/
 *     镜像再拼版；排在 chain394a.js 之后（门店名
 *     单、总账流水、成本那张卡都守卫读取，未拼入
 *     也不报错：读不到明说暂缺，干预会被婉拒、零
 *     副作用）。区块头尾标记见文件首尾两行；加块
 *     时同步把前一区块的 end 改成本文件区块头，本
 *     文件区块 end 写后一区块头；
 *   - 挂载：总部总览加独立容器 chain394bBox，再
 *     chain394bMount(容器) 一行（第二个参数可给整页
 *     重画回调，不给则卡内自重画）；或
 *     chain394bCardHTML() 摆卡 + chain394bBind(root,
 *     rerender) 绑按钮；
 *   - 读档后调 chain394bRestore(存档里的
 *     cross.chain394b，旧档传 undefined 清残留），与
 *     chain394aRestore 同处调用；save.js 照 392 模
 *     式登记：深裁豁免表加 chain394b: 1，恢复处加
 *     一行 chain394b（函数不在场时走 _saveForceSubkey
 *     兜底）。只读看现状调 chain394bView()（可传店
 *     编号或店名选一家）。动作入口：chain394bHelp(店
 *     编号, 'negotiate'|'chase') 先问一句、
 *     chain394bHelp(店编号, 种类, true) 确认真办，或
 *     统一走 chain394bAct('negotiate'|'chase', 店编号,
 *     confirmed)。
 * 函数名查重：chain394b / _ch394b 前缀在 sandbox 内无
 * 重名（2026-12-18 grep 核过，node_modules 除外）。 */
var _ch394bParams = {
  coolDays: 30,           /* 同一家店隔这么久再办下一回 */
  windowDays: 30,         /* 回看对照：近一个月对再往前一个月 */
  entryCap: 60,           /* 干预记录留最近这么多笔 */
  heavyRatePct: 18,       /* 扣点比例到这条线算扣点吃紧 */
  negotiate: { baseYuan: 1200, revPct: 5, capYuan: 5000 },
  chase: { baseYuan: 800, revPct: 4, capYuan: 4000 },
  topRows: 8,             /* 卡上先摆最要紧的这么多家 */
};
var _ch394bKinds = ['negotiate', 'chase'];
var _ch394bKindNames = { negotiate: '扣点谈判准备', chase: '对账催结跑动' };
var _ch394bDocPrefix = { negotiate: 'KT', chase: 'DC' };
var _ch394bPhaseNames = { heavy: '扣点吃紧', paying: '扣点在扣',
  calm: '没记扣点', closed: '没开门', missing: '扣点账暂缺' };
var _ch394bSelId = '';    /* 卡上点选的店，只存页面变量 */
var _ch394bMsg = '';
var _ch394bConfirm = '';  /* 先问一句时记下种类与店，只记在眼前 */
var _ch394bShowAll = false; /* 排行展开全部店，只存页面变量 */

/* ---------- 小工具 ---------- */
function _ch394bEsc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
  });
}
function _ch394bNum(v, lo, hi, dft) {
  var n = +v;
  if (!isFinite(n)) return dft;
  return Math.max(lo, Math.min(hi, n));
}
function _ch394bRound1(n) { return Math.round((+n || 0) * 10) / 10; }
function _ch394bDay() {
  try {
    var d = +GAME.state.time.day;
    if (isFinite(d) && d >= 1 && d <= 100000) return Math.floor(d);
  } catch (e) {}
  try { return (typeof gDay !== 'undefined' && isFinite(+gDay)) ? Math.floor(+gDay) : 214; }
  catch (e) { return 214; }
}
/* 日历锚点：第 1 天 = 2026年5月4日（store.js 唯一来源） */
function _ch394bDate(day) {
  try { if (typeof fmtDate === 'function') return fmtDate(day); } catch (e) {}
  var dt = new Date(2026, 4, 4 + (Math.floor(day) - 1));
  return dt.getFullYear() + '年' + (dt.getMonth() + 1) + '月' + dt.getDate() + '日';
}
function _ch394bYmd(day) {
  var dt = new Date(2026, 4, 4 + (Math.floor(day) - 1));
  try { if (typeof gameDate === 'function') dt = gameDate(day); } catch (e) {}
  return dt.getFullYear() + String(dt.getMonth() + 1).padStart(2, '0') +
    String(dt.getDate()).padStart(2, '0');
}
function _ch394bYm(day) {
  var dt = new Date(2026, 4, 4 + (Math.floor(day) - 1));
  try { if (typeof gameDate === 'function') dt = gameDate(day); } catch (e) {}
  return dt.getFullYear() + '-' + String(dt.getMonth() + 1).padStart(2, '0');
}
function _ch394bMoney(yuan) {
  var n = Math.round(+yuan || 0);
  return (n < 0 ? '-¥' : '¥') + Math.abs(n).toLocaleString('zh-CN');
}
function _ch394bState() {
  try {
    return (typeof GAME !== 'undefined' && GAME && GAME.state &&
      typeof GAME.state === 'object') ? GAME.state : null;
  } catch (e) { return null; }
}
function _ch394bIsObj(v) { return !!v && typeof v === 'object' && !Array.isArray(v); }
/* 账上读到的数：是有限数才认，读不到返回 null（暂缺，不编） */
function _ch394bReadNum(v, lo, hi) {
  if (typeof v !== 'number' || !isFinite(v)) return null;
  if (v < lo || v > hi) return null;
  return v;
}
function _ch394bCash() {
  var st = _ch394bState();
  var c = st && st.money ? st.money.cash : null;
  return (typeof c === 'number' && isFinite(c)) ? c : null;
}
function _ch394bReject(reason, msg, extra) {
  var r = { ok: false, reason: reason, msg: msg };
  if (extra) Object.keys(extra).forEach(function (k) { r[k] = extra[k]; });
  _ch394bMsg = msg;
  return r;
}
function _ch394bKindId(v) {
  if (_ch394bKinds.indexOf(v) >= 0) return v;
  var hit = null;
  _ch394bKinds.forEach(function (k) {
    if (_ch394bKindNames[k] === v) hit = k;
  });
  return hit;
}
function _ch394bBadId(id) {
  return id == null || String(id) === '' || String(id) === '__proto__' ||
    String(id) === 'constructor' || String(id) === 'prototype' ||
    !/^[\w-]{1,64}$/.test(String(id));
}
/* 办事花费：底钱加照日营收算的跑动花费，封顶；清洗
 * 时照同一规矩重算对平。 */
function _ch394bCost(kind, dailyRevYuan) {
  var kp = _ch394bParams[kind];
  var basis = Math.max(0, Math.round(+dailyRevYuan || 0));
  var sub = Math.round(basis * kp.revPct / 100 / 100) * 100;
  var total = Math.min(kp.capYuan, kp.baseYuan + sub);
  return { baseYuan: kp.baseYuan, subYuan: total - kp.baseYuan,
    totalYuan: total };
}
/* 扣点吃紧到什么地步：本月扣点占本月营收流水百分之
 * 十八以上算吃紧，记着扣点但比例低一些算在扣；清洗
 * 时照同一规矩对平。 */
function _ch394bPhaseOf(ratePct) {
  if (ratePct == null) return 'missing';
  if (ratePct >= _ch394bParams.heavyRatePct) return 'heavy';
  if (ratePct > 0) return 'paying';
  return 'calm';
}
function _ch394bHasState() {
  try {
    return !!(typeof GAME !== 'undefined' && GAME.state && GAME.state.cross &&
      GAME.state.cross.chain394b &&
      typeof GAME.state.cross.chain394b === 'object' &&
      !Array.isArray(GAME.state.cross.chain394b));
  } catch (e) { return false; }
}
function _ch394bBlank(today) {
  var stores = {};
  try { Object.setPrototypeOf(stores, null); } catch (e) {}
  return { v: 1, seq: 0, engagedDay: today, stores: stores, entries: [], agg: [] };
}
function _ch394bNextSeq(st0) {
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
 * 上，摘要是干预那一处写下的那句，还认得出哪家店、
 * 哪一件、当时扣点比例多少、本月扣点多少；清洗留记
 * 录时这类先留。 */
function _ch394bJournalVerified() {
  var hits = [];
  var st = _ch394bState();
  var journal = st && st.money ? st.money.journal : null;
  if (!Array.isArray(journal)) return hits;
  journal.forEach(function (e) {
    if (!e || typeof e !== 'object') return;
    var memo = String(e.memo || '');
    var kind = memo.indexOf('扣点谈判准备 ') === 0 ? 'negotiate'
      : memo.indexOf('对账催结跑动 ') === 0 ? 'chase' : '';
    if (!kind) return;
    var m = /(?:KT|DC)-(\d{8})-(\d{3,9})(?!\d)/.exec(memo);
    if (!m) return;
    var hM = new RegExp('^' + _ch394bKindNames[kind] +
      ' ([\\s\\S]+) 扣点比例(\\d+(?:\\.\\d+)?)% 本月扣点(\\d+)元(?: 本月营收(\\d+)元 (\\d+)笔 日营收(\\d+)元 (\\d+)单)?（单号 ' +
      m[0] + '）$').exec(memo);
    var biz = (e.bizRef && typeof e.bizRef === 'object' &&
      !Array.isArray(e.bizRef)) ? e.bizRef : null;
    if (!biz || biz.type !== 'chain394b' || biz.id == null) return;
    hits.push({
      docNo: m[0], kind: kind,
      storeName: hM ? hM[1] : null,
      day: Math.floor(_ch394bNum(e.day, 0, 100000, 0)),
      amountYuan: Math.round(-_ch394bNum(e.amountC, -10000000000000, 0, 0) / 100),
      ratePct: hM ? +hM[2] : null,
      deductYuan: hM ? +hM[3] : null,
      monthRevYuan: hM && hM[4] ? +hM[4] : null,
      deductCount: hM && hM[5] ? +hM[5] : null,
      dailyRevYuan: hM && hM[6] ? +hM[6] : null,
      orders: hM && hM[7] ? +hM[7] : null,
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
    if (!biz || biz.type !== 'chain394b' || biz.id == null) return;
    var amt = _ch394bNum(e.amountC, 0, 10000000000000, 0);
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
function _ch394bJournalCovered(day) {
  var st = _ch394bState();
  var money = st && _ch394bIsObj(st.money) ? st.money : null;
  if (!money || !Array.isArray(money.journal)) return false;
  try {
    if (typeof LEDGER === 'undefined' || !LEDGER ||
        typeof LEDGER.post !== 'function') return false;
  } catch (e) { return false; }
  var dropped = +money.journalDroppedDay;
  return !(isFinite(dropped) && dropped >= day);
}
/* 坏档清洗：只认白名单字段。记录须种类对、店编号与店
 * 名样子对、办时确记着扣点且扣点比例照本月扣点额除
 * 本月营收流水对得上、扣点样子与比例对得上、办事花
 * 费照规矩重算对平、单号样子对且单号里的日子与记录
 * 日子对得上、日子不在往后。合格记录先全筛出来再排
 * 新旧截断，前面堆多少垃圾也挤不掉真记录；重复单号
 * 在流水验真排序之后才去重，同单号优先留流水对得上
 * 的那笔。同一家店挨得比三十天还近的后到记录不留；
 * 每家店上回日子与次数由留下的记录现算，单独塞的假
 * 日子不算数。只清洗已有状态，不给旧档添格。 */
function _ch394bClean(st) {
  if (!st || typeof st !== 'object' || Array.isArray(st)) return null;
  var today = _ch394bDay();
  var P = _ch394bParams;
  var hits = _ch394bJournalVerified();
  var entries = [];
  (Array.isArray(st.entries) ? st.entries : [])
    .forEach(function (o) {
      if (!o || typeof o !== 'object' || Array.isArray(o)) return;
      var kind = _ch394bKindId(o.kind);
      if (!kind || _ch394bBadId(o.storeId)) return;
      var storeName = String(o.storeName || '').trim();
      if (!storeName || storeName.length > 60 || /[<>]/.test(storeName)) return;
      var phase = String(o.phaseBefore || '');
      if (['heavy', 'paying'].indexOf(phase) < 0) return;
      var intOf = function (v, hi) {
        var n = _ch394bReadNum(v, 0, hi);
        return n == null ? null : Math.round(n);
      };
      var deduct = intOf(o.deductYuanBefore, 100000000);
      var deductCount = intOf(o.deductCountBefore, 100000);
      var monthRev = intOf(o.monthRevYuanBefore, 100000000);
      var rateRaw = _ch394bReadNum(o.ratePctBefore, 0, 1000000000000);
      var rate = rateRaw == null ? null : _ch394bRound1(rateRaw);
      if (!(deduct > 0) || !(deductCount > 0) || !(monthRev > 0) ||
          rate == null || !(rate > 0)) return;
      if (rate !== _ch394bRound1(deduct / monthRev * 100)) return;
      if (_ch394bPhaseOf(rate) !== phase) return;
      var opt = function (v, lo, hi, round1) {
        if (v == null) return null;
        var n = _ch394bReadNum(v, lo, hi);
        if (n == null) return undefined;
        return round1 ? _ch394bRound1(n) : Math.round(n);
      };
      var orders = opt(o.ordersBefore, 0, 1000000, false);
      var storeRating = opt(o.storeRatingBefore, 0, 5, true);
      var health = opt(o.healthBefore, 0, 100, false);
      if (orders === undefined || storeRating === undefined ||
          health === undefined) return;
      var day = Math.round(_ch394bNum(o.day, 0, 100000, 0));
      if (!(day >= 1) || day > today) return;
      var dailyRev = Math.round(_ch394bNum(o.dailyRevBefore, 0, 100000000, 0));
      if (!(dailyRev > 0)) return;
      if (Math.round(_ch394bNum(o.basisYuan, 0, 1e12, 0)) !== dailyRev) return;
      var cost = _ch394bCost(kind, dailyRev);
      if (Math.round(_ch394bNum(o.baseYuan, 0, 1e12, 0)) !== cost.baseYuan ||
          Math.round(_ch394bNum(o.subYuan, 0, 1e12, 0)) !== cost.subYuan ||
          Math.round(_ch394bNum(o.totalYuan, 0, 1e12, 0)) !== cost.totalYuan) return;
      var docNo = String(o.docNo || '');
      var m = new RegExp('^' + _ch394bDocPrefix[kind] + '-(\\d{8})-(\\d{3,9})$')
        .exec(docNo);
      if (!m || m[1] !== _ch394bYmd(day)) return;
      entries.push({
        id: 'chain394b-' + (+m[2]), docNo: docNo, kind: kind,
        kindName: _ch394bKindNames[kind],
        storeId: String(o.storeId), storeName: storeName,
        phaseBefore: phase,
        ordersBefore: orders, deductYuanBefore: deduct,
        deductCountBefore: deductCount, ratePctBefore: rate,
        monthRevYuanBefore: monthRev,
        dailyRevBefore: dailyRev,
        storeRatingBefore: storeRating, healthBefore: health,
        basisYuan: dailyRev,
        baseYuan: cost.baseYuan, subYuan: cost.subYuan,
        totalYuan: cost.totalYuan,
        day: day, basis: String(o.basis || '').slice(0, 240),
        seqNo: +m[2], verified: false,
      });
    });
  var hitsByDoc = Object.create(null);
  hits.forEach(function (h) {
    if (!h.refunded) (hitsByDoc[h.docNo] || (hitsByDoc[h.docNo] = [])).push(h);
  });
  var claimOk = function (h, e) {
    return h.docNo === e.docNo && h.day === e.day &&
          h.amountYuan === e.totalYuan &&
          h.bizId === e.storeId && h.kind === e.kind &&
          h.storeName === e.storeName &&
          h.ratePct === e.ratePctBefore &&
          h.deductYuan === e.deductYuanBefore &&
          (h.monthRevYuan == null ||
            (h.monthRevYuan === e.monthRevYuanBefore &&
             h.deductCount === e.deductCountBefore &&
             h.dailyRevYuan === e.dailyRevBefore &&
             h.orders === (e.ordersBefore || 0)));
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
    return e.verified || !_ch394bJournalCovered(e.day);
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
  /* 截断优先保流水验真过的：验真过的先留（每家店最
   * 近一笔先保、其余照上限补），没验真的后留且不许
   * 挤掉验真过的、也不许占验真记录的冷却日子。 */
  var latestOf = function (wantVerified) {
    var m = Object.create(null);
    entries.forEach(function (e) {
      if (!!e.verified !== wantVerified) return;
      var cur = m[e.storeId];
      if (!cur || e.day > cur.day ||
          (e.day === cur.day && e.seqNo > cur.seqNo)) m[e.storeId] = e;
    });
    return m;
  };
  var latestVerified = latestOf(true);
  var latestUnverified = latestOf(false);
  var latestCap = Math.max(P.entryCap * 4,
    Object.keys(latestVerified).length +
    Object.keys(latestUnverified).length);
  var kept = [];
  var keptSet = new Set();
  var keptDays = Object.create(null);
  var clashOf = function (e) {
    return (keptDays[e.storeId] || []).some(function (d) {
      return Math.abs(d - e.day) < P.coolDays;
    });
  };
  var keepOne = function (e) {
    kept.push(e); keptSet.add(e);
    (keptDays[e.storeId] || (keptDays[e.storeId] = [])).push(e.day);
  };
  entries.forEach(function (e) {
    if (!e.verified || kept.length >= latestCap) return;
    if (latestVerified[e.storeId] === e) keepOne(e);
  });
  entries.forEach(function (e) {
    if (!e.verified || kept.length >= P.entryCap ||
        keptSet.has(e)) return;
    if (!clashOf(e)) keepOne(e);
  });
  entries.forEach(function (e) {
    if (e.verified || kept.length >= latestCap) return;
    if (latestUnverified[e.storeId] === e && !clashOf(e)) keepOne(e);
  });
  entries.forEach(function (e) {
    if (e.verified || kept.length >= P.entryCap ||
        keptSet.has(e)) return;
    if (!clashOf(e)) keepOne(e);
  });
  entries = kept;
  entries.sort(function (a, b) {
    if (b.day !== a.day) return b.day - a.day;
    return b.seqNo - a.seqNo;
  });
  var storeRecs = {};
  try { Object.setPrototypeOf(storeRecs, null); } catch (e) {}
  /* 单号序号保留存档里记的与留存记录里最大的那个，
   * 记录被截断淘汰后也不重用旧单号，免得重复扣款。 */
  var seq = Math.round(_ch394bNum(st.seq, 0, 999999999, 0));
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
  var _st425 = _ch394bState();
  var _mo425 = _st425 && _ch394bIsObj(_st425.money) ? _st425.money : null;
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
      Math.round(_ch394bNum(st.engagedDay, 0, 100000, 0))),
    stores: storeRecs, entries: entries, agg: _agg425,
  };
}
/* 只看不写回：清洗只在手里算一份，状态原格一字不动，
 * 看卡、看链条、选店都不改存档里的样子。 */
function _ch394bPeek() {
  if (!_ch394bHasState()) return null;
  try { return _ch394bClean(GAME.state.cross.chain394b); }
  catch (e) { return null; }
}
function _ch394bEnsure() {
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return null;
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object' ||
      Array.isArray(GAME.state.cross)) {
    GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  if (!_ch394bHasState()) GAME.state.cross.chain394b = _ch394bBlank(_ch394bDay());
  var clean = _ch394bPeek();
  if (clean) GAME.state.cross.chain394b = clean;
  return clean;
}
/* 读档后以存档为准：传存档里的 chain394b，旧档传
 * undefined 删掉残留，不串档。 */
function chain394bRestore(saved) {
  if (arguments.length === 0) return _ch394bPeek();
  _ch394bMsg = ''; _ch394bConfirm = ''; _ch394bSelId = '';
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return null;
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object' ||
      Array.isArray(GAME.state.cross)) {
    GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  if (saved && typeof saved === 'object' && !Array.isArray(saved)) {
    GAME.state.cross.chain394b =
      _ch394bClean(JSON.parse(JSON.stringify(saved)));
  } else {
    delete GAME.state.cross.chain394b;
  }
  return _ch394bPeek();
}

/* ---------- 读现账（只读，不落键、不替别家的账落键） ---------- */
/* 公司本月利润：守卫读成本那张卡的公司口径，读不到明
 * 说暂缺，不编利润。 */
function _ch394bCompanyProfit() {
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
/* 本月扣点、营收、租金与商场结算流水：只窥视总账原
 * 格里挂店号的流水。扣点认摘要写扣点的花费（租金或
 * 杂项科目），营收认门店营收科目进账，租金认租金科
 * 目且摘要不写扣点的花费，结算认摘要写商场结算、联
 * 营结算、对账结算的进账（最近一笔日子不限本月，压
 * 款只摆真记的到账，不编周期）。本卡亲手办的钱挂的
 * 是本卡编号，不在这里重复认。流水不在场返回 null，
 * 明说暂缺；流水在场但没认到扣点，就是没记，不摆
 * 零。账上没单独记扣点比例，比例在行里拿本月扣点除
 * 本月营收现算。 */
function _ch394bJournalBook(today) {
  var state = _ch394bState();
  var journal = state && _ch394bIsObj(state.money) ? state.money.journal : null;
  if (!Array.isArray(journal)) return null;
  var ym = _ch394bYm(today);
  var byStore = Object.create(null);
  /* 提成租约合同只窥视原格：保底多少照合同读，不落键。 */
  var contracts = state && _ch394bIsObj(state.cross) &&
    _ch394bIsObj(state.cross.rentops) &&
    _ch394bIsObj(state.cross.rentops.contracts)
    ? state.cross.rentops.contracts : null;
  var _trunc425 = journal.length > 20000;
  var _over425 = false;
  journal.slice(0, 20000).forEach(function (e) {
    if (!_ch394bIsObj(e) || !_ch394bIsObj(e.bizRef) ||
        (e.bizRef.type !== 'store' && e.bizRef.type !== 'rentops') ||
        e.bizRef.id == null) return;
    if (typeof e.day !== 'number' || !isFinite(e.day) || e.day < 1 ||
        e.day > today) return;
    var amtC = _ch394bReadNum(e.amountC, -20000000000, 20000000000);
    if (amtC == null) {
      if (typeof e.amountC === 'number' && isFinite(e.amountC) &&
          Math.abs(e.amountC) > 20000000000 &&
          _ch394bYm(e.day) === ym) _over425 = true;
      return;
    }
    if (amtC === 0) return;
    var memo = String(e.memo || '');
    /* v4.21审计：营收科目流水不被链词排除挡掉，分母六链同口径。 */
    var _rev421 = e.acct === 'rev_store' && e.bizRef.type === 'store';
    /* 跨链摘要去重：团购、半成品、夜宵、午市的流水不进扣点账 */
    if (!_rev421 && /团购|半成品|预制菜|夜宵|午市|排号屏|洗碗机|洗碗设备|音响|音箱|排烟风机|排风机|监控摄像头|摄像头|冰柜|门禁系统|门禁|后厨切片机|切片机|小票打印机|小票机|后厨燃气灶|燃气灶|点餐屏|自助点餐机|烤箱|烤炉|叫号屏|取餐柜|蒸饭柜|自助结账机|结账机|电炸炉|炸炉|冷藏展示柜|展示柜|绞肉机|肉馅机|搅拌机|拌馅机|压缩机|冷机组|门封条|冷库门胶条|洗菜机|蔬菜清洗机|果蔬清洗机|切菜机|切丁机|蔬菜切丁机|高峰时段加派人手|提前启动招聘|封口机|封杯机|杯口封膜机|机构路演|投资者关系材料|微波炉|微波加热炉|商用微波炉|开水器|开水机|商用开水器|电饼铛|豆浆机|现磨豆浆机|商用豆浆机|保温台|热菜保温台|保温售饭台|境外上市审计理账|承销商发行窗口摸底|消毒柜|餐具消毒柜|后厨消毒柜|打蛋|打蛋机|商用打蛋机|后厨打蛋机|电饭煲|商用电饭煲|后厨电饭煲|醒发箱|商用醒发箱|后厨醒发箱|烤鸭炉|商用烤鸭炉|后厨烤鸭炉|请税务顾问核一遍纳税人身份与登记线|逐店对细进项发票台账|派督导去评分最低的区域盯两周|逐区对细本月营收流水再定区域预算|请评分最低的店逐道试吃改口|给昨日单量压得最重的店加派高峰帮手两周|给缺口最重的店加招工补贴|给工资占比最高的店做排班复核|逐店核对租约账|复核菜单定价|双面电饼铛|豆浆机|现磨豆浆机|商用豆浆机|保温台|热菜保温台|保温售饭台|境外上市审计理账|承销商发行窗口摸底|消毒柜|餐具消毒柜|后厨消毒柜|打蛋|打蛋机|商用打蛋机|后厨打蛋机|电饭煲|商用电饭煲|后厨电饭煲|醒发箱|商用醒发箱|后厨醒发箱|烤鸭炉|商用烤鸭炉|后厨烤鸭炉|请税务顾问核一遍纳税人身份与登记线|逐店对细进项发票台账|派督导去评分最低的区域盯两周|逐区对细本月营收流水再定区域预算|请评分最低的店逐道试吃改口|给昨日单量压得最重的店加派高峰帮手两周|给缺口最重的店加招工补贴|给工资占比最高的店做排班复核|逐店核对租约账|复核菜单定价|商用电饼铛|豆浆机|现磨豆浆机|商用豆浆机|保温台|热菜保温台|保温售饭台|境外上市审计理账|承销商发行窗口摸底|消毒柜|餐具消毒柜|后厨消毒柜|打蛋|打蛋机|商用打蛋机|后厨打蛋机|电饭煲|商用电饭煲|后厨电饭煲|醒发箱|商用醒发箱|后厨醒发箱|烤鸭炉|商用烤鸭炉|后厨烤鸭炉|请税务顾问核一遍纳税人身份与登记线|逐店对细进项发票台账|派督导去评分最低的区域盯两周|逐区对细本月营收流水再定区域预算|请评分最低的店逐道试吃改口|给昨日单量压得最重的店加派高峰帮手两周|给缺口最重的店加招工补贴|给工资占比最高的店做排班复核|逐店核对租约账|复核菜单定价|安排轮休|组织培训|请财务把这段长账对一遍|请人把存档读回来核一遍|盯紧高峰出餐并一周后复盘|派人去门店最少的已布局城市踩点看铺|逐店复核昨日单量与评分再定扩张节奏|先对细本月账目再议扩张|临期食材先用调拨|批次盘点核查|压缩机|冷机组|高峰加派|工位疏通|挂单试探|请做市商报价|咖啡机|和面机|压面机|商圈价格应对|新店选址复核|集中锁价|冷链巡检|境外律师架构评估|VIE协议合规审查|逐笔对账|抽查一笔/.test(memo)) return;
    var isSettle = amtC > 0 && e.bizRef.type === 'store' &&
      (memo.indexOf('商场结算') >= 0 ||
      memo.indexOf('联营结算') >= 0 || memo.indexOf('对账结算') >= 0);
    var key = String(e.bizRef.id);
    var rec = byStore[key] || (byStore[key] = {
      deductYuan: 0, deductCount: 0, monthRevYuan: 0, revCount: 0,
      rentYuan: 0, rentCount: 0,
      settleYuan: 0, settleCount: 0, lastSettleDay: 0,
      memoRevYuan: 0, memoRevCount: 0, dueYuan: 0, hasContract: false });
    if (isSettle && Math.floor(e.day) > rec.lastSettleDay) {
      rec.lastSettleDay = Math.floor(e.day);
    }
    /* 真实生产者：提成租约每月对账流水（rent 科目、挂店号，
     * 摘要写明本月营收、应交与已按固定租金交）。提成那截
     * = 应交减合同保底（纯提成保底为零）；合同读不到时只
     * 认补交差额那截，不编保底。 */
    if (e.bizRef.type === 'rentops') {
      if (e.acct !== 'rent') return;
      if (memo.indexOf('租金对账') >= 0 && memo.indexOf('提成') >= 0) {
        if (Math.floor(e.day) > rec.lastSettleDay) {
          rec.lastSettleDay = Math.floor(e.day);
        }
        if (_ch394bYm(e.day) !== ym) return;
        var numOf = function (re) {
          var mm = re.exec(memo);
          return mm ? parseInt(mm[1].replace(/,/g, ''), 10) : null;
        };
        var memoRev = numOf(/营收 ¥([\d,]+)/);
        var due = numOf(/应交 ¥([\d,]+)/);
        var fixedPaid = numOf(/已按固定租金交 ¥([\d,]+)/);
        if (memoRev > 0) { rec.memoRevYuan += memoRev; rec.memoRevCount++; }
        if (due != null && due >= 0) {
          rec.dueYuan += due;
          rec.settleYuan += due;
          rec.settleCount++;
          var contract = contracts && _ch394bIsObj(contracts[key])
            ? contracts[key] : null;
          var base = contract
            ? _ch394bReadNum(contract.baseMonthly, 0, 100000000) : null;
          var part = base != null ? Math.max(0, due - base)
            : fixedPaid != null ? Math.max(0, due - fixedPaid) : 0;
          if (part > 0) { rec.deductYuan += part; rec.deductCount++; }
        }
        return;
      }
      if (amtC < 0 && _ch394bYm(e.day) === ym &&
          (memo.indexOf('违约金') >= 0 || memo.indexOf('改约费') >= 0)) {
        rec.rentYuan += Math.round(-amtC / 100);
        rec.rentCount++;
      }
      return;
    }
    if (_ch394bYm(e.day) !== ym) return;
    if (amtC < 0 && (e.acct === 'rent' || e.acct === 'misc') &&
        memo.indexOf('扣点') >= 0) {
      rec.deductYuan += Math.max(1, Math.round(-amtC / 100));
      rec.deductCount++;
    } else if (amtC < 0 && e.acct === 'rent') {
      rec.rentYuan += Math.round(-amtC / 100);
      rec.rentCount++;
    }
    /* v4.21审计：营收退款出账冲减分母，带链词也冲。 */
    if (amtC < 0 && (e.acct === 'rev_store' || e.acct === 'refund') &&
        /(退款|退回|退货|赔付|退费|冲回|冲销|冲减|红冲)/.test(memo)) {
      rec.monthRevYuan -= Math.round(-amtC / 100);
    }
    if (amtC > 0 && e.acct === 'rev_store' && !isSettle &&
        !/(退款|退回|退货|赔付|退费|冲回|冲销|冲减|红冲)/.test(memo)) {
      rec.monthRevYuan += Math.round(amtC / 100);
      rec.revCount++;
    }
    if (isSettle) {
      rec.settleYuan += Math.round(amtC / 100);
      rec.settleCount++;
    }
  });
  if (contracts) {
    Object.keys(contracts).slice(0, 1000).forEach(function (key) {
      if (!_ch394bIsObj(contracts[key])) return;
      var rec = byStore[key] || (byStore[key] = {
        deductYuan: 0, deductCount: 0, monthRevYuan: 0, revCount: 0,
        rentYuan: 0, rentCount: 0,
        settleYuan: 0, settleCount: 0, lastSettleDay: 0,
        memoRevYuan: 0, memoRevCount: 0, dueYuan: 0, hasContract: false });
      rec.hasContract = true;
    });
  }
  Object.keys(byStore).forEach(function (key) {
    var rec = byStore[key];
    if (!(rec.monthRevYuan > 0) && rec.memoRevYuan > 0) {
      rec.monthRevYuan = rec.memoRevYuan;
      rec.revCount = rec.memoRevCount;
    }
    if (!(rec.rentYuan > 0) && rec.dueYuan > 0) {
      rec.rentYuan = rec.dueYuan;
      rec.rentCount = rec.settleCount;
    }
  });
  /* 账本滚动淘汰过月初流水时，本月合计只剩后半截：
   * 明说不完整，不冒充真记全月，干预也不照半截账办。 */
  var droppedDay = state && _ch394bIsObj(state.money)
    ? +state.money.journalDroppedDay : NaN;
  var _dt = new Date(2026, 4, 4 + (Math.floor(today) - 1));
  try { if (typeof gameDate === 'function') _dt = gameDate(today); } catch (e) {}
  var monthStartDay = Math.round(
    (new Date(_dt.getFullYear(), _dt.getMonth(), 1) -
     new Date(2026, 4, 4)) / 86400000) + 1;
  return { ym: ym, byStore: byStore,
    droppedDay: isFinite(droppedDay) ? droppedDay : null,
    monthStartDay: monthStartDay,
    truncated: _trunc425, overLimit: _over425,
    incomplete: (isFinite(droppedDay) && droppedDay >= monthStartDay) ||
      _trunc425 || _over425 };
}
function _ch394bRow(s, today, jb) {
  var ld = _ch394bIsObj(s.lastDay) ? s.lastDay : {};
  var lastRev = _ch394bReadNum(ld.revenue, 0, 100000000);
  var todayRev = _ch394bReadNum(s.revenue, 0, 100000000);
  var dailyRev = lastRev > 0 ? Math.round(lastRev)
    : todayRev > 0 ? Math.round(todayRev) : null;
  var dailyRevSrc = lastRev > 0 ? '昨日结算' : todayRev > 0 ? '今日' : '';
  var ordersRaw = lastRev > 0 ? _ch394bReadNum(ld.orders, 0, 1000000)
    : _ch394bReadNum(s.todayCust, 0, 1000000);
  var orders = ordersRaw > 0 ? Math.round(ordersRaw) : null;
  var netRaw = lastRev > 0
    ? _ch394bReadNum(ld.netProfit, -100000000, 100000000) : null;
  var netProfit = netRaw == null ? null : Math.round(netRaw);
  var open = !s.status || s.status === '营业中';
  var rec = jb ? jb.byStore[String(s.id)] || null : null;
  var deductYuan = jb && rec && rec.deductCount > 0 ? rec.deductYuan : null;
  var deductCount = jb && rec && rec.deductCount > 0 ? rec.deductCount : null;
  var monthRevYuan = jb && rec && rec.revCount > 0 ? rec.monthRevYuan : null;
  var rentYuan = jb && rec && rec.rentCount > 0 ? rec.rentYuan : null;
  var settleYuan = jb && rec && rec.settleCount > 0 ? rec.settleYuan : null;
  var settleCount = jb && rec && rec.settleCount > 0 ? rec.settleCount : null;
  var lastSettleDay = jb && rec && rec.lastSettleDay > 0
    ? rec.lastSettleDay : null;
  var ratePct = deductYuan != null && monthRevYuan > 0
    ? _ch394bRound1(deductYuan / monthRevYuan * 100) : null;
  if (ratePct != null && !(ratePct >= 0)) ratePct = null;
  var phase = !open ? 'closed'
    : !jb ? 'missing'
    : deductYuan != null && ratePct == null ? 'missing'
    : deductYuan == null ? 'calm'
    : ratePct > 0 ? _ch394bPhaseOf(ratePct) : 'paying';
  if (open && jb && rec && rec.hasContract && deductYuan == null) {
    phase = 'missing';
  }
  /* v4.17深查:账本滚动淘汰只降级展示(见下方说明),不封死干预 */
  var rawName = String(s.name || '').trim().slice(0, 60);
  var storeRating0 = _ch394bReadNum(s.rating, 0, 5);
  var health0 = _ch394bReadNum(s.health, 0, 100);
  var seats0 = _ch394bReadNum(s.seats, 0, 10000);
  var ticketYuan = dailyRev != null && orders > 0
    ? Math.round(dailyRev / orders) : null;
  var perOrderDeduct = ticketYuan != null && ratePct != null
    ? Math.round(ticketYuan * ratePct / 100) : null;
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
    phase: phase, phaseName: _ch394bPhaseNames[phase],
    eligible: phase === 'heavy' || phase === 'paying',
    hasContract: !!(jb && rec && rec.hasContract),
    seats: seats0 > 0 ? Math.floor(seats0) : null,
    deductYuan: open ? deductYuan : null,
    deductCount: open ? deductCount : null,
    ratePct: open ? ratePct : null,
    rateTxt: !open || ratePct == null ? '' : ratePct > 0 ? ratePct + '%' : '<0.1%',
    monthRevYuan: open ? monthRevYuan : null,
    rentYuan: open ? rentYuan : null,
    deductRentPct: deductYuan != null && rentYuan > 0
      ? _ch394bRound1(deductYuan / rentYuan * 100) : null,
    settleYuan: open ? settleYuan : null,
    settleCount: open ? settleCount : null,
    lastSettleDay: open ? lastSettleDay : null,
    lastSettleTxt: open && lastSettleDay ? _ch394bDate(lastSettleDay) : '',
    settleGapDays: open && lastSettleDay ? today - lastSettleDay : null,
    dailyRevYuan: dailyRev, dailyRevSrc: dailyRevSrc,
    orders: orders,
    ticketYuan: ticketYuan,
    perOrderDeductYuan: perOrderDeduct,
    perOrderNetYuan: perOrderDeduct != null
      ? ticketYuan - perOrderDeduct : null,
    netProfitYuan: netProfit,
    marginPct: netProfit != null && dailyRev > 0
      ? _ch394bRound1(netProfit / dailyRev * 100) : null,
    storeRating: storeRating0 == null ? null : _ch394bRound1(storeRating0),
    health: health0 == null ? null : Math.round(health0),
    helpCount: 0, lastDay: 0, lastTxt: '', nextDay: 0, nextTxt: '',
    incomplete: !!(jb && jb.incomplete),
    missing: [],
  };
  if (open && jb && jb.incomplete) {
    row.missing.push(jb.truncated ? '本月流水太多没读完（账本截断，合计不完整）'
      : jb.overLimit ? '本月有单笔金额超限没读完（合计不完整）'
      : '本月月初流水（账本只剩后半截，合计不完整）');
  } else if (open && !jb) row.missing.push('总账流水');
  else if (open && !(monthRevYuan > 0)) {
    row.missing.push('本月营收流水' +
      (monthRevYuan != null && monthRevYuan <= 0
        ? '（退款冲减后不为正）' : ''));
  }
  if (open && jb && !jb.incomplete && row.hasContract &&
      deductYuan == null) {
    row.missing.push('租金对账流水（提成租约还没到对账日）');
  }
  if (dailyRev == null) row.missing.push('日营收');
  return row;
}
function _ch394bBook(today, st) {
  var state = _ch394bState();
  var list = state && _ch394bIsObj(state.stores) &&
    Array.isArray(state.stores.list) ? state.stores.list : null;
  var book = { known: false, rows: [], storeCount: null,
    openCount: null, heavyCount: 0, payingCount: 0,
    deductTotal: null, monthRevTotal: null,
    jb: null, missing: [] };
  if (!list) {
    book.missing = ['门店名单', '总账流水', '日营收'];
    return book;
  }
  var jb = _ch394bJournalBook(today);
  book.jb = jb;
  book.listTruncated = list.length > 1000;
  var seen = Object.create(null);
  var deductSum = 0, monthRevSum = 0, anyDeduct = false;
  list.slice(0, 1000).forEach(function (s) {
    if (!_ch394bIsObj(s) || _ch394bBadId(s.id)) return;
    var key = String(s.id);
    if (seen[key]) return;
    seen[key] = true;
    var row = _ch394bRow(s, today, jb);
    var rec = st && st.stores ? st.stores[key] : null;
    if (rec) {
      row.helpCount = rec.count;
      row.lastDay = rec.lastDay;
      row.lastTxt = rec.lastDay ? _ch394bDate(rec.lastDay) : '';
      row.nextDay = rec.lastDay ? rec.lastDay + _ch394bParams.coolDays : 0;
      row.nextTxt = row.nextDay > today ? _ch394bDate(row.nextDay) : '';
    }
    if (row.phase === 'heavy') book.heavyCount++;
    if (row.phase === 'paying') book.payingCount++;
    if (row.eligible) {
      anyDeduct = true;
      deductSum += row.deductYuan || 0;
      monthRevSum += row.monthRevYuan || 0;
    }
    book.rows.push(row);
  });
  book.storeCount = book.rows.length;
  book.openCount = book.rows.filter(function (r) { return r.open; }).length;
  book.known = book.storeCount > 0;
  if (anyDeduct) {
    book.deductTotal = deductSum;
    book.monthRevTotal = monthRevSum;
  }
  var rank = { heavy: 0, paying: 1, calm: 2, closed: 3, missing: 3 };
  book.rows.sort(function (a, b) {
    if (rank[a.phase] !== rank[b.phase]) return rank[a.phase] - rank[b.phase];
    return (b.ratePct || 0) - (a.ratePct || 0) ||
      (b.deductYuan || 0) - (a.deductYuan || 0);
  });
  if (!book.storeCount) book.missing.push('门店名单');
  else if (!book.heavyCount && !book.payingCount) {
    book.missing.push('记着扣点的店');
  }
  return book;
}
function _ch394bStep(row, kind, today, cash) {
  var cost = row && row.dailyRevYuan > 0
    ? _ch394bCost(kind, row.dailyRevYuan)
    : { baseYuan: _ch394bParams[kind].baseYuan, subYuan: 0, totalYuan: 0 };
  var why = '';
  if (!row) why = '没认出这是哪家店';
  else if (_ch394bBadId(row.id) || !row.nameOk) {
    why = '这家店的编号或名字暂缺，先把门店账记细了再办';
  } else if (row.phase === 'closed') {
    why = row.name + '眼下' + row.status + '，没开门迎客，没有流水可扣，不凭空花钱';
  } else if (row.incomplete && row.phase !== 'calm') {
    why = row.name + '本月月初流水已被账本滚动淘汰、合计只剩后半截，照半截账不办干预，先把总账流水核细了再办，免得闭着眼睛花钱';
  } else if (row.phase === 'missing') {
    why = row.name + '的' + row.missing.join('、') +
      '有一格暂缺，先把账记细了再办，免得闭着眼睛花钱';
  } else if (row.phase === 'calm') {
    why = row.name + '本月没记商场扣点，账上没单独记扣点比例、不估比例，眼下' + _ch394bKindNames[kind] +
      '是白花钱，日常安排就够了';
  } else if (row.dailyRevYuan == null) {
    why = row.name + '的日营收暂缺，先把账记细了再办，免得闭着眼睛花钱';
  } else if (row.dailyRevYuan != null && !(row.dailyRevYuan > 0)) {
    why = row.name + '的日营收还没记清，先把账记细了再办，免得闭着眼睛花钱';
  } else if (!(cost.totalYuan > 0)) {
    why = row.name + '这一回的办事花费还没算清，先把账记细了再办，免得闭着眼睛花钱';
  } else if (!(row.deductYuan > 0) || row.deductYuan > 100000000 ||
      row.deductCount > 100000 || !(row.monthRevYuan > 0) ||
      row.monthRevYuan > 100000000 || !(row.ratePct >= 0)) {
    why = row.name + (row.monthRevYuan > 100000000
      ? '本月营收流水多得和眼下的账对不上'
      : '本月扣点流水多得和眼下的账对不上') +
      '，先把总账流水核细了再办，免得闭着眼睛花钱';
  } else if (row.nextDay > today) {
    why = '上回' + row.lastTxt + '刚给这家店办过，' +
      row.nextTxt + '之后再办下一回';
  } else if (cash == null) why = '公司现金的账还没对上，先不办';
  else if (cash < cost.totalYuan) {
    why = '这一回要花 ' + _ch394bMoney(cost.totalYuan) +
      '，公司现金只有 ' + _ch394bMoney(cash) + '，还差 ' +
      _ch394bMoney(cost.totalYuan - cash);
  }
  return {
    kind: kind, kindName: _ch394bKindNames[kind],
    baseYuan: cost.baseYuan, subYuan: cost.subYuan,
    totalYuan: cost.totalYuan,
    basisYuan: row ? row.dailyRevYuan : null,
    can: !why, why: why || '现在就可以办',
  };
}
function _ch394bChain(row, group) {
  var steps = [];
  if (!row) return steps;
  var mgrTxt = row.mgr ? '店长' + row.mgr : '这家店的店长';
  var place = [row.city, row.zone].filter(Boolean).join(' · ');
  var rateText, rateValue;
  if (row.phase === 'closed') {
    rateText = row.name + '眼下' + row.status + '，没开门迎客，' +
      '扣点这串眼下传不到这家店账上；重新开门了这里就会摆出来。';
    rateValue = '没开门';
  } else if (row.phase === 'missing') {
    rateText = row.name + (place ? '在' + place : '') +
      '，扣点账暂缺：' + row.missing.join('、') +
      '有一格没记上。账上没单独记扣点比例，' +
      '本月扣点或本月营收哪一头没记清就不估比例，不编扣几个点。';
    rateValue = '暂缺';
  } else if (!row.eligible) {
    rateText = row.name + (place ? '在' + place : '') +
      '，本月总账里没记商场扣点。账上没单独记扣点比例，' +
      '这家店是交固定租金、还是商场还没扣，明说暂缺，不估比例；' +
      (row.rentYuan != null
        ? '本月租金流水记了 ' + _ch394bMoney(row.rentYuan) + '，先看这一截。'
        : '本月租金流水也没认到。') +
      '没有扣点往账上传，日常安排照常走。';
    rateValue = '没记扣点';
  } else {
    rateText = row.name + (place ? '在' + place : '') + '，本月商场扣点 ' +
      _ch394bMoney(row.deductYuan) + '（' + row.deductCount +
      ' 笔流水），本月营收流水 ' + _ch394bMoney(row.monthRevYuan) +
      '，扣点约占营收的 ' + row.rateTxt + '。' +
      '账上没单独记扣点比例，这个比例是拿本月真记的扣点除营收现算的，' +
      '合同上写的是几个点、保底租金多少，现账没记，明说暂缺，不估合同点数、不拿现算比例冒充合同条款。' +
      '商场抽几个点，先决定每一单到手剩多少，扣点就是这串的头一环。';
    rateValue = '扣点约 ' + row.rateTxt;
  }
  steps.push({ key: 'rate', label: '一、商场扣几个点',
    known: row.eligible, value: rateValue, text: rateText });
  var ticketText;
  if (!row.eligible) {
    ticketText = row.phase === 'closed'
      ? row.name + '没开门，每单到手这截眼下用不上。'
      : row.name + '没记扣点或比例暂缺，每单被扣多少、到手多少暂缺，不估。';
  } else if (row.ticketYuan == null) {
    ticketText = '扣点比例约 ' + row.rateTxt + '，但日营收或单量暂缺，' +
      '每单客人付多少、到手多少先算不了，不编客单。';
  } else {
    ticketText = row.name + '日营收约 ' + _ch394bMoney(row.dailyRevYuan) +
      '（' + row.dailyRevSrc + '）、一天约 ' + row.orders + ' 单，客单约 ' +
      _ch394bMoney(row.ticketYuan) + '。照本月扣点比例约 ' + row.rateTxt +
      ' 算，每单先被商场扣走约 ' + _ch394bMoney(row.perOrderDeductYuan) +
      '，到手约 ' + _ch394bMoney(row.perOrderNetYuan) +
      '，食材人工还没算。客人付的钱先过商场这一手，' +
      '扣得越重，同样一单留给门店的越薄，涨价又怕客人走。' +
      '这截只摆在一起看，不把客单变化都算到扣点头上。';
  }
  steps.push({ key: 'ticket', label: '二、每单到手多少',
    known: row.eligible && row.perOrderNetYuan != null,
    value: row.eligible && row.perOrderNetYuan != null
      ? '每单到手约 ' + _ch394bMoney(row.perOrderNetYuan) : '暂缺',
    text: ticketText });
  var settleText;
  if (row.phase === 'closed') {
    settleText = row.name + '没开门，对账结算这截眼下用不上。';
  } else if (row.settleYuan == null && !row.lastSettleDay) {
    settleText = '现账没记商场结算到账，账上也没记结算周期与压款金额，' +
      '对账几天结一回、压着多少钱，明说暂缺，不编天数不编压款。' +
      '联营店的钱先在商场账上走一圈再回来，周期越长、压得越多，' +
      '门店这边越要自己垫食材人工；等结算流水记进来，这里就摆得出。';
  } else {
    settleText = (row.settleYuan != null
      ? '本月商场结算到账 ' + _ch394bMoney(row.settleYuan) + '（' +
        row.settleCount + ' 笔流水）' : '本月还没认到商场结算到账') +
      (row.lastSettleDay
        ? '，最近一笔到账是' + row.lastSettleTxt + '，距今 ' +
          row.settleGapDays + ' 天' : '') +
      '。结算周期合同上写几天、眼下压着多少，现账没记，明说暂缺，' +
      '不拿本月到账和营收的差额冒充压款，跨月与扣点都混在里面。' +
      '到账拖得越久，门店越要自己垫钱，集团现金越紧。';
  }
  steps.push({ key: 'settle', label: '三、对账结算压多久',
    known: row.settleYuan != null || !!row.lastSettleDay,
    value: row.settleYuan != null
      ? '本月到账 ' + _ch394bMoney(row.settleYuan) : '暂缺',
    text: settleText });
  var marginText;
  if (!row.eligible) {
    marginText = row.name + '没记扣点，扣点吃掉多少毛利暂缺，不编。' +
      (row.marginPct != null
        ? '昨日净利约 ' + _ch394bMoney(row.netProfitYuan) + '、约占日营收的 ' +
          row.marginPct + '%，先看这一截。' : '');
  } else {
    marginText = '本月扣点 ' + _ch394bMoney(row.deductYuan) +
      (row.rentYuan != null
        ? '，本月租金流水 ' + _ch394bMoney(row.rentYuan) +
          '，扣点约是租金的 ' + row.deductRentPct + '%，两截只作对照、' +
          '不把扣点再加进租金里算第二遍'
        : '，本月租金流水暂缺，扣点跟固定租金比占多少先算不了') +
      '。' + (row.marginPct != null
        ? '昨日净利约 ' + _ch394bMoney(row.netProfitYuan) + '、约占日营收的 ' +
          row.marginPct + '%，扣点先从营收里抽走一截，剩下的才轮到食材人工租金。'
        : '昨日净利暂缺，门店毛利还剩多少先算不了，不编。') +
      '这截扣点已在总账那条路算过，这里只摆出来看，不重复算。';
  }
  steps.push({ key: 'margin', label: '四、门店毛利还剩多少',
    known: row.eligible,
    value: row.eligible && row.ratePct != null
      ? '扣点约 ' + row.rateTxt : '暂缺',
    text: marginText });
  var moneyText;
  if (row.phase === 'missing' || row.phase === 'closed') {
    moneyText = row.name + '扣点这串眼下摆不全，传到账上多少先算不了；' +
      '公司现金眼下 ' +
      (group.cashYuan == null ? '暂缺' : _ch394bMoney(group.cashYuan)) + '。';
  } else if (!row.eligible) {
    moneyText = row.name + '没记扣点，这串眼下不往账上传；公司现金眼下 ' +
      (group.cashYuan == null ? '暂缺' : _ch394bMoney(group.cashYuan)) +
      (group.companyProfit
        ? '，' + (group.companyProfit.ymTxt || '本月') + '公司利润约 ' +
          _ch394bMoney(group.companyProfit.profitYuan)
        : '，公司本月利润暂缺') + '。';
  } else {
    moneyText = row.name + '本月扣点 ' + _ch394bMoney(row.deductYuan) +
      '、约占本月营收流水的 ' + row.rateTxt +
      (group.heavyCount || group.payingCount
        ? '；眼下扣点吃紧的店 ' + group.heavyCount + ' 家、扣点在扣的 ' +
          group.payingCount + ' 家，这几家本月扣点一共 ' +
          _ch394bMoney(group.deductTotal || 0) +
          '、本月营收流水一共 ' + _ch394bMoney(group.monthRevTotal || 0)
        : '') +
      '。公司现金眼下 ' +
      (group.cashYuan == null ? '暂缺' : _ch394bMoney(group.cashYuan)) +
      (group.companyProfit
        ? '，' + (group.companyProfit.ymTxt || '本月') + '公司利润约 ' +
          _ch394bMoney(group.companyProfit.profitYuan)
        : '，公司本月利润暂缺') +
      '。扣点先动的是每单到手，跟着动的是门店毛利与结算压款，' +
      '最后才动集团现金；没记扣点的店不跟着一起变。';
  }
  steps.push({ key: 'money', label: '五、传到集团现金',
    known: row.eligible || row.phase === 'calm',
    value: row.ratePct != null && row.eligible
      ? '扣点约 ' + row.rateTxt : '暂缺',
    text: moneyText });
  var negCost = row.dailyRevYuan > 0
    ? _ch394bCost('negotiate', row.dailyRevYuan).totalYuan : null;
  var chaseCost = row.dailyRevYuan > 0
    ? _ch394bCost('chase', row.dailyRevYuan).totalYuan : null;
  var oppText;
  if (negCost == null || !row.eligible) {
    oppText = row.phase === 'calm'
      ? '没记扣点，扣点谈判准备与对账催结跑动眼下都是白花钱；' +
        '现金留着，等哪家店扣点记起来再比。'
      : '日营收暂缺或这家店扣点账暂缺，扣点谈判准备与对账催结跑动' +
        '哪头划算先算不了；现金先留在公司账上，等账记进来再比。';
  } else {
    oppText = '扣点谈判准备眼下要花 ' + _ch394bMoney(negCost) +
      '，现金先出去这一截，换的是把流水、周边租金、续约条件摆到商场面前，' +
      '比例往下谈一截、往后每单都多留一点；对账催结跑动花 ' +
      _ch394bMoney(chaseCost) + '，便宜些，拿对账单去商场财务对数催结算，' +
      '压着的钱早几天回来、现金就松一截。' +
      '什么都不办，扣点照原样扣' +
      '，约 ' + row.rateTxt + ' 的势头靠门店自己接' +
      '；谈判准备跟一天营收比约是 ' +
      _ch394bRound1(negCost / Math.max(1, row.dailyRevYuan) * 100) +
      '%。哪头划算，看是比例太重、该谈，还是结算拖着、该催，' +
      '现金眼下紧不紧。真改比例、真到账仍走合同与商场财务那条路，这一笔不重复算。';
  }
  steps.push({ key: 'opportunity', label: '六、谈判准备还是催结跑动',
    known: negCost != null && row.eligible,
    value: row.ratePct != null && row.eligible
      ? '扣点约 ' + row.rateTxt : '暂缺',
    text: oppText });
  steps.push({ key: 'people', label: '七、谁和谁连着', known: true,
    value: row.name,
    text: '商场物业定扣点比例与结算周期，抽几个点、几天结一回，' +
      '先决定这家店每单到手与压款多少；' + mgrTxt +
      '守门店现场，每日流水对不对得上、对账单拿不拿得到，' +
      '先决定这串接不接得住；总部运营财务算清扣点跟固定租金哪头划算、' +
      '跟商场谈比例催结算，盯着压款别拖太久；客人付的每一单钱先过商场这一手，' +
      '扣得重了涨价怕客人走、不涨价门店自己扛。' +
      '扣点先动的是每单到手，跟着动的是门店毛利与结算压款，' +
      '再往后才是定价、客流与集团现金；' +
      '拖着不理，比例只会越谈越被动，压着的钱也越拖越久。' });
  return steps;
}
function _ch394bEntryView(e, rowById, today) {
  var row = rowById[e.storeId] || null;
  var dueDay = e.day + _ch394bParams.windowDays;
  var cmp = function (label, before, now) {
    if (before == null && now == null) return '';
    return label + '办时' + (before == null ? '暂缺' : before) +
      '、眼下' + (now == null ? '暂缺' : now);
  };
  var parts = [
    cmp('扣点样子', _ch394bPhaseNames[e.phaseBefore],
      row ? row.phaseName : null),
    cmp('扣点比例', (e.ratePctBefore == null ? '暂缺' : e.ratePctBefore > 0 ? e.ratePctBefore + '%' : '<0.1%'),
      row && row.ratePct != null && row.eligible
        ? row.rateTxt : null),
    cmp('本月扣点', _ch394bMoney(e.deductYuanBefore),
      row && row.deductYuan != null ? _ch394bMoney(row.deductYuan) : null),
    cmp('本月营收流水', _ch394bMoney(e.monthRevYuanBefore),
      row && row.monthRevYuan != null
        ? _ch394bMoney(row.monthRevYuan) : null),
    cmp('日营收', _ch394bMoney(e.dailyRevBefore),
      row && row.dailyRevYuan != null
        ? _ch394bMoney(row.dailyRevYuan) : null),
  ].filter(Boolean);
  var text = _ch394bDate(e.day) + '给' + e.storeName + '办了' + e.kindName +
    '（单号 ' + e.docNo + '），花了' +
    _ch394bMoney(e.totalYuan) + '；' + parts.join('；') +
    (!row ? '。这家店眼下不在门店名单上，变化先对照不了。'
      : today >= dueDay
        ? '。已经满一个月，变化只对照，不都算到这一笔头上。'
        : '。还没满一个月，' + _ch394bDate(dueDay) + '再回看，变化只对照。');
  return {
    docNo: e.docNo, kind: e.kind, kindName: e.kindName,
    storeId: e.storeId, storeName: e.storeName,
    phaseBefore: e.phaseBefore, phaseNow: row ? row.phase : null,
    ordersBefore: e.ordersBefore, ordersNow: row ? row.orders : null,
    deductYuanBefore: e.deductYuanBefore,
    deductYuanNow: row ? row.deductYuan : null,
    ratePctBefore: e.ratePctBefore,
    ratePctNow: row && row.eligible ? row.ratePct : null,
    monthRevYuanBefore: e.monthRevYuanBefore,
    monthRevYuanNow: row ? row.monthRevYuan : null,
    dailyRevBefore: e.dailyRevBefore,
    dailyRevNow: row ? row.dailyRevYuan : null,
    totalYuan: e.totalYuan, day: e.day, dateTxt: _ch394bDate(e.day),
    dueTxt: _ch394bDate(dueDay), due: today >= dueDay,
    text: text,
  };
}
function _ch394bReview(st, rowById, today) {
  var P = _ch394bParams;
  var history = st ? st.entries.map(function (e) {
    return _ch394bEntryView(e, rowById, today);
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
      _ch394bMoney(recent.totalYuan) + '；再往前一个月办过' +
      earlier.count + '回，共花' + _ch394bMoney(earlier.totalYuan) +
      '。每回办时扣点比例多少、本月扣点多少、本月营收流水多少，' +
      '眼下各是多少，都在下面对照。'
    : '近一个月还没亲手给哪家店办扣点谈判准备或对账催结跑动' +
      (earlier.count
        ? '；再往前一个月办过' + earlier.count + '回，共花' +
          _ch394bMoney(earlier.totalYuan) + '。'
        : '；哪家店扣点吃紧，就亲手办一回，一个月后回看。');
  return { recent: recent, earlier: earlier, text: text, history: history };
}

/* ---------- 只读现状 ---------- */
function chain394bView(selId) {
  var P = _ch394bParams;
  var today = _ch394bDay();
  var cash = _ch394bCash();
  var st = _ch394bPeek();
  var book = _ch394bBook(today, st);
  var rowById = Object.create(null);
  book.rows.forEach(function (r) { rowById[r.id] = r; });
  var group = {
    cashYuan: cash,
    storeKnown: book.known,
    storeCount: book.storeCount, openCount: book.openCount,
    heavyCount: book.heavyCount, payingCount: book.payingCount,
    deductTotal: book.deductTotal, monthRevTotal: book.monthRevTotal,
    journalKnown: !!book.jb,
    incomplete: !!(book.jb && book.jb.incomplete),
    listTruncated: !!book.listTruncated,
    companyProfit: _ch394bCompanyProfit(),
  };
  var want = selId != null && selId !== '' ? String(selId) : _ch394bSelId;
  var sel = want ? rowById[want] || null : null;
  if (!sel && want) {
    book.rows.forEach(function (r) { if (!sel && r.name === want) sel = r; });
  }
  if (!sel) sel = book.rows[0] || null;
  var missing = [];
  if (book.jb && book.jb.incomplete) {
    missing.push(book.jb.truncated ? '本月流水太多、账本截断没读完，合计不完整，不冒充全月；记着花费的店照半截账不办干预。'
      : book.jb.overLimit ? '本月有单笔金额超限没读完，合计不完整，不冒充全月；记着花费的店照半截账不办干预。'
      : '本月月初的流水已被账本滚动淘汰，本月合计不完整，只摆剩下的后半截，不冒充全月；记着花费的店照半截账不办干预。');
  }
  if (book.listTruncated) {
    missing.push('门店名单太多、只摆前一千家，后面的店这次没读完。');
  }
  if (!book.storeCount) {
    missing.push('门店名单暂缺，哪家店扣点吃紧先看不了，不编扣点。');
  } else if (!book.heavyCount && !book.payingCount) {
    missing.push('眼下没有记着商场扣点的店，账上没单独记扣点比例、不估比例，这串先摆没记扣点的店。');
  }
  if (cash == null) {
    missing.push('公司现金的账还没对上，干预要花多少、够不够付先看不了。');
  }
  if (sel && sel.missing.length) {
    missing.push(sel.name + '的' + sel.missing.join('、') +
      '暂缺，读到多少摆多少，不拿估算数充数。');
  }
  var review = _ch394bReview(st, rowById, today);
  var text;
  if (!book.rows.length) {
    text = '门店名单还没对上，商场扣点这串先看不了，不编比例、不编扣点。';
  } else {
    text = '门店名单上 ' + book.storeCount + ' 家店，扣点吃紧的 ' +
      book.heavyCount + ' 家、扣点在扣的 ' + book.payingCount + ' 家' +
      (book.deductTotal != null
        ? '，这几家本月扣点一共 ' + _ch394bMoney(book.deductTotal) +
          '、本月营收流水一共 ' + _ch394bMoney(book.monthRevTotal) : '') +
      '。眼下看的是' + sel.name + '（' + sel.phaseName + '）' +
      (sel.eligible
        ? '，本月扣点 ' + _ch394bMoney(sel.deductYuan) +
          '、约占本月营收流水的 ' + sel.rateTxt
        : '') +
      '。' + (cash == null ? '' : '公司现金眼下 ' + _ch394bMoney(cash) + '。');
  }
  return {
    known: book.rows.length > 0, day: today, dateTxt: _ch394bDate(today),
    cashYuan: cash, group: group,
    rows: book.rows.slice(0, P.topRows), allRows: book.rows,
    selId: sel ? sel.id : '', sel: sel,
    chain: sel ? _ch394bChain(sel, group) : [],
    steps: sel ? {
      negotiate: _ch394bStep(sel, 'negotiate', today, cash),
      chase: _ch394bStep(sel, 'chase', today, cash),
    } : null,
    history: review.history, review: review,
    missing: missing, text: text,
  };
}
function _ch394bGate(fee, opts, what) {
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
      _ch394bMoney(fee) + '，没确认之前一分钱不动。',
  };
}
function _ch394bGateRollback(opts) {
  try {
    if (typeof governanceMajorGateRollback === 'function') {
      governanceMajorGateRollback(opts);
    }
  } catch (e) {}
}
function _ch394bGateCommit(opts) {
  try {
    if (typeof governanceMajorGateCommit === 'function') {
      governanceMajorGateCommit(opts);
    }
  } catch (e) {}
}
/* 公司现金一处出钱：扣点谈判准备与对账催结跑动的办
 * 事费只从这里走，misc 科目、挂这家店编号。付不出去
 * 整笔不动。 */
function _ch394bPayCompany(total, why, storeId) {
  try {
    return !!(typeof GAME !== 'undefined' && GAME.mut && GAME.mut.money &&
      typeof GAME.mut.money.spend === 'function' &&
      GAME.mut.money.spend(total, why,
        { acct: 'misc', bizRef: { type: 'chain394b', id: storeId },
          memo: why }));
  } catch (e) { return false; }
}
/* 付了钱记录却没留住时的退回：照原金额退回公司现金、
 * 摘要写清退回与单号，不冒充干预凭证；退不回去就明
 * 说，不装没事。 */
function _ch394bRefundCompany(total, docNo, bizId) {
  try {
    var why = '办事费退回（单号 ' + docNo + '）';
    return !!(typeof GAME !== 'undefined' && GAME.mut && GAME.mut.money &&
      typeof GAME.mut.money.earn === 'function' &&
      GAME.mut.money.earn(total, why,
        { acct: 'misc', bizRef: { type: 'chain394b', id: bizId },
          memo: why }));
  } catch (e) { return false; }
}
/* 付钱后验记录存活：照白名单再收一遍后这张单还在，
 * 才算真办成；不在就是快照越界被清洗丢掉，须退钱。 */
function _ch394bRecordAlive(docNo) {
  var st = _ch394bPeek();
  return !!(st && Array.isArray(st.entries) &&
    st.entries.some(function (e) { return e.docNo === docNo; }));
}

/* ---------- 亲手干预：扣点谈判准备 / 对账催结跑动（两步确认） ---------- */
function chain394bHelp(storeId, kindName, confirmed, opts) {
  opts = (opts && typeof opts === 'object' && !Array.isArray(opts)) ? opts : {};
  var kind = _ch394bKindId(kindName);
  if (!kind) {
    return _ch394bReject('kind',
      '没认出办哪一件，先选扣点谈判准备还是对账催结跑动再办，钱一分没动。');
  }
  var view0 = chain394bView(storeId);
  var row0 = view0.sel;
  if (!row0 || (String(row0.id) !== String(storeId) &&
      row0.name !== String(storeId))) {
    return _ch394bReject('store',
      '门店名单上没认出这家店，先选一家再办，钱一分没动。');
  }
  var today = _ch394bDay();
  var view = view0;
  var row = row0;
  var step = view.steps ? view.steps[kind] : null;
  if (!step || !step.can) {
    return _ch394bReject('help',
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
    _ch394bConfirm = confirmKey421;
    _ch394bSelId = row.id;
    return _ch394bReject('confirm',
      '真要给' + row.name + '办' + step.kindName + '吗？本月扣点 ' +
      _ch394bMoney(row.deductYuan) + '、约占本月营收流水的 ' +
      row.rateTxt + '，日营收约 ' + _ch394bMoney(row.dailyRevYuan) +
      '。' + (kind === 'negotiate'
        ? '把流水、周边租金、续约条件整理成谈判材料，办事底钱 '
        : '拿对账单去商场财务对数催结算，办事底钱 ') +
      _ch394bMoney(step.baseYuan) + '、跑动花费 ' +
      _ch394bMoney(step.subYuan) + '，一共 ' +
      _ch394bMoney(step.totalYuan) +
      '，钱从公司现金出。这一笔只记你亲手办过这件事和当时扣点，' +
      '不改总账流水、不改扣点比例、不替商场结算到账，真改比例真到账仍走合同与商场财务那条路，' +
      '同一笔钱不算两遍。一个月后回看当时与眼下对照。' +
      '想好了再确认，什么都还没变。',
      { needConfirm: true, storeId: row.id, kind: kind,
        phase: row.phase, orders: row.orders,
        deductYuan: row.deductYuan, ratePct: row.ratePct,
        monthRevYuan: row.monthRevYuan,
        dailyRevYuan: row.dailyRevYuan,
        totalYuan: step.totalYuan });
  }
  var askedKey = kind + ':' + row.id + ':';
  if (_ch394bConfirm.indexOf(askedKey) === 0 &&
      _ch394bConfirm !== confirmKey421) {
    var askedYuan = +String(_ch394bConfirm).split(':')[2];
    _ch394bConfirm = confirmKey421;
    _ch394bSelId = row.id;
    return _ch394bReject('confirm',
      '这一回和刚才问你时对不上了：刚才一共 ' +
      _ch394bMoney(askedYuan) + '，眼下一共 ' +
      _ch394bMoney(step.totalYuan) +
      '，钱一分没动。照眼下再确认一遍，确认了才办。',
      { needConfirm: true, storeId: row.id, kind: kind,
        askedYuan: askedYuan, totalYuan: step.totalYuan });
  }
  var gateOpts = {
    confirm: true, founderConfirmed: opts.founderConfirmed === true,
  };
  var gate = _ch394bGate(step.totalYuan, gateOpts, '这一回干预');
  if (gate) { _ch394bMsg = gate.msg; return gate; }
  var hadKey = _ch394bHasState();
  var st = _ch394bEnsure();
  var undoKey = function () {
    if (!hadKey) {
      try { delete GAME.state.cross.chain394b; } catch (e) {}
    }
  };
  if (!st) {
    _ch394bGateRollback(gateOpts);
    return _ch394bReject('state', '眼下记不下这一笔，过会儿再试，钱一分没动。');
  }
  var fresh = chain394bView(row.id);
  var freshRow = fresh.sel;
  var freshStep = fresh.steps ? fresh.steps[kind] : null;
  if (!freshRow || String(freshRow.id) !== String(row.id) ||
      !freshStep || !freshStep.can ||
      JSON.stringify(freshRow) !== JSON.stringify(row) ||
      fresh.cashYuan !== view.cashYuan ||
      freshRow.phase !== row.phase ||
      freshRow.orders !== row.orders ||
      freshRow.deductYuan !== row.deductYuan ||
      freshRow.deductCount !== row.deductCount ||
      freshRow.ratePct !== row.ratePct ||
      freshRow.monthRevYuan !== row.monthRevYuan ||
      freshRow.dailyRevYuan !== row.dailyRevYuan ||
      freshStep.totalYuan !== step.totalYuan) {
    undoKey();
    _ch394bGateRollback(gateOpts);
    return _ch394bReject('help',
      row.name + '眼下的账和刚才对不上，先不办，钱一分没动。',
      { storeId: row.id, kind: kind });
  }
  row = freshRow;
  step = freshStep;
  st = _ch394bEnsure() || st;
  var seq = _ch394bNextSeq(st);
  var docNo = _ch394bDocPrefix[kind] + '-' + _ch394bYmd(today) + '-' +
    String(seq).padStart(3, '0');
  var basis = row.name + '本月扣点 ' +
    _ch394bMoney(row.deductYuan) + '、约占本月营收流水的 ' +
    row.rateTxt + '，日营收约 ' + _ch394bMoney(row.dailyRevYuan) +
    '；亲手办' + step.kindName + '，底钱 ' +
    _ch394bMoney(step.baseYuan) + '、跑动花费 ' +
    _ch394bMoney(step.subYuan) +
    '，钱从公司现金出，不改总账流水与扣点比例，真改比例真到账仍走合同与商场财务那条路。';
  var why = step.kindName + ' ' + row.name +
    ' 扣点比例' + row.ratePct + '% 本月扣点' + row.deductYuan + '元' +
    ' 本月营收' + row.monthRevYuan + '元 ' + row.deductCount +
    '笔 日营收' + row.dailyRevYuan + '元 ' + (row.orders || 0) + '单' +
    '（单号 ' + docNo + '）';
  if (!_ch394bPayCompany(step.totalYuan, why, row.rawId)) {
    undoKey();
    _ch394bGateRollback(gateOpts);
    return _ch394bReject('settle',
      '这一回的钱没能付出去，干预没办成，钱一分没动，稍后再试。',
      { storeId: row.id, kind: kind });
  }
  st.seq = Math.max(Math.min(st.seq || 0, 999999999), seq);
  st.entries.unshift({
    id: 'chain394b-' + seq, docNo: docNo, kind: kind,
    kindName: step.kindName,
    storeId: row.id, storeName: row.name,
    phaseBefore: row.phase,
    ordersBefore: row.orders, deductYuanBefore: row.deductYuan,
    deductCountBefore: row.deductCount, ratePctBefore: row.ratePct,
    monthRevYuanBefore: row.monthRevYuan,
    dailyRevBefore: row.dailyRevYuan,
    storeRatingBefore: row.storeRating, healthBefore: row.health,
    basisYuan: row.dailyRevYuan,
    baseYuan: step.baseYuan, subYuan: step.subYuan,
    totalYuan: step.totalYuan,
    day: today, basis: basis, seqNo: seq, verified: true,
  });
  var _cleaned = _ch394bPeek();
  if (_cleaned) GAME.state.cross.chain394b = _cleaned;
  if (!_ch394bRecordAlive(docNo)) {
    var refunded = _ch394bRefundCompany(step.totalYuan, docNo, row.rawId);
    _ch394bGateRollback(gateOpts);
    undoKey();
    _ch394bConfirm = '';
    return _ch394bReject('settle',
      refunded
        ? '这一回的账没能记稳，办事费已退回公司现金，先不办，稍后再试。'
        : '这一回的账没能记稳，办事费退回也失败了，先别重复办，核对公司现金流水（单号 ' + docNo + '）再说。',
      { storeId: row.id, kind: kind });
  }
  _ch394bGateCommit(gateOpts);
  _ch394bConfirm = '';
  _ch394bSelId = row.id;
  try {
    if (typeof feedAdd === 'function') {
      feedAdd('运营管理中心', '商场扣点',
        '亲手给' + row.name + '办了' + step.kindName + '，花了 ' +
        _ch394bMoney(step.totalYuan) + '（单号 ' + docNo +
        '）；当时本月扣点 ' + _ch394bMoney(row.deductYuan) +
        '、约占营收流水的 ' + row.rateTxt + '，一个月后回看对照。',
        '经营');
    }
  } catch (e) {}
  _ch394bMsg = '✓ ' + _ch394bDate(today) + '，给' + row.name +
    '办了' + step.kindName + '（单号 ' + docNo + '），花了 ' +
    _ch394bMoney(step.totalYuan) + '（底钱 ' +
    _ch394bMoney(step.baseYuan) + '、跑动花费 ' +
    _ch394bMoney(step.subYuan) + '）；当时本月扣点 ' +
    _ch394bMoney(row.deductYuan) + '、约占营收流水的 ' +
    row.rateTxt + '，' +
    _ch394bDate(today + _ch394bParams.coolDays) +
    '回看当时与眼下对照。同一家店隔三十天再办下一回。';
  return {
    ok: true, docNo: docNo, kind: kind, kindName: step.kindName,
    storeId: row.id, storeName: row.name,
    phaseBefore: row.phase, ordersBefore: row.orders,
    deductYuanBefore: row.deductYuan, ratePctBefore: row.ratePct,
    dailyRevBefore: row.dailyRevYuan,
    baseYuan: step.baseYuan, subYuan: step.subYuan,
    totalYuan: step.totalYuan,
    dateTxt: _ch394bDate(today), basis: basis, msg: _ch394bMsg,
  };
}
function chain394bAct(act, arg, confirmed) {
  var kind = _ch394bKindId(act);
  if (kind) {
    var storeId = arg && typeof arg === 'object' ? arg.storeId : arg;
    return chain394bHelp(storeId, kind, confirmed === true,
      { founderConfirmed: confirmed === true });
  }
  return { ok: false, reason: 'act', msg: '这件事先不做，商场扣点这串慢慢看。' };
}

/* ---------- 卡片：商场扣点怎么传到账上（只看不落键） ---------- */
function _ch394bBtnStyle(disabled, active) {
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
function _ch394bHeadStyle() {
  return 'margin-top:10px;font-weight:700;color:#E8C87E;overflow-wrap:anywhere';
}
function _ch394bSubStyle() {
  return 'opacity:.82;font-size:12px;color:#D8E2DC;overflow-wrap:anywhere';
}
function _ch394bRowHtml(label, amountTxt, note) {
  return '<div style="box-sizing:border-box;display:flex;flex-wrap:wrap;' +
    'justify-content:space-between;gap:4px 12px;min-width:0;' +
    'padding:4px 0;border-top:1px solid rgba(216,178,106,.28)">' +
    '<span style="flex:1 1 160px;min-width:0;overflow-wrap:anywhere">' +
    _ch394bEsc(label) +
    (note ? ' <span style="' + _ch394bSubStyle() + '">' +
      _ch394bEsc(note) + '</span>' : '') +
    '</span><span style="flex:0 1 auto;min-width:0;text-align:right;' +
    'font-weight:700;overflow-wrap:anywhere;color:#E8C87E">' +
    _ch394bEsc(amountTxt) + '</span></div>';
}
function chain394bCardHTML() {
  var view = chain394bView();
  var html = '<div class="chain394b-card" style="' +
    'box-sizing:border-box;min-width:0;overflow-wrap:anywhere;' +
    'background:linear-gradient(165deg,rgba(20,36,44,.92),' +
    'rgba(24,42,50,.88) 58%,rgba(18,32,40,.92));' +
    'backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);' +
    'border:1px solid rgba(216,178,106,.45);' +
    'border-left:4px solid #C99A3C;border-radius:16px;' +
    'padding:12px;color:#F3EAD8">';
  html += '<div style="' + _ch394bSubStyle() + '">' +
    '总部运营财务把商场扣点这串摆开看：商场扣几个点、每单到手多少、' +
    '对账结算压多久、门店毛利还剩多少、传到集团现金多少；' +
    '哪家店扣点吃紧，就亲手办扣点谈判准备、或对账催结跑动。' +
    '</div>';
  if (_ch394bMsg) {
    html += '<div role="status" style="margin:6px 0;overflow-wrap:anywhere">' +
      _ch394bEsc(_ch394bMsg) + '</div>';
  }
  html += '<div style="margin:6px 0;overflow-wrap:anywhere">' +
    _ch394bEsc(view.text) + '</div>';
  html += '<div style="' + _ch394bHeadStyle() + '">▲ 哪家店扣点吃紧</div>';
  if (!view.rows.length) {
    html += '<div style="' + _ch394bSubStyle() + ';padding:2px 0">' +
      '门店名单暂缺，排行先空着，不编哪家扣点吃紧。' + '</div>';
  }
  var rowsShown = (_ch394bShowAll && view.allRows) ? view.allRows : view.rows;
  if (view.allRows && view.allRows.length > view.rows.length) {
    html += '<div style="' + _ch394bSubStyle() + ';padding:2px 0">' +
      (_ch394bShowAll
        ? '门店名单上一共 ' + view.allRows.length + ' 家店，全摆出来了。'
        : '先摆最要紧的 ' + view.rows.length + ' 家店，还有 ' +
          (view.allRows.length - view.rows.length) +
          ' 家店没摆出来。') + '</div>';
    html += '<button type="button" data-ch394b-act="more" style="' +
      _ch394bBtnStyle(false, _ch394bShowAll) + '">' +
      (_ch394bShowAll ? '收起，只看最要紧的 ' + view.rows.length + ' 家店'
        : '展开全部 ' + view.allRows.length + ' 家店，挨个都能选') +
      '</button>';
  }
  rowsShown.forEach(function (r) {
    var active = r.id === view.selId;
    html += '<div style="box-sizing:border-box;min-width:0;padding:5px 0;' +
      'border-top:1px solid rgba(216,178,106,.28)">';
    html += _ch394bRowHtml(
      (r.eligible ? '▲ ' : '● ') + r.name,
      r.phaseName + (r.eligible && r.ratePct != null
        ? ' · 扣点约 ' + r.rateTxt : ''),
      [[[r.city, r.zone].filter(Boolean).join(' · '),
        r.mgr ? '店长' + r.mgr : '',
        r.orders ? '一天约 ' + r.orders + ' 单' : '',
        r.deductYuan != null && r.eligible
          ? '本月扣点 ' + _ch394bMoney(r.deductYuan) : '']
        .filter(Boolean).join('，'),
       r.lastDay ? '上回' + r.lastTxt + '办过' +
         (r.nextTxt ? '，' + r.nextTxt + '之后再办' : '') : '',
      ].filter(Boolean).join('；'));
    html += '<button type="button" data-ch394b-act="sel|' +
      _ch394bEsc(encodeURIComponent(r.id)) +
      '" aria-pressed="' + (active ? 'true' : 'false') + '" style="' +
      _ch394bBtnStyle(false, active) + '">' +
      (active ? '● 正在看这家' : '◆ 看这家') + ' · ' +
      _ch394bEsc(r.name) + '</button>';
    html += '</div>';
  });
  if (view.sel) {
    html += '<div style="' + _ch394bHeadStyle() + '">☰ ' +
      _ch394bEsc(view.sel.name) + '这一串</div>';
    view.chain.forEach(function (s) {
      html += _ch394bRowHtml(s.label, s.value, '');
      html += '<div style="' + _ch394bSubStyle() + ';padding:2px 0">' +
        _ch394bEsc(s.text) + '</div>';
    });
  }
  view.missing.forEach(function (m) {
    html += '<div style="' + _ch394bSubStyle() + ';padding:2px 0">' +
      _ch394bEsc(m) + '</div>';
  });
  if (view.sel && view.steps) {
    var sel = view.sel;
    html += '<div style="' + _ch394bHeadStyle() + '">¥ 亲手干预 · ' +
      _ch394bEsc(sel.name) + '</div>';
    html += '<div style="margin:4px 0;overflow-wrap:anywhere">' +
      '钱从公司现金出、记在这家店名下；这一笔只记干预本身与当时扣点，' +
      '不改总账流水与扣点比例，不替商场结算到账，一个月后回看当时与眼下对照。' +
      '</div>';
    _ch394bKinds.forEach(function (kind) {
      var step = view.steps[kind];
      var confirming = _ch394bConfirm.indexOf(kind + ':' + sel.id + ':') === 0;
      html += '<div style="display:flex;flex-wrap:wrap;min-width:0">';
      if (confirming) {
        html += '<span style="flex:1 1 220px;min-width:0;margin:4px 0;' +
          'overflow-wrap:anywhere">真要给' + _ch394bEsc(sel.name) +
          '办' + step.kindName + '吗？一共 ' + _ch394bMoney(step.totalYuan) +
          '，钱从公司现金出。</span>';
        html += '<button type="button" data-ch394b-act="yes|' + kind + '|' +
          _ch394bEsc(encodeURIComponent(sel.id)) + '" style="' +
          _ch394bBtnStyle(false, true) + '">¥ 就这样办</button>';
        html += '<button type="button" data-ch394b-act="no" style="' +
          _ch394bBtnStyle(false, false) + '">✦ 再想想</button>';
      } else {
        html += '<button type="button" data-ch394b-act="ask|' + kind + '|' +
          _ch394bEsc(encodeURIComponent(sel.id)) + '"' +
          (step.can ? '' : ' disabled') + ' style="' +
          _ch394bBtnStyle(!step.can, false) + '">¥ ' + step.kindName +
          ' · ' + _ch394bMoney(step.totalYuan) + '</button>';
      }
      html += '</div>';
      html += '<div style="' + _ch394bSubStyle() + ';padding:2px 0">' +
        step.kindName + '，底钱 ' +
        _ch394bMoney(step.baseYuan) + '、跑动花费 ' +
        _ch394bMoney(step.subYuan) + '；' +
        _ch394bEsc(step.why) + '。</div>';
    });
  }
  html += '<div style="' + _ch394bHeadStyle() + '">☰ 一个月回看</div>';
  html += '<div style="margin:4px 0;overflow-wrap:anywhere">' +
    _ch394bEsc(view.review.text) + '</div>';
  if (view.history.length > 6) {
    html += '<div style="' + _ch394bSubStyle() + ';padding:2px 0">' +
      '流水一共 ' + view.history.length + ' 笔，先摆最近 6 笔，还有 ' +
      (view.history.length - 6) + ' 笔更早的没摆出来。</div>';
  }
  view.history.slice(0, 6).forEach(function (e) {
    html += '<div style="' + _ch394bSubStyle() + ';padding:2px 0">' +
      _ch394bEsc(e.text) + '</div>';
  });
  html += '</div>';
  return html;
}
function chain394bBind(root, rerender) {
  if (!root || !root.querySelectorAll) return;
  var done = function (m) {
    _ch394bMsg = m || '';
    if (typeof rerender === 'function') rerender();
    else if (root) { root.innerHTML = chain394bCardHTML(); chain394bBind(root); }
  };
  root.querySelectorAll('[data-ch394b-act]').forEach(function (b) {
    if (b._ch394bBound) return; /* 同一按钮绑两次会点一次办两遍 */
    b._ch394bBound = true;
    b.addEventListener('click', function () {
      var act = String(b.getAttribute('data-ch394b-act') || '');
      var parts = act.split('|');
      var r = null;
      var decode = function (v) {
        try { return decodeURIComponent(v || ''); } catch (e) { return v || ''; }
      };
      if (act === 'more') {
        _ch394bShowAll = !_ch394bShowAll;
        done('');
        return;
      } else if (parts[0] === 'sel') {
        _ch394bSelId = decode(parts[1]);
        _ch394bConfirm = '';
        done('');
        return;
      } else if (parts[0] === 'ask') {
        r = chain394bHelp(decode(parts[2]), parts[1]);
        if (!r || !r.needConfirm) _ch394bConfirm = '';
      } else if (parts[0] === 'yes') {
        r = chain394bHelp(decode(parts[2]), parts[1], true,
          { founderConfirmed: true });
        if (!r || !r.needConfirm) _ch394bConfirm = '';
      } else if (act === 'no') {
        _ch394bConfirm = '';
        done('先不办，钱还留在公司现金里，这家店扣点照原样扣。');
        return;
      }
      done(r && r.msg);
    });
  });
}
/* 总部总览挂载：整张卡摆到眼前，办完事重画。 */
function chain394bMount(el, rerender) {
  if (!el || typeof document === 'undefined' || !document.createElement) return false;
  var card = document.createElement('div');
  card.className = 'miniCard glass';
  card.style.marginBottom = '12px';
  card.innerHTML = '<h4>商场扣点怎么传到账上</h4><div id="chain394bCardBox"></div>';
  el.appendChild(card);
  var box = card.querySelector ? card.querySelector('#chain394bCardBox') : null;
  if (!box) return false;
  var draw = function () {
    box.innerHTML = chain394bCardHTML();
    chain394bBind(box, typeof rerender === 'function' ? rerender : draw);
  };
  draw();
  return true;
}
/* ================= 商场扣点怎么传到账上结束 v3.94 ================= */
