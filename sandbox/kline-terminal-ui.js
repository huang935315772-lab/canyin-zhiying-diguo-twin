/* ================= 上市公司行情终端（sandbox/kline-terminal-ui.js，v3.27 C组） =================
 * 按专业行情终端的样子重画上市公司屏：深色底、顶部指数条、左导航、
 * 周期切换（分时/5日/日K/周K/月K）、MA5/10/20/60、红涨绿跌蜡烛、
 * 成交量柱+量均线、右侧五档盘口、最新价与今开昨收最高最低量额换手市盈率、
 * 底部市场概况/公司概况/资讯三栏。
 * 数值全部读游戏真实行情账，不照抄任何参考图上的数字：
 *   capListedStatus / capListedQuote / capListedBars / capListedDisclosures
 *   （capital/listed.js）。指数条读 quote.indices（上证/深证/创业板/沪深300，
 *   来自现有标的池真实行情；游戏里没有单独的餐饮板块指数，不编一个）。
 * 周K/月K 由真实日行情逐根聚合；分时/5日读现有分时点（终点合收盘、
 * 量能合计合日成交量）。五档盘口没有真实挂单账，按最新价与今日成交量
 * 推算并在界面上明说。缺数一律写「暂缺」，不填假数。
 * 未上市只显示筹备状态，不画假 K 线、不假装有行情。
 * 只读不写：不落存档、不动任何账。界面文案只写游戏世界里的事。
 * 集成组接线：上市公司页签选中时调 capRenderKlineTerminal(body) 即可
 * 整屏替换现有 K 线区（body 为页签内容区）；周期切换与悬停读数本文件自理。
 * 就绪旗：函数声明会提升、var 初始化不会——守卫只认 KLINE_TERMINAL_READY。
 */
var KLINE_TERMINAL_READY = false;

/* 周期（界面状态，不落存档） */
var _kltPeriod = 'day';
var KLINE_PERIODS = [
  ['fenshi', '分时'], ['5day', '5日'], ['day', '日K'], ['week', '周K'], ['month', '月K']
];
var _KLT_RED = '#f0433a', _KLT_GREEN = '#2ebd85', _KLT_MUT = '#8fa3bf',
  _KLT_INK = '#e8eef7', _KLT_GRID = 'rgba(143,163,191,.14)',
  _KLT_MA_COLORS = { 5: '#e8eef7', 10: '#f5c542', 20: '#e05fd0', 60: '#2ebd85' };

/* ================= 小工具 ================= */
function _kltNum(v) {
  if (v == null || v === '') return null; /* 缺数是暂缺，不能读成 0 */
  var n = +v; return isFinite(n) ? n : null;
}
function _kltEsc(s) {
  return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;')
    .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
function _kltPriceC(c) { var n = _kltNum(c); return n == null ? '暂缺' : (n / 100).toFixed(2); }
function _kltSignedPriceC(c) {
  var n = _kltNum(c); if (n == null) return '暂缺';
  return (n >= 0 ? '+' : '−') + (Math.abs(n) / 100).toFixed(2);
}
function _kltPct(v, signed) {
  var n = _kltNum(v); if (n == null) return '暂缺';
  return (signed && n > 0 ? '+' : (n < 0 ? '−' : '')) + Math.abs(n).toFixed(2) + '%';
}
function _kltRatio(v) { var n = _kltNum(v); return n == null ? '暂缺' : n.toFixed(2); }
function _kltChgColor(v) {
  var n = _kltNum(v);
  return n == null || n === 0 ? _KLT_MUT : (n > 0 ? _KLT_RED : _KLT_GREEN);
}
function _kltMoneyC(c) { /* 分 → 亿/万 */
  var n = _kltNum(c); if (n == null) return '暂缺';
  var y = n / 100, a = Math.abs(y);
  if (a >= 100000000) return (y < 0 ? '−' : '') + (a / 100000000).toFixed(2) + '亿';
  if (a >= 10000) return (y < 0 ? '−' : '') + (a / 10000).toFixed(2) + '万';
  return y.toFixed(2);
}
function _kltShares(v) {
  var n = _kltNum(v); if (n == null) return '暂缺';
  var a = Math.abs(n);
  if (a >= 100000000) return (n / 100000000).toFixed(2) + '亿股';
  if (a >= 10000) return (n / 10000).toFixed(2) + '万股';
  return Math.round(n).toLocaleString('zh-CN') + '股';
}
function _kltVol(v) { /* 股 → 手（一手 100 股） */
  var n = _kltNum(v); if (n == null) return '暂缺';
  var hands = n / 100;
  return hands >= 10000 ? (hands / 10000).toFixed(2) + '万手'
    : Math.round(hands).toLocaleString('zh-CN') + '手';
}
/* 游戏日 → 日期：第 1 天 = 2026-05-04（store.js 唯一锚点）；
   有 capDate 时优先用它，保证与全游戏同一口径。 */
function _kltDateOf(day) {
  var d = _kltNum(day); if (d == null) return null;
  if (typeof capDate === 'function') { try { return capDate(d); } catch (e) {} }
  return new Date(2026, 4, 4 + (Math.floor(d) - 1));
}
function _kltDateLabel(day) {
  var dt = _kltDateOf(day); if (!dt) return '暂缺';
  var m = dt.getMonth() + 1, dd = dt.getDate();
  return dt.getFullYear() + '-' + (m < 10 ? '0' : '') + m + '-' + (dd < 10 ? '0' : '') + dd;
}

/* ================= 纯函数：均线 / 聚合 / 盘口 ================= */
/* 移动平均：与输入等长，不足周期为 null（不拿半截平均冒充） */
function klineMA(values, period) {
  var p = Math.max(1, Math.floor(_kltNum(period) || 5));
  var out = [], sum = 0, bad = 0, vals = Array.isArray(values) ? values : [];
  var clean = function (v) {
    var n = _kltNum(v);
    return (n == null || Math.abs(n) > 1e15) ? null : n;
  };
  vals.forEach(function (v, i) {
    var n = clean(v);
    if (n == null) bad++; else sum += n;
    if (i >= p) {
      var old = clean(vals[i - p]);
      if (old == null) bad--; else sum -= old;
    }
    /* 窗口里有缺数就明说暂缺，不拿零冒充把均线拉歪 */
    out.push(i >= p - 1 && bad === 0 ? Math.round(sum / p * 100) / 100 : null);
  });
  return out;
}
/* 日行情 → 周K/月K 真聚合：开取首根开、高低取极值、收取末根收、
   量与成交额逐根相加。dateOf 可注入（测试用），缺省走游戏日历。 */
function klineAggregateBars(dayBars, period, dateOf) {
  /* 坏行情先清洗：收盘须为正数、同日只留最后一根、开高低缺了
   * 用收盘补且高低不倒挂、量额不为负。极端数收回界内。 */
  var byDay = {};
  (Array.isArray(dayBars) ? dayBars : []).forEach(function (b) {
    if (!b) return;
    var d = _kltNum(b.d), c = _kltNum(b.c);
    if (d == null || c == null || c <= 0 || c > 1e12) return;
    var o = _kltNum(b.o), h = _kltNum(b.h), l = _kltNum(b.l);
    o = (o != null && o > 0 && o <= 1e12) ? o : c;
    h = Math.max(o, c, (h != null && h > 0 && h <= 1e12) ? h : 0);
    l = Math.min(o, c, (l != null && l > 0 && l <= 1e12) ? l : Math.min(o, c));
    var v = _kltNum(b.v), amt = _kltNum(b.amtC);
    byDay[Math.floor(d)] = { d: Math.floor(d), o: o, h: h, l: l, c: c,
      v: Math.min(1e12, Math.max(0, v || 0)),
      amtC: Math.min(1e15, Math.max(0, amt || 0)),
      prevCloseC: b.prevCloseC };
  });
  var bars = Object.keys(byDay).map(function (k) { return byDay[k]; })
    .sort(function (a, b) { return a.d - b.d; });
  if (period !== 'week' && period !== 'month') return bars;
  var toDate = typeof dateOf === 'function' ? dateOf : _kltDateOf;
  var out = [], cur = null, curKey = null;
  bars.forEach(function (b) {
    var dt = toDate(b.d);
    var key;
    if (!dt) key = 'd' + b.d;
    else if (period === 'month') key = dt.getFullYear() + '-' + dt.getMonth();
    else { /* 周一为一周之首 */
      var monday = new Date(dt.getFullYear(), dt.getMonth(),
        dt.getDate() - ((dt.getDay() + 6) % 7));
      key = monday.getFullYear() + '-' + monday.getMonth() + '-' + monday.getDate();
    }
    if (key !== curKey) {
      cur = { d: b.d, firstDay: b.d, o: b.o, h: b.h, l: b.l, c: b.c,
        v: b.v || 0, amtC: b.amtC || 0, prevCloseC: b.prevCloseC, days: 1 };
      out.push(cur); curKey = key;
    } else {
      cur.d = b.d; cur.h = Math.max(cur.h, b.h); cur.l = Math.min(cur.l, b.l);
      cur.c = b.c; cur.v += b.v || 0; cur.amtC += b.amtC || 0; cur.days += 1;
    }
  });
  return out;
}
/* 五档盘口推算：游戏里没有真实挂单账。
   价：买一贴最新价、卖一高一档（最小价位 0.01 元），逐档外扩，
   不越涨跌停价；封板时被封一侧无挂单。
   量：按今日成交量分摊，越靠中间档位量越大，同一天同一价结果不变；
   停牌或今日无成交时不推算，明说暂缺。 */
function klineOrderBook(q) {
  q = q || {};
  var priceC = _kltNum(q.priceC), volume = _kltNum(q.volume) || 0;
  var empty = { asks: [], bids: [], note: '' };
  if (priceC == null || priceC <= 0) { empty.note = '最新价暂缺，盘口暂缺'; return empty; }
  if (q.halted) { empty.note = '停牌中，没有挂单'; return empty; }
  if (volume <= 0) { empty.note = '今日还没有成交，盘口暂缺'; return empty; }
  var tick = 1; /* 0.01 元 = 1 分 */
  var limitUp = _kltNum(q.limitUpC), limitDown = _kltNum(q.limitDownC);
  /* 最新价已在涨跌停区间之外（或涨跌停本身倒挂）是行情对不上：
   * 盘口明说暂缺，不摆穿过涨跌停价的挂单。 */
  if ((limitUp != null && limitUp <= 0) || (limitDown != null && limitDown <= 0)
      || (limitUp != null && limitDown != null && limitUp < limitDown)
      || (limitUp != null && priceC > limitUp)
      || (limitDown != null && priceC < limitDown)) {
    empty.note = '最新价与涨跌停对不上，盘口暂缺';
    return empty;
  }
  volume = Math.min(volume, 1e12);
  var seed = Math.abs(Math.floor((_kltNum(q.day) || 0) * 2654435761 + priceC * 97)) % 100000;
  function lots(side, level) { /* 手 */
    var h = Math.sin(seed + level * 131 + (side === 'ask' ? 17 : 41)) * 10000;
    var frac = 0.5 + (h - Math.floor(h)); /* 0.5–1.5 确定性起伏 */
    var share = [0.012, 0.010, 0.008, 0.0065, 0.005][level] * frac;
    return Math.max(1, Math.round(volume * share / 100));
  }
  var asks = [], bids = [], i, px;
  for (i = 0; i < 5; i++) {
    px = priceC + tick * (i + 1);
    if (limitUp != null && px > limitUp) break;
    asks.push({ level: i + 1, priceC: px, lots: lots('ask', i) });
  }
  for (i = 0; i < 5; i++) {
    px = priceC - tick * i;
    if (limitDown != null && px < limitDown) break;
    if (px <= 0) break;
    bids.push({ level: i + 1, priceC: px, lots: lots('bid', i) });
  }
  var note = '挂单按最新价与今日成交量推算';
  if (!asks.length && limitUp != null && priceC >= limitUp) note = '涨停封板，卖盘没有挂单；买盘按今日成交量推算';
  if (!bids.length && limitDown != null && priceC <= limitDown) note = '跌停封板，买盘没有挂单；卖盘按今日成交量推算';
  return { asks: asks, bids: bids, note: note };
}

/* ================= 读真账，组装一屏 ================= */
function _kltCall(fn, arg) {
  if (typeof fn !== 'function') return null;
  try { return arg === undefined ? fn() : fn(arg); } catch (e) { return null; }
}
/* input 可注入（测试/集成组预读）：{status, quote, dayBars, fenshi, fiveDay,
   disclosures, period}；不给则现读 capListed* 真账。 */
function klineTerminalModel(input) {
  input = input || {};
  var period = input.period || _kltPeriod || 'day';
  if (!KLINE_PERIODS.some(function (p) { return p[0] === period; })) period = 'day';
  var status = input.status !== undefined ? input.status
    : _kltCall(typeof capListedStatus === 'function' ? capListedStatus : null);
  if (!status || !status.listed) {
    return { listed: false, period: period,
      stage: (status && status.stage) || '',
      gaps: (status && Array.isArray(status.gaps)) ? status.gaps : [],
      note: (status && status.note) || '上市筹备还没走完，公司股份眼下不在市场上交易。' };
  }
  var quote = input.quote !== undefined ? input.quote
    : _kltCall(typeof capListedQuote === 'function' ? capListedQuote : null);
  var dayBars = input.dayBars !== undefined ? input.dayBars
    : _kltCall(typeof capListedBars === 'function' ? capListedBars : null, 'day');
  dayBars = Array.isArray(dayBars) ? dayBars : [];
  var disclosures = input.disclosures !== undefined ? input.disclosures
    : _kltCall(typeof capListedDisclosures === 'function' ? capListedDisclosures : null, 8);
  disclosures = Array.isArray(disclosures) ? disclosures : [];

  var series = [], seriesKind = 'candle', seriesNote = '';
  if (period === 'fenshi' || period === '5day') {
    seriesKind = 'line';
    var pts = period === 'fenshi'
      ? (input.fenshi !== undefined ? input.fenshi
        : _kltCall(typeof capListedBars === 'function' ? capListedBars : null, 'fenshi'))
      : (input.fiveDay !== undefined ? input.fiveDay
        : _kltCall(typeof capListedBars === 'function' ? capListedBars : null, '5day'));
    series = Array.isArray(pts) ? pts : [];
    if (!series.length) seriesNote = '分时行情暂缺，切换到日K看走势。';
  } else if (period === 'week' || period === 'month') {
    series = klineAggregateBars(dayBars, period, input.dateOf);
    if (!series.length) seriesNote = '日行情暂缺，周K与月K也画不出来。';
  } else {
    series = dayBars.slice();
    if (!series.length) seriesNote = '日行情暂缺。';
  }
  var closes = seriesKind === 'candle'
    ? series.map(function (b) { return b.c; }) : [];
  var vols = series.map(function (b) { return b.v || 0; });
  var indices = quote && Array.isArray(quote.indices) ? quote.indices : [];
  /* 近 20 个交易日涨跌天数（市场概况栏，读真实日行情） */
  var recent = dayBars.slice(-20), upDays = 0, downDays = 0, flatDays = 0;
  recent.forEach(function (b) {
    var base = _kltNum(b.prevCloseC) != null ? b.prevCloseC : b.o;
    if (b.c > base) upDays++; else if (b.c < base) downDays++; else flatDays++;
  });
  return {
    listed: true, period: period, status: status, quote: quote || null,
    dayBars: dayBars, series: series, seriesKind: seriesKind, seriesNote: seriesNote,
    ma: { 5: klineMA(closes, 5), 10: klineMA(closes, 10),
      20: klineMA(closes, 20), 60: klineMA(closes, 60) },
    volMa: { 5: klineMA(vols, 5), 10: klineMA(vols, 10) },
    indices: indices,
    indicesNote: indices.length ? '' : '指数行情暂缺',
    book: quote ? klineOrderBook({
      priceC: quote.priceC, volume: quote.volume != null ? quote.volume : quote.volShares,
      day: quote.day, halted: quote.halted,
      limitUpC: quote.limitUpC, limitDownC: quote.limitDownC }) : { asks: [], bids: [], note: '行情暂缺，盘口暂缺' },
    disclosures: disclosures,
    breadth: { days: recent.length, up: upDays, down: downDays, flat: flatDays },
    missing: quote && Array.isArray(quote.missing) ? quote.missing : []
  };
}

/* ================= 界面拼装（深色终端） ================= */
var _KLT_PANEL = 'background:#0b1626;border:1px solid rgba(143,163,191,.16);border-radius:10px';
function _kltIndexStripHtml(m) {
  var q = m.quote;
  var cells = m.indices.slice(0, 4).map(function (x) {
    var c = _kltChgColor(x && x.chgPct);
    var val = _kltNum(x && x.val);
    return '<div style="min-width:150px;flex:1"><div style="font-size:12px;color:' + _KLT_MUT + '">' +
      _kltEsc((x && x.name) || '指数') + '</div>' +
      '<div style="font-size:20px;font-weight:900;color:' + c +
      ';font-variant-numeric:tabular-nums">' +
      (val == null ? '暂缺' : val.toLocaleString('zh-CN',
        { minimumFractionDigits: 2, maximumFractionDigits: 2 })) +
      ' <span style="font-size:12.5px">' + _kltPct(x && x.chgPct, true) + '</span></div></div>';
  }).join('');
  if (!cells) cells = '<div style="font-size:12.5px;color:' + _KLT_MUT + '">指数行情暂缺</div>';
  var right = q
    ? '<div style="font-size:12px;color:' + _KLT_MUT + ';line-height:1.8;text-align:right">' +
      '行无疆成交额 <b style="color:' + _KLT_INK + '">' + _kltMoneyC(q.amountC != null ? q.amountC : q.amtC) + '</b><br>' +
      '换手率 <b style="color:' + _KLT_INK + '">' + _kltPct(q.turnoverPct) + '</b> · ' +
      _kltEsc(q.tradingState || '') + '</div>'
    : '';
  return '<div style="' + _KLT_PANEL + ';display:flex;gap:18px;flex-wrap:wrap;align-items:center;padding:10px 14px">' +
    cells + '<span style="flex:1"></span>' + right + '</div>';
}
function _kltNavHtml() {
  var items = ['自选', '行情', '交易', '资金', '资讯', '研究', '设置'];
  return '<div style="' + _KLT_PANEL + ';flex:0 0 64px;padding:8px 0;text-align:center">' +
    items.map(function (t) {
      var on = t === '行情';
      return '<div style="padding:9px 0;font-size:12.5px;' +
        (on ? 'color:#fff;background:linear-gradient(180deg,#1d4e89,#123a6b);font-weight:800'
          : 'color:' + _KLT_MUT) + '">' + t + '</div>';
    }).join('') + '</div>';
}
function _kltPeriodBarHtml(m) {
  var q = m.quote, st = m.status || {};
  var btns = KLINE_PERIODS.map(function (p) {
    var on = p[0] === m.period;
    return '<button type="button" data-kltperiod="' + p[0] + '" aria-pressed="' + on +
      '" style="min-height:34px;padding:4px 14px;border-radius:6px;cursor:pointer;font-size:13px;' +
      (on ? 'background:#1d4e89;color:#fff;border:1px solid #2f6db3;font-weight:800'
        : 'background:transparent;color:' + _KLT_MUT + ';border:1px solid transparent') +
      '">' + p[1] + '</button>';
  }).join('');
  var lastMa = function (p) {
    var arr = m.ma[p], v = arr && arr.length ? arr[arr.length - 1] : null;
    return '<span style="color:' + _KLT_MA_COLORS[p] + '">MA' + p + ': ' +
      (v == null ? '暂缺' : (v / 100).toFixed(2)) + '</span>';
  };
  var head = q
    ? '<div style="font-size:13px;margin-top:8px;display:flex;gap:14px;flex-wrap:wrap;' +
      'font-variant-numeric:tabular-nums"><b>' + _kltEsc(st.name || '行无疆') + ' ' +
      _kltEsc(st.code || (q && q.code) || '') + '</b>' +
      '<span>最新 <b style="color:' + _kltChgColor(q.changePct != null ? q.changePct : q.chgPct) + '">' +
      _kltPriceC(q.priceC) + '</b></span>' +
      '<span style="color:' + _kltChgColor(q.changePct != null ? q.changePct : q.chgPct) + '">' +
      _kltSignedPriceC(q.changeC != null ? q.changeC : q.chgC) + ' ' +
      _kltPct(q.changePct != null ? q.changePct : q.chgPct, true) + '</span>' +
      '<span style="color:' + _KLT_MUT + '">均价 ' + _kltPriceC(q.avgC) + '</span>' +
      '<span style="color:' + _KLT_MUT + '">成交量 ' +
      _kltVol(q.volume != null ? q.volume : q.volShares) + '</span></div>' +
      (m.seriesKind === 'candle'
        ? '<div style="font-size:12px;margin-top:4px;display:flex;gap:14px;flex-wrap:wrap;' +
          'font-variant-numeric:tabular-nums">' + [5, 10, 20, 60].map(lastMa).join('') + '</div>'
        : '<div style="font-size:12px;margin-top:4px;color:' + _KLT_MUT +
          '">白线为最新价，黄线为当日均价</div>')
    : '<div style="font-size:13px;margin-top:8px;color:' + _KLT_MUT + '">今天的行情还没送到，稍后再打开这一页看看。</div>';
  return '<div style="display:flex;gap:2px;flex-wrap:wrap;align-items:center">' + btns +
    '<span style="flex:1"></span><span style="font-size:12px;color:' + _KLT_MUT + '">前复权</span></div>' + head;
}
function _kltQuoteBookHtml(m) {
  var q = m.quote, st = m.status || {};
  var h = '<div style="' + _KLT_PANEL + ';flex:0 0 252px;min-width:232px;padding:12px 14px">';
  h += '<div style="font-size:15px;font-weight:800">' + _kltEsc(st.name || '行无疆') +
    ' <span style="color:' + _KLT_MUT + ';font-size:12.5px">' +
    _kltEsc(st.code || (q && q.code) || '') + '</span></div>';
  if (!q) return h + '<div style="font-size:12.5px;color:' + _KLT_MUT +
    ';margin-top:8px;line-height:1.8">行情暂缺，最新价与盘口都还没有。</div></div>';
  var chgPct = q.changePct != null ? q.changePct : q.chgPct;
  var col = _kltChgColor(chgPct);
  h += '<div style="font-size:34px;font-weight:900;line-height:1.15;color:' + col +
    ';font-variant-numeric:tabular-nums">' + _kltPriceC(q.priceC) +
    ' <span style="font-size:14px">' + (chgPct > 0 ? '▲' : chgPct < 0 ? '▼' : '') + ' ' +
    _kltSignedPriceC(q.changeC != null ? q.changeC : q.chgC) + ' ' + _kltPct(chgPct, true) +
    '</span></div>';
  if (q.halted) h += '<div style="font-size:12.5px;color:' + _KLT_RED + ';font-weight:800">停牌中' +
    (q.haltReason ? '：' + _kltEsc(q.haltReason) : '') + '</div>';
  var kv = function (a, va, b, vb) {
    return '<div style="display:flex;gap:8px;font-size:12.5px;line-height:2;' +
      'font-variant-numeric:tabular-nums"><span style="color:' + _KLT_MUT + ';flex:0 0 44px">' + a +
      '</span><b style="flex:1;text-align:right">' + va + '</b>' +
      '<span style="color:' + _KLT_MUT + ';flex:0 0 44px">' + b +
      '</span><b style="flex:1;text-align:right">' + vb + '</b></div>';
  };
  h += kv('今开', _kltPriceC(q.openC), '最高', _kltPriceC(q.highC)) +
    kv('昨收', _kltPriceC(q.prevCloseC), '最低', _kltPriceC(q.lowC)) +
    kv('成交量', _kltVol(q.volume != null ? q.volume : q.volShares),
      '成交额', _kltMoneyC(q.amountC != null ? q.amountC : q.amtC)) +
    kv('换手率', _kltPct(q.turnoverPct), '市盈率',
      _kltNum(q.peTTM != null ? q.peTTM : q.pe) == null ? '暂缺' : _kltRatio(q.peTTM != null ? q.peTTM : q.pe));
  /* 五档盘口：卖五→卖一、买一→买五 */
  var book = m.book || { asks: [], bids: [], note: '' };
  var cn = ['一', '二', '三', '四', '五'];
  var row = function (label, r, color) {
    return '<div style="display:flex;font-size:12.5px;line-height:1.9;' +
      'font-variant-numeric:tabular-nums"><span style="color:' + _KLT_MUT + ';flex:0 0 44px">' +
      label + '</span><b style="flex:1;text-align:right;color:' + color + '">' +
      _kltPriceC(r.priceC) + '</b><span style="flex:0 0 64px;text-align:right">' +
      r.lots.toLocaleString('zh-CN') + '</span></div>';
  };
  h += '<div style="border-top:1px solid rgba(143,163,191,.18);margin-top:8px;padding-top:6px">';
  book.asks.slice().reverse().forEach(function (r) {
    h += row('卖' + cn[r.level - 1], r, _KLT_RED);
  });
  h += '<div style="border-top:1px solid rgba(143,163,191,.35);margin:3px 0"></div>';
  book.bids.forEach(function (r) { h += row('买' + cn[r.level - 1], r, _KLT_GREEN); });
  if (!book.asks.length && !book.bids.length)
    h += '<div style="font-size:12.5px;color:' + _KLT_MUT + ';line-height:1.8">盘口暂缺</div>';
  h += '<div style="font-size:11px;color:' + _KLT_MUT + ';margin-top:6px;line-height:1.7">' +
    _kltEsc(book.note || '') + '（量为手）</div></div></div>';
  return h;
}
function _kltBottomHtml(m) {
  var q = m.quote || {}, b = m.breadth || { days: 0, up: 0, down: 0, flat: 0 };
  var card = function (title, inner) {
    return '<div style="' + _KLT_PANEL + ';flex:1 1 300px;min-width:280px;padding:12px 14px">' +
      '<div style="font-size:14px;font-weight:800;margin-bottom:8px">' + title + '</div>' + inner + '</div>';
  };
  var kv = function (label, val) {
    return '<div style="display:flex;font-size:12.5px;line-height:2;' +
      'font-variant-numeric:tabular-nums"><span style="color:' + _KLT_MUT + ';flex:1">' + label +
      '</span><b>' + val + '</b></div>';
  };
  /* 市场概况：指数涨跌 + 行无疆近 20 个交易日涨跌天数；全市场涨跌家数无账，明说暂缺 */
  var idxRows = m.indices.map(function (x) {
    return kv(_kltEsc((x && x.name) || '指数'),
      '<span style="color:' + _kltChgColor(x && x.chgPct) + '">' +
      (_kltNum(x && x.val) == null ? '暂缺' : _kltNum(x.val).toLocaleString('zh-CN',
        { minimumFractionDigits: 2, maximumFractionDigits: 2 })) + ' ' +
      _kltPct(x && x.chgPct, true) + '</span>');
  }).join('') || '<div style="font-size:12.5px;color:' + _KLT_MUT + '">指数行情暂缺</div>';
  var market = card('市场概况', idxRows +
    kv('行无疆近' + b.days + '个交易日',
      '<span style="color:' + _KLT_RED + '">涨 ' + b.up + ' 天</span> · ' +
      '<span style="color:' + _KLT_GREEN + '">跌 ' + b.down + ' 天</span>' +
      (b.flat ? ' · 平 ' + b.flat + ' 天' : '')) +
    '<div style="font-size:11px;color:' + _KLT_MUT + ';line-height:1.7;margin-top:4px">' +
    '全市场涨跌家数暂缺，这里只列指数与行无疆自己的涨跌天数。</div>');
  var company = card('公司概况',
    kv('总市值', _kltMoneyC(q.marketCapC != null ? q.marketCapC : q.mktCapC)) +
    kv('流通市值', _kltMoneyC(q.floatMarketCapC != null ? q.floatMarketCapC : q.floatCapC)) +
    kv('总股本', _kltShares(q.sharesTotal)) +
    kv('流通股', _kltShares(q.sharesFloat)) +
    kv('市盈率（TTM）', _kltNum(q.peTTM != null ? q.peTTM : q.pe) == null
      ? '暂缺' : _kltRatio(q.peTTM != null ? q.peTTM : q.pe)) +
    kv('市净率', _kltNum(q.pb) == null ? '暂缺' : _kltRatio(q.pb)) +
    kv('每股收益', _kltNum(q.epsC) == null ? '暂缺' : _kltPriceC(q.epsC) + ' 元') +
    kv('净资产收益率', _kltPct(q.roePct)) +
    (m.missing.length
      ? '<div style="font-size:11px;color:' + _KLT_MUT + ';line-height:1.7;margin-top:4px">暂缺：' +
        _kltEsc(m.missing.join('；')) + '</div>' : ''));
  var news = m.disclosures.length
    ? m.disclosures.slice(0, 6).map(function (r) {
        return '<div style="font-size:12.5px;line-height:1.75;padding:4px 0;' +
          'border-bottom:1px solid rgba(143,163,191,.1)">' +
          '<span style="color:' + _KLT_MUT + '">' + _kltDateLabel(r && r.day) + '</span> ' +
          ((r && r.kind) ? '<span style="color:#f5c542">[' + _kltEsc(r.kind) + ']</span> ' : '') +
          _kltEsc((r && r.title) || '暂缺') + '</div>';
      }).join('')
    : '<div style="font-size:12.5px;color:' + _KLT_MUT + ';line-height:1.8">' +
      '上市以来还没有发过公告，有了会在这里列出来。</div>';
  return '<div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:10px;align-items:stretch">' +
    market + company + card('最新资讯', news) + '</div>';
}
function klineTerminalHtml(m) {
  m = m || klineTerminalModel();
  if (!m.listed) {
    return '<div style="background:#07111f;color:' + _KLT_INK +
      ';border-radius:12px;padding:16px;font-family:inherit">' +
      '<div style="' + _KLT_PANEL + ';padding:18px">' +
      '<div style="font-size:17px;font-weight:900">行无疆还没有上市</div>' +
      '<div style="font-size:13px;color:' + _KLT_MUT + ';line-height:1.9;margin-top:8px">' +
      '公司股份眼下不在市场上交易，也没有行情可看。' +
      (m.stage ? '筹备走到「' + _kltEsc(m.stage) + '」这一步。' : '') + '</div>' +
      (m.gaps.length
        ? '<div style="font-size:13px;font-weight:800;margin-top:12px">离上市还差这些</div>' +
          m.gaps.map(function (g) {
            return '<div style="font-size:12.5px;line-height:1.9">' +
              '<span style="color:#f5c542;font-weight:800">·</span> ' + _kltEsc(g) + '</div>';
          }).join('')
        : '') +
      '<div style="font-size:12px;color:' + _KLT_MUT + ';line-height:1.8;margin-top:10px">' +
      '挂牌上市之后，这里会打开行情：股价走势、五档盘口、公司概况与公告都在这一屏。</div>' +
      '</div></div>';
  }
  return '<div style="background:#07111f;color:' + _KLT_INK +
    ';border-radius:12px;padding:12px;font-family:inherit">' +
    _kltIndexStripHtml(m) +
    '<div style="display:flex;gap:10px;margin-top:10px;align-items:stretch;flex-wrap:wrap">' +
    _kltNavHtml() +
    '<div style="' + _KLT_PANEL + ';flex:1 1 560px;min-width:320px;padding:10px 14px">' +
    _kltPeriodBarHtml(m) +
    '<div id="kltReadout" style="font-size:12px;color:' + _KLT_MUT +
    ';min-height:18px;margin-top:6px;font-variant-numeric:tabular-nums">' +
    (m.seriesNote ? _kltEsc(m.seriesNote) : '把鼠标移到图上，看每一根的开高低收与成交量。') + '</div>' +
    '<canvas id="kltCanvas" style="display:block;width:100%;height:460px;touch-action:pan-y;cursor:crosshair"></canvas>' +
    '<div style="font-size:11.5px;color:' + _KLT_MUT + ';margin-top:4px">' +
    '红涨绿跌；下方为成交量（手），白线与黄线为 5 日、10 日量均线。</div>' +
    '</div>' + _kltQuoteBookHtml(m) + '</div>' +
    _kltBottomHtml(m) + '</div>';
}

/* ================= Canvas 画图 ================= */
function klineDrawTerminal(canvas, m, hoverIdx) {
  if (!canvas || !m || !m.listed) return false;
  var series = m.series || [];
  var cssW = canvas.clientWidth || (canvas.parentNode && canvas.parentNode.clientWidth) || 760;
  var cssH = canvas.clientHeight || 460;
  var dpr = (typeof window !== 'undefined' && window.devicePixelRatio) || 1;
  canvas.width = Math.round(cssW * dpr); canvas.height = Math.round(cssH * dpr);
  var ctx = canvas.getContext ? canvas.getContext('2d') : null;
  if (!ctx) return false;
  if (ctx.setTransform) ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.fillStyle = '#0a1524'; ctx.fillRect(0, 0, cssW, cssH);
  ctx.font = '11px sans-serif';
  if (!series.length) {
    ctx.fillStyle = _KLT_MUT; ctx.textAlign = 'center';
    ctx.fillText(m.seriesNote || '行情暂缺', cssW / 2, cssH / 2);
    return true;
  }
  var padL = 8, padR = 56, padT = 14, axisH = 20;
  var plotW = cssW - padL - padR;
  var volH = Math.round((cssH - padT - axisH) * 0.2);
  var priceH = cssH - padT - axisH - volH - 14;
  var volTop = padT + priceH + 14;
  var n = series.length;
  var step = plotW / Math.max(1, n);
  var xAt = function (i) { return padL + step * (i + 0.5); };

  var lo = Infinity, hi = -Infinity, vMax = 0;
  series.forEach(function (b) {
    if (m.seriesKind === 'candle') { lo = Math.min(lo, b.l); hi = Math.max(hi, b.h); }
    else { lo = Math.min(lo, b.priceC); hi = Math.max(hi, b.priceC); }
    vMax = Math.max(vMax, b.v || 0);
  });
  [5, 10, 20, 60].forEach(function (p) {
    (m.ma[p] || []).forEach(function (v) {
      if (v != null) { lo = Math.min(lo, v); hi = Math.max(hi, v); }
    });
  });
  if (!(hi > lo)) { hi = lo + 100; }
  var pad = (hi - lo) * 0.06; hi += pad; lo -= pad;
  var yAt = function (c) { return padT + (hi - c) / (hi - lo) * priceH; };

  /* 网格 + 右侧价标 */
  ctx.strokeStyle = _KLT_GRID; ctx.fillStyle = _KLT_MUT; ctx.textAlign = 'left';
  for (var g = 0; g <= 4; g++) {
    var val = lo + (hi - lo) * g / 4, y = yAt(val);
    ctx.beginPath(); ctx.moveTo(padL, y); ctx.lineTo(padL + plotW, y); ctx.stroke();
    ctx.fillText((val / 100).toFixed(2), padL + plotW + 6, y + 4);
  }
  /* 成交量柱（红涨绿跌）+ 量均线 */
  var upAt = function (i) {
    var b = series[i];
    if (m.seriesKind === 'candle') return b.c >= b.o;
    var prev = i > 0 ? series[i - 1].priceC
      : (m.quote ? m.quote.prevCloseC : b.priceC);
    return b.priceC >= prev;
  };
  series.forEach(function (b, i) {
    if (!vMax) return;
    var h = (b.v || 0) / vMax * volH;
    ctx.fillStyle = upAt(i) ? _KLT_RED : _KLT_GREEN;
    var bw = Math.max(1, Math.min(10, step * 0.62));
    ctx.fillRect(xAt(i) - bw / 2, volTop + volH - h, bw, Math.max(1, h));
  });
  [[5, '#e8eef7'], [10, '#f5c542']].forEach(function (pair) {
    var arr = m.volMa[pair[0]] || [];
    ctx.strokeStyle = pair[1]; ctx.lineWidth = 1; ctx.beginPath();
    var started = false;
    arr.forEach(function (v, i) {
      if (v == null || !vMax) return;
      var x = xAt(i), y = volTop + volH - v / vMax * volH;
      if (!started) { ctx.moveTo(x, y); started = true; } else ctx.lineTo(x, y);
    });
    ctx.stroke();
  });
  ctx.fillStyle = _KLT_MUT; ctx.textAlign = 'left';
  ctx.fillText('VOL ' + _kltVol(series[n - 1].v), padL + 2, volTop - 3);
  if (vMax) ctx.fillText(_kltVol(vMax), padL + plotW + 6, volTop + 10);

  if (m.seriesKind === 'candle') {
    var bodyW = Math.max(1, Math.min(11, step * 0.62));
    var hiIdx = 0, loIdx = 0;
    series.forEach(function (b, i) {
      var up = b.c >= b.o, color = up ? _KLT_RED : _KLT_GREEN, x = xAt(i);
      ctx.strokeStyle = color; ctx.fillStyle = color; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(x, yAt(b.h)); ctx.lineTo(x, yAt(b.l)); ctx.stroke();
      var yO = yAt(b.o), yC = yAt(b.c);
      ctx.fillRect(x - bodyW / 2, Math.min(yO, yC), bodyW, Math.max(1, Math.abs(yC - yO)));
      if (b.h >= series[hiIdx].h) hiIdx = i;
      if (b.l <= series[loIdx].l) loIdx = i;
    });
    /* MA5/10/20/60 */
    [5, 10, 20, 60].forEach(function (p) {
      ctx.strokeStyle = _KLT_MA_COLORS[p]; ctx.lineWidth = 1.2; ctx.beginPath();
      var started = false;
      (m.ma[p] || []).forEach(function (v, i) {
        if (v == null) return;
        if (!started) { ctx.moveTo(xAt(i), yAt(v)); started = true; }
        else ctx.lineTo(xAt(i), yAt(v));
      });
      ctx.stroke();
    });
    /* 区间最高/最低标注 */
    ctx.fillStyle = _KLT_INK;
    ctx.textAlign = hiIdx > n * 0.7 ? 'right' : 'left';
    ctx.fillText((series[hiIdx].h / 100).toFixed(2),
      xAt(hiIdx) + (hiIdx > n * 0.7 ? -6 : 6), yAt(series[hiIdx].h) - 5);
    ctx.textAlign = loIdx > n * 0.7 ? 'right' : 'left';
    ctx.fillText((series[loIdx].l / 100).toFixed(2),
      xAt(loIdx) + (loIdx > n * 0.7 ? -6 : 6), yAt(series[loIdx].l) + 14);
  } else {
    /* 分时/5日：最新价白线 + 均价黄线，昨收虚线 */
    var prevClose = m.quote ? _kltNum(m.quote.prevCloseC) : null;
    if (prevClose != null && prevClose >= lo && prevClose <= hi) {
      ctx.strokeStyle = 'rgba(143,163,191,.55)'; ctx.setLineDash([4, 4]);
      ctx.beginPath(); ctx.moveTo(padL, yAt(prevClose));
      ctx.lineTo(padL + plotW, yAt(prevClose)); ctx.stroke(); ctx.setLineDash([]);
    }
    [['priceC', '#e8eef7', 1.4], ['avgC', '#f5c542', 1]].forEach(function (pair) {
      ctx.strokeStyle = pair[1]; ctx.lineWidth = pair[2]; ctx.beginPath();
      var started = false;
      series.forEach(function (b, i) {
        var v = _kltNum(b[pair[0]]); if (v == null) return;
        if (!started) { ctx.moveTo(xAt(i), yAt(v)); started = true; }
        else ctx.lineTo(xAt(i), yAt(v));
      });
      ctx.stroke();
    });
  }
  /* 日期轴：首/中/尾 */
  ctx.fillStyle = _KLT_MUT;
  [0, Math.floor((n - 1) / 2), n - 1].forEach(function (i, k) {
    var b = series[i];
    ctx.textAlign = k === 0 ? 'left' : k === 2 ? 'right' : 'center';
    ctx.fillText(_kltDateLabel(b.d), xAt(i), cssH - 6);
  });
  /* 悬停十字线 */
  if (hoverIdx != null && hoverIdx >= 0 && hoverIdx < n) {
    var hx = xAt(hoverIdx);
    ctx.strokeStyle = 'rgba(232,238,247,.45)'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(hx, padT); ctx.lineTo(hx, volTop + volH); ctx.stroke();
  }
  canvas._kltGeom = { padL: padL, step: step, n: n };
  return true;
}
function _kltReadoutText(m, i) {
  var b = (m.series || [])[i]; if (!b) return '';
  if (m.seriesKind === 'candle') {
    var chg = b.prevCloseC ? (b.c / b.prevCloseC - 1) * 100 : null;
    var maTxt = [5, 10, 20, 60].map(function (p) {
      var v = m.ma[p] && m.ma[p][i];
      return 'MA' + p + ' ' + (v == null ? '暂缺' : (v / 100).toFixed(2));
    }).join(' · ');
    return _kltDateLabel(b.d) + ' 开 ' + _kltPriceC(b.o) + ' 高 ' + _kltPriceC(b.h) +
      ' 低 ' + _kltPriceC(b.l) + ' 收 ' + _kltPriceC(b.c) +
      (chg == null ? '' : ' ' + _kltPct(chg, true)) +
      ' · 量 ' + _kltVol(b.v) + ' · ' + maTxt;
  }
  var hh = Math.floor((b.min || 0) / 60), mm = (b.min || 0) % 60;
  return _kltDateLabel(b.d) + ' ' + (hh < 10 ? '0' : '') + hh + ':' +
    (mm < 10 ? '0' : '') + mm + ' 最新 ' + _kltPriceC(b.priceC) +
    ' · 均价 ' + _kltPriceC(b.avgC) + ' · 量 ' + _kltVol(b.v);
}

/* ================= 集成入口 ================= */
/* capRenderKlineTerminal(body, opts)：整屏替换上市公司 K 线区。
   opts 可带注入数据（同 klineTerminalModel 的 input）与 period；
   不带则现读真账。周期按钮与悬停读数在此绑定，只改画面不落账。 */
function capRenderKlineTerminal(body, opts) {
  if (!body) return false;
  opts = opts || {};
  if (opts.period) _kltPeriod = opts.period;
  var input = {};
  ['status', 'quote', 'dayBars', 'fenshi', 'fiveDay', 'disclosures', 'dateOf']
    .forEach(function (k) { if (opts[k] !== undefined) input[k] = opts[k]; });
  input.period = _kltPeriod;
  var m = klineTerminalModel(input);
  body.innerHTML = klineTerminalHtml(m);
  if (!m.listed) return true;
  var q = function (sel) {
    return body.querySelector ? body.querySelector(sel) : null;
  };
  var qa = function (sel) {
    return body.querySelectorAll ? Array.prototype.slice.call(body.querySelectorAll(sel)) : [];
  };
  qa('[data-kltperiod]').forEach(function (btn) {
    if (!btn.addEventListener) return;
    btn.addEventListener('click', function () {
      var p = btn.dataset && btn.dataset.kltperiod;
      if (!p || p === _kltPeriod) return;
      _kltPeriod = p;
      var next = {};
      Object.keys(opts).forEach(function (k) { next[k] = opts[k]; });
      next.period = p; /* 别让首屏的 opts.period 把切换打回去 */
      capRenderKlineTerminal(body, next);
    });
  });
  var canvas = q('#kltCanvas'), readout = q('#kltReadout');
  if (canvas) {
    klineDrawTerminal(canvas, m);
    if (canvas.addEventListener) {
      var onMove = function (ev) {
        var geom = canvas._kltGeom; if (!geom || !geom.n) return;
        var rect = canvas.getBoundingClientRect ? canvas.getBoundingClientRect() : { left: 0 };
        var x = (ev.clientX != null ? ev.clientX : 0) - rect.left;
        var idx = Math.floor((x - geom.padL) / geom.step);
        idx = Math.max(0, Math.min(geom.n - 1, idx));
        klineDrawTerminal(canvas, m, idx);
        if (readout) readout.textContent = _kltReadoutText(m, idx);
      };
      canvas.addEventListener('pointermove', onMove);
      canvas.addEventListener('pointerdown', onMove);
      canvas.addEventListener('pointerleave', function () {
        klineDrawTerminal(canvas, m);
        if (readout) readout.textContent = m.seriesNote ||
          '把鼠标移到图上，看每一根的开高低收与成交量。';
      });
    }
  }
  return true;
}

KLINE_TERMINAL_READY = true;
