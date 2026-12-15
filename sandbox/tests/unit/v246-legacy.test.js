/* v2.46 遗留收尾：巡店跳天补轮 / 例会议题自选 / 成本中心实际数按月落账。
 * 全部真账、默认开局零变化、旧档可读。加载方式同 v245-ops / v245-finance。 */
import { test, expect } from 'vitest';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createGame, ev } from './harness.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const load = (g, f) => runInContext(fs.readFileSync(path.join(SB, f), 'utf8'), g, { filename: f });
const J = (g, code) => JSON.parse(ev(g, `JSON.stringify(${code})`));

function newOpsGame() {
  const g = createGame();
  load(g, 'storeops/storeops.js');
  ev(g, `
    GAME.state.stores.list = [
      { id: 1, name: '行无疆·上海1店', city: '上海', zone: '陆家嘴', kind: '快餐', mgr: '赵明轩',
        area: 260, seats: 80, health: 92, rating: 4.7, status: '营业中', cert: '齐全', revenue: 8000 },
      { id: 2, name: '行无疆·广州1店', city: '广州', zone: '珠江新城', kind: '茶楼', mgr: '马俊杰',
        area: 180, seats: 60, health: 80, rating: 4.2, status: '营业中', cert: '齐全', revenue: 5000 },
      { id: 3, name: '行无疆·广州2店', city: '广州', zone: '客村', kind: '快餐', mgr: '胡文斌',
        area: 150, seats: 50, health: 62, rating: 3.9, status: '营业中', cert: '待补', revenue: 3000 },
    ];
    GAME.state.employees.list = [
      { id: 'e1', name: '王督导', pos: '运营督导', slot: '运营督导', dept: 'ops', ability: 82, perf: 80, salary: 12000, workload: 80, status: '在职' },
    ];
    GAME.mut.money.earn(2000000, '遗留收尾深测注资');
  `);
  return g;
}
const cash = (g) => ev(g, 'GAME.sel.cash()');
const adv = (g, n) => ev(g, `GAME.mut.time.advanceDays(${n})`);

function newFinGame() {
  const g = createGame();
  ev(g, 'seedTalent(); seedAppr(); seedCross();');
  load(g, 'finance/accounting.js');
  load(g, 'finance/ledger.js');
  load(g, 'finance/statements.js');
  load(g, 'finance/forecast.js');
  ev(g, `for (var d = 182; d <= 211; d++) {
    GAME.state.money.journalDaily[d] = { byAcct: {
      rev_store: { inC: 1000000, outC: 0 }, food: { inC: 0, outC: 380000 },
      labor: { inC: 0, outC: 200000 }, rent: { inC: 0, outC: 100000 },
      util: { inC: 0, outC: 60000 }, misc: { inC: 0, outC: 10000 }, tax: { inC: 0, outC: 20000 } } };
  }
  GAME.state.stores.list = [
    { id: 1, name: '行无疆·广州1店', city: '广州', health: 88, revenue: 9000, mgr: '马俊杰' },
    { id: 2, name: '行无疆·广州2店', city: '广州', health: 72, revenue: 7000, mgr: '罗美玲' },
    { id: 3, name: '行无疆·深圳1店', city: '深圳', health: 86, revenue: 8000, mgr: '朱晓燕' }
  ];
  GAME.mut.money.earn(2000000, '遗留收尾深测注资');`);
  return g;
}
const finCash = (g) => ev(g, 'GAME.state.money.cash');

test('默认开局零变化：看候选议题不建状态不收费，界面有议题勾选且文案干净', () => {
  const g = newOpsGame();
  const c0 = cash(g);
  const cands = J(g, `GAME.mut.storeops.meetingCandidates('week')`);
  expect(cands.map(c => c.id)).toEqual(['health', 'revAvg', 'rating', 'lowRev']);
  expect(cands.every(c => c.title && c.resolutionText && c.target != null)).toBe(true);
  expect(ev(g, 'GAME.state.storeops && GAME.state.storeops.deep')).toBeFalsy();
  expect(cash(g)).toBe(c0);
  const html = ev(g, 'storeOpsDetailHTML(3)');
  for (const t of ['这次议什么，你来挑', 'data-sd-topic="rating"', '评分最低的店怎么改', '营收垫底的店怎么带'])
    expect(html).toContain(t);
  for (const bad of ['模型口径', '内部模型', '指挥中心', '工作台皮肤', '状态机', '决策引擎'])
    expect(html).not.toContain(bad);
  adv(g, 40);
  expect(ev(g, 'GAME.state.storeops && GAME.state.storeops.deep')).toBeFalsy();
  expect(cash(g)).toBe(c0);
});

test('巡店跳天补轮：跨 5 轮逐轮按原定日子补齐，差旅逐轮真扣，整改不重复立不重复罚', () => {
  const g = newOpsGame();
  const c0 = cash(g);
  const ap = ev(g, `opsAppointRegionMgr('广州', { empId: 'e1', cycleDays: 7 })`);
  expect(ap.ok).toBe(true); // 任命费 8000，首巡第 217 天，往后每 7 天一轮
  adv(g, 31); // 跳到第 245 天：217/224/231/238/245 共 5 轮到期
  // 现金 = 任命 8000 + 区域津贴 3000（第 244 天到期）+ 5 轮差旅 ×2000
  expect(cash(g)).toBe(c0 - 8000 - 3000 - 5 * 2000);
  const recs = J(g, 'opsInspections()');
  const days = [...new Set(recs.map(r => r.day))].sort((a, b) => a - b);
  expect(days).toEqual([217, 224, 231, 238, 245]); // 逐轮按原定日子落记录
  expect(recs.filter(r => r.travelCost === 2000).length).toBe(5); // 差旅逐轮留账
  const bad = recs.filter(r => r.storeId === 3);
  expect(bad.filter(r => r.status === '待整改').length).toBe(1); // 只立一条整改
  expect(bad.filter(r => r.status === '整改跟进').length).toBe(4); // 后面只跟进
  expect(bad.find(r => r.status === '待整改').dueDay).toBe(224);
  expect(ev(g, 'GAME.state.stores.list[2].health')).toBe(60); // 逾期只罚一次 62-2
  expect(ev(g, 'GAME.state.stores.list[1].health')).toBe(85); // 好店每轮通过 +1，共 5 轮
  const ov = J(g, 'opsDeepOverview()');
  expect(ov.regionMgrs[0].nextInspectDay).toBe(252);
  expect(ov.openInspections.length).toBe(1);
  // 重复结算不重复补、不重复扣
  ev(g, 'opsDeepTick(); opsDeepTick(); storeOpsDayTick()');
  expect(cash(g)).toBe(c0 - 21000);
  expect(ev(g, 'opsInspections().length')).toBe(recs.length);
  // 跟进记录不能单独整改花钱，原整改照常办
  const follow = bad.find(r => r.status === '整改跟进');
  expect(ev(g, `opsRectify('${follow.id}')`).ok).toBe(false);
  expect(cash(g)).toBe(c0 - 21000);
  const open = bad.find(r => r.status === '待整改');
  const fix = ev(g, `opsRectify('${open.id}')`);
  expect(fix.ok).toBe(true);
  expect(cash(g)).toBe(c0 - 21000 - fix.cost);
});

test('巡店补轮现金不够：停在没跑成的那一轮，现金宽裕后从那一轮接着补', () => {
  const g = newOpsGame();
  ev(g, `opsAppointRegionMgr('广州', { empId: 'e1', cycleDays: 7 })`);
  ev(g, 'GAME.state.money.cash = 7500'); // 津贴 3000 + 两轮差旅 4000 后只剩 500
  adv(g, 31);
  expect(cash(g)).toBe(500);
  expect(ev(g, 'opsDeepOverview().regionMgrs[0].nextInspectDay')).toBe(231); // 停在第三轮
  expect([...new Set(J(g, 'opsInspections()').map(r => r.day))]).toEqual([217, 224]);
  ev(g, `GAME.mut.money.earn(10000, '回款')`);
  ev(g, 'opsDeepOverview()'); // 读入口懒结算接着补 231/238/245 三轮
  expect(cash(g)).toBe(10500 - 3 * 2000);
  expect([...new Set(J(g, 'opsInspections()').map(r => r.day))].sort((a, b) => a - b))
    .toEqual([217, 224, 231, 238, 245]);
  expect(ev(g, 'opsDeepOverview().regionMgrs[0].nextInspectDay')).toBe(252);
  ev(g, 'opsDeepTick(); opsDeepTick()');
  expect(cash(g)).toBe(4500); // 不重复补
});

test('例会议题自选：挑评分与垫底营收两条，只议这两条，决议可测、复盘发奖照旧', () => {
  const g = newOpsGame();
  const c0 = cash(g);
  // 挑眼下议不了的（没有没销项的整改）整场不开、一分不扣；挑太多也不开
  expect(ev(g, `opsHoldMeeting('week', { topics: ['rectify'] })`).ok).toBe(false);
  expect(ev(g, `opsHoldMeeting('week', { topics: ['health', 'revAvg', 'rating', 'lowRev'] })`).ok).toBe(false);
  expect(ev(g, `opsHoldMeeting('week', { topics: [] })`).ok).toBe(false);
  expect(cash(g)).toBe(c0);
  const m = ev(g, `GAME.mut.storeops.holdMeeting('week', { topics: ['rating', 'lowRev', 'rating'] })`);
  expect(m.ok).toBe(true);
  expect(m.cost).toBe(4500);
  expect(cash(g)).toBe(c0 - 4500);
  expect(m.meeting.topics).toEqual(['rating', 'lowRev']); // 重复挑的只算一条
  expect(m.meeting.topicTitles).toEqual(['评分最低的店怎么改', '营收垫底的店怎么带']);
  expect(m.meeting.agenda.length).toBe(2);
  expect(m.meeting.resolutions.map(r => r.metric)).toEqual(['rating', 'storeRevenue']);
  expect(m.meeting.resolutions[0].target).toBe(4); // 评分 3.9 → 4.0
  expect(m.meeting.resolutions[1].target).toBe(3300); // 营收 3000 → 3300
  expect(m.meeting.minutes).toContain('行无疆·广州2店');
  // 把两件事都做成，到期复盘照旧发奖
  ev(g, 'GAME.state.stores.list[2].rating = 4.1; GAME.state.stores.list[2].revenue = 3400');
  adv(g, 7);
  const done = J(g, 'opsMeetings()[0]');
  expect(done.resolutions.map(r => r.status)).toEqual(['已达成', '已达成']);
  expect(done.resolutions.every(r => r.bonusPaid)).toBe(true);
  expect(cash(g)).toBe(c0 - 4500 - 10000);
  ev(g, 'opsDeepTick(); opsDeepTick()');
  expect(cash(g)).toBe(c0 - 14500); // 奖金只发一次
});

test('例会不挑议题照旧；降级预警也能挑来议，撤预警算达成', () => {
  const g = newOpsGame();
  const m = ev(g, `opsHoldMeeting('week')`);
  expect(m.ok).toBe(true);
  expect(m.meeting.topics).toBeNull();
  expect(m.meeting.resolutions.map(r => r.metric)).toEqual(['health', 'revAvg']);

  const g2 = newOpsGame();
  ev(g2, 'opsGradeEvaluateAll()');
  ev(g2, 'Object.assign(GAME.state.stores.list[0], { revenue: 1000, rating: 3.0, health: 40 })');
  ev(g2, 'opsGradeEvaluateAll()');
  expect(ev(g2, 'opsGradeOf(1).warning')).toBeTruthy();
  const cands = J(g2, `opsMeetingCandidates('month')`);
  const warn = cands.find(c => c.id === 'warning');
  expect(warn).toBeTruthy();
  expect(warn.baseline).toBe(1);
  expect(warn.target).toBe(0);
  const mm = ev(g2, `opsHoldMeeting('month', { topics: ['warning'] })`);
  expect(mm.ok).toBe(true);
  expect(mm.meeting.resolutions.length).toBe(1);
  ev(g2, 'Object.assign(GAME.state.stores.list[0], { revenue: 8000, rating: 4.7, health: 92 })');
  adv(g2, 30); // 整改期内拉回来撤预警，月例会决议到期复盘
  const done = J(g2, 'opsMeetings()[0]');
  expect(done.resolutions[0].status).toBe('已达成');
  expect(done.resolutions[0].value).toBe(0);
  expect(done.resolutions[0].bonusPaid).toBe(true);
});

test('成本中心按月落账：当月结转、过完定格，历史月份不随现时数变，与预算考核同源', () => {
  const g = newFinGame();
  ev(g, `GAME.mut.finBudget.issue('steady');
    DEPTS.find(function(d){return d.id==='ops';}).used = 92;
    DEPTS.find(function(d){return d.id==='mkt';}).used = 110;
    GAME.mut.finDeep.costEnable(true);`);
  // 12 月整月实际（与预算考核读同一份）
  const bm = J(g, 'finBudgetState().budget.months[0]');
  ev(g, `finBudgetState().actuals['2026-12'] = { ym: '2026-12', days: 31, orders: 9000,
    revC: ${bm.revC}, foodC: ${Math.round(bm.revC * 0.38)}, laborC: ${Math.round(bm.revC * 0.2)},
    rentC: 1000000, utilC: ${Math.round(bm.revC * 0.06)}, otherC: 0, taxC: 0 }`);
  const repDec = J(g, `GAME.sel.finCostCenterReport('2026-12')`);
  expect(repDec.fromLedger).toBe(false); // 当月现时数，顺手结转落账
  const led0 = J(g, `GAME.sel.finCostMonthlyLedger('2026-12')`);
  expect(led0.finalized).toBe(false);
  expect(led0.rows.find(r => r.id === 'ops').actualC).toBe(Math.round(182 * 10000 * 100 * 0.92));
  // 当月内已消耗变了，结转跟着更新；月底留下的就是整月数
  ev(g, `DEPTS.find(function(d){return d.id==='ops';}).used = 50; finDeepTick(214);`);
  expect(J(g, `finCostMonthlyLedger('2026-12')`).rows.find(r => r.id === 'ops').ratioBp).toBe(5000);
  ev(g, `DEPTS.find(function(d){return d.id==='ops';}).used = 92; finDeepTick(214);`);
  const before = finCash(g);
  ev(g, 'GAME.state.time.day = 243; finDeepTick(243)'); // 2027-01，12 月定格并结算
  const led = J(g, `finCostMonthlyLedger('2026-12')`);
  expect(led.finalized).toBe(true);
  expect(led.rows.find(r => r.id === 'ops').ratioBp).toBe(9200);
  expect(led.rows.find(r => r.id === 'mkt').ratioBp).toBe(11000);
  // 门店实际合计与预算考核同一份实际的食材+人工+水电燃气对得上（分到元的尾差）
  expect(led.budgetCtrlC).toBe(Math.round(bm.revC * 0.38) + Math.round(bm.revC * 0.2) + Math.round(bm.revC * 0.06));
  expect(Math.abs(led.storeActualDiffC)).toBeLessThanOrEqual(100);
  const reports = J(g, 'finDeepState().cost.reports');
  const dec = reports.find(r => r.ym === '2026-12');
  expect(dec).toBeTruthy();
  expect(dec.lines.find(l => l.id === 'ops').actualC).toBe(led.rows.find(r => r.id === 'ops').actualC);
  expect(finCash(g)).toBe(before - dec.totalReward);
  // 现时数全变了，历史月份一分不动
  ev(g, `DEPTS.forEach(function(d){ d.used = 10; }); GAME.state.stores.list.forEach(function(s){ s.revenue = 100; });`);
  const back = J(g, `GAME.sel.finCostCenterReport('2026-12')`);
  expect(back.fromLedger).toBe(true);
  expect(back.rows.find(r => r.id === 'ops').ratioBp).toBe(9200);
  expect(back.totals).toEqual(led.totals);
  ev(g, 'finDeepTick(244); finCostCenterSettle("2026-12");');
  expect(finCash(g)).toBe(before - dec.totalReward); // 不重复发奖励
  const html = ev(g, `_fdCostViewYm = '2026-12'; var _h = finDeepHTML(); _fdCostViewYm = null; _h;`);
  expect(html).toContain('2026年12月 · 已落账');
  expect(html).toContain('回看就是当时那一份');
  expect(html).toContain('92.00%'); // 回看的是落账那份，不是现时 10%
  for (const w of ['状态机', '模型口径', '内部模型', '决策引擎', '指挥中心', '口径'])
    expect(html).not.toContain(w);
});

test('成本中心跳月补结：每个月读自己落的那份账，不拿同一个数结几个月', () => {
  const g = newFinGame();
  ev(g, `GAME.mut.finBudget.issue('steady');
    DEPTS.find(function(d){return d.id==='ops';}).used = 80;
    GAME.mut.finDeep.costEnable(true);`);
  ev(g, 'GAME.state.time.day = 243; finDeepTick(243)'); // 进 2027-01：结 12 月，1 月开始结转
  ev(g, `DEPTS.find(function(d){return d.id==='ops';}).used = 90; finDeepTick(250);`); // 1 月内更新结转
  const before = finCash(g);
  ev(g, 'GAME.state.time.day = 274; finDeepTick(274)'); // 进 2027-02：结 1 月
  const dec = J(g, `finCostMonthlyLedger('2026-12')`);
  const jan = J(g, `finCostMonthlyLedger('2027-01')`);
  expect(dec.finalized).toBe(true);
  expect(jan.finalized).toBe(true);
  expect(dec.rows.find(r => r.id === 'ops').ratioBp).toBe(8000);
  expect(jan.rows.find(r => r.id === 'ops').ratioBp).toBe(9000); // 各月各的数
  const reports = J(g, 'finDeepState().cost.reports');
  expect(reports.map(r => r.ym)).toEqual(['2026-12', '2027-01']);
  expect(reports[0].lines.find(l => l.id === 'ops').actualC)
    .not.toBe(reports[1].lines.find(l => l.id === 'ops').actualC);
  expect(finCash(g)).toBe(before - reports[1].totalReward);
  const months = J(g, 'finCostMonthlyLedger()').map(e => e.ym);
  expect(months).toEqual(['2027-02', '2027-01', '2026-12']); // 新到旧可回看
  ev(g, 'finDeepTick(275); finDeepTick(276);');
  expect(finCash(g)).toBe(before - reports[1].totalReward); // 重复推进不重复结
  expect(ev(g, 'finDeepState().cost.reports.length')).toBe(2);
});

test('没落账的旧月份不假结；旧档已结报告可回看；未开启零变化', () => {
  const g = newFinGame();
  const c0 = finCash(g);
  expect(J(g, 'finCostMonthlyLedger()')).toEqual([]);
  expect(ev(g, 'GAME.state.valuation && GAME.state.valuation.finDeep')).toBeFalsy();
  expect(finCash(g)).toBe(c0);
  // 开启后一跳三个月：12 月有落账、2 月刚过完补记，1 月没落账如实标出
  ev(g, `GAME.mut.finBudget.issue('steady'); GAME.mut.finDeep.costEnable(true);`);
  ev(g, 'GAME.state.time.day = 302; finDeepTick(302)'); // 2027-03
  const yms = J(g, 'finDeepState().cost.reports').map(r => r.ym);
  expect(yms).toContain('2026-12');
  expect(yms).toContain('2027-02');
  expect(yms).not.toContain('2027-01');
  const jan = J(g, `finCostCenterReport('2027-01')`);
  expect(jan.missingLedger).toBe(true);
  expect(jan.rows.every(r => r.actualC === null)).toBe(true); // 不拿现时数冒充
  const r = J(g, `finCostCenterSettle('2027-01')`);
  expect(r.ok).toBe(false);
  expect(r.missingLedger).toBe(true);

  // 旧档：只有已结报告、没有落账表，回看从报告还原且不被补记覆盖
  const old = newFinGame();
  ev(old, `GAME.state.valuation = { finDeep: {
      enabled: { assess: false, cost: true, audit: false },
      cost: { enabledYm: '2026-12', settled: { '2026-12': 243 }, frozen: {},
        reports: [{ ym: '2026-12', label: '2026年12月', settledDay: 243, totalReward: 0, overCount: 0,
          lines: [{ kind: 'dept', id: 'ops', name: '运营管理中心', owner: '王建国',
            targetC: 182000000, actualC: 167440000, ratioBp: 9200, reward: 0, freezeC: 0, verdict: '' }] }] },
      assess: {}, audit: {}, totals: {} } };
    GAME.state.time.day = 243;`);
  const entry = J(old, `finCostMonthlyLedger('2026-12')`);
  expect(entry.source).toBe('已结报告');
  expect(entry.rows[0].actualC).toBe(167440000);
  const back = J(old, `finCostCenterReport('2026-12')`);
  expect(back.fromLedger).toBe(true);
  expect(back.rows[0].ratioBp).toBe(9200);
});
