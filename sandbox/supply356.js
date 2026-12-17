/* ================= 门店采购单（sandbox/supply356.js）v3.56 =================
 * 六套门店运营账的第一套先落到一家店眼前：老板选一家店，
 * 看这家店在售菜最吃哪几味料、今天什么价、比七天前涨了
 * 还是跌了，再把两三家供应商的报价摆在一起比——单价、平
 * 日账期、起订量、质量、运费和冷链费拆开列——亲手选一家
 * 现款下单，或顺手签三十天锁价。钱真从公司现金出，凭证
 * 真记一笔，锁住的价往后真按那个价给这家店备这味料。
 *
 * 读数从哪来（只读现账，不另造一本）：
 *   - 主要食材读在售菜单的配方：在售菜里哪味料用得最凶、
 *     占的钱最多，就排在前面；菜单或配方读不到就明说暂
 *     缺，不编食材单。日耗读库存账上那一行（读不到就只
 *     给起订量档位，不估用量）。
 *   - 行情价读 dishInvUnitPrice（城里行情账，守卫读），
 *     上期价读七天前同一味料的价，涨跌照两个价算；行情
 *     账不在场时退回常价表并明说暂缺上期涨跌。中央仓在
 *     途单和应付只窥视已有账（不调会补种子的入口），有
 *     就报一句，免得同一批货两边重复订。
 *   - 报价里的现供供应商读中央厨房名册已有那几家（名
 *     称、价格指数、账期、质量分、准时率都是现账），备
 *     选家读名册上记的备选名，集采家是城里常来报价的那
 *     几家轮着来；报价单价照现行规矩算：行情价 × 价格
 *     指数 × 账期折算，本卡现款付清，所以按现款价成交，
 *     平日账期价另列一行给老板比。运费、冷链费、起订量
 *     是这张采购单的送货规矩，卡上拆开写明。
 *
 * 钱只走一个出口，防双计：
 *   - 下单真扣公司现金（GAME.state.money.cash，单位元），
 *     只经 GAME.mut.money.spend 一处，科目 food、挂这家
 *     店号，与中央厨房采购同科目同账；凭证记在本卡账里
 *     （单号、来源、依据、日子、金额拆分），总账流水里
 *     也能对上同一笔。同一批货不要在中央仓和这张单上
 *     重复订，卡上写明了。
 *   - 锁价的影响只经本卡下单价一处兑现：签了锁价，三十
 *     天里这家店再向这家供应商订这味料，一律按锁住的单
 *     价成交，行情涨了省下的、跌了多付的，卡上按今天行
 *     情算预计差额给老板看。不去改每份菜的食材钱——那
 *     一处已有合作基地锁价在管，再叠一层同一味料的便宜
 *     就算两遍了；也不另造来客或成本的折算。预计影响只
 *     展示，真金白银只在下单那一笔里。
 *   - 拒绝零副作用：假店、没这味料、没这家报价、没到起
 *     订量、现金不够、同店同料三天内刚订过、大额没亲手
 *     确认、锁价还没到期又签新的，一律整笔不动——不扣
 *     钱、不落键、不留半张单。大额另过既有重大事项核对
 *     （governanceMajorExecuteGate 守卫读，与水电账单同
 *     一道门），没确认之前一分钱不动。
 * 状态挂 GAME.state.cross.supply356（随全量克隆进存档，
 * 存档格式仍为 1），懒种子：只看卡、比价、选店选料都不
 * 落键，第一次真下单才落键；旧档没有这一格照常打开，开
 * 局零变化。读档清洗只认白名单字段，锁价表按单据重建，
 * 原型键和多余格子写不进来。文案只写游戏世界的事，日期
 * 一律年月日，按钮不小于 44px，涨跌锁价带字带形不只靠
 * 颜色。
 *
 * 集成（集成组）接线点：
 *   - 拼版清单加本文件一块，并同步 twin 仓库 sandbox/
 *     镜像再拼版；排在 dish/dishes.js 与 kitchen/kitchen.js
 *     之后最好（行情价与供应商名册读得到），不在场也守卫
 *     降级、明说暂缺。
 *   - 界面：单店详情或供应链中心挂 supply356Mount(el,
 *     店id) 一行（自带选店、选料、比价、下单与锁价，
 *     第三个参数可给整页重画回调）；或摆
 *     supply356CardHTML(店id) 后 supply356Bind(box, 重画
 *     函数) 绑按钮。只读数据调 supply356View(店id)，
 *     下单调 supply356Order(店id, 食材名, 报价id,
 *     { qty, lockDays, confirm, founderConfirmed })。
 *   - 日界：不需要。锁价到期、冷却都是看单时按日子现
 *     算，不靠日推进扣钱或改价。
 *   - 读档后调 supply356Restore(存档里的
 *     cross.supply356，旧档传 undefined 清残留）。
 * 函数名查重：supply356 / _sup356 前缀在 sandbox 内无重
 * 名（2026-12-16 grep 核过，node_modules 除外）。 */
var _sup356Params = {
  cooldownDays: 3,        /* 同店同料订过之后隔这么多天再订 */
  lockDays: 30,           /* 短期锁价签这么多天 */
  lockCarryPer30: 0.004,  /* 锁价比当日报价高这么多（对方替你担涨价） */
  confirmLineYuan: 20000, /* 一笔到这个数须老板亲手确认 */
  maxQty: 20000,          /* 一单最多订这么多份量 */
  orderCap: 60,           /* 采购单留最近这么多张 */
  topInv: 4,              /* 主要食材摆前这么多味 */
  baseTermsDays: 38,      /* 平日账期折算的锚（与中央厨房同规矩） */
  termsPricePerDay: 0.0008,
  freightBaseYuan: 120,   /* 一趟送货起步价 */
  freightPerUnit: 0.08,   /* 每份量运费 */
  coldPerUnit: 0.12,      /* 冷链每份量加收 */
  coldMinYuan: 60,        /* 冷链一趟最少收这么多 */
};
var _sup356ColdInv = ['五花肉（冷鲜）', '青菜（时令）', '冻品虾仁',
  '鸡蛋', '鸡肉', '牛肉', '鱼', '虾'];
var _sup356Outsiders = ['华南食材集采', '粤港澳供应链', '珠三角食品配送'];
var _sup356SelStore = null;  /* 卡上点选的门店，只存页面变量 */
var _sup356SelInv = '';      /* 卡上点选的食材，只存页面变量 */
var _sup356QtyMult = 1;      /* 订一周量还是两周量，只存页面变量 */
var _sup356Msg = '';
var _sup356Pending = null;   /* 等老板确认的那一单，只存页面变量 */

/* ---------- 小工具 ---------- */
function _sup356Esc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
  });
}
function _sup356Num(v, lo, hi, dft) {
  var n = +v;
  if (!isFinite(n)) return dft;
  return Math.max(lo, Math.min(hi, n));
}
function _sup356Round2(n) { return Math.round((+n || 0) * 100) / 100; }
function _sup356Day() {
  try { return Math.floor(GAME.state.time.day); } catch (e) {}
  try { return (typeof gDay !== 'undefined' && isFinite(+gDay)) ? Math.floor(+gDay) : 214; }
  catch (e) { return 214; }
}
function _sup356Date(day) {
  try { if (typeof fmtDate === 'function') return fmtDate(day); } catch (e) {}
  var dt = new Date(2026, 4, 4 + (Math.floor(day) - 1));
  return dt.getFullYear() + '年' + (dt.getMonth() + 1) + '月' + dt.getDate() + '日';
}
function _sup356Money(yuan) {
  var n = Math.round(+yuan || 0);
  return (n < 0 ? '-¥' : '¥') + Math.abs(n).toLocaleString('zh-CN');
}
function _sup356Price(yuan) {
  var n = _sup356Round2(yuan);
  return '¥' + n.toLocaleString('zh-CN',
    { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}
function _sup356Hash(s) {
  var h = 0, str = String(s || '');
  for (var i = 0; i < str.length; i++) h = (h * 31 + str.charCodeAt(i)) % 100000;
  return h;
}
function _sup356Cash() {
  try {
    var c = GAME.state.money.cash;
    return (typeof c === 'number' && isFinite(c)) ? c : null;
  } catch (e) { return null; }
}

/* ---------- 状态：懒种子只看不落键、坏档清洗 ---------- */
function _sup356HasState() {
  try {
    return !!(typeof GAME !== 'undefined' && GAME.state && GAME.state.cross &&
      GAME.state.cross.supply356 &&
      typeof GAME.state.cross.supply356 === 'object' &&
      !Array.isArray(GAME.state.cross.supply356));
  } catch (e) { return false; }
}
function _sup356Blank(today) {
  var locks = {};
  try { Object.setPrototypeOf(locks, null); } catch (e) {}
  return { v: 1, seq: 0, engagedDay: today, orders: [], locks: locks };
}
function _sup356LockKey(storeId, inv) {
  return String(storeId) + '|' + String(inv || '');
}
/* 坏档清洗：只认白名单字段，金额按拆分重算对平，未来日子
 * 收回今天，锁价表不认存档里的键、按锁价单据重建，原型
 * 键和多余格子一律丢掉。只清洗已有状态，不给旧档添格。 */
function _sup356Clean(st) {
  if (!st || typeof st !== 'object' || Array.isArray(st)) return null;
  var today = _sup356Day();
  var seen = {};
  var orders = [];
  (Array.isArray(st.orders) ? st.orders : []).slice(0, 300).forEach(function (o) {
    if (!o || typeof o !== 'object' || Array.isArray(o)) return;
    var docNo = String(o.docNo || '').slice(0, 32);
    var inv = String(o.inv || '').slice(0, 40);
    var supName = String(o.supName || '').slice(0, 40);
    if (!docNo || !inv || !supName || seen[docNo]) return;
    if (o.storeId == null || o.storeId === '') return;
    seen[docNo] = true;
    var qty = Math.round(_sup356Num(o.qty, 1, _sup356Params.maxQty, 0));
    var unit = _sup356Round2(_sup356Num(o.unitPrice, 0.01, 100000, 0));
    if (!(qty > 0) || !(unit > 0)) return;
    var goods = Math.round(qty * unit);
    var freight = Math.round(_sup356Num(o.freightYuan, 0, 10000000, 0));
    var cold = Math.round(_sup356Num(o.coldYuan, 0, 10000000, 0));
    var day = Math.min(today, Math.round(_sup356Num(o.day, 0, 100000, 0)));
    var lockDays = Math.min(30, Math.round(_sup356Num(o.lockDays, 0, 90, 0)));
    orders.push({
      id: String(o.id || docNo).slice(0, 32), docNo: docNo,
      storeId: o.storeId,
      storeName: String(o.storeName || '').slice(0, 40),
      inv: inv, supId: String(o.supId || '').slice(0, 40), supName: supName,
      qty: qty, unitPrice: unit,
      marketPrice: _sup356Round2(_sup356Num(o.marketPrice, 0, 100000, 0)),
      goodsYuan: goods, freightYuan: freight, coldYuan: cold,
      totalYuan: goods + freight + cold,
      termsDays: Math.round(_sup356Num(o.termsDays, 0, 365, 0)),
      quality: Math.round(_sup356Num(o.quality, 0, 100, 0)),
      day: day, arriveDay: Math.round(_sup356Num(o.arriveDay, day, day + 30, day)),
      lockDays: lockDays,
      lockEndDay: lockDays > 0
        ? Math.min(day + 30, Math.round(_sup356Num(o.lockEndDay, day, day + 90, day + lockDays))) : 0,
      basis: String(o.basis || '').slice(0, 200),
    });
  });
  orders.sort(function (a, b) { return b.day - a.day; });
  var seqSeen = 0;
  orders.forEach(function (o) { var m = /-(\d+)$/.exec(o.docNo); if (m) seqSeen = Math.max(seqSeen, +m[1]); });
  if (orders.length > _sup356Params.orderCap) {
    var kept = orders.slice(0, _sup356Params.orderCap);
    orders.slice(_sup356Params.orderCap).forEach(function (o) {
      if ((o.lockDays > 0 && o.lockEndDay >= today) || today - o.day < _sup356Params.cooldownDays) kept.push(o);
    });
    orders = kept;
  }
  var locks = {};
  try { Object.setPrototypeOf(locks, null); } catch (e) {}
  orders.forEach(function (o) {
    if (!(o.lockDays > 0) || o.lockEndDay < today) return;
    var key = _sup356LockKey(o.storeId, o.inv);
    if (locks[key]) return; /* 同店同料只认最近一张锁价单 */
    locks[key] = {
      storeId: o.storeId, inv: o.inv, supId: o.supId, supName: o.supName,
      unitPrice: o.unitPrice, startDay: o.day, endDay: o.lockEndDay,
      docNo: o.docNo,
    };
  });
  var clean = {
    v: 1,
    seq: Math.max(seqSeen, Math.round(_sup356Num(st.seq, 0, 1000000, orders.length))),
    engagedDay: Math.min(today, Math.round(_sup356Num(st.engagedDay, 0, 100000, 0))),
    orders: orders, locks: locks,
  };
  return clean;
}
function _sup356Peek() {
  if (!_sup356HasState()) return null;
  try {
    var clean = _sup356Clean(GAME.state.cross.supply356);
    if (clean) GAME.state.cross.supply356 = clean;
    return clean;
  } catch (e) { return null; }
}
function _sup356Ensure() {
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return null;
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object' ||
      Array.isArray(GAME.state.cross)) {
    GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  if (!_sup356HasState()) GAME.state.cross.supply356 = _sup356Blank(_sup356Day());
  return _sup356Peek();
}
/* 读档后以存档为准：传存档里的 supply356，旧档传
 * undefined 删掉残留，不串档。 */
function supply356Restore(saved) {
  if (arguments.length === 0) return _sup356Peek();
  _sup356Msg = ''; _sup356Pending = null;
  _sup356SelStore = null; _sup356SelInv = ''; _sup356QtyMult = 1;
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return null;
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object' ||
      Array.isArray(GAME.state.cross)) {
    GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  if (saved && typeof saved === 'object' && !Array.isArray(saved)) {
    GAME.state.cross.supply356 =
      _sup356Clean(JSON.parse(JSON.stringify(saved)));
  } else {
    delete GAME.state.cross.supply356;
  }
  return _sup356Peek();
}

/* ---------- 读现账（只读，不落键、不改原账） ---------- */
function _sup356Stores() {
  try {
    var list = (typeof GAME !== 'undefined' && GAME.state && GAME.state.stores)
      ? GAME.state.stores.list : null;
    return Array.isArray(list)
      ? list.filter(function (s) { return s && s.id != null && s.id !== ''; }) : [];
  } catch (e) { return []; }
}
function _sup356Store(storeId) {
  var list = _sup356Stores();
  if (storeId == null || storeId === '') {
    var want = _sup356SelStore;
    var found = null;
    list.forEach(function (s) { if (String(s.id) === String(want)) found = s; });
    return found || list[0] || null;
  }
  var hit = null;
  list.forEach(function (s) { if (String(s.id) === String(storeId)) hit = s; });
  return hit;
}
/* 行情价：先读城里行情账，读不到退回常价表并标明。 */
function _sup356Spot(inv, day) {
  try {
    if (typeof dishInvUnitPrice === 'function') {
      var p = +dishInvUnitPrice(inv, day);
      if (isFinite(p) && p > 0) return { price: _sup356Round2(p), src: '行情' };
    }
  } catch (e) {}
  try {
    if (typeof SCMOPS_PRICE !== 'undefined' && SCMOPS_PRICE &&
        +SCMOPS_PRICE[inv] > 0) {
      return { price: _sup356Round2(+SCMOPS_PRICE[inv]), src: '常价' };
    }
  } catch (e) {}
  try {
    var fb = (typeof KITCHEN_PARAMS !== 'undefined' && KITCHEN_PARAMS &&
      KITCHEN_PARAMS.supply) ? KITCHEN_PARAMS.supply.spotFallback : null;
    if (fb && +fb[inv] > 0) return { price: _sup356Round2(+fb[inv]), src: '常价' };
  } catch (e) {}
  return { price: 0, src: '' };
}
/* 库存账那一行：[食材名, 现有量, 日耗, 可供天数, 状态] */
function _sup356StockRow(inv) {
  try {
    var items = (typeof GAME !== 'undefined' && GAME.state && GAME.state.inventory)
      ? GAME.state.inventory.items : null;
    if (!Array.isArray(items)) return null;
    for (var i = 0; i < items.length; i++) {
      var row = items[i];
      if (!row || row[0] !== inv) continue;
      var qtyM = String(row[1] == null ? '' : row[1]).match(/[\d,]+(\.\d+)?/);
      var dayM = String(row[2] == null ? '' : row[2]).match(/[\d,]+(\.\d+)?/);
      return {
        qty: qtyM ? +qtyM[0].replace(/,/g, '') : null,
        dailyUse: dayM ? +dayM[0].replace(/,/g, '') : null,
        status: String(row[4] || ''),
      };
    }
  } catch (e) {}
  return null;
}
/* 主要食材：在售菜配方里用得最凶、占钱最多的几味。 */
function _sup356MainInv(today) {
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
      a.perRoundQty = _sup356Round2(a.perRoundQty + (+r.qty));
      a.dishes += 1;
    });
  });
  if (!dishCount || !Object.keys(agg).length) {
    out.missing = '在售菜还没配上配方，主要食材暂缺，先不编单子。';
    return out;
  }
  out.list = Object.keys(agg).map(function (k) {
    var a = agg[k];
    var now = _sup356Spot(a.inv, today);
    var prev = now.src === '行情' ? _sup356Spot(a.inv, today - 7) : { price: 0, src: '' };
    var stock = _sup356StockRow(a.inv);
    var changePct = (now.price > 0 && prev.price > 0)
      ? _sup356Round2((now.price - prev.price) / prev.price * 100) : null;
    return {
      inv: a.inv, dishes: a.dishes, perRoundQty: a.perRoundQty,
      price: now.price > 0 ? now.price : null, priceSrc: now.src,
      prevPrice: prev.price > 0 ? prev.price : null,
      prevDateTxt: _sup356Date(today - 7),
      changePct: changePct,
      changeTxt: changePct == null ? '上期价暂缺，涨跌先看不了'
        : changePct > 0 ? '▲ 比七天前涨了 ' + changePct + '%'
        : changePct < 0 ? '▼ 比七天前跌了 ' + Math.abs(changePct) + '%'
        : '● 和七天前一个价，没涨没跌',
      stockQty: stock ? stock.qty : null,
      dailyUse: (stock && stock.dailyUse > 0) ? stock.dailyUse : null,
      stockStatus: stock ? stock.status : '',
      weight: a.perRoundQty * (now.price > 0 ? now.price : 1),
    };
  }).sort(function (x, y) { return y.weight - x.weight; })
    .slice(0, _sup356Params.topInv);
  out.list.forEach(function (x) { delete x.weight; });
  return out;
}
/* 供应商名册：窥视中央厨房已有账，不调会补种子的入口；
 * 账还没落键时读名册常表，读不到就明说暂缺。 */
function _sup356Roster() {
  try {
    var k = (typeof GAME !== 'undefined' && GAME.state) ? GAME.state.kitchen : null;
    if (k && Array.isArray(k.suppliers) && k.suppliers.length) {
      return k.suppliers.filter(function (s) {
        return s && typeof s.id === 'string' && typeof s.name === 'string' && s.inv;
      });
    }
  } catch (e) {}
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
/* 中央仓那批货的影子：在途几单、应付多少，提醒别重复订。 */
function _sup356CentralNote(inv) {
  try {
    var k = (typeof GAME !== 'undefined' && GAME.state) ? GAME.state.kitchen : null;
    if (!k || !k.supply) return '';
    var flying = (Array.isArray(k.supply.deliveries) ? k.supply.deliveries : [])
      .filter(function (d) { return d && d.inv === inv && d.state === '在途'; }).length;
    var payable = 0;
    (Array.isArray(k.supply.payables) ? k.supply.payables : []).forEach(function (p) {
      if (p && p.state !== '已付' && String(p.note || '').indexOf(inv) >= 0) {
        payable += Math.max(0, Math.round(+p.amount || 0));
      }
    });
    if (!flying && !payable) return '';
    return '中央仓那边这味料还有' +
      (flying ? ' ' + flying + ' 单在途' : '') +
      (payable ? '、应付 ' + _sup356Money(payable) + ' 没付' : '') +
      '，这张单是这家店自己备的，别和那批重复订。';
  } catch (e) { return ''; }
}
function _sup356TermsMult(termsDays) {
  return 1 + ((+termsDays || 0) - _sup356Params.baseTermsDays) *
    _sup356Params.termsPricePerDay;
}
function _sup356Freight(qty, inv) {
  var freight = Math.round(_sup356Params.freightBaseYuan +
    qty * _sup356Params.freightPerUnit);
  var cold = _sup356ColdInv.indexOf(inv) >= 0
    ? Math.max(_sup356Params.coldMinYuan,
        Math.round(qty * _sup356Params.coldPerUnit)) : 0;
  return { freightYuan: freight, coldYuan: cold };
}
/* 两三家报价：现供家读名册现账，备选家读名册备选名，
 * 集采家轮着来报价；单价照行情价 × 价格指数 × 账期折算，
 * 本卡现款付清，成交价按现款算，平日账期价另列。 */
function _sup356Quotes(inv, spotPrice, today) {
  if (!(spotPrice > 0)) return [];
  var roster = _sup356Roster();
  var matches = roster.filter(function (s) { return s.inv === inv; });
  var quotes = [];
  matches.slice(0, 2).forEach(function (sup, i) {
    var terms = Math.round(_sup356Num(sup.termsDays, 0, 365,
      _sup356Params.baseTermsDays));
    var idx = _sup356Num(sup.priceIdx, 0.5, 2, 1);
    var quality = Math.round(_sup356Num(sup.qualityScore, 0, 100,
      Math.max(60, Math.min(99, (+sup.onTime || 95) - 4))));
    quotes.push({
      id: sup.id, name: sup.name, kind: i === 0 ? '现供' : '同行在供',
      priceIdx: idx, termsDays: terms, quality: quality,
      onTime: Math.round(_sup356Num(sup.onTime, 0, 100, 95)),
      minQty: 50, leadDays: 2,
    });
  });
  var first = matches[0];
  if (first && first.alt && quotes.length < 3) {
    quotes.push({
      id: 'alt-' + first.id, name: String(first.alt), kind: '备选',
      priceIdx: _sup356Round2(_sup356Num(first.priceIdx, 0.5, 2, 1) + 0.01),
      termsDays: 30, quality: 88, onTime: 95, minQty: 100, leadDays: 3,
    });
  }
  if (quotes.length < 3) {
    var h = _sup356Hash(inv + '|outsider');
    quotes.push({
      id: 'out-' + (h % _sup356Outsiders.length),
      name: _sup356Outsiders[h % _sup356Outsiders.length], kind: '集采报价',
      priceIdx: _sup356Round2(0.99 + (h % 6) * 0.01),
      termsDays: [15, 30, 45][h % 3],
      quality: 84 + (h % 9), onTime: 92 + (h % 6),
      minQty: 200, leadDays: 4,
    });
  }
  return quotes.map(function (q) {
    q.unitPrice = _sup356Round2(spotPrice * q.priceIdx * _sup356TermsMult(0));
    q.termsUnitPrice = _sup356Round2(spotPrice * q.priceIdx *
      _sup356TermsMult(q.termsDays));
    q.lockUnitPrice = _sup356Round2(q.unitPrice *
      (1 + _sup356Params.lockCarryPer30));
    q.arriveTxt = _sup356Date(today + q.leadDays);
    return q;
  });
}
function _sup356SuggestedQty(main, quote) {
  var min = quote ? quote.minQty : 50;
  if (main && main.dailyUse > 0) {
    return Math.max(min, Math.min(_sup356Params.maxQty,
      Math.ceil(main.dailyUse * 7)));
  }
  return Math.max(min, 100);
}
function _sup356ActiveLock(st, storeId, inv, today) {
  if (!st) return null;
  var lock = st.locks[_sup356LockKey(storeId, inv)];
  return (lock && lock.endDay >= today) ? lock : null;
}
function _sup356LastOrder(st, storeId, inv) {
  if (!st) return null;
  var hit = null;
  st.orders.forEach(function (o) {
    if (String(o.storeId) === String(storeId) && o.inv === inv &&
        (!hit || o.day > hit.day)) hit = o;
  });
  return hit;
}

/* ---------- 采购单视图（只看不落键） ---------- */
function supply356View(storeId, invName) {
  var today = _sup356Day();
  var store = _sup356Store(storeId);
  var base = {
    known: false, day: today, dateTxt: _sup356Date(today),
    store: null, stores: _sup356Stores().map(function (s) {
      return { id: s.id, name: String(s.name || '没名字的店') };
    }),
    mainInv: [], selInv: '', quotes: [], suggestedQty: 0,
    lock: null, lastOrder: null, cooldownLeft: 0, orders: [],
    cashYuan: _sup356Cash(), centralNote: '', missing: [], text: '',
  };
  if (!store) {
    base.text = (storeId != null && storeId !== '')
      ? '没认出这是哪家店，先从门店清单里选一家再看采购单。'
      : '眼下还没有门店，等第一家店开起来再下采购单。';
    base.missing.push(base.text);
    return base;
  }
  base.store = { id: store.id, name: String(store.name || '没名字的店'),
    city: String(store.city || ''), kind: String(store.kind || '') };
  var main = _sup356MainInv(today);
  base.mainInv = main.list;
  if (main.missing) base.missing.push(main.missing);
  var sel = null;
  var wantInv = invName || _sup356SelInv;
  main.list.forEach(function (m) { if (m.inv === wantInv) sel = m; });
  if (!sel) sel = main.list[0] || null;
  var st = _sup356Peek();
  if (st) {
    base.orders = st.orders.filter(function (o) {
      return String(o.storeId) === String(store.id);
    }).slice(0, 6).map(function (o) {
      return {
        docNo: o.docNo, inv: o.inv, supName: o.supName, qty: o.qty,
        unitPrice: o.unitPrice, totalYuan: o.totalYuan,
        goodsYuan: o.goodsYuan, freightYuan: o.freightYuan,
        coldYuan: o.coldYuan, day: o.day, dateTxt: _sup356Date(o.day),
        arriveTxt: _sup356Date(o.arriveDay),
        lockEndTxt: o.lockDays > 0 ? _sup356Date(o.lockEndDay) : '',
        basis: o.basis,
      };
    });
  }
  if (!sel) {
    base.text = base.store.name + '的采购单先下不了：主要食材暂缺。';
    return base;
  }
  base.known = true;
  base.selInv = sel.inv;
  base.centralNote = _sup356CentralNote(sel.inv);
  if (sel.price == null) {
    base.missing.push(sel.inv + '今天没行情价，这味料先下不了单，换一味看看。');
  }
  base.quotes = _sup356Quotes(sel.inv, sel.price || 0, today);
  if (sel.price != null && !base.quotes.length) {
    base.missing.push('供应商报价暂缺，这味料先下不了单。');
  }
  base.suggestedQty = _sup356SuggestedQty(sel, base.quotes[0]);
  var lock = _sup356ActiveLock(st, store.id, sel.inv, today);
  if (lock) {
    var diffPerUnit = _sup356Round2((sel.price || 0) - lock.unitPrice);
    base.lock = {
      supId: lock.supId, supName: lock.supName, unitPrice: lock.unitPrice,
      startTxt: _sup356Date(lock.startDay), endTxt: _sup356Date(lock.endDay),
      daysLeft: lock.endDay - today, docNo: lock.docNo,
      expectTxt: sel.price == null ? '今天没行情价，锁价省没省先算不了。'
        : diffPerUnit > 0
          ? '● 锁价中：今天行情 ' + _sup356Price(sel.price) + '，锁住的价每份量省 ' +
            _sup356Price(diffPerUnit) + '，再订 ' + base.suggestedQty +
            ' 份量预计少花 ' + _sup356Money(diffPerUnit * base.suggestedQty) + '。'
          : diffPerUnit < 0
            ? '● 锁价中：今天行情 ' + _sup356Price(sel.price) + '，比锁住的价还低，每份量多付 ' +
              _sup356Price(-diffPerUnit) + '，锁的是不怕涨，跌了也照锁价付。'
            : '● 锁价中：今天行情和锁住的价一样，不省也不亏。',
    };
  }
  var last = _sup356LastOrder(st, store.id, sel.inv);
  if (last) {
    base.lastOrder = { docNo: last.docNo, dateTxt: _sup356Date(last.day),
      supName: last.supName, qty: last.qty, totalYuan: last.totalYuan };
    base.cooldownLeft = Math.max(0,
      _sup356Params.cooldownDays - (today - last.day));
  }
  base.text = base.store.name + '这期最吃' + sel.inv + '，今天' +
    (sel.price == null ? '没行情价' : _sup356Price(sel.price) + ' 一份量') +
    '，' + sel.changeTxt + '。';
  return base;
}

/* ---------- 大额核对（与水电账单同一道门） ---------- */
function _sup356Gate(fee, opts, what) {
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
      _sup356Money(fee) + '，没确认之前一分钱不动。',
  };
}
function _sup356GateRollback(opts) {
  try {
    if (typeof governanceMajorGateRollback === 'function') {
      governanceMajorGateRollback(opts);
    }
  } catch (e) {}
}
function _sup356GateCommit(opts) {
  try {
    if (typeof governanceMajorGateCommit === 'function') {
      governanceMajorGateCommit(opts);
    }
  } catch (e) {}
}
function _sup356DocNo(seq, today) {
  var dt = new Date(2026, 4, 4 + (Math.floor(today) - 1));
  try { if (typeof gameDate === 'function') dt = gameDate(today); } catch (e) {}
  var ymd = dt.getFullYear() + String(dt.getMonth() + 1).padStart(2, '0') +
    String(dt.getDate()).padStart(2, '0');
  return 'CG-' + ymd + '-' + String(seq).padStart(3, '0');
}

/* ---------- 下单：真扣钱、记凭证、锁价兑现 ---------- */
function supply356Order(storeId, invName, quoteId, opts) {
  opts = (opts && typeof opts === 'object' && !Array.isArray(opts)) ? opts : {};
  var today = _sup356Day();
  var reject = function (reason, msg, extra) {
    var r = { ok: false, reason: reason, msg: msg };
    if (extra) Object.keys(extra).forEach(function (k) { r[k] = extra[k]; });
    _sup356Msg = msg;
    return r;
  };
  var store = (storeId == null || storeId === '') ? null : _sup356Store(storeId);
  if (!store) {
    return reject('store', '没认出这是哪家店，先选一家店再下单，钱一分没动。');
  }
  var view = supply356View(store.id, invName);
  var main = null;
  view.mainInv.forEach(function (m) { if (m.inv === invName) main = m; });
  if (!main) {
    return reject('inv', '这家店在售菜里没用上「' + String(invName || '') +
      '」，先从主要食材里选一味，钱一分没动。');
  }
  if (main.price == null) {
    return reject('price', main.inv + '今天没行情价，下不了单，钱一分没动。');
  }
  var quotes = _sup356Quotes(main.inv, main.price, today);
  var quote = null;
  quotes.forEach(function (q) { if (q.id === quoteId) quote = q; });
  if (!quote) {
    return reject('quote', '没认出这是哪家的报价，先看比价再选一家，钱一分没动。');
  }
  var qty = Math.round(+opts.qty || 0);
  if (opts.qty != null && !(qty > 0)) return reject('qty', '订多少份量得写个正数，钱一分没动。');
  if (!(qty > 0)) qty = _sup356SuggestedQty(main, quote);
  if (qty < quote.minQty) {
    return reject('minqty', quote.name + '这味料起订 ' + quote.minQty +
      ' 份量，订 ' + qty + ' 份量人家不送，钱一分没动。',
      { minQty: quote.minQty });
  }
  if (qty > _sup356Params.maxQty) {
    return reject('maxqty', '一单最多订 ' + _sup356Params.maxQty +
      ' 份量，再多仓里放不下也容易坏，钱一分没动。');
  }
  var st0 = _sup356Peek();
  var last = _sup356LastOrder(st0, store.id, main.inv);
  if (last && today - last.day < _sup356Params.cooldownDays) {
    return reject('cooldown', '这家店' + _sup356Date(last.day) + '刚订过' +
      main.inv + '（单号 ' + last.docNo + '），隔 ' +
      _sup356Params.cooldownDays + ' 天再订，免得重复备货压仓，钱一分没动。',
      { cooldownLeft: _sup356Params.cooldownDays - (today - last.day) });
  }
  var lockDays = Math.round(+opts.lockDays || 0);
  if (lockDays !== 0 && lockDays !== _sup356Params.lockDays) {
    return reject('lockdays', '短期锁价只签 ' + _sup356Params.lockDays +
      ' 天这一档，钱一分没动。');
  }
  var activeLock = _sup356ActiveLock(st0, store.id, main.inv, today);
  if (lockDays > 0 && activeLock) {
    return reject('locked', '这家店的' + main.inv + '已经跟' +
      activeLock.supName + '锁了价，到' + _sup356Date(activeLock.endDay) +
      '才到期，到期前不用再签，钱一分没动。');
  }
  /* 成交单价：锁价期内向锁价那家再订，按锁住的价；
   * 新签锁价按报价加一截担涨的钱；平常按现款报价。 */
  var unit = quote.unitPrice;
  var priceNote = '现款报价';
  if (activeLock && activeLock.supId === quote.id) {
    unit = activeLock.unitPrice;
    priceNote = '锁价期内按锁住的价';
  } else if (lockDays > 0) {
    unit = quote.lockUnitPrice;
    priceNote = '签三十天锁价的价';
  }
  var goods = Math.round(qty * unit);
  var ship = _sup356Freight(qty, main.inv);
  var total = goods + ship.freightYuan + ship.coldYuan;
  var cash = _sup356Cash();
  if (cash == null || cash < total) {
    return reject('cash', '这单要现款付清 ' + _sup356Money(total) +
      '，公司现金眼下' + (cash == null ? '对不上' : '只有 ' + _sup356Money(cash)) +
      '，不够付，先少订些或缓一缓，钱一分没动。', { cost: total });
  }
  if (total >= _sup356Params.confirmLineYuan && opts.confirm !== true) {
    return reject('confirm', '这单要花 ' + _sup356Money(total) +
      '，是大额采购，须你亲手确认一遍再下单，没确认之前一分钱不动。',
      { needConfirm: true, cost: total });
  }
  var gate = _sup356Gate(total, opts, '这笔采购');
  if (gate) { _sup356Msg = gate.msg; return gate; }
  var seq = (st0 ? st0.seq : 0) + 1;
  var docNo = _sup356DocNo(seq, today);
  var basis = store.name + '在售 ' + main.dishes + ' 道菜用' + main.inv +
    '，今天行情 ' + _sup356Price(main.price) + '，' + main.changeTxt +
    '；选' + quote.name + '（' + quote.kind + '，质量 ' + quote.quality +
    ' 分，平日账期 ' + quote.termsDays + ' 天），' + priceNote + ' ' +
    _sup356Price(unit) + ' 一份量 × ' + qty + '，货款 ' + _sup356Money(goods) +
    '，运费 ' + _sup356Money(ship.freightYuan) +
    (ship.coldYuan > 0 ? '，冷链费 ' + _sup356Money(ship.coldYuan) : '，不用冷链') +
    '，现款付清。';
  var why = '采购单 ' + docNo + '：' + store.name + '订' + main.inv +
    ' ' + qty + ' 份量 · ' + quote.name;
  var paid = false;
  try {
    paid = !!(typeof GAME !== 'undefined' && GAME.mut && GAME.mut.money &&
      typeof GAME.mut.money.spend === 'function' &&
      GAME.mut.money.spend(total, why,
        { acct: 'capex', bizRef: { type: 'store', id: store.id }, memo: why }));
  } catch (e) { paid = false; }
  if (!paid) {
    _sup356GateRollback(opts);
    return reject('settle', '这单的钱没能付出去，单子没下成，钱一分没动，稍后再试。');
  }
  _sup356GateCommit(opts);
  var st = _sup356Ensure();
  if (st) {
    st.seq = Math.max(st.seq + 1, seq);
    var order = {
      id: 'sup356-' + seq, docNo: docNo, storeId: store.id,
      storeName: String(store.name || ''), inv: main.inv,
      supId: quote.id, supName: quote.name, qty: qty, unitPrice: unit,
      marketPrice: main.price, goodsYuan: goods,
      freightYuan: ship.freightYuan, coldYuan: ship.coldYuan,
      totalYuan: total, termsDays: quote.termsDays, quality: quote.quality,
      day: today, arriveDay: today + quote.leadDays,
      lockDays: lockDays, lockEndDay: lockDays > 0 ? today + lockDays : 0,
      basis: basis,
    };
    st.orders.unshift(order);
    if (lockDays > 0) {
      st.locks[_sup356LockKey(store.id, main.inv)] = {
        storeId: store.id, inv: main.inv, supId: quote.id,
        supName: quote.name, unitPrice: unit, startDay: today,
        endDay: today + lockDays, docNo: docNo,
      };
    }
    _sup356Peek(); /* 记完再清洗一遍，账面和存档一个样 */
  }
  try {
    if (typeof feedAdd === 'function') {
      feedAdd('供应链中心', '采购经理王磊',
        store.name + '向' + quote.name + '订了 ' + qty + ' 份量' + main.inv +
        '，现款付清 ' + _sup356Money(total) + '（单号 ' + docNo + '），' +
        _sup356Date(today + quote.leadDays) + '到货' +
        (lockDays > 0 ? '，并签了三十天锁价到' +
          _sup356Date(today + lockDays) : '') + '。', '经营');
    }
  } catch (e) {}
  _sup356Pending = null;
  _sup356Msg = '✓ 下单了：' + store.name + '向' + quote.name + '订 ' + qty +
    ' 份量' + main.inv + '，货款 ' + _sup356Money(goods) + '、运费 ' +
    _sup356Money(ship.freightYuan) +
    (ship.coldYuan > 0 ? '、冷链费 ' + _sup356Money(ship.coldYuan) : '') +
    '，一共现款付清 ' + _sup356Money(total) + '（单号 ' + docNo + '），' +
    _sup356Date(today + quote.leadDays) + '到货。' +
    (lockDays > 0
      ? '● 已签三十天锁价：到' + _sup356Date(today + lockDays) +
        '为止，这家店再向' + quote.name + '订' + main.inv + '都按 ' +
        _sup356Price(unit) + ' 一份量，行情涨了省、跌了也照这个价付。'
      : '');
  return {
    ok: true, docNo: docNo, storeId: store.id, inv: main.inv,
    supId: quote.id, supName: quote.name, qty: qty, unitPrice: unit,
    marketPrice: main.price, goodsYuan: goods,
    freightYuan: ship.freightYuan, coldYuan: ship.coldYuan,
    totalYuan: total, arriveTxt: _sup356Date(today + quote.leadDays),
    lockDays: lockDays,
    lockEndTxt: lockDays > 0 ? _sup356Date(today + lockDays) : '',
    basis: basis, msg: _sup356Msg,
  };
}

/* ---------- 卡片 ---------- */
function _sup356BtnStyle(active) {
  return 'min-height:44px;padding:8px 14px;margin:4px 6px 4px 0;' +
    'border-radius:10px;border:1px solid rgba(128,128,128,.45);' +
    'background:' + (active ? 'rgba(128,128,128,.32)' : 'rgba(128,128,128,.12)') +
    ';color:inherit;cursor:pointer' + (active ? ';font-weight:700' : '');
}
function _sup356Row(label, amountTxt, note) {
  return '<div style="display:flex;justify-content:space-between;gap:12px;' +
    'padding:4px 0;border-top:1px solid rgba(128,128,128,.25)">' +
    '<span>' + _sup356Esc(label) +
    (note ? ' <span style="opacity:.75;font-size:12px">' + _sup356Esc(note) + '</span>' : '') +
    '</span><span style="font-weight:600;white-space:nowrap">' +
    _sup356Esc(amountTxt) + '</span></div>';
}
function supply356CardHTML(storeId) {
  var view = supply356View(storeId);
  var html = '<div class="supply356-card">';
  html += '<div style="opacity:.85;font-size:12px">' +
    '采购经理王磊把备货单摆在桌上：这家店在售菜最吃哪几味料、今天什么价、' +
    '几家供应商各报多少，都在下面，选哪家、锁不锁价，你说了算。' +
    '这张单是这家店自己备的货，中央仓那批别重复订。' +
    '</div>';
  if (_sup356Msg) {
    html += '<div role="status" style="margin:6px 0">' + _sup356Esc(_sup356Msg) + '</div>';
  }
  if (_sup356Pending) {
    html += '<div style="margin:6px 0">' +
      '<button type="button" data-sup356-confirm="1" style="' +
      _sup356BtnStyle(true) + '">确认下单，钱从公司现金出</button>' +
      '<button type="button" data-sup356-cancel="1" style="' +
      _sup356BtnStyle(false) + '">先不订了</button></div>';
  }
  if (view.stores.length > 1) {
    html += '<div style="margin:6px 0">';
    view.stores.forEach(function (s) {
      html += '<button type="button" data-sup356-store="' + _sup356Esc(s.id) +
        '" aria-pressed="' + (view.store && String(view.store.id) === String(s.id)
          ? 'true' : 'false') + '" style="' +
        _sup356BtnStyle(!!(view.store && String(view.store.id) === String(s.id))) +
        '">' + _sup356Esc(s.name) + '</button>';
    });
    html += '</div>';
  }
  if (!view.store || !view.mainInv.length) {
    view.missing.forEach(function (m) {
      html += '<div style="margin:6px 0">' + _sup356Esc(m) + '</div>';
    });
    html += '</div>';
    return html;
  }
  html += '<div style="margin:6px 0">' + _sup356Esc(view.text) +
    (view.cashYuan == null ? '' : '公司现金眼下 ' + _sup356Money(view.cashYuan) + '。') +
    '</div>';
  html += '<div style="font-weight:600;margin-top:8px">这家店主要食材</div>';
  view.mainInv.forEach(function (m) {
    var active = m.inv === view.selInv;
    html += '<div style="padding:4px 0;border-top:1px solid rgba(128,128,128,.25)">' +
      '<button type="button" data-sup356-inv="' + _sup356Esc(m.inv) +
      '" aria-pressed="' + (active ? 'true' : 'false') + '" style="' +
      _sup356BtnStyle(active) + '">' + (active ? '● ' : '') + _sup356Esc(m.inv) +
      '</button>' +
      '<span>' + (m.price == null ? '今天没行情价'
        : _sup356Price(m.price) + ' 一份量') + '，' + _sup356Esc(m.changeTxt) +
      '；在售 ' + m.dishes + ' 道菜用它' +
      (m.dailyUse ? '，一天约用 ' + m.dailyUse + ' 份量' : '，日耗暂缺') +
      (m.stockQty != null ? '，仓里还剩约 ' + m.stockQty + ' 份量' +
        (m.stockStatus ? '（' + _sup356Esc(m.stockStatus) + '）' : '') : '') +
      '</span></div>';
  });
  if (view.centralNote) {
    html += '<div style="margin:6px 0">▲ ' + _sup356Esc(view.centralNote) + '</div>';
  }
  if (view.lock) {
    html += '<div style="margin:6px 0">' + _sup356Esc(view.lock.expectTxt) +
      '锁价单号 ' + _sup356Esc(view.lock.docNo) + '，' +
      _sup356Esc(view.lock.endTxt) + '到期，还剩 ' + view.lock.daysLeft + ' 天。</div>';
  }
  if (view.cooldownLeft > 0 && view.lastOrder) {
    html += '<div style="margin:6px 0">▲ 这味料' +
      _sup356Esc(view.lastOrder.dateTxt) + '刚订过（单号 ' +
      _sup356Esc(view.lastOrder.docNo) + '），还要隔 ' + view.cooldownLeft +
      ' 天才能再订，免得重复备货压仓。</div>';
  }
  var selMain = null;
  view.mainInv.forEach(function (m) { if (m.inv === view.selInv) selMain = m; });
  if (view.quotes.length) {
    var qty = view.suggestedQty * _sup356QtyMult;
    html += '<div style="font-weight:600;margin-top:8px">' +
      _sup356Esc(view.selInv) + '报价对比</div>';
    html += '<div style="margin:6px 0">' +
      '<button type="button" data-sup356-qty="1" aria-pressed="' +
      (_sup356QtyMult === 1 ? 'true' : 'false') + '" style="' +
      _sup356BtnStyle(_sup356QtyMult === 1) + '">订一周量 ' +
      view.suggestedQty + ' 份量</button>' +
      '<button type="button" data-sup356-qty="2" aria-pressed="' +
      (_sup356QtyMult === 2 ? 'true' : 'false') + '" style="' +
      _sup356BtnStyle(_sup356QtyMult === 2) + '">订两周量 ' +
      (view.suggestedQty * 2) + ' 份量</button>' +
      '<span style="opacity:.75;font-size:12px">' +
      (selMain && selMain.dailyUse
        ? '一周量照一天约用 ' + selMain.dailyUse + ' 份量算'
        : '日耗暂缺，先按起订档位摆量') + '</span></div>';
    view.quotes.forEach(function (q) {
      var qQty = Math.max(qty, q.minQty);
      var lockedHere = view.lock && view.lock.supId === q.id;
      var unit = lockedHere ? view.lock.unitPrice : q.unitPrice;
      var goods = Math.round(qQty * unit);
      var ship = _sup356Freight(qQty, view.selInv);
      var total = goods + ship.freightYuan + ship.coldYuan;
      html += '<div style="padding:6px 0;border-top:1px solid rgba(128,128,128,.25)">';
      html += '<div style="font-weight:600">' + _sup356Esc(q.name) +
        '（' + _sup356Esc(q.kind) + '）</div>';
      html += _sup356Row('现款单价', _sup356Price(unit) + ' 一份量',
        lockedHere ? '锁价期内按锁住的价'
          : '平日账期 ' + q.termsDays + ' 天的价是 ' +
            _sup356Price(q.termsUnitPrice) + '，现款付清便宜些');
      html += _sup356Row('起订量', q.minQty + ' 份量',
        '质量 ' + q.quality + ' 分，准时率 ' + q.onTime + '%，' +
        q.arriveTxt + '到货');
      html += _sup356Row('这单货款', _sup356Money(goods),
        qQty + ' 份量 × ' + _sup356Price(unit));
      html += _sup356Row('运费', _sup356Money(ship.freightYuan), '一趟送到店');
      html += _sup356Row('冷链费',
        ship.coldYuan > 0 ? _sup356Money(ship.coldYuan) : '不用冷链',
        ship.coldYuan > 0 ? '冷藏车一路保冷' : '');
      html += _sup356Row('一共现款付清', _sup356Money(total),
        total >= _sup356Params.confirmLineYuan ? '大额，须你亲手确认' : '从公司现金出');
      html += '<div style="margin:4px 0">' +
        '<button type="button" data-sup356-order="' + _sup356Esc(q.id) +
        '" style="' + _sup356BtnStyle(false) + '">选这家下单</button>';
      if (!view.lock) {
        html += '<button type="button" data-sup356-lock="' + _sup356Esc(q.id) +
          '" style="' + _sup356BtnStyle(false) + '">选这家并签三十天锁价（' +
          _sup356Price(q.lockUnitPrice) + ' 一份量）</button>';
      }
      html += '</div></div>';
    });
  }
  view.missing.forEach(function (m) {
    html += '<div style="opacity:.75;font-size:12px;margin:4px 0">' +
      _sup356Esc(m) + '</div>';
  });
  if (view.orders.length) {
    html += '<div style="font-weight:600;margin-top:8px">这家店下过的采购单</div>';
    view.orders.forEach(function (o) {
      html += _sup356Row(o.dateTxt + ' · ' + o.docNo,
        _sup356Money(o.totalYuan),
        o.inv + ' ' + o.qty + ' 份量 · ' + o.supName + '，' + o.arriveTxt +
        '到货' + (o.lockEndTxt ? '，锁价到' + o.lockEndTxt : '') +
        '，货款 ' + _sup356Money(o.goodsYuan) + '、运费 ' +
        _sup356Money(o.freightYuan) +
        (o.coldYuan > 0 ? '、冷链费 ' + _sup356Money(o.coldYuan) : ''));
    });
  }
  html += '</div>';
  return html;
}
function supply356Bind(box, rerender) {
  if (!box || !box.querySelectorAll) return;
  var draw = (typeof rerender === 'function') ? rerender : function () { if (box) { box.innerHTML = supply356CardHTML(_sup356SelStore); supply356Bind(box); } };
  var bindAll = function (sel, fn) {
    box.querySelectorAll(sel).forEach(function (b) {
      if (b._sup356Bound) return; /* 同一按钮绑两次会点一次办两遍 */
      b._sup356Bound = true;
      b.addEventListener('click', function () { fn(b); });
    });
  };
  bindAll('[data-sup356-store]', function (b) {
    _sup356SelStore = b.getAttribute('data-sup356-store');
    _sup356Pending = null;
    draw();
  });
  bindAll('[data-sup356-inv]', function (b) {
    _sup356SelInv = b.getAttribute('data-sup356-inv');
    _sup356Pending = null;
    draw();
  });
  bindAll('[data-sup356-qty]', function (b) {
    _sup356QtyMult = (+b.getAttribute('data-sup356-qty') === 2) ? 2 : 1;
    _sup356Pending = null;
    draw();
  });
  var place = function (quoteId, lockDays, confirmed) {
    var view = supply356View(_sup356SelStore, _sup356SelInv);
    if (!view.store) { draw(); return; }
    var quote = null;
    view.quotes.forEach(function (q) { if (q.id === quoteId) quote = q; });
    var qty = Math.max(view.suggestedQty * _sup356QtyMult,
      quote ? quote.minQty : 0);
    var r = supply356Order(view.store.id, view.selInv, quoteId, {
      qty: qty, lockDays: lockDays,
      confirm: !!confirmed, founderConfirmed: !!confirmed,
    });
    if (!r.ok && (r.needConfirm || r.needFounderConfirm)) {
      _sup356Pending = { quoteId: quoteId, lockDays: lockDays, storeId: view.store.id, inv: view.selInv, qty: qty, total: r.cost || null, day: _sup356Day() };
      _sup356SelStore = view.store.id;
      _sup356SelInv = view.selInv;
    } else {
      _sup356Pending = null;
    }
    draw();
  };
  bindAll('[data-sup356-order]', function (b) {
    place(b.getAttribute('data-sup356-order'), 0, false);
  });
  bindAll('[data-sup356-lock]', function (b) {
    place(b.getAttribute('data-sup356-lock'), _sup356Params.lockDays, false);
  });
  bindAll('[data-sup356-confirm]', function () {
    if (!_sup356Pending) { draw(); return; }
    var p = _sup356Pending;
    _sup356Pending = null;
    place(p.quoteId, p.lockDays, true);
  });
  bindAll('[data-sup356-cancel]', function () {
    _sup356Pending = null;
    _sup356Msg = '这单先不订了，钱一分没动。';
    draw();
  });
}
/* 单店详情或供应链中心挂载：整张卡摆到眼前，点选下单后重画。 */
function supply356Mount(el, storeId, rerender) {
  if (!el || typeof document === 'undefined' || !document.createElement) return false;
  if (storeId != null && storeId !== '') _sup356SelStore = storeId;
  var card = document.createElement('div');
  card.className = 'miniCard glass';
  card.style.marginBottom = '12px';
  card.innerHTML = '<h4>门店采购单</h4><div id="supply356Box"></div>';
  el.appendChild(card);
  var box = card.querySelector ? card.querySelector('#supply356Box') : null;
  if (!box) return false;
  var draw = function () {
    box.innerHTML = supply356CardHTML(_sup356SelStore);
    supply356Bind(box, typeof rerender === 'function' ? rerender : draw);
  };
  draw();
  return true;
}
/* ================= 门店采购单结束 v3.56 ================= */
