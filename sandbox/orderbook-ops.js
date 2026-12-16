/* ================= 同业股盘口挂单（sandbox/orderbook-ops.js）v3.34 A组 =================
 * 二十八家同业公司的股票不只按一个参考价买卖：盘口上坐着八路
 * 真实参与者——居民投资者、个人大户、公募基金、私募基金、
 * 保险资金、养老金、外资、量化席位，各有各的钱袋子、出手
 * 频率与脾气。价值型的保险、养老金、公募看营收增速与利润率，
 * 跌了敢接；动量型的私募、量化、大户跟涨跌走，涨时追、跌时
 * 跑；居民小额双向，买卖都挂一点；外资看城里大气候，宏观
 * 形势转暖多买、转冷多卖。每天每家公司各席位的挂单由日子、
 * 代码与席位定死，同一天每次打开同一副盘口，不掷骰子；
 * 限价都在参考价 ±9.5% 以内、一分钱一档、100 股一手，
 * 股数随席位钱袋子与公司市值缩放。
 * 撮合照真实股市规矩：价格优先、同价先挂先成交、可以部分
 * 成交，成交价取先挂单者的价——玩家限价买入撞上更便宜的
 * 卖单，价格改善归玩家。老板自己也能挂限价单：买单先冻住
 * 限价金额加预估费用，卖单先冻住可卖股数；先与今日盘口
 * 即时成交，余量挂着最多五个交易日，逐日结算、到期自动
 * 撤单退冻结，也可随时撤单。成交一律经同业投资账真扣真落
 * （sectorInvBuy/Sell 带成交价与冻结预付），单家成本上限、
 * 一天买一笔、T+1 照旧；成交时撞上限或冷却，这一笔挂单
 * 作废、冻结全退并明说。持仓估值只认同业参考价，盘口成交
 * 价只决定这一笔花多少、落多少，绝不另造一个估值价，股价
 * 涨了也不给任何账户加一分现金，卖掉才落袋。
 * 状态挂 GAME.state.cross.orderbook334（随全量克隆进存档，
 * 格式仍为 1），懒种子：只看盘口不落键，第一次挂单才落键；
 * 开局零挂单、旧档没有这一格照常打开。文案只写游戏世界里
 * 的事（盘口、挂单、成交、席位都是股市里的话），日期一律
 * 年月日，金额分记账。
 * 集成（集成组）接线点：
 *   - 拼版顺序排在 sector-index-ops.js、capital/capital.js、
 *     sector-invest-ops.js 之后（读同业参考价与证券账户）；
 *     macro-ops.js 在场时外资席位读宏观形势，不在场按中性。
 *   - 界面：资本页同业投资卡下方挂 orderBookMount(el) 一行
 *     （打开时先补跑到期结算）；或摆 orderBookCardHTML() 后
 *     orderBookBind(box, 重画函数)。
 *   - 日界调 orderBookTick(day) 一行（逐日结算挂单、到期退
 *     冻结，跳天也按挂单存续期逐日补）；读档后调
 *     orderBookRestore(存档里的 cross.orderbook334，旧档传
 *     undefined)。 */
var _obParams = {
  lot: 100,               /* 100 股一手，与同业投资同一规矩 */
  seatBand: 0.095,        /* 席位限价在参考价 ±9.5% 以内 */
  playerBand: 0.10,       /* 玩家限价在参考价 ±10% 以内 */
  validDays: 5,           /* 挂单最多挂五个交易日（含挂单当天） */
  orderCap: 50, fillCap: 40, logCap: 40,
  qtyCap: 1000000, priceCapC: 10000000,
};
var _obMsg = '';
var _obUiSym = null, _obUiSide = 'buy', _obUiPriceC = null;
var _obUiQty = 1000, _obUiAcct = null;
/* 八路席位：钱袋子（亿元，摆给老板看的规模）、出手频率、
 * 脾气（value 价值 / momentum 动量 / retail 居民双向 /
 * foreign 看大气候）、一笔挂单的钱量底子（分）。 */
var _obSeats = [
  { id: 'resident', name: '居民投资者', style: 'retail', fundYi: 2600, freq: 0.98,
    baseC: 900000000, stance: '千家万户的小钱，买卖都挂一点' },
  { id: 'big', name: '个人大户', style: 'momentum', fundYi: 180, freq: 0.85,
    baseC: 600000000, stance: '出手快，涨时追、跌时跑' },
  { id: 'mutual', name: '公募基金', style: 'value', fundYi: 5200, freq: 0.92,
    baseC: 4500000000, stance: '看增速与利润率，跌了敢接' },
  { id: 'private', name: '私募基金', style: 'momentum', fundYi: 2100, freq: 0.90,
    baseC: 3200000000, stance: '跟势头走，仓位挪得勤' },
  { id: 'insurance', name: '保险资金', style: 'value', fundYi: 6800, freq: 0.62,
    baseC: 5200000000, stance: '长钱慢出手，认准好公司低吸' },
  { id: 'pension', name: '养老金', style: 'value', fundYi: 5900, freq: 0.58,
    baseC: 4600000000, stance: '稳字当头，跌深了才伸手' },
  { id: 'foreign', name: '外资', style: 'foreign', fundYi: 3400, freq: 0.80,
    baseC: 3800000000, stance: '看城里大气候，暖时多买冷时多卖' },
  { id: 'quant', name: '量化席位', style: 'momentum', fundYi: 1500, freq: 0.99,
    baseC: 2600000000, stance: '贴着现价密密挂单，快进快出' },
];
function _obNum(v, lo, hi, dft) {
  var n = +v;
  if (!isFinite(n)) return dft;
  return Math.max(lo, Math.min(hi, n));
}
function _obClamp(v, lo, hi) {
  var n = +v;
  if (!isFinite(n)) return lo;
  return Math.max(lo, Math.min(hi, n));
}
/* 基本面强弱：增速/利润率读不到时按中性算（增速 8%、利润率
 * 10% 正好是零点），坏行情不把席位态度毒成 NaN。 */
function _obQuality(comp) {
  return _obClamp((_obNum(comp.growthPct, -50, 80, 8) - 8) / 16
    + (_obNum(comp.marginPct, -30, 60, 10) - 10) / 30, -1, 1);
}
function _obBadId(id) {
  return id == null || id === '' || id === '__proto__' || id === 'constructor' || id === 'prototype';
}
function _obDay() {
  try { return Math.floor(GAME.state.time.day); } catch (e) {}
  try { return (typeof gDay !== 'undefined' && isFinite(+gDay)) ? Math.floor(+gDay) : 214; } catch (e) { return 214; }
}
function _obDate(day) {
  try { if (typeof fmtDate === 'function') return fmtDate(day); } catch (e) {}
  var dt = new Date(2026, 4, 4 + (Math.floor(day) - 1));
  return dt.getFullYear() + '年' + (dt.getMonth() + 1) + '月' + dt.getDate() + '日';
}
function _obMoneyC(c) {
  var v = Math.round(+c || 0);
  return (v < 0 ? '-¥' : '¥') + Math.abs(v / 100).toLocaleString('zh-CN',
    { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}
function _obEsc(s) {
  return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;')
    .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
function _obHash(str) {
  var h = 2166136261, s = String(str);
  for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}
/* 确定性小量：同一把钥匙恒定，不掷骰子。unit 为 0..1，
 * noise 为 -1..1（三个均匀量叠加，近似正态）。 */
function _obUnit(key) {
  var h = _obHash(key);
  h = (Math.imul(h, 1664525) + 1013904223) >>> 0;
  return h / 4294967296;
}
function _obNoise(key) {
  return (_obUnit(key + '|a') + _obUnit(key + '|b') + _obUnit(key + '|c') - 1.5) / 1.5;
}
function _obComp(sym, day) {
  if (_obBadId(sym) || typeof sectorInvPriceOf !== 'function') return null;
  try { return sectorInvPriceOf(String(sym), day); } catch (e) { return null; }
}
function _obCompanies(day) {
  if (typeof sectorInvCompanies !== 'function') return [];
  try { return sectorInvCompanies(day) || []; } catch (e) { return []; }
}
function _obAcctName(acct) {
  return acct === 'corp' ? '集团证券账户' : '创始人个人证券账户';
}
function _obResolveAcct(want) {
  if (want != null) return (want === 'corp' || want === 'founder') ? want : null;
  if (_obUiAcct === 'corp' || _obUiAcct === 'founder') return _obUiAcct;
  try {
    if (typeof capUiAcct !== 'undefined' && (capUiAcct === 'corp' || capUiAcct === 'founder')) return capUiAcct;
  } catch (e) {}
  return 'founder';
}

/* ---------- 八席位挂单（只读演算，不落键不动账） ---------- */
/* 城里大气候给外资席位定调：增速与信心暖、利率不紧就多买。
 * 宏观形势不在场按中性，不编数。 */
function _obMacroScore() {
  try {
    if (typeof macroOpsView !== 'function') return 0;
    var v = macroOpsView();
    var x = v && v.indicators;
    if (!x) return 0;
    var s = (+x.gdp - 5.0) / 2.5 * 0.45 + (+x.confidence - 100) / 18 * 0.4
      - (+x.baseRate - 3.10) / 1.2 * 0.35 + (+x.income - 5.5) / 3 * 0.2;
    return _obClamp(isFinite(s) ? s : 0, -1, 1);
  } catch (e) { return 0; }
}
function orderBookSeats() {
  return _obSeats.map(function (s) {
    return { id: s.id, name: s.name, style: s.style, fundYi: s.fundYi,
      freq: s.freq, stance: s.stance };
  });
}
/* 一路席位今天对这家公司的态度：-1 一心卖、+1 一心买。 */
function _obSignal(seat, comp, day) {
  var key = 'ob|' + day + '|' + comp.sym + '|' + seat.id;
  var quality = _obQuality(comp);
  var chg = _obNum(comp.changePct, -9.8, 9.8, 0);
  var s;
  if (seat.style === 'value') {
    /* 看增速与利润率，跌了敢接、涨多了收手 */
    s = 0.55 * quality - chg * 0.22 + _obNoise(key + '|sig') * 0.12;
  } else if (seat.style === 'foreign') {
    s = _obMacroScore() * 0.8 + 0.25 * quality - chg * 0.05 + _obNoise(key + '|sig') * 0.10;
  } else if (seat.style === 'retail') {
    s = _obNoise(key + '|sig') * 0.55 + chg * 0.06;
    s = _obClamp(s, -0.7, 0.7); /* 居民双向，哪边都不下死手 */
  } else {
    /* 动量：跟涨跌走，涨时追、跌时跑 */
    s = chg * 0.34 + _obNoise(key + '|sig') * (seat.id === 'quant' ? 0.35 : 0.15);
  }
  return _obClamp(s, -1, 1);
}
/* 限价离参考价多远：价值型买单挂低、卖单挂高；动量型追涨
 * 杀跌贴得近；量化最贴现价；居民居中。 */
function _obOffset(seat, side, comp, day, ladder) {
  var key = 'ob|' + day + '|' + comp.sym + '|' + seat.id + '|' + side + '|' + ladder;
  var u = _obUnit(key + '|px');
  var quality = _obQuality(comp);
  var chg = _obNum(comp.changePct, -9.8, 9.8, 0) / 100;
  var off;
  if (seat.id === 'quant') {
    off = side === 'buy' ? -(0.0005 + u * 0.0055) : (0.0005 + u * 0.0055);
  } else if (seat.style === 'value') {
    off = side === 'buy'
      ? -(0.004 + u * 0.024) + quality * 0.008
      : (0.008 + u * 0.024) - quality * 0.004;
  } else if (seat.style === 'momentum') {
    off = side === 'buy'
      ? -0.002 + Math.max(0, chg) * 0.28 + u * 0.006
      : 0.002 - Math.max(0, -chg) * 0.28 - u * 0.006;
  } else if (seat.style === 'foreign') {
    var m = _obMacroScore();
    off = side === 'buy' ? -(0.003 + u * 0.014) + m * 0.008
      : (0.003 + u * 0.014) + m * 0.008;
  } else {
    off = side === 'buy' ? -(0.001 + u * 0.014) : (0.001 + u * 0.014);
  }
  if (ladder > 0) off += (side === 'buy' ? -1 : 1) * 0.0035 * ladder;
  return _obClamp(off, -_obParams.seatBand, _obParams.seatBand);
}
function _obSeatPriceC(seat, side, comp, day, ladder) {
  var ref = comp.priceC;
  var lo = Math.max(1, Math.ceil(ref * (1 - _obParams.seatBand)));
  var hi = Math.floor(ref * (1 + _obParams.seatBand));
  var p = Math.round(ref * (1 + _obOffset(seat, side, comp, day, ladder)));
  return Math.max(lo, Math.min(hi, Math.max(1, p)));
}
/* 某家公司某天八席位的全部挂单（只读）：同日同价同单。
 * 每路席位按态度分买卖两边钱量，态度越偏一边、另一边越薄；
 * 量化席位每边再多挂一档。 */
function orderBookSeatOrders(sym, day) {
  var d = (day == null) ? _obDay() : Math.round(_obNum(day, 1, 100000, _obDay()));
  var comp = _obComp(sym, d);
  if (!comp) return [];
  if (!(_obNum(comp.priceC, 0, _obParams.priceCapC, 0) > 0)) return [];
  var capScale = _obClamp(Math.sqrt(_obNum(comp.capYi, 1, 1000000000, 120) / 120), 0.45, 2.4);
  var out = [];
  _obSeats.forEach(function (seat, si) {
    var key = 'ob|' + d + '|' + comp.sym + '|' + seat.id;
    if (_obUnit(key + '|act') >= seat.freq) return; /* 今天没出手 */
    var signal = _obSignal(seat, comp, d);
    ['buy', 'sell'].forEach(function (side) {
      var weight = side === 'buy' ? (1 + signal) / 2 : (1 - signal) / 2;
      if (weight < 0.08) return; /* 一心向一边，另一边不挂 */
      var ladders = seat.id === 'quant' ? [0, 1] : [0];
      ladders.forEach(function (ladder) {
        var share = ladder === 0 ? (ladders.length > 1 ? 0.62 : 1) : 0.38;
        var notionalC = seat.baseC * capScale * weight * share
          * (0.55 + 0.9 * _obUnit(key + '|' + side + '|' + ladder + '|amt'));
        var priceC = _obSeatPriceC(seat, side, comp, d, ladder);
        var qty = Math.floor(notionalC / priceC / _obParams.lot) * _obParams.lot;
        if (qty < _obParams.lot) return;
        out.push({
          id: 'seat-' + seat.id + '-' + side + '-' + ladder,
          seatId: seat.id, seatName: seat.name, owner: 'seat',
          sym: comp.sym, side: side, priceC: priceC,
          qty: Math.min(qty, _obParams.qtyCap),
          seq: si * 100 + (side === 'buy' ? 0 : 10) + ladder
            + Math.floor(_obUnit(key + '|' + side + '|seq') * 5),
          signal: Math.round(signal * 100) / 100,
        });
      });
    });
  });
  return out;
}

/* ---------- 撮合（纯算式：不动钱、不落键） ----------
 * 价格优先、同价先挂先成交（序号小者先）、部分成交，
 * 成交价取先挂单者的价。入参挂单 {id, side, priceC, qty, seq}
 * 可带 seatId/seatName/owner；返回成交明细、未成交余单、
 * 成交量与成交均价。入参不被改动。 */
function orderBookMatch(orders) {
  var clean = (Array.isArray(orders) ? orders : []).filter(function (o) {
    return o && typeof o === 'object' && (o.side === 'buy' || o.side === 'sell')
      && isFinite(+o.priceC) && isFinite(+o.qty)
      && Math.round(+o.priceC) > 0 && Math.round(+o.qty) > 0;
  }).map(function (o, i) {
    /* 价量钳到盘口参数上限，天文数喂进来也产不出 Infinity */
    var priceC = Math.min(_obParams.priceCapC, Math.round(+o.priceC));
    var qty = Math.min(_obParams.qtyCap, Math.round(+o.qty));
    return {
      id: o.id == null ? 'o' + i : String(o.id),
      seatId: o.seatId || null, seatName: o.seatName || null,
      owner: o.owner || null, sym: o.sym || null,
      side: o.side, priceC: priceC,
      qty: qty, leftQty: qty,
      seq: isFinite(+o.seq) ? +o.seq : i,
    };
  });
  var buys = clean.filter(function (o) { return o.side === 'buy'; })
    .sort(function (a, b) { return b.priceC - a.priceC || a.seq - b.seq; });
  var sells = clean.filter(function (o) { return o.side === 'sell'; })
    .sort(function (a, b) { return a.priceC - b.priceC || a.seq - b.seq; });
  var trades = [], volumeQty = 0, amountC = 0;
  var bi = 0, si = 0;
  while (bi < buys.length && si < sells.length) {
    var b = buys[bi], s = sells[si];
    if (b.priceC < s.priceC) break; /* 买价够不着卖价，盘口就此分开 */
    var qty = Math.min(b.leftQty, s.leftQty);
    var priceC = b.seq <= s.seq ? b.priceC : s.priceC; /* 先挂单者的价 */
    trades.push({
      buyId: b.id, sellId: s.id,
      buySeatId: b.seatId, buySeatName: b.seatName,
      sellSeatId: s.seatId, sellSeatName: s.seatName,
      priceC: priceC, qty: qty, amountC: priceC * qty,
    });
    volumeQty += qty;
    amountC += priceC * qty;
    b.leftQty -= qty;
    s.leftQty -= qty;
    if (b.leftQty <= 0) bi++;
    if (s.leftQty <= 0) si++;
  }
  var remaining = clean.filter(function (o) { return o.leftQty > 0; }).map(function (o) {
    return { id: o.id, seatId: o.seatId, seatName: o.seatName, owner: o.owner,
      sym: o.sym, side: o.side, priceC: o.priceC, qty: o.leftQty, seq: o.seq };
  });
  return {
    trades: trades, remaining: remaining,
    volumeQty: volumeQty, amountC: amountC,
    vwapC: volumeQty > 0 ? Math.round(amountC / volumeQty) : 0,
  };
}
/* 五档盘口：未成交挂单按价聚合，买盘价高在前、卖盘价低在前。
 * 老板自己的挂单单列 mineQty，摆在同一档里看得见。 */
function _obLevels(remaining, side, myOrders) {
  var byPrice = {};
  var add = function (priceC, qty, mine) {
    var k = String(priceC);
    if (!byPrice[k]) byPrice[k] = { priceC: priceC, qty: 0, orders: 0, mineQty: 0 };
    byPrice[k].qty += qty;
    byPrice[k].orders += 1;
    if (mine) byPrice[k].mineQty += qty;
  };
  (remaining || []).forEach(function (o) {
    if (o.side === side) add(o.priceC, o.qty, false);
  });
  (myOrders || []).forEach(function (o) {
    if (o.side === side) add(o.priceC, o.qty - o.filledQty, true);
  });
  var levels = Object.keys(byPrice).map(function (k) { return byPrice[k]; });
  levels.sort(function (a, b) {
    return side === 'buy' ? b.priceC - a.priceC : a.priceC - b.priceC;
  });
  return levels.slice(0, 5);
}
/* 一家公司一天的盘口底账（只读）：席位挂单先彼此成交，
 * 余单成五档；八席位净买入与大单动向一并算好。 */
function _obBook(sym, day) {
  var d = (day == null) ? _obDay() : Math.round(_obNum(day, 1, 100000, _obDay()));
  var comp = _obComp(sym, d);
  if (!comp) return null;
  var seatOrders = orderBookSeatOrders(comp.sym, d);
  var matched = orderBookMatch(seatOrders);
  var flow = {};
  _obSeats.forEach(function (s) {
    flow[s.id] = { seatId: s.id, seatName: s.name, style: s.style,
      fundYi: s.fundYi, stance: s.stance, active: false,
      buyC: 0, sellC: 0, netC: 0, buyQty: 0, sellQty: 0 };
  });
  seatOrders.forEach(function (o) {
    if (flow[o.seatId]) flow[o.seatId].active = true;
  });
  matched.trades.forEach(function (t) {
    if (flow[t.buySeatId]) { flow[t.buySeatId].buyC += t.amountC; flow[t.buySeatId].buyQty += t.qty; }
    if (flow[t.sellSeatId]) { flow[t.sellSeatId].sellC += t.amountC; flow[t.sellSeatId].sellQty += t.qty; }
  });
  _obSeats.forEach(function (s) {
    flow[s.id].netC = flow[s.id].buyC - flow[s.id].sellC;
  });
  var bigTrades = matched.trades.slice()
    .sort(function (a, b) { return b.amountC - a.amountC; }).slice(0, 5)
    .map(function (t) {
      return { priceC: t.priceC, qty: t.qty, amountC: t.amountC,
        buySeatName: t.buySeatName, sellSeatName: t.sellSeatName,
        txt: t.buySeatName + '从' + t.sellSeatName + '手里接了 '
          + t.qty.toLocaleString('zh-CN') + ' 股，每股 ' + _obMoneyC(t.priceC)
          + '，一笔 ' + _obMoneyC(t.amountC) };
    });
  return {
    day: d, comp: comp, seatOrders: seatOrders,
    trades: matched.trades, remaining: matched.remaining,
    volumeQty: matched.volumeQty, amountC: matched.amountC, vwapC: matched.vwapC,
    seats: _obSeats.map(function (s) { return flow[s.id]; }),
    bigTrades: bigTrades,
  };
}

/* ---------- 状态：懒种子只看不落键、坏档清洗 ---------- */
function _obHasState() {
  try {
    return !!(typeof GAME !== 'undefined' && GAME.state && GAME.state.cross
      && GAME.state.cross.orderbook334
      && typeof GAME.state.cross.orderbook334 === 'object'
      && !Array.isArray(GAME.state.cross.orderbook334));
  } catch (e) { return false; }
}
function _obBlank(today) {
  return { v: 1, engagedDay: today, seq: 0, lastTickDay: today,
    orders: [], fills: [], log: [] };
}
function _obKnownSyms() {
  var list = _obCompanies(_obDay());
  if (!list.length) return null;
  var map = Object.create(null);
  list.forEach(function (c) { if (!_obBadId(c.sym)) map[c.sym] = c; });
  return map;
}
function _obCleanOrder(raw, today, known, refCache) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  if (_obBadId(raw.id) || _obBadId(raw.sym)) return null;
  var sym = String(raw.sym);
  if (known ? !Object.prototype.hasOwnProperty.call(known, sym)
    : !/^\d{6}\.(SH|SZ)$/.test(sym)) return null;
  if (raw.side !== 'buy' && raw.side !== 'sell') return null;
  if (raw.acct !== 'corp' && raw.acct !== 'founder') return null;
  var priceC = Math.round(_obNum(raw.priceC, 0, _obParams.priceCapC, 0));
  var qty = Math.floor(Math.round(_obNum(raw.qty, 0, _obParams.qtyCap, 0)) / _obParams.lot) * _obParams.lot;
  var filledQty = Math.min(qty, Math.round(_obNum(raw.filledQty, 0, _obParams.qtyCap, 0)));
  if (!(priceC > 0) || qty < _obParams.lot || filledQty >= qty) return null;
  var placedDay = Math.min(today, Math.round(_obNum(raw.placedDay, 1, 100000, today)));
  /* 挂单最多挂五个交易日：到期日钳到挂单日后四天，坏档
   * 写成挂一个月也不认。 */
  var expiryDay = Math.round(_obNum(raw.expiryDay, placedDay,
    placedDay + _obParams.validDays - 1,
    placedDay + _obParams.validDays - 1));
  /* 限价钳回参考价 ±10% 带内（与挂单时同一规矩）：挂单当天
   * 与今天两个参考价任一带内都算数——挂单后参考价挪了窝，
   * 不能把正经挂着的单子误杀；两个带都够不着的界外价钳到
   * 最近的带边，多冻的钱上层退回去。参考价读不到时不动价。 */
  if (known) {
    var refs = [];
    var cacheKey = sym + '|' + placedDay;
    var placedComp = refCache && Object.prototype.hasOwnProperty.call(refCache, cacheKey)
      ? refCache[cacheKey] : _obComp(sym, placedDay);
    if (refCache) refCache[cacheKey] = placedComp;
    if (placedComp && placedComp.priceC > 0) refs.push(placedComp.priceC);
    if (known[sym] && known[sym].priceC > 0) refs.push(known[sym].priceC);
    if (refs.length && !refs.some(function (ref) {
      return priceC >= Math.ceil(ref * (1 - _obParams.playerBand))
        && priceC <= Math.floor(ref * (1 + _obParams.playerBand));
    })) {
      var bandLo = Math.min.apply(null, refs.map(function (ref) {
        return Math.ceil(ref * (1 - _obParams.playerBand));
      }));
      var bandHi = Math.max.apply(null, refs.map(function (ref) {
        return Math.floor(ref * (1 + _obParams.playerBand));
      }));
      priceC = Math.max(bandLo, Math.min(bandHi, priceC));
    }
  }
  var remainQty = qty - filledQty;
  return {
    id: String(raw.id).slice(0, 40), sym: sym,
    name: known && known[sym] ? known[sym].name : String(raw.name || sym).slice(0, 40),
    side: raw.side, acct: raw.acct, priceC: priceC,
    qty: qty, filledQty: filledQty,
    placedDay: placedDay, expiryDay: expiryDay,
    seq: Math.round(_obNum(raw.seq, 0, 100000000, 0)),
    /* 负冻结、天文冻结收回界内：冻结钱至多限价金额加一截费用 */
    frozenC: raw.side === 'buy'
      ? Math.round(_obNum(raw.frozenC, 0, priceC * remainQty * 1.2 + 100000, 0)) : 0,
    frozenQty: raw.side === 'sell'
      ? Math.min(remainQty, Math.round(_obNum(raw.frozenQty, 0, _obParams.qtyCap, 0))) : 0,
  };
}
/* 坏单被清洗丢弃前，把它冻着的钱/股摘出来退回去：只认
 * 账户与方向对得上的，金额钳在合理界内，退多少由证券
 * 账户里真冻着的数把关，退不出账户里没有的钱。 */
function _obRawFrozenOrder(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  if (raw.side !== 'buy' && raw.side !== 'sell') return null;
  if (raw.acct !== 'corp' && raw.acct !== 'founder') return null;
  if (_obBadId(raw.sym)) return null;
  return {
    side: raw.side, acct: raw.acct, sym: String(raw.sym),
    frozenC: raw.side === 'buy'
      ? Math.round(_obNum(raw.frozenC, 0, 100000000000, 0)) : 0,
    frozenQty: raw.side === 'sell'
      ? Math.round(_obNum(raw.frozenQty, 0, _obParams.qtyCap, 0)) : 0,
  };
}
function _obClean(st) {
  if (!st || typeof st !== 'object' || Array.isArray(st)) return null;
  var today = _obDay();
  var known = _obKnownSyms();
  st.v = 1;
  st.engagedDay = Math.min(today, Math.round(_obNum(st.engagedDay, 0, 100000, 0)));
  st.seq = Math.round(_obNum(st.seq, 0, 100000000, 0));
  st.lastTickDay = Math.min(today, Math.round(_obNum(st.lastTickDay, 0, 100000, 0)));
  var seen = Object.create(null), orders = [], refCache = Object.create(null);
  (Array.isArray(st.orders) ? st.orders : []).forEach(function (raw) {
    var o = _obCleanOrder(raw, today, known, refCache);
    if (!o || seen[o.id] || orders.length >= _obParams.orderCap) {
      /* 被清洗挤掉的单子（超上限、重号、坏账）冻结不能留在
       * 账户里无单可退：按原冻结数当场退回可用/可卖。退不回
       * 去就把单子留着（哪怕超上限），下次清洗再退，不抹账。 */
      var drop = _obRawFrozenOrder(raw) || o;
      if (drop && (drop.frozenC > 0 || drop.frozenQty > 0)) {
        var back = _obRefund(drop);
        if (!back.ok && o && !seen[o.id]) {
          seen[o.id] = true;
          orders.push(o);
          if (o.seq > st.seq) st.seq = o.seq;
        }
      }
      return;
    }
    /* 清洗把限价/股数钳小后多冻的那截退回可用/可卖，账户
     * 冻结数与挂单冻结合计才对得上。 */
    var rawFrozen = _obRawFrozenOrder(raw);
    if (rawFrozen && (rawFrozen.frozenC > o.frozenC
      || rawFrozen.frozenQty > o.frozenQty)) {
      _obRefund({
        side: o.side, acct: o.acct, sym: o.sym,
        frozenC: Math.max(0, rawFrozen.frozenC - o.frozenC),
        frozenQty: Math.max(0, rawFrozen.frozenQty - o.frozenQty),
      });
    }
    seen[o.id] = true;
    orders.push(o);
    if (o.seq > st.seq) st.seq = o.seq;
  });
  st.orders = orders;
  st.fills = (Array.isArray(st.fills) ? st.fills : [])
    .filter(function (x) { return x && typeof x === 'object' && !_obBadId(x.sym); })
    .slice(0, _obParams.fillCap).map(function (x) {
      return {
        day: Math.round(_obNum(x.day, 0, 100000, 0)),
        sym: String(x.sym).slice(0, 20), name: String(x.name || x.sym).slice(0, 40),
        side: x.side === 'sell' ? 'sell' : 'buy',
        acct: x.acct === 'corp' ? 'corp' : 'founder',
        qty: Math.round(_obNum(x.qty, 0, _obParams.qtyCap, 0)),
        priceC: Math.round(_obNum(x.priceC, 0, _obParams.priceCapC, 0)),
        amountC: Math.round(_obNum(x.amountC, 0, 100000000000, 0)),
        feeC: Math.round(_obNum(x.feeC, 0, 100000000, 0)),
        orderId: String(x.orderId || '').slice(0, 40),
        counterparties: (Array.isArray(x.counterparties) ? x.counterparties : [])
          .filter(function (c) { return c && typeof c === 'object' && !_obBadId(c.seatId); })
          .slice(0, 8).map(function (c) {
            return { seatId: String(c.seatId).slice(0, 20),
              seatName: String(c.seatName || '').slice(0, 20),
              qty: Math.round(_obNum(c.qty, 0, _obParams.qtyCap, 0)),
              amountC: Math.round(_obNum(c.amountC, 0, 100000000000, 0)) };
          }),
      };
    }).filter(function (x) { return x.qty > 0 && x.priceC > 0; });
  st.log = (Array.isArray(st.log) ? st.log : [])
    .filter(function (x) { return x && typeof x === 'object' && x.text; })
    .slice(0, _obParams.logCap).map(function (x) {
      return { day: Math.round(_obNum(x.day, 0, 100000, 0)), text: String(x.text).slice(0, 320) };
    });
  return st;
}
function _obPeek() {
  if (!_obHasState()) return null;
  try { return _obClean(GAME.state.cross.orderbook334); } catch (e) { return null; }
}
function _obEnsure() {
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return null;
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object' || Array.isArray(GAME.state.cross)) {
    GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  if (!_obHasState()) GAME.state.cross.orderbook334 = _obBlank(_obDay());
  return _obClean(GAME.state.cross.orderbook334);
}
function _obLog(st, day, text) {
  st.log.unshift({ day: day, text: text });
  if (st.log.length > _obParams.logCap) st.log.length = _obParams.logCap;
  try { if (typeof feedAdd === 'function') feedAdd('资本市场', '盘口挂单', text, '经营'); } catch (e) {}
}
/* 退一笔挂单的冻结：买单退钱回可用、卖单放股回可卖。
 * 退不回去（账户对不上）就明说并留着单子，下次再退，
 * 不把冻结的钱股悄悄抹掉。 */
function _obRefund(order) {
  if (order.side === 'buy') {
    if (!(order.frozenC > 0)) return { ok: true, refundedC: 0, refundedQty: 0 };
    if (typeof sectorInvUnfreeze !== 'function') return { ok: false, msg: '冻结的钱眼下退不回去，先看证券账户。' };
    var r = sectorInvUnfreeze(order.acct, order.frozenC);
    if (!r.ok) return { ok: false, msg: r.msg };
    var amt = order.frozenC;
    order.frozenC = 0;
    return { ok: true, refundedC: amt, refundedQty: 0 };
  }
  if (!(order.frozenQty > 0)) return { ok: true, refundedC: 0, refundedQty: 0 };
  if (typeof sectorInvUnfreezeShares !== 'function') return { ok: false, msg: '冻结的股眼下放不回去，先看持仓。' };
  var r2 = sectorInvUnfreezeShares(order.acct, order.sym, order.frozenQty);
  if (!r2.ok) return { ok: false, msg: r2.msg };
  var q = order.frozenQty;
  order.frozenQty = 0;
  return { ok: true, refundedC: 0, refundedQty: q };
}
/* 读档后以存档为准：传存档里的 orderbook334，旧档传
 * undefined 删掉残留。过期挂单当场退冻结撤掉；退不回去的
 * 留着，等逐日结算再退。 */
function orderBookRestore(saved) {
  if (arguments.length === 0) return _obPeek();
  _obMsg = ''; _obUiSym = null; _obUiSide = 'buy';
  _obUiPriceC = null; _obUiQty = 1000; _obUiAcct = null;
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return null;
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object' || Array.isArray(GAME.state.cross)) {
    GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  if (saved && typeof saved === 'object' && !Array.isArray(saved)) {
    GAME.state.cross.orderbook334 = _obClean(JSON.parse(JSON.stringify(saved)));
    var st = GAME.state.cross.orderbook334;
    var today = _obDay();
    st.orders = st.orders.filter(function (o) {
      if (o.expiryDay >= today) return true;
      var back = _obRefund(o);
      if (!back.ok) return true; /* 退不回去先留着，不抹账 */
      _obLog(st, today, _obAcctName(o.acct) + '挂的' + o.name
        + (o.side === 'buy' ? '买单' : '卖单') + '已经过期，自动撤单，'
        + (back.refundedC > 0 ? '冻结的 ' + _obMoneyC(back.refundedC) + ' 退回可用。'
          : back.refundedQty > 0 ? '冻结的 ' + back.refundedQty.toLocaleString('zh-CN') + ' 股放回可卖。'
          : '没有冻结要退。'));
      return false;
    });
  } else {
    delete GAME.state.cross.orderbook334;
  }
  return _obPeek();
}
function _obOrderSnap(o) {
  return {
    id: o.id, sym: o.sym, name: o.name, side: o.side, acct: o.acct,
    acctName: _obAcctName(o.acct), priceC: o.priceC,
    qty: o.qty, filledQty: o.filledQty, remainQty: o.qty - o.filledQty,
    placedDay: o.placedDay, placedTxt: _obDate(o.placedDay),
    expiryDay: o.expiryDay, expiryTxt: _obDate(o.expiryDay),
    frozenC: o.frozenC, frozenQty: o.frozenQty,
  };
}

/* ---------- 玩家挂单：冻结、即时成交、余量挂着 ---------- */
/* 补跑结算时把日子推进到结算日再落账：同业投资账按结算日
 * 判一天买一笔、钳成交价、记买入日，补跑与逐日走结果一致；
 * 落完账把日子原样放回，不惊动外面的今天。 */
function _obAtDay(day, fn) {
  var savedDay = null, savedGDay = null, hasGDay = false;
  try {
    if (typeof GAME !== 'undefined' && GAME.state && GAME.state.time) {
      savedDay = GAME.state.time.day;
      GAME.state.time.day = day;
    }
  } catch (e) {}
  try {
    if (typeof gDay !== 'undefined') { hasGDay = true; savedGDay = gDay; gDay = day; }
  } catch (e) {}
  try { return fn(); } finally {
    try {
      if (savedDay != null && typeof GAME !== 'undefined' && GAME.state && GAME.state.time) {
        GAME.state.time.day = savedDay;
      }
    } catch (e) {}
    try { if (hasGDay) gDay = savedGDay; } catch (e) {}
  }
}
/* 把一笔挂单这一轮撞上的成交合成一笔真买卖（一天买一笔的
 * 规矩下不能拆成几笔连买）：成交价取各档成交的均价对齐到分，
 * 买入预付按成交股数占余量的比例从冻结里结，多冻的退回可用；
 * 卖出带上冻结股数成交，不重复扣可卖数。撞上限或冷却时
 * 同业投资账当场拒绝、零副作用，上层把整笔挂单作废退冻结。 */
function _obExecute(st, order, fills, day) {
  var filledQty = fills.reduce(function (s, f) { return s + f.qty; }, 0);
  var amountC = fills.reduce(function (s, f) { return s + f.priceC * f.qty; }, 0);
  if (!(filledQty > 0)) return { ok: true, filledQty: 0 };
  var execPriceC = Math.max(1, Math.round(amountC / filledQty));
  var remainBefore = order.qty - order.filledQty;
  var counterparties = [];
  fills.forEach(function (f) {
    var found = null;
    counterparties.forEach(function (c) { if (c.seatId === f.seatId) found = c; });
    if (!found) {
      found = { seatId: f.seatId, seatName: f.seatName, qty: 0, amountC: 0 };
      counterparties.push(found);
    }
    found.qty += f.qty;
    found.amountC += f.priceC * f.qty;
  });
  var r;
  if (order.side === 'buy') {
    var allocC = filledQty >= remainBefore ? order.frozenC
      : Math.round(order.frozenC * filledQty / remainBefore);
    r = _obAtDay(day, function () {
      return sectorInvBuy(order.sym, filledQty,
        { acct: order.acct, execPriceC: execPriceC, prepaidC: allocC });
    });
    if (!r.ok) return r;
    order.frozenC -= allocC;
  } else {
    r = _obAtDay(day, function () {
      return sectorInvSell(order.sym, filledQty,
        { acct: order.acct, execPriceC: execPriceC, frozenQty: filledQty });
    });
    if (!r.ok) return r;
    order.frozenQty = Math.max(0, order.frozenQty - filledQty);
  }
  order.filledQty += filledQty;
  var fill = {
    day: day, sym: order.sym, name: order.name, side: order.side,
    acct: order.acct, qty: filledQty, priceC: r.priceC,
    amountC: r.amountC, feeC: r.feeC, orderId: order.id,
    counterparties: counterparties,
  };
  st.fills.unshift(fill);
  if (st.fills.length > _obParams.fillCap) st.fills.length = _obParams.fillCap;
  var who = counterparties.map(function (c) { return c.seatName; }).join('、');
  var improveTxt = '';
  if (order.side === 'buy' && r.priceC < order.priceC) {
    improveTxt = '，比限价 ' + _obMoneyC(order.priceC) + ' 便宜，多冻的钱已退回可用';
  } else if (order.side === 'sell' && r.priceC > order.priceC) {
    improveTxt = '，比限价 ' + _obMoneyC(order.priceC) + ' 卖得高';
  }
  _obLog(st, day, _obAcctName(order.acct) + '的' + order.name
    + (order.side === 'buy' ? '买单' : '卖单') + '成交 '
    + filledQty.toLocaleString('zh-CN') + ' 股，每股 ' + _obMoneyC(r.priceC)
    + improveTxt + '，对手是' + who + '。'
    + (order.filledQty >= order.qty ? '这笔挂单全部成交。'
      : '还剩 ' + (order.qty - order.filledQty).toLocaleString('zh-CN') + ' 股挂着。'));
  return { ok: true, filledQty: filledQty, execPriceC: r.priceC,
    amountC: r.amountC, feeC: r.feeC, refundC: r.refundC || 0,
    proceedsC: r.proceedsC || 0, fill: fill, msg: r.msg };
}
/* 拿一笔挂单去撞某天盘口余单：先挂者价成交。immediate 为
 * 真时席位单在先（玩家新单撞今日盘口），为假时玩家单在先
 * （昨日挂单等今日席位单来撞）。返回成交明细与撞剩的席位单。 */
function _obMatchPlayer(order, seatRemaining, immediate) {
  var remainQty = order.qty - order.filledQty;
  var temp = {
    id: order.id, owner: 'player', sym: order.sym, side: order.side,
    priceC: order.priceC, qty: remainQty,
    seq: immediate ? 1000000000 + order.seq : -1000000000 + order.seq,
  };
  var matched = orderBookMatch(seatRemaining.concat([temp]));
  var fills = [];
  matched.trades.forEach(function (t) {
    if (t.buyId === order.id) {
      fills.push({ priceC: t.priceC, qty: t.qty,
        seatId: t.sellSeatId, seatName: t.sellSeatName });
    } else if (t.sellId === order.id) {
      fills.push({ priceC: t.priceC, qty: t.qty,
        seatId: t.buySeatId, seatName: t.buySeatName });
    }
  });
  return { fills: fills,
    seatRemaining: matched.remaining.filter(function (o) { return o.id !== order.id; }) };
}
/* 作废一笔挂单：冻结全退、单子撤掉、明说为什么。 */
function _obVoid(st, order, day, whyTxt) {
  var back = _obRefund(order);
  st.orders = st.orders.filter(function (o) { return o.id !== order.id; });
  var backTxt = back.ok
    ? (back.refundedC > 0 ? '冻结的 ' + _obMoneyC(back.refundedC) + ' 已退回可用。'
      : back.refundedQty > 0 ? '冻结的 ' + back.refundedQty.toLocaleString('zh-CN') + ' 股已放回可卖。'
      : '没有冻结要退。')
    : back.msg;
  var text = _obAcctName(order.acct) + '挂的' + order.name
    + (order.side === 'buy' ? '买单' : '卖单') + '作废：' + whyTxt + backTxt;
  _obLog(st, day, text);
  if (!back.ok) st.orders.push(order); /* 退不回去留着单子再退 */
  return { ok: false, voided: true, refundedC: back.refundedC || 0,
    refundedQty: back.refundedQty || 0, msg: text };
}
/* 集团证券账户买单冻结的是集团的钱，过大事门；创始人个人
 * 账户是老板自己的钱，不设门。门没过当场拒绝、一分不动。 */
function _obGate(amountC, opts, what) {
  if (typeof governanceMajorExecuteGate !== 'function') return null;
  var gate = null;
  try {
    gate = governanceMajorExecuteGate('invest', Math.round(amountC / 100), opts,
      { boardCheck: true, boardConsume: true });
  } catch (e) {
    return { ok: false, reason: 'gate', cost: Math.round(amountC / 100),
      msg: '老板那边还没核对清楚，' + what + '先放一放，核对完再办，一分没动。' };
  }
  if (!gate) return null;
  return {
    ok: false, reason: 'gate', cost: Math.round(amountC / 100),
    needFounderConfirm: !!gate.needFounderConfirm,
    founderMustDecide: !!gate.founderMustDecide,
    blockedBy: gate.blockedBy || [],
    msg: (gate.reason || '这件大事须你亲手拍板') + '。' + what + '要冻住 '
      + _obMoneyC(amountC) + '，没确认之前一分钱不动。',
  };
}
function _obGateRollback(opts) {
  try { if (typeof governanceMajorGateRollback === 'function') governanceMajorGateRollback(opts); } catch (e) {}
}
function _obGateCommit(opts) {
  try { if (typeof governanceMajorGateCommit === 'function') governanceMajorGateCommit(opts); } catch (e) {}
}
/* 挂限价单：{sym, side:'buy'|'sell', priceC, qty, acct}。
 * 价格须在参考价 ±10% 以内、一分钱一档，100 股一手。
 * 拒绝（越界/股数不对/钱不够冻结/可卖不够/没这家公司）
 * 零副作用不落键；成交时撞上限或冷却则整笔作废退冻结。 */
function orderBookPlace(input) {
  var arg = (input && typeof input === 'object' && !Array.isArray(input)) ? input : {};
  var today = _obDay();
  var acct = _obResolveAcct(arg.acct);
  if (!acct) return { ok: false, reason: 'acct', msg: '账户得是集团证券账户或创始人个人证券账户，一分没动。' };
  var comp = _obComp(arg.sym, today);
  if (!comp) return { ok: false, reason: 'none', msg: '没找着这家同业公司，先看同业榜再定，一分没动。' };
  var side = arg.side;
  if (side !== 'buy' && side !== 'sell') {
    return { ok: false, reason: 'side', msg: '挂单得定准是买还是卖，一分没动。' };
  }
  var priceC = Math.round(+arg.priceC);
  if (!isFinite(+arg.priceC) || !(priceC > 0)) {
    return { ok: false, reason: 'price', msg: '限价不对，先看盘口再定，一分没动。' };
  }
  var lo = Math.ceil(comp.priceC * (1 - _obParams.playerBand));
  var hi = Math.floor(comp.priceC * (1 + _obParams.playerBand));
  if (priceC < lo || priceC > hi) {
    return { ok: false, reason: 'band',
      msg: comp.name + '眼下参考价每股 ' + _obMoneyC(comp.priceC) + '，限价只能挂在 '
        + _obMoneyC(lo) + ' 到 ' + _obMoneyC(hi) + ' 之间（涨跌停一带），一分没动。' };
  }
  var qty = Math.round(+arg.qty);
  if (!isFinite(+arg.qty) || qty < _obParams.lot || qty % _obParams.lot !== 0
    || qty > _obParams.qtyCap) {
    return { ok: false, reason: 'lot', msg: '挂单要按 ' + _obParams.lot + ' 股一手来，股数定准了再挂，一分没动。' };
  }
  if (typeof sectorInvBuy !== 'function' || typeof sectorInvFreeze !== 'function') {
    return { ok: false, reason: 'account', msg: '证券账户眼下用不了，先去股票市场看看，一分没动。' };
  }
  var peek = _obPeek();
  if (peek && peek.orders.length >= _obParams.orderCap) {
    return { ok: false, reason: 'many', msg: '眼下挂着的单子已经够多了，先撤几笔再挂，一分没动。' };
  }
  /* 先冻结再落单：冻结不过当场拒绝，盘口账不落键 */
  var frozenC = 0, frozenQty = 0, estFeeC = 0, gated = false;
  if (side === 'buy') {
    var quote = sectorInvQuote(comp.sym, 'buy', qty, { acct: acct, execPriceC: priceC });
    if (!quote.ok) return quote;
    estFeeC = quote.feeC;
    if (acct === 'corp') {
      var blocked = _obGate(quote.needC, arg, '集团账户挂买单买' + comp.name);
      if (blocked) return blocked;
      gated = true;
    }
    var fr = sectorInvFreeze(acct, quote.needC);
    if (!fr.ok) { if (gated) _obGateRollback(arg); return fr; }
    frozenC = quote.needC;
  } else {
    var fs = sectorInvFreezeShares(acct, comp.sym, qty);
    if (!fs.ok) return fs;
    frozenQty = qty;
  }
  var st = _obEnsure();
  if (!st) {
    /* 冻结已成却落不了单：把冻结退回去，不留悬账 */
    if (frozenC > 0) sectorInvUnfreeze(acct, frozenC);
    if (frozenQty > 0) sectorInvUnfreezeShares(acct, comp.sym, frozenQty);
    if (gated) _obGateRollback(arg);
    return { ok: false, reason: 'state', msg: '眼下挂不了单，冻结已退回，一分没动。' };
  }
  st.seq += 1;
  var order = {
    id: 'OB' + today + '-' + st.seq, sym: comp.sym, name: comp.name,
    side: side, acct: acct, priceC: priceC, qty: qty, filledQty: 0,
    placedDay: today, expiryDay: today + _obParams.validDays - 1,
    seq: st.seq, frozenC: frozenC, frozenQty: frozenQty,
  };
  st.orders.push(order);
  if (st.lastTickDay < today) st.lastTickDay = today;
  /* 先与今日盘口即时成交，价格改善归玩家 */
  var book = _obBook(comp.sym, today);
  var hit = _obMatchPlayer(order, book ? book.remaining : [], true);
  var exec = { ok: true, filledQty: 0 };
  if (hit.fills.length) {
    exec = _obExecute(st, order, hit.fills, today);
    if (!exec.ok) {
      var voided = _obVoid(st, order, today, exec.msg.replace(/，一分没动。$/, '。'));
      voided.reason = exec.reason;
      if (gated) _obGateRollback(arg);
      return voided;
    }
  }
  var doneAll = order.filledQty >= order.qty;
  if (doneAll) st.orders = st.orders.filter(function (o) { return o.id !== order.id; });
  var msg;
  if (doneAll) {
    msg = '✔ ' + _obAcctName(acct) + '挂的' + comp.name
      + (side === 'buy' ? '买单' : '卖单') + '全部成交 '
      + qty.toLocaleString('zh-CN') + ' 股，每股 ' + _obMoneyC(exec.execPriceC)
      + (side === 'buy' && exec.execPriceC < priceC
        ? '，比限价 ' + _obMoneyC(priceC) + ' 便宜，多冻的钱已退回可用。' : '。');
  } else if (exec.filledQty > 0) {
    msg = '✔ ' + _obAcctName(acct) + '挂的' + comp.name
      + (side === 'buy' ? '买单' : '卖单') + '先成交 '
      + exec.filledQty.toLocaleString('zh-CN') + ' 股，每股 ' + _obMoneyC(exec.execPriceC)
      + '；还剩 ' + (qty - order.filledQty).toLocaleString('zh-CN') + ' 股按限价 '
      + _obMoneyC(priceC) + ' 挂着，' + _obDate(order.expiryDay) + '前有效，可随时撤单。';
  } else {
    msg = '✔ ' + _obAcctName(acct) + '已挂' + comp.name
      + (side === 'buy' ? '买单' : '卖单') + ' ' + qty.toLocaleString('zh-CN')
      + ' 股，限价每股 ' + _obMoneyC(priceC) + '，'
      + (side === 'buy' ? '冻住 ' + _obMoneyC(frozenC) + '（含预估费用 ' + _obMoneyC(estFeeC) + '）'
        : '冻住 ' + frozenQty.toLocaleString('zh-CN') + ' 股')
      + '等成交，' + _obDate(order.expiryDay) + '前有效，可随时撤单退冻结。';
  }
  if (!doneAll && exec.filledQty <= 0) _obLog(st, today, msg.replace(/^✔ /, ''));
  if (gated) _obGateCommit(arg);
  return { ok: true, order: _obOrderSnap(order), filledQty: exec.filledQty || 0,
    execPriceC: exec.execPriceC || 0, refundC: exec.refundC || 0,
    restingQty: doneAll ? 0 : qty - order.filledQty, msg: msg };
}
/* 撤单：冻结全退回。单子不在了当场明说，一分不动。 */
function orderBookCancel(id) {
  var st = _obPeek();
  var order = null;
  if (st) st.orders.forEach(function (o) { if (o.id === String(id)) order = o; });
  if (!order) {
    return { ok: false, reason: 'none', msg: '这笔挂单不在了，可能已经成交或过期，一分没动。' };
  }
  var back = _obRefund(order);
  if (!back.ok) return { ok: false, reason: 'frozen', msg: back.msg };
  st.orders = st.orders.filter(function (o) { return o.id !== order.id; });
  var text = _obAcctName(order.acct) + '撤掉' + order.name
    + (order.side === 'buy' ? '买单' : '卖单') + '，还剩 '
    + (order.qty - order.filledQty).toLocaleString('zh-CN') + ' 股没成交，'
    + (back.refundedC > 0 ? '冻结的 ' + _obMoneyC(back.refundedC) + ' 已退回可用。'
      : back.refundedQty > 0 ? '冻结的 ' + back.refundedQty.toLocaleString('zh-CN') + ' 股已放回可卖。'
      : '没有冻结要退。');
  _obLog(st, _obDay(), text);
  return { ok: true, order: _obOrderSnap(order),
    refundedC: back.refundedC, refundedQty: back.refundedQty, msg: '✔ ' + text };
}

/* ---------- 逐日结算：补跑、到期退冻结 ----------
 * 按日子一格一格往前结算挂着的单：过期先撤单退冻结，没过期
 * 的拿去撞当天盘口（玩家单在先，按玩家限价成交）。一次至多
 * 补十天，跳得更远时更早的日子算术跳过、过期单照样退冻结，
 * 不挂死。没挂过单时调用不落键。 */
function orderBookTick(day) {
  var out = { ok: true, settledDays: 0, filled: 0, filledQty: 0,
    expired: 0, voided: 0, msgs: [] };
  var st = _obPeek();
  if (!st) return out;
  var today = _obDay();
  /* 目标日钳到今天：传未来日子等同今天，不提前结算真钱 */
  var target = (day == null) ? today
    : Math.min(today, Math.round(_obNum(day, 1, 100000, today)));
  if (target <= st.lastTickDay) return out;
  /* 只走挂单存续期内的日子（挂单日次日到到期日次日）：跳天
   * 再远也不漏掉到期前的成交；没单的日子直接跳过，不挂死。
   * 已过期还没退成冻结的单子，今天再退一回。 */
  var daySet = Object.create(null), days = [];
  st.orders.forEach(function (order) {
    var from = Math.max(st.lastTickDay + 1, order.placedDay + 1);
    var to = Math.min(target, order.expiryDay + 1);
    for (var d = from; d <= to; d++) {
      if (!daySet[d]) { daySet[d] = true; days.push(d); }
    }
    if (order.expiryDay < target && !daySet[target]) {
      daySet[target] = true; days.push(target);
    }
  });
  days.sort(function (a, b) { return a - b; });
  days.forEach(function (d) {
    out.settledDays += 1;
    var seatLeft = {}; /* 当天每家公司撞剩的席位单，多笔玩家单共用一副盘口 */
    st.orders.slice()
      .sort(function (a, b) { return a.seq - b.seq; })
      .forEach(function (order) {
        if (st.orders.indexOf(order) < 0) return;
        if (order.expiryDay < d) {
          var back = _obRefund(order);
          if (!back.ok) return; /* 退不回去留着，下次再退 */
          st.orders = st.orders.filter(function (o) { return o.id !== order.id; });
          out.expired += 1;
          var text = _obAcctName(order.acct) + '挂的' + order.name
            + (order.side === 'buy' ? '买单' : '卖单') + '挂满五天没成交完，'
            + _obDate(d) + '自动撤单，'
            + (back.refundedC > 0 ? '冻结的 ' + _obMoneyC(back.refundedC) + ' 退回可用。'
              : back.refundedQty > 0 ? '冻结的 ' + back.refundedQty.toLocaleString('zh-CN') + ' 股放回可卖。'
              : '没有冻结要退。');
          _obLog(st, d, text);
          out.msgs.push(text);
          return;
        }
        if (order.placedDay >= d) return; /* 挂单当天已即时撞过盘口 */
        if (!Object.prototype.hasOwnProperty.call(seatLeft, order.sym)) {
          var book = _obBook(order.sym, d);
          seatLeft[order.sym] = book ? book.remaining : [];
        }
        var hit = _obMatchPlayer(order, seatLeft[order.sym], false);
        seatLeft[order.sym] = hit.seatRemaining;
        if (!hit.fills.length) return;
        var exec = _obExecute(st, order, hit.fills, d);
        if (!exec.ok) {
          var voided = _obVoid(st, order, d, exec.msg.replace(/，一分没动。$/, '。'));
          out.voided += 1;
          out.msgs.push(voided.msg);
          return;
        }
        out.filled += 1;
        out.filledQty += exec.filledQty;
        out.msgs.push(_obDate(d) + '，' + _obAcctName(order.acct) + '挂的'
          + order.name + (order.side === 'buy' ? '买单' : '卖单') + '成交 '
          + exec.filledQty.toLocaleString('zh-CN') + ' 股，每股 '
          + _obMoneyC(exec.execPriceC) + '。');
        if (order.filledQty >= order.qty) {
          st.orders = st.orders.filter(function (o) { return o.id !== order.id; });
        }
      });
  });
  st.lastTickDay = target;
  return out;
}

/* ---------- 一屏读数（只读，不落键） ---------- */
function orderBookView(sym, day) {
  var d = (day == null) ? _obDay() : Math.round(_obNum(day, 1, 100000, _obDay()));
  var companies = _obCompanies(d);
  var comp = sym == null
    ? (companies[0] ? _obComp(companies[0].sym, d) : null)
    : _obComp(sym, d);
  if (!comp) {
    return { ok: false, reason: 'none', day: d, dateTxt: _obDate(d),
      msg: '没找着这家同业公司，先看同业榜再定。',
      companies: companies.map(function (c) {
        return { sym: c.sym, name: c.name, sectorName: c.sectorName,
          priceC: c.priceC, changePct: c.changePct };
      }) };
  }
  var book = _obBook(comp.sym, d);
  var st = _obPeek();
  var myOpen = st ? st.orders.filter(function (o) {
    return o.sym === comp.sym && o.placedDay <= d && o.expiryDay >= d;
  }) : [];
  var acct = _obResolveAcct(null);
  /* 老板当天在这家公司的成交也进成交量与席位动向 */
  var myFills = st ? st.fills.filter(function (f) {
    return f.sym === comp.sym && f.day === d;
  }) : [];
  var seats = book.seats.map(function (s) {
    return { seatId: s.seatId, seatName: s.seatName, style: s.style,
      fundYi: s.fundYi, stance: s.stance, active: s.active,
      buyC: s.buyC, sellC: s.sellC, netC: s.netC,
      buyQty: s.buyQty, sellQty: s.sellQty };
  });
  var volumeQty = book.volumeQty, amountC = book.amountC;
  myFills.forEach(function (f) {
    volumeQty += f.qty;
    amountC += f.amountC;
    f.counterparties.forEach(function (c) {
      seats.forEach(function (s) {
        if (s.seatId !== c.seatId) return;
        if (f.side === 'buy') { s.sellC += c.amountC; s.sellQty += c.qty; }
        else { s.buyC += c.amountC; s.buyQty += c.qty; }
        s.netC = s.buyC - s.sellC;
        s.active = true;
      });
    });
  });
  seats.forEach(function (s) {
    s.stanceTxt = !s.active ? '今天没出手'
      : s.netC > 0 ? '▲ 净买入 ' + _obMoneyC(s.netC)
      : s.netC < 0 ? '▼ 净卖出 ' + _obMoneyC(-s.netC) : '● 买卖相抵';
  });
  var vwapC = volumeQty > 0 ? Math.round(amountC / volumeQty) : 0;
  var holding = null, usableC = null, secFrozenC = null;
  try {
    if (typeof sectorInvView === 'function') {
      var sv = sectorInvView(acct);
      usableC = sv.secUsableC;
      secFrozenC = sv.secFrozenC;
      sv.rows.forEach(function (r) { if (r.sym === comp.sym) holding = r; });
    }
  } catch (e) {}
  return {
    ok: true, day: d, dateTxt: _obDate(d), engaged: !!st,
    sym: comp.sym, name: comp.name, kind: comp.kind, sectorName: comp.sectorName,
    refPriceC: comp.priceC, changePct: comp.changePct, capYi: comp.capYi,
    growthPct: comp.growthPct, marginPct: comp.marginPct,
    acct: acct, acctName: _obAcctName(acct),
    usableC: usableC, secFrozenC: secFrozenC,
    holdingQty: holding ? holding.qty : 0,
    availQty: holding ? holding.availQty : 0,
    frozenQty: holding ? holding.frozenQty : 0,
    bids: _obLevels(book.remaining, 'buy', myOpen),
    asks: _obLevels(book.remaining, 'sell', myOpen),
    trades: book.trades.slice(0, 20).map(function (t) {
      return { priceC: t.priceC, qty: t.qty, amountC: t.amountC,
        buySeatName: t.buySeatName, sellSeatName: t.sellSeatName };
    }),
    volumeQty: volumeQty, amountC: amountC, vwapC: vwapC,
    vwapDiffPct: vwapC > 0
      ? Math.round((vwapC / comp.priceC - 1) * 10000) / 100 : 0,
    seats: seats, bigTrades: book.bigTrades,
    myOrders: st ? st.orders.map(_obOrderSnap) : [],
    recentFills: st ? st.fills.slice(0, 8).map(function (f) {
      return { day: f.day, dateTxt: _obDate(f.day), sym: f.sym, name: f.name,
        side: f.side, acct: f.acct, qty: f.qty, priceC: f.priceC,
        amountC: f.amountC, feeC: f.feeC,
        txt: _obDate(f.day) + ' · ' + _obAcctName(f.acct)
          + (f.side === 'buy' ? '买入' : '卖出') + f.name + ' '
          + f.qty.toLocaleString('zh-CN') + ' 股，每股 ' + _obMoneyC(f.priceC) };
    }) : [],
    log: st ? st.log.slice(0, 6) : [],
    companies: companies.map(function (c) {
      return { sym: c.sym, name: c.name, sectorName: c.sectorName,
        priceC: c.priceC, changePct: c.changePct };
    }),
  };
}

/* ---------- 界面卡：盘口、席位动向、挂单表单 ---------- */
var _obBtnStyle = 'min-height:44px;padding:10px 14px;margin:4px 6px 4px 0;'
  + 'border-radius:10px;border:1px solid var(--line,#888);';
var _obInputStyle = 'min-height:44px;padding:8px 10px;border-radius:10px;'
  + 'border:1px solid var(--line,#888);font-size:14px;font-weight:700;';
function _obLevelRows(levels, side) {
  if (!levels.length) {
    return '<div style="font-size:12px;color:var(--mut);font-weight:700;padding:4px 0">'
      + (side === 'buy' ? '买盘眼下没人挂单。' : '卖盘眼下没人挂单。') + '</div>';
  }
  var maxQty = Math.max.apply(null, levels.map(function (l) { return l.qty; }));
  return levels.map(function (l, i) {
    var color = side === 'buy' ? '#d33' : '#1a9e54';
    var barW = maxQty > 0 ? Math.round(l.qty / maxQty * 100) : 0;
    return '<div style="display:flex;gap:10px;align-items:center;padding:4px 0;'
      + 'border-bottom:1px solid var(--line,rgba(128,128,128,.2));font-size:12.5px;font-weight:700">'
      + '<span style="min-width:52px;color:var(--mut)">' + (side === 'buy' ? '买' : '卖') + (i + 1) + '</span>'
      + '<span style="min-width:84px;color:' + color + ';font-weight:800">' + _obMoneyC(l.priceC) + '</span>'
      + '<span style="flex:1;position:relative;min-width:80px">'
      + '<span style="position:absolute;left:0;top:2px;bottom:2px;width:' + barW + '%;'
      + 'background:' + color + ';opacity:.16;border-radius:4px"></span>'
      + '<span style="position:relative">' + l.qty.toLocaleString('zh-CN') + ' 股</span></span>'
      + (l.mineQty > 0
        ? '<span style="color:var(--mut)">其中我的 ' + l.mineQty.toLocaleString('zh-CN') + ' 股</span>' : '')
      + '</div>';
  }).join('');
}
function orderBookCardHTML() {
  var msg = _obMsg;
  _obMsg = '';
  var v = orderBookView(_obUiSym);
  if (!v.ok) {
    return '<div class="miniCard glass" id="orderBookCard" style="margin-bottom:12px">'
      + '<h4>同业股盘口</h4><div style="font-size:12px;color:var(--mut);font-weight:700">'
      + '同业公司名单眼下暂缺，先看七行业指数。</div></div>';
  }
  if (_obUiPriceC == null) _obUiPriceC = v.refPriceC;
  var priceC = Math.max(1, Math.round(_obUiPriceC));
  var qty = Math.max(_obParams.lot, Math.round(_obUiQty / _obParams.lot) * _obParams.lot);
  var quote = null;
  try {
    quote = sectorInvQuote(v.sym, _obUiSide, qty,
      { acct: v.acct, execPriceC: priceC });
  } catch (e) {}
  var diffPct = Math.round((priceC / v.refPriceC - 1) * 10000) / 100;
  var preview = '';
  if (quote && quote.ok && _obUiSide === 'buy') {
    preview = '挂买单先冻住 ' + _obMoneyC(quote.needC) + '（含预估费用 '
      + _obMoneyC(quote.feeC) + '），成交价比限价便宜时多冻的退回可用，撤单全退。';
  } else if (quote && quote.ok) {
    preview = '挂卖单先冻住 ' + qty.toLocaleString('zh-CN') + ' 股，眼下可卖 '
      + v.availQty.toLocaleString('zh-CN') + ' 股；按限价成交扣费用后约落袋 '
      + _obMoneyC(quote.proceedsC) + ' 进待交收，撤单把股放回可卖。';
  }
  var chgColor = v.changePct > 0 ? '#d33' : v.changePct < 0 ? '#1a9e54' : 'var(--mut)';
  var options = v.companies.map(function (c) {
    return '<option value="' + _obEsc(c.sym) + '"'
      + (c.sym === v.sym ? ' selected' : '') + '>'
      + _obEsc(c.name) + '（' + _obEsc(c.sectorName) + '）每股 ' + _obMoneyC(c.priceC)
      + '</option>';
  }).join('');
  var seatRows = v.seats.map(function (s) {
    var color = s.netC > 0 ? '#d33' : s.netC < 0 ? '#1a9e54' : 'var(--mut)';
    return '<div style="display:flex;gap:10px;flex-wrap:wrap;padding:5px 0;'
      + 'border-bottom:1px solid var(--line,rgba(128,128,128,.2));font-size:12px;font-weight:700">'
      + '<span style="min-width:96px">' + _obEsc(s.seatName) + '</span>'
      + '<span style="color:var(--mut);flex:1;min-width:180px">' + _obEsc(s.stance)
      + ' · 钱袋子约 ' + s.fundYi.toLocaleString('zh-CN') + ' 亿元</span>'
      + '<span style="color:' + color + ';font-weight:800">' + _obEsc(s.stanceTxt) + '</span></div>';
  }).join('');
  var myRows = v.myOrders.length ? v.myOrders.map(function (o) {
    return '<div style="display:flex;gap:10px;flex-wrap:wrap;align-items:center;padding:5px 0;'
      + 'border-bottom:1px solid var(--line,rgba(128,128,128,.2));font-size:12.5px;font-weight:700">'
      + '<span class="pill blue">挂单中</span>'
      + '<span>' + _obEsc(o.acctName) + (o.side === 'buy' ? '买入' : '卖出')
      + _obEsc(o.name) + ' 还剩 ' + o.remainQty.toLocaleString('zh-CN')
      + ' 股，限价每股 ' + _obMoneyC(o.priceC) + '，' + _obEsc(o.expiryTxt) + '前有效</span>'
      + '<button class="actBtn blue" data-ob-cancel="' + _obEsc(o.id) + '" style="'
      + _obBtnStyle + '">撤单退冻结</button></div>';
  }).join('')
    : '<div style="font-size:12px;color:var(--mut);font-weight:700;padding:4px 0">眼下没有挂着的单子。</div>';
  var fillRows = v.recentFills.length
    ? '<div style="font-size:11.5px;color:var(--mut);font-weight:700;line-height:1.7">'
      + v.recentFills.slice(0, 5).map(function (f) { return _obEsc(f.txt); }).join('<br>') + '</div>'
    : '<div style="font-size:12px;color:var(--mut);font-weight:700">还没有挂单成交过。</div>';
  var bigRows = v.bigTrades.length
    ? '<div style="font-size:11.5px;font-weight:700;line-height:1.7">'
      + v.bigTrades.slice(0, 3).map(function (t) { return '· ' + _obEsc(t.txt); }).join('<br>') + '</div>'
    : '<div style="font-size:12px;color:var(--mut);font-weight:700">今天盘口还没成交，买卖两边都在等价。</div>';
  return '<div class="miniCard glass" id="orderBookCard" style="margin-bottom:12px">'
    + '<h4>同业股盘口</h4>'
    + '<div class="cpNote" style="margin:6px 0">' + _obEsc(v.dateTxt) + '，'
    + _obEsc(v.name) + '（' + _obEsc(v.sectorName) + ' · ' + _obEsc(v.kind)
    + '）参考价每股 ' + _obMoneyC(v.refPriceC) + '，今日'
    + '<span style="color:' + chgColor + ';font-weight:800">'
    + (v.changePct > 0 ? '▲ +' : v.changePct < 0 ? '▼ ' : '● ')
    + _obNum(v.changePct, -99, 99, 0).toFixed(2) + '%</span>'
    + '，市值约 ' + _obNum(v.capYi, 0, 1000000000, 0).toLocaleString('zh-CN') + ' 亿元，营收增速 '
    + (v.growthPct > 0 ? '+' : '') + _obNum(v.growthPct, -999, 999, 0).toFixed(1) + '%、利润率 '
    + _obNum(v.marginPct, -999, 999, 0).toFixed(1) + '%。盘口上八路资金各挂各的价，价格优先、'
    + '同价先挂先成交；老板挂的限价单撞上更便宜的卖单，便宜归老板。'
    + '持仓估值只认参考价，成交价只定这一笔的钱，卖掉才落袋。</div>'
    + '<div style="display:flex;gap:10px;flex-wrap:wrap;align-items:center;margin:6px 0">'
    + '<label style="font-size:12px;font-weight:800">看哪家 '
    + '<select data-ob-sym style="' + _obInputStyle + '">' + options + '</select></label>'
    + '<span style="font-size:12px;font-weight:700">今日成交 '
    + v.volumeQty.toLocaleString('zh-CN') + ' 股'
    + (v.vwapC > 0 ? '，成交均价每股 ' + _obMoneyC(v.vwapC) + '，比参考价'
      + (v.vwapDiffPct > 0 ? '高 ' : v.vwapDiffPct < 0 ? '低 ' : '')
      + Math.abs(v.vwapDiffPct).toFixed(2) + '%' : '，还没成交') + '</span></div>'
    + '<div><button class="actBtn' + (v.acct === 'founder' ? '' : ' blue')
    + '" data-ob-acct="founder" aria-pressed="' + (v.acct === 'founder') + '" style="'
    + _obBtnStyle + '">' + (v.acct === 'founder' ? '● ' : '') + '创始人个人账户</button>'
    + '<button class="actBtn' + (v.acct === 'corp' ? '' : ' blue')
    + '" data-ob-acct="corp" aria-pressed="' + (v.acct === 'corp') + '" style="'
    + _obBtnStyle + '">' + (v.acct === 'corp' ? '● ' : '') + '集团账户</button>'
    + '<span style="font-size:12px;font-weight:700">眼下看的是' + _obEsc(v.acctName)
    + (v.usableC == null ? '，账户还没开，先去股票市场开户'
      : '，能用的钱 ' + _obMoneyC(v.usableC)
        + (v.secFrozenC > 0 ? '，冻着 ' + _obMoneyC(v.secFrozenC) : '')
        + '；持有' + _obEsc(v.name) + ' ' + v.holdingQty.toLocaleString('zh-CN')
        + ' 股，可卖 ' + v.availQty.toLocaleString('zh-CN') + ' 股')
    + '</span></div>'
    + '<div style="display:flex;gap:18px;flex-wrap:wrap;margin-top:6px">'
    + '<div style="flex:1;min-width:260px"><div style="font-size:12.5px;font-weight:800">卖盘五档</div>'
    + _obLevelRows(v.asks, 'sell') + '</div>'
    + '<div style="flex:1;min-width:260px"><div style="font-size:12.5px;font-weight:800">买盘五档</div>'
    + _obLevelRows(v.bids, 'buy') + '</div></div>'
    + '<div style="font-size:12.5px;font-weight:800;margin-top:10px">八路资金今天的动向</div>'
    + seatRows
    + '<div style="font-size:12.5px;font-weight:800;margin-top:10px">大单动向</div>' + bigRows
    + '<div style="font-size:12.5px;font-weight:800;margin-top:12px">我要挂单</div>'
    + '<div><button class="actBtn' + (_obUiSide === 'buy' ? '' : ' blue')
    + '" data-ob-side="buy" aria-pressed="' + (_obUiSide === 'buy') + '" style="'
    + _obBtnStyle + '">' + (_obUiSide === 'buy' ? '● ' : '') + '挂买单</button>'
    + '<button class="actBtn' + (_obUiSide === 'sell' ? '' : ' blue')
    + '" data-ob-side="sell" aria-pressed="' + (_obUiSide === 'sell') + '" style="'
    + _obBtnStyle + '">' + (_obUiSide === 'sell' ? '● ' : '') + '挂卖单</button></div>'
    + '<div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin:4px 0">'
    + '<label for="obPriceInput" style="font-size:12px;font-weight:800">限价（元/股）</label>'
    + '<button class="actBtn blue" data-ob-tick="-1" style="' + _obBtnStyle + '">− 一档</button>'
    + '<input id="obPriceInput" data-ob-price type="number" inputmode="decimal" step="0.01" min="0.01" value="'
    + (priceC / 100).toFixed(2) + '" style="' + _obInputStyle + 'width:110px">'
    + '<button class="actBtn blue" data-ob-tick="1" style="' + _obBtnStyle + '">＋ 一档</button>'
    + '<span style="font-size:12px;font-weight:700">比参考价'
    + (diffPct > 0 ? '高 ' : diffPct < 0 ? '低 ' : '齐平 ')
    + (diffPct !== 0 ? Math.abs(diffPct).toFixed(2) + '%' : '') + '</span></div>'
    + '<div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin:4px 0">'
    + '<label for="obQtyInput" style="font-size:12px;font-weight:800">股数</label>'
    + '<input id="obQtyInput" data-ob-qty type="number" inputmode="numeric" step="100" min="100" value="' + qty
    + '" style="' + _obInputStyle + 'width:130px">'
    + '<span style="font-size:12px;font-weight:700">100 股一手，挂着最多五天，到期自动撤单退冻结</span></div>'
    + '<div style="font-size:12px;font-weight:700;line-height:1.7">' + _obEsc(preview) + '</div>'
    + '<div><button class="actBtn" data-ob-place style="' + _obBtnStyle + '">'
    + (_obUiSide === 'buy' ? '挂买单' : '挂卖单') + ' ' + qty.toLocaleString('zh-CN')
    + ' 股 · 限价 ' + _obMoneyC(priceC) + '</button></div>'
    + '<div class="toolRow"><span class="cnt obMsg" role="status" aria-live="polite">'
    + _obEsc(msg) + '</span></div>'
    + '<div style="font-size:12.5px;font-weight:800;margin-top:10px">我的挂单</div>' + myRows
    + '<div style="font-size:12.5px;font-weight:800;margin-top:10px">近期成交</div>' + fillRows
    + '</div>';
}
function _obConfirm(text) {
  try { return typeof confirm === 'function' ? !!confirm(text) : false; } catch (e) { return false; }
}
function orderBookBind(root, rerender) {
  if (!root || !root.querySelectorAll) return;
  var done = function (m) {
    _obMsg = m || '';
    if (typeof rerender === 'function') rerender();
  };
  var readForm = function () {
    var p = root.querySelector('[data-ob-price]');
    var q = root.querySelector('[data-ob-qty]');
    if (p && isFinite(+p.value) && +p.value > 0) _obUiPriceC = Math.round(+p.value * 100);
    if (q && isFinite(+q.value) && +q.value > 0) _obUiQty = Math.round(+q.value);
  };
  root.querySelectorAll('[data-ob-sym]').forEach(function (sel) {
    sel.addEventListener('change', function () {
      _obUiSym = sel.value;
      _obUiPriceC = null; /* 换一家按新参考价起步 */
      done('');
    });
  });
  root.querySelectorAll('[data-ob-acct]').forEach(function (b) {
    b.addEventListener('click', function () {
      var acct = b.getAttribute('data-ob-acct');
      if (acct !== 'corp' && acct !== 'founder') return;
      _obUiAcct = acct;
      try { if (typeof capUiAcct !== 'undefined') capUiAcct = acct; } catch (e) {}
      done('眼下看的是' + _obAcctName(acct) + '，两个账户的挂单和钱分开算。');
    });
  });
  root.querySelectorAll('[data-ob-side]').forEach(function (b) {
    b.addEventListener('click', function () {
      readForm();
      _obUiSide = b.getAttribute('data-ob-side') === 'sell' ? 'sell' : 'buy';
      done('');
    });
  });
  root.querySelectorAll('[data-ob-tick]').forEach(function (b) {
    b.addEventListener('click', function () {
      readForm();
      var v = orderBookView(_obUiSym);
      var base = _obUiPriceC == null ? (v.ok ? v.refPriceC : 100) : _obUiPriceC;
      _obUiPriceC = Math.max(1, base + (+b.getAttribute('data-ob-tick') || 0));
      done('');
    });
  });
  root.querySelectorAll('[data-ob-price],[data-ob-qty]').forEach(function (inp) {
    inp.addEventListener('change', function () { readForm(); done(''); });
  });
  root.querySelectorAll('[data-ob-place]').forEach(function (b) {
    b.addEventListener('click', function () {
      readForm();
      var v = orderBookView(_obUiSym);
      if (!v.ok) { done(v.msg); return; }
      var priceC = _obUiPriceC == null ? v.refPriceC : Math.round(_obUiPriceC);
      var qty = Math.round(_obUiQty);
      if (!_obConfirm(_obAcctName(v.acct) + '挂' + v.name
        + (_obUiSide === 'buy' ? '买单 ' : '卖单 ') + qty.toLocaleString('zh-CN')
        + ' 股，限价每股 ' + _obMoneyC(priceC) + '，'
        + (_obUiSide === 'buy' ? '先冻住限价金额加预估费用' : '先冻住可卖股数')
        + '，确认吗？')) return;
      var run = function (extra) {
        var input = { sym: v.sym, side: _obUiSide,
          priceC: priceC, qty: qty, acct: v.acct };
        Object.keys(extra || {}).forEach(function (k) { input[k] = extra[k]; });
        return orderBookPlace(input);
      };
      var r = run({});
      if (r && r.needFounderConfirm && _obConfirm(r.msg + '\n确认要办吗？')) {
        r = run({ founderConfirmed: true });
      }
      done(r && r.msg);
    });
  });
  root.querySelectorAll('[data-ob-cancel]').forEach(function (b) {
    b.addEventListener('click', function () {
      var r = orderBookCancel(b.getAttribute('data-ob-cancel'));
      done(r && r.msg);
    });
  });
}
/* 资本页挂载：打开先补跑到期结算，再把盘口卡摆到眼前。 */
function orderBookMount(el) {
  if (!el || typeof document === 'undefined' || !document.createElement) return;
  try { orderBookTick(); } catch (e) {}
  var card = document.createElement('div');
  card.innerHTML = '<div id="orderBookBox"></div>';
  el.insertBefore(card, el.firstChild);
  var box = card.querySelector('#orderBookBox');
  if (!box) return;
  var draw = function () {
    box.innerHTML = orderBookCardHTML();
    orderBookBind(box, draw);
  };
  draw();
}
