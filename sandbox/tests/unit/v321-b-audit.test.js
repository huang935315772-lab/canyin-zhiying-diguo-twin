/* v3.21 深查 B 组（全域面）：直调全局的卡片按钮办不成要说原因；
 * 毒档塞进域内的超长数组/长串恢复后不再自续膨胀；
 * 月报坏条目不崩日推进，集团财务/资本运作残档总览不崩。 */
import { test, expect } from 'vitest';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createGame, ev } from './harness.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const load = (g, f) => runInContext(fs.readFileSync(path.join(SB, f), 'utf8'), g, { filename: f });
const J = (g, code) => JSON.parse(ev(g, `JSON.stringify(${code})`));

test('卡片按钮直调全局：办不成当场提示，不再静默', () => {
  const g = createGame();
  load(g, 'guide.js'); load(g, 'pace.js'); load(g, 'monthreport.js'); load(g, 'summit.js');
  ev(g, `window.__toasts = []; toastMsg = function (t) { window.__toasts.push(String(t)); };`);
  // 按钮 HTML 走带提示的入口，不再直调裸函数
  expect(ev(g, 'paceHTML()')).toContain('paceBtnClick(');
  expect(ev(g, 'paceHTML()')).not.toContain('onclick="paceConfirmRestart()"');
  expect(ev(g, 'guideHTML()')).toContain('guideBtnClick(');
  expect(ev(g, 'monthreportHTML()')).toContain('monthreportBtnClick(');
  // 代管已开再点：原因说出来
  ev(g, `paceBtnClick('startDelegate'); paceBtnClick('startDelegate');`);
  // 八步走完再确认：原因说出来
  ev(g, `GAME.state.guide = { doneSteps: GUIDE_STEPS.map(function (s) { return s.id; }), log: [] };
    guideBtnClick('confirmStep');`);
  const toasts = J(g, 'window.__toasts');
  expect(toasts.some(t => t.includes('已经在代管'))).toBe(true);
  expect(toasts.some(t => t.includes('八步都走完了'))).toBe(true);
  // 峰会追加投入办不成（条目不存在）也要说原因
  ev(g, `window.__toasts = []; summitTrackInvestUI('no-such-item', 1000);`);
  expect(J(g, 'window.__toasts').length).toBe(1);
});

test('毒档膨胀：域内超长数组与长串恢复后封顶，不自续进下一份档', () => {
  const g = createGame();
  load(g, 'save.js');
  const payload = J(g, 'twinSaveBuildPayload()');
  payload.game.money.__huge = Array.from({ length: 30000 }, (_, i) => ({ i, s: 'x'.repeat(40) }));
  payload.game.money.__long = 'y'.repeat(600000);
  payload.game.stores.__deep = { a: { b: { c: Array.from({ length: 25000 }, () => 1) } } };
  const g2 = createGame();
  load(g2, 'save.js');
  g2.__p = payload;
  ev(g2, 'twinSaveRestorePayload(__p)');
  expect(ev(g2, 'GAME.state.money.__huge.length')).toBeLessThanOrEqual(20000);
  expect(ev(g2, 'GAME.state.money.__long.length')).toBeLessThanOrEqual(262144);
  expect(ev(g2, 'GAME.state.stores.__deep.a.b.c.length')).toBeLessThanOrEqual(20000);
  // 正常开局档不受影响：重建体积与原档同量级
  const bytes = ev(g2, 'JSON.stringify(twinSaveBuildPayload()).length');
  expect(bytes).toBeLessThan(1500000);
});

test('坏数据不崩：月报坏条目日推进、集团财务/资本运作残档总览', () => {
  const g = createGame();
  load(g, 'monthreport.js'); load(g, 'groupfin.js'); load(g, 'capops.js');
  ev(g, `GAME.state.monthreport = { reports: [null, '坏', { ym: 'bad' }], log: [], seq: 0, lastDay: 214 };`);
  const r = J(g, 'monthreportV253Tick(215)');
  expect(r.changed).toBe(true);
  expect(J(g, 'GAME.state.monthreport.reports').every(x => x && typeof x.ym === 'string')).toBe(true);
  ev(g, `GAME.state.groupfin = { started: true }; GAME.state.capops = { started: true };`);
  expect(() => ev(g, 'JSON.stringify(groupfinOverview())')).not.toThrow();
  expect(() => ev(g, 'JSON.stringify(capopsOverview())')).not.toThrow();
  ev(g, `GAME.state.groupfin = { subs: [null, '坏'], log: 'x' };
    GAME.state.capops = { bonds: [null], buybacks: 'x', log: [null] };`);
  expect(() => ev(g, 'JSON.stringify(groupfinOverview())')).not.toThrow();
  expect(() => ev(g, 'JSON.stringify(capopsOverview())')).not.toThrow();
});
