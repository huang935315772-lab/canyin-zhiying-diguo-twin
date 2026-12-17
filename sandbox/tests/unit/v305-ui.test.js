/* v3.05 界面深优：全屏一套样子（immersion-ui.js）。
 * 间距、圆角、字号、颜色收成一套，顶栏/左栏/地图/城市
 * 面板/底卡/总部各中心/门店/行情/私人银行/创始人/设置/
 * 弹窗待办共用同一套卡片、按钮、徽标、账表与空态。
 * 纯样式层：只注入一次、不绑按键、不落存档键、不改字数，
 * 键盘焦点有金圈，减少动态下静止。 */
import { test, expect } from 'vitest';
import { createContext, runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const SRC = fs.readFileSync(
  path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', 'immersion-ui.js'), 'utf8');
const BLOCK = SRC.slice(SRC.indexOf('/* ---------- v3.05 界面深优'),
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

test('新块在 v2.89 之前、只装一次、不绑键不落键、无实现词', () => {
  const g = load();
  expect(SRC.indexOf('v3.05 界面深优')).toBeGreaterThan(0);
  expect(SRC.indexOf('v3.05 界面深优')).toBeLessThan(SRC.indexOf('v2.89 界面手感'));
  expect(SRC.match(/function uiInstallDeep/g).length).toBe(1);
  expect(SRC.match(/var UI_DEEP_CSS/g).length).toBe(1);
  expect(ev(g, 'uiInstallDeep()')).toBe(false); // 只装一次
  expect(BLOCK).not.toMatch(/keydown|localStorage|sessionStorage/);
  expect(BLOCK).not.toContain('GAME');
  expect(BLOCK).not.toContain('twin_save');
  expect(BLOCK).not.toMatch(ARCH_WORDS);
  const style = g.head.children.find(c => c.id === 'uiDeepStyle');
  expect(style).not.toBeNull();
  expect(style.textContent).toBe(ev(g, 'UI_DEEP_CSS'));
  expect(g.head.children.filter(c => c.id === 'uiDeepStyle').length).toBe(1);
});

test('一套样子：间距圆角色板齐全，逐屏选择器都在', () => {
  const g = load();
  const css = ev(g, 'UI_DEEP_CSS');
  // 间距阶梯与圆角阶梯、暖金与墨绿
  for (const tok of ['--ui305-s1:4px', '--ui305-s2:8px', '--ui305-s3:12px',
    '--ui305-s4:16px', '--ui305-s5:20px', '--ui305-r1:8px', '--ui305-r2:12px',
    '--ui305-r3:16px', '--ui305-gold:#F09A1F', '--ui305-jade:#2FBF8F',
    '--ui305-jade-deep:#0E3B2E']) expect(css).toContain(tok);
  // 顶栏/左栏/地图/城市面板/底卡
  for (const sel of ['#top{', '.tstat{', '.tbtn{', '#rail button.on{', '#ticker{',
    '#districts button{', '#mapTools button{', '#tradeCard{', '#cityPanel{',
    '.cpRow b', '.cpTbl', '.bcard{', '.kpi3{', '.rankRow', '.todoRow', '.badge{', '#oppCard{'])
    expect(css).toContain(sel);
  // 大页共用：总部各中心/门店/行情/私人银行/创始人/设置
  for (const sel of ['#sheet{', '#sheet .sh .st{', '#sheet .sh .ss{', '#sheetTabs button.on{',
    '#sheetBody{', '.miniCard{', '.kpiS{', '.kvR b', '.dept', '.kbCard{', '.orgNode{',
    '.wbNav button.on{', '.pipeNode', '.actBtn{', '.actBtn:disabled{', '.pill{',
    '.alertChip{', 'table.pl th', 'table.pl td.r', 'table.tbl', '.tabulator{',
    '.toolbar select', '.formGrid input', '.setRow{', '.tgl.on{', '.bar2 i'])
    expect(css).toContain(sel);
  // 弹窗/待办/空态/轻提示
  for (const sel of ['.imm-dialog{', '.imm-opt{', '.imm-qrow', '.imm-pay-amt',
    '.imm-empty{', '#toast{', '#evPanel{'])
    expect(css).toContain(sel);
});

test('手感与规矩：焦点金圈、数字对齐、滚动条、减少动态静止', () => {
  const g = load();
  const css = ev(g, 'UI_DEEP_CSS');
  expect(css).toContain('button:focus-visible');
  expect(css).toContain('outline:2px solid var(--ui305-gold2)');
  expect(css).toContain('font-variant-numeric:tabular-nums');
  expect(css).toContain('text-wrap:balance');
  expect(css).toContain('min-width:0');
  expect(css).toContain('overscroll-behavior:contain');
  expect(css).toContain('::-webkit-scrollbar-thumb');
  expect(css).toContain('color-scheme:dark');
  expect(css).toContain('touch-action:manipulation');
  expect(css).toContain('@media (prefers-reduced-motion:reduce)');
  expect(css).not.toContain('transition:all');
  expect(css).not.toContain('outline:none}'); // 焦点不许被抹掉（表单焦点另有金圈）
  // 花括号成对，不留半截样式
  expect((css.match(/{/g) || []).length).toBe((css.match(/}/g) || []).length);
  // 既有界面手感照常
  expect(ev(g, 'IMMERSION_UI_READY')).toBe(true);
  expect(ev(g, 'uiInstallCrosshair()')).toBe(false);
});
