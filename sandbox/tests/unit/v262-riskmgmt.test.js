/* twin v2.62 · 保险旧记录参算迁移（第 4 项前半）：
 * v2.61 前聚合店停业损失按 ¥6,000 日营收折算的旧记录，
 * 能从台账字段算回真实停业损失的按真实数全额参算；
 * 还原不了的记作旧记录，每多一起按真实数折算的记录
 * 参算减半，满三起退出。参算构成在报价与界面明示，
 * 不改历史损失与已赔金额；迁移幂等，重复读档不重复
 * 降权；没投保没理赔不落键。加载方式同 v261。 */
import { test, expect } from 'vitest';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createGame, ev } from './harness.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const load = (g, f) => runInContext(fs.readFileSync(path.join(SB, f), 'utf8'), g, { filename: f });
const J = (g, code) => JSON.parse(ev(g, `JSON.stringify(${code})`));
const cash = g => ev(g, 'GAME.state.money.cash');

function riskGame(cashYuan = 5000000) {
  const g = createGame(); // 开局第 214 天
  load(g, 'riskmgmt.js');
  ev(g, `GAME.state.money.cash = ${cashYuan}; GAME.state.money.loan = 0;
    GAME.state.stores = { total: 2, list: [
      { id: 1, name: '广州1店', city: '广州', revenue: 6000 } ] };
    GAME.state.sim2 = { aggStores: [
      { id: 'agg_1', name: '广州聚合1店', city: '广州', seats: 50, area: 180, staff: 12 } ] };`);
  return g;
}
/* 设备故障受影响 2 天、固定开支比例 0.6：
 * 旧记录损失 7200 = 2×6000×0.6；真实日营收 12000 的损失 14400。 */
function aggIncident(id, over = {}) {
  return { id, day: 200, type: 'equipment', storeName: '广州聚合1店',
    city: '广州', aggregate: true, propertyLossYuan: 20000,
    interruptionLossYuan: 7200, totalLossYuan: 27200, paidYuan: 27200,
    arrearsYuan: 0, affectedDays: 2, untilDay: 202, trafficFactor: 0.5,
    claimEventIds: [id + '-interruption'], text: '', ...over };
}
function aggClaim(incidentId, over = {}) {
  return { eventId: incidentId + '-interruption', kind: 'interruption',
    eventKind: '停业', lossYuan: 7200, payoutYuan: 4200, day: 200,
    status: '已赔', paidDay: 207, dueDay: 207, ...over };
}
function inject(g, incidents, claims) {
  ev(g, `GAME.state.riskmgmt = { policies: {}, drills: {}, log: [],
    incidents: ${JSON.stringify(incidents)},
    claims: ${JSON.stringify(claims)},
    incidentArrears: [], lastDay: 214, lastTickDay: 214, seq: 1 };`);
}
const legacy3 = () => [1, 2, 3].map(i => aggIncident('INCAGG-OLD-' + i));
const legacyClaims3 = () => [1, 2, 3].map(i => aggClaim('INCAGG-OLD-' + i));
const trueIncident = i => aggIncident('INCAGG-NEW-' + i, {
  interruptionLossYuan: 14400, totalLossYuan: 34400, paidYuan: 34400,
  dailyRevenueYuan: 12000, dailyRevenueEstimated: true, claimBasis: 'current' });
const trueClaim = i => aggClaim('INCAGG-NEW-' + i, {
  lossYuan: 14400, payoutYuan: 11400, claimBasis: 'current', dailyRevenueYuan: 12000 });
const comp = g => J(g, 'GAME.sel.riskmgmtAggregateClaimComposition()');
const quote = g => J(g, 'riskmgmtOverview()').policies.interruption.quote;

test('旧记录无记号：按早先 ¥6,000 折算明示，只读报价不改档', () => {
  const g = riskGame();
  inject(g, legacy3(), legacyClaims3());
  const snap = ev(g, 'JSON.stringify(GAME.state.riskmgmt)');
  const c = comp(g);
  expect(c).toMatchObject({ incidentCount: 3, eligibleCount: 3,
    currentCount: 0, restoredCount: 0, legacyCount: 3, newCount: 0,
    legacyWeightPerIncident: 1, legacyRetired: false,
    newShare: 0, legacyShare: 1, blendWeight: 0.3, blended: true,
    impliedDailyRevenueMeanYuan: 6000, payoutYuan: 12600 });
  expect(c.compositionText).toContain('按真实停业损失折算的 0 起占 0%');
  expect(c.compositionText).toContain('早先按 ¥6,000 日营收折算的 3 起占 100%（占估算 30%）');
  expect(c.compositionText).toContain('旧记录先全额参算');
  const q = quote(g);
  expect(q.estimatedRevenueDetails[0]).toMatchObject({
    estimatedDailyRevenueYuan: 6000, claimsLegacyCount: 3,
    claimsNewShare: 0, claimsLegacyShare: 1, claimsBlendWeight: 0.3 });
  expect(q.estimatedRevenueBasis).toMatchObject({ claimsLegacyCount: 3,
    claimsCurrentCount: 0, claimsRestoredCount: 0, claimsLegacyShare: 1 });
  expect(q.estimatedRevenueBasis.text).toContain('参算构成');
  const html = ev(g, 'riskmgmtHTML()');
  expect(html).toContain('早先按 ¥6,000 日营收折算的 3 起占 100%');
  expect(html).toContain('这笔停业损失是早先按 ¥6,000 日营收折算的旧记录');
  expect(html).toContain('已经赔的钱不回头改');
  // 只读总览/报价/界面不顺手迁移、不动现金
  expect(ev(g, 'JSON.stringify(GAME.state.riskmgmt)')).toBe(snap);
  expect(cash(g)).toBe(5000000);
});

test('能算回真实损失的旧记录按真实数全额参算（五种字段来源）', () => {
  const g = riskGame();
  const incidents = [
    // 折回日营收 12000，明显不是 ¥6,000 折的
    aggIncident('INCAGG-R1', { interruptionLossYuan: 14400, totalLossYuan: 34400 }),
    // 记着当时日营收 9000，损失却还是按 ¥6,000 折的
    aggIncident('INCAGG-R2', { dailyRevenueYuan: 9000 }),
    // 出事记录损失与天数缺失，理赔单上记着真实损失与天数
    aggIncident('INCAGG-R3', { interruptionLossYuan: 0, affectedDays: 0, untilDay: 200 }),
    // 文案里写着当时校准估算日营收，损失按 ¥6,000 折的
    aggIncident('INCAGG-R4', { text: '停业损失按校准估算日营收 ¥9,000 折算' }),
    // 当时就按校准估算日营收折的
    aggIncident('INCAGG-C1', { interruptionLossYuan: 10800, totalLossYuan: 30800,
      dailyRevenueYuan: 9000, dailyRevenueEstimated: true })
  ];
  const claims = [
    aggClaim('INCAGG-R1', { lossYuan: 14400, payoutYuan: 11400 }),
    aggClaim('INCAGG-R2'),
    aggClaim('INCAGG-R3', { lossYuan: 10800, payoutYuan: 7800, affectedDays: 2,
      incidentType: 'equipment' }),
    aggClaim('INCAGG-R4'),
    aggClaim('INCAGG-C1', { lossYuan: 10800, payoutYuan: 7800 })
    // 孤单：出事记录已滚出留存，只剩理赔单
    , { eventId: 'INCAGG-ORPHAN-interruption', kind: 'interruption',
      eventKind: '停业', lossYuan: 14400, payoutYuan: 11400, day: 190,
      status: '已赔', paidDay: 197, dueDay: 197, affectedDays: 2,
      incidentType: 'equipment', storeName: '广州聚合1店', city: '广州' }
  ];
  inject(g, incidents, claims);
  const c = comp(g);
  expect(c).toMatchObject({ incidentCount: 6, eligibleCount: 6,
    currentCount: 1, restoredCount: 5, legacyCount: 0, newShare: 1 });
  const byId = Object.fromEntries(c.records.map(r => [r.id, r]));
  expect(byId['INCAGG-R1']).toMatchObject({ basis: 'restored', impliedDailyRevenueYuan: 12000, weight: 1 });
  expect(byId['INCAGG-R2']).toMatchObject({ basis: 'restored', impliedDailyRevenueYuan: 9000, weight: 1 });
  expect(byId['INCAGG-R3']).toMatchObject({ basis: 'restored', impliedDailyRevenueYuan: 9000, weight: 1 });
  expect(byId['INCAGG-R4']).toMatchObject({ basis: 'restored', impliedDailyRevenueYuan: 9000, weight: 1 });
  expect(byId['INCAGG-C1']).toMatchObject({ basis: 'current', impliedDailyRevenueYuan: 9000, weight: 1 });
  expect(byId['INCAGG-ORPHAN-interruption']).toMatchObject({ basis: 'restored', impliedDailyRevenueYuan: 12000, weight: 1 });
  expect(c.compositionText).toContain('有 5 起是旧记录');
  expect(c.compositionText).toContain('按真实数算回来了');
});

test('旧记录逐步降权：真实记录每多一起减半，满三起退出参算', () => {
  const g = riskGame();
  const stages = [
    { trueCount: 0, per: 1, newShare: 0, legacyShare: 1, mean: 6000, est: 6000 },
    { trueCount: 1, per: 0.5, newShare: 0.4, legacyShare: 0.6, mean: 8400, est: 6720 },
    { trueCount: 2, per: 0.25, newShare: 2 / 2.75, legacyShare: 0.75 / 2.75, mean: 10364, est: 7309 },
    { trueCount: 3, per: 0, newShare: 1, legacyShare: 0, mean: 12000, est: 7800 }
  ];
  for (const st of stages) {
    const incidents = legacy3(), claims = legacyClaims3();
    for (let i = 1; i <= st.trueCount; i++) {
      incidents.push(trueIncident(i)); claims.push(trueClaim(i));
    }
    inject(g, incidents, claims);
    const c = comp(g);
    expect(c.legacyWeightPerIncident).toBeCloseTo(st.per, 10);
    expect(c.newShare).toBeCloseTo(st.newShare, 10);
    expect(c.legacyShare).toBeCloseTo(st.legacyShare, 10);
    expect(c.blendWeight).toBe(0.3); // 参算总截数仍封顶三成
    expect(c.impliedDailyRevenueMeanYuan).toBe(st.mean);
    expect(quote(g).estimatedRevenueDetails[0].estimatedDailyRevenueYuan).toBe(st.est);
    // 历史赔付一分不改
    expect(c.payoutYuan).toBe(12600 + st.trueCount * 11400);
  }
  const c = comp(g);
  expect(c.legacyRetired).toBe(true);
  expect(c.compositionText).toContain('旧记录已经退出参算');
  expect(c.records.filter(r => r.basis === 'legacy').every(r => r.weight === 0)).toBe(true);
  expect(ev(g, 'riskmgmtHTML()')).toContain('旧记录已经退出参算');
});

test('记录够三起就参算：降权后有效份量不足三起也不突然退出', () => {
  const g = riskGame();
  inject(g,
    [aggIncident('INCAGG-OLD-1'), aggIncident('INCAGG-OLD-2'), trueIncident(1)],
    [aggClaim('INCAGG-OLD-1'), aggClaim('INCAGG-OLD-2'), trueClaim(1)]);
  const c = comp(g);
  expect(c).toMatchObject({ eligibleCount: 3, blended: true, totalWeight: 2,
    impliedDailyRevenueMeanYuan: 9000 });
  expect(quote(g).estimatedRevenueDetails[0].estimatedDailyRevenueYuan).toBe(6900);
});

test('迁移幂等：补记号只补一次，重复读档不重复降权、不改历史金额', () => {
  const g = riskGame();
  const detailed = aggIncident('INC-DETAIL-1', { aggregate: false, storeName: '广州1店' });
  inject(g,
    [...legacy3(), trueIncident(1), detailed],
    [...legacyClaims3(), trueClaim(1)]);
  const moneyBefore = J(g, `GAME.state.riskmgmt.incidents.map(x =>
    [x.id, x.interruptionLossYuan, x.totalLossYuan, x.paidYuan])`);
  const payoutBefore = J(g, `GAME.state.riskmgmt.claims.map(c => [c.eventId, c.payoutYuan])`);
  const first = J(g, 'GAME.mut.riskmgmt.migrateAggregateClaims()');
  expect(first).toMatchObject({ ok: true, changed: true, migratedCount: 3 });
  expect(first.text).toContain('历史损失与已赔的钱都没有改');
  const st = J(g, 'GAME.state.riskmgmt');
  expect(st.incidents.filter(x => x.aggregate).map(x => x.claimBasis))
    .toEqual(['legacy', 'legacy', 'legacy', 'current']);
  expect(st.claims.map(c => c.claimBasis))
    .toEqual(['legacy', 'legacy', 'legacy', 'current']);
  // 详细店记录不串档：不添参算记号
  expect(st.incidents.find(x => x.id === 'INC-DETAIL-1').claimBasis).toBeUndefined();
  expect(J(g, `GAME.state.riskmgmt.incidents.map(x =>
    [x.id, x.interruptionLossYuan, x.totalLossYuan, x.paidYuan])`)).toEqual(moneyBefore);
  expect(J(g, `GAME.state.riskmgmt.claims.map(c => [c.eventId, c.payoutYuan])`))
    .toEqual(payoutBefore);
  const snap = ev(g, 'JSON.stringify(GAME.state.riskmgmt)');
  const compBefore = comp(g);
  // 重复迁移、重复读档自愈、同日 tick、存档往返后读档：全零变化
  const second = J(g, 'GAME.mut.riskmgmt.migrateAggregateClaims()');
  expect(second).toMatchObject({ ok: true, changed: false, migratedCount: 0 });
  expect(second.text).toContain('没有重复迁移');
  expect(ev(g, 'riskmgmtRestore()')).toBe(true);
  expect(J(g, 'riskmgmtV255Tick(214)').changed).toBe(false);
  ev(g, 'GAME.state.riskmgmt = JSON.parse(JSON.stringify(GAME.state.riskmgmt));');
  expect(ev(g, 'riskmgmtRestore()')).toBe(true);
  expect(ev(g, 'JSON.stringify(GAME.state.riskmgmt)')).toBe(snap);
  expect(comp(g)).toEqual(compBefore);
  expect(comp(g).legacyWeightPerIncident).toBe(0.5); // 只降一次，不叠降
});

test('投保记下参算构成，旧保单不回改、续保口径看眼下构成', () => {
  const g = riskGame();
  inject(g, [...legacy3(), trueIncident(1)], [...legacyClaims3(), trueClaim(1)]);
  const buy = J(g, `GAME.mut.riskmgmt.buyInsurance('interruption')`);
  expect(buy.ok).toBe(true);
  expect(buy.policy.premiumYuan).toBe(1400); // 两家都落中档
  expect(buy.policy.estimatedRevenueBasis).toMatchObject({
    claimsIncidentCount: 4, claimsCurrentCount: 1, claimsRestoredCount: 0,
    claimsLegacyCount: 3, claimsBlendWeight: 0.3 });
  expect(buy.policy.estimatedRevenueBasis.claimsNewShare).toBeCloseTo(0.4, 10);
  expect(buy.policy.estimatedRevenueBasis.claimsLegacyShare).toBeCloseTo(0.6, 10);
  expect(buy.text).toContain('参算构成');
  expect(cash(g)).toBe(5000000 - 1400);
  // 后来真实记录满三起、旧记录退出：已投保单构成与保费不回改
  ev(g, `GAME.state.riskmgmt.incidents.push(${JSON.stringify(trueIncident(2))},
      ${JSON.stringify(trueIncident(3))});
    GAME.state.riskmgmt.claims.push(${JSON.stringify(trueClaim(2))},
      ${JSON.stringify(trueClaim(3))});`);
  expect(ev(g, 'riskmgmtRestore()')).toBe(true);
  const ov = J(g, 'riskmgmtOverview()');
  expect(ov.policies.interruption.policy.premiumYuan).toBe(1400);
  expect(ov.policies.interruption.policy.estimatedRevenueBasis.claimsLegacyCount).toBe(3);
  expect(ov.aggregateCalibration.claims).toMatchObject({
    legacyCount: 3, newCount: 3, legacyRetired: true, legacyShare: 0 });
  expect(cash(g)).toBe(5000000 - 1400);
});

test('记不清的旧记录不参算并明示，迁移照样记作旧记录', () => {
  const g = riskGame();
  inject(g,
    [aggIncident('INCAGG-OLD-1'), aggIncident('INCAGG-OLD-2'),
     aggIncident('INCAGG-LOST', { interruptionLossYuan: 0, affectedDays: 0,
       untilDay: 200, claimEventIds: [] })],
    [aggClaim('INCAGG-OLD-1'), aggClaim('INCAGG-OLD-2')]);
  const c = comp(g);
  expect(c).toMatchObject({ incidentCount: 3, eligibleCount: 2,
    unusableCount: 1, blended: false, blendWeight: 0 });
  expect(c.compositionText).toContain('另有 1 起旧记录记不清停业损失或天数');
  expect(c.compositionText).toContain('不拿来参算');
  expect(quote(g).estimatedRevenueDetails[0].estimatedDailyRevenueYuan).toBe(6000);
  J(g, 'GAME.mut.riskmgmt.migrateAggregateClaims()');
  expect(J(g, 'GAME.state.riskmgmt.incidents').find(x => x.id === 'INCAGG-LOST').claimBasis)
    .toBe('legacy');
});

test('新聚合店出事出生带记号，停业理赔单同步记下当时日营收', () => {
  const g = riskGame();
  ev(g, `GAME.state.stores = { total: 7, list: [
      { id: 1, name: '广州1店', city: '广州', revenue: 9000 } ] };
    GAME.state.sim2 = { aggStores: [] };
    for (var i = 0; i < 6; i++) {
      GAME.state.sim2.aggStores.push(i === 5
        ? { id: 'agg_6', name: '成都聚合6店', city: '成都', seats: 20, area: 60, staff: 5 }
        : { id: 'agg_' + (i + 1), name: '广州聚合' + (i + 1) + '店', city: '广州',
            seats: 50, area: 180, staff: 12 });
    }
    Object.keys(RISK_PARAMS.incidents).forEach(function (k) {
      RISK_PARAMS.incidents[k].dailyProbPerStore = k === 'equipment' ? 1 : 0;
    });
    GAME.state.time.day = 215;`);
  const r = J(g, 'riskmgmtV255Tick(215)');
  const agg = r.incidents.filter(x => x.aggregate);
  expect(agg.length).toBe(1);
  expect(agg[0]).toMatchObject({ claimBasis: 'current', dailyRevenueYuan: 3645 });
  const claim = J(g, 'GAME.state.riskmgmt.claims')
    .find(c => c.eventId === agg[0].id + '-interruption');
  expect(claim).toMatchObject({ claimBasis: 'current', dailyRevenueYuan: 3645 });
  expect(comp(g)).toMatchObject({ currentCount: 1, legacyCount: 0, newShare: 1 });
});

test('默认开局零变化：没投保没理赔不落键，界面不提参算构成', () => {
  const g = riskGame();
  const before = cash(g);
  expect(comp(g)).toMatchObject({ incidentCount: 0, eligibleCount: 0,
    legacyCount: 0, newCount: 0, blended: false, compositionText: '' });
  const mig = J(g, 'GAME.mut.riskmgmt.migrateAggregateClaims()');
  expect(mig).toMatchObject({ ok: true, changed: false, migratedCount: 0 });
  const html = ev(g, 'riskmgmtHTML()');
  expect(html).not.toContain('参算构成');
  expect(html).not.toContain('旧记录已经退出参算');
  expect(ev(g, `'riskmgmt' in GAME.state`)).toBe(false);
  expect(cash(g)).toBe(before);
  // 有保险状态但没理赔：迁移不添记录、不落新键
  ev(g, `GAME.state.riskmgmt = { policies: {}, claims: [], drills: {},
    log: [], incidents: [], incidentArrears: [],
    lastDay: 214, lastTickDay: 214, seq: 0 };`);
  expect(ev(g, 'riskmgmtRestore()')).toBe(true);
  expect(comp(g).incidentCount).toBe(0);
  expect(J(g, 'Object.keys(GAME.state.riskmgmt).sort()')).toEqual(
    ['claims', 'drills', 'incidentArrears', 'incidents', 'lastDay',
     'lastTickDay', 'log', 'policies', 'seq']);
});

test('界面文案无禁词（参算构成与台账标注逐条复查）', () => {
  const g = riskGame();
  inject(g, [...legacy3(), trueIncident(1)], [...legacyClaims3(), trueClaim(1)]);
  const html = ev(g, 'riskmgmtHTML()');
  expect(html).toContain('参算构成');
  expect(html).toContain('每起旧记录眼下按 50% 参算');
  const banned = ['架构', '引擎', '模型口径', '内部模型', '指挥中心', '工作台皮肤',
    '三层架构', 'GOAP', 'Utility', 'LLM', '状态机', '决策引擎', '规则引擎',
    '算法', '权重', '系数', '模拟', '口径', '指标', '看板', '驾驶舱', '中台',
    '数字化', '数据治理', '归因', '对标', '系统', 'Agent', 'AI', 'ESG',
    '哈希', '概率', '参数', '演算', '聚合抽查', '期望赔付', '迁移'];
  for (const w of banned) expect(html, '禁词：' + w).not.toContain(w);
});
