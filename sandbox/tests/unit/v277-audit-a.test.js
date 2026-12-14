/* twin v2.77 全面深查审计员 A 回归用例：数值漏洞/刷钱 + 拦截绕过。
 * 每条对应 v277-findings-a.md 一组已确认问题，修复前应红、修复后转绿。
 * 加载方式同 v274/v275/v276。 */
import { test, expect } from 'vitest';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createGame, ev } from './harness.js';
import { createGameWithNewMods } from './newmods-harness.js';
import { createEmp3World } from './sim2-shadow.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const load = (g, f) => runInContext(fs.readFileSync(path.join(SB, f), 'utf8'), g, { filename: f });
const J = (g, code) => JSON.parse(ev(g, `JSON.stringify(${code})`));
const cash = (g) => ev(g, 'GAME.state.money.cash');

function gateFresh(cashYuan = 500000000) {
  const g = createGameWithNewMods();
  load(g, 'history/history.js');
  load(g, 'governance.js');
  load(g, 'founder/founder.js');
  load(g, 'founder/founder2.js');
  ev(g, `seedTalent(); seedAppr();
    GAME.state.money.cash = ${cashYuan};
    GAME.state.capital = GAME.state.capital || {};
    GAME.state.capital.equityStruct = { founderPct: 78, investorPct: 10, platformPct: 12 };
    GAME.mut.governance.establishBoard();
    GAME.mut.governance.appointIndependent('chen');`);
  return g;
}
function brandSetup(g, storeCount = 1) {
  load(g, 'brands/brands.js');
  ev(g, `GAME.state.stores.list = Array.from({ length: ${storeCount} }, (_, i) => ({
      id: 101 + i, name: '老广记·店' + i, city: '深圳', kind: '粤菜',
      revenue: 6100, health: 84, rating: 4.4, staff: 10, status: '营业中' }));`);
  const h = { brandId: 'acq-lgj', name: '老广记', kind: '粤菜',
    positioning: '社区店', priceIdx: 1, quality: 72, segAffinity: {},
    storeIds: Array.from({ length: storeCount }, (_, i) => 101 + i),
    storeCount, recentPL: 1, keyPeople: ['x'], menuKeep: [],
    reviewNote: '', earnoutRef: null };
  expect(J(g, `GAME.mut.brands.acceptHandover(${JSON.stringify(h)})`).ok).toBe(true);
}

test('A1 超一亿的大额投资也进近30天同类累计，下一笔拆分仍被拦', () => {
  const g = gateFresh();
  brandSetup(g);
  ev(g, `gvPropose('invest', '巨额投入', 150000000); gvHoldBoardMeeting();`);
  expect(J(g, `brandAllocateBudget('acq-lgj', 150000000)`).ok).toBe(true);
  expect(J(g, `fdr2MajorSpendWindow('invest')`).sumYuan).toBe(150000000);
  /* 没再上会，紧接着的 ¥499,999 不能因为上一笔太大被账本丢掉而放行 */
  expect(J(g, `brandAllocateBudget('acq-lgj', 499999)`).ok).toBe(false);
});

test('A2 小额刷满聚合账不能把大额那笔挤出窗口再拆一笔', () => {
  const g = gateFresh();
  brandSetup(g);
  const alloc = (a) => J(g, `brandAllocateBudget('acq-lgj', ${a})`).ok;
  for (let i = 0; i < 200; i++) expect(alloc(1)).toBe(true);
  expect(alloc(499799)).toBe(true);
  /* 再刷 200 笔 ¥1 把 ¥499,799 挤出 200 条上限后，第二笔同额
   * 仍应按近 30 天同类总额拦下（同日已办约 ¥999,998，没上过会） */
  for (let i = 0; i < 200; i++) alloc(1);
  expect(alloc(499799)).toBe(false);
});

test('A3 立了董事会，或有承诺满线也要先表决（担保/承兑）', () => {
  const g = gateFresh();
  load(g, 'scfinance.js');
  ev(g, `GAME.state.franchise = { stores: [{ id: 'f1', name: '加盟一店', state: '营业中', arrears: 0 }] };
         GAME.state.kitchen = { suppliers: [{ id: 's1', name: '供应商甲', rel: 50 }] };`);
  expect(J(g, `scfSignGuarantee('f1', 3000000, {})`).ok).toBe(false);
  expect(J(g, `scfIssueNote('s1', 2000000, 90, {})`).ok).toBe(false);
});

test('A4 执行处办成后回滚凭据落定，事后撤不回、通过记录不能重用', () => {
  const g = gateFresh(20000000);
  expect(J(g, `gvPropose('invest', '广州开八家店', 928000)`).ok).toBe(true);
  J(g, 'gvHoldBoardMeeting()');
  ev(g, `globalThis.__p = createPlan('广州', 8);
         approvePlanStage(__p); advancePlan(__p, 100);
         GAME.state.money.cash = 5000000;
         globalThis.__opts = {};`);
  expect(J(g, 'approvePlanStage(__p, __opts)').ok).toBe(true);
  expect(cash(g)).toBe(5000000 - 928000);
  /* 钱已经真付、事已经办成：拿着同一份 opts 再撤、或不带凭据撤，
   * 都不能把通过记录恢复成可重用、同类累计清零 */
  expect(J(g, 'governanceMajorGateRollback(__opts)').rolledBack).toBe(false);
  expect(J(g, 'governanceMajorGateRollback()').rolledBack).toBe(false);
  expect(ev(g, `GAME.state.governance.proposals.find(p => p.kind === 'invest').consumedDay`))
    .not.toBeNull();
  expect(J(g, `fdr2MajorSpendWindow('invest')`)).toMatchObject({ sumYuan: 928000, count: 1 });
});

test('A5 持股分红冲应付豁免只能发已定的那一份，不能连点把应付发空', () => {
  const g = gateFresh(20000000);
  load(g, 'employee/emp3.js');
  /* 设立期权池是股权变动、立了董事会须先表决（既有口径），
   * 先上会通过再设池；本条要验的是分红冲应付不能连点。 */
  ev(g, `gvPropose('equity', '设立员工期权池', 1000000); gvHoldBoardMeeting();`);
  ev(g, 'GAME.mut.money.borrowOp385(20000000); GAME.mut.capital.esopSetupPool(8);');
  const emp = J(g, '({ id: GAME.state.employees.list[0].id })');
  expect(J(g, `GAME.mut.capital.esopGrant(${emp.id}, 0.5,
    { vestMonths: 1, cliffMonths: 0, strikeC: 100 })`).ok).toBe(true);
  ev(g, `GAME.state.time.day += 31; talentDeepTick();
         GAME.state.capital.payablesC = 10000000;`); /* 应付里有 ¥100,000 */
  const first = J(g, 'GAME.mut.talentDeep.esopDividend(2000000)');
  expect(first.ok).toBe(true);
  expect(first.grossYuan).toBe(10000);
  /* 界面不带防重 key 连点：同一笔分红总额不能反复冲应付发放，
   * 更不能绕过董事会把 ¥100,000 应付全发给员工 */
  const second = J(g, 'GAME.mut.talentDeep.esopDividend(2000000)');
  expect(second.ok).toBe(false);
  expect(ev(g, 'GAME.state.capital.payablesC')).toBe(9000000);
});

test('A6 品牌定位调整大额花费过大事门（50店 ¥620,000 先表决）', () => {
  const g = gateFresh(5000000);
  brandSetup(g, 50);
  const cash0 = cash(g);
  const r = J(g, `brandSetStance('acq-lgj', 'value')`);
  expect(r.ok).toBe(false);
  expect(cash(g)).toBe(cash0);
});

test('A7 品牌账 spent 为负的残缺档不能免费换定位', () => {
  const g = createGame();
  load(g, 'brands/brands.js');
  ev(g, `seedTalent(); GAME.state.money.cash = 5000000;
    GAME.state.stores.list = [
      { id: 101, name: '老广记·海岸城店', city: '深圳', kind: '粤菜', revenue: 6100, health: 84, rating: 4.4, staff: 10, status: '营业中' },
      { id: 102, name: '老广记·福田中心店', city: '深圳', kind: '粤菜', revenue: 5800, health: 80, rating: 4.3, staff: 9, status: '营业中' }];`);
  const h = { brandId: 'acq-lgj', name: '老广记', kind: '粤菜',
    positioning: '社区店', priceIdx: 1, quality: 72, segAffinity: {},
    storeIds: [101, 102], storeCount: 2, recentPL: 1, keyPeople: ['x'],
    menuKeep: [], reviewNote: '', earnoutRef: null };
  expect(J(g, `GAME.mut.brands.acceptHandover(${JSON.stringify(h)})`).ok).toBe(true);
  ev(g, `(() => { const b = GAME.sel.brandById('acq-lgj');
    b.budget.funded = 0; b.budget.spent = -1000000; b.budget.approved = 0; })()`);
  const cash0 = cash(g);
  const r = J(g, `brandSetStance('acq-lgj', 'value')`);
  expect(r.ok).toBe(true);
  expect(r.fromCash).toBe(r.cost); /* 品牌账没钱就该全从现金出 */
  expect(cash(g)).toBe(cash0 - r.cost);
});

test('A8 编制调低后缺口消失，候选人不能再录用超编', () => {
  const g = createEmp3World(42);
  ev(g, `(() => { const l = GAME.state.sim2.emp3.staff[1];
      l.forEach(e => { e.fatigue = 10; e.satisfaction = 72; });
      l.find(e => e.role === 'chef').satisfaction = 30; })();
    emp3DayClose(214);`);
  expect(J(g, 'emp3RecruitPublish(1)').ok).toBe(true);
  ev(g, 'GAME.state.time.day = 220; SIM.day = 220;');
  const ov = J(g, 'emp3RecruitOverview(1)');
  expect(ov.posting.status).toBe('arrived');
  const candId = ov.posting.candidates[0].id;
  /* 编制调到与在岗齐平（9 人），缺口已经没了 */
  ev(g, 'GAME.state.stores.list.find(s => s.id === 1).staff = 9;');
  expect(J(g, 'emp3RecruitOverview(1)').gap).toBe(0);
  const cash0 = cash(g);
  const r = J(g, `emp3RecruitHire(1, '${candId}')`);
  expect(r.ok).toBe(false);
  expect(cash(g)).toBe(cash0);
  expect(ev(g, 'GAME.state.sim2.emp3.staff[1].length')).toBe(9);
});

test('A9 招聘残缺旧档不崩：candidates 为 null / vacancies 有 null', () => {
  const g = createEmp3World(42);
  ev(g, `GAME.state.sim2.emp3.recruit.stores[1] = {
    seededTarget: 10, vacancies: [{ role: 'chef', sinceDay: 214 }],
    posting: { id: 'p', storeId: 1, status: 'arrived', arriveDay: 214, candidates: null },
    log: [], hireSeq: 0 };`);
  expect(() => ev(g, 'emp3RecruitOverview(1)')).not.toThrow();
  expect(J(g, `emp3RecruitHire(1, 'x')`).ok).toBe(false);
  ev(g, `GAME.state.sim2.emp3.recruit.stores[1].vacancies = [null];
         GAME.state.sim2.emp3.recruit.stores[1].posting.candidates = [];`);
  expect(() => ev(g, 'emp3RecruitOverview(1)')).not.toThrow();
});

test('A10 资本通道划款失败时审批单不标已付款、可以重试', () => {
  const g = gateFresh(1000000);
  ev(g, `(() => { const st = capState();
      st.pendingChannels = st.pendingChannels || [];
      st.pendingChannels.push({ id: 'CH1', kind: 'dividend', amountC: 50000000, status: '待审批' });
      const a = newAppr('重大投资', '财务管理中心', '刘芳', 500000, '分红划拨', 'x');
      a.capitalChannelId = 'CH1'; a.capitalChannelKind = 'dividend';
      a.capitalChannelAmountYuan = 500000; a.status = '已批准';
      globalThis.__aid = a.id; })()`);
  /* 没立董事会时执行直达划款那一步，因没可分配利润失败 */
  ev(g, 'GAME.state.governance = undefined;');
  const cash0 = cash(g);
  const r = J(g, 'execAppr(__aid)');
  expect(r.ok).toBe(false); /* 没可分配利润，划款没成 */
  expect(cash(g)).toBe(cash0);
  const a = J(g, `(() => { const x = APPR.find(y => y.id === __aid);
    return { status: x.status, execDone: x.execDone }; })()`);
  expect(a.execDone).toBe(false);
  expect(a.status).toBe('已批准');
});

test('A11 负数金额审批单不能把预算占用冲成负数', () => {
  const g = createGame();
  ev(g, 'seedTalent(); seedAppr();');
  const held0 = ev(g, 'BUDGET_HELD.fin || 0');
  ev(g, `newAppr('重大投资', '财务管理中心', '刘芳', -600000, '负数投资', 'x')`);
  expect(ev(g, 'BUDGET_HELD.fin || 0')).toBeGreaterThanOrEqual(held0);
});

test('A12 seq 落后于已有记录时新票据/议案不重号', () => {
  const g = gateFresh(100000000);
  load(g, 'scfinance.js');
  ev(g, `GAME.state.kitchen = { suppliers: [{ id: 's1', name: '供应商甲', rel: 50 }] };
    GAME.state.scfinance = { notes: [{ id: 'note-5', supName: '供应商甲', amount: 100000,
        issueDay: 200, termDays: 90, dueDay: 290, status: '未到期' }],
      guarantees: [], trust: null, log: [{ id: 'scf5', day: 200, text: '旧' }],
      lastDay: 214, lastTickDay: 214, seq: 4 };`);
  const r = J(g, `scfIssueNote('s1', 100000, 90, {})`);
  expect(r.ok).toBe(true);
  const noteIds = J(g, 'GAME.state.scfinance.notes.map(n => n.id)');
  expect(new Set(noteIds).size).toBe(noteIds.length);

  const g2 = gateFresh();
  ev(g2, `gvPropose('invest', '一', 1000); GAME.state.governance.seq = 0;`);
  J(g2, `gvPropose('dividend', '二', 1000)`);
  const propIds = J(g2, 'GAME.state.governance.proposals.map(p => p.id)');
  expect(new Set(propIds).size).toBe(propIds.length);
});
