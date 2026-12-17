/* ================= 哪单最容易迟到（sandbox/delivery376.js）v3.76 =================
 * 配送一步：配送管理中心把眼下在途的外卖单按迟到风险
 * 摆开看——哪单已经过了预计送达、哪单只剩几分钟、哪
 * 单路远、哪单骑手手头压了好几单、哪单还没人接，一眼
 * 看清；午市晚市哪个时段最吃紧、骑手够不够、远单占多
 * 少也摆在一起。老板亲手给吃紧的高峰时段加派骑手补
 * 贴，钱真从公司现金出、留单号凭证。
 *   ① 排行只读现账：每单下单时刻、预计送达分钟、距离、
 *      状态、骑手、异常读配送账订单；骑手手头几单、评
 *      分、跑过多少趟读骑手账；今日送了多少、准时多
 *      少、超时多少读今日计数；运力排班读排班账；近一
 *      个月超时多少读配送台账。哪本账不在场、哪一格读
 *      不到就明说暂缺，不拿种子数、估算数冒充，也不替
 *      配送账落键（绝不调会补种子的入口）。风险分照眼
 *      下账面算：剩的时间越紧分越高，路远、骑手压单、
 *      评分低、待取餐没人接、已出异常、高峰下单、出餐
 *      慢再往上加；为什么排在这里逐条写明。
 *   ② 亲手动作一件：给午市或晚市高峰加派骑手补贴。先
 *      问一句、确认了才真发。加派几名照这一时段吃紧的
 *      单数算（每两单加派一名、最多十二名），调度排班
 *      的底钱加每名骑手的高峰补贴拆开列，钱只从公司现
 *      金一处出（labor 科目，与人力账同账），单号凭证
 *      留一笔。效果只记在这一笔台账里：发补贴时这一时
 *      段吃紧几单、在途几单、今日超时几单，往后回看与
 *      眼下对照。不造任何好处：不改预计送达、不添单、
 *      不记营收、不动配送账，单照常走配送的账，同一截
 *      好处不在两处算。
 *   ③ 防重复加派：同一时段隔七天再加派下一回；高峰增
 *      援排班正开着时不再另发补贴，同一批骑手不补两
 *      遍。这一时段吃紧的单太少、现金不够、配送账暂
 *      缺，整笔不动并明说为什么。大额另过既有重大事项
 *      核对，没确认之前一分钱不动。
 *   ④ 回看对照只读现账：近一个月与再往前一个月加派过
 *      几回、共花多少；每回发补贴时吃紧几单、眼下这一
 *      时段吃紧几单，摆在一起对照，只看变化、不把变化
 *      都算到补贴头上。不另记一份账。
 * 状态挂 GAME.state.cross.delivery376（随全量克隆进存
 * 档，格式仍为 1），懒种子：只看卡、看排行、选时段都
 * 不落键，第一次真确认加派才落键；旧档没有这一格照常
 * 打开，开局零变化。读档清洗只认白名单字段：记录须种
 * 类对、时段对、加派人数照吃紧单数重算对平、底钱与补
 * 贴照规矩重算对平、单号样子对且单号里的日子与记录日
 * 子对得上、日子不在往后，重复单号只留一笔；先按日子
 * 新旧排好再留最近六十笔，公司流水里对得上凭证的先
 * 留，假记录挤不掉真记录；同一时段挨得比七天还近的后
 * 到记录不留；每时段上回加派日子与次数一律由留下的记
 * 录现算，单独塞进来的假日子不算数、堵不了真加派。文
 * 案只写游戏世界里的事，日期一律年月日，按钮不小于
 * 44px、带字带形，深玻璃面板浮在城市之上；行与按钮都
 * 能折行、不写死不换行，窄处也不重叠不裁切。
 * 集成（集成组）：
 *   - 拼版清单加本文件一块，并同步 twin 仓库 sandbox/
 *     镜像再拼版；排在 org375.js 之后、patrol-ops.js
 *     之前（配送账、门店名单都守卫读取，未拼入也不报
 *     错：读不到明说暂缺，加派会被婉拒、零副作用）。
 *     区块头尾标记见文件首尾两行；加块时同步把前一区
 *     块 org375 的 end 改成本文件区块头，本文件区块
 *     end 写 patrol-ops 的区块头；
 *   - 挂载：总部总览 hq.js 里 org375Box 之后加独立容
 *     器 delivery376Box，再 delivery376Mount(容器) 一
 *     行（第二个参数可给整页重画回调，不给则卡内自重
 *     画）；或 delivery376CardHTML() 摆卡 +
 *     delivery376Bind(root, rerender) 绑按钮；
 *   - 读档后调 delivery376Restore(存档里的
 *     cross.delivery376，旧档传 undefined 清残留），与
 *     org375Restore 同处调用，save.js 照 org375 那一
 *     行同法加一行 delivery376（函数不在场时走
 *     _saveForceSubkey 兜底）。只读看现状调
 *     delivery376View()（可传时段选午市或晚市）。动作
 *     入口：delivery376Boost(时段) 先问一句、
 *     delivery376Boost(时段, true) 确认真加派，或统一
 *     走 delivery376Act('boost', { slot: 时段 },
 *     confirmed)。时段用 lunch / dinner，也认中文名。
 * 函数名查重：delivery376 / _del376 前缀在 sandbox 内
 * 无重名（2026-12-17 grep 核过，node_modules 除外）。 */
var _del376Params = {
  coolDays: 7,            /* 同一时段隔这么久再加派下一回 */
  windowDays: 30,         /* 回看对照：近一个月对再往前一个月 */
  entryCap: 60,           /* 加派记录留最近这么多笔 */
  minAtRisk: 3,           /* 这一时段吃紧的单少于这么多不值得专门加派 */
  riderCap: 12,           /* 一回最多加派这么多名骑手 */
  baseYuan: 500,          /* 调度排班的底钱 */
  perYuan: 150,           /* 每名加派骑手的高峰补贴 */
  topRows: 8,             /* 卡上摆风险最高的这么多单 */
  riskLine: 35,           /* 风险分到这条线算吃紧、要盯着 */
};
var _del376Slots = ['lunch', 'dinner'];
var _del376SlotNames = { lunch: '午市高峰', dinner: '晚市高峰', other: '其他时段' };
var _del376SlotHours = { lunch: [11, 12], dinner: [17, 18, 19] };
var _del376SlotEnds = { lunch: 13 * 60, dinner: 20 * 60 }; /* 时段收尾的钟点 */
var _del376Active = ['placed', 'accepted', 'cooking', 'ready',
  'dispatched', 'picked', 'delivering'];
var _del376StateNames = { placed: '已下单', accepted: '已接单',
  cooking: '制作中', ready: '待取餐', dispatched: '已派单',
  picked: '已取餐', delivering: '配送中', signed: '已签收',
  cancelled: '已取消', lost: '已丢失' };
var _del376AnomalyNames = { rider_cancel: '骑手接单后取消',
  rider_late: '骑手迟到', cook_delay: '门店出餐延迟',
  address_wrong: '顾客地址错误', damaged: '商品损坏',
  refused: '顾客拒收', timeout: '配送超时', lost: '订单丢失',
  complaint: '顾客投诉' };
var _del376PlanNames = { standard: '照常排班', cross: '跨店支援',
  peak: '高峰增援' };
var _del376SelSlot = '';  /* 卡上点选的时段，只存页面变量 */
var _del376Msg = '';
var _del376Confirm = '';  /* 先问一句时记下时段，只记在眼前 */

/* ---------- 小工具 ---------- */
function _del376Esc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
  });
}
function _del376Num(v, lo, hi, dft) {
  var n = +v;
  if (!isFinite(n)) return dft;
  return Math.max(lo, Math.min(hi, n));
}
function _del376Round1(n) { return Math.round((+n || 0) * 10) / 10; }
function _del376Day() {
  try {
    var d = +GAME.state.time.day;
    if (isFinite(d) && d >= 1 && d <= 100000) return Math.floor(d);
  } catch (e) {}
  try { return (typeof gDay !== 'undefined' && isFinite(+gDay)) ? Math.floor(+gDay) : 214; }
  catch (e) { return 214; }
}
/* 日历锚点：第 1 天 = 2026年5月4日（store.js 唯一来源） */
function _del376Date(day) {
  try { if (typeof fmtDate === 'function') return fmtDate(day); } catch (e) {}
  var dt = new Date(2026, 4, 4 + (Math.floor(day) - 1));
  return dt.getFullYear() + '年' + (dt.getMonth() + 1) + '月' + dt.getDate() + '日';
}
function _del376Ymd(day) {
  var dt = new Date(2026, 4, 4 + (Math.floor(day) - 1));
  try { if (typeof gameDate === 'function') dt = gameDate(day); } catch (e) {}
  return dt.getFullYear() + String(dt.getMonth() + 1).padStart(2, '0') +
    String(dt.getDate()).padStart(2, '0');
}
function _del376Money(yuan) {
  var n = Math.round(+yuan || 0);
  return (n < 0 ? '-¥' : '¥') + Math.abs(n).toLocaleString('zh-CN');
}
function _del376Orders(n) {
  return Math.round(+n || 0).toLocaleString('zh-CN') + ' 单';
}
function _del376State() {
  try {
    return (typeof GAME !== 'undefined' && GAME && GAME.state &&
      typeof GAME.state === 'object') ? GAME.state : null;
  } catch (e) { return null; }
}
function _del376IsObj(v) { return !!v && typeof v === 'object' && !Array.isArray(v); }
/* 账上读到的数：是有限非负数才认，读不到返回 null（暂缺，不编） */
function _del376ReadNum(v, cap) {
  var n = +v;
  if (v == null || !isFinite(n) || n < 0) return null;
  return Math.min(n, cap == null ? 1000000000000 : cap);
}
function _del376Cash() {
  var st = _del376State();
  var c = st && st.money ? st.money.cash : null;
  return (typeof c === 'number' && isFinite(c)) ? c : null;
}
function _del376Reject(reason, msg, extra) {
  var r = { ok: false, reason: reason, msg: msg };
  if (extra) Object.keys(extra).forEach(function (k) { r[k] = extra[k]; });
  _del376Msg = msg;
  return r;
}
function _del376SlotId(v) {
  if (_del376Slots.indexOf(v) >= 0) return v;
  var hit = null;
  _del376Slots.forEach(function (s) {
    if (_del376SlotNames[s] === v || _del376SlotNames[s].slice(0, 2) === v) hit = s;
  });
  return hit;
}
function _del376SlotOfHour(hour) {
  if (hour == null) return 'unknown';
  if (_del376SlotHours.lunch.indexOf(hour) >= 0) return 'lunch';
  if (_del376SlotHours.dinner.indexOf(hour) >= 0) return 'dinner';
  return 'other';
}
function _del376RidersFor(atRisk) {
  return Math.max(1, Math.min(_del376Params.riderCap,
    Math.ceil((+atRisk || 0) / 2)));
}
function _del376Cost(riders) {
  var sub = riders * _del376Params.perYuan;
  return { baseYuan: _del376Params.baseYuan, subsidyYuan: sub,
    totalYuan: _del376Params.baseYuan + sub };
}

/* ---------- 状态：懒种子只看不落键、坏档清洗 ---------- */
function _del376HasState() {
  try {
    return !!(typeof GAME !== 'undefined' && GAME.state && GAME.state.cross &&
      GAME.state.cross.delivery376 &&
      typeof GAME.state.cross.delivery376 === 'object' &&
      !Array.isArray(GAME.state.cross.delivery376));
  } catch (e) { return false; }
}
function _del376Blank(today) {
  var slots = {};
  try { Object.setPrototypeOf(slots, null); } catch (e) {}
  return { v: 1, seq: 0, engagedDay: today, slots: slots, entries: [] };
}
/* 下一张单号的序号：至多九位，旧记录序号顶到上限时挑
 * 一个眼下没占用的小序号，单号样子始终认得出。 */
function _del376NextSeq(st0) {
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
/* 公司流水里对得上凭证的补贴：单号、日子、金额都对得
 * 上，摘要是加派出口写下的那句，还认得出补的哪个时
 * 段；清洗留记录时这类先留。流水整本扫，不先截断。 */
function _del376JournalVerified() {
  var hits = [];
  var st = _del376State();
  var journal = st && st.money ? st.money.journal : null;
  if (!Array.isArray(journal)) return hits;
  journal.forEach(function (e) {
    if (!e || typeof e !== 'object') return;
    var memo = String(e.memo || '');
    if (memo.indexOf('高峰骑手补贴') < 0) return;
    var m = /QS-(\d{8})-(\d{3,9})(?!\d)/.exec(memo);
    if (!m) return;
    var slotM = /高峰骑手补贴 (.+?) (\d+) 名/.exec(memo);
    var biz = (e.bizRef && typeof e.bizRef === 'object' &&
      !Array.isArray(e.bizRef)) ? e.bizRef : null;
    if (!biz || biz.type !== 'delivery376' || biz.id == null) return;
    hits.push({
      docNo: m[0],
      day: Math.floor(_del376Num(e.day, 0, 100000, 0)),
      amountYuan: Math.round(-_del376Num(e.amountC, -10000000000000, 0, 0) / 100),
      slotName: slotM ? slotM[1] : '',
      riders: slotM ? +slotM[2] : 0,
      bizId: String(biz.id),
    });
  });
  return hits;
}
/* 坏档清洗：只认白名单字段。记录须种类对、时段对、加
 * 派人数照吃紧单数重算对平、底钱与补贴照规矩重算正好
 * 对平、单号样子对且单号里的日子与记录日子对得上、日
 * 子不在往后。合格记录先全筛出来再排新旧截断，前面堆
 * 多少垃圾也挤不掉真记录；重复单号在流水验真排序之后
 * 才去重，同单号优先留流水对得上的那笔。同一时段挨得
 * 比七天还近的后到记录不留；每时段上回加派日子与次数
 * 由留下的记录现算，单独塞的假日子不算数。只清洗已有
 * 状态，不给旧档添格。 */
function _del376Clean(st) {
  if (!st || typeof st !== 'object' || Array.isArray(st)) return null;
  var today = _del376Day();
  var P = _del376Params;
  var hits = _del376JournalVerified();
  var entries = [];
  (Array.isArray(st.entries) ? st.entries : [])
    .forEach(function (o) {
      if (!o || typeof o !== 'object' || Array.isArray(o)) return;
      if (o.kind !== 'boost') return;
      var slot = _del376SlotId(o.slot);
      if (!slot) return;
      var atRisk = Math.round(_del376Num(o.atRiskBefore, 0, 100000, 0));
      if (!(atRisk >= P.minAtRisk)) return;
      var riders = Math.round(_del376Num(o.boostRiders, 0, 1000, 0));
      if (riders !== _del376RidersFor(atRisk)) return;
      var cost = _del376Cost(riders);
      if (Math.round(_del376Num(o.baseYuan, 0, 1e12, 0)) !== cost.baseYuan ||
          Math.round(_del376Num(o.subsidyYuan, 0, 1e12, 0)) !== cost.subsidyYuan ||
          Math.round(_del376Num(o.totalYuan, 0, 1e12, 0)) !== cost.totalYuan) return;
      var active = Math.round(_del376Num(o.activeBefore, -1, 100000, -1));
      var lateToday = Math.round(_del376Num(o.lateTodayBefore, -1, 100000, -1));
      var timeoutToday = (o.todayTimeoutBefore == null) ? null
        : Math.round(_del376Num(o.todayTimeoutBefore, -1, 100000, -1));
      if (!(active >= atRisk) || !(lateToday >= 0) ||
          (timeoutToday != null && !(timeoutToday >= 0))) return;
      var avgDist = (o.avgDistBefore == null) ? null
        : _del376Round1(_del376Num(o.avgDistBefore, -1, 30, -1));
      if (avgDist != null && !(avgDist >= 0)) return;
      var onTimeRate = (o.onTimeRateBefore == null) ? null
        : _del376Round1(_del376Num(o.onTimeRateBefore, -1, 100, -1));
      if (onTimeRate != null && !(onTimeRate >= 0)) return;
      var day = Math.round(_del376Num(o.day, 0, 100000, 0));
      if (!(day >= 1) || day > today) return;
      var docNo = String(o.docNo || '');
      var m = /^QS-(\d{8})-(\d{3,9})$/.exec(docNo);
      if (!m || m[1] !== _del376Ymd(day)) return;
      entries.push({
        id: 'delivery376-' + (+m[2]), docNo: docNo, kind: 'boost',
        slot: slot, slotName: _del376SlotNames[slot],
        boostRiders: riders, atRiskBefore: atRisk,
        activeBefore: active, lateTodayBefore: lateToday,
        todayTimeoutBefore: timeoutToday, avgDistBefore: avgDist,
        onTimeRateBefore: onTimeRate,
        baseYuan: cost.baseYuan, subsidyYuan: cost.subsidyYuan,
        totalYuan: cost.totalYuan,
        day: day, basis: String(o.basis || '').slice(0, 240),
        seqNo: +m[2], verified: false,
      });
    });
  /* 公司流水一笔只认一笔记录：认领绑流水上的 bizRef
   * （种类与时段都对上）加单号、日子、金额、摘要里的
   * 时段与加派人数，假记录换个时段抢不到真记录那笔流
   * 水；认领次序按记录内容定死，不靠存档里摆的先后。 */
  entries.slice().sort(function (a, b) {
    if (a.seqNo !== b.seqNo) return a.seqNo - b.seqNo;
    var ja = JSON.stringify(a), jb = JSON.stringify(b);
    return ja < jb ? -1 : ja > jb ? 1 : 0;
  }).forEach(function (e) {
    for (var i = 0; i < hits.length; i++) {
      if (hits[i].docNo === e.docNo && hits[i].day === e.day &&
          hits[i].amountYuan === e.totalYuan &&
          hits[i].bizId === e.slot && hits[i].slotName === e.slotName &&
          hits[i].riders === e.boostRiders) {
        hits.splice(i, 1);
        e.verified = true;
        break;
      }
    }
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
  var kept = [];
  entries.forEach(function (e) {
    if (kept.length >= P.entryCap) return;
    var clash = kept.some(function (k) {
      return k.slot === e.slot && Math.abs(k.day - e.day) < P.coolDays;
    });
    if (!clash) kept.push(e);
  });
  entries = kept;
  entries.sort(function (a, b) {
    if (b.day !== a.day) return b.day - a.day;
    return b.seqNo - a.seqNo;
  });
  var slotRecs = {};
  try { Object.setPrototypeOf(slotRecs, null); } catch (e) {}
  var seq = 0;
  entries.forEach(function (e) {
    seq = Math.max(seq, e.seqNo);
    var rec = slotRecs[e.slot] ||
      (slotRecs[e.slot] = { slot: e.slot, lastDay: 0, count: 0 });
    rec.count++;
    if (e.day > rec.lastDay) rec.lastDay = e.day;
  });
  return {
    v: 1, seq: seq,
    engagedDay: Math.min(today,
      Math.round(_del376Num(st.engagedDay, 0, 100000, 0))),
    slots: slotRecs, entries: entries,
  };
}
function _del376Peek() {
  if (!_del376HasState()) return null;
  try {
    var clean = _del376Clean(GAME.state.cross.delivery376);
    if (clean) GAME.state.cross.delivery376 = clean;
    return clean;
  } catch (e) { return null; }
}
function _del376Ensure() {
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return null;
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object' ||
      Array.isArray(GAME.state.cross)) {
    GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  if (!_del376HasState()) GAME.state.cross.delivery376 = _del376Blank(_del376Day());
  return _del376Peek();
}
/* 读档后以存档为准：传存档里的 delivery376，旧档传
 * undefined 删掉残留，不串档。 */
function delivery376Restore(saved) {
  if (arguments.length === 0) return _del376Peek();
  _del376Msg = ''; _del376Confirm = ''; _del376SelSlot = '';
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return null;
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object' ||
      Array.isArray(GAME.state.cross)) {
    GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  if (saved && typeof saved === 'object' && !Array.isArray(saved)) {
    GAME.state.cross.delivery376 =
      _del376Clean(JSON.parse(JSON.stringify(saved)));
  } else {
    delete GAME.state.cross.delivery376;
  }
  return _del376Peek();
}

/* ---------- 读现账（只读，不落键、不替配送账落键） ---------- */
/* 配送账原样窥视：订单、骑手、今日计数、运力排班、台
 * 账。账不在场返回空架子，绝不调会补种子的入口。 */
function _del376Book() {
  var st = _del376State();
  var d = st && _del376IsObj(st.delivery) ? st.delivery : null;
  var book = {
    known: !!d, orders: null, riders: null, ledger: null,
    stats: null, plan: null, planName: null, missing: [],
  };
  if (!d) {
    book.missing = ['在途订单', '骑手', '今日准时与超时', '运力排班'];
    return book;
  }
  if (Array.isArray(d.orders)) book.orders = d.orders.slice(0, 2000);
  if (Array.isArray(d.riders)) book.riders = d.riders.slice(0, 2000);
  if (Array.isArray(d.ledger)) book.ledger = d.ledger.slice(-2000);
  if (_del376IsObj(d.stats)) {
    var s = d.stats;
    book.stats = {
      todayDeliv: _del376ReadNum(s.todayDeliv, 100000),
      todayOnTime: _del376ReadNum(s.todayOnTime, 100000),
      todayTimeout: _del376ReadNum(s.todayTimeout, 100000),
      todayAnomaly: _del376ReadNum(s.todayAnomaly, 100000),
      repurchase: (typeof s.repurchase === 'number' && isFinite(s.repurchase))
        ? _del376Round1(Math.max(0, Math.min(100, s.repurchase))) : null,
    };
    book.stats.onTimeRate = (book.stats.todayDeliv > 0 &&
      book.stats.todayOnTime != null)
      ? _del376Round1(book.stats.todayOnTime / book.stats.todayDeliv * 100)
      : null;
  }
  if (_del376IsObj(d.capacity) && _del376PlanNames[d.capacity.plan]) {
    book.plan = d.capacity.plan;
    book.planName = _del376PlanNames[d.capacity.plan];
  }
  if (!book.orders) book.missing.push('在途订单');
  if (!book.riders) book.missing.push('骑手');
  if (!book.stats || book.stats.todayTimeout == null) {
    book.missing.push('今日准时与超时');
  }
  if (!book.plan) book.missing.push('运力排班');
  return book;
}
function _del376StoreNames() {
  var names = Object.create(null);
  var st = _del376State();
  var list = st && _del376IsObj(st.stores) && Array.isArray(st.stores.list)
    ? st.stores.list.slice(0, 1000) : [];
  list.forEach(function (s) {
    if (_del376IsObj(s) && s.id != null && s.name) {
      names[String(s.id)] = String(s.name).slice(0, 40);
    }
  });
  return names;
}
function _del376NowAbs(today) {
  var st = _del376State();
  var min = st && _del376IsObj(st.time) ? +st.time.min : NaN;
  if (!isFinite(min) || min < 0 || min >= 1440) return null;
  return today * 1440 + Math.floor(min);
}
/* 一单的迟到风险：剩的时间、距离、骑手压单与评分、待
 * 取餐没人接、异常、高峰下单、出餐慢逐项加分，理由逐
 * 条写明。读不到的格子不加分也不编，明说暂缺。 */
function _del376OrderView(o, riderById, storeNames, nowAbs, today) {
  var placed = _del376IsObj(o.timeline) ? +o.timeline.placed : NaN;
  var hasPlaced = isFinite(placed) && placed > 0;
  var hour = hasPlaced ? Math.floor((placed % 1440) / 60) : null;
  var slot = _del376SlotOfHour(hour);
  var eta = _del376ReadNum(o.etaMin, 600);
  var elapsed = (hasPlaced && nowAbs != null)
    ? Math.max(0, Math.round(nowAbs - placed)) : null;
  var slack = (elapsed != null && eta != null)
    ? Math.round(eta - elapsed) : null;
  var dist = _del376ReadNum(o.distKm, 30);
  var rider = o.riderId != null ? riderById[String(o.riderId)] : null;
  var score = 0;
  var reasons = [];
  if (slack == null) reasons.push('下单时刻或预计送达暂缺，剩多少时间看不清');
  else if (slack < 0) {
    score += 50 + Math.min(30, -slack);
    reasons.push('已经过了预计送达 ' + (-slack) + ' 分钟');
  } else if (slack <= 5) {
    score += 40; reasons.push('离预计送达只剩 ' + slack + ' 分钟');
  } else if (slack <= 10) {
    score += 30; reasons.push('离预计送达只剩 ' + slack + ' 分钟');
  } else if (slack <= 15) {
    score += 20; reasons.push('离预计送达还剩 ' + slack + ' 分钟，不宽裕');
  } else if (slack <= 25) {
    score += 10; reasons.push('离预计送达还剩 ' + slack + ' 分钟');
  } else reasons.push('离预计送达还剩 ' + slack + ' 分钟，时间还宽');
  if (dist == null) reasons.push('距离暂缺');
  else if (dist >= 4.5) { score += 15; reasons.push('路远，要跑 ' + _del376Round1(dist) + ' 公里'); }
  else if (dist >= 3.5) { score += 10; reasons.push('路不近，要跑 ' + _del376Round1(dist) + ' 公里'); }
  else if (dist >= 2.5) { score += 5; reasons.push('要跑 ' + _del376Round1(dist) + ' 公里'); }
  else reasons.push('只跑 ' + _del376Round1(dist) + ' 公里');
  if (!rider && o.state === 'ready') {
    score += 15; reasons.push('餐好了还没骑手接');
  } else if (!rider && (o.state === 'dispatched' ||
      o.state === 'picked' || o.state === 'delivering')) {
    score += 10; reasons.push('骑手是谁暂缺');
  } else if (rider) {
    var load = _del376ReadNum(rider.load, 20);
    if (load != null && load >= 3) {
      score += 12; reasons.push('骑手' + rider.name + '手头压了 ' + Math.round(load) + ' 单');
    } else if (load != null && load === 2) {
      score += 6; reasons.push('骑手' + rider.name + '手头还有 ' + Math.round(load) + ' 单');
    } else reasons.push('骑手' + rider.name + '在送');
    var rating = _del376ReadNum(rider.rating, 5);
    if (rating != null && rating < 4.4) {
      score += 10; reasons.push('这位骑手评分只有 ' + _del376Round1(rating) + ' 分');
    } else if (rating != null && rating < 4.6) {
      score += 5; reasons.push('这位骑手评分 ' + _del376Round1(rating) + ' 分，不算稳');
    }
  } else reasons.push('还没派骑手');
  var anomalyType = _del376IsObj(o.anomaly) ? String(o.anomaly.type || '') : '';
  if (o._timeoutFlag === true || anomalyType === 'timeout') {
    score += 20; reasons.push('这一单已经报了超时');
  } else if (anomalyType && _del376AnomalyNames[anomalyType]) {
    score += 12; reasons.push('已经出了岔子：' + _del376AnomalyNames[anomalyType]);
  }
  if (slot === 'lunch' || slot === 'dinner') {
    score += 8; reasons.push(_del376SlotNames[slot] + '下的单，路上正堵');
  }
  var cook = _del376ReadNum(o._cookMin, 120);
  if (cook != null && cook >= 15) {
    score += 8; reasons.push('出餐要 ' + Math.round(cook) + ' 分钟，厨房正忙');
  }
  var level = score >= 60 ? { key: 'urgent', label: '最容易迟到', mark: '▲' }
    : score >= _del376Params.riskLine
      ? { key: 'watch', label: '要盯着', mark: '▲' }
      : { key: 'ok', label: '还稳', mark: '●' };
  return {
    id: String(o.id == null ? '' : o.id).slice(0, 24),
    storeId: o.storeId == null ? '' : String(o.storeId),
    storeName: storeNames[String(o.storeId)] || '',
    city: o.city ? String(o.city).slice(0, 20) : '',
    district: _del376IsObj(o.address) && o.address.district
      ? String(o.address.district).slice(0, 20) : '',
    state: String(o.state || ''),
    stateName: _del376StateNames[o.state] || '状态暂缺',
    slot: slot, hour: hour, etaMin: eta, elapsedMin: elapsed,
    slackMin: slack, distKm: dist == null ? null : _del376Round1(dist),
    riderId: o.riderId == null ? '' : String(o.riderId),
    riderName: rider ? rider.name : '',
    riderLoad: rider ? rider.load : null,
    riderRating: rider ? rider.rating : null,
    anomaly: anomalyType, score: score,
    level: level.key, levelLabel: level.label, mark: level.mark,
    reasons: reasons,
  };
}
function _del376RiderView(book) {
  if (!book.riders) return null;
  var idle = 0, busy = 0, off = 0, loadTotal = 0, trips = 0, onTime = 0;
  var rated = 0, ratingSum = 0;
  book.riders.forEach(function (r) {
    if (!_del376IsObj(r)) return;
    if (r.status === 'idle') idle++;
    else if (r.status === 'off') off++;
    else busy++;
    var load = _del376ReadNum(r.load, 20);
    if (load != null) loadTotal += Math.round(load);
    var t = _del376ReadNum(r.trips, 1000000);
    var ot = _del376ReadNum(r.onTime, 1000000);
    if (t != null && ot != null) { trips += Math.round(t); onTime += Math.round(ot); }
    var rating = _del376ReadNum(r.rating, 5);
    if (rating != null) { rated++; ratingSum += rating; }
  });
  return {
    total: book.riders.length, idle: idle, busy: busy, off: off,
    loadTotal: loadTotal, trips: trips,
    onTimeRate: trips > 0 ? _del376Round1(onTime / trips * 100) : null,
    avgRating: rated ? _del376Round1(ratingSum / rated) : null,
  };
}
/* 近一个月超时对照：读配送台账带日子的记录，超时几
 * 单、签收几单，近一个月对再往前一个月。台账不在场明
 * 说暂缺；台账在场但一单没有，零就是实数。 */
function _del376Recent(book, today) {
  var P = _del376Params;
  if (!book.ledger) {
    return { recent: null, earlier: null,
      text: '配送台账带日子的记录暂缺，近一个月和再往前一个月先对照不了，不编超时多少。' };
  }
  var bucket = function (fromDay, toDay) {
    var signed = 0, timeout = 0, anomaly = 0;
    book.ledger.forEach(function (e) {
      if (!_del376IsObj(e)) return;
      var day = Math.round(_del376Num(e.day, 0, 100000, 0));
      if (!(day > fromDay && day <= toDay)) return;
      if (e.state === 'signed') signed++;
      if (e.anomaly === 'timeout') timeout++;
      if (e.anomaly) anomaly++;
    });
    return { signed: signed, timeout: timeout, anomaly: anomaly };
  };
  var recent = bucket(today - P.windowDays, today);
  var earlier = bucket(today - P.windowDays * 2, today - P.windowDays);
  return {
    recent: recent, earlier: earlier,
    text: '近一个月台账里签收 ' + _del376Orders(recent.signed) +
      '、报过超时 ' + _del376Orders(recent.timeout) +
      '，再往前一个月签收 ' + _del376Orders(earlier.signed) +
      '、报过超时 ' + _del376Orders(earlier.timeout) + '。',
  };
}
/* 加派一回的账：照这一时段吃紧的单数算加派几名，底钱
 * 与补贴拆开。能不能加派、为什么不能，都在这里说清。 */
function _del376Step(slotRow, today, cash, book) {
  var P = _del376Params;
  var riders = slotRow.atRisk > 0 ? _del376RidersFor(slotRow.atRisk) : 0;
  var cost = riders ? _del376Cost(riders)
    : { baseYuan: 0, subsidyYuan: 0, totalYuan: 0 };
  var why = '';
  if (!book.known || !book.orders) {
    why = '配送账暂缺，先把在途的单记上再加派，免得闭着眼睛发补贴';
  } else if (book.plan === 'peak') {
    why = '高峰增援排班正开着，每家店已经多了一位增援骑手，同一批骑手不补两遍';
  } else if (slotRow.atRisk < P.minAtRisk) {
    why = '这一时段吃紧的只有 ' + _del376Orders(slotRow.atRisk) +
      '，太少了不值得专门加派，等吃紧的单多些再说';
  } else if (slotRow.nextDay > today) {
    why = '上回' + slotRow.lastTxt + '刚给这一时段加派过，' +
      slotRow.nextTxt + '之后再加派下一回';
  } else if (cash == null) why = '公司现金的账还没对上，先不加派';
  else if (cash < cost.totalYuan) {
    why = '加派这一回要花 ' + _del376Money(cost.totalYuan) +
      '，公司现金只有 ' + _del376Money(cash) + '，还差 ' +
      _del376Money(cost.totalYuan - cash);
  }
  return {
    slot: slotRow.slot, boostRiders: riders, perYuan: P.perYuan,
    baseYuan: cost.baseYuan, subsidyYuan: cost.subsidyYuan,
    totalYuan: cost.totalYuan,
    canBoost: !why, why: why || '现在就可以加派',
  };
}
/* ---------- 回看对照：发补贴时吃紧几单对眼下吃紧几单 ---------- */
function _del376EntryView(e, slotById) {
  var row = slotById[e.slot];
  var nowRisk = row ? row.atRisk : null;
  var text = _del376Date(e.day) + '给' + e.slotName + '加派了 ' +
    e.boostRiders + ' 名骑手的补贴（单号 ' + e.docNo + '），花了' +
    _del376Money(e.totalYuan) + '；当时这一时段吃紧 ' +
    _del376Orders(e.atRiskBefore) + '、在途 ' +
    _del376Orders(e.activeBefore);
  if (nowRisk == null) text += '；眼下这一时段吃紧多少暂缺，变化先对照不了。';
  else text += '，眼下吃紧 ' + _del376Orders(nowRisk) +
    '。变化只对照，不都算到补贴头上。';
  return {
    docNo: e.docNo, slot: e.slot, slotName: e.slotName,
    boostRiders: e.boostRiders, totalYuan: e.totalYuan,
    day: e.day, dateTxt: _del376Date(e.day),
    atRiskBefore: e.atRiskBefore, atRiskNow: nowRisk,
    activeBefore: e.activeBefore, lateTodayBefore: e.lateTodayBefore,
    todayTimeoutBefore: e.todayTimeoutBefore,
    avgDistBefore: e.avgDistBefore,
    onTimeRateBefore: e.onTimeRateBefore, text: text,
  };
}

/* ---------- 只读现状 ---------- */
function delivery376View(slotName) {
  var P = _del376Params;
  var today = _del376Day();
  var nowAbs = _del376NowAbs(today);
  var cash = _del376Cash();
  var st = _del376Peek();
  var book = _del376Book();
  var storeNames = _del376StoreNames();
  var riderById = Object.create(null);
  (book.riders || []).forEach(function (r) {
    if (_del376IsObj(r) && r.id != null) {
      riderById[String(r.id)] = {
        name: r.name ? String(r.name).slice(0, 24) : '骑手',
        load: _del376ReadNum(r.load, 20),
        rating: _del376ReadNum(r.rating, 5),
      };
    }
  });
  var missing = [];
  if (cash == null) missing.push('公司现金的账还没对上，加派要花多少、够不够付先看不了。');
  if (!book.known) {
    missing.push('配送账暂缺，哪单最容易迟到先看不了；配送账记上在途订单与骑手，这里就会摆出来。');
  } else if (book.missing.length) {
    missing.push('配送账上' + book.missing.join('、') +
      '暂缺，读到多少摆多少，不拿估算数充数。');
  }
  if (nowAbs == null && book.orders) {
    missing.push('眼下几点暂缺，每单还剩多少时间先看不清，排行只照距离与骑手排。');
  }
  var active = [], pickupActive = 0, lateToday = 0, signedToday = 0;
  var slotRows = {};
  ['lunch', 'dinner', 'other'].forEach(function (s) {
    slotRows[s] = { slot: s, name: _del376SlotNames[s], active: 0,
      atRisk: 0, urgent: 0, lateToday: 0, distSum: 0, distKnown: 0,
      avgDist: null, boostCount: 0, lastDay: 0, lastTxt: '',
      nextDay: 0, nextTxt: '', reasons: [] };
  });
  var unknownSlot = 0;
  var seenOrderIds = Object.create(null);
  var nowMin = nowAbs == null ? null : nowAbs % 1440;
  (book.orders || []).forEach(function (o) {
    if (!_del376IsObj(o)) return;
    /* 同一单号只算一回：账上重复记的同一单不重复计数 */
    if (o.id != null && String(o.id) !== '') {
      var oid = String(o.id);
      if (seenOrderIds[oid]) return;
      seenOrderIds[oid] = true;
    }
    if (o.type === 'pickup') {
      if (_del376Active.indexOf(o.state) >= 0) pickupActive++;
      return;
    }
    var placed = _del376IsObj(o.timeline) ? +o.timeline.placed : NaN;
    var hour = isFinite(placed) && placed > 0
      ? Math.floor((placed % 1440) / 60) : null;
    var slot = _del376SlotOfHour(hour);
    if (o.state === 'signed') {
      var signed = _del376IsObj(o.timeline) ? +o.timeline.signed : NaN;
      if (isFinite(signed) && Math.floor(signed / 1440) === today &&
          isFinite(placed)) {
        signedToday++;
        var eta = _del376ReadNum(o.etaMin, 600);
        if (eta != null && signed - placed > eta) {
          lateToday++;
          if (slotRows[slot]) slotRows[slot].lateToday++;
        }
      }
      return;
    }
    if (_del376Active.indexOf(o.state) < 0) return;
    var row = _del376OrderView(o, riderById, storeNames, nowAbs, today);
    active.push(row);
    /* 时段计数只算今日当前或即将到来的时段：昨天下的
     * 单、已经过去的午市单不拿来给这一时段加派；排行
     * 里在途的单照常摆。眼下几点暂缺时先照今日算。 */
    var placedDay = isFinite(placed) && placed > 0
      ? Math.floor(placed / 1440) : null;
    var slotLive = placedDay === today &&
      (row.slot === 'other' || nowMin == null ||
       nowMin < _del376SlotEnds[row.slot]);
    if (slotRows[row.slot] && slotLive) {
      var sr = slotRows[row.slot];
      sr.active++;
      if (row.score >= P.riskLine) sr.atRisk++;
      if (row.level === 'urgent') sr.urgent++;
      if (row.distKm != null) { sr.distSum += row.distKm; sr.distKnown++; }
    } else if (!slotRows[row.slot]) unknownSlot++;
  });
  active.sort(function (a, b) {
    if (b.score !== a.score) return b.score - a.score;
    var sa = a.slackMin == null ? 9999 : a.slackMin;
    var sb = b.slackMin == null ? 9999 : b.slackMin;
    return sa - sb;
  });
  var atRiskTotal = active.filter(function (r) {
    return r.score >= P.riskLine;
  }).length;
  var urgentTotal = active.filter(function (r) {
    return r.level === 'urgent';
  }).length;
  var distBands = [
    { label: '2 公里以内', active: 0, atRisk: 0 },
    { label: '2 到 3.5 公里', active: 0, atRisk: 0 },
    { label: '3.5 公里以外', active: 0, atRisk: 0 },
  ];
  var distUnknown = 0;
  active.forEach(function (r) {
    if (r.distKm == null) { distUnknown++; return; }
    var band = r.distKm < 2 ? distBands[0]
      : r.distKm <= 3.5 ? distBands[1] : distBands[2];
    band.active++;
    if (r.score >= P.riskLine) band.atRisk++;
  });
  _del376Slots.concat(['other']).forEach(function (s) {
    var sr = slotRows[s];
    sr.avgDist = sr.distKnown
      ? _del376Round1(sr.distSum / sr.distKnown) : null;
    delete sr.distSum; delete sr.distKnown;
    var rec = st && st.slots ? st.slots[s] : null;
    sr.boostCount = rec ? rec.count : 0;
    sr.lastDay = rec ? rec.lastDay : 0;
    sr.lastTxt = sr.lastDay ? _del376Date(sr.lastDay) : '';
    sr.nextDay = sr.lastDay ? sr.lastDay + P.coolDays : 0;
    sr.nextTxt = sr.nextDay > today ? _del376Date(sr.nextDay) : '';
    sr.reasons = [
      '在途 ' + _del376Orders(sr.active),
      '吃紧 ' + _del376Orders(sr.atRisk),
    ];
    if (sr.urgent) sr.reasons.push('最容易迟到的 ' + _del376Orders(sr.urgent));
    if (sr.lateToday) {
      sr.reasons.push('今日这一时段已经迟到了 ' + _del376Orders(sr.lateToday));
    }
    if (sr.avgDist != null) {
      sr.reasons.push('平均要跑 ' + sr.avgDist + ' 公里');
    }
    if (sr.lastDay) {
      sr.reasons.push('上回' + sr.lastTxt + '加派过' +
        (sr.nextTxt ? '，' + sr.nextTxt + '之后再加派' : ''));
    }
  });
  var slots = _del376Slots.map(function (s) { return slotRows[s]; });
  var want = _del376SlotId(slotName) || _del376SlotId(_del376SelSlot);
  var sel = want ? slotRows[want] : null;
  if (!sel) {
    sel = slots.slice().sort(function (a, b) {
      return b.atRisk - a.atRisk;
    })[0] || null;
  }
  var riders = _del376RiderView(book);
  var recent = _del376Recent(book, today);
  var review = _del376Review(st, slotRows, today);
  var known = !!book.orders;
  var text;
  if (!book.known) {
    text = '配送账还没对上，哪单最容易迟到这里先看不了，不编排行。';
  } else if (!known) {
    text = '配送账只读到一部分，排行先照读到的摆，暂缺的都在下面明说。';
  } else if (!active.length) {
    text = '眼下没有在途的外卖单' +
      (pickupActive ? '，自提还有 ' + _del376Orders(pickupActive) + ' 在做' : '') +
      '；今日已经签收 ' + _del376Orders(signedToday) +
      '，其中迟到了 ' + _del376Orders(lateToday) + '。' +
      (cash == null ? '' : '公司现金眼下 ' + _del376Money(cash) + '。');
  } else {
    text = '眼下在途外卖 ' + _del376Orders(active.length) +
      '，吃紧的 ' + _del376Orders(atRiskTotal) +
      '，最容易迟到的 ' + _del376Orders(urgentTotal) +
      '；今日签收 ' + _del376Orders(signedToday) +
      '，其中迟到了 ' + _del376Orders(lateToday) +
      (book.stats && book.stats.todayTimeout != null
        ? '，今日报过超时 ' + _del376Orders(book.stats.todayTimeout) : '') +
      (book.stats && book.stats.onTimeRate != null
        ? '，今日准时率 ' + book.stats.onTimeRate + '%' : '') +
      (book.planName ? '；运力排班眼下是' + book.planName : '') +
      '。' + (cash == null ? '' : '公司现金眼下 ' + _del376Money(cash) + '。');
  }
  return {
    known: known, day: today, dateTxt: _del376Date(today),
    cashYuan: cash, plan: book.plan, planName: book.planName,
    stats: book.stats, riders: riders,
    activeTotal: active.length, atRiskTotal: atRiskTotal,
    urgentTotal: urgentTotal, pickupActive: pickupActive,
    signedToday: signedToday, lateToday: lateToday,
    unknownSlot: unknownSlot, distUnknown: distUnknown,
    rows: active.slice(0, P.topRows), allRows: active,
    slots: slots, otherSlot: slotRows.other,
    selSlot: sel ? sel.slot : '', sel: sel,
    step: sel ? _del376Step(sel, today, cash, book) : null,
    distBands: distBands, recent: recent,
    history: review.history, review: review,
    missing: missing, text: text,
  };
}
function _del376Review(st, slotRows, today) {
  var P = _del376Params;
  var history = st ? st.entries.map(function (e) {
    return _del376EntryView(e, slotRows);
  }) : [];
  var bucket = function (fromDay, toDay) {
    var rows = history.filter(function (e) {
      return e.day > fromDay && e.day <= toDay;
    });
    return {
      count: rows.length,
      boostRiders: rows.reduce(function (n, e) { return n + e.boostRiders; }, 0),
      totalYuan: rows.reduce(function (n, e) { return n + e.totalYuan; }, 0),
    };
  };
  var recent = bucket(today - P.windowDays, today);
  var earlier = bucket(today - P.windowDays * 2, today - P.windowDays);
  var text = recent.count
    ? '近一个月亲手加派过' + recent.count + '回、补了 ' +
      recent.boostRiders + ' 名骑手，共花' +
      _del376Money(recent.totalYuan) + '；再往前一个月加派过' +
      earlier.count + '回，共花' + _del376Money(earlier.totalYuan) +
      '。每回发补贴时吃紧几单、眼下吃紧几单都在下面对照。'
    : '近一个月还没亲手给高峰时段加派过' +
      (earlier.count
        ? '；再往前一个月加派过' + earlier.count + '回，共花' +
          _del376Money(earlier.totalYuan) + '。'
        : '；哪个时段吃紧的单堆起来，就亲手加派一回。');
  return { recent: recent, earlier: earlier, text: text, history: history };
}

/* ---------- 大额核对（与其它部门同一道门） ---------- */
function _del376Gate(fee, opts, what) {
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
      _del376Money(fee) + '，没确认之前一分钱不动。',
  };
}
function _del376GateRollback(opts) {
  try {
    if (typeof governanceMajorGateRollback === 'function') {
      governanceMajorGateRollback(opts);
    }
  } catch (e) {}
}
function _del376GateCommit(opts) {
  try {
    if (typeof governanceMajorGateCommit === 'function') {
      governanceMajorGateCommit(opts);
    }
  } catch (e) {}
}
/* 公司现金一处出口：补贴只从这里走，labor 科目。付不
 * 出去整笔不动。 */
function _del376PayCompany(total, why, slot) {
  try {
    return !!(typeof GAME !== 'undefined' && GAME.mut && GAME.mut.money &&
      typeof GAME.mut.money.spend === 'function' &&
      GAME.mut.money.spend(total, why,
        { acct: 'labor', bizRef: { type: 'delivery376', id: slot }, memo: why }));
  } catch (e) { return false; }
}

/* ---------- 亲手动作：给高峰时段加派骑手补贴（两步确认） ---------- */
function delivery376Boost(slotName, confirmed, opts) {
  opts = (opts && typeof opts === 'object' && !Array.isArray(opts)) ? opts : {};
  var slot = _del376SlotId(slotName);
  if (!slot) {
    return _del376Reject('slot',
      '没认出给哪个时段加派，先选午市高峰还是晚市高峰再加派，钱一分没动。');
  }
  var today = _del376Day();
  var view = delivery376View(slot);
  var row = view.sel;
  var step = view.step;
  if (!row || !step || !step.canBoost) {
    return _del376Reject('boost',
      _del376SlotNames[slot] + '这一回先加派不了：' +
      (step ? step.why : '这一时段的账暂缺') + '，钱一分没动。',
      { slot: slot, atRisk: row ? row.atRisk : 0,
        totalYuan: step ? step.totalYuan : 0 });
  }
  if (confirmed !== true) {
    _del376Confirm = slot;
    _del376SelSlot = slot;
    return _del376Reject('confirm',
      '真要给' + row.name + '加派骑手补贴吗？这一时段在途 ' +
      _del376Orders(row.active) + '、吃紧 ' + _del376Orders(row.atRisk) +
      '、今日已经迟到了 ' + _del376Orders(row.lateToday) +
      '。加派 ' + step.boostRiders + ' 名骑手，调度排班的底钱 ' +
      _del376Money(step.baseYuan) + '、每名骑手高峰补贴 ' +
      _del376Money(step.perYuan) + ' 共 ' +
      _del376Money(step.subsidyYuan) + '，一共 ' +
      _del376Money(step.totalYuan) +
      '，钱从公司现金出。补贴只记这一笔，眼下的单照常走配送的账，这里不改预计送达、不添单也不记营收。想好了再确认，什么都还没变。',
      { needConfirm: true, slot: slot, atRisk: row.atRisk,
        boostRiders: step.boostRiders, totalYuan: step.totalYuan });
  }
  var gateOpts = {
    confirm: true, founderConfirmed: opts.founderConfirmed === true,
  };
  var gate = _del376Gate(step.totalYuan, gateOpts, '这一回加派');
  if (gate) { _del376Msg = gate.msg; return gate; }
  /* 确认了才落键；加派不成把新格收走，整笔零副作用 */
  var hadKey = _del376HasState();
  var st = _del376Ensure();
  var undoKey = function () {
    if (!hadKey) {
      try { delete GAME.state.cross.delivery376; } catch (e) {}
    }
  };
  if (!st) {
    _del376GateRollback(gateOpts);
    return _del376Reject('state', '眼下记不下这一笔，过会儿再试，钱一分没动。');
  }
  /* 动手前再对一遍时段与现金，对不上整笔不动 */
  var fresh = delivery376View(slot);
  var freshRow = fresh.sel;
  var freshStep = fresh.step;
  if (!freshRow || freshRow.slot !== slot || !freshStep ||
      !freshStep.canBoost || freshRow.atRisk !== row.atRisk ||
      freshStep.boostRiders !== step.boostRiders ||
      freshStep.totalYuan !== step.totalYuan) {
    undoKey();
    _del376GateRollback(gateOpts);
    return _del376Reject('boost',
      row.name + '眼下的账和刚才对不上，先不加派，钱一分没动。',
      { slot: slot });
  }
  row = freshRow;
  step = freshStep;
  st = _del376Peek() || st;
  var seq = _del376NextSeq(st);
  var docNo = 'QS-' + _del376Ymd(today) + '-' + String(seq).padStart(3, '0');
  var onTimeRate = fresh.stats && fresh.stats.onTimeRate != null
    ? Math.min(100, fresh.stats.onTimeRate) : null;
  var todayTimeout = fresh.stats ? fresh.stats.todayTimeout : null;
  var basis = row.name + '在途 ' + _del376Orders(row.active) +
    '、吃紧 ' + _del376Orders(row.atRisk) + '、今日已经迟到了 ' +
    _del376Orders(row.lateToday) +
    (row.avgDist != null ? '、平均要跑 ' + row.avgDist + ' 公里' : '') +
    (todayTimeout != null
      ? '，今日报过超时 ' + _del376Orders(todayTimeout) : '') +
    '；亲手加派 ' + step.boostRiders + ' 名骑手，底钱 ' +
    _del376Money(step.baseYuan) + '、补贴 ' +
    _del376Money(step.subsidyYuan) +
    '，钱从公司现金出，眼下的单照常走配送的账。';
  var why = '高峰骑手补贴 ' + row.name + ' ' + step.boostRiders +
    ' 名（单号 ' + docNo + '）';
  if (!_del376PayCompany(step.totalYuan, why, slot)) {
    undoKey();
    _del376GateRollback(gateOpts);
    return _del376Reject('settle',
      '这一回加派的钱没能付出去，加派没办成，钱一分没动，稍后再试。',
      { slot: slot });
  }
  _del376GateCommit(gateOpts);
  st.seq = Math.max(Math.min(st.seq || 0, 999999999), seq);
  st.entries.unshift({
    id: 'delivery376-' + seq, docNo: docNo, kind: 'boost',
    slot: slot, slotName: row.name, boostRiders: step.boostRiders,
    atRiskBefore: row.atRisk, activeBefore: row.active,
    lateTodayBefore: row.lateToday, todayTimeoutBefore: todayTimeout,
    avgDistBefore: row.avgDist, onTimeRateBefore: onTimeRate,
    baseYuan: step.baseYuan, subsidyYuan: step.subsidyYuan,
    totalYuan: step.totalYuan,
    day: today, basis: basis, seqNo: seq, verified: true,
  });
  _del376Peek(); /* 照白名单再收一遍，次数与日子现算 */
  _del376Confirm = '';
  _del376SelSlot = slot;
  try {
    if (typeof feedAdd === 'function') {
      feedAdd('配送管理中心', '配送总监周建军',
        '亲手给' + row.name + '加派了 ' + step.boostRiders +
        ' 名骑手的补贴，花了 ' + _del376Money(step.totalYuan) +
        '（单号 ' + docNo + '）；当时这一时段吃紧 ' +
        _del376Orders(row.atRisk) + '，眼下的单照常走配送的账。',
        '经营');
    }
  } catch (e) {}
  _del376Msg = '✓ ' + _del376Date(today) + '，给' + row.name +
    '加派了 ' + step.boostRiders + ' 名骑手的补贴（单号 ' + docNo +
    '），花了 ' + _del376Money(step.totalYuan) + '（底钱 ' +
    _del376Money(step.baseYuan) + '、补贴 ' +
    _del376Money(step.subsidyYuan) + '）；当时这一时段吃紧 ' +
    _del376Orders(row.atRisk) +
    '，往后回看与眼下对照。同一时段隔七天再加派下一回。';
  return {
    ok: true, docNo: docNo, slot: slot, slotName: row.name,
    boostRiders: step.boostRiders, atRiskBefore: row.atRisk,
    activeBefore: row.active, lateTodayBefore: row.lateToday,
    todayTimeoutBefore: todayTimeout, avgDistBefore: row.avgDist,
    onTimeRateBefore: onTimeRate,
    baseYuan: step.baseYuan, subsidyYuan: step.subsidyYuan,
    totalYuan: step.totalYuan,
    dateTxt: _del376Date(today), basis: basis, msg: _del376Msg,
  };
}
/* 统一动作入口：卡片按钮与别处调用都走这里 */
function delivery376Act(act, arg, confirmed) {
  if (act === 'boost') {
    var a = arg && typeof arg === 'object' ? arg : {};
    return delivery376Boost(a.slot, confirmed === true,
      { founderConfirmed: confirmed === true });
  }
  return { ok: false, reason: 'act', msg: '这件事先不做，排行慢慢看。' };
}

/* ---------- 卡片：哪单最容易迟到（只看不落键） ---------- */
function _del376BtnStyle(disabled, active) {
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
function _del376HeadStyle() {
  return 'margin-top:10px;font-weight:700;color:#E8C87E;overflow-wrap:anywhere';
}
function _del376SubStyle() {
  return 'opacity:.82;font-size:12px;color:#D8E2DC;overflow-wrap:anywhere';
}
function _del376Row(label, amountTxt, note) {
  return '<div style="box-sizing:border-box;display:flex;flex-wrap:wrap;' +
    'justify-content:space-between;gap:4px 12px;min-width:0;' +
    'padding:4px 0;border-top:1px solid rgba(216,178,106,.28)">' +
    '<span style="flex:1 1 160px;min-width:0;overflow-wrap:anywhere">' +
    _del376Esc(label) +
    (note ? ' <span style="' + _del376SubStyle() + '">' +
      _del376Esc(note) + '</span>' : '') +
    '</span><span style="flex:0 1 auto;min-width:0;text-align:right;' +
    'font-weight:700;overflow-wrap:anywhere;color:#E8C87E">' +
    _del376Esc(amountTxt) + '</span></div>';
}
function delivery376CardHTML() {
  var view = delivery376View();
  var html = '<div class="delivery376-card" style="' +
    'box-sizing:border-box;min-width:0;overflow-wrap:anywhere;' +
    'background:linear-gradient(165deg,rgba(20,36,44,.92),' +
    'rgba(24,42,50,.88) 58%,rgba(18,32,40,.92));' +
    'backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);' +
    'border:1px solid rgba(216,178,106,.45);' +
    'border-left:4px solid #C99A3C;border-radius:16px;' +
    'padding:12px;color:#F3EAD8">';
  html += '<div style="' + _del376SubStyle() + '">' +
    '配送总监周建军把在途的外卖单按迟到风险摆开看：哪单已经过了预计送达、哪单路远、哪单骑手压着好几单；' +
    '哪个高峰时段吃紧，就亲手加派一回。' +
    '</div>';
  if (_del376Msg) {
    html += '<div role="status" style="margin:6px 0;overflow-wrap:anywhere">' +
      _del376Esc(_del376Msg) + '</div>';
  }
  html += '<div style="margin:6px 0;overflow-wrap:anywhere">' +
    _del376Esc(view.text) + '</div>';
  html += '<div style="' + _del376HeadStyle() + '">▲ 迟到风险排行</div>';
  if (!view.rows.length) {
    html += '<div style="' + _del376SubStyle() + ';padding:2px 0">' +
      (view.known ? '眼下没有在途的外卖单，排行空着。'
        : '在途订单暂缺，排行先空着，不编哪单要迟到。') + '</div>';
  }
  view.rows.forEach(function (r, i) {
    html += '<div style="box-sizing:border-box;min-width:0;padding:5px 0;' +
      'border-top:1px solid rgba(216,178,106,.28)">';
    html += _del376Row(r.mark + ' 第' + (i + 1) + '名 ' +
      (r.id || '单号暂缺') + ' · ' + r.levelLabel,
      r.slackMin == null ? '剩多少时间暂缺'
        : r.slackMin < 0 ? '已过预计 ' + (-r.slackMin) + ' 分钟'
          : '还剩 ' + r.slackMin + ' 分钟',
      (r.storeName || '门店暂缺') +
        (r.district ? '送往' + r.district : '') + '，' + r.stateName +
        (r.distKm != null ? '，' + r.distKm + ' 公里' : '，距离暂缺') +
        (r.riderName ? '，骑手' + r.riderName : '，还没派骑手'));
    html += '<div style="' + _del376SubStyle() + ';padding:2px 0">' +
      _del376Esc(r.reasons.join('；')) + '。</div>';
    html += '</div>';
  });
  html += '<div style="' + _del376HeadStyle() + '">☰ 哪个时段最吃紧</div>';
  view.slots.concat([view.otherSlot]).forEach(function (s) {
    var active = s.slot === view.selSlot;
    html += '<div style="box-sizing:border-box;min-width:0;padding:5px 0;' +
      'border-top:1px solid rgba(216,178,106,.28)">';
    html += _del376Row((s.atRisk ? '▲ ' : '● ') + s.name,
      '吃紧 ' + _del376Orders(s.atRisk),
      s.reasons.join('；'));
    if (s.slot === 'lunch' || s.slot === 'dinner') {
      html += '<button type="button" data-del376-act="sel:' + s.slot +
        '" aria-pressed="' + (active ? 'true' : 'false') + '" style="' +
        _del376BtnStyle(false, active) + '">' +
        (active ? '● 正在看这一时段' : '◆ 看这一时段') + ' · ' +
        _del376Esc(s.name) + '</button>';
    }
    html += '</div>';
  });
  if (view.unknownSlot) {
    html += '<div style="' + _del376SubStyle() + ';padding:2px 0">' +
      '还有 ' + _del376Orders(view.unknownSlot) +
      ' 下单时刻暂缺，分不清哪个时段，先不算进时段里。</div>';
  }
  html += '<div style="' + _del376HeadStyle() + '">◆ 骑手与距离</div>';
  if (view.riders) {
    html += '<div style="margin:4px 0;overflow-wrap:anywhere">' +
      _del376Esc('骑手共 ' + view.riders.total + ' 人，待命 ' +
        view.riders.idle + ' 人、在送 ' + view.riders.busy +
        ' 人、休息 ' + view.riders.off + ' 人，手头一共压着 ' +
        _del376Orders(view.riders.loadTotal) +
        (view.riders.avgRating != null
          ? '，平均评分 ' + view.riders.avgRating + ' 分' : '') +
        (view.riders.onTimeRate != null
          ? '；跑过的 ' + view.riders.trips + ' 趟里准时率 ' +
            view.riders.onTimeRate + '%'
          : '；跑过多少趟暂缺，准时率先不编') + '。') + '</div>';
  } else {
    html += '<div style="' + _del376SubStyle() + ';padding:2px 0">' +
      '骑手账暂缺，几个人待命、压了多少单先看不了。</div>';
  }
  view.distBands.forEach(function (b) {
    html += _del376Row('◆ ' + b.label,
      '在途 ' + _del376Orders(b.active),
      '其中吃紧 ' + _del376Orders(b.atRisk));
  });
  if (view.distUnknown) {
    html += '<div style="' + _del376SubStyle() + ';padding:2px 0">' +
      '还有 ' + _del376Orders(view.distUnknown) + ' 距离暂缺，先不算进距离里。</div>';
  }
  view.missing.forEach(function (m) {
    html += '<div style="' + _del376SubStyle() + ';padding:2px 0">' +
      _del376Esc(m) + '</div>';
  });
  html += '<div style="' + _del376HeadStyle() + '">☰ 近一个月对照</div>';
  html += '<div style="margin:4px 0;overflow-wrap:anywhere">' +
    _del376Esc(view.recent.text) + '</div>';
  /* 给高峰时段加派骑手补贴 */
  if (view.sel && view.step) {
    var sel = view.sel;
    var step = view.step;
    html += '<div style="' + _del376HeadStyle() + '">¥ 给高峰加派 · ' +
      _del376Esc(sel.name) + '</div>';
    html += '<div style="margin:4px 0;overflow-wrap:anywhere">' +
      '加派骑手的高峰补贴从公司现金出；补贴只记这一笔，眼下的单照常走配送的账，不改预计送达、不添单也不记营收。' +
      '</div>';
    html += '<div style="display:flex;flex-wrap:wrap;min-width:0">';
    if (_del376Confirm === sel.slot) {
      html += '<span style="flex:1 1 220px;min-width:0;margin:4px 0;' +
        'overflow-wrap:anywhere">真要给' + _del376Esc(sel.name) +
        '加派吗？一共 ' + _del376Money(step.totalYuan) +
        '，钱从公司现金出。</span>';
      html += '<button type="button" data-del376-act="yes:' + sel.slot +
        '" style="' + _del376BtnStyle(false, true) +
        '">¥ 就这样加派</button>';
      html += '<button type="button" data-del376-act="no" style="' +
        _del376BtnStyle(false, false) + '">✦ 再想想</button>';
    } else {
      html += '<button type="button" data-del376-act="ask:' + sel.slot +
        '"' + (step.canBoost ? '' : ' disabled') +
        ' style="' + _del376BtnStyle(!step.canBoost, false) + '">¥ 给' +
        _del376Esc(sel.name) + '加派 ' + step.boostRiders +
        ' 名骑手 · ' + _del376Money(step.totalYuan) + '</button>';
    }
    html += '</div>';
    html += '<div style="' + _del376SubStyle() + ';padding:2px 0">' +
      '这一时段在途 ' + _del376Orders(sel.active) + '、吃紧 ' +
      _del376Orders(sel.atRisk) + '，加派 ' + step.boostRiders +
      ' 名骑手，底钱 ' + _del376Money(step.baseYuan) + '、补贴 ' +
      _del376Money(step.subsidyYuan) + '；' +
      _del376Esc(step.why) + '。</div>';
  }
  /* 回看对照 */
  html += '<div style="' + _del376HeadStyle() + '">☰ 回看近一个月加派</div>';
  html += '<div style="margin:4px 0;overflow-wrap:anywhere">' +
    _del376Esc(view.review.text) + '</div>';
  view.history.slice(0, 6).forEach(function (e) {
    html += '<div style="' + _del376SubStyle() + ';padding:2px 0">' +
      _del376Esc(e.text) + '</div>';
  });
  html += '</div>';
  return html;
}
function delivery376Bind(root, rerender) {
  if (!root || !root.querySelectorAll) return;
  var done = function (m) {
    _del376Msg = m || '';
    if (typeof rerender === 'function') rerender();
    else if (root) { root.innerHTML = delivery376CardHTML(); delivery376Bind(root); }
  };
  root.querySelectorAll('[data-del376-act]').forEach(function (b) {
    if (b._del376Bound) return; /* 同一按钮绑两次会点一次办两遍 */
    b._del376Bound = true;
    b.addEventListener('click', function () {
      var act = String(b.getAttribute('data-del376-act') || '');
      var r = null;
      var parts = act.split(':');
      if (parts[0] === 'sel') {
        _del376SelSlot = parts[1] || '';
        _del376Confirm = '';
        done('');
        return;
      } else if (parts[0] === 'ask') {
        r = delivery376Boost(parts[1]);
        if (!r || !r.needConfirm) _del376Confirm = '';
      } else if (parts[0] === 'yes') {
        r = delivery376Boost(parts[1], true, { founderConfirmed: true });
        _del376Confirm = '';
      } else if (act === 'no') {
        _del376Confirm = '';
        done('先不加派，钱还留在公司现金里，单照常送。');
        return;
      }
      done(r && r.msg);
    });
  });
}
/* 总部总览挂载：整张卡摆到眼前，办完事重画。 */
function delivery376Mount(el, rerender) {
  if (!el || typeof document === 'undefined' || !document.createElement) return false;
  var card = document.createElement('div');
  card.className = 'miniCard glass';
  card.style.marginBottom = '12px';
  card.innerHTML = '<h4>哪单最容易迟到</h4><div id="delivery376CardBox"></div>';
  el.appendChild(card);
  var box = card.querySelector ? card.querySelector('#delivery376CardBox') : null;
  if (!box) return false;
  var draw = function () {
    box.innerHTML = delivery376CardHTML();
    delivery376Bind(box, typeof rerender === 'function' ? rerender : draw);
  };
  draw();
  return true;
}
/* ================= 哪单最容易迟到结束 v3.76 ================= */
