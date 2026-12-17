/* SIM V2 阶段1 发薪欠薪去重回归：现金不足走欠薪路径时，同一月份最多生成
 * 1 张欠薪单 / 1 条欠薪记录 / 1 条 fin.payroll.arrears 事件——无论触发来自
 * 日界自动发薪、payday 事件还是财务页手动核发（均为同一 disbursePayroll）。
 * 补现金后同月再核发应正常成功：已发单据恰 1 张、journal 中 labor/payroll 恰 1 条。
 * 跑法：npx vitest run tests/unit/sim2-payroll-arrears.test.js */
import { describe, it, expect } from 'vitest';
import { ev } from './harness.js';
import { createSim2World } from './sim2-shadow.js';

const slipsYm = (g, ym) => ev(g, `SIM.payroll.slips.filter(s => s.ym === ${JSON.stringify(ym)})`);
const journalPayroll = g => ev(g, `(GAME.state.money.journal || []).filter(e => e.acct === 'labor' && e.bizRef && e.bizRef.type === 'payroll')`);
const arrearsEvents = g => ev(g, `(SIM._tierB || []).filter(e => e.kind === 'fin.payroll.arrears')`);

function brokeWorld() {
  const g = createSim2World(9);
  ev(g, 'GAME_CASH = 10;'); // 现金远不足以核发整月薪酬
  expect(ev(g, 'SIM.day')).toBe(214); // 2026-12-03，ym = 2026-12
  expect(ev(g, 'SIM.payroll.slips.length')).toBe(0);
  return g;
}

describe('阶段1 发薪欠薪同月去重', () => {
  it('现金不足：手动核发 + payday 事件两入口同月只生成 1 张欠薪单、1 条欠薪记录、1 条欠薪事件，不扣款', () => {
    const g = brokeWorld();
    // 入口一：财务页手动核发（直接调用）
    const r1 = ev(g, 'SIM.disbursePayroll()');
    expect(r1.ok).toBe(false);
    expect(r1.arrears).toBe(true);
    expect(r1.slip.id).toBe('PAY-2026-12');
    expect(r1.slip.status).toBe('欠薪');
    // 入口二：payday 事件（与日界自动发薪共用同一函数）
    ev(g, `SIM.handlers.payday({ kind: 'payday' })`);
    const slips = slipsYm(g, '2026-12');
    expect(slips.length).toBe(1);
    expect(slips.filter(s => s.status === '欠薪').length).toBe(1);
    expect(ev(g, 'SIM.payroll.arrears.length')).toBe(1);
    expect(ev(g, 'SIM.payroll.arrears[0].slipId')).toBe('PAY-2026-12');
    expect(arrearsEvents(g).length).toBe(1);
    // 欠薪不扣现金、不落 journal
    expect(ev(g, 'GAME_CASH')).toBe(10);
    expect(journalPayroll(g).length).toBe(0);
  });

  it('现金不足：同月再次触发返回已存在的欠薪结果（already + arrears，同单号），不新建任何记录', () => {
    const g = brokeWorld();
    const r1 = ev(g, 'SIM.disbursePayroll()');
    const r2 = ev(g, 'SIM.disbursePayroll()');
    expect(r2.ok).toBe(false);
    expect(r2.arrears).toBe(true);
    expect(r2.already).toBe(true);
    expect(r2.slip.id).toBe(r1.slip.id);
    expect(r2.slip.status).toBe('欠薪');
    expect(r2.need).toBe(r1.need);
    expect(slipsYm(g, '2026-12').length).toBe(1);
    expect(ev(g, 'SIM.payroll.arrears.length')).toBe(1);
    expect(arrearsEvents(g).length).toBe(1);
    expect(ev(g, 'GAME_CASH')).toBe(10);
  });

  it('欠薪后注资：同月核发成功，已发单据恰 1 张（且同月单据总数 1 张），journal labor/payroll 恰 1 条，欠薪记录结清', () => {
    const g = brokeWorld();
    ev(g, 'SIM.disbursePayroll()');
    ev(g, `SIM.handlers.payday({ kind: 'payday' })`);
    expect(slipsYm(g, '2026-12').length).toBe(1);
    ev(g, 'GAME_CASH = 20000000;');
    const cash0 = ev(g, 'GAME_CASH');
    const r = ev(g, 'SIM.disbursePayroll()');
    expect(r.ok).toBe(true);
    expect(r.slip.id).toBe('PAY-2026-12');
    expect(r.slip.status).toBe('已发');
    const slips = slipsYm(g, '2026-12');
    expect(slips.length).toBe(1); // 欠薪单原地转已发，不另生成单据
    expect(slips.filter(s => s.status === '已发').length).toBe(1);
    const jn = journalPayroll(g);
    expect(jn.length).toBe(1);
    expect(jn[0].amountC).toBe(-r.slip.totalCostC);
    expect(jn[0].bizRef.id).toBe('PAY-2026-12');
    expect(Math.round((cash0 - ev(g, 'GAME_CASH')) * 100)).toBe(r.slip.totalCostC);
    // 欠薪记录保留一条且已结清
    expect(ev(g, 'SIM.payroll.arrears.length')).toBe(1);
    expect(ev(g, 'SIM.payroll.arrears[0].paidC')).toBe(ev(g, 'SIM.payroll.arrears[0].dueC'));
    // payrollNetFor 读单据实发口径不变
    const empId = ev(g, 'SIM.data.emps()[0].id');
    const entry = r.slip.entries.find(x => x.id === empId);
    expect(ev(g, `SIM.payrollNetFor(${JSON.stringify(empId)})`)).toBe(entry.net);
    // 成功后再触发同月去重，journal 仍恰 1 条
    expect(ev(g, 'SIM.disbursePayroll().already')).toBe(true);
    expect(journalPayroll(g).length).toBe(1);
    expect(slipsYm(g, '2026-12').filter(s => s.status === '已发').length).toBe(1);
  });
});
