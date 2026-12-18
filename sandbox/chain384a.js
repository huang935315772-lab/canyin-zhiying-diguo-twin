/* ================= 人走了怎么传到账上（sandbox/chain384a.js）v3.84 =================
 * 跨系统完整链新一条：把一家店员工想走这件事，从满意
 * 度多少、月流失率约多少一路摆到账上——一个月约走几
 * 人、补一个人招聘加培训约花多少，排班缺几个口、出餐
 * 要等几分钟、差评占多少，这家店一天营收与昨日净利多
 * 少、公司本月利润与现金多少，留人谈话与加急补招两头
 * 机会成本摆清，店长、员工、总部人事、客人四方谁连着
 * 谁，一张卡看清；老板亲手选一件办，钱真从公司现金
 * 出、留单号凭证；一个月后回看当时与眼下对照。
 *   ① 链条只读现账守卫：门店名单只窥视门店原格（店
 *      名、业态、店长、编制、座位、店况、评分、今日
 *      营收、昨日营收单量净利），员工满意度与在岗人
 *      数只窥视在岗名单原格（店长满意度先看巡店记录
 *      原格、再看在岗名单里的店长），排班缺口只窥视
 *      招聘记账原格的缺口与编制；绝不调会补种子、会
 *      清洗、会补人的入口，不替别家的账落键。没逐个
 *      登记满意度的店明说满意度暂缺，不拿全公司平均
 *      冒充这家店的读数。出餐等待与差评占比守卫读厨
 *      房、评价两张卡现成的账，今日营收没记上照昨日
 *      营收摆给它们看并明说照昨日估，两样都暂缺就不
 *      摆；公司本月利润守卫读成本那张卡。月流失率是
 *      照满意度折算的估算（满意度七十五以上约百分之
 *      二、每低一分多约四分之一个百分点、封顶百分之
 *      十二），补人成本照招聘发布费加培训费（约月薪
 *      一半）估每人约三千六，卡上明说估算、不另扣现
 *      金——真走几人、真花多少由人事与招聘那两本账
 *      自己记。满意度跌破六十五招呼客人慢半拍折客，
 *      与员工服务那本账同一把尺，只折算摆数。哪一环
 *      读不到明说暂缺。
 *   ② 亲手干预两件，选一件办：留人谈话（店长陪总部
 *      人事逐个和想走的人谈，排班、负荷、待遇能理的
 *      当场理顺，办事底钱加照这家店日营收算的跑动花
 *      费，封顶），或加急补招（总部人事加急发布、面
 *      试与培训排期往前提，店长腾出带教的人手，底钱
 *      加照日营收算的花费，封顶）。先问一句、确认了
 *      才真办。钱只从公司现金一处出（misc 科目、挂这
 *      家店号），单号凭证留一笔。这一笔只记干预本身
 *      与办时快照：当时满意度、想走人数、排班缺口、
 *      在岗人数、日营收、出餐等待、差评占比、评分，
 *      往后回看与眼下对照。不改满意度、不改在岗人数
 *      与缺口（真留人、真招人仍走人事与招聘那条路）、
 *      不改营收与评分，同一笔钱不在两处算；不保证人
 *      往后不走，没被选中的店一分一毫不动。人心稳、
 *      排班不缺口（满意度六十八以上、没人跌破五十、
 *      没有缺口）不花这笔钱，日常带队伍就够。
 *   ③ 防重复花钱：同一家店隔三十天再办下一回（两件
 *      合算冷却）。满意度与缺口都暂缺或人心稳不缺
 *      人、这家店没在营业、日营收暂缺、现金不够，整
 *      笔不动并明说为什么。大额另过既有重大事项核
 *      对，没确认之前一分钱不动。
 *   ④ 一个月回看只读现账：每笔记录办时各环读数对眼
 *      下同一家店各环读数，满没满一个月、哪天回看摆
 *      明；近一个月与再往前一个月办过几回、共花多少
 *      对照。只看变化、不把变化都算到这一笔头上。不
 *      另记一份账。
 * 状态挂 GAME.state.cross.chain384a（随全量克隆进存
 * 档，格式仍为 1），懒种子：只看卡、看链条、选店都
 * 不落键，第一次真确认干预才落键；旧档没有这一格照
 * 常打开，开局零变化。读档清洗只认白名单字段：记录
 * 须种类对、店号样子对、办时确有走人风险（满意度六
 * 十八以下或有人跌破五十或排班有缺口）、日营收为
 * 正、办事花费照规矩重算对平、单号样子对且单号里的
 * 日子与记录日子对得上、日子不在往后，重复单号只留
 * 一笔；先按日子新旧排好再留最近六十笔，公司流水里
 * 对得上凭证的先留，假记录挤不掉真记录；同一家店挨
 * 得比三十天还近的后到记录不留；每家上回日子与次数
 * 一律由留下的记录现算，单独塞进来的假日子不算数、
 * 堵不了真干预。文案只写游戏世界里的事，日期一律年
 * 月日，按钮不小于 44px、带字带形，深玻璃面板浮在
 * 城市之上；行与按钮都能折行、不写死不换行，窄处也
 * 不重叠不裁切。
 * 集成（集成组）：
 *   - 拼版清单加本文件一块，并同步 twin 仓库 sandbox/
 *     镜像再拼版；排在 chain383b.js 之后（门店名单、
 *     在岗名单、招聘记账、厨房与评价两张卡都守卫读
 *     取，未拼入也不报错：读不到明说暂缺，干预会被
 *     婉拒、零副作用）。区块头尾标记见文件首尾两行；
 *     加块时同步把前一区块的 end 改成本文件区块头，
 *     本文件区块 end 写后一区块头；
 *   - 挂载：总部总览加独立容器 chain384aBox，再
 *     chain384aMount(容器) 一行（第二个参数可给整页
 *     重画回调，不给则卡内自重画）；或
 *     chain384aCardHTML() 摆卡 + chain384aBind(root,
 *     rerender) 绑按钮；
 *   - 读档后调 chain384aRestore(存档里的
 *     cross.chain384a，旧档传 undefined 清残留），与
 *     chain383aRestore 同处调用，save.js 照同法加一
 *     行 chain384a（函数不在场时走 _saveForceSubkey
 *     兜底）。只读看现状调 chain384aView()（可传店 id
 *     选一家）。动作入口：chain384aHelp(店id,
 *     'retain'|'rush') 先问一句、chain384aHelp(店id,
 *     种类, true) 确认真办，或统一走
 *     chain384aAct('retain'|'rush', 店id, confirmed)。
 * 函数名查重：chain384a / _ch384a 前缀在 sandbox 内无
 * 重名（2026-12-17 grep 核过，node_modules 除外）。 */
var _ch384aParams = {
  coolDays: 30,           /* 同一家店隔这么久再办下一回 */
  windowDays: 30,         /* 回看对照：近一个月对再往前一个月 */
  entryCap: 60,           /* 干预记录留最近这么多笔 */
  satLine: 68,            /* 满意度到这条线以上且不缺人，不花这笔钱 */
  quitWarnLine: 50,       /* 满意度跌破这条线算想走（与员工服务同规矩） */
  calmLo: 65,             /* 跌破这条线招呼客人慢半拍（同规矩） */
  satSlope: 0.0025,       /* 满意度每低一分来客少约千分之二点五 */
  satFloor: 0.955,        /* 折客至多四个半百分点 */
  turnoverBase: 2,        /* 满意度七十五以上月流失率约百分之二（估算） */
  turnoverSlope: 0.25,    /* 满意度每低一分月流失率多约四分之一个百分点 */
  turnoverCap: 12,        /* 月流失率估算封顶 */
  replaceYuan: 3600,      /* 补一个人招聘加培训约花这么多（估算） */
  retain: { baseYuan: 1500, revPct: 0.08, capYuan: 8000 },
  rush: { baseYuan: 2600, revPct: 0.12, capYuan: 12000 },
  topRows: 8,             /* 卡上摆人心最不稳的这么多家 */
};
var _ch384aKinds = ['retain', 'rush'];
var _ch384aKindNames = { retain: '留人谈话', rush: '加急补招' };
var _ch384aSelId = '';    /* 卡上点选的门店，只存页面变量 */
var _ch384aMsg = '';
var _ch384aConfirm = '';  /* 先问一句时记下种类与门店，只记在眼前 */
var _ch384aShowAll = false; /* 排行展开全部家店，只存页面变量 */

/* ---------- 小工具 ---------- */
function _ch384aEsc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
  });
}
function _ch384aNum(v, lo, hi, dft) {
  var n = +v;
  if (!isFinite(n)) return dft;
  return Math.max(lo, Math.min(hi, n));
}
function _ch384aRound1(n) { return Math.round((+n || 0) * 10) / 10; }
function _ch384aDay() {
  try {
    var d = +GAME.state.time.day;
    if (isFinite(d) && d >= 1 && d <= 100000) return Math.floor(d);
  } catch (e) {}
  try { return (typeof gDay !== 'undefined' && isFinite(+gDay)) ? Math.floor(+gDay) : 214; }
  catch (e) { return 214; }
}
/* 日历锚点：第 1 天 = 2026年5月4日（store.js 唯一来源） */
function _ch384aDate(day) {
  try { if (typeof fmtDate === 'function') return fmtDate(day); } catch (e) {}
  var dt = new Date(2026, 4, 4 + (Math.floor(day) - 1));
  return dt.getFullYear() + '年' + (dt.getMonth() + 1) + '月' + dt.getDate() + '日';
}
function _ch384aYmd(day) {
  var dt = new Date(2026, 4, 4 + (Math.floor(day) - 1));
  try { if (typeof gameDate === 'function') dt = gameDate(day); } catch (e) {}
  return dt.getFullYear() + String(dt.getMonth() + 1).padStart(2, '0') +
    String(dt.getDate()).padStart(2, '0');
}
function _ch384aMoney(yuan) {
  var n = Math.round(+yuan || 0);
  return (n < 0 ? '-¥' : '¥') + Math.abs(n).toLocaleString('zh-CN');
}
function _ch384aState() {
  try {
    return (typeof GAME !== 'undefined' && GAME && GAME.state &&
      typeof GAME.state === 'object') ? GAME.state : null;
  } catch (e) { return null; }
}
function _ch384aIsObj(v) { return !!v && typeof v === 'object' && !Array.isArray(v); }
/* 账上读到的数：是有限数才认，读不到返回 null（暂缺，不编） */
function _ch384aReadNum(v, lo, hi) {
  if (typeof v !== 'number' || !isFinite(v)) return null;
  if (v < lo || v > hi) return null;
  return v;
}
function _ch384aCash() {
  var st = _ch384aState();
  var c = st && st.money ? st.money.cash : null;
  return (typeof c === 'number' && isFinite(c)) ? c : null;
}
function _ch384aReject(reason, msg, extra) {
  var r = { ok: false, reason: reason, msg: msg };
  if (extra) Object.keys(extra).forEach(function (k) { r[k] = extra[k]; });
  _ch384aMsg = msg;
  return r;
}
function _ch384aKindId(v) {
  if (_ch384aKinds.indexOf(v) >= 0) return v;
  var hit = null;
  _ch384aKinds.forEach(function (k) {
    if (_ch384aKindNames[k] === v) hit = k;
  });
  return hit;
}
function _ch384aBadId(id) {
  return id == null || String(id) === '' || String(id) === '__proto__' ||
    String(id) === 'constructor' || String(id) === 'prototype';
}
/* 办事花费：底钱加照日营收算的跑动花费，封顶；清洗时
 * 照同一规矩重算对平。 */
function _ch384aCost(kind, dailyRevYuan) {
  var kp = _ch384aParams[kind];
  var rev = Math.max(0, Math.round(+dailyRevYuan || 0));
  var sub = Math.round(rev * kp.revPct / 100) * 100;
  var total = Math.min(kp.capYuan, kp.baseYuan + sub);
  return { baseYuan: kp.baseYuan, subYuan: total - kp.baseYuan,
    totalYuan: total };
}
/* 月流失率估算：照满意度折算，只摆数、不另扣现金，真
 * 走几人由人事那本账自己记。 */
function _ch384aTurnoverPct(avgSat) {
  if (avgSat == null) return null;
  var P = _ch384aParams;
  var pct = P.turnoverBase + Math.max(0, 75 - avgSat) * P.turnoverSlope;
  return _ch384aRound1(Math.min(P.turnoverCap, pct));
}
/* 招呼客人折客：满意度跌破六十五开始折、至多折四个半
 * 百分点，与员工服务那本账同一把尺，只折算摆数。 */
function _ch384aServiceFactor(avgSat) {
  var P = _ch384aParams;
  if (avgSat == null || avgSat >= P.calmLo) return 1;
  return Math.round(Math.max(P.satFloor,
    1 - (P.calmLo - avgSat) * P.satSlope) * 10000) / 10000;
}
function _ch384aRiskWord(avgSat, quitWarn, vacancy) {
  if (avgSat == null && vacancy == null) return '人心暂缺';
  if ((avgSat != null && avgSat < 55) || quitWarn >= 3 || vacancy >= 3) {
    return '人心浮动';
  }
  if ((avgSat != null && avgSat < _ch384aParams.satLine) ||
      quitWarn > 0 || vacancy > 0) return '有人想走';
  return '人心稳';
}
/* 总部人事牵头人：读总部名单里人力资源中心那位，读不
 * 到就只说总部人事，不编人名。 */
function _ch384aHrName() {
  try {
    if (typeof DEPTS !== 'undefined' && Array.isArray(DEPTS)) {
      for (var i = 0; i < DEPTS.length; i++) {
        if (DEPTS[i] && DEPTS[i].id === 'hr' && DEPTS[i].lead) {
          var name = String(DEPTS[i].lead).split('·')[0].trim();
          if (name) return name.slice(0, 24);
        }
      }
    }
  } catch (e) {}
  return '';
}

/* ---------- 状态：懒种子只看不落键、坏档清洗 ---------- */
function _ch384aHasState() {
  try {
    return !!(typeof GAME !== 'undefined' && GAME.state && GAME.state.cross &&
      GAME.state.cross.chain384a &&
      typeof GAME.state.cross.chain384a === 'object' &&
      !Array.isArray(GAME.state.cross.chain384a));
  } catch (e) { return false; }
}
function _ch384aBlank(today) {
  var stores = {};
  try { Object.setPrototypeOf(stores, null); } catch (e) {}
  return { v: 1, seq: 0, engagedDay: today, stores: stores, entries: [], agg: [] };
}
function _ch384aNextSeq(st0) {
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
 * 件、当时满意度、缺口与日营收多少；清洗留记录时这类
 * 先留。 */
function _ch384aJournalVerified() {
  var hits = [];
  var st = _ch384aState();
  var journal = st && st.money ? st.money.journal : null;
  if (!Array.isArray(journal)) return hits;
  journal.forEach(function (e) {
    if (!e || typeof e !== 'object') return;
    var memo = String(e.memo || '');
    var kind = memo.indexOf('留人谈话 ') === 0 ? 'retain'
      : memo.indexOf('加急补招 ') === 0 ? 'rush' : '';
    if (!kind) return;
    var m = /HR-(\d{8})-(\d{3,9})(?!\d)/.exec(memo);
    if (!m) return;
    var hM = / 满意度 ([\d.]+|暂缺) 缺口 (\d+) 日营收 ¥([\d,]+)（单号 /
      .exec(memo);
    var biz = (e.bizRef && typeof e.bizRef === 'object' &&
      !Array.isArray(e.bizRef)) ? e.bizRef : null;
    if (!biz || biz.type !== 'chain384a' || biz.id == null) return;
    hits.push({
      docNo: m[0], kind: kind,
      day: Math.floor(_ch384aNum(e.day, 0, 100000, 0)),
      amountYuan: Math.round(-_ch384aNum(e.amountC, -10000000000000, 0, 0) / 100),
      sat: hM && hM[1] !== '暂缺' ? +hM[1] : null,
      vacancy: hM ? +hM[2] : null,
      dailyRevYuan: hM ? +hM[3].replace(/,/g, '') : 0,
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
    if (!biz || biz.type !== 'chain384a' || biz.id == null) return;
    var amt = _ch384aNum(e.amountC, 0, 10000000000000, 0);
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
function _ch384aJournalCovered(day) {
  var st = _ch384aState();
  var money = st && _ch384aIsObj(st.money) ? st.money : null;
  if (!money || !Array.isArray(money.journal)) return false;
  try {
    if (typeof LEDGER === 'undefined' || !LEDGER ||
        typeof LEDGER.post !== 'function') return false;
  } catch (e) { return false; }
  var dropped = +money.journalDroppedDay;
  return !(isFinite(dropped) && dropped >= day);
}
/* 坏档清洗：只认白名单字段。记录须种类对、店号样子
 * 对、办时确有走人风险、日营收为正、办事花费照规矩
 * 重算对平、单号样子对且单号里的日子与记录日子对得
 * 上、日子不在往后。合格记录先全筛出来再排新旧截
 * 断，前面堆多少垃圾也挤不掉真记录；重复单号在流水
 * 验真排序之后才去重，同单号优先留流水对得上的那
 * 笔。同一家店挨得比三十天还近的后到记录不留；每家
 * 上回日子与次数由留下的记录现算，单独塞的假日子不
 * 算数。只清洗已有状态，不给旧档添格。 */
function _ch384aClean(st) {
  if (!st || typeof st !== 'object' || Array.isArray(st)) return null;
  var today = _ch384aDay();
  var P = _ch384aParams;
  var hits = _ch384aJournalVerified();
  var entries = [];
  (Array.isArray(st.entries) ? st.entries : [])
    .forEach(function (o) {
      if (!o || typeof o !== 'object' || Array.isArray(o)) return;
      var kind = _ch384aKindId(o.kind);
      if (!kind || _ch384aBadId(o.storeId)) return;
      var opt = function (v, lo, hi, round1) {
        if (v == null) return null;
        var n = _ch384aReadNum(v, lo, hi);
        if (n == null) return undefined;
        return round1 ? _ch384aRound1(n) : Math.round(n);
      };
      var sat = opt(o.satBefore, 0, 100, true);
      var quitWarn = opt(o.quitWarnBefore, 0, 10000, false);
      var vacancy = opt(o.vacancyBefore, 0, 10000, false);
      var onboard = opt(o.onboardBefore, 0, 10000, false);
      var wait = opt(o.waitBefore, 0, 1000, false);
      var bad = opt(o.badPctBefore, 0, 100, true);
      var rating = opt(o.ratingBefore, 0, 5, true);
      if (sat === undefined || quitWarn === undefined ||
          vacancy === undefined || onboard === undefined ||
          wait === undefined || bad === undefined ||
          rating === undefined) return;
      /* 办时须确有走人风险，人心稳不缺人的记录是假的 */
      if (!((sat != null && sat < P.satLine) ||
          (quitWarn || 0) > 0 || (vacancy || 0) > 0)) return;
      var dailyRev = Math.round(_ch384aNum(o.dailyRevBefore, 0, 100000000, 0));
      if (!(dailyRev > 0)) return;
      var cost = _ch384aCost(kind, dailyRev);
      if (Math.round(_ch384aNum(o.baseYuan, 0, 1e12, 0)) !== cost.baseYuan ||
          Math.round(_ch384aNum(o.subYuan, 0, 1e12, 0)) !== cost.subYuan ||
          Math.round(_ch384aNum(o.totalYuan, 0, 1e12, 0)) !== cost.totalYuan) return;
      var day = Math.round(_ch384aNum(o.day, 0, 100000, 0));
      if (!(day >= 1) || day > today) return;
      var docNo = String(o.docNo || '');
      var m = /^HR-(\d{8})-(\d{3,9})$/.exec(docNo);
      if (!m || m[1] !== _ch384aYmd(day)) return;
      entries.push({
        id: 'chain384a-' + (+m[2]), docNo: docNo, kind: kind,
        kindName: _ch384aKindNames[kind],
        storeId: String(o.storeId),
        storeName: String(o.storeName || '门店').slice(0, 60),
        satBefore: sat, quitWarnBefore: quitWarn,
        vacancyBefore: vacancy, onboardBefore: onboard,
        dailyRevBefore: dailyRev,
        waitBefore: wait, badPctBefore: bad, ratingBefore: rating,
        baseYuan: cost.baseYuan, subYuan: cost.subYuan,
        totalYuan: cost.totalYuan,
        day: day, basis: String(o.basis || '').slice(0, 240),
        seqNo: +m[2], verified: false,
      });
    });
  /* 公司流水一笔只认一笔记录：认领绑流水上的 bizRef
   * （店号对上）加单号、日子、金额、摘要里的种类、满
   * 意度、缺口与日营收，假记录换一家、换个种类抢不到
   * 真记录那笔流水；认领次序按记录内容定死，不靠存档
   * 里摆的先后。 */
  entries.slice().sort(function (a, b) {
    if (a.seqNo !== b.seqNo) return a.seqNo - b.seqNo;
    var ja = JSON.stringify(a), jb = JSON.stringify(b);
    return ja < jb ? -1 : ja > jb ? 1 : 0;
  }).forEach(function (e) {
    for (var i = 0; i < hits.length; i++) {
      if (!hits[i].refunded && hits[i].docNo === e.docNo && hits[i].day === e.day &&
          hits[i].amountYuan === e.totalYuan &&
          hits[i].bizId === e.storeId && hits[i].kind === e.kind &&
          hits[i].sat === e.satBefore &&
          hits[i].vacancy === (e.vacancyBefore || 0) &&
          hits[i].dailyRevYuan === e.dailyRevBefore) {
        hits.splice(i, 1);
        e.verified = true;
        break;
      }
    }
  });
  entries = entries.filter(function (e) {
    return e.verified || !_ch384aJournalCovered(e.day);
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
  /* 截断先保每家最近一笔且这部分不受上限截：家数多记
   * 录多时，旧记录再多也挤不掉某家上回办理的日子、让
   * 冷却提前失效；其余记录再照上限补。 */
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
  var _st425 = _ch384aState();
  var _mo425 = _st425 && _ch384aIsObj(_st425.money) ? _st425.money : null;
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
      Math.round(_ch384aNum(st.engagedDay, 0, 100000, 0))),
    stores: storeRecs, entries: entries, agg: _agg425,
  };
}
function _ch384aPeek() {
  if (!_ch384aHasState()) return null;
  try {
    var clean = _ch384aClean(GAME.state.cross.chain384a);
    if (clean) GAME.state.cross.chain384a = clean;
    return clean;
  } catch (e) { return null; }
}
function _ch384aEnsure() {
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return null;
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object' ||
      Array.isArray(GAME.state.cross)) {
    GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  if (!_ch384aHasState()) GAME.state.cross.chain384a = _ch384aBlank(_ch384aDay());
  return _ch384aPeek();
}
/* 读档后以存档为准：传存档里的 chain384a，旧档传
 * undefined 删掉残留，不串档。 */
function chain384aRestore(saved) {
  if (arguments.length === 0) return _ch384aPeek();
  _ch384aMsg = ''; _ch384aConfirm = ''; _ch384aSelId = '';
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return null;
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object' ||
      Array.isArray(GAME.state.cross)) {
    GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  if (saved && typeof saved === 'object' && !Array.isArray(saved)) {
    GAME.state.cross.chain384a =
      _ch384aClean(JSON.parse(JSON.stringify(saved)));
  } else {
    delete GAME.state.cross.chain384a;
  }
  return _ch384aPeek();
}

/* ---------- 读现账（只读，不落键、不替别家的账落键） ---------- */
/* 门店名单原格窥视：账还没摆上桌返回 null 明说暂缺。 */
function _ch384aStores() {
  var st = _ch384aState();
  var list = st && _ch384aIsObj(st.stores) && Array.isArray(st.stores.list)
    ? st.stores.list : null;
  if (!list) return null;
  return list.filter(function (s) {
    return _ch384aIsObj(s) && !_ch384aBadId(s.id);
  }).slice(0, 1000);
}
function _ch384aOpen(s) {
  return !s.status || s.status === '营业中';
}
/* 员工人心：只窥视在岗名单与巡店记录、招聘记账三处原
 * 格。店员满意度逐个登记了才算平均，店长满意度先看巡
 * 店记录、再看在岗名单里的店长；没登记明说暂缺，不拿
 * 全公司平均冒充。缺口先看招聘记账记下的缺口，编制先
 * 看招聘记账确认过的编制、再看门店原格的人数。 */
function _ch384aCrew(s, today) {
  var st = _ch384aState();
  var emp3 = st && _ch384aIsObj(st.sim2) && _ch384aIsObj(st.sim2.emp3)
    ? st.sim2.emp3 : null;
  var list = emp3 && _ch384aIsObj(emp3.staff) &&
    Array.isArray(emp3.staff[String(s.id)])
    ? emp3.staff[String(s.id)] : null;
  var sum = 0, crewCount = 0, quitWarn = 0, crewMgrSat = null;
  var roleNames = { chef: '厨师', server: '服务员', cashier: '收银' };
  if (list) {
    list.forEach(function (e) {
      if (!_ch384aIsObj(e)) return;
      var v = _ch384aReadNum(e.satisfaction, 0, 100);
      if (e.role === 'manager') {
        if (v != null) crewMgrSat = _ch384aRound1(v);
        return;
      }
      if (v != null) {
        sum += v; crewCount++;
        if (v < _ch384aParams.quitWarnLine) quitWarn++;
      }
    });
  }
  var mgrSat = null;
  var imm = st && _ch384aIsObj(st.immersion) ? st.immersion : null;
  var rec = imm && _ch384aIsObj(imm.mgrs) ? imm.mgrs[String(s.id)] : null;
  if (_ch384aIsObj(rec)) {
    var mv = _ch384aReadNum(rec.satisfaction, 0, 100);
    if (mv != null) mgrSat = _ch384aRound1(mv);
  }
  if (mgrSat == null) mgrSat = crewMgrSat;
  var count = crewCount + (mgrSat != null ? 1 : 0);
  var avgSat = count
    ? _ch384aRound1((sum + (mgrSat || 0)) / count) : null;
  var onboard = list ? list.filter(_ch384aIsObj).length : null;
  if (onboard == null) {
    var staffN = _ch384aReadNum(s.staff, 0, 10000);
    onboard = staffN == null ? null : Math.floor(staffN);
  }
  var recruit = emp3 && _ch384aIsObj(emp3.recruit) &&
    _ch384aIsObj(emp3.recruit.stores)
    ? emp3.recruit.stores[String(s.id)] : null;
  var target = null, vacancy = null, vacancyRoles = '', oldestVacDay = null;
  if (_ch384aIsObj(recruit)) {
    var seeded = _ch384aReadNum(recruit.seededTarget, 0, 10000);
    if (seeded != null) target = Math.floor(seeded);
    if (Array.isArray(recruit.vacancies)) {
      var vacs = recruit.vacancies.filter(function (v) {
        return _ch384aIsObj(v) && roleNames[v.role];
      });
      vacancy = vacs.length;
      var byRole = {};
      vacs.forEach(function (v) {
        byRole[v.role] = (byRole[v.role] || 0) + 1;
        var sd = _ch384aReadNum(v.sinceDay, 1, 100000);
        if (sd != null && sd <= today &&
            (oldestVacDay == null || sd < oldestVacDay)) {
          oldestVacDay = Math.floor(sd);
        }
      });
      vacancyRoles = Object.keys(byRole).map(function (r) {
        return roleNames[r] + ' ' + byRole[r] + ' 人';
      }).join('、');
    }
  }
  if (target == null) {
    var staffT = _ch384aReadNum(s.staff, 0, 10000);
    target = staffT == null ? null : Math.floor(staffT);
  }
  if (vacancy == null && target != null && onboard != null) {
    vacancy = Math.max(0, target - onboard);
  }
  return {
    avgSat: avgSat, mgrSat: mgrSat,
    crewAvgSat: crewCount ? _ch384aRound1(sum / crewCount) : null,
    crewCount: crewCount, quitWarn: crewCount ? quitWarn : null,
    onboard: onboard, target: target, vacancy: vacancy,
    vacancyRoles: vacancyRoles,
    oldestVacTxt: oldestVacDay ? _ch384aDate(oldestVacDay) : '',
  };
}
/* 出餐等待与差评：守卫读厨房、评价两张卡现成的账；今
 * 日营收没记上照昨日营收摆给它们看（不改原账）并标
 * 明，两样营收都暂缺就不摆，免得拿估的冒充现账。 */
function _ch384aKitchenReview(s, today, todayRev, lastRev) {
  var out = { waitMin: null, kitchenQueue: null, bottleneckName: '',
    reviews: null, badPct: null, approx: false };
  if (!_ch384aOpen(s)) return out;
  var useRev = todayRev > 0 ? todayRev : lastRev;
  if (!(useRev > 0)) return out;
  out.approx = !(todayRev > 0);
  var viewStore = s;
  if (out.approx) {
    viewStore = {};
    Object.keys(s).forEach(function (k) { viewStore[k] = s[k]; });
    viewStore.revenue = lastRev;
  }
  try {
    if (typeof kitchen331View === 'function') {
      var kv = kitchen331View(viewStore, today);
      if (kv && typeof kv === 'object') {
        var w = _ch384aReadNum(kv.waitMin, 0, 1000);
        var q = _ch384aReadNum(kv.kitchenQueue, 0, 100000);
        out.waitMin = w == null ? null : Math.round(w);
        out.kitchenQueue = q == null ? null : Math.round(q);
        out.bottleneckName = String(kv.bottleneckName || '').slice(0, 20);
      }
    }
  } catch (e) {}
  try {
    if (typeof orderReview336View === 'function') {
      var rv = orderReview336View(viewStore, today);
      if (rv && typeof rv === 'object') {
        var r = _ch384aReadNum(rv.reviews, 0, 1000000);
        var b = _ch384aReadNum(rv.badPct, 0, 100);
        out.reviews = r == null ? null : Math.round(r);
        out.badPct = b == null ? null : _ch384aRound1(b);
      }
    }
  } catch (e) {}
  return out;
}
/* 公司本月利润：守卫读成本那张卡的公司口径，读不到明
 * 说暂缺，不编利润。 */
function _ch384aCompanyProfit() {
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
/* 一家店眼下这一串：满意度流失率→招聘培训成本→排班
 * 缺口→出餐服务→营收利润现金。读不到的留 null，卡上
 * 明说暂缺。 */
function _ch384aRow(s, today) {
  var ld = _ch384aIsObj(s.lastDay) ? s.lastDay : {};
  var todayRev = _ch384aReadNum(s.revenue, 0, 100000000);
  var lastRev = _ch384aReadNum(ld.revenue, 0, 100000000);
  var dailyRev = lastRev > 0 ? Math.round(lastRev)
    : todayRev > 0 ? Math.round(todayRev) : null;
  var dailyRevSrc = lastRev > 0 ? '昨日结算' : todayRev > 0 ? '今日' : '';
  var ordersRaw = lastRev > 0 ? _ch384aReadNum(ld.orders, 0, 1000000)
    : _ch384aReadNum(s.todayCust, 0, 1000000);
  var orders = ordersRaw > 0 ? Math.round(ordersRaw) : null;
  var netProfit = _ch384aReadNum(ld.netProfit, -100000000, 100000000);
  var rating = _ch384aReadNum(s.rating, 0, 5);
  var crew = _ch384aCrew(s, today);
  var turnoverPct = _ch384aTurnoverPct(crew.avgSat);
  var leavers = turnoverPct != null && crew.onboard != null
    ? _ch384aRound1(crew.onboard * turnoverPct / 100) : null;
  var factor = _ch384aServiceFactor(crew.avgSat);
  var kr = _ch384aKitchenReview(s, today, todayRev, lastRev);
  var row = {
    id: String(s.id), rawId: s.id,
    name: String(s.name || '没名字的店').slice(0, 60),
    city: String(s.city || '').slice(0, 20),
    kind: String(s.kind || '').slice(0, 20),
    mgr: String(s.mgr || '').trim().slice(0, 24),
    open: _ch384aOpen(s),
    status: String(s.status || '营业中').slice(0, 20),
    avgSat: crew.avgSat, mgrSat: crew.mgrSat, crewAvgSat: crew.crewAvgSat,
    crewCount: crew.crewCount, quitWarn: crew.quitWarn,
    onboard: crew.onboard, target: crew.target, vacancy: crew.vacancy,
    vacancyRoles: crew.vacancyRoles, oldestVacTxt: crew.oldestVacTxt,
    gapPct: crew.vacancy != null && crew.target > 0
      ? _ch384aRound1(crew.vacancy / crew.target * 100) : null,
    riskWord: _ch384aRiskWord(crew.avgSat, crew.quitWarn || 0,
      crew.vacancy),
    atRisk: (crew.avgSat != null &&
        crew.avgSat < _ch384aParams.satLine) ||
      (crew.quitWarn || 0) > 0 || (crew.vacancy || 0) > 0,
    turnoverPct: turnoverPct, leaversPerMonth: leavers,
    replaceMonthYuan: leavers != null
      ? Math.round(leavers * _ch384aParams.replaceYuan) : null,
    serviceFactor: crew.avgSat == null ? null : factor,
    lostPct: crew.avgSat == null ? null : _ch384aRound1((1 - factor) * 100),
    lostRevDayYuan: crew.avgSat != null && dailyRev != null
      ? Math.round(dailyRev * (1 - factor)) : null,
    waitMin: kr.waitMin, kitchenQueue: kr.kitchenQueue,
    bottleneckName: kr.bottleneckName, kitchenApprox: kr.approx,
    reviews: kr.reviews, badPct: kr.badPct,
    rating: rating == null ? null : _ch384aRound1(rating),
    dailyRevYuan: dailyRev, dailyRevSrc: dailyRevSrc,
    orders: orders,
    ticketYuan: dailyRev != null && orders > 0
      ? Math.round(dailyRev / orders) : null,
    netProfitYuan: netProfit == null ? null : Math.round(netProfit),
    helpCount: 0, lastDay: 0, lastTxt: '', nextDay: 0, nextTxt: '',
    missing: [],
  };
  if (row.avgSat == null) row.missing.push('员工满意度');
  if (row.vacancy == null) row.missing.push('排班缺口');
  if (dailyRev == null) row.missing.push('日营收');
  if (row.waitMin == null) row.missing.push('出餐等待');
  if (row.badPct == null) row.missing.push('差评占比');
  if (row.netProfitYuan == null) row.missing.push('昨日净利');
  return row;
}

/* 干预一回的账：照日营收算办事花费，能不能办、为什么
 * 不能，都在这里说清。 */
function _ch384aStep(row, kind, today, cash) {
  var cost = row && row.dailyRevYuan > 0
    ? _ch384aCost(kind, row.dailyRevYuan)
    : { baseYuan: _ch384aParams[kind].baseYuan, subYuan: 0, totalYuan: 0 };
  var why = '';
  if (!row) why = '没认出这是哪家店';
  else if (!row.open) {
    why = row.name + '眼下没在营业，队伍停着，等开起来再办';
  } else if (row.avgSat == null && row.vacancy == null) {
    why = row.name + '员工满意度与排班缺口的账都暂缺，先把人登记进来，不凭空花钱';
  } else if (!row.atRisk) {
    why = row.name + '满意度约 ' + row.avgSat + ' 分（' + row.riskWord +
      '）、排班不缺口，眼下' + _ch384aKindNames[kind] +
      '是白花钱，店长日常带队伍就够了';
  } else if (!(row.dailyRevYuan > 0)) {
    why = row.name + '日营收暂缺，这笔钱照什么算先定不了，等账记进来再办';
  } else if (row.nextDay > today) {
    why = '上回' + row.lastTxt + '刚给这家店办过，' +
      row.nextTxt + '之后再办下一回';
  } else if (cash == null) why = '公司现金的账还没对上，先不办';
  else if (cash < cost.totalYuan) {
    why = '这一回要花 ' + _ch384aMoney(cost.totalYuan) +
      '，公司现金只有 ' + _ch384aMoney(cash) + '，还差 ' +
      _ch384aMoney(cost.totalYuan - cash);
  }
  return {
    kind: kind, kindName: _ch384aKindNames[kind],
    baseYuan: cost.baseYuan, subYuan: cost.subYuan,
    totalYuan: cost.totalYuan,
    can: !why, why: why || '现在就可以办',
  };
}
/* 选中门店的链条逐环摆：每一环读数与一句话，读不到明
 * 说暂缺；机会成本与四方关系各占一环。 */
function _ch384aChain(row, group, hrName) {
  var steps = [];
  if (!row) return steps;
  var hrTxt = hrName
    ? '总部人事（人力资源中心' + hrName + '牵头）' : '总部人事';
  var mgrTxt = row.mgr ? '店长' + row.mgr : '这家店的店长';
  /* 一、满意度与流失率 */
  var satText;
  if (row.avgSat == null) {
    satText = row.name + '员工满意度暂缺：店员还没逐个登记、' +
      '店长那头也没记录，月流失率折算不出来，不编人心；' +
      '人登记进来这里就会摆出来。';
  } else {
    satText = row.name + '员工满意度约 ' + row.avgSat + ' 分（' +
      row.riskWord +
      (row.mgrSat != null && row.crewAvgSat != null
        ? '，店长 ' + row.mgrSat + ' 分、店员平均 ' + row.crewAvgSat + ' 分'
        : '') +
      '）' +
      (row.quitWarn > 0
        ? '，店员里有 ' + row.quitWarn + ' 人满意度不到五十，再拖怕是要走人'
        : '，还没有人跌破五十分') +
      '。照满意度折算，月流失率约 ' + row.turnoverPct + '%（估算）' +
      (row.leaversPerMonth != null
        ? '，在岗 ' + row.onboard + ' 人一个月约走 ' +
          row.leaversPerMonth + ' 人' : '') +
      '。' + (row.avgSat >= _ch384aParams.satLine
        ? '人心还稳，走人是寻常进出，排班顶得住。'
        : row.avgSat >= 55
          ? '已经有人在看外面的活了，排班一紧、负荷一高，走得更快。'
          : '人心已经浮动了，带头走一个，剩下的人跟着动摇。');
  }
  steps.push({ key: 'turnover', label: '一、满意度多少、约走几人',
    known: row.avgSat != null,
    value: row.avgSat == null ? '暂缺'
      : '满意度 ' + row.avgSat + ' · 月流失约 ' + row.turnoverPct + '%',
    text: satText });
  /* 二、招聘培训成本 */
  var costText;
  if (row.leaversPerMonth == null) {
    costText = '满意度或在岗人数暂缺，一个月补人要花多少先算不了，不拿零冒充。';
  } else {
    costText = '补一个人，招聘发布费加培训费（约月薪一半）约 ' +
      _ch384aMoney(_ch384aParams.replaceYuan) + '（估算）；照一个月约走 ' +
      row.leaversPerMonth + ' 人算，这家店一个月补人约花 ' +
      _ch384aMoney(row.replaceMonthYuan) +
      '，还没算新人上手慢、老手带教占的人手。真走几人、真花多少由' +
      '人事与招聘那两本账记，这里不另扣现金。人走得越勤，这笔钱月月出。';
  }
  steps.push({ key: 'replace', label: '二、补人要花多少',
    known: row.replaceMonthYuan != null,
    value: row.replaceMonthYuan == null ? '暂缺'
      : '月补人约 ' + _ch384aMoney(row.replaceMonthYuan),
    text: costText });
  /* 三、排班缺口 */
  var gapText;
  if (row.vacancy == null) {
    gapText = row.name + '排班缺口暂缺：编制与在岗人数没记全，' +
      '缺几个人先算不了，不编缺口。';
  } else if (row.vacancy > 0) {
    gapText = row.name + '编制 ' + row.target + ' 人、在岗 ' +
      row.onboard + ' 人，排班缺 ' + row.vacancy + ' 人' +
      (row.vacancyRoles ? '（' + row.vacancyRoles + '）' : '') +
      (row.oldestVacTxt ? '，最早的缺口从' + row.oldestVacTxt + '空到现在' : '') +
      (row.gapPct != null ? '，缺口约占编制 ' + row.gapPct + '%' : '') +
      '。缺口在，剩下的人连轴转、负荷往上走，满意度再往下掉，' +
      '下一个人走得更快——缺口和走人互相喂。';
  } else {
    gapText = row.name + '编制 ' + row.target + ' 人、在岗 ' +
      row.onboard + ' 人，排班眼下不缺口。' +
      (row.quitWarn > 0
        ? '可已经有人想走，真走一个，缺口立刻出现，剩下的人先顶上。'
        : '人心稳的时候缺口不出现，走人也补得从容。');
  }
  steps.push({ key: 'gap', label: '三、排班缺几个口',
    known: row.vacancy != null,
    value: row.vacancy == null ? '暂缺'
      : row.vacancy > 0 ? '缺 ' + row.vacancy + ' 人' : '不缺口',
    text: gapText });
  /* 四、出餐服务 */
  var svcText;
  if (row.waitMin == null && row.badPct == null && row.avgSat == null) {
    svcText = row.name + '出餐等待、差评与满意度都暂缺，不编服务好坏；' +
      '账记进来这里就会摆出来。';
  } else {
    svcText = row.name +
      (row.waitMin != null
        ? '高峰出餐约等 ' + row.waitMin + ' 分钟' +
          (row.kitchenApprox ? '（今日营收还没记上，照昨日营收估）' : '') +
          (row.kitchenQueue != null
            ? '，后厨压着约 ' + row.kitchenQueue + ' 单' : '')
        : '出餐等待暂缺') +
      (row.badPct != null
        ? '，评价里差评约占 ' + row.badPct + '%' +
          (row.reviews != null ? '（约 ' + row.reviews + ' 条评价）' : '')
        : '，差评占比暂缺') +
      (row.rating != null ? '，评分 ' + row.rating + ' 分' : '') +
      '。' + (row.lostPct > 0
        ? '满意度已经跌破六十五，招呼客人慢半拍，照现行规矩来客约少 ' +
          row.lostPct + '%' +
          (row.lostRevDayYuan != null
            ? '，照日营收折算一天约 ' + _ch384aMoney(row.lostRevDayYuan) +
              ' 营收悬着（估算，真少多少由日结记）' : '') +
          '；排班再缺口，出餐等待与差评一起往上走。'
        : '人心还压得住服务；真走人缺了口，出餐先慢、差评后涨，' +
          '评分掉下来又劝退下一批客人。');
  }
  steps.push({ key: 'service', label: '四、出餐与服务',
    known: row.waitMin != null || row.badPct != null || row.avgSat != null,
    value: row.waitMin != null ? '约等 ' + row.waitMin + ' 分钟'
      : row.lostPct > 0 ? '约少客 ' + row.lostPct + '%' : '暂缺',
    text: svcText });
  /* 五、营收利润现金 */
  var moneyText;
  if (row.dailyRevYuan == null) {
    moneyText = row.name + '日营收暂缺，人走了传到账上多少先算不了；' +
      '公司现金眼下 ' +
      (group.cashYuan == null ? '暂缺' : _ch384aMoney(group.cashYuan)) +
      '。营收记进来这里就会摆出来。';
  } else {
    moneyText = row.name + '日营收约 ' + _ch384aMoney(row.dailyRevYuan) +
      '（' + row.dailyRevSrc + '）' +
      (row.orders != null
        ? '、约 ' + row.orders + ' 单' +
          (row.ticketYuan != null
            ? '、客单约 ' + _ch384aMoney(row.ticketYuan) : '')
        : '，单量暂缺') +
      (row.netProfitYuan != null
        ? '，昨日净利 ' + _ch384aMoney(row.netProfitYuan)
        : '，昨日净利暂缺') +
      (row.replaceMonthYuan != null
        ? '。补人那笔一个月约 ' + _ch384aMoney(row.replaceMonthYuan) +
          '（估算），先吃利润、再吃现金' : '') +
      (row.lostRevDayYuan > 0
        ? '，招呼慢半拍那截一天约 ' + _ch384aMoney(row.lostRevDayYuan) +
          ' 营收悬着（估算）' : '') +
      '。公司现金眼下 ' +
      (group.cashYuan == null ? '暂缺' : _ch384aMoney(group.cashYuan)) +
      (group.companyProfit
        ? '，' + (group.companyProfit.ymTxt || '本月') + '公司利润约 ' +
          _ch384aMoney(group.companyProfit.profitYuan)
        : '，公司本月利润暂缺') +
      '。一家店人走得勤，账上先出补人的钱、再少来客的营收，' +
      '最后现金被招聘培训与差评一起顶住。';
  }
  steps.push({ key: 'money', label: '五、营收利润与现金',
    known: row.dailyRevYuan != null,
    value: row.dailyRevYuan == null ? '暂缺'
      : '日营收 ' + _ch384aMoney(row.dailyRevYuan),
    text: moneyText });
  /* 六、机会成本 */
  var retainCost = row.dailyRevYuan > 0
    ? _ch384aCost('retain', row.dailyRevYuan).totalYuan : null;
  var rushCost = row.dailyRevYuan > 0
    ? _ch384aCost('rush', row.dailyRevYuan).totalYuan : null;
  var oppText;
  if (retainCost == null || (row.avgSat == null && row.vacancy == null)) {
    oppText = '人心或日营收暂缺，留人谈话与加急补招哪头划算先算不了；' +
      '现金先留在公司账上，等账记进来再比。';
  } else if (!row.atRisk) {
    oppText = '人心稳、排班不缺口，留人谈话要花 ' + _ch384aMoney(retainCost) +
      '、加急补招 ' + _ch384aMoney(rushCost) +
      '，眼下都是白花钱；现金留着，等有人想走再比。';
  } else {
    oppText = '留人谈话眼下要花 ' + _ch384aMoney(retainCost) +
      '，现金先出去这一截，换的是想走的人先谈开、排班负荷待遇能理的' +
      '当场理；加急补招花 ' + _ch384aMoney(rushCost) +
      '，贵些，缺口补得快、剩下的人少连轴转。什么都不办' +
      (row.replaceMonthYuan != null
        ? '，补人那笔一个月约 ' + _ch384aMoney(row.replaceMonthYuan) +
          ' 照样出（估算）' : '') +
      (row.vacancy > 0
        ? '，排班缺的 ' + row.vacancy + ' 人还空着' : '') +
      '；留人谈话跟这家店一天营收比约是 ' +
      _ch384aRound1(retainCost / row.dailyRevYuan * 100) +
      '%。哪头划算，看满意度多低、想走几人、缺口多大、现金眼下紧不紧。' +
      '真留人、真招人仍走人事与招聘那条路，这一笔不重复算。';
  }
  steps.push({ key: 'opportunity', label: '六、留人谈话还是加急补招',
    known: retainCost != null && (row.avgSat != null || row.vacancy != null),
    value: row.replaceMonthYuan != null
      ? '月补人约 ' + _ch384aMoney(row.replaceMonthYuan) : '暂缺',
    text: oppText });
  /* 七、四方关系 */
  steps.push({ key: 'people', label: '七、谁和谁连着', known: true,
    value: row.name,
    text: mgrTxt + '天天带队伍、排班表在他手里，员工累不累、待遇顺不' +
      '顺先在他这儿见分晓；' + hrTxt + '管招人补人、培训排期与这一笔' +
      '钱花不花；客人感受的是出餐快慢与招呼热不热，等不及就走、差评' +
      '留下来劝退下一批；老板亲手定留人谈话还是加急补招。人先动的是' +
      '排班，跟着动的是出餐与差评，再往后才是营收利润现金；拖着不理，' +
      '走一个缺一个，剩下的人更累，走得更快。' });
  return steps;
}
/* ---------- 一个月回看：办时各环读数对眼下同一家 ---------- */
function _ch384aEntryView(e, rowById, today) {
  var row = rowById[e.storeId] || null;
  var dueDay = e.day + _ch384aParams.windowDays;
  var cmp = function (label, before, now) {
    if (before == null && now == null) return '';
    return label + '办时' + (before == null ? '暂缺' : before) +
      '、眼下' + (now == null ? '暂缺' : now);
  };
  var parts = [
    cmp('满意度', e.satBefore, row ? row.avgSat : null),
    cmp('想走人数', e.quitWarnBefore == null ? null : e.quitWarnBefore + ' 人',
      row && row.quitWarn != null ? row.quitWarn + ' 人' : null),
    cmp('排班缺口', e.vacancyBefore == null ? null : e.vacancyBefore + ' 人',
      row && row.vacancy != null ? row.vacancy + ' 人' : null),
    cmp('在岗', e.onboardBefore == null ? null : e.onboardBefore + ' 人',
      row && row.onboard != null ? row.onboard + ' 人' : null),
    cmp('日营收', _ch384aMoney(e.dailyRevBefore),
      row && row.dailyRevYuan != null ? _ch384aMoney(row.dailyRevYuan) : null),
    cmp('出餐等待', e.waitBefore == null ? null : e.waitBefore + ' 分钟',
      row && row.waitMin != null ? row.waitMin + ' 分钟' : null),
    cmp('差评占比', e.badPctBefore == null ? null : e.badPctBefore + '%',
      row && row.badPct != null ? row.badPct + '%' : null),
  ].filter(Boolean);
  var text = _ch384aDate(e.day) + '给' + e.storeName + '办了' + e.kindName +
    '（单号 ' + e.docNo + '），花了' +
    _ch384aMoney(e.totalYuan) + '；' + parts.join('；') +
    (today >= dueDay
      ? '。已经满一个月，变化只对照，不都算到这一笔头上。'
      : '。还没满一个月，' + _ch384aDate(dueDay) + '再回看，变化只对照。');
  return {
    docNo: e.docNo, kind: e.kind, kindName: e.kindName,
    storeId: e.storeId, storeName: e.storeName,
    satBefore: e.satBefore, satNow: row ? row.avgSat : null,
    quitWarnBefore: e.quitWarnBefore,
    quitWarnNow: row ? row.quitWarn : null,
    vacancyBefore: e.vacancyBefore, vacancyNow: row ? row.vacancy : null,
    onboardBefore: e.onboardBefore, onboardNow: row ? row.onboard : null,
    dailyRevBefore: e.dailyRevBefore,
    dailyRevNow: row ? row.dailyRevYuan : null,
    waitBefore: e.waitBefore, waitNow: row ? row.waitMin : null,
    badPctBefore: e.badPctBefore, badPctNow: row ? row.badPct : null,
    totalYuan: e.totalYuan, day: e.day, dateTxt: _ch384aDate(e.day),
    dueTxt: _ch384aDate(dueDay), due: today >= dueDay,
    text: text,
  };
}
function _ch384aReview(st, rowById, today) {
  var P = _ch384aParams;
  var history = st ? st.entries.map(function (e) {
    return _ch384aEntryView(e, rowById, today);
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
      _ch384aMoney(recent.totalYuan) + '；再往前一个月办过' +
      earlier.count + '回，共花' + _ch384aMoney(earlier.totalYuan) +
      '。每回办时满意度、想走人数、缺口、在岗、日营收多少，眼下各是' +
      '多少，都在下面对照。'
    : '近一个月还没亲手给哪家店办留人谈话或加急补招' +
      (earlier.count
        ? '；再往前一个月办过' + earlier.count + '回，共花' +
          _ch384aMoney(earlier.totalYuan) + '。'
        : '；哪家满意度最低、哪家缺口最大，就亲手办一回，一个月后回看。');
  return { recent: recent, earlier: earlier, text: text, history: history };
}

/* ---------- 只读现状 ---------- */
function chain384aView(selId) {
  var P = _ch384aParams;
  var today = _ch384aDay();
  var cash = _ch384aCash();
  var st = _ch384aPeek();
  var hrName = _ch384aHrName();
  var stores = _ch384aStores();
  var rows = (stores || []).map(function (s) { return _ch384aRow(s, today); });
  var rowById = Object.create(null);
  rows.forEach(function (r) {
    rowById[r.id] = r;
    var rec = st && st.stores ? st.stores[r.id] : null;
    r.helpCount = rec ? rec.count : 0;
    r.lastDay = rec ? rec.lastDay : 0;
    r.lastTxt = r.lastDay ? _ch384aDate(r.lastDay) : '';
    r.nextDay = r.lastDay ? r.lastDay + P.coolDays : 0;
    r.nextTxt = r.nextDay > today ? _ch384aDate(r.nextDay) : '';
  });
  var openRows = rows.filter(function (r) { return r.open; });
  var knownSat = openRows.filter(function (r) { return r.avgSat != null; });
  var group = {
    cashYuan: cash,
    storesKnown: !!stores,
    storeCount: rows.length, openCount: openRows.length,
    riskCount: openRows.filter(function (r) { return r.atRisk; }).length,
    totalVacancy: openRows.reduce(function (n, r) {
      return n + (r.vacancy || 0);
    }, 0),
    totalQuitWarn: openRows.reduce(function (n, r) {
      return n + (r.quitWarn || 0);
    }, 0),
    avgSat: knownSat.length
      ? _ch384aRound1(knownSat.reduce(function (n, r) {
          return n + r.avgSat;
        }, 0) / knownSat.length)
      : null,
    totalDailyRevYuan: openRows.reduce(function (n, r) {
      return n + (r.dailyRevYuan || 0);
    }, 0),
    companyProfit: _ch384aCompanyProfit(),
  };
  rows.sort(function (a, b) {
    if (a.open !== b.open) return a.open ? -1 : 1;
    var as = a.avgSat == null ? 999 : a.avgSat;
    var bs = b.avgSat == null ? 999 : b.avgSat;
    if (as !== bs) return as - bs;
    if ((b.vacancy || 0) !== (a.vacancy || 0)) {
      return (b.vacancy || 0) - (a.vacancy || 0);
    }
    return (b.dailyRevYuan || 0) - (a.dailyRevYuan || 0);
  });
  var want = selId != null && selId !== '' ? String(selId) : _ch384aSelId;
  var sel = want ? rowById[want] || null : null;
  if (!sel) sel = rows[0] || null;
  var missing = [];
  if (!stores) {
    missing.push('门店名单的账暂缺，哪家人心最不稳先看不了，不编满意度。');
  }
  if (cash == null) {
    missing.push('公司现金的账还没对上，干预要花多少、够不够付先看不了。');
  }
  if (sel && sel.missing.length) {
    missing.push(sel.name + '的' + sel.missing.join('、') +
      '暂缺，读到多少摆多少，不拿估算数充数。');
  }
  var review = _ch384aReview(st, rowById, today);
  var text;
  if (!rows.length) {
    text = '门店名单还没对上，人心这串先看不了，不编满意度、不编营收。';
  } else {
    text = '营业店 ' + group.openCount + ' 家' +
      (group.avgSat != null
        ? '，员工满意度平均约 ' + group.avgSat + ' 分，有人想走或排班缺口的 ' +
          group.riskCount + ' 家、缺口共 ' + group.totalVacancy + ' 人'
        : '，员工满意度暂缺') +
      '。眼下看的是' + sel.name +
      (sel.avgSat == null ? '，满意度暂缺'
        : '，满意度约 ' + sel.avgSat + ' 分（' + sel.riskWord + '）') +
      (sel.vacancy != null ? '，排班缺 ' + sel.vacancy + ' 人' : '') +
      (sel.dailyRevYuan != null
        ? '，日营收约 ' + _ch384aMoney(sel.dailyRevYuan) : '，日营收暂缺') +
      '。' + (cash == null ? '' : '公司现金眼下 ' + _ch384aMoney(cash) + '。');
  }
  return {
    known: rows.length > 0, day: today, dateTxt: _ch384aDate(today),
    cashYuan: cash, hrName: hrName, group: group,
    rows: rows.slice(0, P.topRows), allRows: rows,
    selId: sel ? sel.id : '', sel: sel,
    chain: sel ? _ch384aChain(sel, group, hrName) : [],
    steps: sel ? {
      retain: _ch384aStep(sel, 'retain', today, cash),
      rush: _ch384aStep(sel, 'rush', today, cash),
    } : null,
    history: review.history, review: review,
    missing: missing, text: text,
  };
}

/* ---------- 大额核对（与其它部门同一道门） ---------- */
function _ch384aGate(fee, opts, what) {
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
      _ch384aMoney(fee) + '，没确认之前一分钱不动。',
  };
}
function _ch384aGateRollback(opts) {
  try {
    if (typeof governanceMajorGateRollback === 'function') {
      governanceMajorGateRollback(opts);
    }
  } catch (e) {}
}
function _ch384aGateCommit(opts) {
  try {
    if (typeof governanceMajorGateCommit === 'function') {
      governanceMajorGateCommit(opts);
    }
  } catch (e) {}
}
/* 公司现金一处出口：留人谈话与加急补招的办事费只从这
 * 里走，misc 科目、挂这家店号。付不出去整笔不动。 */
function _ch384aPayCompany(total, why, storeId) {
  try {
    return !!(typeof GAME !== 'undefined' && GAME.mut && GAME.mut.money &&
      typeof GAME.mut.money.spend === 'function' &&
      GAME.mut.money.spend(total, why,
        { acct: 'misc', bizRef: { type: 'chain384a', id: storeId },
          memo: why }));
  } catch (e) { return false; }
}
/* 付了钱记录却没留住时的退回出口（v3.85 深查）：照原
 * 金额退回公司现金、摘要写清退回与单号，不冒充干预
 * 凭证；退不回去就明说，不装没事。 */
function _ch384aRefundCompany(total, docNo, bizId) {
  try {
    var why = '办事费退回（单号 ' + docNo + '）';
    return !!(typeof GAME !== 'undefined' && GAME.mut && GAME.mut.money &&
      typeof GAME.mut.money.earn === 'function' &&
      GAME.mut.money.earn(total, why,
        { acct: 'misc', bizRef: { type: 'chain384a', id: bizId },
          memo: why }));
  } catch (e) { return false; }
}
/* 付钱后验记录存活：照白名单再收一遍后这张单还在，
 * 才算真办成；不在就是快照越界被清洗丢掉，须退钱。 */
function _ch384aRecordAlive(docNo) {
  var st = _ch384aPeek();
  return !!(st && Array.isArray(st.entries) &&
    st.entries.some(function (e) { return e.docNo === docNo; }));
}

/* ---------- 亲手干预：留人谈话 / 加急补招（两步确认） ---------- */
function chain384aHelp(storeId, kindName, confirmed, opts) {
  opts = (opts && typeof opts === 'object' && !Array.isArray(opts)) ? opts : {};
  var kind = _ch384aKindId(kindName);
  if (!kind) {
    return _ch384aReject('kind',
      '没认出办哪一件，先选留人谈话还是加急补招再办，钱一分没动。');
  }
  var view0 = chain384aView(storeId);
  var row0 = view0.sel;
  if (!row0 || String(row0.id) !== String(storeId)) {
    return _ch384aReject('store',
      '没认出这是哪家店，先选一家再办，钱一分没动。');
  }
  var today = _ch384aDay();
  var view = view0;
  var row = row0;
  var step = view.steps ? view.steps[kind] : null;
  if (!step || !step.can) {
    return _ch384aReject('help',
      row.name + '这一回先办不了：' + (step ? step.why : '这家店的账暂缺') +
        '，钱一分没动。',
      { storeId: row.id, kind: kind, avgSat: row.avgSat,
        totalYuan: step ? step.totalYuan : 0 });
  }
  /* v4.21审计：确认绑全快照（整行样子+现金+日子），问后漂移重确认。 */
  var confirmKey421 = kind + ':' +
    (row.id != null ? row.id : row.dishId) + ':' + step.totalYuan +
    ':' + today + ':' + row.phase + ':' +
    JSON.stringify(row) + ':' + view.cashYuan;
  if (confirmed !== true) {
    _ch384aConfirm = confirmKey421;
    _ch384aSelId = row.id;
    return _ch384aReject('confirm',
      '真要给' + row.name + '办' + step.kindName + '吗？这家满意度约 ' +
      (row.avgSat == null ? '暂缺' : row.avgSat + ' 分') +
      '（' + row.riskWord + '）' +
      (row.quitWarn > 0 ? '，有 ' + row.quitWarn + ' 人想走' : '') +
      (row.vacancy > 0 ? '，排班缺 ' + row.vacancy + ' 人' : '') +
      '，日营收约 ' + _ch384aMoney(row.dailyRevYuan) +
      (row.waitMin != null ? '，出餐约等 ' + row.waitMin + ' 分钟' : '') +
      '。' + (kind === 'retain'
        ? '店长陪总部人事逐个和想走的人谈，排班、负荷、待遇能理的当场理顺，办事底钱 '
        : '总部人事加急发布、面试与培训排期往前提，店长腾出带教的人手，办事底钱 ') +
      _ch384aMoney(step.baseYuan) + '、跑动花费 ' +
      _ch384aMoney(step.subYuan) + '，一共 ' +
      _ch384aMoney(step.totalYuan) +
      '，钱从公司现金出。这一笔只记你亲手办过这件事和当时人心缺口，' +
      '不改满意度、不改在岗与缺口，真留人、真招人仍走人事与招聘那条路，' +
      '同一笔钱不算两遍。一个月后回看当时与眼下对照。' +
      '想好了再确认，什么都还没变。',
      { needConfirm: true, storeId: row.id, kind: kind,
        avgSat: row.avgSat, dailyRevYuan: row.dailyRevYuan,
        vacancy: row.vacancy, quitWarn: row.quitWarn,
        totalYuan: step.totalYuan });
  }
  if (_ch384aConfirm.indexOf(kind + ':' +
        (row.id != null ? row.id : row.dishId) + ':') === 0 &&
      _ch384aConfirm !== confirmKey421) {
    var askedYuan421 = +String(_ch384aConfirm).split(':')[2];
    _ch384aConfirm = confirmKey421;
    _ch384aSelId = row.id != null ? row.id : row.dishId;
    return _ch384aReject('confirm',
      '这一回和刚才问你时对不上了：刚才一共 ' +
      _ch384aMoney(isFinite(askedYuan421) ? askedYuan421 : 0) +
      '，眼下一共 ' + _ch384aMoney(step.totalYuan) +
      '，日子或眼下的样子也可能变了，钱一分没动。照眼下再确认一遍，确认了才办。',
      { needConfirm: true, kind: kind,
        askedYuan: isFinite(askedYuan421) ? askedYuan421 : null,
        totalYuan: step.totalYuan });
  }
  var gateOpts = {
    confirm: true, founderConfirmed: opts.founderConfirmed === true,
  };
  var gate = _ch384aGate(step.totalYuan, gateOpts, '这一回干预');
  if (gate) { _ch384aMsg = gate.msg; return gate; }
  /* 确认了才落键；办不成把新格收走，整笔零副作用 */
  var hadKey = _ch384aHasState();
  var st = _ch384aEnsure();
  var undoKey = function () {
    if (!hadKey) {
      try { delete GAME.state.cross.chain384a; } catch (e) {}
    }
  };
  if (!st) {
    _ch384aGateRollback(gateOpts);
    return _ch384aReject('state', '眼下记不下这一笔，过会儿再试，钱一分没动。');
  }
  /* 动手前再对一遍满意度、缺口与日营收，对不上整笔不动 */
  var fresh = chain384aView(row.id);
  var freshRow = fresh.sel;
  var freshStep = fresh.steps ? fresh.steps[kind] : null;
  if (!freshRow || String(freshRow.id) !== String(row.id) ||
      !freshStep || !freshStep.can ||
      JSON.stringify(freshRow) !== JSON.stringify(row) ||
      fresh.cashYuan !== view.cashYuan ||
      freshRow.avgSat !== row.avgSat ||
      freshRow.vacancy !== row.vacancy ||
      freshRow.dailyRevYuan !== row.dailyRevYuan ||
      freshStep.totalYuan !== step.totalYuan) {
    undoKey();
    _ch384aGateRollback(gateOpts);
    return _ch384aReject('help',
      row.name + '眼下的账和刚才对不上，先不办，钱一分没动。',
      { storeId: row.id, kind: kind });
  }
  row = freshRow;
  step = freshStep;
  st = _ch384aPeek() || st;
  var seq = _ch384aNextSeq(st);
  var docNo = 'HR-' + _ch384aYmd(today) + '-' + String(seq).padStart(3, '0');
  var basis = row.name + '满意度约 ' +
    (row.avgSat == null ? '暂缺' : row.avgSat + ' 分') +
    '（' + row.riskWord + '），排班缺 ' + (row.vacancy || 0) +
    ' 人，日营收约 ' + _ch384aMoney(row.dailyRevYuan) +
    (row.waitMin != null ? '，出餐约等 ' + row.waitMin + ' 分钟' : '') +
    '；亲手办' + step.kindName + '，底钱 ' +
    _ch384aMoney(step.baseYuan) + '、跑动花费 ' +
    _ch384aMoney(step.subYuan) +
    '，钱从公司现金出，不改满意度与缺口，真留人、真招人仍走人事与招聘那条路。';
  var why = step.kindName + ' ' + row.name +
    ' 满意度 ' + (row.avgSat == null ? '暂缺' : row.avgSat) +
    ' 缺口 ' + (row.vacancy || 0) +
    ' 日营收 ' + _ch384aMoney(row.dailyRevYuan) +
    '（单号 ' + docNo + '）';
  if (!_ch384aPayCompany(step.totalYuan, why, row.rawId)) {
    undoKey();
    _ch384aGateRollback(gateOpts);
    return _ch384aReject('settle',
      '这一回的钱没能付出去，干预没办成，钱一分没动，稍后再试。',
      { storeId: row.id, kind: kind });
  }
  st.seq = Math.max(Math.min(st.seq || 0, 999999999), seq);
  st.entries.unshift({
    id: 'chain384a-' + seq, docNo: docNo, kind: kind,
    kindName: step.kindName,
    storeId: row.id, storeName: row.name,
    satBefore: row.avgSat, quitWarnBefore: row.quitWarn,
    vacancyBefore: row.vacancy, onboardBefore: row.onboard,
    dailyRevBefore: row.dailyRevYuan,
    waitBefore: row.waitMin, badPctBefore: row.badPct,
    ratingBefore: row.rating,
    baseYuan: step.baseYuan, subYuan: step.subYuan,
    totalYuan: step.totalYuan,
    day: today, basis: basis, seqNo: seq, verified: true,
  });
  _ch384aPeek(); /* 照白名单再收一遍，次数与日子现算 */
  if (!_ch384aRecordAlive(docNo)) {
    var refunded = _ch384aRefundCompany(step.totalYuan, docNo, row.rawId);
    _ch384aGateRollback(gateOpts);
    undoKey();
    _ch384aConfirm = '';
    return _ch384aReject('settle',
      refunded
        ? '这一回的账没能记稳，办事费已退回公司现金，先不办，稍后再试。'
        : '这一回的账没能记稳，办事费退回也失败了，先别重复办，核对公司现金流水（单号 ' + docNo + '）再说。',
      { storeId: row.id, kind: kind });
  }
  _ch384aGateCommit(gateOpts);
  _ch384aConfirm = '';
  _ch384aSelId = row.id;
  try {
    if (typeof feedAdd === 'function') {
      var hrName = _ch384aHrName();
      feedAdd('人力资源中心',
        hrName ? '人力资源中心' + hrName : '总部人事',
        '亲手给' + row.name + '办了' + step.kindName + '，花了 ' +
        _ch384aMoney(step.totalYuan) + '（单号 ' + docNo +
        '）；当时满意度约 ' +
        (row.avgSat == null ? '暂缺' : row.avgSat + ' 分') +
        '、排班缺 ' + (row.vacancy || 0) + ' 人，一个月后回看对照。',
        '经营');
    }
  } catch (e) {}
  _ch384aMsg = '✓ ' + _ch384aDate(today) + '，给' + row.name +
    '办了' + step.kindName + '（单号 ' + docNo + '），花了 ' +
    _ch384aMoney(step.totalYuan) + '（底钱 ' +
    _ch384aMoney(step.baseYuan) + '、跑动花费 ' +
    _ch384aMoney(step.subYuan) + '）；当时满意度约 ' +
    (row.avgSat == null ? '暂缺' : row.avgSat + ' 分') +
    '，' + _ch384aDate(today + _ch384aParams.coolDays) +
    '回看当时与眼下对照。同一家店隔三十天再办下一回。';
  return {
    ok: true, docNo: docNo, kind: kind, kindName: step.kindName,
    storeId: row.id, storeName: row.name,
    satBefore: row.avgSat, quitWarnBefore: row.quitWarn,
    vacancyBefore: row.vacancy, onboardBefore: row.onboard,
    dailyRevBefore: row.dailyRevYuan,
    waitBefore: row.waitMin, badPctBefore: row.badPct,
    ratingBefore: row.rating,
    baseYuan: step.baseYuan, subYuan: step.subYuan,
    totalYuan: step.totalYuan,
    dateTxt: _ch384aDate(today), basis: basis, msg: _ch384aMsg,
  };
}
/* 统一动作入口：卡片按钮与别处调用都走这里 */
function chain384aAct(act, arg, confirmed) {
  var kind = _ch384aKindId(act);
  if (kind) {
    var storeId = arg && typeof arg === 'object' ? arg.storeId : arg;
    return chain384aHelp(storeId, kind, confirmed === true,
      { founderConfirmed: confirmed === true });
  }
  return { ok: false, reason: 'act', msg: '这件事先不做，人心这串慢慢看。' };
}

/* ---------- 卡片：人走了怎么传到账上（只看不落键） ---------- */
function _ch384aBtnStyle(disabled, active) {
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
function _ch384aHeadStyle() {
  return 'margin-top:10px;font-weight:700;color:#E8C87E;overflow-wrap:anywhere';
}
function _ch384aSubStyle() {
  return 'opacity:.82;font-size:12px;color:#D8E2DC;overflow-wrap:anywhere';
}
function _ch384aRowHtml(label, amountTxt, note) {
  return '<div style="box-sizing:border-box;display:flex;flex-wrap:wrap;' +
    'justify-content:space-between;gap:4px 12px;min-width:0;' +
    'padding:4px 0;border-top:1px solid rgba(216,178,106,.28)">' +
    '<span style="flex:1 1 160px;min-width:0;overflow-wrap:anywhere">' +
    _ch384aEsc(label) +
    (note ? ' <span style="' + _ch384aSubStyle() + '">' +
      _ch384aEsc(note) + '</span>' : '') +
    '</span><span style="flex:0 1 auto;min-width:0;text-align:right;' +
    'font-weight:700;overflow-wrap:anywhere;color:#E8C87E">' +
    _ch384aEsc(amountTxt) + '</span></div>';
}
function chain384aCardHTML() {
  var view = chain384aView();
  var html = '<div class="chain384a-card" style="' +
    'box-sizing:border-box;min-width:0;overflow-wrap:anywhere;' +
    'background:linear-gradient(165deg,rgba(20,36,44,.92),' +
    'rgba(24,42,50,.88) 58%,rgba(18,32,40,.92));' +
    'backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);' +
    'border:1px solid rgba(216,178,106,.45);' +
    'border-left:4px solid #C99A3C;border-radius:16px;' +
    'padding:12px;color:#F3EAD8">';
  html += '<div style="' + _ch384aSubStyle() + '">' +
    (view.hrName
      ? '总部人事（人力资源中心' + _ch384aEsc(view.hrName) + '牵头）把'
      : '总部人事把') +
    '各家店人心这串摆开看：满意度多少、约走几人、补人花多少、' +
    '排班缺几个口、出餐等多久、营收利润现金多少；哪家有人想走，' +
    '就亲手办留人谈话、或加急补招。' +
    '</div>';
  if (_ch384aMsg) {
    html += '<div role="status" style="margin:6px 0;overflow-wrap:anywhere">' +
      _ch384aEsc(_ch384aMsg) + '</div>';
  }
  html += '<div style="margin:6px 0;overflow-wrap:anywhere">' +
    _ch384aEsc(view.text) + '</div>';
  html += '<div style="' + _ch384aHeadStyle() + '">▲ 哪家有人想走</div>';
  if (!view.rows.length) {
    html += '<div style="' + _ch384aSubStyle() + ';padding:2px 0">' +
      '门店名单暂缺，排行先空着，不编哪家有人想走。</div>';
  }
  /* 排行先摆前几家店，其余说清还有多少、点开都能选
   * （v3.85 深查：此前排在后面的一家都选不着）。 */
  var rowsShown = (_ch384aShowAll && view.allRows) ? view.allRows : view.rows;
  if (view.allRows && view.allRows.length > view.rows.length) {
    html += '<div style="' + _ch384aSubStyle() + ';padding:2px 0">' +
      (_ch384aShowAll
        ? '一共 ' + view.allRows.length + ' 家店，全摆出来了。'
        : '先摆前 ' + view.rows.length + ' 家店，还有 ' +
          (view.allRows.length - view.rows.length) +
          ' 家店没摆出来。') + '</div>';
    html += '<button type="button" data-ch384a-act="more" style="' +
      _ch384aBtnStyle(false, _ch384aShowAll) + '">' +
      (_ch384aShowAll ? '收起，只看前 ' + view.rows.length + ' 家店'
        : '展开全部 ' + view.allRows.length + ' 家店，挨个都能选') +
      '</button>';
  }
  rowsShown.forEach(function (r) {
    var active = r.id === view.selId;
    html += '<div style="box-sizing:border-box;min-width:0;padding:5px 0;' +
      'border-top:1px solid rgba(216,178,106,.28)">';
    html += _ch384aRowHtml(
      (r.atRisk && r.open ? '▲ ' : '● ') + r.name,
      r.avgSat == null ? '满意度暂缺'
        : '满意度 ' + r.avgSat + ' · ' + r.riskWord,
      [[r.kind || '',
        r.open ? '' : r.status,
        r.vacancy != null ? '排班缺 ' + r.vacancy + ' 人' : '缺口暂缺',
        r.quitWarn > 0 ? r.quitWarn + ' 人想走' : '',
        r.dailyRevYuan != null
          ? '日营收 ' + _ch384aMoney(r.dailyRevYuan) : '日营收暂缺',
        r.rating != null ? '评分 ' + r.rating : ''].filter(Boolean).join('，'),
       r.lastDay ? '上回' + r.lastTxt + '办过' +
         (r.nextTxt ? '，' + r.nextTxt + '之后再办' : '') : '',
      ].filter(Boolean).join('；'));
    html += '<button type="button" data-ch384a-act="sel|' +
      _ch384aEsc(encodeURIComponent(r.id)) +
      '" aria-pressed="' + (active ? 'true' : 'false') + '" style="' +
      _ch384aBtnStyle(false, active) + '">' +
      (active ? '● 正在看这家' : '◆ 看这家') + ' · ' +
      _ch384aEsc(r.name) + '</button>';
    html += '</div>';
  });
  /* 选中门店的完整链条 */
  if (view.sel) {
    html += '<div style="' + _ch384aHeadStyle() + '">☰ ' +
      _ch384aEsc(view.sel.name) + '这一串</div>';
    view.chain.forEach(function (s) {
      html += _ch384aRowHtml(s.label, s.value, '');
      html += '<div style="' + _ch384aSubStyle() + ';padding:2px 0">' +
        _ch384aEsc(s.text) + '</div>';
    });
  }
  view.missing.forEach(function (m) {
    html += '<div style="' + _ch384aSubStyle() + ';padding:2px 0">' +
      _ch384aEsc(m) + '</div>';
  });
  /* 亲手干预 */
  if (view.sel && view.steps) {
    var sel = view.sel;
    html += '<div style="' + _ch384aHeadStyle() + '">¥ 亲手干预 · ' +
      _ch384aEsc(sel.name) + '</div>';
    html += '<div style="margin:4px 0;overflow-wrap:anywhere">' +
      '钱从公司现金出、记在这家店名下；这一笔只记干预本身与当时人心缺口，' +
      '不改满意度与在岗，真留人、真招人仍走人事与招聘那条路，一个月后回看当时与眼下对照。' +
      '</div>';
    _ch384aKinds.forEach(function (kind) {
      var step = view.steps[kind];
      var confirming = _ch384aConfirm.indexOf(kind + ':' + sel.id + ':') === 0;
      html += '<div style="display:flex;flex-wrap:wrap;min-width:0">';
      if (confirming) {
        html += '<span style="flex:1 1 220px;min-width:0;margin:4px 0;' +
          'overflow-wrap:anywhere">真要给' + _ch384aEsc(sel.name) +
          '办' + step.kindName + '吗？一共 ' + _ch384aMoney(step.totalYuan) +
          '，钱从公司现金出。</span>';
        html += '<button type="button" data-ch384a-act="yes|' + kind + '|' +
          _ch384aEsc(encodeURIComponent(sel.id)) + '" style="' +
          _ch384aBtnStyle(false, true) + '">¥ 就这样办</button>';
        html += '<button type="button" data-ch384a-act="no" style="' +
          _ch384aBtnStyle(false, false) + '">✦ 再想想</button>';
      } else {
        html += '<button type="button" data-ch384a-act="ask|' + kind + '|' +
          _ch384aEsc(encodeURIComponent(sel.id)) + '"' +
          (step.can ? '' : ' disabled') + ' style="' +
          _ch384aBtnStyle(!step.can, false) + '">¥ ' + step.kindName +
          ' · ' + _ch384aMoney(step.totalYuan) + '</button>';
      }
      html += '</div>';
      html += '<div style="' + _ch384aSubStyle() + ';padding:2px 0">' +
        step.kindName + '，底钱 ' +
        _ch384aMoney(step.baseYuan) + '、跑动花费 ' +
        _ch384aMoney(step.subYuan) + '；' +
        _ch384aEsc(step.why) + '。</div>';
    });
  }
  /* 一个月回看 */
  html += '<div style="' + _ch384aHeadStyle() + '">☰ 一个月回看</div>';
  html += '<div style="margin:4px 0;overflow-wrap:anywhere">' +
    _ch384aEsc(view.review.text) + '</div>';
  if (view.history.length > 6) {
    html += '<div style="' + _ch384aSubStyle() + ';padding:2px 0">' +
      '流水一共 ' + view.history.length + ' 笔，先摆最近 6 笔，还有 ' +
      (view.history.length - 6) + ' 笔更早的没摆出来。</div>';
  }
  view.history.slice(0, 6).forEach(function (e) {
    html += '<div style="' + _ch384aSubStyle() + ';padding:2px 0">' +
      _ch384aEsc(e.text) + '</div>';
  });
  html += '</div>';
  return html;
}
function chain384aBind(root, rerender) {
  if (!root || !root.querySelectorAll) return;
  var done = function (m) {
    _ch384aMsg = m || '';
    if (typeof rerender === 'function') rerender();
    else if (root) { root.innerHTML = chain384aCardHTML(); chain384aBind(root); }
  };
  root.querySelectorAll('[data-ch384a-act]').forEach(function (b) {
    if (b._ch384aBound) return; /* 同一按钮绑两次会点一次办两遍 */
    b._ch384aBound = true;
    b.addEventListener('click', function () {
      var act = String(b.getAttribute('data-ch384a-act') || '');
      var parts = act.split('|');
      var r = null;
      var decode = function (v) {
        try { return decodeURIComponent(v || ''); } catch (e) { return v || ''; }
      };
      if (act === 'more') {
        _ch384aShowAll = !_ch384aShowAll;
        done('');
        return;
      } else if (parts[0] === 'sel') {
        _ch384aSelId = decode(parts[1]);
        _ch384aConfirm = '';
        done('');
        return;
      } else if (parts[0] === 'ask') {
        r = chain384aHelp(decode(parts[2]), parts[1]);
        if (!r || !r.needConfirm) _ch384aConfirm = '';
      } else if (parts[0] === 'yes') {
        r = chain384aHelp(decode(parts[2]), parts[1], true,
          { founderConfirmed: true });
        _ch384aConfirm = '';
      } else if (act === 'no') {
        _ch384aConfirm = '';
        done('先不办，钱还留在公司现金里，队伍照日常带。');
        return;
      }
      done(r && r.msg);
    });
  });
}
/* 总部总览挂载：整张卡摆到眼前，办完事重画。 */
function chain384aMount(el, rerender) {
  if (!el || typeof document === 'undefined' || !document.createElement) return false;
  var card = document.createElement('div');
  card.className = 'miniCard glass';
  card.style.marginBottom = '12px';
  card.innerHTML = '<h4>人走了怎么传到账上</h4><div id="chain384aCardBox"></div>';
  el.appendChild(card);
  var box = card.querySelector ? card.querySelector('#chain384aCardBox') : null;
  if (!box) return false;
  var draw = function () {
    box.innerHTML = chain384aCardHTML();
    chain384aBind(box, typeof rerender === 'function' ? rerender : draw);
  };
  draw();
  return true;
}
/* ================= 人走了怎么传到账上结束 v3.84 ================= */
