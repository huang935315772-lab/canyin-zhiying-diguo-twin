/* v2.40 商业地产与物业博弈深测（代码组第 2 项）：
 * 续租谈判多轮/谈崩搬迁、租赁合同（期限/押金/递增/免租）、购买物业与抵押、
 * 综合体招商（客流加成+分成租金）、自建商业地产（拿地/建设/招商收租/空置/出售）。
 * 全部真账：租金差额按日补账、押金/入场费/首付真扣、还款/收租真进出。
 * 加载方式同 v238：harness 建局后 vm 加载 storeops.js + property.js。 */
import { test, expect } from 'vitest';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createGame, ev } from './harness.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const SO_SRC = fs.readFileSync(path.join(SB, 'storeops', 'storeops.js'), 'utf8');
const PROP_SRC = fs.readFileSync(path.join(SB, 'storeops', 'property.js'), 'utf8');

function newGame() {
  const g = createGame();
  runInContext(SO_SRC, g, { filename: 'storeops.js' });
  runInContext(PROP_SRC, g, { filename: 'property.js' });
  return g;
}
function seedStores(g) {
  ev(g, `GAME.state.stores.list = [
    { id: 1, name: '行无疆·上海1店', city: '上海', zone: '陆家嘴', kind: '快餐', mgr: '赵明轩',
      area: 260, seats: 80, health: 74, rating: 4.3, status: '营业中', cert: '齐全', revenue: 6200 },
    { id: 2, name: '行无疆·广州1店', city: '广州', zone: '珠江新城', kind: '茶楼', mgr: '马俊杰',
      area: 180, seats: 60, health: 92, rating: 4.6, status: '营业中', cert: '齐全', revenue: 5800 },
  ];`);
}
function richGame(amount) {
  const g = newGame();
  seedStores(g);
  ev(g, `GAME.mut.money.earn(${amount || 5000000}, "物业深测注资")`);
  return g;
}

test('开局零变化：没碰过物业的店租金照旧、客流系数 1、日推进不动钱不建状态', () => {
  const g = richGame();
  const cash0 = ev(g, 'GAME.sel.cash()');
  expect(ev(g, 'propLeaseOf(2).monthlyRent')).toBe(21600); // 180㎡ × ¥120
  expect(ev(g, 'propLeaseOf(2).materialized')).toBe(false);
  expect(ev(g, 'propDailyRent(2)')).toBe(720);
  expect(ev(g, 'propBaseDailyRent(2)')).toBe(720);
  expect(ev(g, 'propTrafficFactor(2)')).toBe(1);
  expect(ev(g, 'storeOpsTrafficFactor(GAME.state.stores.list[1])')).toBe(1);
  const html = ev(g, 'propDetailHTML(2)');
  expect(html).toContain('铺子与租金');
  expect(html).toContain('约房东谈续租');
  expect(ev(g, 'GAME.state.stores.list[1].property')).toBeFalsy(); // 看界面不落状态
  const s = ev(g, 'propDayTick(244)');
  expect(s.settledDays).toBe(0);
  expect(ev(g, 'GAME.state.stores.property')).toBeFalsy();
  ev(g, 'GAME.mut.time.advanceDays(30)');
  expect(ev(g, 'GAME.sel.cash()')).toBe(cash0);
  expect(ev(g, 'typeof GAME.mut.property.talkStart')).toBe('function');
  expect(ev(g, 'typeof GAME.sel.propertyPortfolio')).toBe('function');
});

test('续租谈判：房东开口、还价让步、谈成签约（押金补差/免租期/递增）', () => {
  const g = richGame();
  const cash0 = ev(g, 'GAME.sel.cash()');
  const t = ev(g, 'propTalkStart(2)');
  expect(t.ok).toBe(true);
  expect(t.talk.askPct).toBeGreaterThanOrEqual(0.02);
  expect(t.talk.askPct).toBeLessThanOrEqual(0.15);
  // 还价降 3%：低于底线，房东让一截但不答应
  const o1 = ev(g, 'propTalkOffer(2, -0.03)');
  expect(o1.agreed).toBe(false);
  expect(o1.counterPct).toBeLessThan(t.talk.askPct);
  expect(o1.counterPct).toBeGreaterThan(o1.talk.floorPct);
  // 还价涨 5%：够到底线，谈成
  const o2 = ev(g, 'propTalkOffer(2, 0.05)');
  expect(o2.agreed).toBe(true);
  expect(o2.newMonthlyRent).toBe(22680); // 21600 × 1.05
  // 签 5 年、递增 5%：免租 2+1=3 个月；押金 22680×2=45360，已交 43200，补 2160
  const plan = ev(g, 'propSignPlan(2, { termYears: 5, escPct: 0.05 })');
  expect(plan.ok).toBe(true);
  expect(plan.freeMonths).toBe(3);
  expect(plan.depositTopUp).toBe(2160);
  const r = ev(g, 'propSignLease(2, { termYears: 5, escPct: 0.05 })');
  expect(r.ok).toBe(true);
  expect(ev(g, 'GAME.sel.cash()')).toBe(cash0 - 2160);
  const lease = ev(g, 'propLeaseOf(2)');
  expect(lease.rentPerSqm).toBe(126);
  expect(lease.freeDaysLeft).toBe(90);
  expect(lease.endDay).toBe(214 + 5 * 365);
  // 免租期里每天退回日结扣的 ¥720；30 天退 ¥21,600，免租还剩 60 天
  ev(g, 'GAME.mut.time.advanceDays(30)');
  expect(ev(g, 'GAME.sel.cash()')).toBe(cash0 - 2160 + 21600);
  expect(ev(g, 'propLeaseOf(2).freeDaysLeft')).toBe(60);
  // 同一天重复推进不重复退钱
  ev(g, 'propDayTick(GAME.sel.day())');
  expect(ev(g, 'GAME.sel.cash()')).toBe(cash0 - 2160 + 21600);
  // 刚签完约 180 天内不能再谈
  expect(ev(g, 'propTalkStart(2)').ok).toBe(false);
});

test('涨租真扣差额、周年递增、到期未续按 1.2 倍', () => {
  const g = richGame();
  ev(g, 'propTalkStart(1)');
  ev(g, 'propTalkAccept(1)');
  const agreed = ev(g, 'propLeaseOf(1).talk.agreedPct');
  const r = ev(g, 'propSignLease(1, { termYears: 3, escPct: 0.08 })');
  expect(r.ok).toBe(true);
  expect(r.plan.freeMonths).toBe(2); // 3 年免 1 个月 + 递增 8% 再免 1 个月
  ev(g, 'GAME.mut.time.advanceDays(61)'); // 免租 60 天用完
  expect(ev(g, 'propLeaseOf(1).freeDaysLeft')).toBe(0);
  const daily = ev(g, 'propDailyRent(1)');
  const base = ev(g, 'propBaseDailyRent(1)');
  expect(daily).toBeGreaterThan(base); // 涨租后实际日租高于开局口径
  const cash0 = ev(g, 'GAME.sel.cash()');
  ev(g, 'GAME.mut.time.advanceDays(10)');
  expect(ev(g, 'GAME.sel.cash()')).toBe(cash0 - (daily - base) * 10);
  // 一年后递增 8%：每平租金再涨一截
  const rentBefore = ev(g, 'propLeaseOf(1).rentPerSqm');
  ev(g, 'GAME.mut.time.advanceDays(300)'); // 到签约周年之后
  expect(ev(g, 'propLeaseOf(1).rentPerSqm')).toBeCloseTo(rentBefore * 1.08, 2);
  expect(agreed).toBeGreaterThan(0);
  // 租约到期后没续：日租按 1.2 倍
  const lease = ev(g, 'propLeaseOf(1)');
  expect(ev(g, `propDailyRent(1, ${lease.endDay + 1})`))
    .toBe(Math.round(260 * lease.rentPerSqm / 30 * 1.2));
});

test('谈崩三轮：接受房东价或搬走，搬迁真账与熟客流失', () => {
  const g = richGame();
  ev(g, 'propTalkStart(2)');
  expect(ev(g, 'propTalkOffer(2, -0.03)').broken).toBeFalsy();
  expect(ev(g, 'propTalkOffer(2, -0.03)').broken).toBeFalsy();
  const o3 = ev(g, 'propTalkOffer(2, -0.03)');
  expect(o3.broken).toBe(true);
  expect(ev(g, 'propTalkStart(2)').ok).toBe(false); // 冷却中
  // 搬去天河员村：搬运 45000 + 新押金 - 旧押金退回 43200
  const plan = ev(g, "propRelocatePlan(2, '天河员村')");
  expect(plan.ok).toBe(true);
  expect(plan.oldDepositBack).toBe(43200);
  expect(plan.netCash).toBe(45000 + plan.newDeposit - 43200);
  const cash0 = ev(g, 'GAME.sel.cash()');
  const r = ev(g, "propRelocate(2, '天河员村')");
  expect(r.ok).toBe(true);
  expect(ev(g, 'GAME.sel.cash()')).toBe(cash0 - plan.netCash);
  const s = ev(g, 'GAME.state.stores.list[1]');
  expect(s.zone).toBe('天河员村');
  expect(s.status).toBe('装修中'); // 关门搬家
  expect(s.rating).toBeCloseTo(4.5, 5);
  expect(ev(g, 'storeOpsTrafficFactor(GAME.state.stores.list[1])')).toBe(0);
  // 7 天后重新开业，头 30 天来客约少 8%
  ev(g, 'GAME.mut.time.advanceDays(7)');
  expect(ev(g, 'GAME.state.stores.list[1].status')).toBe('营业中');
  expect(ev(g, 'propTrafficFactor(2)')).toBe(0.92);
  expect(ev(g, 'storeOpsTrafficFactor(GAME.state.stores.list[1])')).toBe(0.92);
  ev(g, 'GAME.mut.time.advanceDays(31)');
  expect(ev(g, 'propTrafficFactor(2)')).toBe(1);
});

test('预检拒绝零副作用：现金不够签约/搬家/买房都不动钱不动店', () => {
  const g = newGame();
  seedStores(g);
  ev(g, 'GAME.state.money.cash = 1000');
  ev(g, 'propTalkStart(2)');
  ev(g, 'propTalkOffer(2, 0.08)');
  const before = ev(g, 'JSON.stringify(GAME.state.stores.list[1].property)');
  expect(ev(g, 'propSignLease(2, { termYears: 5, escPct: 0.08 })').ok).toBe(false);
  expect(ev(g, "propRelocate(2, '天河员村')").ok).toBe(false);
  expect(ev(g, 'propBuyStore(2, { mortgage: true })').ok).toBe(false);
  expect(ev(g, "propMallEnter(2, 'yunduan')").ok).toBe(false);
  expect(ev(g, 'GAME.sel.cash()')).toBe(1000);
  expect(ev(g, 'JSON.stringify(GAME.state.stores.list[1].property)')).toBe(before);
});

test('买下物业：首付贷款真账、省租金、按月还款、抵押再借、卖掉租回', () => {
  const g = richGame(8000000);
  const plan = ev(g, 'propBuyPlan(2, { mortgage: true })');
  expect(plan.price).toBe(21600 * 12 * 8); // 年租金 × 8 = 2,073,600
  expect(plan.loanAmount).toBe(Math.round(plan.price * 0.7));
  expect(plan.monthlyOwnedCost).toBe(1800); // 180㎡ × ¥10
  const cash0 = ev(g, 'GAME.sel.cash()');
  const loan0 = ev(g, 'GAME.state.money.loan');
  const r = ev(g, 'propBuyStore(2, { mortgage: true })');
  expect(r.ok).toBe(true);
  expect(ev(g, 'GAME.sel.cash()')).toBe(cash0 - plan.downPayment - plan.fees + plan.depositBack);
  expect(ev(g, 'GAME.state.money.loan')).toBe(loan0 + plan.loanAmount);
  expect(ev(g, 'propLeaseOf(2).mode')).toBe('owned');
  expect(ev(g, 'propDailyRent(2)')).toBe(60); // 1800/30
  expect(ev(g, 'propTalkStart(2)').ok).toBe(false);
  // 30 天：退回租金差额 (720-60)×30=19800，并还第一期贷款
  const cash1 = ev(g, 'GAME.sel.cash()');
  ev(g, 'GAME.mut.time.advanceDays(30)');
  expect(ev(g, 'GAME.sel.cash()')).toBe(cash1 + 19800 - plan.monthlyPayment);
  const m = ev(g, "GAME.state.stores.property.mortgages[0]");
  expect(m.balance).toBeLessThan(plan.loanAmount);
  expect(m.missed).toBe(0);
  // 已有抵押不能再抵押；卖掉先还贷款再租回
  expect(ev(g, "propMortgageAsset('store', 2)").ok).toBe(false);
  const sell = ev(g, 'propSellStorePlan(2)');
  expect(sell.mortgageBalance).toBe(m.balance);
  const cash2 = ev(g, 'GAME.sel.cash()');
  const sr = ev(g, 'propSellStore(2)');
  expect(sr.ok).toBe(true);
  expect(ev(g, 'GAME.sel.cash()')).toBe(cash2 + sell.netProceeds);
  expect(ev(g, 'propLeaseOf(2).mode')).toBe('lease');
  expect(ev(g, 'propLeaseOf(2).monthlyRent')).toBe(21600);
  expect(ev(g, 'GAME.state.money.loan')).toBe(loan0);
  // 全款买下后可抵押借钱
  ev(g, 'GAME.mut.money.earn(3000000, "再买注资")');
  expect(ev(g, 'propBuyStore(2, { mortgage: false })').ok).toBe(true);
  const mp = ev(g, "propMortgagePlan('store', 2)");
  expect(mp.ok).toBe(true);
  expect(mp.loanAmount).toBe(Math.round(mp.value * 0.5));
  const cash3 = ev(g, 'GAME.sel.cash()');
  expect(ev(g, "propMortgageAsset('store', 2)").ok).toBe(true);
  expect(ev(g, 'GAME.sel.cash()')).toBe(cash3 + mp.loanAmount);
});

test('抵押贷款还不上：欠息滚本金、连欠三期利率上调', () => {
  const g = richGame(8000000);
  ev(g, 'propBuyStore(2, { mortgage: true })');
  ev(g, 'GAME.state.money.cash = 0');
  const bal0 = ev(g, 'GAME.state.stores.property.mortgages[0].balance');
  ev(g, 'GAME.mut.time.advanceDays(30)');
  // 租金差额退回 19800 进账后被拿去还贷（还不满一期约 9 千多？月供>19800 才欠）
  const m1 = ev(g, 'GAME.state.stores.property.mortgages[0]');
  expect(m1.paidTotal).toBeGreaterThan(0);
  // 自有店省下的租金本来够还贷；这里模拟生意垮了：铺子改回交租、现金抽干，
  // 验证欠息滚本金与连欠三期罚息
  ev(g, "GAME.state.stores.list[1].property.mode = 'lease'; GAME.state.stores.list[1].property.rentPerSqm = 120;");
  for (let i = 0; i < 4; i++) {
    ev(g, 'GAME.state.money.cash = 0');
    ev(g, 'GAME.mut.time.advanceDays(30)');
  }
  const m = ev(g, 'GAME.state.stores.property.mortgages[0]');
  expect(m.missed).toBeGreaterThanOrEqual(3);
  expect(m.penalized).toBe(true);
  expect(m.rate).toBeCloseTo(0.062, 4); // 4.2% + 2%
  expect(m.balance).toBeGreaterThan(0);
  expect(bal0).toBeGreaterThan(0);
});

test('综合体招商：谈分成/免租/铺位，进驻后客流加成与分成租金真账', () => {
  const g = richGame();
  const offers = ev(g, 'propMallOffers(2)');
  expect(offers.length).toBe(3);
  const yunduan = offers.find(o => o.id === 'yunduan');
  expect(yunduan.baseMonthly).toBe(17100); // 180 × 95
  expect(yunduan.sharePct).toBe(0.12);
  // 评分 4.6：分成降 2 个点；健康 92：免 1 个月；主入口来客 +5 个点、入场费 +3 万
  expect(ev(g, "propMallNegotiate(2, 'yunduan', 'share')").won).toBe(true);
  expect(ev(g, "propMallNegotiate(2, 'yunduan', 'share')").ok).toBe(false); // 每处只谈一次
  expect(ev(g, "propMallNegotiate(2, 'yunduan', 'free')").won).toBe(true);
  expect(ev(g, "propMallNegotiate(2, 'yunduan', 'position')").won).toBe(true);
  const offer2 = ev(g, 'propMallOffers(2)').find(o => o.id === 'yunduan');
  expect(offer2.sharePct).toBe(0.10);
  expect(offer2.traffic).toBe(1.35);
  expect(offer2.entryFee).toBe(170000);
  expect(offer2.freeMonths).toBe(1);
  const plan = ev(g, "propMallEnterPlan(2, 'yunduan')");
  const cash0 = ev(g, 'GAME.sel.cash()');
  const r = ev(g, "propMallEnter(2, 'yunduan')");
  expect(r.ok).toBe(true);
  expect(ev(g, 'GAME.sel.cash()')).toBe(cash0 - plan.netCash);
  expect(ev(g, 'GAME.state.stores.list[1].status')).toBe('装修中');
  ev(g, 'GAME.mut.time.advanceDays(5)');
  expect(ev(g, 'GAME.state.stores.list[1].status')).toBe('营业中');
  expect(ev(g, 'propTrafficFactor(2)')).toBe(1.35);
  expect(ev(g, 'storeOpsTrafficFactor(GAME.state.stores.list[1])')).toBe(1.35);
  // 免租月里保底免、分成照交：日分成 = 5800 × 10% = 580；差额退 720-580=140/天
  const cash1 = ev(g, 'GAME.sel.cash()');
  ev(g, 'GAME.mut.time.advanceDays(10)');
  expect(ev(g, 'GAME.sel.cash()')).toBe(cash1 + 140 * 10);
  // 免租用完后：日租 = 保底 570 + 分成 580 = 1150，差额补交 430/天
  ev(g, 'GAME.mut.time.advanceDays(25)'); // 免租 30 天用完（已用 15 天）
  expect(ev(g, 'propLeaseOf(2).freeDaysLeft')).toBe(0);
  expect(ev(g, 'propDailyRent(2)')).toBe(1150);
  const cash2 = ev(g, 'GAME.sel.cash()');
  ev(g, 'GAME.mut.time.advanceDays(10)');
  expect(ev(g, 'GAME.sel.cash()')).toBe(cash2 - 430 * 10);
});

test('自建商业地产：拿地建设分笔付、建成招商收租、推广、抵押、整栋卖掉', () => {
  const g = richGame(20000000);
  const plan = ev(g, "propDevPlan('广州', '科学城', 'S')");
  expect(plan.ok).toBe(true);
  expect(plan.landCost).toBe(600 * 2500);
  expect(plan.buildCost).toBe(600 * 4500);
  expect(plan.firstPayment).toBe(plan.landCost + Math.round(plan.buildCost * 0.4));
  const cash0 = ev(g, 'GAME.sel.cash()');
  const r = ev(g, "propDevStart('广州', '科学城', 'S')");
  expect(r.ok).toBe(true);
  expect(ev(g, 'GAME.sel.cash()')).toBe(cash0 - plan.firstPayment);
  const pid = r.project.id;
  // 推进到建成（180 天工期，工程款节点自动付）
  ev(g, 'GAME.mut.time.advanceDays(200)');
  const proj = ev(g, 'GAME.state.stores.property.projects[0]');
  expect(proj.status).toBe('招商收租');
  expect(proj.buildPaid).toBe(plan.buildCost);
  expect(proj.occupancy).toBeGreaterThanOrEqual(0.35);
  expect(proj.rentCollected).toBeGreaterThan(0);
  const pf = ev(g, 'propPortfolio()');
  expect(pf.projects[0].monthlyNet).toBeGreaterThan(0);
  expect(pf.monthlyRentIn).toBe(pf.projects[0].monthlyNet);
  // 收租真进账：再过 30 天现金增加（无其他支出时）
  const cash1 = ev(g, 'GAME.sel.cash()');
  ev(g, 'GAME.mut.time.advanceDays(30)');
  expect(ev(g, 'GAME.sel.cash()')).toBeGreaterThan(cash1);
  // 招商推广涨出租率
  const occ0 = ev(g, 'GAME.state.stores.property.projects[0].occupancy');
  if (occ0 < proj.occCap) {
    expect(ev(g, `propDevPromo('${pid}')`).ok).toBe(true);
    expect(ev(g, 'GAME.state.stores.property.projects[0].occupancy')).toBeGreaterThan(occ0);
    expect(ev(g, `propDevPromo('${pid}')`).ok).toBe(false); // 90 天冷却
  }
  // 抵押借钱、卖掉先还贷款
  const mp = ev(g, `propMortgagePlan('project', '${pid}')`);
  expect(mp.ok).toBe(true);
  expect(ev(g, `propMortgageAsset('project', '${pid}')`).ok).toBe(true);
  const sell = ev(g, `propDevSellPlan('${pid}')`);
  expect(sell.mortgageBalance).toBe(mp.loanAmount);
  const cash2 = ev(g, 'GAME.sel.cash()');
  expect(ev(g, `propDevSell('${pid}')`).ok).toBe(true);
  expect(ev(g, 'GAME.sel.cash()')).toBe(cash2 + sell.netProceeds);
  expect(ev(g, 'GAME.state.stores.property.projects.length')).toBe(0);
});

test('自建地产工程款付不出停工，现金宽裕自动复工', () => {
  const g = richGame(3000000);
  const r = ev(g, "propDevStart('广州', '科学城', 'S')"); // 先付 258 万
  expect(r.ok).toBe(true);
  ev(g, 'GAME.state.money.cash = 100000'); // 第二笔 108 万付不出
  ev(g, 'GAME.mut.time.advanceDays(120)'); // 过半节点
  const proj = ev(g, 'GAME.state.stores.property.projects[0]');
  expect(proj.paused).toBe(true);
  expect(proj.progressDays).toBe(90);
  ev(g, 'GAME.mut.money.earn(3000000, "复工注资")');
  ev(g, 'GAME.mut.time.advanceDays(100)');
  const proj2 = ev(g, 'GAME.state.stores.property.projects[0]');
  expect(proj2.paused).toBe(false);
  expect(proj2.status).toBe('招商收租');
});

test('旧档懒补齐与存档往返：状态随 stores 克隆，恢复不回头补扣', () => {
  const g = richGame(8000000);
  ev(g, 'propBuyStore(2, { mortgage: true })');
  ev(g, "propDevStart('广州', '科学城', 'S')");
  ev(g, 'GAME.mut.time.advanceDays(10)');
  const snapshot = ev(g, 'JSON.stringify(GAME.state.stores)');
  const cash0 = ev(g, 'GAME.sel.cash()');
  // 新局读入旧档 stores（含 property 与门店 property）
  const g2 = newGame();
  ev(g2, `GAME.state.stores = JSON.parse(${JSON.stringify(snapshot)})`);
  ev(g2, 'GAME.state.money.cash = ' + cash0);
  ev(g2, 'GAME.mut.time.advanceDays(10)'); // 第 224 天
  expect(ev(g2, 'propRestore()')).toBeTruthy();
  expect(ev(g2, 'propLeaseOf(2).mode')).toBe('owned');
  expect(ev(g2, 'GAME.state.stores.property.projects.length')).toBe(1);
  expect(ev(g2, 'GAME.state.stores.property.mortgages.length')).toBe(1);
  // 恢复后推进一天只结一天租金差额，不回头补扣读档前的日子
  const cash1 = ev(g2, 'GAME.sel.cash()');
  ev(g2, 'GAME.mut.time.advanceDays(1)');
  expect(ev(g2, 'GAME.sel.cash()')).toBe(cash1 + (720 - 60));
  // 完全没有 property 键的旧档：读数照旧、不崩
  const g3 = newGame();
  seedStores(g3);
  expect(ev(g3, 'propLeaseOf(1).monthlyRent')).toBe(31200);
  expect(ev(g3, 'propRestore()')).toBeNull();
  expect(ev(g3, 'propPortfolio().assetValue')).toBe(0);
});

test('界面文案只写游戏世界的事，家底卡与单店卡入口齐全', () => {
  const g = richGame(20000000);
  ev(g, "propDevStart('广州', '科学城', 'S')");
  const detail = ev(g, 'storeOpsDetailHTML(2)');
  expect(detail).toContain('铺子与租金');
  expect(detail).toContain('data-prop-act="talk"');
  expect(detail).toContain('data-prop-act="buy"');
  expect(detail).toContain('data-prop-act="mallEnter"');
  const card = ev(g, 'renderPropertyPortfolioCard()');
  expect(card).toContain('物业家底');
  expect(card).toContain('拿地盖楼');
  expect(card).toContain('data-prop-act="devStart"');
  const banned = ['三层架构', 'GOAP', 'Utility AI', '决策引擎', '规则引擎', '状态机', 'LLM',
    '模型口径', '内部模型', '指挥中心', '工作台皮肤', '系数', 'tick', 'ledger'];
  for (const w of banned) {
    expect(detail).not.toContain(w);
    expect(card).not.toContain(w);
  }
});
