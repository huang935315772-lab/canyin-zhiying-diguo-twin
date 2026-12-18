/* v4.20 工人3 合理性：历史日均与引擎日营收差 38% 定口径。
 * 根因：接管前历史段 = 8 家有档案店开局账面 revenue 均值
 * (97186/8=12148.25 元/店/日) × 68 店 × 213 天 = 1.76 亿，
 * 折日均 826,081 元；接管后引擎逐日实收按座位客流模型
 * (seats×4.5×trafficFactor×客单 33 元，68 店含 60 家聚合店)
 * 约 60 万/日。两数本是两套口径：前者是接管时账面日均推算，
 * 后者是接管后逐日实收，差约 38% 不能直接比。此前界面只写
 * 「含接管前历史与今日」，没说清推算口径，易误读成同一口径
 * 下营收掉了三成。
 * 口径决定：不改数值（1.76 亿已冻结进存档 openHist419，
 * 现金 1266.57 万的留存倒算也绑它；改引擎日营收是全盘
 * 平衡），把两段口径在标签与悬停说明里写明、摆出两段
 * 日均数，不误导。 */
import { test, expect } from 'vitest';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createGame, ev } from './harness.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const load = (g, f) => runInContext(fs.readFileSync(path.join(SB, f), 'utf8'), g, { filename: f });
const read = f => fs.readFileSync(path.join(SB, f), 'utf8');

/* 开局 8 家有档案店账面 revenue（种子值，结算后会被引擎覆写） */
const SEED_REV = [11614, 22922, 7182, 6208, 16626, 21593, 3790, 7251];

function seeded() {
  const g = createGame();
  load(g, 'ui-deep-v377.js');
  ev(g, `BIZ.storesX = ${JSON.stringify(SEED_REV.map(r => ({ revenue: r })))};`);
  return g;
}

test('量级不变：68店历史段1.76亿、折日均82.6万、现金1266.57万', () => {
  const g = seeded();
  const hist = ev(g, 'v377OpeningHistYuan()');
  expect(hist).toBe(175955253); // 12148.25×68×213
  expect(ev(g, 'v377MoneyWan(v377OpeningHistYuan())')).toBe('¥1.76 亿');
  expect(ev(g, 'v377HistDailyYuan()')).toBe(826081); // 历史段折日均
  expect(ev(g, 'GAME.state.money.cash')).toBe(12665700);
  expect(ev(g, 'GAME.state.stores.total')).toBe(68);
  // 与引擎日营收约60万的差幅如实约38%，不藏
  const ratio = 826081 / 600000;
  expect(ratio).toBeGreaterThan(1.35);
  expect(ratio).toBeLessThan(1.40);
});

test('口径标注：标签写明推算与实收两段，不再冒充同口径', () => {
  const g = seeded();
  ev(g, 'v377OpeningHistYuan()');
  const label = ev(g, 'v377CumLabel(68)');
  expect(label).toContain('68');
  expect(label).toContain('接管前');
  expect(label).toContain('推算');
  expect(label).toContain('接管后实收');
  // 悬停说明摆两段日均数并明说不能直接比
  const note = ev(g, 'v377CaliberNote(600000)');
  expect(note).toContain('213');
  expect(note).toContain('82.6');
  expect(note).toContain('60');
  expect(note).toContain('推算');
  expect(note).toContain('实收');
  expect(note).toContain('不能直接比');
  // 没引擎实收数时只说历史段，不编引擎数
  const note0 = ev(g, 'v377CaliberNote(0)');
  expect(note0).toContain('82.6');
  expect(note0).not.toContain('¥60');
});

test('总部累计标签同口径：DOM改写认旧标签、悬停挂说明', () => {
  const src = read('ui-deep-v377.js');
  expect(src).toContain('累计营收（全店开业至今）');
  expect(src).toContain('v377CaliberNote');
  expect(src).toContain("setAttribute('title'");
  // 界面话只说游戏世界的事，不带实现词
  const g = seeded();
  ev(g, 'v377OpeningHistYuan()');
  const all = ev(g, 'v377CumLabel(68)') + ev(g, 'v377CaliberNote(600000)');
  for (const w of ['引擎', '模型', '口径函数', 'openHist', 'seed']) {
    expect(all).not.toContain(w);
  }
});

test('冻结不变：扩店/店均变动不回溯改历史段与日均', () => {
  const g = seeded();
  const a = ev(g, 'v377OpeningHistYuan()');
  ev(g, `GAME.state.stores.total = 80; BIZ.storesX = [{revenue: 9000}];`);
  expect(ev(g, 'v377OpeningHistYuan()')).toBe(a);
  expect(ev(g, 'v377HistDailyYuan()')).toBe(826081);
});
