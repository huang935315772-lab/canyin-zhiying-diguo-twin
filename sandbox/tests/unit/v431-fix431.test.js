/* v4.31 合理性清假数：配送管理中心页眉四格原是
 * 静态「—」（今日配送/准时率/在途订单/外卖回头指数，
 * 跑多久都不动），改照配送账现算；今日还没单时
 * 准时率明说、不摆满分假数，复购率账上没记明说
 * 暂缺、不拿开局锚点冒充。fix431.js 独立一块，
 * 集成组在 fix430DeptLive 之后调用。 */
import { test, expect } from 'vitest';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createGame, ev } from './harness.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const SRC = fs.readFileSync(path.join(SB, 'fix431.js'), 'utf8');
function load(g) { runInContext(SRC, g, { filename: 'fix431.js' }); return g; }
const kpi = (g, id, label) =>
  ev(g, `deptById('${id}').kpis.find(k=>k[0]==='${label}')[1]`);
const allVals = (g, id) => ev(g,
  `(()=>{const d=deptById('${id}');const out=d.kpis.map(k=>k[1]);` +
  `for(const m of d.mods)for(const r of (m.rows||[]))out.push(r[1]);` +
  `return out.join('|');})()`);

test('配送账不在场：四格静态「—」全换暂缺，不留旧话', () => {
  const g = load(createGame());
  ev(g, `delivCenterAgg = () => null;
    fix431DeptLive(deptById('dlv'));`);
  for (const label of ['今日配送', '准时率', '在途订单', '外卖回头指数']) {
    expect(kpi(g, 'dlv', label), label).toBe('暂缺');
  }
  expect(allVals(g, 'dlv')).not.toContain('—');
  /* 别组不动 */
  const before = allVals(g, 'ops');
  ev(g, `fix431DeptLive(deptById('ops'));`);
  expect(allVals(g, 'ops')).toBe(before);
});

test('配送账现算：今日单数/在途/准时率/外卖回头指数照账摆', () => {
  const g = load(createGame());
  ev(g, `delivCenterAgg = () => ({ todayDeliv: 128, active: 9,
      onTimeRate: 93, repurchase: 41 });
    dlvCenterState = () => ({ stats: { repurchase: 43.5 } });
    fix431DeptLive(deptById('dlv'));`);
  expect(kpi(g, 'dlv', '今日配送')).toBe('128 单');
  expect(kpi(g, 'dlv', '在途订单')).toBe('9 单');
  expect(kpi(g, 'dlv', '准时率')).toBe('93%');
  /* v4.33 口径：这是外卖回头指数（开局 41、不是实测
   * 复购率），照账上记着的现数摆并标清，不照聚合兜底 */
  expect(kpi(g, 'dlv', '外卖回头指数'))
    .toBe('43.5（开局 41 · 不是实测）');
});

test('今日还没单：准时率明说，不摆满分假数', () => {
  const g = load(createGame());
  ev(g, `delivCenterAgg = () => ({ todayDeliv: 0, active: 0,
      onTimeRate: 100, repurchase: 41 });
    dlvCenterState = () => ({ stats: { repurchase: 41 } });
    fix431DeptLive(deptById('dlv'));`);
  expect(kpi(g, 'dlv', '今日配送')).toBe('0 单');
  expect(kpi(g, 'dlv', '在途订单')).toBe('0 单');
  expect(kpi(g, 'dlv', '准时率')).toBe('今日还没单');
  expect(kpi(g, 'dlv', '外卖回头指数')).toBe('41（开局 41 · 不是实测）');
});

test('外卖回头指数账上没记：明说暂缺，不拿锚点冒充；读数坏了也暂缺', () => {
  const g = load(createGame());
  ev(g, `delivCenterAgg = () => ({ todayDeliv: 10, active: 2,
      onTimeRate: 90, repurchase: 41 });
    dlvCenterState = () => ({ stats: {} });
    fix431DeptLive(deptById('dlv'));`);
  expect(kpi(g, 'dlv', '外卖回头指数')).toBe('暂缺');
  expect(kpi(g, 'dlv', '准时率')).toBe('90%');

  const g2 = load(createGame());
  ev(g2, `delivCenterAgg = () => ({ todayDeliv: '多', active: -1,
      onTimeRate: 130, repurchase: 41 });
    dlvCenterState = () => null;
    fix431DeptLive(deptById('dlv'));`);
  expect(kpi(g2, 'dlv', '今日配送')).toBe('暂缺');
  expect(kpi(g2, 'dlv', '在途订单')).toBe('暂缺');
  expect(kpi(g2, 'dlv', '准时率')).toBe('暂缺');
  expect(kpi(g2, 'dlv', '外卖回头指数')).toBe('暂缺');
});
