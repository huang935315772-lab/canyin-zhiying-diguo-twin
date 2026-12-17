/* twin v2.56 · 保险理赔自动登记：
 * 事件侧真金损失守卫式一行调 riskmgmtAutoClaim——演练打折（单一
 * 出口 riskmgmtMitigation，封顶七折、久不复演衰减、同一事件只打
 * 一次，没演练恒 1）、自动登记理赔单（损失/类别/日期/来源事件）、
 * 没投保只登记不赔付并明示、同一事件防重复、赔付=损失−免赔且
 * 保额封顶（待审先占保额）、审核 7 天后日界真进现金、理赔台账
 * 待审/已赔/拒赔三列写依据。默认开局零变化；旧档待审可读可结。
 * 加载方式同 v255（createGame + vm 直载）。 */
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

function newGame() {
  const g = createGame(); // 开局第 214 天，harness 已载 cross.js
  load(g, 'riskmgmt.js');
  ev(g, `GAME.state.money.cash = 1000000;
    GAME.state.stores = { total: 10, gz: 2, list: [
      { name: '行无疆·广州1店', health: 90 }, { name: '行无疆·广州2店', health: 80 } ] };`);
  return g;
}
const auto = (g, opts) => J(g, `riskmgmtAutoClaim(${JSON.stringify(opts)})`);

test('零变化：没出事不登记、不落键、不动现金；认不出的类别原样返回', () => {
  const g = newGame();
  expect(ev(g, 'riskmgmtHTML()')).toContain('理赔台账');
  expect(ev(g, 'riskmgmtHTML()')).toContain('还没有理赔记录');
  expect(J(g, 'riskmgmtOverview()').claimSummary).toEqual({
    pendingCount: 0, pendingYuan: 0, paidCount: 0, paidYuan: 0,
    rejectedCount: 0, nextDueDay: null });
  expect(J(g, 'riskmgmtV255Tick(400)').changed).toBe(false);
  // 参数不全 / 类别认不出：不登记，损失原样返回给事件侧照旧结算
  expect(auto(g, { eventKind: '食安', lossYuan: 50000 }).registered).toBe(false);
  expect(auto(g, { eventKind: '食安', eventId: 'X1', lossYuan: 0 }).registered).toBe(false);
  const unknown = auto(g, { eventKind: '劳资', eventId: 'X2', lossYuan: 50000, source: '劳资纠纷' });
  expect(unknown.registered).toBe(false);
  expect(unknown.lossYuan).toBe(50000);
  expect(ev(g, 'GAME.state.riskmgmt')).toBeUndefined();
  expect(cash(g)).toBe(1000000);
});

test('自动登记待审：损失/类别/日期/来源齐全，审核 7 天后真进现金', () => {
  const g = newGame();
  ev(g, `GAME.mut.riskmgmt.buyInsurance('public');`); // 保费 12000，现金 988000
  const r = auto(g, { eventKind: '食安', eventId: 'EV-AUTO-1', lossYuan: 53000, source: '广州1店吃出异物安抚赔偿' });
  expect(r.ok).toBe(true);
  expect(r.registered).toBe(true);
  expect(r.status).toBe('待审');
  expect(r.lossYuan).toBe(53000); // 没演练，损失恒 1 不打折
  expect(r.savedYuan).toBe(0);
  expect(r.payoutYuan).toBe(50000); // 53000 − 免赔 3000
  expect(r.dueDay).toBe(221); // 第 214 天登记，审核 7 天
  expect(r.text).toContain('2026年12月10日进账');
  expect(cash(g)).toBe(988000); // 待审期间现金不动，明示先按没这笔钱算
  const ov = J(g, 'riskmgmtOverview()');
  expect(ov.claims[0]).toMatchObject({ eventId: 'EV-AUTO-1', kind: 'public',
    eventKind: '食安', lossYuan: 53000, day: 214, auto: true,
    source: '广州1店吃出异物安抚赔偿', status: '待审', dueDay: 221 });
  expect(ov.claimSummary).toMatchObject({ pendingCount: 1, pendingYuan: 50000, nextDueDay: 221 });
  // 待审先占保额：保额 300 万，还剩 295 万
  expect(ov.policies.public.policy.pendingYuan).toBe(50000);
  expect(ov.policies.public.policy.coverLeftYuan).toBe(2950000);
  // 审核没满不进账；满 7 天日界到账；重复 tick 不重复进账
  ev(g, 'riskmgmtV255Tick(220);');
  expect(cash(g)).toBe(988000);
  ev(g, 'GAME.state.time.day = 221; riskmgmtV255Tick(221);');
  expect(cash(g)).toBe(1038000);
  const ov2 = J(g, 'riskmgmtOverview()');
  expect(ov2.claims[0].status).toBe('已赔');
  expect(ov2.claims[0].paidDay).toBe(221);
  expect(ov2.policies.public.policy.paidTotalYuan).toBe(50000);
  expect(ov2.policies.public.policy.pendingYuan).toBe(0);
  expect(J(g, 'riskmgmtV255Tick(221)').changed).toBe(false);
  expect(cash(g)).toBe(1038000);
});

test('防重复：同一事件只登记一次、只打一次折，手动登记也挡得住', () => {
  const g = newGame();
  ev(g, `GAME.mut.riskmgmt.buyInsurance('public');
    GAME.mut.riskmgmt.startDrill('foodsafety'); riskmgmtV255Tick(217);
    GAME.state.time.day = 217;`);
  // 演练完成能力 25 分，少损失 7.5%：100000 → 92500
  const r1 = auto(g, { eventKind: '食安', eventId: 'EV-DUP', lossYuan: 100000, source: '批次召回' });
  expect(r1.lossYuan).toBe(92500);
  expect(r1.savedYuan).toBe(7500);
  expect(r1.payoutYuan).toBe(89500); // 按打折后损失理赔
  const r2 = auto(g, { eventKind: '食安', eventId: 'EV-DUP', lossYuan: 100000, source: '批次召回' });
  expect(r2.duplicate).toBe(true);
  expect(r2.registered).toBe(false);
  expect(r2.lossYuan).toBe(100000); // 第二次不再打折
  expect(r2.savedYuan).toBe(0);
  expect(J(g, 'riskmgmtOverview()').claims.length).toBe(1);
  const manual = J(g, `GAME.mut.riskmgmt.fileClaim('public', 'EV-DUP', 92500, '食安')`);
  expect(manual.ok).toBe(false); // v2.81 补登记只认出事记录行，这笔对不上先挡下
  expect(manual.reason).toContain('对不上');
});

test('没投保只登记不赔付并明示，事后补投也不能倒签这笔', () => {
  const g = newGame();
  const r = auto(g, { eventKind: '火灾', eventId: 'EV-FIRE-1', lossYuan: 200000, source: '上海1店后厨起火' });
  expect(r.registered).toBe(true);
  expect(r.status).toBe('拒赔');
  expect(r.payoutYuan).toBe(0);
  expect(r.reason).toContain('还没投保财产险');
  expect(r.reason).toContain('只登记、没有赔付');
  expect(r.text).toContain('拒赔');
  expect(cash(g)).toBe(1000000); // 只登记，现金一分不动
  expect(ev(g, 'riskmgmtHTML()')).toContain('还没投保财产险');
  // 出事后才投保，同一事件手动登记仍被防重复挡下
  ev(g, `GAME.mut.riskmgmt.buyInsurance('property');`);
  expect(J(g, `GAME.mut.riskmgmt.fileClaim('property', 'EV-FIRE-1', 200000, '火灾')`).ok).toBe(false);
  const ov = J(g, 'riskmgmtOverview()');
  expect(ov.claimSummary).toMatchObject({ rejectedCount: 1, pendingCount: 0, paidCount: 0 });
});

test('拒赔写明缘由：没过免赔、保额封顶与赔满、待审占保额防超赔', () => {
  const g = newGame();
  ev(g, `GAME.state.stores.total = 1; GAME.mut.riskmgmt.buyInsurance('public');`);
  // 1 店：保额 300000，免赔 3000，现金 998800
  const small = auto(g, { eventKind: '食安', eventId: 'EV-S', lossYuan: 2000, source: '小投诉安抚' });
  expect(small.status).toBe('拒赔');
  expect(small.reason).toContain('没过免赔额');
  const big = auto(g, { eventKind: '食安', eventId: 'EV-B', lossYuan: 503000, source: '大批召回' });
  expect(big.status).toBe('待审');
  expect(big.payoutYuan).toBe(300000); // 封顶保额
  expect(big.reason).toContain('保额只剩');
  // 待审已占满保额，下一笔自动拒赔，手动登记也赔不出
  const next = auto(g, { eventKind: '顾客受伤', eventId: 'EV-C', lossYuan: 50000, source: '顾客摔伤' });
  expect(next.status).toBe('拒赔');
  expect(next.reason).toContain('保额已经赔满');
  expect(auto(g, { eventKind: '食安', eventId: 'EV-D', lossYuan: 50000, source: '又一笔投诉' }).payoutYuan).toBe(0);
  ev(g, 'riskmgmtV255Tick(221);');
  expect(cash(g)).toBe(998800 + 300000);
  const ov = J(g, 'riskmgmtOverview()');
  expect(ov.claimSummary).toMatchObject({ pendingCount: 0, paidCount: 1, paidYuan: 300000, rejectedCount: 3 });
});

test('演练打折：练满封顶七折，久不复演衰减，没练过恒 1', () => {
  const g = newGame();
  ev(g, 'GAME.state.money.cash = 5000000;');
  // 没演练：断供损失原样
  const raw = auto(g, { eventKind: '断供', eventId: 'EV-SUP-0', lossYuan: 100000, source: '断供应急溢价' });
  expect(raw.lossYuan).toBe(100000);
  expect(raw.mitigationRate).toBe(0);
  // 断供预案练满 5 场（每场 2 天，能力封顶 100 分）
  for (let i = 0; i < 5; i++) {
    const day = 214 + i * 2;
    ev(g, `GAME.state.time.day = ${day}; GAME.mut.riskmgmt.startDrill('supply');
      riskmgmtV255Tick(${day + 2});`);
  }
  ev(g, 'GAME.state.time.day = 224;');
  expect(ev(g, 'riskmgmtMitigation("断供")')).toBeCloseTo(0.30, 10);
  const cut = auto(g, { eventKind: '断供', eventId: 'EV-SUP-1', lossYuan: 100000, source: '断供应急溢价' });
  expect(cut.lossYuan).toBe(70000); // 最多打七折
  expect(cut.savedYuan).toBe(30000);
  // 60 天不复演：能力降 10 分，少损失从 30% 降到 27%
  ev(g, 'GAME.state.time.day = 284;');
  expect(ev(g, 'riskmgmtMitigation("断供")')).toBeCloseTo(0.27, 10);
  const decayed = auto(g, { eventKind: '断供', eventId: 'EV-SUP-2', lossYuan: 100000, source: '断供应急溢价' });
  expect(decayed.lossYuan).toBe(73000);
  // 没练过的类别不沾光：食安仍恒 1
  const food = auto(g, { eventKind: '食安', eventId: 'EV-F-1', lossYuan: 100000, source: '食安安抚' });
  expect(food.lossYuan).toBe(100000);
});

test('财产/停业/舆情/罚款类别：该赔的进待审，不在保障的拒赔写明', () => {
  const g = newGame();
  ev(g, `GAME.mut.riskmgmt.buyInsurance('property');
    GAME.mut.riskmgmt.buyInsurance('interruption');`);
  const fire = auto(g, { eventKind: '火灾', eventId: 'EV-P1', lossYuan: 105000, source: '后厨起火修缮' });
  expect(fire).toMatchObject({ status: '待审', payoutYuan: 100000 }); // 免赔 5000
  const closed = auto(g, { eventKind: '停业', eventId: 'EV-I1', lossYuan: 110000, source: '封路停业三天' });
  expect(closed).toMatchObject({ status: '待审', payoutYuan: 107000 }); // 免赔 3000（v2.58 校准）
  const opinion = auto(g, { eventKind: '投诉发酵', eventId: 'EV-O1', lossYuan: 5000, source: '差评安抚赔偿' });
  expect(opinion.status).toBe('拒赔');
  expect(opinion.reason).toContain('不在财产险、公众责任险、营业中断险的保障里');
  const fine = auto(g, { eventKind: '食安', eventId: 'EV-FINE', lossYuan: 80000,
    source: '食安罚款', claim: false, requireCash: false,
    rejectReason: '罚款不在保险保障里，这笔只能自己扛。' });
  expect(fine.status).toBe('拒赔');
  expect(fine.reason).toContain('罚款不在保险保障里');
  ev(g, 'riskmgmtV255Tick(221);');
  expect(cash(g)).toBe(1000000 - 21000 - 7000 + 207000); // v2.58 校准：保费 21000+7000，赔付 100000+107000
});

test('扣钱前现金不够不登记，钱够了再来照常登记；已扣款的少花钱退回', () => {
  const g = newGame();
  ev(g, `GAME.mut.riskmgmt.buyInsurance('public');
    GAME.mut.riskmgmt.startDrill('foodsafety'); riskmgmtV255Tick(217);
    GAME.state.time.day = 217; GAME.state.money.cash = 50000;`);
  // 打折后要付 92500，账上只有 50000：不登记、原样返回
  const poor = auto(g, { eventKind: '食安', eventId: 'EV-CASH', lossYuan: 100000, source: '批次召回' });
  expect(poor.registered).toBe(false);
  expect(poor.lossYuan).toBe(100000);
  expect(J(g, 'riskmgmtOverview()').claims.length).toBe(0);
  ev(g, 'GAME.state.money.cash = 200000;');
  const rich = auto(g, { eventKind: '食安', eventId: 'EV-CASH', lossYuan: 100000, source: '批次召回' });
  expect(rich.registered).toBe(true);
  expect(rich.lossYuan).toBe(92500);
  // 钱已扣掉的损失：少花的 7500 当场退回账上
  const settled = auto(g, { eventKind: '食安', eventId: 'EV-SETTLED', lossYuan: 100000,
    source: '已付安抚赔偿', settled: true });
  expect(settled.savedYuan).toBe(7500);
  expect(cash(g)).toBe(207500);
});

test('旧档可读：待审记录恢复后照常到账，旧记录补状态、重复行剔除', () => {
  const g = newGame();
  ev(g, `GAME.state.riskmgmt = {
    policies: { public: { kind: 'public', premiumYuan: 12000, coverYuan: 3000000,
      deductibleYuan: 3000, storeCount: 10, startDay: 214, endDay: 578,
      status: '生效中', paidTotalYuan: 50000 } },
    claims: [
      { eventId: 'EV-OLD-PAID', kind: 'public', eventKind: '食安', lossYuan: 53000, payoutYuan: 50000, day: 214 },
      { eventId: 'EV-OLD-PEND', kind: 'public', eventKind: '食安', lossYuan: 33000,
        payoutYuan: 30000, day: 214, auto: true, source: '批次召回', status: '待审',
        dueDay: 221, deductibleYuan: 3000, policyEndDay: 578, reason: '审核中' },
      { eventId: 'EV-OLD-PEND', kind: 'public', eventKind: '食安', lossYuan: 33000, payoutYuan: 30000, day: 214 },
      { eventId: 'EV-OLD-REJ', kind: null, eventKind: '舆情', lossYuan: 5000, payoutYuan: 0,
        day: 214, auto: true, source: '差评安抚', status: '拒赔', reason: '不在保障里' } ],
    drills: {}, log: [], lastDay: 214, lastTickDay: 221, seq: 0 };`);
  expect(ev(g, 'riskmgmtRestore()')).toBe(true);
  const ov = J(g, 'riskmgmtOverview()');
  expect(ov.claims.length).toBe(3); // 重复 eventId 只留第一笔
  expect(ov.claims[0].status).toBe('已赔'); // 旧记录无状态按赔付补
  expect(ov.claimSummary).toMatchObject({ pendingCount: 1, pendingYuan: 30000, rejectedCount: 1 });
  // 待审已到期（第 221 天），日子不往前走也结算到账且幂等
  ev(g, 'GAME.state.time.day = 221;');
  expect(J(g, 'riskmgmtV255Tick(221)').changed).toBe(true);
  expect(cash(g)).toBe(1030000);
  expect(J(g, 'riskmgmtV255Tick(221)').changed).toBe(false);
  expect(cash(g)).toBe(1030000);
  expect(J(g, 'riskmgmtOverview()').policies.public.policy.paidTotalYuan).toBe(80000);
});

test('台账界面三列齐全写依据，无禁词', () => {
  const g = newGame();
  ev(g, `GAME.mut.riskmgmt.buyInsurance('public');`);
  auto(g, { eventKind: '食安', eventId: 'EV-H1', lossYuan: 53000, source: '吃出异物安抚赔偿' });
  auto(g, { eventKind: '火灾', eventId: 'EV-H2', lossYuan: 90000, source: '后厨起火' });
  auto(g, { eventKind: '食安', eventId: 'EV-H3', lossYuan: 23000, source: '顾客投诉安抚' });
  const html = ev(g, 'riskmgmtHTML()');
  for (const t of ['理赔台账', '待审', '已赔', '拒赔', '预计赔 ¥50,000',
    '公众责任险预计赔 ¥20,000', '还没投保财产险', '吃出异物安抚赔偿', '后厨起火']) {
    expect(html).toContain(t);
  }
  const banned = ['架构', '引擎', '模型口径', '内部模型', '指挥中心', '工作台皮肤',
    '三层架构', 'GOAP', 'Utility', 'LLM', '状态机', '决策引擎', '规则引擎',
    '算法', '权重', '系数', '模拟', '口径', '指标', '看板', '驾驶舱', '中台',
    '数字化', '数据治理', '归因', '对标', '系统', 'Agent', 'AI', 'ESG'];
  for (const w of banned) expect(html, '禁词：' + w).not.toContain(w);
});

test('事件侧接线：真实召回自动打折登记，没装风险模块时原价零变化', () => {
  // 没加载 riskmgmt.js：cross 召回照旧全价，不落风险键
  const g0 = createGame();
  ev(g0, 'seedTalent(); seedAppr(); seedCross(); GAME.state.money.cash = 1000000;');
  const plain = J(g0, 'qaStartRecall("beef")');
  expect(plain.cost).toBe(32400);
  expect(cash(g0)).toBe(1000000 - 32400);
  expect(ev(g0, 'GAME.state.riskmgmt')).toBeUndefined();
  // 加载后：投公众责任险 + 食安演练完成，召回少花 7.5% 并自动登记待审
  const g = newGame();
  ev(g, `seedTalent(); seedAppr(); seedCross();
    GAME.mut.riskmgmt.buyInsurance('public');
    GAME.mut.riskmgmt.startDrill('foodsafety'); riskmgmtV255Tick(217);
    GAME.state.time.day = 217;`);
  const recall = J(g, 'qaStartRecall("beef")');
  expect(recall.ok).toBe(true);
  expect(recall.cost).toBe(29970); // 32400 打折后
  expect(cash(g)).toBe(1000000 - 12000 - 25000 - 29970);
  const ov = J(g, 'riskmgmtOverview()');
  expect(ov.claims.length).toBe(1);
  expect(ov.claims[0]).toMatchObject({ eventKind: '食安', status: '待审',
    rawLossYuan: 32400, lossYuan: 29970, savedYuan: 2430, payoutYuan: 26970 });
  ev(g, 'riskmgmtV255Tick(224);'); // 第 217 天登记，审核 7 天
  expect(cash(g)).toBe(1000000 - 12000 - 25000 - 29970 + 26970);
  expect(J(g, 'riskmgmtOverview()').claims[0].status).toBe('已赔');
});
