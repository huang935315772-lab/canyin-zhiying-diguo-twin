/* v2.74 界面手感：弹窗入场动效 · Esc 关窗 · 键盘小卡（immersion-ui.js）。
 * 纯视觉与按键层：锁四件事——样式注入一次且含弹窗入场/小卡/减少动态
 * 兜底；左导航末尾有「快捷键」小钮且只添一颗；? 开收小卡、Esc 先关
 * 小卡再关弹窗（走遮罩点击原路）且不误关底下页面；打字与组合键不抢。
 * 不落存档键、新增文案无架构词；经营数字零变化由 legacy 组守。 */
import { test, expect } from 'vitest';
import { createContext, runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const SRC = fs.readFileSync(
  path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', 'immersion-ui.js'), 'utf8');
const BLOCK = SRC.slice(SRC.indexOf('/* ---------- v2.74 界面手感'),
  SRC.indexOf('/* ---------- v2.73 界面手感'));

function fakeEl(tag) {
  const el = {
    tagName: (tag || 'div').toUpperCase(), id: '', className: '', title: '',
    textContent: '', innerHTML: '', style: {}, children: [], parentNode: null,
    offsetWidth: 10, clicks: 0, _cls: new Set(), _listeners: {},
    appendChild(c) { c.parentNode = el; el.children.push(c); return c; },
    removeChild(c) { el.children = el.children.filter(x => x !== c); c.parentNode = null; return c; },
    remove() { if (el.parentNode) el.parentNode.removeChild(el); },
    click() { el.clicks++; (el._listeners.click || []).forEach(f => f({ target: el })); },
    querySelector(sel) {
      const cls = sel.replace(/^\./, '');
      return el.children.find(c => (c.className || '').split(/\s+/).includes(cls)) || null;
    },
    addEventListener(type, fn) { (el._listeners[type] = el._listeners[type] || []).push(fn); },
    removeEventListener() {},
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
  const head = fakeEl('head'), body = fakeEl('body'), rail = fakeEl('nav');
  rail.id = 'rail';
  const byId = { rail };
  const keyHandlers = [];
  let overlay = null;
  const findById = id => byId[id]
    || head.children.find(c => c.id === id)
    || body.children.find(c => c.id === id)
    || rail.children.find(c => c.id === id) || null;
  const document = {
    readyState: 'complete', head, body, documentElement: fakeEl('html'),
    createElement: t => fakeEl(t),
    getElementById: findById,
    querySelector: sel => (sel === '.imm-overlay' ? overlay : null),
    querySelectorAll: () => [],
    addEventListener(type, fn, capture) { if (type === 'keydown') keyHandlers.push({ fn, capture }); },
    removeEventListener() {},
  };
  class FakeMO { observe() {} disconnect() {} }
  const ctx = {
    console, document, MutationObserver: FakeMO,
    setTimeout, clearTimeout, setInterval: () => 0, clearInterval: () => {},
  };
  ctx.window = ctx;
  createContext(ctx);
  runInContext(SRC, ctx, { filename: 'immersion-ui.js' });
  return { ctx, head, body, rail, keyHandlers, setOverlay: ov => { overlay = ov; }, findById };
}
const ev = (g, code) => runInContext(code, g.ctx);
const key = (g, e) => {
  if (!e.target) e.target = { tagName: 'BODY' };
  e.preventDefault = function () { this._pd = true; };
  e.stopPropagation = function () { this._sp = true; };
  return ev(g, 'uiKeysOnKey')(e);
};

test('样式只注入一次：弹窗入场/小卡/金色/减少动态兜底齐全', () => {
  const g = load();
  const styles = g.head.children.filter(c => c.id === 'uiKeysStyle');
  expect(styles.length).toBe(1);
  const css = styles[0].textContent;
  expect(css).toContain('@keyframes uiOverlayIn');
  expect(css).toContain('@keyframes uiDialogIn');
  expect(css).toContain('.imm-overlay{animation:uiOverlayIn');
  expect(css).toContain('.imm-dialog{animation:uiDialogIn');
  expect(css).toContain('#uiKeysHelp');
  expect(css).toContain('rgba(245,200,107'); // 深蓝金不变
  expect(css).toContain('@media (prefers-reduced-motion:reduce)');
  expect(css).toContain('.imm-overlay,.imm-dialog,#uiKeysHelp,.uiKeysCard{animation:none}');
  expect(ev(g, 'uiInstallKeys()')).toBe(false); // 重复调用不重复注入
  expect(g.head.children.filter(c => c.id === 'uiKeysStyle').length).toBe(1);
});

test('左导航末尾添一颗快捷键小钮：文案/提示在，点它开收小卡', () => {
  const g = load();
  const chips = g.rail.children.filter(c => c.id === 'uiKeysChip');
  expect(chips.length).toBe(1);
  expect(chips[0].className).toBe('uiKeysChip');
  expect(chips[0].innerHTML).toContain('快捷键');
  expect(chips[0].title).toBe('键盘快捷键（按 ? 打开）');
  chips[0].click();
  expect(g.findById('uiKeysHelp')).not.toBe(null);
  chips[0].click();
  expect(g.findById('uiKeysHelp')).toBe(null);
  // 捕获阶段挂 keydown，Esc 才能先于底下页面处理
  expect(g.keyHandlers.some(h => h.capture === true)).toBe(true);
});

test('键盘小卡内容：已有键位写全，不编新键位', () => {
  const g = load();
  const html = ev(g, 'uiKeysHelpHtml()');
  for (const s of ['键盘小卡', '空格', '暂停 / 继续', '1 / 2 / 3',
    '一倍速 / 两倍速 / 四倍速', 'M', '回到地图', 'Esc', '关掉眼前的窗口',
    '?', '打开或收起这张小卡', '知道了']) {
    expect(html, s).toContain(s);
  }
  expect(ev(g, 'UI_KEYS_ROWS.length')).toBe(6);
});

test('? 开收小卡不叠张；点遮罩与「知道了」都能收', () => {
  const g = load();
  expect(key(g, { key: '?' })).toBe('help-open');
  const help = g.findById('uiKeysHelp');
  expect(help).not.toBe(null);
  expect(help.innerHTML).toContain('uiKeysCard');
  expect(ev(g, 'uiToggleKeysHelp(true)')).toBe('help-open'); // 已开不叠第二张
  expect(g.body.children.filter(c => c.id === 'uiKeysHelp').length).toBe(1);
  help.click(); // 点遮罩收起
  expect(g.findById('uiKeysHelp')).toBe(null);
  expect(key(g, { key: '?' })).toBe('help-open');
  const help2 = g.findById('uiKeysHelp');
  (help2._listeners.click || []).forEach(f => f({ target: { className: 'uiKeysOk' } }));
  expect(g.findById('uiKeysHelp')).toBe(null);
  expect(key(g, { key: '?' })).toBe('help-open');
  expect(key(g, { key: '?' })).toBe('help-close');
});

test('Esc 分层关窗：先小卡、再弹窗走遮罩点击原路、没窗不拦', () => {
  const g = load();
  const ov = fakeEl('div'); ov.className = 'imm-overlay';
  g.setOverlay(ov);
  key(g, { key: '?' }); // 小卡开着，弹窗也在
  const e1 = { key: 'Escape' };
  expect(key(g, e1)).toBe('help-close');
  expect(e1._sp).toBe(true); // 拦下这一按，底下页面不跟着关
  expect(ov.clicks).toBe(0); // 弹窗没被误关
  const e2 = { key: 'Escape' };
  expect(key(g, e2)).toBe('dialog-close');
  expect(e2._sp).toBe(true);
  expect(ov.clicks).toBe(1); // 走遮罩点击：不让关的弹窗口径不变
  g.setOverlay(null);
  const e3 = { key: 'Escape' };
  expect(key(g, e3)).toBe(null); // 没窗时不拦，交给原有处理
  expect(e3._sp).toBeUndefined();
});

test('打字与组合键不抢键，其它键不理', () => {
  const g = load();
  for (const tagName of ['INPUT', 'TEXTAREA', 'SELECT']) {
    expect(key(g, { key: '?', target: { tagName } })).toBe(null);
    expect(key(g, { key: 'Escape', target: { tagName } })).toBe(null);
  }
  expect(key(g, { key: '?', target: { tagName: 'DIV', isContentEditable: true } })).toBe(null);
  expect(key(g, { key: '?', ctrlKey: true })).toBe(null);
  expect(key(g, { key: '?', metaKey: true })).toBe(null);
  expect(key(g, { key: 'a' })).toBe(null);
  expect(key(g, { key: '1' })).toBe(null); // 数字键仍归速度，不抢
  expect(g.findById('uiKeysHelp')).toBe(null);
});

test('不落键、不动既有入口、新增文案无架构词', () => {
  const g = load();
  expect(ev(g, 'IMMERSION_UI_READY')).toBe(true);
  expect(ev(g, 'typeof immOpenQueue')).toBe('function');
  expect(ev(g, 'typeof uiInstallPolish')).toBe('function'); // v2.73 手感照常
  expect(BLOCK.length).toBeGreaterThan(1000);
  expect(BLOCK).not.toMatch(/localStorage|sessionStorage/);
  expect(BLOCK).not.toMatch(/data-[a-z]/);
  for (const w of ['三层架构', 'GOAP', 'Utility AI', '决策引擎', '规则引擎', '状态机', 'LLM',
    '内部模型', '模型口径', '指挥中心', '工作台皮肤', '还没接上', '未接入']) {
    expect(BLOCK, w).not.toContain(w);
  }
});
