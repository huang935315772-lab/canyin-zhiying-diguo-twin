/* ================= 区域与门店营销预算（sandbox/mkt-region-ops.js）v3.40 =================
 * 营销的钱先有集团总池、再分渠道桶（营销活动账 v3.30
 * 那本账），这一版在渠道桶与门店之间补上区域这一层：
 * 六大区按门店真实城市归区，各区额度从活动账总池与渠
 * 道桶派生——老板没亲手定的区，按各区门店数分渠道桶
 * 合计；老板亲手定的区记下定数。区域额度调整只调分
 * 配、不扣现金：调额度本身不花钱，真花钱只在活动结算
 * 时经营销活动账付出去。区域额度合计不许超过渠道桶合
 * 计，某区额度不许收得比这区已被活动与门店额度占住
 * 的还小，任一层超支都当场拒绝、零副作用。
 * 门店申请本地营销预算走活动账既有那条路：递申请时
 * 就在活动账上记一笔门店额度申请，审批通过真占渠道
 * 桶（活动账里圈住），店里立项活动时挂这笔额度，结
 * 算仍走活动账既有路径付钱、退没花完的预算；本文件
 * 不另造一本钱账，只记区域额度与申请台账（哪家店、
 * 归哪区、批没批）。区域这一层在审批时先把关：这区
 * 额度够、渠道桶够、区域合计没超渠道桶合计，才放行
 * 到活动账占桶；不够就拒绝，申请挂着等额度腾出来。
 * 各区已用只读活动账现算：审批/排期/执行的活动占住
 * 的预算、结算/复盘的真实花费、已批准门店额度还没用
 * 掉的那截，按活动涉及的门店归区（全部门店参加的按
 * 各区门店数摊），同一笔钱只算一遍。活动账不在场或
 * 还没定总池分渠道桶时明说账缺，不摆假数、不落键。
 * 市场对增长的看法：拿复盘过的活动投入与增量回报，
 * 摆一句市场眼下怎么看行无疆的增长，只摆给老板看——
 * 不改股价、不产生现金，公司值多少钱仍认经营与业绩
 * 那本账，这句话不进任何一本钱账，防双计。
 * 来客后果不另开出口：区域额度与门店申请本身不招客，
 * 批下来的额度办成活动后，来客仍只经营销活动账
 * mktLedgerTrafficBonus 一处差额合并、与促销联名团购
 * 共用总封顶，本文件不加第二截。没办这摊事时来客恒
 * 零、开局零变化；只看卡、读读数不落键，第一次定区
 * 域额度或递门店申请才落键。拒绝一律零副作用：区选
 * 错、金额不对、额度不够、桶不够、账缺，一分不动、
 * 不落键（递申请成功才在活动账记申请，审批成功才占
 * 桶）。状态挂 GAME.state.cross.mktregion340（随全量
 * 克隆进存档，格式仍为 1），台账记年月日并经 feedAdd
 * 挂进公司动态。文案只写游戏世界里的事，日期一律年
 * 月日，状态带字带形，按钮不小于四十四像素。
 * 集成（集成组）接线点：
 *   - 本文件排在 marketing-ledger-ops.js 之后拼入（读
 *     活动账时全守卫，先后不致命，但按此序最稳）；
 *     org-region-ops.js 在场时六大区城市名单读它那份
 *     ORG_REGIONS，不在场用本文件同口径名单兜底。
 *   - 品牌营销中心页在营销活动账卡旁挂
 *     mktRegionMount(el) 一行（定区域额度、门店递申
 *     请、审批通过/驳回的按钮事件在挂载里绑好）；或
 *     自摆 mktRegionCardHTML() 后调
 *     mktRegionBind(box, 重画函数)。
 *   - 读档后调 mktRegionRestore(存档里的
 *     cross.mktregion340，旧档传 undefined) 清洗残
 *     留、防串档；save.js 读档段照 mktledger330 那行
 *     同法加一行 mktregion340。无需日界调用。
 *   - 来客与股价都不用改接线：不要在 abtest.js 或股
 *     价那处为本卡另加一截，活动账单一出口与业绩账
 *     照旧就是全部后果。
 * 入口：mktRegionView() 一屏读数、mktRegionSetQuota
 * (区, 金额) 定区域额度、mktRegionApply(opts) 门店递
 * 申请、mktRegionDecide(申请编号, opts) 审批通过或驳
 * 回、mktRegionMarketSignal() 市场对增长的看法。 */
var _mr340Params = {
  amountMin: 1000,       /* 门店一次申请下限，与活动账同口径 */
  amountMax: 500000,     /* 门店一次申请上限，与活动账同口径 */
  quotaCap: 5000000,     /* 单区额度上限，与集团总池上限同口径 */
  appCap: 120, logCap: 40,
};
/* 六大区与各自的城市：与区域事业部同一份名单，读不到
 * 那份时照此归区；认不出的城市单列未归区，不硬分。 */
var _mr340RegionsFallback = [
  { id: 'south', name: '华南', cities: ['广州', '深圳', '东莞', '佛山', '珠海', '中山', '惠州', '汕头', '湛江', '海口', '三亚', '南宁', '桂林', '柳州'] },
  { id: 'east', name: '华东', cities: ['上海', '杭州', '南京', '苏州', '宁波', '无锡', '常州', '南通', '扬州', '徐州', '温州', '合肥', '福州', '厦门', '泉州', '济南', '青岛', '烟台', '潍坊'] },
  { id: 'north', name: '华北', cities: ['北京', '天津', '石家庄', '唐山', '保定', '太原', '大同', '呼和浩特', '包头'] },
  { id: 'central', name: '华中', cities: ['武汉', '长沙', '郑州', '洛阳', '南昌', '赣州', '襄阳', '宜昌', '岳阳'] },
  { id: 'southwest', name: '西南', cities: ['成都', '重庆', '昆明', '大理', '贵阳', '遵义', '绵阳'] },
  { id: 'northwest', name: '西北', cities: ['西安', '宝鸡', '榆林', '兰州', '天水', '银川', '西宁', '乌鲁木齐'] },
];
var _mr340Channels = {
  ad: '广告投放', social: '社交私域', offline: '线下门店', delivery: '外卖平台',
};
var _mr340AppStatuses = ['待审批', '已批准', '已驳回'];
var _mr340Msg = '';

function _mr340Num(v, lo, hi, dft) {
  var n = +v;
  if (!isFinite(n)) return dft;
  return Math.max(lo, Math.min(hi, n));
}
function _mr340Round(v, digits) {
  var p = Math.pow(10, digits == null ? 2 : digits);
  return Math.round(v * p) / p;
}
function _mr340Has(obj, key) {
  return !!obj && Object.prototype.hasOwnProperty.call(obj, key);
}
function _mr340BadId(id) {
  return id == null || id === '' || id === '__proto__' || id === 'constructor' || id === 'prototype';
}
function _mr340Day() {
  try { return Math.floor(GAME.state.time.day); } catch (e) {}
  try { return (typeof gDay !== 'undefined' && isFinite(+gDay)) ? Math.floor(+gDay) : 214; } catch (e) { return 214; }
}
function _mr340Date(day) {
  var d = Math.floor(day);
  if (d >= 1) { try { if (typeof fmtDate === 'function') return fmtDate(d); } catch (e) {} }
  var dt = new Date(2026, 4, 4 + (d - 1));
  return dt.getFullYear() + '年' + (dt.getMonth() + 1) + '月' + dt.getDate() + '日';
}
function _mr340Money(n) { return '¥' + Math.round(n || 0).toLocaleString('zh-CN'); }
function _mr340Esc(s) {
  return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;')
    .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
function _mr340Opts(opts) {
  return (opts && typeof opts === 'object' && !Array.isArray(opts)) ? opts : {};
}
function _mr340Regions() {
  try {
    if (typeof ORG_REGIONS !== 'undefined' && Array.isArray(ORG_REGIONS) && ORG_REGIONS.length) {
      var defs = ORG_REGIONS.filter(function (r) {
        return r && r.id && r.name && Array.isArray(r.cities);
      }).map(function (r) {
        return { id: String(r.id), name: String(r.name).slice(0, 12),
          cities: r.cities.map(function (c) { return String(c); }) };
      });
      /* 只认六大区这六个编号，顺序照名册那份 */
      var known = {};
      _mr340RegionsFallback.forEach(function (r) { known[r.id] = true; });
      defs = defs.filter(function (r) { return known[r.id]; });
      if (defs.length === 6) return defs;
    }
  } catch (e) {}
  return _mr340RegionsFallback;
}
function _mr340RegionDef(id) {
  var defs = _mr340Regions();
  for (var i = 0; i < defs.length; i++) if (defs[i].id === id) return defs[i];
  return null;
}
function _mr340CityKey(city) {
  var c = String(city || '').trim();
  if (c.length > 2 && c.charAt(c.length - 1) === '市') c = c.slice(0, -1);
  return c;
}
function _mr340RegionOfCity(city) {
  var key = _mr340CityKey(city);
  if (!key) return null;
  var defs = _mr340Regions();
  for (var i = 0; i < defs.length; i++) {
    if (defs[i].cities.indexOf(key) >= 0) return defs[i];
  }
  return null;
}
function _mr340Stores() {
  try {
    var list = (typeof GAME !== 'undefined' && GAME.state && GAME.state.stores) ? GAME.state.stores.list : null;
    return Array.isArray(list) ? list.filter(function (s) { return s && !_mr340BadId(s.id); }) : [];
  } catch (e) { return []; }
}
function _mr340StoreById(id) {
  if (_mr340BadId(id)) return null;
  var found = null;
  _mr340Stores().forEach(function (s) { if (String(s.id) === String(id)) found = s; });
  return found;
}
/* 活动账读数：不在场或读不出就明说账缺，不摆假数。 */
function _mr340Ledger() {
  try {
    if (typeof mktLedgerView !== 'function') return null;
    var v = mktLedgerView();
    return (v && typeof v === 'object') ? v : null;
  } catch (e) { return null; }
}

/* ---------- 状态：挂 cross.mktregion340，懒种子、坏档清洗 ---------- */
function _mr340HasState() {
  try { return !!(typeof GAME !== 'undefined' && GAME.state && GAME.state.cross && GAME.state.cross.mktregion340 && typeof GAME.state.cross.mktregion340 === 'object' && !Array.isArray(GAME.state.cross.mktregion340)); } catch (e) { return false; }
}
function _mr340Blank() {
  return { v: 1, seq: 0, regionCaps: {}, apps: [], log: [] };
}
/* 坏档清洗：只认自家字段，原型键与陌生字段一律不带进
 * 来；区域额度只认六大区、收回界内，申请台账编号与
 * 活动账申请编号去重、状态只认三种，台账截断封顶。 */
function _mr340Clean(st) {
  if (!st || typeof st !== 'object' || Array.isArray(st)) return null;
  var today = _mr340Day();
  var out = _mr340Blank();
  out.seq = Math.round(_mr340Num(st.seq, 0, 1000000, 0));
  var caps = (st.regionCaps && typeof st.regionCaps === 'object' && !Array.isArray(st.regionCaps))
    ? st.regionCaps : {};
  _mr340Regions().forEach(function (r) {
    if (_mr340Has(caps, r.id) && isFinite(+caps[r.id]) && +caps[r.id] >= 0) {
      out.regionCaps[r.id] = Math.round(_mr340Num(caps[r.id], 0, _mr340Params.quotaCap, 0));
    }
  });
  var seenId = Object.create(null), seenLedger = Object.create(null);
  /* 先滤掉明显无效的再数上限：无效申请排前面不挤掉真申请 */
  out.apps = (Array.isArray(st.apps) ? st.apps : [])
    .filter(function (a) {
      return a && typeof a === 'object' && !Array.isArray(a)
        && typeof a.id === 'string' && /^mr340-\d{1,7}$/.test(a.id);
    }).slice(-400)
    .map(function (a) {
      if (!a || typeof a !== 'object' || Array.isArray(a)) return null;
      if (typeof a.id !== 'string' || !/^mr340-\d{1,7}$/.test(a.id) || seenId[a.id]) return null;
      if (!_mr340RegionDef(a.regionId) || !_mr340Has(_mr340Channels, a.channel)) return null;
      if (_mr340BadId(a.storeId)) return null;
      var amount = Math.round(_mr340Num(a.amount, 0, _mr340Params.amountMax, 0));
      if (amount < _mr340Params.amountMin) return null;
      var ledgerId = (typeof a.ledgerRequestId === 'string' && /^mkr\d{1,7}$/.test(a.ledgerRequestId))
        ? a.ledgerRequestId : null;
      if (ledgerId && seenLedger[ledgerId]) return null;
      seenId[a.id] = true;
      if (ledgerId) seenLedger[ledgerId] = true;
      return {
        id: a.id, storeId: String(a.storeId),
        storeName: String(a.storeName || '').slice(0, 60),
        city: String(a.city || '').slice(0, 20),
        regionId: a.regionId, channel: a.channel, amount: amount,
        reason: String(a.reason || '').slice(0, 200),
        status: _mr340AppStatuses.indexOf(a.status) >= 0 ? a.status : '待审批',
        ledgerRequestId: ledgerId,
        createdDay: Math.max(1, Math.min(today,
          Math.round(_mr340Num(a.createdDay, 0, 100000, today)))),
        decidedDay: Math.min(today, Math.round(_mr340Num(a.decidedDay, 0, 100000, 0))),
      };
    }).filter(Boolean);
  while (out.apps.length > _mr340Params.appCap) {
    var idx = -1, i;
    for (i = 0; i < out.apps.length; i++) {
      if (out.apps[i].status === '已驳回') { idx = i; break; }
    }
    if (idx < 0) break; /* 待审批与已批准的绝不顶掉 */
    out.apps.splice(idx, 1);
  }
  out.apps.forEach(function (a) {
    var m = /^mr340-(\d+)$/.exec(a.id);
    if (m) out.seq = Math.max(out.seq, Math.round(+m[1]) || 0);
  });
  out.log = (Array.isArray(st.log) ? st.log : [])
    .filter(function (x) { return x && typeof x === 'object' && x.text; })
    .slice(0, _mr340Params.logCap)
    .map(function (x) { return { day: Math.round(_mr340Num(x.day, 0, 100000, 0)), text: String(x.text).slice(0, 420) }; });
  return out;
}
/* 只看不落键：清洗的是副本，原账一个字不动。 */
function _mr340Peek() {
  if (!_mr340HasState()) return null;
  try { return _mr340Clean(JSON.parse(JSON.stringify(GAME.state.cross.mktregion340))); } catch (e) { return null; }
}
function _mr340Ensure() {
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return null;
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object' || Array.isArray(GAME.state.cross)) {
    GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  if (!_mr340HasState()) GAME.state.cross.mktregion340 = _mr340Blank();
  var cleaned = _mr340Clean(GAME.state.cross.mktregion340);
  GAME.state.cross.mktregion340 = cleaned;
  return cleaned;
}
/* 读档后以存档为准：传存档里的 mktregion340，旧档传
 * undefined 删掉残留，上一局卡上的话不带进这一局。 */
function mktRegionRestore(saved) {
  if (arguments.length === 0) return _mr340Peek();
  _mr340Msg = '';
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return null;
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object' || Array.isArray(GAME.state.cross)) {
    GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  var cleaned = (saved && typeof saved === 'object' && !Array.isArray(saved))
    ? _mr340Clean(JSON.parse(JSON.stringify(saved))) : null;
  if (cleaned) GAME.state.cross.mktregion340 = cleaned;
  else delete GAME.state.cross.mktregion340;
  return _mr340Peek();
}
function _mr340Log(st, day, text) {
  st.log.unshift({ day: day, text: text });
  if (st.log.length > _mr340Params.logCap) st.log.length = _mr340Params.logCap;
  try { if (typeof feedAdd === 'function') feedAdd('品牌营销中心', '区域预算', text, '经营'); } catch (e) {}
}

/* ---------- 六大区账（现算）：额度派生、已用归区 ---------- */
/* 一笔钱按权重摊到各区（整数、合计不差一分）：余数给
 * 小数部分大的先补。weights 是 {区编号或 unassigned: 份数}。 */
function _mr340Allocate(amount, weights) {
  var keys = Object.keys(weights).filter(function (k) { return weights[k] > 0; });
  var totalW = keys.reduce(function (s, k) { return s + weights[k]; }, 0);
  var out = {};
  if (!amount || !totalW) return out;
  var assigned = 0, parts = keys.map(function (k) {
    var exact = amount * weights[k] / totalW;
    var base = Math.floor(exact);
    assigned += base;
    return { k: k, base: base, frac: exact - base };
  });
  parts.sort(function (a, b) { return b.frac - a.frac; });
  var rest = amount - assigned, i = 0;
  while (rest > 0 && parts.length) { parts[i % parts.length].base++; rest--; i++; }
  parts.forEach(function (p) { out[p.k] = p.base; });
  return out;
}
function _mr340Accounts() {
  var defs = _mr340Regions();
  var stores = _mr340Stores();
  var ledger = _mr340Ledger();
  var st = _mr340Peek();
  var regions = {};
  defs.forEach(function (r) {
    regions[r.id] = { id: r.id, name: r.name, cities: [], storeCount: 0,
      quota: 0, quotaSet: false, derivedQuota: 0,
      reserved: 0, spent: 0, grantHeld: 0, committed: 0, pending: 0, free: 0 };
  });
  var unassigned = { storeCount: 0, cities: [], derivedQuota: 0,
    reserved: 0, spent: 0, grantHeld: 0, committed: 0, pending: 0 };
  var citySeen = {};
  stores.forEach(function (s) {
    var def = _mr340RegionOfCity(s.city);
    var city = String(s.city || '城市暂缺').slice(0, 20);
    var bucket = def ? regions[def.id] : unassigned;
    bucket.storeCount++;
    if (!citySeen[(def ? def.id : 'unassigned') + '|' + city]) {
      citySeen[(def ? def.id : 'unassigned') + '|' + city] = true;
      bucket.cities.push(city);
    }
  });
  var pool = ledger ? Math.round(+ledger.pool || 0) : 0;
  var bucketSum = ledger ? Math.round(+ledger.bucketSum || 0) : 0;
  /* 没亲手定的区：渠道桶合计按各区门店数分，未归区的
   * 店那份先留着不分，免得六区额度凭空多出一截。 */
  var storeWeights = {};
  defs.forEach(function (r) { storeWeights[r.id] = regions[r.id].storeCount; });
  storeWeights.unassigned = unassigned.storeCount;
  var derived = _mr340Allocate(bucketSum, storeWeights);
  defs.forEach(function (r) {
    var reg = regions[r.id];
    reg.derivedQuota = derived[r.id] || 0;
    if (st && _mr340Has(st.regionCaps, r.id)) {
      reg.quota = st.regionCaps[r.id];
      reg.quotaSet = true;
    } else {
      reg.quota = reg.derivedQuota;
    }
  });
  unassigned.derivedQuota = derived.unassigned || 0;
  /* 已用归区：活动占用与已花按活动涉及的门店摊，门店
   * 额度没用掉的那截归申请那家店的区；活动用了额度就
   * 从圈住转成占用，同一笔钱不算两遍。 */
  var storeRegion = {};
  stores.forEach(function (s) {
    var def = _mr340RegionOfCity(s.city);
    storeRegion[String(s.id)] = def ? def.id : 'unassigned';
  });
  var appByLedger = {};
  (st ? st.apps : []).forEach(function (a) {
    if (a.ledgerRequestId) appByLedger[a.ledgerRequestId] = a;
  });
  var bucketOf = function (key) { return key === 'unassigned' ? unassigned : regions[key]; };
  var addMoney = function (amount, weights, field) {
    var parts = _mr340Allocate(amount, weights);
    var placed = 0;
    Object.keys(parts).forEach(function (k) {
      bucketOf(k)[field] += parts[k];
      placed += parts[k];
    });
    if (placed < amount) bucketOf('unassigned')[field] += amount - placed;
  };
  var campaigns = (ledger && Array.isArray(ledger.campaigns)) ? ledger.campaigns : [];
  var requests = (ledger && Array.isArray(ledger.requests)) ? ledger.requests : [];
  var usedByRequest = {};
  campaigns.forEach(function (c) {
    var held = 0, field = null;
    if (c.status === '审批' || c.status === '排期' || c.status === '执行') {
      held = Math.round(+c.budget || 0); field = 'reserved';
    } else if ((c.status === '结算' || c.status === '复盘') && c.attribution) {
      held = Math.round(+c.attribution.totalCost || 0); field = 'spent';
    }
    if (!held || !field) return;
    if (c.requestId) usedByRequest[c.requestId] = (usedByRequest[c.requestId] || 0) + held;
    var weights = {};
    var ids = Array.isArray(c.storeIds) ? c.storeIds : [];
    if (ids.length) {
      ids.forEach(function (id) {
        var key = storeRegion[String(id)] || 'unassigned';
        weights[key] = (weights[key] || 0) + 1;
      });
    } else {
      weights = storeWeights;
    }
    addMoney(held, weights, field);
  });
  requests.forEach(function (r) {
    var key = storeRegion[String(r.storeId)]
      || (appByLedger[r.id] ? appByLedger[r.id].regionId : 'unassigned');
    if (r.status === '已批准') {
      var remaining = Math.max(0, Math.round(+r.amount || 0) - (usedByRequest[r.id] || 0));
      if (remaining) bucketOf(key).grantHeld += remaining;
    } else if (r.status === '待审批') {
      bucketOf(key).pending += Math.round(+r.amount || 0);
    }
  });
  var quotaSum = 0, committedTotal = 0;
  defs.forEach(function (r) {
    var reg = regions[r.id];
    reg.committed = reg.reserved + reg.spent + reg.grantHeld;
    reg.free = reg.quota - reg.committed;
    quotaSum += reg.quota;
    committedTotal += reg.committed;
  });
  unassigned.committed = unassigned.reserved + unassigned.spent + unassigned.grantHeld;
  committedTotal += unassigned.committed;
  return {
    ledger: ledger, ledgerPresent: !!ledger,
    funded: !!(ledger && pool > 0 && bucketSum > 0),
    pool: pool, bucketSum: bucketSum,
    poolFree: ledger ? Math.round(+ledger.poolFree || 0) : 0,
    channels: (ledger && Array.isArray(ledger.channels)) ? ledger.channels : [],
    regions: defs.map(function (r) { return regions[r.id]; }),
    regionById: regions, unassigned: unassigned,
    quotaSum: quotaSum, committedTotal: committedTotal,
    overAllocated: quotaSum > bucketSum,
    storeCount: stores.length,
  };
}
function _mr340SyncedApps(acc) {
  var st = _mr340Peek();
  var ledgerReq = {};
  var requests = (acc.ledger && Array.isArray(acc.ledger.requests)) ? acc.ledger.requests : [];
  requests.forEach(function (r) { ledgerReq[r.id] = r; });
  return (st ? st.apps : []).map(function (a) {
    var lr = a.ledgerRequestId ? ledgerReq[a.ledgerRequestId] : null;
    var copy = {};
    Object.keys(a).forEach(function (k) { copy[k] = a[k]; });
    /* 申请批没批以活动账为准：那边占没占桶，这里照摆 */
    copy.status = lr ? lr.status : a.status;
    copy.ledgerFound = !!lr;
    copy.ledgerAmount = lr ? Math.round(+lr.amount || 0) : null;
    copy.ledgerChannel = lr ? lr.channel : null;
    copy.ledgerStoreId = lr ? String(lr.storeId) : null;
    copy.regionName = (_mr340RegionDef(a.regionId) || {}).name || a.regionId;
    copy.channelName = _mr340Channels[a.channel] || a.channel;
    copy.createdTxt = _mr340Date(a.createdDay);
    copy.decidedTxt = a.decidedDay ? _mr340Date(a.decidedDay) : '';
    return copy;
  });
}

/* ---------- 市场对增长的看法（只摆数，不进钱账） ---------- */
function mktRegionMarketSignal() {
  var acc = _mr340Accounts();
  var campaigns = (acc.ledger && Array.isArray(acc.ledger.campaigns)) ? acc.ledger.campaigns : [];
  var reviewed = campaigns.filter(function (c) {
    return c.status === '复盘' && c.attribution;
  });
  var invested = reviewed.reduce(function (s, c) { return s + (Math.round(+c.attribution.totalCost) || 0); }, 0);
  var incremental = reviewed.reduce(function (s, c) { return s + (Math.round(+c.attribution.incremental) || 0); }, 0);
  var roi = invested > 0 ? _mr340Round(incremental / invested, 4) : null;
  var intensity = acc.pool > 0 ? _mr340Round(acc.committedTotal / acc.pool, 4) : null;
  var label, text;
  if (!acc.ledgerPresent) {
    label = '还没看法';
    text = '营销活动账还没摆到眼前，市场对增长的看法暂缺，先把活动账接上再看。';
  } else if (!reviewed.length) {
    label = '还没看法';
    text = '还没复盘完的活动，市场还没看出行无疆的营销能不能换来增长；办完一场、复盘定性了，这句话才有依据。';
  } else if (roi == null) {
    label = '看法平稳';
    text = '复盘了 ' + reviewed.length + ' 场活动，没花什么钱，市场对增长的看法平稳，还看不出营销的本事。';
  } else if (roi >= 0.5) {
    label = '看好增长';
    text = '复盘 ' + reviewed.length + ' 场活动共投入 ' + _mr340Money(invested)
      + '，扣掉本来就会来的客人后真多挣 ' + _mr340Money(incremental)
      + '，回报率 ' + _mr340Round(roi * 100, 1) + '%，市场看好行无疆靠营销换增长。';
  } else if (roi >= 0.1) {
    label = '偏向看好';
    text = '复盘 ' + reviewed.length + ' 场活动共投入 ' + _mr340Money(invested)
      + '，真多挣 ' + _mr340Money(incremental)
      + '，回报率 ' + _mr340Round(roi * 100, 1) + '%，市场偏向看好行无疆的增长。';
  } else if (roi > -0.1) {
    label = '看法平稳';
    text = '复盘 ' + reviewed.length + ' 场活动共投入 ' + _mr340Money(invested)
      + '，增量 ' + _mr340Money(incremental)
      + '，回报率 ' + _mr340Round(roi * 100, 1) + '%，市场对增长的看法平稳。';
  } else {
    label = '偏向谨慎';
    text = '复盘 ' + reviewed.length + ' 场活动共投入 ' + _mr340Money(invested)
      + '，反而亏了 ' + _mr340Money(-incremental)
      + '，回报率 ' + _mr340Round(roi * 100, 1) + '%，市场对靠营销换增长偏向谨慎。';
  }
  return {
    label: label, text: text,
    note: '这只是市场的一句话看法，摆给老板参考：不改股价、不产生现金，公司值多少钱仍认经营与业绩那本账。',
    reviewedCount: reviewed.length, invested: invested,
    incremental: incremental, roi: roi,
    committedTotal: acc.committedTotal, pool: acc.pool, intensity: intensity,
  };
}

/* ---------- 一屏读数（只读，不落键） ---------- */
function mktRegionView() {
  var today = _mr340Day();
  var acc = _mr340Accounts();
  var apps = _mr340SyncedApps(acc).slice().reverse();
  var stores = _mr340Stores().map(function (s) {
    var def = _mr340RegionOfCity(s.city);
    return { id: String(s.id), name: String(s.name || '未命名门店'),
      city: String(s.city || '城市暂缺'),
      regionId: def ? def.id : null, regionName: def ? def.name : '未归区' };
  });
  return {
    today: today, dateTxt: _mr340Date(today),
    engaged: _mr340HasState(),
    ledgerPresent: acc.ledgerPresent, funded: acc.funded,
    pool: acc.pool, bucketSum: acc.bucketSum, poolFree: acc.poolFree,
    channels: acc.channels, regions: acc.regions,
    unassigned: acc.unassigned, quotaSum: acc.quotaSum,
    committedTotal: acc.committedTotal, overAllocated: acc.overAllocated,
    stores: stores, storeCount: acc.storeCount,
    apps: apps,
    pendingApps: apps.filter(function (a) { return a.status === '待审批'; }),
    signal: mktRegionMarketSignal(),
    log: (function () { var st = _mr340Peek(); return st ? st.log.slice(0, 6) : []; })(),
  };
}
function mktRegionKpis() {
  var v = mktRegionView();
  var withQuota = v.regions.filter(function (r) { return r.quota > 0; }).length;
  return [
    ['区域额度', v.funded ? _mr340Money(v.quotaSum) + ' 分到六大区' : '还没分',
      v.funded ? '渠道桶合计 ' + _mr340Money(v.bucketSum)
        + (v.overAllocated ? '，区域合计已超渠道桶，先收一收' : '，区域合计没超渠道桶')
        : '先在营销活动账定总池、分渠道桶'],
    ['各区已占与已花', _mr340Money(v.committedTotal),
      '活动占用、已结算花费与门店额度圈住的都在里头'],
    ['门店申请', v.pendingApps.length ? v.pendingApps.length + ' 笔等审批' : '没有等审批的',
      v.apps.length ? '台账共 ' + v.apps.length + ' 笔' : '门店办本地活动先递申请'],
    ['市场对增长的看法', v.signal.label,
      v.signal.reviewedCount ? '复盘 ' + v.signal.reviewedCount + ' 场活动摆出来的看法'
        : '复盘完活动才有依据'],
  ];
}

/* ---------- 老板亲手：定区域额度（只调分配，不扣钱） ---------- */
function mktRegionSetQuota(regionId, amount) {
  var def = _mr340RegionDef(regionId);
  if (!def) {
    return { ok: false, reason: 'region', msg: '大区没选对，华南、华东、华北、华中、西南、西北六大区里挑一个，一分没动。' };
  }
  var amt = Math.round(+amount);
  if (!isFinite(amt) || amt < 0 || amt > _mr340Params.quotaCap) {
    return { ok: false, reason: 'amount', msg: def.name + '额度得在 ' + _mr340Money(0) + ' 到 ' + _mr340Money(_mr340Params.quotaCap) + ' 之间，一分没动。' };
  }
  var acc = _mr340Accounts();
  if (!acc.ledgerPresent) {
    return { ok: false, reason: 'ledger', msg: '营销活动账还没摆到眼前，总池与渠道桶暂缺，区域额度先分不了，一分没动。' };
  }
  if (!acc.funded) {
    return { ok: false, reason: 'ledger', msg: '营销活动账上还没定总池、分渠道桶，先把总池与渠道桶定下来，再分区域额度，一分没动。' };
  }
  var reg = acc.regionById[def.id];
  if (amt < reg.committed) {
    return { ok: false, reason: 'committed', msg: def.name + '已有 ' + _mr340Money(reg.committed) + ' 被活动和门店额度占住，额度不能收得比这还小，一分没动。' };
  }
  var newSum = acc.quotaSum - reg.quota + amt;
  /* 已超分时允许一截截收回来（合计在变小就放行），变差方向照拦 */
  if (newSum > acc.bucketSum && newSum > acc.quotaSum) {
    return { ok: false, reason: 'pool', msg: '渠道桶合计只有 ' + _mr340Money(acc.bucketSum) + '，六大区额度合计分不下 ' + _mr340Money(newSum) + '；先把别的大区额度收回来，或去活动账把渠道桶分大些，一分没动。' };
  }
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) {
    return { ok: false, reason: 'state', msg: '眼下定不了区域额度，一分没动。' };
  }
  var st = _mr340Ensure();
  st.regionCaps[def.id] = amt;
  var text = '老板' + _mr340Date(_mr340Day()) + '把' + def.name + '营销额度定为 ' + _mr340Money(amt)
    + '（这区 ' + reg.storeCount + ' 家店，已占与已花 ' + _mr340Money(reg.committed)
    + '，还能用 ' + _mr340Money(amt - reg.committed) + '）。调额度只调分配、不扣现金，'
    + '真花钱在活动结算时走营销活动账。';
  _mr340Log(st, _mr340Day(), text);
  _mr340Msg = '✔ ' + text;
  return { ok: true, regionId: def.id, quota: amt, free: amt - reg.committed,
    quotaSum: newSum, msg: _mr340Msg };
}

/* ---------- 门店申请：递申请、审批，钱只走活动账 ---------- */
function mktRegionApply(opts) {
  opts = _mr340Opts(opts);
  var store = _mr340StoreById(opts.storeId);
  if (!store) return { ok: false, reason: 'none', msg: '没找着这家店，先看门店名单再申请，一分没动。' };
  if (store.status && store.status !== '营业中') {
    return { ok: false, reason: 'store', msg: String(store.name || '这家店')
      + '眼下没在营业，本地营销预算先不申请；把店开起来再递，一分没动。' };
  }
  var def = _mr340RegionOfCity(store.city);
  if (!def) {
    return { ok: false, reason: 'region', msg: String(store.name || '这家店') + '在' + String(store.city || '城市暂缺')
      + '，还没归进六大区，区域额度罩不住这家店；先把这座城市的归区定下来再申请，一分没动。' };
  }
  var channel = opts.channel == null ? 'offline' : opts.channel;
  if (!_mr340Has(_mr340Channels, channel)) {
    return { ok: false, reason: 'channel', msg: '申请得说清从哪个渠道桶出钱，一分没动。' };
  }
  var amt = Math.round(+opts.amount || 0);
  if (amt < _mr340Params.amountMin || amt > _mr340Params.amountMax) {
    return { ok: false, reason: 'amount', msg: '门店一次申请的本地营销预算得在 ' + _mr340Money(_mr340Params.amountMin) + ' 到 ' + _mr340Money(_mr340Params.amountMax) + ' 之间，一分没动。' };
  }
  if (typeof mktLedgerStoreRequest !== 'function' || !_mr340Ledger()) {
    return { ok: false, reason: 'ledger', msg: '营销活动账还没摆到眼前，门店申请没处记账，先把活动账接上再递，一分没动。' };
  }
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) {
    return { ok: false, reason: 'state', msg: '眼下递不了申请，一分没动。' };
  }
  var acc = _mr340Accounts();
  var apps = _mr340SyncedApps(acc);
  var pendingSame = apps.filter(function (a) {
    return a.storeId === String(store.id) && a.status === '待审批';
  })[0];
  if (pendingSame) {
    return { ok: false, reason: 'pending', msg: String(store.name || '这家店') + '已有一笔 ' + _mr340Money(pendingSame.amount)
      + ' 的申请等审批（' + pendingSame.createdTxt + '递的），先批完或驳回那笔再递新的，一分没动。' };
  }
  if (apps.length >= _mr340Params.appCap
      && !apps.some(function (a) { return a.status === '已驳回'; })) {
    return { ok: false, reason: 'full', msg: '门店申请台账已经记满了，前面待审批和已批准的都还没结清，先处理完再递新的，一分没动。' };
  }
  var reason = String(opts.reason || '').slice(0, 200);
  /* 先在活动账记申请，记成才落本卡台账；记不成零副作用 */
  var lr = null;
  try {
    lr = mktLedgerStoreRequest({ storeId: store.id, channel: channel, amount: amt, reason: reason });
  } catch (e) { lr = null; }
  if (!lr || !lr.ok || !lr.request) {
    return { ok: false, reason: (lr && lr.reason) || 'ledger',
      msg: (lr && lr.msg) || '这笔申请没递成，一分没动，稍后再递。' };
  }
  var st = _mr340Ensure();
  if (st.apps.length >= _mr340Params.appCap) {
    for (var i = 0; i < st.apps.length; i++) {
      if (st.apps[i].status === '已驳回') { st.apps.splice(i, 1); break; }
    }
  }
  st.seq++;
  var app = {
    id: 'mr340-' + st.seq, storeId: String(store.id),
    storeName: String(store.name || '未命名门店'),
    city: String(store.city || ''), regionId: def.id, channel: channel,
    amount: amt, reason: reason, status: '待审批',
    ledgerRequestId: lr.request.id, createdDay: _mr340Day(), decidedDay: 0,
  };
  st.apps.push(app);
  var reg = acc.regionById[def.id];
  var text = app.storeName + '（' + app.city + '，归' + def.name + '）' + _mr340Date(_mr340Day())
    + '申请 ' + _mr340Money(amt) + ' 本地营销预算，从' + _mr340Channels[channel] + '桶出'
    + (reason ? '（' + reason + '）' : '')
    + '，等审批。' + def.name + '额度 ' + _mr340Money(reg.quota)
    + '，眼下还能用 ' + _mr340Money(Math.max(0, reg.free)) + '，批下来才占得住。';
  _mr340Log(st, _mr340Day(), text);
  _mr340Msg = '✔ ' + text;
  var out = _mr340SyncedApps(_mr340Accounts()).filter(function (a) { return a.id === app.id; })[0] || app;
  return { ok: true, app: out, msg: _mr340Msg };
}
function mktRegionDecide(appId, opts) {
  opts = _mr340Opts(opts);
  var acc = _mr340Accounts();
  var app = _mr340SyncedApps(acc).filter(function (a) { return a.id === String(appId); })[0];
  if (!app) return { ok: false, reason: 'none', msg: '没找着这笔门店申请，先看申请台账再定，一分没动。' };
  if (!acc.ledgerPresent || typeof mktLedgerDecideStoreRequest !== 'function') {
    return { ok: false, reason: 'ledger', msg: '营销活动账还没摆到眼前，这笔申请占没占桶无从核对，先把活动账接上再批，一分没动。' };
  }
  if (!app.ledgerFound) {
    return { ok: false, reason: 'ledger', msg: '营销活动账上没找着' + app.storeName + '这笔申请的记账，先核对活动账再定，一分没动。' };
  }
  /* 两本账对不上不批：台账金额/渠道/门店与活动账记的那笔须一致，
   * 免得照小额过区域额度、真占桶时占走大额 */
  if (app.ledgerAmount !== app.amount || app.ledgerChannel !== app.channel
      || app.ledgerStoreId !== String(app.storeId)) {
    return { ok: false, reason: 'ledger', msg: app.storeName
      + '这笔申请在区域台账与营销活动账上对不上（金额、渠道或门店不一致），'
      + '先把两本账核对清楚再定，一分没动。' };
  }
  if (app.status !== '待审批') {
    return { ok: false, reason: 'status', msg: '这笔申请已经' + app.status + '了，不能再改，一分没动。' };
  }
  var def = _mr340RegionDef(app.regionId);
  var reg = acc.regionById[app.regionId];
  if (opts.approve !== false) {
    if (!acc.funded) {
      return { ok: false, reason: 'ledger', msg: '营销活动账上还没定总池、分渠道桶，这笔申请先挂着，预算定下来再批，一分没动。' };
    }
    if (acc.overAllocated) {
      return { ok: false, reason: 'pool', msg: '六大区额度合计 ' + _mr340Money(acc.quotaSum) + ' 已超过渠道桶合计 ' + _mr340Money(acc.bucketSum)
        + '，先把区域额度收回渠道桶之内再批申请，一分没动。' };
    }
    if (reg.free < app.amount) {
      return { ok: false, reason: 'quota', msg: def.name + '额度 ' + _mr340Money(reg.quota) + '，已被占住 ' + _mr340Money(reg.committed)
        + '，还能用 ' + _mr340Money(Math.max(0, reg.free)) + '，批不下 ' + _mr340Money(app.amount)
        + '；申请先挂着，把' + def.name + '额度调大或等别区的额度腾过来再批，一分没动。' };
    }
    var ch = acc.channels.filter(function (c) { return c.channel === app.channel; })[0];
    var chFree = ch ? Math.round(+ch.free || 0) : 0;
    if (chFree < app.amount) {
      return { ok: false, reason: 'budget', msg: _mr340Channels[app.channel] + '桶还能用 ' + _mr340Money(Math.max(0, chFree))
        + '，批不下 ' + _mr340Money(app.amount) + '；申请先挂着，桶里腾出钱再批，一分没动。' };
    }
  }
  /* 真占额度只经活动账那一处：批下来圈住渠道桶，驳回
   * 一分不占；办不成活动账那边零副作用，这边也不记。 */
  var lr = null;
  try {
    lr = mktLedgerDecideStoreRequest(app.ledgerRequestId, { approve: opts.approve !== false });
  } catch (e) { lr = null; }
  if (!lr || !lr.ok) {
    return { ok: false, reason: (lr && lr.reason) || 'ledger',
      msg: (lr && lr.msg) || '这笔申请没办成，一分没动，稍后再定。' };
  }
  var st = _mr340Ensure();
  var rec = st.apps.filter(function (a) { return a.id === app.id; })[0];
  if (rec) {
    rec.status = opts.approve === false ? '已驳回' : '已批准';
    rec.decidedDay = _mr340Day();
  }
  var text = opts.approve === false
    ? '老板' + _mr340Date(_mr340Day()) + '驳回了' + app.storeName + '申请的 ' + _mr340Money(app.amount)
      + ' 本地营销预算，' + def.name + '额度与' + _mr340Channels[app.channel] + '桶一分没占。'
    : '老板' + _mr340Date(_mr340Day()) + '批准了' + app.storeName + '申请的 ' + _mr340Money(app.amount)
      + ' 本地营销预算，从' + _mr340Channels[app.channel] + '桶里圈住，算在' + def.name + '额度里。'
      + '店里立项活动时挂这笔额度，办完结算走营销活动账，没花完的退回桶里。';
  _mr340Log(st, _mr340Day(), text);
  _mr340Msg = '✔ ' + text;
  var out = _mr340SyncedApps(_mr340Accounts()).filter(function (a) { return a.id === app.id; })[0] || app;
  return { ok: true, app: out, msg: _mr340Msg };
}

/* ---------- 界面：品牌营销中心一张卡 ---------- */
function _mr340Line(text) {
  return '<div style="font-size:11.5px;font-weight:700;line-height:1.8">' + _mr340Esc(text) + '</div>';
}
function _mr340MutLine(text) {
  return '<div style="font-size:11.5px;color:var(--mut);font-weight:700;line-height:1.8">' + _mr340Esc(text) + '</div>';
}
function mktRegionCardHTML() {
  var v = mktRegionView();
  var msg = _mr340Msg;
  _mr340Msg = '';
  var btnStyle = 'min-height:44px;padding:10px 14px;margin:4px 6px 4px 0;border-radius:10px;border:1px solid var(--line,#888)';
  var fieldStyle = 'min-height:44px;padding:8px 10px;margin:4px 6px 4px 0;border-radius:10px;border:1px solid var(--line,#888);background:transparent;color:inherit;font-weight:700';
  var boxStyle = 'border:1px solid var(--line,rgba(128,128,128,.35));border-radius:10px;padding:9px 11px;margin-top:9px;background:rgba(128,160,200,.05)';
  var kpi = function (label, val, sub) {
    return '<div style="flex:1;min-width:120px"><div style="font-size:11.5px;color:var(--mut);font-weight:700">' + _mr340Esc(label) + '</div>'
      + '<div style="font-size:17px;font-weight:800">' + _mr340Esc(val) + '</div>'
      + '<div style="font-size:11px;color:var(--mut);font-weight:700">' + _mr340Esc(sub) + '</div></div>';
  };
  var kpis = mktRegionKpis().map(function (r) { return kpi(r[0], r[1], r[2]); }).join('');
  var ledgerNote = !v.ledgerPresent
    ? '▲ 营销活动账还没摆到眼前，总池与渠道桶暂缺，区域额度与门店申请先办不了。'
    : !v.funded
      ? '▲ 营销活动账上还没定总池、分渠道桶，先在活动账把预算定下来，六大区额度才分得出来。'
      : '集团营销总池 ' + _mr340Money(v.pool) + '，渠道桶合计 ' + _mr340Money(v.bucketSum)
        + '，六大区额度合计 ' + _mr340Money(v.quotaSum)
        + (v.overAllocated ? '，已超过渠道桶合计，先把区域额度收一收。' : '，没超过渠道桶合计。');
  var regionRows = v.regions.map(function (r) {
    var mark = r.free < 0 ? '▲ ' : r.quota > 0 ? '● ' : '○ ';
    var freeTxt = r.free < 0
      ? '已超支 ' + _mr340Money(-r.free) + '，先把额度补上或取消没办的活动'
      : '还能用 ' + _mr340Money(r.free);
    var pct = r.quota > 0 ? Math.max(0, Math.min(100, Math.round(r.committed / r.quota * 100))) : 0;
    return '<div style="padding:6px 0;border-bottom:1px solid var(--line,rgba(128,128,128,.25))">'
      + _mr340Line(mark + r.name + '：' + r.storeCount + ' 家店'
        + (r.cities.length ? '（' + r.cities.join('、') + '）' : '')
        + '，额度 ' + _mr340Money(r.quota)
        + (r.quotaSet ? '（老板定的）' : '（按门店数分的）')
        + '，' + freeTxt + '。')
      + '<div role="img" aria-label="' + _mr340Esc(r.name) + '额度已用 ' + pct + '%" '
      + 'style="height:10px;border-radius:5px;background:var(--line,rgba(128,128,128,.25));margin:5px 0;overflow:hidden">'
      + '<div style="height:100%;width:' + pct + '%;background:var(--acc,#2e7d5b)"></div></div>'
      + _mr340MutLine('活动占用 ' + _mr340Money(r.reserved) + ' · 已结算花费 ' + _mr340Money(r.spent)
        + ' · 门店额度圈住 ' + _mr340Money(r.grantHeld)
        + (r.pending ? ' · 等审批申请 ' + _mr340Money(r.pending) : '') + '。')
      + '</div>';
  }).join('');
  var unassignedLine = v.unassigned.storeCount
    ? _mr340Line('▲ 未归区：' + v.unassigned.storeCount + ' 家店（' + v.unassigned.cities.join('、')
      + '）还没归进六大区，这几家店的活动占用与花费 ' + _mr340Money(v.unassigned.committed)
      + ' 先单列，区域额度罩不住它们。')
    : '';
  var regionOpts = v.regions.map(function (r) {
    return '<option value="' + _mr340Esc(r.id) + '">' + _mr340Esc(r.name)
      + '（额度 ' + _mr340Money(r.quota) + '）</option>';
  }).join('');
  var storeOpts = v.stores.map(function (s) {
    return '<option value="' + _mr340Esc(s.id) + '">' + _mr340Esc(s.name)
      + '（' + _mr340Esc(s.city) + ' · ' + _mr340Esc(s.regionName) + '）</option>';
  }).join('');
  var channelOpts = Object.keys(_mr340Channels).map(function (k) {
    return '<option value="' + k + '"' + (k === 'offline' ? ' selected' : '') + '>'
      + _mr340Channels[k] + '桶</option>';
  }).join('');
  var appRows = v.apps.slice(0, 12).map(function (a) {
    var mark = a.status === '已批准' ? '● ' : a.status === '已驳回' ? '■ ' : '○ ';
    var btns = a.status === '待审批'
      ? '<div><button class="actBtn" data-mr340-approve="' + _mr340Esc(a.id) + '" style="' + btnStyle + '">批准并占额度 · ' + _mr340Money(a.amount) + '</button>'
        + '<button class="actBtn" data-mr340-reject="' + _mr340Esc(a.id) + '" style="' + btnStyle + '">驳回申请</button></div>'
      : '';
    return '<div style="padding:6px 0;border-bottom:1px solid var(--line,rgba(128,128,128,.25))">'
      + _mr340Line(mark + a.storeName + '（' + a.city + ' · ' + a.regionName + '）申请 '
        + _mr340Money(a.amount) + '，从' + a.channelName + '桶出，' + a.createdTxt + '递的，眼下' + a.status
        + (a.decidedTxt ? '（' + a.decidedTxt + '定的）' : '')
        + (a.reason ? '。缘由：' + a.reason : '。'))
      + btns + '</div>';
  }).join('');
  var logRows = v.log.map(function (x) {
    return '<div style="font-size:11.5px;color:var(--mut);font-weight:700;line-height:1.8">· '
      + _mr340Esc(_mr340Date(x.day)) + ' ' + _mr340Esc(x.text) + '</div>';
  }).join('');
  return '<div class="miniCard glass" id="mktRegionCard" style="margin-bottom:12px"><h4>区域与门店营销预算</h4>'
    + '<div style="display:flex;gap:12px;flex-wrap:wrap;margin:6px 0">' + kpis + '</div>'
    + '<div class="cpNote" style="margin:6px 0">营销的钱先定集团总池、再分渠道桶，然后分到六大区，门店办本地活动再向所在大区申请。'
    + '调区域额度只调分配、不扣现金，真花钱在活动结算时走营销活动账；哪一层不够都批不下去，钱一分不动。</div>'
    + (msg ? '<div role="status" aria-live="polite" style="font-size:12px;font-weight:800;line-height:1.8;margin:6px 0;border-left:3px solid var(--gold,#F09A1F);padding-left:10px">' + _mr340Esc(msg) + '</div>' : '')
    + _mr340MutLine('眼下是' + v.dateTxt + '。')
    + _mr340Line(ledgerNote)
    + '<div style="' + boxStyle + '"><div style="font-size:13px;font-weight:800">六大区额度</div>'
    + _mr340MutLine('没亲手定的大区按门店数分渠道桶合计；老板定过的按定数算。六大区合计不许超过渠道桶合计，想给一区多分，先把别区收回来。')
    + regionRows + unassignedLine
    + '<div><select id="mr340Region" style="' + fieldStyle + '" aria-label="要定额度的大区">' + regionOpts + '</select>'
    + '<input id="mr340Quota" type="number" min="0" step="1000" value="60000" style="' + fieldStyle + 'min-width:140px" aria-label="区域额度金额">'
    + '<button class="actBtn" data-mr340-quota="1" style="' + btnStyle + '">定区域额度 · 只调分配不扣钱</button></div></div>'
    + '<div style="' + boxStyle + '"><div style="font-size:13px;font-weight:800">门店申请本地营销预算</div>'
    + _mr340MutLine('选店、选从哪个渠道桶出钱、定金额，递上去等审批；批下来真占渠道桶，店里立项活动时挂这笔额度，结算走营销活动账。')
    + (v.stores.length
      ? '<div><select id="mr340Store" style="' + fieldStyle + '" aria-label="申请的门店">' + storeOpts + '</select>'
        + '<select id="mr340Channel" style="' + fieldStyle + '" aria-label="出钱的渠道桶">' + channelOpts + '</select>'
        + '<input id="mr340Amount" type="number" min="1000" step="1000" value="20000" style="' + fieldStyle + 'min-width:140px" aria-label="申请金额">'
        + '<input id="mr340Reason" type="text" maxlength="60" placeholder="缘由，如：商圈周年庆" style="' + fieldStyle + 'min-width:180px" aria-label="申请缘由">'
        + '<button class="actBtn" data-mr340-apply="1" style="' + btnStyle + '">门店递申请</button></div>'
      : _mr340Line('○ 眼下还没有门店，开了店才能递本地营销预算申请。'))
    + (appRows || _mr340MutLine('○ 还没门店递过申请。哪家店要办本地活动，先在这里递一笔。'))
    + '</div>'
    + '<div style="' + boxStyle + '"><div style="font-size:13px;font-weight:800">市场对增长的看法</div>'
    + _mr340Line('● ' + v.signal.label + '：' + v.signal.text)
    + _mr340MutLine(v.signal.note)
    + '</div>'
    + (logRows ? '<div style="margin-top:9px">' + logRows + '</div>' : '')
    + '</div>';
}
function _mr340Confirm(text) {
  try { return typeof confirm === 'function' ? !!confirm(text) : false; } catch (e) { return false; }
}
function mktRegionBind(box, redraw) {
  if (!box || !box.querySelectorAll) return;
  var val = function (sel) {
    var el = box.querySelector ? box.querySelector(sel) : null;
    return el ? el.value : '';
  };
  var done = function (r) {
    if (r && !r.ok && r.msg) _mr340Msg = r.msg;
    if (typeof redraw === 'function') redraw();
  };
  box.querySelectorAll('[data-mr340-quota]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      done(mktRegionSetQuota(val('#mr340Region'), +val('#mr340Quota')));
    });
  });
  box.querySelectorAll('[data-mr340-apply]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      done(mktRegionApply({ storeId: val('#mr340Store'), channel: val('#mr340Channel'),
        amount: +val('#mr340Amount'), reason: val('#mr340Reason') }));
    });
  });
  box.querySelectorAll('[data-mr340-approve]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      if (!_mr340Confirm('批准这笔门店申请并占住额度，确认吗？')) return;
      done(mktRegionDecide(btn.getAttribute('data-mr340-approve'), { approve: true }));
    });
  });
  box.querySelectorAll('[data-mr340-reject]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      if (!_mr340Confirm('驳回这笔门店申请，确认吗？')) return;
      done(mktRegionDecide(btn.getAttribute('data-mr340-reject'), { approve: false }));
    });
  });
}
function mktRegionMount(el) {
  if (!el || typeof document === 'undefined' || !document.createElement) return;
  var card = document.createElement('div');
  card.innerHTML = '<div id="mktRegionBox"></div>';
  el.insertBefore(card, el.firstChild);
  var box = card.querySelector('#mktRegionBox');
  if (!box) return;
  var draw = function () { box.innerHTML = mktRegionCardHTML(); mktRegionBind(box, draw); };
  draw();
}
