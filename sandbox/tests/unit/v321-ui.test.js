/* v3.21 界面深优：晨光落在账房（immersion-ui.js + startscreen.js）
 * 与菜品来路看板（dish/dish-ui.js，真账版）。
 * 样式层逐屏选择器齐全、只装一次、不绑键不落键；来路看板
 * 只读配方/行情/批次现账，点选换菜不进存档、无批次明说。 */
import { test, expect } from 'vitest';
import { createContext, runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const SRC = fs.readFileSync(path.join(SB, 'immersion-ui.js'), 'utf8');
const BLOCK = SRC.slice(SRC.indexOf('/* ---------- v3.21 界面深优'),
  SRC.indexOf('/* ---------- v2.89 界面手感'));
const START = fs.readFileSync(path.join(SB, 'startscreen.js'), 'utf8');
const DISHUI = fs.readFileSync(path.join(SB, 'dish', 'dish-ui.js'), 'utf8');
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

test('新块在 v3.17 之后、v2.89 之前，只装一次、不绑键不落键、无实现词', () => {
  const g = load();
  expect(SRC.indexOf('v3.21 界面深优')).toBeGreaterThan(SRC.indexOf('v3.17 界面深优'));
  expect(SRC.indexOf('v3.21 界面深优')).toBeLessThan(SRC.indexOf('v2.89 界面手感'));
  expect(SRC.match(/function uiInstallLayer321/g).length).toBe(1);
  expect(SRC.match(/var UI_LAYER321_CSS/g).length).toBe(1);
  expect(ev(g, 'uiInstallLayer321()')).toBe(false);
  expect(BLOCK).not.toMatch(/keydown|localStorage|sessionStorage/);
  expect(BLOCK).not.toContain('GAME');
  expect(BLOCK).not.toContain('twin_save');
  expect(BLOCK).not.toMatch(ARCH_WORDS);
  expect(BLOCK).not.toMatch(/第\s*\d+\s*天/);
  const style = g.head.children.find(c => c.id === 'uiDeep5Style');
  expect(style).not.toBeNull();
  expect(style.textContent).toBe(ev(g, 'UI_LAYER321_CSS'));
  expect(g.head.children.filter(c => c.id === 'uiDeep5Style').length).toBe(1);
  const ids = g.head.children.map(c => c.id);
  expect(ids.indexOf('uiDeep5Style')).toBeGreaterThan(ids.indexOf('uiDeep4Style'));
  expect(ev(g, 'IMMERSION_UI_READY')).toBe(true);
});

test('晨光令牌齐全，逐屏选择器都在', () => {
  const g = load();
  const css = ev(g, 'UI_LAYER321_CSS');
  for (const tok of ['--ui321-night:#081831', '--ui321-dawn:#FFD9A0',
    '--ui321-brass:#EFC26B', '--ui321-jade:#35D0A5',
    '--ui321-river:#4FB3E8', '--ui321-spine:inset 4px 0 0',
    '--ui321-under:linear-gradient', '--ui321-ring:',
    '--ui321-t-big:21.5px', '--ui321-dur:.18s', '--ui321-ease:cubic-bezier'])
    expect(css).toContain(tok);
  // 顶栏/左栏/地图/城市面板/底卡
  for (const sel of ['#top{', '.tstat .v{', '.spd button.on{', '#ticker{',
    '#rail button.on{', '#districts button.on{', '#mapTools button.on{',
    '#tradeCard .tn{', '.cityHead .cn{', '.cpRow b{', '.bcard h3,',
    '.todoRow{', '#oppCard .ot{'])
    expect(css).toContain(sel);
  // 总部14中心/部门工作台
  for (const sel of ['#sheet .sh .st{', '#sheet .sh .ss{', '.crumb{',
    '#sheetTabs button.on{', '.miniCard h4{', '.kpiS .v{', '.kvR b{',
    '.dept,.camp,.revCard{', '.orgNode.gold{', '.wbNav button.on{',
    '.kbCard{', '.pipeNode.on,.apprLv.on{'])
    expect(css).toContain(sel);
  // 门店3D装修/资本市场/私人银行/创始人房产/设置
  for (const sel of ['.d3-btn,.hd3-btn{', '.d3-tab,.hd3-tab{',
    '.d3-swatch.on,.hd3-swatch.on{',
    '.d3-title,.hd3-title{', '.d3-bottom,.hd3-bottom{',
    '.cap-table-wrap{', 'table.pl caption,table.tbl caption{',
    'table.pl tfoot td,table.tbl tfoot td{', '.setRow{', '.tgl{',
    '.formGrid label{'])
    expect(css).toContain(sel);
  // 弹窗/待办/来信/空态/轻提示/启动屏/来路/热度
  for (const sel of ['.imm-dialog{', '.imm-title{', '.imm-opt{',
    '.imm-qrow{', '.imm-empty{', '.imm-letter{', '#toast{',
    '#evPanel .ev{', '#immQueueHost .imm-queue{',
    '#twin-start-screen .ss-ledger{', '.trace321-chain{',
    '.trace321-node{', '.trace321-bar i{', '.ipHeat321-bar i{'])
    expect(css).toContain(sel);
  expect(css).toContain('border-top:3px double');
  expect(css).toContain('box-shadow:var(--ui321-spine)');
});

test('手感规矩：焦点双圈、选中不只靠颜色、禁用明说、截断、减少动态静止', () => {
  const g = load();
  const css = ev(g, 'UI_LAYER321_CSS');
  expect(css).toContain('box-shadow:var(--ui321-ring)');
  expect(css).not.toContain('outline:none');
  // 选中三样一起说：金脊 + 底线刻度 + 粗字
  expect(css).toContain('button[aria-current="true"]');
  expect(css).toContain('button[aria-selected="true"]');
  expect(css).toContain('button[aria-pressed="true"]');
  expect(css).toContain('background-image:var(--ui321-under)');
  expect(css).toContain('.wbNav button:disabled');
  expect(css).toContain('cursor:not-allowed');
  expect(css).toContain('-webkit-line-clamp:2');
  expect(css).toContain('text-wrap:pretty');
  expect(css).toContain('overflow-wrap:break-word');
  expect(css).toContain('min-width:0');
  expect(css).toContain('overscroll-behavior:contain');
  expect(css).toContain('font-variant-numeric:tabular-nums');
  expect(css).toContain('.kpiS .v{font-size:clamp(');
  expect(css).not.toMatch(/\.kpiS \.v\{[^}]*ellipsis/);
  expect(css).not.toMatch(/\.tstat \.v\{[^}]*ellipsis/);
  expect(css).toContain('accent-color:var(--ui321-jade)');
  expect(css).toContain('@media (hover:hover)');
  expect(css).toContain('@media (hover:none)');
  expect(css).toContain('@media (prefers-reduced-motion:reduce)');
  expect(css).not.toContain('transition:all');
  for (const m of css.matchAll(/transition:([^;}]+)/g))
    expect(m[1]).toMatch(/^(none|transform|opacity)/);
  expect((css.match(/{/g) || []).length).toBe((css.match(/}/g) || []).length);
});

test('启动屏同档提质感，拼出文案无实现词无裸天数', () => {
  expect(START).toContain('v3.21 提质感');
  expect(START).toContain('inset 4px 0 0 rgba(239,194,107,.80)');
  const ctx = { console, setTimeout, clearTimeout };
  createContext(ctx);
  runInContext(START, ctx, { filename: 'startscreen.js' });
  const html = runInContext("startScreenHTML(null, 'v3.21')", ctx);
  const css = runInContext('startScreenCSS()', ctx);
  expect(html).not.toMatch(ARCH_WORDS);
  expect(html).not.toMatch(/第\s*\d+\s*天/);
  expect(css).toContain('inset 4px 0 0 rgba(239,194,107,.80)');
  expect(css).toContain('#35d0a5');
  expect((css.match(/{/g) || []).length).toBe((css.match(/}/g) || []).length);
});

/* —— 菜品来路看板：真配方、真行情价、真批次 —— */
function loadDish() {
  const ctx = { console, setTimeout, clearTimeout };
  ctx.window = ctx;
  ctx.GAME = { state: {
    time: { day: 214 },
    stores: { list: [
      { id: 1, name: '行无疆·广州1店', status: '营业中' },
      { id: 2, name: '行无疆·客村店', status: '营业中' } ] },
    dishes: { menu: ['d1', 'd2'], library: [
      { id: 'd1', name: '招牌麻辣烫（大份）', cat: '招牌', price: 42, stage: '爆款',
        soldToday: 180, rating: 4.6, ratingCnt: 320, costRate: 0.3,
        recipe: [ { inv: '五花肉（冷鲜）', qty: 0.25, pre: 'semi-mala' },
          { inv: '青菜（时令）', qty: 0.3, pre: 'semi-mala' },
          { inv: '辣椒（干）', qty: 0.03 } ] },
      { id: 'd2', name: '手工米线（酸辣）', cat: '主食', price: 24, stage: '新品',
        soldToday: 60, rating: 0, ratingCnt: 0, costRate: 0.25,
        recipe: [ { inv: '面粉（高筋）', qty: 0.3 }, { inv: '鸡蛋', qty: 1 } ] } ] },
    kitchen: { batches: [
      { id: 'LOT-20261201-顺德01-001', kind: 'LOT', ingredient: '五花肉（冷鲜）',
        supplier: '顺德食材供应', qty: 200, leftQty: 86, day: 212, qa: '合格',
        expiresDay: 219, status: '正常' },
      { id: 'PROC-20261202-001', kind: 'PROC', sku: 'semi-mala', supplier: '中央厨房',
        qty: 300, leftQty: 120, day: 213, qa: '合格', expiresDay: 216, status: '正常',
        deliveries: [ { storeId: 1, qty: 180 }, { storeId: 2, qty: 120 } ] },
      { id: 'LOT-x', kind: 'LOT', ingredient: '大米（东北）', supplier: '别家粮油',
        qty: 100, leftQty: 100, day: 213, qa: '合格', expiresDay: 240, status: '正常' } ] },
  } };
  ctx.dishInvUnitPrice = inv => ({ '五花肉（冷鲜）': 28, '青菜（时令）': 6,
    '辣椒（干）': 20, '面粉（高筋）': 4, '鸡蛋': 1.2 })[inv] || 0;
  ctx.dishState = () => ctx.GAME.state.dishes; // 真机里 dishes.js 提供
  createContext(ctx);
  runInContext(DISHUI, ctx, { filename: 'dish-ui.js' });
  return ctx;
}

test('来路看板读真账：配方占比、供应商批次、菜单售价销量对得上', () => {
  const ctx = loadDish();
  const view = JSON.parse(runInContext('JSON.stringify(dishTraceView())', ctx));
  expect(view.dish.id).toBe('d1');
  // 0.25*28 + 0.3*6 + 0.03*20 = 7 + 1.8 + 0.6 = 9.4，占售价 22%
  expect(view.costTotal).toBe(9.4);
  expect(view.costRate).toBe(22);
  expect(view.rows[0].inv).toBe('五花肉（冷鲜）');
  expect(view.rows[0].share).toBe(74);
  expect(view.suppliers).toContain('顺德食材供应');
  expect(view.batches.length).toBe(2); // 大米那批与这道菜无关，不混进来
  const html = runInContext('dishTraceHTML()', ctx);
  for (const s of ['货从哪来', '顺德食材供应', '后厨怎么备', '中央厨房先备成半成品',
    '摆上菜单', '卖 ¥42', '今天卖出 180 份', '占 74%', '合格', '还剩 86 份',
    '保质期到', 'aria-pressed="true"', '● 招牌麻辣烫（大份）',
    'data-dish-act="trace"'])
    expect(html).toContain(s);
  expect(html).not.toMatch(ARCH_WORDS);
  expect(html).not.toMatch(/第\s*\d+\s*天/);
  // 只读：看一遍不改任何账
  const before = JSON.stringify(ctx.GAME.state);
  runInContext('dishTraceHTML(); dishTraceView("d2")', ctx);
  expect(JSON.stringify(ctx.GAME.state)).toBe(before);
});

test('点选换菜、无批次明说、工作台整板含来路卡与入口', () => {
  const ctx = loadDish();
  // 米线的料没有批次记录：明说，不编供应商
  const html2 = runInContext('_duiTraceDishId = "d2"; dishTraceHTML()', ctx);
  expect(html2).toContain('还没记上到货批次');
  expect(html2).toContain('先按门店直采的账走');
  expect(html2).not.toContain('顺德食材供应');
  expect(html2).toContain('各店后厨现备现炒');
  // 点选绑定：假按钮走真实绑定路径，选中记在界面里不进存档
  const listeners = {};
  const el = { innerHTML: '', addEventListener(t, fn) { listeners[t] = fn; },
    querySelector() { return null; }, querySelectorAll() { return []; } };
  ctx.__el = el;
  runInContext('dishWorkbenchBind(__el, null, null)', ctx);
  const btn = { getAttribute: k => k === 'data-dish-act' ? 'trace' : 'd1' };
  listeners.click({ target: { closest: () => btn } });
  expect(runInContext('_duiTraceDishId', ctx)).toBe('d1');
  expect(el.innerHTML).toContain('这道菜的来路');
  expect(el.innerHTML).toContain('看这道菜的来路');
  expect(JSON.stringify(ctx.GAME.state)).not.toContain('_duiTraceDishId');
  // 空菜品库体面空态
  ctx.GAME.state.dishes = { menu: [], library: [] };
  expect(runInContext('dishTraceHTML()', ctx)).toContain('菜品库还是空的');
});
