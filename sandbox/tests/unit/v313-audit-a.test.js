/* twin v3.13 深查 A 组回归：研发新品闭环、会员分层唤醒、外卖评分
 * 曝光、拓展筹开、营销预算复盘。先红后绿——每条对应一处确认的
 * 漏洞：假类型绕拦截、拒绝留副作用、坏档放大账、两条开店路径
 * 同商圈双开、租约递增与日租金双计、外卖曝光错进堂食来客。 */
import { test, expect } from 'vitest';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createGame, ev } from './harness.js';
import { createGameWithNewMods } from './newmods-harness.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const load = (g, f) => runInContext(fs.readFileSync(path.join(SB, f), 'utf8'), g, { filename: f });
const J = (g, code) => JSON.parse(ev(g, `JSON.stringify(${code})`));
const cash = g => ev(g, 'GAME.state.money.cash');

/* ---------- 研发新品闭环 ---------- */
const INV = [
  ['五花肉（冷鲜）', '50,000 斤', '120 斤'], ['鸡蛋', '80,000 个', '300 个'],
  ['食用油（大豆）', '20,000 升', '60 升'], ['面粉（高筋）', '30,000 斤', '90 斤'],
  ['大米（东北）', '40,000 斤', '150 斤'], ['青菜（时令）', '20,000 斤', '200 斤'],
  ['辣椒（干）', '5,000 斤', '10 斤'], ['花椒', '2,000 斤', '4 斤'],
  ['鸡精/调味包', '60,000 包', '200 包'], ['冻品虾仁', '8,000 斤', '20 斤'],
];
function dishGame() {
  const g = createGame();
  for (const f of ['customer/customers.js', 'member/member.js', 'dish/dishes.js', 'dish/dish-ui.js']) load(g, f);
  ev(g, 'seedTalent()'); ev(g, 'enrichEMP()');
  ev(g, 'GAME.state.inventory.items = ' + JSON.stringify(INV));
  ev(g, `GAME.state.stores.list = [
    { id: 1, name: '行无疆·广州1店', city: '广州', health: 88, rating: 4.6, todayCust: 0, status: '营业中' },
    { id: 2, name: '行无疆·深圳1店', city: '深圳', health: 87, rating: 4.5, todayCust: 0, status: '营业中' }
  ]; GAME.state.money.cash = 500000;`);
  ev(g, 'custState()'); ev(g, 'memberState()'); ev(g, 'dishState()');
  return g;
}
function dishAdvance(g, days) {
  for (let i = 0; i < days; i++) {
    ev(g, `GAME.state.stores.list.forEach(s => s.todayCust = 800);
      GAME.state.time.day += 1; dishDayTick(GAME.state.time.day);`);
  }
}
function dishToReview(g) {
  const d = J(g, `GAME.mut.dishes.deepStartResearch({ name: '酸汤虾仁', cat: '热菜',
    mainInv: '冻品虾仁', recipe: [{ inv: '冻品虾仁', qty: 0.3 }, { inv: '青菜（时令）', qty: 0.2 }],
    price: 48, difficulty: 1, budgetTier: 'ample' })`);
  dishAdvance(g, d.rd.cycleDays + 1);
  expect(J(g, `GAME.mut.dishes.deepTasting("${d.id}", {})`).ok).toBe(true);
  dishAdvance(g, 1);
  expect(ev(g, `dishById("${d.id}").rd.flow.review.pass`)).toBe(true);
  return d.id;
}

test('研发假类型不绕拦截：坏价/坏配方/坏难度收回界内，试点假价假天数不落 NaN 账', () => {
  const g = dishGame();
  const d = J(g, `GAME.mut.dishes.deepStartResearch({ name: '坏菜', cat: '热菜',
    recipe: [{ inv: '冻品虾仁', qty: '999' }, { inv: '青菜（时令）', qty: 999 }],
    price: 'abc', difficulty: 'abc', budgetTier: '__proto__' })`);
  expect(d).toBeTruthy();
  expect(Number.isFinite(d.price)).toBe(true);
  expect(d.price).toBeGreaterThan(0);
  expect(Number.isFinite(d.rd.budget)).toBe(true);
  expect(Number.isFinite(d.rd.cycleDays)).toBe(true);
  expect(d.rd.difficulty).toBeGreaterThanOrEqual(1);
  expect(d.rd.difficulty).toBeLessThanOrEqual(3);
  for (const r of d.recipe) {
    expect(typeof r.qty).toBe('number');
    expect(r.qty).toBeGreaterThan(0);
    expect(r.qty).toBeLessThanOrEqual(5);
  }
  expect(ev(g, '({}).polluted')).toBeUndefined();

  const g2 = dishGame();
  const id = dishToReview(g2);
  // 评审已出、配方没改：不许反复请人试吃重掷口味分，拒绝零副作用
  const cash0 = cash(g2);
  const again = J(g2, `GAME.mut.dishes.deepTasting("${id}", { servings: 'abc' })`);
  expect(again.ok).toBe(false);
  expect(cash(g2)).toBe(cash0);
  // 试点假价/假天数：按菜价与默认天数收口，不许 NaN 绕过食材钱拦截
  const tr = J(g2, `GAME.mut.dishes.startTrial("${id}", { storeIds: [1], days: 'abc', trialPrice: 'abc', acceptUnstable: true })`);
  expect(tr).toBeTruthy();
  expect(Number.isFinite(tr.trialPrice)).toBe(true);
  expect(tr.trialPrice).toBe(48);
  expect(tr.daysPlanned).toBeGreaterThanOrEqual(3);
  expect(tr.daysPlanned).toBeLessThanOrEqual(5);
  dishAdvance(g2, 6);
  const rep = J(g2, `dishTrialReport("${id}")`);
  expect(Number.isFinite(rep.revenue)).toBe(true);
  expect(rep.revenue).toBeGreaterThan(0);
  expect(ev(g2, `dishState().trials["${id}"].status`)).toBe('待裁决');
});

test('上市评审被菜位满拦下零副作用：试点仍待裁决，腾出位子还能上市或淘汰', () => {
  const g = dishGame();
  const id = dishToReview(g);
  expect(ev(g, `GAME.mut.dishes.startTrial("${id}", { storeIds: [1], days: 3, trialPrice: 44, acceptUnstable: true })`)).toBeTruthy();
  dishAdvance(g, 4);
  expect(ev(g, `dishState().trials["${id}"].status`)).toBe('待裁决');
  const menu0 = ev(g, 'dishState().menu.slice()');
  ev(g, `dishState().menu = Array.from({ length: 12 }, (_, i) => 'fake' + i);`);
  expect(ev(g, `GAME.mut.dishes.trialDecide("${id}", "launch")`)).toBe(false);
  expect(ev(g, `dishState().trials["${id}"].status`)).toBe('待裁决'); // 不许先改状态再失败
  expect(ev(g, `dishState().menu.indexOf("${id}")`)).toBe(-1);
  ev(g, `dishState().menu = ${JSON.stringify(menu0)};`);
  expect(ev(g, `GAME.mut.dishes.trialDecide("${id}", "launch")`)).toBe(true);
  expect(ev(g, `dishState().menu.indexOf("${id}") >= 0`)).toBe(true);
  expect(ev(g, `dishState().trials["${id}"].status`)).toBe('已上架');
});

/* ---------- 会员分层唤醒 ---------- */
test('会员坏档活动行不放大：行合计不超活动总额，结算发券核销账对得上', () => {
  const g = createGame();
  load(g, 'customer/customers.js'); ev(g, 'custState()');
  load(g, 'member/member.js'); ev(g, 'memberState(); GAME.state.money.cash = 1000000;');
  ev(g, `var st = memberState();
    st.layer.campaigns = [{ id: 'x', kind: 'birthday', state: 'open', startDay: 200,
      settleDay: 214, targeted: 3000, returned: 780, touch: 0,
      rows: Array.from({ length: 20 }, () => ({ tier: 'black', targeted: 3000,
        returned: 780, couponEach: 60, spend: 0 })) }];
    membLayerClean(st);`);
  const camp = J(g, 'memberState().layer.campaigns[0]');
  expect(camp.rows.reduce((n, r) => n + r.targeted, 0)).toBeLessThanOrEqual(camp.targeted);
  expect(camp.rows.reduce((n, r) => n + r.returned, 0)).toBeLessThanOrEqual(camp.returned);
  for (const r of camp.rows) expect(r.couponEach).toBeLessThanOrEqual(50); // 生日黑金券面
  const cash0 = cash(g);
  ev(g, 'membLayerDayTick(memberState(), 214)');
  const totals = J(g, 'memberState().layer.totals');
  expect(totals.redeemed).toBeLessThanOrEqual(780);
  expect(totals.issued).toBeGreaterThanOrEqual(totals.redeemed + totals.expiredCoupons);
  // 现金变化与净现金账一分不差（消费进账、券与食材出账同日净额落账）
  expect(cash(g) - cash0).toBe(totals.netCash);
});

/* ---------- 外卖评分曝光 ---------- */
test('外卖坏档不白拿曝光：未来封签不生效，活动增幅与复盘账收回界内', () => {
  const g = createGame();
  load(g, 'delivery.js'); load(g, 'competition/rivals.js'); load(g, 'platform/platforms.js');
  ev(g, `GAME.mut.platforms.signContract('meituan', {});
    var st = platformState();
    st.shopOps.seals.meituan = { status: '生效', startDay: 9999, untilDay: 9999, paidTotal: 0 };
    st.campaigns.push({ id: 'bad', platformId: 'meituan', kind: 'manjian', status: '进行中',
      startDay: 200, endDay: 9999, boost: 999, cost: 0, orders: 0, totalOrders: 1000000,
      revenueTotal: 1e12, netTotal: 1e12, foodTotal: 0, subsidyMerchantTotal: 0 });`);
  expect(J(g, `platFoodSealInfo('meituan')`).active).toBe(false);
  expect(ev(g, `platCampaignFactor('meituan', 214)`)).toBeLessThanOrEqual(1.35);
  const review = J(g, `platCampaignReview('meituan', 'bad')`);
  expect(review.incrementalOrders).toBeLessThanOrEqual(review.totalOrders);
  expect(review.profit).toBeLessThan(1e9);
  // 逐单假数收口：一单金额/评分/出餐时长不许天文数进结算账
  const o = J(g, `platRecordOrder(1, 'meituan', { amount: 1e9, rating: 999, cookMin: -50, distKm: -9 })`);
  expect(o.amount).toBeLessThanOrEqual(1100);
  expect(o.rating).toBeLessThanOrEqual(5);
  expect(o.netReceivable).toBeLessThanOrEqual(1100);
});

/* ---------- 拓展筹开 ---------- */
function expandGame(cashAmt = 5000000) {
  const g = createGame();
  ev(g, 'seedTalent()');
  ev(g, `GAME.state.money.cash = ${cashAmt}`);
  return g;
}

test('筹开与批量扩张同商圈互斥：两条路谁先占了，另一条不许同商圈再开', () => {
  // 筹开先占科学城：批量计划轮到科学城时立项被拦、零副作用
  const g = expandGame(50000000);
  expect(J(g, `expPrepStart('广州', '科学城', '快餐')`).ok).toBe(true);
  // planSeq 1..3 的批量商圈不含科学城，id=4 含科学城（planAreas 轮换）
  for (let i = 0; i < 3; i++) expect(ev(g, `!!createPlan('广州', 1)`)).toBe(true);
  const plans0 = ev(g, 'PLANS.length');
  const cash0 = cash(g);
  expect(ev(g, `createPlan('广州', 3)`)).toBeNull();
  expect(ev(g, 'PLANS.length')).toBe(plans0);
  expect(cash(g)).toBe(cash0);

  // 批量先占：筹开同商圈被拦，不落筹开账
  const g2 = expandGame(50000000);
  for (let i = 0; i < 4; i++) ev(g2, `createPlan('广州', 3)`);
  const blocked = J(g2, `expPrepStart('广州', '科学城', '快餐')`);
  expect(blocked.ok).toBe(false);
  expect(ev(g2, 'GAME.state.cross.expPrep')).toBeUndefined();
  // 没撞上的商圈照常筹开
  expect(J(g2, `expPrepStart('深圳', '海岸城', '茶饮')`).ok).toBe(true);
});

test('筹开坏档清洗：零租约条款不被改写、装修预算不为零、项目号不重号', () => {
  const g = expandGame();
  ev(g, `expPrepRestore({ seq: 0, projects: [
    { id: 'prep-9', city: '广州', area: '科学城', kind: '快餐', stage: '装修工程',
      areaSqm: 120, rentMonthly: 14400, build: { budget: 0, days: 30, paid: [false, false, false] },
      lease: { signedDay: 214, freeDays: 0, depositMonths: 0, escalatePct: 0, termYears: 5 } },
    { id: 'prep-9', city: '广州', area: '科学城', kind: '快餐', stage: '选址评估' }
  ] })`);
  const st = J(g, 'expPrepState(false)');
  expect(st.projects).toHaveLength(1); // 重号项目只留一本账
  expect(st.seq).toBeGreaterThanOrEqual(9);
  expect(st.projects[0].lease.freeDays).toBe(0);
  expect(st.projects[0].lease.depositMonths).toBe(0);
  expect(st.projects[0].lease.escalatePct).toBe(0);
  expect(st.projects[0].build.budget).toBeGreaterThan(0);
});

test('租约递增只扣增量：满一年后按天补递增那一截，不与日租金双计、重复打开不重扣', () => {
  const g = expandGame(20000000);
  const id = J(g, `expPrepStart('广州', '科学城', '快餐')`).project.id;
  expect(J(g, `expPrepSign('${id}')`).ok).toBe(true);
  const view0 = J(g, 'expPrepInfo()').projects.find(p => p.id === id);
  const base = view0.rentMonthly;
  const pct = view0.lease.escalatePct;
  expect(pct).toBeGreaterThan(0);
  // 走完装修证照设备开业（同 v3.12 全流程节奏）
  expect(J(g, `expPrepBuildPay('${id}', 0)`).ok).toBe(true);
  expect(J(g, `expPrepCertApply('${id}', 'license')`).ok).toBe(true);
  ev(g, 'GAME.state.time.day += 40');
  expect(J(g, `expPrepBuildPay('${id}', 1)`).ok).toBe(true);
  expect(J(g, `expPrepCertApply('${id}', 'food')`).ok).toBe(true);
  ev(g, 'GAME.state.time.day += 12');
  expect(J(g, `expPrepCertApply('${id}', 'fire')`).ok).toBe(true);
  expect(J(g, `expPrepBuildPay('${id}', 2)`).ok).toBe(true);
  expect(J(g, `expPrepEquip('${id}')`).ok).toBe(true);
  ev(g, 'GAME.state.time.day += 8');
  const opened = J(g, `expPrepOpen('${id}')`);
  expect(opened.ok).toBe(true);
  // 快进到起租满一年再过 30 天：只补递增增量 (base*pct% /30)*30
  const rentStart = ev(g, `expPrepState(false).projects[0].lease.rentStartDay`);
  ev(g, `GAME.state.time.day = ${rentStart + 365 + 30}`);
  const cash0 = cash(g);
  const view = J(g, 'expPrepInfo()').projects.find(p => p.id === id);
  const expectIncr = Math.round(base * pct / 100 / 30 * 30);
  expect(cash0 - cash(g)).toBeGreaterThan(0);
  expect(Math.abs((cash0 - cash(g)) - expectIncr)).toBeLessThanOrEqual(2);
  expect(view.rentMonthly).toBe(Math.round(base * (1 + pct / 100)));
  const cash1 = cash(g);
  J(g, 'expPrepInfo()');
  expect(cash(g)).toBe(cash1); // 重复打开不重扣
  // 再过 10 天只多扣 10 天增量
  ev(g, 'GAME.state.time.day += 10');
  J(g, 'expPrepInfo()');
  expect(Math.abs((cash1 - cash(g)) - Math.round(base * pct / 100 / 30 * 10))).toBeLessThanOrEqual(2);
});

/* ---------- 营销预算复盘 ---------- */
function mktGame() {
  const g = createGameWithNewMods();
  load(g, 'marketing/abtest.js');
  load(g, 'platform/platforms.js');
  ev(g, `GAME.state.time.day = 214; GAME.state.money.cash = 2000000;
    GAME.state.stores.list = [
      { id: 1, name: '行无疆·广州1店', city: '广州', status: '营业中', revenue: 9000, health: 90, seats: 80 }
    ]; custState();`);
  return g;
}

test('外卖曝光渠道增量进平台单量：八成进平台、两成顺路到店，平台曝光真抬高且封顶', () => {
  const g = mktGame();
  expect(ev(g, 'platExposureFactor()')).toBe(1);
  const c = J(g, `GAME.mut.brand.createCampaign('delivery', { budget: 10000, days: 7, startOffset: 1 })`).campaign;
  J(g, `GAME.mut.brand.reviewCreative('${c.id}', '行无疆招牌菜现做现上桌，外卖到家也热乎。')`);
  expect(J(g, `GAME.mut.brand.launchCampaign('${c.id}', {})`).ok).toBe(true);
  const dine = ev(g, 'abTrafficFactor(1, 215)');
  expect(dine).toBeGreaterThan(1); // 两成顺路到店
  expect(dine).toBeLessThanOrEqual(1.031); // 不许整份增量进堂食
  ev(g, 'GAME.state.time.day = 215');
  const f = ev(g, 'platExposureFactor()');
  expect(f).toBeGreaterThan(1);
  expect(f).toBeLessThanOrEqual(1.20);
  // 堂食渠道照旧进堂食来客、不进平台曝光
  const g2 = mktGame();
  const c2 = J(g2, `GAME.mut.brand.createCampaign('dinein', { budget: 10000, days: 7 })`).campaign;
  J(g2, `GAME.mut.brand.reviewCreative('${c2.id}', '行无疆招牌菜现做现上桌，欢迎来尝。')`);
  expect(J(g2, `GAME.mut.brand.launchCampaign('${c2.id}', {})`).ok).toBe(true);
  expect(ev(g2, 'abTrafficFactor(1, 214)')).toBeGreaterThan(1);
  expect(ev(g2, 'platExposureFactor()')).toBe(1);
});

test('营销预算取消不白占份额：退八成后不退的两成仍算已花，份额不被反复占用', () => {
  const g = mktGame();
  expect(J(g, `GAME.mut.brand.setBudget({ period: 'month', total: 60000 })`).ok).toBe(true);
  const c = J(g, `GAME.mut.brand.createCampaign('delivery', { budget: 10000, days: 7, startOffset: 1 })`).campaign;
  J(g, `GAME.mut.brand.reviewCreative('${c.id}', '行无疆招牌菜现做现上桌，外卖到家也热乎。')`);
  expect(J(g, `GAME.mut.brand.launchCampaign('${c.id}', {})`).ok).toBe(true);
  expect(J(g, `GAME.mut.brand.cancelCampaign('${c.id}')`).refund).toBe(8000);
  const row = J(g, 'GAME.mut.brand.budgetView()').rows.find(r => r.channel === 'delivery');
  expect(row.spent).toBe(2000); // 物料定金两成真花了，预算账要认
  expect(row.remaining).toBe(row.alloc - 2000);
});
