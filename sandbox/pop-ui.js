/* ================= 街坊灯火（sandbox/pop-ui.js）v3.26 ================= */
/* 地图/城市面板上的一张小卡：看看门店周边这座城的街坊
 * 一天里怎么过——早通勤赶去上班、午餐出来吃饭、下班
 * 顺路购物再回家、夜里还有人出来吃夜宵。四个时段可以
 * 点开预览，热度与去向随日子、天气、周末和自家门店的
 * 真实账面一起变。纯只读：不落键、不扣钱、不播种，
 * 开局数值零变化；点时段只存页面变量，不进存档。
 *
 * 数据来源（全部读现有真实状态，不另建账）：
 *   日子时辰 GAME.state.time.day / min（读不到就整卡只摆
 *            四个时段的常态样子，不编日子）
 *   所在城市 GAME.sel.currentCity()（不在场就认自家门店
 *            最多的那座城，再读不到就只说「城里」）
 *   自家门店 GAME.state.stores.list 里同城在营的店：
 *            家数摆上卡，账面营收定街面热闹程度，
 *            卖得最旺的那家点名摆出来
 *   街面热度 优先读街上行人现成的读数 DynCity.pedLevel
 *            （时辰、客流、天气、节日都在里面）；它不在
 *            场时按四个时段的常态热度摆，天气与节日
 *            读 DynCity.wxOfDay / festivalOf，读不到
 *            就不摆天气、不算节日，绝不编。
 *   去向占比 按时段定大盘：工作日上班/午餐/回家占大头，
 *            周末购物逛街明显变多，雨雪天更多人直接
 *            回家；四舍五入后合计恒为一百。
 *
 * 集成（集成组照此接一行）：
 *   本文件排在 store.js 与 dyncity.js 之后拼入即可
 *   （两者不在场也能独立摆卡，只是不读天气与节日）；
 *   城市面板或地图侧栏挂 popStreetMount(el) 一行，或在
 *   现有面板拼串处直接嵌 popStreetHTML() 并把点按交给
 *   popStreetMount 的同一套约定（按钮带 data-pst-slot，
 *   点后调 popStreetSelect(key) 再重画）。不需要日界
 *   调用、不需要读档恢复、不用改存档。
 *   街面人数若要跟着热度收放，调
 *   popStreetCountWithin(现有上限, 热度) —— 结果永远
 *   不超过现有上限，热度低只往下收，绝不往上加，
 *   也不新开一池人。
 * 文案只写游戏世界里的事，日子一律年月日；选中时段有
 * 「已选」字样与粗边框，不只靠颜色；每颗按钮高至少
 * 44px；系统开了「减少动态」就直换，不滑不动。 */
var POP_STREET_SLOTS = [
  { key: 'morning', label: '早通勤', window: '清晨到上午', hour: 8, baseHeat: 0.55,
    line: '街坊们赶着出门，地铁口和早餐摊前最挤',
    weekendLine: '周末的清晨慢一些，出来买菜晨练的人多',
    dest: [['上班', 46], ['上学', 14], ['买早餐', 18], ['购物', 8], ['回家', 14]],
    weekendDest: [['上班', 12], ['买菜晨练', 30], ['买早餐', 24], ['购物', 20], ['回家', 14]] },
  { key: 'lunch', label: '午餐时分', window: '中午前前后', hour: 12, baseHeat: 1,
    line: '写字楼里的人涌出来找饭吃，餐馆门口排起队',
    weekendLine: '周末中午不赶时间，一家人出来慢慢吃一顿',
    dest: [['午餐', 52], ['上班', 16], ['购物', 14], ['回家', 10], ['散步办事', 8]],
    weekendDest: [['午餐', 44], ['购物', 28], ['回家', 12], ['散步办事', 16]] },
  { key: 'evening', label: '下班时分', window: '傍晚前后', hour: 18, baseHeat: 0.96,
    line: '下班的人顺路买点东西，再往家里赶，晚饭的点也到了',
    weekendLine: '周末傍晚商场最热闹，逛完街正好吃晚饭',
    dest: [['回家', 38], ['购物', 24], ['晚餐', 22], ['上班', 8], ['散步', 8]],
    weekendDest: [['购物', 36], ['晚餐', 28], ['回家', 22], ['散步', 14]] },
  { key: 'night', label: '夜宵时分', window: '入夜以后', hour: 22, baseHeat: 0.42,
    line: '街上渐渐安静，只剩夜宵摊和晚归的人还亮着灯',
    weekendLine: '周末的夜里热闹得久些，夜宵摊前坐得满满当当',
    dest: [['回家', 44], ['夜宵', 26], ['购物', 10], ['上班', 8], ['散步', 12]],
    weekendDest: [['夜宵', 38], ['回家', 34], ['购物', 14], ['散步', 14]] },
];
var _pstSel = null;   /* 点选预览的时段 key，只存页面变量，不落存档 */
var _pstWrap = null;  /* 挂载容器，点选后就地重画 */
function _pstNum(v) {
  return (typeof v === 'number' && isFinite(v)) ? v : null;
}
function _pstClamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
function _pstState() {
  try { return (typeof GAME !== 'undefined' && GAME && GAME.state) ? GAME.state : null; }
  catch (e) { return null; }
}
function _pstEsc(s) {
  return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;')
    .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
function _pstDate(day) {
  try { if (typeof fmtDate === 'function') return fmtDate(day); } catch (e) {}
  var dt = new Date(2026, 4, 4 + (Math.floor(day) - 1)); /* 第 1 天 = 2026年5月4日 */
  return dt.getFullYear() + '年' + (dt.getMonth() + 1) + '月' + dt.getDate() + '日';
}
function _pstWeekday(day) {
  return new Date(2026, 4, 4 + (Math.floor(day) - 1)).getDay(); /* 0=周日 … 6=周六 */
}
function _pstSlot(key) {
  for (var i = 0; i < POP_STREET_SLOTS.length; i++)
    if (POP_STREET_SLOTS[i].key === key) return POP_STREET_SLOTS[i];
  return null;
}
/* 眼下是哪个时段：清晨五点起算早通勤，十点转午餐，
 * 下午三点起算下班时分（顺路购物与晚饭都在这一段），
 * 夜里九点到次日清晨五点是夜宵时分。坏时辰回午餐。 */
function popStreetSlotOf(hour) {
  var h = _pstNum(hour);
  if (h == null) return 'lunch';
  h = ((h % 24) + 24) % 24;
  if (h >= 5 && h < 10) return 'morning';
  if (h >= 10 && h < 15) return 'lunch';
  if (h >= 15 && h < 21) return 'evening';
  return 'night';
}
/* 街面人数只往下收：给现有上限与热度（0–1），
 * 热度满格也只给到上限本身，热度越低收得越少。 */
function popStreetCountWithin(cap, heat) {
  var c = _pstNum(cap);
  if (c == null || c <= 0) return 0;
  c = Math.floor(c);
  var h = _pstClamp(_pstNum(heat) == null ? 0 : heat, 0, 1);
  return Math.min(c, Math.floor(c * (0.25 + 0.75 * h)));
}
function _pstStores(st) {
  var list = st && st.stores ? st.stores.list : null;
  if (!Array.isArray(list)) return [];
  return list.filter(function (s) {
    return s && s.id != null && s.status !== '已关店' && s.status !== '已关闭' &&
      s.status !== '停业整顿';
  }).slice(0, 200);
}
function _pstCity(st, stores) {
  try {
    if (typeof GAME !== 'undefined' && GAME && GAME.sel &&
        typeof GAME.sel.currentCity === 'function') {
      var c = GAME.sel.currentCity();
      if (typeof c === 'string' && c) return c;
    }
  } catch (e) {}
  var count = {}, best = '', bestN = 0;
  stores.forEach(function (s) {
    if (typeof s.city !== 'string' || !s.city) return;
    count[s.city] = (count[s.city] || 0) + 1;
    if (count[s.city] > bestN) { bestN = count[s.city]; best = s.city; }
  });
  return best;
}
/* 去向占比：按时段与周末定大盘，雨雪天把购物、散步
 * 的人挪一部分直接回家；整数占比合计恒为一百。 */
function _pstDest(slot, weekend, weather) {
  var rows = (weekend ? slot.weekendDest : slot.dest).map(function (r) {
    return { name: r[0], share: r[1] };
  });
  if (weather === 'rain' || weather === 'storm' || weather === 'snow') {
    var moved = 0;
    rows.forEach(function (r) {
      if (r.name === '购物' || r.name === '散步' || r.name === '散步办事' ||
          r.name === '买菜晨练') {
        var cut = Math.round(r.share * (weather === 'storm' ? 0.5 : 0.3));
        r.share -= cut; moved += cut;
      }
    });
    var home = null;
    rows.forEach(function (r) { if (r.name === '回家') home = r; });
    if (home) home.share += moved;
    else if (moved > 0) rows.push({ name: '回家', share: moved });
  }
  var total = rows.reduce(function (a, r) { return a + r.share; }, 0) || 1;
  var exact = rows.map(function (r) { return r.share / total * 100; });
  var ints = exact.map(function (v) { return Math.floor(v); });
  var left = 100 - ints.reduce(function (a, v) { return a + v; }, 0);
  var order = exact.map(function (v, i) { return i; })
    .sort(function (a, b) { return (exact[b] - ints[b]) - (exact[a] - ints[a]); });
  for (var i = 0; i < left && i < order.length; i++) ints[order[i]]++;
  return rows.map(function (r, i) { return { name: r.name, share: ints[i] }; })
    .filter(function (r) { return r.share > 0; })
    .sort(function (a, b) { return b.share - a.share; });
}
function _pstHeatLabel(heat) {
  return heat >= 0.75 ? '人流如织' : heat >= 0.45 ? '人来人往'
    : heat >= 0.2 ? '三三两两' : '街上冷清';
}
/* 一屏读数（只读现算）：selKey 传时段 key 预览那一段，
 * 不传就认页面点选的（_pstSel），再没有就跟眼下时段走。 */
function popStreetView(selKey) {
  var st = _pstState();
  var day = st && st.time ? _pstNum(st.time.day) : null;
  var min = st && st.time ? _pstNum(st.time.min) : null;
  day = day == null ? null : Math.floor(day);
  var hour = min == null ? null : ((Math.floor(min / 60) % 24) + 24) % 24;
  var clockTxt = min == null ? ''
    : ('0' + hour).slice(-2) + ':' + ('0' + (((Math.floor(min) % 60) + 60) % 60)).slice(-2);
  var nowKey = hour == null ? 'lunch' : popStreetSlotOf(hour);
  var sel = selKey === undefined ? _pstSel : selKey;
  if (!_pstSlot(sel)) sel = nowKey;
  var slot = _pstSlot(sel);
  var weekend = day == null ? false : (_pstWeekday(day) === 0 || _pstWeekday(day) === 6);

  var stores = _pstStores(st);
  var city = _pstCity(st, stores);
  var cityStores = city
    ? stores.filter(function (s) { return s.city === city; }) : stores;
  if (city && !cityStores.length) cityStores = [];
  var rev = cityStores.reduce(function (a, s) {
    return a + Math.max(0, _pstNum(s.revenue) || 0);
  }, 0);
  var flow = cityStores.length && rev > 0
    ? _pstClamp((rev / cityStores.length) / 6000, 0.2, 2.2) : 1;
  var topStore = null;
  cityStores.forEach(function (s) {
    if ((_pstNum(s.revenue) || 0) > 0 &&
        (!topStore || s.revenue > topStore.revenue)) topStore = s;
  });

  var weather = null, weatherName = '', festival = '';
  try {
    if (day != null && typeof DynCity !== 'undefined' && DynCity) {
      if (typeof DynCity.wxOfDay === 'function') {
        var wx = DynCity.wxOfDay(day, city ? { city: city } : {});
        if (wx && typeof wx.weather === 'string') {
          weather = wx.weather;
          weatherName = typeof wx.name === 'string' ? wx.name : '';
        }
      }
      if (typeof DynCity.festivalOf === 'function') {
        var fest = DynCity.festivalOf(day);
        if (fest && typeof fest.name === 'string') festival = fest.name;
      }
    }
  } catch (e) {}

  var heat = null;
  try {
    if (typeof DynCity !== 'undefined' && DynCity &&
        typeof DynCity.pedLevel === 'function') {
      heat = _pstNum(DynCity.pedLevel({ hour: slot.hour, flow: flow,
        weather: weather || 'sun', holiday: !!festival || weekend }));
    }
  } catch (e) {}
  if (heat == null) {
    heat = slot.baseHeat * (0.55 + 0.45 * flow) *
      (weather === 'storm' ? 0.52 : weather === 'rain' ? 0.78
        : weather === 'snow' ? 0.7 : weather === 'fog' ? 0.82 : 1) *
      (festival ? 1.18 : 1);
  }
  heat = _pstClamp(heat, 0.03, 1);

  return {
    day: day, dateTxt: day == null ? '' : _pstDate(day),
    weekTxt: day == null ? '' : '周' + '日一二三四五六'.charAt(_pstWeekday(day)),
    clockTxt: clockTxt, weekend: weekend,
    city: city, storeCount: cityStores.length,
    topStoreName: topStore && typeof topStore.name === 'string' ? topStore.name : '',
    weatherName: weatherName, festival: festival,
    nowKey: nowKey, selKey: sel, previewing: sel !== nowKey,
    slot: { key: slot.key, label: slot.label, window: slot.window },
    line: weekend ? slot.weekendLine : slot.line,
    heat: heat, heatPct: Math.round(heat * 100),
    heatLabel: _pstHeatLabel(heat),
    dest: _pstDest(slot, weekend, weather),
    slots: POP_STREET_SLOTS.map(function (s) {
      return { key: s.key, label: s.label, window: s.window,
        isNow: s.key === nowKey, isSel: s.key === sel };
    }),
  };
}
/* 点时段预览（传 null 回到眼下）：只存页面变量，不落存档。
 * 返回当前选中的时段 key 或 null。 */
function popStreetSelect(key) {
  _pstSel = _pstSlot(key) ? key : null;
  return _pstSel;
}
var POP_STREET_CSS = [
  '.pstCard{margin-bottom:12px}',
  '.pstHead{display:flex;align-items:baseline;gap:10px;flex-wrap:wrap}',
  '.pstHead h4{margin:0}',
  '.pstWhen{font-size:12px;color:var(--mut,#9db4cc);font-weight:700}',
  '.pstLine{font-size:12.5px;font-weight:700;margin-top:6px;overflow-wrap:break-word}',
  '.pstStats{display:flex;gap:18px;flex-wrap:wrap;margin:8px 0 4px;font-size:12.5px;font-weight:700}',
  '.pstStats b{font-variant-numeric:tabular-nums}',
  '.pstTabs{display:flex;gap:6px;flex-wrap:wrap;margin-top:10px}',
  '.pstTab{flex:1 1 22%;min-width:64px;min-height:44px;padding:6px 6px;border-radius:10px;cursor:pointer;',
  '  background:rgba(255,255,255,.04);color:inherit;font:inherit;text-align:center;',
  '  border:1px solid rgba(157,180,204,.35)}',
  '.pstTab:hover{background:rgba(255,255,255,.08)}',
  '.pstTab:focus-visible{outline:2px solid #FFD98A;outline-offset:2px}',
  '.pstTab.sel{border:2px solid #FFD98A;background:rgba(255,217,138,.14);',
  '  text-decoration:underline;text-underline-offset:3px}',
  '.pstTabL{display:block;font-size:12.5px;font-weight:900}',
  '.pstTabW{display:block;font-size:10.5px;color:var(--mut,#9db4cc);font-weight:700;margin-top:2px}',
  '.pstHeat{display:flex;align-items:center;gap:10px;margin-top:10px;font-size:12.5px;font-weight:800}',
  '.pstBar{flex:1;height:10px;border-radius:99px;background:rgba(255,255,255,.08);overflow:hidden}',
  '.pstBar i{display:block;height:100%;border-radius:99px;background:#F5C86B}',
  '.pstDest{margin-top:8px}',
  '.pstRow{display:flex;align-items:center;gap:10px;padding:5px 0;font-size:12.5px;font-weight:700}',
  '.pstRowN{flex:none;width:64px;font-weight:900}',
  '.pstRow .pstBar{height:8px}',
  '.pstRow .pstBar i{background:#2FBF9B}',
  '.pstRowS{flex:none;width:44px;text-align:right;font-variant-numeric:tabular-nums}',
  '.pstNote{font-size:12px;color:var(--mut,#9db4cc);font-weight:600;margin-top:8px;overflow-wrap:break-word}',
  '.pstBack{min-height:44px;padding:6px 14px;margin-top:8px;border-radius:10px;cursor:pointer;font:inherit;',
  '  background:rgba(255,255,255,.04);color:inherit;border:1px solid rgba(157,180,204,.35);font-weight:800}',
  '.pstBack:focus-visible{outline:2px solid #FFD98A;outline-offset:2px}',
  '@media (prefers-reduced-motion:reduce){.pstTab,.pstBack{transition:none}}',
].join('\n');
function popStreetHTML(selKey) {
  var v = popStreetView(selKey);
  var place = v.city ? _pstEsc(v.city) : '城里';
  var head = '<div class="pstHead"><h4>街坊灯火</h4>' +
    '<span class="pstWhen">' + place + '的街坊一天怎么过' +
    (v.dateTxt ? ' · ' + v.dateTxt + ' ' + v.weekTxt : '') +
    (v.clockTxt ? ' ' + v.clockTxt : '') +
    (v.weatherName ? ' · 今天' + _pstEsc(v.weatherName) : '') +
    (v.festival ? ' · ' + _pstEsc(v.festival) + '期间' : '') + '</span></div>';

  var stats = [];
  if (v.storeCount > 0)
    stats.push('<span>' + place + '开着自家店 <b>' + v.storeCount + ' 家</b></span>');
  if (v.topStoreName)
    stats.push('<span>账面卖得最旺的是 <b>' + _pstEsc(v.topStoreName) + '</b></span>');

  var tabs = '<div class="pstTabs" role="group" aria-label="挑个时段看看街坊在忙什么">' +
    v.slots.map(function (s) {
      return '<button type="button" class="pstTab' + (s.isSel ? ' sel' : '') +
        '" data-pst-slot="' + s.key + '"' +
        ' aria-pressed="' + (s.isSel ? 'true' : 'false') + '"' +
        ' aria-label="' + s.label + '，' + s.window +
        (s.isNow ? '，眼下正是这一段' : '') +
        (s.isSel ? '，已选' : '，点开预览') + '">' +
        '<span class="pstTabL">' + (s.isSel ? '✓ 已选 · ' : '') + s.label + '</span>' +
        '<span class="pstTabW">' + s.window + (s.isNow ? ' · 眼下' : '') + '</span></button>';
    }).join('') + '</div>';

  var heat = '<div class="pstHeat"><span>街面热度 ' + v.heatPct + ' · ' +
    v.heatLabel + '</span>' +
    '<span class="pstBar" aria-hidden="true"><i style="width:' + v.heatPct + '%"></i></span></div>';

  var dest = '<div class="pstDest">' + v.dest.map(function (d) {
    return '<div class="pstRow"><span class="pstRowN">去' + _pstEsc(d.name) + '</span>' +
      '<span class="pstBar" aria-hidden="true"><i style="width:' + d.share + '%"></i></span>' +
      '<span class="pstRowS">' + d.share + '%</span></div>';
  }).join('') + '</div>';

  var note = v.previewing
    ? '<div class="pstNote">正在预览' + v.slot.label + '的样子，街上眼下还是' +
      _pstSlot(v.nowKey).label + '，看完点下面回到眼下。</div>' +
      '<button type="button" class="pstBack" data-pst-slot="now">回到眼下</button>'
    : '<div class="pstNote">点上面的时段，可以先看看街坊在别的时候都在忙什么。</div>';

  /* v3.27 街坊环境反应卡随街坊灯火一起摆（纯展示，只看不落键）。 */
  var envCard = '';
  try {
    if (typeof popEnvCardHTML === 'function') envCard = popEnvCardHTML() || '';
  } catch (e) { envCard = ''; }
  return '<div class="miniCard glass pstCard" id="pstCard">' + head +
    (stats.length ? '<div class="pstStats">' + stats.join('') + '</div>' : '') +
    tabs +
    '<div class="pstLine">' + _pstEsc(v.line) + '。</div>' +
    heat + dest + note + '</div>' + envCard;
}
function _pstInstallStyle() {
  try {
    if (typeof document === 'undefined' || !document.createElement || !document.head) return;
    if (document.getElementById && document.getElementById('pstStyle')) return;
    var s = document.createElement('style');
    s.id = 'pstStyle';
    s.textContent = POP_STREET_CSS;
    document.head.appendChild(s);
  } catch (e) {}
}
/* 城市面板或地图侧栏挂一行：popStreetMount(el)。
 * 点时段预览、点「回到眼下」恢复，就地重画；重复挂
 * 只换内容不叠卡。挂不上返回 false，不报错。 */
function popStreetMount(el) {
  if (!el || typeof document === 'undefined' || !document.createElement) return false;
  try {
    _pstInstallStyle();
    var old = el.querySelector ? el.querySelector('#pstWrap') : null;
    if (old && old.parentNode && old.parentNode.removeChild) old.parentNode.removeChild(old);
    var wrap = document.createElement('div');
    wrap.id = 'pstWrap';
    wrap.innerHTML = popStreetHTML();
    if (el.appendChild) el.appendChild(wrap);
    else return false;
    _pstWrap = wrap;
    if (!el._pstBound && el.addEventListener) {
      el._pstBound = true;
      el.addEventListener('click', function (ev) {
        var t = ev && ev.target;
        var btn = t && t.closest ? t.closest('[data-pst-slot]') : null;
        if (!btn || !btn.getAttribute) return;
        var val = btn.getAttribute('data-pst-slot');
        popStreetSelect(val === 'now' ? null : val);
        if (_pstWrap) _pstWrap.innerHTML = popStreetHTML();
      });
    }
    return true;
  } catch (e) { return false; }
}
