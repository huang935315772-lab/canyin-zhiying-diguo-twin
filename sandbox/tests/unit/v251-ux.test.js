/* twin v2.51 · 体验打磨（C 组）：长列表分页/折叠、空态文案、渲染流畅度。
 * csr 逐店卡片默认只渲染前 8 家，展开后入口齐全、展开状态重渲染不丢；
 * annual 目标/记录、governance 议案/整改、csr 补助记录折叠；
 * 空态只写游戏世界的事、无禁用词；渲染不落键、不动现金。
 * 加载方式同 v250 三件套（createGame + vm 直载模块）。 */
import { test, expect } from 'vitest';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createGame, ev } from './harness.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const load = (g, f) => runInContext(fs.readFileSync(path.join(SB, f), 'utf8'), g, { filename: f });
const J = (g, code) => JSON.parse(ev(g, `JSON.stringify(${code})`));

function newGame(storeCount) {
  const g = createGame();
  load(g, 'history/history.js');
  load(g, 'annual.js');
  load(g, 'governance.js');
  load(g, 'csr.js');
  ev(g, `GAME.state.stores.list = Array.from({ length: ${storeCount} }, (_, i) => ({
    id: i + 1, name: '行无疆·店' + (i + 1), city: ['广州', '深圳', '上海', '北京'][i % 4],
    area: 120, seats: 60, health: 80, revenue: 8000, rating: 4.5, staff: 12,
    foodStar: 5, wastePct: 4 }));
  GAME.state.money.cash = 9000000;
  GAME.state.employees.list = Array.from({ length: 120 }, (_, i) => ({ name: '员工' + (i + 1) }));`);
  return g;
}
const count = (html, sub) => html.split(sub).length - 1;

test('csr 68 店默认只渲染前 8 家逐店卡片，展开后入口齐全，收起与状态不丢', () => {
  const g = newGame(68);
  const cash0 = ev(g, 'GAME.state.money.cash');
  let html = ev(g, 'csrHTML()');
  expect(html).toContain('行无疆·店8');
  expect(html).not.toContain('行无疆·店9');
  expect(html).not.toContain('行无疆·店68');
  expect(html).toContain('展开全部 68 家店');
  expect(html).toContain('先看前 8 家，其余 60 家先收着');
  expect(html).toContain('onclick="csrToggleMoreStores()"');
  // 默认只显 8 家的逐店入口（每家 3 样改造 + 1 认证 + 3 社区），整批入口仍在
  expect(count(html, 'data-csr-kitchen="')).toBe(24);
  expect(count(html, 'data-csr-cert="')).toBe(8);
  expect(count(html, 'data-csr-community="')).toBe(24);
  expect(count(html, 'data-csr-kitchen-batch="')).toBe(3);
  expect(html.length).toBeLessThan(30000); // 截断前约 14.5 万字符
  // 展开：68 家全在，逐店入口一家不少
  ev(g, 'csrToggleMoreStores()');
  html = ev(g, 'csrHTML()');
  expect(html).toContain('行无疆·店68');
  expect(html).toContain('收起，只看前 8 家');
  expect(count(html, 'data-csr-kitchen="')).toBe(204);
  expect(count(html, 'data-csr-cert="')).toBe(68);
  expect(count(html, 'data-csr-community="')).toBe(204);
  expect(html).toContain('data-csr-kitchen="68:glass"');
  expect(html).toContain('data-csr-cert="68"');
  expect(html).toContain('data-csr-community="68:elder:30000"');
  // 展开状态在重渲染后不丢（宿主整页重渲染也读同一标记）
  expect(ev(g, 'csrHTML()')).toContain('行无疆·店68');
  // 收起回到前 8 家
  ev(g, 'csrToggleMoreStores()');
  html = ev(g, 'csrHTML()');
  expect(html).not.toContain('行无疆·店68');
  expect(html).toContain('展开全部 68 家店');
  // 渲染与展开收起都不落键、不动现金
  expect(ev(g, 'GAME.state.csr')).toBeUndefined();
  expect(ev(g, 'GAME.state.money.cash')).toBe(cash0);
});

test('csr 店数不超过 8 家时不出现展开按钮，逐店入口照旧全显', () => {
  const g = newGame(4);
  const html = ev(g, 'csrHTML()');
  expect(html).not.toContain('展开全部');
  expect(html).not.toContain('csrToggleMoreStores');
  expect(count(html, 'data-csr-kitchen="')).toBe(12);
  expect(html).toContain('data-csr-kitchen="4:glass"');
});

test('csr 头部合计与 csrOverview 同口径（含没展开的店）', () => {
  const g = newGame(68);
  ev(g, `GAME.state.csr = {
    kitchen: {
      '60': { glass: { state: 'done', cost: 18000, builtDay: 210 },
              screen: { state: 'done', cost: 12000, builtDay: 210 },
              open: { state: 'building', cost: 22000, startDay: 214, doneDay: 226 } },
      '61': { glass: { state: 'done', cost: 18000, builtDay: 210 } }
    },
    fund: { balance: 0, totalIn: 0, totalAccrued: 0, totalOut: 0, monthlyPerHead: 0,
      startedDay: null, nextCycleDay: null, cycles: 0, grants: [], lastNote: '' },
    community: [{ id: 'c1', storeId: 62, projectId: 'elder', budget: 30000,
      startDay: 214, endDay: 314, state: 'active' }],
    certs: { '65': { state: 'certified', stars: 4, score: 80, certifiedDay: 200,
        expireDay: 565, criteria: null },
      '66': { state: 'certified', stars: 3, score: 65, certifiedDay: 100,
        expireDay: 200, criteria: null } },
    arrears: 0, lastDay: 214, seq: 1, log: [] };`);
  const ov = J(g, 'csrOverview()');
  expect(ov.kitchenBuilt).toBe(3);
  expect(ov.kitchenBuilding).toBe(1);
  expect(ov.maintPerDay).toBe(20 + 35 + 20);
  expect(ov.certifiedStores).toBe(1); // 66 店牌子已过期不算
  expect(ov.communityActive).toBe(1);
  const html = ev(g, 'csrHTML()'); // 默认折叠态，合计仍算全部 68 家
  expect(html).toContain('眼下做好了 3 样，还有 1 样在做，每天维护共 ¥75。');
  expect(html).toContain('眼下有 1 个社区项目正在做。');
  expect(html).toContain('眼下有 1 家店挂着牌子。');
  expect(html).not.toContain('行无疆·店60');
});

test('csr 补助记录先显 6 笔，更早的折叠点开看', () => {
  const g = newGame(4);
  ev(g, `GAME.mut.csr.fundInject(100000);
    GAME.state.csr.fund.grants = Array.from({ length: 10 }, (_, i) => ({
      day: 214 - i, cycle: 1, name: '员工' + (i + 1), kind: '大病补助',
      due: 10000, paid: 10000, discounted: false }));`);
  const html = ev(g, 'csrHTML()');
  expect(html).toContain('员工1的大病补助');
  expect(html).toContain('更早发出的补助（4 笔，点开看，再点收起）');
  expect(html).toContain('<details');
  expect(html).toContain('员工10的大病补助'); // 折叠里仍在，点开可见
});

test('annual 目标最近 3 个显、往年折叠；大会记录最近 6 条显、更早折叠', () => {
  const g = newGame(4);
  ev(g, `GAME.state.annual = {
    current: null,
    past: [{ id: 'a1', year: 2025, scaleId: 'standard', scaleLabel: '常规',
      budget: 80000, heldDay: 100, heldDate: '2025 年大会', summary: { text: '去年账目。' },
      awards: [], totalBonus: 0, partyDone: true, partyCost: 50000 }],
    goals: [2022, 2023, 2024, 2025, 2026].map(y => ({
      forYear: y, revenueTarget: y * 10000, storeTarget: y - 1950,
      reviewedDay: y < 2026 ? 200 : null, verdict: '达成', text: y + ' 年目标复盘过了。' })),
    archive: Array.from({ length: 9 }, (_, i) => ({
      kind: '荣誉', title: '记录' + (i + 1), date: '第 ' + (214 - i) + ' 天',
      detail: '第 ' + (i + 1) + ' 条记录。', amountYuan: 0, day: 214 - i })),
    effect: { morale: 0, reputation: 0, untilDay: null, source: '' },
    lastDay: 214, seq: 5, log: [] };`);
  const html = ev(g, 'annualHTML()');
  expect(html).toContain('2026 年：营收');
  expect(html).toContain('往年定下的目标（2 个，点开看，再点收起）');
  expect(html).toContain('2022 年：营收'); // 折叠里仍在
  expect(html).toContain('记录6');
  expect(html).toContain('更早的大会记录（3 条，点开看，再点收起）');
  expect(html).toContain('记录9');
  expect(count(html, '<details')).toBe(2);
});

test('governance 待表决先显 5 项、已表决先显 3 项、整改先显 3 个，其余折叠且入口不丢', () => {
  const g = newGame(4);
  ev(g, `GAME.state.capital = { equityStruct: { founderPct: 78, investorPct: 10, platformPct: 12 } };
    GAME.mut.governance.establishBoard();
    GAME.mut.governance.establishSupervisory();
    const gv = GAME.state.governance;
    gv.proposals = [
      ...Array.from({ length: 7 }, (_, i) => ({ id: 'p' + i, kind: 'invest',
        title: '待办议案' + (i + 1), amount: 600000, status: 'pending' })),
      ...Array.from({ length: 5 }, (_, i) => ({ id: 'd' + i, kind: 'acquire',
        title: '已办议案' + (i + 1), amount: 800000, status: 'approved',
        approve: 3, oppose: 0, validUntilDay: 300, consumedDay: null,
        votes: [{ seatType: 'founder', name: '你', vote: 'approve', why: '这事值得办。' }] }))
    ];
    gv.supervisory.lastCheckDay = 214;
    gv.supervisory.findings = Array.from({ length: 5 }, (_, i) => ({
      id: 'f' + i, kind: 'k' + i, title: '要整改的问题' + (i + 1),
      detail: '第 ' + (i + 1) + ' 个问题。', fixCost: 10000, status: 'open' }));`);
  const html = ev(g, 'governanceHTML()');
  expect(html).toContain('待办议案5');
  expect(html).toContain('其余待表决的议案（2 项，点开看，再点收起）');
  expect(html).toContain('待办议案7');
  expect(html).toContain('更早表决过的议案（2 项，点开看谁赞成谁反对，再点收起）');
  expect(html).toContain('已办议案5');
  expect(html).toContain('其余等着整改的问题（2 个，点开逐个整改，再点收起）');
  expect(count(html, 'data-gv-fix="')).toBe(5); // 折叠里的整改入口都在
  expect(html).toContain('data-gv-fix="f4"');
  expect(count(html, '<details')).toBe(3);
});

test('空态文案只写游戏世界的事：没店、没补助、没人选、没议案、请齐独董、查账无问题', () => {
  // csr：没有店 + 基金没发过补助
  const g1 = newGame(0);
  let html = ev(g1, 'csrHTML()');
  expect(html).toContain('眼下还没有开着的店。等第一家店开起来，再挑一家把后厨亮给客人看。');
  expect(html).toContain('基金还没发过补助。谁家遇上难处、补助发下去，这里会一笔笔记下');
  expect(html).not.toContain('门店档案');
  // annual：筹备中但挑不出表彰人选（无店长成绩、无门店经营记录）
  const g2 = newGame(0);
  ev(g2, `GAME.state.employees.list = []; GAME.mut.annual.prepare('simple');`);
  html = ev(g2, 'annualHTML()');
  expect(html).toContain('眼下还挑不出够格受表彰的人');
  expect(html).not.toContain('记录暂缺');
  // annual：开过会却没定过目标（定目标的日子已过）
  const g3 = newGame(4);
  ev(g3, `GAME.state.annual = { current: null,
    past: [{ id: 'a1', year: 2025, scaleId: 'simple', scaleLabel: '简办', budget: 30000,
      heldDay: 100, heldDate: '2025 年大会', summary: { text: '去年账目。' },
      awards: [], totalBonus: 0, partyDone: true, partyCost: 20000 }],
    goals: [], archive: [],
    effect: { morale: 0, reputation: 0, untilDay: null, source: '' },
    lastDay: 214, seq: 1, log: [] };`);
  html = ev(g3, 'annualHTML()');
  expect(html).toContain('还没当众定过明年的目标');
  // governance：没议案 + 独董请齐 + 查过账没问题
  const g4 = newGame(4);
  ev(g4, `GAME.state.capital = { equityStruct: { founderPct: 78, investorPct: 10, platformPct: 12 } };
    GAME.mut.governance.establishBoard();
    GAME.mut.governance.appointIndependent('chen');
    GAME.mut.governance.appointIndependent('zhou');
    GAME.mut.governance.appointIndependent('wu');
    GAME.mut.governance.establishSupervisory();
    GAME.state.governance.supervisory.lastCheckDay = 214;`);
  html = ev(g4, 'governanceHTML()');
  expect(html).toContain('桌上没有待表决的议案。有大事要办，先在上面把议案放上桌');
  expect(html).toContain('能请的独立董事都请到了');
  expect(html).toContain('监事会翻过账了，眼下没有查出要整改的问题');
});

test('三张卡渲染不报错、文案无禁用词（开局与展开态）', () => {
  const g = newGame(68);
  ev(g, `GAME.state.capital = { equityStruct: { founderPct: 78, investorPct: 10, platformPct: 12 } };`);
  const banned = ['ESG', 'AI', '中台', '数字化', '算法', '模型', '状态机', '决策引擎',
    '规则引擎', '指挥中心', '工作台皮肤', '权重', '系数', '模拟', 'Agent', '归因',
    '对标', '指标', '看板', '口径', '数据治理', '驾驶舱', '系统', '社会责任',
    '三层架构', 'GOAP', 'Utility', 'LLM', '内部模型', '模型口径'];
  for (const fn of ['csrHTML()', 'annualHTML()', 'governanceHTML()']) {
    const html = ev(g, fn);
    expect(html.length).toBeGreaterThan(100);
    for (const w of banned) expect(html, fn + ' 禁词：' + w).not.toContain(w);
  }
  ev(g, 'csrToggleMoreStores()');
  const expanded = ev(g, 'csrHTML()');
  for (const w of banned) expect(expanded, '展开态禁词：' + w).not.toContain(w);
  // 渲染不落键
  expect(ev(g, 'GAME.state.csr')).toBeUndefined();
  expect(ev(g, 'GAME.state.annual')).toBeUndefined();
  expect(ev(g, 'GAME.state.governance')).toBeUndefined();
});
