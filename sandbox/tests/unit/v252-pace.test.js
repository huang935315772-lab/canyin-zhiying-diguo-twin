/* twin v2.52 · 难度与节奏（B 组）：开局难度三档、日子快慢、区域经理代管。
 * 默认零变化（不落键、不动现金、出口恒 1）；选档未确认不动钱；
 * 确认重开现金按档且不叠加；代管按天真扣、日志留痕、现金不够自动停；
 * tick 幂等；Restore 自愈；文案无禁用词。加载：createGame + vm 直载。 */
import { test, expect } from 'vitest';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createGame, ev } from './harness.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const load = (g, f) => runInContext(fs.readFileSync(path.join(SB, f), 'utf8'), g, { filename: f });
const J = (g, code) => JSON.parse(ev(g, `JSON.stringify(${code})`));

function newGame(cash = 100000) {
  const g = createGame();
  load(g, 'pace.js');
  ev(g, `GAME.state.money.cash = ${cash};
    GAME.state.stores.list = [
      { id: 1, name: '行无疆·广州1店', health: 82 },
      { id: 2, name: '行无疆·广州2店', health: 45 }];`);
  return g;
}
const cash = g => ev(g, 'GAME.state.money.cash');
const day = g => ev(g, 'GAME.state.time.day');

test('默认零变化：不落键、不动现金、难度与快慢出口恒为标准/1', () => {
  const g = newGame();
  const c0 = cash(g);
  expect(ev(g, 'paceDifficulty()')).toBe('standard');
  expect(ev(g, 'pacePendingDifficulty()')).toBeNull();
  expect(ev(g, 'paceRivalFactor()')).toBe(1);
  expect(ev(g, 'paceEventFactor()')).toBe(1);
  expect(ev(g, 'paceSpeed()')).toBe('normal');
  expect(ev(g, 'paceSpeedFactor()')).toBe(1);
  expect(ev(g, 'paceDelegateOn()')).toBe(false);
  const html = ev(g, 'paceHTML()');
  expect(html.length).toBeGreaterThan(100);
  ev(g, `paceV252Tick(${day(g) + 5})`);
  expect(ev(g, 'paceRestore()')).toBe(false);
  expect(ev(g, 'GAME.state.pace')).toBeUndefined();
  expect(cash(g)).toBe(c0);
});

test('选难度未确认不动钱，出口仍恒 1', () => {
  const g = newGame();
  const r = J(g, `paceSelectDifficulty('easy')`);
  expect(r.ok).toBe(true);
  expect(cash(g)).toBe(100000);
  expect(ev(g, 'paceDifficulty()')).toBe('standard');
  expect(ev(g, 'pacePendingDifficulty()')).toBe('easy');
  expect(ev(g, 'paceRivalFactor()')).toBe(1);
  expect(ev(g, 'paceEventFactor()')).toBe(1);
  expect(J(g, `paceSelectDifficulty('不存在')`).ok).toBe(false);
  expect(cash(g)).toBe(100000);
});

test('确认重开：轻松现金 ×1.5、出口 0.8/0.7，再点不叠加', () => {
  const g = newGame();
  ev(g, `paceSelectDifficulty('easy')`);
  const r = J(g, 'paceConfirmRestart()');
  expect(r.ok).toBe(true);
  expect(cash(g)).toBe(150000);
  expect(ev(g, 'paceDifficulty()')).toBe('easy');
  expect(ev(g, 'pacePendingDifficulty()')).toBeNull();
  expect(ev(g, 'paceRivalFactor()')).toBe(0.8);
  expect(ev(g, 'paceEventFactor()')).toBe(0.7);
  // 已按轻松开局，再选轻松再确认：不叠加
  ev(g, `paceSelectDifficulty('easy')`);
  const r2 = J(g, 'paceConfirmRestart()');
  expect(r2.ok).toBe(false);
  expect(r2.already).toBe(true);
  expect(cash(g)).toBe(150000);
});

test('换档只补差额：轻松后改挑战现金回到 ×0.7，出口 1.25/1.4', () => {
  const g = newGame();
  ev(g, `paceSelectDifficulty('easy'); paceConfirmRestart();`);
  expect(cash(g)).toBe(150000);
  ev(g, `paceSelectDifficulty('hard')`);
  expect(cash(g)).toBe(150000); // 未确认仍不动
  const r = J(g, 'paceConfirmRestart()');
  expect(r.ok).toBe(true);
  expect(cash(g)).toBe(70000);
  expect(ev(g, 'paceRivalFactor()')).toBe(1.25);
  expect(ev(g, 'paceEventFactor()')).toBe(1.4);
  // 标准档确认：现金找平回原数、出口恒 1
  ev(g, `paceSelectDifficulty('standard'); paceConfirmRestart();`);
  expect(cash(g)).toBe(100000);
  expect(ev(g, 'paceRivalFactor()')).toBe(1);
  expect(ev(g, 'paceEventFactor()')).toBe(1);
});

test('速度切换落键且系数对档，常=1', () => {
  const g = newGame();
  expect(J(g, `paceSetSpeed('slow')`).factor).toBe(0.5);
  expect(ev(g, 'paceSpeedFactor()')).toBe(0.5);
  expect(J(g, `paceSetSpeed('fast')`).factor).toBe(2);
  expect(J(g, `paceSetSpeed('turbo')`).factor).toBe(4);
  expect(ev(g, 'paceSpeed()')).toBe('turbo');
  expect(J(g, `paceSetSpeed('normal')`).factor).toBe(1);
  expect(J(g, `paceSetSpeed('飞')`).ok).toBe(false);
  expect(ev(g, 'paceSpeedFactor()')).toBe(1);
  expect(cash(g)).toBe(100000); // 调快慢不动钱
});

test('托管开启：次日起按天真扣 ¥800 并留日志（含巡店实情与还没人接）', () => {
  const g = newGame();
  const d0 = day(g);
  const r = J(g, 'paceStartDelegate()');
  expect(r.ok).toBe(true);
  expect(cash(g)).toBe(100000); // 开启当天不扣
  ev(g, `paceV252Tick(${d0 + 1})`);
  expect(cash(g)).toBe(100000 - 800);
  const log = J(g, 'GAME.state.pace.log');
  const entry = log[log.length - 1];
  expect(entry.day).toBe(d0 + 1);
  expect(entry.cost).toBe(800);
  expect(entry.text).toContain('巡了 2 家店');
  expect(entry.text).toContain('行无疆·广州2店');
  expect(entry.text).toContain('还没人接'); // 补货/促销入口没接上，如实记
  expect(ev(g, 'paceDelegateOn()')).toBe(true);
});

test('托管跨多天逐天扣，日志封顶', () => {
  const g = newGame(1000000);
  const d0 = day(g);
  ev(g, 'paceStartDelegate()');
  ev(g, `paceV252Tick(${d0 + 3})`);
  expect(cash(g)).toBe(1000000 - 2400);
  ev(g, `paceV252Tick(${d0 + 200})`);
  const log = J(g, 'GAME.state.pace.log');
  expect(log.length).toBeLessThanOrEqual(60);
  expect(cash(g)).toBe(1000000 - 800 * 200);
});

test('现金不够自动停托管并明示，那天不扣不办', () => {
  const g = newGame(1000);
  const d0 = day(g);
  ev(g, 'paceStartDelegate()');
  ev(g, `paceV252Tick(${d0 + 1})`); // 扣 800，剩 200
  expect(cash(g)).toBe(200);
  expect(ev(g, 'paceDelegateOn()')).toBe(true);
  const r = J(g, `paceV252Tick(${d0 + 2})`); // 不够付，自动停
  expect(r.stopped).toBe(true);
  expect(cash(g)).toBe(200);
  expect(ev(g, 'paceDelegateOn()')).toBe(false);
  const log = J(g, 'GAME.state.pace.log');
  expect(log[log.length - 1].text).toContain('现金不够');
  expect(log[log.length - 1].text).toContain('自动停了');
  expect(ev(g, 'paceHTML()')).toContain('现金不够付代管费');
  // 停了之后再 tick 不再扣
  ev(g, `paceV252Tick(${d0 + 10})`);
  expect(cash(g)).toBe(200);
});

test('关闭立即停扣；托管范围可逐项关', () => {
  const g = newGame();
  const d0 = day(g);
  ev(g, 'paceStartDelegate()');
  ev(g, `paceV252Tick(${d0 + 1})`);
  expect(cash(g)).toBe(100000 - 800);
  expect(J(g, 'paceStopDelegate()').ok).toBe(true);
  ev(g, `paceV252Tick(${d0 + 5})`);
  expect(cash(g)).toBe(100000 - 800);
  expect(J(g, 'paceStopDelegate()').ok).toBe(false);
  // 关掉巡店范围后，日志不再出现巡店
  ev(g, `paceSetDelegateScope('patrol', false); paceStartDelegate();`);
  ev(g, `paceV252Tick(${d0 + 6})`);
  const log = J(g, 'GAME.state.pace.log');
  expect(log[log.length - 1].text).not.toContain('巡了');
  expect(J(g, `paceSetDelegateScope('不存在', true)`).ok).toBe(false);
});

test('tick 幂等：同一天重复调不重复扣，倒退的日子也不扣', () => {
  const g = newGame();
  const d0 = day(g);
  ev(g, 'paceStartDelegate()');
  ev(g, `paceV252Tick(${d0 + 2})`);
  const c = cash(g);
  const n = ev(g, 'GAME.state.pace.log.length');
  ev(g, `paceV252Tick(${d0 + 2}); paceV252Tick(${d0 + 2}); paceV252Tick(${d0})`);
  expect(cash(g)).toBe(c);
  expect(ev(g, 'GAME.state.pace.log.length')).toBe(n);
});

test('Restore 自愈残缺字段，不新建键、不动现金', () => {
  const g = newGame();
  ev(g, `GAME.state.pace = { difficulty: '乱写', speed: '飞', delegate: '坏了', log: '不是数组' };`);
  const c0 = cash(g);
  expect(ev(g, 'paceRestore()')).toBe(true);
  expect(ev(g, 'paceDifficulty()')).toBe('standard');
  expect(ev(g, 'paceSpeedFactor()')).toBe(1);
  expect(ev(g, 'paceDelegateOn()')).toBe(false);
  expect(ev(g, 'Array.isArray(GAME.state.pace.log)')).toBe(true);
  expect(cash(g)).toBe(c0);
  expect(ev(g, 'paceHTML()').length).toBeGreaterThan(100);
});

test('界面文案只写游戏世界的事，无禁用词，按钮调 pace 前缀函数', () => {
  const g = newGame();
  ev(g, `paceSelectDifficulty('hard'); paceStartDelegate(); paceV252Tick(${day(g) + 1});`);
  const html = ev(g, 'paceHTML()');
  const banned = ['ESG', 'AI', '中台', '数字化', '算法', '模型', '状态机', '决策引擎',
    '规则引擎', '指挥中心', '工作台皮肤', '权重', '系数', '模拟', 'Agent', '归因',
    '对标', '指标', '看板', '口径', '数据治理', '驾驶舱', '系统', '社会责任',
    '三层架构', 'GOAP', 'Utility', 'LLM', '内部模型', '模型口径'];
  for (const w of banned) expect(html, '禁词：' + w).not.toContain(w);
  for (const act of ['selectDifficulty', 'confirmRestart', 'setSpeed',
    'stopDelegate', 'setDelegateScope']) {
    expect(html).toContain(`onclick="paceBtnClick('${act}'`);
  }
  // 托管关着时是「请区域经理代管」按钮
  expect(ev(newGame(), 'paceHTML()')).toContain('onclick="paceBtnClick(\'startDelegate\')');
  expect(html).toContain('按这个难度重新开始');
  expect(html).toContain('托管日志');
});
