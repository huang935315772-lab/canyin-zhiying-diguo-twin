/* v2.43 资本深化：上市后市值管理预备三件（投资者关系/股权激励/并购基金）。
 * 公司尚未上市，全部为上市后做准备；真钱真账、开局零变化、旧档补齐。 */
import { test, expect } from 'vitest';
import { createGameWithNewMods } from './newmods-harness.js';
import { ev } from './harness.js';

const cash = g => ev(g, 'GAME.state.money.cash');
const J = (g, code) => ev(g, `JSON.parse(JSON.stringify(${code}))`);
function advance(g, days) {
  ev(g, `GAME.state.time.day += ${days}; capPrepDaily(capState(), capDay());`);
}
function topCash(g) { ev(g, 'GAME.mut.money.borrowOp385(20000000);'); return g; }
function firstCoreEmp(g) {
  return J(g, `(function(){ seedTalent(); var e = GAME.state.employees.list[0];
    return { id: e.id, name: e.name, pos: e.pos, level: e.level }; })()`);
}

test('开局零变化：关注度/期权池/基金全零，现金与持股与 v2.42 一致，入口齐全', () => {
  const g = createGameWithNewMods();
  expect(cash(g)).toBe(12665700);
  const ov = J(g, 'GAME.sel.capListingPrepOverview()');
  expect(ov.ir.attention).toBe(0);
  expect(ov.ir.spentC).toBe(0);
  expect(ov.esop.poolPct).toBe(0);
  expect(ov.esop.grants.length).toBe(0);
  expect(ov.esop.breakdown).toMatchObject({ founderPct: 78, familyPct: 0, platformPct: 12, investorPct: 10, optionPoolPct: 0, employeePct: 0, totalPct: 100 });
  expect(ov.mafund.fund).toBe(null);
  expect(cash(g)).toBe(12665700); // 看一遍总览不花钱
  for (const fn of ['irStart', 'esopSetupPool', 'esopGrant', 'esopExercise', 'esopReclaimLeavers',
    'mafundSetup', 'mafundScreen', 'mafundInvest', 'mafundExit', 'mafundDistribute', 'mafundLiquidate']) {
    expect(ev(g, `typeof GAME.mut.capital.${fn}`)).toBe('function');
  }
  // 没做过投资者关系时，定价区间不带任何抬升
  ev(g, `capState().ipo = { stage: '定价', board: 'SH' };
    GAME.state.valuation = { reports: [{ synth: { lowC: 200000000000, midC: 250000000000, highC: 300000000000 },
      bridge: { equityC: 250000000000 }, dateLabel: '2026年11月' }] };`);
  const pr = J(g, 'GAME.sel.capIpoPricing()');
  expect(pr.irAttention).toBe(0);
  expect(pr.irAdjPct).toBe(0);
  expect(pr.lowC).toBe(20000);
});

test('投资者关系真扣钱耗时：办完才涨关注度，抬定价区间、压基金费率，久不维护会凉', () => {
  const g = createGameWithNewMods();
  ev(g, `capState().ipo = { stage: '定价', board: 'SH' };
    GAME.state.valuation = { reports: [{ synth: { lowC: 200000000000, midC: 250000000000, highC: 300000000000 },
      bridge: { equityC: 250000000000 }, dateLabel: '2026年11月' }] };`);
  const before = cash(g);
  const r = J(g, `GAME.mut.capital.irStart('roadshow')`);
  expect(r.ok).toBe(true);
  expect(cash(g)).toBe(before - 120000); // 路演真扣 ¥12 万
  expect(ev(g, 'GAME.sel.capIrOverview().attention')).toBe(0); // 没办完不涨
  const dup = J(g, `GAME.mut.capital.irStart('roadshow')`);
  expect(dup.ok).toBe(false);
  expect(cash(g)).toBe(before - 120000); // 重复安排不重复扣钱
  ev(g, 'GAME.state.time.day += 14; capTick();'); // 走日推进钩子
  const ir = J(g, 'GAME.sel.capIrOverview()');
  expect(ir.attention).toBe(18);
  expect(ir.spentC).toBe(12000000);
  expect(ir.terms.pricingAdjPct).toBe(0.9);
  expect(ir.terms.feeDiscountPct).toBe(0.09);
  expect(ir.terms.spreadAdjBps).toBe(-9);
  const pr = J(g, 'GAME.sel.capIpoPricing()');
  expect(pr.irAdjPct).toBe(0.9);
  const regimeAdj = pr.regime === '牛市' ? 0.10 : pr.regime === '熊市' ? -0.15 : 0;
  expect(pr.lowC).toBe(Math.max(100, Math.round(20000 * (1 + 0.009 + regimeAdj))));
  expect(cash(g)).toBe(before - 120000); // 定价区间抬了，现金没有凭空增加
  advance(g, 30);
  expect(ev(g, 'GAME.sel.capIrOverview().attention')).toBe(15); // 30 天不维护凉 3 点
  ev(g, 'GAME.mut.money.borrowOp385(20000000);');
  const fund = J(g, `GAME.mut.capital.mafundSetup('jianghai', 10000000, 30)`);
  expect(fund.ok).toBe(true);
  expect(fund.feePct).toBe(1.925); // 关注度 15 把管理费从 2% 压到 1.925%，签约锁定
});

test('投资者关系现金不足拒绝：不扣钱、不留进行中记录', () => {
  const g = createGameWithNewMods();
  ev(g, 'GAME.state.money.cash = 100000;');
  const r = J(g, `GAME.mut.capital.irStart('roadshow')`);
  expect(r.ok).toBe(false);
  expect(r.reason).toContain('公司现金不足');
  expect(cash(g)).toBe(100000);
  expect(ev(g, 'GAME.sel.capIrOverview().activities.length')).toBe(0);
  expect(J(g, `GAME.mut.capital.irStart('nope')`).ok).toBe(false);
});

test('期权池设立等比稀释：创始人与家族同口径，总和恒 100，不双计', () => {
  const g = topCash(createGameWithNewMods());
  ev(g, 'capState().equityStruct.founderPct = 68; capState().equityStruct.familyPct = 10;');
  const before = cash(g);
  const r = J(g, 'GAME.mut.capital.esopSetupPool(10)');
  expect(r.ok).toBe(true);
  expect(cash(g)).toBe(before - 80000); // 设立手续真扣
  expect(r.founderBefore).toBe(68);
  expect(r.founderPct).toBe(61.2);
  expect(r.familyPct).toBe(9);
  expect(r.breakdown).toMatchObject({ platformPct: 10.8, investorPct: 9, optionPoolPct: 10, employeePct: 0, totalPct: 100 });
  const emp = firstCoreEmp(g);
  const grant = J(g, `GAME.mut.capital.esopGrant(${emp.id}, 0.5)`);
  expect(grant.ok).toBe(true);
  expect(grant.grant.empName).toBe(emp.name); // 花名册真实人
  expect(grant.availablePct).toBe(9.5);
  expect(J(g, `GAME.mut.capital.esopGrant(${emp.id}, 0.5)`).ok).toBe(false); // 同一人不重复授
  expect(J(g, `GAME.mut.capital.esopGrant(999999, 0.5)`).ok).toBe(false); // 花名册没这人
  const emp2 = J(g, 'GAME.state.employees.list[1].id');
  expect(J(g, `GAME.mut.capital.esopGrant(${emp2}, 3)`).ok).toBe(true);
  expect(ev(g, 'GAME.sel.capEsopOverview().availablePct')).toBe(6.5);
});

test('归属与行权真账：悬崖前不能行权，行权款进公司现金，份额池转员工不二次稀释', () => {
  const g = topCash(createGameWithNewMods());
  ev(g, 'GAME.mut.capital.esopSetupPool(8);');
  const emp = firstCoreEmp(g);
  const grant = J(g, `GAME.mut.capital.esopGrant(${emp.id}, 0.5, { vestMonths: 1, cliffMonths: 0, strikeC: 100 })`);
  expect(grant.ok).toBe(true);
  expect(grant.grant.shares).toBe(54348); // 0.5% × 完全稀释股本
  expect(J(g, `GAME.mut.capital.esopExercise('${grant.grant.id}')`).ok).toBe(false); // 还没归属
  advance(g, 31);
  const before = cash(g);
  const ex = J(g, `GAME.mut.capital.esopExercise('${grant.grant.id}')`);
  expect(ex.ok).toBe(true);
  expect(ex.paidYuan).toBe(54348);
  expect(cash(g)).toBe(before + 54348); // 行权款真进公司现金
  expect(ex.employeePct).toBe(0.5);
  expect(ex.optionPoolPct).toBe(7.5);
  expect(ev(g, 'GAME.sel.capEsopOverview().breakdown.totalPct')).toBe(100);
  expect(ev(g, 'GAME.sel.capEsopOverview().breakdown.founderPct')).toBe(71.76); // 行权不再稀释创始人
  expect(J(g, `GAME.mut.capital.esopExercise('${grant.grant.id}')`).ok).toBe(false); // 不重复结算
  expect(cash(g)).toBe(before + 54348);
});

test('离职回收：未归属收回池里，已归属留 90 天行权窗，过期再收回', () => {
  const g = topCash(createGameWithNewMods());
  ev(g, 'GAME.mut.capital.esopSetupPool(10);');
  const empA = firstCoreEmp(g);
  const grantA = J(g, `GAME.mut.capital.esopGrant(${empA.id}, 1)`); // 4 年归属、1 年悬崖
  ev(g, `GAME.state.employees.list = GAME.state.employees.list.filter(function (e) { return e.id !== ${empA.id}; });`);
  const rec = J(g, 'GAME.mut.capital.esopReclaimLeavers()');
  expect(rec.reclaimed.length).toBe(1);
  expect(rec.reclaimed[0].forfeitedShares).toBe(grantA.grant.shares); // 未归属全收回
  expect(rec.availablePct).toBe(10); // 池子恢复可授
  const empB = J(g, `(function(){ var e = GAME.state.employees.list[0]; return { id: e.id, name: e.name }; })()`);
  const grantB = J(g, `GAME.mut.capital.esopGrant(${empB.id}, 1, { vestMonths: 1, cliffMonths: 0, strikeC: 100 })`);
  advance(g, 31); // 已全部归属
  ev(g, `GAME.state.employees.list = GAME.state.employees.list.filter(function (e) { return e.id !== ${empB.id}; });`);
  const recB = J(g, 'GAME.mut.capital.esopReclaimLeavers()');
  expect(recB.reclaimed[0].forfeitedShares).toBe(0); // 已归属不收回，留行权窗
  const before = cash(g);
  const ex = J(g, `GAME.mut.capital.esopExercise('${grantB.grant.id}')`);
  expect(ex.ok).toBe(true); // 窗内还能行权
  expect(cash(g)).toBe(before + ex.paidYuan);
  const empC = J(g, `(function(){ var e = GAME.state.employees.list[0]; return { id: e.id, name: e.name }; })()`);
  const grantC = J(g, `GAME.mut.capital.esopGrant(${empC.id}, 1, { vestMonths: 1, cliffMonths: 0, strikeC: 100 })`);
  advance(g, 31);
  ev(g, `GAME.state.employees.list = GAME.state.employees.list.filter(function (e) { return e.id !== ${empC.id}; });`);
  ev(g, 'GAME.mut.capital.esopReclaimLeavers();');
  advance(g, 91); // 行权窗过期，日推进自动收回
  const ov = J(g, 'GAME.sel.capEsopOverview()');
  const gc = ov.grants.find(x => x.id === grantC.grant.id);
  expect(gc.status).toBe('已了结');
  expect(gc.forfeitedShares).toBe(grantC.grant.shares);
  expect(J(g, `GAME.mut.capital.esopExercise('${grantC.grant.id}')`).ok).toBe(false);
});

test('设了期权池再注资：其余持股方等比稀释，总和仍是 100', () => {
  const g = createGameWithNewMods();
  ev(g, 'GAME.mut.money.borrowOp385(5000000); GAME.mut.capital.esopSetupPool(10);');
  expect(ev(g, 'capState().equityStruct.founderPct')).toBe(70.2);
  const r = J(g, `GAME.mut.capital.transfer('inject', 100000000, {})`); // 注资 ¥100 万
  expect(r.ok).toBe(true);
  const bd = J(g, 'GAME.sel.capEsopOverview().breakdown');
  expect(bd.totalPct).toBe(100);
  expect(bd.optionPoolPct).toBeLessThan(10);
  expect(bd.optionPoolPct).toBeGreaterThan(9);
});

test('并购基金合设真账：我们出资扣公司现金，外部出资不进公司；筛选与投资花基金的钱', () => {
  const g = topCash(createGameWithNewMods());
  const before = cash(g);
  expect(J(g, `GAME.mut.capital.mafundSetup('mingzhou', 10000000, 30)`).ok).toBe(false); // 关注度不够
  expect(cash(g)).toBe(before);
  const r = J(g, `GAME.mut.capital.mafundSetup('jianghai', 10000000, 30)`);
  expect(r.ok).toBe(true);
  expect(r.ourYuan).toBe(3000000);
  expect(cash(g)).toBe(before - 3000000 - 50000); // 出资 + 设立费，外部 ¥700 万没进公司
  expect(r.fund.cashC).toBe(1000000000);
  expect(r.fund.extContribC).toBe(700000000);
  expect(r.feePct).toBe(2);
  expect(J(g, `GAME.mut.capital.mafundInvest('aofeng', 2000000)`).ok).toBe(false); // 没摸底不能投
  const cashBeforeScreen = cash(g);
  const sc = J(g, 'GAME.mut.capital.mafundScreen()');
  expect(sc.ok).toBe(true);
  expect(cash(g)).toBe(cashBeforeScreen); // 筛选费从基金现金出
  expect(ev(g, 'GAME.sel.capMafundOverview().fund.cashC')).toBe(1000000000 - 6000000);
  advance(g, 7);
  expect(ev(g, 'GAME.sel.capMafundOverview().fund.screened')).toBe(true);
  const inv = J(g, `GAME.mut.capital.mafundInvest('aofeng', 2000000)`);
  expect(inv.ok).toBe(true);
  expect(cash(g)).toBe(cashBeforeScreen); // 投出的是基金的钱，不重复扣公司现金
  expect(inv.fundCashC).toBe(1000000000 - 6000000 - 200000000);
  expect(J(g, `GAME.mut.capital.mafundInvest('aofeng', 4000000)`).ok).toBe(false); // 超过要价剩余
});

test('基金赚钱瀑布分成：管理费按季扣，退出回笼，清算分回多于出资', () => {
  const g = topCash(createGameWithNewMods());
  ev(g, `GAME.mut.capital.mafundSetup('jianghai', 10000000, 30); GAME.mut.capital.mafundScreen();`);
  advance(g, 7);
  const inv = J(g, `GAME.mut.capital.mafundInvest('aofeng', 5200000)`); // 年化约 18%
  expect(inv.ok).toBe(true);
  advance(g, 90); // 一季：管理费 ¥5 万 + 标的分红进基金
  const mid = J(g, 'GAME.sel.capMafundOverview()');
  expect(mid.fund.feePaidC).toBe(5000000);
  expect(mid.fund.holdings[0].profitC).toBeGreaterThan(0);
  expect(mid.fund.holdings[0].distributionsC).toBeGreaterThan(0);
  const exit = J(g, `GAME.mut.capital.mafundExit('${inv.holding.id}')`);
  expect(exit.ok).toBe(true);
  expect(exit.pnlC).toBeGreaterThan(0);
  const beforeLiq = cash(g);
  const liq = J(g, 'GAME.mut.capital.mafundLiquidate()');
  expect(liq.ok).toBe(true);
  expect(liq.pnlOurC).toBeGreaterThan(0); // 我们赚了
  expect(liq.fund.distributedOurC).toBeGreaterThan(liq.fund.ourContribC);
  expect(cash(g)).toBe(beforeLiq + Math.floor(liq.fund.distributedOurC / 100)); // 分回的真进公司现金
  expect(ev(g, 'GAME.sel.capMafundOverview().fund')).toBe(null);
  expect(ev(g, 'GAME.sel.capMafundOverview().history.length')).toBe(1);
});

test('基金亏钱真承担：标的亏损下调价值，清算分回少于出资', () => {
  const g = topCash(createGameWithNewMods());
  ev(g, `GAME.mut.capital.mafundSetup('jianghai', 10000000, 30); GAME.mut.capital.mafundScreen();`);
  advance(g, 7);
  const inv = J(g, `GAME.mut.capital.mafundInvest('shancheng', 8000000)`); // 年化约 -6%
  expect(inv.ok).toBe(true);
  advance(g, 90);
  const mid = J(g, 'GAME.sel.capMafundOverview()');
  expect(mid.fund.holdings[0].profitC).toBeLessThan(0);
  expect(mid.fund.holdings[0].valueC).toBeLessThan(mid.fund.holdings[0].costC);
  const exit = J(g, `GAME.mut.capital.mafundExit('${inv.holding.id}')`);
  expect(exit.pnlC).toBeLessThan(0);
  const liq = J(g, 'GAME.mut.capital.mafundLiquidate()');
  expect(liq.ok).toBe(true);
  expect(liq.pnlOurC).toBeLessThan(0); // 亏损按出资比例真承担
  expect(liq.fund.distributedOurC).toBeLessThan(liq.fund.ourContribC);
});

test('瀑布分成口径：先回本、门槛内按比例、超额抽成、亏损按比例', () => {
  const g = createGameWithNewMods();
  const out = J(g, `(function(){
    var f = { ourPct: 30, ourContribC: 300000000, extContribC: 700000000,
      hurdlePct: 8, carryPct: 20, setupDay: 214 };
    return {
      loss: _capFundOurEntitlementC(f, 800000000, 579),       // 共分 ¥800 万（亏 ¥200 万）
      hurdleOnly: _capFundOurEntitlementC(f, 1080000000, 579), // 利润正好到门槛 ¥80 万
      excess: _capFundOurEntitlementC(f, 1200000000, 579),     // 利润 ¥200 万，超额 ¥120 万抽两成
    }; })()`);
  expect(out.loss).toBe(240000000); // 亏的我们担三成
  expect(out.hurdleOnly).toBe(324000000); // 回本 300 万 + 门槛利润三成 24 万
  expect(out.excess).toBe(352800000); // 300 + 24 + 120×80%×30% = 352.8 万
});

test('旧档补齐与防串档：缺域补全零、残缺字段修正、存档往返不丢', () => {
  const g = createGameWithNewMods();
  ev(g, 'capState(); delete capState().listingPrep; delete capState().equityStruct.optionPoolPct; delete capState().equityStruct.employeePct;');
  const ov = J(g, 'GAME.sel.capListingPrepOverview()');
  expect(ov.ir.attention).toBe(0);
  expect(ov.esop.poolPct).toBe(0);
  expect(ov.mafund.fund).toBe(null);
  expect(cash(g)).toBe(12665700);
  ev(g, `capState().listingPrep = { ir: { attention: 250, activities: 'x' },
    esop: { grants: null }, mafund: { active: { cashC: 'x' }, history: 'y' } };`);
  const ov2 = J(g, 'GAME.sel.capListingPrepOverview()');
  expect(ov2.ir.attention).toBe(100); // 超界钳制
  expect(ov2.ir.activities.length).toBe(0);
  expect(ov2.esop.grants.length).toBe(0);
  expect(ov2.mafund.fund.cashC).toBe(0);
  expect(ov2.mafund.history.length).toBe(0);
  const g2 = topCash(createGameWithNewMods());
  ev(g2, `GAME.mut.capital.irStart('research'); GAME.mut.capital.esopSetupPool(8);
    GAME.mut.capital.mafundSetup('jianghai', 10000000, 30);`);
  const round = J(g2, 'capState().listingPrep');
  expect(round.ir.activities.length).toBe(1);
  expect(round.mafund.active.partnerName).toBe('江海资本');
  expect(round.mafund.active.cashC).toBe(1000000000);
  expect(ev(g2, 'GAME.sel.capEsopOverview().breakdown.totalPct')).toBe(100);
});

test('界面：上市后的准备三件都有可操作入口，无架构文案', () => {
  const g = topCash(createGameWithNewMods());
  ev(g, 'seedTalent(); GAME.mut.capital.esopSetupPool(8);');
  const html = ev(g, `var _b = { innerHTML: '', querySelector: function () { return null; }, querySelectorAll: function () { return []; } };
    capRenderIpo(_b, capState(), _b, null, null); _b.innerHTML;`);
  expect(html).toContain('上市后的准备');
  expect(html).toContain('为上市后做准备');
  expect(html).toContain('尚未上市');
  expect(html).toContain('机构路演');
  expect(html).toContain('调研接待');
  expect(html).toContain('业绩说明会预演');
  expect(html).toContain('期权池');
  expect(html).toContain('授予期权');
  expect(html).toContain('合设基金');
  expect(html).toContain('江海资本');
  expect(html).toContain('data-prepact="ir"');
  expect(html).toContain('data-prepact="grant"');
  expect(html).toContain('data-prepact="fundSetup"');
  for (const banned of ['状态机', '模型口径', '内部模型', '决策引擎', '规则引擎', '指挥中心', '工作台皮肤', 'LLM']) {
    expect(html).not.toContain(banned);
  }
});
