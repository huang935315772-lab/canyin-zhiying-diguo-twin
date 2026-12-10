import { test, expect, beforeEach } from 'vitest';
import fc from 'fast-check';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createGame, ev } from './harness.js';

const SIM_SRC = fs.readFileSync(path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', 'sim.js'), 'utf8');
const LEDGER_SRC = fs.readFileSync(path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', 'ledger.js'), 'utf8');

let g;
beforeEach(() => {
  g = createGame();
  runInContext(SIM_SRC, g, { filename: 'sim.js' });
  /* legacy 世界（不加载 cust2.js）：阶段 5 整切后 V1 到店路径只在 SIM_V1_FALLBACK
   * 开时可跑（SPEC §7.1 S4：无 cust2 的测试夹具同款置位）；不置位客流全 0。 */
  ev(g, 'SIM_V1_FALLBACK = true;');
  ev(g, 'seedTalent()');
  ev(g, 'enrichEMP()');
  ev(g, 'SIM.reset()');
  ev(g, 'SIM.bind()');
});

test('事件准时触发：未到时间不触发，到点触发', () => {
  ev(g, `SIM.schedule({ day: 214, min: 700, kind: 'payday', label: '发薪日' })`);
  ev(g, 'SIM.tick(69)'); // 10:30 → 11:39，未到 11:40
  expect(ev(g, `SIM.logArr.some(x => x.kind === '发薪')`)).toBe(false);
  ev(g, 'SIM.tick(1)'); // 到 11:40
  expect(ev(g, `SIM.logArr.some(x => x.kind === '发薪')`)).toBe(true);
});

test('事件链式：处理函数可以安排后续事件，后续事件按时触发', () => {
  ev(g, `SIM.handlers.chain = e => { SIM.schedule({ day: SIM.day, min: SIM.min + 30, kind: 'payday', label: '链式' }); SIM.log('链', '第一环'); };`);
  ev(g, `SIM.schedule({ day: 214, min: 640, kind: 'chain', label: '链式起点' })`);
  ev(g, 'SIM.tick(10)'); // 到 10:40，第一环触发，安排 +30 分钟的后续
  expect(ev(g, `SIM.logArr.some(x => x.kind === '链')`)).toBe(true);
  expect(ev(g, `SIM.logArr.some(x => x.kind === '发薪')`)).toBe(false);
  ev(g, 'SIM.tick(30)'); // 到 11:10，后续事件触发
  expect(ev(g, `SIM.logArr.some(x => x.kind === '发薪')`)).toBe(true);
});

test('结算营收恒 ≥0，利润为有限数，总账恒等式成立（V2 契约）（fast-check）', () => {
  /* V2 契约（SIMV2 定案）：营收在结账事件入账、工资发薪日凭单据出账，日结利润是事件汇总数；
   * 人工只累计进发薪单据（storeAccruedC），不进日结利润公式、不在结算时扣现金。
   * 故不再断言「现金变动等于利润」，改断言总账恒等式：
   *   当日 Σjournal 净额 == 当日各科目事件汇总净额（journalDaily 当日 inC−outC 的增量）
   *   且任意时刻 cash == openingC + journalDroppedC + Σjournal（逐分，LEDGER.verify）。 */
  runInContext(LEDGER_SRC, g, { filename: 'ledger.js' });
  ev(g, 'LEDGER.ensure()');
  fc.assert(fc.property(
    fc.integer({ min: 20, max: 120 }), fc.integer({ min: 5, max: 40 }),
    fc.integer({ min: 120, max: 400 }), fc.integer({ min: 40, max: 100 }),
    fc.integer({ min: 1, max: 999 }),
    (seats, staff, area, health, id) => {
      ev(g, 'SIM.settled = {};');
      ev(g, `globalThis.__s = { id: ${1000 + id}, name: '测店${id}', seats: ${seats}, staff: ${staff}, area: ${area}, health: ${health} };`);
      const jLen0 = ev(g, 'GAME.state.money.journal.length');
      const jd0 = ev(g, 'GAME.state.money.journalDaily[214] ? GAME.state.money.journalDaily[214].inC - GAME.state.money.journalDaily[214].outC : 0');
      const r = ev(g, `SIM.settleDay(__s, 214)`);
      if (!r) return false;
      const jNet = ev(g, `GAME.state.money.journal.slice(${jLen0}).reduce((n, e) => n + e.amountC, 0)`);
      const jdNet = ev(g, 'GAME.state.money.journalDaily[214] ? GAME.state.money.journalDaily[214].inC - GAME.state.money.journalDaily[214].outC : 0') - jd0;
      const cashIdentity = ev(g, 'LEDGER.verify().ok') &&
        ev(g, 'Math.round(GAME.state.money.cash * 100)') ===
          ev(g, 'GAME.state.money.openingC + (GAME.state.money.journalDroppedC || 0) + GAME.state.money.journal.reduce((n, e) => n + e.amountC, 0)');
      return r.rev >= 0 && Number.isFinite(r.profit)
        && Number.isInteger(r.revC) && Number.isInteger(r.rentC) && Number.isInteger(r.laborC) && Number.isInteger(r.foodC)
        && r.profitC === r.revC - r.rentC - r.foodC
        && r.rev - r.rent - r.food === r.profit
        && jNet === jdNet && cashIdentity;
    }), { numRuns: 60 });
});

test('队列与在制品永不为负，厨房在制品不超过厨师并行上限（fast-check）', () => {
  fc.assert(fc.property(
    fc.integer({ min: 20, max: 120 }), fc.integer({ min: 5, max: 40 }),
    fc.integer({ min: 40, max: 100 }), fc.integer({ min: 1, max: 600 }),
    fc.integer({ min: 1, max: 999 }),
    (seats, staff, health, minutes, id) => {
      ev(g, 'SIM.flows = {}; SIM.today = { rev: 0, profit: 0, orders: 0, customers: 0 };');
      ev(g, `globalThis.__s = { id: ${2000 + id}, name: '流店${id}', seats: ${seats}, staff: ${staff}, area: 200, health: ${health} };`);
      ev(g, `SIM.flowTick(__s, ${minutes})`);
      const f = ev(g, `SIM.flows[${2000 + id}]`);
      const chefs = Math.max(1, Math.round(staff * 0.3));
      return f.queue >= 0 && f.seated >= 0 && f.toCook >= 0 && f.cooking >= 0 && f.cooking <= chefs * 2
        && f.ready >= 0 && f.delivering >= 0 && f.served >= 0 && f.paid >= 0 && f.lost >= 0
        && f.todayPaid >= 0 && f.todayRev >= 0;
    }), { numRuns: 60 });
});

test('厨房吞吐有上限：长时间高峰后在制品仍 ≤ 厨师×2', () => {
  ev(g, `globalThis.__s = { id: 3001, name: '高峰店', seats: 120, staff: 30, area: 300, health: 90 };`);
  ev(g, 'SIM.flowTick(__s, 600)');
  const f = ev(g, 'SIM.flows[3001]');
  expect(f.cooking).toBeLessThanOrEqual(18); // 厨师 9 人 × 2
  expect(f.cooking).toBeGreaterThanOrEqual(0);
  ev(g, 'SIM.flowTick(__s, 600)');
  expect(ev(g, 'SIM.flows[3001].cooking')).toBeLessThanOrEqual(18);
});

test('总部协同只在阈值越过时触发：健康 80 无任务，降到 70 建任务，再跑一次不重复', () => {
  ev(g, 'SIM.deptTick()');
  const t0 = ev(g, 'XTASK ? XTASK.length : 0');
  expect(ev(g, `XTASK.some(t => (t.name || '').indexOf('天河城店') >= 0)`)).toBe(false);
  ev(g, 'BIZ.storesX[0].health = 70');
  ev(g, 'SIM.deptTick()');
  expect(ev(g, `XTASK.some(t => (t.name || '').indexOf('天河城店') >= 0)`)).toBe(true);
  const t1 = ev(g, 'XTASK.length');
  expect(t1).toBe(t0 + 1);
  ev(g, 'SIM.deptTick()'); // 同一天再扫：去重，不重复建
  expect(ev(g, 'XTASK.length')).toBe(t1);
});

test('总部协同：原料可用天数 <5 自动发起采购申请', () => {
  ev(g, `BIZ.inv = [['青菜（时令）', '390 斤', '260 斤', 1.5, '告急'], ['大米（东北）', '2,150 斤', '480 斤', 4.5, '正常']];`);
  ev(g, 'SIM.deptTick()');
  expect(ev(g, `APPR.some(a => a.type === '采购申请' && a.title.indexOf('青菜') >= 0)`)).toBe(true);
  const n1 = ev(g, 'APPR.length');
  ev(g, 'SIM.deptTick()');
  expect(ev(g, 'APPR.length')).toBe(n1); // 去重
});

test('总部协同：预算执行率 >85% 自动要求提交费用预测', () => {
  ev(g, `DEPTS.find(d => d.id === 'mkt').used = 90;`);
  ev(g, 'SIM.deptTick()');
  expect(ev(g, `XTASK.some(t => (t.name || '').indexOf('品牌营销中心') >= 0 && (t.name || '').indexOf('费用预测') >= 0)`)).toBe(true);
});

test('时间推进后各子系统读到同一天：SIM、日、全局天、生活模拟同一天', () => {
  expect(ev(g, 'SIM.day')).toBe(214);
  expect(ev(g, 'gDay')).toBe(214);
  ev(g, 'SIM.tick(1440)'); // 快进一整天
  expect(ev(g, 'SIM.day')).toBe(215);
  expect(ev(g, 'gDay')).toBe(215);
  expect(ev(g, 'LIFE.lastDay')).toBe(215); // 生活模拟在日边界跑过一次
  expect(ev(g, 'SIM.lastSettle.day')).toBe(214); // 昨日已结算
  expect(ev(g, 'SIM.lastSettle.orders')).toBeGreaterThanOrEqual(0);
});

test('速度语义：暂停时 tick 不推进，恢复后正常推进', () => {
  ev(g, 'SIM.setSpeed(0)');
  ev(g, 'SIM.tick(600)');
  expect(ev(g, 'SIM.min')).toBe(630);
  expect(ev(g, 'gDay')).toBe(214);
  ev(g, 'SIM.setSpeed(2)');
  ev(g, 'SIM.tick(60)');
  expect(ev(g, 'SIM.min')).toBe(690);
});

test('旗舰店逐客明细：各阶段人数之和等于在店顾客数，结账数随时间增长', () => {
  const s0 = ev(g, 'SIM.flagshipStages()');
  expect(s0).not.toBeNull();
  ev(g, `SIM.flowTick(BIZ.storesX[0], 180)`);
  const s1 = ev(g, 'SIM.flagshipStages()');
  const sum = s1.queued + s1.seated + s1.ordered + s1.cooking + s1.ready + s1.delivering + s1.eating + s1.paying;
  expect(sum).toBe(s1.active);
  expect(s1.arrived).toBeGreaterThan(s0.arrived);
  ev(g, `SIM.flowTick(BIZ.storesX[0], 300)`);
  const s2 = ev(g, 'SIM.flagshipStages()');
  expect(s2.paid).toBeGreaterThanOrEqual(s1.paid);
  expect(s2.todayRev).toBeGreaterThanOrEqual(0);
});

test('供应商到货事件：已发货采购单变已入库，库存增加', () => {
  ev(g, `BIZ.pos = [['PO-2026-0901', '白云肉联食品', '肉类', 28600, '已发货']]; BIZ.inv = [['五花肉（冷鲜）', '1,240 斤', '186 斤', 6.7, '正常']];`);
  ev(g, `SIM.schedule({ day: 214, min: SIM.min, kind: 'delivery', label: '到货' })`);
  ev(g, 'SIM.runDue()');
  expect(ev(g, `BIZ.pos[0][4]`)).toBe('已入库');
  expect(ev(g, `BIZ.inv[0][1]`)).toBe('1,540 斤');
  expect(ev(g, `BIZ.inv[0][3]`)).toBeGreaterThan(6.7);
});

test('培训完成事件：能力 +2、满意度 +3、状态回工作中（同一天内触发，不经过日边界，避免与 lifeDayTick 的培训处理重复）', () => {
  ev(g, `globalThis.__e = EMP.find(e => e.potential === '高') || EMP[0]; __e.trainDue = 214; __e.trainCourse = '专项技能提升'; __e.state = '培训中'; __e.ability = 70; __e.satisfaction = 70;`);
  ev(g, `SIM.schedule({ day: 214, min: 700, kind: 'training-done', payload: { empId: __e.id }, label: '培训完成' })`);
  ev(g, 'SIM.tick(69)'); // 10:30 → 11:39，未到 11:40
  expect(ev(g, '__e.ability')).toBe(70);
  ev(g, 'SIM.tick(1)'); // 到 11:40，事件触发
  expect(ev(g, '__e.ability')).toBe(72);
  expect(ev(g, '__e.satisfaction')).toBe(73);
  expect(ev(g, '__e.state')).toBe('工作中');
});

/* ================= RUN-8：晋升提名门槛 88→85 =================
 * 根因：种子花名册最高分 87（林静姝），旧门槛 88 从不触发。
 * 用构造花名册测门槛本身：其余人一律压到不触发（perf 70 / 潜力“中”），
 * 只留 EMP[0] 作候选。提名落点是 LIFE.feed 的“的晋升考察”一条。 */
function _hrRoster(perf0, potential0, level0) {
  ev(g, `EMP.forEach(e => { e.perf = 70; e.potential = '中'; e.level = '经理'; });`);
  ev(g, `EMP[0].perf = ${perf0}; EMP[0].potential = '${potential0}'; EMP[0].level = '${level0}';`);
  ev(g, 'LIFE.feed.length = 0; SIM.flags = {}; SIM._sig = {};');
}
function _hrNominated() {
  return ev(g, `LIFE.feed.some(f => (f.text || '').indexOf('的晋升考察') >= 0)`);
}
function _hrNominee() {
  return ev(g, `LIFE.feed.find(f => (f.text || '').indexOf('的晋升考察') >= 0)`);
}

test('RUN-8：最高分 87 构造花名册——提名现在能触发（旧门槛 88 下永不触发）', () => {
  _hrRoster(87, '高', '经理');
  ev(g, 'SIM._hrRule()');
  expect(_hrNominated()).toBe(true);
  expect(_hrNominee().text).toContain(ev(g, 'EMP[0].name'));
});

test('RUN-8：perf 84 仍不触发', () => {
  _hrRoster(84, '高', '经理');
  ev(g, 'SIM._hrRule()');
  expect(_hrNominated()).toBe(false);
});

test('RUN-8：边界 85 触发', () => {
  _hrRoster(85, '高', '经理');
  ev(g, 'SIM._hrRule()');
  expect(_hrNominated()).toBe(true);
});

test('RUN-8：总监不提名（门槛之外的另一 conjunct 不动）', () => {
  _hrRoster(87, '高', '总监');
  ev(g, 'SIM._hrRule()');
  expect(_hrNominated()).toBe(false);
});
