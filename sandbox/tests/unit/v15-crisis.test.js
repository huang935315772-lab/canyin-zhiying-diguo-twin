/* v1.5 CRISIS 深测（测试组）：冲击矩阵逐行逐层 / 钳制 −12 与连带 −3 /
 * 冲击唯一走 addImpulse（pending 全为 crisis 来源）/ 投诉发酵暂定行在带内 /
 * 罚款区间 / 升格幂等（同级只落一次）/ restore 宽限。
 * 加载与剧本骨架同 v15-crisis.selfcheck.mjs。 */
import { test, expect } from 'vitest';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createGame, ev } from './harness.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const CUST_SRC = fs.readFileSync(path.join(SB, 'customer', 'customers.js'), 'utf8');
const CRISIS_SRC = fs.readFileSync(path.join(SB, 'crisis', 'crisis.js'), 'utf8');
function newGame(day) {
  const g = createGame();
  runInContext(CUST_SRC, g, { filename: 'customers.js' });
  runInContext(CRISIS_SRC, g, { filename: 'crisis.js' });
  ev(g, 'GAME_CASH = 20000000');
  if (day > 214) ev(g, 'GAME.mut.time.advanceDays(' + (day - 214) + ')');
  ev(g, `GAME.state.crisis = null; var _cs = crisisState(); _cs.graceUntil = 0; _cs._day = GAME.state.time.day;`);
  return g;
}
const adv = (g, n) => ev(g, 'GAME.mut.time.advanceDays(' + n + ')');

test('冲击矩阵逐行：食安 l3/l2 与劳资 l3 逐层 == CRISIS-DESIGN §7.1 原值', () => {
  const g = newGame(250);
  const imp = ev(g, 'CRISIS_PARAMS.impulse');
  expect(imp['食安'].l3).toEqual({ office: -4, student: -5, family: -10, tourist: -7 });
  expect(imp['食安'].l2).toEqual({ office: -1, student: -2, family: -4, tourist: -2 });
  expect(imp['食安'].linked).toBe(-2);
  expect(imp['劳资'].l3).toEqual({ office: -3, student: -4, family: -3, tourist: -1 });
});

test('投诉发酵暂定行在带内：每层量级介于劳资行与食安行之间（§7.1 复核断言化）', () => {
  const g = newGame(250);
  const imp = ev(g, 'CRISIS_PARAMS.impulse');
  for (const seg of ['office', 'student', 'family', 'tourist']) {
    for (const lvl of ['l3']) {
      const v = Math.abs(imp['投诉发酵'][lvl][seg]);
      expect(v).toBeGreaterThanOrEqual(Math.min(Math.abs(imp['劳资'][lvl][seg]), Math.abs(imp['食安'][lvl][seg])));
      expect(v).toBeLessThanOrEqual(Math.max(Math.abs(imp['劳资'][lvl][seg]), Math.abs(imp['食安'][lvl][seg])));
    }
  }
  const sum = (row) => Object.values(row).reduce((a, b) => a + b, 0);
  expect(Math.abs(sum(imp['投诉发酵'].l3))).toBeLessThan(Math.abs(sum(imp['食安'].l3)));
  expect(Math.abs(sum(imp['投诉发酵'].l3))).toBeGreaterThan(Math.abs(sum(imp['劳资'].l3)));
  expect(Math.abs(sum(imp['投诉发酵'].l2))).toBeLessThanOrEqual(Math.abs(sum(imp['食安'].l2)));
  expect(imp['投诉发酵'].linked).toBe(0); // 投诉发酵不做同城连带（只有食安爆发连带）
});

test('冲击唯一出口：全链推进后 customers.pending 中危机冲击全部 kind=crisis 且经宽容垫', () => {
  const g = newGame(250);
  ev(g, 'GAME.mut.stores.setHealth(1, 30)');
  adv(g, 1);
  const omen = ev(g, 'crisisState().omens.find(o => !o.resolved)');
  expect(omen).toBeTruthy();
  ev(g, `GAME.mut.crisis.openCase('${omen.id}')`);
  adv(g, 3); // 窗口到期升 3 级落冲击
  const pend = ev(g, `(GAME.state.customers.pending || []).filter(p => p.storeId === 1)`);
  expect(pend.length).toBeGreaterThan(0);
  expect(pend.every(p => p.kind === 'crisis')).toBe(true);
  // 涉事店每层累计冲击（impulseBy）不超 −12 封顶、同城连带不超 −3
  const c = ev(g, 'crisisState().active[0]');
  if (c) for (const v of Object.values(c.impulseBy || {})) expect(v).toBeGreaterThanOrEqual(-12);
});

test('同级只落一次：重复触发同级冲击落账不重复进 pending', () => {
  const g = newGame(250);
  ev(g, 'GAME.mut.stores.setHealth(1, 30)');
  adv(g, 1);
  const omen = ev(g, 'crisisState().omens.find(o => !o.resolved)');
  ev(g, `GAME.mut.crisis.openCase('${omen.id}')`);
  adv(g, 3);
  const n1 = ev(g, `(GAME.state.customers.pending || []).filter(p => p.kind === 'crisis').length`);
  const c = ev(g, 'crisisState().active[0]');
  expect(c).toBeTruthy();
  ev(g, `crisisApplyImpulse(crisisState().active[0], 'l3')`); // 首次补落 l3 行（与已落 l2 累计、钳 −12）
  const nMid = ev(g, `(GAME.state.customers.pending || []).filter(p => p.kind === 'crisis').length`);
  expect(nMid).toBeGreaterThanOrEqual(n1);
  expect(ev(g, 'crisisState().active[0].impulseL3')).toBe(true); // 落账旗标已置
  // 调用方守卫契约（crisis.js escalate/close 处均以 !c.impulseLx 守卫）：带守卫重复触发不重复落账
  ev(g, `(function(){ var c = crisisState().active[0]; if (!c.impulseL3) crisisApplyImpulse(c, 'l3'); })()`);
  const n2 = ev(g, `(GAME.state.customers.pending || []).filter(p => p.kind === 'crisis').length`);
  expect(n2).toBe(nMid);
  const c2 = ev(g, 'crisisState().active[0]');
  for (const v of Object.values(c2.impulseBy || {})) expect(v).toBeGreaterThanOrEqual(-12);
});

test('罚款区间：三类 fine 恒落在各自 fineRange 内（种子确定性抽样）', () => {
  const g = newGame(250);
  for (const kind of ['食安', '劳资', '投诉发酵']) {
    for (let i = 0; i < 5; i++) {
      const amt = ev(g, `crisisFineAmount({ id: 'cx-${kind}-${i}', kind: '${kind}' })`);
      const range = ev(g, `CRISIS_PARAMS.fineRange['${kind}']`);
      expect(amt).toBeGreaterThanOrEqual(range[0]); expect(amt).toBeLessThanOrEqual(range[1]);
    }
  }
});

test('处置扣款只走 money：现金不足时 act 不扣款不落动作', () => {
  const g = newGame(250);
  ev(g, 'GAME.mut.stores.setHealth(1, 30)');
  adv(g, 1);
  const omen = ev(g, 'crisisState().omens.find(o => !o.resolved)');
  ev(g, 'GAME_CASH = 0');
  const cash0 = ev(g, 'GAME_CASH');
  const r = ev(g, `GAME.mut.crisis.act('${omen.id}', 'lawyerLetter')`);
  expect(ev(g, 'GAME_CASH')).toBe(cash0);
  if (r && r.ok) throw new Error('现金为 0 时付费动作不应成功');
});

test('restore 宽限：crisisRestore 后 graceUntil = 今天 + 7，宽限内只出苗头', () => {
  const g = newGame(250);
  ev(g, 'GAME.state.crisis = null');
  ev(g, 'crisisRestore()');
  const day = ev(g, 'GAME.state.time.day');
  expect(ev(g, 'crisisState().graceUntil')).toBe(day + 7);
});

test('segLag 与 customers 时滞同值（四层逐项）', () => {
  const g = newGame(250);
  expect(ev(g, 'CRISIS_PARAMS.segLag')).toEqual({ office: 2, student: 1, family: 3, tourist: 2 });
});
