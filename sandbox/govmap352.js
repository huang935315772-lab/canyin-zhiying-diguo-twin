/* ================= 机构摆上地图（sandbox/govmap352.js）v3.52 =================
 * 政府监管第一步的地图一半：市场监管、税务、劳动监察、消防
 * 救援四类机构摆上城市地图，点开看它管哪一片、盯着行无疆
 * 哪几家店、手头压着多少事、接下来查什么。机构是城里自己
 * 运转的衙门，玩家只能看、只能配合，不能任命谁、不能调人、
 * 不能改人家的检查计划——面板上因此只有一颗关闭钮。
 *   ① 机构名单守卫读 A 组的 gov352Agencies()（id/name/cat
 *      market|tax|labor|fire/level/city/jurisdiction/stores/
 *      backlog/plan/lng/lat 可空），与行无疆相关的记录守卫读
 *      gov352View() 的 cases。读不到就明说机构还没摆上地图，
 *      不编机构、不编坐标、不编记录；
 *   ② 没坐标的机构不上图，跳过几家明说计数；假机构（没名
 *      字、类别不对）同样不上图，点开查无此家也明说；
 *   ③ 图层仿 delivery-map 的绑法：CITYREAL._map() 取地图，
 *      govmap352Bind() 每 1.5 秒看守，地图重建就重新接上。
 *      圆点按类配色（市场监管橙、税务紫、劳动监察青、消防
 *      救援红，白描边，半径随缩放长），简称文字分级显：市
 *      级机构 11.5 级缩放起显，基层机构 13.5 级起显，远景
 *      不糊成一团；
 *   ④ 四类开关钮（govmap352ChipsHTML/BindChips）供总部卡或
 *      地图工具条挂载，按类筛图层；开关状态只记在眼前，不
 *      进存档，不动任何经营账。
 * 文案只写游戏世界里的事，日期一律年月日，按钮不小于 44px。
 * 集成（集成组）：
 *   - 拼入顺序排在 gov352.js 之后（守卫读取，先后其实都行）；
 *     拼版清单加本文件一块，同步 twin 仓库 sandbox/ 镜像；
 *   - 地图起来后调一次 govmap352Bind()（看守自动接图层）；
 *     机构或案件有变化时可调 govmap352Refresh() 重画圆点；
 *   - 开关钮挂载：govmap352ChipsHTML() 摆进总部卡或地图工
 *     具条 + govmap352BindChips(root, rerender)。
 * 函数名查重：govmap352 / _govmap352 前缀在 sandbox 内无重
 * 名（2026-12-16 grep 核过）。 */
var _govmap352Cats = [
  { id: 'market', name: '市场监管', color: '#E8890C', mark: '监' },
  { id: 'tax', name: '税务', color: '#7C5CBF', mark: '税' },
  { id: 'labor', name: '劳动监察', color: '#1F9E9A', mark: '劳' },
  { id: 'fire', name: '消防救援', color: '#D64533', mark: '消' },
];
var _govmap352Visible = { market: true, tax: true, labor: true, fire: true };
var _govmap352Map = null;
var _govmap352ClickMap = null;
var _govmap352Timer = null;
var _govmap352EscBound = false;
var _govmap352Sig = '';

/* ---------- 小工具 ---------- */
function _govmap352Esc(s) {
  return String(s == null ? '' : s).replace(/[&<>\"']/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
  });
}
function _govmap352CatOf(cat) {
  var found = null;
  _govmap352Cats.forEach(function (c) { if (c.id === cat) found = c; });
  return found;
}
function _govmap352BadId(id) {
  return id == null || id === '' || id === '__proto__' ||
    id === 'constructor' || id === 'prototype';
}
function _govmap352Day() {
  try { return Math.floor(GAME.state.time.day); } catch (e) {}
  try { return (typeof gDay !== 'undefined' && isFinite(+gDay)) ? Math.floor(+gDay) : 214; }
  catch (e) { return 214; }
}
function _govmap352Date(day) {
  try { if (typeof fmtDate === 'function') return fmtDate(day); } catch (e) {}
  var dt = new Date(2026, 4, 4 + (Math.floor(day) - 1));
  return dt.getFullYear() + '年' + (dt.getMonth() + 1) + '月' + dt.getDate() + '日';
}
/* 级别分档：市级远景先显，其余（区级、基层派出机构）近了再显 */
function _govmap352Tier(level) {
  var s = String(level == null ? '' : level);
  if (/市级|市属|city|municipal/i.test(s)) return 'city';
  return 'local';
}
/* 地图上的简称：优先机构自带 short，其次把长名收短 */
function _govmap352Short(agency) {
  if (agency.short) return String(agency.short);
  var name = String(agency.name || '');
  if (agency.city && name.indexOf(agency.city) === 0) {
    name = name.slice(String(agency.city).length).replace(/^市/, '');
  }
  name = name.replace('市场监督管理局', '市场监管局')
    .replace('人力资源和社会保障局', '人社局')
    .replace('消防救援支队', '消防支队')
    .replace('消防救援大队', '消防大队');
  return name.length > 9 ? name.slice(0, 9) : name;
}

/* ---------- 读机构名单与案件记录（守卫，读不到明说不编） ---------- */
function _govmap352Agencies() {
  try {
    if (typeof gov352Agencies !== 'function') return null;
    var list = gov352Agencies();
    return Array.isArray(list) ? list : null;
  } catch (e) { return null; }
}
function _govmap352Cases() {
  try {
    if (typeof gov352View !== 'function') return null;
    var v = gov352View();
    if (!v || !Array.isArray(v.cases)) return null;
    return v.cases;
  } catch (e) { return null; }
}
function _govmap352AgencyById(id) {
  if (_govmap352BadId(id)) return null;
  var list = _govmap352Agencies();
  if (!list) return null;
  var found = null;
  list.forEach(function (a) { if (a && String(a.id) === String(id)) found = a; });
  return found;
}
function _govmap352CasesOf(agency) {
  var cases = _govmap352Cases();
  if (!cases) return null;
  return cases.filter(function (c) {
    if (!c) return false;
    if (c.agencyId != null) return String(c.agencyId) === String(agency.id);
    if (c.agency != null) return String(c.agency) === String(agency.id) ||
      String(c.agency) === String(agency.name);
    if (c.agencyName != null) return String(c.agencyName) === String(agency.name);
    return false;
  });
}

/* ---------- GeoJSON 派生（纯函数：给名单算名单，不给读机构账） ---------- */
function govmap352GeoJSON(list) {
  var known = true;
  if (!Array.isArray(list)) {
    list = _govmap352Agencies();
    if (!list) { known = false; list = []; }
  }
  var features = [], skipped = 0, noCoord = 0;
  var seenIds = Object.create(null);
  list.forEach(function (a) {
    var cat = a && _govmap352CatOf(a.cat);
    if (!a || _govmap352BadId(a.id) || !a.name || !cat) { skipped++; return; }
    if (seenIds[String(a.id)]) { skipped++; return; } /* 同号只摆一家 */
    /* 坐标必须是真数字且在地球上：空串、真假值、越界都不上图 */
    var lngOk = typeof a.lng === 'number' && isFinite(a.lng) &&
      a.lng >= -180 && a.lng <= 180 && a.lng !== 0;
    var latOk = typeof a.lat === 'number' && isFinite(a.lat) &&
      a.lat >= -90 && a.lat <= 90 && a.lat !== 0;
    if (!lngOk || !latOk) {
      skipped++; noCoord++; return;
    }
    seenIds[String(a.id)] = true;
    features.push({
      type: 'Feature',
      geometry: { type: 'Point', coordinates: [+a.lng, +a.lat] },
      properties: {
        id: String(a.id), name: String(a.name), short: _govmap352Short(a),
        cat: cat.id, level: String(a.level == null ? '' : a.level),
        tier: _govmap352Tier(a.level), color: cat.color, mark: cat.mark,
      },
    });
  });
  return {
    type: 'FeatureCollection', features: features,
    known: known, total: list.length, shown: features.length,
    skipped: skipped, noCoord: noCoord,
    note: !known ? '机构还没摆上地图，城里衙门的位置还没摸清。'
      : noCoord > 0 ? '有 ' + noCoord + ' 家机构还没摸清确切位置，先不上图。'
      : features.length ? '四类机构都摆上地图了，点圆点看它管哪一片。'
      : '眼下还没有机构摆上地图。',
  };
}

/* ---------- 面板 HTML（纯函数，测试与浮层共用一份） ---------- */
function _govmap352CountText(v, unit) {
  if (Array.isArray(v)) return v.length + ' ' + unit;
  var n = +v;
  return (isFinite(n) && n > 0 ? Math.floor(n) : 0) + ' ' + unit;
}
function _govmap352ListText(v) {
  if (Array.isArray(v)) {
    return v.map(function (x) {
      return (x && typeof x === 'object') ? (x.name || x.title || x.text || '') : x;
    }).filter(Boolean).join('、');
  }
  if (v && typeof v === 'object') return v.name || v.title || v.text || '';
  return v == null ? '' : String(v);
}
function govmap352PanelHTML(agencyId) {
  var closeBtn = '<button type="button" data-gov352-close="1" aria-label="关上" ' +
    'style="min-width:44px;min-height:44px;border:1px solid #d8cfc0;border-radius:10px;' +
    'background:#fffdf7;color:#5b5344;font-size:16px;cursor:pointer;flex:none">✕</button>';
  var wrap = function (inner) {
    return '<div style="font-family:inherit;color:#33302a;background:#fffdf7;' +
      'border:1px solid #e3dac8;border-radius:14px;padding:14px 16px;max-width:340px;' +
      'box-shadow:0 10px 28px rgba(60,50,30,.18)">' + inner + '</div>';
  };
  var head = function (title, sub, color, mark) {
    return '<div style="display:flex;gap:10px;align-items:flex-start">' +
      '<span aria-hidden="true" style="flex:none;width:34px;height:34px;border-radius:50%;' +
      'background:' + color + ';color:#fff;font-weight:700;font-size:15px;' +
      'display:flex;align-items:center;justify-content:center;border:2px solid #fff;' +
      'box-shadow:0 1px 4px rgba(0,0,0,.25)">' + _govmap352Esc(mark) + '</span>' +
      '<div style="flex:1;min-width:0"><div style="font-size:16px;font-weight:700;' +
      'line-height:1.35">' + _govmap352Esc(title) + '</div>' +
      '<div style="font-size:12px;color:#8a7f6a;margin-top:2px">' +
      _govmap352Esc(sub) + '</div></div>' + closeBtn + '</div>';
  };
  var list = _govmap352Agencies();
  if (!list) {
    return wrap(head('机构还没摆上地图', _govmap352Date(_govmap352Day()),
      '#8a7f6a', '衙') +
      '<p style="font-size:13px;line-height:1.7;margin:10px 0 2px">' +
      '城里衙门的位置还没摸清，先不乱标。等机构名单齐了，' +
      '市场监管、税务、劳动监察、消防救援四类都会摆到地图上。</p>');
  }
  var agency = _govmap352AgencyById(agencyId);
  if (!agency || !_govmap352CatOf(agency.cat)) {
    return wrap(head('没找到这家机构', _govmap352Date(_govmap352Day()),
      '#8a7f6a', '？') +
      '<p style="font-size:13px;line-height:1.7;margin:10px 0 2px">' +
      '地图上没有这家机构，兴许是看花了眼。点地图上带字的圆点，' +
      '就能看那家机构管哪一片。</p>');
  }
  var cat = _govmap352CatOf(agency.cat);
  var sub = [cat.name, agency.level, agency.city].filter(Boolean).join(' · ');
  var row = function (label, value) {
    return '<div style="display:flex;gap:10px;padding:7px 0;' +
      'border-top:1px solid #efe7d6;font-size:13px;line-height:1.6">' +
      '<span style="flex:none;width:76px;color:#8a7f6a">' + label + '</span>' +
      '<span style="flex:1">' + value + '</span></div>';
  };
  var jurisdiction = _govmap352ListText(agency.jurisdiction);
  var storeNames = _govmap352ListText(agency.stores);
  var storeText = '行无疆 ' + _govmap352CountText(agency.stores, '家店') +
    (storeNames && !/^\d+$/.test(storeNames) ? '（' + _govmap352Esc(storeNames) + '）' : '');
  var plan = _govmap352ListText(agency.plan);
  var cases = _govmap352CasesOf(agency);
  var caseHtml;
  if (cases == null) {
    caseHtml = '与行无疆相关的记录还没整理出来，眼下看不到。';
  } else if (!cases.length) {
    caseHtml = '暂无与行无疆相关的检查或案件记录。';
  } else {
    caseHtml = cases.slice(0, 5).map(function (c) {
      /* 真案件字段（gov352View）：认定日期/线索种类/办理状态；
       * 旧式记录字段（day/title/status）也认。 */
      var when = '';
      if (c.orderedDateTxt) when = String(c.orderedDateTxt);
      else if (isFinite(+c.day) && c.day != null) when = _govmap352Date(+c.day);
      else if (c.date) when = String(c.date);
      var what = c.kindName || c.title || c.text || c.type || '一桩记录';
      var tail = [c.storeName, c.statusName || c.status, c.result,
        c.fine ? '罚款 ¥' + Math.round(c.fine).toLocaleString('zh-CN') : '']
        .filter(Boolean).join(' · ');
      return '<div style="padding:4px 0">' +
        (when ? '<span style="color:#8a7f6a">' + _govmap352Esc(when) + '</span> ' : '') +
        _govmap352Esc(what) +
        (tail ? '<span style="color:#8a7f6a">（' + _govmap352Esc(tail) + '）</span>' : '') +
        '</div>';
    }).join('');
  }
  return wrap(head(agency.name, sub, cat.color, cat.mark) +
    '<div style="margin-top:8px">' +
    row('管辖范围', jurisdiction ? _govmap352Esc(jurisdiction) : '还没摸清它管哪一片。') +
    row('监管门店', storeText) +
    row('待处理', _govmap352CountText(agency.backlog, '件')) +
    row('检查计划', plan ? _govmap352Esc(plan) : '近期没听说有检查安排。') +
    row('相关记录', caseHtml) +
    '</div>' +
    '<div style="font-size:12px;color:#8a7f6a;margin-top:8px">' +
    _govmap352Date(_govmap352Day()) + ' · 机构按自己的规矩办事，' +
    '行无疆能做的是把店开规矩、配合检查。</div>');
}

/* ---------- 面板浮层（点圆点打开，关闭钮与 Esc 关） ---------- */
function govmap352ClosePanel() {
  try {
    if (typeof document === 'undefined') return false;
    var el = document.getElementById('gov352-panel');
    if (el && el.parentNode) el.parentNode.removeChild(el);
    else if (el && el.remove) el.remove();
    return !!el;
  } catch (e) { return false; }
}
function govmap352OpenPanel(agencyId) {
  try {
    if (typeof document === 'undefined' || !document.createElement) return false;
    govmap352ClosePanel();
    var el = document.createElement('div');
    el.id = 'gov352-panel';
    el.setAttribute && el.setAttribute('role', 'dialog');
    el.setAttribute && el.setAttribute('aria-label', '机构详情');
    el.style.cssText = 'position:absolute;right:12px;top:12px;z-index:30;max-width:calc(100% - 24px)';
    el.innerHTML = govmap352PanelHTML(agencyId);
    var host = null;
    try { host = _govmap352Map && _govmap352Map.getContainer && _govmap352Map.getContainer(); }
    catch (e) { host = null; }
    if (!host) host = document.body;
    if (!host || !host.appendChild) return false;
    host.appendChild(el);
    var btn = el.querySelector && el.querySelector('[data-gov352-close]');
    if (btn && btn.addEventListener) {
      btn.addEventListener('click', function () { govmap352ClosePanel(); });
    }
    if (!_govmap352EscBound && document.addEventListener) {
      _govmap352EscBound = true;
      document.addEventListener('keydown', function (ev) {
        if (ev && (ev.key === 'Escape' || ev.key === 'Esc')) govmap352ClosePanel();
      });
    }
    return true;
  } catch (e) { return false; }
}

/* ---------- 图层开关（按类筛，状态只记在眼前） ---------- */
function govmap352Visible() {
  return { market: _govmap352Visible.market, tax: _govmap352Visible.tax,
    labor: _govmap352Visible.labor, fire: _govmap352Visible.fire };
}
function _govmap352CatFilter() {
  var on = _govmap352Cats.filter(function (c) { return _govmap352Visible[c.id]; })
    .map(function (c) { return c.id; });
  if (!on.length) return ['==', ['get', 'cat'], '__none__'];
  return ['in', ['get', 'cat'], ['literal', on]];
}
function _govmap352ApplyFilter() {
  var m = _govmap352Map;
  if (!m || !m.setFilter) return;
  var catF = _govmap352CatFilter();
  try {
    if (m.getLayer && m.getLayer('gov352-poi-dot')) m.setFilter('gov352-poi-dot', catF);
    if (m.getLayer && m.getLayer('gov352-poi-mark')) m.setFilter('gov352-poi-mark', catF);
    if (m.getLayer && m.getLayer('gov352-poi-label-city')) {
      m.setFilter('gov352-poi-label-city', ['all', ['==', ['get', 'tier'], 'city'], catF]);
    }
    if (m.getLayer && m.getLayer('gov352-poi-label-local')) {
      m.setFilter('gov352-poi-label-local', ['all', ['!=', ['get', 'tier'], 'city'], catF]);
    }
  } catch (e) {}
}
function govmap352SetVisible(cat, on) {
  if (!_govmap352CatOf(cat)) return false;
  _govmap352Visible[cat] = !!on;
  _govmap352ApplyFilter();
  return true;
}
function govmap352ToggleAll(on) {
  var target = (typeof on === 'boolean') ? on
    : !_govmap352Cats.some(function (c) { return _govmap352Visible[c.id]; });
  _govmap352Cats.forEach(function (c) { _govmap352Visible[c.id] = target; });
  _govmap352ApplyFilter();
  return govmap352Visible();
}

/* ---------- 开关钮（总部卡或地图工具条挂载） ---------- */
function govmap352ChipsHTML() {
  var gj = govmap352GeoJSON();
  var counts = {};
  gj.features.forEach(function (f) { counts[f.properties.cat] = (counts[f.properties.cat] || 0) + 1; });
  var btns = _govmap352Cats.map(function (c) {
    var on = _govmap352Visible[c.id];
    return '<button type="button" data-gov352-cat="' + c.id + '" aria-pressed="' +
      (on ? 'true' : 'false') + '" style="min-height:44px;padding:8px 14px;' +
      'border-radius:999px;cursor:pointer;font-size:13px;display:inline-flex;' +
      'align-items:center;gap:7px;border:1px solid ' + (on ? c.color : '#d8cfc0') + ';' +
      'background:' + (on ? '#fffdf7' : '#f3eee2') + ';color:' +
      (on ? '#33302a' : '#9a8f78') + '">' +
      '<span aria-hidden="true" style="width:16px;height:16px;border-radius:50%;flex:none;' +
      'background:' + c.color + ';color:#fff;font-size:10px;font-weight:700;' +
      'display:inline-flex;align-items:center;justify-content:center;' +
      'border:1.5px solid #fff;box-shadow:0 1px 3px rgba(0,0,0,.25)">' + c.mark + '</span>' +
      c.name + (gj.known ? ' · ' + (counts[c.id] || 0) + ' 家' : '') + '</button>';
  }).join('');
  return '<div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center">' + btns +
    '<span style="font-size:12px;color:#8a7f6a">' + _govmap352Esc(gj.note) + '</span></div>';
}
function govmap352BindChips(root, rerender) {
  if (!root || !root.querySelectorAll) return false;
  var btns = root.querySelectorAll('[data-gov352-cat]');
  Array.prototype.forEach.call(btns, function (btn) {
    if (!btn.addEventListener || btn._govmap352Bound) return;
    btn._govmap352Bound = true;
    btn.addEventListener('click', function () {
      var cat = btn.getAttribute && btn.getAttribute('data-gov352-cat');
      if (!_govmap352CatOf(cat)) return;
      govmap352SetVisible(cat, !_govmap352Visible[cat]);
      if (btn.setAttribute) {
        btn.setAttribute('aria-pressed', _govmap352Visible[cat] ? 'true' : 'false');
      }
      if (typeof rerender === 'function') rerender();
    });
  });
  return true;
}

/* ---------- 地图图层（仿 delivery-map：取图、建层、看守重建） ---------- */
function _govmap352GetMap() {
  try {
    if (typeof CITYREAL !== 'undefined' && CITYREAL &&
        typeof CITYREAL._map === 'function') return CITYREAL._map();
  } catch (e) {}
  return null;
}
function _govmap352EnsureLayers(m) {
  if (!m.getSource('gov352-poi')) {
    m.addSource('gov352-poi', { type: 'geojson', data: govmap352GeoJSON() });
  }
  if (!m.getLayer('gov352-poi-dot')) {
    m.addLayer({
      id: 'gov352-poi-dot', type: 'circle', source: 'gov352-poi',
      paint: {
        'circle-color': ['get', 'color'],
        'circle-radius': ['interpolate', ['linear'], ['zoom'],
          10, 5, 12, 7, 14, 9, 16, 11],
        'circle-stroke-color': '#FFFFFF', 'circle-stroke-width': 2,
      },
    });
  }
  if (!m.getLayer('gov352-poi-mark')) {
    m.addLayer({
      id: 'gov352-poi-mark', type: 'symbol', source: 'gov352-poi', minzoom: 11,
      layout: {
        'text-field': ['get', 'mark'], 'text-size': 10,
        'text-font': ['Noto Sans Bold'], 'text-allow-overlap': true,
        'text-ignore-placement': true,
      },
      paint: { 'text-color': '#FFFFFF' },
    });
  }
  var labelLayout = {
    'text-field': ['get', 'short'], 'text-size': 11,
    'text-font': ['Noto Sans Bold'], 'text-anchor': 'top',
    'text-offset': [0, 0.9], 'text-allow-overlap': false,
  };
  var labelPaint = {
    'text-color': '#3a352b', 'text-halo-color': 'rgba(255,253,247,0.92)',
    'text-halo-width': 1.4,
  };
  if (!m.getLayer('gov352-poi-label-city')) {
    m.addLayer({ id: 'gov352-poi-label-city', type: 'symbol', source: 'gov352-poi',
      minzoom: 11.5, layout: labelLayout, paint: labelPaint });
  }
  if (!m.getLayer('gov352-poi-label-local')) {
    m.addLayer({ id: 'gov352-poi-label-local', type: 'symbol', source: 'gov352-poi',
      minzoom: 13.5, layout: labelLayout, paint: labelPaint });
  }
}
function govmap352Refresh() {
  var m = _govmap352Map || _govmap352GetMap();
  if (!m) return false;
  if (m !== _govmap352Map) return govmap352Attach(m);
  try {
    _govmap352EnsureLayers(m);
    var src = m.getSource && m.getSource('gov352-poi');
    if (src && src.setData) src.setData(govmap352GeoJSON());
    _govmap352ApplyFilter();
    return true;
  } catch (e) { return false; }
}
function govmap352Attach(map) {
  var m = map || _govmap352GetMap();
  if (!m || !m.addSource || !m.addLayer) return false;
  _govmap352Map = m;
  try {
    var styleReady = (typeof m.isStyleLoaded === 'function') ? m.isStyleLoaded() : true;
    if (!styleReady) {
      if (m.once) m.once('load', function () { govmap352Attach(m); });
      return true;
    }
  } catch (e) {}
  try {
    _govmap352EnsureLayers(m);
    var src = m.getSource && m.getSource('gov352-poi');
    if (src && src.setData) src.setData(govmap352GeoJSON());
    _govmap352ApplyFilter();
  } catch (e) { return false; }
  if (_govmap352ClickMap !== m && m.on) {
    _govmap352ClickMap = m;
    try {
      m.on('click', 'gov352-poi-dot', function (ev) {
        var f = ev && ev.features && ev.features[0];
        if (f && f.properties && f.properties.id != null) {
          govmap352OpenPanel(f.properties.id);
        }
      });
      m.on('mouseenter', 'gov352-poi-dot', function () {
        try { m.getCanvas().style.cursor = 'pointer'; } catch (e) {}
      });
      m.on('mouseleave', 'gov352-poi-dot', function () {
        try { m.getCanvas().style.cursor = ''; } catch (e) {}
      });
    } catch (e) {}
  }
  return true;
}
/* 地图重建看守：每 1.5 秒看 CITYREAL._map()，换了新地图或图层
 * 被样式重载冲掉，就重新接上（与 delivery-map 同一做法）。 */
function govmap352Bind() {
  govmap352Attach();
  if (_govmap352Timer) return true;
  if (typeof setInterval === 'undefined') return false;
  _govmap352Timer = setInterval(function () {
    var m = _govmap352GetMap();
    if (!m) return;
    if (m !== _govmap352Map) { govmap352Attach(m); return; }
    try {
      if (m.getSource && !m.getSource('gov352-poi')) { govmap352Attach(m); return; }
      /* 新店开进新城市、机构增减时圆点跟上：名单变了才重画 */
      var gj = govmap352GeoJSON();
      var sig = gj.features.map(function (f) {
        return f.properties.id + '@' + f.geometry.coordinates.join(',');
      }).join(';');
      if (sig !== _govmap352Sig) {
        _govmap352Sig = sig;
        var src = m.getSource && m.getSource('gov352-poi');
        if (src && src.setData) src.setData(gj);
        _govmap352ApplyFilter();
      }
    } catch (e) {}
  }, 1500);
  return true;
}
