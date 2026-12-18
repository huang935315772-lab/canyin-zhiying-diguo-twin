/* twin v3.77 · 深查修复 UI 组：粘性栈瘦身、目录展开、
 * 新卡归组置顶、地图避让降级、标签口径、倍率老板化 */
import { test, expect } from 'vitest';
import { createContext, runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const UI_SRC = fs.readFileSync(path.join(SB, 'ui-deep-v377.js'), 'utf8');

function fakeEl(tag) {
  const el = { tagName: (tag || 'div').toUpperCase(), id: '',
    className: '', textContent: '', children: [], style: {},
    attrs: {}, listeners: {}, parentNode: null, dataset: {},
    appendChild(c) { c.parentNode = el; el.children.push(c); return c; },
    insertBefore(c, ref) {
      const i = ref ? el.children.indexOf(ref) : -1;
      if (c.parentNode) {
        const j = c.parentNode.children.indexOf(c);
        if (j >= 0) c.parentNode.children.splice(j, 1);
      }
      if (i >= 0) el.children.splice(i, 0, c); else el.children.push(c);
      c.parentNode = el; return c;
    },
    setAttribute(k, v) { el.attrs[k] = v; },
    getAttribute(k) { return k in el.attrs ? el.attrs[k] : null; },
    addEventListener(t, fn) {
      (el.listeners[t] = el.listeners[t] || []).push(fn);
    },
    fire(t, ev) {
      (el.listeners[t] || []).slice().forEach(fn => fn(ev || {}));
    },
    querySelector(sel) {
      const walk = node => {
        for (const c of node.children) {
          if (sel[0] === '#' && c.id === sel.slice(1)) return c;
          if (sel[0] === '.' &&
              String(c.className).split(' ').includes(sel.slice(1))) {
            return c;
          }
          const hit = walk(c); if (hit) return hit;
        }
        return null;
      };
      return walk(el);
    },
  };
  Object.defineProperty(el, 'nextSibling', {
    get: () => {
      if (!el.parentNode) return null;
      const sibs = el.parentNode.children;
      return sibs[sibs.indexOf(el) + 1] || null;
    },
  });
  Object.defineProperty(el, 'firstChild',
    { get: () => el.children[0] || null });
  return el;
}
function load(extra) {
  const head = fakeEl('head'), timers = [], byId = {};
  const document = { head, createElement: t => fakeEl(t),
    getElementById: id => byId[id] ||
      head.children.find(c => c.id === id) || null,
    querySelectorAll: () => [] };
  const ctx = { console, document,
    setInterval: (fn, ms) => { timers.push([fn, ms]); return timers.length; },
    setTimeout: () => 1, Date };
  ctx.window = ctx; createContext(ctx);
  if (extra) extra(ctx, byId, document);
  runInContext(UI_SRC, ctx, { filename: 'ui-deep-v377.js' });
  return { ctx, head, timers, byId, document };
}
const ev = (g, code) => runInContext(code, g.ctx);

test('首行标记、自执行幂等、显式挂载同口、巡检一个', () => {
  expect(UI_SRC.split('\n')[0]).toBe(
    '/* ================= 深查修复与零重叠 v3.77（sandbox/ui-deep-v377.js） =================');
  expect(UI_SRC).toContain('排在 ui-deep-v376.js 之后');
  const g = load();
  expect(g.head.children.filter(c => c.id === 'v377-style').length).toBe(1);
  expect(ev(g, 'ui377Mount()')).toBe(true);
  expect(g.head.children.length).toBe(1);
  expect(g.timers.length).toBe(1);
  expect(g.timers[0][1]).toBe(1500);
});

test('粘性栈瘦身一行不透明、展开才露目录找卡常看', () => {
  const g = load();
  const css = ev(g, 'V377_CSS');
  for (const frag of [
    '#v365Dir{position:static!important;flex-wrap:nowrap!important',
    'background:#0D1E36!important',
    '#hqsplit370Bar{position:sticky;top:-14px;z-index:9;' +
      'max-height:66px;overflow:hidden;background:#0D1E36!important',
    '#hqsplit370Bar.v377Open{max-height:min(72dvh,720px)',
    '#hqsplit370Bar:not(.v377Open) #v372HqDir',
    'display:none!important}',
    '#hqsplit370Bar>div:first-child{display:flex!important;' +
      'flex-wrap:nowrap!important;overflow-x:auto',
    '#v377DirToggle{flex:0 0 auto;min-height:44px',
    '#sheetBody>*{scroll-margin-top:76px}',
  ]) expect(css).toContain(frag);
  expect(css).not.toContain('width:100vw');
  expect(css).not.toContain('transform:scale');
});

test('展开钮摆进分组条一行里，点开收起都说清', () => {
  let bar, inner;
  const g = load((ctx, byId) => {
    bar = fakeEl('div'); bar.id = 'hqsplit370Bar';
    inner = fakeEl('div'); bar.appendChild(inner);
    byId.hqsplit370Bar = bar;
  });
  const btn = inner.children.find(c => c.id === 'v377DirToggle');
  expect(btn).toBeTruthy();
  expect(btn.textContent).toBe('找卡与目录 ▾');
  expect(btn.getAttribute('aria-expanded')).toBe('false');
  btn.fire('click');
  expect(bar.className).toContain('v377Open');
  expect(btn.textContent).toBe('收起目录 ▴');
  expect(btn.getAttribute('aria-expanded')).toBe('true');
  btn.fire('click');
  expect(bar.className).not.toContain('v377Open');
  expect(ev(g, 'v377Guard()')).toBe(false); /* 不摆第二颗 */
  expect(inner.children.filter(c => c.id === 'v377DirToggle').length)
    .toBe(1);
});

test('目录展开：小目录上限放开，不再只摆 24 张', () => {
  const g = load(ctx => { ctx._V372_DIR_MAX = 24; });
  expect(ev(g, '_V372_DIR_MAX')).toBe(200);
});

test('新卡归组：认卡号头与卡名，认不出不硬塞', () => {
  const g = load();
  const cls = (id, t) => ev(g,
    `v377Classify(${JSON.stringify(id)},${JSON.stringify(t)})`);
  expect(cls('tax377Box', '申报对账')).toBe('fin');
  expect(cls('dish377Box', '哪道菜最不挣钱')).toBe('ops');
  expect(cls('org377Box', '接班人够不够')).toBe('people');
  expect(cls('reg377Box', '监管巡查')).toBe('reg');
  expect(cls('family377Box', '一起过日子')).toBe('life');
  expect(cls('mystery377Box', '天外来客')).toBe('');
  expect(cls('', '门店排队太长')).toBe('ops');
  expect(cls(null, null)).toBe('');
});

test('新卡置顶并登记归摊，只摆一次', () => {
  let body, bar, card, old;
  const g = load((ctx, byId, document) => {
    body = fakeEl('div'); body.id = 'sheetBody';
    bar = fakeEl('div'); bar.id = 'hqsplit370Bar';
    bar.appendChild(fakeEl('div'));
    old = fakeEl('div'); old.id = 'oldBox';
    card = fakeEl('div'); card.id = 'dish377Box';
    const h = fakeEl('h4'); h.textContent = '哪道菜最不挣钱';
    card.appendChild(h);
    card.querySelector = sel => sel === 'h4' ? h : null;
    [bar, old, card].forEach(c => body.appendChild(c));
    byId.sheetBody = body; byId.hqsplit370Bar = bar;
    ctx._hqsplit370Known = {};
    document.querySelectorAll = sel =>
      sel.includes('377Box') ? [card] : [];
  });
  expect(body.children.map(c => c.id)).toEqual(
    ['hqsplit370Bar', 'dish377Box', 'oldBox']);
  expect(card.style.order).toBe('-10');
  expect(ev(g, '_hqsplit370Known.dish377')).toBe('ops');
  ev(g, 'v377Guard()');
  expect(body.children.map(c => c.id)).toEqual(
    ['hqsplit370Bar', 'dish377Box', 'oldBox']);
});

test('地图加载避让右下不接点击，超时缩牌说清先看哪儿', () => {
  const g = load();
  const css = ev(g, 'V377_CSS');
  expect(css).toContain('#crLoad{pointer-events:none!important}');
  expect(css).toContain('right:14px;bottom:64px');
  expect(css).toContain('#crLoad.v377Slow .cr-load-bar{display:none}');
  expect(ev(g, 'v377LoadSlowText(11999)')).toBe('');
  expect(ev(g, 'v377LoadSlowText(12000)')).toContain('先看右边城市总览');
  let loadEl, sub;
  const g2 = load((ctx, byId) => {
    loadEl = fakeEl('div'); loadEl.id = 'crLoad';
    const head = fakeEl('div'); head.className = 'cr-load-t';
    sub = fakeEl('div'); sub.className = 'cr-load-s';
    loadEl.appendChild(head); loadEl.appendChild(sub);
    byId.crLoad = loadEl;
  });
  expect(ev(g2, '_v377MapLoad(100000)')).toBe(false);
  expect(ev(g2, '_v377MapLoad(111999)')).toBe(false);
  expect(ev(g2, '_v377MapLoad(112000)')).toBe(true);
  expect(loadEl.className).toContain('v377Slow');
  expect(sub.textContent).toContain('照常管店');
});

test('1280 左栏去遮罩、顶栏省略、抽屉底留空、设置双列', () => {
  const g = load();
  const css = ev(g, 'V377_CSS');
  for (const frag of [
    'mask-image:none!important',
    '#rail button{flex:0 0 auto;min-width:0;max-width:100%',
    '@media (min-width:961px) and (max-width:1280px)',
    '#rail{width:84px;min-width:84px}',
    '#top .tstat .l,#top .tstat .v{' +
      'display:block;max-width:100%;white-space:nowrap;' +
      'overflow:hidden;text-overflow:ellipsis}',
    '#sheetBody{padding-bottom:52px!important;' +
      'scroll-padding-bottom:52px}',
    '#sheetBody.v377Settings{display:grid;' +
      'grid-template-columns:minmax(0,1fr) minmax(0,1fr)',
    '#sheetBody [id$="377Box"]:empty{display:none!important',
  ]) expect(css).toContain(frag);
  for (const w of ['max-width:1280px', 'max-width:1440px',
    'max-width:1920px']) expect(css).toContain(w);
});

test('启动屏右侧不透明不糊字，倍率话老板化', () => {
  const g = load();
  const css = ev(g, 'V377_CSS');
  expect(css).toContain(
    'body #twin-start-screen .ss-phase-dock{' +
    'background:#0A1830!important;backdrop-filter:none!important');
  expect(css).toContain('body #twin-start-screen .ss-foot');
  const lab = t => ev(g, `v377SpeedLabel(${JSON.stringify(t)})`);
  expect(lab('⏸')).toBe('先停一停');
  expect(lab('1×')).toBe('正常过 · 1×');
  expect(lab('2×')).toBe('加快过 · 2×');
  expect(lab('4×')).toBe('飞快过 · 4×');
  expect(lab('正常过 · 1×')).toBe('正常过 · 1×');
  expect(lab('别的')).toBe('别的');
});

test('口径：累计含今日不小于今日，读不到不编', () => {
  const g = load();
  const cum = (a, b, c) => ev(g, `v377CumYuan(${a},${b},${c})`);
  expect(cum(100000, 6369, 0)).toBe(7369); /* 账上 1000 元 + 今日 */
  expect(cum(0, 6369, 22000)).toBe(28369);
  expect(cum(0, 6369, 0)).toBe(6369);
  expect(cum(0, 0, 0)).toBeNull();
  expect(cum(-5, -1, 0)).toBeNull();
  const money = v => ev(g, `v377MoneyWan(${v})`);
  expect(money(10000)).toBe('¥1 万');
  expect(money(12860000)).toBe('¥1286 万');
  expect(money(6369)).toBe('¥6,369');
  expect(money(-25000)).toBe('-¥2.5 万');
});

test('损益符号只留一个，没营收占比写 —，净变化 +0 说清', () => {
  const g = load();
  const fix = s => ev(g, `v377FixSignText(${JSON.stringify(s)})`);
  expect(fix('净利润 +-¥1,789')).toBe('净利润 -¥1,789');
  expect(fix('其他运营 ¥-1,789')).toBe('其他运营 -¥1,789');
  expect(fix('净利率 0%')).toBe('净利率 —');
  expect(fix('占全市份额 0%')).toBe('占全市份额 —');
  expect(fix('接管以来净变化 +0 家')).toBe('接管以来净变化 0 家（没增没减）');
  expect(fix('今日营收 ¥6,369')).toBe('今日营收 ¥6,369');
  expect(fix('净利率 12.5%')).toBe('净利率 12.5%');
});

test('纯显示不落存档，界面话只说游戏世界的事', () => {
  expect(UI_SRC).not.toContain('localStorage');
  expect(UI_SRC).not.toContain('sessionStorage');
  expect(UI_SRC).not.toContain('setItem');
  const visible = UI_SRC.replace(/\/\*[\s\S]*?\*\//g, '');
  for (const banned of ['引擎', '模型', '状态机', 'LLM', '工作台',
    '皮肤', '口径', '架构', '挂载区', '巡检', '自执行',
    ]) {
    expect(visible).not.toContain(banned);
  }
});
