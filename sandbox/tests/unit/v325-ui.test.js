/* v3.25 界面深优：铜牌刻度（immersion-ui.js + startscreen.js）
 * 与等位安抚对账牌（queue-care-ops.js，真账版）。
 * 样式层逐屏选择器齐全、只装一次、不绑键不落键；对账牌
 * 只读排队峰值/座位/排队法子现账，点选换店不进存档。 */
import { test, expect } from 'vitest';
import { createContext, runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const SRC = fs.readFileSync(path.join(SB, 'immersion-ui.js'), 'utf8');
const BLOCK = SRC.slice(SRC.indexOf('/* ---------- v3.25 界面深优'),
  SRC.indexOf('/* ---------- v2.89 界面手感'));
const START = fs.readFileSync(path.join(SB, 'startscreen.js'), 'utf8');
const QCARE = fs.readFileSync(path.join(SB, 'queue-care-ops.js'), 'utf8');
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

test('新块在 v3.21 之后、v2.89 之前，只装一次、不绑键不落键、无实现词', () => {
  const g = load();
  expect(SRC.indexOf('v3.25 界面深优')).toBeGreaterThan(SRC.indexOf('v3.21 界面深优'));
  expect(SRC.indexOf('v3.25 界面深优')).toBeLessThan(SRC.indexOf('v2.89 界面手感'));
  expect(SRC.match(/function uiInstallLayer325/g).length).toBe(1);
  expect(SRC.match(/var UI_LAYER325_CSS/g).length).toBe(1);
  expect(ev(g, 'uiInstallLayer325()')).toBe(false);
  expect(BLOCK).not.toMatch(/keydown|localStorage|sessionStorage/);
  expect(BLOCK).not.toContain('GAME');
  expect(BLOCK).not.toContain('twin_save');
  expect(BLOCK).not.toMatch(ARCH_WORDS);
  expect(BLOCK).not.toMatch(/第\s*\d+\s*天/);
  const style = g.head.children.find(c => c.id === 'uiDeep6Style');
  expect(style).not.toBeNull();
  expect(style.textContent).toBe(ev(g, 'UI_LAYER325_CSS'));
  expect(g.head.children.filter(c => c.id === 'uiDeep6Style').length).toBe(1);
  const ids = g.head.children.map(c => c.id);
  expect(ids.indexOf('uiDeep6Style')).toBeGreaterThan(ids.indexOf('uiDeep5Style'));
  expect(ev(g, 'IMMERSION_UI_READY')).toBe(true);
});

test('铜牌令牌齐全，逐屏选择器都在', () => {
  const g = load();
  const css = ev(g, 'UI_LAYER325_CSS');
  for (const tok of ['--ui325-copper:#D9A45B', '--ui325-copper-hi:#FFE9BC',
    '--ui325-jade:#2FBF9B', '--ui325-emboss:inset 0 1px 0',
    '--ui325-tick:repeating-linear-gradient', '--ui325-ring:',
    '--ui325-glass:rgba(10,28,52,.72)', '--ui325-dur:.16s'])
    expect(css).toContain(tok);
  for (const sel of ['#top{', '.tstat .v{', '.spd button.on{', '#ticker{',
    '#rail button.on{', '#districts button.on{', '#mapTools button.on{',
    '#tradeCard .tn{', '.cityHead .cn{', '.cpRow b{', '.bcard h3,',
    '.todoRow{', '#oppCard .ot{'])
    expect(css).toContain(sel);
  for (const sel of ['#sheet .sh .st{', '#sheet .sh .ss{', '.crumb{',
    '#sheetTabs button.on{', '.miniCard h4{', '.kpiS .v{', '.kvR b{',
    '.dept,.camp,.revCard{', '.orgNode.gold{', '.wbNav button.on{',
    '.kbCard{', '.pipeNode.on,.apprLv.on{'])
    expect(css).toContain(sel);
  for (const sel of ['.d3-btn,.hd3-btn{', '.d3-tab,.hd3-tab{',
    '.d3-swatch.on,.hd3-swatch.on{', '.d3-title,.hd3-title{',
    '.d3-bottom,.hd3-bottom{', '.cap-table-wrap{',
    'table.pl caption,table.tbl caption{',
    'table.pl tfoot td,table.tbl tfoot td{', '.setRow{', '.tgl{',
    '.formGrid label{'])
    expect(css).toContain(sel);
  for (const sel of ['.imm-dialog{', '.imm-title{', '.imm-opt{',
    '.imm-qrow{', '.imm-empty{', '.imm-letter{', '#toast{',
    '#evPanel .ev{', '#immQueueHost .imm-queue{',
    '#twin-start-screen .ss-ledger{', '.qcare325-row.on{',
    '.qcare325-pick{', '.qcare325-bar i{', '.qcare325-line b{'])
    expect(css).toContain(sel);
  expect(css).toContain('border-top:3px double');
  expect(css).toContain('backdrop-filter:blur(8px)'); // 装修工具磨砂玻璃
});

test('手感规矩：44px、焦点双圈、选中浮雕、金额不截、减少动态静止', () => {
  const g = load();
  const css = ev(g, 'UI_LAYER325_CSS');
  expect(css).toContain('box-shadow:var(--ui325-ring)');
  expect(css).not.toContain('outline:none');
  expect(css).toContain('button[aria-current="true"]');
  expect(css).toContain('button[aria-selected="true"]');
  expect(css).toContain('button[aria-pressed="true"]');
  expect(css).toContain('box-shadow:var(--ui325-emboss)');
  // 触控目标：主要可点处至少 44px
  for (const sel of ['.tbtn{min-height:44px', '.spd button{min-height:44px',
    '#districts button{min-height:44px', '#mapTools button{min-height:44px',
    '#sheetTabs button{min-height:44px', '.wbNav button{min-height:44px',
    '.actBtn{min-height:44px', '.d3-btn,.hd3-btn{min-height:44px',
    '.d3-swatch,.hd3-swatch{min-width:44px;min-height:44px',
    '.tgl{min-width:52px;min-height:44px', '.qcare325-pick{',
    'min-height:48px'])
    expect(css).toContain(sel);
  expect(css).toContain('touch-action:manipulation');
  expect(css).toContain('.wbNav button:disabled');
  expect(css).toContain('cursor:not-allowed');
  expect(css).toContain('-webkit-line-clamp:2');
  expect(css).toContain('text-overflow:ellipsis');
  expect(css).toContain('text-wrap:pretty');
  expect(css).toContain('overflow-wrap:break-word');
  expect(css).toContain('min-width:0');
  expect(css).toContain('overscroll-behavior:contain');
  expect(css).toContain('font-variant-numeric:tabular-nums');
  // 金额永不截：大数字只缩字号、不加省略号
  expect(css).toContain('.kpiS .v{white-space:nowrap');
  expect(css).not.toMatch(/\.kpiS \.v\{[^}]*ellipsis/);
  expect(css).not.toMatch(/\.tstat \.v\{[^}]*ellipsis/);
  expect(css).not.toMatch(/\.qcare325-amt\{[^}]*ellipsis/);
  expect(css).toContain('accent-color:var(--ui325-jade)');
  expect(css).toContain('@media (hover:hover)');
  expect(css).toContain('@media (hover:none)');
  expect(css).toContain('@media (prefers-reduced-motion:reduce)');
  expect(css).not.toContain('transition:all');
  for (const m of css.matchAll(/transition:([^;}]+)/g))
    expect(m[1]).toMatch(/^(none|transform|opacity)/);
  expect((css.match(/{/g) || []).length).toBe((css.match(/}/g) || []).length);
});

test('启动屏同档提质感，拼出文案无实现词无裸天数', () => {
  expect(START).toContain('v3.25 提质感');
  expect(START).toContain('rgba(217,164,91,.82)');
  const ctx = { console, setTimeout, clearTimeout };
  createContext(ctx);
  runInContext(START, ctx, { filename: 'startscreen.js' });
  const html = runInContext("startScreenHTML(null, 'v3.25')", ctx);
  const css = runInContext('startScreenCSS()', ctx);
  expect(html).not.toMatch(ARCH_WORDS);
  expect(html).not.toMatch(/第\s*\d+\s*天/);
  expect(css).toContain('rgba(217,164,91,.82)');
  expect(css).toContain('font-variant-numeric:tabular-nums');
  expect((css.match(/{/g) || []).length).toBe((css.match(/}/g) || []).length);
});

/* —— 等位安抚对账牌：真峰值、真座位、真排队法子 —— */
function loadQcare() {
  const ctx = { console, setTimeout, clearTimeout };
  ctx.window = ctx;
  ctx.GAME = { state: {
    time: { day: 214 },
    money: { cash: 500000 },
    stores: { list: [
      { id: 1, name: '行无疆·广州1店（体育西路旗舰店）', status: '营业中', seats: 80 },
      { id: 2, name: '行无疆·客村店', status: '营业中', seats: 60 } ] },
    customers: { journey: { stores: {
      1: { peakQueue: 52, peakDay: 214, queueLevel: 0 },
      2: { peakQueue: 5, peakDay: 214, queueLevel: 2 } } } },
  }, mut: { money: { spend: () => true } } };
  createContext(ctx);
  runInContext(QCARE, ctx, { filename: 'queue-care-ops.js' });
  return ctx;
}

test('对账牌读真账：峰值座位法子花费对得上，点选不进存档', () => {
  const ctx = loadQcare();
  const v = JSON.parse(runInContext('JSON.stringify(queueCareView(1))', ctx));
  expect(v.peak).toBe(52);
  expect(v.seats).toBe(80);
  expect(v.need).toBe(12);
  expect(v.queueName).toBe('现场排队');
  expect(v.cost).toBe(120 + 52 * 6);
  expect(v.can).toBe(true);
  // 只看不落键
  expect(runInContext('GAME.state.cross', ctx)).toBeUndefined();
  runInContext('queueCarePick(1)', ctx);
  const html = runInContext('queueCareHTML()', ctx);
  expect(html).toContain('qcare325-detail');
  expect(html).toContain('52 / 80 人');
  expect(html).toContain('aria-pressed="true"');
  expect(html).toContain('● ');
  expect(html).toContain('title="行无疆·广州1店（体育西路旗舰店）"');
  expect(html).not.toMatch(ARCH_WORDS);
  expect(html).not.toMatch(/第\s*\d+\s*天/);
  expect(runInContext('GAME.state.cross', ctx)).toBeUndefined();
  // 峰值没过门槛的店明说不用花钱
  runInContext('queueCarePick(2)', ctx);
  const html2 = runInContext('queueCareHTML()', ctx);
  expect(html2).toContain('还没到要专门安抚的份上');
  expect(html2).toContain('手机取号');
});
