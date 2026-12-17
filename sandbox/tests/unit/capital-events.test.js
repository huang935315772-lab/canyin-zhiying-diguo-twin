/* 资本市场事件口（v2.9）· capital-events.test.js
 * 依据：CAPITAL-DESIGN.md §6.1（冲击幅度表 ±3%–±15%）/ §8.1（状态机与行业周期）/
 * §8.2（风险事件表：暴雷 −50%、市场暴跌单日 >5%）/ §10（业绩预告 ±50%）。
 * 口径定案（任务书 §二）：
 * - 财报利好：净利润同比 > +50% 或由亏转盈（暴雷 −50% 对称），次一交易日
 *   shock ∈ finGood [0.05, 0.10]，种子分片取流；新闻复用发布句式加利好表述。
 * - 行业动向：餐饮周期档位切换当日，4 只餐饮对手股 shock ∈ news（繁荣取正、
 *   寒冬取负），切入平稳只发新闻不加冲击；冷却 10 个交易日。
 * - 信贷松紧：银行 quota < −0.2 占比跨过 50% 翻转时只发新闻，不加冲击。
 * - 大盘暴跌：沪深300 单日跌幅 >5% 只发新闻，不新增公式；冷却 5 个交易日。
 * - 叠加：同标的同日多源冲击取和（_capAddShock），再与当日收益相加、受涨跌停钳制。
 * 种子固定（SIM 缺席时 capSeed 用 seedBase），2026Q4 无利好/无暴雷、
 * 2027Q2 美庭家居（603402.SH）由亏转盈、2027Q3 粤陈记/丰禾暴雷，均为确定性读数。
 */
import { test, expect, beforeEach } from 'vitest';
import { createGameWithNewMods } from './newmods-harness.js';
import { ev } from './harness.js';

let g;
beforeEach(() => {
  g = createGameWithNewMods();
  ev(g, 'capState()'); // 首触即在开局第 214 天种子（与实机一致；否则懒种子会以首次推进日为 seedDay）
});

function advanceTo(day) {
  ev(g, `GAME.state.time.day = ${day}`);
  ev(g, 'capTick()');
}
/* 某季首日后第 10 个交易日（财报发布日，稿 §9.3） */
function pubDay(year, month0, date) {
  return ev(g, `(function(){
    var d = 214;
    while (true) {
      var dt = capDate(d);
      if (dt.getFullYear() === ${year} && dt.getMonth() === ${month0} && dt.getDate() === ${date}) break;
      d++;
      if (d > 3000) return -1;
    }
    return capAddTradingDays(d, 10);
  })()`);
}
function publishOn(pub) {
  ev(g, `GAME.state.time.day = ${pub}`);
  ev(g, `capFinPublishDue(capState(), ${pub})`);
}
function finShockOf(sym) {
  return ev(g, `JSON.parse(JSON.stringify(capState().inst['${sym}'].finShock || null))`);
}
function newsHas(text, day) {
  return ev(g, `capState().marketNews.some(function(n){
    return n.text.indexOf('${text}') >= 0${day == null ? '' : ` && n.day === ${day}`};
  })`);
}
/* 餐饮周期桩：250 前平稳（+0%）、250–261 繁荣（+12%）、262–291 寒冬（−12%）、292 起回归平稳（+1.1%） */
function stubCityMarket() {
  ev(g, `cityMarketDay = function(day){ return day < 250 ? 100 : (day < 262 ? 112 : (day < 292 ? 88 : 89)); }`);
}

/* ================= 财报利好（对称侧） ================= */

test('财报利好·扭亏为盈：2027Q2 美庭家居冲击 ∈ finGood [0.05, 0.10]，次一交易日、新闻留痕', () => {
  const pub = pubDay(2027, 6, 1);
  expect(pub).toBeGreaterThan(214);
  publishOn(pub);
  const shock = finShockOf('603402.SH');
  expect(shock).not.toBe(null);
  expect(shock.day).toBe(ev(g, `capNextTradingDay(${pub})`));
  expect(shock.ret).toBeGreaterThanOrEqual(0.05);
  expect(shock.ret).toBeLessThanOrEqual(0.10);
  /* 与种子分片流逐位一致：band[0] + rng(sym+'good'+day) * (band[1]-band[0])，读表验证 */
  const expected = ev(g, `(function(){ var b = CAP_PARAMS.shockBands.finGood; return b[0] + _capRng(capSeed() + _capHash('603402.SH' + 'good' + ${pub}))() * (b[1] - b[0]); })()`);
  expect(shock.ret).toBe(expected);
  expect(newsHas('美庭家居')).toBe(true);
  expect(newsHas('扭亏为盈')).toBe(true);
  /* 同季无利好/无暴雷的对照：粤陈记不写冲击 */
  expect(finShockOf('603901.SH')).toBe(null);
});

test('财报利好·同比大幅增长分支：上年同期净利减半后，+50% 阈值触发利好', () => {
  const pub = pubDay(2027, 6, 1);
  /* 把江南春酒业已发布的上年同期（2026Q2）净利改成当季净利的一半，触发增长分支 */
  const f = JSON.parse(ev(g, `(function(){
    var st = capState(), inst = st.inst['600101.SH'];
    var cur = capFinQuarter(st, inst, 2027, 2);
    var prev = null;
    inst.fin.quarters.forEach(function(q){ if (q.year === 2026 && q.q === 2) prev = q; });
    prev.netC = Math.floor(cur.netC / 2);
    return JSON.stringify({ bad: cur.bad, netC: cur.netC });
  })()`));
  expect(f.bad).toBe(false);
  publishOn(pub);
  const shock = finShockOf('600101.SH');
  expect(shock).not.toBe(null);
  expect(shock.day).toBe(ev(g, `capNextTradingDay(${pub})`));
  expect(shock.ret).toBeGreaterThanOrEqual(0.05);
  expect(shock.ret).toBeLessThanOrEqual(0.10);
  expect(newsHas('江南春酒业')).toBe(true);
  expect(newsHas('同比大幅增长')).toBe(true);
});

test('财报暴雷改读 shockBands.finBad 表：数值与旧字面量逐位一致，冲击 ∈ [−0.15, −0.08]', () => {
  const pub = pubDay(2027, 9, 1);
  publishOn(pub);
  for (const sym of ['603901.SH', '600701.SH']) {
    const shock = finShockOf(sym);
    expect(shock).not.toBe(null);
    expect(shock.day).toBe(ev(g, `capNextTradingDay(${pub})`));
    expect(shock.ret).toBeGreaterThanOrEqual(-0.15);
    expect(shock.ret).toBeLessThanOrEqual(-0.08);
    const expected = ev(g, `(function(){ var b = CAP_PARAMS.shockBands.finBad; return b[0] + _capRng(capSeed() + _capHash('${sym}' + 'bad' + ${pub}))() * (b[1] - b[0]); })()`);
    expect(shock.ret).toBe(expected);
  }
  expect(newsHas('粤陈记')).toBe(true);
  expect(newsHas('大幅下滑')).toBe(true);
});

/* ================= 叠加规则与涨跌停钳制 ================= */

test('叠加规则：同标的同日多源冲击取和，不同目标日替换、不静默覆盖', () => {
  const r = JSON.parse(ev(g, `(function(){
    var st = capState(), inst = st.inst['603901.SH'];
    delete inst.finShock;
    _capAddShock(inst, 300, 0.02);
    _capAddShock(inst, 300, -0.005);
    var a = JSON.parse(JSON.stringify(inst.finShock));
    _capAddShock(inst, 301, 0.04);
    var b = JSON.parse(JSON.stringify(inst.finShock));
    return JSON.stringify({ a: a, b: b });
  })()`));
  expect(r.a).toEqual({ day: 300, ret: 0.015 });
  expect(r.b).toEqual({ day: 301, ret: 0.04 });
});

test('冲击受涨跌停钳制：±50% 冲击下主板收在 ±10%、ST 收在 +5%', () => {
  const r = JSON.parse(ev(g, `(function(){
    var st = capState();
    function ratio(sym, shockRet) {
      var inst = st.inst[sym], prev = inst.lastCloseC;
      inst.finShock = { day: 300, ret: shockRet };
      var b = _capGenStockBar(st, inst, 300, prev);
      delete inst.finShock;
      return b.c / prev;
    }
    return JSON.stringify({
      up: ratio('603901.SH', 0.5),
      dn: ratio('603901.SH', -0.5),
      stUp: ratio('600701.SH', 0.5),
    });
  })()`));
  expect(r.up).toBeCloseTo(1.10, 2);
  expect(r.dn).toBeCloseTo(0.90, 2);
  expect(r.stUp).toBeCloseTo(1.05, 2);
});

/* ================= 行业动向 ================= */

test('行业动向：繁荣切换当日 4 只餐饮股取正冲击、寒冬取负，切入平稳只发新闻', () => {
  stubCityMarket();
  advanceTo(250);
  const next250 = ev(g, 'capNextTradingDay(250)');
  for (const sym of ['603901.SH', '002902.SZ', '603902.SH', '002903.SZ']) {
    const shock = finShockOf(sym);
    expect(shock).not.toBe(null);
    expect(shock.day).toBe(next250);
    expect(shock.ret).toBeGreaterThan(0);
    expect(shock.ret).toBeLessThanOrEqual(0.03);
  }
  const expectedWarm = ev(g, `_capRng(capSeed() + _capHash('603901.SH' + '|evt-ind|' + 250))() * 0.03`);
  expect(finShockOf('603901.SH').ret).toBe(expectedWarm);
  expect(newsHas('转暖', 250)).toBe(true);

  advanceTo(262);
  const next262 = ev(g, 'capNextTradingDay(262)');
  const cold = finShockOf('603901.SH');
  expect(cold.day).toBe(next262);
  expect(cold.ret).toBeGreaterThanOrEqual(-0.03);
  expect(cold.ret).toBeLessThan(0);
  const expectedCold = ev(g, `-0.03 + _capRng(capSeed() + _capHash('603901.SH' + '|evt-ind|' + 262))() * 0.03`);
  expect(cold.ret).toBe(expectedCold);
  expect(newsHas('转冷', 262)).toBe(true);

  /* 切入平稳：新闻有、冲击不写（旧冲击仍停留在 263，不被改写） */
  advanceTo(292);
  expect(newsHas('回归平稳', 292)).toBe(true);
  expect(finShockOf('603901.SH').day).toBe(next262);
});

test('行业动向冷却：档位切换在冷却期内不重复触发', () => {
  const r = JSON.parse(ev(g, `(function(){
    var st = capState();
    function countInd() { return st.marketNews.filter(function(n){
      return n.text.indexOf('转暖') >= 0 || n.text.indexOf('转冷') >= 0 || n.text.indexOf('回归平稳') >= 0;
    }).length; }
    st._evtPrevCycle = '平稳'; st.industryCycle = '繁荣'; st._evtLast = { industry: 250 };
    capEventDaily(st, 255); // 距上次 5 天 < 10 天冷却
    var firedCool = countInd() > 0;
    st._evtPrevCycle = '寒冬'; st.industryCycle = '繁荣';
    capEventDaily(st, 261); // 距上次 11 天 ≥ 10 天冷却
    var firedAfter = countInd() > 0;
    return JSON.stringify({ firedCool: firedCool, firedAfter: firedAfter });
  })()`));
  expect(r.firedCool).toBe(false);
  expect(r.firedAfter).toBe(true);
});

/* ================= 信贷松紧（只新闻、不加冲击） ================= */

test('信贷松紧：银行收紧占比跨过 50% 翻转时发新闻，冲击通道不动', () => {
  ev(g, `GAME.state.bank = { bankState: { b1: { quota: 0.5 }, b2: { quota: 0.5 }, b3: { quota: 0.5 } } };`);
  const shocksBefore = ev(g, `(function(){
    var m = {};
    Object.keys(capState().inst).forEach(function(s){ if (capState().inst[s].finShock) m[s] = capState().inst[s].finShock; });
    return JSON.stringify(m);
  })()`);
  advanceTo(215); // 首次见银行态：只记录、不发新闻
  expect(newsHas('信贷')).toBe(false);
  ev(g, `GAME.state.bank.bankState.b1.quota = -0.5; GAME.state.bank.bankState.b2.quota = -0.5;`);
  advanceTo(218); // 周一（216/217 为周末休市）：2/3 收紧，翻转
  expect(newsHas('收紧信贷额度', 218)).toBe(true);
  advanceTo(228); // 仍收紧：无翻转、无新新闻（仍只有 218 那一条）
  expect(ev(g, `capState().marketNews.filter(function(n){ return n.text.indexOf('信贷') >= 0; }).length`)).toBe(1);
  ev(g, `GAME.state.bank.bankState.b1.quota = 0.5; GAME.state.bank.bankState.b2.quota = 0.5;`);
  advanceTo(229); // 回落翻转（距上次 11 天 ≥ 10 天冷却）
  expect(newsHas('有所松动', 229)).toBe(true);
  const shocksAfter = ev(g, `(function(){
    var m = {};
    Object.keys(capState().inst).forEach(function(s){ if (capState().inst[s].finShock) m[s] = capState().inst[s].finShock; });
    return JSON.stringify(m);
  })()`);
  expect(shocksAfter).toBe(shocksBefore);
});

/* ================= 大盘暴跌（只新闻、不新增公式） ================= */

test('大盘暴跌：沪深300 单日跌幅 >5% 发新闻，冷却期内不重复、−4% 不触发', () => {
  const r = JSON.parse(ev(g, `(function(){
    var st = capState();
    var orig = capIndexReturn;
    function countDrop() { return st.marketNews.filter(function(n){ return n.text.indexOf('单日大跌') >= 0; }).length; }
    GAME.state.time.day = 230;
    capIndexReturn = function(){ return -0.061; };
    capEventDaily(st, 230);
    var fired230 = countDrop() === 1;
    capEventDaily(st, 231); // 冷却期内
    var count231 = countDrop();
    capEventDaily(st, 236); // 冷却期外（6 天 ≥ 5 天）
    var count236 = countDrop();
    capIndexReturn = function(){ return -0.04; };
    capEventDaily(st, 250);
    var countNoFire = countDrop();
    capIndexReturn = orig;
    return JSON.stringify({ fired230: fired230, count231: count231, count236: count236, countNoFire: countNoFire });
  })()`));
  expect(r.fired230).toBe(true);
  expect(r.count231).toBe(1);
  expect(r.count236).toBe(2);
  expect(r.countNoFire).toBe(2);
});

/* ================= 不变量 5 与确定性 ================= */

test('不变量 5：股价变动（含事件冲击）后现金三桶逐分不变', () => {
  stubCityMarket();
  ev(g, `(function(){
    capBankSecTransfer('in', 5000000);
    var po = capPlaceOrder('founder', '603901.SH', 'buy', 100, {});
    if (po.ok) capProcessOrders();
  })()`);
  advanceTo(215); // 交收落定
  const snap = () => ev(g, `JSON.stringify([capState().accounts.founder.sec, capState().accounts.corp.sec, capState().accounts.founder.bankC, GAME.state.money.cash])`);
  const before = snap();
  const closeBefore = ev(g, `capState().inst['603901.SH'].lastCloseC`);
  advanceTo(262); // 期间行业事件（250 转暖、262 转冷）+ 日线波动
  expect(snap()).toBe(before);
  const closeAfter = ev(g, `capState().inst['603901.SH'].lastCloseC`);
  expect(closeAfter).not.toBe(closeBefore); // 价格确实动了，现金没动
  expect(ev(g, `capState().marketNews.length`)).toBeLessThanOrEqual(120);
});

test('确定性：快进与逐日同一天结果一致（日线环形、新闻文本、冲击、状态线）', () => {
  const gA = createGameWithNewMods();
  const gB = createGameWithNewMods();
  ev(gA, 'capState()'); // 两局都在 214 天种子，再分两路推进
  ev(gB, 'capState()');
  const stub = `cityMarketDay = function(day){ return day < 250 ? 100 : (day < 262 ? 112 : (day < 292 ? 88 : 89)); }`;
  ev(gA, stub);
  ev(gB, stub);
  for (let d = 215; d <= 262; d++) {
    ev(gA, `GAME.state.time.day = ${d}`);
    ev(gA, 'capTick()');
  }
  ev(gB, 'GAME.state.time.day = 262');
  ev(gB, 'capTick()');
  const snapOf = (gg) => ev(gg, `(function(){
    var st = capState();
    var shocks = {};
    Object.keys(st.inst).forEach(function(s){ if (st.inst[s].finShock) shocks[s] = st.inst[s].finShock; });
    return JSON.stringify({
      bars: st.bars,
      news: st.marketNews.map(function(n){ return n.text + '|' + n.sym; }),
      cyc: st.industryCycle,
      tl: st.regime.timeline,
      shocks: shocks,
    });
  })()`);
  expect(snapOf(gB)).toBe(snapOf(gA));
});

test('同种子同日重算一致：重建游戏推进到同一天，冲击与新闻逐位相同', () => {
  stubCityMarket();
  advanceTo(262);
  const snap1 = ev(g, `(function(){
    var st = capState();
    var shocks = {};
    Object.keys(st.inst).forEach(function(s){ if (st.inst[s].finShock) shocks[s] = st.inst[s].finShock; });
    return JSON.stringify({ news: st.marketNews.map(function(n){ return n.text; }), shocks: shocks, bars: st.bars });
  })()`);
  const g2 = createGameWithNewMods();
  ev(g2, 'capState()'); // 同在 214 天种子
  ev(g2, `cityMarketDay = function(day){ return day < 250 ? 100 : (day < 262 ? 112 : (day < 292 ? 88 : 89)); }`);
  ev(g2, 'GAME.state.time.day = 262');
  ev(g2, 'capTick()');
  const snap2 = ev(g2, `(function(){
    var st = capState();
    var shocks = {};
    Object.keys(st.inst).forEach(function(s){ if (st.inst[s].finShock) shocks[s] = st.inst[s].finShock; });
    return JSON.stringify({ news: st.marketNews.map(function(n){ return n.text; }), shocks: shocks, bars: st.bars });
  })()`);
  expect(snap2).toBe(snap1);
});
