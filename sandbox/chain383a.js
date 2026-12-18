/* ================= 设备坏了怎么传到账上（sandbox/chain383a.js）v3.83 =================
 * 跨系统完整链新一条：把一家店设备老化这件事，从健康
 * 多少一路摆到账上——健康跌破哪条线开始折客、真停机
 * 一天多少营收悬着，出餐要等几分钟、后厨压多少单，
 * 差评占多少、评分多少，这家店一天营收与昨日净利多
 * 少、公司本月利润与现金多少，派维修工驻店排查与备
 * 应急出餐方案两头机会成本摆清，维修工、店长、客人、
 * 总部四方谁连着谁，一张卡看清；老板亲手选一件办，
 * 钱真从公司现金出、留单号凭证；一个月后回看当时与
 * 眼下对照。
 *   ① 链条只读现账守卫：门店名单只窥视门店原格（店
 *      名、业态、店长、座位、店况、评分、今日营收、
 *      昨日营收单量净利），设备健康只窥视设备维保台
 *      账原格的锚（上回管完的健康与日子、按日磨损、
 *      大修完工抬升，与维保那本账同一把尺）；没管过
 *      的店照店况、口碑、生意强度折算，输入有一格读
 *      不到就明说健康暂缺，绝不调会补种子、会清洗的
 *      入口，不拿寻常数冒充、不替别家的账落键。出餐
 *      等待与差评占比守卫读厨房、评价两张卡现成的
 *      账，今日营收没记上照昨日营收摆给它们看并明说
 *      照昨日估，两样都暂缺就不摆；公司本月利润守卫
 *      读成本那张卡。停机折客与停机一天营收是照现行
 *      规矩的折算（健康跌破六十开始折客、至多折八个
 *      百分点，健康低于四十五停机估两天、其余一天），
 *      卡上明说估算、不另扣现金——营收真少多少由门
 *      店日结自己记。哪一环读不到明说暂缺。
 *   ② 亲手干预两件，选一件办：派维修工驻店排查（总
 *      部派维修师傅驻店逐件排查、把隐患与停机预案排
 *      清、店长陪同验收，办事底钱加照这家店日营收算
 *      的跑动花费，封顶），或备应急出餐方案（店长带
 *      后厨把设备停摆时的应急菜单、出餐分流与安抚客
 *      人先演练一遍，底钱加照日营收算的花费，封
 *      顶）。先问一句、确认了才真办。钱只从公司现金
 *      一处出（misc 科目、挂这家店号），单号凭证留一
 *      笔。这一笔只记干预本身与办时快照：当时健康、
 *      日营收、单量、出餐等待、差评占比、评分，往后
 *      回看与眼下对照。不改设备健康（巡检保养、大修
 *      换件仍走设备维保那条路）、不改营收与评分，同
 *      一笔钱不在两处算；不保证设备往后不坏，没被选
 *      中的店一分一毫不动。设备还健康（七十以上）不
 *      花这笔钱，日常巡检就够。
 *   ③ 防重复花钱：同一家店隔三十天再办下一回（两件
 *      合算冷却）。健康或日营收暂缺、这家店没在营
 *      业、设备还健康、现金不够，整笔不动并明说为什
 *      么。大额另过既有重大事项核对，没确认之前一分
 *      钱不动。
 *   ④ 一个月回看只读现账：每笔记录办时各环读数对眼
 *      下同一家店各环读数，满没满一个月、哪天回看摆
 *      明；近一个月与再往前一个月办过几回、共花多少
 *      对照。只看变化、不把变化都算到这一笔头上。不
 *      另记一份账。
 * 状态挂 GAME.state.cross.chain383a（随全量克隆进存
 * 档，格式仍为 1），懒种子：只看卡、看链条、选店都
 * 不落键，第一次真确认干预才落键；旧档没有这一格照
 * 常打开，开局零变化。读档清洗只认白名单字段：记录
 * 须种类对、店号样子对、办时健康在七十以下、日营收
 * 为正、办事花费照规矩重算对平、单号样子对且单号里
 * 的日子与记录日子对得上、日子不在往后，重复单号只
 * 留一笔；先按日子新旧排好再留最近六十笔，公司流水
 * 里对得上凭证的先留，假记录挤不掉真记录；同一家店
 * 挨得比三十天还近的后到记录不留；每家上回日子与次
 * 数一律由留下的记录现算，单独塞进来的假日子不算
 * 数、堵不了真干预。文案只写游戏世界里的事，日期一
 * 律年月日，按钮不小于 44px、带字带形，深玻璃面板
 * 浮在城市之上；行与按钮都能折行、不写死不换行，窄
 * 处也不重叠不裁切。
 * 集成（集成组）：
 *   - 拼版清单加本文件一块，并同步 twin 仓库 sandbox/
 *     镜像再拼版；排在 supplier382.js 之后（门店名单、
 *     维保台账、厨房与评价两张卡都守卫读取，未拼入也
 *     不报错：读不到明说暂缺，干预会被婉拒、零副作
 *     用）。区块头尾标记见文件首尾两行；加块时同步把
 *     前一区块的 end 改成本文件区块头，本文件区块 end
 *     写后一区块头；
 *   - 挂载：总部总览加独立容器 chain383aBox，再
 *     chain383aMount(容器) 一行（第二个参数可给整页
 *     重画回调，不给则卡内自重画）；或
 *     chain383aCardHTML() 摆卡 + chain383aBind(root,
 *     rerender) 绑按钮；
 *   - 读档后调 chain383aRestore(存档里的
 *     cross.chain383a，旧档传 undefined 清残留），与
 *     supplier382Restore 同处调用，save.js 照同法加一
 *     行 chain383a（函数不在场时走 _saveForceSubkey
 *     兜底）。只读看现状调 chain383aView()（可传店 id
 *     选一家）。动作入口：chain383aHelp(店id,
 *     'dispatch'|'backup') 先问一句、chain383aHelp(店
 *     id, 种类, true) 确认真办，或统一走
 *     chain383aAct('dispatch'|'backup', 店id,
 *     confirmed)。
 * 函数名查重：chain383a / _ch383a 前缀在 sandbox 内无
 * 重名（2026-12-17 grep 核过，node_modules 除外）。 */
var _ch383aParams = {
  coolDays: 30,           /* 同一家店隔这么久再办下一回 */
  windowDays: 30,         /* 回看对照：近一个月对再往前一个月 */
  entryCap: 60,           /* 干预记录留最近这么多笔 */
  healthLine: 70,         /* 健康到这条线以上不花这笔钱 */
  faultLine: 60,          /* 健康跌破这条线开始折客（与维保同规矩） */
  faultSlope: 0.002,      /* 健康每低一点来客少千分之二 */
  faultFloor: 0.92,       /* 折客至多八个百分点 */
  decayPerDay: 0.15,      /* 管过之后设备按日磨损（与维保同规矩） */
  dispatch: { baseYuan: 2400, revPct: 0.12, capYuan: 12000 },
  backup: { baseYuan: 1200, revPct: 0.06, capYuan: 6000 },
  topRows: 8,             /* 卡上摆健康最差的这么多家 */
};
var _ch383aKinds = ['dispatch', 'backup'];
var _ch383aKindNames = { dispatch: '派维修工驻店排查', backup: '备应急出餐方案' };
var _ch383aSelId = '';    /* 卡上点选的门店，只存页面变量 */
var _ch383aMsg = '';
var _ch383aConfirm = '';  /* 先问一句时记下种类与门店，只记在眼前 */
var _ch383aShowAll = false; /* 排行展开全部家店，只存页面变量 */

/* ---------- 小工具 ---------- */
function _ch383aEsc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
  });
}
function _ch383aNum(v, lo, hi, dft) {
  var n = +v;
  if (!isFinite(n)) return dft;
  return Math.max(lo, Math.min(hi, n));
}
function _ch383aRound1(n) { return Math.round((+n || 0) * 10) / 10; }
function _ch383aDay() {
  try {
    var d = +GAME.state.time.day;
    if (isFinite(d) && d >= 1 && d <= 100000) return Math.floor(d);
  } catch (e) {}
  try { return (typeof gDay !== 'undefined' && isFinite(+gDay)) ? Math.floor(+gDay) : 214; }
  catch (e) { return 214; }
}
/* 日历锚点：第 1 天 = 2026年5月4日（store.js 唯一来源） */
function _ch383aDate(day) {
  try { if (typeof fmtDate === 'function') return fmtDate(day); } catch (e) {}
  var dt = new Date(2026, 4, 4 + (Math.floor(day) - 1));
  return dt.getFullYear() + '年' + (dt.getMonth() + 1) + '月' + dt.getDate() + '日';
}
function _ch383aYmd(day) {
  var dt = new Date(2026, 4, 4 + (Math.floor(day) - 1));
  try { if (typeof gameDate === 'function') dt = gameDate(day); } catch (e) {}
  return dt.getFullYear() + String(dt.getMonth() + 1).padStart(2, '0') +
    String(dt.getDate()).padStart(2, '0');
}
function _ch383aMoney(yuan) {
  var n = Math.round(+yuan || 0);
  return (n < 0 ? '-¥' : '¥') + Math.abs(n).toLocaleString('zh-CN');
}
function _ch383aState() {
  try {
    return (typeof GAME !== 'undefined' && GAME && GAME.state &&
      typeof GAME.state === 'object') ? GAME.state : null;
  } catch (e) { return null; }
}
function _ch383aIsObj(v) { return !!v && typeof v === 'object' && !Array.isArray(v); }
/* 账上读到的数：是有限数才认，读不到返回 null（暂缺，不编） */
function _ch383aReadNum(v, lo, hi) {
  if (typeof v !== 'number' || !isFinite(v)) return null;
  if (v < lo || v > hi) return null;
  return v;
}
function _ch383aCash() {
  var st = _ch383aState();
  var c = st && st.money ? st.money.cash : null;
  return (typeof c === 'number' && isFinite(c)) ? c : null;
}
function _ch383aReject(reason, msg, extra) {
  var r = { ok: false, reason: reason, msg: msg };
  if (extra) Object.keys(extra).forEach(function (k) { r[k] = extra[k]; });
  _ch383aMsg = msg;
  return r;
}
function _ch383aKindId(v) {
  if (_ch383aKinds.indexOf(v) >= 0) return v;
  var hit = null;
  _ch383aKinds.forEach(function (k) {
    if (_ch383aKindNames[k] === v) hit = k;
  });
  return hit;
}
function _ch383aBadId(id) {
  return id == null || String(id) === '' || String(id) === '__proto__' ||
    String(id) === 'constructor' || String(id) === 'prototype';
}
/* 办事花费：底钱加照日营收算的跑动花费，封顶；清洗时
 * 照同一规矩重算对平。 */
function _ch383aCost(kind, dailyRevYuan) {
  var kp = _ch383aParams[kind];
  var rev = Math.max(0, Math.round(+dailyRevYuan || 0));
  var sub = Math.round(rev * kp.revPct / 100) * 100;
  var total = Math.min(kp.capYuan, kp.baseYuan + sub);
  return { baseYuan: kp.baseYuan, subYuan: total - kp.baseYuan,
    totalYuan: total };
}
/* 故障折客：健康跌破六十开始折、至多折八个百分点，与
 * 设备维保那本账同一把尺，只折算摆数、不另扣现金。 */
function _ch383aFaultFactor(health) {
  var P = _ch383aParams;
  if (health == null || health >= P.faultLine) return 1;
  return Math.round(Math.max(P.faultFloor,
    1 - (P.faultLine - health) * P.faultSlope) * 10000) / 10000;
}
function _ch383aRiskWord(health) {
  if (health == null) return '健康暂缺';
  if (health >= 85) return '运转顺畅';
  if (health >= 70) return '运转正常';
  if (health >= 60) return '有点老化';
  if (health >= 45) return '故障风险高';
  return '随时可能停摆';
}
/* 总部运营牵头人：读总部名单里运营管理中心那位，读不
 * 到就只说总部运营，不编人名。 */
function _ch383aOpsName() {
  try {
    if (typeof DEPTS !== 'undefined' && Array.isArray(DEPTS)) {
      for (var i = 0; i < DEPTS.length; i++) {
        if (DEPTS[i] && DEPTS[i].id === 'ops' && DEPTS[i].lead) {
          var name = String(DEPTS[i].lead).split('·')[0].trim();
          if (name) return name.slice(0, 24);
        }
      }
    }
  } catch (e) {}
  return '';
}

/* ---------- 状态：懒种子只看不落键、坏档清洗 ---------- */
function _ch383aHasState() {
  try {
    return !!(typeof GAME !== 'undefined' && GAME.state && GAME.state.cross &&
      GAME.state.cross.chain383a &&
      typeof GAME.state.cross.chain383a === 'object' &&
      !Array.isArray(GAME.state.cross.chain383a));
  } catch (e) { return false; }
}
function _ch383aBlank(today) {
  var stores = {};
  try { Object.setPrototypeOf(stores, null); } catch (e) {}
  return { v: 1, seq: 0, engagedDay: today, stores: stores, entries: [], agg: [] };
}
function _ch383aNextSeq(st0) {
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
 * 件、当时健康与日营收多少；清洗留记录时这类先留。 */
function _ch383aJournalVerified() {
  var hits = [];
  var st = _ch383aState();
  var journal = st && st.money ? st.money.journal : null;
  if (!Array.isArray(journal)) return hits;
  journal.forEach(function (e) {
    if (!e || typeof e !== 'object') return;
    var memo = String(e.memo || '');
    var kind = memo.indexOf('派维修工驻店排查 ') === 0 ? 'dispatch'
      : memo.indexOf('备应急出餐方案 ') === 0 ? 'backup' : '';
    if (!kind) return;
    var m = /EQ-(\d{8})-(\d{3,9})(?!\d)/.exec(memo);
    if (!m) return;
    var hM = / 健康 ([\d.]+) 日营收 ¥([\d,]+)（单号 /.exec(memo);
    var biz = (e.bizRef && typeof e.bizRef === 'object' &&
      !Array.isArray(e.bizRef)) ? e.bizRef : null;
    if (!biz || biz.type !== 'chain383a' || biz.id == null) return;
    hits.push({
      docNo: m[0], kind: kind,
      day: Math.floor(_ch383aNum(e.day, 0, 100000, 0)),
      amountYuan: Math.round(-_ch383aNum(e.amountC, -10000000000000, 0, 0) / 100),
      health: hM ? +hM[1] : null,
      dailyRevYuan: hM ? +hM[2].replace(/,/g, '') : 0,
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
    if (!biz || biz.type !== 'chain383a' || biz.id == null) return;
    var amt = _ch383aNum(e.amountC, 0, 10000000000000, 0);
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
function _ch383aJournalCovered(day) {
  var st = _ch383aState();
  var money = st && _ch383aIsObj(st.money) ? st.money : null;
  if (!money || !Array.isArray(money.journal)) return false;
  try {
    if (typeof LEDGER === 'undefined' || !LEDGER ||
        typeof LEDGER.post !== 'function') return false;
  } catch (e) { return false; }
  var dropped = +money.journalDroppedDay;
  return !(isFinite(dropped) && dropped >= day);
}
/* 坏档清洗：只认白名单字段。记录须种类对、店号样子
 * 对、办时健康在七十以下、日营收为正、办事花费照规
 * 矩重算对平、单号样子对且单号里的日子与记录日子对
 * 得上、日子不在往后。合格记录先全筛出来再排新旧截
 * 断，前面堆多少垃圾也挤不掉真记录；重复单号在流水
 * 验真排序之后才去重，同单号优先留流水对得上的那
 * 笔。同一家店挨得比三十天还近的后到记录不留；每家
 * 上回日子与次数由留下的记录现算，单独塞的假日子不
 * 算数。只清洗已有状态，不给旧档添格。 */
function _ch383aClean(st) {
  if (!st || typeof st !== 'object' || Array.isArray(st)) return null;
  var today = _ch383aDay();
  var P = _ch383aParams;
  var hits = _ch383aJournalVerified();
  var entries = [];
  (Array.isArray(st.entries) ? st.entries : [])
    .forEach(function (o) {
      if (!o || typeof o !== 'object' || Array.isArray(o)) return;
      var kind = _ch383aKindId(o.kind);
      if (!kind || _ch383aBadId(o.storeId)) return;
      var health = _ch383aReadNum(o.healthBefore, 0, 100);
      if (health == null || health >= P.healthLine) return;
      health = _ch383aRound1(health);
      var dailyRev = Math.round(_ch383aNum(o.dailyRevBefore, 0, 100000000, 0));
      if (!(dailyRev > 0)) return;
      var cost = _ch383aCost(kind, dailyRev);
      if (Math.round(_ch383aNum(o.baseYuan, 0, 1e12, 0)) !== cost.baseYuan ||
          Math.round(_ch383aNum(o.subYuan, 0, 1e12, 0)) !== cost.subYuan ||
          Math.round(_ch383aNum(o.totalYuan, 0, 1e12, 0)) !== cost.totalYuan) return;
      var opt = function (v, lo, hi, round1) {
        if (v == null) return null;
        var n = _ch383aReadNum(v, lo, hi);
        if (n == null) return undefined;
        return round1 ? _ch383aRound1(n) : Math.round(n);
      };
      var orders = opt(o.ordersBefore, 0, 1000000, false);
      var wait = opt(o.waitBefore, 0, 1000, false);
      var bad = opt(o.badPctBefore, 0, 100, true);
      var rating = opt(o.ratingBefore, 0, 5, true);
      if (orders === undefined || wait === undefined ||
          bad === undefined || rating === undefined) return;
      var day = Math.round(_ch383aNum(o.day, 0, 100000, 0));
      if (!(day >= 1) || day > today) return;
      var docNo = String(o.docNo || '');
      var m = /^EQ-(\d{8})-(\d{3,9})$/.exec(docNo);
      if (!m || m[1] !== _ch383aYmd(day)) return;
      entries.push({
        id: 'chain383a-' + (+m[2]), docNo: docNo, kind: kind,
        kindName: _ch383aKindNames[kind],
        storeId: String(o.storeId),
        storeName: String(o.storeName || '门店').slice(0, 60),
        healthBefore: health, dailyRevBefore: dailyRev,
        ordersBefore: orders, waitBefore: wait,
        badPctBefore: bad, ratingBefore: rating,
        baseYuan: cost.baseYuan, subYuan: cost.subYuan,
        totalYuan: cost.totalYuan,
        day: day, basis: String(o.basis || '').slice(0, 240),
        seqNo: +m[2], verified: false,
      });
    });
  /* 公司流水一笔只认一笔记录：认领绑流水上的 bizRef
   * （店号对上）加单号、日子、金额、摘要里的种类、健
   * 康与日营收，假记录换一家、换个种类抢不到真记录那
   * 笔流水；认领次序按记录内容定死，不靠存档里摆的先
   * 后。 */
  entries.slice().sort(function (a, b) {
    if (a.seqNo !== b.seqNo) return a.seqNo - b.seqNo;
    var ja = JSON.stringify(a), jb = JSON.stringify(b);
    return ja < jb ? -1 : ja > jb ? 1 : 0;
  }).forEach(function (e) {
    for (var i = 0; i < hits.length; i++) {
      if (!hits[i].refunded && hits[i].docNo === e.docNo && hits[i].day === e.day &&
          hits[i].amountYuan === e.totalYuan &&
          hits[i].bizId === e.storeId && hits[i].kind === e.kind &&
          hits[i].health === e.healthBefore &&
          hits[i].dailyRevYuan === e.dailyRevBefore) {
        hits.splice(i, 1);
        e.verified = true;
        break;
      }
    }
  });
  entries = entries.filter(function (e) {
    return e.verified || !_ch383aJournalCovered(e.day);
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
  var _st425 = _ch383aState();
  var _mo425 = _st425 && _ch383aIsObj(_st425.money) ? _st425.money : null;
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
      Math.round(_ch383aNum(st.engagedDay, 0, 100000, 0))),
    stores: storeRecs, entries: entries, agg: _agg425,
  };
}
function _ch383aPeek() {
  if (!_ch383aHasState()) return null;
  try {
    var clean = _ch383aClean(GAME.state.cross.chain383a);
    if (clean) GAME.state.cross.chain383a = clean;
    return clean;
  } catch (e) { return null; }
}
function _ch383aEnsure() {
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return null;
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object' ||
      Array.isArray(GAME.state.cross)) {
    GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  if (!_ch383aHasState()) GAME.state.cross.chain383a = _ch383aBlank(_ch383aDay());
  return _ch383aPeek();
}
/* 读档后以存档为准：传存档里的 chain383a，旧档传
 * undefined 删掉残留，不串档。 */
function chain383aRestore(saved) {
  if (arguments.length === 0) return _ch383aPeek();
  _ch383aMsg = ''; _ch383aConfirm = ''; _ch383aSelId = '';
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return null;
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object' ||
      Array.isArray(GAME.state.cross)) {
    GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  if (saved && typeof saved === 'object' && !Array.isArray(saved)) {
    GAME.state.cross.chain383a =
      _ch383aClean(JSON.parse(JSON.stringify(saved)));
  } else {
    delete GAME.state.cross.chain383a;
  }
  return _ch383aPeek();
}

/* ---------- 读现账（只读，不落键、不替别家的账落键） ---------- */
/* 门店名单原格窥视：账还没摆上桌返回 null 明说暂缺。 */
function _ch383aStores() {
  var st = _ch383aState();
  var list = st && _ch383aIsObj(st.stores) && Array.isArray(st.stores.list)
    ? st.stores.list : null;
  if (!list) return null;
  return list.filter(function (s) {
    return _ch383aIsObj(s) && !_ch383aBadId(s.id);
  }).slice(0, 1000);
}
function _ch383aOpen(s) {
  return !s.status || s.status === '营业中';
}
/* 设备健康：先窥视维保台账原格的锚（上回管完的健康按
 * 日磨损、大修到了完工日抬升），没管过的照店况、口
 * 碑、生意强度折算（与维保同一把尺）；输入有一格读不
 * 到就返回 null 明说暂缺，不拿寻常数冒充。 */
function _ch383aHealth(s, today) {
  var st = _ch383aState();
  var eq = st && _ch383aIsObj(st.cross) && _ch383aIsObj(st.cross.equipops)
    ? st.cross.equipops : null;
  var rec = eq && _ch383aIsObj(eq.stores) ? eq.stores[String(s.id)] : null;
  if (_ch383aIsObj(rec)) {
    var anchor = _ch383aReadNum(rec.health, 0, 98);
    var anchorDay = _ch383aReadNum(rec.healthDay, 1, 100000);
    if (anchor != null && anchorDay != null && anchorDay <= today) {
      var h = anchor - _ch383aParams.decayPerDay * (today - anchorDay);
      var oh = _ch383aIsObj(rec.overhaul) ? rec.overhaul : null;
      if (oh) {
        var doneDay = _ch383aReadNum(oh.doneDay, 1, 100000);
        var gain = _ch383aReadNum(oh.gain, 0, 35);
        if (doneDay != null && gain != null && today >= doneDay) h += gain;
      }
      return { health: _ch383aRound1(_ch383aNum(h, 5, 98, anchor)),
        src: '维保台账', lastCareDay: _ch383aReadNum(rec.lastCareDay, 1, 100000) };
    }
  }
  var cond = _ch383aReadNum(s.health, 0, 100);
  var rating = _ch383aReadNum(s.rating, 0, 5);
  var rev = _ch383aReadNum(s.revenue, 0, 100000000);
  var area = _ch383aReadNum(s.area, 1, 100000);
  if (cond == null || rating == null || rev == null || area == null) {
    return { health: null, src: '', lastCareDay: null };
  }
  var intensity = rev / area;
  var wear = intensity > 45 ? 3 : intensity > 35 ? 2 : intensity > 25 ? 1 : 0;
  var seed = 0;
  var idNum = +s.id;
  if (isFinite(idNum)) seed = ((Math.round(idNum) * 37) % 7) - 3;
  else {
    var str = String(s.id), acc = 0;
    for (var i = 0; i < str.length; i++) acc += str.charCodeAt(i) * (i + 1);
    seed = (acc % 7) - 3;
  }
  var base = cond + Math.round((rating - 4.2) * 5) - wear + seed;
  return { health: Math.round(_ch383aNum(base, 8, 97, cond)),
    src: '店况口碑生意强度折算', lastCareDay: null };
}
/* 出餐等待与差评：守卫读厨房、评价两张卡现成的账；今
 * 日营收没记上照昨日营收摆给它们看（不改原账）并标
 * 明，两样营收都暂缺就不摆，免得拿估的冒充现账。 */
function _ch383aKitchenReview(s, today, todayRev, lastRev) {
  var out = { waitMin: null, kitchenQueue: null, bottleneckName: '',
    reviews: null, badPct: null, approx: false };
  if (!_ch383aOpen(s)) return out;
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
        var w = _ch383aReadNum(kv.waitMin, 0, 1000);
        var q = _ch383aReadNum(kv.kitchenQueue, 0, 100000);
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
        var r = _ch383aReadNum(rv.reviews, 0, 1000000);
        var b = _ch383aReadNum(rv.badPct, 0, 100);
        out.reviews = r == null ? null : Math.round(r);
        out.badPct = b == null ? null : _ch383aRound1(b);
      }
    }
  } catch (e) {}
  return out;
}
/* 公司本月利润：守卫读成本那张卡的公司口径，读不到明
 * 说暂缺，不编利润。 */
function _ch383aCompanyProfit() {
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
/* 一家店眼下这一串：健康→停机产能→出餐等待→差评口
 * 碑→营收利润现金。读不到的留 null，卡上明说暂缺。 */
function _ch383aRow(s, today) {
  var ld = _ch383aIsObj(s.lastDay) ? s.lastDay : {};
  var todayRev = _ch383aReadNum(s.revenue, 0, 100000000);
  var lastRev = _ch383aReadNum(ld.revenue, 0, 100000000);
  var dailyRev = lastRev > 0 ? Math.round(lastRev)
    : todayRev > 0 ? Math.round(todayRev) : null;
  var dailyRevSrc = lastRev > 0 ? '昨日结算' : todayRev > 0 ? '今日' : '';
  var ordersRaw = lastRev > 0 ? _ch383aReadNum(ld.orders, 0, 1000000)
    : _ch383aReadNum(s.todayCust, 0, 1000000);
  var orders = ordersRaw > 0 ? Math.round(ordersRaw) : null;
  var netProfit = _ch383aReadNum(ld.netProfit, -100000000, 100000000);
  var rating = _ch383aReadNum(s.rating, 0, 5);
  var hh = _ch383aHealth(s, today);
  var health = hh.health;
  var factor = _ch383aFaultFactor(health);
  var kr = _ch383aKitchenReview(s, today, todayRev, lastRev);
  var row = {
    id: String(s.id), rawId: s.id,
    name: String(s.name || '没名字的店').slice(0, 60),
    city: String(s.city || '').slice(0, 20),
    kind: String(s.kind || '').slice(0, 20),
    mgr: String(s.mgr || '').trim().slice(0, 24),
    open: _ch383aOpen(s),
    status: String(s.status || '营业中').slice(0, 20),
    seats: (function () {
      var n = _ch383aReadNum(s.seats, 1, 100000);
      return n == null ? null : Math.floor(n);
    })(),
    health: health, healthSrc: hh.src,
    lastCareDay: hh.lastCareDay,
    lastCareTxt: hh.lastCareDay ? _ch383aDate(hh.lastCareDay) : '',
    riskWord: _ch383aRiskWord(health),
    faultFactor: health == null ? null : factor,
    lostPct: health == null ? null : _ch383aRound1((1 - factor) * 100),
    lostRevDayYuan: health != null && dailyRev != null
      ? Math.round(dailyRev * (1 - factor)) : null,
    downtimeDays: health == null ? null : health < 45 ? 2 : 1,
    downtimeRevYuan: health != null && dailyRev != null
      ? dailyRev * (health < 45 ? 2 : 1) : null,
    waitMin: kr.waitMin, kitchenQueue: kr.kitchenQueue,
    bottleneckName: kr.bottleneckName, kitchenApprox: kr.approx,
    reviews: kr.reviews, badPct: kr.badPct,
    rating: rating == null ? null : _ch383aRound1(rating),
    dailyRevYuan: dailyRev, dailyRevSrc: dailyRevSrc,
    orders: orders,
    ticketYuan: dailyRev != null && orders > 0
      ? Math.round(dailyRev / orders) : null,
    netProfitYuan: netProfit == null ? null : Math.round(netProfit),
    helpCount: 0, lastDay: 0, lastTxt: '', nextDay: 0, nextTxt: '',
    missing: [],
  };
  if (health == null) row.missing.push('设备健康');
  if (dailyRev == null) row.missing.push('日营收');
  if (row.waitMin == null) row.missing.push('出餐等待');
  if (row.badPct == null) row.missing.push('差评占比');
  if (row.netProfitYuan == null) row.missing.push('昨日净利');
  return row;
}

/* 干预一回的账：照日营收算办事花费，能不能办、为什么
 * 不能，都在这里说清。 */
function _ch383aStep(row, kind, today, cash) {
  var cost = row && row.dailyRevYuan > 0
    ? _ch383aCost(kind, row.dailyRevYuan)
    : { baseYuan: _ch383aParams[kind].baseYuan, subYuan: 0, totalYuan: 0 };
  var why = '';
  if (!row) why = '没认出这是哪家店';
  else if (!row.open) {
    why = row.name + '眼下没在营业，设备停着，等开起来再办';
  } else if (row.health == null) {
    why = row.name + '设备健康的账暂缺，先把店况记进来，不凭空花钱';
  } else if (row.health >= _ch383aParams.healthLine) {
    why = row.name + '设备健康约 ' + row.health + '（' + row.riskWord +
      '），眼下' + _ch383aKindNames[kind] + '是白花钱，日常巡检就够了';
  } else if (!(row.dailyRevYuan > 0)) {
    why = row.name + '日营收暂缺，这笔钱照什么算先定不了，等账记进来再办';
  } else if (row.nextDay > today) {
    why = '上回' + row.lastTxt + '刚给这家店办过，' +
      row.nextTxt + '之后再办下一回';
  } else if (cash == null) why = '公司现金的账还没对上，先不办';
  else if (cash < cost.totalYuan) {
    why = '这一回要花 ' + _ch383aMoney(cost.totalYuan) +
      '，公司现金只有 ' + _ch383aMoney(cash) + '，还差 ' +
      _ch383aMoney(cost.totalYuan - cash);
  }
  return {
    kind: kind, kindName: _ch383aKindNames[kind],
    baseYuan: cost.baseYuan, subYuan: cost.subYuan,
    totalYuan: cost.totalYuan,
    can: !why, why: why || '现在就可以办',
  };
}
/* 选中门店的链条逐环摆：每一环读数与一句话，读不到明
 * 说暂缺；机会成本与四方关系各占一环。 */
function _ch383aChain(row, group, opsName) {
  var steps = [];
  if (!row) return steps;
  var opsTxt = opsName
    ? '总部运营（运营管理中心' + opsName + '牵头）' : '总部运营';
  var mgrTxt = row.mgr ? '店长' + row.mgr : '这家店的店长';
  /* 一、设备健康 */
  var healthText;
  if (row.health == null) {
    healthText = row.name + '设备健康暂缺：维保台账里没管过这家，' +
      '店况、评分、营收、面积也没记全，折算不出来，不编健康；' +
      '店况记进来这里就会摆出来。';
  } else {
    healthText = row.name + '设备健康约 ' + row.health + '（' +
      row.riskWord + '，' + row.healthSrc + '）' +
      (row.lastCareTxt ? '，上回巡检保养是' + row.lastCareTxt : '') +
      '。' + (row.health >= 70
        ? '灶台冷柜排烟都还顺，客人那头感觉不到设备。'
        : row.health >= 60
          ? '已经有点老化，忙时最容易掉链子：火力跟不上、冷柜温度飘，' +
            '出餐先慢下来。'
          : row.health >= 45
            ? '故障风险已经高了，哪天高峰期灶台或冷柜停摆，' +
              '后厨就得靠剩余设备硬撑。'
            : '随时可能停摆，真在饭点坏一件关键设备，' +
              '这家店当天的生意就悬了。');
  }
  steps.push({ key: 'health', label: '一、设备健康多少',
    known: row.health != null,
    value: row.health == null ? '暂缺'
      : '健康 ' + row.health + ' · ' + row.riskWord,
    text: healthText });
  /* 二、停机产能 */
  var capText;
  if (row.health == null) {
    capText = '健康暂缺，停机折客多少、一天多少营收悬着先算不了，不拿零冒充。';
  } else if (row.lostPct > 0) {
    capText = '照现行规矩，健康跌破六十就开始折客：这家眼下约折 ' +
      row.lostPct + '% 的来客' +
      (row.lostRevDayYuan != null
        ? '，照日营收 ' + _ch383aMoney(row.dailyRevYuan) + ' 折算一天约 ' +
          _ch383aMoney(row.lostRevDayYuan) + ' 营收悬着（估算，' +
          '真少多少由日结记）' : '，日营收暂缺，折多少钱先算不了') +
      '。真停机修理估 ' + row.downtimeDays + ' 天' +
      (row.downtimeRevYuan != null
        ? '，约 ' + _ch383aMoney(row.downtimeRevYuan) +
          ' 营收要受影响（估算，不另扣现金）' : '') +
      '。产能先掉，客人等不及走掉，营收跟着掉。';
  } else {
    capText = '健康还在六十以上，照现行规矩还不折客；' +
      '真停机修理估 ' + row.downtimeDays + ' 天' +
      (row.downtimeRevYuan != null
        ? '，约 ' + _ch383aMoney(row.downtimeRevYuan) +
          ' 营收要受影响（估算，不另扣现金）' : '，日营收暂缺，' +
          '多少钱先算不了') +
      '。拖到跌破六十，来客就开始一截一截往下掉。';
  }
  steps.push({ key: 'capacity', label: '二、停机产能掉多少',
    known: row.health != null,
    value: row.health == null ? '暂缺'
      : row.lostPct > 0 ? '约折客 ' + row.lostPct + '%' : '还不折客',
    text: capText });
  /* 三、出餐等待 */
  var waitText;
  if (row.waitMin == null) {
    waitText = row.name + '出餐等待暂缺：' +
      (row.open ? '今日昨日营收都没记上，厨房那头估不出来' : '眼下没在营业') +
      '，不编分钟数；营收记进来这里就会摆出来。';
  } else {
    waitText = row.name + '高峰出餐约等 ' + row.waitMin + ' 分钟' +
      (row.kitchenApprox ? '（今日营收还没记上，照昨日营收估）' : '') +
      (row.kitchenQueue != null
        ? '，后厨压着约 ' + row.kitchenQueue + ' 单' : '') +
      (row.bottleneckName ? '，' + row.bottleneckName + '那道最堵' : '') +
      '。' + (row.health != null && row.health < 60
        ? '设备已经在折客了，再叠上等待，客人等不及走掉的只会更多；' +
          '关键设备一停，等待立刻翻着涨。'
        : row.waitMin >= 20
          ? '等待已经不短，设备再出岔子，压单和等待一起涨。'
          : '等待还压得住，设备真停摆时这一环最先被顶穿。');
  }
  steps.push({ key: 'wait', label: '三、出餐要等多久',
    known: row.waitMin != null,
    value: row.waitMin == null ? '暂缺' : '约等 ' + row.waitMin + ' 分钟',
    text: waitText });
  /* 四、差评口碑 */
  var reviewText;
  if (row.badPct == null && row.rating == null) {
    reviewText = row.name + '差评与评分都暂缺，不编口碑；' +
      '评价记进来这里就会摆出来。';
  } else {
    reviewText = row.name +
      (row.rating != null ? '评分 ' + row.rating + ' 分' : '评分暂缺') +
      (row.badPct != null
        ? '，评价里差评约占 ' + row.badPct + '%' +
          (row.reviews != null ? '（约 ' + row.reviews + ' 条评价）' : '')
        : '，差评占比暂缺') +
      '。' + (row.waitMin != null && row.waitMin >= 15
        ? '等得久是差评的大头，设备停摆把等待顶上去，差评跟着涨，' +
          '评分掉下来又劝退下一批客人。'
        : '设备真坏在饭点，等待与出品一起出岔子，差评先涨、评分后掉，' +
          '口碑这笔账比修机器的钱还难补。');
  }
  steps.push({ key: 'review', label: '四、差评与口碑',
    known: row.badPct != null || row.rating != null,
    value: row.rating != null ? '评分 ' + row.rating
      : row.badPct != null ? '差评约 ' + row.badPct + '%' : '暂缺',
    text: reviewText });
  /* 五、营收利润现金 */
  var moneyText;
  if (row.dailyRevYuan == null) {
    moneyText = row.name + '日营收暂缺，设备坏了传到账上多少先算不了；' +
      '公司现金眼下 ' +
      (group.cashYuan == null ? '暂缺' : _ch383aMoney(group.cashYuan)) +
      '。营收记进来这里就会摆出来。';
  } else {
    moneyText = row.name + '日营收约 ' + _ch383aMoney(row.dailyRevYuan) +
      '（' + row.dailyRevSrc + '）' +
      (row.orders != null
        ? '、约 ' + row.orders + ' 单' +
          (row.ticketYuan != null
            ? '、客单约 ' + _ch383aMoney(row.ticketYuan) : '')
        : '，单量暂缺') +
      (row.netProfitYuan != null
        ? '，昨日净利 ' + _ch383aMoney(row.netProfitYuan)
        : '，昨日净利暂缺') +
      (row.lostRevDayYuan > 0
        ? '。眼下折客那截一天约 ' + _ch383aMoney(row.lostRevDayYuan) +
          '，先吃营收、再吃利润，修机器的钱还要从现金出' : '') +
      '。公司现金眼下 ' +
      (group.cashYuan == null ? '暂缺' : _ch383aMoney(group.cashYuan)) +
      (group.companyProfit
        ? '，' + (group.companyProfit.ymTxt || '本月') + '公司利润约 ' +
          _ch383aMoney(group.companyProfit.profitYuan)
        : '，公司本月利润暂缺') +
      '。一家店设备拖着不修，账上先少营收、再少利润、最后现金被' +
      '抢修和补偿一起顶住。';
  }
  steps.push({ key: 'money', label: '五、营收利润与现金',
    known: row.dailyRevYuan != null,
    value: row.dailyRevYuan == null ? '暂缺'
      : '日营收 ' + _ch383aMoney(row.dailyRevYuan),
    text: moneyText });
  /* 六、机会成本 */
  var dispCost = row.dailyRevYuan > 0
    ? _ch383aCost('dispatch', row.dailyRevYuan).totalYuan : null;
  var backCost = row.dailyRevYuan > 0
    ? _ch383aCost('backup', row.dailyRevYuan).totalYuan : null;
  var oppText;
  if (dispCost == null || row.health == null) {
    oppText = '健康或日营收暂缺，派人排查与备应急方案哪头划算先算不了；' +
      '现金先留在公司账上，等账记进来再比。';
  } else if (row.health >= _ch383aParams.healthLine) {
    oppText = '设备还健康，派维修工驻店排查要花 ' + _ch383aMoney(dispCost) +
      '、备应急出餐方案 ' + _ch383aMoney(backCost) +
      '，眼下都是白花钱；现金留着，等健康跌下来再比。';
  } else {
    oppText = '派维修工驻店排查眼下要花 ' + _ch383aMoney(dispCost) +
      '，现金先出去这一截，换的是隐患逐件排清、停机预案先定好；' +
      '备应急出餐方案花 ' + _ch383aMoney(backCost) +
      '，便宜些，设备真停摆时后厨不乱、客人有人安抚。什么都不办' +
      (row.lostRevDayYuan > 0
        ? '，折客那截一天约 ' + _ch383aMoney(row.lostRevDayYuan) +
          ' 照样悬着' : '') +
      (row.downtimeRevYuan != null
        ? '，真停机约 ' + _ch383aMoney(row.downtimeRevYuan) +
          ' 营收受影响（估算）' : '') +
      '；排查费跟这家店一天营收比约是 ' +
      _ch383aRound1(dispCost / row.dailyRevYuan * 100) +
      '%。哪头划算，看健康多低、等待多长、差评多重、现金眼下紧不紧。' +
      '真要修机器仍走设备维保那条路，这一笔不重复算。';
  }
  steps.push({ key: 'opportunity', label: '六、派人排查还是备应急方案',
    known: dispCost != null && row.health != null,
    value: row.downtimeRevYuan != null
      ? '停机约悬 ' + _ch383aMoney(row.downtimeRevYuan) : '暂缺',
    text: oppText });
  /* 七、四方关系 */
  steps.push({ key: 'people', label: '七、谁和谁连着', known: true,
    value: row.name,
    text: '维修工握着设备好坏与停机预案，' + mgrTxt +
      '盯着后厨出餐与客人脸色，客人等不及就走、差评留下来劝退下一批，' +
      opsTxt + '管派人不派人、这一笔钱花不花，老板亲手定派维修工驻店' +
      '排查还是备应急出餐方案。设备先动的是产能，跟着动的是等待与' +
      '差评，再往后才是营收利润现金；拖着不理，折客与差评先来，' +
      '抢修的钱后到。' });
  return steps;
}
/* ---------- 一个月回看：办时各环读数对眼下同一家 ---------- */
function _ch383aEntryView(e, rowById, today) {
  var row = rowById[e.storeId] || null;
  var dueDay = e.day + _ch383aParams.windowDays;
  var cmp = function (label, before, now) {
    if (before == null && now == null) return '';
    return label + '办时' + (before == null ? '暂缺' : before) +
      '、眼下' + (now == null ? '暂缺' : now);
  };
  var parts = [
    cmp('健康', e.healthBefore, row ? row.health : null),
    cmp('日营收', _ch383aMoney(e.dailyRevBefore),
      row && row.dailyRevYuan != null ? _ch383aMoney(row.dailyRevYuan) : null),
    cmp('出餐等待', e.waitBefore == null ? null : e.waitBefore + ' 分钟',
      row && row.waitMin != null ? row.waitMin + ' 分钟' : null),
    cmp('差评占比', e.badPctBefore == null ? null : e.badPctBefore + '%',
      row && row.badPct != null ? row.badPct + '%' : null),
    cmp('评分', e.ratingBefore, row ? row.rating : null),
  ].filter(Boolean);
  var text = _ch383aDate(e.day) + '给' + e.storeName + e.kindName +
    '（单号 ' + e.docNo + '），花了' +
    _ch383aMoney(e.totalYuan) + '；' + parts.join('；') +
    (today >= dueDay
      ? '。已经满一个月，变化只对照，不都算到这一笔头上。'
      : '。还没满一个月，' + _ch383aDate(dueDay) + '再回看，变化只对照。');
  return {
    docNo: e.docNo, kind: e.kind, kindName: e.kindName,
    storeId: e.storeId, storeName: e.storeName,
    healthBefore: e.healthBefore, healthNow: row ? row.health : null,
    dailyRevBefore: e.dailyRevBefore,
    dailyRevNow: row ? row.dailyRevYuan : null,
    waitBefore: e.waitBefore, waitNow: row ? row.waitMin : null,
    badPctBefore: e.badPctBefore, badPctNow: row ? row.badPct : null,
    ratingBefore: e.ratingBefore, ratingNow: row ? row.rating : null,
    totalYuan: e.totalYuan, day: e.day, dateTxt: _ch383aDate(e.day),
    dueTxt: _ch383aDate(dueDay), due: today >= dueDay,
    text: text,
  };
}
function _ch383aReview(st, rowById, today) {
  var P = _ch383aParams;
  var history = st ? st.entries.map(function (e) {
    return _ch383aEntryView(e, rowById, today);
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
      _ch383aMoney(recent.totalYuan) + '；再往前一个月办过' +
      earlier.count + '回，共花' + _ch383aMoney(earlier.totalYuan) +
      '。每回办时健康、日营收、等待、差评、评分多少，眼下各是多少，' +
      '都在下面对照。'
    : '近一个月还没亲手给哪家店派维修工驻店排查或备应急出餐方案' +
      (earlier.count
        ? '；再往前一个月办过' + earlier.count + '回，共花' +
          _ch383aMoney(earlier.totalYuan) + '。'
        : '；哪家设备最旧、哪家等待最长，就亲手办一回，一个月后回看。');
  return { recent: recent, earlier: earlier, text: text, history: history };
}

/* ---------- 只读现状 ---------- */
function chain383aView(selId) {
  var P = _ch383aParams;
  var today = _ch383aDay();
  var cash = _ch383aCash();
  var st = _ch383aPeek();
  var opsName = _ch383aOpsName();
  var stores = _ch383aStores();
  var rows = (stores || []).map(function (s) { return _ch383aRow(s, today); });
  var rowById = Object.create(null);
  rows.forEach(function (r) {
    rowById[r.id] = r;
    var rec = st && st.stores ? st.stores[r.id] : null;
    r.helpCount = rec ? rec.count : 0;
    r.lastDay = rec ? rec.lastDay : 0;
    r.lastTxt = r.lastDay ? _ch383aDate(r.lastDay) : '';
    r.nextDay = r.lastDay ? r.lastDay + P.coolDays : 0;
    r.nextTxt = r.nextDay > today ? _ch383aDate(r.nextDay) : '';
  });
  var openRows = rows.filter(function (r) { return r.open; });
  var knownHealth = openRows.filter(function (r) { return r.health != null; });
  var group = {
    cashYuan: cash,
    storesKnown: !!stores,
    storeCount: rows.length, openCount: openRows.length,
    faultCount: knownHealth.filter(function (r) {
      return r.health < P.faultLine;
    }).length,
    watchCount: knownHealth.filter(function (r) {
      return r.health >= P.faultLine && r.health < P.healthLine;
    }).length,
    avgHealth: knownHealth.length
      ? _ch383aRound1(knownHealth.reduce(function (n, r) {
          return n + r.health;
        }, 0) / knownHealth.length)
      : null,
    totalDailyRevYuan: openRows.reduce(function (n, r) {
      return n + (r.dailyRevYuan || 0);
    }, 0),
    companyProfit: _ch383aCompanyProfit(),
  };
  rows.sort(function (a, b) {
    if (a.open !== b.open) return a.open ? -1 : 1;
    var ah = a.health == null ? 999 : a.health;
    var bh = b.health == null ? 999 : b.health;
    if (ah !== bh) return ah - bh;
    return (b.dailyRevYuan || 0) - (a.dailyRevYuan || 0);
  });
  var want = selId != null && selId !== '' ? String(selId) : _ch383aSelId;
  var sel = want ? rowById[want] || null : null;
  if (!sel) sel = rows[0] || null;
  var missing = [];
  if (!stores) {
    missing.push('门店名单的账暂缺，哪家设备最旧先看不了，不编健康。');
  }
  if (cash == null) {
    missing.push('公司现金的账还没对上，干预要花多少、够不够付先看不了。');
  }
  if (sel && sel.missing.length) {
    missing.push(sel.name + '的' + sel.missing.join('、') +
      '暂缺，读到多少摆多少，不拿估算数充数。');
  }
  var review = _ch383aReview(st, rowById, today);
  var text;
  if (!rows.length) {
    text = '门店名单还没对上，设备这串先看不了，不编健康、不编营收。';
  } else {
    text = '营业店 ' + group.openCount + ' 家' +
      (group.avgHealth != null
        ? '，设备健康平均约 ' + group.avgHealth +
          '，跌破六十开始折客的 ' + group.faultCount + ' 家、' +
          '有点老化的 ' + group.watchCount + ' 家'
        : '，设备健康暂缺') +
      '。眼下看的是' + sel.name +
      (sel.health == null ? '，健康暂缺'
        : '，健康约 ' + sel.health + '（' + sel.riskWord + '）') +
      (sel.dailyRevYuan != null
        ? '，日营收约 ' + _ch383aMoney(sel.dailyRevYuan) : '，日营收暂缺') +
      (sel.waitMin != null ? '，出餐约等 ' + sel.waitMin + ' 分钟' : '') +
      '。' + (cash == null ? '' : '公司现金眼下 ' + _ch383aMoney(cash) + '。');
  }
  return {
    known: rows.length > 0, day: today, dateTxt: _ch383aDate(today),
    cashYuan: cash, opsName: opsName, group: group,
    rows: rows.slice(0, P.topRows), allRows: rows,
    selId: sel ? sel.id : '', sel: sel,
    chain: sel ? _ch383aChain(sel, group, opsName) : [],
    steps: sel ? {
      dispatch: _ch383aStep(sel, 'dispatch', today, cash),
      backup: _ch383aStep(sel, 'backup', today, cash),
    } : null,
    history: review.history, review: review,
    missing: missing, text: text,
  };
}

/* ---------- 大额核对（与其它部门同一道门） ---------- */
function _ch383aGate(fee, opts, what) {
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
      _ch383aMoney(fee) + '，没确认之前一分钱不动。',
  };
}
function _ch383aGateRollback(opts) {
  try {
    if (typeof governanceMajorGateRollback === 'function') {
      governanceMajorGateRollback(opts);
    }
  } catch (e) {}
}
function _ch383aGateCommit(opts) {
  try {
    if (typeof governanceMajorGateCommit === 'function') {
      governanceMajorGateCommit(opts);
    }
  } catch (e) {}
}
/* 公司现金一处出口：派人排查与备应急方案的办事费只从
 * 这里走，misc 科目、挂这家店号。付不出去整笔不动。 */
function _ch383aPayCompany(total, why, storeId) {
  try {
    return !!(typeof GAME !== 'undefined' && GAME.mut && GAME.mut.money &&
      typeof GAME.mut.money.spend === 'function' &&
      GAME.mut.money.spend(total, why,
        { acct: 'misc', bizRef: { type: 'chain383a', id: storeId },
          memo: why }));
  } catch (e) { return false; }
}
/* 付了钱记录却没留住时的退回出口（v3.85 深查）：照原
 * 金额退回公司现金、摘要写清退回与单号，不冒充干预
 * 凭证；退不回去就明说，不装没事。 */
function _ch383aRefundCompany(total, docNo, bizId) {
  try {
    var why = '办事费退回（单号 ' + docNo + '）';
    return !!(typeof GAME !== 'undefined' && GAME.mut && GAME.mut.money &&
      typeof GAME.mut.money.earn === 'function' &&
      GAME.mut.money.earn(total, why,
        { acct: 'misc', bizRef: { type: 'chain383a', id: bizId },
          memo: why }));
  } catch (e) { return false; }
}
/* 付钱后验记录存活：照白名单再收一遍后这张单还在，
 * 才算真办成；不在就是快照越界被清洗丢掉，须退钱。 */
function _ch383aRecordAlive(docNo) {
  var st = _ch383aPeek();
  return !!(st && Array.isArray(st.entries) &&
    st.entries.some(function (e) { return e.docNo === docNo; }));
}

/* ---------- 亲手干预：派维修工驻店排查 / 备应急出餐方案（两步确认） ---------- */
function chain383aHelp(storeId, kindName, confirmed, opts) {
  opts = (opts && typeof opts === 'object' && !Array.isArray(opts)) ? opts : {};
  var kind = _ch383aKindId(kindName);
  if (!kind) {
    return _ch383aReject('kind',
      '没认出办哪一件，先选派维修工驻店排查还是备应急出餐方案再办，钱一分没动。');
  }
  var view0 = chain383aView(storeId);
  var row0 = view0.sel;
  if (!row0 || String(row0.id) !== String(storeId)) {
    return _ch383aReject('store',
      '没认出这是哪家店，先选一家再办，钱一分没动。');
  }
  var today = _ch383aDay();
  var view = view0;
  var row = row0;
  var step = view.steps ? view.steps[kind] : null;
  if (!step || !step.can) {
    return _ch383aReject('help',
      row.name + '这一回先办不了：' + (step ? step.why : '这家店的账暂缺') +
        '，钱一分没动。',
      { storeId: row.id, kind: kind, health: row.health,
        totalYuan: step ? step.totalYuan : 0 });
  }
  /* v4.21审计：确认绑全快照（整行样子+现金+日子），问后漂移重确认。 */
  var confirmKey421 = kind + ':' +
    (row.id != null ? row.id : row.dishId) + ':' + step.totalYuan +
    ':' + today + ':' + row.phase + ':' +
    JSON.stringify(row) + ':' + view.cashYuan;
  if (confirmed !== true) {
    _ch383aConfirm = confirmKey421;
    _ch383aSelId = row.id;
    return _ch383aReject('confirm',
      '真要给' + row.name + step.kindName + '吗？这家设备健康约 ' +
      row.health + '（' + row.riskWord + '），日营收约 ' +
      _ch383aMoney(row.dailyRevYuan) +
      (row.lostPct > 0 ? '，眼下约折客 ' + row.lostPct + '%' : '') +
      (row.waitMin != null ? '，出餐约等 ' + row.waitMin + ' 分钟' : '') +
      (row.badPct != null ? '，差评约占 ' + row.badPct + '%' : '') +
      '。' + (kind === 'dispatch'
        ? '总部派维修师傅驻店逐件排查、把隐患与停机预案排清、店长陪同验收，办事底钱 '
        : '店长带后厨把设备停摆时的应急菜单、出餐分流与安抚客人先演练一遍，办事底钱 ') +
      _ch383aMoney(step.baseYuan) + '、跑动花费 ' +
      _ch383aMoney(step.subYuan) + '，一共 ' +
      _ch383aMoney(step.totalYuan) +
      '，钱从公司现金出。这一笔只记你亲手办过这件事和当时健康营收，' +
      '不改设备健康、不改营收与评分，真要修机器仍走设备维保那条路，' +
      '同一笔钱不算两遍。一个月后回看当时与眼下对照。' +
      '想好了再确认，什么都还没变。',
      { needConfirm: true, storeId: row.id, kind: kind,
        health: row.health, dailyRevYuan: row.dailyRevYuan,
        waitMin: row.waitMin, badPct: row.badPct,
        totalYuan: step.totalYuan });
  }
  if (_ch383aConfirm.indexOf(kind + ':' +
        (row.id != null ? row.id : row.dishId) + ':') === 0 &&
      _ch383aConfirm !== confirmKey421) {
    var askedYuan421 = +String(_ch383aConfirm).split(':')[2];
    _ch383aConfirm = confirmKey421;
    _ch383aSelId = row.id != null ? row.id : row.dishId;
    return _ch383aReject('confirm',
      '这一回和刚才问你时对不上了：刚才一共 ' +
      _ch383aMoney(isFinite(askedYuan421) ? askedYuan421 : 0) +
      '，眼下一共 ' + _ch383aMoney(step.totalYuan) +
      '，日子或眼下的样子也可能变了，钱一分没动。照眼下再确认一遍，确认了才办。',
      { needConfirm: true, kind: kind,
        askedYuan: isFinite(askedYuan421) ? askedYuan421 : null,
        totalYuan: step.totalYuan });
  }
  var gateOpts = {
    confirm: true, founderConfirmed: opts.founderConfirmed === true,
  };
  var gate = _ch383aGate(step.totalYuan, gateOpts, '这一回干预');
  if (gate) { _ch383aMsg = gate.msg; return gate; }
  /* 确认了才落键；办不成把新格收走，整笔零副作用 */
  var hadKey = _ch383aHasState();
  var st = _ch383aEnsure();
  var undoKey = function () {
    if (!hadKey) {
      try { delete GAME.state.cross.chain383a; } catch (e) {}
    }
  };
  if (!st) {
    _ch383aGateRollback(gateOpts);
    return _ch383aReject('state', '眼下记不下这一笔，过会儿再试，钱一分没动。');
  }
  /* 动手前再对一遍健康与日营收，对不上整笔不动 */
  var fresh = chain383aView(row.id);
  var freshRow = fresh.sel;
  var freshStep = fresh.steps ? fresh.steps[kind] : null;
  if (!freshRow || String(freshRow.id) !== String(row.id) ||
      !freshStep || !freshStep.can ||
      JSON.stringify(freshRow) !== JSON.stringify(row) ||
      fresh.cashYuan !== view.cashYuan ||
      freshRow.health !== row.health ||
      freshRow.dailyRevYuan !== row.dailyRevYuan ||
      freshStep.totalYuan !== step.totalYuan) {
    undoKey();
    _ch383aGateRollback(gateOpts);
    return _ch383aReject('help',
      row.name + '眼下的账和刚才对不上，先不办，钱一分没动。',
      { storeId: row.id, kind: kind });
  }
  row = freshRow;
  step = freshStep;
  st = _ch383aPeek() || st;
  var seq = _ch383aNextSeq(st);
  var docNo = 'EQ-' + _ch383aYmd(today) + '-' + String(seq).padStart(3, '0');
  var basis = row.name + '设备健康约 ' + row.health + '（' + row.riskWord +
    '），日营收约 ' + _ch383aMoney(row.dailyRevYuan) +
    (row.waitMin != null ? '，出餐约等 ' + row.waitMin + ' 分钟' : '') +
    (row.badPct != null ? '，差评约占 ' + row.badPct + '%' : '') +
    '；亲手' + step.kindName + '，底钱 ' +
    _ch383aMoney(step.baseYuan) + '、跑动花费 ' +
    _ch383aMoney(step.subYuan) +
    '，钱从公司现金出，不改健康，真要修机器仍走设备维保那条路。';
  var why = step.kindName + ' ' + row.name +
    ' 健康 ' + row.health + ' 日营收 ' + _ch383aMoney(row.dailyRevYuan) +
    '（单号 ' + docNo + '）';
  if (!_ch383aPayCompany(step.totalYuan, why, row.rawId)) {
    undoKey();
    _ch383aGateRollback(gateOpts);
    return _ch383aReject('settle',
      '这一回的钱没能付出去，干预没办成，钱一分没动，稍后再试。',
      { storeId: row.id, kind: kind });
  }
  st.seq = Math.max(Math.min(st.seq || 0, 999999999), seq);
  st.entries.unshift({
    id: 'chain383a-' + seq, docNo: docNo, kind: kind,
    kindName: step.kindName,
    storeId: row.id, storeName: row.name,
    healthBefore: row.health, dailyRevBefore: row.dailyRevYuan,
    ordersBefore: row.orders, waitBefore: row.waitMin,
    badPctBefore: row.badPct, ratingBefore: row.rating,
    baseYuan: step.baseYuan, subYuan: step.subYuan,
    totalYuan: step.totalYuan,
    day: today, basis: basis, seqNo: seq, verified: true,
  });
  _ch383aPeek(); /* 照白名单再收一遍，次数与日子现算 */
  if (!_ch383aRecordAlive(docNo)) {
    var refunded = _ch383aRefundCompany(step.totalYuan, docNo, row.rawId);
    _ch383aGateRollback(gateOpts);
    undoKey();
    _ch383aConfirm = '';
    return _ch383aReject('settle',
      refunded
        ? '这一回的账没能记稳，办事费已退回公司现金，先不办，稍后再试。'
        : '这一回的账没能记稳，办事费退回也失败了，先别重复办，核对公司现金流水（单号 ' + docNo + '）再说。',
      { storeId: row.id, kind: kind });
  }
  _ch383aGateCommit(gateOpts);
  _ch383aConfirm = '';
  _ch383aSelId = row.id;
  try {
    if (typeof feedAdd === 'function') {
      var opsName = _ch383aOpsName();
      feedAdd('运营管理中心',
        opsName ? '运营管理中心' + opsName : '总部运营',
        '亲手给' + row.name + step.kindName + '，花了 ' +
        _ch383aMoney(step.totalYuan) + '（单号 ' + docNo +
        '）；当时设备健康约 ' + row.health + '，一个月后回看对照。',
        '经营');
    }
  } catch (e) {}
  _ch383aMsg = '✓ ' + _ch383aDate(today) + '，给' + row.name +
    step.kindName + '（单号 ' + docNo + '），花了 ' +
    _ch383aMoney(step.totalYuan) + '（底钱 ' +
    _ch383aMoney(step.baseYuan) + '、跑动花费 ' +
    _ch383aMoney(step.subYuan) + '）；当时设备健康约 ' + row.health +
    '，' + _ch383aDate(today + _ch383aParams.coolDays) +
    '回看当时与眼下对照。同一家店隔三十天再办下一回。';
  return {
    ok: true, docNo: docNo, kind: kind, kindName: step.kindName,
    storeId: row.id, storeName: row.name,
    healthBefore: row.health, dailyRevBefore: row.dailyRevYuan,
    ordersBefore: row.orders, waitBefore: row.waitMin,
    badPctBefore: row.badPct, ratingBefore: row.rating,
    baseYuan: step.baseYuan, subYuan: step.subYuan,
    totalYuan: step.totalYuan,
    dateTxt: _ch383aDate(today), basis: basis, msg: _ch383aMsg,
  };
}
/* 统一动作入口：卡片按钮与别处调用都走这里 */
function chain383aAct(act, arg, confirmed) {
  var kind = _ch383aKindId(act);
  if (kind) {
    var storeId = arg && typeof arg === 'object' ? arg.storeId : arg;
    return chain383aHelp(storeId, kind, confirmed === true,
      { founderConfirmed: confirmed === true });
  }
  return { ok: false, reason: 'act', msg: '这件事先不做，设备这串慢慢看。' };
}

/* ---------- 卡片：设备坏了怎么传到账上（只看不落键） ---------- */
function _ch383aBtnStyle(disabled, active) {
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
function _ch383aHeadStyle() {
  return 'margin-top:10px;font-weight:700;color:#E8C87E;overflow-wrap:anywhere';
}
function _ch383aSubStyle() {
  return 'opacity:.82;font-size:12px;color:#D8E2DC;overflow-wrap:anywhere';
}
function _ch383aRowHtml(label, amountTxt, note) {
  return '<div style="box-sizing:border-box;display:flex;flex-wrap:wrap;' +
    'justify-content:space-between;gap:4px 12px;min-width:0;' +
    'padding:4px 0;border-top:1px solid rgba(216,178,106,.28)">' +
    '<span style="flex:1 1 160px;min-width:0;overflow-wrap:anywhere">' +
    _ch383aEsc(label) +
    (note ? ' <span style="' + _ch383aSubStyle() + '">' +
      _ch383aEsc(note) + '</span>' : '') +
    '</span><span style="flex:0 1 auto;min-width:0;text-align:right;' +
    'font-weight:700;overflow-wrap:anywhere;color:#E8C87E">' +
    _ch383aEsc(amountTxt) + '</span></div>';
}
function chain383aCardHTML() {
  var view = chain383aView();
  var html = '<div class="chain383a-card" style="' +
    'box-sizing:border-box;min-width:0;overflow-wrap:anywhere;' +
    'background:linear-gradient(165deg,rgba(20,36,44,.92),' +
    'rgba(24,42,50,.88) 58%,rgba(18,32,40,.92));' +
    'backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);' +
    'border:1px solid rgba(216,178,106,.45);' +
    'border-left:4px solid #C99A3C;border-radius:16px;' +
    'padding:12px;color:#F3EAD8">';
  html += '<div style="' + _ch383aSubStyle() + '">' +
    (view.opsName
      ? '总部运营（运营管理中心' + _ch383aEsc(view.opsName) + '牵头）把'
      : '总部运营把') +
    '各家店设备这串摆开看：健康多少、停机产能掉多少、出餐等多久、' +
    '差评占多少、营收利润现金多少；哪家设备最旧，就亲手派维修工' +
    '驻店排查、或备应急出餐方案。' +
    '</div>';
  if (_ch383aMsg) {
    html += '<div role="status" style="margin:6px 0;overflow-wrap:anywhere">' +
      _ch383aEsc(_ch383aMsg) + '</div>';
  }
  html += '<div style="margin:6px 0;overflow-wrap:anywhere">' +
    _ch383aEsc(view.text) + '</div>';
  html += '<div style="' + _ch383aHeadStyle() + '">▲ 哪家设备最旧</div>';
  if (!view.rows.length) {
    html += '<div style="' + _ch383aSubStyle() + ';padding:2px 0">' +
      '门店名单暂缺，排行先空着，不编哪家设备最旧。</div>';
  }
  /* 排行先摆前几家店，其余说清还有多少、点开都能选
   * （v3.85 深查：此前排在后面的一家都选不着）。 */
  var rowsShown = (_ch383aShowAll && view.allRows) ? view.allRows : view.rows;
  if (view.allRows && view.allRows.length > view.rows.length) {
    html += '<div style="' + _ch383aSubStyle() + ';padding:2px 0">' +
      (_ch383aShowAll
        ? '一共 ' + view.allRows.length + ' 家店，全摆出来了。'
        : '先摆前 ' + view.rows.length + ' 家店，还有 ' +
          (view.allRows.length - view.rows.length) +
          ' 家店没摆出来。') + '</div>';
    html += '<button type="button" data-ch383a-act="more" style="' +
      _ch383aBtnStyle(false, _ch383aShowAll) + '">' +
      (_ch383aShowAll ? '收起，只看前 ' + view.rows.length + ' 家店'
        : '展开全部 ' + view.allRows.length + ' 家店，挨个都能选') +
      '</button>';
  }
  rowsShown.forEach(function (r) {
    var active = r.id === view.selId;
    html += '<div style="box-sizing:border-box;min-width:0;padding:5px 0;' +
      'border-top:1px solid rgba(216,178,106,.28)">';
    html += _ch383aRowHtml(
      (r.health != null && r.health < 60 ? '▲ ' : '● ') + r.name,
      r.health == null ? '健康暂缺'
        : '健康 ' + r.health + ' · ' + r.riskWord,
      [[r.kind || '',
        r.open ? '' : r.status,
        r.dailyRevYuan != null
          ? '日营收 ' + _ch383aMoney(r.dailyRevYuan) : '日营收暂缺',
        r.lostPct > 0 ? '约折客 ' + r.lostPct + '%' : '',
        r.waitMin != null ? '出餐约等 ' + r.waitMin + ' 分钟' : '',
        r.rating != null ? '评分 ' + r.rating : ''].filter(Boolean).join('，'),
       r.lastDay ? '上回' + r.lastTxt + '办过' +
         (r.nextTxt ? '，' + r.nextTxt + '之后再办' : '') : '',
      ].filter(Boolean).join('；'));
    html += '<button type="button" data-ch383a-act="sel|' +
      _ch383aEsc(encodeURIComponent(r.id)) +
      '" aria-pressed="' + (active ? 'true' : 'false') + '" style="' +
      _ch383aBtnStyle(false, active) + '">' +
      (active ? '● 正在看这家' : '◆ 看这家') + ' · ' +
      _ch383aEsc(r.name) + '</button>';
    html += '</div>';
  });
  /* 选中门店的完整链条 */
  if (view.sel) {
    html += '<div style="' + _ch383aHeadStyle() + '">☰ ' +
      _ch383aEsc(view.sel.name) + '这一串</div>';
    view.chain.forEach(function (s) {
      html += _ch383aRowHtml(s.label, s.value, '');
      html += '<div style="' + _ch383aSubStyle() + ';padding:2px 0">' +
        _ch383aEsc(s.text) + '</div>';
    });
  }
  view.missing.forEach(function (m) {
    html += '<div style="' + _ch383aSubStyle() + ';padding:2px 0">' +
      _ch383aEsc(m) + '</div>';
  });
  /* 亲手干预 */
  if (view.sel && view.steps) {
    var sel = view.sel;
    html += '<div style="' + _ch383aHeadStyle() + '">¥ 亲手干预 · ' +
      _ch383aEsc(sel.name) + '</div>';
    html += '<div style="margin:4px 0;overflow-wrap:anywhere">' +
      '钱从公司现金出、记在这家店名下；这一笔只记干预本身与当时健康营收，' +
      '不改设备健康，真要修机器仍走设备维保那条路，一个月后回看当时与眼下对照。' +
      '</div>';
    _ch383aKinds.forEach(function (kind) {
      var step = view.steps[kind];
      var confirming = _ch383aConfirm.indexOf(kind + ':' + sel.id + ':') === 0;
      html += '<div style="display:flex;flex-wrap:wrap;min-width:0">';
      if (confirming) {
        html += '<span style="flex:1 1 220px;min-width:0;margin:4px 0;' +
          'overflow-wrap:anywhere">真要给' + _ch383aEsc(sel.name) +
          step.kindName + '吗？一共 ' + _ch383aMoney(step.totalYuan) +
          '，钱从公司现金出。</span>';
        html += '<button type="button" data-ch383a-act="yes|' + kind + '|' +
          _ch383aEsc(encodeURIComponent(sel.id)) + '" style="' +
          _ch383aBtnStyle(false, true) + '">¥ 就这样办</button>';
        html += '<button type="button" data-ch383a-act="no" style="' +
          _ch383aBtnStyle(false, false) + '">✦ 再想想</button>';
      } else {
        html += '<button type="button" data-ch383a-act="ask|' + kind + '|' +
          _ch383aEsc(encodeURIComponent(sel.id)) + '"' +
          (step.can ? '' : ' disabled') + ' style="' +
          _ch383aBtnStyle(!step.can, false) + '">¥ ' + step.kindName +
          ' · ' + _ch383aMoney(step.totalYuan) + '</button>';
      }
      html += '</div>';
      html += '<div style="' + _ch383aSubStyle() + ';padding:2px 0">' +
        step.kindName + '，底钱 ' +
        _ch383aMoney(step.baseYuan) + '、跑动花费 ' +
        _ch383aMoney(step.subYuan) + '；' +
        _ch383aEsc(step.why) + '。</div>';
    });
  }
  /* 一个月回看 */
  html += '<div style="' + _ch383aHeadStyle() + '">☰ 一个月回看</div>';
  html += '<div style="margin:4px 0;overflow-wrap:anywhere">' +
    _ch383aEsc(view.review.text) + '</div>';
  if (view.history.length > 6) {
    html += '<div style="' + _ch383aSubStyle() + ';padding:2px 0">' +
      '流水一共 ' + view.history.length + ' 笔，先摆最近 6 笔，还有 ' +
      (view.history.length - 6) + ' 笔更早的没摆出来。</div>';
  }
  view.history.slice(0, 6).forEach(function (e) {
    html += '<div style="' + _ch383aSubStyle() + ';padding:2px 0">' +
      _ch383aEsc(e.text) + '</div>';
  });
  html += '</div>';
  return html;
}
function chain383aBind(root, rerender) {
  if (!root || !root.querySelectorAll) return;
  var done = function (m) {
    _ch383aMsg = m || '';
    if (typeof rerender === 'function') rerender();
    else if (root) { root.innerHTML = chain383aCardHTML(); chain383aBind(root); }
  };
  root.querySelectorAll('[data-ch383a-act]').forEach(function (b) {
    if (b._ch383aBound) return; /* 同一按钮绑两次会点一次办两遍 */
    b._ch383aBound = true;
    b.addEventListener('click', function () {
      var act = String(b.getAttribute('data-ch383a-act') || '');
      var parts = act.split('|');
      var r = null;
      var decode = function (v) {
        try { return decodeURIComponent(v || ''); } catch (e) { return v || ''; }
      };
      if (act === 'more') {
        _ch383aShowAll = !_ch383aShowAll;
        done('');
        return;
      } else if (parts[0] === 'sel') {
        _ch383aSelId = decode(parts[1]);
        _ch383aConfirm = '';
        done('');
        return;
      } else if (parts[0] === 'ask') {
        r = chain383aHelp(decode(parts[2]), parts[1]);
        if (!r || !r.needConfirm) _ch383aConfirm = '';
      } else if (parts[0] === 'yes') {
        r = chain383aHelp(decode(parts[2]), parts[1], true,
          { founderConfirmed: true });
        _ch383aConfirm = '';
      } else if (act === 'no') {
        _ch383aConfirm = '';
        done('先不办，钱还留在公司现金里，设备照日常巡检走。');
        return;
      }
      done(r && r.msg);
    });
  });
}
/* 总部总览挂载：整张卡摆到眼前，办完事重画。 */
function chain383aMount(el, rerender) {
  if (!el || typeof document === 'undefined' || !document.createElement) return false;
  var card = document.createElement('div');
  card.className = 'miniCard glass';
  card.style.marginBottom = '12px';
  card.innerHTML = '<h4>设备坏了怎么传到账上</h4><div id="chain383aCardBox"></div>';
  el.appendChild(card);
  var box = card.querySelector ? card.querySelector('#chain383aCardBox') : null;
  if (!box) return false;
  var draw = function () {
    box.innerHTML = chain383aCardHTML();
    chain383aBind(box, typeof rerender === 'function' ? rerender : draw);
  };
  draw();
  return true;
}
/* ================= 设备坏了怎么传到账上结束 v3.83 ================= */
