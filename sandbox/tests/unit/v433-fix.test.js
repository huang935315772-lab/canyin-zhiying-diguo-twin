/* v4.33 合理性清假数（修复组 B）：总部预算标清非人力
 * 额度、人力照名册另计同屏摆；预算消耗没有部门流水
 * 就暂缺、静态 used 不再生成审计问题；城市未分配与
 * 六城分布照实说；总部用工、证照有档案范围、装修设
 * 备口径、台账内日息与旧贷暂缺、外卖回头指数开局
 * 41 非实测，逐项标清。只改卡面话，不动经营数值。 */
import { test, expect } from 'vitest';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createGame, ev } from './harness.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const J = (g, code) => JSON.parse(ev(g, `JSON.stringify(${code})`));
const row = (g, id, label) => ev(g,
  `(()=>{const d=deptById('${id}');` +
  `for(const m of d.mods)for(const r of (m.rows||[]))` +
  `if(r[0]==='${label}')return r[1];return null;})()`);
const kpi = (g, id, label) => ev(g,
  `(()=>{const k=deptById('${id}').kpis.find(k=>k[0]==='${label}');` +
  `return k?k[1]:null;})()`);
function ceoHtml(g) {
  ev(g, `portraitImg = () => '';
    var _el433 = { innerHTML: '', querySelectorAll: () => [],
      querySelector: () => null };
    renderMod(_el433, deptById('ceo'), { sp: 'ceohub' });`);
  return ev(g, '_el433.innerHTML');
}

test('预算标清非人力：人力照名册另计，科目删固定比例其余暂缺', () => {
  const g = createGame();
  ev(g, `EMP = [
    { dept: 'ops', salary: 10000, status: '在职' },
    { dept: 'ops', salary: 10000, status: '在职' },
    { dept: 'ops', salary: 99999, status: '离职' }];`);
  const labor = J(g, `deptLaborWan(deptById('ops'))`);
  expect(labor.people).toBe(2);
  expect(labor.salaryWan).toBe(2);
  expect(labor.socialWan).toBe(0.7); /* 公司缴纳 32.85% 同薪酬口径 */
  expect(labor.laborWan).toBe(2.7);
  ev(g, `var _wb433 = { innerHTML: '' };
    wbBudget(_wb433, deptById('ops'), deptX(deptById('ops')));`);
  const html = ev(g, '_wb433.innerHTML');
  expect(html).toContain('本月非人力预算');
  expect(html).toContain('人力成本（另计 · 照名册）');
  expect(html).toContain('两摊合计');
  expect(html).toContain('项目费用');
  expect(html).toContain('暂缺');
  const wbSrc = fs.readFileSync(path.join(SB, 'wb.js'), 'utf8');
  expect(wbSrc).not.toContain("['人力成本', .55]");
  expect(ev(g, 'hqRefPanelHTML()')).toContain('非人力月预算');
  expect(ev(g, 'hqRefPanelHTML()')).toContain('人力另计');
});

test('预算消耗暂缺：静态 used 全空，CEO 列摆本月已过', () => {
  const g = createGame();
  expect(ev(g, 'DEPTS.every(d => d.used === null)')).toBe(true);
  const html = ceoHtml(g);
  expect(html).toContain('预算消耗');
  expect(html).toContain('暂缺 · 本月已过');
  expect(html).not.toContain('83%</td>'); /* 品牌营销旧静态 used */
});

test('城市未分配与六城分布照实说，不冒充其他城市全覆盖', () => {
  const g = createGame();
  ev(g, `GAME.state.stores.total = 68; GAME.state.stores.gz = 8;
    GAME.state.stores.byCity = { '深圳': 1, '成都': 0, '上海': 2,
      '北京': 2, '杭州': 1 };
    DEPTS.forEach(deptCaliberLive);`);
  expect(row(g, 'ops', '城市未分配')).toBe('54 家 · 还没分到哪座城');
  expect(row(g, 'ops', '华西大区（成都）')).toBe('成都 0 家');
  expect(row(g, 'ceo', '六城分布')).toBe(
    '广州 8 · 深圳 1 · 成都 0 · 上海 2 · 北京 2 · 杭州 1 · 未分配 54 家');
});

test('薪酬单只算总部：改称总部用工支出并标清门店另算', () => {
  const g = createGame();
  ev(g, `SIM = { benefits: { paidTotal: 0 },
      calcPayrollSummary: () => ({ count: 219, gross: 100000,
        insEmp: 1, fundEmp: 1, annEmp: 1, empDeduct: 3,
        netPay: 99997, insCorp: 2, fundCorp: 2, annCorp: 2,
        corpExtra: 6, totalCost: 100006 }) };
    var _pay433 = { innerHTML: '',
      querySelector: () => ({ addEventListener() {} }) };
    renderMod(_pay433, deptById('fin'), { sp: 'payroll' });`);
  const html = ev(g, '_pay433.innerHTML');
  expect(html).toContain('本月总部用工支出');
  expect(html).not.toContain('用工总支出');
  expect(html).toContain('门店员工的工资不在这张单里');
});

test('证照只说有档案的家数，其余暂缺不宣称全部合规', () => {
  const g = createGame();
  ev(g, `GAME.state.stores.total = 68;
    BIZ.storesX = Array.from({ length: 14 }, (_, i) => ({
      id: i + 1, name: '行无疆·测试' + (i + 1) + '店',
      cert: '齐全', lease: '2027 年到期' }));
    var _law433 = { innerHTML: '',
      querySelector: () => ({ addEventListener() {},
        querySelectorAll: () => [], innerHTML: '' }),
      querySelectorAll: () => [] };
    renderMod(_law433, deptById('law'), { sp: 'lawreview' });`);
  const html = ev(g, '_law433.innerHTML');
  expect(html).toContain('有档案的 14 家');
  expect(html).toContain('其余 54 家还没逐店建档');
  expect(html).not.toContain('全部门店证照与租约均');
  ev(g, `lawState = () => ({ contracts: [], claims: [],
      licenses: [
        { storeId: 1, status: '有效', expiryDay: 9999 },
        { storeId: 2, status: '已过期', expiryDay: 1 }],
      ip: { cases: [], trademark: { name: '行无疆', expiryDay: 9999 } } });
    deptCaliberLive(deptById('law'));`);
  expect(kpi(g, 'law', '证照有效')).toContain('2 家有档案');
  expect(kpi(g, 'law', '证照有效')).toContain('其余 66 家暂缺');
});

test('现金够付几家只算装修设备，铺租押金人工另算', () => {
  const g = createGame();
  const html = ceoHtml(g); /* 开局现金 ¥12,665,700 */
  expect(html).toContain('现金够付 109 家的装修设备');
  expect(html).toContain('铺租押金与人工另算');
  expect(html).not.toContain('当前现金可开');
});

test('日息只算台账内贷款，旧贷单列利息暂缺', () => {
  const g = createGame();
  ev(g, `GAME.state.money.loan = 2300000;
    GAME.state.money.loans = [
      { kind: 'op385', balance: 500000, rate: 0.0385 }];`);
  const split = J(g, 'hqLoanSplit()');
  expect(split.ledgerBal).toBe(500000);
  expect(split.dailyInt).toBe(53); /* 只算台账 50 万，不算旧贷 */
  expect(split.oldBal).toBe(1800000);
  const html = ceoHtml(g);
  expect(html).toContain('台账内日息约 ¥53');
  expect(html).toContain('旧贷 ¥1,800,000利息暂缺');
  ev(g, 'GAME.state.money.loans = []; GAME.state.money.loan = 1800000;');
  const split2 = J(g, 'hqLoanSplit()');
  expect(split2.dailyInt).toBe(0);
  expect(split2.oldBal).toBe(1800000);
});

test('外卖回头指数标清开局 41、不是近30天实测', () => {
  const g = createGame();
  ev(g, `GAME.state.delivery = { stats: { repurchase: 41 } };
    deptCaliberLive(deptById('mkt'));`);
  expect(row(g, 'mkt', '外卖回头指数'))
    .toBe('41（开局 41 · 不是近30天实测）');
  runInContext(fs.readFileSync(path.join(SB, 'fix431.js'), 'utf8'), g,
    { filename: 'fix431.js' });
  ev(g, `dlvCenterState = () => ({ stats: { repurchase: 41 } });
    delivCenterAgg = () => ({ todayDeliv: 1, active: 0, onTimeRate: 100 });
    fix431DeptLive(deptById('dlv'));`);
  expect(kpi(g, 'dlv', '外卖回头指数'))
    .toBe('41（开局 41 · 不是实测）');
});
