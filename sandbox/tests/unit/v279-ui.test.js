/* v2.79 界面手感：搜索筛选一键清空（immersion-ui.js）。
 * 锁六件事——文字/搜索框有字出深蓝金小「✕」、没字收起；
 * 点它清字、派发 input 让筛选即时刷新、焦点留框里；
 * 金额草稿等排除类框不挂（宁可少挂不可误挂）；
 * 样式与钮只注入/只挂一次，框被摘掉钮跟着清理；
 * 组字期间不闪、不绑按键、减少动态静止；
 * 不落存档键、新增文案无架构词，既有几版手感照常。 */
import { test, expect } from 'vitest';
import { createContext, runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const SRC = fs.readFileSync(
  path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', 'immersion-ui.js'), 'utf8');
const BLOCK = SRC.slice(SRC.indexOf('/* ---------- v2.79 界面手感'),
  SRC.indexOf('/* ---------- v2.78 界面手感'));

function fakeEl(tag) {
  const el = {
    tagName: (tag || 'div').toUpperCase(), id: '', className: '', title: '',
    textContent: '', innerHTML: '', style: {}, children: [], parentNode: null,
    dataset: {}, attrs: {}, type: '', blurred: false, focused: false,
    value: '', placeholder: '', name: '', inputMode: '', autocomplete: '',
    disabled: false, readOnly: false, tabIndex: 0,
    offsetLeft: 0, offsetTop: 0, offsetWidth: 0, offsetHeight: 0,
    scrollTop: 0, clientHeight: 0, scrollHeight: 0, scrollTos: [],
    dispatched: [],
    _cls: new Set(), _listeners: {},
    appendChild(c) { c.parentNode = el; el.children.push(c); return c; },
    removeChild(c) { el.children = el.children.filter(x => x !== c); c.parentNode = null; return c; },
    remove() { if (el.parentNode) el.parentNode.removeChild(el); },
    click() { el.fire('click', { target: el }); },
    focus() { el.focused = true; },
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
    dispatchEvent(ev) {
      if (!ev.target) ev.target = el;
      el.dispatched.push(ev);
      el.fire(ev.type, ev);
      return true;
    },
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

function makeInput(parent, props) {
  const el = fakeEl('input');
  el.offsetLeft = 10; el.offsetTop = 5; el.offsetWidth = 220; el.offsetHeight = 36;
  Object.assign(el, props || {});
  if (parent) parent.appendChild(el);
  return el;
}
const wrapIn = body => { const w = fakeEl('div'); body.appendChild(w); return w; };
const btnsOf = wrap => wrap.children.filter(c => c.className === 'uiClearBtn');
const shown = btn => !!btn && btn.classList.contains('ui-clear-show');

function load(setup, reduced) {
  const head = fakeEl('head'), body = fakeEl('body'), rail = fakeEl('nav');
  rail.id = 'rail';
  const queueHost = fakeEl('div'); queueHost.id = 'immQueueHost';
  const sheetBody = fakeEl('div'); sheetBody.id = 'sheetBody';
  sheetBody.clientHeight = 600; sheetBody.scrollHeight = 2600;
  body.appendChild(sheetBody);
  if (setup) setup(body);
  const byId = { rail, immQueueHost: queueHost, sheetBody };
  const handlers = [];
  const walk = (root, out) => {
    (root.children || []).forEach(c => { out.push(c); walk(c, out); });
    return out;
  };
  const findById = id => byId[id]
    || head.children.find(c => c.id === id)
    || walk(body, []).find(c => c.id === id)
    || rail.children.find(c => c.id === id) || null;
  const document = {
    readyState: 'complete', head, body, documentElement: fakeEl('html'),
    activeElement: null, scrollingElement: null,
    createElement: t => fakeEl(t),
    getElementById: findById,
    querySelector: () => null,
    querySelectorAll: sel => sel === 'input'
      ? walk(body, []).filter(c => c.tagName === 'INPUT') : [],
    contains(el) {
      let n = el;
      while (n) { if (n === body || n === head) return true; n = n.parentNode; }
      return false;
    },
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

test('样式只注入一次：深蓝金/减少动态静止，重复注入与重复扫描不叠钮', () => {
  let wrap, input;
  const g = load(body => {
    wrap = wrapIn(body);
    input = makeInput(wrap, { id: 'empQ', placeholder: '搜索姓名 / 岗位…', value: '王' });
  });
  const styles = g.head.children.filter(c => c.id === 'uiClearStyle');
  expect(styles.length).toBe(1);
  const css = styles[0].textContent;
  expect(css).toContain('background:rgba(10,24,44,.94)');
  expect(css).toContain('border:1px solid rgba(245,200,107,.55)');
  expect(css).toContain('.uiClearBtn.ui-clear-show{opacity:1;visibility:visible');
  expect(css).toContain('visibility:hidden'); // 收起时不占键盘次序
  expect(css).toContain('@media (prefers-reduced-motion:reduce){.uiClearBtn{transition:none;transform:none}}');
  expect(css).not.toContain('animation');
  expect(btnsOf(wrap).length).toBe(1); // 安装时已扫到现成的框
  expect(ev(g, 'uiInstallClearBtn()')).toBe(false);
  ev(g, 'uiClearScan()'); ev(g, 'uiClearScan()'); ev(g, 'uiClearScan()');
  expect(g.head.children.filter(c => c.id === 'uiClearStyle').length).toBe(1);
  expect(btnsOf(wrap).length).toBe(1);
  expect(g.handlers.some(h => h.type === 'input' && h.capture === true
    && h.fn.name === 'uiClearOnEvent')).toBe(true);
  expect(g.handlers.some(h => h.type === 'focusin'
    && h.fn.name === 'uiClearOnEvent')).toBe(true);
  expect(input.dataset.uiClear).toBe('1');
});

test('有字出钮、没字收起：贴框内右侧，文案只写人话', () => {
  const g = load();
  const wrap = wrapIn(g.body);
  const input = makeInput(wrap, { id: 'capSearch', type: 'search', value: '' });
  ev(g, 'uiClearScan()');
  const btn = btnsOf(wrap)[0];
  expect(btn).toBeTruthy();
  expect(shown(btn)).toBe(false); // 没字不露面
  expect(btn.type).toBe('button');
  expect(btn.textContent).toBe('✕');
  expect(btn.title).toBe('清掉填的字');
  expect(btn.attrs['aria-label']).toBe('清掉填的字');
  expect(btn.tabIndex).toBe(-1); // 不抢键盘次序
  input.value = '粤陈记';
  expect(ev(g, 'uiClearOnEvent')({ target: input })).toBe('clear-show');
  expect(shown(btn)).toBe(true);
  expect(btn.style.left).toBe('204px'); // 10 + 220 - 26，框内右侧
  expect(btn.style.top).toBe('13px'); // 5 + (36-20)/2，上下居中
  expect(wrap.style.position).toBe('relative');
  expect(input.classList.contains('ui-clear-host')).toBe(true); // 右侧留位不压字
  input.value = '';
  expect(ev(g, 'uiClearOnEvent')({ target: input })).toBe('clear-hide');
  expect(shown(btn)).toBe(false);
});

test('点钮清字：派发 input 让筛选即时刷新，焦点留框里', () => {
  const g = load();
  const wrap = wrapIn(g.body);
  const input = makeInput(wrap, { id: 'arQ', placeholder: '搜索档案名称…', value: '合同' });
  const seen = [];
  input.addEventListener('input', e => seen.push(e.target.value));
  ev(g, 'uiClearScan()');
  const btn = btnsOf(wrap)[0];
  expect(shown(btn)).toBe(true);
  let prevented = false;
  btn.fire('mousedown', { target: btn, preventDefault() { prevented = true; } });
  expect(prevented).toBe(true); // 按下先稳住焦点，不让框先失焦
  btn.click();
  expect(input.value).toBe('');
  expect(input.dispatched.length).toBe(1);
  expect(input.dispatched[0].type).toBe('input');
  expect(input.dispatched[0].bubbles).toBe(true);
  expect(seen).toEqual(['']); // 筛选监听收到空字，马上刷新
  expect(input.focused).toBe(true);
  expect(shown(btn)).toBe(false);
  btn.click(); // 已空再点不重复派发
  expect(input.dispatched.length).toBe(1);
});

test('排除类框不挂：密码/数字/日期/邮箱、金额草稿、标了不要清的', () => {
  const g = load();
  const wrap = wrapIn(g.body);
  const excluded = [
    { type: 'password', value: 'x' },
    { type: 'number', value: '10000' },
    { type: 'date', value: '2026-12-14' },
    { type: 'email', id: 'cloudEmail', value: 'a@b.c' },
    { type: 'checkbox' },
    // 票据金额草稿：文字框但数字键盘（suiteScfNoteAmount 同款标记）
    { id: 'suiteScfNoteAmount', type: 'text', inputMode: 'numeric', value: '500000' },
    { id: 'suiteScfGuaranteeAmount', type: 'text', value: '500000' }, // 名字带金额味
    { id: 'naAmt', type: 'text', value: '10000' },
    { type: 'text', placeholder: '请输入金额（元）', value: '100' },
    { type: 'text', attrs: { 'data-no-clear': '1' }, value: '别清' },
    { type: 'text', className: 'ui-no-clear', value: '别清' },
    { type: 'text', dataset: { noClear: '1' }, value: '别清' },
    { type: 'text', disabled: true, value: '关着' },
    { type: 'text', readOnly: true, value: '只读' },
    { type: 'text', attrs: { pattern: '[0-9]*' }, value: '123' },
    { type: 'text', autocomplete: 'one-time-code', value: '123456' },
  ].map(p => makeInput(wrap, p));
  const okSearch = makeInput(wrap, { id: 'empQ', value: '王' }); // 无 type 的搜索框
  const okText = makeInput(wrap, { id: 'naTitle', type: 'text', value: '采购' });
  const eligible = ev(g, 'uiClearEligible');
  excluded.forEach(el => expect(eligible(el), el.id || el.type).toBe(false));
  expect(eligible(okSearch)).toBe(true);
  expect(eligible(okText)).toBe(true);
  expect(eligible(null)).toBe(false);
  expect(eligible(fakeEl('textarea'))).toBe(false);
  ev(g, 'uiClearScan()');
  expect(btnsOf(wrap).length).toBe(2); // 只挂两个该挂的
  excluded.forEach(el => expect(el.dataset.uiClear).toBeUndefined());
});

test('组字期间不闪不动，组字结束才同步；不绑任何按键', () => {
  const g = load();
  const wrap = wrapIn(g.body);
  const input = makeInput(wrap, { id: 'empQ', value: '' });
  ev(g, 'uiClearScan()');
  const btn = btnsOf(wrap)[0];
  expect(shown(btn)).toBe(false);
  ev(g, 'uiClearOnComposeStart')({ target: input });
  input.value = 'wang';
  expect(ev(g, 'uiClearOnEvent')({ target: input, isComposing: true })).toBe(null);
  expect(ev(g, 'uiClearSync')(input)).toBe(null);
  expect(shown(btn)).toBe(false); // 组字中保持原样
  expect(ev(g, 'uiClearOnComposeEnd')({ target: input })).toBe('clear-show');
  expect(shown(btn)).toBe(true);
  // 本钮不绑按键，关窗的按键行为不受影响
  expect(g.handlers.filter(h => h.type === 'keydown')
    .every(h => !/^uiClear/.test(h.fn.name))).toBe(true);
  expect(BLOCK).not.toMatch(/keydown|Escape/);
});

test('框被摘掉钮跟着清理不残留，框回来只重挂一颗', () => {
  const g = load();
  const wrap = wrapIn(g.body);
  const input = makeInput(wrap, { id: 'empQ', value: '王' });
  ev(g, 'uiClearScan()');
  expect(btnsOf(wrap).length).toBe(1);
  expect(shown(btnsOf(wrap)[0])).toBe(true);
  wrap.removeChild(input); // 换页/关窗把框摘掉
  expect(btnsOf(wrap).length).toBe(1); // 清理前钮还在原地
  expect(ev(g, 'uiClearCleanup()')).toBe(1);
  expect(btnsOf(wrap).length).toBe(0);
  expect(input.dataset.uiClear).toBeUndefined();
  wrap.appendChild(input); // 框又回来
  ev(g, 'uiClearScan()'); ev(g, 'uiClearScan()');
  expect(btnsOf(wrap).length).toBe(1);
  expect(shown(btnsOf(wrap)[0])).toBe(true);
});

test('减少动态静止、不落键、不动既有入口、新增文案无架构词', () => {
  const g = load(null, true);
  const wrap = wrapIn(g.body);
  const input = makeInput(wrap, { id: 'empQ', value: '王' });
  ev(g, 'uiClearScan()');
  const btn = btnsOf(wrap)[0];
  expect(shown(btn)).toBe(true); // 静止出现，不靠动画
  btn.click();
  expect(input.value).toBe('');
  expect(shown(btn)).toBe(false);
  expect(ev(g, 'IMMERSION_UI_READY')).toBe(true);
  expect(ev(g, 'typeof uiInstallBackTop')).toBe('function'); // v2.78 手感照常
  expect(ev(g, 'typeof uiInstallBusyGuard')).toBe('function'); // v2.77 手感照常
  expect(ev(g, 'typeof uiInstallQuickGo')).toBe('function'); // v2.76 手感照常
  expect(BLOCK.length).toBeGreaterThan(1000);
  expect(BLOCK).not.toMatch(/localStorage|sessionStorage/);
  for (const w of ['三层架构', 'GOAP', 'Utility AI', '决策引擎', '规则引擎', '状态机', 'LLM',
    '内部模型', '模型口径', '指挥中心', '工作台皮肤', '还没接上', '未接入']) {
    expect(BLOCK, w).not.toContain(w);
  }
});
