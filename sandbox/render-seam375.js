/* ================= 场景清单导出（sandbox/render-seam375.js）v3.75 =================
 * 渲染接缝预留（设计见 design-history/v375/UE5-RENDER-ROADMAP.md）：
 * 现有 JS+MapLibre+Three.js 渲染不变；这里只留一层只读抽象，
 * 把「城市里有什么、在哪、长什么样」导出成一份与渲染器无关
 * 的场景清单（manifest），将来 UE5 独立客户端或 Electron 外层
 * 读同一份清单建场景，经营模拟仍是唯一事实源。
 *   ① 只读：导出不写 GAME/SIM/存档，不落键，不改任何数值，
 *      开局零变化；清单现算现给，不另存一份账。
 *   ② 统一对象 ID：门店/总部/房产沿用经营账里的 id，地图、
 *      3D 场景、未来 UE5 场景共用同一 id，不另编一套。
 *   ③ 坐标转换单点：经纬度→本地米制（以清单原点为基准，
 *      x 东、y 北、z 上，单位米），转换只此一处，UE5 侧
 *      再换算厘米与左手系，不混用经纬度与世界坐标。
 *   ④ 资产管线：清单只列资产逻辑名与格式（glTF/GLB），
 *      不内嵌模型；Blender 出 GLB、Three.js 与 UE5 共用
 *      同一批资产文件，许可信息随清单走。
 * 界面不出现本文件任何文案（无挂载卡），只供导出接口调用。
 * 集成（集成组）：拼版清单加本文件一块（supply374 之后、
 * member375 之前均可，无依赖顺序要求），同步镜像再拼版。
 */
var RENDER_SEAM375_VERSION = 1;
/* 本地米制原点：广州天河一带（与开局城市一致），清单内写明，
   换城市时调用方传 origin 覆盖，不写死在转换里。 */
var RENDER_SEAM375_ORIGIN = { lng: 113.3245, lat: 23.1372 };
var RENDER_SEAM375_EARTH_R = 6371008.8;
function renderSeam375LngLatToLocal(lng, lat, origin) {
  var o = origin || RENDER_SEAM375_ORIGIN;
  var dLng = (Number(lng) - o.lng) * Math.PI / 180;
  var dLat = (Number(lat) - o.lat) * Math.PI / 180;
  if (!isFinite(dLng) || !isFinite(dLat)) return null;
  return {
    x: +(dLng * RENDER_SEAM375_EARTH_R * Math.cos(o.lat * Math.PI / 180)).toFixed(2),
    y: +(dLat * RENDER_SEAM375_EARTH_R).toFixed(2),
    z: 0
  };
}
function renderSeam375LocalToLngLat(x, y, origin) {
  var o = origin || RENDER_SEAM375_ORIGIN;
  if (!isFinite(Number(x)) || !isFinite(Number(y))) return null;
  return {
    lng: +(o.lng + (Number(x) / (RENDER_SEAM375_EARTH_R * Math.cos(o.lat * Math.PI / 180))) * 180 / Math.PI).toFixed(7),
    lat: +(o.lat + (Number(y) / RENDER_SEAM375_EARTH_R) * 180 / Math.PI).toFixed(7)
  };
}
/* 资产逻辑名登记：只列名字/格式/用途/许可，不读文件、不加载。
   正式资产逐版往这里登记，Three.js 现用与 UE5 将来共用。 */
var RENDER_SEAM375_ASSETS = [
  { id: 'store-counter', kind: 'furniture', format: 'glb', source: 'blender', license: 'self' },
  { id: 'store-table-chair', kind: 'furniture', format: 'glb', source: 'blender', license: 'self' }
];
function renderSeam375Assets() {
  return RENDER_SEAM375_ASSETS.map(function (a) { return { id: a.id, kind: a.kind, format: a.format, source: a.source, license: a.license }; });
}
/* 场景清单：只读现账。读不到的格子明说缺失（null），不编坐标。 */
function renderSeam375Manifest(origin) {
  var o = origin || RENDER_SEAM375_ORIGIN;
  var out = {
    manifestVersion: RENDER_SEAM375_VERSION,
    gameVersion: (typeof TWIN_GAME_VERSION !== 'undefined' ? TWIN_GAME_VERSION : null),
    saveFormat: 1,
    coordinateSystem: { type: 'local-meters', origin: { lng: o.lng, lat: o.lat }, axes: 'x-east,y-north,z-up', unit: 'm' },
    objects: [],
    assets: renderSeam375Assets()
  };
  try {
    var list = (typeof GAME !== 'undefined' && GAME.state && GAME.state.stores && GAME.state.stores.list) || [];
    list.forEach(function (s) {
      if (!s) return;
      var lng = Number(s.lng), lat = Number(s.lat);
      out.objects.push({
        id: String(s.id != null ? s.id : ''),
        kind: 'store',
        name: s.name || null,
        lngLat: (isFinite(lng) && isFinite(lat)) ? { lng: lng, lat: lat } : null,
        local: (isFinite(lng) && isFinite(lat)) ? renderSeam375LngLatToLocal(lng, lat, o) : null,
        areaSqm: isFinite(Number(s.area)) ? Number(s.area) : null
      });
    });
  } catch (e) { /* 只读导出失败不影响游戏 */ }
  return out;
}
/* 渲染器注册接缝：现有渲染不注册也照常跑；将来 UE5 桥接层
   注册自己的 present(manifest) 即可，经营层不感知渲染器。 */
var _renderSeam375Presenters = {};
function renderSeam375RegisterPresenter(name, fn) {
  if (!name || typeof fn !== 'function') return false;
  _renderSeam375Presenters[String(name)] = fn;
  return true;
}
function renderSeam375Present(name, origin) {
  var fn = _renderSeam375Presenters[String(name)];
  if (!fn) return null;
  return fn(renderSeam375Manifest(origin));
}
/* ================= 场景清单导出结束 v3.75 ================= */
