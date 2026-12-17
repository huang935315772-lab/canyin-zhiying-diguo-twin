/* v2.24 复制店关差店回炉：达标率现算（健康≥70/评分≥4.0/不亏损）、
 * 连续不达标14天（或健康<55/评分<3.6重症）可关店回炉
 * （违约金2个月租+安置¥4,800/人−设备回收，员工一半转店其余协商解除，
 * 门店真实退出）或整改再战（¥40,000/第二次¥60,000、14天、改善落点），
 * 预检不过/重复点/资金不足/frozen/watch 全部零副作用。 */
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
      { id: 1, name: '行无疆·广州1店', city: '广州', zone: '天河', kind: '粉面', revenue: 5200, profit: 500, health: 90, rating: 4.6, staff: 12, seats: 54, area: 180, mgr: '马俊杰', status: '营业中' }
    ];`);
  return g;
}
const cash = g => ev(g, 'GAME.state.money.cash');
const brand = (g, id) => ev(g, `GAME.sel.brandById('${id}')`);
const report = (g, id) => ev(g, `GAME.sel.brandStoreReport('${id}')`);
/* 自有新牌子开出首店+第二家（复制店），返回 {id, firstId, copyId} */
function twoStoreBrand(g) {
  const hid = ev(g, 'GAME.mut.brands.headCandidates(20)[0].id');
  const o = { kind: '茶饮', name: '青禾茶饮', hostStoreId: 1, headEmpId: hid, budget: 60000 };
  const r = ev(g, `GAME.mut.brands.propose(${JSON.stringify(o)})`);
  const id = r.brand.id;
  ev(g, `GAME.mut.brands.approveSeed('${id}'); GAME.mut.brands.startPilot('${id}', 1)`);
  for (let i = 0; i < 21; i++) {
    ev(g, `GAME.mut.brands.pilotRecord('${id}', { day: ${214 + i}, orders: 100, hostOrders: 1000, costRate: 33, foodComplaints: 0 })`);
  }
  ev(g, `GAME.mut.brands.pilotVerdict('${id}'); GAME.mut.brands.promoteStage('${id}', 'first')`);
  ev(g, 'GAME.mut.time.advanceDays(14)');
  const opened = ev(g, `GAME.mut.brands.openFirstStore('${id}')`);
  if (!opened.ok) throw new Error('openFirst failed');
  ev(g, 'GAME.mut.time.advanceDays(30)');
  const copy = ev(g, `GAME.mut.brands.openCopyStore('${id}')`);
  if (!copy.ok) throw new Error('openCopy failed: ' + JSON.stringify(copy));
  return { id, firstId: opened.store.id, copyId: copy.store.id, copyStore: copy.store };
}
function makeBad(g, storeId, health = 62, rating = 3.8) {
  ev(g, `var s = GAME.sel.storeById(${storeId}); s.health = ${health}; s.rating = ${rating}; s.profit = -300;`);
}

test('达标率现算：健康/评分/亏损任一不达线算不达标，连续天数逐日累计、达标清零', () => {
  const g = newGame();
  const { id, copyId } = twoStoreBrand(g);
  let rep = report(g, id);
  expect(rep.total).toBe(2);
  expect(rep.okCount).toBe(2);
  expect(rep.rate).toBe(100);
  makeBad(g, copyId);
  ev(g, 'GAME.mut.brands.dayTick(GAME.state.time.day)');
  rep = report(g, id);
  expect(rep.okCount).toBe(1);
  expect(rep.rate).toBe(50);
  const row = rep.stores.find(r => r.storeId === copyId);
  expect(row.ok).toBe(false);
  expect(row.badDays).toBe(1);
  expect(row.longBad).toBe(false);
  expect(rep.lines.join('')).toContain('达标 1 家（50%');
  ev(g, 'GAME.mut.time.advanceDays(13)');
  rep = report(g, id);
  expect(rep.stores.find(r => r.storeId === copyId).badDays).toBe(14);
  expect(rep.stores.find(r => r.storeId === copyId).longBad).toBe(true);
  // 恢复达标清零
  ev(g, `var s = GAME.sel.storeById(${copyId}); s.health = 85; s.rating = 4.4; s.profit = 200;`);
  ev(g, 'GAME.mut.time.advanceDays(1)');
  rep = report(g, id);
  expect(rep.rate).toBe(100);
  expect(rep.stores.find(r => r.storeId === copyId).badDays).toBe(0);
});

test('关店回炉全链路：预检给数、真扣钱记账、员工一半转店、门店退出、重复关拒绝', () => {
  const g = newGame(5000000, true);
  const { id, firstId, copyId, copyStore } = twoStoreBrand(g);
  makeBad(g, copyId);
  ev(g, 'GAME.mut.brands.dayTick(GAME.state.time.day)');
  // 还没满14天：关不了且零副作用
  const snap0 = JSON.stringify(brand(g, id));
  const early = ev(g, `GAME.mut.brands.closeStore('${id}', ${copyId})`);
  expect(early.ok).toBe(false);
  expect(early.reason).toContain('还没满 14 天');
  expect(JSON.stringify(brand(g, id))).toBe(snap0);
  ev(g, 'GAME.mut.time.advanceDays(13)');
  const pv = ev(g, `GAME.sel.brandClosePreview('${id}', ${copyId})`);
  expect(pv.ok).toBe(true);
  expect(pv.penalty).toBe(copyStore.rentMonthly * 2);
  expect(pv.severance).toBe(copyStore.staff * 4800);
  expect(pv.recovery).toBe(12000); // 店龄不足一年
  expect(pv.netCost).toBe(pv.penalty + pv.severance - 12000);
  expect(pv.transferred + pv.released).toBe(copyStore.staff);
  const cash0 = cash(g);
  const spent0 = brand(g, id).budget.spent;
  const avail0 = ev(g, `GAME.sel.brandBudget('${id}').available`);
  const firstStaff0 = ev(g, `GAME.sel.storeById(${firstId}).staff`);
  const r = ev(g, `GAME.mut.brands.closeStore('${id}', ${copyId})`);
  expect(r.ok).toBe(true);
  expect(r.storeCount).toBe(1);
  expect(r.netCost).toBe(pv.netCost);
  // 钱守恒：现金出 fromCash，品牌账可用额变化 = -fromBrandAccount + 回收
  expect(cash(g)).toBe(cash0 - pv.fromCash);
  expect(brand(g, id).budget.spent).toBe(spent0 + pv.gross - pv.recovery);
  expect(ev(g, `GAME.sel.brandBudget('${id}').available`)).toBe(avail0 - pv.fromBrandAccount + pv.recovery);
  const types = brand(g, id).budget.ledger.slice(-4).map(e => e.type);
  expect(types).toContain('关店违约金');
  expect(types).toContain('关店员工安置');
  expect(types).toContain('关店设备回收');
  // 门店真实退出
  expect(ev(g, `GAME.sel.storeById(${copyId})`)).toBeFalsy();
  expect(ev(g, 'GAME.state.stores.total')).toBe(69); // 68+首店（复制店已退出）
  expect(ev(g, `GAME.sel.brandStoreCount('${id}')`)).toBe(1);
  expect(brand(g, id).stage).toBe('first');
  expect(brand(g, id).closedStores).toHaveLength(1);
  expect(brand(g, id).copyStores[0].closedDay).toBeTypeOf('number');
  // 员工一半转到首店
  expect(ev(g, `GAME.sel.storeById(${firstId}).staff`)).toBe(firstStaff0 + r.closed.transferred);
  expect(r.closed.transferred).toBeGreaterThan(0);
  expect(ev(g, `GAME.state.sim2.emp3.staff[${copyId}]`)).toBeUndefined();
  // 重复关：拒绝零副作用
  const snap = JSON.stringify(brand(g, id));
  expect(ev(g, `GAME.mut.brands.closeStore('${id}', ${copyId})`).ok).toBe(false);
  expect(JSON.stringify(brand(g, id))).toBe(snap);
  expect(cash(g)).toBe(cash0 - pv.fromCash);
});

test('重症店不用等14天；唯一一家店只能整改不能关；达标店关不了', () => {
  const g = newGame();
  const { id, firstId, copyId } = twoStoreBrand(g);
  // 达标店
  expect(ev(g, `GAME.sel.brandClosePreview('${id}', ${copyId})`).ok).toBe(false);
  expect(ev(g, `GAME.sel.brandRectifyPreview('${id}', ${copyId})`).ok).toBe(false);
  // 重症：健康50
  makeBad(g, copyId, 50, 3.9);
  const pv = ev(g, `GAME.sel.brandClosePreview('${id}', ${copyId})`);
  expect(pv.ok).toBe(true);
  expect(ev(g, `GAME.mut.brands.closeStore('${id}', ${copyId})`).ok).toBe(true);
  // 只剩首店且变差：关不了，整改可以
  makeBad(g, firstId, 50, 3.5);
  const pv2 = ev(g, `GAME.sel.brandClosePreview('${id}', ${firstId})`);
  expect(pv2.ok).toBe(false);
  expect(pv2.reasons.join('')).toContain('唯一一家店');
  expect(ev(g, `GAME.sel.brandRectifyPreview('${id}', ${firstId})`).ok).toBe(true);
});

test('整改再战：真花钱、14天到期改善落点、整改中重复点拒绝、第二次涨价、最多2回', () => {
  const g = newGame();
  const { id, copyId } = twoStoreBrand(g);
  makeBad(g, copyId, 58, 3.7);
  const pv = ev(g, `GAME.sel.brandRectifyPreview('${id}', ${copyId})`);
  expect(pv.ok).toBe(true);
  expect(pv.cost).toBe(40000);
  const cash0 = cash(g);
  const r = ev(g, `GAME.mut.brands.rectifyStore('${id}', ${copyId})`);
  expect(r.ok).toBe(true);
  expect(cash(g)).toBe(cash0 - pv.fromCash);
  expect(brand(g, id).budget.ledger.some(e => e.type === '整改再战' && e.amount === 40000)).toBe(true);
  // 整改中：再整改/关店都拒绝零副作用
  const snap = JSON.stringify(brand(g, id));
  expect(ev(g, `GAME.mut.brands.rectifyStore('${id}', ${copyId})`).ok).toBe(false);
  expect(ev(g, `GAME.mut.brands.closeStore('${id}', ${copyId})`).ok).toBe(false);
  expect(JSON.stringify(brand(g, id))).toBe(snap);
  ev(g, 'GAME.mut.time.advanceDays(14)');
  const st = ev(g, `GAME.sel.storeById(${copyId})`);
  expect(st.health).toBeGreaterThanOrEqual(58 + 12);
  expect(st.health).toBeLessThanOrEqual(58 + 21);
  expect(st.rating).toBeGreaterThanOrEqual(3.9);
  expect(st.rating).toBeLessThanOrEqual(4.1);
  // 还不达标（亏损未改）可第二回，涨价到60000
  const pv2 = ev(g, `GAME.sel.brandRectifyPreview('${id}', ${copyId})`);
  if (!report(g, id).stores.find(x => x.storeId === copyId).ok) {
    expect(pv2.ok).toBe(true);
    expect(pv2.cost).toBe(60000);
    expect(ev(g, `GAME.mut.brands.rectifyStore('${id}', ${copyId})`).ok).toBe(true);
    ev(g, 'GAME.mut.time.advanceDays(14)');
    const pv3 = ev(g, `GAME.sel.brandRectifyPreview('${id}', ${copyId})`);
    if (!report(g, id).stores.find(x => x.storeId === copyId).ok) {
      expect(pv3.ok).toBe(false);
      expect(pv3.reasons.join('')).toContain('已经整改过 2 回');
    }
  }
});

test('资金不足/frozen/watch：关店与整改都拒绝零副作用；近况卡出按钮与达标率', () => {
  const g = newGame();
  const { id, copyId } = twoStoreBrand(g);
  makeBad(g, copyId, 50, 3.5);
  ev(g, `GAME.sel.brandById('${id}').budget.funded = GAME.sel.brandById('${id}').budget.spent; GAME.state.money.cash = 1000;`);
  const snap = JSON.stringify(brand(g, id));
  expect(ev(g, `GAME.mut.brands.closeStore('${id}', ${copyId})`).ok).toBe(false);
  expect(ev(g, `GAME.mut.brands.rectifyStore('${id}', ${copyId})`).ok).toBe(false);
  expect(JSON.stringify(brand(g, id))).toBe(snap);
  expect(cash(g)).toBe(1000);
  ev(g, 'GAME.state.money.cash = 5000000;');
  ev(g, `GAME.sel.brandById('${id}').frozen = true;`);
  expect(ev(g, `GAME.mut.brands.closeStore('${id}', ${copyId})`).ok).toBe(false);
  expect(ev(g, `GAME.mut.brands.rectifyStore('${id}', ${copyId})`).ok).toBe(false);
  ev(g, `GAME.sel.brandById('${id}').frozen = false;`);
  const head = brand(g, id).headEmpId;
  ev(g, `GAME.state.employees.list.find(e => String(e.id) === '${head}').status = '离职'; GAME.mut.brands.dayTick(GAME.state.time.day);`);
  expect(brand(g, id).stage).toBe('watch');
  expect(ev(g, `GAME.mut.brands.closeStore('${id}', ${copyId})`).ok).toBe(false);
  expect(ev(g, `GAME.mut.brands.rectifyStore('${id}', ${copyId})`).ok).toBe(false);
  expect(ev(g, `GAME.sel.storeById(${copyId})`)).toBeTruthy();
  // 定新负责人后近况卡出整改/关店按钮（≥44px）与达标率
  const newHead = ev(g, `GAME.mut.brands.headCandidates(20, '${id}').find(e => String(e.id) !== '${head}').id`);
  ev(g, `GAME.mut.brands.setHead('${id}', ${newHead})`);
  g.__el = { innerHTML: '', querySelector: () => null, querySelectorAll: () => [] };
  ev(g, 'brandsCenterHome(__el)');
  const html = g.__el.innerHTML;
  expect(html).toContain('达标 1 家（50%');
  expect(html).toContain('data-brand-act="rectify-store"');
  expect(html).toContain('data-brand-act="close-store"');
  expect(html).toContain('关店回炉');
  expect(html).toContain('min-height:44px');
  for (const bad of ['状态机', '决策引擎', '规则引擎', '模型口径', '内部模型']) {
    expect(html).not.toContain(bad);
  }
});
