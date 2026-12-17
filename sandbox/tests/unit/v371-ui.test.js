/* twin v3.71 地图纵深+总部分组第二步+零重叠 */
import { test, expect } from 'vitest';
import { createContext, runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const SRC = fs.readFileSync(path.join(SB, 'ui-deep-v371.js'), 'utf8');
function fakeEl(tag) {
  const el = { tagName: (tag || 'div').toUpperCase(), id: '', textContent: '',
    children: [], style: {}, attrs: {}, listeners: {},
    appendChild(c) { c.parentNode = el; el.children.push(c); return c; },
    setAttribute(k, v) { el.attrs[k] = v; },
    getAttribute(k) { return k in el.attrs ? el.attrs[k] : null; },
    addEventListener(t, fn) { (el.listeners[t] = el.listeners[t] || []).push(fn); } };
  return el;
}
/* 假分组条：点按钮先按 hqsplit370 的样子重画条内（提示行被冲掉），
 * 再冒泡到条上的监听，验提示行能当场补回、记住的那摊不丢。 */
function fakeBar() {
  const bar = fakeEl('div'); bar.id = 'hqsplit370Bar';
  const groups = ['all', 'ops', 'fin', 'reg', 'people', 'life'];
  const btns = groups.map(g => {
    const b = fakeEl('button');
    b.setAttribute('data-hqsplit370-group', g);
    b.setAttribute('aria-pressed', g === 'all' ? 'true' : 'false');
    b.click = () => {
      btns.forEach(x => x.setAttribute('aria-pressed', x === b ? 'true' : 'false'));
      bar.children = btns.slice();
      (bar.listeners.click || []).forEach(fn => fn({ target: b }));
    };
    return b;
  });
  bar.children = btns.slice();
  bar.querySelectorAll = sel => sel.includes('data-hqsplit370-group') ? btns.slice() : [];
  bar.querySelector = sel => {
    if (sel === '#v371HqHint') return bar.children.find(c => c.id === 'v371HqHint') || null;
    if (sel.includes('aria-pressed')) {
      return btns.find(b => b.getAttribute('aria-pressed') === 'true') || null;
    }
    return null;
  };
  bar.btn = g => btns.find(b => b.getAttribute('data-hqsplit370-group') === g);
  bar.hint = () => bar.children.find(c => c.id === 'v371HqHint') || null;
  return bar;
}
function load(bar) {
  const head = fakeEl('head'), timers = [];
  const document = { head, createElement: t => fakeEl(t),
    getElementById: id => id === 'hqsplit370Bar' && bar
      ? bar : head.children.find(c => c.id === id) || null };
  const ctx = { console, document, setInterval: (fn, ms) => { timers.push([fn, ms]); return 1; } };
  ctx.window = ctx; createContext(ctx);
  runInContext(SRC, ctx, { filename: 'ui-deep-v371.js' });
  return { ctx, head, timers, document };
}
test('样式注入幂等、只起一个巡检、被摘掉能补回', () => {
  const g = load(null);
  expect(g.head.children.filter(c => c.id === 'v371-style').length).toBe(1);
  expect(runInContext('v371Install()', g.ctx)).toBe(true);
  expect(g.head.children.filter(c => c.id === 'v371-style').length).toBe(1);
  expect(g.timers.length).toBe(1);
  expect(runInContext('v371Guard()', g.ctx)).toBe(false);
  g.head.children.length = 0;
  expect(runInContext('v371Guard()', g.ctx)).toBe(true);
  expect(g.head.children.filter(c => c.id === 'v371-style').length).toBe(1);
  expect(g.timers.length).toBe(1);
});
test('地图纵深：远景雾不接点击、地名描边、路灯光晕、控件钳制', () => {
  const css = runInContext('V371_CSS', load(null).ctx);
  expect(css).toContain('#crMap canvas{filter:saturate(1.28) contrast(1.12)');
  expect(css).toContain('#crStage::before');
  expect(css).toContain('#center::before');
  expect(css.match(/pointer-events:none/g).length).toBeGreaterThanOrEqual(2);
  expect(css).toContain('.cr-pin .lb{text-shadow:0 1px 2px');
  expect(css).toContain('.cr-pin .dot{box-shadow:0 0 0 3px rgba(245,200,107,.42)');
  expect(css).toContain('.maplibregl-ctrl-attrib{max-width:calc(100% - 16px)');
  expect(SRC).not.toMatch(/引擎|模型|状态机|工作台|口径|LLM|localStorage|sessionStorage/);
});
test('总部分组第二步：提示跟着那摊换、记住上次那摊、重开自动回去', () => {
  const bar = fakeBar();
  const g = load(bar);
  /* 条内一句提示，先是全部那句；提示在条里面，不另占一张卡 */
  expect(bar.hint()).toBeTruthy();
  expect(bar.hint().textContent).toContain('这一摊先看什么');
  expect(bar.hint().textContent).toContain('哪一摊事多');
  expect(runInContext('v371HqRemembered()', g.ctx)).toBe('all');
  /* 点财务税务：条内重画冲掉提示，冒泡监听当场补回财务那句 */
  bar.btn('fin').click();
  expect(runInContext('v371HqRemembered()', g.ctx)).toBe('fin');
  expect(bar.hint()).toBeTruthy();
  expect(bar.hint().textContent).toContain('现金够不够周转');
  /* 重新打开总部页：新条停在全部，巡检自动点回财务那摊 */
  const bar2 = fakeBar();
  g.document.getElementById = id => id === 'hqsplit370Bar'
    ? bar2 : g.head.children.find(c => c.id === id) || null;
  expect(runInContext('v371HqWatch()', g.ctx)).toBe(true);
  expect(bar2.btn('fin').getAttribute('aria-pressed')).toBe('true');
  expect(bar2.hint().textContent).toContain('现金够不够周转');
  /* 点回全部就记全部，下次重开不再硬拉回财务 */
  bar2.btn('all').click();
  expect(runInContext('v371HqRemembered()', g.ctx)).toBe('all');
  const bar3 = fakeBar();
  g.document.getElementById = id => id === 'hqsplit370Bar'
    ? bar3 : g.head.children.find(c => c.id === id) || null;
  runInContext('v371HqWatch()', g.ctx);
  expect(bar3.btn('all').getAttribute('aria-pressed')).toBe('true');
  /* 每摊都有自己的话，认不出的摊回全部那句 */
  for (const k of ['all', 'ops', 'fin', 'reg', 'people', 'life']) {
    expect(runInContext(`v371HqHintText('${k}')`, g.ctx)).toContain('这一摊先看什么');
  }
  expect(runInContext("v371HqHintText('nope')", g.ctx))
    .toBe(runInContext("v371HqHintText('all')", g.ctx));
});
test('认不出分组条不藏卡：无条/无按钮都安静返回', () => {
  const g = load(null);
  expect(runInContext('v371HqWatch()', g.ctx)).toBe(false);
  const bare = fakeEl('div'); bare.id = 'hqsplit370Bar';
  bare.querySelectorAll = () => [];
  g.document.getElementById = id => id === 'hqsplit370Bar' ? bare : null;
  expect(runInContext('v371HqWatch()', g.ctx)).toBe(false);
  expect(bare.children.length).toBe(0);
  /* 本文件从不藏卡、不落键 */
  expect(SRC).not.toMatch(/style\.display|localStorage|sessionStorage|document\.cookie/);
});
test('新卡挂载区防溢出、抽屉弹层四边钳制、1280 窄宽不横溢', () => {
  const css = runInContext('V371_CSS', load(null).ctx);
  expect(css).toContain('#fin371Box,#store371Box{max-width:100%;min-width:0');
  expect(css).toContain('#fin371Box table,#store371Box table{display:block;max-width:100%;' +
    'overflow-x:auto');
  expect(css).toContain('#fin371Box button,#store371Box button{max-width:100%;min-height:44px');
  expect(css).toContain('overflow-wrap:anywhere');
  expect(css).toContain('#v371HqHint{flex:1 1 100%;max-width:100%');
  expect(css).toContain('#sheet{max-width:min(1120px,calc(100vw - 32px))');
  expect(css).toContain('max-height:calc(100dvh - 32px)');
  expect(css).toContain('#crSheet{max-width:calc(100% - 20px);max-height:calc(100% - 24px)');
  expect(css).toContain('@media (min-width:961px) and (max-width:1280px)');
  expect(css).toContain('grid-template-columns:minmax(0,1.35fr)');
  expect(css).toContain('@media (prefers-reduced-motion: reduce)');
  expect(css).not.toMatch(/(^|[;{])width:\s*(1[3-9]\d\d|[2-9]\d{3,})px/);
  expect(css).not.toMatch(/(^|[;{])width:\s*100vw/);
});
test('选择器在 twin 源码真实存在（新卡与提示行除外，集成组挂载）', () => {
  const css = runInContext('V371_CSS', load(null).ctx);
  const files = ['ui-deep-v360.js', 'ui-deep-v362.js', 'ui-deep-v364.js',
    'ui-deep-v368.js', 'ui-deep-v369.js', 'ui-deep-v370.js', 'pop-ops.js'];
  let corpus = files.map(f => fs.readFileSync(path.join(SB, f), 'utf8')).join('\n');
  const cityreal = path.resolve(SB, '..', '..', 'twin-repo', 'cityreal.js');
  if (fs.existsSync(cityreal)) corpus += fs.readFileSync(cityreal, 'utf8');
  const mlcss = path.join(SB, 'node_modules', 'maplibre-gl', 'dist', 'maplibre-gl.css');
  if (fs.existsSync(mlcss)) corpus += fs.readFileSync(mlcss, 'utf8');
  const fresh = new Set(['fin371Box', 'store371Box', 'v371HqHint', 'hqsplit370Bar']);
  const sels = new Set();
  for (const m of css.matchAll(/([#.])([A-Za-z][A-Za-z0-9_-]*)/g)) {
    if (!fresh.has(m[2]) && !/^[0-9A-Fa-f]{6}$/.test(m[2])) sels.add(m[1] + m[2]);
  }
  expect(sels.size).toBeGreaterThan(15);
  for (const s of sels) expect(corpus.includes(s.slice(1)), s).toBe(true);
});
