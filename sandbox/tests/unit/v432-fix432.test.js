/* v4.32 合理性清假数：财务管理中心「三大报表与
 * 资金」里利润表（本月）/现金流量表原是同一句指针
 * 话「实时值见「月度 / 年度经营总表」」，跑多久都
 * 不动，改照本月损益账与逐日总账现算；没账明说暂
 * 缺，估算月份照旧标估算。fix432.js 独立一块，集
 * 成组在 fix431DeptLive 之后调用。 */
import { test, expect } from 'vitest';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createGame, ev } from './harness.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const SRC = fs.readFileSync(path.join(SB, 'fix432.js'), 'utf8');
function load(g) { runInContext(SRC, g, { filename: 'fix432.js' }); return g; }
const row = (g, id, label) => ev(g,
  `(()=>{const d=deptById('${id}');` +
  `for(const m of d.mods)for(const r of (m.rows||[]))` +
  `if(r[0]==='${label}')return r[1];return null;})()`);
const allVals = (g, id) => ev(g,
  `(()=>{const d=deptById('${id}');const out=d.kpis.map(k=>k[1]);` +
  `for(const m of d.mods)for(const r of (m.rows||[]))out.push(r[1]);` +
  `return out.join('|');})()`);

test('真账不在场：两行指针话全换暂缺，不留旧话', () => {
  const g = load(createGame());
  ev(g, `finMonthPL = () => null;
    finMoneyState = () => null;
    fix432DeptLive(deptById('fin'));`);
  expect(row(g, 'fin', '利润表（本月）')).toBe('暂缺');
  expect(row(g, 'fin', '现金流量表')).toBe('暂缺');
  expect(allVals(g, 'fin')).not.toContain('实时值见');
  /* 别组不动 */
  const before = allVals(g, 'ops');
  ev(g, `fix432DeptLive(deptById('ops'));`);
  expect(allVals(g, 'ops')).toBe(before);
});

test('照现账现算：本月营收净利与本月进出账', () => {
  const g = load(createGame());
  ev(g, `finYmOfDay = d => (d >= 200 && d < 230) ? '2026-12' : '2026-11';
    finMonthPL = () => ({ revC: 123456700, netC: -1234500,
      source: 'journal' });
    finMoneyState = () => ({ journalDaily: {
      210: { inC: 100000, outC: 40000 },
      211: { inC: 50000, outC: 60000 },
      100: { inC: 99999900, outC: 99999900 } } });
    fix432DeptLive(deptById('fin'));`);
  expect(row(g, 'fin', '利润表（本月）'))
    .toBe('营收 ¥1,234,567 · 净利 -¥12,345');
  expect(row(g, 'fin', '现金流量表'))
    .toBe('本月进账 ¥1,500 · 出账 ¥1,000（2 天账）');
});

test('估算月份标估算；读数坏了或本月没账明说暂缺', () => {
  const g = load(createGame());
  ev(g, `finYmOfDay = d => (d >= 200 && d < 230) ? '2026-12' : '2026-11';
    finMonthPL = () => ({ revC: 1000000, netC: 100000,
      source: 'estimate' });
    finMoneyState = () => ({ journalDaily: {
      210: { inC: '多', outC: 40000 } } });
    fix432DeptLive(deptById('fin'));`);
  expect(row(g, 'fin', '利润表（本月）'))
    .toBe('营收 ¥10,000 · 净利 ¥1,000（估算）');
  expect(row(g, 'fin', '现金流量表')).toBe('暂缺');

  const g2 = load(createGame());
  ev(g2, `finYmOfDay = d => (d >= 200 && d < 230) ? '2026-12' : '2026-11';
    finMonthPL = () => ({ revC: '多', netC: null });
    finMoneyState = () => ({ journalDaily: {
      100: { inC: 100000, outC: 40000 } } });
    fix432DeptLive(deptById('fin'));`);
  expect(row(g2, 'fin', '利润表（本月）')).toBe('暂缺');
  expect(row(g2, 'fin', '现金流量表')).toBe('暂缺');
});
