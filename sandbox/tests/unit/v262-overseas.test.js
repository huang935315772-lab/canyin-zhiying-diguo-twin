/* twin v2.62 · 海外信誉恢复（第 3 项）：
 * 1) 欠账还清（注资/下拨/盈利）或谈妥展期后，本地信誉不
 *    马上全回来，按那天的档位每 7 天缓一档，来客与当地
 *    采购差价同步慢慢回到平常；界面明示信誉档位与还差
 *    多少天。还没满 30 天就还清的不用等。
 * 2) 恢复中再欠新账，旧恢复作罢，按新账龄重新收紧不叠加；
 *    展期到期还没还清，同样按账龄重新收紧。
 * 3) 谈判费按欠账分档：低底数 ¥1,000 加分段比例封顶
 *    ¥75,000，小额明显降、大额抬高，越谈越贵照旧；界面
 *    明示本档与计算依据。现金不够整笔拒绝零副作用。
 * 默认开局零变化、没欠账不落新键、旧档懒补齐。加载同 v261。 */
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

function overseasGame(cashYuan = 5000000) {
  const g = createGame(); // 开局第 214 天
  load(g, 'overseas.js');
  ev(g, `GAME.state.money.cash = ${cashYuan}; GAME.state.money.loan = 0;`);
  return g;
}
/* 新加坡店样本，同 v261：欠账视为亏损没付出去的那截。 */
function injectOverseas(g, { debt = 0, tranches = [], status = 'open' } = {}) {
  ev(g, `GAME.state.overseas = {
    stores: [{ id: 'ov-store-1', storeNo: 1, marketId: 'singapore',
      status: ${JSON.stringify(status)},
      openedDay: 100, openCost: 150000, rentMonth: 98000, laborMonth: 26000,
      debtCny: ${debt}, debtTranches: ${JSON.stringify(tranches)},
      receivableCny: 0, lastSettledDay: 214,
      regionSetupAllocCny: 0,
      workingCashCny: 0, advanceOutstandingCny: 0, advanceGivenCny: 0,
      advanceRecalledCny: 0, advanceAutoRepaidCny: 0, advanceRecords: [],
      localSupply: null, ledger: [],
      totals: { days: 64, revenueCny: 2600000, costCny: ${1300000 + debt},
        netCny: ${1300000 - debt}, cashDeltaCny: 1300000 } }],
    supplies: [],
    prep: { marketId: 'singapore', status: 'ready', spent: 800000,
      openedStoreId: 'ov-store-1', history: [] },
    prepHistory: [], store: null, supply: null, log: [],
    lastTickDay: 214, seq: 3 };`);
}
const debtInfo = (g, day) => J(g, day == null
  ? `overseasStoreDebt('ov-store-1')`
  : `overseasStoreDebt('ov-store-1', ${day})`);
const store1 = g => J(g, 'overseasOverview()').stores[0];
const hasRecoveryKey = g =>
  ev(g, `'debtReputationRecovery' in GAME.state.overseas.stores[0]`);

test('还清后信誉每 7 天缓一档：来客与采购差价同步，界面明示档位与天数', () => {
  const g = overseasGame();
  injectOverseas(g, { debt: 100000, tranches: [{ day: 124, amountCny: 100000 }] });
  expect(debtInfo(g)).toMatchObject({ band: 3, reputationBand: 3,
    trafficFactor: 0.85, recoveryActive: false });
  const full = J(g, `GAME.mut.overseas.injectDebtCapital('ov-store-1')`);
  // 还清当天不马上全回来：仍是收得很紧那档，还差 21 天
  expect(full).toMatchObject({ ok: true, cleared: true, trafficFactor: 0.85,
    reputationBand: 3, recoveryActive: true, recoveryDaysRemaining: 21,
    recoveryFullDay: 235 });
  expect(full.text).toContain('还差 21 天完全回到平常');
  expect(hasRecoveryKey(g)).toBe(true);
  expect(debtInfo(g)).toMatchObject({ debtCny: 0, band: 0, reputationBand: 3,
    reputationLabel: '本地信誉收得很紧', trafficFactor: 0.85,
    premiumUpliftRate: 0.075, recoveryFromBand: 3, recoveryBand: 3,
    recoveryStartDay: 214, recoveryReason: 'cleared',
    recoveryDaysRemaining: 21, recoveryFullDay: 235 });
  // 第 220 天还没缓档，第 221 / 228 天各缓一档，第 235 天全回来
  expect(debtInfo(g, 220)).toMatchObject({ reputationBand: 3,
    trafficFactor: 0.85, recoveryDaysRemaining: 15 });
  expect(debtInfo(g, 221)).toMatchObject({ reputationBand: 2,
    trafficFactor: 0.9, premiumUpliftRate: 0.05, recoveryDaysRemaining: 14 });
  expect(debtInfo(g, 228)).toMatchObject({ reputationBand: 1,
    trafficFactor: 0.95, premiumUpliftRate: 0.025, recoveryDaysRemaining: 7 });
  expect(debtInfo(g, 235)).toMatchObject({ reputationBand: 0,
    trafficFactor: 1, premiumUpliftRate: 0, recoveryActive: false,
    recoveryDaysRemaining: 0 });
  expect(ev(g, `GAME.sel.overseasDebtTrafficFactor('ov-store-1', 221)`)).toBe(0.9);
  const rep = J(g, `GAME.sel.overseasStoreReputation('ov-store-1')`);
  expect(rep).toMatchObject({ available: true, reputationBand: 3,
    recoveryActive: true, recoveryDaysRemaining: 21, recoveryFullDay: 235 });
  expect(rep.text).toContain('还差 21 天');
  const html = ev(g, 'overseasHTML()');
  expect(html).toContain('本地信誉还在慢慢缓过来');
  expect(html).toContain('本地信誉收得很紧');
  expect(html).toContain('来客约少 15%');
  expect(html).toContain('还差 21 天，到2026年12月24日完全回到平常');
  expect(html).not.toContain('欠账催收');
  expect(J(g, `overseasStoreContribution('ov-store-1')`).balanced).toBe(true);
});

test('恢复进度真进逐日账，缓完清键；没在恢复的店一分不变', () => {
  const g = overseasGame();
  injectOverseas(g, { debt: 100000, tranches: [{ day: 124, amountCny: 100000 }] });
  J(g, `GAME.mut.overseas.injectDebtCapital('ov-store-1')`);
  ev(g, 'GAME.state.time.day = 215;');
  J(g, 'overseasV256Tick(215)');
  expect(store1(g).ledger.at(-1)).toMatchObject({ day: 215,
    debtTrafficFactor: 0.85, debtReputationBand: 3,
    debtRecoveryDaysRemaining: 20, localPremiumRate: 0.325 });
  ev(g, 'GAME.state.time.day = 221;');
  J(g, 'overseasV256Tick(221)');
  expect(store1(g).ledger.at(-1)).toMatchObject({ day: 221,
    debtTrafficFactor: 0.9, debtReputationBand: 2, localPremiumRate: 0.3 });
  ev(g, 'GAME.state.time.day = 235;');
  J(g, 'overseasV256Tick(235)');
  expect(store1(g).ledger.at(-1)).toMatchObject({ day: 235,
    debtTrafficFactor: 1, debtReputationBand: 0, localPremiumRate: 0.25 });
  expect(hasRecoveryKey(g)).toBe(false); // 缓完不留旧键
  expect(debtInfo(g)).toMatchObject({ recoveryActive: false, trafficFactor: 1 });
  // 对照：从没欠账的店逐日账与从前一样，不落恢复键
  const clean = overseasGame();
  injectOverseas(clean, { debt: 0 });
  ev(clean, 'GAME.state.time.day = 215;');
  J(clean, 'overseasV256Tick(215)');
  expect(store1(clean).ledger.at(-1)).toMatchObject({
    debtTrafficFactor: 1, localPremiumRate: 0.25, debtPenaltyCny: 0 });
  expect(hasRecoveryKey(clean)).toBe(false);
  expect(ev(clean, 'overseasHTML()')).not.toContain('慢慢缓过来');
});

test('谈妥展期后信誉慢慢缓，罚息冻结；展期里还清照原日子接着缓', () => {
  const g = overseasGame();
  injectOverseas(g, { debt: 100000, status: 'paused',
    tranches: [{ day: 124, amountCny: 100000 }] });
  const neg = J(g, `GAME.mut.overseas.negotiateDebtExtension('ov-store-1')`);
  expect(neg).toMatchObject({ ok: true, feeCny: 3900, trafficFactor: 0.85,
    reputationBand: 3, recoveryActive: true, recoveryDaysRemaining: 21,
    recoveryFullDay: 235, extensionUntilDay: 259 });
  expect(debtInfo(g)).toMatchObject({ extensionActive: true,
    penaltyPerDayCny: 0, recoveryReason: 'extension' });
  expect(debtInfo(g).reminder).toContain('信誉还没全缓过来');
  expect(debtInfo(g).reminder).toContain('还差 21 天');
  expect(debtInfo(g, 221)).toMatchObject({ trafficFactor: 0.9,
    recoveryDaysRemaining: 14 });
  // 展期里过一天不添罚息
  ev(g, 'GAME.state.time.day = 215;');
  expect(J(g, 'overseasV256Tick(215)').debtPenaltyCny).toBe(0);
  expect(store1(g).debtCny).toBe(100000);
  // 第 224 天还清：照谈妥那天起算的日子接着缓（还差 11 天），不重新计时
  ev(g, 'GAME.state.time.day = 224;');
  const full = J(g, `GAME.mut.overseas.injectDebtCapital('ov-store-1')`);
  expect(full).toMatchObject({ ok: true, cleared: true, trafficFactor: 0.9,
    recoveryDaysRemaining: 11, recoveryFullDay: 235 });
  expect(debtInfo(g)).toMatchObject({ debtCny: 0, recoveryReason: 'cleared',
    recoveryStartDay: 214, recoveryFromBand: 3 });
  // 展期里信誉已经缓完才还清：不再按账龄重新计时
  const g2 = overseasGame();
  injectOverseas(g2, { debt: 100000, status: 'paused',
    tranches: [{ day: 124, amountCny: 100000 }] });
  J(g2, `GAME.mut.overseas.negotiateDebtExtension('ov-store-1')`);
  ev(g2, 'GAME.state.time.day = 235;');
  J(g2, 'overseasV256Tick(235)');
  expect(debtInfo(g2)).toMatchObject({ extensionActive: true,
    trafficFactor: 1, recoveryActive: false });
  ev(g2, 'GAME.state.time.day = 240;');
  const full2 = J(g2, `GAME.mut.overseas.injectDebtCapital('ov-store-1')`);
  expect(full2).toMatchObject({ ok: true, cleared: true, trafficFactor: 1,
    recoveryActive: false, recoveryDaysRemaining: 0 });
  expect(hasRecoveryKey(g2)).toBe(false);
});

test('展期到期还没还清：罚息接着添，信誉按账龄重新收紧', () => {
  const g = overseasGame();
  injectOverseas(g, { debt: 100000, status: 'paused',
    tranches: [{ day: 124, amountCny: 100000 }] });
  J(g, `GAME.mut.overseas.negotiateDebtExtension('ov-store-1')`);
  ev(g, `GAME.state.time.day = 260;
    GAME.state.overseas.lastTickDay = 259;
    GAME.state.overseas.stores[0].lastSettledDay = 259;`);
  const tick = J(g, 'overseasV256Tick(260)');
  expect(tick.debtPenaltyCny).toBe(50);
  expect(debtInfo(g)).toMatchObject({ extensionActive: false, band: 3,
    reputationBand: 3, trafficFactor: 0.85, recoveryActive: false });
  expect(hasRecoveryKey(g)).toBe(false);
});

test('恢复中再欠新账：旧恢复作罢，按新账龄重新收紧不叠加', () => {
  const g = overseasGame();
  injectOverseas(g, { debt: 100000, tranches: [{ day: 124, amountCny: 100000 }] });
  J(g, `GAME.mut.overseas.injectDebtCapital('ov-store-1')`);
  expect(debtInfo(g).recoveryActive).toBe(true);
  // 暂停止损、账上没现金：第 215 天租金记成新欠账
  J(g, `GAME.mut.overseas.pauseStore('ov-store-1')`);
  ev(g, 'GAME.state.money.cash = 0; GAME.state.time.day = 215;');
  J(g, 'overseasV256Tick(215)');
  expect(store1(g).debtCny).toBeGreaterThan(0);
  expect(hasRecoveryKey(g)).toBe(false);
  // 新欠账还没满 30 天：来客不受影响（旧恢复若还算着本该少 10% 上下）
  expect(debtInfo(g)).toMatchObject({ band: 0, reputationBand: 0,
    trafficFactor: 1, recoveryActive: false });
  expect(debtInfo(g, 230)).toMatchObject({ ageDays: 15, band: 0,
    trafficFactor: 1 });
  // 新欠账拖满 30 天才按新账龄收紧一档
  expect(debtInfo(g, 245)).toMatchObject({ ageDays: 30, band: 1,
    reputationBand: 1, trafficFactor: 0.95 });
});

test('还没满 30 天就还清不用等；部分还清不启动恢复', () => {
  const g = overseasGame();
  injectOverseas(g, { debt: 10000, tranches: [{ day: 200, amountCny: 10000 }] });
  const full = J(g, `GAME.mut.overseas.injectDebtCapital('ov-store-1')`);
  expect(full).toMatchObject({ ok: true, cleared: true, trafficFactor: 1,
    recoveryActive: false, recoveryDaysRemaining: 0 });
  expect(hasRecoveryKey(g)).toBe(false);
  const g2 = overseasGame();
  injectOverseas(g2, { debt: 100000, tranches: [
    { day: 124, amountCny: 50000 }, { day: 184, amountCny: 50000 }] });
  const part = J(g2, `GAME.mut.overseas.injectDebtCapital('ov-store-1', 50000)`);
  expect(part).toMatchObject({ ok: true, cleared: false, trafficFactor: 0.95,
    recoveryActive: false });
  expect(hasRecoveryKey(g2)).toBe(false);
});

test('母公司下拨还清同样起恢复；盈利自动还清也起', () => {
  const g = overseasGame();
  injectOverseas(g, { debt: 100000, tranches: [{ day: 124, amountCny: 100000 }] });
  const rec = J(g, `GAME.mut.overseas.recordTransfer('ov-store-1', 'in', 100000)`);
  expect(rec).toMatchObject({ ok: true, debtCny: 0, trafficFactor: 0.85,
    recoveryActive: true, recoveryDaysRemaining: 21 });
  expect(rec.text).toContain('还差 21 天完全回到平常');
  const g2 = overseasGame();
  injectOverseas(g2, { debt: 100, tranches: [{ day: 124, amountCny: 100 }] });
  ev(g2, 'GAME.state.time.day = 215;');
  J(g2, 'overseasV256Tick(215)');
  expect(store1(g2).debtCny).toBe(0);
  expect(store1(g2).ledger.at(-1).debtRepaidCny).toBe(100);
  expect(debtInfo(g2)).toMatchObject({ recoveryActive: true,
    reputationBand: 3, recoveryDaysRemaining: 21, recoveryStartDay: 215 });
  const log = J(g2, 'overseasOverview()').log.map(e => e.text).join('\n');
  expect(log).toContain('盈利先把欠账还清了');
});

test('谈判费分档：小额降、大额升、封顶，依据逐段明示', () => {
  const cases = [
    [5000, 1250], [20000, 2000], [50000, 2900], [100000, 3900],
    [150000, 4900], [500000, 13650], [1000000, 31150], [3000000, 75000]
  ];
  let prev = 0;
  for (const [debt, fee] of cases) {
    const g = overseasGame();
    injectOverseas(g, { debt, tranches: [{ day: 124, amountCny: debt }] });
    const di = debtInfo(g);
    expect(di.negotiationFeeCny).toBe(fee);
    expect(di.negotiationFeeCny).toBeGreaterThan(prev);
    prev = di.negotiationFeeCny;
  }
  // 小额远低于旧口径底数 ¥8,000；大额高于旧口径（100 万旧为 ¥18,000）
  const small = overseasGame();
  injectOverseas(small, { debt: 5000, tranches: [{ day: 124, amountCny: 5000 }] });
  expect(debtInfo(small).negotiationFeeTierLabel)
    .toBe('欠账不超过 ¥20,000 这一档');
  expect(debtInfo(small).negotiationFeeBasis)
    .toContain('底数 ¥1,000，这笔 ¥5,000 按 5% 算 ¥250，一共 ¥1,250');
  const g = overseasGame();
  injectOverseas(g, { debt: 100000, tranches: [{ day: 124, amountCny: 100000 }] });
  const di = debtInfo(g);
  expect(di.negotiationFeeTierLabel)
    .toBe('欠账超过 ¥50,000、不超过 ¥150,000 这一档');
  expect(di.negotiationFeeBasis).toContain('头 ¥20,000 按 5% 算 ¥1,000');
  expect(di.negotiationFeeBasis).toContain('接着 ¥30,000 按 3% 算 ¥900');
  expect(di.negotiationFeeBasis).toContain('余下 ¥50,000 按 2% 算 ¥1,000');
  expect(di.negotiationFeeBasis).toContain('一共 ¥3,900');
  expect(di.negotiationFeeBreakdown).toMatchObject({ baseFeeCny: 1000,
    proportionalFeeCny: 2900, subtotalCny: 3900, capped: false });
  const html = ev(g, 'overseasHTML()');
  expect(html).toContain('这回谈判费按欠账多少算');
  expect(html).toContain('落在欠账超过 ¥50,000、不超过 ¥150,000 这一档');
  expect(html).toContain('谈判费 ¥3,900');
  // 封顶明示
  const big = overseasGame();
  injectOverseas(big, { debt: 3000000, tranches: [{ day: 124, amountCny: 3000000 }] });
  expect(debtInfo(big).negotiationFeeBasis).toContain('封顶按 ¥75,000 收');
  expect(debtInfo(big).negotiationFeeBreakdown.capped).toBe(true);
  // 谈过一回再谈更贵，依据里写清
  ev(g, 'GAME.state.overseas.stores[0].debtNegotiationCount = 1;');
  expect(debtInfo(g).negotiationFeeCny).toBe(5850);
  expect(debtInfo(g).negotiationFeeBasis).toContain('前面已经谈过 1 回');
});

test('谈判现金不够整笔拒绝零副作用；小额欠账谈得起', () => {
  const g = overseasGame(3000);
  injectOverseas(g, { debt: 100000, tranches: [{ day: 124, amountCny: 100000 }] });
  const snap = ev(g, 'JSON.stringify(GAME.state.overseas)');
  const neg = J(g, `GAME.mut.overseas.negotiateDebtExtension('ov-store-1')`);
  expect(neg.ok).toBe(false); // 谈判费 ¥3,900 > 现金 ¥3,000
  expect(neg.reason).toContain('什么都没动');
  expect(ev(g, 'JSON.stringify(GAME.state.overseas)')).toBe(snap);
  expect(cash(g)).toBe(3000);
  expect(hasRecoveryKey(g)).toBe(false);
  // 小额欠账谈判费降下来后，现金不多也谈得起
  const g2 = overseasGame(2000);
  injectOverseas(g2, { debt: 5000, tranches: [{ day: 124, amountCny: 5000 }] });
  const neg2 = J(g2, `GAME.mut.overseas.negotiateDebtExtension('ov-store-1')`);
  expect(neg2).toMatchObject({ ok: true, feeCny: 1250, trafficFactor: 0.85 });
  expect(cash(g2)).toBe(750);
  expect(J(g2, `overseasStoreContribution('ov-store-1')`).balanced).toBe(true);
});

test('旧档懒补齐：缺恢复键不编恢复，残缺丢掉，有效记录照读', () => {
  const g = overseasGame();
  injectOverseas(g, { debt: 100000, tranches: [{ day: 124, amountCny: 100000 }] });
  expect(ev(g, 'overseasRestore()')).toBe(true);
  expect(hasRecoveryKey(g)).toBe(false);
  expect(debtInfo(g)).toMatchObject({ trafficFactor: 0.85,
    recoveryActive: false });
  // 残缺记录丢掉，不拿猜的档位顶替
  ev(g, `GAME.state.overseas.stores[0].debtReputationRecovery =
    { startDay: 'x', fromBand: 3, reason: 'cleared' };`);
  expect(ev(g, 'overseasRestore()')).toBe(true);
  expect(hasRecoveryKey(g)).toBe(false);
  // 有效记录照读：第 207 天从第二档开始缓，第 214 天缓到第一档
  const g2 = overseasGame();
  injectOverseas(g2, { debt: 0 });
  ev(g2, `GAME.state.overseas.stores[0].debtReputationRecovery =
    { startDay: 207, fromBand: 2, reason: 'cleared' };`);
  expect(ev(g2, 'overseasRestore()')).toBe(true);
  expect(debtInfo(g2)).toMatchObject({ recoveryActive: true,
    reputationBand: 1, trafficFactor: 0.95, recoveryDaysRemaining: 7,
    recoveryFullDay: 221 });
});

test('默认开局零变化：只读不落键，新入口注册齐全', () => {
  const g = createGame();
  load(g, 'overseas.js');
  const before = cash(g);
  J(g, 'overseasOverview()');
  expect(ev(g, `overseasDebtTrafficFactor('ov-store-1')`)).toBe(1);
  const rep = J(g, `overseasStoreReputation('ov-store-1')`);
  expect(rep).toMatchObject({ available: false, trafficFactor: 1,
    recoveryActive: false });
  expect(ev(g, 'overseasHTML()')).not.toContain('慢慢缓过来');
  expect(ev(g, `'overseas' in GAME.state`)).toBe(false);
  expect(cash(g)).toBe(before);
  expect(ev(g, 'typeof GAME.sel.overseasStoreReputation')).toBe('function');
  expect(ev(g, 'typeof overseasStoreReputation')).toBe('function');
});
