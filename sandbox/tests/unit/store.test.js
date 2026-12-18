import { test, expect, beforeEach } from 'vitest';
import fc from 'fast-check';
import { createGame, ev } from './harness.js';

let g;
beforeEach(() => { g = createGame(); });

test('GAME 先定义：初始值与旧全局量一致（第 214 天 10:30 · 现金 ¥12,665,700 · 贷款 ¥180 万 · 门店 68/广州 8）', () => {
  expect(ev(g, 'typeof GAME')).toBe('object');
  expect(ev(g, 'GAME.state.time.day')).toBe(214);
  expect(ev(g, 'GAME.state.time.min')).toBe(630);
  expect(ev(g, 'GAME.state.money.cash')).toBe(12665700);
  expect(ev(g, 'GAME.state.money.loan')).toBe(1800000);
  expect(ev(g, 'GAME.state.stores.total')).toBe(68);
  expect(ev(g, 'GAME.state.stores.gz')).toBe(8);
  expect(ev(g, 'GAME.sel.storeCount()')).toBe(68);
  expect(ev(g, 'GAME.sel.gzStoreCount()')).toBe(8);
});

test('旧全局量是 GAME 的代理：双向读写一致', () => {
  expect(ev(g, 'gDay')).toBe(214);
  expect(ev(g, 'gMin')).toBe(630);
  expect(ev(g, 'GAME_CASH')).toBe(12665700);
  expect(ev(g, 'GAME_LOAN')).toBe(1800000);
  expect(ev(g, 'GAME_STORES')).toBe(68);
  expect(ev(g, 'GAME_GZ_STORES')).toBe(8);
  ev(g, 'gDay = 250');
  expect(ev(g, 'GAME.state.time.day')).toBe(250);
  expect(ev(g, 'GAME.sel.day()')).toBe(250);
  ev(g, 'GAME.state.money.cash = 12345');
  expect(ev(g, 'GAME_CASH')).toBe(12345);
  ev(g, 'GAME_STORES = 70');
  expect(ev(g, 'GAME.sel.storeCount()')).toBe(70);
  ev(g, 'GAME_GZ_STORES = 9');
  expect(ev(g, 'GAME.sel.gzStoreCount()')).toBe(9);
});

test('现金 spend 永不为负（属性测试：任意现金与金额组合）', () => {
  fc.assert(fc.property(fc.integer({ min: 0, max: 500000 }), fc.integer({ min: 1, max: 500000 }), (cash, amt) => {
    ev(g, `GAME.state.money.cash = ${cash}`);
    const before = ev(g, 'GAME.state.money.cash');
    const ok = ev(g, `GAME.mut.money.spend(${amt}, 'test')`);
    const after = ev(g, 'GAME.state.money.cash');
    if (amt > before) return ok === false && after === before;
    return ok === true && after === before - amt && after >= 0;
  }), { numRuns: 100 });
});

test('现金 spend：零/负数金额拒绝，现金不动', () => {
  expect(ev(g, `GAME.mut.money.spend(0, 'test')`)).toBe(false);
  expect(ev(g, `GAME.mut.money.spend(-100, 'test')`)).toBe(false);
  expect(ev(g, 'GAME_CASH')).toBe(12665700);
});

test('门店：MOCK.stores 与 BIZ.storesX 是同一张表；新增门店时总数与档案数同步增长', () => {
  // 单一来源：三个访问点是同一数组引用（旧的双份表已消除）
  expect(ev(g, 'window.MOCK.stores === BIZ.storesX')).toBe(true);
  expect(ev(g, 'BIZ.storesX === GAME.state.stores.list')).toBe(true);
  expect(ev(g, 'BIZ.storesX === GAME.sel.storeList()')).toBe(true);
  // 注：68 是全公司门店数，list 是详细档案数（桩里 1 家），两者语义不同；
  // 一致性体现在：新增 n 家店时，总数、广州数、档案数同步 +n
  expect(ev(g, 'GAME.sel.storeCount()')).toBe(68);
  expect(ev(g, 'GAME.sel.storeList().length')).toBe(1);
  ev(g, `GAME.mut.stores.addMany([{ id: 9001, name: '测试店1', city: '广州', revenue: 100, health: 90 }, { id: 9002, name: '测试店2', city: '广州', revenue: 200, health: 80 }])`);
  expect(ev(g, 'GAME.sel.storeCount()')).toBe(70);
  expect(ev(g, 'GAME.sel.gzStoreCount()')).toBe(10);
  expect(ev(g, 'GAME.sel.storeList().length')).toBe(3);
  expect(ev(g, 'BIZ.storesX.length')).toBe(3);
  expect(ev(g, 'window.MOCK.stores.length')).toBe(3);
  // 非广州店只加总数，不加广州数；按城分店数同步（v2.4）
  ev(g, `GAME.mut.stores.add({ id: 9003, name: '测试店3', city: '深圳', revenue: 100, health: 88 })`);
  expect(ev(g, 'GAME.sel.storeCount()')).toBe(71);
  expect(ev(g, 'GAME.sel.gzStoreCount()')).toBe(10);
  expect(ev(g, 'GAME.sel.storeList().length')).toBe(4);
  expect(ev(g, `GAME.sel.ourStoreCountByCity('广州')`)).toBe(10); // 广州走 gz
  expect(ev(g, `GAME.sel.ourStoreCountByCity('深圳')`)).toBe(1); // 深圳现数门店表
  expect(ev(g, `GAME.sel.ourStoreCountByCity('成都')`)).toBe(0); // 成都暂无店
  expect(ev(g, `GAME.state.stores.byCity['深圳']`)).toBe(1); // 快照与现数一致
  expect(ev(g, `GAME.sel.ourStoreCounts()`)).toEqual({ '广州': 10, '深圳': 1, '成都': 0, '上海': 0, '北京': 0, '杭州': 0 });
});

test('按城市计店数：老存档缺 byCity 时读数仍对，重建补齐（format 不变）', () => {
  // 沙箱桩只有 1 家广州店：各城快照全 0；先开 2 家深圳店 + 1 家成都店
  ev(g, `GAME.mut.stores.addMany([{ id: 9001, name: '深圳1', city: '深圳', revenue: 1, health: 90 }, { id: 9002, name: '深圳2', city: '深圳', revenue: 1, health: 90 }, { id: 9003, name: '成都1', city: '成都', revenue: 1, health: 90 }])`);
  expect(ev(g, `GAME.sel.ourStoreCountByCity('深圳')`)).toBe(2);
  expect(ev(g, `GAME.sel.ourStoreCountByCity('成都')`)).toBe(1);
  // 模拟老存档：整个 byCity 字段缺失（format 仍为 1 的旧档读入即如此）
  ev(g, `delete GAME.state.stores.byCity`);
  expect(ev(g, `GAME.sel.ourStoreCountByCity('深圳')`)).toBe(2); // 读数现数门店表，不依赖快照
  expect(ev(g, `GAME.sel.ourStoreCountByCity('成都')`)).toBe(1);
  expect(ev(g, `GAME.sel.ourStoreCountByCity('广州')`)).toBe(8); // 广州走 gz，不受影响
  ev(g, `GAME.mut.stores.rebuildByCity()`);
  expect(ev(g, `GAME.state.stores.byCity`)).toEqual({ '深圳': 2, '成都': 1, '上海': 0, '北京': 0, '杭州': 0 });
  // 接线换表也重建：list 整体换成 8 家老店口径后快照回到生产值
  ev(g, `BIZ.storesX = [{ id: 1, name: '行无疆·上海1店', city: '上海' }, { id: 2, name: '行无疆·北京1店', city: '北京' }, { id: 3, name: '行无疆·广州1店', city: '广州' }, { id: 4, name: '行无疆·深圳1店', city: '深圳' }, { id: 5, name: '行无疆·杭州1店', city: '杭州' }, { id: 6, name: '行无疆·上海2店', city: '上海' }, { id: 7, name: '行无疆·北京2店', city: '北京' }, { id: 8, name: '行无疆·广州2店', city: '广州' }]`);
  expect(ev(g, `GAME.state.stores.byCity`)).toEqual({ '深圳': 1, '成都': 0, '上海': 2, '北京': 2, '杭州': 1 });
  expect(ev(g, `GAME.sel.ourStoreCountByCity('深圳')`)).toBe(1);
  expect(ev(g, `GAME.sel.ourStoreCountByCity('成都')`)).toBe(0);
});

test('库存/订单单源：BIZ.inv/pos/cand 与 GAME.state.inventory 是同一对象', () => {
  expect(ev(g, 'BIZ.inv === GAME.state.inventory.items')).toBe(true);
  expect(ev(g, 'BIZ.pos === GAME.state.inventory.orders')).toBe(true);
  expect(ev(g, 'BIZ.cand === GAME.state.inventory.candidates')).toBe(true);
  ev(g, `GAME.mut.inventory.addOrder(['PO-TEST-1', '测试供应商', '肉类', 5000, '待审批'])`);
  expect(ev(g, 'BIZ.pos[0][0]')).toBe('PO-TEST-1');
  expect(ev(g, 'GAME.sel.pendingOrders().length')).toBe(1);
});

test('员工总数等于各部门在岗之和（203 人 = 14 部门在岗之和）', () => {
  ev(g, 'seedTalent()');
  expect(ev(g, 'GAME.sel.totalStaff()')).toBe(203);
  expect(ev(g, 'EMP.length')).toBe(203);
  expect(ev(g, 'DEPTS.reduce((n, d) => n + GAME.sel.staffedByDept(d.id), 0)')).toBe(203);
  expect(ev(g, 'GAME.sel.totalStaff()')).toBe(ev(g, 'EMP.length'));
  // 月人力成本 selector 等于员工薪资之和
  expect(ev(g, 'GAME.sel.laborCost()')).toBe(ev(g, 'EMP.reduce((n, e) => n + e.salary, 0)'));
  expect(ev(g, 'GAME.sel.laborCost()')).toBeGreaterThan(0);
});

test('部门效率 selector 等于 deptEffLive，且随员工属性同步变化', () => {
  ev(g, 'seedTalent()');
  expect(ev(g, `DEPTS.every(d => GAME.sel.deptEff(d) === deptEffLive(d))`)).toBe(true);
  expect(ev(g, `DEPTS.every(d => GAME.sel.deptEff(d.id) === deptEffLive(d))`)).toBe(true);
  // 改属性后两者仍一致（selector 现算，不缓存旧值）
  ev(g, `EMP.forEach(e => { if (e.dept === 'ops') { e.ability = 90; e.workload = 90; e.satisfaction = 90; e.energy = 90; } })`);
  expect(ev(g, `GAME.sel.deptEff('ops')`)).toBe(ev(g, `deptEffLive(deptById('ops'))`));
  // 未播种（EMP 为空）时回退到静态 eff
  const g2 = createGame();
  expect(ev(g2, `GAME.sel.deptEff('ops')`)).toBe(92);
  expect(ev(g2, `GAME.sel.totalStaff()`)).toBe(0);
});

test('时间推进后各模块读到同一天', () => {
  ev(g, 'GAME.mut.time.advanceDays(3)');
  expect(ev(g, 'gDay')).toBe(217);
  expect(ev(g, 'GAME.state.time.day')).toBe(217);
  expect(ev(g, 'gameDateStr()')).toBe('2026-12-06');
  expect(ev(g, 'gameTimeStr()')).toBe('2026年12月6日 10:30');
  // 审批记录时间也用同一天
  ev(g, 'seedAppr()');
  ev(g, `const a = newAppr('采购申请', '供应链中心', '王磊', 1000, '测试', '测试'); globalThis.__a = a;`);
  expect(ev(g, '__a.history[0].time')).toBe('2026年12月6日 10:30');
  // 直接写代理也同步
  ev(g, 'gDay = 220');
  expect(ev(g, 'GAME.sel.day()')).toBe(220);
  expect(ev(g, 'gameTimeStr()')).toBe('2026年12月9日 10:30');
});

test('事件订阅能收到资金变动通知（直接写代理也会触发）', () => {
  ev(g, `globalThis.__evts = []; GAME.on('money', p => globalThis.__evts.push(p.cash));`);
  ev(g, `GAME.mut.money.spend(700, 'test')`);
  expect(ev(g, '__evts')).toEqual([12665000]);
  ev(g, `GAME_CASH = 100000`); // 直接写代理
  expect(ev(g, '__evts')).toEqual([12665000, 100000]);
  ev(g, `GAME.mut.money.borrow(50000)`);
  expect(ev(g, '__evts')).toEqual([12665000, 100000, 150000]);
  expect(ev(g, 'GAME_LOAN')).toBe(1850000);
  // 取消订阅后不再收到
  ev(g, `globalThis.__h = p => globalThis.__evts.push('x'); GAME.on('money', globalThis.__h); GAME.mut.money.spend(100, 'test'); GAME.off('money', globalThis.__h); GAME.mut.money.spend(100, 'test');`);
  expect(ev(g, '__evts')).toEqual([12665000, 100000, 150000, 149900, 'x', 149800]);
});

test('事件订阅能收到门店变动通知', () => {
  ev(g, `globalThis.__st = []; GAME.on('stores', p => globalThis.__st.push(p.total));`);
  ev(g, `GAME.mut.stores.add({ id: 9001, name: '测试店', city: '广州', revenue: 100, health: 90 })`);
  expect(ev(g, '__st')).toEqual([69]);
  expect(ev(g, 'GAME.sel.gzStoreCount()')).toBe(9);
});

test('贷款 borrow：现金与贷款同增（按万取整）；还款 repay：同减且不超 min（现金，贷款）', () => {
  expect(ev(g, `GAME.mut.money.borrow(50000)`)).toBe(50000);
  expect(ev(g, 'GAME_CASH')).toBe(12715700);
  expect(ev(g, 'GAME_LOAN')).toBe(1850000);
  expect(ev(g, `GAME.mut.money.borrow(12345)`)).toBe(20000); // 向上取整到万
  expect(ev(g, 'GAME_CASH')).toBe(12735700);
  expect(ev(g, `GAME.mut.money.repay(100000)`)).toBe(100000);
  expect(ev(g, 'GAME_CASH')).toBe(12635700);
  expect(ev(g, 'GAME_LOAN')).toBe(1770000);
  expect(ev(g, `GAME.mut.money.repay(99999999)`)).toBe(1770000); // v4.15 现金>贷款，还款封顶为贷款总额
  expect(ev(g, 'GAME_CASH')).toBe(12635700 - 1770000);
  expect(ev(g, 'GAME_LOAN')).toBe(0);
});

test('员工 hire/leave 走 GAME.mut，总数与部门在岗同步', () => {
  ev(g, 'seedTalent()');
  expect(ev(g, 'GAME.sel.totalStaff()')).toBe(203);
  expect(ev(g, 'GAME.sel.staffedByDept("ops")')).toBe(43); // 运营中心编制 46，在岗 43（3 个空缺）
  const e = ev(g, `GAME.mut.employees.hire('ops', '门店运营专员', '测试员工', '测试')`);
  expect(e).not.toBeNull();
  expect(ev(g, 'GAME.sel.totalStaff()')).toBe(204);
  expect(ev(g, 'GAME.sel.staffedByDept("ops")')).toBe(44);
  expect(ev(g, `GAME.mut.employees.leave(EMP.find(x => x.name === '测试员工'), '测试离职')`)).toBe(true);
  expect(ev(g, 'GAME.sel.totalStaff()')).toBe(203);
  expect(ev(g, 'GAME.sel.staffedByDept("ops")')).toBe(43);
});

test('部门扩编/缩编走 GAME.mut，编制与上限同步，缩编不低于在岗', () => {
  ev(g, 'seedTalent()');
  const hc0 = ev(g, `deptById('ops').hc`);
  const cap0 = ev(g, `deptById('ops').cap`);
  ev(g, `GAME.mut.depts.expand('ops', 2)`);
  expect(ev(g, `deptById('ops').hc`)).toBe(hc0 + 2);
  expect(ev(g, `deptById('ops').cap`)).toBe(cap0 + 2);
  expect(ev(g, `GAME.sel.hcTotal()`)).toBe(221);
  ev(g, `GAME.mut.depts.shrink('ops', 2)`);
  expect(ev(g, `deptById('ops').hc`)).toBe(hc0);
  expect(ev(g, `GAME.sel.hcTotal()`)).toBe(219);
  // 缩编 100 人也不低于在岗 43 人
  ev(g, `GAME.mut.depts.shrink('ops', 100)`);
  expect(ev(g, `deptById('ops').hc`)).toBe(43);
});

test('版本号随写操作递增（可观测的变更信号）', () => {
  const v0 = ev(g, 'GAME.version()');
  ev(g, `GAME.mut.money.spend(100, 'test')`);
  expect(ev(g, 'GAME.version()')).toBe(v0 + 1);
  ev(g, `GAME_CASH = 50000`);
  expect(ev(g, 'GAME.version()')).toBe(v0 + 2);
  ev(g, `GAME.mut.time.advanceDays(1)`);
  expect(ev(g, 'GAME.version()')).toBe(v0 + 3);
});
