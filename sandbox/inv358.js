/* ================= 门店库存与损耗（sandbox/inv358.js）v3.58 =================
 * 六套门店运营账的第二套先落到一家店眼前：老板选一家店，
 * 看这家店在售菜最吃哪几味料、仓里还剩多少、按现在的日耗
 * 能供几天，再把这味料的批次按先来后到摆开——哪批先进仓、
 * 保质到哪天、哪批临期或已过期、出库先用哪批——亲手盘点
 * 一遍对账面与实盘，临期过期的批次亲手报废登记。
 *
 * 读数从哪来（只读现账，不另造一本）：
 *   - 主要食材读在售菜单的配方（与门店采购单同一读法）；
 *     菜单或配方读不到就明说暂缺，不编食材单。
 *   - 仓里现有量与日耗读库存账那一行（全公司共用一仓，
 *     卡上明说账面是仓里现有量）；行情价读 dishInvUnitPrice，
 *     读不到退回常价表并标明，都读不到就明说暂缺、货值
 *     先算不了。保质天数与平日损耗率读供应链现行规矩
 *     （EXPIRY_OPS_PARAMS / SCMOPS_SHRINK 守卫读），读不到
 *     用同值兜底；表上没有的食材保质期明说暂缺、临期先
 *     判不了，也不许报废。
 *   - 批次只认两处真实来历：一是这家店下过的采购单
 *     （cross.supply356 已到货的单子，单号、到货日子、订
 *     量、单价都是现账），二是仓里现有这批还没分批登记
 *     的货（入仓日子暂缺，排在最先出库，临期量照现行规
 *     矩算：现有量减去保质期内按日耗卖得完的那部分）。
 *     没有采购单批次时只摆仓里这批，不编批次号和入仓日。
 *   - 先进先出：批次按入仓日子从早到晚排，仓里未分批的
 *     排最先；每批按日耗推算轮到它用完是哪天，推算明说
 *     是按日耗估的。加工损耗率摆平日损耗率现账，另把本
 *     卡已记的盘亏与报废量摆出来对照，不另造实际损耗。
 *
 * 钱只记账、不扣现金，防双计（本卡的钱出口论证）：
 *   - 食材的钱在采购下单时已经现款付清（门店采购单与中
 *     央厨房采购同科目），门店日结的食材钱也已有自己的
 *     出口；盘亏和报废是已经付过钱的货没了，再从公司现
 *     金扣一遍货值，就是同一批货付两次钱。所以本卡只记
 *     损耗台账与凭证（单号、来源、依据、日子、量与货
 *     值），现金一分不动，卡上明说。货值只用来让老板看
 *     清亏了多少，不进现金账、不进日结。
 *   - 报废与盘点真动仓里现有量：报废多少就从库存账那一
 *     行真扣多少（菜品那边同步的那份一并扣，同一批货只
 *     扣一遍），临期量随之变小，供应链那边同一批货不会
 *     再被处置一遍；盘点后账面改成实盘数。盘盈只把账面
 *     改对，不加现金。
 *   - 拒绝零副作用：假店、没这味料、保质期暂缺、批次不
 *     临期也不过期、同一批报废过且已无临期量、实盘写负
 *     数或大得离谱、同一家店同一味料今天已经盘过，一律
 *     整笔不动——不扣仓、不落键、不留半张凭证。
 * 状态挂 GAME.state.cross.inv358（随全量克隆进存档，存档
 * 格式仍为 1），懒种子：只看卡、选店选料都不落键，第一次
 * 真盘点或真报废才落键；旧档没有这一格照常打开，开局零
 * 变化。读档清洗只认白名单字段，原型键和多余格子写不进
 * 来，盘点冷却与已报废量另存小账不靠凭证清单。文案只
 * 写游戏世界的事，日期一
 * 律年月日，按钮不小于 44px，状态带字带形不只靠颜色。
 *
 * 集成（集成组）接线点：
 *   - 拼版清单加本文件一块，并同步 twin 仓库 sandbox/
 *     镜像再拼版；排在 supply356.js 之后最好（采购单批次
 *     读得到），不在场也守卫降级、只摆仓里这批。
 *   - 界面：总部总览挂 inv358Mount(el) 一行（自带选店、
 *     选料、盘点与报废）；或摆 inv358CardHTML(店id) 后
 *     inv358Bind(box, 重画函数) 绑按钮。只读数据调
 *     inv358View(店id, 食材名)，盘点调
 *     inv358Count(店id, 食材名, 实盘量)，报废调
 *     inv358Scrap(店id, 食材名, 批次id)。
 *   - 日界：不需要。临期与过期都是看卡时按日子现算。
 *   - 读档后调 inv358Restore(存档里的 cross.inv358，旧档
 *     传 undefined 清残留）。
 * 函数名查重：inv358 / _inv358 前缀在 sandbox 内无重名
 * （2026-12-16 grep 核过，node_modules 除外）。 */
var _inv358Params = {
  topInv: 4,        /* 主要食材摆前这么多味 */
  entryCap: 80,     /* 损耗台账留最近这么多张凭证 */
  maxQty: 1000000,  /* 一批货量到顶，坏账不毒读数 */
};
/* 保质天数兜底（与供应链现行规矩同值，读得到时以那边为准） */
var _inv358ShelfFallback = {
  '青菜（时令）': 2, '五花肉（冷鲜）': 3, '鸡蛋': 14, '冻品虾仁': 90,
  '食用油（大豆）': 180, '面粉（高筋）': 90, '大米（东北）': 180,
  '辣椒（干）': 180, '花椒': 180, '鸡精/调味包': 90,
};
/* 平日损耗率兜底（与供应链现行规矩同值，读得到时以那边为准） */
var _inv358ShrinkFallback = {
  '青菜（时令）': 0.035, '五花肉（冷鲜）': 0.02, '鸡蛋': 0.015,
  '冻品虾仁': 0.01, '大米（东北）': 0.006, '面粉（高筋）': 0.006,
  '食用油（大豆）': 0.004, '辣椒（干）': 0.008, '花椒': 0.008,
  '鸡精/调味包': 0.005,
};
var _inv358SelStore = null;  /* 卡上点选的门店，只存页面变量 */
var _inv358SelInv = '';      /* 卡上点选的食材，只存页面变量 */
var _inv358Msg = '';

/* ---------- 小工具 ---------- */
function _inv358Esc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
  });
}
function _inv358Num(v, lo, hi, dft) {
  var n = +v;
  if (!isFinite(n)) return dft;
  return Math.max(lo, Math.min(hi, n));
}
function _inv358Round1(n) { return Math.round((+n || 0) * 10) / 10; }
function _inv358Round2(n) { return Math.round((+n || 0) * 100) / 100; }
function _inv358BadId(id) {
  return id == null || id === '' || id === '__proto__' ||
    id === 'constructor' || id === 'prototype';
}
/* 店号只认短字符串或有限数字，对象数组塞进来一律不认。 */
function _inv358OkStoreId(id) {
  if (typeof id === 'number') return isFinite(id);
  return typeof id === 'string' && id.length > 0 && id.length <= 64 &&
    !_inv358BadId(id);
}
function _inv358Day() {
  try { return Math.floor(GAME.state.time.day); } catch (e) {}
  try { return (typeof gDay !== 'undefined' && isFinite(+gDay)) ? Math.floor(+gDay) : 214; }
  catch (e) { return 214; }
}
function _inv358Date(day) {
  try { if (typeof fmtDate === 'function') return fmtDate(day); } catch (e) {}
  var dt = new Date(2026, 4, 4 + (Math.floor(day) - 1));
  return dt.getFullYear() + '年' + (dt.getMonth() + 1) + '月' + dt.getDate() + '日';
}
function _inv358Money(yuan) {
  var n = Math.round(+yuan || 0);
  return (n < 0 ? '-¥' : '¥') + Math.abs(n).toLocaleString('zh-CN');
}
function _inv358Price(yuan) {
  return '¥' + _inv358Round2(yuan).toLocaleString('zh-CN',
    { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}
function _inv358QtyTxt(q) {
  var n = _inv358Round1(q);
  return (n % 1 ? n.toLocaleString('zh-CN') : Math.round(n).toLocaleString('zh-CN'));
}

/* ---------- 状态：懒种子只看不落键、坏档清洗 ---------- */
function _inv358HasState() {
  try {
    return !!(typeof GAME !== 'undefined' && GAME.state && GAME.state.cross &&
      GAME.state.cross.inv358 &&
      typeof GAME.state.cross.inv358 === 'object' &&
      !Array.isArray(GAME.state.cross.inv358));
  } catch (e) { return false; }
}
function _inv358Blank(today) {
  return { v: 1, seq: 0, engagedDay: today, entries: [],
    counts: {}, scrapped: {} };
}
/* 坏档清洗：只认白名单字段，货值按量与单价重算对平，未来
 * 日子收回今天，原型键和多余格子一律丢掉。只清洗已有状
 * 态，不给旧档添格。 */
function _inv358Clean(st) {
  if (!st || typeof st !== 'object' || Array.isArray(st)) return null;
  var today = _inv358Day();
  var seen = Object.create(null);
  var entries = [];
  /* 全量验真、去重、排序后再截 entryCap：不先截一段，
   * 免得前面堆假记录把后面的真记录挤掉。 */
  (Array.isArray(st.entries) ? st.entries : []).forEach(function (o) {
    if (!o || typeof o !== 'object' || Array.isArray(o)) return;
    var docNo = String(o.docNo || '').slice(0, 32);
    var inv = String(o.inv || '').slice(0, 40);
    var kind = (o.kind === 'count' || o.kind === 'scrap') ? o.kind : '';
    if (!docNo || !inv || !kind || seen[docNo] || !_inv358OkStoreId(o.storeId)) return;
    seen[docNo] = true;
    var qty = _inv358Round1(_inv358Num(o.qty, 0, _inv358Params.maxQty, 0));
    var unit = _inv358Round2(_inv358Num(o.unitPrice, 0, 100000, 0));
    entries.push({
      id: String(o.id || docNo).slice(0, 32), docNo: docNo, kind: kind,
      storeId: o.storeId,
      storeName: String(o.storeName || '').slice(0, 40),
      inv: inv,
      batchId: String(o.batchId || '').slice(0, 80),
      batchTxt: String(o.batchTxt || '').slice(0, 80),
      bookQty: _inv358Round1(_inv358Num(o.bookQty, 0, _inv358Params.maxQty, 0)),
      actualQty: _inv358Round1(_inv358Num(o.actualQty, 0, _inv358Params.maxQty, 0)),
      qty: qty,
      diffQty: _inv358Round1(_inv358Num(o.diffQty,
        -_inv358Params.maxQty, _inv358Params.maxQty, 0)),
      unitPrice: unit,
      valueYuan: Math.round(qty * unit),
      day: Math.min(today, Math.round(_inv358Num(o.day, 0, 100000, 0))),
      basis: String(o.basis || '').slice(0, 220),
    });
  });
  entries.sort(function (a, b) {
    if (b.day !== a.day) return b.day - a.day;
    var sa = /-(\d+)$/.exec(a.docNo), sb = /-(\d+)$/.exec(b.docNo);
    return (sb ? +sb[1] : 0) - (sa ? +sa[1] : 0);
  });
  if (entries.length > _inv358Params.entryCap) {
    entries = entries.slice(0, _inv358Params.entryCap);
  }
  var seqSeen = 0;
  entries.forEach(function (o) {
    var m = /-(\d+)$/.exec(o.docNo);
    if (m) seqSeen = Math.max(seqSeen, +m[1]);
  });
  /* 盘点冷却与已报废量另存小账，不靠凭证清单记：凭证只留
   * 最近八十张，靠它记冷却与报废量，旧凭证被新凭证挤掉
   * 后同一天能重盘、同一批能再报废一遍真扣仓。旧档没有
   * 这两格，从凭证里重建；新档以小账为准、凭证只作下限。 */
  /* 小账在场就以小账为准，凭证不再抬高它：单塞一条假
   * 凭证报废不了任何一批、也设不了盘点冷却。旧档没有
   * 小账，才从凭证重建一次。盘点冷却记公司一本：仓里
   * 是全公司共用一仓，换家店同日再盘同一味料也算重复
   * 盘，旧档按店记的键归到公司键上。 */
  var hasCounts = !!(st.counts && typeof st.counts === 'object' &&
    !Array.isArray(st.counts));
  var hasScrapped = !!(st.scrapped && typeof st.scrapped === 'object' &&
    !Array.isArray(st.scrapped));
  var counts = {};
  var rawCounts = hasCounts ? st.counts : {};
  Object.keys(rawCounts).slice(0, 2000).forEach(function (k) {
    if (k.length > 120 || k.indexOf('|') < 1 || _inv358BadId(k)) return;
    var ck = '*|' + k.slice(k.indexOf('|') + 1);
    if (!counts[ck] && Object.keys(counts).length >= 1000) return;
    var d = Math.round(_inv358Num(rawCounts[k], 0, 100000, 0));
    if (d > 0) {
      d = Math.min(today, d);
      counts[k] = Math.max(counts[k] || 0, d); /* 旧按店键留着认 */
      counts[ck] = Math.max(counts[ck] || 0, d);
    }
  });
  var scrapped = {};
  var rawScrapped = hasScrapped ? st.scrapped : {};
  Object.keys(rawScrapped).slice(0, 2000).forEach(function (k) {
    if (Object.keys(scrapped).length >= 500 || k.length > 120 ||
        _inv358BadId(k)) return;
    var q = _inv358Round1(_inv358Num(rawScrapped[k], 0,
      _inv358Params.maxQty, 0));
    if (q > 0) scrapped[k] = q;
  });
  if (!hasCounts || !hasScrapped) {
    var entryScrapSum = {};
    entries.forEach(function (o) {
      if (o.kind === 'count' && !hasCounts) {
        var ck = '*|' + o.inv;
        if (o.day > 0 && !(counts[ck] >= o.day) &&
            Object.keys(counts).length < 1000) counts[ck] = o.day;
      } else if (o.kind === 'scrap' && !hasScrapped && o.batchId &&
          o.batchId.indexOf('pool|') !== 0) {
        entryScrapSum[o.batchId] =
          _inv358Round1((entryScrapSum[o.batchId] || 0) + o.qty);
      }
    });
    Object.keys(entryScrapSum).forEach(function (k) {
      if (!scrapped[k] && Object.keys(scrapped).length >= 500) return;
      scrapped[k] = Math.min(_inv358Params.maxQty,
        Math.max(scrapped[k] || 0, entryScrapSum[k]));
    });
  }
  return {
    v: 1,
    seq: Math.max(seqSeen, Math.round(_inv358Num(st.seq, 0, 1000000, entries.length))),
    engagedDay: Math.min(today, Math.round(_inv358Num(st.engagedDay, 0, 100000, 0))),
    entries: entries, counts: counts, scrapped: scrapped,
  };
}
function _inv358Peek() {
  if (!_inv358HasState()) return null;
  try {
    var clean = _inv358Clean(GAME.state.cross.inv358);
    if (clean) GAME.state.cross.inv358 = clean;
    return clean;
  } catch (e) { return null; }
}
function _inv358Ensure() {
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return null;
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object' ||
      Array.isArray(GAME.state.cross)) {
    GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  if (!_inv358HasState()) GAME.state.cross.inv358 = _inv358Blank(_inv358Day());
  return _inv358Peek();
}
/* 读档后以存档为准：传存档里的 inv358，旧档传 undefined
 * 删掉残留，不串档。 */
function inv358Restore(saved) {
  if (arguments.length === 0) return _inv358Peek();
  _inv358Msg = ''; _inv358SelStore = null; _inv358SelInv = '';
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return null;
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object' ||
      Array.isArray(GAME.state.cross)) {
    GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  if (saved && typeof saved === 'object' && !Array.isArray(saved)) {
    GAME.state.cross.inv358 = _inv358Clean(JSON.parse(JSON.stringify(saved)));
  } else {
    delete GAME.state.cross.inv358;
  }
  return _inv358Peek();
}

/* ---------- 读现账（只读，不落键、不改原账） ---------- */
function _inv358Stores() {
  try {
    var list = (typeof GAME !== 'undefined' && GAME.state && GAME.state.stores)
      ? GAME.state.stores.list : null;
    return Array.isArray(list)
      ? list.filter(function (s) { return s && !_inv358BadId(s.id); }) : [];
  } catch (e) { return []; }
}
function _inv358Store(storeId) {
  var list = _inv358Stores();
  if (storeId == null || storeId === '') {
    var found = null;
    list.forEach(function (s) {
      if (String(s.id) === String(_inv358SelStore)) found = s;
    });
    return found || list[0] || null;
  }
  var hit = null;
  list.forEach(function (s) { if (String(s.id) === String(storeId)) hit = s; });
  return hit;
}
/* 行情价：先读城里行情账，读不到退回常价表并标明。 */
function _inv358Spot(inv, today) {
  try {
    if (typeof dishInvUnitPrice === 'function') {
      var p = +dishInvUnitPrice(inv, today);
      if (isFinite(p) && p > 0) {
        return { price: _inv358Round2(Math.min(100000, p)), src: '行情' };
      }
    }
  } catch (e) {}
  try {
    if (typeof SCMOPS_PRICE !== 'undefined' && SCMOPS_PRICE &&
        +SCMOPS_PRICE[inv] > 0) {
      return { price: _inv358Round2(Math.min(100000, +SCMOPS_PRICE[inv])), src: '常价' };
    }
  } catch (e) {}
  return { price: 0, src: '' };
}
function _inv358Shelf(inv) {
  try {
    if (typeof EXPIRY_OPS_PARAMS !== 'undefined' && EXPIRY_OPS_PARAMS &&
        EXPIRY_OPS_PARAMS.shelfDays && +EXPIRY_OPS_PARAMS.shelfDays[inv] > 0) {
      return Math.round(+EXPIRY_OPS_PARAMS.shelfDays[inv]);
    }
  } catch (e) {}
  var s = _inv358ShelfFallback[inv];
  return (isFinite(+s) && +s > 0) ? Math.round(+s) : null;
}
function _inv358Shrink(inv) {
  try {
    if (typeof SCMOPS_SHRINK !== 'undefined' && SCMOPS_SHRINK &&
        isFinite(+SCMOPS_SHRINK[inv]) && +SCMOPS_SHRINK[inv] >= 0) {
      return +SCMOPS_SHRINK[inv];
    }
  } catch (e) {}
  var r = _inv358ShrinkFallback[inv];
  return (isFinite(+r) && +r >= 0) ? +r : null;
}
/* 库存账那一行：[食材名, 现有量, 日耗, 可供天数, 状态]，
 * 也认对象行。负数是坏账，不摆。 */
function _inv358StockRow(inv) {
  try {
    var items = (typeof GAME !== 'undefined' && GAME.state && GAME.state.inventory)
      ? GAME.state.inventory.items : null;
    if (!Array.isArray(items)) return null;
    for (var i = 0; i < items.length; i++) {
      var row = items[i];
      if (Array.isArray(row)) {
        if (row[0] !== inv) continue;
        if (/^\s*-/.test(String(row[1] == null ? '' : row[1])) ||
            /^\s*-/.test(String(row[2] == null ? '' : row[2]))) return null;
        var qm = String(row[1] == null ? '' : row[1]).match(/[\d,]+(?:\.\d+)?/);
        var dm = String(row[2] == null ? '' : row[2]).match(/[\d,]+(?:\.\d+)?/);
        return {
          qty: qm ? Math.min(_inv358Params.maxQty, +qm[0].replace(/,/g, '')) : null,
          dailyUse: dm ? Math.min(100000, +dm[0].replace(/,/g, '')) : null,
          unit: qm ? String(row[1]).replace(/[\d,]+(?:\.\d+)?/, '').trim() : '',
          status: String(row[4] || ''), row: row,
        };
      }
      if (row && typeof row === 'object' && row.name === inv) {
        return {
          qty: isFinite(+row.qty)
            ? Math.min(_inv358Params.maxQty, Math.max(0, +row.qty)) : null,
          dailyUse: isFinite(+row.daily)
            ? Math.min(100000, Math.max(0, +row.daily)) : null,
          unit: String(row.unit || ''), status: String(row.status || ''),
          row: row,
        };
      }
    }
  } catch (e) {}
  return null;
}
/* 主要食材：在售菜配方里用得最凶、占钱最多的几味。 */
function _inv358MainInv(today) {
  var out = { list: [], missing: '' };
  var st = null;
  try { st = (typeof GAME !== 'undefined' && GAME.state) ? GAME.state.dishes : null; }
  catch (e) { st = null; }
  if (!st || !Array.isArray(st.menu) || !Array.isArray(st.library)) {
    out.missing = '在售菜单和配方还没对上，主要食材暂缺，这家店主要吃哪几味料先看不了；菜单定下来这里就会列出来。';
    return out;
  }
  var byId = Object.create(null);
  st.library.forEach(function (d) { if (d && d.id != null) byId[d.id] = d; });
  var agg = Object.create(null);
  var dishCount = 0;
  st.menu.forEach(function (id) {
    var dish = byId[id];
    if (!dish || !Array.isArray(dish.recipe)) return;
    dishCount += 1;
    dish.recipe.forEach(function (r) {
      if (!r || !r.inv || !(+r.qty > 0)) return;
      var a = agg[r.inv] || (agg[r.inv] = { inv: String(r.inv), perRoundQty: 0, dishes: 0 });
      a.perRoundQty = _inv358Round2(a.perRoundQty + Math.min(1000, +r.qty));
      a.dishes += 1;
    });
  });
  if (!dishCount || !Object.keys(agg).length) {
    out.missing = '在售菜还没配上配方，主要食材暂缺，先不编单子。';
    return out;
  }
  out.list = Object.keys(agg).map(function (k) {
    var a = agg[k];
    var spot = _inv358Spot(a.inv, today);
    var stock = _inv358StockRow(a.inv);
    return {
      inv: a.inv, dishes: a.dishes, perRoundQty: a.perRoundQty,
      price: spot.price > 0 ? spot.price : null, priceSrc: spot.src,
      stockQty: stock ? stock.qty : null,
      dailyUse: (stock && stock.dailyUse > 0) ? stock.dailyUse : null,
      stockStatus: stock ? stock.status : '',
      weight: a.perRoundQty * (spot.price > 0 ? spot.price : 1),
    };
  }).sort(function (x, y) { return y.weight - x.weight; })
    .slice(0, _inv358Params.topInv);
  out.list.forEach(function (x) { delete x.weight; });
  return out;
}
/* 临期提醒线：保质越短提醒越早。 */
function _inv358WarnDays(shelf) {
  if (!shelf) return 0;
  return shelf <= 3 ? 1 : shelf <= 14 ? 3 : 7;
}
/* 这家店下过、已到货的采购单批次（只窥视现账，不落键）。 */
function _inv358SupplyBatches(storeId, inv, today) {
  var out = [];
  try {
    var sup = (typeof GAME !== 'undefined' && GAME.state && GAME.state.cross)
      ? GAME.state.cross.supply356 : null;
    var orders = (sup && Array.isArray(sup.orders)) ? sup.orders.slice(0, 2000) : [];
    orders.forEach(function (o) {
      if (!o || String(o.storeId) !== String(storeId) || o.inv !== inv) return;
      var arrive = Math.round(+o.arriveDay);
      if (!isFinite(arrive) || arrive > today) return; /* 还没到货不算仓里批次 */
      arrive = Math.max(today - 3650, arrive); /* 远古日子收回界内，日期不写坏 */
      if (!(+o.qty > 0)) return;
      out.push({
        id: 'sup|' + String(o.docNo || o.id || '').slice(0, 40),
        src: 'supply', docNo: String(o.docNo || '').slice(0, 40),
        supName: String(o.supName || '').slice(0, 40),
        inDay: arrive, qty: Math.min(_inv358Params.maxQty, +o.qty),
        unitPrice: _inv358Round2(_inv358Num(o.unitPrice, 0, 100000, 0)),
      });
    });
  } catch (e) {}
  out.sort(function (a, b) { return a.inDay - b.inDay; });
  /* 采购单重号时批次号依次加尾巴分开，与食材档案那张
   * 卡照同一顺序认同一批，两单同号不串成一批处置。 */
  var seenBatch = Object.create(null);
  out.forEach(function (b) {
    var n = (seenBatch[b.id] || 0) + 1;
    seenBatch[b.id] = n;
    if (n > 1) b.id = b.id + '#' + n;
  });
  return out;
}
/* 已报废量读小账（清洗时已与凭证对平）：同一批报废过
 * 多少，这里扣多少，凭证被挤掉也不恢复。 */
function _inv358ScrappedByBatch(st) {
  var map = Object.create(null);
  var put = function (k, q) {
    if (!k || String(k).indexOf('pool|') === 0) return;
    q = +q;
    if (isFinite(q) && q > 0) {
      map[k] = Math.max(map[k] || 0,
        Math.min(_inv358Params.maxQty, _inv358Round1(q)));
    }
  };
  if (st && st.scrapped) {
    Object.keys(st.scrapped).forEach(function (k) { put(k, st.scrapped[k]); });
  }
  /* 食材档案那张卡领走报损过的同一批，这里认它的已处
   * 置小账，两卡共用一本处置账，同一批不在两处重复报
   * 废真扣仓。旧档那边没有小账，才照它的记录重建。 */
  try {
    var cross = (typeof GAME !== 'undefined' && GAME.state)
      ? GAME.state.cross : null;
    var ing = cross && cross.ingredient380 &&
      typeof cross.ingredient380 === 'object' &&
      !Array.isArray(cross.ingredient380) ? cross.ingredient380 : null;
    if (ing && ing.disposed && typeof ing.disposed === 'object' &&
        !Array.isArray(ing.disposed)) {
      Object.keys(ing.disposed).slice(0, 1000).forEach(function (k) {
        put(k, ing.disposed[k]);
      });
    } else if (ing && Array.isArray(ing.entries)) {
      var sum = Object.create(null);
      ing.entries.forEach(function (e) {
        if (e && e.batchId && e.batchId.indexOf('pool|') !== 0) {
          sum[e.batchId] =
            _inv358Round1((sum[e.batchId] || 0) + (+e.qty || 0));
        }
      });
      Object.keys(sum).forEach(function (k) { put(k, sum[k]); });
    }
  } catch (e) {}
  return map;
}
/* 批次摆法（先进先出）：仓里未分批的排最先，其后采购单批次
 * 按到货日子从早到晚；每批按日耗推算用完日子与临期量。 */
function _inv358Batches(store, inv, main, stock, st, today) {
  var shelf = _inv358Shelf(inv);
  var daily = (stock && stock.dailyUse > 0) ? stock.dailyUse : null;
  var spot = _inv358Spot(inv, today);
  var scrapped = _inv358ScrappedByBatch(st);
  var raw = [];
  var supply = _inv358SupplyBatches(store.id, inv, today);
  if (supply.length) {
    supply.forEach(function (b) { raw.push(b); });
  } else if (stock && stock.qty != null) {
    raw.push({
      id: 'pool|' + String(store.id) + '|' + inv, src: 'pool',
      docNo: '', supName: '', inDay: null,
      qty: Math.min(_inv358Params.maxQty, stock.qty),
      unitPrice: spot.price,
    });
  }
  var cumBefore = 0;
  return raw.map(function (b, idx) {
    /* 仓里未分批这批的量就是仓里现有量，报废时已真扣过，
     * 这里再减已报废量就是同一批扣两遍、剩量写少。 */
    var gone = b.src === 'pool' ? 0 : (scrapped[b.id] || 0);
    var remain = Math.max(0, _inv358Round1(b.qty - gone));
    var expiryDay = (b.inDay != null && shelf) ? b.inDay + shelf : null;
    var daysLeft = expiryDay != null ? expiryDay - today : null;
    var finishDay = (daily && remain > 0)
      ? today + Math.ceil((cumBefore + remain) / daily) : null;
    var atRisk = 0;
    if (remain > 0 && shelf) {
      if (b.src === 'pool') {
        /* 仓里这批临期量照现行规矩：保质期内卖不完的那部分 */
        atRisk = daily
          ? Math.max(0, _inv358Round1(remain - daily * shelf)) : 0;
      } else if (daysLeft != null && daysLeft < 0) {
        atRisk = remain; /* 已过期，整批不能用 */
      } else if (daily && finishDay != null && expiryDay != null &&
          finishDay > expiryDay) {
        atRisk = Math.min(remain,
          _inv358Round1((finishDay - expiryDay) * daily));
      } else if (!daily && daysLeft != null &&
          daysLeft <= _inv358WarnDays(shelf)) {
        atRisk = remain; /* 日耗暂缺，临期这批先按整批提醒 */
      }
    }
    atRisk = Math.min(remain, _inv358Round1(atRisk));
    var status, statusTxt;
    if (!shelf) {
      status = 'unknown';
      statusTxt = '? 保质期暂缺，临期先判不了';
    } else if (remain <= 0) {
      status = 'gone';
      statusTxt = '● 这批已经处置完';
    } else if (daysLeft != null && daysLeft < 0) {
      status = 'expired';
      statusTxt = '✕ 已过期 ' + (-daysLeft) + ' 天，不能上桌';
    } else if (atRisk > 0 || (daysLeft != null &&
        daysLeft <= _inv358WarnDays(shelf))) {
      status = 'near';
      statusTxt = '▲ 临期' + (daysLeft != null
        ? '，还剩 ' + daysLeft + ' 天到期' : '，保质期内卖不完');
    } else {
      status = 'ok';
      statusTxt = '● 还新鲜' + (daysLeft != null ? '，还剩 ' + daysLeft + ' 天' : '');
    }
    var out = {
      id: b.id, src: b.src, fifoOrder: idx + 1,
      fifoTxt: idx === 0 ? '先出这批' : '第 ' + (idx + 1) + ' 批出',
      docNo: b.docNo, supName: b.supName,
      inDay: b.inDay, inTxt: b.inDay != null ? _inv358Date(b.inDay) : '入仓日子暂缺',
      shelfDays: shelf,
      expiryDay: expiryDay,
      expiryTxt: expiryDay != null ? _inv358Date(expiryDay)
        : (shelf ? '入仓日子暂缺，到期日算不了' : '保质期暂缺'),
      daysLeft: daysLeft,
      qty: _inv358Round1(b.qty), scrappedQty: gone, remainQty: remain,
      atRiskQty: atRisk,
      unitPrice: b.unitPrice > 0 ? b.unitPrice : (spot.price || null),
      atRiskValueYuan: (b.unitPrice > 0 || spot.price > 0)
        ? Math.round(atRisk * (b.unitPrice > 0 ? b.unitPrice : spot.price)) : null,
      finishTxt: finishDay != null ? _inv358Date(finishDay) : '',
      status: status, statusTxt: statusTxt,
      canScrap: atRisk > 0 && (status === 'near' || status === 'expired'),
    };
    /* 先进先出的排队只累还能用的批次：过期批不能上桌，
     * 不占后面的量，也不把后面批次的临期量抬高。 */
    if (!(daysLeft != null && daysLeft < 0)) {
      cumBefore = _inv358Round1(cumBefore + remain);
    }
    return out;
  });
}

/* ---------- 库存视图（只看不落键） ---------- */
function inv358View(storeId, invName) {
  var today = _inv358Day();
  var store = _inv358Store(storeId);
  var base = {
    known: false, day: today, dateTxt: _inv358Date(today),
    store: null, stores: _inv358Stores().map(function (s) {
      return { id: s.id, name: String(s.name || '没名字的店') };
    }),
    mainInv: [], selInv: '', batches: [], entries: [],
    bookQty: null, dailyUse: null, coverDays: null,
    shelfDays: null, shrinkRate: null, shrinkTxt: '',
    price: null, priceSrc: '', lastCount: null,
    lossQty: 0, lossValueYuan: 0, missing: [], text: '',
  };
  if (!store) {
    base.text = (storeId != null && storeId !== '')
      ? '没认出这是哪家店，先从门店清单里选一家再看库存。'
      : '眼下还没有门店，等第一家店开起来再看库存。';
    base.missing.push(base.text);
    return base;
  }
  base.store = { id: store.id, name: String(store.name || '没名字的店'),
    city: String(store.city || ''), kind: String(store.kind || '') };
  var main = _inv358MainInv(today);
  base.mainInv = main.list;
  if (main.missing) base.missing.push(main.missing);
  var sel = null;
  var wantInv = invName || _inv358SelInv;
  main.list.forEach(function (m) { if (m.inv === wantInv) sel = m; });
  if (!sel) sel = main.list[0] || null;
  var st = _inv358Peek();
  if (st) {
    base.entries = st.entries.filter(function (o) {
      return String(o.storeId) === String(store.id);
    }).slice(0, 6).map(function (o) {
      return {
        docNo: o.docNo, kind: o.kind, inv: o.inv, qty: o.qty,
        diffQty: o.diffQty, bookQty: o.bookQty, actualQty: o.actualQty,
        valueYuan: o.valueYuan, day: o.day, dateTxt: _inv358Date(o.day),
        batchTxt: o.batchTxt, basis: o.basis,
      };
    });
  }
  if (!sel) {
    base.text = base.store.name + '的库存先看不了：主要食材暂缺。';
    return base;
  }
  base.known = true;
  base.selInv = sel.inv;
  base.price = sel.price;
  base.priceSrc = sel.priceSrc;
  var stock = _inv358StockRow(sel.inv);
  if (!stock || stock.qty == null) {
    base.missing.push(sel.inv + '在库存账上还没登记，仓里现有量暂缺，先不编数；货进仓登记了这里就会列出来。');
  } else {
    base.bookQty = _inv358Round1(stock.qty);
    base.dailyUse = (stock.dailyUse > 0) ? stock.dailyUse : null;
    if (base.dailyUse) {
      base.coverDays = Math.round(stock.qty / base.dailyUse * 10) / 10;
    } else {
      base.missing.push(sel.inv + '一天用多少暂缺，能供几天先算不了。');
    }
  }
  base.shelfDays = _inv358Shelf(sel.inv);
  if (!base.shelfDays) {
    base.missing.push(sel.inv + '保质多少天暂缺，临期先判不了，也不能报废。');
  }
  base.shrinkRate = _inv358Shrink(sel.inv);
  base.shrinkTxt = base.shrinkRate == null
    ? '平日加工损耗率暂缺'
    : '平日切配烹饪损耗大约 ' + _inv358Round2(base.shrinkRate * 100) + '%';
  if (sel.price == null) {
    base.missing.push(sel.inv + '今天没行情价，货值先算不了，量照样能盘能报废。');
  }
  base.batches = _inv358Batches(store, sel.inv, sel, stock, st, today);
  if (!base.batches.length && stock && stock.qty != null) {
    base.missing.push('这味料还没有批次登记，批次暂缺。');
  }
  if (st) {
    st.entries.forEach(function (o) {
      if (String(o.storeId) !== String(store.id) || o.inv !== sel.inv) return;
      if (o.kind === 'scrap') {
        base.lossQty = _inv358Round1(base.lossQty + o.qty);
        base.lossValueYuan += o.valueYuan;
      } else if (o.kind === 'count' && o.diffQty < 0) {
        base.lossQty = _inv358Round1(base.lossQty + (-o.diffQty));
        base.lossValueYuan += o.valueYuan;
      }
      if (o.kind === 'count' && !base.lastCount) {
        base.lastCount = { docNo: o.docNo, dateTxt: _inv358Date(o.day),
          bookQty: o.bookQty, actualQty: o.actualQty, diffQty: o.diffQty };
      }
    });
  }
  var near = base.batches.filter(function (b) { return b.canScrap; });
  base.text = base.store.name + '这期最吃' + sel.inv + '，仓里账面' +
    (base.bookQty == null ? '暂缺' : '还剩约 ' + _inv358QtyTxt(base.bookQty) + ' 份量') +
    (base.coverDays != null ? '，按日耗能供约 ' + base.coverDays + ' 天' : '') +
    (near.length
      ? '；▲ 有 ' + near.length + ' 批临期或过期等你处理。'
      : '；● 眼下没有临期批次。');
  return base;
}

/* ---------- 动仓里现有量（报废扣、盘点改对，只动一处） ---------- */
function _inv358SetStockQty(inv, nextQty) {
  var stock = _inv358StockRow(inv);
  if (!stock || stock.qty == null) return false;
  var next = Math.max(0, _inv358Round1(nextQty));
  var delta = _inv358Round1(next - stock.qty);
  if (Array.isArray(stock.row)) {
    stock.row[1] = _inv358QtyTxt(next) + (stock.unit ? ' ' + stock.unit : '');
    if (stock.dailyUse > 0 && typeof stock.row[3] === 'number') {
      stock.row[3] = Math.max(0.1, Math.round(next / stock.dailyUse * 10) / 10);
      if (stock.row[4] !== '补货在途') {
        stock.row[4] = stock.row[3] < 2.0 ? '告急' : stock.row[3] < 4.0 ? '偏低' : '正常';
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
        /* 菜品那边同步的那份只照这一回的增减走，不拿库存
         * 账的数覆写：两边原本对不齐时，覆写会凭空添货
         * 或扣货。 */
        ds.stock[inv].qty = Math.max(0,
          _inv358Round1(+ds.stock[inv].qty + delta));
      }
    }
  } catch (e) {}
  return true;
}
function _inv358DocNo(prefix, seq, today) {
  var dt = new Date(2026, 4, 4 + (Math.floor(today) - 1));
  try { if (typeof gameDate === 'function') dt = gameDate(today); } catch (e) {}
  var ymd = dt.getFullYear() + String(dt.getMonth() + 1).padStart(2, '0') +
    String(dt.getDate()).padStart(2, '0');
  return prefix + '-' + ymd + '-' + String(seq).padStart(3, '0');
}
function _inv358Reject(reason, msg, extra) {
  var r = { ok: false, reason: reason, msg: msg };
  if (extra) Object.keys(extra).forEach(function (k) { r[k] = extra[k]; });
  _inv358Msg = msg;
  return r;
}
/* 选店选料先对上主要食材或库存账，假店假料整笔不动。 */
function _inv358Resolve(storeId, invName) {
  var store = (storeId == null || storeId === '') ? null : _inv358Store(storeId);
  if (!store) return { err: _inv358Reject('store',
    '没认出这是哪家店，先选一家店再办，仓里和账上一分没动。') };
  var view = inv358View(store.id, invName);
  var main = null;
  view.mainInv.forEach(function (m) { if (m.inv === invName) main = m; });
  if (!main && !_inv358StockRow(String(invName || ''))) {
    return { err: _inv358Reject('inv',
      '这家店在售菜里没用上「' + String(invName || '') +
      '」，库存账上也没有这一味，先从主要食材里选一味，仓里和账上一分没动。') };
  }
  return { store: store, view: view, main: main };
}

/* ---------- 盘点：老板亲手数，账面改成实盘，只记账 ---------- */
function inv358Count(storeId, invName, actualQty) {
  var today = _inv358Day();
  var got = _inv358Resolve(storeId, invName);
  if (got.err) return got.err;
  var store = got.store;
  var stock = _inv358StockRow(invName);
  if (!stock || stock.qty == null) {
    return _inv358Reject('stock', invName +
      '在库存账上还没登记，账面暂缺，这回先盘不了，仓里和账上一分没动。');
  }
  var actual = +actualQty;
  if (!isFinite(actual) || actual < 0) {
    return _inv358Reject('qty', '实盘数得写个不小于零的数，仓里和账上一分没动。');
  }
  actual = _inv358Round1(actual);
  var book = _inv358Round1(stock.qty);
  /* 盘盈封顶：实盘最多比账面多一天的日耗（日耗暂缺时多
   * 十份量）。盘盈是把账面改对，不是凭空添货；放宽到翻
   * 倍或多一千份量，天天盘就能把仓盘满。 */
  var surplusCap = Math.max(10, stock.dailyUse > 0 ? stock.dailyUse : 0);
  if (actual > _inv358Params.maxQty || actual > book + surplusCap) {
    return _inv358Reject('qty', '实盘 ' + _inv358QtyTxt(actual) +
      ' 份量比账面 ' + _inv358QtyTxt(book) +
      ' 份量多出一大截，像是数错了，再数一遍，仓里和账上一分没动。');
  }
  var st0 = _inv358Peek();
  var countedToday = st0 && (st0.counts['*|' + invName] === today ||
    st0.entries.some(function (o) {
      return o.kind === 'count' && o.day === today && o.inv === invName;
    }));
  if (countedToday) {
    return _inv358Reject('counted', invName +
      '今天已经盘过一遍了，仓里是全公司共用一仓，换家店也不能同日再盘，明天再盘，仓里和账上一分没动。');
  }
  var spot = _inv358Spot(invName, today);
  var diff = _inv358Round1(actual - book);
  var lossQty = diff < 0 ? -diff : 0;
  var value = spot.price > 0 ? Math.round(lossQty * spot.price) : 0;
  var seq = (st0 ? st0.seq : 0) + 1;
  var docNo = _inv358DocNo('PD', seq, today);
  var diffTxt = diff === 0 ? '账实相符，一份不差'
    : diff < 0 ? '盘亏 ' + _inv358QtyTxt(-diff) + ' 份量'
    : '盘盈 ' + _inv358QtyTxt(diff) + ' 份量';
  var basis = store.name + '盘点' + invName + '：账面 ' + _inv358QtyTxt(book) +
    ' 份量，实盘 ' + _inv358QtyTxt(actual) + ' 份量，' + diffTxt +
    (diff < 0 && spot.price > 0
      ? '，按今天' + spot.src + '价 ' + _inv358Price(spot.price) +
        ' 一份量算货值 ' + _inv358Money(value)
      : '') +
    '。食材的钱采购时已经付清，这回只记损耗台账，现金一分不动。';
  if (!_inv358SetStockQty(invName, actual)) {
    return _inv358Reject('settle', '账面没能改过来，这回盘点没办成，仓里和账上一分没动，稍后再试。');
  }
  var st = _inv358Ensure();
  if (st) {
    st.seq = Math.max(st.seq + 1, seq);
    st.counts['*|' + invName] = today;
    st.entries.unshift({
      id: 'inv358-' + seq, docNo: docNo, kind: 'count',
      storeId: store.id, storeName: String(store.name || ''),
      inv: invName, batchId: '', batchTxt: '',
      bookQty: book, actualQty: actual, qty: lossQty, diffQty: diff,
      unitPrice: spot.price, valueYuan: value, day: today, basis: basis,
    });
    _inv358Peek();
  }
  try {
    if (typeof feedAdd === 'function') {
      feedAdd('供应链中心', '仓管老周',
        store.name + '把' + invName + '盘了一遍：账面 ' + _inv358QtyTxt(book) +
        ' 份量、实盘 ' + _inv358QtyTxt(actual) + ' 份量，' + diffTxt +
        '（单号 ' + docNo + '），账面已经改成实盘数。', '经营');
    }
  } catch (e) {}
  _inv358Msg = '✓ 盘完了：' + invName + '账面 ' + _inv358QtyTxt(book) +
    ' 份量、实盘 ' + _inv358QtyTxt(actual) + ' 份量，' + diffTxt +
    (diff < 0 && spot.price > 0 ? '，货值 ' + _inv358Money(value) : '') +
    '（单号 ' + docNo + '）。账面已经改成实盘数；食材的钱采购时已经付清，只记损耗台账，现金一分没动。';
  return {
    ok: true, docNo: docNo, storeId: store.id, inv: invName,
    bookQty: book, actualQty: actual, diffQty: diff,
    lossQty: lossQty, valueYuan: value, basis: basis, msg: _inv358Msg,
  };
}

/* ---------- 报废：临期过期批次亲手报废，只记账不扣现金 ---------- */
function inv358Scrap(storeId, invName, batchId) {
  var today = _inv358Day();
  var got = _inv358Resolve(storeId, invName);
  if (got.err) return got.err;
  var store = got.store;
  if (_inv358BadId(batchId)) {
    return _inv358Reject('batch', '没认出这是哪一批货，先看批次再报废，仓里和账上一分没动。');
  }
  var shelf = _inv358Shelf(invName);
  if (!shelf) {
    return _inv358Reject('shelf', invName +
      '保质多少天暂缺，临期判不了，这批先不能报废，仓里和账上一分没动。');
  }
  /* 批次按要报废的这味料现算，不借视图选中的那味：不在
   * 主要食材前几味的料，视图会落到另一味上，借它的批次
   * 报废就会串料扣仓、串价记账。 */
  var batches = _inv358Batches(store, invName, null,
    _inv358StockRow(invName), _inv358Peek(), today);
  var batch = null;
  batches.forEach(function (b) { if (b.id === String(batchId)) batch = b; });
  if (!batch) {
    return _inv358Reject('batch', '没认出这是哪一批货，这批可能已经处置完或还没到货，仓里和账上一分没动。');
  }
  if (!batch.canScrap || !(batch.atRiskQty > 0)) {
    return _inv358Reject('fresh', '这批' + invName + batch.statusTxt +
      '，还不到报废的时候，先按先进先出用掉，仓里和账上一分没动。');
  }
  var stock = _inv358StockRow(invName);
  var poolQty = (stock && stock.qty != null) ? _inv358Round1(stock.qty) : null;
  var qty = batch.atRiskQty;
  var deduct = poolQty == null ? 0 : Math.min(qty, poolQty);
  /* 记进损耗台账的量只认仓里真扣掉的量：这批临期量比仓
   * 里现有量还多时，多出的那截早已用掉，再记一遍损耗
   * 就是同一批货亏两次。整批处置量另记小账，免得这批
   * 往后又冒出来报废。仓里量暂缺时只登记批次量。 */
  var entryQty = poolQty == null ? qty : deduct;
  var unit = batch.unitPrice || 0;
  var value = unit > 0 ? Math.round(entryQty * unit) : 0;
  var st0 = _inv358Peek();
  var seq = (st0 ? st0.seq : 0) + 1;
  var docNo = _inv358DocNo('BS', seq, today);
  var batchTxt = batch.src === 'pool'
    ? '仓里还没分批登记的这批'
    : '采购单 ' + batch.docNo + ' 到货的这批（' + batch.inTxt + '进仓）';
  var basis = store.name + '报废' + invName + '：' + batchTxt + '，' +
    batch.statusTxt + '，保质 ' + shelf + ' 天，报废 ' +
    _inv358QtyTxt(entryQty) + ' 份量' +
    (qty > entryQty ? '（这批临期量 ' + _inv358QtyTxt(qty) +
      ' 份量，仓里只剩这些，其余早已用掉，不重复记损耗）' : '') +
    (unit > 0 ? '，按 ' + _inv358Price(unit) + ' 一份量算货值 ' +
      _inv358Money(value) : '，今天没行情价，货值暂缺') +
    '。食材的钱采购时已经付清，这回只记损耗台账，现金一分不动；' +
    (deduct > 0 ? '仓里现有量真扣 ' + _inv358QtyTxt(deduct) + ' 份量。'
      : '仓里现有量暂缺或已扣完，这回只登记批次。');
  if (deduct > 0 && !_inv358SetStockQty(invName, poolQty - deduct)) {
    return _inv358Reject('settle', '仓里现有量没能扣下来，这批没报废成，仓里和账上一分没动，稍后再试。');
  }
  var st = _inv358Ensure();
  if (st) {
    st.seq = Math.max(st.seq + 1, seq);
    if (batch.src !== 'pool') {
      st.scrapped[batch.id] = Math.min(_inv358Params.maxQty,
        _inv358Round1((st.scrapped[batch.id] || 0) + qty));
    }
    st.entries.unshift({
      id: 'inv358-' + seq, docNo: docNo, kind: 'scrap',
      storeId: store.id, storeName: String(store.name || ''),
      inv: invName, batchId: batch.id, batchTxt: batchTxt,
      bookQty: poolQty == null ? 0 : poolQty,
      actualQty: poolQty == null ? 0 : _inv358Round1(poolQty - deduct),
      qty: entryQty, diffQty: -entryQty,
      unitPrice: unit, valueYuan: value, day: today, basis: basis,
    });
    _inv358Peek();
  }
  try {
    if (typeof feedAdd === 'function') {
      feedAdd('供应链中心', '仓管老周',
        store.name + '把' + batchTxt + invName + '报废了 ' +
        _inv358QtyTxt(entryQty) + ' 份量' +
        (value > 0 ? '，货值 ' + _inv358Money(value) : '') +
        '（单号 ' + docNo + '），封存清运，不上桌。', '经营');
    }
  } catch (e) {}
  _inv358Msg = '✓ 报废了：' + batchTxt + invName + ' ' +
    _inv358QtyTxt(entryQty) +
    ' 份量' + (value > 0 ? '，货值 ' + _inv358Money(value) : '') +
    '（单号 ' + docNo + '）。仓里现有量已经真扣，食材的钱采购时已经付清，只记损耗台账，现金一分没动。';
  return {
    ok: true, docNo: docNo, storeId: store.id, inv: invName,
    batchId: batch.id, qty: entryQty, batchQty: qty, deductQty: deduct,
    unitPrice: unit, valueYuan: value, basis: basis, msg: _inv358Msg,
  };
}

/* ---------- 卡片 ---------- */
function _inv358BtnStyle(active) {
  return 'min-height:44px;padding:8px 14px;margin:4px 6px 4px 0;' +
    'border-radius:10px;border:1px solid rgba(128,128,128,.45);' +
    'background:' + (active ? 'rgba(128,128,128,.32)' : 'rgba(128,128,128,.12)') +
    ';color:inherit;cursor:pointer' + (active ? ';font-weight:700' : '');
}
function _inv358Row(label, amountTxt, note) {
  return '<div style="display:flex;justify-content:space-between;gap:12px;' +
    'padding:4px 0;border-top:1px solid rgba(128,128,128,.25)">' +
    '<span>' + _inv358Esc(label) +
    (note ? ' <span style="opacity:.75;font-size:12px">' + _inv358Esc(note) + '</span>' : '') +
    '</span><span style="font-weight:600;white-space:nowrap">' +
    _inv358Esc(amountTxt) + '</span></div>';
}
function inv358CardHTML(storeId) {
  var view = inv358View(storeId);
  var html = '<div class="inv358-card">';
  html += '<div style="opacity:.85;font-size:12px">' +
    '仓管老周把库存账摆在桌上：这家店在售菜最吃哪几味料、仓里还剩多少、' +
    '哪批临期，都在下面。仓里是全公司共用一仓，账面是仓里现有量；' +
    '盘点和报废只记损耗台账，食材的钱采购时已经付清，现金一分不动。' +
    '</div>';
  if (_inv358Msg) {
    html += '<div role="status" style="margin:6px 0">' + _inv358Esc(_inv358Msg) + '</div>';
  }
  if (view.stores.length > 1) {
    html += '<div style="margin:6px 0">';
    view.stores.forEach(function (s) {
      var active = !!(view.store && String(view.store.id) === String(s.id));
      html += '<button type="button" data-inv358-store="' + _inv358Esc(s.id) +
        '" aria-pressed="' + (active ? 'true' : 'false') + '" style="' +
        _inv358BtnStyle(active) + '">' + _inv358Esc(s.name) + '</button>';
    });
    html += '</div>';
  }
  if (!view.store || !view.mainInv.length) {
    view.missing.forEach(function (m) {
      html += '<div style="margin:6px 0">' + _inv358Esc(m) + '</div>';
    });
    html += '</div>';
    return html;
  }
  html += '<div style="margin:6px 0">' + _inv358Esc(view.text) + '</div>';
  html += '<div style="font-weight:600;margin-top:8px">这家店主要食材</div>';
  view.mainInv.forEach(function (m) {
    var active = m.inv === view.selInv;
    html += '<div style="padding:4px 0;border-top:1px solid rgba(128,128,128,.25)">' +
      '<button type="button" data-inv358-inv="' + _inv358Esc(m.inv) +
      '" aria-pressed="' + (active ? 'true' : 'false') + '" style="' +
      _inv358BtnStyle(active) + '">' + (active ? '● ' : '') + _inv358Esc(m.inv) +
      '</button>' +
      '<span>' + (m.price == null ? '今天没行情价'
        : _inv358Price(m.price) + ' 一份量') +
      '；在售 ' + m.dishes + ' 道菜用它' +
      (m.dailyUse ? '，一天约用 ' + m.dailyUse + ' 份量' : '，日耗暂缺') +
      (m.stockQty != null ? '，仓里账面还剩约 ' + _inv358QtyTxt(m.stockQty) +
        ' 份量' + (m.stockStatus ? '（' + _inv358Esc(m.stockStatus) + '）' : '')
        : '，仓里现有量暂缺') +
      '</span></div>';
  });
  html += '<div style="font-weight:600;margin-top:8px">' +
    _inv358Esc(view.selInv) + '批次（先进先出）</div>';
  if (!view.batches.length) {
    html += '<div style="margin:6px 0">这味料还没有批次登记，批次暂缺，先不编。</div>';
  }
  view.batches.forEach(function (b) {
    html += '<div style="padding:6px 0;border-top:1px solid rgba(128,128,128,.25)">';
    html += '<div style="font-weight:600">' + _inv358Esc(b.fifoTxt) + ' · ' +
      (b.src === 'pool' ? '仓里还没分批登记的这批'
        : '采购单 ' + _inv358Esc(b.docNo) +
          (b.supName ? '（' + _inv358Esc(b.supName) + '）' : '')) +
      '　' + _inv358Esc(b.statusTxt) + '</div>';
    html += _inv358Row('进仓与保质',
      b.shelfDays ? '保质 ' + b.shelfDays + ' 天' : '保质期暂缺',
      b.inTxt + '进仓，到期 ' + b.expiryTxt);
    html += _inv358Row('这批还剩', _inv358QtyTxt(b.remainQty) + ' 份量',
      '原有 ' + _inv358QtyTxt(b.qty) + ' 份量' +
      (b.scrappedQty > 0 ? '，已报废 ' + _inv358QtyTxt(b.scrappedQty) + ' 份量' : '') +
      (b.finishTxt ? '，按日耗推算 ' + b.finishTxt + ' 用完' : ''));
    if (b.atRiskQty > 0) {
      html += _inv358Row('临期量', _inv358QtyTxt(b.atRiskQty) + ' 份量',
        (b.atRiskValueYuan != null
          ? '货值 ' + _inv358Money(b.atRiskValueYuan) + '，' : '货值暂缺，') +
        '保质期内卖不完或已经过期');
    }
    if (b.canScrap) {
      html += '<div style="margin:4px 0">' +
        '<button type="button" data-inv358-scrap="' + _inv358Esc(b.id) +
        '" style="' + _inv358BtnStyle(false) + '">亲手报废这批临期量 ' +
        _inv358QtyTxt(b.atRiskQty) + ' 份量（只记台账，不扣现金）</button></div>';
    }
    html += '</div>';
  });
  html += '<div style="font-weight:600;margin-top:8px">盘点与损耗</div>';
  html += _inv358Row('仓里账面',
    view.bookQty == null ? '暂缺' : _inv358QtyTxt(view.bookQty) + ' 份量',
    (view.dailyUse ? '一天约用 ' + view.dailyUse + ' 份量' : '日耗暂缺') +
    (view.coverDays != null ? '，能供约 ' + view.coverDays + ' 天' : ''));
  html += _inv358Row('加工损耗', view.shrinkTxt,
    view.lossQty > 0
      ? '本卡已记盘亏报废 ' + _inv358QtyTxt(view.lossQty) + ' 份量、货值 ' +
        _inv358Money(view.lossValueYuan)
      : '本卡还没记过盘亏报废');
  if (view.lastCount) {
    html += _inv358Row('上回盘点', view.lastCount.dateTxt,
      '账面 ' + _inv358QtyTxt(view.lastCount.bookQty) + '、实盘 ' +
      _inv358QtyTxt(view.lastCount.actualQty) + ' 份量（单号 ' +
      view.lastCount.docNo + '）');
  }
  if (view.bookQty != null) {
    html += '<div style="margin:6px 0">' +
      '<label>实盘数（份量）<input type="number" min="0" step="0.1" ' +
      'data-inv358-actual="1" value="' + _inv358Esc(view.bookQty) +
      '" style="min-height:44px;margin:4px 6px;padding:8px 10px;' +
      'border-radius:10px;border:1px solid rgba(128,128,128,.45);' +
      'background:rgba(128,128,128,.12);color:inherit"></label>' +
      '<button type="button" data-inv358-count="1" style="' +
      _inv358BtnStyle(false) + '">亲手盘点，账面改成实盘</button>' +
      '<span style="opacity:.75;font-size:12px">数完把实盘填进来，' +
      '盘亏只记损耗台账，现金一分不动</span></div>';
  }
  view.missing.forEach(function (m) {
    html += '<div style="opacity:.75;font-size:12px;margin:4px 0">' +
      _inv358Esc(m) + '</div>';
  });
  if (view.entries.length) {
    html += '<div style="font-weight:600;margin-top:8px">这家店的损耗台账</div>';
    view.entries.forEach(function (o) {
      html += _inv358Row(o.dateTxt + ' · ' + o.docNo,
        o.kind === 'scrap'
          ? '报废 ' + _inv358QtyTxt(o.qty) + ' 份量'
          : (o.diffQty === 0 ? '盘点相符'
            : o.diffQty < 0 ? '盘亏 ' + _inv358QtyTxt(-o.diffQty) + ' 份量'
            : '盘盈 ' + _inv358QtyTxt(o.diffQty) + ' 份量'),
        o.inv + (o.batchTxt ? ' · ' + o.batchTxt : '') +
        (o.valueYuan > 0 ? '，货值 ' + _inv358Money(o.valueYuan) : '') +
        '，只记台账没扣现金');
    });
  }
  html += '</div>';
  return html;
}
function inv358Bind(box, rerender) {
  if (!box || !box.querySelectorAll) return;
  var draw = (typeof rerender === 'function') ? rerender
    : function () {
        if (box) { box.innerHTML = inv358CardHTML(_inv358SelStore); inv358Bind(box); }
      };
  var bindAll = function (sel, fn) {
    box.querySelectorAll(sel).forEach(function (b) {
      if (b._inv358Bound) return; /* 同一按钮绑两次会点一次办两遍 */
      b._inv358Bound = true;
      b.addEventListener('click', function () { fn(b); });
    });
  };
  bindAll('[data-inv358-store]', function (b) {
    _inv358SelStore = b.getAttribute('data-inv358-store');
    draw();
  });
  bindAll('[data-inv358-inv]', function (b) {
    _inv358SelInv = b.getAttribute('data-inv358-inv');
    draw();
  });
  bindAll('[data-inv358-scrap]', function (b) {
    var view = inv358View(_inv358SelStore, _inv358SelInv);
    if (view.store) {
      inv358Scrap(view.store.id, view.selInv, b.getAttribute('data-inv358-scrap'));
    }
    draw();
  });
  bindAll('[data-inv358-count]', function () {
    var view = inv358View(_inv358SelStore, _inv358SelInv);
    var input = box.querySelector ? box.querySelector('[data-inv358-actual]') : null;
    if (view.store) {
      inv358Count(view.store.id, view.selInv, input ? input.value : '');
    }
    draw();
  });
}
/* 总部总览挂载：整张卡摆到眼前，点选盘点报废后重画。 */
function inv358Mount(el, storeId, rerender) {
  if (!el || typeof document === 'undefined' || !document.createElement) return false;
  if (storeId != null && storeId !== '') _inv358SelStore = storeId;
  var card = document.createElement('div');
  card.className = 'miniCard glass';
  card.style.marginBottom = '12px';
  card.innerHTML = '<h4>门店库存与损耗</h4><div id="inv358Box"></div>';
  el.appendChild(card);
  var box = card.querySelector ? card.querySelector('#inv358Box') : null;
  if (!box) return false;
  var draw = function () {
    box.innerHTML = inv358CardHTML(_inv358SelStore);
    inv358Bind(box, typeof rerender === 'function' ? rerender : draw);
  };
  draw();
  return true;
}
/* ================= 门店库存与损耗结束 v3.58 ================= */
