/* v4.34 合理性清假数：品牌营销中心「会员总数 / 储值
 * 余额」原靠 deptWorkbench 里一段旧拼接现算，读数坏了
 * 就露馅——储值读不到时卡上留着写死的「¥386 万」，
 * 读到空值还会摆成 ¥0，会员数也不带单位。改走
 * fix434DeptLive：照会员账现算，读不到明说暂缺。
 * fix434.js 独立一块，集成组在 fix432DeptLive 之后
 * 调用，并删掉 hq.js/wb.js 里那段旧拼接。 */
import { test, expect } from 'vitest';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createGame, ev } from './harness.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const SRC = fs.readFileSync(path.join(SB, 'fix434.js'), 'utf8');
function load(g) { runInContext(SRC, g, { filename: 'fix434.js' }); return g; }
const kpi = (g, id, label) => ev(g,
  `(()=>{const k=deptById('${id}').kpis.find(k=>k[0]==='${label}');` +
  `return k?k[1]:null;})()`);
const row = (g, id, label) => ev(g,
  `(()=>{const d=deptById('${id}');` +
  `for(const m of d.mods)for(const r of (m.rows||[]))` +
  `if(r[0]==='${label}')return r[1];return null;})()`);
const allVals = (g, id) => ev(g,
  `(()=>{const d=deptById('${id}');const out=d.kpis.map(k=>k[1]);` +
  `for(const m of d.mods)for(const r of (m.rows||[]))out.push(r[1]);` +
  `return out.join('|');})()`);

test('会员账不在场：两格明说暂缺，不留写死的 ¥386 万', () => {
  const g = load(createGame());
  ev(g, `GAME.sel.memberTotal = undefined;
    GAME.sel.storedLiability = undefined;
    fix434DeptLive(deptById('mkt'));`);
  expect(kpi(g, 'mkt', '会员总数')).toBe('暂缺');
  expect(row(g, 'mkt', '储值余额')).toBe('暂缺');
  expect(allVals(g, 'mkt')).not.toContain('386');
  /* 别组不动 */
  const before = allVals(g, 'ops');
  ev(g, `fix434DeptLive(deptById('ops'));`);
  expect(allVals(g, 'ops')).toBe(before);
  expect(ev(g, 'fix434DeptLive(null)')).toBeNull();
});

test('照会员账现算：人数带单位，储值照余额摆', () => {
  const g = load(createGame());
  ev(g, `GAME.sel.memberTotal = () => 123456;
    GAME.sel.storedLiability = () => 3860123.6;
    fix434DeptLive(deptById('mkt'));`);
  expect(kpi(g, 'mkt', '会员总数')).toBe('123,456 人');
  expect(row(g, 'mkt', '储值余额')).toBe('¥3,860,124');
});

test('读数坏了明说暂缺：空值不摆 ¥0，负数和抛错也不编', () => {
  const g = load(createGame());
  ev(g, `GAME.sel.memberTotal = () => null;
    GAME.sel.storedLiability = () => null;
    fix434DeptLive(deptById('mkt'));`);
  expect(kpi(g, 'mkt', '会员总数')).toBe('暂缺');
  expect(row(g, 'mkt', '储值余额')).toBe('暂缺');

  const g2 = load(createGame());
  ev(g2, `GAME.sel.memberTotal = () => { throw new Error('账没开'); };
    GAME.sel.storedLiability = () => -500;
    fix434DeptLive(deptById('mkt'));`);
  expect(kpi(g2, 'mkt', '会员总数')).toBe('暂缺');
  expect(row(g2, 'mkt', '储值余额')).toBe('暂缺');

  const g3 = load(createGame());
  ev(g3, `GAME.sel.memberTotal = () => '不少';
    GAME.sel.storedLiability = () => NaN;
    fix434DeptLive(deptById('mkt'));`);
  expect(kpi(g3, 'mkt', '会员总数')).toBe('暂缺');
  expect(row(g3, 'mkt', '储值余额')).toBe('暂缺');
});
