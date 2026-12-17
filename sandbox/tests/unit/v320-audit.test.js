/* twin v3.20 · 审计风控中心校准（audit-ops.js）：专项审计立项翻账
 * 出问题清单、逐项整改销项、逾期升级压效率封顶；举报核查读真
 * 异常（半夜大额支出/关联往来/拆单）查实追回只进现金一处、
 * 查无明说；内控评价逐中心打分并接账目安稳分，低分只经
 * auditOpsEffDrag 一处传导；开局零变化、拒绝零副作用、坏档
 * 清洗、防双计（与内控线索错开、复审不重复记问题）。 */
import { test, expect } from 'vitest';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createGame, ev } from './harness.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const load = (g, f) => runInContext(fs.readFileSync(path.join(SB, f), 'utf8'), g, { filename: f });
function J(g, code) { return JSON.parse(ev(g, `JSON.stringify(${code})`)); }
const cash = g => ev(g, 'GAME.state.money.cash');
function fresh(cashAmt = 900000) {
  const g = createGame(); // harness 已加载 store→hq→wb→talent→expand→appr→cross→proj
  load(g, 'it-ops.js');
  load(g, 'audit-ops.js');
  ev(g, `GAME.state.stores.list = [
    { id: 1, name: '行无疆·广州1店', city: '广州', health: 85, rating: 4.4, profit: -20000, status: '营业中' },
    { id: 2, name: '行无疆·客村店', city: '广州', health: 65, rating: 4.3, profit: 8000, status: '营业中' },
    { id: 3, name: '行无疆·天河城店', city: '广州', health: 92, rating: 4.6, profit: 30000, status: '营业中' }
  ];
  GAME.state.money.cash = ${cashAmt};
  GAME.state.money.journal = [];
  GAME.state.employees.flows = [];
  GAME.state.inventory.items = [];
  GAME.state.inventory.orders = [];
  seedAppr(); APPR.length = 0;`);
  return g;
}
function adv(g, n) { ev(g, `gDay += ${n};`); }
function snap(g) {
  return J(g, `({ cash: GAME.state.money.cash,
    auditops: (GAME.state.cross && GAME.state.cross.auditops) || null })`);
}

test('开局零变化：看审计卡不落键不动账，效率不压，KPI 读真账没有假数', () => {
  const g = fresh();
  ev(g, 'seedTalent()');
  const eff0 = ev(g, "deptEffLive(deptById('ops'))");
  const before = snap(g);
  const v = J(g, 'auditOpsView()');
  expect(v.engaged).toBe(false);
  expect(v.findings.length).toBe(0);
  expect(v.reports.length).toBe(0);
  expect(v.eval.overallScore).toBeNull();
  expect(J(g, 'auditOpsEffect()')).toEqual({
    engaged: false, overallScore: null, scores: null,
    openFindings: 0, overdueFindings: 0, dragByDept: {},
  });
  expect(ev(g, "auditOpsEffDrag('ops')")).toBe(0);
  expect(J(g, 'auditOpsKpis()')).toEqual([
    ['在审专项', '没在审'], ['待整改问题', '0 项'],
    ['待核查举报', '0 件'], ['内控评价', '还没评过'],
  ]);
  const html = ev(g, 'auditOpsHTML()');
  expect(html).toContain('专项审计');
  expect(html).toContain('还没立项审过');
  expect(J(g, 'auditOpsTick()')).toEqual({ done: [], findingsFound: 0, recovered: 0, escalated: 0 });
  expect(snap(g)).toEqual(before);
  expect(ev(g, 'GAME.state.cross.auditops')).toBeUndefined();
  expect(ev(g, "deptEffLive(deptById('ops'))")).toBe(eff0);
  const aud = J(g, "deptById('aud')");
  const audTxt = JSON.stringify(aud.kpis) + JSON.stringify(aud.mods);
  for (const fake of ['5 个', '89%', '本月 2 件', '抽查 26', '0.8%', '已立案 1']) {
    expect(audTxt).not.toContain(fake);
  }
});

test('专项审计真扣钱等天数：门店经营审出亏钱与店况差两项，好店干净，重复立项拒绝零副作用', () => {
  const g = fresh();
  const cash0 = cash(g);
  const r = J(g, "auditOpsStartAudit('store', {})");
  expect(r.ok).toBe(true);
  expect(r.cost).toBe(8000); // 3 家店 × ¥1,200 不足起步价，按 ¥8,000
  expect(r.days).toBe(4);
  expect(cash(g)).toBe(cash0 - 8000);
  const before = snap(g);
  expect(J(g, "auditOpsStartAudit('purchase', {})").ok).toBe(false); // 审计组一次只审一摊
  expect(snap(g)).toEqual(before);
  adv(g, 4);
  const tick = J(g, 'auditOpsTick()');
  expect(tick.findingsFound).toBe(2);
  const v = J(g, 'auditOpsView()');
  expect(v.findings.map(f => f.title).sort()).toEqual([
    '行无疆·客村店店况只有 65 分', '行无疆·广州1店在亏钱',
  ]);
  expect(v.findings.every(f => f.deptId === 'ops' && f.severity === 3)).toBe(true);
  expect(cash(g)).toBe(cash0 - 8000); // 审完不再扣钱
  expect(J(g, 'auditOpsTick()').findingsFound).toBe(0); // 重复结算不重复记
});

test('整改销项与逾期升级：销一项少一项，拖过两周升级督办且效率只压 1 分，销完恢复', () => {
  const g = fresh();
  ev(g, 'seedTalent()');
  const eff0 = ev(g, "deptEffLive(deptById('ops'))");
  J(g, "auditOpsStartAudit('store', {})");
  adv(g, 4);
  J(g, 'auditOpsTick()');
  const v1 = J(g, 'auditOpsView()');
  const loss = v1.findings.find(f => f.title.includes('广州1店'));
  const cash0 = cash(g);
  const fix = J(g, `auditOpsFixFinding("${loss.id}", {})`);
  expect(fix.ok).toBe(true);
  expect(fix.cost).toBe(10000);
  expect(cash(g)).toBe(cash0 - 10000);
  expect(J(g, `auditOpsFixFinding("${loss.id}", {})`).ok).toBe(false); // 整改中不重复派
  adv(g, 7);
  J(g, 'auditOpsTick()');
  expect(J(g, 'auditOpsView()').findings.length).toBe(1);
  expect(J(g, 'auditOpsView()').stats.findingsClosed).toBe(1);
  // 另一项查出后第 15 天：升级督办，运营效率只经一处压 1 分
  adv(g, 8);
  const tick = J(g, 'auditOpsTick()');
  expect(tick.escalated).toBe(1);
  expect(J(g, 'auditOpsTick()').escalated).toBe(0); // 升级只报一次
  expect(ev(g, "auditOpsEffDrag('ops')")).toBe(-1);
  expect(ev(g, "deptEffLive(deptById('ops'))")).toBe(eff0 - 1);
  const overdue = J(g, 'auditOpsView()').findings[0];
  expect(overdue.overdue).toBe(true);
  expect(overdue.fixCost).toBe(12000); // 升级后整改多花两成
  const fix2 = J(g, `auditOpsFixFinding("${overdue.id}", {})`);
  expect(fix2.ok).toBe(true);
  adv(g, 7);
  J(g, 'auditOpsTick()');
  expect(J(g, 'auditOpsView()').findings.length).toBe(0);
  expect(ev(g, "auditOpsEffDrag('ops')")).toBe(0);
  expect(ev(g, "deptEffLive(deptById('ops'))")).toBe(eff0);
});

test('举报核查查实：半夜出去的大额钱核查真花钱，追回只进现金一处，核查过不再冒', () => {
  const g = fresh();
  ev(g, `GAME.state.money.journal = [
    { seq: 11, day: gDay - 1, min: 1380, acct: 'misc', amountC: -20000000, memo: '设备款', bizRef: { type: 'legacy' } },
    { seq: 12, day: gDay - 1, min: 720, acct: 'misc', amountC: -20000000, memo: '白天正常付款', bizRef: { type: 'legacy' } }
  ];`);
  const v = J(g, 'auditOpsView()');
  expect(v.reports.length).toBe(1); // 只摆半夜那笔
  expect(v.reports[0].kind).toBe('半夜的大额支出');
  expect(v.reports[0].atRisk).toBe(60000);
  const cash0 = cash(g);
  const r = J(g, `auditOpsVerifyReport("${v.reports[0].id}", {})`);
  expect(r.ok).toBe(true);
  expect(r.cost).toBe(7000);
  expect(cash(g)).toBe(cash0 - 7000);
  adv(g, 7);
  const tick = J(g, 'auditOpsTick()');
  expect(tick.recovered).toBe(36000); // 查实追回牵涉额六成
  expect(cash(g)).toBe(cash0 - 7000 + 36000);
  expect(J(g, 'auditOpsTick()').recovered).toBe(0); // 不重复入账
  expect(J(g, 'auditOpsView()').reports.length).toBe(0); // 核查过三个月内不重复冒
  expect(J(g, 'auditOpsView()').stats.recoveredTotal).toBe(36000);
});

test('举报核查查实一部分：没了结的关联往来追回三成进现金', () => {
  const g = fresh();
  ev(g, `GAME.state.founderLife = { relatedWarnings: [
    { day: gDay - 3, amountYuan: 50000, status: '审查中', dueDay: gDay + 4, note: '想用公司账户买东西', reviewId: 'rel-1' },
    { day: gDay - 9, amountYuan: 8000, status: '已处理', dueDay: null, note: '已了结' }
  ] };`);
  const v = J(g, 'auditOpsView()');
  expect(v.reports.length).toBe(1);
  expect(v.reports[0].kind).toBe('关联往来没了结');
  const cash0 = cash(g);
  const r = J(g, `auditOpsVerifyReport("${v.reports[0].id}", {})`);
  expect(r.ok).toBe(true);
  expect(r.cost).toBe(6500); // 4000 + 50000×5%
  adv(g, 5);
  expect(J(g, 'auditOpsTick()').recovered).toBe(15000);
  expect(cash(g)).toBe(cash0 - 6500 + 15000);
});

test('举报核查查无明说：拆单证据不足查无实据，核查费不退、现金不进', () => {
  const g = fresh();
  ev(g, `[1, 2, 3].forEach(i => APPR.push({
    id: i, no: 'SP-' + i, type: '预算申请', dept: '品牌营销中心',
    applicant: '孙悦', amount: 40000, title: '活动物料 ' + i, status: '待审批' }));`);
  const v = J(g, 'auditOpsView()');
  expect(v.reports.length).toBe(1);
  expect(v.reports[0].kind).toBe('拆单嫌疑');
  const cash0 = cash(g);
  const r = J(g, `auditOpsVerifyReport("${v.reports[0].id}", {})`);
  expect(r.ok).toBe(true);
  expect(r.cost).toBe(5200);
  adv(g, 4);
  const tick = J(g, 'auditOpsTick()');
  expect(tick.recovered).toBe(0);
  expect(cash(g)).toBe(cash0 - 5200);
  expect(J(g, 'auditOpsView()').log[0].text).toContain('查无实据');
  expect(J(g, 'auditOpsView()').reports.length).toBe(0);
});

test('内控评价：逐中心打分、一个月内不重评，账目安稳分低了财务分跟着低，压效率封顶', () => {
  const g1 = fresh();
  const r = J(g1, 'auditOpsEvaluate({})');
  expect(r.ok).toBe(true);
  expect(r.cost).toBe(15000);
  adv(g1, 7);
  J(g1, 'auditOpsTick()');
  const v1 = J(g1, 'auditOpsView()');
  expect(v1.eval.overallScore).toBeGreaterThan(0);
  expect(v1.eval.scoreRows.length).toBe(14);
  expect(v1.eval.scoreRows[0].score).toBeLessThanOrEqual(v1.eval.scoreRows[13].score);
  const before = snap(g1);
  expect(J(g1, 'auditOpsEvaluate({})').ok).toBe(false); // 一个月内不重评
  expect(snap(g1)).toEqual(before);
  for (const row of v1.eval.scoreRows) {
    expect(row.drag).toBeGreaterThanOrEqual(-5);
    expect(row.drag).toBeLessThanOrEqual(0);
  }
  // 账目安稳分消费方：隐患没修 + 离职账号没关 → 安稳分低 → 财务内控分更低
  const g2 = fresh();
  ev(g2, `GAME.state.employees.flows = Array.from({ length: 10 }, (_, i) => ({ day: gDay - 1 - i, kind: '离职', text: '离职' }));`);
  J(g2, 'itOpsInspect({})');
  adv(g2, 1);
  J(g2, 'itOpsTick()');
  expect(J(g2, 'itOpsEffect()').securityScore).toBeLessThan(70);
  J(g2, 'auditOpsEvaluate({})');
  adv(g2, 7);
  J(g2, 'auditOpsTick()');
  const fin1 = J(g1, 'auditOpsEffect()').scores.fin;
  const fin2 = J(g2, 'auditOpsEffect()').scores.fin;
  expect(fin2).toBeLessThanOrEqual(fin1 - 2);
});

test('现金不够与大额门被拦：一分不动、不落键；创始人确认后放行真扣', () => {
  const g = fresh(10000);
  const before = snap(g);
  const r = J(g, "auditOpsStartAudit('purchase', {})");
  expect(r.ok).toBe(false);
  expect(r.reason).toBe('cash');
  expect(snap(g)).toEqual(before);

  const g2 = fresh();
  ev(g2, `governanceMajorExecuteGate = function (kind, fee, opts) {
    return opts && opts.founderConfirmed ? null
      : { needFounderConfirm: true, founderMustDecide: true, blockedBy: ['founder'], reason: '这件大事须你亲手拍板' };
  };`);
  const before2 = snap(g2);
  const blocked = J(g2, 'auditOpsEvaluate({})');
  expect(blocked.ok).toBe(false);
  expect(blocked.needFounderConfirm).toBe(true);
  expect(snap(g2)).toEqual(before2);
  const ok = J(g2, 'auditOpsEvaluate({ founderConfirmed: true })');
  expect(ok.ok).toBe(true);
  expect(cash(g2)).toBe(900000 - 15000);
});

test('防双计：复审不重复记同一问题、不刷新起算日；十万以上单子不进举报箱', () => {
  const g = fresh();
  ev(g, `[1, 2, 3].forEach(i => APPR.push({
    id: i, no: 'SP-BIG-' + i, type: '预算申请', dept: '品牌营销中心',
    applicant: '孙悦', amount: 150000, title: '大额活动 ' + i, status: '待审批' }));`);
  // 十万以上的单子归内控线索深挖，举报箱不重复查同一笔钱
  expect(J(g, 'auditOpsView()').reports.length).toBe(0);
  J(g, "auditOpsStartAudit('store', {})");
  adv(g, 4);
  J(g, 'auditOpsTick()');
  const first = J(g, 'auditOpsView()').findings;
  expect(first.length).toBe(2);
  adv(g, 10);
  J(g, "auditOpsStartAudit('store', {})");
  adv(g, 4);
  const tick = J(g, 'auditOpsTick()');
  expect(tick.findingsFound).toBe(0); // 同一问题没销项，复审不重复记
  const again = J(g, 'auditOpsView()').findings;
  expect(again.length).toBe(2);
  expect(again.map(f => f.foundDay).sort()).toEqual(first.map(f => f.foundDay).sort());
});

test('坏档清洗与旧档兼容：原型键/天文数/重复单收回界内，旧档无键照常打开', () => {
  const g = fresh();
  ev(g, `auditOpsRestore(JSON.parse('{"v":9,"seq":1e9,"jobs":[' +
    '{"id":"a","kind":"eval","dueDay":999999,"cost":1e9},' +
    '{"id":"a","kind":"eval","dueDay":1,"cost":1},' +
    '{"id":"__proto__","kind":"audit","dueDay":1}],' +
    '"findings":[{"id":"f1","key":"k1","deptId":"ops","title":"问题","severity":99,"foundDay":-5,"dueDay":999999,"status":"open"},' +
    '{"id":"__proto__","status":"open"},{"id":"f1","status":"open"}],' +
    '"handled":{"__proto__":1,"night-1":1e9},' +
    '"eval":{"lastDay":"坏","scores":{"__proto__":1,"fin":999}},"stats":{"recoveredTotal":1e12},"log":"坏"}'));`);
  const v = J(g, 'auditOpsView()');
  expect(v.findings.length).toBe(1);
  expect(v.findings[0].severity).toBe(3); // 99 钳回 3
  expect(ev(g, 'GAME.state.cross.auditops.jobs.length')).toBe(1);
  expect(ev(g, '({}).polluted')).toBeUndefined();
  ev(g, 'auditOpsRestore(undefined)'); // 旧档没有这一格
  expect(ev(g, 'GAME.state.cross.auditops')).toBeUndefined();
  expect(J(g, 'auditOpsView()').engaged).toBe(false);
  expect(ev(g, 'auditOpsHTML()')).toContain('专项审计');
});

test('文案只写游戏世界的事：审计卡不出现实现说法，问题与举报摆在眼前', () => {
  const g = fresh();
  J(g, "auditOpsStartAudit('store', {})");
  adv(g, 4);
  const html = ev(g, 'auditOpsHTML()');
  for (const bad of ['引擎', '模型', '状态机', 'LLM', '中台', '工作台皮肤', '模型口径', 'AI']) {
    expect(html).not.toContain(bad);
  }
  expect(html).toContain('行无疆·广州1店在亏钱');
  expect(html).toContain('data-ao-fix=');
  expect(html).toContain('举报箱');
  expect(html).toContain('内控评价');
});
