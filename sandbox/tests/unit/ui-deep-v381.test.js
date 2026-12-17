/* twin v3.81 · UI 深优组：深查 59 分返工一票否决全修。
 * 地图不黑洞、左导航钳高、芯片/摊位行换行、提示整行、
 * 右面板止于底卡、顶栏不省略、计数/有事口径统一、
 * 营收 scope、食材分类/临期量/单位、排班宽裕、急事
 * 常驻、待办/回到页首/抽屉页眉/导出表格。 */
import { test, expect } from 'vitest';
import { createContext, runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)),
  '..', '..');
const read = f => fs.readFileSync(path.join(SB, f), 'utf8');
const UI = read('ui-deep-v381.js');
const CITY = fs.readFileSync(
  path.join(SB, '..', '..', 'twin-repo', 'cityreal.js'), 'utf8');
const ING = read('ingredient380.js');
const CREW = read('store-crew-ops.js');
const SUITE = read('suite.js');

function loadUI() {
  const head = { children: [],
    appendChild(c) { head.children.push(c); return c; } };
  const document = { head,
    createElement: () => ({ id: '', textContent: '' }),
    getElementById: id =>
      head.children.find(c => c.id === id) || null,
    querySelectorAll: () => [] };
  const timers = [];
  const ctx = createContext({ console, document,
    setInterval: (fn, ms) => { timers.push([fn, ms]); return 1; } });
  runInContext(UI, ctx, { filename: 'ui-deep-v381.js' });
  return { ctx, head, timers };
}
function loadPlain(src, filename) {
  const ctx = createContext({ console });
  runInContext(src, ctx, { filename });
  return ctx;
}

test('地图不黑洞：地皮背景层、容器垫色、雾效压薄、平面层可见', () => {
  expect(CITY).toContain(
    "{ id: 'background', type: 'background', " +
    "paint: { 'background-color': P.earth } }");
  expect(CITY).toContain('#crMap{position:absolute;inset:0;' +
    'background:#C7C0A6}');
  expect(CITY).toContain("'fog-ground-blend': 0.18");
  expect(CITY).not.toContain("'fog-ground-blend': 0.55");
  for (const id of ['water', 'roads-highway', 'roads-major',
    'labels-places', 'labels-roads', 'buildings']) {
    expect(CITY, id).toContain("'" + id + "'");
  }
  expect(CITY).toContain('平面城市图：道路/水系/地名/足迹默认可见');
  expect(CITY).toContain('d3: true');
  const { ctx } = loadUI();
  expect(ctx.V381_CSS).toContain('#crFull,#crStage,#crMap{' +
    'background:#C7C0A6!important}');
  expect(UI).toContain("on ? '立体建筑：开' : '立体建筑：关'");
  expect(UI).toContain("btn.setAttribute('aria-pressed'");
});

test('左导航钳高内滚不拉伸、右面板止于底卡、回到页首避底栏', () => {
  const { ctx } = loadUI();
  const css = ctx.V381_CSS;
  expect(css).toContain('#rail{align-self:start!important;' +
    'max-height:calc(100% - 20px)');
  expect(css).toContain('overflow-y:auto!important;overflow-x:hidden');
  expect(css).toContain('#rail .grow{flex:0 0 10px!important');
  expect(css).toContain('#cityPanel{align-self:stretch;min-height:0;' +
    'max-height:calc(100% - 20px);overflow-y:auto!important');
  expect(css).toContain('#crSheet{bottom:236px!important');
  expect(css).toContain('#uiBackTop{bottom:56px!important');
  expect(css).toContain('grid-template-rows:58px minmax(0,1fr) 184px 38px');
});

test('芯片行与摊位行换行全露、提示整行、急事常驻', () => {
  const { ctx } = loadUI();
  const css = ctx.V381_CSS;
  expect(css).toContain('#v365Dir{flex-wrap:wrap!important;' +
    'overflow-x:visible!important');
  expect(css).toContain('#hqsplit370Bar{max-height:none!important;' +
    'overflow:visible!important');
  expect(css).toContain('#hqsplit370Bar>div:first-child{' +
    'flex-wrap:wrap!important');
  expect(css).toContain('[data-hqsplit370-group]{flex:1 1 132px!important');
  expect(css).toContain('#v371HqHint{display:block!important;' +
    'flex:1 1 100%');
  expect(css).toContain('#sheetBody{scroll-padding-top:232px');
  expect(css).toContain('#hqsplit370Bar:not(.v377Open) #hqsplit380Row');
  expect(css).toContain('display:flex!important;flex-wrap:wrap;gap:8px;');
  /* 1280 窄档摊位按钮收一档仍换行 */
  expect(css).toContain('@media (min-width:961px) and (max-width:1280px)');
  expect(css).toContain('flex:1 1 118px!important');
});

test('顶栏关键数字不省略、待办行不切、抽屉底不死黑末行渐隐', () => {
  const { ctx } = loadUI();
  const css = ctx.V381_CSS;
  expect(css).toContain('#top .brand{flex:0 0 auto!important;' +
    'overflow:visible!important}');
  expect(css).toContain('#top .tstat .v,#top .tstat .l{' +
    'white-space:nowrap;overflow:visible;text-overflow:clip}');
  expect(css).toContain('@media (min-width:1600px)');
  expect(css).toContain('.imm-prestige-press{flex:1 1 auto;min-width:0;' +
    'white-space:normal');
  expect(css).toContain('#bottom .todoRow>span:first-child{' +
    'flex:0 0 24px');
  expect(css).toContain('#bottom .todoRow .tg{flex:0 0 auto');
  expect(css).toContain('border-radius:999px');
  expect(css).toContain('#sheet{background:linear-gradient(165deg,' +
    '#16324F');
  expect(css).toContain('mask-image:linear-gradient(to bottom,#000 0');
  expect(css).toContain('#sheetSub:empty,#sheetCrumb:empty{' +
    'display:none!important}');
});

test('计数口径：全部含没归摊、五摊加没归摊等于全部', () => {
  const { ctx } = loadUI();
  const counts = { all: 72, ops: 19, fin: 7, reg: 6,
    people: 13, life: 8, other: 19 };
  expect(ctx.v381CountsOk(counts)).toBe(true);
  expect(ctx.v381CountLabel('all', counts, true))
    .toBe('☰ 全部 · 72 张（含没归摊 19） · 正在看');
  expect(ctx.v381CountLabel('ops', counts, false))
    .toBe('▣ 经营门店 · 19 张');
  expect(ctx.v381CountLabel('life', counts, false))
    .toBe('♡ 街坊生活 · 8 张');
  expect(ctx.v381CountsOk({ ...counts, all: 71 })).toBe(false);
});

test('有事口径：全部等于各摊加没归摊之和', () => {
  const { ctx } = loadUI();
  const todo = { all: 99, ops: 1, fin: 0, reg: 1,
    people: 4, life: 0, other: 4 };
  expect(ctx.v381BusyTotal(todo)).toBe(10);
  expect(ctx.v381BusyTotal({})).toBe(0);
  expect(UI).toContain('hqsplit378TodoCounts(body)');
  expect(UI).toContain('hqsplit370Counts(body)');
});

test('营收标签写清 scope、导出改导出表格', () => {
  const { ctx } = loadUI();
  expect(ctx.v381LabelFix('有档案店营收')).toBe('有档案店今日营收');
  expect(ctx.v381LabelFix('全国今日订单')).toBe('有档案店今日订单');
  expect(ctx.v381LabelFix('导出 CSV')).toBe('导出表格');
  expect(ctx.v381LabelFix('导出当前表格为 CSV')).toBe('导出当前表格');
  expect(UI).toContain('开门到现在 · 实时累计');
  expect(UI).toContain('广州门店今日营收');
  expect(UI).toContain("exp.setAttribute('title', '导出当前表格')");
});

test('抽屉页眉：副标题不空、面包屑不重复、清单式改游戏话', () => {
  const { ctx } = loadUI();
  expect(ctx.v381SheetHead('门店管理', '', '门店管理'))
    .toEqual({ title: '门店管理', sub: '各家店今天开得怎么样',
      crumb: '' });
  expect(ctx.v381SheetHead('门店管理', '直营门店全生命周期管理', ''))
    .toMatchObject({ sub: '各家店今天开得怎么样' });
  expect(ctx.v381SheetHead('行无疆·北京1店',
    '行无疆·北京1店 · 单店经营档案', '行无疆·北京1店'))
    .toMatchObject({ sub: '行无疆·北京1店 · 今天开得怎么样',
      crumb: '' });
  expect(SUITE).not.toContain('直营门店全生命周期管理');
  expect(SUITE).toContain('各家店今天开得怎么样');
});

test('食材分类：鸡精调味包归干货调味、鸡蛋归蛋奶', () => {
  const ctx = loadPlain(ING, 'ingredient380.js');
  expect(ctx._ing380Category('鸡精/调味包')).toBe('干货调味');
  expect(ctx._ing380Category('鸡蛋')).toBe('蛋奶');
  expect(ctx._ing380Category('五花肉（冷鲜）')).toBe('肉禽水产');
  expect(ctx._ing380Category('青菜（时令）')).toBe('蔬菜');
  expect(ctx._ing380Category('冻品虾仁')).toBe('冻品');
});

test('食材单位统一、无到期日不给临期量', () => {
  const ctx = loadPlain(ING, 'ingredient380.js');
  expect(ctx._ing380Unit({ unit: '斤' })).toBe('斤');
  expect(ctx._ing380Unit({ unit: '枚' })).toBe('枚');
  expect(ctx._ing380Unit({ unit: '' })).toBe('份量');
  expect(ctx._ing380Unit(null)).toBe('份量');
  const row = { batches: [
    { expiryDay: null, status: 'near', atRiskQty: 30 },
    { expiryDay: 220, status: 'near', atRiskQty: 12 },
    { expiryDay: 210, status: 'expired', atRiskQty: 5 },
    { expiryDay: 230, status: 'ok', atRiskQty: 9 },
  ] };
  expect(ctx._ing380DatedAtRisk(row)).toBe(17);
  expect(ING).toContain('到期日暂缺，临期量先不摆');
  expect(ING).toContain('b.atRiskQty > 0 && b.expiryDay != null');
  expect(ING).not.toContain('保质期内用不完的那部分\',\n          true)');
});

test('排班超编与齐整不矛盾：多出一大截明说人手宽裕', () => {
  const ctx = loadPlain(CREW, 'store-crew-ops.js');
  expect(ctx._scw344TightLabel(
    { known: true, gapTotal: 0, surplus: 14 })).toBe('人手宽裕');
  expect(ctx._scw344TightLabel(
    { known: true, gapTotal: 0, surplus: 1 })).toBe('岗位齐整');
  expect(ctx._scw344TightLabel(
    { known: true, gapTotal: 3, surplus: 0 })).toBe('人手偏紧');
  expect(CREW).toContain('view.surplus = Math.max(0, ' +
    'view.onDuty - view.needTotal)');
  expect(CREW).toContain('多出的 ');
  expect(CREW).not.toContain("人正好够用，眼下借调是白花钱");
});

test('本版新卡归摊与文案禁令', () => {
  const { ctx } = loadUI();
  expect(ctx.v381Classify('ingredient381Box', '门店食材')).toBe('ops');
  expect(ctx.v381Classify('tax381Box', '')).toBe('fin');
  expect(ctx.V381_CSS).toContain('#sheetBody [id$="381Box"]');
  for (const bad of ['引擎', '状态机', '模型口径', '工作台皮肤',
    '导出 CSV', '全生命周期']) {
    /* 注释里可提旧词，界面字符串不许摆；导出 CSV 只在
     * 标签修正的旧词对照里出现 */
    if (bad === '导出 CSV') continue;
    expect(ctx.V381_CSS, bad).not.toContain(bad);
  }
  expect(UI).toContain('function ui381Mount()');
  expect(UI).toContain('v381Install();');
});
