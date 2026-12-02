/* 门店坐标回归测试：8 家门店的 lat/lng 必须落在自己 city 的包围盒内。
 * 曾经的 bug：8 家店的坐标全在上海一带（31.2N/121.4–121.5E），
 * 但 city 字段写的是上海/北京/广州/深圳/杭州。
 * 直接读原型唯一的门店数据源 ui-framework/prototype/data.js 验证。 */
import { describe, it, expect } from 'vitest';
import { createContext, runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// 城市包围盒（纬度/经度），与任务书一致
const CITY_BOX = {
  '上海': [30.7, 31.9, 120.9, 122.2],
  '北京': [39.4, 41.0, 115.4, 117.5],
  '广州': [22.9, 23.9, 112.9, 114.1],
  '深圳': [22.4, 22.9, 113.7, 114.6],
  '杭州': [29.9, 30.6, 119.9, 120.5],
};

// 旧 bug 的坐标簇：上海一带（所有店都曾挤在这里）
const OLD_SHANGHAI_CLUSTER = { lat: [31.1, 31.3], lng: [121.4, 121.6] };

function loadStores() {
  const dataPath = path.resolve(
    path.dirname(fileURLToPath(import.meta.url)),
    '..', '..', '..', 'ui-framework', 'prototype', 'data.js',
  );
  const ctx = { window: {}, console };
  createContext(ctx);
  runInContext(fs.readFileSync(dataPath, 'utf8'), ctx, { filename: 'data.js' });
  return ctx.window.MOCK.stores;
}

const stores = loadStores();

describe('门店坐标落在自己城市内', () => {
  it('共 8 家店，每家都有城市与坐标', () => {
    expect(stores.length).toBe(8);
    for (const s of stores) {
      expect(CITY_BOX[s.city], `${s.name} 的 city ${s.city} 不在包围盒表里`).toBeDefined();
      expect(typeof s.lat).toBe('number');
      expect(typeof s.lng).toBe('number');
    }
  });

  it('每家店的 lat/lng 都在自己城市的包围盒内', () => {
    for (const s of stores) {
      const [loLa, hiLa, loLn, hiLn] = CITY_BOX[s.city];
      expect(s.lat, `${s.name} lat=${s.lat} 不在${s.city}纬度 ${loLa}–${hiLa}内`).toBeGreaterThanOrEqual(loLa);
      expect(s.lat, `${s.name} lat=${s.lat} 不在${s.city}纬度 ${loLa}–${hiLa}内`).toBeLessThanOrEqual(hiLa);
      expect(s.lng, `${s.name} lng=${s.lng} 不在${s.city}经度 ${loLn}–${hiLn}内`).toBeGreaterThanOrEqual(loLn);
      expect(s.lng, `${s.name} lng=${s.lng} 不在${s.city}经度 ${loLn}–${hiLn}内`).toBeLessThanOrEqual(hiLn);
    }
  });

  it('非上海的店不在旧的上海坐标簇里（防回退）', () => {
    for (const s of stores.filter(x => x.city !== '上海')) {
      const inCluster =
        s.lat >= OLD_SHANGHAI_CLUSTER.lat[0] && s.lat <= OLD_SHANGHAI_CLUSTER.lat[1] &&
        s.lng >= OLD_SHANGHAI_CLUSTER.lng[0] && s.lng <= OLD_SHANGHAI_CLUSTER.lng[1];
      expect(inCluster, `${s.name} 的坐标仍在旧上海簇里`).toBe(false);
    }
  });

  it('同城两家店坐标不重合', () => {
    const byCity = {};
    for (const s of stores) (byCity[s.city] = byCity[s.city] || []).push(s);
    for (const [city, list] of Object.entries(byCity)) {
      if (list.length < 2) continue;
      for (let i = 0; i < list.length; i++) {
        for (let j = i + 1; j < list.length; j++) {
          expect(
            list[i].lat !== list[j].lat || list[i].lng !== list[j].lng,
            `${city} 的两家店坐标完全相同`,
          ).toBe(true);
        }
      }
    }
  });
});
