/* ================= 品牌联名活动怎么传到账上（sandbox/chain391b.js）v3.91 =================
 * 五链新一条（夜市、水电、装修、团餐、新菜、加盟、
 * 设备、商圈、人走、抽检、账期、复购、涨价、抽佣、
 * 房租、分流、人手、信用、配送、菜品、央厨延误均已
 * 做，品牌联名未做过完整链）：把一家店正在办的联名
 * 活动一路摆到账上——联名曝光有多大、新客进店多少
 * 位、联名款销量与毛利多少、授权费与物料成本花了多
 * 少，传到门店与集团现金多少，联名物料加印与联名款
 * 试吃引流两头现金摆哪头，合作方、店长、老客、总部
 * 市场四方谁连着谁，一张卡看清；老板亲手选一件办，
 * 钱真从公司现金出、留单号凭证；一个月后回看当时与
 * 眼下对照。
 *   ① 链条只读现账守卫：门店名单只窥视门店原格（店
 *      名、城市、商圈、业态、店长、状态、评分、店况、
 *      昨日营收与单量）；联名只窥视营销活动账原格里
 *      类型为联名的活动（活动名、覆盖门店、起止日子、
 *      预算、招客曝光、结算复盘记下的新客、毛利增量、
 *      让利履约投放花费与增量）。绝不调会补种子、会
 *      清洗的入口，只看不落键、也不替活动账落键。现
 *      账没单独记合作方授权费、没单独记联名款卖了多
 *      少份，明说暂缺，不拿预算或毛利硬拆；活动花费
 *      与增量已在活动账结算那条路算过，不重复算。公
 *      司本月利润守卫读成本那张卡。哪一环读不到明说
 *      暂缺，不编曝光、不编新客、不编毛利。
 *   ② 亲手干预两件，选一件办：联名物料加印（门店联
 *      名海报、杯套、桌卡加印一轮，底钱加照日营收算
 *      的跑动花费，封顶），或联名款试吃引流（店门口
 *      摆联名款试吃、店员招呼路人进店，底钱加照日营
 *      收算的花费，封顶）。先问一句、确认了才真办。
 *      钱只从公司现金一处出（misc 科目、挂这家店编
 *      号），单号凭证留一笔。这一笔只记干预本身与办
 *      时快照：当时曝光、新客、毛利增量、活动花费、
 *      预算、日营收，往后回看与眼下对照。不改活动账、
 *      不改曝光新客、不替总部市场续签合作方（立项审
 *      批结算仍走营销活动账那页），同一笔钱不在两处
 *      算；不保证明天新客就多，没被选中的店一分一毫
 *      不动。没在办联名、没开门的店不花这笔钱，日常
 *      宣传就够。
 *   ③ 防重复花钱：同一家店隔三十天再办下一回（两件
 *      合算冷却）。联名活动账、日营收暂缺、没在办联
 *      名、现金不够，整笔不动并明说为什么。大额另过
 *      既有重大事项核对，没确认之前一分钱不动。
 *   ④ 一个月回看只读现账：每笔记录办时各环读数对眼
 *      下同一家店各环读数，满没满一个月、哪天回看摆
 *      明；近一个月与再往前一个月办过几回、共花多少
 *      对照。只看变化、不把变化都算到这一笔头上。不
 *      另记一份账。
 * 状态挂 GAME.state.cross.chain391b（随全量克隆进存
 * 档，格式仍为 1），懒种子：只看卡、看链条、选店都
 * 不落键，第一次真确认干预才落键；旧档没有这一格照
 * 常打开，开局零变化。读档清洗只认白名单字段：记录
 * 须种类对、店编号与店名样子对、办时确在办联名且与
 * 当时曝光对得上、活动起止日子罩得住办时日子且不超
 * 过三十天、办事花费照规矩重算对平、单号样子对且单
 * 号里的日子与记录日子对得上、日子不在往后，重复单
 * 号只留一笔；先按日子新旧排好再留最近六十笔，公司
 * 流水里对得上凭证的先留，假记录挤不掉真记录；同一
 * 家店挨得比三十天还近的后到记录不留；每家店上回日
 * 子与次数一律由留下的记录现算，单独塞进来的假日子
 * 不算数、堵不了真干预。文案只写游戏世界里的事，日
 * 期一律年月日，按钮不小于 44px、带字带形，深玻璃
 * 面板浮在城市之上；行与按钮都能折行、不写死不换行，
 * 窄处也不重叠不裁切。
 * 集成（集成组）：
 *   - 拼版清单加本文件一块，并同步 twin 仓库 sandbox/
 *     镜像再拼版；排在 chain390b.js 之后（门店名单、
 *     营销活动账、成本那张卡都守卫读取，未拼入也不
 *     报错：读不到明说暂缺，干预会被婉拒、零副作用）。
 *     区块头尾标记见文件首尾两行；加块时同步把前一
 *     区块的 end 改成本文件区块头，本文件区块 end
 *     写后一区块头；
 *   - 挂载：总部总览加独立容器 chain391bBox，再
 *     chain391bMount(容器) 一行（第二个参数可给整页
 *     重画回调，不给则卡内自重画）；或
 *     chain391bCardHTML() 摆卡 + chain391bBind(root,
 *     rerender) 绑按钮；
 *   - 读档后调 chain391bRestore(存档里的
 *     cross.chain391b，旧档传 undefined 清残留），与
 *     chain390bRestore 同处调用；save.js 照同法登记：
 *     深裁豁免表加 chain391b: 1，恢复处加一行
 *     chain391b（函数不在场时走 _saveForceSubkey 兜
 *     底）。只读看现状调 chain391bView()（可传店编号
 *     或店名选一家）。动作入口：chain391bHelp(店编号,
 *     'reprint'|'tasting') 先问一句、chain391bHelp(店
 *     编号, 种类, true) 确认真办，或统一走
 *     chain391bAct('reprint'|'tasting', 店编号, confirmed)。
 * 函数名查重：chain391b / _ch391b 前缀在 sandbox 内无
 * 重名（2026-12-18 grep 核过，node_modules 除外）。 */
var _ch391bParams = {
  coolDays: 30,           /* 同一家店隔这么久再办下一回 */
  windowDays: 30,         /* 回看对照：近一个月对再往前一个月 */
  entryCap: 60,           /* 干预记录留最近这么多笔 */
  reprint: { baseYuan: 1200, revPct: 6, capYuan: 5500 },
  tasting: { baseYuan: 800, revPct: 4, capYuan: 4000 },
  topRows: 8,             /* 卡上先摆最要紧的这么多家 */
};
var _ch391bKinds = ['reprint', 'tasting'];
var _ch391bKindNames = { reprint: '联名物料加印', tasting: '联名款试吃引流' };
var _ch391bDocPrefix = { reprint: 'LM', tasting: 'SC' };
var _ch391bPhaseNames = { hot: '联名正热', warm: '联名在办',
  calm: '没在办联名', closed: '没开门', missing: '联名账暂缺' };
var _ch391bSelId = '';    /* 卡上点选的店，只存页面变量 */
var _ch391bMsg = '';
var _ch391bConfirm = '';  /* 先问一句时记下种类与店，只记在眼前 */
var _ch391bShowAll = false; /* 排行展开全部店，只存页面变量 */

/* ---------- 小工具 ---------- */
function _ch391bEsc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
  });
}
function _ch391bNum(v, lo, hi, dft) {
  var n = +v;
  if (!isFinite(n)) return dft;
  return Math.max(lo, Math.min(hi, n));
}
function _ch391bRound1(n) { return Math.round((+n || 0) * 10) / 10; }
function _ch391bRound2(n) { return Math.round((+n || 0) * 100) / 100; }
function _ch391bDay() {
  try {
    var d = +GAME.state.time.day;
    if (isFinite(d) && d >= 1 && d <= 100000) return Math.floor(d);
  } catch (e) {}
  try { return (typeof gDay !== 'undefined' && isFinite(+gDay)) ? Math.floor(+gDay) : 214; }
  catch (e) { return 214; }
}
/* 日历锚点：第 1 天 = 2026年5月4日（store.js 唯一来源） */
function _ch391bDate(day) {
  try { if (typeof fmtDate === 'function') return fmtDate(day); } catch (e) {}
  var dt = new Date(2026, 4, 4 + (Math.floor(day) - 1));
  return dt.getFullYear() + '年' + (dt.getMonth() + 1) + '月' + dt.getDate() + '日';
}
function _ch391bYmd(day) {
  var dt = new Date(2026, 4, 4 + (Math.floor(day) - 1));
  try { if (typeof gameDate === 'function') dt = gameDate(day); } catch (e) {}
  return dt.getFullYear() + String(dt.getMonth() + 1).padStart(2, '0') +
    String(dt.getDate()).padStart(2, '0');
}
function _ch391bPct(v) {
  if (v == null) return '暂缺';
  return (Math.round(v * 100) / 100) + '%';
}
function _ch391bMoney(yuan) {
  var n = Math.round(+yuan || 0);
  return (n < 0 ? '-¥' : '¥') + Math.abs(n).toLocaleString('zh-CN');
}
function _ch391bState() {
  try {
    return (typeof GAME !== 'undefined' && GAME && GAME.state &&
      typeof GAME.state === 'object') ? GAME.state : null;
  } catch (e) { return null; }
}
function _ch391bIsObj(v) { return !!v && typeof v === 'object' && !Array.isArray(v); }
/* 账上读到的数：是有限数才认，读不到返回 null（暂缺，不编） */
function _ch391bReadNum(v, lo, hi) {
  if (typeof v !== 'number' || !isFinite(v)) return null;
  if (v < lo || v > hi) return null;
  return v;
}
function _ch391bCash() {
  var st = _ch391bState();
  var c = st && st.money ? st.money.cash : null;
  return (typeof c === 'number' && isFinite(c)) ? c : null;
}
function _ch391bReject(reason, msg, extra) {
  var r = { ok: false, reason: reason, msg: msg };
  if (extra) Object.keys(extra).forEach(function (k) { r[k] = extra[k]; });
  _ch391bMsg = msg;
  return r;
}
function _ch391bKindId(v) {
  if (_ch391bKinds.indexOf(v) >= 0) return v;
  var hit = null;
  _ch391bKinds.forEach(function (k) {
    if (_ch391bKindNames[k] === v) hit = k;
  });
  return hit;
}
function _ch391bBadId(id) {
  return id == null || String(id) === '' || String(id) === '__proto__' ||
    String(id) === 'constructor' || String(id) === 'prototype' ||
    !/^[\w-]{1,64}$/.test(String(id));
}
/* 办事花费：底钱加照日营收算的跑动花费，封顶；清洗
 * 时照同一规矩重算对平。 */
function _ch391bCost(kind, dailyRevYuan) {
  var kp = _ch391bParams[kind];
  var basis = Math.max(0, Math.round(+dailyRevYuan || 0));
  var sub = Math.round(basis * kp.revPct / 100 / 100) * 100;
  var total = Math.min(kp.capYuan, kp.baseYuan + sub);
  return { baseYuan: kp.baseYuan, subYuan: total - kp.baseYuan,
    totalYuan: total };
}
/* 联名热到什么地步：招客曝光百分之八以上算正热，在办
 * 但曝光低一些算在办；清洗时照同一规矩对平。 */
function _ch391bPhaseOf(exposurePct) {
  if (exposurePct == null) return 'missing';
  if (exposurePct >= 8) return 'hot';
  if (exposurePct > 0) return 'warm';
  return 'calm';
}
function _ch391bHasState() {
  try {
    return !!(typeof GAME !== 'undefined' && GAME.state && GAME.state.cross &&
      GAME.state.cross.chain391b &&
      typeof GAME.state.cross.chain391b === 'object' &&
      !Array.isArray(GAME.state.cross.chain391b));
  } catch (e) { return false; }
}
function _ch391bBlank(today) {
  var stores = {};
  try { Object.setPrototypeOf(stores, null); } catch (e) {}
  return { v: 1, seq: 0, engagedDay: today, stores: stores, entries: [], agg: [] };
}
function _ch391bNextSeq(st0) {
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
 * 件、当时曝光多少、预算多少；清洗留记录时这类先留。 */
function _ch391bJournalVerified() {
  var hits = [];
  var st = _ch391bState();
  var journal = st && st.money ? st.money.journal : null;
  if (!Array.isArray(journal)) return hits;
  journal.forEach(function (e) {
    if (!e || typeof e !== 'object') return;
    var memo = String(e.memo || '');
    var kind = memo.indexOf('联名物料加印 ') === 0 ? 'reprint'
      : memo.indexOf('联名款试吃引流 ') === 0 ? 'tasting' : '';
    if (!kind) return;
    var m = /(?:LM|SC)-(\d{8})-(\d{3,9})(?!\d)/.exec(memo);
    if (!m) return;
    var hM = new RegExp('^' + _ch391bKindNames[kind] +
      ' ([\\s\\S]+) 曝光(\\d+(?:\\.\\d+)?)% 预算(\\d+)元（单号 ' + m[0] + '）$').exec(memo);
    var biz = (e.bizRef && typeof e.bizRef === 'object' &&
      !Array.isArray(e.bizRef)) ? e.bizRef : null;
    if (!biz || biz.type !== 'chain391b' || biz.id == null) return;
    hits.push({
      docNo: m[0], kind: kind,
      storeName: hM ? hM[1] : null,
      day: Math.floor(_ch391bNum(e.day, 0, 100000, 0)),
      amountYuan: Math.round(-_ch391bNum(e.amountC, -10000000000000, 0, 0) / 100),
      exposurePct: hM ? +hM[2] : null,
      budgetYuan: hM ? +hM[3] : null,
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
    if (!biz || biz.type !== 'chain391b' || biz.id == null) return;
    var amt = _ch391bNum(e.amountC, 0, 10000000000000, 0);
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
function _ch391bJournalCovered(day) {
  var st = _ch391bState();
  var money = st && _ch391bIsObj(st.money) ? st.money : null;
  if (!money || !Array.isArray(money.journal)) return false;
  try {
    if (typeof LEDGER === 'undefined' || !LEDGER ||
        typeof LEDGER.post !== 'function') return false;
  } catch (e) { return false; }
  var dropped = +money.journalDroppedDay;
  return !(isFinite(dropped) && dropped >= day);
}
/* 坏档清洗：只认白名单字段。记录须种类对、店编号与店
 * 名样子对、办时确在办联名且与当时曝光对得上、活动
 * 起止日子罩得住办时日子且不超过三十天、
 * 办事花费照规矩重算对平、单号样子对且单号里的日子
 * 与记录日子对得上、日子不在往后。合格记录先全筛出
 * 来再排新旧截断，前面堆多少垃圾也挤不掉真记录；重
 * 复单号在流水验真排序之后才去重，同单号优先留流水
 * 对得上的那笔。同一家店挨得比三十天还近的后到记录
 * 不留；每家店上回日子与次数由留下的记录现算，单独
 * 塞的假日子不算数。只清洗已有状态，不给旧档添格。 */
function _ch391bClean(st) {
  if (!st || typeof st !== 'object' || Array.isArray(st)) return null;
  var today = _ch391bDay();
  var P = _ch391bParams;
  var hits = _ch391bJournalVerified();
  var entries = [];
  (Array.isArray(st.entries) ? st.entries : [])
    .forEach(function (o) {
      if (!o || typeof o !== 'object' || Array.isArray(o)) return;
      var kind = _ch391bKindId(o.kind);
      if (!kind || _ch391bBadId(o.storeId)) return;
      var storeName = String(o.storeName || '').trim();
      if (!storeName || storeName.length > 60 || /[<>]/.test(storeName)) return;
      var campaignName = String(o.campaignNameBefore || '').trim();
      if (!campaignName || campaignName.length > 60 || /[<>]/.test(campaignName)) return;
      var phase = String(o.phaseBefore || '');
      if (['hot', 'warm'].indexOf(phase) < 0) return;
      var intOf = function (v, hi) {
        var n = _ch391bReadNum(v, 0, hi);
        return n == null ? null : Math.round(n);
      };
      var exposureRaw = _ch391bReadNum(o.exposurePctBefore, 0, 100);
      var exposurePct = exposureRaw == null ? null : _ch391bRound2(exposureRaw);
      var budget = intOf(o.budgetBefore, 100000000);
      var campStart = intOf(o.campaignStartBefore, 100000);
      var campEnd = intOf(o.campaignEndBefore, 100000);
      if (exposurePct == null || budget == null || !(budget > 0) ||
          campStart == null || campEnd == null) return;
      if (_ch391bPhaseOf(exposurePct) !== phase) return;
      var opt = function (v, lo, hi, round2) {
        if (v == null) return null;
        var n = _ch391bReadNum(v, lo, hi);
        if (n == null) return undefined;
        return round2 ? _ch391bRound2(n) : Math.round(n);
      };
      var newCust = opt(o.newCustBefore, 0, 100000000, false);
      var grossMargin = opt(o.grossMarginBefore, -100000000, 100000000, false);
      var incremental = opt(o.incrementalBefore, -100000000, 100000000, false);
      var campaignCost = opt(o.campaignCostBefore, 0, 100000000, false);
      var storeRating = opt(o.storeRatingBefore, 0, 5, true);
      var health = opt(o.healthBefore, 0, 100, false);
      if (newCust === undefined || grossMargin === undefined ||
          incremental === undefined || campaignCost === undefined ||
          storeRating === undefined || health === undefined) return;
      var day = Math.round(_ch391bNum(o.day, 0, 100000, 0));
      if (!(day >= 1) || day > today) return;
      if (campStart > day || day > campEnd || campEnd - campStart > 29) return;
      var dailyRev = Math.round(_ch391bNum(o.dailyRevBefore, 0, 100000000, 0));
      if (!(dailyRev > 0)) return;
      if (Math.round(_ch391bNum(o.basisYuan, 0, 1e12, 0)) !== dailyRev) return;
      var cost = _ch391bCost(kind, dailyRev);
      if (Math.round(_ch391bNum(o.baseYuan, 0, 1e12, 0)) !== cost.baseYuan ||
          Math.round(_ch391bNum(o.subYuan, 0, 1e12, 0)) !== cost.subYuan ||
          Math.round(_ch391bNum(o.totalYuan, 0, 1e12, 0)) !== cost.totalYuan) return;
      var docNo = String(o.docNo || '');
      var m = new RegExp('^' + _ch391bDocPrefix[kind] + '-(\\d{8})-(\\d{3,9})$')
        .exec(docNo);
      if (!m || m[1] !== _ch391bYmd(day)) return;
      entries.push({
        id: 'chain391b-' + (+m[2]), docNo: docNo, kind: kind,
        kindName: _ch391bKindNames[kind],
        storeId: String(o.storeId), storeName: storeName,
        phaseBefore: phase, campaignNameBefore: campaignName,
        campaignStartBefore: campStart, campaignEndBefore: campEnd,
        exposurePctBefore: exposurePct, budgetBefore: budget,
        newCustBefore: newCust, grossMarginBefore: grossMargin,
        incrementalBefore: incremental, campaignCostBefore: campaignCost,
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
          h.exposurePct === e.exposurePctBefore &&
          h.budgetYuan === e.budgetBefore;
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
    return e.verified || !_ch391bJournalCovered(e.day);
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
  var _st425 = _ch391bState();
  var _mo425 = _st425 && _ch391bIsObj(_st425.money) ? _st425.money : null;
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
      Math.round(_ch391bNum(st.engagedDay, 0, 100000, 0))),
    stores: storeRecs, entries: entries, agg: _agg425,
  };
}
function _ch391bPeek() {
  if (!_ch391bHasState()) return null;
  try {
    var clean = _ch391bClean(GAME.state.cross.chain391b);
    if (clean) GAME.state.cross.chain391b = clean;
    return clean;
  } catch (e) { return null; }
}
function _ch391bEnsure() {
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return null;
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object' ||
      Array.isArray(GAME.state.cross)) {
    GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  if (!_ch391bHasState()) GAME.state.cross.chain391b = _ch391bBlank(_ch391bDay());
  return _ch391bPeek();
}
/* 读档后以存档为准：传存档里的 chain391b，旧档传
 * undefined 删掉残留，不串档。 */
function chain391bRestore(saved) {
  if (arguments.length === 0) return _ch391bPeek();
  _ch391bMsg = ''; _ch391bConfirm = ''; _ch391bSelId = '';
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return null;
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object' ||
      Array.isArray(GAME.state.cross)) {
    GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  if (saved && typeof saved === 'object' && !Array.isArray(saved)) {
    GAME.state.cross.chain391b =
      _ch391bClean(JSON.parse(JSON.stringify(saved)));
  } else {
    delete GAME.state.cross.chain391b;
  }
  return _ch391bPeek();
}

/* ---------- 读现账（只读，不落键、不替别家的账落键） ---------- */
/* 公司本月利润：守卫读成本那张卡的公司口径，读不到明
 * 说暂缺，不编利润。 */
function _ch391bCompanyProfit() {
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
/* 营销活动账原格：只挑类型为联名的活动。只窥视，不调
 * 会补种子、会清洗的入口，也不替活动账落键。 */
function _ch391bCampaignBook(today) {
  var state = _ch391bState();
  var cross = state && _ch391bIsObj(state.cross) ? state.cross : null;
  var led = cross && _ch391bIsObj(cross.mktledger330) ? cross.mktledger330 : null;
  if (!led || !Array.isArray(led.campaigns)) return null;
  var camps = [];
  led.campaigns.slice(0, 500).forEach(function (c) {
    if (!_ch391bIsObj(c) || c.type !== '联名') return;
    if (c.status === '已取消' || c.status === '已驳回') return;
    var start = _ch391bReadNum(c.startDay, 0, 100000);
    var days = _ch391bReadNum(c.days, 1, 30);
    var end = _ch391bReadNum(c.endDay, 0, 100000);
    if (end == null && start != null && days != null) end = start + days - 1;
    var att = _ch391bIsObj(c.attribution) ? c.attribution : null;
    var act = _ch391bIsObj(c.actuals) ? c.actuals : null;
    var pick = function (key, lo, hi) {
      var v = att ? _ch391bReadNum(att[key], lo, hi) : null;
      if (v == null && act) v = _ch391bReadNum(act[key], lo, hi);
      return v == null ? null : Math.round(v);
    };
    var discount = pick('discount', 0, 100000000);
    var fulfillment = pick('fulfillment', 0, 100000000);
    var media = pick('media', 0, 100000000);
    var totalCost = pick('totalCost', 0, 100000000);
    if (totalCost == null && discount != null && fulfillment != null && media != null) {
      totalCost = discount + fulfillment + media;
    }
    var gross = pick('grossMarginGain', -100000000, 100000000);
    var baseline = pick('baseline', 0, 100000000);
    var incremental = pick('incremental', -100000000, 100000000);
    if (incremental == null && gross != null && baseline != null && totalCost != null) {
      incremental = gross - baseline - totalCost;
    }
    camps.push({
      id: c.id == null ? '' : String(c.id).slice(0, 40),
      name: String(c.name || '').trim().slice(0, 60),
      status: String(c.status || '').trim().slice(0, 20),
      channel: String(c.channel || '').trim().slice(0, 20),
      storeIds: (Array.isArray(c.storeIds) ? c.storeIds : [])
        .slice(0, 200).map(function (x) { return String(x); }),
      budgetYuan: (function () {
        var b = _ch391bReadNum(c.budget, 0, 100000000);
        return b == null ? null : Math.round(b);
      })(),
      exposurePct: (function () {
        var t = _ch391bReadNum(c.traffic, 0, 1);
        return t == null ? null : _ch391bRound2(t * 100);
      })(),
      startDay: start == null ? null : Math.round(start),
      endDay: end == null ? null : Math.round(end),
      newCustomers: pick('newCustomers', 0, 100000000),
      grossMarginYuan: gross, baselineYuan: baseline,
      incrementalYuan: incremental, campaignCostYuan: totalCost,
      discountYuan: discount, fulfillmentYuan: fulfillment,
      mediaYuan: media,
    });
  });
  var byStore = Object.create(null);
  var rankOf = function (c) {
    if (c.startDay != null && c.endDay != null &&
        today >= c.startDay && today <= c.endDay &&
        (c.status === '执行' || c.status === '排期')) return 0;
    if (c.startDay != null && today < c.startDay) return 1;
    if (c.endDay != null && today - c.endDay < 30) return 2;
    return 3;
  };
  camps.forEach(function (c) {
    c._rank = rankOf(c);
  });
  return { camps: camps, byStore: byStore, rankOf: rankOf,
    campCount: camps.length };
}
function _ch391bCampFor(cb, storeId) {
  if (!cb) return null;
  var best = null;
  cb.camps.forEach(function (c) {
    var covers = !c.storeIds.length ||
      c.storeIds.indexOf(String(storeId)) >= 0;
    if (!covers) return;
    if (!best || c._rank < best._rank ||
        (c._rank === best._rank &&
         (c.startDay || 0) > (best.startDay || 0))) best = c;
  });
  return best;
}
function _ch391bRow(s, today, cb) {
  var ld = _ch391bIsObj(s.lastDay) ? s.lastDay : {};
  var lastRev = _ch391bReadNum(ld.revenue, 0, 100000000);
  var todayRev = _ch391bReadNum(s.revenue, 0, 100000000);
  var dailyRev = lastRev > 0 ? Math.round(lastRev)
    : todayRev > 0 ? Math.round(todayRev) : null;
  var dailyRevSrc = lastRev > 0 ? '昨日结算' : todayRev > 0 ? '今日' : '';
  var ordersRaw = lastRev > 0 ? _ch391bReadNum(ld.orders, 0, 1000000)
    : _ch391bReadNum(s.todayCust, 0, 1000000);
  var orders = ordersRaw > 0 ? Math.round(ordersRaw) : null;
  var open = !s.status || s.status === '营业中';
  var camp = cb ? _ch391bCampFor(cb, s.id) : null;
  var active = !!(camp && camp._rank === 0);
  var hasCamp = !!(active && camp.name && camp.exposurePct != null &&
    camp.budgetYuan > 0 && camp.startDay != null && camp.endDay != null);
  var phase = !open ? 'closed'
    : !cb ? 'missing'
    : active && !hasCamp ? 'missing'
    : !active ? 'calm'
    : _ch391bPhaseOf(camp.exposurePct);
  var rawName = String(s.name || '').trim().slice(0, 60);
  var storeRating0 = _ch391bReadNum(s.rating, 0, 5);
  var health0 = _ch391bReadNum(s.health, 0, 100);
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
    phase: phase, phaseName: _ch391bPhaseNames[phase],
    eligible: phase === 'hot' || phase === 'warm',
    campaignId: camp ? camp.id : '',
    campaignName: camp ? camp.name : '',
    campaignStatus: camp ? camp.status : '',
    campaignStart: camp ? camp.startDay : null,
    campaignEnd: camp ? camp.endDay : null,
    campaignStartTxt: camp && camp.startDay != null ? _ch391bDate(camp.startDay) : '',
    campaignEndTxt: camp && camp.endDay != null ? _ch391bDate(camp.endDay) : '',
    exposurePct: open && (hasCamp || (camp && active)) ? camp.exposurePct : null,
    budgetYuan: open && camp && active ? camp.budgetYuan : null,
    newCustomers: open && camp && active ? camp.newCustomers : null,
    grossMarginYuan: open && camp && active ? camp.grossMarginYuan : null,
    baselineYuan: open && camp && active ? camp.baselineYuan : null,
    incrementalYuan: open && camp && active ? camp.incrementalYuan : null,
    campaignCostYuan: open && camp && active ? camp.campaignCostYuan : null,
    discountYuan: open && camp && active ? camp.discountYuan : null,
    fulfillmentYuan: open && camp && active ? camp.fulfillmentYuan : null,
    mediaYuan: open && camp && active ? camp.mediaYuan : null,
    dailyRevYuan: dailyRev, dailyRevSrc: dailyRevSrc,
    orders: orders,
    ticketYuan: dailyRev != null && orders > 0
      ? Math.round(dailyRev / orders) : null,
    storeRating: storeRating0 == null ? null : _ch391bRound1(storeRating0),
    health: health0 == null ? null : Math.round(health0),
    helpCount: 0, lastDay: 0, lastTxt: '', nextDay: 0, nextTxt: '',
    missing: [],
  };
  if (open && !cb) row.missing.push('联名活动账');
  else if (open && active && !hasCamp) row.missing.push('联名曝光与预算读数');
  if (dailyRev == null) row.missing.push('日营收');
  return row;
}
function _ch391bBook(today, st) {
  var state = _ch391bState();
  var list = state && _ch391bIsObj(state.stores) &&
    Array.isArray(state.stores.list) ? state.stores.list : null;
  var book = { known: false, rows: [], storeCount: null,
    openCount: null, hotCount: 0, warmCount: 0,
    newCustTotal: null, grossMarginTotal: null, budgetTotal: null,
    cb: null, missing: [] };
  if (!list) {
    book.missing = ['门店名单', '联名活动账', '日营收'];
    return book;
  }
  var cb = _ch391bCampaignBook(today);
  book.cb = cb;
  var seen = Object.create(null);
  var seenCamp = Object.create(null);
  var newSum = 0, grossSum = 0, budgetSum = 0, anyCamp = false;
  list.slice(0, 1000).forEach(function (s) {
    if (!_ch391bIsObj(s) || _ch391bBadId(s.id)) return;
    var key = String(s.id);
    if (seen[key]) return;
    seen[key] = true;
    var row = _ch391bRow(s, today, cb);
    var rec = st && st.stores ? st.stores[key] : null;
    if (rec) {
      row.helpCount = rec.count;
      row.lastDay = rec.lastDay;
      row.lastTxt = rec.lastDay ? _ch391bDate(rec.lastDay) : '';
      row.nextDay = rec.lastDay ? rec.lastDay + _ch391bParams.coolDays : 0;
      row.nextTxt = row.nextDay > today ? _ch391bDate(row.nextDay) : '';
    }
    if (row.phase === 'hot') book.hotCount++;
    if (row.phase === 'warm') book.warmCount++;
    if (row.eligible && row.campaignId && !seenCamp[row.campaignId]) {
      seenCamp[row.campaignId] = true;
      anyCamp = true;
      if (row.newCustomers != null) newSum += row.newCustomers;
      if (row.grossMarginYuan != null) grossSum += row.grossMarginYuan;
      if (row.budgetYuan != null) budgetSum += row.budgetYuan;
    }
    book.rows.push(row);
  });
  book.storeCount = book.rows.length;
  book.openCount = book.rows.filter(function (r) { return r.open; }).length;
  book.known = book.storeCount > 0;
  if (anyCamp) {
    book.newCustTotal = newSum;
    book.grossMarginTotal = grossSum;
    book.budgetTotal = budgetSum;
  }
  var rank = { hot: 0, warm: 1, calm: 2, closed: 3, missing: 3 };
  book.rows.sort(function (a, b) {
    if (rank[a.phase] !== rank[b.phase]) return rank[a.phase] - rank[b.phase];
    return (b.exposurePct || 0) - (a.exposurePct || 0) ||
      (b.newCustomers || 0) - (a.newCustomers || 0);
  });
  if (!book.storeCount) book.missing.push('门店名单');
  else if (!book.hotCount && !book.warmCount) {
    book.missing.push('正在办联名的店');
  }
  return book;
}
function _ch391bStep(row, kind, today, cash) {
  var cost = row && row.dailyRevYuan > 0
    ? _ch391bCost(kind, row.dailyRevYuan)
    : { baseYuan: _ch391bParams[kind].baseYuan, subYuan: 0, totalYuan: 0 };
  var why = '';
  if (!row) why = '没认出这是哪家店';
  else if (_ch391bBadId(row.id) || !row.nameOk) {
    why = '这家店的编号或名字暂缺，先把门店账记细了再办';
  } else if (row.phase === 'closed') {
    why = row.name + '眼下' + row.status + '，没开门迎客，联名物料印得再多也用不上，不凭空花钱';
  } else if (row.phase === 'missing') {
    why = row.name + '的' + row.missing.join('、') +
      '有一格暂缺，先把账记细了再办，免得闭着眼睛花钱';
  } else if (row.phase === 'calm') {
    why = row.name + '眼下没在办联名，眼下' + _ch391bKindNames[kind] +
      '是白花钱，日常宣传就够了';
  } else if (row.dailyRevYuan == null) {
    why = row.name + '的日营收暂缺，先把账记细了再办，免得闭着眼睛花钱';
  } else if (row.dailyRevYuan != null && !(row.dailyRevYuan > 0)) {
    why = row.name + '的日营收还没记清，先把账记细了再办，免得闭着眼睛花钱';
  } else if (!(cost.totalYuan > 0)) {
    why = row.name + '这一回的办事花费还没算清，先把账记细了再办，免得闭着眼睛花钱';
  } else if (!row.campaignName || /[<>]/.test(row.campaignName)) {
    why = row.name + '正在办的联名活动名字还没记清，先把活动账核细了再办，免得闭着眼睛花钱';
  } else if (row.campaignEnd - row.campaignStart > 29) {
    why = row.name + '这场联名活动的日子拉得太长、和眼下的账对不上，先把活动账核细了再办，免得闭着眼睛花钱';
  } else if (row.nextDay > today) {
    why = '上回' + row.lastTxt + '刚给这家店办过，' +
      row.nextTxt + '之后再办下一回';
  } else if (cash == null) why = '公司现金的账还没对上，先不办';
  else if (cash < cost.totalYuan) {
    why = '这一回要花 ' + _ch391bMoney(cost.totalYuan) +
      '，公司现金只有 ' + _ch391bMoney(cash) + '，还差 ' +
      _ch391bMoney(cost.totalYuan - cash);
  }
  return {
    kind: kind, kindName: _ch391bKindNames[kind],
    baseYuan: cost.baseYuan, subYuan: cost.subYuan,
    totalYuan: cost.totalYuan,
    basisYuan: row ? row.dailyRevYuan : null,
    can: !why, why: why || '现在就可以办',
  };
}
function _ch391bChain(row, group) {
  var steps = [];
  if (!row) return steps;
  var mgrTxt = row.mgr ? '店长' + row.mgr : '这家店的店长';
  var place = [row.city, row.zone].filter(Boolean).join(' · ');
  var exposureText, exposureValue;
  if (row.phase === 'closed') {
    exposureText = row.name + '眼下' + row.status + '，没开门迎客，' +
      '联名曝光再大也传不到这家店账上；重新开门了这里就会摆出来。';
    exposureValue = '没开门';
  } else if (row.exposurePct == null && row.phase === 'missing') {
    exposureText = row.name + (place ? '在' + place : '') +
      '，联名曝光暂缺：' + row.missing.join('、') +
      '有一格没记上，不编曝光。';
    exposureValue = '暂缺';
  } else if (!row.eligible) {
    exposureText = row.name + (place ? '在' + place : '') +
      '，眼下没在办联名' +
      (row.campaignName ? '，最近一场是「' + row.campaignName + '」' +
        (row.campaignStatus ? '（' + row.campaignStatus + '）' : '') : '') +
      '。没有联名曝光往店里引人，日常宣传照常走。';
    exposureValue = '没在办联名';
  } else {
    exposureText = row.name + (place ? '在' + place : '') + '，正在办「' +
      row.campaignName + '」，' + row.campaignStartTxt + '到' +
      row.campaignEndTxt + '，招客曝光约 ' + _ch391bPct(row.exposurePct) +
      '，预算 ' + _ch391bMoney(row.budgetYuan) +
      '。合作方的牌子摆上门头与杯套，路过的人先看见联名，' +
      '再决定进不进店，曝光就是这串的头一环。';
    exposureValue = '曝光约 ' + _ch391bPct(row.exposurePct);
  }
  steps.push({ key: 'exposure', label: '一、联名曝光有多大',
    known: row.eligible, value: exposureValue, text: exposureText });
  var newText;
  if (!row.eligible) {
    newText = row.phase === 'closed'
      ? row.name + '没开门，新客进店眼下用不上这场联名。'
      : row.name + '没在办联名，联名拉来的新客暂缺，不拿日常来客冒充。';
  } else if (row.newCustomers == null) {
    newText = '「' + row.campaignName + '」拉来多少新客暂缺：' +
      '活动还没结算复盘到这一格，先算不了，不编新客人数。' +
      '曝光摆在那里，进店多少要等活动账记上数。';
  } else {
    newText = '「' + row.campaignName + '」记下新客约 ' + row.newCustomers +
      ' 位。头一回进店的人多半冲着联名款来，尝得顺口、' +
      '店员招呼得好，才有下回自己再来；只看热闹不进店的，' +
      '曝光再大也不进账。';
  }
  steps.push({ key: 'newcust', label: '二、新客进店多少位',
    known: row.eligible && row.newCustomers != null,
    value: row.newCustomers == null ? '暂缺' : '新客约 ' + row.newCustomers + ' 位',
    text: newText });
  var marginText;
  if (!row.eligible) {
    marginText = row.name + '没在办联名，联名款销量与毛利暂缺，不编。';
  } else {
    marginText = '联名款卖了多少份，现账没单独记，明说暂缺，不拿新客人数硬折。' +
      (row.grossMarginYuan != null
        ? '这场活动记下毛利增量 ' + _ch391bMoney(row.grossMarginYuan) +
          (row.baselineYuan != null
            ? '，其中本来就会来的客人那截约 ' + _ch391bMoney(row.baselineYuan) +
              '，复盘时先扣掉，不全算联名的功劳' : '') + '。'
        : '毛利增量暂缺，活动还没结算复盘到这一格。') +
      row.name + '日营收约 ' +
      (row.dailyRevYuan == null ? '暂缺'
        : _ch391bMoney(row.dailyRevYuan) + '（' + row.dailyRevSrc + '）') +
      (row.orders != null ? '、一天约 ' + row.orders + ' 单' : '') +
      (row.ticketYuan != null ? '、客单约 ' + _ch391bMoney(row.ticketYuan) : '') +
      (row.storeRating != null ? '，评分 ' + row.storeRating + ' 分' : '，评分暂缺') +
      (row.health != null ? '、店况 ' + row.health + ' 分' : '') +
      '。联名款卖得动，毛利跟着动；卖不动，物料堆在后仓就是钱压着。';
  }
  steps.push({ key: 'margin', label: '三、联名款销量与毛利',
    known: row.eligible && row.grossMarginYuan != null,
    value: row.grossMarginYuan == null ? '暂缺'
      : '毛利增量 ' + _ch391bMoney(row.grossMarginYuan),
    text: marginText });
  var costText;
  if (!row.eligible) {
    costText = row.name + '没在办联名，授权费与物料成本眼下没花钱。';
  } else {
    costText = '合作方授权费单独多少，现账没单独记，明说暂缺，不拿预算硬拆。' +
      '这场活动预算 ' + _ch391bMoney(row.budgetYuan) +
      (row.campaignCostYuan != null
        ? '，记下真实花费 ' + _ch391bMoney(row.campaignCostYuan) +
          '（让利 ' + _ch391bMoney(row.discountYuan || 0) +
          '、履约物料 ' + _ch391bMoney(row.fulfillmentYuan || 0) +
          '、投放 ' + _ch391bMoney(row.mediaYuan || 0) + '）'
        : '，真实花费暂缺，活动还没结算到这一格') +
      (row.incrementalYuan != null
        ? '，扣掉本来就会来的客人与各项花费后，增量约 ' +
          _ch391bMoney(row.incrementalYuan) +
          (row.incrementalYuan < 0 ? '，热闹没换成钱' : '')
        : '') +
      '。授权与物料钱先出去，毛利后进来，顺序反了现金就紧。' +
      '这截花费已在活动账结算那条路算过，这里只摆出来看，不重复算。';
  }
  steps.push({ key: 'cost', label: '四、授权费与物料成本',
    known: row.eligible && row.campaignCostYuan != null,
    value: row.campaignCostYuan == null ? '暂缺'
      : '真实花费 ' + _ch391bMoney(row.campaignCostYuan),
    text: costText });
  var moneyText;
  if (row.phase === 'missing' || row.phase === 'closed') {
    moneyText = row.name + '联名这串眼下摆不全，传到账上多少先算不了；' +
      '公司现金眼下 ' +
      (group.cashYuan == null ? '暂缺' : _ch391bMoney(group.cashYuan)) + '。';
  } else if (!row.eligible) {
    moneyText = row.name + '没在办联名，这串眼下不往账上传；公司现金眼下 ' +
      (group.cashYuan == null ? '暂缺' : _ch391bMoney(group.cashYuan)) +
      (group.companyProfit
        ? '，' + (group.companyProfit.ymTxt || '本月') + '公司利润约 ' +
          _ch391bMoney(group.companyProfit.profitYuan)
        : '，公司本月利润暂缺') + '。';
  } else {
    moneyText = row.name + '正在办「' + row.campaignName + '」，曝光约 ' +
      _ch391bPct(row.exposurePct) +
      (row.newCustomers != null ? '、新客约 ' + row.newCustomers + ' 位' : '、新客暂缺') +
      (row.grossMarginYuan != null
        ? '、毛利增量 ' + _ch391bMoney(row.grossMarginYuan) : '') +
      (group.hotCount || group.warmCount
        ? '；眼下联名正热的店 ' + group.hotCount + ' 家、在办的 ' +
          group.warmCount + ' 家，这几场预算一共 ' +
          _ch391bMoney(group.budgetTotal || 0) +
          '、新客一共约 ' + (group.newCustTotal || 0) + ' 位'
        : '') +
      '。公司现金眼下 ' +
      (group.cashYuan == null ? '暂缺' : _ch391bMoney(group.cashYuan)) +
      (group.companyProfit
        ? '，' + (group.companyProfit.ymTxt || '本月') + '公司利润约 ' +
          _ch391bMoney(group.companyProfit.profitYuan)
        : '，公司本月利润暂缺') +
      '。一场联名先动曝光与新客，再动联名款毛利与物料花费，' +
      '最后才动门店营收与集团现金；没办联名的店不跟着一起变。';
  }
  steps.push({ key: 'money', label: '五、传到门店与集团账',
    known: row.eligible || row.phase === 'calm',
    value: row.exposurePct != null && row.eligible
      ? '曝光约 ' + _ch391bPct(row.exposurePct) : '暂缺',
    text: moneyText });
  var repCost = row.dailyRevYuan > 0
    ? _ch391bCost('reprint', row.dailyRevYuan).totalYuan : null;
  var tasCost = row.dailyRevYuan > 0
    ? _ch391bCost('tasting', row.dailyRevYuan).totalYuan : null;
  var oppText;
  if (repCost == null || !row.eligible) {
    oppText = row.phase === 'calm'
      ? '没在办联名，联名物料加印与联名款试吃引流眼下都是白花钱；' +
        '现金留着，等哪家店联名办起来再比。'
      : '日营收暂缺或这家店联名账暂缺，联名物料加印与联名款试吃引流' +
        '哪头划算先算不了；现金先留在公司账上，等账记进来再比。';
  } else {
    oppText = '联名物料加印眼下要花 ' + _ch391bMoney(repCost) +
      '，现金先出去这一截，换的是海报杯套桌卡不断档、' +
      '进店的人一眼看得见联名；联名款试吃引流花 ' + _ch391bMoney(tasCost) +
      '，便宜些，店门口摆试吃招呼路人，先尝一口再进店点正餐。' +
      '什么都不办，联名照原样办' +
      (row.newCustomers != null
        ? '，新客约 ' + row.newCustomers + ' 位的势头靠店里自己接' : '') +
      '；物料加印跟一天营收比约是 ' +
      _ch391bRound1(repCost / Math.max(1, row.dailyRevYuan) * 100) +
      '%。哪头划算，看是物料快断档、曝光接不住，还是路人多但没人进店、' +
      '现金眼下紧不紧。真卖多少仍走门店那条路，这一笔不重复算。';
  }
  steps.push({ key: 'opportunity', label: '六、物料加印还是试吃引流',
    known: repCost != null && row.eligible,
    value: row.exposurePct != null && row.eligible
      ? '曝光约 ' + _ch391bPct(row.exposurePct) : '暂缺',
    text: oppText });
  steps.push({ key: 'people', label: '七、谁和谁连着', known: true,
    value: row.name,
    text: '合作方出牌子与联名款样子，授权怎么谈、物料供得上供不上，' +
      '先决定这场联名能不能办、办得像不像样；' + mgrTxt +
      '守门店现场，物料摆哪、试吃招呼谁、联名款备多少货，' +
      '接不住曝光，新客转身就走；老客认自家口味，联名款对胃口会带朋友来，' +
      '排队太久、口味变了也会先在老客嘴里传开；总部市场定预算与排期、' +
      '跟合作方对账复盘，算清这场到底多挣还是白花钱。' +
      '联名先动的是曝光，跟着动的是新客与联名款毛利，' +
      '再往后才是授权物料花费、门店营收与集团现金；' +
      '拖着不理，物料断档、热度过了，钱花了个寂寞。' });
  return steps;
}
function _ch391bEntryView(e, rowById, today) {
  var row = rowById[e.storeId] || null;
  var dueDay = e.day + _ch391bParams.windowDays;
  var cmp = function (label, before, now) {
    if (before == null && now == null) return '';
    return label + '办时' + (before == null ? '暂缺' : before) +
      '、眼下' + (now == null ? '暂缺' : now);
  };
  var parts = [
    cmp('联名样子', _ch391bPhaseNames[e.phaseBefore],
      row ? row.phaseName : null),
    cmp('曝光', _ch391bPct(e.exposurePctBefore),
      row && row.exposurePct != null && row.eligible
        ? _ch391bPct(row.exposurePct) : null),
    cmp('新客', e.newCustBefore == null ? null : e.newCustBefore + ' 位',
      row && row.newCustomers != null ? row.newCustomers + ' 位' : null),
    cmp('毛利增量', e.grossMarginBefore == null ? null
        : _ch391bMoney(e.grossMarginBefore),
      row && row.grossMarginYuan != null
        ? _ch391bMoney(row.grossMarginYuan) : null),
    cmp('日营收', _ch391bMoney(e.dailyRevBefore),
      row && row.dailyRevYuan != null
        ? _ch391bMoney(row.dailyRevYuan) : null),
  ].filter(Boolean);
  var text = _ch391bDate(e.day) + '给' + e.storeName + '办了' + e.kindName +
    '（单号 ' + e.docNo + '），花了' +
    _ch391bMoney(e.totalYuan) + '；' + parts.join('；') +
    (!row ? '。这家店眼下不在门店名单上，变化先对照不了。'
      : today >= dueDay
        ? '。已经满一个月，变化只对照，不都算到这一笔头上。'
        : '。还没满一个月，' + _ch391bDate(dueDay) + '再回看，变化只对照。');
  return {
    docNo: e.docNo, kind: e.kind, kindName: e.kindName,
    storeId: e.storeId, storeName: e.storeName,
    phaseBefore: e.phaseBefore, phaseNow: row ? row.phase : null,
    exposurePctBefore: e.exposurePctBefore,
    exposurePctNow: row && row.eligible ? row.exposurePct : null,
    newCustBefore: e.newCustBefore,
    newCustNow: row ? row.newCustomers : null,
    grossMarginBefore: e.grossMarginBefore,
    grossMarginNow: row ? row.grossMarginYuan : null,
    budgetBefore: e.budgetBefore,
    dailyRevBefore: e.dailyRevBefore,
    dailyRevNow: row ? row.dailyRevYuan : null,
    totalYuan: e.totalYuan, day: e.day, dateTxt: _ch391bDate(e.day),
    dueTxt: _ch391bDate(dueDay), due: today >= dueDay,
    text: text,
  };
}
function _ch391bReview(st, rowById, today) {
  var P = _ch391bParams;
  var history = st ? st.entries.map(function (e) {
    return _ch391bEntryView(e, rowById, today);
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
      _ch391bMoney(recent.totalYuan) + '；再往前一个月办过' +
      earlier.count + '回，共花' + _ch391bMoney(earlier.totalYuan) +
      '。每回办时曝光多少、新客多少位、毛利增量多少，' +
      '眼下各是多少，都在下面对照。'
    : '近一个月还没亲手给哪家店办联名物料加印或联名款试吃引流' +
      (earlier.count
        ? '；再往前一个月办过' + earlier.count + '回，共花' +
          _ch391bMoney(earlier.totalYuan) + '。'
        : '；哪家店联名正热，就亲手办一回，一个月后回看。');
  return { recent: recent, earlier: earlier, text: text, history: history };
}

/* ---------- 只读现状 ---------- */
function chain391bView(selId) {
  var P = _ch391bParams;
  var today = _ch391bDay();
  var cash = _ch391bCash();
  var st = _ch391bPeek();
  var book = _ch391bBook(today, st);
  var rowById = Object.create(null);
  book.rows.forEach(function (r) { rowById[r.id] = r; });
  var cb = book.cb;
  var group = {
    cashYuan: cash,
    storeKnown: book.known,
    storeCount: book.storeCount, openCount: book.openCount,
    hotCount: book.hotCount, warmCount: book.warmCount,
    newCustTotal: book.newCustTotal,
    grossMarginTotal: book.grossMarginTotal,
    budgetTotal: book.budgetTotal,
    campCount: cb ? cb.campCount : null,
    companyProfit: _ch391bCompanyProfit(),
  };
  var want = selId != null && selId !== '' ? String(selId) : _ch391bSelId;
  var sel = want ? rowById[want] || null : null;
  if (!sel && want) {
    book.rows.forEach(function (r) { if (!sel && r.name === want) sel = r; });
  }
  if (!sel) sel = book.rows[0] || null;
  var missing = [];
  if (!book.storeCount) {
    missing.push('门店名单暂缺，哪家店在办联名先看不了，不编曝光。');
  } else if (!book.hotCount && !book.warmCount) {
    missing.push('眼下没有正在办联名的店，这串先摆没在办联名的店，不编曝光。');
  }
  if (cash == null) {
    missing.push('公司现金的账还没对上，干预要花多少、够不够付先看不了。');
  }
  if (sel && sel.missing.length) {
    missing.push(sel.name + '的' + sel.missing.join('、') +
      '暂缺，读到多少摆多少，不拿估算数充数。');
  }
  var review = _ch391bReview(st, rowById, today);
  var text;
  if (!book.rows.length) {
    text = '门店名单还没对上，品牌联名这串先看不了，不编曝光、不编新客。';
  } else {
    text = '门店名单上 ' + book.storeCount + ' 家店，联名正热的 ' +
      book.hotCount + ' 家、联名在办的 ' + book.warmCount + ' 家' +
      (book.budgetTotal != null
        ? '，这几场预算一共 ' + _ch391bMoney(book.budgetTotal) +
          '、新客一共约 ' + book.newCustTotal + ' 位' : '') +
      '。眼下看的是' + sel.name + '（' + sel.phaseName + '）' +
      (sel.eligible
        ? '，正在办「' + sel.campaignName + '」、曝光约 ' +
          _ch391bPct(sel.exposurePct) +
          (sel.newCustomers != null ? '、新客约 ' + sel.newCustomers + ' 位' : '')
        : '') +
      '。' + (cash == null ? '' : '公司现金眼下 ' + _ch391bMoney(cash) + '。');
  }
  return {
    known: book.rows.length > 0, day: today, dateTxt: _ch391bDate(today),
    cashYuan: cash, group: group,
    rows: book.rows.slice(0, P.topRows), allRows: book.rows,
    selId: sel ? sel.id : '', sel: sel,
    chain: sel ? _ch391bChain(sel, group) : [],
    steps: sel ? {
      reprint: _ch391bStep(sel, 'reprint', today, cash),
      tasting: _ch391bStep(sel, 'tasting', today, cash),
    } : null,
    history: review.history, review: review,
    missing: missing, text: text,
  };
}
function _ch391bGate(fee, opts, what) {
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
      _ch391bMoney(fee) + '，没确认之前一分钱不动。',
  };
}
function _ch391bGateRollback(opts) {
  try {
    if (typeof governanceMajorGateRollback === 'function') {
      governanceMajorGateRollback(opts);
    }
  } catch (e) {}
}
function _ch391bGateCommit(opts) {
  try {
    if (typeof governanceMajorGateCommit === 'function') {
      governanceMajorGateCommit(opts);
    }
  } catch (e) {}
}
/* 公司现金一处出口：联名物料加印与联名款试吃引流的办
 * 事费只从这里走，misc 科目、挂这家店编号。付不出去
 * 整笔不动。 */
function _ch391bPayCompany(total, why, storeId) {
  try {
    return !!(typeof GAME !== 'undefined' && GAME.mut && GAME.mut.money &&
      typeof GAME.mut.money.spend === 'function' &&
      GAME.mut.money.spend(total, why,
        { acct: 'misc', bizRef: { type: 'chain391b', id: storeId },
          memo: why }));
  } catch (e) { return false; }
}
/* 付了钱记录却没留住时的退回出口：照原金额退回公司现
 * 金、摘要写清退回与单号，不冒充干预凭证；退不回去
 * 就明说，不装没事。 */
function _ch391bRefundCompany(total, docNo, bizId) {
  try {
    var why = '办事费退回（单号 ' + docNo + '）';
    return !!(typeof GAME !== 'undefined' && GAME.mut && GAME.mut.money &&
      typeof GAME.mut.money.earn === 'function' &&
      GAME.mut.money.earn(total, why,
        { acct: 'misc', bizRef: { type: 'chain391b', id: bizId },
          memo: why }));
  } catch (e) { return false; }
}
/* 付钱后验记录存活：照白名单再收一遍后这张单还在，
 * 才算真办成；不在就是快照越界被清洗丢掉，须退钱。 */
function _ch391bRecordAlive(docNo) {
  var st = _ch391bPeek();
  return !!(st && Array.isArray(st.entries) &&
    st.entries.some(function (e) { return e.docNo === docNo; }));
}

/* ---------- 亲手干预：联名物料加印 / 联名款试吃引流（两步确认） ---------- */
function chain391bHelp(storeId, kindName, confirmed, opts) {
  opts = (opts && typeof opts === 'object' && !Array.isArray(opts)) ? opts : {};
  var kind = _ch391bKindId(kindName);
  if (!kind) {
    return _ch391bReject('kind',
      '没认出办哪一件，先选联名物料加印还是联名款试吃引流再办，钱一分没动。');
  }
  var view0 = chain391bView(storeId);
  var row0 = view0.sel;
  if (!row0 || (String(row0.id) !== String(storeId) &&
      row0.name !== String(storeId))) {
    return _ch391bReject('store',
      '门店名单上没认出这家店，先选一家再办，钱一分没动。');
  }
  var today = _ch391bDay();
  var view = view0;
  var row = row0;
  var step = view.steps ? view.steps[kind] : null;
  if (!step || !step.can) {
    return _ch391bReject('help',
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
    _ch391bConfirm = confirmKey421;
    _ch391bSelId = row.id;
    return _ch391bReject('confirm',
      '真要给' + row.name + '办' + step.kindName + '吗？正在办「' +
      row.campaignName + '」、曝光约 ' + _ch391bPct(row.exposurePct) +
      (row.newCustomers != null ? '、新客约 ' + row.newCustomers + ' 位' : '、新客暂缺') +
      '，日营收约 ' + _ch391bMoney(row.dailyRevYuan) +
      '。' + (kind === 'reprint'
        ? '联名海报、杯套、桌卡加印一轮，办事底钱 '
        : '店门口摆联名款试吃、店员招呼路人进店，办事底钱 ') +
      _ch391bMoney(step.baseYuan) + '、跑动花费 ' +
      _ch391bMoney(step.subYuan) + '，一共 ' +
      _ch391bMoney(step.totalYuan) +
      '，钱从公司现金出。这一笔只记你亲手办过这件事和当时曝光新客，' +
      '不改活动账、不改曝光新客、不替总部市场续签合作方，真卖多少仍走门店那条路，' +
      '同一笔钱不算两遍。一个月后回看当时与眼下对照。' +
      '想好了再确认，什么都还没变。',
      { needConfirm: true, storeId: row.id, kind: kind,
        phase: row.phase, exposurePct: row.exposurePct,
        newCustomers: row.newCustomers, budgetYuan: row.budgetYuan,
        dailyRevYuan: row.dailyRevYuan,
        totalYuan: step.totalYuan });
  }
  var askedKey = kind + ':' + row.id + ':';
  if (_ch391bConfirm.indexOf(askedKey) === 0 &&
      _ch391bConfirm !== confirmKey421) {
    var askedYuan = +String(_ch391bConfirm).split(':')[2];
    _ch391bConfirm = confirmKey421;
    _ch391bSelId = row.id;
    return _ch391bReject('confirm',
      '这一回和刚才问你时对不上了：刚才一共 ' +
      _ch391bMoney(askedYuan) + '，眼下一共 ' +
      _ch391bMoney(step.totalYuan) +
      '，钱一分没动。照眼下再确认一遍，确认了才办。',
      { needConfirm: true, storeId: row.id, kind: kind,
        askedYuan: askedYuan, totalYuan: step.totalYuan });
  }
  var gateOpts = {
    confirm: true, founderConfirmed: opts.founderConfirmed === true,
  };
  var gate = _ch391bGate(step.totalYuan, gateOpts, '这一回干预');
  if (gate) { _ch391bMsg = gate.msg; return gate; }
  var hadKey = _ch391bHasState();
  var st = _ch391bEnsure();
  var undoKey = function () {
    if (!hadKey) {
      try { delete GAME.state.cross.chain391b; } catch (e) {}
    }
  };
  if (!st) {
    _ch391bGateRollback(gateOpts);
    return _ch391bReject('state', '眼下记不下这一笔，过会儿再试，钱一分没动。');
  }
  var fresh = chain391bView(row.id);
  var freshRow = fresh.sel;
  var freshStep = fresh.steps ? fresh.steps[kind] : null;
  if (!freshRow || String(freshRow.id) !== String(row.id) ||
      !freshStep || !freshStep.can ||
      JSON.stringify(freshRow) !== JSON.stringify(row) ||
      fresh.cashYuan !== view.cashYuan ||
      freshRow.phase !== row.phase ||
      freshRow.exposurePct !== row.exposurePct ||
      freshRow.budgetYuan !== row.budgetYuan ||
      freshRow.campaignName !== row.campaignName ||
      freshRow.campaignStart !== row.campaignStart ||
      freshRow.campaignEnd !== row.campaignEnd ||
      freshRow.newCustomers !== row.newCustomers ||
      freshRow.dailyRevYuan !== row.dailyRevYuan ||
      freshStep.totalYuan !== step.totalYuan) {
    undoKey();
    _ch391bGateRollback(gateOpts);
    return _ch391bReject('help',
      row.name + '眼下的账和刚才对不上，先不办，钱一分没动。',
      { storeId: row.id, kind: kind });
  }
  row = freshRow;
  step = freshStep;
  st = _ch391bPeek() || st;
  var seq = _ch391bNextSeq(st);
  var docNo = _ch391bDocPrefix[kind] + '-' + _ch391bYmd(today) + '-' +
    String(seq).padStart(3, '0');
  var basis = row.name + '正在办「' + row.campaignName + '」、曝光约 ' +
    _ch391bPct(row.exposurePct) +
    (row.newCustomers != null ? '、新客约 ' + row.newCustomers + ' 位' : '、新客暂缺') +
    '，日营收约 ' + _ch391bMoney(row.dailyRevYuan) +
    '；亲手办' + step.kindName + '，底钱 ' +
    _ch391bMoney(step.baseYuan) + '、跑动花费 ' +
    _ch391bMoney(step.subYuan) +
    '，钱从公司现金出，不改活动账与曝光新客，真卖多少仍走门店那条路。';
  var why = step.kindName + ' ' + row.name +
    ' 曝光' + row.exposurePct + '% 预算' + row.budgetYuan + '元' +
    '（单号 ' + docNo + '）';
  if (!_ch391bPayCompany(step.totalYuan, why, row.rawId)) {
    undoKey();
    _ch391bGateRollback(gateOpts);
    return _ch391bReject('settle',
      '这一回的钱没能付出去，干预没办成，钱一分没动，稍后再试。',
      { storeId: row.id, kind: kind });
  }
  st.seq = Math.max(Math.min(st.seq || 0, 999999999), seq);
  st.entries.unshift({
    id: 'chain391b-' + seq, docNo: docNo, kind: kind,
    kindName: step.kindName,
    storeId: row.id, storeName: row.name,
    phaseBefore: row.phase, campaignNameBefore: row.campaignName,
    campaignStartBefore: row.campaignStart,
    campaignEndBefore: row.campaignEnd,
    exposurePctBefore: row.exposurePct, budgetBefore: row.budgetYuan,
    newCustBefore: row.newCustomers,
    grossMarginBefore: row.grossMarginYuan,
    incrementalBefore: row.incrementalYuan != null &&
      row.incrementalYuan >= -100000000 && row.incrementalYuan <= 100000000
      ? row.incrementalYuan : null,
    campaignCostBefore: row.campaignCostYuan != null &&
      row.campaignCostYuan >= 0 && row.campaignCostYuan <= 100000000
      ? row.campaignCostYuan : null,
    dailyRevBefore: row.dailyRevYuan,
    storeRatingBefore: row.storeRating, healthBefore: row.health,
    basisYuan: row.dailyRevYuan,
    baseYuan: step.baseYuan, subYuan: step.subYuan,
    totalYuan: step.totalYuan,
    day: today, basis: basis, seqNo: seq, verified: true,
  });
  _ch391bPeek();
  if (!_ch391bRecordAlive(docNo)) {
    var refunded = _ch391bRefundCompany(step.totalYuan, docNo, row.rawId);
    _ch391bGateRollback(gateOpts);
    undoKey();
    _ch391bConfirm = '';
    return _ch391bReject('settle',
      refunded
        ? '这一回的账没能记稳，办事费已退回公司现金，先不办，稍后再试。'
        : '这一回的账没能记稳，办事费退回也失败了，先别重复办，核对公司现金流水（单号 ' + docNo + '）再说。',
      { storeId: row.id, kind: kind });
  }
  _ch391bGateCommit(gateOpts);
  _ch391bConfirm = '';
  _ch391bSelId = row.id;
  try {
    if (typeof feedAdd === 'function') {
      feedAdd('品牌营销中心', '品牌联名',
        '亲手给' + row.name + '办了' + step.kindName + '，花了 ' +
        _ch391bMoney(step.totalYuan) + '（单号 ' + docNo +
        '）；当时曝光约 ' + _ch391bPct(row.exposurePct) +
        (row.newCustomers != null ? '、新客约 ' + row.newCustomers + ' 位' : '') +
        '，一个月后回看对照。',
        '经营');
    }
  } catch (e) {}
  _ch391bMsg = '✓ ' + _ch391bDate(today) + '，给' + row.name +
    '办了' + step.kindName + '（单号 ' + docNo + '），花了 ' +
    _ch391bMoney(step.totalYuan) + '（底钱 ' +
    _ch391bMoney(step.baseYuan) + '、跑动花费 ' +
    _ch391bMoney(step.subYuan) + '）；当时曝光约 ' +
    _ch391bPct(row.exposurePct) +
    (row.newCustomers != null ? '、新客约 ' + row.newCustomers + ' 位' : '') + '，' +
    _ch391bDate(today + _ch391bParams.coolDays) +
    '回看当时与眼下对照。同一家店隔三十天再办下一回。';
  return {
    ok: true, docNo: docNo, kind: kind, kindName: step.kindName,
    storeId: row.id, storeName: row.name,
    phaseBefore: row.phase, exposurePctBefore: row.exposurePct,
    newCustBefore: row.newCustomers, budgetBefore: row.budgetYuan,
    campaignNameBefore: row.campaignName,
    dailyRevBefore: row.dailyRevYuan,
    baseYuan: step.baseYuan, subYuan: step.subYuan,
    totalYuan: step.totalYuan,
    dateTxt: _ch391bDate(today), basis: basis, msg: _ch391bMsg,
  };
}
function chain391bAct(act, arg, confirmed) {
  var kind = _ch391bKindId(act);
  if (kind) {
    var storeId = arg && typeof arg === 'object' ? arg.storeId : arg;
    return chain391bHelp(storeId, kind, confirmed === true,
      { founderConfirmed: confirmed === true });
  }
  return { ok: false, reason: 'act', msg: '这件事先不做，品牌联名这串慢慢看。' };
}

/* ---------- 卡片：品牌联名活动怎么传到账上（只看不落键） ---------- */
function _ch391bBtnStyle(disabled, active) {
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
function _ch391bHeadStyle() {
  return 'margin-top:10px;font-weight:700;color:#E8C87E;overflow-wrap:anywhere';
}
function _ch391bSubStyle() {
  return 'opacity:.82;font-size:12px;color:#D8E2DC;overflow-wrap:anywhere';
}
function _ch391bRowHtml(label, amountTxt, note) {
  return '<div style="box-sizing:border-box;display:flex;flex-wrap:wrap;' +
    'justify-content:space-between;gap:4px 12px;min-width:0;' +
    'padding:4px 0;border-top:1px solid rgba(216,178,106,.28)">' +
    '<span style="flex:1 1 160px;min-width:0;overflow-wrap:anywhere">' +
    _ch391bEsc(label) +
    (note ? ' <span style="' + _ch391bSubStyle() + '">' +
      _ch391bEsc(note) + '</span>' : '') +
    '</span><span style="flex:0 1 auto;min-width:0;text-align:right;' +
    'font-weight:700;overflow-wrap:anywhere;color:#E8C87E">' +
    _ch391bEsc(amountTxt) + '</span></div>';
}
function chain391bCardHTML() {
  var view = chain391bView();
  var html = '<div class="chain391b-card" style="' +
    'box-sizing:border-box;min-width:0;overflow-wrap:anywhere;' +
    'background:linear-gradient(165deg,rgba(20,36,44,.92),' +
    'rgba(24,42,50,.88) 58%,rgba(18,32,40,.92));' +
    'backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);' +
    'border:1px solid rgba(216,178,106,.45);' +
    'border-left:4px solid #C99A3C;border-radius:16px;' +
    'padding:12px;color:#F3EAD8">';
  html += '<div style="' + _ch391bSubStyle() + '">' +
    '总部市场把品牌联名活动这串摆开看：联名曝光有多大、新客进店多少位、' +
    '联名款销量与毛利多少、授权费与物料成本花了多少、' +
    '传到门店与公司账上多少；' +
    '哪家店联名正热，就亲手办联名物料加印、或联名款试吃引流。' +
    '</div>';
  if (_ch391bMsg) {
    html += '<div role="status" style="margin:6px 0;overflow-wrap:anywhere">' +
      _ch391bEsc(_ch391bMsg) + '</div>';
  }
  html += '<div style="margin:6px 0;overflow-wrap:anywhere">' +
    _ch391bEsc(view.text) + '</div>';
  html += '<div style="' + _ch391bHeadStyle() + '">▲ 哪家店联名正热</div>';
  if (!view.rows.length) {
    html += '<div style="' + _ch391bSubStyle() + ';padding:2px 0">' +
      '门店名单暂缺，排行先空着，不编哪家在办联名。' + '</div>';
  }
  var rowsShown = (_ch391bShowAll && view.allRows) ? view.allRows : view.rows;
  if (view.allRows && view.allRows.length > view.rows.length) {
    html += '<div style="' + _ch391bSubStyle() + ';padding:2px 0">' +
      (_ch391bShowAll
        ? '门店名单上一共 ' + view.allRows.length + ' 家店，全摆出来了。'
        : '先摆最要紧的 ' + view.rows.length + ' 家店，还有 ' +
          (view.allRows.length - view.rows.length) +
          ' 家店没摆出来。') + '</div>';
    html += '<button type="button" data-ch391b-act="more" style="' +
      _ch391bBtnStyle(false, _ch391bShowAll) + '">' +
      (_ch391bShowAll ? '收起，只看最要紧的 ' + view.rows.length + ' 家店'
        : '展开全部 ' + view.allRows.length + ' 家店，挨个都能选') +
      '</button>';
  }
  rowsShown.forEach(function (r) {
    var active = r.id === view.selId;
    html += '<div style="box-sizing:border-box;min-width:0;padding:5px 0;' +
      'border-top:1px solid rgba(216,178,106,.28)">';
    html += _ch391bRowHtml(
      (r.eligible ? '▲ ' : '● ') + r.name,
      r.phaseName + (r.eligible && r.exposurePct != null
        ? ' · 曝光约 ' + _ch391bPct(r.exposurePct) : ''),
      [[[r.city, r.zone].filter(Boolean).join(' · '),
        r.mgr ? '店长' + r.mgr : '',
        r.eligible && r.campaignName ? '正在办「' + r.campaignName + '」' : '',
        r.newCustomers != null ? '新客约 ' + r.newCustomers + ' 位' : '',
        r.budgetYuan != null && r.eligible ? '预算 ' + _ch391bMoney(r.budgetYuan) : '']
        .filter(Boolean).join('，'),
       r.lastDay ? '上回' + r.lastTxt + '办过' +
         (r.nextTxt ? '，' + r.nextTxt + '之后再办' : '') : '',
      ].filter(Boolean).join('；'));
    html += '<button type="button" data-ch391b-act="sel|' +
      _ch391bEsc(encodeURIComponent(r.id)) +
      '" aria-pressed="' + (active ? 'true' : 'false') + '" style="' +
      _ch391bBtnStyle(false, active) + '">' +
      (active ? '● 正在看这家' : '◆ 看这家') + ' · ' +
      _ch391bEsc(r.name) + '</button>';
    html += '</div>';
  });
  if (view.sel) {
    html += '<div style="' + _ch391bHeadStyle() + '">☰ ' +
      _ch391bEsc(view.sel.name) + '这一串</div>';
    view.chain.forEach(function (s) {
      html += _ch391bRowHtml(s.label, s.value, '');
      html += '<div style="' + _ch391bSubStyle() + ';padding:2px 0">' +
        _ch391bEsc(s.text) + '</div>';
    });
  }
  view.missing.forEach(function (m) {
    html += '<div style="' + _ch391bSubStyle() + ';padding:2px 0">' +
      _ch391bEsc(m) + '</div>';
  });
  if (view.sel && view.steps) {
    var sel = view.sel;
    html += '<div style="' + _ch391bHeadStyle() + '">¥ 亲手干预 · ' +
      _ch391bEsc(sel.name) + '</div>';
    html += '<div style="margin:4px 0;overflow-wrap:anywhere">' +
      '钱从公司现金出、记在这家店名下；这一笔只记干预本身与当时曝光新客，' +
      '不改活动账与曝光新客，不替总部市场续签合作方，一个月后回看当时与眼下对照。' +
      '</div>';
    _ch391bKinds.forEach(function (kind) {
      var step = view.steps[kind];
      var confirming = _ch391bConfirm.indexOf(kind + ':' + sel.id + ':') === 0;
      html += '<div style="display:flex;flex-wrap:wrap;min-width:0">';
      if (confirming) {
        html += '<span style="flex:1 1 220px;min-width:0;margin:4px 0;' +
          'overflow-wrap:anywhere">真要给' + _ch391bEsc(sel.name) +
          '办' + step.kindName + '吗？一共 ' + _ch391bMoney(step.totalYuan) +
          '，钱从公司现金出。</span>';
        html += '<button type="button" data-ch391b-act="yes|' + kind + '|' +
          _ch391bEsc(encodeURIComponent(sel.id)) + '" style="' +
          _ch391bBtnStyle(false, true) + '">¥ 就这样办</button>';
        html += '<button type="button" data-ch391b-act="no" style="' +
          _ch391bBtnStyle(false, false) + '">✦ 再想想</button>';
      } else {
        html += '<button type="button" data-ch391b-act="ask|' + kind + '|' +
          _ch391bEsc(encodeURIComponent(sel.id)) + '"' +
          (step.can ? '' : ' disabled') + ' style="' +
          _ch391bBtnStyle(!step.can, false) + '">¥ ' + step.kindName +
          ' · ' + _ch391bMoney(step.totalYuan) + '</button>';
      }
      html += '</div>';
      html += '<div style="' + _ch391bSubStyle() + ';padding:2px 0">' +
        step.kindName + '，底钱 ' +
        _ch391bMoney(step.baseYuan) + '、跑动花费 ' +
        _ch391bMoney(step.subYuan) + '；' +
        _ch391bEsc(step.why) + '。</div>';
    });
  }
  html += '<div style="' + _ch391bHeadStyle() + '">☰ 一个月回看</div>';
  html += '<div style="margin:4px 0;overflow-wrap:anywhere">' +
    _ch391bEsc(view.review.text) + '</div>';
  if (view.history.length > 6) {
    html += '<div style="' + _ch391bSubStyle() + ';padding:2px 0">' +
      '流水一共 ' + view.history.length + ' 笔，先摆最近 6 笔，还有 ' +
      (view.history.length - 6) + ' 笔更早的没摆出来。</div>';
  }
  view.history.slice(0, 6).forEach(function (e) {
    html += '<div style="' + _ch391bSubStyle() + ';padding:2px 0">' +
      _ch391bEsc(e.text) + '</div>';
  });
  html += '</div>';
  return html;
}
function chain391bBind(root, rerender) {
  if (!root || !root.querySelectorAll) return;
  var done = function (m) {
    _ch391bMsg = m || '';
    if (typeof rerender === 'function') rerender();
    else if (root) { root.innerHTML = chain391bCardHTML(); chain391bBind(root); }
  };
  root.querySelectorAll('[data-ch391b-act]').forEach(function (b) {
    if (b._ch391bBound) return; /* 同一按钮绑两次会点一次办两遍 */
    b._ch391bBound = true;
    b.addEventListener('click', function () {
      var act = String(b.getAttribute('data-ch391b-act') || '');
      var parts = act.split('|');
      var r = null;
      var decode = function (v) {
        try { return decodeURIComponent(v || ''); } catch (e) { return v || ''; }
      };
      if (act === 'more') {
        _ch391bShowAll = !_ch391bShowAll;
        done('');
        return;
      } else if (parts[0] === 'sel') {
        _ch391bSelId = decode(parts[1]);
        _ch391bConfirm = '';
        done('');
        return;
      } else if (parts[0] === 'ask') {
        r = chain391bHelp(decode(parts[2]), parts[1]);
        if (!r || !r.needConfirm) _ch391bConfirm = '';
      } else if (parts[0] === 'yes') {
        r = chain391bHelp(decode(parts[2]), parts[1], true,
          { founderConfirmed: true });
        if (!r || !r.needConfirm) _ch391bConfirm = '';
      } else if (act === 'no') {
        _ch391bConfirm = '';
        done('先不办，钱还留在公司现金里，这家店联名照原样办。');
        return;
      }
      done(r && r.msg);
    });
  });
}
/* 总部总览挂载：整张卡摆到眼前，办完事重画。 */
function chain391bMount(el, rerender) {
  if (!el || typeof document === 'undefined' || !document.createElement) return false;
  var card = document.createElement('div');
  card.className = 'miniCard glass';
  card.style.marginBottom = '12px';
  card.innerHTML = '<h4>品牌联名活动怎么传到账上</h4><div id="chain391bCardBox"></div>';
  el.appendChild(card);
  var box = card.querySelector ? card.querySelector('#chain391bCardBox') : null;
  if (!box) return false;
  var draw = function () {
    box.innerHTML = chain391bCardHTML();
    chain391bBind(box, typeof rerender === 'function' ? rerender : draw);
  };
  draw();
  return true;
}
/* ================= 品牌联名活动怎么传到账上结束 v3.91 ================= */
