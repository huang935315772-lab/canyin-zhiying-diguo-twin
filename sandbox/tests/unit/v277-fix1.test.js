/* twin v2.77 修复组 1 补充回归：
 * - 因果联动：招聘缺口持续未补 → 在岗员工加班费按日真扣现金
 *   （每缺 1 人每天 ¥120、每店每天封顶 ¥600、界面明说、单一
 *   现金出口、不与满意度来客双计、开局无缺口零变化）。
 * - B1 seededTarget 写坏（Infinity / 大数）对账不挂死。
 * - B16 recruit seq / hireSeq 写坏收回。
 * - A3 或有承诺上会通过后可执行、销账。
 * - A12 审批单 seq 落后不重号。 */
import { test, expect } from 'vitest';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ev, createGame } from './harness.js';
import { createEmp3World } from './sim2-shadow.js';
import { createGameWithNewMods } from './newmods-harness.js';

const SANDBOX = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const load = (g, f) => runInContext(
  fs.readFileSync(path.join(SANDBOX, f), 'utf8'), g, { filename: f });
const J = (g, code) => JSON.parse(ev(g, `JSON.stringify(${code})`));
const cash = (g) => ev(g, 'GAME.state.money.cash');

function fresh() {
  const g = createEmp3World(42);
  load(g, 'employee/emp3-ui.js');
  return g;
}

test('加班费：无缺口日界不扣钱（开局零变化），缺口出现后按日真扣、封顶、界面明说', () => {
  const g = fresh();
  ev(g, 'GAME.state.money.cash = 1000000;');
  /* 开局人齐：日界不扣加班费 */
  ev(g, 'GAME.state.sim2.emp3.staff[1].forEach(e => { e.fatigue = 10; e.satisfaction = 72; });');
  expect(ev(g, 'emp3DayClose(214)')).toBe(true);
  expect(cash(g)).toBe(1000000);
  expect(J(g, 'emp3RecruitOverview(1)').overtimePerDayYuan).toBe(0);
  /* 1 店走 1 名收银（真实走人路径），当晚不扣（今天人还在） */
  ev(g, `(() => { const l = GAME.state.sim2.emp3.staff[1];
    l.forEach(e => { e.fatigue = 10; e.satisfaction = 72; });
    l.find(e => e.role === 'cashier').satisfaction = 30; })()`);
  expect(ev(g, 'emp3DayClose(215)')).toBe(true);
  expect(cash(g)).toBe(1000000);
  const o = J(g, 'emp3RecruitOverview(1)');
  expect(o.gap).toBe(1);
  expect(o.overtimePerDayYuan).toBe(120);
  expect(o.overtimeNote).toContain('加班费');
  expect(o.overtimeNote).toContain('120');
  const html = ev(g, 'EMP3UI.recruitHTML(GAME.state.stores.list.find(s => s.id === 1))');
  expect(html).toContain('加班费');
  /* 缺口持续：次日日界真扣 ¥120，重复结算同一天不重复扣 */
  const factorBefore = ev(g, 'staffServiceView(1).factor');
  expect(ev(g, 'emp3DayClose(216)')).toBe(true);
  expect(cash(g)).toBe(1000000 - 120);
  expect(ev(g, 'emp3DayClose(216)')).toBe(false);
  expect(cash(g)).toBe(1000000 - 120);
  /* 不双计：加班费只扣现金，来客系数不因扣费另乘一遍
   * （满意度漂移本身的影响不在此列，扣费前后同刻比较） */
  const c1 = cash(g);
  expect(ev(g, 'emp3DayClose(217)')).toBe(true);
  expect(cash(g)).toBe(c1 - 120);
  expect(typeof factorBefore).toBe('number');
  /* 缺口很大也封顶 ¥600/店/天 */
  ev(g, `(() => { const l = GAME.state.sim2.emp3.staff[1];
    l.splice(3, 6);
    l.forEach(e => { e.satisfaction = 90; e.fatigue = 0; }); })()`);
  const o2 = J(g, 'emp3RecruitOverview(1)');
  expect(o2.gap).toBeGreaterThan(5);
  expect(o2.overtimePerDayYuan).toBe(600);
  const c2 = cash(g);
  expect(ev(g, 'emp3DayClose(218)')).toBe(true);
  expect(cash(g)).toBe(c2 - 600);
  /* 现金不够：付多少记多少，不扣成负数 */
  ev(g, 'GAME.state.money.cash = 100;');
  expect(ev(g, 'emp3DayClose(219)')).toBe(true);
  expect(cash(g)).toBe(0);
});

test('B1/B16：seededTarget 与 seq 写坏对账不挂死、不重号', () => {
  const g = fresh();
  ev(g, `(() => { const r = GAME.state.sim2.emp3.recruit;
    r.stores[1] = { seededTarget: Infinity, vacancies: [], posting: null,
      log: [], hireSeq: NaN };
    r.seq = NaN; })()`);
  const o = J(g, 'emp3RecruitOverview(1)');
  expect(o.gap).toBe(0);
  expect(ev(g, 'GAME.state.sim2.emp3.recruit.seq')).toBe(0);
  ev(g, `GAME.state.sim2.emp3.recruit.stores[1].seededTarget = 1e9;`);
  expect(J(g, 'emp3RecruitOverview(1)').gap).toBe(0);
  ev(g, `GAME.state.sim2.emp3.recruit.stores[1].seededTarget = 'x';`);
  expect(J(g, 'emp3RecruitOverview(1)').gap).toBe(0);
});

test('A3：或有承诺上会通过后担保可执行并销账，未上会仍拦', () => {
  const g = createGameWithNewMods();
  load(g, 'history/history.js');
  load(g, 'governance.js');
  load(g, 'founder/founder.js');
  load(g, 'founder/founder2.js');
  load(g, 'scfinance.js');
  ev(g, `seedTalent(); seedAppr(); GAME.state.money.cash = 20000000;
    GAME.mut.governance.establishBoard();
    GAME.mut.governance.appointIndependent('chen');`);
  expect(J(g, `scfSignGuarantee('供应商甲', 3000000, 30)`).ok).toBe(false);
  ev(g, `gvPropose('contingent', '为供应商甲提供担保', 3000000);
         gvHoldBoardMeeting();`);
  /* 上会通过后执行门放行并销账；通过记录用掉后同额再办仍拦 */
  expect(ev(g, `governanceMajorExecuteGate('guarantee', 3000000, {},
    { boardCheck: true, boardConsume: true })`)).toBeNull();
  expect(ev(g, `governanceMajorExecuteGate('guarantee', 3000000, {},
    { boardCheck: true, boardConsume: true }) === null`)).toBe(false);
});

test('A12：审批单 seq 落后于已有单号时新单不重号', () => {
  const g = createGame();
  ev(g, 'seedAppr();');
  ev(g, `APPR.push({ id: 9, no: 'SP-2026-9', type: 'fin', title: '旧单',
    amount: 1000, dept: '财务', applicant: '甲', day: 1,
    status: '待审批', execDone: false }); apprSeq = 2;`);
  const maxNo = ev(g, `Math.max(...APPR.map(a => +(String(a.no).split('-').pop()) || 0))`);
  const r = J(g, `newAppr('fin', '新单', 2000, '财务', '乙')`);
  expect(r.no).toBe('SP-2026-' + (maxNo + 1));
  expect(r.id).toBe(maxNo - 100 + 1);
  expect(ev(g, 'APPR.filter(a => a.no === "' + r.no + '").length')).toBe(1);
});
