/* v2.6 · 批次苗头亮起限制修复 + 结案小结文案改写验收。
 * 依据：CRISIS-DESIGN.md §3.1（同一 LOT 只成案一次）与 §4.2（苗头 5 天窗口）、
 * KITCHEN-DESIGN.md §7.2（批次有独立台账与封存/召回处置）。
 * 修法（crisisRaiseOmen）：批次污染苗头按 sourceRef（批次 id）去重，与通用食安
 * 苗头按不同去重键并行亮起；进行中案的拦截也只看同 sourceRef，反向同理——批次案
 * 在办不挡通用食安苗头（v2.6 测试组复核补修，见本文件末尾回归用例）。去重本意保留：
 * 同一 LOT 不重复亮苗头、不重复成案；5 天苗头窗口与 L3 止升口径不动。
 * 加载与隔离同 v25-reg-batch.test.js（newmods-harness + geobase + kitchen + crisis；
 * 抹黑关掉，食安/监管基线权重清零，投诉发酵阈值抬到 99，苗头一律直调或台账预置）。
 * 文案断言：只断言游戏世界叙事，不含分数表与流程清单。 */
import { test, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { runInContext } from 'node:vm';
import { fileURLToPath } from 'node:url';
import { createGame, ev } from './harness.js';
import { createGameWithNewMods } from './newmods-harness.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const CRISIS_SRC = fs.readFileSync(path.join(SB, 'crisis', 'crisis.js'), 'utf8');
const KITCHEN_SRC = fs.readFileSync(path.join(SB, 'kitchen', 'kitchen.js'), 'utf8');
const GEO_SRC = fs.readFileSync(path.join(SB, 'geobase.js'), 'utf8');

const LOT_A = 'LOT-20261203-顺德01-001';
const LOT_B = 'LOT-20261204-顺德01-002';

function newGame(day) {
  const g = createGameWithNewMods();
  runInContext(GEO_SRC, g, { filename: 'geobase.js' });
  runInContext(KITCHEN_SRC, g, { filename: 'kitchen.js' });
  runInContext(CRISIS_SRC, g, { filename: 'crisis.js' });
  ev(g, 'GAME_CASH = 20000000');
  ev(g, 'CRISIS_PARAMS.smearDailyChance = 0');
  ev(g, `CRISIS_PARAMS.baseWeight['食安'] = 0; CRISIS_PARAMS.baseWeight['监管'] = 0; CRISIS_PARAMS.complaintOpenCount = 99;`);
  if (day > 214) ev(g, 'GAME.mut.time.advanceDays(' + (day - 214) + ')');
  ev(g, 'GAME.state.crisis = null; var _cs = crisisState(); _cs.graceUntil = 0; _cs._day = GAME.state.time.day;');
  return g;
}
const adv = (g, n) => ev(g, 'GAME.mut.time.advanceDays(' + n + ')');
const j = (g, code) => JSON.parse(ev(g, `JSON.stringify(${code})`));
const omens = (g) => j(g, 'crisisState().omens');
const liveOmens = (g) => omens(g).filter(o => !o.resolved);
const batchOmen = (g, bid) => j(g, `crisisState().omens.find(o => !o.resolved && o.sub === '批次污染' && o.sourceRef === '${bid}')`);
const caseBySub = (g, sub) => j(g, `crisisState().active.find(x => x.sub === '${sub}' && x.state === '进行中')`);
function seedBatch(g) {
  ev(g, `kitchenState().batches.push(
    { id: '${LOT_A}', kind: 'LOT', ingredient: '五花肉（冷鲜）', supplier: '顺德食材供应', qty: 100, leftQty: 100, day: 251, qa: '不合格', expiresDay: 281, status: '正常', storeId: null },
    { id: 'PROC-20261203-K1-001', kind: 'PROC', lots: ['${LOT_A}'], sku: 'semi-pork', qty: 50, leftQty: 50, day: 251, expiresDay: 254, status: '正常', deliveries: [{ storeId: 1, qty: 20, day: 251 }, { storeId: 2, qty: 15, day: 251 }] }
  );`);
}
function seedBatchB(g) {
  ev(g, `kitchenState().batches.push(
    { id: '${LOT_B}', kind: 'LOT', ingredient: '鸡肉（冷鲜）', supplier: '顺德食材供应', qty: 80, leftQty: 80, day: 251, qa: '不合格', expiresDay: 281, status: '正常', storeId: 1 }
  );`);
}

/* ================= 核心场景 · 同店同日先亮通用食安苗头、再触发批次苗头 ================= */

test('v2.6 批次苗头不被同店通用食安苗头挡住：通用苗头先亮，批次苗头当天亮起、两条并行', () => {
  const g = newGame(251);
  // 通用食安苗头先亮（直调，模拟日推进 ③ 步）
  const gen = j(g, `GAME.mut.crisis.raiseOmen('食安', { storeId: 1, sub: '吃出异物' })`);
  expect(gen).toBeTruthy();
  expect(gen.id).toBe('OM1');
  expect(gen.sub).toBe('吃出异物');
  // 批次出事（台账预置不合格 LOT），次日日推进 ⑤ 步触发
  seedBatch(g);
  adv(g, 1); // 252
  const b = batchOmen(g, LOT_A);
  expect(b).toBeTruthy();
  expect(b.id).toBe('OM2');
  expect(b.kind).toBe('食安');
  expect(b.sub).toBe('批次污染');
  expect(b.sourceRef).toBe(LOT_A);
  expect(b.storeId).toBe(1);
  // 两条苗头同店并行、都未消解；XRISK 各挂一条
  const live = liveOmens(g);
  expect(live.filter(o => o.storeId === 1 && o.kind === '食安')).toHaveLength(2);
  expect(live.some(o => o.id === 'OM1')).toBe(true);
  const warns = j(g, `XWARN.filter(w => w.crisisOmenId === 'OM1' || w.crisisOmenId === 'OM2')`);
  expect(warns).toHaveLength(2);
  // 回归对照：修法前此处 batchOmen 为空、要等通用苗头消解后每日重试才补亮
});

test('v2.6 反向并行：批次苗头先亮，通用食安苗头随后仍能登记，不被批次苗头挡住', () => {
  const g = newGame(251);
  seedBatch(g);
  adv(g, 1); // 252：批次苗头 OM1
  expect(batchOmen(g, LOT_A).id).toBe('OM1');
  const gen = j(g, `GAME.mut.crisis.raiseOmen('食安', { storeId: 1, sub: '后厨卫生被拍' })`);
  expect(gen).toBeTruthy();
  expect(gen.id).toBe('OM2');
  expect(gen.sub).toBe('后厨卫生被拍');
  expect(gen.sourceRef).toBe('');
  expect(liveOmens(g).filter(o => o.storeId === 1 && o.kind === '食安')).toHaveLength(2);
});

/* ================= 去重本意保留 ================= */

test('v2.6 同一 LOT 只亮一条：重复直调与多日推进都不重复登记；不同 LOT 各亮一条', () => {
  const g = newGame(251);
  seedBatch(g);
  adv(g, 1); // 252：LOT-A 批次苗头 OM1
  expect(batchOmen(g, LOT_A).id).toBe('OM1');
  // 同 LOT 重复直调：返回同一条，不新增
  const dup = j(g, `GAME.mut.crisis.raiseOmen('食安', { storeId: 1, sub: '批次污染', sourceRef: '${LOT_A}' })`);
  expect(dup.id).toBe('OM1');
  expect(omens(g).filter(o => o.sourceRef === LOT_A)).toHaveLength(1);
  adv(g, 2); // 254：日推进 ⑤ 步重试仍不重复
  expect(omens(g).filter(o => o.sourceRef === LOT_A)).toHaveLength(1);
  // 不同 LOT：各亮一条
  seedBatchB(g);
  adv(g, 1); // 255：LOT-B 批次苗头
  const b2 = batchOmen(g, LOT_B);
  expect(b2).toBeTruthy();
  expect(b2.id).not.toBe('OM1');
  expect(b2.storeId).toBe(1);
  expect(liveOmens(g).filter(o => o.sub === '批次污染')).toHaveLength(2);
});

test('v2.6 通用食安苗头去重仍在：同店同类重复直调返回同一条，不新增', () => {
  const g = newGame(251);
  const o1 = j(g, `GAME.mut.crisis.raiseOmen('食安', { storeId: 1, sub: '吃出异物' })`);
  const o2 = j(g, `GAME.mut.crisis.raiseOmen('食安', { storeId: 1, sub: '食材过期' })`);
  expect(o2.id).toBe(o1.id);
  expect(liveOmens(g).filter(o => o.storeId === 1 && o.kind === '食安')).toHaveLength(1);
});

/* ================= 批次苗头独立成案路径仍通 ================= */

test('v2.6 批次苗头独立成案：同店通用苗头在场，批次苗头 5 天窗口到期照常成案 L2', () => {
  const g = newGame(251);
  j(g, `GAME.mut.crisis.raiseOmen('食安', { storeId: 1, sub: '吃出异物' })`); // OM1 通用
  seedBatch(g);
  adv(g, 1); // 252：批次苗头 OM2
  expect(batchOmen(g, LOT_A).id).toBe('OM2');
  adv(g, 5); // 257：批次苗头窗口到期，信号只看台账（LOT-A 仍不合格未处置）→ 成案
  const c = caseBySub(g, '批次污染');
  expect(c).toBeTruthy();
  expect(c.kind).toBe('食安');
  expect(c.sub).toBe('批次污染');
  expect(c.sourceRef).toBe(LOT_A);
  expect(c.level).toBe(2);
  expect(c.storeId).toBe(1);
  // 通用苗头信号已消（无卫生投诉、基线权重 0），在自己的窗口到期日自行消解，不留案
  expect(j(g, `crisisState().omens.find(o => o.id === 'OM1')`).resolved).toBe(true);
  expect(ev(g, `crisisState().active.some(x => x.sub === '吃出异物' && x.state === '进行中')`)).toBe(false);
});

/* ================= 结案小结文案：只叙事不贴分 ================= */

test('v2.6 结案小结：客层反响写成叙事（谁少了、谁多了），不贴分数表、不写“最受伤”', () => {
  const g = newGame(251);
  seedBatch(g);
  adv(g, 1); // 252：批次苗头 OM1
  adv(g, 5); // 257：成案 L2（CX2，检测种子 0.778 → 检出）
  const c0 = caseBySub(g, '批次污染');
  expect(c0).toBeTruthy();
  expect(c0.testResult).toBe('检出');
  adv(g, 2); // 259：升 3 级，冲击落账（食安 L3 行：家庭 -10、游客 -7、学生 -5、上班族 -4，宽容垫后打折）
  expect(caseBySub(g, '批次污染').level).toBe(3);
  ev(g, `GAME.mut.crisis.act('${c0.id}', 'statement')`);
  ev(g, `GAME.mut.crisis.act('${c0.id}', 'investigation')`);
  ev(g, `GAME.mut.crisis.act('${c0.id}', 'batchSeal')`);
  ev(g, `GAME.mut.crisis.act('${c0.id}', 'batchRecall')`);
  const c = j(g, `crisisState().active.find(x => x.id === '${c0.id}')`);
  expect(c.state).toBe('已平息');
  const oc = j(g, `GAME.sel.crisisOutcome('${c0.id}')`);
  expect(oc.worstSeg).toBe('family'); // 数据口径不变：家庭层冲击最大
  expect(oc.impulse.family).toBeLessThan(oc.impulse.office);
  const oh = ev(g, `CRISIS.outcomeHTML('${c0.id}')`);
  expect(oh).toContain('家庭明显少了'); // 家庭 -8.1 级，最重、排最前
  expect(oh).toContain('上班族少了一些');
  expect(oh).not.toContain('最受伤');
  expect(oh).not.toContain(' 分');
  expect(oh).not.toContain('+');
});

/* ================= 测试组复核补修 · 进行中案拦截反向并行 ================= */

test('v2.6 批次案进行中不挡通用食安苗头：批次案在办，同店通用苗头仍能登记', () => {
  const g = newGame(251);
  seedBatch(g);
  adv(g, 1); // 252：批次苗头 OM1
  adv(g, 5); // 257：批次苗头窗口到期成案 CX2（L2，检出）
  const c0 = caseBySub(g, '批次污染');
  expect(c0).toBeTruthy();
  expect(c0.state).toBe('进行中');
  // 批次案在办时，同店通用食安苗头不再被同 kind 进行中案拦截
  const gen = j(g, `GAME.mut.crisis.raiseOmen('食安', { storeId: 1, sub: '吃出异物' })`);
  expect(gen).toBeTruthy();
  expect(gen.sub).toBe('吃出异物');
  expect(gen.sourceRef).toBe('');
  // 批次苗头已成案（OM1 已消解），在场的是进行中批次案 + 刚登记的通用苗头
  expect(liveOmens(g).filter(o => o.storeId === 1 && o.kind === '食安')).toHaveLength(1);
  expect(liveOmens(g).some(o => o.id === gen.id)).toBe(true);
  // 批次案本身仍在办，不受通用苗头影响；同一 LOT 的批次苗头仍被在办案挡住
  expect(caseBySub(g, '批次污染').state).toBe('进行中');
  const dup = j(g, `GAME.mut.crisis.raiseOmen('食安', { storeId: 1, sub: '批次污染', sourceRef: '${LOT_A}' })`);
  expect(dup).toBe(null);
});
