/* twin v2.42 · 竞争+门店深化：对手三年规划与创始人性格、行业洗牌期、
 * 单店损益诊断整改、店长授权、神秘顾客暗访。加载同 v240 + immersion。 */
import { test, expect } from 'vitest';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ev } from './harness.js';
import { createGameWithNewMods } from './newmods-harness.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
function fresh(isolate = true) {
  const g = createGameWithNewMods();
  for (const f of ['immersion.js', 'immersion-ui.js']) runInContext(fs.readFileSync(path.join(SB, f), 'utf8'), g, { filename: f });
  ev(g, `(function(){
    GAME.state.stores.list = [
      { id: 1, name: '行无疆·广州1店', city: '广州', zone: '珠江新城', kind: '粤菜', lat: 23.117, lng: 113.325, health: 68, revenue: 4000, seats: 80, staff: 16, area: 300, rating: 3.9, mgr: '马俊杰' },
      { id: 2, name: '行无疆·客村店', city: '广州', zone: '客村商圈', kind: '快餐', lat: 23.095, lng: 113.317, health: 88, revenue: 9000, seats: 60, staff: 12, area: 180, rating: 4.5, mgr: '罗美玲' },
      { id: 3, name: '行无疆·江南西店', city: '广州', zone: '江南西商圈', kind: '粤菜', lat: 23.095, lng: 113.265, health: 85, revenue: 6000, seats: 70, staff: 12, area: 200, rating: 4.4, mgr: '店长乙' },
      { id: 4, name: '行无疆·体育西店', city: '广州', zone: '体育西商圈', kind: '茶楼', lat: 23.135, lng: 113.325, health: 82, revenue: 5000, seats: 60, staff: 12, area: 200, rating: 4.4, mgr: '店长丙' },
      { id: 5, name: '行无疆·远郊店', city: '广州', zone: '科学城', kind: '粉面', lat: 23.217, lng: 113.525, health: 92, revenue: 9999, seats: 80, staff: 12, area: 200, rating: 4.6, mgr: '店长甲' }
    ];
    GAME.state.stores.total = 68; GAME.state.stores.gz = 8;
    GAME.state.money.cash = 2000000;
    globalThis.SIM = { RENT_PER_SQM: 120, LABOR_PER_DAY: 150, lastSettle: { day: 213, perStore: [
      { store: '行无疆·广州1店', storeId: 1, rev: 4000, traffic: 100, food: 1900, rent: 1200, labor: 1600, profit: 900 },
      { store: '行无疆·客村店', storeId: 2, rev: 9000, traffic: 280, food: 3200, rent: 720, labor: 1800, profit: 5080 }
    ] } };
  })()`);
  ev(g, 'rivalState(); immEnsure();');
  if (isolate) ev(g, `rivalState().unlock = { promo: 9999, open: 9999, site: 9999, poach: 9999, finance: 9999, dish: 9999 };`);
  return g;
}
function J(g, code) { return JSON.parse(ev(g, `JSON.stringify(${code})`)); }
function tick(g, d) { ev(g, `GAME.state.time.day = ${d}; rivalDayTick(${d})`); }

test('默认开局零变化：洗牌未到、无整改无授权无暗访，钱与客流与 v2.41 一致', () => {
  const g = fresh(false);
  expect(J(g, 'rivalState().brands.map(b => b.cash)')).toEqual([2600000, 1500000, 4200000, 1200000]);
  expect(ev(g, 'rivalPressureFactor(GAME.sel.storeById(1), 214)')).toBeCloseTo(0.88, 10);
  expect(ev(g, 'rivalPressureFactor(GAME.sel.storeById(5), 214)')).toBe(1);
  expect(J(g, 'rivalWashoutData()').active).toBe(false);
  expect(J(g, 'rivalIndustryDailyCost(214)').washout).toBe(0);
  expect(J(g, 'immState().storeOps')).toMatchObject({ fixes: [], incidents: [], reports: [] });
  const r = J(g, 'immStoreOpsTick(214)');
  expect(r).toEqual({ fixes: 0, incidents: 0 });
  expect(ev(g, 'GAME.state.money.cash')).toBe(2000000);
  expect(ev(g, 'GAME.sel.storeById(1).health')).toBe(68);
});

test('三年规划与创始人：四家路线性格各异，情报页看得见动向', () => {
  const g = fresh();
  expect(J(g, `rivalPlanData('laoguang')`)).toMatchObject({ route: '扩张', year: 1, targetStores: 24 });
  expect(J(g, `rivalPlanData('weixiansheng')`).route).toBe('价格战');
  expect(J(g, `rivalPlanData('yuechen')`).route).toBe('转型');
  expect(J(g, `rivalPlanData('diandou')`).route).toBe('守成');
  expect(J(g, `rivalPlanData('laoguang').years.length`)).toBe(3);
  expect(J(g, `rivalFounderData('yuechen')`)).toMatchObject({ trait: '强硬' });
  expect(J(g, `rivalFounderData('weixiansheng')`).trait).toBe('激进');
  expect(J(g, `rivalFounderData('laoguang')`).trait).toBe('务实');
  expect(J(g, `rivalFounderData('diandou')`).trait).toBe('保守');
  const html = ev(g, 'rivalIntelHTML()');
  for (const t of ['同行往后怎么走', '三年规划走到第 1 年', '创始人', '强硬']) expect(html).toContain(t);
  expect(J(g, 'GAME.sel.rivalPlan("laoguang").route')).toBe('扩张');
});

test('规划真影响行为：价格战路线更爱降价，守成路线收着打', () => {
  const g = fresh();
  ev(g, `rivalRand = function(){ return 0.5; };
         rivalBrand('weixiansheng').lastBrandMoveDay = 214; rivalState().stores.forEach(s=>{s.promoUntil=0;});`);
  const r1 = J(g, `rivalCompanyDecide('weixiansheng')`);
  expect(r1.action).toBe('promo'); // 0.35×1.9×1.55 > 0.5
  const g2 = fresh();
  ev(g2, `rivalRand = function(){ return 0.5; };
          rivalBrand('weixiansheng').lastBrandMoveDay = 214;
          rivalBrand('weixiansheng').company.plan.route = '守成'; rivalState().stores.forEach(s=>{s.promoUntil=0;});`);
  const r2 = J(g2, `rivalCompanyDecide('weixiansheng')`);
  expect(r2.action).toBe('hold'); // 0.35×0.6×1.55 < 0.5
  expect(J(g, `rivalPlanBias('laoguang')`).expand).toBeGreaterThan(1);
  expect(J(g, `rivalPlanBias('diandou')`).expand).toBeLessThan(1);
  expect(J(g, `rivalPlanBias('yuechen')`).rd).toBeGreaterThan(1);
});

test('创始人性格真影响谈判让步：务实让得多，强硬咬得紧', () => {
  const g = fresh();
  const hard = J(g, `rivalNegotiateConcession('yuechen', 1000000, 800000, 1)`);
  const prag = J(g, `rivalNegotiateConcession('laoguang', 1000000, 800000, 1)`);
  expect(prag.counter).toBeLessThan(hard.counter);
  expect(prag.bottom).toBeLessThan(hard.bottom);
  expect(hard.counter).toBeGreaterThanOrEqual(hard.bottom);
  const later = J(g, `rivalNegotiateConcession('laoguang', 1000000, 850000, 3)`);
  expect(later.counter).toBeLessThan(prag.counter); // 轮次越深让得越多
});

test('规划按年推进：满一年记账，三年走完按钱袋子定新路线', () => {
  const g = fresh();
  ev(g, `(function(){ var p = rivalBrand('diandou').company.plan; p.startDay = 214 - 365; p.years = _rivalPlanYears(p.route, 6, 214 - 365); })()`);
  tick(g, 215);
  const d = J(g, `rivalPlanData('diandou')`);
  expect(d.year).toBe(2);
  expect(d.history.length).toBe(1);
  expect(J(g, `rivalState().log.some(e => e.kind === 'plan-year')`)).toBe(true);
  ev(g, `(function(){ var b = rivalBrand('diandou'); b.cash = 100000; var p = b.company.plan; p.yearIdx = 2; p.years[2].toDay = 214; })()`);
  tick(g, 216);
  const d2 = J(g, `rivalPlanData('diandou')`);
  expect(d2.route).toBe('守成'); // 钱紧转守成
  expect(d2.year).toBe(1);
});

test('行业洗牌期：弱者加速收缩、空铺更便宜、我们花钱应对免日耗', () => {
  const g = fresh();
  ev(g, `rivalState().industry.washout.nextDay = 215;`);
  tick(g, 215);
  const w = J(g, 'rivalWashoutData()');
  expect(w.active).toBe(true);
  expect(w.kindName).toBe('食材价格大涨');
  expect(J(g, 'rivalIndustryDailyCost(215)').washout).toBe(95 * 8);
  expect(J(g, `rivalState().settleLog.some(e => e.kind === 'washout-cost')`)).toBe(true);
  expect(J(g, 'rivalActiveActions()').some(a => a.kind === 'washout')).toBe(true);
  expect(ev(g, 'rivalIntelHTML()')).toContain('行业洗牌期');
  // 空铺洗牌价
  ev(g, `rivalBrand('diandou').cash = 100000; rivalCompanyDecide('diandou', { force: true });`);
  const v = J(g, 'rivalVacanciesData()[0]');
  expect(v.price).toBe(Math.round(148000 * 0.85 / 100) * 100);
  // 应对真扣钱并免日耗
  const cash0 = ev(g, 'GAME.state.money.cash');
  const r = J(g, 'GAME.mut.rivals.washoutRespond()');
  expect(r.ok).toBe(true); expect(r.cost).toBe(90000);
  expect(ev(g, 'GAME.state.money.cash')).toBe(cash0 - 90000);
  expect(J(g, 'rivalIndustryDailyCost(215)').washout).toBe(0);
  expect(J(g, 'rivalWashoutRespond()').ok).toBe(false);
  // 弱者加速收缩：储备 1.5 个月平时不关店，洗牌期关
  const g2 = fresh();
  ev(g2, `rivalBrand('diandou').cash = Math.round(1.5 * 6 * 55000);`);
  expect(J(g2, `rivalCompanyDecide('diandou', { force: true })`).action).not.toBe('close');
  ev(g2, `rivalState().industry.washout.nextDay = 215;`);
  tick(g2, 215);
  expect(J(g2, `rivalCompanyDecide('diandou', { force: true })`).action).toBe('close');
});

test('单店诊断与整改：亏损原因逐项点名，花真钱到期真改善', () => {
  const g = fresh();
  const d = J(g, 'immStoreDiag(1)');
  expect(d.pl).toMatchObject({ rev: 4000, food: 1900, rent: 1200, labor: 1600, profit: -700, settled: true });
  expect(d.verdict).toContain('亏');
  const kinds = d.causes.map(c => c.kind);
  for (const k of ['traffic', 'food', 'labor', 'rent', 'health']) expect(kinds).toContain(k);
  const cash0 = ev(g, 'GAME.state.money.cash');
  const r = J(g, `immStoreFixStart(1, 'labor')`);
  expect(r.ok).toBe(true); expect(r.cost).toBe(12000);
  expect(ev(g, 'GAME.state.money.cash')).toBe(cash0 - 12000);
  expect(J(g, `immStoreFixStart(1, 'labor')`).ok).toBe(false); // 同项不重复
  ev(g, 'GAME.state.time.day = 217; immStoreOpsTick(217);');
  expect(ev(g, 'GAME.sel.storeById(1).staff')).toBe(15); // 人工真降
  const fix = J(g, `immState().storeOps.fixes[0]`);
  expect(fix.state).toBe('已验收');
  expect(fix.after.health).toBeGreaterThan(fix.before.health);
  // 钱不够不整改
  ev(g, 'GAME.state.money.cash = 100;');
  expect(J(g, `immStoreFixStart(1, 'traffic')`).ok).toBe(false);
});

test('店长授权：放手提士气，越权真发生可处置，收紧不出事', () => {
  const g = fresh();
  const sat0 = ev(g, 'immMgrRecord(2).satisfaction');
  const r = J(g, 'immMgrAuthSet(2, 2)');
  expect(r.ok).toBe(true);
  expect(r.auth).toMatchObject({ level: 2, name: '放手', promoBudget: 40000 });
  expect(ev(g, 'immMgrRecord(2).satisfaction')).toBe(sat0 + 4);
  let inc = null;
  for (let day = 215; day <= 290 && !inc; day++) {
    ev(g, `GAME.state.time.day = ${day}; immStoreOpsTick(${day});`);
    inc = J(g, `immState().storeOps.incidents.filter(x => x.state === '待处置')[0] || null`);
  }
  expect(inc).not.toBe(null);
  expect(inc.amount).toBeGreaterThan(0);
  const cash0 = ev(g, 'GAME.state.money.cash');
  const act = J(g, `immAuthIncidentAct('${inc.id}', 'fine')`);
  expect(act.ok).toBe(true);
  expect(ev(g, 'GAME.state.money.cash')).toBe(cash0 + Math.round(inc.amount * 0.5));
  expect(J(g, `immAuthIncidentAct('${inc.id}', 'fine')`).ok).toBe(false);
  // 收紧档日常不动
  const g2 = fresh();
  J(g2, 'immMgrAuthSet(2, 0)');
  const cash2 = ev(g2, 'GAME.state.money.cash'), health2 = ev(g2, 'GAME.sel.storeById(2).health');
  for (let day = 215; day <= 245; day++) ev(g2, `GAME.state.time.day = ${day}; immStoreOpsTick(${day});`);
  expect(ev(g2, 'GAME.state.money.cash')).toBe(cash2);
  expect(ev(g2, 'GAME.sel.storeById(2).health')).toBe(health2);
  expect(J(g2, 'immState().storeOps.incidents')).toEqual([]);
});

test('神秘顾客暗访：真扣费、出报告、进店长考核、冷却防刷', () => {
  const g = fresh();
  const cash0 = ev(g, 'GAME.state.money.cash');
  const r = J(g, 'immMysterySend(1)');
  expect(r.ok).toBe(true); expect(r.cost).toBe(3000);
  expect(ev(g, 'GAME.state.money.cash')).toBe(cash0 - 3000);
  expect(r.report.total).toBeGreaterThanOrEqual(30);
  expect(r.report.findings.length).toBeGreaterThan(0);
  expect(ev(g, 'immMgrRecord(1).assessScore')).toBe(r.report.total);
  expect(J(g, 'immMysteryReports(1).length')).toBe(1);
  expect(J(g, 'immMysterySend(1)').ok).toBe(false); // 冷却内
  expect(ev(g, 'GAME.state.money.cash')).toBe(cash0 - 3000);
  const html = ev(g, 'immStoreOpsUI(1)');
  for (const t of ['这家店的账', '店长授权', '派神秘顾客暗访', '上次暗访']) expect(html).toContain(t);
});

test('旧档补齐与存档往返：删新字段懒补，克隆恢复逐字节一致', () => {
  const g = fresh();
  J(g, 'immMgrAuthSet(2, 2)'); J(g, 'immMysterySend(2)');
  const savedR = ev(g, 'JSON.stringify(GAME.state.rivals)');
  const savedI = ev(g, 'JSON.stringify(GAME.state.immersion)');
  ev(g, `GAME.state.rivals = JSON.parse(${JSON.stringify(savedR)}); rivalState();
         GAME.state.immersion = JSON.parse(${JSON.stringify(savedI)}); immEnsure();`);
  expect(ev(g, 'JSON.stringify(GAME.state.rivals)')).toBe(savedR);
  expect(ev(g, 'JSON.stringify(GAME.state.immersion)')).toBe(savedI);
  ev(g, `rivalState().brands.forEach(b => { delete b.company.plan; delete b.company.founder; });
         delete rivalState().industry.washout; delete immState().storeOps;`);
  expect(J(g, `rivalPlanData('laoguang').route`)).toBe('扩张');
  expect(J(g, `rivalFounderData('laoguang').trait`)).toBe('务实');
  expect(J(g, 'rivalWashoutData()').active).toBe(false);
  expect(J(g, 'immStoreDiag(2)').storeName).toContain('客村');
});

test('界面文案：新卡片只写游戏世界的事，无架构词', () => {
  const g = fresh();
  ev(g, 'rivalState().industry.washout.nextDay = 214; rivalDayTick(215); GAME.state.time.day = 215;');
  const html = ev(g, 'rivalIntelHTML() + immStoreOpsUI(1) + immStoreVisitUI({ id: 1, name: "行无疆·广州1店", mgr: "马俊杰", health: 68 }, { line: "x", orders: 1, cookNote: "顺畅", mgrSatisfaction: 70, mgrMood: 70, mgrStress: 40 }, null)');
  for (const banned of ['状态机', '决策引擎', '规则引擎', '内部模型', '模型口径', '工作台皮肤', 'GOAP', 'Utility AI', 'LLM', '三层架构', '系数']) {
    expect(html).not.toContain(banned);
  }
});
