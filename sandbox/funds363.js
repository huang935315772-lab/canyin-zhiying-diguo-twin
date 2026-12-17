/* ================= 门店资金结算（sandbox/funds363.js）v3.63 =================
 * 六套门店运营账的第六套第一步：老板选一家店，看眼下挂着
 * 多少应付账款、工资与税款记到哪一步、本月支付手续费银
 * 行费用退款赔付坏账花了多少，再亲手提前结清一笔应付、
 * 或给一笔没到期的应付申请账期两件真事。
 *
 * 读数从哪来（只读现账，不另造一本）：
 *   - 应付账款读日常货款账 GAME.state.scfinance.payTerms
 *     里没付清的那几笔：欠哪家供应商、多少货款、另有罚
 *     息没有、哪天到期，照原账摆。这本账是全公司共用的，
 *     没分到哪家店，卡上明说不硬摊到店头上；账不在场就
 *     明说暂缺，不编欠款。到期付清仍走那本账原路，本卡
 *     提前结清是把同一笔提前付掉并在原账上销掉，不另记
 *     一笔欠款，同一笔货款只付一回。
 *   - 工资应付、税款计提眼下没有分到门店的计提账，卡上
 *     明说暂缺；只摆对照：本月这家店已发工资读总账流水
 *     挂这家店号的 labor 科目，本月全公司已缴税款读流水
 *     tax 科目。已发已缴和还欠多少是两回事，不拿对照数
 *     冒充应付数。
 *   - 支付手续费、银行费用、退款赔付、坏账读本月总账流
 *     水挂这家店号的那几笔：银行费用认 interest 科目与
 *     摘要里写的银行费用，退款赔付认 refund 科目与摘要
 *     里写的赔付，支付手续费与坏账按摘要里写的事项认。
 *     流水里没有那一项就明说暂缺，不摆零——零和没记上
 *     是两回事。本卡自己办的结清与展期不在分项里重复
 *     认，单列在本卡台账，同一笔钱只算一回。
 *   - 资金要不要紧只看已知应付分档（平稳 / 留意 / 挂着
 *     事 / 要紧）：有逾期、或七天内到期的大过手头现金就
 *     是要紧，不另造系数、不加权打分；应付账暂缺就不
 *     判，卡上明说。
 *
 * 跨系统因果一条（只读传导，不双计）：
 *   应付快到期时把七天内要付的钱同公司现金、本月退款赔
 *   付摆在一起提醒老板：货款、退款都赶在一处，现金容易
 *   被挤住。本卡只提醒、不改供应商关系、不改顾客评分、
 *   不另算好处——逾期罚息与关系受损仍由日常货款账一处
 *   记，提前结清省下的罚息也只在那本账上少记，不在这里
 *   再奖一遍；申请账期把到期日往后挪十五天，挪完仍是
 *   同一笔应付，到新日子照原账付清。
 *
 * 钱怎么走（每件动作只经一处出口、挂店号、带凭证）：
 *   - 提前结清真扣公司现金，经 GAME.mut.money.spend 一
 *     处、科目 misc（与日常货款到期付清同科目）、bizRef
 *     挂这家店号、凭证号写进摘要；付清后在日常货款原账
 *     上把这笔销掉（记已付、罚息一并了结），到期那天不
 *     会再扣第二遍。提前付不编折扣，货款加已记罚息照账
 *     付清，依据写进凭证。
 *   - 申请账期付一笔展期费，同样只经一处出口、挂店号、
 *     带凭证，展期费按这笔应付的千分之五计（五十元起、
 *     两千元封顶）；付完把原账上这笔的到期日往后挪十五
 *     天。已逾期的不展期，先结清再说。
 *   - 提前结清同店三天内只办一回；申请账期同店三十天内
 *     只办一回，上回展期还没到六十天、这笔又不急着到
 *     期的，先不重复花钱。
 *   - 拒绝零副作用：假店、店没营业、应付账暂缺、没有可
 *     结清或可展期的那一笔、冷却没到、还没到期、现金不
 *     够，一律整笔不动——不扣钱、不落键、不改原账到期
 *     日、不留半张凭证。大额另走与其它部门同一道核对门
 *     （governanceMajorExecuteGate 守卫读）。
 * 状态挂 GAME.state.cross.funds363（随全量克隆进存档，
 * 存档格式仍为 1），懒种子：只看卡、选店都不落键，第一
 * 次真办事才落键；旧档没有这一格照常打开，开局零变化。
 * 读档清洗只认白名单字段，原型键和多余格子写不进来，未
 * 来的日子收回。
 * 文案只写游戏世界的事，日期一律年月日，按钮不小于
 * 44px，状态带字带形不只靠颜色，卡面深玻璃、暖象牙、
 * 墨绿、黄铜金自带样式。
 *
 * 集成（集成组）接线点：
 *   - 拼版清单加本文件一块，并同步 twin 仓库 sandbox/
 *     镜像再拼版；排在 scfinance.js 之后最好（应付读那本
 *     现账），不在场也守卫降级、明说暂缺。分项读总账流
 *     水原账，无硬依赖文件顺序要求。
 *   - 界面：总部总览 hq.js secHQ 总览段、employee362 那
 *     一格之后照同款加独立容器一行：
 *       var _funds363Box = document.createElement('div');
 *       _funds363Box.id = 'funds363Box';
 *       B.appendChild(_funds363Box);
 *       if (typeof funds363Mount === 'function')
 *         funds363Mount(_funds363Box);
 *     或摆 funds363CardHTML(店id) 后
 *     funds363Bind(box, 重画函数) 绑按钮。只读数据调
 *     funds363View(店id)，动作调
 *     funds363Settle(店id) / funds363Extend(店id)。
 *   - 日界：不需要。冷却、到期提醒都是看卡时按日子现
 *     算；应付到期付清与逾期罚息仍走日常货款账原路。
 *   - 读档后调 funds363Restore(存档里的
 *     cross.funds363，旧档传 undefined 清残留)。
 * 函数名查重：funds363 / _funds363 前缀在 sandbox 内无
 * 重名（2026-12-17 grep 核过，node_modules 除外）。
 */
var _funds363Params = {
  settleCoolDays: 3,     /* 同店提前结清冷却 */
  extendCoolDays: 30,    /* 同店申请账期冷却 */
  extendCycleDays: 60,   /* 申请账期一轮管六十天 */
  extendDays: 15,        /* 一回账期往后挪这么多天 */
  extendFeeRate: 0.005,  /* 展期费按应付的千分之五 */
  extendFeeMin: 50,
  extendFeeMax: 2000,
  entryCap: 80,          /* 资金台账留最近这么多张凭证 */
  storeCap: 2000,
};
var _funds363FeeItems = [
  { key: 'payfee', name: '支付手续费', accts: ['misc'],
    words: ['支付手续费', '手续费', '支付费', '通道费'] },
  { key: 'bankfee', name: '银行费用', accts: ['interest', 'misc'],
    words: ['银行费用', '账户管理费', '开户费'] },
  { key: 'refund', name: '退款赔付', accts: ['refund', 'misc'],
    words: ['退款', '赔付', '赔偿'] },
  { key: 'baddebt', name: '坏账', accts: ['misc'],
    words: ['坏账', '核销', '收不回'] },
];
var _funds363SelStore = null; /* 卡上点选的门店，只存页面变量 */
var _funds363Msg = '';

/* ---------- 小工具 ---------- */
function _funds363Esc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
  });
}
function _funds363Num(v, lo, hi, dft) {
  var n = +v;
  if (!isFinite(n)) return dft;
  return Math.max(lo, Math.min(hi, n));
}
function _funds363BadId(id) {
  return id == null || id === '' || id === '__proto__' ||
    id === 'constructor' || id === 'prototype';
}
/* 店号只认短字符串或有限数字，对象数组塞进来一律不认。 */
function _funds363OkStoreId(id) {
  if (typeof id === 'number') return isFinite(id);
  return typeof id === 'string' && id.length > 0 && id.length <= 64 &&
    !_funds363BadId(id);
}
function _funds363Day() {
  try { var _d=+GAME.state.time.day; if (isFinite(_d) && _d>=1 && _d<=100000) return Math.floor(_d); } catch (e) {}
  try { return (typeof gDay !== 'undefined' && isFinite(+gDay)) ? Math.floor(+gDay) : 214; }
  catch (e) { return 214; }
}
function _funds363Date(day) {
  try { if (typeof fmtDate === 'function') return fmtDate(day); } catch (e) {}
  var dt = new Date(2026, 4, 4 + (Math.floor(day) - 1));
  return dt.getFullYear() + '年' + (dt.getMonth() + 1) + '月' + dt.getDate() + '日';
}
function _funds363Money(yuan) {
  var n = Math.round(+yuan || 0);
  return (n < 0 ? '-¥' : '¥') + Math.abs(n).toLocaleString('zh-CN');
}
function _funds363Cash() {
  try {
    var c = GAME.state.money.cash;
    return (typeof c === 'number' && isFinite(c)) ? Math.round(c) : null;
  } catch (e) { return null; }
}
function _funds363Opts(opts) {
  return (opts && typeof opts === 'object' && !Array.isArray(opts)) ? opts : {};
}
function _funds363LevelTxt(level) {
  if (level == null) return '? 暂缺';
  return ['● 平稳', '▲ 留意', '▲ 挂着事', '✕ 要紧'][level] || '? 暂缺';
}
function _funds363Ym(day) {
  var dt = new Date(2026, 4, 4 + (Math.floor(day) - 1));
  try { if (typeof gameDate === 'function') dt = gameDate(day); } catch (e) {}
  return dt.getFullYear() + '-' + String(dt.getMonth() + 1).padStart(2, '0');
}

/* ---------- 状态：懒种子只看不落键、坏档清洗 ---------- */
function _funds363HasState() {
  try {
    return !!(typeof GAME !== 'undefined' && GAME.state && GAME.state.cross &&
      GAME.state.cross.funds363 &&
      typeof GAME.state.cross.funds363 === 'object' &&
      !Array.isArray(GAME.state.cross.funds363));
  } catch (e) { return false; }
}
function _funds363Blank(today) {
  return { v: 1, seq: 0, engagedDay: today, stores: {}, entries: [] };
}
/* 坏档清洗：只认白名单字段，日子收回今天之前，原型键和多
 * 余格子一律丢掉。只清洗已有状态，不给旧档添格。 */
function _funds363Clean(st) {
  if (!st || typeof st !== 'object' || Array.isArray(st)) return null;
  var today = _funds363Day();
  var dayOr0 = function (v) {
    var n = Math.round(_funds363Num(v, 0, 100000, 0));
    return n > today ? 0 : n;
  };
  var stores = {};
  var _realIds365 = null;
  try { var _l365 = GAME.state.stores.list; if (Array.isArray(_l365) && _l365.length) { _realIds365 = {}; _l365.forEach(function (s) { if (s) _realIds365[String(s.id)] = 1; }); } } catch (e) {}
  var rawS = (st.stores && typeof st.stores === 'object' && !Array.isArray(st.stores))
    ? st.stores : {};
  Object.keys(rawS).slice(0, 4000).forEach(function (k) {
    if (Object.keys(stores).length >= _funds363Params.storeCap) return;
    var o = rawS[k];
    if (!o || typeof o !== 'object' || Array.isArray(o)) return;
    if (!_funds363OkStoreId(o.storeId)) return;
    var key = String(o.storeId);
    if (stores[key]) return;
    if (_realIds365 && !_realIds365[key]) return;
    stores[key] = {
      storeId: o.storeId,
      lastSettleDay: dayOr0(o.lastSettleDay),
      lastExtendDay: dayOr0(o.lastExtendDay),
      settleCount: Math.round(_funds363Num(o.settleCount, 0, 10000, 0)),
      extendCount: Math.round(_funds363Num(o.extendCount, 0, 10000, 0)),
      settledYuan: Math.round(_funds363Num(o.settledYuan, 0, 100000000, 0)),
    };
  });
  var kinds = { settle: 1, extend: 1 };
  var seen = Object.create(null);
  var entries = [];
  /* 全量验真、去重、排序后再截 entryCap：不先截一段，
   * 免得前面堆假记录把后面的真记录挤掉。 */
  (Array.isArray(st.entries) ? st.entries : []).forEach(function (o) {
    if (!o || typeof o !== 'object' || Array.isArray(o)) return;
    var docNo = String(o.docNo || '').slice(0, 32);
    if (!docNo || !kinds[o.kind] || seen[docNo] ||
        !_funds363OkStoreId(o.storeId)) return;
    seen[docNo] = true;
    var eDay = Math.min(today,
      Math.round(_funds363Num(o.day, 0, 100000, 0)));
    entries.push({
      id: String(o.id || docNo).slice(0, 32), docNo: docNo, kind: o.kind,
      storeId: o.storeId,
      storeName: String(o.storeName || '').slice(0, 40),
      amountYuan: Math.round(_funds363Num(o.amountYuan, 0, 10000000, 0)),
      refTxt: String(o.refTxt || '').slice(0, 60),
      day: eDay,
      nextDay: Math.min(eDay + 180, Math.max(eDay,
        Math.round(_funds363Num(o.nextDay, eDay, eDay + 180, eDay)))),
      basis: String(o.basis || '').slice(0, 300),
    });
  });
  entries.sort(function (a, b) { return b.day - a.day; });
  if (entries.length > _funds363Params.entryCap) {
    entries = entries.slice(0, _funds363Params.entryCap);
  }
  var seqSeen = 0;
  entries.forEach(function (o) {
    var m = /-(\d+)$/.exec(o.docNo);
    if (m) seqSeen = Math.max(seqSeen, +m[1]);
  });
  return {
    v: 1,
    seq: Math.max(seqSeen,
      Math.round(_funds363Num(st.seq, 0, 1000000, entries.length))),
    engagedDay: Math.min(today,
      Math.round(_funds363Num(st.engagedDay, 0, 100000, 0))),
    stores: stores, entries: entries,
  };
}
function _funds363Peek() {
  if (!_funds363HasState()) return null;
  try {
    var clean = _funds363Clean(GAME.state.cross.funds363);
    if (clean) GAME.state.cross.funds363 = clean;
    return clean;
  } catch (e) { return null; }
}
function _funds363Ensure() {
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return null;
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object' ||
      Array.isArray(GAME.state.cross)) {
    GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  if (!_funds363HasState()) {
    GAME.state.cross.funds363 = _funds363Blank(_funds363Day());
  }
  return _funds363Peek();
}
/* 读档后以存档为准：传存档里的 funds363，旧档传
 * undefined 删掉残留，不串档。 */
function funds363Restore(saved) {
  if (arguments.length === 0) return _funds363Peek();
  _funds363Msg = ''; _funds363SelStore = null;
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return null;
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object' ||
      Array.isArray(GAME.state.cross)) {
    GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  if (saved && typeof saved === 'object' && !Array.isArray(saved)) {
    GAME.state.cross.funds363 =
      _funds363Clean(JSON.parse(JSON.stringify(saved)));
  } else {
    delete GAME.state.cross.funds363;
  }
  return _funds363Peek();
}

/* ---------- 读现账（只读，不落键、不改原账） ---------- */
function _funds363Stores() {
  try {
    var list = (typeof GAME !== 'undefined' && GAME.state && GAME.state.stores)
      ? GAME.state.stores.list : null;
    return Array.isArray(list)
      ? list.filter(function (s) { return s && !_funds363BadId(s.id); }) : [];
  } catch (e) { return []; }
}
function _funds363Store(storeId) {
  var list = _funds363Stores();
  if (storeId == null || storeId === '') {
    var found = null;
    list.forEach(function (s) {
      if (String(s.id) === String(_funds363SelStore)) found = s;
    });
    return found || list[0] || null;
  }
  var hit = null;
  list.forEach(function (s) { if (String(s.id) === String(storeId)) hit = s; });
  return hit;
}
/* 日常货款应付原账：只窥视已有那几笔，不调会补种子的入
 * 口；账不在场返回 null 明说暂缺。返回的 entry 是原账上
 * 的那一笔，结清与展期就改它，同一笔只付一回。 */
function _funds363Payables(today) {
  var raw = null;
  try {
    var scf = (typeof GAME !== 'undefined' && GAME.state)
      ? GAME.state.scfinance : null;
    raw = (scf && scf.payTerms && Array.isArray(scf.payTerms.entries))
      ? scf.payTerms.entries : null;
  } catch (e) { raw = null; }
  if (!raw) return null;
  var open = [];
  raw.slice(0, 4000).forEach(function (e) {
    if (!e || typeof e !== 'object' || Array.isArray(e)) return;
    if (['待付', '逾期'].indexOf(e.status) < 0) return;
    if (!(typeof e.amount === 'number' && isFinite(e.amount) &&
        e.amount > 0 && e.amount <= 10000000)) return;
    var amt = Math.round(e.amount);
    var due = (typeof e.dueDay === 'number' && isFinite(e.dueDay))
      ? Math.floor(e.dueDay) : null;
    if (!(amt > 0) || due == null) return;
    var pen = Math.round(_funds363Num(e.penaltyOwed, 0, 10000000, 0));
    open.push({
      entry: e,
      id: String(e.id || e.ref || '').slice(0, 64),
      supName: String(e.supName || '供应商').slice(0, 40),
      amountYuan: amt, penaltyYuan: pen, totalYuan: amt + pen,
      dueDay: due, dueTxt: _funds363Date(due),
      bookedDay: (typeof e.bookedDay === 'number' && isFinite(e.bookedDay))
        ? Math.floor(e.bookedDay) : null,
      overdue: due < today,
      status: String(e.status || '待付').slice(0, 12),
    });
  });
  open.sort(function (a, b) {
    return a.dueDay - b.dueDay || b.totalYuan - a.totalYuan;
  });
  var total = 0, overdueYuan = 0, overdueCount = 0, due7Yuan = 0, due7Count = 0;
  open.forEach(function (o) {
    total += o.totalYuan;
    if (o.overdue) { overdueYuan += o.totalYuan; overdueCount++; }
    if (!o.overdue && o.dueDay <= today + 7) { due7Yuan += o.totalYuan; due7Count++; }
  });
  var nextOpen = null;
  open.forEach(function (o) { if (!nextOpen && !o.overdue) nextOpen = o; });
  return {
    open: open, count: open.length, totalYuan: total,
    overdueYuan: overdueYuan, overdueCount: overdueCount,
    due7Yuan: due7Yuan, due7Count: due7Count,
    earliest: open[0] || null, nextOpen: nextOpen,
  };
}
function _funds363PubPayable(o) {
  if (!o) return null;
  return {
    id: o.id, supName: o.supName, amountYuan: o.amountYuan,
    penaltyYuan: o.penaltyYuan, totalYuan: o.totalYuan,
    dueDay: o.dueDay, dueTxt: o.dueTxt, overdue: o.overdue,
    status: o.status,
  };
}
/* 本月分项：读总账流水挂这家店号的几笔，工资已发认
 * labor 合计、税款已缴认全公司 tax 合计作对照，四项费
 * 用按科目与摘要认；本卡自己的凭证不在分项里重复认。没
 * 认到就是暂缺，不摆零。 */
function _funds363Costs(store, today) {
  var ym = _funds363Ym(today);
  var items = _funds363FeeItems.map(function (d) {
    return { key: d.key, name: d.name, known: false, amountYuan: null, count: 0,
      text: '本月' + d.name + '的账暂缺，先不编数，等流水记进来再看。' };
  });
  var out = {
    ym: ym, journalKnown: false,
    laborKnown: false, laborYuan: null, laborCount: 0,
    taxKnown: false, taxYuan: null, taxCount: 0,
    items: items,
  };
  var journal = null;
  try {
    journal = (typeof GAME !== 'undefined' && GAME.state && GAME.state.money)
      ? GAME.state.money.journal : null;
  } catch (e) { journal = null; }
  if (!Array.isArray(journal)) return out;
  out.journalKnown = true;
  var laborC = 0, taxC = 0;
  journal.slice(0, 20000).forEach(function (e) {
    if (!e || typeof e !== 'object') return;
    if (typeof e.day !== 'number' || !isFinite(e.day) ||
        _funds363Ym(e.day) !== ym) return;
    var amtC = isFinite(+e.amountC)
      ? Math.max(-1000000000, Math.min(1000000000, Math.round(+e.amountC))) : 0;
    if (amtC >= 0) return; /* 只认花出去的 */
    if (e.acct === 'tax') { taxC += -amtC; out.taxCount++; }
    if (!e.bizRef || e.bizRef.type !== 'store' ||
        String(e.bizRef.id) !== String(store.id)) return;
    if (e.acct === 'labor') { laborC += -amtC; out.laborCount++; }
    var memo = String(e.memo || '');
    if (/结清单 (JS|ZJ)-|展期单 ZQ-/.test(memo)) return; /* 本卡的钱单列台账 */
    var _matched = false;
    _funds363FeeItems.forEach(function (d, i) {
      if (_matched) return;
      if (d.accts.indexOf(e.acct) < 0) return;
      var hit = d.accts.length === 1 && d.accts[0] !== 'misc'
        ? true
        : (e.acct !== 'misc' ||
          d.words.some(function (w) { return memo.indexOf(w) >= 0; }));
      if (!hit) return;
      _matched = true;
      var it = items[i];
      it.known = true;
      it.amountYuan = (it.amountYuan || 0) + Math.round(-amtC / 100);
      it.count++;
    });
  });
  if (out.laborCount > 0) {
    out.laborKnown = true;
    out.laborYuan = Math.round(laborC / 100);
  }
  if (out.taxCount > 0) {
    out.taxKnown = true;
    out.taxYuan = Math.round(taxC / 100);
  }
  items.forEach(function (it) {
    if (it.known) {
      it.text = '本月' + it.name + '花了 ' + _funds363Money(it.amountYuan) +
        '（' + it.count + ' 笔流水），照总账认的。';
    }
  });
  return out;
}
function _funds363ExtendFee(amountYuan) {
  var P = _funds363Params;
  var fee = Math.round(amountYuan * P.extendFeeRate / 10) * 10;
  return Math.max(P.extendFeeMin, Math.min(P.extendFeeMax, fee));
}

/* ---------- 资金视图（只看不落键） ---------- */
function funds363View(storeId) {
  var P = _funds363Params;
  var today = _funds363Day();
  var store = _funds363Store(storeId);
  var base = {
    known: false, day: today, dateTxt: _funds363Date(today),
    store: null,
    stores: _funds363Stores().map(function (s) {
      return { id: s.id, name: String(s.name || '没名字的店') };
    }),
    cashYuan: _funds363Cash(),
    payable: null, rows: [],
    level: null, levelTxt: _funds363LevelTxt(null),
    remindTxt: '', costs: null, actions: null,
    entries: [], missing: [], text: '',
  };
  if (!store) {
    base.text = (storeId != null && storeId !== '')
      ? '没认出这是哪家店，先从门店清单里选一家再看资金。'
      : '眼下还没有门店，等第一家店开起来再看资金。';
    base.missing.push(base.text);
    return base;
  }
  var operating = !store.status || store.status === '营业中';
  base.store = {
    id: store.id, name: String(store.name || '没名字的店'),
    city: String(store.city || ''), kind: String(store.kind || ''),
    status: String(store.status || ''), operating: operating,
  };
  var pay = _funds363Payables(today);
  if (pay) {
    base.payable = {
      known: true, count: pay.count, totalYuan: pay.totalYuan,
      overdueYuan: pay.overdueYuan, overdueCount: pay.overdueCount,
      due7Yuan: pay.due7Yuan, due7Count: pay.due7Count,
      earliest: _funds363PubPayable(pay.earliest),
      nextOpen: _funds363PubPayable(pay.nextOpen),
      open: pay.open.slice(0, 6).map(_funds363PubPayable),
    };
  }
  base.costs = _funds363Costs(store, today);
  /* 七行摆在桌上：有账照账摆，没账明说暂缺不编。 */
  var rows = [];
  rows.push({
    key: 'payable', name: '应付账款',
    known: !!pay, amountYuan: pay ? pay.totalYuan : null,
    count: pay ? pay.count : 0,
    note: !pay ? '日常货款账暂缺，不编欠款'
      : pay.count === 0 ? '眼下没有没付清的货款'
      : '全公司共用账、没分到店，' + pay.count + ' 笔没付清' +
        (pay.overdueCount
          ? '，其中逾期 ' + pay.overdueCount + ' 笔 ' +
            _funds363Money(pay.overdueYuan)
          : '，最近一笔' + pay.earliest.dueTxt + '到期'),
  });
  rows.push({
    key: 'wage', name: '工资应付', known: false, amountYuan: null, count: 0,
    note: '分到门店的工资计提账暂缺，不编还欠多少' +
      (base.costs.laborKnown
        ? '；对照：本月这家店已发工资 ' +
          _funds363Money(base.costs.laborYuan)
        : '；本月已发工资的流水也暂缺'),
  });
  rows.push({
    key: 'tax', name: '税款计提', known: false, amountYuan: null, count: 0,
    note: '分到门店的税款计提账暂缺，不编还欠多少' +
      (base.costs.taxKnown
        ? '；对照：本月全公司已缴税款 ' +
          _funds363Money(base.costs.taxYuan)
        : '；本月已缴税款的流水也暂缺'),
  });
  base.costs.items.forEach(function (it) {
    rows.push({
      key: it.key, name: it.name, known: it.known,
      amountYuan: it.amountYuan, count: it.count,
      note: it.known ? '本月 ' + it.count + ' 笔，照总账认的'
        : '本月流水里没记上，不摆零',
    });
  });
  base.rows = rows;
  if (!pay) {
    base.missing.push('日常货款应付的账暂缺，欠哪家、哪天到期都先不编数，' +
      '等货款挂上账再看。');
  }
  base.missing.push(base.store.name +
    '工资应付与税款计提没有分到门店的账，暂缺不编；已发已缴只作对照。');
  if (!base.costs.journalKnown) {
    base.missing.push(base.store.name +
      '本月支付手续费、银行费用、退款赔付、坏账的总账流水暂缺，都先不编数。');
  } else {
    base.costs.items.forEach(function (it) {
      if (!it.known) base.missing.push(it.text);
    });
  }
  if (pay) {
    base.level = pay.overdueCount > 0 ? 3
      : pay.due7Yuan > 0 && base.cashYuan != null &&
        pay.due7Yuan > base.cashYuan ? 3
      : pay.due7Yuan > 0 && (base.cashYuan == null ||
        pay.due7Yuan > base.cashYuan / 2) ? 2
      : pay.due7Yuan > 0 ? 1 : 0;
    base.levelTxt = _funds363LevelTxt(base.level);
  }
  /* 跨系统只读提醒：到期应付同现金、退款摆一起，不改原账。 */
  var refundItem = null;
  base.costs.items.forEach(function (it) {
    if (it.key === 'refund' && it.known) refundItem = it;
  });
  if (!pay) {
    base.remindTxt = '应付账暂缺，资金吃不吃紧先判不了，不凭空说没事。';
  } else if (pay.overdueCount > 0) {
    base.remindTxt = '✕ 有 ' + pay.overdueCount + ' 笔货款已经逾期、共 ' +
      _funds363Money(pay.overdueYuan) +
      '，罚息按日往上走，供应商那边也容易收紧供货' +
      (base.cashYuan == null ? ''
        : '，眼下公司现金 ' + _funds363Money(base.cashYuan)) +
      '。这里只提醒，罚息与关系仍走日常货款账，提前结清能把这一笔了结。';
  } else if (pay.due7Yuan > 0) {
    base.remindTxt = '▲ 七天内有 ' + pay.due7Count + ' 笔货款到期、共 ' +
      _funds363Money(pay.due7Yuan) +
      (base.cashYuan == null ? '，公司现金的账暂缺，先对一对现金再定'
        : '，眼下公司现金 ' + _funds363Money(base.cashYuan) +
          (pay.due7Yuan > base.cashYuan
            ? '，不够整笔付清，先想办法把现金腾出来，或给一笔申请账期'
            : '，付清之后还剩 ' +
              _funds363Money(base.cashYuan - pay.due7Yuan))) +
      (refundItem
        ? '；本月退款赔付已花 ' + _funds363Money(refundItem.amountYuan) +
          '，货款退款赶在一处，现金容易被挤住'
        : '') +
      '。这里只提醒，不改供应商关系和顾客评分。';
  } else if (pay.count > 0) {
    base.remindTxt = '● 最近一笔货款' + pay.earliest.dueTxt + '到期、' +
      _funds363Money(pay.earliest.totalYuan) +
      '，七天内没有要付的，照常把现金盯紧就是。';
  } else {
    base.remindTxt = '● 眼下没有没付清的货款，资金这一头清清爽爽。';
  }
  base.known = !!pay || base.costs.journalKnown;
  /* 两件亲手动作能不能办 */
  var st = _funds363Peek();
  var rec = st ? st.stores[String(store.id)] : null;
  var _globalLast = { lastSettleDay: 0, lastExtendDay: 0 };
  if (st) Object.keys(st.stores).forEach(function (k) {
    var r = st.stores[k];
    _globalLast.lastSettleDay = Math.max(_globalLast.lastSettleDay, r.lastSettleDay || 0);
    _globalLast.lastExtendDay = Math.max(_globalLast.lastExtendDay, r.lastExtendDay || 0);
  });
  var settleT = pay ? pay.earliest : null;
  var extendT = pay ? pay.nextOpen : null;
  var mkAction = function (cfg) {
    var lastDay = _globalLast[cfg.lastKey] || 0;
    var a = {
      kind: cfg.kind, name: cfg.name, cost: cfg.cost, costBasis: cfg.costBasis,
      target: _funds363PubPayable(cfg.target),
      can: false, why: '',
      lastDay: lastDay || null,
      lastTxt: lastDay ? _funds363Date(lastDay) : '还没办过',
      nextDay: lastDay ? lastDay + cfg.cycleDays : null,
      nextTxt: lastDay ? _funds363Date(lastDay + cfg.cycleDays) : '办完再定',
      coolUntilDay: lastDay ? lastDay + cfg.coolDays : null,
    };
    if (!operating) {
      a.why = base.store.name + '眼下没在营业，等开起来再办' + cfg.name + '。';
    } else if (!cfg.basisKnown) {
      a.why = cfg.missingWhy;
      if (cfg.noEntry) a.noEntry = true;
    } else if (lastDay && lastDay + cfg.coolDays > today) {
      a.why = '公司' + _funds363Date(lastDay) + '刚办过' + cfg.name +
        '，先缓一缓，' + _funds363Date(lastDay + cfg.coolDays) +
        '之后再看要不要办。';
      a.cooldown = true;
    } else if (cfg.cycleDays && lastDay &&
        lastDay + cfg.cycleDays > today && !cfg.urgent) {
      a.why = cfg.notDueWhy(lastDay);
      a.notDue = true;
    } else a.can = true;
    return a;
  };
  base.actions = {
    settle: mkAction({
      kind: 'settle', name: '提前结清一笔应付',
      cost: settleT ? settleT.totalYuan : 0,
      costBasis: settleT
        ? settleT.supName + '货款 ' + _funds363Money(settleT.amountYuan) +
          (settleT.penaltyYuan > 0
            ? '，另有已记罚息 ' + _funds363Money(settleT.penaltyYuan)
            : '，没有罚息') +
          '，原定' + settleT.dueTxt + '到期'
        : '没有可结清的那一笔，费用先算不了',
      target: settleT,
      lastKey: 'lastSettleDay', coolDays: P.settleCoolDays, cycleDays: 0,
      basisKnown: !!settleT,
      noEntry: !!pay && !settleT,
      missingWhy: !pay
        ? '日常货款应付的账暂缺，先把货款挂上账、看清欠哪家，再结清，不凭空花钱。'
        : '眼下没有没付清的货款，不用提前结清，等新货款挂上账再看。',
      urgent: !!(settleT && settleT.overdue),
      notDueWhy: function () { return ''; },
    }),
    extend: mkAction({
      kind: 'extend', name: '申请账期',
      cost: extendT ? _funds363ExtendFee(extendT.totalYuan) : 0,
      costBasis: extendT
        ? '按' + extendT.supName + '这笔 ' +
          _funds363Money(extendT.totalYuan) +
          ' 的千分之五计展期费，到期日往后挪 ' + P.extendDays + ' 天'
        : '没有可展期的那一笔，费用先算不了',
      target: extendT,
      lastKey: 'lastExtendDay', coolDays: P.extendCoolDays,
      cycleDays: P.extendCycleDays,
      basisKnown: !!extendT,
      noEntry: !!pay && !extendT,
      missingWhy: !pay
        ? '日常货款应付的账暂缺，先把货款挂上账、看清哪笔没到期，再申请账期，不凭空花钱。'
        : pay.count === 0
          ? '眼下没有没付清的货款，不用申请账期，等新货款挂上账再看。'
          : '没付清的货款都已经逾期，逾期的不展期，先提前结清把这一笔了结。',
      urgent: !!(extendT && extendT.dueDay <= today + 7),
      notDueWhy: function (lastDay) {
        return '上回申请账期管到' + _funds363Date(lastDay + P.extendCycleDays) +
          '，这笔又不急着到期，到期前再谈不迟，先不重复花钱。';
      },
    }),
  };
  if (st) {
    var kindTxt = { settle: '提前结清', extend: '申请账期' };
    base.entries = st.entries.filter(function (o) {
      return String(o.storeId) === String(store.id);
    }).slice(0, 6).map(function (o) {
      return {
        docNo: o.docNo, kind: o.kind, kindTxt: kindTxt[o.kind],
        amountYuan: o.amountYuan, refTxt: o.refTxt, day: o.day,
        dateTxt: _funds363Date(o.day),
        nextTxt: o.nextDay ? _funds363Date(o.nextDay) : '',
        basis: o.basis,
      };
    });
  }
  if (!base.known) {
    base.text = base.store.name +
      '应付与本月费用的账都暂缺，先不编欠款、不编费用；账记进来这里就会列出来。';
    return base;
  }
  base.text = base.store.name + '眼下' +
    (!pay ? '应付账款暂缺'
      : pay.count === 0 ? '没有没付清的货款'
      : '挂着 ' + pay.count + ' 笔应付账款、共 ' +
        _funds363Money(pay.totalYuan) +
        (pay.overdueCount
          ? '，逾期 ' + pay.overdueCount + ' 笔'
          : '，最近一笔' + pay.earliest.dueTxt + '到期')) +
    '，资金' + base.levelTxt +
    '；工资应付与税款计提没有分到门店的账、暂缺不编' +
    (base.costs.laborKnown
      ? '，本月已发工资 ' + _funds363Money(base.costs.laborYuan) + ' 只作对照'
      : '') +
    '。' + base.remindTxt +
    '结清与展期都改日常货款原账那一笔，不另记欠款，同一笔只付一回。';
  return base;
}

/* ---------- 钱出口与核对门 ---------- */
function _funds363Gate(fee, opts, what) {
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
      _funds363Money(fee) + '，没确认之前一分钱不动。',
  };
}
function _funds363GateRollback(opts) {
  try { if (typeof governanceMajorGateRollback === 'function') governanceMajorGateRollback(opts); } catch (e) {}
}
function _funds363GateCommit(opts) {
  try { if (typeof governanceMajorGateCommit === 'function') governanceMajorGateCommit(opts); } catch (e) {}
}
function _funds363Spend(store, amount, why) {
  try {
    return !!(typeof GAME !== 'undefined' && GAME.mut && GAME.mut.money &&
      typeof GAME.mut.money.spend === 'function' &&
      GAME.mut.money.spend(amount, why,
        { acct: 'misc', bizRef: { type: 'store', id: store.id }, memo: why }));
  } catch (e) { return false; }
}
function _funds363DocNo(prefix, seq, today) {
  var dt = new Date(2026, 4, 4 + (Math.floor(today) - 1));
  try { if (typeof gameDate === 'function') dt = gameDate(today); } catch (e) {}
  var ymd = dt.getFullYear() + String(dt.getMonth() + 1).padStart(2, '0') +
    String(dt.getDate()).padStart(2, '0');
  return prefix + '-' + ymd + '-' + String(seq).padStart(3, '0');
}
function _funds363Reject(reason, msg, extra) {
  var r = { ok: false, reason: reason, msg: msg };
  if (extra) Object.keys(extra).forEach(function (k) { r[k] = extra[k]; });
  _funds363Msg = msg;
  return r;
}
function _funds363NextSeq() {
  var st = _funds363Peek();
  return (st ? st.seq : 0) + 1;
}
/* 办事后把日子冻进本卡台账并留凭证（钱已真动才走到这）。 */
function _funds363Record(store, kind, docNo, amount, refTxt, nextDay, basis) {
  var st = _funds363Ensure();
  if (!st) return null;
  var today = _funds363Day();
  var seq = Math.round(_funds363Num(docNo.split('-').pop(), 0, 1000000, 0));
  st.seq = Math.max(st.seq + 1, seq);
  var key = String(store.id);
  var rec = st.stores[key] || {
    storeId: store.id, lastSettleDay: 0, lastExtendDay: 0,
    settleCount: 0, extendCount: 0, settledYuan: 0,
  };
  if (kind === 'settle') {
    rec.lastSettleDay = today; rec.settleCount++;
    rec.settledYuan += amount;
  } else {
    rec.lastExtendDay = today; rec.extendCount++;
  }
  st.stores[key] = rec;
  st.entries.unshift({
    id: 'funds363-' + seq, docNo: docNo, kind: kind,
    storeId: store.id, storeName: String(store.name || ''),
    amountYuan: amount, refTxt: refTxt, day: today,
    nextDay: nextDay, basis: basis,
  });
  _funds363Peek();
  return rec;
}
function _funds363Feed(text) {
  try {
    if (typeof feedAdd !== 'function') return;
    feedAdd('财务中心', '财务经理', text, '财务');
  } catch (e) {}
}

/* ---------- 亲手动作：提前结清 / 申请账期 ---------- */
function _funds363Do(kind, storeId, opts) {
  opts = _funds363Opts(opts);
  var P = _funds363Params;
  var today = _funds363Day();
  var isSettle = kind === 'settle';
  var name = isSettle ? '提前结清一笔应付' : '申请账期';
  if (_funds363BadId(storeId)) {
    return _funds363Reject('store',
      '没认出这是哪家店，先选一家店再办，钱一分没动。');
  }
  var store = _funds363Store(storeId);
  if (!store) {
    return _funds363Reject('store',
      '没认出这是哪家店，先选一家店再办，钱一分没动。');
  }
  var view = funds363View(store.id);
  var action = isSettle ? view.actions.settle : view.actions.extend;
  if (!action.can) {
    var reason = !view.store.operating ? 'closed'
      : action.cooldown ? 'cooldown'
      : action.notDue ? 'notdue'
      : action.noEntry ? 'noentry' : 'missing';
    return _funds363Reject(reason, action.why + '钱一分没动。',
      { cost: action.cost });
  }
  /* 目标那一笔从原账上现取，付的就是这一笔，不另造欠款。 */
  var pay = _funds363Payables(today);
  var target = pay ? (isSettle ? pay.earliest : pay.nextOpen) : null;
  if (!target) {
    return _funds363Reject('missing',
      '要办的那一笔应付眼下对不上，先刷新看看，钱一分没动。');
  }
  if (!isSettle && target.bookedDay != null &&
      target.dueDay + P.extendDays > target.bookedDay + 90) {
    return _funds363Reject('extendcap',
      '这笔货款的账期已经拉到最长了，再申请账期也挪不动，先不花这笔展期费，钱一分没动。');
  }
  var cost = isSettle ? target.totalYuan : _funds363ExtendFee(target.totalYuan);
  var cash = _funds363Cash();
  if (cash == null || cash < cost) {
    return _funds363Reject('cash', '给' + store.name + '办' + name + '要 ' +
      _funds363Money(cost) + '，公司现金眼下' +
      (cash == null ? '对不上' : '只有 ' + _funds363Money(cash)) +
      '，不够付，先缓一缓，钱一分没动。', { cost: cost });
  }
  var gate = _funds363Gate(cost, opts,
    '给' + store.name + '办' + name);
  if (gate) { _funds363Msg = gate.msg; return gate; }
  var seq = _funds363NextSeq();
  var refTxt = target.supName +
    (target.id ? '（单号 ' + target.id + '）' : '');
  var docNo, basis, why, nextDay;
  if (isSettle) {
    docNo = _funds363DocNo('ZJ', seq, today);
    nextDay = today;
    basis = store.name + '提前结清' + refTxt + '的货款：货款 ' +
      _funds363Money(target.amountYuan) +
      (target.penaltyYuan > 0
        ? '，另有已记罚息 ' + _funds363Money(target.penaltyYuan) + ' 一并付清'
        : '，没有罚息') +
      '，原定' + target.dueTxt + '到期，这回提前付清 ' +
      _funds363Money(cost) +
      '，并在日常货款原账上把这一笔销掉，到期那天不再扣第二遍。' +
      '提前付不编折扣，照账付清。';
    why = '结清单 ' + docNo + '：' + store.name + '提前结清' +
      target.supName + '货款';
  } else {
    docNo = _funds363DocNo('ZQ', seq, today);
    nextDay = target.dueDay + P.extendDays;
    basis = store.name + '给' + refTxt + '的货款申请账期：这笔 ' +
      _funds363Money(target.totalYuan) + ' 原定' + target.dueTxt +
      '到期，展期费 ' + _funds363Money(cost) + '（' + action.costBasis +
      '）现款付清，到期日往后挪到' + _funds363Date(nextDay) +
      '。挪完仍是同一笔应付，到新日子照日常货款原账付清，不另记欠款。';
    why = '展期单 ' + docNo + '：' + store.name + '给' +
      target.supName + '货款申请账期';
  }
  if (!_funds363Spend(store, cost, why)) {
    _funds363GateRollback(opts);
    return _funds363Reject('settle',
      name + '的钱没能付出去，这回没办成，钱一分没动，稍后再试。');
  }
  _funds363GateCommit(opts);
  /* 钱真动了才改原账那一笔：结清销账，展期挪到期日。 */
  if (isSettle) {
    target.entry.status = '已付';
    target.entry.paidDay = today;
    target.entry.penaltyPaid =
      Math.round(_funds363Num(target.entry.penaltyPaid, 0, 10000000, 0)) +
      target.penaltyYuan;
    target.entry.penaltyOwed = 0;
  } else {
    target.entry.dueDay = nextDay;
  }
  _funds363Record(store, kind, docNo, cost, refTxt, nextDay, basis);
  _funds363Feed(store.name + name + '办完了，花了 ' +
    _funds363Money(cost) + '（单号 ' + docNo + '），' +
    (isSettle
      ? refTxt + '的货款已付清销账。'
      : refTxt + '的货款到期日挪到' + _funds363Date(nextDay) + '。'));
  _funds363Msg = '✓ ' + name + '办完了：' + store.name + '花了 ' +
    _funds363Money(cost) + '（单号 ' + docNo + '），' +
    (isSettle
      ? refTxt + '的货款已在原账上销掉，到期那天不再扣第二遍。'
      : refTxt + '的货款到期日挪到' + _funds363Date(nextDay) +
        '，仍是同一笔应付。');
  return {
    ok: true, docNo: docNo, storeId: store.id, kind: kind,
    cost: cost, target: _funds363PubPayable(target),
    nextDay: nextDay, nextTxt: _funds363Date(nextDay),
    basis: basis, msg: _funds363Msg,
  };
}
function funds363Settle(storeId, opts) {
  return _funds363Do('settle', storeId, opts);
}
function funds363Extend(storeId, opts) {
  return _funds363Do('extend', storeId, opts);
}

/* ---------- 卡片（深玻璃、暖象牙、墨绿、黄铜金） ---------- */
function _funds363BtnStyle(active) {
  return 'min-height:44px;padding:8px 14px;margin:4px 6px 4px 0;' +
    'border-radius:10px;border:1px solid #b08d3e;cursor:pointer;' +
    (active
      ? 'background:#14532d;color:#fbf6ea;font-weight:700'
      : 'background:#fbf6ea;color:#17352b');
}
function _funds363Row(label, valueTxt, note) {
  return '<div style="display:flex;justify-content:space-between;gap:12px;' +
    'padding:5px 0;border-top:1px solid rgba(176,141,62,.35)">' +
    '<span>' + _funds363Esc(label) +
    (note ? ' <span style="opacity:.78;font-size:12px">' +
      _funds363Esc(note) + '</span>' : '') +
    '</span><span style="font-weight:600;white-space:nowrap;color:#f3d98b">' +
    _funds363Esc(valueTxt) + '</span></div>';
}
function funds363CardHTML(storeId) {
  var view = funds363View(storeId);
  var html = '<div class="funds363-card" style="' +
    'background:linear-gradient(180deg,rgba(16,37,30,.96),rgba(20,83,45,.88));' +
    'color:#fbf6ea;border:1px solid #b08d3e;border-radius:14px;' +
    'padding:14px 16px;box-shadow:0 10px 28px rgba(0,0,0,.28)">';
  html += '<div style="opacity:.88;font-size:12px">' +
    '财务经理把这家店的资金摆在桌上：挂着多少应付账款、工资与税款' +
    '记到哪一步、本月支付手续费银行费用退款赔付坏账花了多少，都在' +
    '下面。账上没记上的就写暂缺，不编欠款。提前结清与申请账期真付' +
    '钱，改的是日常货款原账那一笔，同一笔只付一回。' +
    '</div>';
  if (_funds363Msg) {
    html += '<div role="status" style="margin:6px 0">' +
      _funds363Esc(_funds363Msg) + '</div>';
  }
  if (view.stores.length > 1) {
    html += '<div style="margin:6px 0">';
    view.stores.forEach(function (s) {
      var active = !!(view.store && String(view.store.id) === String(s.id));
      html += '<button type="button" data-funds363-store="' +
        _funds363Esc(s.id) + '" aria-pressed="' +
        (active ? 'true' : 'false') + '" style="' +
        _funds363BtnStyle(active) + '">' +
        _funds363Esc(s.name) + '</button>';
    });
    html += '</div>';
  }
  if (!view.store) {
    view.missing.forEach(function (m) {
      html += '<div style="margin:6px 0">' + _funds363Esc(m) + '</div>';
    });
    html += '</div>';
    return html;
  }
  html += '<div style="margin:6px 0">' + _funds363Esc(view.text) +
    (view.cashYuan == null ? ''
      : '公司现金眼下 ' + _funds363Money(view.cashYuan) + '。') +
    '</div>';
  html += '<div style="font-weight:700;color:#f3d98b;margin-top:8px">' +
    _funds363Esc(view.store.name) + '资金账　' +
    _funds363Esc(view.levelTxt) + '</div>';
  view.rows.forEach(function (r) {
    html += _funds363Row(r.name,
      r.known ? _funds363Money(r.amountYuan) : '暂缺', r.note);
  });
  if (view.payable && view.payable.open.length) {
    html += '<div style="font-weight:700;color:#f3d98b;margin-top:8px">' +
      '没付清的货款</div>';
    view.payable.open.forEach(function (o) {
      html += _funds363Row(o.supName,
        _funds363Money(o.totalYuan),
        (o.overdue ? '✕ 已逾期，' : '● ') + o.dueTxt + '到期' +
          (o.penaltyYuan > 0
            ? '，含罚息 ' + _funds363Money(o.penaltyYuan) : ''));
    });
  }
  html += '<div style="opacity:.78;font-size:12px;margin:3px 0">' +
    '应付账款是全公司共用账、没分到店，不硬摊到这家店头上；工资已' +
    '发与税款已缴只作对照，不冒充还欠多少；这张卡办的结清与展期单' +
    '列在下方台账。</div>';
  html += '<div style="font-weight:700;color:#f3d98b;margin-top:8px">' +
    '资金提醒</div>';
  html += '<div style="margin:3px 0">' + _funds363Esc(view.remindTxt) + '</div>';
  var acts = [view.actions.settle, view.actions.extend];
  html += '<div style="margin:6px 0">';
  acts.forEach(function (a) {
    if (a.can) {
      html += '<button type="button" data-funds363-' +
        (a.kind === 'settle' ? 'settle' : 'extend') + '="1" style="' +
        _funds363BtnStyle(false) + '">' + a.name + ' · ' +
        _funds363Money(a.cost) + '</button>';
    }
  });
  html += '</div>';
  acts.forEach(function (a) {
    html += '<div style="opacity:.85;font-size:12px;margin:2px 0">' +
      _funds363Esc(a.name + '：上回' + a.lastTxt +
        (a.lastDay && a.nextDay ? '，下回' + a.nextTxt + '到期' : '') +
        '，费用' + a.costBasis + '。' + (a.can ? '' : a.why)) + '</div>';
  });
  view.missing.forEach(function (m) {
    html += '<div style="opacity:.78;font-size:12px;margin:4px 0">' +
      _funds363Esc(m) + '</div>';
  });
  if (view.entries.length) {
    html += '<div style="font-weight:700;color:#f3d98b;margin-top:8px">' +
      '这家店的资金台账</div>';
    view.entries.forEach(function (o) {
      html += _funds363Row(o.dateTxt + ' · ' + o.docNo,
        o.kindTxt + ' ' + _funds363Money(o.amountYuan),
        '已付清' + (o.refTxt ? '，' + o.refTxt : '') +
          (o.kind === 'extend' && o.nextTxt
            ? '，到期日挪到' + o.nextTxt : ''));
    });
  }
  html += '</div>';
  return html;
}
function funds363Bind(box, rerender) {
  if (!box || !box.querySelectorAll) return;
  var draw = (typeof rerender === 'function') ? rerender
    : function () {
        if (box) {
          box.innerHTML = funds363CardHTML(_funds363SelStore);
          funds363Bind(box);
        }
      };
  var bindAll = function (sel, fn) {
    box.querySelectorAll(sel).forEach(function (b) {
      if (b._funds363Bound) return; /* 同一按钮绑两次会点一次办两遍 */
      b._funds363Bound = true;
      b.addEventListener('click', function () { fn(b); });
    });
  };
  bindAll('[data-funds363-store]', function (b) {
    _funds363SelStore = b.getAttribute('data-funds363-store');
    draw();
  });
  var act = function (attr, fn) {
    bindAll('[' + attr + ']', function () {
      var view = funds363View(_funds363SelStore);
      if (view.store) {
        var r = fn(view.store.id);
        if (r && !r.ok && r.needFounderConfirm &&
            typeof confirm === 'function' && confirm(r.msg)) {
          fn(view.store.id, { founderConfirmed: true });
        }
      }
      draw();
    });
  };
  act('data-funds363-settle', function (sid, opts) {
    return funds363Settle(sid, opts);
  });
  act('data-funds363-extend', function (sid, opts) {
    return funds363Extend(sid, opts);
  });
}
/* 总部总览挂载：整张卡摆到眼前，选店办事后重画。 */
function funds363Mount(el, storeId, rerender) {
  if (!el || typeof document === 'undefined' || !document.createElement) return false;
  if (storeId != null && storeId !== '') _funds363SelStore = storeId;
  var card = document.createElement('div');
  card.className = 'miniCard glass';
  card.style.marginBottom = '12px';
  card.innerHTML = '<h4>门店资金结算</h4><div id="funds363Box"></div>';
  el.appendChild(card);
  var box = card.querySelector ? card.querySelector('#funds363Box') : null;
  if (!box) return false;
  var draw = function () {
    box.innerHTML = funds363CardHTML(_funds363SelStore);
    funds363Bind(box, typeof rerender === 'function' ? rerender : draw);
  };
  draw();
  return true;
}
/* ================= 门店资金结算结束 v3.63 ================= */
