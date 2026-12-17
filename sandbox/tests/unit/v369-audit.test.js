/* twin v3.69 全面深查回归：勾稽封顶 / 只看不改账 / NaN / UI 层 */
import { test, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { runInContext } from 'node:vm';
import { ev } from './harness.js';
import { createGameWithNewMods } from './newmods-harness.js';
const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const J = (g, code) => JSON.parse(ev(g, `JSON.stringify(${code})`));
const load = (g, f) => runInContext(fs.readFileSync(path.join(SB, f), 'utf8'), g, { filename: f });
function fresh() {
  const g = createGameWithNewMods();
  load(g, 'founder/founder.js'); load(g, 'founder/founder2.js');
  load(g, 'pop-near-ops.js'); load(g, 'social350.js');
  load(g, 'romance356.js'); load(g, 'marry364.js');
  for (const f of ['reg366.js','tax367.js','family367.js','residents368.js','marketing368.js','wealth368.js']) load(g, f);
  ev(g, 'GAME.state.money.cash = 500000;');
  return g;
}

test('备用金勾稽：无挪入记录不能凭空挪回个人账户', () => {
  const g = fresh();
  ev(g, `wealth368Restore({ reserveYuan: 600000, history: [], stats: {} })`);
  expect(J(g, 'wealth368View()').reserveYuan).toBe(0);
  const before = ev(g, '_fdrBankC()');
  ev(g, 'wealth368ReserveOut(50000, true)');
  expect(ev(g, '_fdrBankC()')).toBe(before);
});

test('家庭小目标勾稽：无攒钱记录不能凭空退款', () => {
  const g = fresh();
  ev(g, `family367Restore({ goal: { id: 'home', savedYuan: 29999 }, history: [], stats: {} })`);
  const v = J(g, 'family367View()');
  if (v.goal) expect(v.goal.savedYuan).toBe(0);
});

test('只看不改账：六台账 Peek 深拷贝清洗不回写', () => {
  const g = fresh();
  for (const [key, view] of [
    ['reg366', 'reg366View()'], ['tax367', 'tax367View()'],
    ['family367', 'family367View()'], ['residents368', 'residents368View()'],
    ['marketing368', 'marketing368View()'], ['wealth368', 'wealth368View()'],
  ]) {
    ev(g, `GAME.state.cross.${key} = { v: 1, history: Array.from({length: 40}, (_, i) => ({ day: 1, kind: 'hack', text: 'x' + i })), extraKey: 1 }`);
    const before = ev(g, `JSON.stringify(GAME.state.cross.${key})`);
    ev(g, view);
    expect(ev(g, `JSON.stringify(GAME.state.cross.${key})`)).toBe(before);
  }
});

test('UI 深优层：左栏露字/区县单行/气泡不挡/日历横滚/目录直达新卡', () => {
  const src = fs.readFileSync(path.join(SB, 'ui-deep-v369.js'), 'utf8');
  expect(src).toContain('mask-image:none');
  expect(src).toContain('#districts{display:flex!important;flex-wrap:nowrap');
  expect(src).toContain('#ui329AmtHint{pointer-events:none');
  expect(src).toContain('.ccalStrip{max-width:100%');
  expect(src).toContain('#crBlockNote{display:none');
  for (const id of ['causal366Box','reg366Box','causal367Box','tax367Box',
    'family367Box','residents368Box','marketing368Box','wealth368Box']) {
    expect(src).toContain(id);
  }
  expect(src).not.toMatch(/引擎|状态机|工作台皮肤|模型口径|LLM/);
});

test('拼版门禁：标记缺失拒绝拼版不再静默跳过', () => {
  const build = fs.readFileSync(path.join(SB, '..', '..', 'twin-repo', 'scripts', 'build-twin.mjs'), 'utf8');
  expect(build).toContain('ui-deep-v369.js');
  expect(build).toContain('process.exit(1)');
  expect(build).not.toContain('[skip] marker not found');
});
