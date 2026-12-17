/* v3.09 界面深优：层级再分明一档（immersion-ui.js）。
 * 在 v3.05 一套样子之上：阴影三层、细线实虚、涨跌提醒
 * 固定色、动效只走位移与透明。顶栏/左栏/地图/城市面板/
 * 总部各中心/部门工作台/门店装修/行情/私人银行/创始人/
 * 房产/设置/弹窗待办来信逐屏对齐。纯样式层：只注入一次、
 * 不绑按键、不落存档键、不改字数，键盘焦点有金圈，
 * 减少动态下静止。 */
import { test, expect } from 'vitest';
import { createContext, runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const SRC = fs.readFileSync(
  path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', 'immersion-ui.js'), 'utf8');
const BLOCK = SRC.slice(SRC.indexOf('/* ---------- v3.09 界面深优'),
  SRC.indexOf('/* ---------- v2.89 界面手感'));
const ARCH_WORDS = /状态机|决策引擎|规则引擎|模型口径|内部模型|工作台皮肤|指挥中心|LLM|GOAP|模块|接口|数据库|缓存|渲染|组件|引擎|算法|系数|因子/;

function fakeEl(tag) {
  const el = {
    tagName: (tag || 'div').toUpperCase(), id: '', textContent: '',
    children: [], parentNode: null, style: {}, dataset: {},
    appendChild(c) { c.parentNode = el; el.children.push(c); return c; },
    removeChild(c) { el.children = el.children.filter(x => x !== c); return c; },
    addEventListener() {}, removeEventListener() {},
    querySelector() { return null; }, querySelectorAll() { return []; },
    setAttribute() {}, getAttribute() { return null; },
  };
  el.classList = { add() {}, remove() {}, contains() { return false; }, toggle() {} };
  return el;
}

function load() {
  const head = fakeEl('head'), body = fakeEl('body');
  const document = {
    readyState: 'complete', head, body, documentElement: fakeEl('html'),
    activeElement: null,
    createElement: t => fakeEl(t),
    getElementById: id => head.children.find(c => c.id === id) || null,
    querySelector: () => null, querySelectorAll: () => [],
    addEventListener() {}, removeEventListener() {},
  };
  class FakeMO { observe() {} disconnect() {} }
  const ctx = {
    console, document, MutationObserver: FakeMO,
    setTimeout, clearTimeout, setInterval: () => 0, clearInterval: () => {},
    matchMedia: q => ({ matches: false, media: q }),
    addEventListener() {}, removeEventListener() {},
  };
  ctx.window = ctx;
  createContext(ctx);
  runInContext(SRC, ctx, { filename: 'immersion-ui.js' });
  return { ctx, head };
}
const ev = (g, code) => runInContext(code, g.ctx);

test('新块在 v3.05 之后、v2.89 之前，只装一次、不绑键不落键、无实现词', () => {
  const g = load();
  expect(SRC.indexOf('v3.09 界面深优')).toBeGreaterThan(SRC.indexOf('v3.05 界面深优'));
  expect(SRC.indexOf('v3.09 界面深优')).toBeLessThan(SRC.indexOf('v2.89 界面手感'));
  expect(SRC.match(/function uiInstallLayer309/g).length).toBe(1);
  expect(SRC.match(/var UI_LAYER309_CSS/g).length).toBe(1);
  expect(ev(g, 'uiInstallLayer309()')).toBe(false); // 只装一次
  expect(BLOCK).not.toMatch(/keydown|localStorage|sessionStorage/);
  expect(BLOCK).not.toContain('GAME');
  expect(BLOCK).not.toContain('twin_save');
  expect(BLOCK).not.toMatch(ARCH_WORDS);
  expect(BLOCK).not.toMatch(/第\s*\d+\s*天/); // 无裸「第X天」
  const style = g.head.children.find(c => c.id === 'uiDeep2Style');
  expect(style).not.toBeNull();
  expect(style.textContent).toBe(ev(g, 'UI_LAYER309_CSS'));
  expect(g.head.children.filter(c => c.id === 'uiDeep2Style').length).toBe(1);
  // 注入顺序在 v3.05 之后，同等分量时新一档说了算
  const ids = g.head.children.map(c => c.id);
  expect(ids.indexOf('uiDeep2Style')).toBeGreaterThan(ids.indexOf('uiDeepStyle'));
});

test('层级令牌齐全，逐屏选择器都在', () => {
  const g = load();
  const css = ev(g, 'UI_LAYER309_CSS');
  for (const tok of ['--ui309-e1:', '--ui309-e2:', '--ui309-e3:',
    '--ui309-hair:', '--ui309-hair-strong:', '--ui309-mut:', '--ui309-faint:',
    '--ui309-up:#3ED598', '--ui309-down:#FF7A7A', '--ui309-warn:#FFC24D',
    '--ui309-ring:', '--ui309-dur:.16s', '--ui309-ease:cubic-bezier'])
    expect(css).toContain(tok);
  // 顶栏/左栏/地图/城市面板/底卡
  for (const sel of ['.tstat:hover{', '.tstat .v{', '.spd button.on{', '#ticker{',
    '#rail button:hover{', '#rail button.on{', '#districts button.on{',
    '#mapTools button.on{', '#tradeCard .tr{', '.cpRow{', '.cpTbl tbody tr:hover',
    '.bcard h3', '.rankRow:hover', '.kpi3 .v{'])
    expect(css).toContain(sel);
  // 总部各中心/部门工作台
  for (const sel of ['#sheet .sh{', '#sheetBody h3{', '.miniCard h4{', '.kpiS .v{',
    '.kvR{', '.dept', '.orgNode:hover{', '.wbBody{', '.kbCol{', '.kbCard{',
    '.pipeNode.on', '.staffBar{'])
    expect(css).toContain(sel);
  // 门店装修/行情/私人银行/创始人/房产/设置
  for (const sel of ['.d3-btn.on', '.hd3-btn.on', '.d3-tab.on', '.hd3-tab.on',
    '.d3-card:hover', '.d3-swatch:hover', '.d3-stats', '.d3-toast',
    '.cap-table-wrap{', 'table.pl thead th,', 'table.tbl tbody tr:hover',
    '.pill.warn{', '.pill.gold{', '.alertChip.warn{', '.setRow{', '.tgl:focus-visible{'])
    expect(css).toContain(sel);
  // 弹窗/待办/来信/空态/轻提示
  for (const sel of ['.imm-overlay{', '.imm-dialog{', '.imm-opt:focus-visible{',
    '.imm-letter{', '.imm-empty{', '#toast{', '#evPanel .ev{'])
    expect(css).toContain(sel);
});

test('手感与规矩：焦点金圈、长文截断、动效克制、减少动态静止', () => {
  const g = load();
  const css = ev(g, 'UI_LAYER309_CSS');
  expect(css).toContain('-webkit-tap-highlight-color');
  expect(css).toContain('scroll-margin-top:14px');
  expect(css).toContain(':focus-within');
  expect(css).toContain('text-overflow:ellipsis');
  expect(css).toContain('font-variant-numeric:tabular-nums');
  expect(css).toContain('text-wrap:balance');
  expect(css).toContain('overscroll-behavior:contain');
  expect(css).toContain('@media (prefers-reduced-motion:reduce)');
  expect(css).not.toContain('transition:all');
  expect(css).not.toContain('outline:none');
  expect((css.match(/{/g) || []).length).toBe((css.match(/}/g) || []).length);
  // 既有两档照常
  expect(ev(g, 'uiInstallDeep()')).toBe(false);
  expect(ev(g, 'IMMERSION_UI_READY')).toBe(true);
});
