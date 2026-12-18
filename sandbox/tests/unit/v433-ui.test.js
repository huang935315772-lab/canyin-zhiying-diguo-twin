/* twin v4.33 界面深查修复：功能页右缘不裁切、
 * 提醒条不压功能页、动态条不下溢、总部提示行
 * 不半行裁切、门店名单打不开时兜底摆名单。
 * 实现随 sandbox/ui433.js（标记之间截取）。 */
import { test, expect } from 'vitest';
import { createContext, runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const SRC_ALL = fs.readFileSync(path.join(SB, 'ui433.js'), 'utf8');
const _a = SRC_ALL.indexOf('/* ================= 界面深查修复（sandbox/ui433.js）v4.33');
const _b = SRC_ALL.indexOf('/* ================= 界面深查修复结束 v4.33');
const SRC = (_a >= 0 && _b > _a) ? SRC_ALL.slice(_a, _b) : '';

function fakeEl(tag) {
  const el = { tagName: (tag || 'div').toUpperCase(), id: '',
    className: '', textContent: '', innerHTML: '', children: [],
    style: {}, dataset: {}, parentNode: null, listeners: {},
    appendChild(c) { c.parentNode = el; el.children.push(c); return c; },
    setAttribute(k, v) { el[k] = String(v); },
    addEventListener(t, fn) { (el.listeners[t] = el.listeners[t] || []).push(fn); },
  };
  return el;
}
function setup() {
  const byId = {};
  const head = fakeEl('head');
  const document = {
    head,
    getElementById: id => byId[id] ||
      head.children.find(c => c.id === id) || null,
    createElement: tag => fakeEl(tag),
  };
  const ctx = createContext({ document, console, setInterval: () => 0 });
  runInContext(SRC, ctx, { filename: 'ui433.js' });
  return { ctx, byId, head };
}

test('标记块完整，自执行只摆一份样式', () => {
  expect(SRC).toContain('ui433Install();');
  const { ctx, head } = setup();
  expect(head.children.filter(c => c.id === 'ui433-style').length).toBe(1);
  ctx.ui433Install(); ctx.ui433Mount(); ctx.ui433Init();
  expect(head.children.filter(c => c.id === 'ui433-style').length).toBe(1);
});

test('功能页宽：1280/1440 左让118后右缘不出屏', () => {
  const { ctx } = setup();
  expect(ctx.ui433SheetWidth(1280)).toBe(1138);
  expect(ctx.ui433SheetWidth(1440)).toBe(1298);
  expect(ctx.ui433SheetWidth(1920)).toBe(1380);
  expect(ctx.ui433SheetFits(1280)).toBe(true);
  expect(ctx.ui433SheetFits(1440)).toBe(true);
  expect(ctx.UI433_CSS).toContain(
    '#sheet{width:min(1380px,calc(100vw - 142px))!important');
  expect(ctx.UI433_CSS).toContain('padding:70px 12px 12px 118px!important');
});

test('提醒条退到功能页之下，动态条给足高，总部条不限高', () => {
  const { ctx } = setup();
  expect(ctx.UI433_CSS).toContain('z-index:640!important');
  expect(ctx.UI433_CSS).toContain('left:118px!important');
  expect(ctx.UI433_CSS).toContain(
    'grid-template-rows:58px minmax(0,1fr) 172px 46px!important');
  expect(ctx.UI433_CSS).toContain('#hqsplit370Bar{max-height:none!important');
  expect(ctx.UI433_CSS).toContain('position:static!important');
});

test('门店名单打不开：按门店账兜底摆表，不空下半页', () => {
  const { ctx } = setup();
  const el = fakeEl('div');
  el.textContent = '门店名单暂时打不开，稍后再进来看';
  const list = [
    { id: 1, name: '行无疆·上海1店', mgr: '赵明轩', city: '上海',
      zone: '交通枢纽', revenue: 11614, profit: 1715, area: 120,
      status: '营业中', rating: 4.4, health: 92, cert: '齐全' },
    { id: 2, name: '行无疆·北京1店', mgr: '何丽娜', city: '北京',
      zone: '大学城', revenue: 22922, profit: -300, area: 210,
      rating: 4.6, health: 88, cert: '健康证 3 人待续' },
  ];
  expect(ctx.ui433RescueStoreList(el, list)).toBe(true);
  expect(el.innerHTML).toContain('行无疆·上海1店');
  expect(el.innerHTML).toContain('赵明轩');
  expect(el.innerHTML).toContain('¥11,614');
  expect(el.innerHTML).toContain('健康证 3 人待续');
  expect(el.innerHTML).not.toContain('暂时打不开');
  /* 已摆好不再重摆 */
  expect(ctx.ui433RescueStoreList(el, list)).toBe(false);
});

test('名单已正常打开或没账时不乱动', () => {
  const { ctx } = setup();
  const ok = fakeEl('div');
  ok.textContent = '门店 店长 行无疆·上海1店';
  ok.innerHTML = '<div>已摆好</div>';
  expect(ctx.ui433RescueStoreList(ok, [{ id: 1, name: 'x' }])).toBe(false);
  expect(ok.innerHTML).toBe('<div>已摆好</div>');
  const bad = fakeEl('div');
  bad.textContent = '门店名单暂时打不开，稍后再进来看';
  expect(ctx.ui433RescueStoreList(bad, null)).toBe(false);
  expect(ctx.ui433RescueStoreList(bad, [])).toBe(false);
});

test('兜底行转义店名，缺格明说暂缺', () => {
  const { ctx } = setup();
  const html = ctx.ui433StoreRowsHTML([
    { id: 3, name: '<b>店</b>', revenue: 0, profit: 0 }]);
  expect(html).toContain('&lt;b&gt;店&lt;/b&gt;');
  expect(html).toContain('暂缺');
  expect(html).not.toContain('<b>店</b>');
});

test('表格件提前备好只备一份', () => {
  const { ctx, head } = setup();
  const preloads = head.children.filter(
    c => c.id === 'ui433-tabulator-preload');
  expect(preloads.length).toBe(1);
  expect(preloads[0].src).toBe('vendor/tabulator.min.js');
  ctx.ui433Install();
  expect(head.children.filter(
    c => c.id === 'ui433-tabulator-preload').length).toBe(1);
});
