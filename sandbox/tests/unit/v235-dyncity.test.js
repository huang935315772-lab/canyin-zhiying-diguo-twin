/* twin v2.35 · 动态城市 dyncity.js：动态行人 / 动态配送 / 动态商业街区 / 动态城市环境。
 * 纯函数规格测试，只断言规格给出的范围与单调性，不钉死具体系数。
 * 被测模块 CommonJS 兼容（module.exports 与 globalThis.DynCity），故用 createRequire 引入。 */
import { test, expect } from 'vitest';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const mod = require('../../dyncity.js');
const DynCity = (mod && typeof mod.pedLevel === 'function') ? mod : globalThis.DynCity;
const { pedLevel, riderDemand, riderSpeedFactor, streetProsperity, envFactors } = DynCity;

const WEATHERS = ['sun', 'cloud', 'rain', 'storm', 'snow', 'fog'];

test('导出形态：module.exports 与 globalThis.DynCity 都挂齐五个规格函数', () => {
  for (const name of ['pedLevel', 'riderDemand', 'riderSpeedFactor', 'streetProsperity', 'envFactors']) {
    expect(typeof DynCity[name], name).toBe('function');
    expect(typeof globalThis.DynCity?.[name], `globalThis.DynCity.${name}`).toBe('function');
  }
});

test('pedLevel 全域落在 0.03–1 且有限（全时段 × 全天气 × 客流倍率 × 节假日）', () => {
  for (let hour = 0; hour < 24; hour++) {
    for (const weather of WEATHERS) {
      for (const flow of [0, 0.5, 1, 2, 5]) {
        for (const holiday of [false, true]) {
          const v = pedLevel({ hour, flow, weather, holiday });
          expect(Number.isFinite(v), `${hour}h ${weather} flow=${flow} holiday=${holiday}`).toBe(true);
          expect(v).toBeGreaterThanOrEqual(0.03);
          expect(v).toBeLessThanOrEqual(1);
        }
      }
    }
  }
});

test('pedLevel 午市与晚市高、凌晨低', () => {
  const base = { flow: 1, weather: 'sun', holiday: false };
  const dawn = pedLevel({ ...base, hour: 3 });
  for (const hour of [11, 12, 13]) {
    expect(pedLevel({ ...base, hour }), `午市 ${hour} 点`).toBeGreaterThan(dawn);
  }
  for (const hour of [17, 18, 19, 20]) {
    expect(pedLevel({ ...base, hour }), `晚市 ${hour} 点`).toBeGreaterThan(dawn);
  }
  // 午晚高峰也高于午后低谷
  expect(pedLevel({ ...base, hour: 12 })).toBeGreaterThan(pedLevel({ ...base, hour: 15 }));
  expect(pedLevel({ ...base, hour: 18 })).toBeGreaterThan(pedLevel({ ...base, hour: 15 }));
});

test('pedLevel 随客流倍率单调增（未饱和段严格增、饱和段不回落）', () => {
  const at = (flow) => pedLevel({ hour: 12, flow, weather: 'sun', holiday: false });
  expect(at(0.3)).toBeLessThan(at(0.6));
  expect(at(0.6)).toBeLessThan(at(1));
  const seq = [0, 0.5, 1, 1.5, 2, 3].map(at);
  for (let i = 1; i < seq.length; i++) expect(seq[i]).toBeGreaterThanOrEqual(seq[i - 1]);
});

test('pedLevel 天气压制行人：暴雨 < 小雨 < 晴', () => {
  const at = (weather) => pedLevel({ hour: 12, flow: 1, weather, holiday: false });
  expect(at('storm')).toBeLessThan(at('rain'));
  expect(at('rain')).toBeLessThan(at('sun'));
  // 其余天气都不超过晴天
  for (const weather of WEATHERS) expect(at(weather)).toBeLessThanOrEqual(at('sun'));
});

test('pedLevel 节假日行人更多', () => {
  const at = (holiday) => pedLevel({ hour: 15, flow: 1, weather: 'sun', holiday });
  expect(at(true)).toBeGreaterThan(at(false));
});

test('riderDemand 全域为 0–6 的整数（全时段 × 全天气 × 单量）', () => {
  for (let hour = 0; hour < 24; hour++) {
    for (const weather of WEATHERS) {
      for (const orders of [0, 5, 20, 50, 200]) {
        const v = riderDemand({ hour, weather, orders });
        expect(Number.isInteger(v), `${hour}h ${weather} orders=${orders}`).toBe(true);
        expect(v).toBeGreaterThanOrEqual(0);
        expect(v).toBeLessThanOrEqual(6);
      }
    }
  }
});

test('riderDemand 随外卖单量单调增', () => {
  const seq = [0, 4, 8, 12, 20, 30, 50, 100].map(
    (orders) => riderDemand({ hour: 12, weather: 'sun', orders }),
  );
  for (let i = 1; i < seq.length; i++) expect(seq[i]).toBeGreaterThanOrEqual(seq[i - 1]);
  expect(seq[seq.length - 1]).toBeGreaterThan(seq[0]); // 单量拉满必然比没单多派骑手
});

test('riderDemand 暴雨比晴天多派骑手', () => {
  let strictSomewhere = false;
  for (const orders of [4, 8, 12, 16, 20, 24, 30]) {
    const sun = riderDemand({ hour: 18, weather: 'sun', orders });
    const storm = riderDemand({ hour: 18, weather: 'storm', orders });
    expect(storm, `orders=${orders}`).toBeGreaterThanOrEqual(sun);
    if (storm > sun) strictSomewhere = true;
  }
  expect(strictSomewhere).toBe(true);
});

test('riderDemand 凌晨骑手少于午晚高峰', () => {
  let strictSomewhere = false;
  for (const orders of [4, 8, 12, 20, 30]) {
    const dawn = riderDemand({ hour: 3, weather: 'sun', orders });
    const lunch = riderDemand({ hour: 12, weather: 'sun', orders });
    const dinner = riderDemand({ hour: 18, weather: 'sun', orders });
    expect(dawn, `orders=${orders} 午市`).toBeLessThanOrEqual(lunch);
    expect(dawn, `orders=${orders} 晚市`).toBeLessThanOrEqual(dinner);
    if (dawn < lunch && dawn < dinner) strictSomewhere = true;
  }
  expect(strictSomewhere).toBe(true);
});

test('riderSpeedFactor 全域落在 0.45–1（全天气 × 拥堵度）', () => {
  for (const weather of WEATHERS) {
    for (const traffic of [0, 0.25, 0.5, 0.75, 1]) {
      const v = riderSpeedFactor({ weather, traffic });
      expect(Number.isFinite(v), `${weather} traffic=${traffic}`).toBe(true);
      expect(v).toBeGreaterThanOrEqual(0.45);
      expect(v).toBeLessThanOrEqual(1);
    }
  }
});

test('riderSpeedFactor 暴雨更慢、拥堵更慢，两者叠加最慢', () => {
  expect(riderSpeedFactor({ weather: 'storm', traffic: 0 }))
    .toBeLessThan(riderSpeedFactor({ weather: 'sun', traffic: 0 }));
  // 晴天是同等路况下最快的
  for (const weather of WEATHERS) {
    expect(riderSpeedFactor({ weather, traffic: 0.3 }))
      .toBeLessThanOrEqual(riderSpeedFactor({ weather: 'sun', traffic: 0.3 }));
  }
  const seq = [0, 0.25, 0.5, 0.75, 1].map((traffic) => riderSpeedFactor({ weather: 'sun', traffic }));
  for (let i = 1; i < seq.length; i++) expect(seq[i]).toBeLessThanOrEqual(seq[i - 1]);
  expect(seq[seq.length - 1]).toBeLessThan(seq[0]); // 堵满必然比畅通慢
  const worst = riderSpeedFactor({ weather: 'storm', traffic: 1 });
  expect(worst).toBeLessThanOrEqual(riderSpeedFactor({ weather: 'storm', traffic: 0 }));
  expect(worst).toBeLessThanOrEqual(riderSpeedFactor({ weather: 'sun', traffic: 1 }));
});

test('streetProsperity 返回形状与范围：score 0–100、sign 0–1、vacantShown 非负整数', () => {
  for (const own of [0, 1, 3, 8]) {
    for (const rivals of [0, 2, 6, 15]) {
      for (const flow of [0.3, 1, 2]) {
        for (const vacant of [0, 0.2, 0.6, 1]) {
          const r = streetProsperity({ own, rivals, flow, vacant });
          const tag = `own=${own} rivals=${rivals} flow=${flow} vacant=${vacant}`;
          expect(Number.isFinite(r.score), tag).toBe(true);
          expect(r.score, tag).toBeGreaterThanOrEqual(0);
          expect(r.score, tag).toBeLessThanOrEqual(100);
          expect(r.sign, tag).toBeGreaterThanOrEqual(0);
          expect(r.sign, tag).toBeLessThanOrEqual(1);
          expect(Number.isInteger(r.vacantShown), tag).toBe(true);
          expect(r.vacantShown, tag).toBeGreaterThanOrEqual(0);
        }
      }
    }
  }
});

test('streetProsperity 门店越多、客流越旺，街区越繁荣', () => {
  const base = { own: 1, rivals: 1, flow: 1, vacant: 0.3 };
  expect(streetProsperity({ ...base, own: 3 }).score)
    .toBeGreaterThan(streetProsperity(base).score);
  expect(streetProsperity({ ...base, rivals: 5 }).score)
    .toBeGreaterThan(streetProsperity(base).score);
  const byFlow = [0.5, 1, 1.5].map((flow) => streetProsperity({ ...base, flow }).score);
  expect(byFlow[1]).toBeGreaterThan(byFlow[0]);
  expect(byFlow[2]).toBeGreaterThan(byFlow[1]);
  // 拉到极端也不回落（只会被 100 封顶）
  const wide = [0.2, 0.8, 1.5, 3].map((flow) => streetProsperity({ own: 4, rivals: 8, flow, vacant: 0.1 }).score);
  for (let i = 1; i < wide.length; i++) expect(wide[i]).toBeGreaterThanOrEqual(wide[i - 1]);
});

test('streetProsperity 空置率越高越萧条，露出的空铺也越多', () => {
  const base = { own: 2, rivals: 3, flow: 1 };
  const seq = [0, 0.2, 0.4, 0.7].map((vacant) => streetProsperity({ ...base, vacant }));
  for (let i = 1; i < seq.length; i++) {
    expect(seq[i].score).toBeLessThan(seq[i - 1].score);
    expect(seq[i].vacantShown).toBeGreaterThanOrEqual(seq[i - 1].vacantShown);
  }
  expect(seq[seq.length - 1].vacantShown).toBeGreaterThan(seq[0].vacantShown);
  expect(streetProsperity({ ...base, vacant: 0 }).vacantShown).toBe(0); // 没有空置就不露空铺
});

test('envFactors 全天气 × 四季都返回有限系数，fog 在 0–1', () => {
  // 季节入参中英文两种写法都应给出有限数（未知写法走默认也不许出 NaN）
  const seasons = ['spring', 'summer', 'autumn', 'winter', '春', '夏', '秋', '冬'];
  for (const weather of WEATHERS) {
    for (const season of seasons) {
      const r = envFactors({ weather, season });
      for (const key of ['dine', 'takeout', 'ped', 'riderSpeed', 'fog']) {
        expect(Number.isFinite(r[key]), `${weather}/${season} ${key}`).toBe(true);
      }
      expect(r.fog, `${weather}/${season} fog`).toBeGreaterThanOrEqual(0);
      expect(r.fog, `${weather}/${season} fog`).toBeLessThanOrEqual(1);
      // 系数是倍率：为正、不离谱放大；骑手速度系数不超过 1
      for (const key of ['dine', 'takeout', 'ped']) {
        expect(r[key], `${weather}/${season} ${key}`).toBeGreaterThan(0);
        expect(r[key], `${weather}/${season} ${key}`).toBeLessThanOrEqual(2);
      }
      expect(r.riderSpeed, `${weather}/${season} riderSpeed`).toBeGreaterThan(0);
      expect(r.riderSpeed, `${weather}/${season} riderSpeed`).toBeLessThanOrEqual(1);
    }
  }
});

test('envFactors 暴雨：到店被压、外卖被抬', () => {
  const storm = envFactors({ weather: 'storm', season: 'summer' });
  const sun = envFactors({ weather: 'sun', season: 'summer' });
  expect(storm.dine).toBeLessThan(1);
  expect(storm.takeout).toBeGreaterThan(1);
  expect(storm.dine).toBeLessThan(sun.dine);
  expect(storm.takeout).toBeGreaterThan(sun.takeout);
  expect(storm.ped).toBeLessThan(sun.ped); // 暴雨街上行人也少
});

test('envFactors 雾天 fog 最高、雪天骑手速度低', () => {
  const byWeather = Object.fromEntries(
    WEATHERS.map((weather) => [weather, envFactors({ weather, season: 'winter' })]),
  );
  for (const weather of WEATHERS) {
    if (weather === 'fog') continue;
    expect(byWeather.fog.fog, `fog vs ${weather}`).toBeGreaterThan(byWeather[weather].fog);
  }
  expect(byWeather.snow.riderSpeed).toBeLessThan(byWeather.sun.riderSpeed);
  expect(byWeather.snow.riderSpeed).toBeLessThan(1);
});

test('纯函数：同参同果、不改入参', () => {
  const input = { hour: 12, flow: 1.2, weather: 'rain', holiday: true };
  expect(pedLevel(input)).toBe(pedLevel({ ...input }));
  expect(input).toEqual({ hour: 12, flow: 1.2, weather: 'rain', holiday: true });

  const street = { own: 2, rivals: 4, flow: 1.1, vacant: 0.25 };
  expect(streetProsperity(street)).toEqual(streetProsperity({ ...street }));
  expect(street).toEqual({ own: 2, rivals: 4, flow: 1.1, vacant: 0.25 });

  const env = { weather: 'storm', season: 'autumn' };
  expect(envFactors(env)).toEqual(envFactors({ ...env }));
  expect(env).toEqual({ weather: 'storm', season: 'autumn' });
});
