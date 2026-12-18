/* ================= 城市总览 · 动态渲染（sandbox/citypanel-render.js 拼入） =================
 * 数据唯一来源：sandbox/citystats.js（CITY_REAL_BY_CITY 三城真实数据 + GAME/SIM 派生指标），
 * 本文件只做格式化与渲染，不算数、不编数。文案只写游戏世界里的事。 */

/* ---- 格式化（只格式化，不改数值；缺失的真实数（null）显示「暂无」，不编数） ---- */
function cpWan(n) { if (n == null || !isFinite(n)) return '暂无'; return (n / 10000).toLocaleString('zh-CN', { minimumFractionDigits: 1, maximumFractionDigits: 1 }) + ' 万'; }
function cpYi(n, d) { if (n == null || !isFinite(n)) return '暂无'; return '¥' + (n / 100000000).toLocaleString('zh-CN', { minimumFractionDigits: (d == null ? 2 : d), maximumFractionDigits: (d == null ? 2 : d) }) + ' 亿'; }
function cpMoney(n) { if (n == null || !isFinite(n)) return '暂无'; return n >= 100000000 ? cpYi(n, 2) : '¥' + Math.round(n / 10000).toLocaleString('zh-CN') + '万'; }
function cpPct(x, d) { if (x == null || !isFinite(x)) return '暂无'; return (x * 100).toFixed(d == null ? 3 : d) + '%'; }
function cpHHMM(h, m) { return String(h).padStart(2, '0') + ':' + String(m).padStart(2, '0'); }
function cpSet(id, txt) { var el = document.getElementById(id); if (el) el.textContent = txt; }

/* ---- 商圈热力图：真数据驱动；citystats 未加载时回退旧静态色块 ---- */
function drawCityHeatPanel(v) {
  var cv = document.getElementById('heatCv'); if (!cv) return;
  var x = cv.getContext('2d');
  if (typeof cityDrawHeat === 'function') { cityDrawHeat(x, cv.width, cv.height, (v && v.day) || (typeof gDay !== 'undefined' ? gDay : 214), v && v.city); return; }
  x.fillStyle = '#0A1A2C'; x.fillRect(0, 0, cv.width, cv.height);
  x.strokeStyle = 'rgba(83,183,245,.25)'; x.lineWidth = 5; x.beginPath(); x.moveTo(0, cv.height * .62); x.bezierCurveTo(cv.width * .3, cv.height * .45, cv.width * .55, cv.height * .75, cv.width, cv.height * .5); x.stroke();
  var blobs = [[.62, .38, 90, '#FF5A4D'], [.66, .42, 60, '#FFB03A'], [.30, .55, 55, '#FFB03A'], [.45, .68, 48, '#F5C86B'], [.82, .6, 42, '#F5C86B'], [.15, .3, 36, '#53B7F5'], [.88, .25, 30, '#53B7F5'], [.5, .2, 26, '#7BC98F']];
  for (var i = 0; i < blobs.length; i++) {
    var b = blobs[i], g = x.createRadialGradient(b[0] * cv.width, b[1] * cv.height, 2, b[0] * cv.width, b[1] * cv.height, b[2]);
    g.addColorStop(0, b[3]); g.addColorStop(1, 'rgba(0,0,0,0)');
    x.globalAlpha = .75; x.fillStyle = g; x.beginPath(); x.arc(b[0] * cv.width, b[1] * cv.height, b[2], 0, 6.29); x.fill();
  }
  x.globalAlpha = 1;
}
function drawCityCurvePanel(v) {
  var cv = document.getElementById('cpCurveCv'); if (!cv) return;
  var x = cv.getContext('2d');
  if (typeof cityDrawCurve === 'function') { cityDrawCurve(x, cv.width, cv.height, v.day, (typeof gMin !== 'undefined' ? gMin : 630), v && v.city); return; }
}

/* ---- 各区排行 / 竞争动态（面板本体小表） ---- */
/* 各区排行：无真实来源的格子（客流/营收/人均消费/竞品数）显示「暂无」，
 * 我们门店数/我们营收是游戏内真实数据，正常显示 */
function cpDistrictRowsHTML(districts) {
  return '<table class="cpTbl"><tr><th>商圈</th><th class="r">今日商圈客流</th><th class="r">今日商圈营收</th><th class="r">我方/竞品门店</th></tr>' +
    districts.map(function (d) {
      /* v1.9 顾客到店（SIM V2 阶段 2）：每行商圈下方加一行「今天这个商圈来了多少人、
       * 去了谁家」（我们店来了多少人、去了附近对手店多少人，商圈合计、不分品牌）；
       * 只读 CUST2UI 适配层（typeof 守卫），无日统计时不加行，不现编对手数。 */
      var line = '';
      try { if (typeof CUST2UI !== 'undefined' && CUST2UI && typeof CUST2UI.zoneLineHTML === 'function') line = CUST2UI.zoneLineHTML(d) || ''; } catch (e) { line = ''; }
      var flowTxt = (d.flowToday == null) ? '暂无' : cpWan(d.flowToday) + '人';
      var revTxt = (d.revToday == null) ? '暂无' : cpMoney(d.revToday);
      var compTxt = (d.comp == null) ? '暂无' : d.comp + ' 家';
      var row = '<tr><td>' + d.name + '</td><td class="r">' + flowTxt + '</td><td class="r">' + revTxt + '</td><td class="r">' + d.ourStores + ' / ' + compTxt + '</td></tr>';
      if (line) row += '<tr><td colspan="4" style="font-size:11.5px;color:var(--mut);font-weight:700;padding:2px 8px 8px">' + line + '</td></tr>';
      return row;
    }).join('') + '</table>';
}
/* 竞争动态是广州本地数据：切到别的城市时不展示广州竞品，显示暂无 */
function cpRivalsHTML(r, city) {
  if (city && city !== '广州') return '<div class="cpNote">暂无竞品数据。</div>';
  if (!r) return '<div class="cpNote">暂无竞品数据。</div>';
  var top = (r.rivals && r.rivals[0]) || null;
  var h = '';
  if (top) h += '<div class="cpNote"><b>' + top.name + '</b> · 广州 ' + top.stores + ' 家 · ' + top.dynamic + '<span class="pill ' + (top.threat === '高' ? 'warn' : top.threat === '中' ? 'mid' : '') + '">威胁' + top.threat + '</span></div>';
  h += '<div class="cpNote">我们口碑 <b>' + r.ourRating.toFixed(1) + ' 分</b> · 好评率 <b>' + Math.round(r.ourPositiveRate * 100) + '%</b>（' + (r.reviewCount || 0) + ' 条评价）</div>';
  if (r.events && r.events.length) h += '<div class="cpNote">今日：' + r.events[0].tx + '</div>';
  else h += '<div class="cpNote">今日暂无竞品新动态。</div>';
  return h;
}

/* ---- 面板刷新：2 秒间隔 + GAME time/stores 事件 + 启动时各调一次；
 * 变化键（天/小时/营收百元档/天气/门店数/份额记录数）不变时跳过，避免无谓重绘 ---- */
var _cpKey = '';
function refreshCityPanel() {
  var p = document.getElementById('cityPanel'); if (!p) return;
  /* 份额历史滚动记录：午夜结算后把昨天记进 sidecar（每天 1 条，满 7 天后成图） */
  try { if (typeof cityHistRecord === 'function') cityHistRecord(); } catch (e) {}
  var v = null;
  try { v = (typeof GAME !== 'undefined' && GAME.sel && GAME.sel.cityPanelValues) ? GAME.sel.cityPanelValues() : (typeof cityPanelValues === 'function' ? cityPanelValues(gDay, gMin) : null); } catch (e) { v = null; }
  if (!v) return;
  var key = [v.city, v.day, Math.floor(gMin / 60), Math.round(v.ourRev / 100), v.weather.name, v.cityStores, v.shareTrend.recorded].join('|');
  if (key === _cpKey) return; _cpKey = key;
  /* 面板标题、年份、出处标注随城市切换（.cn/.ct/.cpSrc 与「行无疆在×」、
   * 「×门店」行、门店数来源行都在 twin.html 静态写死为广州，这里按当前城市改写） */
  try {
    var cp = document.getElementById('cityPanel');
    if (cp) {
      var cn = cp.querySelector('.cityHead .cn'); if (cn) cn.textContent = v.cityName;
      var ct = cp.querySelector('.cityHead .ct'); if (ct) ct.textContent = v.tag;
      var cs = cp.querySelector('.cityHead .cpSrc'); if (cs) cs.textContent = v.sourceShort;
      var cap = cp.querySelector('.rings + .cpCap');
      if (cap) cap.textContent = (v.city === '广州') ? ('门店数来源：' + v.storeSource) : '全市餐饮门店数暂无可信来源';
      var secs = cp.querySelectorAll('.cpSec .cpT');
      if (secs && secs.length) secs[0].textContent = '行无疆在' + v.city;
      var spans = cp.querySelectorAll('.cpSec .cpRow span');
      if (spans && spans.length) spans[0].textContent = v.city + '门店';
    }
  } catch (e) {}
  /* 人口/GDP 是基数年的数（v.baseYear），与今年约数的
   * 门店数、按增速推算的市场额并排时把年份标在数后
   * 面，免得当成今年的数（v4.15 合理性遗留） */
  var baseYr = v.baseYear ? '（' + v.baseYear + '年）' : '';
  cpSet('cpPop', cpWan(v.pop) + (v.pop == null ? '' : baseYr));
  cpSet('cpGdp', cpYi(v.gdp, 1) + (v.gdp == null ? '' : baseYr));
  cpSet('cpGdpPc', '¥' + Math.round(v.gdpPc).toLocaleString('zh-CN'));
  cpSet('cpRetail', cpYi(v.retail, 1));
  cpSet('cpReg', v.entities == null ? '暂无' : cpWan(v.entities) + '家');
  cpSet('cpMktDay', cpMoney(v.mktDaySoFar));
  cpSet('cpMktDaySub', v.mktAnnual == null ? '暂无全年数据' : '年均 ' + cpYi(v.mktAnnual / 365, 2) + '/天');
  cpSet('cpStores', v.stores == null ? '暂无' : cpWan(v.stores) + '家');
  cpSet('cpStoresSub', v.compNet == null ? '暂无净变化数据' : '接管以来净变化 ' + (v.compNet >= 0 ? '+' : '') + v.compNet + ' 家');
  cpSet('cpGzStores', v.cityStores + ' 家');
  cpSet('cpOurRev', (typeof fmt === 'function' ? fmt(v.ourRev) : '¥' + v.ourRev));
  cpSet('cpShare', cpPct(v.share, 3));
  cpSet('cpCurveCap', v.curve.total == null ? '暂无全市客流数据' : '全市今日客流 ' + cpWan(v.curve.total) + '人 · 截至 ' + cpHHMM(v.curve.nowHour, v.curve.nowMin) + ' 已到 ' + cpWan(v.curve.soFar) + '人');
  var dd = document.getElementById('cpDistricts'); if (dd) dd.innerHTML = cpDistrictRowsHTML(v.districts);
  var rr = document.getElementById('cpRivals'); if (rr) rr.innerHTML = cpRivalsHTML(v.rivals, v.city) + cpCompetitionHTML(v);
  drawCityHeatPanel(v);
  drawCityCurvePanel(v);
}

/* ---- 「更多」展开：广州市场 sheet ---- */
function cityShareRows(days) {
  var t = (typeof GAME !== 'undefined' && GAME.sel && GAME.sel.cityShareTrend) ? GAME.sel.cityShareTrend(days) : (typeof cityShareTrend === 'function' ? cityShareTrend(days) : { rows: [], recorded: 0 });
  return t;
}
function cityInitShareChart(days) {
  var box = document.getElementById('chShare'); if (!box) return;
  var t = cityShareRows(days);
  var note = document.getElementById('chShareNote');
  if (!t.rows || t.rows.length < 2) {
    if (note) note.textContent = '份额走势收集中，已记录 ' + (t.recorded || 0) + ' 天，满 7 天后成图。';
    box.style.display = 'none';
    return;
  }
  box.style.display = '';
  if (note) note.textContent = '近 ' + t.rows.length + ' 天平均份额 ' + cpPct(t.avg, 3) + ' · 已记录 ' + t.recorded + ' 天';
  if (typeof echarts === 'undefined') return;
  if (window._chShare) { try { window._chShare.dispose(); } catch (e) {} }
  var c = echarts.init(box);
  c.setOption({
    tooltip: { trigger: 'axis', formatter: function (ps) { var p = ps[0]; return p.name + '<br>份额 ' + (p.value * 100).toFixed(3) + '% · 当日我方营收 ¥' + Math.round(t.rows[p.dataIndex].ourRev).toLocaleString('zh-CN'); } },
    grid: { left: 56, right: 20, top: 30, bottom: 34 },
    xAxis: { type: 'category', data: t.rows.map(function (r) { return r.date; }), axisLabel: { color: '#8FA6BE' }, axisLine: { lineStyle: { color: 'rgba(255,255,255,.22)' } } },
    yAxis: { type: 'value', name: '份额 %', axisLabel: { color: '#8FA6BE', formatter: function (v) { return (v * 100).toFixed(3); } }, axisLine: { lineStyle: { color: 'rgba(255,255,255,.22)' } }, splitLine: { lineStyle: { color: 'rgba(255,255,255,.07)' } } },
    series: [{ name: '占全市份额', type: 'line', smooth: true, symbol: 'circle', symbolSize: 6, data: t.rows.map(function (r) { return r.share; }), itemStyle: { color: '#F5C86B' }, lineStyle: { width: 2.4, color: '#F5C86B' }, areaStyle: { color: 'rgba(245,200,107,.12)' } }]
  });
  window._chShare = c;
  if (typeof sheetCharts !== 'undefined') sheetCharts.push(c);
}
function cityMarketBlocksHTML() {
  var v = null;
  try { v = (typeof GAME !== 'undefined' && GAME.sel && GAME.sel.cityPanelValues) ? GAME.sel.cityPanelValues() : cityPanelValues(gDay, gMin); } catch (e) { v = null; }
  if (!v) return '<div class="cpNote">市场数据尚未就绪。</div>';
  var h = '<div class="kpiRow">' + [
    ['今日全市餐饮消费（到现在）', cpMoney(v.mktDaySoFar), v.mktAnnual == null ? '暂无全年餐饮收入数据' : '年均 ' + cpYi(v.mktAnnual / 365, 2) + '/天'],
    ['全市餐饮门店（今年约数）', v.stores == null ? '暂无' : cpWan(v.stores) + '家', v.compNet == null ? '暂无净变化数据' : '接管以来净变化 ' + (v.compNet >= 0 ? '+' : '') + v.compNet + ' 家'],
    ['行无疆在' + v.city, v.cityStores + ' 家', '本市今日营收 ' + (typeof fmt === 'function' ? fmt(v.ourRev) : '¥' + v.ourRev)],
    ['占全市份额（今日开门至今）', cpPct(v.share, 3), '本市' + v.cityStores + '家今日营收 ÷ 全市今日消费，同为开门至今' + (v.shareTrend.recorded ? ' · 近 7 天平均 ' + cpPct(v.shareTrend.avg, 3) : '')]
  ].map(function (x) { return '<div class="kpiS glass"><div class="l">' + x[0] + '</div><div class="v">' + x[1] + '</div><div class="d">' + x[2] + '</div></div>'; }).join('') + '</div>';
  h += '<div class="miniCard glass"><h4>各区商圈排行 · 今日</h4><table class="pl"><tr><th>商圈</th><th class="r">今日商圈客流</th><th class="r">今日商圈营收</th><th class="r">人均消费</th><th class="r">我方门店</th><th class="r">竞品门店</th></tr>' +
    v.districts.map(function (d) {
      /* v1.9 顾客到店（SIM V2 阶段 2）：每行商圈下方加一行「今天这个商圈来了多少人、
       * 去了谁家」（我们店来了多少人、去了附近对手店多少人，商圈合计、不分品牌）；
       * 只读 CUST2UI 适配层（typeof 守卫），无日统计时不加行，不现编对手数。 */
      var line = '';
      try { if (typeof CUST2UI !== 'undefined' && CUST2UI && typeof CUST2UI.zoneLineHTML === 'function') line = CUST2UI.zoneLineHTML(d) || ''; } catch (e) { line = ''; }
      var row = '<tr><td>' + d.name + '</td><td class="r">' + (d.flowToday == null ? '暂无' : cpWan(d.flowToday) + '人') + '</td><td class="r">' + (d.revToday == null ? '暂无' : cpMoney(d.revToday)) + '</td><td class="r">' + (d.spend == null ? '暂无' : '¥' + d.spend) + '</td><td class="r">' + d.ourStores + ' 家</td><td class="r">' + (d.comp == null ? '暂无' : d.comp + ' 家') + '</td></tr>';
      if (line) row += '<tr><td colspan="6" style="font-size:11.5px;color:var(--mut);font-weight:700;padding:2px 8px 8px">' + line + '</td></tr>';
      return row;
    }).join('') + '</table>' +
    (v.city === '广州'
      ? '<div style="font-size:12px;color:var(--mut);font-weight:700;margin-top:10px">我方门店按所在商圈统计。' + (v.totalStores != null ? '全国共 ' + v.totalStores + ' 家，其中 ' + v.gzStores + ' 家在广州。' : '') + '</div>'
      : '<div style="font-size:12px;color:var(--mut);font-weight:700;margin-top:10px">各区客流、人均消费与竞品数暂无可信来源，只列我们各区门店数，商圈客流与营收暂无。</div>') +
    '<div style="font-size:12px;color:var(--mut);font-weight:700;margin-top:6px">数据来源：' + v.source +
    (v.city === '广州'
      ? '；门店数 18.9 万家出自' + v.storeSource + '，来自行业报告，非政府统计；登记主体 24.8 万家为' + v.entitiesSource + '，登记主体≠门店；今年约数按人口增速推算。'
      : '；餐饮收入、门店数等暂无官方公布数。') + '</div></div>';
  h += '<div class="miniCard glass"><h4>份额走势</h4><div style="display:flex;gap:8px;margin-bottom:8px"><button class="actBtn" data-share="7">近 7 天</button><button class="actBtn" data-share="30">近 30 天</button><span id="chShareNote" style="font-size:12px;color:var(--mut);font-weight:700;align-self:center"></span></div><div id="chShare" style="height:260px"></div></div>';
  return h;
}
function secCity(B, tab) {
  var v = null;
  try { v = (typeof GAME !== 'undefined' && GAME.sel && GAME.sel.cityPanelValues) ? GAME.sel.cityPanelValues() : cityPanelValues(gDay, gMin); } catch (e) { v = null; }
  var cityName = (v && v.cityName) || '广州市';
  setTabs([cityName + '市场', '天气与品类', '价格与事件'], tab);
  $('#sheetSub').textContent = (v && v.city ? v.city : '广州') + ' · 今天的市场';
  if (!v) { B.innerHTML = '<div class="cpNote">市场数据尚未就绪。</div>'; return; }
  if (tab === '天气与品类') {
    var w = v.weather;
    var outlookTxt = (w.outlook && w.outlook.length)
      ? '<div class="cpNote">未来三日：' + w.outlook.map(function (o) {
          return o.name + ' 约' + o.temp + '°C' + (o.extreme ? '（要提前安排）' : '');
        }).join('；') + '。预报大体准，偶尔会偏一档。</div>' : '';
    B.innerHTML = '<div class="miniCard glass"><h4>今日天气 · ' + (w.city ? w.city + ' ' : '') + w.name + ' ' + (w.temp != null ? w.temp + '°C' : '') + '</h4>' +
      '<div class="cpNote">' + w.fx + '。</div>' + outlookTxt + '</div>' +
      '<div class="miniCard glass"><h4>品类热度 · 今日单量排行</h4><table class="pl"><tr><th>品类</th><th class="r">今日单量</th><th class="r">今日营收</th><th class="r">客单价</th></tr>' +
      v.categories.map(function (c) { return '<tr><td>' + c.kind + '</td><td class="r">' + c.orders.toLocaleString('zh-CN') + ' 单</td><td class="r">' + (typeof fmt === 'function' ? fmt(c.rev) : '¥' + c.rev) + '</td><td class="r">¥' + c.ticket.toFixed(0) + '</td></tr>'; }).join('') + '</table></div>' +
      '<div class="miniCard glass"><h4>外卖 vs 堂食 · 今日</h4>' +
      '<div class="cpNote">外卖 <b>' + v.delivery.deliv.toLocaleString('zh-CN') + ' 单</b>（' + (v.delivery.delivShare * 100).toFixed(1) + '%）· 堂食 <b>' + v.delivery.dineIn.toLocaleString('zh-CN') + ' 单</b></div>' +
      '<div class="cpBar"><i style="width:' + (v.delivery.delivShare * 100).toFixed(1) + '%"></i></div>' +
      '<div class="cpNote">外卖单量为今日已完成的配送单。</div></div>';
    return;
  }
  if (tab === '价格与事件') {
    var ev = v.events;
    B.innerHTML = '<div class="miniCard glass"><h4>食材价格指数 · 今日</h4><table class="pl"><tr><th>食材</th><th class="r">今日价</th><th class="r">较昨日</th></tr>' +
      v.prices.map(function (p) { return '<tr><td>' + p.name + '</td><td class="r">¥' + p.price.toFixed(2) + ' /斤</td><td class="r" style="color:' + (p.change > 0 ? '#FF9D9D' : '#7BC98F') + '">' + (p.change > 0 ? '+' : '') + p.change.toFixed(2) + '</td></tr>'; }).join('') + '</table>' +
      '<div style="font-size:12px;color:var(--mut);font-weight:700;margin-top:10px">与供应链「价格行情」所列价格一致；蔬菜、海鲜暂无单独行情，只列现有四项。</div></div>' +
      '<div class="miniCard glass"><h4>城市事件 · 今日</h4>' +
      (ev.holiday ? '<div class="cpNote">🎉 ' + ev.holiday.name + ' · 客流比平时高 ' + Math.round((ev.holiday.boost - 1) * 100) + '%</div>' : '') +
      (ev.events.length ? ev.events.map(function (e) { return '<div class="cpNote">' + e.ic + ' ' + e.tx + '</div>'; }).join('') : '<div class="cpNote">今日暂无展会、演出或美食节活动。</div>') + '</div>';
    return;
  }
  /* 默认：广州市场 */
  B.innerHTML = cityMarketBlocksHTML() +
    '<div style="margin-top:12px"><button class="actBtn blue" id="cpGoAnalysis">经营分析 · 城市市场 ›</button></div>';
  var go = document.getElementById('cpGoAnalysis');
  if (go) go.addEventListener('click', function () { openSheet('analysis', '经营分析'); renderSection('analysis', '城市市场'); });
  cityInitShareChart(7);
  B.querySelectorAll('[data-share]').forEach(function (b) { b.addEventListener('click', function () { cityInitShareChart(+b.dataset.share); }); });
}
/* ---- 经营分析 · 城市市场页签（与「更多」共用同一组区块） ---- */
function cityMarketTab(B) {
  var v = null;
  try { v = (typeof GAME !== 'undefined' && GAME.sel && GAME.sel.cityPanelValues) ? GAME.sel.cityPanelValues() : cityPanelValues(gDay, gMin); } catch (e) { v = null; }
  $('#sheetSub').textContent = ((v && v.city) || '广州') + '餐饮市场 · ' + (typeof fmtDate === 'function' ? fmtDate(gDay) : '');
  B.innerHTML = cityMarketBlocksHTML();
  cityInitShareChart(7);
  B.querySelectorAll('[data-share]').forEach(function (b) { b.addEventListener('click', function () { cityInitShareChart(+b.dataset.share); }); });
}

/* 本城竞争格局一行（v2.43）：对手多少、价位高低，只读展示 */
function cpCompetitionHTML(v) {
  try {
    var c = v && v.competition && v.competition.cities
      ? v.competition.cities.filter(function (x) { return x.city === v.city; })[0] : null;
    if (!c) return '';
    var line = c.rivalStores == null
      ? (v.city + '还没有对手门店的记录，我们在当地有 ' + c.ourStores + ' 家店。')
      : ('对手在' + v.city + '共 ' + c.rivalStores + ' 家店，我们 ' + c.ourStores + ' 家，竞争' + c.intensity +
         (c.priceBand ? '，对手价位多在' + c.priceBand : '') + '。');
    return '<div class="cpNote" style="margin-top:6px">' + line + '</div>';
  } catch (e) { return ''; }
}
