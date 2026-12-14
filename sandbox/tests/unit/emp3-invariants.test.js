/* SIM V2 阶段 3 · 参数与纯函数不变式（SIMV2-STAGE3-SPEC.md §2 / §6 F1 / §10 坑清单）。
 * 跑法：npx vitest run tests/unit/emp3-invariants.test.js
 * 分两层：
 *  (1) 源码自查（常跑）：emp3.js 顶部常量与规格值一致、禁 Math.random / Date.now、
 *      Tier B 只许稀疏种（§2.5）、不碰钱（无 LEDGER.post / addCash）。
 *  (2) 真实现层（emp3.js 落地后激活）：疲劳-出餐单调性（fast-check）、派单守恒、
 *      轮休阈值边界、效用单调性与平分优先级、确定性重演。
 * 实现文件不动；本文件只读 employee/emp3.js（若存在）。 */
import { test, expect, describe } from 'vitest';
import fc from 'fast-check';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ev } from './harness.js';
import { createEmp3World, emp3Available, emp3Ready } from './sim2-shadow.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const EMP3_PATH = path.join(SB, 'employee', 'emp3.js');
const EMP3_SRC = fs.existsSync(EMP3_PATH) ? fs.readFileSync(EMP3_PATH, 'utf8') : '';

const J = (g, code) => JSON.parse(ev(g, `JSON.stringify(${code})`));
const tierB = g => J(g, `(typeof SIM2 !== 'undefined' && SIM2.tierB) || (SIM._tierB || [])`);
const emp3 = g => J(g, `GAME.state.sim2 && GAME.state.sim2.emp3 ? GAME.state.sim2.emp3 : null`);
const store1 = g => J(g, `SIM.data.stores()[0]`);
const staffOf = (g, storeId) => J(g, `GAME.state.sim2.emp3.staff[${storeId}]`);
const chefOf = (g, storeId, idx) => {
  const list = staffOf(g, storeId).filter(e => e.role === 'chef');
  return list[idx];
};

function setClock(g, day, min) {
  ev(g, `GAME.state.time.day = ${day}; GAME.state.time.min = ${min}; SIM.day = ${day}; SIM.min = ${min}; gDay = ${day}; gMin = ${min};`);
}
/** 把某店某厨师的疲劳/状态/在手单数写死（测试内写死，不走生成流）。 */
function setChef(g, storeId, empId, patch) {
  ev(g, `(() => {
    const list = GAME.state.sim2.emp3.staff[${storeId}];
    const c = list.find(e => e.id === '${empId}');
    if (!c) throw new Error('chef not found ${empId}');
    Object.assign(c, ${JSON.stringify(patch)});
  })()`);
}
/** 伪造一个已派单的顾客对象（绕过 _custTick，直接测 emp3CookDone 的结算口径）。 */
function fakeOrder(g, storeId, chefId, cookMin, queueWaitMin) {
  return { _emp3ChefId: chefId, _emp3CookMin: cookMin, _emp3QueueWaitMin: queueWaitMin, seq: 0 };
}

/* ================= (1) 源码自查 ================= */
describe('源码自查：常量 / 禁令 / 事件分级 / 不碰钱', () => {
  test('emp3.js 落地（未落地时本文件其余套件跳过，不算失败）', () => {
    console.log(`[stage3-inv] emp3.js 落地：${emp3Available}`);
    expect(typeof emp3Available).toBe('boolean');
  });

  test('顶部常量与规格 §2 定案值一致', () => {
    if (!emp3Available) return;
    const g = createEmp3World(42);
    expect(ev(g, 'EMP3_BASE_COOK_MIN')).toBe(8);
    expect(ev(g, 'EMP3_REST_AT')).toBe(70);
    expect(ev(g, 'EMP3_REST_UNTIL')).toBe(30);
    expect(ev(g, 'EMP3_SLOW_FULFIL_MIN')).toBe(16);
    expect(ev(g, 'EMP3_COOK_MIN_LO')).toBe(3);
    expect(ev(g, 'EMP3_COOK_MIN_HI')).toBe(18);
    expect(ev(g, 'EMP3_MAX_ORDERS_PER_CHEF')).toBe(2);
    expect(ev(g, 'EMP3_FATIGUE_CHEF')).toBe(2.0);
    expect(ev(g, 'EMP3_FATIGUE_SERVER')).toBe(0.5);
    expect(ev(g, 'EMP3_FATIGUE_CASHIER')).toBe(0.3);
    expect(ev(g, 'EMP3_OVERNIGHT_RECOVER')).toBe(40);
    expect(ev(g, 'EMP3_RECALL_FATIGUE')).toBe(5);
    expect(ev(g, 'EMP3_REASSIGN_COUNT')).toBe(3);
    expect(ev(g, 'EMP3_ESCALATE_HOURS')).toBe(2);
    expect(ev(g, 'EMP3_ESCALATE_COOLDOWN_MIN')).toBe(1440);
    expect(ev(g, 'EMP3_REGIONAL_HEALTH_LINE')).toBe(75);
    expect(ev(g, 'EMP3_LOST_RATE_LINE')).toBe(0.12);
    expect(ev(g, 'EMP3_ESCALATION_BONUS')).toBe(10);
    expect(ev(g, 'EMP3_GOAL_W.keepCook')).toBe(1.0);
    expect(ev(g, 'EMP3_GOAL_W.cutLost')).toBe(1.2);
    expect(ev(g, 'EMP3_GOAL_W.clearBacklog')).toBe(0.8);
  });

  test('禁 Math.random / Date.now（§10 坑 8；注释里的文字不算，须带调用括号才算）', () => {
    expect(/Math\.random\s*\(/.test(EMP3_SRC)).toBe(false);
    expect(/Date\.now\s*\(/.test(EMP3_SRC)).toBe(false);
  });

  test('Tier B 只许稀疏种（§2.5 / §10 坑 1）：_emp3EvB 的 kind 字面量全在允许表内', () => {
    const allowed = new Set([
      'store.kitchen.slow', 'emp.rest.start', 'emp.rest.end',
      'emp.act', 'emp.plan.created', 'emp.plan.completed', 'emp.plan.abandoned',
      'emp.quit', /* v2.75 店员满意度见底走人，每店每天至多 1 条，稀疏种 */
      'emp.hire', /* v2.76 招聘录用，玩家亲手办，稀疏种 */
    ]);
    const kinds = [...EMP3_SRC.matchAll(/_emp3EvB\('([^']+)'/g)].map(m => m[1]);
    expect(kinds.length).toBeGreaterThan(0);
    for (const k of kinds) expect(allowed.has(k)).toBe(true);
    expect(EMP3_SRC.includes(`_emp3EvB('cust.order'`)).toBe(false);
    expect(EMP3_SRC.includes(`_emp3EvB('cust.pay'`)).toBe(false);
  });

  test('不碰钱：emp3.js 无 LEDGER.post / addCash / disbursePayroll（§3 表第 6 条）', () => {
    expect(EMP3_SRC.includes('LEDGER.post')).toBe(false);
    expect(EMP3_SRC.includes('addCash')).toBe(false);
    expect(EMP3_SRC.includes('disbursePayroll')).toBe(false);
  });

  test('不碰七系统契约值：emp3.js 不写 rivals / dishes / talent 的域', () => {
    expect(EMP3_SRC.includes('RIVALS.')).toBe(false);
    expect(EMP3_SRC.includes('dishDayTick')).toBe(false);
    expect(EMP3_SRC.includes('deptEffLive')).toBe(false);
    expect(EMP3_SRC.includes('DISH_PHASE2_TRAFFIC')).toBe(false);
  });
});

/* ================= (2) 纯函数不变式 ================= */
describe.skipIf(!emp3Available)('疲劳-出餐单调性（F1，fast-check）', () => {
  test('固定技能 70 与 kitchenPrepF 1.0：疲劳 ↑ → cookMin 不降', () => {
    const g = createEmp3World(42);
    fc.assert(fc.property(
      fc.integer({ min: 0, max: 100 }), fc.integer({ min: 0, max: 100 }),
      (f1, f2) => {
        if (f1 === f2) return true;
        const a = ev(g, `emp3CookMinFor({ skill: 70, fatigue: ${f1} }, 1)`);
        const b = ev(g, `emp3CookMinFor({ skill: 70, fatigue: ${f2} }, 1)`);
        return f1 < f2 ? a <= b : b <= a;
      }), { numRuns: 200 });
  });

  test('固定疲劳 40：技能 ↑ → cookMin 不升', () => {
    const g = createEmp3World(42);
    fc.assert(fc.property(
      fc.integer({ min: 40, max: 95 }), fc.integer({ min: 40, max: 95 }),
      (s1, s2) => {
        if (s1 === s2) return true;
        const a = ev(g, `emp3CookMinFor({ skill: ${s1}, fatigue: 40 }, 1)`);
        const b = ev(g, `emp3CookMinFor({ skill: ${s2}, fatigue: 40 }, 1)`);
        return s1 < s2 ? a >= b : b >= a;
      }), { numRuns: 200 });
  });

  test('cookMin 恒在 [3, 18]（任意技能 / 疲劳 / 半成品因子）', () => {
    const g = createEmp3World(42);
    fc.assert(fc.property(
      fc.integer({ min: 40, max: 95 }), fc.integer({ min: 0, max: 100 }),
      fc.double({ min: 0.72, max: 1.0, noNaN: true }),
      (skill, fatigue, kpf) => {
        const v = ev(g, `emp3CookMinFor({ skill: ${skill}, fatigue: ${fatigue} }, ${kpf})`);
        return v >= 3 && v <= 18;
      }), { numRuns: 200 });
  });

  test('F1 比值：疲劳 0 → 90（技能 70）时 cookMin 比值落在 [1.62, 1.82]', () => {
    const g = createEmp3World(42);
    const c0 = ev(g, `emp3CookMinFor({ skill: 70, fatigue: 0 }, 1)`);
    const c90 = ev(g, `emp3CookMinFor({ skill: 70, fatigue: 90 }, 1)`);
    expect(c0).toBe(7.0);
    expect(c90).toBe(12.1);
    const ratio = c90 / c0;
    expect(ratio).toBeGreaterThanOrEqual(1.62);
    expect(ratio).toBeLessThanOrEqual(1.82);
  });

  test('系数锚点：skillF(95)=0.73、skillF(70)=0.88、skillF(50)=1.00、skillF(40)=1.06；fatigueF(0)=1.00、fatigueF(50)=1.40、fatigueF(100)=1.80', () => {
    const g = createEmp3World(42);
    expect(ev(g, 'emp3SkillF(95)')).toBeCloseTo(0.73, 10);
    expect(ev(g, 'emp3SkillF(70)')).toBeCloseTo(0.88, 10);
    expect(ev(g, 'emp3SkillF(50)')).toBeCloseTo(1.00, 10);
    expect(ev(g, 'emp3SkillF(40)')).toBeCloseTo(1.06, 10);
    expect(ev(g, 'emp3FatigueF(0)')).toBeCloseTo(1.00, 10);
    expect(ev(g, 'emp3FatigueF(50)')).toBeCloseTo(1.40, 10);
    expect(ev(g, 'emp3FatigueF(100)')).toBeCloseTo(1.80, 10);
  });

  test('规格例：技能 70、疲劳 40、半成品因子 0.85 → cookMin ≈ 7.9；技能 40、疲劳 100、无半成品 → ≈ 15.3', () => {
    const g = createEmp3World(42);
    expect(ev(g, `emp3CookMinFor({ skill: 70, fatigue: 40 }, 0.85)`)).toBeCloseTo(7.9, 1);
    expect(ev(g, `emp3CookMinFor({ skill: 40, fatigue: 100 }, 1)`)).toBeCloseTo(15.3, 1);
  });
});

describe.skipIf(!emp3Available)('派单守恒与轮休阈值', () => {
  test('派单守恒：3 厨师 × 2 单 = 6 单后第 7 单返回 null；每厨师 activeOrders ≤ 2', () => {
    const g = createEmp3World(42);
    setClock(g, 214, 660);
    const s1 = store1(g);
    expect(staffOf(g, s1.id).filter(e => e.role === 'chef').length).toBe(3);
    const abs = 214 * 1440 + 660;
    const results = [];
    for (let i = 0; i < 7; i++) {
      results.push(ev(g, `(() => { const r = emp3AssignCook(SIM.data.stores()[0], { _emp3OrderAbs: ${abs} }); return r ? { chefId: r.chefId, cookMin: r.cookMin } : null; })()`));
    }
    expect(results.slice(0, 6).every(r => r !== null)).toBe(true);
    expect(results[6]).toBe(null);
    const chefs = staffOf(g, s1.id).filter(e => e.role === 'chef');
    expect(chefs.every(c => c.activeOrders <= 2)).toBe(true);
    expect(chefs.reduce((n, c) => n + c.activeOrders, 0)).toBe(6);
    expect(chefs.every(c => c.activeOrders === 2)).toBe(true);
  });

  test('派单分数：技能差 10 分 ≈ 疲劳差 20 点；平分取 seq 最小', () => {
    const g = createEmp3World(42);
    setClock(g, 214, 660);
    const s1 = store1(g);
    const chefs = staffOf(g, s1.id).filter(e => e.role === 'chef');
    // 厨师 A：技能 80 疲劳 60 → 分数 50；厨师 B：技能 70 疲劳 40 → 分数 50；平分取 seq 小者
    setChef(g, s1.id, chefs[0].id, { skill: 80, fatigue: 60, state: 'idle', activeOrders: 0 });
    setChef(g, s1.id, chefs[1].id, { skill: 70, fatigue: 40, state: 'idle', activeOrders: 0 });
    setChef(g, s1.id, chefs[2].id, { skill: 40, fatigue: 0, state: 'resting', activeOrders: 0 });
    const abs = 214 * 1440 + 660;
    const r = ev(g, `(() => { const x = emp3AssignCook(SIM.data.stores()[0], { _emp3OrderAbs: ${abs} }); return x ? x.chefId : null; })()`);
    expect(r).toBe(chefs[0].id); // 平分取 seq 最小（chefs[0] 先生成，seq 最小）
    // 休息中的厨师不参选：把 A 疲劳拉到 100（分数 30），B 应中选
    setChef(g, s1.id, chefs[0].id, { skill: 80, fatigue: 100, state: 'idle', activeOrders: 0 });
    const r2 = ev(g, `(() => { const x = emp3AssignCook(SIM.data.stores()[0], { _emp3OrderAbs: ${abs} }); return x ? x.chefId : null; })()`);
    expect(r2).toBe(chefs[1].id);
  });

  test('轮休阈值边界：完成 1 单后疲劳 70 进休息、69 不进（F3 边界）', () => {
    const g = createEmp3World(42);
    setClock(g, 214, 660);
    const s1 = store1(g);
    const chefs = staffOf(g, s1.id).filter(e => e.role === 'chef');
    const [a, b] = [chefs[0], chefs[1]];
    // A：68 + 2 = 70 → 休息（B 在岗可顶）；B 保持 idle
    setChef(g, s1.id, a.id, { skill: 70, fatigue: 68, state: 'cooking', activeOrders: 1 });
    setChef(g, s1.id, b.id, { skill: 70, fatigue: 30, state: 'idle', activeOrders: 0 });
    const orderA = fakeOrder(g, s1.id, a.id, 8, 0);
    ev(g, `globalThis.__oA = ${JSON.stringify(orderA)}`);
    ev(g, 'emp3CookDone(SIM.data.stores()[0], globalThis.__oA)');
    expect(staffOf(g, s1.id).find(e => e.id === a.id).state).toBe('resting');
    expect(tierB(g).some(e => e.kind === 'emp.rest.start' && e.payload.empId === a.id)).toBe(true);
    // C：67 + 2 = 69 → 不休息
    const c = chefs[2];
    setChef(g, s1.id, c.id, { skill: 70, fatigue: 67, state: 'cooking', activeOrders: 1 });
    const orderC = fakeOrder(g, s1.id, c.id, 8, 0);
    ev(g, `globalThis.__oC = ${JSON.stringify(orderC)}`);
    ev(g, 'emp3CookDone(SIM.data.stores()[0], globalThis.__oC)');
    expect(staffOf(g, s1.id).find(e => e.id === c.id).state).toBe('idle');
  });

  test('无顶班厨师时不强制轮休（疲劳 ≥70 仍继续待命，restAfter 保留）', () => {
    const g = createEmp3World(42);
    setClock(g, 214, 660);
    const s1 = store1(g);
    const chefs = staffOf(g, s1.id).filter(e => e.role === 'chef');
    // 三厨师全满单在手（activeOrders 2/2/1）：A 做完 1 单后 activeOrders 1，不触发轮休判断；
    // 再让 A 做完第 2 单：此时 B、C 仍在 cooking 且满单，无人可顶 → A 不休息
    setChef(g, s1.id, chefs[0].id, { skill: 70, fatigue: 80, state: 'cooking', activeOrders: 2 });
    setChef(g, s1.id, chefs[1].id, { skill: 70, fatigue: 30, state: 'cooking', activeOrders: 2 });
    setChef(g, s1.id, chefs[2].id, { skill: 70, fatigue: 30, state: 'cooking', activeOrders: 2 });
    const o1 = fakeOrder(g, s1.id, chefs[0].id, 8, 0);
    ev(g, `globalThis.__o1 = ${JSON.stringify(o1)}`);
    ev(g, 'emp3CookDone(SIM.data.stores()[0], globalThis.__o1)');
    expect(staffOf(g, s1.id).find(e => e.id === chefs[0].id).state).toBe('cooking');
    const o2 = fakeOrder(g, s1.id, chefs[0].id, 8, 0);
    ev(g, `globalThis.__o2 = ${JSON.stringify(o2)}`);
    ev(g, 'emp3CookDone(SIM.data.stores()[0], globalThis.__o2)');
    const a = staffOf(g, s1.id).find(e => e.id === chefs[0].id);
    expect(a.state).toBe('idle'); // 无人可顶，不进休息
    expect(a.fatigue).toBe(84);
  });

  test('F3 轮休恢复：35 分钟降 ≥35 点；≤30 自动回 idle；idle 待命 1 小时疲劳不变', () => {
    const g = createEmp3World(42);
    setClock(g, 214, 660);
    const s1 = store1(g);
    const chefs = staffOf(g, s1.id).filter(e => e.role === 'chef');
    const a = chefs[0];
    setChef(g, s1.id, a.id, { skill: 70, fatigue: 75, state: 'resting', activeOrders: 0 });
    ev(g, `(() => { const s = SIM.data.stores()[0]; for (let i = 0; i < 7; i++) emp3RestTick(s, 5); })()`);
    const after35 = staffOf(g, s1.id).find(e => e.id === a.id);
    expect(75 - after35.fatigue).toBeGreaterThanOrEqual(35);
    expect(after35.state).toBe('resting'); // 75 − 42 = 33，仍 >30，未回
    ev(g, `emp3RestTick(SIM.data.stores()[0], 5)`);
    const after40 = staffOf(g, s1.id).find(e => e.id === a.id);
    expect(after40.fatigue).toBeLessThanOrEqual(30);
    expect(after40.state).toBe('idle');
    expect(tierB(g).some(e => e.kind === 'emp.rest.end' && e.payload.empId === a.id)).toBe(true);
    // idle 待命 1 小时疲劳不变（待命不是休息，§10 坑 5）
    const f0 = after40.fatigue;
    ev(g, `(() => { const s = SIM.data.stores()[0]; for (let i = 0; i < 12; i++) emp3RestTick(s, 5); })()`);
    expect(staffOf(g, s1.id).find(e => e.id === a.id).fatigue).toBe(f0);
  });

  test('召回 +5：休息中厨师被召回后疲劳 +5 并回 idle', () => {
    const g = createEmp3World(42);
    setClock(g, 214, 660);
    const s1 = store1(g);
    const a = staffOf(g, s1.id).find(e => e.role === 'chef');
    setChef(g, s1.id, a.id, { skill: 70, fatigue: 40, state: 'resting', activeOrders: 0 });
    expect(ev(g, `emp3RecallChef(${s1.id}, '${a.id}')`)).toBe(true);
    const after = staffOf(g, s1.id).find(e => e.id === a.id);
    expect(after.state).toBe('idle');
    expect(after.fatigue).toBe(45);
  });
});

describe.skipIf(!emp3Available)('效用单调性与确定性', () => {
  /** 构造效用输入：avgFulfil（员工日统计）、lostRate（顾客日统计）、toCook（flowState）。 */
  function setInputs(g, storeId, avgFulfil, lost, arrived, toCook) {
    const day = 214;
    ev(g, `(() => {
      const e3 = GAME.state.sim2.emp3;
      if (!e3.dayStats[${day}]) e3.dayStats[${day}] = {};
      e3.dayStats[${day}][${storeId}] = {
        cookSumMin: 0, cookN: 0, fulfilSumMin: ${avgFulfil * 10}, fulfilN: 10,
        slowOrders: 0, restShifts: 0, avgFatigue: 0, lostByWait: 0,
        cookAvgMin: null, cookMinAvg: null, fulfilAvgMin: null,
        queueWaitSumMin: 0, queueWaitN: 0,
      };
      const c2 = GAME.state.sim2.cust;
      if (c2) {
        if (!c2.dayStats[${day}]) c2.dayStats[${day}] = {};
        c2.dayStats[${day}][${storeId}] = { arrived: ${arrived}, lost: ${lost} };
      }
      const f = SIM.flowState(SIM.data.stores().find(s => s.id === ${storeId}));
      f.toCook = ${toCook};
    })()`);
  }

  test('效用单调：avgFulfil ↑ → U(keepCook) ↑；lostRate ↑ → U(cutLost) ↑；toCook ↑ → U(clearBacklog) ↑', () => {
    const g = createEmp3World(42);
    setClock(g, 214, 660);
    const s1 = store1(g);
    setInputs(g, s1.id, 8, 0, 100, 0);
    const u1 = J(g, `emp3GoalUtilities(SIM.data.stores()[0]).utilities`);
    expect(u1.keepCook).toBeCloseTo(0.5, 10);
    expect(u1.cutLost).toBe(0);
    expect(u1.clearBacklog).toBe(0);
    setInputs(g, s1.id, 16, 12, 100, 12);
    const u2 = J(g, `emp3GoalUtilities(SIM.data.stores()[0]).utilities`);
    expect(u2.keepCook).toBeCloseTo(1.0, 10);
    expect(u2.cutLost).toBeCloseTo(1.2, 10);
    expect(u2.clearBacklog).toBeCloseTo(1.6, 10); // 0.8 × (12/6=2 钳制) = 1.6
  });

  test('效用平分取 cutLost > keepCook > clearBacklog', () => {
    const g = createEmp3World(42);
    setClock(g, 214, 660);
    const s1 = store1(g);
    // avgFulfil 16 → U(keepCook)=1.0；lostRate 0.10 → U(cutLost)=1.2×(0.10/0.12)=1.0；toCook 0
    setInputs(g, s1.id, 16, 10, 100, 0);
    ev(g, `emp3MgrTick(SIM.data.stores()[0], 11)`);
    const plan = J(g, `GAME.state.sim2.emp3.plans.find(p => p.storeId === ${s1.id} && p.status === '进行中')`);
    expect(plan).not.toBe(null);
    expect(plan.goalKind).toBe('cutLost');
  });

  test('同种子重演一致：两世界员工表（技能 / 疲劳 / id）逐项相等', () => {
    const g1 = createEmp3World(42);
    const g2 = createEmp3World(42);
    expect(J(g1, 'GAME.state.sim2.emp3.staff')).toEqual(J(g2, 'GAME.state.sim2.emp3.staff'));
    const g3 = createEmp3World(7);
    expect(J(g1, 'GAME.state.sim2.emp3.staff')).not.toEqual(J(g3, 'GAME.state.sim2.emp3.staff'));
  });

  test('确定性：同一厨师同一疲劳下 cookMin 逐次相等（运行时无随机项）', () => {
    const g = createEmp3World(42);
    const vals = [];
    for (let i = 0; i < 5; i++) vals.push(ev(g, `emp3CookMinFor({ skill: 70, fatigue: 40 }, 1)`));
    expect(new Set(vals).size).toBe(1);
    expect(vals[0]).toBe(9.3); // 8 × 0.88 × 1.32 = 9.2928 → round1 9.3
  });
});
