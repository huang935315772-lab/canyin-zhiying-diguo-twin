/* v2.22 新牌子首店选址开业：点位口径（扩张商圈 / 业态面积 / 月租
 * 面积×¥120）、¥180,000 筹备金真花记品牌账流水、新店真实并入
 * （门店总数/广州数/员工个体/营收字段）、防重复、资金不足零副作用、
 * 旧档停在待选址可续、近况卡选址入口与文案。
 * 加载方式同 v220-brands.test.js；emp3 单独加载验员工个体生成。 */
import { test, expect } from 'vitest';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createGame, ev } from './harness.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const BRANDS_SRC = fs.readFileSync(path.join(SB, 'brands', 'brands.js'), 'utf8');
const EMP3_SRC = fs.readFileSync(path.join(SB, 'employee', 'emp3.js'), 'utf8');
const SIM_SRC = fs.readFileSync(path.join(SB, 'sim.js'), 'utf8');
function newGame(cash = 5000000, withEmp3 = false) {
  const g = createGame();
  runInContext(BRANDS_SRC, g, { filename: 'brands.js' });
  if (withEmp3) {
    runInContext(SIM_SRC, g, { filename: 'sim.js' }); // emp3 状态挂在 SIM 的 sim2 上
    runInContext(EMP3_SRC, g, { filename: 'emp3.js' });
  }
  ev(g, 'seedTalent()');
  ev(g, `GAME.state.money.cash = ${cash};
    GAME.state.stores.total = 68; GAME.state.stores.gz = 8;
    GAME.state.stores.byCity = { '深圳': 1, '成都': 0, '上海': 2, '北京': 2, '杭州': 1 };
    GAME.state.stores.list = [
      { id: 1, name: '行无疆·广州1店', city: '广州', zone: '天河', kind: '粉面', revenue: 5200, health: 90, rating: 4.6, staff: 12, seats: 54, area: 180, mgr: '马俊杰', status: '营业中' },
      { id: 2, name: '行无疆·广州2店', city: '广州', zone: '海珠', kind: '快餐', revenue: 6100, health: 88, rating: 4.5, staff: 12, seats: 60, area: 210, mgr: '罗美玲', status: '营业中', brandId: 'main' }
    ];`);
  return g;
}
const cash = g => ev(g, 'GAME.state.money.cash');
const brand = (g, id) => ev(g, `GAME.sel.brandById('${id}')`);
const headId = g => ev(g, 'GAME.mut.brands.headCandidates(20)[0].id');
/* 走完整前置：立项 → 批钱 → 档口达线 → 评审通过 → 批筹备金 → 到期待选址 */
function readyBrand(g, opts = {}) {
  const o = Object.assign({ kind: '茶饮', name: '青禾茶饮', hostStoreId: 1, headEmpId: headId(g), budget: 60000 }, opts);
  const r = ev(g, `GAME.mut.brands.propose(${JSON.stringify(o)})`);
  if (!r.ok) throw new Error('propose failed: ' + JSON.stringify(r));
  const id = r.brand.id;
  ev(g, `GAME.mut.brands.approveSeed('${id}'); GAME.mut.brands.startPilot('${id}', ${o.hostStoreId})`);
  for (let i = 0; i < 21; i++) {
    ev(g, `GAME.mut.brands.pilotRecord('${id}', { day: ${214 + i}, orders: 100, hostOrders: 1000, costRate: 33, foodComplaints: 0 })`);
  }
  ev(g, `GAME.mut.brands.pilotVerdict('${id}')`);
  const pr = ev(g, `GAME.mut.brands.promoteStage('${id}', 'first')`);
  if (!pr.ok) throw new Error('promote failed: ' + JSON.stringify(pr));
  ev(g, 'GAME.mut.time.advanceDays(14)');
  if (brand(g, id).firstStore.status !== '待选址开业') throw new Error('not ready: ' + JSON.stringify(brand(g, id).firstStore));
  return id;
}

test('点位：3 个可选点位，商圈来自扩张表、面积在业态基准±10、月租=面积×120、押金2个月租、合计正好180000', () => {
  const g = newGame();
  const id = readyBrand(g);
  const sites = ev(g, `GAME.sel.brandFirstStoreSites('${id}')`);
  expect(sites).toHaveLength(3);
  const zones = ev(g, `PLAN_CITIES['广州']`);
  for (const s of sites) {
    expect(s.city).toBe('广州'); // 档口在广州，首店先在广州选
    expect(zones).toContain(s.zone);
    expect(s.area).toBeGreaterThanOrEqual(50); // 茶饮基准 60 ±10
    expect(s.area).toBeLessThanOrEqual(70);
    expect(s.rentMonthly).toBe(s.area * 120); // 与日结算月租同口径
    expect(s.deposit).toBe(s.rentMonthly * 2);
    expect(s.fitOut).toBe(86000);
    expect(s.equipment).toBe(30000);
    expect(s.fitOut + s.equipment + s.deposit + s.prep).toBe(180000);
    expect(s.totalCost).toBe(180000);
    expect(s.prep).toBeGreaterThan(0);
    expect(s.score).toBeGreaterThanOrEqual(72);
    expect(s.score).toBeLessThanOrEqual(91);
    expect(s.expectedFlow).toBeGreaterThan(0);
    expect(s.staff).toBeGreaterThanOrEqual(8);
    expect(s.seats).toBeGreaterThan(0);
    expect(s.mgr).toBeTruthy();
  }
  expect(new Set(sites.map(s => s.siteId)).size).toBe(3);
  // 同一牌子每次看同一组点位（旧档/重开页面不换点位）
  expect(ev(g, `GAME.sel.brandFirstStoreSites('${id}')`)).toEqual(sites);
  // 筹备中不能开业，钱和店都不动
  const g2 = newGame();
  const o = { kind: '烘焙', name: '麦香里', hostStoreId: 1, headEmpId: headId(g2), budget: 60000 };
  const id2 = ev(g2, `GAME.mut.brands.propose(${JSON.stringify(o)})`).brand.id;
  ev(g2, `GAME.mut.brands.approveSeed('${id2}'); GAME.mut.brands.startPilot('${id2}', 1)`);
  for (let i = 0; i < 21; i++) ev(g2, `GAME.mut.brands.pilotRecord('${id2}', { day: ${214 + i}, orders: 100, hostOrders: 1000, costRate: 36, foodComplaints: 0 })`);
  ev(g2, `GAME.mut.brands.pilotVerdict('${id2}'); GAME.mut.brands.promoteStage('${id2}', 'first')`);
  const cash0 = cash(g2);
  const early = ev(g2, `GAME.mut.brands.openFirstStore('${id2}')`);
  expect(early.ok).toBe(false);
  expect(early.reason).toContain('还在筹备');
  expect(cash(g2)).toBe(cash0);
  expect(ev(g2, 'GAME.state.stores.list.length')).toBe(2);
});

test('选址开业全链路：180000真花记流水不重复扣现金、新店并入总数+1广州+1、字段齐全、重复点不重复开不重复扣', () => {
  const g = newGame(5000000, true);
  const id = readyBrand(g);
  const sites = ev(g, `GAME.sel.brandFirstStoreSites('${id}')`);
  const site = sites[1];
  const cash0 = cash(g);
  const spent0 = brand(g, id).budget.spent;
  const avail0 = ev(g, `GAME.sel.brandBudget('${id}').available`);
  expect(avail0).toBeGreaterThanOrEqual(180000); // 筹备金已在品牌账上
  const r = ev(g, `GAME.mut.brands.openFirstStore('${id}', '${site.siteId}')`);
  expect(r.ok).toBe(true);
  expect(r.totalCost).toBe(180000);
  expect(r.fromBrandAccount).toBe(180000);
  expect(r.fromCash).toBe(0);
  expect(cash(g)).toBe(cash0); // 筹备金批的时候已扣现金，开业不双扣
  const b = brand(g, id);
  expect(b.budget.spent).toBe(spent0 + 180000);
  expect(ev(g, `GAME.sel.brandBudget('${id}').available`)).toBe(avail0 - 180000);
  const openLedger = b.budget.ledger.filter(e => e.type.startsWith('首店') && e.type !== '首店筹备金');
  expect(openLedger.map(e => e.type)).toEqual(['首店装修', '首店设备', '首店押金', '首店开业准备']);
  expect(openLedger.reduce((n, e) => n + e.amount, 0)).toBe(180000);
  expect(openLedger.find(e => e.type === '首店押金').amount).toBe(site.deposit);
  expect(openLedger.every(e => e.fromCash === 0)).toBe(true);
  // 新店真实并入
  const store = r.store;
  expect(store.name).toBe(`青禾茶饮·${site.zone}店`);
  expect(store.brandId).toBe(id);
  expect(store.city).toBe('广州');
  expect(store.zone).toBe(site.zone);
  expect(store.kind).toBe('茶饮');
  expect(store.area).toBe(site.area);
  expect(store.seats).toBe(site.seats);
  expect(store.staff).toBe(site.staff);
  expect(store.mgr).toBe(site.mgr);
  expect(store.rentMonthly).toBe(site.rentMonthly);
  expect(store.status).toBe('营业中');
  expect(store.health).toBeGreaterThan(0);
  expect(store.rating).toBe(4.3);
  expect(store.revenue).toBeGreaterThan(0); // 营收模拟能跑到这家店的字段齐全
  expect(typeof store.lat).toBe('number');
  expect(typeof store.lng).toBe('number');
  expect(store.open).toBeTruthy();
  expect(ev(g, 'GAME.state.stores.list.length')).toBe(3);
  expect(ev(g, 'GAME.state.stores.total')).toBe(69);
  expect(ev(g, 'GAME.state.stores.gz')).toBe(9);
  expect(ev(g, `GAME.sel.brandStoreCount('${id}')`)).toBe(1);
  expect(b.storeIds).toEqual([store.id]);
  expect(b.stage).toBe('first');
  expect(b.firstStore.status).toBe('已开业');
  expect(b.firstStore.storeId).toBe(store.id);
  expect(b.firstStore.openDay).toBe(228);
  // 档口记录从借档口的店撤掉
  expect(ev(g, `GAME.state.stores.list[0].pilotBrands.length`)).toBe(0);
  // emp3 员工个体开业当天生成，人数与店里员工数一致，含店长
  const staffList = ev(g, `GAME.state.sim2.emp3.staff[${store.id}]`);
  expect(staffList).toHaveLength(store.staff);
  expect(staffList.filter(e => e.role === 'manager')).toHaveLength(1);
  expect(staffList.every(e => e.storeId === store.id)).toBe(true);
  // 重复点：不重复开店、不重复扣钱
  const again = ev(g, `GAME.mut.brands.openFirstStore('${id}', '${site.siteId}')`);
  expect(again.ok).toBe(true);
  expect(again.already).toBe(true);
  expect(again.store.id).toBe(store.id);
  expect(cash(g)).toBe(cash0);
  expect(brand(g, id).budget.spent).toBe(spent0 + 180000);
  expect(ev(g, 'GAME.state.stores.list.length')).toBe(3);
  expect(ev(g, 'GAME.state.stores.total')).toBe(69);
  expect(ev(g, `GAME.sel.brandFirstStoreSites('${id}')`)).toEqual([]);
  // 营收模拟能跑到这家店：客流估算为正，日结算租金 = 面积×120/30 与选址月租一致
  expect(ev(g, `SIM.expectedTraffic(GAME.sel.storeById(${store.id}), 229)`)).toBeGreaterThan(0);
  const settle = ev(g, `SIM.settleDay(GAME.sel.storeById(${store.id}), 229)`);
  expect(settle.storeId).toBe(store.id);
  expect(settle.rent).toBe(site.area * 120 / 30);
  expect(settle.rent * 30).toBe(site.rentMonthly);
});

test('品牌账不够差额补现金真扣；品牌账+现金都补不起拒绝且零副作用；假点位拒绝', () => {
  // 品牌账只剩 100000 能花，差 80000 从集团现金补
  const g = newGame();
  const id = readyBrand(g);
  ev(g, `var __b = GAME.sel.brandById('${id}'); __b.budget.spent = __b.budget.funded - 100000; GAME.state.money.cash = 500000;`);
  const site = ev(g, `GAME.sel.brandFirstStoreSites('${id}')`)[0];
  const r = ev(g, `GAME.mut.brands.openFirstStore('${id}', '${site.siteId}')`);
  expect(r.ok).toBe(true);
  expect(r.fromBrandAccount).toBe(100000);
  expect(r.fromCash).toBe(80000);
  expect(cash(g)).toBe(420000);
  const openLedger = brand(g, id).budget.ledger.filter(e => e.type.startsWith('首店') && e.type !== '首店筹备金');
  expect(openLedger.reduce((n, e) => n + e.fromCash, 0)).toBe(80000);
  expect(openLedger.reduce((n, e) => n + e.fromBrandAccount, 0)).toBe(100000);

  // 品牌账只剩 100000、现金只有 50000：补不起，零副作用
  const g2 = newGame();
  const id2 = readyBrand(g2);
  ev(g2, `var __b2 = GAME.sel.brandById('${id2}'); __b2.budget.spent = __b2.budget.funded - 100000; GAME.state.money.cash = 50000;`);
  const snap = JSON.stringify(brand(g2, id2));
  const poor = ev(g2, `GAME.mut.brands.openFirstStore('${id2}')`);
  expect(poor.ok).toBe(false);
  expect(poor.reason).toContain('补');
  expect(cash(g2)).toBe(50000);
  expect(JSON.stringify(brand(g2, id2))).toBe(snap);
  expect(ev(g2, 'GAME.state.stores.list.length')).toBe(2);
  expect(ev(g2, 'GAME.state.stores.total')).toBe(68);
  expect(brand(g2, id2).firstStore.status).toBe('待选址开业');
  // 假点位拒绝，同样零副作用
  const fake = ev(g2, `GAME.mut.brands.openFirstStore('${id2}', '广州|不存在的商圈')`);
  expect(fake.ok).toBe(false);
  expect(JSON.stringify(brand(g2, id2))).toBe(snap);
  expect(cash(g2)).toBe(50000);
});

test('旧档停在待选址：字段缺失补齐后可继续选址开业；非广州档口在当地选址且按城计数同步', () => {
  const g = newGame();
  ev(g, `GAME.state.stores.list.push({ id: 3, name: '行无疆·深圳1店', city: '深圳', zone: '福田', kind: '茶饮', revenue: 5800, health: 88, rating: 4.4, staff: 10, seats: 44, area: 150, mgr: '朱晓燕', status: '营业中' });
    GAME.state.brands = { seq: 5, _day: 228, list: [
      { id: 'main', name: '行无疆', stage: 'mature', source: 'main', approvalStatus: '已批准', tmStatus: 'registered' },
      { id: 'old1', name: '云汀茶饮', kind: '茶饮', stage: 'first', approvalStatus: '已批准', tmStatus: 'registered',
        budget: { approved: 240000, funded: 240000, spent: 20000, stageCap: 240000, ledger: [] },
        firstStore: { status: '待选址开业', hostStoreId: 3 } }
    ] };`);
  ev(g, 'brandRestore()');
  const b0 = brand(g, 'old1');
  expect(b0.firstStore.budget).toBe(180000); // 缺失字段补齐
  const sites = ev(g, `GAME.sel.brandFirstStoreSites('old1')`);
  expect(sites).toHaveLength(3);
  expect(sites.every(s => s.city === '深圳')).toBe(true); // 档口在深圳，首店在深圳选
  expect(sites.every(s => ev(g, `PLAN_CITIES['深圳']`).includes(s.zone))).toBe(true);
  const cash0 = cash(g);
  const r = ev(g, `GAME.mut.brands.openFirstStore('old1', '${sites[0].siteId}')`);
  expect(r.ok).toBe(true);
  expect(r.store.city).toBe('深圳');
  expect(r.store.name).toBe(`云汀茶饮·${sites[0].zone}店`);
  expect(cash(g)).toBe(cash0);
  expect(ev(g, 'GAME.state.stores.total')).toBe(69);
  expect(ev(g, 'GAME.state.stores.gz')).toBe(8); // 不是广州店，广州数不动
  expect(ev(g, `GAME.sel.ourStoreCountByCity('深圳')`)).toBe(2);
  expect(brand(g, 'old1').firstStore.status).toBe('已开业');
});

test('近况卡：待选址出现点位与选址开业入口，开业后显示首店信息且入口消失；文案只写游戏世界的事', () => {
  const g = newGame();
  const id = readyBrand(g);
  const render = () => {
    g.__el = { innerHTML: '', querySelector: () => null, querySelectorAll: () => [] };
    ev(g, 'brandsCenterHome(__el)');
    return g.__el.innerHTML;
  };
  let html = render();
  const sites = ev(g, `GAME.sel.brandFirstStoreSites('${id}')`);
  expect(html).toContain('首店筹备好了，接下来选址开业');
  expect(html).toContain(`data-brand-site="${id}"`);
  expect(html).toContain('data-brand-act="open-first"');
  expect(html).toContain('选址开业');
  for (const s of sites) {
    expect(html).toContain(`广州·${s.zone}`);
    expect(html).toContain(`${s.area}㎡`);
  }
  expect(html).toContain('月租');
  expect(html).toContain('评分');
  const r = ev(g, `GAME.mut.brands.openFirstStore('${id}', '${sites[0].siteId}')`);
  expect(r.ok).toBe(true);
  html = render();
  expect(html).not.toContain('data-brand-act="open-first"');
  expect(html).toContain(`首店在广州·${sites[0].zone}`);
  expect(html).toContain('开业');
  expect(html).toContain(r.store.mgr);
  expect(html).toContain('独立首店');
  for (const bad of ['宿主店', '品牌矩阵', '副品牌', '状态机', '决策引擎', '规则引擎', '工作台皮肤', '模型口径', '内部模型']) {
    expect(html).not.toContain(bad);
  }
});
