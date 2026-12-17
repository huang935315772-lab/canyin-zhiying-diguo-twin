/* 坐标系转换工具：WGS-84 <-> GCJ-02（标准算法，Krasovsky 1940 椭球）。
 *
 * 用途：高德接入的前期准备（见 sandbox/AMAP-DESIGN.md）。高德底图与服务
 * 全部使用 GCJ-02；游戏现有数据来源混杂（OSM 瓦片是 WGS-84，手工取点
 * 多为 GCJ-02），正式接入时按 AMAP-DESIGN 附录 A 的逐项判定统一转换。
 * 本文件只提供函数，不改任何游戏数据。
 *
 * 算法为业界通用的 GCJ-02 加偏算法（公开实现口径一致）：中国大陆范围
 * （72.004–137.8347E, 0.8293–55.8271N）内加偏，范围外原样返回。
 * 注意：GCJ-02 加偏不是官方可逆公式，gcj02ToWgs84 用迭代反解，
 * 精度约 1 米内，足够游戏落点使用；测绘级需求不要用本工具。
 */

const PI = Math.PI;
const A = 6378245.0;              // Krasovsky 1940 椭球长半轴
const EE = 0.00669342162296594323; // 第一偏心率平方

export function outOfChina(lng, lat) {
  return lng < 72.004 || lng > 137.8347 || lat < 0.8293 || lat > 55.8271;
}

function transformLat(x, y) {
  let ret = -100.0 + 2.0 * x + 3.0 * y + 0.2 * y * y + 0.1 * x * y + 0.2 * Math.sqrt(Math.abs(x));
  ret += (20.0 * Math.sin(6.0 * x * PI) + 20.0 * Math.sin(2.0 * x * PI)) * 2.0 / 3.0;
  ret += (20.0 * Math.sin(y * PI) + 40.0 * Math.sin(y / 3.0 * PI)) * 2.0 / 3.0;
  ret += (160.0 * Math.sin(y / 12.0 * PI) + 320 * Math.sin(y * PI / 30.0)) * 2.0 / 3.0;
  return ret;
}

function transformLng(x, y) {
  let ret = 300.0 + x + 2.0 * y + 0.1 * x * x + 0.1 * x * y + 0.1 * Math.sqrt(Math.abs(x));
  ret += (20.0 * Math.sin(6.0 * x * PI) + 20.0 * Math.sin(2.0 * x * PI)) * 2.0 / 3.0;
  ret += (20.0 * Math.sin(x * PI) + 40.0 * Math.sin(x / 3.0 * PI)) * 2.0 / 3.0;
  ret += (150.0 * Math.sin(x / 12.0 * PI) + 300.0 * Math.sin(x / 30.0 * PI)) * 2.0 / 3.0;
  return ret;
}

/* WGS-84 -> GCJ-02。入参/出参均为 [lng, lat]。 */
export function wgs84ToGcj02(lng, lat) {
  if (outOfChina(lng, lat)) return [lng, lat];
  let dLat = transformLat(lng - 105.0, lat - 35.0);
  let dLng = transformLng(lng - 105.0, lat - 35.0);
  const radLat = (lat / 180.0) * PI;
  let magic = Math.sin(radLat);
  magic = 1 - EE * magic * magic;
  const sqrtMagic = Math.sqrt(magic);
  dLat = (dLat * 180.0) / (((A * (1 - EE)) / (magic * sqrtMagic)) * PI);
  dLng = (dLng * 180.0) / ((A / sqrtMagic) * Math.cos(radLat) * PI);
  return [lng + dLng, lat + dLat];
}

/* GCJ-02 -> WGS-84（迭代反解，10 次内收敛到 1e-9 度量级）。 */
export function gcj02ToWgs84(lng, lat) {
  if (outOfChina(lng, lat)) return [lng, lat];
  let w = [lng, lat];
  for (let i = 0; i < 10; i++) {
    const g = wgs84ToGcj02(w[0], w[1]);
    const dx = lng - g[0];
    const dy = lat - g[1];
    w = [w[0] + dx, w[1] + dy];
    if (Math.abs(dx) < 1e-9 && Math.abs(dy) < 1e-9) break;
  }
  return w;
}

/* 两点球面距离（米），供测试与偏移量级断言用。入参 [lng, lat]。 */
export function haversineMeters(p, q) {
  const R = 6371000;
  const dLat = ((q[1] - p[1]) * PI) / 180;
  const dLng = ((q[0] - p[0]) * PI) / 180;
  const la1 = (p[1] * PI) / 180;
  const la2 = (q[1] * PI) / 180;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(la1) * Math.cos(la2) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}
