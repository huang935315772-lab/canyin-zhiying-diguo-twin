/* ================= 地理校准表 · geobase.js =================
 * 全表口径：WGS-84（与 OSM / Protomaps 瓦片一致）。
 * 本表是全仓城市中心、详细店坐标、商圈中心的唯一事实源：
 * cityreal.js 的 CITY_GEO/CITIES 与 expand.js 的 CITY_CENTER 今后都应共读本表，
 * 不再各存一份同城中心值（见 AMAP-DESIGN.md §9 第 4 条与附录 A.1）。
 *
 * 收敛裁定（组长已定，不改口径）：
 *  - 广州 [113.330, 23.133]：取 cityreal 的天河中心，弃 expand 旧值 [113.264, 23.129]（越秀，差约 6.7 km）。
 *  - 深圳 [114.057, 22.543]：取福田中心（expand 现值），弃 CITY_GEO 旧值 [113.995, 22.540]（差约 6.4 km）。
 *  - 成都 [104.066, 30.660]：取天府广场（CITY_GEO 现值），弃 expand 旧值 [30.572, 104.066]（差约 9.8 km）。
 *  - 上海 [121.472, 31.230]：取 cityreal 值，弃 expand 旧经度 121.474（差约 200 米）。
 *  - 北京 [116.407, 39.904]、杭州 [120.155, 30.274]：两处原本一致，不变。
 *  - 其余城市照抄 cityreal CITY_GEO 现值。
 * 注：实测 cityreal CITY_GEO 共 33 城，加广州市、上海市共 35 城（任务书所记
 * 「CITY_GEO 35 城 + 2 = 37 城」与文件实况不符，本表按实有 35 城收录，不虚构城市）。
 *
 * 坐标顺序：本表统一 [lng, lat]（与 CITY_GEO / MapLibre 一致）；
 * expand.js 需要 [lat, lng] 时走 cityCenterLatLng() 转换，不要手抄互换。
 * 本文件不碰 DOM，可在 node:vm 测试沙箱直接加载（照 citystats.js 惯例）。
 */

/* ---- 城市中心 [lng, lat]，键为带「市」的全名（香港、澳门无「市」后缀，与 CITY_GEO 一致） ---- */
var GEOBASE_CITY_CENTER = {
  '北京市': [116.407, 39.904], '天津市': [117.201, 39.126], '重庆市': [106.551, 29.563],
  '石家庄市': [114.515, 38.042], '太原市': [112.549, 37.871], '沈阳市': [123.432, 41.805],
  '长春市': [125.324, 43.887], '哈尔滨市': [126.642, 45.757], '南京市': [118.797, 32.060],
  '杭州市': [120.155, 30.274], '合肥市': [117.283, 31.861], '福州市': [119.297, 26.078],
  '南昌市': [115.858, 28.683], '济南市': [117.021, 36.670], '郑州市': [113.665, 34.758],
  '武汉市': [114.305, 30.593], '长沙市': [112.939, 28.228], '海口市': [110.324, 20.032],
  '成都市': [104.066, 30.660], '贵阳市': [106.630, 26.647], '昆明市': [102.712, 25.041],
  '西安市': [108.940, 34.261], '兰州市': [103.834, 36.061], '西宁市': [101.778, 36.617],
  '台北市': [121.565, 25.033], '呼和浩特市': [111.749, 40.842], '南宁市': [108.366, 22.817],
  '拉萨市': [91.111, 29.662], '银川市': [106.231, 38.487], '乌鲁木齐市': [87.617, 43.826],
  '香港': [114.173, 22.320], '澳门': [113.550, 22.198],
  '深圳市': [114.057, 22.543], /* 裁定值（福田），非 CITY_GEO 旧值 [113.995, 22.540] */
  '广州市': [113.330, 23.133], /* 裁定值（天河），取自 cityreal CITIES */
  '上海市': [121.472, 31.230], /* 裁定值，取自 cityreal CITIES */
};

/* ---- 8 家详细店坐标 [lng, lat]：取 data.js MOCK.stores 的 lng/lat 两字段转置 ---- */
var GEOBASE_STORE_COORDS = {
  '行无疆·上海1店': [121.4263, 31.204],
  '行无疆·北京1店': [116.352, 39.991],
  '行无疆·广州1店': [113.319, 23.125],
  '行无疆·深圳1店': [113.937, 22.518],
  '行无疆·杭州1店': [120.213, 30.252],
  '行无疆·上海2店': [121.4745, 31.2009],
  '行无疆·北京2店': [116.378, 39.863],
  '行无疆·广州2店': [113.270, 22.989],
};

/* ---- 商圈中心 [lng, lat]：照抄 competition/rivals.js 的 RIVAL_ZONE_CENTER ---- */
var GEOBASE_ZONE_CENTER = {
  '珠江新城': [113.325, 23.117], '客村': [113.317, 23.095],
  '江南西': [113.265, 23.095], '体育西': [113.325, 23.135],
};

/* ---- 助手：城市名归一（带「市」/不带「市」都认；香港、澳门同理） ---- */
function _geobaseCityKey(name) {
  if (name == null) return null;
  var n = String(name);
  if (Object.prototype.hasOwnProperty.call(GEOBASE_CITY_CENTER, n)) return n;
  if (Object.prototype.hasOwnProperty.call(GEOBASE_CITY_CENTER, n + '市')) return n + '市';
  if (/市$/.test(n)) {
    var bare = n.slice(0, -1);
    if (Object.prototype.hasOwnProperty.call(GEOBASE_CITY_CENTER, bare)) return bare;
  }
  return null;
}
/* cityCenter(name) → [lng, lat] 副本；未知城市返回 null */
function cityCenter(name) {
  var k = _geobaseCityKey(name);
  if (!k) return null;
  var c = GEOBASE_CITY_CENTER[k];
  return [c[0], c[1]];
}
/* cityCenterLatLng(name) → [lat, lng] 副本；未知城市返回 null */
function cityCenterLatLng(name) {
  var c = cityCenter(name);
  return c ? [c[1], c[0]] : null;
}

var GEOBASE = {
  CITY_CENTER: GEOBASE_CITY_CENTER,
  STORE_COORDS: GEOBASE_STORE_COORDS,
  ZONE_CENTER: GEOBASE_ZONE_CENTER,
  cityCenter: cityCenter,
  cityCenterLatLng: cityCenterLatLng,
};
