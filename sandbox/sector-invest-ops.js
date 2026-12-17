/* ================= 同业公司可投资（sandbox/sector-invest-ops.js）v3.31 C组 =================
 * 七行业二十八家同业公司从只看的同业榜往前走一小步：老板可以
 * 真金白银买入、卖出其中任何一家，持仓按这家公司市值（与所在
 * 行业指数同一本账）的涨跌估值。买入真扣钱、卖出真落袋，
 * 浮动盈亏只是账面好看难看——股价涨了不给任何账户加一分现金，
 * 卖掉那一刻才算数，这是铁律。
 * 账户口径跟随现有股票交易面板，不新造账户：面板是集团证券
 * 账户与创始人个人证券账户双账户可切换、默认创始人个人
 * （capital/capital.js 的 capUiAcct，初始 'founder'），本卡跟随
 * 面板当前选的账户（opts.acct 可明说，卡上也可切换并同步面板），
 * 两个账户的持仓分开记、钱互不串：个人买的同业股不进集团账，
 * 集团买的也不进个人账，更不碰门店经营现金。买入从该证券账户
 * 可用钱里扣（可用不够再用待交收，与面板可下单资金同一口径），
 * 卖出款先进待交收、下一个交易日交收后才可转出，与面板卖股
 * 同一规矩；费用照 A 股口径（佣金双边、印花税只卖出、过户费
 * 双边）。证券账户还没开（资本市场未拼入）时当场拒绝、零副作用，
 * 不拿集团经营现金顶替。
 * 规矩：买入按 100 股一手；单家公司单个账户持仓成本上限
 * ¥300,000（涨上去不强卖，只是不许再加）；同一家公司同一账户
 * 一天最多买一笔（防连点刷单）；今天买的明天才能卖（T+1，
 * 与面板同一规矩），不足一手的零股一次卖清。任何拒绝（没这家
 * 公司、股数不对、超上限、钱不够、冷却中、没持仓）都一分钱
 * 不动、不落键。
 * 价格：开局参考价，已在资本市场标的池的公司用标的池同名锚价，
 * 其余按开局市值定一个参考价；之后随这家公司市值同比例走
 * （市值与行业指数同源，sector-index-ops.js），同一天每次打开
 * 同一个价。本卡持仓单独记账：与资本页个股持仓是两笔各自真
 * 扣过钱的买卖，不重复计算同一笔；后续若把这二十八家并入
 * 标的池统一价格，须把本卡持仓迁过去并撤掉下面的汇总加项，
 * 不能两边都算。
 * 状态挂 GAME.state.cross.sectorinv331（随全量克隆进存档，格式
 * 仍为 1），懒种子：只看不落键，第一次买成才落键；开局零持仓、
 * 旧档没有这一格照常打开。文案只写游戏世界里的事，日期一律
 * 年月日。
 * 集成（集成组）接线点：
 *   - 拼版顺序排在 sector-index-ops.js 与 capital/capital.js
 *     之后（读同业市值与证券账户）。
 *   - 界面：资本页同业榜（sectorCardHTML）下方挂
 *     sectorInvMount(el) 一行，或摆 sectorInvCardHTML() 后
 *     sectorInvBind(box, 重画函数)。
 *   - 读档后调 sectorInvRestore(存档里的 cross.sectorinv331，
 *     旧档传 undefined)。无需日界调用：T+1 可卖数按日子现算，
 *     卖出款交收走资本市场既有日界（capSettleLots）。
 *   - 盘口挂单（orderbook-ops.js，v3.34）成交走本文件真扣
 *     真落：sectorInvBuy/Sell/Quote 认 opts.execPriceC（成交价，
 *     钳参考价 ±10%、对齐分；持仓估值仍只认参考价，成交价
 *     只决定这一笔花多少/落多少）、opts.prepaidC（买入已冻结
 *     预付，只再扣差额、多退回可用）、opts.frozenQty（卖出已
 *     冻结股数，可卖校验含冻结、成交后不重复扣）；冻结/解冻
 *     走 sectorInvFreeze/Unfreeze（钱）与 sectorInvFreezeShares/
 *     UnfreezeShares（股）。不带这些 opts 时与从前逐位一致。
 *   - 资产负债只读汇总：sectorInvSummary('corp') 的 posValueC
 *     （持仓市值，分）加进集团资产一侧的交易性金融资产、
 *     floatPnlC 只作附注；sectorInvSummary('founder') 同理加进
 *     创始人个人净资产。只加市值这一截，现金那截已在证券账户
 *     余额里，不要重复加；浮盈不进利润表、不进现金，
 *     卖出实现后也只留在证券账户与本卡流水里。 */
var _sinvParams = {
  lot: 100,                 /* 买入一手股数，与股票面板同一规矩 */
  buyQtyDefault: 1000,      /* 卡上买入按钮一笔的股数 */
  singleCapC: 30000000,     /* 单家单账户持仓成本上限 ¥300,000（分） */
  qtyCap: 1000000,          /* 单家持仓股数清洗上限，防坏档天文数 */
  costCapC: 100000000,      /* 单家成本清洗上限 ¥1,000,000（分） */
  logCap: 40,
};
var _sinvMsg = '';
var _sinvAcctOverride = null; /* 卡上切换过的账户；没切过跟随股票面板 */
function _sinvNum(v, lo, hi, dft) {
  var n = +v;
  if (!isFinite(n)) return dft;
  return Math.max(lo, Math.min(hi, n));
}
function _sinvBadId(id) {
  return id == null || id === '' || id === '__proto__' || id === 'constructor' || id === 'prototype';
}
function _sinvDay() {
  try { return Math.floor(GAME.state.time.day); } catch (e) {}
  try { return (typeof gDay !== 'undefined' && isFinite(+gDay)) ? Math.floor(+gDay) : 214; } catch (e) { return 214; }
}
function _sinvDate(day) {
  try { if (typeof fmtDate === 'function') return fmtDate(day); } catch (e) {}
  var dt = new Date(2026, 4, 4 + (Math.floor(day) - 1));
  return dt.getFullYear() + '年' + (dt.getMonth() + 1) + '月' + dt.getDate() + '日';
}
function _sinvMoneyC(c) {
  var v = Math.round(+c || 0);
  return (v < 0 ? '-¥' : '¥') + Math.abs(v / 100).toLocaleString('zh-CN',
    { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}
function _sinvEsc(s) {
  return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;')
    .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
function _sinvOpts(opts) {
  return (opts && typeof opts === 'object' && !Array.isArray(opts)) ? opts : {};
}
/* 当前账户：明说的优先，其次卡上切过的，再跟随股票面板当前
 * 选的账户，面板不在场时按面板默认的创始人个人账户。 */
function _sinvAcct(opts) {
  var want = _sinvOpts(opts).acct;
  if (want != null) return (want === 'corp' || want === 'founder') ? want : null;
  if (_sinvAcctOverride === 'corp' || _sinvAcctOverride === 'founder') return _sinvAcctOverride;
  try {
    if (typeof capUiAcct !== 'undefined' && (capUiAcct === 'corp' || capUiAcct === 'founder')) return capUiAcct;
  } catch (e) {}
  return 'founder';
}
function _sinvAcctName(acct) {
  return acct === 'corp' ? '集团证券账户' : '创始人个人证券账户';
}

/* ---------- 同业公司与价格（只读，读七行业同业账） ---------- */
var _sinvAnchorCap = null; /* 开局市值备忘，纯演算缓存不进存档 */
function _sinvCompaniesAt(day) {
  if (typeof sectorIndexList !== 'function') return null;
  try {
    var out = [];
    sectorIndexList(day).forEach(function (s) {
      s.companies.forEach(function (c) { out.push(c); });
    });
    return out.length ? out : null;
  } catch (e) { return null; }
}
function _sinvAnchorCaps() {
  if (_sinvAnchorCap) return _sinvAnchorCap;
  var list = _sinvCompaniesAt(214);
  if (!list) return null;
  var map = Object.create(null);
  list.forEach(function (c) { if (!_sinvBadId(c.sym)) map[c.sym] = c.capYi; });
  _sinvAnchorCap = map;
  return map;
}
/* 二十八家同业的开局参考价（分）：每家公司自己的价位，
 * 不随某一局开局市值大小漂移——市值定的是涨跌比例，
 * 不是把参考价本身翻倍。名单外的公司才按市值估。 */
var _sinvRefPriceC = {
  '603901.SH': 1600, '603902.SH': 1525, '002902.SZ': 1300, '002903.SZ': 1133,
  '603401.SH': 1592, '002411.SZ': 1400, '603412.SZ': 1075, '002412.SZ': 1208,
  '002401.SZ': 1442, '603421.SH': 1333, '002421.SZ': 983, '603422.SH': 1142,
  '603501.SH': 1783, '603502.SH': 1350, '002511.SZ': 1033, '002512.SZ': 967,
  '600301.SH': 2108, '000901.SZ': 1567, '002521.SZ': 1083, '603521.SH': 1258,
  '002301.SZ': 3708, '300201.SZ': 2367, '002302.SZ': 2175, '300211.SZ': 1108,
  '601101.SH': 6000, '601102.SH': 3850, '600311.SH': 2000, '601311.SH': 2650,
};
/* 开局参考价（分）：标的池里有的公司用标的池同名锚价，其余
 * 用这家公司自己的参考价，钳在 ¥5–¥60。 */
function _sinvAnchorPriceC(sym, anchorCapYi) {
  try {
    if (typeof CAP_POOL !== 'undefined' && Array.isArray(CAP_POOL)) {
      for (var i = 0; i < CAP_POOL.length; i++) {
        if (CAP_POOL[i].sym === sym && +CAP_POOL[i].anchorC > 0) return Math.round(+CAP_POOL[i].anchorC);
      }
    }
  } catch (e) {}
  if (Object.prototype.hasOwnProperty.call(_sinvRefPriceC, sym)) return _sinvRefPriceC[sym];
  return Math.round(_sinvNum((6 + (+anchorCapYi || 0) / 12) * 100, 500, 6000, 1000));
}
function _sinvPriceRow(c, anchorCaps) {
  var anchorCap = (anchorCaps && Object.prototype.hasOwnProperty.call(anchorCaps, c.sym))
    ? +anchorCaps[c.sym] : 0;
  var anchorPriceC = _sinvAnchorPriceC(c.sym, anchorCap);
  var ratio = anchorCap > 0 ? _sinvNum(c.capYi / anchorCap, 0.05, 20, 1) : 1;
  return {
    sym: c.sym, name: c.name, kind: c.kind,
    sectorId: c.sectorId, sectorName: c.sectorName,
    priceC: Math.max(1, Math.round(anchorPriceC * ratio)),
    changePct: c.changePct, capYi: c.capYi,
    revYi: c.revYi, growthPct: c.growthPct, marginPct: c.marginPct,
  };
}
/* 二十八家同业公司今日价（只读）：公司、行业、价、今日涨跌。 */
function sectorInvCompanies(day) {
  var d = (day == null) ? _sinvDay() : Math.round(_sinvNum(day, 1, 100000, _sinvDay()));
  var list = _sinvCompaniesAt(d);
  if (!list) return [];
  var anchors = _sinvAnchorCaps();
  return list.map(function (c) { return _sinvPriceRow(c, anchors); });
}
function sectorInvPriceOf(sym, day) {
  if (_sinvBadId(sym)) return null;
  var found = null;
  sectorInvCompanies(day).forEach(function (c) { if (c.sym === String(sym)) found = c; });
  return found;
}

/* ---------- 状态：懒种子只看不落键、坏档清洗 ---------- */
function _sinvHasState() {
  try {
    return !!(typeof GAME !== 'undefined' && GAME.state && GAME.state.cross
      && GAME.state.cross.sectorinv331
      && typeof GAME.state.cross.sectorinv331 === 'object'
      && !Array.isArray(GAME.state.cross.sectorinv331));
  } catch (e) { return false; }
}
function _sinvBlank(today) {
  return { v: 1, engagedDay: today,
    holdings: { founder: {}, corp: {} }, log: [] };
}
function _sinvKnownSyms() {
  var anchors = _sinvAnchorCaps();
  if (anchors) return anchors;
  return null; /* 同业账不在场时按代码形状认，不误删持仓 */
}
function _sinvCleanHolding(raw, today) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  var qty = Math.round(_sinvNum(raw.qty, 0, _sinvParams.qtyCap, 0));
  var realizedC = Math.round(_sinvNum(raw.realizedC, -_sinvParams.costCapC, _sinvParams.costCapC, 0));
  var costC = qty > 0 ? Math.round(_sinvNum(raw.costC, 0, _sinvParams.costCapC, 0)) : 0;
  /* 有股数却没花过一分成本的持仓是坏账：卖出去整笔落袋
   * 等于白捡钱，清洗时把股数收回，只留已实现盈亏的记录。 */
  if (qty > 0 && costC <= 0) qty = 0;
  if (qty <= 0 && !realizedC) return null;
  var out = {
    qty: qty,
    costC: qty > 0 ? costC : 0,
    availQty: Math.min(qty, Math.round(_sinvNum(raw.availQty, 0, _sinvParams.qtyCap, 0))),
    buyDayLast: Math.min(today, Math.round(_sinvNum(raw.buyDayLast, 0, 100000, 0))),
    lastBuyDay: Math.min(today, Math.round(_sinvNum(raw.lastBuyDay, 0, 100000, 0))),
    realizedC: realizedC,
  };
  /* 挂单冻结的股数（v3.34）：钳在持仓以内；没冻结就不落
   * 这一格，老持仓的形状与从前一模一样。 */
  var frozenQty = Math.min(qty, Math.round(_sinvNum(raw.frozenQty, 0, _sinvParams.qtyCap, 0)));
  if (frozenQty > 0) out.frozenQty = frozenQty;
  return out;
}
function _sinvClean(st) {
  if (!st || typeof st !== 'object' || Array.isArray(st)) return null;
  var today = _sinvDay();
  var known = _sinvKnownSyms();
  st.v = 1;
  st.engagedDay = Math.min(today, Math.round(_sinvNum(st.engagedDay, 0, 100000, 0)));
  var src = (st.holdings && typeof st.holdings === 'object' && !Array.isArray(st.holdings))
    ? st.holdings : {};
  var holdings = { founder: {}, corp: {} };
  ['founder', 'corp'].forEach(function (acct) {
    var rawAcct = (src[acct] && typeof src[acct] === 'object' && !Array.isArray(src[acct]))
      ? src[acct] : {};
    Object.keys(rawAcct).forEach(function (sym) {
      if (_sinvBadId(sym)) return;
      if (known ? !Object.prototype.hasOwnProperty.call(known, sym)
        : !/^\d{6}\.(SH|SZ)$/.test(sym)) return;
      var h = _sinvCleanHolding(rawAcct[sym], today);
      if (h) holdings[acct][sym] = h;
    });
  });
  st.holdings = holdings;
  st.log = (Array.isArray(st.log) ? st.log : [])
    .filter(function (x) { return x && typeof x === 'object' && x.text; })
    .slice(0, _sinvParams.logCap).map(function (x) {
      return { day: Math.round(_sinvNum(x.day, 0, 100000, 0)), text: String(x.text).slice(0, 320) };
    });
  return st;
}
function _sinvPeek() {
  if (!_sinvHasState()) return null;
  try { return _sinvClean(GAME.state.cross.sectorinv331); } catch (e) { return null; }
}
function _sinvEnsure() {
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return null;
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object' || Array.isArray(GAME.state.cross)) {
    GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  if (!_sinvHasState()) GAME.state.cross.sectorinv331 = _sinvBlank(_sinvDay());
  return _sinvClean(GAME.state.cross.sectorinv331);
}
/* 读档后以存档为准：传存档里的 sectorinv331，旧档传 undefined 删掉残留。 */
function sectorInvRestore(saved) {
  if (arguments.length === 0) return _sinvPeek();
  /* 读档不串档：上一局切过的账户、开局市值备忘、卡上的话
   * 都清掉，备忘下次按这一局的开局市值重算。 */
  _sinvAcctOverride = null;
  _sinvAnchorCap = null;
  _sinvMsg = '';
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return null;
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object' || Array.isArray(GAME.state.cross)) {
    GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  if (saved && typeof saved === 'object' && !Array.isArray(saved)) {
    GAME.state.cross.sectorinv331 = _sinvClean(JSON.parse(JSON.stringify(saved)));
  } else {
    delete GAME.state.cross.sectorinv331;
  }
  return _sinvPeek();
}
function _sinvLog(st, day, text) {
  st.log.unshift({ day: day, text: text });
  if (st.log.length > _sinvParams.logCap) st.log.length = _sinvParams.logCap;
  try { if (typeof feedAdd === 'function') feedAdd('资本市场', '同业投资', text, '经营'); } catch (e) {}
}

/* ---------- 证券账户（只读探看，不种子、不清洗别人的账） ---------- */
/* 探看不落键：资本市场没拼入或账户还没开，返回 null，买卖
 * 当场拒绝；绝不调用会种子的入口把拒绝变成副作用。 */
function _sinvSec(acct) {
  try {
    var cap = (typeof GAME !== 'undefined' && GAME.state) ? GAME.state.capital : null;
    if (!cap || typeof cap !== 'object' || !cap.accounts) return null;
    var a = cap.accounts[acct];
    if (!a || !a.sec || typeof a.sec !== 'object') return null;
    var sec = a.sec;
    if (!isFinite(+sec.availC) || !isFinite(+sec.unsettledC)) return null;
    /* 负余额原样保留：探看时钳成零、回写时负账就被凭空
     * 抹掉，等于白送钱。可用额按负数参与计算。 */
    return { cap: cap, sec: sec,
      availC: Math.round(+sec.availC),
      unsettledC: Math.round(+sec.unsettledC),
      frozenC: isFinite(+sec.frozenC) ? Math.round(+sec.frozenC) : 0 };
  } catch (e) { return null; }
}
function _sinvFees(side, amountC) {
  try {
    if (typeof capFeesFor === 'function') {
      var f = capFeesFor({ kind: 'stock' }, side, amountC);
      if (f && isFinite(+f.totalC)) return Math.max(0, Math.round(+f.totalC));
    }
  } catch (e) {}
  /* 与股票面板同一 A 股口径：佣金 0.025% 最低 ¥5、印花税卖出
   * 0.05%、过户费 0.001%。 */
  var commissionC = Math.max(500, Math.round(amountC * 0.00025));
  var stampC = side === 'sell' ? Math.round(amountC * 0.0005) : 0;
  var transferC = Math.round(amountC * 0.00001);
  return commissionC + stampC + transferC;
}
function _sinvLedger(cap, acct, kind, deltaC, note, bucket) {
  try {
    if (typeof _capLedger === 'function') {
      _capLedger(cap, acct === 'corp' ? 'corpSec' : 'founderSec', kind, deltaC, note, 'sectorinv331', bucket);
    }
  } catch (e) {}
  try { if (typeof capEmit === 'function') capEmit('trade'); } catch (e) {}
}
/* 今天账面可卖多少股（不扣挂单冻结）：昨天以前买的都可卖，
 * 今天买的那截明天才行。 */
function _sinvRawAvailQty(h, today) {
  if (!h || !(h.qty > 0)) return 0;
  if (h.buyDayLast < today) return h.qty;
  return Math.min(h.qty, Math.max(0, h.availQty || 0));
}
/* 眼下真能再卖多少股：账面可卖扣掉已经挂单冻结的那截，
 * 同一批股不能既挂着卖单又在别处卖掉。没冻结时与从前一致。 */
function _sinvAvailQty(h, today) {
  return Math.max(0, _sinvRawAvailQty(h, today) - Math.max(0, Math.round(+((h && h.frozenQty) || 0))));
}
/* 成交价（v3.34 盘口）：限价撮合出的价，钳在参考价 ±10%
 * 以内、对齐到分。估值仍只认参考价，这里只定这一笔的钱。
 * 没给成交价返回参考价；给了坏价返回 null 让上层拒绝。 */
function _sinvExecPriceC(refPriceC, opts) {
  var want = _sinvOpts(opts).execPriceC;
  if (want == null) return refPriceC;
  var p = Math.round(+want);
  if (!isFinite(+want) || !(p > 0)) return null;
  var lo = Math.ceil(refPriceC * 0.9), hi = Math.floor(refPriceC * 1.1);
  return Math.max(lo, Math.min(hi, p));
}
/* 买入已冻结预付（分）：没给为 0，坏数返回 -1 让上层拒绝。 */
function _sinvPrepaidC(opts) {
  var want = _sinvOpts(opts).prepaidC;
  if (want == null) return 0;
  var p = Math.round(+want);
  if (!isFinite(+want) || p < 0) return -1;
  return p;
}
/* 卖出已冻结股数：没给为 0，坏数返回 -1 让上层拒绝。 */
function _sinvFrozenQtyOpt(opts) {
  var want = _sinvOpts(opts).frozenQty;
  if (want == null) return 0;
  var q = Math.round(+want);
  if (!isFinite(+want) || q < 0) return -1;
  return q;
}
function _sinvHolding(st, acct, sym) {
  if (!st || !st.holdings[acct]) return null;
  return st.holdings[acct][sym] || null;
}

/* ---------- 报价（只读）：价、费用、上限余量、冷却 ---------- */
function sectorInvQuote(sym, side, qty, opts) {
  var acct = _sinvAcct(opts);
  if (!acct) return { ok: false, reason: 'acct', msg: '账户得是集团证券账户或创始人个人证券账户，一分没动。' };
  var comp = sectorInvPriceOf(sym);
  if (!comp) return { ok: false, reason: 'none', msg: '没找着这家同业公司，先看同业榜再定，一分没动。' };
  var execPriceC = _sinvExecPriceC(comp.priceC, opts);
  if (execPriceC == null) return { ok: false, reason: 'price', msg: '成交价不对，先看盘口再定，一分没动。' };
  var prepaidC = _sinvPrepaidC(opts);
  if (prepaidC < 0) return { ok: false, reason: 'prepaid', msg: '冻结的钱数对不上，先看证券账户再定，一分没动。' };
  var frozenQtyOpt = _sinvFrozenQtyOpt(opts);
  if (frozenQtyOpt < 0) return { ok: false, reason: 'frozen', msg: '冻结的股数对不上，先看持仓再定，一分没动。' };
  var today = _sinvDay();
  var st = _sinvPeek();
  var h = _sinvHolding(st, acct, comp.sym);
  var holdingFrozenQty = h ? Math.max(0, Math.round(+(h.frozenQty || 0))) : 0;
  /* 卖出报价的可卖数含这一笔已冻结的股：冻结股本来就是
   * 为这笔卖单留的，不能因为冻着就说卖不了。 */
  var availQty = _sinvAvailQty(h, today)
    + (side === 'sell' ? Math.min(frozenQtyOpt, holdingFrozenQty) : 0);
  var q = Math.round(+qty || 0);
  if (side === 'sell' && q <= 0) q = availQty;
  if (side === 'buy' && q <= 0) q = _sinvParams.buyQtyDefault;
  var amountC = execPriceC * Math.max(0, q);
  var feeC = q > 0 ? _sinvFees(side === 'sell' ? 'sell' : 'buy', amountC) : 0;
  var sec = _sinvSec(acct);
  var needC = side === 'sell' ? 0 : amountC + feeC;
  return {
    ok: true, acct: acct, acctName: _sinvAcctName(acct),
    sym: comp.sym, name: comp.name, sectorName: comp.sectorName,
    side: side === 'sell' ? 'sell' : 'buy', qty: q,
    priceC: execPriceC, refPriceC: comp.priceC, execPriceC: execPriceC,
    amountC: amountC, feeC: feeC,
    needC: needC,
    prepaidC: side === 'sell' ? 0 : prepaidC,
    dueC: side === 'sell' ? 0 : Math.max(0, needC - prepaidC),
    refundC: side === 'sell' ? 0 : Math.max(0, prepaidC - needC),
    proceedsC: side === 'sell' ? amountC - feeC : 0,
    holdingQty: h ? h.qty : 0, availQty: availQty,
    frozenQty: holdingFrozenQty,
    costC: h ? h.costC : 0,
    capRoomC: Math.max(0, _sinvParams.singleCapC - (h ? h.costC : 0)),
    cooldown: !!(h && side !== 'sell' && h.lastBuyDay === today),
    usableC: sec ? sec.availC + sec.unsettledC : null,
    frozenC: sec ? sec.frozenC : null,
    dateTxt: _sinvDate(today),
  };
}

/* ---------- 买入：真扣证券账户的钱 ---------- */
function sectorInvBuy(sym, qty, opts) {
  var q0 = sectorInvQuote(sym, 'buy', qty, opts);
  if (!q0.ok) return q0;
  var today = _sinvDay();
  if (q0.qty < _sinvParams.lot || q0.qty % _sinvParams.lot !== 0) {
    return { ok: false, reason: 'lot', msg: '买入要按 ' + _sinvParams.lot + ' 股一手来，股数定准了再下单，一分没动。' };
  }
  if (q0.cooldown) {
    return { ok: false, reason: 'cooldown', msg: _sinvAcctName(q0.acct) + '今天已经买过' + q0.name + '了，同一家一天买一笔，明天（' + _sinvDate(today + 1) + '）再加，一分没动。' };
  }
  /* 持仓成本含买入费用，上限也得连费用一起查，只查金额
   * 会让费用把成本顶过上限。 */
  if (q0.needC > q0.capRoomC) {
    return { ok: false, reason: 'cap', msg: '单家公司单个账户持仓成本上限 ' + _sinvMoneyC(_sinvParams.singleCapC) + '，' + q0.name + '已经占了 ' + _sinvMoneyC(q0.costC) + '，这一笔连费用 ' + _sinvMoneyC(q0.needC) + ' 塞不下；少买些或换一家，一分没动。' };
  }
  var found = _sinvSec(q0.acct);
  if (!found) {
    return { ok: false, reason: 'account', msg: _sinvAcctName(q0.acct) + '还没开，先去股票市场把账户开好再买同业股，一分没动。' };
  }
  /* 挂单预付的钱得真冻在账户里，冻着的数不够就当场拒绝，
   * 不拿可用钱冒充冻结钱重复花。 */
  if (q0.prepaidC > 0 && found.frozenC < q0.prepaidC) {
    return { ok: false, reason: 'frozen', msg: _sinvAcctName(q0.acct) + '冻着的钱只有 ' + _sinvMoneyC(Math.max(0, found.frozenC)) + '，对不上这一笔挂单预付的 ' + _sinvMoneyC(q0.prepaidC) + '，先看证券账户再定，一分没动。' };
  }
  if (found.availC + found.unsettledC + q0.prepaidC < q0.needC) {
    return { ok: false, reason: 'cash', msg: _sinvAcctName(q0.acct) + '能用的钱只有 ' + _sinvMoneyC(found.availC + found.unsettledC) + '，买 ' + q0.qty.toLocaleString('zh-CN') + ' 股' + q0.name + '连费用要 ' + _sinvMoneyC(q0.needC) + '；先往证券账户转钱，或少买些，一分没动。' };
  }
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) {
    return { ok: false, reason: 'state', msg: '眼下下不了单，一分没动。' };
  }
  /* 校验全过才动钱：挂单预付先从冻结里结，多冻的退回可用，
   * 还差的再扣可用、不够扣待交收（与面板同一口径）。没预付
   * 时与从前逐位一致。 */
  var sec = found.sec;
  if (q0.prepaidC > 0) {
    sec.frozenC = found.frozenC - q0.prepaidC;
    if (q0.refundC > 0) sec.availC = found.availC + q0.refundC;
  }
  var dueC = q0.dueC;
  /* 可用是负数时不从可用里扣（更不许把负数扣没），
   * 这笔钱全从待交收里出，负余额原样留着。 */
  var availNowC = Math.round(+sec.availC);
  var fromAvail = Math.max(0, Math.min(availNowC, dueC));
  var fromUnsettled = dueC - fromAvail;
  sec.availC = availNowC - fromAvail;
  if (fromUnsettled > 0) {
    sec.unsettledC = found.unsettledC - fromUnsettled;
    if (Array.isArray(sec.lots)) {
      var rest = fromUnsettled;
      sec.lots.slice().sort(function (a, b) { return (a.day || 0) - (b.day || 0); })
        .forEach(function (lot) {
          if (rest <= 0 || !lot) return;
          var cut = Math.min(Math.max(0, +lot.amtC || 0), rest);
          lot.amtC = Math.max(0, (+lot.amtC || 0) - cut);
          rest -= cut;
        });
      sec.lots = sec.lots.filter(function (l) { return l && +l.amtC > 0; });
    }
  }
  var st = _sinvEnsure();
  var h = _sinvHolding(st, q0.acct, q0.sym)
    || (st.holdings[q0.acct][q0.sym] = { qty: 0, costC: 0, availQty: 0, buyDayLast: 0, lastBuyDay: 0, realizedC: 0 });
  var availBefore = _sinvRawAvailQty(h, today);
  h.qty += q0.qty;
  h.costC += q0.needC; /* 成本含买入费用，与股票面板同一口径 */
  h.availQty = availBefore; /* 今天买的这截明天才可卖；冻结股仍在账面可卖里单列 */
  h.buyDayLast = today;
  h.lastBuyDay = today;
  var text = _sinvAcctName(q0.acct) + '买入' + q0.name + '（' + q0.sectorName + '）'
    + q0.qty.toLocaleString('zh-CN') + ' 股，每股 ' + _sinvMoneyC(q0.priceC)
    + '，连费用共扣 ' + _sinvMoneyC(q0.needC) + '。这家公司眼下市值约 '
    + sectorInvPriceOf(q0.sym).capYi.toLocaleString('zh-CN') + ' 亿元，'
    + '持仓共 ' + h.qty.toLocaleString('zh-CN') + ' 股，明天起可卖。';
  _sinvLedger(found.cap, q0.acct, '成交', -q0.needC,
    '买入同业股 ' + q0.name + ' ' + q0.qty + ' 股', null);
  _sinvLog(st, today, text);
  return { ok: true, acct: q0.acct, sym: q0.sym, name: q0.name, qty: q0.qty,
    priceC: q0.priceC, refPriceC: q0.refPriceC, amountC: q0.amountC, feeC: q0.feeC, needC: q0.needC,
    prepaidC: q0.prepaidC, dueC: q0.dueC, refundC: q0.refundC,
    holding: { qty: h.qty, costC: h.costC, availQty: _sinvAvailQty(h, today),
      frozenQty: Math.max(0, Math.round(+(h.frozenQty || 0))) },
    msg: '✔ ' + text };
}

/* ---------- 卖出：真落袋进待交收，浮盈到此才变现 ---------- */
function sectorInvSell(sym, qty, opts) {
  var q0 = sectorInvQuote(sym, 'sell', qty, opts);
  if (!q0.ok) return q0;
  var today = _sinvDay();
  if (!(q0.holdingQty > 0)) {
    return { ok: false, reason: 'none', msg: _sinvAcctName(q0.acct) + '没持有' + q0.name + '，卖不了，一分没动。' };
  }
  if (_sinvFrozenQtyOpt(opts) > q0.frozenQty) {
    return { ok: false, reason: 'frozen', msg: _sinvAcctName(q0.acct) + '持有' + q0.name + '冻着的只有 ' + q0.frozenQty.toLocaleString('zh-CN') + ' 股，对不上这一笔卖单，先看持仓再定，一分没动。' };
  }
  if (!(q0.availQty > 0)) {
    return { ok: false, reason: 't1', msg: q0.name + '是今天刚买的，今天买的明天才能卖（' + _sinvDate(today + 1) + '起），一分没动。' };
  }
  if (q0.qty <= 0 || q0.qty > q0.availQty) {
    return { ok: false, reason: 'qty', msg: _sinvAcctName(q0.acct) + '持有' + q0.name + '可卖 ' + q0.availQty.toLocaleString('zh-CN') + ' 股，卖出股数得在这个数以内，一分没动。' };
  }
  if (q0.qty < q0.availQty && q0.qty % _sinvParams.lot !== 0) {
    return { ok: false, reason: 'lot', msg: '卖出按 ' + _sinvParams.lot + ' 股一手来，不足一手的零股一次卖清，一分没动。' };
  }
  if (!(q0.proceedsC > 0)) {
    return { ok: false, reason: 'amount', msg: '这一笔卖出扣完费用落不下钱，先不卖，一分没动。' };
  }
  var found = _sinvSec(q0.acct);
  if (!found) {
    return { ok: false, reason: 'account', msg: _sinvAcctName(q0.acct) + '还没开，卖出款没处落，一分没动。' };
  }
  var st = _sinvEnsure();
  var h = _sinvHolding(st, q0.acct, q0.sym);
  var costOutC = q0.qty >= h.qty ? h.costC : Math.round(h.costC * q0.qty / h.qty);
  var realizedC = q0.proceedsC - costOutC;
  var availBefore = _sinvRawAvailQty(h, today);
  /* 这一笔里冻着的那截成交后解冻销账，不再从可卖数里
   * 重复扣一遍；没冻的照旧从账面可卖里扣。 */
  var frozenUsed = Math.min(_sinvFrozenQtyOpt(opts), q0.qty,
    Math.max(0, Math.round(+(h.frozenQty || 0))));
  h.qty -= q0.qty;
  h.costC -= costOutC;
  h.availQty = Math.max(0, availBefore - q0.qty);
  var frozenLeft = Math.max(0, Math.round(+(h.frozenQty || 0))) - frozenUsed;
  if (frozenLeft > 0) h.frozenQty = Math.min(frozenLeft, Math.max(0, h.qty));
  else delete h.frozenQty;
  if (h.qty <= 0) { h.qty = 0; h.costC = 0; h.availQty = 0; delete h.frozenQty; }
  h.realizedC += realizedC;
  /* 卖出款先进待交收，可再买、交收后才可转出（与面板同一规矩） */
  var settleDay = today + 1;
  try { if (typeof capAddTradingDays === 'function') settleDay = capAddTradingDays(today, 1); } catch (e) {}
  found.sec.unsettledC = found.unsettledC + q0.proceedsC;
  if (!Array.isArray(found.sec.lots)) found.sec.lots = [];
  found.sec.lots.push({ day: settleDay, amtC: q0.proceedsC });
  var text = _sinvAcctName(q0.acct) + '卖出' + q0.name + '（' + q0.sectorName + '）'
    + q0.qty.toLocaleString('zh-CN') + ' 股，每股 ' + _sinvMoneyC(q0.priceC)
    + '，扣费用后落袋 ' + _sinvMoneyC(q0.proceedsC) + ' 进待交收，'
    + _sinvDate(settleDay) + '交收后可转出。这一笔'
    + (realizedC > 0 ? '真挣了 ' + _sinvMoneyC(realizedC)
      : realizedC < 0 ? '亏了 ' + _sinvMoneyC(-realizedC) : '不赚不亏')
    + (h.qty > 0 ? '，还持有 ' + h.qty.toLocaleString('zh-CN') + ' 股。' : '，这家已经清仓。');
  _sinvLedger(found.cap, q0.acct, '成交', q0.proceedsC,
    '卖出同业股 ' + q0.name + ' ' + q0.qty + ' 股，款项待交收', 'unsettled');
  _sinvLog(st, today, text);
  return { ok: true, acct: q0.acct, sym: q0.sym, name: q0.name, qty: q0.qty,
    priceC: q0.priceC, refPriceC: q0.refPriceC, amountC: q0.amountC, feeC: q0.feeC,
    proceedsC: q0.proceedsC, realizedC: realizedC, settleDay: settleDay,
    holding: { qty: h.qty, costC: h.costC, availQty: _sinvAvailQty(h, today),
      frozenQty: Math.max(0, Math.round(+(h.frozenQty || 0))) },
    msg: '✔ ' + text };
}

/* ---------- 挂单冻结（v3.34 盘口）：钱与股先冻住，撤单退回 ----------
 * 校验不过一分不动、不落键。冻结的钱进证券账户冻结一栏，
 * 还在账户里、只是眼下花不了；解冻退回可用。冻结的股记在
 * 持仓上，可卖数随之减少，同一批股不能两头卖。 */
function _sinvFreezeAcct(acct) {
  return (acct === 'corp' || acct === 'founder') ? acct : null;
}
function sectorInvFreeze(acct, amountC) {
  var a = _sinvFreezeAcct(acct);
  if (!a) return { ok: false, reason: 'acct', msg: '账户得是集团证券账户或创始人个人证券账户，一分没动。' };
  var amt = Math.round(+amountC);
  if (!isFinite(+amountC) || !(amt > 0)) {
    return { ok: false, reason: 'amount', msg: '冻结的钱数不对，先看挂单再定，一分没动。' };
  }
  var found = _sinvSec(a);
  if (!found) {
    return { ok: false, reason: 'account', msg: _sinvAcctName(a) + '还没开，先去股票市场把账户开好再挂单，一分没动。' };
  }
  if (found.availC + found.unsettledC < amt) {
    return { ok: false, reason: 'cash', msg: _sinvAcctName(a) + '能用的钱只有 ' + _sinvMoneyC(found.availC + found.unsettledC) + '，冻不住 ' + _sinvMoneyC(amt) + '；先往证券账户转钱，或把挂单改小些，一分没动。' };
  }
  var sec = found.sec;
  var fromAvail = Math.max(0, Math.min(found.availC, amt));
  var fromUnsettled = amt - fromAvail;
  sec.availC = found.availC - fromAvail;
  if (fromUnsettled > 0) {
    sec.unsettledC = found.unsettledC - fromUnsettled;
    if (Array.isArray(sec.lots)) {
      var rest = fromUnsettled;
      sec.lots.slice().sort(function (x, y) { return (x.day || 0) - (y.day || 0); })
        .forEach(function (lot) {
          if (rest <= 0 || !lot) return;
          var cut = Math.min(Math.max(0, +lot.amtC || 0), rest);
          lot.amtC = Math.max(0, (+lot.amtC || 0) - cut);
          rest -= cut;
        });
      sec.lots = sec.lots.filter(function (l) { return l && +l.amtC > 0; });
    }
  }
  sec.frozenC = found.frozenC + amt;
  _sinvLedger(found.cap, a, '冻结', 0, '同业股挂单冻结 ' + _sinvMoneyC(amt), 'avail->frozen');
  return { ok: true, acct: a, amountC: amt, frozenC: sec.frozenC,
    availC: sec.availC, unsettledC: sec.unsettledC,
    msg: _sinvAcctName(a) + '冻住 ' + _sinvMoneyC(amt) + ' 等挂单成交，撤单就退回可用。' };
}
function sectorInvUnfreeze(acct, amountC) {
  var a = _sinvFreezeAcct(acct);
  if (!a) return { ok: false, reason: 'acct', msg: '账户得是集团证券账户或创始人个人证券账户，一分没动。' };
  var amt = Math.round(+amountC);
  if (!isFinite(+amountC) || !(amt > 0)) {
    return { ok: false, reason: 'amount', msg: '解冻的钱数不对，先看挂单再定，一分没动。' };
  }
  var found = _sinvSec(a);
  if (!found) {
    return { ok: false, reason: 'account', msg: _sinvAcctName(a) + '还没开，冻着的钱没处退，一分没动。' };
  }
  if (found.frozenC < amt) {
    return { ok: false, reason: 'frozen', msg: _sinvAcctName(a) + '冻着的钱只有 ' + _sinvMoneyC(Math.max(0, found.frozenC)) + '，退不出 ' + _sinvMoneyC(amt) + '，先看证券账户再定，一分没动。' };
  }
  found.sec.frozenC = found.frozenC - amt;
  found.sec.availC = found.availC + amt;
  _sinvLedger(found.cap, a, '解冻', 0, '同业股挂单解冻 ' + _sinvMoneyC(amt), 'frozen->avail');
  return { ok: true, acct: a, amountC: amt, frozenC: found.sec.frozenC,
    availC: found.sec.availC, unsettledC: found.sec.unsettledC,
    msg: _sinvAcctName(a) + '解冻 ' + _sinvMoneyC(amt) + ' 回到可用。' };
}
function sectorInvFreezeShares(acct, sym, qty) {
  var a = _sinvFreezeAcct(acct);
  if (!a) return { ok: false, reason: 'acct', msg: '账户得是集团证券账户或创始人个人证券账户，一股没动。' };
  var comp = sectorInvPriceOf(sym);
  if (!comp) return { ok: false, reason: 'none', msg: '没找着这家同业公司，先看同业榜再定，一股没动。' };
  var q = Math.round(+qty);
  if (!isFinite(+qty) || !(q > 0)) {
    return { ok: false, reason: 'qty', msg: '冻结的股数不对，先看挂单再定，一股没动。' };
  }
  var st = _sinvPeek();
  var h = _sinvHolding(st, a, comp.sym);
  var availQty = _sinvAvailQty(h, _sinvDay());
  if (!h || !(h.qty > 0) || q > availQty) {
    return { ok: false, reason: availQty > 0 ? 'qty' : 't1',
      msg: _sinvAcctName(a) + '持有' + comp.name + '眼下可卖 ' + availQty.toLocaleString('zh-CN')
        + ' 股，冻不住 ' + q.toLocaleString('zh-CN') + ' 股'
        + (h && h.qty > 0 && availQty <= 0 ? '（今天买的明天才能卖）' : '') + '，一股没动。' };
  }
  h.frozenQty = Math.max(0, Math.round(+(h.frozenQty || 0))) + q;
  return { ok: true, acct: a, sym: comp.sym, name: comp.name, qty: q,
    frozenQty: h.frozenQty, availQty: _sinvAvailQty(h, _sinvDay()),
    msg: _sinvAcctName(a) + '冻住' + comp.name + ' ' + q.toLocaleString('zh-CN') + ' 股等卖单成交，撤单就放回可卖。' };
}
function sectorInvUnfreezeShares(acct, sym, qty) {
  var a = _sinvFreezeAcct(acct);
  if (!a) return { ok: false, reason: 'acct', msg: '账户得是集团证券账户或创始人个人证券账户，一股没动。' };
  var comp = sectorInvPriceOf(sym);
  if (!comp) return { ok: false, reason: 'none', msg: '没找着这家同业公司，先看同业榜再定，一股没动。' };
  var q = Math.round(+qty);
  if (!isFinite(+qty) || !(q > 0)) {
    return { ok: false, reason: 'qty', msg: '解冻的股数不对，先看挂单再定，一股没动。' };
  }
  var st = _sinvPeek();
  var h = _sinvHolding(st, a, comp.sym);
  var frozenQty = h ? Math.max(0, Math.round(+(h.frozenQty || 0))) : 0;
  if (q > frozenQty) {
    return { ok: false, reason: 'frozen', msg: _sinvAcctName(a) + '持有' + comp.name + '冻着的只有 ' + frozenQty.toLocaleString('zh-CN') + ' 股，放不回 ' + q.toLocaleString('zh-CN') + ' 股，先看持仓再定，一股没动。' };
  }
  var left = frozenQty - q;
  if (left > 0) h.frozenQty = left; else delete h.frozenQty;
  return { ok: true, acct: a, sym: comp.sym, name: comp.name, qty: q,
    frozenQty: left, availQty: _sinvAvailQty(h, _sinvDay()),
    msg: _sinvAcctName(a) + '放回' + comp.name + ' ' + q.toLocaleString('zh-CN') + ' 股到可卖。' };
}

/* ---------- 一屏读数（只读，不落键）：持仓估值与浮盈 ---------- */
function sectorInvView(acctOrOpts, day) {
  var acct = _sinvAcct(typeof acctOrOpts === 'string' ? { acct: acctOrOpts } : acctOrOpts);
  if (!acct) acct = 'founder';
  var today = (day == null) ? _sinvDay() : Math.round(_sinvNum(day, 1, 100000, _sinvDay()));
  var st = _sinvPeek();
  var rows = sectorInvCompanies(today).map(function (c) {
    var h = _sinvHolding(st, acct, c.sym);
    var qty = h ? h.qty : 0;
    var valueC = qty * c.priceC;
    return {
      sym: c.sym, name: c.name, kind: c.kind, sectorName: c.sectorName,
      priceC: c.priceC, changePct: c.changePct, capYi: c.capYi,
      qty: qty, availQty: _sinvAvailQty(h, _sinvDay()),
      frozenQty: h ? Math.max(0, Math.round(+(h.frozenQty || 0))) : 0,
      costC: h ? h.costC : 0, valueC: valueC,
      floatPnlC: qty > 0 ? valueC - (h ? h.costC : 0) : 0,
      realizedC: h ? h.realizedC : 0,
      cooldown: !!(h && h.lastBuyDay === _sinvDay()),
    };
  });
  var held = rows.filter(function (r) { return r.qty > 0; });
  var sec = _sinvSec(acct);
  return {
    today: today, dateTxt: _sinvDate(today), engaged: !!st,
    acct: acct, acctName: _sinvAcctName(acct),
    accountOpen: !!sec,
    secAvailC: sec ? sec.availC : null,
    secFrozenC: sec ? sec.frozenC : null,
    secUnsettledC: sec ? sec.unsettledC : null,
    secUsableC: sec ? sec.availC + sec.unsettledC : null,
    rows: rows, holdings: held, holdingsCount: held.length,
    posValueC: held.reduce(function (s, r) { return s + r.valueC; }, 0),
    posCostC: held.reduce(function (s, r) { return s + r.costC; }, 0),
    floatPnlC: held.reduce(function (s, r) { return s + r.floatPnlC; }, 0),
    realizedC: rows.reduce(function (s, r) { return s + r.realizedC; }, 0),
    log: st ? st.log.slice(0, 6) : [],
  };
}
/* 资产负债只读汇总接线口：只报持仓市值与浮盈，不含现金——
 * 现金已在证券账户余额里，汇总时只加市值这一截，浮盈只作附注。 */
function sectorInvSummary(acct) {
  var v = sectorInvView(acct);
  return {
    acct: v.acct, holdingsCount: v.holdingsCount,
    posValueC: v.posValueC, posCostC: v.posCostC,
    floatPnlC: v.floatPnlC, realizedC: v.realizedC,
    posValueYuan: Math.round(v.posValueC / 100),
    floatPnlYuan: Math.round(v.floatPnlC / 100),
  };
}
function sectorInvKpis() {
  var v = sectorInvView();
  return [
    ['眼下看的账户', v.acctName, v.accountOpen
      ? '能用的钱 ' + _sinvMoneyC(v.secUsableC) : '账户还没开，先去股票市场开户'],
    ['同业持仓', v.holdingsCount ? v.holdingsCount + ' 家 · 市值 ' + _sinvMoneyC(v.posValueC) : '还没有持仓',
      v.holdingsCount ? '成本 ' + _sinvMoneyC(v.posCostC) : '从二十八家同业公司里挑'],
    ['浮动盈亏', (v.floatPnlC > 0 ? '+' : '') + _sinvMoneyC(v.floatPnlC),
      '只是账面，卖掉才落袋'],
    ['已实现盈亏', (v.realizedC > 0 ? '+' : '') + _sinvMoneyC(v.realizedC),
      '卖出落袋后才算数'],
  ];
}

/* ---------- 界面卡 ---------- */
function _sinvRowHTML(r) {
  var color = r.changePct > 0 ? '#d33' : r.changePct < 0 ? '#1a9e54' : 'var(--mut)';
  var pnlColor = r.floatPnlC > 0 ? '#d33' : r.floatPnlC < 0 ? '#1a9e54' : 'var(--mut)';
  var btnStyle = 'min-height:44px;padding:10px 14px;margin:4px 6px 4px 0;border-radius:10px;border:1px solid var(--line,#888);';
  var buyBtn = '<button class="actBtn" data-sinv-buy="' + _sinvEsc(r.sym) + '" style="' + btnStyle + '">'
    + (r.cooldown ? '今天已买过' : '买入 ' + _sinvParams.buyQtyDefault.toLocaleString('zh-CN') + ' 股') + '</button>';
  var sellBtn = r.availQty > 0
    ? '<button class="actBtn blue" data-sinv-sell="' + _sinvEsc(r.sym) + '" style="' + btnStyle + '">卖出可卖 '
      + r.availQty.toLocaleString('zh-CN') + ' 股</button>'
    : '<button class="actBtn blue" data-sinv-sell="' + _sinvEsc(r.sym) + '" disabled style="' + btnStyle + 'opacity:.45">'
      + (r.qty > 0 ? '明天可卖' : '卖出') + '</button>';
  var holdingTxt = r.qty > 0
    ? '持有 ' + r.qty.toLocaleString('zh-CN') + ' 股 · 市值 ' + _sinvMoneyC(r.valueC)
      + ' · <span style="color:' + pnlColor + '">浮动盈亏 '
      + (r.floatPnlC > 0 ? '+' : '') + _sinvMoneyC(r.floatPnlC) + '</span>'
    : '未持有';
  return '<div style="padding:8px 0;border-bottom:1px solid var(--line,rgba(128,128,128,.25))">'
    + '<div style="display:flex;gap:10px;flex-wrap:wrap;align-items:baseline">'
    + '<b>' + _sinvEsc(r.name) + '</b>'
    + '<span style="font-size:11.5px;color:var(--mut);font-weight:700">' + _sinvEsc(r.sectorName)
    + ' · ' + _sinvEsc(r.kind) + ' · 市值 ' + r.capYi.toLocaleString('zh-CN') + ' 亿</span>'
    + '<span style="font-weight:800">每股 ' + _sinvMoneyC(r.priceC) + '</span>'
    + '<span style="color:' + color + ';font-weight:800">'
    + (r.changePct > 0 ? '+' : '') + r.changePct.toFixed(2) + '%</span></div>'
    + '<div style="font-size:11.5px;font-weight:700;line-height:1.7">' + holdingTxt + '</div>'
    + '<div>' + buyBtn + sellBtn + '</div></div>';
}
/* 同业投资卡：二十八家公司、价、持仓、浮盈摆在眼前，买卖
 * 按钮真扣真落。没买过时只看不落键。 */
function sectorInvCardHTML() {
  var v = sectorInvView();
  var msg = _sinvMsg;
  _sinvMsg = '';
  var kpi = function (label, val, sub) {
    return '<div style="flex:1;min-width:120px"><div style="font-size:11.5px;color:var(--mut);font-weight:700">' + label + '</div>'
      + '<div style="font-size:17px;font-weight:800">' + _sinvEsc(val) + '</div>'
      + '<div style="font-size:11px;color:var(--mut);font-weight:700">' + _sinvEsc(sub) + '</div></div>';
  };
  var kpis = sectorInvKpis().map(function (r) { return kpi(r[0], r[1], r[2]); }).join('');
  var acctBtnStyle = 'min-height:44px;padding:10px 14px;margin:4px 6px 4px 0;border-radius:10px;border:1px solid var(--line,#888);';
  var acctBtns = '<div>'
    + '<button class="actBtn' + (v.acct === 'founder' ? '' : ' blue') + '" data-sinv-acct="founder" style="' + acctBtnStyle + '">创始人个人账户</button>'
    + '<button class="actBtn' + (v.acct === 'corp' ? '' : ' blue') + '" data-sinv-acct="corp" style="' + acctBtnStyle + '">集团账户</button></div>';
  var sectors = [];
  v.rows.forEach(function (r) {
    if (sectors.indexOf(r.sectorName) < 0) sectors.push(r.sectorName);
  });
  var blocks = sectors.map(function (name) {
    return '<div style="font-size:12.5px;font-weight:800;margin-top:10px">' + _sinvEsc(name) + '同业</div>'
      + v.rows.filter(function (r) { return r.sectorName === name; }).map(_sinvRowHTML).join('');
  }).join('');
  return '<div class="miniCard glass" id="sectorInvCard" style="margin-bottom:12px"><h4>同业公司投资</h4>'
    + '<div style="display:flex;gap:12px;flex-wrap:wrap;margin:6px 0">' + kpis + '</div>'
    + '<div class="cpNote" style="margin:6px 0">' + _sinvEsc(v.dateTxt)
    + '，餐饮、食品制造、零售、物流、房地产、科技、金融七个行业二十八家同业公司都可以买：'
    + '眼下看的是' + _sinvEsc(v.acctName) + '，买入真扣这个账户的钱，卖出款先进待交收、下一个交易日交收后可转出。'
    + '股价涨了只是浮动盈亏好看，不会给账户加一分现金，卖掉才落袋；'
    + '单家公司单个账户持仓成本上限 ' + _sinvMoneyC(_sinvParams.singleCapC)
    + '，今天买的明天才能卖。'
    + (v.accountOpen ? '' : '这个证券账户还没开，先去股票市场把账户开好再买。') + '</div>'
    + acctBtns
    + '<div class="toolRow"><span class="cnt sinvMsg">' + _sinvEsc(msg) + '</span></div>'
    + (blocks || '<div style="font-size:12px;color:var(--mut);font-weight:700;margin-top:8px">同业公司名单眼下暂缺，先看七行业指数。</div>')
    + (v.log.length ? '<div style="font-size:11.5px;color:var(--mut);font-weight:700;margin-top:8px;line-height:1.7">'
      + v.log.slice(0, 3).map(function (x) { return _sinvEsc(_sinvDate(x.day) + ' · ' + x.text); }).join('<br>') + '</div>' : '')
    + '</div>';
}
function _sinvConfirm(text) {
  try { return typeof confirm === 'function' ? !!confirm(text) : false; } catch (e) { return false; }
}
function sectorInvBind(root, rerender) {
  if (!root || !root.querySelectorAll) return;
  var done = function (m) {
    _sinvMsg = m || '';
    if (typeof rerender === 'function') rerender();
  };
  root.querySelectorAll('[data-sinv-acct]').forEach(function (b) {
    b.addEventListener('click', function () {
      var acct = b.getAttribute('data-sinv-acct');
      if (acct !== 'corp' && acct !== 'founder') return;
      _sinvAcctOverride = acct;
      try { if (typeof capUiAcct !== 'undefined') capUiAcct = acct; } catch (e) {}
      done('眼下看的是' + _sinvAcctName(acct) + '，两个账户的持仓和钱分开算。');
    });
  });
  root.querySelectorAll('[data-sinv-buy]').forEach(function (b) {
    b.addEventListener('click', function () {
      var sym = b.getAttribute('data-sinv-buy');
      var q = sectorInvQuote(sym, 'buy', _sinvParams.buyQtyDefault);
      if (!q.ok) { done(q.msg); return; }
      if (!_sinvConfirm(_sinvAcctName(q.acct) + '买入' + q.name + ' '
        + q.qty.toLocaleString('zh-CN') + ' 股，每股 ' + _sinvMoneyC(q.priceC)
        + '，连费用共扣 ' + _sinvMoneyC(q.needC) + '，确认吗？')) return;
      var r = sectorInvBuy(sym, _sinvParams.buyQtyDefault);
      done(r && r.msg);
    });
  });
  root.querySelectorAll('[data-sinv-sell]').forEach(function (b) {
    b.addEventListener('click', function () {
      var sym = b.getAttribute('data-sinv-sell');
      var q = sectorInvQuote(sym, 'sell', 0);
      if (!q.ok) { done(q.msg); return; }
      if (!_sinvConfirm(_sinvAcctName(q.acct) + '卖出' + q.name + ' '
        + q.qty.toLocaleString('zh-CN') + ' 股，每股 ' + _sinvMoneyC(q.priceC)
        + '，扣费用后落袋 ' + _sinvMoneyC(q.proceedsC) + ' 进待交收，确认吗？')) return;
      var r = sectorInvSell(sym, 0);
      done(r && r.msg);
    });
  });
}
/* 资本页挂载：把同业投资卡摆到同业榜下方，按钮点完重画。 */
function sectorInvMount(el) {
  if (!el || typeof document === 'undefined' || !document.createElement) return;
  var card = document.createElement('div');
  card.innerHTML = '<div id="sectorInvBox"></div>';
  el.insertBefore(card, el.firstChild);
  var box = card.querySelector('#sectorInvBox');
  if (!box) return;
  var draw = function () {
    box.innerHTML = sectorInvCardHTML();
    sectorInvBind(box, draw);
  };
  draw();
}
