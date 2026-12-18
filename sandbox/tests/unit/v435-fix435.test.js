/* v4.35 合理性清假数：部门档案「办公设备与资产」里
 * 三行写死开局 68 店（运营手册 68 册、冷链温度监控
 * 68 店在线、配送范围图 68 店），店开了关了都不动。
 * 改走 fix435AssetsLive：照门店总数账现算，读不到
 * 明说暂缺，不留 68。fix435.js 独立一块，集成组在
 * wb.js wbProfile 摆资产表时调用。 */
import { test, expect } from 'vitest';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createGame, ev } from './harness.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const SRC = fs.readFileSync(path.join(SB, 'fix435.js'), 'utf8');
function load(g) { runInContext(SRC, g, { filename: 'fix435.js' }); return g; }
const assetsOf = (g, id) => ev(g,
  `JSON.stringify(fix435AssetsLive({ id: '${id}' }, ` +
  `(typeof DEPT_ASSETS !== 'undefined' ? DEPT_ASSETS['${id}'] : ` +
  `{ ops: [['门店运营手册 V3', '68 册', '在用']], ` +
  `qa: [['冷链温度监控', '68 店在线', '运行中']], ` +
  `dlv: [['配送范围图', '68 店', '在用']] }['${id}'])))`);

test('照门店总数账现算：三行 68 换成眼下店数，原表不动', () => {
  const g = load(createGame());
  ev(g, 'GAME.sel.storeCount = () => 73;');
  expect(JSON.parse(assetsOf(g, 'ops')).find(r => r[0] === '门店运营手册 V3')[1]).toBe('73 册');
  expect(JSON.parse(assetsOf(g, 'qa')).find(r => r[0] === '冷链温度监控')[1]).toBe('73 店');
  expect(JSON.parse(assetsOf(g, 'dlv')).find(r => r[0] === '配送范围图')[1]).toBe('73 店');
  /* 别行原样 */
  const ops = JSON.parse(assetsOf(g, 'ops'));
  expect(ops.find(r => r[0] === '督导巡店终端')[1]).toBe('8 台');
  /* 原资产表不被改写，免得下回读到改过的数 */
  expect(ev(g, "DEPT_ASSETS.ops.find(r => r[0] === '门店运营手册 V3')[1]"))
    .toBe('68 册');
});

test('门店总数账不在场/读数坏了：明说暂缺，不留写死的 68', () => {
  const g = load(createGame());
  ev(g, 'GAME.sel.storeCount = undefined;');
  expect(JSON.parse(assetsOf(g, 'ops')).find(r => r[0] === '门店运营手册 V3')[1]).toBe('暂缺');
  expect(JSON.parse(assetsOf(g, 'qa')).find(r => r[0] === '冷链温度监控')[1]).toBe('暂缺');
  expect(JSON.parse(assetsOf(g, 'dlv')).find(r => r[0] === '配送范围图')[1]).toBe('暂缺');

  const g2 = load(createGame());
  ev(g2, "GAME.sel.storeCount = () => { throw new Error('账没开'); };");
  expect(JSON.parse(assetsOf(g2, 'qa')).find(r => r[0] === '冷链温度监控')[1]).toBe('暂缺');

  const g3 = load(createGame());
  ev(g3, 'GAME.sel.storeCount = () => null;');
  expect(JSON.parse(assetsOf(g3, 'dlv')).find(r => r[0] === '配送范围图')[1]).toBe('暂缺');

  const g4 = load(createGame());
  ev(g4, 'GAME.sel.storeCount = () => -3;');
  expect(JSON.parse(assetsOf(g4, 'ops')).find(r => r[0] === '门店运营手册 V3')[1]).toBe('暂缺');
});

test('别组与坏输入原样返回', () => {
  const g = load(createGame());
  ev(g, 'GAME.sel.storeCount = () => 73;');
  const fin = JSON.parse(assetsOf(g, 'fin'));
  expect(fin).toEqual([['财务系统', '金蝶云 · 已上线', '运行中'],
    ['保险柜/票据柜', '2 台', '良好']]);
  expect(ev(g, 'fix435AssetsLive(null, null)')).toBeNull();
  expect(ev(g, "JSON.stringify(fix435AssetsLive({ id: 'ops' }, '坏表'))"))
    .toBe('"坏表"');
});
