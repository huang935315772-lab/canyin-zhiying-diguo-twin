import { test, expect, beforeEach } from 'vitest';
import fc from 'fast-check';
import { createGame, ev } from './harness.js';

let g;
beforeEach(() => { g = createGame(); ev(g, 'seedTalent()'); });

test('seedTalent 生成 203 名员工，编制总数 219', () => {
  expect(ev(g, 'EMP.length')).toBe(203);
  expect(ev(g, 'DEPTS.reduce((n, d) => n + d.hc, 0)')).toBe(219);
  expect(ev(g, 'EMP.every(e => e.ability >= 40 && e.ability <= 98 && e.salary > 0 && e.workload >= 45 && e.workload <= 140 && e.perf >= 45 && e.perf <= 99)')).toBe(true);
  // 总监 / 副总监取真实负责人姓名，不重名
  expect(ev(g, 'new Set(EMP.map(e => e.name)).size')).toBe(203);
});

test('deptEffLive：14 个部门效率恒在 [50,98]', () => {
  const effs = ev(g, 'DEPTS.map(d => deptEffLive(d))');
  expect(effs).toHaveLength(14);
  effs.forEach(e => { expect(e).toBeGreaterThanOrEqual(50); expect(e).toBeLessThanOrEqual(98); });
});

test('deptEffLive 属性测试：任意能力/负荷/满意度/精力组合下结果恒在 [50,98]', () => {
  fc.assert(fc.property(
    fc.integer({ min: 40, max: 98 }), fc.integer({ min: 45, max: 140 }),
    fc.integer({ min: 15, max: 98 }), fc.integer({ min: 15, max: 100 }),
    (ab, wl, sat, en) => {
      ev(g, `EMP.forEach(e => { if (e.dept === 'ops') { e.ability = ${ab}; e.workload = ${wl}; e.satisfaction = ${sat}; e.energy = ${en}; } })`);
      const eff = ev(g, `deptEffLive(deptById('ops'))`);
      return eff >= 50 && eff <= 98;
    }), { numRuns: 50 });
});

test('deptEffLive：缺编会拉低效率（编制充足率进公式）', () => {
  // 先把运营中心全员属性统一，排除能力波动干扰
  ev(g, `EMP.forEach(e => { if (e.dept === 'ops') { e.ability = 70; e.workload = 100; e.satisfaction = 75; e.energy = 75; e.perf = 80; } })`);
  const full = ev(g, `deptEffLive(deptById('ops'))`);
  ev(g, `EMP = EMP.filter(e => !(e.dept === 'ops' && e.id % 2 === 0)); deptById('ops')._x = null;`);
  const short = ev(g, `deptEffLive(deptById('ops'))`);
  expect(ev(g, `deptStaffed('ops')`)).toBeLessThan(46);
  expect(short).toBeLessThan(full);
});

test('deptAttrition：14 个部门月流失率恒在 [0.5,6.5]', () => {
  const ats = ev(g, 'DEPTS.map(d => deptAttrition(d))');
  ats.forEach(a => { expect(a).toBeGreaterThanOrEqual(0.5); expect(a).toBeLessThanOrEqual(6.5); });
});

test('collabScore：不同部门在 [0,98]，同部门为 100', () => {
  const ids = ev(g, 'DEPTS.map(d => d.id)');
  for (const a of ids) for (const b of ids) {
    const s = ev(g, `collabScore('${a}', '${b}')`);
    if (a === b) expect(s).toBe(100);
    else { expect(s).toBeGreaterThanOrEqual(0); expect(s).toBeLessThanOrEqual(98); }
  }
});

test('succession：每部门都有继任者，准备度在 [40,98]', () => {
  const list = ev(g, 'DEPTS.map(d => succession(d))');
  list.forEach(s => {
    expect(s).not.toBeNull();
    expect(s.name.length).toBeGreaterThan(0);
    expect(s.readiness).toBeGreaterThanOrEqual(40);
    expect(s.readiness).toBeLessThanOrEqual(98);
  });
});
