/* ================= 新店开业怎么分走老店的客（sandbox/cannibal379.js）v3.79 =================
 * 跨系统完整链一步：近九十天新开或正在筹开的店，与同
 * 城离它最近的老店摆成一对——两店隔多远、是不是同一
 * 商圈，老店开业前后客流与营收各是多少（同口径对照），
 * 有没有人被抽调过去，新店营收、老店减少额、集团净增
 * 拆开看，分清真增量与内部转移；新店店长、老店店长、
 * 区域经理各站在哪一环，开店的机会成本（分走老店的客
 * 对占住商圈不让同行进来）摆清。老板亲手二选一：给老
 * 店做差异化招牌菜推广，或给两店办错峰时段活动，钱真
 * 从公司现金出、留单号凭证；两周后回看两店对照。
 *   ① 链条只读现账：新店与筹开读门店名单（开业日子、
 *      城市、商圈、坐标、店长、店员、日营收）与筹开项
 *      目账（只窥原格，绝不调会补种子的入口）；距离照
 *      两店坐标现算，坐标缺了明说暂缺、只摆同城同商圈
 *      与否；开业前后营收读挂店号的营收流水、客流读
 *      这段日子记下的到店账，前后各取十四天同口径日
 *      均，记下的日子太少就明说暂缺，不另造分流系数、
 *      不拿寻常数冒充。员工抽调只认借调记录与流水里
 *      写着借调抽调的笔，账上没记从哪家抽就照实说。
 *      同行多少只窥竞争那本账原格，账不在场明说暂缺。
 *      近九十天没有新开也没有筹开的店，就明说暂无，
 *      不编一对出来；没受影响的城市不跟着变。
 *   ② 集团净增拆解只做对照：新店开业后日均营收、老
 *      店前后日均变化、两店合计日均变化摆在一起；老
 *      店减少额与新店日均里较小的那截，是内部转移最
 *      多可能占的数，话说在明处——这是上限对照，不
 *      是认定客人就是从老店走过去的，天气、季节、同
 *      行动静都可能在里面，只对照不归因。
 *   ③ 亲手干预两件，选一件办：老店差异化招牌菜推广
 *      （试吃物料与宣传各一截），或两店错峰时段活动
 *      （时段物料与宣传各一截）。先问一句、确认了才
 *      真办。钱只从公司现金一处出（misc 科目、挂这一
 *      对店），单号凭证留一笔。效果只记在这一笔记录
 *      里：办时两店日营收、到店客流、相距多远、净增
 *      对照各是多少，往后回看与眼下对照。不造任何好
 *      处：不添来客、不记营收、不改评分与店员，同一
 *      份好处不在两处算；没被选中的店对一分一毫不动。
 *   ④ 防重复花钱：同一对店隔二十一天再办下一回（两
 *      件合算冷却）。新店还没开业、同城没有老店、两
 *      店离得太远不在一个商圈、两店营收账暂缺、现金
 *      不够，整笔不动并明说为什么。大额另过既有重大
 *      事项核对，没确认之前一分钱不动。
 *   ⑤ 两周回看只读现账：每笔记录办时两店读数对眼下
 *      同一对店读数，满没满两周、哪天回看摆明；近两
 *      周与再往前两周办过几回、共花多少对照。只看变
 *      化、不把变化都算到这一笔头上。不另记一份账。
 * 状态挂 GAME.state.cross.cannibal379（随全量克隆进存
 * 档，格式仍为 1），懒种子：只看卡、看链条、选店对都
 * 不落键，第一次真确认干预才落键；旧档没有这一格照常
 * 打开，开局零变化。读档清洗只认白名单字段：记录须种
 * 类对、两店店号样子对且不是同一家、底钱与物料宣传钱
 * 照规矩重算对平、单号样子对且单号里的日子与记录日子
 * 对得上、日子不在往后，重复单号只留一笔；先按日子新
 * 旧排好再留最近六十笔，公司流水里对得上凭证的先留，
 * 假记录挤不掉真记录；同一对店挨得比二十一天还近的后
 * 到记录不留；每对店上回日子与次数一律由留下的记录现
 * 算，单独塞进来的假日子不算数、堵不了真干预。文案只
 * 写游戏世界里的事，日期一律年月日，按钮不小于 44px、
 * 带字带形，深玻璃面板浮在城市之上；行与按钮都能折
 * 行、不写死不换行，窄处也不重叠不裁切。
 * 集成（集成组）：
 *   - 拼版清单加本文件一块，并同步 twin 仓库 sandbox/
 *     镜像再拼版；排在 expand.js、org-region-ops.js 之
 *     后（筹开账与区域经理都守卫读取，未拼入也不报
 *     错：读不到明说暂缺）。区块头尾标记见文件首尾两
 *     行；加块时同步把前一区块的 end 改成本文件区块
 *     头，本文件区块 end 写后一区块头；
 *   - 挂载：总部总览 hq.js 里加独立容器 cannibal379Box，
 *     再 cannibal379Mount(容器) 一行（第二个参数可给整
 *     页重画回调，不给则卡内自重画）；或
 *     cannibal379CardHTML() 摆卡 + cannibal379Bind(root,
 *     rerender) 绑按钮；
 *   - 读档后调 cannibal379Restore(存档里的
 *     cross.cannibal379，旧档传 undefined 清残留），与
 *     people378Restore 同处调用，save.js 照同法加一行
 *     cannibal379（函数不在场时走 _saveForceSubkey 兜
 *     底）。只读看现状调 cannibal379View()（可传店对键
 *     「新店号|老店号」或新店号选一对）。动作入口：
 *     cannibal379Help(店对键, 'signature'|'stagger') 先
 *     问一句、cannibal379Help(店对键, 种类, true) 确认
 *     真办，或统一走 cannibal379Act('signature'|
 *     'stagger', 店对键, confirmed)。
 * 函数名查重：cannibal379 / _can379 前缀在 sandbox 内
 * 无重名（2026-12-17 grep 核过，node_modules 除外）。 */
var _can379Params = {
  windowDays: 90,         /* 近这么多天新开或筹开的店才摆进来 */
  compareDays: 14,        /* 开业前后各取这么多天同口径对照 */
  coolDays: 21,           /* 同一对店隔这么久再办下一回 */
  reviewDays: 14,         /* 两周回看：近两周对再往前两周 */
  entryCap: 60,           /* 干预记录留最近这么多笔 */
  nearKm: 8,              /* 两店远过这条线不在一个商圈，不花这笔钱 */
  signature: { baseYuan: 1800, subYuan: 1800 },
  stagger: { baseYuan: 1400, subYuan: 1400 },
  topRows: 8,             /* 卡上摆离得最近的这么多对店 */
};
var _can379Kinds = ['signature', 'stagger'];
var _can379KindNames = {
  signature: '老店差异化招牌菜推广',
  stagger: '两店错峰时段活动',
};
var _can379SelKey = '';   /* 卡上点选的店对，只存页面变量 */
var _can379Msg = '';
var _can379Confirm = '';  /* 先问一句时记下种类与店对，只记在眼前 */

/* ---------- 小工具 ---------- */
function _can379Esc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
  });
}
function _can379Num(v, lo, hi, dft) {
  var n = +v;
  if (!isFinite(n)) return dft;
  return Math.max(lo, Math.min(hi, n));
}
function _can379Round1(n) { return Math.round((+n || 0) * 10) / 10; }
function _can379Day() {
  try {
    var d = +GAME.state.time.day;
    if (isFinite(d) && d >= 1 && d <= 100000) return Math.floor(d);
  } catch (e) {}
  try { return (typeof gDay !== 'undefined' && isFinite(+gDay)) ? Math.floor(+gDay) : 214; }
  catch (e) { return 214; }
}
/* 日历锚点：第 1 天 = 2026年5月4日（store.js 唯一来源） */
function _can379Date(day) {
  try { if (typeof fmtDate === 'function') return fmtDate(day); } catch (e) {}
  var dt = new Date(2026, 4, 4 + (Math.floor(day) - 1));
  return dt.getFullYear() + '年' + (dt.getMonth() + 1) + '月' + dt.getDate() + '日';
}
function _can379Ymd(day) {
  var dt = new Date(2026, 4, 4 + (Math.floor(day) - 1));
  try { if (typeof gameDate === 'function') dt = gameDate(day); } catch (e) {}
  return dt.getFullYear() + String(dt.getMonth() + 1).padStart(2, '0') +
    String(dt.getDate()).padStart(2, '0');
}
function _can379Money(yuan) {
  var n = Math.round(+yuan || 0);
  return (n < 0 ? '-¥' : '¥') + Math.abs(n).toLocaleString('zh-CN');
}
function _can379State() {
  try {
    return (typeof GAME !== 'undefined' && GAME && GAME.state &&
      typeof GAME.state === 'object') ? GAME.state : null;
  } catch (e) { return null; }
}
function _can379IsObj(v) { return !!v && typeof v === 'object' && !Array.isArray(v); }
/* 账上读到的数：是有限非负数才认，读不到返回 null（暂缺，不编） */
function _can379ReadNum(v, cap) {
  var n = +v;
  if (v == null || !isFinite(n) || n < 0) return null;
  return Math.min(n, cap == null ? 1000000000000 : cap);
}
function _can379Cash() {
  var st = _can379State();
  var c = st && st.money ? st.money.cash : null;
  return (typeof c === 'number' && isFinite(c)) ? c : null;
}
function _can379Reject(reason, msg, extra) {
  var r = { ok: false, reason: reason, msg: msg };
  if (extra) Object.keys(extra).forEach(function (k) { r[k] = extra[k]; });
  _can379Msg = msg;
  return r;
}
function _can379KindId(v) {
  if (_can379Kinds.indexOf(v) >= 0) return v;
  var hit = null;
  _can379Kinds.forEach(function (k) {
    if (_can379KindNames[k] === v) hit = k;
  });
  return hit;
}
function _can379Cost(kind) {
  var kp = _can379Params[kind];
  return { baseYuan: kp.baseYuan, subYuan: kp.subYuan,
    totalYuan: kp.baseYuan + kp.subYuan };
}
function _can379BadId(id) {
  return id == null || String(id) === '' || String(id) === '__proto__' ||
    String(id) === 'constructor' || String(id) === 'prototype' ||
    String(id).indexOf('|') >= 0;
}
function _can379Stores() {
  var st = _can379State();
  var list = st && _can379IsObj(st.stores) && Array.isArray(st.stores.list)
    ? st.stores.list : [];
  return list.filter(function (s) {
    return _can379IsObj(s) && !_can379BadId(s.id);
  }).slice(0, 1000);
}
function _can379StoreById(id) {
  var found = null;
  _can379Stores().forEach(function (s) {
    if (String(s.id) === String(id)) found = s;
  });
  return found;
}
function _can379Open(store) {
  return !!store && (!store.status || store.status === '营业中');
}
function _can379PrepStatus(store) {
  return !!store && ['筹建中', '装修中', '筹备中'].indexOf(store.status) >= 0;
}
/* 开业日子：先认 openDay，再认 open 写着的年月日；都认
 * 不出返回 null，不拿别的店的日子冒充。 */
function _can379OpenDay(store, today) {
  var d = Math.round(_can379Num(store && store.openDay, 0, 100000, 0));
  if (d >= 1 && d <= today) return d;
  var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String((store && store.open) || ''));
  if (!m) return null;
  var ms = Date.UTC(+m[1], +m[2] - 1, +m[3]) - Date.UTC(2026, 4, 4);
  var day = Math.round(ms / 86400000) + 1;
  return (day >= 1 && day <= today) ? day : null;
}
/* 两店相距：坐标都在才算，缺一头返回 null 明说暂缺 */
function _can379DistKm(a, b) {
  var lat1 = +a.lat, lng1 = +a.lng, lat2 = +b.lat, lng2 = +b.lng;
  if (!isFinite(lat1) || !isFinite(lng1) || !isFinite(lat2) || !isFinite(lng2)) {
    return null;
  }
  if (Math.abs(lat1) > 90 || Math.abs(lat2) > 90 ||
      Math.abs(lng1) > 180 || Math.abs(lng2) > 180) return null;
  var rad = Math.PI / 180;
  var dLat = (lat2 - lat1) * rad, dLng = (lng2 - lng1) * rad;
  var h = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1 * rad) * Math.cos(lat2 * rad) *
    Math.sin(dLng / 2) * Math.sin(dLng / 2);
  return _can379Round1(6371 * 2 * Math.asin(Math.min(1, Math.sqrt(h))));
}

/* ---------- 状态：懒种子只看不落键、坏档清洗 ---------- */
function _can379HasState() {
  try {
    return !!(typeof GAME !== 'undefined' && GAME.state && GAME.state.cross &&
      GAME.state.cross.cannibal379 &&
      typeof GAME.state.cross.cannibal379 === 'object' &&
      !Array.isArray(GAME.state.cross.cannibal379));
  } catch (e) { return false; }
}
function _can379Blank(today) {
  var pairs = {};
  try { Object.setPrototypeOf(pairs, null); } catch (e) {}
  var news = {};
  try { Object.setPrototypeOf(news, null); } catch (e) {}
  return { v: 1, seq: 0, engagedDay: today, pairs: pairs, news: news,
    entries: [] };
}
/* 下一张单号的序号：至多九位，旧记录序号顶到上限时挑
 * 一个眼下没占用的小序号，单号样子始终认得出。 */
function _can379NextSeq(st0) {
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
 * 上，摘要是干预出口写下的那句，还认得出哪一对店、哪
 * 一件；清洗留记录时这类先留。流水整本扫。 */
function _can379JournalVerified() {
  var hits = [];
  var st = _can379State();
  var journal = st && st.money ? st.money.journal : null;
  if (!Array.isArray(journal)) return hits;
  journal.forEach(function (e) {
    if (!e || typeof e !== 'object') return;
    var memo = String(e.memo || '');
    var kind = memo.indexOf('老店招牌菜推广 ') === 0 ? 'signature'
      : memo.indexOf('两店错峰活动 ') === 0 ? 'stagger' : '';
    if (!kind) return;
    var m = /FL-(\d{8})-(\d{3,9})(?!\d)/.exec(memo);
    if (!m) return;
    var biz = (e.bizRef && typeof e.bizRef === 'object' &&
      !Array.isArray(e.bizRef)) ? e.bizRef : null;
    if (!biz || biz.type !== 'cannibal379' || biz.id == null) return;
    hits.push({
      docNo: m[0], kind: kind,
      day: Math.floor(_can379Num(e.day, 0, 100000, 0)),
      amountYuan: Math.round(-_can379Num(e.amountC, -10000000000000, 0, 0) / 100),
      bizId: String(biz.id),
    });
  });
  return hits;
}
/* 流水覆盖得到这天没有：总账在场且这天没被滚动淘汰，
 * 真办过的必在流水里留凭证；对不上凭证的记录是假的，
 * 不留、不设冷却（照信用那张卡原账对不上的口径）。总
 * 账不在场或这天已被淘汰，验不了，不拿它卡记录。 */
function _can379JournalCovered(day) {
  var st = _can379State();
  var money = st && _can379IsObj(st.money) ? st.money : null;
  if (!money || !Array.isArray(money.journal)) return false;
  try {
    if (typeof LEDGER === 'undefined' || !LEDGER ||
        typeof LEDGER.post !== 'function') return false;
  } catch (e) { return false; }
  var dropped = +money.journalDroppedDay;
  return !(isFinite(dropped) && dropped >= day);
}
/* 办时两店读数：读不到记 null，清洗时逐格验范围，假格
 * 子整笔不留。净增对照可正可负，单独一格。 */
function _can379SnapField(o, key, cap, round1) {
  if (o[key] == null) return null;
  var n = _can379Num(o[key], -1, cap, -1);
  if (!(n >= 0)) return undefined;
  return round1 ? _can379Round1(n) : Math.round(n);
}
function _can379SnapSigned(o, key, cap) {
  if (o[key] == null) return null;
  var n = +o[key];
  if (!isFinite(n) || Math.abs(n) > cap) return undefined;
  return Math.round(n);
}
/* 坏档清洗：只认白名单字段。记录须种类对、两店店号样
 * 子对且不是同一家、底钱与物料宣传钱照规矩重算正好对
 * 平、单号样子对且单号里的日子与记录日子对得上、日子
 * 不在往后。合格记录先全筛出来再排新旧截断，前面堆多
 * 少垃圾也挤不掉真记录；重复单号在流水验真排序之后才
 * 去重，同单号优先留流水对得上的那笔。同一对店挨得比
 * 二十一天还近的后到记录不留；每对店上回日子与次数由
 * 留下的记录现算，单独塞的假日子不算数。只清洗已有状
 * 态，不给旧档添格。 */
function _can379Clean(st) {
  if (!st || typeof st !== 'object' || Array.isArray(st)) return null;
  var today = _can379Day();
  var P = _can379Params;
  var hits = _can379JournalVerified();
  var entries = [];
  (Array.isArray(st.entries) ? st.entries : [])
    .forEach(function (o) {
      if (!o || typeof o !== 'object' || Array.isArray(o)) return;
      var kind = _can379KindId(o.kind);
      if (!kind || _can379BadId(o.newId) || _can379BadId(o.oldId)) return;
      if (String(o.newId) === String(o.oldId)) return;
      var cost = _can379Cost(kind);
      if (Math.round(_can379Num(o.baseYuan, 0, 1e12, 0)) !== cost.baseYuan ||
          Math.round(_can379Num(o.subYuan, 0, 1e12, 0)) !== cost.subYuan ||
          Math.round(_can379Num(o.totalYuan, 0, 1e12, 0)) !== cost.totalYuan) return;
      var newRev = _can379SnapField(o, 'newRevBefore', 100000000, false);
      var oldRev = _can379SnapField(o, 'oldRevBefore', 100000000, false);
      var newArr = _can379SnapField(o, 'newArrBefore', 1000000, false);
      var oldArr = _can379SnapField(o, 'oldArrBefore', 1000000, false);
      var dist = _can379SnapField(o, 'distKmBefore', 200, true);
      var net = _can379SnapSigned(o, 'netDailyBefore', 100000000);
      if (newRev === undefined || oldRev === undefined ||
          newArr === undefined || oldArr === undefined ||
          dist === undefined || net === undefined) return;
      var day = Math.round(_can379Num(o.day, 0, 100000, 0));
      if (!(day >= 1) || day > today) return;
      var docNo = String(o.docNo || '');
      var m = /^FL-(\d{8})-(\d{3,9})$/.exec(docNo);
      if (!m || m[1] !== _can379Ymd(day)) return;
      entries.push({
        id: 'cannibal379-' + (+m[2]), docNo: docNo, kind: kind,
        kindName: _can379KindNames[kind],
        pairKey: String(o.newId) + '|' + String(o.oldId),
        newId: String(o.newId), oldId: String(o.oldId),
        newName: String(o.newName || '新店').slice(0, 60),
        oldName: String(o.oldName || '老店').slice(0, 60),
        city: String(o.city || '').slice(0, 20),
        newRevBefore: newRev, oldRevBefore: oldRev,
        newArrBefore: newArr, oldArrBefore: oldArr,
        distKmBefore: dist, netDailyBefore: net,
        baseYuan: cost.baseYuan, subYuan: cost.subYuan,
        totalYuan: cost.totalYuan,
        day: day, basis: String(o.basis || '').slice(0, 240),
        seqNo: +m[2], verified: false,
      });
    });
  /* 公司流水一笔只认一笔记录：认领绑流水上的 bizRef
   * （店对对上）加单号、日子、金额、摘要里的种类，假
   * 记录换一对店、换个种类抢不到真记录那笔流水；认领
   * 次序按记录内容定死，不靠存档里摆的先后。 */
  entries.slice().sort(function (a, b) {
    if (a.seqNo !== b.seqNo) return a.seqNo - b.seqNo;
    var ja = JSON.stringify(a), jb = JSON.stringify(b);
    return ja < jb ? -1 : ja > jb ? 1 : 0;
  }).forEach(function (e) {
    for (var i = 0; i < hits.length; i++) {
      if (hits[i].docNo === e.docNo && hits[i].day === e.day &&
          hits[i].amountYuan === e.totalYuan &&
          hits[i].bizId === e.pairKey && hits[i].kind === e.kind) {
        hits.splice(i, 1);
        e.verified = true;
        break;
      }
    }
  });
  /* 流水覆盖得到却对不上凭证的假记录整笔不留，不设冷
   * 却堵真干预；流水验不了的旧记录照留。 */
  entries = entries.filter(function (e) {
    return e.verified || !_can379JournalCovered(e.day);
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
  /* 截断先保每一对与每家新店各自最近一笔且这部分不受
   * 上限截：记录再多也挤不掉上回办理的日子、让冷却提
   * 前失效；其余记录再照上限补。冷却同时认新店：同一
   * 家新店换一家老店配对，也隔满日子再办。 */
  var latestByKey = Object.create(null);
  entries.forEach(function (e) {
    [e.pairKey, 'new:' + e.newId].forEach(function (key) {
      var cur = latestByKey[key];
      if (!cur || e.day > cur.day ||
          (e.day === cur.day && e.seqNo > cur.seqNo)) {
        latestByKey[key] = e;
      }
    });
  });
  var kept = [];
  Object.keys(latestByKey).forEach(function (k) {
    if (kept.indexOf(latestByKey[k]) < 0) kept.push(latestByKey[k]);
  });
  entries.forEach(function (e) {
    if (kept.length >= P.entryCap || kept.indexOf(e) >= 0) return;
    var clash = kept.some(function (k) {
      return (k.pairKey === e.pairKey || k.newId === e.newId) &&
        Math.abs(k.day - e.day) < P.coolDays;
    });
    if (!clash) kept.push(e);
  });
  entries = kept;
  entries.sort(function (a, b) {
    if (b.day !== a.day) return b.day - a.day;
    return b.seqNo - a.seqNo;
  });
  var pairRecs = {};
  try { Object.setPrototypeOf(pairRecs, null); } catch (e) {}
  var newRecs = {};
  try { Object.setPrototypeOf(newRecs, null); } catch (e) {}
  var seq = 0;
  entries.forEach(function (e) {
    seq = Math.max(seq, e.seqNo);
    var rec = pairRecs[e.pairKey] ||
      (pairRecs[e.pairKey] = { pairKey: e.pairKey, lastDay: 0, count: 0 });
    rec.count++;
    if (e.day > rec.lastDay) rec.lastDay = e.day;
    var nrec = newRecs[e.newId] ||
      (newRecs[e.newId] = { newId: e.newId, lastDay: 0, count: 0 });
    nrec.count++;
    if (e.day > nrec.lastDay) nrec.lastDay = e.day;
  });
  return {
    v: 1, seq: seq,
    engagedDay: Math.min(today,
      Math.round(_can379Num(st.engagedDay, 0, 100000, 0))),
    pairs: pairRecs, news: newRecs, entries: entries,
  };
}
function _can379Peek() {
  if (!_can379HasState()) return null;
  try {
    var clean = _can379Clean(GAME.state.cross.cannibal379);
    if (clean) GAME.state.cross.cannibal379 = clean;
    return clean;
  } catch (e) { return null; }
}
function _can379Ensure() {
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return null;
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object' ||
      Array.isArray(GAME.state.cross)) {
    GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  if (!_can379HasState()) GAME.state.cross.cannibal379 = _can379Blank(_can379Day());
  return _can379Peek();
}
/* 读档后以存档为准：传存档里的 cannibal379，旧档传
 * undefined 删掉残留，不串档。 */
function cannibal379Restore(saved) {
  if (arguments.length === 0) return _can379Peek();
  _can379Msg = ''; _can379Confirm = ''; _can379SelKey = '';
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return null;
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object' ||
      Array.isArray(GAME.state.cross)) {
    GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  if (saved && typeof saved === 'object' && !Array.isArray(saved)) {
    GAME.state.cross.cannibal379 =
      _can379Clean(JSON.parse(JSON.stringify(saved)));
  } else {
    delete GAME.state.cross.cannibal379;
  }
  return _can379Peek();
}

/* ---------- 读现账（只读，不落键、不替别家的账落键） ---------- */
/* 一段日子里挂店号的营收流水日均：只认门店与外卖营收
 * 科目。流水不在场、记下的日子太少或占不满半段，返回
 * null 明说暂缺，不拿一两天的数冒充一段日子。 */
function _can379RevWindow(storeId, fromDay, toDay) {
  var st = _can379State();
  var journal = st && st.money ? st.money.journal : null;
  if (!Array.isArray(journal) || toDay < fromDay) return null;
  var totalC = 0, days = Object.create(null), recorded = 0;
  journal.forEach(function (e) {
    if (!e || typeof e !== 'object') return;
    if (e.acct !== 'rev_store' && e.acct !== 'rev_dlv') return;
    var biz = _can379IsObj(e.bizRef) ? e.bizRef : null;
    if (!biz || String(biz.id) !== String(storeId)) return;
    var day = Math.round(_can379Num(e.day, 0, 100000, 0));
    if (day < fromDay || day > toDay) return;
    var amt = _can379Num(e.amountC, 0, 10000000000000, 0);
    if (!(amt > 0)) return;
    totalC += amt;
    if (!days[day]) { days[day] = true; recorded++; }
  });
  var span = toDay - fromDay + 1;
  if (recorded < Math.min(3, span) || recorded * 2 < span) return null;
  /* 日均除区间天数：缺记的日子也算进分母，不把日均抬高 */
  return { dailyYuan: Math.round(totalC / 100 / span),
    totalYuan: Math.round(totalC / 100), recorded: recorded, span: span };
}
/* 一段日子里记下的到店客流日均：没有这本账或记下的日
 * 子太少，返回 null 明说暂缺。 */
function _can379ArrWindow(storeId, fromDay, toDay) {
  try {
    var st = _can379State();
    var cust = st && _can379IsObj(st.sim2) ? st.sim2.cust : null;
    var stats = cust && _can379IsObj(cust.dayStats) ? cust.dayStats : null;
    if (!stats || toDay < fromDay) return null;
    var total = 0, recorded = 0;
    for (var d = fromDay; d <= toDay; d++) {
      var ds = stats[d] && stats[d][storeId];
      var arrived = ds ? _can379ReadNum(ds.arrived, 1000000) : null;
      if (arrived == null) continue;
      total += arrived;
      recorded++;
    }
    var span = toDay - fromDay + 1;
    if (recorded < Math.min(3, span) || recorded * 2 < span) return null;
    return { daily: Math.round(total / span), recorded: recorded, span: span };
  } catch (e) { return null; }
}
/* 眼下到店客流：这两天记下的才算，没有返回 null */
function _can379ArrNow(storeId, today) {
  try {
    var st = _can379State();
    var cust = st && _can379IsObj(st.sim2) ? st.sim2.cust : null;
    var stats = cust && _can379IsObj(cust.dayStats) ? cust.dayStats : null;
    if (!stats) return null;
    var day = stats[today] && stats[today][storeId] ? today
      : stats[today - 1] && stats[today - 1][storeId] ? today - 1 : null;
    if (day == null) return null;
    var arrived = _can379ReadNum(stats[day][storeId].arrived, 1000000);
    return arrived == null ? null : Math.round(arrived);
  } catch (e) { return null; }
}
function _can379RevNow(store) {
  var ld = _can379IsObj(store.lastDay) ? store.lastDay : {};
  var now = _can379ReadNum(store.revenue, 100000000);
  var last = _can379ReadNum(ld.revenue, 100000000);
  var v = now == null ? last : now;
  return v == null ? null : Math.round(v);
}
/* 员工有没有被抽调：只认借调记录与流水里写着借调抽调
 * 的笔。只窥各家记录原样，不替人家清洗、不落键；账上
 * 没记从哪家抽，就照实说没记。 */
function _can379StaffMove(pair, today) {
  var st = _can379State();
  var cross = st && _can379IsObj(st.cross) ? st.cross : null;
  var fromDay = pair.openDay ? pair.openDay - 7 : today - 90;
  var borrowNew = 0, borrowOld = 0;
  var box = cross && _can379IsObj(cross.storecrew344)
    ? cross.storecrew344 : null;
  var rounds = box && Array.isArray(box.rounds) ? box.rounds.slice(0, 200) : [];
  rounds.forEach(function (r) {
    if (!_can379IsObj(r) || r.kind !== 'borrow') return;
    var start = Math.round(_can379Num(r.startDay, 0, 100000, 0));
    if (!(start >= fromDay && start <= today)) return;
    if (String(r.storeId) === String(pair.newId)) borrowNew++;
    if (pair.oldId != null && String(r.storeId) === String(pair.oldId)) borrowOld++;
  });
  var journalHits = 0;
  var journal = st && st.money ? st.money.journal : null;
  if (Array.isArray(journal)) {
    journal.forEach(function (e) {
      if (!e || typeof e !== 'object') return;
      var memo = String(e.memo || '');
      if (memo.indexOf('借调') < 0 && memo.indexOf('抽调') < 0 &&
          memo.indexOf('调店') < 0) return;
      var biz = _can379IsObj(e.bizRef) ? e.bizRef : null;
      if (!biz) return;
      if (String(biz.id) !== String(pair.newId) &&
          (pair.oldId == null || String(biz.id) !== String(pair.oldId))) return;
      var day = Math.round(_can379Num(e.day, 0, 100000, 0));
      if (day >= fromDay && day <= today) journalHits++;
    });
  }
  if (!borrowNew && !borrowOld && !journalHits) {
    return { known: false, borrowNew: 0, borrowOld: 0, journalHits: 0,
      text: '员工有没有从老店抽调到新店，账上没认到借调抽调的记录，暂缺不编；' +
        '两店店员眼下各记着多少摆在上面，人数对不上也先不硬说是谁调过去的。' };
  }
  var parts = [];
  if (borrowNew) parts.push('新店开业前后办过 ' + borrowNew + ' 回跨店借调支援');
  if (borrowOld) parts.push('老店这段日子办过 ' + borrowOld + ' 回跨店借调支援');
  if (journalHits) parts.push('流水里认到 ' + journalHits + ' 笔写着借调抽调的花费');
  return { known: true, borrowNew: borrowNew, borrowOld: borrowOld,
    journalHits: journalHits,
    text: parts.join('；') +
      '。账上没记人是从哪家店抽的，是不是老店的人去了新店，先不硬认。' };
}
/* 同城同商圈同行多少：只窥竞争那本账原格，账不在场或
 * 样子认不出返回 null 明说暂缺，绝不替它补种子。 */
function _can379Rivals(city, zone) {
  var st = _can379State();
  var rivals = st && _can379IsObj(st.rivals) ? st.rivals : null;
  var list = rivals && Array.isArray(rivals.stores) ? rivals.stores : null;
  if (!list) return null;
  var sameCity = 0, sameZone = 0, seen = false;
  list.slice(0, 2000).forEach(function (s) {
    if (!_can379IsObj(s) || !s.city) return;
    seen = true;
    if (String(s.city) !== String(city)) return;
    sameCity++;
    if (zone && s.zone && (String(s.zone) === String(zone) ||
        String(s.zone).indexOf(String(zone)) >= 0 ||
        String(zone).indexOf(String(s.zone)) >= 0)) sameZone++;
  });
  return seen ? { sameCity: sameCity, sameZone: sameZone } : null;
}
/* 区域经理：守卫读区域事业部那张卡的现算，读不到就只
 * 说区域经理、姓名暂缺，不编人名。 */
function _can379RegionMgr(city) {
  try {
    if (typeof orgRegionView === 'function' && city) {
      var v = orgRegionView();
      var regions = v && Array.isArray(v.regions) ? v.regions : [];
      for (var i = 0; i < regions.length; i++) {
        var r = regions[i];
        var cities = r && Array.isArray(r.cities) ? r.cities : [];
        var hit = cities.some(function (c) {
          return c && String(c.city) === String(city);
        });
        if (hit) {
          var mgr = _can379IsObj(r.manager) ? r.manager : {};
          return { regionName: String(r.name || '').slice(0, 20),
            mgrName: mgr.name ? String(mgr.name).slice(0, 24) : '',
            mgrStatus: String(mgr.status || '').slice(0, 20) };
        }
      }
    }
  } catch (e) {}
  return { regionName: '', mgrName: '', mgrStatus: '' };
}
/* 筹开项目：只窥筹开账原格，近九十天立项、还没开业也
 * 没放弃的摆进来；账不在场返回空，不替它落键。 */
function _can379PrepProjects(today) {
  var st = _can379State();
  var cross = st && _can379IsObj(st.cross) ? st.cross : null;
  var box = cross && _can379IsObj(cross.expPrep) ? cross.expPrep : null;
  var list = box && Array.isArray(box.projects) ? box.projects : [];
  return list.filter(function (p) {
    if (!_can379IsObj(p) || _can379BadId(p.id)) return false;
    if (['选址评估', '装修工程', '开业筹备'].indexOf(p.stage) < 0) return false;
    var created = Math.round(_can379Num(p.createdDay, 0, 100000, 0));
    var planned = Math.round(_can379Num(p.plannedOpenDay, 0, 100000, 0));
    return (created >= 1 && created <= today &&
        today - created < _can379Params.windowDays) ||
      planned > today;
  }).slice(0, 100);
}

/* 一对店摆齐：新店（或筹开的店）对同城最近的老店。
 * 前后对照、净增拆解都只读现账；哪一环读不到记进
 * missing 明说暂缺。 */
function _can379Pair(newStore, oldStore, today, prepInfo) {
  var P = _can379Params;
  var openDay = prepInfo ? null : _can379OpenDay(newStore, today);
  var pair = {
    key: String(newStore.id) + '|' + (oldStore ? String(oldStore.id) : ''),
    newId: String(newStore.id), rawNewId: newStore.id,
    oldId: oldStore ? String(oldStore.id) : null,
    rawOldId: oldStore ? oldStore.id : null,
    newName: String(newStore.name || '新店').slice(0, 60),
    oldName: oldStore ? String(oldStore.name || '老店').slice(0, 60) : '',
    city: String(newStore.city || '').slice(0, 20),
    newZone: String(newStore.zone || '').slice(0, 30),
    oldZone: oldStore ? String(oldStore.zone || '').slice(0, 30) : '',
    sameZone: !!(oldStore && newStore.zone && oldStore.zone &&
      String(newStore.zone) === String(oldStore.zone)),
    newKind: String(newStore.kind || '').slice(0, 20),
    oldKind: oldStore ? String(oldStore.kind || '').slice(0, 20) : '',
    prep: !!prepInfo,
    stage: prepInfo ? String(prepInfo.stage || '筹开中').slice(0, 20) : '',
    plannedOpenTxt: prepInfo && prepInfo.plannedOpenDay
      ? _can379Date(prepInfo.plannedOpenDay) : '',
    openDay: openDay,
    openTxt: openDay ? _can379Date(openDay) : '',
    ageDays: openDay ? today - openDay : null,
    newOpen: _can379Open(newStore),
    oldOpen: oldStore ? _can379Open(oldStore) : false,
    mgrNew: String(newStore.mgr || '').trim().slice(0, 24),
    mgrOld: oldStore ? String(oldStore.mgr || '').trim().slice(0, 24) : '',
    staffNew: null, staffOld: null,
    distKm: oldStore ? _can379DistKm(newStore, oldStore) : null,
    revNewNow: prepInfo ? null : _can379RevNow(newStore),
    revOldNow: oldStore ? _can379RevNow(oldStore) : null,
    arrNewNow: prepInfo ? null : _can379ArrNow(newStore.id, today),
    arrOldNow: oldStore ? _can379ArrNow(oldStore.id, today) : null,
    oldRevBefore: null, oldRevAfter: null, newRevAfter: null,
    oldArrBefore: null, oldArrAfter: null, newArrAfter: null,
    oldChangeDaily: null, oldDropDaily: null,
    netDaily: null, transferCapDaily: null, incrementDaily: null,
    staffMove: null, rivals: null,
    regionName: '', regionMgrName: '', regionMgrStatus: '',
    helpCount: 0, lastDay: 0, lastTxt: '', nextDay: 0, nextTxt: '',
    missing: [],
  };
  var staffNew = _can379ReadNum(newStore.staff, 500);
  pair.staffNew = staffNew == null ? null : Math.floor(staffNew);
  if (oldStore) {
    var staffOld = _can379ReadNum(oldStore.staff, 500);
    pair.staffOld = staffOld == null ? null : Math.floor(staffOld);
  }
  if (!oldStore) pair.missing.push('同城老店');
  else if (pair.distKm == null) pair.missing.push('两店相距多远');
  if (!prepInfo && !openDay) pair.missing.push('新店开业日子');
  /* 开业前后同口径对照：前后各十四天，靠开业日子切分 */
  if (oldStore && openDay) {
    var beforeFrom = openDay - P.compareDays, beforeTo = openDay - 1;
    var afterFrom = openDay, afterTo = Math.min(today, openDay + P.compareDays - 1);
    pair.oldRevBefore = _can379RevWindow(oldStore.id, beforeFrom, beforeTo);
    pair.oldRevAfter = _can379RevWindow(oldStore.id, afterFrom, afterTo);
    pair.newRevAfter = _can379RevWindow(newStore.id, afterFrom, afterTo);
    pair.oldArrBefore = _can379ArrWindow(oldStore.id, beforeFrom, beforeTo);
    pair.oldArrAfter = _can379ArrWindow(oldStore.id, afterFrom, afterTo);
    pair.newArrAfter = _can379ArrWindow(newStore.id, afterFrom, afterTo);
    if (!pair.oldRevBefore || !pair.oldRevAfter) {
      pair.missing.push('老店开业前后营收对照');
    }
    if (!pair.newRevAfter) pair.missing.push('新店开业后营收');
    if (!pair.oldArrBefore || !pair.oldArrAfter) {
      pair.missing.push('老店开业前后客流对照');
    }
    if (pair.oldRevBefore && pair.oldRevAfter && pair.newRevAfter) {
      pair.oldChangeDaily =
        pair.oldRevAfter.dailyYuan - pair.oldRevBefore.dailyYuan;
      pair.oldDropDaily = Math.max(0, -pair.oldChangeDaily);
      pair.netDaily = pair.newRevAfter.dailyYuan + pair.oldChangeDaily;
      pair.transferCapDaily =
        Math.min(pair.newRevAfter.dailyYuan, pair.oldDropDaily);
      pair.incrementDaily =
        Math.max(0, pair.newRevAfter.dailyYuan - pair.oldDropDaily);
    }
  }
  pair.staffMove = _can379StaffMove(pair, today);
  if (!pair.staffMove.known) pair.missing.push('员工抽调记录');
  pair.rivals = _can379Rivals(pair.city, pair.newZone);
  if (!pair.rivals) pair.missing.push('同城同行多少');
  var region = _can379RegionMgr(pair.city);
  pair.regionName = region.regionName;
  pair.regionMgrName = region.mgrName;
  pair.regionMgrStatus = region.mgrStatus;
  if (!pair.regionMgrName) pair.missing.push('区域经理姓名');
  return pair;
}
/* 同城老店里挑离新店最近的一家；坐标缺了排后面，同距
 * 离先挑营收大的。没受影响的城市不进这一对。 */
function _can379NearestOld(newStore, stores, today) {
  var city = String(newStore.city || '');
  if (!city) return null;
  var cands = stores.filter(function (s) {
    if (String(s.id) === String(newStore.id)) return false;
    if (String(s.city || '') !== city) return false;
    if (!_can379Open(s)) return false;
    var od = _can379OpenDay(s, today);
    return od == null || today - od >= _can379Params.windowDays;
  });
  cands.sort(function (a, b) {
    var da = _can379DistKm(newStore, a), db = _can379DistKm(newStore, b);
    if (da == null && db != null) return 1;
    if (da != null && db == null) return -1;
    if (da != null && db != null && da !== db) return da - db;
    return (_can379RevNow(b) || 0) - (_can379RevNow(a) || 0);
  });
  return cands[0] || null;
}
/* 近九十天新开与筹开的店对：新开认开业日子，筹开认筹
 * 开项目账与名单上筹建装修中的店。都没有返回空。 */
function _can379Pairs(today) {
  var stores = _can379Stores();
  var pairs = [];
  stores.forEach(function (s) {
    var od = _can379OpenDay(s, today);
    if (_can379Open(s) && od && today - od < _can379Params.windowDays) {
      pairs.push(_can379Pair(s, _can379NearestOld(s, stores, today), today, null));
    } else if (_can379PrepStatus(s)) {
      pairs.push(_can379Pair(s, _can379NearestOld(s, stores, today), today,
        { stage: s.status, plannedOpenDay: null }));
    }
  });
  _can379PrepProjects(today).forEach(function (p) {
    var pseudo = {
      id: p.id,
      name: '行无疆·' + String(p.area || '') + '店（筹开）',
      city: p.city, zone: p.area, kind: p.kind, status: p.stage,
      mgr: '', staff: null,
    };
    pairs.push(_can379Pair(pseudo, _can379NearestOld(pseudo, stores, today),
      today, { stage: p.stage,
        plannedOpenDay: Math.round(_can379Num(p.plannedOpenDay, 0, 100000, 0)) || null }));
  });
  pairs.sort(function (a, b) {
    if (a.prep !== b.prep) return a.prep ? 1 : -1;
    if (a.distKm == null && b.distKm != null) return 1;
    if (a.distKm != null && b.distKm == null) return -1;
    if (a.distKm != null && b.distKm != null && a.distKm !== b.distKm) {
      return a.distKm - b.distKm;
    }
    return (b.openDay || 0) - (a.openDay || 0);
  });
  return pairs;
}
/* 回看时按记录里的两店现摆一对：哪怕新店已经开满九十
 * 天，也照眼下账对照；店不在名单上返回 null。 */
function _can379PairByIds(newId, oldId, today) {
  var newStore = _can379StoreById(newId);
  var oldStore = _can379StoreById(oldId);
  if (!newStore || !oldStore) return null;
  return _can379Pair(newStore, oldStore, today, null);
}

/* 干预一回的账：底钱与物料宣传钱拆开。能不能办、为什
 * 么不能，都在这里说清。 */
function _can379Step(pair, kind, today, cash) {
  var P = _can379Params;
  var cost = _can379Cost(kind);
  var why = '';
  if (!pair) why = '没认出这是哪一对店';
  else if (pair.prep) {
    why = pair.newName + '还没开业（' + pair.stage +
      '），客还没分起来，这笔钱等开门迎客再花';
  } else if (!pair.oldId) {
    why = pair.city + '眼下没有同城老店对着看，分流这串先摆不了，不凭空花钱';
  } else if (!pair.newOpen || !pair.oldOpen) {
    why = '两店里有一家眼下没在营业，客人还没分起来，这笔钱先不花';
  } else if (pair.distKm != null && pair.distKm > P.nearKm && !pair.sameZone) {
    why = '两店相距约 ' + pair.distKm + ' 公里，不在一个商圈，' +
      '客人多半不是同一拨，这笔钱花下去对不上分流';
  } else if (pair.revNewNow == null || pair.revOldNow == null) {
    why = '两店日营收的账暂缺，还看不出客分得怎么样，先等营收记进来，不凭空花钱';
  } else if (pair.nextDay > today) {
    why = '上回' + pair.lastTxt + '刚给这一对店办过，' +
      pair.nextTxt + '之后再办下一回';
  } else if (cash == null) why = '公司现金的账还没对上，先不办';
  else if (cash < cost.totalYuan) {
    why = '这一回要花 ' + _can379Money(cost.totalYuan) +
      '，公司现金只有 ' + _can379Money(cash) + '，还差 ' +
      _can379Money(cost.totalYuan - cash);
  }
  return {
    kind: kind, kindName: _can379KindNames[kind],
    baseYuan: cost.baseYuan, subYuan: cost.subYuan,
    totalYuan: cost.totalYuan,
    can: !why, why: why || '现在就可以办',
  };
}
/* 选中店对的链条逐环摆：每一环读数与一句话，读不到明
 * 说暂缺；关系与机会成本各占一环摆清。 */
function _can379Chain(pair) {
  var steps = [];
  if (!pair) return steps;
  var mgrNewTxt = pair.mgrNew ? '新店店长' + pair.mgrNew : '新店店长还没登记';
  var mgrOldTxt = pair.mgrOld ? '老店店长' + pair.mgrOld : '老店店长还没登记';
  /* 一、源头：新店与同城老店隔多远 */
  var sourceText;
  if (pair.prep) {
    sourceText = pair.newName + '正在' + pair.stage + '，还没开门' +
      (pair.plannedOpenTxt ? '，计划' + pair.plannedOpenTxt + '开业' : '') +
      '；' + (pair.oldId
        ? '同城离它最近的老店是' + pair.oldName +
          (pair.distKm != null ? '，相距约 ' + pair.distKm + ' 公里' : '，相距多远暂缺') +
          (pair.sameZone ? '，就在同一商圈' : '') +
          '。开门之后客会不会从老店分过去，先摆在这里盯着。'
        : pair.city + '眼下没有同城老店，开门之后分的是同行的客还是新客，到时再看。');
  } else {
    sourceText = pair.newName + pair.openTxt + '开业，开了 ' +
      pair.ageDays + ' 天' +
      (pair.newZone ? '，在' + pair.newZone : '') + '；' +
      (pair.oldId
        ? '同城离它最近的老店是' + pair.oldName +
          (pair.oldZone ? '（' + pair.oldZone + '）' : '') +
          (pair.distKm != null
            ? '，两店相距约 ' + pair.distKm + ' 公里'
            : '，两店坐标缺了一头、相距多远暂缺') +
          (pair.sameZone ? '，就在同一商圈，客人最容易在两家之间换着去' : '') +
          '。'
        : pair.city + '眼下没有同城老店，这家新店分的不是自家老店的客。');
  }
  steps.push({ key: 'source', label: '一、新店开在哪儿', known: !!pair.oldId,
    value: pair.prep ? pair.stage
      : pair.distKm != null ? '相距约 ' + pair.distKm + ' 公里'
      : pair.oldId ? '距离暂缺' : '无同城老店',
    text: sourceText });
  /* 二、传导：同商圈客流怎么分 */
  var flowText;
  if (pair.prep) {
    flowText = '新店还没开门，客流还没分起来；' +
      (pair.oldId
        ? pair.oldName + '眼下' +
          (pair.arrOldNow != null ? '到店 ' + pair.arrOldNow + ' 人' : '到店客流暂缺') +
          '，等新店开门，前后都按十四天算来对照。'
        : '等新店开门再对照客流。');
  } else if (pair.oldArrBefore && pair.oldArrAfter) {
    flowText = '老店' + pair.oldName + '新店开业前十四天日均到店 ' +
      pair.oldArrBefore.daily + ' 人，开业后日均 ' + pair.oldArrAfter.daily +
      ' 人' +
      (pair.newArrAfter
        ? '；新店开业后日均到店 ' + pair.newArrAfter.daily + ' 人'
        : '；新店到店客流暂缺') +
      '。前后都按十四天日均算，只看变化，不把老店少的人全算成去了新店，' +
      '天气、季节、同行动静都可能在里面。';
  } else {
    flowText = '老店开业前后到店客流对照暂缺，记下的日子太少，先不拿一两天冒充；' +
      '眼下' + (pair.arrOldNow != null
        ? '老店到店 ' + pair.arrOldNow + ' 人' : '老店到店暂缺') +
      (pair.arrNewNow != null ? '、新店到店 ' + pair.arrNewNow + ' 人' : '、新店到店暂缺') +
      '，只摆眼下，不硬说分走了多少。';
  }
  steps.push({ key: 'flow', label: '二、客流怎么分',
    known: !!(pair.oldArrBefore && pair.oldArrAfter),
    value: pair.oldArrBefore && pair.oldArrAfter
      ? '老店日均 ' + pair.oldArrBefore.daily + ' → ' + pair.oldArrAfter.daily + ' 人'
      : '对照暂缺',
    text: flowText });
  /* 三、员工有没有被抽调 */
  steps.push({ key: 'staff', label: '三、员工抽调',
    known: pair.staffMove.known,
    value: '新店 ' + (pair.staffNew == null ? '暂缺' : pair.staffNew + ' 人') +
      ' · 老店 ' + (pair.staffOld == null ? '暂缺' : pair.staffOld + ' 人'),
    text: pair.staffMove.text });
  /* 四、账目：净增拆解 */
  var moneyText;
  if (pair.netDaily != null) {
    moneyText = '新店开业后日均营收 ' +
      _can379Money(pair.newRevAfter.dailyYuan) + '；老店开业前日均 ' +
      _can379Money(pair.oldRevBefore.dailyYuan) + '、开业后日均 ' +
      _can379Money(pair.oldRevAfter.dailyYuan) + '，' +
      (pair.oldChangeDaily < 0
        ? '少了 ' + _can379Money(-pair.oldChangeDaily)
        : pair.oldChangeDaily > 0
          ? '还多了 ' + _can379Money(pair.oldChangeDaily)
          : '没变化') +
      '。两店合计日均' +
      (pair.netDaily >= 0 ? '净增 ' : '净减 ') +
      _can379Money(Math.abs(pair.netDaily)) +
      '；其中内部转移最多占 ' + _can379Money(pair.transferCapDaily) +
      '（老店减少额与新店日均里较小的那截，这是上限对照、不是认定），' +
      '真增量至少 ' + _can379Money(pair.incrementDaily) +
      '。只对照不归因，变化里也可能有天气与同行的份。';
  } else if (pair.prep) {
    moneyText = '新店还没开业，营收账还没开始；' +
      (pair.oldId
        ? pair.oldName + '眼下日营收约 ' +
          (pair.revOldNow != null ? _can379Money(pair.revOldNow) : '暂缺') +
          '，等新店开门，前后都按十四天算来拆净增。'
        : '等新店开门再拆净增。');
  } else {
    moneyText = '开业前后营收对照暂缺，挂店号的营收流水记下的日子太少，' +
      '净增先拆不了，不编分流数；眼下新店日营收约 ' +
      (pair.revNewNow != null ? _can379Money(pair.revNewNow) : '暂缺') +
      (pair.oldId
        ? '、老店日营收约 ' +
          (pair.revOldNow != null ? _can379Money(pair.revOldNow) : '暂缺')
        : '') + '，只摆眼下。';
  }
  steps.push({ key: 'money', label: '四、集团净增拆解',
    known: pair.netDaily != null,
    value: pair.netDaily != null
      ? '合计日均' + (pair.netDaily >= 0 ? '净增 ' : '净减 ') +
        _can379Money(Math.abs(pair.netDaily))
      : '拆解暂缺',
    text: moneyText });
  /* 五、关系：两位店长与区域经理 */
  var regionTxt = pair.regionMgrName
    ? (pair.regionName ? pair.regionName : '') + '区域经理' + pair.regionMgrName
    : '区域经理姓名暂缺';
  steps.push({ key: 'people', label: '五、谁和谁连着', known: true,
    value: mgrNewTxt + ' · ' + mgrOldTxt,
    text: mgrNewTxt + '带着新店开张迎客，' + mgrOldTxt +
      '守着老店的熟客；两家同在' + (pair.city || '一座城') + '，' +
      regionTxt + '在上面看着两边的排班、活动与客流，' +
      '哪边人手紧、哪边活动撞了日子，先由区域经理协调，' +
      '老板亲手批这一笔钱。两位店长各算各店的账，' +
      '集团看的是两店合计有没有真增量。' });
  /* 六、机会成本：分走老店的客对占住商圈 */
  var rivalTxt = pair.rivals
    ? pair.city + '账上记着同行 ' + pair.rivals.sameCity + ' 家' +
      (pair.newZone ? '，其中' + pair.newZone + '一带 ' +
        pair.rivals.sameZone + ' 家' : '') + '；'
    : '同城同行多少暂缺，账上没对上，先不编；';
  steps.push({ key: 'tradeoff', label: '六、开店的机会成本', known: true,
    value: pair.sameZone ? '同一商圈' : pair.city + '同城',
    text: '这家新店开出来，一头可能分走老店的客——' +
      (pair.oldDropDaily != null && pair.oldDropDaily > 0
        ? '老店日均已经少了 ' + _can379Money(pair.oldDropDaily) +
          '，里面最多 ' + _can379Money(pair.transferCapDaily) +
          ' 可能是内部转移；'
        : '老店日均眼下还没看出减少；') +
      '另一头是占住这个商圈的位置，' + rivalTxt +
      '位置自家先占了，同行再进来就得另找铺子、另攒熟客。' +
      '两头摆在一起看：净增是正的、真增量站得住，这家店开得值；' +
      '净增靠内部转移撑着，就该给老店做差异化、或让两店错开时段，' +
      '把同一拨客分时段、分口味留住。' });
  return steps;
}
/* ---------- 两周回看：办时两店读数对眼下同一对店 ---------- */
function _can379EntryView(e, today) {
  var pair = _can379PairByIds(e.newId, e.oldId, today);
  var dueDay = e.day + _can379Params.reviewDays;
  var cmp = function (label, before, now, unit) {
    if (before == null && now == null) return '';
    return label + '办时' + (before == null ? '暂缺' : before + unit) +
      '、眼下' + (now == null ? '暂缺' : now + unit);
  };
  var moneyCmp = function (label, before, now) {
    return cmp(label,
      before == null ? null : _can379Money(before),
      now == null ? null : _can379Money(now), '');
  };
  var parts = [
    moneyCmp('新店日营收', e.newRevBefore, pair ? pair.revNewNow : null),
    moneyCmp('老店日营收', e.oldRevBefore, pair ? pair.revOldNow : null),
    cmp('新店到店', e.newArrBefore, pair ? pair.arrNewNow : null, ' 人'),
    cmp('老店到店', e.oldArrBefore, pair ? pair.arrOldNow : null, ' 人'),
    moneyCmp('两店合计日均净增对照', e.netDailyBefore,
      pair ? pair.netDaily : null),
  ].filter(Boolean);
  var text = _can379Date(e.day) + '给' + e.newName + '与' + e.oldName +
    '办了' + e.kindName + '（单号 ' + e.docNo + '），花了' +
    _can379Money(e.totalYuan) + '；' + parts.join('；') +
    (pair ? '' : '。两店里有一家不在名单上了，眼下对照暂缺') +
    (today >= dueDay
      ? '。已经满两周，变化只对照，不都算到这一笔头上。'
      : '。还没满两周，' + _can379Date(dueDay) + '再回看，变化只对照。');
  return {
    docNo: e.docNo, kind: e.kind, kindName: e.kindName,
    pairKey: e.pairKey, newId: e.newId, oldId: e.oldId,
    newName: e.newName, oldName: e.oldName,
    totalYuan: e.totalYuan, day: e.day, dateTxt: _can379Date(e.day),
    dueTxt: _can379Date(dueDay), due: today >= dueDay,
    newRevBefore: e.newRevBefore, newRevNow: pair ? pair.revNewNow : null,
    oldRevBefore: e.oldRevBefore, oldRevNow: pair ? pair.revOldNow : null,
    text: text,
  };
}
function _can379Review(st, today) {
  var P = _can379Params;
  var history = st ? st.entries.map(function (e) {
    return _can379EntryView(e, today);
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
    ? '近两周亲手办过' + recent.count + '回，共花' +
      _can379Money(recent.totalYuan) + '；再往前两周办过' +
      earlier.count + '回，共花' + _can379Money(earlier.totalYuan) +
      '。每回办时两店营收客流各是多少，眼下各是多少，都在下面对照。'
    : '近两周还没亲手给哪一对店办过招牌菜推广或错峰活动' +
      (earlier.count
        ? '；再往前两周办过' + earlier.count + '回，共花' +
          _can379Money(earlier.totalYuan) + '。'
        : '；哪一对店客分得厉害，就亲手办一回，两周后回看。');
  return { recent: recent, earlier: earlier, text: text, history: history };
}

/* ---------- 只读现状 ---------- */
function cannibal379View(selKey) {
  var P = _can379Params;
  var today = _can379Day();
  var cash = _can379Cash();
  var st = _can379Peek();
  var pairs = _can379Pairs(today);
  pairs.forEach(function (pair) {
    var rec = st && st.pairs ? st.pairs[pair.key] : null;
    var nrec = st && st.news ? st.news[pair.newId] : null;
    pair.helpCount = rec ? rec.count : 0;
    /* 冷却同时认新店：换配对也从上回那天算起 */
    pair.lastDay = Math.max(rec ? rec.lastDay : 0,
      nrec ? nrec.lastDay : 0);
    pair.lastTxt = pair.lastDay ? _can379Date(pair.lastDay) : '';
    pair.nextDay = pair.lastDay ? pair.lastDay + P.coolDays : 0;
    pair.nextTxt = pair.nextDay > today ? _can379Date(pair.nextDay) : '';
  });
  var want = selKey != null && selKey !== '' ? String(selKey) : _can379SelKey;
  var sel = null;
  if (want) {
    pairs.forEach(function (pair) {
      if (pair.key === want || pair.newId === want) sel = pair;
    });
  }
  if (!sel) sel = pairs[0] || null;
  var missing = [];
  if (cash == null) {
    missing.push('公司现金的账还没对上，干预要花多少、够不够付先看不了。');
  }
  if (!pairs.length) {
    missing.push('近九十天没有新开也没有筹开的店，分流这串暂无，不编一对出来；' +
      '新店开出来或立项筹开，这里就会摆出来。');
  } else if (sel && sel.missing.length) {
    missing.push(sel.newName + '这一对的' + sel.missing.join('、') +
      '暂缺，读到多少摆多少，不拿估算数充数。');
  }
  var review = _can379Review(st, today);
  var text;
  if (!pairs.length) {
    text = '近九十天没有新开也没有筹开的店，眼下没有新店分走老店的客这回事，暂无不编。' +
      (cash == null ? '' : '公司现金眼下 ' + _can379Money(cash) + '。');
  } else {
    var opened = pairs.filter(function (p) { return !p.prep; }).length;
    var prepping = pairs.length - opened;
    text = '近九十天新开 ' + opened + ' 家' +
      (prepping ? '、筹开 ' + prepping + ' 家' : '') +
      '。眼下看的是' + sel.newName +
      (sel.prep
        ? '（' + sel.stage + '，还没开门）'
        : sel.openTxt + '开业') +
      (sel.oldId
        ? '对' + sel.oldName +
          (sel.distKm != null ? '，相距约 ' + sel.distKm + ' 公里' : '，距离暂缺') +
          (sel.sameZone ? '、同一商圈' : '')
        : '，同城没有老店对着看') +
      (sel.netDaily != null
        ? '，两店合计日均' + (sel.netDaily >= 0 ? '净增 ' : '净减 ') +
          _can379Money(Math.abs(sel.netDaily)) +
          '、内部转移最多占 ' + _can379Money(sel.transferCapDaily)
        : '') +
      '。' + (cash == null ? '' : '公司现金眼下 ' + _can379Money(cash) + '。');
  }
  return {
    known: pairs.length > 0, day: today, dateTxt: _can379Date(today),
    cashYuan: cash,
    rows: pairs.slice(0, P.topRows), allRows: pairs,
    pairCount: pairs.length,
    selKey: sel ? sel.key : '', sel: sel,
    chain: sel ? _can379Chain(sel) : [],
    steps: sel ? {
      signature: _can379Step(sel, 'signature', today, cash),
      stagger: _can379Step(sel, 'stagger', today, cash),
    } : null,
    history: review.history, review: review,
    missing: missing, text: text,
  };
}

/* ---------- 大额核对（与其它部门同一道门） ---------- */
function _can379Gate(fee, opts, what) {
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
      _can379Money(fee) + '，没确认之前一分钱不动。',
  };
}
function _can379GateRollback(opts) {
  try {
    if (typeof governanceMajorGateRollback === 'function') {
      governanceMajorGateRollback(opts);
    }
  } catch (e) {}
}
function _can379GateCommit(opts) {
  try {
    if (typeof governanceMajorGateCommit === 'function') {
      governanceMajorGateCommit(opts);
    }
  } catch (e) {}
}
/* 公司现金一处出口：招牌菜推广与错峰活动只从这里走，
 * misc 科目、挂这一对店。付不出去整笔不动。 */
function _can379PayCompany(total, why, pairKey) {
  try {
    return !!(typeof GAME !== 'undefined' && GAME.mut && GAME.mut.money &&
      typeof GAME.mut.money.spend === 'function' &&
      GAME.mut.money.spend(total, why,
        { acct: 'misc', bizRef: { type: 'cannibal379', id: pairKey },
          memo: why }));
  } catch (e) { return false; }
}

/* ---------- 亲手干预：招牌菜推广 / 错峰活动（两步确认） ---------- */
function cannibal379Help(pairKey, kindName, confirmed, opts) {
  opts = (opts && typeof opts === 'object' && !Array.isArray(opts)) ? opts : {};
  var kind = _can379KindId(kindName);
  if (!kind) {
    return _can379Reject('kind',
      '没认出办哪一件，先选老店差异化招牌菜推广还是两店错峰时段活动再办，钱一分没动。');
  }
  var today = _can379Day();
  var view = cannibal379View(pairKey);
  var pair = view.sel;
  var step = view.steps ? view.steps[kind] : null;
  var want = pairKey == null ? '' : String(pairKey);
  var matched = pair && want &&
    (pair.key === want || pair.newId === want);
  if (!matched || !step || !step.can) {
    return _can379Reject('help',
      matched
        ? pair.newName + '这一对这一回先办不了：' + step.why + '，钱一分没动。'
        : '没认出这是哪一对店，近九十天新开或筹开的店里没有这一对，先选一对再办，钱一分没动。',
      { pairKey: matched ? pair.key : want, kind: kind,
        totalYuan: step ? step.totalYuan : 0 });
  }
  if (confirmed !== true) {
    _can379Confirm = kind + ':' + pair.key;
    _can379SelKey = pair.key;
    return _can379Reject('confirm',
      '真要给' + pair.newName + '与' + pair.oldName + '办' +
      step.kindName + '吗？两店' +
      (pair.distKm != null ? '相距约 ' + pair.distKm + ' 公里' : '距离暂缺') +
      (pair.sameZone ? '、同一商圈' : '') +
      '，眼下新店日营收约 ' + _can379Money(pair.revNewNow) +
      '、老店日营收约 ' + _can379Money(pair.revOldNow) +
      (pair.netDaily != null
        ? '，两店合计日均' + (pair.netDaily >= 0 ? '净增 ' : '净减 ') +
          _can379Money(Math.abs(pair.netDaily))
        : '') +
      '。' + (kind === 'signature'
        ? '给老店把招牌菜做出和新店不一样的口味，试吃物料 '
        : '让两店活动错开时段，时段物料 ') +
      _can379Money(step.baseYuan) + '、宣传 ' +
      _can379Money(step.subYuan) + '，一共 ' +
      _can379Money(step.totalYuan) +
      '，钱从公司现金出。这一笔只记干预本身，不添来客、不记营收、不改评分，' +
      '客人去哪家仍由两店自己的生意说了算；两周后回看当时与眼下对照。' +
      '想好了再确认，什么都还没变。',
      { needConfirm: true, pairKey: pair.key, kind: kind,
        totalYuan: step.totalYuan });
  }
  var gateOpts = {
    confirm: true, founderConfirmed: opts.founderConfirmed === true,
  };
  var gate = _can379Gate(step.totalYuan, gateOpts, '这一回干预');
  if (gate) { _can379Msg = gate.msg; return gate; }
  /* 确认了才落键；办不成把新格收走，整笔零副作用 */
  var hadKey = _can379HasState();
  var st = _can379Ensure();
  var undoKey = function () {
    if (!hadKey) {
      try { delete GAME.state.cross.cannibal379; } catch (e) {}
    }
  };
  if (!st) {
    _can379GateRollback(gateOpts);
    return _can379Reject('state', '眼下记不下这一笔，过会儿再试，钱一分没动。');
  }
  /* 动手前再对一遍店对与现金，对不上整笔不动 */
  var fresh = cannibal379View(pair.key);
  var freshPair = fresh.sel;
  var freshStep = fresh.steps ? fresh.steps[kind] : null;
  if (!freshPair || freshPair.key !== pair.key ||
      !freshStep || !freshStep.can ||
      freshStep.totalYuan !== step.totalYuan) {
    undoKey();
    _can379GateRollback(gateOpts);
    return _can379Reject('help',
      pair.newName + '这一对眼下的账和刚才对不上，先不办，钱一分没动。',
      { pairKey: pair.key, kind: kind });
  }
  pair = freshPair;
  step = freshStep;
  st = _can379Peek() || st;
  var seq = _can379NextSeq(st);
  var docNo = 'FL-' + _can379Ymd(today) + '-' + String(seq).padStart(3, '0');
  var basis = pair.newName + pair.openTxt + '开业，与' + pair.oldName +
    (pair.distKm != null ? '相距约 ' + pair.distKm + ' 公里' : '距离暂缺') +
    (pair.sameZone ? '、同一商圈' : '') +
    '；眼下新店日营收约 ' + _can379Money(pair.revNewNow) +
    '、老店日营收约 ' + _can379Money(pair.revOldNow) +
    (pair.netDaily != null
      ? '，两店合计日均' + (pair.netDaily >= 0 ? '净增 ' : '净减 ') +
        _can379Money(Math.abs(pair.netDaily)) +
        '、内部转移最多占 ' + _can379Money(pair.transferCapDaily)
      : '') +
    '；亲手办' + step.kindName + '，物料 ' +
    _can379Money(step.baseYuan) + '、宣传 ' +
    _can379Money(step.subYuan) +
    '，钱从公司现金出，客人去哪家仍由两店自己的生意说了算。';
  var why = (kind === 'signature' ? '老店招牌菜推广 ' : '两店错峰活动 ') +
    pair.oldName + '与' + pair.newName + '（单号 ' + docNo + '）';
  if (!_can379PayCompany(step.totalYuan, why, pair.key)) {
    undoKey();
    _can379GateRollback(gateOpts);
    return _can379Reject('settle',
      '这一回的钱没能付出去，干预没办成，钱一分没动，稍后再试。',
      { pairKey: pair.key, kind: kind });
  }
  _can379GateCommit(gateOpts);
  st.seq = Math.max(Math.min(st.seq || 0, 999999999), seq);
  st.entries.unshift({
    id: 'cannibal379-' + seq, docNo: docNo, kind: kind,
    kindName: step.kindName,
    pairKey: pair.key, newId: pair.newId, oldId: pair.oldId,
    newName: pair.newName, oldName: pair.oldName, city: pair.city,
    newRevBefore: pair.revNewNow, oldRevBefore: pair.revOldNow,
    newArrBefore: pair.arrNewNow, oldArrBefore: pair.arrOldNow,
    distKmBefore: pair.distKm, netDailyBefore: pair.netDaily,
    baseYuan: step.baseYuan, subYuan: step.subYuan,
    totalYuan: step.totalYuan,
    day: today, basis: basis, seqNo: seq, verified: true,
  });
  _can379Peek(); /* 照白名单再收一遍，次数与日子现算 */
  _can379Confirm = '';
  _can379SelKey = pair.key;
  try {
    if (typeof feedAdd === 'function') {
      feedAdd('运营管理中心', '运营管理中心',
        '亲手给' + pair.newName + '与' + pair.oldName + '办了' +
        step.kindName + '，花了 ' + _can379Money(step.totalYuan) +
        '（单号 ' + docNo + '）；两周后回看两店对照。',
        '经营');
    }
  } catch (e) {}
  _can379Msg = '✓ ' + _can379Date(today) + '，给' + pair.newName + '与' +
    pair.oldName + '办了' + step.kindName + '（单号 ' + docNo +
    '），花了 ' + _can379Money(step.totalYuan) + '（物料 ' +
    _can379Money(step.baseYuan) + '、宣传 ' +
    _can379Money(step.subYuan) + '）；' +
    _can379Date(today + _can379Params.reviewDays) +
    '回看当时与眼下对照。同一对店隔二十一天再办下一回。';
  return {
    ok: true, docNo: docNo, kind: kind, kindName: step.kindName,
    pairKey: pair.key, newId: pair.newId, oldId: pair.oldId,
    newName: pair.newName, oldName: pair.oldName,
    newRevBefore: pair.revNewNow, oldRevBefore: pair.revOldNow,
    newArrBefore: pair.arrNewNow, oldArrBefore: pair.arrOldNow,
    distKmBefore: pair.distKm, netDailyBefore: pair.netDaily,
    baseYuan: step.baseYuan, subYuan: step.subYuan,
    totalYuan: step.totalYuan,
    dateTxt: _can379Date(today), basis: basis, msg: _can379Msg,
  };
}
/* 统一动作入口：卡片按钮与别处调用都走这里 */
function cannibal379Act(act, arg, confirmed) {
  var kind = _can379KindId(act);
  if (kind) {
    var pairKey = arg && typeof arg === 'object' ? arg.pairKey : arg;
    return cannibal379Help(pairKey, kind, confirmed === true,
      { founderConfirmed: confirmed === true });
  }
  return { ok: false, reason: 'act', msg: '这件事先不做，分流这串慢慢看。' };
}

/* ---------- 卡片：新店开业怎么分走老店的客（只看不落键） ---------- */
function _can379BtnStyle(disabled, active) {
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
function _can379HeadStyle() {
  return 'margin-top:10px;font-weight:700;color:#E8C87E;overflow-wrap:anywhere';
}
function _can379SubStyle() {
  return 'opacity:.82;font-size:12px;color:#D8E2DC;overflow-wrap:anywhere';
}
function _can379RowHtml(label, amountTxt, note) {
  return '<div style="box-sizing:border-box;display:flex;flex-wrap:wrap;' +
    'justify-content:space-between;gap:4px 12px;min-width:0;' +
    'padding:4px 0;border-top:1px solid rgba(216,178,106,.28)">' +
    '<span style="flex:1 1 160px;min-width:0;overflow-wrap:anywhere">' +
    _can379Esc(label) +
    (note ? ' <span style="' + _can379SubStyle() + '">' +
      _can379Esc(note) + '</span>' : '') +
    '</span><span style="flex:0 1 auto;min-width:0;text-align:right;' +
    'font-weight:700;overflow-wrap:anywhere;color:#E8C87E">' +
    _can379Esc(amountTxt) + '</span></div>';
}
function cannibal379CardHTML() {
  var view = cannibal379View();
  var html = '<div class="cannibal379-card" style="' +
    'box-sizing:border-box;min-width:0;overflow-wrap:anywhere;' +
    'background:linear-gradient(165deg,rgba(20,36,44,.92),' +
    'rgba(24,42,50,.88) 58%,rgba(18,32,40,.92));' +
    'backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);' +
    'border:1px solid rgba(216,178,106,.45);' +
    'border-left:4px solid #C99A3C;border-radius:16px;' +
    'padding:12px;color:#F3EAD8">';
  html += '<div style="' + _can379SubStyle() + '">' +
    '近九十天新开与筹开的店，和同城离它最近的老店摆成一对看：' +
    '隔多远、客流营收前后怎么变、集团净增里多少是真增量多少是内部转移；' +
    '哪一对分得厉害，就亲手给老店做招牌菜推广、或让两店错开时段活动。' +
    '</div>';
  if (_can379Msg) {
    html += '<div role="status" style="margin:6px 0;overflow-wrap:anywhere">' +
      _can379Esc(_can379Msg) + '</div>';
  }
  html += '<div style="margin:6px 0;overflow-wrap:anywhere">' +
    _can379Esc(view.text) + '</div>';
  html += '<div style="' + _can379HeadStyle() + '">▲ 哪一对店离得最近</div>';
  if (!view.rows.length) {
    html += '<div style="' + _can379SubStyle() + ';padding:2px 0">' +
      '近九十天没有新开也没有筹开的店，这里先空着，暂无不编。</div>';
  }
  view.rows.forEach(function (pair) {
    var active = pair.key === view.selKey;
    html += '<div style="box-sizing:border-box;min-width:0;padding:5px 0;' +
      'border-top:1px solid rgba(216,178,106,.28)">';
    html += _can379RowHtml(
      (pair.sameZone ? '▲ ' : '● ') + pair.newName +
        (pair.oldId ? ' 对 ' + pair.oldName : ''),
      pair.prep ? pair.stage
        : pair.distKm != null ? '相距约 ' + pair.distKm + ' 公里'
        : pair.oldId ? '距离暂缺' : '无同城老店',
      [pair.city + (pair.newZone ? '·' + pair.newZone : ''),
       pair.prep ? '还没开门' : pair.openTxt + '开业',
       pair.sameZone ? '同一商圈' : '',
       pair.netDaily != null
         ? '两店合计日均' + (pair.netDaily >= 0 ? '净增 ' : '净减 ') +
           _can379Money(Math.abs(pair.netDaily))
         : '',
       pair.lastDay ? '上回' + pair.lastTxt + '办过' +
         (pair.nextTxt ? '，' + pair.nextTxt + '之后再办' : '') : '',
      ].filter(Boolean).join('；'));
    html += '<button type="button" data-can379-act="sel|' +
      _can379Esc(encodeURIComponent(pair.key)) +
      '" aria-pressed="' + (active ? 'true' : 'false') + '" style="' +
      _can379BtnStyle(false, active) + '">' +
      (active ? '● 正在看这一对' : '◆ 看这一对') + ' · ' +
      _can379Esc(pair.newName) + '</button>';
    html += '</div>';
  });
  /* 选中店对的完整链条 */
  if (view.sel) {
    html += '<div style="' + _can379HeadStyle() + '">☰ ' +
      _can379Esc(view.sel.newName) +
      (view.sel.oldId ? '与' + _can379Esc(view.sel.oldName) : '') +
      '这一串</div>';
    view.chain.forEach(function (s) {
      html += _can379RowHtml(s.label, s.value, '');
      html += '<div style="' + _can379SubStyle() + ';padding:2px 0">' +
        _can379Esc(s.text) + '</div>';
    });
  }
  view.missing.forEach(function (m) {
    html += '<div style="' + _can379SubStyle() + ';padding:2px 0">' +
      _can379Esc(m) + '</div>';
  });
  /* 亲手干预 */
  if (view.sel && view.steps) {
    var sel = view.sel;
    html += '<div style="' + _can379HeadStyle() + '">¥ 亲手干预 · ' +
      _can379Esc(sel.newName) +
      (sel.oldId ? '与' + _can379Esc(sel.oldName) : '') + '</div>';
    html += '<div style="margin:4px 0;overflow-wrap:anywhere">' +
      '钱从公司现金出；这一笔只记干预本身，不添来客、不记营收、不改评分，' +
      '两周后回看当时与眼下对照。' +
      '</div>';
    _can379Kinds.forEach(function (kind) {
      var step = view.steps[kind];
      var confirming = _can379Confirm === kind + ':' + sel.key;
      html += '<div style="display:flex;flex-wrap:wrap;min-width:0">';
      if (confirming) {
        html += '<span style="flex:1 1 220px;min-width:0;margin:4px 0;' +
          'overflow-wrap:anywhere">真要办' + step.kindName + '吗？一共 ' +
          _can379Money(step.totalYuan) + '，钱从公司现金出。</span>';
        html += '<button type="button" data-can379-act="yes|' + kind + '|' +
          _can379Esc(encodeURIComponent(sel.key)) + '" style="' +
          _can379BtnStyle(false, true) + '">¥ 就这样办</button>';
        html += '<button type="button" data-can379-act="no" style="' +
          _can379BtnStyle(false, false) + '">✦ 再想想</button>';
      } else {
        html += '<button type="button" data-can379-act="ask|' + kind + '|' +
          _can379Esc(encodeURIComponent(sel.key)) + '"' +
          (step.can ? '' : ' disabled') + ' style="' +
          _can379BtnStyle(!step.can, false) + '">¥ ' + step.kindName +
          ' · ' + _can379Money(step.totalYuan) + '</button>';
      }
      html += '</div>';
      html += '<div style="' + _can379SubStyle() + ';padding:2px 0">' +
        step.kindName + '，物料 ' + _can379Money(step.baseYuan) +
        '、宣传 ' + _can379Money(step.subYuan) + '；' +
        _can379Esc(step.why) + '。</div>';
    });
  }
  /* 两周回看 */
  html += '<div style="' + _can379HeadStyle() + '">☰ 两周回看</div>';
  html += '<div style="margin:4px 0;overflow-wrap:anywhere">' +
    _can379Esc(view.review.text) + '</div>';
  view.history.slice(0, 6).forEach(function (e) {
    html += '<div style="' + _can379SubStyle() + ';padding:2px 0">' +
      _can379Esc(e.text) + '</div>';
  });
  html += '</div>';
  return html;
}
function cannibal379Bind(root, rerender) {
  if (!root || !root.querySelectorAll) return;
  var done = function (m) {
    _can379Msg = m || '';
    if (typeof rerender === 'function') rerender();
    else if (root) { root.innerHTML = cannibal379CardHTML(); cannibal379Bind(root); }
  };
  root.querySelectorAll('[data-can379-act]').forEach(function (b) {
    if (b._can379Bound) return; /* 同一按钮绑两次会点一次办两遍 */
    b._can379Bound = true;
    b.addEventListener('click', function () {
      var act = String(b.getAttribute('data-can379-act') || '');
      var parts = act.split('|');
      var r = null;
      var decode = function (v) {
        try { return decodeURIComponent(v || ''); } catch (e) { return v || ''; }
      };
      if (parts[0] === 'sel') {
        _can379SelKey = decode(parts[1]);
        _can379Confirm = '';
        done('');
        return;
      } else if (parts[0] === 'ask') {
        r = cannibal379Help(decode(parts[2]), parts[1]);
        if (!r || !r.needConfirm) _can379Confirm = '';
      } else if (parts[0] === 'yes') {
        r = cannibal379Help(decode(parts[2]), parts[1], true,
          { founderConfirmed: true });
        _can379Confirm = '';
      } else if (act === 'no') {
        _can379Confirm = '';
        done('先不办，钱还留在公司现金里，两店照常营业。');
        return;
      }
      done(r && r.msg);
    });
  });
}
/* 总部总览挂载：整张卡摆到眼前，办完事重画。 */
function cannibal379Mount(el, rerender) {
  if (!el || typeof document === 'undefined' || !document.createElement) return false;
  var card = document.createElement('div');
  card.className = 'miniCard glass';
  card.style.marginBottom = '12px';
  card.innerHTML = '<h4>新店开业怎么分走老店的客</h4><div id="cannibal379CardBox"></div>';
  el.appendChild(card);
  var box = card.querySelector ? card.querySelector('#cannibal379CardBox') : null;
  if (!box) return false;
  var draw = function () {
    box.innerHTML = cannibal379CardHTML();
    cannibal379Bind(box, typeof rerender === 'function' ? rerender : draw);
  };
  draw();
  return true;
}
/* ================= 新店开业怎么分走老店的客结束 v3.79 ================= */
