/* twin v2.43 遗留收尾：配送预计读拥堵倍数 / 收购谈判消费创始人性格 /
 * 天气唯一口径。铁律：无拥堵、无谈判、无天气事件时数字不变，旧档兼容。 */
import { test, expect } from 'vitest';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { createGame, ev } from './harness.js';
import { createGameWithNewMods } from './newmods-harness.js';

const require = createRequire(import.meta.url);
const D = require('../../dyncity.js');
const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const src = (f) => fs.readFileSync(path.join(SB, f), 'utf8');
function J(g, code) { return JSON.parse(ev(g, `JSON.stringify(${code})`)); }

/* ---------- 配送 ---------- */
function delivGame(withDyn) {
  const g = createGame();
  runInContext(src('sim.js'), g, { filename: 'sim.js' });
  ev(g, 'SIM_V1_FALLBACK = true;');
  if (withDyn) runInContext(src('dyncity.js'), g, { filename: 'dyncity.js' });
  runInContext(src('delivery.js'), g, { filename: 'delivery.js' });
  ev(g, 'delivSetSeed(7); SIM.day = 214; SIM.min = 1080; GAME.state.time.day = 214; GAME.state.time.min = 1080;');
  return g;
}

test('配送：DynCity 不在场时预计用时与旧公式一模一样（零变化）', () => {
  const g = delivGame(false);
  expect(ev(g, 'delivCongestion(214, 1080)')).toBeNull();
  const wf = ev(g, 'SIM.weatherFactor(214)');
  const hol = ev(g, 'SIM.holidayFactor(214)');
  let speed = 25 * 0.75;                       // 18 点高峰
  if (wf < 0.8) speed *= 0.7; else if (wf < 0.92) speed *= 0.85;
  if (hol > 1.1) speed *= 0.85;
  speed = Math.max(8, speed);
  expect(ev(g, 'delivTravelMin(5, 214, 1080)')).toBe(Math.max(3, Math.round(5 / speed * 60)));
  const o = J(g, `GAME.mut.delivery.placeOrder({ storeId: 1, type: 'delivery', amount: 40, distKm: 5 })`);
  expect(o._congestion).toBeNull();
  expect(o._etaFactor).toBe(1);
});

test('配送：拥堵时预计用时按地图同一倍数变长，且不双计高峰折扣', () => {
  const g = delivGame(true);
  const cg = J(g, 'delivCongestion(214, 1080)');
  expect(cg.congestion).toBeGreaterThan(0.8);          // 晚高峰 + 当天天气
  expect(cg.factor).toBeGreaterThan(1.4);
  /* 与地图面板同一口径：拥堵指数（时段+客流+唯一口径天气）→ 倍数 */
  const mapFactor = J(g, `DynCity.deliveryTimeFactor({ congestion: DynCity.congestionIndex({
    hour: 18, flow: delivFlowRate(), weather: DynCity.wxOfDay(214).weather,
    holiday: SIM.holidayFactor(214) > 1.1 }), prepSpeed: DynCity.wxPrepFactors(214).riderSpeedMul })`);
  expect(cg.factor).toBe(mapFactor);
  const travel = ev(g, 'delivTravelMin(5, 214, 1080)');
  expect(travel).toBe(Math.max(3, Math.round(5 / 25 * 60 * cg.factor / ev(g, 'delivEventSlowdown()'))));
  expect(travel).toBeGreaterThan(Math.round(5 / 25 * 60));            // 比畅通时长
  expect(travel).toBeLessThan(Math.round(5 / (25 * 0.75) * 60 * cg.factor)); // 没再叠高峰 0.75
  expect(ev(g, 'delivTravelMin(5, 214, 180)')).toBeLessThan(travel);  // 凌晨明显更快
});

test('配送：下单预计与骑手实际路段同一把尺子，超时门槛随拥堵一起挪', () => {
  const g = delivGame(true);
  const o = J(g, `GAME.mut.delivery.placeOrder({ storeId: 1, type: 'delivery', amount: 40, distKm: 5 })`);
  const legs = ev(g, 'delivTravelMin(5, 214, 1080) + delivTravelMin(3, 214, 1080)');
  expect(o.etaMin).toBe(o._cookMin + legs + 5);
  expect(o._etaFactor).toBeGreaterThan(1.4);
  expect(o._congestion).toBeGreaterThan(0.8);
  /* 畅通口径的预计明显更短：拥堵真实进了预计，超时判定（eta+10）同口径 */
  const freeEta = o._cookMin + Math.round(5 / 25 * 60) + Math.round(3 / 25 * 60) + 5;
  expect(o.etaMin).toBeGreaterThan(freeEta);
});

test('配送：天气应对给骑手的补贴提速真实进预计用时', () => {
  const g = delivGame(true);
  const r = J(g, `(() => {
    GAME.mut.money.earn(500000, 'v243注资');
    let forDay = null;
    for (let d = 215; d < 340; d++) if (DynCity.wxWarning(d)) { forDay = d; break; }
    if (!forDay) return { forDay: null };
    SIM.day = forDay - 1; GAME.state.time.day = forDay - 1;
    const resp = DynCity.wxRespond('rider', { forDay });
    const cg = delivCongestion(forDay, 1080);
    const noPrep = DynCity.deliveryTimeFactor({ congestion: cg.congestion });
    return { forDay, respOk: resp.ok, factor: cg.factor, noPrep,
             travel: delivTravelMin(5, forDay, 1080) };
  })()`);
  expect(r.forDay).not.toBeNull();
  expect(r.respOk).toBe(true);
  expect(r.factor).toBeLessThan(r.noPrep);   // 安排过骑手补贴，预计倍数真实变小
});

/* ---------- 天气唯一口径 ---------- */
test('天气：wxOfDay 是唯一口径，预警与结账读的都是它', () => {
  const g = delivGame(true);
  const r = J(g, `(() => {
    GAME.mut.money.earn(500000, 'v243注资');
    let forDay = null, warn = null;
    for (let d = 215; d < 340; d++) { warn = DynCity.wxWarning(d); if (warn) { forDay = d; break; } }
    const ofDay = DynCity.wxOfDay(forDay);
    SIM.day = forDay; GAME.state.time.day = forDay;
    const rec = DynCity.wxSettle(forDay);
    return { forDay, warnWx: warn.weather, ofWx: ofDay.weather, ofName: ofDay.name,
             severe: ofDay.severe, recWx: rec && rec.weather,
             forecast: DynCity.wxForecast(forDay, { lat: ofDay.lat }),
             today: DynCity.wxToday().weather, todayOf: DynCity.wxOfDay(forDay).weather };
  })()`);
  expect(r.warnWx).toBe(r.ofWx);        // 提前一天预警 = 当天口径
  expect(r.recWx).toBe(r.ofWx);         // 结账扣的是同一场天气
  expect(r.forecast).toBe(r.ofWx);
  expect(r.severe).toBe(true);
  expect(r.today).toBe(r.todayOf);
});

test('天气：纬度记住后结账不换口径；旧档没有天气状态也能查', () => {
  const g = delivGame(true);
  const r = J(g, `(() => {
    const north = DynCity.wxOfDay(260, { lat: 39.9 });
    const again = DynCity.wxOfDay(260);              // 没带纬度，按记住的城市算
    delete GAME.state.eco.dyn242;                    // 旧档：没有这份状态
    const legacy = DynCity.wxOfDay(260);
    return { north, again, legacy };
  })()`);
  expect(r.again.lat).toBe(39.9);
  expect(r.again.weather).toBe(r.north.weather);
  expect(r.legacy.lat).toBe(23.1);                   // 旧档回退广州纬度，不报错
  expect(D.wxOfDay(260).weather).toBe(D.wxForecast(260, { lat: 23.1 }));
  expect(D.wxOfDay(260).name).toBe(D.WX_NAME[D.wxOfDay(260).weather]);
});

/* ---------- 收购谈判 ---------- */
const STORES = [
  { id: 1, name: '行无疆·上海1店', city: '上海', zone: '交通枢纽', kind: '粉面', rating: 4.4, lat: 31.204, lng: 121.4263, staff: 9, revenue: 11614, profit: 1715, health: 88, status: '营业中' },
  { id: 3, name: '行无疆·广州1店', city: '广州', zone: '写字楼区域', kind: '米线', rating: 4.3, lat: 23.125, lng: 113.319, staff: 15, revenue: 7182, profit: 231, health: 88, status: '营业中' },
  { id: 8, name: '行无疆·广州2店', city: '广州', zone: '交通枢纽', kind: '酒馆', rating: 3.9, lat: 22.989, lng: 113.27, staff: 10, revenue: 6000, profit: -500, health: 55, status: '营业中' },
];
function acqGame(cash = 60000000) {
  const g = createGameWithNewMods();
  runInContext(src('acquire/acquire.js'), g, { filename: 'acquire.js' });
  runInContext(src('brands/brands.js'), g, { filename: 'brands.js' });
  ev(g, 'seedTalent()');
  ev(g, `GAME.state.stores.list = ${JSON.stringify(STORES)};
    GAME.state.stores.total = 68; GAME.state.stores.gz = 8;
    GAME.state.money.cash = ${cash};
    acqState(); rivalState();`);
  return g;
}
function acqTo(g, day) { ev(g, `GAME.state.time.day = ${day}; acqDayTick(${day})`); }

test('收购：创始人性格可读，强硬还价高、底线高，务实让得干脆', () => {
  const g = acqGame();
  const hard = J(g, `acqFounderStyle('yuechen', 100000000, 80000000, 1)`);
  const prag = J(g, `acqFounderStyle('laoguang', 100000000, 80000000, 1)`);
  expect(hard.trait).toBe('强硬');
  expect(prag.trait).toBe('务实');
  expect(hard.rivalCounterC).toBeGreaterThan(prag.rivalCounterC);
  expect(hard.rivalBottomC).toBeGreaterThan(prag.rivalBottomC);
  expect(hard.concede).toBeLessThan(prag.concede);
  expect(hard.styleText).toContain('强硬');
  expect(hard.styleText).toContain('谈判风格');
  /* 品牌清单界面数据带风格 */
  const targets = J(g, 'acqBrandTargets()');
  expect(targets.length).toBeGreaterThan(0);
  expect(targets.every((b) => b.sellerStyle && b.sellerStyle.styleText.includes('谈判风格'))).toBe(true);
});

test('收购：品牌还价真实消费性格——同标的强硬还得高、务实还得低', () => {
  function brandCounter(concede, trait) {
    const g = acqGame();
    acqTo(g, 244);
    const start = J(g, `GAME.mut.acquire.startBrandDeal('diandou')`);
    expect(start.ok).toBe(true);
    expect(start.note).toContain('谈判风格');
    ev(g, `(() => {
      const b = GAME.state.rivals.brands.find(x => x.id === 'diandou');
      b.company = b.company || {};
      b.company.founder = { name: '邓秀兰', trait: '${trait}', concede: ${concede}, alliance: 0.3, priceWar: 0.25, line: '' };
      GAME.state.rivals.brands = GAME.state.rivals.brands.filter(x => x.id === 'diandou'); // 关竞价截胡
    })()`);
    const floor = ev(g, `acqSellerFloorC(acqDealById('${start.dealId}'), acqDealTarget(acqDealById('${start.dealId}')))`);
    const offer = Math.round(floor * 0.8);
    const r = J(g, `GAME.mut.acquire.makeOffer('${start.dealId}', ${offer})`);
    const bottom = ev(g, `acqDealById('${start.dealId}').sellerBottomC`);
    const view = J(g, `acqDealView('${start.dealId}')`);
    return { r, bottom, viewStyle: view.sellerStyle };
  }
  const hard = brandCounter(0.25, '强硬');
  const prag = brandCounter(0.65, '务实');
  expect(hard.r.reply).toBe('counter');
  expect(prag.r.reply).toBe('counter');
  expect(hard.r.counterC).toBeGreaterThan(prag.r.counterC);   // 强硬让步慢
  expect(hard.bottom).toBeGreaterThan(prag.bottom);           // 强硬底线高
  expect(hard.r.sellerStyle.trait).toBe('强硬');
  expect(hard.r.note).toContain('邓秀兰');
  expect(hard.viewStyle.styleText).toContain('谈判风格');
});

test('收购：单店独立标的风格按成因说，数值口径不变', () => {
  const g = acqGame();
  ev(g, 'if (GAME.state.rivals) GAME.state.rivals.brands = []'); // 关竞价
  const t = J(g, `(function(){ var t = acqState().market[0];
    return { id: t.id, askC: t.askC, reason: t.reason }; })()`);
  const offer = Math.round(t.askC * 0.8);
  const r = J(g, `GAME.mut.acquire.makeOffer('${t.id}', ${offer})`);
  expect(r.ok).toBe(true);
  expect(r.sellerStyle.brandId).toBeNull();          // 不编造创始人性格
  expect(r.sellerStyle.concede).toBeNull();
  expect(r.sellerStyle.styleText).toContain('卖方谈判风格');
  if (r.reply === 'counter') {
    const bottom = ev(g, `acqDealById('${r.dealId}').sellerBottomC`);
    const expectBottom = ev(g, `acqRoundYuanC(acqSellerFloorC(acqDealById('${r.dealId}'),
      acqDealTarget(acqDealById('${r.dealId}'))) * (ACQ_PARAMS.negoBottomRate['${t.reason}'] || 0.85))`);
    expect(bottom).toBe(expectBottom);               // 底线仍是成因口径
    expect(r.counterC).toBeGreaterThanOrEqual(bottom);
    expect(r.counterC).toBeLessThan(t.askC);
  }
});

test('收购：对手上门加价速度看创始人性格，界面能看出风格', () => {
  function inboundCounter(concede, trait) {
    const g = acqGame(100000);                        // 现金紧，触发上门
    acqTo(g, 244);
    const x = J(g, 'acqState().inbound[0]');
    expect(x).toBeTruthy();
    ev(g, `(() => {
      const b = GAME.state.rivals.brands.find(v => v.id === '${x.fromBrandId}');
      b.company = b.company || {};
      b.company.founder = { name: b.company.founder ? b.company.founder.name : '对方老板',
        trait: '${trait}', concede: ${concede}, alliance: 0.5, priceWar: 0.5, line: '' };
    })()`);
    const list = J(g, 'acqInboundList()');
    const r = J(g, `GAME.mut.acquire.respondInbound('${x.id}', 'counter', ${x.ceilingC})`);
    return { x, list, r };
  }
  const hard = inboundCounter(0.25, '强硬');
  const prag = inboundCounter(0.65, '务实');
  expect(hard.r.reply).toBe('counter');
  expect(prag.r.reply).toBe('counter');
  expect(prag.r.amtC).toBeGreaterThan(hard.r.amtC);   // 务实加价干脆，强硬只挪一点
  expect(hard.r.amtC).toBeGreaterThan(hard.x.amtC);
  expect(hard.r.amtC).toBeLessThanOrEqual(hard.x.ceilingC);
  expect(hard.r.buyerStyle.trait).toBe('强硬');
  expect(hard.r.note).toContain('强硬');
  expect(hard.list[0].buyerStyle.styleText).toContain('谈判风格');
});

test('收购：旧档交易与上门意向没留风格时现算，不报错', () => {
  const g = acqGame(100000);
  acqTo(g, 244);
  const r = J(g, `(() => {
    const x = acqState().inbound[0];
    delete x.buyerStyle;                               // 旧档形状
    const list = acqInboundList();
    acqState().inbound.push({ id: 'old1', fromBrandId: 'laoguang', targetKind: 'store',
      amtC: 50000000, day: 200, state: '待回应' });
    const list2 = acqInboundList();
    return { style: list[0] && list[0].buyerStyle,
             oldStyle: (list2.find(v => v.id === 'old1') || {}).buyerStyle };
  })()`);
  expect(r.style.styleText).toContain('谈判风格');
  expect(r.oldStyle.trait).toBe('务实');
});
