/* ================= 员工宿舍怎么传到账上（sandbox/chain392b.js）v3.92 =================
 * 五链新一条（设备、商圈、人走、抽检、新菜、加盟、
 * 装修、团餐、夜市、水电、外卖差评、央厨延误、封路、
 * 品牌联名均已做，员工宿舍未做过完整链）：把一家店
 * 员工住宿舍这件事一路摆到账上——店里多少人、本月宿
 * 舍花了多少、人均多少，睡不好怎么传到上工与招呼客
 * 人，宿舍钱跟工资比占多少、房租水电从哪出，传到门
 * 店与集团现金多少，宿舍添置修缮与住宿补贴加一档两
 * 头现金摆哪头，店长、住宿舍的员工、总部人事行政、
 * 房东物业四方谁连着谁，一张卡看清；老板亲手选一件
 * 办，钱真从公司现金出、留单号凭证；一个月后回看当
 * 时与眼下对照。
 *   ① 链条只读现账守卫：门店名单只窥视门店原格（店
 *      名、城市、商圈、业态、店长、状态、店员人数、
 *      座位、评分、店况、昨日营收与单量）；本月宿舍
 *      花费与人工工资只窥视总账流水原格里挂这家店号
 *      的流水（宿舍认摘要里写宿舍、住宿的花费，工资
 *      认人工科目合计，与员工运营那张卡同一认法）。
 *      绝不调会补种子、会清洗的入口，只看不落键、也
 *      不替总账落键。现账没单独记住宿舍的有几人、没
 *      单独记迟到请假多少回、没把宿舍房租水电分开
 *      记，明说暂缺，不拿店员人数或宿舍总花费硬拆；
 *      宿舍花费已在总账那条路算过，不重复算。公司本
 *      月利润守卫读成本那张卡。哪一环读不到明说暂
 *      缺，不编人数、不编宿舍钱、不编人均。
 *   ② 亲手干预两件，选一件办：宿舍添置修缮（床铺
 *      柜子添一轮、热水器门锁该修的修，底钱加照日营
 *      收算的跑动花费，封顶），或住宿补贴加一档（这
 *      一轮给住宿舍的员工补贴往上加一档，底钱加照日
 *      营收算的花费，封顶）。先问一句、确认了才真
 *      办。钱只从公司现金一处出（misc 科目、挂这家
 *      店编号），单号凭证留一笔。这一笔只记干预本身
 *      与办时快照：当时店员人数、本月宿舍花费与笔
 *      数、人均宿舍钱、人工工资、日营收，往后回看与
 *      眼下对照。不改总账流水、不改店员人数、不替总
 *      部人事行政续签宿舍租约（租约与每月宿舍钱仍走
 *      总账那条路），同一笔钱不在两处算；不保证明天
 *      人就睡得好、就不走，没被选中的店一分一毫不
 *      动。没记宿舍花费、没开门的店不花这笔钱，日常
 *      安排就够。
 *   ③ 防重复花钱：同一家店隔三十天再办下一回（两件
 *      合算冷却）。总账流水、店员人数、日营收暂缺、
 *      没记宿舍花费、现金不够，整笔不动并明说为什
 *      么。大额另过既有重大事项核对，没确认之前一分
 *      钱不动。
 *   ④ 一个月回看只读现账：每笔记录办时各环读数对眼
 *      下同一家店各环读数，满没满一个月、哪天回看摆
 *      明；近一个月与再往前一个月办过几回、共花多少
 *      对照。只看变化、不把变化都算到这一笔头上。不
 *      另记一份账。
 * 状态挂 GAME.state.cross.chain392b（随全量克隆进存
 * 档，格式仍为 1），懒种子：只看卡、看链条、选店都
 * 不落键，第一次真确认干预才落键；旧档没有这一格照
 * 常打开，开局零变化。读档清洗只认白名单字段：记录
 * 须种类对、店编号与店名样子对、办时确记着宿舍花费
 * 且人均与当时宿舍样子对得上、办事花费照规矩重算对
 * 平、单号样子对且单号里的日子与记录日子对得上、日
 * 子不在往后，重复单号只留一笔；先按日子新旧排好再
 * 留最近六十笔，公司流水里对得上凭证的先留，假记录
 * 挤不掉真记录；同一家店挨得比三十天还近的后到记录
 * 不留；每家店上回日子与次数一律由留下的记录现算，
 * 单独塞进来的假日子不算数、堵不了真干预。文案只写
 * 游戏世界里的事，日期一律年月日，按钮不小于 44px、
 * 带字带形，深玻璃面板浮在城市之上；行与按钮都能折
 * 行、不写死不换行，窄处也不重叠不裁切。
 * 集成（集成组）：
 *   - 拼版清单加本文件一块，并同步 twin 仓库 sandbox/
 *     镜像再拼版；排在 chain391b.js 之后（门店名单、
 *     总账流水、成本那张卡都守卫读取，未拼入也不报
 *     错：读不到明说暂缺，干预会被婉拒、零副作用）。
 *     区块头尾标记见文件首尾两行；加块时同步把前一
 *     区块的 end 改成本文件区块头，本文件区块 end
 *     写后一区块头；
 *   - 挂载：总部总览加独立容器 chain392bBox，再
 *     chain392bMount(容器) 一行（第二个参数可给整页
 *     重画回调，不给则卡内自重画）；或
 *     chain392bCardHTML() 摆卡 + chain392bBind(root,
 *     rerender) 绑按钮；
 *   - 读档后调 chain392bRestore(存档里的
 *     cross.chain392b，旧档传 undefined 清残留），与
 *     chain391bRestore 同处调用；save.js 照同法登记：
 *     深裁豁免表加 chain392b: 1，恢复处加一行
 *     chain392b（函数不在场时走 _saveForceSubkey 兜
 *     底）。只读看现状调 chain392bView()（可传店编号
 *     或店名选一家）。动作入口：chain392bHelp(店编号,
 *     'repair'|'subsidy') 先问一句、chain392bHelp(店
 *     编号, 种类, true) 确认真办，或统一走
 *     chain392bAct('repair'|'subsidy', 店编号, confirmed)。
 * 函数名查重：chain392b / _ch392b 前缀在 sandbox 内无
 * 重名（2026-12-18 grep 核过，node_modules 除外）。 */
var _ch392bParams = {
  coolDays: 30,           /* 同一家店隔这么久再办下一回 */
  windowDays: 30,         /* 回看对照：近一个月对再往前一个月 */
  entryCap: 60,           /* 干预记录留最近这么多笔 */
  heavyPerHead: 650,      /* 人均宿舍钱到这条线算宿舍吃紧 */
  repair: { baseYuan: 1500, revPct: 6, capYuan: 6000 },
  subsidy: { baseYuan: 1000, revPct: 5, capYuan: 5000 },
  topRows: 8,             /* 卡上先摆最要紧的这么多家 */
};
var _ch392bKinds = ['repair', 'subsidy'];
var _ch392bKindNames = { repair: '宿舍添置修缮', subsidy: '住宿补贴加一档' };
var _ch392bDocPrefix = { repair: 'SX', subsidy: 'BZ' };
var _ch392bPhaseNames = { heavy: '宿舍吃紧', housed: '宿舍在住',
  calm: '没记宿舍花费', closed: '没开门', missing: '宿舍账暂缺' };
var _ch392bSelId = '';    /* 卡上点选的店，只存页面变量 */
var _ch392bMsg = '';
var _ch392bConfirm = '';  /* 先问一句时记下种类与店，只记在眼前 */
var _ch392bShowAll = false; /* 排行展开全部店，只存页面变量 */

/* ---------- 小工具 ---------- */
function _ch392bEsc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
  });
}
function _ch392bNum(v, lo, hi, dft) {
  var n = +v;
  if (!isFinite(n)) return dft;
  return Math.max(lo, Math.min(hi, n));
}
function _ch392bRound1(n) { return Math.round((+n || 0) * 10) / 10; }
function _ch392bDay() {
  try {
    var d = +GAME.state.time.day;
    if (isFinite(d) && d >= 1 && d <= 100000) return Math.floor(d);
  } catch (e) {}
  try { return (typeof gDay !== 'undefined' && isFinite(+gDay)) ? Math.floor(+gDay) : 214; }
  catch (e) { return 214; }
}
/* 日历锚点：第 1 天 = 2026年5月4日（store.js 唯一来源） */
function _ch392bDate(day) {
  try { if (typeof fmtDate === 'function') return fmtDate(day); } catch (e) {}
  var dt = new Date(2026, 4, 4 + (Math.floor(day) - 1));
  return dt.getFullYear() + '年' + (dt.getMonth() + 1) + '月' + dt.getDate() + '日';
}
function _ch392bYmd(day) {
  var dt = new Date(2026, 4, 4 + (Math.floor(day) - 1));
  try { if (typeof gameDate === 'function') dt = gameDate(day); } catch (e) {}
  return dt.getFullYear() + String(dt.getMonth() + 1).padStart(2, '0') +
    String(dt.getDate()).padStart(2, '0');
}
function _ch392bYm(day) {
  var dt = new Date(2026, 4, 4 + (Math.floor(day) - 1));
  try { if (typeof gameDate === 'function') dt = gameDate(day); } catch (e) {}
  return dt.getFullYear() + '-' + String(dt.getMonth() + 1).padStart(2, '0');
}
function _ch392bMoney(yuan) {
  var n = Math.round(+yuan || 0);
  return (n < 0 ? '-¥' : '¥') + Math.abs(n).toLocaleString('zh-CN');
}
function _ch392bState() {
  try {
    return (typeof GAME !== 'undefined' && GAME && GAME.state &&
      typeof GAME.state === 'object') ? GAME.state : null;
  } catch (e) { return null; }
}
function _ch392bIsObj(v) { return !!v && typeof v === 'object' && !Array.isArray(v); }
/* 账上读到的数：是有限数才认，读不到返回 null（暂缺，不编） */
function _ch392bReadNum(v, lo, hi) {
  if (typeof v !== 'number' || !isFinite(v)) return null;
  if (v < lo || v > hi) return null;
  return v;
}
function _ch392bCash() {
  var st = _ch392bState();
  var c = st && st.money ? st.money.cash : null;
  return (typeof c === 'number' && isFinite(c)) ? c : null;
}
function _ch392bReject(reason, msg, extra) {
  var r = { ok: false, reason: reason, msg: msg };
  if (extra) Object.keys(extra).forEach(function (k) { r[k] = extra[k]; });
  _ch392bMsg = msg;
  return r;
}
function _ch392bKindId(v) {
  if (_ch392bKinds.indexOf(v) >= 0) return v;
  var hit = null;
  _ch392bKinds.forEach(function (k) {
    if (_ch392bKindNames[k] === v) hit = k;
  });
  return hit;
}
function _ch392bBadId(id) {
  return id == null || String(id) === '' || String(id) === '__proto__' ||
    String(id) === 'constructor' || String(id) === 'prototype' ||
    !/^[\w-]{1,64}$/.test(String(id));
}
/* 办事花费：底钱加照日营收算的跑动花费，封顶；清洗
 * 时照同一规矩重算对平。 */
function _ch392bCost(kind, dailyRevYuan) {
  var kp = _ch392bParams[kind];
  var basis = Math.max(0, Math.round(+dailyRevYuan || 0));
  var sub = Math.round(basis * kp.revPct / 100 / 100) * 100;
  var total = Math.min(kp.capYuan, kp.baseYuan + sub);
  return { baseYuan: kp.baseYuan, subYuan: total - kp.baseYuan,
    totalYuan: total };
}
/* 宿舍吃紧到什么地步：人均宿舍钱六百五十元以上算吃
 * 紧，记着宿舍花费但人均低一些算在住；清洗时照同一
 * 规矩对平。 */
function _ch392bPhaseOf(perHeadYuan) {
  if (perHeadYuan == null) return 'missing';
  if (perHeadYuan >= _ch392bParams.heavyPerHead) return 'heavy';
  if (perHeadYuan > 0) return 'housed';
  return 'calm';
}
function _ch392bHasState() {
  try {
    return !!(typeof GAME !== 'undefined' && GAME.state && GAME.state.cross &&
      GAME.state.cross.chain392b &&
      typeof GAME.state.cross.chain392b === 'object' &&
      !Array.isArray(GAME.state.cross.chain392b));
  } catch (e) { return false; }
}
function _ch392bBlank(today) {
  var stores = {};
  try { Object.setPrototypeOf(stores, null); } catch (e) {}
  return { v: 1, seq: 0, engagedDay: today, stores: stores, entries: [], agg: [] };
}
function _ch392bNextSeq(st0) {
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
 * 哪一件、当时人均宿舍钱多少、本月宿舍花了多少；清
 * 洗留记录时这类先留。 */
function _ch392bJournalVerified() {
  var hits = [];
  var st = _ch392bState();
  var journal = st && st.money ? st.money.journal : null;
  if (!Array.isArray(journal)) return hits;
  journal.forEach(function (e) {
    if (!e || typeof e !== 'object') return;
    var memo = String(e.memo || '');
    var kind = memo.indexOf('宿舍添置修缮 ') === 0 ? 'repair'
      : memo.indexOf('住宿补贴加一档 ') === 0 ? 'subsidy' : '';
    if (!kind) return;
    var m = /(?:SX|BZ)-(\d{8})-(\d{3,9})(?!\d)/.exec(memo);
    if (!m) return;
    var hM = new RegExp('^' + _ch392bKindNames[kind] +
      ' ([\\s\\S]+) 人均(\\d+)元 本月宿舍(\\d+)元（单号 ' + m[0] + '）$').exec(memo);
    var biz = (e.bizRef && typeof e.bizRef === 'object' &&
      !Array.isArray(e.bizRef)) ? e.bizRef : null;
    if (!biz || biz.type !== 'chain392b' || biz.id == null) return;
    hits.push({
      docNo: m[0], kind: kind,
      storeName: hM ? hM[1] : null,
      day: Math.floor(_ch392bNum(e.day, 0, 100000, 0)),
      amountYuan: Math.round(-_ch392bNum(e.amountC, -10000000000000, 0, 0) / 100),
      perHeadYuan: hM ? +hM[2] : null,
      dormYuan: hM ? +hM[3] : null,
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
    if (!biz || biz.type !== 'chain392b' || biz.id == null) return;
    var amt = _ch392bNum(e.amountC, 0, 10000000000000, 0);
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
function _ch392bJournalCovered(day) {
  var st = _ch392bState();
  var money = st && _ch392bIsObj(st.money) ? st.money : null;
  if (!money || !Array.isArray(money.journal)) return false;
  try {
    if (typeof LEDGER === 'undefined' || !LEDGER ||
        typeof LEDGER.post !== 'function') return false;
  } catch (e) { return false; }
  var dropped = +money.journalDroppedDay;
  return !(isFinite(dropped) && dropped >= day);
}
/* 坏档清洗：只认白名单字段。记录须种类对、店编号与店
 * 名样子对、办时确记着宿舍花费且人均宿舍钱照本月宿
 * 舍花费除店员人数对得上、宿舍样子与人均对得上、办
 * 事花费照规矩重算对平、单号样子对且单号里的日子与
 * 记录日子对得上、日子不在往后。合格记录先全筛出来
 * 再排新旧截断，前面堆多少垃圾也挤不掉真记录；重复
 * 单号在流水验真排序之后才去重，同单号优先留流水对
 * 得上的那笔。同一家店挨得比三十天还近的后到记录不
 * 留；每家店上回日子与次数由留下的记录现算，单独塞
 * 的假日子不算数。只清洗已有状态，不给旧档添格。 */
function _ch392bClean(st) {
  if (!st || typeof st !== 'object' || Array.isArray(st)) return null;
  var today = _ch392bDay();
  var P = _ch392bParams;
  var hits = _ch392bJournalVerified();
  var entries = [];
  (Array.isArray(st.entries) ? st.entries : [])
    .forEach(function (o) {
      if (!o || typeof o !== 'object' || Array.isArray(o)) return;
      var kind = _ch392bKindId(o.kind);
      if (!kind || _ch392bBadId(o.storeId)) return;
      var storeName = String(o.storeName || '').trim();
      if (!storeName || storeName.length > 60 || /[<>]/.test(storeName)) return;
      var phase = String(o.phaseBefore || '');
      if (['heavy', 'housed'].indexOf(phase) < 0) return;
      var intOf = function (v, hi) {
        var n = _ch392bReadNum(v, 0, hi);
        return n == null ? null : Math.round(n);
      };
      var staff = intOf(o.staffBefore, 10000);
      var dorm = intOf(o.dormYuanBefore, 100000000);
      var dormCount = intOf(o.dormCountBefore, 100000);
      var perHead = intOf(o.perHeadYuanBefore, 100000000);
      if (!(staff > 0) || !(dorm > 0) || !(dormCount > 0) ||
          perHead == null) return;
      if (perHead !== Math.round(dorm / staff)) return;
      if (_ch392bPhaseOf(perHead) !== phase) return;
      var opt = function (v, lo, hi, round1) {
        if (v == null) return null;
        var n = _ch392bReadNum(v, lo, hi);
        if (n == null) return undefined;
        return round1 ? _ch392bRound1(n) : Math.round(n);
      };
      var labor = opt(o.laborYuanBefore, 0, 100000000, false);
      var storeRating = opt(o.storeRatingBefore, 0, 5, true);
      var health = opt(o.healthBefore, 0, 100, false);
      if (labor === undefined || storeRating === undefined ||
          health === undefined) return;
      var day = Math.round(_ch392bNum(o.day, 0, 100000, 0));
      if (!(day >= 1) || day > today) return;
      var dailyRev = Math.round(_ch392bNum(o.dailyRevBefore, 0, 100000000, 0));
      if (!(dailyRev > 0)) return;
      if (Math.round(_ch392bNum(o.basisYuan, 0, 1e12, 0)) !== dailyRev) return;
      var cost = _ch392bCost(kind, dailyRev);
      if (Math.round(_ch392bNum(o.baseYuan, 0, 1e12, 0)) !== cost.baseYuan ||
          Math.round(_ch392bNum(o.subYuan, 0, 1e12, 0)) !== cost.subYuan ||
          Math.round(_ch392bNum(o.totalYuan, 0, 1e12, 0)) !== cost.totalYuan) return;
      var docNo = String(o.docNo || '');
      var m = new RegExp('^' + _ch392bDocPrefix[kind] + '-(\\d{8})-(\\d{3,9})$')
        .exec(docNo);
      if (!m || m[1] !== _ch392bYmd(day)) return;
      entries.push({
        id: 'chain392b-' + (+m[2]), docNo: docNo, kind: kind,
        kindName: _ch392bKindNames[kind],
        storeId: String(o.storeId), storeName: storeName,
        phaseBefore: phase,
        staffBefore: staff, dormYuanBefore: dorm,
        dormCountBefore: dormCount, perHeadYuanBefore: perHead,
        laborYuanBefore: labor,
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
          h.perHeadYuan === e.perHeadYuanBefore &&
          h.dormYuan === e.dormYuanBefore;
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
    return e.verified || !_ch392bJournalCovered(e.day);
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
  var _st425 = _ch392bState();
  var _mo425 = _st425 && _ch392bIsObj(_st425.money) ? _st425.money : null;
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
      Math.round(_ch392bNum(st.engagedDay, 0, 100000, 0))),
    stores: storeRecs, entries: entries, agg: _agg425,
  };
}
function _ch392bPeek() {
  if (!_ch392bHasState()) return null;
  try {
    var clean = _ch392bClean(GAME.state.cross.chain392b);
    if (clean) GAME.state.cross.chain392b = clean;
    return clean;
  } catch (e) { return null; }
}
function _ch392bEnsure() {
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return null;
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object' ||
      Array.isArray(GAME.state.cross)) {
    GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  if (!_ch392bHasState()) GAME.state.cross.chain392b = _ch392bBlank(_ch392bDay());
  return _ch392bPeek();
}
/* 读档后以存档为准：传存档里的 chain392b，旧档传
 * undefined 删掉残留，不串档。 */
function chain392bRestore(saved) {
  if (arguments.length === 0) return _ch392bPeek();
  _ch392bMsg = ''; _ch392bConfirm = ''; _ch392bSelId = '';
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return null;
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object' ||
      Array.isArray(GAME.state.cross)) {
    GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  if (saved && typeof saved === 'object' && !Array.isArray(saved)) {
    GAME.state.cross.chain392b =
      _ch392bClean(JSON.parse(JSON.stringify(saved)));
  } else {
    delete GAME.state.cross.chain392b;
  }
  return _ch392bPeek();
}

/* ---------- 读现账（只读，不落键、不替别家的账落键） ---------- */
/* 公司本月利润：守卫读成本那张卡的公司口径，读不到明
 * 说暂缺，不编利润。 */
function _ch392bCompanyProfit() {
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
/* 本月宿舍与工资流水：只窥视总账原格里挂店号的流水，
 * 宿舍认摘要写宿舍、住宿的花费，工资认人工科目合计，
 * 与员工运营那张卡同一认法；本卡亲手办的钱挂的是本卡
 * 编号，不在这里重复认。流水不在场返回 null，明说暂
 * 缺；流水在场但没认到宿舍花费，就是没记，不摆零。 */
function _ch392bJournalBook(today) {
  var state = _ch392bState();
  var journal = state && _ch392bIsObj(state.money) ? state.money.journal : null;
  if (!Array.isArray(journal)) return null;
  var ym = _ch392bYm(today);
  var byStore = Object.create(null);
  journal.slice(0, 20000).forEach(function (e) {
    if (!_ch392bIsObj(e) || !_ch392bIsObj(e.bizRef) ||
        e.bizRef.type !== 'store' || e.bizRef.id == null) return;
    if (typeof e.day !== 'number' || !isFinite(e.day) ||
        _ch392bYm(e.day) !== ym) return;
    if (e.acct !== 'labor' && e.acct !== 'misc') return;
    var amtC = _ch392bReadNum(e.amountC, -1000000000, 1000000000);
    if (amtC == null || amtC >= 0) return; /* 只认花出去的 */
    var key = String(e.bizRef.id);
    var rec = byStore[key] || (byStore[key] = {
      dormYuan: 0, dormCount: 0, laborYuan: 0, laborCount: 0 });
    if (e.acct === 'labor') {
      rec.laborYuan += Math.round(-amtC / 100);
      rec.laborCount++;
    }
    var memo = String(e.memo || '');
    if (memo.indexOf('宿舍') >= 0 || memo.indexOf('住宿') >= 0) {
      rec.dormYuan += Math.round(-amtC / 100);
      rec.dormCount++;
    }
  });
  return { ym: ym, byStore: byStore };
}
function _ch392bRow(s, today, jb) {
  var ld = _ch392bIsObj(s.lastDay) ? s.lastDay : {};
  var lastRev = _ch392bReadNum(ld.revenue, 0, 100000000);
  var todayRev = _ch392bReadNum(s.revenue, 0, 100000000);
  var dailyRev = lastRev > 0 ? Math.round(lastRev)
    : todayRev > 0 ? Math.round(todayRev) : null;
  var dailyRevSrc = lastRev > 0 ? '昨日结算' : todayRev > 0 ? '今日' : '';
  var ordersRaw = lastRev > 0 ? _ch392bReadNum(ld.orders, 0, 1000000)
    : _ch392bReadNum(s.todayCust, 0, 1000000);
  var orders = ordersRaw > 0 ? Math.round(ordersRaw) : null;
  var open = !s.status || s.status === '营业中';
  var staffRaw = _ch392bReadNum(s.staff, 0, 10000);
  var staff = staffRaw > 0 ? Math.floor(staffRaw) : null;
  var rec = jb ? jb.byStore[String(s.id)] || null : null;
  var dormYuan = jb && rec && rec.dormCount > 0 ? rec.dormYuan : null;
  var dormCount = jb && rec && rec.dormCount > 0 ? rec.dormCount : null;
  var laborYuan = jb && rec && rec.laborCount > 0 ? rec.laborYuan : null;
  var perHead = dormYuan != null && staff ? Math.round(dormYuan / staff) : null;
  var phase = !open ? 'closed'
    : !jb ? 'missing'
    : dormYuan != null && !staff ? 'missing'
    : dormYuan == null ? 'calm'
    : _ch392bPhaseOf(perHead);
  var rawName = String(s.name || '').trim().slice(0, 60);
  var storeRating0 = _ch392bReadNum(s.rating, 0, 5);
  var health0 = _ch392bReadNum(s.health, 0, 100);
  var seats0 = _ch392bReadNum(s.seats, 0, 10000);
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
    phase: phase, phaseName: _ch392bPhaseNames[phase],
    eligible: phase === 'heavy' || phase === 'housed',
    staff: staff, seats: seats0 > 0 ? Math.floor(seats0) : null,
    dormYuan: open ? dormYuan : null,
    dormCount: open ? dormCount : null,
    perHeadYuan: open ? perHead : null,
    laborYuan: open ? laborYuan : null,
    dormSharePct: dormYuan != null && laborYuan > 0
      ? _ch392bRound1(dormYuan / laborYuan * 100) : null,
    dailyRevYuan: dailyRev, dailyRevSrc: dailyRevSrc,
    orders: orders,
    ticketYuan: dailyRev != null && orders > 0
      ? Math.round(dailyRev / orders) : null,
    storeRating: storeRating0 == null ? null : _ch392bRound1(storeRating0),
    health: health0 == null ? null : Math.round(health0),
    helpCount: 0, lastDay: 0, lastTxt: '', nextDay: 0, nextTxt: '',
    missing: [],
  };
  if (open && !jb) row.missing.push('总账流水');
  else if (open && dormYuan != null && !staff) row.missing.push('店员人数');
  if (dailyRev == null) row.missing.push('日营收');
  return row;
}
function _ch392bBook(today, st) {
  var state = _ch392bState();
  var list = state && _ch392bIsObj(state.stores) &&
    Array.isArray(state.stores.list) ? state.stores.list : null;
  var book = { known: false, rows: [], storeCount: null,
    openCount: null, heavyCount: 0, housedCount: 0,
    dormTotal: null, staffTotal: null,
    jb: null, missing: [] };
  if (!list) {
    book.missing = ['门店名单', '总账流水', '日营收'];
    return book;
  }
  var jb = _ch392bJournalBook(today);
  book.jb = jb;
  var seen = Object.create(null);
  var dormSum = 0, staffSum = 0, anyDorm = false;
  list.slice(0, 1000).forEach(function (s) {
    if (!_ch392bIsObj(s) || _ch392bBadId(s.id)) return;
    var key = String(s.id);
    if (seen[key]) return;
    seen[key] = true;
    var row = _ch392bRow(s, today, jb);
    var rec = st && st.stores ? st.stores[key] : null;
    if (rec) {
      row.helpCount = rec.count;
      row.lastDay = rec.lastDay;
      row.lastTxt = rec.lastDay ? _ch392bDate(rec.lastDay) : '';
      row.nextDay = rec.lastDay ? rec.lastDay + _ch392bParams.coolDays : 0;
      row.nextTxt = row.nextDay > today ? _ch392bDate(row.nextDay) : '';
    }
    if (row.phase === 'heavy') book.heavyCount++;
    if (row.phase === 'housed') book.housedCount++;
    if (row.eligible) {
      anyDorm = true;
      dormSum += row.dormYuan || 0;
      staffSum += row.staff || 0;
    }
    book.rows.push(row);
  });
  book.storeCount = book.rows.length;
  book.openCount = book.rows.filter(function (r) { return r.open; }).length;
  book.known = book.storeCount > 0;
  if (anyDorm) {
    book.dormTotal = dormSum;
    book.staffTotal = staffSum;
  }
  var rank = { heavy: 0, housed: 1, calm: 2, closed: 3, missing: 3 };
  book.rows.sort(function (a, b) {
    if (rank[a.phase] !== rank[b.phase]) return rank[a.phase] - rank[b.phase];
    return (b.perHeadYuan || 0) - (a.perHeadYuan || 0) ||
      (b.dormYuan || 0) - (a.dormYuan || 0);
  });
  if (!book.storeCount) book.missing.push('门店名单');
  else if (!book.heavyCount && !book.housedCount) {
    book.missing.push('记着宿舍花费的店');
  }
  return book;
}
function _ch392bStep(row, kind, today, cash) {
  var cost = row && row.dailyRevYuan > 0
    ? _ch392bCost(kind, row.dailyRevYuan)
    : { baseYuan: _ch392bParams[kind].baseYuan, subYuan: 0, totalYuan: 0 };
  var why = '';
  if (!row) why = '没认出这是哪家店';
  else if (_ch392bBadId(row.id) || !row.nameOk) {
    why = '这家店的编号或名字暂缺，先把门店账记细了再办';
  } else if (row.phase === 'closed') {
    why = row.name + '眼下' + row.status + '，没开门迎客，宿舍修得再好也用不上，不凭空花钱';
  } else if (row.phase === 'missing') {
    why = row.name + '的' + row.missing.join('、') +
      '有一格暂缺，先把账记细了再办，免得闭着眼睛花钱';
  } else if (row.phase === 'calm') {
    why = row.name + '本月没记宿舍花费，眼下' + _ch392bKindNames[kind] +
      '是白花钱，日常安排就够了';
  } else if (row.dailyRevYuan == null) {
    why = row.name + '的日营收暂缺，先把账记细了再办，免得闭着眼睛花钱';
  } else if (row.dailyRevYuan != null && !(row.dailyRevYuan > 0)) {
    why = row.name + '的日营收还没记清，先把账记细了再办，免得闭着眼睛花钱';
  } else if (!(cost.totalYuan > 0)) {
    why = row.name + '这一回的办事花费还没算清，先把账记细了再办，免得闭着眼睛花钱';
  } else if (!(row.dormYuan > 0) || row.dormYuan > 100000000 ||
      row.dormCount > 100000 || row.perHeadYuan > 100000000) {
    why = row.name + '本月宿舍流水多得和眼下的账对不上，先把总账流水核细了再办，免得闭着眼睛花钱';
  } else if (row.nextDay > today) {
    why = '上回' + row.lastTxt + '刚给这家店办过，' +
      row.nextTxt + '之后再办下一回';
  } else if (cash == null) why = '公司现金的账还没对上，先不办';
  else if (cash < cost.totalYuan) {
    why = '这一回要花 ' + _ch392bMoney(cost.totalYuan) +
      '，公司现金只有 ' + _ch392bMoney(cash) + '，还差 ' +
      _ch392bMoney(cost.totalYuan - cash);
  }
  return {
    kind: kind, kindName: _ch392bKindNames[kind],
    baseYuan: cost.baseYuan, subYuan: cost.subYuan,
    totalYuan: cost.totalYuan,
    basisYuan: row ? row.dailyRevYuan : null,
    can: !why, why: why || '现在就可以办',
  };
}
function _ch392bChain(row, group) {
  var steps = [];
  if (!row) return steps;
  var mgrTxt = row.mgr ? '店长' + row.mgr : '这家店的店长';
  var place = [row.city, row.zone].filter(Boolean).join(' · ');
  var dormText, dormValue;
  if (row.phase === 'closed') {
    dormText = row.name + '眼下' + row.status + '，没开门迎客，' +
      '宿舍这串眼下传不到这家店账上；重新开门了这里就会摆出来。';
    dormValue = '没开门';
  } else if (row.phase === 'missing') {
    dormText = row.name + (place ? '在' + place : '') +
      '，宿舍账暂缺：' + row.missing.join('、') +
      '有一格没记上，不编人数、不编宿舍钱。';
    dormValue = '暂缺';
  } else if (!row.eligible) {
    dormText = row.name + (place ? '在' + place : '') +
      (row.staff ? '，店员 ' + row.staff + ' 人' : '，店员人数暂缺') +
      '，本月总账里没记宿舍花费。员工住哪、自己租房还是住家里，' +
      '现账没单独记，明说暂缺；没有宿舍钱往账上传，日常安排照常走。';
    dormValue = '没记宿舍花费';
  } else {
    dormText = row.name + (place ? '在' + place : '') + '，店员 ' +
      row.staff + ' 人，本月宿舍花了 ' + _ch392bMoney(row.dormYuan) +
      '（' + row.dormCount + ' 笔流水），照店员人数摊人均约 ' +
      _ch392bMoney(row.perHeadYuan) +
      '。住宿舍的到底有几人，现账没单独记，明说暂缺，不拿店员人数冒充住宿人数；' +
      '人均只是把这笔钱摊到全店人头上看轻重。宿舍离店近不近、几人一间，' +
      '先决定员工睡得好不好，宿舍就是这串的头一环。';
    dormValue = '人均约 ' + _ch392bMoney(row.perHeadYuan);
  }
  steps.push({ key: 'dorm', label: '一、宿舍住多少人花多少',
    known: row.eligible, value: dormValue, text: dormText });
  var workText;
  if (!row.eligible) {
    workText = row.phase === 'closed'
      ? row.name + '没开门，睡不好传到上工这截眼下用不上。'
      : row.name + '没记宿舍花费，睡不好传到上工多少暂缺，不拿日常状态冒充。';
  } else {
    workText = '迟到、请假多少回，现账没单独记，明说暂缺，不编次数。' +
      '能摆出来看的是：' + row.name + '日营收约 ' +
      (row.dailyRevYuan == null ? '暂缺'
        : _ch392bMoney(row.dailyRevYuan) + '（' + row.dailyRevSrc + '）') +
      (row.orders != null ? '、一天约 ' + row.orders + ' 单' : '') +
      (row.ticketYuan != null ? '、客单约 ' + _ch392bMoney(row.ticketYuan) : '') +
      (row.storeRating != null ? '，评分 ' + row.storeRating + ' 分' : '，评分暂缺') +
      (row.health != null ? '、店况 ' + row.health + ' 分' : '') +
      '。宿舍挤、热水跟不上、夜里睡不踏实，第二天上工就慢半拍，' +
      '招呼客人、出餐速度都跟着受影响；住得近睡得稳，排早班晚班都好排。' +
      '这截只摆在一起看，不把评分店况都算到宿舍头上。';
  }
  steps.push({ key: 'work', label: '二、睡不好传到上工',
    known: row.eligible,
    value: row.eligible && row.perHeadYuan != null
      ? '人均约 ' + _ch392bMoney(row.perHeadYuan) : '暂缺',
    text: workText });
  var shareText;
  if (!row.eligible) {
    shareText = row.name + '没记宿舍花费，宿舍钱跟工资比占多少暂缺，不编。';
  } else if (row.laborYuan == null) {
    shareText = '本月宿舍花了 ' + _ch392bMoney(row.dormYuan) +
      '，本月人工工资的流水暂缺，宿舍钱跟工资比占多少先算不了，不编工资。' +
      '人均宿舍钱约 ' + _ch392bMoney(row.perHeadYuan) +
      '，先看这一截轻重。';
  } else {
    shareText = '本月宿舍花了 ' + _ch392bMoney(row.dormYuan) +
      '，本月人工工资约 ' + _ch392bMoney(row.laborYuan) +
      '，宿舍钱约是工资的 ' + row.dormSharePct + '%。' +
      '宿舍钱和工资是同一本账里看的两面，只作对照，不把宿舍钱再加进工资里算第二遍。' +
      '占比高，说明留人这截钱花得重，要看人是不是真留得住；' +
      '占比低，也要看是不是住得太挤、迟早要补。';
  }
  steps.push({ key: 'share', label: '三、宿舍钱跟工资比',
    known: row.eligible && row.laborYuan != null,
    value: row.dormSharePct == null ? '暂缺'
      : '约是工资的 ' + row.dormSharePct + '%',
    text: shareText });
  var costText;
  if (!row.eligible) {
    costText = row.name + '没记宿舍花费，房租水电眼下没从公司账上出钱。';
  } else {
    costText = '宿舍房租、水电、物业各多少，现账没分开记，明说暂缺，不拿总花费硬拆。' +
      '本月认到的宿舍花费 ' + _ch392bMoney(row.dormYuan) + '、' +
      row.dormCount + ' 笔流水，照总账摘要认的。' +
      '房租按月先出去，水电跟着住的人走，退租、换房、房东涨租都要提前谈；' +
      '钱先出去，留人的好处后进来，顺序反了现金就紧。' +
      '这截花费已在总账那条路算过，这里只摆出来看，不重复算。';
  }
  steps.push({ key: 'cost', label: '四、房租水电从哪出',
    known: row.eligible,
    value: row.dormYuan == null ? '暂缺'
      : '本月宿舍 ' + _ch392bMoney(row.dormYuan),
    text: costText });
  var moneyText;
  if (row.phase === 'missing' || row.phase === 'closed') {
    moneyText = row.name + '宿舍这串眼下摆不全，传到账上多少先算不了；' +
      '公司现金眼下 ' +
      (group.cashYuan == null ? '暂缺' : _ch392bMoney(group.cashYuan)) + '。';
  } else if (!row.eligible) {
    moneyText = row.name + '没记宿舍花费，这串眼下不往账上传；公司现金眼下 ' +
      (group.cashYuan == null ? '暂缺' : _ch392bMoney(group.cashYuan)) +
      (group.companyProfit
        ? '，' + (group.companyProfit.ymTxt || '本月') + '公司利润约 ' +
          _ch392bMoney(group.companyProfit.profitYuan)
        : '，公司本月利润暂缺') + '。';
  } else {
    moneyText = row.name + '店员 ' + row.staff + ' 人、本月宿舍 ' +
      _ch392bMoney(row.dormYuan) + '、人均约 ' +
      _ch392bMoney(row.perHeadYuan) +
      (group.heavyCount || group.housedCount
        ? '；眼下宿舍吃紧的店 ' + group.heavyCount + ' 家、宿舍在住的 ' +
          group.housedCount + ' 家，这几家本月宿舍一共 ' +
          _ch392bMoney(group.dormTotal || 0) +
          '、店员一共 ' + (group.staffTotal || 0) + ' 人'
        : '') +
      '。公司现金眼下 ' +
      (group.cashYuan == null ? '暂缺' : _ch392bMoney(group.cashYuan)) +
      (group.companyProfit
        ? '，' + (group.companyProfit.ymTxt || '本月') + '公司利润约 ' +
          _ch392bMoney(group.companyProfit.profitYuan)
        : '，公司本月利润暂缺') +
      '。宿舍先动的是员工睡得好不好，跟着动的是上工状态与留人，' +
      '最后才动门店营收与集团现金；没记宿舍花费的店不跟着一起变。';
  }
  steps.push({ key: 'money', label: '五、传到门店与集团账',
    known: row.eligible || row.phase === 'calm',
    value: row.perHeadYuan != null && row.eligible
      ? '人均约 ' + _ch392bMoney(row.perHeadYuan) : '暂缺',
    text: moneyText });
  var repCost = row.dailyRevYuan > 0
    ? _ch392bCost('repair', row.dailyRevYuan).totalYuan : null;
  var subCost = row.dailyRevYuan > 0
    ? _ch392bCost('subsidy', row.dailyRevYuan).totalYuan : null;
  var oppText;
  if (repCost == null || !row.eligible) {
    oppText = row.phase === 'calm'
      ? '没记宿舍花费，宿舍添置修缮与住宿补贴加一档眼下都是白花钱；' +
        '现金留着，等哪家店宿舍钱记起来再比。'
      : '日营收暂缺或这家店宿舍账暂缺，宿舍添置修缮与住宿补贴加一档' +
        '哪头划算先算不了；现金先留在公司账上，等账记进来再比。';
  } else {
    oppText = '宿舍添置修缮眼下要花 ' + _ch392bMoney(repCost) +
      '，现金先出去这一截，换的是床铺柜子够用、热水器门锁不掉链子、' +
      '住的人夜里睡得踏实；住宿补贴加一档花 ' + _ch392bMoney(subCost) +
      '，便宜些，这一轮补贴往上加，员工自己租房住的也沾得上。' +
      '什么都不办，宿舍照原样住' +
      '，人均约 ' + _ch392bMoney(row.perHeadYuan) + ' 的势头靠店里自己接' +
      '；添置修缮跟一天营收比约是 ' +
      _ch392bRound1(repCost / Math.max(1, row.dailyRevYuan) * 100) +
      '%。哪头划算，看是宿舍东西坏了挤了、睡不好，还是人住得散、' +
      '补贴更贴身，现金眼下紧不紧。真留住几人仍走人事那条路，这一笔不重复算。';
  }
  steps.push({ key: 'opportunity', label: '六、添置修缮还是加补贴',
    known: repCost != null && row.eligible,
    value: row.perHeadYuan != null && row.eligible
      ? '人均约 ' + _ch392bMoney(row.perHeadYuan) : '暂缺',
    text: oppText });
  steps.push({ key: 'people', label: '七、谁和谁连着', known: true,
    value: row.name,
    text: mgrTxt + '守门店现场，谁住宿舍、排班怎么排、宿舍有事找谁，' +
      '先决定这串接不接得住；住宿舍的员工睡得好不好、离店远不远，' +
      '直接连着上工状态与留不留得住；总部人事行政定宿舍规矩与补贴档位、' +
      '跟房东谈租约对账，算清这截钱花得值不值；房东物业管房子与水电，' +
      '涨租、维修拖着不办，住的人先受影响。' +
      '宿舍先动的是睡觉，跟着动的是上工与留人，' +
      '再往后才是排班、招呼客人、门店营收与集团现金；' +
      '拖着不理，人睡不好走了，补人招人的钱花得更多。' });
  return steps;
}
function _ch392bEntryView(e, rowById, today) {
  var row = rowById[e.storeId] || null;
  var dueDay = e.day + _ch392bParams.windowDays;
  var cmp = function (label, before, now) {
    if (before == null && now == null) return '';
    return label + '办时' + (before == null ? '暂缺' : before) +
      '、眼下' + (now == null ? '暂缺' : now);
  };
  var parts = [
    cmp('宿舍样子', _ch392bPhaseNames[e.phaseBefore],
      row ? row.phaseName : null),
    cmp('人均宿舍钱', _ch392bMoney(e.perHeadYuanBefore),
      row && row.perHeadYuan != null && row.eligible
        ? _ch392bMoney(row.perHeadYuan) : null),
    cmp('本月宿舍', _ch392bMoney(e.dormYuanBefore),
      row && row.dormYuan != null ? _ch392bMoney(row.dormYuan) : null),
    cmp('店员', e.staffBefore + ' 人',
      row && row.staff != null ? row.staff + ' 人' : null),
    cmp('日营收', _ch392bMoney(e.dailyRevBefore),
      row && row.dailyRevYuan != null
        ? _ch392bMoney(row.dailyRevYuan) : null),
  ].filter(Boolean);
  var text = _ch392bDate(e.day) + '给' + e.storeName + '办了' + e.kindName +
    '（单号 ' + e.docNo + '），花了' +
    _ch392bMoney(e.totalYuan) + '；' + parts.join('；') +
    (!row ? '。这家店眼下不在门店名单上，变化先对照不了。'
      : today >= dueDay
        ? '。已经满一个月，变化只对照，不都算到这一笔头上。'
        : '。还没满一个月，' + _ch392bDate(dueDay) + '再回看，变化只对照。');
  return {
    docNo: e.docNo, kind: e.kind, kindName: e.kindName,
    storeId: e.storeId, storeName: e.storeName,
    phaseBefore: e.phaseBefore, phaseNow: row ? row.phase : null,
    staffBefore: e.staffBefore, staffNow: row ? row.staff : null,
    dormYuanBefore: e.dormYuanBefore,
    dormYuanNow: row ? row.dormYuan : null,
    perHeadYuanBefore: e.perHeadYuanBefore,
    perHeadYuanNow: row && row.eligible ? row.perHeadYuan : null,
    laborYuanBefore: e.laborYuanBefore,
    dailyRevBefore: e.dailyRevBefore,
    dailyRevNow: row ? row.dailyRevYuan : null,
    totalYuan: e.totalYuan, day: e.day, dateTxt: _ch392bDate(e.day),
    dueTxt: _ch392bDate(dueDay), due: today >= dueDay,
    text: text,
  };
}
function _ch392bReview(st, rowById, today) {
  var P = _ch392bParams;
  var history = st ? st.entries.map(function (e) {
    return _ch392bEntryView(e, rowById, today);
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
      _ch392bMoney(recent.totalYuan) + '；再往前一个月办过' +
      earlier.count + '回，共花' + _ch392bMoney(earlier.totalYuan) +
      '。每回办时人均宿舍钱多少、本月宿舍花了多少、店员多少人，' +
      '眼下各是多少，都在下面对照。'
    : '近一个月还没亲手给哪家店办宿舍添置修缮或住宿补贴加一档' +
      (earlier.count
        ? '；再往前一个月办过' + earlier.count + '回，共花' +
          _ch392bMoney(earlier.totalYuan) + '。'
        : '；哪家店宿舍吃紧，就亲手办一回，一个月后回看。');
  return { recent: recent, earlier: earlier, text: text, history: history };
}

/* ---------- 只读现状 ---------- */
function chain392bView(selId) {
  var P = _ch392bParams;
  var today = _ch392bDay();
  var cash = _ch392bCash();
  var st = _ch392bPeek();
  var book = _ch392bBook(today, st);
  var rowById = Object.create(null);
  book.rows.forEach(function (r) { rowById[r.id] = r; });
  var group = {
    cashYuan: cash,
    storeKnown: book.known,
    storeCount: book.storeCount, openCount: book.openCount,
    heavyCount: book.heavyCount, housedCount: book.housedCount,
    dormTotal: book.dormTotal, staffTotal: book.staffTotal,
    journalKnown: !!book.jb,
    companyProfit: _ch392bCompanyProfit(),
  };
  var want = selId != null && selId !== '' ? String(selId) : _ch392bSelId;
  var sel = want ? rowById[want] || null : null;
  if (!sel && want) {
    book.rows.forEach(function (r) { if (!sel && r.name === want) sel = r; });
  }
  if (!sel) sel = book.rows[0] || null;
  var missing = [];
  if (!book.storeCount) {
    missing.push('门店名单暂缺，哪家店宿舍吃紧先看不了，不编宿舍钱。');
  } else if (!book.heavyCount && !book.housedCount) {
    missing.push('眼下没有记着宿舍花费的店，这串先摆没记宿舍花费的店，不编宿舍钱。');
  }
  if (cash == null) {
    missing.push('公司现金的账还没对上，干预要花多少、够不够付先看不了。');
  }
  if (sel && sel.missing.length) {
    missing.push(sel.name + '的' + sel.missing.join('、') +
      '暂缺，读到多少摆多少，不拿估算数充数。');
  }
  var review = _ch392bReview(st, rowById, today);
  var text;
  if (!book.rows.length) {
    text = '门店名单还没对上，员工宿舍这串先看不了，不编人数、不编宿舍钱。';
  } else {
    text = '门店名单上 ' + book.storeCount + ' 家店，宿舍吃紧的 ' +
      book.heavyCount + ' 家、宿舍在住的 ' + book.housedCount + ' 家' +
      (book.dormTotal != null
        ? '，这几家本月宿舍一共 ' + _ch392bMoney(book.dormTotal) +
          '、店员一共 ' + book.staffTotal + ' 人' : '') +
      '。眼下看的是' + sel.name + '（' + sel.phaseName + '）' +
      (sel.eligible
        ? '，店员 ' + sel.staff + ' 人、本月宿舍 ' +
          _ch392bMoney(sel.dormYuan) + '、人均约 ' +
          _ch392bMoney(sel.perHeadYuan)
        : '') +
      '。' + (cash == null ? '' : '公司现金眼下 ' + _ch392bMoney(cash) + '。');
  }
  return {
    known: book.rows.length > 0, day: today, dateTxt: _ch392bDate(today),
    cashYuan: cash, group: group,
    rows: book.rows.slice(0, P.topRows), allRows: book.rows,
    selId: sel ? sel.id : '', sel: sel,
    chain: sel ? _ch392bChain(sel, group) : [],
    steps: sel ? {
      repair: _ch392bStep(sel, 'repair', today, cash),
      subsidy: _ch392bStep(sel, 'subsidy', today, cash),
    } : null,
    history: review.history, review: review,
    missing: missing, text: text,
  };
}
function _ch392bGate(fee, opts, what) {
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
      _ch392bMoney(fee) + '，没确认之前一分钱不动。',
  };
}
function _ch392bGateRollback(opts) {
  try {
    if (typeof governanceMajorGateRollback === 'function') {
      governanceMajorGateRollback(opts);
    }
  } catch (e) {}
}
function _ch392bGateCommit(opts) {
  try {
    if (typeof governanceMajorGateCommit === 'function') {
      governanceMajorGateCommit(opts);
    }
  } catch (e) {}
}
/* 公司现金一处出钱：宿舍添置修缮与住宿补贴加一档的办
 * 事费只从这里走，misc 科目、挂这家店编号。付不出去
 * 整笔不动。 */
function _ch392bPayCompany(total, why, storeId) {
  try {
    return !!(typeof GAME !== 'undefined' && GAME.mut && GAME.mut.money &&
      typeof GAME.mut.money.spend === 'function' &&
      GAME.mut.money.spend(total, why,
        { acct: 'misc', bizRef: { type: 'chain392b', id: storeId },
          memo: why }));
  } catch (e) { return false; }
}
/* 付了钱记录却没留住时的退回：照原金额退回公司现金、
 * 摘要写清退回与单号，不冒充干预凭证；退不回去就明
 * 说，不装没事。 */
function _ch392bRefundCompany(total, docNo, bizId) {
  try {
    var why = '办事费退回（单号 ' + docNo + '）';
    return !!(typeof GAME !== 'undefined' && GAME.mut && GAME.mut.money &&
      typeof GAME.mut.money.earn === 'function' &&
      GAME.mut.money.earn(total, why,
        { acct: 'misc', bizRef: { type: 'chain392b', id: bizId },
          memo: why }));
  } catch (e) { return false; }
}
/* 付钱后验记录存活：照白名单再收一遍后这张单还在，
 * 才算真办成；不在就是快照越界被清洗丢掉，须退钱。 */
function _ch392bRecordAlive(docNo) {
  var st = _ch392bPeek();
  return !!(st && Array.isArray(st.entries) &&
    st.entries.some(function (e) { return e.docNo === docNo; }));
}

/* ---------- 亲手干预：宿舍添置修缮 / 住宿补贴加一档（两步确认） ---------- */
function chain392bHelp(storeId, kindName, confirmed, opts) {
  opts = (opts && typeof opts === 'object' && !Array.isArray(opts)) ? opts : {};
  var kind = _ch392bKindId(kindName);
  if (!kind) {
    return _ch392bReject('kind',
      '没认出办哪一件，先选宿舍添置修缮还是住宿补贴加一档再办，钱一分没动。');
  }
  var view0 = chain392bView(storeId);
  var row0 = view0.sel;
  if (!row0 || (String(row0.id) !== String(storeId) &&
      row0.name !== String(storeId))) {
    return _ch392bReject('store',
      '门店名单上没认出这家店，先选一家再办，钱一分没动。');
  }
  var today = _ch392bDay();
  var view = view0;
  var row = row0;
  var step = view.steps ? view.steps[kind] : null;
  if (!step || !step.can) {
    return _ch392bReject('help',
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
    _ch392bConfirm = confirmKey421;
    _ch392bSelId = row.id;
    return _ch392bReject('confirm',
      '真要给' + row.name + '办' + step.kindName + '吗？店员 ' +
      row.staff + ' 人、本月宿舍 ' + _ch392bMoney(row.dormYuan) +
      '、人均约 ' + _ch392bMoney(row.perHeadYuan) +
      '，日营收约 ' + _ch392bMoney(row.dailyRevYuan) +
      '。' + (kind === 'repair'
        ? '床铺柜子添一轮、热水器门锁该修的修，办事底钱 '
        : '这一轮给住宿舍的员工补贴往上加一档，办事底钱 ') +
      _ch392bMoney(step.baseYuan) + '、跑动花费 ' +
      _ch392bMoney(step.subYuan) + '，一共 ' +
      _ch392bMoney(step.totalYuan) +
      '，钱从公司现金出。这一笔只记你亲手办过这件事和当时宿舍花费，' +
      '不改总账流水、不改店员人数、不替总部人事行政续签宿舍租约，真留住几人仍走人事那条路，' +
      '同一笔钱不算两遍。一个月后回看当时与眼下对照。' +
      '想好了再确认，什么都还没变。',
      { needConfirm: true, storeId: row.id, kind: kind,
        phase: row.phase, staff: row.staff,
        dormYuan: row.dormYuan, perHeadYuan: row.perHeadYuan,
        dailyRevYuan: row.dailyRevYuan,
        totalYuan: step.totalYuan });
  }
  var askedKey = kind + ':' + row.id + ':';
  if (_ch392bConfirm.indexOf(askedKey) === 0 &&
      _ch392bConfirm !== confirmKey421) {
    var askedYuan = +String(_ch392bConfirm).split(':')[2];
    _ch392bConfirm = confirmKey421;
    _ch392bSelId = row.id;
    return _ch392bReject('confirm',
      '这一回和刚才问你时对不上了：刚才一共 ' +
      _ch392bMoney(askedYuan) + '，眼下一共 ' +
      _ch392bMoney(step.totalYuan) +
      '，钱一分没动。照眼下再确认一遍，确认了才办。',
      { needConfirm: true, storeId: row.id, kind: kind,
        askedYuan: askedYuan, totalYuan: step.totalYuan });
  }
  var gateOpts = {
    confirm: true, founderConfirmed: opts.founderConfirmed === true,
  };
  var gate = _ch392bGate(step.totalYuan, gateOpts, '这一回干预');
  if (gate) { _ch392bMsg = gate.msg; return gate; }
  var hadKey = _ch392bHasState();
  var st = _ch392bEnsure();
  var undoKey = function () {
    if (!hadKey) {
      try { delete GAME.state.cross.chain392b; } catch (e) {}
    }
  };
  if (!st) {
    _ch392bGateRollback(gateOpts);
    return _ch392bReject('state', '眼下记不下这一笔，过会儿再试，钱一分没动。');
  }
  var fresh = chain392bView(row.id);
  var freshRow = fresh.sel;
  var freshStep = fresh.steps ? fresh.steps[kind] : null;
  if (!freshRow || String(freshRow.id) !== String(row.id) ||
      !freshStep || !freshStep.can ||
      JSON.stringify(freshRow) !== JSON.stringify(row) ||
      fresh.cashYuan !== view.cashYuan ||
      freshRow.phase !== row.phase ||
      freshRow.staff !== row.staff ||
      freshRow.dormYuan !== row.dormYuan ||
      freshRow.dormCount !== row.dormCount ||
      freshRow.perHeadYuan !== row.perHeadYuan ||
      freshRow.laborYuan !== row.laborYuan ||
      freshRow.dailyRevYuan !== row.dailyRevYuan ||
      freshStep.totalYuan !== step.totalYuan) {
    undoKey();
    _ch392bGateRollback(gateOpts);
    return _ch392bReject('help',
      row.name + '眼下的账和刚才对不上，先不办，钱一分没动。',
      { storeId: row.id, kind: kind });
  }
  row = freshRow;
  step = freshStep;
  st = _ch392bPeek() || st;
  var seq = _ch392bNextSeq(st);
  var docNo = _ch392bDocPrefix[kind] + '-' + _ch392bYmd(today) + '-' +
    String(seq).padStart(3, '0');
  var basis = row.name + '店员 ' + row.staff + ' 人、本月宿舍 ' +
    _ch392bMoney(row.dormYuan) + '、人均约 ' +
    _ch392bMoney(row.perHeadYuan) +
    '，日营收约 ' + _ch392bMoney(row.dailyRevYuan) +
    '；亲手办' + step.kindName + '，底钱 ' +
    _ch392bMoney(step.baseYuan) + '、跑动花费 ' +
    _ch392bMoney(step.subYuan) +
    '，钱从公司现金出，不改总账流水与店员人数，真留住几人仍走人事那条路。';
  var why = step.kindName + ' ' + row.name +
    ' 人均' + row.perHeadYuan + '元 本月宿舍' + row.dormYuan + '元' +
    '（单号 ' + docNo + '）';
  if (!_ch392bPayCompany(step.totalYuan, why, row.rawId)) {
    undoKey();
    _ch392bGateRollback(gateOpts);
    return _ch392bReject('settle',
      '这一回的钱没能付出去，干预没办成，钱一分没动，稍后再试。',
      { storeId: row.id, kind: kind });
  }
  st.seq = Math.max(Math.min(st.seq || 0, 999999999), seq);
  st.entries.unshift({
    id: 'chain392b-' + seq, docNo: docNo, kind: kind,
    kindName: step.kindName,
    storeId: row.id, storeName: row.name,
    phaseBefore: row.phase,
    staffBefore: row.staff, dormYuanBefore: row.dormYuan,
    dormCountBefore: row.dormCount, perHeadYuanBefore: row.perHeadYuan,
    laborYuanBefore: row.laborYuan != null && row.laborYuan <= 100000000
      ? row.laborYuan : null,
    dailyRevBefore: row.dailyRevYuan,
    storeRatingBefore: row.storeRating, healthBefore: row.health,
    basisYuan: row.dailyRevYuan,
    baseYuan: step.baseYuan, subYuan: step.subYuan,
    totalYuan: step.totalYuan,
    day: today, basis: basis, seqNo: seq, verified: true,
  });
  _ch392bPeek();
  if (!_ch392bRecordAlive(docNo)) {
    var refunded = _ch392bRefundCompany(step.totalYuan, docNo, row.rawId);
    _ch392bGateRollback(gateOpts);
    undoKey();
    _ch392bConfirm = '';
    return _ch392bReject('settle',
      refunded
        ? '这一回的账没能记稳，办事费已退回公司现金，先不办，稍后再试。'
        : '这一回的账没能记稳，办事费退回也失败了，先别重复办，核对公司现金流水（单号 ' + docNo + '）再说。',
      { storeId: row.id, kind: kind });
  }
  _ch392bGateCommit(gateOpts);
  _ch392bConfirm = '';
  _ch392bSelId = row.id;
  try {
    if (typeof feedAdd === 'function') {
      feedAdd('人事行政中心', '员工宿舍',
        '亲手给' + row.name + '办了' + step.kindName + '，花了 ' +
        _ch392bMoney(step.totalYuan) + '（单号 ' + docNo +
        '）；当时店员 ' + row.staff + ' 人、本月宿舍 ' +
        _ch392bMoney(row.dormYuan) + '，一个月后回看对照。',
        '经营');
    }
  } catch (e) {}
  _ch392bMsg = '✓ ' + _ch392bDate(today) + '，给' + row.name +
    '办了' + step.kindName + '（单号 ' + docNo + '），花了 ' +
    _ch392bMoney(step.totalYuan) + '（底钱 ' +
    _ch392bMoney(step.baseYuan) + '、跑动花费 ' +
    _ch392bMoney(step.subYuan) + '）；当时店员 ' + row.staff +
    ' 人、本月宿舍 ' + _ch392bMoney(row.dormYuan) + '，' +
    _ch392bDate(today + _ch392bParams.coolDays) +
    '回看当时与眼下对照。同一家店隔三十天再办下一回。';
  return {
    ok: true, docNo: docNo, kind: kind, kindName: step.kindName,
    storeId: row.id, storeName: row.name,
    phaseBefore: row.phase, staffBefore: row.staff,
    dormYuanBefore: row.dormYuan, perHeadYuanBefore: row.perHeadYuan,
    dailyRevBefore: row.dailyRevYuan,
    baseYuan: step.baseYuan, subYuan: step.subYuan,
    totalYuan: step.totalYuan,
    dateTxt: _ch392bDate(today), basis: basis, msg: _ch392bMsg,
  };
}
function chain392bAct(act, arg, confirmed) {
  var kind = _ch392bKindId(act);
  if (kind) {
    var storeId = arg && typeof arg === 'object' ? arg.storeId : arg;
    return chain392bHelp(storeId, kind, confirmed === true,
      { founderConfirmed: confirmed === true });
  }
  return { ok: false, reason: 'act', msg: '这件事先不做，员工宿舍这串慢慢看。' };
}

/* ---------- 卡片：员工宿舍怎么传到账上（只看不落键） ---------- */
function _ch392bBtnStyle(disabled, active) {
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
function _ch392bHeadStyle() {
  return 'margin-top:10px;font-weight:700;color:#E8C87E;overflow-wrap:anywhere';
}
function _ch392bSubStyle() {
  return 'opacity:.82;font-size:12px;color:#D8E2DC;overflow-wrap:anywhere';
}
function _ch392bRowHtml(label, amountTxt, note) {
  return '<div style="box-sizing:border-box;display:flex;flex-wrap:wrap;' +
    'justify-content:space-between;gap:4px 12px;min-width:0;' +
    'padding:4px 0;border-top:1px solid rgba(216,178,106,.28)">' +
    '<span style="flex:1 1 160px;min-width:0;overflow-wrap:anywhere">' +
    _ch392bEsc(label) +
    (note ? ' <span style="' + _ch392bSubStyle() + '">' +
      _ch392bEsc(note) + '</span>' : '') +
    '</span><span style="flex:0 1 auto;min-width:0;text-align:right;' +
    'font-weight:700;overflow-wrap:anywhere;color:#E8C87E">' +
    _ch392bEsc(amountTxt) + '</span></div>';
}
function chain392bCardHTML() {
  var view = chain392bView();
  var html = '<div class="chain392b-card" style="' +
    'box-sizing:border-box;min-width:0;overflow-wrap:anywhere;' +
    'background:linear-gradient(165deg,rgba(20,36,44,.92),' +
    'rgba(24,42,50,.88) 58%,rgba(18,32,40,.92));' +
    'backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);' +
    'border:1px solid rgba(216,178,106,.45);' +
    'border-left:4px solid #C99A3C;border-radius:16px;' +
    'padding:12px;color:#F3EAD8">';
  html += '<div style="' + _ch392bSubStyle() + '">' +
    '总部人事行政把员工宿舍这串摆开看：宿舍住多少人花多少、' +
    '睡不好怎么传到上工、宿舍钱跟工资比占多少、房租水电从哪出、' +
    '传到门店与公司账上多少；' +
    '哪家店宿舍吃紧，就亲手办宿舍添置修缮、或住宿补贴加一档。' +
    '</div>';
  if (_ch392bMsg) {
    html += '<div role="status" style="margin:6px 0;overflow-wrap:anywhere">' +
      _ch392bEsc(_ch392bMsg) + '</div>';
  }
  html += '<div style="margin:6px 0;overflow-wrap:anywhere">' +
    _ch392bEsc(view.text) + '</div>';
  html += '<div style="' + _ch392bHeadStyle() + '">▲ 哪家店宿舍吃紧</div>';
  if (!view.rows.length) {
    html += '<div style="' + _ch392bSubStyle() + ';padding:2px 0">' +
      '门店名单暂缺，排行先空着，不编哪家宿舍吃紧。' + '</div>';
  }
  var rowsShown = (_ch392bShowAll && view.allRows) ? view.allRows : view.rows;
  if (view.allRows && view.allRows.length > view.rows.length) {
    html += '<div style="' + _ch392bSubStyle() + ';padding:2px 0">' +
      (_ch392bShowAll
        ? '门店名单上一共 ' + view.allRows.length + ' 家店，全摆出来了。'
        : '先摆最要紧的 ' + view.rows.length + ' 家店，还有 ' +
          (view.allRows.length - view.rows.length) +
          ' 家店没摆出来。') + '</div>';
    html += '<button type="button" data-ch392b-act="more" style="' +
      _ch392bBtnStyle(false, _ch392bShowAll) + '">' +
      (_ch392bShowAll ? '收起，只看最要紧的 ' + view.rows.length + ' 家店'
        : '展开全部 ' + view.allRows.length + ' 家店，挨个都能选') +
      '</button>';
  }
  rowsShown.forEach(function (r) {
    var active = r.id === view.selId;
    html += '<div style="box-sizing:border-box;min-width:0;padding:5px 0;' +
      'border-top:1px solid rgba(216,178,106,.28)">';
    html += _ch392bRowHtml(
      (r.eligible ? '▲ ' : '● ') + r.name,
      r.phaseName + (r.eligible && r.perHeadYuan != null
        ? ' · 人均约 ' + _ch392bMoney(r.perHeadYuan) : ''),
      [[[r.city, r.zone].filter(Boolean).join(' · '),
        r.mgr ? '店长' + r.mgr : '',
        r.staff ? '店员 ' + r.staff + ' 人' : '',
        r.dormYuan != null && r.eligible
          ? '本月宿舍 ' + _ch392bMoney(r.dormYuan) : '']
        .filter(Boolean).join('，'),
       r.lastDay ? '上回' + r.lastTxt + '办过' +
         (r.nextTxt ? '，' + r.nextTxt + '之后再办' : '') : '',
      ].filter(Boolean).join('；'));
    html += '<button type="button" data-ch392b-act="sel|' +
      _ch392bEsc(encodeURIComponent(r.id)) +
      '" aria-pressed="' + (active ? 'true' : 'false') + '" style="' +
      _ch392bBtnStyle(false, active) + '">' +
      (active ? '● 正在看这家' : '◆ 看这家') + ' · ' +
      _ch392bEsc(r.name) + '</button>';
    html += '</div>';
  });
  if (view.sel) {
    html += '<div style="' + _ch392bHeadStyle() + '">☰ ' +
      _ch392bEsc(view.sel.name) + '这一串</div>';
    view.chain.forEach(function (s) {
      html += _ch392bRowHtml(s.label, s.value, '');
      html += '<div style="' + _ch392bSubStyle() + ';padding:2px 0">' +
        _ch392bEsc(s.text) + '</div>';
    });
  }
  view.missing.forEach(function (m) {
    html += '<div style="' + _ch392bSubStyle() + ';padding:2px 0">' +
      _ch392bEsc(m) + '</div>';
  });
  if (view.sel && view.steps) {
    var sel = view.sel;
    html += '<div style="' + _ch392bHeadStyle() + '">¥ 亲手干预 · ' +
      _ch392bEsc(sel.name) + '</div>';
    html += '<div style="margin:4px 0;overflow-wrap:anywhere">' +
      '钱从公司现金出、记在这家店名下；这一笔只记干预本身与当时宿舍花费，' +
      '不改总账流水与店员人数，不替总部人事行政续签宿舍租约，一个月后回看当时与眼下对照。' +
      '</div>';
    _ch392bKinds.forEach(function (kind) {
      var step = view.steps[kind];
      var confirming = _ch392bConfirm.indexOf(kind + ':' + sel.id + ':') === 0;
      html += '<div style="display:flex;flex-wrap:wrap;min-width:0">';
      if (confirming) {
        html += '<span style="flex:1 1 220px;min-width:0;margin:4px 0;' +
          'overflow-wrap:anywhere">真要给' + _ch392bEsc(sel.name) +
          '办' + step.kindName + '吗？一共 ' + _ch392bMoney(step.totalYuan) +
          '，钱从公司现金出。</span>';
        html += '<button type="button" data-ch392b-act="yes|' + kind + '|' +
          _ch392bEsc(encodeURIComponent(sel.id)) + '" style="' +
          _ch392bBtnStyle(false, true) + '">¥ 就这样办</button>';
        html += '<button type="button" data-ch392b-act="no" style="' +
          _ch392bBtnStyle(false, false) + '">✦ 再想想</button>';
      } else {
        html += '<button type="button" data-ch392b-act="ask|' + kind + '|' +
          _ch392bEsc(encodeURIComponent(sel.id)) + '"' +
          (step.can ? '' : ' disabled') + ' style="' +
          _ch392bBtnStyle(!step.can, false) + '">¥ ' + step.kindName +
          ' · ' + _ch392bMoney(step.totalYuan) + '</button>';
      }
      html += '</div>';
      html += '<div style="' + _ch392bSubStyle() + ';padding:2px 0">' +
        step.kindName + '，底钱 ' +
        _ch392bMoney(step.baseYuan) + '、跑动花费 ' +
        _ch392bMoney(step.subYuan) + '；' +
        _ch392bEsc(step.why) + '。</div>';
    });
  }
  html += '<div style="' + _ch392bHeadStyle() + '">☰ 一个月回看</div>';
  html += '<div style="margin:4px 0;overflow-wrap:anywhere">' +
    _ch392bEsc(view.review.text) + '</div>';
  if (view.history.length > 6) {
    html += '<div style="' + _ch392bSubStyle() + ';padding:2px 0">' +
      '流水一共 ' + view.history.length + ' 笔，先摆最近 6 笔，还有 ' +
      (view.history.length - 6) + ' 笔更早的没摆出来。</div>';
  }
  view.history.slice(0, 6).forEach(function (e) {
    html += '<div style="' + _ch392bSubStyle() + ';padding:2px 0">' +
      _ch392bEsc(e.text) + '</div>';
  });
  html += '</div>';
  return html;
}
function chain392bBind(root, rerender) {
  if (!root || !root.querySelectorAll) return;
  var done = function (m) {
    _ch392bMsg = m || '';
    if (typeof rerender === 'function') rerender();
    else if (root) { root.innerHTML = chain392bCardHTML(); chain392bBind(root); }
  };
  root.querySelectorAll('[data-ch392b-act]').forEach(function (b) {
    if (b._ch392bBound) return; /* 同一按钮绑两次会点一次办两遍 */
    b._ch392bBound = true;
    b.addEventListener('click', function () {
      var act = String(b.getAttribute('data-ch392b-act') || '');
      var parts = act.split('|');
      var r = null;
      var decode = function (v) {
        try { return decodeURIComponent(v || ''); } catch (e) { return v || ''; }
      };
      if (act === 'more') {
        _ch392bShowAll = !_ch392bShowAll;
        done('');
        return;
      } else if (parts[0] === 'sel') {
        _ch392bSelId = decode(parts[1]);
        _ch392bConfirm = '';
        done('');
        return;
      } else if (parts[0] === 'ask') {
        r = chain392bHelp(decode(parts[2]), parts[1]);
        if (!r || !r.needConfirm) _ch392bConfirm = '';
      } else if (parts[0] === 'yes') {
        r = chain392bHelp(decode(parts[2]), parts[1], true,
          { founderConfirmed: true });
        if (!r || !r.needConfirm) _ch392bConfirm = '';
      } else if (act === 'no') {
        _ch392bConfirm = '';
        done('先不办，钱还留在公司现金里，这家店宿舍照原样住。');
        return;
      }
      done(r && r.msg);
    });
  });
}
/* 总部总览挂载：整张卡摆到眼前，办完事重画。 */
function chain392bMount(el, rerender) {
  if (!el || typeof document === 'undefined' || !document.createElement) return false;
  var card = document.createElement('div');
  card.className = 'miniCard glass';
  card.style.marginBottom = '12px';
  card.innerHTML = '<h4>员工宿舍怎么传到账上</h4><div id="chain392bCardBox"></div>';
  el.appendChild(card);
  var box = card.querySelector ? card.querySelector('#chain392bCardBox') : null;
  if (!box) return false;
  var draw = function () {
    box.innerHTML = chain392bCardHTML();
    chain392bBind(box, typeof rerender === 'function' ? rerender : draw);
  };
  draw();
  return true;
}
/* ================= 员工宿舍怎么传到账上结束 v3.92 ================= */
