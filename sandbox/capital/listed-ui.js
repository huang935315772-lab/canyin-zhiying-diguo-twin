/* ================= 上市公司行情与创始人私人银行界面（sandbox/capital/listed-ui.js，v2.91 界面组+美术组） =================
 * 只做界面：读上市行情与创始人账户的数、拼 HTML、canvas 画 K 线与资产配置环图，
 * 把按钮动作转给上市与质押的办理入口；不算钱、不直接写状态。
 * 集成组挂接建议（本文件不改 twin.html、不拼版）：
 *   ① 资本市场页签组新增「上市公司」页签，选中时调 capRenderListedMarket(body, st, el, B, d)，
 *      body 为页签内容区，st/el/B/d 沿 capRenderIpo 的口径原样透传（本文件只用 body，
 *      其余参数为重绘与将来扩展保留）；
 *   ② 创始人页签组新增「私人银行」页签，选中时调 capRenderFounderBank(body, st, el, B, d)，
 *      参数口径同上；未上市时这一页自己显示筹备说明，不必在入口处拦截。
 * 读数入口（系统组实现，本文件按此调用，全部 typeof 守卫、缺失时明说暂无不崩）：
 *   capListedStatus / capIpoGoListed / capListedQuote / capListedBars /
 *   capListedMA / capListedMACD / capListedTopHolders / capListedDisclosures /
 *   capListedBlockTrades / capListedFundFlow / capListedCalendar /
 *   capFounderBank / capFounderPledge / capFounderUnpledgePreview /
 *   capFounderUnpledge。金额均为分（C 后缀），占比均为百分点。
 * 减持预披露/成交与授信申请/提款/还款都有办理入口：按钮先 confirm 把
 *   规则与税费说清，再守卫试调对应入口，入口不存在时明说通道还没开通，
 *   绝不假装办成。
 * 交互更新（本版一项）：K 线十字光标悬停读数——鼠标/手指在图上移动，竖线跟随，
 *   图上方读数行实时显示该根的日期、开高低收、涨跌与成交量，均线与 MACD 读数同步；
 *   只改画面不落存档、不动任何数字；无动画，偏好减少动态时同样静止。
 * 文案只写游戏世界里的事；样式复用 miniCard glass / kpiRow / kpiS glass / kvR /
 *   tbl / actBtn，深蓝金内联补齐，红涨绿跌（A股口径）。
 * 就绪旗：函数声明会提升、var 初始化不会——守卫只认 LISTEDUI_READY，
 *   本文件全部执行完才置 true。
 */
var LISTEDUI_READY = false;

/* K 线周期（界面状态，不落存档）：分时/五日/日K/周K/月K/季K/15/30/60 分钟 */
var _lstPeriod = 'day';
var _lstPeriods = [
  ['fenshi', '分时'], ['5day', '五日'], ['day', '日K'], ['week', '周K'],
  ['month', '月K'], ['quarter', '季K'], ['15m', '15分钟'], ['30m', '30分钟'], ['60m', '60分钟']
];
/* 当前图的状态（悬停重绘用）：{canvas, readout, legend, bars, period, mas, macd, hover, geom} */
var _lstChart = null;
/* v3.27 行情终端在上方时，本屏只摆终端下方的旧区块（估值、股东、
 * 送转、回购、定增、可转债、披露等），不再重复画旧股价图；
 * 送转等按钮办完重绘本屏时仍守这个样子，终端不被冲掉。 */
var _lstWithTerminal = false;

var _LST_RED = '#e05252', _LST_GREEN = '#3fa66a', _LST_GOLD = '#e8c15a',
  _LST_MUT = '#8fa3bf', _LST_GRID = 'rgba(143,163,191,.16)';

/* ================= 小工具 ================= */
function _lstNum(v) { var n = +v; return isFinite(n) ? n : null; }
function _lstEsc(s) {
  if (typeof capEsc === 'function') {
    try { return String(capEsc(s)).replace(/"/g, '&quot;'); } catch (e) {}
  }
  return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;')
    .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
/* 金额（分）：大额按亿/万读，小额走 capMoneyC 的精确写法 */
function _lstMoneyC(c) {
  var n = _lstNum(c); if (n == null) return '—';
  var y = n / 100, a = Math.abs(y);
  if (a >= 100000000) return (y < 0 ? '−¥' : '¥') + (a / 100000000).toFixed(2) + '亿';
  if (a >= 10000) {
    var wan = a / 10000;
    return (y < 0 ? '−¥' : '¥') + wan.toLocaleString('zh-CN',
      { minimumFractionDigits: 0, maximumFractionDigits: wan >= 1000 ? 1 : 2 }) + '万';
  }
  if (typeof capMoneyC === 'function') { try { return capMoneyC(n); } catch (e) {} }
  return '¥' + y.toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}
function _lstMoneyFullC(c) {
  var n = _lstNum(c); if (n == null) return '—';
  if (typeof capMoneyC === 'function') { try { return capMoneyC(n); } catch (e) {} }
  return '¥' + (n / 100).toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}
function _lstSignedMoneyC(c) {
  var n = _lstNum(c); if (n == null) return '—';
  if (n === 0) return _lstMoneyC(0);
  return (n > 0 ? '+' : '−') + _lstMoneyC(Math.abs(n));
}
/* 股价（分）→ 元，两位小数 */
function _lstPriceC(c) {
  var n = _lstNum(c); if (n == null) return '—';
  if (typeof capPriceC === 'function') { try { return capPriceC(n); } catch (e) {} }
  return (n / 100).toFixed(2);
}
function _lstSignedPriceC(c) {
  var n = _lstNum(c); if (n == null) return '—';
  return (n >= 0 ? '+' : '−') + _lstPriceC(Math.abs(n));
}
/* 占比字段已是百分点（如 5.38 表示 5.38%） */
function _lstPct(v, signed) {
  var n = _lstNum(v); if (n == null) return '—';
  return (signed && n > 0 ? '+' : (n < 0 ? '−' : '')) + Math.abs(n).toFixed(2) + '%';
}
function _lstRatio(v) { var n = _lstNum(v); return n == null ? '—' : n.toFixed(2); }
function _lstChgColor(v) {
  var n = _lstNum(v);
  return n == null || n === 0 ? _LST_MUT : (n > 0 ? _LST_RED : _LST_GREEN);
}
function _lstShares(v) {
  var n = _lstNum(v); if (n == null) return '—';
  var a = Math.abs(n);
  if (a >= 100000000) return (n / 100000000).toFixed(2) + '亿股';
  if (a >= 10000) return (n / 10000).toLocaleString('zh-CN',
    { minimumFractionDigits: 0, maximumFractionDigits: 2 }) + '万股';
  return Math.round(n).toLocaleString('zh-CN') + '股';
}
function _lstSignedShares(v) {
  var n = _lstNum(v); if (n == null) return '—';
  if (n === 0) return '不变';
  return (n > 0 ? '+' : '−') + _lstShares(Math.abs(n));
}
function _lstVol(v) { /* 成交量（股）→ 手，A股一手 100 股 */
  var n = _lstNum(v); if (n == null) return '—';
  if (typeof capFmtVol === 'function') { try { return capFmtVol(n); } catch (e) {} }
  var hands = n / 100;
  return hands >= 10000 ? (hands / 10000).toFixed(2) + '万手'
    : Math.round(hands).toLocaleString('zh-CN') + '手';
}
function _lstDate(day) {
  var n = _lstNum(day); if (n == null) return '—';
  try { if (typeof fmtDateShort === 'function') return fmtDateShort(n); } catch (e) {}
  try { if (typeof fmtDate === 'function') return fmtDate(n); } catch (e) {}
  return '日期暂缺';
}
function _lstDateFull(day) {
  var n = _lstNum(day); if (n == null) return '—';
  try { if (typeof fmtDate === 'function') return fmtDate(n); } catch (e) {}
  return _lstDate(n);
}
function _lstToast(msg) {
  try { if (typeof toastMsg === 'function' && msg) toastMsg(msg); } catch (e) {}
}
function _lstConfirm(text) {
  try {
    if (typeof window !== 'undefined' && window && typeof window.confirm === 'function')
      return !!window.confirm(text);
    if (typeof confirm === 'function') return !!confirm(text);
  } catch (e) {}
  return true;
}
function _lstQ(root, sel) {
  try { return root && root.querySelector ? root.querySelector(sel) : null; } catch (e) { return null; }
}
function _lstQA(root, sel) {
  try {
    var list = root && root.querySelectorAll ? root.querySelectorAll(sel) : [];
    var out = [];
    for (var i = 0; i < list.length; i++) out.push(list[i]);
    return out;
  } catch (e) { return []; }
}
function _lstRaf(fn) {
  try {
    if (typeof requestAnimationFrame === 'function') { requestAnimationFrame(fn); return; }
  } catch (e) {}
  fn();
}
function _lstKv(label, valueHTML) {
  return '<div class="kvR"><span>' + label + '</span><b>' + valueHTML + '</b></div>';
}
function _lstEmpty(text) {
  return '<div style="font-size:12.5px;color:var(--mut);line-height:1.8">' + text + '</div>';
}
function _lstPill(text, tone) {
  var bg = tone === 'gold' ? 'background:rgba(201,162,39,.22);color:#F5C86B'
    : tone === 'red' ? 'background:rgba(224,82,82,.18);color:#FF9D9D'
    : tone === 'green' ? 'background:rgba(63,166,106,.2);color:#7BC98F'
    : 'background:rgba(255,255,255,.08);color:var(--mut)';
  return '<span style="padding:3px 10px;border-radius:99px;font-size:11.5px;font-weight:800;' +
    bg + '">' + _lstEsc(text) + '</span>';
}

/* ================= 读数入口守卫 ================= */
function _lstStatus() {
  try { if (typeof capListedStatus === 'function') return capListedStatus() || null; } catch (e) {}
  return null;
}
function _lstQuote() {
  try { if (typeof capListedQuote === 'function') return capListedQuote() || null; } catch (e) {}
  return null;
}
function _lstBars(period) {
  try {
    if (typeof capListedBars === 'function') {
      var b = capListedBars(period);
      return Array.isArray(b) ? b.filter(function (x) { return x && _lstNum(x.c) != null; }) : [];
    }
  } catch (e) {}
  return [];
}
function _lstArr(name, fn) {
  try {
    if (typeof fn === 'function') { var v = fn(); return Array.isArray(v) ? v : []; }
  } catch (e) {}
  return [];
}
function _lstHolders() {
  return _lstArr('holders', typeof capListedTopHolders === 'function' ? capListedTopHolders : null);
}
function _lstDisclosures() {
  return _lstArr('disc', typeof capListedDisclosures === 'function' ? capListedDisclosures : null);
}
function _lstBlockTrades() {
  return _lstArr('block', typeof capListedBlockTrades === 'function' ? capListedBlockTrades : null);
}
function _lstCalendar() {
  return _lstArr('cal', typeof capListedCalendar === 'function' ? capListedCalendar : null);
}
function _lstFundFlow() {
  try { if (typeof capListedFundFlow === 'function') return capListedFundFlow() || null; } catch (e) {}
  return null;
}
function _lstFounderBank() {
  try { if (typeof capFounderBank === 'function') return capFounderBank() || null; } catch (e) {}
  return null;
}
function _lstBonusInfo() {
  try { if (typeof capListedBonusInfo === 'function') return capListedBonusInfo() || null; } catch (e) {}
  return null;
}
/* 均线：优先读数入口；入口缺席时按收盘价现算（只是画法，不造数）。
 * 入口返回值若是元（量级远小于分价）则换算成分，与 K 线同轴。 */
function _lstMA(bars, n) {
  var closes = bars.map(function (b) { return _lstNum(b.c) || 0; });
  try {
    if (typeof capListedMA === 'function') {
      var v = capListedMA(bars, n);
      if (Array.isArray(v) && v.length) {
        var probe = null;
        for (var i = v.length - 1; i >= 0; i--) { if (_lstNum(v[i]) != null) { probe = _lstNum(v[i]); break; } }
        var lastClose = closes.length ? closes[closes.length - 1] : 0;
        var scale = (probe != null && lastClose > 0 && Math.abs(probe) < lastClose / 20) ? 100 : 1;
        return bars.map(function (_, i2) {
          var x = _lstNum(v[i2]);
          return x == null ? null : x * scale;
        });
      }
    }
  } catch (e) {}
  var out = [], sum = 0;
  for (var j = 0; j < closes.length; j++) {
    sum += closes[j];
    if (j >= n) sum -= closes[j - n];
    out.push(j >= n - 1 ? sum / n : null);
  }
  return out;
}
/* MACD(12,26,9)：优先读数入口；缺席时按收盘价现算，单位统一成分 */
function _lstMACD(bars) {
  try {
    if (typeof capListedMACD === 'function') {
      var m = capListedMACD(bars);
      if (m && Array.isArray(m.dif) && Array.isArray(m.dea) && Array.isArray(m.hist) && m.dif.length) {
        var probe = null;
        for (var i = m.dif.length - 1; i >= 0; i--) {
          if (_lstNum(m.dif[i]) != null && _lstNum(m.dif[i]) !== 0) { probe = Math.abs(_lstNum(m.dif[i])); break; }
        }
        var lastClose = bars.length ? Math.abs(_lstNum(bars[bars.length - 1].c) || 0) : 0;
        var scale = (probe != null && lastClose > 0 && probe < lastClose / 2000) ? 100 : 1;
        var norm = function (arr) {
          return bars.map(function (_, i2) {
            var x = _lstNum(arr[i2]);
            return x == null ? null : x * scale;
          });
        };
        return { dif: norm(m.dif), dea: norm(m.dea), hist: norm(m.hist) };
      }
    }
  } catch (e) {}
  var dif = [], dea = [], hist = [], ema12 = null, ema26 = null, deaV = null;
  bars.forEach(function (b) {
    var c = _lstNum(b.c) || 0;
    ema12 = ema12 == null ? c : ema12 + (c - ema12) * 2 / 13;
    ema26 = ema26 == null ? c : ema26 + (c - ema26) * 2 / 27;
    var d = ema12 - ema26;
    deaV = deaV == null ? d : deaV + (d - deaV) * 2 / 10;
    dif.push(d); dea.push(deaV); hist.push((d - deaV) * 2);
  });
  return { dif: dif, dea: dea, hist: hist };
}

/* ================= K 线图（canvas，红涨绿跌） ================= */
function _lstIsMinutePeriod(period) {
  return period === 'fenshi' || period === '15m' || period === '30m' || period === '60m';
}
function _lstBarLabel(bar, period) {
  var d = _lstNum(bar && bar.d);
  if (d == null) return '—';
  if (_lstIsMinutePeriod(period)) {
    /* 分钟口径：当日分钟数（570 = 9:30）；落在交易时段外则原样标分钟 */
    if (d >= 0 && d < 1440) {
      var hh = Math.floor(d / 60), mm = Math.floor(d % 60);
      return String(hh).padStart(2, '0') + ':' + String(mm).padStart(2, '0');
    }
    return _lstDate(d);
  }
  return _lstDate(d);
}
function _lstBarLabelFull(bar, period) {
  var d = _lstNum(bar && bar.d);
  if (d == null) return '—';
  if (_lstIsMinutePeriod(period) && d >= 0 && d < 1440) return _lstBarLabel(bar, period);
  return _lstDateFull(d);
}
var _LST_MA_DEFS = [
  [5, '#e8c15a'], [10, '#7fb3d5'], [20, '#c39bd3'], [60, '#e67e22'], [120, '#8fa3bf']
];
function _lstChartHtml() {
  var tabs = _lstPeriods.map(function (p) {
    return '<button class="actBtn' + (_lstPeriod === p[0] ? '' : ' blue') +
      '" data-lstperiod="' + p[0] + '" style="min-height:36px;padding:4px 10px;font-size:12.5px">' +
      p[1] + '</button>';
  }).join('');
  return '<div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;margin-bottom:8px">' + tabs +
    '<span style="flex:1"></span><span style="font-size:11px;color:var(--mut)">把鼠标放在图上，看每一根的开高低收</span></div>' +
    '<div id="lstReadout" style="font-size:12.5px;font-weight:700;min-height:20px;line-height:1.6"></div>' +
    '<div id="lstLegend" style="font-size:11.5px;color:var(--mut);min-height:18px;line-height:1.6"></div>' +
    '<div id="lstChartWrap" style="position:relative">' +
    '<canvas id="lstKCanvas" style="display:block;width:100%;height:440px;touch-action:pan-y;cursor:crosshair"></canvas>' +
    '</div>';
}
function _lstReadoutHtml(ch, idx) {
  var bars = ch.bars, b = bars[idx];
  if (!b) return '';
  var prev = idx > 0 ? _lstNum(bars[idx - 1].c) : _lstNum(b.o);
  var chgPct = (prev && _lstNum(b.c) != null) ? (_lstNum(b.c) / prev - 1) * 100 : null;
  var col = _lstChgColor(chgPct);
  var line = '<span style="color:var(--mut)">' + _lstEsc(_lstBarLabelFull(b, ch.period)) + '</span>　';
  if (ch.period === 'fenshi' || ch.period === '5day') {
    line += '价格 <b style="color:' + col + '">' + _lstPriceC(b.c) + '</b>';
  } else {
    line += '开 ' + _lstPriceC(b.o) + '　高 ' + _lstPriceC(b.h) +
      '　低 ' + _lstPriceC(b.l) + '　收 <b style="color:' + col + '">' + _lstPriceC(b.c) + '</b>';
  }
  line += '　<span style="color:' + col + '">' + _lstPct(chgPct, true) + '</span>' +
    '　<span style="color:var(--mut)">成交量</span> ' + _lstVol(b.v);
  return line;
}
function _lstLegendHtml(ch, idx) {
  var parts = _LST_MA_DEFS.map(function (def, i) {
    var v = ch.mas[i] ? ch.mas[i][idx] : null;
    return '<span style="color:' + def[1] + '">MA' + def[0] + '</span> ' +
      (v == null ? '—' : _lstPriceC(v));
  });
  var m = ch.macd;
  var fmtM = function (arr) {
    var v = arr ? _lstNum(arr[idx]) : null;
    return v == null ? '—' : (v / 100).toFixed(2).replace('-', '−');
  };
  parts.push('<span style="color:var(--mut)">MACD(12,26,9)</span> DIF ' + fmtM(m.dif) +
    '　DEA ' + fmtM(m.dea) + '　MACD ' + fmtM(m.hist));
  return parts.join('　');
}
function _lstSetupCanvas(canvas, cssH) {
  var w = canvas.clientWidth || (canvas.parentNode && canvas.parentNode.clientWidth) || 720;
  var h = cssH || canvas.clientHeight || 440;
  var dpr = 1;
  try { dpr = Math.min(2, (typeof window !== 'undefined' && window.devicePixelRatio) || 1); } catch (e) {}
  canvas.width = Math.round(w * dpr);
  canvas.height = Math.round(h * dpr);
  var ctx = canvas.getContext ? canvas.getContext('2d') : null;
  if (!ctx) return null;
  if (ctx.setTransform) ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  return { ctx: ctx, w: w, h: h };
}
function _lstDrawChart() {
  var ch = _lstChart;
  if (!ch || !ch.canvas) return;
  var bars = ch.bars;
  if (ch.readout) ch.readout.innerHTML = bars.length ? _lstReadoutHtml(ch, ch.hover) : '';
  if (ch.legend) ch.legend.innerHTML = bars.length ? _lstLegendHtml(ch, ch.hover) : '';
  var cssH = 440;
  try { if ((ch.canvas.clientWidth || 999) < 560) cssH = 360; } catch (e) {}
  ch.canvas.style.height = cssH + 'px';
  var setup = _lstSetupCanvas(ch.canvas, cssH);
  if (!setup) return;
  var ctx = setup.ctx, W = setup.w, H = setup.h;
  ctx.clearRect(0, 0, W, H);
  ctx.font = '11px sans-serif';
  if (!bars.length) {
    ctx.fillStyle = _LST_MUT;
    ctx.fillText('这一段还没有行情，上市交易后这里会画出每一根 K 线。', 12, 32);
    ch.geom = null;
    return;
  }
  var labelW = 54, left = 6, right = W - labelW, plotW = Math.max(40, right - left);
  var priceTop = 10, priceH = Math.round(H * 0.52);
  var volTop = priceTop + priceH + 14, volH = Math.round(H * 0.15);
  var macdTop = volTop + volH + 14, macdH = H - macdTop - 22;
  var n = bars.length, step = plotW / n;
  var xAt = function (i) { return left + step * (i + 0.5); };

  /* 价格轴范围：K 线与均线一起算，留边距 */
  var lo = Infinity, hi = -Infinity;
  bars.forEach(function (b) {
    lo = Math.min(lo, _lstNum(b.l) != null ? _lstNum(b.l) : _lstNum(b.c));
    hi = Math.max(hi, _lstNum(b.h) != null ? _lstNum(b.h) : _lstNum(b.c));
  });
  ch.mas.forEach(function (ma) {
    ma.forEach(function (v) { if (v != null) { lo = Math.min(lo, v); hi = Math.max(hi, v); } });
  });
  if (!(hi > lo)) { hi = lo + 100; }
  var pad = (hi - lo) * 0.07; lo -= pad; hi += pad;
  var yAt = function (priceC) { return priceTop + (hi - priceC) / (hi - lo) * priceH; };

  /* 网格与价格刻度（右侧） */
  ctx.strokeStyle = _LST_GRID; ctx.lineWidth = 1; ctx.fillStyle = _LST_MUT;
  for (var g = 0; g <= 4; g++) {
    var gv = lo + (hi - lo) * g / 4, gy = yAt(gv);
    ctx.beginPath(); ctx.moveTo(left, gy); ctx.lineTo(right, gy); ctx.stroke();
    ctx.fillText(_lstPriceC(gv), right + 6, gy + 4);
  }
  ctx.fillText('成交量', right + 6, volTop + 10);
  ctx.fillText('MACD', right + 6, macdTop + 10);

  var lineMode = (ch.period === 'fenshi' || ch.period === '5day');
  if (lineMode) {
    /* 分时/五日：收盘价连线 + 淡填充，颜色随全段涨跌 */
    var up = (_lstNum(bars[n - 1].c) || 0) >= (_lstNum(bars[0].c) || 0);
    var col = up ? _LST_RED : _LST_GREEN;
    ctx.beginPath();
    bars.forEach(function (b, i) {
      var x = xAt(i), y = yAt(_lstNum(b.c) || 0);
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    });
    ctx.strokeStyle = col; ctx.lineWidth = 1.8; ctx.stroke();
    ctx.lineTo(xAt(n - 1), priceTop + priceH); ctx.lineTo(xAt(0), priceTop + priceH);
    ctx.closePath();
    ctx.fillStyle = up ? 'rgba(224,82,82,.12)' : 'rgba(63,166,106,.12)';
    ctx.fill();
  } else {
    var cw = Math.max(1, Math.min(14, step * 0.65));
    bars.forEach(function (b, i) {
      var o = _lstNum(b.o), c = _lstNum(b.c), h = _lstNum(b.h), l = _lstNum(b.l);
      if (c == null) return;
      if (o == null) o = c; if (h == null) h = Math.max(o, c); if (l == null) l = Math.min(o, c);
      var col = c >= o ? _LST_RED : _LST_GREEN, x = xAt(i);
      ctx.strokeStyle = col; ctx.fillStyle = col; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(x, yAt(h)); ctx.lineTo(x, yAt(l)); ctx.stroke();
      var yO = yAt(o), yC = yAt(c);
      ctx.fillRect(x - cw / 2, Math.min(yO, yC), cw, Math.max(1, Math.abs(yC - yO)));
    });
  }
  /* 均线 */
  _LST_MA_DEFS.forEach(function (def, mi) {
    var ma = ch.mas[mi];
    if (!ma) return;
    ctx.beginPath();
    var started = false;
    ma.forEach(function (v, i) {
      if (v == null) { started = false; return; }
      var x = xAt(i), y = yAt(v);
      if (!started) { ctx.moveTo(x, y); started = true; } else ctx.lineTo(x, y);
    });
    ctx.strokeStyle = def[1]; ctx.lineWidth = 1.1; ctx.stroke();
  });
  /* 最新价标签（右侧金底） */
  var lastC = _lstNum(bars[n - 1].c);
  if (lastC != null) {
    var ly = yAt(lastC);
    ctx.fillStyle = '#c9a227';
    ctx.fillRect(right + 2, ly - 9, labelW - 4, 18);
    ctx.fillStyle = '#1a1405';
    ctx.fillText(_lstPriceC(lastC), right + 7, ly + 4);
  }
  /* 成交量柱 */
  var vMax = 0;
  bars.forEach(function (b) { vMax = Math.max(vMax, _lstNum(b.v) || 0); });
  if (vMax > 0) {
    var vw = Math.max(1, Math.min(14, step * 0.65));
    bars.forEach(function (b, i) {
      var v = _lstNum(b.v) || 0;
      var vh = v / vMax * volH;
      ctx.fillStyle = ((_lstNum(b.c) || 0) >= (_lstNum(b.o) != null ? _lstNum(b.o) : _lstNum(b.c) || 0))
        ? 'rgba(224,82,82,.75)' : 'rgba(63,166,106,.75)';
      ctx.fillRect(xAt(i) - vw / 2, volTop + volH - vh, vw, Math.max(0, vh));
    });
    ctx.fillStyle = _LST_MUT;
    ctx.fillText(_lstVol(vMax), right + 6, volTop + 24);
  } else {
    ctx.fillStyle = _LST_MUT;
    ctx.fillText('这一段没有成交量记录', left + 4, volTop + 14);
  }
  /* MACD：柱 + DIF/DEA 两线 */
  var m = ch.macd, mMax = 0;
  [m.dif, m.dea, m.hist].forEach(function (arr) {
    (arr || []).forEach(function (v) { if (v != null) mMax = Math.max(mMax, Math.abs(v)); });
  });
  var mMid = macdTop + macdH / 2;
  ctx.strokeStyle = _LST_GRID;
  ctx.beginPath(); ctx.moveTo(left, mMid); ctx.lineTo(right, mMid); ctx.stroke();
  if (mMax > 0) {
    var myAt = function (v) { return mMid - v / mMax * (macdH / 2 - 2); };
    var hw = Math.max(1, Math.min(10, step * 0.55));
    (m.hist || []).forEach(function (v, i) {
      if (v == null) return;
      ctx.fillStyle = v >= 0 ? 'rgba(224,82,82,.8)' : 'rgba(63,166,106,.8)';
      var y = myAt(v);
      ctx.fillRect(xAt(i) - hw / 2, Math.min(y, mMid), hw, Math.max(1, Math.abs(mMid - y)));
    });
    [[m.dif, _LST_GOLD], [m.dea, '#7fb3d5']].forEach(function (pair) {
      ctx.beginPath();
      var started = false;
      (pair[0] || []).forEach(function (v, i) {
        if (v == null) { started = false; return; }
        var x = xAt(i), y = myAt(v);
        if (!started) { ctx.moveTo(x, y); started = true; } else ctx.lineTo(x, y);
      });
      ctx.strokeStyle = pair[1]; ctx.lineWidth = 1.1; ctx.stroke();
    });
  }
  /* 横轴日期/时间刻度 */
  ctx.fillStyle = _LST_MUT;
  var ticks = Math.min(6, n);
  for (var t = 0; t < ticks; t++) {
    var ti = ticks === 1 ? 0 : Math.round(t * (n - 1) / (ticks - 1));
    var label = _lstBarLabel(bars[ti], ch.period);
    var tx = Math.min(Math.max(left, xAt(ti) - 22), right - 44);
    ctx.fillText(label, tx, H - 6);
  }
  /* 十字光标（悬停那一根） */
  var hi2 = ch.hover;
  if (hi2 != null && bars[hi2]) {
    var hx = xAt(hi2);
    ctx.strokeStyle = 'rgba(232,193,90,.65)';
    ctx.lineWidth = 1;
    if (ctx.setLineDash) ctx.setLineDash([4, 4]);
    ctx.beginPath(); ctx.moveTo(hx, priceTop); ctx.lineTo(hx, macdTop + macdH); ctx.stroke();
    var hc = _lstNum(bars[hi2].c);
    if (hc != null) {
      var hy = yAt(hc);
      ctx.beginPath(); ctx.moveTo(left, hy); ctx.lineTo(right, hy); ctx.stroke();
      ctx.fillStyle = '#e8c15a';
      ctx.beginPath();
      if (ctx.arc) ctx.arc(hx, hy, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }
    if (ctx.setLineDash) ctx.setLineDash([]);
  }
  ch.geom = { left: left, right: right, step: step, n: n };
}
function _lstBindChart(body) {
  var canvas = _lstQ(body, '#lstKCanvas');
  if (!canvas) { _lstChart = null; return; }
  var bars = _lstBars(_lstPeriod);
  _lstChart = {
    canvas: canvas,
    readout: _lstQ(body, '#lstReadout'),
    legend: _lstQ(body, '#lstLegend'),
    bars: bars,
    period: _lstPeriod,
    mas: _LST_MA_DEFS.map(function (def) { return _lstMA(bars, def[0]); }),
    macd: _lstMACD(bars),
    hover: bars.length ? bars.length - 1 : null,
    geom: null
  };
  var onMove = function (ev) {
    var ch = _lstChart;
    if (!ch || !ch.geom || !ch.bars.length) return;
    var rect = null;
    try { rect = canvas.getBoundingClientRect(); } catch (e) {}
    var clientX = ev && ev.clientX != null ? ev.clientX
      : (ev && ev.touches && ev.touches[0] ? ev.touches[0].clientX : null);
    if (clientX == null || !rect) return;
    var x = clientX - rect.left;
    var idx = Math.floor((x - ch.geom.left) / ch.geom.step);
    idx = Math.max(0, Math.min(ch.bars.length - 1, idx));
    if (idx !== ch.hover) { ch.hover = idx; _lstDrawChart(); }
  };
  var onLeave = function () {
    var ch = _lstChart;
    if (!ch || !ch.bars.length) return;
    ch.hover = ch.bars.length - 1;
    _lstDrawChart();
  };
  if (canvas.addEventListener && !canvas._lstBound) {
    canvas._lstBound = true; /* 周期切换原地重绘，同一块画布只绑一次 */
    canvas.addEventListener('pointermove', onMove);
    canvas.addEventListener('pointerdown', onMove);
    canvas.addEventListener('pointerleave', onLeave);
  }
  _lstRaf(_lstDrawChart);
}

/* ================= 上市公司行情页 ================= */
function _lstQuoteStripHtml(status, q) {
  var name = (status && status.name) || '行无疆餐饮';
  var code = (status && status.code) || '';
  var chgCol = q ? _lstChgColor(_lstNum(q.chgPct) != null ? q.chgPct : q.chgC) : _LST_MUT;
  var stat = function (label, value) {
    return '<div style="min-width:86px"><div style="font-size:11px;color:var(--mut)">' + label +
      '</div><div style="font-size:14px;font-weight:800;font-variant-numeric:tabular-nums">' +
      value + '</div></div>';
  };
  var h = '<div class="miniCard glass" style="border:1px solid rgba(201,162,39,.35)">' +
    '<div style="display:flex;gap:10px;flex-wrap:wrap;align-items:center">' +
    '<h4 style="margin:0;font-size:17px">' + _lstEsc(name) +
    (code ? ' <span style="color:var(--mut);font-size:13px">（' + _lstEsc(code) + '）</span>' : '') + '</h4>' +
    (q && q.halted
      ? _lstPill('停牌中' + (q.haltReason ? '：' + q.haltReason : ''), 'red')
      : q && q.tradingState && q.tradingState !== '交易中'
        ? _lstPill(q.tradingState, 'gold')
        : _lstPill('交易中', 'green')) +
    '<span style="flex:1"></span>' +
    '<span style="font-size:11.5px;color:var(--mut)">餐饮</span></div>';
  if (!q) {
    h += '<div style="margin-top:8px">' +
      _lstEmpty('今天的行情还没送到，稍后再打开这一页看看。') + '</div></div>';
    return h;
  }
  h += '<div style="display:flex;gap:18px;flex-wrap:wrap;align-items:flex-end;margin-top:10px">' +
    '<div><div style="font-size:11px;color:var(--mut)">现价</div>' +
    '<div style="font-size:34px;font-weight:900;line-height:1.1;color:' + chgCol +
    ';font-variant-numeric:tabular-nums">' + _lstPriceC(q.priceC) + '</div></div>' +
    '<div style="font-size:16px;font-weight:800;color:' + chgCol + ';padding-bottom:4px">' +
    _lstSignedPriceC(q.chgC) + '（' + _lstPct(q.chgPct, true) + '）</div>' +
    stat('今开', _lstPriceC(q.openC)) + stat('最高', _lstPriceC(q.highC)) +
    stat('最低', _lstPriceC(q.lowC)) + stat('均价', _lstPriceC(q.avgC)) +
    stat('成交量', _lstVol(q.volShares)) + stat('成交额', _lstMoneyC(q.amtC)) +
    stat('换手率', _lstPct(q.turnoverPct)) + stat('振幅', _lstPct(q.ampPct)) +
    stat('量比', _lstRatio(q.volRatio)) +
    '</div>';
  var idx = Array.isArray(q.indices) ? q.indices : [];
  if (idx.length) {
    h += '<div style="display:flex;gap:16px;flex-wrap:wrap;margin-top:10px;padding-top:8px;' +
      'border-top:1px solid rgba(255,255,255,.07);font-size:12.5px">' +
      idx.map(function (x) {
        var c = _lstChgColor(x && x.chgPct);
        return '<span><span style="color:var(--mut)">' + _lstEsc((x && x.name) || '指数') +
          '</span> <b style="font-variant-numeric:tabular-nums">' +
          (_lstNum(x && x.val) == null ? '—' : _lstNum(x.val).toLocaleString('zh-CN',
            { minimumFractionDigits: 2, maximumFractionDigits: 2 })) +
          '</b> <span style="color:' + c + ';font-weight:800">' + _lstPct(x && x.chgPct, true) +
          '</span></span>';
      }).join('') + '</div>';
  }
  h += '</div>';
  return h;
}
function _lstValuationHtml(q) {
  var h = '<div class="miniCard glass"><h4>公司估值与财务</h4>';
  if (!q) return h + _lstEmpty('估值的数还没送到，稍后再看。') + '</div>';
  h += _lstKv('总市值', _lstMoneyC(q.mktCapC)) +
    _lstKv('流通市值', _lstMoneyC(q.floatCapC)) +
    _lstKv('市盈率（TTM）', _lstNum(q.pe) == null ? '—（眼下算不出来）' : _lstRatio(q.pe) + ' 倍') +
    _lstKv('市净率', _lstNum(q.pb) == null ? '—' : _lstRatio(q.pb) + ' 倍') +
    _lstKv('市销率', _lstNum(q.ps) == null ? '—' : _lstRatio(q.ps) + ' 倍') +
    _lstKv('净资产收益率', _lstPct(q.roePct)) +
    _lstKv('股息率', _lstPct(q.divYieldPct)) +
    _lstKv('资产负债率', _lstPct(q.debtRatioPct)) +
    _lstKv('股权质押比例',
      _lstNum(q.pledgePct) === 0 ? '0.00%（没有质押）' : _lstPct(q.pledgePct)) +
    '</div>';
  return h;
}
function _lstHoldersHtml() {
  var rows = _lstHolders();
  var h = '<div class="miniCard glass" style="margin-top:10px"><h4>前十大股东</h4>';
  if (!rows.length) return h + _lstEmpty('股东名册还没送到，稍后再看。') + '</div>';
  h += '<div style="overflow-x:auto"><table class="tbl"><tr><th>股东</th><th>持股</th>' +
    '<th>占比</th><th>增减</th></tr>' +
    rows.slice(0, 10).map(function (r, i) {
      var chg = _lstNum(r && (r.changeShares != null ? r.changeShares : r.chgShares));
      return '<tr><td>' + (i + 1) + '. ' + _lstEsc((r && r.name) || '—') +
        ((r && r.kind) ? '<br><small style="color:var(--mut)">' + _lstEsc(r.kind)
          + ((r && r.lockNote) ? ' · ' + _lstEsc(r.lockNote) : '') + '</small>' : '') +
        '</td><td style="white-space:nowrap">' + _lstShares(r && r.shares) +
        '</td><td style="white-space:nowrap">' + _lstPct(r && r.pct) +
        '</td><td style="white-space:nowrap;color:' + _lstChgColor(chg) + ';font-weight:700">' +
        _lstSignedShares(chg) + '</td></tr>';
    }).join('') + '</table></div></div>';
  return h;
}
function _lstDisclosuresHtml() {
  var rows = _lstDisclosures();
  var h = '<div class="miniCard glass" style="flex:1 1 320px;min-width:290px"><h4>公告披露</h4>';
  if (!rows.length)
    return h + _lstEmpty('上市以来还没有发过公告，有了会在这里列出来。') + '</div>';
  h += rows.slice(0, 8).map(function (r) {
    return '<div style="font-size:12.5px;line-height:1.7;padding:5px 0;' +
      'border-bottom:1px solid rgba(255,255,255,.06)">' +
      '<span style="color:var(--mut)">' + _lstDate(r && r.day) + '</span> ' +
      ((r && r.kind) ? _lstPill(r.kind, 'gold') + ' ' : '') +
      _lstEsc((r && r.title) || '—') + '</div>';
  }).join('') + '</div>';
  return h;
}
function _lstFlowHtml() {
  var f = _lstFundFlow();
  var trades = _lstBlockTrades();
  var h = '<div class="miniCard glass" style="flex:1 1 320px;min-width:290px">' +
    '<h4>大宗交易与主力资金</h4>';
  if (f) {
    var flowKv = function (label, c) {
      return _lstKv(label, '<span style="color:' + _lstChgColor(c) + '">' +
        _lstSignedMoneyC(c) + '</span>');
    };
    h += flowKv('今日主力净流入', f.mainNetC) +
      flowKv('超大单净流入', f.superLargeNetC) +
      flowKv('大单净流入', f.largeNetC) +
      flowKv('中单净流入', f.mediumNetC) +
      flowKv('小单净流入', f.smallNetC) +
      (f.note ? '<div style="font-size:11.5px;color:var(--mut);line-height:1.7">' + _lstEsc(f.note) + '</div>' : '');
  } else {
    h += _lstEmpty('今天的资金进出还没送到，稍后再看。');
  }
  h += '<h4 style="margin-top:12px">最近的大宗交易</h4>';
  if (!trades.length) {
    h += _lstEmpty('还没有大宗交易记录，有人整笔买卖股份会在这里留痕。');
  } else {
    h += trades.slice(0, 5).map(function (t) {
      return '<div style="font-size:12.5px;line-height:1.7;padding:5px 0;' +
        'border-bottom:1px solid rgba(255,255,255,.06)">' +
        '<span style="color:var(--mut)">' + _lstDate(t && t.day) + '</span> ' +
        _lstPriceC(t && t.priceC) + ' 元 × ' + _lstShares(t && t.qty) +
        '，共 ' + _lstMoneyC(t && (t.amountC != null ? t.amountC : t.amtC)) +
        (_lstNum(t && t.premiumPct) != null
          ? '（' + (_lstNum(t.premiumPct) >= 0 ? '溢价 ' : '折价 ') +
            Math.abs(_lstNum(t.premiumPct)).toFixed(2) + '%）' : '') +
        '<br><small style="color:var(--mut)">买方 ' + _lstEsc((t && t.buyer) || '—') +
        ' · 卖方 ' + _lstEsc((t && t.seller) || '—') + '</small></div>';
    }).join('');
  }
  h += '</div>';
  return h;
}
function _lstCalendarHtml() {
  var rows = _lstCalendar();
  var h = '<div class="miniCard glass" style="flex:1 1 320px;min-width:290px">' +
    '<h4>投资者关系日程</h4>';
  if (!rows.length)
    return h + _lstEmpty('往后一段时间还没有排上投资者活动与披露日程。') + '</div>';
  h += rows.slice(0, 8).map(function (r) {
    return '<div style="font-size:12.5px;line-height:1.7;padding:5px 0;' +
      'border-bottom:1px solid rgba(255,255,255,.06)">' +
      '<span style="color:#F5C86B;font-weight:800">' + _lstDate(r && r.day) + '</span> ' +
      _lstEsc((r && r.title) || '—') +
      ((r && r.kind) ? ' ' + _lstPill(r.kind) : '') + '</div>';
  }).join('') +
    '<div style="font-size:11.5px;color:var(--mut);margin-top:8px;line-height:1.7">' +
    '定期报告与重大事项都要按日子披露，晚了会被交易所问询，股价也跟着受影响。</div></div>';
  return h;
}
function _lstPrepHtml(status) {
  var stage = status && status.stage ? String(status.stage) : '';
  var gaps = status && Array.isArray(status.gaps) ? status.gaps : [];
  var ready = /定价完成|待发行|待上市|可上市/.test(stage) || (!!stage && gaps.length === 0);
  var h = '<div class="miniCard glass" style="border:1px solid rgba(201,162,39,.35)">' +
    '<h4>行无疆餐饮还没有上市</h4>' +
    '<div style="font-size:12.5px;color:var(--mut);line-height:1.8">' +
    '公司股份眼下不在市场上交易，也没有行情可看。' +
    (stage ? '筹备走到「' + _lstEsc(stage) + '」这一步。' : '上市筹备还没走完。') +
    '</div>';
  if (gaps.length) {
    h += '<h4 style="margin-top:12px">离上市还差这些</h4>' +
      gaps.map(function (g) {
        return '<div style="font-size:12.5px;line-height:1.8;padding:3px 0">' +
          '<span style="color:#F5C86B;font-weight:800">·</span> ' + _lstEsc(g) + '</div>';
      }).join('');
  } else if (ready) {
    h += '<div style="font-size:12.5px;line-height:1.8;margin-top:8px">' +
      '该走的都走完了，发行价也定好了。点下面的按钮，就正式发行申购、挂牌上市交易：' +
      '募到的钱进公司账，股份从此在市场上买卖，创始人手里的股份进入锁定期。</div>';
  } else if (!status) {
    h += '<div style="margin-top:8px">' +
      _lstEmpty('筹备走到哪一步，这一页还没收到消息。去「一级市场」页签看看筹备进度。') + '</div>';
  }
  if (ready && typeof capIpoGoListed === 'function') {
    h += '<div style="margin-top:14px"><button class="actBtn" id="lstGoListed" ' +
      'style="min-height:44px;font-size:14px;padding:8px 22px">发行申购并上市交易</button></div>' +
      '<div style="font-size:11.5px;color:var(--mut);margin-top:8px;line-height:1.7">' +
      '上市之后就回不了头：公司要按期披露财报与重大事项，股价涨跌都摆在明面上。</div>';
  } else if (ready) {
    h += '<div style="margin-top:10px">' +
      _lstEmpty('发行申购的通道还没开通，稍后再来点这一按钮。') + '</div>';
  } else {
    h += '<div style="font-size:11.5px;color:var(--mut);margin-top:10px;line-height:1.7">' +
      '筹备的每一步在「一级市场」页签里办，定价完成之后，上市的按钮会出现在这里。</div>';
  }
  h += '<div id="lstPrepMsg" style="font-size:12.5px;font-weight:800;margin-top:8px"></div></div>';
  return h;
}
/* 送转股：资本公积转增与送红股的账、方案填写与实时预览。
 * 预览只改画面不落账；披露预案先确认把摊薄与除权说清。 */
function _lstBonusPreviewHtml(p) {
  if (!p || !p.ok)
    return _lstEsc((p && p.reason) || '填每10股转增、送几股，这里当场算新总股本、你的持股与除权价。');
  return '<b style="color:#F5C86B">方案预览</b><br>' +
    '总股本 ' + _lstShares(p.sharesTotalBefore) + ' → <b>' + _lstShares(p.sharesTotalAfter) + '</b>' +
    '（新增 ' + _lstShares(p.addedShares) + '）<br>' +
    '你的持股 ' + _lstShares(p.founderSharesBefore) + ' → <b>' + _lstShares(p.founderSharesAfter) +
    '</b>，占比 ' + _lstPct(p.founderPct) + ' 不变<br>' +
    '除权参考价 <b>' + _lstPriceC(p.exPriceC) + ' 元</b>（现价 ' + _lstPriceC(p.priceC) +
    ' 元按送转比例下调），总市值不虚增<br>' +
    '你的平均成本 ' + _lstPriceC(p.avgCostBeforeC) + ' 元/股 → <b>' +
    _lstPriceC(p.avgCostAfterC) + ' 元/股</b>（成本合计不变）<br>' +
    '每股收益 ' + _lstPriceC(p.epsBeforeC) + ' 元 → ' + _lstPriceC(p.epsAfterC) + ' 元' +
    (_lstNum(p.bvpsBeforeC) != null
      ? ' · 每股净资产 ' + _lstPriceC(p.bvpsBeforeC) + ' 元 → ' + _lstPriceC(p.bvpsAfterC) + ' 元'
      : ' · 每股净资产暂缺') + '，股数变多同比例摊薄' +
    (p.blockers && p.blockers.length
      ? '<br><span style="color:#FF9D9D">办不了：' + _lstEsc(p.blockers.join('；')) + '</span>' : '') +
    (p.blockReason
      ? '<br><span style="color:#FF9D9D">眼下也不能披露：' + _lstEsc(p.blockReason) + '</span>' : '');
}
function _lstBonusHtml(info) {
  var h = '<div class="miniCard glass" style="margin-top:10px"><h4>送转股</h4>';
  if (!info || !info.listed)
    return h + _lstEmpty('上市之后才能用资本公积转增股本、用未分配利润送红股。') + '</div>';
  h += _lstKv('总股本', _lstShares(info.sharesTotal)) +
    _lstKv('资本公积', _lstMoneyC(info.capitalReserveC) +
      '（每10股最多转增 ' + (_lstNum(info.maxConvPer10) || 0) + ' 股）') +
    _lstKv('未分配利润', _lstNum(info.retainedC) == null
      ? '暂缺（账读不到，送红股先办不了）'
      : _lstMoneyC(info.retainedC) + '（每10股最多送 ' +
        (_lstNum(info.maxBonusPer10) || 0) + ' 股）');
  if (info.plan) {
    h += '<div style="font-size:12.5px;line-height:1.8;margin-top:6px">' +
      '已披露的方案：每10股转增 ' + info.plan.convPer10 + ' 股、送红股 ' +
      info.plan.bonusPer10 + ' 股；股权登记日 ' + _lstEsc(info.plan.recordDateLabel) +
      '，除权日 ' + _lstEsc(info.plan.exDateLabel) +
      '。这一套走完之前不能再发新方案。</div>';
  }
  if (info.hist && info.hist.length) {
    var last = info.hist[0];
    h += _lstKv('最近一次除权', _lstEsc(last.exDateLabel) + ' · 每10股转增 ' +
      last.convPer10 + ' 股、送 ' + last.bonusPer10 + ' 股，总股本增至 ' +
      _lstShares(last.sharesAfter));
  }
  h += '<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-top:10px">' +
    '<label style="font-size:12.5px;font-weight:700">每10股转增 ' +
    '<input id="lstConvPer10" type="number" min="0" max="10" step="0.5" value="0" ' +
    'style="width:80px;min-height:40px;padding:0 8px;background:rgba(255,255,255,.08);' +
    'color:var(--ink);border:1px solid rgba(255,255,255,.14);border-radius:8px"> 股</label>' +
    '<label style="font-size:12.5px;font-weight:700">送红股 ' +
    '<input id="lstBonusPer10" type="number" min="0" max="10" step="0.5" value="0" ' +
    'style="width:80px;min-height:40px;padding:0 8px;background:rgba(255,255,255,.08);' +
    'color:var(--ink);border:1px solid rgba(255,255,255,.14);border-radius:8px"> 股</label>' +
    '<button class="actBtn" id="lstBonusBtn" style="min-height:44px">披露送转股预案</button></div>' +
    '<div id="lstBonusPreview" style="font-size:12.5px;line-height:1.8;margin-top:10px;' +
    'padding:8px 10px;border:1px solid rgba(201,162,39,.35);border-radius:8px">' +
    '填每10股转增、送几股，这里当场算新总股本、你的持股与除权价。</div>' +
    '<div style="font-size:11.5px;color:var(--mut);line-height:1.7;margin-top:8px">' +
    '转增的钱从资本公积出、送红股的钱从未分配利润出，新增股份按面值转入股本，' +
    '公司净资产不增，股数变多后每股收益与每股净资产摊薄、除权价下调；' +
    '全体股东同比例得股，持股比例不变，限售股送转所得仍在限售期内，' +
    '押出去的股份同比例增加、融资本金不变。预案披露后经股东大会审议，约十个交易日后除权；' +
    '停牌或定期报告披露前窗口期不能披露方案。送红股的个人所得税递延到卖股时按持股期限算，' +
    '转增股本不征个人所得税。</div>' +
    '<div id="lstBonusMsg" style="font-size:12.5px;font-weight:800;margin-top:8px"></div></div>';
  return h;
}
function _lstBindBonus(body, st, el, B, d) {
  var box = _lstQ(body, '#lstBonusPreview');
  var convInp = _lstQ(body, '#lstConvPer10');
  var bonusInp = _lstQ(body, '#lstBonusPer10');
  var update = function () {
    if (!box) return;
    var conv = convInp ? parseFloat(convInp.value) : 0;
    var bonus = bonusInp ? parseFloat(bonusInp.value) : 0;
    var p = null;
    if (typeof capListedBonusPreview === 'function'
        && ((isFinite(conv) && conv > 0) || (isFinite(bonus) && bonus > 0))) {
      try { p = capListedBonusPreview(isFinite(conv) ? conv : 0, isFinite(bonus) ? bonus : 0); }
      catch (e) { p = null; }
    }
    box.innerHTML = _lstBonusPreviewHtml(p);
  };
  [convInp, bonusInp].forEach(function (inp) {
    if (inp && inp.addEventListener) {
      inp.addEventListener('input', update);
      inp.addEventListener('change', update);
    }
  });
  update();
  var btn = _lstQ(body, '#lstBonusBtn');
  if (btn && btn.addEventListener) {
    btn.addEventListener('click', function () {
      var conv = convInp ? parseFloat(convInp.value) : 0;
      var bonus = bonusInp ? parseFloat(bonusInp.value) : 0;
      if (!_lstConfirm('确认披露送转股预案？\n每10股转增 ' + (isFinite(conv) ? conv : 0) +
        ' 股、送红股 ' + (isFinite(bonus) ? bonus : 0) +
        ' 股。送转不增净资产，股数变多后每股收益与每股净资产摊薄，除权价下调；' +
        '预案一披露，市场都看着。')) return;
      var r = null;
      try {
        if (typeof capListedBonusPropose === 'function')
          r = capListedBonusPropose(isFinite(conv) ? conv : 0, isFinite(bonus) ? bonus : 0);
      } catch (e) { r = null; }
      var msg = _lstQ(body, '#lstBonusMsg');
      if (!r || !r.ok) {
        var reason = (r && r.reason) || '送转股的通道还没开通，稍后再试';
        if (msg) { msg.textContent = reason; msg.style.color = '#FF9D9D'; }
        _lstToast(reason);
        update();
        return;
      }
      _lstToast(r.reason || '送转股预案已披露');
      capRenderListedMarket(body, st, el, B, d);
    });
  }
}
/* 股份回购注销：方案填写与实时预览、实施进度与逐笔回购。
 * 预览只改画面不落账；披露/实施/结案先确认把规则与后果说清，
 * 退居二线大事须亲手拍板时再确认一次带确认重办。 */
function _lstBuybackInfo() {
  try { if (typeof capListedBuybackInfo === 'function') return capListedBuybackInfo() || null; } catch (e) {}
  return null;
}
function _lstBuybackPreviewHtml(p) {
  if (!p || !p.ok)
    return _lstEsc((p && p.reason) || '填回购金额区间、价格上限与期限，这里当场算预计注销股数与每股收益变化。');
  var a = p.after || {};
  return '<b style="color:#F5C86B">方案预览</b><br>' +
    '金额区间 ' + _lstMoneyC(p.amountLowC) + '–' + _lstMoneyC(p.amountHighC) +
    ' · 股数上限 ' + _lstShares(p.sharesCap) + '（占总股本 ' + _lstPct(p.sharesCapPct) + '）<br>' +
    '价格上限 <b>' + _lstPriceC(p.priceCapC) + ' 元/股</b>（决议前30个交易日均价 ' +
    _lstPriceC(p.avg30C) + ' 元，150% 为 ' + _lstPriceC(p.maxPriceCapC) + ' 元）· 期限 ' +
    p.termMonths + ' 个月到' + _lstEsc(p.expireDateLabel) + '<br>' +
    '按现价与金额上限预计注销约 <b>' + _lstShares(p.estShares) + '</b>（占总股本 ' +
    _lstPct(a.cancelPct) + '），总股本 ' + _lstShares(a.sharesTotalBefore) + ' → ' +
    _lstShares(a.sharesTotalAfter) + '，流通股 ' + _lstShares(a.floatBefore) + ' → ' +
    _lstShares(a.floatAfter) + '<br>' +
    '你的持股 ' + _lstShares(a.founderShares) + ' 不变，占比 ' + _lstPct(a.founderPctBefore) +
    ' → <b>' + _lstPct(a.founderPctAfter) + '</b>（被动上升）<br>' +
    '每股收益 ' + _lstPriceC(a.epsBeforeC) + ' 元 → <b>' + _lstPriceC(a.epsAfterC) + ' 元</b>' +
    (_lstNum(a.bvpsBeforeC) != null
      ? ' · 每股净资产 ' + _lstPriceC(a.bvpsBeforeC) + ' 元 → ' + _lstPriceC(a.bvpsAfterC) + ' 元'
      : ' · 每股净资产暂缺') + '<br>' +
    '实际注销股数以成交价为准，成交价越低注销越多' +
    (p.warnings && p.warnings.length
      ? '<br><span style="color:#F5C86B">注意：' + _lstEsc(p.warnings.join('；')) + '</span>' : '') +
    (p.blockers && p.blockers.length
      ? '<br><span style="color:#FF9D9D">办不了：' + _lstEsc(p.blockers.join('；')) + '</span>' : '') +
    (p.blockReason
      ? '<br><span style="color:#FF9D9D">眼下也不能披露：' + _lstEsc(p.blockReason) + '</span>' : '') +
    (p.gateReason
      ? '<br><span style="color:#FF9D9D">大事那边还没过：' + _lstEsc(p.gateReason) + '</span>' : '');
}
function _lstBuybackExecPreviewHtml(p) {
  if (!p || !p.ok)
    return _lstEsc((p && p.reason) || '填这次回购多少股，这里当场算成交额、费用与注销后的股本。');
  var a = p.after || {};
  return '<b style="color:#F5C86B">这次回购预览</b><br>' +
    '预计 ' + _lstShares(p.shares) + ' × ' + _lstPriceC(p.priceC) + ' 元 = ' +
    _lstMoneyC(p.grossC) + '，佣金 ' + _lstMoneyC(p.commissionC) + '、过户费 ' +
    _lstMoneyC(p.transferC) + '，公司现金共划出 <b>' + _lstMoneyC(p.totalC) + '</b><br>' +
    '今日成交量 ' + _lstShares(p.todayVolume) + '，25% 上限 ' + _lstShares(p.todayCapShares) +
    '，今日已回购 ' + _lstShares(p.todayBoughtShares) + '，还能买 ' +
    _lstShares(p.todayRemainShares) + '<br>' +
    '注销后总股本 ' + _lstShares(a.sharesTotalBefore) + ' → ' + _lstShares(a.sharesTotalAfter) +
    '，你的占比 ' + _lstPct(a.founderPctBefore) + ' → ' + _lstPct(a.founderPctAfter) +
    '，每股收益 ' + _lstPriceC(a.epsBeforeC) + ' 元 → ' + _lstPriceC(a.epsAfterC) + ' 元' +
    (p.blockers && p.blockers.length
      ? '<br><span style="color:#FF9D9D">办不了：' + _lstEsc(p.blockers.join('；')) + '</span>' : '') +
    (p.gateReason
      ? '<br><span style="color:#FF9D9D">大事那边还没过：' + _lstEsc(p.gateReason) + '</span>' : '');
}
function _lstBuybackHtml(info) {
  var h = '<div class="miniCard glass" style="margin-top:10px"><h4>股份回购注销</h4>';
  if (!info || !info.listed)
    return h + _lstEmpty('上市之后公司才能拿自有资金在市场上回购股份并注销。') + '</div>';
  h += _lstKv('总股本 / 流通股', _lstShares(info.sharesTotal) + ' / ' + _lstShares(info.sharesFloat)) +
    _lstKv('公司现金', _lstMoneyC(info.cashC)) +
    _lstKv('你的持股', _lstShares(info.founderShares) + '（' + _lstPct(info.founderPct) + '，回购注销后股数不变、占比被动上升）') +
    _lstKv('决议前30个交易日均价', _lstNum(info.avg30C) > 0
      ? _lstPriceC(info.avg30C) + ' 元（价格上限最高 ' + _lstPriceC(info.maxPriceCapC) + ' 元）'
      : '交易日还不够30个，均价暂算不出来');
  var inpStyle = 'style="width:96px;min-height:40px;padding:0 8px;background:rgba(255,255,255,.08);' +
    'color:var(--ink);border:1px solid rgba(255,255,255,.14);border-radius:8px"';
  if (info.plan) {
    var plan = info.plan;
    var pct = Math.max(0, Math.min(100, _lstNum(plan.progressPct) || 0));
    h += '<div style="font-size:12.5px;line-height:1.8;margin-top:6px">' +
      '已披露的方案：金额 ' + _lstMoneyC(plan.amountLowC) + '–' + _lstMoneyC(plan.amountHighC) +
      '，股数上限 ' + _lstShares(plan.sharesCap) + '，价格上限 ' + _lstPriceC(plan.priceCapC) +
      ' 元/股，期限到' + _lstEsc(plan.expireDateLabel) + '，回购股份全部注销。</div>' +
      '<div style="margin-top:8px"><div style="display:flex;justify-content:space-between;' +
      'font-size:12px;color:var(--mut)"><span>实施进度（按金额上限）</span><span>' +
      _lstPct(plan.progressPct) + '</span></div>' +
      '<div style="height:10px;border-radius:99px;background:rgba(255,255,255,.10);margin-top:4px">' +
      '<div style="height:10px;border-radius:99px;background:#e8c15a;width:' + pct + '%"></div></div></div>' +
      _lstKv('累计回购注销', _lstShares(plan.cumShares) + ' · ' + _lstMoneyC(plan.cumGrossC) +
        '（下限的 ' + _lstPct(plan.lowProgressPct) + '，均价 ' + _lstPriceC(plan.avgPriceC) + ' 元）') +
      _lstKv('还剩', '金额 ' + _lstMoneyC(plan.remainAmountC) + ' · 股数 ' + _lstShares(plan.remainShares)) +
      _lstKv('今日可回购', info.canExecute
        ? '今日成交量 ' + _lstShares(info.todayVolume) + '，25% 上限 ' + _lstShares(info.todayCapShares) +
          '，已回购 ' + _lstShares(info.todayBoughtShares) + '，还能买 ' + _lstShares(info.todayRemainShares)
        : _lstEsc(info.execBlockReason || '眼下不能实施'));
    if (plan.execs && plan.execs.length) {
      h += '<div style="font-size:12px;color:var(--mut);line-height:1.8;margin-top:6px">最近回购：' +
        plan.execs.slice(0, 3).map(function (x) {
          return _lstEsc(x.dateLabel) + ' ' + _lstShares(x.shares) + ' × ' + _lstPriceC(x.priceC) + ' 元';
        }).join('；') + '</div>';
    }
    h += '<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-top:10px">' +
      '<label style="font-size:12.5px;font-weight:700">这次回购 ' +
      '<input id="lstBuybackShares" type="number" min="100" step="100" value="10000" ' + inpStyle +
      '> 股</label>' +
      '<button class="actBtn" id="lstBuybackExecBtn" style="min-height:44px">今日回购并注销</button>' +
      (plan.reachedLow
        ? '<button class="actBtn blue" id="lstBuybackFinishBtn" style="min-height:44px">实施完毕结案</button>'
        : '') +
      '</div>' +
      '<div id="lstBuybackExecPreview" style="font-size:12.5px;line-height:1.8;margin-top:10px;' +
      'padding:8px 10px;border:1px solid rgba(201,162,39,.35);border-radius:8px">' +
      '填这次回购多少股，这里当场算成交额、费用与注销后的股本。</div>';
  } else {
    var sg = info.suggest || {};
    var lowWan = Math.max(0, Math.round((_lstNum(sg.amountLowC) || 0) / 1000000));
    var highWan = Math.max(0, Math.round((_lstNum(sg.amountHighC) || 0) / 1000000));
    var capYuan = _lstNum(sg.priceCapC) > 0 ? (_lstNum(sg.priceCapC) / 100).toFixed(2) : '';
    h += '<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-top:10px">' +
      '<label style="font-size:12.5px;font-weight:700">金额下限 ' +
      '<input id="lstBuybackLowWan" type="number" min="0" step="100" value="' + lowWan + '" ' + inpStyle +
      '> 万元</label>' +
      '<label style="font-size:12.5px;font-weight:700">上限 ' +
      '<input id="lstBuybackHighWan" type="number" min="0" step="100" value="' + highWan + '" ' + inpStyle +
      '> 万元</label>' +
      '<label style="font-size:12.5px;font-weight:700">价格上限 ' +
      '<input id="lstBuybackPriceCap" type="number" min="0" step="0.01" value="' + capYuan + '" ' + inpStyle +
      '> 元/股</label>' +
      '<label style="font-size:12.5px;font-weight:700">期限 ' +
      '<input id="lstBuybackTerm" type="number" min="1" max="12" step="1" value="12" ' + inpStyle +
      '> 个月</label>' +
      '<label style="font-size:12.5px;font-weight:700">股数上限 ' +
      '<input id="lstBuybackSharesCapWan" type="number" min="0" step="1" value="" placeholder="按金额测算" ' + inpStyle +
      '> 万股</label>' +
      '<button class="actBtn" id="lstBuybackBtn" style="min-height:44px">披露回购方案</button></div>' +
      '<div id="lstBuybackPreview" style="font-size:12.5px;line-height:1.8;margin-top:10px;' +
      'padding:8px 10px;border:1px solid rgba(201,162,39,.35);border-radius:8px">' +
      '填回购金额区间、价格上限与期限，这里当场算预计注销股数与每股收益变化。</div>';
  }
  if (info.hist && info.hist.length) {
    var last = info.hist[0];
    h += _lstKv('最近一次回购', _lstEsc(last.endDateLabel) + ' · ' + _lstEsc(last.status) +
      '，累计注销 ' + _lstShares(last.cumShares) + ' · ' + _lstMoneyC(last.cumGrossC));
  }
  h += '<div style="font-size:11.5px;color:var(--mut);line-height:1.7;margin-top:8px">' +
    '回购要用公司自有资金，买回来的股份注销、总股本与流通股真减，注册资本相应减少；' +
    '价格上限不高于董事会决议前30个交易日均价的150%，期限不超过12个月，' +
    '集中竞价每日回购不超过当日成交量25%，成交价不超价格上限与当日涨停价，' +
    '停牌与定期报告披露前窗口期不披露、不实施。你的股数与成本不动，占比被动上升；' +
    '每股收益随股本减少摊厚，每股净资产要看买价与净资产谁高，买贵了反而摊薄。</div>' +
    '<div id="lstBuybackMsg" style="font-size:12.5px;font-weight:800;margin-top:8px"></div></div>';
  return h;
}
function _lstBindBuyback(body, st, el, B, d) {
  var msg = _lstQ(body, '#lstBuybackMsg');
  var showMsg = function (text, ok) {
    if (msg) { msg.textContent = text; msg.style.color = ok ? '#7BC98F' : '#FF9D9D'; }
    _lstToast(text);
  };
  var readPlanInput = function () {
    var lowWan = parseFloat((_lstQ(body, '#lstBuybackLowWan') || {}).value);
    var highWan = parseFloat((_lstQ(body, '#lstBuybackHighWan') || {}).value);
    var capYuan = parseFloat((_lstQ(body, '#lstBuybackPriceCap') || {}).value);
    var term = parseFloat((_lstQ(body, '#lstBuybackTerm') || {}).value);
    var capWan = parseFloat((_lstQ(body, '#lstBuybackSharesCapWan') || {}).value);
    var input = {
      amountLowC: isFinite(lowWan) ? Math.round(lowWan * 1000000) : NaN,
      amountHighC: isFinite(highWan) ? Math.round(highWan * 1000000) : NaN,
      termMonths: isFinite(term) ? term : NaN
    };
    if (isFinite(capYuan) && capYuan > 0) input.priceCapC = Math.round(capYuan * 100);
    if (isFinite(capWan) && capWan > 0) input.sharesCap = Math.round(capWan * 10000);
    return input;
  };
  var planBox = _lstQ(body, '#lstBuybackPreview');
  var updatePlan = function () {
    if (!planBox) return;
    var p = null;
    if (typeof capListedBuybackPreview === 'function') {
      try { p = capListedBuybackPreview(readPlanInput()); } catch (e) { p = null; }
    }
    planBox.innerHTML = _lstBuybackPreviewHtml(p);
  };
  ['#lstBuybackLowWan', '#lstBuybackHighWan', '#lstBuybackPriceCap',
   '#lstBuybackTerm', '#lstBuybackSharesCapWan'].forEach(function (sel) {
    var inp = _lstQ(body, sel);
    if (inp && inp.addEventListener) {
      inp.addEventListener('input', updatePlan);
      inp.addEventListener('change', updatePlan);
    }
  });
  updatePlan();
  var planBtn = _lstQ(body, '#lstBuybackBtn');
  if (planBtn && planBtn.addEventListener) {
    planBtn.addEventListener('click', function () {
      var input = readPlanInput();
      if (!_lstConfirm('确认经董事会审议并披露回购方案？\n金额 ' +
        _lstMoneyC(input.amountLowC) + '–' + _lstMoneyC(input.amountHighC) +
        '，回购股份全部注销。方案一披露，市场都看着，披露了不能随意改。')) return;
      var run = function (opts) {
        try {
          if (typeof capListedBuybackPropose === 'function')
            return capListedBuybackPropose(input, opts);
        } catch (e) {}
        return null;
      };
      var r = run(null);
      if (r && !r.ok && r.needFounderConfirm
          && _lstConfirm((r.reason || '这件大事得等老板亲自拍板。') +
            '\n\n你确认亲手拍板办这件事吗？'))
        r = run({ founderConfirmed: true });
      if (!r || !r.ok) {
        showMsg((r && r.reason) || '回购的通道还没开通，稍后再试', false);
        updatePlan();
        return;
      }
      _lstToast(r.reason || '回购方案已披露');
      capRenderListedMarket(body, st, el, B, d);
    });
  }
  var sharesInp = _lstQ(body, '#lstBuybackShares');
  var execBox = _lstQ(body, '#lstBuybackExecPreview');
  var updateExec = function () {
    if (!execBox) return;
    var shares = sharesInp ? parseFloat(sharesInp.value) : 0;
    var p = null;
    if (typeof capListedBuybackExecPreview === 'function') {
      try { p = capListedBuybackExecPreview(isFinite(shares) ? shares : 0); }
      catch (e) { p = null; }
    }
    execBox.innerHTML = _lstBuybackExecPreviewHtml(p);
  };
  if (sharesInp && sharesInp.addEventListener) {
    sharesInp.addEventListener('input', updateExec);
    sharesInp.addEventListener('change', updateExec);
  }
  updateExec();
  var execBtn = _lstQ(body, '#lstBuybackExecBtn');
  if (execBtn && execBtn.addEventListener) {
    execBtn.addEventListener('click', function () {
      var shares = sharesInp ? parseFloat(sharesInp.value) : 0;
      if (!_lstConfirm('确认今日在市场上回购 ' +
        _lstShares(isFinite(shares) ? shares : 0) +
        ' 并注销？\n回购款从公司现金划出，总股本与流通股同步减少，这一步回不了头。')) return;
      var run = function (opts) {
        try {
          if (typeof capListedBuybackExecute === 'function')
            return capListedBuybackExecute(isFinite(shares) ? shares : 0, opts);
        } catch (e) {}
        return null;
      };
      var r = run(null);
      if (r && !r.ok && r.needFounderConfirm
          && _lstConfirm((r.reason || '这件大事得等老板亲自拍板。') +
            '\n\n你确认亲手拍板办这件事吗？'))
        r = run({ founderConfirmed: true });
      if (!r || !r.ok) {
        showMsg((r && r.reason) || '回购的通道还没开通，稍后再试', false);
        updateExec();
        return;
      }
      _lstToast(r.reason || '回购并注销完成');
      capRenderListedMarket(body, st, el, B, d);
    });
  }
  var finishBtn = _lstQ(body, '#lstBuybackFinishBtn');
  if (finishBtn && finishBtn.addEventListener) {
    finishBtn.addEventListener('click', function () {
      if (!_lstConfirm('确认回购实施完毕并公告结案？\n结案后这一套方案就走完了，之后可以再披露新方案。')) return;
      var r = null;
      try {
        if (typeof capListedBuybackFinish === 'function') r = capListedBuybackFinish();
      } catch (e) { r = null; }
      if (!r || !r.ok) {
        showMsg((r && r.reason) || '回购的通道还没开通，稍后再试', false);
        return;
      }
      _lstToast(r.reason || '回购实施完毕');
      capRenderListedMarket(body, st, el, B, d);
    });
  }
}
/* 定向增发：方案填写与实时预览、实施进度与发行缴款。
 * 预览只改画面不落账；披露/发行/终止先确认把规则与后果说清，
 * 退居二线大事须亲手拍板时再确认一次带确认重办。 */
function _lstPlacementInfo() {
  try { if (typeof capListedPlacementInfo === 'function') return capListedPlacementInfo() || null; } catch (e) {}
  return null;
}
function _lstPlacementPreviewHtml(p) {
  if (!p || !p.ok)
    return _lstEsc((p && p.reason) || '填发行股数、发行价与募资用途，这里当场算预计募资、摊薄后占比与每股收益变化。');
  var a = p.after || {};
  return '<b style="color:#F5C86B">方案预览</b><br>' +
    '向' + _lstEsc(p.subscriberType) + '发行 <b>' + _lstShares(p.shares) + '</b>（占发行前总股本 ' +
    _lstPct(a.newSharesPct) + '，上限30%），发行价 <b>' + _lstPriceC(p.priceC) +
    ' 元/股</b>（定价基准日前20个交易日均价 ' + _lstPriceC(p.avg20C) +
    ' 元，80% 底线 ' + _lstPriceC(p.floorPriceC) + ' 元）<br>' +
    '募资总额 ' + _lstMoneyC(p.grossC) + '，扣承销保荐费 ' + _lstMoneyC(p.feeC) +
    '，募资净额 <b>' + _lstMoneyC(p.netYuan * 100) + '</b> 进公司现金（' +
    _lstMoneyC(a.cashBeforeC) + ' → ' + _lstMoneyC(a.cashAfterC) + '），用途：' +
    _lstEsc(p.purpose) + '<br>' +
    '总股本 ' + _lstShares(a.sharesTotalBefore) + ' → ' + _lstShares(a.sharesTotalAfter) +
    '，新增股份限售、流通股暂不增（' + _lstShares(a.floatBefore) + '）<br>' +
    '你的持股 ' + _lstShares(a.founderSharesBefore) + ' → ' + _lstShares(a.founderSharesAfter) +
    '，占比 ' + _lstPct(a.founderPctBefore) + ' → <b>' + _lstPct(a.founderPctAfter) + '</b>' +
    (p.founderShares > 0
      ? '（你认购 ' + _lstShares(p.founderShares) + '，认购款 ' + _lstMoneyC(p.founderPayC) +
        ' 从个人账户出，限售18个月）'
      : '（被摊薄）') + '<br>' +
    '每股收益 ' + _lstPriceC(a.epsBeforeC) + ' 元 → <b>' + _lstPriceC(a.epsAfterC) + ' 元</b>' +
    (_lstNum(a.bvpsBeforeC) != null
      ? ' · 每股净资产 ' + _lstPriceC(a.bvpsBeforeC) + ' 元 → ' + _lstPriceC(a.bvpsAfterC) + ' 元'
      : ' · 每股净资产暂缺') +
    (p.warnings && p.warnings.length
      ? '<br><span style="color:#F5C86B">注意：' + _lstEsc(p.warnings.join('；')) + '</span>' : '') +
    (p.blockers && p.blockers.length
      ? '<br><span style="color:#FF9D9D">办不了：' + _lstEsc(p.blockers.join('；')) + '</span>' : '') +
    (p.blockReason
      ? '<br><span style="color:#FF9D9D">眼下也不能披露：' + _lstEsc(p.blockReason) + '</span>' : '') +
    (p.gateReason
      ? '<br><span style="color:#FF9D9D">大事那边还没过：' + _lstEsc(p.gateReason) + '</span>' : '');
}
function _lstPlacementHtml(info) {
  var h = '<div class="miniCard glass" style="margin-top:10px"><h4>定向增发</h4>';
  if (!info || !info.listed)
    return h + _lstEmpty('上市之后公司才能向机构与战略投资者定向增发股份募资。') + '</div>';
  h += _lstKv('总股本 / 流通股', _lstShares(info.sharesTotal) + ' / ' + _lstShares(info.sharesFloat) +
      (_lstNum(info.lockedShares) > 0 ? '（定增限售中 ' + _lstShares(info.lockedShares) + '）' : '')) +
    _lstKv('公司现金', _lstMoneyC(info.cashC)) +
    _lstKv('你的持股', _lstShares(info.founderShares) + '（' + _lstPct(info.founderPct) +
      '，定增后占比会被摊薄，认购一部分可稳住）') +
    _lstKv('个人账户', _lstMoneyC(info.bankC) + '（你认购的钱从这里出，不动公司账）') +
    _lstKv('定价基准日前20个交易日均价', _lstNum(info.avg20C) > 0
      ? _lstPriceC(info.avg20C) + ' 元（发行价底线 ' + _lstPriceC(info.floorPriceC) +
        ' 元，最多发行 ' + _lstShares(info.maxShares) + '）'
      : '交易日还不够20个，均价暂算不出来');
  var inpStyle = 'style="width:96px;min-height:40px;padding:0 8px;background:rgba(255,255,255,.08);' +
    'color:var(--ink);border:1px solid rgba(255,255,255,.14);border-radius:8px"';
  if (info.plan) {
    var plan = info.plan;
    h += '<div style="font-size:12.5px;line-height:1.8;margin-top:6px">' +
      '已披露的方案：向' + _lstEsc(plan.subscriberType) + '发行 ' + _lstShares(plan.shares) +
      ' × ' + _lstPriceC(plan.priceC) + ' 元，募资总额 ' + _lstMoneyC(plan.grossC) +
      '，用途：' + _lstEsc(plan.purpose) +
      (plan.founderShares > 0 ? '，你认购 ' + _lstShares(plan.founderShares) : '') +
      '。</div>' +
      _lstKv('实施进度', _lstEsc(plan.stage) + '（' + _lstEsc(plan.issueFromDateLabel) +
        '起可发行缴款，批文到' + _lstEsc(plan.expireDateLabel) + '）') +
      _lstKv('眼下能不能发行', info.canExecute
        ? '可以发行缴款，募资净额 ' + _lstMoneyC(plan.netC) + ' 将进公司现金'
        : _lstEsc(info.execBlockReason || '眼下不能发行'));
    h += '<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-top:10px">' +
      '<button class="actBtn" id="lstPlacementExecBtn" style="min-height:44px">发行缴款</button>' +
      '<button class="actBtn blue" id="lstPlacementCancelBtn" style="min-height:44px">终止方案</button>' +
      '</div>' +
      '<div id="lstPlacementExecPreview" style="font-size:12.5px;line-height:1.8;margin-top:10px;' +
      'padding:8px 10px;border:1px solid rgba(201,162,39,.35);border-radius:8px">' +
      '发行前这里当场算募资净额、摊薄后占比与每股收益变化。</div>';
  } else {
    var sg = info.suggest || {};
    var sharesWan = Math.max(0, Math.round((_lstNum(sg.shares) || 0) / 10000));
    var priceYuan = _lstNum(sg.priceC) > 0 ? (_lstNum(sg.priceC) / 100).toFixed(2) : '';
    var purposeOpts = (info.purposes || []).map(function (x) {
      return '<option value="' + _lstEsc(x) + '"' + (x === sg.purpose ? ' selected' : '') +
        '>' + _lstEsc(x) + '</option>';
    }).join('');
    var subOpts = (info.subscribers || []).map(function (x) {
      return '<option value="' + _lstEsc(x) + '"' + (x === sg.subscriberType ? ' selected' : '') +
        '>' + _lstEsc(x) + '</option>';
    }).join('');
    h += '<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-top:10px">' +
      '<label style="font-size:12.5px;font-weight:700">发行 ' +
      '<input id="lstPlacementSharesWan" type="number" min="0" step="10" value="' + sharesWan + '" ' + inpStyle +
      '> 万股</label>' +
      '<label style="font-size:12.5px;font-weight:700">发行价 ' +
      '<input id="lstPlacementPrice" type="number" min="0" step="0.01" value="' + priceYuan + '" ' + inpStyle +
      '> 元/股</label>' +
      '<label style="font-size:12.5px;font-weight:700">你认购 ' +
      '<input id="lstPlacementFounderWan" type="number" min="0" step="10" value="0" ' + inpStyle +
      '> 万股</label>' +
      '<label style="font-size:12.5px;font-weight:700">发行对象 ' +
      '<select id="lstPlacementSubscriber" ' + inpStyle + '>' + subOpts + '</select></label>' +
      '<label style="font-size:12.5px;font-weight:700">募资用途 ' +
      '<select id="lstPlacementPurpose" ' + inpStyle + '>' + purposeOpts + '</select></label>' +
      '<button class="actBtn" id="lstPlacementBtn" style="min-height:44px">披露定增预案</button></div>' +
      '<div id="lstPlacementPreview" style="font-size:12.5px;line-height:1.8;margin-top:10px;' +
      'padding:8px 10px;border:1px solid rgba(201,162,39,.35);border-radius:8px">' +
      '填发行股数、发行价与募资用途，这里当场算预计募资、摊薄后占比与每股收益变化。</div>';
  }
  if (info.locks && info.locks.length) {
    h += '<div style="font-size:12px;color:var(--mut);line-height:1.8;margin-top:6px">限售批次：' +
      info.locks.map(function (x) {
        return _lstEsc(x.holder) + ' ' + _lstShares(x.shares) + '（' +
          (x.released ? '已解禁上市流通' : _lstEsc(x.unlockDateLabel) + '解禁') + '）';
      }).join('；') + '</div>';
  }
  if (info.hist && info.hist.length) {
    var last = info.hist[0];
    h += _lstKv('最近一次定增', _lstEsc(last.endDateLabel) + ' · ' + _lstEsc(last.status) +
      '，发行 ' + _lstShares(last.shares) + ' × ' + _lstPriceC(last.priceC) + ' 元' +
      (last.status === '发行完成' ? '，募资净额 ' + _lstMoneyC(last.netYuan * 100) +
        ' 用于' + _lstEsc(last.purpose) : ''));
  }
  h += '<div style="font-size:11.5px;color:var(--mut);line-height:1.7;margin-top:8px">' +
    '发行价不低于定价基准日前20个交易日均价的80%，发行股数不超过发行前总股本30%，' +
    '募资扣承销保荐费后进公司现金，新增股份限售（机构与战略投资者6个月、你认购的18个月），' +
    '限售期内不上市流通；停牌与定期报告披露前窗口期不披露预案、不实施发行。' +
    '你的占比会被摊薄，每股收益随股数变多摊薄，募资到账后扩店、偿债都读这本现金账。</div>' +
    '<div id="lstPlacementMsg" style="font-size:12.5px;font-weight:800;margin-top:8px"></div></div>';
  return h;
}
function _lstBindPlacement(body, st, el, B, d) {
  var msg = _lstQ(body, '#lstPlacementMsg');
  var showMsg = function (text, ok) {
    if (msg) { msg.textContent = text; msg.style.color = ok ? '#7BC98F' : '#FF9D9D'; }
    _lstToast(text);
  };
  var readInput = function () {
    var sharesWan = parseFloat((_lstQ(body, '#lstPlacementSharesWan') || {}).value);
    var priceYuan = parseFloat((_lstQ(body, '#lstPlacementPrice') || {}).value);
    var founderWan = parseFloat((_lstQ(body, '#lstPlacementFounderWan') || {}).value);
    var input = {
      shares: isFinite(sharesWan) ? Math.round(sharesWan * 10000) : NaN,
      founderShares: isFinite(founderWan) ? Math.round(founderWan * 10000) : NaN,
      purpose: (_lstQ(body, '#lstPlacementPurpose') || {}).value,
      subscriberType: (_lstQ(body, '#lstPlacementSubscriber') || {}).value
    };
    if (isFinite(priceYuan) && priceYuan > 0) input.priceC = Math.round(priceYuan * 100);
    return input;
  };
  var planBox = _lstQ(body, '#lstPlacementPreview');
  var updatePlan = function () {
    if (!planBox) return;
    var p = null;
    if (typeof capListedPlacementPreview === 'function') {
      try { p = capListedPlacementPreview(readInput()); } catch (e) { p = null; }
    }
    planBox.innerHTML = _lstPlacementPreviewHtml(p);
  };
  ['#lstPlacementSharesWan', '#lstPlacementPrice', '#lstPlacementFounderWan',
   '#lstPlacementPurpose', '#lstPlacementSubscriber'].forEach(function (sel) {
    var inp = _lstQ(body, sel);
    if (inp && inp.addEventListener) {
      inp.addEventListener('input', updatePlan);
      inp.addEventListener('change', updatePlan);
    }
  });
  updatePlan();
  var planBtn = _lstQ(body, '#lstPlacementBtn');
  if (planBtn && planBtn.addEventListener) {
    planBtn.addEventListener('click', function () {
      var input = readInput();
      if (!_lstConfirm('确认经董事会审议并披露定向增发预案？\n发行 ' +
        _lstShares(isFinite(input.shares) ? input.shares : 0) + '，募资用途：' +
        (input.purpose || '') + '。预案一披露，市场先按摊薄定价，披露了不能随意改。')) return;
      var run = function (opts) {
        try {
          if (typeof capListedPlacementPropose === 'function')
            return capListedPlacementPropose(input, opts);
        } catch (e) {}
        return null;
      };
      var r = run(null);
      if (r && !r.ok && r.needFounderConfirm
          && _lstConfirm((r.reason || '这件大事得等老板亲自拍板。') +
            '\n\n你确认亲手拍板办这件事吗？'))
        r = run({ founderConfirmed: true });
      if (!r || !r.ok) {
        showMsg((r && r.reason) || '定向增发的通道还没开通，稍后再试', false);
        updatePlan();
        return;
      }
      _lstToast(r.reason || '定向增发预案已披露');
      capRenderListedMarket(body, st, el, B, d);
    });
  }
  var execBox = _lstQ(body, '#lstPlacementExecPreview');
  if (execBox && typeof capListedPlacementExecPreview === 'function') {
    var ep = null;
    try { ep = capListedPlacementExecPreview(); } catch (e) { ep = null; }
    execBox.innerHTML = ep && ep.ok ? _lstPlacementPreviewHtml(ep)
      : _lstEsc((ep && ep.reason) || '发行前这里当场算募资净额、摊薄后占比与每股收益变化。');
  }
  var execBtn = _lstQ(body, '#lstPlacementExecBtn');
  if (execBtn && execBtn.addEventListener) {
    execBtn.addEventListener('click', function () {
      if (!_lstConfirm('确认发行缴款？\n募资净额进公司现金，总股本真增，新增股份进入限售期，' +
        '你的占比会被摊薄，这一步回不了头。')) return;
      var run = function (opts) {
        try {
          if (typeof capListedPlacementExecute === 'function')
            return capListedPlacementExecute(opts);
        } catch (e) {}
        return null;
      };
      var r = run(null);
      if (r && !r.ok && r.needFounderConfirm
          && _lstConfirm((r.reason || '这件大事得等老板亲自拍板。') +
            '\n\n你确认亲手拍板办这件事吗？'))
        r = run({ founderConfirmed: true });
      if (!r || !r.ok) {
        showMsg((r && r.reason) || '定向增发的通道还没开通，稍后再试', false);
        return;
      }
      _lstToast(r.reason || '定向增发发行完成');
      capRenderListedMarket(body, st, el, B, d);
    });
  }
  var cancelBtn = _lstQ(body, '#lstPlacementCancelBtn');
  if (cancelBtn && cancelBtn.addEventListener) {
    cancelBtn.addEventListener('click', function () {
      if (!_lstConfirm('确认终止这套定向增发方案并公告？\n终止后总股本与现金一分不动，之后可以再披露新方案。')) return;
      var r = null;
      try {
        if (typeof capListedPlacementCancel === 'function') r = capListedPlacementCancel();
      } catch (e) { r = null; }
      if (!r || !r.ok) {
        showMsg((r && r.reason) || '定向增发的通道还没开通，稍后再试', false);
        return;
      }
      _lstToast(r.reason || '定向增发方案已终止');
      capRenderListedMarket(body, st, el, B, d);
    });
  }
}
/* 可转换公司债券：方案填写与实时预览、实施进度、转股/强赎/回售。
 * 预览只改画面不落账；披露/发行/强赎先确认把规则与后果说清，
 * 退居二线大事须亲手拍板时再确认一次带确认重办。 */
function _lstCbInfo() {
  try { if (typeof capListedCbInfo === 'function') return capListedCbInfo() || null; } catch (e) {}
  return null;
}
function _lstCbRatesTxt(rates) {
  return (rates || []).map(function (r, i) {
    return '第' + (i + 1) + '年' + Number(r).toFixed(2) + '%';
  }).join('、');
}
function _lstCbPreviewHtml(p) {
  if (!p || !p.ok)
    return _lstEsc((p && p.reason) || '填发行规模、期限、转股价格与募资用途，这里当场算预计募资、全部转股后的摊薄占比与每股收益变化。');
  var a = p.after || {};
  return '<b style="color:#F5C86B">方案预览</b><br>' +
    '发行 ' + _lstEsc(p.termYears) + ' 年期可转债 <b>' + _lstMoneyC(p.grossC) +
    '</b>（未转股余额上限为发行前总市值的30%，最多 ' +
    _lstMoneyC(Math.max(0, p.maxAmountYuan || 0) * 100) + '），票面利率逐年递增：' +
    _lstEsc(_lstCbRatesTxt(p.ratesPct)) + '，每年付息、到期按面值加最后一期利息兑付<br>' +
    '初始转股价 <b>' + _lstPriceC(p.convPriceC) + ' 元/股</b>（不低于募集说明书公告日前20个交易日均价 ' +
    _lstPriceC(p.avg20C) + ' 元与前1个交易日均价 ' + _lstPriceC(p.avg1C) +
    ' 元中的较高者 ' + _lstPriceC(p.floorC) + ' 元）' +
    (p.convAdjusted ? '（预案转股价 ' + _lstPriceC(p.planConvPriceC) +
      ' 元低于发行时下限，已上调到下限）' : '') + '<br>' +
    '募资扣承销保荐费 ' + _lstMoneyC(p.feeC) + ' 后净额 <b>' +
    _lstMoneyC(p.netYuan * 100) + '</b> 进公司现金（' + _lstMoneyC(a.cashBeforeC) +
    ' → ' + _lstMoneyC(a.cashAfterC) + '），用途：' + _lstEsc(p.purpose) +
    '；面值记公司负债（' + _lstMoneyC(a.liabBeforeC) + ' → ' +
    _lstMoneyC(a.liabAfterC) + '），净资产不虚增<br>' +
    '主体与债项信用等级 AA-，控股股东提供连带责任保证担保。发行结束满6个月后可转股，' +
    '全部转股新增 ' + _lstShares(a.convSharesIfAll) + ' 股上市流通，总股本 ' +
    _lstShares(a.sharesTotalBefore) + ' → ' + _lstShares(a.sharesTotalAfterIfAll) + '<br>' +
    '你的持股 ' + _lstShares(a.founderShares) + ' 股不动，占比 ' +
    _lstPct(a.founderPctBefore) + ' → <b>' + _lstPct(a.founderPctAfterIfAll) +
    '</b>（被摊薄）；每股收益 ' + _lstPriceC(a.epsBeforeC) + ' 元 → <b>' +
    _lstPriceC(a.epsAfterIfAllC) + ' 元</b>' +
    (p.warnings && p.warnings.length
      ? '<br><span style="color:#F5C86B">注意：' + _lstEsc(p.warnings.join('；')) + '</span>' : '') +
    (p.blockers && p.blockers.length
      ? '<br><span style="color:#FF9D9D">办不了：' + _lstEsc(p.blockers.join('；')) + '</span>' : '') +
    (p.blockReason
      ? '<br><span style="color:#FF9D9D">眼下也不能披露：' + _lstEsc(p.blockReason) + '</span>' : '') +
    (p.gateReason
      ? '<br><span style="color:#FF9D9D">大事那边还没过：' + _lstEsc(p.gateReason) + '</span>' : '');
}
function _lstCbHtml(info) {
  var h = '<div class="miniCard glass" style="margin-top:10px"><h4>可转换公司债券</h4>';
  if (!info || !info.listed)
    return h + _lstEmpty('上市之后公司才能发行可转换公司债券募资，持有人将来可以把债券转成股份。') + '</div>';
  h += _lstKv('总股本 / 流通股', _lstShares(info.sharesTotal) + ' / ' + _lstShares(info.sharesFloat)) +
    _lstKv('公司现金', _lstMoneyC(info.cashC)) +
    _lstKv('你的持股', _lstShares(info.founderShares) + '（' + _lstPct(info.founderPct) +
      '，转股后占比会被摊薄）') +
    _lstKv('转股价下限', _lstNum(info.floorC) > 0
      ? _lstPriceC(info.floorC) + ' 元（募集说明书公告日前20个交易日均价 ' +
        _lstPriceC(info.avg20C) + ' 元与前1个交易日均价 ' + _lstPriceC(info.avg1C) +
        ' 元中的较高者，最多发行 ' + _lstMoneyC(Math.max(0, info.maxAmountYuan || 0) * 100) + '）'
      : '交易日还不够20个，均价暂算不出来');
  var inpStyle = 'style="width:96px;min-height:40px;padding:0 8px;background:rgba(255,255,255,.08);' +
    'color:var(--ink);border:1px solid rgba(255,255,255,.14);border-radius:8px"';
  if (info.bond) {
    var b = info.bond;
    h += _lstKv('存续债券', _lstEsc(b.status) + ' · 未转股面值 ' + _lstMoneyC(b.faceC) +
        '（发行 ' + _lstMoneyC(b.grossC) + '，' + b.termYears + ' 年期，' +
        _lstEsc(b.maturityDateLabel) + '到期）') +
      _lstKv('票面利率', _lstEsc(_lstCbRatesTxt(b.ratesPct)) + '，每年付息' +
        (b.nextCouponDateLabel ? '，下一付息日 ' + _lstEsc(b.nextCouponDateLabel) : '') +
        (b.owedCouponC > 0 ? '，欠息 ' + _lstMoneyC(b.owedCouponC) + ' 待补付' : '')) +
      _lstKv('转股', '转股价 ' + _lstPriceC(b.convPriceC) + ' 元，' +
        _lstEsc(b.convertFromDateLabel) + '起可转股，全部转股新增 ' +
        _lstShares(b.convSharesIfAll) + ' 股上市流通' +
        (b.convertedShares > 0 ? '；已转股 ' + _lstShares(b.convertedShares) : '')) +
      _lstKv('强赎条款', '近30个交易日收盘价不低于转股价130%的有 ' + b.redeemCount +
        ' 日（连续30个交易日中至少15日可公告强赎）' +
        (b.redeemDay ? '；已公告强赎，赎回登记日 ' + _lstEsc(b.redeemDateLabel) : '')) +
      _lstKv('回售条款', '近30个交易日收盘价低于转股价70%的有 ' + b.putCount +
        ' 日（最后两个计息年度连续30日触发，持有人可按面值加应计利息回售）') +
      _lstKv('债券行情', '每张转股价值 ' + _lstMoneyC(b.convValueC) + '，纯债价值 ' +
        _lstMoneyC(b.pureBondValueC) + '，估算价格 ' + _lstMoneyC(b.cbPriceC) +
        (b.premiumPct != null ? '，转股溢价率 ' + b.premiumPct + '%' : '') +
        '，' + _lstEsc(b.parity)) +
      _lstKv('持有人结构', '原股东优先配售 ' + b.holderOrigPct + '%、机构投资者 ' +
        b.holderInstPct + '%、公众投资者 ' + b.holderPublicPct + '%（发行时认购约 ' +
        b.subscribeMultiple + ' 倍，中签率约 ' + b.allotRatePct + '%）') +
      _lstKv('评级与募资', '主体与债项信用等级 ' + _lstEsc(b.rating) + '、展望' +
        _lstEsc(b.ratingOutlook) + '，控股股东连带责任保证担保；募集资金已使用约 ' +
        b.proceedsUsedPct + '%（用途：' + _lstEsc(b.purpose) + '）') +
      _lstKv('下修条款', '近30个交易日收盘价低于转股价85%的有 ' + b.reviseCount +
        ' 日（至少15日董事会可提议下修，下修底线 ' + _lstPriceC(b.reviseFloorC) +
        ' 元' + (b.reviseTimes > 0 ? '，已下修 ' + b.reviseTimes + ' 次' : '') + '）');
    h += '<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-top:10px">' +
      '<label style="font-size:12.5px;font-weight:700">转股面值 ' +
      '<input id="lstCbConvertWan" type="number" min="0" step="1" value="10" ' + inpStyle +
      '> 万元</label>' +
      '<button class="actBtn" id="lstCbConvertBtn" style="min-height:44px">持有人转股</button>' +
      '<button class="actBtn" id="lstCbRedeemBtn" style="min-height:44px">公告强赎</button>' +
      '<label style="font-size:12.5px;font-weight:700">回售面值 ' +
      '<input id="lstCbPutWan" type="number" min="0" step="1" value="10" ' + inpStyle +
      '> 万元</label>' +
      '<button class="actBtn blue" id="lstCbPutBtn" style="min-height:44px">持有人回售</button>' +
      '<label style="font-size:12.5px;font-weight:700">下修转股价 ' +
      '<input id="lstCbRevisePrice" type="number" min="0" step="0.01" value="' +
      (_lstNum(b.reviseFloorC) > 0 ? (_lstNum(b.reviseFloorC) / 100).toFixed(2) : '') +
      '" ' + inpStyle + '> 元/股</label>' +
      '<button class="actBtn blue" id="lstCbReviseBtn" style="min-height:44px">提议下修转股价</button>' +
      '</div>';
  } else if (info.plan) {
    var plan = info.plan;
    h += '<div style="font-size:12.5px;line-height:1.8;margin-top:6px">' +
      '已披露的方案：发行 ' + plan.termYears + ' 年期可转债 ' + _lstMoneyC(plan.grossC) +
      '，转股价 ' + _lstPriceC(plan.convPriceC) + ' 元，票面利率 ' +
      _lstEsc(_lstCbRatesTxt(plan.ratesPct)) + '，用途：' + _lstEsc(plan.purpose) +
      '。主体与债项信用等级 AA-，控股股东连带责任保证担保。</div>' +
      _lstKv('实施进度', _lstEsc(plan.stage) + '（' + _lstEsc(plan.issueFromDateLabel) +
        '起可发行，批文到' + _lstEsc(plan.expireDateLabel) + '）') +
      _lstKv('眼下能不能发行', info.canExecute
        ? '可以发行，募资净额 ' + _lstMoneyC(plan.netC) + ' 将进公司现金、面值记负债'
        : _lstEsc(info.execBlockReason || '眼下不能发行'));
    h += '<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-top:10px">' +
      '<button class="actBtn" id="lstCbExecBtn" style="min-height:44px">发行可转债</button>' +
      '<button class="actBtn blue" id="lstCbCancelBtn" style="min-height:44px">终止方案</button>' +
      '</div>' +
      '<div id="lstCbExecPreview" style="font-size:12.5px;line-height:1.8;margin-top:10px;' +
      'padding:8px 10px;border:1px solid rgba(201,162,39,.35);border-radius:8px">' +
      '发行前这里当场算募资净额、全部转股后的摊薄占比与每股收益变化。</div>';
  } else {
    var sg = info.suggest || {};
    var amountWan = Math.max(0, Math.round((_lstNum(sg.amountYuan) || 0) / 10000));
    var priceYuan = _lstNum(sg.convPriceC) > 0 ? (_lstNum(sg.convPriceC) / 100).toFixed(2) : '';
    var purposeOpts = (info.purposes || []).map(function (x) {
      return '<option value="' + _lstEsc(x) + '"' + (x === sg.purpose ? ' selected' : '') +
        '>' + _lstEsc(x) + '</option>';
    }).join('');
    var termOpts = (info.terms || [3, 4, 5, 6]).map(function (x) {
      return '<option value="' + x + '"' + (x === sg.termYears ? ' selected' : '') +
        '>' + x + ' 年</option>';
    }).join('');
    h += '<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-top:10px">' +
      '<label style="font-size:12.5px;font-weight:700">发行规模 ' +
      '<input id="lstCbAmountWan" type="number" min="0" step="10" value="' + amountWan + '" ' + inpStyle +
      '> 万元</label>' +
      '<label style="font-size:12.5px;font-weight:700">期限 ' +
      '<select id="lstCbTerm" ' + inpStyle + '>' + termOpts + '</select></label>' +
      '<label style="font-size:12.5px;font-weight:700">转股价 ' +
      '<input id="lstCbPrice" type="number" min="0" step="0.01" value="' + priceYuan + '" ' + inpStyle +
      '> 元/股</label>' +
      '<label style="font-size:12.5px;font-weight:700">募资用途 ' +
      '<select id="lstCbPurpose" ' + inpStyle + '>' + purposeOpts + '</select></label>' +
      '<button class="actBtn" id="lstCbBtn" style="min-height:44px">披露可转债预案</button></div>' +
      '<div id="lstCbPreview" style="font-size:12.5px;line-height:1.8;margin-top:10px;' +
      'padding:8px 10px;border:1px solid rgba(201,162,39,.35);border-radius:8px">' +
      '填发行规模、期限、转股价格与募资用途，这里当场算预计募资、全部转股后的摊薄占比与每股收益变化。</div>';
  }
  if (info.hist && info.hist.length) {
    var last = info.hist[0];
    h += _lstKv('最近一期可转债', _lstEsc(last.endDateLabel) + ' · ' + _lstEsc(last.status) +
      '，发行 ' + _lstMoneyC(last.grossC) + '、' + last.termYears + ' 年期，转股价 ' +
      _lstPriceC(last.convPriceC) + ' 元' +
      (last.convertedShares > 0 ? '，已转股 ' + _lstShares(last.convertedShares) : ''));
  }
  h += '<div style="font-size:11.5px;color:var(--mut);line-height:1.7;margin-top:8px">' +
    '初始转股价不低于募集说明书公告日前20个交易日均价与前1个交易日均价中的较高者，' +
    '票面利率逐年递增、每年付息，发行结束满6个月后可转股；募资净额进公司现金、面值记负债，' +
    '净资产不虚增。主体与债项信用等级 AA-，控股股东连带责任保证担保。' +
    '转股期内股价连续30个交易日中至少15日不低于转股价130%可公告强赎；' +
    '最后两个计息年度股价连续30个交易日低于转股价70%，持有人可回售；' +
    '股价连续30个交易日中至少15日低于转股价85%，董事会可提议下修转股价。' +
    '临近触发强赎或回售时公司发提示公告，评级机构每年跟踪评级，募集资金使用进度定期披露。' +
    '停牌与定期报告披露前窗口期不披露预案、不实施发行。</div>' +
    '<div id="lstCbMsg" style="font-size:12.5px;font-weight:800;margin-top:8px"></div></div>';
  return h;
}
function _lstBindCb(body, st, el, B, d) {
  var msg = _lstQ(body, '#lstCbMsg');
  var showMsg = function (text, ok) {
    if (msg) { msg.textContent = text; msg.style.color = ok ? '#7BC98F' : '#FF9D9D'; }
    _lstToast(text);
  };
  var readInput = function () {
    var amountWan = parseFloat((_lstQ(body, '#lstCbAmountWan') || {}).value);
    var priceYuan = parseFloat((_lstQ(body, '#lstCbPrice') || {}).value);
    var term = parseInt((_lstQ(body, '#lstCbTerm') || {}).value, 10);
    var input = {
      amountYuan: isFinite(amountWan) ? Math.round(amountWan * 10000) : NaN,
      termYears: isFinite(term) ? term : NaN,
      purpose: (_lstQ(body, '#lstCbPurpose') || {}).value
    };
    if (isFinite(priceYuan) && priceYuan > 0) input.convPriceC = Math.round(priceYuan * 100);
    return input;
  };
  var planBox = _lstQ(body, '#lstCbPreview');
  var updatePlan = function () {
    if (!planBox) return;
    var p = null;
    if (typeof capListedCbPreview === 'function') {
      try { p = capListedCbPreview(readInput()); } catch (e) { p = null; }
    }
    planBox.innerHTML = _lstCbPreviewHtml(p);
  };
  ['#lstCbAmountWan', '#lstCbTerm', '#lstCbPrice', '#lstCbPurpose']
    .forEach(function (sel) {
      var inp = _lstQ(body, sel);
      if (inp && inp.addEventListener) {
        inp.addEventListener('input', updatePlan);
        inp.addEventListener('change', updatePlan);
      }
    });
  updatePlan();
  var confirmRun = function (confirmText, run) {
    if (!_lstConfirm(confirmText)) return;
    var r = run(null);
    if (r && !r.ok && r.needFounderConfirm
        && _lstConfirm((r.reason || '这件大事得等老板亲自拍板。') +
          '\n\n你确认亲手拍板办这件事吗？'))
      r = run({ founderConfirmed: true });
    if (!r || !r.ok) {
      showMsg((r && r.reason) || '可转债的通道还没开通，稍后再试', false);
      updatePlan();
      return;
    }
    _lstToast(r.reason || '办好了');
    capRenderListedMarket(body, st, el, B, d);
  };
  var planBtn = _lstQ(body, '#lstCbBtn');
  if (planBtn && planBtn.addEventListener) {
    planBtn.addEventListener('click', function () {
      var input = readInput();
      confirmRun('确认经董事会审议并披露可转债预案？\n发行规模 ' +
        _lstMoneyC(isFinite(input.amountYuan) ? input.amountYuan * 100 : 0) +
        '，募资用途：' + (input.purpose || '') +
        '。预案一披露，市场先按潜在摊薄定价，披露了不能随意改。', function (opts) {
        try {
          if (typeof capListedCbPropose === 'function')
            return capListedCbPropose(input, opts);
        } catch (e) {}
        return null;
      });
    });
  }
  var execBox = _lstQ(body, '#lstCbExecPreview');
  if (execBox && typeof capListedCbExecPreview === 'function') {
    var ep = null;
    try { ep = capListedCbExecPreview(); } catch (e) { ep = null; }
    execBox.innerHTML = ep && ep.ok ? _lstCbPreviewHtml(ep)
      : _lstEsc((ep && ep.reason) || '发行前这里当场算募资净额、全部转股后的摊薄占比与每股收益变化。');
  }
  var execBtn = _lstQ(body, '#lstCbExecBtn');
  if (execBtn && execBtn.addEventListener) {
    execBtn.addEventListener('click', function () {
      confirmRun('确认发行可转债？\n募资净额进公司现金、面值记公司负债，' +
        '每年要付息，持有人将来转股会摊薄你的占比，这一步回不了头。', function (opts) {
        try {
          if (typeof capListedCbExecute === 'function')
            return capListedCbExecute(opts);
        } catch (e) {}
        return null;
      });
    });
  }
  var cancelBtn = _lstQ(body, '#lstCbCancelBtn');
  if (cancelBtn && cancelBtn.addEventListener) {
    cancelBtn.addEventListener('click', function () {
      if (!_lstConfirm('确认终止这套可转债方案并公告？\n终止后总股本、现金与负债一分不动，之后可以再披露新方案。')) return;
      var r = null;
      try {
        if (typeof capListedCbCancel === 'function') r = capListedCbCancel();
      } catch (e) { r = null; }
      if (!r || !r.ok) {
        showMsg((r && r.reason) || '可转债的通道还没开通，稍后再试', false);
        return;
      }
      _lstToast(r.reason || '可转债方案已终止');
      capRenderListedMarket(body, st, el, B, d);
    });
  }
  var wanAmount = function (sel) {
    var wan = parseFloat((_lstQ(body, sel) || {}).value);
    return isFinite(wan) ? Math.round(wan * 10000) : NaN;
  };
  var convertBtn = _lstQ(body, '#lstCbConvertBtn');
  if (convertBtn && convertBtn.addEventListener) {
    convertBtn.addEventListener('click', function () {
      var amountYuan = wanAmount('#lstCbConvertWan');
      if (!_lstConfirm('确认持有人转股？\n面值 ' +
        _lstMoneyC(isFinite(amountYuan) ? amountYuan * 100 : 0) +
        ' 转成股份上市流通，总股本真增，你的占比会被摊薄。')) return;
      var r = null;
      try {
        if (typeof capListedCbConvert === 'function') r = capListedCbConvert(amountYuan);
      } catch (e) { r = null; }
      if (!r || !r.ok) {
        showMsg((r && r.reason) || '可转债的通道还没开通，稍后再试', false);
        return;
      }
      _lstToast(r.reason || '转股完成');
      capRenderListedMarket(body, st, el, B, d);
    });
  }
  var redeemBtn = _lstQ(body, '#lstCbRedeemBtn');
  if (redeemBtn && redeemBtn.addEventListener) {
    redeemBtn.addEventListener('click', function () {
      confirmRun('确认公告提前赎回（强赎）？\n登记日股价高于转股价持有人就转股了结、' +
        '你的占比会被摊薄，否则公司按面值加应计利息赎回。', function (opts) {
        try {
          if (typeof capListedCbRedeemNotice === 'function')
            return capListedCbRedeemNotice(opts);
        } catch (e) {}
        return null;
      });
    });
  }
  var putBtn = _lstQ(body, '#lstCbPutBtn');
  if (putBtn && putBtn.addEventListener) {
    putBtn.addEventListener('click', function () {
      var amountYuan = wanAmount('#lstCbPutWan');
      if (!_lstConfirm('确认持有人回售？\n公司按面值加应计利息兑付 ' +
        _lstMoneyC(isFinite(amountYuan) ? amountYuan * 100 : 0) +
        '，款项从公司现金划出，总股本不变。')) return;
      var r = null;
      try {
        if (typeof capListedCbPut === 'function') r = capListedCbPut(amountYuan);
      } catch (e) { r = null; }
      if (!r || !r.ok) {
        showMsg((r && r.reason) || '可转债的通道还没开通，稍后再试', false);
        return;
      }
      _lstToast(r.reason || '回售兑付完成');
      capRenderListedMarket(body, st, el, B, d);
    });
  }
  var reviseBtn = _lstQ(body, '#lstCbReviseBtn');
  if (reviseBtn && reviseBtn.addEventListener) {
    reviseBtn.addEventListener('click', function () {
      var priceYuan = parseFloat((_lstQ(body, '#lstCbRevisePrice') || {}).value);
      var newPriceC = isFinite(priceYuan) && priceYuan > 0
        ? Math.round(priceYuan * 100) : null;
      confirmRun('确认提议下修转股价格？\n下修后持有人转股更容易、回售压力减轻，' +
        '但全部转股新增股份变多，你的占比摊薄更重。', function (opts) {
        try {
          if (typeof capListedCbReviseDown === 'function')
            return capListedCbReviseDown(newPriceC, opts);
        } catch (e) {}
        return null;
      });
    });
  }
}
function capRenderListedMarket(body, st, el, B, d, opts) {
  if (!body) return false;
  if (opts && typeof opts.withTerminal === 'boolean') _lstWithTerminal = opts.withTerminal;
  var status = _lstStatus();
  if (!status || !status.listed) {
    _lstChart = null;
    body.innerHTML = _lstPrepHtml(status);
    var goBtn = _lstQ(body, '#lstGoListed');
    if (goBtn && goBtn.addEventListener) {
      goBtn.addEventListener('click', function () {
        if (!_lstConfirm('确认发行申购并上市交易？\n上市后公司股份在市场上买卖，' +
          '募资进公司账，创始人股份进入锁定期，这一步回不了头。')) return;
        var r = null;
        try { r = capIpoGoListed(); } catch (e) { r = null; }
        if (!r || !r.ok) {
          var msg = _lstQ(body, '#lstPrepMsg');
          var reason = (r && r.reason) || '这一步没走成，稍后再试';
          if (msg) { msg.textContent = reason; msg.style.color = '#FF9D9D'; }
          _lstToast(reason);
          return;
        }
        _lstToast((r && r.reason) || '上市了，公司股份开始在市场上交易');
        capRenderListedMarket(body, st, el, B, d);
      });
    }
    return true;
  }
  var q = _lstQuote();
  var h = _lstWithTerminal ? '' : _lstQuoteStripHtml(status, q);
  if (_lstWithTerminal) {
    h += '<div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:10px;align-items:flex-start">' +
      '<div style="flex:1 1 320px;min-width:290px">' + _lstValuationHtml(q) + '</div>' +
      '<div style="flex:1 1 420px;min-width:300px">' + _lstHoldersHtml() + '</div></div>';
  } else {
    h += '<div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:10px;align-items:flex-start">' +
      '<div class="miniCard glass" style="flex:2.2 1 560px;min-width:320px">' +
      '<h4>' + _lstEsc(status.name || '行无疆餐饮') + '股价走势</h4>' +
      _lstChartHtml() + '</div>' +
      '<div style="flex:1 1 320px;min-width:290px">' +
      _lstValuationHtml(q) + _lstHoldersHtml() + '</div></div>';
  }
  h += _lstBonusHtml(_lstBonusInfo());
  h += _lstBuybackHtml(_lstBuybackInfo());
  h += _lstPlacementHtml(_lstPlacementInfo());
  h += _lstCbHtml(_lstCbInfo());
  h += '<div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:10px;align-items:flex-start">' +
    _lstDisclosuresHtml() + _lstFlowHtml() + _lstCalendarHtml() + '</div>';
  body.innerHTML = h;
  _lstBindBonus(body, st, el, B, d);
  _lstBindBuyback(body, st, el, B, d);
  _lstBindPlacement(body, st, el, B, d);
  _lstBindCb(body, st, el, B, d);
  _lstQA(body, '[data-lstperiod]').forEach(function (btn) {
    if (!btn.addEventListener) return;
    btn.addEventListener('click', function () {
      var p = btn.dataset && btn.dataset.lstperiod;
      if (!p || p === _lstPeriod) return;
      _lstPeriod = p;
      /* 原地换周期：只重画图与页签高亮，不整页刷新、不丢滚动位置 */
      _lstQA(body, '[data-lstperiod]').forEach(function (b2) {
        var on = b2.dataset && b2.dataset.lstperiod === p;
        b2.className = 'actBtn' + (on ? '' : ' blue');
      });
      _lstBindChart(body);
    });
  });
  _lstBindChart(body);
  return true;
}

/* ================= 创始人私人银行页 ================= */
var _LST_ALLOC_COLORS = ['#3b82c4', '#e8c15a', '#2ea8a0', '#e67e22',
  '#7fb3d5', '#c39bd3', '#7BC98F', '#e05252', '#8fa3bf'];
function _lstHoldingKindCn(kind) {
  var s = String(kind == null ? '' : kind);
  var m = {
    locked: '创始人限售股', lockup: '创始人限售股', restricted: '限售股',
    free: '可流通股', tradable: '可流通股', circulating: '可流通股',
    option: '期权激励预留', options: '期权激励预留', esop: '期权激励预留',
    pledged: '已质押股份', family: '家族持股', founder: '创始人持股'
  };
  return m[s] || s || '持股';
}
function _lstFounderKpiHtml(bank, status) {
  var pledge = _lstNum(bank.pledgePct);
  var cards = [
    ['创始人总身家', _lstMoneyC(bank.netWorthC), '股权与个人资产加在一起'],
    ['持有公司股权市值', _lstMoneyC(bank.equityValueC),
      (status && status.code) ? '按 ' + _lstEsc(status.code) + ' 现价算' : '按公司现价算'],
    ['个人现金与理财', _lstMoneyC(bank.cashC), '私人开销只能花这里的钱'],
    ['股权质押率',
      pledge === 0 ? '0.00%（零质押）' : _lstPct(pledge),
      pledge === 0 ? '股份没有押出去，控制权安稳'
        : pledge != null && pledge >= 50 ? '押出去的股份过半，股价大跌会被追保'
        : '押出去的股份在锁着，解押前动不了']
  ];
  return '<div class="kpiRow">' + cards.map(function (x) {
    return '<div class="kpiS glass"><div class="l">' + x[0] + '</div>' +
      '<div class="v" style="color:' + _LST_GOLD + '">' + x[1] + '</div>' +
      '<div class="d">' + x[2] + '</div></div>';
  }).join('') + '</div>';
}
function _lstHoldingsHtml(bank) {
  var rows = Array.isArray(bank.holdings) ? bank.holdings : [];
  var h = '<div class="miniCard glass" style="flex:1.6 1 520px;min-width:320px">' +
    '<h4>持股与锁定期</h4>';
  if (!rows.length)
    return h + _lstEmpty('持股明细还没送到，稍后再看。') + '</div>';
  var totalShares = 0;
  rows.forEach(function (r) { totalShares += _lstNum(r && r.shares) || 0; });
  var cb = bank.costBasis;
  h += '<div style="font-size:12.5px;color:var(--mut);margin-bottom:6px">下表合计 ' +
    _lstShares(totalShares) + '（含员工持股平台与期权预留，不全是创始人本人的），锁定期内的股份卖不了，也转不出去。' +
    (cb && _lstNum(cb.avgCostC) != null
      ? '你自己的股份平均成本 ' + _lstPriceC(cb.avgCostC) + ' 元/股，成本合计 ' + _lstMoneyC(cb.totalCostC) + '。'
      : '') + '</div>' +
    '<div style="overflow-x:auto"><table class="tbl"><tr><th>股份</th><th>数量</th>' +
    '<th>市值</th><th>解禁</th><th>状态</th></tr>' +
    rows.map(function (r) {
      var unlock = _lstNum(r && r.unlockDay);
      var statusTxt = (r && r.status) ? String(r.status) : '';
      var tone = /可交易|流通|已解禁/.test(statusTxt) ? 'green'
        : /限售|锁定|归属/.test(statusTxt) ? 'gold' : '';
      return '<tr><td>' + _lstEsc(_lstHoldingKindCn(r && r.kind)) + '</td>' +
        '<td style="white-space:nowrap">' + _lstShares(r && r.shares) + '</td>' +
        '<td style="white-space:nowrap">' + _lstMoneyC(r && r.valueC) + '</td>' +
        '<td style="white-space:nowrap">' +
        (unlock == null || unlock <= 0
          ? (/可交易|已解禁/.test(statusTxt) ? '已解禁' : '—') : _lstDateFull(unlock)) + '</td>' +
        '<td>' + (statusTxt ? _lstPill(statusTxt, tone) : '—') + '</td></tr>';
    }).join('') + '</table></div></div>';
  return h;
}
function _lstAllocationHtml(bank) {
  var rows = (Array.isArray(bank.allocation) ? bank.allocation : [])
    .filter(function (r) { return r && _lstNum((r.amountC != null ? r.amountC : r.amtC)) != null; });
  var h = '<div class="miniCard glass" style="flex:1 1 360px;min-width:300px">' +
    '<h4>私人银行资产配置</h4>';
  if (!rows.length)
    return h + _lstEmpty('资产配置的明细还没送到，稍后再看。') + '</div>';
  var total = 0;
  rows.forEach(function (r) { total += Math.abs(_lstNum((r.amountC != null ? r.amountC : r.amtC)) || 0); });
  h += '<div style="display:flex;gap:14px;flex-wrap:wrap;align-items:center">' +
    '<canvas id="lstAllocCanvas" style="display:block;width:190px;height:190px;flex:0 0 auto"></canvas>' +
    '<div style="flex:1;min-width:200px">' +
    rows.map(function (r, i) {
      var pct = _lstNum(r.pct);
      if (pct == null && total > 0) pct = Math.abs(_lstNum((r.amountC != null ? r.amountC : r.amtC)) || 0) / total * 100;
      return '<div style="display:flex;gap:8px;align-items:baseline;padding:4px 0;' +
        'border-bottom:1px solid rgba(255,255,255,.06);font-size:12.5px">' +
        '<span style="width:10px;height:10px;border-radius:50%;flex:0 0 auto;align-self:center;' +
        'background:' + _LST_ALLOC_COLORS[i % _LST_ALLOC_COLORS.length] + '"></span>' +
        '<span style="flex:1">' + _lstEsc(r.label || r.name || '其他') + ((r.note) ? '（' + _lstEsc(r.note) + '）' : '') + '</span>' +
        '<b style="font-variant-numeric:tabular-nums">' + _lstMoneyC((r.amountC != null ? r.amountC : r.amtC)) + '</b>' +
        '<span style="color:var(--mut);min-width:52px;text-align:right">' +
        _lstPct(pct) + '</span></div>';
    }).join('') +
    '<div style="font-size:11.5px;color:var(--mut);margin-top:8px;line-height:1.7">' +
    '股权占得越重，身家越跟着股价走；现金与理财留得够，家里与公司有事都不慌。</div>' +
    '</div></div></div>';
  return h;
}
function _lstDrawAllocation(body, bank) {
  var canvas = _lstQ(body, '#lstAllocCanvas');
  if (!canvas) return;
  var rows = (Array.isArray(bank.allocation) ? bank.allocation : [])
    .filter(function (r) { return r && (_lstNum((r.amountC != null ? r.amountC : r.amtC)) || 0) > 0; });
  var total = 0;
  rows.forEach(function (r) { total += _lstNum((r.amountC != null ? r.amountC : r.amtC)) || 0; });
  var setup = _lstSetupCanvas(canvas, 190);
  if (!setup) return;
  var ctx = setup.ctx, W = setup.w, H = setup.h;
  ctx.clearRect(0, 0, W, H);
  var cx = W / 2, cy = H / 2, radius = Math.min(W, H) / 2 - 8, inner = radius * 0.62;
  if (!rows.length || total <= 0) {
    ctx.strokeStyle = 'rgba(143,163,191,.35)'; ctx.lineWidth = radius - inner;
    ctx.beginPath(); ctx.arc(cx, cy, (radius + inner) / 2, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = _LST_MUT; ctx.font = '12px sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('还没定下怎么分', cx, cy + 4);
    ctx.textAlign = 'left';
    return;
  }
  var angle = -Math.PI / 2;
  rows.forEach(function (r, i) {
    var sweep = (_lstNum((r.amountC != null ? r.amountC : r.amtC)) || 0) / total * Math.PI * 2;
    /* 间隙不能超过本段弧长，否则小份额段会反向画满整圈 */
    var gap = rows.length > 1 ? Math.min(0.015, sweep * 0.2) : 0;
    ctx.beginPath();
    ctx.arc(cx, cy, radius, angle + gap, angle + sweep - gap);
    ctx.arc(cx, cy, inner, angle + sweep - gap, angle + gap, true);
    ctx.closePath();
    ctx.fillStyle = _LST_ALLOC_COLORS[i % _LST_ALLOC_COLORS.length];
    ctx.fill();
    angle += sweep;
  });
  ctx.fillStyle = _LST_MUT; ctx.font = '11px sans-serif'; ctx.textAlign = 'center';
  ctx.fillText('资产合计', cx, cy - 4);
  ctx.fillStyle = _LST_GOLD; ctx.font = 'bold 15px sans-serif';
  ctx.fillText(_lstMoneyC(total), cx, cy + 16);
  ctx.textAlign = 'left';
}
function _lstDividendsHtml(bank) {
  var rows = Array.isArray(bank.dividends) ? bank.dividends : [];
  var h = '<div class="miniCard glass" style="flex:1 1 320px;min-width:290px">' +
    '<h4>分红与税务</h4>';
  if (!rows.length) {
    return h + _lstEmpty('上市以来还没分过红。公司赚了钱、股东大会点头，' +
      '分红会按你的持股打到个人账户，税先扣好再到账。') + '</div>';
  }
  var sumAmt = 0, sumTax = 0;
  rows.forEach(function (r) {
    sumAmt += _lstNum(r && (r.amountC != null ? r.amountC : r.amtC)) || 0;
    sumTax += _lstNum(r && r.taxC) || 0;
  });
  h += _lstKv('累计到账分红（税后）', _lstMoneyC(sumAmt)) +
    _lstKv('累计已缴税', _lstMoneyC(sumTax)) +
    rows.slice().reverse().slice(0, 6).map(function (r) {
      return '<div style="font-size:12.5px;line-height:1.7;padding:5px 0;' +
        'border-bottom:1px solid rgba(255,255,255,.06)">' +
        '<span style="color:var(--mut)">' + _lstDate(r && r.day) + '</span> ' +
        '到账 <b>' + _lstMoneyC(r && (r.amountC != null ? r.amountC : r.amtC)) + '</b>' +
        (_lstNum(r && r.taxC) ? '，已扣税 ' + _lstMoneyC(r.taxC) : '') +
        ((r && r.note) ? '<br><small style="color:var(--mut)">' + _lstEsc(r.note) +
          '</small>' : '') + '</div>';
    }).join('') +
    '<div style="font-size:11.5px;color:var(--mut);margin-top:8px;line-height:1.7">' +
    '持股满一年再分红，个人所得税有减免；拿不准的，先问财务再动手。</div></div>';
  return h;
}
/* 持股成本账：平均成本、逐批明细与口径说明（只读数，不算钱） */
function _lstCostBasisHtml(bank) {
  var cb = bank.costBasis;
  if (!cb || !Array.isArray(cb.lots) || !cb.lots.length) return '';
  var h = '<h4 style="margin-top:12px">你的持股成本账</h4>' +
    _lstKv('平均成本', _lstPriceC(cb.avgCostC) + ' 元/股') +
    _lstKv('成本合计', _lstMoneyC(cb.totalCostC) + '（' + _lstShares(cb.shares) + '）') +
    '<div style="overflow-x:auto"><table class="tbl"><tr><th>取得</th><th>来源</th>' +
    '<th>股数</th><th>每股成本</th><th>成本</th></tr>' +
    cb.lots.map(function (x) {
      return '<tr><td style="white-space:nowrap">' +
        _lstEsc(x.dateLabel || _lstDateFull(x.day)) + '</td><td>' + _lstEsc(x.source || '—') +
        '</td><td style="white-space:nowrap">' + _lstShares(x.shares) +
        '</td><td style="white-space:nowrap">' + _lstPriceC(x.perShareC) + ' 元</td>' +
        '<td style="white-space:nowrap">' + _lstMoneyC(x.costC) + '</td></tr>';
    }).join('') + '</table></div>' +
    '<div style="font-size:11.5px;color:var(--mut);line-height:1.7;margin-top:6px">' +
    '卖出时先卖最早拿到的股份，成本逐批核销，个税按卖价减成本与费用后的所得算。' +
    '创始出资那一批按注册资本与持股比例核定（每股面值 1 元）；后来注资的股份' +
    '按个人账户的注资流水逐笔入账，没有流水的出资不编造。押出去的股份不核销' +
    '成本，分红也不改成本；送转股后每批股数同比例增加、成本合计不变，' +
    '每股成本同比例摊薄。</div>';
  return h;
}
/* 减持预计：股数/方式一变就重算，只改画面不落账 */
function _lstReducePreviewHtml(p) {
  if (!p || !p.ok)
    return _lstEsc((p && p.reason) || '填打算卖的股数，这里当场算预计成交额、税费与税后净额。');
  return '<b style="color:#F5C86B">预计（按当前股价）</b><br>' +
    '卖 ' + _lstShares(p.shares) + ' × ' + _lstPriceC(p.priceC) + ' 元' +
    (p.method === 'block' ? '（大宗折价 ' + _lstNum(p.discountPct).toFixed(2) + '%）' : '') +
    '，成交额 <b>' + _lstMoneyC(p.grossC) + '</b><br>' +
    '佣金 ' + _lstMoneyC(p.commissionC) + ' · 印花税 ' + _lstMoneyC(p.stampC) +
    ' · 过户费 ' + _lstMoneyC(p.transferC) + '<br>' +
    '核销成本 ' + _lstMoneyC(p.costC) + '（先卖最早拿到的，平均 ' +
    _lstPriceC(p.avgCostC) + ' 元/股）<br>' +
    '个人所得税 <b>' + _lstMoneyC(p.taxC) + '</b>（转让所得 20%）<br>' +
    '税后净额 <b style="color:#7BC98F">' + _lstMoneyC(p.netC) + '</b> 进个人账户' +
    (p.exceedsHolding ? '<br><span style="color:#FF9D9D">填的股数超过你的全部持股，成交时会被拦下。</span>' : '');
}
function _lstBindReducePreview(body, bank) {
  var box = _lstQ(body, '#lstReducePreview');
  if (!box) return;
  var plan = bank.reduceWindow && bank.reduceWindow.plan;
  var update = function () {
    var sellInp = _lstQ(body, '#lstSellShares');
    var planInp = _lstQ(body, '#lstReduceShares');
    var methodInp = _lstQ(body, '#lstReduceMethod');
    var raw = sellInp && sellInp.value !== '' ? sellInp.value
      : (planInp ? planInp.value : '');
    var shares = parseFloat(raw);
    var method = plan ? plan.method : (methodInp ? methodInp.value : 'auction');
    var p = null;
    if (typeof capFounderReducePreview === 'function' && isFinite(shares) && shares > 0) {
      try { p = capFounderReducePreview(shares, method); } catch (e) { p = null; }
    }
    box.innerHTML = _lstReducePreviewHtml(p);
  };
  ['#lstSellShares', '#lstReduceShares', '#lstReduceMethod'].forEach(function (sel) {
    var inp = _lstQ(body, sel);
    if (inp && inp.addEventListener) {
      inp.addEventListener('input', update);
      inp.addEventListener('change', update);
    }
  });
  update();
}
function _lstReduceHtml(bank) {
  var w = bank.reduceWindow || {};
  var open = !!w.open;
  var quota = _lstNum(w.quotaShares);
  var h = '<div class="miniCard glass" style="flex:1 1 320px;min-width:290px">' +
    '<h4>减持窗口</h4>' +
    _lstKv('眼下能不能减持', open
      ? '<span style="color:#7BC98F">窗口开着</span>'
      : '<span style="color:#FF9D9D">窗口关着</span>') +
    (w.reason ? '<div style="font-size:12.5px;line-height:1.8">' + _lstEsc(w.reason) + '</div>' : '') +
    (quota != null ? _lstKv('集中竞价90日最多能减', _lstShares(quota)) : '') +
    (_lstNum(w.blockQuotaShares) != null ? _lstKv('大宗交易90日最多能减', _lstShares(w.blockQuotaShares)) : '') +
    (_lstNum(w.annualRemainingShares) != null
      ? _lstKv('今年董监高额度还剩', _lstShares(w.annualRemainingShares) + '（每年不超过持股 25%）') : '') +
    (w.plan ? _lstKv('已预披露的计划', _lstShares(w.plan.shares) + '（'
      + (w.plan.method === 'block' ? '大宗交易' : '集中竞价') + '），已卖 '
      + _lstShares(w.plan.soldShares || 0) + '、还剩 ' + _lstShares(w.plan.remainingShares) + '，' +
      (w.plan.canSellNow ? '已经可以开始卖' : w.plan.sellFromDateLabel + '起可以开始卖')
      + (w.plan.expireDateLabel ? '，计划到' + w.plan.expireDateLabel + '结束' : '')) : '') +
    _lstCostBasisHtml(bank) +
    '<div style="font-size:12px;color:var(--mut);line-height:1.8;margin-top:6px">' +
    '减持要提前 15 个交易日公开披露计划，披露了才能卖；卖多少、什么价卖，' +
    '市场都看着，减得急了股价先跌给你看。成交按当日股价，扣佣金、印花税、' +
    '过户费；先卖最早拿到的股份、成本逐批核销，限售股转让所得按 20% 缴' +
    '个人所得税，税后净额进个人账户；大宗交易受让方 6 个月内不得转让。</div>' +
    (w.plan ? '<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-top:10px">' +
      '<label style="font-size:12.5px;font-weight:700">这次卖 ' +
      '<input id="lstSellShares" type="number" min="0" step="1000" placeholder="股数" ' +
      'style="width:110px;min-height:40px;padding:0 8px;background:rgba(255,255,255,.08);' +
      'color:var(--ink);border:1px solid rgba(255,255,255,.14);border-radius:8px"> 股</label>' +
      '<button class="actBtn" id="lstSellBtn" style="min-height:44px">卖出成交</button></div>' : '') +
    '<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-top:10px">' +
    '<label style="font-size:12.5px;font-weight:700">打算减 ' +
    '<input id="lstReduceShares" type="number" min="0" step="1000" placeholder="股数" ' +
    'style="width:110px;min-height:40px;padding:0 8px;background:rgba(255,255,255,.08);' +
    'color:var(--ink);border:1px solid rgba(255,255,255,.14);border-radius:8px"> 股</label>' +
    '<select id="lstReduceMethod" style="min-height:40px;background:rgba(255,255,255,.08);color:var(--ink);' +
    'border:1px solid rgba(255,255,255,.14);border-radius:8px;padding:0 6px">' +
    '<option value="auction">集中竞价</option><option value="block">大宗交易</option></select>' +
    '<button class="actBtn" id="lstReduceBtn" style="min-height:44px">预披露减持计划</button></div>' +
    '<div id="lstReducePreview" style="font-size:12.5px;line-height:1.8;margin-top:10px;' +
    'padding:8px 10px;border:1px solid rgba(201,162,39,.35);border-radius:8px">' +
    '填打算卖的股数，这里当场算预计成交额、税费与税后净额。</div>' +
    '<div id="lstReduceMsg" style="font-size:12.5px;font-weight:800;margin-top:8px"></div></div>';
  return h;
}
function _lstFamilyOfficeRows(fo) {
  if (!fo || typeof fo !== 'object') return '';
  var labels = {
    name: '家族办公室', advisor: '专属顾问', bank: '托管银行', custodian: '托管机构',
    trustC: '家族信托规模', aumC: '托管资产', assetsC: '托管资产',
    feePct: '年费率', risk: '风险偏好', riskLevel: '风险偏好', level: '服务等级',
    online: '顾问状态', status: '状态', sinceDay: '设立于'
  };
  var out = '';
  Object.keys(labels).forEach(function (k) {
    var v = fo[k];
    if (v == null || v === '') return;
    var text;
    if (/C$/.test(k)) text = _lstMoneyC(v);
    else if (/Pct$/.test(k)) text = _lstPct(v);
    else if (k === 'sinceDay') text = _lstDateFull(v);
    else if (k === 'online') text = v ? '在线，随叫随到' : '暂时联系不上';
    else text = _lstEsc(v);
    out += _lstKv(labels[k], text);
  });
  return out;
}
/* 解押预览：填股数当场算解押后还押多少、覆盖够不够、占用与还能用多少 */
function _lstUnpledgePreviewHtml(p) {
  if (!p)
    return '填打算解押的股数，这里当场算解押后还押多少、占用与还能用多少。';
  if (!p.ok)
    return '<span style="color:#FF9D9D">' + _lstEsc(p.reason || '这一笔解押办不了') + '</span>' +
      (_lstNum(p.pledgedShares) > 0
        ? '<br>已质押 ' + _lstShares(p.pledgedShares) + '，眼下最多可解押 ' +
          _lstShares(p.maxUnpledgeShares) + '。'
        : '');
  return '<b style="color:#F5C86B">解押预览</b><br>' +
    '解押 ' + _lstShares(p.shares) + ' 后还押着 <b>' +
    _lstShares(p.remainingPledgedShares) + '</b>（占你的持股 ' +
    _lstPct(p.pledgePctAfter) + '）' +
    (_lstNum(p.releasedCollateralShares) > 0
      ? '，其中追加担保的股份解押 ' + _lstShares(p.releasedCollateralShares) : '') + '<br>' +
    (_lstNum(p.pledgeLoanC) > 0
      ? '剩余质押市值 ' + _lstMoneyC(p.remainingValueC) + '，按质押率 50% 盖得住质押融资 ' +
        _lstMoneyC(p.pledgeLoanC) + '；股价跌破 ' + _lstPriceC(p.warnPriceAfterC) +
        ' 元触发预警、跌破 ' + _lstPriceC(p.liquidPriceAfterC) + ' 元触及平仓线<br>'
      : '质押融资已结清<br>') +
    (p.creditApproved
      ? '授信占用 ' + _lstMoneyC(p.usedC) + ' 不变（解押不减少欠款），还能用 <b>' +
        _lstMoneyC(p.availableAfterC) + '</b>' +
        (_lstNum(p.excessAfterC) > 0
          ? '，占用仍超过额度 ' + _lstMoneyC(p.excessAfterC) : '') + '<br>'
      : '') +
    '持股、成本与个人账户的钱都不动；限售期内的股份解押后仍卖不了。';
}
/* 质押还款预览：填金额当场算还后欠款、覆盖余量、可解押与还能用多少 */
function _lstPledgeRepayPreviewHtml(p) {
  if (!p)
    return '填打算还的金额，这里当场算还完还欠多少、能解押多少、还能用多少。';
  if (!p.ok)
    return '<span style="color:#FF9D9D">' + _lstEsc(p.reason || '这一笔还款办不了') + '</span>' +
      (_lstNum(p.pledgeLoanC) > 0
        ? '<br>质押融资还欠 ' + _lstMoneyC(p.pledgeLoanC) +
          '，个人账户有 ' + _lstMoneyC(Math.max(0, _lstNum(p.founderBankC) || 0)) + '。'
        : '');
  return '<b style="color:#F5C86B">还款预览</b><br>' +
    '从个人账户还 <b>' + _lstMoneyC(p.amountC) + '</b>' +
    (_lstNum(p.overduePayC) > 0
      ? '（先冲质押逾期款 ' + _lstMoneyC(p.overduePayC) +
        (_lstNum(p.principalPayC) > 0
          ? '，再冲本金 ' + _lstMoneyC(p.principalPayC) : '') + '）' : '') +
    '，没有提前还款违约金，公司现金不动；还完质押融资还欠 <b>' +
    (_lstNum(p.loanAfterC) > 0 ? _lstMoneyC(p.loanAfterC) : '零，融资结清') + '</b>' +
    (_lstNum(p.overdueAfterC) > 0
      ? '，其中逾期款还剩 ' + _lstMoneyC(p.overdueAfterC) : '') +
    '，个人账户还剩 ' + _lstMoneyC(p.bankAfterC) + '。<br>' +
    '押着的 ' + _lstShares(p.pledgedShares) + ' 股不动（还款不自动解押）；' +
    '质押市值按质押率 50% 能盖住融资 ' + _lstMoneyC(p.capacityC) +
    '，覆盖余量从 ' + _lstMoneyC(p.coverageHeadroomC) + ' 变成 <b>' +
    _lstMoneyC(p.coverageHeadroomAfterC) + '</b>，眼下最多可解押从 ' +
    _lstShares(p.maxUnpledgeShares) + ' 变成 <b>' +
    _lstShares(p.maxUnpledgeAfterShares) + '</b>' +
    (_lstNum(p.loanAfterC) > 0
      ? '；股价跌破 ' + _lstPriceC(p.warnPriceAfterC) + ' 元触发预警、跌破 ' +
        _lstPriceC(p.liquidPriceAfterC) + ' 元触及平仓线' : '') + '。<br>' +
    (p.creditApproved
      ? '授信占用从 ' + _lstMoneyC(p.usedC) + ' 降到 ' + _lstMoneyC(p.usedAfterC) +
        '，还能用 <b>' + _lstMoneyC(p.availableAfterC) + '</b>' +
        (_lstNum(p.excessAfterC) > 0
          ? '，占用仍超过额度 ' + _lstMoneyC(p.excessAfterC) +
            (p.marginCall && p.marginCall.dueDateLabel
              ? '，请在' + _lstEsc(p.marginCall.dueDateLabel) + '前补足' : '')
          : (p.marginCall ? '，占用回到额度内，银行解除追加担保催告' : '')) + '。<br>'
      : '') +
    (_lstNum(p.otherOverdueC) > 0
      ? '私人银行提款另有 ' + _lstMoneyC(p.otherOverdueC) +
        ' 逾期没还，新提款仍冻结，那笔要在提款还款里还。<br>' : '') +
    '质押融资不另计利息，只有逾期款按原利率上浮 50% 计罚息。';
}
function _lstCreditHtml(bank) {
  var credit = bank.credit || {};
  var limit = _lstNum(credit.limitC), used = _lstNum(credit.usedC);
  var _pr = bank.pledgeRisk || {};
  var _prBadge = _pr.level === 'liquid'
      ? '<span style="display:inline-block;padding:2px 10px;border-radius:999px;font-size:11.5px;font-weight:800;background:rgba(255,90,90,.18);color:#FF9D9D;border:1px solid rgba(255,90,90,.45)">质押平仓风险 · 授信冻结</span>'
    : _pr.level === 'warn'
      ? '<span style="display:inline-block;padding:2px 10px;border-radius:999px;font-size:11.5px;font-weight:800;background:rgba(255,190,80,.16);color:#FFCF87;border:1px solid rgba(255,190,80,.45)">质押预警 · 授信收紧一半</span>'
    : _pr.level === 'safe'
      ? '<span style="display:inline-block;padding:2px 10px;border-radius:999px;font-size:11.5px;font-weight:800;background:rgba(90,200,140,.14);color:#8FE3B0;border:1px solid rgba(90,200,140,.4)">质押安全</span>'
      : '';
  var _pl = bank.pledge || {};
  var _pledged = _pl.shares != null ? _lstNum(_pl.shares)
    : _lstNum(bank.holding && bank.holding.pledgedShares);
  var _collateral = _pl.collateralShares != null ? _lstNum(_pl.collateralShares)
    : _lstNum(credit.collateralShares);
  var _pledgeLoan = _pl.loanC != null ? _lstNum(_pl.loanC) : _lstNum(bank.pledgeLoanC);
  var _maxUnpledge = _lstNum(_pl.maxUnpledgeShares);
  var h = '<div class="miniCard glass" style="flex:1 1 320px;min-width:290px">' +
    '<h4>授信与家族办公室</h4>' +
    (_prBadge ? '<div style="margin:2px 0 8px">' + _prBadge + '</div>' : '');
  if (limit != null && credit.approved) {
    h += _lstKv('私人银行授信额度', _lstMoneyC(limit)) +
      _lstKv('质押融资占用', _lstMoneyC(_lstNum(credit.pledgeUsedC) != null ? credit.pledgeUsedC : (used || 0))) +
      (_lstNum(credit.drawnC) ? _lstKv('已提款占用', _lstMoneyC(credit.drawnC)) : '') +
      (_lstNum(credit.accruedC) ? _lstKv('其中已计利息', _lstMoneyC(credit.accruedC)) : '') +
      _lstKv('还能用', _lstMoneyC(_lstNum(credit.creditLineC) != null ? credit.creditLineC : Math.max(0, limit - (used || 0)))) +
      (credit.rateQuote ? _lstKv('提款年利率', credit.rateQuote.ratePct.toFixed(2) + '%（一年期 LPR '
        + credit.rateQuote.lprPct.toFixed(2) + '% + 信用等级 ' + credit.rateQuote.grade
        + ' 加点 ' + credit.rateQuote.spreadPct.toFixed(2) + ' 个百分点）') : '') +
      (_lstNum(credit.marginCallC) ? '<div style="font-size:12.5px;line-height:1.8;color:#FF9D9D">' +
        _lstEsc((credit.marginCall && credit.marginCall.note)
          || ('占用已超过随市值浮动的额度，银行要求追加担保或提前还款 '
            + _lstMoneyC(credit.marginCallC) + '。')) + '</div>' : '') +
      (_lstNum(credit.collateralCreditC) ? _lstKv('追加担保已抵超额',
        _lstMoneyC(credit.collateralCreditC)) : '') +
      (_lstNum(credit.overdueC) ? '<div style="font-size:12.5px;line-height:1.8;color:#FF9D9D">' +
        '有 ' + _lstMoneyC(credit.overdueC) + ' 已逾期，罚息按原利率上浮 50% 计，信用等级已降到 D 级，新提款冻结。</div>' : '') +
      (Array.isArray(credit.loans) ? credit.loans.filter(function (x) { return x && x.status !== '已还清'; })
        .map(function (x) {
          return '<div style="font-size:12.5px;line-height:1.8;padding:5px 0;border-bottom:1px solid rgba(255,255,255,.06)">' +
            '提款 ' + _lstMoneyC(x.principalC) + '，年利率 ' + _lstNum(x.ratePct).toFixed(2) + '%，每月付息约 ' +
            _lstMoneyC(x.monthlyInterestC) + '，' + _lstEsc(x.maturityDateLabel || '') + '到期还本；还欠 ' +
            _lstMoneyC(x.owedC) + (x.status === '逾期' ? '，<b style="color:#FF9D9D">已逾期</b>' : '') + '</div>';
        }).join('') : '') +
      (credit.expireDateLabel ? _lstKv('额度用到', credit.expireDateLabel) : '') +
      '<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-top:10px">' +
      '<label style="font-size:12.5px;font-weight:700">提款 ' +
      '<input id="lstDrawWan" type="number" min="0" step="10" placeholder="万元" ' +
      'style="width:96px;min-height:40px;padding:0 8px;background:rgba(255,255,255,.08);' +
      'color:var(--ink);border:1px solid rgba(255,255,255,.14);border-radius:8px"> 万元</label>' +
      '<select id="lstDrawTerm" style="min-height:40px;background:rgba(255,255,255,.08);color:var(--ink);' +
      'border:1px solid rgba(255,255,255,.14);border-radius:8px;padding:0 6px">' +
      '<option value="3">3个月</option><option value="6">6个月</option>' +
      '<option value="12" selected>12个月</option></select>' +
      '<button class="actBtn blue" id="lstDrawBtn" style="min-height:44px">提款到个人账户</button></div>' +
      '<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-top:8px">' +
      '<label style="font-size:12.5px;font-weight:700">还款 ' +
      '<input id="lstRepayWan" type="number" min="0" step="10" placeholder="万元" ' +
      'style="width:96px;min-height:40px;padding:0 8px;background:rgba(255,255,255,.08);' +
      'color:var(--ink);border:1px solid rgba(255,255,255,.14);border-radius:8px"> 万元</label>' +
      '<button class="actBtn" id="lstRepayBtn" style="min-height:44px">还最先到期的一笔</button></div>';
  } else {
    h += _lstEmpty('私人银行还没给你批授信额度，申请之后银行会看你的持股与身家再定。' +
      (credit.note ? '<br>' + _lstEsc(credit.note) : ''));
  }
  var foRows = _lstFamilyOfficeRows(bank.familyOffice);
  h += foRows || '<div style="font-size:12.5px;color:var(--mut);line-height:1.8;margin-top:6px">' +
    '家族办公室还没设立，信托、传承这些事眼下自己盯着。</div>';
  h += '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:12px">' +
    '<button class="actBtn blue" id="lstCreditBtn" style="min-height:44px">申请授信</button></div>' +
    '<h4 style="margin-top:14px">股权质押</h4>' +
    '<div style="font-size:12px;color:var(--mut);line-height:1.8">' +
    '把股份押给银行换一笔钱，押出去的股份锁着动不了；股价跌得太狠，' +
    '银行会让你补押或提前还款，补不上可能被强制处置。' +
    ((bank.pledgeRisk && bank.pledgeRisk.note && bank.pledgeRisk.level !== 'none')
      ? '<br><b style="color:' + (bank.pledgeRisk.level === 'safe' ? 'var(--mut)' : '#FF9D9D') + '">'
        + _lstEsc(bank.pledgeRisk.note) + '</b>' : '') + '</div>' +
    '<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-top:8px">' +
    '<label style="font-size:12.5px;font-weight:700">再质押持股的 ' +
    '<input id="lstPledgePct" type="number" min="0" max="80" step="1" placeholder="如 10" ' +
    'style="width:76px;min-height:40px;padding:0 8px;background:rgba(255,255,255,.08);' +
    'color:var(--ink);border:1px solid rgba(255,255,255,.14);border-radius:8px"> %（累计不超过持股一半）</label>' +
    '<button class="actBtn" id="lstPledgeBtn" style="min-height:44px">办理质押</button>' +
    (_lstNum(credit.marginCallC)
      ? '<button class="actBtn blue" id="lstCollateralBtn" style="min-height:44px">追加担保质押（不提款）</button>'
      : '') +
    '</div>' +
    (_lstNum(credit.marginCallC)
      ? '<div style="font-size:12px;color:var(--mut);line-height:1.8;margin-top:6px">'
        + '追加担保只押股、不提款，个人账户不进钱；押入的股份按质押率抵超额，'
        + '也可以提前还款（提款还款在上面、质押融资还款在下面），或等股价回升。'
        + (credit.marginCall && credit.marginCall.dueDateLabel
          ? '请在' + _lstEsc(credit.marginCall.dueDateLabel) + '前补足，'
            + '逾期未补足银行将冻结新提款，并按超额从个人账户强制提前还款（不扣公司现金）。'
          : '')
        + '</div>'
      : '') +
    '<h4 style="margin-top:14px">质押融资提前还款</h4>' +
    (_pledgeLoan > 0
      ? _lstKv('质押融资还欠', _lstMoneyC(_pledgeLoan) +
          (_lstNum(_pl.overdueC) > 0
            ? '（含逾期款 ' + _lstMoneyC(_pl.overdueC) + '，还款先冲逾期款）' : '')) +
        (_lstNum(_pl.coverageHeadroomC) != null
          ? _lstKv('覆盖余量', _lstMoneyC(_pl.coverageHeadroomC) +
            '（质押市值按质押率 50% 能盖住的数，减去还欠的融资）') : '') +
        (_lstNum(_pl.coverageRatio) != null && _pledgeLoan > 0
          ? (function () {
              var _cr = _lstNum(_pl.coverageRatio);
              var _w = Math.max(0, Math.min(100, _cr / 3 * 100));
              var _col = _cr < 2 ? '#FF9D9D' : _cr < 2.6 ? '#FFCF87' : '#8FE3B0';
              var _word = _cr < 2 ? '按质押率盖不住欠款，要尽快还款或追加担保'
                : _cr < 2.6 ? '刚够盖住，股价再跌就要补' : '盖得住，还有余量';
              return '<div style="margin-top:8px"><div style="display:flex;justify-content:space-between;' +
                'font-size:12px"><span>质押覆盖</span><b style="color:' + _col + '">' +
                _cr.toFixed(2) + ' 倍 · ' + _word + '</b></div>' +
                '<div style="height:8px;border-radius:999px;background:rgba(255,255,255,.10);margin-top:4px">' +
                '<div style="height:8px;border-radius:999px;width:' + _w.toFixed(1) +
                '%;background:' + _col + '"></div></div></div>';
            })() : '') +
        '<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-top:8px">' +
        '<label style="font-size:12.5px;font-weight:700">还款 ' +
        '<input id="lstPledgeRepayWan" type="number" min="0" step="10" placeholder="万元" ' +
        'style="width:96px;min-height:40px;padding:0 8px;background:rgba(255,255,255,.08);' +
        'color:var(--ink);border:1px solid rgba(255,255,255,.14);border-radius:8px"> 万元</label>' +
        '<button class="actBtn" id="lstPledgeRepayBtn" style="min-height:44px">提前还款</button>' +
        '<button class="actBtn blue" id="lstPledgeRepayAllBtn" style="min-height:44px">全部还清</button></div>' +
        '<div id="lstPledgeRepayPreview" style="font-size:12.5px;line-height:1.8;margin-top:10px;' +
        'padding:8px 10px;border:1px solid rgba(201,162,39,.35);border-radius:8px">' +
        '填打算还的金额，这里当场算还完还欠多少、能解押多少、还能用多少。</div>' +
        '<div style="font-size:12px;color:var(--mut);line-height:1.8;margin-top:6px">' +
        '还款只从个人账户出，公司的钱不能直接拿来还；没有提前还款违约金，' +
        '质押融资不另计利息，只有逾期款按原利率上浮 50% 计罚息，还款先冲逾期款、再冲本金。' +
        '还款不自动解押，押着的股份不动；欠款变小，覆盖余量变大，' +
        '能解押的股份和授信还能用的数都跟着变，解押在下面另办。</div>'
      : '<div style="font-size:12px;color:var(--mut);line-height:1.8">' +
        (_pledged > 0 ? '质押融资已经结清，没什么可还的；押着的股份在下面办理解押。'
          : '眼下没有质押融资，没什么可还的。') + '</div>') +
    '<h4 style="margin-top:14px">股权解押</h4>' +
    (_pledged > 0
      ? _lstKv('已质押', _lstShares(_pledged) +
          (_collateral > 0 ? '（含追加担保 ' + _lstShares(_collateral) + '）' : '')) +
        _lstKv('质押融资还欠', _pledgeLoan > 0 ? _lstMoneyC(_pledgeLoan) : '已结清') +
        (_maxUnpledge != null
          ? _lstKv('眼下最多可解押', _lstShares(_maxUnpledge)) : '') +
        '<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-top:8px">' +
        '<label style="font-size:12.5px;font-weight:700">解押 ' +
        '<input id="lstUnpledgeShares" type="number" min="0" step="100" placeholder="股数" ' +
        'style="width:110px;min-height:40px;padding:0 8px;background:rgba(255,255,255,.08);' +
        'color:var(--ink);border:1px solid rgba(255,255,255,.14);border-radius:8px"> 股</label>' +
        '<button class="actBtn" id="lstUnpledgeBtn" style="min-height:44px">办理解押</button>' +
        '<button class="actBtn blue" id="lstUnpledgeAllBtn" style="min-height:44px">全部解押</button></div>' +
        '<div id="lstUnpledgePreview" style="font-size:12.5px;line-height:1.8;margin-top:10px;' +
        'padding:8px 10px;border:1px solid rgba(201,162,39,.35);border-radius:8px">' +
        '填打算解押的股数，这里当场算解押后还押多少、占用与还能用多少。</div>' +
        '<div style="font-size:12px;color:var(--mut);line-height:1.8;margin-top:6px">' +
        '解押只是把股份拿回来，不减少质押融资欠款，个人账户也不进钱；' +
        '剩余质押市值按质押率 50% 须盖住未结清的质押融资，盖不住要先还款。' +
        '追加担保催告还没解除时，解押不能把超额扩大；先释放融资质押的股份，' +
        '追加担保的股份最后动。按 100 股整数倍办，全部解押可一次解清零股；' +
        '股票停牌时解押登记等复牌。</div>'
      : '<div style="font-size:12px;color:var(--mut);line-height:1.8">' +
        '眼下没有质押股份，没什么可解押的。</div>') +
    '<div id="lstCreditMsg" style="font-size:12.5px;font-weight:800;margin-top:8px"></div></div>';
  return h;
}
function _lstFounderPrepHtml(status, bank) {
  var stage = status && status.stage ? String(status.stage) : '';
  var h = '<div class="miniCard glass" style="border:1px solid rgba(201,162,39,.35)">' +
    '<h4>私人银行要等上市之后</h4>' +
    '<div style="font-size:12.5px;color:var(--mut);line-height:1.8">' +
    '公司还没上市，你手里的股份没有市价，银行也没法按股价给你授信。' +
    (stage ? '筹备走到「' + _lstEsc(stage) + '」这一步，' : '') +
    '上市之后，这里会摆上你的身家估值、持股锁定期、分红税务与减持窗口。</div></div>';
  /* 现有个人账户要点：优先私人银行读数，其次个人账户汇总，再其次创始人总览 */
  var cashC = bank ? _lstNum(bank.cashC) : null;
  var netC = bank ? _lstNum(bank.netWorthC) : null;
  if (cashC == null && typeof capAccountSummary === 'function') {
    try {
      var sum = capAccountSummary('founder');
      if (sum) {
        cashC = _lstNum(sum.bankC);
        if (sum.netWorth) netC = _lstNum(sum.netWorth.netC);
      }
    } catch (e) {}
  }
  if (cashC == null && typeof fdrOverview === 'function') {
    try {
      var ov = fdrOverview();
      if (ov) {
        if (_lstNum(ov.bankYuan) != null) cashC = _lstNum(ov.bankYuan) * 100;
        if (_lstNum(ov.netWorthYuan) != null) netC = _lstNum(ov.netWorthYuan) * 100;
      }
    } catch (e) {}
  }
  h += '<div class="miniCard glass" style="margin-top:10px"><h4>眼下的个人账户</h4>';
  if (cashC != null || netC != null) {
    if (cashC != null) h += _lstKv('个人银行余额', _lstMoneyC(cashC));
    if (netC != null) h += _lstKv('个人净资产', _lstMoneyC(netC));
  } else {
    h += _lstEmpty('个人账户的数还没送到，去「个人财务」页签能看到流水。');
  }
  h += '<div style="font-size:12.5px;line-height:1.8;margin-top:6px">' +
    '私人开销只能花个人账户的钱；公司的钱要走工资、年终奖、分红这些正路才能进来，' +
    '直接拿公司的钱买私人东西，会被审计盯上。</div>' +
    '<div style="font-size:12.5px;line-height:1.8">' +
    '上市之后，你的股份先锁定期、后分批解禁；想减持要提前披露，' +
    '分红按持股到账并扣税——这些都会记在这一页。</div></div>';
  return h;
}
function capRenderFounderBank(body, st, el, B, d) {
  if (!body) return false;
  var status = _lstStatus();
  var bank = _lstFounderBank();
  if (!status || !status.listed || !bank) {
    body.innerHTML = _lstFounderPrepHtml(status, bank);
    return true;
  }
  var h = '<div style="display:flex;gap:10px;flex-wrap:wrap;align-items:center;margin-bottom:10px">' +
    '<h4 style="margin:0;font-size:17px">创始人股权账户</h4>' +
    _lstPill('控股股东', 'gold') +
    ((status.name || status.code)
      ? '<span style="font-size:12.5px;color:var(--mut)">' +
        _lstEsc(status.name || '') +
        (status.code ? '（' + _lstEsc(status.code) + '）' : '') + '</span>' : '') +
    '</div>';
  h += _lstFounderKpiHtml(bank, status);
  h += '<div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:10px;align-items:flex-start">' +
    _lstHoldingsHtml(bank) + _lstAllocationHtml(bank) + '</div>';
  h += '<div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:10px;align-items:flex-start">' +
    _lstDividendsHtml(bank) + _lstReduceHtml(bank) + _lstCreditHtml(bank) + '</div>';
  body.innerHTML = h;
  _lstRaf(function () { _lstDrawAllocation(body, bank); });
  _lstBindReducePreview(body, bank);

  var reduceBtn = _lstQ(body, '#lstReduceBtn');
  if (reduceBtn && reduceBtn.addEventListener) {
    reduceBtn.addEventListener('click', function () {
      var w = bank.reduceWindow || {};
      var quota = _lstNum(w.quotaShares);
      var inpS = _lstQ(body, '#lstReduceShares'), inpM = _lstQ(body, '#lstReduceMethod');
      var shares = inpS ? parseFloat(inpS.value) : NaN;
      var msg0 = _lstQ(body, '#lstReduceMsg');
      if (!isFinite(shares) || shares <= 0) {
        if (msg0) { msg0.textContent = '先填这一轮打算减多少股。'; msg0.style.color = '#FF9D9D'; }
        return;
      }
      if (!_lstConfirm('预披露减持计划？\n披露之后要等 15 个交易日才能开始卖' +
        (quota != null ? '，这一轮最多减 ' + _lstShares(quota) : '') +
        '。公告一出，市场都看得见。')) return;
      var r = null, hasEntry = typeof capFounderReducePreclose === 'function';
      if (hasEntry) { try { r = capFounderReducePreclose(shares, inpM ? inpM.value : 'auction'); } catch (e) { r = null; } }
      var msg = _lstQ(body, '#lstReduceMsg');
      if (hasEntry && r && r.ok) {
        _lstToast(r.reason || '减持计划已经预披露，15 个交易日后可以开始卖');
        capRenderFounderBank(body, st, el, B, d);
        return;
      }
      var reason = hasEntry
        ? ((r && r.reason) || '预披露没办成，稍后再试')
        : '预披露的通道还没开通，先把计划想清楚：减多少、为什么减，公告里都要写明。';
      if (msg) { msg.textContent = reason; msg.style.color = '#F5C86B'; }
      _lstToast(reason);
    });
  }
  var sellBtn = _lstQ(body, '#lstSellBtn');
  if (sellBtn && sellBtn.addEventListener) {
    sellBtn.addEventListener('click', function () {
      var inp = _lstQ(body, '#lstSellShares');
      var shares = inp ? parseFloat(inp.value) : NaN;
      var msg0 = _lstQ(body, '#lstReduceMsg');
      if (!isFinite(shares) || shares <= 0) {
        if (msg0) { msg0.textContent = '先填这次打算卖多少股。'; msg0.style.color = '#FF9D9D'; }
        return;
      }
      var pv = null;
      if (typeof capFounderReducePreview === 'function') {
        try { pv = capFounderReducePreview(shares); } catch (e) { pv = null; }
      }
      if (!_lstConfirm('卖出 ' + _lstShares(shares) + '？\n成交按当日股价，扣佣金、印花税、过户费与限售股个税后进个人账户' +
        (pv && pv.ok ? '；预计成交额 ' + _lstMoneyC(pv.grossC) + '、个税 ' + _lstMoneyC(pv.taxC) +
          '、税后净额 ' + _lstMoneyC(pv.netC) : '') +
        '；进展公告一出，股价先承压。')) return;
      var r = null;
      if (typeof capFounderReduceExecute === 'function') {
        try { r = capFounderReduceExecute(shares); } catch (e) { r = null; }
      }
      var msg = _lstQ(body, '#lstReduceMsg');
      if (r && r.ok) {
        _lstToast(r.reason || '成交了，净额已进个人账户');
        capRenderFounderBank(body, st, el, B, d);
        return;
      }
      var reason = (r && r.reason) || '成交没办成，稍后再试';
      if (msg) { msg.textContent = reason; msg.style.color = '#F5C86B'; }
      _lstToast(reason);
    });
  }
  var drawBtn = _lstQ(body, '#lstDrawBtn');
  if (drawBtn && drawBtn.addEventListener) {
    drawBtn.addEventListener('click', function () {
      var inp = _lstQ(body, '#lstDrawWan'), termInp = _lstQ(body, '#lstDrawTerm');
      var wan = inp ? parseFloat(inp.value) : NaN;
      var msg0 = _lstQ(body, '#lstCreditMsg');
      if (!isFinite(wan) || wan <= 0) {
        if (msg0) { msg0.textContent = '先填这次打算提多少万元。'; msg0.style.color = '#FF9D9D'; }
        return;
      }
      if (!_lstConfirm('提款 ' + wan + ' 万元到个人账户？\n每月付息从个人账户真扣，到期还本；逾期罚息上浮 50%，信用等级会降。')) return;
      var r = null;
      if (typeof capFounderCreditDraw === 'function') {
        try { r = capFounderCreditDraw(Math.round(wan * 1000000), termInp ? parseInt(termInp.value, 10) : 12); } catch (e) { r = null; }
      }
      var msg = _lstQ(body, '#lstCreditMsg');
      if (r && r.ok) {
        _lstToast(r.reason || '提款到账了');
        capRenderFounderBank(body, st, el, B, d);
        return;
      }
      var reason = (r && r.reason) || '提款没办成，稍后再试';
      if (msg) { msg.textContent = reason; msg.style.color = '#F5C86B'; }
      _lstToast(reason);
    });
  }
  var repayBtn = _lstQ(body, '#lstRepayBtn');
  if (repayBtn && repayBtn.addEventListener) {
    repayBtn.addEventListener('click', function () {
      var inp = _lstQ(body, '#lstRepayWan');
      var wan = inp ? parseFloat(inp.value) : NaN;
      var msg0 = _lstQ(body, '#lstCreditMsg');
      if (!isFinite(wan) || wan <= 0) {
        if (msg0) { msg0.textContent = '先填这次打算还多少万元。'; msg0.style.color = '#FF9D9D'; }
        return;
      }
      if (!_lstConfirm('从个人账户还款 ' + wan + ' 万元？\n先还逾期款与利息，再还本金。')) return;
      var r = null;
      if (typeof capFounderCreditRepay === 'function') {
        try { r = capFounderCreditRepay(null, Math.round(wan * 1000000)); } catch (e) { r = null; }
      }
      var msg = _lstQ(body, '#lstCreditMsg');
      if (r && r.ok) {
        _lstToast(r.reason || '还款办好了');
        capRenderFounderBank(body, st, el, B, d);
        return;
      }
      var reason = (r && r.reason) || '还款没办成，稍后再试';
      if (msg) { msg.textContent = reason; msg.style.color = '#F5C86B'; }
      _lstToast(reason);
    });
  }
  var creditBtn = _lstQ(body, '#lstCreditBtn');
  if (creditBtn && creditBtn.addEventListener) {
    creditBtn.addEventListener('click', function () {
      if (!_lstConfirm('向私人银行申请授信？\n银行会看你的持股、市值与质押情况再定额度，' +
        '批下来的额度用了要付息、到期要还。')) return;
      var r = null, hasEntry = typeof capFounderCreditApply === 'function';
      if (hasEntry) { try { r = capFounderCreditApply(); } catch (e) { r = null; } }
      var msg = _lstQ(body, '#lstCreditMsg');
      if (hasEntry && r && r.ok) {
        _lstToast(r.reason || '授信申请递上去了，银行看完持股情况会回话');
        capRenderFounderBank(body, st, el, B, d);
        return;
      }
      var reason = hasEntry
        ? ((r && r.reason) || '申请没递成，稍后再试')
        : '申请授信的通道还没开通，额度眼下以页面上写的为准。';
      if (msg) { msg.textContent = reason; msg.style.color = '#F5C86B'; }
      _lstToast(reason);
    });
  }
  var pledgeBtn = _lstQ(body, '#lstPledgeBtn');
  if (pledgeBtn && pledgeBtn.addEventListener) {
    pledgeBtn.addEventListener('click', function () {
      var inp = _lstQ(body, '#lstPledgePct');
      var pct = inp ? parseFloat(inp.value) : NaN;
      var msg = _lstQ(body, '#lstCreditMsg');
      if (!isFinite(pct) || pct < 0) {
        if (msg) { msg.textContent = '先填再质押的比例，如 10 表示再押出持股的一成。'; msg.style.color = '#FF9D9D'; }
        return;
      }
      if (!_lstConfirm('再质押持股的 ' + pct + '%？\n这是新押一笔，累计质押不超过持股一半；押出去的股份锁着动不了，' +
        '股价大跌时银行会让你补押或提前还款。')) return;
      var r = null;
      if (typeof capFounderPledge === 'function') {
        try { r = capFounderPledge(pct); } catch (e) { r = null; }
      }
      if (r && r.ok) {
        _lstToast(r.reason || '质押办好了，钱会进个人账户');
        capRenderFounderBank(body, st, el, B, d);
        return;
      }
      var reason = (r && r.reason) || '质押没办成，稍后再试';
      if (msg) { msg.textContent = reason; msg.style.color = '#FF9D9D'; }
      _lstToast(reason);
    });
  }
  var collateralBtn = _lstQ(body, '#lstCollateralBtn');
  if (collateralBtn && collateralBtn.addEventListener) {
    collateralBtn.addEventListener('click', function () {
      var inp = _lstQ(body, '#lstPledgePct');
      var pct = inp ? parseFloat(inp.value) : NaN;
      var msg = _lstQ(body, '#lstCreditMsg');
      if (!isFinite(pct) || pct <= 0) {
        if (msg) { msg.textContent = '先填追加担保的比例，如 10 表示再押出持股的一成。'; msg.style.color = '#FF9D9D'; }
        return;
      }
      if (!_lstConfirm('追加担保质押持股的 ' + pct + '%？\n只押股、不提款，个人账户不进钱；'
        + '押入的股份按质押率抵超额，累计质押不超过持股一半。'
        + '逾期未补足，银行将冻结新提款，并按超额从个人账户强制提前还款（不扣公司现金）。')) return;
      var r = null;
      if (typeof capFounderPledgeCollateral === 'function') {
        try { r = capFounderPledgeCollateral(pct); } catch (e) { r = null; }
      }
      if (r && r.ok) {
        _lstToast(r.reason || '追加担保办好了');
        capRenderFounderBank(body, st, el, B, d);
        return;
      }
      var reason = (r && r.reason) || '追加担保没办成，稍后再试';
      if (msg) { msg.textContent = reason; msg.style.color = '#FF9D9D'; }
      _lstToast(reason);
    });
  }
  var unpledgeInp = _lstQ(body, '#lstUnpledgeShares');
  var unpledgeBox = _lstQ(body, '#lstUnpledgePreview');
  var updateUnpledgePreview = function () {
    if (!unpledgeBox) return;
    var shares = unpledgeInp ? parseFloat(unpledgeInp.value) : NaN;
    if (!isFinite(shares)) {
      var pledged0 = bank.pledge && bank.pledge.shares != null
        ? _lstNum(bank.pledge.shares) : null;
      var max0 = bank.pledge ? _lstNum(bank.pledge.maxUnpledgeShares) : null;
      unpledgeBox.innerHTML = '填打算解押的股数，这里当场算解押后还押多少、占用与还能用多少。' +
        (pledged0 > 0 && max0 != null
          ? '<br>已质押 ' + _lstShares(pledged0) + '，眼下最多可解押 ' +
            _lstShares(max0) + '。' : '');
      return;
    }
    var p = null;
    if (typeof capFounderUnpledgePreview === 'function') {
      try { p = capFounderUnpledgePreview(shares); }
      catch (e) { p = null; }
    }
    unpledgeBox.innerHTML = _lstUnpledgePreviewHtml(p);
  };
  if (unpledgeInp && unpledgeInp.addEventListener) {
    unpledgeInp.addEventListener('input', updateUnpledgePreview);
    unpledgeInp.addEventListener('change', updateUnpledgePreview);
  }
  updateUnpledgePreview();
  var doUnpledge = function (shares) {
    var msg = _lstQ(body, '#lstCreditMsg');
    if (!isFinite(shares) || shares <= 0) {
      if (msg) { msg.textContent = '先填这次打算解押多少股，或点全部解押。'; msg.style.color = '#FF9D9D'; }
      return;
    }
    var pv = null;
    if (typeof capFounderUnpledgePreview === 'function') {
      try { pv = capFounderUnpledgePreview(shares); } catch (e) { pv = null; }
    }
    if (pv && !pv.ok) {
      if (msg) { msg.textContent = pv.reason; msg.style.color = '#FF9D9D'; }
      _lstToast(pv.reason);
      updateUnpledgePreview();
      return;
    }
    if (!_lstConfirm('解押 ' + _lstShares(shares) + '？\n'
      + (pv ? '解押后还押着 ' + _lstShares(pv.remainingPledgedShares)
        + '，质押融资还欠 ' + (_lstNum(pv.pledgeLoanC) > 0
          ? _lstMoneyC(pv.pledgeLoanC) : '已结清')
        + '（解押不减少欠款、个人账户不进钱）'
        + (pv.creditApproved ? '；授信占用 ' + _lstMoneyC(pv.usedC)
          + '、还能用 ' + _lstMoneyC(pv.availableAfterC) : '') + '。\n' : '')
      + '持股不变，限售期内的股份解押后仍卖不了；公告一出，市场都看得见。')) return;
    var r = null;
    if (typeof capFounderUnpledge === 'function') {
      try { r = capFounderUnpledge(shares); } catch (e) { r = null; }
    }
    if (r && r.ok) {
      _lstToast(r.reason || '解押办好了');
      capRenderFounderBank(body, st, el, B, d);
      return;
    }
    var reason = (r && r.reason) || '解押的通道还没开通，稍后再试';
    if (msg) { msg.textContent = reason; msg.style.color = '#FF9D9D'; }
    _lstToast(reason);
    updateUnpledgePreview();
  };
  var unpledgeBtn = _lstQ(body, '#lstUnpledgeBtn');
  if (unpledgeBtn && unpledgeBtn.addEventListener) {
    unpledgeBtn.addEventListener('click', function () {
      doUnpledge(unpledgeInp ? parseFloat(unpledgeInp.value) : NaN);
    });
  }
  var unpledgeAllBtn = _lstQ(body, '#lstUnpledgeAllBtn');
  if (unpledgeAllBtn && unpledgeAllBtn.addEventListener) {
    unpledgeAllBtn.addEventListener('click', function () {
      var pledged = bank.pledge && bank.pledge.shares != null
        ? _lstNum(bank.pledge.shares)
        : _lstNum(bank.holding && bank.holding.pledgedShares);
      doUnpledge(pledged);
    });
  }
  var pledgeRepayInp = _lstQ(body, '#lstPledgeRepayWan');
  var pledgeRepayBox = _lstQ(body, '#lstPledgeRepayPreview');
  var updatePledgeRepayPreview = function () {
    if (!pledgeRepayBox) return;
    var wan = pledgeRepayInp ? parseFloat(pledgeRepayInp.value) : NaN;
    if (!isFinite(wan)) {
      var loan0 = bank.pledge ? _lstNum(bank.pledge.loanC) : null;
      pledgeRepayBox.innerHTML =
        '填打算还的金额，这里当场算还完还欠多少、能解押多少、还能用多少。' +
        (loan0 > 0 ? '<br>质押融资还欠 ' + _lstMoneyC(loan0) +
          '，点全部还清就是一次结清。' : '');
      return;
    }
    var p = null;
    if (typeof capFounderPledgeRepayPreview === 'function') {
      try { p = capFounderPledgeRepayPreview(Math.round(wan * 1000000)); }
      catch (e) { p = null; }
    }
    pledgeRepayBox.innerHTML = _lstPledgeRepayPreviewHtml(p);
  };
  if (pledgeRepayInp && pledgeRepayInp.addEventListener) {
    pledgeRepayInp.addEventListener('input', updatePledgeRepayPreview);
    pledgeRepayInp.addEventListener('change', updatePledgeRepayPreview);
  }
  updatePledgeRepayPreview();
  var doPledgeRepay = function (amountC) {
    var msg = _lstQ(body, '#lstCreditMsg');
    var pv = null;
    if (typeof capFounderPledgeRepayPreview === 'function') {
      try { pv = capFounderPledgeRepayPreview(amountC); } catch (e) { pv = null; }
    }
    if (pv && !pv.ok) {
      if (msg) { msg.textContent = pv.reason; msg.style.color = '#FF9D9D'; }
      _lstToast(pv.reason);
      updatePledgeRepayPreview();
      return;
    }
    if (!_lstConfirm('从个人账户提前偿还质押融资 ' + _lstMoneyC(amountC) + '？\n' +
      (pv ? '还完还欠 ' + (_lstNum(pv.loanAfterC) > 0
          ? _lstMoneyC(pv.loanAfterC) : '零，融资结清') +
        '，眼下最多可解押 ' + _lstShares(pv.maxUnpledgeAfterShares) +
        (pv.creditApproved ? '，授信还能用 ' + _lstMoneyC(pv.availableAfterC) : '') +
        '。\n' : '') +
      '没有提前还款违约金，公司现金不动；还款不自动解押，公告一出，市场都看得见。')) return;
    var r = null;
    if (typeof capFounderPledgeRepay === 'function') {
      try { r = capFounderPledgeRepay(amountC); } catch (e) { r = null; }
    }
    if (r && r.ok) {
      _lstToast(r.reason || '还款办好了');
      capRenderFounderBank(body, st, el, B, d);
      return;
    }
    var reason = (r && r.reason) || '还款的通道还没开通，稍后再试';
    if (msg) { msg.textContent = reason; msg.style.color = '#FF9D9D'; }
    _lstToast(reason);
    updatePledgeRepayPreview();
  };
  var pledgeRepayBtn = _lstQ(body, '#lstPledgeRepayBtn');
  if (pledgeRepayBtn && pledgeRepayBtn.addEventListener) {
    pledgeRepayBtn.addEventListener('click', function () {
      var wan = pledgeRepayInp ? parseFloat(pledgeRepayInp.value) : NaN;
      var msg = _lstQ(body, '#lstCreditMsg');
      if (!isFinite(wan) || wan <= 0) {
        if (msg) { msg.textContent = '先填这次打算还多少万元，或点全部还清。'; msg.style.color = '#FF9D9D'; }
        return;
      }
      doPledgeRepay(Math.round(wan * 1000000));
    });
  }
  var pledgeRepayAllBtn = _lstQ(body, '#lstPledgeRepayAllBtn');
  if (pledgeRepayAllBtn && pledgeRepayAllBtn.addEventListener) {
    pledgeRepayAllBtn.addEventListener('click', function () {
      var loan = bank.pledge ? _lstNum(bank.pledge.loanC) : null;
      doPledgeRepay(loan);
    });
  }
  return true;
}

LISTEDUI_READY = true;
