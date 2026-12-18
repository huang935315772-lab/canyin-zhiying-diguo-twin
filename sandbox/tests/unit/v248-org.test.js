/* twin v2.48 · 组织深化二期：共享服务中心 / 事业部制试点 / 组织健康度诊断。
 * 真账口径：设立、月度运营、差错补救、试点立项与月费、推广、叫停、
 * 诊断与整改都走 GAME.mut.money 公司现金；省下的日常开支月结入账；
 * 事业部内部结算只记事业部账、不动集团现金。默认开局零变化（查看不
 * 建键、不花钱、健康度无数据如实暂无），旧档缺键/坏值自愈，
 * org248Tick 幂等（重复跑不重复扣钱入账）。加载方式同既有 harness
 * （cross.js 已在 LOAD_ORDER 内）。 */
import { test, expect } from 'vitest';
import { createGame, ev } from './harness.js';

const J = (g, code) => JSON.parse(ev(g, `JSON.stringify(${code})`));
const cash = g => ev(g, 'GAME.state.money.cash');
const hasKey = g => ev(g, '!!(GAME.state.cross && GAME.state.cross.org248)');

function fresh(cashYuan = 5000000) {
  const g = createGame();
  ev(g, `seedTalent(); seedAppr(); GAME.state.money.cash = ${cashYuan};
    GAME.state.stores.list = [
      { id: 1, name: '行无疆·广州1店', city: '广州', kind: '粉面', revenue: 5200, profit: 500, health: 90, status: '营业中' },
      { id: 2, name: '行无疆·广州2店', city: '广州', kind: '快餐', revenue: 6100, profit: 600, health: 88, status: '营业中' },
      { id: 3, name: '行无疆·深圳1店', city: '深圳', kind: '粤菜', revenue: 8000, profit: 900, health: 92, status: '营业中' },
      { id: 4, name: '行无疆·深圳2店', city: '深圳', kind: '粤菜', revenue: 7000, profit: 700, health: 85, status: '营业中' },
      { id: 5, name: '行无疆·北京1店', city: '北京', kind: '粤菜', revenue: 4000, profit: -300, health: 70, status: '营业中' }
    ];`);
  return g;
}
function advance(g, days) { ev(g, `gDay += ${days}; GAME.state.time.day = gDay;`); }

test('默认开局零变化：查看不建键不花钱，健康度无数据如实暂无，入口齐全', () => {
  const g = createGame();
  expect(cash(g)).toBe(12665700);
  const ov = J(g, 'org248Overview()');
  expect(ov.hasState).toBe(false);
  expect(ov.ssc.active).toBe(false);
  expect(ov.divisions).toHaveLength(0);
  expect(ov.health.score).toBe(null); // 没打开员工名单/审批，不编分
  expect(ov.health.dims.every(d => d.score === null)).toBe(true);
  expect(ov.health.dims.map(d => d.detail).join('')).toContain('暂无');
  expect(ov.candidates.storeTotal).toBe(1); // 开局名单里只有一家种子店
  expect(ov.candidates.kinds).toHaveLength(0); // 种子店没标品类，不编品类摊子
  const tick = J(g, 'org248Tick()');
  expect(tick.noop).toBe(true);
  expect(hasKey(g)).toBe(false);
  expect(cash(g)).toBe(12665700);
  for (const fn of ['sscSetup', 'sscAddDept', 'sscRemoveDept', 'sscSetTier', 'sscRevoke',
    'divStartPilot', 'divAppointLeader', 'divSetSettleRate', 'divEvaluate', 'divPromote',
    'divStop', 'healthDiagnose', 'healthFix', 'tick', 'restore']) {
    expect(ev(g, `typeof GAME.mut.org248.${fn}`)).toBe('function');
  }
  expect(ev(g, 'typeof GAME.sel.org248Overview')).toBe('function');
  expect(ev(g, 'typeof renderOrg248')).toBe('function');
  expect(ev(g, `CROSS.some(c => c.id === 'org248')`)).toBe(true); // 挂进跨部门枢纽
  const html = ev(g, 'org248HTML()');
  expect(html).toContain('共享服务中心');
  expect(html).toContain('事业部制试点');
  expect(html).toContain('组织健康度诊断');
  expect(hasKey(g)).toBe(false);
  expect(cash(g)).toBe(12665700);
});

test('现金不够一律拒绝且零副作用：设立/立项/诊断都不建键不扣钱', () => {
  const g = fresh(10000);
  expect(J(g, `sscSetup(['fin','hr','it'],'standard')`).ok).toBe(false);
  const leaderId = ev(g, 'EMP[5].id');
  expect(J(g, `divStartPilot({scopeType:'kind',scopeValue:'粤菜',leaderId:${leaderId}})`).ok).toBe(false);
  expect(J(g, 'healthDiagnose()').ok).toBe(false);
  expect(hasKey(g)).toBe(false);
  expect(cash(g)).toBe(10000);
  // 选了不能纳入的部门 / 没选部门，同样拒绝
  const g2 = fresh();
  expect(J(g2, `sscSetup(['ops'],'standard')`).ok).toBe(false);
  expect(J(g2, `sscSetup([],'standard')`).ok).toBe(false);
  expect(hasKey(g2)).toBe(false);
});

test('共享中心：设立真扣、月结运营与省钱真账、满意度演算、幂等、增减部门与撤销恢复原状', () => {
  const g = fresh();
  const r = J(g, `sscSetup(['fin','hr','it'],'standard')`);
  expect(r.ok).toBe(true);
  // 搭台子 30000 + fin(15000+14*1000) + hr(15000+11*1000) + it(15000+9*1000)
  expect(r.cost).toBe(30000 + 29000 + 26000 + 24000);
  expect(cash(g)).toBe(5000000 - 109000);
  expect(r.monthlyOps).toBe(20000 + 6000 * 3);
  // 省钱：三部门月预算 (86+64+118)万 × 日常事务 8% × 标准档省 25%
  expect(r.monthlySaved).toBe(Math.round(2680000 * 0.08 * 0.25 / 100) * 100);
  expect(J(g, `sscSetup(['law'],'standard')`).ok).toBe(false); // 已设立不能再设

  advance(g, 30);
  const cashBefore = cash(g);
  const tick = J(g, 'org248Tick(gDay)');
  expect(tick.ssc).toHaveLength(1);
  expect(tick.ssc[0].paid).toBe(true);
  const errCost = tick.ssc[0].errors.reduce((n, e) => n + e.cost, 0);
  expect(cash(g)).toBe(cashBefore - 38000 + 53600 - errCost);
  const view = J(g, 'sscView()');
  expect(view.periods).toBe(1);
  expect(view.totalOps).toBe(38000);
  expect(view.totalSaved).toBe(53600);
  expect(view.totalErrorCost).toBe(errCost);
  expect(view.overallSat).toBeGreaterThan(40);
  expect(view.overallSat).toBeLessThanOrEqual(99);
  // 同日重复 tick 不重复月结
  const cashAfter = cash(g);
  expect(J(g, 'org248Tick(gDay)').ssc).toHaveLength(0);
  expect(cash(g)).toBe(cashAfter);

  // 纳入法务、退出人力、换档次，都真扣钱
  expect(J(g, `sscAddDept('law')`).cost).toBe(21000);
  expect(J(g, `sscAddDept('law')`).ok).toBe(false);
  expect(J(g, `sscRemoveDept('hr')`).cost).toBe(6000);
  expect(J(g, `sscSetTier('premium')`).cost).toBe(5000);
  expect(J(g, `sscSetTier('premium')`).ok).toBe(false);
  const v2 = J(g, 'sscView()');
  expect(v2.depts.sort()).toEqual(['fin', 'it', 'law']);
  expect(v2.tier).toBe('premium');
  expect(v2.monthlyOps).toBe(Math.round((20000 + 18000) * 1.5 / 100) * 100);

  // 撤销：交接费真扣，中心消失，恢复原状
  const cashPreRevoke = cash(g);
  const revoke = J(g, 'sscRevoke()');
  expect(revoke.ok).toBe(true);
  expect(revoke.cost).toBe(12000 + 4000 * 3);
  expect(cash(g)).toBe(cashPreRevoke - revoke.cost);
  expect(J(g, 'sscView()').active).toBe(false);
  expect(J(g, 'sscRevoke()').ok).toBe(false);
  advance(g, 60);
  expect(J(g, 'org248Tick(gDay)').ssc).toHaveLength(0); // 撤了就不再月结
});

test('共享中心太抠出差错：省钱档多期必有差错真扣钱，满意度被压低', () => {
  const g = fresh(20000000);
  const r = J(g, `sscSetup(['fin','hr','it','law','str','cs'],'lean')`);
  expect(r.ok).toBe(true);
  advance(g, 30 * 8);
  const tick = J(g, 'org248Tick(gDay)');
  expect(tick.ssc).toHaveLength(8); // 一次补齐八期
  const view = J(g, 'sscView()');
  expect(view.periods).toBe(8);
  expect(view.errors.length).toBeGreaterThan(0);
  expect(view.totalErrorCost).toBeGreaterThan(0);
  expect(view.overallSat).toBeLessThan(70); // 省钱档满意度压在低位
  // 账对得上：设立 + 八期运营 - 八期省钱 + 差错 = 现金变化
  expect(cash(g)).toBe(20000000 - r.cost - view.totalOps + view.totalSaved - view.totalErrorCost);
});

test('共享中心月结付不上：记欠款、这一期不省钱，有钱后 tick 自动补付', () => {
  const g = fresh();
  J(g, `sscSetup(['fin'],'standard')`);
  advance(g, 30);
  ev(g, 'GAME.state.money.cash = 1000;');
  const tick = J(g, 'org248Tick(gDay)');
  expect(tick.ssc[0].paid).toBe(false);
  expect(tick.ssc[0].saved).toBe(0);
  expect(cash(g)).toBe(1000); // 没扣成，不透支
  const view = J(g, 'sscView()');
  expect(view.arrears).toHaveLength(1);
  expect(view.arrears[0].amount).toBe(26000); // 20000 + 6000
  expect(view.satisfaction.fin).toBe(75 - 12);
  ev(g, 'GAME.state.money.cash = 500000;');
  const tick2 = J(g, 'org248Tick(gDay)');
  expect(tick2.arrearsPaid).toHaveLength(1);
  expect(cash(g)).toBe(500000 - 26000);
  expect(J(g, 'sscView()').arrears).toHaveLength(0);
});

test('事业部试点：独立损益账按真实门店日账累计，内部结算不动集团现金，期满评估后推广挂牌', () => {
  const g = fresh();
  const cand = J(g, 'divCandidates()');
  const yue = cand.kinds.find(c => c.scopeValue === '粤菜');
  expect(yue.storeCount).toBe(3);
  expect(yue.dailyRev).toBe(8000 + 7000 + 4000);
  const leaderId = ev(g, 'EMP[5].id');
  const leaderName = ev(g, 'EMP[5].name');
  const r = J(g, `divStartPilot({scopeType:'kind',scopeValue:'粤菜',leaderId:${leaderId},settleRate:0.03,pilotDays:30})`);
  expect(r.ok).toBe(true);
  expect(r.cost).toBe(40000 + 8000 * 3);
  expect(r.division.leaderName).toBe(leaderName);
  expect(cash(g)).toBe(5000000 - 64000);
  const id = r.division.id;
  // 重叠划摊拒绝、没期满不能推广/评估
  expect(J(g, `divStartPilot({scopeType:'city',scopeValue:'深圳',leaderId:${leaderId}})`).reason).toBe('overlap');
  expect(J(g, `divPromote('${id}')`).reason).toBe('early');
  expect(J(g, `divEvaluate('${id}')`).reason).toBe('early');

  advance(g, 30);
  const cashBefore = cash(g);
  const tick = J(g, 'org248Tick(gDay)');
  // 集团现金只动试点月费 12000，内部结算不进集团账
  expect(cash(g)).toBe(cashBefore - 12000);
  expect(tick.divisions.some(d => d.evaluated)).toBe(true);
  const div = J(g, 'divView().divisions')[0];
  expect(div.status).toBe('待评估');
  expect(div.ledger.days).toBe(30);
  expect(div.ledger.revenue).toBe(19000 * 30);
  expect(div.ledger.profit).toBe((900 + 700 - 300) * 30);
  expect(div.ledger.charge).toBe(Math.round(19000 * 0.03) * 30);
  expect(div.ledger.net).toBe(div.ledger.profit - div.ledger.charge);
  expect(div.eval.verdict).toBe('建议推广');
  // 幂等：重复 tick 账不重记、费不重扣
  const cashAfter = cash(g);
  J(g, 'org248Tick(gDay)');
  expect(cash(g)).toBe(cashAfter);
  expect(J(g, 'divView().divisions')[0].ledger.days).toBe(30);

  // 推广：真扣钱、门店挂牌、负责人挂牌
  const promote = J(g, `divPromote('${id}')`);
  expect(promote.ok).toBe(true);
  expect(promote.cost).toBe(60000 + 5000 * 3);
  expect(cash(g)).toBe(cashAfter - 75000);
  expect(J(g, `GAME.state.stores.list.map(s => s.division || null)`))
    .toEqual([null, null, '粤菜事业部', '粤菜事业部', '粤菜事业部']);
  expect(ev(g, `EMP.find(e => e.id === ${leaderId}).divisionLead`)).toBe('粤菜事业部');
  expect(J(g, 'divView().divisions')[0].status).toBe('已推广');

  // 撤销已推广事业部：收尾费真扣、摘牌恢复
  const stop = J(g, `divStop('${id}')`);
  expect(stop.cost).toBe(25000 + 3000 * 3);
  expect(J(g, `GAME.state.stores.list.map(s => s.division || null)`)).toEqual([null, null, null, null, null]);
  expect(J(g, 'divView().divisions')[0].status).toBe('已叫停');
});

test('事业部试点：换负责人与改结算价真生效，亏钱的摊子评估建议叫停', () => {
  const g = fresh();
  const leaderId = ev(g, 'EMP[5].id');
  const r = J(g, `divStartPilot({scopeType:'city',scopeValue:'北京',leaderId:${leaderId},settleRate:0.05,pilotDays:30})`);
  expect(r.ok).toBe(true); // 北京只有 1 家亏钱的粤菜店
  const id = r.division.id;
  const newLeaderId = ev(g, 'EMP[8].id');
  const appoint = J(g, `divAppointLeader('${id}', ${newLeaderId})`);
  expect(appoint.cost).toBe(5000);
  expect(J(g, 'divView().divisions')[0].leaderId).toBe(newLeaderId);
  expect(J(g, `divAppointLeader('${id}', 999999)`).ok).toBe(false);
  expect(J(g, `divSetSettleRate('${id}', 0.02)`).settleRate).toBe(0.02);
  advance(g, 30);
  J(g, 'org248Tick(gDay)');
  const div = J(g, 'divView().divisions')[0];
  expect(div.ledger.charge).toBe(Math.round(4000 * 0.02) * 30); // 按新结算价记
  expect(div.ledger.net).toBeLessThan(0);
  expect(div.eval.verdict).toBe('建议叫停');
  const cashBefore = cash(g);
  const stop = J(g, `divStop('${id}')`);
  expect(stop.ok).toBe(true);
  expect(cash(g)).toBe(cashBefore - stop.cost);
  expect(J(g, `divStop('${id}')`).ok).toBe(false);
});

test('组织健康度：按真实数据算分、暂无不编数，诊断出报告，整改真扣钱真涨分', () => {
  const g = fresh();
  const view = J(g, 'healthView()');
  expect(view.score).toBeGreaterThan(0);
  const byId = {};
  view.dims.forEach(d => { byId[d.id] = d; });
  expect(byId.turnover.score).toBe(null); // 没有离职记录，如实暂无
  expect(byId.turnover.detail).toContain('暂无');
  expect(byId.appr.detail).toContain('件审批压着');
  expect(byId.vacancy.detail).toContain('编制');
  expect(byId.span.detail).toContain('管理者带');
  expect(view.available).toBe(7);

  const cashBefore = cash(g);
  const diag = J(g, 'healthDiagnose()');
  expect(diag.ok).toBe(true);
  expect(diag.cost).toBe(25000 + 1000 * 14);
  expect(cash(g)).toBe(cashBefore - diag.cost);
  expect(diag.issues.length).toBeGreaterThan(0);
  expect(J(g, 'healthDiagnose()').reason).toBe('cooldown');

  const issue = diag.issues[0];
  const dimBefore = J(g, 'healthView()').dims.find(d => d.id === issue.dim);
  const cashPreFix = cash(g);
  const fix = J(g, `healthFix('${issue.id}')`);
  expect(fix.ok).toBe(true);
  expect(cash(g)).toBe(cashPreFix - issue.fixCost);
  expect(J(g, `healthFix('${issue.id}')`).reason).toBe('active');
  advance(g, issue.fixDays);
  const tick = J(g, 'org248Tick(gDay)');
  expect(tick.healthFixes).toHaveLength(1);
  const dimAfter = J(g, 'healthView()').dims.find(d => d.id === issue.dim);
  expect(dimAfter.bonus).toBe(issue.gain);
  expect(dimAfter.score).toBe(Math.min(99, dimBefore.score + issue.gain));
  expect(J(g, 'healthView()').report.issues.find(x => x.id === issue.id).status).toBe('已整改');
  // 幂等：重复 tick 不重复涨分
  J(g, 'org248Tick(gDay)');
  expect(J(g, 'healthView()').dims.find(d => d.id === issue.dim).bonus).toBe(issue.gain);
});

test('旧档懒补齐：缺键恢复删残留、存档状态恢复后继续月结、坏值自愈', () => {
  const g = fresh();
  J(g, `sscSetup(['fin','hr'],'standard')`);
  const saved = ev(g, 'JSON.stringify(GAME.state.cross.org248)');
  // 新开一局（模拟读档）：先造 live 残留，再以存档为准覆盖
  const g2 = fresh();
  J(g2, `sscSetup(['it'],'lean')`);
  ev(g2, `org248Restore(JSON.parse(${JSON.stringify(saved)}))`);
  expect(J(g2, 'sscView()').depts.sort()).toEqual(['fin', 'hr']);
  advance(g2, 30);
  const tick = J(g2, 'org248Tick(gDay)');
  expect(tick.ssc).toHaveLength(1);
  expect(tick.ssc[0].paid).toBe(true);
  // 旧档没有这个键：恢复时删掉 live 残留，回到零变化
  ev(g2, 'org248Restore(undefined)');
  expect(hasKey(g2)).toBe(false);
  expect(J(g2, 'sscView()').active).toBe(false);
  // 坏值自愈：不崩、按没设立处理
  ev(g2, `GAME.state.cross.org248 = { ssc: { tier: 'bogus', depts: ['ops', 42] }, divisions: 'x', health: null, arrears: [{ amount: -5 }] };`);
  const healed = J(g2, 'org248Overview()');
  expect(healed.ssc.active).toBe(false);
  expect(healed.divisions).toHaveLength(0);
  expect(healed.arrears).toHaveLength(0);
});

test('界面文案只写游戏世界的事：无架构术语，面板可渲染', () => {
  const g = fresh();
  J(g, `sscSetup(['fin','hr','it'],'lean')`);
  const leaderId = ev(g, 'EMP[5].id');
  J(g, `divStartPilot({scopeType:'kind',scopeValue:'粤菜',leaderId:${leaderId}})`);
  J(g, 'healthDiagnose()');
  const html = ev(g, 'org248HTML()');
  for (const banned of ['架构', 'GOAP', 'Utility', '决策引擎', '规则引擎', '状态机', 'LLM',
    '模型口径', '内部模型', '指挥中心', '工作台皮肤', '三层']) {
    expect(html).not.toContain(banned);
  }
  expect(html).toContain('data-o248-act="ssc-revoke"');
  expect(html).toContain('data-o248-act="div-start"');
  expect(html).toContain('data-o248-act="health-diagnose"');
  // renderOrg248 能把面板塞进容器
  ev(g, `var _el = { innerHTML: '', querySelectorAll: () => [], querySelector: () => null }; renderOrg248(_el, null, null);`);
  expect(ev(g, '_el.innerHTML.length')).toBeGreaterThan(1000);
});
