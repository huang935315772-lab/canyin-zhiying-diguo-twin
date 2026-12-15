/* twin v2.64 · 遗留收尾两项（只读/展示为主、默认开局零变化）：
 * 1) 决议首年后段月内粒度说明说清：立决议日期、后段从哪个
 *    月起共几个月、当月整月含立决议之前那几天、财务按月
 *    结账拆不到哪一天；数字口径与 v2.63 一字不动、不落键。
 * 2) 待办按类别看：战略类对应 kind summit，其余既有事项
 *    分组；筛选只影响展示，不进存档、不落键、不动现金，
 *    无此类待办时空态是游戏世界说法，既有待办行为不变。 */
import { test, expect } from 'vitest';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createGame, ev } from './harness.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const load = (g, f) => runInContext(fs.readFileSync(path.join(SB, f), 'utf8'), g, { filename: f });
const J = (g, code) => JSON.parse(ev(g, `JSON.stringify(${code})`));
const cash = g => ev(g, 'GAME.state.money.cash');
const BANNED = ['架构', '引擎', '模型口径', '内部模型', '指挥中心', '工作台皮肤',
  '三层架构', 'GOAP', 'Utility', 'LLM', '状态机', '决策引擎', '规则引擎',
  '算法', '权重', '系数', '模拟', '口径', '指标', '看板', '驾驶舱', '中台',
  '数字化', '数据治理', '归因', '对标', '系统', 'Agent', 'AI', 'ESG'];

/* 与 v2.63 同一样本：2026 年 1—9 月每月营收 400万，
 * 10—12 月每月 600万（全年 5400万）；2027 年 1—3 月每月 600万。 */
function summitGame(day) {
  const g = createGame();
  load(g, 'summit.js');
  ev(g, `GAME.state.money.cash = 5000000;
    finLedgerMonths = function (year) {
      var rows = [];
      function row(y, m, revYuan) {
        rows.push({ ym: y + '-' + (m < 10 ? '0' : '') + m, m: m,
          revC: revYuan * 100, netC: revYuan * 10, days: 30 });
      }
      if (year === 2026) {
        for (var m = 1; m <= 9; m++) row(2026, m, 4000000);
        for (var m2 = 10; m2 <= 12; m2++) row(2026, m2, 6000000);
      }
      if (year === 2027) {
        for (var m3 = 1; m3 <= 3; m3++) row(2027, m3, 6000000);
      }
      return rows;
    };
    GAME.state.stores.total = 68;
    GAME.state.time.day = ${day};`);
  const id = J(g, `GAME.mut.summit.addResolution({ title: '营收冲到九千万',
    metric: 'rev', target: 90000000, dueInDays: 360, ownerId: 'dept:fin' })`).resolution.id;
  return { g, id };
}

test('后段说明说清：立决议日期、后段月份数、当月之前那几天、为什么拆不开', () => {
  const { g, id } = summitGame(165); // 2026 年 10 月 15 日立决议
  ev(g, 'GAME.state.time.day = 165 + 180;');
  const before = ev(g, 'JSON.stringify(GAME.state.summit.tracking.resolutions)');
  const fy = J(g, `summitResolutionFirstYear('${id}')`);
  // 数字与 v2.63 一字不动：全年对总目标，后段只参考
  expect(fy).toMatchObject({ year: 2026, startMonth: 10, startYm: '2026-10',
    fullActual: 54000000, fullDone: 0.6, preActual: 36000000,
    postActual: 18000000, postDone: 0.2, preCount: 9, postCount: 3,
    targetBasis: 'fullYear' });
  expect(fy.preActual + fy.postActual).toBe(fy.fullActual);
  // 新增说明字段：日期、后段范围与月份数、当月之前天数
  expect(fy).toMatchObject({ createdDate: '2026年10月15日',
    createdDayOfMonth: 15, postRange: '10—12 月', postMonthCount: 3,
    preDaysInStartMonth: 14 });
  expect(fy.granularityNote).toContain('这条决议是 2026年10月15日 立下的');
  expect(fy.granularityNote).toContain('立下之后这一段从 2026 年 10 月算起，到年底（10—12 月）共 3 个月');
  expect(fy.granularityNote).toContain('10 月整月都算在这一段里，连 10 月 1 日到立决议前一天那 14 天也算在内');
  expect(fy.granularityNote).toContain('财务按月结账，账本上只留每个月的合计数，拆不到哪一天，所以只能整月算，没法只从立决议那天起算');
  // 说明进正文与界面，旧说法保留
  expect(fy.text).toContain(fy.granularityNote);
  expect(fy.text).toContain('立决议的那个月整月算在立下之后这一段里');
  const prog = J(g, `summitTrackProgress('${id}')`);
  expect(prog.actuals.revYuan).toBe(72000000); // 合计仍按全年
  expect(prog.text).toContain('共 3 个月');
  const html = ev(g, 'summitHTML()');
  expect(html).toContain('2026年10月15日');
  expect(html).toContain('拆不到哪一天');
  for (const w of BANNED) expect(html, '禁词：' + w).not.toContain(w);
  // 只读现算：不往决议记录里加键、不动现金
  expect(ev(g, 'JSON.stringify(GAME.state.summit.tracking.resolutions)')).toBe(before);
  expect(cash(g)).toBe(5000000);
});

test('后段说明边角：一月立、月初立、十二月立，月份数与之前天数都对', () => {
  // 2027 年 1 月 10 日立：后段 1—12 月共 12 个月，含 1 月 1—9 日那 9 天
  const jan = summitGame(252);
  ev(jan.g, 'GAME.state.time.day = 252 + 90;');
  const fyJan = J(jan.g, `summitResolutionFirstYear('${jan.id}')`);
  expect(fyJan).toMatchObject({ createdDate: '2027年1月10日',
    postRange: '1—12 月', postMonthCount: 12, preDaysInStartMonth: 9,
    fullActual: 18000000, preActual: 0, postActual: 18000000 });
  expect(fyJan.text).toContain('决议一开年就立下了');
  expect(fyJan.granularityNote).toContain('连 1 月 1 日到立决议前一天那 9 天也算在内');

  // 2026 年 10 月 1 日立：当月没有立决议之前的日子
  const first = summitGame(151);
  const fyFirst = J(first.g, `summitResolutionFirstYear('${first.id}')`);
  expect(fyFirst).toMatchObject({ createdDate: '2026年10月1日',
    postMonthCount: 3, preDaysInStartMonth: 0, postActual: 18000000 });
  expect(fyFirst.granularityNote).toContain('正好赶在 10 月 1 日立下，这个月没有立决议之前的日子');
  expect(fyFirst.granularityNote).not.toContain('那 0 天');

  // 2026 年 12 月 20 日立：后段只有 12 月这 1 个月，含之前 19 天
  const dec = summitGame(231);
  const fyDec = J(dec.g, `summitResolutionFirstYear('${dec.id}')`);
  expect(fyDec).toMatchObject({ createdDate: '2026年12月20日',
    postRange: '12 月', postMonthCount: 1, preDaysInStartMonth: 19,
    postActual: 6000000 });
  expect(fyDec.granularityNote).toContain('到年底（12 月）共 1 个月');
  expect(fyDec.granularityNote).toContain('连 12 月 1 日到立决议前一天那 19 天也算在内');
});

test('后段账暂无时说明照样摆清，不编数', () => {
  const g = createGame();
  load(g, 'summit.js');
  ev(g, `GAME.state.money.cash = 5000000;
    finLedgerMonths = function () { return []; };
    GAME.state.stores.total = 68;
    GAME.state.time.day = 165;`);
  const id = J(g, `GAME.mut.summit.addResolution({ title: '营收冲到九千万',
    metric: 'rev', target: 90000000, dueInDays: 360, ownerId: 'dept:fin' })`).resolution.id;
  const fy = J(g, `summitResolutionFirstYear('${id}')`);
  expect(fy).toMatchObject({ fullActual: null, postActual: null,
    postMonthCount: 3, preDaysInStartMonth: 14 });
  expect(fy.text).toContain('只看立下之后（10 月起）营收 暂无');
  expect(fy.text).toContain('财务按月结账');
  expect(cash(g)).toBe(5000000);
});

/* ---------- 待办按类别看 ---------- */
function todoGame() {
  const g = createGame();
  load(g, 'immersion.js');
  load(g, 'immersion-ui.js');
  ev(g, 'GAME.state.money.cash = 5000000;');
  return g;
}
const SAMPLE = `[
  { id: 'a', kind: 'summit', title: '战略那件', speaker: { name: '林静姝', role: '董事会秘书' } },
  { id: 'b', kind: 'crisis', title: '急报那件', speaker: { name: '周敏', role: '品控总监' } },
  { id: 'c', kind: 'payroll', title: '发薪那件', speaker: { name: '林小梅', role: 'HR 总监' } },
  { id: 'd', kind: 'complaint', title: '顾客来信那件', speaker: { name: '何晓彤', role: '客服总监' } },
  { id: 'e', kind: 'talk', title: '当面谈那件', speaker: { name: '赵明轩', role: '店长' } },
  { id: 'f', kind: 'delivery', title: '配送那件', speaker: { name: '王强', role: '配送主管' } },
  { id: 'g', kind: 'pay', title: '请款那件', speaker: { name: '陈静', role: '财务总监' } },
  { id: 'h', kind: 'supplier', title: '谈价那件', speaker: { name: '李老板', role: '供应商' } },
  { id: 'i', kind: 'rival', title: '对手那件', speaker: { name: '秘书', role: 'CEO 办公室' } },
  { id: 'j', kind: 'letter', title: '来信那件', speaker: { name: '记者', role: '本地餐饮头条' } },
  { id: 'k', kind: 'ask', title: '请示那件', speaker: { name: '何丽娜', role: '店长' } },
  { id: 'l', kind: 'meeting', title: '例会那件', speaker: { name: '林静姝', role: '董事会秘书' } },
  { id: 'm', kind: 'morning', title: '晨报那件', speaker: { name: '林静姝', role: '董事会秘书' } }
]`;

test('待办类别：战略只装 summit，其余既有事项各归其类，顺序不动', () => {
  const g = todoGame();
  ev(g, `globalThis.__items = ${SAMPLE};`);
  expect(ev(g, `immTodoCategoryOf('summit')`)).toBe('strategy');
  const cats = J(g, 'immTodoCategories(__items)');
  expect(cats.map(c => [c.id, c.label, c.count])).toEqual([
    ['all', '全部', 13], ['strategy', '战略', 1], ['urgent', '急事', 2],
    ['money', '钱的事', 2], ['store', '店里事', 4], ['people', '自己人', 4],
  ]);
  expect(cats[1].kinds).toEqual(['summit']);
  const pick = cat => J(g, `immTodoFilter('${cat}', __items).map(q => q.id)`);
  expect(pick('strategy')).toEqual(['a']);
  expect(pick('urgent')).toEqual(['b', 'f']);
  expect(pick('money')).toEqual(['c', 'g']);
  expect(pick('store')).toEqual(['d', 'h', 'i', 'j']);
  expect(pick('people')).toEqual(['e', 'k', 'l', 'm']);
  expect(pick('all')).toEqual(['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h', 'i', 'j', 'k', 'l', 'm']);
  // 不认识的类别按全部看；筛选不改原清单
  expect(pick('nope')).toEqual(pick('all'));
  expect(ev(g, '__items.length')).toBe(13);
  // 纯看清单不落键、不动现金（没打开过待办，状态域不该被建出来）
  expect(ev(g, 'GAME.state.immersion == null')).toBe(true);
  expect(cash(g)).toBe(5000000);
});

test('待办界面：页签带件数，选战略只摆战略那件，行里标类别', () => {
  const g = todoGame();
  ev(g, `globalThis.__items = ${SAMPLE};`);
  const all = ev(g, 'immQueueListUI(__items)');
  expect(all).toContain('待办 · 13 件');
  expect(all).toContain('data-imm-qcat="strategy"');
  expect(all).toContain('战略 · 1');
  expect(all).toContain('全部 · 13');
  expect(all).toContain('战略那件');
  expect(all).toContain('晨报那件');
  const strat = ev(g, `immQueueListUI(__items, 'strategy')`);
  expect(strat).toContain('待办 · 战略 1 件（共 13 件）');
  expect(strat).toContain('战略那件');
  expect(strat).toContain('战略 · 林静姝 · 董事会秘书');
  expect(strat).not.toContain('急报那件');
  expect(strat).not.toContain('发薪那件');
  expect(strat).toContain('aria-current="true"');
  for (const w of BANNED) expect(strat, '禁词：' + w).not.toContain(w);
  expect(ev(g, 'GAME.state.immersion == null')).toBe(true);
  expect(cash(g)).toBe(5000000);
});

test('待办空态：没这类事时是游戏世界说法，全部为空时旧说法保留', () => {
  const g = todoGame();
  ev(g, `globalThis.__items = [
    { id: 'b', kind: 'crisis', title: '急报那件', speaker: { name: '周敏', role: '品控总监' } }
  ];`);
  const strat = ev(g, `immQueueListUI(__items, 'strategy')`);
  expect(strat).toContain('待办 · 战略 0 件（共 1 件）');
  expect(strat).toContain('眼下没有战略上的事等着你，季度追踪到日子了，秘书会把这一季的账送到你桌上。');
  expect(strat).not.toContain('急报那件');
  expect(ev(g, `immTodoEmptyText('strategy')`))
    .toContain('眼下没有战略上的事等着你');
  const emptyAll = ev(g, 'immQueueListUI([])');
  expect(emptyAll).toContain('眼下没有等着你拿主意的事，有新情况会有人来找你。');
  expect(emptyAll).toContain('战略 · 0'); // 没事时也能翻到战略类看空态
  const emptyStrat = ev(g, `immQueueListUI([], 'strategy')`);
  expect(emptyStrat).toContain('眼下没有战略上的事等着你');
  for (const cat of ['urgent', 'money', 'store', 'people', 'other']) {
    const html = ev(g, `immQueueListUI([], '${cat}')`);
    expect(html).toContain('imm-empty');
    for (const w of BANNED) expect(html, '禁词：' + w).not.toContain(w);
  }
  expect(ev(g, 'GAME.state.immersion == null')).toBe(true);
});

test('没见过的事项归其他：有这类待办才摆其他页签', () => {
  const g = todoGame();
  ev(g, `globalThis.__items = [
    { id: 'x', kind: 'brandnew', title: '新来的那件', speaker: { name: '秘书', role: 'CEO 办公室' } },
    { id: 'a', kind: 'summit', title: '战略那件', speaker: { name: '林静姝', role: '董事会秘书' } }
  ];`);
  expect(ev(g, `immTodoCategoryOf('brandnew')`)).toBe('other');
  const cats = J(g, 'immTodoCategories(__items)');
  expect(cats[cats.length - 1]).toMatchObject({ id: 'other', label: '其他', count: 1 });
  expect(J(g, `immTodoFilter('other', __items).map(q => q.id)`)).toEqual(['x']);
  const html = ev(g, `immQueueListUI(__items, 'other')`);
  expect(html).toContain('其他 · 1');
  expect(html).toContain('新来的那件');
  expect(html).not.toContain('战略那件');
});

test('真队列筛选：战略提醒照常入队，筛选不改队列不落新键不动现金', () => {
  const g = todoGame();
  const it = ev(g, `immEnqueue({ kind: 'summit', title: '「营收冲到九千万」季度追踪到日子了',
    body: '把这一季的账摆出来对一对。', sourceKey: 'summit-track:res-1:1',
    speaker: { name: '林静姝', role: '董事会秘书', from: 'CEO 办公室' },
    options: [{ id: 'see', label: '去对这一季的账', primary: true },
      { id: 'later', label: '先放一放' }],
    payload: { itemId: 'res-1', quarterNo: 1 } })`);
  expect(it.priority).toBe(42); // 既有优先级不变
  ev(g, `immEnqueue({ kind: 'ask', title: '店长来请示', body: '拿个主意。',
    sourceKey: 'ask-1', speaker: { name: '何丽娜', role: '店长' },
    options: [{ id: 'ok', label: '就这么办', primary: true }] });`);
  const keysBefore = ev(g, 'Object.keys(GAME.state.immersion).sort().join(",")');
  const queueBefore = ev(g, 'JSON.stringify(immQueueList().map(q => q.id))');
  // 没传清单时读眼下队列；战略类只挑中季度追踪那件
  expect(J(g, `immTodoFilter('strategy').map(q => q.kind)`)).toEqual(['summit']);
  expect(J(g, 'immTodoCategories().filter(c => c.count > 0).map(c => c.id)'))
    .toEqual(['all', 'strategy', 'people']);
  const html = ev(g, `immQueueListUI(immQueueList(), 'strategy')`);
  expect(html).toContain('季度追踪到日子了');
  expect(html).not.toContain('店长来请示');
  // 筛选前后队列、状态键、现金一字不动；选哪类只记在界面手里
  expect(ev(g, 'JSON.stringify(immQueueList().map(q => q.id))')).toBe(queueBefore);
  expect(ev(g, 'Object.keys(GAME.state.immersion).sort().join(",")')).toBe(keysBefore);
  expect(ev(g, `'todoCat' in GAME.state.immersion`)).toBe(false);
  expect(cash(g)).toBe(5000000);
});
