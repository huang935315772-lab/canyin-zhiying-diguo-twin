/* ================= 七类投资者（sandbox/investors439.js）v4.39 =================
 * 阶段四证券市场·七类投资者行为一步（照 design-history/
 * SECURITIES-MARKET.md「投资者独立行为」）：个人、价值
 * 机构、成长基金、对冲基金、指数基金、养老金、做市商
 * 逐类摆在一张卡上——这类人看什么、眼下账上真记了什
 * 么、今日买卖朝哪边、出手动静多勤；老板亲手选一件
 * 办——请券商做一回机构路演或整理一回投资者关系材
 * 料，钱真从公司现金出、留单号凭证；一个月后回看当
 * 时与眼下对照。开局零变化：只看不落键、不改既有数
 * 值口径。
 *   ① 只读现账，暂缺明说：现账盘口上坐着八路席位
 *      （居民投资者、个人大户、公募基金、私募基金、
 *      保险资金、养老金、外资、量化席位），照脾气归
 *      七类摆——个人照居民投资者与个人大户，价值机
 *      构照公募基金与保险资金（两路都看增速与利润
 *      率、跌了敢接），养老金照养老金席位；对冲基金
 *      现账没单列、照私募基金席位归这一类摆并明说，
 *      做空与杠杆敞口现账没记暂缺；做市商现账没单
 *      列、量化席位贴着现价密密挂单最接近、照它摆
 *      并明说，价差收入与库存暂缺。成长基金没单列
 *      席位，账上只有一只可认购的成长精选产品，摆
 *      净值与你持有多少对照、明说不是这一类的买卖
 *      账；指数基金现账整类没记，资金、持仓、买卖
 *      全明说暂缺。外资席位不在这七类里，单列一行
 *      不硬塞。今日方向与节奏照全场同业股的挂单与
 *      席位彼此撮合的成交现算（挂买单几笔、挂卖单
 *      几笔、成交买入卖出各多少、净朝哪边），基金
 *      机构的规模、申赎、调仓节奏与重仓名单读基金
 *      账；哪一头读不到明说暂缺，不编资金、不编持
 *      仓、不编收益，也不把股价涨跌算到哪一类头
 *      上。
 *   ② 亲手干预两件选一件：请券商做一回机构路演或
 *      整理一回投资者关系材料，先问一句确认了才真
 *      办，钱只从公司现金一处出（misc 科目、挂本卡
 *      编号）留单号，只记干预与办时全场成交的样子，
 *      不进证券账户、不算买股成交、不改席位挂单，
 *      真买真卖仍走盘口那条路，同一笔钱不算两遍。
 *      干预可办只认真实账：席位与成交的账读得到、
 *      今日真有成交才办，账暂缺就不花这笔钱。单号
 *      前缀 IV/IW（2026-12-18 grep 核过 sandbox 内
 *      无占用）。
 *   ③ 两件合算隔三十天再办下一回；账暂缺、现金不够
 *      整笔不动明说为什么；大额另过既有重大事项核
 *      对，没确认一分不动。两步确认记金额、日子与当
 *      时全场成交的样子，变价、隔日或样子变了拒绝
 *      重确认不扣款；重复点击被冷却挡下，不双扣。
 *   ④ 一个月回看只读现账对照，只看变化不归因。
 * 状态挂 GAME.state.cross.investors439（格式仍为 1），
 * 懒建只看不落键，旧档照常打开。读档清洗白名单验真：
 * 记录须与公司流水凭证对得上才留（流水已滚动淘汰的
 * 除外），假记录抢不走凭证；entries 丢失但凭证还在
 * 时照凭证重建，冷却与单号不失效重扣；已退回的不复
 * 活。
 * 文案只写游戏世界里的事，日期年月日，按钮不小于
 * 44px。
 * 集成（集成组）：
 *   - 拼版位置：排在 chain438.js 之后（无硬依赖，守
 *      卫 typeof；读盘口席位与基金账的现成读数，在
 *      场才读）；加块同步改前一区块 end，并同步
 *      twin 仓库 sandbox/ 镜像再拼版；
 *   - 总部 hq.js 加 investors439Box 容器调
 *      investors439Mount(容器)，卡上按钮由本文件自己
 *      绑定处理；
 *   - save.js 登记豁免一行（豁免表加 investors439:
 *      1）与恢复一行（investors439Restore(_saveClone(
 *      g.cross.investors439))，旧档传 undefined 清残
 *      留）；
 *   - 旧 chain 文件排除表回补新词「请券商做一回机构
 *      路演|整理一回投资者关系材料」，本卡干预流水不
 *      进旧链花费重复算（防双计词表）。
 * 函数名查重：investors439 / _i439 前缀在 sandbox 内
 * 无重名（2026-12-18 grep 核过）。 */
var _i439Params = {
  coolDays: 30,           /* 两件合算隔这么久再办下一回 */
  windowDays: 30,         /* 回看对照：近一个月对再往前一个月 */
  entryCap: 60,           /* 干预记录留最近这么多笔 */
  /* 跑动花费照账上有席位的类别数算：路演每类三百
   * 元、整理材料每类二百元，都有封顶。 */
  roadshow: { baseYuan: 1800, perYuan: 300, capYuan: 4200 },
  materials: { baseYuan: 1200, perYuan: 200, capYuan: 3000 },
};
var _i439Kinds = ['roadshow', 'materials'];
var _i439KindNames = { roadshow: '请券商做一回机构路演',
  materials: '整理一回投资者关系材料' };
var _i439DocPrefix = { roadshow: 'IV', materials: 'IW' };
/* 七类照现账席位归：seats 是归到这一类的席位，funds 是
 * 基金账里对得上的机构。归不上的明说暂缺，不硬塞。 */
var _i439Classes = [
  { key: 'personal', name: '个人', seats: ['resident', 'big'], funds: [],
    watch: '看趋势、新闻与自家手头宽不宽，涨时容易追、跌时跑得快',
    note: '照居民投资者与个人大户两个席位归这一类摆。' },
  { key: 'value', name: '价值机构', seats: ['mutual', 'insurance'],
    funds: ['mutual', 'insurance'],
    watch: '看盈利、现金流与价钱贵不贵，跌了敢接、涨多了收手',
    note: '照公募基金与保险资金两个席位归这一类摆，两路都看增速与利润率。' },
  { key: 'growth', name: '成长基金', seats: [], funds: [],
    watch: '看增长空间与研发投入，肯为以后的增长先付钱',
    note: '现账没单列成长基金席位，买卖朝哪边先看不了。' },
  { key: 'hedge', name: '对冲基金', seats: ['private'], funds: ['private'],
    watch: '看波动与套利机会，仓位挪得勤、进出都快',
    note: '现账记的是私募基金席位、没单列对冲基金，照私募这一路归这一类摆。' },
  { key: 'index', name: '指数基金', seats: [], funds: [],
    watch: '照指数里各家占的分量与申赎进出被动买卖，不挑个股',
    note: '现账没记指数基金这一类。' },
  { key: 'pension', name: '养老金', seats: ['pension'], funds: [],
    watch: '看长期配置与稳当，跌深了才伸手、拿得住',
    note: '照养老金席位摆。' },
  { key: 'maker', name: '做市商', seats: ['quant'], funds: ['quant'],
    watch: '看买卖两边差几分与手里压多少货，贴着现价两边都挂',
    note: '现账没单列做市商，量化席位贴着现价密密挂单、最接近这一类，照它摆。' },
];
var _i439Msg = '';
var _i439Confirm = '';   /* 先问一句时记下种类、金额、日子与当时样子，只记在眼前 */

/* ---------- 小工具 ---------- */
function _i439Esc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
  });
}
function _i439Num(v, lo, hi, dft) {
  var n = +v;
  if (!isFinite(n)) return dft;
  return Math.max(lo, Math.min(hi, n));
}
function _i439Round1(n) { return Math.round((+n || 0) * 10) / 10; }
function _i439Day() {
  try {
    var d = +GAME.state.time.day;
    if (isFinite(d) && d >= 1 && d <= 100000) return Math.floor(d);
  } catch (e) {}
  try { return (typeof gDay !== 'undefined' && isFinite(+gDay)) ? Math.floor(+gDay) : 214; }
  catch (e) { return 214; }
}
/* 日历锚点：第 1 天 = 2026年5月4日（store.js 唯一来源） */
function _i439Date(day) {
  try { if (typeof fmtDate === 'function') return fmtDate(day); } catch (e) {}
  var dt = new Date(2026, 4, 4 + (Math.floor(day) - 1));
  return dt.getFullYear() + '年' + (dt.getMonth() + 1) + '月' + dt.getDate() + '日';
}
function _i439Ymd(day) {
  var dt = new Date(2026, 4, 4 + (Math.floor(day) - 1));
  try { if (typeof gameDate === 'function') dt = gameDate(day); } catch (e) {}
  return dt.getFullYear() + String(dt.getMonth() + 1).padStart(2, '0') +
    String(dt.getDate()).padStart(2, '0');
}
function _i439Money(yuan) {
  var n = Math.round(+yuan || 0);
  return (n < 0 ? '-¥' : '¥') + Math.abs(n).toLocaleString('zh-CN');
}
function _i439Yi(yi) {
  var n = _i439Round1(yi);
  return '¥' + n.toLocaleString('zh-CN') + '亿';
}
function _i439State() {
  try {
    return (typeof GAME !== 'undefined' && GAME && GAME.state &&
      typeof GAME.state === 'object') ? GAME.state : null;
  } catch (e) { return null; }
}
function _i439IsObj(v) { return !!v && typeof v === 'object' && !Array.isArray(v); }
function _i439ReadNum(v, lo, hi) {
  if (typeof v !== 'number' || !isFinite(v)) return null;
  if (v < lo || v > hi) return null;
  return v;
}
function _i439Cash() {
  var st = _i439State();
  var c = st && st.money ? st.money.cash : null;
  return (typeof c === 'number' && isFinite(c)) ? c : null;
}
function _i439Reject(reason, msg, extra) {
  var r = { ok: false, reason: reason, msg: msg };
  if (extra) Object.keys(extra).forEach(function (k) { r[k] = extra[k]; });
  _i439Msg = msg;
  return r;
}
function _i439KindId(v) {
  if (_i439Kinds.indexOf(v) >= 0) return v;
  var hit = null;
  _i439Kinds.forEach(function (k) {
    if (_i439KindNames[k] === v) hit = k;
  });
  return hit;
}
/* 办事花费：照账上有席位的类别数算跑动花费，封顶；清
 * 洗时照同一规矩重算对平。 */
function _i439Cost(kind, classesKnown) {
  var kp = _i439Params[kind];
  var sub = kp.perYuan * Math.min(7, Math.max(0, Math.round(+classesKnown || 0)));
  var total = Math.min(kp.capYuan, kp.baseYuan + sub);
  return { baseYuan: kp.baseYuan, subYuan: total - kp.baseYuan,
    totalYuan: total };
}
function _i439HasState() {
  try {
    return !!(typeof GAME !== 'undefined' && GAME.state && GAME.state.cross &&
      GAME.state.cross.investors439 &&
      typeof GAME.state.cross.investors439 === 'object' &&
      !Array.isArray(GAME.state.cross.investors439));
  } catch (e) { return false; }
}
function _i439Blank(today) {
  return { v: 1, seq: 0, engagedDay: today, entries: [] };
}
function _i439NextSeq(st0) {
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
 * 上，摘要是干预那一处写下的那句，还认得出当时几家公
 * 司、成交几笔、几类有席位账；清洗留记录时这类先
 * 留。已退回的同单号抵消，不复活。 */
function _i439JournalVerified() {
  var hits = [];
  var st = _i439State();
  var journal = st && st.money ? st.money.journal : null;
  if (!Array.isArray(journal)) return hits;
  journal.forEach(function (e) {
    if (!_i439IsObj(e)) return;
    var memo = String(e.memo || '');
    var kind = memo.indexOf('请券商做一回机构路演 ') === 0 ? 'roadshow'
      : memo.indexOf('整理一回投资者关系材料 ') === 0 ? 'materials' : '';
    if (!kind) return;
    var m = /(?:IV|IW)-(\d{8})-(\d{3,9})(?!\d)/.exec(memo);
    if (!m) return;
    var hM = new RegExp('^' + _i439KindNames[kind] +
      ' 公司(\\d+)家 成交(\\d+)笔 类别(\\d+)类（单号 ' +
      m[0] + '）$').exec(memo);
    if (!hM) return;
    var biz = _i439IsObj(e.bizRef) ? e.bizRef : null;
    if (!biz || biz.type !== 'investors439' || String(biz.id) !== 'hq') return;
    hits.push({
      docNo: m[0], kind: kind,
      day: Math.floor(_i439Num(e.day, 0, 100000, 0)),
      amountYuan: Math.round(-_i439Num(e.amountC, -10000000000000, 0, 0) / 100),
      companies: +hM[1], trades: +hM[2], classes: +hM[3],
    });
  });
  journal.forEach(function (e) {
    if (!_i439IsObj(e)) return;
    var rm = /^办事费退回（单号 ([A-Z]{2}-\d{8}-\d{3,9})）$/
      .exec(String(e.memo || ''));
    if (!rm) return;
    var biz = _i439IsObj(e.bizRef) ? e.bizRef : null;
    if (!biz || biz.type !== 'investors439' || String(biz.id) !== 'hq') return;
    var amt = _i439Num(e.amountC, 0, 10000000000000, 0);
    for (var i = 0; i < hits.length; i++) {
      if (!hits[i].refunded && hits[i].docNo === rm[1] &&
          Math.round(amt / 100) === hits[i].amountYuan) {
        hits[i].refunded = true;
        break;
      }
    }
  });
  return hits;
}
/* 坏档清洗：只认白名单格子。记录须种类对、办事花费照
 * 当时类别数重算对平、单号样子对且单号里的日子与记
 * 录日子对得上、日子不在往后。合格记录先全筛出来再
 * 排新旧截断，垃圾挤不掉真记录；重复单号优先留流水
 * 对得上的那笔。挨得比三十天还近的后到记录不留；单
 * 独塞的假日子不算数。只清洗已有状态，不给旧档添
 * 格。 */
function _i439Clean(st) {
  if (!st || typeof st !== 'object' || Array.isArray(st)) return null;
  var today = _i439Day();
  var P = _i439Params;
  var hits = _i439JournalVerified();
  var entries = [];
  var intOf = function (v, hi) {
    var n = _i439ReadNum(v, 0, hi);
    return n == null ? null : Math.round(n);
  };
  var snapOk = function (companies, trades, classes) {
    return companies != null && companies >= 1 &&
      trades != null && trades >= 1 &&
      classes != null && classes >= 1 && classes <= 7;
  };
  var pushEntry = function (o) {
    var cost = _i439Cost(o.kind, o.classesBefore);
    entries.push({
      id: 'investors439-' + o.seqNo, docNo: o.docNo, kind: o.kind,
      kindName: _i439KindNames[o.kind],
      companiesBefore: o.companiesBefore,
      tradesBefore: o.tradesBefore,
      classesBefore: o.classesBefore,
      baseYuan: cost.baseYuan, subYuan: cost.subYuan,
      totalYuan: cost.totalYuan,
      day: o.day, basis: String(o.basis || '').slice(0, 240),
      seqNo: o.seqNo, verified: false,
    });
  };
  (Array.isArray(st.entries) ? st.entries : []).forEach(function (o) {
    if (!_i439IsObj(o)) return;
    var kind = _i439KindId(o.kind);
    if (!kind) return;
    var companies = intOf(o.companiesBefore, 100000);
    var trades = intOf(o.tradesBefore, 1000000);
    var classes = intOf(o.classesBefore, 100);
    if (!snapOk(companies, trades, classes)) return;
    var day = Math.round(_i439Num(o.day, 0, 100000, 0));
    if (!(day >= 1) || day > today) return;
    var cost = _i439Cost(kind, classes);
    if (Math.round(_i439Num(o.baseYuan, 0, 1e12, 0)) !== cost.baseYuan ||
        Math.round(_i439Num(o.subYuan, 0, 1e12, 0)) !== cost.subYuan ||
        Math.round(_i439Num(o.totalYuan, 0, 1e12, 0)) !== cost.totalYuan) return;
    var docNo = String(o.docNo || '');
    var m = new RegExp('^' + _i439DocPrefix[kind] + '-(\\d{8})-(\\d{3,9})$')
      .exec(docNo);
    if (!m || m[1] !== _i439Ymd(day) || !(+m[2] >= 1)) return;
    pushEntry({ kind: kind, docNo: docNo, day: day, seqNo: +m[2],
      companiesBefore: companies, tradesBefore: trades,
      classesBefore: classes, basis: o.basis });
  });
  /* entries 丢失但流水凭证还在时，照凭证重建记录，冷
   * 却与单号不因存档丢格失效重扣。 */
  hits.forEach(function (h) {
    if (entries.some(function (e) { return e.docNo === h.docNo; })) return;
    if (h.refunded) return;
    if (!snapOk(h.companies, h.trades, h.classes)) return;
    if (!(h.day >= 1) || h.day > today) return;
    var docM = new RegExp('^' + _i439DocPrefix[h.kind] +
      '-(\\d{8})-(\\d{3,9})$').exec(h.docNo);
    if (!docM || docM[1] !== _i439Ymd(h.day) || !(+docM[2] >= 1)) return;
    if (_i439Cost(h.kind, h.classes).totalYuan !== h.amountYuan) return;
    pushEntry({ kind: h.kind, docNo: h.docNo, day: h.day, seqNo: +docM[2],
      companiesBefore: h.companies, tradesBefore: h.trades,
      classesBefore: h.classes, basis: '' });
  });
  var hitsByDoc = Object.create(null);
  hits.forEach(function (h) {
    if (!h.refunded) (hitsByDoc[h.docNo] || (hitsByDoc[h.docNo] = [])).push(h);
  });
  var claimOk = function (h, e) {
    return h.docNo === e.docNo && h.day === e.day &&
      h.amountYuan === e.totalYuan && h.kind === e.kind &&
      h.companies === e.companiesBefore &&
      h.trades === e.tradesBefore &&
      h.classes === e.classesBefore;
  };
  entries.forEach(function (e) {
    e._sortKey = JSON.stringify(e);
    e._full = (hitsByDoc[e.docNo] || []).some(function (h) {
      return claimOk(h, e);
    });
  });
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
  entries.forEach(function (e) { delete e._sortKey; delete e._full; });
  entries = entries.filter(function (e) {
    if (e.verified) return true;
    var st0 = _i439State();
    var mo = st0 && _i439IsObj(st0.money) ? st0.money : null;
    if (!mo || !Array.isArray(mo.journal)) return false;
    var dropped = +mo.journalDroppedDay;
    return isFinite(dropped) && dropped >= e.day;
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
      return Math.abs(k.day - e.day) < P.coolDays;
    });
    if (!clash) kept.push(e);
  });
  entries = kept.sort(function (a, b) {
    if (b.day !== a.day) return b.day - a.day;
    return b.seqNo - a.seqNo;
  });
  var seq = Math.round(_i439Num(st.seq, 0, 999999999, 0));
  hits.forEach(function (h) {
    var hs = +(String(h.docNo).match(/-(\d{3,9})$/) || [])[1];
    if (hs >= 1) seq = Math.max(seq, hs);
  });
  entries.forEach(function (e) { seq = Math.max(seq, e.seqNo); });
  return {
    v: 1, seq: seq,
    engagedDay: Math.min(today,
      Math.round(_i439Num(st.engagedDay, 0, 100000, 0))),
    entries: entries,
  };
}
function _i439Peek() {
  if (!_i439HasState()) return null;
  try { return _i439Clean(GAME.state.cross.investors439); }
  catch (e) { return null; }
}
function _i439Ensure() {
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return null;
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object' ||
      Array.isArray(GAME.state.cross)) {
    GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  if (!_i439HasState()) GAME.state.cross.investors439 = _i439Blank(_i439Day());
  var clean = _i439Peek();
  if (clean) GAME.state.cross.investors439 = clean;
  return clean;
}
function investors439Restore(saved) {
  if (arguments.length === 0) return _i439Peek();
  _i439Msg = ''; _i439Confirm = '';
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return null;
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object' ||
      Array.isArray(GAME.state.cross)) {
    GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  if (saved && typeof saved === 'object' && !Array.isArray(saved)) {
    GAME.state.cross.investors439 =
      _i439Clean(JSON.parse(JSON.stringify(saved)));
  } else {
    delete GAME.state.cross.investors439;
  }
  return _i439Peek();
}

/* ---------- 读现账（只读，不落键、不替别家的账落键） ---------- */
function _i439SeatMeta() {
  var map = Object.create(null);
  try {
    if (typeof orderBookSeats === 'function') {
      var list = orderBookSeats();
      if (Array.isArray(list)) {
        list.slice(0, 32).forEach(function (s) {
          if (!_i439IsObj(s) || s.id == null) return;
          map[String(s.id)] = {
            seatId: String(s.id),
            seatName: String(s.name || '').trim().slice(0, 24),
            fundYi: _i439ReadNum(s.fundYi, 0, 1000000),
            freq: _i439ReadNum(s.freq, 0, 1),
            stance: String(s.stance || '').trim().slice(0, 60),
          };
        });
      }
    }
  } catch (e) {}
  return map;
}
function _i439BlankSeat(id, meta) {
  return { seatId: id, seatName: meta ? meta.seatName : '',
    fundYi: meta ? meta.fundYi : null,
    freq: meta ? meta.freq : null,
    stance: meta ? meta.stance : '',
    activeCompanies: 0, buyOrders: 0, sellOrders: 0,
    buyOrderQty: 0, sellOrderQty: 0,
    buyTrades: 0, sellTrades: 0, buyQty: 0, sellQty: 0,
    buyC: 0, sellC: 0, _active: Object.create(null) };
}
/* 全场席位账：每家同业股今日各席位的挂单与彼此撮合的
 * 成交汇总。哪一头不在场就明说暂缺，不拿参考价编挂单
 * 成交。老板自己的挂单成交不在这本账里重复算。 */
function _i439Book(today) {
  var book = { known: false, companyCount: 0, companyTotal: 0,
    tradeCount: 0, amountC: 0, seats: Object.create(null),
    meta: _i439SeatMeta() };
  var companies = null;
  try {
    if (typeof sectorInvCompanies === 'function') {
      companies = sectorInvCompanies(today);
    }
  } catch (e) { companies = null; }
  if (!Array.isArray(companies) || !companies.length ||
      typeof orderBookSeatOrders !== 'function' ||
      typeof orderBookMatch !== 'function' ||
      !Object.keys(book.meta).length) {
    return book;
  }
  var seen = Object.create(null);
  var syms = [];
  companies.slice(0, 200).forEach(function (c) {
    if (!_i439IsObj(c) || c.sym == null || seen[String(c.sym)]) return;
    seen[String(c.sym)] = true;
    syms.push(String(c.sym));
  });
  if (!syms.length) return book;
  Object.keys(book.meta).forEach(function (id) {
    book.seats[id] = _i439BlankSeat(id, book.meta[id]);
  });
  /* 逐家读，读到的才算数：失败的家数不吞、不冒充全
   * 场都读到了，一家没读到整本账就不算已知。 */
  var okCount = 0;
  syms.forEach(function (sym) {
    var orders = null, matched = null;
    try {
      orders = orderBookSeatOrders(sym, today);
      matched = orderBookMatch(orders);
    } catch (e) { orders = null; matched = null; }
    if (!Array.isArray(orders) || !matched ||
        !Array.isArray(matched.trades)) return;
    okCount++;
    orders.slice(0, 64).forEach(function (o) {
      if (!_i439IsObj(o) || !book.seats[String(o.seatId)]) return;
      var s = book.seats[String(o.seatId)];
      var qty = Math.round(_i439Num(o.qty, 0, 100000000, 0));
      if (!(qty > 0)) return;
      if (!s._active[sym]) { s._active[sym] = true; s.activeCompanies++; }
      if (o.side === 'buy') { s.buyOrders++; s.buyOrderQty += qty; }
      else if (o.side === 'sell') { s.sellOrders++; s.sellOrderQty += qty; }
    });
    matched.trades.slice(0, 200).forEach(function (t) {
      if (!_i439IsObj(t)) return;
      var qty = Math.round(_i439Num(t.qty, 0, 100000000, 0));
      var amountC = Math.round(_i439Num(t.amountC, 0, 10000000000000, 0));
      if (!(qty > 0) || !(amountC > 0)) return;
      book.tradeCount++;
      book.amountC += amountC;
      var b = book.seats[String(t.buySeatId)];
      var s = book.seats[String(t.sellSeatId)];
      if (b) { b.buyTrades++; b.buyQty += qty; b.buyC += amountC; }
      if (s) { s.sellTrades++; s.sellQty += qty; s.sellC += amountC; }
    });
  });
  book.companyCount = okCount;
  book.companyTotal = syms.length;
  book.known = okCount > 0;
  return book;
}
function _i439FundBook(today) {
  var out = { institutions: Object.create(null), growthProduct: null };
  try {
    if (typeof fundInstitutions === 'function') {
      var list = fundInstitutions(today);
      if (Array.isArray(list)) {
        list.slice(0, 16).forEach(function (f) {
          if (!_i439IsObj(f) || f.id == null) return;
          out.institutions[String(f.id)] = {
            id: String(f.id),
            name: String(f.name || '').trim().slice(0, 24),
            scaleYi: _i439ReadNum(f.scaleYi, 0, 1000000),
            equityYi: _i439ReadNum(f.equityYi, 0, 1000000),
            flowTxtToday: String(f.flowTxtToday || '').trim().slice(0, 60),
            rebalanceTxt: String(f.rebalanceTxt || '').trim().slice(0, 80),
            sectorPref: String(f.sectorPref || '').trim().slice(0, 80),
            topNames: (Array.isArray(f.topHoldings) ? f.topHoldings : [])
              .slice(0, 3).map(function (h) {
                return _i439IsObj(h)
                  ? String(h.name || '').trim().slice(0, 30) : '';
              }).filter(Boolean),
          };
        });
      }
    }
  } catch (e) {}
  try {
    if (typeof fundView === 'function') {
      var v = fundView(today);
      var funds = v && Array.isArray(v.funds) ? v.funds : [];
      funds.forEach(function (f) {
        if (out.growthProduct || !_i439IsObj(f) || f.id !== 'fund-growth') return;
        out.growthProduct = {
          name: String(f.name || '').trim().slice(0, 40),
          nav: _i439ReadNum(f.nav, 0, 1000),
          navChangePct: _i439ReadNum(f.navChangePct, -100, 100),
          shares: _i439ReadNum(f.shares, 0, 100000000),
          valueYuan: _i439ReadNum(f.value, 0, 100000000000),
          sectorPref: String(f.sectorPref || '').trim().slice(0, 80),
          note: String(f.note || '').trim().slice(0, 80),
        };
      });
    }
  } catch (e) {}
  return out;
}
function _i439ClassRow(def, book, fund) {
  var seats = def.seats.map(function (id) {
    return book.seats[id] || null;
  }).filter(Boolean);
  var known = book.known && seats.length === def.seats.length &&
    def.seats.length > 0;
  var sum = function (field) {
    return seats.reduce(function (n, s) { return n + (s[field] || 0); }, 0);
  };
  var fundYi = known && seats.every(function (s) { return s.fundYi != null; })
    ? _i439Round1(sum('fundYi')) : null;
  var buyYuan = known ? Math.round(sum('buyC') / 100) : null;
  var sellYuan = known ? Math.round(sum('sellC') / 100) : null;
  var netYuan = known ? buyYuan - sellYuan : null;
  var buyOrders = known ? sum('buyOrders') : null;
  var sellOrders = known ? sum('sellOrders') : null;
  var active = known && (buyOrders + sellOrders) > 0;
  var tradeRows = known ? sum('buyTrades') + sum('sellTrades') : 0;
  var directionTxt = !known ? '方向暂缺'
    : !active ? '今天没出手'
    : netYuan > 0 ? '▲ 今日净买入 ' + _i439Money(netYuan)
    : netYuan < 0 ? '▼ 今日净卖出 ' + _i439Money(-netYuan)
    : tradeRows > 0 ? '● 今日买卖相抵'
    : '● 今日没成交';
  var rhythmParts = seats.filter(function (s) {
    return s.freq != null;
  }).map(function (s) {
    return s.seatName + '约' + Math.round(s.freq * 100) + '%的日子出手';
  });
  var fundRows = def.funds.map(function (id) {
    return fund.institutions[id] || null;
  }).filter(Boolean);
  fundRows.forEach(function (f) {
    if (f.rebalanceTxt) rhythmParts.push(f.name + f.rebalanceTxt);
  });
  var missing = [];
  if (!book.known) {
    missing.push(def.name + '的席位与成交账暂缺，今日买卖朝哪边先看不了，不编方向。');
  } else if (def.key === 'growth') {
    missing.push('成长基金没单列席位，这一类的资金、持仓与今日买卖暂缺，不拿一只产品冒充一类人。');
  } else if (def.key === 'index') {
    missing.push('指数基金现账整类没记，资金、持仓与今日买卖全暂缺，不编数。');
  }
  if (known && book.companyTotal > book.companyCount) {
    missing.push('同业股 ' + book.companyTotal + ' 家里只读到 ' +
      book.companyCount + ' 家的挂单与成交，剩下 ' +
      (book.companyTotal - book.companyCount) +
      ' 家暂缺，这一类的数只算读到的。');
  }
  if (known) {
    missing.push(def.name + '赚了亏了现账没记，收益暂缺，不编收益。');
    if (def.key === 'hedge') {
      missing.push('对冲基金的做空与杠杆敞口现账没记，暂缺。');
    }
    if (def.key === 'maker') {
      missing.push('做市商的价差收入与手里库存现账没记，暂缺。');
    }
    if (!fundRows.length) {
      missing.push(def.name + '逐股持仓现账没记，暂缺，只摆席位规模与今日买卖。');
    }
  }
  var fundTxt = fundRows.map(function (f) {
    return f.name + '规模 ' +
      (f.scaleYi == null ? '暂缺' : _i439Yi(f.scaleYi)) +
      (f.equityYi == null ? '' : '、投在股市里约 ' + _i439Yi(f.equityYi)) +
      (f.flowTxtToday ? '，' + f.flowTxtToday : '') +
      (f.sectorPref ? '；偏爱' + f.sectorPref : '') +
      (f.topNames.length ? '；重仓里排前头的是' + f.topNames.join('、') : '');
  }).join('。');
  var product = def.key === 'growth' ? fund.growthProduct : null;
  var productTxt = '';
  if (def.key === 'growth') {
    productTxt = product
      ? '账上能认购的成长产品只有' + product.name + '一只，净值 ' +
        (product.nav == null ? '暂缺' : product.nav.toFixed(4)) +
        (product.navChangePct == null ? ''
          : '、今日' + (product.navChangePct >= 0 ? '涨' : '跌') +
            Math.abs(product.navChangePct) + '%') +
        (product.sectorPref ? '，偏爱' + product.sectorPref : '') +
        '；你眼下持有 ' +
        (product.shares == null ? '暂缺' : product.shares.toLocaleString('zh-CN')) +
        ' 份。这是一只产品的账，不是成长基金这一类人的买卖账。'
      : '可认购的成长产品账也暂缺，这一类先整类看不了。';
    if (!product) missing.push('成长精选产品的净值账暂缺。');
  }
  var scopeTxt = book.companyTotal > book.companyCount
    ? '读到的 ' + book.companyCount + ' 家同业股里'
    : '全场 ' + book.companyCount + ' 家同业股里';
  var todayTxt = !known
    ? '今日挂单与成交暂缺。'
    : !active
      ? '今日' + scopeTxt + '，这一类没挂单、没成交。'
      : '今日在' + scopeTxt + '挂买单 ' + buyOrders +
        ' 笔、挂卖单 ' + sellOrders + ' 笔，成交买入 ' + sum('buyTrades') +
        ' 笔 ' + _i439Money(buyYuan) + '、卖出 ' + sum('sellTrades') +
        ' 笔 ' + _i439Money(sellYuan) + '，' +
        (netYuan > 0 ? '净买入 ' + _i439Money(netYuan)
          : netYuan < 0 ? '净卖出 ' + _i439Money(-netYuan)
          : tradeRows > 0 ? '买卖相抵' : '没成交') + '。';
  return {
    key: def.key, name: def.name, watch: def.watch, note: def.note,
    known: known,
    seatNames: seats.map(function (s) { return s.seatName; }),
    fundYi: fundYi,
    buyOrders: buyOrders, sellOrders: sellOrders,
    buyTrades: known ? sum('buyTrades') : null,
    sellTrades: known ? sum('sellTrades') : null,
    buyYuan: buyYuan, sellYuan: sellYuan, netYuan: netYuan,
    directionTxt: directionTxt,
    rhythmTxt: rhythmParts.length
      ? '出手勤不勤：' + rhythmParts.join('；') + '。'
      : '出手勤不勤暂缺。',
    todayTxt: todayTxt, fundTxt: fundTxt,
    product: product, productTxt: productTxt,
    missing: missing,
    text: def.name + '看' + def.watch + '。' + def.note + todayTxt +
      (fundYi == null ? '' : '席位规模合计约 ' + _i439Yi(fundYi) + '。') +
      (fundTxt ? fundTxt + '。' : '') + productTxt,
  };
}
/* 同业股读到几家照实说：全读到才称全场，部分失败
 * 明说总共几家里读到几家。 */
function _i439ScopeTxt(group) {
  return group.companyTotal > group.companyCount
    ? '同业股 ' + group.companyTotal + ' 家里读到 ' +
      group.companyCount + ' 家'
    : '全场 ' + group.companyCount + ' 家同业股';
}
function _i439Step(kind, today, cash, group, bookKnown, st) {
  var cost = _i439Cost(kind, group.classesKnown);
  var last = st && st.entries.length ? st.entries[0] : null;
  var nextDay = last ? last.day + _i439Params.coolDays : 0;
  var why = '';
  if (!bookKnown) {
    why = '席位与成交的账暂缺，七类人眼下怎么买卖先看不清，不花这笔钱';
  } else if (!group.tradeCount) {
    why = '今日全场还没成交，七类人朝哪边使劲先看不清，等有成交再办';
  } else if (cash == null) {
    why = '公司现金的账还没对上，够不够付先看不了';
  } else if (cash < cost.totalYuan) {
    why = '公司现金眼下 ' + _i439Money(cash) + '，不够付这一回的 ' +
      _i439Money(cost.totalYuan);
  } else if (today < nextDay) {
    why = '上回' + _i439Date(last.day) + '刚办过' + last.kindName +
      '（单号 ' + last.docNo + '），' + _i439Date(nextDay) +
      '之后再办下一回';
  }
  return { kind: kind, kindName: _i439KindNames[kind],
    can: !why, why: why || ('今日' + _i439ScopeTxt(group) +
      '、成交 ' + group.tradeCount + ' 笔、' +
      group.classesKnown + ' 类有席位账，照这个样子办'),
    baseYuan: cost.baseYuan, subYuan: cost.subYuan,
    totalYuan: cost.totalYuan, nextDay: nextDay || null,
    nextTxt: nextDay ? _i439Date(nextDay) : '' };
}
function _i439EntryView(e, group, today) {
  var due = today >= e.day + _i439Params.coolDays;
  var text = _i439Date(e.day) + '办了' + e.kindName + '（单号 ' +
    e.docNo + '），花了 ' + _i439Money(e.totalYuan) + '；当时读到 ' +
    e.companiesBefore + ' 家同业股、成交 ' + e.tradesBefore + ' 笔、' +
    e.classesBefore + ' 类有席位账。眼下' + _i439ScopeTxt(group) +
    '、成交 ' + group.tradeCount + ' 笔、' + group.classesKnown +
    ' 类有席位账。' + (due
      ? '两头只摆对照，成交多了少了有行情冷暖、消息面这些缘故，不都算到这一笔头上。'
      : _i439Date(e.day + _i439Params.coolDays) + '回看当时与眼下对照。');
  return { docNo: e.docNo, kind: e.kind, kindName: e.kindName,
    day: e.day, dateTxt: _i439Date(e.day), totalYuan: e.totalYuan,
    companiesBefore: e.companiesBefore,
    tradesBefore: e.tradesBefore,
    classesBefore: e.classesBefore, due: due, text: text };
}
function _i439Review(st, group, today) {
  var history = st ? st.entries.map(function (e) {
    return _i439EntryView(e, group, today);
  }) : [];
  var bucket = function (fromDay, toDay) {
    var rows = history.filter(function (e) {
      return e.day > fromDay && e.day <= toDay;
    });
    return { count: rows.length,
      totalYuan: rows.reduce(function (n, e) { return n + e.totalYuan; }, 0) };
  };
  var recent = bucket(today - _i439Params.windowDays, today);
  var earlier = bucket(today - _i439Params.windowDays * 2,
    today - _i439Params.windowDays);
  var text = history.length
    ? '近一个月亲手办过 ' + recent.count + ' 回、花了 ' +
      _i439Money(recent.totalYuan) + '；再往前一个月办过 ' +
      earlier.count + ' 回、花了 ' + _i439Money(earlier.totalYuan) +
      '。回看只摆当时与眼下对照，不都算到哪一笔头上。'
    : '还没亲手办过机构路演或整理投资者关系材料；想让机构多了解自家，就亲手办一回，一个月后回看。';
  return { history: history, recent: recent, earlier: earlier, text: text };
}
function investors439View() {
  var today = _i439Day();
  var cash = _i439Cash();
  var st = _i439Peek();
  var book = _i439Book(today);
  var fund = _i439FundBook(today);
  var classes = _i439Classes.map(function (def) {
    return _i439ClassRow(def, book, fund);
  });
  var amountYuan = Math.round(book.amountC / 100);
  var group = {
    companyCount: book.companyCount,
    companyTotal: book.companyTotal,
    tradeCount: book.tradeCount,
    amountYuan: amountYuan,
    buyYuan: amountYuan, sellYuan: amountYuan,
    classesKnown: classes.filter(function (c) { return c.known; }).length,
  };
  var foreignSeat = book.seats.foreign || null;
  var foreign = foreignSeat ? {
    seatName: foreignSeat.seatName || '外资',
    fundYi: foreignSeat.fundYi,
    buyYuan: Math.round(foreignSeat.buyC / 100),
    sellYuan: Math.round(foreignSeat.sellC / 100),
    netYuan: Math.round(foreignSeat.buyC / 100) -
      Math.round(foreignSeat.sellC / 100),
    text: '',
  } : null;
  if (foreign) {
    foreign.text = '外资席位不在这七类里，单列一行：今日成交买入 ' +
      _i439Money(foreign.buyYuan) + '、卖出 ' +
      _i439Money(foreign.sellYuan) + '，' +
      (foreign.netYuan > 0 ? '净买入 ' + _i439Money(foreign.netYuan)
        : foreign.netYuan < 0 ? '净卖出 ' + _i439Money(-foreign.netYuan)
        : (foreignSeat.buyTrades + foreignSeat.sellTrades) > 0
          ? '买卖相抵' : '没成交') + '，看城里大气候出手。';
  }
  var missing = [];
  if (!book.known) {
    missing.push('同业名单、席位挂单与成交记录暂缺，七类人眼下怎么买卖先看不了，不编方向。');
  } else if (book.companyTotal > book.companyCount) {
    missing.push('同业股 ' + book.companyTotal + ' 家里只读到 ' +
      book.companyCount + ' 家的挂单与成交，剩下 ' +
      (book.companyTotal - book.companyCount) +
      ' 家暂缺，下面的数只算读到的，不冒充全场。');
  }
  if (book.known && !book.tradeCount) {
    missing.push('今日全场还没成交，各类方向先摆不出来，明说暂缺。');
  }
  missing.push('成长基金没单列席位、指数基金整类没记，这两类暂缺明说，不编资金持仓。');
  if (cash == null) {
    missing.push('公司现金的账还没对上，干预要花多少、够不够付先看不了。');
  }
  var review = _i439Review(st, group, today);
  var text = !book.known
    ? '席位与成交的账还没对上，七类投资者眼下怎么买卖先看不了，不编方向、不编资金。'
    : (group.companyTotal > group.companyCount
        ? '今日同业股 ' + group.companyTotal + ' 家里读到 ' +
          group.companyCount + ' 家的挂单与成交，席位彼此成交 '
        : '今日全场 ' + group.companyCount + ' 家同业股，席位彼此成交 ') +
      group.tradeCount + ' 笔、成交额 ' + _i439Money(group.amountYuan) +
      '；七类里 ' + group.classesKnown +
      ' 类有席位账可看，成长基金与指数基金暂缺明说。' +
      '各类买卖方向与出手勤不勤照今日挂单成交摆，不把股价涨跌算到哪一类头上。' +
      (cash == null ? '' : '公司现金眼下 ' + _i439Money(cash) + '。');
  return {
    known: book.known, day: today, dateTxt: _i439Date(today),
    cashYuan: cash, group: group, classes: classes,
    foreign: foreign,
    steps: { roadshow: _i439Step('roadshow', today, cash, group, book.known, st),
      materials: _i439Step('materials', today, cash, group, book.known, st) },
    history: review.history, review: review,
    missing: missing, text: text,
  };
}
function _i439Gate(fee, opts, what) {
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
      _i439Money(fee) + '，没确认之前一分钱不动。',
  };
}
function _i439GateRollback(opts) {
  try {
    if (typeof governanceMajorGateRollback === 'function') {
      governanceMajorGateRollback(opts);
    }
  } catch (e) {}
}
function _i439GateCommit(opts) {
  try {
    if (typeof governanceMajorGateCommit === 'function') {
      governanceMajorGateCommit(opts);
    }
  } catch (e) {}
}
/* 公司现金一处出钱：机构路演与整理投资者关系材料的办
 * 事费只从这里走，misc 科目、挂本卡编号。付不出去整
 * 笔不动。 */
function _i439PayCompany(total, why) {
  try {
    return !!(typeof GAME !== 'undefined' && GAME.mut && GAME.mut.money &&
      typeof GAME.mut.money.spend === 'function' &&
      GAME.mut.money.spend(total, why,
        { acct: 'misc', bizRef: { type: 'investors439', id: 'hq' },
          memo: why }));
  } catch (e) { return false; }
}
function _i439RefundCompany(total, docNo) {
  try {
    var why = '办事费退回（单号 ' + docNo + '）';
    return !!(typeof GAME !== 'undefined' && GAME.mut && GAME.mut.money &&
      typeof GAME.mut.money.earn === 'function' &&
      GAME.mut.money.earn(total, why,
        { acct: 'misc', bizRef: { type: 'investors439', id: 'hq' },
          memo: why }));
  } catch (e) { return false; }
}
function _i439RecordAlive(docNo) {
  var st = _i439Peek();
  return !!(st && Array.isArray(st.entries) &&
    st.entries.some(function (e) { return e.docNo === docNo; }));
}

/* ---------- 亲手干预：机构路演 / 整理投资者关系材料（两步确认） ---------- */
function investors439Help(kindName, confirmed, opts) {
  opts = (opts && typeof opts === 'object' && !Array.isArray(opts)) ? opts : {};
  var kind = _i439KindId(kindName);
  if (!kind) {
    return _i439Reject('kind',
      '没认出办哪一件，先选请券商做一回机构路演还是整理一回投资者关系材料再办，钱一分没动。');
  }
  var today = _i439Day();
  var view = investors439View();
  var step = view.steps[kind];
  if (!step.can) {
    return _i439Reject('help',
      '这一回先办不了：' + step.why + '，钱一分没动。',
      { kind: kind, totalYuan: step.totalYuan });
  }
  var g = view.group;
  var confirmKey = kind + ':' + step.totalYuan + ':' + today + ':' +
    g.companyCount + ':' + g.tradeCount + ':' + g.classesKnown + ':' +
    g.amountYuan + ':' + view.cashYuan;
  var askedKey = _i439Confirm;
  var yesKey = typeof confirmed === 'string' ? confirmed
    : confirmed === true ? askedKey : '';
  if (!yesKey || !askedKey) {
    _i439Confirm = confirmKey;
    return _i439Reject('confirm',
      '真要' + step.kindName + '吗？今日' + _i439ScopeTxt(g) +
      '、成交 ' + g.tradeCount + ' 笔、成交额 ' +
      _i439Money(g.amountYuan) + '，七类里 ' + g.classesKnown +
      ' 类有席位账。' + (kind === 'roadshow'
        ? '请券商把机构请到一起，讲自家门店与现金流的样子，办事底钱 '
        : '把门店、现金流与近况整理成一份材料，机构问起来有据可查，办事底钱 ') +
      _i439Money(step.baseYuan) + '、跑动花费 ' +
      _i439Money(step.subYuan) + '，一共 ' +
      _i439Money(step.totalYuan) +
      '，钱从公司现金出。这一笔只记你亲手办过这件事和当时全场成交的样子，' +
      '不进证券账户、不算买股成交、不改席位挂单，同一笔钱不算两遍。' +
      '一个月后回看当时与眼下对照。想好了再确认，什么都还没变。',
      { needConfirm: true, kind: kind,
        confirmed: confirmKey, confirmKey: confirmKey,
        companyCount: g.companyCount, tradeCount: g.tradeCount,
        classesKnown: g.classesKnown,
        totalYuan: step.totalYuan });
  }
  if (yesKey !== askedKey || yesKey !== confirmKey) {
    var askedYuan = +String(askedKey).split(':')[1];
    _i439Confirm = confirmKey;
    return _i439Reject('confirm',
      '这一回和刚才问你时对不上了：刚才一共 ' +
      _i439Money(isFinite(askedYuan) ? askedYuan : 0) + '，眼下一共 ' +
      _i439Money(step.totalYuan) +
      '，日子或全场成交的样子也可能变了，钱一分没动。照眼下再确认一遍，确认了才办。',
      { needConfirm: true, kind: kind,
        confirmed: confirmKey, confirmKey: confirmKey,
        askedYuan: isFinite(askedYuan) ? askedYuan : null,
        totalYuan: step.totalYuan });
  }
  var gateOpts = {
    confirm: true, founderConfirmed: opts.founderConfirmed === true,
  };
  var gate = _i439Gate(step.totalYuan, gateOpts, '这一回干预');
  if (gate) { _i439Msg = gate.msg; return gate; }
  var hadKey = _i439HasState();
  var st = _i439Ensure();
  var undoKey = function () {
    if (!hadKey) {
      try { delete GAME.state.cross.investors439; } catch (e) {}
    }
  };
  if (!st) {
    _i439GateRollback(gateOpts);
    return _i439Reject('state', '眼下记不下这一笔，过会儿再试，钱一分没动。');
  }
  var fresh = investors439View();
  var freshStep = fresh.steps[kind];
  if (!freshStep.can || freshStep.totalYuan !== step.totalYuan ||
      fresh.group.companyCount !== g.companyCount ||
      fresh.group.tradeCount !== g.tradeCount ||
      fresh.group.classesKnown !== g.classesKnown ||
      fresh.group.amountYuan !== g.amountYuan ||
      fresh.cashYuan !== view.cashYuan) {
    undoKey();
    _i439GateRollback(gateOpts);
    return _i439Reject('help',
      '眼下的全场成交和刚才对不上，先不办，钱一分没动。', { kind: kind });
  }
  st = _i439Ensure() || st;
  var seq = _i439NextSeq(st);
  var docNo = _i439DocPrefix[kind] + '-' + _i439Ymd(today) + '-' +
    String(seq).padStart(3, '0');
  var basis = _i439ScopeTxt(g) + '、成交 ' +
    g.tradeCount + ' 笔、成交额 ' + _i439Money(g.amountYuan) + '、' +
    g.classesKnown + ' 类有席位账；亲手办' + step.kindName +
    '，底钱 ' + _i439Money(step.baseYuan) + '、跑动花费 ' +
    _i439Money(step.subYuan) +
    '，钱从公司现金出，不进证券账户、不算买股成交。';
  var why = step.kindName + ' 公司' + g.companyCount +
    '家 成交' + g.tradeCount + '笔 类别' + g.classesKnown +
    '类（单号 ' + docNo + '）';
  if (!_i439PayCompany(step.totalYuan, why)) {
    undoKey();
    _i439GateRollback(gateOpts);
    return _i439Reject('settle',
      '这一回的钱没能付出去，干预没办成，钱一分没动，稍后再试。',
      { kind: kind });
  }
  st.seq = Math.max(Math.min(st.seq || 0, 999999999), seq);
  st.entries.unshift({
    id: 'investors439-' + seq, docNo: docNo, kind: kind,
    kindName: step.kindName,
    companiesBefore: g.companyCount,
    tradesBefore: g.tradeCount,
    classesBefore: g.classesKnown,
    baseYuan: step.baseYuan, subYuan: step.subYuan,
    totalYuan: step.totalYuan,
    day: today, basis: basis, seqNo: seq, verified: true,
  });
  var cleaned = _i439Peek();
  if (cleaned) GAME.state.cross.investors439 = cleaned;
  if (!_i439RecordAlive(docNo)) {
    var refunded = _i439RefundCompany(step.totalYuan, docNo);
    _i439GateRollback(gateOpts);
    undoKey();
    _i439Confirm = '';
    return _i439Reject('settle',
      refunded
        ? '这一回的账没能记稳，办事费已退回公司现金，先不办，稍后再试。'
        : '这一回的账没能记稳，办事费退回也失败了，先别重复办，核对公司现金流水（单号 ' + docNo + '）再说。',
      { kind: kind });
  }
  _i439GateCommit(gateOpts);
  _i439Confirm = '';
  _i439Msg = '✓ ' + _i439Date(today) + '，办了' + step.kindName +
    '（单号 ' + docNo + '），花了 ' + _i439Money(step.totalYuan) +
    '（底钱 ' + _i439Money(step.baseYuan) + '、跑动花费 ' +
    _i439Money(step.subYuan) + '）；当时全场成交 ' + g.tradeCount +
    ' 笔、' + g.classesKnown + ' 类有席位账，' +
    _i439Date(today + _i439Params.coolDays) +
    '回看当时与眼下对照。两件合算隔三十天再办下一回。';
  return {
    ok: true, docNo: docNo, kind: kind, kindName: step.kindName,
    companiesBefore: g.companyCount,
    tradesBefore: g.tradeCount,
    classesBefore: g.classesKnown,
    baseYuan: step.baseYuan, subYuan: step.subYuan,
    totalYuan: step.totalYuan,
    dateTxt: _i439Date(today), basis: basis, msg: _i439Msg,
  };
}
function investors439Act(act, arg, confirmed) {
  var kind = _i439KindId(act);
  if (kind) {
    return investors439Help(kind,
      confirmed === true || typeof confirmed === 'string'
        ? confirmed : false,
      { founderConfirmed: !!(arg && typeof arg === 'object' &&
          arg.founderConfirmed === true) });
  }
  return { ok: false, reason: 'act', msg: '这件事先不做，七类人慢慢看。' };
}

/* ---------- 卡片：七类投资者（只看不落键） ---------- */
function _i439BtnStyle(disabled, active) {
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
function _i439HeadStyle() {
  return 'margin-top:10px;font-weight:700;color:#E8C87E;overflow-wrap:anywhere';
}
function _i439SubStyle() {
  return 'opacity:.82;font-size:12px;color:#D8E2DC;overflow-wrap:anywhere';
}
function _i439RowHtml(label, amountTxt, note) {
  return '<div style="box-sizing:border-box;display:flex;flex-wrap:wrap;' +
    'justify-content:space-between;gap:4px 12px;min-width:0;' +
    'padding:4px 0;border-top:1px solid rgba(216,178,106,.28)">' +
    '<span style="flex:1 1 160px;min-width:0;overflow-wrap:anywhere">' +
    _i439Esc(label) +
    (note ? ' <span style="' + _i439SubStyle() + '">' +
      _i439Esc(note) + '</span>' : '') +
    '</span><span style="flex:0 1 auto;min-width:0;text-align:right;' +
    'font-weight:700;overflow-wrap:anywhere;color:#E8C87E">' +
    _i439Esc(amountTxt) + '</span></div>';
}
function investors439CardHTML() {
  var view = investors439View();
  var html = '<div class="investors439-card" style="' +
    'box-sizing:border-box;min-width:0;overflow-wrap:anywhere;' +
    'background:linear-gradient(165deg,rgba(20,36,44,.92),' +
    'rgba(24,42,50,.88) 58%,rgba(18,32,40,.92));' +
    'backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);' +
    'border:1px solid rgba(216,178,106,.45);' +
    'border-left:4px solid #C99A3C;border-radius:16px;' +
    'padding:12px;color:#F3EAD8">';
  html += '<div style="font-weight:700;font-size:15px">七类投资者</div>';
  html += '<div style="' + _i439SubStyle() + '">' +
    '盘口上坐着的都是什么人，各自看什么、今日朝哪边买卖；账上没记的明说暂缺。' +
    '</div>';
  if (_i439Msg) {
    html += '<div role="status" style="margin:6px 0;overflow-wrap:anywhere">' +
      _i439Esc(_i439Msg) + '</div>';
  }
  html += '<div style="margin:6px 0;overflow-wrap:anywhere">' +
    _i439Esc(view.text) + '</div>';
  html += '<div style="' + _i439HeadStyle() + '">▲ 七类人逐类看</div>';
  view.classes.forEach(function (c) {
    var mark = c.known ? '● ' : '? ';
    html += '<div style="box-sizing:border-box;min-width:0;padding:5px 0;' +
      'border-top:1px solid rgba(216,178,106,.28)">';
    html += _i439RowHtml(mark + c.name, c.directionTxt,
      ['看' + c.watch,
        c.seatNames.length ? '席位：' + c.seatNames.join('、') : '',
        c.fundYi == null ? '' : '席位规模合计约 ' + _i439Yi(c.fundYi),
      ].filter(Boolean).join('，'));
    html += '<div style="' + _i439SubStyle() + ';padding:2px 0">' +
      _i439Esc(c.note + c.todayTxt + c.rhythmTxt) + '</div>';
    if (c.fundTxt) {
      html += '<div style="' + _i439SubStyle() + ';padding:2px 0">' +
        _i439Esc(c.fundTxt + '。') + '</div>';
    }
    if (c.productTxt) {
      html += '<div style="' + _i439SubStyle() + ';padding:2px 0">' +
        _i439Esc(c.productTxt) + '</div>';
    }
    c.missing.forEach(function (m) {
      html += '<div style="' + _i439SubStyle() + ';padding:2px 0">' +
        _i439Esc(m) + '</div>';
    });
    html += '</div>';
  });
  if (view.foreign) {
    html += '<div style="' + _i439SubStyle() + ';padding:2px 0">' +
      _i439Esc(view.foreign.text) + '</div>';
  }
  view.missing.forEach(function (m) {
    html += '<div style="' + _i439SubStyle() + ';padding:2px 0">' +
      _i439Esc(m) + '</div>';
  });
  html += '<div style="' + _i439HeadStyle() + '">¥ 亲手办一回</div>';
  html += '<div style="margin:4px 0;overflow-wrap:anywhere">' +
    '钱从公司现金出；这一笔只记办的事与当时全场成交的样子，不进证券账户，一个月后回看对照。' +
    '</div>';
  _i439Kinds.forEach(function (kind) {
    var step = view.steps[kind];
    var confirming = _i439Confirm.indexOf(kind + ':') === 0;
    html += '<div style="display:flex;flex-wrap:wrap;min-width:0">';
    if (confirming) {
      html += '<span style="flex:1 1 220px;min-width:0;margin:4px 0;' +
        'overflow-wrap:anywhere">真要' + step.kindName + '吗？一共 ' +
        _i439Money(step.totalYuan) + '，钱从公司现金出。</span>';
      html += '<button type="button" data-i439-act="yes|' + kind +
        '" style="' + _i439BtnStyle(false, true) + '">¥ 就这样办</button>';
      html += '<button type="button" data-i439-act="no" style="' +
        _i439BtnStyle(false, false) + '">✦ 再想想</button>';
    } else {
      html += '<button type="button" data-i439-act="ask|' + kind + '"' +
        (step.can ? '' : ' disabled') + ' style="' +
        _i439BtnStyle(!step.can, false) + '">¥ ' + step.kindName +
        ' · ' + _i439Money(step.totalYuan) + '</button>';
    }
    html += '</div>';
    html += '<div style="' + _i439SubStyle() + ';padding:2px 0">' +
      step.kindName + '，底钱 ' + _i439Money(step.baseYuan) +
      '、跑动花费 ' + _i439Money(step.subYuan) + '；' +
      _i439Esc(step.why) + '。</div>';
  });
  html += '<div style="' + _i439HeadStyle() + '">☰ 一个月回看</div>';
  html += '<div style="margin:4px 0;overflow-wrap:anywhere">' +
    _i439Esc(view.review.text) + '</div>';
  if (view.history.length > 6) {
    html += '<div style="' + _i439SubStyle() + ';padding:2px 0">' +
      '一共办过 ' + view.history.length + ' 回，先摆最近 6 回，还有 ' +
      (view.history.length - 6) + ' 回更早的没摆出来。</div>';
  }
  view.history.slice(0, 6).forEach(function (e) {
    html += '<div style="' + _i439SubStyle() + ';padding:2px 0">' +
      _i439Esc(e.text) + '</div>';
  });
  html += '</div>';
  return html;
}
function investors439Bind(root, rerender) {
  if (!root || !root.querySelectorAll) return;
  var done = function (m) {
    _i439Msg = m || '';
    if (typeof rerender === 'function') rerender();
    else if (root) { root.innerHTML = investors439CardHTML(); investors439Bind(root); }
  };
  root.querySelectorAll('[data-i439-act]').forEach(function (b) {
    if (b._i439Bound) return; /* 同一按钮绑两次会点一次办两遍 */
    b._i439Bound = true;
    b.addEventListener('click', function () {
      var act = String(b.getAttribute('data-i439-act') || '');
      var parts = act.split('|');
      var r = null;
      if (parts[0] === 'ask') {
        r = investors439Help(parts[1]);
        if (!r || !r.needConfirm) _i439Confirm = '';
      } else if (parts[0] === 'yes') {
        r = investors439Help(parts[1], _i439Confirm,
          { founderConfirmed: true });
        if (!r || !r.needConfirm) _i439Confirm = '';
      } else if (act === 'no') {
        _i439Confirm = '';
        done('先不办，钱还留在公司现金里，七类人的账照原样记着。');
        return;
      }
      done(r && r.msg);
    });
  });
}
function investors439Mount(el, rerender) {
  if (!el || typeof document === 'undefined' || !document.createElement) return false;
  var card = document.createElement('div');
  card.className = 'miniCard glass';
  card.style.marginBottom = '12px';
  card.innerHTML = '<h4>七类投资者</h4><div id="investors439CardBox"></div>';
  el.appendChild(card);
  var box = card.querySelector ? card.querySelector('#investors439CardBox') : null;
  if (!box) return false;
  var draw = function () {
    box.innerHTML = investors439CardHTML();
    investors439Bind(box, typeof rerender === 'function' ? rerender : draw);
  };
  draw();
  return true;
}
/* ================= 七类投资者结束 v4.39 ================= */
