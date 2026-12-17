/* ================= 哪样食材最容易断供（sandbox/supply374.js）v3.74 =================
 * 供应链第二步：采购经理把仓里每样食材摆成一张断供风险
 * 排行——哪样最先见底、哪样只靠一家供货、哪样在售菜用得
 * 最多，一眼看清；老板亲手提前备一批货进仓，钱真从公司
 * 现金出、仓里真多一批，往后能供几天当场变长。
 *   ① 排行只读现账：仓里现有量、日耗、能供几天读库存账
 *      每一行（全公司共用一仓），在售几道菜用它读菜单配
 *      方，供货几家、准时率、有没有备选读供应商名册，在
 *      途几单、应付多少读中央仓那本账（在途照到仓日子
 *      分：见底前到的救急、三十五天内到的合并算压仓），
 *      门店刚订过没有读
 *      门店采购单。先按能供几天排（越少越靠前），天数相
 *      近再看供货家数与准时率；每样为什么排在这里逐条写
 *      明。现有量或日耗读不到的明说暂缺、单列一处，不编
 *      天数、不混进排行冒充看清了。菜单、名册、中央仓哪
 *      本账不在场就明说哪样暂缺，排行照能读到的摆。
 *   ② 亲手动作一件：提前备一批货。选一味料、选备一周量
 *      还是两周量（照日耗算量，最少五十份量），先问一
 *      句、确认了才真备。向眼下供这味料那家按现款价订，
 *      货款、运费、冷链费拆开列，钱只从公司现金一处出
 *      （food 科目，与中央厨房采购同账），单号凭证留一
 *      笔；货当场进仓，仓里现有量与能供天数真变，菜品那
 *      边同步的那份一并改，同一批货只记一遍。不造任何好
 *      处：备了货只是仓里多一批、现金少一笔，来客与营收
 *      一分不受影响，往后照常消耗、照常损耗。
 *   ③ 防重复备货：同一味料隔七天再备下一回；门店三天内
 *      刚订过这味料、中央仓在途量已经够这一批、备完能供
 *      超过三十五天压仓容易坏，一律整笔不动并明说为什么，
 *      免得同一批货两边重复订。现金不够、没行情价、没认
 *      出供货家、日耗暂缺算不出量，同样整笔不动。大额另
 *      过既有重大事项核对，没确认之前一分钱不动。
 *   ④ 回看对照只读现账：近一个月与再往前一个月提前备过
 *      几回、共花多少；每回备时能供几天、备完能供几天、
 *      眼下能供几天，摆在一起对照。不另记一份账。
 * 状态挂 GAME.state.cross.supply374（随全量克隆进存档，
 * 格式仍为 1），懒种子：只看卡、看排行、选料都不落键，
 * 第一次真确认备货才落键；旧档没有这一格照常打开，开局
 * 零变化。读档清洗只认白名单字段：记录须种类对、量与天
 * 数档位对、货款运费冷链照规矩重算对平、备后仓量正好是
 * 备前加这一批、单号样子对且单号里的日子与记录日子对得
 * 上、日子不在往后，重复单号只留一笔；库存账摆在桌上却
 * 认不出这味料、公司流水里又对不上凭证的记录不留；同一
 * 味料挨得比七天还近的后到记录不留；先按日子新旧排好再
 * 留最近六十笔，公司流水里对得上凭证的先留，假记录挤不
 * 掉真记录；每味料上回备货日子与次数一律由留下的记录现
 * 算，单独塞进来的假日子不算数、堵不了真备货。文案只写
 * 游戏世界里的事，日期一律年月日，按钮不小于 44px、带字
 * 带形，深玻璃面板浮在城市之上；行与按钮都能折行、不写
 * 死不换行，窄处也不重叠不裁切。
 * 集成（集成组）：
 *   - 拼版清单加本文件一块，并同步 twin 仓库 sandbox/
 *     镜像再拼版；排在 wealth372.js 之后、patrol-ops.js
 *     之前（库存、菜单、名册、中央仓、门店采购单都守卫
 *     读取，未拼入也不报错：读不到明说暂缺，备货会被婉
 *     拒、零副作用）。区块头尾标记见文件首尾两行；加块
 *     时同步把前一区块 wealth372 的 end 改成本文件区块
 *     头，本文件区块 end 写 patrol-ops 的区块头；
 *   - 挂载：总部总览 hq.js 里 wealth372Box 之后加独立容
 *     器 supply374Box，再 supply374Mount(容器) 一行（第二
 *     个参数可给整页重画回调，不给则卡内自重画）；或
 *     supply374CardHTML() 摆卡 + supply374Bind(root,
 *     rerender) 绑按钮；
 *   - 读档后调 supply374Restore(存档里的
 *     cross.supply374，旧档传 undefined 清残留），与
 *     wealth372Restore 同处调用；只读看现状调
 *     supply374View()（可传食材名选一味）。动作入口：
 *     supply374StockUp(食材名, 7 或 14) 先问一句、
 *     supply374StockUp(食材名, 7 或 14, true) 确认真备，
 *     或统一走 supply374Act('stockup', { inv: 食材名,
 *     days: 7 }, confirmed)。
 * 函数名查重：supply374 / _sup374 前缀在 sandbox 内无重
 * 名（2026-12-17 grep 核过，node_modules 除外）。 */
var _sup374Params = {
  stockDays: [7, 14],     /* 提前备一周量还是两周量 */
  coolDays: 7,            /* 同一味料隔这么久再备下一回 */
  storeOrderCoolDays: 3,  /* 门店刚订过这味料，隔这么久再备 */
  windowDays: 30,         /* 回看对照：近一个月对再往前一个月 */
  entryCap: 60,           /* 备货记录留最近这么多笔 */
  topRows: 12,            /* 排行摆前这么多味 */
  minQty: 50,             /* 一批最少备这么多份量 */
  maxQty: 20000,          /* 一批最多备这么多份量 */
  maxCoverAfter: 35,      /* 备完能供超过这么多天就压仓了 */
  baseTermsDays: 38,      /* 平日账期折算的锚（与中央厨房同规矩） */
  termsPricePerDay: 0.0008,
  freightBaseYuan: 120,   /* 一趟送货起步价（与门店采购单同规矩） */
  freightPerUnit: 0.08,   /* 每份量运费 */
  coldPerUnit: 0.12,      /* 冷链每份量加收 */
  coldMinYuan: 60,        /* 冷链一趟最少收这么多 */
};
var _sup374ColdInv = ['五花肉（冷鲜）', '青菜（时令）', '冻品虾仁',
  '鸡蛋', '鸡肉', '牛肉', '鱼', '虾'];
var _sup374SelInv = '';   /* 卡上点选的食材，只存页面变量 */
var _sup374Msg = '';
var _sup374Confirm = '';  /* 先问一句时记下食材与天数，只记在眼前 */

/* ---------- 小工具 ---------- */
function _sup374Esc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
  });
}
function _sup374Num(v, lo, hi, dft) {
  var n = +v;
  if (!isFinite(n)) return dft;
  return Math.max(lo, Math.min(hi, n));
}
function _sup374Round1(n) { return Math.round((+n || 0) * 10) / 10; }
function _sup374Round2(n) { return Math.round((+n || 0) * 100) / 100; }
function _sup374Day() {
  try {
    var d = +GAME.state.time.day;
    if (isFinite(d) && d >= 1 && d <= 100000) return Math.floor(d);
  } catch (e) {}
  try { return (typeof gDay !== 'undefined' && isFinite(+gDay)) ? Math.floor(+gDay) : 214; }
  catch (e) { return 214; }
}
/* 日历锚点：第 1 天 = 2026年5月4日（store.js 唯一来源） */
function _sup374Date(day) {
  try { if (typeof fmtDate === 'function') return fmtDate(day); } catch (e) {}
  var dt = new Date(2026, 4, 4 + (Math.floor(day) - 1));
  return dt.getFullYear() + '年' + (dt.getMonth() + 1) + '月' + dt.getDate() + '日';
}
function _sup374Ymd(day) {
  var dt = new Date(2026, 4, 4 + (Math.floor(day) - 1));
  try { if (typeof gameDate === 'function') dt = gameDate(day); } catch (e) {}
  return dt.getFullYear() + String(dt.getMonth() + 1).padStart(2, '0') +
    String(dt.getDate()).padStart(2, '0');
}
function _sup374Money(yuan) {
  var n = Math.round(+yuan || 0);
  return (n < 0 ? '-¥' : '¥') + Math.abs(n).toLocaleString('zh-CN');
}
function _sup374Price(yuan) {
  var n = _sup374Round2(yuan);
  return '¥' + n.toLocaleString('zh-CN',
    { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}
function _sup374QtyTxt(qty) {
  var n = _sup374Round1(qty);
  return n.toLocaleString('zh-CN',
    { minimumFractionDigits: n % 1 ? 1 : 0, maximumFractionDigits: 1 });
}
function _sup374State() {
  try {
    return (typeof GAME !== 'undefined' && GAME && GAME.state &&
      typeof GAME.state === 'object') ? GAME.state : null;
  } catch (e) { return null; }
}
function _sup374Cash() {
  var st = _sup374State();
  var c = st && st.money ? st.money.cash : null;
  return (typeof c === 'number' && isFinite(c)) ? c : null;
}
function _sup374Reject(reason, msg, extra) {
  var r = { ok: false, reason: reason, msg: msg };
  if (extra) Object.keys(extra).forEach(function (k) { r[k] = extra[k]; });
  _sup374Msg = msg;
  return r;
}
function _sup374InvOk(inv) {
  return typeof inv === 'string' && inv.length >= 1 && inv.length <= 40 &&
    !/[\s\x00-\x1f\x7f]/.test(inv.replace(/ /g, '')) &&
    inv !== '__proto__' && inv !== 'constructor' && inv !== 'prototype';
}
function _sup374Freight(qty, inv) {
  var freight = Math.round(_sup374Params.freightBaseYuan +
    qty * _sup374Params.freightPerUnit);
  var cold = _sup374ColdInv.indexOf(inv) >= 0
    ? Math.max(_sup374Params.coldMinYuan,
        Math.round(qty * _sup374Params.coldPerUnit)) : 0;
  return { freightYuan: freight, coldYuan: cold };
}

/* ---------- 状态：懒种子只看不落键、坏档清洗 ---------- */
function _sup374HasState() {
  try {
    return !!(typeof GAME !== 'undefined' && GAME.state && GAME.state.cross &&
      GAME.state.cross.supply374 &&
      typeof GAME.state.cross.supply374 === 'object' &&
      !Array.isArray(GAME.state.cross.supply374));
  } catch (e) { return false; }
}
function _sup374Blank(today) {
  var items = {};
  try { Object.setPrototypeOf(items, null); } catch (e) {}
  return { v: 1, seq: 0, engagedDay: today, items: items, entries: [] };
}
/* 下一张单号的序号：至多九位。旧记录序号顶到九位上限
 * 时，挑一个眼下记录没占用的小序号，单号样子始终认得
 * 出，冷却记录不会因为序号太长被清洗丢掉。 */
function _sup374NextSeq(st0) {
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
/* 公司流水里对得上凭证的备货：单号、日子、金额都对得
 * 上，摘要是备货出口写下的那句，还认得出备的是哪味料；
 * 清洗留记录时这类先留，同单号的假记录冒充不了别的料。
 * 流水整本扫，不先截断，前面堆多少别的流水也挤不掉这
 * 笔凭证。 */
function _sup374JournalVerified() {
  var hits = [];
  var st = _sup374State();
  var journal = st && st.money ? st.money.journal : null;
  if (!Array.isArray(journal)) return hits;
  journal.forEach(function (e) {
    if (!e || typeof e !== 'object') return;
    var memo = String(e.memo || '');
    if (memo.indexOf('提前备货') < 0) return;
    var m = /BH-(\d{8})-(\d{3,9})(?!\d)/.exec(memo);
    if (!m) return;
    var invM = /提前备货 (.+?) (\d+) 份量/.exec(memo);
    var biz = (e.bizRef && typeof e.bizRef === 'object' &&
      !Array.isArray(e.bizRef)) ? e.bizRef : null;
    if (!biz || biz.type !== 'supply374' || biz.id == null) return;
    hits.push({
      docNo: m[0],
      day: Math.floor(_sup374Num(e.day, 0, 100000, 0)),
      amountYuan: Math.round(-_sup374Num(e.amountC, -10000000000000, 0, 0) / 100),
      inv: invM ? invM[1] : '',
      qty: invM ? +invM[2] : 0,
      bizId: String(biz.id),
    });
  });
  return hits;
}
/* 库存账里认得出的食材名：账还没摆上桌返回 null，清洗
 * 时不拿它卡记录。 */
function _sup374KnownInvs() {
  var st = _sup374State();
  var items = st && st.inventory ? st.inventory.items : null;
  if (!Array.isArray(items) || !items.length) return null;
  var names = Object.create(null);
  items.forEach(function (row) {
    var name = Array.isArray(row) ? String(row[0] || '')
      : (row && typeof row === 'object' ? String(row.name || '') : '');
    if (_sup374InvOk(name)) names[name] = true;
  });
  return Object.keys(names).length ? names : null;
}
/* 坏档清洗：只认白名单字段。记录须种类对、食材样子认得
 * 出、天数是备一周或两周这一档、量在规矩之内、货款运费
 * 冷链照规矩重算正好对平、备后仓量正好是备前加这一批、
 * 单号样子对（序号至多九位，太长的单号不认，免得序号撑
 * 爆、冷却失效连点重复扣款）且单号里的日子与记录日子对
 * 得上、日子不在往后。合格记录先全筛出来再排新旧截断，
 * 前面堆多少垃圾也挤不掉真记录；重复单号在流水验真排序
 * 之后才去重，同单号优先留流水对得上的那笔，假记录劫持
 * 不了真记录。先排好新旧再留最近六十笔；每味料上回备货
 * 日子与次数由留下的记录现算，单独塞的假日子不算数。只
 * 清洗已有状态，不给旧档添格。 */
function _sup374Clean(st) {
  if (!st || typeof st !== 'object' || Array.isArray(st)) return null;
  var today = _sup374Day();
  var P = _sup374Params;
  var hits = _sup374JournalVerified();
  var known = _sup374KnownInvs();
  var entries = [];
  (Array.isArray(st.entries) ? st.entries : [])
    .forEach(function (o) {
      if (!o || typeof o !== 'object' || Array.isArray(o)) return;
      if (o.kind !== 'stockup') return;
      var inv = String(o.inv || '');
      if (!_sup374InvOk(inv)) return;
      var supName = String(o.supName || '').slice(0, 40);
      if (!supName) return;
      var days = Math.round(_sup374Num(o.days, 0, 365, 0));
      if (P.stockDays.indexOf(days) < 0) return;
      var qty = Math.round(_sup374Num(o.qty, 0, 1e9, 0));
      if (!(qty >= P.minQty) || qty > P.maxQty) return;
      var unit = _sup374Round2(_sup374Num(o.unitPrice, 0, 100000, 0));
      if (!(unit > 0)) return;
      var goods = Math.round(qty * unit);
      var ship = _sup374Freight(qty, inv);
      var total = goods + ship.freightYuan + ship.coldYuan;
      if (Math.round(_sup374Num(o.goodsYuan, 0, 1e12, 0)) !== goods ||
          Math.round(_sup374Num(o.freightYuan, 0, 1e12, 0)) !== ship.freightYuan ||
          Math.round(_sup374Num(o.coldYuan, 0, 1e12, 0)) !== ship.coldYuan ||
          Math.round(_sup374Num(o.totalYuan, 0, 1e12, 0)) !== total) return;
      var before = _sup374Round1(_sup374Num(o.stockBefore, 0, 1e9, -1));
      var after = _sup374Round1(_sup374Num(o.stockAfter, 0, 1e9, -1));
      if (!(before >= 0) || Math.abs(after - before - qty) > 0.05) return;
      var coverBefore = _sup374Round1(_sup374Num(o.coverBefore, 0, 100000, -1));
      var coverAfter = _sup374Round1(_sup374Num(o.coverAfter, 0, 100000, -1));
      if (!(coverBefore >= 0) || !(coverAfter > coverBefore) ||
          coverAfter > P.maxCoverAfter + days) return;
      var day = Math.round(_sup374Num(o.day, 0, 100000, 0));
      if (!(day >= 1) || day > today) return;
      var docNo = String(o.docNo || '');
      var m = /^BH-(\d{8})-(\d{3,9})$/.exec(docNo);
      if (!m || m[1] !== _sup374Ymd(day)) return;
      entries.push({
        id: 'supply374-' + (+m[2]), docNo: docNo, kind: 'stockup',
        inv: inv,
        supId: String(o.supId || '').slice(0, 40), supName: supName,
        qty: qty, days: days, unitPrice: unit,
        marketPrice: _sup374Round2(_sup374Num(o.marketPrice, 0, 100000, 0)),
        goodsYuan: goods, freightYuan: ship.freightYuan,
        coldYuan: ship.coldYuan, totalYuan: total,
        stockBefore: before, stockAfter: after,
        coverBefore: coverBefore, coverAfter: coverAfter,
        day: day, basis: String(o.basis || '').slice(0, 240),
        seqNo: +m[2], verified: false,
      });
    });
  /* 公司流水一笔只认一笔记录：认领绑流水上的 bizRef
   * （种类与食材都对上）加单号、日子、金额、摘要里的
   * 食材与份量，假记录换个食材抢不到真记录那笔流水；
   * 认领次序按记录内容定死，不靠存档里摆的先后。 */
  entries.slice().sort(function (a, b) {
    if (a.seqNo !== b.seqNo) return a.seqNo - b.seqNo;
    var ja = JSON.stringify(a), jb = JSON.stringify(b);
    return ja < jb ? -1 : ja > jb ? 1 : 0;
  }).forEach(function (e) {
    for (var i = 0; i < hits.length; i++) {
      if (hits[i].docNo === e.docNo && hits[i].day === e.day &&
          hits[i].amountYuan === e.totalYuan &&
          hits[i].bizId === e.inv && hits[i].inv === e.inv &&
          hits[i].qty === e.qty) {
        hits.splice(i, 1);
        e.verified = true;
        break;
      }
    }
  });
  /* 库存账摆在桌上却认不出这味料、流水又对不上凭证的记
   * 录不留（料下架了仓里没这行，认凭证留） */
  if (known) {
    entries = entries.filter(function (e) {
      return !!known[e.inv] || e.verified;
    });
  }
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
  /* 同一味料真备货隔七天才有下一回，挨得太近的后到记录
   * 不留；流水对得上的先留，假记录挤不掉真记录。 */
  var kept = [];
  entries.forEach(function (e) {
    if (kept.length >= P.entryCap) return;
    var clash = kept.some(function (k) {
      return k.inv === e.inv && Math.abs(k.day - e.day) < P.coolDays;
    });
    if (!clash) kept.push(e);
  });
  entries = kept;
  entries.sort(function (a, b) {
    if (b.day !== a.day) return b.day - a.day;
    return b.seqNo - a.seqNo;
  });
  var itemRecs = {};
  try { Object.setPrototypeOf(itemRecs, null); } catch (e) {}
  var seq = 0;
  entries.forEach(function (e) {
    seq = Math.max(seq, e.seqNo);
    var rec = itemRecs[e.inv] ||
      (itemRecs[e.inv] = { inv: e.inv, lastDay: 0, count: 0 });
    rec.count++;
    if (e.day > rec.lastDay) rec.lastDay = e.day;
  });
  return {
    v: 1, seq: seq,
    engagedDay: Math.min(today,
      Math.round(_sup374Num(st.engagedDay, 0, 100000, 0))),
    items: itemRecs, entries: entries,
  };
}
function _sup374Peek() {
  if (!_sup374HasState()) return null;
  try {
    var clean = _sup374Clean(GAME.state.cross.supply374);
    if (clean) GAME.state.cross.supply374 = clean;
    return clean;
  } catch (e) { return null; }
}
function _sup374Ensure() {
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return null;
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object' ||
      Array.isArray(GAME.state.cross)) {
    GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  if (!_sup374HasState()) GAME.state.cross.supply374 = _sup374Blank(_sup374Day());
  return _sup374Peek();
}
/* 读档后以存档为准：传存档里的 supply374，旧档传
 * undefined 删掉残留，不串档。 */
function supply374Restore(saved) {
  if (arguments.length === 0) return _sup374Peek();
  _sup374Msg = ''; _sup374Confirm = ''; _sup374SelInv = '';
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return null;
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object' ||
      Array.isArray(GAME.state.cross)) {
    GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  if (saved && typeof saved === 'object' && !Array.isArray(saved)) {
    GAME.state.cross.supply374 =
      _sup374Clean(JSON.parse(JSON.stringify(saved)));
  } else {
    delete GAME.state.cross.supply374;
  }
  return _sup374Peek();
}

/* ---------- 读现账（只读，不落键、不改原账） ---------- */
/* 库存账每一行：[食材名, 现有量, 日耗, 可供天数, 状态]，
 * 也认对象行。现有量或日耗认不出就明说暂缺，不拿零冒充。 */
function _sup374StockRows() {
  var st = _sup374State();
  var items = st && st.inventory ? st.inventory.items : null;
  if (!Array.isArray(items)) return null;
  var rows = [];
  var seen = Object.create(null);
  items.forEach(function (row) {
    var name = '', qty = null, dailyUse = null, unit = '', status = '';
    if (Array.isArray(row)) {
      name = String(row[0] || '');
      if (/^\s*-/.test(String(row[1] == null ? '' : row[1])) ||
          /^\s*-/.test(String(row[2] == null ? '' : row[2]))) {
        qty = null; dailyUse = null;
      } else {
        var qm = String(row[1] == null ? '' : row[1]).match(/[\d,]+(?:\.\d+)?/);
        var dm = String(row[2] == null ? '' : row[2]).match(/[\d,]+(?:\.\d+)?/);
        qty = qm ? Math.min(1000000000, +qm[0].replace(/,/g, '')) : null;
        dailyUse = dm ? Math.min(100000, +dm[0].replace(/,/g, '')) : null;
        unit = qm ? String(row[1]).replace(/[\d,]+(?:\.\d+)?/, '').trim() : '';
      }
      status = String(row[4] || '');
    } else if (row && typeof row === 'object') {
      name = String(row.name || '');
      qty = (typeof row.qty === 'number' && isFinite(row.qty) && row.qty >= 0)
        ? Math.min(1000000000, row.qty) : null;
      dailyUse = (typeof row.daily === 'number' && isFinite(row.daily) &&
        row.daily >= 0) ? Math.min(100000, row.daily) : null;
      unit = String(row.unit || '');
      status = String(row.status || '');
    }
    if (!_sup374InvOk(name) || seen[name]) return;
    seen[name] = true;
    rows.push({
      inv: name, qty: qty,
      dailyUse: (dailyUse != null && dailyUse > 0) ? dailyUse : null,
      unit: unit.slice(0, 8), status: status.slice(0, 12), row: row,
    });
  });
  return rows;
}
/* 在售菜配方里每味料几道菜用它：菜单读不到返回 null。 */
function _sup374DishUse() {
  var st = _sup374State();
  var dishes = st ? st.dishes : null;
  if (!dishes || !Array.isArray(dishes.menu) ||
      !Array.isArray(dishes.library)) return null;
  var byId = Object.create(null);
  dishes.library.forEach(function (d) {
    if (d && d.id != null) byId[d.id] = d;
  });
  var use = Object.create(null);
  var dishCount = 0;
  dishes.menu.forEach(function (id) {
    var dish = byId[id];
    if (!dish || !Array.isArray(dish.recipe)) return;
    dishCount++;
    var inDish = Object.create(null);
    dish.recipe.forEach(function (r) {
      if (!r || !_sup374InvOk(String(r.inv || '')) || !(+r.qty > 0)) return;
      if (inDish[r.inv]) return;
      inDish[r.inv] = true;
      use[r.inv] = (use[r.inv] || 0) + 1;
    });
  });
  return dishCount ? use : null;
}
/* 供应商名册：窥视中央厨房已有账，不调会补种子的入口；
 * 账还没落键时读名册常表，读不到返回空并明说暂缺。 */
function _sup374Roster() {
  var st = _sup374State();
  var k = st ? st.kitchen : null;
  if (k && Array.isArray(k.suppliers) && k.suppliers.length) {
    return k.suppliers.filter(function (s) {
      return s && typeof s.id === 'string' && typeof s.name === 'string' && s.inv;
    });
  }
  try {
    if (typeof KITCHEN_PARAMS !== 'undefined' && KITCHEN_PARAMS &&
        KITCHEN_PARAMS.supply && Array.isArray(KITCHEN_PARAMS.supply.roster)) {
      return KITCHEN_PARAMS.supply.roster.slice();
    }
  } catch (e) {}
  try {
    if (typeof SCMOPS_ROSTER !== 'undefined' && Array.isArray(SCMOPS_ROSTER)) {
      return SCMOPS_ROSTER.slice();
    }
  } catch (e) {}
  return [];
}
/* 中央仓那批货：在途几单多少量、应付多少，只窥视已有
 * 账。在途逐单记到仓日子：没记日子按眼下就到算，记了
 * 日子的照日子算，赶不赶得上见底、压不压仓分开判。 */
function _sup374Central(inv) {
  var st = _sup374State();
  var k = st ? st.kitchen : null;
  if (!k || !k.supply || typeof k.supply !== 'object') return null;
  var flying = 0, flyingQty = 0, flyingRows = [];
  (Array.isArray(k.supply.deliveries) ? k.supply.deliveries : [])
    .forEach(function (d) {
      if (d && d.inv === inv && d.state === '在途') {
        var q = Math.max(0, Math.min(1000000, +d.qty || 0));
        var arrive = (typeof d.arriveDay === 'number' &&
          isFinite(d.arriveDay) && d.arriveDay >= 1)
          ? Math.floor(d.arriveDay) : null;
        flying++;
        flyingQty += q;
        flyingRows.push({ qty: q, arriveDay: arrive });
      }
    });
  var payable = 0;
  (Array.isArray(k.supply.payables) ? k.supply.payables : [])
    .forEach(function (p) {
      if (p && p.state !== '已付' &&
          String(p.note || '').indexOf(inv) >= 0) {
        payable += Math.max(0, Math.round(+p.amount || 0));
      }
    });
  return { flying: flying, flyingQty: _sup374Round1(flyingQty),
    flyingRows: flyingRows, payableYuan: payable };
}
/* 门店采购单里这味料最近一单：只窥视已有账，不清洗不改。 */
function _sup374StoreOrder(inv, today) {
  var st = _sup374State();
  var s356 = st && st.cross && typeof st.cross === 'object' &&
    !Array.isArray(st.cross) ? st.cross.supply356 : null;
  if (!s356 || typeof s356 !== 'object' || !Array.isArray(s356.orders)) {
    return null;
  }
  var hit = null;
  s356.orders.forEach(function (o) {
    if (!o || o.inv !== inv) return;
    var day = Math.round(_sup374Num(o.day, 0, 100000, 0));
    if (!(day >= 1) || day > today) return;
    if (!hit || day > hit.day) {
      hit = { day: day, docNo: String(o.docNo || '').slice(0, 32),
        qty: Math.max(0, Math.round(+o.qty || 0)) };
    }
  });
  return hit;
}
/* 行情价：先读城里行情账，读不到退回常价表并标明。 */
function _sup374Spot(inv, today) {
  try {
    if (typeof dishInvUnitPrice === 'function') {
      var p = +dishInvUnitPrice(inv, today);
      if (isFinite(p) && p > 0) return { price: _sup374Round2(p), src: '行情' };
    }
  } catch (e) {}
  try {
    if (typeof SCMOPS_PRICE !== 'undefined' && SCMOPS_PRICE &&
        +SCMOPS_PRICE[inv] > 0) {
      return { price: _sup374Round2(+SCMOPS_PRICE[inv]), src: '常价' };
    }
  } catch (e) {}
  try {
    var fb = (typeof KITCHEN_PARAMS !== 'undefined' && KITCHEN_PARAMS &&
      KITCHEN_PARAMS.supply) ? KITCHEN_PARAMS.supply.spotFallback : null;
    if (fb && +fb[inv] > 0) return { price: _sup374Round2(+fb[inv]), src: '常价' };
  } catch (e) {}
  return { price: 0, src: '' };
}
/* 现款单价照现行规矩：行情价 × 价格指数 × 现款折算，
 * 与门店采购单、中央厨房采购同一个算法。 */
function _sup374UnitPrice(spotPrice, sup) {
  var idx = _sup374Num(sup ? sup.priceIdx : 1, 0.5, 2, 1);
  var mult = 1 + (0 - _sup374Params.baseTermsDays) *
    _sup374Params.termsPricePerDay;
  return _sup374Round2(spotPrice * idx * mult);
}
function _sup374RiskLevel(coverDays) {
  if (coverDays == null) return { key: 'unknown', label: '看不清', mark: '？' };
  if (coverDays < 2) return { key: 'urgent', label: '告急', mark: '▲' };
  if (coverDays < 4) return { key: 'low', label: '偏低', mark: '▲' };
  if (coverDays < 7) return { key: 'watch', label: '一周内见底', mark: '●' };
  return { key: 'ok', label: '还够用', mark: '●' };
}
/* 一味料的断供样子：能供几天、谁在供、在途多少、为什么
 * 排在这里。读不到的逐项明说暂缺，不编。 */
function _sup374RowView(stock, dishUse, roster, today, st) {
  var inv = stock.inv;
  var coverDays = (stock.qty != null && stock.dailyUse)
    ? _sup374Round1(stock.qty / stock.dailyUse) : null;
  var sups = roster.filter(function (s) { return s.inv === inv; });
  var sup = sups[0] || null;
  var hasAlt = sups.some(function (s) { return !!s.alt; }) || sups.length > 1;
  var onTime = sup ? Math.round(_sup374Num(sup.onTime, 0, 100, 0)) : null;
  if (onTime != null && !(onTime > 0)) onTime = null;
  var central = _sup374Central(inv);
  /* 在途分两笔看：见底之前到仓的赶得上救急（soonQty），
   * 三十五天内到仓的都算进压仓合并判断（windowQty）；
   * 到仓太晚的既不救急、也不拿来堵这一批。 */
  var flyingSoonQty = null, flyingWindowQty = null, flyingArriveDay = null;
  if (central) {
    var soonBy = today + Math.ceil(coverDays || 0);
    var windowBy = today + _sup374Params.maxCoverAfter;
    flyingSoonQty = 0; flyingWindowQty = 0;
    central.flyingRows.forEach(function (r) {
      if (r.arriveDay == null || r.arriveDay <= soonBy) {
        flyingSoonQty += r.qty;
      }
      if (r.arriveDay == null || r.arriveDay <= windowBy) {
        flyingWindowQty += r.qty;
      }
      if (r.arriveDay != null &&
          (flyingArriveDay == null || r.arriveDay < flyingArriveDay)) {
        flyingArriveDay = r.arriveDay;
      }
    });
    flyingSoonQty = _sup374Round1(flyingSoonQty);
    flyingWindowQty = _sup374Round1(flyingWindowQty);
  }
  var storeOrder = _sup374StoreOrder(inv, today);
  var spot = _sup374Spot(inv, today);
  var dishes = dishUse ? (dishUse[inv] || 0) : null;
  var rec = st && st.items ? st.items[inv] : null;
  var lastDay = rec ? rec.lastDay : 0;
  var nextDay = lastDay ? lastDay + _sup374Params.coolDays : 0;
  var level = _sup374RiskLevel(coverDays);
  var reasons = [];
  if (coverDays == null) {
    reasons.push(stock.qty == null
      ? '仓里现有量暂缺，能供几天先算不了'
      : '一天用多少暂缺，能供几天先算不了');
  } else if (coverDays < 2) {
    reasons.push('仓里只够供约 ' + coverDays + ' 天，断供就在眼前');
  } else if (coverDays < 4) {
    reasons.push('仓里能供约 ' + coverDays + ' 天，已经偏低');
  } else if (coverDays < 7) {
    reasons.push('仓里能供约 ' + coverDays + ' 天，一周内见底');
  } else {
    reasons.push('仓里能供约 ' + coverDays + ' 天，眼下还够用');
  }
  if (stock.status && stock.status !== '正常') {
    reasons.push('仓里记的是「' + stock.status + '」');
  }
  if (dishes == null) reasons.push('在售菜用它多少暂缺');
  else if (dishes > 0) reasons.push('在售 ' + dishes + ' 道菜用它，断了就得停菜');
  else reasons.push('在售菜里没用上它，断了先不影响出菜');
  if (!sup) reasons.push('名册上没认出谁在供这味料，供货家暂缺');
  else {
    reasons.push('眼下' + sup.name + '在供' +
      (onTime != null ? '，准时率 ' + onTime + '%' : '，准时率暂缺'));
    if (sups.length > 1) reasons.push('名册上还有 ' + (sups.length - 1) + ' 家也在供');
    else if (sup.alt) reasons.push('备选有' + String(sup.alt).slice(0, 40));
    else reasons.push('只靠这一家、没记备选，它一断就没下家');
    if (onTime != null && onTime < 95) reasons.push('这家送货不算准时，晚到就容易断');
  }
  if (central == null) reasons.push('中央仓在途的账暂缺，在途多少先看不了');
  else if (central.flying > 0) {
    reasons.push('中央仓还有 ' + central.flying + ' 单在途（约 ' +
      _sup374QtyTxt(central.flyingQty) + ' 份量' +
      (flyingArriveDay != null
        ? '，最早' + _sup374Date(flyingArriveDay) + '到仓' : '') +
      '），到仓能缓一缓');
    if (flyingSoonQty != null && flyingSoonQty < central.flyingQty) {
      reasons.push('其中见底前赶得到仓的约 ' +
        _sup374QtyTxt(flyingSoonQty) + ' 份量，其余到得晚、赶不上这一轮');
    }
  } else reasons.push('中央仓没有这味料的在途单');
  if (central && central.payableYuan > 0) {
    reasons.push('这味料还有应付 ' + _sup374Money(central.payableYuan) + ' 没付');
  }
  if (storeOrder) {
    reasons.push('门店' + _sup374Date(storeOrder.day) + '刚订过 ' +
      storeOrder.qty + ' 份量（单号 ' + storeOrder.docNo + '）');
  }
  if (lastDay) {
    reasons.push('上回' + _sup374Date(lastDay) + '提前备过' +
      (nextDay > today ? '，' + _sup374Date(nextDay) + '之后再备' : ''));
  }
  return {
    inv: inv, qty: stock.qty, dailyUse: stock.dailyUse,
    unit: stock.unit, status: stock.status, coverDays: coverDays,
    level: level.key, levelLabel: level.label, mark: level.mark,
    dishes: dishes,
    supId: sup ? String(sup.id) : '', supName: sup ? String(sup.name) : '',
    supCount: sups.length, hasAlt: hasAlt, onTime: onTime,
    quality: sup ? Math.round(_sup374Num(sup.qualityScore, 0, 100, 0)) || null : null,
    termsDays: sup ? Math.round(_sup374Num(sup.termsDays, 0, 365,
      _sup374Params.baseTermsDays)) : null,
    price: spot.price > 0 ? spot.price : null, priceSrc: spot.src,
    unitPrice: (spot.price > 0 && sup)
      ? _sup374UnitPrice(spot.price, sup) : null,
    flying: central ? central.flying : null,
    flyingQty: central ? central.flyingQty : null,
    flyingSoonQty: flyingSoonQty, flyingWindowQty: flyingWindowQty,
    flyingArriveDay: flyingArriveDay,
    payableYuan: central ? central.payableYuan : null,
    storeOrder: storeOrder,
    stockCount: rec ? rec.count : 0,
    lastDay: lastDay, lastTxt: lastDay ? _sup374Date(lastDay) : '',
    nextDay: nextDay,
    nextTxt: nextDay > today ? _sup374Date(nextDay) : '',
    reasons: reasons,
    _sup: sup, _stock: stock,
  };
}
/* 排行：先看能供几天（越少越靠前），天数相近（差不到一
 * 天）再看供货家数少、准时率低、在售菜用得多。看不清的
 * 单列，不混进排行。 */
function _sup374Rank(rows) {
  var ranked = rows.filter(function (r) { return r.coverDays != null; });
  var unknown = rows.filter(function (r) { return r.coverDays == null; });
  ranked.sort(function (a, b) {
    if (Math.abs(a.coverDays - b.coverDays) >= 1) {
      return a.coverDays - b.coverDays;
    }
    var fragA = (a.supCount === 0 ? 3 : a.supCount <= 1 && !a.hasAlt ? 2 : 0) +
      (a.onTime != null && a.onTime < 95 ? 1 : 0);
    var fragB = (b.supCount === 0 ? 3 : b.supCount <= 1 && !b.hasAlt ? 2 : 0) +
      (b.onTime != null && b.onTime < 95 ? 1 : 0);
    if (fragA !== fragB) return fragB - fragA;
    if (a.coverDays !== b.coverDays) return a.coverDays - b.coverDays;
    return (b.dishes || 0) - (a.dishes || 0);
  });
  ranked.forEach(function (r, i) { r.rank = i + 1; });
  unknown.forEach(function (r) { r.rank = null; });
  return { ranked: ranked, unknown: unknown };
}
function _sup374PublicRow(r) {
  var out = {};
  Object.keys(r).forEach(function (k) {
    if (k.charAt(0) !== '_') out[k] = r[k];
  });
  return out;
}

/* 备一批的账：照日耗算量、现款价、运费冷链拆开。能不能
 * 备、为什么不能，都在这里说清，动作入口照同一套判。 */
function _sup374Step(row, days, today, cash) {
  var P = _sup374Params;
  var qty = row.dailyUse
    ? Math.max(P.minQty, Math.ceil(row.dailyUse * days)) : 0;
  var goods = (qty && row.unitPrice) ? Math.round(qty * row.unitPrice) : 0;
  var ship = qty ? _sup374Freight(qty, row.inv)
    : { freightYuan: 0, coldYuan: 0 };
  var total = goods + ship.freightYuan + ship.coldYuan;
  var coverAfter = (row.qty != null && row.dailyUse && qty)
    ? _sup374Round1((row.qty + qty) / row.dailyUse) : null;
  /* 合并判断：三十五天内到仓的在途与仓里、这一批一起
   * 算能供几天，单看哪一笔都不压仓、合起来压仓也拦。 */
  var coverCombined = (row.qty != null && row.dailyUse && qty)
    ? _sup374Round1((row.qty + qty + (row.flyingWindowQty || 0)) /
        row.dailyUse) : null;
  var why = '';
  if (row.qty == null) why = '仓里现有量暂缺，先盘清仓里还剩多少再备';
  else if (!row.dailyUse) why = '一天用多少暂缺，备多少算不出，先不备';
  else if (qty > P.maxQty) why = '照日耗这一批要 ' + qty + ' 份量，仓里放不下也容易坏，先少备些日子';
  else if (!row.supName) why = '名册上没认出谁在供这味料，先把供货家对上再备';
  else if (row.price == null) why = '今天没行情价，这味料先备不了';
  else if (!(row.unitPrice > 0)) {
    why = '现款单价算出来还不到一分钱，这笔账记不实，先不备';
  } else if (row.unitPrice > 100000 || row.price > 100000 ||
      row.qty + qty > 1000000000) {
    why = '这味料的价或仓量大得记不实，先把账对清了再备';
  }
  else if (row.nextDay > today) {
    why = '上回' + row.lastTxt + '刚备过，' + row.nextTxt + '之后再备，免得重复备货压仓';
  } else if (row.storeOrder &&
      today - row.storeOrder.day < P.storeOrderCoolDays) {
    why = '门店' + _sup374Date(row.storeOrder.day) + '刚订过这味料（单号 ' +
      row.storeOrder.docNo + '），隔 ' + P.storeOrderCoolDays +
      ' 天再备，免得同一批货两边重复订';
  } else if (row.flyingSoonQty != null && row.flyingSoonQty >= qty) {
    why = '中央仓见底前到仓的在途约 ' +
      _sup374QtyTxt(row.flyingSoonQty) +
      ' 份量，已经够这一批，等那批到仓再看，别重复订';
  } else if (coverCombined != null && coverCombined > P.maxCoverAfter) {
    why = '仓里、在途与这一批合起来能供约 ' + coverCombined +
      ' 天，仓里压太久容易坏，眼下够用先不备';
  } else if (cash == null) why = '公司现金的账还没对上，先不备';
  else if (cash < total) {
    why = '这一批要现款付清 ' + _sup374Money(total) + '，公司现金只有 ' +
      _sup374Money(cash) + '，还差 ' + _sup374Money(total - cash);
  }
  return {
    days: days, qty: qty, unitPrice: row.unitPrice,
    goodsYuan: goods, freightYuan: ship.freightYuan,
    coldYuan: ship.coldYuan, totalYuan: total,
    coverBefore: row.coverDays, coverAfter: coverAfter,
    coverCombined: coverCombined,
    canStock: !why, why: why || '现在就可以备',
  };
}
/* ---------- 回看对照：备时能供几天对眼下能供几天 ---------- */
function _sup374EntryView(e, rowByInv) {
  var row = rowByInv[e.inv];
  var nowCover = row ? row.coverDays : null;
  var text = _sup374Date(e.day) + '提前备了' + e.inv + ' ' + e.qty +
    ' 份量（单号 ' + e.docNo + '，' + e.supName + '），花了' +
    _sup374Money(e.totalYuan) + '；备时仓里能供约 ' + e.coverBefore +
    ' 天，备完能供约 ' + e.coverAfter + ' 天';
  if (nowCover == null) text += '；眼下这味料能供几天暂缺，变化先对照不了。';
  else text += '，眼下能供约 ' + nowCover + ' 天。';
  return {
    docNo: e.docNo, inv: e.inv, supName: e.supName, qty: e.qty,
    days: e.days, totalYuan: e.totalYuan, day: e.day,
    dateTxt: _sup374Date(e.day),
    coverBefore: e.coverBefore, coverAfter: e.coverAfter,
    coverNow: nowCover, text: text,
  };
}

/* ---------- 只读现状 ---------- */
function supply374View(invName) {
  var P = _sup374Params;
  var today = _sup374Day();
  var cash = _sup374Cash();
  var st = _sup374Peek();
  var stockRows = _sup374StockRows();
  var dishUse = _sup374DishUse();
  var roster = _sup374Roster();
  var missing = [];
  if (cash == null) missing.push('公司现金的账还没对上，备货要花多少、够不够付先看不了。');
  if (!dishUse) missing.push('在售菜单和配方还没对上，每味料几道菜用它暂缺，排行先照仓里能供几天摆。');
  if (!roster.length) missing.push('供应商名册暂缺，谁在供、准时不准时先看不了，备货也先备不了。');
  var base = {
    known: false, day: today, dateTxt: _sup374Date(today),
    cashYuan: cash, rows: [], unknown: [], totalCount: 0,
    selInv: '', sel: null, steps: [], history: [],
    review: null, missing: missing, text: '',
  };
  if (!stockRows || !stockRows.length) {
    missing.push('仓里食材的账暂缺，哪样最容易断供先看不了；仓里记上现有量和日耗，这里就会排出来。');
    base.text = '仓里食材的账还没对上，哪样最容易断供这里先看不了，不编排行。';
    base.review = _sup374Review(st, {}, today);
    return base;
  }
  var rows = stockRows.map(function (s) {
    return _sup374RowView(s, dishUse, roster, today, st);
  });
  /* 在售菜用着、仓里却没记这行的料：单列看不清，不编量 */
  if (dishUse) {
    var inStock = Object.create(null);
    rows.forEach(function (r) { inStock[r.inv] = true; });
    Object.keys(dishUse).forEach(function (inv) {
      if (inStock[inv]) return;
      rows.push(_sup374RowView(
        { inv: inv, qty: null, dailyUse: null, unit: '', status: '', row: null },
        dishUse, roster, today, st));
    });
  }
  var split = _sup374Rank(rows);
  var rowByInv = Object.create(null);
  rows.forEach(function (r) { rowByInv[r.inv] = r; });
  base.totalCount = rows.length;
  base.rows = split.ranked.slice(0, P.topRows).map(_sup374PublicRow);
  base.unknown = split.unknown.slice(0, P.topRows).map(_sup374PublicRow);
  if (split.unknown.length) {
    missing.push('有 ' + split.unknown.length +
      ' 味料现有量或日耗暂缺，能供几天算不了，单列在下面，没混进排行。');
  }
  var want = invName || _sup374SelInv;
  var sel = null;
  rows.forEach(function (r) { if (r.inv === want) sel = r; });
  if (!sel) sel = split.ranked[0] || split.unknown[0] || null;
  if (sel) {
    base.selInv = sel.inv;
    base.sel = _sup374PublicRow(sel);
    base.steps = P.stockDays.map(function (d) {
      return _sup374Step(sel, d, today, cash);
    });
  }
  base.known = split.ranked.length > 0;
  var top = split.ranked[0];
  base.text = top
    ? '眼下最容易断供的是' + top.inv + '：仓里还剩约 ' +
      _sup374QtyTxt(top.qty) + ' 份量，一天约用 ' +
      _sup374QtyTxt(top.dailyUse) + ' 份量，能供约 ' + top.coverDays +
      ' 天（' + top.levelLabel + '）。' +
      (top.supName ? '眼下' + top.supName + '在供' +
        (top.hasAlt ? '，有备选。' : '，只靠这一家、没记备选。')
        : '名册上没认出谁在供它。') +
      (cash == null ? '' : '公司现金眼下 ' + _sup374Money(cash) + '。')
    : '仓里每味料能供几天都算不了，排行先摆不出来，暂缺的都在下面明说。';
  var review = _sup374Review(st, rowByInv, today);
  base.history = review.history;
  base.review = review;
  return base;
}
function _sup374Review(st, rowByInv, today) {
  var P = _sup374Params;
  var history = st ? st.entries.map(function (e) {
    return _sup374EntryView(e, rowByInv);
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
    ? '近一个月提前备过' + recent.count + '回，共花' +
      _sup374Money(recent.totalYuan) + '；再往前一个月备过' +
      earlier.count + '回，共花' + _sup374Money(earlier.totalYuan) +
      '。每回备时能供几天、眼下能供几天都在下面对照。'
    : '近一个月还没提前备过货' +
      (earlier.count
        ? '；再往前一个月备过' + earlier.count + '回，共花' +
          _sup374Money(earlier.totalYuan) + '。'
        : '；哪味料快见底，就提前备一批进仓。');
  return { recent: recent, earlier: earlier, text: text, history: history };
}

/* ---------- 大额核对（与门店采购单同一道门） ---------- */
function _sup374Gate(fee, opts, what) {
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
      _sup374Money(fee) + '，没确认之前一分钱不动。',
  };
}
function _sup374GateRollback(opts) {
  try {
    if (typeof governanceMajorGateRollback === 'function') {
      governanceMajorGateRollback(opts);
    }
  } catch (e) {}
}
function _sup374GateCommit(opts) {
  try {
    if (typeof governanceMajorGateCommit === 'function') {
      governanceMajorGateCommit(opts);
    }
  } catch (e) {}
}
/* ---------- 货进仓（只动库存账一处，菜品那份一并改） ---------- */
function _sup374SetStockQty(inv, nextQty) {
  var rows = _sup374StockRows();
  if (!rows) return false;
  var stock = null;
  rows.forEach(function (s) { if (s.inv === inv) stock = s; });
  if (!stock || stock.qty == null || !stock.row) return false;
  var next = Math.max(0, _sup374Round1(nextQty));
  if (Array.isArray(stock.row)) {
    stock.row[1] = _sup374QtyTxt(next) + (stock.unit ? ' ' + stock.unit : '');
    if (stock.dailyUse > 0 && typeof stock.row[3] === 'number') {
      stock.row[3] = Math.max(0.1,
        Math.round(next / stock.dailyUse * 10) / 10);
      if (stock.row[4] !== '补货在途') {
        stock.row[4] = stock.row[3] < 2.0 ? '告急'
          : stock.row[3] < 4.0 ? '偏低' : '正常';
      }
    }
  } else {
    stock.row.qty = next;
  }
  try {
    if (typeof DISH_READY !== 'undefined' && DISH_READY &&
        typeof dishState === 'function') {
      var ds = dishState();
      if (ds && ds.stock && ds.stock[inv] && isFinite(+ds.stock[inv].qty)) {
        /* 菜品那份影子库存照销量自己扣减，与仓里账面本就
         * 可能对不齐：只把这一批的增量加上去，不拿仓量
         * 覆写，免得把已经卖掉的量又变回来。 */
        var delta = next - stock.qty;
        ds.stock[inv].qty = Math.max(0,
          Math.round((+ds.stock[inv].qty + delta) * 100) / 100);
      }
    }
  } catch (e) {}
  return true;
}
/* 公司现金一处出口：提前备货只从这里走，food 科目与中
 * 央厨房采购同账。付不出去整笔不动。 */
function _sup374PayCompany(total, why, inv) {
  try {
    return !!(typeof GAME !== 'undefined' && GAME.mut && GAME.mut.money &&
      typeof GAME.mut.money.spend === 'function' &&
      GAME.mut.money.spend(total, why,
        { acct: 'food', bizRef: { type: 'supply374', id: inv }, memo: why }));
  } catch (e) { return false; }
}
function _sup374RefundCompany(total, why, inv) {
  try {
    return !!(typeof GAME !== 'undefined' && GAME.mut && GAME.mut.money &&
      typeof GAME.mut.money.earn === 'function' &&
      GAME.mut.money.earn(total, why,
        { acct: 'food', bizRef: { type: 'supply374', id: inv }, memo: why }));
  } catch (e) { return false; }
}

/* ---------- 亲手动作：提前备一批货（两步确认） ---------- */
function supply374StockUp(invName, days, confirmed, opts) {
  var P = _sup374Params;
  opts = (opts && typeof opts === 'object' && !Array.isArray(opts)) ? opts : {};
  var stepDays = Math.round(+days || 0);
  if (P.stockDays.indexOf(stepDays) < 0) {
    return _sup374Reject('days',
      '提前备货就这两档：备一周量、备两周量，选一档再备，钱一分没动。');
  }
  if (!_sup374InvOk(String(invName || ''))) {
    return _sup374Reject('inv',
      '没认出这是哪味料，先从排行里选一味再备，钱一分没动。');
  }
  var today = _sup374Day();
  var view = supply374View(invName);
  var row = null;
  view.rows.concat(view.unknown).forEach(function (r) {
    if (r.inv === invName) row = r;
  });
  if (!row) {
    return _sup374Reject('inv',
      '仓里和在售菜里都没认出「' + String(invName) +
      '」，先从排行里选一味再备，钱一分没动。');
  }
  var step = _sup374Step(row, stepDays, today, view.cashYuan);
  if (!step.canStock) {
    return _sup374Reject('stock',
      row.inv + '这一批先备不了：' + step.why + '，钱一分没动。',
      { inv: row.inv, days: stepDays, qty: step.qty,
        totalYuan: step.totalYuan });
  }
  if (confirmed !== true) {
    _sup374Confirm = row.inv + ':' + stepDays;
    _sup374SelInv = row.inv;
    return _sup374Reject('confirm',
      '真要提前备' + row.inv + ' ' + step.qty + ' 份量吗？向' +
      row.supName + '按现款价 ' + _sup374Price(step.unitPrice) +
      ' 一份量订，货款 ' + _sup374Money(step.goodsYuan) + '、运费 ' +
      _sup374Money(step.freightYuan) +
      (step.coldYuan > 0 ? '、冷链费 ' + _sup374Money(step.coldYuan)
        : '、不用冷链') +
      '，一共现款付清 ' + _sup374Money(step.totalYuan) +
      '，钱从公司现金出；货当场进仓，仓里能供约 ' + step.coverBefore +
      ' 天变成约 ' + step.coverAfter +
      ' 天。备了货只是仓里多一批，不添来客也不添营收。想好了再确认，什么都还没变。',
      { needConfirm: true, inv: row.inv, days: stepDays, qty: step.qty,
        totalYuan: step.totalYuan, coverBefore: step.coverBefore,
        coverAfter: step.coverAfter });
  }
  var gateOpts = {
    confirm: true, founderConfirmed: opts.founderConfirmed === true,
  };
  var gate = _sup374Gate(step.totalYuan, gateOpts, '这批备货');
  if (gate) { _sup374Msg = gate.msg; return gate; }
  /* 确认了才落键；备不成把新格收走，整笔零副作用 */
  var hadKey = _sup374HasState();
  var st = _sup374Ensure();
  var undoKey = function () {
    if (!hadKey) {
      try { delete GAME.state.cross.supply374; } catch (e) {}
    }
  };
  if (!st) {
    _sup374GateRollback(gateOpts);
    return _sup374Reject('state', '眼下记不下这一笔，过会儿再试，钱一分没动。');
  }
  /* 动手前再对一遍仓量与现金，对不上整笔不动 */
  var fresh = supply374View(row.inv);
  var freshRow = fresh.sel;
  var freshStep = freshRow
    ? _sup374Step(freshRow, stepDays, today, fresh.cashYuan) : null;
  if (!freshRow || freshRow.inv !== row.inv || !freshStep.canStock ||
      freshStep.qty !== step.qty || freshStep.totalYuan !== step.totalYuan) {
    undoKey();
    _sup374GateRollback(gateOpts);
    return _sup374Reject('stock',
      row.inv + '眼下的账和刚才对不上，先不备，钱一分没动。',
      { inv: row.inv, days: stepDays });
  }
  row = freshRow;
  step = freshStep;
  /* 上面重看现状时账已照白名单收过一遍，拿眼下这份记，
   * 别记进被换掉的旧格子里丢了凭证。 */
  st = _sup374Peek() || st;
  var seq = _sup374NextSeq(st);
  var docNo = 'BH-' + _sup374Ymd(today) + '-' + String(seq).padStart(3, '0');
  var basis = row.inv + '仓里还剩约 ' + _sup374QtyTxt(row.qty) +
    ' 份量、一天约用 ' + _sup374QtyTxt(row.dailyUse) + ' 份量、能供约 ' +
    row.coverDays + ' 天（' + row.levelLabel + '）' +
    (row.dishes ? '，在售 ' + row.dishes + ' 道菜用它' : '') +
    '；向' + row.supName + '提前备' + (stepDays === 7 ? '一周' : '两周') +
    '量 ' + step.qty + ' 份量，今天行情 ' + _sup374Price(row.price) +
    '（' + row.priceSrc + '），现款价 ' + _sup374Price(step.unitPrice) +
    ' 一份量，货款 ' + _sup374Money(step.goodsYuan) + '、运费 ' +
    _sup374Money(step.freightYuan) +
    (step.coldYuan > 0 ? '、冷链费 ' + _sup374Money(step.coldYuan)
      : '、不用冷链') + '，现款付清，货当场进仓。';
  var why = '提前备货 ' + row.inv + ' ' + step.qty + ' 份量 · ' +
    row.supName + '（单号 ' + docNo + '）';
  if (!_sup374PayCompany(step.totalYuan, why, row.inv)) {
    undoKey();
    _sup374GateRollback(gateOpts);
    return _sup374Reject('settle',
      '这批货的钱没能付出去，货没备成，钱一分没动，稍后再试。',
      { inv: row.inv, days: stepDays });
  }
  var stockAfter = _sup374Round1(row.qty + step.qty);
  if (!_sup374SetStockQty(row.inv, stockAfter)) {
    _sup374RefundCompany(step.totalYuan,
      '提前备货没进仓，退回 ' + row.inv + '（单号 ' + docNo + '）', row.inv);
    undoKey();
    _sup374GateRollback(gateOpts);
    return _sup374Reject('settle',
      '这批货没能进仓，钱已经原样退回公司现金，稍后再试。',
      { inv: row.inv, days: stepDays });
  }
  _sup374GateCommit(gateOpts);
  st.seq = Math.max(Math.min(st.seq || 0, 999999999), seq);
  st.entries.unshift({
    id: 'supply374-' + seq, docNo: docNo, kind: 'stockup',
    inv: row.inv, supId: row.supId, supName: row.supName,
    qty: step.qty, days: stepDays, unitPrice: step.unitPrice,
    marketPrice: row.price, goodsYuan: step.goodsYuan,
    freightYuan: step.freightYuan, coldYuan: step.coldYuan,
    totalYuan: step.totalYuan,
    stockBefore: _sup374Round1(row.qty), stockAfter: stockAfter,
    coverBefore: step.coverBefore, coverAfter: step.coverAfter,
    day: today, basis: basis, seqNo: seq, verified: true,
  });
  _sup374Peek(); /* 照白名单再收一遍，次数与日子现算 */
  _sup374Confirm = '';
  _sup374SelInv = row.inv;
  try {
    if (typeof feedAdd === 'function') {
      feedAdd('供应链中心', '采购经理王磊',
        '提前备了' + row.inv + ' ' + step.qty + ' 份量进仓，向' +
        row.supName + '现款付清 ' + _sup374Money(step.totalYuan) +
        '（单号 ' + docNo + '），仓里能供约 ' + step.coverBefore +
        ' 天变成约 ' + step.coverAfter + ' 天。', '经营');
    }
  } catch (e) {}
  _sup374Msg = '✓ ' + _sup374Date(today) + '，提前备了' + row.inv + ' ' +
    step.qty + ' 份量进仓（单号 ' + docNo + '），向' + row.supName +
    '现款付清 ' + _sup374Money(step.totalYuan) + '（货款 ' +
    _sup374Money(step.goodsYuan) + '、运费 ' +
    _sup374Money(step.freightYuan) +
    (step.coldYuan > 0 ? '、冷链费 ' + _sup374Money(step.coldYuan) : '') +
    '）；仓里能供约 ' + step.coverBefore + ' 天变成约 ' +
    step.coverAfter + ' 天。同一味料隔七天再备下一回。';
  return {
    ok: true, docNo: docNo, inv: row.inv, supId: row.supId,
    supName: row.supName, qty: step.qty, days: stepDays,
    unitPrice: step.unitPrice, marketPrice: row.price,
    goodsYuan: step.goodsYuan, freightYuan: step.freightYuan,
    coldYuan: step.coldYuan, totalYuan: step.totalYuan,
    stockBefore: _sup374Round1(row.qty), stockAfter: stockAfter,
    coverBefore: step.coverBefore, coverAfter: step.coverAfter,
    dateTxt: _sup374Date(today), basis: basis, msg: _sup374Msg,
  };
}
/* 统一动作入口：卡片按钮与别处调用都走这里 */
function supply374Act(act, arg, confirmed) {
  if (act === 'stockup') {
    var a = arg && typeof arg === 'object' ? arg : {};
    return supply374StockUp(a.inv, a.days, confirmed === true,
      { founderConfirmed: confirmed === true });
  }
  return { ok: false, reason: 'act', msg: '这件事先不做，排行慢慢看。' };
}

/* ---------- 卡片：哪样食材最容易断供（只看不落键） ---------- */
function _sup374BtnStyle(disabled, active) {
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
function _sup374HeadStyle() {
  return 'margin-top:10px;font-weight:700;color:#E8C87E;overflow-wrap:anywhere';
}
function _sup374SubStyle() {
  return 'opacity:.82;font-size:12px;color:#D8E2DC;overflow-wrap:anywhere';
}
function _sup374Row(label, amountTxt, note) {
  return '<div style="box-sizing:border-box;display:flex;flex-wrap:wrap;' +
    'justify-content:space-between;gap:4px 12px;min-width:0;' +
    'padding:4px 0;border-top:1px solid rgba(216,178,106,.28)">' +
    '<span style="flex:1 1 160px;min-width:0;overflow-wrap:anywhere">' +
    _sup374Esc(label) +
    (note ? ' <span style="' + _sup374SubStyle() + '">' +
      _sup374Esc(note) + '</span>' : '') +
    '</span><span style="flex:0 1 auto;min-width:0;text-align:right;' +
    'font-weight:700;overflow-wrap:anywhere;color:#E8C87E">' +
    _sup374Esc(amountTxt) + '</span></div>';
}
function supply374CardHTML() {
  var view = supply374View();
  var html = '<div class="supply374-card" style="' +
    'box-sizing:border-box;min-width:0;overflow-wrap:anywhere;' +
    'background:linear-gradient(165deg,rgba(20,36,44,.92),' +
    'rgba(24,42,50,.88) 58%,rgba(18,32,40,.92));' +
    'backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);' +
    'border:1px solid rgba(216,178,106,.45);' +
    'border-left:4px solid #C99A3C;border-radius:16px;' +
    'padding:12px;color:#F3EAD8">';
  html += '<div style="' + _sup374SubStyle() + '">' +
    '采购经理王磊把仓里每样食材摆成一张排行：哪样最先见底、哪样只靠一家供货，一眼看清；' +
    '哪味快断了，就亲手提前备一批进仓。' +
    '</div>';
  if (_sup374Msg) {
    html += '<div role="status" style="margin:6px 0;overflow-wrap:anywhere">' +
      _sup374Esc(_sup374Msg) + '</div>';
  }
  html += '<div style="margin:6px 0;overflow-wrap:anywhere">' +
    _sup374Esc(view.text) + '</div>';
  if (!view.rows.length && !view.unknown.length) {
    view.missing.forEach(function (m) {
      html += '<div style="' + _sup374SubStyle() + ';padding:2px 0">' +
        _sup374Esc(m) + '</div>';
    });
    html += '</div>';
    return html;
  }
  /* 断供风险排行：能供几天越少越靠前，逐味写明为什么 */
  html += '<div style="' + _sup374HeadStyle() + '">▲ 断供风险排行</div>';
  if (!view.rows.length) {
    html += '<div style="margin:4px 0">每味料能供几天都算不了，排行先摆不出来。</div>';
  }
  view.rows.forEach(function (r) {
    var active = r.inv === view.selInv;
    html += '<div style="box-sizing:border-box;min-width:0;padding:5px 0;' +
      'border-top:1px solid rgba(216,178,106,.28)">';
    html += _sup374Row(r.mark + ' 第' + r.rank + '名 · ' + r.inv,
      '能供约 ' + r.coverDays + ' 天 · ' + r.levelLabel,
      '仓里还剩约 ' + _sup374QtyTxt(r.qty) + ' 份量，一天约用 ' +
      _sup374QtyTxt(r.dailyUse) + ' 份量' +
      (r.price == null ? '，今天没行情价'
        : '，今天' + r.priceSrc + ' ' + _sup374Price(r.price) + ' 一份量'));
    html += '<div style="' + _sup374SubStyle() + ';padding:2px 0">' +
      _sup374Esc(r.reasons.join('；')) + '。</div>';
    html += '<button type="button" data-sup374-act="sel:' +
      _sup374Esc(encodeURIComponent(r.inv)) + '" aria-pressed="' +
      (active ? 'true' : 'false') + '" style="' +
      _sup374BtnStyle(false, active) + '">' +
      (active ? '● 正在看这一味' : '◆ 看这一味') + ' · ' +
      _sup374Esc(r.inv) + '</button>';
    html += '</div>';
  });
  if (view.unknown.length) {
    html += '<div style="' + _sup374HeadStyle() + '">？ 看不清的几味</div>';
    view.unknown.forEach(function (r) {
      html += _sup374Row('？ ' + r.inv, '能供几天暂缺',
        r.reasons.join('；'));
    });
  }
  view.missing.forEach(function (m) {
    html += '<div style="' + _sup374SubStyle() + ';padding:2px 0">' +
      _sup374Esc(m) + '</div>';
  });
  /* 提前备一批货 */
  if (view.sel) {
    var sel = view.sel;
    html += '<div style="' + _sup374HeadStyle() + '">¥ 提前备一批 · ' +
      _sup374Esc(sel.inv) + '</div>';
    html += '<div style="margin:4px 0;overflow-wrap:anywhere">' +
      (sel.supName
        ? '向' + _sup374Esc(sel.supName) + '按现款价订，货当场进仓；' +
          '钱从公司现金出，备了货只是仓里多一批，不添来客也不添营收。'
        : '名册上没认出谁在供这一味，先把供货家对上再备。') +
      '</div>';
    html += '<div style="display:flex;flex-wrap:wrap;min-width:0">';
    view.steps.forEach(function (s) {
      var key = sel.inv + ':' + s.days;
      var label = s.days === 7 ? '备一周量' : '备两周量';
      if (_sup374Confirm === key) {
        html += '<span style="flex:1 1 220px;min-width:0;margin:4px 0;' +
          'overflow-wrap:anywhere">真要' + label + ' ' + s.qty +
          ' 份量' + _sup374Esc(sel.inv) + '吗？一共现款付清 ' +
          _sup374Money(s.totalYuan) + '，钱从公司现金出。</span>';
        html += '<button type="button" data-sup374-act="yes:' +
          _sup374Esc(encodeURIComponent(sel.inv)) + ':' + s.days +
          '" style="' + _sup374BtnStyle(false, true) +
          '">¥ 就这样备</button>';
        html += '<button type="button" data-sup374-act="no" style="' +
          _sup374BtnStyle(false, false) + '">✦ 再想想</button>';
      } else {
        html += '<button type="button" data-sup374-act="ask:' +
          _sup374Esc(encodeURIComponent(sel.inv)) + ':' + s.days + '"' +
          (s.canStock ? '' : ' disabled') + ' style="' +
          _sup374BtnStyle(!s.canStock, false) + '">¥ ' + label + ' ' +
          s.qty + ' 份量 · ' + _sup374Money(s.totalYuan) +
          (s.coverAfter != null
            ? '（备完能供约 ' + s.coverAfter + ' 天）' : '') +
          '</button>';
      }
    });
    html += '</div>';
    view.steps.forEach(function (s) {
      html += '<div style="' + _sup374SubStyle() + ';padding:2px 0">' +
        (s.days === 7 ? '备一周量' : '备两周量') + '：货款 ' +
        _sup374Money(s.goodsYuan) + '、运费 ' +
        _sup374Money(s.freightYuan) +
        (s.coldYuan > 0 ? '、冷链费 ' + _sup374Money(s.coldYuan)
          : '、不用冷链') + '；' + _sup374Esc(s.why) + '。</div>';
    });
  }
  /* 回看对照 */
  html += '<div style="' + _sup374HeadStyle() + '">☰ 回看近一个月提前备货</div>';
  html += '<div style="margin:4px 0;overflow-wrap:anywhere">' +
    _sup374Esc(view.review.text) + '</div>';
  view.history.slice(0, 6).forEach(function (e) {
    html += '<div style="' + _sup374SubStyle() + ';padding:2px 0">' +
      _sup374Esc(e.text) + '</div>';
  });
  html += '</div>';
  return html;
}
function supply374Bind(root, rerender) {
  if (!root || !root.querySelectorAll) return;
  var done = function (m) {
    _sup374Msg = m || '';
    if (typeof rerender === 'function') rerender();
    else if (root) { root.innerHTML = supply374CardHTML(); supply374Bind(root); }
  };
  var parse = function (act, prefix) {
    var rest = act.slice(prefix.length);
    var cut = rest.lastIndexOf(':');
    if (cut < 0) return null;
    var inv = rest.slice(0, cut);
    try { inv = decodeURIComponent(inv); } catch (e) {}
    return { inv: inv, days: +rest.slice(cut + 1) };
  };
  root.querySelectorAll('[data-sup374-act]').forEach(function (b) {
    if (b._sup374Bound) return; /* 同一按钮绑两次会点一次办两遍 */
    b._sup374Bound = true;
    b.addEventListener('click', function () {
      var act = String(b.getAttribute('data-sup374-act') || '');
      var r = null;
      if (act.indexOf('sel:') === 0) {
        var inv = act.slice(4);
        try { inv = decodeURIComponent(inv); } catch (e) {}
        _sup374SelInv = inv;
        _sup374Confirm = '';
        done('');
        return;
      } else if (act.indexOf('ask:') === 0) {
        var a = parse(act, 'ask:');
        r = a ? supply374StockUp(a.inv, a.days) : null;
        if (!r || !r.needConfirm) _sup374Confirm = '';
      } else if (act.indexOf('yes:') === 0) {
        var c = parse(act, 'yes:');
        r = c ? supply374StockUp(c.inv, c.days, true,
          { founderConfirmed: true }) : null;
        _sup374Confirm = '';
      } else if (act === 'no') {
        _sup374Confirm = '';
        done('先不备，钱还留在公司现金里，仓里照常供。');
        return;
      }
      done(r && r.msg);
    });
  });
}
/* 总部总览挂载：整张卡摆到眼前，办完事重画。 */
function supply374Mount(el, rerender) {
  if (!el || typeof document === 'undefined' || !document.createElement) return false;
  var card = document.createElement('div');
  card.className = 'miniCard glass';
  card.style.marginBottom = '12px';
  card.innerHTML = '<h4>哪样食材最容易断供</h4><div id="supply374CardBox"></div>';
  el.appendChild(card);
  var box = card.querySelector ? card.querySelector('#supply374CardBox') : null;
  if (!box) return false;
  var draw = function () {
    box.innerHTML = supply374CardHTML();
    supply374Bind(box, typeof rerender === 'function' ? rerender : draw);
  };
  draw();
  return true;
}
/* ================= 哪样食材最容易断供结束 v3.74 ================= */
