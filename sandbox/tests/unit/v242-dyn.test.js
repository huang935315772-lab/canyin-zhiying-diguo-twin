/* twin v2.42 · 五动态深化：拥堵绕行 / 行人进店转化 / 配送轨迹回放 /
 * 街区繁荣度走势 / 天气预警应对。纯演算 + 真账（现金账）+ 旧档懒补齐。 */
import { test, expect } from 'vitest';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { createGame, ev } from './harness.js';

const require = createRequire(import.meta.url);
const D = require('../../dyncity.js');
const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');

function newGame() {
  const g = createGame();
  runInContext(fs.readFileSync(path.join(SB, 'dyncity.js'), 'utf8'), g, { filename: 'dyncity.js' });
  runInContext(fs.readFileSync(path.join(SB, 'delivery-map.js'), 'utf8'), g, { filename: 'delivery-map.js' });
  ev(g, `GAME.state.stores.list = [
    { id: 1, name: '行无疆·广州1店', city: '广州', zone: '珠江新城', kind: '茶楼', seats: 60,
      rating: 4.6, status: '营业中', revenue: 6200, lng: 113.319, lat: 23.125 },
    { id: 2, name: '行无疆·广州2店', city: '广州', zone: '番禺', kind: '快餐', seats: 40,
      rating: 4.2, status: '营业中', revenue: 5800, lng: 113.270, lat: 22.989 },
  ]; GAME.mut.money.earn(500000, 'v242注资');`);
  return g;
}
function J(g, code) { return JSON.parse(ev(g, `JSON.stringify(${code})`)); }
/* 找下一个严重天气日（从明天起扫），返回 {today, forDay, warn} */
function nextWarn(g) {
  return J(g, `(() => { for (let d = GAME.sel.day() + 1; d < GAME.sel.day() + 120; d++) {
    const w = DynCity.wxWarning(d); if (w) return { forDay: d, weather: w.weather, baseLoss: w.baseLoss };
  } return null; })()`);
}

test('拥堵指数：高峰>平峰、客流旺更堵、暴雨更堵，全域 0–1', () => {
  const at = (o) => D.congestionIndex({ hour: 12, flow: 1, weather: 'sun', ...o });
  expect(at({ hour: 18 })).toBeGreaterThan(at({ hour: 15 }));
  expect(at({ hour: 8 })).toBeGreaterThan(at({ hour: 3 }));
  expect(at({ flow: 1.8 })).toBeGreaterThan(at({ flow: 0.6 }));
  expect(at({ weather: 'storm' })).toBeGreaterThan(at({ weather: 'rain' }));
  expect(at({ weather: 'rain' })).toBeGreaterThan(at({}));
  expect(at({ holiday: true })).toBeGreaterThan(at({}));
  for (let h = 0; h < 24; h++) for (const w of ['sun', 'rain', 'storm', 'fog', 'snow']) {
    const v = D.congestionIndex({ hour: h, flow: 2, weather: w, holiday: true });
    expect(v).toBeGreaterThanOrEqual(0); expect(v).toBeLessThanOrEqual(1);
  }
});

test('绕行与车速：不堵没人绕、堵满约四成绕行；越堵车越慢', () => {
  expect(D.detourShare(0.2)).toBe(0);
  expect(D.detourShare(0.45)).toBe(0);
  expect(D.detourShare(0.8)).toBeGreaterThan(0.25);
  expect(D.detourShare(1)).toBeLessThanOrEqual(0.5);
  expect(D.carSpeedFactor({ congestion: 0.9, weather: 'sun' }))
    .toBeLessThan(D.carSpeedFactor({ congestion: 0.1, weather: 'sun' }));
  expect(D.carSpeedFactor({ congestion: 0.5, weather: 'storm' }))
    .toBeLessThan(D.carSpeedFactor({ congestion: 0.5, weather: 'sun' }));
  expect(D.congestionLabel(0.1)).toContain('畅通');
  expect(D.congestionLabel(0.9)).toContain('堵');
});

test('配送时效系数：拥堵拖慢、天气应对提速，配送侧可直接读', () => {
  const calm = D.deliveryTimeFactor({ hour: 15, flow: 0.8, weather: 'sun' });
  const jam = D.deliveryTimeFactor({ hour: 18, flow: 1.6, weather: 'storm' });
  expect(jam).toBeGreaterThan(calm);
  expect(jam).toBeGreaterThan(1.3);
  expect(D.deliveryTimeFactor({ congestion: 0.8, prepSpeed: 1.12 }))
    .toBeLessThan(D.deliveryTimeFactor({ congestion: 0.8 }));
  expect(D.deliveryTimeFactor({ congestion: 0 })).toBe(1);
});

test('进店转化：口碑好多进、排长队少进；与真实到店对账不双计', () => {
  const at = (o) => D.pedConversion({ rating: 4.3, queue: 0, seats: 60, weather: 'sun', ...o });
  expect(at({ rating: 4.9 })).toBeGreaterThan(at({ rating: 3.6 }));
  expect(at({ queue: 45 })).toBeLessThan(at({ queue: 0 }));
  expect(at({ weather: 'storm' })).toBeLessThan(at({}));
  expect(at({ rating: 92 })).toBe(at({ rating: 4.6 })); // 口碑 0–100 写法同果
  const split = D.pedSplit({ arrived: 120, rating: 4.6, queue: 6, seats: 60, weather: 'sun' });
  expect(split.entered).toBe(120);                        // 进店 = 真实到店，不另造
  expect(split.entered + split.walkedOn).toBe(split.passersby);
  expect(split.passersby).toBeGreaterThan(120);
  const fwd = D.pedSplit({ passersby: 500, rate: 0.2 });
  expect(fwd).toEqual({ rate: 0.2, passersby: 500, entered: 100, walkedOn: 400 });
});

test('繁荣度走势：按日留痕、同日更新、不往过去补编、旧档懒补齐', () => {
  const g = newGame();
  ev(g, 'delete GAME.state.eco.dyn242'); // 旧档没有这个键
  ev(g, `DynCity.recordProsperity(214, { '广州·珠江新城': 62 });
         DynCity.recordProsperity(215, { '广州·珠江新城': 65 });
         DynCity.recordProsperity(215, { '广州·珠江新城': 66 });
         DynCity.recordProsperity(210, { '广州·珠江新城': 99 });`);
  const s = J(g, `DynCity.prosperitySeries('广州·珠江新城')`);
  expect(s).toEqual([{ day: 214, score: 62 }, { day: 215, score: 66 }]);
  const html = ev(g, `DynCity.prosperityHTML('广州·珠江新城')`);
  expect(html).toContain('<polyline');
  expect(html).toContain('62 → 66');
  // 上限 90 天滚动
  ev(g, `for (let d = 216; d < 216 + 120; d++) DynCity.recordProsperity(d, { '广州·珠江新城': 70 });`);
  expect(ev(g, `DynCity.prosperitySeries('广州·珠江新城').length`)).toBe(90);
  // 没记录的街区诚实空态
  const g2 = newGame();
  expect(ev(g2, `DynCity.prosperityHTML('深圳·南山')`)).toContain('从今天起按日记录');
});

test('轨迹回放：只存真实签收单、回放取点、空态诚实、上限滚动', () => {
  const g = newGame();
  expect(J(g, 'DynCity.trajList()')).toEqual([]);
  expect(ev(g, 'DynCity.dynPanelHTML({ hour: 12 })')).toContain('还没有可回放的配送记录');
  ev(g, `GAME.state.delivery = { orders: [
    { id: 'D101', storeId: 1, city: '广州', state: 'signed', etaMin: 35, distKm: 2.6, amount: 86,
      address: { lng: 113.325, lat: 23.135 }, _timeoutFlag: false, anomaly: null,
      timeline: { placed: 1000, signed: 1032 } },
    { id: 'D102', storeId: 1, city: '广州', state: 'delivering', etaMin: 30, distKm: 2,
      address: { lng: 113.33, lat: 23.14 }, timeline: { placed: 1040, signed: null } },
  ], riders: [], zones: [], providers: [], stats: null };`);
  expect(ev(g, 'DynCity.trajHarvest()')).toBe(1); // 在途单不进回放
  const list = J(g, 'DynCity.trajList()');
  expect(list).toHaveLength(1);
  expect(list[0]).toMatchObject({ id: 'D101', actualMin: 32, etaMin: 35, late: false });
  const mid = J(g, `DynCity.trajReplay('D101', 0.5)`);
  expect(mid.elapsedMin).toBe(16);
  expect(mid.point[0]).toBeGreaterThan(113.319); expect(mid.point[0]).toBeLessThan(113.325);
  expect(ev(g, `DynCity.trajReplay('不存在', 0.5)`)).toBeNull();
  // 上限 30 单
  ev(g, `for (let i = 0; i < 40; i++) DynCity.trajRecord(
    { id: 'DX' + i, storeId: 1, city: '广州', state: 'signed', etaMin: 30, distKm: 1,
      timeline: { placed: 0, signed: 20 } }, [[113.3, 23.1], [113.31, 23.11]]);`);
  expect(ev(g, 'DynCity.trajList().length')).toBe(30);
});

test('天气预警：预报确定、严重天气才预警、应对花真钱且只安排一次', () => {
  const g = newGame();
  expect(ev(g, 'DynCity.wxForecast(300)')).toBe(ev(g, 'DynCity.wxForecast(300)'));
  const w = nextWarn(g);
  expect(w).not.toBeNull();
  expect(['storm', 'fog', 'snow']).toContain(w.weather);
  expect(w.baseLoss).toBeGreaterThan(0);
  // 把日子拨到预警前一天
  ev(g, `GAME.mut.time.advanceDays(${w.forDay - 1} - GAME.sel.day())`);
  const cash0 = ev(g, 'GAME.sel.cash()');
  const r = J(g, `DynCity.wxRespond('rider')`);
  expect(r.ok).toBe(true);
  expect(r.cost).toBe(90 * 2); // 两家在营店
  expect(ev(g, 'GAME.sel.cash()')).toBe(cash0 - 180);
  expect(J(g, `DynCity.wxRespond('rider')`).ok).toBe(false); // 重复安排拦下
  expect(ev(g, 'GAME.sel.cash()')).toBe(cash0 - 180);
  const f = J(g, `DynCity.wxPrepFactors(${w.forDay})`);
  expect(f.lossMul).toBeLessThan(1);
  expect(f.riderSpeedMul).toBeGreaterThan(1);
  // 面板有应对按钮、文案只写游戏世界的事
  const html = ev(g, 'DynCity.dynPanelHTML({ hour: 12 })');
  expect(html).toContain('data-dyn-wx="stock"');
  expect(html).toContain('已安排');
  for (const bad of ['GOAP', 'Utility', '决策引擎', '规则引擎', '状态机', 'LLM', '模型口径', '指挥中心', '工作台']) {
    expect(html).not.toContain(bad);
  }
});

test('天气结账：应对过的少扣真金白银，没应对全额扣，同一天只结一次', () => {
  const mk = (prep) => {
    const g = newGame();
    const w = nextWarn(g);
    ev(g, `GAME.mut.time.advanceDays(${w.forDay - 1} - GAME.sel.day())`);
    if (prep) ev(g, `DynCity.wxRespond('rider'); DynCity.wxRespond('stock'); DynCity.wxRespond('hours');`);
    const cash0 = ev(g, 'GAME.sel.cash()');
    const rec = J(g, `DynCity.wxSettle(${w.forDay})`);
    return { g, w, rec, cash0 };
  };
  const bare = mk(false), ready = mk(true);
  expect(bare.rec.charged).toBe(bare.rec.baseLoss);
  expect(ready.rec.charged).toBeLessThan(bare.rec.charged);
  expect(ready.rec.avoided).toBeGreaterThan(0);
  expect(ev(ready.g, 'GAME.sel.cash()')).toBe(ready.cash0 - ready.rec.charged);
  // 重复结账不再扣
  expect(ev(ready.g, `DynCity.wxSettle(${ready.w.forDay})`)).toBeNull();
  expect(ev(ready.g, 'GAME.sel.cash()')).toBe(ready.cash0 - ready.rec.charged);
  // 现金不够应对时不扣钱、不留安排
  const g3 = newGame();
  const w3 = nextWarn(g3);
  ev(g3, `GAME.mut.time.advanceDays(${w3.forDay - 1} - GAME.sel.day()); GAME.state.money.cash = 10;`);
  expect(J(g3, `DynCity.wxRespond('stock')`).ok).toBe(false);
  expect(ev(g3, 'GAME.sel.cash()')).toBe(10);
});

test('日推进：记当天繁荣度、结天气账、重复调用不重复扣', () => {
  const g = newGame();
  const w = nextWarn(g);
  // 拨到严重天气当天：时间事件自动日推进，结账 + 记两个街区
  const cash0 = ev(g, 'GAME.sel.cash()');
  ev(g, `GAME.mut.time.advanceDays(${w.forDay} - GAME.sel.day())`);
  const districts = J(g, 'DynCity.prosperityDistricts()');
  expect(districts).toContain('广州·珠江新城');
  expect(districts).toContain('广州·番禺');
  const cash1 = ev(g, 'GAME.sel.cash()');
  expect(cash1).toBeLessThan(cash0); // 损耗真扣了
  ev(g, `DynCity.dynDayTick(${w.forDay})`);
  expect(ev(g, 'GAME.sel.cash()')).toBe(cash1);
});

test('delivery-map 同口径：拥堵指数与预计送达读 DynCity，旧口径不变', () => {
  const g = newGame();
  const cong = ev(g, `dmDynCongestion(18, 'storm', false, 1.6)`);
  expect(cong).toBe(D.congestionIndex({ hour: 18, flow: 1.6, weather: 'storm', holiday: false }));
  const eta = J(g, `dmDynEtaMin([113.319, 23.125], [113.325, 23.135], 18, 'storm', false, 1.6)`);
  expect(eta.factor).toBeGreaterThan(1.3);
  expect(eta.min).toBeGreaterThan(4); // OSRM 烘焙 4 分钟被拥堵拖长
  const calm = J(g, `dmDynEtaMin([113.319, 23.125], [113.325, 23.135], 15, 'sun', false, 0.8)`);
  expect(calm.min).toBeLessThan(eta.min);
  expect(J(g, `dmEtaMin([113.319, 23.125], [113.325, 23.135], 0)`).min).toBe(4);
  expect(J(g, 'DeliveryMap.trajList()')).toEqual([]);
  expect(ev(g, `DeliveryMap.replayTraj('不存在', 0.5)`)).toBeNull();
});
