/* v2.78 界面手感：长页回到页首（immersion-ui.js）。
 * 锁六件事——样式与浮钮只注入一次、深蓝金/减少动态兜底齐全；
 * 长页翻过一段浮钮出现并标读到几成，翻回上段自己收；
 * 短清单不挂浮钮；点浮钮滑回开头（减少动态一步回顶）且收起；
 * 页面关掉后浮钮跟着收、不留在地图上；不抢键、不落存档键、
 * 新增文案无架构词，既有几版手感照常。经营数字零变化由 legacy 组守。 */
import { test, expect } from 'vitest';
import { createContext, runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const SRC = fs.readFileSync(
  path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', 'immersion-ui.js'), 'utf8');
const BLOCK = SRC.slice(SRC.indexOf('/* ---------- v2.78 界面手感'),
  SRC.indexOf('/* ---------- v2.77 界面手感'));

function fakeEl(tag) {
  const el = {
    tagName: (tag || 'div').toUpperCase(), id: '', className: '', title: '',
    textContent: '', innerHTML: '', style: {}, children: [], parentNode: null,
    dataset: {}, attrs: {}, type: '', blurred: false,
    scrollTop: 0, clientHeight: 0, scrollHeight: 0, scrollTos: [],
    _cls: new Set(), _listeners: {},
    appendChild(c) { c.parentNode = el; el.children.push(c); return c; },
    removeChild(c) { el.children = el.children.filter(x => x !== c); c.parentNode = null; return c; },
    remove() { if (el.parentNode) el.parentNode.removeChild(el); },
    click() { el.fire('click', { target: el }); },
    blur() { el.blurred = true; },
    scrollTo(o) { el.scrollTos.push(o); el.scrollTop = o.top; },
    scrollIntoView() {},
    querySelector() { return null; },
    querySelectorAll() { return []; },
    addEventListener(type, fn) { (el._listeners[type] = el._listeners[type] || []).push(fn); },
    removeEventListener() {},
    setAttribute(k, v) { el.attrs[k] = v; },
    getAttribute(k) { return el.attrs[k] != null ? el.attrs[k] : null; },
    removeAttribute(k) { delete el.attrs[k]; },
    fire(type, e) { (el._listeners[type] || []).forEach(f => f(e || { target: el })); },
  };
  el.classList = {
    add(...cs) { cs.forEach(c => el._cls.add(c)); },
    remove(...cs) { cs.forEach(c => el._cls.delete(c)); },
    contains(c) { return el._cls.has(c); },
    toggle() {},
  };
  return el;
}

function load(reduced) {
  const head = fakeEl('head'), body = fakeEl('body'), rail = fakeEl('nav');
  rail.id = 'rail';
  const queueHost = fakeEl('div'); queueHost.id = 'immQueueHost';
  const sheetBody = fakeEl('div'); sheetBody.id = 'sheetBody';
  sheetBody.clientHeight = 600; sheetBody.scrollHeight = 2600; // 长页
  body.appendChild(sheetBody);
  const byId = { rail, immQueueHost: queueHost, sheetBody };
  const handlers = [];
  const findById = id => byId[id]
    || head.children.find(c => c.id === id)
    || body.children.find(c => c.id === id)
    || rail.children.find(c => c.id === id) || null;
  const document = {
    readyState: 'complete', head, body, documentElement: fakeEl('html'),
    activeElement: null, scrollingElement: null,
    createElement: t => fakeEl(t),
    getElementById: findById,
    querySelector: () => null,
    querySelectorAll: () => [],
    contains(el) { let n = el; while (n) { if (n === body) return true; n = n.parentNode; } return false; },
    addEventListener(type, fn, capture) { handlers.push({ type, fn, capture }); },
    removeEventListener() {},
  };
  class FakeMO { observe() {} disconnect() {} }
  const ctx = {
    console, document, MutationObserver: FakeMO,
    setTimeout, clearTimeout, setInterval: () => 0, clearInterval: () => {},
    matchMedia: q => ({ matches: !!reduced, media: q }),
  };
  ctx.window = ctx;
  createContext(ctx);
  runInContext(SRC, ctx, { filename: 'immersion-ui.js' });
  return { ctx, head, body, sheetBody, handlers, findById };
}
const ev = (g, code) => runInContext(code, g.ctx);
const btn = g => g.body.children.find(c => c.id === 'uiBackTop');
const shown = g => btn(g).classList.contains('ui-top-show');
const scroll = (g, el, top) => {
  el.scrollTop = top;
  return ev(g, 'uiBackTopOnScroll')({ target: el });
};

test('样式与浮钮只注入一次：深蓝金/减少动态兜底齐全，滚动走捕获', () => {
  const g = load();
  const styles = g.head.children.filter(c => c.id === 'uiBackTopStyle');
  expect(styles.length).toBe(1);
  const css = styles[0].textContent;
  expect(css).toContain('background:rgba(10,24,44,.94)');
  expect(css).toContain('border:1px solid rgba(245,200,107,.55)');
  expect(css).toContain('#uiBackTop.ui-top-show{opacity:1;visibility:visible');
  expect(css).toContain('visibility:hidden'); // 收起时不占键盘次序
  expect(css).toContain('@media (prefers-reduced-motion:reduce){#uiBackTop{transition:none;transform:none}}');
  expect(g.body.children.filter(c => c.id === 'uiBackTop').length).toBe(1);
  expect(btn(g).type).toBe('button');
  expect(btn(g).textContent).toBe('↑ 回到页首');
  expect(btn(g).title).toBe('回到这一页的开头');
  expect(shown(g)).toBe(false); // 没翻页不露面
  expect(ev(g, 'uiInstallBackTop()')).toBe(false); // 重复调用不重复注入
  expect(g.head.children.filter(c => c.id === 'uiBackTopStyle').length).toBe(1);
  expect(g.body.children.filter(c => c.id === 'uiBackTop').length).toBe(1);
  expect(g.handlers.some(h => h.type === 'scroll' && h.capture === true)).toBe(true);
});

test('长页翻过一段浮钮出现并标几成，继续翻百分比跟着走，翻回上段自己收', () => {
  const g = load();
  expect(scroll(g, g.sheetBody, 300)).toBe(null); // 还没翻过门槛
  expect(shown(g)).toBe(false);
  expect(scroll(g, g.sheetBody, 1000)).toBe('top-show');
  expect(shown(g)).toBe(true);
  expect(btn(g).textContent).toBe('↑ 回到页首 · 50%'); // 能翻 2000，读到 1000
  expect(scroll(g, g.sheetBody, 2000)).toBe(null); // 已露面，只更新字
  expect(btn(g).textContent).toBe('↑ 回到页首 · 100%');
  expect(scroll(g, g.sheetBody, 99999)).toBe(null);
  expect(btn(g).textContent).toBe('↑ 回到页首 · 100%'); // 封顶不超
  expect(scroll(g, g.sheetBody, 100)).toBe('top-hide');
  expect(shown(g)).toBe(false);
});

test('短清单与小表不挂浮钮，别的滚动区翻回顶不误收', () => {
  const g = load();
  const list = fakeEl('div'); // 小窗清单：矮
  list.clientHeight = 200; list.scrollHeight = 2000;
  g.body.appendChild(list);
  expect(scroll(g, list, 1500)).toBe(null);
  expect(shown(g)).toBe(false);
  const shortPage = fakeEl('div'); // 够高但内容只长一点
  shortPage.clientHeight = 600; shortPage.scrollHeight = 900;
  g.body.appendChild(shortPage);
  expect(scroll(g, shortPage, 300)).toBe(null);
  expect(shown(g)).toBe(false);
  expect(ev(g, 'uiBackTopEligible(null)')).toBe(false);
  expect(ev(g, 'uiBackTopPct(null)')).toBe(0);
  scroll(g, g.sheetBody, 1200);
  expect(shown(g)).toBe(true);
  const other = fakeEl('div');
  other.clientHeight = 600; other.scrollHeight = 2600;
  g.body.appendChild(other);
  expect(scroll(g, other, 0)).toBe(null); // 不是当前页，不误收
  expect(shown(g)).toBe(true);
  expect(scroll(g, other, 1600)).toBe('top-show'); // 换到新翻的页
  expect(btn(g).textContent).toBe('↑ 回到页首 · 80%');
});

test('点浮钮滑回开头并收起、还焦点；没露面时点不动', () => {
  const g = load();
  expect(ev(g, 'uiBackTopGo()')).toBe(null);
  scroll(g, g.sheetBody, 1000);
  btn(g).click();
  expect(g.sheetBody.scrollTos).toEqual([{ top: 0, behavior: 'smooth' }]);
  expect(g.sheetBody.scrollTop).toBe(0);
  expect(shown(g)).toBe(false);
  expect(btn(g).blurred).toBe(true);
});

test('减少动态时一步回顶，不滑', () => {
  const g = load(true);
  scroll(g, g.sheetBody, 1000);
  expect(shown(g)).toBe(true);
  btn(g).click();
  expect(g.sheetBody.scrollTos).toEqual([{ top: 0, behavior: 'auto' }]);
  expect(shown(g)).toBe(false);
});

test('页面关掉后浮钮跟着收：高度归零、页面被摘掉都收，不留在地图上', async () => {
  const g = load();
  scroll(g, g.sheetBody, 1000);
  expect(shown(g)).toBe(true);
  g.sheetBody.clientHeight = 0; // 关页后整页藏起来
  ev(g, 'uiBackTopRecheck()'); // 关页那一按办完后核对
  await new Promise(r => setTimeout(r, 10));
  expect(shown(g)).toBe(false);
  g.sheetBody.clientHeight = 600;
  scroll(g, g.sheetBody, 1000);
  expect(shown(g)).toBe(true);
  g.body.removeChild(g.sheetBody); // 页面被摘掉
  expect(ev(g, 'uiBackTopSync()')).toBe('top-hide');
  expect(shown(g)).toBe(false);
  expect(ev(g, 'uiBackTopGo()')).toBe(null); // 收了就不再回顶
});

test('不抢键、不落键、不动既有入口、新增文案无架构词', () => {
  const g = load();
  expect(g.handlers.filter(h => h.type === 'keydown')
    .every(h => h.fn.name !== 'uiBackTopOnScroll')).toBe(true);
  expect(BLOCK).not.toMatch(/preventDefault|stopPropagation/); // 只看不拦
  expect(ev(g, 'IMMERSION_UI_READY')).toBe(true);
  expect(ev(g, 'typeof uiInstallBusyGuard')).toBe('function'); // v2.77 手感照常
  expect(ev(g, 'typeof uiInstallQuickGo')).toBe('function'); // v2.76 手感照常
  expect(ev(g, 'typeof uiInstallQueueKeys')).toBe('function'); // v2.75 手感照常
  expect(ev(g, 'typeof uiInstallKeys')).toBe('function'); // v2.74 手感照常
  expect(ev(g, 'typeof uiInstallPolish')).toBe('function'); // v2.73 手感照常
  expect(BLOCK.length).toBeGreaterThan(1000);
  expect(BLOCK).not.toMatch(/localStorage|sessionStorage/);
  for (const w of ['三层架构', 'GOAP', 'Utility AI', '决策引擎', '规则引擎', '状态机', 'LLM',
    '内部模型', '模型口径', '指挥中心', '工作台皮肤', '还没接上', '未接入']) {
    expect(BLOCK, w).not.toContain(w);
  }
});
