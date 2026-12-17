import { test, expect, beforeEach } from 'vitest';
import fc from 'fast-check';
import { createGame, ev } from './harness.js';

let g;
beforeEach(() => { g = createGame(); ev(g, 'seedTalent()'); ev(g, 'enrichEMP()'); });

test('computeIntent 属性测试：任意满意度/压力/薪资/声誉下意愿恒在 [0,100]', () => {
  fc.assert(fc.property(
    fc.integer({ min: 0, max: 100 }), fc.integer({ min: 0, max: 100 }),
    fc.integer({ min: 5000, max: 30000 }), fc.integer({ min: 0, max: 100 }),
    fc.constantFrom('高', '中', '一般'),
    (sat, stress, salary, rep, potential) => {
      const intent = ev(g, `computeIntent({ dept: 'ops', slot: '区域经理', salary: ${salary}, satisfaction: ${sat}, stress: ${stress}, reputation: ${rep}, potential: '${potential}' })`);
      return intent >= 0 && intent <= 100;
    }), { numRuns: 100 });
});

test('computeIntent：满意度越低离职意愿越高（其他条件相同）', () => {
  const low = ev(g, `computeIntent({ dept: 'ops', slot: '区域经理', salary: 16000, satisfaction: 20, stress: 50, reputation: 70, potential: '中' })`);
  const high = ev(g, `computeIntent({ dept: 'ops', slot: '区域经理', salary: 16000, satisfaction: 90, stress: 50, reputation: 70, potential: '中' })`);
  expect(low).toBeGreaterThan(high);
});

function pickMgrs() {
  // 取三名区域经理并显式设定能力值（决策逻辑只看 ability 阈值：≥85 为 A 类，70–84 为 B 类，<70 为 C 类；
  // 不依赖种子随机出的具体能力，避免不同 JS 引擎排序实现差异导致漂移）
  ev(g, `globalThis.__mgrs = EMP.filter(e => e.dept === 'ops' && /区域经理/.test(e.slot)).sort((a, b) => b.ability - a.ability);
    globalThis.__a = __mgrs[0]; globalThis.__a.ability = 90;
    globalThis.__b = __mgrs[1]; globalThis.__b.ability = 75;
    globalThis.__c = __mgrs[2]; globalThis.__c.ability = 60;`);
  return {
    a: ev(g, '__a'), b: ev(g, '__b'), c: ev(g, '__c'),
  };
}

test('decideAndAct：同一事件，三类经理决策不同（A 6 步诊断 / B 4 步请示 / C 1 步记录）', () => {
  const { a, b, c } = pickMgrs();
  expect(a.ability).toBeGreaterThanOrEqual(85);
  expect(b.ability).toBeGreaterThanOrEqual(70);
  expect(b.ability).toBeLessThan(85);
  expect(c.ability).toBeLessThan(70);
  ev(g, `globalThis.__pa = decideAndAct(__a, { store: { name: '天河城店' }, pct: 18 });
    globalThis.__pb = decideAndAct(__b, { store: { name: '天河城店' }, pct: 18 });
    globalThis.__pc = decideAndAct(__c, { store: { name: '天河城店' }, pct: 18 });`);
  expect(ev(g, '__pa.kind')).toBe('A');
  expect(ev(g, '__pa.steps.length')).toBe(6);
  expect(ev(g, '__pa.diag')).toMatch(/天河城店/);
  expect(ev(g, '__pb.kind')).toBe('B');
  expect(ev(g, '__pb.steps.length')).toBe(4);
  expect(ev(g, '__pc.kind')).toBe('C');
  expect(ev(g, '__pc.steps.length')).toBe(1);
  expect(ev(g, 'LIFE.plans.length')).toBe(3);
});

test('业务用例：C 类经理计划 2 天后升级至运营总监接手，门店健康 -3', () => {
  const { c } = pickMgrs();
  expect(c.ability).toBeLessThan(70);
  ev(g, `globalThis.__pc = decideAndAct(__c, { store: { name: '天河城店' }, pct: 18 });`);
  expect(ev(g, '__pc.kind')).toBe('C');
  expect(ev(g, `BIZ.storesX.find(s => s.name === '天河城店').health`)).toBe(80);
  ev(g, 'gDay++; advancePlans();'); // 第 1 天：只记录问题
  expect(ev(g, '__pc.status')).toBe('进行中');
  expect(ev(g, '__pc.ix')).toBe(1);
  ev(g, 'gDay++; advancePlans();'); // 第 2 天：延误期满，升级
  expect(ev(g, '__pc.status')).toBe('已升级');
  expect(ev(g, `LIFE.plans.some(p => p.title === '接手处理 天河城店 营收下滑')`)).toBe(true);
  expect(ev(g, `LIFE.plans.find(p => p.title === '接手处理 天河城店 营收下滑').kind`)).toBe('A');
  expect(ev(g, `BIZ.storesX.find(s => s.name === '天河城店').health`)).toBe(77);
});

test('业务用例：A 类计划走完 6 步，门店健康 +5 并生成督办任务', () => {
  const { a } = pickMgrs();
  ev(g, 'seedCross();');
  const tasks0 = ev(g, 'XTASK.length');
  const rep0 = ev(g, '__a.reputation');
  ev(g, `globalThis.__pa = decideAndAct(__a, { store: { name: '天河城店' }, pct: 18 });`);
  for (let i = 0; i < 6; i++) ev(g, 'gDay++; advancePlans();');
  expect(ev(g, '__pa.status')).toBe('已完成');
  expect(ev(g, `BIZ.storesX.find(s => s.name === '天河城店').health`)).toBe(85);
  expect(ev(g, 'XTASK.length')).toBe(tasks0 + 1);
  expect(ev(g, `XTASK[0].name`)).toMatch(/天河城店/);
  expect(ev(g, '__a.reputation')).toBe(Math.min(99, rep0 + 3));
});
