/* twin v2.51 · B 组孤儿入口补界面：有函数无界面入口的逐项补触发点。
 * 覆盖：银行开一般户/签工资代发、事业部换负责人/改内部结算价/出评估、
 * 回看按钮点击接线、经营总览挪位、骑手运力排班三档、基本户下拨专户、
 * 趁势宣传转机/联名对账单、薪酬带宽自定。每项验三件事：渲染含触发点、
 * 动作值有 handler、调用真生效或零副作用拒绝。默认开局零变化。 */
import { test, expect } from 'vitest';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createGame, ev } from './harness.js';
import { createGameWithNewMods } from './newmods-harness.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const src = f => fs.readFileSync(path.join(SB, f), 'utf8');
const load = (g, f) => runInContext(src(f), g, { filename: f });
const J = (g, code) => JSON.parse(ev(g, `JSON.stringify(${code})`));
const cash = g => ev(g, 'GAME.state.money.cash');

test('静态可达：每个补的入口都有渲染触发点且动作值有 handler', () => {
  const cases = [
    ['bank/bank.js', ['id="bkAcctGo"', 'id="bkPayrollGo"', 'bankOpenAccount(sel', 'bankSignPayroll(sel']],
    ['cross.js', ['data-o248-act="div-leader"', 'data-o248-act="div-rate"', 'data-o248-act="div-eval"',
      "act === 'div-leader'", "act === 'div-rate'", "act === 'div-eval'",
      'divAppointLeader(id', 'divSetSettleRate(id', 'divEvaluate(id']],
    ['replay/replay-ui.js', ['data-replay-close', "closest('[data-replay-open]')",
      "closest('[data-replay-day]')", "closest('[data-replay-tab]')",
      "closest('[data-replay-cat]')", "closest('[data-replay-chain]')", 'replayUIBind();']],
    ['databoard.js', ['data-db-move=']],
    ['hq.js', ["'[data-db-move]'", 'GAME.mut.databoard.move(']],
    ['delivery-center.js', ['data-delivcap=', "querySelectorAll('[data-delivcap]')", 'delivSetCapacityPlan(btn.dataset.delivcap)']],
    ['finance/accounting.js', ['data-fb-allocate=', "querySelectorAll('[data-fb-allocate]')", 'finPoolAllocate(sel']],
    ['marketing/abtest.js', ["_abBrandBtn('recovery'", "_abBrandBtn('collabStmt'", "act === 'recovery'",
      "act === 'collabStmt'", 'abBrandRecoveryBoost()', 'abBrandCollabStatement(arg)']],
    ['employee/emp3-ui.js', ['data-hr-act="setBand"', "act === 'setBand'", 'mut.setBand(']],
  ];
  for (const [file, needles] of cases) {
    const text = src(file);
    for (const n of needles) expect(text, `${file} 缺 ${n}`).toContain(n);
  }
});

test('银行：开一般户与签工资代发真生效，没户签代发零副作用拒绝', () => {
  const g = createGameWithNewMods();
  const main = ev(g, 'bankStateData().mainBankId');
  const other = ev(g, `BANK_PARAMS.banks.map(function(p){return p.id;}).filter(function(id){return id!=='${main}';})[0]`);
  const cash0 = cash(g);
  // 没户先签代发：拒绝且状态不动
  const no = J(g, `bankSignPayroll('${other}')`);
  expect(no.ok).toBe(false);
  expect(no.reason).toContain('还没有户');
  expect(ev(g, 'bankStateData().payrollBankId')).toBeNull();
  // 开一般户
  const open = J(g, `bankOpenAccount('${other}', 'general')`);
  expect(open.ok).toBe(true);
  expect(ev(g, `bankStateData().accounts.some(function(a){return a.bankId==='${other}'&&a.type==='general';})`)).toBe(true);
  // 重复开户不重复建
  const n0 = ev(g, 'bankStateData().accounts.length');
  expect(J(g, `bankOpenAccount('${other}', 'general')`).ok).toBe(true);
  expect(ev(g, 'bankStateData().accounts.length')).toBe(n0);
  // 签代发：真落状态、记流水、不动现金
  const sign = J(g, `bankSignPayroll('${other}')`);
  expect(sign.ok).toBe(true);
  expect(ev(g, 'bankStateData().payrollBankId')).toBe(other);
  expect(ev(g, "bankStateData().ledger.some(function(l){return l.kind==='代发工资';})")).toBe(true);
  expect(cash(g)).toBe(cash0);
  // 界面渲染含账户列表与两个按钮
  ev(g, 'bankFinTab = "market"');
  const html = ev(g, `bankFinanceHome({innerHTML:'',querySelectorAll:function(){return[];},querySelector:function(){return null;}}, null, null).innerHTML`);
  expect(html).toContain('开立一般户');
  expect(html).toContain('签工资代发');
  expect(html).toContain('一般户');
});

test('事业部：换负责人/改结算价/期满前评估拒绝，界面含三触发点', () => {
  const g = createGame();
  ev(g, `seedTalent(); GAME.state.money.cash = 5000000;
    GAME.state.stores.list = [
      { id: 1, name: '行无疆·广州1店', city: '广州', kind: '粉面', revenue: 5200, profit: 500, health: 90, status: '营业中' },
      { id: 2, name: '行无疆·广州2店', city: '广州', kind: '快餐', revenue: 6100, profit: 600, health: 88, status: '营业中' }
    ];`);
  const leaderId = ev(g, 'EMP[0].id');
  const leader2 = ev(g, 'EMP[1].id');
  const start = J(g, `divStartPilot({ scopeType:'city', scopeValue:'广州', leaderId:${JSON.stringify(leaderId)}, settleRate:0.03, pilotDays:60 })`);
  expect(start.ok).toBe(true);
  const divId = start.division.id;
  const cash0 = cash(g);
  // 期满前评估：拒绝、零副作用
  const early = J(g, `divEvaluate('${divId}')`);
  expect(early.ok).toBe(false);
  expect(early.reason).toBe('early');
  expect(cash(g)).toBe(cash0);
  // 换负责人：真扣交接费、真换人
  const appt = J(g, `divAppointLeader('${divId}', ${JSON.stringify(leader2)})`);
  expect(appt.ok).toBe(true);
  expect(cash(g)).toBe(cash0 - ORG248_COST(g));
  expect(ev(g, `divView().divisions[0].leaderId`)).toBe(leader2);
  // 改结算价
  expect(J(g, `divSetSettleRate('${divId}', 0.05)`).ok).toBe(true);
  expect(ev(g, 'divView().divisions[0].settleRate')).toBe(0.05);
  const html = ev(g, 'org248HTML()');
  expect(html).toContain('data-o248-act="div-leader"');
  expect(html).toContain('data-o248-act="div-rate"');
  expect(html).toContain('data-o248-act="div-eval"');
  function ORG248_COST(gg) { return ev(gg, 'ORG248_PARAMS.divLeaderCost'); }
});

test('回看：按钮 HTML 与点击接线都在，打开日视图只读不改状态', () => {
  const g = createGame();
  load(g, 'replay/replay.js');
  load(g, 'replay/replay-ui.js');
  expect(ev(g, 'typeof REPLAYUI.bind')).toBe('function');
  expect(ev(g, 'REPLAYUI.dayListButtonHTML()')).toContain('data-replay-open="daylist"');
  expect(ev(g, 'REPLAYUI.dayListHTML()')).toContain('data-replay-day=');
  const cash0 = cash(g);
  const html = ev(g, 'REPLAYUI.openDay(213)');
  expect(html).toContain('data-replay-tab=');
  expect(cash(g)).toBe(cash0);
});

test('经营总览挪位：渲染含左右箭头，挪位真改排法、挪到头拒绝', () => {
  const g = createGame();
  load(g, 'databoard.js');
  const html = ev(g, 'dbBoardHTML()');
  expect(html).toContain('data-db-move=');
  const ids0 = J(g, 'dbLayout().ids');
  expect(ids0.length).toBeGreaterThan(1);
  const r = J(g, `dbMoveMetric('${ids0[0]}', 1)`);
  expect(r.ok).toBe(true);
  expect(J(g, 'dbLayout().ids')[1]).toBe(ids0[0]);
  const head = J(g, `dbMoveMetric('${J(g, 'dbLayout().ids')[0]}', -1)`);
  expect(head.ok).toBe(false);
});

test('骑手运力排班：三档真切换真扣费，运力页含三档按钮', () => {
  const g = createGame();
  load(g, 'delivery.js');
  ev(g, 'GAME.state.money.cash = 5000000;');
  const cash0 = cash(g);
  const r = J(g, "delivSetCapacityPlan('cross')");
  expect(r.ok).toBe(true);
  expect(r.costToday).toBeGreaterThan(0);
  expect(cash(g)).toBe(cash0 - r.costToday);
  expect(ev(g, 'delivCapacityInfo().plan')).toBe('cross');
  // 同档重复选拒绝、不重复扣
  expect(J(g, "delivSetCapacityPlan('cross')").ok).toBe(false);
  expect(cash(g)).toBe(cash0 - r.costToday);
  expect(J(g, "delivSetCapacityPlan('standard')").ok).toBe(true);
  expect(ev(g, 'delivCapacityInfo().plan')).toBe('standard');
});

test('基本户下拨：真搬钱，超安全垫拒绝且两户不动，界面含下拨表单', () => {
  const g = createGameWithNewMods();
  const ov = J(g, 'finPoolOverview()');
  const target = ov.accounts.find(a => a.id !== 'main');
  expect(target).toBeTruthy();
  const main0 = ov.accounts[0].balance;
  const tgt0 = target.balance;
  const ok = J(g, `finPoolAllocate('${target.id}', 10000)`);
  expect(ok.ok).toBe(true);
  const ov2 = J(g, 'finPoolOverview()');
  expect(ov2.accounts[0].balance).toBe(main0 - 10000);
  expect(ov2.accounts.find(a => a.id === target.id).balance).toBe(tgt0 + 10000);
  const no = J(g, `finPoolAllocate('${target.id}', 999999999)`);
  expect(no.ok).toBe(false);
  expect(no.reason).toContain('安全垫');
  const ov3 = J(g, 'finPoolOverview()');
  expect(ov3.accounts[0].balance).toBe(main0 - 10000);
  expect(ev(g, 'finBudgetHTML()')).toContain('data-fb-allocate=');
});

test('品牌：转机宣传无风波时拒绝不扣钱，联名对账单可读，界面含两入口', () => {
  const g = createGame();
  load(g, 'marketing/abtest.js');
  ev(g, 'seedTalent(); GAME.state.money.cash = 5000000;');
  const cash0 = cash(g);
  const r = J(g, 'abBrandRecoveryBoost()');
  expect(r.ok).toBe(false);
  expect(cash(g)).toBe(cash0);
  const stmt = J(g, 'abBrandCollabStatement()');
  expect(stmt.ok).toBe(false);
  expect(stmt.reason).toContain('还没有联名');
  const html = ev(g, 'abBrandCenterHTML()');
  expect(html).toContain('data-ab-brand-act="recovery"');
});

test('薪酬带宽自定：真改带宽，不合规矩拒绝，界面含自定表单', () => {
  const g = createGameWithNewMods();
  load(g, 'employee/emp3.js');
  load(g, 'employee/emp3-ui.js');
  ev(g, 'seedTalent()');
  const level = ev(g, 'GAME.sel.hrV249Overview().bands.rows[0].level');
  const ok = J(g, `GAME.mut.hrV249.setBand('${level}', 5000, 8000, 12000)`);
  expect(ok.ok).toBe(true);
  expect(ok.band).toEqual({ min: 5000, mid: 8000, max: 12000 });
  const no = J(g, `GAME.mut.hrV249.setBand('${level}', 9000, 8000, 12000)`);
  expect(no.ok).toBe(false);
  const html = ev(g, 'emp3HrV249HTML()');
  expect(html).toContain('data-hr-act="setBand"');
  expect(html).toContain('id="hrBandLevel"');
});
