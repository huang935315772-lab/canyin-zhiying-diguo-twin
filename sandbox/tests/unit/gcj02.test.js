/* WGS-84 <-> GCJ-02 转换工具测试（高德接入前期准备，见 AMAP-DESIGN.md）。
 *
 * 断言口径：
 * 1. 已知地标（WGS-84 取公开权威值）转 GCJ-02 后，偏移量级应落在
 *    中国大陆典型的 100–700 米带内，且方向以向东偏为主（经度恒增大）。
 * 2. 广州塔与公开文献里高德坐标拾取器给出的 GCJ-02 值互证（<40 米）。
 * 3. 往返转换误差 < 2 米（迭代反解）。
 * 4. 中国范围外坐标原样返回。
 */
import { describe, it, expect } from 'vitest';
import { wgs84ToGcj02, gcj02ToWgs84, haversineMeters, outOfChina } from './gcj02.js';

// [lng, lat]，WGS-84。广州塔为维基百科坐标（23°6′33.12″N 113°19′8.93″E），
// 其余为各城市地标的通行 WGS-84 值。
const LANDMARKS = {
  '广州塔': [113.3191472, 23.1092000],
  '北京天安门': [116.3913, 39.9075],
  '上海外滩': [121.4840, 31.2395],
  '深圳市民中心': [114.0547, 22.5455],
  '杭州西湖湖滨': [120.1570, 30.2500],
  '成都天府广场': [104.0650, 30.6570],
};

describe('WGS-84 -> GCJ-02 偏移量级与方向', () => {
  for (const [name, p] of Object.entries(LANDMARKS)) {
    it(`${name}：偏移 100–700 米、经度向东偏`, () => {
      const g = wgs84ToGcj02(p[0], p[1]);
      const off = haversineMeters(p, g);
      expect(off).toBeGreaterThanOrEqual(100);
      expect(off).toBeLessThanOrEqual(700);
      expect(g[0]).toBeGreaterThan(p[0]); // 大陆范围内 GCJ-02 恒在 WGS-84 以东
    });
  }
});

describe('与公开 GCJ-02 参考值互证', () => {
  it('广州塔：与高德拾取器公开值（113.324553, 23.106414）相差 <40 米', () => {
    const g = wgs84ToGcj02(...LANDMARKS['广州塔']);
    expect(haversineMeters(g, [113.324553, 23.106414])).toBeLessThan(40);
  });
});

describe('往返一致性', () => {
  for (const [name, p] of Object.entries(LANDMARKS)) {
    it(`${name}：WGS->GCJ->WGS 误差 <2 米`, () => {
      const g = wgs84ToGcj02(p[0], p[1]);
      const back = gcj02ToWgs84(g[0], g[1]);
      expect(haversineMeters(p, back)).toBeLessThan(2);
    });
  }
});

describe('范围外不加偏', () => {
  it('东京、伦敦原样返回', () => {
    expect(wgs84ToGcj02(139.767, 35.681)).toEqual([139.767, 35.681]);
    expect(wgs84ToGcj02(-0.1276, 51.5074)).toEqual([-0.1276, 51.5074]);
    expect(gcj02ToWgs84(139.767, 35.681)).toEqual([139.767, 35.681]);
  });
  it('outOfChina 判定边界', () => {
    expect(outOfChina(113.264, 23.129)).toBe(false); // 广州
    expect(outOfChina(139.767, 35.681)).toBe(true); // 东京
    expect(outOfChina(121.565, 25.033)).toBe(false); // 台北在算法包围盒内（与高德口径一致）
  });
});
