/* v3.17 界面深优：江夜柔光，账册有脊（immersion-ui.js）。
 * 在 v3.13 柔光之上：顶栏刻度、左栏与待办金脊、账表横线
 * 与合计双线、装修底条沉底、注脚提亮。逐屏选择器齐全，
 * 纯样式只注入一次、不绑键不落键，启动屏同档提质感。 */
import { test, expect } from 'vitest';
import { createContext, runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const SRC = fs.readFileSync(path.join(SB, 'immersion-ui.js'), 'utf8');
const BLOCK = SRC.slice(SRC.indexOf('/* ---------- v3.17 界面深优'),
  SRC.indexOf('/* ---------- v2.89 界面手感'));
const START = fs.readFileSync(path.join(SB, 'startscreen.js'), 'utf8');
const WB = fs.readFileSync(path.join(SB, 'wb.js'), 'utf8');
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
    activeElement: null, createElement: t => fakeEl(t),
    getElementById: id => head.children.find(c => c.id === id) || null,
    querySelector: () => null, querySelectorAll: () => [],
    addEventListener() {}, removeEventListener() {},
  };
  class FakeMO { observe() {} disconnect() {} }
  const ctx = { console, document, MutationObserver: FakeMO,
    setTimeout, clearTimeout, setInterval: () => 0, clearInterval: () => {},
    matchMedia: q => ({ matches: false, media: q }),
    addEventListener() {}, removeEventListener() {} };
  ctx.window = ctx;
  createContext(ctx);
  runInContext(SRC, ctx, { filename: 'immersion-ui.js' });
  return { ctx, head };
}
const ev = (g, code) => runInContext(code, g.ctx);

test('新块在 v3.13 之后、v2.89 之前，只装一次、不绑键不落键、无实现词', () => {
  const g = load();
  expect(SRC.indexOf('v3.17 界面深优')).toBeGreaterThan(SRC.indexOf('v3.13 界面深优'));
  expect(SRC.indexOf('v3.17 界面深优')).toBeLessThan(SRC.indexOf('v2.89 界面手感'));
  expect(SRC.match(/function uiInstallLayer317/g).length).toBe(1);
  expect(SRC.match(/var UI_LAYER317_CSS/g).length).toBe(1);
  expect(ev(g, 'uiInstallLayer317()')).toBe(false);
  expect(BLOCK).not.toMatch(/keydown|localStorage|sessionStorage/);
  expect(BLOCK).not.toContain('GAME');
  expect(BLOCK).not.toContain('twin_save');
  expect(BLOCK).not.toMatch(ARCH_WORDS);
  expect(BLOCK).not.toMatch(/第\s*\d+\s*天/);
  const style = g.head.children.find(c => c.id === 'uiDeep4Style');
  expect(style).not.toBeNull();
  expect(style.textContent).toBe(ev(g, 'UI_LAYER317_CSS'));
  expect(g.head.children.filter(c => c.id === 'uiDeep4Style').length).toBe(1);
  const ids = g.head.children.map(c => c.id);
  expect(ids.indexOf('uiDeep4Style')).toBeGreaterThan(ids.indexOf('uiDeep3Style'));
  expect(ev(g, 'uiInstallLayer313()')).toBe(false);
  expect(ev(g, 'IMMERSION_UI_READY')).toBe(true);
});

test('江夜令牌齐全，逐屏选择器都在', () => {
  const g = load();
  const css = ev(g, 'UI_LAYER317_CSS');
  for (const tok of ['--ui317-night:#071426', '--ui317-brass:#E8B85C',
    '--ui317-brass-hi:#FFE1A1', '--ui317-jade-deep:#0B3328',
    '--ui317-faint:#A3BAD3', '--ui317-spine:inset 3px 0 0',
    '--ui317-tick:linear-gradient', '--ui317-ring:',
    '--ui317-t-big:21px', '--ui317-t-title:15.5px',
    '--ui317-dur:.18s', '--ui317-ease:cubic-bezier'])
    expect(css).toContain(tok);
  // 顶栏/左栏/地图/城市面板/底卡
  for (const sel of ['#top{', '.tstat .v{', '.spd button.on{', '#ticker{',
    '#rail button.on{', '#districts button.on{', '#mapTools button.on{',
    '#tradeCard .tn{', '.cityHead .cn{', '.cpRow b{', '.bcard h3,',
    '.todoRow{', '#oppCard .ot{'])
    expect(css).toContain(sel);
  // 总部14中心/部门工作台
  for (const sel of ['#sheet .sh .st{', '#sheet .sh .ss{', '.crumb{',
    '#sheetTabs button{', '.miniCard h4{', '.kpiS .v{', '.kvR b{',
    '.dept,.camp,.revCard{', '.orgNode.gold{', '.wbNav button.on{',
    '.kbCard{', '.pipeNode.on,.apprLv.on{'])
    expect(css).toContain(sel);
  // 门店3D装修/资本市场/私人银行/创始人房产/设置
  for (const sel of ['.d3-btn,.hd3-btn{', '.d3-tab,.hd3-tab{',
    '.d3-title,.hd3-title{', '.d3-bottom,.hd3-bottom{',
    '.cap-table-wrap{', 'table.pl caption,table.tbl caption{',
    'table.pl tfoot td,table.tbl tfoot td{', '.setRow{', '.tgl{',
    '.formGrid label{'])
    expect(css).toContain(sel);
  // 弹窗/待办/来信/空态/轻提示
  for (const sel of ['.imm-dialog{', '.imm-title{', '.imm-opt{',
    '.imm-qrow{', '.imm-empty{', '.imm-letter{', '#toast{',
    '#evPanel .ev{', '#immQueueHost .imm-queue{'])
    expect(css).toContain(sel);
  // 账册双线封口与金脊是这一档的记号
  expect(css).toContain('border-top:3px double');
  expect(css).toContain('box-shadow:var(--ui317-spine)');
});

test('手感规矩：焦点双圈、禁用明说、长文截断、金额不截、减少动态静止', () => {
  const g = load();
  const css = ev(g, 'UI_LAYER317_CSS');
  expect(css).toContain('box-shadow:var(--ui317-ring)');
  expect(css).not.toContain('outline:none');
  expect(css).toContain('button[aria-current="true"]');
  expect(css).toContain('button[aria-selected="true"]');
  expect(css).toContain('.wbNav button:disabled');
  expect(css).toContain('cursor:not-allowed');
  expect(css).toContain('-webkit-line-clamp:2');
  expect(css).toContain('text-wrap:pretty');
  expect(css).toContain('overflow-wrap:break-word');
  expect(css).toContain('min-width:0');
  expect(css).toContain('overscroll-behavior:contain');
  expect(css).toContain('.kpiS .v{font-size:clamp(');
  expect(css).not.toMatch(/\.kpiS \.v\{[^}]*ellipsis/);
  expect(css).not.toMatch(/\.tstat \.v\{[^}]*ellipsis/);
  expect(css).toContain('accent-color:var(--ui317-brass)');
  expect(css).toContain('@media (hover:hover)');
  expect(css).toContain('@media (hover:none)');
  expect(css).toContain('@media (prefers-reduced-motion:reduce)');
  expect(css).not.toContain('transition:all');
  for (const m of css.matchAll(/transition:([^;}]+)/g))
    expect(m[1]).toMatch(/^(none|transform|opacity)/);
  expect((css.match(/{/g) || []).length).toBe((css.match(/}/g) || []).length);
});

test('启动屏同档提质感，拼出文案无实现词无裸天数', () => {
  expect(START).toContain('v3.17 提质感');
  expect(START).toContain('inset 3px 0 0 rgba(232,184,92,.72)');
  const ctx = { console, setTimeout, clearTimeout };
  createContext(ctx);
  runInContext(START, ctx, { filename: 'startscreen.js' });
  const html = runInContext("startScreenHTML(null, 'v3.17')", ctx);
  const css = runInContext('startScreenCSS()', ctx);
  expect(html).not.toMatch(ARCH_WORDS);
  expect(html).not.toMatch(/第\s*\d+\s*天/);
  expect(css).toContain('inset 3px 0 0 rgba(232,184,92,.72)');
  expect((css.match(/{/g) || []).length).toBe((css.match(/}/g) || []).length);
});

test('工作台积压提醒挂载行无实现词，页眉口径不回退', () => {
  const lines = WB.split('\n').filter(l => l.includes('apprDragView'));
  expect(lines.length).toBe(1);
  expect(lines[0]).toContain('role="status"');
  expect(lines[0]).not.toMatch(ARCH_WORDS);
  expect(WB).toContain("'行无疆总部 › ' + d.name");
});
