/* twin v2.64 · 海外信誉活动效果追踪（组 3）：
 * 活动逐笔记下金额/实际提前天数/动手时档位，按每一轮
 * 恢复留小账，恢复走完后可回头看花了多少、提前了多少
 * 天、恢复那段日子来客平均约少几成、要是不做活动按原
 * 日子慢慢缓又少几成；只看不动钱，早先没记下当时档位
 * 的标暂无不编数。本地口碑长期分逐店记（中性 50 分）：
 * 活动涨、欠账拖久了还清/谈妥展期按档位跌、恢复期再
 * 欠新账跌、久不维护慢慢回落到中性；与恢复档位分开
 * 记，收紧/恢复期来客只按档位不叠加，回到平常后长期
 * 分小幅影响来客（封顶约 ±3%），合并出口
 * overseasStoreGuestFactor。没做过活动恒中性零变化、
 * 不落新键；旧档早先活动不回头补分。加载同 v263。 */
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
function injectOverseas(g, { debt = 0, tranches = [], status = 'open',
  pocket = 0 } = {}) {
  ev(g, `GAME.state.overseas = {
    stores: [{ id: 'ov-store-1', storeNo: 1, marketId: 'singapore',
      status: ${JSON.stringify(status)},
      openedDay: 100, openCost: 150000, rentMonth: 98000, laborMonth: 26000,
      debtCny: ${debt}, debtTranches: ${JSON.stringify(tranches)},
      receivableCny: 0, lastSettledDay: 214,
      regionSetupAllocCny: 0,
      workingCashCny: ${pocket}, advanceOutstandingCny: ${pocket},
      advanceGivenCny: ${pocket},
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
/* 欠满 90 天档欠账注资还清，信誉从第三档开始缓（还差 21 天）。 */
function clearedBand3(g) {
  injectOverseas(g, { debt: 100000, pocket: 50000,
    tranches: [{ day: 124, amountCny: 100000 }] });
  const full = J(g, `GAME.mut.overseas.injectDebtCapital('ov-store-1')`);
  expect(full).toMatchObject({ ok: true, cleared: true,
    reputationBand: 3, recoveryDaysRemaining: 21, recoveryFullDay: 235 });
}
const debtInfo = (g, day) => J(g, day == null
  ? `overseasStoreDebt('ov-store-1')`
  : `overseasStoreDebt('ov-store-1', ${day})`);
const boost = (g, kind) =>
  J(g, `GAME.mut.overseas.boostReputation('ov-store-1', '${kind}')`);
const standing = (g, day) => J(g, day == null
  ? `overseasStoreStanding('ov-store-1')`
  : `overseasStoreStanding('ov-store-1', ${day})`);
const review = (g, day) => J(g, day == null
  ? `overseasStoreReputationReview('ov-store-1')`
  : `overseasStoreReputationReview('ov-store-1', ${day})`);
const snap = g => ev(g, 'JSON.stringify(GAME.state.overseas)');
const hasKey = (g, k) =>
  ev(g, `'${k}' in GAME.state.overseas.stores[0]`);

test('默认开局零变化：长期分中性、回头看暂无，只读不落键', () => {
  const g = createGame();
  load(g, 'overseas.js');
  const before = cash(g);
  expect(standing(g)).toMatchObject({ available: false, tracked: false,
    score: 50, neutralScore: 50, guestFactor: 1 });
  expect(review(g)).toMatchObject({ available: false, episodes: [],
    legacy: null, totalCny: 0, count: 0 });
  expect(ev(g, `overseasStoreGuestFactor('ov-store-1')`)).toBe(1);
  expect(ev(g, 'typeof GAME.sel.overseasStoreStanding')).toBe('function');
  expect(ev(g, 'typeof GAME.sel.overseasStoreGuestFactor')).toBe('function');
  expect(ev(g, 'typeof GAME.sel.overseasStoreReputationReview'))
    .toBe('function');
  expect(ev(g, `'overseas' in GAME.state`)).toBe(false);
  expect(cash(g)).toBe(before);
  // 有店但没做过活动：恒中性、来客零变化、不落新键
  const clean = overseasGame();
  injectOverseas(clean, { debt: 0 });
  const s0 = snap(clean);
  expect(standing(clean)).toMatchObject({ available: true,
    tracked: false, score: 50, guestDelta: 0, guestFactor: 1 });
  expect(standing(clean).text).toContain('还没做过');
  expect(review(clean)).toMatchObject({ episodes: [], legacy: null });
  expect(debtInfo(clean)).toMatchObject({ standingScore: 50,
    standingTracked: false, guestFactor: 1, trafficFactor: 1 });
  expect(ev(clean, 'overseasHTML()')).toContain('本地口碑分 50 分（中性）');
  expect(snap(clean)).toBe(s0);
  expect(hasKey(clean, 'localStanding')).toBe(false);
  expect(hasKey(clean, 'debtReputationBoosts')).toBe(false);
  // 没做过活动的店欠账拖久了还清，也不落长期分键、恒中性
  const owing = overseasGame();
  clearedBand3(owing);
  expect(hasKey(owing, 'localStanding')).toBe(false);
  expect(standing(owing)).toMatchObject({ tracked: false, score: 50 });
  expect(debtInfo(owing).guestFactor).toBe(0.85); // 只按档位收紧
});

test('活动逐笔留档涨长期分，恢复期来客只按档位不叠加', () => {
  const g = overseasGame();
  clearedBand3(g);
  const opts = debtInfo(g).reputationBoostOptions;
  expect(opts.map(o => [o.id, o.standingGain, o.standingScoreAfter]))
    .toEqual([['charity', 10, 60], ['quality', 7, 57],
      ['community', 5, 55]]);
  const r = boost(g, 'charity');
  expect(r).toMatchObject({ ok: true, standingScoreBefore: 50,
    standingScore: 60, standingGain: 10,
    guestFactorBefore: 0.85, guestFactor: 0.9, // 档位第二档，不叠长期分
    trafficFactor: 0.9 });
  expect(r.reputationEpisodeId).toBeTruthy();
  // 逐笔记录带金额/实际提前/动手时档位
  const rec = debtInfo(g).reputationBoostRecords.at(-1);
  expect(rec).toMatchObject({ day: 214, kind: 'charity',
    amountCny: 30000, advanceDays: 7, bandBefore: 3, bandAfter: 2,
    recoveryDaysRemainingBefore: 21, recoveryFullDayBefore: 235,
    recoveryFullDayAfter: 228, standingScoreAfter: 60 });
  expect(standing(g)).toMatchObject({ tracked: true, score: 60,
    guestDelta: 0, guestDeltaRaw: 0.01, guestFactor: 0.9 });
  expect(standing(g).text).toContain('本地口碑分 60 分');
  expect(standing(g).text).toContain('做了本地公益投入涨了 10 分');
  expect(standing(g).text).toContain('长期分不叠加');
  expect(ev(g, `overseasStoreGuestFactor('ov-store-1')`)).toBe(0.9);
  expect(ev(g, `overseasDebtTrafficFactor('ov-store-1')`)).toBe(0.9);
  // 回头看：还没恢复完，只报花费与提前，对照先不算
  const rev = review(g);
  expect(rev.latest).toMatchObject({ startDay: 214, fromBand: 3,
    originalFullDay: 235, currentFullDay: 228, totalCny: 30000,
    advancedDays: 7, boostCount: 1, status: 'recovering',
    completedDay: null, comparison: null });
  expect(rev.latest.text).toContain('一共花了 ¥30,000');
  expect(rev.latest.text).toContain('一共提前了 7 天');
  expect(rev.legacy).toBeNull();
  const html = ev(g, 'overseasHTML()');
  expect(html).toContain('本地口碑分 60 分（中性 50 分）');
  expect(html).toContain('回头看这回赶信誉');
  expect(html).toContain('做完本地口碑分涨到 67 分');
});

test('恢复走完回头看对照：花费/提前/来客少几成，只读不动钱', () => {
  const g = overseasGame();
  clearedBand3(g);
  boost(g, 'charity');   // 提前 7 天，口碑分 60
  boost(g, 'quality');   // 提前 4 天，口碑分 67
  const c = boost(g, 'community'); // 提前 3 天，口碑分 72
  expect(c).toMatchObject({ ok: true, standingScore: 72,
    reputationBand: 1, recoveryDaysRemaining: 7,
    recoveryFullDay: 221, guestFactor: 0.95 });
  ev(g, 'GAME.state.time.day = 221;');
  const s0 = snap(g), cash0 = cash(g);
  const rev = review(g);
  expect(rev).toMatchObject({ totalCny: 65000, count: 3, legacy: null });
  expect(rev.latest).toMatchObject({ status: 'completed',
    completedDay: 221, totalCny: 65000, advancedDays: 14,
    boostCount: 3, originalFullDay: 235, currentFullDay: 221 });
  // 不做活动要缓 21 天：7 天少 15%、7 天少 10%、7 天少 5%，平均少 10%
  // 做了活动实际缓 7 天都在第一档：平均少 5%，少丢约 1.75 天平常来客
  expect(rev.latest.comparison).toEqual({ actualDays: 7,
    counterfactualDays: 21, actualShortfallPct: 5,
    counterfactualShortfallPct: 10, actualGuestDaysLost: 0.35,
    counterfactualGuestDaysLost: 2.1, savedGuestDays: 1.75 });
  expect(rev.latest.text).toContain('来客平均约少 5%');
  expect(rev.latest.text).toContain('来客平均约少 10%');
  expect(rev.latest.text).toContain('少丢了约 1.75 天的平常来客');
  // 回到平常后长期分小幅影响来客：72 分约多 2.2%
  expect(debtInfo(g)).toMatchObject({ reputationBand: 0,
    trafficFactor: 1, standingScore: 72, standingGuestDelta: 0.022,
    guestFactor: 1.022 });
  expect(ev(g, `overseasStoreGuestFactor('ov-store-1')`)).toBe(1.022);
  expect(ev(g, `overseasDebtTrafficFactor('ov-store-1')`)).toBe(1);
  expect(standing(g).text).toContain('来客约多 2.2%');
  // 只读：状态与现金一分不动
  review(g); standing(g); debtInfo(g);
  expect(ev(g, 'overseasHTML()')).toContain('回头看这回赶信誉');
  expect(snap(g)).toBe(s0);
  expect(cash(g)).toBe(cash0);
});

test('合并来客真进逐日账：恢复期按档位，平常后带长期分', () => {
  const g = overseasGame();
  clearedBand3(g);
  boost(g, 'charity'); boost(g, 'quality'); boost(g, 'community');
  ev(g, 'GAME.state.time.day = 221;');
  J(g, 'overseasV256Tick(221)');
  const ledger = J(g, 'overseasOverview()').stores[0].ledger;
  const d215 = ledger.find(e => e.day === 215);
  const d221 = ledger.find(e => e.day === 221);
  expect(d215).toMatchObject({ debtTrafficFactor: 0.95,
    reputationGuestFactor: 0.95, standingScore: 72 }); // 恢复期不叠长期分
  expect(d221).toMatchObject({ debtTrafficFactor: 1,
    reputationGuestFactor: 1.022, standingScore: 72 });
  expect(d221.revenueCny).toBeGreaterThan(0);
});

test('长期分封顶小幅：满分约多 3%、零分约少 3%，收紧期不叠加', () => {
  const g = overseasGame();
  injectOverseas(g, { debt: 0 });
  ev(g, `GAME.state.overseas.stores[0].localStanding =
    { score: 100, updatedDay: 214, history: [] };`);
  expect(debtInfo(g)).toMatchObject({ standingScore: 100,
    standingGuestDelta: 0.03, guestFactor: 1.03 });
  ev(g, `GAME.state.overseas.stores[0].localStanding.score = 0;`);
  expect(debtInfo(g)).toMatchObject({ standingScore: 0,
    standingGuestDelta: -0.03, guestFactor: 0.97 });
  // 收紧到第三档时长期分再低也不叠加，合并封顶少 15%
  const owing = overseasGame();
  injectOverseas(owing, { debt: 100000,
    tranches: [{ day: 124, amountCny: 100000 }] });
  ev(owing, `GAME.state.overseas.stores[0].localStanding =
    { score: 0, updatedDay: 214, history: [] };`);
  expect(debtInfo(owing)).toMatchObject({ reputationBand: 3,
    trafficFactor: 0.85, standingGuestDelta: 0, guestFactor: 0.85 });
  ev(owing, `GAME.state.overseas.stores[0].localStanding.score = 100;`);
  expect(debtInfo(owing).guestFactor).toBe(0.85); // 高分也不洗掉收紧
});

test('欠账跌分：恢复期再欠跌一笔，谈妥展期按档位跌、还清不重复跌', () => {
  const g = overseasGame();
  clearedBand3(g);
  boost(g, 'charity'); // 口碑分 60，还差 14 天
  expect(standing(g).score).toBe(60);
  // 恢复期里又欠上新账：这一轮作罢，长期分跌 4 分
  ev(g, `_ovAddDebt(GAME.state.overseas.stores[0], 100000, 214, 'debt')`);
  expect(standing(g)).toMatchObject({ score: 56 });
  expect(standing(g).lastEvent).toMatchObject({ kind: 'relapse',
    delta: -4, scoreAfter: 56 });
  expect(review(g).latest).toMatchObject({ status: 'interrupted',
    interruptedDay: 214, comparison: null, totalCny: 30000,
    advancedDays: 7 });
  expect(review(g).latest.text).toContain('这一轮恢复作罢');
  expect(debtInfo(g).recoveryActive).toBe(false);
  // 拖到欠满 60 天档谈展期：分数先久不维护回落 2 分到 54，再按第二档跌 8 分到 46 分
  ev(g, 'GAME.state.time.day = 274;');
  const neg = J(g, `GAME.mut.overseas.negotiateDebtExtension('ov-store-1')`);
  expect(neg).toMatchObject({ ok: true, recoveryActive: true,
    reputationBand: 2 });
  expect(standing(g)).toMatchObject({ score: 46 });
  expect(standing(g).lastEvent).toMatchObject({ kind: 'debt',
    delta: -8, scoreAfter: 46 });
  // 展期里还清：不再跌第二回；恢复期来客只按档位
  J(g, `GAME.mut.overseas.injectDebtCapital('ov-store-1')`);
  expect(standing(g).score).toBe(46);
  expect(debtInfo(g)).toMatchObject({ reputationBand: 2,
    trafficFactor: 0.9, guestFactor: 0.9, standingGuestDelta: 0 });
  // 缓完后低分小幅拖来客：46 分约少 0.4%
  ev(g, 'GAME.state.time.day = 288;');
  expect(debtInfo(g)).toMatchObject({ reputationBand: 0,
    standingScore: 46, guestFactor: 0.996 });
  expect(standing(g).text).toContain('来客约少 0.4%');
});

test('久不维护慢慢回落到中性，只读现算不改存档', () => {
  const g = overseasGame();
  clearedBand3(g);
  boost(g, 'charity'); boost(g, 'quality'); boost(g, 'community');
  expect(standing(g).score).toBe(72);
  const s0 = snap(g);
  // 每 30 天回落 1 分：330 天后 61 分，660 天后回到中性
  expect(standing(g, 214 + 330)).toMatchObject({ score: 61,
    guestDeltaRaw: 0.011 });
  expect(standing(g, 214 + 660)).toMatchObject({ score: 50,
    guestDeltaRaw: 0 });
  expect(debtInfo(g, 214 + 660).guestFactor).toBe(1);
  expect(snap(g)).toBe(s0); // 只读不改分数与日子
  // 低分同样慢慢回到中性
  ev(g, `GAME.state.overseas.stores[0].localStanding =
    { score: 38, updatedDay: 214, history: [] };`);
  expect(standing(g, 214 + 360).score).toBe(50);
});

test('现金不够/冷却没到整笔拒绝：不落长期分与小账键', () => {
  const g = overseasGame(200000);
  clearedBand3(g); // 注资后现金剩 ¥100,000
  ev(g, 'GAME.state.money.cash = 29999;');
  const s0 = snap(g);
  expect(boost(g, 'charity').ok).toBe(false);
  expect(snap(g)).toBe(s0);
  expect(hasKey(g, 'localStanding')).toBe(false);
  expect(hasKey(g, 'debtReputationBoosts')).toBe(false);
  // 做成一回后同类冷却拦截，分数与小账都不动
  ev(g, 'GAME.state.money.cash = 5000000;');
  boost(g, 'charity');
  const s1 = snap(g), cash1 = cash(g);
  expect(boost(g, 'charity')).toMatchObject({ ok: false, cooldown: true });
  expect(snap(g)).toBe(s1);
  expect(cash(g)).toBe(cash1);
  expect(standing(g).score).toBe(60);
  expect(review(g).latest.boostCount).toBe(1);
});

test('旧档活动标暂无不编数、不回头补分；存档往返不串店', () => {
  const g = overseasGame();
  injectOverseas(g, { debt: 0 });
  // v2.63 旧档样子：只有逐笔花费/提前，没记当时档位、没小账、没长期分
  ev(g, `GAME.state.overseas.stores[0].debtReputationBoosts =
    { totalCny: 50000, count: 2,
      lastDayByKind: { charity: 200, quality: 200 },
      records: [{ day: 200, kind: 'charity', amountCny: 30000, advanceDays: 7 },
        { day: 200, kind: 'quality', amountCny: 20000, advanceDays: 4 }] };`);
  expect(ev(g, 'overseasRestore()')).toBe(true);
  expect(hasKey(g, 'localStanding')).toBe(false);
  expect(standing(g)).toMatchObject({ tracked: false, score: 50,
    guestFactor: 1 });
  const rev = review(g);
  expect(rev.episodes).toEqual([]);
  expect(rev.legacy).toMatchObject({ count: 2, totalCny: 50000,
    advancedDays: 11, comparison: null });
  expect(rev.legacy.text).toContain('来客对照暂无');
  expect(rev.legacy.records[0].bandBefore).toBeNull();
  expect(ev(g, 'overseasHTML()')).toContain('来客对照暂无');
  // 残缺长期分自愈回中性，不猜分数
  ev(g, `GAME.state.overseas.stores[0].localStanding =
    { score: 'x', updatedDay: 214, history: [] };`);
  expect(ev(g, 'overseasRestore()')).toBe(true);
  expect(hasKey(g, 'localStanding')).toBe(false);
  expect(standing(g).score).toBe(50);
  // 存档往返：分数/小账/对照照旧，第二家店不受影响
  const g2 = overseasGame();
  clearedBand3(g2);
  boost(g2, 'charity'); boost(g2, 'quality'); boost(g2, 'community');
  ev(g2, `var s2 = JSON.parse(JSON.stringify(
      GAME.state.overseas.stores[0]));
    s2.id = 'ov-store-2'; s2.storeNo = 2; s2.marketId = 'bangkok';
    delete s2.localStanding; delete s2.debtReputationBoosts;
    delete s2.debtReputationRecovery;
    GAME.state.overseas.stores.push(s2);
    GAME.state.time.day = 221;`);
  const saved = snap(g2);
  const g3 = overseasGame();
  ev(g3, `GAME.state.overseas = JSON.parse(${JSON.stringify(saved)});
    GAME.state.time.day = 221;`);
  expect(ev(g3, 'overseasRestore()')).toBe(true);
  expect(standing(g3)).toMatchObject({ tracked: true, score: 72,
    guestFactor: 1.022 });
  expect(review(g3).latest).toMatchObject({ status: 'completed',
    totalCny: 65000, advancedDays: 14 });
  expect(review(g3).latest.comparison.savedGuestDays).toBe(1.75);
  const other = J(g3, `overseasStoreStanding('ov-store-2')`);
  expect(other).toMatchObject({ tracked: false, score: 50,
    guestFactor: 1 });
  expect(J(g3, `overseasStoreReputationReview('ov-store-2')`))
    .toMatchObject({ episodes: [], legacy: null, totalCny: 0 });
});
