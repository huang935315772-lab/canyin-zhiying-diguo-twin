/* v4.15 A组 现金量级：68店/累计营收约1.76亿/日营收约60万，
 * 可用现金26.6万不合理（不到半天营收）。新开局现金1266.57万
 * ≈21天营收。来源自洽（资产负债倒算）：
 * 股东投入1000万(capital regCapitalC既有) + 历史留存875.37万
 * (≈累计营收1.76亿的5.0%净留存) + 旧贷180万(既有)
 * − 68店装修设备原值788.8万(68×11.6万 PER_STORE既有)
 * = 现金1266.57万。押金/存货/应收与应付等营运占用互抵后
 * 余差藏在留存倒算里（fin3资产负债表同口径）。
 * 旧档：期初现金少记1240万，读档一次补足(cash+openingC同步)，
 * 标记防重复刷；format仍1。 */
import { test, expect } from 'vitest';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createGame, ev, put } from './harness.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const load = (g, f) => runInContext(fs.readFileSync(path.join(SB, f), 'utf8'), g, { filename: f });
const J = (g, code) => JSON.parse(ev(g, `JSON.stringify(${code})`));
const SAVE_LIB_SRC = fs.readFileSync(path.join(SB, 'save.js'), 'utf8')
  .split('/* v2.5：以下启动尾行')[0];
function saveGame() {
  const g = createGame();
  load(g, 'sim.js');
  load(g, 'twinsave.js');
  runInContext(SAVE_LIB_SRC, g, { filename: 'save.js' });
  return g;
}
function memStorage() {
  const m = {};
  return { _map: m, getItem(k) { return k in m ? m[k] : null; },
    setItem(k, v) { m[k] = String(v); }, removeItem(k) { delete m[k]; } };
}
function bootPayload(g) {
  const st = memStorage();
  put(g, '__st', st);
  ev(g, 'twinSaveBoot(__st)');
  return JSON.parse(st._map['twin_save_v1']);
}
function restore(g, payload) {
  put(g, '__raw', JSON.stringify(payload));
  return J(g, 'twinSaveRestorePayload(JSON.parse(__raw))');
}
const NEW_CASH = 12665700;
const DELTA = 12400000;

test('开局种子：现金千万级、openingC同步、旧贷不变、来源倒算平', () => {
  const g = createGame();
  expect(ev(g, 'GAME.state.money.cash')).toBe(NEW_CASH);
  expect(ev(g, 'GAME_CASH')).toBe(NEW_CASH);
  expect(ev(g, 'GAME.state.money.openingC')).toBe(NEW_CASH * 100);
  expect(ev(g, 'GAME.state.money.loan')).toBe(1800000);
  expect(ev(g, 'GAME.state.money.cash415')).toBe(1);
  // 约21天日营收（60万/天），落在10~40天合理带
  expect(NEW_CASH / 600000).toBeGreaterThan(10);
  expect(NEW_CASH / 600000).toBeLessThan(40);
  // 来源：股东投入+留存+旧贷−门店装修设备原值=现金
  expect(10000000 + 8753700 + 1800000 - 68 * 116000).toBe(NEW_CASH);
  // 留存占累计营收约5%
  expect(8753700 / 176000000).toBeGreaterThan(0.04);
  expect(8753700 / 176000000).toBeLessThan(0.06);
});

test('旧档迁移：无标记补足1240万一次，openingC同步，再存再读不重复', () => {
  const g = saveGame();
  const p = bootPayload(g);
  // 造旧档形状：旧种子现金、无标记
  p.game.money = { cash: 265700, loan: 1800000, loans: [], journal: [],
    journalDaily: {}, openingC: 26570000, journalDroppedC: 0 };
  const r = restore(g, p);
  expect(r.ok).toBe(true);
  expect(ev(g, 'GAME.state.money.cash')).toBe(265700 + DELTA);
  expect(ev(g, 'GAME.state.money.openingC')).toBe(26570000 + DELTA * 100);
  expect(ev(g, 'GAME.state.money.cash415')).toBe(1);
  // 存回再读：不重复补
  const p2 = J(g, 'twinSaveBuildPayload()');
  expect(p2.format).toBe(1);
  expect(p2.game.money.cash415).toBe(1);
  restore(g, p2);
  expect(ev(g, 'GAME.state.money.cash')).toBe(NEW_CASH);
  expect(ev(g, 'GAME.state.money.openingC')).toBe(NEW_CASH * 100);
});

test('旧档已玩：现金已变动也只补期初差额，总账恒等不破', () => {
  const g = saveGame();
  const p = bootPayload(g);
  p.game.money = { cash: 500000, loan: 1800000, loans: [],
    journal: [{ day: 214, acct: 'rev_store', amountC: 23430000,
      balanceAfterC: 50000000, memo: '门店营收' }],
    journalDaily: {}, openingC: 26570000, journalDroppedC: 0 };
  restore(g, p);
  expect(ev(g, 'GAME.state.money.cash')).toBe(500000 + DELTA);
  expect(ev(g, `GAME.state.money.openingC + GAME.state.money.journalDroppedC +
    GAME.state.money.journal.reduce((n, e) => n + e.amountC, 0)`))
    .toBe((500000 + DELTA) * 100);
});

test('新档已花钱：有标记不补，现金原样', () => {
  const g = saveGame();
  const p = bootPayload(g);
  p.game.money.cash = 300000;
  p.game.money.openingC = NEW_CASH * 100;
  p.game.money.journal = [{ day: 214, acct: 'misc',
    amountC: (300000 - NEW_CASH) * 100, balanceAfterC: 30000000, memo: '扩张' }];
  restore(g, p);
  expect(ev(g, 'GAME.state.money.cash')).toBe(300000);
});

test('旧档期初资产负债表冻结值同步补：现金/资产/净资产/留存同增', () => {
  const g = saveGame();
  const p = bootPayload(g);
  p.game.money = { cash: 265700, loan: 1800000, loans: [], journal: [],
    journalDaily: {}, openingC: 26570000, journalDroppedC: 0 };
  p.game.valuation = { finHistory: [], adjustments: [], paramSets: [],
    reports: [], compTx: [],
    openingBS: { day: 214, ym: '2026-12', frozen: true,
      investedC: 600000000, retainedC: 100000000,
      bs: { cashC: 26570000, assetsC: 800000000, netAssetsC: 700000000 } } };
  restore(g, p);
  const ob = J(g, 'GAME.state.valuation.openingBS');
  expect(ob.bs.cashC).toBe(26570000 + DELTA * 100);
  expect(ob.bs.assetsC).toBe(800000000 + DELTA * 100);
  expect(ob.bs.netAssetsC).toBe(700000000 + DELTA * 100);
  expect(ob.retainedC).toBe(100000000 + DELTA * 100);
  expect(ob.investedC).toBe(600000000); // 股东投入不动，补的是留存
});

test('现金写坏回种子：回新种子值且不叠加迁移补足', () => {
  const g = saveGame();
  const p = bootPayload(g);
  p.game.money = { cash: 'bad', loan: 1800000, loans: [], journal: [],
    journalDaily: {}, journalDroppedC: 0 };
  restore(g, p);
  expect(ev(g, 'GAME.state.money.cash')).toBe(NEW_CASH);
  expect(ev(g, 'GAME.state.money.openingC')).toBe(NEW_CASH * 100);
});
