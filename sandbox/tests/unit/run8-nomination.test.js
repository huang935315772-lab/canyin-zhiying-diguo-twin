/* RUN-8 收尾：晋升提名要在真实种子花名册上真正跑起来。
 * 根因：门槛降到 perf ≥85 后，全册唯一潜力“高”是总监林静姝（总监不提名），
 * 非总监最高分只有 84，提名一次都触发不了。种子校准把离门槛最近的张慧
 * （人力资源中心副总监，能力 80、绩效 84）抬到 85，使提名大约每月触发一次。
 * 本文件用真实花名册断言该闭环，不构造花名册。 */
import { test, expect, beforeEach } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { runInContext } from 'node:vm';
import { createGame, ev } from './harness.js';

const SIM_SRC = fs.readFileSync(path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', 'sim.js'), 'utf8');

let g;
beforeEach(() => {
  g = createGame();
  runInContext(SIM_SRC, g, { filename: 'sim.js' });
  ev(g, 'seedTalent()');
  ev(g, 'enrichEMP()');
  ev(g, 'SIM.reset()');
  ev(g, 'SIM.bind()');
});

/** 合资格提名人选：潜力高 ∧ 绩效 ≥85 ∧ 非总监（与 sim.js:1646 三条件一致）。 */
function _eligible() {
  return ev(g, `EMP.filter(e => e.potential === '高' && e.perf >= 85 && e.level !== '总监').map(e => e.name)`);
}
function _nominations() {
  return ev(g, `LIFE.feed.filter(f => (f.text || '').indexOf('的晋升考察') >= 0).map(f => f.text)`);
}

test('RUN-8：真实花名册至少有一位合资格提名人选（张慧）', () => {
  expect(ev(g, 'EMP.length')).toBe(203);
  const el = _eligible();
  expect(el.length).toBeGreaterThanOrEqual(1);
  expect(el).toContain('张慧');
  expect(el).not.toContain('林静姝'); // 总监不提名：她潜力高、绩效 87，但 level 是总监
  const z = ev(g, `EMP.find(e => e.name === '张慧' && e.dept === 'hr')`);
  expect(z.level).toBe('副总监');
  expect(z.ability).toBe(80);
  expect(z.perf).toBe(85);
  expect(z.potential).toBe('高');
});

test('RUN-8：真实花名册跑提名规则，至少触发一次', () => {
  ev(g, 'SIM._hrRule()');
  const noms = _nominations();
  expect(noms.length).toBeGreaterThanOrEqual(1);
  expect(noms[0]).toContain('张慧');
  expect(noms[0]).toContain('晋升考察');
});

test('RUN-8：提名节流——同一天不重复，31 天后可再提名（偶尔触发，不过频）', () => {
  ev(g, 'SIM._hrRule()');
  ev(g, 'SIM._hrRule()');
  expect(_nominations().length).toBe(1);
  ev(g, 'SIM.day += 31');
  ev(g, 'SIM._hrRule()');
  expect(_nominations().length).toBe(2);
});
