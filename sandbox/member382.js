/* ================= 老客回来怎么传到账上（sandbox/member382.js）v3.82 =================
 * 会员复购链一步：把老客回来这件事从头摆到账上——复
 * 购率多少、在册老客里还常来的与久没来的各多少、一天
 * 多少单客单价多少、本月给会员让了多少利、每多回来一
 * 百单营收多哪一截扣掉让利与食材钱还剩多少、本月毛利
 * 与利润多少、公司现金与欠会员的储值积分各多少，品牌
 * 营销、店长、老客三方各站在哪一环，两件亲手干预哪件
 * 要多少单才回本，一张卡看清；老板亲手选一件办，钱真
 * 从公司现金出、留单号凭证；一个月后回看当时与眼下。
 *   ① 链条只读现账：会员人数、等级、沉睡与太久没来、
 *      本月让利、储值与积分只窥视会员账原样（绝不调会
 *      补种子的入口，不替会员账落键）；复购率读配送账
 *      上现成的数；日营收与单量逐店成对读（昨日一对齐
 *      全用昨日，今日一对齐全用今日，不跨日拼凑），客
 *      单价是营收除以单量；本月营收、食材钱、毛利与利
 *      润守卫读成本那张卡的公司口径（cost354Company
 *      View，只认与当月净利润逐分对平的那一份）。哪一
 *      格读不到就明说暂缺，不编复购、不编让利、不编毛
 *      利。每多回来一百单多收多少、让利与食材各吃掉多
 *      少、还剩多少，只做现账数字的加减乘除：让利率是
 *      本月让利除以本月营收，食材占比是食材钱除以本月
 *      营收；老客真会多回来多少，这里不编数、不打包票。
 *   ② 亲手干预两件，选一件办：给久没来的老客备回店
 *      小礼（品牌营销牵头、店长挨个招呼久没来的老客，
 *      备小礼与回店心意，一批至多三百人），或给常客稳
 *      住出品与回访（店长带着店员回访常客、把分量与出
 *      品稳住、记住口味，一批至多三百人）。先问一句、
 *      确认了才真办。钱只从公司现金一处出（misc 科
 *      目），单号凭证留一笔。这一笔只记干预本身与办时
 *      快照：当时复购率、还常来与久没来的人、客单价、
 *      单量、日营收、本月让利、毛利占比与利润，往后回
 *      看与眼下对照。不改会员账、不添来客、不记营收、
 *      不改复购率：回来的人照常走门店的账，同一截客人
 *      不在两处算。
 *   ③ 防重复打扰：两件合算隔三十天再办下一回。复购
 *      率、客单、让利有一格暂缺，这一批人太少，现金不
 *      够，整笔不动并明说为什么。大额另过既有重大事项
 *      核对，没确认之前一分钱不动。
 *   ④ 一个月回看只读现账：每笔记录办时各环读数对眼下
 *      同一串读数，满没满一个月、哪天回看摆明；近一个
 *      月与再往前一个月办过几回、共花多少对照。只看变
 *      化、不把变化都算到这一笔头上。不另记一份账。
 * 状态挂 GAME.state.cross.member382（随全量克隆进存
 * 档，格式仍为 1），懒种子：只看卡、看链条都不落键，
 * 第一次真确认干预才落键；旧档没有这一格照常打开，开
 * 局零变化。读档清洗只认白名单字段：记录须种类对、人
 * 数正好是这一批的规矩（至多三百且不超过当时这一批
 * 的人）、客单价正好是日营收除以单量、还常来与久没来
 * 的人加起来不超过在册总数、办事花费照规矩重算对平、
 * 单号样子对且单号里的日子与记录日子对得上、日子不在
 * 往后，重复单号只留一笔；先按日子新旧排好再留最近六
 * 十笔，公司流水里对得上凭证的先留，假记录挤不掉真记
 * 录；挨得比三十天还近的后到记录不留；上回日子与次数
 * 一律由留下的记录现算，单独塞进来的假日子不算数、堵
 * 不了真干预。文案只写游戏世界里的事，日期一律年月
 * 日，按钮不小于 44px、带字带形，深玻璃面板浮在城市
 * 之上；行与按钮都能折行、不写死不换行，窄处也不重叠
 * 不裁切。
 * 集成（集成组）：
 *   - 拼版清单加本文件一块，并同步 twin 仓库 sandbox/
 *     镜像再拼版；排在 price380.js 之后（会员账、配送
 *     账、成本卡都守卫读取，未拼入也不报错：读不到明
 *     说暂缺，干预会被婉拒、零副作用）。区块头尾标记
 *     见文件首尾两行；加块时同步把前一区块的 end 改成
 *     本文件区块头，本文件区块 end 写后一区块头；
 *   - 挂载：总部总览 hq.js 里加独立容器 member382Box，
 *     再 member382Mount(容器) 一行（第二个参数可给整
 *     页重画回调，不给则卡内自重画）；或
 *     member382CardHTML() 摆卡 + member382Bind(root,
 *     rerender) 绑按钮；
 *   - 读档后调 member382Restore(存档里的
 *     cross.member382，旧档传 undefined 清残留），与
 *     price380Restore 同处调用，save.js 照同法加一行
 *     member382（函数不在场时走 _saveForceSubkey 兜
 *     底）。只读看现状调 member382View()。动作入口：
 *     member382Help('gift'|'care') 先问一句、
 *     member382Help(种类, true) 确认真办，或统一走
 *     member382Act('gift'|'care', null, confirmed)。
 * 函数名查重：member382 / _mem382 前缀在 sandbox 内无
 * 重名（2026-12-17 grep 核过，node_modules 除外）。 */
var _mem382Params = {
  coolDays: 30,           /* 两件合算隔这么久再办下一回 */
  windowDays: 30,         /* 回看对照：近一个月对再往前一个月 */
  entryCap: 60,           /* 干预记录留最近这么多笔 */
  batch: 300,             /* 一批至多招呼这么多人 */
  minPool: 50,            /* 这一批人少于这么多不值得专门办 */
  gift: { baseYuan: 1500, perYuan: 12 },
  care: { baseYuan: 1200, perYuan: 8 },
};
var _mem382Kinds = ['gift', 'care'];
var _mem382KindNames = {
  gift: '给久没来的老客备回店小礼',
  care: '给常客稳住出品与回访',
};
var _mem382Msg = '';
var _mem382Confirm = '';  /* 先问一句时记下种类，只记在眼前 */

/* ---------- 小工具 ---------- */
function _mem382Esc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
  });
}
function _mem382Num(v, lo, hi, dft) {
  var n = +v;
  if (!isFinite(n)) return dft;
  return Math.max(lo, Math.min(hi, n));
}
function _mem382Round1(n) { return Math.round((+n || 0) * 10) / 10; }
function _mem382Day() {
  try {
    var d = +GAME.state.time.day;
    if (isFinite(d) && d >= 1 && d <= 100000) return Math.floor(d);
  } catch (e) {}
  try { return (typeof gDay !== 'undefined' && isFinite(+gDay)) ? Math.floor(+gDay) : 214; }
  catch (e) { return 214; }
}
/* 日历锚点：第 1 天 = 2026年5月4日（store.js 唯一来源） */
function _mem382Date(day) {
  try { if (typeof fmtDate === 'function') return fmtDate(day); } catch (e) {}
  var dt = new Date(2026, 4, 4 + (Math.floor(day) - 1));
  return dt.getFullYear() + '年' + (dt.getMonth() + 1) + '月' + dt.getDate() + '日';
}
function _mem382Ymd(day) {
  var dt = new Date(2026, 4, 4 + (Math.floor(day) - 1));
  try { if (typeof gameDate === 'function') dt = gameDate(day); } catch (e) {}
  return dt.getFullYear() + String(dt.getMonth() + 1).padStart(2, '0') +
    String(dt.getDate()).padStart(2, '0');
}
function _mem382Money(yuan) {
  var n = Math.round(+yuan || 0);
  return (n < 0 ? '-¥' : '¥') + Math.abs(n).toLocaleString('zh-CN');
}
function _mem382People(n) {
  return Math.round(+n || 0).toLocaleString('zh-CN') + ' 人';
}
function _mem382State() {
  try {
    return (typeof GAME !== 'undefined' && GAME && GAME.state &&
      typeof GAME.state === 'object') ? GAME.state : null;
  } catch (e) { return null; }
}
function _mem382IsObj(v) { return !!v && typeof v === 'object' && !Array.isArray(v); }
/* 账上读到的数：是有限非负数才认，读不到返回 null（暂缺，不编） */
function _mem382ReadNum(v, cap) {
  var n = +v;
  if (v == null || !isFinite(n) || n < 0) return null;
  return Math.min(n, cap == null ? 1000000000000 : cap);
}
function _mem382Cash() {
  var st = _mem382State();
  var c = st && st.money ? st.money.cash : null;
  return (typeof c === 'number' && isFinite(c)) ? c : null;
}
function _mem382Reject(reason, msg, extra) {
  var r = { ok: false, reason: reason, msg: msg };
  if (extra) Object.keys(extra).forEach(function (k) { r[k] = extra[k]; });
  _mem382Msg = msg;
  return r;
}
function _mem382KindId(v) {
  if (_mem382Kinds.indexOf(v) >= 0) return v;
  var hit = null;
  _mem382Kinds.forEach(function (k) {
    if (_mem382KindNames[k] === v) hit = k;
  });
  return hit;
}
/* 办事花费：底钱加每人一份的招呼花费；清洗时照同一规
 * 矩重算对平。 */
function _mem382Cost(kind, people) {
  var kp = _mem382Params[kind];
  var sub = Math.round(Math.max(0, people) * kp.perYuan);
  return { baseYuan: kp.baseYuan, subYuan: sub,
    totalYuan: kp.baseYuan + sub };
}
/* 品牌营销牵头人：读总部名单里品牌营销中心那位，读不
 * 到就只说品牌营销，不编人名。 */
function _mem382MktName() {
  try {
    if (typeof DEPTS !== 'undefined' && Array.isArray(DEPTS)) {
      for (var i = 0; i < DEPTS.length; i++) {
        if (DEPTS[i] && DEPTS[i].id === 'mkt' && DEPTS[i].lead) {
          var name = String(DEPTS[i].lead).split('·')[0].trim();
          if (name) return name.slice(0, 24);
        }
      }
    }
  } catch (e) {}
  return '';
}

/* ---------- 状态：懒种子只看不落键、坏档清洗 ---------- */
function _mem382HasState() {
  try {
    return !!(typeof GAME !== 'undefined' && GAME.state && GAME.state.cross &&
      GAME.state.cross.member382 &&
      typeof GAME.state.cross.member382 === 'object' &&
      !Array.isArray(GAME.state.cross.member382));
  } catch (e) { return false; }
}
function _mem382Blank(today) {
  return { v: 1, seq: 0, engagedDay: today, lastDay: 0, count: 0,
    entries: [] };
}
/* 下一张单号的序号：至多九位，旧记录序号顶到上限时挑
 * 一个眼下没占用的小序号，单号样子始终认得出。 */
function _mem382NextSeq(st0) {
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
 * 上，摘要是干预出口写下的那句，还认得出哪一件；清洗
 * 留记录时这类先留。流水整本扫。 */
function _mem382JournalVerified() {
  var hits = [];
  var st = _mem382State();
  var journal = st && st.money ? st.money.journal : null;
  if (!Array.isArray(journal)) return hits;
  journal.forEach(function (e) {
    if (!e || typeof e !== 'object') return;
    var memo = String(e.memo || '');
    var kind = memo.indexOf('给久没来的老客备回店小礼 ') === 0 ? 'gift'
      : memo.indexOf('给常客稳住出品与回访 ') === 0 ? 'care' : '';
    if (!kind) return;
    var m = /MB-(\d{8})-(\d{3,9})(?!\d)/.exec(memo);
    if (!m) return;
    var biz = (e.bizRef && typeof e.bizRef === 'object' &&
      !Array.isArray(e.bizRef)) ? e.bizRef : null;
    if (!biz || biz.type !== 'member382' || biz.id == null) return;
    hits.push({
      docNo: m[0], kind: kind,
      day: Math.floor(_mem382Num(e.day, 0, 100000, 0)),
      amountYuan: Math.round(-_mem382Num(e.amountC, -10000000000000, 0, 0) / 100),
      bizId: String(biz.id),
    });
  });
  return hits;
}
/* 流水覆盖得到这天没有：总账在场且这天没被滚动淘汰，
 * 真办过的必在流水里留凭证；对不上凭证的记录是假的，
 * 不留、不设冷却。总账不在场或这天已被淘汰，验不了，
 * 不拿它卡记录。 */
function _mem382JournalCovered(day) {
  var st = _mem382State();
  var money = st && _mem382IsObj(st.money) ? st.money : null;
  if (!money || !Array.isArray(money.journal)) return false;
  try {
    if (typeof LEDGER === 'undefined' || !LEDGER ||
        typeof LEDGER.post !== 'function') return false;
  } catch (e) { return false; }
  var dropped = +money.journalDroppedDay;
  return !(isFinite(dropped) && dropped >= day);
}
/* 坏档清洗：只认白名单字段。合格记录先全筛出来再排新
 * 旧截断，前面堆多少垃圾也挤不掉真记录；重复单号在流
 * 水验真排序之后才去重，同单号优先留流水对得上的那
 * 笔。挨得比三十天还近的后到记录不留；上回日子与次数
 * 由留下的记录现算，单独塞的假日子不算数。只清洗已有
 * 状态，不给旧档添格。 */
function _mem382Clean(st) {
  if (!st || typeof st !== 'object' || Array.isArray(st)) return null;
  var today = _mem382Day();
  var P = _mem382Params;
  var hits = _mem382JournalVerified();
  var entries = [];
  (Array.isArray(st.entries) ? st.entries : [])
    .forEach(function (o) {
      if (!o || typeof o !== 'object' || Array.isArray(o)) return;
      var kind = _mem382KindId(o.kind);
      if (!kind) return;
      var people = Math.round(_mem382Num(o.people, 0, 1000000, 0));
      var pool = Math.round(_mem382Num(o.poolBefore, 0, 50000000, 0));
      if (people !== Math.min(P.batch, pool) || people < P.minPool) return;
      var total = Math.round(_mem382Num(o.totalBefore, 0, 50000000, 0));
      var active = Math.round(_mem382Num(o.activeBefore, 0, 50000000, 0));
      var sleep = Math.round(_mem382Num(o.sleepBefore, 0, 50000000, 0));
      var lost = Math.round(_mem382Num(o.lostBefore, 0, 50000000, 0));
      if (!(total > 0) || active + sleep + lost > total) return;
      if (pool !== (kind === 'gift' ? sleep : active)) return;
      var repurchase = _mem382Num(o.repurchaseBefore, -1, 100, -1);
      if (!(repurchase >= 0)) return;
      var dailyRev = Math.round(_mem382Num(o.dailyRevBefore, 0, 100000000, 0));
      var orders = Math.round(_mem382Num(o.ordersBefore, 0, 1000000, 0));
      if (!(dailyRev > 0) || !(orders > 0)) return;
      if (Math.round(_mem382Num(o.ticketBefore, 0, 1000000, 0)) !==
          Math.round(dailyRev / orders)) return;
      var concession = Math.round(
        _mem382Num(o.concessionMonthBefore, 0, 10000000000, 0));
      var cost = _mem382Cost(kind, people);
      if (Math.round(_mem382Num(o.baseYuan, 0, 1e12, 0)) !== cost.baseYuan ||
          Math.round(_mem382Num(o.subYuan, 0, 1e12, 0)) !== cost.subYuan ||
          Math.round(_mem382Num(o.totalYuan, 0, 1e12, 0)) !== cost.totalYuan) return;
      var grossPct = null;
      if (o.grossPctBefore != null) {
        var gn = _mem382Num(o.grossPctBefore, -1000, 100, -1000);
        if (!(gn > -1000)) return;
        grossPct = _mem382Round1(gn);
      }
      var profit = null;
      if (o.profitBefore != null) {
        var pn = _mem382Num(o.profitBefore, -100000001, 100000000, -100000001);
        if (!(pn > -100000001)) return;
        profit = Math.round(pn);
      }
      var day = Math.round(_mem382Num(o.day, 0, 100000, 0));
      if (!(day >= 1) || day > today) return;
      var docNo = String(o.docNo || '');
      var m = /^MB-(\d{8})-(\d{3,9})$/.exec(docNo);
      if (!m || m[1] !== _mem382Ymd(day)) return;
      entries.push({
        id: 'member382-' + (+m[2]), docNo: docNo, kind: kind,
        kindName: _mem382KindNames[kind],
        people: people, poolBefore: pool,
        totalBefore: total, activeBefore: active,
        sleepBefore: sleep, lostBefore: lost,
        repurchaseBefore: _mem382Round1(repurchase),
        ticketBefore: Math.round(dailyRev / orders),
        ordersBefore: orders, dailyRevBefore: dailyRev,
        concessionMonthBefore: concession,
        grossPctBefore: grossPct, profitBefore: profit,
        baseYuan: cost.baseYuan, subYuan: cost.subYuan,
        totalYuan: cost.totalYuan,
        day: day, basis: String(o.basis || '').slice(0, 240),
        seqNo: +m[2], verified: false,
      });
    });
  /* 公司流水一笔只认一笔记录：认领绑流水上的 bizRef
   * （种类对上）加单号、日子、金额与摘要里的种类，假
   * 记录换个种类抢不到真记录那笔流水；认领次序按记录
   * 内容定死，不靠存档里摆的先后。 */
  entries.slice().sort(function (a, b) {
    if (a.seqNo !== b.seqNo) return a.seqNo - b.seqNo;
    var ja = JSON.stringify(a), jb = JSON.stringify(b);
    return ja < jb ? -1 : ja > jb ? 1 : 0;
  }).forEach(function (e) {
    for (var i = 0; i < hits.length; i++) {
      if (hits[i].docNo === e.docNo && hits[i].day === e.day &&
          hits[i].amountYuan === e.totalYuan &&
          hits[i].bizId === e.kind && hits[i].kind === e.kind) {
        hits.splice(i, 1);
        e.verified = true;
        break;
      }
    }
  });
  /* 流水覆盖得到却对不上凭证的假记录整笔不留，不设冷
   * 却堵真干预；流水验不了的旧记录照留。 */
  entries = entries.filter(function (e) {
    return e.verified || !_mem382JournalCovered(e.day);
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
  /* 截断先保最近一笔且这部分不受上限截：记录再多也挤
   * 不掉上回办理的日子、让冷却提前失效；其余记录再照
   * 上限补，挨得比三十天还近的不留。 */
  var latest = null;
  entries.forEach(function (e) {
    if (!latest || e.day > latest.day ||
        (e.day === latest.day && e.seqNo > latest.seqNo)) latest = e;
  });
  var kept = latest ? [latest] : [];
  entries.forEach(function (e) {
    if (kept.length >= P.entryCap || kept.indexOf(e) >= 0) return;
    var clash = kept.some(function (k) {
      return Math.abs(k.day - e.day) < P.coolDays;
    });
    if (!clash) kept.push(e);
  });
  entries = kept;
  entries.sort(function (a, b) {
    if (b.day !== a.day) return b.day - a.day;
    return b.seqNo - a.seqNo;
  });
  var seq = 0, lastDay = 0;
  entries.forEach(function (e) {
    seq = Math.max(seq, e.seqNo);
    if (e.day > lastDay) lastDay = e.day;
  });
  return {
    v: 1, seq: seq,
    engagedDay: Math.min(today,
      Math.round(_mem382Num(st.engagedDay, 0, 100000, 0))),
    lastDay: lastDay, count: entries.length, entries: entries,
  };
}
function _mem382Peek() {
  if (!_mem382HasState()) return null;
  try {
    var clean = _mem382Clean(GAME.state.cross.member382);
    if (clean) GAME.state.cross.member382 = clean;
    return clean;
  } catch (e) { return null; }
}
function _mem382Ensure() {
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return null;
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object' ||
      Array.isArray(GAME.state.cross)) {
    GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  if (!_mem382HasState()) GAME.state.cross.member382 = _mem382Blank(_mem382Day());
  return _mem382Peek();
}
/* 读档后以存档为准：传存档里的 member382，旧档传
 * undefined 删掉残留，不串档。 */
function member382Restore(saved) {
  if (arguments.length === 0) return _mem382Peek();
  _mem382Msg = ''; _mem382Confirm = '';
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return null;
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object' ||
      Array.isArray(GAME.state.cross)) {
    GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  if (saved && typeof saved === 'object' && !Array.isArray(saved)) {
    GAME.state.cross.member382 =
      _mem382Clean(JSON.parse(JSON.stringify(saved)));
  } else {
    delete GAME.state.cross.member382;
  }
  return _mem382Peek();
}

/* ---------- 读现账（只读，不落键、不替别家的账落键） ---------- */
/* 会员账原样窥视：在册、等级、沉睡、让利、储值、积
 * 分。账不在场返回暂缺，绝不调会补种子的入口。 */
function _mem382Book() {
  var st = _mem382State();
  var m = st && _mem382IsObj(st.member) ? st.member : null;
  var book = {
    known: !!m, total: null, tierTotal: null,
    sleep: null, lost: null, active: null,
    concessionMonth: null, concessionTotal: null,
    storedBalance: null, pointsOutstanding: null,
    missing: [],
  };
  if (!m) {
    book.missing = ['会员总数', '还常来与久没来的人', '本月让利',
      '储值余额', '积分'];
    return book;
  }
  book.total = _mem382ReadNum(m.total, 50000000);
  if (book.total != null) book.total = Math.round(book.total);
  var byTier = _mem382IsObj(m.byTier) ? m.byTier : null;
  if (byTier) {
    var sum = 0, known = 0;
    ['normal', 'silver', 'gold', 'black'].forEach(function (t) {
      var n = _mem382ReadNum(byTier[t], 50000000);
      if (n != null) { sum += Math.round(n); known++; }
    });
    if (known === 4) book.tierTotal = sum;
  }
  if (Array.isArray(m.sleep)) {
    var sleepSum = 0, lostSum = 0;
    m.sleep.slice(0, 1000).forEach(function (b) {
      if (!_mem382IsObj(b)) return;
      var count = _mem382ReadNum(b.count, 50000000);
      var lost = _mem382ReadNum(b.lost, 50000000);
      if (count != null) sleepSum += Math.round(count);
      if (lost != null) lostSum += Math.round(lost);
    });
    book.sleep = Math.min(sleepSum, 50000000);
    book.lost = Math.min(lostSum, 50000000);
  }
  if (book.tierTotal != null && book.sleep != null) {
    book.active = Math.max(0,
      book.tierTotal - book.sleep - (book.lost || 0));
  }
  if (_mem382IsObj(m.concession)) {
    book.concessionMonth = _mem382ReadNum(m.concession.monthYuan, 10000000000);
    book.concessionTotal = _mem382ReadNum(m.concession.totalYuan, 10000000000);
    if (book.concessionMonth != null) {
      book.concessionMonth = Math.round(book.concessionMonth);
    }
    if (book.concessionTotal != null) {
      book.concessionTotal = Math.round(book.concessionTotal);
    }
  }
  if (_mem382IsObj(m.stored)) {
    book.storedBalance = _mem382ReadNum(m.stored.balance, 100000000000);
    if (book.storedBalance != null) {
      book.storedBalance = Math.round(book.storedBalance);
    }
  }
  if (_mem382IsObj(m.points)) {
    var issued = _mem382ReadNum(m.points.issued);
    var redeemed = _mem382ReadNum(m.points.redeemed);
    var expired = _mem382ReadNum(m.points.expired);
    if (issued != null && redeemed != null && expired != null) {
      book.pointsOutstanding = Math.max(0,
        Math.round(issued - redeemed - expired));
    }
  }
  if (book.total == null) book.missing.push('会员总数');
  if (book.active == null) book.missing.push('还常来与久没来的人');
  if (book.concessionMonth == null) book.missing.push('本月让利');
  if (book.storedBalance == null) book.missing.push('储值余额');
  if (book.pointsOutstanding == null) book.missing.push('积分');
  return book;
}
/* 复购率读配送账现成的数：账不在场明说暂缺，不拿寻常
 * 数冒充眼下的复购。 */
function _mem382Repurchase() {
  var st = _mem382State();
  var d = st && _mem382IsObj(st.delivery) ? st.delivery : null;
  var stats = d && _mem382IsObj(d.stats) ? d.stats : null;
  if (!stats || typeof stats.repurchase !== 'number' ||
      !isFinite(stats.repurchase)) return null;
  return _mem382Round1(Math.max(0, Math.min(100, stats.repurchase)));
}
/* 门店一天的生意逐店成对读：昨日营收与单量齐全用昨
 * 日，今日营收与结账客人齐全用今日；不跨日拼凑，拼出
 * 来的客单价是假的。只加营业店里成对的那几家。 */
function _mem382Stores() {
  var st = _mem382State();
  var list = st && _mem382IsObj(st.stores) && Array.isArray(st.stores.list)
    ? st.stores.list : [];
  var open = 0, paired = 0, dailyRev = 0, orders = 0, mgrs = [];
  list.slice(0, 1000).forEach(function (s) {
    if (!_mem382IsObj(s)) return;
    if (s.status && s.status !== '营业中') return;
    open++;
    var mgr = String(s.mgr || '').trim().slice(0, 24);
    if (mgr && mgrs.indexOf(mgr) < 0 && mgrs.length < 3) mgrs.push(mgr);
    var ld = _mem382IsObj(s.lastDay) ? s.lastDay : {};
    var lastRev = _mem382ReadNum(ld.revenue, 100000000);
    var lastOrders = _mem382ReadNum(ld.orders, 1000000);
    var todayRev = _mem382ReadNum(s.revenue, 100000000);
    var todayCust = _mem382ReadNum(s.todayCust, 1000000);
    if (lastRev > 0 && lastOrders > 0) {
      paired++; dailyRev += Math.round(lastRev);
      orders += Math.round(lastOrders);
    } else if (todayRev > 0 && todayCust > 0) {
      paired++; dailyRev += Math.round(todayRev);
      orders += Math.round(todayCust);
    }
  });
  return {
    openCount: open, pairedCount: paired, mgrs: mgrs,
    dailyRev: paired > 0 ? dailyRev : null,
    orders: paired > 0 ? orders : null,
    ticket: paired > 0 && orders > 0 ? Math.round(dailyRev / orders) : null,
  };
}
/* 本月毛利与利润：守卫读成本那张卡的公司口径，只认与
 * 当月净利润逐分对平的那一份，毛利是营收减食材钱。 */
function _mem382Profit() {
  try {
    if (typeof cost354CompanyView !== 'function') return null;
    var pv = cost354CompanyView();
    if (!pv || !pv.known || pv.revC == null || pv.profitC == null) {
      return null;
    }
    var foodRow = null;
    if (pv.variable && Array.isArray(pv.variable.rows)) {
      pv.variable.rows.forEach(function (r) {
        if (r && r.acct === 'food') foodRow = r;
      });
    }
    var revYuan = Math.round(pv.revC / 100);
    var foodYuan = foodRow && foodRow.amtC != null
      ? Math.round(foodRow.amtC / 100) : null;
    return {
      ymTxt: String(pv.ymTxt || ''),
      revYuan: revYuan, foodYuan: foodYuan,
      grossYuan: foodYuan == null ? null : revYuan - foodYuan,
      grossPct: foodYuan == null || !(revYuan > 0) ? null
        : _mem382Round1((revYuan - foodYuan) / revYuan * 100),
      foodPct: foodYuan == null || !(revYuan > 0) ? null
        : _mem382Round1(foodYuan / revYuan * 100),
      profitYuan: Math.round(pv.profitC / 100),
      profitPct: pv.profitPct == null ? null : pv.profitPct,
    };
  } catch (e) { return null; }
}

/* 干预一回的账：照这一批人算办事花费，能不能办、为什
 * 么不能，都在这里说清。 */
function _mem382Step(kind, book, repurchase, stores, today, cash, lastDay) {
  var P = _mem382Params;
  var pool = kind === 'gift' ? book.sleep : book.active;
  var people = pool != null ? Math.min(P.batch, pool) : 0;
  var cost = _mem382Cost(kind, people);
  var why = '';
  if (!book.known || book.total == null || book.active == null) {
    why = '会员账暂缺，先等老客的账记进来，不凭空花钱';
  } else if (repurchase == null) {
    why = '复购率暂缺，先等账记进来再办';
  } else if (stores.ticket == null) {
    why = '日营收与单量暂缺，客单价算不出来，先等账记进来再办';
  } else if (book.concessionMonth == null) {
    why = '本月让利暂缺，先等账记进来再办';
  } else if (pool == null || pool < P.minPool) {
    why = (kind === 'gift' ? '久没来的老客' : '还常来的常客') +
      '眼下只有 ' + _mem382People(pool || 0) +
      '，太少了，不值得专门办一回';
  } else if (lastDay && lastDay + P.coolDays > today) {
    why = '上回' + _mem382Date(lastDay) + '刚办过，' +
      _mem382Date(lastDay + P.coolDays) + '之后再办下一回';
  } else if (cash == null) why = '公司现金的账还没对上，先不办';
  else if (cash < cost.totalYuan) {
    why = '这一回要花 ' + _mem382Money(cost.totalYuan) +
      '，公司现金只有 ' + _mem382Money(cash) + '，还差 ' +
      _mem382Money(cost.totalYuan - cash);
  }
  return {
    kind: kind, kindName: _mem382KindNames[kind],
    pool: pool, people: people,
    baseYuan: cost.baseYuan, subYuan: cost.subYuan,
    totalYuan: cost.totalYuan,
    can: !why, why: why || '现在就可以办',
  };
}
/* 链条逐环摆：每一环读数与一句话，读不到明说暂缺；
 * 每多回来一百单的算术、机会成本与三方关系各占一环。 */
function _mem382Chain(book, repurchase, stores, profit, arith,
    steps, cash, mktName) {
  var chain = [];
  /* 一、复购与老客还剩多少 */
  var firstText;
  if (!book.known) {
    firstText = '会员账暂缺，在册老客多少、还常来的多少先看不了，不编人数。';
  } else {
    firstText = '在册会员 ' +
      (book.total == null ? '暂缺' : _mem382People(book.total)) +
      (book.active != null
        ? '，还常来的约 ' + _mem382People(book.active) +
          '、久没来的约 ' + _mem382People(book.sleep || 0) +
          ((book.lost || 0) > 0
            ? '、太久没来怕是要走的约 ' + _mem382People(book.lost) : '')
        : '，还常来与久没来的人暂缺') +
      '。复购率' +
      (repurchase == null ? '暂缺，老客回来得勤不勤先看不了'
        : '眼下约 ' + repurchase + '%，' +
          (repurchase >= 45 ? '老客回来得勤，守住出品与分量就是守住生意'
            : repurchase >= 35 ? '老客回来得不算勤，久没来的那批值得招呼一回'
            : '老客回来得稀，久没来的再不招呼就真走了')) + '。';
  }
  chain.push({ key: 'repeat', label: '一、复购与老客还剩多少',
    known: book.known && repurchase != null,
    value: repurchase == null ? '暂缺' : '复购率约 ' + repurchase + '%',
    text: firstText });
  /* 二、客单与单量 */
  chain.push({ key: 'ticket', label: '二、一天多少单、客单价多少',
    known: stores.ticket != null,
    value: stores.ticket == null ? '暂缺'
      : '客单约 ' + _mem382Money(stores.ticket),
    text: stores.ticket == null
      ? '日营收与单量暂缺，客单价先算不了，不跨日拼凑、不编数。'
      : '营业店 ' + stores.openCount + ' 家里账成对的 ' +
        stores.pairedCount + ' 家加起来，一天营收约 ' +
        _mem382Money(stores.dailyRev) + '、约 ' +
        stores.orders.toLocaleString('zh-CN') + ' 单，客单价约 ' +
        _mem382Money(stores.ticket) +
        '。老客回来先动的是单量，客单价跟着菜品与分量走，' +
        '两样乘起来才是营收。' });
  /* 三、让利吃掉多少 */
  var concessionText;
  if (book.concessionMonth == null) {
    concessionText = '本月让利暂缺，老客回来先让出去多少先算不了，不编让利。';
  } else {
    concessionText = '本月给会员让利约 ' +
      _mem382Money(book.concessionMonth) +
      (arith && arith.concessionPct != null
        ? '，约占本月营收的 ' + arith.concessionPct + '%'
        : '，本月营收暂缺，占几成先算不了') +
      (book.concessionTotal != null
        ? '；开业到眼下一共让了约 ' + _mem382Money(book.concessionTotal)
        : '') +
      '。让利是老客回来的价钱：让得太狠，单量回来了、毛利先薄了；' +
      '一点不让，价格敏感的老客先去别家。';
  }
  chain.push({ key: 'concession', label: '三、让利先吃掉多少',
    known: book.concessionMonth != null,
    value: book.concessionMonth == null ? '暂缺'
      : '本月让利 ' + _mem382Money(book.concessionMonth),
    text: concessionText });
  /* 四、每多回来一百单的算术 */
  chain.push({ key: 'arith', label: '四、每多回来一百单剩多少',
    known: !!arith,
    value: arith
      ? '一百单剩约 ' + _mem382Money(arith.keep100Yuan) : '暂缺',
    text: !arith
      ? '客单价或本月营收食材暂缺，多回来一百单剩多少先算不了，不编数。'
      : '照眼下客单价约 ' + _mem382Money(stores.ticket) +
        ' 算，每多回来一百单，营收多约 ' +
        _mem382Money(arith.rev100Yuan) + '；照本月让利占营收 ' +
        arith.concessionPct + '% 算，让利吃掉约 ' +
        _mem382Money(arith.concession100Yuan) + '，照食材占营收 ' +
        arith.foodPct + '% 算，食材钱吃掉约 ' +
        _mem382Money(arith.food100Yuan) + '，还剩约 ' +
        _mem382Money(arith.keep100Yuan) +
        ' 落进毛利。这几笔全是现账数字的加减乘除：老客真会多回来多少单，' +
        '这里不编数、不打包票，一个月后回看复购率与单量变没变。' });
  /* 五、毛利与集团现金 */
  var moneyText;
  if (!profit && cash == null) {
    moneyText = '本月毛利拆解与公司现金都暂缺，老客回来传到账上多少先算不了，不编数。';
  } else {
    moneyText = (profit
      ? profit.ymTxt + '公司营收 ' + _mem382Money(profit.revYuan) +
        (profit.foodYuan != null
          ? '，食材钱 ' + _mem382Money(profit.foodYuan) +
            '，毛利 ' + _mem382Money(profit.grossYuan) +
            (profit.grossPct != null
              ? '（每卖一百块钱，扣掉食材钱剩约 ' + profit.grossPct + ' 元）'
              : '')
          : '，食材钱暂缺，毛利先算不了') +
        '，经营利润 ' + _mem382Money(profit.profitYuan) +
        (profit.profitPct != null
          ? '（利润率 ' + profit.profitPct + '%）' : '') + '。'
      : '本月毛利与利润拆解暂缺，公司的账还没对平，不编拆分。') +
      '公司现金眼下 ' +
      (cash == null ? '暂缺' : _mem382Money(cash)) +
      (book.storedBalance != null
        ? '；会员储值还欠着约 ' + _mem382Money(book.storedBalance) +
          '，这笔钱早收进来了、老客回来花掉时不再进现金，别把储值当新营收'
        : '') +
      (book.pointsOutstanding != null
        ? '；还没用掉的积分约 ' +
          book.pointsOutstanding.toLocaleString('zh-CN') +
          ' 分，也是欠老客的一笔心意账'
        : '') + '。';
  }
  chain.push({ key: 'money', label: '五、毛利与集团现金',
    known: !!profit || cash != null,
    value: profit && profit.grossYuan != null
      ? '本月毛利 ' + _mem382Money(profit.grossYuan) : '暂缺',
    text: moneyText });
  /* 六、机会成本：备小礼占现金 vs 稳常客 */
  var gift = steps ? steps.gift : null;
  var care = steps ? steps.care : null;
  var breakEven = function (step) {
    if (!arith || !(arith.keepPerOrderYuan > 0) || !step) return null;
    return Math.ceil(step.totalYuan / arith.keepPerOrderYuan);
  };
  var giftBE = breakEven(gift), careBE = breakEven(care);
  chain.push({ key: 'opportunity', label: '六、备小礼还是稳常客',
    known: !!(gift && care && arith),
    value: giftBE != null
      ? '备小礼约 ' + giftBE + ' 单回本' : '暂缺',
    text: (!gift || !care || !arith)
      ? '客单或让利食材占比暂缺，两件哪头划算先算不了；现金先留在公司账上，等账记进来再比。'
      : '给久没来的老客备回店小礼眼下要花 ' +
        _mem382Money(gift.totalYuan) + '，照每单剩约 ' +
        _mem382Money(Math.round(arith.keepPerOrderYuan)) +
        ' 算，约多回来 ' + giftBE + ' 单才回本，换的是把久没来的人请回来一趟；' +
        '给常客稳住出品与回访花 ' + _mem382Money(care.totalYuan) +
        '，便宜些，约多回来 ' + careBE + ' 单回本，先把还常来的人的心稳住。' +
        '什么都不办，久没来的继续往太久没来那批滑，常客的心慢慢凉，' +
        '复购率就停在眼下这一档。哪头划算，看久没来的人多不多、' +
        '复购率掉得快不快、现金眼下紧不紧。' });
  /* 七、三方关系 */
  var mktTxt = mktName
    ? '品牌营销（品牌营销中心' + mktName + '牵头）' : '品牌营销';
  var mgrTxt = stores.mgrs.length
    ? '店长' + stores.mgrs.join('、') + '他们' : '各店店长';
  chain.push({ key: 'people', label: '七、谁和谁连着', known: true,
    value: mktTxt,
    text: mktTxt + '管老客招呼与回店心意，哪一批人先请、备什么礼由他们排；' +
      mgrTxt + '守着出品、分量与店员话术，老客回来吃得顺不顺心先看他们；' +
      '老客认的是味道与实在，让利与小礼是心意、出品稳住才是根本。' +
      '复购先动的是单量，跟着动的是营收与让利，再往后才是毛利与集团现金，' +
      '拖着不招呼也不稳住，久没来的就真走了。' });
  return chain;
}
/* ---------- 一个月回看：办时各环读数对眼下同一串 ---------- */
function _mem382EntryView(e, now, today) {
  var dueDay = e.day + _mem382Params.windowDays;
  var cmp = function (label, before, cur) {
    if (before == null && cur == null) return '';
    return label + '办时' + (before == null ? '暂缺' : before) +
      '、眼下' + (cur == null ? '暂缺' : cur);
  };
  var parts = [
    cmp('复购率', e.repurchaseBefore + '%',
      now.repurchase == null ? null : now.repurchase + '%'),
    cmp('还常来的老客', _mem382People(e.activeBefore),
      now.book.active == null ? null : _mem382People(now.book.active)),
    cmp('久没来的老客', _mem382People(e.sleepBefore),
      now.book.sleep == null ? null : _mem382People(now.book.sleep)),
    cmp('客单价', _mem382Money(e.ticketBefore),
      now.stores.ticket == null ? null : _mem382Money(now.stores.ticket)),
    cmp('一天单量', e.ordersBefore + ' 单',
      now.stores.orders == null ? null : now.stores.orders + ' 单'),
    cmp('本月让利', _mem382Money(e.concessionMonthBefore),
      now.book.concessionMonth == null
        ? null : _mem382Money(now.book.concessionMonth)),
    cmp('本月利润', e.profitBefore == null ? null : _mem382Money(e.profitBefore),
      now.profit ? _mem382Money(now.profit.profitYuan) : null),
  ].filter(Boolean);
  var text = _mem382Date(e.day) + e.kindName + '（招呼了约 ' +
    _mem382People(e.people) + '，单号 ' + e.docNo + '），花了' +
    _mem382Money(e.totalYuan) + '；' + parts.join('；') +
    (today >= dueDay
      ? '。已经满一个月，变化只对照，不都算到这一笔头上。'
      : '。还没满一个月，' + _mem382Date(dueDay) + '再回看，变化只对照。');
  return {
    docNo: e.docNo, kind: e.kind, kindName: e.kindName,
    people: e.people, poolBefore: e.poolBefore,
    repurchaseBefore: e.repurchaseBefore,
    repurchaseNow: now.repurchase,
    activeBefore: e.activeBefore, activeNow: now.book.active,
    sleepBefore: e.sleepBefore, sleepNow: now.book.sleep,
    ticketBefore: e.ticketBefore, ticketNow: now.stores.ticket,
    ordersBefore: e.ordersBefore, ordersNow: now.stores.orders,
    dailyRevBefore: e.dailyRevBefore, dailyRevNow: now.stores.dailyRev,
    concessionMonthBefore: e.concessionMonthBefore,
    concessionMonthNow: now.book.concessionMonth,
    grossPctBefore: e.grossPctBefore,
    grossPctNow: now.profit ? now.profit.grossPct : null,
    profitBefore: e.profitBefore,
    profitNow: now.profit ? now.profit.profitYuan : null,
    totalYuan: e.totalYuan, day: e.day, dateTxt: _mem382Date(e.day),
    dueTxt: _mem382Date(dueDay), due: today >= dueDay,
    text: text,
  };
}
function _mem382Review(st, now, today) {
  var P = _mem382Params;
  var history = st ? st.entries.map(function (e) {
    return _mem382EntryView(e, now, today);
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
      _mem382Money(recent.totalYuan) + '；再往前一个月办过' +
      earlier.count + '回，共花' + _mem382Money(earlier.totalYuan) +
      '。每回办时复购率、老客人数、客单价、单量、让利多少，' +
      '眼下各是多少，都在下面对照。'
    : '近一个月还没亲手给久没来的老客备回店小礼或给常客稳住出品与回访' +
      (earlier.count
        ? '；再往前一个月办过' + earlier.count + '回，共花' +
          _mem382Money(earlier.totalYuan) + '。'
        : '；哪一批老客该请回来、哪一批该稳住，就亲手办一回，一个月后回看。');
  return { recent: recent, earlier: earlier, text: text, history: history };
}

/* ---------- 只读现状 ---------- */
function member382View() {
  var today = _mem382Day();
  var cash = _mem382Cash();
  var st = _mem382Peek();
  var mktName = _mem382MktName();
  var book = _mem382Book();
  var repurchase = _mem382Repurchase();
  var stores = _mem382Stores();
  var profit = _mem382Profit();
  var lastDay = st ? st.lastDay : 0;
  /* 每多回来一百单的算术：让利率与食材占比都照本月现
   * 账除，缺一格就不算，不编占比。 */
  var arith = null;
  if (stores.ticket != null && profit && profit.revYuan > 0 &&
      profit.foodYuan != null && book.concessionMonth != null) {
    var concessionPct = _mem382Round1(
      book.concessionMonth / profit.revYuan * 100);
    var foodPct = profit.foodPct;
    var rev100 = stores.ticket * 100;
    var concession100 = Math.round(rev100 * concessionPct / 100);
    var food100 = Math.round(rev100 * foodPct / 100);
    arith = {
      concessionPct: concessionPct, foodPct: foodPct,
      rev100Yuan: rev100, concession100Yuan: concession100,
      food100Yuan: food100,
      keep100Yuan: rev100 - concession100 - food100,
      keepPerOrderYuan: (rev100 - concession100 - food100) / 100,
    };
  }
  var steps = {
    gift: _mem382Step('gift', book, repurchase, stores, today, cash, lastDay),
    care: _mem382Step('care', book, repurchase, stores, today, cash, lastDay),
  };
  var missing = [];
  if (cash == null) {
    missing.push('公司现金的账还没对上，干预要花多少、够不够付先看不了。');
  }
  var missParts = book.missing.slice();
  if (repurchase == null) missParts.push('复购率');
  if (stores.ticket == null) missParts.push('客单价与单量');
  if (!profit) missParts.push('本月毛利与利润拆解');
  if (missParts.length) {
    missing.push(missParts.join('、') +
      '暂缺，读到多少摆多少，不拿估算数充数。');
  }
  var now = { book: book, repurchase: repurchase, stores: stores,
    profit: profit };
  var review = _mem382Review(st, now, today);
  var text;
  if (!book.known) {
    text = '会员账还没对上，老客回来这串先看不了，不编复购率。' +
      (cash == null ? '' : '公司现金眼下 ' + _mem382Money(cash) + '。');
  } else {
    text = '在册会员 ' +
      (book.total == null ? '暂缺' : _mem382People(book.total)) +
      (book.active != null
        ? '，还常来的约 ' + _mem382People(book.active) +
          '、久没来的约 ' + _mem382People(book.sleep || 0)
        : '') +
      (repurchase == null ? '，复购率暂缺'
        : '，复购率约 ' + repurchase + '%') +
      (stores.ticket == null ? '，客单价暂缺'
        : '，客单价约 ' + _mem382Money(stores.ticket) +
          '、一天约 ' + stores.orders.toLocaleString('zh-CN') + ' 单') +
      (book.concessionMonth == null ? '，本月让利暂缺'
        : '，本月让利约 ' + _mem382Money(book.concessionMonth)) +
      '。' + (cash == null ? '' : '公司现金眼下 ' + _mem382Money(cash) + '。');
  }
  return {
    known: book.known, day: today, dateTxt: _mem382Date(today),
    cashYuan: cash, mktName: mktName,
    book: book, repurchase: repurchase, stores: stores,
    profit: profit, arith: arith, steps: steps,
    lastDay: lastDay,
    lastTxt: lastDay ? _mem382Date(lastDay) : '',
    nextTxt: lastDay && lastDay + _mem382Params.coolDays > today
      ? _mem382Date(lastDay + _mem382Params.coolDays) : '',
    chain: _mem382Chain(book, repurchase, stores, profit, arith,
      steps, cash, mktName),
    history: review.history, review: review,
    missing: missing, text: text,
  };
}

/* ---------- 大额核对（与其它部门同一道门） ---------- */
function _mem382Gate(fee, opts, what) {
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
      _mem382Money(fee) + '，没确认之前一分钱不动。',
  };
}
function _mem382GateRollback(opts) {
  try {
    if (typeof governanceMajorGateRollback === 'function') {
      governanceMajorGateRollback(opts);
    }
  } catch (e) {}
}
function _mem382GateCommit(opts) {
  try {
    if (typeof governanceMajorGateCommit === 'function') {
      governanceMajorGateCommit(opts);
    }
  } catch (e) {}
}
/* 公司现金一处出口：备小礼与稳常客的办事费只从这里
 * 走，misc 科目。付不出去整笔不动。 */
function _mem382PayCompany(total, why, kind) {
  try {
    return !!(typeof GAME !== 'undefined' && GAME.mut && GAME.mut.money &&
      typeof GAME.mut.money.spend === 'function' &&
      GAME.mut.money.spend(total, why,
        { acct: 'misc', bizRef: { type: 'member382', id: kind },
          memo: why }));
  } catch (e) { return false; }
}
/* 快照界与清洗同口径（v3.85 深查）：毛利率/利润越界
 * 记暂缺，不让整笔记录付了钱又被清洗丢掉。 */
function _mem382SnapGross(v) {
  return (typeof v === 'number' && isFinite(v) && v > -1000 && v <= 100)
    ? v : null;
}
function _mem382SnapProfit(v) {
  return (typeof v === 'number' && isFinite(v) &&
    v > -100000001 && v <= 100000000) ? Math.round(v) : null;
}
/* 付了钱记录却没留住时的退回出口（v3.85 深查）：照原
 * 金额退回公司现金、摘要写清退回与单号，不冒充干预
 * 凭证；退不回去就明说，不装没事。 */
function _mem382RefundCompany(total, docNo, bizId) {
  try {
    var why = '办事费退回（单号 ' + docNo + '）';
    return !!(typeof GAME !== 'undefined' && GAME.mut && GAME.mut.money &&
      typeof GAME.mut.money.earn === 'function' &&
      GAME.mut.money.earn(total, why,
        { acct: 'misc', bizRef: { type: 'member382', id: bizId },
          memo: why }));
  } catch (e) { return false; }
}
/* 付钱后验记录存活：照白名单再收一遍后这张单还在，
 * 才算真办成；不在就是快照越界被清洗丢掉，须退钱。 */
function _mem382RecordAlive(docNo) {
  var st = _mem382Peek();
  return !!(st && Array.isArray(st.entries) &&
    st.entries.some(function (e) { return e.docNo === docNo; }));
}

/* ---------- 亲手干预：备回店小礼 / 稳住出品与回访（两步确认） ---------- */
function member382Help(kindName, confirmed, opts) {
  opts = (opts && typeof opts === 'object' && !Array.isArray(opts)) ? opts : {};
  var kind = _mem382KindId(kindName);
  if (!kind) {
    return _mem382Reject('kind',
      '没认出办哪一件，先选给久没来的老客备回店小礼还是给常客稳住出品与回访再办，钱一分没动。');
  }
  var today = _mem382Day();
  var view = member382View();
  var step = view.steps[kind];
  if (!step.can) {
    return _mem382Reject('help',
      '这一回先办不了：' + step.why + '，钱一分没动。',
      { kind: kind, people: step.people, totalYuan: step.totalYuan });
  }
  if (confirmed !== true) {
    _mem382Confirm = kind;
    return _mem382Reject('confirm',
      '真要' + step.kindName + '吗？眼下复购率约 ' +
      view.repurchase + '%，还常来的老客约 ' +
      _mem382People(view.book.active) + '、久没来的约 ' +
      _mem382People(view.book.sleep || 0) + '，客单价约 ' +
      _mem382Money(view.stores.ticket) + '、一天约 ' +
      view.stores.orders.toLocaleString('zh-CN') +
      ' 单，本月让利约 ' + _mem382Money(view.book.concessionMonth) +
      '。' + (kind === 'gift'
        ? '请品牌营销牵头、店长挨个招呼久没来的老客，备一份回店小礼与心意，招呼约 '
        : '请店长带着店员回访常客、把分量与出品稳住、记住口味，招呼约 ') +
      _mem382People(step.people) + '，办事底钱 ' +
      _mem382Money(step.baseYuan) + '、招呼花费 ' +
      _mem382Money(step.subYuan) + '，一共 ' +
      _mem382Money(step.totalYuan) +
      '，钱从公司现金出。老客真会多回来多少不打包票，' +
      '回来的人照常走门店的账。这一笔只记你亲手办过这件事和当时复购客单让利，' +
      '不改会员账、不记营收，同一截客人不在两处算。' +
      '一个月后回看当时与眼下对照。想好了再确认，什么都还没变。',
      { needConfirm: true, kind: kind, people: step.people,
        pool: step.pool, repurchase: view.repurchase,
        ticket: view.stores.ticket, orders: view.stores.orders,
        totalYuan: step.totalYuan });
  }
  var gateOpts = {
    confirm: true, founderConfirmed: opts.founderConfirmed === true,
  };
  var gate = _mem382Gate(step.totalYuan, gateOpts, '这一回干预');
  if (gate) { _mem382Msg = gate.msg; return gate; }
  /* 确认了才落键；办不成把新格收走，整笔零副作用 */
  var hadKey = _mem382HasState();
  var st = _mem382Ensure();
  var undoKey = function () {
    if (!hadKey) {
      try { delete GAME.state.cross.member382; } catch (e) {}
    }
  };
  if (!st) {
    _mem382GateRollback(gateOpts);
    return _mem382Reject('state', '眼下记不下这一笔，过会儿再试，钱一分没动。');
  }
  /* 动手前再对一遍复购客单与这一批人，对不上整笔不动 */
  var fresh = member382View();
  var freshStep = fresh.steps[kind];
  if (!freshStep.can ||
      fresh.repurchase !== view.repurchase ||
      fresh.stores.ticket !== view.stores.ticket ||
      fresh.stores.orders !== view.stores.orders ||
      fresh.stores.dailyRev !== view.stores.dailyRev ||
      fresh.book.active !== view.book.active ||
      fresh.book.sleep !== view.book.sleep ||
      fresh.book.concessionMonth !== view.book.concessionMonth ||
      freshStep.people !== step.people ||
      freshStep.totalYuan !== step.totalYuan) {
    undoKey();
    _mem382GateRollback(gateOpts);
    return _mem382Reject('help',
      '眼下的账和刚才对不上，先不办，钱一分没动。', { kind: kind });
  }
  view = fresh;
  step = freshStep;
  st = _mem382Peek() || st;
  var seq = _mem382NextSeq(st);
  var docNo = 'MB-' + _mem382Ymd(today) + '-' + String(seq).padStart(3, '0');
  var basis = '复购率约 ' + view.repurchase + '%、还常来的老客约 ' +
    _mem382People(view.book.active) + '、久没来的约 ' +
    _mem382People(view.book.sleep || 0) + '、客单价约 ' +
    _mem382Money(view.stores.ticket) + '、一天约 ' +
    view.stores.orders.toLocaleString('zh-CN') +
    ' 单、本月让利约 ' + _mem382Money(view.book.concessionMonth) +
    '；亲手' + step.kindName + '，招呼约 ' +
    _mem382People(step.people) + '，底钱 ' +
    _mem382Money(step.baseYuan) + '、招呼花费 ' +
    _mem382Money(step.subYuan) +
    '，钱从公司现金出，不改会员账、不记营收，回来的人照常走门店的账。';
  var why = step.kindName + ' 老客复购（单号 ' + docNo + '）';
  if (!_mem382PayCompany(step.totalYuan, why, kind)) {
    undoKey();
    _mem382GateRollback(gateOpts);
    return _mem382Reject('settle',
      '这一回的钱没能付出去，干预没办成，钱一分没动，稍后再试。',
      { kind: kind });
  }
  st.seq = Math.max(Math.min(st.seq || 0, 999999999), seq);
  st.entries.unshift({
    id: 'member382-' + seq, docNo: docNo, kind: kind,
    kindName: step.kindName,
    people: step.people, poolBefore: step.pool,
    totalBefore: view.book.total, activeBefore: view.book.active,
    sleepBefore: view.book.sleep || 0, lostBefore: view.book.lost || 0,
    repurchaseBefore: view.repurchase,
    ticketBefore: view.stores.ticket, ordersBefore: view.stores.orders,
    dailyRevBefore: view.stores.dailyRev,
    concessionMonthBefore: view.book.concessionMonth,
    grossPctBefore: _mem382SnapGross(view.profit ? view.profit.grossPct : null),
    profitBefore: _mem382SnapProfit(view.profit ? view.profit.profitYuan : null),
    baseYuan: step.baseYuan, subYuan: step.subYuan,
    totalYuan: step.totalYuan,
    day: today, basis: basis, seqNo: seq, verified: true,
  });
  _mem382Peek(); /* 照白名单再收一遍，次数与日子现算 */
  if (!_mem382RecordAlive(docNo)) {
    var refunded = _mem382RefundCompany(step.totalYuan, docNo, kind);
    _mem382GateRollback(gateOpts);
    undoKey();
    _mem382Confirm = '';
    return _mem382Reject('settle',
      refunded
        ? '这一回的账没能记稳，办事费已退回公司现金，先不办，稍后再试。'
        : '这一回的账没能记稳，办事费退回也失败了，先别重复办，核对公司现金流水（单号 ' + docNo + '）再说。',
      { kind: kind });
  }
  _mem382GateCommit(gateOpts);
  _mem382Confirm = '';
  try {
    if (typeof feedAdd === 'function') {
      var mktName = _mem382MktName();
      feedAdd('品牌营销中心',
        mktName ? '品牌营销中心' + mktName : '品牌营销',
        '亲手' + step.kindName + '，招呼了约 ' +
        _mem382People(step.people) + '，花了 ' +
        _mem382Money(step.totalYuan) + '（单号 ' + docNo +
        '）；当时复购率约 ' + view.repurchase + '%、客单价约 ' +
        _mem382Money(view.stores.ticket) + '，一个月后回看对照。',
        '经营');
    }
  } catch (e) {}
  _mem382Msg = '✓ ' + _mem382Date(today) + '，' + step.kindName +
    '（招呼了约 ' + _mem382People(step.people) + '，单号 ' + docNo +
    '），花了 ' + _mem382Money(step.totalYuan) + '（底钱 ' +
    _mem382Money(step.baseYuan) + '、招呼花费 ' +
    _mem382Money(step.subYuan) + '）；当时复购率约 ' +
    view.repurchase + '%、客单价约 ' +
    _mem382Money(view.stores.ticket) + '，' +
    _mem382Date(today + _mem382Params.coolDays) +
    '回看当时与眼下对照。两件合算隔三十天再办下一回。';
  return {
    ok: true, docNo: docNo, kind: kind, kindName: step.kindName,
    people: step.people, poolBefore: step.pool,
    totalBefore: view.book.total, activeBefore: view.book.active,
    sleepBefore: view.book.sleep || 0, lostBefore: view.book.lost || 0,
    repurchaseBefore: view.repurchase,
    ticketBefore: view.stores.ticket, ordersBefore: view.stores.orders,
    dailyRevBefore: view.stores.dailyRev,
    concessionMonthBefore: view.book.concessionMonth,
    grossPctBefore: _mem382SnapGross(view.profit ? view.profit.grossPct : null),
    profitBefore: _mem382SnapProfit(view.profit ? view.profit.profitYuan : null),
    baseYuan: step.baseYuan, subYuan: step.subYuan,
    totalYuan: step.totalYuan,
    dateTxt: _mem382Date(today), basis: basis, msg: _mem382Msg,
  };
}
/* 统一动作入口：卡片按钮与别处调用都走这里 */
function member382Act(act, arg, confirmed) {
  var kind = _mem382KindId(act);
  if (kind) {
    return member382Help(kind, confirmed === true,
      { founderConfirmed: confirmed === true });
  }
  return { ok: false, reason: 'act', msg: '这件事先不做，老客这串慢慢看。' };
}

/* ---------- 卡片：老客回来怎么传到账上（只看不落键） ---------- */
function _mem382BtnStyle(disabled, active) {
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
function _mem382HeadStyle() {
  return 'margin-top:10px;font-weight:700;color:#E8C87E;overflow-wrap:anywhere';
}
function _mem382SubStyle() {
  return 'opacity:.82;font-size:12px;color:#D8E2DC;overflow-wrap:anywhere';
}
function _mem382RowHtml(label, amountTxt, note) {
  return '<div style="box-sizing:border-box;display:flex;flex-wrap:wrap;' +
    'justify-content:space-between;gap:4px 12px;min-width:0;' +
    'padding:4px 0;border-top:1px solid rgba(216,178,106,.28)">' +
    '<span style="flex:1 1 160px;min-width:0;overflow-wrap:anywhere">' +
    _mem382Esc(label) +
    (note ? ' <span style="' + _mem382SubStyle() + '">' +
      _mem382Esc(note) + '</span>' : '') +
    '</span><span style="flex:0 1 auto;min-width:0;text-align:right;' +
    'font-weight:700;overflow-wrap:anywhere;color:#E8C87E">' +
    _mem382Esc(amountTxt) + '</span></div>';
}
function member382CardHTML() {
  var view = member382View();
  var html = '<div class="member382-card" style="' +
    'box-sizing:border-box;min-width:0;overflow-wrap:anywhere;' +
    'background:linear-gradient(165deg,rgba(20,36,44,.92),' +
    'rgba(24,42,50,.88) 58%,rgba(18,32,40,.92));' +
    'backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);' +
    'border:1px solid rgba(216,178,106,.45);' +
    'border-left:4px solid #C99A3C;border-radius:16px;' +
    'padding:12px;color:#F3EAD8">';
  html += '<div style="' + _mem382SubStyle() + '">' +
    (view.mktName
      ? '品牌营销（品牌营销中心' + _mem382Esc(view.mktName) + '牵头）把'
      : '品牌营销把') +
    '老客回来这串摆开看：复购率多少、还常来与久没来的各多少、客单价多少、' +
    '本月让了多少利、多回来一百单毛利与集团现金动哪一截；' +
    '哪一批老客该请回来，就亲手备回店小礼、或给常客稳住出品与回访。' +
    '</div>';
  if (_mem382Msg) {
    html += '<div role="status" style="margin:6px 0;overflow-wrap:anywhere">' +
      _mem382Esc(_mem382Msg) + '</div>';
  }
  html += '<div style="margin:6px 0;overflow-wrap:anywhere">' +
    _mem382Esc(view.text) + '</div>';
  if (view.lastDay) {
    html += '<div style="' + _mem382SubStyle() + ';padding:2px 0">' +
      '上回' + _mem382Esc(view.lastTxt) + '办过' +
      (view.nextTxt ? '，' + _mem382Esc(view.nextTxt) + '之后再办下一回' : '') +
      '。</div>';
  }
  html += '<div style="' + _mem382HeadStyle() + '">☰ 老客回来这一串</div>';
  view.chain.forEach(function (s) {
    html += _mem382RowHtml(s.label, s.value, '');
    html += '<div style="' + _mem382SubStyle() + ';padding:2px 0">' +
      _mem382Esc(s.text) + '</div>';
  });
  view.missing.forEach(function (m) {
    html += '<div style="' + _mem382SubStyle() + ';padding:2px 0">' +
      _mem382Esc(m) + '</div>';
  });
  /* 亲手干预 */
  html += '<div style="' + _mem382HeadStyle() + '">¥ 亲手干预</div>';
  html += '<div style="margin:4px 0;overflow-wrap:anywhere">' +
    '钱从公司现金出；这一笔只记干预本身与当时复购客单让利，' +
    '不改会员账、不记营收，回来的人照常走门店的账，一个月后回看当时与眼下对照。' +
    '</div>';
  _mem382Kinds.forEach(function (kind) {
    var step = view.steps[kind];
    var confirming = _mem382Confirm === kind;
    html += '<div style="display:flex;flex-wrap:wrap;min-width:0">';
    if (confirming) {
      html += '<span style="flex:1 1 220px;min-width:0;margin:4px 0;' +
        'overflow-wrap:anywhere">真要' + step.kindName +
        '吗？招呼约 ' + _mem382People(step.people) + '，一共 ' +
        _mem382Money(step.totalYuan) + '，钱从公司现金出。</span>';
      html += '<button type="button" data-mem382-act="yes|' + kind +
        '" style="' + _mem382BtnStyle(false, true) + '">¥ 就这样办</button>';
      html += '<button type="button" data-mem382-act="no" style="' +
        _mem382BtnStyle(false, false) + '">✦ 再想想</button>';
    } else {
      html += '<button type="button" data-mem382-act="ask|' + kind + '"' +
        (step.can ? '' : ' disabled') + ' style="' +
        _mem382BtnStyle(!step.can, false) + '">¥ ' + step.kindName +
        ' · ' + _mem382Money(step.totalYuan) + '</button>';
    }
    html += '</div>';
    html += '<div style="' + _mem382SubStyle() + ';padding:2px 0">' +
      step.kindName + '，招呼约 ' + _mem382People(step.people) +
      '，底钱 ' + _mem382Money(step.baseYuan) + '、招呼花费 ' +
      _mem382Money(step.subYuan) + '；' +
      _mem382Esc(step.why) + '。</div>';
  });
  /* 一个月回看 */
  html += '<div style="' + _mem382HeadStyle() + '">☰ 一个月回看</div>';
  html += '<div style="margin:4px 0;overflow-wrap:anywhere">' +
    _mem382Esc(view.review.text) + '</div>';
  if (view.history.length > 6) {
    html += '<div style="' + _mem382SubStyle() + ';padding:2px 0">' +
      '流水一共 ' + view.history.length + ' 笔，先摆最近 6 笔，还有 ' +
      (view.history.length - 6) + ' 笔更早的没摆出来。</div>';
  }
  view.history.slice(0, 6).forEach(function (e) {
    html += '<div style="' + _mem382SubStyle() + ';padding:2px 0">' +
      _mem382Esc(e.text) + '</div>';
  });
  html += '</div>';
  return html;
}
function member382Bind(root, rerender) {
  if (!root || !root.querySelectorAll) return;
  var done = function (m) {
    _mem382Msg = m || '';
    if (typeof rerender === 'function') rerender();
    else if (root) { root.innerHTML = member382CardHTML(); member382Bind(root); }
  };
  root.querySelectorAll('[data-mem382-act]').forEach(function (b) {
    if (b._mem382Bound) return; /* 同一按钮绑两次会点一次办两遍 */
    b._mem382Bound = true;
    b.addEventListener('click', function () {
      var act = String(b.getAttribute('data-mem382-act') || '');
      var parts = act.split('|');
      var r = null;
      if (parts[0] === 'ask') {
        r = member382Help(parts[1]);
        if (!r || !r.needConfirm) _mem382Confirm = '';
      } else if (parts[0] === 'yes') {
        r = member382Help(parts[1], true, { founderConfirmed: true });
        _mem382Confirm = '';
      } else if (act === 'no') {
        _mem382Confirm = '';
        done('先不办，钱还留在公司现金里，老客照常来。');
        return;
      }
      done(r && r.msg);
    });
  });
}
/* 总部总览挂载：整张卡摆到眼前，办完事重画。 */
function member382Mount(el, rerender) {
  if (!el || typeof document === 'undefined' || !document.createElement) return false;
  var card = document.createElement('div');
  card.className = 'miniCard glass';
  card.style.marginBottom = '12px';
  card.innerHTML = '<h4>老客回来怎么传到账上</h4><div id="member382CardBox"></div>';
  el.appendChild(card);
  var box = card.querySelector ? card.querySelector('#member382CardBox') : null;
  if (!box) return false;
  var draw = function () {
    box.innerHTML = member382CardHTML();
    member382Bind(box, typeof rerender === 'function' ? rerender : draw);
  };
  draw();
  return true;
}
/* ================= 老客回来怎么传到账上结束 v3.82 ================= */
