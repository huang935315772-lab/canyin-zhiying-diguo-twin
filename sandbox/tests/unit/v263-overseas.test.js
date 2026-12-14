/* twin v2.63 · 海外信誉加速恢复（组 3）：
 * 欠账还清、信誉还在慢慢缓的店，老板可亲手做三类事把
 * 完全恢复往前赶：本地公益投入 ¥30,000 提前 7 天（同类
 * 隔 14 天）、品控投入 ¥20,000 提前 4 天（隔 7 天）、
 * 本地口碑活动 ¥15,000 提前 3 天（隔 7 天）；不同类同
 * 一天可各做一回，提前封顶不超过还差的天数，信誉最多
 * 回到平常。钱真扣公司现金，不动店里口袋、不记欠账，
 * 逐店累计进贡献与本月账，不双计。还欠着账时（谈妥展
 * 期也算）一律拦截，不能靠活动洗掉收紧；信誉回到平常
 * 后入口关闭并明示无需。现金不够、冷却没到整笔拒绝零
 * 副作用；默认开局零变化、没做过活动不落新键。加载同
 * v262。 */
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
/* 新加坡店样本，同 v262；pocket 为店里口袋周转金（预拨
 * 同额记账，贡献照样对平）。 */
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
const store1 = g => J(g, 'overseasOverview()').stores[0];
const hasBoostKey = g =>
  ev(g, `'debtReputationBoosts' in GAME.state.overseas.stores[0]`);
const hasRecoveryKey = g =>
  ev(g, `'debtReputationRecovery' in GAME.state.overseas.stores[0]`);
const snap = g => ev(g, 'JSON.stringify(GAME.state.overseas)');

test('默认开局零变化：只读不落键，没店/种类不对整笔拒绝', () => {
  const g = createGame();
  load(g, 'overseas.js');
  const before = cash(g);
  J(g, 'overseasOverview()');
  const rep = J(g, `overseasStoreReputation('ov-store-1')`);
  expect(rep).toMatchObject({ available: false,
    reputationBoostEligible: false, reputationBoostTotalCny: 0,
    reputationBoostOptions: [] });
  expect(J(g, `GAME.mut.overseas.boostReputation('ov-store-1', 'charity')`).ok)
    .toBe(false);
  expect(ev(g, 'overseasHTML()')).not.toContain('boostReputation');
  expect(ev(g, `'overseas' in GAME.state`)).toBe(false);
  expect(cash(g)).toBe(before);
  expect(ev(g, 'typeof GAME.mut.overseas.boostReputation')).toBe('function');
  expect(ev(g, 'typeof overseasBoostReputation')).toBe('function');
  // 有店但种类不对：零副作用、不落新键
  const g2 = overseasGame();
  clearedBand3(g2);
  const s0 = snap(g2), c0 = cash(g2);
  const bad = J(g2, `GAME.mut.overseas.boostReputation('ov-store-1', 'ad')`);
  expect(bad.ok).toBe(false);
  expect(bad.reason).toContain('本地公益投入');
  expect(snap(g2)).toBe(s0);
  expect(cash(g2)).toBe(c0);
  expect(hasBoostKey(g2)).toBe(false);
});

test('公益投入提前一档：真扣公司现金、不动口袋，贡献与本月账不双计', () => {
  const g = overseasGame();
  clearedBand3(g);
  const contrib0 = J(g, `overseasStoreContribution('ov-store-1')`);
  expect(contrib0.balanced).toBe(true);
  expect(contrib0.reputationBoostTotalCny).toBe(0);
  // 只读预览：三类花费/冷却/预计写清，不落键
  const opts = debtInfo(g).reputationBoostOptions;
  expect(opts.map(o => [o.id, o.costCny, o.advanceDays, o.cooldownDays,
    o.canDo])).toEqual([
    ['charity', 30000, 7, 14, true],
    ['quality', 20000, 4, 7, true],
    ['community', 15000, 3, 7, true]]);
  expect(opts[0]).toMatchObject({ effectiveAdvanceDays: 7,
    reputationBandAfter: 2, trafficFactorAfter: 0.9,
    recoveryDaysRemainingAfter: 14, recoveryFullDayAfter: 228,
    completesRecovery: false });
  expect(hasBoostKey(g)).toBe(false);
  const cash0 = cash(g);
  const r = boost(g, 'charity');
  expect(r).toMatchObject({ ok: true, kind: 'charity',
    kindLabel: '本地公益投入', costCny: 30000, advanceDays: 7,
    effectiveAdvanceDays: 7, cooldownDays: 14, nextAvailableDay: 228,
    trafficFactorBefore: 0.85, trafficFactor: 0.9,
    reputationBandBefore: 3, reputationBand: 2,
    recoveryDaysRemainingBefore: 21, recoveryDaysRemaining: 14,
    recoveryFullDay: 228, recoveryComplete: false,
    reputationBoostTotalCny: 30000, reputationBoostCount: 1 });
  expect(r.text).toContain('提前了 7 天');
  expect(cash(g)).toBe(cash0 - 30000); // 公司现金真扣
  expect(store1(g).workingCapital.cashCny).toBe(50000); // 口袋没动
  expect(store1(g).debtCny).toBe(0); // 不记欠账
  expect(debtInfo(g)).toMatchObject({ reputationBand: 2,
    trafficFactor: 0.9, premiumUpliftRate: 0.05,
    recoveryStartDay: 207, recoveryDaysRemaining: 14,
    recoveryFullDay: 228, reputationBoostEligible: true,
    reputationBoostTotalCny: 30000, reputationBoostCount: 1 });
  expect(ev(g, `overseasDebtTrafficFactor('ov-store-1')`)).toBe(0.9);
  const contrib = J(g, `overseasStoreContribution('ov-store-1')`);
  expect(contrib.balanced).toBe(true);
  expect(contrib.reputationBoostTotalCny).toBe(30000);
  expect(contrib.contributionCny).toBe(contrib0.contributionCny - 30000);
  expect(contrib.settledCashCny).toBe(contrib0.settledCashCny - 30000);
  // 本月单列：把结算水位退到上月末，本月只剩这笔活动花费
  ev(g, 'GAME.state.overseas.stores[0].lastSettledDay = 211;');
  const month = J(g, `overseasStoreMonth('ov-store-1')`);
  // 本月现金变化 = 注资下拨 -¥100,000 - 公益投入 ¥30,000
  expect(month).toMatchObject({ available: true, transferInCny: 100000,
    reputationBoostCny: 30000, cashChangeWithTransfersCny: -130000 });
});

test('品控与口碑按天数提前，不同类同一天可叠，同类冷却拦截', () => {
  const g = overseasGame();
  clearedBand3(g);
  const q = boost(g, 'quality');
  expect(q).toMatchObject({ ok: true, costCny: 20000,
    effectiveAdvanceDays: 4, reputationBand: 3, trafficFactor: 0.85,
    recoveryDaysRemaining: 17, recoveryFullDay: 231,
    nextAvailableDay: 221 });
  const c = boost(g, 'community');
  expect(c).toMatchObject({ ok: true, costCny: 15000,
    effectiveAdvanceDays: 3, reputationBand: 2, trafficFactor: 0.9,
    recoveryDaysRemaining: 14, recoveryFullDay: 228 });
  // 同类冷却没到：整笔拒绝零副作用
  const s0 = snap(g), cash0 = cash(g);
  const again = boost(g, 'quality');
  expect(again).toMatchObject({ ok: false, cooldown: true });
  expect(again.reason).toContain('2026年12月10日之后再做');
  expect(snap(g)).toBe(s0);
  expect(cash(g)).toBe(cash0);
  // 公益还没做过，同一天照样能做；三类叠完提前 14 天
  const ch = boost(g, 'charity');
  expect(ch).toMatchObject({ ok: true, reputationBand: 1,
    trafficFactor: 0.95, recoveryDaysRemaining: 7,
    recoveryFullDay: 221, reputationBoostTotalCny: 65000,
    reputationBoostCount: 3 });
  // 冷却到期（第 221 天）品控可再做，正好赶完最后一档
  ev(g, 'GAME.state.time.day = 221;');
  expect(debtInfo(g)).toMatchObject({ reputationBand: 0,
    recoveryActive: false }); // 自然也缓完了
  const late = boost(g, 'quality');
  expect(late).toMatchObject({ ok: false, already: true });
  expect(late.reason).toContain('无需再做');
});

test('冷却到期真能再做：隔 7 天品控第二回', () => {
  const g = overseasGame();
  clearedBand3(g);
  boost(g, 'quality'); // 还差 17 天，完全恢复第 231 天
  ev(g, 'GAME.state.time.day = 220;');
  expect(boost(g, 'quality')).toMatchObject({ ok: false, cooldown: true });
  ev(g, 'GAME.state.time.day = 221;');
  // 自然缓了一档（还差 10 天），品控再提前 4 天
  expect(debtInfo(g)).toMatchObject({ reputationBand: 2,
    recoveryDaysRemaining: 10, recoveryFullDay: 231 });
  const r = boost(g, 'quality');
  expect(r).toMatchObject({ ok: true, effectiveAdvanceDays: 4,
    reputationBand: 1, trafficFactor: 0.95,
    recoveryDaysRemaining: 6, recoveryFullDay: 227,
    reputationBoostTotalCny: 40000, reputationBoostCount: 2 });
});

test('还欠着账不能靠活动洗掉收紧：未谈展期与展期中都拦截', () => {
  const g = overseasGame();
  injectOverseas(g, { debt: 100000, pocket: 50000,
    tranches: [{ day: 124, amountCny: 100000 }] });
  expect(debtInfo(g)).toMatchObject({ reputationBand: 3,
    trafficFactor: 0.85, reputationBoostEligible: false });
  expect(debtInfo(g).reminder).toContain('也不能把信誉提前缓回来');
  const s0 = snap(g), cash0 = cash(g);
  const r = boost(g, 'charity');
  expect(r.ok).toBe(false);
  expect(r.reason).toContain('还欠着 ¥100,000');
  expect(r.reason).toContain('先把欠账还清');
  expect(snap(g)).toBe(s0);
  expect(cash(g)).toBe(cash0);
  expect(hasBoostKey(g)).toBe(false);
  expect(debtInfo(g).trafficFactor).toBe(0.85); // 收紧照旧
  // 谈妥展期、信誉开始缓，但还欠着账：照样不能做
  const neg = J(g, `GAME.mut.overseas.negotiateDebtExtension('ov-store-1')`);
  expect(neg).toMatchObject({ ok: true, recoveryActive: true });
  const s1 = snap(g), cash1 = cash(g);
  const r2 = boost(g, 'community');
  expect(r2.ok).toBe(false);
  expect(r2.reason).toContain('已经谈妥展期');
  expect(snap(g)).toBe(s1);
  expect(cash(g)).toBe(cash1);
  expect(hasBoostKey(g)).toBe(false);
  // 展期里把欠账还清后，恢复期里就能做了
  J(g, `GAME.mut.overseas.injectDebtCapital('ov-store-1')`);
  expect(debtInfo(g).reputationBoostEligible).toBe(true);
  expect(boost(g, 'community')).toMatchObject({ ok: true,
    recoveryDaysRemaining: 18, recoveryFullDay: 232 });
});

test('封顶不超平常：提前到平常为止，缓完入口关闭明示无需', () => {
  const g = overseasGame();
  clearedBand3(g);
  ev(g, 'GAME.state.time.day = 228;'); // 还差 7 天、第一档
  expect(debtInfo(g)).toMatchObject({ reputationBand: 1,
    trafficFactor: 0.95, recoveryDaysRemaining: 7 });
  const r = boost(g, 'charity');
  expect(r).toMatchObject({ ok: true, effectiveAdvanceDays: 7,
    reputationBand: 0, trafficFactor: 1, recoveryActive: false,
    recoveryDaysRemaining: 0, recoveryFullDay: 228,
    recoveryComplete: true });
  expect(hasRecoveryKey(g)).toBe(false);
  expect(debtInfo(g)).toMatchObject({ reputationBand: 0,
    trafficFactor: 1, premiumUpliftRate: 0,
    reputationBoostEligible: false });
  const s0 = snap(g), cash0 = cash(g);
  const again = boost(g, 'quality');
  expect(again).toMatchObject({ ok: false, already: true });
  expect(again.reason).toContain('已经回到平常');
  expect(again.reason).toContain('无需再做');
  expect(snap(g)).toBe(s0);
  expect(cash(g)).toBe(cash0);
  // 超额提前只算还差的天数：还差 3 天做公益（能提前 7 天）
  const g2 = overseasGame();
  clearedBand3(g2);
  ev(g2, 'GAME.state.time.day = 232;');
  expect(debtInfo(g2).recoveryDaysRemaining).toBe(3);
  const opt = debtInfo(g2).reputationBoostOptions[0];
  expect(opt).toMatchObject({ effectiveAdvanceDays: 3,
    completesRecovery: true, trafficFactorAfter: 1,
    recoveryFullDayAfter: 232 });
  const r2 = boost(g2, 'charity');
  expect(r2).toMatchObject({ ok: true, advanceDays: 7,
    effectiveAdvanceDays: 3, trafficFactor: 1,
    recoveryComplete: true, recoveryFullDay: 232 });
  expect(ev(g2, `overseasDebtTrafficFactor('ov-store-1', 240)`)).toBe(1);
});

test('现金不够整笔拒绝零副作用；信誉平常与关店也不落键', () => {
  const g = overseasGame(200000);
  clearedBand3(g); // 注资后现金剩 ¥100,000
  ev(g, 'GAME.state.money.cash = 29999;');
  const s0 = snap(g);
  const r = boost(g, 'charity'); // 要 ¥30,000
  expect(r.ok).toBe(false);
  expect(r.reason).toContain('什么都没动');
  expect(snap(g)).toBe(s0);
  expect(cash(g)).toBe(29999);
  expect(hasBoostKey(g)).toBe(false);
  expect(debtInfo(g).recoveryDaysRemaining).toBe(21);
  // 便宜一档的口碑活动做得起
  expect(boost(g, 'community')).toMatchObject({ ok: true,
    recoveryDaysRemaining: 18 });
  expect(cash(g)).toBe(14999);
  // 从没欠账、信誉平常：无需再做，不落键
  const clean = overseasGame();
  injectOverseas(clean, { debt: 0 });
  const s1 = snap(clean), cash1 = cash(clean);
  const r2 = boost(clean, 'charity');
  expect(r2).toMatchObject({ ok: false, already: true });
  expect(r2.reason).toContain('无需再做');
  expect(snap(clean)).toBe(s1);
  expect(cash(clean)).toBe(cash1);
  expect(hasBoostKey(clean)).toBe(false);
  // 关了的店即使还在恢复期也不做
  const closed = overseasGame();
  clearedBand3(closed);
  ev(closed, `GAME.state.overseas.stores[0].status = 'closed';`);
  const s2 = snap(closed);
  expect(boost(closed, 'charity').ok).toBe(false);
  expect(snap(closed)).toBe(s2);
  expect(hasBoostKey(closed)).toBe(false);
});

test('店卡界面：恢复期三入口带预计，欠账期拦截，缓完明示无需', () => {
  const g = overseasGame();
  clearedBand3(g);
  const html = ev(g, 'overseasHTML()');
  expect(html).toContain('本地信誉还在慢慢缓过来');
  expect(html).toContain(
    `GAME.mut.overseas.boostReputation('ov-store-1','charity')`);
  expect(html).toContain('做本地公益投入（花 ¥30,000，公司现金）');
  expect(html).toContain('预计完全恢复提前 7 天');
  expect(html).toContain('做完本地信誉收得紧，来客约少 10%');
  expect(html).toContain('还差 14 天，到2026年12月17日完全回到平常');
  expect(html).toContain('做品控投入（花 ¥20,000，公司现金）');
  expect(html).toContain('做本地口碑活动（花 ¥15,000，公司现金）');
  expect(html).toContain('钱从公司现金出，不动店里口袋');
  // 做完公益后同类冷却在界面明示，按钮收起
  boost(g, 'charity');
  const html2 = ev(g, 'overseasHTML()');
  expect(html2).toContain('本地公益投入2026年12月3日刚做过');
  expect(html2).toContain('2026年12月17日之后再做');
  expect(html2).not.toContain(`boostReputation('ov-store-1','charity')`);
  expect(html2).toContain(`boostReputation('ov-store-1','quality')`);
  expect(html2).toContain('赶信誉已经一共花过 ¥30,000');
  // 还欠着账：没有活动入口，明示先还清
  const owing = overseasGame();
  injectOverseas(owing, { debt: 100000,
    tranches: [{ day: 124, amountCny: 100000 }] });
  const html3 = ev(owing, 'overseasHTML()');
  expect(html3).not.toContain('boostReputation');
  expect(html3).toContain('还欠着账时，做本地公益、品控投入或本地口碑活动');
  expect(html3).toContain('先把欠账还清');
  // 缓完后入口关闭并明示无需
  ev(g, 'GAME.state.time.day = 228;');
  J(g, 'overseasV256Tick(228)');
  const html4 = ev(g, 'overseasHTML()');
  expect(html4).not.toContain('boostReputation');
  expect(html4).toContain('本地信誉已经回到平常');
  expect(html4).toContain('眼下无需再做本地公益、品控投入或本地口碑活动');
  // 从没欠账的店不出现活动入口
  const clean = overseasGame();
  injectOverseas(clean, { debt: 0 });
  expect(ev(clean, 'overseasHTML()')).not.toContain('boostReputation');
});

test('加速真进逐日账；存档往返冷却与累计不串，旧档不落键', () => {
  const g = overseasGame();
  clearedBand3(g);
  boost(g, 'charity'); // 第 214 天提前到第二档
  ev(g, 'GAME.state.time.day = 215;');
  J(g, 'overseasV256Tick(215)');
  expect(store1(g).ledger.at(-1)).toMatchObject({ day: 215,
    debtTrafficFactor: 0.9, debtReputationBand: 2,
    debtRecoveryDaysRemaining: 13, localPremiumRate: 0.3 });
  // 存档往返：整份状态序列化再读回，冷却/累计/恢复都照旧
  const saved = snap(g);
  const g2 = overseasGame();
  ev(g2, `GAME.state.overseas = JSON.parse(${JSON.stringify(saved)});
    GAME.state.time.day = 215;`);
  expect(ev(g2, 'overseasRestore()')).toBe(true);
  expect(debtInfo(g2)).toMatchObject({ reputationBand: 2,
    recoveryDaysRemaining: 13, reputationBoostTotalCny: 30000,
    reputationBoostCount: 1 });
  expect(boost(g2, 'charity')).toMatchObject({ ok: false, cooldown: true });
  expect(boost(g2, 'quality')).toMatchObject({ ok: true,
    recoveryDaysRemaining: 9, reputationBoostTotalCny: 50000 });
  expect(J(g2, `overseasStoreContribution('ov-store-1')`).balanced).toBe(true);
  // 残缺的加速记录自愈：认不出的种类丢掉，累计按记录对齐
  ev(g2, `GAME.state.overseas.stores[0].debtReputationBoosts =
    { totalCny: 'x', count: -1, lastDayByKind: { charity: 214, ad: 214 },
      records: [{ day: 214, kind: 'charity', amountCny: 30000, advanceDays: 7 },
        { day: 214, kind: 'ad', amountCny: 99999, advanceDays: 99 }] };`);
  expect(ev(g2, 'overseasRestore()')).toBe(true);
  expect(debtInfo(g2)).toMatchObject({ reputationBoostTotalCny: 30000,
    reputationBoostCount: 1 });
  // 旧档没做过活动：恢复照读，不补新键
  const old = overseasGame();
  injectOverseas(old, { debt: 0 });
  ev(old, `GAME.state.overseas.stores[0].debtReputationRecovery =
    { startDay: 207, fromBand: 2, reason: 'cleared' };`);
  expect(ev(old, 'overseasRestore()')).toBe(true);
  expect(hasBoostKey(old)).toBe(false);
  expect(debtInfo(old)).toMatchObject({ recoveryActive: true,
    reputationBoostEligible: true, reputationBoostTotalCny: 0 });
});
