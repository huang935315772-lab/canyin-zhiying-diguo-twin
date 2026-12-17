/* ================= 房租到期怎么传到账上（sandbox/rent379.js）v3.79 =================
 * 跨系统完整链一步：把一家店租约到期这件事，从到期日一
 * 路摆到账上——租约哪天到期、现月租多少、房东续租开价
 * 多少，租金占这家店营收几成、到期压力到哪一档、跟房
 * 东交租往来干不干净，续租涨上去每月多交多少、单店月
 * 利润与集团现金各少哪一截，房东、店长、总部行政三方
 * 各站在哪一环，提前锁价占现金与拖到到期被涨价两头机
 * 会成本摆清，一张卡看清；老板亲手提前续约锁价、或请
 * 人谈判压价，钱真从公司现金出、留单号凭证；一个月后
 * 回看当时与眼下对照。
 *   ① 链条只读现账：租约样子、到期日、现月租、押金、
 *      递增、免租、欠租与迟交读租约台账（propLeaseLedger
 *      / propLeaseOf 守卫读，只读不落键，绝不调会把租约
 *      落到门店上的入口）；续租报价只认房东已经开口的
 *      那一份——街铺进了到期前半年窗口、或已经谈起来，
 *      综合体招商部已经开口，才摆报价；窗口没开、招商
 *      部没开口，就明说房东还没正式开价、报价暂缺，不
 *      拿还没摆上桌的数冒充。房东姓名与联系方式现账没
 *      有，明说暂缺不编人名。日营收读门店名单，本月营
 *      收与利润拆解守卫读成本那张卡（cost354StoreView，
 *      只认挂店号流水逐分对平的那一份）；近三个月交租
 *      记录读公司流水里挂这家店号的租金出账。哪一环读
 *      不到就明说暂缺，不拿寻常数、估算数冒充，也不替
 *      别家的账落键。租金占营收比照眼下日营收折算一个
 *      月摆，话说在明处；续租涨幅对利润的影响只做一笔
 *      算术：其他都不变时每月多交多少、利润就少多少，
 *      不另造系数、不替往后生意打包票。
 *   ② 亲手干预两件，选一件办：提前续约锁价（总部行政
 *      提前跟房东把续租价谈定、留书面确认，办事底钱加
 *      照现月租一成算的跑动花费，封顶），或请人谈判压
 *      价（请懂行的人陪着跟房东谈，底钱加照现月租半成
 *      算的花费，封顶）。先问一句、确认了才真办。钱只
 *      从公司现金一处出（rent 科目、挂这家店店号，与门
 *      店租金花费同账），单号凭证留一笔。这一笔只记干
 *      预本身与办时快照：当时现月租、房东报价、每月多
 *      交多少、租金占营收几成、本月利润、离到期还剩多
 *      久，往后回看与眼下对照。不改真实租约数值：月租
 *      与到期日照旧，正式续签仍走租约签约那条路，同一
 *      份租金不在两处算；不保证房东最后点头、不记营
 *      收、不改评分，没被选中的店一分一毫不动。
 *   ③ 防重复花钱：同一家店隔三十天再办下一回（两件合
 *      算冷却）；已经跟房东谈起来、已经谈妥、或正在跟
 *      商场谈租金样子，就不再另请人，同一场谈判不办两
 *      遍。还没进续租窗口、房东没开价、报价不涨、免租
 *      期里、自家铺面、现金不够、店没营业，整笔不动并
 *      明说为什么。大额另过既有重大事项核对，没确认之
 *      前一分钱不动。
 *   ④ 一个月回看只读现账：每笔记录办时各环读数对眼下
 *      同一家店各环读数，满没满一个月、哪天回看摆明；
 *      近一个月与再往前一个月办过几回、共花多少对照。
 *      只看变化、不把变化都算到这一笔头上。不另记一份
 *      账。
 * 状态挂 GAME.state.cross.rent379（随全量克隆进存档，
 * 格式仍为 1），懒种子：只看卡、看链条、选店都不落键，
 * 第一次真确认干预才落键；旧档没有这一格照常打开，开
 * 局零变化。读档清洗只认白名单字段：记录须种类对、店号
 * 样子对、报价正好是现月租照涨幅算出的那一份、每月多
 * 交正好对平、办事花费照规矩重算对平、单号样子对且单
 * 号里的日子与记录日子对得上、到期日子与离到期天数对
 * 得上、日子不在往后，重复单号只留一笔；先按日子新旧
 * 排好再留最近六十笔，公司流水里对得上凭证的先留，假
 * 记录挤不掉真记录；同一家店挨得比三十天还近的后到记
 * 录不留；每店上回日子与次数一律由留下的记录现算，单
 * 独塞进来的假日子不算数、堵不了真干预。文案只写游戏
 * 世界里的事，日期一律年月日，按钮不小于 44px、带字带
 * 形，深玻璃面板浮在城市之上；行与按钮都能折行、不写
 * 死不换行，窄处也不重叠不裁切。
 * 集成（集成组）：
 *   - 拼版清单加本文件一块，并同步 twin 仓库 sandbox/
 *     镜像再拼版；排在 storeops/property.js、cost354.js
 *     之后（租约台账与成本卡都守卫读取，未拼入也不报
 *     错：读不到明说暂缺，干预会被婉拒、零副作用）。
 *     区块头尾标记见文件首尾两行；加块时同步把前一区
 *     块的 end 改成本文件区块头，本文件区块 end 写后
 *     一区块头；
 *   - 挂载：总部总览 hq.js 里加独立容器 rent379Box，
 *     再 rent379Mount(容器) 一行（第二个参数可给整页
 *     重画回调，不给则卡内自重画）；或 rent379CardHTML()
 *     摆卡 + rent379Bind(root, rerender) 绑按钮；
 *   - 读档后调 rent379Restore(存档里的 cross.rent379，
 *     旧档传 undefined 清残留），与 people378Restore
 *     同处调用，save.js 照同法加一行 rent379（函数不
 *     在场时走 _saveForceSubkey 兜底）。只读看现状调
 *     rent379View()（可传店 id 选店）。动作入口：
 *     rent379Help(店id, 'lock'|'talk') 先问一句、
 *     rent379Help(店id, 种类, true) 确认真办，或统一
 *     走 rent379Act('lock'|'talk', 店id, confirmed)。
 * 函数名查重：rent379 / _rnt379 前缀在 sandbox 内无
 * 重名（2026-12-17 grep 核过，node_modules 除外）。 */
var _rnt379Params = {
  coolDays: 30,           /* 同一家店隔这么久再办下一回 */
  windowDays: 30,         /* 回看对照：近一个月对再往前一个月 */
  entryCap: 60,           /* 干预记录留最近这么多笔 */
  renewWindowDays: 180,   /* 到期前半年进续租窗口，与租约台账同口径 */
  lock: { baseYuan: 3000, rentPct: 0.10, capYuan: 20000 },
  talk: { baseYuan: 2000, rentPct: 0.05, capYuan: 12000 },
  topRows: 8,             /* 卡上摆到期最紧的这么多家店 */
};
var _rnt379Kinds = ['lock', 'talk'];
var _rnt379KindNames = { lock: '提前续约锁价', talk: '请人谈判压价' };
var _rnt379ModeNames = {
  lease: '租来的铺面', mall: '综合体里的铺面', owned: '自家铺面',
  selfDev: '住在自家楼里免租金', closed: '已经撤了',
};
var _rnt379SelId = '';    /* 卡上点选的店，只存页面变量 */
var _rnt379Msg = '';
var _rnt379Confirm = '';  /* 先问一句时记下种类与店，只记在眼前 */

/* ---------- 小工具 ---------- */
function _rnt379Esc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
  });
}
function _rnt379Num(v, lo, hi, dft) {
  var n = +v;
  if (!isFinite(n)) return dft;
  return Math.max(lo, Math.min(hi, n));
}
function _rnt379Round1(n) { return Math.round((+n || 0) * 10) / 10; }
function _rnt379Day() {
  try {
    var d = +GAME.state.time.day;
    if (isFinite(d) && d >= 1 && d <= 100000) return Math.floor(d);
  } catch (e) {}
  try { return (typeof gDay !== 'undefined' && isFinite(+gDay)) ? Math.floor(+gDay) : 214; }
  catch (e) { return 214; }
}
/* 日历锚点：第 1 天 = 2026年5月4日（store.js 唯一来源） */
function _rnt379Date(day) {
  try { if (typeof fmtDate === 'function') return fmtDate(day); } catch (e) {}
  var dt = new Date(2026, 4, 4 + (Math.floor(day) - 1));
  return dt.getFullYear() + '年' + (dt.getMonth() + 1) + '月' + dt.getDate() + '日';
}
function _rnt379Ymd(day) {
  var dt = new Date(2026, 4, 4 + (Math.floor(day) - 1));
  try { if (typeof gameDate === 'function') dt = gameDate(day); } catch (e) {}
  return dt.getFullYear() + String(dt.getMonth() + 1).padStart(2, '0') +
    String(dt.getDate()).padStart(2, '0');
}
function _rnt379Money(yuan) {
  var n = Math.round(+yuan || 0);
  return (n < 0 ? '-¥' : '¥') + Math.abs(n).toLocaleString('zh-CN');
}
function _rnt379PctTxt(pct) {
  var v = Math.round((+pct || 0) * 1000) / 10;
  return (v > 0 ? '涨 ' : v < 0 ? '降 ' : '不涨不降') +
    (v === 0 ? '' : ' ' + Math.abs(v) + '%');
}
function _rnt379State() {
  try {
    return (typeof GAME !== 'undefined' && GAME && GAME.state &&
      typeof GAME.state === 'object') ? GAME.state : null;
  } catch (e) { return null; }
}
function _rnt379IsObj(v) { return !!v && typeof v === 'object' && !Array.isArray(v); }
/* 账上读到的数：是有限非负数才认，读不到返回 null（暂缺，不编） */
function _rnt379ReadNum(v, cap) {
  var n = +v;
  if (v == null || !isFinite(n) || n < 0) return null;
  return Math.min(n, cap == null ? 1000000000000 : cap);
}
function _rnt379Cash() {
  var st = _rnt379State();
  var c = st && st.money ? st.money.cash : null;
  return (typeof c === 'number' && isFinite(c)) ? c : null;
}
function _rnt379Reject(reason, msg, extra) {
  var r = { ok: false, reason: reason, msg: msg };
  if (extra) Object.keys(extra).forEach(function (k) { r[k] = extra[k]; });
  _rnt379Msg = msg;
  return r;
}
function _rnt379KindId(v) {
  if (_rnt379Kinds.indexOf(v) >= 0) return v;
  var hit = null;
  _rnt379Kinds.forEach(function (k) {
    if (_rnt379KindNames[k] === v) hit = k;
  });
  return hit;
}
/* 办事花费：底钱加照现月租算的跑动花费，封顶；清洗时
 * 照同一规矩重算对平。 */
function _rnt379Cost(kind, rentYuan) {
  var kp = _rnt379Params[kind];
  var rent = Math.max(0, Math.round(+rentYuan || 0));
  var sub = Math.round(rent * kp.rentPct / 100) * 100;
  var total = Math.min(kp.capYuan, kp.baseYuan + sub);
  return { baseYuan: kp.baseYuan, subYuan: total - kp.baseYuan,
    totalYuan: total };
}
function _rnt379BadId(id) {
  return id == null || String(id) === '' || String(id) === '__proto__' ||
    String(id) === 'constructor' || String(id) === 'prototype';
}
function _rnt379Stores() {
  var st = _rnt379State();
  var list = st && _rnt379IsObj(st.stores) && Array.isArray(st.stores.list)
    ? st.stores.list : [];
  return list.filter(function (s) {
    return _rnt379IsObj(s) && !_rnt379BadId(s.id);
  }).slice(0, 1000);
}
function _rnt379StoreById(id) {
  var found = null;
  _rnt379Stores().forEach(function (s) {
    if (String(s.id) === String(id)) found = s;
  });
  return found;
}
function _rnt379Open(store) {
  return !!store && (!store.status || store.status === '营业中');
}
/* 总部行政牵头人：读总部名单里拓展建设中心那位（租约
 * 归口在那儿），读不到就只说总部行政，不编人名。 */
function _rnt379AdminName() {
  try {
    if (typeof DEPTS !== 'undefined' && Array.isArray(DEPTS)) {
      for (var i = 0; i < DEPTS.length; i++) {
        if (DEPTS[i] && DEPTS[i].id === 'exp' && DEPTS[i].lead) {
          var name = String(DEPTS[i].lead).split('·')[0].trim();
          if (name) return name.slice(0, 24);
        }
      }
    }
  } catch (e) {}
  return '';
}

/* ---------- 状态：懒种子只看不落键、坏档清洗 ---------- */
function _rnt379HasState() {
  try {
    return !!(typeof GAME !== 'undefined' && GAME.state && GAME.state.cross &&
      GAME.state.cross.rent379 &&
      typeof GAME.state.cross.rent379 === 'object' &&
      !Array.isArray(GAME.state.cross.rent379));
  } catch (e) { return false; }
}
function _rnt379Blank(today) {
  var stores = {};
  try { Object.setPrototypeOf(stores, null); } catch (e) {}
  return { v: 1, seq: 0, engagedDay: today, stores: stores, entries: [] };
}
/* 下一张单号的序号：至多九位，旧记录序号顶到上限时挑
 * 一个眼下没占用的小序号，单号样子始终认得出。 */
function _rnt379NextSeq(st0) {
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
 * 件、当时现月租多少；清洗留记录时这类先留。流水整本
 * 扫。 */
function _rnt379JournalVerified() {
  var hits = [];
  var st = _rnt379State();
  var journal = st && st.money ? st.money.journal : null;
  if (!Array.isArray(journal)) return hits;
  journal.forEach(function (e) {
    if (!e || typeof e !== 'object') return;
    var memo = String(e.memo || '');
    var kind = memo.indexOf('提前续约锁价 ') === 0 ? 'lock'
      : memo.indexOf('请人谈判压价 ') === 0 ? 'talk' : '';
    if (!kind) return;
    var m = /RT-(\d{8})-(\d{3,9})(?!\d)/.exec(memo);
    if (!m) return;
    var rentM = / 现月租 ¥([\d,]+)（单号 /.exec(memo);
    var biz = (e.bizRef && typeof e.bizRef === 'object' &&
      !Array.isArray(e.bizRef)) ? e.bizRef : null;
    if (!biz || biz.type !== 'rent379' || biz.id == null) return;
    hits.push({
      docNo: m[0], kind: kind,
      day: Math.floor(_rnt379Num(e.day, 0, 100000, 0)),
      amountYuan: Math.round(-_rnt379Num(e.amountC, -10000000000000, 0, 0) / 100),
      rentYuan: rentM ? +rentM[1].replace(/,/g, '') : 0,
      bizId: String(biz.id),
    });
  });
  return hits;
}
/* 流水覆盖得到这天没有：总账在场且这天没被滚动淘汰，
 * 真办过的必在流水里留凭证；对不上凭证的记录是假的，
 * 不留、不设冷却（照信用那张卡原账对不上的口径）。总
 * 账不在场或这天已被淘汰，验不了，不拿它卡记录。 */
function _rnt379JournalCovered(day) {
  var st = _rnt379State();
  var money = st && _rnt379IsObj(st.money) ? st.money : null;
  if (!money || !Array.isArray(money.journal)) return false;
  try {
    if (typeof LEDGER === 'undefined' || !LEDGER ||
        typeof LEDGER.post !== 'function') return false;
  } catch (e) { return false; }
  var dropped = +money.journalDroppedDay;
  return !(isFinite(dropped) && dropped >= day);
}
/* 坏档清洗：只认白名单字段。记录须种类对、店号样子对、
 * 报价正好是现月租照涨幅算出的那一份、每月多交正好对
 * 平、办事花费照规矩重算正好对平、单号样子对且单号里
 * 的日子与记录日子对得上、到期日子与离到期天数对得
 * 上、日子不在往后。合格记录先全筛出来再排新旧截断，
 * 前面堆多少垃圾也挤不掉真记录；重复单号在流水验真排
 * 序之后才去重，同单号优先留流水对得上的那笔。同一家
 * 店挨得比三十天还近的后到记录不留；每店上回日子与次
 * 数由留下的记录现算，单独塞的假日子不算数。只清洗已
 * 有状态，不给旧档添格。 */
function _rnt379Clean(st) {
  if (!st || typeof st !== 'object' || Array.isArray(st)) return null;
  var today = _rnt379Day();
  var P = _rnt379Params;
  var hits = _rnt379JournalVerified();
  var entries = [];
  (Array.isArray(st.entries) ? st.entries : [])
    .forEach(function (o) {
      if (!o || typeof o !== 'object' || Array.isArray(o)) return;
      var kind = _rnt379KindId(o.kind);
      if (!kind || _rnt379BadId(o.storeId)) return;
      var rent = Math.round(_rnt379Num(o.rentBefore, 0, 5000000, 0));
      var quoteBp = Math.round(_rnt379Num(o.quoteBpBefore, -10000, 10000, -10001));
      if (!(rent > 0) || !(quoteBp > 0)) return;
      var quote = Math.round(rent * (1 + quoteBp / 10000));
      if (Math.round(_rnt379Num(o.quoteBefore, 0, 10000000, 0)) !== quote) return;
      if (Math.round(_rnt379Num(o.deltaBefore, 0, 5000000, 0)) !== quote - rent) return;
      var cost = _rnt379Cost(kind, rent);
      if (Math.round(_rnt379Num(o.baseYuan, 0, 1e12, 0)) !== cost.baseYuan ||
          Math.round(_rnt379Num(o.subYuan, 0, 1e12, 0)) !== cost.subYuan ||
          Math.round(_rnt379Num(o.totalYuan, 0, 1e12, 0)) !== cost.totalYuan) return;
      var ratio = null;
      if (o.ratioBefore != null) {
        var rn = _rnt379Num(o.ratioBefore, -1, 1000, -1);
        if (!(rn >= 0)) return;
        ratio = _rnt379Round1(rn);
      }
      var profit = null;
      if (o.profitBefore != null) {
        var pn = _rnt379Num(o.profitBefore, -100000001, 100000000, -100000001);
        if (!(pn > -100000001)) return;
        profit = Math.round(pn);
      }
      var day = Math.round(_rnt379Num(o.day, 0, 100000, 0));
      if (!(day >= 1) || day > today) return;
      var daysLeft = Math.round(_rnt379Num(o.daysLeftBefore, -100000, 100000, 100001));
      if (daysLeft < -720 || daysLeft > P.renewWindowDays) return;
      var endDay = Math.round(_rnt379Num(o.endDayBefore, 0, 100000, 0));
      if (endDay !== day + daysLeft) return;
      var docNo = String(o.docNo || '');
      var m = /^RT-(\d{8})-(\d{3,9})$/.exec(docNo);
      if (!m || m[1] !== _rnt379Ymd(day)) return;
      entries.push({
        id: 'rent379-' + (+m[2]), docNo: docNo, kind: kind,
        kindName: _rnt379KindNames[kind],
        storeId: String(o.storeId),
        storeName: String(o.storeName || '门店').slice(0, 60),
        rentBefore: rent, quoteBefore: quote, quoteBpBefore: quoteBp,
        deltaBefore: quote - rent, ratioBefore: ratio,
        profitBefore: profit, daysLeftBefore: daysLeft,
        endDayBefore: endDay,
        baseYuan: cost.baseYuan, subYuan: cost.subYuan,
        totalYuan: cost.totalYuan,
        day: day, basis: String(o.basis || '').slice(0, 240),
        seqNo: +m[2], verified: false,
      });
    });
  /* 公司流水一笔只认一笔记录：认领绑流水上的 bizRef
   * （店号对上）加单号、日子、金额、摘要里的种类与现
   * 月租，假记录换家店、换个种类抢不到真记录那笔流
   * 水；认领次序按记录内容定死，不靠存档里摆的先后。 */
  entries.slice().sort(function (a, b) {
    if (a.seqNo !== b.seqNo) return a.seqNo - b.seqNo;
    var ja = JSON.stringify(a), jb = JSON.stringify(b);
    return ja < jb ? -1 : ja > jb ? 1 : 0;
  }).forEach(function (e) {
    for (var i = 0; i < hits.length; i++) {
      if (hits[i].docNo === e.docNo && hits[i].day === e.day &&
          hits[i].amountYuan === e.totalYuan &&
          hits[i].bizId === e.storeId && hits[i].kind === e.kind &&
          hits[i].rentYuan === e.rentBefore) {
        hits.splice(i, 1);
        e.verified = true;
        break;
      }
    }
  });
  /* 流水覆盖得到却对不上凭证的假记录整笔不留，不设冷
   * 却堵真干预；流水验不了的旧记录照留。 */
  entries = entries.filter(function (e) {
    return e.verified || !_rnt379JournalCovered(e.day);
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
  /* 截断先保每家店最近一笔且这部分不受上限截：店多记
   * 录多时，旧记录再多也挤不掉某家店上回办理的日子、
   * 让冷却提前失效；其余记录再照上限补。 */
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
  return {
    v: 1, seq: seq,
    engagedDay: Math.min(today,
      Math.round(_rnt379Num(st.engagedDay, 0, 100000, 0))),
    stores: storeRecs, entries: entries,
  };
}
function _rnt379Peek() {
  if (!_rnt379HasState()) return null;
  try {
    var clean = _rnt379Clean(GAME.state.cross.rent379);
    if (clean) GAME.state.cross.rent379 = clean;
    return clean;
  } catch (e) { return null; }
}
function _rnt379Ensure() {
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return null;
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object' ||
      Array.isArray(GAME.state.cross)) {
    GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  if (!_rnt379HasState()) GAME.state.cross.rent379 = _rnt379Blank(_rnt379Day());
  return _rnt379Peek();
}
/* 读档后以存档为准：传存档里的 rent379，旧档传
 * undefined 删掉残留，不串档。 */
function rent379Restore(saved) {
  if (arguments.length === 0) return _rnt379Peek();
  _rnt379Msg = ''; _rnt379Confirm = ''; _rnt379SelId = '';
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return null;
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object' ||
      Array.isArray(GAME.state.cross)) {
    GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  if (saved && typeof saved === 'object' && !Array.isArray(saved)) {
    GAME.state.cross.rent379 =
      _rnt379Clean(JSON.parse(JSON.stringify(saved)));
  } else {
    delete GAME.state.cross.rent379;
  }
  return _rnt379Peek();
}

/* ---------- 读现账（只读，不落键、不替别家的账落键） ---------- */
/* 近三个月这家店交租记录：只认挂店号的租金出账，本卡
 * 办事费不算交租。流水不在场返回 null；认不到返回零
 * 笔——只说没认到，不等于没交过。 */
function _rnt379RentPaid(storeId, today) {
  var st = _rnt379State();
  var journal = st && st.money ? st.money.journal : null;
  if (!Array.isArray(journal)) return null;
  var count = 0, yuan = 0, lastDay = 0;
  journal.forEach(function (e) {
    if (!e || typeof e !== 'object' || e.acct !== 'rent') return;
    var biz = _rnt379IsObj(e.bizRef) ? e.bizRef : null;
    if (!biz || String(biz.id) !== String(storeId) || biz.type === 'rent379') return;
    var day = Math.round(_rnt379Num(e.day, 0, 100000, 0));
    if (!(day > today - 90 && day <= today)) return;
    var amt = _rnt379Num(e.amountC, -10000000000, 0, 0);
    if (!(amt < 0)) return;
    count++;
    yuan += Math.round(-amt / 100);
    if (day > lastDay) lastDay = day;
  });
  return { count: count, yuan: yuan, lastDay: lastDay,
    lastTxt: lastDay ? _rnt379Date(lastDay) : '' };
}
/* 已经有人在跟房东或商场谈这家店的租金吗：租约谈判谈
 * 起来或谈妥、综合体续约谈起来、提成租金谈判办着。只
 * 窥各家记录原样，不替人家清洗、不落键。 */
function _rnt379ExistingTalk(store, lease) {
  var talk = lease && _rnt379IsObj(lease.talk) ? lease.talk : null;
  if (talk && talk.status === 'agreed') return '已经跟房东谈妥了，就差正式签约';
  if (talk && talk.status === 'talking') return '已经跟房东谈起来了';
  var mallTalk = lease && _rnt379IsObj(lease.mallTalk) ? lease.mallTalk : null;
  if (mallTalk && mallTalk.status === 'agreed') return '已经跟综合体招商部谈妥了，就差正式签约';
  if (mallTalk && mallTalk.status === 'talking') return '已经跟综合体招商部谈起来了';
  var st = _rnt379State();
  var cross = st && _rnt379IsObj(st.cross) ? st.cross : null;
  var box = cross && _rnt379IsObj(cross.rentops) ? cross.rentops : null;
  var talks = box && Array.isArray(box.talks) ? box.talks.slice(0, 200) : [];
  var found = '';
  talks.forEach(function (t) {
    if (_rnt379IsObj(t) && String(t.storeId) === String(store.id)) {
      found = '正在跟商场谈这家店的租金样子';
    }
  });
  return found;
}
function _rnt379Pressure(daysLeft) {
  if (daysLeft == null) return { key: 'unknown', name: '到期日子暂缺' };
  if (daysLeft < 0) return { key: 'overdue', name: '已经到期' };
  if (daysLeft <= 30) return { key: 'month', name: '一个月内到期' };
  if (daysLeft <= 90) return { key: 'quarter', name: '三个月内到期' };
  if (daysLeft <= _rnt379Params.renewWindowDays) {
    return { key: 'window', name: '半年内到期' };
  }
  return { key: 'early', name: '离到期还早' };
}
/* 一家店眼下这一串：到期日与现月租→房东报价→租金占
 * 营收比与到期压力→交租往来→涨幅传到利润与集团现金。
 * 租约台账不在场时只认门店对象上记着的租约字段，认不
 * 到明说暂缺，不按面积现算一份冒充现账。 */
function _rnt379Row(store, today) {
  var ld = _rnt379IsObj(store.lastDay) ? store.lastDay : {};
  var todayRevenue = _rnt379ReadNum(store.revenue, 100000000);
  var lastRevenue = _rnt379ReadNum(ld.revenue, 100000000);
  var revenue = todayRevenue == null ? lastRevenue : todayRevenue;
  var row = {
    id: String(store.id), rawId: store.id,
    name: String(store.name || '门店').slice(0, 60),
    city: String(store.city || '').slice(0, 20),
    zone: String(store.zone || '').slice(0, 20),
    mgr: String(store.mgr || '').trim().slice(0, 24),
    open: _rnt379Open(store),
    status: String(store.status || '营业中').slice(0, 20),
    area: null, mode: '', modeName: '', materialized: null,
    leaseKnown: false, endDay: null, endTxt: '', daysLeft: null,
    pressureKey: 'unknown', pressureName: '到期日子暂缺',
    monthlyRent: null, rentPerSqm: null, depositHeld: null,
    escPct: null, freeDaysLeft: null, arrears: null,
    overdueMonths: null, rentLateCount: null, onTime: null,
    talkStatus: '', existingTalk: '',
    quoteKnown: false, quotePct: null, quoteBp: null,
    quoteRent: null, deltaYuan: null,
    dailyRevenue: revenue == null ? null : Math.round(revenue),
    revenueApprox: !(todayRevenue > 0) && lastRevenue > 0,
    ratioPct: null, quoteRatioPct: null,
    profit: null, rentPaid: null,
    helpCount: 0, lastDay: 0, lastTxt: '', nextDay: 0, nextTxt: '',
    missing: [],
  };
  var area = _rnt379ReadNum(store.area, 100000);
  row.area = area == null ? null : Math.round(area);
  var ledger = null, lease = null;
  try {
    if (typeof propLeaseLedger === 'function') ledger = propLeaseLedger(store);
  } catch (e) {}
  try {
    if (typeof propLeaseOf === 'function') lease = propLeaseOf(store);
  } catch (e) {}
  if (ledger && _rnt379IsObj(ledger)) {
    row.leaseKnown = true;
    row.mode = String(ledger.mode || '');
    row.materialized = ledger.materialized === true;
    row.endDay = typeof ledger.endDay === 'number' && isFinite(ledger.endDay)
      ? Math.floor(ledger.endDay) : null;
    var rent = _rnt379ReadNum(ledger.monthlyRent, 5000000);
    row.monthlyRent = rent == null ? null : Math.round(rent);
    var perSqm = _rnt379ReadNum(ledger.rentPerSqm, 2000);
    row.rentPerSqm = perSqm == null ? null : _rnt379Round1(perSqm);
    var dep = _rnt379ReadNum(ledger.depositHeld, 100000000);
    row.depositHeld = dep == null ? null : Math.round(dep);
    var esc = _rnt379ReadNum(ledger.escPct, 0.15);
    row.escPct = esc == null ? null : esc;
    var free = _rnt379ReadNum(ledger.freeDaysLeft, 10000);
    row.freeDaysLeft = free == null ? null : Math.floor(free);
    var arr = _rnt379Num(ledger.arrears, -100000000, 100000000, NaN);
    row.arrears = isFinite(arr) ? Math.round(arr) : null;
    var od = _rnt379ReadNum(ledger.overdueMonths, 24);
    row.overdueMonths = od == null ? null : Math.floor(od);
    if (ledger.leverage && typeof ledger.leverage.onTime === 'boolean') {
      row.onTime = ledger.leverage.onTime;
    }
    if (lease && _rnt379IsObj(lease)) {
      var late = _rnt379ReadNum(lease.rentLateCount, 99);
      row.rentLateCount = late == null ? null : Math.floor(late);
      var talk = _rnt379IsObj(lease.talk) ? lease.talk : null;
      var mallTalk = _rnt379IsObj(lease.mallTalk) ? lease.mallTalk : null;
      row.talkStatus = talk ? String(talk.status || '')
        : mallTalk ? String(mallTalk.status || '') : '';
    }
    /* 续租报价只认房东已经开口的那一份 */
    var quotePct = null;
    if (row.mode === 'lease' && ledger.window && ledger.window.open &&
        ledger.ask && isFinite(+ledger.ask.pct)) {
      quotePct = +ledger.ask.pct;
    } else if (row.mode === 'mall' && lease && _rnt379IsObj(lease.mallTalk)) {
      var mt = lease.mallTalk;
      var terms = mt.status === 'agreed' && _rnt379IsObj(mt.agreed)
        ? mt.agreed : _rnt379IsObj(mt.counter) ? mt.counter : null;
      if (terms && isFinite(+terms.basePct) &&
          (mt.status === 'talking' || mt.status === 'broken' ||
           mt.status === 'agreed')) {
        quotePct = +terms.basePct;
      }
    }
    if (quotePct != null && row.monthlyRent > 0) {
      row.quoteBp = Math.round(_rnt379Num(quotePct, -0.5, 1, 0) * 10000);
      row.quotePct = row.quoteBp / 10000;
      row.quoteRent = Math.round(row.monthlyRent * (1 + row.quotePct));
      row.deltaYuan = row.quoteRent - row.monthlyRent;
      row.quoteKnown = true;
    }
  } else {
    /* 租约台账不在场：只认门店对象上记着的字段 */
    var p = _rnt379IsObj(store.property) ? store.property : null;
    var rentRaw = _rnt379ReadNum(store.rentMonthly, 5000000);
    if (rentRaw == null) {
      var daily = _rnt379ReadNum(store.dailyRent, 1000000);
      if (daily != null && daily > 0) rentRaw = daily * 30;
    }
    if (p || rentRaw != null) {
      row.leaseKnown = true;
      row.mode = p ? String(p.mode || 'lease') : 'lease';
      row.materialized = !!p;
      row.monthlyRent = rentRaw == null ? null : Math.round(rentRaw);
      if (p && typeof p.endDay === 'number' && isFinite(p.endDay)) {
        row.endDay = Math.floor(p.endDay);
      } else if (typeof store.leaseEndDay === 'number' &&
          isFinite(store.leaseEndDay)) {
        row.endDay = Math.floor(store.leaseEndDay);
      } else if (typeof store.leaseDaysLeft === 'number' &&
          isFinite(store.leaseDaysLeft)) {
        row.endDay = today + Math.round(store.leaseDaysLeft);
      }
      if (p) {
        var dep2 = _rnt379ReadNum(p.depositHeld, 100000000);
        row.depositHeld = dep2 == null ? null : Math.round(dep2);
        var free2 = _rnt379ReadNum(p.freeDaysLeft, 10000);
        row.freeDaysLeft = free2 == null ? null : Math.floor(free2);
        var arr2 = _rnt379Num(p.arrears, -100000000, 100000000, NaN);
        row.arrears = isFinite(arr2) ? Math.round(arr2) : null;
        var late2 = _rnt379ReadNum(p.rentLateCount, 99);
        row.rentLateCount = late2 == null ? null : Math.floor(late2);
      }
    }
  }
  row.modeName = _rnt379ModeNames[row.mode] || '';
  if (row.endDay != null) {
    row.daysLeft = row.endDay - today;
    row.endTxt = _rnt379Date(row.endDay);
  }
  var pressure = _rnt379Pressure(row.daysLeft);
  row.pressureKey = pressure.key;
  row.pressureName = pressure.name;
  row.existingTalk = _rnt379ExistingTalk(store, lease);
  if (row.monthlyRent != null && row.dailyRevenue > 0) {
    row.ratioPct = _rnt379Round1(
      row.monthlyRent / (row.dailyRevenue * 30) * 100);
    if (row.quoteRent != null) {
      row.quoteRatioPct = _rnt379Round1(
        row.quoteRent / (row.dailyRevenue * 30) * 100);
    }
  }
  if (!row.open) return row;
  row.rentPaid = _rnt379RentPaid(store.id, today);
  /* 本月利润拆解：只认挂店号流水逐分对平的那一份 */
  try {
    if (typeof cost354StoreView === 'function') {
      var pv = cost354StoreView(store.id);
      if (pv && pv.known && pv.revC != null && pv.profitC != null) {
        var rentRow = null;
        if (pv.fixed && Array.isArray(pv.fixed.rows)) {
          pv.fixed.rows.forEach(function (r) {
            if (r && r.acct === 'rent') rentRow = r;
          });
        }
        row.profit = {
          ymTxt: String(pv.ymTxt || ''),
          revYuan: Math.round(pv.revC / 100),
          rentPaidYuan: rentRow && rentRow.amtC != null
            ? Math.round(rentRow.amtC / 100) : null,
          fixedYuan: pv.fixed && pv.fixed.totalC != null
            ? Math.round(pv.fixed.totalC / 100) : null,
          profitYuan: Math.round(pv.profitC / 100),
          profitPct: pv.profitPct == null ? null : pv.profitPct,
        };
      }
    }
  } catch (e) {}
  if (!row.leaseKnown) row.missing.push('租约到期日与现月租');
  else {
    if (row.endDay == null) row.missing.push('租约到期日');
    if (row.monthlyRent == null) row.missing.push('现月租');
    if (!row.quoteKnown && (row.mode === 'lease' || row.mode === 'mall')) {
      row.missing.push('房东续租报价');
    }
  }
  row.missing.push('房东姓名与联系方式');
  if (row.dailyRevenue == null) row.missing.push('日营收');
  if (!row.profit) row.missing.push('本月利润拆解');
  return row;
}

/* 干预一回的账：照现月租算办事花费，能不能办、为什么
 * 不能，都在这里说清。 */
function _rnt379Step(row, kind, today, cash) {
  var cost = row && row.monthlyRent > 0
    ? _rnt379Cost(kind, row.monthlyRent)
    : { baseYuan: _rnt379Params[kind].baseYuan, subYuan: 0, totalYuan: 0 };
  var why = '';
  if (!row) why = '没认出这是哪家店';
  else if (!row.open) {
    why = '这家店眼下没在营业（' + row.status + '），租约的事等开起来再办';
  } else if (!row.leaseKnown || row.monthlyRent == null || row.endDay == null) {
    why = '这家店租约到期日与现月租暂缺，先等租约记进来，不凭空花钱';
  } else if (row.mode === 'owned' || row.mode === 'selfDev') {
    why = '这家店' + row.modeName + '，没有房东要涨租，这笔钱不用花';
  } else if (row.mode === 'closed') {
    why = '这家店已经撤了，铺子都退回去了';
  } else if (row.daysLeft > _rnt379Params.renewWindowDays) {
    why = '租约' + row.endTxt + '才到期，还没进续租窗口，房东还没正式开价，现在花钱太早';
  } else if (row.daysLeft < -720 || row.monthlyRent > 5000000 ||
      (row.ratioPct != null && row.ratioPct > 1000) ||
      (row.profit && Math.abs(row.profit.profitYuan) > 100000000)) {
    /* 入口预检与清洗同规则：到期日子过期太久、月租与占
     * 比大得离谱的账，办了记录也留不下、冷却设不上，
     * 先把租约账核对清楚再办，免得钱花了还能连点。 */
    why = '这家店租约账上的到期日子与月租对不上眼下的日子，像是记错了，先把租约核对清楚再办';
  } else if (!row.quoteKnown) {
    why = row.mode === 'mall'
      ? '综合体招商部还没开口报续约价，先等他们开价再办'
      : '房东续租报价暂缺，先等房东开价再办';
  } else if (!(row.deltaYuan > 0)) {
    why = '房东报价' + _rnt379PctTxt(row.quotePct) +
      '，续租不涨价，眼下花这笔钱是白花';
  } else if (row.freeDaysLeft > 0) {
    why = '这家店还在免租期里，还剩 ' + row.freeDaysLeft +
      ' 天，免租用完再谈，免得两头占便宜房东不认';
  } else if (row.existingTalk) {
    why = row.existingTalk + '，同一场谈判不办两遍';
  } else if (row.nextDay > today) {
    why = '上回' + row.lastTxt + '刚给这家店办过，' +
      row.nextTxt + '之后再办下一回';
  } else if (cash == null) why = '公司现金的账还没对上，先不办';
  else if (cash < cost.totalYuan) {
    why = '这一回要花 ' + _rnt379Money(cost.totalYuan) +
      '，公司现金只有 ' + _rnt379Money(cash) + '，还差 ' +
      _rnt379Money(cost.totalYuan - cash);
  }
  return {
    kind: kind, kindName: _rnt379KindNames[kind],
    baseYuan: cost.baseYuan, subYuan: cost.subYuan,
    totalYuan: cost.totalYuan,
    can: !why, why: why || '现在就可以办',
  };
}
/* 选中店的链条逐环摆：每一环读数与一句话，读不到明说
 * 暂缺；机会成本与三方关系各占一环。 */
function _rnt379Chain(row, group, adminName) {
  var steps = [];
  if (!row) return steps;
  var mgrTxt = row.mgr ? '店长' + row.mgr : '店长还没登记';
  var landlordTxt = row.mode === 'mall' ? '综合体招商部' : '房东';
  if (!row.open) {
    steps.push({ key: 'closed', label: '这家店眼下没在营业',
      value: row.status, known: true,
      text: mgrTxt + '带着的这家店眼下没在营业，房租这串先摆不了，等开起来再看。' });
    return steps;
  }
  /* 一、租约与到期 */
  var leaseText;
  if (!row.leaseKnown) {
    leaseText = '这家店租约到期日与现月租暂缺，房租这串先摆不了，不编到期日；' +
      mgrTxt + '手里这份租约记进来，这里就会摆出来。';
  } else if (row.mode === 'owned' || row.mode === 'selfDev') {
    leaseText = '这家店' + row.modeName + '，没有房东到期涨租这回事' +
      (row.monthlyRent != null
        ? '，眼下每月物业一类花费约 ' + _rnt379Money(row.monthlyRent) : '') +
      '。下面几环只摆营收与利润对照。';
  } else {
    leaseText = '这家店是' + row.modeName +
      (row.area ? '，' + row.area + ' 平方米' : '') +
      (row.monthlyRent != null
        ? '，现月租 ' + _rnt379Money(row.monthlyRent) +
          (row.rentPerSqm ? '（每平方米 ' + _rnt379Money(row.rentPerSqm) + '）' : '')
        : '，现月租暂缺') +
      (row.endDay != null
        ? '，租约' + row.endTxt + '到期，' +
          (row.daysLeft < 0
            ? '已经到期 ' + (-row.daysLeft) + ' 天还没续上'
            : '还剩 ' + row.daysLeft + ' 天')
        : '，到期日子暂缺') +
      (row.depositHeld != null
        ? '；押金压在' + landlordTxt + '手里 ' + _rnt379Money(row.depositHeld) : '') +
      (row.escPct ? '；租约里写着每年递增 ' +
        _rnt379Round1(row.escPct * 100) + '%' : '') +
      (row.freeDaysLeft > 0 ? '；眼下还在免租期，还剩 ' +
        row.freeDaysLeft + ' 天' : '') +
      (row.materialized === false
        ? '。这家店租约还没单独记在册，上面按开局租约摆，签过新约后以新约为准'
        : '') + '。';
  }
  steps.push({ key: 'lease', label: '一、租约到期日与现月租',
    known: row.leaseKnown,
    value: !row.leaseKnown ? '暂缺'
      : row.endDay == null ? '到期暂缺'
      : row.daysLeft < 0 ? '已到期 ' + (-row.daysLeft) + ' 天'
      : '还剩 ' + row.daysLeft + ' 天',
    text: leaseText });
  /* 二、房东续租报价 */
  var quoteText;
  if (row.mode === 'owned' || row.mode === 'selfDev') {
    quoteText = '自家铺面没有续租报价这一环，省下的租金就是不用跟' +
      landlordTxt + '谈的那一份。';
  } else if (!row.quoteKnown) {
    quoteText = row.daysLeft != null &&
        row.daysLeft > _rnt379Params.renewWindowDays
      ? '还没进续租窗口，' + landlordTxt + '还没正式开价，续租报价暂缺，不拿还没摆上桌的数冒充；' +
        _rnt379Date(row.endDay - _rnt379Params.renewWindowDays) +
        '起进了窗口，报价就会摆在这里。'
      : landlordTxt + '还没开口报续约价，续租报价暂缺；' +
        '先约' + landlordTxt + '谈起来，报价摆上桌再算涨多少。';
  } else {
    quoteText = landlordTxt + '续租开口' + _rnt379PctTxt(row.quotePct) +
      '，月租从 ' + _rnt379Money(row.monthlyRent) + ' 到 ' +
      _rnt379Money(row.quoteRent) + '，每月多交 ' +
      _rnt379Money(row.deltaYuan) + '，一年多交 ' +
      _rnt379Money(row.deltaYuan * 12) +
      (row.talkStatus === 'agreed' ? '。这一价已经谈妥，就差正式签约'
        : row.talkStatus === 'talking' ? '。眼下正谈着，这一价还没定死'
        : row.talkStatus === 'broken' ? '。上一轮谈崩了，' + landlordTxt +
          '咬死这一价'
        : '。这一价摆在桌上，签不签、还不还价由老板定') + '。';
  }
  steps.push({ key: 'quote', label: '二、房东续租报价',
    known: row.quoteKnown,
    value: row.quoteKnown
      ? _rnt379PctTxt(row.quotePct) + ' · ' + _rnt379Money(row.quoteRent)
      : '暂缺',
    text: quoteText });
  /* 三、租金占营收比与到期压力 */
  var ratioText;
  if (row.ratioPct == null) {
    ratioText = '日营收或现月租暂缺，租金占营收几成先算不了，不编占比；' +
      '到期压力眼下是「' + row.pressureName + '」。';
  } else {
    ratioText = (row.revenueApprox ? '昨日日营收约 ' : '今日日营收约 ') +
      _rnt379Money(row.dailyRevenue) + '，照这个数折算一个月，租金占营收约 ' +
      row.ratioPct + '%' +
      (row.quoteRatioPct != null
        ? '，照房东报价续租就占约 ' + row.quoteRatioPct + '%' : '') +
      '。到期压力眼下是「' + row.pressureName + '」' +
      (row.pressureKey === 'overdue'
        ? '，到期没续上还占着铺子，租金会上浮，拖一天贵一天'
        : row.pressureKey === 'month' || row.pressureKey === 'quarter'
          ? '，再拖下去谈判桌上就没多少回旋'
          : row.pressureKey === 'window'
            ? '，现在谈还有时间慢慢磨'
            : '，眼下不用急着花钱') + '。';
  }
  steps.push({ key: 'ratio', label: '三、租金占营收比与到期压力',
    known: row.ratioPct != null,
    value: row.ratioPct == null ? '暂缺' : '占营收约 ' + row.ratioPct + '%',
    text: ratioText });
  /* 四、跟房东的交租往来 */
  var relationText;
  if (row.mode === 'owned' || row.mode === 'selfDev') {
    relationText = '自家铺面不用看' + landlordTxt + '脸色，交租往来这一环空着。';
  } else if (row.arrears > 0 || row.rentLateCount > 0 ||
      row.overdueMonths > 0) {
    relationText = '这家店跟' + landlordTxt + '的往来不算干净：' +
      (row.arrears > 0 ? '还欠着租金 ' + _rnt379Money(row.arrears) + '；' : '') +
      (row.rentLateCount > 0 ? '记着迟交过 ' + row.rentLateCount + ' 回；' : '') +
      (row.overdueMonths > 0 ? '逾期占铺已经 ' + row.overdueMonths + ' 个月；' : '') +
      '谈续租时' + landlordTxt + '先翻这本账，底线就硬一截。';
  } else if (row.onTime === true || (row.rentPaid && row.rentPaid.count > 0)) {
    relationText = '这家店交租往来干净：没记下欠租、没记下迟交' +
      (row.rentPaid && row.rentPaid.count > 0
        ? '，近三个月流水里认到 ' + row.rentPaid.count +
          ' 笔租金出账共 ' + _rnt379Money(row.rentPaid.yuan) +
          '，最近一笔在' + row.rentPaid.lastTxt
        : '') +
      '。谈续租时这份干净就是一句话：准时交租的租客，' +
      landlordTxt + '也不想换。';
  } else {
    relationText = '这家店跟' + landlordTxt + '的交租往来暂缺：' +
      (row.rentPaid == null
        ? '公司流水不在场，交过几笔先看不了'
        : '近三个月流水里没认到这家店的租金出账，没认到不等于没交过') +
      '，欠租与迟交也没记下。' + landlordTxt +
      '姓名与联系方式现账没有，暂缺不编。';
  }
  if (row.mode !== 'owned' && row.mode !== 'selfDev' &&
      relationText.indexOf('暂缺不编') < 0) {
    relationText += landlordTxt + '姓名与联系方式现账没有，暂缺不编。';
  }
  steps.push({ key: 'relation', label: '四、跟房东的交租往来',
    known: row.arrears != null || row.onTime != null ||
      !!(row.rentPaid && row.rentPaid.count > 0),
    value: row.arrears > 0 ? '欠租 ' + _rnt379Money(row.arrears)
      : row.onTime === true ? '交租干净' : '暂缺',
    text: relationText });
  /* 五、涨幅传到单店利润与集团现金 */
  var moneyText;
  if (!row.profit && !row.quoteKnown) {
    moneyText = '本月利润拆解与续租报价都暂缺，涨幅传到账上多少先算不了，不编数。';
  } else {
    moneyText = (row.profit
      ? row.profit.ymTxt + '挂这家店号的流水拆开：营收 ' +
        _rnt379Money(row.profit.revYuan) +
        (row.profit.rentPaidYuan != null
          ? '，已记租金花费 ' + _rnt379Money(row.profit.rentPaidYuan) : '') +
        (row.profit.fixedYuan != null
          ? '，固定及半固定成本 ' + _rnt379Money(row.profit.fixedYuan) : '') +
        '，经营利润 ' + _rnt379Money(row.profit.profitYuan) +
        (row.profit.profitPct != null
          ? '（利润率 ' + row.profit.profitPct + '%）' : '') + '。'
      : '本月利润拆解暂缺，挂店号的流水还没认到，不编拆分。') +
      (row.quoteKnown && row.deltaYuan > 0
        ? '照房东报价续租，每月多交 ' + _rnt379Money(row.deltaYuan) +
          '；其他都不变的话，这家店月利润就少这一截' +
          (row.profit
            ? '，拿本月利润比一比，约从 ' +
              _rnt379Money(row.profit.profitYuan) + ' 降到 ' +
              _rnt379Money(row.profit.profitYuan - row.deltaYuan)
            : '') +
          '，一年下来集团现金多出去 ' +
          _rnt379Money(row.deltaYuan * 12) + '。'
        : row.quoteKnown
          ? '房东报价不涨，续租这一环不往利润里添负担。'
          : '房东还没开价，涨幅对利润的影响等报价摆上桌再算。') +
      (group && group.quotedCount > 0
        ? '全公司眼下有 ' + group.quotedCount +
          ' 家店房东已经开价，都照报价续的话每月一共多交 ' +
          _rnt379Money(group.quotedDeltaYuan) + '；各家现月租加起来每月 ' +
          _rnt379Money(group.totalRentYuan) + '，公司现金眼下 ' +
          (group.cashYuan == null ? '暂缺' : _rnt379Money(group.cashYuan)) + '。'
        : '');
  }
  steps.push({ key: 'money', label: '五、涨幅传到利润与集团现金',
    known: !!row.profit || row.quoteKnown,
    value: row.profit
      ? '本月利润 ' + _rnt379Money(row.profit.profitYuan) : '暂缺',
    text: moneyText });
  /* 六、机会成本：提前锁价占现金 vs 拖到到期被涨价 */
  var lockCost = row.monthlyRent > 0
    ? _rnt379Cost('lock', row.monthlyRent).totalYuan : null;
  var talkCost = row.monthlyRent > 0
    ? _rnt379Cost('talk', row.monthlyRent).totalYuan : null;
  var oppText;
  if (!row.quoteKnown || !(row.deltaYuan > 0)) {
    oppText = '房东报价还没摆上桌，提前花钱锁价与等一等哪头划算先算不了；' +
      '现金先留在公司账上，等报价出来再比。';
  } else {
    oppText = '提前续约锁价眼下要花 ' + _rnt379Money(lockCost) +
      ' 办事费，现金先出去这一截，换的是把房东这一价谈定留书面确认、' +
      '不用拖到到期跟前被动；请人谈判压价花 ' + _rnt379Money(talkCost) +
      '，便宜些，但谈成多少以' + landlordTxt + '最后点头为准。' +
      '什么都不办、拖到到期照报价续，每月多交 ' +
      _rnt379Money(row.deltaYuan) + '、一年多交 ' +
      _rnt379Money(row.deltaYuan * 12) +
      '，办事费跟一年多交的比约是 ' +
      _rnt379Round1(lockCost / (row.deltaYuan * 12) * 100) +
      '%；可现金留在账上也能先紧着别的店。哪头划算，看这家店还开不开得久、' +
      '现金眼下紧不紧。';
  }
  steps.push({ key: 'opportunity', label: '六、提前锁价还是等一等',
    known: row.quoteKnown && row.deltaYuan > 0,
    value: row.quoteKnown && row.deltaYuan > 0
      ? '一年多交 ' + _rnt379Money(row.deltaYuan * 12) : '暂缺',
    text: oppText });
  /* 七、三方关系 */
  var adminTxt = adminName
    ? '总部行政（拓展建设中心' + adminName + '牵头）' : '总部行政';
  steps.push({ key: 'people', label: '七、谁和谁连着', known: true,
    value: mgrTxt,
    text: landlordTxt + '握着铺面与续租开价，' + mgrTxt +
      '守着这家店的生意与交租往来，店里赚不赚钱、交租干不干净，' +
      landlordTxt + '都看得见；' + adminTxt +
      '管租约台账、到期提醒与谈判跑动，老板亲手定锁价还是请人谈、' +
      '这一笔钱花不花。租约到期先动的是租金这一行，跟着动的是单店利润' +
      '与集团现金，拖过到期还没谈定，租金上浮先来、搬不搬的难题后到。' });
  return steps;
}
/* ---------- 一个月回看：办时各环读数对眼下同一家店 ---------- */
function _rnt379EntryView(e, rowById, today) {
  var row = rowById[e.storeId] || null;
  var dueDay = e.day + _rnt379Params.windowDays;
  var cmp = function (label, before, now, unit) {
    if (before == null && now == null) return '';
    return label + '办时' + (before == null ? '暂缺' : before + unit) +
      '、眼下' + (now == null ? '暂缺' : now + unit);
  };
  var parts = [
    cmp('现月租', _rnt379Money(e.rentBefore),
      row && row.monthlyRent != null ? _rnt379Money(row.monthlyRent) : null, ''),
    cmp('房东报价', _rnt379Money(e.quoteBefore),
      row && row.quoteRent != null ? _rnt379Money(row.quoteRent) : null, ''),
    cmp('租金占营收', e.ratioBefore, row ? row.ratioPct : null, '%'),
    cmp('本月利润', e.profitBefore == null ? null : _rnt379Money(e.profitBefore),
      row && row.profit ? _rnt379Money(row.profit.profitYuan) : null, ''),
    cmp('离到期', e.daysLeftBefore, row ? row.daysLeft : null, ' 天'),
  ].filter(Boolean);
  var text = _rnt379Date(e.day) + '给' + e.storeName + e.kindName +
    '（单号 ' + e.docNo + '），花了' +
    _rnt379Money(e.totalYuan) + '；' + parts.join('；') +
    (today >= dueDay
      ? '。已经满一个月，变化只对照，不都算到这一笔头上。'
      : '。还没满一个月，' + _rnt379Date(dueDay) + '再回看，变化只对照。');
  return {
    docNo: e.docNo, kind: e.kind, kindName: e.kindName,
    storeId: e.storeId, storeName: e.storeName,
    rentBefore: e.rentBefore,
    rentNow: row ? row.monthlyRent : null,
    quoteBefore: e.quoteBefore,
    quoteNow: row ? row.quoteRent : null,
    ratioBefore: e.ratioBefore, ratioNow: row ? row.ratioPct : null,
    profitBefore: e.profitBefore,
    profitNow: row && row.profit ? row.profit.profitYuan : null,
    totalYuan: e.totalYuan, day: e.day, dateTxt: _rnt379Date(e.day),
    dueTxt: _rnt379Date(dueDay), due: today >= dueDay,
    text: text,
  };
}
function _rnt379Review(st, rowById, today) {
  var P = _rnt379Params;
  var history = st ? st.entries.map(function (e) {
    return _rnt379EntryView(e, rowById, today);
  }) : [];
  var bucket = function (fromDay, toDay) {
    var rows = history.filter(function (e) {
      return e.day > fromDay && e.day <= toDay;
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
      _rnt379Money(recent.totalYuan) + '；再往前一个月办过' +
      earlier.count + '回，共花' + _rnt379Money(earlier.totalYuan) +
      '。每回办时现月租、房东报价、租金占营收几成、本月利润多少，' +
      '眼下各是多少，都在下面对照。'
    : '近一个月还没亲手给哪家店提前续约锁价或请人谈判压价' +
      (earlier.count
        ? '；再往前一个月办过' + earlier.count + '回，共花' +
          _rnt379Money(earlier.totalYuan) + '。'
        : '；哪家店租约快到期、房东开了价，就亲手办一回，一个月后回看。');
  return { recent: recent, earlier: earlier, text: text, history: history };
}

/* ---------- 只读现状 ---------- */
function rent379View(selId) {
  var P = _rnt379Params;
  var today = _rnt379Day();
  var cash = _rnt379Cash();
  var st = _rnt379Peek();
  var adminName = _rnt379AdminName();
  var rows = _rnt379Stores().map(function (s) {
    return _rnt379Row(s, today);
  });
  var rowById = Object.create(null);
  rows.forEach(function (r) {
    rowById[r.id] = r;
    var rec = st && st.stores ? st.stores[r.id] : null;
    r.helpCount = rec ? rec.count : 0;
    r.lastDay = rec ? rec.lastDay : 0;
    r.lastTxt = r.lastDay ? _rnt379Date(r.lastDay) : '';
    r.nextDay = r.lastDay ? r.lastDay + P.coolDays : 0;
    r.nextTxt = r.nextDay > today ? _rnt379Date(r.nextDay) : '';
  });
  rows.sort(function (a, b) {
    if (a.open !== b.open) return a.open ? -1 : 1;
    var ad = a.daysLeft == null ? 100000 : a.daysLeft;
    var bd = b.daysLeft == null ? 100000 : b.daysLeft;
    if (ad !== bd) return ad - bd;
    return (b.monthlyRent || 0) - (a.monthlyRent || 0);
  });
  var want = selId != null && selId !== '' ? String(selId) : _rnt379SelId;
  var sel = want ? rowById[want] || null : null;
  if (!sel) {
    sel = rows.filter(function (r) { return r.open; })[0] || rows[0] || null;
  }
  var group = {
    cashYuan: cash,
    totalRentYuan: rows.reduce(function (n, r) {
      return n + (r.open && r.monthlyRent != null &&
        (r.mode === 'lease' || r.mode === 'mall') ? r.monthlyRent : 0);
    }, 0),
    dueCount: rows.filter(function (r) {
      return r.open && r.daysLeft != null &&
        r.daysLeft <= P.renewWindowDays &&
        (r.mode === 'lease' || r.mode === 'mall');
    }).length,
    quotedCount: rows.filter(function (r) {
      return r.open && r.quoteKnown && r.deltaYuan > 0;
    }).length,
    quotedDeltaYuan: rows.reduce(function (n, r) {
      return n + (r.open && r.quoteKnown && r.deltaYuan > 0
        ? r.deltaYuan : 0);
    }, 0),
  };
  var missing = [];
  if (cash == null) {
    missing.push('公司现金的账还没对上，干预要花多少、够不够付先看不了。');
  }
  if (!rows.length) {
    missing.push('门店名单暂缺，哪家店租约快到期先看不了；门店记进来，这里就会摆出来。');
  } else if (sel && sel.open && sel.missing.length) {
    missing.push(sel.name + '的' + sel.missing.join('、') +
      '暂缺，读到多少摆多少，不拿估算数充数。');
  }
  var review = _rnt379Review(st, rowById, today);
  var text;
  if (!rows.length) {
    text = '门店名单还没对上，哪家店房租到期这里先看不了，不编到期日。';
  } else if (!sel) {
    text = '眼下没有门店可看。';
  } else if (!sel.open) {
    text = sel.name + '眼下没在营业（' + sel.status +
      '），房租这串先摆不了。' +
      (cash == null ? '' : '公司现金眼下 ' + _rnt379Money(cash) + '。');
  } else {
    text = '营业店里租约半年内到期的有 ' + group.dueCount + ' 家' +
      (group.quotedCount
        ? '，房东已经开价的有 ' + group.quotedCount +
          ' 家，都照报价续每月一共多交 ' +
          _rnt379Money(group.quotedDeltaYuan)
        : '') +
      '。眼下看的是' + sel.name +
      (sel.endDay == null
        ? '，租约到期日暂缺'
        : '，租约' + sel.endTxt + '到期（' + sel.pressureName + '）') +
      (sel.monthlyRent != null
        ? '，现月租 ' + _rnt379Money(sel.monthlyRent) : '') +
      (sel.quoteKnown
        ? '，房东续租开口' + _rnt379PctTxt(sel.quotePct) +
          '到 ' + _rnt379Money(sel.quoteRent)
        : '') +
      (sel.ratioPct != null ? '，租金占营收约 ' + sel.ratioPct + '%' : '') +
      '。' + (cash == null ? '' : '公司现金眼下 ' + _rnt379Money(cash) + '。');
  }
  return {
    known: rows.length > 0, day: today, dateTxt: _rnt379Date(today),
    cashYuan: cash, adminName: adminName, group: group,
    rows: rows.slice(0, P.topRows), allRows: rows,
    dueCount: group.dueCount, quotedCount: group.quotedCount,
    selId: sel ? sel.id : '', sel: sel,
    chain: sel ? _rnt379Chain(sel, group, adminName) : [],
    steps: sel ? {
      lock: _rnt379Step(sel, 'lock', today, cash),
      talk: _rnt379Step(sel, 'talk', today, cash),
    } : null,
    history: review.history, review: review,
    missing: missing, text: text,
  };
}

/* ---------- 大额核对（与其它部门同一道门） ---------- */
function _rnt379Gate(fee, opts, what) {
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
      _rnt379Money(fee) + '，没确认之前一分钱不动。',
  };
}
function _rnt379GateRollback(opts) {
  try {
    if (typeof governanceMajorGateRollback === 'function') {
      governanceMajorGateRollback(opts);
    }
  } catch (e) {}
}
function _rnt379GateCommit(opts) {
  try {
    if (typeof governanceMajorGateCommit === 'function') {
      governanceMajorGateCommit(opts);
    }
  } catch (e) {}
}
/* 公司现金一处出口：锁价与谈判的办事费只从这里走，
 * rent 科目、挂这家店店号。付不出去整笔不动。 */
function _rnt379PayCompany(total, why, storeId) {
  try {
    return !!(typeof GAME !== 'undefined' && GAME.mut && GAME.mut.money &&
      typeof GAME.mut.money.spend === 'function' &&
      GAME.mut.money.spend(total, why,
        { acct: 'rent', bizRef: { type: 'rent379', id: storeId },
          memo: why }));
  } catch (e) { return false; }
}

/* ---------- 亲手干预：提前续约锁价 / 请人谈判压价（两步确认） ---------- */
function rent379Help(storeId, kindName, confirmed, opts) {
  opts = (opts && typeof opts === 'object' && !Array.isArray(opts)) ? opts : {};
  var kind = _rnt379KindId(kindName);
  if (!kind) {
    return _rnt379Reject('kind',
      '没认出办哪一件，先选提前续约锁价还是请人谈判压价再办，钱一分没动。');
  }
  var store = _rnt379StoreById(storeId);
  if (!store) {
    return _rnt379Reject('store',
      '没认出这是哪家店，先选一家店再办，钱一分没动。');
  }
  var today = _rnt379Day();
  var view = rent379View(store.id);
  var row = view.sel;
  var step = view.steps ? view.steps[kind] : null;
  if (!row || String(row.id) !== String(store.id) || !step || !step.can) {
    return _rnt379Reject('help',
      row && String(row.id) === String(store.id)
        ? row.name + '这一回先办不了：' + (step ? step.why : '这家店的账暂缺') +
          '，钱一分没动。'
        : '这家店的账暂缺，先不办，钱一分没动。',
      { storeId: String(store.id), kind: kind,
        monthlyRent: row ? row.monthlyRent : null,
        totalYuan: step ? step.totalYuan : 0 });
  }
  var landlordTxt = row.mode === 'mall' ? '综合体招商部' : '房东';
  if (confirmed !== true) {
    _rnt379Confirm = kind + ':' + row.id;
    _rnt379SelId = row.id;
    return _rnt379Reject('confirm',
      '真要给' + row.name + step.kindName + '吗？这家店租约' +
      row.endTxt + '到期（' + row.pressureName + '），现月租 ' +
      _rnt379Money(row.monthlyRent) + '，' + landlordTxt + '续租开口' +
      _rnt379PctTxt(row.quotePct) + '到 ' + _rnt379Money(row.quoteRent) +
      '，每月多交 ' + _rnt379Money(row.deltaYuan) +
      (row.ratioPct != null ? '，租金占营收约 ' + row.ratioPct + '%' : '') +
      '。' + (kind === 'lock'
        ? '请总部行政提前跟' + landlordTxt + '把这一价谈定、留书面确认，办事底钱 '
        : '请懂行的人陪着跟' + landlordTxt + '谈压价，办事底钱 ') +
      _rnt379Money(step.baseYuan) + '、跑动花费 ' +
      _rnt379Money(step.subYuan) + '，一共 ' +
      _rnt379Money(step.totalYuan) +
      '，钱从公司现金出。这一笔只记你亲手办过这件事和当时报价，' +
      '不改租约上的月租与到期日，正式续签仍走租约签约那条路，' +
      '同一份租金不算两遍；谈成多少以' + landlordTxt +
      '最后点头为准。一个月后回看当时与眼下对照。想好了再确认，什么都还没变。',
      { needConfirm: true, storeId: row.id, kind: kind,
        monthlyRent: row.monthlyRent, quoteRent: row.quoteRent,
        deltaYuan: row.deltaYuan, totalYuan: step.totalYuan });
  }
  var gateOpts = {
    confirm: true, founderConfirmed: opts.founderConfirmed === true,
  };
  var gate = _rnt379Gate(step.totalYuan, gateOpts, '这一回干预');
  if (gate) { _rnt379Msg = gate.msg; return gate; }
  /* 确认了才落键；办不成把新格收走，整笔零副作用 */
  var hadKey = _rnt379HasState();
  var st = _rnt379Ensure();
  var undoKey = function () {
    if (!hadKey) {
      try { delete GAME.state.cross.rent379; } catch (e) {}
    }
  };
  if (!st) {
    _rnt379GateRollback(gateOpts);
    return _rnt379Reject('state', '眼下记不下这一笔，过会儿再试，钱一分没动。');
  }
  /* 动手前再对一遍租约与报价，对不上整笔不动 */
  var fresh = rent379View(store.id);
  var freshRow = fresh.sel;
  var freshStep = fresh.steps ? fresh.steps[kind] : null;
  if (!freshRow || String(freshRow.id) !== String(store.id) ||
      !freshStep || !freshStep.can ||
      freshRow.monthlyRent !== row.monthlyRent ||
      freshRow.quoteRent !== row.quoteRent ||
      freshRow.endDay !== row.endDay ||
      freshStep.totalYuan !== step.totalYuan) {
    undoKey();
    _rnt379GateRollback(gateOpts);
    return _rnt379Reject('help',
      row.name + '眼下的账和刚才对不上，先不办，钱一分没动。',
      { storeId: row.id, kind: kind });
  }
  row = freshRow;
  step = freshStep;
  landlordTxt = row.mode === 'mall' ? '综合体招商部' : '房东';
  st = _rnt379Peek() || st;
  var seq = _rnt379NextSeq(st);
  var docNo = 'RT-' + _rnt379Ymd(today) + '-' + String(seq).padStart(3, '0');
  var basis = row.name + '租约' + row.endTxt + '到期、现月租 ' +
    _rnt379Money(row.monthlyRent) + '，' + landlordTxt + '续租开口' +
    _rnt379PctTxt(row.quotePct) + '到 ' + _rnt379Money(row.quoteRent) +
    '、每月多交 ' + _rnt379Money(row.deltaYuan) +
    (row.ratioPct != null ? '、租金占营收约 ' + row.ratioPct + '%' : '') +
    '；亲手' + step.kindName + '，底钱 ' +
    _rnt379Money(step.baseYuan) + '、跑动花费 ' +
    _rnt379Money(step.subYuan) +
    '，钱从公司现金出，不改租约上的月租与到期日，正式续签仍走租约签约那条路。';
  var why = (kind === 'lock' ? '提前续约锁价 ' : '请人谈判压价 ') +
    row.name + ' 现月租 ' + _rnt379Money(row.monthlyRent) +
    '（单号 ' + docNo + '）';
  if (!_rnt379PayCompany(step.totalYuan, why, store.id)) {
    undoKey();
    _rnt379GateRollback(gateOpts);
    return _rnt379Reject('settle',
      '这一回的钱没能付出去，干预没办成，钱一分没动，稍后再试。',
      { storeId: row.id, kind: kind });
  }
  _rnt379GateCommit(gateOpts);
  st.seq = Math.max(Math.min(st.seq || 0, 999999999), seq);
  st.entries.unshift({
    id: 'rent379-' + seq, docNo: docNo, kind: kind,
    kindName: step.kindName,
    storeId: row.id, storeName: row.name,
    rentBefore: row.monthlyRent, quoteBefore: row.quoteRent,
    quoteBpBefore: row.quoteBp, deltaBefore: row.deltaYuan,
    ratioBefore: row.ratioPct,
    profitBefore: row.profit ? row.profit.profitYuan : null,
    daysLeftBefore: row.daysLeft, endDayBefore: row.endDay,
    baseYuan: step.baseYuan, subYuan: step.subYuan,
    totalYuan: step.totalYuan,
    day: today, basis: basis, seqNo: seq, verified: true,
  });
  _rnt379Peek(); /* 照白名单再收一遍，次数与日子现算 */
  _rnt379Confirm = '';
  _rnt379SelId = row.id;
  try {
    if (typeof feedAdd === 'function') {
      var adminName = _rnt379AdminName();
      feedAdd('拓展建设中心',
        adminName ? '拓展建设中心' + adminName : '总部行政',
        '亲手给' + row.name + step.kindName + '，花了 ' +
        _rnt379Money(step.totalYuan) + '（单号 ' + docNo +
        '）；当时现月租 ' + _rnt379Money(row.monthlyRent) + '、' +
        landlordTxt + '报价 ' + _rnt379Money(row.quoteRent) +
        '，一个月后回看对照。',
        '经营');
    }
  } catch (e) {}
  _rnt379Msg = '✓ ' + _rnt379Date(today) + '，给' + row.name +
    step.kindName + '（单号 ' + docNo + '），花了 ' +
    _rnt379Money(step.totalYuan) + '（底钱 ' +
    _rnt379Money(step.baseYuan) + '、跑动花费 ' +
    _rnt379Money(step.subYuan) + '）；当时现月租 ' +
    _rnt379Money(row.monthlyRent) + '、' + landlordTxt + '报价 ' +
    _rnt379Money(row.quoteRent) + '，' +
    _rnt379Date(today + _rnt379Params.coolDays) +
    '回看当时与眼下对照。同一家店隔三十天再办下一回。';
  return {
    ok: true, docNo: docNo, kind: kind, kindName: step.kindName,
    storeId: row.id, storeName: row.name,
    rentBefore: row.monthlyRent, quoteBefore: row.quoteRent,
    quoteBpBefore: row.quoteBp, deltaBefore: row.deltaYuan,
    ratioBefore: row.ratioPct,
    profitBefore: row.profit ? row.profit.profitYuan : null,
    daysLeftBefore: row.daysLeft, endDayBefore: row.endDay,
    baseYuan: step.baseYuan, subYuan: step.subYuan,
    totalYuan: step.totalYuan,
    dateTxt: _rnt379Date(today), basis: basis, msg: _rnt379Msg,
  };
}
/* 统一动作入口：卡片按钮与别处调用都走这里 */
function rent379Act(act, arg, confirmed) {
  var kind = _rnt379KindId(act);
  if (kind) {
    var storeId = arg && typeof arg === 'object' ? arg.storeId : arg;
    return rent379Help(storeId, kind, confirmed === true,
      { founderConfirmed: confirmed === true });
  }
  return { ok: false, reason: 'act', msg: '这件事先不做，房租这串慢慢看。' };
}

/* ---------- 卡片：房租到期怎么传到账上（只看不落键） ---------- */
function _rnt379BtnStyle(disabled, active) {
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
function _rnt379HeadStyle() {
  return 'margin-top:10px;font-weight:700;color:#E8C87E;overflow-wrap:anywhere';
}
function _rnt379SubStyle() {
  return 'opacity:.82;font-size:12px;color:#D8E2DC;overflow-wrap:anywhere';
}
function _rnt379RowHtml(label, amountTxt, note) {
  return '<div style="box-sizing:border-box;display:flex;flex-wrap:wrap;' +
    'justify-content:space-between;gap:4px 12px;min-width:0;' +
    'padding:4px 0;border-top:1px solid rgba(216,178,106,.28)">' +
    '<span style="flex:1 1 160px;min-width:0;overflow-wrap:anywhere">' +
    _rnt379Esc(label) +
    (note ? ' <span style="' + _rnt379SubStyle() + '">' +
      _rnt379Esc(note) + '</span>' : '') +
    '</span><span style="flex:0 1 auto;min-width:0;text-align:right;' +
    'font-weight:700;overflow-wrap:anywhere;color:#E8C87E">' +
    _rnt379Esc(amountTxt) + '</span></div>';
}
function rent379CardHTML() {
  var view = rent379View();
  var html = '<div class="rent379-card" style="' +
    'box-sizing:border-box;min-width:0;overflow-wrap:anywhere;' +
    'background:linear-gradient(165deg,rgba(20,36,44,.92),' +
    'rgba(24,42,50,.88) 58%,rgba(18,32,40,.92));' +
    'backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);' +
    'border:1px solid rgba(216,178,106,.45);' +
    'border-left:4px solid #C99A3C;border-radius:16px;' +
    'padding:12px;color:#F3EAD8">';
  html += '<div style="' + _rnt379SubStyle() + '">' +
    (view.adminName
      ? '总部行政（拓展建设中心' + _rnt379Esc(view.adminName) + '牵头）把'
      : '总部行政把') +
    '各家店房租到期这串摆开看：租约哪天到期、现月租多少、房东续租开价多少、' +
    '租金占营收几成、涨上去利润与集团现金少哪一截；哪家快到期，就亲手提前续约锁价、或请人谈判压价。' +
    '</div>';
  if (_rnt379Msg) {
    html += '<div role="status" style="margin:6px 0;overflow-wrap:anywhere">' +
      _rnt379Esc(_rnt379Msg) + '</div>';
  }
  html += '<div style="margin:6px 0;overflow-wrap:anywhere">' +
    _rnt379Esc(view.text) + '</div>';
  html += '<div style="' + _rnt379HeadStyle() + '">▲ 哪家店租约最紧</div>';
  if (!view.rows.length) {
    html += '<div style="' + _rnt379SubStyle() + ';padding:2px 0">' +
      '门店名单暂缺，排行先空着，不编哪家快到期。</div>';
  }
  view.rows.forEach(function (r) {
    var active = r.id === view.selId;
    html += '<div style="box-sizing:border-box;min-width:0;padding:5px 0;' +
      'border-top:1px solid rgba(216,178,106,.28)">';
    html += _rnt379RowHtml(
      (r.open && r.daysLeft != null &&
        r.daysLeft <= _rnt379Params.renewWindowDays ? '▲ ' : '● ') + r.name,
      !r.open ? r.status
        : r.endDay == null ? '到期暂缺'
        : r.daysLeft < 0 ? '已到期 ' + (-r.daysLeft) + ' 天'
        : '还剩 ' + r.daysLeft + ' 天',
      [!r.open ? '没在营业'
        : (r.mgr ? '店长' + r.mgr : '店长还没登记') +
          (r.monthlyRent != null
            ? '，现月租 ' + _rnt379Money(r.monthlyRent) : '') +
          (r.quoteKnown
            ? '，房东开口' + _rnt379PctTxt(r.quotePct) + '到 ' +
              _rnt379Money(r.quoteRent)
            : '') +
          (r.ratioPct != null ? '，租金占营收约 ' + r.ratioPct + '%' : ''),
       r.lastDay ? '上回' + r.lastTxt + '办过' +
         (r.nextTxt ? '，' + r.nextTxt + '之后再办' : '') : '',
       r.existingTalk].filter(Boolean).join('；'));
    html += '<button type="button" data-rnt379-act="sel|' +
      _rnt379Esc(encodeURIComponent(r.id)) +
      '" aria-pressed="' + (active ? 'true' : 'false') + '" style="' +
      _rnt379BtnStyle(false, active) + '">' +
      (active ? '● 正在看这家店' : '◆ 看这家店') + ' · ' +
      _rnt379Esc(r.name) + '</button>';
    html += '</div>';
  });
  /* 选中店的完整链条 */
  if (view.sel) {
    html += '<div style="' + _rnt379HeadStyle() + '">☰ ' +
      _rnt379Esc(view.sel.name) + '这一串</div>';
    view.chain.forEach(function (s) {
      html += _rnt379RowHtml(s.label, s.value, '');
      html += '<div style="' + _rnt379SubStyle() + ';padding:2px 0">' +
        _rnt379Esc(s.text) + '</div>';
    });
  }
  view.missing.forEach(function (m) {
    html += '<div style="' + _rnt379SubStyle() + ';padding:2px 0">' +
      _rnt379Esc(m) + '</div>';
  });
  /* 亲手干预 */
  if (view.sel && view.steps) {
    var sel = view.sel;
    html += '<div style="' + _rnt379HeadStyle() + '">¥ 亲手干预 · ' +
      _rnt379Esc(sel.name) + '</div>';
    html += '<div style="margin:4px 0;overflow-wrap:anywhere">' +
      '钱从公司现金出、记进这家店的租金花费；这一笔只记干预本身与当时报价，' +
      '不改租约上的月租与到期日，正式续签仍走租约签约那条路，一个月后回看当时与眼下对照。' +
      '</div>';
    _rnt379Kinds.forEach(function (kind) {
      var step = view.steps[kind];
      var confirming = _rnt379Confirm === kind + ':' + sel.id;
      html += '<div style="display:flex;flex-wrap:wrap;min-width:0">';
      if (confirming) {
        html += '<span style="flex:1 1 220px;min-width:0;margin:4px 0;' +
          'overflow-wrap:anywhere">真要给' + _rnt379Esc(sel.name) +
          step.kindName + '吗？一共 ' + _rnt379Money(step.totalYuan) +
          '，钱从公司现金出。</span>';
        html += '<button type="button" data-rnt379-act="yes|' + kind + '|' +
          _rnt379Esc(encodeURIComponent(sel.id)) + '" style="' +
          _rnt379BtnStyle(false, true) + '">¥ 就这样办</button>';
        html += '<button type="button" data-rnt379-act="no" style="' +
          _rnt379BtnStyle(false, false) + '">✦ 再想想</button>';
      } else {
        html += '<button type="button" data-rnt379-act="ask|' + kind + '|' +
          _rnt379Esc(encodeURIComponent(sel.id)) + '"' +
          (step.can ? '' : ' disabled') + ' style="' +
          _rnt379BtnStyle(!step.can, false) + '">¥ ' + step.kindName +
          ' · ' + _rnt379Money(step.totalYuan) + '</button>';
      }
      html += '</div>';
      html += '<div style="' + _rnt379SubStyle() + ';padding:2px 0">' +
        step.kindName + '，底钱 ' +
        _rnt379Money(step.baseYuan) + '、跑动花费 ' +
        _rnt379Money(step.subYuan) + '；' +
        _rnt379Esc(step.why) + '。</div>';
    });
  }
  /* 一个月回看 */
  html += '<div style="' + _rnt379HeadStyle() + '">☰ 一个月回看</div>';
  html += '<div style="margin:4px 0;overflow-wrap:anywhere">' +
    _rnt379Esc(view.review.text) + '</div>';
  view.history.slice(0, 6).forEach(function (e) {
    html += '<div style="' + _rnt379SubStyle() + ';padding:2px 0">' +
      _rnt379Esc(e.text) + '</div>';
  });
  html += '</div>';
  return html;
}
function rent379Bind(root, rerender) {
  if (!root || !root.querySelectorAll) return;
  var done = function (m) {
    _rnt379Msg = m || '';
    if (typeof rerender === 'function') rerender();
    else if (root) { root.innerHTML = rent379CardHTML(); rent379Bind(root); }
  };
  root.querySelectorAll('[data-rnt379-act]').forEach(function (b) {
    if (b._rnt379Bound) return; /* 同一按钮绑两次会点一次办两遍 */
    b._rnt379Bound = true;
    b.addEventListener('click', function () {
      var act = String(b.getAttribute('data-rnt379-act') || '');
      var parts = act.split('|');
      var r = null;
      var decode = function (v) {
        try { return decodeURIComponent(v || ''); } catch (e) { return v || ''; }
      };
      if (parts[0] === 'sel') {
        _rnt379SelId = decode(parts[1]);
        _rnt379Confirm = '';
        done('');
        return;
      } else if (parts[0] === 'ask') {
        r = rent379Help(decode(parts[2]), parts[1]);
        if (!r || !r.needConfirm) _rnt379Confirm = '';
      } else if (parts[0] === 'yes') {
        r = rent379Help(decode(parts[2]), parts[1], true,
          { founderConfirmed: true });
        _rnt379Confirm = '';
      } else if (act === 'no') {
        _rnt379Confirm = '';
        done('先不办，钱还留在公司现金里，租约照旧走。');
        return;
      }
      done(r && r.msg);
    });
  });
}
/* 总部总览挂载：整张卡摆到眼前，办完事重画。 */
function rent379Mount(el, rerender) {
  if (!el || typeof document === 'undefined' || !document.createElement) return false;
  var card = document.createElement('div');
  card.className = 'miniCard glass';
  card.style.marginBottom = '12px';
  card.innerHTML = '<h4>房租到期怎么传到账上</h4><div id="rent379CardBox"></div>';
  el.appendChild(card);
  var box = card.querySelector ? card.querySelector('#rent379CardBox') : null;
  if (!box) return false;
  var draw = function () {
    box.innerHTML = rent379CardHTML();
    rent379Bind(box, typeof rerender === 'function' ? rerender : draw);
  };
  draw();
  return true;
}
/* ================= 房租到期怎么传到账上结束 v3.79 ================= */
