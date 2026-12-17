/* v2.22 赶工推进加成本与冷却：一次 +20% 花 ¥3,000 真扣现金记账、同一件
 * 3 天冷却、现金不足零副作用拒绝、封顶 100 不重复扣费、旧档缺字段自愈、
 * 与催办互不占用对方等待。入口只有任务督办中心一处（CEO 办公室只有催办）。 */
import { test, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createGame, ev } from './harness.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');

function newGame() {
  const g = createGame();
  ev(g, 'deptEffLive = d => d.eff;');
  ev(g, 'seedCross();');
  return g;
}
function setTask(g, i, patch) {
  ev(g, 'Object.assign(XTASK[' + i + '], ' + JSON.stringify(patch) + ');');
}

test('赶工扣费记账：+20%、现金真扣 ¥3,000、次数与上次赶工日记在任务上、进 feed', () => {
  const g = newGame();
  setTask(g, 0, { pr: 40, pushN: 0, pushDay: null });
  const cash0 = ev(g, 'GAME_CASH');
  const r = ev(g, 'pushTask(XTASK[0])');
  expect(r.ok).toBe(true); expect(r.gain).toBe(20); expect(r.from).toBe(40); expect(r.pr).toBe(60);
  expect(r.cost).toBe(3000); expect(r.pushes).toBe(1); expect(r.done).toBe(false);
  expect(ev(g, 'GAME_CASH')).toBe(cash0 - 3000);
  expect(ev(g, 'XTASK[0].pushN')).toBe(1);
  expect(ev(g, 'XTASK[0].pushDay')).toBe(214);
  expect(ev(g, 'LIFE.feed[0].text')).toContain('赶工推进');
  expect(ev(g, 'LIFE.feed[0].text')).toContain('40% → 60%');
});

test('冷却：赶工后 3 天内不能连推（不扣费、不涨进度），到期可再推', () => {
  const g = newGame();
  setTask(g, 0, { pr: 10, pushN: 0, pushDay: null });
  expect(ev(g, 'pushTask(XTASK[0]).ok')).toBe(true);
  const cash1 = ev(g, 'GAME_CASH');
  const again = ev(g, 'pushTask(XTASK[0])');
  expect(again.ok).toBe(false); expect(again.reason).toBe('cooldown'); expect(again.wait).toBe(3);
  expect(ev(g, 'XTASK[0].pr')).toBe(30);
  expect(ev(g, 'GAME_CASH')).toBe(cash1);
  ev(g, 'gDay = 216;');
  expect(ev(g, 'taskPushWait(XTASK[0])')).toBe(1);
  expect(ev(g, 'pushTask(XTASK[0]).ok')).toBe(false);
  expect(ev(g, 'GAME_CASH')).toBe(cash1);
  ev(g, 'gDay = 217;');
  expect(ev(g, 'taskPushWait(XTASK[0])')).toBe(0);
  expect(ev(g, 'pushTask(XTASK[0]).ok')).toBe(true);
  expect(ev(g, 'XTASK[0].pr')).toBe(50);
  expect(ev(g, 'XTASK[0].pushN')).toBe(2);
  expect(ev(g, 'GAME_CASH')).toBe(cash1 - 3000);
});

test('现金不足拒绝且零副作用：进度、次数、上次赶工日、现金都不动', () => {
  const g = newGame();
  setTask(g, 0, { pr: 40, pushN: 0, pushDay: null });
  ev(g, 'GAME_CASH = 2999;');
  const r = ev(g, 'pushTask(XTASK[0])');
  expect(r.ok).toBe(false); expect(r.reason).toBe('cash'); expect(r.cost).toBe(3000);
  expect(ev(g, 'XTASK[0].pr')).toBe(40);
  expect(ev(g, 'XTASK[0].pushN')).toBe(0);
  expect(ev(g, 'XTASK[0].pushDay')).toBe(null);
  expect(ev(g, 'GAME_CASH')).toBe(2999);
  ev(g, 'GAME_CASH = 3000;');
  expect(ev(g, 'pushTask(XTASK[0]).ok')).toBe(true);
  expect(ev(g, 'GAME_CASH')).toBe(0);
});

test('封顶 100：临收尾只涨差额、完成后按钮逻辑消失且再推不重复扣费', () => {
  const g = newGame();
  setTask(g, 5, { pr: 90, pushN: 0, pushDay: null });
  const cash0 = ev(g, 'GAME_CASH');
  const r = ev(g, 'pushTask(XTASK[5])');
  expect(r.ok).toBe(true); expect(r.gain).toBe(10); expect(r.pr).toBe(100); expect(r.done).toBe(true);
  expect(ev(g, 'GAME_CASH')).toBe(cash0 - 3000);
  ev(g, 'gDay = 230;'); // 过了冷却也不许对已完成任务再扣费
  const again = ev(g, 'pushTask(XTASK[5])');
  expect(again.ok).toBe(false); expect(again.reason).toBe('done');
  expect(ev(g, 'GAME_CASH')).toBe(cash0 - 3000);
  expect(ev(g, 'XTASK[5].pushN')).toBe(1);
});

test('旧档自愈：缺 pushN/pushDay 的任务可正常赶工，字段损坏按没赶过工处理', () => {
  const g = newGame();
  ev(g, 'delete XTASK[0].pushN; delete XTASK[0].pushDay; XTASK[0].pr = 40;');
  expect(ev(g, 'taskPushWait(XTASK[0])')).toBe(0);
  const r = ev(g, 'pushTask(XTASK[0])');
  expect(r.ok).toBe(true); expect(r.pr).toBe(60); expect(r.pushes).toBe(1);
  expect(ev(g, 'XTASK[0].pushDay')).toBe(214);
  setTask(g, 1, { pr: 40, pushN: 'x', pushDay: 'y' });
  expect(ev(g, 'taskPushWait(XTASK[1])')).toBe(0);
  expect(ev(g, 'XTASK[1].pushN')).toBe(0);
  expect(ev(g, 'XTASK[1].pushDay')).toBe(null);
  expect(ev(g, 'pushTask(XTASK[1]).ok')).toBe(true);
  expect(ev(g, 'XTASK[1].pushN')).toBe(1);
});

test('与催办互不干扰：赶工不占催办等待、催办不占赶工等待，各记各的次数', () => {
  const g = newGame();
  setTask(g, 0, { pr: 10, pushN: 0, pushDay: null, urgeN: 0, urgeDay: null });
  expect(ev(g, 'pushTask(XTASK[0]).ok')).toBe(true); // 10 → 30，赶工冷却中
  expect(ev(g, 'taskPushWait(XTASK[0])')).toBe(3);
  const u = ev(g, 'urgeTask(XTASK[0])'); // 催办照常可用
  expect(u.ok).toBe(true);
  expect(ev(g, 'XTASK[0].urgeN')).toBe(1);
  expect(ev(g, 'XTASK[0].pushN')).toBe(1);
  ev(g, 'gDay = 217;'); // 赶工到期；催办是 214 催的，也已到期
  expect(ev(g, 'urgeTask(XTASK[0]).ok')).toBe(true);
  const p = ev(g, 'pushTask(XTASK[0])'); // 刚催完不挡赶工
  expect(p.ok).toBe(true);
  expect(ev(g, 'XTASK[0].pushN')).toBe(2);
  expect(ev(g, 'XTASK[0].urgeN')).toBe(2);
});

test('确认文案与界面：写清花多少钱、进度从多少到多少、几天不能再推；催办与赶工分工说人话', () => {
  const g = newGame();
  setTask(g, 0, { pr: 40, pushN: 0, pushDay: null });
  const txt = ev(g, 'taskPushConfirmText(XTASK[0])');
  expect(txt).toContain('¥3,000');
  expect(txt).toContain('40% → 60%');
  expect(txt).toContain('3 天内不能再赶工推进');
  expect(txt).toContain('催办不花钱');
  setTask(g, 1, { pr: 95, pushN: 0, pushDay: null });
  expect(ev(g, 'taskPushConfirmText(XTASK[1])')).toContain('95% → 100%');
  const cross = fs.readFileSync(path.join(SB, 'cross.js'), 'utf8');
  expect(cross).toContain('赶工 +20% · ¥3,000');
  expect(cross).toContain('已赶工 · ');
  expect(cross).toContain('天后再推');
  expect(cross).toContain('催办不花钱、涨得慢些');
  expect(cross).toContain('pushTask(t)');
  expect(cross).not.toContain("t.pr = Math.min(100, t.pr + 20)");
});
