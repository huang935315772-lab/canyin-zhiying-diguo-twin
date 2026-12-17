/* v3.13 界面深优：柔光一档，字与数各就其位（immersion-ui.js）。
 * 在 v3.05 一套样子、v3.09 层级之上：卡面暖白柔光顶边、
 * 字分四档、注脚提亮、长名两行截断、数字等宽不截断、
 * 悬停只给真鼠标、禁用明说、焦点双圈、选中不只靠颜色。
 * 启动屏同档提质感（startscreen.js），工作台与总部导航
 * 补选中标记与空态（wb.js / hq.js）。纯样式层：只注入
 * 一次、不绑按键、不落存档键、不改字数，减少动态静止。 */
import { test, expect } from 'vitest';
import { createContext, runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const SRC = fs.readFileSync(path.join(SB, 'immersion-ui.js'), 'utf8');
const BLOCK = SRC.slice(SRC.indexOf('/* ---------- v3.13 界面深优'),
  SRC.indexOf('/* ---------- v2.89 界面手感'));
const START = fs.readFileSync(path.join(SB, 'startscreen.js'), 'utf8');
const WB = fs.readFileSync(path.join(SB, 'wb.js'), 'utf8');
const HQ = fs.readFileSync(path.join(SB, 'hq.js'), 'utf8');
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

test('新块在 v3.09 之后、v2.89 之前，只装一次、不绑键不落键、无实现词', () => {
  const g = load();
  expect(SRC.indexOf('v3.13 界面深优')).toBeGreaterThan(SRC.indexOf('v3.09 界面深优'));
  expect(SRC.indexOf('v3.13 界面深优')).toBeLessThan(SRC.indexOf('v2.89 界面手感'));
  expect(SRC.match(/function uiInstallLayer313/g).length).toBe(1);
  expect(SRC.match(/var UI_LAYER313_CSS/g).length).toBe(1);
  expect(ev(g, 'uiInstallLayer313()')).toBe(false); // 只装一次
  expect(BLOCK).not.toMatch(/keydown|localStorage|sessionStorage/);
  expect(BLOCK).not.toContain('GAME');
  expect(BLOCK).not.toContain('twin_save');
  expect(BLOCK).not.toMatch(ARCH_WORDS);
  expect(BLOCK).not.toMatch(/第\s*\d+\s*天/); // 无裸「第X天」
  const style = g.head.children.find(c => c.id === 'uiDeep3Style');
  expect(style).not.toBeNull();
  expect(style.textContent).toBe(ev(g, 'UI_LAYER313_CSS'));
  expect(g.head.children.filter(c => c.id === 'uiDeep3Style').length).toBe(1);
  // 注入顺序在 v3.09 之后，同等分量时新一档说了算
  const ids = g.head.children.map(c => c.id);
  expect(ids.indexOf('uiDeep3Style')).toBeGreaterThan(ids.indexOf('uiDeep2Style'));
  expect(ids.indexOf('uiDeep2Style')).toBeGreaterThan(ids.indexOf('uiDeepStyle'));
});

test('柔光与字档令牌齐全，逐屏选择器都在', () => {
  const g = load();
  const css = ev(g, 'UI_LAYER313_CSS');
  for (const tok of ['--ui313-ink:', '--ui313-mut:', '--ui313-faint:#97AEC9',
    '--ui313-gold:', '--ui313-jade:', '--ui313-jade-deep:#0E3B2E',
    '--ui313-sheen:inset 0 1px 0', '--ui313-ring:',
    '--ui313-t-big:20px', '--ui313-t-title:15px',
    '--ui313-t-body:13px', '--ui313-t-note:11.5px',
    '--ui313-dur:.18s', '--ui313-ease:cubic-bezier'])
    expect(css).toContain(tok);
  // 顶栏/左栏/地图/城市面板/底卡
  for (const sel of ['#top{', '.tstat .v{', '.spd button{', '#ticker{',
    '#rail button.on{', '#districts button{', '#mapTools button{',
    '#tradeCard .tn{', '.cityHead .cn{', '.cpRow b{', '.bcard h3,',
    '.rankRow .rn,.todoRow .tg{', '#oppCard .ot{'])
    expect(css).toContain(sel);
  // 总部各中心/部门工作台
  for (const sel of ['#sheet .sh .st{', '#sheet .sh .ss{', '.crumb{',
    '#sheetTabs button{', '.miniCard h4{', '.kpiS .v{', '.kvR b{',
    '.dept,.camp,.revCard{', '.orgNode.gold{', '.wbNav button.on{',
    '.kbCard .sn,.kbCard .rc{', '.pipeNode,.apprLv{'])
    expect(css).toContain(sel);
  // 门店装修/行情/私人银行/创始人/房产/设置
  for (const sel of ['.d3-btn,.hd3-btn{', '.d3-tab,.hd3-tab{',
    '.d3-title,.hd3-title{', '.d3-bottom,.hd3-bottom{',
    '.cap-table-wrap{', 'table.pl caption,table.tbl caption{',
    'table.pl tfoot td,table.tbl tfoot td{', '.setRow{', '.tgl{',
    '.formGrid label{'])
    expect(css).toContain(sel);
  // 弹窗/待办/来信/空态/轻提示
  for (const sel of ['.imm-dialog{', '.imm-title{', '.imm-opt{',
    '.imm-opt-hint{', '.imm-empty{', '.imm-letter{', '#toast{',
    '#evPanel .ev{'])
    expect(css).toContain(sel);
});

test('手感与规矩：焦点双圈、禁用明说、长文截断、数字不截、减少动态静止', () => {
  const g = load();
  const css = ev(g, 'UI_LAYER313_CSS');
  expect(css).toContain('box-shadow:var(--ui313-ring)');
  expect(css).not.toContain('outline:none');
  expect(css).toContain('button[aria-current="true"]');
  expect(css).toContain('button[aria-selected="true"]');
  expect(css).toContain('.wbNav button:disabled');
  expect(css).toContain('cursor:not-allowed');
  expect(css).toContain('-webkit-line-clamp:2');
  expect(css).toContain('text-wrap:pretty');
  expect(css).toContain('overflow-wrap:break-word');
  expect(css).toContain('min-width:0');
  // 大数字等宽且不截断：字号随屏收放，金额不许变省略号
  expect(css).toContain('.kpiS .v{font-size:clamp(');
  expect(css).not.toMatch(/\.kpiS \.v\{[^}]*ellipsis/);
  expect(css).not.toMatch(/\.tstat \.v\{[^}]*ellipsis/);
  expect(css).toContain('accent-color:var(--ui313-gold)');
  expect(css).toContain('caret-color:var(--ui313-gold2)');
  expect(css).toContain('@media (hover:hover)');
  expect(css).toContain('@media (hover:none)');
  expect(css).toContain('@media (prefers-reduced-motion:reduce)');
  expect(css).not.toContain('transition:all');
  // 新块不动效布局属性：只许位移与透明参与过渡
  for (const m of css.matchAll(/transition:([^;}]+)/g))
    expect(m[1]).toMatch(/^(none|transform|opacity)/);
  expect((css.match(/{/g) || []).length).toBe((css.match(/}/g) || []).length);
  // 既有三档照常
  expect(ev(g, 'uiInstallDeep()')).toBe(false);
  expect(ev(g, 'uiInstallLayer309()')).toBe(false);
  expect(ev(g, 'IMMERSION_UI_READY')).toBe(true);
});

test('启动屏同档提质感：焦点、禁用、勾选行、账本数字、提示播报', () => {
  expect(START).toContain('v3.13 提质感');
  expect(START).toContain('button.ss-btn:disabled');
  expect(START).toContain('button.ss-btn:focus-visible');
  expect(START).toContain('.ss-skip:focus-within');
  expect(START).toContain('.ss-ledger{font-variant-numeric:tabular-nums}');
  expect(START).toContain('role="status" aria-live="polite"');
  expect(START).toContain('@media (hover:none)');
  // 实际拼出的启动屏文案无实现词、无裸天数（注释里的日历锚点不算界面）
  const ctx = { console, setTimeout, clearTimeout };
  createContext(ctx);
  runInContext(START, ctx, { filename: 'startscreen.js' });
  const html = runInContext("startScreenHTML(null, 'v3.13')", ctx);
  const css = runInContext('startScreenCSS()', ctx);
  expect(html).not.toMatch(ARCH_WORDS);
  expect(html).not.toMatch(/第\s*\d+\s*天/);
  expect(css).toContain('button.ss-btn:disabled');
  expect((css.match(/{/g) || []).length).toBe((css.match(/}/g) || []).length);
});

test('工作台与总部：选中标记、空态成体、按钮不误交', () => {
  expect(WB).toContain('aria-current="true"');
  expect(WB).toContain('class="imm-empty">暂无待审批');
  expect(WB).toContain('<button type="button" class="actBtn blue" id="bkHub"');
  expect(HQ).toContain('aria-current="true"');
  expect(HQ).toContain('class="imm-empty">暂无待审批');
  expect(HQ).toContain('class="imm-empty" role="status" aria-live="polite">正在打开部门名单…');
  // 页眉口径不回退：总部只留中心数，工作台只留部门名与使命
  expect(HQ).toContain("DEPTS.length + ' 大中心'");
  expect(WB).toContain("'行无疆总部 › ' + d.name");
  // 本轮改动的导航/空态行无实现词（全文件另有注释与人事用语，见汇报 findings）
  for (const line of WB.split('\n').filter(l => l.includes('aria-current') || l.includes('imm-empty')))
    expect(line).not.toMatch(ARCH_WORDS);
  expect(HQ).not.toMatch(/sheetSub'\)\.textContent = [^\n]*工作台|sheetSub'\)\.textContent = [^\n]*预算/);
});
