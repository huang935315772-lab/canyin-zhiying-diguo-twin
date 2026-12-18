/* v4.52 合理性清假数：配送中心首页「本部门项目」卡
 * 两行进度原先照 hq.js DEPTS 配送管理中心 proj 写死
 * （骑手排班优化 42% / 配送范围全市覆盖 63%），没有
 * 哪本项目账撑着，其余部门项目页早已明说进度暂缺。
 * 改走 fix452：认得出是写死进度的进度格明说暂缺，
 * 进度变了（真项目账接上）原样放过。fix452.js 独立
 * 一块，集成组在 delivery-center.js dlvCenterHome
 * 调用。 */
import { test, expect } from 'vitest';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createGame, ev } from './harness.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const SRC = fs.readFileSync(path.join(SB, 'fix452.js'), 'utf8');
function load(g) { runInContext(SRC, g, { filename: 'fix452.js' }); return g; }
function J(g, code) { return JSON.parse(ev(g, `JSON.stringify(${code})`)); }

test('配送中心两行写死进度明说暂缺，项目名照摆', () => {
  const g = load(createGame());
  const out = J(g, `fix452ProjLive({ id: 'dlv' }, [
    ['骑手排班优化', 42],
    ['配送范围全市覆盖', 63] ])`);
  expect(out).toEqual([
    ['骑手排班优化', '暂缺'],
    ['配送范围全市覆盖', '暂缺']]);
});

test('进度不再是写死数原样放过；别的行不动；原行不改', () => {
  const g = load(createGame());
  const out = J(g, `fix452ProjLive({ id: 'dlv' }, [
    ['骑手排班优化', 55],
    ['配送范围全市覆盖', 100],
    ['别的项目', 42] ])`);
  expect(out.map(r => r[1])).toEqual([55, 100, 42]);
  ev(g, `var _proj452 = [['骑手排班优化', 42]];
    fix452ProjLive({ id: 'dlv' }, _proj452);`);
  expect(ev(g, '_proj452[0][1]')).toBe(42);
});

test('形状不对或不是配送中心原样返回', () => {
  const g = load(createGame());
  expect(ev(g, 'fix452ProjLive(null, null)')).toBeNull();
  expect(J(g, `fix452ProjLive({ id: 'dlv' }, 'x')`)).toBe('x');
  expect(J(g, `fix452ProjLive({ id: 'ops' }, [['骑手排班优化', 42]])`))
    .toEqual([['骑手排班优化', 42]]);
  const out = J(g, `fix452ProjLive({ id: 'dlv' },
    ['不是行', ['骑手排班优化', 42, '备注']])`);
  expect(out[0]).toBe('不是行');
  expect(out[1]).toEqual(['骑手排班优化', '暂缺', '备注']);
});
