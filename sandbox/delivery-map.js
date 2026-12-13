/* ================= 地图配送网络 · delivery-map.js =================
 * 第 ③ 步（地图部分）：骑手标记、配送路线、配送区域、交通可视化、城市切换。
 * 只读 GAME.state.delivery（第 ② 步 delivery.js 已落地的契约），不自己存业务副本；
 * delivery.js 未加载时读不到数据就画空图层，不报错、不卡住。
 * 契约（以 sandbox/delivery.js 落地文件为准）：
 *   订单状态 placed/accepted/cooking/ready/dispatched/picked/delivering/
 *   signed/cancelled/lost；超时不是状态，是 o._timeoutFlag 或 anomaly.type==='timeout'，
 *   anomaly 是对象 {type, at, handled} 或 null；cost 是对象。
 *   骑手状态只有 idle/toStore/toCustomer（去店/去顾客）；骑手位置 lng/lat
 *   由 delivery.js 种子定在门店附近，deliveryTick 只推进订单计时、不推位置——
 *   地图上的移动是本模块按订单进度沿道路路线插值画出来的（见 dmRiderDisplayPos），
 *   不另存位置状态，不改 delivery.js 的计时。
 *   配送区 zones[] 只有 {storeId, radiusKm, districts}，圆心就是门店坐标，没有 center/city 字段。
 *   速度口径与 delivery.js 一致：市内基准 25 公里/小时（DELIV_BASE_SPEED_KMH）。
 * 派生指标（本城订单数、在途骑手、准时率）现算，不缓存。
 * 路线距离：优先用本文件底部烘焙的 OSRM 距离/时间表（DM_OSRM_TABLE）；
 * 表里没有的起终点走回退值：直线距离 × 路网系数 1.3（回退值，见 dmRoadKm）。
 * 运行时不依赖 OSRM 服务、不跑 SUMO、不建 Valhalla。
 * 拼接注意：本文件顶部常量（DM_CITIES / DM_OSRM_TABLE / DM_ROAD_FACTOR 等）
 * 必须连同函数一起拼进 twin.html，只拼函数会报 ReferenceError。
 * 界面文案只写游戏世界里的事（发生了什么、谁在送、送到哪），不写系统怎么算的。
 */

/* ---------- 常量（拼进 twin.html 时必须一起带上） ---------- */
/* 回退路网系数：直线距离换算成道路距离的乘数。回退值（OSRM 表里没有的起终点用它）。 */
var DM_ROAD_FACTOR = 1.3;
/* 市内骑手平均速度（公里/小时）：与 delivery.js 的 DELIV_BASE_SPEED_KMH 同数 25，
 * 回退值算预计送达用，OSRM 烘焙值自带时间的不用它。 */
var DM_AVG_SPEED_KMH = 25;
/* 没有配送范围记录的门店，默认配送半径（公里）。 */
var DM_DEFAULT_ZONE_KM = 3;

/* 城市表（表驱动：接新城市只加一行，不改代码）。
 * name 短名（游戏内城市名），full 地图用的全名，province 地图 open 入参，
 * key PMTiles 文件名，center 地图中心 [lng, lat]，zoom 初始缩放。
 * 6 城为扩张计划的 6 城；其余 29 城瓦片已在仓库，按同样格式加行即可。 */
var DM_CITIES = [
  { name: '广州', full: '广州市', province: '广东省', key: 'guangzhou', center: [113.3300, 23.1330], zoom: 13.6 },
  { name: '深圳', full: '深圳市', province: '广东省', key: 'shenzhen', center: [114.0570, 22.5430], zoom: 13.4 },
  { name: '上海', full: '上海市', province: '上海市', key: 'shanghai', center: [121.4720, 31.2300], zoom: 13.2 },
  { name: '北京', full: '北京市', province: '北京市', key: 'beijing', center: [116.4070, 39.9040], zoom: 13.4 },
  { name: '杭州', full: '杭州市', province: '浙江省', key: 'hangzhou', center: [120.1550, 30.2740], zoom: 13.4 },
  { name: '成都', full: '成都市', province: '四川省', key: 'chengdu', center: [104.0660, 30.6600], zoom: 13.4 }
];

/* 广州 OSRM 节点：2 家明细店 + 5 个区中心（区中心坐标与 citystats.js 的 CITY_DISTRICTS 一致）。
 * S1 广州1店 [113.319, 23.125]，S2 广州2店 [113.27, 22.989]；
 * D1 天河区，D2 越秀区，D3 海珠区，D4 白云区，D5 番禺区。 */
var DM_GZ_NODES = {
  S1: [113.319, 23.125], S2: [113.270, 22.989],
  D1: [113.325, 23.135], D2: [113.267, 23.128], D3: [113.317, 23.095],
  D4: [113.273, 23.285], D5: [113.360, 22.950]
};
/* OSRM 烘焙表：键 'A>B'，值 [道路公里， 分钟]，由 OSRM 离线算出（见文件底部来源说明）。
 * 空表 = OSRM 未烘焙成功，全部走回退值，不报错。 */
var DM_OSRM_TABLE = {
  'S1>S2': [22.6, 20],
  'S1>D1': [2.6, 4],
  'S1>D2': [6.5, 8],
  'S1>D3': [5.2, 6],
  'S1>D4': [25.5, 26],
  'S1>D5': [23.4, 20],
  'S2>D1': [22.8, 20],
  'S2>D2': [20.2, 17],
  'S2>D3': [17.3, 17],
  'S2>D4': [42.6, 36],
  'S2>D5': [11.5, 11],
  'D1>D2': [8.2, 8],
  'D1>D3': [6.6, 7],
  'D1>D4': [28.3, 25],
  'D1>D5': [23.2, 19],
  'D2>D3': [9, 10],
  'D2>D4': [23.9, 22],
  'D2>D5': [29.3, 24],
  'D3>D4': [29.1, 29],
  'D3>D5': [20.2, 17],
  'D4>D5': [49.4, 43]
};

/* 骑手状态颜色（地图标记用）：空闲绿、去店取餐橙、送往顾客蓝。
 * delivery.js 的骑手状态只有 idle/toStore/toCustomer；超时是订单的属性，不是骑手状态。 */
var DM_RIDER_COLORS = { idle: '#57A773', toStore: '#E8890C', toCustomer: '#2E6DA4' };
/* 骑手状态的地图上文字（只写游戏世界里的事）。 */
var DM_RIDER_LABELS = { idle: '空闲', toStore: '去店取餐', toCustomer: '配送中' };
/* 进行中的订单状态（与 delivery.js 的 DELIV_ACTIVE_STATES 同表）。 */
var DM_ACTIVE_ORDER_STATES = ['placed', 'accepted', 'cooking', 'ready', 'dispatched', 'picked', 'delivering'];
/* 订单是否超时：超时不是状态，是 _timeoutFlag 或 anomaly.type==='timeout'。 */
function dmOrderLate(o) {
  if (!o) return false;
  if (o._timeoutFlag) return true;
  return !!(o.anomaly && o.anomaly.type === 'timeout');
}

/* ---------- 纯函数：距离 / 时间 / 区域（无浏览器依赖，可单元测试） ---------- */
function dmHavKm(a, b) {
  var R = 6371, dLa = (b[1] - a[1]) * Math.PI / 180, dLo = (b[0] - a[0]) * Math.PI / 180;
  var s = Math.sin(dLa / 2) * Math.sin(dLa / 2) +
    Math.cos(a[1] * Math.PI / 180) * Math.cos(b[1] * Math.PI / 180) *
    Math.sin(dLo / 2) * Math.sin(dLo / 2);
  return 2 * R * Math.asin(Math.sqrt(s));
}
/* 节点键：离给定坐标最近的广州 OSRM 节点（200 米内才算命中，否则不命中）。 */
function dmNearestNode(coord) {
  var best = null, bd = 1e9;
  for (var k in DM_GZ_NODES) {
    var d = dmHavKm(coord, DM_GZ_NODES[k]);
    if (d < bd) { bd = d; best = k; }
  }
  return bd <= 0.2 ? best : null;
}
/* 道路距离与时间：OSRM 烘焙值优先（src 'osrm'），没有则直线 × 1.3 回退（src 'fallback'）。
 * 回退分钟按市内平均 28 公里/小时换算。恒返回正数。 */
function dmRoadKm(a, b) {
  var na = dmNearestNode(a), nb = dmNearestNode(b);
  if (na && nb && na !== nb) {
    var row = DM_OSRM_TABLE[na + '>' + nb] || DM_OSRM_TABLE[nb + '>' + na];
    if (row) return { km: row[0], min: row[1], src: 'osrm' };
  }
  if (na && nb && na === nb) return { km: 0.2, min: 1, src: 'osrm' };
  var straight = dmHavKm(a, b);
  var km = Math.max(0.1, straight * DM_ROAD_FACTOR);
  return { km: Math.round(km * 10) / 10, min: Math.max(1, Math.round(km / DM_AVG_SPEED_KMH * 60)), src: 'fallback' };
}
/* 预计送达（分钟）：道路时间 ×（1 + 拥堵系数），拥堵 0–1。 */
function dmEtaMin(a, b, congestion) {
  var r = dmRoadKm(a, b);
  return { min: Math.max(1, Math.round(r.min * (1 + (congestion || 0)))), km: r.km, src: r.src };
}
/* 点是否在配送区内：zone {center:[lng,lat], radiusKm}，边界上算在内。 */
function dmPointInZone(lngLat, zone) {
  if (!zone || !zone.center || !(zone.radiusKm > 0)) return false;
  return dmHavKm(lngLat, zone.center) <= zone.radiusKm;
}
/* 订单相对其门店配送区的判定：返回 {inside, distKm, zone}；没区记录时 zone 为 null。 */
function dmZoneOfOrder(order, zones, storeCoord) {
  var z = null;
  if (zones) for (var i = 0; i < zones.length; i++) {
    if (order.storeId != null && zones[i].storeId === order.storeId) { z = zones[i]; break; }
  }
  if (!z && storeCoord) z = { storeId: order.storeId, radiusKm: DM_DEFAULT_ZONE_KM };
  if (!z || !order.address || !storeCoord) return { inside: true, distKm: 0, zone: z };
  /* zones[] 没有 center 字段：圆心就是门店坐标 */
  var d = dmHavKm([order.address.lng, order.address.lat], storeCoord);
  return { inside: d <= z.radiusKm, distKm: Math.round(d * 10) / 10, zone: z };
}
/* 骑手标记样式：状态定颜色，超时标红；第三方骑手标记小一圈、金边以区分。 */
function dmRiderStyle(rider) {
  var st = (rider && rider.status) || 'idle'; /* idle/toStore/toCustomer；超时是订单的属性 */
  var third = rider && rider.provider && rider.provider !== 'self';
  return {
    color: DM_RIDER_COLORS[st] || DM_RIDER_COLORS.idle,
    radius: third ? 5 : 7,
    stroke: third ? '#F3C26B' : '#FFFFFF',
    label: DM_RIDER_LABELS[st] || '空闲',
    provider: third ? (rider.provider || '') : '自营'
  };
}
/* 拥堵系数 0–1：早高峰 7–9.5 点、晚高峰 16.5–19.5 点最高；雨雪雾再加；节假日加一点。 */
function dmCongestion(hour, wxKey, holiday) {
  var f = 0.15;
  if (hour >= 7 && hour < 9.5) f = 0.75;
  else if (hour >= 16.5 && hour < 19.5) f = 0.8;
  else if (hour >= 11 && hour < 13.5) f = 0.45;
  else if (hour >= 21 || hour < 5) f = 0.05;
  if (wxKey === 'rain') f += 0.15;
  else if (wxKey === 'storm') f += 0.3;
  else if (wxKey === 'snow') f += 0.25;
  else if (wxKey === 'fog') f += 0.1;
  if (holiday) f += 0.1;
  return Math.max(0, Math.min(1, Math.round(f * 100) / 100));
}
function dmCongestionColor(f) {
  return f < 0.35 ? '#57A773' : f < 0.65 ? '#E8890C' : '#D64533';
}
/* v2.42 拥堵指数：优先读 DynCity.congestionIndex（时段+门店客流+天气同口径），
 * 它不在场时回退上面的 dmCongestion。flow 为门店客流倍率，读不到按 1。 */
function dmDynCongestion(hour, wxKey, holiday, flow) {
  try {
    if (typeof DynCity !== 'undefined' && DynCity && typeof DynCity.congestionIndex === 'function') {
      return DynCity.congestionIndex({ hour: hour, flow: flow == null ? 1 : flow, weather: wxKey, holiday: !!holiday });
    }
  } catch (e) {}
  return dmCongestion(hour, wxKey, holiday);
}
/* v2.42 预计送达：道路时间 × DynCity.deliveryTimeFactor（拥堵拖慢、天气应对提速），
 * DynCity 不在场时走 dmEtaMin 的拥堵口径。 */
function dmDynEtaMin(a, b, hour, wxKey, holiday, flow) {
  var r = dmRoadKm(a, b);
  var cong = dmDynCongestion(hour, wxKey, holiday, flow);
  var factor = null;
  try {
    if (typeof DynCity !== 'undefined' && DynCity && typeof DynCity.deliveryTimeFactor === 'function') {
      var prep = (typeof DynCity.wxPrepFactors === 'function') ? DynCity.wxPrepFactors().riderSpeedMul : 1;
      factor = DynCity.deliveryTimeFactor({ congestion: cong, prepSpeed: prep });
    }
  } catch (e) {}
  if (factor == null) factor = 1 + cong;
  return { min: Math.max(1, Math.round(r.min * factor)), km: r.km, src: r.src, congestion: cong, factor: factor };
}
/* 圆圈多边形（配送区用）：中心 [lng,lat]，半径公里。 */
function dmCirclePoly(c, rKm, n) {
  var pts = [], steps = n || 48;
  var dLat = rKm / 111.32, dLng = rKm / (111.32 * Math.cos(c[1] * Math.PI / 180));
  for (var i = 0; i <= steps; i++) {
    var a = i / steps * Math.PI * 2;
    pts.push([c[0] + Math.cos(a) * dLng, c[1] + Math.sin(a) * dLat]);
  }
  return pts;
}
/* 城市表查询：短名/全名都能查；查不到返回 null（不猜）。 */
function dmCityInfo(name) {
  if (!name) return null;
  for (var i = 0; i < DM_CITIES.length; i++) {
    if (DM_CITIES[i].name === name || DM_CITIES[i].full === name) return DM_CITIES[i];
  }
  return null;
}
function dmCityList() { return DM_CITIES.map(function (c) { return c.name; }); }

/* ---------- 读 GAME.state.delivery（第 ② 步契约；未落地时返回空，不抛错） ---------- */
function dmDeliveryState() {
  var empty = { orders: [], riders: [], zones: [], providers: [], stats: null };
  try {
    if (typeof GAME === 'undefined' || !GAME || !GAME.state) return empty;
    /* 只直读 GAME.state.delivery（delivery.js 的 GAME.sel.delivery* 只是同一份
     * state 的薄代理；这里不走 sel，避免拼接加的 sel 代理反调回来造成递归）。 */
    var d = GAME.state.delivery;
    if (!d) return empty;
    return {
      orders: d.orders || [], riders: d.riders || [], zones: d.zones || [],
      providers: d.providers || [], stats: d.stats || null
    };
  } catch (e) { return empty; }
}
/* 本城配送概况（只报已有数据：明细店数取门店表，订单/骑手按 city 过滤；没数据的城市报 0，不编）。 */
function dmCitySummary(cityShort) {
  var st = dmDeliveryState();
  var stores = [];
  try {
    if (typeof GAME !== 'undefined' && GAME.sel && typeof GAME.sel.storeByCity === 'function') stores = GAME.sel.storeByCity(cityShort) || [];
    else if (typeof GAME !== 'undefined' && GAME.state && GAME.state.stores && GAME.state.stores.list) stores = GAME.state.stores.list.filter(function (s) { return s.city === cityShort; });
  } catch (e) { stores = []; }
  var orders = st.orders.filter(function (o) { return o.city === cityShort; });
  var riders = st.riders.filter(function (r) { return r.city === cityShort; });
  var active = orders.filter(function (o) { return DM_ACTIVE_ORDER_STATES.indexOf(o.state) >= 0; }).length;
  var done = orders.filter(function (o) { return o.state === 'signed'; });
  var onTime = done.length ? Math.round(done.filter(function (o) { return !dmOrderLate(o); }).length / done.length * 100) : 100;
  return { city: cityShort, detailStores: stores.length, orders: orders.length, activeOrders: active, riders: riders.length, onTimeRate: onTime };
}

/* ---------- 路线：沿真实道路走（有道路线段时），否则画直线 ---------- */
/* 把地图瓦片里的真实道路读成线段（与 cityreal 的 collectRoads 同一做法：只取 highway / major_road）。 */
function dmCollectRoads(map) {
  if (!map) return [];
  try {
    var feats = map.querySourceFeatures('basemap', { sourceLayer: 'roads', filter: ['in', ['get', 'kind'], ['literal', ['highway', 'major_road']]] });
    var seen = {}, segs = [];
    for (var i = 0; i < feats.length; i++) {
      var g = feats[i].geometry;
      if (!g) continue;
      var lines = g.type === 'LineString' ? [g.coordinates] : g.type === 'MultiLineString' ? g.coordinates : [];
      for (var j = 0; j < lines.length; j++) {
        var line = lines[j];
        if (line.length < 2) continue;
        var key = line[0].join(',') + '|' + line[line.length - 1].join(',') + '|' + line.length;
        if (seen[key]) continue; seen[key] = 1;
        var L = 0, cum = [0];
        for (var k = 1; k < line.length; k++) {
          var dx = (line[k][0] - line[k - 1][0]) * 95500, dy = (line[k][1] - line[k - 1][1]) * 111320;
          L += Math.hypot(dx, dy); cum.push(L);
        }
        if (L > 130) segs.push({ coords: line, cum: cum, L: L });
      }
    }
    return segs;
  } catch (e) { return []; }
}
/* 沿道路走的路线：从离起点最近的线段出发，沿路网向终点方向接线段（接不上就直连终点）。
 * 没线段时返回直线 [from, to]，不报错。 */
function dmRouteCoords(from, to, segments) {
  if (!segments || !segments.length) return [from, to];
  var key = function (c) { return c[0].toFixed(4) + ',' + c[1].toFixed(4); };
  var graph = {};
  segments.forEach(function (s, i) {
    var a = key(s.coords[0]), b = key(s.coords[s.coords.length - 1]);
    (graph[a] = graph[a] || []).push({ seg: i, end: 0 });
    (graph[b] = graph[b] || []).push({ seg: i, end: 1 });
  });
  var best = -1, bd = 1e18;
  segments.forEach(function (s, i) {
    var c = s.coords[Math.floor(s.coords.length / 2)];
    var d = (c[0] - from[0]) * (c[0] - from[0]) + (c[1] - from[1]) * (c[1] - from[1]);
    if (d < bd) { bd = d; best = i; }
  });
  if (best < 0) return [from, to];
  var first = segments[best];
  var coords = [from].concat(first.coords);
  var total = first.L, used = {};
  used[best] = 1;
  var head = coords[coords.length - 1], guard = 0;
  var target = dmHavKm(from, to) * 1000 * 1.2;
  while (total < target && guard++ < 12) {
    var opts = (graph[key(head)] || []).filter(function (o) { return !used[o.seg]; });
    if (!opts.length) break;
    /* 选离终点最近的那条接线段（贪心向终点走，不绕路）。 */
    opts.sort(function (p, q) {
      var pc = segments[p.seg].coords[p.end === 0 ? segments[p.seg].coords.length - 1 : 0];
      var qc = segments[q.seg].coords[q.end === 0 ? segments[q.seg].coords.length - 1 : 0];
      return dmHavKm(pc, to) - dmHavKm(qc, to);
    });
    var o = opts[0], s = segments[o.seg];
    used[o.seg] = 1;
    var pts = o.end === 0 ? s.coords : s.coords.slice().reverse();
    coords = coords.concat(pts.slice(1));
    total += s.L; head = coords[coords.length - 1];
    if (dmHavKm(head, to) < 0.3) break;
  }
  coords.push(to);
  return coords;
}

/* 沿折线按路程比例取点（骑手插值用）：frac 0=起点，1=终点。 */
function dmPointAlongCoords(coords, frac) {
  if (!coords || !coords.length) return [0, 0];
  if (coords.length < 2) return coords[0];
  frac = Math.max(0, Math.min(1, frac || 0));
  var total = 0, lens = [0];
  for (var i = 1; i < coords.length; i++) { total += dmHavKm(coords[i - 1], coords[i]); lens.push(total); }
  if (total <= 0) return coords[0];
  var target = total * frac, i = 1;
  while (i < lens.length - 1 && lens[i] < target) i++;
  var f = (target - lens[i - 1]) / Math.max(1e-9, lens[i] - lens[i - 1]);
  return [coords[i - 1][0] + (coords[i][0] - coords[i - 1][0]) * f, coords[i - 1][1] + (coords[i][1] - coords[i - 1][1]) * f];
}
/* 骑手地图显示位置：delivery.js 只推进订单计时、不推骑手坐标，
 * 这里按骑手手上那单的进度，沿门店→顾客的道路路线插值：
 *   接单/制作/待取餐 → 还在店里，画种子位置；已派单（去店取餐）→ 画在店里
 *   （骑手正从别处赶来，方向未知，不沿出店路线外推）；已取餐 → 刚出门（0.15）；
 *   配送中 → 按剩余 _t 占全程的比例从 0.15 走到 1。
 * 纯函数，不存状态；delivery.js 的计时一推，标记就在地图上跟着走。 */
function dmRiderDisplayPos(rider, orders, roadSegs, coordOf) {
  var fallback = [rider.lng, rider.lat];
  if (!orders || !coordOf) return fallback;
  var o = null, i, j;
  var ids = rider.orders || [];
  for (i = 0; i < ids.length; i++) {
    for (j = 0; j < orders.length; j++) {
      if (orders[j].id === ids[i] && DM_ACTIVE_ORDER_STATES.indexOf(orders[j].state) >= 0) { o = orders[j]; break; }
    }
    if (o) break;
  }
  if (!o) {
    for (j = 0; j < orders.length; j++) {
      if (orders[j].riderId === rider.id && DM_ACTIVE_ORDER_STATES.indexOf(orders[j].state) >= 0) { o = orders[j]; break; }
    }
  }
  if (!o || !o.address) return fallback;
  var from = coordOf(o.storeId);
  if (!from) return fallback;
  var to = [o.address.lng, o.address.lat];
  var route = dmRouteCoords(from, to, roadSegs);
  var frac = 0;
  if (o.state === 'dispatched') frac = 0; /* 去店取餐：在店里等，不沿出店路线外推 */
  else if (o.state === 'picked') frac = 0.15;
  else if (o.state === 'delivering') {
    var total = dmRoadKm(from, to).min;
    var remain = (typeof o._t === 'number') ? o._t : total;
    frac = 0.15 + 0.85 * (1 - Math.max(0, Math.min(1, remain / Math.max(1, total))));
  } else return fallback;
  return dmPointAlongCoords(route, frac);
}

/* ---------- 地图适配器：DeliveryMap（浏览器里用；单元测试只测纯函数） ---------- */
var DeliveryMap = (function () {
  var map = null, attached = false, roadSegs = [], segTriedAt = 0;
  /* 开局城市 = 总部所在城市广州；切城后由 switchCity 改写（DM_CITIES 六城都可切，不是写死） */
  var currentCity = '广州';
  var show = { riders: true, routes: true, zones: true, congestion: true };
  var bindTimer = null;
  var SRC = { routes: 'dm-routes', riders: 'dm-riders', zones: 'dm-zones', congestion: 'dm-congestion', franchise: 'dm-franchise', replay: 'dm-replay', replayPt: 'dm-replay-pt' };

  function getMap() {
    try {
      if (map) return map;
      if (typeof CITYREAL !== 'undefined' && CITYREAL && typeof CITYREAL._map === 'function') return CITYREAL._map();
    } catch (e) {}
    return null;
  }
  function storeCoordOf(store) {
    if (!store) return null;
    if (isFinite(store.lng) && isFinite(store.lat)) return [store.lng, store.lat];
    return null;
  }
  function storeCoordById(id) {
    try {
      var s = (typeof GAME !== 'undefined' && GAME.sel && typeof GAME.sel.storeById === 'function') ? GAME.sel.storeById(id) : null;
      if (s) return storeCoordOf(s);
      var list = (typeof GAME !== 'undefined' && GAME.state && GAME.state.stores) ? GAME.state.stores.list : [];
      for (var i = 0; i < (list || []).length; i++) if (list[i].id === id) return storeCoordOf(list[i]);
    } catch (e) {}
    return null;
  }
  function ensureSources(m) {
    var defs = [
      [SRC.routes, 'line', { 'line-color': ['get', 'color'], 'line-width': 3, 'line-opacity': ['get', 'opacity'], 'line-dasharray': [1.8, 1.2] }],
      [SRC.riders, 'circle', { 'circle-radius': ['get', 'radius'], 'circle-color': ['get', 'color'], 'circle-stroke-color': ['get', 'stroke'], 'circle-stroke-width': 1.8 }],
      [SRC.zones, 'fill', { 'fill-color': '#E8890C', 'fill-opacity': 0.14 }],
      [SRC.congestion, 'line', { 'line-color': ['get', 'color'], 'line-width': 5, 'line-opacity': 0.5 }],
      [SRC.franchise, 'circle', { 'circle-radius': 8, 'circle-color': ['get', 'color'], 'circle-stroke-color': ['get', 'stroke'], 'circle-stroke-width': 2.2 }],
      /* v2.42 轨迹回放：金色实线画走过的路，白点是回放走到的位置 */
      [SRC.replay, 'line', { 'line-color': '#F3C26B', 'line-width': 4, 'line-opacity': 0.95 }],
      [SRC.replayPt, 'circle', { 'circle-radius': 6, 'circle-color': '#FFFFFF', 'circle-stroke-color': '#C9A227', 'circle-stroke-width': 2.5 }]
    ];
    for (var i = 0; i < defs.length; i++) {
      var id = defs[i][0];
      try {
        if (!m.getSource(id)) m.addSource(id, { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
        if (!m.getLayer(id)) {
          if (defs[i][1] === 'line') m.addLayer({ id: id, type: 'line', source: id, layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: defs[i][2] }, 'labels-roads');
          else if (defs[i][1] === 'circle') m.addLayer({ id: id, type: 'circle', source: id, paint: defs[i][2] });
          else m.addLayer({ id: id, type: 'fill', source: id, paint: defs[i][2] });
        }
      } catch (e) { /* 图层已存在或底图未就绪：下次 refresh 再试 */ }
    }
    try {
      if (!m.getLayer('dm-zones-line')) m.addLayer({ id: 'dm-zones-line', type: 'line', source: SRC.zones, paint: { 'line-color': '#E8890C', 'line-width': 2, 'line-dasharray': [3, 2], 'line-opacity': 0.8 } });
      if (!m.getLayer('dm-riders-label')) m.addLayer({ id: 'dm-riders-label', type: 'symbol', source: SRC.riders, layout: { 'text-field': ['get', 'label'], 'text-size': 9, 'text-font': ['Noto Sans Bold'], 'text-offset': [0, -1.3], 'text-allow-overlap': true, 'text-ignore-placement': true }, paint: { 'text-color': '#FFF3D6', 'text-halo-color': 'rgba(20,26,34,0.9)', 'text-halo-width': 1.6 } });
    } catch (e) {}
  }
  function setData(m, id, features) {
    try { var s = m.getSource(id); if (s) s.setData({ type: 'FeatureCollection', features: features }); } catch (e) {}
  }
  function applyVisibility(m) {
    var vis = function (on) { return on ? 'visible' : 'none'; };
    try {
      m.setLayoutProperty(SRC.routes, 'visibility', vis(show.routes));
      m.setLayoutProperty(SRC.riders, 'visibility', vis(show.riders));
      m.setLayoutProperty('dm-riders-label', 'visibility', vis(show.riders));
      m.setLayoutProperty(SRC.zones, 'visibility', vis(show.zones));
      m.setLayoutProperty('dm-zones-line', 'visibility', vis(show.zones));
      m.setLayoutProperty(SRC.congestion, 'visibility', vis(show.congestion));
    } catch (e) {}
  }

  return {
    layers: show,
    city: function () { return currentCity; },
    /* 接上当前地图（cityreal 重建地图后要重新接，bindCityreal 会自动做）。 */
    attach: function (m) {
      m = m || getMap();
      if (!m) return false;
      map = m; attached = true;
      try {
        /* 底图样式就绪即可建图层（loaded 还含瓦片，常为 false；等它会拖到 refresh 才建） */
        var styleReady = (typeof m.isStyleLoaded === 'function') ? m.isStyleLoaded() : true;
        if (!styleReady) { m.once('load', function () { ensureSources(m); DeliveryMap.refresh(); }); return true; }
      } catch (e) {}
      ensureSources(m);
      applyVisibility(m);
      this.refresh();
      return true;
    },
    /* 地图重建看守：每 1.5 秒看 CITYREAL._map() 是否换了新地图，换了就重新接上。 */
    bindCityreal: function () {
      if (bindTimer) return;
      if (typeof setInterval === 'undefined') return; /* 单元测试沙箱无定时器：跳过看守 */
      var self = this;
      bindTimer = setInterval(function () {
        var m = getMap();
        if (m && m !== map) { map = null; attached = false; self.attach(m); }
      }, 1500);
    },
    /* 按 GAME.state.delivery 重画骑手、路线、区域、拥堵四层。 */
    refresh: function () {
      var m = getMap();
      if (!m) return false;
      if (m !== map || !attached) { if (!this.attach(m)) return false; }
      ensureSources(m);
      var st = dmDeliveryState();
      var now = Date.now();
      if (now - segTriedAt > 30000) { segTriedAt = now; roadSegs = dmCollectRoads(m); }
      var hour = 10, wxKey = 'sun', holiday = false;
      try {
        if (typeof CITYREAL !== 'undefined' && CITYREAL.state) { var cs = CITYREAL.state(); hour = cs.hour; holiday = !!cs.holiday; wxKey = { '晴': 'sun', '多云': 'cloud', '小雨': 'rain', '暴雨': 'storm', '雪': 'snow', '雾': 'fog' }[cs.wx] || 'sun'; }
        if (typeof GAME !== 'undefined' && GAME.sel) { hour = (GAME.sel.min() || 630) / 60; }
      } catch (e) {}
      /* v2.42 拥堵指数与地图车流同口径；在途单越多，门店周边越堵 */
      var activeN = st.orders.filter(function (o) { return DM_ACTIVE_ORDER_STATES.indexOf(o.state) >= 0; }).length;
      var cong = dmDynCongestion(hour, wxKey, holiday, Math.min(2, 0.8 + activeN / 40));
      /* 路线：进行中实线、已完成淡出、超时标红；超出配送区的订单路线标红并记一条。 */
      var routeFeats = [];
      for (var i = 0; i < st.orders.length; i++) {
        var o = st.orders[i];
        if (!o.address || !isFinite(o.address.lng) || !isFinite(o.address.lat)) continue;
        if (o.city && o.city !== currentCity) continue;
        var from = storeCoordById(o.storeId);
        if (!from) continue;
        var to = [o.address.lng, o.address.lat];
        var chk = dmZoneOfOrder(o, st.zones, from);
        var late = dmOrderLate(o);
        var done = o.state === 'signed';
        var routeCoords = dmRouteCoords(from, to, roadSegs);
        routeFeats.push({
          type: 'Feature',
          geometry: { type: 'LineString', coordinates: routeCoords },
          properties: { color: (late || !chk.inside) ? '#D64533' : '#E8890C', opacity: done ? 0.2 : 0.7, late: late, out: !chk.inside }
        });
        /* v2.42 轨迹回放留痕：送完的单把实际画过的路线存下来（上限在 DynCity 内） */
        if (done) {
          try {
            if (typeof DynCity !== 'undefined' && DynCity && typeof DynCity.trajRecord === 'function') {
              DynCity.trajRecord(o, routeCoords, { city: currentCity });
            }
          } catch (e) {}
        }
      }
      setData(m, SRC.routes, routeFeats);
      /* 骑手：地图上的移动标记，位置由 delivery.js 的 deliveryTick 推进，这里只画当前位置。 */
      var riderFeats = [];
      for (var j = 0; j < st.riders.length; j++) {
        var r = st.riders[j];
        if (!isFinite(r.lng) || !isFinite(r.lat)) continue;
        if (r.city && r.city !== currentCity) continue;
        var sty = dmRiderStyle(r);
        riderFeats.push({
          type: 'Feature',
          geometry: { type: 'Point', coordinates: dmRiderDisplayPos(r, st.orders, roadSegs, storeCoordById) },
          properties: { color: sty.color, radius: sty.radius, stroke: sty.stroke, label: sty.label + (r.load ? ' · ' + r.load + '单' : '') }
        });
      }
      setData(m, SRC.riders, riderFeats);
      /* 配送区：每家门店一个圈（zones[].radiusKm），没记录的门店画默认 3 公里圈。 */
      var zoneFeats = [];
      var zoneByStore = {};
      for (var k = 0; k < st.zones.length; k++) {
        var z = st.zones[k];
        if (!(z.radiusKm > 0)) continue;
        var zc = storeCoordById(z.storeId);
        if (!zc) continue;
        zoneByStore[z.storeId] = 1;
        zoneFeats.push({ type: 'Feature', geometry: { type: 'Polygon', coordinates: [dmCirclePoly(zc, z.radiusKm)] }, properties: {} });
      }
      try {
        var list = (typeof GAME !== 'undefined' && GAME.sel && typeof GAME.sel.storeByCity === 'function') ? GAME.sel.storeByCity(currentCity) : [];
        for (var n = 0; n < list.length; n++) {
          if (zoneByStore[list[n].id]) continue;
          var c = storeCoordOf(list[n]);
          if (c) zoneFeats.push({ type: 'Feature', geometry: { type: 'Polygon', coordinates: [dmCirclePoly(c, DM_DEFAULT_ZONE_KM)] }, properties: {} });
        }
      } catch (e) {}
      setData(m, SRC.zones, zoneFeats);
      /* 拥堵：市中心附近主干道按当前拥堵系数标色（绿/橙/红）。 */
      var congFeats = [];
      var col = dmCongestionColor(cong);
      for (var q = 0; q < roadSegs.length; q++) {
        congFeats.push({ type: 'Feature', geometry: { type: 'LineString', coordinates: roadSegs[q].coords }, properties: { color: col } });
      }
      setData(m, SRC.congestion, congFeats.slice(0, 110));
      /* 加盟店第三标记（FRANCHISE §14）：金边蓝心圆点（停业整顿中置灰）；
       * 坐标优先同城同商圈直营店锚点，无锚点时落城市中心（geobase 校准表）。 */
      try {
        var frFeats = [];
        if (typeof GAME !== 'undefined' && GAME && GAME.sel && typeof GAME.sel.franchiseMapMarkers === 'function') {
          var frList = (typeof GAME.sel.storeByCity === 'function') ? (GAME.sel.storeByCity(currentCity) || []) : [];
          GAME.sel.franchiseMapMarkers().forEach(function (mk) {
            if (mk.city !== currentCity) return;
            var coord = null;
            for (var fi = 0; fi < frList.length; fi++) { if (frList[fi].zone === mk.zone) { coord = storeCoordOf(frList[fi]); if (coord) break; } }
            if (!coord && typeof cityCenterLatLng === 'function') { var cc = cityCenterLatLng(mk.city); if (cc) coord = [cc[1], cc[0]]; }
            if (!coord) return;
            frFeats.push({ type: 'Feature', geometry: { type: 'Point', coordinates: coord }, properties: { color: mk.state !== '营业中' ? '#666666' : (mk.fill || '#2E6FB7'), stroke: mk.stroke || '#C9A227', name: mk.name, partnerName: mk.partnerName || '', openDay: mk.openDay || 0, lastScore: (mk.lastScore == null ? '' : mk.lastScore), state: mk.state || '' } });
          });
        }
        setData(m, SRC.franchise, frFeats);
      } catch (e) {}
      applyVisibility(m);
      return true;
    },
    /* 图层开关：riders / routes / zones / congestion 任一可开可关。 */
    setLayer: function (key, on) {
      if (!(key in show)) return false;
      show[key] = !!on;
      var m = getMap();
      if (m) applyVisibility(m);
      return true;
    },
    /* 配送总开关：同时关掉 cityreal 自带的配送装饰骑手（点它那颗被隐藏的图层按钮）
     * 与本模块的四层；cityreal 按钮不在时只关本模块的。 */
    toggleDelivery: function (on) {
      var target = (typeof on === 'boolean') ? on : !(show.riders && show.routes);
      try {
        var chip = (typeof document !== 'undefined') ? document.querySelector('.crchip[data-l="delivery"]') : null;
        if (chip) {
          var isOn = chip.classList.contains('on');
          if (isOn !== target) chip.click();
        }
      } catch (e) {}
      show.riders = target; show.routes = target; show.zones = target; show.congestion = target;
      var m = getMap();
      if (m) applyVisibility(m);
      return target;
    },
    /* 切城：换 PMTiles 源（cityreal 重建地图）、flyTo 该城、该城门店与配送数据跟着换。
     * 无明细店的城市只显示该城门店数与配送概况，不编明细店。 */
    switchCity: function (name) {
      var info = dmCityInfo(name);
      if (!info) return false;
      currentCity = info.name;
      try {
        var btn = (typeof document !== 'undefined') ? document.getElementById('dmCityBtn') : null;
        if (btn) btn.textContent = info.name + ' ▾';
      } catch (e) {}
      /* 切城缺口补：外壳的「天河商圈」卡片是广州专属，切到别的城市后隐藏，
       * 切回广州再恢复；城市总览面板标题本就是「广州市」，保留不动。 */
      try {
        var tc = (typeof document !== 'undefined') ? document.getElementById('tradeCard') : null;
        if (tc) tc.style.display = (info.name === '广州') ? '' : 'none';
      } catch (e) {}
      /* v2.4 切城联动：顶栏「本市 N 家」与顶部区县 tabs 跟着换（MAPTABS 未拼入时
       * typeof 守卫跳过；放 CITYREAL 检查之前，没地图也能刷新顶栏与 tabs）。 */
      try { if (typeof updateTopCounters === 'function') updateTopCounters(); } catch (e) {}
      try { if (typeof MAPTABS !== 'undefined' && MAPTABS && typeof MAPTABS.onCity === 'function') MAPTABS.onCity(info.name); } catch (e) {}
      try {
        if (typeof CITYREAL === 'undefined' || !CITYREAL.open) return false;
        var stores = [];
        try {
          if (typeof GAME !== 'undefined' && GAME.sel && typeof GAME.sel.storeByCity === 'function') stores = GAME.sel.storeByCity(info.name) || [];
          else if (typeof GAME !== 'undefined' && GAME.state && GAME.state.stores) stores = GAME.state.stores.list.filter(function (s) { return s.city === info.name; });
        } catch (e) { stores = []; }
        CITYREAL.open({ province: info.province, city: info.full, status: 'in', stores: stores.map(function (s) { return s.name; }), rev: 0, score: 0 });
        map = null; attached = false;
        this.bindCityreal();
        return true;
      } catch (e) { return false; }
    },
    /* 外壳开关入口：在 twin 顶栏放一颗城市按钮 + 配送总开关（拼接时由 splice 挂进 header）。
     * 不恢复 cityreal 自带的那条被隐藏的工具条。 */
    mountControls: function (host) {
      try {
        if (typeof document === 'undefined' || !host) return null;
        var box = document.createElement('div');
        box.id = 'dmCtl';
        box.innerHTML = '<button class="tbtn" id="dmCityBtn" title="切换城市">' + currentCity + ' ▾</button>' + /* 初始文案跟随当前城市状态（开局为广州），切城后 switchCity 改写，不写死 */
          '<button class="tbtn" id="dmLayerBtn" title="配送图层开/关">配送</button>' +
          '<div id="dmCityMenu" style="display:none"></div>';
        host.appendChild(box);
        var self = this;
        var cityBtn = box.querySelector('#dmCityBtn');
        var menu = box.querySelector('#dmCityMenu');
        menu.innerHTML = dmCityList().map(function (c) {
          var s = dmCitySummary(c);
          return '<button data-city="' + c + '">' + c + ' · ' + s.detailStores + ' 家店 · 在途 ' + s.activeOrders + ' 单</button>';
        }).join('');
        cityBtn.addEventListener('click', function () {
          menu.style.display = menu.style.display === 'none' ? 'block' : 'none';
          menu.innerHTML = dmCityList().map(function (c) {
            var s = dmCitySummary(c);
            return '<button data-city="' + c + '">' + c + ' · ' + s.detailStores + ' 家店 · 在途 ' + s.activeOrders + ' 单</button>';
          }).join('');
        });
        menu.addEventListener('click', function (ev) {
          var b = ev.target.closest ? ev.target.closest('[data-city]') : null;
          if (!b) return;
          var c = b.getAttribute('data-city');
          if (self.switchCity(c)) { cityBtn.textContent = c + ' ▾'; menu.style.display = 'none'; }
        });
        box.querySelector('#dmLayerBtn').addEventListener('click', function () {
          var on = self.toggleDelivery();
          this.classList.toggle('off', !on);
        });
        return box;
      } catch (e) { return null; }
    },
    /* v2.42 轨迹回放：在地图上画某单走过的路，frac 决定白点走到哪；
     * 没有记录时返回 null 并清掉回放线（不编路线）。 */
    replayTraj: function (id, frac) {
      var m = getMap();
      var rep = null;
      try {
        if (typeof DynCity !== 'undefined' && DynCity && typeof DynCity.trajReplay === 'function') {
          rep = DynCity.trajReplay(id, frac == null ? 1 : frac);
        }
      } catch (e) {}
      if (m) {
        ensureSources(m);
        setData(m, SRC.replay, rep ? [{ type: 'Feature', geometry: { type: 'LineString', coordinates: rep.pts }, properties: {} }] : []);
        setData(m, SRC.replayPt, rep ? [{ type: 'Feature', geometry: { type: 'Point', coordinates: rep.point }, properties: {} }] : []);
      }
      return rep;
    },
    trajList: function () {
      try {
        if (typeof DynCity !== 'undefined' && DynCity && typeof DynCity.trajList === 'function') return DynCity.trajList();
      } catch (e) {}
      return [];
    },
    summary: dmCitySummary
  };
})();

/* ---------- OSRM 烘焙表来源（离线算，运行时不依赖 OSRM 服务） ----------
 * 做法：Geofabrik 广东省包 guangdong-latest.osm.pbf → osrm-extract（car.lua）
 * → osrm-contract（CH）→ osrm-routed（本机 5000 端口）→ 对 7 个广州节点
 * 两两查 route（21 对），取 distance（米→公里）与 duration（秒→分钟）填表。
 * 表里没有的起终点（例如新开店、别的城市）走回退值：直线 × 1.3。
 * 若 OSRM extract 不可用/跑不通，表留空，全部走回退链，不报错、不卡住。
 * 烘焙实录（2026-12-03）：Geofabrik 广东省包 guangdong-latest.osm.pbf（176MB，
 *   当日最新）→ osrm-extract car.lua（rc=0，4,131,087 条边）→ osrm-contract CH
 *   （rc=0，收缩 1944 秒）→ osrm-routed 本机 5000 端口查 7 节点两两 21 对，全部命中，
 *   无 MISS。校验：21 对道路距离均 ≥直线、≤直线×2.5，均速 ≤90 公里/小时；
 *   三角不等式有 2 对（双向算 4 条）超 0.2–0.5 公里，属单行道正常绕行 + 0.1 公里
 *   四舍五入，不是数据错（D1>D4 28.3 vs 经 S1 28.1；D4>D5 49.4 vs 经 S1 48.9）。
 *   烘焙脚本 tools/osrm-gz/bake-table.mjs，校验脚本 validate-table.mjs。
 *   抽查：S1 广州1店→D1 天河区中心 2.6 公里 / 4 分钟（OSRM 原值 2598 米 / 244.7 秒）。
 */
