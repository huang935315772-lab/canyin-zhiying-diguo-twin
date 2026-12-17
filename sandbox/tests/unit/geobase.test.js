/* geobase 校准表回归测试：
 * ① expand 实际生效的六城中心 == geobase 值（两条路径都验：
 *    a. geobase 先于 expand 加载时，expand 经 GEOBASE.cityCenterLatLng 派生；
 *       用 cityCoord(seed) 减去已知抖动反推中心。
 *    b. harness 常规加载（无 geobase）时 expand 走兜底字面量，
 *       其值须与 geobase 逐字一致，且 expand.js 源文件里的兜底字面量亦然。）
 * ② 8 店 STORE_COORDS 落在各自城市包围盒内（盒与 coords.test.js 一致）；
 * ③ 广州/深圳/成都 geobase 值 == 组长裁定值（防手滑改错）；
 * ④ cityCenter 带市/不带市两种写法同结果。 */
import { describe, it, expect } from 'vitest';
import { createContext, runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createGame, ev } from './harness.js';

const SANDBOX = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const GEOBASE_SRC = fs.readFileSync(path.join(SANDBOX, 'geobase.js'), 'utf8');
const EXPAND_SRC = fs.readFileSync(path.join(SANDBOX, 'expand.js'), 'utf8');

function loadGeobase() {
  const ctx = { console };
  createContext(ctx);
  runInContext(GEOBASE_SRC, ctx, { filename: 'geobase.js' });
  return ctx;
}

/* 最小桩上下文：先加载 geobase、再加载 expand，验证 expand 的派生路径。
 * expand.js 顶层只用到 document.addEventListener 与（守卫后的）GAME，其余都在函数内。 */
function loadExpandWithGeobase() {
  const ctx = {
    console,
    document: { addEventListener() {}, getElementById: () => null },
    setTimeout: () => 0, clearTimeout: () => {},
  };
  createContext(ctx);
  runInContext(GEOBASE_SRC, ctx, { filename: 'geobase.js' });
  runInContext(EXPAND_SRC, ctx, { filename: 'expand.js' });
  return ctx;
}

const SIX = ['广州', '深圳', '上海', '北京', '杭州', '成都'];
/* cityCoord 的抖动公式（与 expand.js 一致，用于反推中心） */
function jitter(seed) {
  return [(((seed * 37) % 81) - 40) / 1000, (((seed * 53) % 81) - 40) / 1000];
}

describe('geobase 校准表', () => {
  it('①a geobase 在场时 expand 派生的六城中心 == geobase 值（cityCoord 反推）', () => {
    const ctx = loadExpandWithGeobase();
    for (const city of SIX) {
      const want = runInContext(`GEOBASE.cityCenterLatLng('${city}')`, ctx);
      const direct = runInContext(`CITY_CENTER['${city}']`, ctx);
      expect(direct, `${city} CITY_CENTER 与 geobase 不一致`).toEqual(want);
      for (const seed of [0, 1, 7, 42]) {
        const coord = runInContext(`cityCoord('${city}', ${seed})`, ctx);
        const [jLa, jLn] = jitter(seed);
        expect(+coord[0].toFixed(4), `${city} seed=${seed} 反推纬度`).toBeCloseTo(+(want[0] + jLa).toFixed(4), 4);
        expect(+coord[1].toFixed(4), `${city} seed=${seed} 反推经度`).toBeCloseTo(+(want[1] + jLn).toFixed(4), 4);
      }
    }
  });

  it('①b 无 geobase 时 expand 兜底中心 == geobase 值，且源文件兜底字面量逐字一致', () => {
    const g = createGame(); // harness 的 LOAD_ORDER 不含 geobase，走兜底路径
    const gb = loadGeobase();
    for (const city of SIX) {
      const want = runInContext(`GEOBASE.cityCenterLatLng('${city}')`, gb);
      expect(ev(g, `CITY_CENTER['${city}']`), `${city} 兜底中心与 geobase 不一致`).toEqual(want);
      // 源文件兜底字面量（CITY_CENTER_FALLBACK）须与 geobase 逐字一致
      const lit = `'${city}': [${want[0].toFixed(3)}, ${want[1].toFixed(3)}]`;
      expect(EXPAND_SRC.includes(lit), `expand.js 兜底字面量缺 ${lit}`).toBe(true);
    }
  });

  it('② 8 店 STORE_COORDS 落在各自城市包围盒内', () => {
    const gb = loadGeobase();
    const coords = runInContext('GEOBASE.STORE_COORDS', gb);
    const CITY_BOX = {
      '上海': [30.7, 31.9, 120.9, 122.2],
      '北京': [39.4, 41.0, 115.4, 117.5],
      '广州': [22.9, 23.9, 112.9, 114.1],
      '深圳': [22.4, 22.9, 113.7, 114.6],
      '杭州': [29.9, 30.6, 119.9, 120.5],
    };
    const names = Object.keys(coords);
    expect(names.length).toBe(8);
    for (const name of names) {
      const city = Object.keys(CITY_BOX).find(c => name.includes(c));
      expect(city, `${name} 找不到所属城市`).toBeDefined();
      const [lng, lat] = coords[name]; // geobase 统一 [lng, lat]
      const [loLa, hiLa, loLn, hiLn] = CITY_BOX[city];
      expect(lat, `${name} lat=${lat} 不在${city}内`).toBeGreaterThanOrEqual(loLa);
      expect(lat, `${name} lat=${lat} 不在${city}内`).toBeLessThanOrEqual(hiLa);
      expect(lng, `${name} lng=${lng} 不在${city}内`).toBeGreaterThanOrEqual(loLn);
      expect(lng, `${name} lng=${lng} 不在${city}内`).toBeLessThanOrEqual(hiLn);
    }
  });

  it('③ 广州/深圳/成都 == 裁定值', () => {
    const gb = loadGeobase();
    expect(runInContext(`GEOBASE.cityCenter('广州')`, gb)).toEqual([113.330, 23.133]);
    expect(runInContext(`GEOBASE.cityCenter('深圳')`, gb)).toEqual([114.057, 22.543]);
    expect(runInContext(`GEOBASE.cityCenter('成都')`, gb)).toEqual([104.066, 30.660]);
    expect(runInContext(`GEOBASE.cityCenter('上海')`, gb)).toEqual([121.472, 31.230]);
    expect(runInContext(`GEOBASE.cityCenter('北京')`, gb)).toEqual([116.407, 39.904]);
    expect(runInContext(`GEOBASE.cityCenter('杭州')`, gb)).toEqual([120.155, 30.274]);
  });

  it('④ cityCenter 带市/不带市同结果，cityCenterLatLng 为其转置', () => {
    const gb = loadGeobase();
    for (const bare of ['广州', '深圳', '成都', '上海', '北京', '杭州', '南京', '武汉']) {
      const a = runInContext(`GEOBASE.cityCenter('${bare}')`, gb);
      const b = runInContext(`GEOBASE.cityCenter('${bare}市')`, gb);
      expect(b, `${bare}/市 两种写法不一致`).toEqual(a);
      const ll = runInContext(`GEOBASE.cityCenterLatLng('${bare}市')`, gb);
      expect(ll).toEqual([a[1], a[0]]);
    }
    expect(runInContext(`GEOBASE.cityCenter('香港')`, gb)).toEqual([114.173, 22.320]);
    expect(runInContext(`GEOBASE.cityCenter('不存在的城市')`, gb)).toBeNull();
  });

  it('附：ZONE_CENTER 与 rivals.js 现值一致，全表城市数与 CITY_GEO 实况一致（33+2=35）', () => {
    const gb = loadGeobase();
    expect(runInContext('GEOBASE.ZONE_CENTER', gb)).toEqual({
      '珠江新城': [113.325, 23.117], '客村': [113.317, 23.095],
      '江南西': [113.265, 23.095], '体育西': [113.325, 23.135],
    });
    expect(runInContext('Object.keys(GEOBASE.CITY_CENTER).length', gb)).toBe(35);
  });
});
