/* twin v2.53 · 难度系数消费接线（A 组）：pace.js 的两个出口真乘进消费侧。
 * 对手：competition/rivals.js 自主发起概率（挖角/抢点/开店/促销/上新/研发/
 * 扩张/收购/融资/品牌动作/接空铺）乘 paceRivalFactor（轻松 0.8/标准 1/挑战
 * 1.25），封顶 0.95 且原概率超封顶时挑战不反降。
 * 事件：world/events.js 每日抽查概率与连锁成事机会乘 paceEventFactor
 * （0.7/1/1.4），原有封顶照旧；年度大事确定性排期一天不挪。
 * 标准档与 pace.js 缺席时恒 1、零变化；时钟速度不在本文件范围（壳层接线）。 */
import { test, expect } from 'vitest';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ev } from './harness.js';
import { createGameWithNewMods } from './newmods-harness.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const load = (g, f) => runInContext(fs.readFileSync(path.join(SB, f), 'utf8'), g, { filename: f });
const J = (g, code) => JSON.parse(ev(g, `JSON.stringify(${code})`));

function fresh(withPace = true) {
  const g = createGameWithNewMods(); // 含 competition/rivals.js（pace 之前加载，验调用时守卫）
  if (withPace) load(g, 'pace.js');
  load(g, 'world/events.js');
  ev(g, 'GAME.state.money.cash = 1000000; rivalState();');
  return g;
}
function setDiff(g, id) {
  ev(g, `paceSelectDifficulty('${id}'); paceConfirmRestart();`);
  expect(ev(g, 'paceDifficulty()')).toBe(id);
}
/* 对手上新菜真实闸门：概率 0.10，roll 定死后看 dishActive 真上没上 */
function dishStepCount(g, roll) {
  ev(g, `rivalRand = function (day, brandId, salt) { return salt === 'dish' ? ${roll} : 0.5; };
    _rivalDishStep(rivalState(), 300);`);
  return ev(g, 'rivalState().dishActive.length');
}

test('标准档零变化：对手概率逐字不变、事件概率与无 pace 时一致', () => {
  const gStd = fresh(); setDiff(gStd, 'standard');
  const gNone = fresh(false);
  for (const base of [0.08, 0.1, 0.25, 0.5, 0.9, 1.04, 1.08]) {
    expect(ev(gStd, `_rivalPaceChance(${base})`)).toBe(base);
    expect(ev(gNone, `_rivalPaceChance(${base})`)).toBe(base);
  }
  expect(ev(gStd, '_rivalPaceFactor()')).toBe(1);
  expect(ev(gStd, '_wevPaceFactor()')).toBe(1);
  for (const kind of ['ingredient', 'rival', 'manager', 'mall', 'bank', 'preference', 'district']) {
    const a = J(gStd, `wevTriggerChance('${kind}', 400)`);
    const b = J(gNone, `wevTriggerChance('${kind}', 400)`);
    expect(a.p).toBe(b.p);
    expect(a.roll).toBe(b.roll);
    expect(a.wouldTrigger).toBe(b.wouldTrigger);
  }
});

test('守卫缺失不崩：没加载 pace.js 时对手与事件照常跑', () => {
  const g = fresh(false);
  expect(ev(g, 'typeof paceRivalFactor')).toBe('undefined');
  expect(ev(g, '_rivalPaceFactor()')).toBe(1);
  expect(ev(g, '_wevPaceFactor()')).toBe(1);
  expect(dishStepCount(g, 0.09)).toBeGreaterThan(0); // 标准口径 0.09 < 0.10 上新
  expect(J(g, "wevTriggerChance('bank', 400)").ok).toBe(true);
  expect(J(g, 'wevAnnualPlan(2027, 600)').kind).toBeTruthy();
});

test('对手系数真生效：轻松打八折、挑战加四分之一、封顶不反降', () => {
  const gEasy = fresh(); setDiff(gEasy, 'easy');
  const gHard = fresh(); setDiff(gHard, 'hard');
  expect(ev(gEasy, '_rivalPaceFactor()')).toBe(0.8);
  expect(ev(gHard, '_rivalPaceFactor()')).toBe(1.25);
  expect(ev(gEasy, '_rivalPaceChance(0.1)')).toBeCloseTo(0.08, 10);
  expect(ev(gHard, '_rivalPaceChance(0.1)')).toBeCloseTo(0.125, 10);
  expect(ev(gEasy, '_rivalPaceChance(0.25)')).toBeCloseTo(0.2, 10);
  expect(ev(gHard, '_rivalPaceChance(0.25)')).toBeCloseTo(0.3125, 10);
  // 封顶：0.9 × 1.25 封到 0.95；原概率本就超 1 的挑战保持原值、轻松照常打折
  expect(ev(gHard, '_rivalPaceChance(0.9)')).toBe(0.95);
  expect(ev(gHard, '_rivalPaceChance(1.04)')).toBe(1.04);
  expect(ev(gEasy, '_rivalPaceChance(1.04)')).toBeCloseTo(0.832, 10);
});

test('对手真实闸门翻转：同一 roll 轻松不上新、标准上新、挑战更敢上', () => {
  const gEasy = fresh(); setDiff(gEasy, 'easy');
  expect(dishStepCount(gEasy, 0.09)).toBe(0); // 0.09 ≥ 0.10×0.8
  const gStd = fresh(); setDiff(gStd, 'standard');
  expect(dishStepCount(gStd, 0.09)).toBeGreaterThan(0); // 0.09 < 0.10
  const gStd2 = fresh(); setDiff(gStd2, 'standard');
  expect(dishStepCount(gStd2, 0.11)).toBe(0); // 0.11 ≥ 0.10
  const gHard = fresh(); setDiff(gHard, 'hard');
  expect(dishStepCount(gHard, 0.11)).toBeGreaterThan(0); // 0.11 < 0.10×1.25
});

test('事件系数真生效：抽查概率轻松 ×0.7、挑战 ×1.4，触发判定真翻转', () => {
  const g = fresh(); setDiff(g, 'standard');
  const std = J(g, "wevTriggerChance('ingredient', 400)");
  setDiff(g, 'easy');
  expect(ev(g, '_wevPaceFactor()')).toBe(0.7);
  expect(J(g, "wevTriggerChance('ingredient', 400)").p).toBeCloseTo(std.p * 0.7, 12);
  setDiff(g, 'hard');
  expect(ev(g, '_wevPaceFactor()')).toBe(1.4);
  expect(J(g, "wevTriggerChance('ingredient', 400)").p).toBeCloseTo(std.p * 1.4, 12);

  // 找一个标准档差一点、挑战档正好触发的日子，同一 roll 真翻转
  const g2 = fresh(); setDiff(g2, 'standard');
  let hit = null;
  for (let d = 300; d < 4000 && !hit; d++) {
    const c = J(g2, `wevTriggerChance('ingredient', ${d})`);
    if (!c.reason && c.roll >= c.p && c.roll < c.p * 1.4) hit = { day: d, c };
  }
  expect(hit).toBeTruthy();
  expect(hit.c.wouldTrigger).toBe(false);
  setDiff(g2, 'hard');
  const hard = J(g2, `wevTriggerChance('ingredient', ${hit.day})`);
  expect(hard.roll).toBe(hit.c.roll);
  expect(hard.wouldTrigger).toBe(true);
  // 反过来：标准档会触发的日子，轻松档可能压下去
  const g3 = fresh(); setDiff(g3, 'standard');
  let hit3 = null;
  for (let d = 300; d < 4000 && !hit3; d++) {
    const c = J(g3, `wevTriggerChance('ingredient', ${d})`);
    if (!c.reason && c.roll < c.p && c.roll >= c.p * 0.7) hit3 = { day: d, c };
  }
  expect(hit3).toBeTruthy();
  expect(hit3.c.wouldTrigger).toBe(true);
  setDiff(g3, 'easy');
  expect(J(g3, `wevTriggerChance('ingredient', ${hit3.day})`).wouldTrigger).toBe(false);
});

test('连锁机会随难度走，必然连锁不打折；年度大事排期一天不挪', () => {
  function chainP(diff, sev) {
    const g = fresh(); setDiff(g, diff);
    ev(g, 'gDay = 300;');
    const r = J(g, `wevSpawn('ingredient', { day: 300, severity: ${sev} })`);
    expect(r.ok).toBe(true);
    return J(g, `wevChainOutlook('${r.event.id}')`);
  }
  // 中档硬扛：0.5 + 0.2 = 0.7；轻松 ×0.7 = 0.49；挑战 ×1.4 = 0.98 钳到 0.9
  expect(chainP('standard', 2).p).toBeCloseTo(0.7, 10);
  expect(chainP('easy', 2).p).toBeCloseTo(0.49, 10);
  expect(chainP('hard', 2).p).toBeCloseTo(0.9, 10);
  // 重档硬扛必然连锁：三档都是 1
  for (const diff of ['easy', 'standard', 'hard']) {
    const plan = chainP(diff, 3);
    expect(plan.guaranteed).toBe(true);
    expect(plan.p).toBe(1);
    expect(plan.willChain).toBe(true);
  }
  // 年度大事确定性排期：三档同年同日同件
  const plans = ['easy', 'standard', 'hard'].map(diff => {
    const g = fresh(); setDiff(g, diff);
    return J(g, 'wevAnnualPlan(2027, 600)');
  });
  expect(plans[0]).toEqual(plans[1]);
  expect(plans[2]).toEqual(plans[1]);
});
