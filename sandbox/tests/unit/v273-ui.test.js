/* v2.73 界面手感：按压反馈 · 待办角标 · 数字变化（immersion-ui.js 末尾）。
 * 纯视觉层：锁三件事——样式注入一次且含按压/角标/数字动效与减少动态
 * 兜底；待办为零收角标、有新待办铃铛同步挂数并跳一下；营收数字变化
 * 闪金光且限频。另锁不新增 data-* 绑定、不动既有入口、新增文案无
 * 架构词。经营数字不在本文件范围（默认开局零变化由 legacy 组守）。 */
import { test, expect } from 'vitest';
import { createContext, runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const SRC = fs.readFileSync(
  path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', 'immersion-ui.js'), 'utf8');
const BLOCK = SRC.slice(SRC.indexOf('/* ---------- v2.73 界面手感'));

function fakeEl(tag) {
  const el = {
    tagName: (tag || 'div').toUpperCase(), id: '', className: '', title: '',
    textContent: '', style: {}, children: [], offsetWidth: 10,
    _cls: new Set(),
    appendChild(c) { el.children.push(c); return c; },
    querySelector(sel) {
      const cls = sel.replace(/^\./, '');
      return el.children.find(c => (c.className || '').split(/\s+/).includes(cls)) || null;
    },
    addEventListener() {}, removeEventListener() {},
    setAttribute() {}, getAttribute() { return null; },
  };
  el.classList = {
    add(...cs) { cs.forEach(c => el._cls.add(c)); },
    remove(...cs) { cs.forEach(c => el._cls.delete(c)); },
    contains(c) { return el._cls.has(c); },
    toggle() {},
  };
  return el;
}

function load() {
  const byId = {};
  ['bkTodoBadge', 'evBadge', 'immBell', 'bkRev', 'bkOrd', 'bkFlow', 'cpOurRev']
    .forEach(id => { byId[id] = fakeEl(id === 'immBell' ? 'button' : 'span'); byId[id].id = id; });
  byId.bkTodoBadge.textContent = '0';
  byId.evBadge.textContent = '2';
  byId.bkRev.textContent = '¥97,186';
  byId.bkOrd.textContent = '8.1';
  byId.bkFlow.textContent = '24.3';
  byId.cpOurRev.textContent = '¥7,161';
  const head = fakeEl('head');
  const observers = [];
  class FakeMO {
    constructor(cb) { this.cb = cb; observers.push(this); }
    observe(el) { this.el = el; }
    disconnect() {}
  }
  const document = {
    readyState: 'complete', head, documentElement: fakeEl('html'), body: fakeEl('body'),
    createElement: t => fakeEl(t),
    getElementById: id => byId[id] || head.children.find(c => c.id === id) || null,
    querySelector: () => null, querySelectorAll: () => [],
    addEventListener() {}, removeEventListener() {},
  };
  const ctx = {
    console, document, MutationObserver: FakeMO,
    setTimeout, clearTimeout, setInterval: () => 0, clearInterval: () => {},
  };
  ctx.window = ctx;
  createContext(ctx);
  runInContext(SRC, ctx, { filename: 'immersion-ui.js' });
  const fire = el => observers.filter(o => o.el === el).forEach(o => o.cb());
  return { ctx, byId, head, fire };
}
const ev = (g, code) => runInContext(code, g.ctx);

test('样式只注入一次：按压回弹/卡片抬起/角标跳/数字闪/减少动态兜底齐全', () => {
  const g = load();
  const styles = g.head.children.filter(c => c.id === 'uiPolishStyle');
  expect(styles.length).toBe(1);
  const css = styles[0].textContent;
  expect(css).toContain('button:active:not(:disabled)');
  expect(css).toContain('scale(.98)');
  expect(css).toContain('#rail button:hover');
  expect(css).toContain('.bcard:hover');
  expect(css).toContain('@keyframes uiBadgePop');
  expect(css).toContain('@keyframes uiNumUp');
  expect(css).toContain('@keyframes uiNumDown');
  expect(css).toContain('prefers-reduced-motion');
  expect(css).toContain('rgba(245,200,107'); // 金色不变
  expect(ev(g, 'uiInstallPolish()')).toBe(false); // 重复调用不重复注入
  expect(g.head.children.filter(c => c.id === 'uiPolishStyle').length).toBe(1);
});

test('待办角标：为零收起，有新待办铃铛同步挂数并跳一下，归零再收起', () => {
  const g = load();
  const { bkTodoBadge: todo, evBadge, immBell: bell } = g.byId;
  expect(todo.style.display).toBe('none'); // 开局 0 件不挂红角标
  expect(evBadge.style.display).toBe(''); // 城市事件 2 件照常挂
  expect(bell.title).toBe('待办');
  expect(bell.querySelector('.uiBellBadge')).toBe(null);

  todo.textContent = '3'; g.fire(todo);
  expect(todo.style.display).toBe('');
  expect(todo.classList.contains('ui-badge-pop')).toBe(true);
  const tag = bell.querySelector('.uiBellBadge');
  expect(tag).not.toBe(null);
  expect(tag.textContent).toBe('3');
  expect(tag.style.display).toBe('');
  expect(bell.title).toBe('待办 3 件');

  todo.textContent = '3'; g.fire(todo); // 同数重渲染不误报
  expect(bell.title).toBe('待办 3 件');

  todo.textContent = '0'; g.fire(todo);
  expect(todo.style.display).toBe('none');
  expect(tag.style.display).toBe('none');
  expect(bell.title).toBe('待办');

  evBadge.textContent = '0'; g.fire(evBadge);
  expect(evBadge.style.display).toBe('none');
});

test('角标与数字取值口径：零/读不出收起，99+ 封顶，金额小数可读', () => {
  const g = load();
  expect(ev(g, "uiBadgeState('0')")).toEqual({ show: false, count: 0, label: '' });
  expect(ev(g, "uiBadgeState('')")).toEqual({ show: false, count: 0, label: '' });
  expect(ev(g, "uiBadgeState('暂无')")).toEqual({ show: false, count: 0, label: '' });
  expect(ev(g, "uiBadgeState('120')")).toEqual({ show: true, count: 120, label: '99+' });
  expect(ev(g, "uiParseNum('¥97,186')")).toBe(97186);
  expect(ev(g, "uiParseNum('8.1')")).toBe(8.1);
  expect(ev(g, "uiParseNum('0.018%')")).toBe(0.018);
  expect(ev(g, "uiParseNum('暂无')")).toBe(null);
});

test('数字变化闪一下：涨闪金、跌闪红、2.5 秒内不连闪', () => {
  const g = load();
  const rev = g.byId.bkRev;
  rev.textContent = '¥98,000'; g.fire(rev);
  expect(rev.classList.contains('ui-num-up')).toBe(true);
  rev.textContent = '¥90,000'; g.fire(rev); // 限频内不连闪，方向类不换
  expect(rev.classList.contains('ui-num-down')).toBe(false);
  expect(rev.classList.contains('ui-num-up')).toBe(true);
});

test('不破坏既有结构：入口照常、无新 data-*、新增文案无架构词', () => {
  const g = load();
  expect(ev(g, 'IMMERSION_UI_READY')).toBe(true);
  expect(ev(g, 'typeof immStoreOpsClick')).toBe('function');
  expect(ev(g, 'typeof immOpenQueue')).toBe('function');
  expect(BLOCK.length).toBeGreaterThan(1000);
  expect(BLOCK).not.toMatch(/data-[a-z]/);
  expect(BLOCK).not.toMatch(/onclick|addEventListener\('click'/);
  for (const w of ['三层架构', 'GOAP', 'Utility AI', '决策引擎', '规则引擎', '状态机', 'LLM',
    '内部模型', '模型口径', '指挥中心', '工作台皮肤', '还没接上', '未接入']) {
    expect(BLOCK, w).not.toContain(w);
  }
});
