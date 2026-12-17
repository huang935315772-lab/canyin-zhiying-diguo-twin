/* v2.23 新牌子复制开店：首店开满 30 天且健康/评分达线才准再开，
 * 点位 2 同城新商圈 + 1 异城、筹备金复用首店 ¥180,000 四笔构成
 * （品牌账先出、差额现金补并记批额到账）、新店真实并入、
 * stage first→replicate→scale（5 家）、间隔 21 天、重复点 already、
 * 资金不足/假点位/frozen/watch 拦截零副作用、旧档停 first 可续走。
 * 加载方式同 v222-brandfirst.test.js。 */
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
function newGame(cashAmt = 5000000, withEmp3 = false) {
  const g = createGame();
  runInContext(BRANDS_SRC, g, { filename: 'brands.js' });
  if (withEmp3) {
    runInContext(SIM_SRC, g, { filename: 'sim.js' });
    runInContext(EMP3_SRC, g, { filename: 'emp3.js' });
  }
  ev(g, 'seedTalent()');
  ev(g, `GAME.state.money.cash = ${cashAmt};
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
const gate = (g, id) => ev(g, `GAME.sel.brandCopyGate('${id}')`);
/* 走完整前置并开出首店（第 228 天开业），返回品牌 id */
function firstOpenedBrand(g) {
  const o = { kind: '茶饮', name: '青禾茶饮', hostStoreId: 1, headEmpId: headId(g), budget: 60000 };
  const r = ev(g, `GAME.mut.brands.propose(${JSON.stringify(o)})`);
  if (!r.ok) throw new Error('propose failed: ' + JSON.stringify(r));
  const id = r.brand.id;
  ev(g, `GAME.mut.brands.approveSeed('${id}'); GAME.mut.brands.startPilot('${id}', 1)`);
  for (let i = 0; i < 21; i++) {
    ev(g, `GAME.mut.brands.pilotRecord('${id}', { day: ${214 + i}, orders: 100, hostOrders: 1000, costRate: 33, foodComplaints: 0 })`);
  }
  ev(g, `GAME.mut.brands.pilotVerdict('${id}'); GAME.mut.brands.promoteStage('${id}', 'first')`);
  ev(g, 'GAME.mut.time.advanceDays(14)');
  const site = ev(g, `GAME.sel.brandFirstStoreSites('${id}')`)[0];
  const opened = ev(g, `GAME.mut.brands.openFirstStore('${id}', '${site.siteId}')`);
  if (!opened.ok) throw new Error('openFirst failed: ' + JSON.stringify(opened));
  return id;
}

test('门槛：首店没开满30天不准再开并明示还差几天；满30天达线后点位2同城新商圈+1异城、口径复用首店', () => {
  const g = newGame();
  const id = firstOpenedBrand(g);
  const firstZone = brand(g, id).firstStore.zone;
  let gt = gate(g, id);
  expect(gt.ok).toBe(false);
  expect(gt.daysLeft).toBe(30);
  expect(gt.lines.join('')).toContain('还差 30 天');
  // 没到门槛硬开：拒绝且零副作用
  const snap = JSON.stringify(brand(g, id));
  const early = ev(g, `GAME.mut.brands.openCopyStore('${id}')`);
  expect(early.ok).toBe(false);
  expect(JSON.stringify(brand(g, id))).toBe(snap);
  expect(ev(g, 'GAME.state.stores.list.length')).toBe(3);
  ev(g, 'GAME.mut.time.advanceDays(29)');
  gt = gate(g, id);
  expect(gt.ok).toBe(false);
  expect(gt.daysLeft).toBe(1);
  ev(g, 'GAME.mut.time.advanceDays(1)');
  gt = gate(g, id);
  expect(gt.ok).toBe(true);
  expect(gt.storeCount).toBe(1);
  expect(gt.health).toBeGreaterThanOrEqual(70);
  expect(gt.rating).toBeGreaterThanOrEqual(4.0);
  const sites = ev(g, `GAME.sel.brandCopySites('${id}')`);
  expect(sites).toHaveLength(3);
  expect(sites.filter(s => s.city === '广州')).toHaveLength(2); // 同城新商圈
  expect(sites.filter(s => s.city !== '广州')).toHaveLength(1); // 异城一个
  for (const s of sites) {
    expect(s.zone).not.toBe(firstZone); // 不跟首店同商圈
    expect(s.area).toBeGreaterThanOrEqual(50);
    expect(s.area).toBeLessThanOrEqual(70);
    expect(s.rentMonthly).toBe(s.area * 120);
    expect(s.deposit).toBe(s.rentMonthly * 2);
    expect(s.fitOut + s.equipment + s.deposit + s.prep).toBe(180000);
    expect(s.totalCost).toBe(180000);
    expect(s.score).toBeGreaterThanOrEqual(72);
    expect(s.score).toBeLessThanOrEqual(91);
    expect(s.seq).toBe(2);
  }
  expect(new Set(sites.map(s => s.siteId)).size).toBe(3);
  expect(ev(g, `GAME.sel.brandCopySites('${id}')`)).toEqual(sites); // 同一轮同一组
  // 健康/评分不达线也拦，并给出数
  ev(g, `GAME.state.stores.list.find(s => s.brandId === '${id}').health = 60;`);
  gt = gate(g, id);
  expect(gt.ok).toBe(false);
  expect(gt.lines.join('')).toContain('健康 60');
});

test('再开一家全链路：品牌账先出差额现金补真扣、四笔流水合计180000、新店并入、stage进replicate、重复点already、间隔内开下一家被拦', () => {
  const g = newGame(5000000, true);
  const id = firstOpenedBrand(g);
  ev(g, 'GAME.mut.time.advanceDays(30)');
  const avail0 = ev(g, `GAME.sel.brandBudget('${id}').available`);
  expect(avail0).toBe(60000); // 批了240000、首店花了180000
  const sites = ev(g, `GAME.sel.brandCopySites('${id}')`);
  const site = sites.find(s => s.city === '广州');
  const cash0 = cash(g);
  const spent0 = brand(g, id).budget.spent;
  const r = ev(g, `GAME.mut.brands.openCopyStore('${id}', '${site.siteId}')`);
  expect(r.ok).toBe(true);
  expect(r.totalCost).toBe(180000);
  expect(r.fromBrandAccount).toBe(60000);
  expect(r.fromCash).toBe(120000);
  expect(cash(g)).toBe(cash0 - 120000); // 差额真扣现金
  const b = brand(g, id);
  expect(b.budget.spent).toBe(spent0 + 180000);
  expect(ev(g, `GAME.sel.brandBudget('${id}').available`)).toBe(0);
  expect(b.frozen).toBe(false); // 拍板的开店钱不误触发停钱
  const copyLedger = b.budget.ledger.filter(e => e.type.startsWith('再开一家') && e.type !== '再开一家补款到账');
  expect(copyLedger.map(e => e.type)).toEqual(['再开一家装修', '再开一家设备', '再开一家押金', '再开一家开业准备']);
  expect(copyLedger.reduce((n, e) => n + e.amount, 0)).toBe(180000);
  expect(copyLedger.reduce((n, e) => n + e.fromBrandAccount, 0)).toBe(60000);
  expect(copyLedger.reduce((n, e) => n + e.fromCash, 0)).toBe(120000);
  expect(b.budget.ledger.filter(e => e.type === '再开一家补款到账').reduce((n, e) => n + e.amount, 0)).toBe(120000);
  // 新店真实并入
  const store = r.store;
  expect(store.name).toBe(`青禾茶饮·${site.zone}店`);
  expect(store.brandId).toBe(id);
  expect(store.kind).toBe('茶饮');
  expect(store.rentMonthly).toBe(site.rentMonthly);
  expect(store.status).toBe('营业中');
  expect(store.revenue).toBeGreaterThan(0);
  expect(ev(g, 'GAME.state.stores.list.length')).toBe(4);
  expect(ev(g, 'GAME.state.stores.total')).toBe(70); // 68 + 首店 + 第二家
  expect(ev(g, 'GAME.state.stores.gz')).toBe(10);
  expect(ev(g, `GAME.sel.brandStoreCount('${id}')`)).toBe(2);
  expect(b.stage).toBe('replicate');
  expect(b.copyStores).toHaveLength(1);
  expect(b.copyStores[0].storeId).toBe(store.id);
  expect(b.copyStores[0].seq).toBe(2);
  const staffList = ev(g, `GAME.state.sim2.emp3.staff[${store.id}]`);
  expect(staffList).toHaveLength(store.staff);
  expect(staffList.filter(e => e.role === 'manager')).toHaveLength(1);
  // 营收模拟能跑到这家店，租金口径与选址一致
  expect(ev(g, `SIM.expectedTraffic(GAME.sel.storeById(${store.id}), 259)`)).toBeGreaterThan(0);
  expect(ev(g, `SIM.settleDay(GAME.sel.storeById(${store.id}), 259).rent`)).toBe(site.area * 120 / 30);
  const cashAfterOpen = cash(g); // 日结算已跑过一笔，以此为重复点前基线
  // 重复点同一点位：already，不重复开不重复扣
  const again = ev(g, `GAME.mut.brands.openCopyStore('${id}', '${site.siteId}')`);
  expect(again.ok).toBe(true);
  expect(again.already).toBe(true);
  expect(again.store.id).toBe(store.id);
  expect(cash(g)).toBe(cashAfterOpen); // 重复点不再扣钱
  expect(brand(g, id).budget.spent).toBe(spent0 + 180000);
  expect(ev(g, 'GAME.state.stores.list.length')).toBe(4);
  // 间隔没满开下一家：拦且零副作用
  const gt = gate(g, id);
  expect(gt.ok).toBe(false);
  expect(gt.daysLeft).toBe(21);
  const snap = JSON.stringify(brand(g, id));
  const tooSoon = ev(g, `GAME.mut.brands.openCopyStore('${id}')`);
  expect(tooSoon.ok).toBe(false);
  expect(tooSoon.reason).toContain('再等 21 天');
  expect(JSON.stringify(brand(g, id))).toBe(snap);
  expect(cash(g)).toBe(cashAfterOpen);
});

test('可多次复制：每家隔21天走同一链路，开到5家stage进scale，店名商圈不重样', () => {
  const g = newGame();
  const id = firstOpenedBrand(g);
  ev(g, 'GAME.mut.time.advanceDays(30)');
  for (let n = 2; n <= 5; n++) {
    const site = ev(g, `GAME.sel.brandCopySites('${id}')`)[0];
    const r = ev(g, `GAME.mut.brands.openCopyStore('${id}', '${site.siteId}')`);
    expect(r.ok).toBe(true);
    expect(r.storeCount).toBe(n);
    expect(brand(g, id).stage).toBe(n >= 5 ? 'scale' : 'replicate');
    if (n < 5) ev(g, 'GAME.mut.time.advanceDays(21)');
  }
  const stores = ev(g, `GAME.sel.brandStores('${id}')`);
  expect(stores).toHaveLength(5);
  expect(new Set(stores.map(s => s.name)).size).toBe(5);
  expect(new Set(stores.map(s => s.city + '|' + s.zone)).size).toBe(5);
  expect(brand(g, id).copyStores).toHaveLength(4);
  expect(ev(g, 'GAME.state.stores.total')).toBe(73); // 68 + 这个牌子 5 家
});

test('资金不足/假点位/frozen：全部拒绝且零副作用，gate明示还差多少钱', () => {
  const g = newGame();
  const id = firstOpenedBrand(g);
  ev(g, 'GAME.mut.time.advanceDays(30)');
  ev(g, 'GAME.state.money.cash = 50000;'); // 品牌账剩60000 + 现金50000 < 180000
  let gt = gate(g, id);
  expect(gt.ok).toBe(false);
  expect(gt.shortfall).toBe(70000);
  expect(gt.lines.join('')).toContain('还差');
  const snap = JSON.stringify(brand(g, id));
  const poor = ev(g, `GAME.mut.brands.openCopyStore('${id}')`);
  expect(poor.ok).toBe(false);
  expect(JSON.stringify(brand(g, id))).toBe(snap);
  expect(cash(g)).toBe(50000);
  expect(ev(g, 'GAME.state.stores.list.length')).toBe(3);
  // 钱够了但点位是假的
  ev(g, 'GAME.state.money.cash = 5000000;');
  const fake = ev(g, `GAME.mut.brands.openCopyStore('${id}', '广州|不存在的商圈')`);
  expect(fake.ok).toBe(false);
  expect(JSON.stringify(brand(g, id))).toBe(snap);
  expect(cash(g)).toBe(5000000);
  // 钱停住了
  ev(g, `GAME.sel.brandById('${id}').frozen = true;`);
  gt = gate(g, id);
  expect(gt.ok).toBe(false);
  expect(gt.lines.join('')).toContain('钱先停住了');
  const frozen = ev(g, `GAME.mut.brands.openCopyStore('${id}')`);
  expect(frozen.ok).toBe(false);
  expect(ev(g, 'GAME.state.stores.list.length')).toBe(3);
  expect(cash(g)).toBe(5000000);
});

test('负责人离任进watch：复制开店拦截零副作用，定新负责人恢复原阶段后可开', () => {
  const g = newGame();
  const id = firstOpenedBrand(g);
  ev(g, 'GAME.mut.time.advanceDays(30)');
  const head = brand(g, id).headEmpId;
  ev(g, `GAME.state.employees.list.find(e => String(e.id) === '${head}').status = '离职'; GAME.mut.brands.dayTick(GAME.state.time.day);`);
  expect(brand(g, id).stage).toBe('watch');
  const gt = gate(g, id);
  expect(gt.ok).toBe(false);
  expect(gt.lines.join('')).toContain('负责人还没到任');
  const snap = JSON.stringify(brand(g, id));
  const cash0 = cash(g);
  const blocked = ev(g, `GAME.mut.brands.openCopyStore('${id}')`);
  expect(blocked.ok).toBe(false);
  expect(blocked.reason).toContain('负责人');
  expect(JSON.stringify(brand(g, id))).toBe(snap);
  expect(cash(g)).toBe(cash0);
  expect(ev(g, 'GAME.state.stores.list.length')).toBe(3);
  // 定新负责人：阶段恢复 first，复制放行
  const newHead = ev(g, `GAME.mut.brands.headCandidates(20, '${id}').find(e => String(e.id) !== '${head}').id`);
  const set = ev(g, `GAME.mut.brands.setHead('${id}', ${newHead})`);
  expect(set.ok).toBe(true);
  expect(brand(g, id).stage).toBe('first');
  expect(gate(g, id).ok).toBe(true);
  const r = ev(g, `GAME.mut.brands.openCopyStore('${id}')`);
  expect(r.ok).toBe(true);
  expect(brand(g, id).stage).toBe('replicate');
});

test('旧档停在first：无copyStores/无开业日补齐后可直接续走复制', () => {
  const g = newGame();
  ev(g, `GAME.state.stores.list.push({ id: 3, name: '云汀茶饮·海岸城店', city: '深圳', zone: '海岸城', kind: '茶饮', brandId: 'old1', revenue: 4800, health: 86, rating: 4.4, staff: 6, seats: 27, area: 60, mgr: '赵明轩', status: '营业中' });
    GAME.state.stores.total = 69;
    GAME.state.brands = { seq: 5, _day: 228, list: [
      { id: 'main', name: '行无疆', stage: 'mature', source: 'main', approvalStatus: '已批准', tmStatus: 'registered' },
      { id: 'old1', name: '云汀茶饮', kind: '茶饮', stage: 'first', approvalStatus: '已批准', tmStatus: 'registered',
        headEmpId: ${headId(g)},
        budget: { approved: 240000, funded: 240000, spent: 180000, stageCap: 240000, ledger: [] },
        firstStore: { status: '已开业', storeId: 3, city: '深圳', zone: '海岸城', area: 60, seats: 27, staff: 6, mgr: '赵明轩', rentMonthly: 7200 } }
    ] };`);
  ev(g, 'brandRestore()');
  const b0 = brand(g, 'old1');
  expect(b0.copyStores).toEqual([]);
  expect(typeof b0.firstStore.openDay).toBe('number');
  expect(gate(g, 'old1').ok).toBe(true); // 不为缺字段干等
  const sites = ev(g, `GAME.sel.brandCopySites('old1')`);
  expect(sites.filter(s => s.city === '深圳')).toHaveLength(2);
  expect(sites.every(s => s.zone !== '海岸城')).toBe(true);
  const cash0 = cash(g);
  const r = ev(g, `GAME.mut.brands.openCopyStore('old1', '${sites[0].siteId}')`);
  expect(r.ok).toBe(true);
  expect(r.fromBrandAccount).toBe(60000);
  expect(r.fromCash).toBe(120000);
  expect(cash(g)).toBe(cash0 - 120000);
  expect(brand(g, 'old1').stage).toBe('replicate');
  expect(ev(g, `GAME.sel.brandStoreCount('old1')`)).toBe(2);
});

test('近况卡：没到门槛明示差什么且无假按钮；达线出再开一家入口（触控≥44px）与点位，开业后显示第2家', () => {
  const g = newGame();
  const id = firstOpenedBrand(g);
  const render = () => {
    g.__el = { innerHTML: '', querySelector: () => null, querySelectorAll: () => [] };
    ev(g, 'brandsCenterHome(__el)');
    return g.__el.innerHTML;
  };
  let html = render();
  expect(html).toContain('还差 30 天');
  expect(html).not.toContain('data-brand-act="open-copy"');
  ev(g, 'GAME.mut.time.advanceDays(30)');
  html = render();
  expect(html).toContain('可以再开一家');
  expect(html).toContain(`data-brand-copy-site="${id}"`);
  expect(html).toContain('data-brand-act="open-copy"');
  expect(html).toContain('再开一家');
  expect(html).toContain('min-height:44px');
  const sites = ev(g, `GAME.sel.brandCopySites('${id}')`);
  for (const s of sites) expect(html).toContain(`${s.city}·${s.zone}`);
  expect(html).toContain('月租');
  const r = ev(g, `GAME.mut.brands.openCopyStore('${id}', '${sites[0].siteId}')`);
  expect(r.ok).toBe(true);
  html = render();
  expect(html).toContain(`第 2 家店在${sites[0].city}·${sites[0].zone}`);
  expect(html).toContain('这个牌子现在 2 家店');
  expect(html).toContain('多开几家');
  expect(html).not.toContain('data-brand-act="open-copy"'); // 间隔没满不硬塞按钮
  expect(html).toContain('再等 21 天');
  for (const bad of ['宿主店', '品牌矩阵', '副品牌', '状态机', '决策引擎', '规则引擎', '工作台皮肤', '模型口径', '内部模型', '复制开店', 'replicate']) {
    expect(html).not.toContain(bad);
  }
});
