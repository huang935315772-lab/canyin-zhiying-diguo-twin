import { test, expect, beforeEach } from 'vitest';
import fc from 'fast-check';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createGame, ev } from './harness.js';

const SIM_SRC = fs.readFileSync(path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', 'sim.js'), 'utf8');

let g;
beforeEach(() => { g = createGame(); ev(g, 'seedTalent()'); });

test('stageFactor：8 站因子恒 > 0，效率在 [45,98]，编制比在 (0,1]', () => {
  const rows = ev(g, `EXP_STAGES.map(s => stageFactor(s.dept))`);
  expect(rows).toHaveLength(8);
  rows.forEach(r => {
    expect(r.f).toBeGreaterThan(0);
    expect(Number.isFinite(r.f)).toBe(true);
    expect(r.eff).toBeGreaterThanOrEqual(45);
    expect(r.eff).toBeLessThanOrEqual(98);
    expect(r.ratio).toBeGreaterThan(0);
    expect(r.ratio).toBeLessThanOrEqual(1);
  });
});

test('stageFactor 缺编单调性（独立沙箱，确定性）', () => {
  for (const cutPct of [30, 50, 70]) {
    const gg = createGame(); ev(gg, 'seedTalent()');
    const full = ev(gg, `stageFactor('ops').f`);
    ev(gg, `EMP = EMP.filter(e => !(e.dept === 'ops' && (e.id * 7) % 100 < ${cutPct})); deptById('ops')._x = null;`);
    const short = ev(gg, `stageFactor('ops').f`);
    expect(short).toBeGreaterThan(full);
  }
});

test('扩张全流程：立项 → 审批 → 推进 → 预算审核扣款 → 开业并入经营系统', () => {
  ev(g, `const p = createPlan('广州', 1); globalThis.__p = p;`);
  expect(ev(g, '__p.cost')).toBe(116000);
  expect(ev(g, '__p.stages[0].status')).toBe('gate'); // 首站 CEO 审批
  ev(g, 'approvePlanStage(__p)');
  expect(ev(g, '__p.stages[0].status')).toBe('done');
  expect(ev(g, '__p.stages[1].status')).toBe('active');
  ev(g, 'advancePlan(__p, 100)');
  expect(ev(g, '__p.cur')).toBe(3); // 停在投资预算审核（待审批）
  expect(ev(g, '__p.stages[3].status')).toBe('gate');
  const cashBefore = ev(g, 'GAME_CASH');
  ev(g, 'approvePlanStage(__p)'); // 预算审核通过即扣款
  expect(ev(g, 'GAME_CASH')).toBe(cashBefore - 116000);
  ev(g, 'advancePlan(__p, 100)');
  expect(ev(g, '__p.status')).toBe('done');
  expect(ev(g, 'GAME_STORES')).toBe(69);
  expect(ev(g, 'GAME_GZ_STORES')).toBe(9);
  expect(ev(g, `GAME.sel.ourStoreCountByCity('广州')`)).toBe(9); // v2.4：顶栏本市数走新口径，广州与 gz 一致
  expect(ev(g, `GAME.sel.ourStoreCountByCity('深圳')`)).toBe(0); // 深圳未开店
  expect(ev(g, `GAME.state.stores.byCity['深圳']`)).toBe(0);
  expect(ev(g, 'BIZ.storesX.length')).toBe(2); // 桩里 1 家 + 新开 1 家
  expect(ev(g, 'window.MOCK.stores.length')).toBe(2); // 单张门店表：MOCK.stores 与 BIZ.storesX 同一数组，只写一次
  expect(ev(g, 'window.MOCK.stores === BIZ.storesX')).toBe(true);
});

test('扩张开店：新店按业态定面积（kind + 面积区间，不变量断言）', () => {
  ev(g, 'GAME_CASH = 2000000');
  ev(g, `const p = createPlan('广州', 8); globalThis.__p = p;`);
  ev(g, 'approvePlanStage(__p)');
  ev(g, 'advancePlan(__p, 100)');
  ev(g, 'approvePlanStage(__p)'); // 预算审核通过即扣款（8 家 × ¥116,000）
  ev(g, 'advancePlan(__p, 100)');
  expect(ev(g, '__p.status')).toBe('done');
  const news = ev(g, `BIZ.storesX.filter(s => s.id >= 1000)`);
  expect(news).toHaveLength(8);
  const ranges = { '粉面': [80, 150], '快餐': [150, 250], '米线': [80, 150], '茶饮': [40, 80], '烧烤': [200, 350], '面馆': [80, 150], '烘焙': [80, 200], '酒馆': [200, 350] };
  const kinds = new Set();
  news.forEach(s => {
    expect(typeof s.kind).toBe('string');
    expect(ranges[s.kind]).toBeDefined();
    kinds.add(s.kind);
    expect(Number.isInteger(s.area)).toBe(true);
    expect(s.area).toBeGreaterThanOrEqual(ranges[s.kind][0]);
    expect(s.area).toBeLessThanOrEqual(ranges[s.kind][1]);
  });
  expect(kinds.size).toBe(8); // 8 个轮换位 8 种业态各一席（含烘焙）
  expect(news.filter(s => s.kind === '烘焙')).toHaveLength(1);
  // 确定性：第二个全新沙箱跑同样的计划，业态与面积序列完全一致
  const g2 = createGame(); ev(g2, 'seedTalent()');
  ev(g2, 'GAME_CASH = 2000000');
  ev(g2, `const p = createPlan('广州', 8); globalThis.__p = p;`);
  ev(g2, 'approvePlanStage(__p)');
  ev(g2, 'advancePlan(__p, 100)');
  ev(g2, 'approvePlanStage(__p)');
  ev(g2, 'advancePlan(__p, 100)');
  const seq2 = ev(g2, `BIZ.storesX.filter(s => s.id >= 1000).map(s => s.kind + ':' + s.area).join(',')`);
  expect(seq2).toBe(news.map(s => s.kind + ':' + s.area).join(','));
});

test('扩张预算审核：现金不足时阻塞，不扣款', () => {
  ev(g, 'GAME_CASH = 50000');
  ev(g, `const p = createPlan('广州', 1); globalThis.__p = p;`);
  ev(g, 'approvePlanStage(__p)');
  ev(g, 'advancePlan(__p, 100)');
  expect(ev(g, '__p.stages[3].status')).toBe('blocked');
  expect(ev(g, '__p.stages[3].note')).toMatch(/现金不足/);
  expect(ev(g, 'GAME_CASH')).toBe(50000);
  expect(ev(g, '__p.status')).toBe('active'); // 计划还在，只是卡在预算站
});

test('扩张开店：新店坐标按所在城市落点（CITY_CENTER + 确定性抖动，不变量断言）', () => {
  // 城市包围盒（纬度/经度），与 coords.test.js 一致，成都新增
  const box = {
    '广州': [22.9, 23.9, 112.9, 114.1], '深圳': [22.4, 22.9, 113.7, 114.6],
    '上海': [30.7, 31.9, 120.9, 122.2], '北京': [39.4, 41.0, 115.4, 117.5],
    '杭州': [29.9, 30.6, 119.9, 120.5], '成都': [30.4, 30.9, 103.9, 104.3],
  };
  // CITY_CENTER 必须全覆盖 PLAN_CITIES，不留悄悄回退的口子
  expect(ev(g, `Object.keys(PLAN_CITIES).every(k => CITY_CENTER[k] !== undefined)`)).toBe(true);
  // 未知城市直接抛错，不回退广州
  expect(ev(g, `(() => { try { cityCoord('东京', 0); return 'no-throw'; } catch (e) { return e.message; } })()`)).toMatch(/未知城市/);
  // completePlan 未知城市同样抛错，不悄悄用广州商圈起名（手写计划对象，不消耗 planSeq，免得扰动后文确定性断言）
  expect(ev(g, `(() => { try { completePlan({ id: 999, city: '东京', count: 1, status: 'active', cur: 0, stages: [], createdDay: 214 }); return 'no-throw'; } catch (e) { return e.message; } })()`)).toMatch(/未知城市/);
  ev(g, 'GAME_CASH = 2000000');
  const runPlans = (gg) => {
    ev(gg, `const p1 = createPlan('广州', 4); globalThis.__p1 = p1;`);
    ev(gg, 'approvePlanStage(__p1)');
    ev(gg, 'advancePlan(__p1, 100)');
    ev(gg, 'approvePlanStage(__p1)');
    ev(gg, 'advancePlan(__p1, 100)');
    ev(gg, `const p2 = createPlan('成都', 4); globalThis.__p2 = p2;`);
    ev(gg, 'approvePlanStage(__p2)');
    ev(gg, 'advancePlan(__p2, 100)');
    ev(gg, 'approvePlanStage(__p2)');
    ev(gg, 'advancePlan(__p2, 100)');
  };
  runPlans(g);
  expect(ev(g, '__p1.status')).toBe('done');
  expect(ev(g, '__p2.status')).toBe('done');
  // v2.4：两城各开 4 家后按城计数同步（广州 8+4，成都有 4 家）
  expect(ev(g, `GAME.sel.ourStoreCountByCity('广州')`)).toBe(12);
  expect(ev(g, `GAME.sel.ourStoreCountByCity('成都')`)).toBe(4);
  expect(ev(g, `GAME.state.stores.byCity['成都']`)).toBe(4);
  expect(ev(g, `GAME.sel.ourStoreCountByCity('深圳')`)).toBe(0);
  const news = ev(g, `BIZ.storesX.filter(s => s.id >= 1000)`);
  expect(news).toHaveLength(8);
  const seen = new Set();
  news.forEach(s => {
    expect(typeof s.lat).toBe('number');
    expect(typeof s.lng).toBe('number');
    const [loLa, hiLa, loLn, hiLn] = box[s.city];
    expect(s.lat, `${s.name} lat=${s.lat} 不在${s.city}内`).toBeGreaterThanOrEqual(loLa);
    expect(s.lat, `${s.name} lat=${s.lat} 不在${s.city}内`).toBeLessThanOrEqual(hiLa);
    expect(s.lng, `${s.name} lng=${s.lng} 不在${s.city}内`).toBeGreaterThanOrEqual(loLn);
    expect(s.lng, `${s.name} lng=${s.lng} 不在${s.city}内`).toBeLessThanOrEqual(hiLn);
    // 不再是旧的广州中心写死点
    expect(s.lat === 23.13 && s.lng === 113.32, `${s.name} 仍是旧写死坐标`).toBe(false);
    // 抖动幅度 ≤ 0.05°（规则 ±0.04°，留 0.01 余量给四舍五入）
    const c = ev(g, `CITY_CENTER['${s.city}']`);
    expect(Math.abs(s.lat - c[0])).toBeLessThanOrEqual(0.05);
    expect(Math.abs(s.lng - c[1])).toBeLessThanOrEqual(0.05);
    const key = `${s.city}:${s.lat},${s.lng}`;
    expect(seen.has(key), `${s.name} 与同城另一家店坐标重合`).toBe(false);
    seen.add(key);
  });
  // 确定性：第二个全新沙箱跑同样的两城计划，坐标序列完全一致
  const g2 = createGame(); ev(g2, 'seedTalent()');
  ev(g2, 'GAME_CASH = 2000000'); // 两城计划共 ¥928,000，默认现金不够会卡在预算审核站
  runPlans(g2);
  const seq2 = ev(g2, `BIZ.storesX.filter(s => s.id >= 1000).map(s => s.city + ':' + s.lat + ',' + s.lng).join(';')`);
  expect(seq2).toBe(news.map(s => s.city + ':' + s.lat + ',' + s.lng).join(';'));
});

/* ================= 公司经营贷 op385（固定 3.85%） ================= */

test('经营贷 borrowOp385：借 50000 到手 50000，不扣手续费、不取整（与旧 borrow 对照）', () => {
  expect(ev(g, `GAME.mut.money.borrowOp385(50000)`)).toBe(50000);
  expect(ev(g, 'GAME_CASH')).toBe(12715700);
  expect(ev(g, 'GAME_LOAN')).toBe(1850000);
  const ln = ev(g, `GAME.state.money.loans[0]`);
  expect(ln.kind).toBe('op385');
  expect(ln.principal).toBe(50000);
  expect(ln.balance).toBe(50000);
  expect(ln.rate).toBe(0.0385);
  expect(ln.takenDay).toBe(214);
  expect(ln.id).toBe('op385-1');
  expect(ev(g, `GAME.sel.op385Balance()`)).toBe(50000);
  // 旧 borrow 语义不动：按万取整、不记台账
  const g2 = createGame(); ev(g2, 'seedTalent()');
  expect(ev(g2, `GAME.mut.money.borrow(12345)`)).toBe(20000);
  expect(ev(g2, `GAME.state.money.loans.length`)).toBe(0);
  expect(ev(g2, `GAME.sel.op385Balance()`)).toBe(0);
  // borrowOp385 本身不取整：借 12345 到手 12345
  expect(ev(g2, `GAME.mut.money.borrowOp385(12345)`)).toBe(12345);
  expect(ev(g2, `GAME.state.money.loans[0].balance`)).toBe(12345);
});

test('经营贷日息：单日利息 = 余额 × 3.85% / 365，利息从现金扣、余额不变，同一天不重复计', () => {
  ev(g, `GAME.mut.money.borrowOp385(50000)`);
  ev(g, `GAME.mut.time.advanceDays(1)`); // 第 214 天 → 第 215 天
  expect(ev(g, `GAME.mut.money.accrueOp385Interest()`)).toBe(5); // round(50000 × 0.0385 / 365) = 5
  expect(ev(g, 'GAME_CASH')).toBe(12665700 + 50000 - 5);
  expect(ev(g, `GAME.state.money.loans[0].balance`)).toBe(50000); // 余额不变
  expect(ev(g, 'GAME_LOAN')).toBe(1850000);
  expect(ev(g, `GAME.state.money.loans[0].lastInterestDay`)).toBe(215);
  expect(ev(g, `GAME.mut.money.accrueOp385Interest()`)).toBe(0); // 同一天再调不重复计
  expect(ev(g, 'GAME_CASH')).toBe(12665700 + 50000 - 5);
});

test('经营贷日息：跨多天一次计息 = round(余额 × 3.85% × 天数 / 365)（fast-check）', () => {
  fc.assert(fc.property(
    fc.integer({ min: 1000, max: 500000 }),
    fc.integer({ min: 1, max: 60 }),
    (principal, days) => {
      ev(g, `GAME.state.money.loans = []; GAME.state.money.cash = 265700; GAME.state.money.loan = 1800000; GAME.state.time.day = 214;`);
      ev(g, `GAME.mut.money.borrowOp385(${principal})`);
      ev(g, `GAME.mut.time.advanceDays(${days})`);
      const got = ev(g, `GAME.mut.money.accrueOp385Interest()`);
      const want = Math.round(principal * 0.0385 * days / 365);
      const cash = ev(g, 'GAME_CASH');
      const bal = ev(g, `GAME.state.money.loans[0].balance`);
      return got === want && cash === 265700 + principal - want && bal === principal;
    }), { numRuns: 40 });
});

test('经营贷日息：计划快进 ffDays(30) 一次计 30 天利息，再调 accrue 返回 0', () => {
  ev(g, `GAME.mut.money.borrowOp385(50000)`);
  ev(g, `ffDays(30)`); // 第 214 天 → 第 244 天，不走 SIM 日边界
  expect(ev(g, `GAME.state.money.loans[0].lastInterestDay`)).toBe(244);
  expect(ev(g, 'GAME_CASH')).toBe(12665700 + 50000 - 158); // round(50000 × 0.0385 × 30 / 365) = 158
  expect(ev(g, `GAME.mut.money.accrueOp385Interest()`)).toBe(0);
});

test('经营贷日息：现金不够付利息时先扣光现金，差额计入余额（利滚入本金），台账与总额一致', () => {
  ev(g, `GAME.mut.money.borrowOp385(50000)`);
  ev(g, 'GAME_CASH = 0');
  ev(g, `GAME.mut.time.advanceDays(1)`);
  expect(ev(g, `GAME.mut.money.accrueOp385Interest()`)).toBe(5);
  expect(ev(g, 'GAME_CASH')).toBe(0);
  expect(ev(g, `GAME.state.money.loans[0].balance`)).toBe(50005);
  expect(ev(g, 'GAME_LOAN')).toBe(1850005);
});

test('经营贷还款：先还台账，还清后利息停计；台账与贷款总额始终一致', () => {
  ev(g, `GAME.mut.money.borrowOp385(50000)`);
  expect(ev(g, `GAME.mut.money.repay(20000)`)).toBe(20000);
  expect(ev(g, `GAME.state.money.loans[0].balance`)).toBe(30000); // 先抵台账
  expect(ev(g, 'GAME_LOAN')).toBe(1830000); // 1800000 + 30000
  expect(ev(g, 'GAME_CASH')).toBe(12695700);
  // 还款超过台账余额：台账清零，多余部分抵开局旧贷
  const g2 = createGame(); ev(g2, 'seedTalent()');
  ev(g2, `GAME.mut.money.borrowOp385(50000)`);
  expect(ev(g2, `GAME.mut.money.repay(100000)`)).toBe(100000);
  expect(ev(g2, `GAME.sel.op385Balance()`)).toBe(0);
  expect(ev(g2, 'GAME_LOAN')).toBe(1750000); // 1800000 + 50000 − 100000
  // 全部还清后不再计息
  expect(ev(g, `GAME.mut.money.repay(99999999)`)).toBe(1830000); // v4.15 现金>贷款，还款封顶为贷款总额
  expect(ev(g, `GAME.sel.op385Balance()`)).toBe(0);
  expect(ev(g, 'GAME_CASH')).toBe(12695700 - 1830000);
  ev(g, `GAME.mut.time.advanceDays(1)`);
  expect(ev(g, `GAME.mut.money.accrueOp385Interest()`)).toBe(0); // 余额为 0 停计
});

test('经营贷还款动作 repayOp385Loan：一次还清台账余额，还清后 toast 余额为零', () => {
  ev(g, `GAME.mut.money.borrowOp385(50000)`);
  ev(g, `GAME.mut.time.advanceDays(1)`);
  ev(g, `GAME.mut.money.accrueOp385Interest()`); // 利息 5，现金 315695
  expect(ev(g, `repayOp385Loan()`)).toBe(50000);
  expect(ev(g, `GAME.sel.op385Balance()`)).toBe(0);
  expect(ev(g, 'GAME_CASH')).toBe(12665695);
  expect(ev(g, 'GAME_LOAN')).toBe(1800000); // 回到开局旧贷
  expect(ev(g, `repayOp385Loan()`)).toBe(0); // 无贷可还
});

test('扩张贷款按钮走经营贷：缺口补足、预算审核可继续、台账与贷款总额一致', () => {
  ev(g, 'GAME_CASH = 50000');
  ev(g, `const p = createPlan('广州', 1); globalThis.__p = p;`);
  ev(g, 'approvePlanStage(__p)');
  ev(g, 'advancePlan(__p, 100)');
  expect(ev(g, '__p.stages[3].status')).toBe('blocked');
  expect(ev(g, 'takeOp385Loan(__p)')).toBe(70000); // 缺口 66000，向上取整到万
  expect(ev(g, 'GAME_CASH')).toBe(120000); // 借多少到手多少
  expect(ev(g, 'GAME_LOAN')).toBe(1870000);
  expect(ev(g, `GAME.sel.op385Balance()`)).toBe(70000);
  expect(ev(g, 'GAME_LOAN')).toBe(1800000 + ev(g, `GAME.sel.op385Balance()`));
  expect(ev(g, '__p.stages[3].status')).toBe('gate'); // 预算审核可继续
  ev(g, 'approvePlanStage(__p)'); // 预算审核通过即扣款
  expect(ev(g, 'GAME_CASH')).toBe(4000);
  ev(g, 'advancePlan(__p, 100)');
  expect(ev(g, '__p.status')).toBe('done');
  expect(ev(g, 'GAME_STORES')).toBe(69);
});

test('SIM 日边界计息：跨午夜收 1 天利息，30 天快进按天累计且不重复', () => {
  const gg = createGame();
  runInContext(SIM_SRC, gg, { filename: 'sim.js' });
  ev(gg, 'seedTalent()');
  ev(gg, 'enrichEMP()');
  ev(gg, 'SIM.reset()');
  ev(gg, 'SIM.bind()');
  ev(gg, `GAME.mut.money.borrowOp385(50000)`);
  ev(gg, `globalThis.__ints = []; GAME.on('money', p => { if (p.type === 'interestOp385') globalThis.__ints.push(p.amount); });`);
  ev(gg, 'SIM.tick(1440)'); // 第 214 天 10:30 → 第 215 天 10:30，跨 1 个午夜
  expect(ev(gg, `GAME.state.money.loans[0].lastInterestDay`)).toBe(215);
  expect(ev(gg, '__ints.reduce((n, x) => n + x, 0)')).toBe(5);
  expect(ev(gg, `GAME.mut.money.accrueOp385Interest()`)).toBe(0); // 日边界已收过，不重复
  ev(gg, 'SIM.tick(29 * 1440)'); // 再跨 29 个午夜，到第 244 天
  expect(ev(gg, `GAME.state.money.loans[0].lastInterestDay`)).toBe(244);
  expect(ev(gg, '__ints.reduce((n, x) => n + x, 0)')).toBe(150); // 每天 5 × 30 天
  expect(ev(gg, `GAME.mut.money.accrueOp385Interest()`)).toBe(0);
});
