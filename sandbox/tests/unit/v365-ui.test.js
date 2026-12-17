/* twin v3.65 界面深查修复：选店按钮可读、导航一屏、底卡
 * 不裁、总部去处目录。只断言样式与目录定位，不改数值。 */
import { test, expect } from 'vitest';
import { createContext, runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const SRC = fs.readFileSync(path.join(SB, 'ui-deep-v365.js'), 'utf8');
function fakeEl(tag) {
  const el = { tagName: (tag || 'div').toUpperCase(), id: '', textContent: '',
    children: [], style: {}, attrs: {}, firstChild: null,
    appendChild(c) { c.parentNode = el; el.children.push(c); el.firstChild = el.children[0]; return c; },
    insertBefore(c) { c.parentNode = el; el.children.unshift(c); el.firstChild = c; return c; },
    setAttribute(k, v) { el.attrs[k] = v; },
    addEventListener() {}, scrollIntoView() { el.scrolled = true; } };
  return el;
}
function load() {
  const head = fakeEl('head'), timers = [], byId = {};
  const document = { head,
    createElement: t => fakeEl(t),
    getElementById: id => byId[id] || head.children.find(c => c.id === id) || null };
  const ctx = { console, document, setInterval: (fn, ms) => { timers.push([fn, ms]); return 1; } };
  ctx.window = ctx; createContext(ctx);
  runInContext(SRC, ctx, { filename: 'ui-deep-v365.js' });
  return { ctx, head, timers, byId, document };
}
test('样式注入幂等、只起一个巡检', () => {
  const g = load();
  expect(g.head.children.filter(c => c.id === 'v365-style').length).toBe(1);
  expect(runInContext('v365Install()', g.ctx)).toBe(true);
  expect(g.head.children.filter(c => c.id === 'v365-style').length).toBe(1);
  expect(g.timers.length).toBe(1);
});
test('零重叠内部层：可读按钮/导航一屏/底卡省略/右面板不断字', () => {
  const css = runInContext('V365_CSS', load().ctx);
  expect(css).toContain('background:#fbf6ea');
  expect(css).toContain('color:#17352b!important');
  expect(css).toContain('#rail button{min-height:36px!important');
  expect(css).toContain('#rail button .sub{display:none!important}');
  expect(css).toContain('text-overflow:ellipsis');
  expect(css).toContain('word-break:keep-all');
  expect(css).toContain('#v365Dir{position:sticky');
  expect(css).not.toMatch(/引擎|模型|状态机|工作台|口径|LLM/);
});
test('总部去处目录：新卡在场才挂、按钮指向对应卡', () => {
  const g = load();
  const body = fakeEl('div'); body.id = 'sheetBody';
  g.byId.sheetBody = body;
  for (const id of ['employee362Box', 'funds363Box', 'tax363Box', 'reg364Box']) {
    const el = fakeEl('div'); el.id = id; g.byId[id] = el;
  }
  expect(runInContext('v365Directory()', g.ctx)).toBe(true);
  const nav = body.children[0];
  expect(nav.id).toBe('v365Dir');
  expect(nav.children.length).toBe(4);
  expect(nav.children.map(b => b.attrs['data-v365-go']))
    .toContain('reg364Box');
  g.byId.v365Dir = nav;
  expect(runInContext('v365Directory()', g.ctx)).toBe(false);
});
