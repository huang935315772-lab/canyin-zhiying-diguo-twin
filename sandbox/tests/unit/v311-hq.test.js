/* v3.11 公司总部向参考图靠一档（B 组）：总览页右侧部门与
 * 人员一列、底部数据条、进装修后的指挥大屏浮卡，数字全读
 * 当下真账（在岗/编制、办事效率、月预算、覆盖门店、办公
 * 加成、待审批、账上现金），不照抄图上数字；只读不写状
 * 态、开局办公加成恒 0、装修经营口径不动。总部 3D 楼面
 * 本体（整面玻璃幕墙、窗外楼群、指挥大屏家具、木格栅、
 * 休息沙发、员工沿空地走动、慢了降帧、减少动态静止、关
 * 闭释放）已在总部装修里，这里守住不回退。 */
import { test, expect } from 'vitest';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createGame, ev, put } from './harness.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const HQ_JS = fs.readFileSync(path.join(SB, 'hq.js'), 'utf8');
const REF_SRC = HQ_JS.slice(HQ_JS.indexOf('总部向参考图靠'),
  HQ_JS.indexOf('function secHQ'));
const SO_SRC = fs.readFileSync(path.join(SB, 'storeops', 'storeops.js'), 'utf8');
const DECOR_SRC = fs.readFileSync(path.join(SB, 'storeops', 'decor3d.js'), 'utf8');
const SCENE_SRC = DECOR_SRC.slice(DECOR_SRC.indexOf('公司总部 3D 自由装修'));

function fakeEl() {
  const el = {
    textContent: '', _html: '', style: {}, dataset: {}, children: [],
    classList: { add() {}, remove() {}, toggle() {}, contains() { return false; } },
    addEventListener() {}, removeEventListener() {},
    querySelector: () => fakeEl(), querySelectorAll: () => [],
    appendChild(c) { el.children.push(c); c.parentNode = el; },
    setAttribute() {}, getAttribute: () => null, click() {},
  };
  Object.defineProperty(el, 'innerHTML', {
    get() { return el._html; }, set(v) { el._html = String(v); },
  });
  return el;
}

test('总部读数读真账：14 中心在岗/效率/预算/门店，开局加成恒 0', () => {
  const g = createGame();
  runInContext(SO_SRC, g, { filename: 'storeops.js' });
  runInContext(DECOR_SRC, g, { filename: 'decor3d.js' });
  const s = ev(g, 'hqRefSummary()');
  const ops = ev(g, 'hqDecorOpsSummary()');
  expect(s.depts.length).toBe(14);
  expect(s.staff).toBe(ops.staff);
  expect(s.staffCap).toBe(219);
  expect(s.effAvg).toBe(ops.effAvg);
  /* v4.29：月预算照营收比例现算（约月营收 9%），不再是种子合计 1708 万 */
  expect(s.budgetMonthlyWan).toBeGreaterThan(50);
  expect(s.budgetMonthlyWan).toBeLessThan(300);
  expect(s.stores).toBe(68);
  expect(s.storesGz).toBe(8);
  expect(s.factor).toBe(1); /* 没应用过装修，办公加成恒 0 */
  expect(s.bonusPct).toBe(0);
  expect(ev(g, 'hqDecorFactor()')).toBe(1);
  for (const d of s.depts) {
    expect(d.name.length).toBeGreaterThan(1);
    expect(d.onDuty).toBeGreaterThan(0);
    expect(d.cap).toBeGreaterThan(0);
    expect(d.eff).toBeGreaterThanOrEqual(50);
    expect(d.eff).toBeLessThanOrEqual(100);
    expect(d.level).toBeGreaterThanOrEqual(1);
    expect(d.level).toBeLessThanOrEqual(4);
    expect(d.usedPct==null||d.usedPct>=0).toBe(true); // v4.33 预算消耗暂缺
    expect(d.usedPct==null||d.usedPct<=100).toBe(true);
  }
  /* 账变了读数跟着变：门店与待审批都不是写死的 */
  ev(g, 'GAME.state.stores.total = 71; GAME.state.stores.gz = 9');
  expect(ev(g, 'hqRefSummary().stores')).toBe(71);
  expect(ev(g, 'hqRefSummary().storesGz')).toBe(9);
  ev(g, "APPR = [{status:'待审批'},{status:'待审批'},{status:'已通过'}]");
  expect(ev(g, 'hqRefSummary().pending')).toBe(2);
  expect(ev(g, 'hqRefSummary().cash')).toBe(ev(g, 'GAME.sel.cash()'));
});

test('只读不写：连读两次一样，不动现金、不开装修档、不塞人', () => {
  const g = createGame();
  runInContext(SO_SRC, g, { filename: 'storeops.js' });
  runInContext(DECOR_SRC, g, { filename: 'decor3d.js' });
  const cashBefore = ev(g, 'GAME.sel.cash()');
  const empBefore = ev(g, '(GAME.state.employees.list || []).length');
  const a = ev(g, 'hqRefSummary()');
  const b = ev(g, 'hqRefSummary()');
  expect(JSON.stringify(a)).toBe(JSON.stringify(b));
  ev(g, 'hqRefPanelHTML(); hqRefStripHTML()');
  expect(ev(g, 'GAME.sel.cash()')).toBe(cashBefore);
  expect(ev(g, '(GAME.state.employees.list || []).length')).toBe(empBefore);
  expect(ev(g, 'GAME.state.hqDecor')).toBeUndefined();
  expect(ev(g, 'hqDecorFactor()')).toBe(1);
});

test('装修汇总接不上时按编制现算，坏账回 0 不编数', () => {
  const g = createGame(); /* 没加载总部装修，走现算那条路 */
  const s = ev(g, 'hqRefSummary()');
  expect(s.depts.length).toBe(14);
  expect(s.staffCap).toBe(ev(g, 'DEPTS.reduce((n,d)=>n+d.hc,0)'));
  /* v4.29：月预算照营收比例现算（约月营收 9%），不再是种子合计 1708 万 */
  expect(s.budgetMonthlyWan).toBeGreaterThan(50);
  expect(s.budgetMonthlyWan).toBeLessThan(300);
  expect(s.effAvg).toBeGreaterThanOrEqual(80);
  expect(s.bonusPct).toBe(0);
  ev(g, 'GAME.state.stores = { total: "坏", gz: NaN }');
  const bad = ev(g, 'hqRefSummary()');
  expect(bad.stores).toBe(0);
  expect(bad.storesGz).toBe(0);
});

test('右侧部门面板与底部数据条：名字等级在岗效率齐，文案干净', () => {
  const g = createGame();
  const panel = ev(g, 'hqRefPanelHTML()');
  expect(panel).toContain('总部部门与人员');
  for (const name of ev(g, 'DEPTS.map(d=>d.name)')) {
    expect(panel).toContain(name);
  }
  expect(panel).toContain('Lv.');
  expect(panel).toContain('在岗');
  expect(panel).toContain('效率');
  expect(panel).toContain('预算消耗暂缺'); // v4.29：消耗没真账明说暂缺
  const strip = ev(g, 'hqRefStripHTML()');
  for (const label of ['总部员工总数', '总部运营效率', '非人力运转额度',
    '覆盖门店', '总部办公提升', '满编率', '各中心非人力月预算合计']) {
    expect(strip).toContain(label);
  }
  /* 部门名里混进尖括号也只当字看，不当标签 */
  ev(g, "DEPTS[0].name = '<b>坏名字</b>'");
  const dirty = ev(g, 'hqRefPanelHTML()');
  expect(dirty).toContain('&lt;b&gt;坏名字&lt;/b&gt;');
  expect(dirty).not.toContain('<b>坏名字</b>');
  /* 界面只写总部里发生的事 */
  expect(REF_SRC).not.toMatch(/状态机|决策引擎|模型口径|工作台皮肤|渲染引擎|寻路算法|第\d+天/);
});

test('总览页：假数退场，右侧一列与底部条进页，部门名单还在', () => {
  const g = createGame();
  put(g, 'setTabs', () => {});
  const B = fakeEl();
  put(g, '__B', B);
  ev(g, 'secHQ(__B, "总部总览")');
  const html = B.innerHTML;
  expect(html).toContain('行无疆总部');
  expect(html).toContain('总部运营效率');
  expect(html).toContain('办公提升');
  expect(html).toContain('总部部门与人员');
  expect(html).toContain('总部员工总数');
  expect(html).toContain('非人力运转额度');
  expect(html).toContain('覆盖门店');
  expect(html).toContain('<div id="deptTbl">');
  expect(html).toContain('正在打开部门名单…');
  expect(html).toContain('id="hqDecorBtn"');
  /* 以前写死的样子不再冒充真账 */
  expect(html).not.toContain('行无疆总部 · Lv.4');
  expect(html).not.toContain('86 分');
  expect(html).not.toContain('+14%');
  expect(html).not.toContain('1,240 经验');
});

test('指挥大屏浮卡：挂得上、收得起、不重复，关了停表', () => {
  const g = createGame();
  /* 没有装修画面时不抛错 */
  expect(ev(g, 'hqRefMountOverlay()')).toBe(false);
  const stage = fakeEl();
  const root = fakeEl();
  root.querySelector = sel => (sel === '#hq3Stage' ? stage : null);
  stage.querySelector = sel => {
    if (sel !== '#hqRefScreen') return null;
    return stage.children.find(c => c.id === 'hqRefScreen') || null;
  };
  let rootAlive = true;
  const doc = {
    hidden: false,
    getElementById: id => (id === 'hqDecorRoot' && rootAlive ? root : null),
    createElement: () => {
      const card = fakeEl();
      card._btn = { _fn: null, addEventListener(evName, fn) { this._fn = fn; } };
      card.querySelector = () => card._btn;
      return card;
    },
  };
  put(g, 'document', doc);
  let tick = null, cleared = 0;
  put(g, 'setInterval', fn => { tick = fn; return 7; });
  put(g, 'clearInterval', () => { cleared += 1; });
  expect(ev(g, 'hqRefMountOverlay()')).toBe(true);
  expect(stage.children.length).toBe(1);
  const card = stage.children[0];
  expect(card.id).toBe('hqRefScreen');
  expect(card.innerHTML).toContain('指挥大屏');
  expect(card.innerHTML).toContain('覆盖门店');
  expect(card.innerHTML).toContain('待审批');
  expect(card.innerHTML).toContain('账上现金');
  /* 再挂一次不叠第二张 */
  expect(ev(g, 'hqRefMountOverlay()')).toBe(true);
  expect(stage.children.length).toBe(1);
  /* 收起只剩标题，再展开读数回来 */
  card._btn._fn();
  expect(card.innerHTML).toContain('展开');
  expect(card.innerHTML).not.toContain('覆盖门店<br>');
  card._btn._fn();
  expect(card.innerHTML).toContain('覆盖门店');
  /* 装修关了，下一次对账就停表，不空转 */
  rootAlive = false;
  tick();
  expect(cleared).toBeGreaterThanOrEqual(1);
  expect(ev(g, '_hqRefOverlayTimer')).toBeNull();
  /* 浮卡不靠画面：没有三维画面也照样读数 */
  expect(REF_SRC).not.toContain('WebGLRenderer');
  expect(REF_SRC).not.toContain('THREE.');
});

test('3D 楼面不回退：幕墙城市/大屏/格栅沙发/走动/降帧/释放', () => {
  for (const mark of ['玻璃幕墙', '窗外城市', '楼板立面', '木格栅隔断',
    'hqCommandScreen', 'hqSofa', 'hqTeaBar', 'hqDecorPeoplePlan',
    'prefers-reduced-motion', 'idleMs', 'peopleAnim = [];',
    '总部部门与人员', '总部员工总数', '日常运转成本', '覆盖门店']) {
    expect(SCENE_SRC).toContain(mark);
  }
  /* 窗外楼群是程序画的，不贴实景图 */
  expect(SCENE_SRC).toContain('_hqCityTexture');
  expect(SCENE_SRC).not.toMatch(/hq-3d-standard|reference\//);
});
