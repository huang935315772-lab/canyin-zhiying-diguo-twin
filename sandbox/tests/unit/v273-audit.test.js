/* twin v2.73 · 全面测试与深度查 bug（连续三版后的全面自检）：
 * 重点查 v2.71–v2.73 新改动与相邻资金/拦截路径：
 *  - 金额预览/总览是只读的，不许把改线复盘的拦下/日常代行
 *    计数刷花；真尝试被拦才记一次，确认放行记一次；
 *  - 新股东分红日界自动补付被退居二线拦下时，不逐日重复记
 *    「拦到面前」；
 *  - 审批执行时新股东异议核对出错要停下（与分红/收购两处
 *    同口径），不许悄悄放行划款；
 *  - 董事会通过记录一事一议：议案号重了也只销真通过的那份，
 *    读档后序号接续不重号；
 *  - 董事会/监事会残缺旧档自愈：认不出的独立董事不留、付薪
 *    日子写坏不造出天价欠费；正常跨月补扣逐分不变；
 *  - 海外合并导出不漏店号特殊的留档店；三份下载表格的文字
 *    格不让表格软件当公式算，负数照旧是负数；
 *  - 或有承诺拆小单仍受合计上限兜底，草稿记的数在办时重查
 *    上限；导出反复抄不改档；
 *  - 存档 format 1 往返带得住本批新状态，删非核心域键旧档
 *    照常读、草稿回预设。
 * 界面文案只写游戏世界的事，新增/改动说法逐行查禁词。 */
import { test, expect } from 'vitest';
import { createGame, ev, put } from './harness.js';
import { createGameWithNewMods } from './newmods-harness.js';
import fs from 'node:fs';
import path from 'node:path';
import { runInContext } from 'node:vm';
import { fileURLToPath } from 'node:url';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const load = (g, f) =>
  runInContext(fs.readFileSync(path.join(SB, f), 'utf8'), g, { filename: f });
const J = (g, code) => JSON.parse(ev(g, `JSON.stringify(${code})`));
const ARCH = /状态机|决策引擎|规则引擎|模型口径|内部模型|工作台皮肤|LLM|GOAP|判定口|单一出口|防串档/;

/* 董事会 + 改线到 80 万 + 接班人退居二线（同 v273-governance 搭法） */
function backstageChangedLine() {
  const g = createGameWithNewMods();
  load(g, 'history/history.js');
  load(g, 'governance.js');
  load(g, 'founder/founder.js');
  load(g, 'founder/founder2.js');
  ev(g, `GAME.state.money.cash = 3000000;
    GAME.state.capital = GAME.state.capital || {};
    GAME.state.capital.equityStruct =
      { founderPct: 78, investorPct: 10, platformPct: 12 };
    GAME.mut.governance.establishBoard();
    GAME.mut.governance.appointIndependent('chen');`);
  expect(J(g, 'gvProposeMajorLine(800000)').ok).toBe(true);
  expect(J(g, 'gvHoldBoardMeeting()').decided[0].status).toBe('approved');
  ev(g, `GAME.state.founderLife = {
    seq: 0, assets: [], debts: [], ledger: [], related: [],
    relatedWarnings: [], taxHist: [], bonusYears: {}, reputationHit: 0,
    lastTickDay: null, lastMonthlyKey: '',
    legacy: { will: null, gifts: [], trust: null, familyEquityPct: 0,
      succession: {
        plan: { startedDay: 100, planB: null, candidates: [
          { id: 'child-1', kind: 'child', refId: 'child-1', name: '小满',
            enrolledDay: 100, rotations: [],
            assessments: [{ day: 120, score: 88, grade: '可接班' }],
            grade: '可接班', lastAssessDay: 120 } ] },
        charterExec: [], charterReviews: [], allocTarget: null,
        rebalanceHist: [], pilots: [], boardEvals: [],
        familyMeetings: [] } } };`);
  ev(g, `var v = _fdr2Ensure(); v.life.members.forEach(function (m) {
    if (m.id === "child-1") m.ability = 85; });`);
  const r = J(g, 'fdr2AppointSuccessor("child-1", "vice-chair")');
  expect(r.ok).toBe(true);
  ev(g, `GAME.state.time.day = ${r.effectiveDay};`);
  expect(J(g, 'fdr2SetFounderBackstage(true)').ok).toBe(true);
  return g;
}
const reviewTotals = g => {
  const s = J(g, 'governanceMajorLineReview()').stats;
  return { blocked: s.blocked.total, confirmed: s.confirmed.total,
    passedDaily: s.passedDaily.total };
};

test('金额预览/总览/改草稿只读：不刷改线复盘计数，真尝试才记', () => {
  const g = backstageChangedLine();
  load(g, 'scfinance.js');
  ev(g, `GAME.state.kitchen = GAME.state.kitchen || {};
    GAME.state.kitchen.suppliers =
      [{ id: 's1', name: '供应商甲', rel: 50 }];`);
  expect(reviewTotals(g)).toEqual(
    { blocked: 0, confirmed: 0, passedDaily: 0 });
  const cash0 = ev(g, 'GAME.state.money.cash');
  /* 填数预览（满线/没满线/填错）、总览重摆、改草稿：都只是看 */
  for (let i = 0; i < 3; i++) {
    expect(J(g, `scfNoteAmountPreview('900000')`).needFounderConfirm)
      .toBe(true);
    expect(J(g, `scfGuaranteeAmountPreview('100000')`).ok).toBe(true);
    expect(J(g, `scfAmountPreview('note', 'abc')`).ok).toBe(false);
    J(g, 'scfinanceOverview()');
  }
  J(g, `scfNoteAmountUI('900000')`);
  J(g, `scfGuaranteeAmountUI('100000')`);
  expect(reviewTotals(g)).toEqual(
    { blocked: 0, confirmed: 0, passedDaily: 0 });
  expect(ev(g, 'GAME.state.money.cash')).toBe(cash0);
  expect(ev(g, 'GAME.state.scfinance')).toBeUndefined();
  /* 真开票被拦：记一次拦下；确认放行：记一次放行，不双记 */
  const blocked = J(g, `scfIssueNote('s1', '900000', 90)`);
  expect(blocked.needFounderConfirm).toBe(true);
  expect(blocked.reason).not.toMatch(ARCH);
  expect(reviewTotals(g)).toEqual(
    { blocked: 1, confirmed: 0, passedDaily: 0 });
  /* v2.77：或有承诺满线同样先上董事会表决，通过后再由
   * 老板亲手确认放行。 */
  ev(g, `gvPropose('contingent', '开承兑票给供应商甲', 900000);
         gvHoldBoardMeeting();`);
  expect(J(g,
    `scfIssueNote('s1', '900000', 90, { founderConfirmed: true })`).ok)
    .toBe(true);
  expect(reviewTotals(g)).toEqual(
    { blocked: 1, confirmed: 1, passedDaily: 0 });
  /* 导出反复抄：计数、现金、整份治理账都不动 */
  const snap = ev(g, 'JSON.stringify(GAME.state.governance)');
  for (let i = 0; i < 3; i++) {
    J(g, `governanceMajorLineReviewExport('csv')`);
    J(g, `governanceMajorLineReviewExport('text')`);
    expect(J(g, `governanceDownloadMajorLineReview('csv')`).ok)
      .toBe(false); /* 沙箱存不了文件，明说退路 */
  }
  expect(ev(g, 'JSON.stringify(GAME.state.governance)')).toBe(snap);
  expect(reviewTotals(g)).toEqual(
    { blocked: 1, confirmed: 1, passedDaily: 0 });
});

test('新股东分红日界补付被拦：逐日不重复记拦下，应付与现金不动', () => {
  const g = backstageChangedLine();
  load(g, 'capops.js');
  ev(g, `GAME.state.capops = { newHolderDiv: { payableYuan: 50000,
      paidYuan: 0, grossAccruedYuan: 62500, taxWithheldYuan: 12500,
      taxPayableYuan: 12500, entries: [] },
    bonds: [], buybacks: [], treasuryShares: 0, treasuryCostYuan: 0,
    totalBoughtShares: 0, cancelledShares: 0, convertedShares: 0,
    esop2: null, esop2IssuedShares: 0, seq: 0,
    lastDay: GAME.state.time.day, lastTickDay: GAME.state.time.day,
    log: [] };
    if (typeof capopsRestore === 'function') capopsRestore();`);
  const cash0 = ev(g, 'GAME.state.money.cash');
  ev(g, 'GAME.state.time.day += 3;');
  J(g, 'capopsV255Tick(GAME.state.time.day)');
  expect(ev(g, 'GAME.state.money.cash')).toBe(cash0);
  expect(J(g, 'capopsOverview()').newHolderDiv.payableYuan).toBe(50000);
  /* 日界自己核对不算「拦到你面前」，复盘账不添数 */
  expect(reviewTotals(g)).toEqual(
    { blocked: 0, confirmed: 0, passedDaily: 0 });
});

test('审批执行异议核对出错：停下不划款，与分红/收购同口径', () => {
  const g = createGame();
  ev(g, `GAME.state.money.cash = 3000000;
    seedAppr();
    globalThis.__a = newAppr('重大投资', '财务管理中心', '刘芳',
      600000, '测试大额投资', '测试');
    __a.status = '已批准';
    capopsHolderMajorGate = function () { throw new Error('boom'); };`);
  const id = ev(g, '__a.id');
  const r = J(g, `execAppr(${id})`);
  expect(r.ok).toBe(false);
  expect(r.blockedBy).toContain('holderObjection');
  expect(r.reason).toContain('还没核对清楚');
  expect(r.reason).not.toMatch(ARCH);
  expect(ev(g, 'GAME.state.money.cash')).toBe(3000000);
  expect(ev(g, '__a.execDone')).toBe(false);
  expect(ev(g, '__a.status')).toBe('已批准');
});

test('董事会通过记录一事一议：议案号重了只销真通过的，序号不重号', () => {
  const g = createGame();
  load(g, 'governance.js');
  ev(g, `GAME.state.money.cash = 60000000;
    GAME.state.capital = GAME.state.capital || {};
    GAME.state.capital.equityStruct =
      { founderPct: 78, investorPct: 10, platformPct: 12 };
    GAME.mut.governance.establishBoard();`);
  const p = J(g, `gvPropose('dividend', '年度分红', 100000)`);
  expect(p.ok).toBe(true);
  expect(J(g, 'gvHoldBoardMeeting()').decided[0].status)
    .toBe('approved');
  /* 旧档残缺：同号的没通过议案排在前面 */
  ev(g, `GAME.state.governance.proposals.unshift({
    id: '${p.proposal.id}', kind: 'dividend', title: '早先没通过的',
    amount: 100000, major: true, status: 'rejected',
    proposedDay: 1, decidedDay: 2, votes: [], approve: 0, oppose: 3,
    validUntilDay: null, consumedDay: null });`);
  expect(J(g, `gvConsumeMajor('dividend', 100000)`).ok).toBe(true);
  /* 同一份通过记录不能再用第二遍 */
  expect(J(g, `gvConsumeMajor('dividend', 100000)`).ok).toBe(false);
  expect(J(g, `governanceMajorGate('dividend', 100000)`).allowed)
    .toBe(false);
  /* 序号写坏/缺失：读档自愈后新议案不与旧号重号 */
  ev(g, `GAME.state.governance.seq = null;
    GAME.state.governance.proposals.push({
      id: 'gvp-7', kind: 'other', title: '旧议案', amount: 0,
      major: false, status: 'pending', proposedDay: 1,
      decidedDay: null, votes: [], approve: 0, oppose: 0,
      validUntilDay: null, consumedDay: null });
    governanceRestore();`);
  const p2 = J(g, `gvPropose('other', '新议案', 0)`);
  expect(p2.ok).toBe(true);
  expect(p2.proposal.id).toBe('gvp-8');
});

test('治理残缺旧档自愈：认不出的独董不留，付薪日子写坏不造天价欠费', () => {
  const g = createGame();
  load(g, 'governance.js');
  ev(g, `GAME.state.money.cash = 3000000;
    GAME.state.capital = GAME.state.capital || {};
    GAME.state.capital.equityStruct =
      { founderPct: 78, investorPct: 10, platformPct: 12 };
    GAME.mut.governance.establishBoard();
    GAME.mut.governance.appointIndependent('chen');
    gvEstablishSupervisory();`);
  const day = ev(g, 'GAME.state.time.day');
  /* 正常跨月补扣：独董月薪 15000 + 监事会 12000，各补 3 期 */
  ev(g, `GAME.state.governance.board.seats.forEach(function (s) {
      if (s.type === 'independent') s.nextPayDay = ${day} - 65; });
    GAME.state.governance.supervisory.nextPayDay = ${day} - 65;
    GAME.state.governance.lastDay = ${day} - 1;`);
  const cash0 = ev(g, 'GAME.state.money.cash');
  const tick = J(g, `governanceV250Tick(${day})`);
  expect(tick.due).toBe(81000);
  expect(tick.paid).toBe(81000);
  expect(ev(g, 'GAME.state.money.cash')).toBe(cash0 - 81000);
  expect(J(g, `governanceV250Tick(${day})`).changed).toBe(false);
  /* 残缺档：独董换成名单外的人、月薪负数、付薪日子负到离谱 */
  ev(g, `GAME.state.governance.board.seats.forEach(function (s) {
      if (s.type === 'independent') {
        s.candidateId = 'ghost'; s.monthlyYuan = -999999;
        s.annualYuan = -11999988; s.nextPayDay = -300000; } });
    GAME.state.governance.supervisory.nextPayDay = -300000;
    governanceRestore();`);
  const seats = J(g, 'GAME.state.governance.board.seats');
  expect(seats.some(s => s.type === 'independent')).toBe(false);
  expect(ev(g,
    'GAME.state.governance.supervisory.nextPayDay')).toBeGreaterThan(0);
  ev(g, `GAME.state.governance.lastDay = ${day};`);
  const tick2 = J(g, `governanceV250Tick(${day} + 1)`);
  expect(tick2.due).toBe(0);
  expect(tick2.arrears).toBe(0);
});

test('海外合并导出不漏特殊店号留档店；表格文字格不当公式算', () => {
  const g = createGame();
  load(g, 'overseas.js');
  load(g, 'governance.js');
  load(g, 'founder/founder.js');
  load(g, 'founder/founder2.js');
  const store = (id, storeNo, status, extra = {}) => ({
    id, storeNo, marketId: 'singapore', status, openedDay: 100,
    debtCny: 0, debtTranches: [], receivableCny: 0,
    lastSettledDay: 214, workingCashCny: 0, advanceRecords: [],
    localSupply: null, ledger: [], totals: {}, ...extra });
  const o = { stores: [store('ov-store-9', 9, 'open')],
    storeHistory: [store('constructor', 2, 'closed',
      { closedDay: 180 })],
    supplies: [], prep: null, prepHistory: [], store: null,
    supply: null, log: [], lastTickDay: 214, seq: 3 };
  ev(g, `GAME.state.overseas = ${JSON.stringify(o)}; overseasRestore();`);
  const snap = ev(g, 'JSON.stringify(GAME.state.overseas)');
  const merged = J(g, `overseasStoresArchiveExport('csv')`);
  expect(merged.segmentCount).toBe(2);
  expect(merged.historyCount).toBe(1);
  expect(merged.content).toContain('早先已经关了，账留档，2026年10月30日关店');
  /* 反复导出不改档 */
  J(g, `overseasStoresArchiveExport('text')`);
  J(g, `overseasStoreArchiveExport('constructor', 'csv')`);
  expect(ev(g, 'JSON.stringify(GAME.state.overseas)')).toBe(snap);
  /* 三份表格的文字格：公式打头的加记号，数字负数照旧 */
  expect(ev(g, `_ovCsvCell('=2+2')`)).toBe("'=2+2");
  expect(ev(g, `_gvCsvCell('@SUM(A1)')`)).toBe("'@SUM(A1)");
  expect(ev(g, `_fdr2CsvCell('+2+2')`)).toBe("'+2+2");
  expect(ev(g, `_fdr2CsvCell('-2+2')`)).toBe("'-2+2");
  expect(ev(g, `_ovCsvCell(-5)`)).toBe('-5');
  expect(ev(g, `_gvCsvCell('第 3 天')`)).toBe('第 3 天');
});

test('或有承诺拆小单受合计上限兜底；记住的草稿办时重查上限', () => {
  const g = createGame();
  load(g, 'scfinance.js');
  ev(g, `GAME.state.money.cash = 1000000;
    GAME.state.kitchen = GAME.state.kitchen || {};
    GAME.state.kitchen.suppliers =
      [{ id: 's1', name: '供应商甲', rel: 50 }];
    GAME.state.franchise = { stores: [
      { id: 'f1', name: '加盟店甲', state: '营业中', arrears: 0 } ] };`);
  /* 票据合计上限 = 现金 1.5 倍：三张 499999 贴满，第四张拒 */
  for (let i = 0; i < 3; i++) {
    expect(J(g, `scfIssueNote('s1', 499999, 90)`).ok).toBe(true);
  }
  const over = J(g, `scfIssueNote('s1', 10000, 90)`);
  expect(over.ok).toBe(false);
  expect(over.reason).toContain('上限');
  expect(J(g, 'scfinanceOverview()').notesOutstandingYuan)
    .toBe(1499997);
  /* 担保合计上限 = 现金一半 */
  expect(J(g, `scfSignGuarantee('f1', 200000)`).ok).toBe(true);
  expect(J(g, `scfSignGuarantee('f1', 200000)`).ok).toBe(true);
  expect(J(g, `scfSignGuarantee('f1', 200000)`).ok).toBe(false);
  expect(J(g, 'scfinanceOverview()').guaranteesActiveYuan).toBe(400000);
  /* 负数/零/超大/不是数字逐样拒，零副作用 */
  const snap = ev(g, 'JSON.stringify(GAME.state.scfinance)');
  for (const bad of ['0', '-50000', '99999999', `'abc'`, `'1e9'`]) {
    expect(J(g, `scfIssueNote('s1', ${bad}, 90)`).ok).toBe(false);
    expect(J(g, `scfSignGuarantee('f1', ${bad})`).ok).toBe(false);
  }
  expect(ev(g, 'JSON.stringify(GAME.state.scfinance)')).toBe(snap);
  /* 记住草稿 90 万后现金掉到 10 万：办时重查，拒且草稿留着 */
  const g2 = createGame();
  load(g2, 'scfinance.js');
  ev(g2, `GAME.state.money.cash = 100000;
    GAME.state.kitchen = GAME.state.kitchen || {};
    GAME.state.kitchen.suppliers =
      [{ id: 's1', name: '供应商甲', rel: 50 }];`);
  J(g2, `scfNoteAmountUI('900000')`);
  J(g2, 'scfSetAmountDraftRememberUI(true)');
  expect(J(g2, `scfIssueNote('s1',
    scfAmountDraftUI().noteAmount, 90)`).ok).toBe(false);
  expect(J(g2, 'scfinanceOverview()').notes).toHaveLength(0);
  expect(J(g2, 'scfAmountDraftUI()').noteAmount).toBe('900000');
});

test('存档 format 1 往返带住本批新状态；删非核心域旧档照常读', () => {
  const SIM_SRC = fs.readFileSync(path.join(SB, 'sim.js'), 'utf8');
  const TWIN_SRC = fs.readFileSync(path.join(SB, 'twinsave.js'), 'utf8');
  const SAVE_SRC = fs.readFileSync(path.join(SB, 'save.js'), 'utf8')
    .split('/* v2.5：以下启动尾行')[0];
  const fresh = () => {
    const g = createGame();
    runInContext(SIM_SRC, g, { filename: 'sim.js' });
    runInContext(TWIN_SRC, g, { filename: 'twinsave.js' });
    load(g, 'governance.js');
    load(g, 'scfinance.js');
    load(g, 'overseas.js');
    load(g, 'founder/founder.js');
    load(g, 'founder/founder2.js');
    runInContext(SAVE_SRC, g, { filename: 'save.js' });
    return g;
  };
  const bucket = (total, kind, band) => ({ total,
    byKind: total ? { [kind]: total } : {},
    byBand: total ? { [band]: total } : {} });
  const a = fresh();
  ev(a, `GAME.state.governance = {
      board: null, supervisory: null, proposals: [], meetings: [],
      decisions: [], arrears: 0, lastDay: GAME.state.time.day,
      seq: 5, log: [], majorLineYuan: 800000,
      majorLineHist: [
        { day: 200, proposalId: 'gvp-3', oldLineYuan: 400000,
          newLineYuan: 500000, passed: true, approve: 3, oppose: 0 },
        { day: 210, proposalId: 'gvp-5', oldLineYuan: 500000,
          newLineYuan: 800000, passed: true, approve: 3, oppose: 1 } ],
      majorLineReviewPast: [{
        day: 200, oldLineYuan: 400000, newLineYuan: 500000,
        approve: 3, oppose: 0, sinceDay: 200, partial: false,
        untilDay: 210,
        blocked: ${JSON.stringify(bucket(1, 'invest', 'between'))},
        confirmed: ${JSON.stringify(bucket(1, 'invest', 'between'))},
        passedDaily: ${JSON.stringify(bucket(2, 'contingent', 'between'))} }],
      majorLineReview: {
        day: 210, oldLineYuan: 500000, newLineYuan: 800000,
        approve: 3, oppose: 1, sinceDay: 210, partial: false,
        blocked: ${JSON.stringify(bucket(1, 'contingent', 'aboveBoth'))},
        confirmed: ${JSON.stringify(bucket(1, 'contingent', 'aboveBoth'))},
        passedDaily: ${JSON.stringify(bucket(0))} } };
    GAME.state.scfinance = { notes: [], guarantees: [], trust: null,
      log: [], lastDay: GAME.state.time.day,
      lastTickDay: GAME.state.time.day, seq: 0,
      amountDraft: { remember: true, noteAmount: '123456',
        guaranteeAmount: '654321' } };
    GAME.state.overseas = { stores: [], supplies: [], prep: null,
      prepHistory: [], store: null, supply: null, log: [],
      lastTickDay: GAME.state.time.day, seq: 3,
      storeHistory: [{ id: 'ov-store-1', storeNo: 1,
        marketId: 'singapore', status: 'closed', closedDay: 180,
        openedDay: 100, debtCny: 0, debtTranches: [],
        receivableCny: 0, lastSettledDay: 180, workingCashCny: 0,
        advanceRecords: [], localSupply: null, ledger: [],
        totals: {} }] };
    GAME.state.founderLife = {
      seq: 0, assets: [], debts: [], ledger: [], related: [],
      relatedWarnings: [], taxHist: [], bonusYears: {},
      reputationHit: 0, lastTickDay: null, lastMonthlyKey: '',
      legacy: { will: null, gifts: [], trust: null,
        familyEquityPct: 0,
        succession: { majorConfirmReignRecord: true,
          majorConfirmLog: [{ day: 211, kind: 'contingent',
            label: '或有承诺', amountYuan: 900000,
            note: '向供应商甲开承兑票据', mode: 'backstage' }] } } };`);
  const mem = {};
  put(a, '__st', { getItem: k => (k in mem ? mem[k] : null),
    setItem: (k, v) => { mem[k] = String(v); },
    removeItem: k => { delete mem[k]; } });
  expect(J(a, 'twinSaveNow(__st)').ok).toBe(true);
  const raw = mem.twin_save_v1;
  expect(JSON.parse(raw).format).toBe(1);

  const restore = rawText => {
    const g = fresh();
    put(g, '__raw', rawText);
    ev(g, `globalThis.__st = {
      getItem: function () { return globalThis.__raw; },
      setItem: function (k, v) { globalThis.__raw = String(v); },
      removeItem: function () { globalThis.__raw = null; } };
      twinSaveBoot(__st);`);
    return g;
  };
  const b = restore(raw);
  expect(J(b, 'governanceMajorLineReview()').history).toHaveLength(2);
  expect(J(b, 'scfAmountDraftUI()'))
    .toEqual({ noteAmount: '123456', guaranteeAmount: '654321' });
  expect(ev(b, 'scfAmountDraftRememberUI()')).toBe(true);
  expect(J(b, `overseasStoresArchiveExport('csv')`).historyCount)
    .toBe(1);
  expect(J(b, 'fdr2MajorConfirmLogView()').totalCount).toBe(1);
  expect(J(b, 'fdr2MajorConfirmLogView()').reignRecordOn).toBe(true);

  /* 极旧档：非核心域整键删掉，核心不丢、新状态回默认、再存仍 1 */
  const p = JSON.parse(raw);
  const cash0 = p.game.money.cash;
  for (const k of ['governance', 'scfinance', 'overseas',
    'founderLife', 'capops', 'groupfin']) delete p.game[k];
  const c = restore(JSON.stringify(p));
  expect(ev(c, 'GAME.state.money.cash')).toBe(cash0);
  expect(ev(c, 'GAME.state.governance')).toBeUndefined();
  expect(ev(c, 'GAME.state.overseas')).toBeUndefined();
  expect(J(c, 'scfAmountDraftUI()'))
    .toEqual({ noteAmount: '100000', guaranteeAmount: '200000' });
  expect(ev(c, 'scfAmountDraftRememberUI()')).toBe(false);
  expect(J(c, 'governanceMajorLineReview()').changed).toBe(false);
  expect(J(c, 'fdr2MajorConfirmLogView()').totalCount).toBe(0);
  expect(J(c, 'twinSaveNow(__st)').ok).toBe(true);
  expect(JSON.parse(ev(c, '__raw')).format).toBe(1);
});
