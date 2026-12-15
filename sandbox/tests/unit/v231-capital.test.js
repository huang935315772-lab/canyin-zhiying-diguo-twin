/* v2.31 资本深水区：上市筹备全流程（只到发行定价，不真正上市）。
 * 加载走 newmods-harness（credit + capital + finance 十文件）。
 * 合格账目：12 个月快照月营收 ¥3,000 万、月净利 ¥950 万（年营收 3.6 亿）。 */
import { test, expect } from 'vitest';
import { createGameWithNewMods } from './newmods-harness.js';
import { ev } from './harness.js';

const cash = g => ev(g, 'GAME.state.money.cash');
const ipo = g => ev(g, 'JSON.parse(JSON.stringify(capState().ipo))');
function eligible(g) {
  ev(g, `GAME.state.stores.total = 90;
    GAME.mut.money.borrowOp385(20000000);
    GAME.state.valuation = { finHistory: [], adjustments: [], paramSets: [], reports: [], compTx: [], openingBS: null };
    var yms = ['2025-12','2026-01','2026-02','2026-03','2026-04','2026-05','2026-06','2026-07','2026-08','2026-09','2026-10','2026-11'];
    yms.forEach(function (ym) { GAME.state.valuation.finHistory.push({ ym: ym, source: 'snapshot', days: 30,
      group: { revC: 3000000000, foodC: 1050000000, laborStoreC: 600000000, laborHqC: 0, rentC: 300000000, delivCostC: 0, taxPaidC: 100000000 } }); });`);
  return g;
}
function advance(g, days) {
  ev(g, `GAME.state.time.day += ${days}; capIpoDaily(capState(), capDay());`);
}
function driveToInquiry(g) {
  eligible(g);
  expect(ev(g, `GAME.mut.capital.ipoStart('SH', 'huanan').ok`)).toBe(true);
  ev(g, `CAP_IPO_PARAMS.rectify.forEach(function (r) { GAME.mut.capital.ipoFixRectify(r.id); });`);
  advance(g, 60);
  expect(ev(g, 'GAME.mut.capital.ipoCompleteCoach().ok')).toBe(true);
  ev(g, `CAP_IPO_PARAMS.docs.forEach(function (r) { GAME.mut.capital.ipoPrepareDoc(r.id); });`);
  advance(g, 25);
  expect(ev(g, 'GAME.mut.capital.ipoSubmit().ok')).toBe(true);
  advance(g, 10);
  expect(ipo(g).stage).toBe('问询');
  return g;
}
function driveToPricing(g, stance) {
  driveToInquiry(g);
  for (let i = 0; i < 3; i++) {
    expect(ev(g, `GAME.mut.capital.ipoReply('${stance}').ok`)).toBe(true);
    advance(g, 10);
  }
  return g;
}

test('开局零变化且门槛不达标拒绝：明说差多少，不扣钱', () => {
  const g = createGameWithNewMods();
  expect(ev(g, 'capState().ipo')).toBe(null);
  const before = cash(g);
  const el = ev(g, `GAME.sel.capIpoEligibility('SH')`);
  expect(el.ok).toBe(false);
  expect(el.checks.find(c => c.key === 'stores').gap).toContain('还差 12 家'); // 68 → 80
  const r = ev(g, `GAME.mut.capital.ipoStart('SH', 'huanan')`);
  expect(r.ok).toBe(false);
  expect(r.reason).toContain('还没够A股主板的门槛');
  expect(cash(g)).toBe(before);
  expect(ev(g, 'capState().ipo')).toBe(null);
});

test('辅导推进真扣费：签约四成、整改逐项、验收尾款，期未满不能验收', () => {
  const g = eligible(createGameWithNewMods());
  const before = cash(g);
  const r = ev(g, `GAME.mut.capital.ipoStart('SH', 'huanan')`);
  expect(r.ok).toBe(true);
  expect(r.signYuan).toBe(720000); // 180 万 × 40%
  expect(cash(g)).toBe(before - 720000);
  expect(ev(g, `GAME.mut.capital.ipoCompleteCoach().ok`)).toBe(false); // 整改未做
  ev(g, `CAP_IPO_PARAMS.rectify.forEach(function (x) { GAME.mut.capital.ipoFixRectify(x.id); });`);
  expect(cash(g)).toBe(before - 720000 - 1080000); // 五项整改合计 108 万
  advance(g, 30); // 整改全完成但辅导期未满 60 天
  const early = ev(g, 'GAME.mut.capital.ipoCompleteCoach()');
  expect(early.ok).toBe(false);
  expect(early.reason).toContain('辅导期还没满');
  advance(g, 30);
  const done = ev(g, 'GAME.mut.capital.ipoCompleteCoach()');
  expect(done.ok).toBe(true);
  expect(done.paidYuan).toBe(1080000); // 尾款六成
  expect(ipo(g).stage).toBe('材料');
  expect(ipo(g).spentC).toBe((720000 + 1080000 + 1080000) * 100);
});

test('材料齐备度：逐项编制，未齐不能申报，齐后申报受理进问询', () => {
  const g = eligible(createGameWithNewMods());
  ev(g, `GAME.mut.capital.ipoStart('HK', 'jianghai')`); // 港股辅导期 75×0.6=45 天
  expect(ipo(g).coachDays).toBe(45);
  ev(g, `CAP_IPO_PARAMS.rectify.forEach(function (x) { GAME.mut.capital.ipoFixRectify(x.id); });`);
  advance(g, 45);
  ev(g, 'GAME.mut.capital.ipoCompleteCoach()');
  ev(g, `GAME.mut.capital.ipoPrepareDoc('prospectus')`);
  advance(g, 20);
  expect(ev(g, 'GAME.sel.capIpoOverview().docsReadyPct')).toBe(17); // 1/6
  const blocked = ev(g, 'GAME.mut.capital.ipoSubmit()');
  expect(blocked.ok).toBe(false);
  expect(blocked.reason).toContain('只齐备了 17%');
  ev(g, `CAP_IPO_PARAMS.docs.forEach(function (x) { GAME.mut.capital.ipoPrepareDoc(x.id); });`);
  advance(g, 25);
  expect(ev(g, 'GAME.sel.capIpoOverview().docsReadyPct')).toBe(100);
  const before = cash(g);
  const sub = ev(g, 'GAME.mut.capital.ipoSubmit()');
  expect(sub.ok).toBe(true);
  expect(cash(g)).toBe(before - 150000); // 港股申报费
  expect(ipo(g).stage).toBe('已申报');
  advance(g, 10);
  expect(ipo(g).stage).toBe('问询');
  expect(ipo(g).inquiryRound).toBe(1);
});

test('问询口径影响过会把握与定价：如实披露 vs 乐观口径', () => {
  const a = driveToInquiry(createGameWithNewMods());
  const ra = ev(a, `GAME.mut.capital.ipoReply('honest')`);
  const b = driveToInquiry(createGameWithNewMods());
  const rb = ev(b, `GAME.mut.capital.ipoReply('rosy')`);
  expect(ra.score - rb.score).toBe(18); // +8 vs −10
  expect(ra.valAdjPct).toBe(0);
  expect(rb.valAdjPct).toBe(8);
});

test('定价区间约束与现金不虚增：区间外拒绝，定价后预估募资不进现金', () => {
  const g = driveToPricing(createGameWithNewMods(), 'honest');
  expect(ipo(g).stage).toBe('定价');
  ev(g, `GAME.state.valuation.reports = [{ synth: { lowC: 200000000000, midC: 250000000000, highC: 300000000000 },
    bridge: { equityC: 250000000000 }, dateLabel: '2026年11月' }];`);
  const pr = ev(g, 'GAME.sel.capIpoPricing()');
  expect(pr.ok).toBe(true);
  expect(pr.lowC).toBe(20000);        // 股权价值下限 20 亿 ÷ 1000 万股 = 200 元
  expect(pr.highC).toBe(pr.peCapC);   // 被 23 倍市盈率上限截住（估值上限 300 元 > 上限价）
  expect(pr.highC).toBeLessThan(30000);
  expect(pr.source).toContain('企业估值报告');
  const before = cash(g);
  expect(ev(g, `GAME.mut.capital.ipoSetPrice(${pr.lowC - 1}).ok`)).toBe(false);
  expect(ev(g, `GAME.mut.capital.ipoSetPrice(${pr.highC + 1}).ok`)).toBe(false);
  const r = ev(g, `GAME.mut.capital.ipoSetPrice(22000)`);
  expect(r.ok).toBe(true);
  expect(r.pricing.raiseEstC).toBe(22000 * pr.newShares);
  expect(r.pricing.netRaiseEstC).toBeLessThan(r.pricing.raiseEstC);
  expect(cash(g)).toBe(before);       // 募资未到账，现金一分不增
  expect(ipo(g).stage).toBe('定价完成');
});

test('乐观口径三轮被否决：费用沉没、冷却 180 天', () => {
  const g = driveToPricing(createGameWithNewMods(), 'rosy');
  expect(ipo(g).stage).toBe('已否决');
  expect(ipo(g).spentC).toBeGreaterThan(0);
  expect(ipo(g).cooldownUntil - ipo(g).endedDay).toBe(180);
  const r = ev(g, `GAME.mut.capital.ipoStart('SH', 'huanan')`);
  expect(r.ok).toBe(false);
  expect(r.reason).toContain('才能重新启动');
});

test('终止沉没成本与冷却：已花不退，冷却后可重启；暂停顺延期限', () => {
  const g = eligible(createGameWithNewMods());
  ev(g, `GAME.mut.capital.ipoStart('SH', 'huanan')`);
  ev(g, `GAME.mut.capital.ipoFixRectify('share-reform')`);
  const coachEnd = ipo(g).coachEndDay;
  ev(g, 'GAME.mut.capital.ipoPause()');
  expect(ev(g, `GAME.mut.capital.ipoFixRectify('tax-check').ok`)).toBe(false); // 暂停中不能推进
  advance(g, 20);
  const resumed = ev(g, 'GAME.mut.capital.ipoResume()');
  expect(resumed.shiftDays).toBe(20);
  expect(ipo(g).coachEndDay).toBe(coachEnd + 20);
  const before = cash(g);
  const t = ev(g, 'GAME.mut.capital.ipoTerminate()');
  expect(t.ok).toBe(true);
  expect(t.sunkC).toBe((720000 + 300000) * 100);
  expect(cash(g)).toBe(before); // 不退款
  expect(ev(g, `GAME.mut.capital.ipoStart('SH', 'huanan').ok`)).toBe(false);
  advance(g, 91);
  expect(ev(g, `GAME.mut.capital.ipoStart('SH', 'jianghai').ok`)).toBe(true);
});

test('旧档补齐：筹备对象缺字段自动补，无筹备保持 null；存档往返不丢', () => {
  const g = createGameWithNewMods();
  ev(g, `capState().ipo = { stage: '辅导', board: 'SH' };`);
  const ov = ev(g, 'GAME.sel.capIpoOverview()');
  expect(ov.ipo.rectify.length).toBe(5);
  expect(ov.ipo.docs.length).toBe(6);
  expect(ov.ipo.spentC).toBe(0);
  expect(ov.docsReadyPct).toBe(0);
  ev(g, 'delete capState().ipo;');
  expect(ev(g, 'capState().ipo')).toBe(null);
  const g2 = driveToInquiry(createGameWithNewMods());
  const round = ev(g2, 'JSON.parse(JSON.stringify(capState().ipo))');
  expect(round.stage).toBe('问询');
  expect(round.fees.length).toBeGreaterThan(5);
  expect(round.spentC).toBe(round.fees.reduce((n, f) => n + f.amtC, 0));
});

test('一级市场界面：门槛与辅导机构摆明，无架构文案', () => {
  const g = createGameWithNewMods();
  const html = ev(g, `var _b = { innerHTML: '', querySelector: function () { return null; }, querySelectorAll: function () { return []; } };
    capRenderIpo(_b, capState(), _b, null, null); _b.innerHTML;`);
  expect(html).toContain('上市筹备');
  expect(html).toContain('门店总数');
  expect(html).toContain('还差 12 家');
  expect(html).toContain('华南证券');
  expect(html).toContain('尚未上市');
  for (const banned of ['状态机', '模型口径', '内部模型', '决策引擎', '规则引擎', '指挥中心']) {
    expect(html).not.toContain(banned);
  }
});
