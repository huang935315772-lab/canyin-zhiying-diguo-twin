/* v4.41 合理性清假数：部门工作台三处写死值没台账
 * 撑着——培训四门课的下期日期（每月 1 日/本月 20
 * 日/下月 8 日/本周五）、制度文件的版本与更新月
 * （V3.2/V2.0/V1.8、2026-10/09/08）、成立年份按
 * 部门 id 哈希编的 2021–2023 年。哪个部门看都一
 * 样。改法同前几版：课名、文件名照摆，没账的那
 * 一格明说暂缺；成立年份只改显示，deptX 里的
 * founded 字段原样留着，不动数据。 */
import { test, expect } from 'vitest';
import { createGame, ev } from './harness.js';

function render(g, call) {
  ev(g, `var el = { innerHTML: '', querySelectorAll: () => [], querySelector: () => null };
    ${call}; globalThis.__html = el.innerHTML;`);
  return ev(g, '__html');
}

test('培训下期没排课账：四门课照摆，写死日期一律暂缺', () => {
  const g = createGame();
  ev(g, 'EMP = [];');
  for (const id of ['ops', 'fin']) {
    const html = render(g, `wbTrain(el, deptById('${id}'))`);
    for (const course of ['新员工入职培训', '岗位技能认证', '管理能力提升', '专业技能课']) {
      expect(html).toContain(course);
    }
    for (const fake of ['每月 1 日', '本月 20 日', '下月 8 日', '本周五']) {
      expect(html).not.toContain(fake);
    }
    /* 四门课完成率 + 下期各一格暂缺，至少八格 */
    expect(html.split('暂缺').length - 1).toBeGreaterThanOrEqual(8);
  }
});

test('制度文件没版本账：文件名照摆，版本与更新月暂缺', () => {
  const g = createGame();
  ev(g, 'EMP = [];');
  for (const id of ['ops', 'hr']) {
    const html = render(g,
      `wbProfile(el, deptById('${id}'), deptX(deptById('${id}')))`);
    for (const doc of ['工作手册', '审批权限表', '绩效考核办法']) {
      expect(html).toContain(doc);
    }
    for (const fake of ['V3.2', 'V2.0', 'V1.8', '2026-10', '2026-09', '2026-08']) {
      expect(html).not.toContain(fake);
    }
  }
});

test('成立年份是哈希编的：档案里明说暂缺，数据字段不动', () => {
  const g = createGame();
  ev(g, 'EMP = [];');
  /* ops/scm/hr 的 id 首字母哈希正好覆盖 2021/2022/2023 三年 */
  for (const id of ['ops', 'scm', 'hr']) {
    const html = render(g,
      `wbProfile(el, deptById('${id}'), deptX(deptById('${id}')))`);
    expect(html).toMatch(/成立时间<\/span><b[^>]*>暂缺<\/b>/);
    for (const yr of ['2021 年', '2022 年', '2023 年']) {
      expect(html).not.toContain(yr);
    }
    expect(ev(g, `typeof deptX(deptById('${id}')).founded`)).toBe('number');
  }
});
