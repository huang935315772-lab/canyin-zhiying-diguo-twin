/* ================= 这件事怎么传到店里（sandbox/causal360.js）v3.60 =================
 * 城市里一件事传到一家店的账上，中间隔着好几步，老板平
 * 日只看见最后那笔钱。本版先把一条链摆清：主要食材的
 * 行情涨跌，怎么传到供应商报价、传到这家店在售的菜和
 * 一周备货量、最后落到下一张采购单的货款上多花还是少
 * 花多少。六条链（天气交通、收入消费、食材、建设商圈、
 * 扩张、食安监管）与五阶段推进是长线，本版只做食材这
 * 一条最小可玩的完整链，其余逐版轮动，不在本卡假装做
 * 完。
 *
 * 读数从哪来（只读现账，不另造一本、不另造系数）：
 *   - 行情与报价读门店采购单现账 supply356View：主要食
 *     材、在售几道菜用它、今天价、七天前价、涨跌、日
 *     耗、仓里剩多少、一周备货量、两三家报价、已签的
 *     锁价与上回下单都在那本账上，本卡照原样摆。采购
 *     单那本账不在场、菜单配方对不上、今天没行情价，
 *     就明说暂缺，不编价、不编涨跌。
 *   - 这家店一天营收读门店现账 revenue，只用来对照
 *     「这味料一天多花的钱占一天营收多少」，营收没记
 *     上就明说暂缺、不对照。
 *   - 拆出来的钱全是现账数字的加减乘除：每份量价差 =
 *     今天价 − 七天前价；一周量多花 = 价差 × 一周备货
 *     量；一天多花 = 价差 × 日耗。只拆给老板看，还没
 *     下单就一分钱没动；真下单的货款、运费、冷链费仍
 *     只在采购单那一笔里记，本卡不另扣一遍、不改菜价、
 *     不改每份菜的食材钱，同一件事不算两遍。
 *
 * 老板亲手干预一件：提前锁价（二选一里选真动作那条）。
 *   - 点「提前锁价」就是经采购单现有出口 supply356Order
 *     真下单并签三十天锁价：选报价最低那家（也可指定
 *     报价）、订一周量或两周量，钱真从公司现金出、凭
 *     证记在采购单上，锁住的价往后三十天真按那个价给
 *     这家店备这味料。本卡自己不扣钱、不改价，只在下
 *     单办成后记一笔追踪台账：哪天插的手、源头行情怎
 *     么变的、传到哪家店哪味料、跟哪家锁的、锁价单号
 *     与到期回看的日子。到期前后回来看，卡上拿今天行
 *     情和锁住的价对照省了还是多付了——只对照，不另结
 *     一笔钱，省下的钱本来就少花在采购单里了。
 *   - 拒绝零副作用：假店、这家店没用这味料、没认出报
 *     价、订量不是正数、行情或报价暂缺、已经锁着价、
 *     刚订过还在隔天数里、现金不够、大额没亲手确认，
 *     一律整笔不动——不扣钱、不落键、不留半张单；采
 *     购单那边拒绝的，本卡台账也不记。
 * 状态挂 GAME.state.cross.causal360（随全量克隆进存档，
 * 存档格式仍为 1），懒种子：只看卡、选店选料、比一周
 * 量两周量都不落键，第一次真锁价办成才落键；旧档没有
 * 这一格照常打开，开局零变化。读档清洗只认白名单字段，
 * 原型键和多余格子写不进来，未来的日子收回。文案只写
 * 游戏世界的事，日期一律年月日，按钮不小于 44px，涨跌
 * 与结果带字带形不只靠颜色，卡面深玻璃、暖象牙、墨绿、
 * 黄铜金自带样式。
 *
 * 集成（集成组）接线点：
 *   - 拼版清单加本文件一块，并同步 twin 仓库 sandbox/
 *     镜像再拼版；排在 supply356.js 之后（行情、报价、
 *     锁价出口读得到），不在场也守卫降级、明说暂缺且
 *     不许干预。
 *   - 界面：供应链中心或单店详情、挨着门店采购单挂
 *     causal360Mount(el, 店id) 一行（自带选店、选料、
 *     一周/两周量、提前锁价与结果回看，第三个参数可
 *     给整页重画回调）；或摆 causal360CardHTML(店id)
 *     后 causal360Bind(box, 重画函数) 绑按钮。只读数据
 *     调 causal360View(店id, 食材名)，干预调
 *     causal360Lock(店id, { inv, quoteId, qty, confirm,
 *     founderConfirmed })，quoteId/qty 不给就按报价最
 *     低那家、一周量办。
 *   - 日界：不需要。锁价到期与结果对照都是看卡时按日
 *     子和今天行情现算，不靠日推进扣钱或改价。
 *   - 读档后调 causal360Restore(存档里的
 *     cross.causal360，旧档传 undefined 清残留）。
 * 函数名查重：causal360 / _causal360 前缀在 sandbox 内
 * 无重名（2026-12-17 grep 核过，node_modules 除外）。 */
var _causal360Params = {
  lockDays: 30,     /* 提前锁价签这么多天，与采购单同档 */
  entryCap: 60,     /* 追踪台账留最近这么多笔 */
};
var _causal360SelStore = null;  /* 卡上点选的门店，只存页面变量 */
var _causal360SelInv = '';      /* 卡上点选的食材，只存页面变量 */
var _causal360QtyMult = 1;      /* 订一周量还是两周量，只存页面变量 */
var _causal360Msg = '';
var _causal360Pending = null;   /* 等老板确认的那一单，只存页面变量 */

/* ---------- 小工具 ---------- */
function _causal360Esc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
  });
}
function _causal360Num(v, lo, hi, dft) {
  var n = +v;
  if (!isFinite(n)) return dft;
  return Math.max(lo, Math.min(hi, n));
}
function _causal360Round2(n) { return Math.round((+n || 0) * 100) / 100; }
function _causal360Day() {
  try { return Math.floor(GAME.state.time.day); } catch (e) {}
  try { return (typeof gDay !== 'undefined' && isFinite(+gDay)) ? Math.floor(+gDay) : 214; }
  catch (e) { return 214; }
}
function _causal360Date(day) {
  try { if (typeof fmtDate === 'function') return fmtDate(day); } catch (e) {}
  var dt = new Date(2026, 4, 4 + (Math.floor(day) - 1));
  return dt.getFullYear() + '年' + (dt.getMonth() + 1) + '月' + dt.getDate() + '日';
}
function _causal360Money(yuan) {
  var n = Math.round(+yuan || 0);
  return (n < 0 ? '-¥' : '¥') + Math.abs(n).toLocaleString('zh-CN');
}
function _causal360Price(yuan) {
  var n = _causal360Round2(yuan);
  return '¥' + n.toLocaleString('zh-CN',
    { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}
function _causal360DocNo(seq, today) {
  var dt = new Date(2026, 4, 4 + (Math.floor(today) - 1));
  try { if (typeof gameDate === 'function') dt = gameDate(today); } catch (e) {}
  var ymd = dt.getFullYear() + String(dt.getMonth() + 1).padStart(2, '0') +
    String(dt.getDate()).padStart(2, '0');
  return 'ZJ-' + ymd + '-' + String(seq).padStart(3, '0');
}
function _causal360Ymd(day) {
  var dt = new Date(2026, 4, 4 + (Math.floor(day) - 1));
  try { if (typeof gameDate === 'function') dt = gameDate(day); } catch (e) {}
  return dt.getFullYear() + String(dt.getMonth() + 1).padStart(2, '0') +
    String(dt.getDate()).padStart(2, '0');
}
/* 下一张单号的序号：至多九位。旧记录序号顶到九位上限
 * 时，挑一个眼下记录没占用的小序号，单号样子始终认得
 * 出，台账记录不会因为序号太长被清洗丢掉。 */
function _causal360NextSeq(st0) {
  var seq = (st0 ? st0.seq : 0) + 1;
  if (isFinite(seq) && seq >= 1 && seq <= 999999999) return seq;
  var used = Object.create(null);
  (st0 && Array.isArray(st0.entries) ? st0.entries : []).forEach(function (e) {
    var mm = e && /-(\d{3,9})$/.exec(String(e.docNo || ''));
    if (mm) used[+mm[1]] = true;
  });
  seq = 1;
  while (used[seq]) seq++;
  return seq;
}

/* ---------- 状态：懒种子只看不落键、坏档清洗 ---------- */
function _causal360HasState() {
  try {
    return !!(typeof GAME !== 'undefined' && GAME.state && GAME.state.cross &&
      GAME.state.cross.causal360 &&
      typeof GAME.state.cross.causal360 === 'object' &&
      !Array.isArray(GAME.state.cross.causal360));
  } catch (e) { return false; }
}
function _causal360Blank(today) {
  return { v: 1, seq: 0, engagedDay: today, entries: [] };
}
/* 坏档清洗（v3.77 与 v3.73 模板统一）：只认白名单字段，未来的日子收回今天，回看日
 * 子收在干预后三十天里，原型键和多余格子一律丢掉。只清
 * 洗已有状态，不给旧档添格。 */
function _causal360Clean(st) {
  if (!st || typeof st !== 'object' || Array.isArray(st)) return null;
  var today = _causal360Day();
  var entries = [];
  /* 全量筛：整本扫完、验真排序后才去重截断，前面堆多少
   * 假记录也挤不掉真记录。 */
  (Array.isArray(st.entries) ? st.entries : []).forEach(function (o) {
    if (!o || typeof o !== 'object' || Array.isArray(o)) return;
    var docNo = String(o.docNo || '');
    var inv = String(o.inv || '').slice(0, 40);
    var supName = String(o.supName || '').slice(0, 40);
    var docM = /^ZJ-(\d{8})-(\d{3,9})$/.exec(docNo);
    if (!docM || !inv || !supName) return;
    if (o.kind !== 'lock') return;
    if (!((typeof o.storeId === 'number' && isFinite(o.storeId)) ||
        (typeof o.storeId === 'string' && o.storeId.length > 0 &&
         o.storeId.length <= 64 && o.storeId !== '__proto__' &&
         o.storeId !== 'constructor' && o.storeId !== 'prototype'))) return;
    var qty = Math.round(_causal360Num(o.qty, 1, 20000, 0));
    var unit = _causal360Round2(_causal360Num(o.unitPrice, 0.01, 10000, 0));
    if (!(qty > 0) || !(unit > 0)) return;
    var day = Math.min(today, Math.round(_causal360Num(o.day, 0, 100000, 0)));
    if (!(day >= 1) || docM[1] !== _causal360Ymd(day)) return;
    entries.push({
      id: String(o.id || docNo).slice(0, 32), docNo: docNo, kind: 'lock',
      storeId: o.storeId,
      storeName: String(o.storeName || '').slice(0, 40),
      inv: inv, supId: String(o.supId || '').slice(0, 40), supName: supName,
      qty: qty, unitPrice: unit,
      marketPrice: _causal360Round2(_causal360Num(o.marketPrice, 0, 10000, 0)),
      prevPrice: (o.prevPrice == null || !isFinite(+o.prevPrice)) ? null
        : _causal360Round2(_causal360Num(o.prevPrice, 0, 10000, 0)),
      changePct: (o.changePct == null || !isFinite(+o.changePct)) ? null
        : _causal360Round2(_causal360Num(o.changePct, -1000, 1000, 0)),
      orderDocNo: String(o.orderDocNo || '').slice(0, 32),
      totalYuan: Math.round(_causal360Num(o.totalYuan, 0, 10000000, 0)),
      day: day,
      reviewDay: Math.min(day + _causal360Params.lockDays,
        Math.max(day, Math.round(_causal360Num(o.reviewDay, day,
          day + _causal360Params.lockDays, day + _causal360Params.lockDays)))),
      basis: String(o.basis || '').slice(0, 300),
    });
  });
  var seqOf = function (o) {
    var mm = /-(\d{3,9})$/.exec(o.docNo);
    return mm ? +mm[1] : 0;
  };
  entries.sort(function (a, b) {
    if (b.day !== a.day) return b.day - a.day;
    return seqOf(b) - seqOf(a);
  });
  /* 验真排序之后才去重：同单号只留排在最前那笔，假记录
   * 先占位也劫持不了后面那笔真记录。 */
  var seenDoc = Object.create(null);
  entries = entries.filter(function (e) {
    if (seenDoc[e.docNo]) return false;
    seenDoc[e.docNo] = true;
    return true;
  });
  if (entries.length > _causal360Params.entryCap) {
    entries = entries.slice(0, _causal360Params.entryCap);
  }
  var seqSeen = 0;
  entries.forEach(function (o) {
    seqSeen = Math.max(seqSeen, seqOf(o));
  });
  return {
    v: 1,
    /* 序号封顶九位：存档里塞再大的数也撑不爆下一张单号。 */
    seq: Math.min(999999999, Math.max(seqSeen,
      Math.round(_causal360Num(st.seq, 0, 999999999, entries.length)))),
    engagedDay: Math.min(today,
      Math.round(_causal360Num(st.engagedDay, 0, 100000, 0))),
    entries: entries,
  };
}
/* 只看不改原账：深拷贝一份再清洗，返回的也是副本，
 * 外面怎么改都动不到存档那一格（与 causal362 起同口径）。 */
function _causal360Peek() {
  if (!_causal360HasState()) return null;
  try {
    return _causal360Clean(
      JSON.parse(JSON.stringify(GAME.state.cross.causal360)));
  } catch (e) { return null; }
}
function _causal360Ensure() {
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return null;
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object' ||
      Array.isArray(GAME.state.cross)) {
    GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  if (!_causal360HasState()) {
    GAME.state.cross.causal360 = _causal360Blank(_causal360Day());
  }
  /* 记账时要真写进存档那一格，先清洗一遍再往里记。 */
  var clean = _causal360Peek();
  if (clean) GAME.state.cross.causal360 = clean;
  return GAME.state.cross.causal360;
}
/* 读档后以存档为准：传存档里的 causal360，旧档传
 * undefined 删掉残留，不串档。 */
function causal360Restore(saved) {
  if (arguments.length === 0) return _causal360Peek();
  _causal360Msg = ''; _causal360Pending = null;
  _causal360SelStore = null; _causal360SelInv = ''; _causal360QtyMult = 1;
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return null;
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object' ||
      Array.isArray(GAME.state.cross)) {
    GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  if (saved && typeof saved === 'object' && !Array.isArray(saved)) {
    GAME.state.cross.causal360 =
      _causal360Clean(JSON.parse(JSON.stringify(saved)));
  } else {
    delete GAME.state.cross.causal360;
  }
  return _causal360Peek();
}

/* ---------- 读现账（只读，不落键、不改原账） ---------- */
function _causal360Stores() {
  try {
    var list = (typeof GAME !== 'undefined' && GAME.state && GAME.state.stores)
      ? GAME.state.stores.list : null;
    return Array.isArray(list)
      ? list.filter(function (s) { return s && s.id != null && s.id !== ''; }) : [];
  } catch (e) { return []; }
}
function _causal360Store(storeId) {
  var list = _causal360Stores();
  var hit = null;
  list.forEach(function (s) { if (String(s.id) === String(storeId)) hit = s; });
  return hit;
}
/* 采购单现账：行情、报价、锁价都在那本账上，守卫读。 */
function _causal360SupplyView(storeId, invName) {
  try {
    if (typeof supply356View !== 'function') return null;
    var v = supply356View(storeId, invName || undefined);
    return (v && typeof v === 'object') ? v : null;
  } catch (e) { return null; }
}
function _causal360MainOf(view, invName) {
  if (!view || !Array.isArray(view.mainInv)) return null;
  var hit = null;
  view.mainInv.forEach(function (m) { if (m && m.inv === invName) hit = m; });
  return hit;
}
function _causal360Cheapest(view) {
  if (!view || !Array.isArray(view.quotes) || !view.quotes.length) return null;
  var best = null;
  view.quotes.forEach(function (q) {
    if (!q || !(+q.lockUnitPrice > 0)) return;
    if (!best || +q.lockUnitPrice < +best.lockUnitPrice) best = q;
  });
  return best;
}
/* 一笔干预到今天的结果：拿今天行情和锁住的价对照，只对
 * 照不结钱；行情读不到就明说暂缺。 */
function _causal360Outcome(entry, today, priceCache) {
  var key = String(entry.storeId) + '|' + entry.inv;
  var cur = null;
  if (priceCache && Object.prototype.hasOwnProperty.call(priceCache, key)) {
    cur = priceCache[key];
  } else {
    var sv = _causal360SupplyView(entry.storeId, entry.inv);
    var main = _causal360MainOf(sv, entry.inv);
    cur = (main && main.price != null && isFinite(+main.price))
      ? Math.min(10000, Math.max(0, +main.price)) : null;
    if (priceCache) priceCache[key] = cur;
  }
  var done = today > entry.reviewDay;
  var head = done ? '✓ 锁价到期了' : '● 还在锁价期里';
  if (cur == null) {
    return { curPrice: null, diffPerUnit: null, diffYuan: null, done: done,
      text: head + '，今天' + entry.inv + '的行情暂缺，省没省先对不了。' };
  }
  var diff = _causal360Round2(cur - entry.unitPrice);
  var total = Math.round(diff * entry.qty);
  var text = head + '：今天行情 ' + _causal360Price(cur) +
    '，锁住的价 ' + _causal360Price(entry.unitPrice) + '，' +
    (diff > 0
      ? '每份量省 ' + _causal360Price(diff) + '，照当初订的 ' + entry.qty +
        ' 份量算少花 ' + _causal360Money(total)
      : diff < 0
        ? '每份量多付 ' + _causal360Price(-diff) + '，照当初订的 ' +
          entry.qty + ' 份量算多花 ' + _causal360Money(-total) +
          '，锁的是不怕涨，跌了也照锁价付'
        : '和锁住的价一样，不省也不亏') +
    '。只对照给你看，不另结一笔钱。';
  return { curPrice: cur, diffPerUnit: diff, diffYuan: total,
    done: done, text: text };
}

/* ---------- 追踪视图（只看不落键） ---------- */
function causal360View(storeId, invName) {
  var today = _causal360Day();
  var base = {
    known: false, day: today, dateTxt: _causal360Date(today),
    store: null, stores: _causal360Stores().map(function (s) {
      return { id: s.id, name: String(s.name || '没名字的店') };
    }),
    mainInv: [], selInv: '', chain: [], impact: null,
    cheapest: null, lock: null, cooldownLeft: 0, suggestedQty: 0,
    canLock: false, whyNot: '', entries: [], missing: [], text: '',
  };
  var st = _causal360Peek();
  var priceCache = {};
  if (st) {
    base.entries = st.entries.map(function (o) {
      var oc = _causal360Outcome(o, today, priceCache);
      return {
        docNo: o.docNo, storeId: o.storeId, storeName: o.storeName,
        inv: o.inv, supName: o.supName, qty: o.qty,
        unitPrice: o.unitPrice, marketPrice: o.marketPrice,
        prevPrice: o.prevPrice, changePct: o.changePct,
        orderDocNo: o.orderDocNo, totalYuan: o.totalYuan,
        day: o.day, dateTxt: _causal360Date(o.day),
        reviewDay: o.reviewDay, reviewTxt: _causal360Date(o.reviewDay),
        basis: o.basis, outcomeTxt: oc.text,
        outcomeDone: oc.done, diffYuan: oc.diffYuan,
      };
    });
  }
  var wantStore = (storeId != null && storeId !== '')
    ? storeId : _causal360SelStore;
  var store = (wantStore != null && wantStore !== '')
    ? _causal360Store(wantStore) : (_causal360Stores()[0] || null);
  if (!store) {
    base.text = (wantStore != null && wantStore !== '')
      ? '没认出这是哪家店，先从门店清单里选一家再看这件事怎么传到店里。'
      : '眼下还没有门店，等第一家店开起来再看食材价怎么传到店里。';
    base.missing.push(base.text);
    base.whyNot = base.text;
    return base;
  }
  base.store = { id: store.id, name: String(store.name || '没名字的店'),
    city: String(store.city || ''), kind: String(store.kind || '') };
  var revenue = (typeof store.revenue === 'number' && isFinite(store.revenue) &&
    store.revenue > 0) ? Math.round(store.revenue) : null;
  var sv = _causal360SupplyView(store.id, invName || _causal360SelInv);
  if (!sv) {
    base.text = base.store.name + '的食材行情与报价暂缺，这件事怎么传到店里先看不了。';
    base.missing.push('食材行情与供应商报价的账暂缺，先不编价、不编涨跌；' +
      '采购单那边对上账，这里就会把来龙去脉摆出来。');
    base.whyNot = '行情与报价暂缺，先不能提前锁价。';
    return base;
  }
  base.mainInv = Array.isArray(sv.mainInv) ? sv.mainInv : [];
  (Array.isArray(sv.missing) ? sv.missing : []).forEach(function (m) {
    base.missing.push(m);
  });
  var wantInv = invName || _causal360SelInv;
  var main = _causal360MainOf(sv, wantInv) ||
    _causal360MainOf(sv, sv.selInv) || base.mainInv[0] || null;
  if (!main) {
    base.text = base.store.name + '主要吃哪几味料暂缺，这件事怎么传到店里先看不了。';
    if (!base.missing.length) {
      base.missing.push('在售菜单和配方还没对上，主要食材暂缺，先不编单子。');
    }
    base.whyNot = '主要食材暂缺，先不能提前锁价。';
    return base;
  }
  base.selInv = main.inv;
  base.suggestedQty = Math.max(0,
    Math.min(20000, Math.round(+sv.suggestedQty || 0)));
  base.lock = sv.lock || null;
  base.cooldownLeft = Math.max(0, Math.round(+sv.cooldownLeft || 0));
  var cheapest = _causal360Cheapest(sv);
  base.cheapest = cheapest ? {
    id: cheapest.id, name: cheapest.name, kind: cheapest.kind,
    unitPrice: cheapest.unitPrice, lockUnitPrice: cheapest.lockUnitPrice,
    minQty: cheapest.minQty, arriveTxt: cheapest.arriveTxt,
    quotesCount: sv.quotes.length,
  } : null;
  /* 落到哪笔账：全是现账数字的加减乘除，只拆不扣。 */
  var impact = null;
  if (main.price != null && main.prevPrice != null && base.suggestedQty > 0) {
    var perUnit = _causal360Round2(
      Math.min(10000, Math.max(0, +main.price)) -
      Math.min(10000, Math.max(0, +main.prevPrice)));
    var weekYuan = Math.round(perUnit * base.suggestedQty);
    var dailyYuan = (main.dailyUse > 0)
      ? Math.round(perUnit * main.dailyUse) : null;
    impact = {
      perUnitYuan: perUnit, weekYuan: weekYuan, dailyYuan: dailyYuan,
      revenueYuan: revenue,
      revenueSharePct: (dailyYuan != null && revenue)
        ? Math.round(Math.abs(dailyYuan) / revenue * 1000) / 10 : null,
      text: perUnit > 0
        ? '▲ 照今天行情备一周量 ' + base.suggestedQty + ' 份量，货款比七天前' +
          '同量多花 ' + _causal360Money(weekYuan) +
          (dailyYuan != null
            ? '；一天多花约 ' + _causal360Money(dailyYuan) +
              (revenue
                ? '，占这家店一天营收 ' + _causal360Money(revenue) + ' 的约 ' +
                  impactShare(dailyYuan, revenue) + '%'
                : '，这家店一天营收暂缺，先不对照占比')
            : '；日耗暂缺，一天多花多少先算不了') +
          '。还没下单就没扣钱，真下单只在采购单那一笔里记。'
        : perUnit < 0
          ? '▼ 照今天行情备一周量 ' + base.suggestedQty + ' 份量，货款比七天前' +
            '同量少花 ' + _causal360Money(-weekYuan) +
            (dailyYuan != null
              ? '；一天少花约 ' + _causal360Money(-dailyYuan) +
                (revenue
                  ? '，占这家店一天营收 ' + _causal360Money(revenue) + ' 的约 ' +
                    impactShare(dailyYuan, revenue) + '%'
                  : '，这家店一天营收暂缺，先不对照占比')
              : '；日耗暂缺，一天少花多少先算不了') +
            '。还没下单就没扣钱，真下单只在采购单那一笔里记。'
          : '● 和七天前一个价，备一周量的货款不多不少。' +
            '还没下单就没扣钱，真下单只在采购单那一笔里记。',
    };
  }
  function impactShare(daily, rev) {
    return Math.round(Math.abs(daily) / rev * 1000) / 10;
  }
  base.impact = impact;
  /* 一步一步摆清：源头 → 报价 → 这家店 → 哪笔账 → 插手处 */
  var chain = [];
  chain.push({
    step: '源头',
    levelTxt: main.changePct == null ? '● 涨跌暂缺'
      : main.changePct > 0 ? '▲ 涨了'
      : main.changePct < 0 ? '▼ 跌了' : '● 没涨没跌',
    text: main.inv + '的行情：' +
      (main.prevPrice != null
        ? main.prevDateTxt + ' ' + _causal360Price(main.prevPrice) + ' 一份量，'
        : '七天前的价暂缺，') +
      '今天' + (main.price != null
        ? ' ' + _causal360Price(main.price) + ' 一份量'
        : '没行情价') + '，' + main.changeTxt + '。',
  });
  chain.push({
    step: '传到报价',
    levelTxt: cheapest ? '● 已有报价' : '● 报价暂缺',
    text: cheapest
      ? sv.quotes.length + ' 家供应商报了价，最低的是' + cheapest.name +
        '（' + cheapest.kind + '），现款 ' +
        _causal360Price(cheapest.unitPrice) + ' 一份量；签三十天锁价是 ' +
        _causal360Price(cheapest.lockUnitPrice) + ' 一份量，' +
        cheapest.arriveTxt + '到货。行情涨跌先传到这里，报价跟着动。'
      : '供应商报价暂缺，行情传到报价这一步先看不了，也不编报价。',
  });
  chain.push({
    step: '传到这家店',
    levelTxt: '● 落到店里',
    text: base.store.name + '在售 ' + main.dishes + ' 道菜用' + main.inv +
      (main.dailyUse
        ? '，一天约用 ' + main.dailyUse + ' 份量'
        : '，一天用多少暂缺') +
      (main.stockQty != null
        ? '，仓里还剩约 ' + main.stockQty + ' 份量' +
          (main.stockStatus ? '（' + main.stockStatus + '）' : '')
        : '，仓里剩多少暂缺') +
      '；照一周量备是 ' + base.suggestedQty + ' 份量。' +
      (sv.centralNote ? sv.centralNote : ''),
  });
  chain.push({
    step: '落到哪笔账',
    levelTxt: !impact ? '● 先算不了'
      : impact.perUnitYuan > 0 ? '▲ 货款多花'
      : impact.perUnitYuan < 0 ? '▼ 货款少花' : '● 不多不少',
    text: impact ? impact.text
      : '上期价或一周备货量暂缺，多花少花先算不了，不编数；' +
        '真下单的货款只在采购单那一笔里记。',
  });
  base.canLock = !!(main.price != null && cheapest && !base.lock &&
    base.cooldownLeft <= 0 && typeof supply356Order === 'function');
  base.whyNot = base.canLock ? ''
    : base.lock
      ? '● 这家店的' + main.inv + '已经跟' + base.lock.supName +
        '锁了价，' + base.lock.endTxt + '到期，到期前不用再签。' +
        base.lock.expectTxt
      : base.cooldownLeft > 0
        ? '▲ 这味料刚订过，还要隔 ' + base.cooldownLeft +
          ' 天才能再订，免得重复备货压仓。'
        : main.price == null
          ? main.inv + '今天没行情价，先不能提前锁价。'
          : !cheapest
            ? '供应商报价暂缺，先不能提前锁价。'
            : '采购单那边暂缺，先不能提前锁价。';
  chain.push({
    step: '你能插手',
    levelTxt: base.canLock ? '● 可以提前锁价' : '● 先不用插手',
    text: base.canLock
      ? '怕后面接着涨，就现在经采购单真下单、跟' + cheapest.name +
        '签三十天锁价：订一周量 ' + base.suggestedQty + ' 份量或两周量 ' +
        (base.suggestedQty * 2) + ' 份量，钱从公司现金出，锁住的价 ' +
        _causal360Price(cheapest.lockUnitPrice) +
        ' 一份量管三十天；行情跌了也照这个价付，锁的是不怕涨。'
      : base.whyNot,
  });
  base.chain = chain;
  base.known = main.price != null;
  base.text = base.store.name + '这期最吃' + main.inv + '，' +
    main.changeTxt + '；' +
    (impact
      ? (impact.perUnitYuan > 0
          ? '照今天行情备一周量，货款比七天前同量多花 ' +
            _causal360Money(impact.weekYuan) + '。'
          : impact.perUnitYuan < 0
            ? '照今天行情备一周量，货款比七天前同量少花 ' +
              _causal360Money(-impact.weekYuan) + '。'
            : '备一周量的货款和七天前不多不少。')
      : '多花少花先算不了，账上暂缺的地方卡上都写明了。');
  return base;
}

/* ---------- 干预：提前锁价，经采购单现有出口真下单 ---------- */
function causal360Lock(storeId, opts) {
  opts = (opts && typeof opts === 'object' && !Array.isArray(opts)) ? opts : {};
  var today = _causal360Day();
  var reject = function (reason, msg, extra) {
    var r = { ok: false, reason: reason, msg: msg };
    if (extra) Object.keys(extra).forEach(function (k) { r[k] = extra[k]; });
    _causal360Msg = msg;
    return r;
  };
  var store = (storeId == null || storeId === '')
    ? null : _causal360Store(storeId);
  if (!store) {
    return reject('store', '没认出这是哪家店，先选一家店再提前锁价，钱一分没动。');
  }
  if (typeof supply356View !== 'function' ||
      typeof supply356Order !== 'function') {
    return reject('missing',
      '食材行情与采购单的账暂缺，先不能提前锁价，钱一分没动。');
  }
  var view = causal360View(store.id, opts.inv || undefined);
  var main = _causal360MainOf(
    { mainInv: view.mainInv }, opts.inv || view.selInv);
  if (!main) {
    return reject('inv', '这家店在售菜里没用上「' + String(opts.inv || '') +
      '」，先从主要食材里选一味，钱一分没动。');
  }
  if (main.price == null) {
    return reject('price', main.inv + '今天没行情价，先不能提前锁价，钱一分没动。');
  }
  var sv = _causal360SupplyView(store.id, main.inv);
  var quotes = (sv && Array.isArray(sv.quotes)) ? sv.quotes : [];
  var quote = null;
  if (opts.quoteId != null && opts.quoteId !== '') {
    quotes.forEach(function (q) { if (q.id === opts.quoteId) quote = q; });
    if (!quote) {
      return reject('quote', '没认出这是哪家的报价，先看报价再选一家，钱一分没动。');
    }
  } else {
    quote = _causal360Cheapest(sv);
  }
  if (!quote) {
    return reject('missing', '供应商报价暂缺，先不能提前锁价，钱一分没动。');
  }
  if (view.lock) {
    return reject('locked', '这家店的' + main.inv + '已经跟' +
      view.lock.supName + '锁了价，到' + view.lock.endTxt +
      '才到期，到期前不用再签，钱一分没动。');
  }
  if (view.cooldownLeft > 0) {
    return reject('cooldown', '这味料刚订过，还要隔 ' + view.cooldownLeft +
      ' 天才能再订，免得重复备货压仓，钱一分没动。',
      { cooldownLeft: view.cooldownLeft });
  }
  var qty = Math.round(+opts.qty || 0);
  if (opts.qty != null && !(qty > 0)) {
    return reject('qty', '订多少份量得写个正数，钱一分没动。');
  }
  if (qty > 20000) {
    return reject('maxqty',
      '一单最多订 20000 份量，再多仓里放不下也容易坏，钱一分没动。');
  }
  if (!(qty > 0)) qty = Math.max(view.suggestedQty, quote.minQty || 0);
  /* 真动作只经采购单这一处出口：它拒绝就整笔不动，
   * 本卡台账也不记；它办成，钱与凭证都在采购单上。 */
  var r = null;
  try {
    r = supply356Order(store.id, main.inv, quote.id, {
      qty: qty, lockDays: _causal360Params.lockDays,
      confirm: opts.confirm === true,
      founderConfirmed: opts.founderConfirmed === true,
    });
  } catch (e) { r = null; }
  if (!r || !r.ok) {
    var msg = (r && r.msg)
      ? r.msg
      : '这单没能办成，钱一分没动，稍后再试。';
    return reject((r && r.reason) || 'settle', msg, {
      needConfirm: !!(r && r.needConfirm),
      needFounderConfirm: !!(r && r.needFounderConfirm),
      cost: (r && r.cost) || null,
    });
  }
  var reviewDay = today + _causal360Params.lockDays;
  var basis = store.name + '的' + main.inv + '：' +
    (main.prevPrice != null
      ? main.prevDateTxt + ' ' + _causal360Price(main.prevPrice) +
        ' 一份量，今天 ' + _causal360Price(main.price) + '，' +
        main.changeTxt + '；'
      : '七天前的价暂缺，今天 ' + _causal360Price(main.price) +
        ' 一份量；') +
    '在售 ' + main.dishes + ' 道菜用它' +
    (view.impact
      ? '，照今天行情备一周量货款比七天前同量' +
        (view.impact.weekYuan > 0
          ? '多花 ' + _causal360Money(view.impact.weekYuan)
          : view.impact.weekYuan < 0
            ? '少花 ' + _causal360Money(-view.impact.weekYuan)
            : '不多不少')
      : '') +
    '。老板亲手提前锁价：经采购单 ' + r.docNo + ' 向' + r.supName +
    '订 ' + r.qty + ' 份量并签三十天锁价，锁住 ' +
    _causal360Price(r.unitPrice) + ' 一份量，现款付清 ' +
    _causal360Money(r.totalYuan) + '，' + _causal360Date(reviewDay) +
    '到期回看结果。';
  var st = _causal360Ensure();
  var docNo = '';
  if (st) {
    var seq = _causal360NextSeq(st);
    docNo = _causal360DocNo(seq, today);
    st.seq = seq;
    st.entries.unshift({
      id: 'causal360-' + seq, docNo: docNo, kind: 'lock',
      storeId: store.id, storeName: String(store.name || ''),
      inv: main.inv, supId: r.supId, supName: r.supName,
      qty: r.qty, unitPrice: r.unitPrice, marketPrice: main.price,
      prevPrice: main.prevPrice, changePct: main.changePct,
      orderDocNo: r.docNo, totalYuan: r.totalYuan,
      day: today, reviewDay: reviewDay, basis: basis,
    });
    var clean = _causal360Peek(); /* 记完再清洗一遍，账面和存档一个样 */
    if (clean) GAME.state.cross.causal360 = clean;
  }
  _causal360Pending = null;
  _causal360Msg = '✓ 提前锁价办完了：' + store.name + '经采购单 ' +
    r.docNo + ' 向' + r.supName + '订 ' + r.qty + ' 份量' + main.inv +
    '，现款付清 ' + _causal360Money(r.totalYuan) + '，锁住 ' +
    _causal360Price(r.unitPrice) + ' 一份量管三十天，' +
    _causal360Date(reviewDay) + '到期。这件事的来龙去脉记在下面台账里' +
    (docNo ? '（' + docNo + '）' : '') + '，到期回来看省没省。';
  return {
    ok: true, docNo: docNo, orderDocNo: r.docNo, storeId: store.id,
    inv: main.inv, supId: r.supId, supName: r.supName, qty: r.qty,
    unitPrice: r.unitPrice, marketPrice: main.price,
    prevPrice: main.prevPrice, changePct: main.changePct,
    totalYuan: r.totalYuan, day: today, dateTxt: _causal360Date(today),
    reviewDay: reviewDay, reviewTxt: _causal360Date(reviewDay),
    basis: basis, msg: _causal360Msg,
  };
}

/* ---------- 卡片（深玻璃、暖象牙、墨绿、黄铜金） ---------- */
function _causal360BtnStyle(active) {
  return 'min-height:44px;padding:8px 14px;margin:4px 6px 4px 0;' +
    'border-radius:10px;border:1px solid #b08d3e;cursor:pointer;' +
    (active
      ? 'background:#14532d;color:#fbf6ea;font-weight:700'
      : 'background:#fbf6ea;color:#17352b');
}
function _causal360Row(label, valueTxt, note) {
  return '<div style="display:flex;justify-content:space-between;gap:12px;' +
    'padding:5px 0;border-top:1px solid rgba(176,141,62,.35)">' +
    '<span>' + _causal360Esc(label) +
    (note ? ' <span style="opacity:.78;font-size:12px">' +
      _causal360Esc(note) + '</span>' : '') +
    '</span><span style="font-weight:600;white-space:nowrap;color:#f3d98b">' +
    _causal360Esc(valueTxt) + '</span></div>';
}
function causal360CardHTML(storeId) {
  var view = causal360View(storeId);
  var html = '<div class="causal360-card" style="' +
    'background:linear-gradient(180deg,rgba(16,37,30,.96),rgba(20,83,45,.88));' +
    'color:#fbf6ea;border:1px solid #b08d3e;border-radius:14px;' +
    'padding:14px 16px;box-shadow:0 10px 28px rgba(0,0,0,.28)">';
  html += '<div style="opacity:.88;font-size:12px">' +
    '采购经理王磊把这味料的价摆在桌上：行情怎么变的、报价怎么跟着动、' +
    '传到这家店多花还是少花，都一步一步写在下面。账上没记上的就写暂缺，' +
    '不编数。怕接着涨，你可以亲手提前锁价，钱经采购单真付清。' +
    '</div>';
  if (_causal360Msg) {
    html += '<div role="status" style="margin:6px 0">' +
      _causal360Esc(_causal360Msg) + '</div>';
  }
  if (_causal360Pending) {
    html += '<div style="margin:6px 0">' +
      '<button type="button" data-causal360-confirm="1" style="' +
      _causal360BtnStyle(true) + '">确认提前锁价，钱从公司现金出</button>' +
      '<button type="button" data-causal360-cancel="1" style="' +
      _causal360BtnStyle(false) + '">先不锁了</button></div>';
  }
  if (view.stores.length > 1) {
    html += '<div style="margin:6px 0">';
    view.stores.forEach(function (s) {
      var active = !!(view.store && String(view.store.id) === String(s.id));
      html += '<button type="button" data-causal360-store="' +
        _causal360Esc(s.id) + '" aria-pressed="' +
        (active ? 'true' : 'false') + '" style="' +
        _causal360BtnStyle(active) + '">' +
        _causal360Esc(s.name) + '</button>';
    });
    html += '</div>';
  }
  if (!view.store || !view.chain.length) {
    view.missing.forEach(function (m) {
      html += '<div style="margin:6px 0">' + _causal360Esc(m) + '</div>';
    });
    html += '</div>';
    return html;
  }
  html += '<div style="margin:6px 0">' + _causal360Esc(view.text) + '</div>';
  if (view.mainInv.length > 1) {
    html += '<div style="margin:6px 0">';
    view.mainInv.forEach(function (m) {
      var active = m.inv === view.selInv;
      html += '<button type="button" data-causal360-inv="' +
        _causal360Esc(m.inv) + '" aria-pressed="' +
        (active ? 'true' : 'false') + '" style="' +
        _causal360BtnStyle(active) + '">' + (active ? '● ' : '') +
        _causal360Esc(m.inv) + '</button>';
    });
    html += '</div>';
  }
  html += '<div style="font-weight:700;color:#f3d98b;margin-top:8px">' +
    _causal360Esc(view.store.name) + ' · ' + _causal360Esc(view.selInv) +
    '怎么传到店里</div>';
  view.chain.forEach(function (c, i) {
    html += '<div style="padding:5px 0;border-top:1px solid rgba(176,141,62,.35)">' +
      '<span style="font-weight:700;color:#f3d98b">' + (i + 1) + '. ' +
      _causal360Esc(c.step) + '</span> ' +
      '<span style="opacity:.85;font-size:12px">' +
      _causal360Esc(c.levelTxt) + '</span>' +
      '<div>' + _causal360Esc(c.text) + '</div></div>';
  });
  if (view.canLock && view.cheapest) {
    var qty = Math.max(view.suggestedQty * _causal360QtyMult,
      view.cheapest.minQty || 0);
    html += '<div style="margin:6px 0">' +
      '<button type="button" data-causal360-qty="1" aria-pressed="' +
      (_causal360QtyMult === 1 ? 'true' : 'false') + '" style="' +
      _causal360BtnStyle(_causal360QtyMult === 1) + '">订一周量 ' +
      view.suggestedQty + ' 份量</button>' +
      '<button type="button" data-causal360-qty="2" aria-pressed="' +
      (_causal360QtyMult === 2 ? 'true' : 'false') + '" style="' +
      _causal360BtnStyle(_causal360QtyMult === 2) + '">订两周量 ' +
      (view.suggestedQty * 2) + ' 份量</button></div>';
    html += '<div style="margin:6px 0">' +
      '<button type="button" data-causal360-lock="1" style="' +
      _causal360BtnStyle(true) + '">亲手提前锁价：跟' +
      _causal360Esc(view.cheapest.name) + '订 ' + qty + ' 份量，锁住 ' +
      _causal360Price(view.cheapest.lockUnitPrice) +
      ' 一份量管三十天</button>' +
      '<div style="opacity:.78;font-size:12px">经采购单真下单、现款付清，' +
      '货款运费冷链费都在那一单里拆清；大额会先请你亲手确认。</div></div>';
  }
  view.missing.forEach(function (m) {
    html += '<div style="opacity:.78;font-size:12px;margin:4px 0">' +
      _causal360Esc(m) + '</div>';
  });
  var mine = view.entries.filter(function (o) {
    return String(o.storeId) === String(view.store.id);
  });
  if (mine.length) {
    html += '<div style="font-weight:700;color:#f3d98b;margin-top:8px">' +
      '这家店插过手的事</div>';
    mine.slice(0, 6).forEach(function (o) {
      html += _causal360Row(o.dateTxt + ' · ' + o.docNo,
        '锁价 ' + _causal360Price(o.unitPrice),
        o.inv + ' ' + o.qty + ' 份量 · ' + o.supName + '，采购单 ' +
        o.orderDocNo + ' 现款付清 ' + _causal360Money(o.totalYuan) +
        '，' + o.reviewTxt + '到期回看');
      html += '<div style="opacity:.88;font-size:12px;margin:2px 0">' +
        _causal360Esc(o.outcomeTxt) + '</div>';
    });
  }
  html += '</div>';
  return html;
}
function causal360Bind(box, rerender) {
  if (!box || !box.querySelectorAll) return;
  var draw = (typeof rerender === 'function') ? rerender
    : function () {
        if (box) {
          box.innerHTML = causal360CardHTML(_causal360SelStore);
          causal360Bind(box);
        }
      };
  var bindAll = function (sel, fn) {
    box.querySelectorAll(sel).forEach(function (b) {
      if (b._causal360Bound) return; /* 同一按钮绑两次会点一次办两遍 */
      b._causal360Bound = true;
      b.addEventListener('click', function () { fn(b); });
    });
  };
  bindAll('[data-causal360-store]', function (b) {
    _causal360SelStore = b.getAttribute('data-causal360-store');
    _causal360Pending = null;
    draw();
  });
  bindAll('[data-causal360-inv]', function (b) {
    _causal360SelInv = b.getAttribute('data-causal360-inv');
    _causal360Pending = null;
    draw();
  });
  bindAll('[data-causal360-qty]', function (b) {
    _causal360QtyMult = (+b.getAttribute('data-causal360-qty') === 2) ? 2 : 1;
    _causal360Pending = null;
    draw();
  });
  var place = function (confirmed) {
    var view = causal360View(_causal360SelStore, _causal360SelInv);
    if (!view.store) { draw(); return; }
    var qty = Math.max(view.suggestedQty * _causal360QtyMult,
      view.cheapest ? (view.cheapest.minQty || 0) : 0);
    var r = causal360Lock(view.store.id, {
      inv: view.selInv, qty: qty,
      confirm: !!confirmed, founderConfirmed: !!confirmed,
    });
    if (!r.ok && (r.needConfirm || r.needFounderConfirm)) {
      _causal360Pending = { storeId: view.store.id, inv: view.selInv,
        qty: qty, day: _causal360Day() };
      _causal360SelStore = view.store.id;
      _causal360SelInv = view.selInv;
    } else {
      _causal360Pending = null;
    }
    draw();
  };
  bindAll('[data-causal360-lock]', function () { place(false); });
  bindAll('[data-causal360-confirm]', function () {
    if (!_causal360Pending) { draw(); return; }
    _causal360Pending = null;
    place(true);
  });
  bindAll('[data-causal360-cancel]', function () {
    _causal360Pending = null;
    _causal360Msg = '这回先不锁了，钱一分没动。';
    draw();
  });
}
/* 供应链中心或单店详情挂载：整张卡摆到眼前，点选锁价后重画。 */
function causal360Mount(el, storeId, rerender) {
  if (!el || typeof document === 'undefined' || !document.createElement) return false;
  if (storeId != null && storeId !== '') _causal360SelStore = storeId;
  var card = document.createElement('div');
  card.className = 'miniCard glass';
  card.style.marginBottom = '12px';
  card.innerHTML = '<h4>这件事怎么传到店里</h4><div id="causal360Box"></div>';
  el.appendChild(card);
  var box = card.querySelector ? card.querySelector('#causal360Box') : null;
  if (!box) return false;
  var draw = function () {
    box.innerHTML = causal360CardHTML(_causal360SelStore);
    causal360Bind(box, typeof rerender === 'function' ? rerender : draw);
  };
  draw();
  return true;
}
/* ================= 这件事怎么传到店里结束 v3.60 ================= */
