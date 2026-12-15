/* twin v2.97 全面深查 C 组（天气经营 + 地图 + 全域）修复回归：
 * C1 大盘天气与城市天气同源：SIM.weatherFactor 曾是独立随机档
 *    （广州暴雨多半不压客流、晴天反被压），界面明说与经营两套数；
 *    DynCity 在场时大盘=广州 WX_OPS.dine、外卖分流=广州 takeout，
 *    逐店再乘城市偏离，cust2 渠道同口径；DynCity 不在场回退旧档。
 * C2 灯光秀白嫖：关灯过日结再开灯，晚市加成不扣电费。
 * C3 天气应对时序：远期安排会被老键回收吞掉已花的钱；明天的
 *    骑手补贴不该提速今天的配送预计。
 * C4 坏数据：极端天数出 NaN 气温/日期、未知城市与坏纬度污染
 *    记住的城市、门店系数缓存可被返回值改写毒化。
 * C5 日推进单调：时钟回退删结账记号致重复扣；消息去重未来
 *    记号与街区/节日老键有界。
 * C6 地图编排：不传门店数/繁荣度时读真实门店，不拿默认值定色。
 * C7 文案日期：预警/天气卡/门店行只在真的是明天/今天时那么说。
 * 干净面锁：预算单调只降不升、文案禁令、旧档形状、导出转义。 */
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
const src = (f) => fs.readFileSync(path.join(SB, f), 'utf8');
const GZ = [{ id: 1, name: '行无疆·广州1店', city: '广州', zone: '天河', kind: '快餐', seats: 60, health: 85, rating: 4.5, status: '营业中', revenue: 8000, lat: 23.13, lng: 113.32 }];

function newGame(stores, mods) {
  const g = createGame();
  runInContext(src('sim.js'), g, { filename: 'sim.js' });
  runInContext(src('dyncity.js'), g, { filename: 'dyncity.js' });
  for (const m of mods || []) runInContext(src(m), g, { filename: m });
  ev(g, `GAME.state.stores.list = ${JSON.stringify(stores || GZ)}; GAME.mut.money.earn(500000, 'v297注资');`);
  return g;
}
function J(g, code) { return JSON.parse(ev(g, `JSON.stringify(${code})`)); }
function findDay(pred, from = 220, to = 220 + 730) {
  for (let d = from; d < to; d++) if (pred(d)) return d;
  return null;
}

/* ---------- C1 大盘同源 ---------- */

test('C1：大盘天气系数就是广州当天天气的到店系数，晴天不压、暴雨真压', () => {
  const g = newGame();
  const r = J(g, `(() => {
    const out = { bad: 0, storm: null, sun: null };
    for (let d = 214; d < 214 + 365; d++) {
      const w = DynCity.wxForecast(d, { city: '广州' });
      const wf = SIM.weatherFactor(d);
      if (wf !== DynCity.wxOpsFactors(w).dine) out.bad++;
      if (w === 'storm' && !out.storm) out.storm = { d, wf };
      if (w === 'sun' && !out.sun) out.sun = { d, wf };
    }
    return out;
  })()`);
  expect(r.bad).toBe(0);
  expect(r.storm.wf).toBe(0.78);
  expect(r.sun.wf).toBe(1);
  /* 广州店总系数 = 大盘 × 门店系数，不双计也不漏压 */
  const stormDay = findDay((d) => D.wxForecast(d, { city: '广州' }) === 'storm');
  expect(D.wxStoreFactor({ city: '广州', kind: '快餐' }, stormDay)).toBe(1);
  expect(ev(g, `SIM.weatherFactor(${stormDay})`)).toBe(0.78);
  /* 换种子大盘跟着换（种子不是摆设），且与同种子城市天气一致 */
  const r2 = J(g, `(() => { SIM.setSeed(7);
    return { wf: SIM.weatherFactor(300),
      dine: DynCity.wxOpsFactors(DynCity.wxForecast(300, { city: '广州' })).dine }; })()`);
  expect(r2.wf).toBe(r2.dine);
});

test('C1b：DynCity 不在场回退旧随机档（lean 世界数字不变）', () => {
  const g = createGame();
  runInContext(src('sim.js'), g, { filename: 'sim.js' });
  expect(ev(g, 'SIM.weatherFactor(214)')).toBe(0.72);
});

test('C1c：暴雨外卖分流读广州 takeout，cust2 渠道逐店乘城市偏离', () => {
  const stormDay = findDay((d) => D.wxForecast(d, { city: '广州' }) === 'storm');
  const g = newGame(GZ, ['customer/cust2.js']);
  const r = J(g, `(() => {
    SIM.day = ${stormDay}; SIM.min = 720;
    SIM._wxDelivDay = -1;
    /* _flowAll 入口会按当天天气定分流倍数；这里直接验定值逻辑的落点 */
    SIM._flowAll(5, 12, ${stormDay} * 1440 + 720);
    return { boost: SIM._wxDelivBoost, takeout: DynCity.wxOpsFactors('storm').takeout };
  })()`);
  expect(r.boost).toBe(r.takeout);
  /* cust2 渠道：同一商圈抽签，暴雨城门店外卖占比高于晴天城口径
     （_cust2ChannelFor 的 delivF 入参已含逐店偏离，源码锁） */
  const cust2 = src('customer/cust2.js');
  expect(cust2).toContain('_cust2WxTakeout(pc.store, day)');
  const sim = src('sim.js');
  expect(sim).toContain('wxOpsFactors(DynCity.wxForecast(day');
});

/* ---------- C2 灯光白嫖 ---------- */

test('C2：关灯过日结再开灯，今晚电费照扣、只扣一次', () => {
  const g = newGame();
  const r = J(g, `(() => {
    DynCity.lightSetMode('off');
    DynCity.dynDayTick(214);
    const c0 = GAME.sel.cash();
    DynCity.lightSetMode('on');
    const c1 = GAME.sel.cash();
    const boost = DynCity.lightFlowFactor(214, 20);
    DynCity.lightSetMode('off'); DynCity.lightSetMode('on');
    return { c0, c1, c2: GAME.sel.cash(), boost,
      charged: GAME.state.eco.dyn242.v244.light.charged['214'] };
  })()`);
  expect(r.boost).toBeGreaterThan(1);
  expect(r.c0 - r.c1).toBeGreaterThan(0);
  expect(r.charged.charged).toBe(r.c0 - r.c1);
  expect(r.c2).toBe(r.c1); /* 反复开关不重复扣 */
});

/* ---------- C3 应对时序 ---------- */

test('C3：天气应对只安排今天/明天，远期不收钱', () => {
  const farDay = findDay((d) => D.wxOfDay(d).extreme, 214 + 60);
  const g = newGame();
  const r = J(g, `(() => { const c0 = GAME.sel.cash();
    const resp = DynCity.wxRespond('rider', { forDay: ${farDay} });
    return { resp, spent: c0 - GAME.sel.cash() }; })()`);
  expect(r.resp.ok).toBe(false);
  expect(r.spent).toBe(0);
});

test('C3b：明天的骑手补贴不提速今天，无参读数只看今天', () => {
  const extreme = findDay((d) => D.wxOfDay(d).extreme, 230);
  const g = newGame();
  const r = J(g, `(() => {
    GAME.state.time.day = ${extreme - 1};
    const resp = DynCity.wxRespond('rider', { forDay: ${extreme} });
    return { resp, noArg: DynCity.wxPrepFactors(),
      tomorrow: DynCity.wxPrepFactors(${extreme}) };
  })()`);
  expect(r.resp.ok).toBe(true);
  expect(r.tomorrow.riderSpeedMul).toBeGreaterThan(1);
  expect(r.noArg.riderSpeedMul).toBe(1);
  expect(r.noArg.lossMul).toBe(1);
});

/* ---------- C4 坏数据 ---------- */

test('C4：极端天数不出 NaN，气温与日期有界', () => {
  for (const day of [1e12, -1e9, NaN, Infinity, 'x']) {
    const w = D.wxOfDay(day, { city: '广州' });
    expect(isFinite(w.temp)).toBe(true);
    expect(w.temp).toBeGreaterThanOrEqual(-18);
    expect(w.temp).toBeLessThanOrEqual(42);
    expect(D.wxCardHTML({ day, city: '广州' })).not.toMatch(/NaN|undefined/);
    const out = D.wxOutlook(day, { city: '北京' }, 3);
    for (const o of out) expect(isFinite(o.temp)).toBe(true);
  }
});

test('C4b：未知城市/坏纬度不污染记住的城市', () => {
  const g = newGame();
  const r = J(g, `(() => {
    DynCity.wxOfDay(214, { city: '北京' });
    const a = GAME.state.eco.dyn242.wxCity;
    DynCity.wxOfDay(214, { city: '不存在的城' });
    const b = GAME.state.eco.dyn242.wxCity;
    DynCity.wxOfDay(214, { lat: 999 });
    DynCity.wxOfDay(214, { city: '上海', lat: -999 });
    return { a, b, c: GAME.state.eco.dyn242.wxCity, lat: GAME.state.eco.dyn242.wxLat };
  })()`);
  expect(r.a).toBe('北京');
  expect(r.b).toBe('北京');
  expect(r.c).toBe('上海');
  expect(Math.abs(r.lat)).toBeLessThanOrEqual(90);
});

test('C4c：门店系数返回值改写不毒化缓存，系数表不可改', () => {
  const p = D.wxStoreParts({ city: '广州', kind: '快餐' }, 214);
  const before = p.factor;
  p.factor = 99;
  expect(D.wxStoreFactor({ city: '广州', kind: '快餐' }, 214)).toBe(before);
  expect(Object.isFrozen(D.WX_OPS)).toBe(true);
  expect(Object.isFrozen(D.WX_OPS.storm)).toBe(true);
  expect(D.wxOpsFactors('storm').dine).toBe(0.78);
});

/* ---------- C5 单调与老键 ---------- */

test('C5：时钟回退不删结账记号、不重复扣，荒谬未来 lastDay 自愈', () => {
  const g = newGame();
  const r = J(g, `(() => {
    GAME.state.time.day = 215;
    DynCity.dynDayTick(215);
    const c1 = GAME.sel.cash();
    const s1 = !!GAME.state.eco.dyn242.settled['215'];
    GAME.state.time.day = 214;
    DynCity.dynDayTick(214);
    const s2 = !!GAME.state.eco.dyn242.settled['215'];
    GAME.state.time.day = 215;
    DynCity.dynDayTick(215);
    return { s1, s2, c1, c2: GAME.sel.cash() };
  })()`);
  expect(r.s1).toBe(true);
  expect(r.s2).toBe(true);
  expect(r.c2).toBe(r.c1);
  const g2 = newGame();
  const r2 = J(g2, `(() => {
    DynCity.dynState().lastDay = 99999;
    DynCity.dynDayTick(214);
    return { lastDay: GAME.state.eco.dyn242.lastDay,
      settled: !!GAME.state.eco.dyn242.settled['214'] };
  })()`);
  expect(r2.lastDay).toBe(214);
  expect(r2.settled).toBe(true);
});

test('C5b：消息去重未来记号在日推进时清掉，街区与节日老键有界', () => {
  const g = newGame();
  const r = J(g, `(() => {
    const d = DynCity.dynState();
    d.v296.news['warn|215|广州'] = 99999;
    for (let i = 0; i < 300; i++) d.v296.news['old|' + i] = 100;
    DynCity.wxNewsTick(214);
    return { keys: Object.keys(d.v296.news).length,
      future: d.v296.news['warn|215|广州'] };
  })()`);
  expect(r.keys).toBeLessThanOrEqual(200);
  expect(r.future).not.toBe(99999);
  const g2 = newGame();
  const n = ev(g2, `(() => {
    for (let i = 0; i < 80; i++) {
      const scores = {}; scores['街区' + i] = 50 + (i % 40);
      DynCity.recordProsperity(214 + i, scores);
    }
    return DynCity.prosperityDistricts().length;
  })()`);
  expect(n).toBeLessThanOrEqual(48);
});

/* ---------- C6 地图编排真实数 ---------- */

test('C6：mapRenderPlan 不传门店数/繁荣度时读真实门店', () => {
  const many = Array.from({ length: 68 }, (_, i) => ({
    id: i + 1, name: '行无疆·广州' + (i + 1) + '店', city: '广州', zone: '天河',
    kind: '快餐', seats: 60, status: '营业中', revenue: 12000 }));
  const g = newGame(many);
  const r = J(g, `(() => { const p = DynCity.mapRenderPlan({ hour: 20, weather: 'sun', zoom: 15.5 });
    return { stores: p.budget.stores, scale: p.budget.detailScale, sign: p.sign.prosperity }; })()`);
  expect(r.stores).toBe(68);
  expect(r.scale).toBeLessThan(1); /* 68 店细节只降不升 */
  expect(r.sign).toBeGreaterThan(50); /* 繁荣度来自真实门店面貌 */
  /* 显式传参仍以传参为准，坏 festival 不出 undefined */
  const bad = JSON.stringify(D.mapRenderPlan({ hour: 12, weather: 'sun', stores: 8, prosperity: 72, festival: '坏' }));
  expect(bad).not.toContain('undefined');
  expect(bad).not.toContain('NaN');
});

/* ---------- C7 文案日期 ---------- */

test('C7：预警/天气卡/门店行日期说法与实际日子对齐', () => {
  const stormDay = findDay((d) => D.wxForecast(d, { city: '广州' }) === 'storm', 300);
  const warn = D.wxWarning(stormDay, { city: '广州' });
  expect(warn.title).not.toContain('明天');
  expect(warn.title).toContain('广州暴雨');
  const card = D.wxCardHTML({ day: 300, city: '广州' });
  expect(card).not.toContain('今日天气');
  expect(card).toMatch(/\d+月\d+日天气/);
  const line = D.wxStoreLine({ city: '广州', kind: '快餐' }, 300);
  expect(line).not.toContain('今日天气');
});

/* ---------- 干净面锁 ---------- */

test('干净面：预算随缩放/门店数单调只降不升，全部封顶', () => {
  let prev = Infinity;
  for (const zoom of [18, 15, 14, 13, 12, 10]) {
    const b = D.detailBudget({ zoom, stores: 68 });
    expect(b.detailScale).toBeLessThanOrEqual(prev);
    prev = b.detailScale;
    for (const k of Object.keys(b.hardCaps)) expect(b.caps[k]).toBeLessThanOrEqual(b.hardCaps[k]);
  }
  prev = Infinity;
  for (const stores of [0, 8, 24, 48, 68, 200, 9999]) {
    const b = D.detailBudget({ zoom: 15.5, stores });
    expect(b.detailScale).toBeLessThanOrEqual(prev);
    prev = b.detailScale;
  }
  for (const s of [0.1, 0.36, 0.58, 0.82, 1, 99, NaN]) {
    expect(D.wxVisualPlan({ weather: 'storm', detailScale: s }).rainStreaks).toBeLessThanOrEqual(1400);
    expect(D.waterfrontPlan({ detailScale: s }).reflectBandTotal).toBeLessThanOrEqual(240);
    expect(D.bridgePlan({ spanM: 900, detailScale: s }).cableSegments).toBeLessThanOrEqual(480);
  }
});

test('干净面：天气/地图文案无实现词、无裸天数，坏名转义', () => {
  const g = newGame();
  const html = ev(g, `DynCity.dynPanelHTML({ hour: 12 }) + DynCity.overviewHTML({ hour: 20 })`) +
    D.wxCardHTML({ day: 214, city: '广州' }) + D.wxImpactText('storm');
  for (const bad of ['GOAP', 'Utility', '决策引擎', '规则引擎', '状态机', 'LLM', '模型口径', '工作台', '系数表', '图层接线', '敬请期待']) {
    expect(html).not.toContain(bad);
  }
  expect(html).not.toMatch(/第\s*\d+\s*天/);
  const evil = ev(g, `DynCity.prosperityHTML('<img src=x onerror=alert(1)>')`);
  expect(evil).not.toContain('<img');
  expect(evil).toContain('&lt;img');
});

test('干净面：快进与逐日天气一致，预报命中口径不变', () => {
  const seqA = Array.from({ length: 90 }, (_, i) => D.wxForecast(214 + i, { city: '北京' })).join(',');
  const seqB = Array.from({ length: 90 }, (_, i) => D.wxOfDay(214 + i, { city: '北京' }).weather).join(',');
  expect(seqA).toBe(seqB);
  let hit = 0;
  for (let d = 214; d < 214 + 365; d++) if (D.wxOutlook(d, { city: '广州' }, 1)[0].hit) hit++;
  expect(hit / 365).toBeGreaterThan(0.6);
  expect(hit / 365).toBeLessThan(0.85);
});
