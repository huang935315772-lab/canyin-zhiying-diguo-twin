/* ================= 七行业指数与同业公司（sandbox/sector-index-ops.js）v3.27 B组 =================
 * 市场里不只有行无疆一家。本文件把七个行业摆到台面上：
 * 餐饮 / 食品制造 / 零售 / 物流 / 房地产 / 科技 / 金融，
 * 每行业四家同业公司（餐饮四家与资本市场标的池同名同源，
 * 其余行业里已在标的池的公司也同名、规模同口径），每家有
 * 自己的市值、营收、营收增速与利润率，逐日演算；行业指数
 * 按成分公司市值加权汇总，点位与涨跌供行情页顶部指数条与
 * 资本页同业榜读取。
 *   ① 纯只读演算：不落键、不动账、不产生一分现金。市值是
 *      市场给一家公司标的价，不是公司账上的钱；指数涨跌只
 *      说明这个行业眼下景不景气，不直接改任何公司的现金、
 *      也不反过来改个股价格。玩家公司不在成分里（上市后
 *      另行接入），本文件不读玩家账，历史点位不因玩家开店
 *      关店而回改。
 *   ② 确定性：同一天每次打开点位一模一样，不掷骰子。开局
 *      锚点日（第 214 天）七行业指数同为 1000 点，公司市值
 *      为各自底子；之后逐日按营收增速底子、全市场共同涨落、
 *      行业共同涨落与各家自己的消息面演算，单日涨跌钳在
 *      涨跌停一带。餐饮与零售的景气底子读城市真实基数
 *      （广州餐饮营业额与经济增速，citystats.js），读不到
 *      用同一口径的缺省数并在卡上明说。
 *   ③ 坏数据清洗：日子钳回界内（演算最多从锚点走十年），
 *      行业名认不出返回 null，原型键拒绝；所有读数封顶，
 *      天文数进不来。
 * 文案只写游戏世界里的事（哪个行业景气、哪家公司市值多少、
 * 营收涨得快不快），日期一律年月日。
 * 集成（集成组）：本文件无硬依赖，可排在 capital 区块前后
 * 任意位置拼入。行情页顶部指数条摆 sectorIndexBarHTML()
 * 一行；资本页摆 sectorCardHTML() 一张卡（七行业指数 +
 * 同业榜）；只要数不要卡时读 sectorIndexList() /
 * sectorIndexOf('餐饮') / sectorCompaniesOf('餐饮')。
 * 无需日界调用、无需读档恢复（本文件无自有状态）。 */
var _secParams = {
  anchorDay: 214,          /* 开局锚点日：七行业指数同为 1000 点 */
  basePoints: 1000,
  maxWalkDays: 3650,       /* 从锚点最多逐日演算十年，防天文日子拖慢 */
  dailyLimit: 0.098,       /* 单家公司单日涨跌钳在涨跌停一带 */
  marketVol: 0.006,        /* 全市场共同涨落的日幅度 */
};
/* 七行业与同业公司底子：市值/营收单位亿元（锚点日数），
 * growth 营收年增速，margin 利润率，vol 自家消息面日幅度，
 * beta 对全市场涨落的跟随程度。已在资本市场标的池的公司
 * 市值按其股价锚×总股本同口径取数，两处对得上。 */
var _secSectors = [
  { id: 'catering', name: '餐饮', vol: 0.007, note: '直营连锁、加盟品牌与区域龙头',
    companies: [
      { sym: '603901.SH', name: '粤陈记', kind: '直营连锁', capYi: 120, revYi: 46, growth: 0.10, margin: 0.11, vol: 0.013, beta: 0.9 },
      { sym: '603902.SH', name: '老广记', kind: '区域龙头', capYi: 111, revYi: 52, growth: 0.12, margin: 0.08, vol: 0.014, beta: 1.0 },
      { sym: '002902.SZ', name: '味先生', kind: '加盟品牌', capYi: 84, revYi: 38, growth: 0.14, margin: 0.06, vol: 0.017, beta: 1.1 },
      { sym: '002903.SZ', name: '点都德式茶楼', kind: '茶楼连锁', capYi: 64, revYi: 29, growth: 0.08, margin: 0.12, vol: 0.012, beta: 0.8 },
    ] },
  { id: 'food', name: '食品制造', vol: 0.005, note: '食品加工、调味品与预制菜',
    companies: [
      { sym: '603401.SH', name: '清源食品', kind: '食品加工', capYi: 119, revYi: 58, growth: 0.08, margin: 0.13, vol: 0.011, beta: 0.8 },
      { sym: '002411.SZ', name: '岭南调味', kind: '调味品', capYi: 96, revYi: 34, growth: 0.07, margin: 0.16, vol: 0.010, beta: 0.7 },
      { sym: '603412.SH', name: '鲜达预制菜', kind: '预制菜', capYi: 57, revYi: 41, growth: 0.18, margin: 0.05, vol: 0.018, beta: 1.1 },
      { sym: '002412.SZ', name: '江南米面', kind: '米面粮油', capYi: 73, revYi: 66, growth: 0.04, margin: 0.08, vol: 0.009, beta: 0.6 },
    ] },
  { id: 'retail', name: '零售', vol: 0.006, note: '商超、便利店与百货',
    companies: [
      { sym: '002401.SZ', name: '乐活零售', kind: '连锁商超', capYi: 101, revYi: 132, growth: 0.07, margin: 0.03, vol: 0.012, beta: 0.9 },
      { sym: '603421.SH', name: '万家便利', kind: '便利店', capYi: 88, revYi: 74, growth: 0.11, margin: 0.04, vol: 0.013, beta: 1.0 },
      { sym: '002421.SZ', name: '邻里优选', kind: '社区超市', capYi: 46, revYi: 58, growth: 0.13, margin: 0.02, vol: 0.016, beta: 1.1 },
      { sym: '603422.SH', name: '潮品百货', kind: '百货商场', capYi: 65, revYi: 49, growth: 0.03, margin: 0.05, vol: 0.012, beta: 0.9 },
    ] },
  { id: 'logistics', name: '物流', vol: 0.006, note: '配送、冷链与仓储供应链',
    companies: [
      { sym: '603501.SH', name: '顺岭物流', kind: '综合物流', capYi: 142, revYi: 96, growth: 0.09, margin: 0.07, vol: 0.012, beta: 1.0 },
      { sym: '603502.SH', name: '粤通供应链', kind: '供应链', capYi: 90, revYi: 71, growth: 0.10, margin: 0.06, vol: 0.013, beta: 1.0 },
      { sym: '002511.SZ', name: '冷链达', kind: '冷链配送', capYi: 52, revYi: 33, growth: 0.15, margin: 0.05, vol: 0.016, beta: 1.1 },
      { sym: '002512.SZ', name: '城配快运', kind: '同城配送', capYi: 44, revYi: 47, growth: 0.12, margin: 0.04, vol: 0.015, beta: 1.1 },
    ] },
  { id: 'property', name: '房地产', vol: 0.008, note: '商业地产开发与物业',
    companies: [
      { sym: '600301.SH', name: '江湾置业', kind: '地产开发', capYi: 181, revYi: 118, growth: 0.01, margin: 0.09, vol: 0.014, beta: 1.1 },
      { sym: '000901.SZ', name: '南城地产', kind: '地产开发', capYi: 116, revYi: 84, growth: 0.00, margin: 0.07, vol: 0.015, beta: 1.1 },
      { sym: '002521.SZ', name: '汇商物业', kind: '物业管理', capYi: 58, revYi: 26, growth: 0.06, margin: 0.14, vol: 0.010, beta: 0.7 },
      { sym: '603521.SH', name: '汇邻商业', kind: '商业地产', capYi: 79, revYi: 39, growth: 0.03, margin: 0.11, vol: 0.012, beta: 0.9 },
    ] },
  { id: 'tech', name: '科技', vol: 0.009, note: '软件、芯片与门店智能设备',
    companies: [
      { sym: '002301.SZ', name: '星图半导体', kind: '半导体', capYi: 373, revYi: 88, growth: 0.18, margin: 0.20, vol: 0.020, beta: 1.3 },
      { sym: '300201.SZ', name: '澜芯科技', kind: '芯片设计', capYi: 212, revYi: 54, growth: 0.17, margin: 0.16, vol: 0.019, beta: 1.3 },
      { sym: '002302.SZ', name: '明衡软件', kind: '企业软件', capYi: 189, revYi: 47, growth: 0.14, margin: 0.22, vol: 0.017, beta: 1.2 },
      { sym: '300211.SZ', name: '餐云科技', kind: '餐饮软件', capYi: 61, revYi: 12, growth: 0.24, margin: 0.10, vol: 0.022, beta: 1.2 },
    ] },
  { id: 'finance', name: '金融', vol: 0.005, note: '银行、证券与保险',
    companies: [
      { sym: '601101.SH', name: '江南银行', kind: '商业银行', capYi: 671, revYi: 210, growth: 0.04, margin: 0.34, vol: 0.007, beta: 1.0 },
      { sym: '601102.SH', name: '南粤银行', kind: '商业银行', capYi: 390, revYi: 128, growth: 0.05, margin: 0.32, vol: 0.008, beta: 1.0 },
      { sym: '600311.SH', name: '岭南证券', kind: '证券公司', capYi: 168, revYi: 44, growth: 0.09, margin: 0.28, vol: 0.016, beta: 1.4 },
      { sym: '601311.SH', name: '安康保险', kind: '保险公司', capYi: 246, revYi: 156, growth: 0.06, margin: 0.12, vol: 0.010, beta: 0.9 },
    ] },
];
function _secNum(v, lo, hi, dft) {
  var n = +v;
  if (!isFinite(n)) return dft;
  return Math.max(lo, Math.min(hi, n));
}
function _secBadId(id) {
  return id == null || id === '' || id === '__proto__' || id === 'constructor' || id === 'prototype';
}
function _secDay(day) {
  var today = 214;
  try { today = Math.floor(GAME.state.time.day); } catch (e) {
    try { if (typeof gDay !== 'undefined' && isFinite(+gDay)) today = Math.floor(+gDay); } catch (e2) {}
  }
  var d = (day == null) ? today : Math.round(_secNum(day, 1, 100000, today));
  /* 演算步数封顶：离锚点太远的日子按界内最近一天算 */
  return Math.max(_secParams.anchorDay - _secParams.maxWalkDays,
    Math.min(_secParams.anchorDay + _secParams.maxWalkDays, Math.max(1, d)));
}
function _secDate(day) {
  try { if (typeof fmtDate === 'function') return fmtDate(day); } catch (e) {}
  var dt = new Date(2026, 4, 4 + (Math.floor(day) - 1));
  return dt.getFullYear() + '年' + (dt.getMonth() + 1) + '月' + dt.getDate() + '日';
}
function _secEsc(s) {
  return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;')
    .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
function _secHash(str) {
  var h = 2166136261, s = String(str);
  for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}
/* 确定性日噪声 -1..1：同一家公司同一天恒定，近似正态（三个
 * 均匀量叠加），不掷骰子。 */
function _secNoise(key, day) {
  var h = _secHash(key + '|' + day);
  var next = function () {
    h = (Math.imul(h, 1664525) + 1013904223) >>> 0;
    return h / 4294967296;
  };
  return (next() + next() + next() - 1.5) / 1.5;
}
/* 城市真实基数（只读）：餐饮盘子与经济增速给餐饮/零售景气
 * 底子定调；读不到用广州同一口径的缺省数，明说。 */
function _secCityBase() {
  var base = { cateringYi: 1000, gdpGrowth: 0.021, known: false };
  try {
    if (typeof cityReal === 'function') {
      var r = cityReal('广州');
      if (r && typeof r === 'object') {
        if (isFinite(+r.cateringTurnover) && +r.cateringTurnover > 0) {
          base.cateringYi = Math.round(_secNum(+r.cateringTurnover / 100000000, 10, 100000, 1000));
          base.known = true;
        }
        if (isFinite(+r.gdpGrowth)) base.gdpGrowth = _secNum(+r.gdpGrowth, -0.05, 0.15, 0.021);
      }
    }
  } catch (e) {}
  return base;
}
/* 行业景气底子（年化）：经济增速高，餐饮零售物流跟着松一截；
 * 地产与金融另有自己的周期底子。封顶 ±1.5 个百分点。 */
function _secSectorDrift(sector, cityBase) {
  var g = cityBase.gdpGrowth - 0.02;
  var adj = {
    catering: g * 0.5, food: g * 0.3, retail: g * 0.5, logistics: g * 0.4,
    property: -0.012 + g * 0.6, tech: 0.008, finance: g * 0.4,
  }[sector.id] || 0;
  return _secNum(adj, -0.015, 0.015, 0);
}
function _secDailyReturn(sector, comp, day, cityBase) {
  var drift = (comp.growth * 0.65 + _secSectorDrift(sector, cityBase)) / 250;
  var market = _secNoise('market', day) * _secParams.marketVol * comp.beta;
  var sectorShock = _secNoise('sector:' + sector.id, day) * sector.vol;
  var own = _secNoise('comp:' + comp.sym, day) * comp.vol;
  return _secNum(drift + market + sectorShock + own,
    -_secParams.dailyLimit, _secParams.dailyLimit, 0);
}
/* 从锚点逐日累到目标日的对数涨幅（备忘最近一天，向前续算；
 * 纯演算缓存，不进存档）。 */
var _secMemo = {};
function _secCumAt(day) {
  var anchor = _secParams.anchorDay;
  var cityBase = _secCityBase();
  /* 备忘按城市基数分开记：基数读数变了（或刚读到），同日点位
   * 跟着新基数走，不拿旧基数算出的点位串档。 */
  var memoKey = day + '|' + cityBase.cateringYi + '|' + cityBase.gdpGrowth
    + '|' + (cityBase.known ? 1 : 0);
  var blank = function () {
    var o = {};
    _secSectors.forEach(function (s) {
      s.companies.forEach(function (c) { o[c.sym] = 0; });
    });
    return o;
  };
  if (_secMemo[memoKey]) return Object.assign({}, _secMemo[memoKey]);
  /* 从备忘里离目标最近的一天续算（锚点恒为零涨幅起点）；
   * 只续同一城市基数下算出的备忘，不混基数。 */
  var cum = blank(), from = anchor, bestDist = Math.abs(day - anchor);
  Object.keys(_secMemo).forEach(function (k) {
    if (k.slice(k.indexOf('|')) !== memoKey.slice(memoKey.indexOf('|'))) return;
    var kd = parseInt(k, 10), dist = Math.abs(day - kd);
    if (dist < bestDist) {
      bestDist = dist;
      from = kd;
      cum = {};
      Object.keys(_secMemo[k]).forEach(function (sym) { cum[sym] = _secMemo[k][sym]; });
    }
  });
  if (day > from) {
    for (var d = from + 1; d <= day; d++) {
      _secSectors.forEach(function (s) {
        s.companies.forEach(function (c) {
          cum[c.sym] += Math.log(1 + _secDailyReturn(s, c, d, cityBase));
        });
      });
    }
  } else if (day < from) {
    for (var d2 = from; d2 > day; d2--) {
      _secSectors.forEach(function (s) {
        s.companies.forEach(function (c) {
          cum[c.sym] -= Math.log(1 + _secDailyReturn(s, c, d2, cityBase));
        });
      });
    }
  }
  if (Object.keys(_secMemo).length > 8) _secMemo = {};
  _secMemo[memoKey] = cum;
  /* 返回副本：调用方改返回值不毒备忘 */
  return Object.assign({}, cum);
}
function _secCompanyAt(sector, comp, day, cum, prevCum) {
  var years = (day - _secParams.anchorDay) / 365;
  var capYi = comp.capYi * Math.exp(_secNum(cum[comp.sym], -3, 3, 0));
  var prevCapYi = comp.capYi * Math.exp(_secNum(prevCum[comp.sym], -3, 3, 0));
  var revFactor = _secNum(Math.pow(1 + comp.growth, years), 0.2, 8, 1);
  var revYi = comp.revYi * revFactor;
  /* 利润率随季度景气小幅摆动、随规模扩张微升，钳回界内 */
  var quarter = Math.floor((day - _secParams.anchorDay) / 91);
  var margin = _secNum(comp.margin
    + _secNoise('margin:' + comp.sym, quarter) * 0.008
    + _secNum(years, -2, 10, 0) * (comp.growth - 0.08) * 0.01,
    -0.05, 0.45, comp.margin);
  var r2 = function (x) { return Math.round(x * 100) / 100; };
  return {
    sym: comp.sym, name: comp.name, kind: comp.kind,
    sectorId: sector.id, sectorName: sector.name,
    capYi: r2(capYi),
    changePct: prevCapYi > 0 ? r2((capYi / prevCapYi - 1) * 100) : 0,
    revYi: r2(revYi),
    growthPct: r2(comp.growth * 100),
    marginPct: r2(margin * 100),
    profitYi: r2(revYi * margin),
  };
}
function _secSectorAt(sector, day) {
  var cum = _secCumAt(day);
  var prevCum = _secCumAt(day - 1);
  var companies = sector.companies.map(function (c) {
    return _secCompanyAt(sector, c, day, cum, prevCum);
  }).sort(function (a, b) { return b.capYi - a.capYi; });
  var baseCap = sector.companies.reduce(function (a, c) { return a + c.capYi; }, 0);
  var totalCap = companies.reduce(function (a, c) { return a + c.capYi; }, 0);
  var prevTotal = sector.companies.reduce(function (a, c) {
    return a + c.capYi * Math.exp(_secNum(prevCum[c.sym], -3, 3, 0));
  }, 0);
  var points = _secParams.basePoints * totalCap / baseCap;
  var prevPoints = _secParams.basePoints * prevTotal / baseCap;
  var r2 = function (x) { return Math.round(x * 100) / 100; };
  return {
    id: sector.id, name: sector.name, note: sector.note,
    day: day, dateTxt: _secDate(day),
    points: r2(points),
    changePct: prevPoints > 0 ? r2((points / prevPoints - 1) * 100) : 0,
    sinceAnchorPct: r2((points / _secParams.basePoints - 1) * 100),
    totalCapYi: r2(totalCap),
    leader: companies[0] ? companies[0].name : '',
    companies: companies,
  };
}
function _secFindSector(idOrName) {
  if (_secBadId(idOrName)) return null;
  var key = String(idOrName), found = null;
  _secSectors.forEach(function (s) {
    if (s.id === key || s.name === key) found = s;
  });
  return found;
}
/* 七行业指数一览（只读）：点位、今日涨跌、开局以来涨跌、
 * 行业总市值与成分公司。供行情页顶部指数条与资本页读取。 */
function sectorIndexList(day) {
  var d = _secDay(day);
  return _secSectors.map(function (s) { return _secSectorAt(s, d); });
}
function sectorIndexOf(idOrName, day) {
  var s = _secFindSector(idOrName);
  if (!s) return null;
  return _secSectorAt(s, _secDay(day));
}
/* 某行业同业公司榜（按市值排）：市值、营收、增速、利润率。 */
function sectorCompaniesOf(idOrName, day) {
  var s = sectorIndexOf(idOrName, day);
  return s ? s.companies : null;
}
/* 全市场同业总榜（七行业二十八家按市值排，前 limit 家）。 */
function sectorPeerTable(day, limit) {
  var n = Math.round(_secNum(limit == null ? 12 : limit, 1, 28, 12));
  var all = [];
  sectorIndexList(day).forEach(function (s) {
    s.companies.forEach(function (c) { all.push(c); });
  });
  all.sort(function (a, b) { return b.capYi - a.capYi; });
  return all.slice(0, n);
}
function sectorIndexKpis(day) {
  var list = sectorIndexList(day);
  var sorted = list.slice().sort(function (a, b) { return b.changePct - a.changePct; });
  var fmt = function (s) {
    return s.name + ' ' + s.points.toFixed(1) + '（' +
      (s.changePct > 0 ? '+' : '') + s.changePct.toFixed(2) + '%）';
  };
  return [
    ['今天最景气的行业', fmt(sorted[0])],
    ['今天最冷清的行业', fmt(sorted[sorted.length - 1])],
    ['餐饮行业指数', fmt(list[0])],
  ];
}

/* 行情页顶部指数条：七行业点位与涨跌，红涨绿跌。 */
function sectorIndexBarHTML(day) {
  var list = sectorIndexList(day);
  var cells = list.map(function (s) {
    var color = s.changePct > 0 ? '#d33' : s.changePct < 0 ? '#1a9e54' : 'var(--mut)';
    var arrow = s.changePct > 0 ? '▲' : s.changePct < 0 ? '▼' : '—';
    return '<span style="white-space:nowrap;margin-right:14px"><span style="color:var(--mut);font-weight:700">' +
      _secEsc(s.name) + '</span> <b>' + s.points.toFixed(1) + '</b> ' +
      '<span style="color:' + color + ';font-weight:800">' + arrow + ' ' +
      (s.changePct > 0 ? '+' : '') + s.changePct.toFixed(2) + '%</span></span>';
  }).join('');
  return '<div class="sectorIndexBar" style="overflow-x:auto;padding:6px 2px;font-size:12.5px" ' +
    'aria-label="七行业指数">' + cells + '</div>';
}
/* 同业榜：某行业四家（或全市场前十二家）市值与经营底子。 */
function sectorPeerTableHTML(day, idOrName) {
  var rowsData = idOrName ? sectorCompaniesOf(idOrName, day) : sectorPeerTable(day, 12);
  if (!rowsData) {
    return '<div style="font-size:12px;color:var(--mut);font-weight:700">这个行业眼下没有同业榜，先看七个行业里有的。</div>';
  }
  var rows = rowsData.map(function (c, i) {
    var color = c.changePct > 0 ? '#d33' : c.changePct < 0 ? '#1a9e54' : 'var(--mut)';
    return '<div style="display:flex;gap:10px;flex-wrap:wrap;padding:6px 0;border-bottom:1px solid var(--line,rgba(128,128,128,.25));font-size:12px;font-weight:700">' +
      '<span style="min-width:150px">' + (i + 1) + '. ' + _secEsc(c.name) +
      ' <small style="color:var(--mut)">' + _secEsc(c.sectorName) + ' · ' + _secEsc(c.kind) + '</small></span>' +
      '<span>市值 ' + c.capYi.toLocaleString('zh-CN') + ' 亿</span>' +
      '<span style="color:' + color + '">' + (c.changePct > 0 ? '+' : '') + c.changePct.toFixed(2) + '%</span>' +
      '<span>营收 ' + c.revYi.toLocaleString('zh-CN') + ' 亿</span>' +
      '<span>营收增速 ' + (c.growthPct > 0 ? '+' : '') + c.growthPct.toFixed(1) + '%</span>' +
      '<span>利润率 ' + c.marginPct.toFixed(1) + '%</span></div>';
  }).join('');
  return '<div class="sectorPeerTable">' + rows + '</div>';
}
/* 七行业指数卡：指数条 + 每行业景气与龙头 + 全市场同业榜。
 * 纯展示无按钮，只看不落键。 */
function sectorCardHTML(day) {
  var d = _secDay(day);
  var list = sectorIndexList(d);
  var cityBase = _secCityBase();
  var blocks = list.map(function (s) {
    var color = s.changePct > 0 ? '#d33' : s.changePct < 0 ? '#1a9e54' : 'var(--mut)';
    var mood = s.changePct >= 0.5 ? '景气' : s.changePct > 0.1 ? '偏暖'
      : s.changePct <= -0.5 ? '冷清' : s.changePct < -0.1 ? '偏冷' : '平稳';
    return '<div style="flex:1;min-width:150px;padding:8px 0">' +
      '<div style="font-size:11.5px;color:var(--mut);font-weight:700">' + _secEsc(s.name) +
      ' · ' + _secEsc(s.note) + '</div>' +
      '<div style="font-size:17px;font-weight:800">' + s.points.toFixed(1) +
      ' <span style="font-size:12px;color:' + color + '">' +
      (s.changePct > 0 ? '+' : '') + s.changePct.toFixed(2) + '%</span></div>' +
      '<div style="font-size:11px;color:var(--mut);font-weight:700">今天' + mood +
      ' · 行业总市值 ' + s.totalCapYi.toLocaleString('zh-CN') + ' 亿 · 龙头 ' +
      _secEsc(s.leader) + '</div></div>';
  }).join('');
  return '<div class="miniCard glass" id="sectorCard" style="margin-bottom:12px"><h4>七行业指数与同业公司</h4>' +
    sectorIndexBarHTML(d) +
    '<div class="cpNote" style="margin:6px 0">' + _secEsc(_secDate(d)) +
    '，餐饮、食品制造、零售、物流、房地产、科技、金融七个行业各四家同业公司摆在台面上：' +
    '指数看行业景不景气，同业榜看谁家市值大、营收涨得快、利润率厚。' +
    '市值是市场给一家公司标的价，不是公司账上的钱，指数涨跌不会让任何一家公司账上多一分现金。' +
    (cityBase.known
      ? '餐饮景气的底子对照广州一城约 ' + cityBase.cateringYi.toLocaleString('zh-CN') + ' 亿元的餐饮盘子。'
      : '城市餐饮盘子的数眼下暂缺，餐饮景气先按往年情形估。') + '</div>' +
    '<div style="display:flex;gap:12px;flex-wrap:wrap">' + blocks + '</div>' +
    '<div style="font-size:12.5px;font-weight:800;margin-top:8px">同业榜 · 市值靠前的公司</div>' +
    sectorPeerTableHTML(d) +
    '</div>';
}
