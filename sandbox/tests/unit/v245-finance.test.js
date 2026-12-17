/* twin v2.45 · 财务深化（sandbox/finance/accounting.js 末段）。
 * 预算考核兑现 / 成本中心责任制 / 内部审计轮换：
 * 默认全关开局零变化、开启后真扣现金逐分对平、重复结算不重复发奖。
 * 加载方式同 v231-finance.test.js（createGame + vm 直载模块）。 */
import { test, expect } from 'vitest';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createGame, ev } from './harness.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const load = (g, f) => runInContext(fs.readFileSync(path.join(SB, f), 'utf8'), g, { filename: f });
function newGame() {
  const g = createGame();
  ev(g, 'seedTalent(); seedAppr(); seedCross();');
  load(g, 'finance/accounting.js');
  load(g, 'finance/ledger.js');
  load(g, 'finance/statements.js');
  load(g, 'finance/forecast.js');
  // 2026-11 整月账目（同 v231）：日营收 ¥10,000，月利润 ¥69,000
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
  GAME.mut.money.earn(2000000, '财务深化深测注资');`);
  return g;
}
const cash = g => ev(g, 'GAME.state.money.cash');
const J = (g, code) => JSON.parse(ev(g, `JSON.stringify(${code})`));
function issueAndActual(g, revRatio, costRatio) {
  ev(g, `GAME.mut.finBudget.issue('steady')`);
  const bm = J(g, 'finBudgetState().budget.months[0]');
  const revC = Math.round(bm.revC * revRatio);
  const budCost = bm.revC - bm.netC;
  const actCost = Math.round(budCost * costRatio);
  // 实际成本全记在食材一行，其余为 0，利润偏差与考核分都可手算
  ev(g, `finBudgetState().actuals['2026-12'] = { ym: '2026-12', days: 31, orders: 9000,
    revC: ${revC}, foodC: ${actCost}, laborC: 0, rentC: 0, utilC: 0, otherC: 0, taxC: 0 }`);
  return { bm, revC, budCost, actCost };
}

test('默认全关开局零变化：读数/渲染/日推进都不落键、不动现金不动人', () => {
  const g = newGame();
  const before = cash(g);
  const perf0 = ev(g, `GAME.state.employees.list.reduce(function(n,e){return n+e.perf;},0)`);
  expect(ev(g, 'finDeepTick(215)')).toBe(false);
  expect(J(g, 'GAME.sel.finDeepOverview()').started).toBe(false);
  const html = ev(g, 'finDeepHTML()');
  expect(html).toContain('开启预算考核兑现');
  expect(html).toContain('开启成本责任');
  expect(html).toContain('开启审计轮换');
  expect(ev(g, 'GAME.state.valuation && GAME.state.valuation.finDeep')).toBeFalsy();
  expect(cash(g)).toBe(before);
  expect(ev(g, `GAME.state.employees.list.reduce(function(n,e){return n+e.perf;},0)`)).toBe(perf0);
  // 旧档残缺字段自愈
  ev(g, `GAME.state.valuation = { finDeep: { enabled: { assess: true }, assess: 'x', cost: null, audit: { schedule: 'y' } } };`);
  const fd = J(g, 'finDeepState()');
  expect(fd.enabled.assess).toBe(true);
  expect(fd.enabled.cost).toBe(false);
  expect(fd.assess.records).toEqual([]);
  expect(fd.audit.schedule).toEqual([]);
  expect(fd.totals.assessPaid).toBe(0);
});

test('预算考核兑现：达标真发奖金逐人对平，重复结算不重复发', () => {
  const g = newGame();
  const { revC } = issueAndActual(g, 1.05, 1.0); // 营收完成 105%，成本不超
  ev(g, 'GAME.mut.finDeep.assessEnable(true)');
  const before = cash(g);
  ev(g, 'GAME.state.time.day = 243; finDeepTick(243)'); // 2027-01，12 月已结束
  const recs = J(g, 'finDeepState().assess.records');
  expect(recs.length).toBe(1);
  const r = recs[0];
  expect(r.ym).toBe('2026-12');
  expect(r.revBp).toBe(10500);
  expect(r.costBp).toBe(10000);
  expect(r.scoreBp).toBe(Math.round(10500 * 0.6 + 10000 * 0.4)); // 10300
  expect(r.poolYuan).toBe(Math.round(revC / 100 * 80 / 10000)); // 100 分档：实际营收 0.8%
  expect(r.paidYuan).toBe(r.poolYuan);
  expect(r.lines.reduce((n, l) => n + l.amount, 0)).toBe(r.paidYuan); // 逐人合计 = 实付
  expect(cash(g)).toBe(before - r.paidYuan); // 现金真少了这么多
  expect(r.lines.filter(l => l.kind === 'dept').length).toBe(14);
  expect(r.lines.filter(l => l.kind === 'store').length).toBe(3);
  expect(r.lines.every(l => l.owner)).toBe(true);
  expect(ev(g, 'finDeepState().totals.assessPaid')).toBe(r.paidYuan);
  // 幂等：再 tick、再读数、再开页面都不重复发
  ev(g, 'finDeepTick(244); GAME.sel.finDeepOverview(); finDeepHTML(); finAssessSettleDue();');
  expect(cash(g)).toBe(before - r.paidYuan);
  expect(ev(g, 'finDeepState().assess.records.length')).toBe(1);
});

test('预算考核兑现：没完成不发奖、负责人绩效真扣；现金不够先记着补发', () => {
  const g = newGame();
  issueAndActual(g, 0.8, 1.1); // 营收 80%，成本超一成
  const perf0 = ev(g, `GAME.state.employees.list.find(function(e){return e.name==='王建国';}).perf`);
  ev(g, 'GAME.mut.finDeep.assessEnable(true)');
  const before = cash(g);
  ev(g, 'GAME.state.time.day = 243; finDeepTick(243)');
  const r = J(g, 'finDeepState().assess.records[0]');
  expect(r.scoreBp).toBeLessThan(9000);
  expect(r.paidYuan).toBe(0);
  expect(cash(g)).toBe(before);
  expect(r.penalties.length).toBe(17); // 14 部门 + 3 门店
  expect(ev(g, `GAME.state.employees.list.find(function(e){return e.name==='王建国';}).perf`)).toBe(perf0 - 2);
  ev(g, 'finDeepTick(250)');
  expect(ev(g, `GAME.state.employees.list.find(function(e){return e.name==='王建国';}).perf`)).toBe(perf0 - 2); // 不重复扣

  const poor = newGame();
  issueAndActual(poor, 1.05, 1.0);
  ev(poor, 'GAME.mut.finDeep.assessEnable(true)');
  ev(poor, 'GAME.state.money.cash = 100; GAME.state.time.day = 243; finDeepTick(243)');
  expect(ev(poor, 'finDeepState().assess.records.length')).toBe(0); // 没钱不硬发、不留假账
  expect(cash(poor)).toBe(100);
  ev(poor, `GAME.mut.money.earn(500000, '回款'); finDeepTick(244)`);
  expect(ev(poor, 'finDeepState().assess.records.length')).toBe(1); // 现金宽裕自动补发
  expect(ev(poor, 'finDeepState().assess.records[0].paidYuan')).toBeGreaterThan(0);
});

test('预算期满年终兑现：12 个月都结完再结一次年终，同样幂等', () => {
  const g = newGame();
  ev(g, `GAME.mut.finBudget.issue('steady');
    finBudgetState().budget.months.forEach(function(m){
      finBudgetState().actuals[m.ym] = { ym: m.ym, days: 30, orders: 9000,
        revC: Math.round(m.revC * 1.02), foodC: m.revC - m.netC, laborC: 0, rentC: 0, utilC: 0, otherC: 0, taxC: 0 };
    });
    GAME.mut.finDeep.assessEnable(true);`);
  const before = cash(g);
  ev(g, 'GAME.state.time.day = 610; finDeepTick(610)'); // 预算期（2026-12 起 12 个月）已过完
  const recs = J(g, 'finDeepState().assess.records');
  expect(recs.filter(r => r.kind === 'month').length).toBe(12);
  const annual = recs.filter(r => r.kind === 'annual');
  expect(annual.length).toBe(1);
  expect(annual[0].paidYuan).toBeGreaterThan(0);
  const totalPaid = recs.reduce((n, r) => n + r.paidYuan, 0);
  expect(cash(g)).toBe(before - totalPaid);
  expect(ev(g, 'finDeepState().totals.assessPaid')).toBe(totalPaid);
  ev(g, 'finDeepTick(611); finDeepHTML();');
  expect(cash(g)).toBe(before - totalPaid);
});

test('成本中心：报告明示算谁头上与预警，月末节约发奖、超支追责冻结', () => {
  const g = newGame();
  ev(g, `GAME.mut.finBudget.issue('steady');
    DEPTS.find(function(d){return d.id==='ops';}).used = 92;
    DEPTS.find(function(d){return d.id==='mkt';}).used = 110;
    GAME.mut.finDeep.costEnable(true);`);
  const rep = J(g, `GAME.sel.finCostCenterReport('2026-12')`);
  expect(rep.rows.length).toBe(17); // 14 部门 + 3 门店
  const ops = rep.rows.find(r => r.id === 'ops');
  expect(ops.owner).toBe('王建国');
  expect(ops.scope).toContain('人工');
  expect(ops.targetC).toBe(182 * 10000 * 100); // 月预算 182 万
  expect(ops.ratioBp).toBe(9200);
  expect(ops.status).toBe('快花超了');
  expect(rep.rows.find(r => r.id === 'mkt').status).toBe('超支');
  const store = rep.rows.find(r => r.kind === 'store');
  expect(store.scope).toContain('食材');
  expect(store.owner).toBeTruthy();

  const perfMkt0 = ev(g, `GAME.state.employees.list.find(function(e){return e.name==='孙悦';}).perf`);
  const before = cash(g);
  ev(g, 'GAME.state.time.day = 243; finDeepTick(243)'); // 结 2026-12（及更早两月）
  const reports = J(g, 'finDeepState().cost.reports');
  const dec = reports.find(r => r.ym === '2026-12');
  expect(dec).toBeTruthy();
  expect(dec.lines.reduce((n, l) => n + l.reward, 0)).toBe(dec.totalReward);
  const totalReward = reports.reduce((n, r) => n + r.totalReward, 0);
  expect(cash(g)).toBe(before - totalReward); // 奖励真从现金出
  expect(ev(g, 'finDeepState().totals.costRewardPaid')).toBe(totalReward);
  const mktLine = dec.lines.find(l => l.id === 'mkt');
  expect(mktLine.freezeC).toBeGreaterThan(0); // 超支追责：下月先扣一截
  expect(ev(g, `GAME.state.employees.list.find(function(e){return e.name==='孙悦';}).perf`)).toBeLessThan(perfMkt0);
  const rep2 = J(g, `GAME.sel.finCostCenterReport('2027-01')`);
  expect(rep2.rows.find(r => r.id === 'mkt').frozenC).toBeGreaterThan(0);
  expect(rep2.rows.find(r => r.id === 'mkt').effectiveTargetC)
    .toBeLessThan(rep2.rows.find(r => r.id === 'mkt').targetC);
  // 幂等：重复 tick 不重复发奖励、不重复冻结
  const frozen0 = ev(g, `finDeepState().cost.frozen['dept:mkt']`);
  ev(g, 'finDeepTick(244); finCostCenterSettle("2026-12"); finDeepHTML();');
  expect(cash(g)).toBe(before - totalReward);
  expect(ev(g, `finDeepState().cost.frozen['dept:mkt']`)).toBe(frozen0);
});

test('审计轮换：排期避熟人、真查真立整改、整改花钱、逾期扣绩效', () => {
  const g = newGame();
  ev(g, `DEPTS.find(function(d){return d.id==='ops';}).used = 95;`);
  const before = cash(g);
  ev(g, 'GAME.mut.finDeep.auditEnable(true)'); // 开启即排表并查本月
  const sched = J(g, 'finDeepState().audit.schedule');
  expect(sched.length).toBeGreaterThanOrEqual(21); // 7 位审计 × 3 个月
  // 同一位审计相邻月份不查同一家，半年内不重复
  const byAuditor = {};
  for (const a of sched) (byAuditor[a.auditorId] = byAuditor[a.auditorId] || []).push(a);
  for (const list of Object.values(byAuditor)) {
    const keys = list.map(a => a.kind + ':' + a.targetId);
    expect(new Set(keys).size).toBe(keys.length);
  }
  expect(sched.every(a => a.targetId !== 'aud')).toBe(true); // 不查自己家
  const ran = sched.filter(a => a.ym === '2026-12');
  expect(ran.every(a => a.status === '已查')).toBe(true);
  const findings = J(g, 'finDeepState().audit.findings');
  expect(findings.length).toBeGreaterThanOrEqual(ran.length);
  expect(cash(g)).toBe(before - ran.length * 800); // 出差费真扣
  const open = findings.filter(f => f.status === '待整改');
  expect(open.length).toBeGreaterThan(0); // 运营预算消耗 95% / 内控包办等真问题
  const ind = J(g, 'GAME.sel.finAuditIndependence()');
  expect(ind.repeats).toBe(0);
  expect(ind.score).toBe(100 - ind.unseparated * 2);
  // 重复查本月不重复花钱
  ev(g, 'finAuditRun("2026-12"); finDeepTick(214);');
  expect(cash(g)).toBe(before - ran.length * 800);
  // 整改真花钱、状态真变
  const f0 = open[0];
  const c1 = cash(g);
  const rr = J(g, `GAME.mut.finDeep.auditRectify('${f0.id}')`);
  expect(rr.ok).toBe(true);
  expect(cash(g)).toBe(c1 - f0.cost);
  expect(J(g, `GAME.mut.finDeep.auditRectify('${f0.id}')`).ok).toBe(false); // 不重复整改
  // 其余整改拖过日子：逾期扣负责人绩效，只扣一次
  const perfSum0 = ev(g, `GAME.state.employees.list.reduce(function(n,e){return n+e.perf;},0)`);
  ev(g, 'GAME.state.time.day = 214 + 20; finDeepTick(234)');
  const overdue = J(g, 'finDeepState().audit.findings').filter(f => f.status === '已逾期');
  expect(overdue.length).toBeGreaterThan(0);
  const perfSum1 = ev(g, `GAME.state.employees.list.reduce(function(n,e){return n+e.perf;},0)`);
  expect(perfSum1).toBeLessThan(perfSum0);
  ev(g, 'finDeepTick(235)');
  expect(ev(g, `GAME.state.employees.list.reduce(function(n,e){return n+e.perf;},0)`)).toBe(perfSum1);
});

test('界面：三件事入口与按钮齐全，文案无禁用词', () => {
  const g = newGame();
  ev(g, `GAME.mut.finBudget.issue('steady');
    GAME.mut.finDeep.assessEnable(true);
    GAME.mut.finDeep.costEnable(true);
    GAME.mut.finDeep.auditEnable(true);`);
  const html = ev(g, `var _el = { innerHTML: '', dataset: {}, querySelector: function () { return null; }, querySelectorAll: function () { return []; } };
    renderMod(_el, { id: 'fin' }, { t: '三级财务核算', rows: [['总部汇总', '—', '']] }); _el.innerHTML;`);
  for (const s of ['预算与资金池', '考核兑现与成本责任', '各家花钱的责任', '审计轮换',
    '审计独立性', '算在头上的开支', '王建国', '郑丽娟', 'min-height:44px']) {
    expect(html, '缺入口：' + s).toContain(s);
  }
  for (const w of ['状态机', '模型口径', '内部模型', '决策引擎', '指挥中心', '工作台皮肤', '权重', '系数', '模拟', 'Agent', '触发条件', '口径']) {
    expect(html, '禁词：' + w).not.toContain(w);
  }
});
