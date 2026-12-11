/* v2.2 危机事件操作入口（代码开发组）：追责线 / 统一处置详情入口 /
 * 顶栏醒目提示 / 结案小结 / 平时总览 / 老档兼容。
 * 加载与剧本骨架同 v15-crisis.test.js（customers + crisis 进 vm 沙箱）。
 * 口碑接线口径：冲击唯一走 addImpulse，分客层矩阵见 CRISIS-DESIGN §7.1，
 * 宽容垫（CUSTOMER §6.5，会员占比 ×0.5）由 customers 域在落账时打折，
 * 结案小结按宽容垫后的实际落账值展示，与 pending 逐条对账。 */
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
/* 食安 L2 成案（day 251 苗头 → 256 苗头到期自然成案），返回 case id。
 * 注意：不在 251 手动 openCase——L2 窗只有 2 天，手动成案会在 253 升 3 级；
 * 走苗头自然到期（与 v15 自检 A 剧本同流）才能在 256 稳稳拿到 L2。 */
function openFoodCase(g) {
  ev(g, 'GAME.mut.stores.setHealth(1, 30)');
  adv(g, 1);
  const omen = ev(g, 'crisisState().omens.find(o => !o.resolved && o.kind === "食安")');
  expect(omen).toBeTruthy();
  adv(g, 5); // 256：苗头到期成案 2 级
  const c = ev(g, 'crisisState().active.find(x => x.state === "进行中")');
  expect(c && c.level).toBe(2);
  return c.id;
}

test('追责线：调查结论 2 天产出，结论在当类池内且种子确定', () => {
  const g = newGame(250);
  const id = openFoodCase(g);
  let c = ev(g, `crisisState().active.find(x => x.id === '${id}')`);
  expect(c.finding).toBeTruthy();
  expect(ev(g, `CRISIS_PARAMS.findings['食安']`)).toContain(c.finding);
  expect(c.findingReady).toBe(false);
  expect(ev(g, `crisisFindingFor('食安', '${id}')`)).toBe(c.finding);
  ev(g, `GAME.mut.crisis.act('${id}', 'investigation')`);
  adv(g, 1);
  c = ev(g, `crisisState().active.find(x => x.id === '${id}')`);
  expect(c.findingReady).toBe(false); // 立项 1 天未出结论
  adv(g, 1);
  c = ev(g, `crisisState().active.find(x => x.id === '${id}')`);
  expect(c.findingReady).toBe(true);
  expect(ev(g, `crisisState().log.some(l => l.text.indexOf('查清楚了') >= 0)`)).toBe(true);
});

test('追责线：结论未出时追究责任被拒，出结论后可执行且只追一次', () => {
  const g = newGame(250);
  const id = openFoodCase(g);
  ev(g, `GAME.mut.crisis.act('${id}', 'investigation')`);
  let r = ev(g, `GAME.mut.crisis.act('${id}', 'holdAccountable')`);
  expect(r.ok).toBe(false);
  expect(r.reason).toContain('查清楚');
  adv(g, 2);
  r = ev(g, `GAME.mut.crisis.act('${id}', 'holdAccountable')`);
  expect(r.ok).toBe(true);
  const c = ev(g, `crisisState().active.find(x => x.id === '${id}')`);
  expect(c.accountabilityDone).toBe(true);
  expect(ev(g, `crisisState().log.some(l => l.text.indexOf('追究责任') >= 0)`)).toBe(true);
  r = ev(g, `GAME.mut.crisis.act('${id}', 'holdAccountable')`);
  expect(r.ok).toBe(false); // 只追一次
});

test('追责后果：质量 +25、该店同类信号 30 天权重减半，红线店仍必亮', () => {
  const g = newGame(250);
  const id = openFoodCase(g);
  ev(g, `GAME.mut.crisis.act('${id}', 'investigation')`);
  adv(g, 2);
  const q0 = ev(g, `crisisState().active.find(x => x.id === '${id}').quality`);
  const heat0 = ev(g, `crisisState().active.find(x => x.id === '${id}').heat`);
  ev(g, `GAME.mut.crisis.act('${id}', 'holdAccountable')`);
  const c = ev(g, `crisisState().active.find(x => x.id === '${id}')`);
  expect(c.quality).toBe(q0 + 25);
  expect(c.heat).toBeLessThan(heat0);
  const day = ev(g, 'GAME.state.time.day');
  const store = ev(g, 'GAME.sel.storeList().find(s => s.id === 1)');
  expect(store.crisisPreventKind).toBe('食安');
  expect(store.crisisPreventUntil).toBe(day + 30);
  // 权重减半：健康 70 的店，食安权重 0.03 → 0.015
  ev(g, 'GAME.mut.stores.setHealth(1, 70)');
  const w0 = ev(g, `crisisSignalWeights(GAME.sel.storeList().find(s => s.id === 1), GAME.state.time.day)['食安']`);
  expect(w0).toBeCloseTo(0.015, 10);
  // 红线店（health<50）仍必亮：防复发不掩盖红线事实
  ev(g, 'GAME.mut.stores.setHealth(1, 40)');
  const w1 = ev(g, `crisisSignalWeights(GAME.sel.storeList().find(s => s.id === 1), GAME.state.time.day)['食安']`);
  expect(w1).toBe(1);
});

test('详情入口：L2 缺口提示与动作按钮齐全，结论未出不给追责按钮', () => {
  const g = newGame(250);
  const id = openFoodCase(g);
  const html = ev(g, `CRISIS.detailHTML('${id}')`);
  expect(html).toContain('还差');
  expect(html).toContain('安抚涉事顾客');
  expect(html).toContain('data-crisis-act="compensate"');
  expect(html).toContain('data-crisis-act="statement"');
  expect(html).not.toContain('data-crisis-act="holdAccountable"');
  expect(html).toContain('一共花了');
  // 苗头详情给预防动作
  const omen = ev(g, `crisisState().omens.find(o => !o.resolved)`);
  if (omen) {
    const oh = ev(g, `CRISIS.detailHTML('${omen.id}')`);
    expect(oh).toContain('data-crisis-act="qaInspect"');
    expect(oh).toContain('还剩');
  }
});

test('详情入口：2 级达标压回观察后结论照常出，出现追责按钮，缺口消失', () => {
  const g = newGame(250);
  const id = openFoodCase(g); // L2，day 256
  ev(g, `GAME.mut.crisis.act('${id}', 'investigation')`);
  ev(g, `GAME.mut.crisis.act('${id}', 'compensate')`);
  ev(g, `GAME.mut.crisis.act('${id}', 'statement')`);
  let c = ev(g, `crisisState().active.find(x => x.id === '${id}')`);
  expect(c.level).toBe(1); // 2 级最低组合达标，压回 1 级观察
  expect(c.observing).toBe(true);
  adv(g, 2); // 258：调查结论出；观察期至 259，未满
  c = ev(g, `crisisState().active.find(x => x.id === '${id}')`);
  expect(c.findingReady).toBe(true);
  const html = ev(g, `CRISIS.detailHTML('${id}')`);
  expect(html).toContain('data-crisis-act="holdAccountable"');
  expect(html).toContain('查清楚了：' + c.finding);
  expect(html).not.toContain('还差');
});

test('顶栏提示：3 级优先于 2 级；无进行中退到苗头；无事返回 null', () => {
  const g = newGame(250);
  // 两案并行：食安 1 店 + 劳资 2 店（直接登记苗头再成案）
  ev(g, 'GAME.mut.stores.setHealth(1, 30)');
  adv(g, 1);
  const om1 = ev(g, `crisisState().omens.find(o => !o.resolved && o.kind === '食安')`);
  ev(g, `GAME.mut.crisis.raiseOmen('劳资', { storeId: 2, sub: '员工维权爆料' })`);
  const om2 = ev(g, `crisisState().omens.find(o => !o.resolved && o.kind === '劳资')`);
  ev(g, `GAME.mut.crisis.openCase('${om1.id}')`);
  ev(g, `GAME.mut.crisis.openCase('${om2.id}')`);
  adv(g, 2); // 食安先升 3 级（重大闸门拦住第二案，仍留 2 级）
  const top = ev(g, 'CRISIS.topAlert()');
  expect(top).toBeTruthy();
  expect(top.levelLabel).toBe('已经传开');
  expect(top.urgent).toBe(true);
  expect(ev(g, 'CRISIS.topAlertHTML()')).toContain('去处理');
  // 无进行中时退到苗头
  const g2 = newGame(250);
  ev(g2, `GAME.mut.crisis.raiseOmen('食安', { storeId: 1, sub: '后厨卫生被拍' })`);
  const top2 = ev(g2, 'CRISIS.topAlert()');
  expect(top2 && top2.kind).toBe('omen');
  expect(top2.urgent).toBe(false);
  // 无事 null
  const g3 = newGame(250);
  ev(g3, 'GAME.state.crisis = null; crisisState();');
  expect(ev(g3, 'CRISIS.topAlert()')).toBe(null);
  expect(ev(g3, 'CRISIS.topAlertHTML()')).toBe('');
});

test('结案小结：4 级结案后花费 = 处置 + 罚款，四层冲击与 pending（宽容垫后）逐层对账、家庭层最重', () => {
  const g = newGame(250);
  const id = openFoodCase(g); // 256 成案 L2
  ev(g, `GAME.mut.crisis.act('${id}', 'compensate')`); // ¥1,000（无积压投诉计 1 人）
  adv(g, 2); // 258 升 3 级，冲击落账
  const pend = ev(g, `(GAME.state.customers.pending || []).filter(p => p.storeId === 1 && p.kind === 'crisis')`);
  const bySeg = {};
  pend.forEach(p => { bySeg[p.seg] = (bySeg[p.seg] || 0) + p.delta; });
  expect(bySeg.family).toBeCloseTo(-8.1, 2); // −10 × (1 − 0.38 × 0.5)
  expect(bySeg.office).toBeCloseTo(-3.16, 2); // −4 × (1 − 0.42 × 0.5)
  adv(g, 1); // 259 升 4 级
  ev(g, `GAME.mut.crisis.act('${id}', 'regulatorComm')`);
  ev(g, `GAME.mut.crisis.act('${id}', 'rectify')`);
  const c = ev(g, `crisisState().active.find(x => x.id === '${id}')`);
  expect(c.state).toBe('已结案');
  const oc = ev(g, `GAME.sel.crisisOutcome('${id}')`);
  expect(oc.fine).toBeGreaterThanOrEqual(20000);
  expect(oc.fine).toBeLessThanOrEqual(100000);
  expect(oc.spent).toBe(1000 + oc.fine);
  expect(oc.maxLevel).toBe(4);
  expect(oc.days).toBe(3);
  expect(oc.worstSeg).toBe('family');
  for (const seg of ['office', 'student', 'family', 'tourist']) {
    expect(oc.impulse[seg]).toBeCloseTo(bySeg[seg] || 0, 2);
  }
  expect(Math.abs(oc.impulse.family)).toBeGreaterThan(Math.abs(oc.impulse.office));
  expect(Math.abs(oc.impulse.family)).toBeGreaterThan(Math.abs(oc.impulse.student));
  expect(Math.abs(oc.impulse.family)).toBeGreaterThan(Math.abs(oc.impulse.tourist));
  const oh = ev(g, `CRISIS.outcomeHTML('${id}')`);
  expect(oh).toContain('一共花了');
  expect(oh).toContain('家庭');
  expect(oh).toContain('家庭明显少了'); // v2.6：结案小结只叙事不贴分，冲击最大的客层排最前
  expect(oh).toContain('上班族少了一些');
  expect(oh).not.toContain('最受伤');
  expect(oh).not.toContain(' 分');
});

test('平时总览：无事显示平稳与风险提示；有进行中列出并带去处理按钮', () => {
  const g = newGame(250);
  ev(g, `GAME.state.crisis = null; var _cs = crisisState(); _cs.graceUntil = 0; _cs._day = GAME.state.time.day;`);
  expect(ev(g, 'CRISIS.overviewHTML()')).toContain('一切平稳');
  const id = openFoodCase(g);
  const html = ev(g, 'CRISIS.overviewHTML()');
  expect(html).toContain('data-crisis-detail="' + id + '"');
  expect(html).toContain('去处理');
  // 工作台条目带详情按钮
  expect(ev(g, `CRISIS.workbenchHTML('audit')`)).toContain('data-crisis-detail="');
  // 绑定在沙箱桩元素上不抛错
  ev(g, `CRISIS.bindWorkbench(document.createElement('div'), function(){})`);
  ev(g, `CRISIS.bindDetail(document.createElement('div'), function(){})`);
});

test('老档兼容：v2.1 存档的进行中 case 缺追责字段，读入补齐、结论照常出、追责可走', () => {
  const g = newGame(250);
  ev(g, `GAME.state.crisis = null;`);
  ev(g, `var _cs = crisisState(); _cs.graceUntil = 0; _cs._day = GAME.state.time.day;
    _cs.active.push({ id: 'CXOLD', kind: '食安', sub: '后厨卫生被拍', storeId: 1, level: 3, startDay: 250, levelDay: 250, deadlineDay: 251, heat: 70, sourceRef: '', actions: [{ day: 250, actId: 'investigation', by: 'audit', cost: 20000 }], quality: 30, state: '进行中', impulseBy: {}, testResult: '未检出', fineAmount: 0, finePaid: false });`);
  let c = ev(g, `crisisState().active[0]`);
  expect(c.finding).toBeTruthy();
  expect(c.finding).toBe(ev(g, `crisisFindingFor('食安', 'CXOLD')`));
  expect(c.findingReady).toBe(false);
  expect(c.investigationDay).toBe(250); // 调查已立项，按进入当级那天补
  expect(c.maxLevel).toBe(3);
  expect(c.accountabilityDone).toBe(false);
  adv(g, 2); // 251 升 4 级（窗到期），252 结论出
  expect(ev(g, `crisisState().active[0].findingReady`)).toBe(true);
  const r = ev(g, `GAME.mut.crisis.act('CXOLD', 'holdAccountable')`);
  expect(r.ok).toBe(true);
  expect(ev(g, `crisisState().active[0].accountabilityDone`)).toBe(true);
});

test('存档 format 仍为 1：crisis 域不改动 save format，restore 宽限照旧', () => {
  const g = newGame(250);
  ev(g, 'GAME.state.crisis = null');
  ev(g, 'crisisRestore()');
  const day = ev(g, 'GAME.state.time.day');
  expect(ev(g, 'crisisState().graceUntil')).toBe(day + 7);
  expect(ev(g, `typeof TWIN_SAVE_FORMAT === 'undefined' || TWIN_SAVE_FORMAT === 1`)).toBe(true);
});
