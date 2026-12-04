/* ================= 城市数据 · 广州真实数据 + 游戏动态联动 =================
 * 右侧「城市总览」面板的数据层（先只做广州）。
 * 规则：
 *  - 真实城市数据只用已核实的官方/公开数（2024 年广州市统计公报等），
 *    门店数 18.6 万家另见《2024年广州国际美食餐饮产业大数据报告》
 *    （2024 年上半年在营门店数，非政府统计口径），登记主体 24.8 万家
 *    为广州市商务局口径（登记主体≠门店）；查不到的数宁可不写；
 *    所有游戏内数字只读 GAME / SIM / BIZ / CITYREAL 等已有系统算出来的，
 *    不编数、不用 Math.random 裸随机（确定性种子）。
 *  - 派生指标只在这里算一次；GAME.sel 里只留薄代理（见 store.js），
 *    渲染函数只读这里，不自己重算（DATA-ARCHITECTURE.md 规则 1/2）。
 *  - 本文件不碰 DOM（渲染与画布绘制另见 cityPanelValues / cityDrawHeat /
 *    cityDrawCurve，调用方传 ctx/元素进来），可在 node:vm 测试沙箱直接加载。
 *  - 游戏内日历锚点与 store.js 一致：第 214 天 = 2026-12-03（周四），
 *    第 1 天 = 2026-05-04（周一）；天数逻辑仍用数字天，只显示换算。
 */

/* ---- 广州真实数据（2024 年，来源见 source） ---- */
var CITY_REAL = {
  name: '广州市', year: 2024,
  source: '广州市统计局《2024年广州市国民经济和社会发展统计公报》',
  /* 2024 年末常住人口 1,897.8 万，比上年末 +15.1 万（约 +0.8%） */
  population: 18978000, populationDelta: 151000, populationGrowth: 0.008,
  /* 2024 年 GDP 31,032.5 亿，同比 +2.1%；人均 GDP ¥164,171（按年平均人口算，
   * 与年末人口直接相除略有出入，故人均单列，不由年末人口重算） */
  gdp: 3103250000000, gdpGrowth: 0.021, gdpPerCapita: 164171,
  /* 2024 年社会消费品零售总额 11,055.8 亿 */
  retailSales: 1105580000000,
  /* 2024 年全市餐饮营业额超 ¥1,000 亿（已公布的是下限，取 1,000 亿为基数），
   * 增速居一线城市第一；住宿餐饮业零售额 964.93 亿（+1.8%） */
  cateringTurnover: 100000000000, cateringRetail: 96493000000,
  /* 餐饮门店 2024 年上半年近 18.6 万家，一线城市第一。
   * 口径注意：该数出自《2024年广州国际美食餐饮产业大数据报告》
   * （2024 年上半年在营门店数；时代周报/格隆汇 2025-04-13 报道），
   * 不是政府统计口径，不要把它写成统计局数。 */
  cateringStores: 186000,
  storeSource: '《2024年广州国际美食餐饮产业大数据报告》（2024年上半年在营门店数）',
  /* 餐饮商事登记市场主体 24.8 万家（广州市商务局口径，截至 2024 年底）。
   * 这是登记主体数，不是门店数，两者不要混用；面板上如提，单写「登记主体」。 */
  cateringEntities: 248000,
  entitiesSource: '广州市商务局（截至2024年底餐饮商事登记市场主体）',
  /* 人均年餐饮消费近 ¥7,000（2023 年，全国第一） */
  cateringPerCapita: 7000,
  /* 广州全市餐饮客流 186 万/日（游戏内商圈卡「广州全市」） */
  cityFlowDay: 1860000,
};
/* 游戏开局锚点日（与 store.js 的 GAME_ANCHOR_DAY 一致）：竞品净变化从这天起算 */
var CITY_ANCHOR_DAY = 214;
/* 份额历史 sidecar（不在主存档 twin_save_v1 里，另存一个小键，避免改存档格式） */
var CITY_HIST_KEY = 'twin_city_hist_v1';
var _cityHistMem = null; // 无 localStorage 时的内存兜底（测试沙箱）

/* ---- 五区商圈基数（与游戏内商圈卡 TRADES / 选址评估 BIZ.sites 同数） ---- */
var CITY_DISTRICTS = [
  /* 天河商圈：客流 12.8 万/日 · ¥128/人 · 竞品 214 家（TRADES） */
  { id: 'tianhe', name: '天河区', trade: '天河商圈', center: [113.325, 23.135], flow: 128000, spend: 128, comp: 214 },
  /* 北京路商圈：客流 11.2 万/日 · ¥86/人 · 竞品 186 家（TRADES） */
  { id: 'yuexiu', name: '越秀区', trade: '北京路商圈', center: [113.267, 23.128], flow: 112000, spend: 86, comp: 186 },
  /* 江南西商圈：客流 6.4 万/日 · ¥72/人 · 竞品 92 家（TRADES） */
  { id: 'haizhu', name: '海珠区', trade: '江南西商圈', center: [113.317, 23.095], flow: 64000, spend: 72, comp: 92 },
  /* 白云商圈：客流 5.1 万/日 · ¥64/人 · 竞品 77 家（TRADES） */
  { id: 'baiyun', name: '白云区', trade: '白云商圈', center: [113.273, 23.285], flow: 51000, spend: 64, comp: 77 },
  /* 大学城商圈：客流 4.6 万/日 · 竞品 41 家（选址评估 BIZ.sites 番禺大学城店）；
   * 人均消费无本区数，用全市均值 ¥92/人（TRADES 广州全市） */
  { id: 'panyu', name: '番禺区', trade: '大学城商圈', center: [113.360, 22.950], flow: 46000, spend: 92, comp: 41 },
];
/* 商圈名 → 区（用于扩张新店 zone 落点；荔湾/黄埔/增城不在五区表里，记 other） */
var CITY_TRADE_DISTRICT = {
  '天河': 'tianhe', '员村': 'tianhe', '珠江新城': 'tianhe', '天河城': 'tianhe',
  '越秀': 'yuexiu', '东山口': 'yuexiu', '北京路': 'yuexiu',
  '海珠': 'haizhu', '客村': 'haizhu', '江南西': 'haizhu', '丽影': 'haizhu',
  '白云': 'baiyun', '嘉禾': 'baiyun', '同和': 'baiyun', '嘉禾望岗': 'baiyun',
  '番禺': 'panyu', '大学城': 'panyu', '市桥': 'panyu', '南站': 'panyu',
  '荔湾': 'other', '上下九': 'other', '黄埔': 'other', '科学城': 'other', '大沙地': 'other',
  '增城': 'other', '新塘': 'other',
};
/* 热力图色块：沿用原 8 个示意位置（画布是示意图，非地理投影），各块挂到商圈上 */
var CITY_HEAT_BLOBS = [
  { x: .62, y: .38, trade: '天河商圈', share: 1 }, { x: .66, y: .42, trade: '北京路商圈', share: 1 },
  { x: .30, y: .55, trade: '江南西商圈', share: 1 }, { x: .45, y: .68, trade: '白云商圈', share: 1 },
  { x: .82, y: .60, trade: '科学城商圈', share: 1 }, { x: .15, y: .30, trade: '大学城商圈', share: 1 },
  { x: .88, y: .25, trade: '天河商圈', share: .35 }, { x: .50, y: .20, trade: '北京路商圈', share: .4 },
];
/* 科学城商圈（黄埔）不在五区表里，热力用其 TRADES 基数：客流 3.1 万/日 · ¥95/人 · 竞品 28 家 */
var CITY_TRADE_EXTRA = { '科学城商圈': { flow: 31000, spend: 95, comp: 28 } };
/* 天气效果文案：与 cityreal.js 的 WXS 表同文（晴/多云/小雨/暴雨/雪/雾） */
var CITY_WX_FX = {
  '晴': '到店客流平稳', '多云': '客流无明显变化', '小雨': '外卖 +24% · 到店 -8%',
  '暴雨': '外卖 +45% · 到店 -22%', '雪': '热饮火锅 +30% · 路况缓慢', '雾': '到店 -12% · 能见度低',
};
/* 食材价格：与供应链「价格行情」图同款生成式（基数/漂移/振幅/种子一致），
 * 30 天窗口随游戏天滚动，idx = (day-1) % 30；蔬菜/海鲜无价格序列，不编 */
var CITY_PRICE_SERIES = [
  { name: '五花肉', base: 17.5, drift: 1.1, amp: .3, seed: 1 },
  { name: '鸡蛋', base: 5.05, drift: -.16, amp: .12, seed: 4 },
  { name: '大豆油', base: 9.7, drift: .12, amp: .08, seed: 7 },
  { name: '高筋面粉', base: 3.4, drift: 0, amp: .05, seed: 9 },
];

/* ---- 小工具 ---- */
function _cityHash(n) { var a = (n * 2654435761 + 97) >>> 0; a ^= a >>> 15; a = Math.imul(a, 2246822519) >>> 0; a ^= a >>> 13; return (a >>> 0) / 4294967296; }
function _cityClamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
function _cityRound(n) { return Math.round(n); }
/* 游戏年份（走 store.js 的 gameDate；独立加载时用锚点兜底） */
function cityGameYear(day) {
  if (typeof gameDate === 'function') return gameDate(day).getFullYear();
  var dt = new Date(2026, 11, 3 + (day - CITY_ANCHOR_DAY)); return dt.getFullYear();
}
/* 今日系数：复用 SIM 已有的工作日/天气/季节/节假日系数（SIM._dayFactor） */
function cityDayFactor(day) {
  try {
    if (typeof SIM !== 'undefined' && SIM) {
      if (typeof SIM._dayFactor === 'function') return SIM._dayFactor(day);
      var wd = (typeof SIM.weekdayOf === 'function') ? SIM.weekdayOf(day) : new Date(2026, 11, 3 + (day - CITY_ANCHOR_DAY)).getDay();
      var f = {
        wk: (wd === 0 || wd === 6) ? 1.12 : 1.0,
        weather: (typeof SIM.weatherFactor === 'function') ? SIM.weatherFactor(day) : 1,
        season: (typeof SIM.seasonFactor === 'function') ? SIM.seasonFactor(day) : 1,
        holiday: (typeof SIM.holidayFactor === 'function') ? SIM.holidayFactor(day) : 1,
      };
      f.all = f.wk * f.weather * f.season * f.holiday; return f;
    }
  } catch (e) {}
  return { wk: 1, weather: 1, season: 1, holiday: 1, all: 1 };
}
/* 当日客流曲线已走掉的比例（SIM 小时客流曲线；无 SIM 时按分钟占比） */
function cityCurveFraction(day, min) {
  try {
    if (typeof SIM !== 'undefined' && SIM && SIM._curveNorm) {
      var h = Math.floor((min || 0) / 60) % 24, f = 0;
      for (var i = 0; i < h; i++) f += SIM._curveNorm[i];
      f += (((min || 0) % 60) / 60) * SIM._curveNorm[h];
      return _cityClamp(f, 0, 1);
    }
  } catch (e) {}
  return _cityClamp((min || 0) / 1440, 0, 1);
}
/* 读 GAME / SIM 的适配（无 GAME 时回退到全局量/默认值，测试沙箱可用） */
function _cityGzStores() {
  try {
    if (typeof GAME !== 'undefined' && GAME && GAME.sel && typeof GAME.sel.gzStoreCount === 'function') return GAME.sel.gzStoreCount();
    if (typeof GAME !== 'undefined' && GAME && GAME.state && GAME.state.stores) return GAME.state.stores.gz || 0;
  } catch (e) {}
  try { if (typeof GAME_GZ_STORES !== 'undefined') return GAME_GZ_STORES; } catch (e) {}
  return 8;
}
function _cityStores() {
  try {
    if (typeof GAME !== 'undefined' && GAME && GAME.sel && typeof GAME.sel.storeList === 'function') return GAME.sel.storeList() || [];
    if (typeof GAME !== 'undefined' && GAME && GAME.state && GAME.state.stores) return GAME.state.stores.list || [];
  } catch (e) {}
  try { if (typeof BIZ !== 'undefined' && BIZ && Array.isArray(BIZ.storesX)) return BIZ.storesX; } catch (e) {}
  try { if (typeof window !== 'undefined' && window.MOCK && Array.isArray(window.MOCK.stores)) return window.MOCK.stores; } catch (e) {}
  return [];
}
function _cityToday() {
  try { if (typeof SIM !== 'undefined' && SIM && SIM.today) return SIM.today; } catch (e) {}
  return { rev: 0, profit: 0, orders: 0, customers: 0, deliv: 0 };
}
/* 某店今日实时客流/营收（SIM 流量在制品；未跑流量时用上次结算值兜底） */
function _cityStoreToday(s) {
  var cust = 0, rev = 0, ord = 0;
  try {
    if (typeof SIM !== 'undefined' && SIM && typeof SIM.flowState === 'function') {
      var f = SIM.flowState(s);
      if (f) { cust = f.todayArrived || 0; ord = f.todayPaid || 0; rev = f.todayRev || 0; }
    }
  } catch (e) {}
  if (!cust && !ord && !rev) { cust = s.todayCust || 0; ord = 0; rev = s.todayRev || 0; }
  return { cust: cust, ord: ord, rev: rev };
}

/* ---- 核心派生：市场规模 / 门店数 / 份额 ---- */
/* 年推算（真实增速）：人口 +0.8%/年、GDP +2.1%/年；人均 GDP 按 GDP/人口增速比推算 */
function cityProjectedPopulation(year) { return Math.round(CITY_REAL.population * Math.pow(1 + CITY_REAL.populationGrowth, year - CITY_REAL.year)); }
function cityProjectedGdp(year) { return CITY_REAL.gdp * Math.pow(1 + CITY_REAL.gdpGrowth, year - CITY_REAL.year); }
function cityProjectedGdpPerCapita(year) { return Math.round(CITY_REAL.gdpPerCapita * Math.pow((1 + CITY_REAL.gdpGrowth) / (1 + CITY_REAL.populationGrowth), year - CITY_REAL.year)); }
/* 年餐饮营业额基数（按 GDP 增速往后推算）与今日市场 */
function cityMarketAnnual(year) { return CITY_REAL.cateringTurnover * Math.pow(1 + CITY_REAL.gdpGrowth, year - CITY_REAL.year); }
function cityMarketDay(day) { return cityMarketAnnual(cityGameYear(day)) / 365 * cityDayFactor(day).all; }
function cityMarketDaySoFar(day, min) { return cityMarketDay(day) * cityCurveFraction(day, min); }
/* 竞品开闭店净变化：自锚点日起每天 -2..+2 家（确定性种子），累计钳制 ±600 家 */
function cityCompetitorNet(day) {
  var net = 0;
  for (var d = CITY_ANCHOR_DAY; d < day; d++) net += Math.floor(_cityHash(d) * 5) - 2;
  return _cityClamp(net, -600, 600);
}
/* 全市餐饮门店数 = 2024 基数（按人口增速推算）+ 我们新开的广州店 + 竞品净变化 */
function cityStoreBase(year) { return Math.round(CITY_REAL.cateringStores * Math.pow(1 + CITY_REAL.populationGrowth, year - CITY_REAL.year)); }
function cityStoreCount(day) {
  return Math.max(0, cityStoreBase(cityGameYear(day)) + Math.max(0, _cityGzStores() - 8) + cityCompetitorNet(day));
}
/* 我们今日营收（SIM 实时累计，8 家详细店）与占全市份额（按同一时段累计口径） */
function cityOurRevenue() { return _cityToday().rev || 0; }
function cityOurShare(day, min) {
  var soFar = cityMarketDaySoFar(day, min);
  if (!(soFar > 0)) return 0;
  return cityOurRevenue() / soFar;
}

/* ---- 9 项动态信息 ---- */

/* 1. 今日客流曲线：全市餐饮客流按小时（SIM 小时曲线 × 今日系数），标当前时刻 */
function cityFlowCurve(day, min) {
  var f = cityDayFactor(day).all;
  var total = CITY_REAL.cityFlowDay * f;
  var hours = [];
  try {
    if (typeof SIM !== 'undefined' && SIM && SIM._curveNorm) {
      for (var h = 0; h < 24; h++) hours.push(Math.round(total * SIM._curveNorm[h]));
    }
  } catch (e) {}
  if (!hours.length) for (var i = 0; i < 24; i++) hours.push(Math.round(total / 24));
  var frac = cityCurveFraction(day, min);
  return {
    hours: hours, total: Math.round(total), soFar: Math.round(total * frac),
    nowHour: Math.floor((min || 0) / 60) % 24, nowMin: Math.floor((min || 0) % 60), factor: f,
  };
}

/* 2. 天气影响：当前天气（cityreal 实况）+ 文案 + 今日天气系数（SIM） */
function cityWeather(day) {
  var name = '晴', temp = null;
  try {
    if (typeof CITYREAL !== 'undefined' && CITYREAL && typeof CITYREAL.state === 'function') {
      var st = CITYREAL.state();
      if (st && st.wx) name = st.wx;
      if (st && typeof st.temp === 'number') temp = st.temp;
    }
  } catch (e) {}
  var wf = 1;
  try { if (typeof SIM !== 'undefined' && SIM && typeof SIM.weatherFactor === 'function') wf = SIM.weatherFactor(day); } catch (e) {}
  return { name: name, fx: CITY_WX_FX[name] || '客流无明显变化', temp: temp, factor: wf };
}

/* 3. 各区商圈排行：今日客流/营收（商圈基数 × 今日系数）、我们门店数、竞争店数 */
function cityStoreDistrict(s) {
  if (!s) return null;
  /* city 字段在先：外地城市的门店（如杭州1店 zone='大学城'）绝不能因商圈
   * 关键词重名落进广州某区；无 city 字段的老数据才走后面的经纬度/关键词 */
  if (s.city && s.city !== '广州' && s.city !== '广州市') return null;
  var lat = +s.lat, lng = +s.lng;
  if (isFinite(lat) && isFinite(lng) && lat >= 22.7 && lat <= 23.6 && lng >= 112.8 && lng <= 113.9) {
    var best = null, bd = 1e9;
    var centers = CITY_DISTRICTS.concat([
      { id: 'other', center: [113.240, 23.120] }, { id: 'other', center: [113.450, 23.170] }, { id: 'other', center: [113.820, 23.280] },
    ]);
    for (var i = 0; i < centers.length; i++) {
      var d = Math.hypot(lng - centers[i].center[0], lat - centers[i].center[1]);
      if (d < bd) { bd = d; best = centers[i].id; }
    }
    return best;
  }
  var key = (s.zone || '') + ' ' + (s.name || '');
  for (var k in CITY_TRADE_DISTRICT) { if (key.indexOf(k) >= 0) return CITY_TRADE_DISTRICT[k]; }
  return null;
}
function cityDistrictStats(day) {
  var f = cityDayFactor(day).all;
  var stores = _cityStores();
  var rows = CITY_DISTRICTS.map(function (d) {
    var ourStores = 0, ourRev = 0, ourCust = 0;
    for (var i = 0; i < stores.length; i++) {
      if (cityStoreDistrict(stores[i]) !== d.id) continue;
      ourStores++;
      var t = _cityStoreToday(stores[i]);
      ourRev += t.rev; ourCust += t.cust;
    }
    var flowToday = Math.round(d.flow * f);
    return {
      id: d.id, name: d.name, trade: d.trade, flowToday: flowToday,
      revToday: Math.round(flowToday * d.spend), spend: d.spend, ourStores: ourStores,
      ourRev: Math.round(ourRev), ourCust: ourCust, comp: d.comp,
      share: flowToday * d.spend > 0 ? ourRev / (flowToday * d.spend) : 0,
    };
  });
  rows.sort(function (a, b) { return b.flowToday - a.flowToday; });
  return rows;
}

/* 4. 竞争动态：竞品榜（BIZ.rivals）+ 今日竞品事件（游戏事件流）+ 我们口碑 */
function cityRivals() {
  if (typeof rivalState === 'function') rivalState();
  var list = [];
  try { if (typeof BIZ !== 'undefined' && BIZ && Array.isArray(BIZ.rivals)) list = BIZ.rivals; } catch (e) {}
  var rivals = list.map(function (r) {
    var n = 0, m = String(r[1] || '').match(/(\d+)\s*家/);
    if (m) n = +m[1];
    return { name: r[0], stores: n, dynamic: r[2] || '', threat: r[3] || '' };
  });
  var events = [];
  try {
    if (typeof EVENTS !== 'undefined' && Array.isArray(EVENTS)) {
      events = EVENTS.filter(function (e) {
        if (e.ic === '🆚') return true;
        var tx = e.tx || '';
        return rivals.some(function (r) { return r.name && tx.indexOf(r.name) >= 0; });
      }).slice(0, 3).map(function (e) { return { ic: e.ic, tx: e.tx, sub: e.sub }; });
    }
  } catch (e) {}
  var stores = _cityStores(), ratings = [], revStars = [];
  for (var i = 0; i < stores.length; i++) if (typeof stores[i].rating === 'number') ratings.push(stores[i].rating);
  try { if (typeof BIZ !== 'undefined' && BIZ && Array.isArray(BIZ.reviews)) revStars = BIZ.reviews.map(function (r) { return r[1]; }); } catch (e) {}
  var mean = function (a) { return a.length ? a.reduce(function (x, y) { return x + y; }, 0) / a.length : 0; };
  return {
    rivals: rivals, events: events,
    ourRating: ratings.length ? +mean(ratings).toFixed(1) : 0,
    ourReviewAvg: revStars.length ? +mean(revStars).toFixed(1) : 0,
    ourPositiveRate: revStars.length ? revStars.filter(function (s) { return s >= 4; }).length / revStars.length : 0,
    reviewCount: revStars.length,
    /* 全市平均口碑分：游戏里没有该数据源，不编造，调用方不展示对比 */
    cityAvgRating: null,
  };
}

/* 5. 品类热度：各品类今日单量/营收/客单价（SIM 各店实时流量按 kind 汇总） */
function cityCategoryHeat() {
  var stores = _cityStores();
  var byKind = {};
  for (var i = 0; i < stores.length; i++) {
    var s = stores[i], k = s.kind || '其他';
    if (!byKind[k]) byKind[k] = { kind: k, orders: 0, rev: 0, stores: 0 };
    byKind[k].stores++;
    var t = _cityStoreToday(s);
    byKind[k].orders += t.ord; byKind[k].rev += t.rev;
  }
  var rows = Object.keys(byKind).map(function (k) {
    var r = byKind[k];
    return { kind: k, orders: r.orders, rev: Math.round(r.rev), stores: r.stores, ticket: r.orders > 0 ? +(r.rev / r.orders).toFixed(1) : 0 };
  });
  rows.sort(function (a, b) { return b.orders - a.orders || b.rev - a.rev; });
  return rows;
}

/* 6. 食材价格指数：与供应链「价格行情」图同款（今日价 + 较昨日） */
function _cityPriceAt(s, idx) { return +(s.base + s.drift * idx / 29 + Math.sin(idx * .7 + s.seed) * s.amp).toFixed(2); }
function cityPrices(day) {
  var idx = ((day - 1) % 30 + 30) % 30, prev = (idx + 29) % 30;
  return CITY_PRICE_SERIES.map(function (s) {
    var p = _cityPriceAt(s, idx), q = _cityPriceAt(s, prev);
    return { name: s.name, price: p, change: +(p - q).toFixed(2), changePct: q ? +((p - q) / q * 100).toFixed(1) : 0 };
  });
}

/* 7. 城市事件：今日节假日（SIM 节假日系数，含名称与加成）+ 今日游戏事件 */
function cityHolidayToday(day) {
  var dt = null;
  try { if (typeof SIM !== 'undefined' && SIM && typeof SIM.dateOf === 'function') dt = SIM.dateOf(day); } catch (e) {}
  if (!dt) { try { if (typeof gameDate === 'function') dt = gameDate(day); } catch (e) {} }
  if (!dt) return null;
  var m = dt.getMonth() + 1, d = dt.getDate();
  if (m === 10 && d <= 7) return { name: '国庆', boost: 1.3 };
  if ((m === 1 && d >= 28) || (m === 2 && d <= 4)) return { name: '春节', boost: 1.15 };
  if (m === 5 && d <= 5) return { name: '五一', boost: 1.2 };
  return null;
}
function cityEventsToday(day) {
  var holiday = cityHolidayToday(day);
  try {
    if (typeof CITYREAL !== 'undefined' && CITYREAL && typeof CITYREAL.state === 'function') {
      var st = CITYREAL.state();
      if (st && st.holiday && holiday) holiday = { name: st.holiday, boost: holiday.boost };
      else if (st && st.holiday) holiday = { name: st.holiday, boost: 1 };
    }
  } catch (e) {}
  var events = [];
  try {
    if (typeof EVENTS !== 'undefined' && Array.isArray(EVENTS)) {
      events = EVENTS.slice(0, 4).map(function (e) { return { ic: e.ic, tx: e.tx, sub: e.sub }; });
    }
  } catch (e) {}
  return { holiday: holiday, events: events };
}

/* 8. 份额走势：每日结算历史（sidecar 存档，30 天滚动；从安装日起积累） */
function _cityHistStore() {
  try { if (typeof localStorage !== 'undefined' && localStorage && typeof localStorage.getItem === 'function') return localStorage; } catch (e) {}
  return null;
}
function cityHistLoad() {
  var st = _cityHistStore();
  if (st) {
    try { var raw = st.getItem(CITY_HIST_KEY); if (raw) { var h = JSON.parse(raw); if (Array.isArray(h)) return h; } } catch (e) {}
    return [];
  }
  return _cityHistMem || [];
}
function cityHistSave(hist) {
  var st = _cityHistStore();
  if (st) { try { st.setItem(CITY_HIST_KEY, JSON.stringify(hist)); } catch (e) {} return; }
  _cityHistMem = hist;
}
function cityHistRecord() {
  var last = null;
  try { if (typeof SIM !== 'undefined' && SIM && SIM.lastSettle) last = SIM.lastSettle; } catch (e) {}
  if (!last || typeof last.day !== 'number') return cityHistLoad();
  var hist = cityHistLoad();
  var lastDay = hist.length ? hist[hist.length - 1].day : -1;
  if (last.day <= lastDay) return hist;
  var day = last.day;
  hist.push({ day: day, ourRev: Math.round(last.rev || 0), city: Math.round(cityMarketDay(day)) });
  while (hist.length > 30) hist.shift();
  cityHistSave(hist);
  return hist;
}
function cityShareTrend(days) {
  var hist = cityHistLoad();
  var n = days || 7;
  var rows = hist.slice(-n).map(function (r) {
    return { day: r.day, date: (typeof fmtDateShort === 'function') ? fmtDateShort(r.day) : ('第' + r.day + '天'), share: r.city > 0 ? r.ourRev / r.city : 0, ourRev: r.ourRev, city: r.city };
  });
  var avg = rows.length ? rows.reduce(function (a, r) { return a + r.share; }, 0) / rows.length : 0;
  return { rows: rows, avg: avg, recorded: hist.length };
}

/* 9. 外卖 vs 堂食：今日外卖单量（SIM 配送计数）与占比 */
function cityDelivery() {
  var t = _cityToday();
  var total = t.orders || 0, deliv = t.deliv || 0;
  if (deliv > total) deliv = total;
  return { deliv: deliv, dineIn: total - deliv, total: total, delivShare: total > 0 ? deliv / total : 0 };
}

/* ---- 面板聚合值（渲染函数只读这里） ---- */
function cityPanelValues(day, min) {
  var f = cityDayFactor(day);
  var curve = cityFlowCurve(day, min);
  var districts = cityDistrictStats(day);
  var rv = cityRivals();
  var wx = cityWeather(day);
  return {
    day: day, min: min, year: cityGameYear(day),
    pop: CITY_REAL.population, popDelta: CITY_REAL.populationDelta,
    gdp: CITY_REAL.gdp, gdpPc: CITY_REAL.gdpPerCapita, gdpPerCapita: CITY_REAL.gdpPerCapita, retail: CITY_REAL.retailSales,
    mktDay: cityMarketDay(day), mktDaySoFar: cityMarketDaySoFar(day, min), mktDayDelta: f.all - 1,
    mktAnnual: cityMarketAnnual(cityGameYear(day)),
    stores: cityStoreCount(day), compNet: cityCompetitorNet(day),
    entities: CITY_REAL.cateringEntities,
    storeSource: CITY_REAL.storeSource, entitiesSource: CITY_REAL.entitiesSource,
    perCapita: CITY_REAL.cateringPerCapita,
    gzStores: _cityGzStores(), ourStores: _cityGzStores(), ourRev: cityOurRevenue(),
    share: cityOurShare(day, min), ourShare: cityOurShare(day, min), factors: f,
    curve: curve, districts: districts, rivals: rv, weather: wx,
    delivery: cityDelivery(), prices: cityPrices(day), events: cityEventsToday(day),
    categories: cityCategoryHeat(), shareTrend: cityShareTrend(7),
  };
}

/* ---- 画布绘制（调用方传 ctx；纯函数，可用假 ctx 测试） ---- */
function cityDrawHeat(ctx, W, H, day) {
  if (!ctx) return;
  var f = cityDayFactor(day).all;
  ctx.fillStyle = '#0A1A2C'; ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = 'rgba(83,183,245,.25)'; ctx.lineWidth = 5; ctx.beginPath();
  ctx.moveTo(0, H * .62); ctx.bezierCurveTo(W * .3, H * .45, W * .55, H * .75, W, H * .5); ctx.stroke();
  var dists = cityDistrictStats(day);
  var byTrade = {};
  dists.forEach(function (d) { byTrade[d.trade] = d; });
  var tradeBase = function (trade) {
    if (byTrade[trade]) return byTrade[trade].flowToday;
    if (CITY_TRADE_EXTRA[trade]) return Math.round(CITY_TRADE_EXTRA[trade].flow * f);
    return 0;
  };
  var blobs = CITY_HEAT_BLOBS.map(function (b) {
    var base = tradeBase(b.trade) * b.share;
    var d = byTrade[b.trade];
    var boost = 1 + (d ? Math.min(.3, d.ourStores * .1 + d.ourCust / 2000) : 0);
    return { x: b.x, y: b.y, flow: base * boost };
  });
  var max = 0; blobs.forEach(function (b) { if (b.flow > max) max = b.flow; });
  if (!(max > 0)) max = 1;
  blobs.forEach(function (b) {
    var it = b.flow / max;
    var col = it >= .66 ? '#FF5A4D' : it >= .33 ? '#FFB03A' : '#53B7F5';
    var r = 26 + 64 * it;
    var g = ctx.createRadialGradient(b.x * W, b.y * H, 2, b.x * W, b.y * H, r);
    g.addColorStop(0, col); g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.globalAlpha = .75; ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(b.x * W, b.y * H, r, 0, 6.29); ctx.fill();
  });
  ctx.globalAlpha = 1;
}
function cityDrawCurve(ctx, W, H, day, min) {
  if (!ctx) return;
  var c = cityFlowCurve(day, min);
  ctx.fillStyle = '#0A1A2C'; ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = 'rgba(83,183,245,.18)'; ctx.lineWidth = 1;
  for (var gy = 1; gy <= 3; gy++) { ctx.beginPath(); ctx.moveTo(0, H * gy / 4); ctx.lineTo(W, H * gy / 4); ctx.stroke(); }
  var max = 0; c.hours.forEach(function (v) { if (v > max) max = v; });
  if (!(max > 0)) max = 1;
  var px = function (h) { return h / 23 * (W - 8) + 4; };
  var py = function (v) { return H - 8 - v / max * (H - 18); };
  ctx.strokeStyle = '#F5A83D'; ctx.lineWidth = 2; ctx.beginPath();
  for (var h = 0; h < 24; h++) { if (h === 0) ctx.moveTo(px(h), py(c.hours[h])); else ctx.lineTo(px(h), py(c.hours[h])); }
  ctx.stroke();
  /* 当前时刻：金色竖线 + 圆点 */
  var nx = px(c.nowHour + c.nowMin / 60);
  ctx.strokeStyle = 'rgba(245,200,107,.85)'; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(nx, 4); ctx.lineTo(nx, H - 4); ctx.stroke();
  ctx.fillStyle = '#F5C86B'; ctx.beginPath();
  ctx.arc(nx, py(c.hours[c.nowHour] || 0), 3.5, 0, 6.29); ctx.fill();
}

var CITYSTATS = {
  REAL: CITY_REAL, DISTRICTS: CITY_DISTRICTS, HIST_KEY: CITY_HIST_KEY,
  gameYear: cityGameYear, dayFactor: cityDayFactor, curveFraction: cityCurveFraction,
  marketAnnual: cityMarketAnnual, marketDay: cityMarketDay, marketDaySoFar: cityMarketDaySoFar,
  competitorNet: cityCompetitorNet, storeBase: cityStoreBase, storeCount: cityStoreCount,
  ourRevenue: cityOurRevenue, ourShare: cityOurShare,
  projectedPopulation: cityProjectedPopulation, projectedGdp: cityProjectedGdp, projectedGdpPerCapita: cityProjectedGdpPerCapita,
  flowCurve: cityFlowCurve, weather: cityWeather, districtStats: cityDistrictStats,
  storeDistrict: cityStoreDistrict, rivals: cityRivals, categoryHeat: cityCategoryHeat,
  prices: cityPrices, eventsToday: cityEventsToday, holidayToday: cityHolidayToday,
  histLoad: cityHistLoad, histRecord: cityHistRecord, shareTrend: cityShareTrend,
  delivery: cityDelivery, panelValues: cityPanelValues,
  drawHeat: cityDrawHeat, drawCurve: cityDrawCurve,
};
