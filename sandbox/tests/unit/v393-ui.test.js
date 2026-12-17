/* twin v3.93 深查 UI：chain/asset 新卡归摊登记与加固。 */
import { test, expect } from 'vitest';
import { createContext, runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const SRC = fs.readFileSync(path.join(SB, 'ui393.js'), 'utf8');
function load() {
  const cards = ['chain390aBox','chain391bBox','chain392bBox','asset392Box']
    .map(id => ({ id, dataset: {}, style: {} }));
  const ctx = createContext({
    console, setInterval: () => 0,
    _hqsplit370Known: {},
    document: {
      head: { appendChild() {} },
      getElementById: () => null,
      createElement: () => ({ id: '', textContent: '' }),
      querySelectorAll: () => cards,
    },
  });
  runInContext(SRC, ctx);
  return { ctx, cards };
}
test('九张新卡逐张归摊，chain 带 a/b 不再漏', () => {
  const { ctx } = load();
  expect(ctx.ui393Classify('chain390aBox')).toBe('ops');
  expect(ctx.ui393Classify('chain391bBox')).toBe('ops');
  expect(ctx.ui393Classify('chain392bBox')).toBe('people');
  expect(ctx.ui393Classify('asset392Box')).toBe('ops');
});
test('同步登记 known 并置顶序，CSS 罩住 chain 卡且粘性条封高', () => {
  const { ctx, cards } = load();
  expect(ctx._hqsplit370Known.chain390a).toBe('ops');
  expect(ctx._hqsplit370Known.chain392b).toBe('people');
  expect(cards[0].style.order).toBe('-22');
  expect(ctx.UI393_CSS).toContain('[id^="chain39"][id$="Box"]');
  expect(ctx.UI393_CSS).toContain('#hqsplit370Bar{max-height:168px!important');
});
