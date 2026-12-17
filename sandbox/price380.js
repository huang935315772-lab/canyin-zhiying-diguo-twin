/* ================= 菜品涨价怎么传到账上（sandbox/price380.js）v3.80 =================
 * 跨系统完整链一步：把一家店菜品售价摆在哪一档这件事，
 * 从价位档一路摆到账上——眼下是降两档、降一档、平常
 * 价还是涨一档，客单价多少、一天多少单、营收多少，四
 * 类结伴客人各占几成、评分多少、价格敏感的客人站在哪
 * 一头，往上挪一档、往下挪一档每单多收少收多少、单量
 * 不变时一个月营收多哪一截、要保住营收单量得变多少，
 * 毛利与集团现金各动哪一截，店长、老客、总部运营三方
 * 各站在哪一环，小步调价试一周与维持现价安抚老客两头
 * 机会成本摆清，一张卡看清；老板亲手选一件办，钱真从
 * 公司现金出、留单号凭证；一个月后回看当时与眼下对照。
 *   ① 链条只读现账：价位档守卫读门店售价那一档（门店
 *      售价的读法在场就照它读，不在场只认门店对象上记
 *      着的那一档，认不到明说暂缺，不替门店落键）；日营
 *      收与单量读门店名单（今日营收、昨日营收与单量、
 *      今日结账客人），客单价是营收除以单量的一笔除
 *      法；四类结伴客人构成守卫读结伴客人那张账，评分
 *      读门店名单，街坊价格敏感的样子守卫读街坊画像，
 *      读不到就明说暂缺，不编构成、不编评分。涨一档、
 *      降一档的影响只做算术：每单多收少收、单量不变时
 *      日营收与月营收多哪一截少哪一截、保住营收单量要
 *      变几成，都是现账数字的加减乘除；客人会因此多来
 *      少来多少，这里不编数，只明说涨价先伤价格敏感的
 *      客人、降价先让出去的是每单的毛利。毛利与利润拆
 *      解守卫读成本那张卡（cost354StoreView，只认挂店
 *      号流水逐分对平的那一份），毛利是营收减食材钱。
 *   ② 亲手干预两件，选一件办：小步调价试一周（往上或
 *      往下挪一档先试卖一周：新菜单与价牌、店员话术、
 *      老客提前打招呼，办事底钱加照日营收两成算的跑动
 *      花费，封顶；已经在最高一档就往下试、最低一档就
 *      往上试），或维持现价做老客安抚（价不动，店长带
 *      着店员给老客送小菜、回访、把分量与出品稳住，底
 *      钱加照日营收一成二算的花费，封顶）。先问一句、
 *      确认了才真办。钱只从公司现金一处出（misc 科目、
 *      挂这家店店号），单号凭证留一笔。这一笔只记干预
 *      本身与办时快照：当时价位档、试到哪一档、客单
 *      价、单量、日营收、照算术一个月营收多哪一截、评
 *      分、本月利润，往后回看与眼下对照。不改门店售价
 *      档：正式改价仍走门店售价那条路，同一截营收不在
 *      两处算；不保证客人买账、不记营收、不改评分，没
 *      被选中的店一分一毫不动。
 *   ③ 防重复花钱：同一家店隔三十天再办下一回（两件合
 *      算冷却）。价位档、营收、单量有一格暂缺，现金不
 *      够，店没营业，整笔不动并明说为什么。大额另过既
 *      有重大事项核对，没确认之前一分钱不动。
 *   ④ 一个月回看只读现账：每笔记录办时各环读数对眼下
 *      同一家店各环读数，满没满一个月、哪天回看摆明；
 *      近一个月与再往前一个月办过几回、共花多少对照。
 *      只看变化、不把变化都算到这一笔头上。不另记一份
 *      账。
 * 状态挂 GAME.state.cross.price380（随全量克隆进存档，
 * 格式仍为 1），懒种子：只看卡、看链条、选店都不落键，
 * 第一次真确认干预才落键；旧档没有这一格照常打开，开
 * 局零变化。读档清洗只认白名单字段：记录须种类对、店号
 * 样子对、价位档是四档之一、试到的档正好是相邻一档
 * （安抚老客不挪档）、客单价正好是日营收除以单量、照
 * 算术的月营收变化重算对平、办事花费照规矩重算对平、
 * 单号样子对且单号里的日子与记录日子对得上、日子不在
 * 往后，重复单号只留一笔；先按日子新旧排好再留最近六
 * 十笔，公司流水里对得上凭证的先留，假记录挤不掉真记
 * 录；同一家店挨得比三十天还近的后到记录不留；每店上
 * 回日子与次数一律由留下的记录现算，单独塞进来的假日
 * 子不算数、堵不了真干预。文案只写游戏世界里的事，日
 * 期一律年月日，按钮不小于 44px、带字带形，深玻璃面
 * 板浮在城市之上；行与按钮都能折行、不写死不换行，窄
 * 处也不重叠不裁切。
 * 集成（集成组）：
 *   - 拼版清单加本文件一块，并同步 twin 仓库 sandbox/
 *     镜像再拼版；排在 rent379.js 之后（价位档、结伴
 *     客人、街坊画像、成本卡都守卫读取，未拼入也不报
 *     错：读不到明说暂缺，干预会被婉拒、零副作用）。
 *     区块头尾标记见文件首尾两行；加块时同步把前一区
 *     块的 end 改成本文件区块头，本文件区块 end 写后
 *     一区块头；
 *   - 挂载：总部总览 hq.js 里 rent379Box 之后加独立容
 *     器 price380Box，再 price380Mount(容器) 一行（第
 *     二个参数可给整页重画回调，不给则卡内自重画）；
 *     或 price380CardHTML() 摆卡 + price380Bind(root,
 *     rerender) 绑按钮；
 *   - 读档后调 price380Restore(存档里的 cross.price380，
 *     旧档传 undefined 清残留），与 rent379Restore 同处
 *     调用，save.js 照同法加一行 price380（函数不在场
 *     时走 _saveForceSubkey 兜底）。只读看现状调
 *     price380View()（可传店 id 选店）。动作入口：
 *     price380Help(店id, 'trial'|'soothe') 先问一句、
 *     price380Help(店id, 种类, true) 确认真办，或统一
 *     走 price380Act('trial'|'soothe', 店id, confirmed)。
 * 函数名查重：price380 / _prc380 前缀在 sandbox 内无重
 * 名（2026-12-17 grep 核过，node_modules 除外）。 */
var _prc380Params = {
  coolDays: 30,           /* 同一家店隔这么久再办下一回 */
  windowDays: 30,         /* 回看对照：近一个月对再往前一个月 */
  entryCap: 60,           /* 干预记录留最近这么多笔 */
  trial: { baseYuan: 2000, revPct: 0.20, capYuan: 15000 },
  soothe: { baseYuan: 1500, revPct: 0.12, capYuan: 10000 },
  topRows: 8,             /* 卡上摆涨一档月增量最大的这么多家店 */
};
/* 门店售价四档，与门店售价那条路同一套档位 */
var _prc380Tiers = [
  { bp: 85, name: '降两档' }, { bp: 90, name: '降一档' },
  { bp: 100, name: '平常价' }, { bp: 110, name: '涨一档' },
];
var _prc380Kinds = ['trial', 'soothe'];
var _prc380KindNames = { trial: '小步调价试一周', soothe: '维持现价做老客安抚' };
var _prc380SelId = '';    /* 卡上点选的店，只存页面变量 */
var _prc380Msg = '';
var _prc380Confirm = '';  /* 先问一句时记下种类与店，只记在眼前 */

/* ---------- 小工具 ---------- */
function _prc380Esc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
  });
}
function _prc380Num(v, lo, hi, dft) {
  var n = +v;
  if (!isFinite(n)) return dft;
  return Math.max(lo, Math.min(hi, n));
}
function _prc380Round1(n) { return Math.round((+n || 0) * 10) / 10; }
function _prc380Day() {
  try {
    var d = +GAME.state.time.day;
    if (isFinite(d) && d >= 1 && d <= 100000) return Math.floor(d);
  } catch (e) {}
  try { return (typeof gDay !== 'undefined' && isFinite(+gDay)) ? Math.floor(+gDay) : 214; }
  catch (e) { return 214; }
}
/* 日历锚点：第 1 天 = 2026年5月4日（store.js 唯一来源） */
function _prc380Date(day) {
  try { if (typeof fmtDate === 'function') return fmtDate(day); } catch (e) {}
  var dt = new Date(2026, 4, 4 + (Math.floor(day) - 1));
  return dt.getFullYear() + '年' + (dt.getMonth() + 1) + '月' + dt.getDate() + '日';
}
function _prc380Ymd(day) {
  var dt = new Date(2026, 4, 4 + (Math.floor(day) - 1));
  try { if (typeof gameDate === 'function') dt = gameDate(day); } catch (e) {}
  return dt.getFullYear() + String(dt.getMonth() + 1).padStart(2, '0') +
    String(dt.getDate()).padStart(2, '0');
}
function _prc380Money(yuan) {
  var n = Math.round(+yuan || 0);
  return (n < 0 ? '-¥' : '¥') + Math.abs(n).toLocaleString('zh-CN');
}
function _prc380SignedMoney(yuan) {
  var n = Math.round(+yuan || 0);
  return (n > 0 ? '多 ' : n < 0 ? '少 ' : '不多不少 ') +
    (n === 0 ? '¥0' : _prc380Money(Math.abs(n)));
}
function _prc380State() {
  try {
    return (typeof GAME !== 'undefined' && GAME && GAME.state &&
      typeof GAME.state === 'object') ? GAME.state : null;
  } catch (e) { return null; }
}
function _prc380IsObj(v) { return !!v && typeof v === 'object' && !Array.isArray(v); }
/* 账上读到的数：是有限非负数才认，读不到返回 null（暂缺，不编） */
function _prc380ReadNum(v, cap) {
  var n = +v;
  if (v == null || !isFinite(n) || n < 0) return null;
  return Math.min(n, cap == null ? 1000000000000 : cap);
}
function _prc380Cash() {
  var st = _prc380State();
  var c = st && st.money ? st.money.cash : null;
  return (typeof c === 'number' && isFinite(c)) ? c : null;
}
function _prc380Reject(reason, msg, extra) {
  var r = { ok: false, reason: reason, msg: msg };
  if (extra) Object.keys(extra).forEach(function (k) { r[k] = extra[k]; });
  _prc380Msg = msg;
  return r;
}
function _prc380KindId(v) {
  if (_prc380Kinds.indexOf(v) >= 0) return v;
  var hit = null;
  _prc380Kinds.forEach(function (k) {
    if (_prc380KindNames[k] === v) hit = k;
  });
  return hit;
}
function _prc380TierByBp(bp) {
  var hit = null;
  _prc380Tiers.forEach(function (t) { if (t.bp === bp) hit = t; });
  return hit;
}
function _prc380TierIdx(bp) {
  for (var i = 0; i < _prc380Tiers.length; i++) {
    if (_prc380Tiers[i].bp === bp) return i;
  }
  return -1;
}
/* 试一周往哪边挪：没到最高一档就往上试，到了最高一档
 * 就往下试；安抚老客不挪档。 */
function _prc380TargetBp(kind, bp) {
  if (kind === 'soothe') return bp;
  var idx = _prc380TierIdx(bp);
  if (idx < 0) return null;
  return _prc380Tiers[idx >= _prc380Tiers.length - 1 ? idx - 1 : idx + 1].bp;
}
/* 照算术一个月营收变化：单量不变时，日营收乘档位变化
 * 的份量，再乘三十天。清洗时照同一笔算术重算对平。 */
function _prc380DeltaMonthly(dailyRev, fromBp, toBp) {
  return Math.round(dailyRev * (toBp / fromBp - 1) * 30);
}
/* 办事花费：底钱加照日营收算的跑动花费，封顶；清洗时
 * 照同一规矩重算对平。 */
function _prc380Cost(kind, dailyRev) {
  var kp = _prc380Params[kind];
  var rev = Math.max(0, Math.round(+dailyRev || 0));
  var sub = Math.round(rev * kp.revPct / 100) * 100;
  var total = Math.min(kp.capYuan, kp.baseYuan + sub);
  return { baseYuan: kp.baseYuan, subYuan: total - kp.baseYuan,
    totalYuan: total };
}
function _prc380BadId(id) {
  return id == null || String(id) === '' || String(id) === '__proto__' ||
    String(id) === 'constructor' || String(id) === 'prototype';
}
function _prc380Stores() {
  var st = _prc380State();
  var list = st && _prc380IsObj(st.stores) && Array.isArray(st.stores.list)
    ? st.stores.list : [];
  return list.filter(function (s) {
    return _prc380IsObj(s) && !_prc380BadId(s.id);
  }).slice(0, 1000);
}
function _prc380StoreById(id) {
  var found = null;
  _prc380Stores().forEach(function (s) {
    if (String(s.id) === String(id)) found = s;
  });
  return found;
}
function _prc380Open(store) {
  return !!store && (!store.status || store.status === '营业中');
}
/* 总部运营牵头人：读总部名单里运营管理中心那位（售价
 * 归口在那儿），读不到就只说总部运营，不编人名。 */
function _prc380OpsName() {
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
function _prc380HasState() {
  try {
    return !!(typeof GAME !== 'undefined' && GAME.state && GAME.state.cross &&
      GAME.state.cross.price380 &&
      typeof GAME.state.cross.price380 === 'object' &&
      !Array.isArray(GAME.state.cross.price380));
  } catch (e) { return false; }
}
function _prc380Blank(today) {
  var stores = {};
  try { Object.setPrototypeOf(stores, null); } catch (e) {}
  return { v: 1, seq: 0, engagedDay: today, stores: stores, entries: [] };
}
/* 下一张单号的序号：至多九位，旧记录序号顶到上限时挑
 * 一个眼下没占用的小序号，单号样子始终认得出。 */
function _prc380NextSeq(st0) {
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
 * 件、当时摆在哪一档；清洗留记录时这类先留。流水整本
 * 扫。 */
function _prc380JournalVerified() {
  var hits = [];
  var st = _prc380State();
  var journal = st && st.money ? st.money.journal : null;
  if (!Array.isArray(journal)) return hits;
  journal.forEach(function (e) {
    if (!e || typeof e !== 'object') return;
    var memo = String(e.memo || '');
    var kind = memo.indexOf('小步调价试一周 ') === 0 ? 'trial'
      : memo.indexOf('维持现价做老客安抚 ') === 0 ? 'soothe' : '';
    if (!kind) return;
    var m = /PR-(\d{8})-(\d{3,9})(?!\d)/.exec(memo);
    if (!m) return;
    var tierM = / 现价位档 (\S+)（单号 /.exec(memo);
    var biz = (e.bizRef && typeof e.bizRef === 'object' &&
      !Array.isArray(e.bizRef)) ? e.bizRef : null;
    if (!biz || biz.type !== 'price380' || biz.id == null) return;
    hits.push({
      docNo: m[0], kind: kind,
      day: Math.floor(_prc380Num(e.day, 0, 100000, 0)),
      amountYuan: Math.round(-_prc380Num(e.amountC, -10000000000000, 0, 0) / 100),
      tierName: tierM ? tierM[1] : '',
      bizId: String(biz.id),
    });
  });
  return hits;
}
/* 流水覆盖得到这天没有：总账在场且这天没被滚动淘汰，
 * 真办过的必在流水里留凭证；对不上凭证的记录是假的，
 * 不留、不设冷却（照信用那张卡原账对不上的口径）。总
 * 账不在场或这天已被淘汰，验不了，不拿它卡记录。 */
function _prc380JournalCovered(day) {
  var st = _prc380State();
  var money = st && _prc380IsObj(st.money) ? st.money : null;
  if (!money || !Array.isArray(money.journal)) return false;
  try {
    if (typeof LEDGER === 'undefined' || !LEDGER ||
        typeof LEDGER.post !== 'function') return false;
  } catch (e) { return false; }
  var dropped = +money.journalDroppedDay;
  return !(isFinite(dropped) && dropped >= day);
}
/* 坏档清洗：只认白名单字段。记录须种类对、店号样子对、
 * 价位档是四档之一、试到的档正好是相邻一档（安抚不挪
 * 档）、客单价正好是日营收除以单量、照算术的月营收变
 * 化重算对平、办事花费照规矩重算对平、单号样子对且单
 * 号里的日子与记录日子对得上、日子不在往后。合格记录
 * 先全筛出来再排新旧截断，前面堆多少垃圾也挤不掉真记
 * 录；重复单号在流水验真排序之后才去重，同单号优先留
 * 流水对得上的那笔。同一家店挨得比三十天还近的后到记
 * 录不留；每店上回日子与次数由留下的记录现算，单独塞
 * 的假日子不算数。只清洗已有状态，不给旧档添格。 */
function _prc380Clean(st) {
  if (!st || typeof st !== 'object' || Array.isArray(st)) return null;
  var today = _prc380Day();
  var P = _prc380Params;
  var hits = _prc380JournalVerified();
  var entries = [];
  (Array.isArray(st.entries) ? st.entries : [])
    .forEach(function (o) {
      if (!o || typeof o !== 'object' || Array.isArray(o)) return;
      var kind = _prc380KindId(o.kind);
      if (!kind || _prc380BadId(o.storeId)) return;
      var tierBp = Math.round(_prc380Num(o.tierBpBefore, 0, 1000, 0));
      if (!_prc380TierByBp(tierBp)) return;
      var targetBp = Math.round(_prc380Num(o.targetTierBpBefore, 0, 1000, 0));
      if (targetBp !== _prc380TargetBp(kind, tierBp)) return;
      var dailyRev = Math.round(_prc380Num(o.dailyRevBefore, 0, 100000000, 0));
      var orders = Math.round(_prc380Num(o.ordersBefore, 0, 1000000, 0));
      if (!(dailyRev > 0) || !(orders > 0)) return;
      if (Math.round(_prc380Num(o.ticketBefore, 0, 1000000, 0)) !==
          Math.round(dailyRev / orders)) return;
      var deltaMonthly = _prc380DeltaMonthly(dailyRev, tierBp, targetBp);
      if (Math.round(_prc380Num(o.deltaMonthlyBefore, -100000000, 100000000, 100000001)) !==
          deltaMonthly) return;
      var cost = _prc380Cost(kind, dailyRev);
      if (Math.round(_prc380Num(o.baseYuan, 0, 1e12, 0)) !== cost.baseYuan ||
          Math.round(_prc380Num(o.subYuan, 0, 1e12, 0)) !== cost.subYuan ||
          Math.round(_prc380Num(o.totalYuan, 0, 1e12, 0)) !== cost.totalYuan) return;
      var rating = null;
      if (o.ratingBefore != null) {
        var rn = _prc380Num(o.ratingBefore, -1, 5, -1);
        if (!(rn >= 0)) return;
        rating = _prc380Round1(rn);
      }
      var profit = null;
      if (o.profitBefore != null) {
        var pn = _prc380Num(o.profitBefore, -100000001, 100000000, -100000001);
        if (!(pn > -100000001)) return;
        profit = Math.round(pn);
      }
      var day = Math.round(_prc380Num(o.day, 0, 100000, 0));
      if (!(day >= 1) || day > today) return;
      var docNo = String(o.docNo || '');
      var m = /^PR-(\d{8})-(\d{3,9})$/.exec(docNo);
      if (!m || m[1] !== _prc380Ymd(day)) return;
      entries.push({
        id: 'price380-' + (+m[2]), docNo: docNo, kind: kind,
        kindName: _prc380KindNames[kind],
        storeId: String(o.storeId),
        storeName: String(o.storeName || '门店').slice(0, 60),
        tierBpBefore: tierBp, targetTierBpBefore: targetBp,
        ticketBefore: Math.round(dailyRev / orders),
        ordersBefore: orders, dailyRevBefore: dailyRev,
        deltaMonthlyBefore: deltaMonthly,
        ratingBefore: rating, profitBefore: profit,
        baseYuan: cost.baseYuan, subYuan: cost.subYuan,
        totalYuan: cost.totalYuan,
        day: day, basis: String(o.basis || '').slice(0, 240),
        seqNo: +m[2], verified: false,
      });
    });
  /* 公司流水一笔只认一笔记录：认领绑流水上的 bizRef
   * （店号对上）加单号、日子、金额、摘要里的种类与价
   * 位档，假记录换家店、换个种类抢不到真记录那笔流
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
          hits[i].tierName === _prc380TierByBp(e.tierBpBefore).name) {
        hits.splice(i, 1);
        e.verified = true;
        break;
      }
    }
  });
  /* 流水覆盖得到却对不上凭证的假记录整笔不留，不设冷
   * 却堵真干预；流水验不了的旧记录照留。 */
  entries = entries.filter(function (e) {
    return e.verified || !_prc380JournalCovered(e.day);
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
      Math.round(_prc380Num(st.engagedDay, 0, 100000, 0))),
    stores: storeRecs, entries: entries,
  };
}
function _prc380Peek() {
  if (!_prc380HasState()) return null;
  try {
    var clean = _prc380Clean(GAME.state.cross.price380);
    if (clean) GAME.state.cross.price380 = clean;
    return clean;
  } catch (e) { return null; }
}
function _prc380Ensure() {
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return null;
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object' ||
      Array.isArray(GAME.state.cross)) {
    GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  if (!_prc380HasState()) GAME.state.cross.price380 = _prc380Blank(_prc380Day());
  return _prc380Peek();
}
/* 读档后以存档为准：传存档里的 price380，旧档传
 * undefined 删掉残留，不串档。 */
function price380Restore(saved) {
  if (arguments.length === 0) return _prc380Peek();
  _prc380Msg = ''; _prc380Confirm = ''; _prc380SelId = '';
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return null;
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object' ||
      Array.isArray(GAME.state.cross)) {
    GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  if (saved && typeof saved === 'object' && !Array.isArray(saved)) {
    GAME.state.cross.price380 =
      _prc380Clean(JSON.parse(JSON.stringify(saved)));
  } else {
    delete GAME.state.cross.price380;
  }
  return _prc380Peek();
}

/* ---------- 读现账（只读，不落键、不替别家的账落键） ---------- */
/* 现价位档：门店售价的读法在场就照它读（没记过档的店
 * 按平常价卖，这是门店售价那条路的规矩）；不在场只认
 * 门店对象上记着的那一档，认不到返回 null 明说暂缺。 */
function _prc380TierOf(store) {
  var v = null;
  try {
    if (typeof rivalGetPriceFactor === 'function') v = rivalGetPriceFactor(store);
  } catch (e) {}
  if (v == null && typeof store.priceFactor === 'number') v = store.priceFactor;
  if (typeof v !== 'number' || !isFinite(v)) return null;
  var bp = Math.round(v * 100);
  return _prc380TierByBp(bp) ? bp : null;
}
/* 四类结伴客人构成：守卫读结伴客人那张账，只抄名字、
 * 订单占比与每桌花费的样子；不在场返回 null 明说暂缺，
 * 不编构成。 */
function _prc380GroupsOf(store) {
  try {
    if (typeof popSocialOf !== 'function') return null;
    var r = popSocialOf(store);
    if (!r || !Array.isArray(r.groups) || !r.groups.length) return null;
    var groups = r.groups.slice(0, 8).map(function (g) {
      if (!_prc380IsObj(g)) return null;
      var share = _prc380ReadNum(g.share, 1);
      var mul = _prc380ReadNum(g.ticketMul, 10);
      return {
        name: String(g.name || '客人').slice(0, 20),
        sharePct: share == null ? null : _prc380Round1(share * 100),
        ticketMul: mul == null ? null : Math.round(mul * 100) / 100,
      };
    }).filter(Boolean);
    return groups.length ? groups : null;
  } catch (e) { return null; }
}
/* 街坊价格敏感的样子：守卫读街坊画像，只抄说法；不在
 * 场返回空，明说暂缺。 */
function _prc380PriceSensOf(store, today) {
  try {
    if (typeof popProfileOf !== 'function') return '';
    var p = popProfileOf(store, today);
    if (!p) return '';
    var name = String(p.priceName || '').trim().slice(0, 30);
    return name;
  } catch (e) { return ''; }
}
/* 一家店眼下这一串：价位档与客单单量→四客群与口碑→
 * 涨一档降一档的算术→毛利与集团现金。哪一环读不到就
 * 明说暂缺，不拿寻常数冒充。 */
function _prc380Row(store, today) {
  var ld = _prc380IsObj(store.lastDay) ? store.lastDay : {};
  var todayRevenue = _prc380ReadNum(store.revenue, 100000000);
  var lastRevenue = _prc380ReadNum(ld.revenue, 100000000);
  var lastOrders = _prc380ReadNum(ld.orders, 1000000);
  var todayCust = _prc380ReadNum(store.todayCust, 1000000);
  /* 营收与单量成对读：昨日一对齐全就用昨日，今日结账
   * 客人齐全就用今日，客单价才是同一天的除法。 */
  var dailyRev = null, orders = null, revApprox = false, revPaired = false;
  if (lastRevenue > 0 && lastOrders > 0) {
    dailyRev = Math.round(lastRevenue);
    orders = Math.round(lastOrders);
    revApprox = true;
    revPaired = true;
  } else if (todayRevenue > 0 && todayCust > 0) {
    dailyRev = Math.round(todayRevenue);
    orders = Math.round(todayCust);
    revPaired = true;
  } else {
    /* 客单不跨日拼凑：今天的营收配昨天的单量、昨天的
     * 营收配今天的客人，除出来的客单价是假的。营收与
     * 单量各摆各的，客单明说算不了，也不能拿它办事。 */
    var rev = todayRevenue == null ? lastRevenue : todayRevenue;
    dailyRev = rev == null ? null : Math.round(rev);
    revApprox = !(todayRevenue > 0) && lastRevenue > 0;
    orders = lastOrders > 0 ? Math.round(lastOrders)
      : todayCust > 0 ? Math.round(todayCust) : null;
  }
  var tierBp = _prc380TierOf(store);
  var tier = tierBp == null ? null : _prc380TierByBp(tierBp);
  var idx = tierBp == null ? -1 : _prc380TierIdx(tierBp);
  var upBp = idx >= 0 && idx < _prc380Tiers.length - 1
    ? _prc380Tiers[idx + 1].bp : null;
  var downBp = idx > 0 ? _prc380Tiers[idx - 1].bp : null;
  var rating = _prc380ReadNum(store.rating, 5);
  var row = {
    id: String(store.id), rawId: store.id,
    name: String(store.name || '门店').slice(0, 60),
    city: String(store.city || '').slice(0, 20),
    zone: String(store.zone || '').slice(0, 20),
    kind: String(store.kind || '').slice(0, 20),
    mgr: String(store.mgr || '').trim().slice(0, 24),
    open: _prc380Open(store),
    status: String(store.status || '营业中').slice(0, 20),
    tierBp: tierBp, tierName: tier ? tier.name : '',
    upBp: upBp, upName: upBp == null ? '' : _prc380TierByBp(upBp).name,
    downBp: downBp, downName: downBp == null ? '' : _prc380TierByBp(downBp).name,
    dailyRev: dailyRev, orders: orders, revApprox: revApprox,
    revPaired: revPaired,
    ticket: revPaired && dailyRev > 0 && orders > 0
      ? Math.round(dailyRev / orders) : null,
    rating: rating == null ? null : _prc380Round1(rating),
    groups: null, priceSensName: '',
    up: null, down: null, profit: null,
    helpCount: 0, lastDay: 0, lastTxt: '', nextDay: 0, nextTxt: '',
    missing: [],
  };
  /* 涨一档、降一档只做算术：每单多收少收、单量不变时
   * 日营收与月营收变化、保住营收单量要变几成。 */
  var arith = function (toBp) {
    if (toBp == null || !revPaired || !(dailyRev > 0) ||
        !(orders > 0)) return null;
    var ticketNow = dailyRev / orders;
    return {
      toBp: toBp, toName: _prc380TierByBp(toBp).name,
      pct: _prc380Round1((toBp / tierBp - 1) * 100),
      ticketYuan: Math.round(ticketNow * toBp / tierBp),
      ticketDeltaYuan: Math.round(ticketNow * (toBp / tierBp - 1)),
      dailyDeltaYuan: Math.round(dailyRev * (toBp / tierBp - 1)),
      monthlyDeltaYuan: _prc380DeltaMonthly(dailyRev, tierBp, toBp),
      keepOrdersPct: _prc380Round1((tierBp / toBp - 1) * 100),
    };
  };
  row.up = arith(upBp);
  row.down = arith(downBp);
  if (!row.open) return row;
  row.groups = _prc380GroupsOf(store);
  row.priceSensName = _prc380PriceSensOf(store, today);
  /* 本月毛利与利润拆解：只认挂店号流水逐分对平的那一
   * 份，毛利是营收减食材钱。 */
  try {
    if (typeof cost354StoreView === 'function') {
      var pv = cost354StoreView(store.id);
      if (pv && pv.known && pv.revC != null && pv.profitC != null) {
        var foodRow = null;
        if (pv.variable && Array.isArray(pv.variable.rows)) {
          pv.variable.rows.forEach(function (r) {
            if (r && r.acct === 'food') foodRow = r;
          });
        }
        var revYuan = Math.round(pv.revC / 100);
        var foodYuan = foodRow && foodRow.amtC != null
          ? Math.round(foodRow.amtC / 100) : null;
        row.profit = {
          ymTxt: String(pv.ymTxt || ''),
          revYuan: revYuan, foodYuan: foodYuan,
          grossYuan: foodYuan == null ? null : revYuan - foodYuan,
          grossPct: foodYuan == null || !(revYuan > 0) ? null
            : _prc380Round1((revYuan - foodYuan) / revYuan * 100),
          profitYuan: Math.round(pv.profitC / 100),
          profitPct: pv.profitPct == null ? null : pv.profitPct,
        };
      }
    }
  } catch (e) {}
  if (tierBp == null) row.missing.push('现价位档');
  if (dailyRev == null) row.missing.push('日营收');
  if (orders == null) row.missing.push('一天多少单');
  if (!row.groups) row.missing.push('四类结伴客人构成');
  if (row.rating == null) row.missing.push('评分');
  if (!row.profit) row.missing.push('本月毛利与利润拆解');
  return row;
}

/* 干预一回的账：照日营收算办事花费，能不能办、为什么
 * 不能，都在这里说清。 */
function _prc380Step(row, kind, today, cash) {
  var cost = row && row.dailyRev > 0
    ? _prc380Cost(kind, row.dailyRev)
    : { baseYuan: _prc380Params[kind].baseYuan, subYuan: 0, totalYuan: 0 };
  var why = '';
  if (!row) why = '没认出这是哪家店';
  else if (!row.open) {
    why = '这家店眼下没在营业（' + row.status + '），售价的事等开起来再办';
  } else if (row.tierBp == null) {
    why = '这家店现价位档暂缺，先等售价记进来，不凭空花钱';
  } else if (!(row.dailyRev > 0) || !(row.orders > 0) || !row.revPaired) {
    why = '这家店日营收与单量暂缺，客单价算不出来，先等账记进来再办';
  } else if (row.nextDay > today) {
    why = '上回' + row.lastTxt + '刚给这家店办过，' +
      row.nextTxt + '之后再办下一回';
  } else if (cash == null) why = '公司现金的账还没对上，先不办';
  else if (cash < cost.totalYuan) {
    why = '这一回要花 ' + _prc380Money(cost.totalYuan) +
      '，公司现金只有 ' + _prc380Money(cash) + '，还差 ' +
      _prc380Money(cost.totalYuan - cash);
  }
  return {
    kind: kind, kindName: _prc380KindNames[kind],
    baseYuan: cost.baseYuan, subYuan: cost.subYuan,
    totalYuan: cost.totalYuan,
    can: !why, why: why || '现在就可以办',
  };
}
/* 选中店的链条逐环摆：每一环读数与一句话，读不到明说
 * 暂缺；机会成本与三方关系各占一环。 */
function _prc380Chain(row, group, opsName) {
  var steps = [];
  if (!row) return steps;
  var mgrTxt = row.mgr ? '店长' + row.mgr : '店长还没登记';
  if (!row.open) {
    steps.push({ key: 'closed', label: '这家店眼下没在营业',
      value: row.status, known: true,
      text: mgrTxt + '带着的这家店眼下没在营业，售价这串先摆不了，等开起来再看。' });
    return steps;
  }
  /* 一、现价位档与客单单量 */
  var tierText;
  if (row.tierBp == null) {
    tierText = '这家店现价位档暂缺，售价这串先摆不了，不编档位；' +
      mgrTxt + '手里这份售价记进来，这里就会摆出来。';
  } else {
    tierText = '这家店眼下按「' + row.tierName + '」卖' +
      (row.kind ? '，做的是' + row.kind : '') +
      (row.dailyRev != null
        ? '，' + (row.revApprox ? '昨日营收约 ' : '今日营收约 ') +
          _prc380Money(row.dailyRev) : '，日营收暂缺') +
      (row.orders != null ? '、约 ' + row.orders.toLocaleString('zh-CN') + ' 单' : '、单量暂缺') +
      (row.ticket != null ? '，客单价约 ' + _prc380Money(row.ticket) : '，客单价先算不了') +
      '。' + (row.upBp != null
        ? '往上还能挪到「' + row.upName + '」'
        : '已经是最高一档，再往上没档可挪') +
      (row.downBp != null
        ? '，往下能挪到「' + row.downName + '」' : '，已经是最低一档') + '。';
  }
  steps.push({ key: 'tier', label: '一、现价位档与客单单量',
    known: row.tierBp != null && row.ticket != null,
    value: row.tierBp == null ? '暂缺'
      : row.tierName + (row.ticket != null ? ' · 客单约 ' + _prc380Money(row.ticket) : ''),
    text: tierText });
  /* 二、四客群与口碑 */
  var guestText;
  if (!row.groups && row.rating == null) {
    guestText = '四类结伴客人构成与评分都暂缺，谁在为这家店的价买单先看不了，不编构成、不编评分。';
  } else {
    guestText = (row.groups
      ? '结伴客人里' + row.groups.map(function (g) {
          return g.name + (g.sharePct != null ? '约占订单 ' + g.sharePct + '%' : '占比暂缺') +
            (g.ticketMul != null ? '、每桌花费约是散客的 ' + g.ticketMul + ' 倍' : '');
        }).join('；') + '。'
      : '四类结伴客人构成暂缺，先只照评分摆，不编构成。') +
      (row.rating != null
        ? '这家店评分 ' + row.rating + ' 分，' +
          (row.rating >= 4.5 ? '口碑撑得住，价往上挪一挪客人未必翻脸'
            : row.rating >= 4.0 ? '口碑不差，涨价要先把出品与分量稳住'
            : '口碑偏弱，涨价先伤的正是还肯来的客人') + '。'
        : '评分暂缺，口碑先看不了。') +
      (row.priceSensName
        ? '周边街坊对价格的样子是「' + row.priceSensName + '」。'
        : '') +
      '价格敏感的客人对价最上心：涨一档先走的多半是他们，' +
      '品牌忠诚与高收入的客人更看重出品与新鲜，降一档招得回价格敏感的客人、' +
      '却把每单的毛利先让出去一截。';
  }
  steps.push({ key: 'guests', label: '二、四客群与口碑',
    known: !!row.groups || row.rating != null,
    value: row.rating != null ? '评分 ' + row.rating + ' 分' : '暂缺',
    text: guestText });
  /* 三、涨一档降一档的算术 */
  var arithText;
  if (!row.up && !row.down) {
    arithText = '价位档或营收单量暂缺，挪一档多收少收多少先算不了，不编数。';
  } else {
    var one = function (a, verb) {
      if (!a) return '';
      return verb + '到「' + a.toName + '」，每单' +
        (a.ticketDeltaYuan >= 0 ? '多收约 ' : '少收约 ') +
        _prc380Money(Math.abs(a.ticketDeltaYuan)) +
        '、客单价约 ' + _prc380Money(a.ticketYuan) +
        '；单量一个不少的话，日营收' + _prc380SignedMoney(a.dailyDeltaYuan) +
        '、一个月营收' + _prc380SignedMoney(a.monthlyDeltaYuan) +
        '；要保住眼下的营收，单量得' +
        (a.keepOrdersPct > 0 ? '多约 ' + a.keepOrdersPct + '%'
          : a.keepOrdersPct < 0 ? '少约 ' + Math.abs(a.keepOrdersPct) + '% 也够'
          : '不变') + '。';
    };
    arithText = one(row.up, '往上挪一档') + one(row.down, '往下挪一档') +
      '这几笔全是现账数字的加减乘除：客人会因此多来少来多少，这里不编数，' +
      '真挪了档，一个月后回看单量与评分变没变。';
  }
  steps.push({ key: 'arith', label: '三、涨一档降一档怎么算',
    known: !!(row.up || row.down),
    value: row.up ? '涨一档月营收' + _prc380SignedMoney(row.up.monthlyDeltaYuan)
      : row.down ? '降一档月营收' + _prc380SignedMoney(row.down.monthlyDeltaYuan)
      : '暂缺',
    text: arithText });
  /* 四、毛利与集团现金 */
  var moneyText;
  if (!row.profit && !row.up && !row.down) {
    moneyText = '本月毛利拆解与挪档算术都暂缺，涨价传到账上多少先算不了，不编数。';
  } else {
    moneyText = (row.profit
      ? row.profit.ymTxt + '挂这家店号的流水拆开：营收 ' +
        _prc380Money(row.profit.revYuan) +
        (row.profit.foodYuan != null
          ? '，食材钱 ' + _prc380Money(row.profit.foodYuan) +
            '，毛利 ' + _prc380Money(row.profit.grossYuan) +
            (row.profit.grossPct != null
              ? '（每卖一百块钱，扣掉食材钱剩约 ' + row.profit.grossPct + ' 元）' : '')
          : '，食材钱暂缺，毛利先算不了') +
        '，经营利润 ' + _prc380Money(row.profit.profitYuan) +
        (row.profit.profitPct != null
          ? '（利润率 ' + row.profit.profitPct + '%）' : '') + '。'
      : '本月毛利与利润拆解暂缺，挂店号的流水还没认到，不编拆分。') +
      (row.up
        ? '往上挪一档、单量与食材钱都不变的话，每月多收的 ' +
          _prc380Money(row.up.monthlyDeltaYuan) +
          ' 就整截落进毛利与利润，集团现金一个月多进这一截；' +
          '可价格敏感的客人若走掉，单量先掉，多收的先被少卖的吃掉。'
        : row.down
          ? '已经是最高一档，往下挪一档、单量与食材钱都不变的话，每月少收 ' +
            _prc380Money(Math.abs(row.down.monthlyDeltaYuan)) +
            '，毛利与集团现金就少这一截，除非单量补回来。'
          : '') +
      (group && group.openCount > 0
        ? '全公司营业店日营收加起来约 ' + _prc380Money(group.totalDailyRev) +
          (group.upMonthlyDeltaYuan > 0
            ? '，还没到最高一档的店都往上挪一档、单量不变的话，一个月营收一共' +
              _prc380SignedMoney(group.upMonthlyDeltaYuan)
            : '') +
          '；公司现金眼下 ' +
          (group.cashYuan == null ? '暂缺' : _prc380Money(group.cashYuan)) + '。'
        : '');
  }
  steps.push({ key: 'money', label: '四、毛利与集团现金',
    known: !!row.profit || !!(row.up || row.down),
    value: row.profit && row.profit.grossYuan != null
      ? '本月毛利 ' + _prc380Money(row.profit.grossYuan) : '暂缺',
    text: moneyText });
  /* 五、机会成本：试一周占现金 vs 维持现价安抚老客 */
  var trialCost = row.dailyRev > 0
    ? _prc380Cost('trial', row.dailyRev).totalYuan : null;
  var sootheCost = row.dailyRev > 0
    ? _prc380Cost('soothe', row.dailyRev).totalYuan : null;
  var targetBp = row.tierBp == null ? null : _prc380TargetBp('trial', row.tierBp);
  var trialArith = targetBp != null && targetBp > row.tierBp ? row.up : row.down;
  var oppText;
  if (trialCost == null || !trialArith) {
    oppText = '日营收或价位档暂缺，试一周与安抚老客哪头划算先算不了；' +
      '现金先留在公司账上，等账记进来再比。';
  } else {
    oppText = '小步调价试一周眼下要花 ' + _prc380Money(trialCost) +
      ' 办事费，现金先出去这一截，换的是把「' + trialArith.toName +
      '」先试卖一周、看客人买不买账再定正式改不改；维持现价做老客安抚花 ' +
      _prc380Money(sootheCost) + '，便宜些，价不动、先把老客的心稳住。' +
      '什么都不办，价就停在「' + row.tierName + '」，照算术一个月营收' +
      _prc380SignedMoney(trialArith.monthlyDeltaYuan) +
      '的那一截就摆在桌上没人去拿、或是没人去让；办事费跟那一截比约是 ' +
      (trialArith.monthlyDeltaYuan !== 0
        ? _prc380Round1(trialCost / Math.abs(trialArith.monthlyDeltaYuan) * 100) + '%'
        : '算不了') +
      '。哪头划算，看这家店评分撑不撑得住、价格敏感的客人多不多、现金眼下紧不紧。';
  }
  steps.push({ key: 'opportunity', label: '五、试一周还是安抚老客',
    known: trialCost != null && !!trialArith,
    value: trialArith
      ? '挪一档月营收' + _prc380SignedMoney(trialArith.monthlyDeltaYuan) : '暂缺',
    text: oppText });
  /* 六、三方关系 */
  var opsTxt = opsName
    ? '总部运营（运营管理中心' + opsName + '牵头）' : '总部运营';
  steps.push({ key: 'people', label: '六、谁和谁连着', known: true,
    value: mgrTxt,
    text: mgrTxt + '守着这家店的出品、分量与店员话术，价一动先听见客人抱怨的是他；' +
      '老客认的是这家店的味道与实在，涨价先伤价格敏感的老客、安抚先稳的也是他们；' +
      opsTxt + '管各家店的价位档与试卖安排，老板亲手定试一周还是安抚、' +
      '这一笔钱花不花。售价先动的是每单多收少收，跟着动的是单量与评分，' +
      '再往后才是毛利与集团现金，拖着不试也不安抚，客人用脚投票先来。' });
  return steps;
}
/* ---------- 一个月回看：办时各环读数对眼下同一家店 ---------- */
function _prc380EntryView(e, rowById, today) {
  var row = rowById[e.storeId] || null;
  var dueDay = e.day + _prc380Params.windowDays;
  var cmp = function (label, before, now) {
    if (before == null && now == null) return '';
    return label + '办时' + (before == null ? '暂缺' : before) +
      '、眼下' + (now == null ? '暂缺' : now);
  };
  var parts = [
    cmp('价位档', _prc380TierByBp(e.tierBpBefore).name,
      row && row.tierName ? row.tierName : null),
    cmp('客单价', _prc380Money(e.ticketBefore),
      row && row.ticket != null ? _prc380Money(row.ticket) : null),
    cmp('一天单量', e.ordersBefore + ' 单',
      row && row.orders != null ? row.orders + ' 单' : null),
    cmp('日营收', _prc380Money(e.dailyRevBefore),
      row && row.dailyRev != null ? _prc380Money(row.dailyRev) : null),
    cmp('评分', e.ratingBefore == null ? null : e.ratingBefore + ' 分',
      row && row.rating != null ? row.rating + ' 分' : null),
    cmp('本月利润', e.profitBefore == null ? null : _prc380Money(e.profitBefore),
      row && row.profit ? _prc380Money(row.profit.profitYuan) : null),
  ].filter(Boolean);
  var text = _prc380Date(e.day) + '给' + e.storeName + e.kindName +
    '（单号 ' + e.docNo + '），花了' +
    _prc380Money(e.totalYuan) + '；' + parts.join('；') +
    (today >= dueDay
      ? '。已经满一个月，变化只对照，不都算到这一笔头上。'
      : '。还没满一个月，' + _prc380Date(dueDay) + '再回看，变化只对照。');
  return {
    docNo: e.docNo, kind: e.kind, kindName: e.kindName,
    storeId: e.storeId, storeName: e.storeName,
    tierBpBefore: e.tierBpBefore,
    tierBpNow: row ? row.tierBp : null,
    ticketBefore: e.ticketBefore, ticketNow: row ? row.ticket : null,
    ordersBefore: e.ordersBefore, ordersNow: row ? row.orders : null,
    dailyRevBefore: e.dailyRevBefore,
    dailyRevNow: row ? row.dailyRev : null,
    ratingBefore: e.ratingBefore, ratingNow: row ? row.rating : null,
    profitBefore: e.profitBefore,
    profitNow: row && row.profit ? row.profit.profitYuan : null,
    deltaMonthlyBefore: e.deltaMonthlyBefore,
    totalYuan: e.totalYuan, day: e.day, dateTxt: _prc380Date(e.day),
    dueTxt: _prc380Date(dueDay), due: today >= dueDay,
    text: text,
  };
}
function _prc380Review(st, rowById, today) {
  var P = _prc380Params;
  var history = st ? st.entries.map(function (e) {
    return _prc380EntryView(e, rowById, today);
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
      _prc380Money(recent.totalYuan) + '；再往前一个月办过' +
      earlier.count + '回，共花' + _prc380Money(earlier.totalYuan) +
      '。每回办时价位档、客单价、单量、日营收、评分多少，' +
      '眼下各是多少，都在下面对照。'
    : '近一个月还没亲手给哪家店小步调价试一周或维持现价做老客安抚' +
      (earlier.count
        ? '；再往前一个月办过' + earlier.count + '回，共花' +
          _prc380Money(earlier.totalYuan) + '。'
        : '；哪家店的价该动一动、哪家店的老客该稳一稳，就亲手办一回，一个月后回看。');
  return { recent: recent, earlier: earlier, text: text, history: history };
}

/* ---------- 只读现状 ---------- */
function price380View(selId) {
  var P = _prc380Params;
  var today = _prc380Day();
  var cash = _prc380Cash();
  var st = _prc380Peek();
  var opsName = _prc380OpsName();
  var rows = _prc380Stores().map(function (s) {
    return _prc380Row(s, today);
  });
  var rowById = Object.create(null);
  rows.forEach(function (r) {
    rowById[r.id] = r;
    var rec = st && st.stores ? st.stores[r.id] : null;
    r.helpCount = rec ? rec.count : 0;
    r.lastDay = rec ? rec.lastDay : 0;
    r.lastTxt = r.lastDay ? _prc380Date(r.lastDay) : '';
    r.nextDay = r.lastDay ? r.lastDay + P.coolDays : 0;
    r.nextTxt = r.nextDay > today ? _prc380Date(r.nextDay) : '';
  });
  rows.sort(function (a, b) {
    if (a.open !== b.open) return a.open ? -1 : 1;
    var ad = a.up ? a.up.monthlyDeltaYuan : -1;
    var bd = b.up ? b.up.monthlyDeltaYuan : -1;
    if (bd !== ad) return bd - ad;
    return (b.dailyRev || 0) - (a.dailyRev || 0);
  });
  var want = selId != null && selId !== '' ? String(selId) : _prc380SelId;
  var sel = want ? rowById[want] || null : null;
  if (!sel) {
    sel = rows.filter(function (r) { return r.open; })[0] || rows[0] || null;
  }
  var group = {
    cashYuan: cash,
    openCount: rows.filter(function (r) { return r.open; }).length,
    totalDailyRev: rows.reduce(function (n, r) {
      return n + (r.open && r.dailyRev != null ? r.dailyRev : 0);
    }, 0),
    upMonthlyDeltaYuan: rows.reduce(function (n, r) {
      return n + (r.open && r.up ? r.up.monthlyDeltaYuan : 0);
    }, 0),
    topTierCount: rows.filter(function (r) {
      return r.open && r.tierBp === 110;
    }).length,
  };
  var missing = [];
  if (cash == null) {
    missing.push('公司现金的账还没对上，干预要花多少、够不够付先看不了。');
  }
  if (!rows.length) {
    missing.push('门店名单暂缺，哪家店的价该动先看不了；门店记进来，这里就会摆出来。');
  } else if (sel && sel.open && sel.missing.length) {
    missing.push(sel.name + '的' + sel.missing.join('、') +
      '暂缺，读到多少摆多少，不拿估算数充数。');
  }
  var review = _prc380Review(st, rowById, today);
  var text;
  if (!rows.length) {
    text = '门店名单还没对上，哪家店菜品涨价这里先看不了，不编价位档。';
  } else if (!sel) {
    text = '眼下没有门店可看。';
  } else if (!sel.open) {
    text = sel.name + '眼下没在营业（' + sel.status +
      '），售价这串先摆不了。' +
      (cash == null ? '' : '公司现金眼下 ' + _prc380Money(cash) + '。');
  } else {
    text = '营业店 ' + group.openCount + ' 家，日营收加起来约 ' +
      _prc380Money(group.totalDailyRev) +
      (group.upMonthlyDeltaYuan > 0
        ? '；还没到最高一档的店都往上挪一档、单量不变的话，一个月营收一共' +
          _prc380SignedMoney(group.upMonthlyDeltaYuan)
        : '') +
      '。眼下看的是' + sel.name +
      (sel.tierBp == null
        ? '，现价位档暂缺'
        : '，眼下按「' + sel.tierName + '」卖') +
      (sel.ticket != null ? '，客单价约 ' + _prc380Money(sel.ticket) : '') +
      (sel.orders != null ? '，一天约 ' + sel.orders + ' 单' : '') +
      (sel.rating != null ? '，评分 ' + sel.rating + ' 分' : '') +
      '。' + (cash == null ? '' : '公司现金眼下 ' + _prc380Money(cash) + '。');
  }
  return {
    known: rows.length > 0, day: today, dateTxt: _prc380Date(today),
    cashYuan: cash, opsName: opsName, group: group,
    rows: rows.slice(0, P.topRows), allRows: rows,
    openCount: group.openCount,
    upMonthlyDeltaYuan: group.upMonthlyDeltaYuan,
    selId: sel ? sel.id : '', sel: sel,
    chain: sel ? _prc380Chain(sel, group, opsName) : [],
    steps: sel ? {
      trial: _prc380Step(sel, 'trial', today, cash),
      soothe: _prc380Step(sel, 'soothe', today, cash),
    } : null,
    history: review.history, review: review,
    missing: missing, text: text,
  };
}

/* ---------- 大额核对（与其它部门同一道门） ---------- */
function _prc380Gate(fee, opts, what) {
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
      _prc380Money(fee) + '，没确认之前一分钱不动。',
  };
}
function _prc380GateRollback(opts) {
  try {
    if (typeof governanceMajorGateRollback === 'function') {
      governanceMajorGateRollback(opts);
    }
  } catch (e) {}
}
function _prc380GateCommit(opts) {
  try {
    if (typeof governanceMajorGateCommit === 'function') {
      governanceMajorGateCommit(opts);
    }
  } catch (e) {}
}
/* 公司现金一处出口：试一周与安抚老客的办事费只从这里
 * 走，misc 科目、挂这家店店号。付不出去整笔不动。 */
function _prc380PayCompany(total, why, storeId) {
  try {
    return !!(typeof GAME !== 'undefined' && GAME.mut && GAME.mut.money &&
      typeof GAME.mut.money.spend === 'function' &&
      GAME.mut.money.spend(total, why,
        { acct: 'misc', bizRef: { type: 'price380', id: storeId },
          memo: why }));
  } catch (e) { return false; }
}

/* ---------- 亲手干预：小步调价试一周 / 维持现价做老客安抚（两步确认） ---------- */
function price380Help(storeId, kindName, confirmed, opts) {
  opts = (opts && typeof opts === 'object' && !Array.isArray(opts)) ? opts : {};
  var kind = _prc380KindId(kindName);
  if (!kind) {
    return _prc380Reject('kind',
      '没认出办哪一件，先选小步调价试一周还是维持现价做老客安抚再办，钱一分没动。');
  }
  var store = _prc380StoreById(storeId);
  if (!store) {
    return _prc380Reject('store',
      '没认出这是哪家店，先选一家店再办，钱一分没动。');
  }
  var today = _prc380Day();
  var view = price380View(store.id);
  var row = view.sel;
  var step = view.steps ? view.steps[kind] : null;
  if (!row || String(row.id) !== String(store.id) || !step || !step.can) {
    return _prc380Reject('help',
      row && String(row.id) === String(store.id)
        ? row.name + '这一回先办不了：' + (step ? step.why : '这家店的账暂缺') +
          '，钱一分没动。'
        : '这家店的账暂缺，先不办，钱一分没动。',
      { storeId: String(store.id), kind: kind,
        tierBp: row ? row.tierBp : null,
        totalYuan: step ? step.totalYuan : 0 });
  }
  var targetBp = _prc380TargetBp(kind, row.tierBp);
  var targetName = _prc380TierByBp(targetBp).name;
  var deltaMonthly = _prc380DeltaMonthly(row.dailyRev, row.tierBp, targetBp);
  if (confirmed !== true) {
    _prc380Confirm = kind + ':' + row.id;
    _prc380SelId = row.id;
    return _prc380Reject('confirm',
      '真要给' + row.name + step.kindName + '吗？这家店眼下按「' +
      row.tierName + '」卖，客单价约 ' + _prc380Money(row.ticket) +
      '、一天约 ' + row.orders + ' 单、日营收约 ' +
      _prc380Money(row.dailyRev) +
      (row.rating != null ? '、评分 ' + row.rating + ' 分' : '') +
      '。' + (kind === 'trial'
        ? '请总部运营带着店长把「' + targetName +
          '」先试卖一周：新菜单与价牌、店员话术、老客提前打招呼，办事底钱 '
        : '价不动，店长带着店员给老客送小菜、回访、把分量与出品稳住，办事底钱 ') +
      _prc380Money(step.baseYuan) + '、跑动花费 ' +
      _prc380Money(step.subYuan) + '，一共 ' +
      _prc380Money(step.totalYuan) +
      '，钱从公司现金出。' + (kind === 'trial'
        ? '照算术单量不变的话，挪到「' + targetName + '」一个月营收' +
          _prc380SignedMoney(deltaMonthly) +
          '，客人会多来少来多少不打包票，价格敏感的客人先有反应。'
        : '价停在「' + row.tierName + '」，先把老客的心稳住。') +
      '这一笔只记你亲手办过这件事和当时价位档客单单量，' +
      '不改门店售价档，正式改价仍走门店售价那条路，' +
      '同一截营收不算两遍。一个月后回看当时与眼下对照。想好了再确认，什么都还没变。',
      { needConfirm: true, storeId: row.id, kind: kind,
        tierBp: row.tierBp, targetTierBp: targetBp,
        ticket: row.ticket, orders: row.orders,
        dailyRev: row.dailyRev, deltaMonthly: deltaMonthly,
        totalYuan: step.totalYuan });
  }
  var gateOpts = {
    confirm: true, founderConfirmed: opts.founderConfirmed === true,
  };
  var gate = _prc380Gate(step.totalYuan, gateOpts, '这一回干预');
  if (gate) { _prc380Msg = gate.msg; return gate; }
  /* 确认了才落键；办不成把新格收走，整笔零副作用 */
  var hadKey = _prc380HasState();
  var st = _prc380Ensure();
  var undoKey = function () {
    if (!hadKey) {
      try { delete GAME.state.cross.price380; } catch (e) {}
    }
  };
  if (!st) {
    _prc380GateRollback(gateOpts);
    return _prc380Reject('state', '眼下记不下这一笔，过会儿再试，钱一分没动。');
  }
  /* 动手前再对一遍价位档与客单单量，对不上整笔不动 */
  var fresh = price380View(store.id);
  var freshRow = fresh.sel;
  var freshStep = fresh.steps ? fresh.steps[kind] : null;
  if (!freshRow || String(freshRow.id) !== String(store.id) ||
      !freshStep || !freshStep.can ||
      freshRow.tierBp !== row.tierBp ||
      freshRow.dailyRev !== row.dailyRev ||
      freshRow.orders !== row.orders ||
      freshStep.totalYuan !== step.totalYuan) {
    undoKey();
    _prc380GateRollback(gateOpts);
    return _prc380Reject('help',
      row.name + '眼下的账和刚才对不上，先不办，钱一分没动。',
      { storeId: row.id, kind: kind });
  }
  row = freshRow;
  step = freshStep;
  targetBp = _prc380TargetBp(kind, row.tierBp);
  targetName = _prc380TierByBp(targetBp).name;
  deltaMonthly = _prc380DeltaMonthly(row.dailyRev, row.tierBp, targetBp);
  st = _prc380Peek() || st;
  var seq = _prc380NextSeq(st);
  var docNo = 'PR-' + _prc380Ymd(today) + '-' + String(seq).padStart(3, '0');
  var basis = row.name + '眼下按「' + row.tierName + '」卖、客单价约 ' +
    _prc380Money(row.ticket) + '、一天约 ' + row.orders +
    ' 单、日营收约 ' + _prc380Money(row.dailyRev) +
    (kind === 'trial'
      ? '，小步挪到「' + targetName + '」试一周，照算术单量不变一个月营收' +
        _prc380SignedMoney(deltaMonthly)
      : '，维持现价做老客安抚') +
    '；亲手' + step.kindName + '，底钱 ' +
    _prc380Money(step.baseYuan) + '、跑动花费 ' +
    _prc380Money(step.subYuan) +
    '，钱从公司现金出，不改门店售价档，正式改价仍走门店售价那条路。';
  var why = (kind === 'trial' ? '小步调价试一周 ' : '维持现价做老客安抚 ') +
    row.name + ' 现价位档 ' + row.tierName +
    '（单号 ' + docNo + '）';
  if (!_prc380PayCompany(step.totalYuan, why, store.id)) {
    undoKey();
    _prc380GateRollback(gateOpts);
    return _prc380Reject('settle',
      '这一回的钱没能付出去，干预没办成，钱一分没动，稍后再试。',
      { storeId: row.id, kind: kind });
  }
  _prc380GateCommit(gateOpts);
  st.seq = Math.max(Math.min(st.seq || 0, 999999999), seq);
  st.entries.unshift({
    id: 'price380-' + seq, docNo: docNo, kind: kind,
    kindName: step.kindName,
    storeId: row.id, storeName: row.name,
    tierBpBefore: row.tierBp, targetTierBpBefore: targetBp,
    ticketBefore: row.ticket, ordersBefore: row.orders,
    dailyRevBefore: row.dailyRev, deltaMonthlyBefore: deltaMonthly,
    ratingBefore: row.rating,
    profitBefore: row.profit ? row.profit.profitYuan : null,
    baseYuan: step.baseYuan, subYuan: step.subYuan,
    totalYuan: step.totalYuan,
    day: today, basis: basis, seqNo: seq, verified: true,
  });
  _prc380Peek(); /* 照白名单再收一遍，次数与日子现算 */
  _prc380Confirm = '';
  _prc380SelId = row.id;
  try {
    if (typeof feedAdd === 'function') {
      var opsName = _prc380OpsName();
      feedAdd('运营管理中心',
        opsName ? '运营管理中心' + opsName : '总部运营',
        '亲手给' + row.name + step.kindName + '，花了 ' +
        _prc380Money(step.totalYuan) + '（单号 ' + docNo +
        '）；当时按「' + row.tierName + '」卖、客单价约 ' +
        _prc380Money(row.ticket) + '，一个月后回看对照。',
        '经营');
    }
  } catch (e) {}
  _prc380Msg = '✓ ' + _prc380Date(today) + '，给' + row.name +
    step.kindName + '（单号 ' + docNo + '），花了 ' +
    _prc380Money(step.totalYuan) + '（底钱 ' +
    _prc380Money(step.baseYuan) + '、跑动花费 ' +
    _prc380Money(step.subYuan) + '）；当时按「' + row.tierName +
    '」卖、客单价约 ' + _prc380Money(row.ticket) + '，' +
    _prc380Date(today + _prc380Params.coolDays) +
    '回看当时与眼下对照。同一家店隔三十天再办下一回。';
  return {
    ok: true, docNo: docNo, kind: kind, kindName: step.kindName,
    storeId: row.id, storeName: row.name,
    tierBpBefore: row.tierBp, targetTierBpBefore: targetBp,
    ticketBefore: row.ticket, ordersBefore: row.orders,
    dailyRevBefore: row.dailyRev, deltaMonthlyBefore: deltaMonthly,
    ratingBefore: row.rating,
    profitBefore: row.profit ? row.profit.profitYuan : null,
    baseYuan: step.baseYuan, subYuan: step.subYuan,
    totalYuan: step.totalYuan,
    dateTxt: _prc380Date(today), basis: basis, msg: _prc380Msg,
  };
}
/* 统一动作入口：卡片按钮与别处调用都走这里 */
function price380Act(act, arg, confirmed) {
  var kind = _prc380KindId(act);
  if (kind) {
    var storeId = arg && typeof arg === 'object' ? arg.storeId : arg;
    return price380Help(storeId, kind, confirmed === true,
      { founderConfirmed: confirmed === true });
  }
  return { ok: false, reason: 'act', msg: '这件事先不做，售价这串慢慢看。' };
}

/* ---------- 卡片：菜品涨价怎么传到账上（只看不落键） ---------- */
function _prc380BtnStyle(disabled, active) {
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
function _prc380HeadStyle() {
  return 'margin-top:10px;font-weight:700;color:#E8C87E;overflow-wrap:anywhere';
}
function _prc380SubStyle() {
  return 'opacity:.82;font-size:12px;color:#D8E2DC;overflow-wrap:anywhere';
}
function _prc380RowHtml(label, amountTxt, note) {
  return '<div style="box-sizing:border-box;display:flex;flex-wrap:wrap;' +
    'justify-content:space-between;gap:4px 12px;min-width:0;' +
    'padding:4px 0;border-top:1px solid rgba(216,178,106,.28)">' +
    '<span style="flex:1 1 160px;min-width:0;overflow-wrap:anywhere">' +
    _prc380Esc(label) +
    (note ? ' <span style="' + _prc380SubStyle() + '">' +
      _prc380Esc(note) + '</span>' : '') +
    '</span><span style="flex:0 1 auto;min-width:0;text-align:right;' +
    'font-weight:700;overflow-wrap:anywhere;color:#E8C87E">' +
    _prc380Esc(amountTxt) + '</span></div>';
}
function price380CardHTML() {
  var view = price380View();
  var html = '<div class="price380-card" style="' +
    'box-sizing:border-box;min-width:0;overflow-wrap:anywhere;' +
    'background:linear-gradient(165deg,rgba(20,36,44,.92),' +
    'rgba(24,42,50,.88) 58%,rgba(18,32,40,.92));' +
    'backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);' +
    'border:1px solid rgba(216,178,106,.45);' +
    'border-left:4px solid #C99A3C;border-radius:16px;' +
    'padding:12px;color:#F3EAD8">';
  html += '<div style="' + _prc380SubStyle() + '">' +
    (view.opsName
      ? '总部运营（运营管理中心' + _prc380Esc(view.opsName) + '牵头）把'
      : '总部运营把') +
    '各家店菜品售价这串摆开看：眼下摆在哪一档、客单价多少、一天多少单、' +
    '四类客人各占几成、挪一档毛利与集团现金动哪一截；哪家店的价该动，就亲手小步调价试一周、或维持现价做老客安抚。' +
    '</div>';
  if (_prc380Msg) {
    html += '<div role="status" style="margin:6px 0;overflow-wrap:anywhere">' +
      _prc380Esc(_prc380Msg) + '</div>';
  }
  html += '<div style="margin:6px 0;overflow-wrap:anywhere">' +
    _prc380Esc(view.text) + '</div>';
  html += '<div style="' + _prc380HeadStyle() + '">▲ 哪家店涨一档多收最多</div>';
  if (!view.rows.length) {
    html += '<div style="' + _prc380SubStyle() + ';padding:2px 0">' +
      '门店名单暂缺，排行先空着，不编哪家店的价该动。</div>';
  }
  view.rows.forEach(function (r) {
    var active = r.id === view.selId;
    html += '<div style="box-sizing:border-box;min-width:0;padding:5px 0;' +
      'border-top:1px solid rgba(216,178,106,.28)">';
    html += _prc380RowHtml(
      (r.open && r.up ? '▲ ' : '● ') + r.name,
      !r.open ? r.status
        : r.tierBp == null ? '价位档暂缺'
        : r.tierName + (r.ticket != null ? ' · 客单约 ' + _prc380Money(r.ticket) : ''),
      [!r.open ? '没在营业'
        : (r.mgr ? '店长' + r.mgr : '店长还没登记') +
          (r.orders != null ? '，一天约 ' + r.orders + ' 单' : '') +
          (r.dailyRev != null ? '，日营收约 ' + _prc380Money(r.dailyRev) : '') +
          (r.up ? '，涨一档月营收' + _prc380SignedMoney(r.up.monthlyDeltaYuan)
            : r.tierBp === 110 ? '，已经是最高一档' : '') +
          (r.rating != null ? '，评分 ' + r.rating + ' 分' : ''),
       r.lastDay ? '上回' + r.lastTxt + '办过' +
         (r.nextTxt ? '，' + r.nextTxt + '之后再办' : '') : '',
      ].filter(Boolean).join('；'));
    html += '<button type="button" data-prc380-act="sel|' +
      _prc380Esc(encodeURIComponent(r.id)) +
      '" aria-pressed="' + (active ? 'true' : 'false') + '" style="' +
      _prc380BtnStyle(false, active) + '">' +
      (active ? '● 正在看这家店' : '◆ 看这家店') + ' · ' +
      _prc380Esc(r.name) + '</button>';
    html += '</div>';
  });
  /* 选中店的完整链条 */
  if (view.sel) {
    html += '<div style="' + _prc380HeadStyle() + '">☰ ' +
      _prc380Esc(view.sel.name) + '这一串</div>';
    view.chain.forEach(function (s) {
      html += _prc380RowHtml(s.label, s.value, '');
      html += '<div style="' + _prc380SubStyle() + ';padding:2px 0">' +
        _prc380Esc(s.text) + '</div>';
    });
  }
  view.missing.forEach(function (m) {
    html += '<div style="' + _prc380SubStyle() + ';padding:2px 0">' +
      _prc380Esc(m) + '</div>';
  });
  /* 亲手干预 */
  if (view.sel && view.steps) {
    var sel = view.sel;
    html += '<div style="' + _prc380HeadStyle() + '">¥ 亲手干预 · ' +
      _prc380Esc(sel.name) + '</div>';
    html += '<div style="margin:4px 0;overflow-wrap:anywhere">' +
      '钱从公司现金出、记进这家店的花费；这一笔只记干预本身与当时价位档客单单量，' +
      '不改门店售价档，正式改价仍走门店售价那条路，一个月后回看当时与眼下对照。' +
      '</div>';
    _prc380Kinds.forEach(function (kind) {
      var step = view.steps[kind];
      var confirming = _prc380Confirm === kind + ':' + sel.id;
      html += '<div style="display:flex;flex-wrap:wrap;min-width:0">';
      if (confirming) {
        html += '<span style="flex:1 1 220px;min-width:0;margin:4px 0;' +
          'overflow-wrap:anywhere">真要给' + _prc380Esc(sel.name) +
          step.kindName + '吗？一共 ' + _prc380Money(step.totalYuan) +
          '，钱从公司现金出。</span>';
        html += '<button type="button" data-prc380-act="yes|' + kind + '|' +
          _prc380Esc(encodeURIComponent(sel.id)) + '" style="' +
          _prc380BtnStyle(false, true) + '">¥ 就这样办</button>';
        html += '<button type="button" data-prc380-act="no" style="' +
          _prc380BtnStyle(false, false) + '">✦ 再想想</button>';
      } else {
        html += '<button type="button" data-prc380-act="ask|' + kind + '|' +
          _prc380Esc(encodeURIComponent(sel.id)) + '"' +
          (step.can ? '' : ' disabled') + ' style="' +
          _prc380BtnStyle(!step.can, false) + '">¥ ' + step.kindName +
          ' · ' + _prc380Money(step.totalYuan) + '</button>';
      }
      html += '</div>';
      html += '<div style="' + _prc380SubStyle() + ';padding:2px 0">' +
        step.kindName + '，底钱 ' +
        _prc380Money(step.baseYuan) + '、跑动花费 ' +
        _prc380Money(step.subYuan) + '；' +
        _prc380Esc(step.why) + '。</div>';
    });
  }
  /* 一个月回看 */
  html += '<div style="' + _prc380HeadStyle() + '">☰ 一个月回看</div>';
  html += '<div style="margin:4px 0;overflow-wrap:anywhere">' +
    _prc380Esc(view.review.text) + '</div>';
  view.history.slice(0, 6).forEach(function (e) {
    html += '<div style="' + _prc380SubStyle() + ';padding:2px 0">' +
      _prc380Esc(e.text) + '</div>';
  });
  html += '</div>';
  return html;
}
function price380Bind(root, rerender) {
  if (!root || !root.querySelectorAll) return;
  var done = function (m) {
    _prc380Msg = m || '';
    if (typeof rerender === 'function') rerender();
    else if (root) { root.innerHTML = price380CardHTML(); price380Bind(root); }
  };
  root.querySelectorAll('[data-prc380-act]').forEach(function (b) {
    if (b._prc380Bound) return; /* 同一按钮绑两次会点一次办两遍 */
    b._prc380Bound = true;
    b.addEventListener('click', function () {
      var act = String(b.getAttribute('data-prc380-act') || '');
      var parts = act.split('|');
      var r = null;
      var decode = function (v) {
        try { return decodeURIComponent(v || ''); } catch (e) { return v || ''; }
      };
      if (parts[0] === 'sel') {
        _prc380SelId = decode(parts[1]);
        _prc380Confirm = '';
        done('');
        return;
      } else if (parts[0] === 'ask') {
        r = price380Help(decode(parts[2]), parts[1]);
        if (!r || !r.needConfirm) _prc380Confirm = '';
      } else if (parts[0] === 'yes') {
        r = price380Help(decode(parts[2]), parts[1], true,
          { founderConfirmed: true });
        _prc380Confirm = '';
      } else if (act === 'no') {
        _prc380Confirm = '';
        done('先不办，钱还留在公司现金里，售价照旧走。');
        return;
      }
      done(r && r.msg);
    });
  });
}
/* 总部总览挂载：整张卡摆到眼前，办完事重画。 */
function price380Mount(el, rerender) {
  if (!el || typeof document === 'undefined' || !document.createElement) return false;
  var card = document.createElement('div');
  card.className = 'miniCard glass';
  card.style.marginBottom = '12px';
  card.innerHTML = '<h4>菜品涨价怎么传到账上</h4><div id="price380CardBox"></div>';
  el.appendChild(card);
  var box = card.querySelector ? card.querySelector('#price380CardBox') : null;
  if (!box) return false;
  var draw = function () {
    box.innerHTML = price380CardHTML();
    price380Bind(box, typeof rerender === 'function' ? rerender : draw);
  };
  draw();
  return true;
}
/* ================= 菜品涨价怎么传到账上结束 v3.80 ================= */
