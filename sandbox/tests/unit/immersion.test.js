/* twin v1.6 沉浸感 15 项（sandbox/immersion.js）单元 + 属性测试。
 * 依据：sandbox/IMMERSION-DESIGN.md（§0–§6）；组长拍板 3 项口径见各测试注释。
 * 加载：harness 旧九文件 + ledger/portraits/顾客/危机/竞争/配送/菜品/
 * 估值十文件 + sim.js + immersion.js（全栈干净加载，见 /tmp/imm-load 探查）。
 * 用法：npx vitest run tests/unit/immersion.test.js */
import { test, expect, beforeEach } from 'vitest';
import fc from 'fast-check';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createGame, ev } from './harness.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const FILES = [
  'ledger.js', 'portraits.js', 'customer/customers.js', 'crisis/crisis.js',
  'competition/rivals.js', 'delivery.js', 'dish/dishes.js',
  'finance/accounting.js', 'finance/ledger.js', 'finance/statements.js',
  'finance/adjustments.js', 'finance/forecast.js', 'finance/wacc.js',
  'finance/dcf.js', 'finance/multiples.js', 'finance/valuation.js',
  'finance/valuation-report.js', 'sim.js', 'immersion.js',
];

let g;
beforeEach(() => {
  g = createGame();
  for (const f of FILES) runInContext(fs.readFileSync(path.join(SB, f), 'utf8'), g, { filename: f });
  ev(g, 'seedTalent()'); ev(g, 'enrichEMP()'); ev(g, 'SIM.reset()'); ev(g, 'SIM.bind()');
  ev(g, 'seedAppr()'); ev(g, 'seedCross()');
  ev(g, 'GAME_CASH = 20000000');
});

function approveAll(id) {
  for (let i = 0; i < 10; i++) {
    const st = ev(g, `APPR.find(a => a.id === ${id}).status`);
    if (st !== '待审批') return st;
    ev(g, `apprAct(${id}, 'approve')`);
  }
  return ev(g, `APPR.find(a => a.id === ${id}).status`);
}
function qkinds() { return ev(g, `immQueueList().map(q => q.kind)`); }
function findItem(kind, pred) {
  const list = ev(g, 'immQueueList()');
  return list.find(q => q.kind === kind && (!pred || pred(q)));
}

/* ================= 队列 ================= */
test('队列：同源去重——同 sourceKey 只入队一次，第二次只更新 payload', () => {
  const a = ev(g, `immEnqueue({ kind: 'ask', title: '测试', sourceKey: 't-1', payload: { sub: 'watch', v: 1 }, options: [{ id: 'watch', label: '盯着' }] })`);
  const b = ev(g, `immEnqueue({ kind: 'ask', title: '测试', sourceKey: 't-1', payload: { sub: 'watch', v: 2 }, options: [{ id: 'watch', label: '盯着' }] })`);
  expect(a.id).toBe(b.id);
  expect(ev(g, 'immQueueList().length')).toBe(1);
  expect(ev(g, `immQueueList()[0].payload.v`)).toBe(2);
});

test('队列：出队按优先级——发薪 > 对手 > 晨报；处理完弹下一件', () => {
  ev(g, `immEnqueue({ kind: 'morning', title: '晨报', sourceKey: 'm-1', options: [{ id: 'ok', label: '知道了' }] })`);
  ev(g, `immEnqueue({ kind: 'rival', title: '对手', sourceKey: 'r-1', payload: { brandId: 'weixiansheng', kind: 'open' }, options: [{ id: 'ignore', label: '不管' }] })`);
  ev(g, `immEnqueue({ kind: 'payroll', title: '发薪', sourceKey: 'p-1', payload: { ym: 'X' }, options: [{ id: 'later', label: '先不发' }] })`);
  expect(ev(g, 'immShowNext().kind')).toBe('payroll');
  ev(g, `immCloseCurrent('later')`);
  expect(ev(g, 'immShowNext().kind')).toBe('rival');
  ev(g, `immCloseCurrent('ignore')`);
  expect(ev(g, 'immShowNext().kind')).toBe('morning');
});

test('队列：稍后 4 小时后重新排队，不丢事项', () => {
  ev(g, `immEnqueue({ kind: 'morning', title: '晨报', sourceKey: 'm-1', options: [{ id: 'ok', label: '知道了' }] })`);
  const id = ev(g, 'immShowNext().id');
  expect(ev(g, `immSnooze('${id}').ok`)).toBe(true);
  expect(ev(g, 'immShowNext()')).toBeNull();
  ev(g, 'GAME.mut.time.advanceMinutes(239)');
  expect(ev(g, 'immShowNext()')).toBeNull();
  ev(g, 'GAME.mut.time.advanceMinutes(1)');
  expect(ev(g, 'immShowNext().kind')).toBe('morning');
});

test('队列：过期结算——员工找老板 3 天不回应，满意度 -5，进 doneLog', () => {
  ev(g, `globalThis.__e = EMP[0]; __e.satisfaction = 80;`);
  ev(g, `immEnqueue({ kind: 'talk', title: '求谈', sourceKey: 'tk-1', payload: { sub: 'leave', empId: __e.id }, dueDay: 213, options: [{ id: 'raise', label: '加薪' }] })`);
  ev(g, 'immExpireSweep(214)');
  expect(ev(g, '__e.satisfaction')).toBe(75);
  expect(ev(g, `GAME.state.immersion.doneLog[0].result`)).toBe('expired');
  expect(qkinds()).not.toContain('talk');
});

test('队列：源对象已不存在则丢弃——假危机 caseId 入不了队', () => {
  expect(ev(g, `immEnqueue({ kind: 'crisis', title: '假危机', sourceKey: 'c-1', payload: { caseId: 'CX-nope' }, options: [{ id: 'watch', label: '盯着' }] })`)).toBeNull();
  expect(ev(g, 'immQueueList().length')).toBe(0);
});

test('读档恢复：showing 改回 queued，current 清空', () => {
  ev(g, `immEnqueue({ kind: 'morning', title: '晨报', sourceKey: 'm-1', options: [{ id: 'ok', label: '知道了' }] })`);
  ev(g, 'immShowNext()');
  expect(ev(g, 'immGetCurrent().kind')).toBe('morning');
  ev(g, 'immRestore()');
  expect(ev(g, 'immGetCurrent()')).toBeNull();
  expect(ev(g, `immQueueList()[0].status`)).toBe('queued');
});

test('toast 缓冲：弹窗期间 toast 不直接渲染，关闭后按序吐出', () => {
  ev(g, `immEnqueue({ kind: 'morning', title: '晨报', sourceKey: 'm-1', options: [{ id: 'ok', label: '知道了' }] })`);
  ev(g, 'immShowNext()');
  /* v2.82 同名清理：逻辑层改名 immLogic*，immToastGuard/immFlushToastBuffer
   * 是界面层（immersion-ui.js）桥接 ImmUI 缓冲的活入口，拼版后覆盖同名者。 */
  expect(ev(g, 'immLogicToastGuard()')).toBe(true);
  ev(g, `immToastBuffer('消息一'); immToastBuffer('消息二');`);
  expect(ev(g, 'immLogicFlushToastBuffer()')).toBe(2);
  expect(ev(g, 'immLogicToastGuard()')).toBe(true);
  ev(g, `immCloseCurrent('ok')`);
  expect(ev(g, 'immLogicToastGuard()')).toBe(false);
});

/* ================= #7 声望 ================= */
test('声望：值在 0–100，头衔档与数值边界一致（五档）', () => {
  const p = ev(g, 'immPrestige(true)');
  expect(p.value).toBeGreaterThanOrEqual(0);
  expect(p.value).toBeLessThanOrEqual(100);
  const title = p.value >= 90 ? '传奇董事长' : p.value >= 80 ? '餐饮大亨' : p.value >= 60 ? '城中名号' : p.value >= 40 ? '稳健经营者' : '新锐掌舵人';
  expect(p.title).toBe(title);
  expect(typeof p.pressLine).toBe('string');
  expect(p.pressLine.length).toBeGreaterThan(0);
});

test('声望：无估值报告时估值档为 40，不自造数字', () => {
  const p = ev(g, 'immPrestige(true)');
  expect(p.valTier).toBe(40);
  expect(ev(g, 'valLatestSummary()')).toBeNull();
});

test('声望：现金越多声望越高（现金档单调）', () => {
  ev(g, 'GAME_CASH = 0');
  const low = ev(g, 'immPrestige(true).value');
  ev(g, 'GAME_CASH = 50000000');
  const high = ev(g, 'immPrestige(true).value');
  expect(high).toBeGreaterThan(low);
});

/* ================= #1 晨报 ================= */
test('晨报：五行读数与游戏内实际数字一致，当天只弹一次', () => {
  const item = ev(g, 'immMorningBrief(214)');
  expect(item).not.toBeNull();
  expect(item.payload.lines.weather).toMatch(/^(晴|多云|有雨|大雨)$/);
  expect(item.payload.lines.apprCount).toBe(ev(g, 'GAME.sel.pendingApprCount()'));
  expect(item.payload.lines.settle).toBeNull(); /* SIM.reset 后无昨日结算 */
  expect(typeof item.payload.lines.cashVerdict).toBe('string');
  ev(g, `immChoose('${item.id}', 'ok')`);
  expect(ev(g, 'immMorningBrief(214)')).toBeNull();
  expect(ev(g, 'GAME.state.immersion.lastMorningDay')).toBe(214);
});

/* ================= #2 员工请示 ================= */
test('#2 差评发酵：先下架真落点——菜单摘牌 + 菜品状态已下架 + feed 回音', () => {
  ev(g, `custAddComplaint(1, 'office', '差评', 214); custAddComplaint(1, 'student', '差评', 214); custAddComplaint(1, 'family', '差评', 214);`);
  const menu0 = ev(g, 'dishState().menu.length');
  ev(g, 'immAskScan(214)');
  const item = findItem('ask', q => q.payload.sub === 'badreview');
  expect(item).toBeTruthy();
  const dishId = item.payload.dishId;
  const r = ev(g, `immChoose('${item.id}', 'takedown')`);
  expect(r.ok).toBe(true);
  expect(ev(g, 'dishState().menu.length')).toBe(menu0 - 1);
  expect(ev(g, `dishById('${dishId}').stage`)).toBe('已下架');
  expect(ev(g, `GAME.state.immersion.delisted[1].length`)).toBe(1);
});

test('#2 差评发酵：「先不管」不做动作，投诉仍未处理', () => {
  ev(g, `custAddComplaint(1, 'office', '差评', 214); custAddComplaint(1, 'student', '差评', 214); custAddComplaint(1, 'family', '差评', 214);`);
  const menu0 = ev(g, 'dishState().menu.length');
  ev(g, 'immAskScan(214)');
  const item = findItem('ask', q => q.payload.sub === 'badreview');
  ev(g, `immChoose('${item.id}', 'watch')`);
  expect(ev(g, 'dishState().menu.length')).toBe(menu0);
  expect(ev(g, `custState().complaints.filter(c => !c.handled).length`)).toBe(3);
});

test('#2 离职风险：谈心满意度 +6、压力 -5', () => {
  ev(g, `globalThis.__e = EMP[10]; __e.satisfaction = 15; __e.stress = 95;`);
  ev(g, 'immAskScan(214)');
  const item = findItem('ask', q => q.payload.sub === 'leave');
  expect(item).toBeTruthy();
  ev(g, `immChoose('${item.id}', 'talk')`);
  expect(ev(g, '__e.satisfaction')).toBe(21);
  expect(ev(g, '__e.stress')).toBe(90);
  expect(ev(g, `__e.memory[0].text`)).toBe('老板安排 HR 谈心');
});

test('#2 断供：换备选发起真实采购审批；限量供应门店健康 -1', () => {
  ev(g, `GAME.state.inventory.items = [['五花肉（冷鲜）', '5,000 斤', '120 斤', 1, '告急']]`);
  ev(g, 'immAskScan(214)');
  const item = findItem('ask', q => q.payload.sub === 'supply');
  expect(item).toBeTruthy();
  const appr0 = ev(g, 'APPR.length');
  const r = ev(g, `immChoose('${item.id}', 'alt')`);
  expect(r.ok).toBe(true);
  expect(ev(g, 'APPR.length')).toBe(appr0 + 1);
  expect(ev(g, `APPR[0].type`)).toBe('采购申请');
  expect(ev(g, `APPR[0].title`)).toMatch(/备选采购/);
  /* 另一局：限量 */
  const g2health = ev(g, 'GAME.state.stores.list[0].health');
  ev(g, `immEnqueue({ kind: 'ask', title: '断供', sourceKey: 's-2', payload: { sub: 'supply', itemName: '五花肉（冷鲜）' }, options: [{ id: 'alt', label: '换备选' }, { id: 'limit', label: '限量' }] })`);
  const item2 = findItem('ask', q => q.sourceKey === 's-2');
  ev(g, `immChoose('${item2.id}', 'limit')`);
  expect(ev(g, 'GAME.state.stores.list[0].health')).toBe(g2health - 1);
});

test('#2 现金告急：去谈经营贷只给跳转，不直接放款', () => {
  ev(g, 'GAME_CASH = 100');
  ev(g, 'immAskScan(214)');
  const item = findItem('ask', q => q.payload.sub === 'cash');
  expect(item).toBeTruthy();
  const r = ev(g, `immChoose('${item.id}', 'loan')`);
  expect(r.goto).toBe('bank-loan');
  expect(ev(g, 'GAME_CASH')).toBe(100); /* 没放款 */
});

test('#2 预算超 90%：追加走真实预算审批；收一收进 budgetHold 且 _finRule 跳过', () => {
  ev(g, `DEPTS[0].used = 95; DEPTS[1].used = 95;`);
  ev(g, 'immAskScan(214)');
  /* 注意：seedAppr 的预算占用已让个别部门执行率 ≥90，故预算项不止这两条，只取 ceo/ops 两条断言 */
  const items = ev(g, `immQueueList().filter(q => q.kind === 'ask' && q.payload.sub === 'budget')`);
  expect(items.length).toBeGreaterThanOrEqual(2);
  const dept0 = items.find(q => q.payload.deptId === 'ceo');
  const budget = ev(g, 'DEPTS[0].budget');
  const r = ev(g, `immChoose('${dept0.id}', 'add')`);
  expect(r.ok).toBe(true);
  expect(r.amount).toBe(Math.round(budget * 1000)); /* 月预算（万）×10% */
  expect(ev(g, `APPR[0].type`)).toBe('预算申请');
  const dept1 = items.find(q => q.payload.deptId === 'ops');
  ev(g, `immChoose('${dept1.id}', 'hold')`);
  expect(ev(g, `immBudgetHoldActive('ops', 214)`)).toBe(true);
  ev(g, 'SIM._finRule()');
  expect(ev(g, `XTASK.some(t => t.name.indexOf('提交费用预测：运营管理中心') >= 0)`)).toBe(false);
  expect(ev(g, `XTASK.some(t => t.name.indexOf('提交费用预测：CEO 办公室') >= 0)`)).toBe(true);
});

/* ================= #3 签字仪式 ================= */
test('#3 签字：批准逐级流转，批准 ≠ 付款，现金不动', () => {
  ev(g, `globalThis.__a = newAppr('采购申请', '供应链中心', '测试人', 28600, '测试采购', '测试');`);
  const cash0 = ev(g, 'GAME_CASH');
  const id = ev(g, '__a.id');
  expect(ev(g, `immSignAct(${id}, 'approve').ok`)).toBe(true);
  expect(ev(g, `APPR.find(a => a.id === ${id}).status`)).toBe('待审批'); /* 两级，第一级刚过 */
  expect(ev(g, `immSignAct(${id}, 'approve').ok`)).toBe(true);
  expect(ev(g, `APPR.find(a => a.id === ${id}).status`)).toBe('已批准');
  expect(ev(g, 'GAME_CASH')).toBe(cash0);
});

test('#3 签字：驳回空理由拦下，有理由驳回并释放预算占用', () => {
  ev(g, `globalThis.__a = newAppr('采购申请', '供应链中心', '测试人', 28600, '测试采购', '测试');`);
  const id = ev(g, '__a.id');
  const held0 = ev(g, `BUDGET_HELD['scm'] || 0`);
  expect(ev(g, `immSignAct(${id}, 'reject', '')`)).toEqual({ ok: false, reason: '驳回要写一句话理由' });
  expect(ev(g, `immSignAct(${id}, 'reject', '价格偏高').ok`)).toBe(true);
  expect(ev(g, `APPR.find(a => a.id === ${id}).status`)).toBe('已驳回');
  expect(ev(g, `BUDGET_HELD['scm'] || 0`)).toBe(held0 - 28600);
});

test('#3 签字：immSignAppr 未注册 UI 时直接执行，与旧按钮一致', () => {
  ev(g, `globalThis.__a = newAppr('采购申请', '供应链中心', '测试人', 28600, '测试采购', '测试');`);
  const id = ev(g, '__a.id');
  const r = ev(g, `immSignAppr(${id}, 'approve', '同意')`);
  expect(r.ok).toBe(true);
  expect(ev(g, `APPR.find(a => a.id === ${id}).levels[0].status`)).toBe('done');
});

/* ================= #4 进店视察 ================= */
test('#4 视察：表扬健康 +1、店长满意度 +5，7 天冷却；训话满意度 -4 压力 +6；整改当日 -1、完成 +3', () => {
  ev(g, `globalThis.__mgr = EMP.find(e => e.dept === 'ops'); GAME.state.stores.list[0].mgr = __mgr.name;`);
  const data = ev(g, 'immStoreVisit(1)');
  expect(data.storeName).toBe('天河城店');
  expect(data.canPraise).toBe(true);
  expect(typeof data.line).toBe('string');
  const sal0 = ev(g, '__mgr.satisfaction'), stress0 = ev(g, '__mgr.stress');
  expect(ev(g, 'immVisitPraise(1).ok')).toBe(true);
  expect(ev(g, 'GAME.state.stores.list[0].health')).toBe(81);
  expect(ev(g, '__mgr.satisfaction')).toBe(Math.min(98, sal0 + 5));
  expect(ev(g, 'immVisitPraise(1).ok')).toBe(false); /* 冷却 */
  expect(ev(g, 'immVisitScold(1).ok')).toBe(true);
  expect(ev(g, '__mgr.satisfaction')).toBe(Math.min(98, sal0 + 5) - 4);
  expect(ev(g, '__mgr.stress')).toBe(Math.min(98, stress0 + 6));
  expect(ev(g, 'immStoreScolded(1, 214)')).toBe(true);
  expect(ev(g, 'immVisitRectify(1).ok')).toBe(true);
  expect(ev(g, 'GAME.state.stores.list[0].health')).toBe(80);
  expect(ev(g, `XTASK.some(t => t.name === '进店视察整改：天河城店')`)).toBe(true);
  ev(g, `XTASK.find(t => t.name === '进店视察整改：天河城店').pr = 100;`);
  expect(ev(g, 'immRectifySettle(214)')).toBe(1);
  expect(ev(g, 'GAME.state.stores.list[0].health')).toBe(83);
});

test('#4 返修：真实种子店长（8 人）表扬后店长记录数值真变，不再静默跳过', () => {
  /* 种子店长只在 portraits.js（pid 204–211）与门店 mgr 字段里，不在 203 人花名册；
   * 表扬/训话的落点是 GAME.state.immersion.mgrs[storeId]，视察读数以它为准。 */
  const mgrs = [
    ['行无疆·上海1店', '赵明轩'], ['行无疆·北京1店', '何丽娜'],
    ['行无疆·广州1店', '马俊杰'], ['行无疆·深圳1店', '朱晓燕'],
    ['行无疆·杭州1店', '胡文斌'], ['行无疆·上海2店', '郭雪梅'],
    ['行无疆·北京2店', '林志鹏'], ['行无疆·广州2店', '罗美玲'],
  ];
  for (const [storeName, mgrName] of mgrs) {
    ev(g, `immEnsure(); GAME.state.stores.list[0].name = '${storeName}'; GAME.state.stores.list[0].mgr = '${mgrName}'; GAME.state.immersion.praiseLog = {}; GAME.state.immersion.mgrs = {};`);
    const data = ev(g, 'immStoreVisit(1)');
    expect(data.mgrName).toBe(mgrName);
    expect(data.mgrSatisfaction).toBe(70); /* 新记录初值 */
    expect(data.mgrMood).toBe(70);
    expect(data.mgrStress).toBe(40);
    expect(ev(g, 'immVisitPraise(1).ok')).toBe(true);
    expect(ev(g, 'immStoreVisit(1).mgrSatisfaction')).toBe(75);
    expect(ev(g, 'immStoreVisit(1).mgrMood')).toBe(75);
    expect(ev(g, `immMgrRecord(1).name`)).toBe(mgrName);
    expect(ev(g, 'immVisitScold(1).ok')).toBe(true);
    expect(ev(g, 'immStoreVisit(1).mgrSatisfaction')).toBe(71);
    expect(ev(g, 'immStoreVisit(1).mgrStress')).toBe(46);
  }
  /* 既无店长记录、也无 mgr 的门店（序号超出店长册 pid 204–211）：不再静默返回 ok:true */
  ev(g, `immEnsure(); for (let k = 0; k < 8; k++) GAME.state.stores.list.push({ id: 90+k, name: '填充店' + k, city: '广州', health: 80 }); GAME.state.stores.list.push({ id: 99, name: '测试店', city: '广州', health: 80 }); GAME.state.immersion.praiseLog = {}; GAME.state.immersion.mgrs = {};`);
  const r = ev(g, 'immVisitPraise(99)');
  expect(r.ok).toBe(false);
  expect(r.reason).toMatch(/店长/);
  expect(ev(g, 'immVisitScold(99).ok')).toBe(false);
});

/* ================= #5 对手出招 ================= */
test('#5 对手：rivalStartPromo 成功后自动入队快讯（钩子）', () => {
  ev(g, `rivalState().stores.find(s => s.brandId === 'weixiansheng').promoUntil = 0;`);
  const rs = ev(g, `rivalStartPromo('weixiansheng')`);
  expect(rs).not.toBeNull();
  expect(findItem('rival', q => q.payload.kind === 'promo')).toBeTruthy();
});

test('#5 对手：跟降一档价档 1.0 → 0.9', () => {
  ev(g, `immRivalFlash({ kind: 'promo', brandId: 'weixiansheng', brandName: '味先生', storeId: 'rs-wei-kechun', anchorStoreId: 1, anchorStoreName: '天河城店' })`);
  const item = findItem('rival', q => q.payload.kind === 'promo');
  expect(ev(g, `rivalGetPriceFactor(GAME.state.stores.list[0])`)).toBe(1.0);
  const r = ev(g, `immChoose('${item.id}', 'follow')`);
  expect(r.ok).toBe(true);
  expect(r.to).toBe(0.9);
  expect(ev(g, `rivalGetPriceFactor(GAME.state.stores.list[0])`)).toBe(0.9);
});

test('#5 对手：做促销首日扣 ¥4,500，次日再扣，10 天后停', () => {
  ev(g, `immRivalFlash({ kind: 'promo', brandId: 'weixiansheng', brandName: '味先生', storeId: 'rs-wei-kechun', anchorStoreId: 1, anchorStoreName: '天河城店' })`);
  const item = findItem('rival', q => q.payload.kind === 'promo');
  ev(g, `immChoose('${item.id}', 'promo')`);
  expect(ev(g, 'GAME_CASH')).toBe(20000000 - 4500);
  expect(ev(g, 'immPromoActiveFor(1, 214)')).toBe(true);
  ev(g, 'immPromoBurnTick(215)');
  expect(ev(g, 'GAME_CASH')).toBe(20000000 - 9000);
  ev(g, 'immPromoBurnTick(224)');
  expect(ev(g, 'immPromoActiveFor(1, 224)')).toBe(false);
  expect(ev(g, 'GAME_CASH')).toBe(20000000 - 9000);
});

/* ================= #6 危机急报 ================= */
test('#6 危机：苗头入队（钩子），预防处置消解苗头', () => {
  ev(g, `crisisRaiseOmen('投诉发酵', { storeId: 1 })`);
  const item = findItem('crisis', q => q.payload.omenId);
  expect(item).toBeTruthy();
  expect(item.options.map(o => o.id)).toEqual(['prevent', 'clear', 'watch']);
  const r = ev(g, `immChoose('${item.id}', 'prevent')`);
  expect(r.ok).toBe(true);
  expect(ev(g, `crisisState().omens.find(o => o.id === '${item.payload.omenId}').resolved`)).toBe(true);
});

test('#6 危机：成案赔付 + 声明压回 1 级观察（质量 60 ≥ 30，组合达标）', () => {
  ev(g, 'GAME.mut.time.advanceDays(36)'); /* day 250：保护期外 */
  ev(g, `GAME.state.crisis = null; var _cs = crisisState(); _cs.graceUntil = 0; _cs._day = GAME.state.time.day;`);
  ev(g, `globalThis.__om = crisisRaiseOmen('投诉发酵', { storeId: 1 });`);
  ev(g, `globalThis.__c = crisisOpenCase(__om.id);`);
  expect(ev(g, '__c')).not.toBeNull();
  const item = findItem('crisis', q => q.payload.caseId);
  expect(item).toBeTruthy();
  const cash0 = ev(g, 'GAME_CASH');
  const r = ev(g, `immChoose('${item.id}', 'settle')`);
  expect(r.ok).toBe(true);
  expect(ev(g, 'GAME_CASH')).toBe(cash0 - 1000); /* 安抚 1 人 ¥1,000，声明 ¥0 */
  expect(ev(g, `crisisState().active.find(c => c.id === '${item.payload.caseId}').level`)).toBe(1);
});

/* v2.5 修复 · 监管案急报：发言人走法务合规中心（吴律师），选项无赔付，
 * 首选「跟主管部门沟通并报备整改」，声明 hint 为监管达标口径；周例会默认
 * 拍板选项跟事项实际选项走，不再默认 settle。 */
test('#6 危机：监管案急报——发言人法务总监，选项无赔付，沟通动作真实执行', () => {
  ev(g, 'GAME.mut.time.advanceDays(36)'); /* day 250：保护期外 */
  ev(g, `GAME.state.crisis = null; var _cs = crisisState(); _cs.graceUntil = 0; _cs._day = GAME.state.time.day;`);
  ev(g, `globalThis.__om = crisisRaiseOmen('监管', { storeId: 1, sub: '市监突击检查' });`);
  ev(g, `globalThis.__c = crisisOpenCase(__om.id);`);
  expect(ev(g, '__c')).not.toBeNull();
  const item = findItem('crisis', q => q.payload.caseId);
  expect(item).toBeTruthy();
  expect(item.speaker.name).toBe('吴律师');
  expect(item.speaker.from).toBe('法务合规中心');
  expect(item.options.map(o => o.id)).toEqual(['regulatorComm', 'statement', 'investigate']);
  expect(item.options.map(o => o.label).join('|')).not.toContain('赔付');
  expect(item.options[1].hint).toBe('不花钱，但还得跟主管部门沟通并报备整改');
  expect(ev(g, `_immDefaultOption({ kind: 'crisis', payload: { kind: '监管' }, options: [{ id: 'regulatorComm' }, { id: 'statement' }] })`)).toBe('regulatorComm');
  expect(ev(g, `_immDefaultOption({ kind: 'crisis', payload: { kind: '投诉发酵' }, options: [{ id: 'settle' }, { id: 'statement' }] })`)).toBe('settle');
  const r = ev(g, `immChoose('${item.id}', 'regulatorComm')`);
  expect(r.ok).toBe(true);
  expect(ev(g, `crisisState().active.find(c => c.id === '${item.payload.caseId}').actions.some(a => a.actId === 'regulatorComm')`)).toBe(true);
});

test('#6 危机：监管案急报——只发声明后不再提赔付', () => {
  ev(g, 'GAME.mut.time.advanceDays(36)'); /* day 250：保护期外 */
  ev(g, `GAME.state.crisis = null; var _cs = crisisState(); _cs.graceUntil = 0; _cs._day = GAME.state.time.day;`);
  ev(g, `globalThis.__om = crisisRaiseOmen('监管', { storeId: 1, sub: '消防检查' });`);
  ev(g, `globalThis.__c = crisisOpenCase(__om.id);`);
  expect(ev(g, '__c')).not.toBeNull();
  const item = findItem('crisis', q => q.payload.caseId);
  expect(item).toBeTruthy();
  const r = ev(g, `immChoose('${item.id}', 'statement')`);
  expect(r.ok).toBe(true);
  expect(r.note).toBe('声明已发，还得跟主管部门沟通并报备整改');
  expect(r.note).not.toContain('赔付');
});

/* v2.5 修复 · 批次污染案急报：选项无赔付，首选「把有问题的那批货封存起来」，
 * 声明 hint 为封存口径；发言人仍为品控总监周敏（食安案）；封存动作走厨房
 * 写口，LOT-A 与 PROC-P 级联封存。 */
test('#6 危机：批次污染案急报——选项无赔付，封存动作真实执行且级联', () => {
  runInContext(fs.readFileSync(path.join(SB, 'geobase.js'), 'utf8'), g, { filename: 'geobase.js' });
  runInContext(fs.readFileSync(path.join(SB, 'kitchen/kitchen.js'), 'utf8'), g, { filename: 'kitchen/kitchen.js' });
  ev(g, 'GAME.mut.time.advanceDays(36)'); /* day 250：保护期外 */
  ev(g, `GAME.state.crisis = null; var _cs = crisisState(); _cs.graceUntil = 0; _cs._day = GAME.state.time.day;`);
  ev(g, `kitchenState().batches.push(
    { id: 'LOT-20261203-顺德01-001', kind: 'LOT', ingredient: '五花肉（冷鲜）', supplier: '顺德食材供应', qty: 100, leftQty: 100, day: 250, qa: '不合格', expiresDay: 280, status: '正常', storeId: null },
    { id: 'PROC-20261203-K1-001', kind: 'PROC', lots: ['LOT-20261203-顺德01-001'], sku: 'semi-pork', qty: 50, leftQty: 50, day: 250, expiresDay: 253, status: '正常', deliveries: [{ storeId: 1, qty: 20, day: 250 }, { storeId: 2, qty: 15, day: 250 }] }
  );`);
  ev(g, `globalThis.__om = crisisRaiseOmen('食安', { storeId: 1, sub: '批次污染', sourceRef: 'LOT-20261203-顺德01-001' });`);
  ev(g, `globalThis.__c = crisisOpenCase(__om.id);`);
  expect(ev(g, '__c')).not.toBeNull();
  const item = findItem('crisis', q => q.payload.caseId);
  expect(item).toBeTruthy();
  expect(item.speaker.name).toBe('周敏');
  expect(item.speaker.from).toBe('质量安全中心');
  expect(item.options.map(o => o.id)).toEqual(['batchSeal', 'statement', 'investigate']);
  expect(item.options.map(o => o.label).join('|')).not.toContain('赔付');
  expect(item.options[1].hint).toBe('不花钱，但还得把那批货封存起来，或做个第三方检测');
  const r = ev(g, `immChoose('${item.id}', 'batchSeal')`);
  expect(r.ok).toBe(true);
  expect(ev(g, `kitchenBatchById('LOT-20261203-顺德01-001').status`)).toBe('封存');
  expect(ev(g, `kitchenBatchById('PROC-20261203-K1-001').status`)).toBe('封存');
  expect(ev(g, `crisisState().active.find(c => c.id === '${item.payload.caseId}').batchSealed`)).toBe(true);
});

/* ================= #8 员工找老板 ================= */
test('#8 找老板：求谈加薪进薪档，满意度 +10', () => {
  ev(g, `globalThis.__e = EMP[10]; __e.satisfaction = 40; __e.stress = 60;`);
  ev(g, 'immTalkScan(214)');
  const item = findItem('talk', q => q.payload.sub === 'leave');
  expect(item).toBeTruthy();
  const sal0 = ev(g, '__e.salary');
  const r = ev(g, `immChoose('${item.id}', 'raise')`);
  expect(r.ok).toBe(true);
  expect(ev(g, '__e.salary')).toBeGreaterThan(sal0);
  expect(ev(g, '__e.satisfaction')).toBe(50);
});

test('#8 找老板：连续两日第一邀功，奖金真扣 ¥2,000', () => {
  ev(g, `globalThis.__top = EMP.slice().sort((a, b) => b.perf - a.perf)[0];`);
  expect(ev(g, '__top.perf')).toBeGreaterThanOrEqual(85);
  ev(g, 'immTalkScan(214)');
  expect(findItem('talk', q => q.payload.sub === 'top')).toBeFalsy(); /* 第 1 天不弹 */
  ev(g, 'GAME.mut.time.advanceDays(1)');
  ev(g, 'immTalkScan(215)');
  const item = findItem('talk', q => q.payload.sub === 'top');
  expect(item).toBeTruthy();
  const sal = ev(g, '__top.satisfaction');
  ev(g, `immChoose('${item.id}', 'bonus')`);
  expect(ev(g, 'GAME_CASH')).toBe(20000000 - 2000);
  expect(ev(g, '__top.satisfaction')).toBe(Math.min(98, sal + 8));
});

test('#8 找老板：三次只口头表扬，第三次满意度 -5（画饼的代价）', () => {
  ev(g, `globalThis.__e = EMP[10]; __e.satisfaction = 70;`);
  for (let k = 1; k <= 3; k++) {
    ev(g, `immEnqueue({ kind: 'talk', title: '邀功', sourceKey: 'tk-top-${k}', payload: { sub: 'top', empId: __e.id }, options: [{ id: 'bonus', label: '奖金' }, { id: 'praise', label: '口头表扬' }] })`);
    const item = findItem('talk', q => q.sourceKey === 'tk-top-' + k);
    ev(g, `immChoose('${item.id}', 'praise')`);
  }
  expect(ev(g, '__e.satisfaction')).toBe(71); /* 70+3+3-5 */
});

test('#8 找老板：老员工调岗真换部门', () => {
  ev(g, `globalThis.__e = EMP[20]; __e.yrs = 6; __e.satisfaction = 50; __e.stress = 30;`);
  ev(g, 'immTalkScan(214)');
  const item = findItem('talk', q => q.payload.sub === 'transfer');
  expect(item).toBeTruthy();
  const oldDept = ev(g, '__e.dept');
  const r = ev(g, `immChoose('${item.id}', 'transfer')`);
  expect(r.ok).toBe(true);
  expect(ev(g, '__e.dept')).not.toBe(oldDept);
});

/* ================= #9 配送异常 ================= */
function placeDispatchedOrder() {
  ev(g, `globalThis.__o = GAME.mut.delivery.placeOrder({ storeId: 1, type: 'delivery', amount: 40, distKm: 2 });`);
  ev(g, 'deliveryTick(15)'); /* 累计 15 分钟 → dispatched（5 分钟仍在 cooking） */
  expect(ev(g, '__o.state')).toBe('dispatched');
  return ev(g, '__o.id');
}
test('#9 配送：迟到异常自动入队（钩子），改派真换骑手', () => {
  const id = placeDispatchedOrder();
  const rider0 = ev(g, '__o.riderId');
  expect(ev(g, `_delivAnomaly(delivOrderById('${id}'), 'rider_late') /* v2.81 手动口只认超时，内部异常走内部路 */`)).toBe(true);
  const item = findItem('delivery', q => q.payload.orderId === id);
  expect(item).toBeTruthy();
  const r = ev(g, `immChoose('${item.id}', 'reassign')`);
  expect(r.ok).toBe(true);
  expect(ev(g, '__o.riderId')).not.toBe(rider0);
});
test('#9 配送：补偿 ¥10 进签收结算（cost.compensation +10）', () => {
  const id = placeDispatchedOrder();
  ev(g, `_delivAnomaly(delivOrderById('${id}'), 'rider_late') /* v2.81 手动口只认超时，内部异常走内部路 */`);
  const item = findItem('delivery', q => q.payload.orderId === id);
  const r = ev(g, `immChoose('${item.id}', 'compensate')`);
  expect(r.ok).toBe(true);
  expect(ev(g, '__o.cost.compensation')).toBe(10);
  expect(ev(g, `__o.anomaly.handled`)).toBe('已补偿顾客 ¥10');
});

test('#9 返修：入队后源订单消失，immShowNext/immChoose 自动结案丢弃，不返回 ok:false', () => {
  /* 场景 A：出队时复核——订单已签收/清理，immShowNext 直接跳过，进 doneLog 记 expired */
  const idA = placeDispatchedOrder();
  ev(g, `_delivAnomaly(delivOrderById('${idA}'), 'rider_late') /* v2.81 手动口只认超时，内部异常走内部路 */`);
  const itemA = findItem('delivery', q => q.payload.orderId === idA);
  expect(itemA).toBeTruthy();
  expect(ev(g, `immQueueList().map(q => q.kind)`)).toContain('delivery');
  ev(g, `delivState().orders.splice(delivState().orders.findIndex(o => o.id === '${idA}'), 1);`); /* 模拟签收后订单表清理 */
  expect(ev(g, 'immShowNext()')).toBeNull();
  expect(ev(g, 'immQueueList().length')).toBe(0);
  expect(ev(g, `GAME.state.immersion.doneLog[0].id`)).toBe(itemA.id);
  expect(ev(g, `GAME.state.immersion.doneLog[0].result`)).toBe('expired');
  /* 场景 B：点选项时复核——直接 immChoose 也不报“找不到这单”，弹窗能关掉 */
  const idB = placeDispatchedOrder();
  ev(g, `_delivAnomaly(delivOrderById('${idB}'), 'rider_late') /* v2.81 手动口只认超时，内部异常走内部路 */`);
  const itemB = findItem('delivery', q => q.payload.orderId === idB);
  expect(itemB).toBeTruthy();
  ev(g, `delivState().orders.splice(delivState().orders.findIndex(o => o.id === '${idB}'), 1);`);
  const r = ev(g, `immChoose('${itemB.id}', 'reassign')`);
  expect(r.ok).toBe(true);
  expect(r.stale).toBe(true);
  expect(ev(g, 'immQueueList().length')).toBe(0);
  expect(ev(g, `GAME.state.immersion.doneLog[0].id`)).toBe(itemB.id);
  expect(ev(g, `GAME.state.immersion.doneLog[0].result`)).toBe('expired');
});

/* ================= #10 供应商谈价 ================= */
test('#10 供应商：指数 110 时采购单按 1.1 倍结算（组长拍板 1，真落点）', () => {
  ev(g, `GAME.state.immersion = null; immEnsure(); GAME.state.immersion.supplier.index['肉类'] = 110;`);
  expect(ev(g, `immPriceFor('肉类')`)).toBe(1.1);
  ev(g, `globalThis.__a = newAppr('采购申请', '供应链中心', '测试人', 28600, '测试采购', '测试');`);
  expect(approveAll(ev(g, '__a.id'))).toBe('已批准');
  ev(g, 'execAppr(__a.id)');
  expect(ev(g, `BIZ.pos[0][3]`)).toBe(31460); /* 28600 × 1.1 */
  expect(ev(g, 'GAME_CASH')).toBe(20000000 - 31460);
});
test('#10 供应商：接受新价锁定 30 天，指数变了结算价也不变', () => {
  ev(g, `immSupplierTalk('肉类')`);
  const item = findItem('supplier', q => q.payload.cat === '肉类');
  expect(item).toBeTruthy();
  ev(g, `immChoose('${item.id}', 'accept')`);
  expect(ev(g, `immPriceFor('肉类')`)).toBe(1);
  ev(g, `GAME.state.immersion.supplier.index['肉类'] = 108;`);
  expect(ev(g, `immPriceFor('肉类')`)).toBe(1); /* 锁价期内不受指数走动影响 */
});
test('#10 供应商：压价按确定性随机 60% 成功/失败，两路都有真实后果', () => {
  ev(g, `immSupplierTalk('肉类')`);
  const item = findItem('supplier', q => q.payload.cat === '肉类');
  const day = ev(g, 'GAME.state.time.day');
  const hash = ev(g, `_immHash('肉类')`);
  const win = ((day * 7 + hash) % 10) < 6;
  const r = ev(g, `immChoose('${item.id}', 'press')`);
  expect(r.ok).toBe(true);
  if (win) {
    expect(ev(g, `GAME.state.immersion.supplier.lock['肉类']`)).toBeTruthy();
    expect(ev(g, `GAME.state.immersion.supplier.index['肉类']`)).toBe(97);
  } else {
    expect(ev(g, `GAME.state.immersion.supplier.strain['肉类']`)).toBeTruthy();
    expect(ev(g, `immSupplierTalk('肉类')`)).toBeNull(); /* 7 天内无谈价入口 */
  }
});
test('#10 供应商：换备选贵 2%、准时率重置 95%、30 天内不再谈价', () => {
  ev(g, `immSupplierTalk('肉类')`);
  const item = findItem('supplier', q => q.payload.cat === '肉类');
  ev(g, `immChoose('${item.id}', 'alt')`);
  expect(ev(g, `GAME.state.immersion.supplier.index['肉类']`)).toBe(102);
  expect(ev(g, `GAME.state.immersion.supplier.onTime.on`)).toBe(95);
  expect(ev(g, `immSupplierTalk('肉类')`)).toBeNull();
});
test('#10 供应商：指数日游走记 hist，钳制在 85–115', () => {
  ev(g, 'immSupplierScan(215)');
  const idx = ev(g, `GAME.state.immersion.supplier.index['肉类']`);
  expect(idx).toBeGreaterThanOrEqual(85);
  expect(idx).toBeLessThanOrEqual(115);
  expect(ev(g, `GAME.state.immersion.supplier.hist['肉类'].length`)).toBe(1);
});

/* ================= #11 顾客投诉信 ================= */
test('#11 投诉信：重大客诉弹信，普通差评不弹', () => {
  ev(g, `custAddComplaint(1, 'office', '1星差评', 214)`);
  expect(findItem('complaint', q => true)).toBeTruthy();
  const n0 = ev(g, 'immQueueList().length');
  ev(g, `custAddComplaint(1, 'office', '差评', 214)`);
  expect(ev(g, 'immQueueList().length')).toBe(n0); /* 普通差评不弹信 */
});
test('#11 投诉信：补券 ¥20 真扣钱且 replied 回补进 pending；退款退实额', () => {
  ev(g, `custAddComplaint(1, 'office', '1星差评', 214)`);
  const item = findItem('complaint', q => true);
  const pend0 = ev(g, 'custState().pending.length');
  ev(g, `immChoose('${item.id}', 'coupon', { amt: 20 })`);
  expect(ev(g, 'GAME_CASH')).toBe(20000000 - 20);
  expect(ev(g, `custState().complaints.find(c => c.id === '${item.payload.complaintId}').handled`)).toBe(true);
  expect(ev(g, 'custState().pending.length')).toBeGreaterThan(pend0); /* replied 行回补 */
  ev(g, 'GAME.mut.time.advanceDays(1)'); /* 每店每天最多 1 封，到第 215 天再弹一封 */
  ev(g, `custAddComplaint(1, 'student', '1星差评', 215)`);
  /* 第二封信由 custAddComplaint 的钩子自动入队，不再显式调 immComplaintLetter（会命中去重返回 null） */
  const c2id = ev(g, `custState().complaints.find(c => c.kind === '1星差评' && !c.handled).id`);
  const item2 = findItem('complaint', q => q.payload.complaintId === c2id);
  expect(item2).toBeTruthy();
  ev(g, `immChoose('${item2.id}', 'refund')`);
  expect(ev(g, 'GAME_CASH')).toBe(20000000 - 20 - 33); /* 无订单引用按客单价 ¥33 */
});

/* ================= #12 执行付款 ================= */
test('#12 付款：¥5 万以上大单批准后即时请款；全部付款逐笔扣款', () => {
  ev(g, `globalThis.__a = newAppr('采购申请', '供应链中心', '测试人', 60000, '大额采购', '测试');`);
  expect(approveAll(ev(g, '__a.id'))).toBe('已批准');
  const item = findItem('pay', q => q.payload.apprIds.includes(60) || q.payload.apprIds[0] === ev(g, '__a.id'));
  expect(item).toBeTruthy(); /* apprAct 钩子即时请款 */
  const r = ev(g, `immChoose('${item.id}', 'payAll')`);
  expect(r.ok).toBe(true);
  expect(ev(g, `APPR.find(a => a.id === ${ev(g, '__a.id')}).status`)).toBe('已付款');
  expect(ev(g, 'GAME_CASH')).toBe(20000000 - 60000);
});
test('#12 付款：17:00 汇总小额单，逐笔付、现金不足停在当笔', () => {
  ev(g, `globalThis.__a = newAppr('采购申请', '供应链中心', '测试人', 28600, '测试采购', '测试');`);
  expect(approveAll(ev(g, '__a.id'))).toBe('已批准');
  const item = ev(g, 'immPayRequest()');
  expect(item).not.toBeNull();
  expect(ev(g, `immPayOne(${ev(g, '__a.id')}).ok`)).toBe(true);
  expect(ev(g, 'GAME_CASH')).toBe(20000000 - 28600);
  /* 现金不足：再批一单 100 万，全部付款停在当笔不双扣 */
  ev(g, `GAME_CASH = 100; globalThis.__b = newAppr('采购申请', '供应链中心', '测试人', 1000000, '超大采购', '测试');`);
  expect(approveAll(ev(g, '__b.id'))).toBe('已批准');
  const r2 = ev(g, 'immPayAll()');
  expect(r2.paid).toEqual([]);
  expect(r2.stopped).toBe(ev(g, '__b.id'));
  expect(ev(g, 'GAME_CASH')).toBe(100);
});

/* ================= #13 发薪日仪式 ================= */
test('#13 发薪：先出单据签字后才扣款，签字前现金不动', () => {
  expect(ev(g, 'immPayrollHold(214)')).toBe(true);
  expect(ev(g, `SIM.payroll.slips.find(s => s.status === '待发')`)).toBeTruthy();
  expect(ev(g, 'GAME_CASH')).toBe(20000000);
  expect(findItem('payroll', q => true)).toBeTruthy();
  const r = ev(g, 'immPayrollSign()');
  expect(r.ok).toBe(true);
  expect(ev(g, 'GAME_CASH')).toBeLessThan(20000000);
  expect(ev(g, `SIM.payroll.slips.find(s => s.status === '已发')`)).toBeTruthy();
  expect(ev(g, `SIM.payroll.slips.filter(s => s.status === '待发').length`)).toBe(0); /* 一月只有一张单 */
});
test('#13 发薪：仪式关闭恢复旧流程（守卫放行）', () => {
  ev(g, `GAME.state.immersion = null; immEnsure(); GAME.state.immersion.payrollCeremony = false;`);
  expect(ev(g, 'immPayrollHold(214)')).toBe(false);
});
test('#13 发薪：「先不发」不结案，17:00 提醒一次', () => {
  ev(g, 'immPayrollHold(214)');
  const item = findItem('payroll', q => true);
  const r = ev(g, `immChoose('${item.id}', 'later')`);
  expect(r.deferred).toBe(true);
  expect(ev(g, `immQueueList().find(q => q.kind === 'payroll').status`)).toBe('snoozed');
  expect(ev(g, 'immPayrollRemind()')).toBe(true);
  expect(ev(g, `LIFE.feed[0].text`)).toMatch(/发薪单据还在等您签字/);
});

/* ================= #14 对手与媒体来信 ================= */
test('#14 来信：对手回信关系 +10，下次促销概率 ×0.8', () => {
  ev(g, `immLetter('rival', 'weixiansheng')`);
  const item = findItem('letter', q => q.payload.sub === 'rival');
  expect(item).toBeTruthy();
  ev(g, `immChoose('${item.id}', 'reply')`);
  expect(ev(g, `GAME.state.immersion.rivalRapport['weixiansheng']`)).toBe(10);
  expect(ev(g, `immRivalPromoChanceFactor('weixiansheng')`)).toBe(0.8);
});
test('#14 来信：快讯还在队里时不升级为来信（7 天内不双弹）', () => {
  /* rivalStoreId 须为真实对手门店 id，否则 _immValidate 丢弃快讯 */
  ev(g, `immRivalFlash({ kind: 'open', brandId: 'weixiansheng', brandName: '味先生', storeId: 'rs-wei-kechun', anchorStoreId: 1, anchorStoreName: '天河城店' })`);
  expect(findItem('rival', q => q.payload.brandId === 'weixiansheng')).toBeTruthy();
  expect(ev(g, `immLetter('rival', 'weixiansheng')`)).toBeNull();
});
test('#14 来信：接受采访只回补口碑（replied 行一半），不碰资本账户', () => {
  ev(g, `immLetter('press')`);
  const item = findItem('letter', q => q.payload.sub === 'press');
  expect(item).toBeTruthy();
  const pend0 = ev(g, 'custState().pending.length');
  const r = ev(g, `immChoose('${item.id}', 'accept')`);
  expect(r.ok).toBe(true);
  expect(ev(g, 'custState().pending.length')).toBe(pend0 + 4); /* 1 家店 × 4 客层 */
  expect(ev(g, 'GAME.state.capital')).toBeNull(); /* 公司未上市，无自家股价可动（组长拍板 3） */
});
test('#14 来信：连拒 3 次后 30 天不再来约', () => {
  for (let k = 0; k < 3; k++) {
    if (k > 0) ev(g, 'GAME.mut.time.advanceDays(7)');
    ev(g, `immLetter('press')`);
    const item = findItem('letter', q => q.payload.sub === 'press');
    expect(item).toBeTruthy();
    ev(g, `immChoose('${item.id}', 'decline')`);
  }
  expect(ev(g, 'GAME.state.immersion.pressCooldownUntil')).toBeGreaterThan(0);
  expect(ev(g, `immLetter('press')`)).toBeNull();
});

/* ================= #15 周例会 ================= */
test('#15 周例会：周一开会议程来自真实队列，拍板结果一致，纪要进督办', () => {
  ev(g, 'GAME.mut.time.advanceDays(4)'); /* 214 周四 → 218 周一 */
  ev(g, `SIM.day = 218;`);
  ev(g, `immRivalFlash({ kind: 'open', brandId: 'weixiansheng', brandName: '味先生', storeId: 'rs-wei-kechun', anchorStoreId: 1, anchorStoreName: '天河城店' })`);
  expect(ev(g, 'immWeeklyMeetingDue(218)')).toBe('weekly');
  const meet = ev(g, 'immWeeklyMeeting()');
  expect(meet).not.toBeNull();
  expect(meet.payload.agenda.length).toBeGreaterThanOrEqual(1);
  expect(meet.payload.agenda[0].itemId).toBe(ev(g, `immQueueList().find(q => q.kind === 'rival').id`));
  const r = ev(g, `immMeetingDecide('${meet.id}', 0)`);
  expect(r.ok).toBe(true); /* 默认拍板 = 去看看（goto），与单事项处理一致 */
  expect(ev(g, `immQueueList().find(q => q.kind === 'rival')`)).toBeUndefined();
  const close = ev(g, `immMeetingClose('${meet.id}', true)`);
  expect(close.ok).toBe(true);
  expect(close.decided).toBe(1);
  expect(ev(g, `XMEET[0].name`)).toMatch(/周例会/);
  expect(ev(g, `XTASK.some(t => t.name.indexOf('周例会纪要：') === 0)`)).toBe(true);
  expect(ev(g, 'immWeeklyMeeting()')).toBeNull(); /* 本周只开一次 */
});

/* ================= 属性测试（fast-check） ================= */
test('属性：队列不丢事项——入队 N 件，全部处理完 doneLog 恰好 N 件', () => {
  fc.assert(fc.property(
    fc.uniqueArray(fc.integer({ min: 1, max: 100000 }), { minLength: 1, maxLength: 12 }),
    (keys) => {
      const gg = createGame();
      for (const f of FILES) runInContext(fs.readFileSync(path.join(SB, f), 'utf8'), gg, { filename: f });
      ev(gg, 'seedTalent()');
      for (const k of keys) ev(gg, `immEnqueue({ kind: 'ask', title: 't${k}', sourceKey: 'fc-${k}', payload: { sub: 'watch' }, options: [{ id: 'watch', label: '盯着' }] })`);
      if (ev(gg, 'immQueueList().length') !== keys.length) return false;
      let guard = 0;
      while (ev(gg, 'immShowNext()') && guard++ < 50) ev(gg, `immCloseCurrent('watch')`);
      return ev(gg, 'GAME.state.immersion.doneLog.length') === keys.length
        && ev(gg, 'immQueueList().length') === 0;
    },
  ), { numRuns: 20 });
});

test('属性：声望随现金单调不减，且恒在 0–100 内', () => {
  fc.assert(fc.property(
    fc.array(fc.integer({ min: 0, max: 100000000 }), { minLength: 3, maxLength: 6 }),
    (cashList) => {
      const gg = createGame();
      for (const f of FILES) runInContext(fs.readFileSync(path.join(SB, f), 'utf8'), gg, { filename: f });
      ev(gg, 'seedTalent()'); ev(gg, 'enrichEMP()'); ev(gg, 'SIM.reset()'); ev(gg, 'SIM.bind()');
      const sorted = [...cashList].sort((a, b) => a - b);
      let prev = -1;
      for (const c of sorted) {
        ev(gg, 'GAME_CASH = ' + c);
        const v = ev(gg, 'immPrestige(true).value');
        if (v < 0 || v > 100 || v < prev) return false;
        prev = v;
      }
      return true;
    },
  ), { numRuns: 20 });
});

/* ================= v1.6 复测返修：选项 id 一致性（防再犯） =================
 * Bug 1/2 根因：immersion-ui.js 硬编码的按钮 id（晨报 'ack'、投诉信 'ignore'）
 * 与逻辑层入队选项 id（'ok' / 'wait'）漂移，immChoose 校验后拒收，按钮点下去没反应。
 * 本节用真实入队事项的 options 作准绳，断言 UI 渲染出的每个按钮 id 都在准绳内；
 * 其余 kind（ask/rival/crisis/talk/delivery/supplier/letter）渲染时直接透传
 * item.options，天然一致，本测试一并覆盖。 */

/* 把 immersion-ui.js 载入同一 vm，并截获两个壳：只记录渲染出的选项 id，不碰 DOM。 */
function loadImmUI(ctx) {
  runInContext(fs.readFileSync(path.join(SB, 'immersion-ui.js'), 'utf8'), ctx, { filename: 'immersion-ui.js' });
  runInContext(`globalThis.__uiOpts = [];
    globalThis.__dummyHost = { querySelectorAll: () => [], querySelector: () => null, addEventListener() {}, innerHTML: '' };
    immShell = function (o) { globalThis.__uiOpts.push({ kind: (o.item && o.item.kind) || '', ids: (o.options || []).map(function (x) { return x.id; }) }); return globalThis.__dummyHost; };
    immLetterShell = function (o) { globalThis.__uiOpts.push({ kind: (o.item && o.item.kind) || '', ids: (o.options || []).map(function (x) { return x.id; }) }); return globalThis.__dummyHost; };`, ctx);
}

test('防再犯 Bug1+2：UI 渲染出的每个按钮 id 都在逻辑层入队选项内', () => {
  loadImmUI(g);
  /* 逻辑层真实入队，逐 kind 取准绳 */
  ev(g, 'immMorningBrief(214)');
  const morning = findItem('morning', q => true);
  ev(g, `custAddComplaint(1, 'office', '1星差评', 214)`);
  const complaint = findItem('complaint', q => true);
  ev(g, `globalThis.__a = newAppr('采购申请', '供应链中心', '测试人', 60000, '大额采购', '测试');`);
  expect(approveAll(ev(g, '__a.id'))).toBe('已批准');
  const pay = findItem('pay', q => true);
  expect(ev(g, 'immPayrollHold(214)')).toBe(true);
  const payroll = findItem('payroll', q => true);
  ev(g, 'GAME.mut.time.advanceDays(4)'); /* 214 周四 → 218 周一 */
  ev(g, 'SIM.day = 218;');
  ev(g, `immRivalFlash({ kind: 'open', brandId: 'weixiansheng', brandName: '味先生', storeId: 'rs-wei-kechun', anchorStoreId: 1, anchorStoreName: '天河城店' })`);
  const meet = ev(g, 'immWeeklyMeeting()');
  /* 透传类 kind：直接用逻辑层选项入队，渲染应原样透传 */
  ev(g, `immEnqueue({ kind: 'ask', title: '请示', sourceKey: 't-ask', payload: { sub: 'watch' }, options: [{ id: 'watch', label: '盯着' }] })`);
  const ask = findItem('ask', q => true);
  const items = [morning, complaint, pay, payroll, meet, ask];
  for (const it of items) expect(it).toBeTruthy();
  const logicIds = {};
  for (const it of items) logicIds[it.kind] = it.options.map(o => o.id);
  /* 逐项渲染，记录 UI 按钮 id */
  ev(g, 'globalThis.__uiOpts = []');
  for (const it of items) ev(g, `immRenderItem(immQueueList().find(q => q.id === '${it.id}'))`);
  const rendered = ev(g, 'globalThis.__uiOpts');
  expect(rendered.length).toBe(items.length);
  for (const r of rendered) {
    expect(r.ids.length).toBeGreaterThan(0);
    for (const id of r.ids) expect(logicIds[r.kind]).toContain(id);
  }
  /* 点名两处曾漂移的 id：晨报必须是 ok、投诉信必须是 wait */
  expect(rendered.find(r => r.kind === 'morning').ids).toContain('ok');
  expect(rendered.find(r => r.kind === 'morning').ids).not.toContain('ack');
  expect(rendered.find(r => r.kind === 'complaint').ids).toContain('wait');
  expect(rendered.find(r => r.kind === 'complaint').ids).not.toContain('ignore');
});

test('防再犯 Bug1：晨报「知道了」走逻辑层 ok，immChoose 返回 ok 并进 doneLog', () => {
  ev(g, 'immMorningBrief(214)');
  const item = findItem('morning', q => true);
  expect(item.options.map(o => o.id)).toContain('ok');
  const r = ev(g, `immChoose('${item.id}', 'ok')`);
  expect(r.ok).toBe(true);
  expect(ev(g, `GAME.state.immersion.doneLog.find(d => d.id === '${item.id}')`)).toBeTruthy();
});

test('防再犯 Bug2：投诉信「先晾着」走逻辑层 wait，不扣钱、不标记已处理、进 doneLog', () => {
  ev(g, `custAddComplaint(1, 'office', '1星差评', 214)`);
  const item = findItem('complaint', q => true);
  expect(item.options.map(o => o.id)).toEqual(['coupon', 'refund', 'wait']);
  const r = ev(g, `immChoose('${item.id}', 'wait')`);
  expect(r.ok).toBe(true);
  expect(ev(g, 'GAME_CASH')).toBe(20000000);
  expect(ev(g, `custState().complaints.find(c => c.id === '${item.payload.complaintId}').handled`)).toBe(false);
  expect(ev(g, `GAME.state.immersion.doneLog.find(d => d.id === '${item.id}')`)).toBeTruthy();
});

/* ================= #12 大单即时请款：阈值边界 =================
 * apprAct 联合路径已有既有测试「#12 付款：¥5 万以上大单批准后即时请款」覆盖
 * （sandbox 内 appr.js + immersion.js 联合跑）；本例补 immPayEnqueueIfBig 本身的
 * 阈值边界：< ¥50,000 与未批准不入队，= ¥50,000 入队。成品 twin.html 里的调用点
 * 缺失是拼接漂移（appr.js 不在 build-twin.mjs 清单内），须集成组手工同步后在
 * 浏览器里复核，见回执。 */
test('#12 付款：immPayEnqueueIfBig 只对 ≥¥50,000 已批准单即时请款', () => {
  /* 用真审批单：直接置「已批准」不走 apprAct，免得钩子先入队；假 id 会被
   * _immValidate（#9 源对象复核）拦下，那是另一层防线，不测在这里 */
  ev(g, `globalThis.__s = newAppr('采购申请', '供应链中心', '测试人', 49999, '小单', '测试');
    globalThis.__b = newAppr('采购申请', '供应链中心', '测试人', 50000, '临界单', '测试');
    globalThis.__u = newAppr('采购申请', '供应链中心', '测试人', 90000, '未批单', '测试');
    __s.status = '已批准'; __b.status = '已批准';`);
  expect(ev(g, 'immPayEnqueueIfBig(__s)')).toBeNull();
  expect(ev(g, 'immPayEnqueueIfBig(__u)')).toBeNull();
  const it = ev(g, 'immPayEnqueueIfBig(__b)');
  expect(it).not.toBeNull();
  expect(it.kind).toBe('pay');
  expect(ev(g, `immQueueList().find(q => q.payload && q.payload.apprIds && q.payload.apprIds[0] === __b.id)`)).toBeTruthy();
});

/* ================= RUN-10：晨间重复代码——晨报只由日界递一次 =================
 * 重复段定位：两处 immMorningBrief(day) 触发——
 * ① immersion.js:2149 immDayBoundary(day)（sim.js _onDayBoundary 调，日界总入口）；
 * ② immersion-ui.js:894 immPump()（1.5 秒轮询，换天时补调）。
 * 留 ①（结构更完整：结算后才有昨日营收读数，且是 sim 日界十步之一；被 sim.js 引用）、
 * 删 ②。删 ② 的直接风险是旧代码下这条回归路径：晨报经渲染抛错结案
 * （immCloseCurrent('render-error')，不走 _immExecute，lastMorningDay 不置位）
 * 后读档重载，泵的 _immPumpMorningDay 已重置，会再递一份晨报、EVLOG 再记一笔。
 * 以下三例分别断言：日界+泵轮询只递一份且不碰钱/账；旁路结案+界面重载后泵不补递；
 * 跨天日界各递一份、不叠加。 */
function _run10ActiveMornings() {
  return ev(g, `immQueueList().filter(q => q.kind === 'morning').length`);
}
function _run10MorningIds() {
  return ev(g, `immQueueList().filter(q => q.kind === 'morning').map(q => q.id)`);
}
function _run10EvlogLen() { return ev(g, 'GAME.state.evlog.length'); }
function _run10Cash() { return ev(g, 'GAME_CASH'); }

test('RUN-10：日界递晨报后泵轮询两次——仍恰好一份晨报，现金与 EVLOG 不动', () => {
  loadImmUI(g);
  ev(g, 'immDayBoundary(214)');
  expect(_run10ActiveMornings()).toBe(1);
  const ids0 = _run10MorningIds();
  const cash0 = _run10Cash();
  const evlog0 = _run10EvlogLen();
  ev(g, 'immPump()'); ev(g, 'immPump()');
  expect(_run10ActiveMornings()).toBe(1);
  expect(_run10MorningIds()).toEqual(ids0); /* 同一份，没被替换或追加 */
  expect(_run10Cash()).toBe(cash0);
  expect(_run10EvlogLen()).toBe(evlog0); /* 无第二笔 immersion.enqueue 记账 */
});

test('RUN-10：晨报旁路结案（渲染抛错，不置 lastMorningDay）+ 界面层重载后——泵不补递第二份', () => {
  loadImmUI(g);
  ev(g, 'immDayBoundary(214)');
  expect(_run10ActiveMornings()).toBe(1);
  /* 把晨报置为当前项后走渲染抛错结案：绕过 _immExecute，lastMorningDay 保持 -1 */
  ev(g, `globalThis.__m = immQueueList().find(q => q.kind === 'morning'); __m.status = 'showing'; GAME.state.immersion.current = __m.id;`);
  ev(g, `immCloseCurrent('render-error')`);
  expect(ev(g, `GAME.state.immersion.queue.find(q => q.id === __m.id).status`)).toBe('done');
  expect(ev(g, 'GAME.state.immersion.lastMorningDay')).toBe(-1);
  expect(_run10ActiveMornings()).toBe(0);
  const cash0 = _run10Cash();
  const evlog0 = _run10EvlogLen();
  loadImmUI(g); /* 模拟读档重载：界面层重跑，泵状态重置 */
  ev(g, 'immPump()'); ev(g, 'immPump()');
  expect(_run10ActiveMornings()).toBe(0); /* 旧代码此处会再递一份 */
  expect(_run10Cash()).toBe(cash0);
  expect(_run10EvlogLen()).toBe(evlog0);
});

test('RUN-10：跨天日界各递一份——214 的过期、215 的恰好一份', () => {
  loadImmUI(g);
  ev(g, 'immDayBoundary(214)');
  expect(_run10ActiveMornings()).toBe(1);
  ev(g, 'GAME.mut.time.advanceDays(1)'); /* →215 */
  ev(g, 'SIM.day = 215;');
  ev(g, 'immDayBoundary(215)');
  expect(_run10ActiveMornings()).toBe(1);
  expect(ev(g, `immQueueList().find(q => q.kind === 'morning').createdDay`)).toBe(215);
  expect(ev(g, `GAME.state.immersion.queue.filter(q => q.kind === 'morning' && q.status === 'expired').length`)).toBe(1);
});
