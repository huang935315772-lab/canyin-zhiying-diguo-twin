/* ================= 并购整合与商誉（sandbox/ma-integrate-ops.js）v3.40 B组 =================
 * 买下来只是开头：举牌持股走到两成、过半控股，或一桩
 * 收购已经交割，集团就得把人、供应链、牌子和账目系统
 * 一样样并到一起。这张卡把每一桩摆成整合台账：四项整
 * 合走到几成，按持股多少、从哪天起算、过了多少日子定
 * 死，不掷骰子；起算日子或买入成本在账上缺了，就明说
 * 暂缺，不编一个数出来。还没有一桩够格的并购时，卡上
 * 明说暂无、摆明门槛，不造假标的。
 * 老板可以亲手推进：选一桩、选一项，真扣整合费，那一
 * 项真涨一截；同一桩十四天内只推进一次，拒绝一律零副
 * 作用（没这桩、项目不对、已经并完、冷却没到、现金不
 * 够、大额那道门没过），一分不动、不落键。
 * 商誉只读摆明：举牌那桩按买入成本里溢价那一截算，收
 * 购交割那桩按成交价高出交割前参考价的那一截算；参考
 * 价缺了商誉就摆暂缺。年度减值测试老板亲手发起，真扣
 * 审计费，一桩一年只测一次；被投公司营收增速与利润率
 * 走弱时计提减值——只把商誉账面调低，不产生一分现金，
 * 也不从现金里再扣一遍；基本面还好就不减值。股价涨了
 * 只是持股市值好看，不给集团加现金，商誉也不跟着涨。
 * 协同兑现二选一，选只摆预估、不进营收账：整合过半后
 * 摆每年约多挣的预估区间，明说还没进集团账。理由是门
 * 店营收与利润各有自己的账，协同若再乘一笔进营收就会
 * 与门店那本账重复算；等集成组指定唯一落账处再接，本
 * 文件不先斩后奏（与举牌控股协同同一规矩）。
 * 状态挂 GAME.state.cross.mainteg340（随全量克隆进存
 * 档，格式仍为 1），懒种子：只看不落键，第一次亲手推
 * 进或发起减值测试才落键；旧档没有这一格照常打开。文
 * 案只写游戏世界里的事（整合、商誉、减值、审计都是市
 * 场与账房里的话），日期一律年月日，金额元记账，按钮
 * 不小于四十四像素，涨跌带▲▼。
 * 集成（集成组）接线点：
 *   - 拼版顺序排在 takeover-ops.js 之后（读举牌持股账
 *     takeoverView）；收购交割账只读 GAME.state.acquire
 *     现账（不调 acqState，免得只看卡就把收购域种子落
 *     下），acquire/acquire.js 前后不限、在场才读得到。
 *   - 界面：资本页举牌收购卡下方挂 maIntegMount(el) 一
 *     行；或摆 maIntegCardHTML() 后 maIntegBind(box,
 *     重画函数)。
 *   - 读档后调 maIntegRestore(存档里的 cross.mainteg340，
 *     旧档传 undefined)——恢复强制覆盖，不传或传
 *     undefined 删掉上一局残留；存档侧随 cross 全量克
 *     隆自动带上这一格，save.js 只需在恢复时把存档值传
 *     进来。无需日界调用：进度与冷却按日子现算。
 *   - 资产负债只读汇总：maIntegSummary() 的 goodwillNet
 *     （商誉账面净额，元）可作附注摆在资产一侧；它已含
 *     在买入成本里，不要再与持股市值相加重复算，减值
 *     只调账面、不动现金，协同预估不进利润表。
 * 入口：maIntegView() 一屏读数、maIntegQuotePush(桩,
 * 项目) 推进报价、maIntegPush(桩, 项目, opts) 亲手推
 * 进、maIntegQuoteTest(桩) 减值测试报价、maIntegImpairTest
 * (桩, opts) 发起年度减值测试、maIntegSummary() 商誉汇
 * 总、maIntegKpis() 四个读数。桩的编号：举牌那桩是
 * 'tk:股票代码'，收购交割那桩是 'acq:交易编号'，照
 * maIntegView().deals 里的 key 传。 */
var _miParams = {
  stakeThresholdPct: 20,   /* 举牌持股到两成进整合台账（有重大影响） */
  controlPct: 50,          /* 过半控股 */
  pushBoost: 8,            /* 亲手推进一次，那一项涨八个百分点 */
  pushCooldownDays: 14,    /* 同一桩十四天内只推进一次 */
  testCooldownDays: 365,   /* 年度减值测试，一桩一年只测一次 */
  synergyLowRevRate: 0.001,  /* 协同预估区间下限：对方营收的 0.1% 再乘持股 */
  synergyHighRevRate: 0.003, /* 协同预估区间上限：对方营收的 0.3% 再乘持股 */
  synergyGatePct: 50,      /* 整合过半才摆协同预估 */
  pushFeeFloor: 10000, pushFeeCap: 300000,
  auditFeeFloor: 12000, auditFeeCap: 200000,
  moneyCap: 2000000000000, /* 商誉与减值清洗上限（元） */
  logCap: 40,
};
/* 四项整合各自要并多久（控股时从起算日到并完的日子）：
 * 账目系统最快，牌子最慢。持股没过半时并不到底，上限
 * 按持股走（两成持股至多并到四成），亲手推进能突破这
 * 个自然上限，但并完仍以百分之百为顶。 */
var _miDims = [
  { id: 'people', name: '人员', spanDays: 180, txt: '团队留任、岗位与薪酬对齐' },
  { id: 'supply', name: '供应链', spanDays: 240, txt: '采购、仓配与供应商并到一处' },
  { id: 'brand', name: '品牌', spanDays: 300, txt: '招牌、会员与口碑慢慢靠拢' },
  { id: 'system', name: '系统', spanDays: 150, txt: '账目、收银与报表接到一起' },
];
var _miMsg = '';
function _miNum(v, lo, hi, dft) {
  var n = +v;
  if (!isFinite(n)) return dft;
  return Math.max(lo, Math.min(hi, n));
}
function _miClamp(v, lo, hi) {
  var n = +v;
  if (!isFinite(n)) return lo;
  return Math.max(lo, Math.min(hi, n));
}
function _miRound(v, digits) {
  var p = Math.pow(10, digits == null ? 2 : digits);
  return Math.round(v * p) / p;
}
function _miBadId(id) {
  return id == null || id === '' || id === '__proto__' || id === 'constructor' || id === 'prototype';
}
function _miDay() {
  try { return Math.floor(GAME.state.time.day); } catch (e) {}
  try { return (typeof gDay !== 'undefined' && isFinite(+gDay)) ? Math.floor(+gDay) : 214; } catch (e) { return 214; }
}
function _miDate(day) {
  try { if (typeof fmtDate === 'function') return fmtDate(day); } catch (e) {}
  var dt = new Date(2026, 4, 4 + (Math.floor(day) - 1));
  return dt.getFullYear() + '年' + (dt.getMonth() + 1) + '月' + dt.getDate() + '日';
}
function _miMoney(n) {
  var v = Math.round(+n || 0);
  return (v < 0 ? '-¥' : '¥') + Math.abs(v).toLocaleString('zh-CN');
}
function _miMoneyShort(n) {
  var v = +n || 0;
  if (Math.abs(v) >= 100000000) return '约 ¥' + _miRound(v / 100000000, 2).toLocaleString('zh-CN') + ' 亿元';
  if (Math.abs(v) >= 10000) return '约 ¥' + _miRound(v / 10000, 1).toLocaleString('zh-CN') + ' 万元';
  return _miMoney(v);
}
function _miEsc(s) {
  return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;')
    .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
function _miOpts(opts) {
  return (opts && typeof opts === 'object' && !Array.isArray(opts)) ? opts : {};
}
function _miCash() {
  try { return (typeof GAME !== 'undefined' && GAME.state && GAME.state.money) ? (+GAME.state.money.cash || 0) : null; } catch (e) { return null; }
}
function _miDim(id) {
  for (var i = 0; i < _miDims.length; i++) if (_miDims[i].id === id) return _miDims[i];
  return null;
}

/* ---------- 状态：懒种子只看不落键、坏档清洗 ---------- */
function _miHasState() {
  try {
    return !!(typeof GAME !== 'undefined' && GAME.state && GAME.state.cross
      && GAME.state.cross.mainteg340
      && typeof GAME.state.cross.mainteg340 === 'object'
      && !Array.isArray(GAME.state.cross.mainteg340));
  } catch (e) { return false; }
}
function _miBlank(today) {
  return { v: 1, engagedDay: today, deals: {},
    stats: { pushes: 0, pushSpent: 0, tests: 0, auditSpent: 0, impairTotal: 0 }, log: [] };
}
function _miKeyOk(key) {
  return typeof key === 'string'
    && (/^tk:\d{6}\.(SH|SZ)$/.test(key) || /^acq:[A-Za-z0-9_-]{1,40}$/.test(key));
}
function _miCleanDeal(raw, today) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  var srcBoost = (raw.boost && typeof raw.boost === 'object' && !Array.isArray(raw.boost))
    ? raw.boost : {};
  var boost = {};
  _miDims.forEach(function (d) {
    boost[d.id] = Math.round(_miNum(srcBoost[d.id], 0, 100, 0));
  });
  var out = {
    boost: boost,
    lastPushDay: Math.min(today, Math.round(_miNum(raw.lastPushDay, 0, 100000, 0))),
    impairAccum: Math.round(_miNum(raw.impairAccum, 0, _miParams.moneyCap, 0)),
    lastTestDay: Math.min(today, Math.round(_miNum(raw.lastTestDay, 0, 100000, 0))),
    lastImpairDay: Math.min(today, Math.round(_miNum(raw.lastImpairDay, 0, 100000, 0))),
    tests: Math.round(_miNum(raw.tests, 0, 1000, 0)),
  };
  var anyBoost = _miDims.some(function (d) { return boost[d.id] > 0; });
  if (!anyBoost && !out.impairAccum && !out.tests && !out.lastPushDay) return null;
  return out;
}
function _miClean(st) {
  if (!st || typeof st !== 'object' || Array.isArray(st)) return null;
  var today = _miDay();
  var out = _miBlank(Math.min(today, Math.round(_miNum(st.engagedDay, 0, 100000, 0))));
  var src = (st.deals && typeof st.deals === 'object' && !Array.isArray(st.deals)) ? st.deals : {};
  /* 先认桩号再数上限：无效桩号排前面不挤掉真桩的记录 */
  Object.keys(src).slice(0, 400).filter(_miKeyOk).slice(0, 60).forEach(function (key) {
    var row = _miCleanDeal(src[key], today);
    if (row) out.deals[key] = row;
  });
  var stats = (st.stats && typeof st.stats === 'object' && !Array.isArray(st.stats)) ? st.stats : {};
  /* 从没亲手推进/测过（统计为零）却自报进度与减值的坏档不认 */
  if (!(+stats.pushes > 0)) {
    Object.keys(out.deals).forEach(function (k) {
      _miDims.forEach(function (d) { out.deals[k].boost[d.id] = 0; });
    });
  }
  if (!(+stats.tests > 0)) {
    Object.keys(out.deals).forEach(function (k) { out.deals[k].impairAccum = 0; });
  }
  out.stats = {
    pushes: Math.round(_miNum(stats.pushes, 0, 100000, 0)),
    pushSpent: Math.round(_miNum(stats.pushSpent, 0, _miParams.moneyCap, 0)),
    tests: Math.round(_miNum(stats.tests, 0, 100000, 0)),
    auditSpent: Math.round(_miNum(stats.auditSpent, 0, _miParams.moneyCap, 0)),
    impairTotal: Math.round(_miNum(stats.impairTotal, 0, _miParams.moneyCap, 0)),
  };
  out.log = (Array.isArray(st.log) ? st.log : [])
    .filter(function (x) { return x && typeof x === 'object' && x.text; })
    .slice(0, _miParams.logCap).map(function (x) {
      return { day: Math.round(_miNum(x.day, 0, 100000, 0)), text: String(x.text).slice(0, 360) };
    });
  return out;
}
/* 只看不落键：清洗的是副本，原账一个字不动。 */
function _miPeek() {
  if (!_miHasState()) return null;
  try { return _miClean(JSON.parse(JSON.stringify(GAME.state.cross.mainteg340))); } catch (e) { return null; }
}
function _miEnsure() {
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return null;
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object' || Array.isArray(GAME.state.cross)) {
    GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  if (!_miHasState()) GAME.state.cross.mainteg340 = _miBlank(_miDay());
  var cleaned = _miClean(GAME.state.cross.mainteg340);
  GAME.state.cross.mainteg340 = cleaned;
  return cleaned;
}
/* 读档后以存档为准、强制覆盖：传存档里的 mainteg340，
 * 旧档传 undefined 删掉残留；上一局卡上的话一并清掉。 */
function maIntegRestore(saved) {
  if (arguments.length === 0) return _miPeek();
  _miMsg = '';
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return null;
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object' || Array.isArray(GAME.state.cross)) {
    GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  var cleaned = (saved && typeof saved === 'object' && !Array.isArray(saved))
    ? _miClean(JSON.parse(JSON.stringify(saved))) : null;
  if (cleaned) GAME.state.cross.mainteg340 = cleaned;
  else delete GAME.state.cross.mainteg340;
  return _miPeek();
}
function _miLog(st, day, text) {
  st.log.unshift({ day: day, text: text });
  if (st.log.length > _miParams.logCap) st.log.length = _miParams.logCap;
  try { if (typeof feedAdd === 'function') feedAdd('资本市场', '并购整合', text, '经营'); } catch (e) {}
}
function _miRow(st, key) {
  if (!st || !st.deals) return null;
  return st.deals[key] || null;
}
function _miEnsureRow(st, key) {
  return st.deals[key] || (st.deals[key] = {
    boost: { people: 0, supply: 0, brand: 0, system: 0 },
    lastPushDay: 0, impairAccum: 0, lastTestDay: 0, lastImpairDay: 0, tests: 0,
  });
}

/* ---------- 整合台账：读现有收购/举牌账（只读，不落键） ---------- */
/* 举牌那几桩：持股到两成或已控股的同业。商誉按买入成本
 * 里溢价那一截算——发过要约的按要约溢价，没发过的按大
 * 宗溢价；成本账缺了（持股全在同业投资小额账里）商誉
 * 摆暂缺，不编。 */
function _miTakeoverDeals(today) {
  if (typeof takeoverView !== 'function') return [];
  var v = null;
  try { v = takeoverView(today); } catch (e) { return []; }
  if (!v || !Array.isArray(v.rows)) return [];
  return v.rows.filter(function (r) {
    return r && (r.controlled || r.stakePct >= _miParams.stakeThresholdPct);
  }).map(function (r) {
    var disclosed20 = null;
    (r.ladder || []).forEach(function (l) {
      if (l.pct >= _miParams.stakeThresholdPct && l.disclosedDay && !disclosed20) {
        disclosed20 = l.disclosedDay;
      }
    });
    var startDay = r.controlledDay || disclosed20 || r.lastOfferDay || r.lastBlockDay || null;
    startDay = startDay ? Math.round(_miNum(startDay, 0, 100000, 0)) : null;
    var premiumPct = (r.lastOffer && r.lastOffer.premiumPct > 0)
      ? r.lastOffer.premiumPct : r.blockPremiumPct;
    premiumPct = premiumPct > 0 ? _miNum(premiumPct, 0, 1000, 0) : null;
    var blockCost = r.blockCost > 0
      ? Math.round(_miNum(r.blockCost, 0, _miParams.moneyCap, 0)) : null;
    var goodwillGross = (blockCost > 0 && premiumPct > 0)
      ? Math.round(blockCost * premiumPct / (100 + premiumPct)) : null;
    return {
      key: 'tk:' + r.sym, source: 'takeover', sourceTxt: '举牌持股',
      name: r.name, sectorName: r.sectorName, kind: r.kind,
      stakePct: _miNum(r.stakePct, 0, 100, 0), controlled: !!r.controlled,
      startDay: startDay, cost: blockCost,
      premiumPct: premiumPct,
      goodwillGross: goodwillGross,
      goodwillTxt: goodwillGross == null
        ? '买入成本账暂缺，商誉先摆暂缺，不编数。'
        : '按买入成本 ' + _miMoneyShort(blockCost) + ' 里溢价 '
          + _miRound(premiumPct, 1) + '% 那一截算。',
      revYi: r.revYi > 0 ? _miNum(r.revYi, 0, 100000, 0) : null,
      growthPct: isFinite(+r.growthPct) && r.growthPct != null
        ? _miNum(r.growthPct, -100, 1000, 0) : null,
      marginPct: isFinite(+r.marginPct) && r.marginPct != null
        ? _miNum(r.marginPct, -100, 100, 0) : null,
      changePct: r.changePct, blockValue: r.blockValue,
      floatPnl: r.blockFloatPnl,
    };
  });
}
/* 收购交割那几桩：只读收购域现账，不调它的种子函数，
 * 只看卡不会把收购域落下。商誉按成交价高出交割前参考
 * 价中间值的那一截算；参考价缺了摆暂缺。基本面读标的
 * 快照的营收与利润，增速账上没有就摆暂缺。 */
function _miAcquireDeals() {
  var acq = null;
  try {
    acq = (typeof GAME !== 'undefined' && GAME.state) ? GAME.state.acquire : null;
  } catch (e) { acq = null; }
  if (!acq || typeof acq !== 'object' || Array.isArray(acq) || !Array.isArray(acq.deals)) return [];
  var holdings = Array.isArray(acq.holdings) ? acq.holdings : [];
  return acq.deals.filter(function (d) {
    return d && typeof d === 'object' && d.stage === '已交割' && !_miBadId(d.id);
  }).map(function (d) {
    var holding = null;
    holdings.forEach(function (h) { if (h && h.dealId === d.id) holding = h; });
    var snap = (d.brandSnapshot && typeof d.brandSnapshot === 'object') ? d.brandSnapshot : null;
    var name = d.targetName || (snap && snap.name) || String(d.targetRef || d.id);
    var cost = +d.priceC > 0
      ? Math.round(_miNum(+d.priceC / 100, 0, _miParams.moneyCap, 0)) : null;
    var refMid = null;
    if (Array.isArray(d.refRangeC) && +d.refRangeC[0] > 0 && +d.refRangeC[1] > 0) {
      refMid = Math.round(_miNum((+d.refRangeC[0] + +d.refRangeC[1]) / 2 / 100,
        0, _miParams.moneyCap, 0));
    }
    var goodwillGross = (cost != null && refMid != null)
      ? Math.max(0, cost - refMid) : null;
    var revYi = (snap && +snap.trueRevC > 0)
      ? _miRound(_miNum(+snap.trueRevC / 10000000000, 0, 100000, 0), 2) : null;
    var marginPct = (snap && +snap.trueRevC > 0 && isFinite(+snap.trueEbitdaC))
      ? _miRound(_miNum(+snap.trueEbitdaC / +snap.trueRevC * 100, -100, 100, 0), 1) : null;
    return {
      key: 'acq:' + d.id, source: 'acquire', sourceTxt: '收购交割',
      name: String(name).slice(0, 40), sectorName: '餐饮门店', kind: d.outcome || '已交割',
      stakePct: 100, controlled: true,
      startDay: (holding && +holding.integStartDay > 0)
        ? Math.round(+holding.integStartDay)
        : (+d.closedDay > 0 ? Math.round(+d.closedDay) : null),
      cost: cost, premiumPct: (cost != null && refMid > 0)
        ? _miRound((cost / refMid - 1) * 100, 1) : null,
      goodwillGross: goodwillGross,
      goodwillTxt: goodwillGross == null
        ? '交割前参考价账暂缺，商誉先摆暂缺，不编数。'
        : '按成交价 ' + _miMoneyShort(cost) + ' 高出交割前参考价 '
          + _miMoneyShort(refMid) + ' 的那一截算。',
      revYi: revYi, growthPct: null, marginPct: marginPct,
      changePct: null, blockValue: null, floatPnl: null,
    };
  });
}
/* 一桩的整合全貌：四项进度由持股、起算日子与亲手推进
 * 定死。起算日子缺了，自然进度摆暂缺、只计亲手推进的
 * 那一截，明说不编。 */
function _miDealView(deal, st, today) {
  var row = _miRow(st, deal.key);
  var days = deal.startDay ? Math.max(0, today - deal.startDay) : null;
  var cap = deal.controlled ? 100
    : Math.min(90, Math.round(deal.stakePct) + 20);
  var dims = _miDims.map(function (d) {
    var boost = row ? row.boost[d.id] : 0;
    var natural = days == null ? null
      : Math.min(cap, Math.floor(days / d.spanDays * 100));
    var pct = Math.min(100, (natural || 0) + boost);
    return { id: d.id, name: d.name, txt: d.txt, pct: pct,
      naturalPct: natural, boost: boost, done: pct >= 100 };
  });
  var overall = Math.round(dims.reduce(function (s, d) { return s + d.pct; }, 0) / dims.length);
  var impairAccum = row ? row.impairAccum : 0;
  var goodwillNet = deal.goodwillGross == null ? null
    : Math.max(0, deal.goodwillGross - impairAccum);
  var synergy = null;
  if (overall >= _miParams.synergyGatePct && deal.revYi > 0) {
    var stakeFactor = Math.min(1, deal.stakePct / 100);
    var revYuan = deal.revYi * 100000000;
    synergy = {
      lowAnnual: Math.round(revYuan * _miParams.synergyLowRevRate * stakeFactor),
      highAnnual: Math.round(revYuan * _miParams.synergyHighRevRate * stakeFactor),
      appliedToLedger: false,
      txt: '整合已过半，协同预估每年约多挣 ' + _miMoneyShort(Math.round(revYuan * _miParams.synergyLowRevRate * stakeFactor))
        + ' 到 ' + _miMoneyShort(Math.round(revYuan * _miParams.synergyHighRevRate * stakeFactor))
        + '，只是预估、还没进集团账，不会直接给集团加钱，免得与门店营收重复算。',
    };
  }
  return {
    key: deal.key, source: deal.source, sourceTxt: deal.sourceTxt,
    name: deal.name, sectorName: deal.sectorName, kind: deal.kind,
    stakePct: _miRound(deal.stakePct, 2), controlled: deal.controlled,
    startDay: deal.startDay,
    startTxt: deal.startDay ? _miDate(deal.startDay) : '起算日子暂缺',
    days: days, dims: dims, overallPct: overall,
    progressTxt: days == null
      ? '起算日子暂缺，自然整合进度先摆暂缺，下面只计老板亲手推进的那一截。'
      : '从' + _miDate(deal.startDay) + '起算，整合已走 ' + overall + '%。',
    cost: deal.cost, premiumPct: deal.premiumPct,
    goodwillGross: deal.goodwillGross, goodwillTxt: deal.goodwillTxt,
    impairAccum: deal.goodwillGross == null ? impairAccum
      : Math.min(impairAccum, deal.goodwillGross),
    goodwillNet: goodwillNet,
    revYi: deal.revYi, growthPct: deal.growthPct, marginPct: deal.marginPct,
    changePct: deal.changePct, blockValue: deal.blockValue, floatPnl: deal.floatPnl,
    synergy: synergy,
    lastPushDay: row ? row.lastPushDay : 0,
    pushCooldown: !!(row && row.lastPushDay
      && today - row.lastPushDay < _miParams.pushCooldownDays),
    pushCooldownUntilDay: row && row.lastPushDay
      ? row.lastPushDay + _miParams.pushCooldownDays : 0,
    lastTestDay: row ? row.lastTestDay : 0,
    lastTestTxt: row && row.lastTestDay ? _miDate(row.lastTestDay) : null,
    lastImpairDay: row ? row.lastImpairDay : 0,
    tests: row ? row.tests : 0,
    testCooldown: !!(row && row.lastTestDay
      && today - row.lastTestDay < _miParams.testCooldownDays),
    testCooldownUntilDay: row && row.lastTestDay
      ? row.lastTestDay + _miParams.testCooldownDays : 0,
  };
}
function _miDeals(today, st) {
  /* 同一桩只进一遍账（重复记录不双计商誉）；起算日在未来的
   * 还没交割/没走到那一步，不提前进台账、不能提前花整合费 */
  var seen = Object.create(null);
  return _miTakeoverDeals(today).concat(_miAcquireDeals())
    .filter(function (d) {
      if (!d || seen[d.key]) return false;
      if (d.startDay && d.startDay > today) return false;
      seen[d.key] = true;
      return true;
    })
    .map(function (d) { return _miDealView(d, st, today); })
    .sort(function (a, b) { return b.stakePct - a.stakePct; });
}
function maIntegView(day) {
  var today = (day == null) ? _miDay()
    : Math.round(_miNum(day, 1, 100000, _miDay()));
  var st = _miPeek();
  var deals = _miDeals(today, st);
  var known = deals.filter(function (d) { return d.goodwillNet != null; });
  return {
    today: today, dateTxt: _miDate(today), engaged: !!st, cash: _miCash(),
    deals: deals, dealCount: deals.length,
    controlledCount: deals.filter(function (d) { return d.controlled; }).length,
    avgOverallPct: deals.length
      ? Math.round(deals.reduce(function (s, d) { return s + d.overallPct; }, 0) / deals.length) : 0,
    goodwillGross: known.reduce(function (s, d) { return s + d.goodwillGross; }, 0),
    goodwillNet: known.reduce(function (s, d) { return s + d.goodwillNet; }, 0),
    goodwillUnknownCount: deals.length - known.length,
    impairAccum: deals.reduce(function (s, d) { return s + d.impairAccum; }, 0),
    synergyLowAnnual: deals.reduce(function (s, d) {
      return s + (d.synergy ? d.synergy.lowAnnual : 0);
    }, 0),
    synergyHighAnnual: deals.reduce(function (s, d) {
      return s + (d.synergy ? d.synergy.highAnnual : 0);
    }, 0),
    synergyAppliedToLedger: false,
    thresholdTxt: '举牌持股走到 ' + _miParams.stakeThresholdPct
      + '%、过半控股，或一桩收购已经交割，就进这本整合台账。',
    stats: st ? st.stats
      : { pushes: 0, pushSpent: 0, tests: 0, auditSpent: 0, impairTotal: 0 },
    log: st ? st.log.slice(0, 6) : [],
  };
}
/* 商誉只读汇总接线口：净额作附注，已含在买入成本里，
 * 不要与持股市值相加；减值只调账面，协同预估不进账。 */
function maIntegSummary() {
  var v = maIntegView();
  return {
    dealCount: v.dealCount, controlledCount: v.controlledCount,
    avgOverallPct: v.avgOverallPct,
    goodwillGross: v.goodwillGross, goodwillNet: v.goodwillNet,
    goodwillUnknownCount: v.goodwillUnknownCount,
    impairAccum: v.impairAccum,
    synergyLowAnnual: v.synergyLowAnnual, synergyHighAnnual: v.synergyHighAnnual,
    synergyAppliedToLedger: false,
  };
}
function maIntegKpis() {
  var v = maIntegView();
  return [
    ['整合台账', v.dealCount ? v.dealCount + ' 桩' : '暂无并购标的',
      v.dealCount ? '控股 ' + v.controlledCount + ' 桩，平均整合 ' + v.avgOverallPct + '%'
        : '持股到两成或收购交割后进账'],
    ['商誉账面', v.dealCount ? _miMoneyShort(v.goodwillNet) : '还没有',
      v.goodwillUnknownCount
        ? v.goodwillUnknownCount + ' 桩账暂缺，只摆暂缺不编数'
        : '按买入溢价那一截算，只读摆明'],
    ['累计减值', v.impairAccum ? '▼ ' + _miMoneyShort(v.impairAccum) : '还没有减值',
      '只调账面，不产生现金'],
    ['协同预估', v.synergyHighAnnual
      ? '每年 ' + _miMoneyShort(v.synergyLowAnnual) + ' 到 ' + _miMoneyShort(v.synergyHighAnnual)
      : '整合过半后才摆',
      '只是预估，还没进集团账'],
  ];
}

/* ---------- 付钱与大事门：集团现金一处真扣 ---------- */
function _miSpend(amount, why, refId) {
  try {
    return !!(typeof GAME !== 'undefined' && GAME.mut && GAME.mut.money
      && typeof GAME.mut.money.spend === 'function'
      && GAME.mut.money.spend(amount, why,
        { acct: 'misc', bizRef: { type: 'mainteg340', id: String(refId || '') }, memo: why }));
  } catch (e) { return false; }
}
function _miGate(amount, opts, what) {
  if (typeof governanceMajorExecuteGate !== 'function') return null;
  var gate = null;
  try { gate = governanceMajorExecuteGate('invest', amount, opts, { boardCheck: true, boardConsume: true }); }
  catch (e) {
    return { ok: false, reason: 'gate', cost: amount,
      msg: '老板那边还没核对清楚，' + what + '先放一放，核对完再办，钱一分没动。' };
  }
  if (!gate) return null;
  return {
    ok: false, reason: 'gate', cost: amount,
    needFounderConfirm: !!gate.needFounderConfirm,
    founderMustDecide: !!gate.founderMustDecide,
    blockedBy: gate.blockedBy || [],
    msg: (gate.reason || '这件大事须你亲手拍板') + '。' + what + '要花 '
      + _miMoneyShort(amount) + '，没确认之前一分钱不动。',
  };
}
function _miGateRollback(opts) {
  try { if (typeof governanceMajorGateRollback === 'function') governanceMajorGateRollback(opts); } catch (e) {}
}
function _miGateCommit(opts) {
  try { if (typeof governanceMajorGateCommit === 'function') governanceMajorGateCommit(opts); } catch (e) {}
}
function _miFindDeal(key, today, st) {
  if (_miBadId(key) || typeof key !== 'string') return null;
  var found = null;
  _miDeals(today, st).forEach(function (d) { if (d.key === key) found = d; });
  return found;
}
function _miPushFee(deal) {
  var base = deal.source === 'takeover'
    ? 20000 + (deal.revYi > 0 ? deal.revYi * 1500 : 0)
    : 10000 + (deal.cost > 0 ? deal.cost * 0.005 : 0);
  return Math.round(_miClamp(base, _miParams.pushFeeFloor, _miParams.pushFeeCap));
}
function _miAuditFee(deal) {
  var base = 12000 + (deal.goodwillGross > 0 ? deal.goodwillGross * 0.0005 : 0);
  return Math.round(_miClamp(base, _miParams.auditFeeFloor, _miParams.auditFeeCap));
}

/* ---------- 亲手推进整合：真扣整合费，那一项真涨 ---------- */
function maIntegQuotePush(key, dimId, opts) {
  opts = _miOpts(opts);
  if (key && typeof key === 'object') {
    opts = key; dimId = opts.dim; key = opts.key;
  }
  var dim = _miDim(dimId);
  if (!dim) {
    return { ok: false, reason: 'dim',
      msg: '整合项目没选对，人员、供应链、品牌、系统四项里挑一项，一分没动。' };
  }
  var today = _miDay();
  var deal = _miFindDeal(key, today, _miPeek());
  if (!deal) {
    return { ok: false, reason: 'none',
      msg: '整合台账里没这桩——' + '持股走到两成、过半控股，或收购交割后才进账，一分没动。' };
  }
  var cur = null;
  deal.dims.forEach(function (d) { if (d.id === dim.id) cur = d; });
  var fee = _miPushFee(deal);
  var pctAfter = Math.min(100, cur.pct + _miParams.pushBoost);
  var can = true, reason = '', why = '';
  if (cur.done) {
    can = false; reason = 'done';
    why = deal.name + '的' + dim.name + '已经并完（100%），不用再花钱推进。';
  } else if (deal.pushCooldown) {
    can = false; reason = 'cooldown';
    why = deal.name + '上次推进还在磨合，' + _miDate(deal.pushCooldownUntilDay)
      + '起才能再推进一截。';
  }
  var cash = _miCash();
  if (can && cash != null && cash < fee) {
    can = false; reason = 'cash';
    why = '集团账上现金只有 ' + _miMoneyShort(cash) + '，推进' + deal.name
      + '的' + dim.name + '整合要 ' + _miMoneyShort(fee) + '，先把现金腾出来再推进。';
  }
  return {
    ok: true, can: can, reason: reason, why: why, today: today,
    dateTxt: _miDate(today), key: deal.key, name: deal.name,
    dim: dim.id, dimName: dim.name, fee: fee, cash: cash,
    pctBefore: cur.pct, pctAfter: pctAfter, overallBefore: deal.overallPct,
    cooldownUntilDay: deal.pushCooldownUntilDay,
  };
}
function maIntegPush(key, dimId, opts) {
  opts = _miOpts(opts);
  if (key && typeof key === 'object') {
    opts = key; dimId = opts.dim; key = opts.key;
  }
  var q = maIntegQuotePush(key, dimId, opts);
  if (!q.ok) return q;
  var what = '推进' + q.name + '的' + q.dimName + '整合';
  if (!q.can) return { ok: false, reason: q.reason, cost: q.fee, quote: q, msg: q.why + '一分没动。' };
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) {
    return { ok: false, reason: 'state', cost: q.fee, msg: what + '眼下办不了，钱一分没动。' };
  }
  var blocked = _miGate(q.fee, opts, what);
  if (blocked) { blocked.quote = q; return blocked; }
  var why = '并购整合费：' + q.name + '·' + q.dimName + '整合推进，'
    + _miMoney(q.fee);
  if (!_miSpend(q.fee, why, q.key)) {
    _miGateRollback(opts);
    return { ok: false, reason: 'cash', cost: q.fee, quote: q,
      msg: what + '没办成，钱一分没动，稍后再推进。' };
  }
  _miGateCommit(opts);
  var st = _miEnsure();
  var row = _miEnsureRow(st, q.key);
  row.boost[q.dim] = Math.min(100, row.boost[q.dim] + _miParams.pushBoost);
  row.lastPushDay = q.today;
  st.stats.pushes++;
  st.stats.pushSpent += q.fee;
  var after = _miFindDeal(q.key, q.today, st);
  var curAfter = null;
  if (after) after.dims.forEach(function (d) { if (d.id === q.dim) curAfter = d; });
  var text = '老板亲手推进' + q.name + '的' + q.dimName + '整合：扣集团现金 '
    + _miMoney(q.fee) + '（' + _miMoneyShort(q.fee) + '），' + q.dimName
    + '整合从 ' + q.pctBefore + '% ▲涨到 ' + (curAfter ? curAfter.pct : q.pctAfter)
    + '%，整桩整合走到 ' + (after ? after.overallPct : q.overallBefore) + '%。'
    + _miDate(q.today + _miParams.pushCooldownDays) + '起可再推进这桩一截。'
    + (after && after.synergy ? after.synergy.txt : '');
  _miLog(st, q.today, text);
  _miMsg = '✔ ' + text;
  return { ok: true, key: q.key, name: q.name, dim: q.dim, dimName: q.dimName,
    fee: q.fee, pctBefore: q.pctBefore,
    pctAfter: curAfter ? curAfter.pct : q.pctAfter,
    overallAfter: after ? after.overallPct : null,
    synergy: after ? after.synergy : null, quote: q, msg: '✔ ' + text };
}

/* ---------- 商誉减值：年度测试亲手发起，走弱才计提 ---------- */
/* 基本面走弱定死：增速与利润率都读得到时，增速不到
 * 3%、或利润率不到 4%、或两样都偏低，就算走弱；只读
 * 得到利润率（收购交割那桩）时利润率不到 3% 算走弱；
 * 两样都缺就明说暂缺、测不了，不编。 */
function _miFundamentals(deal) {
  var g = deal.growthPct, m = deal.marginPct;
  if (g == null && m == null) return { known: false, weak: false, ratePct: 0,
    txt: '这桩的营收增速与利润率账暂缺，减值测试先测不了，不编数。' };
  var weak, rate = 0;
  if (g != null && m != null) {
    weak = g < 3 || m < 4 || (g < 6 && m < 7);
    rate = _miClamp(10 + Math.max(0, 3 - g) * 5 + Math.max(0, 6 - m) * 3, 5, 40);
  } else {
    weak = m < 3;
    rate = _miClamp(10 + Math.max(0, 3 - m) * 5, 5, 40);
  }
  var parts = [];
  if (g != null) parts.push('营收增速 ' + (g > 0 ? '▲ +' : g < 0 ? '▼ ' : '● ') + _miRound(g, 1) + '%');
  else parts.push('营收增速暂缺');
  if (m != null) parts.push('利润率 ' + _miRound(m, 1) + '%');
  else parts.push('利润率暂缺');
  return { known: true, weak: weak, ratePct: weak ? Math.round(rate) : 0,
    txt: parts.join('、') + (weak ? '，基本面走弱。' : '，基本面还好。') };
}
function maIntegQuoteTest(key, opts) {
  opts = _miOpts(opts);
  if (key && typeof key === 'object') { opts = key; key = opts.key; }
  var today = _miDay();
  var deal = _miFindDeal(key, today, _miPeek());
  if (!deal) {
    return { ok: false, reason: 'none',
      msg: '整合台账里没这桩——持股走到两成、过半控股，或收购交割后才进账，一分没动。' };
  }
  var fee = _miAuditFee(deal);
  var fund = _miFundamentals(deal);
  var impair = (fund.weak && deal.goodwillNet > 0)
    ? Math.min(deal.goodwillNet, Math.round(deal.goodwillNet * fund.ratePct / 100)) : 0;
  var can = true, reason = '', why = '';
  if (deal.goodwillGross == null) {
    can = false; reason = 'unknown';
    why = deal.name + '的商誉账暂缺（' + deal.goodwillTxt + '）先把买入账补齐再测。';
  } else if (!fund.known) {
    can = false; reason = 'unknown';
    why = deal.name + fund.txt;
  } else if (!(deal.goodwillNet > 0)) {
    can = false; reason = 'done';
    why = deal.name + '的商誉账面已经减到零，不用再测。';
  } else if (deal.testCooldown) {
    can = false; reason = 'cooldown';
    why = deal.name + '今年的减值测试' + _miDate(deal.lastTestDay)
      + '已经做过，' + _miDate(deal.testCooldownUntilDay) + '起再测下一年。';
  }
  var cash = _miCash();
  if (can && cash != null && cash < fee) {
    can = false; reason = 'cash';
    why = '集团账上现金只有 ' + _miMoneyShort(cash) + '，请审计测' + deal.name
      + '的商誉要 ' + _miMoneyShort(fee) + '，先把现金腾出来再测。';
  }
  return {
    ok: true, can: can, reason: reason, why: why, today: today,
    dateTxt: _miDate(today), key: deal.key, name: deal.name,
    fee: fee, cash: cash, weak: fund.weak, ratePct: fund.ratePct,
    fundTxt: fund.txt, goodwillGross: deal.goodwillGross,
    goodwillNetBefore: deal.goodwillNet, impairEst: impair,
    goodwillNetAfter: deal.goodwillNet == null ? null : deal.goodwillNet - impair,
    cooldownUntilDay: deal.testCooldownUntilDay,
  };
}
/* 老板亲手发起年度减值测试：真扣审计费；走弱计提减值
 * 只调商誉账面、不产生现金，基本面好则不减值。 */
function maIntegImpairTest(key, opts) {
  opts = _miOpts(opts);
  if (key && typeof key === 'object') { opts = key; key = opts.key; }
  var q = maIntegQuoteTest(key, opts);
  if (!q.ok) return q;
  var what = '测' + q.name + '的商誉减值';
  if (!q.can) return { ok: false, reason: q.reason, cost: q.fee, quote: q, msg: q.why + '一分没动。' };
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) {
    return { ok: false, reason: 'state', cost: q.fee, msg: what + '眼下办不了，钱一分没动。' };
  }
  var blocked = _miGate(q.fee, opts, what);
  if (blocked) { blocked.quote = q; return blocked; }
  var why = '商誉减值测试审计费：' + q.name + '，' + _miMoney(q.fee);
  if (!_miSpend(q.fee, why, q.key)) {
    _miGateRollback(opts);
    return { ok: false, reason: 'cash', cost: q.fee, quote: q,
      msg: what + '没办成，钱一分没动，稍后再测。' };
  }
  _miGateCommit(opts);
  var st = _miEnsure();
  var row = _miEnsureRow(st, q.key);
  row.lastTestDay = q.today;
  row.tests++;
  st.stats.tests++;
  st.stats.auditSpent += q.fee;
  var impair = q.impairEst;
  if (impair > 0) {
    row.impairAccum += impair;
    row.lastImpairDay = q.today;
    st.stats.impairTotal += impair;
  }
  var after = _miFindDeal(q.key, q.today, st);
  var text = '老板请审计做' + q.name + '的年度商誉减值测试：审计费扣集团现金 '
    + _miMoney(q.fee) + '。' + q.name + q.fundTxt
    + (impair > 0
      ? '按账面 ' + q.ratePct + '% 计提减值 ▼' + _miMoney(impair)
        + '（' + _miMoneyShort(impair) + '），商誉账面从 ' + _miMoneyShort(q.goodwillNetBefore)
        + ' 调低到 ' + _miMoneyShort(after ? after.goodwillNet : q.goodwillNetAfter)
        + '。减值只记账面、不产生一分现金，也不再从现金里扣一遍。'
      : '商誉不用减值，账面还是 ' + _miMoneyShort(q.goodwillNetBefore) + '。')
    + _miDate(q.today + _miParams.testCooldownDays) + '起可再测下一年。'
    + '股价涨了只是持股市值好看，不会给集团加现金，商誉也不跟着涨。';
  _miLog(st, q.today, text);
  _miMsg = '✔ ' + text;
  return { ok: true, key: q.key, name: q.name, fee: q.fee, weak: q.weak,
    ratePct: q.ratePct, impair: impair,
    goodwillNetBefore: q.goodwillNetBefore,
    goodwillNetAfter: after ? after.goodwillNet : q.goodwillNetAfter,
    quote: q, msg: '✔ ' + text };
}

/* ---------- 界面卡 ---------- */
function _miBtnStyle(hot) {
  return 'min-height:44px;padding:10px 14px;margin:4px 6px 4px 0;border-radius:10px;'
    + 'border:1px solid var(--line,#888);'
    + (hot ? 'border:2px solid var(--acc,#2e7d5b);font-weight:800;' : '');
}
function _miDealHTML(d) {
  var btns = d.dims.map(function (dim) {
    var q = maIntegQuotePush(d.key, dim.id);
    return '<button class="actBtn" data-ma-push="' + _miEsc(d.key) + '|' + dim.id
      + '" style="' + _miBtnStyle(false) + '"' + (q.can ? '' : ' disabled')
      + '>推进' + dim.name + '整合 · 花 ' + _miMoney(q.fee) + '</button>';
  }).join('');
  var tq = maIntegQuoteTest(d.key);
  var dimRows = d.dims.map(function (dim) {
    return '<div style="display:flex;gap:10px;flex-wrap:wrap;padding:4px 0;'
      + 'border-bottom:1px solid var(--line,rgba(128,128,128,.2));font-size:12px;font-weight:700">'
      + '<span style="min-width:52px;font-weight:800">' + dim.name + '</span>'
      + '<span style="min-width:64px">' + (dim.done ? '✓ ' : '▲ ') + dim.pct + '%</span>'
      + '<span style="color:var(--mut)">' + _miEsc(dim.txt)
      + (dim.naturalPct == null ? '（自然进度暂缺，只计亲手推进）' : '')
      + '</span></div>';
  }).join('');
  var fund = _miFundamentals(d);
  return '<div style="padding:8px 0;border-bottom:1px solid var(--line,rgba(128,128,128,.25));'
    + 'font-size:12px;font-weight:700;line-height:1.7"><b>' + _miEsc(d.name) + '</b>（'
    + _miEsc(d.sectorName) + ' · ' + _miEsc(d.sourceTxt) + '）持股 '
    + _miRound(d.stakePct, 2) + '%'
    + (d.controlled ? ' · <span class="pill gold">已控股</span>' : '')
    + (d.changePct != null
      ? ' · 今日 <span style="color:' + (d.changePct > 0 ? '#d33' : d.changePct < 0 ? '#1a9e54' : 'var(--mut)')
        + '">' + (d.changePct > 0 ? '▲ +' : d.changePct < 0 ? '▼ ' : '● ')
        + _miRound(d.changePct, 2) + '%</span>' : '')
    + '<br>' + _miEsc(d.progressTxt)
    + (d.cost != null ? '买入成本 ' + _miMoneyShort(d.cost) + '。' : '买入成本账暂缺。')
    + dimRows
    + '<div>商誉账面 ' + (d.goodwillNet == null ? '暂缺' : _miMoneyShort(d.goodwillNet))
    + (d.goodwillGross != null && d.impairAccum > 0
      ? '（原账 ' + _miMoneyShort(d.goodwillGross) + '，已减值 ▼' + _miMoneyShort(d.impairAccum) + '）' : '')
    + '。' + _miEsc(d.goodwillTxt) + _miEsc(d.name) + _miEsc(fund.txt)
    + (d.lastTestTxt ? '上次减值测试在' + _miEsc(d.lastTestTxt) + '。' : '还没做过减值测试。')
    + '</div>'
    + (d.synergy ? '<div>' + _miEsc(d.synergy.txt) + '</div>'
      : '<div style="color:var(--mut)">整合还没过半，协同先不摆预估；过半后再摆每年约多挣的区间，还没进集团账。</div>')
    + '<div>' + btns + '</div>'
    + (d.pushCooldown
      ? '<div style="color:var(--mut)">这桩刚推进过，' + _miDate(d.pushCooldownUntilDay) + '起可再推进一截。</div>' : '')
    + '<div><button class="actBtn" data-ma-test="' + _miEsc(d.key) + '" style="'
    + _miBtnStyle(true) + '"' + (tq.can ? '' : ' disabled')
    + '>发起年度商誉减值测试 · 审计费 ' + _miMoney(tq.fee) + '</button></div>'
    + (tq.can ? '' : '<div style="color:var(--mut)">' + _miEsc(tq.why) + '</div>')
    + '</div>';
}
function maIntegCardHTML() {
  var v = maIntegView();
  var msg = _miMsg;
  _miMsg = '';
  var kpi = function (label, val, sub) {
    return '<div style="flex:1;min-width:120px"><div style="font-size:11.5px;color:var(--mut);font-weight:700">'
      + label + '</div><div style="font-size:17px;font-weight:800">' + _miEsc(val)
      + '</div><div style="font-size:11px;color:var(--mut);font-weight:700">'
      + _miEsc(sub) + '</div></div>';
  };
  var kpis = maIntegKpis().map(function (r) { return kpi(r[0], r[1], r[2]); }).join('');
  var body = v.deals.length ? v.deals.map(_miDealHTML).join('')
    : '<div style="font-size:12px;color:var(--mut);font-weight:700;padding:4px 0;line-height:1.7">'
      + '暂无并购标的进整合台账。' + _miEsc(v.thresholdTxt)
      + '眼下还没有一桩够格，先在举牌收购卡上把持股走上去，或谈成一桩收购交割，'
      + '这张卡再摆整合进度与商誉，不造假标的。</div>';
  return '<div class="miniCard glass" id="maIntegCard" style="margin-bottom:12px"><h4>并购整合</h4>'
    + '<div style="display:flex;gap:12px;flex-wrap:wrap;margin:6px 0">' + kpis + '</div>'
    + '<div class="cpNote" style="margin:6px 0">' + _miEsc(v.dateTxt)
    + '，买下来只是开头：每一桩并购都要把人员、供应链、品牌、系统一样样并到一起，'
    + '老板可以亲手花钱推进一截。商誉是买入时多付的溢价那一截，只读摆明；'
    + '每年请审计测一次，被投公司基本面走弱就计提减值，只调账面、不产生现金。'
    + '整合过半后协同只摆预估区间，还没进集团账，免得与门店营收重复算。'
    + '股价涨了只是持股市值好看，不会给集团加一分现金。集团账上现金 '
    + (v.cash == null ? '暂缺' : _miMoneyShort(v.cash)) + '。</div>'
    + '<div class="toolRow"><span class="cnt maMsg" role="status" aria-live="polite">'
    + _miEsc(msg) + '</span></div>'
    + '<div style="margin-top:8px"><div style="font-size:12.5px;font-weight:800">整合台账</div>'
    + body + '</div>'
    + (v.log.length ? '<div style="font-size:11.5px;color:var(--mut);font-weight:700;margin-top:8px;line-height:1.7">'
      + v.log.slice(0, 3).map(function (x) {
        return _miEsc(_miDate(x.day) + ' · ' + x.text);
      }).join('<br>') + '</div>' : '')
    + '</div>';
}
function _miConfirm(text) {
  try { return typeof confirm === 'function' ? !!confirm(text) : false; } catch (e) { return false; }
}
function maIntegBind(root, rerender) {
  if (!root || !root.querySelectorAll) return;
  var done = function (m) {
    _miMsg = m || '';
    if (typeof rerender === 'function') rerender();
  };
  root.querySelectorAll('[data-ma-push]').forEach(function (b) {
    b.addEventListener('click', function () {
      var parts = String(b.getAttribute('data-ma-push') || '').split('|');
      var q = maIntegQuotePush(parts[0], parts[1]);
      if (!q.ok) { done(q.msg); return; }
      if (!q.can) { done(q.why + '一分没动。'); return; }
      if (!_miConfirm('推进' + q.name + '的' + q.dimName + '整合，花集团现金 '
        + _miMoney(q.fee) + '，' + q.dimName + '整合从 ' + q.pctBefore
        + '% 涨到 ' + q.pctAfter + '%，确认吗？')) return;
      var run = function (opts) { return maIntegPush(parts[0], parts[1], opts); };
      var r = run({});
      if (r && r.needFounderConfirm && _miConfirm(r.msg + '\n确认要办吗？')) {
        r = run({ founderConfirmed: true });
      }
      done(r && r.msg);
    });
  });
  root.querySelectorAll('[data-ma-test]').forEach(function (b) {
    b.addEventListener('click', function () {
      var key = b.getAttribute('data-ma-test');
      var q = maIntegQuoteTest(key);
      if (!q.ok) { done(q.msg); return; }
      if (!q.can) { done(q.why + '一分没动。'); return; }
      if (!_miConfirm('请审计做' + q.name + '的年度商誉减值测试，审计费 '
        + _miMoney(q.fee) + '。' + q.name + q.fundTxt
        + (q.impairEst > 0
          ? '预计计提减值 ' + _miMoney(q.impairEst) + '，只调账面、不产生现金。'
          : '预计不用减值。')
        + '确认吗？')) return;
      var run = function (opts) { return maIntegImpairTest(key, opts); };
      var r = run({});
      if (r && r.needFounderConfirm && _miConfirm(r.msg + '\n确认要办吗？')) {
        r = run({ founderConfirmed: true });
      }
      done(r && r.msg);
    });
  });
}
/* 资本页挂载：把并购整合卡摆到举牌收购卡下方，按钮点完重画。 */
function maIntegMount(el) {
  if (!el || typeof document === 'undefined' || !document.createElement) return;
  var card = document.createElement('div');
  card.innerHTML = '<div id="maIntegBox"></div>';
  el.insertBefore(card, el.firstChild);
  var box = card.querySelector('#maIntegBox');
  if (!box) return;
  var draw = function () {
    box.innerHTML = maIntegCardHTML();
    maIntegBind(box, draw);
  };
  draw();
}
