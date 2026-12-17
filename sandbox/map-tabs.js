/* ================= 地图顶部区县 tabs · 按当前城市渲染（sandbox/map-tabs.js 拼入） =================
 * 替代 twin.html 里写死的 DISTS / TRADES（广州四区 + 更多 ▾）：
 * tabs 从 citystats.js 的 CITY_DISTRICTS_BY_CITY 取（广州 / 深圳 / 成都各五区），
 * 切城后重渲染；点 tab 飞到该区、按该区筛地图图钉（只筛我方门店图钉，对手/候选图钉不动）。
 * 商圈卡片只有广州有真实数（TRADES_GZ，与 twin.html 原 TRADES 同数；番禺「大学城商圈」
 * 一行按 CITY_DISTRICTS 番禺区基数补：客流 4.6 万/日 · ¥92/人 · 竞品 41 家，评级无来源记「—」）；
 * 深圳/成都各区客流/人均/竞品均无真实来源，卡片直接隐藏，不编数。
 * 无区县表的城市（上海/北京/杭州）：只留「全市」「更多 ▾」两颗 tab，不编区。
 * 深圳1店 zone 是通用词「居民区」，按现有 cityStoreDistrict 口径落不到任何区（不硬凑），
 * 故点深圳各区 tab 时该店不显示，只在「全市」下出现——与城市总览各区表的口径一致。
 * 界面文案只写游戏世界里的事；本文件不含架构术语。
 * 拼版：本文件内容拼在 twin.html 的「districts + trade areas」段
 * （twin.html 约 1558 行，TRADES / DISTS / setTrade / DISTS.forEach 渲染循环），
 * 在 scripts/build-twin.mjs 的 BLOCKS 里为本文件加一项（start 为本文件首行标记，
 * end 为下一区块「ranking + dynamic todos + shell quick actions」）。
 * 注意两点（2026-12-11 复核，见 AGENTS.md 拼版教训）：
 * ① districts 段在 shell 手写区，不属于任何 BLOCKS 区块（store.js 手工块 end
 * 在「/中央数据仓 GAME」，citypanel-render 块 start 在其后），delivery-map 的
 * end 保持 brands 不动——改它会使 build 按 start 往后找 end 找不到而跳过同步，
 * delivery-map 从此不同步；② 文件内容必须拼在 districts 位置：twin.html 是
 * 单个顶层脚本，districts 代码加载时立即执行，MAPTABS.render('广州') 必须在
 * MAPTABS 已定义后调用，拼到 delivery-map 之后会在启动时报 MAPTABS 未定义。
 * render 调用放在 ranking 标记之后（管理区之外），以免下次拼版被抹掉。
 */
var MAPTABS = (function () {
  /* 城市中心 [lng, lat]：与 expand.js CITY_CENTER_FALLBACK / geobase.js 校准表同数；
   * 无区中心坐标的区（深圳除福田外全部、成都全部）飞到市中心，不编区中心。 */
  var CITY_CENTER = {
    '广州': [113.330, 23.133], '深圳': [114.057, 22.543], '成都': [104.066, 30.660],
    '上海': [121.472, 31.230], '北京': [116.407, 39.904], '杭州': [120.155, 30.274],
  };
  /* 广州商圈卡片（真实数，与 twin.html 原 TRADES 同数；评级/竞争烈度词沿用原文案） */
  var TRADES_GZ = {
    '天河商圈': { flow: '12.8 万/日', spend: '¥128/人', grade: 'S 级', comp: '激烈 · 214 家餐饮', hot: true },
    '北京路商圈': { flow: '11.2 万/日', spend: '¥86/人', grade: 'A 级', comp: '激烈 · 186 家餐饮', hot: true },
    '江南西商圈': { flow: '6.4 万/日', spend: '¥72/人', grade: 'A 级', comp: '中等 · 92 家餐饮', hot: false },
    '白云商圈': { flow: '5.1 万/日', spend: '¥64/人', grade: 'B 级', comp: '中等 · 77 家餐饮', hot: false },
    '科学城商圈': { flow: '3.1 万/日', spend: '¥95/人', grade: 'B 级', comp: '宽松 · 28 家餐饮', hot: false },
    '大学城商圈': { flow: '4.6 万/日', spend: '¥92/人', grade: '—', comp: '41 家餐饮', hot: false },
    '广州全市': { flow: '186 万/日', spend: '¥92/人', grade: '—', comp: '广州直营门店 8 家运营中', hot: false },
  };
  /* 广州四区旧缩放（twin.html 原 DISTS 同数）；番禺新区与白云同级 12.4；深圳/成都各区 13.2 */
  var GZ_ZOOM = { 'tianhe': 13.2, 'yuexiu': 13.4, 'haizhu': 13.0, 'baiyun': 12.4, 'panyu': 12.4 };

  function _cityKey(city) {
    if (city == null) return null;
    var n = String(city);
    if (CITY_CENTER[n]) return n;
    if (/市$/.test(n)) { var b = n.slice(0, -1); if (CITY_CENTER[b]) return b; }
    return null;
  }
  function _currentCity() {
    try {
      if (typeof GAME !== 'undefined' && GAME && GAME.sel && typeof GAME.sel.currentCity === 'function') {
        var c = _cityKey(GAME.sel.currentCity());
        if (c) return c;
      }
    } catch (e) {}
    try {
      if (typeof DeliveryMap !== 'undefined' && DeliveryMap && typeof DeliveryMap.city === 'function') {
        var d = _cityKey(DeliveryMap.city());
        if (d) return d;
      }
    } catch (e) {}
    return '广州';
  }
  function _cityCenter(city) {
    var k = _cityKey(city) || '广州';
    return CITY_CENTER[k] || CITY_CENTER['广州'];
  }
  function _validCenter(c) {
    return Array.isArray(c) && isFinite(c[0]) && isFinite(c[1]) &&
      Math.abs(c[0]) <= 180 && Math.abs(c[1]) <= 90 ? [c[0], c[1]] : null;
  }
  function _districts(city) {
    var k = _cityKey(city) || '广州';
    try {
      if (typeof CITY_DISTRICTS_BY_CITY !== 'undefined' && CITY_DISTRICTS_BY_CITY &&
          Array.isArray(CITY_DISTRICTS_BY_CITY[k])) {
        /* 坏条目（非对象/没名字）跳过，不让一颗坏 tab 拖崩整排 */
        return CITY_DISTRICTS_BY_CITY[k].filter(function (d) {
          return d && typeof d === 'object' && d.id != null && d.name != null;
        });
      }
    } catch (e) {}
    return [];
  }
  /* 某城 tabs：全市 + 本城区县 + 更多 ▾；区中心无核实坐标时飞市中心（不编坐标）；
   * trade 为 null 的 tab 点开后商圈卡片隐藏（深圳/成都全部、上海/北京/杭州全部）。 */
  function tabsFor(city) {
    var k = _cityKey(city) || _currentCity();
    var cc = _cityCenter(k);
    var tabs = [{ id: 'all', label: '全市', center: cc, zoom: 11.4, trade: (k === '广州') ? '广州全市' : null }];
    var dists = _districts(k);
    for (var i = 0; i < dists.length; i++) {
      var d = dists[i];
      tabs.push({
        id: d.id, label: d.name,
        center: _validCenter(d.center) || cc,
        zoom: (k === '广州') ? (GZ_ZOOM[d.id] || 12.4) : 13.2,
        trade: (k === '广州') ? (d.trade || null) : null,
      });
    }
    tabs.push({ id: 'more', label: '更多 ▾', center: cc, zoom: 10.8, trade: (k === '广州') ? '广州全市' : null });
    return tabs;
  }
  /* 商圈卡片数据：只有广州有真实数；其余城市一律 null（调用方隐藏卡片，不编数） */
  function tradeFor(city, trade) {
    if (_cityKey(city) !== '广州' || !trade) return null;
    var t = TRADES_GZ[trade] || null;
    if (!t) return null;
    /* v3.74：「广州全市」卡上的直营店数读按城店数现算，不写死开局 8 家；
     * 其余商圈卡的餐饮家数是商圈竞品数，与我方店数不是一回事。 */
    if (trade === '广州全市') {
      var n = null;
      try { if (typeof GAME !== 'undefined' && GAME && GAME.sel && typeof GAME.sel.ourStoreCountByCity === 'function') n = GAME.sel.ourStoreCountByCity('广州'); } catch (e) {}
      if (n != null && isFinite(n)) return { flow: t.flow, spend: t.spend, grade: t.grade, comp: '广州直营门店 ' + Math.round(n) + ' 家运营中', hot: t.hot };
    }
    return t;
  }
  function _tradeCenter(name, city, center) {
    var vc = _validCenter(center);
    if (vc) return vc;
    var dists = _districts(city);
    for (var i = 0; i < dists.length; i++) {
      if (dists[i].trade === name && _validCenter(dists[i].center)) return _validCenter(dists[i].center);
    }
    if (name === '科学城商圈') return [113.443, 23.172];
    return _cityCenter(city);
  }
  /* 商圈卡片填充/隐藏：有数据时把卡片锚到商圈位置，随地图移动。 */
  function setTrade(name, city, center) {
    try {
      if (typeof document === 'undefined') return false;
      var card = document.getElementById('tradeCard');
      var k = city == null ? _currentCity() : city;
      var t = tradeFor(k, name);
      if (!t) {
        if (card) card.style.display = 'none';
        try { if (typeof CITYREAL !== 'undefined' && CITYREAL && CITYREAL.clearTradeAnchor) CITYREAL.clearTradeAnchor(); } catch (e) {}
        return false;
      }
      var set = function (id, v) { var el = document.getElementById(id); if (el) el.textContent = v; };
      set('tcName', name); set('tcFlow', t.flow); set('tcSpend', t.spend); set('tcGrade', t.grade);
      var c = document.getElementById('tcComp');
      if (c) { c.textContent = t.comp; c.className = t.hot ? 'hot' : ''; }
      if (card) card.style.display = 'block';
      try {
        var anchor = _tradeCenter(name, k, center);
        if (typeof CITYREAL !== 'undefined' && CITYREAL && CITYREAL.setTradeAnchor) CITYREAL.setTradeAnchor(anchor[0], anchor[1]);
      } catch (e) {}
      return true;
    } catch (e) { return false; }
  }
  function _storeList() {
    try {
      if (typeof GAME !== 'undefined' && GAME && GAME.state && GAME.state.stores && Array.isArray(GAME.state.stores.list)) return GAME.state.stores.list;
    } catch (e) {}
    try { if (typeof BIZ !== 'undefined' && BIZ && Array.isArray(BIZ.storesX)) return BIZ.storesX; } catch (e) {}
    try { if (typeof window !== 'undefined' && window.MOCK && Array.isArray(window.MOCK.stores)) return window.MOCK.stores; } catch (e) {}
    return [];
  }
  function _findStore(label) {
    var list = _storeList();
    for (var i = 0; i < list.length; i++) if (list[i] && list[i].name === label) return list[i];
    return null;
  }
  /* 按区筛我方门店图钉：districtId 为 'all' / 'more' 时全显；其余只显落到该区的店；
   * 落不到任何区的店（区县映射为 null，如深圳1店）只在「全市」下出现；
   * 查不到档案的图钉不隐藏（不因查不到就误杀）；对手/候选图钉不动。
   * 返回 { shown, total } 供测试与调用方核对。 */
  function filterPins(districtId, city) {
    var res = { shown: 0, total: 0 };
    try {
      if (typeof document === 'undefined' || !document.querySelectorAll) return res;
      var pins = document.querySelectorAll('.cr-pin');
      var k = _cityKey(city) || _currentCity();
      var filtering = districtId && districtId !== 'all' && districtId !== 'more';
      for (var i = 0; i < pins.length; i++) {
        var pin = pins[i];
        try {
          var cls = (pin.className && pin.className.baseVal !== undefined) ? pin.className.baseVal : String(pin.className || '');
          if (cls.indexOf('rival') >= 0 || cls.indexOf('cand') >= 0) continue; /* 对手/候选图钉不动 */
        } catch (e) {}
        res.total++;
        var show = true;
        if (filtering) {
          var label = '';
          try { var lb = (pin.querySelector && pin.querySelector('.lb')) || null; label = lb ? (lb.textContent || '') : ''; } catch (e) {}
          var store = label ? _findStore(label) : null;
          if (store) {
            var d = null;
            try { if (typeof cityStoreDistrict === 'function') d = cityStoreDistrict(store, k); } catch (e) {}
            show = (d === districtId);
          }
        }
        try { if (pin.style) pin.style.display = show ? '' : 'none'; } catch (e) {}
        if (show) res.shown++;
      }
    } catch (e) {}
    return res;
  }
  /* 渲染 tabs 到 #districts（host 省略时自动找）：切城后调 render(city) 即重渲染，
   * 首颗「全市」默认选中；点 tab：飞到该区 + 填商圈卡片 + 按区筛图钉。 */
  function render(city, host) {
    var k = _cityKey(city) || _currentCity();
    var tabs = tabsFor(k);
    try {
      if (typeof document === 'undefined') return tabs;
      host = host || document.getElementById('districts');
      if (!host) return tabs;
      host.innerHTML = '';
      tabs.forEach(function (t, i) {
        var b = document.createElement('button');
        b.textContent = t.label;
        if (i === 0 && b.classList) b.classList.add('on');
        b.addEventListener('click', function () {
          try {
            if (host.querySelectorAll) {
              var bs = host.querySelectorAll('button');
              for (var j = 0; j < bs.length; j++) if (bs[j].classList) bs[j].classList.toggle('on', bs[j] === b);
            }
          } catch (e) {}
          try { if (typeof CITYREAL !== 'undefined' && CITYREAL && typeof CITYREAL.flyTo === 'function') CITYREAL.flyTo(t.center[0], t.center[1], t.zoom, 52); } catch (e) {}
          setTrade(t.trade, k, t.center);
          filterPins(t.id, k);
        });
        host.appendChild(b);
      });
    } catch (e) {}
    return tabs;
  }
  /* 切城入口：重渲染 tabs（首颗「全市」选中，图钉全显——新城图钉由 CITYREAL.open 重建，
   * 旧的隐藏状态不带过去）；商圈卡片由 delivery-map 的切城逻辑按城市显隐。 */
  function onCity(city) {
    var tabs = render(city);
    try { filterPins('all', city); } catch (e) {}
    return tabs;
  }
  return {
    tabsFor: tabsFor, tradeFor: tradeFor, setTrade: setTrade,
    render: render, filterPins: filterPins, onCity: onCity, currentCity: _currentCity,
  };
})();
