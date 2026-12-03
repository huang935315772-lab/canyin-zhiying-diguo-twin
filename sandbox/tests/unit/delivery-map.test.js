/* 配送地图（delivery-map.js）单元测试：距离表、区域判定、图层开关、城市表。
 * 只测纯函数与 DeliveryMap 的无地图逻辑；地图渲染（attach/refresh）走 Playwright
 * tests/e2e/delivery-map.mjs 在真实浏览器里验证。
 * delivery.js 未落地时 dmDeliveryState() 应返回空（不抛错）；落地后以落地文件为准。
 * 用法：npx vitest run tests/unit/delivery-map.test.js */
import { describe, it, expect } from 'vitest';
import fc from 'fast-check';
import { createGame, ev, put } from './harness.js';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { runInContext } from 'node:vm';

const SRC = fs.readFileSync(
  path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', 'delivery-map.js'), 'utf8');

function gameWithMap() {
  const ctx = createGame();
  runInContext(SRC, ctx, { filename: 'delivery-map.js' });
  return ctx;
}

describe('距离：OSRM 烘焙值与回退值', () => {
  it('回退距离恒为直线 × 1.3（系数写死在 DM_ROAD_FACTOR）', () => {
    const ctx = gameWithMap();
    expect(ev(ctx, 'DM_ROAD_FACTOR')).toBe(1.3);
    // 非节点坐标（离 7 个 OSRM 节点都 >200 米）→ 走回退：直线约 7.5km，回退约 9.8km
    const r = ev(ctx, 'dmRoadKm([113.300,23.100],[113.350,23.150])');
    expect(r.src).toBe('fallback');
    expect(r.km).toBeGreaterThan(9);
    expect(r.km).toBeLessThan(10);
    expect(r.min).toBeGreaterThan(0);
  });
  it('同一点距离最小为 0.1km/1 分钟（恒正）', () => {
    const ctx = gameWithMap();
    const r = ev(ctx, 'dmRoadKm([113.325,23.135],[113.325,23.135])');
    expect(r.km).toBeGreaterThan(0);
    expect(r.min).toBeGreaterThan(0);
  });
  it('OSRM 烘焙表 21 对：节点间优先用烘焙值；表清空时全部回退', () => {
    const ctx = gameWithMap();
    // 烘焙实录：2026-12-03 OSRM 离线算出 7 节点两两 21 对，见 delivery-map.js 底部
    expect(ev(ctx, 'Object.keys(DM_OSRM_TABLE).length')).toBe(21);
    const r = ev(ctx, 'dmRoadKm([113.319,23.125],[113.325,23.135])');
    expect(r.src).toBe('osrm');
    expect(r.km).toBe(2.6); // S1 广州1店 → D1 天河区中心，OSRM 原值 2598 米
    expect(r.min).toBe(4);
    // 反向也命中（同一条路双向）
    const r3 = ev(ctx, 'dmRoadKm([113.325,23.135],[113.319,23.125])');
    expect(r3.src).toBe('osrm');
    expect(r3.km).toBe(2.6);
    // 最远一对：白云区中心 → 番禺区中心 49.4 公里 / 43 分钟
    expect(ev(ctx, 'dmRoadKm([113.273,23.285],[113.360,22.950])')).toEqual({ km: 49.4, min: 43, src: 'osrm' });
    // 表清空（模拟 OSRM 未烘焙）：同一对点立刻走回退
    const ctx2 = gameWithMap();
    ev(ctx2, 'DM_OSRM_TABLE = {}');
    const r2 = ev(ctx2, 'dmRoadKm([113.319,23.125],[113.325,23.135])');
    expect(r2.src).toBe('fallback');
  });
  it('三角不等式抽查：直达不长于经第三点的两段之和', () => {
    const ctx = gameWithMap();
    const pts = [
      [113.319, 23.125], [113.325, 23.135], [113.267, 23.128],
      [113.317, 23.095], [113.273, 23.285], [113.36, 22.95], [113.27, 22.989],
    ];
    // 烘焙值：容差 0.6 公里——2 对因单行道绕行超 0.2–0.5 公里（D1>D4、D4>D5），属实测路网特性
    for (let i = 0; i < pts.length; i++) {
      for (let j = 0; j < pts.length; j++) {
        for (let k = 0; k < pts.length; k++) {
          const dab = ev(ctx, `dmRoadKm(${JSON.stringify(pts[i])},${JSON.stringify(pts[j])}).km`);
          const dac = ev(ctx, `dmRoadKm(${JSON.stringify(pts[i])},${JSON.stringify(pts[k])}).km`);
          const dcb = ev(ctx, `dmRoadKm(${JSON.stringify(pts[k])},${JSON.stringify(pts[j])}).km`);
          expect(dab).toBeLessThanOrEqual(dac + dcb + 0.61);
        }
      }
    }
    // 回退值（表清空）：容差只留 0.11 公里四舍五入
    const ctx2 = gameWithMap();
    ev(ctx2, 'DM_OSRM_TABLE = {}');
    for (let i = 0; i < pts.length; i++) {
      for (let j = 0; j < pts.length; j++) {
        for (let k = 0; k < pts.length; k++) {
          const dab = ev(ctx2, `dmRoadKm(${JSON.stringify(pts[i])},${JSON.stringify(pts[j])}).km`);
          const dac = ev(ctx2, `dmRoadKm(${JSON.stringify(pts[i])},${JSON.stringify(pts[k])}).km`);
          const dcb = ev(ctx2, `dmRoadKm(${JSON.stringify(pts[k])},${JSON.stringify(pts[j])}).km`);
          expect(dab).toBeLessThanOrEqual(dac + dcb + 0.11);
        }
      }
    }
  });
  it('fast-check：随机起终点回退距离恒正、回退系数恒定', () => {
    const ctx = gameWithMap();
    fc.assert(fc.property(
      fc.tuple(fc.double({ min: 113.0, max: 113.7, noNaN: true }), fc.double({ min: 22.8, max: 23.5, noNaN: true })),
      fc.tuple(fc.double({ min: 113.0, max: 113.7, noNaN: true }), fc.double({ min: 22.8, max: 23.5, noNaN: true })),
      (a, b) => {
        const r = ev(ctx, `dmRoadKm(${JSON.stringify(a)},${JSON.stringify(b)})`);
        const straight = ev(ctx, `dmHavKm(${JSON.stringify(a)},${JSON.stringify(b)})`);
        if (r.src !== 'fallback') return true; // 烘焙值不参与本性质
        return r.km > 0 && r.min > 0 && Math.abs(r.km - Math.max(0.1, straight * 1.3)) < 0.15;
      }), { numRuns: 60 });
  });
});

describe('区域判定', () => {
  it('点在圈内/圈外/边界上', () => {
    const ctx = gameWithMap();
    const zone = { center: [113.325, 23.135], radiusKm: 3 };
    expect(ev(ctx, 'dmPointInZone([113.325,23.135], ' + JSON.stringify(zone) + ')')).toBe(true);
    expect(ev(ctx, 'dmPointInZone([113.34,23.135], ' + JSON.stringify(zone) + ')')).toBe(true); // 东约 1.4km，圈内
    expect(ev(ctx, 'dmPointInZone([113.36,23.135], ' + JSON.stringify(zone) + ')')).toBe(false); // 东约 3.3km，圈外
    expect(ev(ctx, 'dmPointInZone([113.45,23.135], ' + JSON.stringify(zone) + ')')).toBe(false);
  });
  it('订单相对门店配送区的判定：区内/区外/无区记录时默认 3 公里圈', () => {
    const ctx = gameWithMap();
    // 落地契约：zones[] 只有 {storeId, radiusKm, districts}，圆心就是门店坐标
    const zones = [{ storeId: 3, radiusKm: 3, districts: ['天河区'] }];
    put(ctx, '__zones', zones);
    const near = { storeId: 3, city: '广州', address: { lng: 113.325, lat: 23.135 } };
    const far = { storeId: 3, city: '广州', address: { lng: 113.45, lat: 23.2 } };
    put(ctx, '__near', near);
    put(ctx, '__far', far);
    expect(ev(ctx, 'dmZoneOfOrder(__near, __zones, [113.319,23.125]).inside')).toBe(true);
    const f = ev(ctx, 'dmZoneOfOrder(__far, __zones, [113.319,23.125])');
    expect(f.inside).toBe(false);
    expect(f.distKm).toBeGreaterThan(3);
    // 没有 zones 记录：按门店坐标默认 3 公里圈
    const d = ev(ctx, 'dmZoneOfOrder(__near, [], [113.319,23.125])');
    expect(d.zone.radiusKm).toBe(3);
    expect(d.inside).toBe(true);
  });
});

describe('骑手样式与拥堵', () => {
  it('三种骑手状态颜色不同（idle/toStore/toCustomer）；第三方骑手标记更小、金边', () => {
    const ctx = gameWithMap();
    const idle = ev(ctx, 'dmRiderStyle({status:"idle",provider:"self"})');
    expect(idle.color).toBe('#57A773');
    expect(ev(ctx, 'dmRiderStyle({status:"toCustomer",provider:"self"}).color')).toBe('#2E6DA4');
    expect(ev(ctx, 'dmRiderStyle({status:"toStore",provider:"self"}).color')).toBe('#E8890C');
    expect(ev(ctx, 'dmRiderStyle({status:"toStore",provider:"self"}).label')).toBe('去店取餐');
    expect(ev(ctx, 'dmRiderStyle({status:"bogus",provider:"self"}).color')).toBe('#57A773'); // 未知状态回退空闲色
    const third = ev(ctx, 'dmRiderStyle({status:"toCustomer",provider:"sf"})');
    expect(third.radius).toBeLessThan(idle.radius);
    expect(third.stroke).toBe('#F3C26B');
    expect(third.provider).toBe('sf');
  });
  it('订单超时判定：_timeoutFlag 或 anomaly.type==="timeout" 才算超时', () => {
    const ctx = gameWithMap();
    expect(ev(ctx, 'dmOrderLate({state:"delivering"})')).toBe(false);
    expect(ev(ctx, 'dmOrderLate({state:"delivering",_timeoutFlag:true})')).toBe(true);
    expect(ev(ctx, 'dmOrderLate({state:"signed",anomaly:{type:"timeout"}})')).toBe(true);
    expect(ev(ctx, 'dmOrderLate({state:"signed",anomaly:{type:"damaged"}})')).toBe(false);
    expect(ev(ctx, 'dmOrderLate(null)')).toBe(false);
  });
  it('骑手插值：配送中按剩余 _t 沿路线走，_t 越小离顾客越近', () => {
    const ctx = gameWithMap();
    const coordOf = 'function(id){ return id===3 ? [113.319,23.125] : null; }';
    put(ctx, '__coordOf', eval('(' + coordOf + ')'));
    const rider = { id: 'r1', lng: 113.319, lat: 23.125, status: 'toCustomer', orders: ['o1'] };
    put(ctx, '__rider', rider);
    const mk = (state, t) => ({ id: 'o1', storeId: 3, riderId: 'r1', state: state, _t: t, address: { lng: 113.335, lat: 23.131 } });
    put(ctx, '__oEarly', [mk('delivering', 5)]);
    put(ctx, '__oLate', [mk('delivering', 1)]);
    put(ctx, '__oCook', [mk('cooking', 8)]);
    const pEarly = ev(ctx, 'dmRiderDisplayPos(__rider, __oEarly, [], __coordOf)');
    const pLate = ev(ctx, 'dmRiderDisplayPos(__rider, __oLate, [], __coordOf)');
    const pCook = ev(ctx, 'dmRiderDisplayPos(__rider, __oCook, [], __coordOf)');
    const to = [113.335, 23.131];
    expect(ev(ctx, `dmHavKm(${JSON.stringify(pLate)},${JSON.stringify(to)})`))
      .toBeLessThan(ev(ctx, `dmHavKm(${JSON.stringify(pEarly)},${JSON.stringify(to)})`));
    expect(pCook).toEqual([113.319, 23.125]); // 制作中：还在店里
    expect(ev(ctx, 'dmPointAlongCoords([[113.319,23.125],[113.335,23.131]], 0)')).toEqual([113.319, 23.125]);
    expect(ev(ctx, 'dmPointAlongCoords([[113.319,23.125],[113.335,23.131]], 1)')).toEqual([113.335, 23.131]);
  });
  it('拥堵：晚高峰高于深夜，暴雨高于晴天，恒在 0–1 之间', () => {
    const ctx = gameWithMap();
    expect(ev(ctx, 'dmCongestion(18,"sun",false)')).toBeGreaterThan(ev(ctx, 'dmCongestion(2,"sun",false)'));
    expect(ev(ctx, 'dmCongestion(12,"storm",false)')).toBeGreaterThan(ev(ctx, 'dmCongestion(12,"sun",false)'));
    expect(ev(ctx, 'dmCongestion(8,"storm",true)')).toBeLessThanOrEqual(1);
    expect(ev(ctx, 'dmCongestionColor(0.2)')).toBe('#57A773');
    expect(ev(ctx, 'dmCongestionColor(0.9)')).toBe('#D64533');
  });
});

describe('城市表（表驱动，可扩展）', () => {
  it('6 城都在表里，短名/全名都能查，查不到返回 null', () => {
    const ctx = gameWithMap();
    expect(ev(ctx, 'dmCityList()')).toEqual(['广州', '深圳', '上海', '北京', '杭州', '成都']);
    expect(ev(ctx, 'dmCityInfo("深圳").full')).toBe('深圳市');
    expect(ev(ctx, 'dmCityInfo("深圳市").province')).toBe('广东省');
    expect(ev(ctx, 'dmCityInfo("上海市").key')).toBe('shanghai');
    expect(ev(ctx, 'dmCityInfo("成都").center[0]')).toBeCloseTo(104.066, 3);
    expect(ev(ctx, 'dmCityInfo("武汉")')).toBe(null);
    expect(ev(ctx, 'dmCityInfo("")')).toBe(null);
  });
  it('切城：广州→深圳→上海，CITYREAL.open 收到正确城市；未知城市拒绝', () => {
    const ctx = gameWithMap();
    const calls = [];
    put(ctx, 'CITYREAL', { open: (c) => { calls.push(c); }, _map: () => null });
    put(ctx, '__calls', calls);
    expect(ev(ctx, 'DeliveryMap.switchCity("深圳")')).toBe(true);
    expect(ev(ctx, '__calls[0].city')).toBe('深圳市');
    expect(ev(ctx, '__calls[0].province')).toBe('广东省');
    expect(ev(ctx, 'DeliveryMap.city()')).toBe('深圳');
    expect(ev(ctx, 'DeliveryMap.switchCity("上海")')).toBe(true);
    expect(ev(ctx, '__calls[1].city')).toBe('上海市');
    expect(ev(ctx, 'DeliveryMap.switchCity("武汉")')).toBe(false);
    expect(ev(ctx, '__calls.length')).toBe(2);
  });
});

describe('图层开关与数据读取', () => {
  it('四层开关各自独立；未知层拒绝', () => {
    const ctx = gameWithMap();
    expect(ev(ctx, 'DeliveryMap.setLayer("zones", false)')).toBe(true);
    expect(ev(ctx, 'DeliveryMap.layers.zones')).toBe(false);
    expect(ev(ctx, 'DeliveryMap.layers.riders')).toBe(true);
    expect(ev(ctx, 'DeliveryMap.setLayer("bogus", true)')).toBe(false);
    expect(ev(ctx, 'DeliveryMap.setLayer("zones", true)')).toBe(true);
  });
  it('delivery.js 未落地时读数为空，不抛错；落地后按契约字段读数', () => {
    const ctx = gameWithMap();
    const empty = ev(ctx, 'dmDeliveryState()');
    expect(empty.orders).toEqual([]);
    expect(empty.riders).toEqual([]);
    expect(ev(ctx, 'dmCitySummary("广州").detailStores')).toBe(1); // 沙箱门店表里有 1 家广州店（天河城店），不是编的
    // 模拟落地的 delivery.js 数据
    ev(ctx, `GAME.state.delivery = { orders: [
      { id: 'o1', storeId: 3, city: '广州', state: 'delivering', riderId: 'r1', _t: 4, _timeoutFlag: false, anomaly: null, address: { lng: 113.325, lat: 23.135 } },
      { id: 'o2', storeId: 3, city: '广州', state: 'signed', riderId: 'r1', _timeoutFlag: true, anomaly: { type: 'timeout', at: 1, handled: 'x' }, address: { lng: 113.32, lat: 23.13 } },
      { id: 'o3', storeId: 4, city: '深圳', state: 'delivering', riderId: 'r2', _timeoutFlag: false, anomaly: null, address: { lng: 113.94, lat: 22.52 } }
    ], riders: [
      { id: 'r1', city: '广州', provider: 'self', lng: 113.32, lat: 23.13, status: 'toCustomer', load: 2, orders: ['o1'] },
      { id: 'r2', city: '深圳', provider: 'sf', lng: 113.94, lat: 22.52, status: 'idle', load: 0, orders: [] }
    ], zones: [{ storeId: 3, radiusKm: 3, districts: ['天河区'] }], providers: [], stats: { todayDeliv: 1, todayOnTime: 0, todayTimeout: 1, todayAnomaly: 1, todayProfit: 0, repurchase: 41 } }`);
    const s = ev(ctx, 'dmCitySummary("广州")');
    expect(s.orders).toBe(2);
    expect(s.activeOrders).toBe(1);
    expect(s.riders).toBe(1);
    expect(s.onTimeRate).toBe(0); // 唯一已签收单超时，准时率 0%
    expect(ev(ctx, 'dmCitySummary("深圳").orders')).toBe(1);
    expect(ev(ctx, 'dmCitySummary("成都").orders')).toBe(0);
  });
  it('路线：无道路线段时退回直线两点；有线段时沿道路走且终点正确', () => {
    const ctx = gameWithMap();
    const straight = ev(ctx, 'dmRouteCoords([113.319,23.125],[113.325,23.135], [])');
    expect(straight).toEqual([[113.319, 23.125], [113.325, 23.135]]);
    const segs = [
      { coords: [[113.319, 23.125], [113.322, 23.13], [113.325, 23.135]], cum: [0, 500, 1000], L: 1000 },
      { coords: [[113.325, 23.135], [113.33, 23.14]], cum: [0, 600], L: 600 },
    ];
    put(ctx, '__segs', segs);
    const route = ev(ctx, 'dmRouteCoords([113.319,23.125],[113.33,23.14], __segs)');
    expect(route[0]).toEqual([113.319, 23.125]);
    expect(route[route.length - 1]).toEqual([113.33, 23.14]);
    expect(route.length).toBeGreaterThan(2);
  });
  it('配送区圆圈：48 边闭合，半径约 3 公里', () => {
    const ctx = gameWithMap();
    const poly = ev(ctx, 'dmCirclePoly([113.319,23.125], 3)');
    expect(poly.length).toBe(49);
    expect(poly[0]).toEqual(poly[48]);
    expect(ev(ctx, 'dmHavKm([113.319,23.125], ' + JSON.stringify(poly[12]) + ')')).toBeCloseTo(3, 1);
  });
});
