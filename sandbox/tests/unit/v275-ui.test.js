/* v2.75 界面手感：待办清单键盘选件（immersion-ui.js）。
 * 锁五件事——样式注入一次且含选中行/深蓝金/减少动态兜底；打开清单
 * 选中第一件，↑↓ 绕回、Home/End 直达、回车点中选中行「处理」走原路；
 * 鼠标滑过与点行身跟随选中但不打开；打字/组合键/弹窗与小卡在前/
 * 焦点在按钮上/清单没开时不抢键；不落存档键、新增文案无架构词。
 * 经营数字零变化由 legacy 组守。 */
import { test, expect } from 'vitest';
import { createContext, runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const SRC = fs.readFileSync(
  path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', 'immersion-ui.js'), 'utf8');
const BLOCK = SRC.slice(SRC.indexOf('/* ---------- v2.75 界面手感'),
  SRC.indexOf('/* ---------- v2.74 界面手感'));

function fakeEl(tag) {
  const el = {
    tagName: (tag || 'div').toUpperCase(), id: '', className: '', title: '',
    textContent: '', innerHTML: '', style: {}, children: [], parentNode: null,
    dataset: {}, clicks: 0, scrolls: [], _cls: new Set(), _listeners: {},
    appendChild(c) { c.parentNode = el; el.children.push(c); return c; },
    removeChild(c) { el.children = el.children.filter(x => x !== c); c.parentNode = null; return c; },
    remove() { if (el.parentNode) el.parentNode.removeChild(el); },
    click() { el.clicks++; (el._listeners.click || []).forEach(f => f({ target: el })); },
    scrollIntoView(o) { el.scrolls.push(o); },
    querySelector(sel) {
      if (sel === '[data-imm-qgo]') {
        return el.children.find(c => c.dataset && c.dataset.immQgo != null) || null;
      }
      const cls = sel.replace(/^\./, '');
      return el.children.find(c => (c.className || '').split(/\s+/).includes(cls)) || null;
    },
    querySelectorAll(sel) {
      if (sel === '.imm-qrow') {
        return el.children.filter(c => (c.className || '').split(/\s+/).includes('imm-qrow'));
      }
      return [];
    },
    addEventListener(type, fn) { (el._listeners[type] = el._listeners[type] || []).push(fn); },
    removeEventListener() {},
    setAttribute() {}, getAttribute() { return null; },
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
  const host = fakeEl('div'); host.id = 'immQueueHost';
  const byId = { rail, immQueueHost: host };
  const keyHandlers = [];
  let overlay = null, help = null;
  const findById = id => (id === 'uiKeysHelp' ? help : null) || byId[id]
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
    matchMedia: q => ({ matches: !!reduced, media: q }),
  };
  ctx.window = ctx;
  createContext(ctx);
  runInContext(SRC, ctx, { filename: 'immersion-ui.js' });
  /* 摆三件待办行，每行一颗带编号的「处理」钮 */
  const rows = ['a', 'b', 'c'].map(id => {
    const row = fakeEl('div'); row.className = 'imm-qrow';
    const btn = fakeEl('button'); btn.dataset.immQgo = id; btn.textContent = '处理';
    row.appendChild(btn);
    host.appendChild(row);
    return { row, btn };
  });
  return { ctx, head, body, rail, host, rows, keyHandlers,
    setOverlay: ov => { overlay = ov; }, setHelp: h => { help = h; }, findById };
}
const ev = (g, code) => runInContext(code, g.ctx);
const key = (g, e) => {
  if (!e.target) e.target = { tagName: 'BODY' };
  e.preventDefault = function () { this._pd = true; };
  e.stopPropagation = function () { this._sp = true; };
  return ev(g, 'uiQueueOnKey')(e);
};
const selIdx = g => g.rows.findIndex(r => r.row.classList.contains('ui-q-sel'));

test('样式只注入一次：选中行金线暖底/减少动态兜底齐全，键监听走捕获', () => {
  const g = load();
  const styles = g.head.children.filter(c => c.id === 'uiQueueStyle');
  expect(styles.length).toBe(1);
  const css = styles[0].textContent;
  expect(css).toContain('.imm-qrow.ui-q-sel{background:rgba(232,137,12,.14)');
  expect(css).toContain('box-shadow:inset 3px 0 0 #F5C86B'); // 深蓝金不变
  expect(css).toContain('@media (prefers-reduced-motion:reduce){.imm-qrow{transition:none}}');
  expect(ev(g, 'uiInstallQueueKeys()')).toBe(false); // 重复调用不重复注入
  expect(g.head.children.filter(c => c.id === 'uiQueueStyle').length).toBe(1);
  expect(g.keyHandlers.some(h => h.capture === true)).toBe(true);
  expect(ev(g, 'immOpenQueue._uiQueueWrapped')).toBe(true); // 打开入口已包一层
});

test('打开选中第一件：↑↓ 移动绕回，Home/End 直达，选中行随滚', () => {
  const g = load();
  expect(ev(g, 'uiQueueArm()')).toBe(0);
  expect(selIdx(g)).toBe(0);
  expect(key(g, { key: 'ArrowDown' })).toBe('queue-move');
  expect(selIdx(g)).toBe(1);
  expect(g.rows[1].row.scrolls.at(-1)).toEqual({ block: 'nearest', behavior: 'smooth' });
  key(g, { key: 'ArrowDown' }); expect(selIdx(g)).toBe(2);
  key(g, { key: 'ArrowDown' }); expect(selIdx(g)).toBe(0); // 尾绕回头
  key(g, { key: 'ArrowUp' }); expect(selIdx(g)).toBe(2); // 头绕回尾
  key(g, { key: 'Home' }); expect(selIdx(g)).toBe(0);
  key(g, { key: 'End' }); expect(selIdx(g)).toBe(2);
  const e = { key: 'ArrowDown' };
  key(g, e);
  expect(e._pd).toBe(true); // 不让页面跟着滚
  // 只有一行亮着
  expect(g.rows.filter(r => r.row.classList.contains('ui-q-sel')).length).toBe(1);
});

test('减少动态时选中滚动一步到位', () => {
  const g = load(true);
  ev(g, 'uiQueueArm()');
  key(g, { key: 'ArrowDown' });
  expect(g.rows[1].row.scrolls.at(-1)).toEqual({ block: 'nearest', behavior: 'auto' });
});

test('回车打开选中的那件：点中该行「处理」走原路，其它行不动', () => {
  const g = load();
  ev(g, 'uiQueueArm()');
  key(g, { key: 'ArrowDown' });
  const e = { key: 'Enter' };
  expect(key(g, e)).toBe('queue-open');
  expect(e._pd).toBe(true);
  expect(g.rows.map(r => r.btn.clicks)).toEqual([0, 1, 0]);
});

test('鼠标滑过与点行身跟随选中但不打开，点「处理」不被行身拦', () => {
  const g = load();
  ev(g, 'uiQueueArm()');
  g.rows[2].row.fire('mouseenter');
  expect(selIdx(g)).toBe(2);
  g.rows[1].row.fire('click', { target: g.rows[1].row });
  expect(selIdx(g)).toBe(1);
  expect(g.rows.map(r => r.btn.clicks)).toEqual([0, 0, 0]); // 选中不等于打开
  g.rows[0].row.fire('click', { target: g.rows[0].btn });
  expect(selIdx(g)).toBe(1); // 点「处理」不改选中，打开归按钮原路
});

test('打字/组合键/弹窗小卡在前/焦点在按钮/清单没开时不抢键', () => {
  const g = load();
  ev(g, 'uiQueueArm()');
  for (const tagName of ['INPUT', 'TEXTAREA', 'SELECT']) {
    expect(key(g, { key: 'ArrowDown', target: { tagName } })).toBe(null);
    expect(key(g, { key: 'Enter', target: { tagName } })).toBe(null);
  }
  expect(key(g, { key: 'ArrowDown', target: { tagName: 'DIV', isContentEditable: true } })).toBe(null);
  expect(key(g, { key: 'ArrowDown', ctrlKey: true })).toBe(null);
  expect(key(g, { key: 'Enter', metaKey: true })).toBe(null);
  expect(key(g, { key: 'Enter', target: { tagName: 'BUTTON' } })).toBe(null); // 回车归按钮
  expect(key(g, { key: 'a' })).toBe(null);
  expect(key(g, { key: ' ' })).toBe(null); // 空格仍归暂停
  expect(selIdx(g)).toBe(0);
  g.setOverlay(fakeEl('div'));
  expect(key(g, { key: 'ArrowDown' })).toBe(null); // 递事弹窗在前
  expect(key(g, { key: 'Enter' })).toBe(null);
  g.setOverlay(null);
  g.setHelp(fakeEl('div'));
  expect(key(g, { key: 'ArrowDown' })).toBe(null); // 键盘小卡在前
  g.setHelp(null);
  g.host.children = []; // 清单收起
  expect(key(g, { key: 'ArrowDown' })).toBe(null);
  expect(key(g, { key: 'Enter' })).toBe(null);
  expect(g.rows.map(r => r.btn.clicks)).toEqual([0, 0, 0]);
});

test('清单文案带按键说法；不落键、不动既有入口、新增文案无架构词', () => {
  const g = load();
  const html = ev(g, `immQueueListUI([{ id: 'x', kind: 'ask', title: '店长来请示', speaker: { name: '何丽娜', role: '店长' } }])`);
  expect(html).toContain('一件一件来，急的排在前面。↑↓ 选一件，回车打开，Esc 收起。');
  expect(ev(g, 'IMMERSION_UI_READY')).toBe(true);
  expect(ev(g, 'typeof immOpenQueue')).toBe('function');
  expect(ev(g, 'typeof uiInstallKeys')).toBe('function'); // v2.74 手感照常
  expect(ev(g, 'typeof uiInstallPolish')).toBe('function'); // v2.73 手感照常
  expect(BLOCK.length).toBeGreaterThan(1000);
  expect(BLOCK).not.toMatch(/localStorage|sessionStorage/);
  expect(BLOCK).not.toContain('data-imm-q=');
  for (const w of ['三层架构', 'GOAP', 'Utility AI', '决策引擎', '规则引擎', '状态机', 'LLM',
    '内部模型', '模型口径', '指挥中心', '工作台皮肤', '还没接上', '未接入']) {
    expect(BLOCK, w).not.toContain(w);
  }
});
