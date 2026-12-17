/* twin v3.72 地图纵深+总部分组第三步+零重叠 */
import { test, expect } from 'vitest';
import { createContext, runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const SRC = fs.readFileSync(path.join(SB, 'ui-deep-v372.js'), 'utf8');
function fakeEl(tag) {
  const el = { tagName: (tag || 'div').toUpperCase(), id: '', className: '',
    textContent: '', children: [], style: {}, attrs: {}, listeners: {},
    parentNode: null, scrolled: 0,
    appendChild(c) { c.parentNode = el; el.children.push(c); return c; },
    removeChild(c) {
      const i = el.children.indexOf(c);
      if (i >= 0) el.children.splice(i, 1);
      c.parentNode = null; return c;
    },
    setAttribute(k, v) { el.attrs[k] = v; },
    getAttribute(k) { return k in el.attrs ? el.attrs[k] : null; },
    addEventListener(t, fn) { (el.listeners[t] = el.listeners[t] || []).push(fn); },
    scrollIntoView() { el.scrolled += 1; } };
  Object.defineProperty(el, 'firstChild',
    { get: () => el.children[0] || null });
  return el;
}
function fakeCard(id, title, hidden) {
  const c = fakeEl('section'); c.id = id;
  c.textContent = title + '\n正文';
  c.querySelector = sel => sel === 'h4' ? { textContent: title } : null;
  if (hidden) c.style.display = 'none';
  return c;
}
/* 假总部页：分组条 + 几张卡；点分组按钮先按 hqsplit370 的样子
 * 重画条内（小目录被冲掉）并收起别摊的卡，再冒泡到条上监听。 */
function fakeHq() {
  const root = fakeEl('div');
  const bar = fakeEl('div'); bar.id = 'hqsplit370Bar';
  const groups = ['all', 'ops', 'fin', 'reg', 'people', 'life'];
  const cards = [
    fakeCard('store371Box', '哪家店最忙'),
    fakeCard('fin371Box', '钱够不够周转'),
    fakeCard('tax367Box', '这个月要交的税'),
    fakeCard('emptyBox', ''),
  ];
  cards[3].textContent = '';
  const btns = groups.map(g => {
    const b = fakeEl('button');
    b.setAttribute('data-hqsplit370-group', g);
    b.setAttribute('aria-pressed', g === 'all' ? 'true' : 'false');
    b.click = () => {
      btns.forEach(x => x.setAttribute('aria-pressed', x === b ? 'true' : 'false'));
      cards[0].style.display = (g === 'all' || g === 'ops') ? '' : 'none';
      cards[1].style.display = (g === 'all' || g === 'fin') ? '' : 'none';
      cards[2].style.display = (g === 'all' || g === 'fin') ? '' : 'none';
      bar.children = btns.slice();
      (bar.listeners.click || []).forEach(fn => fn({ target: b }));
    };
    return b;
  });
  bar.children = btns.slice();
  btns.forEach(b => { b.parentNode = bar; });
  bar.querySelectorAll = sel =>
    sel.includes('data-hqsplit370-group') ? btns.slice() : [];
  bar.querySelector = sel => {
    if (sel === '#v372HqDir') {
      return bar.children.find(c => c.id === 'v372HqDir') || null;
    }
    if (sel.includes('aria-pressed')) {
      return btns.find(b => b.getAttribute('aria-pressed') === 'true') || null;
    }
    return null;
  };
  bar.btn = g => btns.find(b => b.getAttribute('data-hqsplit370-group') === g);
  bar.dir = () => bar.children.find(c => c.id === 'v372HqDir') || null;
  root.appendChild(bar);
  cards.forEach(c => root.appendChild(c));
  return { root, bar, cards };
}
function load(hq) {
  const head = fakeEl('head'), timers = [];
  const sheetBody = fakeEl('div'); sheetBody.id = 'sheetBody';
  sheetBody.scrollTop = 900;
  const document = { head, createElement: t => fakeEl(t),
    getElementById: id => {
      if (id === 'hqsplit370Bar' && hq) return hq.bar;
      if (id === 'sheetBody') return sheetBody;
      return head.children.find(c => c.id === id) || null;
    } };
  const ctx = { console, document,
    setInterval: (fn, ms) => { timers.push([fn, ms]); return 1; },
    setTimeout: () => 1 };
  ctx.window = ctx; createContext(ctx);
  runInContext(SRC, ctx, { filename: 'ui-deep-v372.js' });
  return { ctx, head, timers, document, sheetBody };
}
const chipsOf = dir => dir.children.filter(c => c.className === 'v372HqChip');
const badgeOf = dir => dir.children.find(c => c.id === 'v372HqBadge');
const topOf = dir => dir.children.find(c => c.id === 'v372HqTop');

test('自执行挂载幂等、ui372Mount 同口、只起一个巡检、被摘掉能补回', () => {
  const g = load(null);
  expect(g.head.children.filter(c => c.id === 'v372-style').length).toBe(1);
  expect(runInContext('ui372Mount()', g.ctx)).toBe(true);
  expect(runInContext('v372Install()', g.ctx)).toBe(true);
  expect(g.head.children.filter(c => c.id === 'v372-style').length).toBe(1);
  expect(g.timers.length).toBe(1);
  expect(runInContext('v372Guard()', g.ctx)).toBe(false);
  g.head.children.length = 0;
  expect(runInContext('v372Guard()', g.ctx)).toBe(true);
  expect(g.head.children.filter(c => c.id === 'v372-style').length).toBe(1);
  expect(g.timers.length).toBe(1);
});
test('地图纵深：雾叠暖光不接点击、地名描边、双层光晕、控件钳制', () => {
  const css = runInContext('V372_CSS', load(null).ctx);
  expect(css).toContain('#crMap canvas{filter:saturate(1.30) contrast(1.13)');
  expect(css).toContain('#crStage::before');
  expect(css).toContain('#center::before');
  expect(css).toContain('rgba(255,196,96,.13)');
  expect(css.match(/pointer-events:none/g).length).toBeGreaterThanOrEqual(2);
  expect(css).toContain('.cr-pin .lb{text-shadow:0 1px 2px');
  expect(css).toContain('.cr-pin .dot{box-shadow:0 0 0 3px rgba(245,200,107,.46)');
  expect(css).toContain('0 0 30px 10px rgba(255,180,80,.20)');
  expect(css).toContain('.cr-pin .bdg{box-shadow:0 1px 4px');
  expect(css).toContain('.maplibregl-ctrl-attrib{max-width:calc(100% - 16px)');
  expect(css).toContain('#districts{overflow-x:auto');
  expect(SRC).not.toMatch(/引擎|模型|状态机|工作台|口径|LLM|localStorage|sessionStorage/);
});
test('总部第三步：计数徽标+摊内小目录+点名跳卡+回到顶部', () => {
  const hq = fakeHq();
  const g = load(hq);
  const dir = hq.bar.dir();
  expect(dir).toBeTruthy();
  /* 全部摆着 3 张（空盒子不算），徽标与名牌对得上眼前 */
  expect(badgeOf(dir).textContent).toContain('全部都摆着，一共 3 张');
  expect(chipsOf(dir).map(c => c.textContent))
    .toEqual(['哪家店最忙', '钱够不够周转', '这个月要交的税']);
  expect(runInContext('v372HqTitles', g.ctx)(hq.root))
    .toEqual(['哪家店最忙', '钱够不够周转', '这个月要交的税']);
  /* 点名牌滑到那张卡并亮金边，不改卡的显隐 */
  const chip = chipsOf(dir)[1];
  chip.listeners.click.forEach(fn => fn());
  expect(hq.cards[1].scrolled).toBe(1);
  expect(hq.cards[1].style.outline).toContain('rgba(245,200,107');
  expect(hq.cards[1].style.display).toBeUndefined();
  /* 回到顶部：总部页滚回顶、分组条带回眼前 */
  topOf(dir).listeners.click.forEach(fn => fn());
  expect(g.sheetBody.scrollTop).toBe(0);
  expect(hq.bar.scrolled).toBe(1);
});
test('换一摊小目录当场跟着换；没变不重画，正点的名牌不被抽走', () => {
  const hq = fakeHq();
  const g = load(hq);
  /* 点财务税务：条内重画冲掉小目录，冒泡监听当场补回财务那摊 */
  hq.bar.btn('fin').click();
  const dir = hq.bar.dir();
  expect(dir).toBeTruthy();
  expect(badgeOf(dir).textContent).toContain('「财务税务」这一摊现在摆着 2 张');
  expect(badgeOf(dir).textContent).toContain('另外 1 张先收着');
  expect(chipsOf(dir).map(c => c.textContent))
    .toEqual(['钱够不够周转', '这个月要交的税']);
  /* 巡检再跑、眼前没变：同一批名牌原样留着 */
  const before = chipsOf(dir)[0];
  expect(runInContext('v372HqWatch()', g.ctx)).toBe(true);
  expect(chipsOf(hq.bar.dir())[0]).toBe(before);
  /* 点回全部，徽标与名牌全回来 */
  hq.bar.btn('all').click();
  expect(badgeOf(hq.bar.dir()).textContent).toContain('一共 3 张');
  expect(chipsOf(hq.bar.dir()).length).toBe(3);
  /* 徽标话术：认不出的摊回全部那句 */
  expect(runInContext("v372HqBadgeText('nope',2,0)", g.ctx))
    .toContain('全部都摆着，一共 2 张');
  expect(runInContext("v372HqBadgeText('ops',1,4)", g.ctx))
    .toContain('另外 4 张先收着');
});
test('认不出分组条不藏卡：无条/无按钮/无总部页都安静返回', () => {
  const g = load(null);
  expect(runInContext('v372HqWatch()', g.ctx)).toBe(false);
  const bare = fakeEl('div'); bare.id = 'hqsplit370Bar';
  bare.querySelectorAll = () => [];
  g.document.getElementById = id => id === 'hqsplit370Bar' ? bare : null;
  expect(runInContext('v372HqWatch()', g.ctx)).toBe(false);
  expect(bare.children.length).toBe(0);
  /* 有按钮但条不在总部页里（没父级）也不乱摆 */
  const orphan = fakeHq().bar; orphan.parentNode = null;
  g.document.getElementById = id => id === 'hqsplit370Bar' ? orphan : null;
  expect(runInContext('v372HqWatch()', g.ctx)).toBe(false);
  expect(orphan.dir()).toBeNull();
  /* 本文件从不藏卡、不落键 */
  expect(SRC).not.toMatch(/style\.display\s*=(?!=)|localStorage|sessionStorage|document\.cookie/);
});
test('零重叠：1280/1440/1920 三档钳制、宽表横滚、长词断行、四边留边', () => {
  const css = runInContext('V372_CSS', load(null).ctx);
  expect(css).toContain('@media (min-width:961px) and (max-width:1280px)');
  expect(css).toContain('@media (min-width:1281px) and (max-width:1440px)');
  expect(css).toContain('@media (min-width:1441px) and (max-width:1920px)');
  expect(css).toContain('@media (min-width:1921px)');
  expect(css).toContain('grid-template-columns:minmax(0,1.35fr)');
  expect(css).toContain('#sheet{max-width:min(1120px,calc(100vw - 32px))');
  expect(css).toContain('max-height:calc(100dvh - 32px)');
  expect(css).toContain('#crSheet{max-width:calc(100% - 20px);max-height:calc(100% - 24px)');
  expect(css).toContain('#toast{max-width:calc(100vw - 32px)');
  expect(css).toContain('#sheetBody [id$="372Box"]{max-width:100%;min-width:0');
  expect(css).toContain('#sheetBody [id$="372Box"] table{display:block;max-width:100%;' +
    'overflow-x:auto');
  expect(css).toContain('#sheetBody .tblWrap,#cityPanel .tblWrap{max-width:100%');
  expect(css).toContain('overflow-x:auto;overflow-y:hidden;scrollbar-gutter:stable');
  expect(css).toContain('#sheetBody td,#sheetBody th,#cityPanel td,#cityPanel th{' +
    'overflow-wrap:anywhere;word-break:break-word}');
  expect(css).toContain('#v372HqDir{flex:1 1 100%;max-width:100%');
  expect(css).toContain('.v372HqChip,#v372HqTop{min-height:44px;max-width:100%');
  expect(css).toContain('@media (prefers-reduced-motion: reduce)');
  expect(css).not.toMatch(/(^|[;{])width:\s*(1[3-9]\d\d|[2-9]\d{3,})px/);
  expect(css).not.toMatch(/(^|[;{])width:\s*100vw/);
});
test('选择器在 twin 源码真实存在（本版新名除外，集成组挂载）', () => {
  const css = runInContext('V372_CSS', load(null).ctx);
  const files = ['ui-deep-v360.js', 'ui-deep-v362.js', 'ui-deep-v364.js',
    'ui-deep-v368.js', 'ui-deep-v369.js', 'ui-deep-v370.js',
    'ui-deep-v371.js', 'pop-ops.js'];
  let corpus = files.map(f => fs.readFileSync(path.join(SB, f), 'utf8')).join('\n');
  const cityreal = path.resolve(SB, '..', '..', 'twin-repo', 'cityreal.js');
  if (fs.existsSync(cityreal)) corpus += fs.readFileSync(cityreal, 'utf8');
  const mlcss = path.join(SB, 'node_modules', 'maplibre-gl', 'dist', 'maplibre-gl.css');
  if (fs.existsSync(mlcss)) corpus += fs.readFileSync(mlcss, 'utf8');
  const fresh = new Set(['v372HqDir', 'v372HqBadge', 'v372HqChip',
    'v372HqTop', 'hqsplit370Bar']);
  const sels = new Set();
  for (const m of css.matchAll(/([#.])([A-Za-z][A-Za-z0-9_-]*)/g)) {
    if (!fresh.has(m[2]) && !/^[0-9A-Fa-f]{6}$/.test(m[2])) sels.add(m[1] + m[2]);
  }
  expect(sels.size).toBeGreaterThan(15);
  for (const s of sels) expect(corpus.includes(s.slice(1)), s).toBe(true);
});
test('顶栏下旧空带清除：旧城市条收起、区县胶囊浮成深玻璃小条', () => {
  const css = runInContext('V372_CSS', load(null).ctx);
  expect(css).toContain('#crCitySw{display:none!important}');
  expect(css).toContain('#crDistSw{position:absolute!important;top:66px;left:110px');
  expect(css).toContain('width:max-content;max-width:calc(100vw - 440px)');
  expect(css).toContain('border-radius:999px');
  expect(css).not.toContain('#crDistSw{background:#141A21');
});
