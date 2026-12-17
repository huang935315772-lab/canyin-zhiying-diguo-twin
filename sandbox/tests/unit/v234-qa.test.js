/* twin v2.34 · 食品安全体系认证：HACCP/ISO 22000 认证推进、飞检停业整改、
 * 召回演练与真实召回、巡检整改闭环。harness 已按 twin 顺序加载
 * store→hq→wb→talent→expand→appr→cross。 */
import { test, expect } from 'vitest';
import { createGame, ev } from './harness.js';

function fresh(cash = 500000) {
  const g = createGame();
  ev(g, 'seedTalent(); seedAppr(); seedCross();');
  ev(g, `GAME.state.money.cash = ${cash};`);
  return g;
}
function J(g, code) { return JSON.parse(ev(g, `JSON.stringify(${code})`)); }
function cash(g) { return ev(g, 'GAME.state.money.cash'); }
function advanceDays(g, n) { ev(g, `GAME.state.time.day += ${n};`); }
/* 把一条认证线逐阶段推完：每阶段真扣费、等天数、到期结算。 */
function runCert(g, certId) {
  const results = [];
  for (let i = 0; i < 5; i++) {
    const r = J(g, `qaAdvanceCert("${certId}")`);
    expect(r.ok).toBe(true);
    results.push(r);
    advanceDays(g, r.days);
    J(g, 'qaTick()');
  }
  return results;
}

test('查看与渲染不落键，好处数字先摆明', () => {
  const g = fresh();
  const certs = J(g, 'qaCertView()');
  expect(certs.map(c => c.id)).toEqual(['haccp', 'iso']);
  expect(certs[0].status).toBe('未启动');
  expect(certs[0].nextCost).toBe(12000);
  const benefits = J(g, 'qaCertBenefits()');
  expect(benefits).toMatchObject({ certCount: 0, trustIncome30d: 0, flyIntervalDays: 30 });
  expect(J(g, 'qaStats()').closureRate).toBe(100);
  expect(ev(g, 'GAME.state.cross.qa')).toBeUndefined();

  const html = ev(g, `var _el = { innerHTML: '', querySelectorAll: () => [] };
    renderFoodSafety(_el, null, null); _el.innerHTML;`);
  for (const t of ['食品安全体系认证', 'HACCP', 'ISO 22000', '体系文件建立', '外审', '获证',
    '迎检演练', '跑一轮巡检', '问题单', '召回演练', '发起召回', '周敏']) {
    expect(html).toContain(t);
  }
  for (const bad of ['模型口径', '内部模型', '状态机', '决策引擎', '规则引擎', '指挥中心', '工作台皮肤', '系数', '权重', '管线', '哈希']) {
    expect(html, bad).not.toContain(bad);
  }
  expect(ev(g, 'GAME.state.cross.qa')).toBeUndefined(); // 渲染不落键
});

test('HACCP 全阶段真扣费真耗时，获证后好处落账、年审提醒与通过', () => {
  const g = fresh();
  ev(g, 'BIZ.storesX[0].health = 90; BIZ.storesX[0].rating = 4.5;');
  const before = cash(g);
  const first = J(g, 'qaAdvanceCert("haccp")');
  expect(first).toMatchObject({ ok: true, stage: '体系文件建立', cost: 12000, days: 7 });
  expect(cash(g)).toBe(before - 12000);
  expect(J(g, 'qaAdvanceCert("haccp")').reason).toBe('busy'); // 进行中不能重复推进
  expect(cash(g)).toBe(before - 12000);
  advanceDays(g, first.days);
  const settled = J(g, 'qaTick()');
  expect(settled.certs[0]).toMatchObject({ certId: 'haccp', result: '完成', nextStage: '人员培训' });
  expect(J(g, 'qaTick()').certs.length).toBe(0); // 重复结算不重复推进

  // 剩下四阶段：9000 + 8000 + 10000 + 15000
  for (let i = 0; i < 4; i++) {
    const r = J(g, 'qaAdvanceCert("haccp")');
    expect(r.ok).toBe(true);
    advanceDays(g, r.days);
    J(g, 'qaTick()');
  }
  const view = J(g, 'qaCertView()').find(c => c.id === 'haccp');
  expect(view.status).toBe('已获证');
  expect(view.paid).toBe(54000);
  expect(cash(g)).toBe(before - 54000);
  expect(view.expireDay - view.certDay).toBe(365);
  expect(view.nextSurvDay - view.certDay).toBe(180);
  expect(J(g, 'qaAdvanceCert("haccp")').reason).toBe('certified');
  const benefits = J(g, 'qaCertBenefits()');
  expect(benefits).toMatchObject({ certCount: 1, trustIncome30d: 18000, flyIntervalDays: 45 });

  // 获证好处每 30 天真入账一次，重复结算不重复入账
  advanceDays(g, 30);
  const tick1 = J(g, 'qaTick()');
  expect(tick1.benefits).toEqual([{ certId: 'haccp', amount: 18000, periods: 1 }]);
  expect(cash(g)).toBe(before - 54000 + 18000);
  expect(J(g, 'qaTick()').benefits.length).toBe(0);
  expect(cash(g)).toBe(before - 54000 + 18000);

  // 监督审核：太早约不了，到提醒窗口先提醒、约审花钱、通过后顺延
  expect(J(g, 'qaStartSurveillance("haccp")').reason).toBe('early');
  advanceDays(g, 125); // 距监督审核还剩 25 天，进提醒窗口
  const tick2 = J(g, 'qaTick()');
  expect(tick2.warnings.length).toBe(1);
  expect(J(g, 'qaTick()').warnings.length).toBe(0); // 同一次到期只提醒一回
  const cashBeforeSurv = cash(g);
  const surv = J(g, 'qaStartSurveillance("haccp")');
  expect(surv).toMatchObject({ ok: true, cost: 8000, days: 3 });
  expect(cash(g)).toBe(cashBeforeSurv - 8000);
  advanceDays(g, surv.days);
  const tick3 = J(g, 'qaTick()');
  expect(tick3.surveillance[0].result).toBe('通过');
  const view2 = J(g, 'qaCertView()').find(c => c.id === 'haccp');
  expect(view2.nextSurvDay).toBe(view.nextSurvDay + 180);
  expect(view2.status).toBe('已获证');
});

test('现金不足全线拒绝且不落键，ISO 线独立推进', () => {
  const poor = fresh(1000);
  expect(J(poor, 'qaAdvanceCert("haccp")').reason).toBe('cash');
  expect(J(poor, 'qaFlyInspect(1)').reason).toBe('cash');
  expect(J(poor, 'qaRunPatrol()').reason).toBe('cash');
  expect(J(poor, 'qaStartRecallDrill("cold")').reason).toBe('cash');
  expect(J(poor, 'qaStartRecall("cold")').reason).toBe('cash');
  expect(cash(poor)).toBe(1000);
  expect(ev(poor, 'GAME.state.cross.qa')).toBeUndefined();

  const g = fresh();
  ev(g, 'BIZ.storesX[0].health = 92;');
  const before = cash(g);
  const stages = runCert(g, 'iso');
  expect(stages.map(s => s.cost)).toEqual([17000, 13000, 11000, 14000, 21000]);
  expect(cash(g)).toBe(before - 76000);
  expect(J(g, 'qaCertView()').find(c => c.id === 'iso').status).toBe('已获证');
  expect(J(g, 'qaCertBenefits()')).toMatchObject({ certCount: 1, trustIncome30d: 26000, flyIntervalDays: 60 });
});

test('外审不过退回整改，门店太差拿不到证', () => {
  const g = fresh();
  ev(g, 'BIZ.storesX[0].health = 45;');
  expect(J(g, 'qaAuditScore("haccp")')).toBeLessThan(60);
  runCert(g, 'haccp');
  const view = J(g, 'qaCertView()').find(c => c.id === 'haccp');
  expect(view.status).toBe('推进中');
  expect(view.stageIdx).toBe(3); // 退回整改阶段
  expect(view.attempts).toBe(1);
  expect(J(g, 'qaCertBenefits()').certCount).toBe(0);
});

test('飞检重大问题停业整顿，整改复查通过恢复营业', () => {
  const g = fresh();
  ev(g, 'BIZ.storesX[0].health = 50; BIZ.storesX[0].status = "营业中";');
  const before = cash(g);
  const r = J(g, 'qaFlyInspect(1)');
  expect(r.ok).toBe(true);
  expect(r.record.level).toBe('重大');
  expect(r.record.score).toBeLessThan(60);
  expect(r.issue.status).toBe('待整改');
  expect(cash(g)).toBe(before - 3000);
  expect(ev(g, 'BIZ.storesX[0].status')).toBe('停业整顿'); // 独立否决权同口径
  expect(ev(g, `XTASK.some(t => t.qaIssueId === "${r.issue.id}" && t.owner === "周敏")`)).toBe(true);
  expect(J(g, 'qaFlyInspect(1)').reason).toBe('dup'); // 同店同日不重复查
  expect(cash(g)).toBe(before - 3000);
  // 同一家店同一天的分是定的，查几次都一样
  expect(ev(g, 'qaStoreScore(BIZ.storesX[0])')).toBe(r.record.score);

  const fix = J(g, `qaFixIssue("${r.issue.id}")`);
  expect(fix).toMatchObject({ ok: true, cost: 15000, days: 5 });
  expect(cash(g)).toBe(before - 3000 - 15000);
  expect(J(g, `qaRecheckIssue("${r.issue.id}")`).reason).toBe('status'); // 没改完不能复查
  advanceDays(g, fix.days);
  const tick = J(g, 'qaTick()');
  expect(tick.issues.length).toBe(1);
  expect(J(g, 'qaIssues()')[0].status).toBe('待复查');
  expect(ev(g, 'BIZ.storesX[0].status')).toBe('停业整顿'); // 复查前不开门

  const recheck = J(g, `qaRecheckIssue("${r.issue.id}")`);
  expect(recheck.ok).toBe(true);
  expect(recheck.passed).toBe(true);
  expect(recheck.reopened).toBe(true);
  expect(cash(g)).toBe(before - 3000 - 15000 - 1000);
  expect(ev(g, 'BIZ.storesX[0].status')).toBe('营业中');
  expect(J(g, 'qaIssues()')[0].status).toBe('已关闭');
  expect(ev(g, `XTASK.find(t => t.qaIssueId === "${r.issue.id}").pr`)).toBe(100);
  const stats = J(g, 'qaStats()');
  expect(stats).toMatchObject({ issueTotal: 1, issueOpen: 0, issueClosed: 1, closureRate: 100 });
});

test('监管飞检按间隔自动上门，巡检覆盖率按真记录算', () => {
  const g = fresh();
  ev(g, 'BIZ.storesX[0].health = 90;');
  const patrol = J(g, 'qaRunPatrol()');
  expect(patrol.ok).toBe(true);
  expect(patrol.cost).toBe(1200);
  expect(patrol.records[0].level).toBe('合格');
  expect(J(g, 'qaRunPatrol()').reason).toBe('dup');
  let stats = J(g, 'qaStats()');
  expect(stats).toMatchObject({ patrolCoverage: 100, coveredStores: 1, patrolCount: 1, flyCount: 0 });

  advanceDays(g, 29);
  expect(J(g, 'qaTick()').fly).toBeNull(); // 间隔没到不来
  advanceDays(g, 1);
  const tick = J(g, 'qaTick()');
  expect(tick.fly).not.toBeNull();
  expect(tick.fly.kind).toBe('飞检');
  expect(J(g, 'qaTick()').fly).toBeNull(); // 同一天不重复来
  stats = J(g, 'qaStats()');
  expect(stats.flyCount).toBe(1);
  expect(stats.patrolCoverage).toBe(0); // 30 天前的巡检不再算覆盖
});

test('召回演练评分，真实召回真扣且不重复结算', () => {
  const g = fresh();
  ev(g, 'BIZ.storesX[0].health = 90; BIZ.storesX[0].rating = 4.5;');
  J(g, 'qaRunPatrol()');
  const before = cash(g);
  const drill = J(g, 'qaStartRecallDrill("shrimp")');
  expect(drill).toMatchObject({ ok: true, cost: 4000, days: 2 });
  expect(cash(g)).toBe(before - 4000);
  expect(J(g, 'qaStartRecallDrill("shrimp")').reason).toBe('busy');
  advanceDays(g, drill.days);
  const tick1 = J(g, 'qaTick()');
  expect(tick1.recalls.length).toBe(1);
  expect(tick1.recalls[0].score).toBeGreaterThanOrEqual(60);
  expect(tick1.recalls[0].score).toBeLessThanOrEqual(100);
  expect(J(g, 'qaTick()').recalls.length).toBe(0); // 不重复评分
  expect(J(g, 'qaStats()').bestDrillScore).toBe(tick1.recalls[0].score);

  const quote = J(g, 'qaRecallQuote("beef")');
  expect(quote).toMatchObject({ refund: 16800, comp: 8400, logistics: 7200, total: 32400 });
  const cashBeforeRecall = cash(g);
  const recall = J(g, 'qaStartRecall("beef")');
  expect(recall.ok).toBe(true);
  expect(recall.cost).toBe(32400);
  expect(cash(g)).toBe(cashBeforeRecall - 32400); // 退款赔偿物流当场真扣
  expect(recall.repHit).toBeGreaterThan(0);
  expect(J(g, 'qaStats()').repScore).toBe(100 - recall.repHit);
  expect(ev(g, 'BIZ.storesX[0].rating')).toBe(4.4);
  expect(J(g, 'qaStartRecall("beef")').reason).toBe('busy');

  advanceDays(g, 3);
  const tick2 = J(g, 'qaTick()');
  expect(tick2.recalls.length).toBe(1);
  expect(tick2.recalls[0].status).toBe('已完成');
  expect(tick2.recalls[0].rate).toBeGreaterThanOrEqual(85); // 练过，收得快
  expect(tick2.recalls[0].onTime).toBe(true);
  const cashAfter = cash(g);
  expect(J(g, 'qaTick()').recalls.length).toBe(0);
  expect(cash(g)).toBe(cashAfter); // 不重复扣钱
  expect(J(g, 'qaStats()').repScore).toBe(100 - recall.repHit + 2); // 按时收尾口碑回一点
});

test('证书到期好处停，坏档自愈、旧档以存档为准', () => {
  const g = fresh();
  ev(g, 'BIZ.storesX[0].health = 90;');
  runCert(g, 'haccp');
  expect(J(g, 'qaCertBenefits()').certCount).toBe(1);
  advanceDays(g, 400); // 一口气跳过有效期
  const tick = J(g, 'qaTick()');
  expect(tick.expired).toEqual([{ certId: 'haccp' }]);
  expect(tick.benefits.length).toBeGreaterThan(0); // 到期前挣到的好处照付
  expect(J(g, 'qaCertView()').find(c => c.id === 'haccp').status).toBe('已过期');
  expect(J(g, 'qaCertBenefits()')).toMatchObject({ certCount: 0, trustIncome30d: 0, flyIntervalDays: 30 });
  expect(J(g, 'qaTick()').expired.length).toBe(0);

  ev(g, `GAME.state.cross.qa = { seq: "bad", certs: { haccp: { status: "已获证" }, bogus: {} },
    issues: [{ id: "x" }, null], inspections: [{ id: "y", kind: "乱查" }],
    recalls: [{ id: "z", kind: "真实", categoryId: "nope", status: "进行中" }],
    lastFlyDay: "bad", repScore: 999, benefitEarned: -5 }; qaRestore();`);
  const st = J(g, 'GAME.state.cross.qa');
  expect(st.seq).toBe(0);
  expect(st.certs.haccp.status).toBe('已获证');
  expect(st.certs.haccp.expireDay).toBeGreaterThan(st.certs.haccp.certDay);
  expect(st.certs.iso.status).toBe('未启动'); // 缺省补齐
  expect(st.certs.bogus).toBeUndefined();
  expect(st.issues).toEqual([]);
  expect(st.inspections).toEqual([]);
  expect(st.recalls).toEqual([]);
  expect(st.repScore).toBe(100);
  expect(st.benefitEarned).toBe(0);

  ev(g, 'qaRestore(undefined);');
  expect(ev(g, 'GAME.state.cross.qa')).toBeUndefined();
  expect(J(g, 'qaCertView()')[0].status).toBe('未启动');
});
