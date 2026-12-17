/* v2.80 界面手感：数字框大步进钮（immersion-ui.js）。
 * 锁六件事——数字框内右侧浮一对深蓝金「− / ＋」大钮，挂上不动原值；
 * 点它按框自己的步长增减、守住上下限、派发 input/change 让页面即时
 * 刷新、焦点留框里；到限那颗钮变淡且点了没反应；
 * 排除类框不挂（文字/密码/日期、关着/只读、标了不要步进的）；
 * 样式与钮只注入/只挂一次，框被摘掉钮跟着清理；
 * 不绑按键、减少动态静止、不落存档键、新增文案无架构词，
 * 既有几版手感照常。 */
import { test, expect } from 'vitest';
import { createContext, runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const SRC = fs.readFileSync(
  path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', 'immersion-ui.js'), 'utf8');
const BLOCK = SRC.slice(SRC.indexOf('/* ---------- v2.80 界面手感'),
  SRC.indexOf('/* ---------- v2.79 界面手感'));

function fakeEl(tag) {
  const el = {
    tagName: (tag || 'div').toUpperCase(), id: '', className: '', title: '',
    textContent: '', innerHTML: '', style: {}, children: [], parentNode: null,
    dataset: {}, attrs: {}, type: '', blurred: false, focused: false,
    value: '', placeholder: '', name: '', inputMode: '', autocomplete: '',
    disabled: false, readOnly: false, tabIndex: 0,
    step: '', min: '', max: '',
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
const btnsOf = wrap => wrap.children.filter(c => c.className === 'uiStepBtn');
const shown = btn => !!btn && btn.classList.contains('ui-step-show');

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

test('样式只注入一次：深蓝金/减少动态静止，重复注入与重复扫描不叠钮、挂钮不动原值', () => {
  let wrap, input;
  const g = load(body => {
    wrap = wrapIn(body);
    input = makeInput(wrap, { id: 'ncBudget', type: 'number', value: '20000', step: '1000', min: '0' });
  });
  const styles = g.head.children.filter(c => c.id === 'uiStepStyle');
  expect(styles.length).toBe(1);
  const css = styles[0].textContent;
  expect(css).toContain('background:rgba(10,24,44,.94)');
  expect(css).toContain('border:1px solid rgba(245,200,107,.55)');
  expect(css).toContain('.uiStepBtn.ui-step-show{opacity:1;visibility:visible');
  expect(css).toContain('visibility:hidden');
  expect(css).toContain('@media (prefers-reduced-motion:reduce){.uiStepBtn{transition:none;transform:none}}');
  expect(css).not.toContain('animation');
  expect(btnsOf(wrap).length).toBe(2); // 安装时已扫到现成的数字框
  expect(input.value).toBe('20000'); // 挂钮不改数
  expect(input.dispatched.length).toBe(0);
  expect(ev(g, 'uiInstallStepBtn()')).toBe(false);
  ev(g, 'uiStepScan()'); ev(g, 'uiStepScan()'); ev(g, 'uiStepScan()');
  expect(g.head.children.filter(c => c.id === 'uiStepStyle').length).toBe(1);
  expect(btnsOf(wrap).length).toBe(2);
  expect(g.handlers.some(h => h.type === 'focusin' && h.capture === true
    && h.fn.name === 'uiStepOnEvent')).toBe(true);
  expect(input.dataset.uiStep).toBe('1');
});

test('一对钮贴框内右侧：文案只写人话、不抢键盘次序、框右侧留位不压字', () => {
  const g = load();
  const wrap = wrapIn(g.body);
  const input = makeInput(wrap, { id: 'qty', type: 'number', value: '3', min: '1', max: '9' });
  ev(g, 'uiStepScan()');
  const [minus, plus] = btnsOf(wrap);
  expect(minus.textContent).toBe('−'); expect(plus.textContent).toBe('＋');
  expect(minus.title).toBe('少填一点'); expect(plus.title).toBe('多填一点');
  expect(minus.attrs['aria-label']).toBe('少填一点');
  expect(plus.attrs['aria-label']).toBe('多填一点');
  expect(minus.type).toBe('button'); expect(plus.type).toBe('button');
  expect(minus.tabIndex).toBe(-1); expect(plus.tabIndex).toBe(-1);
  expect(shown(minus)).toBe(true); expect(shown(plus)).toBe(true);
  expect(minus.style.left).toBe('182px'); // 10 + 220 - 48
  expect(plus.style.left).toBe('206px'); // 10 + 220 - 24
  expect(minus.style.top).toBe('13px'); // 5 + (36-20)/2
  expect(wrap.style.position).toBe('relative');
  expect(input.classList.contains('ui-step-host')).toBe(true);
});

test('点钮按步长增减：派发 input/change、焦点留框里、守住上下限且到限变淡', () => {
  const g = load();
  const wrap = wrapIn(g.body);
  const input = makeInput(wrap, { id: 'ncBudget', type: 'number', value: '20000', step: '1000', min: '0', max: '22000' });
  const seen = [];
  input.addEventListener('input', e => seen.push('input:' + e.target.value));
  input.addEventListener('change', e => seen.push('change:' + e.target.value));
  ev(g, 'uiStepScan()');
  const [minus, plus] = btnsOf(wrap);
  let prevented = false;
  plus.fire('mousedown', { target: plus, preventDefault() { prevented = true; } });
  expect(prevented).toBe(true);
  plus.click();
  expect(input.value).toBe('21000');
  expect(seen).toEqual(['input:21000', 'change:21000']);
  expect(input.focused).toBe(true);
  plus.click();
  expect(input.value).toBe('22000');
  expect(plus.classList.contains('ui-step-off')).toBe(true); // 到上限变淡
  const dispatchedBefore = input.dispatched.length;
  plus.click(); // 到限再点没反应、不重复派发
  expect(input.value).toBe('22000');
  expect(input.dispatched.length).toBe(dispatchedBefore);
  minus.click();
  expect(input.value).toBe('21000');
  expect(plus.classList.contains('ui-step-off')).toBe(false);
  // 空框点加：从下限起步；小数步长不带浮点尾巴
  const wrap2 = wrapIn(g.body);
  const pct = makeInput(wrap2, { id: 'pct', type: 'number', value: '', step: '0.1', min: '0', max: '1' });
  ev(g, 'uiStepScan()');
  const [, pctPlus] = btnsOf(wrap2);
  pctPlus.click(); expect(pct.value).toBe('0.1');
  pctPlus.click(); expect(pct.value).toBe('0.2');
});

test('排除类框不挂：文字/搜索/密码/日期、关着/只读、标了不要步进的', () => {
  const g = load();
  const wrap = wrapIn(g.body);
  const excluded = [
    { type: 'text', value: '王' },
    { type: 'search', value: '王' },
    { type: '' },
    { type: 'password', value: 'x' },
    { type: 'date', value: '2026-12-14' },
    { type: 'checkbox' },
    { type: 'number', disabled: true, value: '3' },
    { type: 'number', readOnly: true, value: '3' },
    { type: 'number', attrs: { 'data-no-step': '1' }, value: '3' },
    { type: 'number', className: 'ui-no-step', value: '3' },
    { type: 'number', dataset: { noStep: '1' }, value: '3' },
    { type: 'number', autocomplete: 'cc-number', value: '3' },
  ].map(p => makeInput(wrap, p));
  const ok = makeInput(wrap, { id: 'qty', type: 'number', value: '3' });
  const eligible = ev(g, 'uiStepEligible');
  excluded.forEach(el => expect(eligible(el), el.type).toBe(false));
  expect(eligible(ok)).toBe(true);
  expect(eligible(null)).toBe(false);
  expect(eligible(fakeEl('textarea'))).toBe(false);
  ev(g, 'uiStepScan()');
  expect(btnsOf(wrap).length).toBe(2); // 只挂一个该挂的
  excluded.forEach(el => expect(el.dataset.uiStep).toBeUndefined());
});

test('不绑任何按键；框太窄不露面', () => {
  const g = load();
  const wrap = wrapIn(g.body);
  const input = makeInput(wrap, { id: 'qty', type: 'number', value: '3' });
  input.offsetWidth = 70; // 太窄，钮会压住数字
  ev(g, 'uiStepScan()');
  const [minus, plus] = btnsOf(wrap);
  expect(shown(minus)).toBe(false); expect(shown(plus)).toBe(false);
  input.offsetWidth = 220;
  expect(ev(g, 'uiStepOnEvent')({ target: input })).toBe('step-show');
  expect(shown(plus)).toBe(true);
  expect(g.handlers.filter(h => h.type === 'keydown')
    .every(h => !/^uiStep/.test(h.fn.name))).toBe(true);
  expect(BLOCK).not.toMatch(/keydown|Escape/);
});

test('框被摘掉钮跟着清理不残留，框回来只重挂一对', () => {
  const g = load();
  const wrap = wrapIn(g.body);
  const input = makeInput(wrap, { id: 'qty', type: 'number', value: '3' });
  ev(g, 'uiStepScan()');
  expect(btnsOf(wrap).length).toBe(2);
  wrap.removeChild(input);
  expect(btnsOf(wrap).length).toBe(2);
  expect(ev(g, 'uiStepCleanup()')).toBe(1);
  expect(btnsOf(wrap).length).toBe(0);
  expect(input.dataset.uiStep).toBeUndefined();
  wrap.appendChild(input);
  ev(g, 'uiStepScan()'); ev(g, 'uiStepScan()');
  expect(btnsOf(wrap).length).toBe(2);
  expect(shown(btnsOf(wrap)[0])).toBe(true);
});

test('减少动态静止、不落键、不动既有入口、新增文案无架构词', () => {
  const g = load(null, true);
  const wrap = wrapIn(g.body);
  const input = makeInput(wrap, { id: 'qty', type: 'number', value: '3' });
  ev(g, 'uiStepScan()');
  const [, plus] = btnsOf(wrap);
  expect(shown(plus)).toBe(true);
  plus.click();
  expect(input.value).toBe('4');
  expect(ev(g, 'IMMERSION_UI_READY')).toBe(true);
  expect(ev(g, 'typeof uiInstallClearBtn')).toBe('function'); // v2.79 手感照常
  expect(ev(g, 'typeof uiInstallBackTop')).toBe('function'); // v2.78 手感照常
  expect(ev(g, 'typeof uiInstallBusyGuard')).toBe('function'); // v2.77 手感照常
  expect(BLOCK.length).toBeGreaterThan(1000);
  expect(BLOCK).not.toMatch(/localStorage|sessionStorage/);
  for (const w of ['三层架构', 'GOAP', 'Utility AI', '决策引擎', '规则引擎', '状态机', 'LLM',
    '内部模型', '模型口径', '指挥中心', '工作台皮肤', '还没接上', '未接入']) {
    expect(BLOCK, w).not.toContain(w);
  }
});
