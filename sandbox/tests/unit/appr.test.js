import { test, expect, beforeEach } from 'vitest';
import { createGame, ev } from './harness.js';

let g;
beforeEach(() => { g = createGame(); ev(g, 'seedTalent()'); ev(g, 'seedAppr()'); });

const AMOUNTS = [0, 1, 50000, 50001, 100000, 500000, 500001, 2000000, 10000000];

function approveAll(id) {
  for (let i = 0; i < 10; i++) {
    const st = ev(g, `APPR.find(a => a.id === ${id}).status`);
    if (st !== '待审批') return st;
    ev(g, `apprAct(${id}, 'approve')`);
  }
  return ev(g, `APPR.find(a => a.id === ${id}).status`);
}

test('apprLevels：每种类型、任意金额链条至少 1 级，且金额越大级别越多（单调不减）', () => {
  const types = ev(g, 'APPR_TYPES.map(t => t.type)');
  expect(types).toHaveLength(14); // 2026-12-03 新增「配送区域调整」
  for (const t of types) {
    let prev = 0;
    for (const amt of AMOUNTS) {
      const n = ev(g, `apprLevels('${t}', ${amt}, '运营管理中心').length`);
      expect(n).toBeGreaterThanOrEqual(1);
      expect(n).toBeGreaterThanOrEqual(prev);
      prev = n;
    }
  }
});

test('apprLevels 定点：采购 ¥28,600 两级，重大投资 ¥116 万四级，合同 ¥860 万三级', () => {
  expect(ev(g, `apprLevels('采购申请', 28600, '供应链中心').length`)).toBe(2);
  expect(ev(g, `apprLevels('重大投资', 1160000, '财务管理中心').length`)).toBe(4);
  expect(ev(g, `apprLevels('合同审批', 8600000, '法务合规中心').length`)).toBe(3);
  expect(ev(g, `apprLevels('采购申请', 28600, '供应链中心')[0].role`)).toBe('部门总监');
});

test('holdBudget：提交冻结预算，驳回后全额释放', () => {
  const held0 = ev(g, `BUDGET_HELD['scm'] || 0`);
  ev(g, `globalThis.__a = newAppr('采购申请', '供应链中心', '测试人', 28600, '测试采购', '测试');`);
  expect(ev(g, `BUDGET_HELD['scm']`)).toBe(held0 + 28600);
  ev(g, `apprAct(__a.id, 'reject', '测试驳回')`);
  expect(ev(g, '__a.status')).toBe('已驳回');
  expect(ev(g, `BUDGET_HELD['scm']`)).toBe(held0);
});

test('holdBudget：无金额的申请不冻结（招聘申请 amount=0）', () => {
  const held0 = ev(g, `BUDGET_HELD['hr'] || 0`);
  ev(g, `globalThis.__a = newAppr('招聘申请', '人力资源中心', '张慧', 0, '测试招聘', '需招聘2人');`);
  expect(ev(g, `BUDGET_HELD['hr'] || 0`)).toBe(held0);
});

test('批准 ≠ 付款：批完全部级别后现金不动，执行后才扣款并生成采购单', () => {
  const cash0 = ev(g, 'GAME_CASH');
  ev(g, `globalThis.__a = newAppr('采购申请', '供应链中心', '测试人', 28600, '测试采购', '测试');`);
  expect(approveAll(ev(g, '__a.id'))).toBe('已批准');
  expect(ev(g, 'GAME_CASH')).toBe(cash0); // 批准时现金不动
  ev(g, 'execAppr(__a.id)');
  expect(ev(g, '__a.status')).toBe('已付款');
  expect(ev(g, 'GAME_CASH')).toBe(cash0 - 28600);
  expect(ev(g, `BIZ.pos[0][3]`)).toBe(28600);
  expect(ev(g, `BIZ.pos[0][4]`)).toBe('已下单');
});

test('业务用例：扩编审批执行后，编制 +2、上限 +2 并自动发布招聘', () => {
  const hc0 = ev(g, `deptById('ops').hc`), cap0 = ev(g, `deptById('ops').cap`);
  expect(hc0).toBe(46); expect(cap0).toBe(53);
  const cand0 = ev(g, `BIZ.cand['投递'].length`);
  ev(g, `globalThis.__a = newAppr('招聘申请', '人力资源中心', '张慧', 0, '运营中心扩编', '需招聘2人'); __a.expand = { deptId: 'ops', n: 2 };`);
  expect(approveAll(ev(g, '__a.id'))).toBe('已批准');
  ev(g, 'execAppr(__a.id)');
  expect(ev(g, `deptById('ops').hc`)).toBe(hc0 + 2);
  expect(ev(g, `deptById('ops').cap`)).toBe(cap0 + 2);
  expect(ev(g, `BIZ.cand['投递'].length`)).toBe(cand0 + 2);
  expect(ev(g, `XFLOWS[0].kind`)).toBe('扩编');
});

test('业务用例：加薪审批执行后，员工月薪 +10%、风险解除', () => {
  ev(g, `globalThis.__e = EMP.find(e => e.risk === '高'); globalThis.__sal0 = __e.salary; globalThis.__raise = Math.round(__e.salary * 0.1);`);
  const sal0 = ev(g, '__sal0'), raise = ev(g, '__raise');
  ev(g, `globalThis.__a = newAppr('薪资调整', '人力资源中心', '张慧', __raise * 12, '薪资调整：' + __e.name + ' 加薪 10%', '挽留核心员工'); __a.empId = __e.id; __a.raiseAmt = __raise;`);
  expect(approveAll(ev(g, '__a.id'))).toBe('已批准');
  const cash0 = ev(g, 'GAME_CASH');
  ev(g, 'execAppr(__a.id)');
  expect(ev(g, '__a.status')).toBe('已执行');
  expect(ev(g, '__e.salary')).toBe(sal0 + raise);
  expect(ev(g, '__e.risk')).toBe('低');
  expect(ev(g, 'GAME_CASH')).toBe(cash0); // 薪资调整不走现金扣款
});

/* ================= v1.6 复测返修 Bug4：审批中心默认视图 =================
 * 默认筛选曾是 status:'待审批'，批准后卡片从默认列表消失、执行付款按钮够不着，
 * 批准 → 执行链路在默认视图中断。现默认视图为「待办」= 待审批 + 已批准未执行。 */
test('审批中心默认视图：已批准未执行可见且带执行按钮；执行付款后归档出默认视图', () => {
  ev(g, 'portraitImg = () => ""'); /* harness 未加载 portraits.js，渲染用桩 */
  ev(g, `globalThis.__B = { innerHTML: '', querySelectorAll: () => [] };`);
  expect(ev(g, 'apprFilter.status')).toBe('待办');
  ev(g, 'GAME_CASH = 20000000');
  ev(g, `globalThis.__a = newAppr('采购申请', '供应链中心', '测试人', 10000, '默认视图测试采购', '测试');`);
  expect(approveAll(ev(g, '__a.id'))).toBe('已批准');
  ev(g, 'renderAppr(globalThis.__B)');
  const html1 = ev(g, 'globalThis.__B.innerHTML');
  expect(html1).toContain('默认视图测试采购');
  expect(html1).toContain('data-ex="' + ev(g, '__a.id') + '"');
  ev(g, 'execAppr(__a.id)');
  expect(ev(g, '__a.status')).toBe('已付款');
  ev(g, 'renderAppr(globalThis.__B)');
  const html2 = ev(g, 'globalThis.__B.innerHTML');
  expect(html2).not.toContain('默认视图测试采购');
  expect(html2).not.toContain('data-ex="' + ev(g, '__a.id') + '"');
  /* 切到「全部状态」仍可见：归档不是删除 */
  ev(g, `apprFilter.status = ''; renderAppr(globalThis.__B);`);
  expect(ev(g, 'globalThis.__B.innerHTML')).toContain('默认视图测试采购');
});

/* ================= v1.8 任务 3：调价单实付金额落单 =================
 * 沉浸式调价（immPriceFor ≠ 1）时，现金扣的是调价后金额 _immAmt；
 * 过去卡片头与历史记录仍显示审批金额 a.amount（twin.html 11755 行
 * 的历史行至今仍是 fmt(a.amount)，属拼版漂移，集成组移植本修法）。
 * 现：execAppr 把实付额记在 a.execAmount 上，卡片头与历史都读它。 */
test('调价单：实付额 = 审批额 × 调价系数，现金/采购单/历史/卡片头四处一致', () => {
  ev(g, 'GAME_CASH = 20000000');
  ev(g, `IMMERSION_READY = true; immPriceFor = function (cat) { return cat === '肉类' ? 1.1 : 1; };`);
  const cash0 = ev(g, 'GAME_CASH');
  ev(g, `globalThis.__a = newAppr('采购申请', '供应链中心', '测试人', 28600, '调价测试采购', '测试');`);
  expect(approveAll(ev(g, '__a.id'))).toBe('已批准');
  ev(g, 'execAppr(__a.id)');
  expect(ev(g, '__a.status')).toBe('已付款');
  expect(ev(g, '__a.execAmount')).toBe(31460); // 28600 × 1.1
  expect(ev(g, 'GAME_CASH')).toBe(cash0 - 31460); // 现金按调价后扣
  expect(ev(g, `BIZ.pos[0][3]`)).toBe(31460); // 采购单按调价后记
  const hist = ev(g, `__a.history[__a.history.length - 1].action`);
  expect(hist).toContain('¥31,460'); // 历史记录是调价后金额
  expect(hist).not.toContain('¥28,600');
  // 卡片头显示实付额，并注明审批额
  ev(g, 'portraitImg = () => ""');
  ev(g, `globalThis.__B = { innerHTML: '', querySelectorAll: () => [] };`);
  ev(g, `apprFilter.status = ''; renderAppr(globalThis.__B);`);
  const html = ev(g, 'globalThis.__B.innerHTML');
  expect(html).toContain('¥31,460');
  expect(html).toContain('审批 ¥28,600');
  expect(html).toContain('执行付款 ¥31,460');
});

test('未调价时实付额等于审批额，卡片头不画蛇添足', () => {
  ev(g, 'GAME_CASH = 20000000');
  ev(g, `IMMERSION_READY = true; immPriceFor = function () { return 1; };`);
  ev(g, `globalThis.__a = newAppr('采购申请', '供应链中心', '测试人', 28600, '平价测试采购', '测试');`);
  expect(approveAll(ev(g, '__a.id'))).toBe('已批准');
  ev(g, 'execAppr(__a.id)');
  expect(ev(g, '__a.execAmount')).toBe(28600);
  ev(g, 'portraitImg = () => ""');
  ev(g, `globalThis.__B = { innerHTML: '', querySelectorAll: () => [] };`);
  ev(g, `apprFilter.status = ''; renderAppr(globalThis.__B);`);
  const html = ev(g, 'globalThis.__B.innerHTML');
  expect(html).toContain('¥28,600');
  expect(html).not.toContain('审批 ¥28,600');
});
