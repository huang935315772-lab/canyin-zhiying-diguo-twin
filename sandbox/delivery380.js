/* ================= 外卖抽佣怎么传到账上（sandbox/delivery380.js）v3.80 =================
 * 跨系统完整链一步：选一家店，把外卖这条钱路从头摆到
 * 账上——近三十天外卖营收占这家店几成，平台每单抽走
 * 多少（技术服务费、履约费、调度费、商家担的满减分开
 * 列），每单到手多少、和堂食每位到店客人花的钱对照，
 * 净应收、还没到账的待结款、自家配送台账毛利、本月利
 * 润各是多少，平台、骑手、店长、总部各站在哪一环，
 * 靠平台流量与自营省抽佣两头机会成本摆清。老板亲手二
 * 选一：备齐材料谈抽佣，或给这家店做自营配送试点，钱
 * 真从公司现金出、留单号凭证；一个月后回看对照。
 *   ① 链条只读现账：平台单、合同费率、线上店、待结批
 *      次、谈判桌、自家点单入口都只窥平台那本账原格，
 *      绝不调会补种子的入口；外卖占比读挂店号的营收
 *      流水（外卖营收对门店营收加外卖营收）；堂食对
 *      照读到店客流账；自家配送读配送台账已签收的单
 *      （顾客配送费、第三方费用、补贴、赔偿、毛利）；
 *      本月利润守卫读成本那张卡。哪一环读不到就明说
 *      暂缺，不拿寻常数、估算数冒充，也不替别家的账
 *      落键。包装费现账还没单列（与成本卡同一样），每
 *      单包装明说暂缺、没算进到手数，不按比例估。平
 *      台单与自家台账分开摆、不相加：自家骑手送的平
 *      台单两边都可能记着，相加会把同一单算两遍。
 *   ② 每单到手只做账面拆解：顾客付的、商家应收、平台
 *      抽走的四截、净应收，近三十天逐单加总再除单
 *      数；实际抽走比例照技术服务费加履约费加调度费
 *      加商家满减除订单总价算，话说在明处。只对照不
 *      归因：抽走得多不等于生意就亏，平台带来的客也
 *      在里面，天气、活动、同行都在里面。
 *   ③ 亲手干预两件，选一件办：谈抽佣准备（把近三十天
 *      单量、费率、履约材料备齐，请懂行的人陪着去
 *      谈），或自营配送试点（给这家店周边自家点单入
 *      口备试点物料与骑手排班补贴）。先问一句、确认
 *      了才真办。钱只从公司现金一处出（misc 科目、挂
 *      这家店店号），单号凭证留一笔。这一笔只记干预
 *      本身与办时读数：当时单量、抽走多少、到手多
 *      少、占比几成，往后回看与眼下对照。不改真实费
 *      率：真谈抽佣仍走平台谈判桌那条路；不开通自家
 *      入口、不切单、不改履约方式，真开通仍走配送那
 *      处；不添单、不记营收、不改评分，同一份好处不
 *      在两处算；没被选中的店一分一毫不动。
 *   ④ 防重复花钱：同一家店隔三十天再办下一回（两件合
 *      算冷却）。已经在和平台谈抽成，就不再另备谈抽
 *      佣，同一场谈判不办两遍；自家入口已经开着，就
 *      不再办自营试点。近三十天平台单太少、没有生效
 *      合同、店没营业、现金不够，整笔不动并明说为什
 *      么。大额另过既有重大事项核对，没确认之前一分
 *      钱不动。
 *   ⑤ 一个月回看只读现账：每笔记录办时各环读数对眼下
 *      同一家店各环读数，满没满一个月、哪天回看摆
 *      明；近一个月与再往前一个月办过几回、共花多少
 *      对照。只看变化、不把变化都算到这一笔头上。不
 *      另记一份账。
 * 状态挂 GAME.state.cross.delivery380（随全量克隆进存
 * 档，格式仍为 1），懒种子：只看卡、看链条、选店都
 * 不落键，第一次真确认干预才落键；旧档没有这一格照
 * 常打开，开局零变化。读档清洗只认白名单字段：记录须
 * 种类对、店号样子对、底钱与陪谈试点钱照规矩重算对
 * 平、实际抽走比例与每单到手照单量金额重算对平、单
 * 号样子对且单号里的日子与记录日子对得上、日子不在
 * 往后，重复单号只留一笔；先按日子新旧排好再留最近
 * 六十笔，公司流水里对得上凭证的先留，假记录挤不掉
 * 真记录；同一家店挨得比三十天还近的后到记录不留；
 * 每店上回日子与次数一律由留下的记录现算，单独塞进
 * 来的假日子不算数、堵不了真干预。文案只写游戏世界
 * 里的事，日期一律年月日，按钮不小于 44px、带字带
 * 形，深玻璃面板浮在城市之上；行与按钮都能折行、不
 * 写死不换行，窄处也不重叠不裁切。
 * 集成（集成组）：
 *   - 拼版清单加本文件一块，并同步 twin 仓库 sandbox/
 *     镜像再拼版；排在 platform/platforms.js、delivery
 *     .js、cost354.js 之后（平台账、配送台账、本月利
 *     润都守卫读取，未拼入也不报错：读不到明说暂
 *     缺）。区块头尾标记见文件首尾两行；加块时同步把
 *     前一区块的 end 改成本文件区块头，本文件区块
 *     end 写后一区块头；
 *   - 挂载：总部总览 hq.js 里加独立容器 delivery380Box，
 *     再 delivery380Mount(容器) 一行（第二个参数可给
 *     整页重画回调，不给则卡内自重画）；或
 *     delivery380CardHTML() 摆卡 + delivery380Bind(root,
 *     rerender) 绑按钮；
 *   - 读档后调 delivery380Restore(存档里的
 *     cross.delivery380，旧档传 undefined 清残留），与
 *     cannibal379Restore 同处调用，save.js 照同法加一
 *     行 delivery380（函数不在场时走 _saveForceSubkey
 *     兜底）。只读看现状调 delivery380View()（可传店
 *     号选一家店）。动作入口：delivery380Help(店号,
 *     'negotiate'|'selfpilot') 先问一句、delivery380Help
 *     (店号, 种类, true) 确认真办，或统一走
 *     delivery380Act('negotiate'|'selfpilot', 店号,
 *     confirmed)。
 * 函数名查重：delivery380 / _del380 前缀在 sandbox 内
 * 无重名（2026-12-17 grep 核过，node_modules 除外）。 */
var _del380Params = {
  windowDays: 30,         /* 近这么多天平台单与流水摆进来对照 */
  coolDays: 30,           /* 同一家店隔这么久再办下一回 */
  reviewDays: 30,         /* 一个月回看：近一个月对再往前一个月 */
  entryCap: 60,           /* 干预记录留最近这么多笔 */
  minOrders: 10,          /* 近三十天平台单少于这么多不值得专门花钱 */
  negotiate: { baseYuan: 2000, subYuan: 2000 },
  selfpilot: { baseYuan: 2500, subYuan: 2500 },
  topRows: 8,             /* 卡上摆抽走最多的这么多家店 */
};
var _del380Kinds = ['negotiate', 'selfpilot'];
var _del380KindNames = {
  negotiate: '谈抽佣准备',
  selfpilot: '自营配送试点',
};
var _del380PlatNames = { meituan: '美团外卖', eleme: '饿了么' };
var _del380SelId = '';    /* 卡上点选的店，只存页面变量 */
var _del380Msg = '';
var _del380Confirm = '';  /* 先问一句时记下种类与店，只记在眼前 */

/* ---------- 小工具 ---------- */
function _del380Esc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
  });
}
function _del380Num(v, lo, hi, dft) {
  var n = +v;
  if (!isFinite(n)) return dft;
  return Math.max(lo, Math.min(hi, n));
}
function _del380Round1(n) { return Math.round((+n || 0) * 10) / 10; }
function _del380Day() {
  try {
    var d = +GAME.state.time.day;
    if (isFinite(d) && d >= 1 && d <= 100000) return Math.floor(d);
  } catch (e) {}
  try { return (typeof gDay !== 'undefined' && isFinite(+gDay)) ? Math.floor(+gDay) : 214; }
  catch (e) { return 214; }
}
/* 日历锚点：第 1 天 = 2026年5月4日（store.js 唯一来源） */
function _del380Date(day) {
  try { if (typeof fmtDate === 'function') return fmtDate(day); } catch (e) {}
  var dt = new Date(2026, 4, 4 + (Math.floor(day) - 1));
  return dt.getFullYear() + '年' + (dt.getMonth() + 1) + '月' + dt.getDate() + '日';
}
function _del380Ymd(day) {
  var dt = new Date(2026, 4, 4 + (Math.floor(day) - 1));
  try { if (typeof gameDate === 'function') dt = gameDate(day); } catch (e) {}
  return dt.getFullYear() + String(dt.getMonth() + 1).padStart(2, '0') +
    String(dt.getDate()).padStart(2, '0');
}
function _del380Money(yuan) {
  var n = Math.round(+yuan || 0);
  return (n < 0 ? '-¥' : '¥') + Math.abs(n).toLocaleString('zh-CN');
}
function _del380Money1(yuan) {
  var n = _del380Round1(yuan);
  return (n < 0 ? '-¥' : '¥') + Math.abs(n).toFixed(1);
}
function _del380PctTxt(pct) {
  return pct == null ? '暂缺' : _del380Round1(pct).toFixed(1) + '%';
}
function _del380State() {
  try {
    return (typeof GAME !== 'undefined' && GAME && GAME.state &&
      typeof GAME.state === 'object') ? GAME.state : null;
  } catch (e) { return null; }
}
function _del380IsObj(v) { return !!v && typeof v === 'object' && !Array.isArray(v); }
/* 账上读到的数：是有限非负数才认，读不到返回 null（暂缺，不编） */
function _del380ReadNum(v, cap) {
  var n = +v;
  if (v == null || !isFinite(n) || n < 0) return null;
  return Math.min(n, cap == null ? 1000000000000 : cap);
}
function _del380Cash() {
  var st = _del380State();
  var c = st && st.money ? st.money.cash : null;
  return (typeof c === 'number' && isFinite(c)) ? c : null;
}
function _del380Reject(reason, msg, extra) {
  var r = { ok: false, reason: reason, msg: msg };
  if (extra) Object.keys(extra).forEach(function (k) { r[k] = extra[k]; });
  _del380Msg = msg;
  return r;
}
function _del380KindId(v) {
  if (_del380Kinds.indexOf(v) >= 0) return v;
  var hit = null;
  _del380Kinds.forEach(function (k) {
    if (_del380KindNames[k] === v) hit = k;
  });
  return hit;
}
function _del380Cost(kind) {
  var kp = _del380Params[kind];
  return { baseYuan: kp.baseYuan, subYuan: kp.subYuan,
    totalYuan: kp.baseYuan + kp.subYuan };
}
function _del380BadId(id) {
  return id == null || String(id) === '' || String(id) === '__proto__' ||
    String(id) === 'constructor' || String(id) === 'prototype' ||
    String(id).indexOf('|') >= 0;
}
function _del380Stores() {
  var st = _del380State();
  var list = st && _del380IsObj(st.stores) && Array.isArray(st.stores.list)
    ? st.stores.list : [];
  return list.filter(function (s) {
    return _del380IsObj(s) && !_del380BadId(s.id);
  }).slice(0, 1000);
}
function _del380StoreById(id) {
  var found = null;
  _del380Stores().forEach(function (s) {
    if (String(s.id) === String(id)) found = s;
  });
  return found;
}
function _del380Open(store) {
  return !!store && (!store.status || store.status === '营业中');
}

/* ---------- 状态：懒种子只看不落键、坏档清洗 ---------- */
function _del380HasState() {
  try {
    return !!(typeof GAME !== 'undefined' && GAME.state && GAME.state.cross &&
      GAME.state.cross.delivery380 &&
      typeof GAME.state.cross.delivery380 === 'object' &&
      !Array.isArray(GAME.state.cross.delivery380));
  } catch (e) { return false; }
}
function _del380Blank(today) {
  var stores = {};
  try { Object.setPrototypeOf(stores, null); } catch (e) {}
  return { v: 1, seq: 0, engagedDay: today, stores: stores, entries: [] };
}
/* 下一张单号的序号：至多九位，旧记录序号顶到上限时挑
 * 一个眼下没占用的小序号，单号样子始终认得出。 */
function _del380NextSeq(st0) {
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
 * 件；清洗留记录时这类先留。流水整本扫。 */
function _del380JournalVerified() {
  var hits = [];
  var st = _del380State();
  var journal = st && st.money ? st.money.journal : null;
  if (!Array.isArray(journal)) return hits;
  journal.forEach(function (e) {
    if (!e || typeof e !== 'object') return;
    var memo = String(e.memo || '');
    var kind = memo.indexOf('谈抽佣准备 ') === 0 ? 'negotiate'
      : memo.indexOf('自营配送试点 ') === 0 ? 'selfpilot' : '';
    if (!kind) return;
    var m = /FL-(\d{8})-(\d{3,9})(?!\d)/.exec(memo);
    if (!m) return;
    var biz = (e.bizRef && typeof e.bizRef === 'object' &&
      !Array.isArray(e.bizRef)) ? e.bizRef : null;
    if (!biz || biz.type !== 'delivery380' || biz.id == null) return;
    hits.push({
      docNo: m[0], kind: kind,
      day: Math.floor(_del380Num(e.day, 0, 100000, 0)),
      amountYuan: Math.round(-_del380Num(e.amountC, -10000000000000, 0, 0) / 100),
      bizId: String(biz.id),
    });
  });
  return hits;
}
/* 流水覆盖得到这天没有：总账在场且这天没被滚动淘汰，
 * 真办过的必在流水里留凭证；对不上凭证的记录是假的，
 * 不留、不设冷却（照信用那张卡原账对不上的口径）。总
 * 账不在场或这天已被淘汰，验不了，不拿它卡记录。 */
function _del380JournalCovered(day) {
  var st = _del380State();
  var money = st && _del380IsObj(st.money) ? st.money : null;
  if (!money || !Array.isArray(money.journal)) return false;
  try {
    if (typeof LEDGER === 'undefined' || !LEDGER ||
        typeof LEDGER.post !== 'function') return false;
  } catch (e) { return false; }
  var dropped = +money.journalDroppedDay;
  return !(isFinite(dropped) && dropped >= day);
}
/* 办时读数：读不到记 null，清洗时逐格验范围，假格子
 * 整笔不留。比例与每单到手照单量金额重算对平。 */
function _del380SnapField(o, key, cap, round1) {
  if (o[key] == null) return null;
  var n = _del380Num(o[key], -1, cap, -1);
  if (!(n >= 0)) return undefined;
  return round1 ? _del380Round1(n) : Math.round(n);
}
/* 坏档清洗：只认白名单字段。记录须种类对、店号样子
 * 对、底钱与陪谈试点钱照规矩重算正好对平、单量金额
 * 样子对且抽走比例与每单到手重算对平、单号样子对且
 * 单号里的日子与记录日子对得上、日子不在往后。合格
 * 记录先全筛出来再排新旧截断，前面堆多少垃圾也挤不
 * 掉真记录；重复单号在流水验真排序之后才去重，同单
 * 号优先留流水对得上的那笔。同一家店挨得比三十天还
 * 近的后到记录不留；每店上回日子与次数由留下的记录
 * 现算，单独塞的假日子不算数。只清洗已有状态，不给
 * 旧档添格。 */
function _del380Clean(st) {
  if (!st || typeof st !== 'object' || Array.isArray(st)) return null;
  var today = _del380Day();
  var P = _del380Params;
  var hits = _del380JournalVerified();
  var entries = [];
  (Array.isArray(st.entries) ? st.entries : [])
    .forEach(function (o) {
      if (!o || typeof o !== 'object' || Array.isArray(o)) return;
      var kind = _del380KindId(o.kind);
      if (!kind || _del380BadId(o.storeId)) return;
      var cost = _del380Cost(kind);
      if (Math.round(_del380Num(o.baseYuan, 0, 1e12, 0)) !== cost.baseYuan ||
          Math.round(_del380Num(o.subYuan, 0, 1e12, 0)) !== cost.subYuan ||
          Math.round(_del380Num(o.totalYuan, 0, 1e12, 0)) !== cost.totalYuan) return;
      var orders = _del380SnapField(o, 'ordersBefore', 1000000, false);
      var gross = _del380SnapField(o, 'grossBefore', 100000000, false);
      var fees = _del380SnapField(o, 'feesBefore', 100000000, false);
      var net = _del380SnapField(o, 'netBefore', 100000000, false);
      var take = _del380SnapField(o, 'takePctBefore', 100, true);
      var share = _del380SnapField(o, 'sharePctBefore', 100, true);
      var perNet = _del380SnapField(o, 'perNetBefore', 100000, true);
      var commission = _del380SnapField(o, 'commissionPctBefore', 100, true);
      if (orders === undefined || gross === undefined || fees === undefined ||
          net === undefined || take === undefined || share === undefined ||
          perNet === undefined || commission === undefined) return;
      if (orders == null || gross == null || fees == null || net == null) return;
      if (orders < P.minOrders || gross <= 0) return;
      if (take == null ||
          take !== _del380Round1(fees / gross * 100)) return;
      if (perNet == null ||
          perNet !== _del380Round1(net / orders)) return;
      var day = Math.round(_del380Num(o.day, 0, 100000, 0));
      if (!(day >= 1) || day > today) return;
      var docNo = String(o.docNo || '');
      var m = /^FL-(\d{8})-(\d{3,9})$/.exec(docNo);
      if (!m || m[1] !== _del380Ymd(day)) return;
      entries.push({
        id: 'delivery380-' + (+m[2]), docNo: docNo, kind: kind,
        kindName: _del380KindNames[kind],
        storeId: String(o.storeId),
        storeName: String(o.storeName || '这家店').slice(0, 60),
        city: String(o.city || '').slice(0, 20),
        platformName: String(o.platformName || '').slice(0, 24),
        ordersBefore: orders, grossBefore: gross, feesBefore: fees,
        netBefore: net, takePctBefore: take, sharePctBefore: share,
        perNetBefore: perNet, commissionPctBefore: commission,
        baseYuan: cost.baseYuan, subYuan: cost.subYuan,
        totalYuan: cost.totalYuan,
        day: day, basis: String(o.basis || '').slice(0, 240),
        seqNo: +m[2], verified: false,
      });
    });
  /* 公司流水一笔只认一笔记录：认领绑流水上的 bizRef
   * （店号对上）加单号、日子、金额、摘要里的种类，假
   * 记录换一家店、换个种类抢不到真记录那笔流水；认领
   * 次序按记录内容定死，不靠存档里摆的先后。 */
  entries.slice().sort(function (a, b) {
    if (a.seqNo !== b.seqNo) return a.seqNo - b.seqNo;
    var ja = JSON.stringify(a), jb = JSON.stringify(b);
    return ja < jb ? -1 : ja > jb ? 1 : 0;
  }).forEach(function (e) {
    for (var i = 0; i < hits.length; i++) {
      if (hits[i].docNo === e.docNo && hits[i].day === e.day &&
          hits[i].amountYuan === e.totalYuan &&
          hits[i].bizId === e.storeId && hits[i].kind === e.kind) {
        hits.splice(i, 1);
        e.verified = true;
        break;
      }
    }
  });
  /* 流水覆盖得到却对不上凭证的假记录整笔不留，不设冷
   * 却堵真干预；流水验不了的旧记录照留。 */
  entries = entries.filter(function (e) {
    return e.verified || !_del380JournalCovered(e.day);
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
      Math.round(_del380Num(st.engagedDay, 0, 100000, 0))),
    stores: storeRecs, entries: entries,
  };
}
function _del380Peek() {
  if (!_del380HasState()) return null;
  try {
    var clean = _del380Clean(GAME.state.cross.delivery380);
    if (clean) GAME.state.cross.delivery380 = clean;
    return clean;
  } catch (e) { return null; }
}
function _del380Ensure() {
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return null;
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object' ||
      Array.isArray(GAME.state.cross)) {
    GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  if (!_del380HasState()) GAME.state.cross.delivery380 = _del380Blank(_del380Day());
  return _del380Peek();
}
/* 读档后以存档为准：传存档里的 delivery380，旧档传
 * undefined 删掉残留，不串档。 */
function delivery380Restore(saved) {
  if (arguments.length === 0) return _del380Peek();
  _del380Msg = ''; _del380Confirm = ''; _del380SelId = '';
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return null;
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object' ||
      Array.isArray(GAME.state.cross)) {
    GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  if (saved && typeof saved === 'object' && !Array.isArray(saved)) {
    GAME.state.cross.delivery380 =
      _del380Clean(JSON.parse(JSON.stringify(saved)));
  } else {
    delete GAME.state.cross.delivery380;
  }
  return _del380Peek();
}

/* ---------- 读现账（只读，不落键、不替别家的账落键） ---------- */
/* 平台那本账只窥原格：绝不调会补种子的入口，账不在场
 * 就明说暂缺。合同、线上店、订单、待结、谈判桌、自家
 * 入口各取原样，样子认不出的格子当暂缺。 */
function _del380PlatBook() {
  var st = _del380State();
  var p = st && _del380IsObj(st.platforms) ? st.platforms : null;
  var book = { known: !!p, orders: null, contracts: {}, storefronts: [],
    pendingYuan: null, pendingCount: null, pendingDueTxt: '',
    negotiating: [], own: null, missing: [] };
  if (!p) { book.missing.push('平台账'); return book; }
  if (Array.isArray(p.orders)) {
    /* 已取消的单不计数：没送成、没结钱，算进抽佣账会
     * 把单量与费用都抬高；同一单号重复记的只认第一笔，
     * 一单不算两遍。没单号的单各算各的，不互相吞。 */
    var seenOrder = Object.create(null);
    book.orders = [];
    p.orders.slice(0, 20000).forEach(function (o) {
      if (book.orders.length >= 5000) return;
      if (!_del380IsObj(o)) return;
      var status = String(o.status || o.state || '');
      if (status === '已取消' || status === 'cancelled') return;
      var oid = o.id == null || o.id === '' ? '' : String(o.id);
      if (oid) {
        if (seenOrder[oid]) return;
        seenOrder[oid] = true;
      }
      book.orders.push(o);
    });
  } else book.missing.push('平台订单');
  if (Array.isArray(p.contracts)) {
    p.contracts.slice(0, 100).forEach(function (c) {
      if (!_del380IsObj(c) || c.status !== '生效' || !c.platformId) return;
      var commission = _del380ReadNum(c.commission, 100);
      if (commission == null) return;
      book.contracts[String(c.platformId)] = {
        platformId: String(c.platformId),
        name: _del380PlatNames[c.platformId] || String(c.platformId).slice(0, 24),
        commissionPct: _del380Round1(commission),
        settleDays: _del380ReadNum(c.settleDays, 90),
        renegNextDay: _del380ReadNum(c.renegNextDay, 100000),
      };
    });
  }
  if (Array.isArray(p.channels)) {
    p.channels.slice(0, 20).forEach(function (ch) {
      if (_del380IsObj(ch) && ch.id && ch.name &&
          book.contracts[String(ch.id)]) {
        book.contracts[String(ch.id)].name = String(ch.name).slice(0, 24);
      }
    });
  }
  if (Array.isArray(p.storefronts)) {
    book.storefronts = p.storefronts.filter(_del380IsObj).slice(0, 2000);
  }
  if (Array.isArray(p.settlements)) {
    var pending = 0, count = 0, due = null;
    p.settlements.slice(0, 5000).forEach(function (s) {
      if (!_del380IsObj(s) || s.status !== '待结') return;
      var amt = _del380ReadNum(s.amount, 100000000);
      if (amt == null) return;
      pending += amt; count++;
      var d = _del380ReadNum(s.dueDay, 100000);
      if (d != null && d >= 1 && (due == null || d < due)) due = Math.floor(d);
    });
    book.pendingYuan = Math.round(pending);
    book.pendingCount = count;
    book.pendingDueTxt = due ? _del380Date(due) : '';
  } else book.missing.push('平台待结款');
  if (Array.isArray(p.negotiations)) {
    p.negotiations.slice(0, 100).forEach(function (n) {
      if (_del380IsObj(n) && n.platformId &&
          (n.status === '谈判中' || n.status === '待确认')) {
        book.negotiating.push(String(n.platformId));
      }
    });
  }
  if (_del380IsObj(p.ownChannel)) {
    var oc = p.ownChannel;
    book.own = {
      status: String(oc.status || '').slice(0, 20),
      orders: _del380ReadNum(oc.orders, 10000000),
      revenueYuan: _del380ReadNum(oc.revenue, 100000000),
      savedYuan: _del380ReadNum(oc.savedCommission, 100000000),
      maintenanceYuan: _del380ReadNum(oc.maintenancePaid, 100000000),
      promoYuan: _del380ReadNum(oc.promoPaid, 100000000),
    };
  }
  return book;
}
/* 自家配送台账与骑手只窥原格，账不在场明说暂缺。 */
function _del380DelivBook() {
  var st = _del380State();
  var d = st && _del380IsObj(st.delivery) ? st.delivery : null;
  var book = { known: !!d, ledger: null, riders: null, missing: [] };
  if (!d) { book.missing.push('配送台账'); return book; }
  if (Array.isArray(d.ledger)) book.ledger = d.ledger.slice(0, 20000);
  else book.missing.push('配送台账');
  if (Array.isArray(d.riders)) {
    var idle = 0, busy = 0, off = 0;
    d.riders.slice(0, 2000).forEach(function (r) {
      if (!_del380IsObj(r)) return;
      if (r.status === 'idle') idle++;
      else if (r.status === 'off') off++;
      else busy++;
    });
    book.riders = { total: idle + busy + off, idle: idle, busy: busy, off: off };
  } else book.missing.push('骑手');
  return book;
}
/* 近三十天挂店号的营收流水：外卖营收占几成、堂食营收
 * 多少。流水不在场、记下的日子太少，返回 null 明说暂
 * 缺，不拿一两天的数冒充一个月。 */
function _del380JournalRev(storeId, today) {
  var st = _del380State();
  var journal = st && st.money ? st.money.journal : null;
  if (!Array.isArray(journal)) return null;
  var from = today - _del380Params.windowDays + 1;
  var storeC = 0, dlvC = 0, days = Object.create(null), recorded = 0;
  journal.forEach(function (e) {
    if (!e || typeof e !== 'object') return;
    if (e.acct !== 'rev_store' && e.acct !== 'rev_dlv') return;
    var biz = _del380IsObj(e.bizRef) ? e.bizRef : null;
    if (!biz || String(biz.id) !== String(storeId)) return;
    var day = Math.round(_del380Num(e.day, 0, 100000, 0));
    if (day < from || day > today) return;
    var amt = _del380Num(e.amountC, -10000000000000, 10000000000000, 0);
    if (e.acct === 'rev_store') storeC += amt; else dlvC += amt;
    if (!days[day]) { days[day] = true; recorded++; }
  });
  var totalC = storeC + dlvC;
  if (recorded < 3 || !(totalC > 0)) return null;
  return {
    storeYuan: Math.round(Math.max(0, storeC) / 100),
    dlvYuan: Math.round(Math.max(0, dlvC) / 100),
    totalYuan: Math.round(totalC / 100),
    sharePct: _del380Round1(Math.max(0, dlvC) / totalC * 100),
    recorded: recorded,
  };
}
/* 近三十天到店客流：记下的日子太少返回 null 明说暂缺 */
function _del380Arrived30(storeId, today) {
  try {
    var st = _del380State();
    var cust = st && _del380IsObj(st.sim2) ? st.sim2.cust : null;
    var stats = cust && _del380IsObj(cust.dayStats) ? cust.dayStats : null;
    if (!stats) return null;
    var total = 0, recorded = 0;
    for (var d = today - _del380Params.windowDays + 1; d <= today; d++) {
      var ds = stats[d] && stats[d][storeId];
      var arrived = ds ? _del380ReadNum(ds.arrived, 1000000) : null;
      if (arrived == null) continue;
      total += arrived;
      recorded++;
    }
    if (recorded < 7 || !(total > 0)) return null;
    return { total: Math.round(total), recorded: recorded };
  } catch (e) { return null; }
}
/* 本月利润守卫读成本那张卡，读不到明说暂缺 */
function _del380MonthProfit(storeId) {
  try {
    if (typeof cost354StoreView !== 'function') return null;
    var v = cost354StoreView(storeId);
    if (!v || !v.known || v.profitC == null) return null;
    return { ymTxt: String(v.ymTxt || '').slice(0, 20),
      revYuan: v.revC == null ? null : Math.round(v.revC / 100),
      profitYuan: Math.round(v.profitC / 100),
      profitPct: v.profitPct == null ? null : _del380Round1(v.profitPct) };
  } catch (e) { return null; }
}

/* 一家店摆齐：近三十天平台单逐单加总拆四截抽走、自家
 * 台账分开摆、外卖占比与堂食对照。哪一环读不到记进
 * missing 明说暂缺。 */
function _del380Row(store, today, plat, deliv) {
  var from = today - _del380Params.windowDays + 1;
  var row = {
    storeId: String(store.id), rawId: store.id,
    name: String(store.name || '这家店').slice(0, 60),
    city: String(store.city || '').slice(0, 20),
    zone: String(store.zone || '').slice(0, 30),
    kind: String(store.kind || '').slice(0, 20),
    open: _del380Open(store),
    mgr: String(store.mgr || '').trim().slice(0, 24),
    revNow: null,
    orders30: null, grossYuan: null, receivableYuan: null,
    customerPaidYuan: null, techFeeYuan: null, fulfillFeeYuan: null,
    dispatchFeeYuan: null, subsidyYuan: null, feesYuan: null,
    netYuan: null, takePct: null, perNetYuan: null, perGrossYuan: null,
    perTechYuan: null, perFulfillYuan: null,
    platforms: [], mainPlatformId: '', mainPlatformName: '',
    commissionPct: null, settleDays: null, fulfillModes: [],
    rating: null, onTimePct: null,
    journal: null, sharePct: null, arrived: null, perGuestYuan: null,
    ownSigned30: null, ownAmountYuan: null, ownFeeYuan: null,
    ownProviderFeeYuan: null, ownSubsidyYuan: null,
    ownCompYuan: null, ownProfitYuan: null,
    month: null, helpCount: 0, lastDay: 0, lastTxt: '',
    nextDay: 0, nextTxt: '', missing: [],
  };
  var revNow = _del380ReadNum(store.revenue, 100000000);
  var last = _del380IsObj(store.lastDay)
    ? _del380ReadNum(store.lastDay.revenue, 100000000) : null;
  var rv = revNow == null ? last : revNow;
  row.revNow = rv == null ? null : Math.round(rv);
  /* 平台单近三十天逐单加总 */
  if (plat.orders) {
    var n = 0, gross = 0, recv = 0, paid = 0, tech = 0, fulfill = 0,
      dispatch = 0, subsidy = 0, net = 0;
    var byPlat = {};
    plat.orders.forEach(function (o) {
      if (!_del380IsObj(o) || String(o.storeId) !== String(store.id)) return;
      var day = Math.round(_del380Num(o.day, 0, 100000, 0));
      if (day < from || day > today) return;
      var amount = _del380ReadNum(o.amount, 100000);
      if (amount == null || !(amount > 0)) return;
      n++;
      gross += amount;
      recv += _del380ReadNum(o.merchantReceivable, 100000) || 0;
      paid += _del380ReadNum(o.customerPaid, 100000) || 0;
      tech += _del380ReadNum(o.techFee, 100000) || 0;
      fulfill += _del380ReadNum(o.fulfillFee, 100000) || 0;
      dispatch += _del380Num(o.dispatchFee, -1000, 1000, 0);
      subsidy += _del380ReadNum(o.merchantSubsidy, 100000) || 0;
      net += _del380Num(o.netReceivable, -100000, 100000, 0);
      var pid = String(o.platformId || '');
      if (pid) byPlat[pid] = (byPlat[pid] || 0) + 1;
    });
    row.orders30 = n;
    row.grossYuan = Math.round(gross);
    row.receivableYuan = Math.round(recv);
    row.customerPaidYuan = Math.round(paid);
    row.techFeeYuan = Math.round(tech);
    row.fulfillFeeYuan = Math.round(fulfill);
    row.dispatchFeeYuan = Math.round(dispatch);
    row.subsidyYuan = Math.round(subsidy);
    row.feesYuan = Math.round(tech + fulfill + dispatch + subsidy);
    row.netYuan = Math.round(net);
    if (n > 0 && gross > 0) {
      row.takePct = _del380Round1(row.feesYuan / row.grossYuan * 100);
      row.perNetYuan = _del380Round1(row.netYuan / n);
      row.perGrossYuan = _del380Round1(row.grossYuan / n);
      row.perTechYuan = _del380Round1(row.techFeeYuan / n);
      row.perFulfillYuan = _del380Round1(row.fulfillFeeYuan / n);
    }
    Object.keys(byPlat).sort(function (a, b) {
      return byPlat[b] - byPlat[a];
    }).forEach(function (pid) {
      var c = plat.contracts[pid];
      row.platforms.push({
        platformId: pid,
        name: c ? c.name : (_del380PlatNames[pid] || pid.slice(0, 24)),
        orders: byPlat[pid],
        commissionPct: c ? c.commissionPct : null,
        settleDays: c ? c.settleDays : null,
      });
    });
    if (row.platforms.length) {
      row.mainPlatformId = row.platforms[0].platformId;
      row.mainPlatformName = row.platforms[0].name;
      row.commissionPct = row.platforms[0].commissionPct;
      row.settleDays = row.platforms[0].settleDays;
    }
    if (!n) row.missing.push('近三十天平台单');
  } else row.missing.push('平台订单');
  /* 线上店：谁送、评分、准时 */
  plat.storefronts.forEach(function (f) {
    if (String(f.storeId) !== String(store.id)) return;
    if (f.fulfillMode === 'self') row.fulfillModes.push('自家骑手送');
    else if (f.fulfillMode === 'platform') row.fulfillModes.push('平台骑手送');
    var rating = _del380ReadNum(f.rating, 5);
    if (rating != null && row.rating == null) row.rating = _del380Round1(rating);
    var onTime = _del380ReadNum(f.onTimeRate, 1);
    if (onTime != null && row.onTimePct == null) {
      row.onTimePct = _del380Round1(onTime * 100);
    }
  });
  /* 外卖占比与堂食对照 */
  row.journal = _del380JournalRev(store.id, today);
  if (row.journal) row.sharePct = row.journal.sharePct;
  else row.missing.push('外卖营收占比');
  row.arrived = _del380Arrived30(store.id, today);
  if (row.journal && row.arrived) {
    row.perGuestYuan = _del380Round1(row.journal.storeYuan / row.arrived.total);
  } else row.missing.push('堂食每位客人花的钱');
  /* 自家配送台账近三十天已签收，分开摆不与平台单相加 */
  if (deliv.ledger) {
    var signed = 0, amount2 = 0, fee = 0, providerFee = 0,
      subsidy2 = 0, comp = 0, profit = 0;
    deliv.ledger.forEach(function (e) {
      if (!_del380IsObj(e) || String(e.storeId) !== String(store.id)) return;
      if (e.state !== 'signed') return;
      var day = Math.round(_del380Num(e.day, 0, 100000, 0));
      if (day < from || day > today) return;
      signed++;
      amount2 += _del380ReadNum(e.amount, 100000) || 0;
      fee += _del380ReadNum(e.fee, 100000) || 0;
      providerFee += _del380ReadNum(e.providerFee, 100000) || 0;
      subsidy2 += _del380ReadNum(e.subsidy, 100000) || 0;
      comp += _del380ReadNum(e.compensation, 100000) || 0;
      profit += _del380Num(e.profit, -100000, 100000, 0);
    });
    row.ownSigned30 = signed;
    row.ownAmountYuan = Math.round(amount2);
    row.ownFeeYuan = Math.round(fee);
    row.ownProviderFeeYuan = Math.round(providerFee);
    row.ownSubsidyYuan = Math.round(subsidy2);
    row.ownCompYuan = Math.round(comp);
    row.ownProfitYuan = Math.round(profit);
  } else row.missing.push('自家配送台账');
  row.month = _del380MonthProfit(store.id);
  if (!row.month) row.missing.push('本月利润');
  if (!row.mgr) row.missing.push('店长姓名');
  return row;
}
function _del380Rows(today, plat, deliv) {
  var rows = _del380Stores().filter(_del380Open).map(function (s) {
    return _del380Row(s, today, plat, deliv);
  });
  rows.sort(function (a, b) {
    var fa = a.feesYuan == null ? -1 : a.feesYuan;
    var fb = b.feesYuan == null ? -1 : b.feesYuan;
    if (fb !== fa) return fb - fa;
    return (b.orders30 || 0) - (a.orders30 || 0);
  });
  return rows;
}

/* 干预一回的账：底钱与陪谈试点钱拆开。能不能办、为
 * 什么不能，都在这里说清。 */
function _del380Step(row, kind, today, cash, plat) {
  var P = _del380Params;
  var cost = _del380Cost(kind);
  var why = '';
  if (!row) why = '没认出这是哪家店';
  else if (!row.open) {
    why = row.name + '眼下没在营业，外卖单还没走起来，这笔钱先不花';
  } else if (row.orders30 == null) {
    why = '平台订单的账暂缺，还看不出抽佣怎么传到账上，先等订单记进来，不凭空花钱';
  } else if (row.orders30 < P.minOrders) {
    why = row.name + '近三十天平台单只有 ' + row.orders30 +
      ' 单，抽走多少还看不清，单多起来再办';
  } else if (!(row.grossYuan > 0) || row.feesYuan < 0 ||
      row.netYuan < 0 || row.takePct > 100 || row.perNetYuan < 0 ||
      row.grossYuan > 100000000 || row.feesYuan > 100000000 ||
      row.netYuan > 100000000 || row.perNetYuan > 100000 ||
      (row.sharePct != null && row.sharePct > 100) ||
      (row.commissionPct != null && row.commissionPct > 100)) {
    /* 入口预检与清洗同规则：净应收是负数、抽走超过全
     * 部订单价这类账，办了记录也留不下、冷却设不上，
     * 先把平台账核对清楚再办，免得钱花了还能连点。 */
    why = row.name + '近三十天平台账对不上：费用与到手钱加起来比订单总价还多，像是记错了，先把平台账核对清楚再办';
  } else if (kind === 'negotiate' && !row.mainPlatformId) {
    why = '这家店的平台单认不出是哪一家平台，谈抽佣先找不着对面的人';
  } else if (kind === 'negotiate' && row.commissionPct == null) {
    why = '和' + row.mainPlatformName +
      '的生效合同费率暂缺，现费率都对不上，先不备这一桌';
  } else if (kind === 'negotiate' &&
      plat.negotiating.indexOf(row.mainPlatformId) >= 0) {
    why = '已经在和' + row.mainPlatformName +
      '谈抽成了，先把这一桌谈完，同一场谈判不办两遍';
  } else if (kind === 'selfpilot' && plat.own &&
      plat.own.status === '营业中') {
    why = '自家点单入口已经开着了，自营试点不必再办一遍，钱留在公司现金里';
  } else if (row.nextDay > today) {
    why = '上回' + row.lastTxt + '刚给这家店办过，' +
      row.nextTxt + '之后再办下一回';
  } else if (cash == null) why = '公司现金的账还没对上，先不办';
  else if (cash < cost.totalYuan) {
    why = '这一回要花 ' + _del380Money(cost.totalYuan) +
      '，公司现金只有 ' + _del380Money(cash) + '，还差 ' +
      _del380Money(cost.totalYuan - cash);
  }
  return {
    kind: kind, kindName: _del380KindNames[kind],
    baseYuan: cost.baseYuan, subYuan: cost.subYuan,
    totalYuan: cost.totalYuan,
    can: !why, why: why || '现在就可以办',
  };
}
/* 选中店的链条逐环摆：每一环读数与一句话，读不到明
 * 说暂缺；关系与机会成本各占一环摆清。 */
function _del380Chain(row, plat, deliv, cash) {
  var steps = [];
  if (!row) return steps;
  var mgrTxt = row.mgr ? '店长' + row.mgr : '店长还没登记';
  /* 一、源头：外卖占这家店几成 */
  var sourceText = row.journal
    ? '近三十天挂这家店号的营收流水里，外卖营收 ' +
      _del380Money(row.journal.dlvYuan) + '、门店营收 ' +
      _del380Money(row.journal.storeYuan) + '，外卖占 ' +
      _del380PctTxt(row.sharePct) + '（记下的 ' +
      row.journal.recorded + ' 天）。' +
      (row.orders30 != null
        ? '平台单近三十天 ' + row.orders30 + ' 单，订单总价 ' +
          _del380Money(row.grossYuan) + '。'
        : '平台订单暂缺。') +
      '外卖占比越高，平台抽走的那一截对这家店越要紧。'
    : '近三十天挂这家店号的营收流水记下的日子太少，外卖占几成暂缺，不拿一两天冒充一个月；' +
      (row.orders30 != null
        ? '平台单近三十天 ' + row.orders30 + ' 单、订单总价 ' +
          _del380Money(row.grossYuan) + '，先摆这一头。'
        : '平台订单也暂缺，先等账记进来。');
  steps.push({ key: 'source', label: '一、外卖占多少',
    known: !!row.journal,
    value: row.sharePct != null ? '外卖占 ' + _del380PctTxt(row.sharePct)
      : '占比暂缺',
    text: sourceText });
  /* 二、传导：平台每单抽走多少 */
  var feeText;
  if (row.orders30) {
    feeText = '近三十天 ' + row.orders30 + ' 单，顾客一共付了 ' +
      _del380Money(row.customerPaidYuan) + '，商家应收 ' +
      _del380Money(row.receivableYuan) + '；平台抽走四截：技术服务费 ' +
      _del380Money(row.techFeeYuan) +
      (row.commissionPct != null
        ? '（' + row.mainPlatformName + '合同费率 ' +
          _del380PctTxt(row.commissionPct) + '）' : '') +
      '、履约费 ' + _del380Money(row.fulfillFeeYuan) +
      '、调度费 ' + _del380Money(row.dispatchFeeYuan) +
      '、商家担的满减 ' + _del380Money(row.subsidyYuan) +
      '，一共抽走 ' + _del380Money(row.feesYuan) +
      '，实际抽走比例 ' + _del380PctTxt(row.takePct) +
      '（四截除以订单总价）。每单包装费现账还没单列，暂缺、没算进下面的到手数，不按比例估。';
  } else {
    feeText = '近三十天平台单暂缺或一单没有，平台抽走多少先摆不出来，不编抽佣数；' +
      (row.commissionPct != null
        ? row.mainPlatformName + '合同费率记着 ' +
          _del380PctTxt(row.commissionPct) + '，有单进来再逐单对。'
        : '合同费率也暂缺。');
  }
  steps.push({ key: 'fees', label: '二、平台抽走多少',
    known: !!row.orders30,
    value: row.takePct != null ? '实际抽走 ' + _del380PctTxt(row.takePct)
      : '抽走暂缺',
    text: feeText });
  /* 三、每单到手对堂食 */
  var perText;
  if (row.perNetYuan != null) {
    perText = '外卖每单订单总价约 ' + _del380Money1(row.perGrossYuan) +
      '，技术服务费每单约 ' + _del380Money1(row.perTechYuan) +
      '、履约费每单约 ' + _del380Money1(row.perFulfillYuan) +
      '，扣完四截每单到手净应收约 ' + _del380Money1(row.perNetYuan) +
      '（包装费暂缺没扣，真实到手再少一点）。' +
      (row.perGuestYuan != null
        ? '堂食这边，近三十天门店营收 ' +
          _del380Money(row.journal.storeYuan) + '、到店客人 ' +
          row.arrived.total + ' 人，每位到店客人花的钱约 ' +
          _del380Money1(row.perGuestYuan) +
          '，不走平台、不被抽这一截；两边摆在一起看，只对照不归因，' +
          '外卖客和堂食客本来就不是同一拨人。'
        : '堂食每位到店客人花的钱暂缺，到店客流或门店营收记下的日子太少，先不硬比。');
  } else {
    perText = '每单到手暂缺，近三十天平台单还没记进来；' +
      (row.perGuestYuan != null
        ? '堂食每位到店客人花的钱约 ' + _del380Money1(row.perGuestYuan) +
          '，先摆这一头。'
        : '堂食对照也暂缺。');
  }
  steps.push({ key: 'perorder', label: '三、每单到手对堂食',
    known: row.perNetYuan != null,
    value: row.perNetYuan != null
      ? '每单到手约 ' + _del380Money1(row.perNetYuan) : '到手暂缺',
    text: perText });
  /* 四、账目：毛利与现金拆解 */
  var moneyParts = [];
  if (row.netYuan != null && row.orders30) {
    moneyParts.push('这家店近三十天平台净应收 ' +
      _del380Money(row.netYuan) +
      (row.settleDays != null
        ? '，' + row.mainPlatformName + '账期 ' + row.settleDays +
          ' 天，钱不是下单当天到账'
        : '，到账账期暂缺'));
  }
  if (plat.pendingYuan != null) {
    moneyParts.push('全公司平台待结款眼下 ' +
      _del380Money(plat.pendingYuan) + '（' + plat.pendingCount + ' 批' +
      (plat.pendingDueTxt ? '，最近一批' + plat.pendingDueTxt + '到账' : '') +
      '，这是全公司的数、不单是这家店的）');
  } else moneyParts.push('平台待结款暂缺');
  if (row.ownSigned30 != null) {
    moneyParts.push('自家配送台账近三十天已签收 ' + row.ownSigned30 +
      ' 单：菜品 ' + _del380Money(row.ownAmountYuan) +
      '、顾客配送费 ' + _del380Money(row.ownFeeYuan) +
      '，扣第三方费用 ' + _del380Money(row.ownProviderFeeYuan) +
      '、补贴 ' + _del380Money(row.ownSubsidyYuan) +
      '、赔偿 ' + _del380Money(row.ownCompYuan) +
      '，配送毛利 ' + _del380Money(row.ownProfitYuan) +
      '（与平台单分开摆、不相加，免得同一单算两遍；食材成本在打烊结算里扣，不在这里）');
  } else moneyParts.push('自家配送台账暂缺');
  if (row.month) {
    moneyParts.push('这家店' + row.month.ymTxt + '营收 ' +
      (row.month.revYuan != null ? _del380Money(row.month.revYuan) : '暂缺') +
      '、经营利润 ' + _del380Money(row.month.profitYuan) +
      (row.month.profitPct != null
        ? '（利润率 ' + _del380PctTxt(row.month.profitPct) + '）' : '') +
      '，抽佣已经在利润里面扣过了，不再另扣一遍');
  } else moneyParts.push('这家店本月利润暂缺');
  if (cash != null) moneyParts.push('公司现金眼下 ' + _del380Money(cash));
  steps.push({ key: 'money', label: '四、毛利与现金',
    known: !!(row.orders30 && row.month),
    value: row.netYuan != null && row.orders30
      ? '净应收 ' + _del380Money(row.netYuan) : '拆解暂缺',
    text: moneyParts.join('；') + '。' });
  /* 五、关系：平台、骑手、店长、总部 */
  var platTxt = row.platforms.length
    ? row.platforms.map(function (p) {
        return p.name + '近三十天 ' + p.orders + ' 单' +
          (p.commissionPct != null
            ? '、费率 ' + _del380PctTxt(p.commissionPct) : '、费率暂缺') +
          (p.settleDays != null ? '、账期 ' + p.settleDays + ' 天' : '');
      }).join('；')
    : '这家店近三十天平台单认不出是哪一家平台';
  var riderTxt = deliv.riders
    ? '自家骑手共 ' + deliv.riders.total + ' 人（待命 ' +
      deliv.riders.idle + '、在送 ' + deliv.riders.busy +
      '、休息 ' + deliv.riders.off + '，全公司的数）'
    : '自家骑手多少暂缺';
  var modeTxt = row.fulfillModes.length
    ? '这家店线上店眼下是' + row.fulfillModes.join('、')
    : '这家店谁送餐暂缺';
  steps.push({ key: 'people', label: '五、谁和谁连着', known: true,
    value: mgrTxt + ' · ' +
      (row.mainPlatformName || '平台暂缺'),
    text: platTxt + '。' + modeTxt + '；' + riderTxt + '。' + mgrTxt +
      '盯着出餐和打包，出餐慢、差评多，平台那边的评分与曝光就跟着动；' +
      (row.rating != null
        ? '这家店线上评分眼下 ' + row.rating + ' 分' +
          (row.onTimePct != null
            ? '、准时率 ' + _del380PctTxt(row.onTimePct) : '') + '。'
        : '这家店线上评分暂缺。') +
      '总部管合同费率、账期和自家入口开不开，老板亲手批这一笔钱；' +
      '店长算这家店的账，总部看的是抽走的钱和带来的客哪头更重。' });
  /* 六、机会成本：靠平台流量对自营省抽佣 */
  var ownTxt;
  if (plat.own && plat.own.status === '营业中') {
    ownTxt = '自家点单入口已经开着' +
      (plat.own.orders != null ? '，一共接了 ' + plat.own.orders + ' 单' : '') +
      (plat.own.savedYuan != null
        ? '、少给平台抽佣约 ' + _del380Money(plat.own.savedYuan) : '') +
      (plat.own.maintenanceYuan != null || plat.own.promoYuan != null
        ? '，维护与推广一共花了 ' +
          _del380Money((plat.own.maintenanceYuan || 0) +
            (plat.own.promoYuan || 0)) : '') +
      '；省下的抽佣要和维护推广、骑手排班的钱摆在一起看。';
  } else if (plat.own && plat.own.status) {
    ownTxt = '自家点单入口眼下' + plat.own.status +
      '，这家店的外卖客全靠平台带进来；自营能省抽佣，但入口维护、推广、' +
      '骑手排班都要自己花钱养，客也不一定自己找上门。';
  } else {
    ownTxt = '自家点单入口开没开暂缺，先不编；自营能省抽佣，但维护、推广、' +
      '骑手排班都要自己花钱养。';
  }
  steps.push({ key: 'tradeoff', label: '六、两头机会成本', known: true,
    value: row.sharePct != null ? '外卖占 ' + _del380PctTxt(row.sharePct)
      : '占比暂缺',
    text: '一头是平台带来的客：近三十天 ' +
      (row.orders30 != null ? row.orders30 + ' 单' : '单量暂缺') +
      '、净应收 ' +
      (row.netYuan != null && row.orders30
        ? _del380Money(row.netYuan) : '暂缺') +
      '，没有平台，这些客未必自己找上门；另一头是抽走的 ' +
      (row.feesYuan != null && row.orders30
        ? _del380Money(row.feesYuan) + '（实际抽走 ' +
          _del380PctTxt(row.takePct) + '）'
        : '多少暂缺') +
      '。' + ownTxt +
      '两头摆在一起看：占比高、抽走重，就备材料谈抽佣或试点自营；' +
      '占比低、单还少，先把出餐评分做上去，钱花在刀刃上。' });
  return steps;
}
/* ---------- 一个月回看：办时读数对眼下同一家店 ---------- */
function _del380EntryView(e, today, rowById) {
  var row = rowById[e.storeId] || null;
  var dueDay = e.day + _del380Params.reviewDays;
  var cmp = function (label, before, now, unit) {
    if (before == null && now == null) return '';
    return label + '办时' + (before == null ? '暂缺' : before + unit) +
      '、眼下' + (now == null ? '暂缺' : now + unit);
  };
  var moneyCmp = function (label, before, now) {
    return cmp(label,
      before == null ? null : _del380Money(before),
      now == null ? null : _del380Money(now), '');
  };
  var parts = [
    cmp('近三十天平台单', e.ordersBefore, row ? row.orders30 : null, ' 单'),
    moneyCmp('平台抽走', e.feesBefore, row ? row.feesYuan : null),
    moneyCmp('净应收', e.netBefore, row ? row.netYuan : null),
    cmp('实际抽走比例',
      e.takePctBefore == null ? null : _del380PctTxt(e.takePctBefore),
      row && row.takePct != null ? _del380PctTxt(row.takePct) : null, ''),
    cmp('外卖占比',
      e.sharePctBefore == null ? null : _del380PctTxt(e.sharePctBefore),
      row && row.sharePct != null ? _del380PctTxt(row.sharePct) : null, ''),
    cmp('每单到手',
      e.perNetBefore == null ? null : _del380Money1(e.perNetBefore),
      row && row.perNetYuan != null ? _del380Money1(row.perNetYuan) : null, ''),
  ].filter(Boolean);
  var text = _del380Date(e.day) + '给' + e.storeName + '办了' +
    e.kindName + '（单号 ' + e.docNo + '），花了' +
    _del380Money(e.totalYuan) + '；' + parts.join('；') +
    (row ? '' : '。这家店不在营业名单上了，眼下对照暂缺') +
    (today >= dueDay
      ? '。已经满一个月，变化只对照，不都算到这一笔头上。'
      : '。还没满一个月，' + _del380Date(dueDay) + '再回看，变化只对照。');
  return {
    docNo: e.docNo, kind: e.kind, kindName: e.kindName,
    storeId: e.storeId, storeName: e.storeName,
    totalYuan: e.totalYuan, day: e.day, dateTxt: _del380Date(e.day),
    dueTxt: _del380Date(dueDay), due: today >= dueDay,
    ordersBefore: e.ordersBefore, ordersNow: row ? row.orders30 : null,
    feesBefore: e.feesBefore, feesNow: row ? row.feesYuan : null,
    netBefore: e.netBefore, netNow: row ? row.netYuan : null,
    text: text,
  };
}
function _del380Review(st, today, rowById) {
  var P = _del380Params;
  var history = st ? st.entries.map(function (e) {
    return _del380EntryView(e, today, rowById);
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
  var recent = bucket(today - P.reviewDays, today);
  var earlier = bucket(today - P.reviewDays * 2, today - P.reviewDays);
  var text = recent.count
    ? '近一个月亲手办过' + recent.count + '回，共花' +
      _del380Money(recent.totalYuan) + '；再往前一个月办过' +
      earlier.count + '回，共花' + _del380Money(earlier.totalYuan) +
      '。每回办时单量、抽走、到手各是多少，眼下各是多少，都在下面对照。'
    : '近一个月还没亲手给哪家店办过谈抽佣准备或自营配送试点' +
      (earlier.count
        ? '；再往前一个月办过' + earlier.count + '回，共花' +
          _del380Money(earlier.totalYuan) + '。'
        : '；哪家店外卖占比高、抽走重，就亲手办一回，一个月后回看。');
  return { recent: recent, earlier: earlier, text: text, history: history };
}

/* ---------- 只读现状 ---------- */
function delivery380View(selId) {
  var P = _del380Params;
  var today = _del380Day();
  var cash = _del380Cash();
  var st = _del380Peek();
  var plat = _del380PlatBook();
  var deliv = _del380DelivBook();
  var rows = _del380Rows(today, plat, deliv);
  var rowById = {};
  rows.forEach(function (row) {
    rowById[row.storeId] = row;
    var rec = st && st.stores ? st.stores[row.storeId] : null;
    row.helpCount = rec ? rec.count : 0;
    row.lastDay = rec ? rec.lastDay : 0;
    row.lastTxt = row.lastDay ? _del380Date(row.lastDay) : '';
    row.nextDay = row.lastDay ? row.lastDay + P.coolDays : 0;
    row.nextTxt = row.nextDay > today ? _del380Date(row.nextDay) : '';
  });
  var want = selId != null && selId !== '' ? String(selId) : _del380SelId;
  var sel = null;
  if (want) {
    rows.forEach(function (row) {
      if (row.storeId === want) sel = row;
    });
  }
  if (!sel) sel = rows[0] || null;
  var missing = [];
  if (cash == null) {
    missing.push('公司现金的账还没对上，干预要花多少、够不够付先看不了。');
  }
  if (!plat.known) {
    missing.push('平台账不在场，抽佣这串暂缺，不编费率与单量；' +
      '入驻平台、有单进来，这里就会摆出来。');
  }
  if (!rows.length) {
    missing.push('眼下没有营业中的店，外卖抽佣这串暂无，不编一家出来。');
  } else if (sel && sel.missing.length) {
    missing.push(sel.name + '的' + sel.missing.join('、') +
      '暂缺，读到多少摆多少，不拿估算数充数。');
  }
  missing.push('每单包装费现账还没单列，暂缺、没算进到手数。');
  var review = _del380Review(st, today, rowById);
  var text;
  if (!rows.length) {
    text = '眼下没有营业中的店，外卖抽佣怎么传到账上暂无不编。' +
      (cash == null ? '' : '公司现金眼下 ' + _del380Money(cash) + '。');
  } else {
    text = '营业中的店 ' + rows.length + ' 家，按近三十天平台抽走多少排。' +
      '眼下看的是' + sel.name +
      (sel.sharePct != null ? '，外卖占 ' + _del380PctTxt(sel.sharePct) : '') +
      (sel.orders30 != null
        ? '，近三十天平台单 ' + sel.orders30 + ' 单' : '') +
      (sel.takePct != null
        ? '，实际抽走 ' + _del380PctTxt(sel.takePct) +
          '（' + _del380Money(sel.feesYuan) + '）' : '') +
      (sel.perNetYuan != null
        ? '，每单到手约 ' + _del380Money1(sel.perNetYuan) : '') +
      '。' + (cash == null ? '' : '公司现金眼下 ' + _del380Money(cash) + '。');
  }
  return {
    known: rows.length > 0 && plat.known, day: today,
    dateTxt: _del380Date(today), cashYuan: cash,
    rows: rows.slice(0, P.topRows), allRows: rows,
    storeCount: rows.length,
    selId: sel ? sel.storeId : '', sel: sel,
    chain: sel ? _del380Chain(sel, plat, deliv, cash) : [],
    steps: sel ? {
      negotiate: _del380Step(sel, 'negotiate', today, cash, plat),
      selfpilot: _del380Step(sel, 'selfpilot', today, cash, plat),
    } : null,
    pendingYuan: plat.pendingYuan, pendingCount: plat.pendingCount,
    ownStatus: plat.own ? plat.own.status : '',
    history: review.history, review: review,
    missing: missing, text: text,
  };
}

/* ---------- 大额核对（与其它部门同一道门） ---------- */
function _del380Gate(fee, opts, what) {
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
      _del380Money(fee) + '，没确认之前一分钱不动。',
  };
}
function _del380GateRollback(opts) {
  try {
    if (typeof governanceMajorGateRollback === 'function') {
      governanceMajorGateRollback(opts);
    }
  } catch (e) {}
}
function _del380GateCommit(opts) {
  try {
    if (typeof governanceMajorGateCommit === 'function') {
      governanceMajorGateCommit(opts);
    }
  } catch (e) {}
}
/* 公司现金一处出口：谈抽佣准备与自营试点只从这里走，
 * misc 科目、挂这家店店号。付不出去整笔不动。 */
function _del380PayCompany(total, why, storeId) {
  try {
    return !!(typeof GAME !== 'undefined' && GAME.mut && GAME.mut.money &&
      typeof GAME.mut.money.spend === 'function' &&
      GAME.mut.money.spend(total, why,
        { acct: 'misc', bizRef: { type: 'delivery380', id: storeId },
          memo: why }));
  } catch (e) { return false; }
}

/* ---------- 亲手干预：谈抽佣准备 / 自营配送试点（两步确认） ---------- */
function delivery380Help(storeId, kindName, confirmed, opts) {
  opts = (opts && typeof opts === 'object' && !Array.isArray(opts)) ? opts : {};
  var kind = _del380KindId(kindName);
  if (!kind) {
    return _del380Reject('kind',
      '没认出办哪一件，先选谈抽佣准备还是自营配送试点再办，钱一分没动。');
  }
  var today = _del380Day();
  var view = delivery380View(storeId);
  var row = view.sel;
  var step = view.steps ? view.steps[kind] : null;
  var want = storeId == null ? '' : String(storeId);
  var matched = row && want && row.storeId === want;
  if (!matched || !step || !step.can) {
    return _del380Reject('help',
      matched
        ? row.name + '这一回先办不了：' + step.why + '，钱一分没动。'
        : '没认出这是哪家店，营业中的店里没有这一家，先选一家再办，钱一分没动。',
      { storeId: matched ? row.storeId : want, kind: kind,
        totalYuan: step ? step.totalYuan : 0 });
  }
  if (confirmed !== true) {
    _del380Confirm = kind + ':' + row.storeId;
    _del380SelId = row.storeId;
    return _del380Reject('confirm',
      '真要给' + row.name + '办' + step.kindName + '吗？近三十天平台单 ' +
      row.orders30 + ' 单' +
      (row.sharePct != null ? '、外卖占 ' + _del380PctTxt(row.sharePct) : '') +
      '，平台抽走 ' + _del380Money(row.feesYuan) +
      '（实际抽走 ' + _del380PctTxt(row.takePct) + '），每单到手约 ' +
      _del380Money1(row.perNetYuan) + '。' +
      (kind === 'negotiate'
        ? '把单量、费率、履约材料备齐请人陪谈，材料准备 '
        : '给这家店周边自家点单入口备试点物料与骑手排班补贴，试点物料 ') +
      _del380Money(step.baseYuan) +
      (kind === 'negotiate' ? '、陪谈花费 ' : '、排班补贴 ') +
      _del380Money(step.subYuan) + '，一共 ' +
      _del380Money(step.totalYuan) +
      '，钱从公司现金出。这一笔只记干预本身，不改费率、不开通自家入口、' +
      '不切单、不添单、不记营收；真谈抽佣仍走平台谈判桌，真开通仍走配送那处。' +
      '一个月后回看当时与眼下对照。想好了再确认，什么都还没变。',
      { needConfirm: true, storeId: row.storeId, kind: kind,
        totalYuan: step.totalYuan });
  }
  var gateOpts = {
    confirm: true, founderConfirmed: opts.founderConfirmed === true,
  };
  var gate = _del380Gate(step.totalYuan, gateOpts, '这一回干预');
  if (gate) { _del380Msg = gate.msg; return gate; }
  /* 确认了才落键；办不成把新格收走，整笔零副作用 */
  var hadKey = _del380HasState();
  var st = _del380Ensure();
  var undoKey = function () {
    if (!hadKey) {
      try { delete GAME.state.cross.delivery380; } catch (e) {}
    }
  };
  if (!st) {
    _del380GateRollback(gateOpts);
    return _del380Reject('state', '眼下记不下这一笔，过会儿再试，钱一分没动。');
  }
  /* 动手前再对一遍店与现金，对不上整笔不动 */
  var fresh = delivery380View(row.storeId);
  var freshRow = fresh.sel;
  var freshStep = fresh.steps ? fresh.steps[kind] : null;
  if (!freshRow || freshRow.storeId !== row.storeId ||
      !freshStep || !freshStep.can ||
      freshStep.totalYuan !== step.totalYuan) {
    undoKey();
    _del380GateRollback(gateOpts);
    return _del380Reject('help',
      row.name + '眼下的账和刚才对不上，先不办，钱一分没动。',
      { storeId: row.storeId, kind: kind });
  }
  row = freshRow;
  step = freshStep;
  st = _del380Peek() || st;
  var seq = _del380NextSeq(st);
  var docNo = 'FL-' + _del380Ymd(today) + '-' + String(seq).padStart(3, '0');
  var basis = row.name + '近三十天平台单 ' + row.orders30 + ' 单' +
    (row.sharePct != null ? '、外卖占 ' + _del380PctTxt(row.sharePct) : '') +
    '；平台抽走 ' + _del380Money(row.feesYuan) +
    '（实际抽走 ' + _del380PctTxt(row.takePct) + '），净应收 ' +
    _del380Money(row.netYuan) + '，每单到手约 ' +
    _del380Money1(row.perNetYuan) +
    (row.commissionPct != null
      ? '；' + row.mainPlatformName + '合同费率 ' +
        _del380PctTxt(row.commissionPct) : '') +
    '；亲手办' + step.kindName + '，底钱 ' +
    _del380Money(step.baseYuan) + '、陪谈试点钱 ' +
    _del380Money(step.subYuan) +
    '，钱从公司现金出，费率与单的走法照旧。';
  var why = (kind === 'negotiate' ? '谈抽佣准备 ' : '自营配送试点 ') +
    row.name + '（单号 ' + docNo + '）';
  if (!_del380PayCompany(step.totalYuan, why, row.storeId)) {
    undoKey();
    _del380GateRollback(gateOpts);
    return _del380Reject('settle',
      '这一回的钱没能付出去，干预没办成，钱一分没动，稍后再试。',
      { storeId: row.storeId, kind: kind });
  }
  _del380GateCommit(gateOpts);
  st.seq = Math.max(Math.min(st.seq || 0, 999999999), seq);
  st.entries.unshift({
    id: 'delivery380-' + seq, docNo: docNo, kind: kind,
    kindName: step.kindName,
    storeId: row.storeId, storeName: row.name, city: row.city,
    platformName: row.mainPlatformName,
    ordersBefore: row.orders30, grossBefore: row.grossYuan,
    feesBefore: row.feesYuan, netBefore: row.netYuan,
    takePctBefore: row.takePct, sharePctBefore: row.sharePct,
    perNetBefore: row.perNetYuan,
    commissionPctBefore: row.commissionPct,
    baseYuan: step.baseYuan, subYuan: step.subYuan,
    totalYuan: step.totalYuan,
    day: today, basis: basis, seqNo: seq, verified: true,
  });
  _del380Peek(); /* 照白名单再收一遍，次数与日子现算 */
  _del380Confirm = '';
  _del380SelId = row.storeId;
  try {
    if (typeof feedAdd === 'function') {
      feedAdd('配送管理中心', '配送管理中心',
        '亲手给' + row.name + '办了' + step.kindName + '，花了 ' +
        _del380Money(step.totalYuan) + '（单号 ' + docNo +
        '）；一个月后回看抽佣对照。',
        '经营');
    }
  } catch (e) {}
  _del380Msg = '✓ ' + _del380Date(today) + '，给' + row.name + '办了' +
    step.kindName + '（单号 ' + docNo + '），花了 ' +
    _del380Money(step.totalYuan) + '（底钱 ' +
    _del380Money(step.baseYuan) + '、陪谈试点钱 ' +
    _del380Money(step.subYuan) + '）；' +
    _del380Date(today + _del380Params.reviewDays) +
    '回看当时与眼下对照。同一家店隔三十天再办下一回。';
  return {
    ok: true, docNo: docNo, kind: kind, kindName: step.kindName,
    storeId: row.storeId, storeName: row.name,
    ordersBefore: row.orders30, grossBefore: row.grossYuan,
    feesBefore: row.feesYuan, netBefore: row.netYuan,
    takePctBefore: row.takePct, sharePctBefore: row.sharePct,
    perNetBefore: row.perNetYuan,
    commissionPctBefore: row.commissionPct,
    baseYuan: step.baseYuan, subYuan: step.subYuan,
    totalYuan: step.totalYuan,
    dateTxt: _del380Date(today), basis: basis, msg: _del380Msg,
  };
}
/* 统一动作入口：卡片按钮与别处调用都走这里 */
function delivery380Act(act, arg, confirmed) {
  var kind = _del380KindId(act);
  if (kind) {
    var storeId = arg && typeof arg === 'object' ? arg.storeId : arg;
    return delivery380Help(storeId, kind, confirmed === true,
      { founderConfirmed: confirmed === true });
  }
  return { ok: false, reason: 'act', msg: '这件事先不做，抽佣这串慢慢看。' };
}

/* ---------- 卡片：外卖抽佣怎么传到账上（只看不落键） ---------- */
function _del380BtnStyle(disabled, active) {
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
function _del380HeadStyle() {
  return 'margin-top:10px;font-weight:700;color:#E8C87E;overflow-wrap:anywhere';
}
function _del380SubStyle() {
  return 'opacity:.82;font-size:12px;color:#D8E2DC;overflow-wrap:anywhere';
}
function _del380RowHtml(label, amountTxt, note) {
  return '<div style="box-sizing:border-box;display:flex;flex-wrap:wrap;' +
    'justify-content:space-between;gap:4px 12px;min-width:0;' +
    'padding:4px 0;border-top:1px solid rgba(216,178,106,.28)">' +
    '<span style="flex:1 1 160px;min-width:0;overflow-wrap:anywhere">' +
    _del380Esc(label) +
    (note ? ' <span style="' + _del380SubStyle() + '">' +
      _del380Esc(note) + '</span>' : '') +
    '</span><span style="flex:0 1 auto;min-width:0;text-align:right;' +
    'font-weight:700;overflow-wrap:anywhere;color:#E8C87E">' +
    _del380Esc(amountTxt) + '</span></div>';
}
function delivery380CardHTML() {
  var view = delivery380View();
  var html = '<div class="delivery380-card" style="' +
    'box-sizing:border-box;min-width:0;overflow-wrap:anywhere;' +
    'background:linear-gradient(165deg,rgba(20,36,44,.92),' +
    'rgba(24,42,50,.88) 58%,rgba(18,32,40,.92));' +
    'backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);' +
    'border:1px solid rgba(216,178,106,.45);' +
    'border-left:4px solid #C99A3C;border-radius:16px;' +
    'padding:12px;color:#F3EAD8">';
  html += '<div style="' + _del380SubStyle() + '">' +
    '选一家店看外卖这条钱路：外卖占几成、平台每单抽走多少、每单到手多少、' +
    '和堂食对照、待结款什么时候到账；哪家抽走重，就亲手备材料谈抽佣、' +
    '或给这家店试点自营配送。' +
    '</div>';
  if (_del380Msg) {
    html += '<div role="status" style="margin:6px 0;overflow-wrap:anywhere">' +
      _del380Esc(_del380Msg) + '</div>';
  }
  html += '<div style="margin:6px 0;overflow-wrap:anywhere">' +
    _del380Esc(view.text) + '</div>';
  html += '<div style="' + _del380HeadStyle() + '">▲ 哪家店被抽走最多</div>';
  if (!view.rows.length) {
    html += '<div style="' + _del380SubStyle() + ';padding:2px 0">' +
      '眼下没有营业中的店，这里先空着，暂无不编。</div>';
  }
  view.rows.forEach(function (row) {
    var active = row.storeId === view.selId;
    html += '<div style="box-sizing:border-box;min-width:0;padding:5px 0;' +
      'border-top:1px solid rgba(216,178,106,.28)">';
    html += _del380RowHtml(
      (row.sharePct != null && row.sharePct >= 40 ? '▲ ' : '● ') + row.name,
      row.feesYuan != null && row.orders30
        ? '抽走 ' + _del380Money(row.feesYuan)
        : '抽走暂缺',
      [row.city + (row.zone ? '·' + row.zone : ''),
       row.sharePct != null ? '外卖占 ' + _del380PctTxt(row.sharePct) : '',
       row.orders30 != null ? '近三十天 ' + row.orders30 + ' 单' : '',
       row.takePct != null ? '实际抽走 ' + _del380PctTxt(row.takePct) : '',
       row.perNetYuan != null
         ? '每单到手约 ' + _del380Money1(row.perNetYuan) : '',
       row.lastDay ? '上回' + row.lastTxt + '办过' +
         (row.nextTxt ? '，' + row.nextTxt + '之后再办' : '') : '',
      ].filter(Boolean).join('；'));
    html += '<button type="button" data-del380-act="sel|' +
      _del380Esc(encodeURIComponent(row.storeId)) +
      '" aria-pressed="' + (active ? 'true' : 'false') + '" style="' +
      _del380BtnStyle(false, active) + '">' +
      (active ? '● 正在看这家店' : '◆ 看这家店') + ' · ' +
      _del380Esc(row.name) + '</button>';
    html += '</div>';
  });
  /* 选中店的完整链条 */
  if (view.sel) {
    html += '<div style="' + _del380HeadStyle() + '">☰ ' +
      _del380Esc(view.sel.name) + '这一串</div>';
    view.chain.forEach(function (s) {
      html += _del380RowHtml(s.label, s.value, '');
      html += '<div style="' + _del380SubStyle() + ';padding:2px 0">' +
        _del380Esc(s.text) + '</div>';
    });
  }
  view.missing.forEach(function (m) {
    html += '<div style="' + _del380SubStyle() + ';padding:2px 0">' +
      _del380Esc(m) + '</div>';
  });
  /* 亲手干预 */
  if (view.sel && view.steps) {
    var sel = view.sel;
    html += '<div style="' + _del380HeadStyle() + '">¥ 亲手干预 · ' +
      _del380Esc(sel.name) + '</div>';
    html += '<div style="margin:4px 0;overflow-wrap:anywhere">' +
      '钱从公司现金出；这一笔只记干预本身，不改费率、不开通自家入口、' +
      '不切单、不添单，一个月后回看当时与眼下对照。' +
      '</div>';
    _del380Kinds.forEach(function (kind) {
      var step = view.steps[kind];
      var confirming = _del380Confirm === kind + ':' + sel.storeId;
      html += '<div style="display:flex;flex-wrap:wrap;min-width:0">';
      if (confirming) {
        html += '<span style="flex:1 1 220px;min-width:0;margin:4px 0;' +
          'overflow-wrap:anywhere">真要办' + step.kindName + '吗？一共 ' +
          _del380Money(step.totalYuan) + '，钱从公司现金出。</span>';
        html += '<button type="button" data-del380-act="yes|' + kind + '|' +
          _del380Esc(encodeURIComponent(sel.storeId)) + '" style="' +
          _del380BtnStyle(false, true) + '">¥ 就这样办</button>';
        html += '<button type="button" data-del380-act="no" style="' +
          _del380BtnStyle(false, false) + '">✦ 再想想</button>';
      } else {
        html += '<button type="button" data-del380-act="ask|' + kind + '|' +
          _del380Esc(encodeURIComponent(sel.storeId)) + '"' +
          (step.can ? '' : ' disabled') + ' style="' +
          _del380BtnStyle(!step.can, false) + '">¥ ' + step.kindName +
          ' · ' + _del380Money(step.totalYuan) + '</button>';
      }
      html += '</div>';
      html += '<div style="' + _del380SubStyle() + ';padding:2px 0">' +
        step.kindName + '，底钱 ' + _del380Money(step.baseYuan) +
        '、陪谈试点钱 ' + _del380Money(step.subYuan) + '；' +
        _del380Esc(step.why) + '。</div>';
    });
  }
  /* 一个月回看 */
  html += '<div style="' + _del380HeadStyle() + '">☰ 一个月回看</div>';
  html += '<div style="margin:4px 0;overflow-wrap:anywhere">' +
    _del380Esc(view.review.text) + '</div>';
  view.history.slice(0, 6).forEach(function (e) {
    html += '<div style="' + _del380SubStyle() + ';padding:2px 0">' +
      _del380Esc(e.text) + '</div>';
  });
  html += '</div>';
  return html;
}
function delivery380Bind(root, rerender) {
  if (!root || !root.querySelectorAll) return;
  var done = function (m) {
    _del380Msg = m || '';
    if (typeof rerender === 'function') rerender();
    else if (root) { root.innerHTML = delivery380CardHTML(); delivery380Bind(root); }
  };
  root.querySelectorAll('[data-del380-act]').forEach(function (b) {
    if (b._del380Bound) return; /* 同一按钮绑两次会点一次办两遍 */
    b._del380Bound = true;
    b.addEventListener('click', function () {
      var act = String(b.getAttribute('data-del380-act') || '');
      var parts = act.split('|');
      var r = null;
      var decode = function (v) {
        try { return decodeURIComponent(v || ''); } catch (e) { return v || ''; }
      };
      if (parts[0] === 'sel') {
        _del380SelId = decode(parts[1]);
        _del380Confirm = '';
        done('');
        return;
      } else if (parts[0] === 'ask') {
        r = delivery380Help(decode(parts[2]), parts[1]);
        if (!r || !r.needConfirm) _del380Confirm = '';
      } else if (parts[0] === 'yes') {
        r = delivery380Help(decode(parts[2]), parts[1], true,
          { founderConfirmed: true });
        _del380Confirm = '';
      } else if (act === 'no') {
        _del380Confirm = '';
        done('先不办，钱还留在公司现金里，外卖照常走平台。');
        return;
      }
      done(r && r.msg);
    });
  });
}
/* 总部总览挂载：整张卡摆到眼前，办完事重画。 */
function delivery380Mount(el, rerender) {
  if (!el || typeof document === 'undefined' || !document.createElement) return false;
  var card = document.createElement('div');
  card.className = 'miniCard glass';
  card.style.marginBottom = '12px';
  card.innerHTML = '<h4>外卖抽佣怎么传到账上</h4><div id="delivery380CardBox"></div>';
  el.appendChild(card);
  var box = card.querySelector ? card.querySelector('#delivery380CardBox') : null;
  if (!box) return false;
  var draw = function () {
    box.innerHTML = delivery380CardHTML();
    delivery380Bind(box, typeof rerender === 'function' ? rerender : draw);
  };
  draw();
  return true;
}
/* ================= 外卖抽佣怎么传到账上结束 v3.80 ================= */
