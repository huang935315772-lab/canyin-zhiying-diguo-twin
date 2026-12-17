/* twin v3.73 全面深查UI深优零重叠 */
import { test, expect } from 'vitest';
import { createContext, runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const SRC = fs.readFileSync(path.join(SB, 'ui-deep-v373.js'), 'utf8');
function fakeEl(tag) {
  const el = { tagName: (tag || 'div').toUpperCase(), id: '', className: '',
    textContent: '', children: [], style: {}, attrs: {}, listeners: {},
    parentNode: null,
    appendChild(c) { c.parentNode = el; el.children.push(c); return c; },
    removeChild(c) {
      const i = el.children.indexOf(c);
      if (i >= 0) el.children.splice(i, 1);
      c.parentNode = null; return c;
    },
    setAttribute(k, v) { el.attrs[k] = v; },
    getAttribute(k) { return k in el.attrs ? el.attrs[k] : null; },
    addEventListener(t, fn) { (el.listeners[t] = el.listeners[t] || []).push(fn); } };
  Object.defineProperty(el, 'firstChild',
    { get: () => el.children[0] || null });
  return el;
}
function load(hq) {
  const head = fakeEl('head'), timers = [];
  const document = { head, createElement: t => fakeEl(t),
    getElementById: id => {
      if (hq && id === 'v372HqBadge') return hq.badge;
      if (hq && id === 'hqsplit370Bar') return hq.bar;
      return head.children.find(c => c.id === id) || null;
    },
    querySelector: () => null };
  const ctx = { console, document,
    setInterval: (fn, ms) => { timers.push([fn, ms]); return 1; },
    setTimeout: () => 1 };
  ctx.window = ctx; createContext(ctx);
  runInContext(SRC, ctx, { filename: 'ui-deep-v373.js' });
  return { ctx, head, timers, document };
}
function fakeHq(allTxt, badgeTxt) {
  const bar = fakeEl('div'); bar.id = 'hqsplit370Bar';
  const allBtn = fakeEl('button');
  allBtn.textContent = allTxt;
  allBtn.setAttribute('data-hqsplit370-group', 'all');
  bar.querySelector = sel =>
    sel.includes('"all"') ? allBtn : null;
  const badge = fakeEl('div'); badge.id = 'v372HqBadge';
  badge.textContent = badgeTxt;
  return { bar, badge, allBtn };
}

test('首行标记、自执行挂载幂等、ui373Mount 同口、只起一个巡检、被摘掉能补回', () => {
  expect(SRC.split('\n')[0]).toBe(
    '/* ================= 全面深查UI深优零重叠 v3.73（sandbox/ui-deep-v373.js） =================');
  const g = load(null);
  expect(g.head.children.filter(c => c.id === 'v373-style').length).toBe(1);
  expect(runInContext('ui373Mount()', g.ctx)).toBe(true);
  expect(runInContext('v373Install()', g.ctx)).toBe(true);
  expect(g.head.children.filter(c => c.id === 'v373-style').length).toBe(1);
  expect(g.timers.length).toBe(1);
  expect(runInContext('v373Guard()', g.ctx)).toBe(false);
  g.head.children.length = 0;
  expect(runInContext('v373Guard()', g.ctx)).toBe(true);
  expect(g.head.children.filter(c => c.id === 'v373-style').length).toBe(1);
  expect(g.timers.length).toBe(1);
});
test('一、推送避让：面板开着停到下方空处，窗口矮退到面板后面', () => {
  const css = runInContext('V373_CSS', load(null).ctx);
  expect(css).toContain('@media (min-height:760px){body:has(#sheetWrap.on) #toast{' +
    'top:auto!important;bottom:12px!important;z-index:700}}');
  expect(css).toContain('@media (max-height:759px){body:has(#sheetWrap.on) #toast{z-index:640}}');
});
test('二、去处条铺满面板宽度，右端不再空出黑块，名牌横滚完整', () => {
  const css = runInContext('V373_CSS', load(null).ctx);
  expect(css).toContain('#v365Dir{width:calc(100% + 36px)!important;max-width:none!important');
  expect(css).toContain('overflow-x:auto;overflow-y:hidden;scrollbar-width:none');
  expect(css).toContain('#v365Dir button{flex:0 0 auto;white-space:nowrap}');
  expect(css).not.toContain('#v365Dir{flex-wrap:nowrap!important;overflow-x:auto;overflow-y:hidden;' +
    'max-width:100%');
});
test('三、空页签行不占高：资本/动静/设置页眉下无深色空带', () => {
  const css = runInContext('V373_CSS', load(null).ctx);
  expect(css).toContain('#sheetTabs:empty{display:none!important;padding:0!important');
  expect(css).toContain('#sheetTabs:not(:has(> button)){display:none!important');
  /* 有页签的页不受影响：不写无条件隐藏 */
  expect(css).not.toMatch(/#sheetTabs\{display:none/);
});
test('四、全国版图图例完整可见：图高收档、图例整行换行不裁', () => {
  const css = runInContext('V373_CSS', load(null).ctx);
  expect(css).toContain('#sheetBody #cnMap{display:block;width:100%;height:min(40dvh,360px)!important');
  expect(css).toContain('#sheetBody #cnMap + div{flex-wrap:wrap;row-gap:4px');
});
test('五、左导航一屏放下：十五颗压缩间距，矮屏再紧一档，细滚动条提示', () => {
  const css = runInContext('V373_CSS', load(null).ctx);
  expect(css).toContain('@media (min-width:961px){#rail{gap:1px!important');
  expect(css).toContain('scrollbar-width:thin;mask-image:none!important');
  expect(css).toContain('#rail button{flex:0 0 auto!important;min-height:36px!important;' +
    'height:36px!important');
  expect(css).toContain('@media (min-width:961px) and (max-height:860px)');
  expect(css).toContain('#rail button{min-height:34px!important;height:34px!important');
  /* 900 高算账：15 颗 × 36 + 14 间距 + 上下内边距 12 ≤ 导航可用 596 */
  expect(15 * 36 + 14 * 1 + 12).toBeLessThanOrEqual(596);
});
test('六、标题下虚线残影换干净细线，不再用断续刻度', () => {
  const css = runInContext('V373_CSS', load(null).ctx);
  expect(css).toContain('.miniCard h4{background-image:linear-gradient(90deg,' +
    'rgba(245,200,107,.85),rgba(245,200,107,0))!important');
  expect(css).toContain('.bcard h3,#cityPanel h3{background-image:linear-gradient(90deg,');
  expect(css).not.toContain('repeating-linear-gradient');
  expect(css).not.toContain('--ui325-tick');
});
test('七、总部张数对齐：徽标改成与「全部」按钮同一个数', () => {
  const hq = fakeHq('☰ 全部 · 60 张 · 正在看',
    '全部都摆着，一共 61 张，点下面哪张就滑到哪张看。');
  const g = load(hq);
  expect(hq.badge.textContent).toBe(
    '全部都摆着，一共 60 张，点下面哪张就滑到哪张看。');
  expect(runInContext('v373CountSync()', g.ctx)).toBe(true);
  expect(hq.badge.textContent).toContain('一共 60 张');
  /* 已经一致就不动；认不出就安静返回 */
  const hq2 = fakeHq('☰ 全部 · 60 张 · 正在看', '全部都摆着，一共 60 张。');
  load(hq2);
  expect(hq2.badge.textContent).toBe('全部都摆着，一共 60 张。');
  expect(runInContext('v373CountSync()', load(null).ctx)).toBe(false);
  /* 分摊徽标（无「一共」）不乱改 */
  const hq3 = fakeHq('☰ 全部 · 60 张', '「财务税务」这一摊现在摆着 7 张。');
  load(hq3);
  expect(hq3.badge.textContent).toBe('「财务税务」这一摊现在摆着 7 张。');
});
test('七、源头修正：v372 小目录不再把去处条算成一张卡', () => {
  const v372 = fs.readFileSync(path.join(SB, 'ui-deep-v372.js'), 'utf8');
  expect(v372).toContain("card.id === 'v365Dir'");
});
test('八、横向拉长与信息溢出：壳层钳视口、底卡与右面板内容完整换行', () => {
  const css = runInContext('V373_CSS', load(null).ctx);
  expect(css).toContain('html,body{max-width:100dvw;overflow-x:hidden}');
  expect(css).toContain('#twin{width:100dvw;max-width:100dvw;overflow:hidden');
  expect(css).toContain('@media (min-width:961px){#twin{grid-template-rows:58px minmax(0,1fr) 184px 38px}}');
  expect(css).toContain('#bottom .rankRow .rn{white-space:normal!important;overflow:visible!important');
  expect(css).toContain('#bottom .todoRow *{white-space:normal!important;overflow:visible!important');
  expect(css).toContain('#cityPanel td div{white-space:normal!important;overflow:visible!important');
  expect(css).toContain('#cityPanel td,#cityPanel th{white-space:normal!important');
  expect(css).toContain('@media (max-width:1440px){#oppCard .ot{font-size:15px}');
  /* 不许用横向缩放糊弄：本层无 scale 拉伸 */
  expect(css).not.toMatch(/transform:\s*scale|zoom\s*:/);
});
test('零重叠：三档钳制、本版新卡防溢出、文案无实现词、不落键不藏卡', () => {
  const css = runInContext('V373_CSS', load(null).ctx);
  expect(css).toContain('@media (min-width:961px) and (max-width:1280px)');
  expect(css).toContain('@media (min-width:1281px) and (max-width:1440px)');
  expect(css).toContain('@media (min-width:1441px) and (max-width:1920px)');
  expect(css).toContain('#sheetBody [id$="373Box"]{max-width:100%;min-width:0');
  expect(css).toContain('#sheet{max-width:min(1120px,calc(100vw - 32px))');
  expect(css).toContain('@media (prefers-reduced-motion: reduce)');
  expect(css).not.toMatch(/(^|[;{])width:\s*(1[3-9]\d\d|[2-9]\d{3,})px/);
  expect(SRC).not.toMatch(/引擎|模型|状态机|工作台|口径|LLM|localStorage|sessionStorage|document\.cookie/);
  expect(SRC).not.toMatch(/style\.display\s*=(?!=)/);
});
test('选择器在 twin 源码真实存在（本版新名除外）', () => {
  const css = runInContext('V373_CSS', load(null).ctx);
  const files = ['ui-deep-v361.js', 'ui-deep-v362.js', 'ui-deep-v365.js',
    'ui-deep-v369.js', 'ui-deep-v370.js', 'ui-deep-v372.js',
    'hqsplit370.js', 'suite.js', 'immersion-ui.js'];
  let corpus = files.map(f => fs.readFileSync(path.join(SB, f), 'utf8')).join('\n');
  const twin = path.resolve(SB, '..', '..', 'twin-repo', 'twin.html');
  if (fs.existsSync(twin)) corpus += fs.readFileSync(twin, 'utf8');
  const fresh = new Set(['v373-style']);
  const sels = new Set();
  for (const m of css.matchAll(/([#.])([A-Za-z][A-Za-z0-9_-]*)/g)) {
    if (!fresh.has(m[2]) && !/^[0-9A-Fa-f]{6}$/.test(m[2])) sels.add(m[1] + m[2]);
  }
  expect(sels.size).toBeGreaterThan(12);
  for (const s of sels) expect(corpus.includes(s.slice(1)), s).toBe(true);
});
