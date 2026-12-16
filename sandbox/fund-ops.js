/* ================= 基金机构（sandbox/fund-ops.js）v3.35 A组 =================
 * 盘口上坐着的公募、私募、保险、量化不是四个名字：每家都有
 * 自己的钱袋子（规模与盘口席位同一口径）、申购赎回的进出、
 * 偏爱的行业与重仓股、调仓的节奏。公募看增速与利润率、每周
 * 调仓；私募跟势头、三天挪一次仓；保险是长钱、认准好公司
 * 低吸、一个月才动一回；量化贴着涨跌天天进出。规模、申赎、
 * 增减持都由日子与同业行情定死，同一天每次打开同一副样子，
 * 不掷骰子。它们对同业股的增减持只摆明动向、只作盘口席位
 * 强弱的只读信号（fundSeatSignal），不直接改价、不产生现金：
 * 股价仍由同业市值那本账定，基金买得多不会给任何账户加钱。
 * 老板亲手能办的是认购一只公募基金：三只公募（消费优选、
 * 红利稳健、成长精选）各有偏爱的行业篮子，净值随七行业指数
 * 与城里大气候（基准利率）演算，管理费逐日从净值里扣、申购
 * 费与赎回费明示。认购真扣集团现金、份额记账；净值涨了只是
 * 浮盈好看，不产生一分现金，赎回才落袋——赎回按申请日净值
 * 算钱、扣赎回费，下一个交易日到账（T+1）。规矩：单笔认购
 * ¥1,000–¥200,000，持有成本合计上限 ¥500,000，同一只基金
 * 一天只认购一笔，今天认购的份额明天确认后才可赎回，持有
 * 不满七天赎回费最重。任何拒绝（基金不对、金额不对、超上
 * 限、冷却中、现金不够、没份额）都一分不动、不落键；大额
 * 认购过大事门。私募门槛高、保险用的是自家保费长钱、量化
 * 不对外募资，这三家只看动向、不能认购，卡面明说。
 * 状态挂 GAME.state.cross.fund335（随全量克隆进存档，格式
 * 仍为 1），懒种子：只看不落键，第一次认购才落键；开局零
 * 份额、旧档没有这一格照常打开。文案只写游戏世界里的事
 * （基金、净值、申赎、增减持都是市场里的话），日期一律
 * 年月日，金额元记账、份额记到百分之一份。
 * 集成（集成组）接线点：
 *   - 拼版顺序排在 sector-index-ops.js、macro-ops.js、
 *     sector-invest-ops.js、orderbook-ops.js 之后（读七行业
 *     指数与宏观形势；两者不在场时按中性演算，不编数）。
 *   - 界面：资本页同业股盘口卡下方挂 fundMount(el) 一行
 *     （打开时先补跑赎回到账）；或摆 fundCardHTML() 后
 *     fundBind(box, 重画函数)。
 *   - 日界调 fundTick(day) 一行（赎回款 T+1 到账，重复调
 *     不重复付）；读档后调 fundRestore(存档里的
 *     cross.fund335，旧档传 undefined)。
 *   - 盘口席位强弱：orderbook 席位态度可叠加
 *     fundSeatSignal(席位id, 代码, 日子).signal（-1..1，
 *     只读）；不接时盘口行为逐位不变，本文件不改价不动账。
 *   - 资产负债只读汇总：fundSummary() 的 posValue（基金持
 *     有市值，元）加 pendingNet（赎回在途应收，元）进集团
 *     资产一侧，floatPnl 只作附注；现金已在认购时真扣、
 *     赎回到账时真入，不要重复加，浮盈不进利润表。 */
var _fundParams = {
  anchorDay: 214,            /* 开局锚点日：三只公募净值同为 1.0000 */
  subMin: 1000,              /* 单笔认购下限（元） */
  subMax: 200000,            /* 单笔认购上限（元） */
  costCap: 500000,           /* 持有成本合计上限（元），涨上去不强赎 */
  sharesCap: 2000000,        /* 单只份额清洗上限，防坏档天文数 */
  costCleanCap: 1000000,     /* 单只成本清洗上限（元） */
  /* 赎回在途清洗上限（元）：份额上限乘净值上限推导，合法
   * 大额赎回（净值涨后必然超过成本上限）不会被整笔吞掉 */
  pendingCap: 40000000,
  lotCap: 60, pendingRowsCap: 500, logCap: 40,
};
/* 四类基金机构：规模底子与盘口席位同一口径（亿元），
 * equityRatio 是仓位，flowRate 是申赎进出的日幅度，
 * rebalanceDays 是调仓节奏，sectors 是偏爱的行业份量。 */
var _fundInstitutions = [
  { id: 'mutual', seatId: 'mutual', name: '公募基金', style: 'value',
    scaleYi: 5200, equityRatio: 0.85, flowRate: 0.0035, rebalanceDays: 7,
    stance: '千家万户的钱托给基金经理，看增速与利润率，跌了敢接',
    flowTxt: '申购赎回天天有，进出跟着行情冷暖走',
    sectors: { catering: 18, food: 16, retail: 16, logistics: 12, property: 6, tech: 20, finance: 12 } },
  { id: 'private', seatId: 'private', name: '私募基金', style: 'momentum',
    scaleYi: 2100, equityRatio: 0.90, flowRate: 0.008, rebalanceDays: 3,
    stance: '大户的钱，门槛高，跟势头走，仓位挪得勤',
    flowTxt: '进出比公募猛，行情热时申购涌进来、冷时赎回也快',
    sectors: { catering: 12, food: 10, retail: 12, logistics: 14, property: 8, tech: 32, finance: 12 } },
  { id: 'insurance', seatId: 'insurance', name: '保险长投', style: 'value',
    scaleYi: 6800, equityRatio: 0.45, flowRate: 0.0008, rebalanceDays: 30,
    stance: '保费汇成的长钱，认准好公司低吸，拿得住、不折腾',
    flowTxt: '保费月月进来，申赎进出最稳，几乎只进不出',
    sectors: { catering: 8, food: 14, retail: 10, logistics: 10, property: 14, tech: 8, finance: 36 } },
  { id: 'quant', seatId: 'quant', name: '量化基金', style: 'momentum',
    scaleYi: 1500, equityRatio: 0.80, flowRate: 0.012, rebalanceDays: 1,
    stance: '贴着涨跌快进快出，持仓换得最勤，不对外募资',
    flowTxt: '申赎进出最快，钱跟着短线机会天天挪窝',
    sectors: { catering: 14, food: 12, retail: 14, logistics: 14, property: 8, tech: 26, finance: 12 } },
];
var _fundSectorNames = {
  catering: '餐饮', food: '食品制造', retail: '零售', logistics: '物流',
  property: '房地产', tech: '科技', finance: '金融',
};
/* 三只可认购的公募基金：偏爱的行业篮子、仓位、费用各不同。
 * 申购费认购时明示外扣，管理费逐日从净值里扣，赎回费按
 * 持有日子分档（见 _fundRedeemFeeRate）。 */
var _fundPublicFunds = [
  { id: 'fund-consume', name: '衡岳消费优选混合', equityRatio: 0.85,
    subFeeRate: 0.0015, mgmtFeeRate: 0.012,
    note: '重仓餐饮、食品与零售，街坊肯花钱它就沾光',
    sectors: { catering: 30, food: 25, retail: 25, logistics: 8, property: 0, tech: 7, finance: 5 } },
  { id: 'fund-dividend', name: '长青红利稳健混合', equityRatio: 0.65,
    subFeeRate: 0.0012, mgmtFeeRate: 0.008,
    note: '重仓银行保险与食品，仓位稳、涨跌都慢半拍',
    sectors: { catering: 8, food: 22, retail: 10, logistics: 8, property: 12, tech: 5, finance: 35 } },
  { id: 'fund-growth', name: '星野成长精选混合', equityRatio: 0.90,
    subFeeRate: 0.0015, mgmtFeeRate: 0.015,
    note: '重仓科技与物流，涨时冲得快、跌时也晃得厉害',
    sectors: { catering: 10, food: 8, retail: 10, logistics: 20, property: 0, tech: 42, finance: 10 } },
];
var _fundMsg = '';
var _fundUiFundId = 'fund-consume';
function _fundNum(v, lo, hi, dft) {
  var n = +v;
  if (!isFinite(n)) return dft;
  return Math.max(lo, Math.min(hi, n));
}
function _fundClamp(v, lo, hi) {
  var n = +v;
  if (!isFinite(n)) return lo;
  return Math.max(lo, Math.min(hi, n));
}
function _fundRound(v, digits) {
  if (!isFinite(+v)) return 0;
  var p = Math.pow(10, digits == null ? 2 : digits);
  return Math.round(v * p) / p;
}
/* 基本面强弱：增速/利润率读不到时按中性算（增速 8%、利润率
 * 10% 正好是零点），坏行情不把机构动向毒成 NaN。 */
function _fundQuality(comp) {
  return _fundClamp((_fundNum(comp.growthPct, -50, 80, 8) - 8) / 16
    + (_fundNum(comp.marginPct, -30, 60, 10) - 10) / 30, -1, 1);
}
function _fundBadId(id) {
  return id == null || id === '' || id === '__proto__' || id === 'constructor' || id === 'prototype';
}
function _fundDay() {
  try { return Math.floor(GAME.state.time.day); } catch (e) {}
  try { return (typeof gDay !== 'undefined' && isFinite(+gDay)) ? Math.floor(+gDay) : 214; } catch (e) { return 214; }
}
function _fundDate(day) {
  try { if (typeof fmtDate === 'function') return fmtDate(day); } catch (e) {}
  var dt = new Date(2026, 4, 4 + (Math.floor(day) - 1));
  return dt.getFullYear() + '年' + (dt.getMonth() + 1) + '月' + dt.getDate() + '日';
}
function _fundMoney(n) {
  var v = Math.round(+n || 0);
  return (v < 0 ? '-¥' : '¥') + Math.abs(v).toLocaleString('zh-CN');
}
function _fundYi(n) {
  return _fundRound(n, 1).toLocaleString('zh-CN') + ' 亿元';
}
function _fundEsc(s) {
  return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;')
    .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
function _fundOpts(opts) {
  return (opts && typeof opts === 'object' && !Array.isArray(opts)) ? opts : {};
}
function _fundHash(str) {
  var h = 2166136261, s = String(str);
  for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}
function _fundUnit(key) {
  var h = _fundHash(key);
  h = (Math.imul(h, 1664525) + 1013904223) >>> 0;
  return h / 4294967296;
}
function _fundNoise(key) {
  return (_fundUnit(key + '|a') + _fundUnit(key + '|b') + _fundUnit(key + '|c') - 1.5) / 1.5;
}
function _fundCash() {
  try { return (typeof GAME !== 'undefined' && GAME.state && GAME.state.money) ? (+GAME.state.money.cash || 0) : null; } catch (e) { return null; }
}
function _fundInstitution(id) {
  var found = null;
  _fundInstitutions.forEach(function (x) { if (x.id === id || x.seatId === id) found = x; });
  return found;
}
function _fundPublic(id) {
  if (_fundBadId(id)) return null;
  var found = null;
  _fundPublicFunds.forEach(function (x) { if (x.id === String(id)) found = x; });
  return found;
}

/* ---------- 同业行情与大气候（只读，读七行业指数与宏观） ---------- */
var _fundSectorCache = { day: null, fn: null, list: null };
var _fundScaleCache = {};
var _fundFlowCache = {};
function _fundSectorsAt(day) {
  if (typeof sectorIndexList !== 'function') return null;
  if (_fundSectorCache.day === day && _fundSectorCache.fn === sectorIndexList) {
    return _fundSectorCache.list;
  }
  try {
    var list = sectorIndexList(day);
    list = (Array.isArray(list) && list.length) ? list : null;
    _fundSectorCache = { day: day, fn: sectorIndexList, list: list };
    return list;
  } catch (e) { return null; }
}
function _fundCompaniesAt(day) {
  var list = _fundSectorsAt(day);
  if (!list) return [];
  var out = [];
  list.forEach(function (s) {
    (s.companies || []).forEach(function (c) { out.push(c); });
  });
  return out;
}
/* 全市场涨落：七行业指数等权平均相对开局 1000 点的份量，
 * 与今日涨跌。指数不在场按中性，不编数。 */
function _fundMarketAt(day) {
  var list = _fundSectorsAt(day);
  if (!list) return { ratio: 1, changePct: 0, warm: 0 };
  var ratio = 0, chg = 0;
  list.forEach(function (s) {
    ratio += _fundNum(s.points, 1, 100000, 1000) / 1000;
    chg += _fundNum(s.changePct, -9.8, 9.8, 0);
  });
  ratio /= list.length;
  chg /= list.length;
  return { ratio: _fundClamp(ratio, 0.2, 5), changePct: _fundRound(chg, 2),
    warm: _fundClamp(chg / 1.5, -1, 1) };
}
/* 城里大气候：增速与信心暖、利率不紧，钱更愿意进基金。
 * 宏观形势不在场按中性。 */
function _fundMacro() {
  try {
    if (typeof macroOpsView !== 'function') return { score: 0, baseRate: 3.10 };
    var v = macroOpsView();
    var x = v && v.indicators;
    if (!x) return { score: 0, baseRate: 3.10 };
    var s = (+x.gdp - 5.0) / 2.5 * 0.45 + (+x.confidence - 100) / 18 * 0.4
      - (+x.baseRate - 3.10) / 1.2 * 0.35 + (+x.income - 5.5) / 3 * 0.2;
    return { score: _fundClamp(isFinite(s) ? s : 0, -1, 1),
      baseRate: _fundNum(x.baseRate, 0.5, 8, 3.10) };
  } catch (e) { return { score: 0, baseRate: 3.10 }; }
}

/* ---------- 四类机构的规模、申赎与调仓（只读演算） ---------- */
/* 规模随行情与申赎走：仓位越重、行情涨得越多规模越大；
 * 保险仓位轻、规模最稳，私募与量化晃得厉害。 */
function _fundScaleYi(inst, day) {
  var mkt = _fundMarketAt(day);
  var cacheKey = inst.id + '|' + day + '|' + _fundRound(mkt.ratio, 4);
  if (Object.prototype.hasOwnProperty.call(_fundScaleCache, cacheKey)) {
    return _fundScaleCache[cacheKey];
  }
  var years = Math.max(0, day - _fundParams.anchorDay) / 365;
  var drift = inst.id === 'insurance' ? 0.06 : inst.id === 'mutual' ? 0.03
    : inst.id === 'private' ? 0.02 : 0.01; /* 保费与定投的年进账底子 */
  var flow = _fundNoise('fund|scale|' + inst.id + '|' + Math.floor(day / 30)) * inst.flowRate * 6;
  var v = inst.scaleYi * (1 + (mkt.ratio - 1) * inst.equityRatio)
    * Math.pow(1 + drift, years) * (1 + flow);
  v = _fundRound(_fundClamp(v, inst.scaleYi * 0.3, inst.scaleYi * 4), 1);
  if (Object.keys(_fundScaleCache).length > 400) _fundScaleCache = {};
  _fundScaleCache[cacheKey] = v;
  return v;
}
/* 今日申赎：行情暖、大气候好，申购多于赎回；保险几乎只进
 * 不出，量化进出最快。申购与赎回分开摆，净申购可正可负。 */
function _fundFlowYi(inst, day) {
  var macro = _fundMacro();
  var mkt = _fundMarketAt(day);
  var cacheKey = inst.id + '|' + day + '|' + _fundRound(macro.score, 3)
    + '|' + _fundRound(mkt.warm, 3) + '|' + _fundRound(mkt.ratio, 4);
  if (Object.prototype.hasOwnProperty.call(_fundFlowCache, cacheKey)) {
    return _fundFlowCache[cacheKey];
  }
  var scale = _fundScaleYi(inst, day);
  var key = 'fund|flow|' + inst.id + '|' + day;
  var mood = _fundClamp(mkt.warm * 0.6 + macro.score * 0.4, -1, 1);
  var gross = scale * inst.flowRate * (0.7 + 0.6 * _fundUnit(key + '|gross'));
  var netRate = inst.id === 'insurance'
    ? 0.55 + 0.3 * mood + _fundNoise(key + '|net') * 0.15
    : mood * 0.75 + _fundNoise(key + '|net') * 0.35;
  netRate = _fundClamp(netRate, -0.92, 0.92);
  var net = gross * netRate;
  var sub = (gross + net) / 2, red = (gross - net) / 2;
  var out = { subYi: _fundRound(sub, 2), redYi: _fundRound(red, 2),
    netYi: _fundRound(net, 2), mood: _fundRound(mood, 2) };
  if (Object.keys(_fundFlowCache).length > 400) _fundFlowCache = {};
  _fundFlowCache[cacheKey] = out;
  return out;
}
function _fundRebalance(inst, day) {
  var offset = _fundHash('fund|rebal|' + inst.id) % inst.rebalanceDays;
  var since = day - _fundParams.anchorDay + offset;
  var isDay = ((since % inst.rebalanceDays) + inst.rebalanceDays) % inst.rebalanceDays === 0;
  var nextIn = isDay ? inst.rebalanceDays
    : inst.rebalanceDays - (((since % inst.rebalanceDays) + inst.rebalanceDays) % inst.rebalanceDays);
  return { isDay: isDay, nextDay: day + nextIn, everyDays: inst.rebalanceDays,
    txt: inst.rebalanceDays === 1 ? '天天调仓'
      : inst.rebalanceDays === 7 ? '每周调仓'
      : inst.rebalanceDays === 30 ? '每月调仓'
      : '每 ' + inst.rebalanceDays + ' 天调仓' };
}
/* 一家机构对一家同业公司的态度：-1 一心减持、+1 一心增持。
 * 价值型看增速利润率、跌了敢接；动量型跟涨跌走。调仓日
 * 态度落到实处，非调仓日只是小修小补。 */
function _fundSignalOf(inst, comp, day) {
  var quality = _fundQuality(comp);
  var chg = _fundNum(comp.changePct, -9.8, 9.8, 0);
  var pref = _fundNum(inst.sectors[comp.sectorId], 0, 100, 0) / 20 - 0.5;
  var key = 'fund|sig|' + inst.id + '|' + comp.sym + '|' + day;
  var s;
  if (inst.style === 'value') {
    s = 0.5 * quality - chg * (inst.id === 'insurance' ? 0.26 : 0.2)
      + pref * 0.25 + _fundNoise(key) * 0.1;
  } else {
    s = chg * (inst.id === 'quant' ? 0.3 : 0.26) + quality * 0.18
      + pref * 0.2 + _fundNoise(key) * (inst.id === 'quant' ? 0.3 : 0.14);
  }
  var flow = _fundFlowYi(inst, day);
  s += _fundClamp(flow.netYi / Math.max(1, _fundScaleYi(inst, day)) * 40, -0.25, 0.25);
  return _fundRound(_fundClamp(s, -1, 1), 3);
}
/* 增减持金额（亿元）：态度乘仓位规模里能挪的那一截，调仓日
 * 挪得多、平日挪得少；保险平日几乎不动。只摆动向，不成交、
 * 不改价、不产生现金。 */
function _fundMoveYi(inst, comp, day, signal) {
  var rebal = _fundRebalance(inst, day);
  var pace = rebal.isDay ? 1 : inst.id === 'insurance' ? 0.04
    : inst.id === 'quant' ? 0.8 : 0.18;
  var prefShare = _fundNum(inst.sectors[comp.sectorId], 0, 100, 0) / 100 / 4;
  var v = _fundScaleYi(inst, day) * inst.equityRatio * prefShare
    * 0.02 * pace * signal;
  return _fundRound(v, 2);
}
function _fundTopHoldings(inst, day) {
  var bucket = Math.floor(Math.max(0, day - _fundParams.anchorDay) / inst.rebalanceDays);
  var rows = _fundCompaniesAt(day).map(function (c) {
    var quality = _fundQuality(c);
    var pref = _fundNum(inst.sectors[c.sectorId], 0, 100, 0);
    var score = pref * (1 + quality * 0.35)
      * (0.85 + 0.3 * _fundUnit('fund|hold|' + inst.id + '|' + c.sym + '|' + bucket));
    return { sym: c.sym, name: c.name, sectorId: c.sectorId,
      sectorName: c.sectorName, capYi: c.capYi, changePct: c.changePct,
      score: score };
  }).sort(function (a, b) { return b.score - a.score; }).slice(0, 5);
  var total = rows.reduce(function (s, r) { return s + r.score; }, 0) || 1;
  return rows.map(function (r) {
    return { sym: r.sym, name: r.name, sectorId: r.sectorId,
      sectorName: r.sectorName, capYi: r.capYi, changePct: r.changePct,
      weightPct: _fundRound(r.score / total * 100, 1) };
  });
}
function _fundSectorPrefTxt(inst) {
  return Object.keys(inst.sectors)
    .sort(function (a, b) { return inst.sectors[b] - inst.sectors[a]; })
    .slice(0, 3)
    .map(function (id) { return _fundSectorNames[id] + ' ' + inst.sectors[id] + '%'; })
    .join('、');
}
/* 四类机构一屏读数（只读，不落键）：规模、仓位、今日申赎、
 * 调仓节奏、偏爱行业与重仓股。 */
function fundInstitutions(day) {
  var d = (day == null) ? _fundDay() : Math.round(_fundNum(day, 1, 100000, _fundDay()));
  return _fundInstitutions.map(function (inst) {
    var scale = _fundScaleYi(inst, d);
    var flow = _fundFlowYi(inst, d);
    var rebal = _fundRebalance(inst, d);
    return {
      id: inst.id, seatId: inst.seatId, name: inst.name, style: inst.style,
      stance: inst.stance, flowTxt: inst.flowTxt,
      scaleYi: scale, equityRatio: inst.equityRatio,
      equityYi: _fundRound(scale * inst.equityRatio, 1),
      subYi: flow.subYi, redYi: flow.redYi, netFlowYi: flow.netYi,
      flowTxtToday: flow.netYi > 0.05 ? '今日净申购 ' + _fundYi(flow.netYi)
        : flow.netYi < -0.05 ? '今日净赎回 ' + _fundYi(-flow.netYi)
        : '今日申赎大体相抵',
      rebalanceEveryDays: inst.rebalanceDays, isRebalanceDay: rebal.isDay,
      nextRebalanceDay: rebal.nextDay, nextRebalanceTxt: _fundDate(rebal.nextDay),
      rebalanceTxt: rebal.txt + (rebal.isDay ? '，今天正是调仓日' : '，下次调仓 ' + _fundDate(rebal.nextDay)),
      sectorPref: _fundSectorPrefTxt(inst),
      topHoldings: _fundTopHoldings(inst, d),
      subscribable: inst.id === 'mutual',
    };
  });
}
/* 增减持动向（只读）：四类机构今天对同业股谁在增、谁在减，
 * 按金额排。只摆动向，不成交、不改价、不产生现金。 */
function fundMoves(day, limit) {
  var d = (day == null) ? _fundDay() : Math.round(_fundNum(day, 1, 100000, _fundDay()));
  var n = Math.round(_fundNum(limit == null ? 12 : limit, 1, 60, 12));
  var companies = _fundCompaniesAt(d);
  var rows = [];
  _fundInstitutions.forEach(function (inst) {
    companies.forEach(function (c) {
      var signal = _fundSignalOf(inst, c, d);
      var moveYi = _fundMoveYi(inst, c, d, signal);
      if (Math.abs(moveYi) < 0.01) return;
      rows.push({
        fundId: inst.id, fundName: inst.name, seatId: inst.seatId,
        sym: c.sym, name: c.name, sectorName: c.sectorName,
        signal: signal, moveYi: moveYi,
        direction: moveYi > 0 ? '增持' : '减持',
        txt: inst.name + (moveYi > 0 ? '增持' : '减持') + c.name + '约 '
          + _fundYi(Math.abs(moveYi)),
      });
    });
  });
  rows.sort(function (a, b) { return Math.abs(b.moveYi) - Math.abs(a.moveYi); });
  return rows.slice(0, n);
}
/* 盘口席位强弱信号（只读）：基金机构今天对一家同业公司的
 * 增减持态度，-1 一心减持、+1 一心增持。三种问法：
 * fundSeatSignal() 问全场，fundSeatSignal(代码) 问一家公司
 * 四席位，fundSeatSignal(席位id, 代码, 日子) 问一席位。
 * 只给强弱，不改价、不动账、不产生现金。 */
function fundSeatSignal(a, b, dayArg) {
  var seatId = null, sym = null, day = dayArg;
  if (a != null && b != null && typeof b === 'string') {
    /* 席位id + 代码（席位认不出时信号恒零，不当代码误读） */
    seatId = String(a); sym = String(b);
  } else if (a != null && typeof a === 'object') {
    seatId = a.seatId || a.fundId || null;
    sym = a.sym || null;
    day = a.day != null ? a.day : day;
  } else if (a != null) {
    sym = String(a);
    if (b != null && day == null) day = b;
  }
  var d = (day == null) ? _fundDay() : Math.round(_fundNum(day, 1, 100000, _fundDay()));
  var companies = _fundCompaniesAt(d);
  var comp = null;
  if (sym != null && !_fundBadId(sym)) {
    companies.forEach(function (c) { if (c.sym === sym) comp = c; });
  }
  var seats = _fundInstitutions.map(function (inst) {
    var signal, moveYi = 0;
    if (comp) {
      signal = _fundSignalOf(inst, comp, d);
      moveYi = _fundMoveYi(inst, comp, d, signal);
    } else {
      /* 没问具体公司：看这家机构今日申赎与大气候的合力 */
      var flow = _fundFlowYi(inst, d);
      signal = _fundRound(_fundClamp(
        flow.netYi / Math.max(1, _fundScaleYi(inst, d)) * 60
        + _fundMacro().score * 0.2, -1, 1), 3);
    }
    return { seatId: inst.seatId, fundId: inst.id, fundName: inst.name,
      signal: signal, strength: _fundRound(Math.abs(signal), 3),
      moveYi: moveYi,
      direction: signal > 0.08 ? '增持' : signal < -0.08 ? '减持' : '观望' };
  });
  var total = seats.reduce(function (s, x) { return s + x.signal; }, 0) / seats.length;
  var out = { day: d, dateTxt: _fundDate(d), sym: comp ? comp.sym : null,
    name: comp ? comp.name : null, seats: seats,
    totalSignal: _fundRound(_fundClamp(total, -1, 1), 3) };
  if (seatId) {
    var one = null;
    seats.forEach(function (x) { if (x.seatId === seatId || x.fundId === seatId) one = x; });
    out.seatId = seatId;
    out.signal = one ? one.signal : 0;
    out.strength = one ? one.strength : 0;
    out.moveYi = one ? one.moveYi : 0;
    out.direction = one ? one.direction : '观望';
  }
  return out;
}

/* ---------- 三只公募的净值（随同业指数与大气候演算） ---------- */
/* 净值＝仓位那截随偏爱行业篮子涨跌，余下那截按基准利率
 * 生息，管理费逐日从净值里扣。开局锚点日净值 1.0000。 */
function _fundBasketRatio(fund, day) {
  var list = _fundSectorsAt(day);
  if (!list) return 1;
  var byId = {};
  list.forEach(function (s) { byId[s.id] = s; });
  var ratio = 0, weight = 0;
  Object.keys(fund.sectors).forEach(function (id) {
    var w = fund.sectors[id];
    if (!(w > 0) || !byId[id]) return;
    ratio += w * _fundNum(byId[id].points, 1, 100000, 1000) / 1000;
    weight += w;
  });
  return weight > 0 ? _fundClamp(ratio / weight, 0.2, 5) : 1;
}
function fundNavOf(fundId, day) {
  var fund = _fundPublic(fundId);
  if (!fund) return null;
  var d = (day == null) ? _fundDay() : Math.round(_fundNum(day, 1, 100000, _fundDay()));
  var years = Math.max(0, d - _fundParams.anchorDay) / 365;
  var basket = _fundBasketRatio(fund, d);
  var bondRate = Math.max(0.005, _fundMacro().baseRate / 100 - 0.01);
  var nav = (fund.equityRatio * basket
    + (1 - fund.equityRatio) * Math.pow(1 + bondRate, years))
    * Math.exp(-fund.mgmtFeeRate * years);
  return _fundRound(_fundClamp(nav, 0.05, 20), 4);
}
function _fundNavChangePct(fundId, day) {
  var today = fundNavOf(fundId, day);
  var prev = fundNavOf(fundId, day - 1);
  if (!(today > 0) || !(prev > 0)) return 0;
  return _fundRound((today / prev - 1) * 100, 2);
}
/* 赎回费分档：持有不满七天最重，满三十天最轻。 */
function _fundRedeemFeeRate(holdDays) {
  if (holdDays < 7) return 0.015;
  if (holdDays < 30) return 0.005;
  return 0.0025;
}
function _fundRedeemFeeTxt() {
  return '赎回费按持有日子算：不满七天收 1.5%、七天到三十天收 0.5%、满三十天收 0.25%';
}

/* ---------- 状态：懒种子只看不落键、坏档清洗 ---------- */
function _fundHasState() {
  try {
    return !!(typeof GAME !== 'undefined' && GAME.state && GAME.state.cross
      && GAME.state.cross.fund335
      && typeof GAME.state.cross.fund335 === 'object'
      && !Array.isArray(GAME.state.cross.fund335));
  } catch (e) { return false; }
}
function _fundBlank(today) {
  return { v: 1, seq: 0, engagedDay: today, holdings: {}, pending: [],
    stats: { subscribed: 0, redeemedNet: 0, fees: 0, realized: 0 }, log: [] };
}
function _fundCleanHolding(raw, today, fundId) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  var shares = _fundRound(_fundNum(raw.shares, 0, _fundParams.sharesCap, 0), 2);
  var realized = Math.round(_fundNum(raw.realized, -_fundParams.costCleanCap, _fundParams.costCleanCap, 0));
  var cost = shares > 0 ? Math.round(_fundNum(raw.cost, 0, _fundParams.costCleanCap, 0)) : 0;
  /* 有份额却没花过一分成本是坏账：赎回整笔落袋等于白捡钱，
   * 清洗时把份额收回，只留已实现盈亏的记录。 */
  if (shares > 0 && cost <= 0) shares = 0;
  /* 成本与份额量级对不上（一元成本十万份）也是坏账：份额按
   * 成本能撑住的量收回——净值再怎么涨，成本也不该低于眼下
   * 市值的五十分之一，超出的份额不认、赎不出一分白捡钱。 */
  if (shares > 0 && fundId) {
    var navNow = fundNavOf(fundId, today);
    if (navNow > 0) {
      var supported = Math.floor(cost / (navNow * 0.02) * 100) / 100;
      if (shares > supported) shares = Math.max(0, supported);
    }
  }
  if (!(shares > 0) && !realized) return null;
  var lots = [];
  if (shares > 0) {
    (Array.isArray(raw.lots) ? raw.lots : []).slice(0, 10000)
      .forEach(function (lot) {
        if (!lot || typeof lot !== 'object' || Array.isArray(lot)) return;
        var ls = _fundRound(_fundNum(lot.shares, 0, _fundParams.sharesCap, 0), 2);
        var lc = Math.round(_fundNum(lot.cost, 0, _fundParams.costCleanCap, 0));
        var ld = Math.min(today, Math.round(_fundNum(lot.day, 0, 100000, today)));
        if (!(ls > 0) || !(lc > 0)) return;
        lots.push({ day: ld, shares: ls, cost: lc });
      });
    lots.sort(function (a, b) { return a.day - b.day; });
    /* 同日批次合并（一天只认购一笔，同日多批只会是坏档或
     * 旧账），合并后日子不变，T+1 与费率档不受影响。 */
    var merged = [];
    lots.forEach(function (lot) {
      var last = merged[merged.length - 1];
      if (last && last.day === lot.day) {
        last.shares = _fundRound(last.shares + lot.shares, 2);
        last.cost += lot.cost;
      } else merged.push(lot);
    });
    lots = merged;
    var lotShares = lots.reduce(function (sum, l) { return sum + l.shares; }, 0);
    var lotCost = lots.reduce(function (sum, l) { return sum + l.cost; }, 0);
    if (!lots.length) {
      /* 没有批次记录：按今天记一笔，明天确认后才可赎回，
       * 赎回费按最重那档起算，不白送持有期。 */
      lots = [{ day: today, shares: shares, cost: cost }];
    } else if (lotShares > shares + 0.01) {
      /* 批次份额多于总份额：从最老批次往回收，留住最近批次
       * 的日子——今天认购的那批不能被重记成老批次绕 T+1。 */
      var excess = _fundRound(lotShares - shares, 2);
      for (var i = 0; i < lots.length && excess > 0.001; i++) {
        var cut = Math.min(lots[i].shares, excess);
        lots[i].cost = cut >= lots[i].shares ? 0
          : Math.max(1, Math.round(lots[i].cost * (lots[i].shares - cut) / lots[i].shares));
        lots[i].shares = _fundRound(lots[i].shares - cut, 2);
        excess = _fundRound(excess - cut, 2);
      }
      lots = lots.filter(function (l) { return l.shares > 0.001; });
      lotCost = lots.reduce(function (sum, l) { return sum + l.cost; }, 0);
      if (lotCost > 0) cost = Math.min(cost, lotCost) || lotCost;
      else cost = Math.min(cost, lotCost);
      if (!lots.length) lots = [{ day: today, shares: shares, cost: cost }];
    } else if (lotShares < shares - 0.01) {
      /* 批次份额少于总份额：差额按今天新记一笔（明天才可
       * 赎回），成本差额一并记上，不把差额塞进老批次。 */
      lots.push({ day: today, shares: _fundRound(shares - lotShares, 2),
        cost: Math.max(1, cost - lotCost) });
    } else if (lotCost > 0) {
      cost = lotCost;
    }
    /* 批次超过上限：合并最老几批，合并批日子取其中最晚的
     * 一天，持有期只会算短不会算长，费率档与 T+1 不被绕。 */
    if (lots.length > _fundParams.lotCap) {
      var head = lots.slice(0, lots.length - _fundParams.lotCap + 1);
      var headLot = {
        day: head[head.length - 1].day,
        shares: _fundRound(head.reduce(function (sum, l) { return sum + l.shares; }, 0), 2),
        cost: head.reduce(function (sum, l) { return sum + l.cost; }, 0),
      };
      lots = [headLot].concat(lots.slice(head.length));
    }
    shares = _fundRound(lots.reduce(function (sum, l) { return sum + l.shares; }, 0), 2);
    cost = lots.reduce(function (sum, l) { return sum + l.cost; }, 0);
  }
  return {
    shares: shares, cost: shares > 0 ? cost : 0, lots: lots,
    lastSubDay: Math.min(today, Math.round(_fundNum(raw.lastSubDay, 0, 100000, 0))),
    lastRedeemDay: Math.min(today, Math.round(_fundNum(raw.lastRedeemDay, 0, 100000, 0))),
    realized: realized,
  };
}
function _fundClean(st) {
  if (!st || typeof st !== 'object' || Array.isArray(st)) return null;
  var today = _fundDay();
  st.v = 1;
  st.seq = Math.round(_fundNum(st.seq, 0, 1000000, 0));
  st.engagedDay = Math.min(today, Math.round(_fundNum(st.engagedDay, 0, 100000, 0)));
  var src = (st.holdings && typeof st.holdings === 'object' && !Array.isArray(st.holdings))
    ? st.holdings : {};
  var holdings = {};
  Object.keys(src).forEach(function (id) {
    if (_fundBadId(id) || !_fundPublic(id)) return;
    var h = _fundCleanHolding(src[id], today, id);
    if (h) holdings[id] = h;
  });
  st.holdings = holdings;
  var seenPending = Object.create(null);
  st.pending = (Array.isArray(st.pending) ? st.pending : [])
    .slice(0, _fundParams.pendingRowsCap).map(function (raw) {
      if (!raw || typeof raw !== 'object' || Array.isArray(raw) || _fundBadId(raw.id)) return null;
      if (!_fundPublic(raw.fundId)) return null;
      var shares = _fundRound(_fundNum(raw.shares, 0, _fundParams.sharesCap, 0), 2);
      var gross = Math.round(_fundNum(raw.gross, 0, _fundParams.pendingCap, 0));
      var fee = Math.round(_fundNum(raw.fee, 0, _fundParams.pendingCap, 0));
      var net = Math.round(_fundNum(raw.net, 0, _fundParams.pendingCap, 0));
      /* 旧档在途可能没记净值：按毛额除份额推回，超出净值
       * 界的照样不认；记了净值的按记的数严格对账。 */
      var nav = isFinite(+raw.nav)
        ? _fundRound(_fundNum(raw.nav, 0.05, 20, 1), 4)
        : (shares > 0 ? _fundRound(gross / shares, 4) : 0);
      if (!(nav >= 0.05 && nav <= 20)) return null;
      /* 在途赎回款须三处对得上：净额＝毛额－赎回费、毛额≈
       * 份额×申请日净值、赎回费在最轻到最重档之间。对不上
       * 不认，免得坏档凭空变出一笔到账款；合法大额赎回三处
       * 都对得上，不会被金额上限整笔吞掉。 */
      if (!(shares > 0) || !(gross > 0) || fee < 0 || fee > gross
        || Math.abs(net - (gross - fee)) > 1 || !(net > 0)) return null;
      if (Math.abs(gross - shares * nav) > Math.max(2, shares * nav * 0.005)) return null;
      if (fee < gross * 0.0025 - 2 || fee > gross * 0.015 + 2) return null;
      var applyDay = Math.min(today, Math.round(_fundNum(raw.applyDay, 0, 100000, today)));
      var id = String(raw.id).slice(0, 40);
      if (seenPending[id]) return null;
      seenPending[id] = true;
      var m = /^fund(\d+)$/.exec(id);
      if (m) st.seq = Math.max(st.seq, Math.round(+m[1]) || 0);
      return { id: id, fundId: String(raw.fundId), shares: shares,
        gross: gross, fee: fee, net: net, nav: nav,
        applyDay: applyDay, payDay: applyDay + 1 };
    }).filter(Boolean);
  var stats = (st.stats && typeof st.stats === 'object' && !Array.isArray(st.stats)) ? st.stats : {};
  st.stats = {
    subscribed: Math.round(_fundNum(stats.subscribed, 0, 100000000, 0)),
    redeemedNet: Math.round(_fundNum(stats.redeemedNet, 0, 100000000, 0)),
    fees: Math.round(_fundNum(stats.fees, 0, 100000000, 0)),
    realized: Math.round(_fundNum(stats.realized, -100000000, 100000000, 0)),
  };
  st.log = (Array.isArray(st.log) ? st.log : [])
    .filter(function (x) { return x && typeof x === 'object' && x.text; })
    .slice(0, _fundParams.logCap).map(function (x) {
      return { day: Math.round(_fundNum(x.day, 0, 100000, 0)), text: String(x.text).slice(0, 320) };
    });
  Object.keys(st).forEach(function (k) {
    if (['v', 'seq', 'engagedDay', 'holdings', 'pending', 'stats', 'log'].indexOf(k) < 0) delete st[k];
  });
  return st;
}
function _fundPeek() {
  if (!_fundHasState()) return null;
  try { return _fundClean(GAME.state.cross.fund335); } catch (e) { return null; }
}
function _fundEnsure() {
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return null;
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object' || Array.isArray(GAME.state.cross)) {
    GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  if (!_fundHasState()) GAME.state.cross.fund335 = _fundBlank(_fundDay());
  return _fundClean(GAME.state.cross.fund335);
}
/* 读档后以存档为准、强制覆盖：传存档里的 fund335，旧档传
 * undefined 删掉残留；上一局卡上的话与选的基金一并清掉。 */
function fundRestore(saved) {
  if (arguments.length === 0) return _fundPeek();
  _fundMsg = '';
  _fundUiFundId = 'fund-consume';
  _fundSectorCache = { day: null, fn: null, list: null };
  _fundScaleCache = {};
  _fundFlowCache = {};
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return null;
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object' || Array.isArray(GAME.state.cross)) {
    GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  if (saved && typeof saved === 'object' && !Array.isArray(saved)) {
    GAME.state.cross.fund335 = _fundClean(JSON.parse(JSON.stringify(saved)));
  } else {
    delete GAME.state.cross.fund335;
  }
  return _fundPeek();
}
function _fundLog(st, day, text) {
  st.log.unshift({ day: day, text: text });
  if (st.log.length > _fundParams.logCap) st.log.length = _fundParams.logCap;
  try { if (typeof feedAdd === 'function') feedAdd('资本市场', '基金机构', text, '经营'); } catch (e) {}
}
function _fundHolding(st, fundId) {
  if (!st || !st.holdings) return null;
  return st.holdings[fundId] || null;
}
function _fundTotalCost(st) {
  if (!st) return 0;
  return Object.keys(st.holdings).reduce(function (s, id) {
    return s + (st.holdings[id].cost || 0);
  }, 0);
}

/* ---------- 付钱与落袋：集团现金一处真扣真入 ---------- */
function _fundSpend(amount, why, refId) {
  try {
    return !!(typeof GAME !== 'undefined' && GAME.mut && GAME.mut.money
      && typeof GAME.mut.money.spend === 'function'
      && GAME.mut.money.spend(amount, why,
        { acct: 'misc', bizRef: { type: 'fund335', id: String(refId || '') }, memo: why }));
  } catch (e) { return false; }
}
function _fundEarn(amount, why, refId) {
  try {
    return !!(typeof GAME !== 'undefined' && GAME.mut && GAME.mut.money
      && typeof GAME.mut.money.earn === 'function'
      && GAME.mut.money.earn(amount, why,
        { acct: 'misc', bizRef: { type: 'fund335', id: String(refId || '') }, memo: why }));
  } catch (e) { return false; }
}
function _fundGate(amount, opts, what) {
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
      + _fundMoney(amount) + '，没确认之前一分钱不动。',
  };
}
function _fundGateRollback(opts) {
  try { if (typeof governanceMajorGateRollback === 'function') governanceMajorGateRollback(opts); } catch (e) {}
}
function _fundGateCommit(opts) {
  try { if (typeof governanceMajorGateCommit === 'function') governanceMajorGateCommit(opts); } catch (e) {}
}

/* ---------- 认购：先算清净值、费用与份额，再亲手认购 ---------- */
function fundQuoteSubscribe(fundId, amount, opts) {
  opts = _fundOpts(opts);
  if (fundId && typeof fundId === 'object') {
    opts = fundId; amount = opts.amount; fundId = opts.fundId;
  }
  var fund = _fundPublic(fundId);
  if (!fund) {
    var inst = _fundInstitution(String(fundId || ''));
    return { ok: false, reason: 'fund',
      msg: inst
        ? inst.name + '不能认购：' + (inst.id === 'private' ? '门槛高，只对大户开放'
          : inst.id === 'insurance' ? '用的是自家保费长钱，不对外募资'
          : '不对外募资') + '，只能看它的增减持动向。能认购的是三只公募基金，一分没动。'
        : '没找着这只公募基金，先看三只公募再定，一分没动。' };
  }
  var amt = Math.round(+amount);
  if (!isFinite(+amount) || amt < _fundParams.subMin || amt > _fundParams.subMax) {
    return { ok: false, reason: 'amount',
      msg: '单笔认购 ' + _fundMoney(_fundParams.subMin) + ' 到 '
        + _fundMoney(_fundParams.subMax) + '，金额定准了再认购，一分没动。' };
  }
  var today = _fundDay();
  var nav = fundNavOf(fund.id, today);
  var netAmount = Math.round(amt / (1 + fund.subFeeRate));
  var fee = amt - netAmount;
  var shares = _fundRound(netAmount / nav, 2);
  var st = _fundPeek();
  var h = _fundHolding(st, fund.id);
  var totalCost = _fundTotalCost(st);
  var can = true, reason = '', why = '';
  if (h && h.lastSubDay === today) {
    can = false; reason = 'cooldown';
    why = '今天已经认购过' + fund.name + '了，同一只基金一天认购一笔，明天（'
      + _fundDate(today + 1) + '）再加。';
  } else if (totalCost + amt > _fundParams.costCap) {
    can = false; reason = 'cap';
    why = '基金持有成本合计上限 ' + _fundMoney(_fundParams.costCap)
      + '，眼下已经占了 ' + _fundMoney(totalCost) + '，这一笔 '
      + _fundMoney(amt) + ' 塞不下；少认购些，或先赎回一部分。';
  }
  var cash = _fundCash();
  if (can && cash != null && cash < amt) {
    can = false; reason = 'cash';
    why = '集团账上现金只有 ' + _fundMoney(cash) + '，认购要 '
      + _fundMoney(amt) + '，先把现金腾出来再认购。';
  }
  return {
    ok: true, can: can, reason: reason, why: why, today: today,
    dateTxt: _fundDate(today), fundId: fund.id, fundName: fund.name,
    amount: amt, fee: fee, feeRate: fund.subFeeRate, netAmount: netAmount,
    nav: nav, navChangePct: _fundNavChangePct(fund.id, today),
    shares: shares, mgmtFeeRate: fund.mgmtFeeRate,
    holdingShares: h ? h.shares : 0, holdingCost: h ? h.cost : 0,
    totalCost: totalCost, capRoom: Math.max(0, _fundParams.costCap - totalCost),
    cash: cash,
  };
}
/* 老板亲手认购公募份额：全过了才真扣集团现金、才落键。 */
function fundSubscribe(fundId, amount, opts) {
  opts = _fundOpts(opts);
  if (fundId && typeof fundId === 'object') {
    opts = fundId; amount = opts.amount; fundId = opts.fundId;
  }
  var q = fundQuoteSubscribe(fundId, amount, opts);
  if (!q.ok) return q;
  var what = '认购' + q.fundName;
  if (!q.can) return { ok: false, reason: q.reason, cost: q.amount, quote: q, msg: q.why + '一分没动。' };
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) {
    return { ok: false, reason: 'state', cost: q.amount, msg: what + '眼下办不了，钱一分没动。' };
  }
  var blocked = _fundGate(q.amount, opts, what);
  if (blocked) { blocked.quote = q; return blocked; }
  var why = '认购公募基金：' + q.fundName + ' ' + _fundMoney(q.amount)
    + '（含申购费 ' + _fundMoney(q.fee) + '）';
  if (!_fundSpend(q.amount, why, q.fundId)) {
    _fundGateRollback(opts);
    return { ok: false, reason: 'cash', cost: q.amount, quote: q,
      msg: what + '没办成，钱一分没动，稍后再认购。' };
  }
  _fundGateCommit(opts);
  var st = _fundEnsure();
  var h = _fundHolding(st, q.fundId)
    || (st.holdings[q.fundId] = { shares: 0, cost: 0, lots: [],
      lastSubDay: 0, lastRedeemDay: 0, realized: 0 });
  h.shares = _fundRound(h.shares + q.shares, 2);
  h.cost += q.amount; /* 成本含申购费，浮盈按真花的钱算 */
  var sameDayLot = null;
  h.lots.forEach(function (lot) { if (lot.day === q.today) sameDayLot = lot; });
  if (sameDayLot) {
    sameDayLot.shares = _fundRound(sameDayLot.shares + q.shares, 2);
    sameDayLot.cost += q.amount;
  } else {
    h.lots.push({ day: q.today, shares: q.shares, cost: q.amount });
  }
  h.lastSubDay = q.today;
  st.stats.subscribed += q.amount;
  st.stats.fees += q.fee;
  var text = '集团认购' + q.fundName + ' ' + _fundMoney(q.amount)
    + '：申购费 ' + _fundMoney(q.fee) + '，余下 ' + _fundMoney(q.netAmount)
    + ' 按今日净值 ' + q.nav.toFixed(4) + ' 换得 '
    + q.shares.toLocaleString('zh-CN') + ' 份，明天确认后可赎回。'
    + '眼下共持有 ' + h.shares.toLocaleString('zh-CN') + ' 份、成本 '
    + _fundMoney(h.cost) + '；净值涨了只是浮盈好看，赎回才落袋。';
  _fundLog(st, q.today, text);
  _fundMsg = '✔ ' + text;
  return { ok: true, fundId: q.fundId, fundName: q.fundName, amount: q.amount,
    fee: q.fee, netAmount: q.netAmount, nav: q.nav, shares: q.shares,
    holding: { shares: h.shares, cost: h.cost }, quote: q, msg: '✔ ' + text };
}

/* ---------- 赎回：按申请日净值算钱，下一个交易日到账 ---------- */
function _fundAvailShares(h, today) {
  if (!h) return 0;
  return _fundRound(h.lots.reduce(function (s, lot) {
    return s + (lot.day < today ? lot.shares : 0);
  }, 0), 2);
}
/* 按先进先出逐批算赎回：每批按持有日子收赎回费，成本同比例
 * 结转。纯算式，不动账。 */
function _fundRedeemCalc(h, shares, nav, today) {
  var rest = shares, gross = 0, fee = 0, costOut = 0, lotsUsed = [];
  h.lots.forEach(function (lot) {
    if (rest <= 0.001 || lot.day >= today) return;
    var take = Math.min(lot.shares, rest);
    var g = take * nav;
    var f = g * _fundRedeemFeeRate(today - lot.day);
    var c = take >= lot.shares ? lot.cost : lot.cost * take / lot.shares;
    gross += g; fee += f; costOut += c; rest = _fundRound(rest - take, 2);
    lotsUsed.push({ day: lot.day, shares: _fundRound(take, 2),
      holdDays: today - lot.day, feeRate: _fundRedeemFeeRate(today - lot.day) });
  });
  gross = Math.round(gross); fee = Math.round(fee); costOut = Math.round(costOut);
  return { gross: gross, fee: fee, net: gross - fee, costOut: costOut,
    realized: gross - fee - costOut, lotsUsed: lotsUsed };
}
function fundQuoteRedeem(fundId, shares, opts) {
  opts = _fundOpts(opts);
  if (fundId && typeof fundId === 'object') {
    opts = fundId; shares = opts.shares; fundId = opts.fundId;
  }
  if (shares && typeof shares === 'object') { opts = shares; shares = opts.shares; }
  var fund = _fundPublic(fundId);
  if (!fund) return { ok: false, reason: 'fund', msg: '没找着这只公募基金，先看持有再定，一分没动。' };
  var today = _fundDay();
  var st = _fundPeek();
  var h = _fundHolding(st, fund.id);
  var avail = _fundAvailShares(h, today);
  var want = (shares == null || shares === 'all' || +shares <= 0)
    ? avail : _fundRound(+shares, 2);
  var nav = fundNavOf(fund.id, today);
  var calc = (h && want > 0 && want <= avail)
    ? _fundRedeemCalc(h, want, nav, today)
    : { gross: 0, fee: 0, net: 0, costOut: 0, realized: 0, lotsUsed: [] };
  return {
    ok: true, today: today, dateTxt: _fundDate(today),
    fundId: fund.id, fundName: fund.name, nav: nav,
    shares: want, availShares: avail, holdingShares: h ? h.shares : 0,
    holdingCost: h ? h.cost : 0,
    gross: calc.gross, fee: calc.fee, net: calc.net,
    costOut: calc.costOut, realized: calc.realized, lotsUsed: calc.lotsUsed,
    payDay: today + 1, payTxt: _fundDate(today + 1),
    feeTxt: _fundRedeemFeeTxt(),
  };
}
function fundRedeem(fundId, shares, opts) {
  opts = _fundOpts(opts);
  if (fundId && typeof fundId === 'object') {
    opts = fundId; shares = opts.shares; fundId = opts.fundId;
  }
  if (shares && typeof shares === 'object') { opts = shares; shares = opts.shares; }
  var q = fundQuoteRedeem(fundId, shares, opts);
  if (!q.ok) return q;
  if (!(q.holdingShares > 0)) {
    return { ok: false, reason: 'none', quote: q,
      msg: '集团没持有' + q.fundName + '，赎回不了，一分没动。' };
  }
  if (!(q.availShares > 0)) {
    return { ok: false, reason: 'confirm', quote: q,
      msg: q.fundName + '是今天刚认购的，明天（' + _fundDate(q.today + 1)
        + '）确认后才能赎回，一分没动。' };
  }
  if (!(q.shares > 0) || q.shares > q.availShares) {
    return { ok: false, reason: 'shares', quote: q,
      msg: q.fundName + '眼下可赎回 ' + q.availShares.toLocaleString('zh-CN')
        + ' 份，赎回份额得在这个数以内，一分没动。' };
  }
  if (!(q.net > 0)) {
    return { ok: false, reason: 'amount', quote: q,
      msg: '这一笔赎回扣完费用落不下钱，先不赎，一分没动。' };
  }
  /* 在途笔数到顶先拒绝、份额不动，等到账几笔再赎——不能
   * 先扣份额再让在途款被台账上限挤掉。 */
  var peekSt = _fundPeek();
  if (peekSt && peekSt.pending.length >= _fundParams.pendingRowsCap) {
    return { ok: false, reason: 'pending', quote: q,
      msg: '赎回在途的笔数已经够多了，等几笔到账再赎这一笔，一分没动。' };
  }
  var st = _fundEnsure();
  var h = _fundHolding(st, q.fundId);
  /* 逐批扣份额与成本，先进先出；今天认购的那批不动 */
  var rest = q.shares;
  h.lots.forEach(function (lot) {
    if (rest <= 0.001 || lot.day >= q.today) return;
    var take = Math.min(lot.shares, rest);
    var c = take >= lot.shares ? lot.cost : Math.round(lot.cost * take / lot.shares);
    lot.shares = _fundRound(lot.shares - take, 2);
    lot.cost = Math.max(0, lot.cost - c);
    rest = _fundRound(rest - take, 2);
  });
  h.lots = h.lots.filter(function (lot) { return lot.shares > 0.001; });
  h.shares = _fundRound(h.shares - q.shares, 2);
  h.cost = Math.max(0, h.cost - q.costOut);
  if (!(h.shares > 0)) { h.shares = 0; h.cost = 0; h.lots = []; }
  h.lastRedeemDay = q.today;
  h.realized += q.realized;
  st.seq++;
  var pending = { id: 'fund' + st.seq, fundId: q.fundId, shares: q.shares,
    gross: q.gross, fee: q.fee, net: q.net, nav: q.nav,
    applyDay: q.today, payDay: q.payDay };
  st.pending.push(pending);
  st.stats.fees += q.fee;
  st.stats.realized += q.realized;
  var text = '集团赎回' + q.fundName + ' ' + q.shares.toLocaleString('zh-CN')
    + ' 份：按今日净值 ' + q.nav.toFixed(4) + ' 算得 ' + _fundMoney(q.gross)
    + '，扣赎回费 ' + _fundMoney(q.fee) + '，净得 ' + _fundMoney(q.net)
    + '，' + q.payTxt + '到账（T+1）。这一笔'
    + (q.realized > 0 ? '真挣了 ' + _fundMoney(q.realized)
      : q.realized < 0 ? '亏了 ' + _fundMoney(-q.realized) : '不赚不亏')
    + (h.shares > 0 ? '，还持有 ' + h.shares.toLocaleString('zh-CN') + ' 份。'
      : '，这只已经赎清。');
  _fundLog(st, q.today, text);
  _fundMsg = '✔ ' + text;
  return { ok: true, fundId: q.fundId, fundName: q.fundName, shares: q.shares,
    nav: q.nav, gross: q.gross, fee: q.fee, net: q.net,
    realized: q.realized, payDay: q.payDay, payTxt: q.payTxt,
    pending: pending, holding: { shares: h.shares, cost: h.cost },
    quote: q, msg: '✔ ' + text };
}
/* 日界/懒推进：到期的赎回款真入集团现金，重复调不重复付；
 * 没认购过直接返回、不落键。入账不成留着在途，下次再付。 */
function fundTick(day) {
  var out = { ok: true, paid: 0, amount: 0, msgs: [] };
  if (!_fundHasState()) return out;
  /* 目标日钳到今天：传未来日子等同今天，不提前支付赎回款 */
  var today = (day == null) ? _fundDay()
    : Math.min(_fundDay(), Math.round(_fundNum(day, 1, 100000, _fundDay())));
  var st = _fundEnsure();
  if (!st) return out;
  st.pending.slice().forEach(function (p) {
    if (p.payDay > today) return;
    var fund = _fundPublic(p.fundId);
    var why = '公募基金赎回到账：' + (fund ? fund.name : p.fundId)
      + ' ' + _fundMoney(p.net);
    if (!_fundEarn(p.net, why, p.id)) return;
    st.pending = st.pending.filter(function (x) { return x.id !== p.id; });
    st.stats.redeemedNet += p.net;
    out.paid++;
    out.amount += p.net;
    var text = (fund ? fund.name : '公募基金') + '赎回款 '
      + _fundMoney(p.net) + ' 已到账（' + _fundDate(p.applyDay)
      + '申请、' + _fundDate(p.payDay) + '到账），落进集团现金。';
    _fundLog(st, today, text);
    out.msgs.push(text);
  });
  return out;
}

/* ---------- 一屏读数（只读，不落键） ---------- */
function fundView(day) {
  var today = (day == null) ? _fundDay()
    : Math.round(_fundNum(day, 1, 100000, _fundDay()));
  var st = _fundPeek();
  var funds = _fundPublicFunds.map(function (fund) {
    var h = _fundHolding(st, fund.id);
    var nav = fundNavOf(fund.id, today);
    var shares = h ? h.shares : 0;
    var value = Math.round(shares * nav);
    return {
      id: fund.id, name: fund.name, note: fund.note,
      equityRatio: fund.equityRatio, subFeeRate: fund.subFeeRate,
      mgmtFeeRate: fund.mgmtFeeRate,
      sectorPref: _fundSectorPrefTxt(fund),
      nav: nav, navChangePct: _fundNavChangePct(fund.id, today),
      shares: shares, availShares: _fundAvailShares(h, today),
      cost: h ? h.cost : 0, value: value,
      floatPnl: shares > 0 ? value - (h ? h.cost : 0) : 0,
      realized: h ? h.realized : 0,
      cooldown: !!(h && h.lastSubDay === today),
    };
  });
  var held = funds.filter(function (f) { return f.shares > 0; });
  var pending = st ? st.pending.map(function (p) {
    var fund = _fundPublic(p.fundId);
    return { id: p.id, fundId: p.fundId, fundName: fund ? fund.name : p.fundId,
      shares: p.shares, gross: p.gross, fee: p.fee, net: p.net, nav: p.nav,
      applyDay: p.applyDay, applyTxt: _fundDate(p.applyDay),
      payDay: p.payDay, payTxt: _fundDate(p.payDay) };
  }) : [];
  return {
    today: today, dateTxt: _fundDate(today), engaged: !!st,
    cash: _fundCash(),
    institutions: fundInstitutions(today),
    moves: fundMoves(today, 10),
    funds: funds, holdings: held, holdingsCount: held.length,
    posValue: held.reduce(function (s, f) { return s + f.value; }, 0),
    posCost: held.reduce(function (s, f) { return s + f.cost; }, 0),
    floatPnl: held.reduce(function (s, f) { return s + f.floatPnl; }, 0),
    realized: funds.reduce(function (s, f) { return s + f.realized; }, 0),
    pending: pending,
    pendingNet: pending.reduce(function (s, p) { return s + p.net; }, 0),
    capRoom: Math.max(0, _fundParams.costCap - _fundTotalCost(st)),
    stats: st ? st.stats : { subscribed: 0, redeemedNet: 0, fees: 0, realized: 0 },
    log: st ? st.log.slice(0, 6) : [],
  };
}
/* 资产负债只读汇总接线口：持有市值与赎回在途应收进资产一
 * 侧，浮盈只作附注；现金认购时已扣、到账时已入，不重复加。 */
function fundSummary() {
  var v = fundView();
  return { holdingsCount: v.holdingsCount, posValue: v.posValue,
    posCost: v.posCost, floatPnl: v.floatPnl, realized: v.realized,
    pendingNet: v.pendingNet, pendingCount: v.pending.length };
}
function fundKpis() {
  var v = fundView();
  var mutual = v.institutions[0];
  return [
    ['公募基金规模', _fundYi(mutual.scaleYi), mutual.flowTxtToday],
    ['集团持有公募', v.holdingsCount
      ? v.holdingsCount + ' 只 · 市值 ' + _fundMoney(v.posValue) : '还没有持有',
      v.holdingsCount ? '成本 ' + _fundMoney(v.posCost) : '从三只公募里挑一只认购'],
    ['浮动盈亏', (v.floatPnl > 0 ? '+' : '') + _fundMoney(v.floatPnl),
      '只是账面，赎回才落袋'],
    ['赎回在途', v.pending.length ? _fundMoney(v.pendingNet) : '没有',
      v.pending.length ? '下一个交易日到账' : '赎回后摆在这里'],
  ];
}
function fundEffect() {
  var v = fundView();
  return { engaged: v.engaged, holdingsCount: v.holdingsCount,
    posValue: v.posValue, floatPnl: v.floatPnl,
    pendingNet: v.pendingNet, totalSignal: fundSeatSignal().totalSignal };
}

/* ---------- 界面卡 ---------- */
function _fundBtnStyle(hot) {
  return 'min-height:44px;padding:10px 14px;margin:4px 6px 4px 0;border-radius:10px;'
    + 'border:1px solid var(--line,#888);'
    + (hot ? 'border:2px solid var(--acc,#2e7d5b);font-weight:800;' : '');
}
function _fundInputStyle() {
  return 'min-height:44px;padding:8px 10px;margin:4px 6px 4px 0;border-radius:10px;'
    + 'border:1px solid var(--line,#888);width:140px;box-sizing:border-box;';
}
function _fundPreviewHTML(q) {
  if (!q || !q.ok) return _fundEsc(q ? q.msg : '');
  return '认购<b>' + _fundEsc(q.fundName) + '</b> ' + _fundMoney(q.amount)
    + '：申购费 ' + _fundMoney(q.fee) + '，余下 ' + _fundMoney(q.netAmount)
    + ' 按今日净值 ' + q.nav.toFixed(4) + ' 换得约 '
    + q.shares.toLocaleString('zh-CN') + ' 份，明天确认后可赎回。'
    + '管理费每年 ' + _fundRound(q.mgmtFeeRate * 100, 2)
    + '% 逐日从净值里扣；' + _fundEsc(_fundRedeemFeeTxt())
    + '，赎回款下一个交易日到账。净值涨了只是浮盈，赎回才落袋。'
    + (q.can ? '' : '<b>' + _fundEsc(q.why) + '</b>');
}
function fundCardHTML() {
  fundTick();
  var v = fundView();
  var msg = _fundMsg;
  _fundMsg = '';
  var kpi = function (label, val, sub) {
    return '<div style="flex:1;min-width:120px"><div style="font-size:11.5px;color:var(--mut);font-weight:700">'
      + label + '</div><div style="font-size:17px;font-weight:800">' + _fundEsc(val)
      + '</div><div style="font-size:11px;color:var(--mut);font-weight:700">'
      + _fundEsc(sub) + '</div></div>';
  };
  var kpis = fundKpis().map(function (r) { return kpi(r[0], r[1], r[2]); }).join('');
  var instRows = v.institutions.map(function (inst) {
    var holdings = inst.topHoldings.map(function (h) {
      return _fundEsc(h.name) + ' ' + h.weightPct + '%';
    }).join('、');
    return '<div style="padding:7px 0;border-bottom:1px solid var(--line,rgba(128,128,128,.25))">'
      + '<b>' + _fundEsc(inst.name) + '</b> '
      + '<span class="pill mid">规模 ' + _fundYi(inst.scaleYi) + ' · 仓位 '
      + Math.round(inst.equityRatio * 100) + '%</span>'
      + '<div style="font-size:11.5px;color:var(--mut);font-weight:700;line-height:1.7">'
      + _fundEsc(inst.stance) + '。今日申购约 ' + _fundYi(inst.subYi)
      + '、赎回约 ' + _fundYi(inst.redYi) + '，' + _fundEsc(inst.flowTxtToday)
      + '；' + _fundEsc(inst.flowTxt) + '。' + _fundEsc(inst.rebalanceTxt)
      + '。偏爱' + _fundEsc(inst.sectorPref) + '；重仓'
      + (holdings || '暂缺') + '。'
      + (inst.subscribable ? '下面三只公募可以认购。'
        : inst.id === 'private' ? '门槛高，只能看动向。'
        : inst.id === 'insurance' ? '用的是自家保费长钱，只能看动向。'
        : '不对外募资，只能看动向。')
      + '</div></div>';
  }).join('');
  var moveRows = v.moves.map(function (m) {
    var color = m.moveYi > 0 ? '#d33' : '#1a9e54';
    return '<div style="display:flex;gap:10px;flex-wrap:wrap;padding:4px 0;'
      + 'border-bottom:1px solid var(--line,rgba(128,128,128,.2));font-size:12px;font-weight:700">'
      + '<span style="min-width:84px">' + _fundEsc(m.fundName) + '</span>'
      + '<span style="color:' + color + '">' + (m.moveYi > 0 ? '▲ ' : '▼ ')
      + _fundEsc(m.direction) + '</span>'
      + '<span>' + _fundEsc(m.name) + '（' + _fundEsc(m.sectorName) + '）约 '
      + _fundYi(Math.abs(m.moveYi)) + '</span></div>';
  }).join('');
  var fundOpts = v.funds.map(function (f) {
    return '<option value="' + f.id + '"'
      + (f.id === _fundUiFundId ? ' selected' : '') + '>'
      + _fundEsc(f.name) + ' · 净值 ' + f.nav.toFixed(4) + '</option>';
  }).join('');
  var preview = _fundPreviewHTML(fundQuoteSubscribe(_fundUiFundId, 50000));
  var fundRows = v.funds.map(function (f) {
    var color = f.navChangePct > 0 ? '#d33' : f.navChangePct < 0 ? '#1a9e54' : 'var(--mut)';
    var pnlColor = f.floatPnl > 0 ? '#d33' : f.floatPnl < 0 ? '#1a9e54' : 'var(--mut)';
    var holdingTxt = f.shares > 0
      ? '持有 ' + f.shares.toLocaleString('zh-CN') + ' 份 · 市值 ' + _fundMoney(f.value)
        + ' · 成本 ' + _fundMoney(f.cost) + ' · <span style="color:' + pnlColor
        + '">' + (f.floatPnl > 0 ? '▲ ' : f.floatPnl < 0 ? '▼ ' : '● ')
        + '浮动盈亏 ' + (f.floatPnl > 0 ? '+' : '') + _fundMoney(f.floatPnl) + '</span>'
        + (f.availShares > 0
          ? ' · 可赎回 ' + f.availShares.toLocaleString('zh-CN') + ' 份'
          : ' · 今天认购的明天确认后可赎回')
      : '未持有';
    var redeemBtn = f.availShares > 0
      ? '<button class="actBtn blue" data-fund-redeem="' + f.id + '" style="'
        + _fundBtnStyle(false) + '">赎回全部可赎份额</button>'
      : '<button class="actBtn blue" data-fund-redeem="' + f.id + '" disabled style="'
        + _fundBtnStyle(false) + '">'
        + (f.shares > 0 ? '明天可赎回' : '未持有 · 不能赎回') + '</button>';
    return '<div style="padding:7px 0;border-bottom:1px solid var(--line,rgba(128,128,128,.25))">'
      + '<b>' + _fundEsc(f.name) + '</b> '
      + '<span style="font-weight:800">净值 ' + f.nav.toFixed(4) + '</span> '
      + '<span style="color:' + color + ';font-weight:800">'
      + (f.navChangePct > 0 ? '▲ +' : f.navChangePct < 0 ? '▼ ' : '● ')
      + _fundNum(f.navChangePct, -99, 99, 0).toFixed(2) + '%</span>'
      + '<div style="font-size:11.5px;color:var(--mut);font-weight:700;line-height:1.7">'
      + _fundEsc(f.note) + '。偏爱' + _fundEsc(f.sectorPref) + '，仓位 '
      + Math.round(f.equityRatio * 100) + '%，申购费 '
      + _fundRound(f.subFeeRate * 100, 2) + '%、管理费每年 '
      + _fundRound(f.mgmtFeeRate * 100, 2) + '%。' + holdingTxt + '。</div>'
      + '<div>' + redeemBtn + '</div></div>';
  }).join('');
  var pendingRows = v.pending.map(function (p) {
    return '<div style="font-size:12px;font-weight:700;padding:4px 0">'
      + '<span class="pill blue">在途</span> '
      + _fundEsc(p.fundName) + '赎回 ' + p.shares.toLocaleString('zh-CN')
      + ' 份，净得 ' + _fundMoney(p.net) + '（已扣赎回费 ' + _fundMoney(p.fee)
      + '），' + _fundEsc(p.applyTxt) + '申请、' + _fundEsc(p.payTxt)
      + '到账。</div>';
  }).join('');
  return '<div class="miniCard glass" id="fundCard" style="margin-bottom:12px"><h4>基金机构 · 公募认购</h4>'
    + '<div style="display:flex;gap:12px;flex-wrap:wrap;margin:6px 0">' + kpis + '</div>'
    + '<div class="cpNote" style="margin:6px 0">' + _fundEsc(v.dateTxt)
    + '，公募、私募、保险长投、量化四类基金各有各的钱袋子、申赎进出与调仓节奏，'
    + '对同业股的增减持摆在下面——它们买得多不等于股价必涨，动向只供看盘口强弱。'
    + '老板能亲手认购的是三只公募：真扣集团现金、份额记账，净值随同业行情与城里大气候走，'
    + '涨了只是浮盈好看，赎回才落袋，赎回款下一个交易日到账。</div>'
    + '<div class="toolRow"><span class="cnt fundMsg" role="status" aria-live="polite">'
    + _fundEsc(msg) + '</span></div>'
    + '<div style="margin-top:8px"><div style="font-size:12.5px;font-weight:800">四类基金机构</div>'
    + instRows + '</div>'
    + '<div style="margin-top:10px"><div style="font-size:12.5px;font-weight:800">今日增减持动向</div>'
    + (moveRows || '<div style="font-size:12px;color:var(--mut);font-weight:700;margin-top:4px">同业公司名单眼下暂缺，先看七行业指数。</div>')
    + '</div>'
    + '<div style="margin-top:10px"><div style="font-size:12.5px;font-weight:800">认购一只公募基金</div>'
    + '<label style="font-size:11.5px;font-weight:700">选基金 <select data-fund-field="fundId" style="'
    + _fundInputStyle() + 'width:auto">' + fundOpts + '</select></label>'
    + '<label style="font-size:11.5px;font-weight:700">认购金额（元） <input type="number" inputmode="numeric" min="'
    + _fundParams.subMin + '" max="' + _fundParams.subMax
    + '" step="1000" value="50000" data-fund-field="amount" style="'
    + _fundInputStyle() + '"></label>'
    + '<div data-fund-preview="1" aria-live="polite" style="font-size:12px;font-weight:700;line-height:1.7;margin:6px 0">'
    + preview + '</div>'
    + '<button class="actBtn" data-fund-subscribe="1" style="' + _fundBtnStyle(true)
    + '">按上面选的认购</button>'
    + '<div style="font-size:11.5px;color:var(--mut);font-weight:700;line-height:1.7">单笔认购 '
    + _fundMoney(_fundParams.subMin) + ' 到 ' + _fundMoney(_fundParams.subMax)
    + '，持有成本合计上限 ' + _fundMoney(_fundParams.costCap)
    + '，同一只基金一天认购一笔；' + _fundEsc(_fundRedeemFeeTxt()) + '。</div></div>'
    + '<div style="margin-top:10px"><div style="font-size:12.5px;font-weight:800">三只公募与集团持有</div>'
    + fundRows + '</div>'
    + (pendingRows
      ? '<div style="margin-top:10px"><div style="font-size:12.5px;font-weight:800">赎回在途</div>'
        + pendingRows + '</div>' : '')
    + (v.log.length ? '<div style="font-size:11.5px;color:var(--mut);font-weight:700;margin-top:8px;line-height:1.7">'
      + v.log.slice(0, 3).map(function (x) {
        return _fundEsc(_fundDate(x.day) + ' · ' + x.text);
      }).join('<br>') + '</div>' : '')
    + '</div>';
}
function _fundConfirm(text) {
  try { return typeof confirm === 'function' ? !!confirm(text) : false; } catch (e) { return false; }
}
function _fundReadForm(root) {
  var fields = {};
  root.querySelectorAll('[data-fund-field]').forEach(function (inp) {
    fields[inp.getAttribute('data-fund-field')] = inp.value;
  });
  return { fundId: fields.fundId || _fundUiFundId,
    amount: Math.round(+fields.amount || 0) };
}
function fundBind(root, rerender) {
  if (!root || !root.querySelectorAll) return;
  var done = function (m) {
    _fundMsg = m || '';
    if (typeof rerender === 'function') rerender();
  };
  var refreshPreview = function () {
    var form = _fundReadForm(root);
    if (_fundPublic(form.fundId)) _fundUiFundId = form.fundId;
    var box = null;
    root.querySelectorAll('[data-fund-preview]').forEach(function (el) { box = el; });
    if (box) box.innerHTML = _fundPreviewHTML(fundQuoteSubscribe(form.fundId, form.amount));
  };
  root.querySelectorAll('[data-fund-field]').forEach(function (inp) {
    if (inp.addEventListener) {
      inp.addEventListener('change', refreshPreview);
      inp.addEventListener('input', refreshPreview);
    }
  });
  root.querySelectorAll('[data-fund-subscribe]').forEach(function (b) {
    b.addEventListener('click', function () {
      var form = _fundReadForm(root);
      var q = fundQuoteSubscribe(form.fundId, form.amount);
      if (!q.ok) { done(q.msg); return; }
      if (!q.can) { done(q.why + '一分没动。'); return; }
      if (!_fundConfirm('集团认购' + q.fundName + ' ' + _fundMoney(q.amount)
        + '：申购费 ' + _fundMoney(q.fee) + '，按今日净值 ' + q.nav.toFixed(4)
        + ' 换得约 ' + q.shares.toLocaleString('zh-CN')
        + ' 份，明天确认后可赎回，赎回款下一个交易日到账。确认吗？')) return;
      var run = function (opts) {
        var o = {}; Object.keys(opts || {}).forEach(function (k) { o[k] = opts[k]; });
        return fundSubscribe(form.fundId, form.amount, o);
      };
      var r = run({});
      if (r && r.needFounderConfirm && _fundConfirm(r.msg + '\n确认要办吗？')) {
        r = run({ founderConfirmed: true });
      }
      done(r && r.msg);
    });
  });
  root.querySelectorAll('[data-fund-redeem]').forEach(function (b) {
    b.addEventListener('click', function () {
      var fundId = b.getAttribute('data-fund-redeem');
      var q = fundQuoteRedeem(fundId, 'all');
      if (!q.ok) { done(q.msg); return; }
      if (!(q.availShares > 0)) {
        done(q.holdingShares > 0
          ? q.fundName + '是今天刚认购的，明天确认后才能赎回，一分没动。'
          : '集团没持有' + q.fundName + '，赎回不了，一分没动。');
        return;
      }
      if (!_fundConfirm('集团赎回' + q.fundName + ' '
        + q.shares.toLocaleString('zh-CN') + ' 份：按今日净值 '
        + q.nav.toFixed(4) + ' 算得 ' + _fundMoney(q.gross)
        + '，扣赎回费 ' + _fundMoney(q.fee) + '，净得 ' + _fundMoney(q.net)
        + '，' + q.payTxt + '到账。确认吗？')) return;
      var r = fundRedeem(fundId, 'all');
      done(r && r.msg);
    });
  });
}
/* 资本页挂载：把基金机构卡摆到盘口卡下方，按钮点完重画。 */
function fundMount(el) {
  if (!el || typeof document === 'undefined' || !document.createElement) return;
  var card = document.createElement('div');
  card.innerHTML = '<div id="fundBox"></div>';
  el.insertBefore(card, el.firstChild);
  var box = card.querySelector('#fundBox');
  if (!box) return;
  var draw = function () {
    box.innerHTML = fundCardHTML();
    fundBind(box, draw);
  };
  draw();
}
