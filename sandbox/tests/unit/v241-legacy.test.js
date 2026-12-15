/* v2.41 遗留收尾深测（代码组 C）：
 * ① 综合体合同到期提醒 + 续约谈判（保底涨幅/分成/免租/铺位，谈崩撤店或搬迁）；
 * ② 自家店入驻自建地产免租金（门店省租、地产少收，不双计，外部租户照常收租）；
 * ③ 联名分成逐单实账（逐单明细、7 天对账单、欠账补付逐笔可查）。
 * 全部真账；旧档缺字段自愈、默认开局零变化。 */
import { test, expect } from 'vitest';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createGame, ev } from './harness.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
function newGame() {
  const g = createGame();
  runInContext(fs.readFileSync(path.join(SB, 'storeops', 'storeops.js'), 'utf8'), g, { filename: 'storeops.js' });
  runInContext(fs.readFileSync(path.join(SB, 'storeops', 'property.js'), 'utf8'), g, { filename: 'property.js' });
  runInContext(fs.readFileSync(path.join(SB, 'marketing', 'abtest.js'), 'utf8'), g, { filename: 'abtest.js' });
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
  ev(g, `GAME.mut.money.earn(${amount || 5000000}, "v241注资")`);
  return g;
}
function J(g, code) { return JSON.parse(ev(g, `JSON.stringify(${code})`)); }

test('综合体续约谈成：到期提醒、三轮还价、签约补押金、到期后新条件真账', () => {
  const g = richGame();
  ev(g, "propMallNegotiate(2, 'yunduan', 'share')");    // 分成 12%→10%
  ev(g, "propMallNegotiate(2, 'yunduan', 'position')"); // 主入口铺位
  expect(ev(g, "propMallEnter(2, 'yunduan')").ok).toBe(true);
  ev(g, 'GAME.mut.time.advanceDays(5)');
  expect(ev(g, 'propLeaseOf(2).mode')).toBe('mall');
  expect(ev(g, 'propDailyRent(2)')).toBe(570 + 580); // 保底 17100/30 + 分成 5800×10%
  const html0 = ev(g, 'propDetailHTML(2)');
  expect(html0).toContain('data-prop-act="mallRenewStart"');
  expect(html0).toContain('data-prop-act="mallWithdraw"');
  expect(html0).toContain('主入口铺位');
  // 合同还剩很久时招商部不谈
  expect(ev(g, 'propMallRenewStart(2)').ok).toBe(false);
  // 把到期日挪到 60 天后：日推进提醒续约
  ev(g, `var _p = GAME.state.stores.list[1].property;
    _p.endDay = GAME.sel.day() + 60; _p.expiryWarnedFor = null;`);
  ev(g, 'GAME.mut.time.advanceDays(1)');
  const log = J(g, 'GAME.state.stores.property.log');
  expect(log.some(x => x.kind === 'expiryWarn' && x.note.includes('招商部谈续约'))).toBe(true);
  // 开谈：招商部开口保底涨、分成加
  const t = ev(g, 'propMallRenewStart(2)');
  expect(t.ok).toBe(true);
  expect(t.talk.askBasePct).toBeGreaterThan(0);
  expect(t.talk.askShareDelta).toBe(0.02); // 评分 4.6，分成开口加 2 个点
  expect(t.talk.positionUpNow).toBe(true);
  // 还低价：没谈成，招商部让一截
  const o1 = ev(g, "propMallRenewOffer(2, { basePct: -0.03, shareDelta: -0.01, freeMonths: 2, position: 'keep', termYears: 3 })");
  expect(o1.agreed).toBe(false);
  expect(o1.counter.basePct).toBeLessThan(t.talk.askBasePct);
  // 还到够底线：保底涨 5%、分成加 1 个点、免 1 个月、保住主入口、续 3 年
  const o2 = ev(g, "propMallRenewOffer(2, { basePct: 0.05, shareDelta: 0.01, freeMonths: 1, position: 'keep', termYears: 3 })");
  expect(o2.agreed).toBe(true);
  const plan = ev(g, 'propMallRenewSignPlan(2)');
  expect(plan.ok).toBe(true);
  expect(plan.newBasePerSqm).toBe(99.75);            // 95 × 1.05
  expect(plan.newBaseMonthly).toBe(17955);           // 180 × 99.75
  expect(plan.newSharePct).toBe(0.11);               // 10% + 1 个点
  expect(plan.depositDue).toBe(17955 * 3);
  expect(plan.depositTopUp).toBe(17955 * 3 - 17100 * 3);
  expect(plan.positionFee).toBe(0);                  // 本来就在主入口
  const cash0 = ev(g, 'GAME.sel.cash()');
  const endDay = ev(g, 'propLeaseOf(2).endDay');
  expect(plan.effectiveDay).toBe(endDay + 1);
  expect(ev(g, 'propMallRenewSign(2)').ok).toBe(true);
  expect(ev(g, 'GAME.sel.cash()')).toBe(cash0 - plan.depositTopUp); // 只补押金
  expect(ev(g, 'propDailyRent(2)')).toBe(1150);      // 到期前照旧交租，不提前涨
  expect(ev(g, 'propDetailHTML(2)')).toContain('续约已经签了');
  // 推进到生效日：新保底/分成/免租落地
  const dayNow = ev(g, 'GAME.sel.day()');
  ev(g, `GAME.mut.time.advanceDays(${plan.effectiveDay - dayNow})`);
  const lease = ev(g, 'propLeaseOf(2)');
  expect(lease.rentPerSqm).toBe(99.75);
  expect(lease.mall.sharePct).toBe(0.11);
  expect(lease.mall.traffic).toBe(1.35);             // 主入口保住
  expect(lease.freeDaysLeft).toBe(29); // 生效日当天已免掉 1 天保底
  expect(lease.endDay).toBe(endDay + 3 * 365);
  expect(lease.mallRenewalPending).toBeNull();
  // 免租月：保底免、分成照交 5800×11%=638，差额退 720-638=82/天
  const cash1 = ev(g, 'GAME.sel.cash()');
  ev(g, 'GAME.mut.time.advanceDays(10)');
  expect(ev(g, 'GAME.sel.cash()')).toBe(cash1 + 82 * 10);
  expect(ev(g, 'typeof GAME.mut.property.mallRenewStart')).toBe('function');
});

test('综合体谈崩：提前撤扣违约金、谈崩撤只扣清场费、也可搬去街铺', () => {
  const g = richGame();
  expect(ev(g, "propMallEnter(1, 'binjiang')").ok).toBe(true); // 保底 260×75=19500，押金 58500
  ev(g, 'GAME.mut.time.advanceDays(5)');
  ev(g, 'GAME.state.stores.list[0].property.endDay = GAME.sel.day() + 30;');
  // 没谈崩、合同没到期硬撤：扣清场费 + 两个月保底
  const early = ev(g, 'propMallWithdrawPlan(1)');
  expect(early.penalty).toBe(19500 * 2);
  expect(early.netBack).toBe(58500 - 20000 - 39000);
  // 三轮还低价谈崩
  expect(ev(g, 'propMallRenewStart(1)').ok).toBe(true);
  const bad = "{ basePct: -0.03, shareDelta: -0.01, freeMonths: 2, position: 'main', termYears: 3 }";
  expect(ev(g, `propMallRenewOffer(1, ${bad})`).broken).toBeFalsy();
  expect(ev(g, `propMallRenewOffer(1, ${bad})`).broken).toBeFalsy();
  expect(ev(g, `propMallRenewOffer(1, ${bad})`).broken).toBe(true);
  expect(ev(g, 'propMallRenewStart(1)').ok).toBe(false); // 冷却中
  // 谈崩撤店：只扣清场费，押金退回真进账，之后不再交租
  const plan = ev(g, 'propMallWithdrawPlan(1)');
  expect(plan.penalty).toBe(0);
  expect(plan.netBack).toBe(38500);
  const cash0 = ev(g, 'GAME.sel.cash()');
  expect(ev(g, 'propMallWithdraw(1)').ok).toBe(true);
  expect(ev(g, 'GAME.sel.cash()')).toBe(cash0 + 38500);
  expect(ev(g, 'GAME.state.stores.list[0].status')).toBe('已关店');
  expect(ev(g, 'propLeaseOf(1).mode')).toBe('closed');
  expect(ev(g, 'propDailyRent(1)')).toBe(0);
  expect(ev(g, 'propTrafficFactor(1)')).toBe(0);
  ev(g, 'GAME.mut.time.advanceDays(10)');
  expect(ev(g, 'GAME.sel.cash()')).toBe(cash0 + 38500); // 撤店后日推进不动钱

  // 谈崩也可以搬去街铺，综合体合同了结
  const g2 = richGame();
  ev(g2, "propMallEnter(2, 'binjiang')");
  ev(g2, 'GAME.mut.time.advanceDays(5)');
  ev(g2, 'GAME.state.stores.list[1].property.endDay = GAME.sel.day() + 30;');
  ev(g2, 'propMallRenewStart(2)');
  for (let i = 0; i < 3; i++) ev(g2, `propMallRenewOffer(2, ${bad})`);
  expect(ev(g2, 'propLeaseOf(2).mallTalk.status')).toBe('broken');
  const mv = ev(g2, "propRelocate(2, '天河员村')");
  expect(mv.ok).toBe(true);
  expect(ev(g2, 'propLeaseOf(2).mode')).toBe('lease');
  expect(ev(g2, 'propLeaseOf(2).mallTalk')).toBeNull();
});

test('自家店入驻自建地产免租金：门店省租、地产少收、不双计', () => {
  const g = richGame(20000000);
  const dev = ev(g, "propDevStart('广州', '科学城', 'S')");
  expect(dev.ok).toBe(true);
  const pid = dev.project.id;
  ev(g, 'GAME.mut.time.advanceDays(200)');
  expect(ev(g, 'GAME.state.stores.property.projects[0].status')).toBe('招商收租');
  // 上海店搬不进广州的楼
  expect(ev(g, `propDevHousePlan(1, '${pid}')`).ok).toBe(false);
  // 把出租率定到九成、冻住月度爬坡，账算得清清楚楚
  ev(g, `var _proj = GAME.state.stores.property.projects[0];
    _proj.occupancy = 0.9; _proj.lastOccDay = GAME.sel.day() + 10000;`);
  const plan = ev(g, `propDevHousePlan(2, '${pid}')`);
  expect(plan.ok).toBe(true);
  expect(plan.marketRentMonthly).toBe(180 * 85);     // 这块铺面租给外人每月 15300
  expect(plan.savedRentMonthly).toBe(21600);         // 门店原来月租 180×120
  // 外部净收租：入驻前 min(600×0.9,600)=540㎡，入驻后 min(540,600-180)=420㎡
  expect(plan.externalNetBefore).toBe(Math.round(540 * 85 * 0.75));
  expect(plan.externalNetAfter).toBe(Math.round(420 * 85 * 0.75));
  expect(plan.forgoneNetMonthly).toBe(plan.externalNetBefore - plan.externalNetAfter);
  const cash0 = ev(g, 'GAME.sel.cash()');
  const r = ev(g, `propDevHouseStore(2, '${pid}')`);
  expect(r.ok).toBe(true);
  expect(r.note).toContain('只记一遍');
  expect(ev(g, 'GAME.sel.cash()')).toBe(cash0 - 45000 + 43200); // 搬运装修 - 旧押金退回
  expect(ev(g, 'propLeaseOf(2).mode')).toBe('selfDev');
  expect(ev(g, 'propLeaseOf(2).monthlyRent')).toBe(0);
  expect(ev(g, 'propDailyRent(2)')).toBe(0);
  expect(ev(g, 'propTrafficFactor(2)')).toBe(0);     // 关门搬入中
  const pf = ev(g, 'propPortfolio()');
  expect(pf.selfDev.length).toBe(1);
  expect(pf.projects[0].selfTenants.length).toBe(1);
  expect(pf.projects[0].selfArea).toBe(180);
  expect(pf.projects[0].marketRentForgoneMonthly).toBe(15300);
  expect(pf.projects[0].monthlyNet).toBe(plan.externalNetAfter); // 外部租户照常、按剩余面积收
  expect(ev(g, `propDevSellPlan('${pid}')`).ok).toBe(false);     // 自家店住着不能卖楼
  const detail = ev(g, 'propDetailHTML(2)');
  // 搬入中先显示搬家；开业后显示免租金明示
  ev(g, 'GAME.mut.time.advanceDays(5)');
  expect(ev(g, 'GAME.state.stores.list[1].status')).toBe('营业中');
  expect(ev(g, 'propTrafficFactor(2)')).toBe(1.06);
  const detail2 = ev(g, 'propDetailHTML(2)');
  expect(detail2).toContain('免租金');
  expect(detail2).toContain('只记一遍');
  expect(ev(g, 'renderPropertyPortfolioCard()')).toContain('住在楼里免租金');
  // 30 天真账：门店租金全退 720×30，地产只收外部净租金 26775，没有内部转账
  const cash1 = ev(g, 'GAME.sel.cash()');
  ev(g, 'GAME.mut.time.advanceDays(30)');
  expect(ev(g, 'GAME.sel.cash()')).toBe(cash1 + 720 * 30 + plan.externalNetAfter);
  // 搬出自家楼：铺面腾出来，改回交租
  expect(ev(g, "propRelocate(2, '天河员村')").ok).toBe(true);
  expect(ev(g, 'propLeaseOf(2).mode')).toBe('lease');
  expect(ev(g, 'GAME.state.stores.property.projects[0].selfTenants.length')).toBe(0);
  expect(detail).toContain('正在搬家');
});

test('联名分成逐单实账：逐单明细、7 天对账单、欠账补付、结束总账', () => {
  const g = newGame();
  ev(g, `GAME.state.stores.list = [
      { id: 1, name: '行无疆·广州1店', city: '广州', status: '营业中', revenue: 9000, profit: 2000, health: 90, seats: 80 },
      { id: 2, name: '行无疆·客村店', city: '广州', status: '营业中', revenue: 7000, profit: 1500, health: 88, seats: 60 },
      { id: 3, name: '行无疆·江南西店', city: '广州', status: '营业中', revenue: 6000, profit: 1200, health: 85, seats: 70 },
      { id: 4, name: '行无疆·体育西店', city: '广州', status: '营业中', revenue: 5000, profit: 1000, health: 82, seats: 60 }
    ];
    GAME.state.money.cash = 2000000;
    GAME.state.sim2.cust = { dayStats: {} };
    for (var d = 214; d <= 227; d++) {
      GAME.state.sim2.cust.dayStats[d] = {};
      GAME.state.stores.list.forEach(function (s) {
        GAME.state.sim2.cust.dayStats[d][s.id] = { paid: 200, revC: 10000 * 100 };
      });
    }`);
  const tick = (day) => ev(g, `GAME.state.time.day = ${day}; abDayTick(${day});`);
  const r = J(g, "GAME.mut.brand.signCollab('shancha', { days: 14 })");
  expect(r.ok).toBe(true);
  expect(ev(g, 'GAME.state.money.cash')).toBe(2000000 - 30000);
  // 记 3 天：每店每天 200 单里联名 20 单，每单联名部分 ¥50、分成 ¥15
  tick(217);
  let col = J(g, 'abBrandState().collabs[0]');
  expect(col.orderLedger.length).toBe(20 * 4 * 3);
  expect(col.orderLedger[0].amountC).toBe(5000);
  expect(col.orderLedger[0].shareC).toBe(1500);
  expect(col.orderLedger[0].source).toBe('实账');
  expect(col.orderLedger.every(e => e.paidDay != null)).toBe(true);
  expect(col.sharePaid).toBe(3600);
  expect(ev(g, 'GAME.state.money.cash')).toBe(2000000 - 30000 - 3600);
  let stmt = J(g, `GAME.mut.brand.collabStatement('${r.collab.id}')`);
  expect(stmt.ok).toBe(true);
  expect(stmt.currentCycle.orders).toBe(240);
  expect(stmt.currentCycle.collabSales).toBe(12000);
  expect(stmt.currentCycle.shareDue).toBe(3600);
  expect(stmt.recentOrders.length).toBe(20);
  // 第一期 7 天对账单
  tick(221);
  col = J(g, 'abBrandState().collabs[0]');
  expect(col.statements.length).toBe(1);
  expect(col.statements[0].orders).toBe(560);
  expect(col.statements[0].collabSales).toBe(28000);
  expect(col.statements[0].shareDue).toBe(8400);
  expect(col.statements[0].sharePaid).toBe(8400);
  expect(col.statements[0].shareOwed).toBe(0);
  expect(col.sharePaid).toBe(8400);
  // 现金见底：当天逐单分成记欠账，明细标未付；有钱了补付并逐单标已付
  ev(g, 'GAME.state.money.cash = 0');
  tick(222);
  col = J(g, 'abBrandState().collabs[0]');
  expect(col.shareOwed).toBe(1200);
  expect(col.orderLedger.filter(e => e.day === 221 && e.paidDay == null).length).toBe(80);
  ev(g, 'GAME.state.money.cash = 500000');
  tick(223);
  col = J(g, 'abBrandState().collabs[0]');
  expect(col.shareOwed).toBe(0);
  expect(col.sharePaid).toBe(8400 + 2400);
  expect(col.orderLedger.every(e => e.paidDay != null)).toBe(true);
  // 联名结束：第二期对账单 + 总账对得上
  tick(228);
  col = J(g, 'abBrandState().collabs[0]');
  expect(col.status).toBe('已结束');
  expect(col.statements.length).toBe(2);
  expect(col.summary.collabOrders).toBe(1120);
  expect(col.summary.shareDue).toBe(16800);
  stmt = J(g, `GAME.mut.brand.collabStatement('${r.collab.id}')`);
  expect(stmt.totals.orders).toBe(1120);
  expect(stmt.totals.collabSales).toBe(56000);
  expect(stmt.totals.shareDue).toBe(16800);
  expect(stmt.sharePaidCash).toBe(16800);
  expect(stmt.shareOwedCash).toBe(0);
  const html = ev(g, 'abCenterHTML()');
  expect(html).toContain('逐单');
  expect(html).toContain('对账');
});

test('旧档缺字段自愈与默认开局零变化', () => {
  const g = richGame();
  const cash0 = ev(g, 'GAME.sel.cash()');
  // 没碰过物业/品牌：看界面不建状态、不动钱
  expect(ev(g, 'propDetailHTML(2)')).toContain('铺子与租金');
  expect(ev(g, 'abCenterHTML()')).toContain('品牌联名');
  expect(ev(g, 'GAME.state.stores.list[1].property')).toBeFalsy();
  expect(ev(g, 'abBrandHasState()')).toBe(false);
  ev(g, 'GAME.mut.time.advanceDays(10)');
  expect(ev(g, 'GAME.sel.cash()')).toBe(cash0);
  // 旧档综合体店：没有 mallTalk/selfDev/positionUp，续约谈判照常开
  ev(g, `GAME.state.stores.list[1].property = {
      mode: 'mall', rentPerSqm: 95, depositHeld: 51300, signedDay: 100,
      endDay: GAME.sel.day() + 30, termYears: 3, escPct: 0.03, freeDaysLeft: 0,
      talk: null, owned: null, relocatingUntil: null, dipUntil: null, arrears: 0,
      mall: { key: 'yunduan', name: '广州·云端中心', basePerSqm: 95, sharePct: 0.10, traffic: 1.35, entryFee: 170000 }
    };`);
  expect(ev(g, 'propLeaseOf(2).mallTalk')).toBeNull();
  expect(ev(g, 'propLeaseOf(2).selfDev')).toBeNull();
  const t = ev(g, 'propMallRenewStart(2)');
  expect(t.ok).toBe(true);
  expect(t.talk.positionUpNow).toBe(true); // 来客 1.35 = 主入口铺位，旧档也能认出来
  // 旧档联名：没有逐单明细/对账单字段，接着记不崩
  const g2 = newGame();
  ev(g2, `GAME.state.stores.list = [
      { id: 1, name: '行无疆·广州1店', city: '广州', status: '营业中', revenue: 10000, profit: 2000, health: 90, seats: 80 }
    ];
    GAME.state.money.cash = 1000000;
    GAME.state.sim2.cust = { dayStats: { 214: { 1: { paid: 100, revC: 10000 * 100 } } } };`);
  expect(J(g2, "GAME.mut.brand.signCollab('shancha', { days: 14 })").ok).toBe(true);
  ev(g2, `var _c = abBrandState().collabs[0];
    delete _c.orderLedger; delete _c.statements; delete _c.cycleStartDay; delete _c.settleCycleDays;`);
  ev(g2, 'GAME.state.time.day = 215; abDayTick(215);');
  const col = J(g2, 'abBrandState().collabs[0]');
  expect(col.orderLedger.length).toBe(10); // 100 单里联名 10 单
  expect(col.sharePaid).toBe(300);         // 10000×10%×30%
  // 界面文案不出现实现说法
  const banned = ['三层架构', 'GOAP', 'Utility AI', '决策引擎', '规则引擎', '状态机', 'LLM',
    '模型口径', '内部模型', '指挥中心', '工作台皮肤', '系数', 'tick', 'ledger'];
  for (const html of [ev(g, 'propDetailHTML(2)'), ev(g, 'renderPropertyPortfolioCard()'), ev(g2, 'abCenterHTML()')]) {
    for (const w of banned) expect(html).not.toContain(w);
  }
});
