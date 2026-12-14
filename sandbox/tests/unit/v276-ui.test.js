/* v2.76 界面手感：快速跳转（immersion-ui.js）。
 * 锁六件事——Ctrl/⌘+K 打开小窗且样式只注入一次；常去/门店/总部
 * 中心现查成单，打字按店名城市商圈店长中心名筛、名字打头排前面；
 * ↑↓ 绕回、Home/End 直达、回车与点行都走现成的路前往；
 * Esc/点窗外/Ctrl+K 收窗且只收小窗；打字/组字/组合键/弹窗与
 * 小卡在前不抢键；不落存档键、新增文案无架构词、键盘小卡补一行。
 * 经营数字零变化由 legacy 组守。 */
import { test, expect } from 'vitest';
import { createContext, runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const SRC = fs.readFileSync(
  path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', 'immersion-ui.js'), 'utf8');
const BLOCK = SRC.slice(SRC.indexOf('/* ---------- v2.76 界面手感'),
  SRC.indexOf('/* ---------- v2.75 界面手感'));

function fakeEl(tag) {
  const el = {
    tagName: (tag || 'div').toUpperCase(), id: '', className: '', title: '',
    textContent: '', style: {}, children: [], parentNode: null,
    dataset: {}, attrs: {}, value: '', placeholder: '', type: '',
    focused: false, scrolls: [], _cls: new Set(), _listeners: {},
    appendChild(c) { c.parentNode = el; el.children.push(c); return c; },
    removeChild(c) { el.children = el.children.filter(x => x !== c); c.parentNode = null; return c; },
    remove() { if (el.parentNode) el.parentNode.removeChild(el); },
    click() { el.fire('click', { target: el }); },
    focus() { el.focused = true; },
    scrollIntoView(o) { el.scrolls.push(o); },
    querySelector() { return null; },
    querySelectorAll() { return []; },
    addEventListener(type, fn) { (el._listeners[type] = el._listeners[type] || []).push(fn); },
    removeEventListener() {},
    setAttribute(k, v) { el.attrs[k] = v; },
    getAttribute(k) { return el.attrs[k] != null ? el.attrs[k] : null; },
    fire(type, e) { (el._listeners[type] || []).forEach(f => f(e || { target: el })); },
  };
  let html = '';
  Object.defineProperty(el, 'innerHTML', {
    get() { return html; },
    set(v) { html = v; if (v === '') el.children = []; },
  });
  el.classList = {
    add(...cs) { cs.forEach(c => el._cls.add(c)); },
    remove(...cs) { cs.forEach(c => el._cls.delete(c)); },
    contains(c) { return el._cls.has(c); },
    toggle() {},
  };
  return el;
}

const STORES = [
  { id: 1, name: '行无疆·广州1店', city: '广州', zone: '天河', mgr: '赵明轩' },
  { id: 2, name: '行无疆·上海1店', city: '上海', zone: '静安', mgr: '何丽娜' },
  { id: 3, name: '行无疆·广州2店', city: '广州', zone: '海珠', mgr: '马俊杰' },
];
const DEPTS = [
  { id: 'fin', name: '财务管理中心', lead: '郑会计 · 财务总监' },
  { id: 'ops', name: '运营管理中心', lead: '王建国 · 运营总监' },
];

function load(reduced) {
  const head = fakeEl('head'), body = fakeEl('body'), rail = fakeEl('nav');
  rail.id = 'rail';
  const queueHost = fakeEl('div'); queueHost.id = 'immQueueHost';
  const sheetBody = fakeEl('div'); sheetBody.id = 'sheetBody';
  const byId = { rail, immQueueHost: queueHost, sheetBody };
  const keyHandlers = [];
  const calls = [];
  let overlay = null, help = null;
  const findById = id => (id === 'uiKeysHelp' ? help : null) || byId[id]
    || head.children.find(c => c.id === id)
    || body.children.find(c => c.id === id)
    || rail.children.find(c => c.id === id) || null;
  const document = {
    readyState: 'complete', head, body, documentElement: fakeEl('html'),
    activeElement: null,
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
    GAME: { sel: { storeList: () => STORES } },
    DEPTS,
    openSheet: (k, t) => calls.push(['openSheet', k, t]),
    renderSection: (k, t, a) => calls.push(['renderSection', k, t, a]),
    closeSheet: () => calls.push(['closeSheet']),
    deptWorkbench: (b, d, i) => calls.push(['deptWorkbench', b && b.id, d && d.id, i]),
    $: sel => (sel === '#sheetBody' ? sheetBody : null),
  };
  ctx.window = ctx;
  createContext(ctx);
  runInContext(SRC, ctx, { filename: 'immersion-ui.js' });
  return { ctx, head, body, rail, calls, keyHandlers, findById,
    setOverlay: ov => { overlay = ov; }, setHelp: h => { help = h; } };
}
const ev = (g, code) => runInContext(code, g.ctx);
const key = (g, e) => {
  if (!e.target) e.target = { tagName: 'BODY' };
  e.preventDefault = function () { this._pd = true; };
  e.stopPropagation = function () { this._sp = true; };
  return ev(g, 'uiQuickOnKey')(e);
};
const quick = g => ev(g, '_uiQuick');
const rowNames = g => quick(g).list.children.map(r =>
  r.children[1] ? r.children[1].children[0].textContent : r.textContent);
const selIdx = g => quick(g).list.children.findIndex(r => r.classList.contains('ui-q-sel'));
function type(g, text) {
  const input = quick(g).input;
  input.value = text;
  input.fire('input');
}

test('样式只注入一次：深蓝金/减少动态兜底齐全，键监听走捕获，小卡补一行', () => {
  const g = load();
  const styles = g.head.children.filter(c => c.id === 'uiQuickStyle');
  expect(styles.length).toBe(1);
  const css = styles[0].textContent;
  expect(css).toContain('background:rgba(10,24,44,.97)');
  expect(css).toContain('border:1px solid rgba(245,200,107,.55)');
  expect(css).toContain('box-shadow:inset 3px 0 0 #F5C86B');
  expect(css).toContain('@media (prefers-reduced-motion:reduce){#uiQuickGo,.uiQuickCard{animation:none}');
  expect(ev(g, 'uiInstallQuickGo()')).toBe(false); // 重复调用不重复注入
  expect(g.head.children.filter(c => c.id === 'uiQuickStyle').length).toBe(1);
  expect(g.keyHandlers.some(h => h.capture === true)).toBe(true);
  const rows = ev(g, 'UI_KEYS_ROWS');
  expect(rows.length).toBe(6);
  expect(rows).toContainEqual(['Ctrl/⌘ K', '报个地名，马上过去']);
  expect(ev(g, 'uiKeysHelpHtml()')).toContain('Ctrl/⌘ K');
});

test('Ctrl/⌘+K 打开：常去/门店/中心现查成单，输入框得焦点，选中第一处', () => {
  const g = load();
  expect(key(g, { key: 'k' })).toBe(null); // 没带 Ctrl/⌘ 不开
  expect(key(g, { key: 'j', ctrlKey: true })).toBe(null);
  expect(ev(g, 'uiQuickIsOpen()')).toBe(false);
  const e = { key: 'k', ctrlKey: true };
  expect(key(g, e)).toBe('quick-open');
  expect(e._pd).toBe(true); // 不让浏览器把这一按拿走
  expect(g.body.children.filter(c => c.id === 'uiQuickGo').length).toBe(1);
  expect(quick(g).input.focused).toBe(true);
  expect(quick(g).input.placeholder).toContain('店名');
  const labels = ev(g, 'uiQuickDests().map(function (d) { return d.kind + ":" + d.label; })');
  expect(labels).toContain('常去:回到地图');
  expect(labels).toContain('常去:审批中心');
  expect(labels).toContain('门店:行无疆·广州1店');
  expect(labels).toContain('总部:财务管理中心');
  expect(selIdx(g)).toBe(0);
  expect(quick(g).foot.textContent).toContain('↑↓ 选一处，回车前往，Esc 收起。');
  expect(key(g, { key: 'Escape', target: { tagName: 'INPUT' } })).toBe('quick-close');
  expect(key(g, { key: 'K', metaKey: true })).toBe('quick-open'); // ⌘+K 同样开
  expect(g.body.children.filter(c => c.id === 'uiQuickGo').length).toBe(1); // 不叠第二扇
});

test('打字过滤：店名/城市/店长/中心名都对得上，名字打头排前面', () => {
  const g = load();
  key(g, { key: 'k', ctrlKey: true });
  type(g, '广州');
  expect(rowNames(g)).toEqual(['行无疆·广州1店', '行无疆·广州2店']);
  expect(selIdx(g)).toBe(0); // 筛完选中回到第一处
  type(g, '何丽娜');
  expect(rowNames(g)).toEqual(['行无疆·上海1店']);
  type(g, '财务');
  expect(rowNames(g)).toEqual(['财务管理中心']);
  type(g, '郑会计');
  expect(rowNames(g)).toEqual(['财务管理中心']);
  type(g, '不存在的地方');
  expect(rowNames(g)).toEqual(['没找到这个地方，换个说法试试。']);
  expect(key(g, { key: 'Enter', target: { tagName: 'INPUT' } })).toBe(null); // 没选中回车不动
  expect(ev(g, 'uiQuickIsOpen()')).toBe(true);
  // 排序口径：名字打头 > 名字里有 > 说明里有
  const ranked = ev(g, `uiQuickFilter([
    { label: '老广州茶楼', sub: '', keys: '', kind: '门店' },
    { label: '广州1店', sub: '', keys: '', kind: '门店' },
    { label: '上海1店', sub: '广州来的店长', keys: '', kind: '门店' },
    { label: '北京1店', sub: '', keys: '', kind: '门店' }
  ], '广州').map(function (d) { return d.label; })`);
  expect(ranked).toEqual(['广州1店', '老广州茶楼', '上海1店']);
});

test('键盘选择：↑↓ 绕回，Home/End 直达，选中行随滚', () => {
  const g = load();
  key(g, { key: 'k', ctrlKey: true });
  type(g, '广州');
  const input = { tagName: 'INPUT' };
  expect(key(g, { key: 'ArrowDown', target: input })).toBe('quick-move');
  expect(selIdx(g)).toBe(1);
  expect(quick(g).list.children[1].scrolls.at(-1))
    .toEqual({ block: 'nearest', behavior: 'smooth' });
  key(g, { key: 'ArrowDown', target: input }); expect(selIdx(g)).toBe(0); // 尾绕回头
  key(g, { key: 'ArrowUp', target: input }); expect(selIdx(g)).toBe(1); // 头绕回尾
  key(g, { key: 'Home', target: input }); expect(selIdx(g)).toBe(0);
  key(g, { key: 'End', target: input }); expect(selIdx(g)).toBe(1);
  const e = { key: 'ArrowDown', target: input };
  key(g, e);
  expect(e._pd).toBe(true); // 不让光标跟着跑
  expect(quick(g).list.children.filter(r => r.classList.contains('ui-q-sel')).length).toBe(1);
});

test('减少动态时选中滚动一步到位', () => {
  const g = load(true);
  key(g, { key: 'k', ctrlKey: true });
  key(g, { key: 'ArrowDown', target: { tagName: 'INPUT' } });
  expect(quick(g).list.children[1].scrolls.at(-1))
    .toEqual({ block: 'nearest', behavior: 'auto' });
});

test('回车前往门店：走单店详情原路，小窗先收', () => {
  const g = load();
  key(g, { key: 'k', ctrlKey: true });
  type(g, '广州');
  key(g, { key: 'ArrowDown', target: { tagName: 'INPUT' } });
  expect(key(g, { key: 'Enter', target: { tagName: 'INPUT' } })).toBe('quick-go:store:3');
  expect(ev(g, 'uiQuickIsOpen()')).toBe(false);
  expect(g.body.children.filter(c => c.id === 'uiQuickGo').length).toBe(0);
  expect(g.calls).toEqual([
    ['openSheet', 'stores', '门店总览'],
    ['renderSection', 'stores', '单店详情', STORES[2]],
  ]);
});

test('鼠标滑过跟随选中，点行前往中心：先开总部页再送到该中心', () => {
  const g = load();
  key(g, { key: 'k', ctrlKey: true });
  type(g, '管理中心');
  expect(rowNames(g)).toEqual(['财务管理中心', '运营管理中心']);
  quick(g).list.children[1].fire('mouseenter');
  expect(selIdx(g)).toBe(1);
  expect(g.calls).toEqual([]); // 选中不等于前往
  quick(g).list.children[0].click();
  expect(ev(g, 'uiQuickIsOpen()')).toBe(false);
  expect(ev(g, 'curDept && curDept.id')).toBe('fin');
  expect(g.calls).toEqual([
    ['openSheet', 'hq', '总部管理'],
    ['deptWorkbench', 'sheetBody', 'fin', 0],
  ]);
});

test('常去去处走现成的路：审批靠 immJumpTo，地图靠关页', () => {
  const g = load();
  key(g, { key: 'k', ctrlKey: true });
  type(g, '审批');
  expect(key(g, { key: 'Enter', target: { tagName: 'INPUT' } })).toBe('quick-go:appr');
  expect(g.calls).toEqual([
    ['openSheet', 'hq', '总部管理'],
    ['renderSection', 'hq', '审批中心', undefined],
  ]);
  g.calls.length = 0;
  key(g, { key: 'k', ctrlKey: true });
  type(g, '地图');
  expect(key(g, { key: 'Enter', target: { tagName: 'INPUT' } })).toBe('quick-go:map');
  expect(g.calls).toEqual([['closeSheet']]);
});

test('关闭：Esc 只收小窗并还焦点，点窗外收、点卡片不收，Ctrl+K 切换', () => {
  const g = load();
  const back = fakeEl('button');
  g.ctx.document.activeElement = back;
  key(g, { key: 'k', ctrlKey: true });
  const host = quick(g).host;
  const card = host.children[0];
  host.fire('click', { target: card });
  expect(ev(g, 'uiQuickIsOpen()')).toBe(true); // 点卡片不收
  const e = { key: 'Escape', target: { tagName: 'INPUT' } };
  expect(key(g, e)).toBe('quick-close');
  expect(e._sp).toBe(true); // 拦下这一按，底下的页面不跟着关
  expect(back.focused).toBe(true); // 焦点还回去
  expect(g.calls).toEqual([]);
  key(g, { key: 'k', ctrlKey: true });
  quick(g).host.fire('click', { target: quick(g).host });
  expect(ev(g, 'uiQuickIsOpen()')).toBe(false); // 点窗外收
  key(g, { key: 'k', ctrlKey: true });
  expect(key(g, { key: 'k', ctrlKey: true, target: { tagName: 'INPUT' } })).toBe('quick-close');
  expect(ev(g, 'uiQuickIsOpen()')).toBe(false);
});

test('不抢键：打字/组字/组合键/弹窗与小卡在前都不开，窗内打字放行', () => {
  const g = load();
  for (const tagName of ['INPUT', 'TEXTAREA', 'SELECT']) {
    expect(key(g, { key: 'k', ctrlKey: true, target: { tagName } })).toBe(null);
  }
  expect(key(g, { key: 'k', ctrlKey: true, target: { tagName: 'DIV', isContentEditable: true } })).toBe(null);
  expect(key(g, { key: 'k', ctrlKey: true, isComposing: true })).toBe(null);
  expect(key(g, { key: 'k', ctrlKey: true, altKey: true })).toBe(null);
  g.setOverlay(fakeEl('div'));
  expect(key(g, { key: 'k', ctrlKey: true })).toBe(null); // 递事弹窗在前
  g.setOverlay(null);
  g.setHelp(fakeEl('div'));
  expect(key(g, { key: 'k', metaKey: true })).toBe(null); // 键盘小卡在前
  g.setHelp(null);
  expect(ev(g, 'uiQuickIsOpen()')).toBe(false);
  key(g, { key: 'k', ctrlKey: true });
  const input = { tagName: 'INPUT' };
  expect(key(g, { key: '广', target: input })).toBe(null); // 打字归输入框
  expect(key(g, { key: ' ', target: input })).toBe(null);
  expect(key(g, { key: '?', target: input })).toBe(null);
  expect(key(g, { key: 'ArrowDown', target: input, isComposing: true })).toBe(null); // 组字不抢
  expect(selIdx(g)).toBe(0);
});

test('不落键、不动既有入口、新增文案无架构词', () => {
  const g = load();
  expect(ev(g, 'IMMERSION_UI_READY')).toBe(true);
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
