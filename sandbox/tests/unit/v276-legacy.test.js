/* twin v2.76 · 遗留收尾两项：
 * 1) 金额草稿：没勾「记住我填的数」时刷新仍回预设数——
 *    改为同一次打开这一页里刷新保留草稿（填错原样、预览
 *    明说），关掉这一页再打开回预设数；勾选记住的持久口
 *    径一字不变；同一页读另一份档/新开局清草稿不串档，
 *    新开局可传 { newGame: true } 明说清掉；这一页留不住
 *    数时状态话照实说刷新回预设数。
 * 2) 海外归档：逐轮只留最近 48 轮、更早折总区间——补只
 *    读核对入口：三段轮数/三态/花费/提前/对照轮数与全
 *    部总数逐项对、导出行数对平；没记下标暂无不反推、
 *    对不全明说，真对不上标出来；不花钱、记录不动。
 * 存档 format 1、开局零变化。加载同 v273/v275。 */
import { test, expect } from 'vitest';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createGame, ev } from './harness.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const load = (g, f) => runInContext(fs.readFileSync(path.join(SB, f), 'utf8'), g, { filename: f });
const J = (g, code) => JSON.parse(ev(g, `JSON.stringify(${code})`));
const ARCH_WORDS = /状态机|决策引擎|规则引擎|模型口径|内部模型|工作台皮肤|LLM|GOAP|系统|模块|接口|数据库|缓存|渲染|组件|引擎|算法|sessionStorage|localStorage/;

/* 同一次打开这一页留草稿的地方：刷新 = 新上下文共用同一份，
 * 关掉这一页再打开 = 换一份新的。 */
function fakeSession() {
  const map = new Map();
  return {
    map,
    getItem: k => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => { map.set(k, String(v)); },
    removeItem: k => { map.delete(k); },
  };
}
function scfGame(session) {
  const g = createGame();
  if (session) g.sessionStorage = session;
  load(g, 'scfinance.js');
  return g;
}
const draft = g => J(g, 'scfAmountDraftUI()');
const PRESET = { noteAmount: '100000', guaranteeAmount: '200000' };
function injectScf(g, extra = {}) {
  const s = { notes: [], guarantees: [], trust: null, log: [],
    lastDay: 214, lastTickDay: 214, seq: 0, ...extra };
  ev(g, `GAME.state.scfinance = ${JSON.stringify(s)};`);
  return s;
}

test('开局零变化：没填过预设数未勾选，看总览与卡片不落键不留草稿', () => {
  const session = fakeSession();
  const g = scfGame(session);
  const before = ev(g, 'JSON.stringify(GAME.state)');
  const ov = J(g, 'scfinanceOverview()');
  expect(ov).toMatchObject({ noteAmountDraft: '100000',
    guaranteeAmountDraft: '200000', amountDraftRemember: false,
    amountDraftSessionKept: true });
  expect(ov.amountDraftStatusText).toContain('眼下未记住');
  expect(ov.amountDraftStatusText).toContain('刷新后还是这两个数');
  expect(ov.amountDraftStatusText).toContain('关掉这一页再打开');
  expect(ov.amountDraftStatusText).toContain('回到 ¥100,000 和 ¥200,000');
  expect(ov.amountDraftStatusText).not.toMatch(ARCH_WORDS);
  const html = ev(g, 'scfinanceHTML()');
  expect(html).toContain('记住我填的数');
  expect(html).toContain('刷新后还是这两个数');
  expect(html).not.toMatch(ARCH_WORDS);
  expect(ev(g, 'JSON.stringify(GAME.state)')).toBe(before);
  expect(ev(g, 'GAME.state.scfinance')).toBeUndefined();
  expect(session.map.size).toBe(0);
});

test('未勾选刷新保留：存档有票据账没记草稿，刷新后还是填的数', () => {
  const session = fakeSession();
  const g1 = scfGame(session);
  ev(g1, `scfNoteAmountUI('345678'); scfGuaranteeAmountUI('765432');`);
  expect(draft(g1)).toEqual({ noteAmount: '345678', guaranteeAmount: '765432' });
  /* 没勾选不落键、不动现金，草稿只留进这一页 */
  expect(ev(g1, 'GAME.state.scfinance')).toBeUndefined();
  expect(ev(g1, 'GAME.state.money.cash')).toBe(12665700);
  expect(session.map.size).toBe(1);

  /* 刷新：新页面读同一份档（有票据账、没记下草稿） */
  const g2 = scfGame(session);
  injectScf(g2, { seq: 3 });
  expect(ev(g2, 'scfinanceRestore()')).toBe(true);
  expect(draft(g2)).toEqual({ noteAmount: '345678', guaranteeAmount: '765432' });
  expect(ev(g2, 'scfAmountDraftRememberUI()')).toBe(false);
  expect(ev(g2, 'GAME.state.scfinance.amountDraft')).toBeUndefined();

  /* 再刷新一次（没再填数）仍在；关掉这一页再打开回预设数 */
  const g3 = scfGame(session);
  injectScf(g3, { seq: 3 });
  ev(g3, 'scfinanceRestore()');
  expect(draft(g3)).toEqual({ noteAmount: '345678', guaranteeAmount: '765432' });
  const g4 = scfGame(fakeSession());
  injectScf(g4, { seq: 3 });
  ev(g4, 'scfinanceRestore()');
  expect(draft(g4)).toEqual(PRESET);
});

test('未勾选刷新保留：存档没有票据账时读档/重置第一声也接回草稿', () => {
  const session = fakeSession();
  const g1 = scfGame(session);
  ev(g1, `scfNoteAmountUI('222222'); scfGuaranteeAmountUI('333333');`);

  /* save.js 存档无 scfinance 键时调的是重置入口 */
  const g2 = scfGame(session);
  expect(J(g2, 'scfResetAmountDraftUI()'))
    .toEqual({ noteAmount: '222222', guaranteeAmount: '333333' });
  expect(ev(g2, 'GAME.state.scfinance')).toBeUndefined();

  /* 无条件调读档入口同样接回，仍不落键 */
  const g3 = scfGame(session);
  expect(ev(g3, 'scfinanceRestore()')).toBe(false);
  expect(draft(g3)).toEqual({ noteAmount: '222222', guaranteeAmount: '333333' });
  expect(ev(g3, 'GAME.state.scfinance')).toBeUndefined();
});

test('非法草稿原样保留：填错刷新后还是原样，预览继续明说', () => {
  const session = fakeSession();
  const g1 = scfGame(session);
  const p1 = J(g1, `scfNoteAmountUI('abc')`);
  const p2 = J(g1, `scfGuaranteeAmountUI('-5')`);
  expect(p1.ok).toBe(false);
  expect(p2.ok).toBe(false);

  const g2 = scfGame(session);
  injectScf(g2);
  ev(g2, 'scfinanceRestore()');
  expect(draft(g2)).toEqual({ noteAmount: 'abc', guaranteeAmount: '-5' });
  const ov = J(g2, 'scfinanceOverview()');
  expect(ov.noteAmountPreview.ok).toBe(false);
  expect(ov.noteAmountPreview.text).toBe(p1.text);
  expect(ov.guaranteeAmountPreview.ok).toBe(false);
  expect(ov.guaranteeAmountPreview.text).toBe(p2.text);
  expect(ev(g2, 'GAME.state.money.cash')).toBe(12665700);

  /* 空着与填零也原样留，不悄悄改成预设数 */
  ev(g2, `scfNoteAmountUI(''); scfGuaranteeAmountUI('0');`);
  const g3 = scfGame(session);
  injectScf(g3);
  ev(g3, 'scfinanceRestore()');
  expect(draft(g3)).toEqual({ noteAmount: '', guaranteeAmount: '0' });
});

test('记住口径不变：勾选随账保存关掉再打开也在，取消转回这一页留着', () => {
  const session = fakeSession();
  const g1 = scfGame(session);
  ev(g1, `scfNoteAmountUI('345678'); scfGuaranteeAmountUI('765432');
    scfSetAmountDraftRememberUI(true);`);
  expect(J(g1, 'GAME.state.scfinance.amountDraft')).toEqual({
    remember: true, noteAmount: '345678', guaranteeAmount: '765432' });
  /* 勾着时这一页那份清掉，只剩记下的那份为准 */
  expect(session.map.size).toBe(0);
  expect(ev(g1, 'scfAmountDraftRememberStatusText()'))
    .toBe('眼下已记住：刷新或读档后，票面金额和担保金额还是你填的这两个数；取消勾选就忘掉记下的数。');
  const saved = ev(g1, 'JSON.stringify(GAME.state.scfinance)');

  /* 关掉这一页再打开（新的一页留存）读档：记下的数恢复 */
  const g2 = scfGame(fakeSession());
  ev(g2, `GAME.state.scfinance = ${saved}; scfinanceRestore();`);
  expect(draft(g2)).toEqual({ noteAmount: '345678', guaranteeAmount: '765432' });
  expect(ev(g2, 'scfAmountDraftRememberUI()')).toBe(true);

  /* 取消勾选：已存草稿清掉（只为记住落的键整键清），框里的
   * 数转回这一页留着，刷新还在、关掉再打开回预设数 */
  const session2 = fakeSession();
  const g3 = scfGame(session2);
  ev(g3, `GAME.state.scfinance = ${saved}; scfinanceRestore();
    scfSetAmountDraftRememberUI(false);`);
  expect(ev(g3, 'GAME.state.scfinance')).toBeUndefined();
  expect(draft(g3)).toEqual({ noteAmount: '345678', guaranteeAmount: '765432' });
  const g4 = scfGame(session2);
  ev(g4, 'scfinanceRestore()');
  expect(draft(g4)).toEqual({ noteAmount: '345678', guaranteeAmount: '765432' });
  expect(ev(g4, 'scfAmountDraftRememberUI()')).toBe(false);
  const g5 = scfGame(fakeSession());
  ev(g5, 'scfinanceRestore()');
  expect(draft(g5)).toEqual(PRESET);
});

test('不串档：同一页读另一份档清未勾选草稿，记下的那份为准', () => {
  const session = fakeSession();
  const g = scfGame(session);
  ev(g, `scfNoteAmountUI('345678'); scfGuaranteeAmountUI('765432');`);
  /* 同一页读另一份没记草稿的档：回预设数，这一页留的清掉 */
  injectScf(g, { seq: 9 });
  ev(g, 'scfinanceRestore()');
  expect(draft(g)).toEqual(PRESET);
  expect(session.map.size).toBe(0);
  /* 之后刷新也不复活上一局的数 */
  const g2 = scfGame(session);
  injectScf(g2, { seq: 9 });
  ev(g2, 'scfinanceRestore()');
  expect(draft(g2)).toEqual(PRESET);

  /* 同一页读记下了草稿的档：以那份为准，勾选恢复 */
  ev(g, `scfNoteAmountUI('111111');`);
  injectScf(g, { amountDraft: { remember: true,
    noteAmount: '444444', guaranteeAmount: '555555' } });
  ev(g, 'scfinanceRestore()');
  expect(draft(g)).toEqual({ noteAmount: '444444', guaranteeAmount: '555555' });
  expect(ev(g, 'scfAmountDraftRememberUI()')).toBe(true);
  expect(session.map.size).toBe(0);
});

test('不串档：新开局清草稿，同页重置与明说 newGame 都清', () => {
  const session = fakeSession();
  const g1 = scfGame(session);
  ev(g1, `scfNoteAmountUI('345678'); scfGuaranteeAmountUI('765432');`);
  expect(J(g1, 'scfResetAmountDraftUI()')).toEqual(PRESET);
  expect(session.map.size).toBe(0);

  /* 删档后刷新开新局：集成明说 newGame 时不接上一局草稿 */
  ev(g1, `scfNoteAmountUI('345678'); scfGuaranteeAmountUI('765432');`);
  const g2 = scfGame(session);
  expect(J(g2, 'GAME.mut.scfinance.resetAmountDraft({ newGame: true })'))
    .toEqual(PRESET);
  expect(session.map.size).toBe(0);
  const g3 = scfGame(session);
  ev(g3, 'scfinanceRestore()');
  expect(draft(g3)).toEqual(PRESET);
});

test('旧档与残缺：没这一项回预设，记下残缺清掉按没勾，留存残缺不猜', () => {
  /* 旧档没有 amountDraft、这一页也没留草稿 */
  const g1 = scfGame(fakeSession());
  injectScf(g1, { seq: 2 });
  ev(g1, 'scfinanceRestore()');
  expect(draft(g1)).toEqual(PRESET);
  expect(ev(g1, 'scfAmountDraftRememberUI()')).toBe(false);

  /* 记下的草稿残缺：自愈清掉，按没勾回预设数 */
  const g2 = scfGame(fakeSession());
  injectScf(g2, { amountDraft: { remember: true, noteAmount: 123 } });
  ev(g2, 'scfinanceRestore()');
  expect(draft(g2)).toEqual(PRESET);
  expect(ev(g2, 'GAME.state.scfinance.amountDraft')).toBeUndefined();

  /* 这一页留的草稿残缺/对不上：整份清掉回预设，不崩不猜 */
  const session = fakeSession();
  const g3 = scfGame(session);
  ev(g3, `scfNoteAmountUI('345678');`);
  const key = [...session.map.keys()][0];
  session.map.set(key, '{"v":1,"noteAmount":123,"guaranteeAmount":"1","page":"x"}');
  const g4 = scfGame(session);
  injectScf(g4);
  ev(g4, 'scfinanceRestore()');
  expect(draft(g4)).toEqual(PRESET);
  expect(session.map.size).toBe(0);
  session.map.set(key, '不是一份草稿');
  const g5 = scfGame(session);
  injectScf(g5);
  ev(g5, 'scfinanceRestore()');
  expect(draft(g5)).toEqual(PRESET);
});

test('这一页留不住数：填数照常，状态话明说刷新回预设数', () => {
  const throwing = {
    getItem: () => null,
    setItem: () => { throw new Error('留不住'); },
    removeItem: () => {},
  };
  const g = scfGame(throwing);
  ev(g, `scfNoteAmountUI('345678'); scfGuaranteeAmountUI('765432');`);
  expect(draft(g)).toEqual({ noteAmount: '345678', guaranteeAmount: '765432' });
  const ov = J(g, 'scfinanceOverview()');
  expect(ov.amountDraftSessionKept).toBe(false);
  expect(ov.amountDraftStatusText).toContain('眼下未记住');
  expect(ov.amountDraftStatusText).toContain('刷新、关掉再打开');
  expect(ov.amountDraftStatusText).toContain('回到 ¥100,000 和 ¥200,000');
  expect(ev(g, 'GAME.state.scfinance')).toBeUndefined();
  expect(ev(g, 'GAME.state.money.cash')).toBe(12665700);
});

/* ---- 海外归档核对 ---- */
function overseasGame() {
  const g = createGame();
  load(g, 'overseas.js');
  ev(g, 'GAME.state.money.cash = 5000000; GAME.state.money.loan = 0;');
  return g;
}
const MARKETS = ['singapore', 'bangkok', 'kualalumpur', 'sydney'];
function makeStore(no, extra = {}) {
  return { id: `ov-store-${no}`, storeNo: no,
    marketId: MARKETS[(no - 1) % 4], status: 'open',
    openedDay: 10 + no, closedDay: null,
    openCost: 150000, rentMonth: 98000, laborMonth: 26000,
    debtCny: 0, debtTranches: [], receivableCny: 0,
    lastSettledDay: 214, regionSetupAllocCny: 0,
    workingCashCny: 0, advanceOutstandingCny: 0,
    advanceGivenCny: 0, advanceRecalledCny: 0,
    advanceAutoRepaidCny: 0, advanceRecords: [],
    localSupply: null, ledger: [],
    totals: { days: 10, revenueCny: 100000, costCny: 60000,
      netCny: 40000, cashDeltaCny: 40000 },
    ...extra };
}
function injectOverseas(g, stores, extra = {}) {
  const o = { stores, storeHistory: [], supplies: [], prep: null,
    prepHistory: [], store: stores[0] || null, supply: null,
    log: [], lastTickDay: 214, seq: 3, ...extra };
  ev(g, `GAME.state.overseas = ${JSON.stringify(o)};`);
}
const rangeEntry = i => [10 + i * 10, 17 + i * 10, 0, 30000, 7, 7, 14, 350, 700, 500, 500];
function completeArchive() {
  return { count: 53, totalCny: 1590000, advancedDays: 371,
    boostCount: 53, completedCount: 53, interruptedCount: 0,
    unfinishedCount: 0, firstStartDay: 1, lastStartDay: 480,
    lastEndDay: 487,
    ranges: Array.from({ length: 48 }, (_, i) => rangeEntry(i)),
    olderRangeCount: 5, olderFirstStartDay: 1, olderLastEndDay: 8,
    olderDetail: { known: true, totalCny: 150000, advancedDays: 35,
      completedCount: 5, interruptedCount: 0, unfinishedCount: 0,
      comparisonCount: 5, comparisonActualDays: 35,
      comparisonCounterfactualDays: 70,
      comparisonActualGuestDaysLostX100: 1750,
      comparisonCounterfactualGuestDaysLostX100: 3500,
      comparisonActualShortfallPctMin: 50,
      comparisonActualShortfallPctMax: 50,
      comparisonCounterfactualShortfallPctMin: 50,
      comparisonCounterfactualShortfallPctMax: 50 },
    comparisonCount: 53, comparisonActualDays: 371,
    comparisonCounterfactualDays: 742,
    comparisonActualGuestDaysLostX100: 18550,
    comparisonCounterfactualGuestDaysLostX100: 37100,
    comparisonActualShortfallPctMin: 50,
    comparisonActualShortfallPctMax: 50,
    comparisonCounterfactualShortfallPctMin: 50,
    comparisonCounterfactualShortfallPctMax: 50,
    coveredBoosts: [] };
}
const storeWithArchive = archive => makeStore(1, {
  debtReputationBoosts: { totalCny: archive.totalCny,
    count: archive.boostCount, lastDayByKind: {}, records: [],
    episodes: [], episodeArchive: archive } });

test('海外核对全对平：逐轮48轮加总区间对总数，导出行数对平，只读不动', () => {
  const g = overseasGame();
  injectOverseas(g, [storeWithArchive(completeArchive())]);
  const before = ev(g, 'JSON.stringify(GAME.state)');
  const chk = J(g, `overseasStoreArchiveCheck('ov-store-1')`);
  expect(chk).toMatchObject({ ok: true, count: 53, rangeCount: 48,
    olderRangeCount: 5, unknownRangeCount: 0, balanced: true,
    complete: true, mismatchCount: 0, unknownCheckCount: 0,
    exportRowCount: 50 });
  expect(chk.rows.map(r => [r.key, r.status])).toEqual([
    ['count', 'balanced'], ['statusCounts', 'balanced'],
    ['totalCny', 'balanced'], ['advancedDays', 'balanced'],
    ['comparisonCount', 'balanced'], ['exportRows', 'balanced']]);
  expect(chk.text).toContain('逐轮留着最近 48 轮、更早合起来 5 轮');
  expect(chk.text).toContain('合起来 53 轮，收进累计一共 53 轮，对平了');
  expect(chk.text).toContain('应有 50 行，抄出来共 50 行，对平了');
  expect(chk.text).toContain('全对平了。核对不花钱，记录本身不动。');
  expect(chk.text).not.toMatch(ARCH_WORDS);
  /* 导出行数与核对说的行数是同一份 */
  expect(J(g, `overseasStoreArchiveExport('ov-store-1', 'csv')`).rowCount)
    .toBe(50);
  expect(ev(g, 'JSON.stringify(GAME.state)')).toBe(before);
  expect(ev(g, 'GAME.state.money.cash')).toBe(5000000);
});

test('海外核对旧档暂无：没记下明细对不全明说，不反推，行数仍对平', () => {
  const g = overseasGame();
  const archive = { count: 10, totalCny: 300000, advancedDays: 70,
    boostCount: 10, completedCount: 8, interruptedCount: 1,
    unfinishedCount: 1, firstStartDay: 5, lastStartDay: 95,
    lastEndDay: 102,
    ranges: [[80, 87, 0], [90, 97, 1]],
    olderRangeCount: 3, olderFirstStartDay: 5, olderLastEndDay: 40,
    comparisonCount: 0, coveredBoosts: [] };
  injectOverseas(g, [storeWithArchive(archive)]);
  const before = ev(g, 'JSON.stringify(GAME.state)');
  const chk = J(g, `overseasStoreArchiveCheck('ov-store-1')`);
  expect(chk).toMatchObject({ ok: true, count: 10, rangeCount: 2,
    olderRangeCount: 3, unknownRangeCount: 5, balanced: true,
    complete: false, mismatchCount: 0, exportRowCount: 5 });
  const byKey = Object.fromEntries(chk.rows.map(r => [r.key, r.status]));
  expect(byKey).toEqual({ count: 'balanced', statusCounts: 'unknown',
    totalCny: 'unknown', advancedDays: 'unknown',
    comparisonCount: 'unknown', exportRows: 'balanced' });
  expect(chk.text).toContain('早先没记下日子的 5 轮');
  expect(chk.text).toContain('暂无，不拿总数往回推');
  expect(chk.text).toContain('能核对的都对平了');
  expect(chk.text).not.toMatch(ARCH_WORDS);
  expect(ev(g, 'JSON.stringify(GAME.state)')).toBe(before);
});

test('海外核对对不上标出来：总数与几段合起来差一笔', () => {
  const g = overseasGame();
  const archive = completeArchive();
  archive.totalCny += 10000;
  injectOverseas(g, [storeWithArchive(archive)]);
  const before = ev(g, 'JSON.stringify(GAME.state)');
  const chk = J(g, `overseasStoreArchiveCheck('ov-store-1')`);
  expect(chk).toMatchObject({ ok: true, balanced: false,
    complete: false, mismatchCount: 1 });
  expect(chk.rows.find(r => r.key === 'totalCny').status).toBe('mismatch');
  expect(chk.text).toContain('对不上');
  expect(chk.text).toContain('有对不上的地方，上面标出来了');
  expect(ev(g, 'JSON.stringify(GAME.state)')).toBe(before);
});

test('海外核对空档与拒绝：没收进累计明说空着，没这家店明说不动', () => {
  const g = overseasGame();
  /* 还没开海外：不落键，核对明说空着 */
  const empty = J(g, 'overseasStoreArchiveCheck()');
  expect(empty).toMatchObject({ ok: true, count: 0, balanced: true,
    complete: true, exportRowCount: 0 });
  expect(empty.text).toContain('眼下还没有海外店');
  expect(ev(g, 'GAME.state.overseas')).toBeUndefined();

  injectOverseas(g, [makeStore(1)]);
  const before = ev(g, 'JSON.stringify(GAME.state)');
  const chk = J(g, `overseasStoreArchiveCheck('ov-store-1')`);
  expect(chk).toMatchObject({ ok: true, count: 0, balanced: true,
    complete: true, exportRowCount: 0 });
  expect(chk.text).toContain('还没有收进累计的赶信誉轮次');
  const no = J(g, `overseasStoreArchiveCheck('ov-store-99')`);
  expect(no.ok).toBe(false);
  expect(no.reason).toContain('没找到这家海外店');
  expect(no.reason).toContain('记录本身不动');
  expect(J(g, `GAME.mut.overseas.showStoreArchiveCheck('ov-store-99', 'show')`).ok)
    .toBe(false);
  expect(ev(g, 'JSON.stringify(GAME.state)')).toBe(before);
  expect(ev(g, 'GAME.state.money.cash')).toBe(5000000);
});

test('海外核对留底那家与店卡入口：逐轮暂无只核关键数，按钮摆得出收得起', () => {
  const g = overseasGame();
  const episode = startDay => ({ id: `ep-${startDay}-1`, startDay,
    fromBand: 1, reason: 'cleared', snapshotKnown: true,
    originalFullDay: startDay + 14, currentFullDay: startDay + 7,
    totalCny: 30000, advancedDays: 7, boostCount: 1,
    completedDay: startDay + 7, interruptedDay: null,
    boosts: [{ day: startDay, kind: 'charity', amountCny: 30000,
      advanceDays: 7, bandBefore: 1, bandAfter: 0 }] });
  const boosts30 = () => ({ totalCny: 900000, count: 30,
    lastDayByKind: {}, records: [],
    episodes: Array.from({ length: 30 }, (_, i) => episode(10 + i * 5)) });
  const history = Array.from({ length: 13 }, (_, i) =>
    makeStore(i + 1, { status: 'closed', closedDay: 100 + i + 1,
      debtReputationBoosts: boosts30() }));
  injectOverseas(g, [storeWithArchive(completeArchive())],
    { storeHistory: history });
  expect(ev(g, 'overseasRestore()')).toBe(true);

  /* 最早那家整家合起来留底：逐轮暂无，关键数与行数核对 */
  const chk = J(g, `overseasStoreArchiveCheck('ov-store-1')`);
  /* 现有店同号优先：先把现有店换个号再核留底那家 */
  expect(chk.count).toBe(53);
  ev(g, `GAME.state.overseas.stores[0].id = 'ov-store-99';
    GAME.state.overseas.store.id = 'ov-store-99';`);
  /* 早先关了整家留档的那家也能核，明细完整全对平 */
  const historyChk = J(g, `overseasStoreArchiveCheck('ov-store-2')`);
  expect(historyChk).toMatchObject({ ok: true, history: true,
    count: 6, rangeCount: 6, balanced: true, complete: true,
    exportRowCount: 7 });
  const summaryChk = J(g, `overseasStoreArchiveCheck('ov-store-1')`);
  expect(summaryChk).toMatchObject({ ok: true, summary: true,
    count: 6, balanced: true, complete: false, exportRowCount: 1 });
  expect(summaryChk.text).toContain('逐轮日子没再逐家留，暂无');
  expect(summaryChk.text).not.toMatch(ARCH_WORDS);

  /* 店卡按钮：摆得出核对结果，收得起，记录与现金不动 */
  const before = ev(g, 'JSON.stringify(GAME.state)');
  let html = ev(g, 'overseasHTML()');
  expect(html).toContain('核对归档明细');
  expect(html).toContain("showStoreArchiveCheck('ov-store-99','show')");
  expect(html).not.toContain('归档核对：');
  const shown = J(g, `GAME.mut.overseas.showStoreArchiveCheck('ov-store-99', 'show')`);
  expect(shown).toMatchObject({ ok: true, balanced: true, complete: true });
  html = ev(g, 'overseasHTML()');
  expect(html).toContain('归档核对：');
  expect(html).toContain('全对平了');
  expect(html).toContain('收起核对');
  ev(g, `GAME.mut.overseas.showStoreArchiveCheck('ov-store-99', 'hide')`);
  html = ev(g, 'overseasHTML()');
  expect(html).not.toContain('归档核对：');
  expect(ev(g, 'JSON.stringify(GAME.state)')).toBe(before);
  expect(ev(g, 'GAME.state.money.cash')).toBe(5000000);
  /* 只读出口同名挂上 */
  expect(ev(g, 'typeof GAME.sel.overseasStoreArchiveCheck')).toBe('function');
});
