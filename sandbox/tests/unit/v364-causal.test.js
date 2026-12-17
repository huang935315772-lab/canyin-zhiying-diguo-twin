/* twin v3.64 · 扩张怎么传回店里（causal364.js）：开店扩
 * 张→用工竞争与工资→供应链采购量→现金占用落到门店账
 * 拆解，五步追踪只读现账不另造系数不双计；各城各算各、
 * 未受影响的店不跟着变；老板亲手替补招募/提前结清应
 * 付经现有出口真办，拒绝零副作用，只看不落键，办完回
 * 看对照。读不到的账明说暂缺不编数。 */
import { test, expect } from 'vitest';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ev } from './harness.js';
import { createGameWithNewMods } from './newmods-harness.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const load = (g, f) => runInContext(fs.readFileSync(path.join(SB, f), 'utf8'), g, { filename: f });
function J(g, code) { return JSON.parse(ev(g, `JSON.stringify(${code})`)); }

/* 游戏日 311 = 2027年3月10日。全链 68 家、眼前列 3 家：
 * 广州1店 8 人 60 座缺 7 人，上海1店五岗齐，深圳1店另
 * 算。扩张计划一批 2 家总投资 160 万已花 40 万，筹开 1
 * 家已花 8 万计划 2027年3月24日开业。广州1店本月营收
 * 30 万、食材 9 万、人工 6 万、租金 3 万、水电 1 万、
 * 退款 1 千、税费 2 千，利润 10.7 万。应付两笔共
 * 28040 元（一笔逾期 8040），贷款还欠 20 万，现金 50 万。 */
function fresh(withAux = true) {
  const g = createGameWithNewMods();
  load(g, 'ledger.js'); /* 总账在场时 spend 落 journal，与正式拼版一致 */
  if (withAux) {
    load(g, 'store-crew-ops.js');
    load(g, 'employee362.js');
    load(g, 'supply356.js');
    load(g, 'funds363.js');
    load(g, 'org-staff-ops.js');
    load(g, 'unitecon355.js');
  }
  load(g, 'causal364.js');
  ev(g, `
  GAME.state.time.day = 311; gDay = 311;
  GAME.state.stores.total = 68;
  GAME.state.stores.list = [
    { id: 1, name: '行无疆·广州1店', city: '广州', zone: '天河', kind: '快餐',
      area: 150, seats: 60, staff: 8, status: '营业中', revenue: 10000, todayCust: 200 },
    { id: 2, name: '行无疆·上海1店', city: '上海', zone: '陆家嘴', kind: '快餐',
      area: 80, seats: 24, staff: 12, status: '营业中', revenue: 11800, todayCust: 200 },
    { id: 3, name: '行无疆·深圳1店', city: '深圳', zone: '南山', kind: '烘焙',
      area: 80, seats: 24, staff: 12, status: '营业中', revenue: 4200, todayCust: 140 }
  ];
  GAME.state.money.cash = 500000;
  PLANS.length = 0;
  PLANS.push({ id: 9, city: '广州', count: 2, cost: 1600000, spent: 400000,
    status: 'active', createdDay: 300 });
  GAME.state.cross.expPrep = { v: 1, seq: 1, projects: [
    { id: 'prep-1', city: '深圳', area: '南山', kind: '快餐', stage: '装修施工',
      spent: 80000, plannedOpenDay: 325, createdDay: 295 } ] };
  GAME.state.scfinance = { payTerms: { entries: [
    { id: 'pay-1', supName: '甲食材', amount: 8000, dueDay: 309,
      status: '逾期', penaltyOwed: 40 },
    { id: 'pay-2', supName: '乙粮油', amount: 20000, dueDay: 316,
      status: '待付', penaltyOwed: 0 },
    { id: 'pay-3', supName: '丙冻品', amount: 5000, dueDay: 300,
      status: '已付', penaltyOwed: 0 } ] } };
  GAME.state.bank = { bankLoans: [
    { id: 'ln1', status: 'active', balance: 200000 },
    { id: 'ln2', status: 'paid', balance: 999999 } ] };
  GAME.state.dishes = { menu: ['d1'], library: [
    { id: 'd1', name: '红烧肉饭', recipe: [
      { inv: '五花肉（冷鲜）', qty: 0.3 }, { inv: '大米（东北）', qty: 0.2 } ] } ] };
  GAME.state.inventory = { items: [
    ['五花肉（冷鲜）', '120', '40', 3, '偏低'] ], orders: null, candidates: null };
  GAME.state.kitchen = { suppliers: [
    { id: 'sup-meat', name: '白云肉联食品', inv: '五花肉（冷鲜）',
      priceIdx: 1.02, onTime: 99, alt: '顺德食材供应',
      termsDays: 38, qualityScore: 95 } ], supply: { deliveries: [], payables: [] } };
  dishInvUnitPrice = function (inv) {
    return { '五花肉（冷鲜）': 19.25, '大米（东北）': 3.2 }[inv] || 0;
  };
  GAME.state.money.journal = [
    ['rev_store', 30000000, 1], ['food', -9000000, 1],
    ['labor', -6000000, 1], ['rent', -3000000, 1],
    ['util', -1000000, 1], ['refund', -100000, 1], ['tax', -200000, 1],
    ['labor', -3000000, 2], ['food', -2000000, 2],
    ['labor', -2400000, 3], ['food', -1200000, 3]
  ].map(function (x) {
    return { day: 305, acct: x[0], amountC: x[1],
      bizRef: { type: 'store', id: x[2] } };
  });`);
  return g;
}
const snap = g => J(g, `({ cash: GAME.state.money.cash,
  journal: GAME.state.money.journal, stores: GAME.state.stores.list,
  total: GAME.state.stores.total, plans: PLANS,
  scfinance: GAME.state.scfinance || null, bank: GAME.state.bank || null,
  cross: GAME.state.cross || null })`);
const setDay = (g, d) => ev(g, `GAME.state.time.day = ${d}; gDay = ${d};`);

test('一条链摆清：扩张→用工工资→采购量→现金与店账→插手处，钱只拆不扣', () => {
  const g = fresh();
  const v = J(g, `causal364View(1)`);
  expect(v.known).toBe(true);
  expect(v.dateTxt).toBe('2027年3月10日');
  expect(v.chain.map(c => c.step)).toEqual(
    ['源头开店扩张', '传到用工与工资', '传到采购量',
     '现金占用落到这家店的账', '你能插手']);
  expect(v.expansion.totalStores).toBe(68);
  expect(v.expansion.listedOpen).toBe(3);
  expect(v.expansion.plans).toMatchObject(
    { count: 1, stores: 2, costYuan: 1600000, spentYuan: 400000, remainYuan: 1200000 });
  expect(v.expansion.prep).toMatchObject({ count: 1, spentYuan: 80000 });
  expect(v.expansion.expandingStores).toBe(3);
  expect(v.chain[0].text).toContain('两处不相加');
  expect(v.chain[0].text).toContain('2027年3月24日开业');
  expect(v.labor.staff).toBe(8);
  expect(v.labor.gap).toBe(7);
  expect(v.labor.laborYuan).toBe(60000);
  expect(v.labor.laborPerStaffYuan).toBe(7500);
  expect(v.chain[1].text).toContain('外面同行出价多少没有账记着、暂缺不编');
  expect(v.supply.selInv).toBe('五花肉（冷鲜）');
  expect(v.supply.topInv.dailyUse).toBe(40);
  expect(v.supply.suggestedQty).toBe(280);
  expect(v.supply.foodYuan).toBe(90000);
  expect(v.supply.listedFoodYuan).toBe(122000);
  expect(v.chain[2].text).toContain('暂缺不硬摊');
  expect(v.cash.cashYuan).toBe(500000);
  expect(v.cash.payable).toMatchObject(
    { count: 2, totalYuan: 28040, overdueYuan: 8040, due7Yuan: 20000 });
  expect(v.cash.loan).toEqual({ count: 1, balanceYuan: 200000 });
  expect(v.cash.planRemainYuan).toBe(1200000);
  expect(v.chain[3].text).toContain('分开摆、不硬凑成一个数');
  expect(v.impact.month.revenueYuan).toBe(300000);
  expect(v.impact.month.profitYuan).toBe(107000);
  expect(v.impact.laborSharePct).toBe(20);
  expect(v.impact.foodSharePct).toBe(30);
  expect(v.impact.text).toContain('经营利润 ▲ ¥107,000');
  expect(v.impact.text).toContain('不在这家店账上重复扣');
  expect(ev(g, `GAME.state.money.cash`)).toBe(500000);
  const recruit = v.actions.find(a => a.key === 'recruit');
  const settle = v.actions.find(a => a.key === 'settle');
  expect(recruit).toMatchObject({ can: true, costYuan: 3600, heads: 3 });
  expect(settle).toMatchObject({ can: true, costYuan: 8040 });
  expect(v.canAct).toBe(true);
  const html = ev(g, `causal364CardHTML(1)`);
  expect(html).toContain('扩张怎么传回店里');
  expect(html).toContain('亲手替补招募');
  expect(html).toContain('亲手提前结清一笔应付');
  expect(html).toContain('各座城各算各的');
  expect(html).toContain('min-height:44px');
  expect(html).toContain('rgba(16,37,30,.96)'); /* 深玻璃 */
  expect(html).toContain('#fbf6ea'); /* 暖象牙 */
  expect(html).toContain('#b08d3e'); /* 黄铜金 */
  for (const bad of ['引擎', '事件队列', '状态机', '模型', 'LLM', '系数', '工作台']) {
    expect(html).not.toContain(bad);
  }
  expect(ev(g, `typeof causal364Mount`)).toBe('function');
  expect(ev(g, `typeof causal364Bind`)).toBe('function');
});

test('区域各算各：各城人数缺口工资食材分开，未受影响的店不跟着变', () => {
  const g = fresh();
  const v = J(g, `causal364View(1)`);
  const byCity = Object.fromEntries(v.regions.map(r => [r.city, r]));
  expect(byCity['广州']).toMatchObject(
    { stores: 1, staff: 8, gap: 7, laborYuan: 60000, foodYuan: 90000, isSelfCity: true });
  expect(byCity['上海']).toMatchObject(
    { stores: 1, staff: 12, gap: 0, laborYuan: 30000, foodYuan: 20000 });
  expect(byCity['深圳']).toMatchObject(
    { stores: 1, staff: 12, gap: 0, laborYuan: 24000, foodYuan: 12000 });
  expect(v.chain[1].text).toContain('一座城缺人不会让另一座城的店跟着缺');
  expect(J(g, `causal364View(2)`).labor.gap).toBe(0);
  expect(J(g, `causal364View(2)`).actions.find(a => a.key === 'recruit').can).toBe(false);
});

test('只看不落键、开局零变化：看卡选店都不动账', () => {
  const g = fresh();
  const before = snap(g);
  ev(g, `causal364CardHTML(1); causal364View(2); causal364View(3);
    _causal364SelStore = 2; causal364CardHTML()`);
  expect(snap(g)).toEqual(before);
  expect(ev(g, `!!(GAME.state.cross && GAME.state.cross.causal364)`)).toBe(false);
  expect(ev(g, `!!(GAME.state.cross && GAME.state.cross.employee362)`)).toBe(false);
  expect(ev(g, `!!(GAME.state.cross && GAME.state.cross.funds363)`)).toBe(false);
});

test('亲手替补招募→到岗日回看对照，只动这一家店', () => {
  const g = fresh();
  const r = J(g, `causal364Act(1, 'recruit', {})`);
  expect(r.ok).toBe(true);
  expect(r.docNo).toMatch(/^KZ-20270310-001$/);
  expect(r.cost).toBe(3600);
  expect(r.heads).toBe(3);
  expect(r.reviewDay).toBe(325);
  expect(r.basis).toContain('老板亲手替补招募');
  expect(ev(g, `GAME.state.money.cash`)).toBe(500000 - 3600);
  /* 别家店人数缺口一分不变，本卡不替门店添人 */
  expect(J(g, `causal364View(2)`).labor.gap).toBe(0);
  expect(J(g, `causal364View(1)`).labor.staff).toBe(8);
  /* 冷却内重复招募拒绝，钱与台账不动 */
  const before = snap(g);
  expect(J(g, `causal364Act(1, 'recruit', {})`).ok).toBe(false);
  expect(snap(g)).toEqual(before);
  setDay(g, r.reviewDay);
  const cash = ev(g, `GAME.state.money.cash`);
  const v = J(g, `causal364View(1)`);
  expect(v.entries).toHaveLength(1);
  expect(v.entries[0].outcomeDone).toBe(true);
  expect(v.entries[0].outcomeTxt).toContain('只对照');
  expect(v.entries[0].outcomeTxt).toContain('不把变化全算在这一回招募头上');
  expect(v.entries[0].outcomeTxt).toContain('不另结一笔钱');
  expect(ev(g, `GAME.state.money.cash`)).toBe(cash);
  expect(ev(g, `causal364CardHTML(1)`)).toContain(r.docNo);
});

test('亲手提前结清应付→一周回看对照，原账销掉不扣第二遍', () => {
  const g = fresh();
  const r = J(g, `causal364Act(1, 'settle', {})`);
  expect(r.ok).toBe(true);
  expect(r.cost).toBe(8040);
  expect(r.reviewDay).toBe(318);
  expect(ev(g, `GAME.state.money.cash`)).toBe(500000 - 8040);
  const v = J(g, `causal364View(1)`);
  expect(v.cash.payable.count).toBe(1);
  expect(v.cash.payable.totalYuan).toBe(20000);
  expect(v.cash.payable.overdueCount).toBe(0);
  /* 别家店的账不跟着改 */
  expect(J(g, `causal364View(2)`).labor.laborYuan).toBe(30000);
  setDay(g, r.reviewDay);
  const v2 = J(g, `causal364View(1)`);
  expect(v2.entries[0].outcomeDone).toBe(true);
  expect(v2.entries[0].outcomeTxt).toContain('全公司应付从约 ¥28,040');
  expect(v2.entries[0].outcomeTxt).toContain('只对照');
  expect(v2.entries[0].outcomeTxt).toContain('不另结一笔钱');
});

test('拒绝零副作用：假店、假动作、五岗已齐、现金不够', () => {
  const g = fresh();
  const before = snap(g);
  expect(J(g, `causal364Act(999, 'recruit', {})`).reason).toBe('store');
  expect(J(g, `causal364Act('__proto__', 'recruit', {})`).reason).toBe('store');
  expect(J(g, `causal364Act(1, '开新店', {})`).reason).toBe('action');
  expect(J(g, `causal364Act(2, 'recruit', {})`).reason).toBe('blocked');
  expect(snap(g)).toEqual(before);
  expect(ev(g, `!!(GAME.state.cross && GAME.state.cross.causal364)`)).toBe(false);
  ev(g, `GAME.state.money.cash = 10;`);
  const poor = J(g, `causal364Act(1, 'recruit', {})`);
  expect(poor.ok).toBe(false);
  expect(poor.msg).toContain('现金不够');
  expect(J(g, `causal364Act(1, 'settle', {})`).ok).toBe(false);
  expect(ev(g, `GAME.state.money.cash`)).toBe(10);
  expect(ev(g, `!!(GAME.state.cross && GAME.state.cross.causal364)`)).toBe(false);
  const v = J(g, `causal364View(1)`);
  expect(v.canAct).toBe(false);
  expect(v.whyNot).toContain('现金不够');
});

test('读不到明说暂缺不编：各账不在场不干预，链照摆现账有的', () => {
  const g = fresh(false);
  ev(g, `delete GAME.state.bank; delete GAME.state.scfinance;
    delete GAME.state.cross.expPrep;`);
  const v = J(g, `causal364View(1)`);
  expect(v.known).toBe(true);
  expect(v.chain).toHaveLength(5);
  expect(v.labor.gap).toBeNull();
  expect(v.labor.laborYuan).toBe(60000); /* 流水现账照读 */
  expect(v.supply.known).toBe(false);
  expect(v.cash.payable).toBeNull();
  expect(v.cash.loan).toBeNull();
  expect(v.impact.month).toBeNull();
  expect(v.missing.join('')).toContain('员工的账暂缺');
  expect(v.missing.join('')).toContain('采购的账暂缺');
  expect(v.missing.join('')).toContain('应付的账暂缺');
  expect(v.missing.join('')).toContain('银行贷款的账暂缺');
  expect(v.missing.join('')).toContain('筹开的台账暂缺');
  expect(v.actions.every(a => !a.can)).toBe(true);
  const before = snap(g);
  expect(J(g, `causal364Act(1, 'recruit', {})`).reason).toBe('missing');
  expect(J(g, `causal364Act(1, 'settle', {})`).reason).toBe('missing');
  expect(snap(g)).toEqual(before);
});

test('读档清洗：白名单、原型键丢弃、未来日子收回、旧档清残留', () => {
  const g = fresh();
  ev(g, `causal364Act(1, 'recruit', {});`);
  expect(ev(g, `!!GAME.state.cross.causal364`)).toBe(true);
  ev(g, `causal364Restore({
    v: 9, seq: 5, engagedDay: 99999, evil: 'x',
    entries: [
      { docNo: 'KZ-20270310-005', kind: 'recruit', storeId: 1,
        storeName: '行无疆·广州1店', city: '广州',
        actionName: '替补招募', cost: 3600, totalStores: 68,
        expandingStores: 3, staff: 8, gap: 7, laborYuan: 60000,
        foodYuan: 90000, cashYuan: 500000, payableYuan: 28040,
        profitYuan: 107000, day: 99999, reviewDay: 99999,
        basis: '招募', extra: 'drop' },
      { docNo: 'KZ-20270310-006', kind: 'hack', storeId: 1,
        cost: 100, day: 311 },
      { docNo: 'XX-1', kind: 'recruit', storeId: '__proto__',
        cost: 100, day: 311 }
    ] });`);
  const st = J(g, `GAME.state.cross.causal364`);
  expect(st.v).toBe(1);
  expect(st.evil).toBeUndefined();
  expect(st.entries).toHaveLength(1);
  expect(st.entries[0].extra).toBeUndefined();
  expect(st.entries[0].day).toBeLessThanOrEqual(311);
  expect(st.entries[0].reviewDay).toBeLessThanOrEqual(st.entries[0].day + 40);
  expect(ev(g, `({}).polluted`)).toBeUndefined();
  ev(g, `causal364Restore(undefined);`);
  expect(ev(g, `!!(GAME.state.cross && GAME.state.cross.causal364)`)).toBe(false);
});
