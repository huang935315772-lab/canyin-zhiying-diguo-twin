/* ================= 地图建筑入口（sandbox/scene3d-entry-ops.js）v3.46 =================
 * 局部 3D 场景第①步的贯穿件：城市地图上三类自家建筑——门店、
 * 公司总部、名下房产——点进去看，进门前把地图中心、缩放、选
 * 中哪栋记下，出来回到原位。本文件只管「哪栋能进、现在在哪
 * 栋里、出来回哪儿」，不画屋子、不动经营账、不扣钱：
 *   ① 标记只读现账现算：门店读 GAME.state.stores.list 的
 *      lat/lng（expand.js 开店时写下的真坐标）；总部所在城市读
 *      patrol-ops.js 的 PATROL_OPS_PARAMS.hqCity，现账里没有总
 *      部确切坐标就明说位置暂缺、不编坐标（哪天现账有了
 *      GAME.state.hq.lat/lng 自动标上）；名下房产读
 *      GAME.state.founderLife.assets 里 kind 为 house 的，房
 *      产账没有 lat/lng 就明说位置暂缺、不编坐标。只看不落键、
 *      不动钱，开局零变化；
 *   ② 进出校验：没这栋、房子已卖/挂牌出售中/是临街商铺不住
 *      人、已经在某栋里还没出来，都拒绝且一分不动、不落键；
 *      进门成功才建状态，记下进门那一刻的地图中心/缩放/选中；
 *      出来把记下的原位交回给地图，选中哪栋一并交回，好把那
 *      栋重新亮起来。没在任何一栋里时喊出来，同样拒绝零副作用；
 *   ③ 状态挂 GAME.state.cross.scene3d346（随全量克隆进存档，
 *      格式仍为 1），只在真进门后才建；旧档没有这一格照常打
 *      开。读档强制以存档为准覆盖、旧档无键清残留；坏档逐格
 *      清洗：正在哪栋须是现账里真有、真能进的那栋（房子卖了
 *      还赖在里面的一律清掉），地图原位坐标越界清掉、缩放钳
 *      回寻常范围，来访记录日子排到明天以后的清掉，条数封顶。
 * 文案只写游戏世界里的事（哪栋楼、在哪座城、能不能进、出来
 * 回哪儿）。
 * 集成（集成组）：
 *   - 拼入顺序：排在 map-tabs.js 之后即可（只读门店/房产原账
 *     与 PATROL_OPS_PARAMS，任一没拼入也不报错、账缺明说暂
 *     缺）；拼版清单里加本文件一块，并同步 twin 仓库 sandbox/
 *     镜像再拼版；
 *   - 门店图钉点击：地图图钉是 CITYREAL 画的 DOM（.cr-pin，
 *     内含 .lb 店名，见 map-tabs.js filterPins 的读法），点图
 *     钉开的门店详情卡里加一行按钮：
 *       scene3d346ButtonHTML('store', store.id)
 *     按钮带 data-scene3d-enter="store:<id>"，详情卡容器上做
 *     一次事件委托：点中后先取当前地图原位再进门——
 *       var m = CITYREAL._map();
 *       var c = m && m.getCenter ? m.getCenter() : null;
 *       var r = scene3d346Enter('store', id, {
 *         center: c ? [c.lng, c.lat] : null,
 *         zoom: m && m.getZoom ? m.getZoom() : null,
 *         selected: { kind: 'store', id: id } });
 *       if (r.ok) 打开这家店的店面/室内（B 组外观层接此处）；
 *     r.ok 为假时把 r.msg 摆给老板看，什么都别动；
 *   - 总部/房产标记层：照 delivery-map.js DeliveryMap 的
 *     ensureSources 路数，在 CITYREAL._map() 上加一层
 *     'scene3d-markers'（circle + symbol 标签），数据取
 *     scene3d346Markers() 里 located 为真的总部与房产（位置
 *     暂缺的不画、不编坐标）；点标记同上调
 *     scene3d346Enter('hq', 'hq', 原位) 或
 *     scene3d346Enter('home', assetId, 原位)，成功后分别打开
 *     总部大楼/这套房子。地图侧栏也可直接挂整张卡：
 *       if (typeof scene3d346Mount === 'function') scene3d346Mount(B);
 *     卡上按钮同带 data-scene3d-enter / data-scene3d-exit，
 *     委托处理与图钉处同一套；
 *   - 出来回原位：屋里「回到地图」按钮调
 *       var r = scene3d346Exit();
 *       if (r.ok && r.returnTo && r.returnTo.center)
 *         CITYREAL.flyTo(r.returnTo.center[0], r.returnTo.center[1],
 *                        r.returnTo.zoom, 52);
 *     再按 r.returnTo.selected 把进门前选中的那栋重新亮起来
 *     （图钉按 .lb 店名找，与 filterPins 同一读法）；
 *   - 读档（save.js，其它 cross 子键那一行旁）加一行，强制以
 *     存档为准覆盖、旧档无键清残留：
 *       try { if (typeof scene3d346Restore === 'function') scene3d346Restore(g && g.cross ? _saveClone(g.cross.scene3d346) : undefined); else _saveForceSubkey(GAME.state.cross, g && g.cross, 'scene3d346'); } catch (e) { notePartial('domain:cross:restore-threw'); }
 * 函数名查重：scene3d / SCENE3D346 / _s3d346 / scene3d346 /
 * scene3d- 前缀在 sandbox 内无重名（2026-12-16 grep 核过）。 */
var SCENE3D346_PARAMS = {
  visitCap: 60,        /* 来访记录至多留最近这么多条 */
  logCap: 30,          /* 进出流水至多留最近这么多条 */
  zoomMin: 3,          /* 地图缩放寻常范围，坏档钳回 */
  zoomMax: 20,
  cardStoreCap: 12,    /* 卡上门店至多摆这么多家，其余报总数 */
};

/* ---------- 小工具 ---------- */
function _s3d346Day() {
  try { if (typeof GAME !== 'undefined' && GAME && GAME.state && GAME.state.time && isFinite(GAME.state.time.day)) return Math.floor(GAME.state.time.day); } catch (e) {}
  try { if (typeof gDay !== 'undefined' && isFinite(gDay)) return Math.floor(gDay); } catch (e) {}
  return 1;
}
function _s3d346Esc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
  });
}
function _s3d346Num(v) { return (typeof v === 'number' && isFinite(v)) ? v : null; }
function _s3d346Coord(lat, lng) {
  var la = _s3d346Num(lat), ln = _s3d346Num(lng);
  if (la === null || ln === null) return null;
  if (la < -90 || la > 90 || ln < -180 || ln > 180) return null;
  if (la === 0 && ln === 0) return null; /* 0,0 是没填，不是真位置 */
  return { lat: la, lng: ln };
}
function _s3d346KindName(kind) {
  return kind === 'hq' ? '公司总部' : kind === 'home' ? '名下房产' : '门店';
}
function _s3d346EnterWord(kind) {
  return kind === 'hq' ? '进总部看看' : kind === 'home' ? '进屋看看' : '进店看看';
}

/* ---------- 标记派生：只读现账，读不到明说暂缺 ---------- */
function _s3d346StoreList() {
  try {
    if (typeof GAME !== 'undefined' && GAME && GAME.state && GAME.state.stores &&
        Array.isArray(GAME.state.stores.list)) return GAME.state.stores.list;
  } catch (e) {}
  return null;
}
function _s3d346HomeAssets() {
  try {
    if (typeof GAME !== 'undefined' && GAME && GAME.state && GAME.state.founderLife &&
        Array.isArray(GAME.state.founderLife.assets)) return GAME.state.founderLife.assets;
  } catch (e) {}
  return null;
}
function _s3d346StoreMarker(s) {
  var coord = _s3d346Coord(s.lat, s.lng);
  var closed = String(s.status || '') !== '营业中';
  return {
    kind: 'store', id: s.id, name: String(s.name || '没名字的店'),
    city: s.city ? String(s.city) : null,
    lat: coord ? coord.lat : null, lng: coord ? coord.lng : null,
    located: !!coord, canEnter: !closed,
    why: closed ? '这家店现在没在营业，门关着，先不进店；等它重新开门再进去看看。' : '',
    label: (s.city ? String(s.city) + ' · ' : '') + (closed ? '没在营业' : '营业中') +
      (coord ? '' : ' · 还没标到地图上'),
  };
}
function _s3d346HqMarker() {
  var city = null, coord = null;
  try {
    if (typeof PATROL_OPS_PARAMS !== 'undefined' && PATROL_OPS_PARAMS && PATROL_OPS_PARAMS.hqCity) {
      city = String(PATROL_OPS_PARAMS.hqCity);
    }
  } catch (e) {}
  try {
    var hq = (typeof GAME !== 'undefined' && GAME && GAME.state) ? GAME.state.hq : null;
    if (hq && typeof hq === 'object') {
      coord = _s3d346Coord(hq.lat, hq.lng);
      if (!city && hq.city) city = String(hq.city);
    }
  } catch (e) {}
  return {
    kind: 'hq', id: 'hq', name: '行无疆总部', city: city,
    lat: coord ? coord.lat : null, lng: coord ? coord.lng : null,
    located: !!coord, canEnter: true,
    why: coord ? '' : '总部' + (city ? '在' + city : '在哪座城还没定') +
      '，还没标到地图上；从这张卡照样能进总部看看。',
    label: (city ? city + ' · ' : '所在城市还没定 · ') +
      (coord ? '已标在地图上' : '还没标到地图上'),
  };
}
function _s3d346HomeMarker(a) {
  var coord = _s3d346Coord(a.lat, a.lng);
  var can = true, why = '';
  if (a.catalogId === 'house-shop') { can = false; why = '临街商铺是做生意收租的，不住人，先不进屋。'; }
  else if (a.status === '已售') { can = false; why = '这套房子已经卖出去了，不能再进屋。'; }
  else if (a.status === '出售中') { can = false; why = '这套房子正在挂牌出售，先撤牌、不卖了再进屋。'; }
  else if (a.status === '租赁中') { can = false; why = '这套房子是租着用的，先不进屋布置。'; }
  else if (a.status !== '持有') { can = false; why = '这套房子现在的状态不能进屋。'; }
  return {
    kind: 'home', id: a.id, name: String(a.name || '没名字的房子'),
    city: a.city ? String(a.city) : null,
    lat: coord ? coord.lat : null, lng: coord ? coord.lng : null,
    located: !!coord, canEnter: can, why: why,
    label: String(a.status || '状态暂缺') +
      (coord ? ' · 已标在地图上' : ' · 还没标到地图上'),
  };
}
/* 三类建筑标记一次派生：{ stores, hq, homes, missing[] }。
 * missing 是明说的暂缺（门店账/房产账整本读不到），不编数。 */
function scene3d346Markers() {
  var missing = [];
  var list = _s3d346StoreList();
  var stores = [];
  if (!list) missing.push('门店的账还没对上，地图上先不摆自家门店。');
  else {
    for (var i = 0; i < list.length; i++) {
      var s = list[i];
      if (s && typeof s === 'object' && s.id !== undefined && s.id !== null) stores.push(_s3d346StoreMarker(s));
    }
  }
  var assets = _s3d346HomeAssets();
  var homes = [];
  if (!assets) missing.push('名下房产的账还没对上，先不摆自家房子。');
  else {
    for (var j = 0; j < assets.length; j++) {
      var a = assets[j];
      if (a && typeof a === 'object' && a.kind === 'house' && a.id) homes.push(_s3d346HomeMarker(a));
    }
  }
  return { stores: stores, hq: _s3d346HqMarker(), homes: homes, missing: missing };
}
function _s3d346FindMarker(kind, id) {
  if (kind !== 'store' && kind !== 'hq' && kind !== 'home') return null;
  if (id === undefined || id === null || id === '__proto__' || id === 'constructor') return null;
  var m = scene3d346Markers();
  if (kind === 'hq') return (String(id) === 'hq') ? m.hq : null;
  var arr = kind === 'store' ? m.stores : m.homes;
  for (var i = 0; i < arr.length; i++) if (String(arr[i].id) === String(id)) return arr[i];
  return null;
}

/* ---------- 状态：挂 cross.scene3d346，懒种子、坏档清洗 ---------- */
function _s3d346Blank() {
  return { v: 1, seq: 0, inside: null, lastReturn: null,
    visits: [], stats: { store: 0, hq: 0, home: 0 }, log: [] };
}
function _s3d346HasState() {
  try {
    return !!(typeof GAME !== 'undefined' && GAME.state && GAME.state.cross &&
      GAME.state.cross.scene3d346 && typeof GAME.state.cross.scene3d346 === 'object' &&
      !Array.isArray(GAME.state.cross.scene3d346));
  } catch (e) { return false; }
}
function _s3d346CleanMap(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  var center = null;
  if (Array.isArray(raw.center) && raw.center.length >= 2) {
    var coord = _s3d346Coord(raw.center[1], raw.center[0]); /* center 是 [lng, lat] */
    if (coord) center = [coord.lng, coord.lat];
  }
  var zoom = _s3d346Num(raw.zoom);
  if (zoom !== null) {
    zoom = Math.max(SCENE3D346_PARAMS.zoomMin, Math.min(SCENE3D346_PARAMS.zoomMax, zoom));
    zoom = Math.round(zoom * 100) / 100;
  }
  var selected = null;
  var sel = raw.selected;
  if (sel && typeof sel === 'object' &&
      (sel.kind === 'store' || sel.kind === 'hq' || sel.kind === 'home') &&
      sel.id !== undefined && sel.id !== null &&
      sel.id !== '__proto__' && sel.id !== 'constructor') {
    selected = { kind: sel.kind, id: sel.id };
  }
  if (!center && zoom === null && !selected) return null;
  return { center: center, zoom: zoom, selected: selected };
}
function _s3d346Clean(raw) {
  var st = _s3d346Blank();
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return st;
  var today = _s3d346Day();
  var seq = _s3d346Num(raw.seq);
  st.seq = seq === null ? 0 : Math.max(0, Math.min(1000000, Math.floor(seq)));
  /* 正在哪栋：须是现账里真有、真能进的那栋，否则清掉不赖着 */
  var ins = raw.inside;
  if (ins && typeof ins === 'object') {
    var marker = _s3d346FindMarker(ins.kind, ins.id);
    var day = _s3d346Num(ins.day);
    if (marker && marker.canEnter && day !== null && day >= 1 && day <= today) {
      st.inside = { kind: marker.kind, id: marker.id, name: marker.name,
        day: Math.floor(day), map: _s3d346CleanMap(ins.map) };
    }
  }
  st.lastReturn = _s3d346CleanMap(raw.lastReturn);
  if (Array.isArray(raw.visits)) {
    for (var i = 0; i < raw.visits.length && st.visits.length < SCENE3D346_PARAMS.visitCap; i++) {
      var v = raw.visits[i];
      if (!v || typeof v !== 'object') continue;
      if (v.kind !== 'store' && v.kind !== 'hq' && v.kind !== 'home') continue;
      if (v.id === undefined || v.id === null || v.id === '__proto__') continue;
      var vd = _s3d346Num(v.day);
      if (vd === null || vd < 1 || vd > today) continue; /* 排到明天以后的来访清掉 */
      st.visits.push({ kind: v.kind, id: v.id,
        name: String(v.name || '').slice(0, 40), day: Math.floor(vd) });
    }
  }
  if (raw.stats && typeof raw.stats === 'object') {
    ['store', 'hq', 'home'].forEach(function (k) {
      var n = _s3d346Num(raw.stats[k]);
      st.stats[k] = n === null ? 0 : Math.max(0, Math.min(1000000, Math.floor(n)));
    });
  }
  if (Array.isArray(raw.log)) {
    for (var j = 0; j < raw.log.length && st.log.length < SCENE3D346_PARAMS.logCap; j++) {
      var e = raw.log[j];
      if (!e || typeof e !== 'object') continue;
      var ed = _s3d346Num(e.day);
      if (ed === null || ed < 1 || ed > today) continue;
      st.log.push({ day: Math.floor(ed), text: String(e.text || '').slice(0, 80) });
    }
  }
  return st;
}
function _s3d346Read() {
  if (!_s3d346HasState()) return null;
  try { return _s3d346Clean(GAME.state.cross.scene3d346); } catch (e) { return null; }
}
function _s3d346Ensure() {
  if (!_s3d346HasState()) GAME.state.cross.scene3d346 = _s3d346Blank();
  var st = _s3d346Clean(GAME.state.cross.scene3d346);
  GAME.state.cross.scene3d346 = st;
  return st;
}
/* 读档：强制以存档为准覆盖，旧档无键清残留（防串档）。 */
function scene3d346Restore(saved) {
  try {
    if (typeof GAME === 'undefined' || !GAME.state || !GAME.state.cross) return;
    if (saved === undefined || saved === null) { delete GAME.state.cross.scene3d346; return; }
    GAME.state.cross.scene3d346 = _s3d346Clean(saved);
  } catch (e) {}
}

/* ---------- 进出：校验不过拒绝零副作用 ---------- */
function scene3d346Inside() {
  var st = _s3d346Read();
  return st && st.inside ? st.inside : null;
}
function scene3d346Enter(kind, id, mapView) {
  var marker = _s3d346FindMarker(kind, id);
  if (!marker) {
    return { ok: false, reason: 'notfound',
      msg: '地图上没找到这栋' + _s3d346KindName(kind) + '，先回地图上看看。' };
  }
  if (!marker.canEnter) return { ok: false, reason: 'closed', msg: marker.why };
  var cur = scene3d346Inside();
  if (cur) {
    return { ok: false, reason: 'inside',
      msg: '你还在「' + cur.name + '」里，先出来回到地图，再去别处看看。' };
  }
  var st = _s3d346Ensure();
  var today = _s3d346Day();
  st.seq += 1;
  st.inside = { kind: marker.kind, id: marker.id, name: marker.name,
    day: today, map: _s3d346CleanMap(mapView) };
  st.stats[marker.kind] += 1;
  st.visits.unshift({ kind: marker.kind, id: marker.id, name: marker.name, day: today });
  if (st.visits.length > SCENE3D346_PARAMS.visitCap) st.visits.length = SCENE3D346_PARAMS.visitCap;
  st.log.unshift({ day: today, text: '进了「' + marker.name + '」看看。' });
  if (st.log.length > SCENE3D346_PARAMS.logCap) st.log.length = SCENE3D346_PARAMS.logCap;
  return { ok: true, inside: st.inside,
    msg: '进了「' + marker.name + '」。' + (marker.why ? marker.why : '') +
      '出来时回到地图原处。' };
}
function scene3d346Exit() {
  var st = _s3d346Read();
  if (!st || !st.inside) {
    return { ok: false, reason: 'outside', msg: '你现在就在地图上，没有要出来的屋子。' };
  }
  var live = _s3d346Ensure();
  var name = live.inside.name;
  var back = live.inside.map || null;
  live.inside = null;
  live.lastReturn = back;
  live.log.unshift({ day: _s3d346Day(), text: '从「' + name + '」出来，回到地图原处。' });
  if (live.log.length > SCENE3D346_PARAMS.logCap) live.log.length = SCENE3D346_PARAMS.logCap;
  return { ok: true, returnTo: back,
    msg: '从「' + name + '」出来了，回到地图原处。' };
}
/* 屋里关门时喊一声：正好在这一栋里就出来回地图原位，
 * 不在这一栋里什么都不动。 */
function scene3d346ExitIfInside(kind, id) {
  var cur = scene3d346Inside();
  if (!cur || cur.kind !== kind) return false;
  if (id !== undefined && id !== null && String(cur.id) !== String(id)) return false;
  var out = scene3d346Exit();
  if (out.ok && out.returnTo && out.returnTo.center &&
      typeof CITYREAL !== 'undefined' && CITYREAL.flyTo) {
    try { CITYREAL.flyTo(out.returnTo.center[0], out.returnTo.center[1], out.returnTo.zoom, 52); } catch (e) {}
  }
  return !!out.ok;
}
/* 一屏总览读数（只读，不落键）：标记 + 现在在哪栋 + 暂缺明说。 */
function scene3d346View() {
  var m = scene3d346Markers();
  var st = _s3d346Read();
  return {
    markers: m,
    inside: st && st.inside ? st.inside : null,
    lastReturn: st ? st.lastReturn : null,
    visits: st ? st.visits : [],
    stats: st ? st.stats : { store: 0, hq: 0, home: 0 },
  };
}

/* ---------- 卡片与按钮（文案只写游戏世界的事，按钮够大） ---------- */
function scene3d346ButtonHTML(kind, id) {
  var marker = _s3d346FindMarker(kind, id);
  var style = 'min-height:44px;padding:10px 16px;border-radius:10px;cursor:pointer;';
  if (!marker) {
    return '<button type="button" disabled style="' + style + 'opacity:.55">地图上没找到这栋</button>';
  }
  var cur = scene3d346Inside();
  if (cur) {
    return '<button type="button" disabled style="' + style + 'opacity:.55">' +
      '先从「' + _s3d346Esc(cur.name) + '」出来</button>';
  }
  if (!marker.canEnter) {
    return '<button type="button" disabled style="' + style + 'opacity:.55">' +
      _s3d346Esc(marker.why) + '</button>';
  }
  return '<button type="button" data-scene3d-enter="' + marker.kind + ':' +
    _s3d346Esc(String(marker.id)) + '" style="' + style + '">' +
    _s3d346EnterWord(marker.kind) + '</button>';
}
function _s3d346RowHTML(marker) {
  var dot = marker.located ? '● 已标在地图上' : '○ 还没标到地图上';
  return '<div style="display:flex;align-items:center;gap:10px;padding:6px 0">' +
    '<div style="flex:1;min-width:0"><div>' + dot + ' ' + _s3d346Esc(marker.name) + '</div>' +
    '<div style="opacity:.75;font-size:12px">' + _s3d346Esc(marker.label) +
    (marker.why && marker.canEnter ? ' · ' + _s3d346Esc(marker.why) : '') + '</div></div>' +
    scene3d346ButtonHTML(marker.kind, marker.id) + '</div>';
}
function scene3d346CardHTML() {
  var v = scene3d346View();
  var m = v.markers;
  var html = '<div class="scene3d-card">';
  html += '<div style="opacity:.85;font-size:12px">点一栋进去看看，出来还回到地图原处。</div>';
  if (v.inside) {
    html += '<div style="margin:8px 0">▲ 你正在「' + _s3d346Esc(v.inside.name) + '」里。' +
      '<button type="button" data-scene3d-exit="1" style="min-height:44px;padding:10px 16px;' +
      'border-radius:10px;cursor:pointer;margin-left:8px">回到地图</button></div>';
  }
  m.missing.forEach(function (t) {
    html += '<div style="opacity:.75;font-size:12px;margin:4px 0">' + _s3d346Esc(t) + '</div>';
  });
  html += '<div style="font-weight:600;margin-top:8px">公司总部</div>' + _s3d346RowHTML(m.hq);
  html += '<div style="font-weight:600;margin-top:8px">名下房产</div>';
  if (!m.homes.length) {
    html += '<div style="opacity:.85;font-size:12px">名下还没有房子，去创始人房产页买了房，再回这里进屋看看。</div>';
  } else {
    m.homes.forEach(function (h) { html += _s3d346RowHTML(h); });
  }
  html += '<div style="font-weight:600;margin-top:8px">门店（共 ' + m.stores.length + ' 家）</div>';
  if (!m.stores.length) {
    html += '<div style="opacity:.85;font-size:12px">还没有门店，先在地图上开一家店，再回这里进店看看。</div>';
  } else {
    m.stores.slice(0, SCENE3D346_PARAMS.cardStoreCap).forEach(function (s) { html += _s3d346RowHTML(s); });
    if (m.stores.length > SCENE3D346_PARAMS.cardStoreCap) {
      html += '<div style="opacity:.75;font-size:12px">其余 ' +
        (m.stores.length - SCENE3D346_PARAMS.cardStoreCap) +
        ' 家在地图上点图钉进店，位置暂缺的店先从门店名单里找。</div>';
    }
  }
  if (v.visits.length) {
    html += '<div style="opacity:.75;font-size:12px;margin-top:8px">最近去过：' +
      v.visits.slice(0, 3).map(function (x) { return _s3d346Esc(x.name); }).join('、') + '</div>';
  }
  html += '</div>';
  return html;
}
function scene3d346Mount(el) {
  if (!el || typeof document === 'undefined') return false;
  var card = document.createElement('div');
  card.className = 'miniCard glass';
  card.style.marginBottom = '12px';
  card.innerHTML = '<h4>自家建筑</h4><div id="scene3d346Box">' + scene3d346CardHTML() + '</div>';
  el.appendChild(card);
  card.addEventListener('click', function (ev) {
    var t = ev.target && ev.target.closest ? ev.target.closest('[data-scene3d-enter],[data-scene3d-exit]') : null;
    if (!t) return;
    var box = card.querySelector('#scene3d346Box');
    var redraw = function () {
      if (!box) return;
      var ae = document.activeElement;
      var key = ae && box.contains && box.contains(ae) && ae.getAttribute
        ? (ae.getAttribute('data-scene3d-enter') || ae.getAttribute('data-scene3d-exit')) : null;
      box.innerHTML = scene3d346CardHTML();
      if (key) {
        var next = box.querySelector('[data-scene3d-enter="' + key + '"]') ||
          box.querySelector('[data-scene3d-exit]');
        if (next && next.focus) next.focus();
      }
    };
    if (t.getAttribute('data-scene3d-exit')) {
      var out = scene3d346Exit();
      if (out.ok && out.returnTo && out.returnTo.center &&
          typeof CITYREAL !== 'undefined' && CITYREAL.flyTo) {
        try { CITYREAL.flyTo(out.returnTo.center[0], out.returnTo.center[1], out.returnTo.zoom, 52); } catch (e) {}
      }
      redraw();
      return;
    }
    var parts = String(t.getAttribute('data-scene3d-enter') || '').split(':');
    var kind = parts[0], id = parts.slice(1).join(':');
    var view = null;
    try {
      var m = (typeof CITYREAL !== 'undefined' && CITYREAL._map) ? CITYREAL._map() : null;
      var c = m && m.getCenter ? m.getCenter() : null;
      view = { center: c ? [c.lng, c.lat] : null,
        zoom: m && m.getZoom ? m.getZoom() : null,
        selected: { kind: kind, id: id } };
    } catch (e) {}
    var r = scene3d346Enter(kind, id, view);
    if (!r.ok) { if (typeof toast === 'function') toast(r.msg || '这栋眼下进不去'); redraw(); return; }
    var opened = false;
    try {
      if (kind === 'store' && typeof openDecor3D === 'function') {
        var list = (typeof GAME !== 'undefined' && GAME.state && GAME.state.stores && GAME.state.stores.list) || [];
        var store = null;
        for (var i = 0; i < list.length; i++) if (String(list[i].id) === String(id)) store = list[i];
        if (store && openDecor3D(store)) {
          opened = true;
          var btn = document.querySelector('#decor3dRoot [data-act="viewOut"]');
          if (btn) btn.click();
        }
      } else if (kind === 'hq' && typeof openHqDecor3D === 'function') {
        opened = openHqDecor3D() !== false;
      } else if (kind === 'home' && typeof openHomeDecor3D === 'function') {
        opened = openHomeDecor3D(id) !== false;
      }
    } catch (e) { opened = false; }
    if (!opened) {
      /* 门没打开就退回地图，不把人卡在「已进门」的状态里 */
      scene3d346Exit();
      if (typeof toast === 'function') {
        toast('这栋眼下打不开，先回地图上看看，稍后再进。');
      }
    }
    redraw();
  });
  return true;
}
