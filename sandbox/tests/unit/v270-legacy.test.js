/* twin v2.70 · 遗留收尾两件：
 * 一、票据/担保金额草稿刷新保留选项：界面多「记住我
 * 填的数」，默认不勾、不勾行为与 v2.69 完全一致（草
 * 稿只在同一次游玩内存里、刷新读档回 ¥100,000 /
 * ¥200,000、不落键）；勾上后两份草稿随账保存、改数
 * 同步更新、刷新/读档恢复勾选与两个数（填错原样恢
 * 复）；取消勾选清掉已存草稿（只为记住草稿落的键整
 * 键清掉，已办的票据不动）；旧档没这一项/残缺照常
 * 读、默认不勾，存档格式仍为 1。
 * 二、海外归档总区间明细：更早折进总区间的
 * 那一段明示轮数、起止日子、这一段总花费、总提前、
 * 走完/作罢/没走完各几轮与来客对照汇总，店卡归档
 * 折叠区展示；逐轮条目顺带记花费/提前/对照、折进
 * 总区间累进 olderDetail，体积有界。旧档早先已折进
 * 总区间、当时没记下这一段花费的标暂无，不拿全部
 * 归档总数往回推，那段话另明示全部归档轮次的总花
 * 费、总提前与对照汇总（读现有累计字段）。
 * 本文件按新口径覆盖 v269 海外体积用例的键数/条目
 * 形状/体积界断言（归档键 24→25、ranges 条目 3 格
 * →11 格、体积界 1400→3000）；旧测试文件由集成组
 * 统一同步，本文件不改旧文件。加载同 v269。 */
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
const ARCH = /状态机|决策引擎|规则引擎|模型口径|内部模型|工作台皮肤|LLM|GOAP/;

/* ---------- 一、金额草稿刷新保留选项 ---------- */
function scfGame() {
  const g = createGame();
  for (const f of ['founder/founder.js', 'founder/founder2.js',
    'kitchen/kitchen.js', 'scfinance.js', 'capital/capital.js']) load(g, f);
  ev(g, `seedTalent();
    GAME.state.stores.list = Array.from({ length: 30 }, (_, i) => ({
      id: i + 1, name: '行无疆·广州' + (i + 1) + '店', city: '广州', zone: '天河',
      kind: '快餐', area: 200, seats: 60, health: 88, revenue: 9000, profit: 900,
      rating: 4.6, mgr: '马俊杰', staff: 12, status: '营业中' }));
    GAME.state.stores.total = 30; GAME.state.stores.gz = 30;
    GAME.state.stores.byCity = { '广州': 30 };
    GAME.state.money.cash = 90000000; capState();
    GAME.state.money.cash = 10000000;
    kitchenState();
    GAME.state.franchise = { stores: [
      { id: 'FRS1', name: '行无疆·客村加盟店', state: '营业中', arrears: 0,
        estRev: 120000, inspectAvg: 85, inspectCount: 3 } ] };`);
  return g;
}

test('草稿默认不勾零变化：勾选框摆着没勾，填数不落键、读档回预设数', () => {
  const g = scfGame();
  const cash0 = cash(g);
  const html = ev(g, 'scfinanceHTML()');
  expect(html).toContain('id="scfRememberAmountDraft" type="checkbox"');
  expect(html).toContain('记住我填的数');
  expect(html).toContain('onchange="scfSetAmountDraftRememberUI(this.checked)"');
  expect(html).not.toContain('id="scfRememberAmountDraft" type="checkbox" checked');
  expect(html).not.toMatch(ARCH);
  expect(ev(g, 'scfAmountDraftRememberUI()')).toBe(false);
  expect(J(g, 'scfinanceOverview()').amountDraftRemember).toBe(false);
  J(g, `scfNoteAmountUI('345678')`);
  J(g, `scfGuaranteeAmountUI('765432')`);
  expect(ev(g, 'GAME.state.scfinance')).toBeUndefined();
  expect(ev(g, 'JSON.stringify(GAME.state)')).not.toContain('amountDraft');
  expect(cash(g)).toBe(cash0);
  /* 刷新/读档：没勾就回 ¥100,000 / ¥200,000，同 v2.69 */
  expect(ev(g, 'scfinanceRestore()')).toBe(false);
  expect(J(g, 'scfAmountDraftUI()'))
    .toEqual({ noteAmount: '100000', guaranteeAmount: '200000' });
  expect(ev(g, 'scfAmountDraftRememberUI()')).toBe(false);
  expect(ev(g, 'GAME.state.scfinance')).toBeUndefined();
});

test('勾选记住：草稿随账保存、改数同步，刷新读档恢复勾选与两个数', () => {
  const g = scfGame();
  const cash0 = cash(g);
  J(g, `scfNoteAmountUI('345678')`);
  J(g, `scfGuaranteeAmountUI('765432')`);
  expect(J(g, 'GAME.mut.scfinance.setAmountDraftRemember(true)'))
    .toEqual({ remember: true, noteAmount: '345678', guaranteeAmount: '765432' });
  expect(J(g, 'GAME.state.scfinance.amountDraft'))
    .toEqual({ remember: true, noteAmount: '345678', guaranteeAmount: '765432' });
  expect(ev(g, 'scfAmountDraftRememberUI()')).toBe(true);
  expect(J(g, 'scfinanceOverview()').amountDraftRemember).toBe(true);
  const html = ev(g, 'scfinanceHTML()');
  expect(html).toContain('id="scfRememberAmountDraft" type="checkbox" checked');
  expect(html).not.toMatch(ARCH);
  /* 勾着改数（填数与快捷档位）同步更新已存草稿 */
  J(g, `scfNoteAmountUI('400000')`);
  J(g, 'scfSetGuaranteeAmountUI(500000)');
  expect(J(g, 'GAME.state.scfinance.amountDraft'))
    .toEqual({ remember: true, noteAmount: '400000', guaranteeAmount: '500000' });
  expect(cash(g)).toBe(cash0);

  /* 刷新 = 存档往返后新一页读档：勾选与两个数都回来 */
  const saved = ev(g, 'JSON.stringify(GAME.state.scfinance)');
  const g2 = scfGame();
  ev(g2, `GAME.state.scfinance = JSON.parse(${JSON.stringify(saved)});`);
  expect(ev(g2, 'scfinanceRestore()')).toBe(true);
  expect(ev(g2, 'scfAmountDraftRememberUI()')).toBe(true);
  expect(J(g2, 'scfAmountDraftUI()'))
    .toEqual({ noteAmount: '400000', guaranteeAmount: '500000' });
  const html2 = ev(g2, 'scfinanceHTML()');
  expect(html2).toContain('id="scfRememberAmountDraft" type="checkbox" checked');
  expect(html2).toContain('value="400000"');
  expect(html2).toContain('value="500000"');
  expect(html2).toContain('这张票面额 ¥400,000');
  expect(html2).toContain('这笔担保 ¥500,000');
});

test('勾选记住填错的数：原样保存恢复，预览继续明说问题', () => {
  const g = scfGame();
  J(g, `scfNoteAmountUI('abc')`);
  J(g, `scfGuaranteeAmountUI('3000001')`);
  J(g, 'scfSetAmountDraftRememberUI(true)');
  const saved = ev(g, 'JSON.stringify(GAME.state.scfinance)');
  const g2 = scfGame();
  ev(g2, `GAME.state.scfinance = JSON.parse(${JSON.stringify(saved)});`);
  expect(ev(g2, 'scfinanceRestore()')).toBe(true);
  expect(J(g2, 'scfAmountDraftUI()'))
    .toEqual({ noteAmount: 'abc', guaranteeAmount: '3000001' });
  const html = ev(g2, 'scfinanceHTML()');
  expect(html).toContain('value="abc"');
  expect(html).toContain('value="3000001"');
  expect(html).toContain('你填的不是数字');
  expect(html).toContain('超过了上限');
  expect(html).not.toMatch(ARCH);
});

test('取消勾选清已存草稿：只为记住落的键整键清掉，这一局框里的数先留着', () => {
  const g = scfGame();
  J(g, `scfNoteAmountUI('345678')`);
  J(g, `scfGuaranteeAmountUI('765432')`);
  J(g, 'scfSetAmountDraftRememberUI(true)');
  expect(ev(g, 'GAME.state.scfinance')).toBeTruthy();
  expect(J(g, 'scfSetAmountDraftRememberUI(false)'))
    .toEqual({ remember: false, noteAmount: '345678', guaranteeAmount: '765432' });
  expect(ev(g, 'GAME.state.scfinance')).toBeUndefined();
  expect(ev(g, 'JSON.stringify(GAME.state)')).not.toContain('amountDraft');
  expect(J(g, 'scfAmountDraftUI()'))
    .toEqual({ noteAmount: '345678', guaranteeAmount: '765432' });
  expect(ev(g, 'scfinanceHTML()'))
    .not.toContain('id="scfRememberAmountDraft" type="checkbox" checked');
  /* 取消后再填数不落键，读档回预设数 */
  J(g, `scfNoteAmountUI('111111')`);
  expect(ev(g, 'GAME.state.scfinance')).toBeUndefined();
  expect(ev(g, 'scfinanceRestore()')).toBe(false);
  expect(J(g, 'scfAmountDraftUI()'))
    .toEqual({ noteAmount: '100000', guaranteeAmount: '200000' });
});

test('取消勾选不动已办的事：票据留着，只清草稿，读档回预设数', () => {
  const g = scfGame();
  J(g, `scfNoteAmountUI('345678')`);
  J(g, 'scfSetAmountDraftRememberUI(true)');
  const r = J(g, `GAME.mut.scfinance.issueNote('sup-meat', 123456, 90)`);
  expect(r.ok).toBe(true);
  J(g, 'scfSetAmountDraftRememberUI(false)');
  expect(ev(g, `'amountDraft' in GAME.state.scfinance`)).toBe(false);
  expect(J(g, 'scfinanceOverview()').notes).toHaveLength(1);
  expect(ev(g, 'scfinanceRestore()')).toBe(true);
  expect(J(g, 'scfAmountDraftUI()'))
    .toEqual({ noteAmount: '100000', guaranteeAmount: '200000' });
  expect(ev(g, 'scfAmountDraftRememberUI()')).toBe(false);
  expect(ev(g, 'scfinanceHTML()')).toContain('¥123,456');
});

test('旧档没记下/残缺草稿照常读：默认不勾回预设数，新开局清已存草稿', () => {
  const g = scfGame();
  J(g, `scfNoteAmountUI('345678')`);
  ev(g, `GAME.state.scfinance = {
    notes: [{ id: 'note-1', supId: 'sup-meat', supName: '肉类供应商', amount: 123456,
      issueDay: 200, termDays: 90, dueDay: 290, status: '未到期',
      penaltyOwed: 0, penaltyPaid: 0, paidDay: null }],
    guarantees: [], trust: null, log: [], lastDay: 214, lastTickDay: 214, seq: 1 };`);
  expect(ev(g, 'scfinanceRestore()')).toBe(true);
  expect(J(g, 'scfAmountDraftUI()'))
    .toEqual({ noteAmount: '100000', guaranteeAmount: '200000' });
  expect(ev(g, 'scfAmountDraftRememberUI()')).toBe(false);

  const g2 = scfGame();
  ev(g2, `GAME.state.scfinance = { notes: [], guarantees: [], trust: null,
    log: [], lastDay: 214, lastTickDay: 214, seq: 0,
    amountDraft: { remember: true, noteAmount: {}, guaranteeAmount: '500000' } };`);
  expect(ev(g2, 'scfinanceRestore()')).toBe(true);
  expect(ev(g2, `'amountDraft' in GAME.state.scfinance`)).toBe(false);
  expect(J(g2, 'scfAmountDraftUI()'))
    .toEqual({ noteAmount: '100000', guaranteeAmount: '200000' });
  expect(ev(g2, 'scfAmountDraftRememberUI()')).toBe(false);

  /* 新开局重置：回预设数、不勾，已存草稿一并清掉 */
  const g3 = scfGame();
  J(g3, `scfNoteAmountUI('345678')`);
  J(g3, 'scfSetAmountDraftRememberUI(true)');
  expect(J(g3, 'GAME.mut.scfinance.resetAmountDraft()'))
    .toEqual({ noteAmount: '100000', guaranteeAmount: '200000' });
  expect(ev(g3, 'scfAmountDraftRememberUI()')).toBe(false);
  expect(ev(g3, 'GAME.state.scfinance')).toBeUndefined();
});

/* ---------- 二、海外归档总区间明细 ---------- */
function overseasGame(cashYuan = 5000000) {
  const g = createGame();
  load(g, 'overseas.js');
  ev(g, `GAME.state.money.cash = ${cashYuan}; GAME.state.money.loan = 0;`);
  return g;
}
function injectOverseas(g) {
  ev(g, `GAME.state.overseas = {
    stores: [{ id: 'ov-store-1', storeNo: 1, marketId: 'singapore',
      status: 'open', openedDay: 100, openCost: 150000,
      rentMonth: 98000, laborMonth: 26000,
      debtCny: 0, debtTranches: [],
      receivableCny: 0, lastSettledDay: 214, regionSetupAllocCny: 0,
      workingCashCny: 0, advanceOutstandingCny: 0,
      advanceGivenCny: 0, advanceRecalledCny: 0,
      advanceAutoRepaidCny: 0, advanceRecords: [], localSupply: null,
      ledger: [],
      totals: { days: 64, revenueCny: 2600000, costCny: 1300000,
        netCny: 1300000, cashDeltaCny: 1300000 } }],
    supplies: [],
    prep: { marketId: 'singapore', status: 'ready', spent: 800000,
      openedStoreId: 'ov-store-1', history: [] },
    prepHistory: [], store: null, supply: null, log: [],
    lastTickDay: 214, seq: 3 };`);
}
const review = g => J(g, `overseasStoreReputationReview('ov-store-1')`);
const store = g => J(g, 'GAME.state.overseas.stores[0]');
const setBoosts = (g, boosts) => ev(g,
  `GAME.state.overseas.stores[0].debtReputationBoosts = ${JSON.stringify(boosts)};`);
const episode = (startDay) => ({
  id: `ep-${startDay}-1`, startDay, fromBand: 1, reason: 'cleared',
  snapshotKnown: true, originalFullDay: startDay + 14,
  currentFullDay: startDay + 7, totalCny: 30000, advancedDays: 7,
  boostCount: 1, completedDay: startDay + 7, interruptedDay: null,
  boosts: [{ day: startDay, kind: 'charity', amountCny: 30000,
    advanceDays: 7, bandBefore: 1, bandAfter: 0 }],
});
const retained24 = (from = 500) =>
  Array.from({ length: 24 }, (_, i) => episode(from + i * 10));

test('总区间明细记全：轮数/起止/总花费/总提前/对照汇总，店卡折叠区展示', () => {
  const g = overseasGame();
  injectOverseas(g);
  const eps = Array.from({ length: 100 }, (_, i) => episode(10 + i * 10));
  setBoosts(g, { totalCny: 100 * 30000, count: 100, lastDayByKind: {},
    records: [], episodes: eps });
  expect(ev(g, 'overseasRestore()')).toBe(true);
  const arc = store(g).debtReputationBoosts.episodeArchive;
  expect(arc).toMatchObject({ count: 76, olderRangeCount: 28,
    olderFirstStartDay: 10, olderLastEndDay: 287 });
  expect(arc.ranges).toHaveLength(48);
  expect(arc.ranges[0]).toEqual([290, 297, 0, 30000, 7, 7, 14, 0, 35, 0, 25]);
  expect(arc.olderDetail).toMatchObject({ known: true,
    totalCny: 28 * 30000, advancedDays: 28 * 7,
    completedCount: 28, interruptedCount: 0, unfinishedCount: 0,
    comparisonCount: 28, comparisonActualDays: 28 * 7,
    comparisonCounterfactualDays: 28 * 14,
    comparisonActualGuestDaysLostX100: 0,
    comparisonCounterfactualGuestDaysLostX100: 28 * 35 });
  expect(Object.keys(arc)).toHaveLength(25);
  expect(JSON.stringify(arc).length).toBeLessThan(3000);

  const view = review(g).episodeArchive;
  expect(view.olderRange).toMatchObject({ count: 28,
    earliestStartDay: 10, latestEndDay: 287, detailKnown: true,
    totalCny: 840000, advancedDays: 196,
    completedCount: 28, interruptedCount: 0, unfinishedCount: 0,
    comparisonCount: 28, comparisonKnown: true,
    archiveCount: 76, archiveTotalCny: 2280000,
    archiveAdvancedDays: 532, archiveComparisonCount: 76 });
  expect(view.olderRange.comparison).toMatchObject({ count: 28,
    actualDays: 196, counterfactualDays: 392,
    actualGuestDaysLost: 0, counterfactualGuestDaysLost: 9.8,
    savedGuestDays: 9.8, actualShortfallPct: 0,
    counterfactualShortfallPct: 2.5,
    actualShortfallPctMin: 0, actualShortfallPctMax: 0,
    counterfactualShortfallPctMin: 2.5,
    counterfactualShortfallPctMax: 2.5 });
  expect(view.text).toContain(
    '更早的 28 轮只留合起来的日子：从2026年5月13日开始、到2027年2月14日结束，不再逐轮列。');
  expect(view.text).toContain(
    '这更早的 28 轮一共花了 ¥840,000，完全恢复一共提前了 196 天，其中28 轮走完了。');
  expect(view.text).toContain('这更早的 28 轮里，有 28 轮记下了来客对照');
  expect(view.text).toContain('合起来一共 196 天，那段日子来客平均约少 0%');
  expect(view.text).toContain('合起来一共要等 392 天，平均约少 2.5%');
  expect(view.text).toContain('相当于一共少丢了约 9.8 天的平常来客');
  expect(view.olderRangeText).toContain('这更早的 28 轮一共花了 ¥840,000');
  expect(view.text).not.toMatch(ARCH);
  const html = ev(g, 'overseasHTML()');
  expect(html).toContain('前面几轮赶信誉，点开回头看');
  expect(html).toContain('这更早的 28 轮一共花了 ¥840,000');
  expect(html).not.toMatch(ARCH);

  /* 存档往返：明细不重复累、不丢 */
  const snap = ev(g, 'JSON.stringify(GAME.state.overseas)');
  const g2 = overseasGame();
  ev(g2, `GAME.state.overseas = JSON.parse(${JSON.stringify(snap)});`);
  expect(ev(g2, 'overseasRestore()')).toBe(true);
  expect(review(g2).episodeArchive.olderRange)
    .toMatchObject({ count: 28, detailKnown: true, totalCny: 840000 });
});

test('总区间体积有界：归档 976 轮逐轮仍封顶 48、键数不变', () => {
  const g = overseasGame();
  injectOverseas(g);
  const eps = Array.from({ length: 1000 }, (_, i) => episode(10 + i * 10));
  setBoosts(g, { totalCny: 1000 * 30000, count: 1000, lastDayByKind: {},
    records: [], episodes: eps });
  expect(ev(g, 'overseasRestore()')).toBe(true);
  const arc = store(g).debtReputationBoosts.episodeArchive;
  expect(arc).toMatchObject({ count: 976, olderRangeCount: 928 });
  expect(arc.ranges).toHaveLength(48);
  expect(arc.olderDetail).toMatchObject({ known: true,
    totalCny: 928 * 30000, advancedDays: 928 * 7,
    completedCount: 928, comparisonCount: 928 });
  expect(Object.keys(arc)).toHaveLength(25);
  expect(JSON.stringify(arc).length).toBeLessThan(3000);
  expect(review(g).episodeArchive.olderRange)
    .toMatchObject({ count: 928, detailKnown: true,
      totalCny: 928 * 30000, advancedDays: 928 * 7 });
});

test('旧档总区间没记下明细标暂无不反推，另明示全部归档总数', () => {
  const oldArchive = { count: 76, totalCny: 76 * 30000,
    advancedDays: 532, boostCount: 76, completedCount: 76,
    interruptedCount: 0, unfinishedCount: 0,
    firstStartDay: 10, lastStartDay: 760, lastEndDay: 767,
    ranges: Array.from({ length: 24 }, (_, i) =>
      [530 + i * 10, 537 + i * 10, 0]),
    olderRangeCount: 52, olderFirstStartDay: 10,
    olderLastEndDay: 527, coveredBoosts: [],
    comparisonCount: 76, comparisonActualDays: 532,
    comparisonCounterfactualDays: 1064,
    comparisonActualGuestDaysLostX100: 0,
    comparisonCounterfactualGuestDaysLostX100: 2660,
    comparisonActualShortfallPctMin: 0,
    comparisonActualShortfallPctMax: 0,
    comparisonCounterfactualShortfallPctMin: 2.5,
    comparisonCounterfactualShortfallPctMax: 2.5 };
  const g = overseasGame();
  injectOverseas(g);
  setBoosts(g, { totalCny: 100 * 30000, count: 100, lastDayByKind: {},
    records: [], episodes: retained24(770), episodeArchive: oldArchive });
  expect(ev(g, 'overseasRestore()')).toBe(true);
  const arc = store(g).debtReputationBoosts.episodeArchive;
  expect(arc.olderDetail.known).toBe(false);
  expect(arc.ranges[0]).toEqual([530, 537, 0]); /* 旧条目不编花费 */
  const view = review(g).episodeArchive;
  expect(view.olderRange).toMatchObject({ count: 52,
    earliestStartDay: 10, latestEndDay: 527, detailKnown: false,
    totalCny: null, advancedDays: null, completedCount: null,
    comparisonCount: null, comparisonKnown: false, comparison: null,
    archiveCount: 76, archiveTotalCny: 2280000,
    archiveAdvancedDays: 532, archiveComparisonCount: 76 });
  expect(view.text).toContain(
    '这更早的 52 轮一共花了多少、提前了多少天、来客对照怎么样，当时没记下，暂无');
  expect(view.text).toContain(
    '收进累计的全部 76 轮一共花了 ¥2,280,000，完全恢复一共提前了 532 天');
  expect(view.text).toContain('其中 76 轮记下了来客对照');
  expect(view.text).toContain('恢复的日子合起来一共 532 天、来客平均约少 0%');
  expect(view.text).toContain('合起来一共要等 1064 天、平均约少 2.5%');
  expect(view.text).not.toContain('这更早的 52 轮一共花了 ¥');
  expect(ev(g, 'overseasHTML()')).toContain('当时没记下，暂无');

  /* 接着折进新轮次、旧条目折进总区间：整段仍标暂无 */
  const g2 = overseasGame();
  injectOverseas(g2);
  const folded25 = Array.from({ length: 25 },
    (_, i) => episode(1010 + i * 10));
  setBoosts(g2, { totalCny: 125 * 30000, count: 125, lastDayByKind: {},
    records: [], episodes: [...folded25, ...retained24(1260)],
    episodeArchive: oldArchive });
  expect(ev(g2, 'overseasRestore()')).toBe(true);
  const view2 = review(g2).episodeArchive;
  expect(view2.olderRange).toMatchObject({ count: 53,
    detailKnown: false, totalCny: null, advancedDays: null });
  expect(view2.text).toContain('这更早的 53 轮一共花了多少');
  expect(view2.text).toContain('当时没记下，暂无');
});

test('总区间混着作罢与没记下样子的轮次：明细照记、对照暂无明示', () => {
  const g = overseasGame();
  injectOverseas(g);
  const interrupted = { ...episode(20), id: 'ep-20-stop', fromBand: 2,
    totalCny: 15000, advancedDays: 3, completedDay: null,
    interruptedDay: 23,
    boosts: [{ day: 20, kind: 'charity', amountCny: 15000,
      advanceDays: 3, bandBefore: 2, bandAfter: 1 }] };
  const noSnap = { ...episode(30), id: 'ep-30-nosnap',
    snapshotKnown: false, originalFullDay: null,
    totalCny: 20000, advancedDays: 5 };
  const folded = [episode(10), interrupted, noSnap, episode(40),
    ...Array.from({ length: 48 }, (_, i) => episode(50 + i * 10))];
  setBoosts(g, { totalCny: 76 * 30000, count: 76, lastDayByKind: {},
    records: [], episodes: [...folded, ...retained24(600)] });
  expect(ev(g, 'overseasRestore()')).toBe(true);
  const view = review(g).episodeArchive;
  expect(view.olderRange).toMatchObject({ count: 4,
    earliestStartDay: 10, latestEndDay: 47, detailKnown: true,
    totalCny: 95000, advancedDays: 22,
    completedCount: 3, interruptedCount: 1, unfinishedCount: 0,
    comparisonCount: 2 });
  expect(view.olderRange.comparison).toMatchObject({ count: 2,
    unknownCompletedCount: 1, actualDays: 14,
    counterfactualDays: 28, savedGuestDays: 0.7,
    actualShortfallPct: 0, counterfactualShortfallPct: 2.5 });
  expect(view.text).toContain(
    '这更早的 4 轮一共花了 ¥95,000，完全恢复一共提前了 22 天，其中3 轮走完了、1 轮作罢。');
  expect(view.text).toContain('这更早的 4 轮里，有 2 轮记下了来客对照');
  expect(view.text).toContain(
    '这更早一段另有 1 轮走完了，可当时没记下开始时的样子，来客对照暂无。');
  expect(view.text).toContain('这更早一段作罢的 1 轮来客对照暂无。');
  expect(ev(g, 'overseasHTML()')).toContain('这更早的 4 轮一共花了 ¥95,000');
});

test('没总区间零变化：归档 40 轮无总区间段，没挤出不落归档键', () => {
  const g = overseasGame();
  injectOverseas(g);
  const eps = Array.from({ length: 64 }, (_, i) => episode(10 + i * 10));
  setBoosts(g, { totalCny: 64 * 30000, count: 64, lastDayByKind: {},
    records: [], episodes: eps });
  expect(ev(g, 'overseasRestore()')).toBe(true);
  const arc = store(g).debtReputationBoosts.episodeArchive;
  expect(arc).toMatchObject({ count: 40, olderRangeCount: 0 });
  expect(arc.olderDetail).toMatchObject({ known: true, totalCny: 0,
    advancedDays: 0, completedCount: 0, comparisonCount: 0 });
  const view = review(g).episodeArchive;
  expect(view.olderRange).toBeNull();
  expect(view.olderRangeText).toBeNull();
  expect(view.text).not.toContain('只留合起来的日子');
  expect(view.text).not.toContain('这更早的');

  const clean = overseasGame();
  injectOverseas(clean);
  setBoosts(clean, { totalCny: 60000, count: 2, lastDayByKind: {},
    records: [], episodes: [episode(100), episode(200)] });
  expect(ev(clean, 'overseasRestore()')).toBe(true);
  expect(ev(clean,
    `'episodeArchive' in GAME.state.overseas.stores[0].debtReputationBoosts`))
    .toBe(false);
  expect(review(clean).episodeArchive).toBeNull();
});
