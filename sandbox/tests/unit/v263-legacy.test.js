/* twin v2.63 · 遗留收尾（组 4）：
 * 保险旧记录来历记号补全——每起聚合店停业理赔除参算记号
 * claimBasis 外再带 claimBasisSource：出事当时记下的
 * recorded、按台账判读补记的 ledger、此前已记下的
 * prior-mark、判不了来历不明的 unknown。折回正好 ¥6,000
 * 又没别的记号的旧记录明示来历不明、保留降权；当时日营收
 * 真是 ¥6,000 的新记录出生带 recorded、全额参算。迁移
 * 幂等、只读查看不改档、已赔的钱不回头改。加载方式同 v262。 */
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
 * 损失 7200 = 2×6000×0.6，折回日营收正好 ¥6,000。 */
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
const comp = g => J(g, 'GAME.sel.riskmgmtAggregateClaimComposition()');
const byId = c => Object.fromEntries(c.records.map(r => [r.id, r]));

test('折回正好 ¥6,000 又没记号：明示来历不明，只读查看不改档', () => {
  const g = riskGame();
  inject(g, [1, 2, 3].map(i => aggIncident('INCAGG-OLD-' + i)),
    [1, 2, 3].map(i => aggClaim('INCAGG-OLD-' + i)));
  const snap = ev(g, 'JSON.stringify(GAME.state.riskmgmt)');
  const c = comp(g);
  expect(c).toMatchObject({ legacyCount: 3, unknownCount: 3,
    recordedCount: 0, ledgerCount: 0, priorMarkCount: 0,
    legacyWeightPerIncident: 1, payoutYuan: 12600 });
  for (const r of c.records) {
    expect(r).toMatchObject({ basis: 'legacy',
      claimBasisSource: 'unknown', claimBasisEvidence: 'none',
      sourceMarked: false, impliedDailyRevenueYuan: 6000 });
    expect(r.basisLabel).toContain('来历不明');
    expect(r.claimBasisSourceLabel).toContain('来历不明');
  }
  expect(c.compositionText).toContain('有 3 起台账上没留下能判读的记号，来历不明');
  expect(c.compositionText).toContain('分不清当时日营收是不是正好 ¥6,000');
  const q = J(g, 'riskmgmtOverview()').policies.interruption.quote;
  expect(q.estimatedRevenueDetails[0]).toMatchObject({
    claimsLegacyCount: 3, claimsUnknownCount: 3 });
  expect(q.estimatedRevenueBasis).toMatchObject({ claimsUnknownCount: 3 });
  const ov = J(g, 'riskmgmtOverview()');
  expect(ov.claims[0]).toMatchObject({ claimBasis: 'legacy',
    claimBasisSource: 'unknown' });
  expect(ov.incidents[0]).toMatchObject({ claimBasisSource: 'unknown' });
  const html = ev(g, 'riskmgmtHTML()');
  expect(html).toContain('来历不明');
  expect(html).toContain('已经赔的钱不回头改');
  // 只读构成/总览/界面不顺手补记号、不动现金
  expect(ev(g, 'JSON.stringify(GAME.state.riskmgmt)')).toBe(snap);
  expect(cash(g)).toBe(5000000);
});

test('当时日营收真是 ¥6,000：出生记号与台账记号都与来历不明分得开', () => {
  const g = riskGame();
  inject(g, [
    // 出事当时就记下了：日营收正好 ¥6,000 也是真实数
    aggIncident('INCAGG-TRUE6K', { dailyRevenueYuan: 6000,
      claimBasis: 'current', claimBasisSource: 'recorded' }),
    // 旧记录但台账记着当时日营收 ¥6,000、损失对得上
    aggIncident('INCAGG-LEDGER6K', { dailyRevenueYuan: 6000 }),
    // 文案写着当时校准估算日营收正好 ¥6,000
    aggIncident('INCAGG-TEXT6K', {
      text: '停业损失按校准估算日营收 ¥6,000 折算' }),
    aggIncident('INCAGG-OLD-1')
  ], [
    aggClaim('INCAGG-TRUE6K', { dailyRevenueYuan: 6000,
      claimBasis: 'current', claimBasisSource: 'recorded' }),
    aggClaim('INCAGG-LEDGER6K'), aggClaim('INCAGG-TEXT6K'),
    aggClaim('INCAGG-OLD-1')
  ]);
  const c = comp(g);
  const r = byId(c);
  expect(r['INCAGG-TRUE6K']).toMatchObject({ basis: 'current',
    claimBasisSource: 'recorded', claimBasisEvidence: 'at-incident',
    sourceMarked: true, weight: 1, impliedDailyRevenueYuan: 6000 });
  expect(r['INCAGG-LEDGER6K']).toMatchObject({ basis: 'current',
    claimBasisSource: 'ledger', claimBasisEvidence: 'daily-revenue',
    weight: 1, impliedDailyRevenueYuan: 6000 });
  expect(r['INCAGG-TEXT6K']).toMatchObject({ basis: 'current',
    claimBasisSource: 'ledger', claimBasisEvidence: 'ledger-text',
    weight: 1, impliedDailyRevenueYuan: 6000 });
  expect(r['INCAGG-OLD-1']).toMatchObject({ basis: 'legacy',
    claimBasisSource: 'unknown', weight: 0 }); // 真实记录满三起，旧记录退出参算
  expect(c).toMatchObject({ currentCount: 3, legacyCount: 1,
    recordedCount: 1, ledgerCount: 2, unknownCount: 1,
    legacyWeightPerIncident: 0 });
});

test('能判读的旧记录按台账补 ledger，明写按 ¥6,000 折的不算来历不明', () => {
  const g = riskGame();
  inject(g, [
    // 记着当时日营收 9000，损失却还是按 ¥6,000 折的
    aggIncident('INCAGG-R1', { dailyRevenueYuan: 9000 }),
    // 折回日营收 12000，明显不是 ¥6,000 折的
    aggIncident('INCAGG-R2', { interruptionLossYuan: 14400, totalLossYuan: 34400 }),
    // 文案明写早先按 ¥6,000 折的：来历判得清，仍是旧记录降权
    aggIncident('INCAGG-R3', { text: '停业损失早先一律按 ¥6,000 日营收折算' })
  ], [
    aggClaim('INCAGG-R1'),
    aggClaim('INCAGG-R2', { lossYuan: 14400, payoutYuan: 11400 }),
    aggClaim('INCAGG-R3')
  ]);
  const c = comp(g);
  const r = byId(c);
  expect(r['INCAGG-R1']).toMatchObject({ basis: 'restored',
    claimBasisSource: 'ledger', claimBasisEvidence: 'daily-revenue',
    impliedDailyRevenueYuan: 9000, weight: 1 });
  expect(r['INCAGG-R2']).toMatchObject({ basis: 'restored',
    claimBasisSource: 'ledger', claimBasisEvidence: 'loss-and-days',
    impliedDailyRevenueYuan: 12000, weight: 1 });
  expect(r['INCAGG-R3']).toMatchObject({ basis: 'legacy',
    claimBasisSource: 'ledger', claimBasisEvidence: 'baseline-text',
    impliedDailyRevenueYuan: 6000, weight: 0.25 });
  expect(r['INCAGG-R3'].basisLabel).not.toContain('来历不明');
  expect(c).toMatchObject({ ledgerCount: 3, unknownCount: 0 });
  expect(c.compositionText).not.toContain('来历不明');
});

test('迁移逐笔补齐来历记号：幂等、不改历史金额、详细店不串档', () => {
  const g = riskGame();
  const detailed = aggIncident('INC-DETAIL-1', { aggregate: false, storeName: '广州1店' });
  inject(g, [
    aggIncident('INCAGG-OLD-1'),
    aggIncident('INCAGG-R1', { dailyRevenueYuan: 9000 }),
    detailed
  ], [aggClaim('INCAGG-OLD-1'), aggClaim('INCAGG-R1')]);
  const moneyBefore = J(g, `GAME.state.riskmgmt.incidents.map(x =>
    [x.id, x.interruptionLossYuan, x.totalLossYuan, x.paidYuan])`);
  const payoutBefore = J(g, `GAME.state.riskmgmt.claims.map(c => [c.eventId, c.payoutYuan])`);
  const first = J(g, 'GAME.mut.riskmgmt.migrateAggregateClaims()');
  expect(first).toMatchObject({ ok: true, changed: true,
    migratedCount: 2, sourceMarkedCount: 2 });
  expect(first.text).toContain('旧记录已经逐笔对过台账、补齐了来历');
  expect(first.text).toContain('历史损失与已赔的钱都没有改');
  const st = J(g, 'GAME.state.riskmgmt');
  expect(st.incidents.filter(x => x.aggregate)
    .map(x => [x.claimBasis, x.claimBasisSource]))
    .toEqual([['legacy', 'unknown'], ['restored', 'ledger']]);
  expect(st.claims.map(c => [c.claimBasis, c.claimBasisSource]))
    .toEqual([['legacy', 'unknown'], ['restored', 'ledger']]);
  const det = st.incidents.find(x => x.id === 'INC-DETAIL-1');
  expect(det.claimBasis).toBeUndefined();
  expect(det.claimBasisSource).toBeUndefined();
  expect(J(g, `GAME.state.riskmgmt.incidents.map(x =>
    [x.id, x.interruptionLossYuan, x.totalLossYuan, x.paidYuan])`)).toEqual(moneyBefore);
  expect(J(g, `GAME.state.riskmgmt.claims.map(c => [c.eventId, c.payoutYuan])`))
    .toEqual(payoutBefore);
  const snap = ev(g, 'JSON.stringify(GAME.state.riskmgmt)');
  const compBefore = comp(g);
  const second = J(g, 'GAME.mut.riskmgmt.migrateAggregateClaims()');
  expect(second).toMatchObject({ ok: true, changed: false,
    migratedCount: 0, sourceMarkedCount: 0 });
  expect(ev(g, 'riskmgmtRestore()')).toBe(true);
  ev(g, 'GAME.state.riskmgmt = JSON.parse(JSON.stringify(GAME.state.riskmgmt));');
  expect(ev(g, 'riskmgmtRestore()')).toBe(true);
  expect(ev(g, 'JSON.stringify(GAME.state.riskmgmt)')).toBe(snap);
  expect(comp(g)).toEqual(compBefore);
  expect(comp(g).records.every(r => r.sourceMarked)).toBe(true);
});

test('v2.62 已有参算记号的旧档：只补来历记号，不重判、不重复降权', () => {
  const g = riskGame();
  inject(g, [
    aggIncident('INCAGG-OLD-1', { claimBasis: 'legacy' }),
    aggIncident('INCAGG-NEW-1', { interruptionLossYuan: 14400,
      totalLossYuan: 34400, dailyRevenueYuan: 12000, claimBasis: 'current' }),
    aggIncident('INCAGG-R1', { dailyRevenueYuan: 9000, claimBasis: 'restored' })
  ], [
    aggClaim('INCAGG-OLD-1', { claimBasis: 'legacy' }),
    aggClaim('INCAGG-NEW-1', { lossYuan: 14400, payoutYuan: 11400,
      dailyRevenueYuan: 12000, claimBasis: 'current' }),
    aggClaim('INCAGG-R1', { claimBasis: 'restored' })
  ]);
  const before = comp(g);
  expect(before).toMatchObject({ unknownCount: 1, priorMarkCount: 1,
    ledgerCount: 1, legacyWeightPerIncident: 0.25 });
  const mig = J(g, 'GAME.mut.riskmgmt.migrateAggregateClaims()');
  // 参算记号早已齐全，migratedCount 仍为 0；这次只补来历记号
  expect(mig).toMatchObject({ ok: true, changed: true,
    migratedCount: 0, sourceMarkedCount: 3 });
  const st = J(g, 'GAME.state.riskmgmt');
  expect(st.incidents.map(x => x.claimBasisSource))
    .toEqual(['unknown', 'prior-mark', 'ledger']);
  expect(st.claims.map(c => c.claimBasisSource))
    .toEqual(['unknown', 'prior-mark', 'ledger']);
  expect(comp(g).legacyWeightPerIncident).toBe(0.25); // 只降一次
  expect(comp(g).payoutYuan).toBe(before.payoutYuan);
  const again = J(g, 'GAME.mut.riskmgmt.migrateAggregateClaims()');
  expect(again).toMatchObject({ changed: false, migratedCount: 0,
    sourceMarkedCount: 0 });
});

test('新聚合店出事出生带 recorded，出事记录与停业理赔单同步', () => {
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
  const planned = J(g, 'riskmgmtAggregateIncidentsForDay(215)');
  expect(planned.length).toBe(1);
  expect(planned[0]).toMatchObject({ claimBasis: 'current',
    claimBasisSource: 'recorded' });
  const r = J(g, 'riskmgmtV255Tick(215)');
  const agg = r.incidents.filter(x => x.aggregate);
  expect(agg.length).toBe(1);
  expect(agg[0]).toMatchObject({ claimBasis: 'current',
    claimBasisSource: 'recorded', dailyRevenueYuan: 3645 });
  const claim = J(g, 'GAME.state.riskmgmt.claims')
    .find(c => c.eventId === agg[0].id + '-interruption');
  expect(claim).toMatchObject({ claimBasis: 'current',
    claimBasisSource: 'recorded', dailyRevenueYuan: 3645 });
  const prop = J(g, 'GAME.state.riskmgmt.claims')
    .find(c => c.eventId === agg[0].id + '-property');
  expect(prop.claimBasis).toBeUndefined();
  expect(prop.claimBasisSource).toBeUndefined();
  expect(comp(g)).toMatchObject({ currentCount: 1, recordedCount: 1,
    unknownCount: 0 });
  expect(ev(g, 'riskmgmtHTML()')).toContain('出事当时就记下了这笔的折算来历');
});

test('记不清的与只剩理赔单的旧记录：来历不明明示，判得清的照常补记', () => {
  const g = riskGame();
  inject(g, [
    aggIncident('INCAGG-LOST', { interruptionLossYuan: 0, affectedDays: 0,
      untilDay: 200, claimEventIds: [] })
  ], [
    // 孤单：折回正好 ¥6,000、没别的记号
    { eventId: 'INCAGG-ORPHAN1-interruption', kind: 'interruption',
      eventKind: '停业', lossYuan: 7200, payoutYuan: 4200, day: 190,
      status: '已赔', paidDay: 197, dueDay: 197, affectedDays: 2,
      incidentType: 'equipment', storeName: '广州聚合1店', city: '广州' },
    // 孤单：折回 ¥12,000，判得清
    { eventId: 'INCAGG-ORPHAN2-interruption', kind: 'interruption',
      eventKind: '停业', lossYuan: 14400, payoutYuan: 11400, day: 191,
      status: '已赔', paidDay: 198, dueDay: 198, affectedDays: 2,
      incidentType: 'equipment', storeName: '广州聚合1店', city: '广州' }
  ]);
  const c = comp(g);
  const r = byId(c);
  expect(r['INCAGG-LOST']).toMatchObject({ basis: 'legacy',
    claimBasisSource: 'unknown', eligible: false, weight: 0 });
  expect(r['INCAGG-LOST'].basisLabel).toContain('来历不明');
  expect(r['INCAGG-ORPHAN1-interruption']).toMatchObject({ basis: 'legacy',
    claimBasisSource: 'unknown', eligible: true });
  expect(r['INCAGG-ORPHAN2-interruption']).toMatchObject({ basis: 'restored',
    claimBasisSource: 'ledger', claimBasisEvidence: 'loss-and-days' });
  expect(c).toMatchObject({ unusableCount: 1, unknownCount: 1,
    ledgerCount: 1 });
  J(g, 'GAME.mut.riskmgmt.migrateAggregateClaims()');
  const st = J(g, 'GAME.state.riskmgmt');
  expect(st.incidents[0].claimBasisSource).toBe('unknown');
  expect(st.claims.map(x => x.claimBasisSource)).toEqual(['unknown', 'ledger']);
});

test('配错或认不出的来历记号读档时清掉重判，不串档', () => {
  const g = riskGame();
  inject(g, [
    // 真实记录配了「来历不明」：自相矛盾，清掉后按此前已记下补
    aggIncident('INCAGG-NEW-1', { interruptionLossYuan: 14400,
      totalLossYuan: 34400, dailyRevenueYuan: 12000,
      claimBasis: 'current', claimBasisSource: 'unknown' }),
    aggIncident('INCAGG-OLD-1', { claimBasisSource: '瞎写的' }),
    aggIncident('INC-DETAIL-1', { aggregate: false, storeName: '广州1店',
      claimBasis: 'legacy', claimBasisSource: 'unknown' })
  ], [
    aggClaim('INCAGG-NEW-1', { lossYuan: 14400, payoutYuan: 11400,
      claimBasis: 'current', claimBasisSource: 'unknown' }),
    aggClaim('INCAGG-OLD-1', { claimBasisSource: '瞎写的' })
  ]);
  expect(ev(g, 'riskmgmtRestore()')).toBe(true);
  const st = J(g, 'GAME.state.riskmgmt');
  expect(st.incidents.map(x => [x.claimBasis, x.claimBasisSource])).toEqual([
    ['current', 'prior-mark'], ['legacy', 'unknown'], [undefined, undefined]
  ]);
  expect(st.claims.map(c => c.claimBasisSource))
    .toEqual(['prior-mark', 'unknown']);
  expect(comp(g)).toMatchObject({ priorMarkCount: 1, unknownCount: 1 });
});

test('默认开局零变化，界面文案无禁词', () => {
  const g = riskGame();
  const before = cash(g);
  expect(comp(g)).toMatchObject({ incidentCount: 0, unknownCount: 0,
    recordedCount: 0, ledgerCount: 0, priorMarkCount: 0,
    compositionText: '' });
  const mig = J(g, 'GAME.mut.riskmgmt.migrateAggregateClaims()');
  expect(mig).toMatchObject({ ok: true, changed: false, migratedCount: 0,
    sourceMarkedCount: 0 });
  expect(ev(g, `'riskmgmt' in GAME.state`)).toBe(false);
  expect(cash(g)).toBe(before);
  inject(g, [aggIncident('INCAGG-OLD-1'),
    aggIncident('INCAGG-TRUE6K', { dailyRevenueYuan: 6000,
      claimBasis: 'current', claimBasisSource: 'recorded' })],
    [aggClaim('INCAGG-OLD-1'),
     aggClaim('INCAGG-TRUE6K', { dailyRevenueYuan: 6000,
       claimBasis: 'current', claimBasisSource: 'recorded' })]);
  const html = ev(g, 'riskmgmtHTML()');
  expect(html).toContain('来历不明');
  expect(html).toContain('出事当时就记下了这笔的折算来历');
  const banned = ['架构', '引擎', '模型口径', '内部模型', '指挥中心', '工作台皮肤',
    '三层架构', 'GOAP', 'Utility', 'LLM', '状态机', '决策引擎', '规则引擎',
    '算法', '权重', '系数', '模拟', '口径', '指标', '看板', '驾驶舱', '中台',
    '数字化', '数据治理', '归因', '对标', '系统', 'Agent', 'AI', 'ESG',
    '哈希', '概率', '参数', '演算', '聚合抽查', '期望赔付', '迁移'];
  for (const w of banned) expect(html, '禁词：' + w).not.toContain(w);
});
