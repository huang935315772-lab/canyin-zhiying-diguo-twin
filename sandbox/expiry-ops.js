/* ================= 临期食材合规去化与报损 · v3.23（sandbox/expiry-ops.js） =================
 * 仓里备的货按现在的日耗算，保质期内卖不完的那一部分就是临期
 * 批次，摆在供应链中心页上，老板亲手三选一处置：
 *   ① 特价去化：做成当日特价菜，在营收最高的营业门店卖到明日
 *      打烊，真扣折价让利与加工钱，来客只经既有来客入口一处
 *      增量进来（见下集成说明），单批与单店都有封顶；
 *   ② 员工餐/试吃消化：真扣一笔小额加工配菜钱，店里人吃上
 *      一顿好的，满意度小幅往上（只动满意度本身，招呼客人
 *      快慢顺着它走，不另加一截）；
 *   ③ 合规报损销毁：整批封存、称重、拍照、清运销毁，真扣
 *      报损额，只进食材损耗一处。
 * 过了处置期限的批次只能报损销毁，特价与员工餐一律不许——
 * 变质食材不上桌、不进员工餐，没有例外玩法。期限以老板开始
 * 管这摊事（首次处置任一批）为起点算，之前的不追溯判过期，
 * 免得一打开就欠一屁股旧账。
 *
 * 批次怎么来的（不造平行库存账）：现有库存是总部共享池
 * GAME.state.inventory.items，行样子 [食材名, 现有量, 日耗,
 * 可供天数, 状态]，没有批次、没有到期日、没有单店归属。本
 * 文件只读这个池子：临期量 = 现有量 − 日耗 × 保质天数（保质
 * 期内按日耗卖得完的那部分不算临期），货值按供应链现行进价
 * SCMOPS_PRICE 算（读不到时用同值兜底价）。补货按多天用量
 * 一次进仓、鲜品保质期短，临期批次就这样真实冒出来；日耗
 * 把货卖下去，临期量自己变小。处置多少，就从共享池真扣多少
 * （菜品那边同步的那份库存一并扣，同一批货只扣一遍），可供
 * 天数与告急/偏低/正常跟着重算。同一味食材同时只摆一批
 * （最老的那批），同一批货不在两处重复处置；处置过的批次
 * 本周期不再摆，防反复刷。单批货值封顶 ¥30,000，超出的留
 * 到下一批再处置。
 *
 * 账怎么走（防双计，集成组照此接，不要另开扣款路）：
 * 三种处置的钱只经 _exoPost 一处进食材科目（food）/公司现金：
 * 特价扣折价成本（货值四成半的让利加工），员工餐扣小额加工
 * 配菜钱（货值一成二加 ¥100），报损扣整批货值。门店日结的
 * 食材钱照旧按营收走、采购付款照旧走中央厨房那本账，这两
 * 处本文件都不碰；特价菜卖出的营收是门店自己卖的、进门店
 * 日结，这里绝不另记一笔营收。真扣钱、过大额聚合门，被拦
 * 或现金不够一分不动、不落键。
 *
 * 状态挂 GAME.state.cross.expiryops（随全量克隆进存档，存档
 * 格式仍为 1），懒种子：只看不落键、开局零变化；旧档没有
 * 这一格照常打开。文案只写游戏世界里的事（哪味食材、多少
 * 斤、哪家店卖特价菜、期限到哪天），日期一律年月日。
 * 集成（集成组）：本文件排在 hq.js 之后拼入（读 SCMOPS_PRICE
 * 进价，读不到有兜底）；供应链中心页挂 expiryOpsMount(el, d)
 * 一行（d.id 为 'scm' 或不传 d 都摆）；日界调 expiryOpsTick(day)
 * 一行（不调也不丢账，打开供应链页会懒提醒过期批次，重复调
 * 不重复提醒）；读档后调 expiryOpsRestore(存档里的
 * cross.expiryops，旧档传 undefined)。
 * 来客入口（关键一处）：marketing/abtest.js 的
 * abBrandTrafficFactor 里，与社群团购同一处加：
 *   var exoBonus = 0;
 *   try { if (typeof expiryOpsTrafficBonus === 'function')
 *     exoBonus = Math.max(0, +expiryOpsTrafficBonus(
 *       store ? store.id : null, day) || 0); } catch (e) {}
 * 并把 exoBonus 并入 gbBonus 那条路（品牌没状态时的早退返回
 * 与 bonus 累加都要带上），这样特价菜来客与促销/联名/团购
 * 共用 factorCap 总封顶、风波时同打对折；本文件自身另有单
 * 批 4%、单店合计 5% 上限。没办过特价去化时恒为 0，开局与
 * 旧档零变化。不要再去 sim.js 另乘一截，同一批客人只算一遍。 */
var EXPIRY_OPS_PARAMS = {
  /* 保质天数（冷藏/常温真实口径）：鲜品短、干货长 */
  shelfDays: {
    '青菜（时令）': 2, '五花肉（冷鲜）': 3, '鸡蛋': 14, '冻品虾仁': 90,
    '食用油（大豆）': 180, '面粉（高筋）': 90, '大米（东北）': 180,
    '辣椒（干）': 180, '花椒': 180, '鸡精/调味包': 90,
  },
  /* 进价兜底（与 hq.js SCMOPS_PRICE 同值，读得到时以那边为准） */
  priceFallback: {
    '五花肉（冷鲜）': 17.5, '鸡蛋': 5.05, '食用油（大豆）': 9.7, '面粉（高筋）': 3.4,
    '大米（东北）': 3.2, '青菜（时令）': 4.5, '辣椒（干）': 18, '花椒': 32,
    '鸡精/调味包': 1.1, '冻品虾仁': 26,
  },
  minBatchValue: 500,     /* 货值不到这条线不摆批次，零头随日常损耗走 */
  maxBatchValue: 30000,   /* 单批处置货值封顶，超出的留到下一批 */
  specialCostRate: 0.45,  /* 特价去化：折价让利与加工占货值四成半 */
  specialBonusCap: 0.04,  /* 单批特价菜来客增量上限 4% */
  specialBonusPerValue: 200000, /* 货值每 ¥200,000 换来客增量 100%（实际被上限截住） */
  storeBonusCap: 0.05,    /* 单店特价菜来客增量合计上限 5% */
  specialGapDays: 3,      /* 同一家店两次特价去化至少隔这么多天 */
  staffCostRate: 0.12,    /* 员工餐：加工配菜占货值一成二 */
  staffCostFlat: 100,     /* 员工餐另加一笔配菜钱 */
  staffSatUp: 1,          /* 员工餐满意度小幅往上 */
  staffGapDays: 2,        /* 同一家店两次员工餐至少隔这么多天，防刷心气 */
  cycleMin: 3, cycleMax: 14, /* 一批的处置周期：保质天数夹在这之间 */
  handledCap: 120, specialCap: 20, logCap: 40,
};
var EXPIRY_OPS_MODES = [
  { id: 'special', name: '特价去化', desc: '做成当日特价菜卖到明日打烊，让利加工真扣钱，来客多一截' },
  { id: 'staff', name: '员工餐/试吃', desc: '店里人吃一顿好的，只花小额加工配菜钱，满意度小幅往上' },
  { id: 'scrap', name: '合规报损销毁', desc: '封存称重拍照后清运销毁，整批货值进食材损耗' },
];
var exoMsg = '';
function _exoNum(v, lo, hi, dft) {
  var n = +v;
  if (!isFinite(n)) return dft;
  return Math.max(lo, Math.min(hi, n));
}
function _exoBadId(id) {
  return id == null || id === '' || id === '__proto__' || id === 'constructor' || id === 'prototype';
}
function _exoDay() {
  try { return Math.floor(GAME.state.time.day); } catch (e) {}
  try { return (typeof gDay !== 'undefined' && isFinite(+gDay)) ? Math.floor(+gDay) : 214; } catch (e) { return 214; }
}
function _exoDate(day) {
  try { if (typeof fmtDate === 'function') return fmtDate(day); } catch (e) {}
  var dt = new Date(2026, 4, 4 + (Math.floor(day) - 1));
  return dt.getFullYear() + '年' + (dt.getMonth() + 1) + '月' + dt.getDate() + '日';
}
function _exoMoney(n) {
  return '¥' + Math.round(n || 0).toLocaleString('zh-CN');
}
function _exoEsc(s) {
  return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
function _exoCash() {
  try { return (typeof GAME !== 'undefined' && GAME.state && GAME.state.money) ? (+GAME.state.money.cash || 0) : null; } catch (e) { return null; }
}
function _exoMode(modeId) {
  var found = null;
  EXPIRY_OPS_MODES.forEach(function (m) { if (m.id === modeId) found = m; });
  return found;
}
function _exoPrice(inv) {
  try {
    if (typeof SCMOPS_PRICE !== 'undefined' && SCMOPS_PRICE && isFinite(+SCMOPS_PRICE[inv]) && +SCMOPS_PRICE[inv] > 0) {
      return +SCMOPS_PRICE[inv];
    }
  } catch (e) {}
  var p = EXPIRY_OPS_PARAMS.priceFallback[inv];
  return (isFinite(+p) && +p > 0) ? +p : null;
}
function _exoShelf(inv) {
  var s = EXPIRY_OPS_PARAMS.shelfDays[inv];
  return (isFinite(+s) && +s > 0) ? +s : null;
}
function _exoCycleDays(inv) {
  var shelf = _exoShelf(inv) || EXPIRY_OPS_PARAMS.cycleMin;
  return Math.max(EXPIRY_OPS_PARAMS.cycleMin, Math.min(EXPIRY_OPS_PARAMS.cycleMax, shelf));
}
/* 共享池原始行：只读不落键。行样子 [名, 量, 日耗, 可供天数, 状态]，
 * 也认对象行 {name, qty, daily, unit}；认不出的行跳过。 */
function _exoInvRows() {
  var items = null;
  try {
    items = (typeof GAME !== 'undefined' && GAME.state && GAME.state.inventory)
      ? GAME.state.inventory.items : null;
  } catch (e) { items = null; }
  if (!Array.isArray(items)) return [];
  var out = [];
  items.forEach(function (row) {
    var name = null, qty = null, daily = null, unit = '';
    if (Array.isArray(row)) {
      name = row[0];
      if (/^\s*-/.test(String(row[1] == null ? '' : row[1])) ||
          /^\s*-/.test(String(row[2] == null ? '' : row[2]))) return; /* 负数库存是坏账，不摆批 */
      var qm = String(row[1] == null ? '' : row[1]).match(/[\d,]+(?:\.\d+)?/);
      var dm = String(row[2] == null ? '' : row[2]).match(/[\d,]+(?:\.\d+)?/);
      if (qm) { qty = +qm[0].replace(/,/g, ''); unit = String(row[1]).replace(/[\d,]+(?:\.\d+)?/, '').trim(); }
      if (dm) daily = +dm[0].replace(/,/g, '');
    } else if (row && typeof row === 'object') {
      name = row.name;
      qty = isFinite(+row.qty) ? +row.qty : null;
      daily = isFinite(+row.daily) ? +row.daily : null;
      unit = String(row.unit || '');
    }
    if (_exoBadId(name) || qty == null || daily == null) return;
    out.push({ name: String(name), qty: Math.max(0, qty), daily: Math.max(0, daily), unit: unit, row: row });
  });
  return out;
}
function _exoStores() {
  try {
    var list = (typeof GAME !== 'undefined' && GAME.state && GAME.state.stores) ? GAME.state.stores.list : null;
    if (Array.isArray(list) && list.length) return list.filter(function (s) { return s && !_exoBadId(s.id); });
  } catch (e) {}
  try { return (typeof BIZ !== 'undefined' && BIZ && Array.isArray(BIZ.storesX)) ? BIZ.storesX.filter(function (s) { return s && !_exoBadId(s.id); }) : []; } catch (e) { return []; }
}
/* 特价菜/员工餐落哪家店：营收最高的营业门店，关了停了的店不接 */
function _exoHostStore() {
  var open = _exoStores().filter(function (s) {
    return s.status !== '已关店' && s.status !== '停业整顿' && s.status !== '装修中' && s.status !== 'closed';
  });
  if (!open.length) return null;
  var best = open[0];
  open.forEach(function (s) {
    if (_exoNum(s.revenue, 0, 10000000, 0) > _exoNum(best.revenue, 0, 10000000, 0)) best = s;
  });
  return best;
}
function _exoHasState() {
  try { return !!(typeof GAME !== 'undefined' && GAME.state && GAME.state.cross && GAME.state.cross.expiryops && typeof GAME.state.cross.expiryops === 'object' && !Array.isArray(GAME.state.cross.expiryops)); } catch (e) { return false; }
}
function _exoBlank(today) {
  return { v: 1, seq: 0, engagedDay: today, handled: {}, specials: [],
    lastSpecial: {}, lastStaff: {}, warned: {},
    stats: { special: 0, staff: 0, scrap: 0, valueSaved: 0, valueScrapped: 0, costTotal: 0 },
    log: [] };
}
/* 坏档清洗：原型键、天文数、假批次、假特价记录收回界内。
 * 只清洗已有状态、不给旧档添新格（只看不落键）。 */
function _exoClean(st) {
  if (!st || typeof st !== 'object' || Array.isArray(st)) return null;
  var today = _exoDay();
  st.v = 1;
  st.seq = Math.round(_exoNum(st.seq, 0, 1000000, 0));
  st.engagedDay = Math.min(today, Math.round(_exoNum(st.engagedDay, 0, 100000, 0)));
  var handled = {};
  var rawH = (st.handled && typeof st.handled === 'object' && !Array.isArray(st.handled)) ? st.handled : {};
  Object.keys(rawH).slice(0, 400).forEach(function (k) {
    if (_exoBadId(k) || Object.keys(handled).length >= EXPIRY_OPS_PARAMS.handledCap) return;
    var at = k.lastIndexOf('@');
    if (at <= 0) return;
    var inv = k.slice(0, at), cyc = +k.slice(at + 1);
    if (!_exoShelf(inv) || !isFinite(cyc) || cyc < 0 || cyc > 100000) return;
    var h = rawH[k];
    if (!h || typeof h !== 'object' || Array.isArray(h) || !_exoMode(h.mode)) return;
    handled[k] = {
      mode: h.mode,
      day: Math.round(_exoNum(h.day, 0, 100000, 0)),
      qty: _exoNum(h.qty, 0, 10000000, 0),
      value: Math.round(_exoNum(h.value, 0, EXPIRY_OPS_PARAMS.maxBatchValue, 0)),
      cost: Math.round(_exoNum(h.cost, 0, EXPIRY_OPS_PARAMS.maxBatchValue, 0)),
    };
  });
  st.handled = handled;
  var specials = [];
  (Array.isArray(st.specials) ? st.specials : []).forEach(function (sp) {
    if (!sp || typeof sp !== 'object' || Array.isArray(sp) || _exoBadId(sp.storeId)) return;
    var from = Math.min(today, Math.round(_exoNum(sp.fromDay, 0, 100000, 0)));
    specials.push({
      storeId: String(sp.storeId), inv: String(sp.inv || '').slice(0, 40),
      fromDay: from,
      untilDay: Math.round(_exoNum(sp.untilDay, from, from + 1, from + 1)),
      bonus: Math.round(_exoNum(sp.bonus, 0, EXPIRY_OPS_PARAMS.specialBonusCap, 0) * 10000) / 10000,
    });
  });
  st.specials = specials.slice(0, EXPIRY_OPS_PARAMS.specialCap);
  var cleanDayMap = function (raw) {
    var out = {};
    var src = (raw && typeof raw === 'object' && !Array.isArray(raw)) ? raw : {};
    Object.keys(src).slice(0, 200).forEach(function (k) {
      if (_exoBadId(k) || Object.keys(out).length >= 60) return;
      var dv = Math.round(_exoNum(src[k], 0, 100000, 0));
      out[k] = dv > today ? 0 : dv; /* 写到未来的上次处置日是坏账，不锁冷却 */
    });
    return out;
  };
  st.lastSpecial = cleanDayMap(st.lastSpecial);
  st.lastStaff = cleanDayMap(st.lastStaff);
  var warned = {};
  var rawW = (st.warned && typeof st.warned === 'object' && !Array.isArray(st.warned)) ? st.warned : {};
  Object.keys(rawW).slice(0, 200).forEach(function (k) {
    if (_exoBadId(k) || Object.keys(warned).length >= EXPIRY_OPS_PARAMS.handledCap) return;
    if (k.lastIndexOf('@') <= 0) return;
    warned[k] = 1;
  });
  st.warned = warned;
  var stats = (st.stats && typeof st.stats === 'object' && !Array.isArray(st.stats)) ? st.stats : {};
  st.stats = {
    special: Math.round(_exoNum(stats.special, 0, 100000, 0)),
    staff: Math.round(_exoNum(stats.staff, 0, 100000, 0)),
    scrap: Math.round(_exoNum(stats.scrap, 0, 100000, 0)),
    valueSaved: Math.round(_exoNum(stats.valueSaved, 0, 100000000, 0)),
    valueScrapped: Math.round(_exoNum(stats.valueScrapped, 0, 100000000, 0)),
    costTotal: Math.round(_exoNum(stats.costTotal, 0, 100000000, 0)),
  };
  st.log = (Array.isArray(st.log) ? st.log : []).filter(function (x) { return x && typeof x === 'object' && x.text; })
    .slice(0, EXPIRY_OPS_PARAMS.logCap).map(function (x) { return { day: Math.round(_exoNum(x.day, 0, 100000, 0)), text: String(x.text).slice(0, 220) }; });
  return st;
}
function _exoPeek() {
  if (!_exoHasState()) return null;
  try { return _exoClean(GAME.state.cross.expiryops); } catch (e) { return null; }
}
function _exoEnsure() {
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return null;
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object' || Array.isArray(GAME.state.cross)) {
    GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  if (!_exoHasState()) GAME.state.cross.expiryops = _exoBlank(_exoDay());
  return _exoClean(GAME.state.cross.expiryops);
}
/* 读档后以存档为准：传存档里的 expiryops，旧档传 undefined 删掉残留。 */
function expiryOpsRestore(saved) {
  if (arguments.length === 0) return _exoPeek();
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return null;
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object' || Array.isArray(GAME.state.cross)) {
    GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  if (saved && typeof saved === 'object' && !Array.isArray(saved)) {
    GAME.state.cross.expiryops = _exoClean(JSON.parse(JSON.stringify(saved)));
  } else {
    delete GAME.state.cross.expiryops;
  }
  return _exoPeek();
}
function _exoLog(st, today, text) {
  st.log.unshift({ day: today, text: text });
  if (st.log.length > EXPIRY_OPS_PARAMS.logCap) st.log.length = EXPIRY_OPS_PARAMS.logCap;
  try { if (typeof feedAdd === 'function') feedAdd('供应链中心', '赵天宇', text, '经营'); } catch (e) {}
}
/* 临期批次派生（只读）：每味食材最多一批——最老未处置的那批。
 * 还没开始管这摊事时只摆当前批、不追溯过期；开始管了之后，
 * 过了期限还没处置的批摆成已过期，只能报损，处置掉才摆下一批。 */
function _exoBatches(st, today) {
  var out = [];
  _exoInvRows().forEach(function (r) {
    var shelf = _exoShelf(r.name);
    var price = _exoPrice(r.name);
    if (!shelf || !price || r.daily <= 0) return;
    var excess = Math.floor((r.qty - r.daily * shelf) * 10) / 10;
    if (excess <= 0) return;
    var qtyCap = Math.floor((EXPIRY_OPS_PARAMS.maxBatchValue / price) * 10) / 10;
    var qty = Math.min(excess, qtyCap);
    var value = Math.round(qty * price);
    if (value < EXPIRY_OPS_PARAMS.minBatchValue) return;
    var cycle = _exoCycleDays(r.name);
    var curCycle = Math.floor(today / cycle);
    var startCycle = curCycle;
    if (st) {
      var engagedCycle = Math.floor(st.engagedDay / cycle);
      startCycle = Math.max(engagedCycle, curCycle - 4);
    }
    var picked = null;
    for (var c = startCycle; c <= curCycle; c++) {
      var bid = r.name + '@' + c;
      if (st && st.handled[bid]) continue;
      picked = c;
      break;
    }
    if (picked == null) return; /* 本周期已处置过，下一批等下个周期 */
    var deadline = (picked + 1) * cycle - 1;
    out.push({
      id: r.name + '@' + picked, inv: r.name, unit: r.unit,
      qty: qty, excessQty: excess, stockQty: r.qty, daily: r.daily,
      shelfDays: shelf, coverDays: Math.round(r.qty / r.daily * 10) / 10,
      price: price, value: value, capped: excess > qtyCap,
      cycle: picked, deadlineDay: deadline, deadlineTxt: _exoDate(deadline),
      expired: today > deadline,
    });
  });
  out.sort(function (a, b) {
    return (b.expired - a.expired) || (a.deadlineDay - b.deadlineDay) || (b.value - a.value);
  });
  return out;
}
function _exoBatch(batchId, st, today) {
  var found = null;
  _exoBatches(st, today).forEach(function (b) { if (b.id === String(batchId)) found = b; });
  return found;
}
/* 处置报价（只读不落键）：这批货三种处置各花多少钱、眼下能不能
 * 办、不能办是为什么。过期批次特价与员工餐一律不许。 */
function expiryOpsQuote(batchId, modeId) {
  var mode = _exoMode(modeId);
  if (!mode || _exoBadId(batchId)) return null;
  var today = _exoDay();
  var st = _exoPeek();
  var batch = _exoBatch(batchId, st, today);
  if (!batch) return null;
  var host = _exoHostStore();
  var cost = modeId === 'special' ? Math.round(batch.value * EXPIRY_OPS_PARAMS.specialCostRate)
    : modeId === 'staff' ? Math.round(batch.value * EXPIRY_OPS_PARAMS.staffCostRate) + EXPIRY_OPS_PARAMS.staffCostFlat
    : batch.value;
  var bonus = modeId === 'special'
    ? Math.round(Math.min(EXPIRY_OPS_PARAMS.specialBonusCap,
        batch.value / EXPIRY_OPS_PARAMS.specialBonusPerValue) * 10000) / 10000
    : 0;
  var can = true, reason = '';
  if (batch.expired && modeId !== 'scrap') {
    can = false;
    reason = '这批' + batch.inv + '已过处置期限（' + batch.deadlineTxt + '），只能合规报损销毁，不能上桌、不能进员工餐。';
  } else if (modeId !== 'scrap' && !host) {
    can = false;
    reason = '眼下没有营业中的门店接这批货，只能先报损销毁，或者等门店开起来再去化。';
  } else if (modeId === 'special' && st && host && st.lastSpecial[String(host.id)] != null &&
      today - st.lastSpecial[String(host.id)] < EXPIRY_OPS_PARAMS.specialGapDays) {
    can = false;
    reason = host.name + '刚办过特价去化，' +
      _exoDate(st.lastSpecial[String(host.id)] + EXPIRY_OPS_PARAMS.specialGapDays) +
      ' 之后再上特价菜，天天特价客人就不当回事了。';
  } else if (modeId === 'staff' && st && host && st.lastStaff[String(host.id)] != null &&
      today - st.lastStaff[String(host.id)] < EXPIRY_OPS_PARAMS.staffGapDays) {
    can = false;
    reason = host.name + '刚吃过员工餐，' +
      _exoDate(st.lastStaff[String(host.id)] + EXPIRY_OPS_PARAMS.staffGapDays) +
      ' 之后再办，试吃消化也得隔着来。';
  }
  return {
    batchId: batch.id, inv: batch.inv, unit: batch.unit, qty: batch.qty,
    value: batch.value, expired: batch.expired, deadlineTxt: batch.deadlineTxt,
    mode: modeId, modeName: mode.name, cost: cost, bonus: bonus,
    hostStoreId: host ? host.id : null,
    hostStoreName: host ? String(host.name || '未命名门店') : '',
    can: can, reason: reason,
  };
}
/* 一屏读数（只读）：眼下几批临期、货值多少、每批三种处置各花
 * 多少钱。不落键。 */
function expiryOpsView() {
  var today = _exoDay();
  var st = _exoPeek();
  var batches = _exoBatches(st, today).map(function (b) {
    b.quotes = EXPIRY_OPS_MODES.map(function (m) { return expiryOpsQuote(b.id, m.id); });
    return b;
  });
  return {
    today: today, dateTxt: _exoDate(today),
    engaged: !!st,
    batches: batches,
    expiredCount: batches.filter(function (b) { return b.expired; }).length,
    totalValue: batches.reduce(function (n, b) { return n + b.value; }, 0),
    stats: st ? st.stats : { special: 0, staff: 0, scrap: 0, valueSaved: 0, valueScrapped: 0, costTotal: 0 },
    log: st ? st.log.slice(0, 6) : [],
  };
}
function expiryOpsKpis() {
  var v = expiryOpsView();
  return [
    ['临期批次', v.batches.length + ' 批'],
    ['临期货值', v.totalValue ? _exoMoney(v.totalValue) : '仓里没压货'],
    ['已去化货值', v.stats.valueSaved ? _exoMoney(v.stats.valueSaved) : '还没办过'],
    ['已报损货值', v.stats.valueScrapped ? _exoMoney(v.stats.valueScrapped) : '还没报过损'],
  ];
}
/* 特价菜来客增量单一出口：正在卖特价菜的那家店、那两天才有，
 * 单店合计封顶 5%；集成组把它并入 abBrandTrafficFactor 的
 * bonus，与促销/联名/团购共用总封顶（见文件头）。没办过恒 0。 */
function expiryOpsTrafficBonus(storeId, day) {
  if (_exoBadId(storeId)) return 0;
  var st = _exoPeek();
  if (!st) return 0;
  var d = (day == null || !isFinite(+day)) ? _exoDay() : Math.round(+day);
  var sum = 0;
  st.specials.forEach(function (sp) {
    if (String(sp.storeId) === String(storeId) && d >= sp.fromDay && d <= sp.untilDay) {
      sum += Math.max(0, sp.bonus || 0);
    }
  });
  return Math.round(Math.min(EXPIRY_OPS_PARAMS.storeBonusCap, sum) * 10000) / 10000;
}
/* 日界/懒提醒：过了期限还没处置的批次提醒一次（只提醒不自动
 * 报损，报损要老板亲手点）；卖完的特价菜记录清掉。重复调用
 * 不重复提醒；没动过这摊事时直接返回、不落键。 */
function expiryOpsTick(day) {
  var out = { expiredWarned: 0, specialsActive: 0 };
  if (!_exoHasState()) return out;
  var today = (day == null) ? _exoDay() : Math.round(_exoNum(day, 0, 100000, _exoDay()));
  var st = _exoEnsure();
  if (!st) return out;
  st.specials = st.specials.filter(function (sp) { return sp.untilDay >= today - 7; });
  out.specialsActive = st.specials.filter(function (sp) {
    return today >= sp.fromDay && today <= sp.untilDay;
  }).length;
  _exoBatches(st, today).forEach(function (b) {
    if (!b.expired || st.warned[b.id]) return;
    st.warned[b.id] = 1;
    out.expiredWarned++;
    _exoLog(st, today, '仓里那批' + b.inv + '（' + b.qty + ' ' + b.unit + '，货值 ' + _exoMoney(b.value) +
      '）过了处置期限，只能合规报损销毁了，不能上桌、不能进员工餐。供应链中心页上点报损，封存称重拍照后清运。');
  });
  return out;
}
/* 三种处置的钱只经这一处进食材账：优先走资金总账落 food 科目
 * （与门店日结食材钱同一科目，月损益里食材损耗只出现一份），
 * 总账不在场时退回现金支出，付不出返回 false 交上层拒绝。 */
function _exoPost(cost, batch, memo) {
  var amount = Math.round(cost || 0);
  if (!amount) return true;
  try {
    if (typeof LEDGER !== 'undefined' && LEDGER && typeof LEDGER.post === 'function') {
      var entry = LEDGER.post({ acct: 'food', amountC: -amount * 100,
        bizRef: { type: 'expiryops', id: batch ? batch.id : '' }, memo: memo || '' });
      if (entry) {
        try { if (typeof GAME !== 'undefined' && GAME && GAME.emit) GAME.emit('money', { type: 'expiryops', amount: -amount, cash: _exoCash() }); } catch (e) {}
        return true;
      }
    }
  } catch (e) {}
  try {
    return !!(GAME.mut.money.spend(amount, memo, { acct: 'food', bizRef: { type: 'expiryops', id: batch ? batch.id : '' }, memo: memo }));
  } catch (e) { return false; }
}
/* 大额聚合门：与其它部门同一道门。被拦返回结果，没拦返回 null。 */
function _exoGate(fee, opts, what) {
  if (typeof governanceMajorExecuteGate !== 'function') return null;
  var gate = null;
  try { gate = governanceMajorExecuteGate('invest', fee, opts, { boardCheck: true, boardConsume: true }); }
  catch (e) {
    return { ok: false, reason: 'gate', cost: fee, msg: '老板那边还没核对清楚，' + what + '先放一放，核对完再办，钱一分没动。' };
  }
  if (!gate) return null;
  return {
    ok: false, reason: 'gate', cost: fee,
    needFounderConfirm: !!gate.needFounderConfirm,
    founderMustDecide: !!gate.founderMustDecide,
    blockedBy: gate.blockedBy || [],
    msg: (gate.reason || '这件大事须你亲手拍板') + '。' + what + '要花 ' + _exoMoney(fee) + '，没确认之前一分钱不动。',
  };
}
function _exoGateRollback(opts) {
  try { if (typeof governanceMajorGateRollback === 'function') governanceMajorGateRollback(opts); } catch (e) {}
}
function _exoOpts(opts) {
  return (opts && typeof opts === 'object' && !Array.isArray(opts)) ? opts : {};
}
/* 从共享池真扣这批货（菜品那边同步的那份一并扣，同一批货只扣
 * 一遍），可供天数与状态跟着重算。扣不动返回 false。 */
function _exoDeduct(batch) {
  var rows = _exoInvRows();
  var hit = null;
  rows.forEach(function (r) { if (r.name === batch.inv) hit = r; });
  if (!hit || hit.qty < batch.qty) return false;
  var next = Math.max(0, Math.round((hit.qty - batch.qty) * 10) / 10);
  if (Array.isArray(hit.row)) {
    hit.row[1] = (next % 1 ? next.toLocaleString('zh-CN') : Math.round(next).toLocaleString('zh-CN')) +
      (hit.unit ? ' ' + hit.unit : '');
    if (hit.daily > 0 && typeof hit.row[3] === 'number') {
      hit.row[3] = Math.max(0.1, Math.round(next / hit.daily * 10) / 10);
      if (hit.row[4] !== '补货在途') hit.row[4] = hit.row[3] < 2.0 ? '告急' : hit.row[3] < 4.0 ? '偏低' : '正常';
    }
  } else {
    hit.row.qty = next;
  }
  try {
    if (typeof DISH_READY !== 'undefined' && DISH_READY && typeof dishState === 'function') {
      var ds = dishState();
      if (ds && ds.stock && ds.stock[batch.inv] && isFinite(+ds.stock[batch.inv].qty)) {
        ds.stock[batch.inv].qty = Math.max(0, Math.round((+ds.stock[batch.inv].qty - batch.qty) * 100) / 100);
      }
    }
  } catch (e) {}
  return true;
}
/* 员工餐心气：只动满意度本身一处（本店店员优先，没有就全公司
 * 名册），封顶 98；招呼客人快慢顺着满意度走，不另加一截。 */
function _exoStaffMealSat(hostStoreId) {
  var crew = null;
  try {
    var emp3 = (typeof GAME !== 'undefined' && GAME && GAME.state && GAME.state.sim2)
      ? GAME.state.sim2.emp3 : null;
    if (emp3 && emp3.staff && Array.isArray(emp3.staff[hostStoreId])) crew = emp3.staff[hostStoreId];
  } catch (e) { crew = null; }
  var list = crew;
  if (!list || !list.length) {
    try { list = (typeof EMP !== 'undefined' && Array.isArray(EMP)) ? EMP : []; } catch (e) { list = []; }
  }
  var n = 0;
  (list || []).forEach(function (e) {
    if (!e || e.role === 'manager') return;
    if (typeof e.satisfaction === 'number' && isFinite(e.satisfaction)) {
      e.satisfaction = Math.max(15, Math.min(98, e.satisfaction + EXPIRY_OPS_PARAMS.staffSatUp));
      n++;
    }
  });
  return n;
}
/* 老板亲手处置一批：先校验、看现金、过大额门，全过了才落键真
 * 扣钱真扣货。拒绝时不落键、一分不动、货一斤不少。 */
function expiryOpsDispose(batchId, modeId, opts) {
  opts = _exoOpts(opts);
  if (_exoBadId(batchId) || !_exoMode(modeId)) {
    return { ok: false, reason: 'none', msg: '没找着这批临期食材或这种处置法子，先看仓里临期批次再办。' };
  }
  var today = _exoDay();
  var st0 = _exoPeek();
  var batch = _exoBatch(batchId, st0, today);
  if (!batch) {
    return { ok: false, reason: 'none', msg: '这批临期食材已经不在仓里了（卖下去了或已处置），先看眼下批次再办。' };
  }
  var q = expiryOpsQuote(batchId, modeId);
  var what = '把仓里临期的' + batch.inv + '（' + batch.qty + ' ' + batch.unit + '）' + q.modeName;
  if (!q.can) return { ok: false, reason: batch.expired ? 'expired' : 'active', cost: q.cost, msg: q.reason };
  var stockHit = null;
  _exoInvRows().forEach(function (r) { if (r.name === batch.inv) stockHit = r; });
  if (!stockHit || stockHit.qty < batch.qty) {
    return { ok: false, reason: 'stock', cost: q.cost,
      msg: '仓里这批' + batch.inv + '对不上数，先盘点核对再处置，钱一分没动，货一斤不少。' };
  }
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) {
    return { ok: false, reason: 'state', cost: q.cost, msg: what + '眼下办不了，钱一分没动，货一斤不少。' };
  }
  var cash = _exoCash();
  if (cash != null && cash < q.cost) {
    return { ok: false, reason: 'cash', cost: q.cost, cash: cash, msg: '账上现金只有 ' + _exoMoney(cash) + '，' + what + '要 ' + _exoMoney(q.cost) + '，先把现金腾出来再办，一分没动。' };
  }
  var blocked = _exoGate(q.cost, opts, what);
  if (blocked) return blocked;
  var memo = batch.inv + '临期' + q.modeName + '（' + batch.qty + ' ' + batch.unit + '，货值 ' + _exoMoney(batch.value) + '）';
  if (!_exoPost(q.cost, batch, memo)) {
    _exoGateRollback(opts);
    return { ok: false, reason: 'cash', cost: q.cost, msg: what + '没办成，钱一分没动，货一斤不少，稍后再办。' };
  }
  if (!_exoDeduct(batch)) {
    /* 钱已记上却扣不动货是账实对不上，宁可明说也不假装办成 */
    return { ok: false, reason: 'stock', cost: q.cost, msg: what + '的钱记上了，仓里这批货却对不上数，供应链中心马上盘点核对。' };
  }
  var st = _exoEnsure();
  st.seq++;
  st.handled[batch.id] = { mode: modeId, day: today, qty: batch.qty, value: batch.value, cost: q.cost };
  var handledKeys = Object.keys(st.handled);
  if (handledKeys.length > EXPIRY_OPS_PARAMS.handledCap) {
    handledKeys.sort(function (a, b) { return st.handled[a].day - st.handled[b].day; });
    handledKeys.slice(0, handledKeys.length - EXPIRY_OPS_PARAMS.handledCap)
      .forEach(function (k) { delete st.handled[k]; });
  }
  st.stats[modeId]++;
  st.stats.costTotal += q.cost;
  var msg = '';
  if (modeId === 'special') {
    st.stats.valueSaved += batch.value;
    st.lastSpecial[String(q.hostStoreId)] = today;
    st.specials.push({ storeId: String(q.hostStoreId), inv: batch.inv,
      fromDay: today, untilDay: today + 1, bonus: q.bonus });
    if (st.specials.length > EXPIRY_OPS_PARAMS.specialCap) {
      st.specials = st.specials.slice(st.specials.length - EXPIRY_OPS_PARAMS.specialCap);
    }
    msg = q.hostStoreName + '上当日特价菜了：仓里临期的' + batch.inv + ' ' + batch.qty + ' ' + batch.unit +
      '（货值 ' + _exoMoney(batch.value) + '）做成特价菜，卖到' + _exoDate(today + 1) +
      '打烊，折价让利与加工花了 ' + _exoMoney(q.cost) + '。特价菜招客，来客比平常多约 ' +
      Math.round(q.bonus * 100) + '%，卖出的钱进门店日结。';
  } else if (modeId === 'staff') {
    st.stats.valueSaved += batch.value;
    st.lastStaff[String(q.hostStoreId)] = today;
    var fed = _exoStaffMealSat(q.hostStoreId);
    msg = q.hostStoreName + '办了员工餐/试吃：仓里临期的' + batch.inv + ' ' + batch.qty + ' ' + batch.unit +
      '（货值 ' + _exoMoney(batch.value) + '）做成员工餐，加工配菜花了 ' + _exoMoney(q.cost) +
      (fed ? '，' + fed + ' 个人吃上了，心气小幅往上。' : '，店里人吃上了，心气小幅往上。');
  } else {
    st.stats.valueScrapped += batch.value;
    msg = '仓里临期的' + batch.inv + ' ' + batch.qty + ' ' + batch.unit + '合规报损销毁了：封存、称重、拍照、清运，' +
      '报损额 ' + _exoMoney(q.cost) + ' 进了食材损耗。' +
      (batch.expired ? '这批已过处置期限，本来就只能这么办。' : '没让它拖到过期，账面干干净净。');
  }
  try { if (typeof governanceMajorGateCommit === 'function') governanceMajorGateCommit(opts); } catch (e) {}
  _exoLog(st, today, msg);
  return { ok: true, batchId: batch.id, mode: modeId, cost: q.cost, value: batch.value,
    qty: batch.qty, bonus: q.bonus, hostStoreId: q.hostStoreId, msg: '✔ ' + msg };
}
/* 临期卡：每批食材多少斤、货值多少、期限到哪天摆在眼前，三种
 * 处置都能点着办；过期批次特价与员工餐按钮直接封死并写明只能
 * 报损。打开时先懒提醒过期批次；没动过这摊事时只看不落键。 */
function expiryOpsHTML() {
  expiryOpsTick();
  var v = expiryOpsView();
  var msg = exoMsg;
  exoMsg = '';
  var kpi = function (label, val, sub) {
    return '<div style="flex:1;min-width:120px"><div style="font-size:11.5px;color:var(--mut);font-weight:700">' + label + '</div>' +
      '<div style="font-size:17px;font-weight:800">' + val + '</div>' +
      '<div style="font-size:11px;color:var(--mut);font-weight:700">' + sub + '</div></div>';
  };
  var rows = v.batches.map(function (b) {
    var head = '<b>' + _exoEsc(b.inv) + '</b> <span class="pill">' +
      (b.expired ? '✕ 已过期 · 只能报损' : '临期 · ' + b.deadlineTxt + '前处置') + '</span><br>' +
      '<small style="color:var(--mut)">仓里现有 ' + b.stockQty.toLocaleString('zh-CN') + ' ' + _exoEsc(b.unit) +
      '，日耗 ' + b.daily.toLocaleString('zh-CN') + ' ' + _exoEsc(b.unit) + '，保质 ' + b.shelfDays +
      ' 天内卖不完的有 ' + b.qty.toLocaleString('zh-CN') + ' ' + _exoEsc(b.unit) +
      '，货值 ' + _exoMoney(b.value) + (b.capped ? '（这一批先处置这么多，余下的下一批再办）' : '') + '</small>';
    var btns = b.quotes.map(function (q) {
      var label = (q.can ? '' : '✕ ') + q.modeName + ' · 花 ' + _exoMoney(q.cost) +
        (q.mode === 'special' && q.can ? ' · ' + q.hostStoreName + '卖特价菜' : '') +
        (q.mode === 'staff' && q.can ? ' · ' + q.hostStoreName + '员工餐' : '');
      var style = 'min-height:44px;padding:10px 14px;margin:4px 6px 4px 0;border-radius:10px;' +
        (q.mode === 'scrap' && b.expired
          ? 'border:2px solid var(--acc,#F5C86B);font-weight:800;'
          : 'border:1px solid var(--line,#888);');
      if (!q.can) {
        return '<button class="actBtn" disabled aria-pressed="false" style="' + style + '">' + _exoEsc(label) + '</button>';
      }
      return '<button class="actBtn" data-exo="' + q.mode + '|' + _exoEsc(b.id) +
        '" aria-pressed="false" style="' + style + '">' + _exoEsc(label) + '</button>';
    }).join('');
    var hints = b.quotes.filter(function (q) { return !q.can; }).map(function (q) {
      return q.modeName + '：' + q.reason;
    }).join('<br>');
    return '<div style="padding:10px 0;border-bottom:1px solid var(--line,rgba(128,128,128,.25))">' +
      '<div>' + head + '</div>' +
      '<div style="margin-top:6px">' + btns + '</div>' +
      (hints ? '<div style="font-size:11.5px;color:var(--mut);font-weight:700;line-height:1.7">' + _exoEsc(hints).replace(/&lt;br&gt;/g, '<br>') + '</div>' : '') +
      '</div>';
  }).join('');
  return '<div class="miniCard glass" id="exoCard" style="margin-bottom:12px"><h4>临期食材 · 合规去化与报损</h4>' +
    '<div style="display:flex;gap:12px;flex-wrap:wrap;margin:6px 0">' +
    kpi('临期批次', v.batches.length + ' 批', v.expiredCount ? '其中 ' + v.expiredCount + ' 批已过期只能报损' : '都在处置期限内') +
    kpi('临期货值', v.totalValue ? _exoMoney(v.totalValue) : '仓里没压货', '保质期内卖不完的那部分') +
    kpi('已去化货值', v.stats.valueSaved ? _exoMoney(v.stats.valueSaved) : '还没办过', '特价菜与员工餐消化掉的') +
    kpi('已报损货值', v.stats.valueScrapped ? _exoMoney(v.stats.valueScrapped) : '还没报过损', '合规销毁进食材损耗的') +
    '</div>' +
    '<div class="cpNote" style="margin:6px 0">仓里备货按现在日耗算，保质期内卖不完的那部分就是临期批次。特价去化做成当日特价菜、员工餐/试吃消化、合规报损销毁，三选一老板亲手办，处置多少就从仓里真扣多少。过了处置期限只能报损销毁，变质食材不上桌、不进员工餐。</div>' +
    '<div class="toolRow"><span class="cnt exoMsg">' + _exoEsc(msg) + '</span></div>' +
    (rows || '<div style="font-size:12px;color:var(--mut);font-weight:700">仓里备货按日耗都卖得完，眼下没有临期批次，照常备货就行。</div>') +
    (v.log.length ? '<div style="font-size:11.5px;color:var(--mut);font-weight:700;margin-top:8px;line-height:1.7">' +
      v.log.slice(0, 3).map(function (x) { return _exoEsc(_exoDate(x.day) + ' · ' + x.text); }).join('<br>') + '</div>' : '') +
    '</div>';
}
function _exoConfirm(text) {
  try { return typeof confirm === 'function' ? !!confirm(text) : false; } catch (e) { return false; }
}
function expiryOpsBind(root, rerender) {
  if (!root || !root.querySelectorAll) return;
  var done = function (m) {
    exoMsg = m || '';
    if (typeof rerender === 'function') rerender();
  };
  root.querySelectorAll('[data-exo]').forEach(function (b) {
    b.addEventListener('click', function () {
      var raw = String(b.dataset.exo || '');
      var cut = raw.indexOf('|');
      var modeId = raw.slice(0, cut), batchId = raw.slice(cut + 1);
      var run = function (opts) { return expiryOpsDispose(batchId, modeId, opts); };
      var r = run({});
      if (r && r.needFounderConfirm && _exoConfirm(r.msg + '\n确认要处置吗？')) r = run({ founderConfirmed: true });
      done(r && r.msg);
    });
  });
}
/* 供应链中心页挂载：把临期卡摆到眼前，按钮点完重画。 */
function expiryOpsMount(el, d) {
  if (!el || (d && d.id !== 'scm') || typeof document === 'undefined' || !document.createElement) return;
  var card = document.createElement('div');
  card.innerHTML = '<div id="exoBox"></div>';
  el.insertBefore(card, el.firstChild);
  var box = card.querySelector('#exoBox');
  var draw = function () {
    box.innerHTML = expiryOpsHTML();
    expiryOpsBind(box, draw);
  };
  draw();
}
