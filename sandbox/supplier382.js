/* ================= 供应商账期怎么传到账上（sandbox/supplier382.js）v3.82 =================
 * 跨系统完整链一步：把一家供应商给的账期这件事，从欠
 * 他多少货款一路摆到账上——眼下应付多少、几笔逾期、
 * 最近一笔哪天到期，他给多少天账期、合作优待再加几
 * 天，账期长短让采购价贵了便宜了多少，应付压在现金
 * 周转上有多重、三十天内要出去多少、现金还剩多少，
 * 跟这家的关系铁不铁、送货准不准时、质量分多少、记
 * 过几次，提前对账排付款表与登门稳账期关系两头机会
 * 成本摆清，一张卡看清；老板亲手选一件办，钱真从公
 * 司现金出、留单号凭证；一个月后回看当时与眼下对照。
 *   ① 链条只读现账：供应商名册与货款应付只窥视中央
 *      厨房已有账的原格（名册里的账期、价格指数、关系、
 *      准时率、质量分、合作层级、备选人家，应付里的
 *      金额、罚息、到期日子、状态），绝不调会补种子、
 *      会清洗的入口，账还没摆上桌就明说暂缺，不拿零
 *      冒充、不替别家的账落键。采购价只做现行规矩的
 *      算术：行情价守卫读、读不到退回常价表并标明，
 *      到手价是行情价乘价格指数乘账期折算（平日三十
 *      八天为锚、账期每多一天价贵万分之八，与中央厨
 *      房采购同一规矩），现款价另列一笔对照；合作优
 *      待加的天数不涨价，照名册层级摆。现金周转照现
 *      账算：应付一共多少、七天与三十天内到期多少、
 *      逾期多少、公司现金付完三十天内到期的还剩多
 *      少、应付相当于营业店多少天营收，都是现账数字
 *      的加减乘除，不编往后生意。哪一环读不到明说暂
 *      缺，不拿寻常数冒充。
 *   ② 亲手干预两件，选一件办：提前对账排付款表（请
 *      供应链的人把这家每一笔应付对清、到期日子排成
 *      表、该付的先备好钱，办事底钱加照应付总额算的
 *      跑动花费，封顶），或登门稳账期关系（老板带着
 *      供应链的人亲自登门，把往来与往后账期当面说清，
 *      底钱加照应付总额算的花费，封顶）。先问一句、
 *      确认了才真办。钱只从公司现金一处出（misc 科
 *      目、挂这家供应商编号），单号凭证留一笔。这一
 *      笔只记干预本身与办时快照：当时账期与实际账
 *      期、应付总额、逾期多少、三十天内到期多少、账
 *      期价差、关系分，往后回看与眼下对照。不付任何
 *      一笔应付（提前付清仍走货款那条路）、不改账期
 *      天数（谈账期仍走谈判那条路）、不改关系分与采
 *      购价，同一笔钱不在两处算；不保证对方往后多给
 *      天数，没被选中的供应商一分一毫不动。
 *   ③ 防重复花钱：同一家供应商隔三十天再办下一回
 *      （两件合算冷却）。账期或应付有一格暂缺、眼下
 *      不欠这家货款、这家已经淘汰、现金不够，整笔不
 *      动并明说为什么。大额另过既有重大事项核对，没
 *      确认之前一分钱不动。
 *   ④ 一个月回看只读现账：每笔记录办时各环读数对眼
 *      下同一家供应商各环读数，满没满一个月、哪天回
 *      看摆明；近一个月与再往前一个月办过几回、共花
 *      多少对照。只看变化、不把变化都算到这一笔头
 *      上。不另记一份账。
 * 状态挂 GAME.state.cross.supplier382（随全量克隆进存
 * 档，格式仍为 1），懒种子：只看卡、看链条、选供应
 * 商都不落键，第一次真确认干预才落键；旧档没有这一
 * 格照常打开，开局零变化。读档清洗只认白名单字段：
 * 记录须种类对、供应商编号样子对、实际账期正好是账
 * 期加合作优待天数、逾期与三十天内到期都不超过应付
 * 总额且逾期不超过三十天内到期、账期价差照规矩重算
 * 对平、办事花费照规矩重算对平、单号样子对且单号里
 * 的日子与记录日子对得上、日子不在往后，重复单号只
 * 留一笔；先按日子新旧排好再留最近六十笔，公司流水
 * 里对得上凭证的先留，假记录挤不掉真记录；同一家供
 * 应商挨得比三十天还近的后到记录不留；每家上回日子
 * 与次数一律由留下的记录现算，单独塞进来的假日子不
 * 算数、堵不了真干预。文案只写游戏世界里的事，日期
 * 一律年月日，按钮不小于 44px、带字带形，深玻璃面
 * 板浮在城市之上；行与按钮都能折行、不写死不换行，
 * 窄处也不重叠不裁切。
 * 集成（集成组）：
 *   - 拼版清单加本文件一块，并同步 twin 仓库 sandbox/
 *     镜像再拼版；排在 price380.js 之后（名册、应付、
 *     行情价都守卫读取，未拼入也不报错：读不到明说暂
 *     缺，干预会被婉拒、零副作用）。区块头尾标记见文
 *     件首尾两行；加块时同步把前一区块的 end 改成本
 *     文件区块头，本文件区块 end 写后一区块头；
 *   - 挂载：总部总览 hq.js 里 price380Box 之后加独立
 *     容器 supplier382Box，再 supplier382Mount(容器)
 *     一行（第二个参数可给整页重画回调，不给则卡内自
 *     重画）；或 supplier382CardHTML() 摆卡 +
 *     supplier382Bind(root, rerender) 绑按钮；
 *   - 读档后调 supplier382Restore(存档里的
 *     cross.supplier382，旧档传 undefined 清残留），
 *     与 price380Restore 同处调用，save.js 照同法加一
 *     行 supplier382（函数不在场时走 _saveForceSubkey
 *     兜底）。只读看现状调 supplier382View()（可传供
 *     应商 id 选一家）。动作入口：
 *     supplier382Help(供应商id, 'reconcile'|'visit')
 *     先问一句、supplier382Help(供应商id, 种类, true)
 *     确认真办，或统一走 supplier382Act('reconcile'|
 *     'visit', 供应商id, confirmed)。
 * 函数名查重：supplier382 / _sup382 前缀在 sandbox 内
 * 无重名（2026-12-17 grep 核过，node_modules 除外）。 */
var _sup382Params = {
  coolDays: 30,           /* 同一家供应商隔这么久再办下一回 */
  windowDays: 30,         /* 回看对照：近一个月对再往前一个月 */
  entryCap: 60,           /* 干预记录留最近这么多笔 */
  baseTermsDays: 38,      /* 平日账期折算的锚（与中央厨房同规矩） */
  termsPricePerDay: 0.0008, /* 账期每多一天价贵这么多 */
  partnerBonus: [0, 7, 14], /* 合作优待加天，不涨价 */
  reconcile: { baseYuan: 1800, payablePct: 0.004, capYuan: 12000 },
  visit: { baseYuan: 1500, payablePct: 0.0025, capYuan: 8000 },
  topRows: 8,             /* 卡上摆应付最重的这么多家 */
};
var _sup382Kinds = ['reconcile', 'visit'];
var _sup382KindNames = { reconcile: '提前对账排付款表', visit: '登门稳账期关系' };
var _sup382SelId = '';    /* 卡上点选的供应商，只存页面变量 */
var _sup382Msg = '';
var _sup382Confirm = '';  /* 先问一句时记下种类与供应商，只记在眼前 */
var _sup382ShowAll = false; /* 排行展开全部家供应商，只存页面变量 */

/* ---------- 小工具 ---------- */
function _sup382Esc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
  });
}
function _sup382Num(v, lo, hi, dft) {
  var n = +v;
  if (!isFinite(n)) return dft;
  return Math.max(lo, Math.min(hi, n));
}
function _sup382Round1(n) { return Math.round((+n || 0) * 10) / 10; }
function _sup382Round2(n) { return Math.round((+n || 0) * 100) / 100; }
function _sup382Day() {
  try {
    var d = +GAME.state.time.day;
    if (isFinite(d) && d >= 1 && d <= 100000) return Math.floor(d);
  } catch (e) {}
  try { return (typeof gDay !== 'undefined' && isFinite(+gDay)) ? Math.floor(+gDay) : 214; }
  catch (e) { return 214; }
}
/* 日历锚点：第 1 天 = 2026年5月4日（store.js 唯一来源） */
function _sup382Date(day) {
  try { if (typeof fmtDate === 'function') return fmtDate(day); } catch (e) {}
  var dt = new Date(2026, 4, 4 + (Math.floor(day) - 1));
  return dt.getFullYear() + '年' + (dt.getMonth() + 1) + '月' + dt.getDate() + '日';
}
function _sup382Ymd(day) {
  var dt = new Date(2026, 4, 4 + (Math.floor(day) - 1));
  try { if (typeof gameDate === 'function') dt = gameDate(day); } catch (e) {}
  return dt.getFullYear() + String(dt.getMonth() + 1).padStart(2, '0') +
    String(dt.getDate()).padStart(2, '0');
}
function _sup382Money(yuan) {
  var n = Math.round(+yuan || 0);
  return (n < 0 ? '-¥' : '¥') + Math.abs(n).toLocaleString('zh-CN');
}
function _sup382Price(yuan) {
  var n = _sup382Round2(yuan);
  return '¥' + n.toLocaleString('zh-CN',
    { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}
function _sup382State() {
  try {
    return (typeof GAME !== 'undefined' && GAME && GAME.state &&
      typeof GAME.state === 'object') ? GAME.state : null;
  } catch (e) { return null; }
}
function _sup382IsObj(v) { return !!v && typeof v === 'object' && !Array.isArray(v); }
/* 账上读到的数：是有限非负数才认，读不到返回 null（暂缺，不编） */
function _sup382ReadNum(v, cap) {
  var n = +v;
  if (v == null || !isFinite(n) || n < 0) return null;
  return Math.min(n, cap == null ? 1000000000000 : cap);
}
function _sup382Cash() {
  var st = _sup382State();
  var c = st && st.money ? st.money.cash : null;
  return (typeof c === 'number' && isFinite(c)) ? c : null;
}
function _sup382Reject(reason, msg, extra) {
  var r = { ok: false, reason: reason, msg: msg };
  if (extra) Object.keys(extra).forEach(function (k) { r[k] = extra[k]; });
  _sup382Msg = msg;
  return r;
}
function _sup382KindId(v) {
  if (_sup382Kinds.indexOf(v) >= 0) return v;
  var hit = null;
  _sup382Kinds.forEach(function (k) {
    if (_sup382KindNames[k] === v) hit = k;
  });
  return hit;
}
function _sup382BadId(id) {
  return id == null || String(id) === '' || String(id) === '__proto__' ||
    String(id) === 'constructor' || String(id) === 'prototype';
}
/* 实际账期：名册账期加合作优待天数，现款现货不加。 */
function _sup382EffTerms(termsDays, partnerLevel) {
  if (!(termsDays > 0)) return 0;
  var lv = Math.max(0, Math.min(2, Math.round(+partnerLevel || 0)));
  return termsDays + _sup382Params.partnerBonus[lv];
}
/* 账期价差（万分之几）：照平日三十八天为锚、每多一天
 * 价贵万分之八重算，清洗时照同一笔算术对平。 */
function _sup382PriceDiffBp(termsDays) {
  return Math.round((termsDays - _sup382Params.baseTermsDays) *
    _sup382Params.termsPricePerDay * 10000);
}
function _sup382TermsMult(termsDays) {
  return 1 + (termsDays - _sup382Params.baseTermsDays) *
    _sup382Params.termsPricePerDay;
}
/* 办事花费：底钱加照应付总额算的跑动花费，封顶；清洗
 * 时照同一规矩重算对平。 */
function _sup382Cost(kind, payableYuan) {
  var kp = _sup382Params[kind];
  var pay = Math.max(0, Math.round(+payableYuan || 0));
  var sub = Math.round(pay * kp.payablePct / 100) * 100;
  var total = Math.min(kp.capYuan, kp.baseYuan + sub);
  return { baseYuan: kp.baseYuan, subYuan: total - kp.baseYuan,
    totalYuan: total };
}
function _sup382RelWord(rel) {
  if (rel == null) return '关系暂缺';
  return rel >= 80 ? '关系很铁' : rel >= 60 ? '关系还行'
    : rel >= 40 ? '有点僵' : '快翻脸了';
}
/* 总部供应链牵头人：读总部名单里供应链中心那位，读不
 * 到就只说总部供应链，不编人名。 */
function _sup382ScmName() {
  try {
    if (typeof DEPTS !== 'undefined' && Array.isArray(DEPTS)) {
      for (var i = 0; i < DEPTS.length; i++) {
        if (DEPTS[i] && DEPTS[i].id === 'scm' && DEPTS[i].lead) {
          var name = String(DEPTS[i].lead).split('·')[0].trim();
          if (name) return name.slice(0, 24);
        }
      }
    }
  } catch (e) {}
  return '';
}

/* ---------- 状态：懒种子只看不落键、坏档清洗 ---------- */
function _sup382HasState() {
  try {
    return !!(typeof GAME !== 'undefined' && GAME.state && GAME.state.cross &&
      GAME.state.cross.supplier382 &&
      typeof GAME.state.cross.supplier382 === 'object' &&
      !Array.isArray(GAME.state.cross.supplier382));
  } catch (e) { return false; }
}
function _sup382Blank(today) {
  var suppliers = {};
  try { Object.setPrototypeOf(suppliers, null); } catch (e) {}
  return { v: 1, seq: 0, engagedDay: today, suppliers: suppliers, entries: [] };
}
function _sup382NextSeq(st0) {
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
 * 上，摘要是干预出口写下的那句，还认得出哪家供应商、
 * 哪一件、当时应付多少；清洗留记录时这类先留。 */
function _sup382JournalVerified() {
  var hits = [];
  var st = _sup382State();
  var journal = st && st.money ? st.money.journal : null;
  if (!Array.isArray(journal)) return hits;
  journal.forEach(function (e) {
    if (!e || typeof e !== 'object') return;
    var memo = String(e.memo || '');
    var kind = memo.indexOf('提前对账排付款表 ') === 0 ? 'reconcile'
      : memo.indexOf('登门稳账期关系 ') === 0 ? 'visit' : '';
    if (!kind) return;
    var m = /SP-(\d{8})-(\d{3,9})(?!\d)/.exec(memo);
    if (!m) return;
    var payM = / 应付 ¥([\d,]+)（单号 /.exec(memo);
    var biz = (e.bizRef && typeof e.bizRef === 'object' &&
      !Array.isArray(e.bizRef)) ? e.bizRef : null;
    if (!biz || biz.type !== 'supplier382' || biz.id == null) return;
    hits.push({
      docNo: m[0], kind: kind,
      day: Math.floor(_sup382Num(e.day, 0, 100000, 0)),
      amountYuan: Math.round(-_sup382Num(e.amountC, -10000000000000, 0, 0) / 100),
      payableYuan: payM ? +payM[1].replace(/,/g, '') : 0,
      bizId: String(biz.id),
    });
  });
  return hits;
}
/* 流水覆盖得到这天没有：总账在场且这天没被滚动淘汰，
 * 真办过的必在流水里留凭证；对不上凭证的记录是假的，
 * 不留、不设冷却。总账不在场或这天已被淘汰，验不了，
 * 不拿它卡记录。 */
function _sup382JournalCovered(day) {
  var st = _sup382State();
  var money = st && _sup382IsObj(st.money) ? st.money : null;
  if (!money || !Array.isArray(money.journal)) return false;
  try {
    if (typeof LEDGER === 'undefined' || !LEDGER ||
        typeof LEDGER.post !== 'function') return false;
  } catch (e) { return false; }
  var dropped = +money.journalDroppedDay;
  return !(isFinite(dropped) && dropped >= day);
}
/* 坏档清洗：只认白名单字段。记录须种类对、供应商编号
 * 样子对、实际账期正好是账期加合作优待天数、逾期与
 * 三十天内到期都不超过应付总额且逾期不超过三十天内
 * 到期、账期价差照规矩重算对平、办事花费照规矩重算
 * 对平、单号样子对且单号里的日子与记录日子对得上、
 * 日子不在往后。合格记录先全筛出来再排新旧截断，前
 * 面堆多少垃圾也挤不掉真记录；重复单号在流水验真排
 * 序之后才去重，同单号优先留流水对得上的那笔。同一
 * 家供应商挨得比三十天还近的后到记录不留；每家上回
 * 日子与次数由留下的记录现算，单独塞的假日子不算
 * 数。只清洗已有状态，不给旧档添格。 */
function _sup382Clean(st) {
  if (!st || typeof st !== 'object' || Array.isArray(st)) return null;
  var today = _sup382Day();
  var P = _sup382Params;
  var hits = _sup382JournalVerified();
  var entries = [];
  (Array.isArray(st.entries) ? st.entries : [])
    .forEach(function (o) {
      if (!o || typeof o !== 'object' || Array.isArray(o)) return;
      var kind = _sup382KindId(o.kind);
      if (!kind || _sup382BadId(o.supId)) return;
      var terms = Math.round(_sup382Num(o.termsBefore, -1, 365, -1));
      if (!(terms >= 0)) return;
      var partner = Math.round(_sup382Num(o.partnerBefore, -1, 2, -1));
      if (!(partner >= 0)) return;
      var eff = _sup382EffTerms(terms, partner);
      if (Math.round(_sup382Num(o.effTermsBefore, -1, 1000, -1)) !== eff) return;
      var payable = Math.round(_sup382Num(o.payableBefore, 0, 1000000000, 0));
      if (!(payable > 0)) return;
      var overdue = Math.round(_sup382Num(o.overdueBefore, -1, 1000000000, -1));
      var due30 = Math.round(_sup382Num(o.due30Before, -1, 1000000000, -1));
      if (!(overdue >= 0) || !(due30 >= overdue) || due30 > payable) return;
      if (Math.round(_sup382Num(o.priceDiffBpBefore, -10000, 10000, 10001)) !==
          _sup382PriceDiffBp(terms)) return;
      var cost = _sup382Cost(kind, payable);
      if (Math.round(_sup382Num(o.baseYuan, 0, 1e12, 0)) !== cost.baseYuan ||
          Math.round(_sup382Num(o.subYuan, 0, 1e12, 0)) !== cost.subYuan ||
          Math.round(_sup382Num(o.totalYuan, 0, 1e12, 0)) !== cost.totalYuan) return;
      var rel = null;
      if (o.relBefore != null) {
        var rn = _sup382Num(o.relBefore, -1, 100, -1);
        if (!(rn >= 0)) return;
        rel = Math.round(rn);
      }
      var nearest = null;
      if (o.nearestDueInBefore != null) {
        var nn = _sup382Num(o.nearestDueInBefore, -3651, 3650, -3651);
        if (!(nn > -3651)) return;
        nearest = Math.round(nn);
      }
      var day = Math.round(_sup382Num(o.day, 0, 100000, 0));
      if (!(day >= 1) || day > today) return;
      var docNo = String(o.docNo || '');
      var m = /^SP-(\d{8})-(\d{3,9})$/.exec(docNo);
      if (!m || m[1] !== _sup382Ymd(day)) return;
      entries.push({
        id: 'supplier382-' + (+m[2]), docNo: docNo, kind: kind,
        kindName: _sup382KindNames[kind],
        supId: String(o.supId),
        supName: String(o.supName || '供应商').slice(0, 60),
        termsBefore: terms, partnerBefore: partner, effTermsBefore: eff,
        payableBefore: payable, overdueBefore: overdue, due30Before: due30,
        priceDiffBpBefore: _sup382PriceDiffBp(terms),
        relBefore: rel, nearestDueInBefore: nearest,
        baseYuan: cost.baseYuan, subYuan: cost.subYuan,
        totalYuan: cost.totalYuan,
        day: day, basis: String(o.basis || '').slice(0, 240),
        seqNo: +m[2], verified: false,
      });
    });
  /* 公司流水一笔只认一笔记录：认领绑流水上的 bizRef
   * （供应商编号对上）加单号、日子、金额、摘要里的种
   * 类与应付，假记录换一家、换个种类抢不到真记录那笔
   * 流水；认领次序按记录内容定死，不靠存档里摆的先后。 */
  entries.slice().sort(function (a, b) {
    if (a.seqNo !== b.seqNo) return a.seqNo - b.seqNo;
    var ja = JSON.stringify(a), jb = JSON.stringify(b);
    return ja < jb ? -1 : ja > jb ? 1 : 0;
  }).forEach(function (e) {
    for (var i = 0; i < hits.length; i++) {
      if (hits[i].docNo === e.docNo && hits[i].day === e.day &&
          hits[i].amountYuan === e.totalYuan &&
          hits[i].bizId === e.supId && hits[i].kind === e.kind &&
          hits[i].payableYuan === e.payableBefore) {
        hits.splice(i, 1);
        e.verified = true;
        break;
      }
    }
  });
  entries = entries.filter(function (e) {
    return e.verified || !_sup382JournalCovered(e.day);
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
  /* 截断先保每家最近一笔且这部分不受上限截：家数多记
   * 录多时，旧记录再多也挤不掉某家上回办理的日子、让
   * 冷却提前失效；其余记录再照上限补。 */
  var latestBySup = Object.create(null);
  entries.forEach(function (e) {
    var cur = latestBySup[e.supId];
    if (!cur || e.day > cur.day ||
        (e.day === cur.day && e.seqNo > cur.seqNo)) {
      latestBySup[e.supId] = e;
    }
  });
  var kept = Object.keys(latestBySup).map(function (k) {
    return latestBySup[k];
  });
  entries.forEach(function (e) {
    if (kept.length >= P.entryCap || kept.indexOf(e) >= 0) return;
    var clash = kept.some(function (k) {
      return k.supId === e.supId && Math.abs(k.day - e.day) < P.coolDays;
    });
    if (!clash) kept.push(e);
  });
  entries = kept;
  entries.sort(function (a, b) {
    if (b.day !== a.day) return b.day - a.day;
    return b.seqNo - a.seqNo;
  });
  var supRecs = {};
  try { Object.setPrototypeOf(supRecs, null); } catch (e) {}
  var seq = 0;
  entries.forEach(function (e) {
    seq = Math.max(seq, e.seqNo);
    var rec = supRecs[e.supId] ||
      (supRecs[e.supId] = { supId: e.supId, lastDay: 0, count: 0 });
    rec.count++;
    if (e.day > rec.lastDay) rec.lastDay = e.day;
  });
  return {
    v: 1, seq: seq,
    engagedDay: Math.min(today,
      Math.round(_sup382Num(st.engagedDay, 0, 100000, 0))),
    suppliers: supRecs, entries: entries,
  };
}
function _sup382Peek() {
  if (!_sup382HasState()) return null;
  try {
    var clean = _sup382Clean(GAME.state.cross.supplier382);
    if (clean) GAME.state.cross.supplier382 = clean;
    return clean;
  } catch (e) { return null; }
}
function _sup382Ensure() {
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return null;
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object' ||
      Array.isArray(GAME.state.cross)) {
    GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  if (!_sup382HasState()) GAME.state.cross.supplier382 = _sup382Blank(_sup382Day());
  return _sup382Peek();
}
/* 读档后以存档为准：传存档里的 supplier382，旧档传
 * undefined 删掉残留，不串档。 */
function supplier382Restore(saved) {
  if (arguments.length === 0) return _sup382Peek();
  _sup382Msg = ''; _sup382Confirm = ''; _sup382SelId = '';
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return null;
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object' ||
      Array.isArray(GAME.state.cross)) {
    GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  if (saved && typeof saved === 'object' && !Array.isArray(saved)) {
    GAME.state.cross.supplier382 =
      _sup382Clean(JSON.parse(JSON.stringify(saved)));
  } else {
    delete GAME.state.cross.supplier382;
  }
  return _sup382Peek();
}

/* ---------- 读现账（只读，不落键、不替别家的账落键） ---------- */
/* 供应商名册原格窥视：账还没摆上桌返回 null 明说暂
 * 缺，绝不调会补种子的入口。 */
function _sup382Roster() {
  var st = _sup382State();
  var list = st && st.kitchen && Array.isArray(st.kitchen.suppliers)
    ? st.kitchen.suppliers : null;
  if (!list) return null;
  return list.filter(function (s) {
    return _sup382IsObj(s) && !_sup382BadId(s.id);
  }).slice(0, 200);
}
/* 货款应付原格窥视：还没摆上桌返回 null；已付的不算
 * 眼下欠的。金额含罚息，认不出到期日子的单独记。 */
function _sup382Payables(today) {
  var st = _sup382State();
  var list = st && st.kitchen && st.kitchen.supply
    ? st.kitchen.supply.payables : null;
  if (!Array.isArray(list)) return null;
  var rows = [];
  list.slice(0, 20000).forEach(function (p) {
    if (!_sup382IsObj(p) || p.state === '已付') return;
    var amount = Math.round(_sup382Num(p.amount, 0, 1000000000, 0));
    if (!(amount > 0)) return;
    var lateFee = Math.max(0,
      Math.round(_sup382Num(p.lateFee, 0, 1000000000, 0)));
    var dueDay = (typeof p.dueDay === 'number' && isFinite(p.dueDay) &&
      p.dueDay >= 1 && p.dueDay <= 100000) ? Math.floor(p.dueDay) : null;
    rows.push({
      id: _sup382BadId(p.id) ? '' : String(p.id),
      supId: _sup382BadId(p.supId) ? '' : String(p.supId),
      supName: String(p.supName || '供应商').trim().slice(0, 60) || '供应商',
      note: String(p.note || '').trim().slice(0, 60),
      amountYuan: amount, lateFeeYuan: lateFee,
      totalYuan: amount + lateFee,
      dueDay: dueDay, dueTxt: dueDay == null ? '' : _sup382Date(dueDay),
      dueInDays: dueDay == null ? null : dueDay - today,
      state: String(p.state || '待付').slice(0, 20),
      overdue: String(p.state || '') === '逾期' ||
        (dueDay != null && dueDay < today),
    });
  });
  return rows;
}
/* 行情价：先读城里行情账，读不到退回常价表并标明。 */
function _sup382Spot(inv, today) {
  if (!inv) return { price: null, src: '' };
  try {
    if (typeof dishInvUnitPrice === 'function') {
      var p = +dishInvUnitPrice(inv, today);
      if (isFinite(p) && p > 0) return { price: _sup382Round2(p), src: '行情' };
    }
  } catch (e) {}
  try {
    if (typeof SCMOPS_PRICE !== 'undefined' && SCMOPS_PRICE &&
        +SCMOPS_PRICE[inv] > 0) {
      return { price: _sup382Round2(+SCMOPS_PRICE[inv]), src: '常价' };
    }
  } catch (e) {}
  try {
    var fb = (typeof KITCHEN_PARAMS !== 'undefined' && KITCHEN_PARAMS &&
      KITCHEN_PARAMS.supply) ? KITCHEN_PARAMS.supply.spotFallback : null;
    if (fb && +fb[inv] > 0) return { price: _sup382Round2(+fb[inv]), src: '常价' };
  } catch (e) {}
  return { price: null, src: '' };
}
/* 营业店日营收加总：昨日一对齐全用昨日、今日用今日，
 * 只为把应付折成多少天营收，不跨日拼凑。 */
function _sup382DailyRev() {
  var st = _sup382State();
  var list = st && _sup382IsObj(st.stores) && Array.isArray(st.stores.list)
    ? st.stores.list : null;
  if (!list) return null;
  var total = 0, counted = 0;
  list.slice(0, 1000).forEach(function (s) {
    if (!_sup382IsObj(s) || (s.status && s.status !== '营业中')) return;
    var ld = _sup382IsObj(s.lastDay) ? s.lastDay : {};
    var rev = _sup382ReadNum(ld.revenue, 100000000);
    if (!(rev > 0)) rev = _sup382ReadNum(s.revenue, 100000000);
    if (rev > 0) { total += Math.round(rev); counted++; }
  });
  return counted ? total : null;
}
/* 一家供应商眼下这一串：应付→账期→采购价→现金周转
 * →信用关系。名册认不到、只在应付里露面的，账期与关
 * 系明说暂缺，不编。 */
function _sup382Row(sup, payRows, today, group) {
  var id = sup ? String(sup.id) : payRows[0].supId;
  var terms = sup && typeof sup.termsDays === 'number' &&
    isFinite(sup.termsDays)
    ? Math.max(0, Math.min(365, Math.round(sup.termsDays))) : null;
  var partner = sup
    ? Math.max(0, Math.min(2, Math.round(_sup382Num(sup.partnerLevel, 0, 2, 0))))
    : 0;
  var eff = terms == null ? null : _sup382EffTerms(terms, partner);
  var payable = 0, overdue = 0, overdueCount = 0, due7 = 0, due30 = 0;
  var lateFee = 0, noDateCount = 0, nearest = null, wDays = 0, wAmt = 0;
  payRows.forEach(function (p) {
    payable += p.totalYuan;
    lateFee += p.lateFeeYuan;
    if (p.overdue) { overdue += p.totalYuan; overdueCount++; }
    if (p.dueInDays == null) noDateCount++;
    else {
      if (p.dueInDays <= 30) due30 += p.totalYuan;
      if (!p.overdue && p.dueInDays <= 7) due7 += p.totalYuan;
      if (nearest == null || p.dueInDays < nearest) nearest = p.dueInDays;
      wDays += p.totalYuan * Math.max(-3650, Math.min(3650, p.dueInDays));
      wAmt += p.totalYuan;
    }
  });
  var priceIdx = sup ? _sup382ReadNum(sup.priceIdx, 2) : null;
  if (priceIdx != null && !(priceIdx > 0)) priceIdx = null;
  var inv = sup ? String(sup.inv || '').slice(0, 40) : '';
  var spot = _sup382Spot(inv, today);
  var unitPrice = spot.price != null && priceIdx != null && terms != null
    ? _sup382Round2(spot.price * priceIdx * _sup382TermsMult(terms)) : null;
  var cashUnitPrice = spot.price != null && priceIdx != null
    ? _sup382Round2(spot.price * priceIdx * _sup382TermsMult(0)) : null;
  var rel = sup ? _sup382ReadNum(sup.rel, 100) : null;
  var row = {
    id: id, rawId: sup ? sup.id : id,
    name: sup ? String(sup.name || '供应商').slice(0, 60)
      : payRows[0].supName,
    cat: sup ? String(sup.cat || '').slice(0, 20) : '',
    inv: inv,
    tier: sup ? String(sup.tier || '').slice(0, 20) : '',
    alt: sup ? String(sup.alt || '').slice(0, 40) : '',
    status: sup ? String(sup.status || '在供').slice(0, 20) : '',
    inRoster: !!sup,
    termsDays: terms, partnerLevel: partner, effTermsDays: eff,
    partnerBonusDays: eff == null || terms == null ? null : eff - terms,
    priceIdx: priceIdx,
    priceDiffBp: terms == null ? null : _sup382PriceDiffBp(terms),
    priceDiffPct: terms == null ? null
      : _sup382Round2(_sup382PriceDiffBp(terms) / 100),
    spotPrice: spot.price, spotSrc: spot.src,
    unitPrice: unitPrice, cashUnitPrice: cashUnitPrice,
    unitDiffYuan: unitPrice != null && cashUnitPrice != null
      ? _sup382Round2(unitPrice - cashUnitPrice) : null,
    payableCount: payRows.length, payableYuan: payable,
    overdueCount: overdueCount, overdueYuan: overdue,
    due7Yuan: due7, due30Yuan: due30, lateFeeYuan: lateFee,
    noDateCount: noDateCount,
    nearestDueInDays: nearest,
    nearestDueTxt: nearest == null ? '' : _sup382Date(today + nearest),
    avgDueInDays: wAmt > 0 ? _sup382Round1(wDays / wAmt) : null,
    rel: rel == null ? null : Math.round(rel),
    relWord: _sup382RelWord(rel == null ? null : Math.round(rel)),
    onTime: sup ? _sup382ReadNum(sup.onTime, 100) : null,
    quality: sup ? _sup382ReadNum(sup.qualityScore, 100) : null,
    strikes: sup ? Math.round(_sup382Num(sup.strikes, 0, 99, 0)) : null,
    earlyPayRate: sup && _sup382IsObj(sup.earlyPay) &&
      +sup.earlyPay.rate > 0
      ? Math.min(0.1, +sup.earlyPay.rate) : null,
    totalOrderedYuan: sup ? _sup382ReadNum(sup.totalOrdered, 1e12) : null,
    totalPaidYuan: sup ? _sup382ReadNum(sup.totalPaid, 1e12) : null,
    payableShareCashPct: group && group.cashYuan > 0
      ? _sup382Round1(payable / group.cashYuan * 100) : null,
    payableDaysRev: group && group.dailyRevYuan > 0
      ? _sup382Round1(payable / group.dailyRevYuan) : null,
    helpCount: 0, lastDay: 0, lastTxt: '', nextDay: 0, nextTxt: '',
    missing: [],
  };
  if (!sup) row.missing.push('名册里的账期与关系');
  else {
    if (terms == null) row.missing.push('账期天数');
    if (unitPrice == null) row.missing.push('采购到手价');
    if (rel == null) row.missing.push('关系分');
  }
  return row;
}

/* 干预一回的账：照应付总额算办事花费，能不能办、为什
 * 么不能，都在这里说清。 */
function _sup382Step(row, kind, today, cash) {
  var cost = row && row.payableYuan > 0
    ? _sup382Cost(kind, row.payableYuan)
    : { baseYuan: _sup382Params[kind].baseYuan, subYuan: 0, totalYuan: 0 };
  var why = '';
  if (!row) why = '没认出这是哪家供应商';
  else if (!row.inRoster || row.termsDays == null) {
    why = '这家供应商的账期暂缺，先等名册记进来，不凭空花钱';
  } else if (row.status && row.status.indexOf('淘汰') >= 0) {
    why = '这家供应商已经淘汰，往来都收尾了，这笔钱不用花';
  } else if (!(row.payableYuan > 0)) {
    why = '眼下不欠' + row.name + '货款，没有应付要对、账期也没压着现金，先不用花这笔钱';
  } else if (row.payableYuan > 1000000000 ||
      (row.rel != null && row.rel > 100)) {
    why = '这家供应商账上的应付对不上眼下的日子，像是记错了，先把应付账核对清楚再办';
  } else if (row.nextDay > today) {
    why = '上回' + row.lastTxt + '刚给这家办过，' +
      row.nextTxt + '之后再办下一回';
  } else if (cash == null) why = '公司现金的账还没对上，先不办';
  else if (cash < cost.totalYuan) {
    why = '这一回要花 ' + _sup382Money(cost.totalYuan) +
      '，公司现金只有 ' + _sup382Money(cash) + '，还差 ' +
      _sup382Money(cost.totalYuan - cash);
  }
  return {
    kind: kind, kindName: _sup382KindNames[kind],
    baseYuan: cost.baseYuan, subYuan: cost.subYuan,
    totalYuan: cost.totalYuan,
    can: !why, why: why || '现在就可以办',
  };
}
/* 选中供应商的链条逐环摆：每一环读数与一句话，读不
 * 到明说暂缺；机会成本与三方关系各占一环。 */
function _sup382Chain(row, group, scmName) {
  var steps = [];
  if (!row) return steps;
  var scmTxt = scmName
    ? '总部供应链（供应链中心' + scmName + '牵头）' : '总部供应链';
  /* 一、应付 */
  var payText;
  if (!(row.payableYuan > 0)) {
    payText = '眼下不欠' + row.name + '货款，应付这一环空着' +
      (group && group.payableKnown
        ? '；全公司应付一共 ' + _sup382Money(group.totalPayableYuan) +
          '、' + group.payableCount + ' 笔没付' : '') +
      '。账期给得再长，没进货就没压着现金。';
  } else {
    payText = '欠' + row.name + '货款 ' + _sup382Money(row.payableYuan) +
      '、' + row.payableCount + ' 笔没付' +
      (row.overdueYuan > 0
        ? '，其中逾期 ' + row.overdueCount + ' 笔共 ' +
          _sup382Money(row.overdueYuan) +
          (row.lateFeeYuan > 0
            ? '（含罚息 ' + _sup382Money(row.lateFeeYuan) + '）' : '')
        : '，没有逾期的') +
      (row.due7Yuan > 0
        ? '，七天内到期 ' + _sup382Money(row.due7Yuan) : '') +
      '，三十天内到期一共 ' + _sup382Money(row.due30Yuan) +
      (row.nearestDueInDays != null
        ? '；最近一笔' + row.nearestDueTxt + '到期' +
          (row.nearestDueInDays < 0
            ? '，已经晚了 ' + (-row.nearestDueInDays) + ' 天'
            : row.nearestDueInDays === 0 ? '，就是今天'
            : '，还剩 ' + row.nearestDueInDays + ' 天')
        : '') +
      (row.noDateCount > 0
        ? '；另有 ' + row.noDateCount + ' 笔认不出到期日子，没算进到期里'
        : '') +
      (row.avgDueInDays != null
        ? '。照金额摊开，这家的应付平均' +
          (row.avgDueInDays < 0
            ? '已经晚了 ' + Math.abs(row.avgDueInDays) + ' 天'
            : '还有 ' + row.avgDueInDays + ' 天到期')
        : '') + '。';
  }
  steps.push({ key: 'payable', label: '一、欠这家多少货款',
    known: !!(group && group.payableKnown),
    value: row.payableYuan > 0
      ? _sup382Money(row.payableYuan) + ' · ' + row.payableCount + ' 笔'
      : '不欠货款',
    text: payText });
  /* 二、账期 */
  var termsText;
  if (row.termsDays == null) {
    termsText = row.name + '给多少天账期暂缺，名册里没认到这家，' +
      '不编天数；应付摆在上面，账期记进来这里就会摆出来。';
  } else if (row.termsDays === 0) {
    termsText = row.name + '是现款现货，一天账期都不给：货一到钱就出去，' +
      '采购价最便宜，可现金一刻都借不上他的力' +
      (row.alt ? '；备选有' + row.alt + '，谈不拢还有下家' : '') + '。';
  } else {
    termsText = row.name + '给 ' + row.termsDays + ' 天账期' +
      (row.partnerBonusDays > 0
        ? '，合作优待再加 ' + row.partnerBonusDays +
          ' 天不涨价，下单实际 ' + row.effTermsDays + ' 天后才付'
        : '，下单实际 ' + row.effTermsDays + ' 天后才付') +
      '；平日各家平均约 ' + _sup382Params.baseTermsDays + ' 天，这家' +
      (row.termsDays > _sup382Params.baseTermsDays
        ? '比平日长 ' + (row.termsDays - _sup382Params.baseTermsDays) + ' 天'
        : row.termsDays < _sup382Params.baseTermsDays
          ? '比平日短 ' + (_sup382Params.baseTermsDays - row.termsDays) + ' 天'
          : '跟平日一样长') +
      '。账期就是他替你垫的钱：进货的钱晚这么多天才出账，' +
      '拖欠多了账期会缩、甚至变现款现货' +
      (row.earlyPayRate != null
        ? '；这家谈下了早付折扣，下单起十天内付清便宜 ' +
          _sup382Round1(row.earlyPayRate * 100) + '%'
        : '') + '。';
  }
  steps.push({ key: 'terms', label: '二、他给多少天账期',
    known: row.termsDays != null,
    value: row.termsDays == null ? '暂缺'
      : row.termsDays === 0 ? '现款现货'
      : '实际 ' + row.effTermsDays + ' 天',
    text: termsText });
  /* 三、采购价 */
  var priceText;
  if (row.unitPrice == null) {
    priceText = '这家的采购到手价暂缺：' +
      (row.inv ? row.inv + '的行情价或价格指数没认到' : '供的哪味料没记下') +
      '，不编单价；账期价差照规矩是' +
      (row.priceDiffPct == null ? '暂缺'
        : row.priceDiffPct > 0 ? '贵 ' + row.priceDiffPct + '%'
        : row.priceDiffPct < 0 ? '便宜 ' + Math.abs(row.priceDiffPct) + '%'
        : '不多不少') + '。';
  } else {
    priceText = (row.inv || '这味料') + '眼下' + row.spotSrc + '价 ' +
      _sup382Price(row.spotPrice) + ' 一份量，这家价格指数 ' +
      row.priceIdx + '，照 ' + row.termsDays + ' 天账期算到手价 ' +
      _sup382Price(row.unitPrice) + '；现款付清是 ' +
      _sup382Price(row.cashUnitPrice) + '，账期这一截每份量' +
      (row.unitDiffYuan > 0 ? '贵 ' + _sup382Price(row.unitDiffYuan)
        : row.unitDiffYuan < 0
          ? '便宜 ' + _sup382Price(Math.abs(row.unitDiffYuan))
          : '不多不少') +
      '（账期比平日' +
      (row.priceDiffPct > 0 ? '长，价里约含 ' + row.priceDiffPct + '% 的账期价'
        : row.priceDiffPct < 0
          ? '短，价约便宜 ' + Math.abs(row.priceDiffPct) + '%'
          : '一样长，价里没含账期价') +
      '）。账期拉长借的是他的钱，利息就藏在货价里，一天万分之八。';
  }
  steps.push({ key: 'price', label: '三、账期让采购价贵多少',
    known: row.unitPrice != null,
    value: row.unitPrice == null ? '暂缺'
      : '到手 ' + _sup382Price(row.unitPrice),
    text: priceText });
  /* 四、现金周转 */
  var flowText;
  if (!group || !group.payableKnown) {
    flowText = '货款应付的账暂缺，应付压在现金周转上多重先看不了，不拿零冒充。';
  } else {
    flowText = '全公司应付一共 ' + _sup382Money(group.totalPayableYuan) +
      '，其中逾期 ' + _sup382Money(group.overdueYuan) +
      '、三十天内到期 ' + _sup382Money(group.due30Yuan) +
      '；公司现金眼下 ' +
      (group.cashYuan == null ? '暂缺' : _sup382Money(group.cashYuan)) +
      (group.cashYuan != null
        ? '，三十天内到期的都付掉还剩 ' +
          _sup382Money(group.cashYuan - group.due30Yuan)
        : '') +
      (group.dailyRevYuan > 0
        ? '。营业店一天营收加起来约 ' + _sup382Money(group.dailyRevYuan) +
          '，应付相当于约 ' + group.payableDaysRev + ' 天营收'
        : '。营业店日营收暂缺，应付相当于多少天营收先算不了') +
      (row.payableYuan > 0
        ? '；光欠' + row.name + '的 ' + _sup382Money(row.payableYuan) +
          (row.payableShareCashPct != null
            ? ' 就占公司现金约 ' + row.payableShareCashPct + '%' : '') +
          (row.payableDaysRev != null
            ? '、约 ' + row.payableDaysRev + ' 天营收' : '')
        : '') +
      '。账期长，现金晚出去、周转松一截，可到期那天一笔都少不了，' +
      '几家挤在同一周到期，现金就被顶住。';
  }
  steps.push({ key: 'flow', label: '四、应付压在现金周转上多重',
    known: !!(group && group.payableKnown),
    value: group && group.payableKnown
      ? '三十天内到期 ' + _sup382Money(group.due30Yuan) : '暂缺',
    text: flowText });
  /* 五、信用关系 */
  var creditText;
  if (!row.inRoster) {
    creditText = row.name + '不在名册上，关系、准时率、质量分都暂缺，' +
      '只认得应付里这一串欠款，不编交情。';
  } else {
    creditText = '跟' + row.name + '的往来：' +
      (row.tier ? '是' + row.tier + '供应商，' : '') +
      (row.rel != null
        ? '关系分 ' + row.rel + '（' + row.relWord + '）' : '关系分暂缺') +
      (row.onTime != null ? '，送货准时率 ' + Math.round(row.onTime) + '%' : '') +
      (row.quality != null ? '，质量分 ' + Math.round(row.quality) + ' 分' : '') +
      (row.strikes > 0 ? '，记过 ' + row.strikes + ' 次' : '，没记过') +
      (row.alt ? '；备选有' + row.alt : '；没记备选，他一断就没下家') +
      '。' +
      (row.overdueYuan > 0
        ? '眼下还逾期着 ' + _sup382Money(row.overdueYuan) +
          '，拖欠先伤的就是这份交情：关系僵了，账期先缩、价再涨、' +
          '紧俏货先紧着别家。'
        : row.rel != null && row.rel < 45
          ? '关系已经有点僵，再拖一笔就可能被改成现款现货，' +
            '那时进货的钱一天都借不上。'
          : '交款干净、关系稳，账期才守得住；真要拉长账期谈判桌上也说得出口。');
  }
  steps.push({ key: 'credit', label: '五、跟这家的信用关系',
    known: row.inRoster && row.rel != null,
    value: row.rel != null ? row.relWord + ' · ' + row.rel + ' 分' : '暂缺',
    text: creditText });
  /* 六、机会成本 */
  var recCost = row.payableYuan > 0
    ? _sup382Cost('reconcile', row.payableYuan).totalYuan : null;
  var visitCost = row.payableYuan > 0
    ? _sup382Cost('visit', row.payableYuan).totalYuan : null;
  var oppText;
  if (recCost == null) {
    oppText = '眼下不欠这家货款，对账与登门哪头划算先算不了；' +
      '现金先留在公司账上，等进货欠下应付再比。';
  } else {
    oppText = '提前对账排付款表眼下要花 ' + _sup382Money(recCost) +
      ' 办事费，现金先出去这一截，换的是每一笔到期日子排清、' +
      '该付的先备好钱、不再糊里糊涂逾期挨罚息；登门稳账期关系花 ' +
      _sup382Money(visitCost) + '，便宜些，把往来与往后账期当面说清。' +
      '什么都不办，' + _sup382Money(row.due30Yuan) +
      ' 三十天内到期照样要付' +
      (row.overdueYuan > 0
        ? '，逾期的 ' + _sup382Money(row.overdueYuan) +
          ' 还在伤关系、罚息还在涨' : '') +
      '；办事费跟欠这家的应付比约是 ' +
      _sup382Round1(recCost / row.payableYuan * 100) +
      '%。哪头划算，看逾期重不重、到期挤不挤、关系僵不僵、现金眼下紧不紧。';
  }
  steps.push({ key: 'opportunity', label: '六、对账排表还是登门稳关系',
    known: recCost != null,
    value: row.payableYuan > 0
      ? '三十天内到期 ' + _sup382Money(row.due30Yuan) : '暂缺',
    text: oppText });
  /* 七、三方关系 */
  steps.push({ key: 'people', label: '七、谁和谁连着', known: true,
    value: row.name,
    text: row.name + '握着货与账期，' +
      (row.cat ? '供的是' + row.cat + '，' : '') +
      scmTxt + '管名册、进货与付款排期，老板亲手定对账排表还是登门、' +
      '这一笔钱花不花。账期先动的是现金哪天出去，跟着动的是采购价' +
      '与关系分，再往后才是断不断供；拖着逾期不理，账期缩短与' +
      '现款现货先来，货价上涨后到。' });
  return steps;
}
/* ---------- 一个月回看：办时各环读数对眼下同一家 ---------- */
function _sup382EntryView(e, rowById, today) {
  var row = rowById[e.supId] || null;
  var dueDay = e.day + _sup382Params.windowDays;
  var cmp = function (label, before, now) {
    if (before == null && now == null) return '';
    return label + '办时' + (before == null ? '暂缺' : before) +
      '、眼下' + (now == null ? '暂缺' : now);
  };
  var parts = [
    cmp('实际账期', e.effTermsBefore + ' 天',
      row && row.effTermsDays != null ? row.effTermsDays + ' 天' : null),
    cmp('应付', _sup382Money(e.payableBefore),
      row ? _sup382Money(row.payableYuan) : null),
    cmp('逾期', _sup382Money(e.overdueBefore),
      row ? _sup382Money(row.overdueYuan) : null),
    cmp('三十天内到期', _sup382Money(e.due30Before),
      row ? _sup382Money(row.due30Yuan) : null),
    cmp('关系分', e.relBefore == null ? null : e.relBefore + ' 分',
      row && row.rel != null ? row.rel + ' 分' : null),
  ].filter(Boolean);
  var text = _sup382Date(e.day) + '给' + e.supName + e.kindName +
    '（单号 ' + e.docNo + '），花了' +
    _sup382Money(e.totalYuan) + '；' + parts.join('；') +
    (today >= dueDay
      ? '。已经满一个月，变化只对照，不都算到这一笔头上。'
      : '。还没满一个月，' + _sup382Date(dueDay) + '再回看，变化只对照。');
  return {
    docNo: e.docNo, kind: e.kind, kindName: e.kindName,
    supId: e.supId, supName: e.supName,
    termsBefore: e.termsBefore,
    termsNow: row ? row.termsDays : null,
    effTermsBefore: e.effTermsBefore,
    effTermsNow: row ? row.effTermsDays : null,
    payableBefore: e.payableBefore,
    payableNow: row ? row.payableYuan : null,
    overdueBefore: e.overdueBefore,
    overdueNow: row ? row.overdueYuan : null,
    due30Before: e.due30Before, due30Now: row ? row.due30Yuan : null,
    relBefore: e.relBefore, relNow: row ? row.rel : null,
    totalYuan: e.totalYuan, day: e.day, dateTxt: _sup382Date(e.day),
    dueTxt: _sup382Date(dueDay), due: today >= dueDay,
    text: text,
  };
}
function _sup382Review(st, rowById, today) {
  var P = _sup382Params;
  var history = st ? st.entries.map(function (e) {
    return _sup382EntryView(e, rowById, today);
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
      _sup382Money(recent.totalYuan) + '；再往前一个月办过' +
      earlier.count + '回，共花' + _sup382Money(earlier.totalYuan) +
      '。每回办时账期、应付、逾期、关系分多少，眼下各是多少，都在下面对照。'
    : '近一个月还没亲手给哪家供应商提前对账排付款表或登门稳账期关系' +
      (earlier.count
        ? '；再往前一个月办过' + earlier.count + '回，共花' +
          _sup382Money(earlier.totalYuan) + '。'
        : '；哪家欠得最重、哪家关系最僵，就亲手办一回，一个月后回看。');
  return { recent: recent, earlier: earlier, text: text, history: history };
}

/* ---------- 只读现状 ---------- */
function supplier382View(selId) {
  var P = _sup382Params;
  var today = _sup382Day();
  var cash = _sup382Cash();
  var st = _sup382Peek();
  var scmName = _sup382ScmName();
  var roster = _sup382Roster();
  var payRows = _sup382Payables(today);
  var dailyRev = _sup382DailyRev();
  var group = {
    cashYuan: cash,
    rosterKnown: !!roster, payableKnown: !!payRows,
    supplierCount: roster ? roster.length : 0,
    payableCount: payRows ? payRows.length : 0,
    totalPayableYuan: 0, overdueYuan: 0, due7Yuan: 0, due30Yuan: 0,
    dailyRevYuan: dailyRev, payableDaysRev: null,
    avgTermsDays: null, cashTermsCount: 0,
  };
  if (payRows) {
    payRows.forEach(function (p) {
      group.totalPayableYuan += p.totalYuan;
      if (p.overdue) group.overdueYuan += p.totalYuan;
      if (p.dueInDays != null && p.dueInDays <= 30) {
        group.due30Yuan += p.totalYuan;
      }
      if (!p.overdue && p.dueInDays != null && p.dueInDays <= 7) {
        group.due7Yuan += p.totalYuan;
      }
    });
  }
  if (dailyRev > 0 && payRows) {
    group.payableDaysRev = _sup382Round1(group.totalPayableYuan / dailyRev);
  }
  if (roster && roster.length) {
    var termsList = roster.filter(function (s) {
      return typeof s.termsDays === 'number' && isFinite(s.termsDays);
    }).map(function (s) {
      return Math.max(0, Math.min(365, Math.round(s.termsDays)));
    });
    if (termsList.length) {
      group.avgTermsDays = _sup382Round1(
        termsList.reduce(function (n, t) { return n + t; }, 0) /
        termsList.length);
      group.cashTermsCount = termsList.filter(function (t) {
        return t === 0;
      }).length;
    }
  }
  var payBySup = Object.create(null);
  (payRows || []).forEach(function (p) {
    if (!p.supId) return;
    (payBySup[p.supId] = payBySup[p.supId] || []).push(p);
  });
  var rows = [];
  var seen = Object.create(null);
  (roster || []).forEach(function (sup) {
    seen[String(sup.id)] = true;
    rows.push(_sup382Row(sup, payBySup[String(sup.id)] || [], today, group));
  });
  Object.keys(payBySup).forEach(function (supId) {
    if (seen[supId]) return;
    rows.push(_sup382Row(null, payBySup[supId], today, group));
  });
  var rowById = Object.create(null);
  rows.forEach(function (r) {
    rowById[r.id] = r;
    var rec = st && st.suppliers ? st.suppliers[r.id] : null;
    r.helpCount = rec ? rec.count : 0;
    r.lastDay = rec ? rec.lastDay : 0;
    r.lastTxt = r.lastDay ? _sup382Date(r.lastDay) : '';
    r.nextDay = r.lastDay ? r.lastDay + P.coolDays : 0;
    r.nextTxt = r.nextDay > today ? _sup382Date(r.nextDay) : '';
  });
  rows.sort(function (a, b) {
    if (b.overdueYuan !== a.overdueYuan) return b.overdueYuan - a.overdueYuan;
    if (b.payableYuan !== a.payableYuan) return b.payableYuan - a.payableYuan;
    return (a.effTermsDays == null ? 999 : a.effTermsDays) -
      (b.effTermsDays == null ? 999 : b.effTermsDays);
  });
  var want = selId != null && selId !== '' ? String(selId) : _sup382SelId;
  var sel = want ? rowById[want] || null : null;
  if (!sel) sel = rows[0] || null;
  var missing = [];
  if (!roster) {
    missing.push('供应商名册的账暂缺，哪家给多少天账期先看不了，不编天数。');
  }
  if (!payRows) {
    missing.push('货款应付的账暂缺，欠供应商多少、哪几笔逾期先看不了，不拿零冒充。');
  }
  if (cash == null) {
    missing.push('公司现金的账还没对上，干预要花多少、够不够付先看不了。');
  }
  if (sel && sel.missing.length) {
    missing.push(sel.name + '的' + sel.missing.join('、') +
      '暂缺，读到多少摆多少，不拿估算数充数。');
  }
  var review = _sup382Review(st, rowById, today);
  var text;
  if (!rows.length) {
    text = '供应商名册与货款应付都还没对上，账期这串先看不了，不编天数、不编欠款。';
  } else {
    text = '名册上供应商 ' + group.supplierCount + ' 家' +
      (group.avgTermsDays != null
        ? '，平均给 ' + group.avgTermsDays + ' 天账期' +
          (group.cashTermsCount
            ? '（' + group.cashTermsCount + ' 家现款现货）' : '')
        : '') +
      (group.payableKnown
        ? '；应付一共 ' + _sup382Money(group.totalPayableYuan) +
          '，逾期 ' + _sup382Money(group.overdueYuan) +
          '，三十天内到期 ' + _sup382Money(group.due30Yuan)
        : '；货款应付暂缺') +
      '。眼下看的是' + sel.name +
      (sel.termsDays == null ? '，账期暂缺'
        : sel.termsDays === 0 ? '，现款现货'
        : '，实际账期 ' + sel.effTermsDays + ' 天') +
      (sel.payableYuan > 0
        ? '，欠他货款 ' + _sup382Money(sel.payableYuan) : '，不欠他货款') +
      (sel.rel != null ? '，关系分 ' + sel.rel : '') +
      '。' + (cash == null ? '' : '公司现金眼下 ' + _sup382Money(cash) + '。');
  }
  return {
    known: rows.length > 0, day: today, dateTxt: _sup382Date(today),
    cashYuan: cash, scmName: scmName, group: group,
    rows: rows.slice(0, P.topRows), allRows: rows,
    selId: sel ? sel.id : '', sel: sel,
    chain: sel ? _sup382Chain(sel, group, scmName) : [],
    steps: sel ? {
      reconcile: _sup382Step(sel, 'reconcile', today, cash),
      visit: _sup382Step(sel, 'visit', today, cash),
    } : null,
    history: review.history, review: review,
    missing: missing, text: text,
  };
}

/* ---------- 大额核对（与其它部门同一道门） ---------- */
function _sup382Gate(fee, opts, what) {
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
      _sup382Money(fee) + '，没确认之前一分钱不动。',
  };
}
function _sup382GateRollback(opts) {
  try {
    if (typeof governanceMajorGateRollback === 'function') {
      governanceMajorGateRollback(opts);
    }
  } catch (e) {}
}
function _sup382GateCommit(opts) {
  try {
    if (typeof governanceMajorGateCommit === 'function') {
      governanceMajorGateCommit(opts);
    }
  } catch (e) {}
}
/* 公司现金一处出口：对账排表与登门稳关系的办事费只从
 * 这里走，misc 科目、挂这家供应商编号。付不出去整笔
 * 不动。 */
function _sup382PayCompany(total, why, supId) {
  try {
    return !!(typeof GAME !== 'undefined' && GAME.mut && GAME.mut.money &&
      typeof GAME.mut.money.spend === 'function' &&
      GAME.mut.money.spend(total, why,
        { acct: 'misc', bizRef: { type: 'supplier382', id: supId },
          memo: why }));
  } catch (e) { return false; }
}
/* 付了钱记录却没留住时的退回出口（v3.85 深查）：照原
 * 金额退回公司现金、摘要写清退回与单号，不冒充干预
 * 凭证；退不回去就明说，不装没事。 */
function _sup382RefundCompany(total, docNo, bizId) {
  try {
    var why = '办事费退回（单号 ' + docNo + '）';
    return !!(typeof GAME !== 'undefined' && GAME.mut && GAME.mut.money &&
      typeof GAME.mut.money.earn === 'function' &&
      GAME.mut.money.earn(total, why,
        { acct: 'misc', bizRef: { type: 'supplier382', id: bizId },
          memo: why }));
  } catch (e) { return false; }
}
/* 付钱后验记录存活：照白名单再收一遍后这张单还在，
 * 才算真办成；不在就是快照越界被清洗丢掉，须退钱。 */
function _sup382RecordAlive(docNo) {
  var st = _sup382Peek();
  return !!(st && Array.isArray(st.entries) &&
    st.entries.some(function (e) { return e.docNo === docNo; }));
}

/* ---------- 亲手干预：提前对账排付款表 / 登门稳账期关系（两步确认） ---------- */
function supplier382Help(supId, kindName, confirmed, opts) {
  opts = (opts && typeof opts === 'object' && !Array.isArray(opts)) ? opts : {};
  var kind = _sup382KindId(kindName);
  if (!kind) {
    return _sup382Reject('kind',
      '没认出办哪一件，先选提前对账排付款表还是登门稳账期关系再办，钱一分没动。');
  }
  var view0 = supplier382View(supId);
  var row0 = view0.sel;
  if (!row0 || String(row0.id) !== String(supId)) {
    return _sup382Reject('supplier',
      '没认出这是哪家供应商，先选一家再办，钱一分没动。');
  }
  var today = _sup382Day();
  var view = view0;
  var row = row0;
  var step = view.steps ? view.steps[kind] : null;
  if (!step || !step.can) {
    return _sup382Reject('help',
      row.name + '这一回先办不了：' + (step ? step.why : '这家的账暂缺') +
        '，钱一分没动。',
      { supId: row.id, kind: kind, termsDays: row.termsDays,
        totalYuan: step ? step.totalYuan : 0 });
  }
  if (confirmed !== true) {
    _sup382Confirm = kind + ':' + row.id;
    _sup382SelId = row.id;
    return _sup382Reject('confirm',
      '真要给' + row.name + step.kindName + '吗？这家' +
      (row.termsDays === 0 ? '现款现货'
        : '实际账期 ' + row.effTermsDays + ' 天') +
      '，眼下欠他货款 ' + _sup382Money(row.payableYuan) +
      (row.overdueYuan > 0
        ? '，其中逾期 ' + _sup382Money(row.overdueYuan) : '') +
      '，三十天内到期 ' + _sup382Money(row.due30Yuan) +
      (row.rel != null ? '，关系分 ' + row.rel : '') +
      '。' + (kind === 'reconcile'
        ? '请供应链的人把每一笔应付对清、到期日子排成表、该付的先备好钱，办事底钱 '
        : '老板带着供应链的人亲自登门，把往来与往后账期当面说清，办事底钱 ') +
      _sup382Money(step.baseYuan) + '、跑动花费 ' +
      _sup382Money(step.subYuan) + '，一共 ' +
      _sup382Money(step.totalYuan) +
      '，钱从公司现金出。这一笔只记你亲手办过这件事和当时账期应付，' +
      '不付任何一笔应付、不改账期天数、不改关系分，' +
      '提前付清与谈账期仍走原来那两条路，同一笔钱不算两遍。' +
      '一个月后回看当时与眼下对照。想好了再确认，什么都还没变。',
      { needConfirm: true, supId: row.id, kind: kind,
        termsDays: row.termsDays, effTermsDays: row.effTermsDays,
        payableYuan: row.payableYuan, overdueYuan: row.overdueYuan,
        due30Yuan: row.due30Yuan, totalYuan: step.totalYuan });
  }
  var gateOpts = {
    confirm: true, founderConfirmed: opts.founderConfirmed === true,
  };
  var gate = _sup382Gate(step.totalYuan, gateOpts, '这一回干预');
  if (gate) { _sup382Msg = gate.msg; return gate; }
  /* 确认了才落键；办不成把新格收走，整笔零副作用 */
  var hadKey = _sup382HasState();
  var st = _sup382Ensure();
  var undoKey = function () {
    if (!hadKey) {
      try { delete GAME.state.cross.supplier382; } catch (e) {}
    }
  };
  if (!st) {
    _sup382GateRollback(gateOpts);
    return _sup382Reject('state', '眼下记不下这一笔，过会儿再试，钱一分没动。');
  }
  /* 动手前再对一遍账期与应付，对不上整笔不动 */
  var fresh = supplier382View(row.id);
  var freshRow = fresh.sel;
  var freshStep = fresh.steps ? fresh.steps[kind] : null;
  if (!freshRow || String(freshRow.id) !== String(row.id) ||
      !freshStep || !freshStep.can ||
      freshRow.termsDays !== row.termsDays ||
      freshRow.partnerLevel !== row.partnerLevel ||
      freshRow.payableYuan !== row.payableYuan ||
      freshRow.overdueYuan !== row.overdueYuan ||
      freshRow.due30Yuan !== row.due30Yuan ||
      freshStep.totalYuan !== step.totalYuan) {
    undoKey();
    _sup382GateRollback(gateOpts);
    return _sup382Reject('help',
      row.name + '眼下的账和刚才对不上，先不办，钱一分没动。',
      { supId: row.id, kind: kind });
  }
  row = freshRow;
  step = freshStep;
  st = _sup382Peek() || st;
  var seq = _sup382NextSeq(st);
  var docNo = 'SP-' + _sup382Ymd(today) + '-' + String(seq).padStart(3, '0');
  var basis = row.name +
    (row.termsDays === 0 ? '现款现货'
      : '实际账期 ' + row.effTermsDays + ' 天') +
    '，欠他货款 ' + _sup382Money(row.payableYuan) +
    '，逾期 ' + _sup382Money(row.overdueYuan) +
    '，三十天内到期 ' + _sup382Money(row.due30Yuan) +
    '；亲手' + step.kindName + '，底钱 ' +
    _sup382Money(step.baseYuan) + '、跑动花费 ' +
    _sup382Money(step.subYuan) +
    '，钱从公司现金出，不付应付、不改账期，提前付清与谈账期仍走原来那两条路。';
  var why = step.kindName + ' ' + row.name +
    ' 应付 ' + _sup382Money(row.payableYuan) +
    '（单号 ' + docNo + '）';
  if (!_sup382PayCompany(step.totalYuan, why, row.rawId)) {
    undoKey();
    _sup382GateRollback(gateOpts);
    return _sup382Reject('settle',
      '这一回的钱没能付出去，干预没办成，钱一分没动，稍后再试。',
      { supId: row.id, kind: kind });
  }
  st.seq = Math.max(Math.min(st.seq || 0, 999999999), seq);
  st.entries.unshift({
    id: 'supplier382-' + seq, docNo: docNo, kind: kind,
    kindName: step.kindName,
    supId: row.id, supName: row.name,
    termsBefore: row.termsDays, partnerBefore: row.partnerLevel,
    effTermsBefore: row.effTermsDays,
    payableBefore: row.payableYuan, overdueBefore: row.overdueYuan,
    due30Before: row.due30Yuan,
    priceDiffBpBefore: row.priceDiffBp,
    relBefore: row.rel, nearestDueInBefore: row.nearestDueInDays,
    baseYuan: step.baseYuan, subYuan: step.subYuan,
    totalYuan: step.totalYuan,
    day: today, basis: basis, seqNo: seq, verified: true,
  });
  _sup382Peek(); /* 照白名单再收一遍，次数与日子现算 */
  if (!_sup382RecordAlive(docNo)) {
    var refunded = _sup382RefundCompany(step.totalYuan, docNo, row.rawId);
    _sup382GateRollback(gateOpts);
    undoKey();
    _sup382Confirm = '';
    return _sup382Reject('settle',
      refunded
        ? '这一回的账没能记稳，办事费已退回公司现金，先不办，稍后再试。'
        : '这一回的账没能记稳，办事费退回也失败了，先别重复办，核对公司现金流水（单号 ' + docNo + '）再说。',
      { supId: row.id, kind: kind });
  }
  _sup382GateCommit(gateOpts);
  _sup382Confirm = '';
  _sup382SelId = row.id;
  try {
    if (typeof feedAdd === 'function') {
      var scmName = _sup382ScmName();
      feedAdd('供应链中心',
        scmName ? '供应链中心' + scmName : '总部供应链',
        '亲手给' + row.name + step.kindName + '，花了 ' +
        _sup382Money(step.totalYuan) + '（单号 ' + docNo +
        '）；当时欠他货款 ' + _sup382Money(row.payableYuan) +
        '，一个月后回看对照。',
        '经营');
    }
  } catch (e) {}
  _sup382Msg = '✓ ' + _sup382Date(today) + '，给' + row.name +
    step.kindName + '（单号 ' + docNo + '），花了 ' +
    _sup382Money(step.totalYuan) + '（底钱 ' +
    _sup382Money(step.baseYuan) + '、跑动花费 ' +
    _sup382Money(step.subYuan) + '）；当时欠他货款 ' +
    _sup382Money(row.payableYuan) + '，' +
    _sup382Date(today + _sup382Params.coolDays) +
    '回看当时与眼下对照。同一家供应商隔三十天再办下一回。';
  return {
    ok: true, docNo: docNo, kind: kind, kindName: step.kindName,
    supId: row.id, supName: row.name,
    termsBefore: row.termsDays, partnerBefore: row.partnerLevel,
    effTermsBefore: row.effTermsDays,
    payableBefore: row.payableYuan, overdueBefore: row.overdueYuan,
    due30Before: row.due30Yuan, priceDiffBpBefore: row.priceDiffBp,
    relBefore: row.rel, nearestDueInBefore: row.nearestDueInDays,
    baseYuan: step.baseYuan, subYuan: step.subYuan,
    totalYuan: step.totalYuan,
    dateTxt: _sup382Date(today), basis: basis, msg: _sup382Msg,
  };
}
/* 统一动作入口：卡片按钮与别处调用都走这里 */
function supplier382Act(act, arg, confirmed) {
  var kind = _sup382KindId(act);
  if (kind) {
    var supId = arg && typeof arg === 'object' ? arg.supId : arg;
    return supplier382Help(supId, kind, confirmed === true,
      { founderConfirmed: confirmed === true });
  }
  return { ok: false, reason: 'act', msg: '这件事先不做，账期这串慢慢看。' };
}

/* ---------- 卡片：供应商账期怎么传到账上（只看不落键） ---------- */
function _sup382BtnStyle(disabled, active) {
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
function _sup382HeadStyle() {
  return 'margin-top:10px;font-weight:700;color:#E8C87E;overflow-wrap:anywhere';
}
function _sup382SubStyle() {
  return 'opacity:.82;font-size:12px;color:#D8E2DC;overflow-wrap:anywhere';
}
function _sup382RowHtml(label, amountTxt, note) {
  return '<div style="box-sizing:border-box;display:flex;flex-wrap:wrap;' +
    'justify-content:space-between;gap:4px 12px;min-width:0;' +
    'padding:4px 0;border-top:1px solid rgba(216,178,106,.28)">' +
    '<span style="flex:1 1 160px;min-width:0;overflow-wrap:anywhere">' +
    _sup382Esc(label) +
    (note ? ' <span style="' + _sup382SubStyle() + '">' +
      _sup382Esc(note) + '</span>' : '') +
    '</span><span style="flex:0 1 auto;min-width:0;text-align:right;' +
    'font-weight:700;overflow-wrap:anywhere;color:#E8C87E">' +
    _sup382Esc(amountTxt) + '</span></div>';
}
function supplier382CardHTML() {
  var view = supplier382View();
  var html = '<div class="supplier382-card" style="' +
    'box-sizing:border-box;min-width:0;overflow-wrap:anywhere;' +
    'background:linear-gradient(165deg,rgba(20,36,44,.92),' +
    'rgba(24,42,50,.88) 58%,rgba(18,32,40,.92));' +
    'backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);' +
    'border:1px solid rgba(216,178,106,.45);' +
    'border-left:4px solid #C99A3C;border-radius:16px;' +
    'padding:12px;color:#F3EAD8">';
  html += '<div style="' + _sup382SubStyle() + '">' +
    (view.scmName
      ? '总部供应链（供应链中心' + _sup382Esc(view.scmName) + '牵头）把'
      : '总部供应链把') +
    '各家供应商的账期这串摆开看：欠他多少货款、他给多少天账期、' +
    '账期让采购价贵多少、应付压在现金周转上多重、跟这家的关系铁不铁；' +
    '哪家欠得最重，就亲手提前对账排付款表、或登门稳账期关系。' +
    '</div>';
  if (_sup382Msg) {
    html += '<div role="status" style="margin:6px 0;overflow-wrap:anywhere">' +
      _sup382Esc(_sup382Msg) + '</div>';
  }
  html += '<div style="margin:6px 0;overflow-wrap:anywhere">' +
    _sup382Esc(view.text) + '</div>';
  html += '<div style="' + _sup382HeadStyle() + '">▲ 哪家欠得最重</div>';
  if (!view.rows.length) {
    html += '<div style="' + _sup382SubStyle() + ';padding:2px 0">' +
      '供应商名册与货款应付暂缺，排行先空着，不编哪家账期最紧。</div>';
  }
  /* 排行先摆前几家供应商，其余说清还有多少、点开都能选
   * （v3.85 深查：此前排在后面的一家都选不着）。 */
  var rowsShown = (_sup382ShowAll && view.allRows) ? view.allRows : view.rows;
  if (view.allRows && view.allRows.length > view.rows.length) {
    html += '<div style="' + _sup382SubStyle() + ';padding:2px 0">' +
      (_sup382ShowAll
        ? '一共 ' + view.allRows.length + ' 家供应商，全摆出来了。'
        : '先摆前 ' + view.rows.length + ' 家供应商，还有 ' +
          (view.allRows.length - view.rows.length) +
          ' 家供应商没摆出来。') + '</div>';
    html += '<button type="button" data-sup382-act="more" style="' +
      _sup382BtnStyle(false, _sup382ShowAll) + '">' +
      (_sup382ShowAll ? '收起，只看前 ' + view.rows.length + ' 家供应商'
        : '展开全部 ' + view.allRows.length + ' 家供应商，挨个都能选') +
      '</button>';
  }
  rowsShown.forEach(function (r) {
    var active = r.id === view.selId;
    html += '<div style="box-sizing:border-box;min-width:0;padding:5px 0;' +
      'border-top:1px solid rgba(216,178,106,.28)">';
    html += _sup382RowHtml(
      (r.overdueYuan > 0 ? '▲ ' : '● ') + r.name,
      r.termsDays == null ? '账期暂缺'
        : r.termsDays === 0 ? '现款现货'
        : '实际账期 ' + r.effTermsDays + ' 天',
      [[r.cat ? '供' + r.cat : '',
        r.payableYuan > 0 ? '应付 ' + _sup382Money(r.payableYuan) : '不欠货款',
        r.overdueYuan > 0 ? '逾期 ' + _sup382Money(r.overdueYuan) : '',
        r.due30Yuan > 0 ? '三十天内到期 ' + _sup382Money(r.due30Yuan) : '',
        r.rel != null ? '关系分 ' + r.rel : ''].filter(Boolean).join('，'),
       r.lastDay ? '上回' + r.lastTxt + '办过' +
         (r.nextTxt ? '，' + r.nextTxt + '之后再办' : '') : '',
      ].filter(Boolean).join('；'));
    html += '<button type="button" data-sup382-act="sel|' +
      _sup382Esc(encodeURIComponent(r.id)) +
      '" aria-pressed="' + (active ? 'true' : 'false') + '" style="' +
      _sup382BtnStyle(false, active) + '">' +
      (active ? '● 正在看这家' : '◆ 看这家') + ' · ' +
      _sup382Esc(r.name) + '</button>';
    html += '</div>';
  });
  /* 选中供应商的完整链条 */
  if (view.sel) {
    html += '<div style="' + _sup382HeadStyle() + '">☰ ' +
      _sup382Esc(view.sel.name) + '这一串</div>';
    view.chain.forEach(function (s) {
      html += _sup382RowHtml(s.label, s.value, '');
      html += '<div style="' + _sup382SubStyle() + ';padding:2px 0">' +
        _sup382Esc(s.text) + '</div>';
    });
  }
  view.missing.forEach(function (m) {
    html += '<div style="' + _sup382SubStyle() + ';padding:2px 0">' +
      _sup382Esc(m) + '</div>';
  });
  /* 亲手干预 */
  if (view.sel && view.steps) {
    var sel = view.sel;
    html += '<div style="' + _sup382HeadStyle() + '">¥ 亲手干预 · ' +
      _sup382Esc(sel.name) + '</div>';
    html += '<div style="margin:4px 0;overflow-wrap:anywhere">' +
      '钱从公司现金出、记在这家供应商名下；这一笔只记干预本身与当时账期应付，' +
      '不付任何一笔应付、不改账期天数，提前付清与谈账期仍走原来那两条路，' +
      '一个月后回看当时与眼下对照。' +
      '</div>';
    _sup382Kinds.forEach(function (kind) {
      var step = view.steps[kind];
      var confirming = _sup382Confirm === kind + ':' + sel.id;
      html += '<div style="display:flex;flex-wrap:wrap;min-width:0">';
      if (confirming) {
        html += '<span style="flex:1 1 220px;min-width:0;margin:4px 0;' +
          'overflow-wrap:anywhere">真要给' + _sup382Esc(sel.name) +
          step.kindName + '吗？一共 ' + _sup382Money(step.totalYuan) +
          '，钱从公司现金出。</span>';
        html += '<button type="button" data-sup382-act="yes|' + kind + '|' +
          _sup382Esc(encodeURIComponent(sel.id)) + '" style="' +
          _sup382BtnStyle(false, true) + '">¥ 就这样办</button>';
        html += '<button type="button" data-sup382-act="no" style="' +
          _sup382BtnStyle(false, false) + '">✦ 再想想</button>';
      } else {
        html += '<button type="button" data-sup382-act="ask|' + kind + '|' +
          _sup382Esc(encodeURIComponent(sel.id)) + '"' +
          (step.can ? '' : ' disabled') + ' style="' +
          _sup382BtnStyle(!step.can, false) + '">¥ ' + step.kindName +
          ' · ' + _sup382Money(step.totalYuan) + '</button>';
      }
      html += '</div>';
      html += '<div style="' + _sup382SubStyle() + ';padding:2px 0">' +
        step.kindName + '，底钱 ' +
        _sup382Money(step.baseYuan) + '、跑动花费 ' +
        _sup382Money(step.subYuan) + '；' +
        _sup382Esc(step.why) + '。</div>';
    });
  }
  /* 一个月回看 */
  html += '<div style="' + _sup382HeadStyle() + '">☰ 一个月回看</div>';
  html += '<div style="margin:4px 0;overflow-wrap:anywhere">' +
    _sup382Esc(view.review.text) + '</div>';
  if (view.history.length > 6) {
    html += '<div style="' + _sup382SubStyle() + ';padding:2px 0">' +
      '流水一共 ' + view.history.length + ' 笔，先摆最近 6 笔，还有 ' +
      (view.history.length - 6) + ' 笔更早的没摆出来。</div>';
  }
  view.history.slice(0, 6).forEach(function (e) {
    html += '<div style="' + _sup382SubStyle() + ';padding:2px 0">' +
      _sup382Esc(e.text) + '</div>';
  });
  html += '</div>';
  return html;
}
function supplier382Bind(root, rerender) {
  if (!root || !root.querySelectorAll) return;
  var done = function (m) {
    _sup382Msg = m || '';
    if (typeof rerender === 'function') rerender();
    else if (root) { root.innerHTML = supplier382CardHTML(); supplier382Bind(root); }
  };
  root.querySelectorAll('[data-sup382-act]').forEach(function (b) {
    if (b._sup382Bound) return; /* 同一按钮绑两次会点一次办两遍 */
    b._sup382Bound = true;
    b.addEventListener('click', function () {
      var act = String(b.getAttribute('data-sup382-act') || '');
      var parts = act.split('|');
      var r = null;
      var decode = function (v) {
        try { return decodeURIComponent(v || ''); } catch (e) { return v || ''; }
      };
      if (act === 'more') {
        _sup382ShowAll = !_sup382ShowAll;
        done('');
        return;
      } else if (parts[0] === 'sel') {
        _sup382SelId = decode(parts[1]);
        _sup382Confirm = '';
        done('');
        return;
      } else if (parts[0] === 'ask') {
        r = supplier382Help(decode(parts[2]), parts[1]);
        if (!r || !r.needConfirm) _sup382Confirm = '';
      } else if (parts[0] === 'yes') {
        r = supplier382Help(decode(parts[2]), parts[1], true,
          { founderConfirmed: true });
        _sup382Confirm = '';
      } else if (act === 'no') {
        _sup382Confirm = '';
        done('先不办，钱还留在公司现金里，货款照账期付。');
        return;
      }
      done(r && r.msg);
    });
  });
}
/* 总部总览挂载：整张卡摆到眼前，办完事重画。 */
function supplier382Mount(el, rerender) {
  if (!el || typeof document === 'undefined' || !document.createElement) return false;
  var card = document.createElement('div');
  card.className = 'miniCard glass';
  card.style.marginBottom = '12px';
  card.innerHTML = '<h4>供应商账期怎么传到账上</h4><div id="supplier382CardBox"></div>';
  el.appendChild(card);
  var box = card.querySelector ? card.querySelector('#supplier382CardBox') : null;
  if (!box) return false;
  var draw = function () {
    box.innerHTML = supplier382CardHTML();
    supplier382Bind(box, typeof rerender === 'function' ? rerender : draw);
  };
  draw();
  return true;
}
/* ================= 供应商账期怎么传到账上结束 v3.82 ================= */
