/* v4.19 集成合理性修：P0-1 历史段冻结落存档标记、
 * P0-3 今日/昨日口径标注、P0-4 净变化改名、旧链强词表
 * 补监控摄像头/摄像头/冰柜、ui 认 ui419Hidden、save 登记。 */
import { test, expect } from 'vitest';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createGame, ev } from './harness.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const load = (g, f) => runInContext(fs.readFileSync(path.join(SB, f), 'utf8'), g, { filename: f });
const read = f => fs.readFileSync(path.join(SB, f), 'utf8');

test('P0-1 历史段冻结：落存档标记，扩店10家累计不跳，读档标记优先', () => {
  const g = createGame();
  load(g, 'ui-deep-v377.js');
  ev(g, `BIZ.storesX = [{revenue:12148},{revenue:12148}];
         GAME.state.stores.total = 68;`);
  const a = ev(g, 'v377OpeningHistYuan()');
  expect(a).toBe(12148 * 68 * 213);
  expect(ev(g, 'GAME.state.cross.openHist419')).toBe(a);
  ev(g, `GAME.state.stores.total = 78;
         BIZ.storesX = [{revenue:13148}];`);
  expect(ev(g, 'v377OpeningHistYuan()')).toBe(a);
  // 模拟重读存档：内存清零、标记在，店均再涨也不动
  ev(g, `_v377OpeningHist = 0; BIZ.storesX = [{revenue:20000}];`);
  expect(ev(g, 'v377OpeningHistYuan()')).toBe(a);
});

test('P0-3/P0-4 口径标注：今日有档案、昨日全国、接管以来净变化', () => {
  const hq = read('hq.js');
  expect(hq).toContain('有档案门店今日实时 / 昨日全国营收');
  expect(hq).toContain('有档案门店今日实时营收（');
  expect(hq).not.toContain('全国今日实时');
  const cp = read('citypanel-render.js');
  expect(cp).toContain('接管以来净变化');
  expect(cp).not.toContain('今日净变化');
  const ud = read('ui-deep-v377.js');
  expect(ud).toContain('接管以来净变化 0 家（没增没减）');
});

test('旧链强词表补监控摄像头/摄像头/冰柜，ui 七档认 ui419Hidden', () => {
  const chains = fs.readdirSync(SB).filter(f =>
    /^chain\d+[ab]\.js$/.test(f) && !/^chain419/.test(f));
  const withTail = chains.filter(f =>
    read(f).includes('排烟风机|排风机'));
  expect(withTail.length).toBeGreaterThanOrEqual(39);
  for (const f of withTail) {
    expect(read(f), f).toContain('监控摄像头|摄像头'); expect(read(f), f).toContain('冰柜');
  }
  for (const f of ['ui410.js', 'ui411.js', 'ui412.js', 'ui414.js',
                   'ui415.js', 'ui416.js', 'ui418.js']) {
    expect(read(f), f).toContain('ui419Hidden');
  }
});

test('save 登记：版本 v4.19、双链豁免与恢复、历史标记豁免', () => {
  const sv = read('save.js');
  expect(sv).toMatch(/var TWIN_GAME_VERSION = 'v4\.(2\d|[3-9]\d)';/);
  for (const k of ['chain419a: 1', 'chain419b: 1', 'chain420a: 1', 'chain420b: 1', 'openHist419: 1']) expect(sv).toContain(k);
  expect(sv).toContain('chain419aRestore(');
  expect(sv).toContain('chain419bRestore(');
  const hq = read('hq.js');
  for (const id of ['chain419aBox', 'chain419bBox', 'asset419Box']) {
    expect(hq).toContain(id);
  }
});
