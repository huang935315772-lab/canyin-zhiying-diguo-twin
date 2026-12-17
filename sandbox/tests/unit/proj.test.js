import { test, expect, beforeEach } from 'vitest';
import fc from 'fast-check';
import { createGame, ev } from './harness.js';

let g;
beforeEach(() => { g = createGame(); ev(g, 'seedTalent()'); ev(g, 'seedProj()'); });

test('projPr 属性测试：任意任务进度下结果恒在 [0,100]，空任务为 0', () => {
  fc.assert(fc.property(
    fc.array(fc.integer({ min: 0, max: 100 }), { minLength: 0, maxLength: 12 }),
    (prs) => {
      const p = ev(g, `projPr({ tasks: ${JSON.stringify(prs.map(pr => ({ pr })))} })`);
      return p >= 0 && p <= 100;
    }), { numRuns: 100 });
  expect(ev(g, 'projPr({ tasks: [] })')).toBe(0);
  expect(ev(g, 'projPr({ tasks: [{ pr: 100 }, { pr: 50 }, { pr: 0 }] })')).toBe(50);
});

test('projSpent：只统计已付款费用', () => {
  expect(ev(g, `projSpent({ expenses: [
    { amount: 180000, status: '已付款' }, { amount: 450000, status: '已付款' },
    { amount: 60000, status: '待审批付款' }, { amount: 50000, status: '待付款' }] })`)).toBe(630000);
});

test('seedProj：迁移 6 个项目，首项目已付费用 ¥630,000', () => {
  expect(ev(g, 'XPROJ2.length')).toBe(6);
  expect(ev(g, 'projSpent(XPROJ2[0])')).toBe(630000);
  const p1 = ev(g, `XPROJ2.find(p => p.name === '国庆营销活动')`);
  expect(p1.changes).toHaveLength(1);
  expect(p1.changes[0].status).toBe('已批准');
});

test('mkTasks：新开门店自动拆出 10 个任务、覆盖 6 个部门、负责人齐全', () => {
  ev(g, `globalThis.__tasks = mkTasks('新开门店', 214);`);
  expect(ev(g, '__tasks.length')).toBe(10);
  expect(ev(g, `[...new Set(__tasks.map(t => t.dept))].length`)).toBe(6);
  expect(ev(g, `__tasks.every(t => t.owner && t.start <= t.end && t.pr === 0)`)).toBe(true);
  expect(ev(g, `__tasks.map(t => t.dept)`)).toContain('质量安全中心'); // 食品安全检查必须在内
});

test('ganttHTML：能渲染甘特图，含任务名与今日线', () => {
  const html = ev(g, 'ganttHTML(XPROJ2[0])');
  expect(typeof html).toBe('string');
  expect(html.length).toBeGreaterThan(100);
  expect(html).toContain('gantt');
  expect(html).toContain('选址评分与商圈分析'); // 新开门店模板首个任务
  expect(html).toContain('gToday'); // 金色今日竖线
});
