/* twin v3.41 深查 A 组（v3.38–v3.40 九个新系统）回归：
 * 坏档白给好处（没真花过钱的盘点/回应/检修/计划/推进、
 * 过期决议复活、假合并目标）、上限挤出（问询函满员、
 * 无效记录挤掉真记录）、序号撞号、未来交割提前进账、
 * 重复标的双计、快进跳过解禁提醒、关店申请与金额对不
 * 上真占桶、区域额度超分后收不回来。先红后绿。 */
import { test, expect } from 'vitest';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createGame, ev, put } from './harness.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const load = (g, f) => runInContext(fs.readFileSync(path.join(SB, f), 'utf8'), g, { filename: f });
function J(g, code) { return JSON.parse(ev(g, `JSON.stringify(${code})`)); }
const cash = g => ev(g, 'GAME.state.money.cash');
function setDay(g, day) { ev(g, `GAME.state.time.day = ${day}; gDay = ${day};`); }

/* ---------- 组织全家桶（org-page / org-dynamic / org-loop） ---------- */
function freshOrg(cashAmt = 2000000) {
  const g = createGame();
  load(g, 'org-align-ops.js');
  load(g, 'org-exec-ops.js');
  load(g, 'org-region-ops.js');
  load(g, 'org-staff-ops.js');
  load(g, 'org-page-ops.js');
  load(g, 'org-dynamic-ops.js');
  load(g, 'org-loop-ops.js');
  ev(g, `GAME.state.money.cash = ${cashAmt}; seedTalent(); seedAppr(); seedCross();`);
  put(g, 'confirm', () => true);
  return g;
}

test('org-page 坏档：没花过钱的盘点不白给办事好处', () => {
  const g = freshOrg();
  ev(g, `orgPageRestore({ v: 1, lastAuditDay: 214,
    audit: { startDay: 214, untilDay: 273, cost: 0, notified: 0, findings: null },
    stats: { audits: 1, spentTotal: 0 }, log: [] });`);
  expect(ev(g, 'orgPageDelta()')).toBe(0);
  expect(J(g, 'orgPageView()').audit.active).toBe(false);
  // 真花过钱的那轮照常管用
  ev(g, `orgPageRestore({ v: 1, lastAuditDay: 214,
    audit: { startDay: 214, untilDay: 273, cost: 15000, notified: 0, findings: null },
    stats: { audits: 1, spentTotal: 15000 }, log: [] });`);
  expect(ev(g, 'orgPageDelta()')).toBeGreaterThan(0);
});

test('org-dynamic 坏档：序号撞号不丢部门、假合并目标不撤摊、无效部门不挤真部门', () => {
  const g = freshOrg();
  // 已有 dept-1 但 nextSeq 归零：新设不能再发 dept-1
  ev(g, `orgDynRestore({ v: 1, lastActionDay: 190, settleUntilDay: null,
    settleNotified: 0, nextSeq: 1,
    depts: [{ id: 'dept-1', name: '团餐事业部', centerId: 'ops',
      headcount: 5, createdDay: 190, mergedFrom: [] }],
    mergedAway: { 'sub-dlv': 'dept-999' }, regions: {}, reports: {},
    stats: { actions: 1, spentTotal: 30000 }, log: [] });`);
  let v = J(g, 'orgDynView()');
  expect(v.subs.map(u => u.id)).toContain('sub-dlv'); // 假目标不撤配送管理
  expect(v.merges).toBe(0);
  const r = J(g, `orgDynCreateDept({ name: '夜宵事业部', centerId: 'ops', headcount: 3 })`);
  expect(r.ok).toBe(true);
  expect(r.deptId).not.toBe('dept-1');
  v = J(g, 'orgDynView()');
  expect(v.depts.map(d => d.name).sort()).toEqual(['团餐事业部', '夜宵事业部'].sort());
  // 八条无效部门排在前面，真部门不能被上限挤掉
  const bad = Array.from({ length: 8 }, (_, i) => ({ id: 'dept-' + (50 + i),
    name: '<x>', centerId: 'ops', headcount: 3, createdDay: 190, mergedFrom: [] }));
  put(g, 'badDepts341', bad);
  ev(g, `orgDynRestore({ v: 1, lastActionDay: 190, settleUntilDay: null,
    settleNotified: 0, nextSeq: 60, depts: badDepts341.concat([
      { id: 'dept-9', name: '团餐事业部', centerId: 'ops',
        headcount: 5, createdDay: 190, mergedFrom: [] }]),
    mergedAway: {}, regions: {}, reports: {},
    stats: { actions: 1, spentTotal: 30000 }, log: [] });`);
  expect(J(g, 'orgDynView()').depts.map(d => d.id)).toEqual(['dept-9']);
});

test('org-loop 坏档：过期决议不复活、没任命记录不顶掉在任负责人', () => {
  const g = freshOrg();
  ev(g, `orgLoopRestore({ v: 1, lastAppointDay: null, lastPerfDay: 100,
    lastMeetingDay: 100, lastAuditDay: 100,
    appointments: { ops: { name: '假负责人', source: 'external', fromDept: '', day: 214 } },
    perfTarget: { tier: 'steady', day: 100, untilDay: 99999, notified: 0 },
    meeting: { topic: 'cost', day: 100, untilDay: 99999, notified: 0 },
    audit: { day: 100, untilDay: 99999, findings: 5, notified: 0 },
    stats: { appoints: 0, perfSets: 1, meetings: 1, audits: 1, spentTotal: 0 }, log: [] });`);
  const v = J(g, 'orgLoopView()');
  expect(v.meeting).toBeNull();
  expect(v.audit).toBeNull();
  expect(v.perfTarget).toBeNull();
  expect(v.units.find(u => u.id === 'ops').leadName).not.toBe('假负责人');
  expect(ev(g, 'orgLoopDelta()')).toBe(0);
});

/* ---------- margin ---------- */
function freshMargin() {
  const g = createGame();
  load(g, 'margin-ops.js');
  ev(g, 'GAME.state.money.cash = 2000000;');
  put(g, 'confirm', () => true);
  return g;
}
const inq = (i, status) => ({ id: 'MG200-' + i, kind: 'bigorder', sym: '002512.SZ',
  name: '城配快运', day: 200, dueDay: 205, amount: 600000, detail: 'x',
  status, replyDay: status === 'replied' ? 201 : 0, fee: 0, fine: 0 });

test('margin 上限挤出：已了结问询函不挤掉未回的、满员不挡新函', () => {
  const g = freshMargin();
  // 40 封已回复排前面，1 封未回的排最后：清洗不能把未回的挤掉
  put(g, 'inqs341', [...Array.from({ length: 40 }, (_, i) => inq(i + 1, 'replied')),
    inq(99, 'open')]);
  ev(g, `marginRestore({ v: 1, engagedDay: 200, lastTickDay: 214, seq: 99,
    holdings: {}, debt: 0, creditCash: 0, restrictedUntilDay: 0, lastWarnDay: 0,
    inquiries: inqs341, seen: {}, trades: [],
    stats: { bought: 0, soldNet: 0, interestPaid: 0, interestOwed: 0,
      forcedSold: 0, repaid: 0, replyFees: 0, fines: 0, inquiries: 41 }, log: [] });`);
  let v = J(g, 'marginView()');
  expect(v.openInquiries.map(x => x.id)).toContain('MG200-99');
  // 满 40 封已了结时新触发照样发函（腾已了结的）
  const g2 = freshMargin();
  put(g2, 'inqs341', Array.from({ length: 40 }, (_, i) => inq(i + 1, 'replied')));
  ev(g2, `marginRestore({ v: 1, engagedDay: 200, lastTickDay: 213, seq: 40,
    holdings: {}, debt: 0, creditCash: 0, restrictedUntilDay: 0, lastWarnDay: 0,
    inquiries: inqs341, seen: {}, trades: [],
    stats: { bought: 0, soldNet: 0, interestPaid: 0, interestOwed: 0,
      forcedSold: 0, repaid: 0, replyFees: 0, fines: 0, inquiries: 40 }, log: [] });
    GAME.state.cross.orderbook334 = { orders: [
      { id: 'ob1', sym: '002512.SZ', name: '城配快运', side: 'buy',
        placedDay: 214, priceC: 1000, qty: 100000 }], fills: [] };`);
  const t = J(g2, 'marginTick()');
  expect(t.inquiriesIssued).toBe(1);
  v = J(g2, 'marginView()');
  expect(v.openInquiries.length).toBe(1);
  expect(v.inquiries.length).toBeLessThanOrEqual(40);
});

test('margin 序号撞号：坏档 seq 归零后新函不与旧函同号', () => {
  const g = freshMargin();
  put(g, 'inqs341', [inq(1, 'replied')]);
  ev(g, `marginRestore({ v: 1, engagedDay: 200, lastTickDay: 213, seq: 0,
    holdings: {}, debt: 0, creditCash: 0, restrictedUntilDay: 0, lastWarnDay: 0,
    inquiries: inqs341, seen: {}, trades: [],
    stats: { bought: 0, soldNet: 0, interestPaid: 0, interestOwed: 0,
      forcedSold: 0, repaid: 0, replyFees: 0, fines: 0, inquiries: 1 }, log: [] });
    GAME.state.cross.orderbook334 = { orders: [
      { id: 'ob1', sym: '002512.SZ', name: '城配快运', side: 'buy',
        placedDay: 214, priceC: 1000, qty: 100000 }], fills: [] };`);
  // 旧函号 MG200-1，新函在 214 发：号里带日子本不撞；把旧函改成今天的号再测
  ev(g, `GAME.state.cross.margin338.inquiries[0].id = 'MG214-1';`);
  expect(J(g, 'marginTick()').inquiriesIssued).toBe(1);
  const ids = J(g, 'marginView()').inquiries.map(x => x.id);
  expect(ids.length).toBe(2); // 撞号会被清洗去重吞掉一封
  expect(new Set(ids).size).toBe(ids.length);
});

/* ---------- rival ---------- */
function freshRival() {
  const g = createGame();
  load(g, 'rival-sentiment-ops.js');
  ev(g, `GAME.state.money.cash = 2000000;
    GAME.state.stores.list = [
      { id: 1, name: '行无疆·广州1店', city: '广州', kind: '粤菜', status: '营业中' }];`);
  put(g, 'confirm', () => true);
  return g;
}
const rivalMove = { id: 'rs338-mkl:c1', triggerKey: 'mkl:c1', triggerKind: 'promo',
  triggerName: '促销活动', rivalId: 'yuechen', rivalName: '粤陈记', tactic: 'price',
  startDay: 212, days: 7, endDay: 218, drag: 0.009, mitigated: 0, endedNotified: 0 };

test('rival 坏档：没花过钱的回应不占冷却、序号不撞号', () => {
  const g = freshRival();
  put(g, 'mv341', rivalMove);
  ev(g, `rivalSent338Restore({ v: 1, seq: 1, engagedDay: 212, lastTickDay: 214,
    seen: { 'mkl:c1': 212 }, moves: [mv341],
    responses: [{ id: 'rs338-r1', kind: 'pr', day: 214, endDay: 220, cost: 0, relief: 0 }],
    snaps: [], stats: { moves: 1, responses: 1, spent: 0 }, log: [] });`);
  const q = J(g, `rivalSent338Quote({ kind: 'pr' })`);
  expect(q.can).toBe(true); // 零成本假回应不挡真回应
  // seq 归零 + 已有 rs338-r1（真花过钱的旧回应）：新回应不能撞号被清洗吞掉
  const g2 = freshRival();
  put(g2, 'mv341', rivalMove);
  ev(g2, `rivalSent338Restore({ v: 1, seq: 0, engagedDay: 212, lastTickDay: 214,
    seen: { 'mkl:c1': 212 }, moves: [mv341],
    responses: [{ id: 'rs338-r1', kind: 'quality', day: 180, endDay: 189,
      cost: 15000, relief: 0.005 }],
    snaps: [], stats: { moves: 1, responses: 1, spent: 15000 }, log: [] });`);
  const r = J(g2, `rivalSent338Respond({ kind: 'pr' })`);
  expect(r.ok).toBe(true);
  ev(g2, 'rivalSent338Restore(GAME.state.cross.rivalsent338);');
  expect(J(g2, 'rivalSent338View()').responses.length).toBe(2);
});

/* ---------- equipsafe ---------- */
test('equipsafe 坏档：低于真价的轮次不白给来客', () => {
  const g = createGame();
  load(g, 'store-equipsafe-ops.js');
  ev(g, `GAME.state.money.cash = 500000;
    GAME.state.stores.list = [
      { id: 1, name: '行无疆·广州1店', city: '广州', kind: '粤菜', status: '营业中',
        seats: 60, staff: 14, revenue: 9000, health: 62, rating: 4.0 }];`);
  ev(g, `equipSafe339Restore({ v: 1, seq: 2, lastTickDay: 214,
    rounds: [{ id: 'es339-1', kind: 'overhaul', storeId: 1, storeName: '行无疆·广州1店',
      day: 213, startDay: 214, endDay: 220, cost: 800, bonus: 0.006,
      equipHealth: 57, riskScore: 40, endedLogged: false }],
    cooldowns: {}, stats: { overhauls: 1, selfchecks: 0, spent: 800 }, log: [] });`);
  expect(ev(g, 'equipSafe339Bonus(1)')).toBe(0);
  expect(ev(g, 'equipSafe339TrafficFactor(1)')).toBe(1);
});

/* ---------- founder ---------- */
function freshFounder() {
  const g = createGame();
  load(g, 'capital/capital.js');
  load(g, 'capital/listed.js');
  load(g, 'founder-view-ops.js');
  ev(g, 'capState(); GAME.state.money.cash = 265700;');
  put(g, 'confirm', () => true);
  return g;
}
function listedFounder(g, listDay = 100) {
  ev(g, `var st = capState();
    st.equityStruct.founderPct = 58.5;
    st.listed = { listed: true, code: '603901.SH', name: '行无疆',
      listDay: ${listDay}, issuePriceC: 1800,
      sharesTotal: 100000000, sharesFloat: 25000000,
      bars: [{ d: 214, o: 1950, h: 2050, l: 1900, c: 2000,
        prevCloseC: 1900, v: 1000000, amtC: 2000000000, turnover: 0.04 }],
      institutions: [], pledge: { shares: 0, loanC: 0, day: 0, hist: [] },
      costLots: [], reductions: [], divHist: [], disclosures: [] };
    st.ipo = { stage: '已上市' };`);
}

test('founder 快进不跳过解禁提醒：一次跳过解禁日也提醒一次', () => {
  const g = freshFounder();
  listedFounder(g, 100); // 解禁日 = 100 + 1095 = 1195
  expect(J(g, `founderViewSetPlan('stake', { direction: 'watch', leadDays: 30 })`).ok).toBe(true);
  setDay(g, 1250); // 一次快进跳过整个提前提醒窗口
  const t = J(g, 'founderViewTick()');
  expect(t.reminders).toBe(1);
  expect(t.msgs[0]).toContain('解禁');
  expect(J(g, 'founderViewTick()').reminders).toBe(0); // 不重复
});

test('founder 坏账：控股比例缺失明说暂缺、未来挂牌不假上市、没付咨询费的计划不认', () => {
  const g = freshFounder();
  listedFounder(g, 100);
  ev(g, 'GAME.state.capital.equityStruct.founderPct = undefined;');
  let v = J(g, 'founderViewView()');
  expect(v.founderPct).toBeNull();
  expect(v.controlTxt).toContain('暂缺');
  expect(v.founderShares).toBeNull();
  const g2 = freshFounder();
  listedFounder(g2, 400); // 挂牌日在未来
  v = J(g2, 'founderViewView()');
  expect(v.listed).toBe(false);
  expect(v.founderShares).toBeNull();
  const g3 = freshFounder();
  ev(g3, `founderViewRestore({ v: 1, engagedDay: 214, lastTickDay: 214,
    plans: { stake: { direction: 'watch', thresholdPct: null, leadDays: 30,
      setDay: 214, feeYuan: 0 }, dividend: null },
    lastSetDay: { stake: 0, dividend: 0 }, fired: {},
    stats: { sets: 1, feesYuan: 0, reminders: 0 }, log: [] });`);
  expect(J(g3, 'founderViewView()').plans.stake).toBeNull();
});

/* ---------- ma-integrate ---------- */
function freshMa() {
  const g = createGame();
  load(g, 'capital/capital.js');
  load(g, 'sector-index-ops.js');
  load(g, 'sector-invest-ops.js');
  load(g, 'takeover-ops.js');
  load(g, 'ma-integrate-ops.js');
  ev(g, 'capState(); GAME.state.money.cash = 100000000;');
  put(g, 'confirm', () => true);
  return g;
}
function acqDeal(over = {}) {
  return Object.assign({ id: 'ACQD9', stage: '已交割', targetName: '老街粉面',
    priceC: 300000000, refRangeC: [200000000, 240000000], closedDay: 200,
    outcome: '留牌经营',
    brandSnapshot: { name: '老街粉面', trueRevC: 5000000000, trueEbitdaC: 500000000 } }, over);
}

test('ma 坏档：重复标的不双计商誉、未来交割不提前进账、没推进过的进度不白涨', () => {
  const g = freshMa();
  put(g, 'acq341', { deals: [acqDeal(), acqDeal()],
    holdings: [{ dealId: 'ACQD9', integStartDay: 200 }] });
  ev(g, 'GAME.state.acquire = acq341;');
  let v = J(g, 'maIntegView()');
  expect(v.dealCount).toBe(1);
  expect(v.goodwillNet).toBe(800000); // 300万 - 参考价中值220万，只算一遍
  const g2 = freshMa();
  put(g2, 'acq341', { deals: [acqDeal({ closedDay: 400 })],
    holdings: [{ dealId: 'ACQD9', integStartDay: 400 }] });
  ev(g2, 'GAME.state.acquire = acq341;');
  expect(J(g2, 'maIntegView()').dealCount).toBe(0);
  expect(J(g2, `maIntegPush('acq:ACQD9', 'people')`).ok).toBe(false);
  expect(cash(g2)).toBe(100000000);
  // boost 自报满格但从没推进过（lastPushDay=0）：不认
  const g3 = freshMa();
  put(g3, 'acq341', { deals: [acqDeal()], holdings: [{ dealId: 'ACQD9', integStartDay: 214 }] });
  ev(g3, `GAME.state.acquire = acq341;
    maIntegRestore({ v: 1, engagedDay: 214,
      deals: { 'acq:ACQD9': { boost: { people: 100, supply: 100, brand: 100, system: 100 },
        lastPushDay: 0, impairAccum: 0, lastTestDay: 0, lastImpairDay: 0, tests: 0 } },
      stats: { pushes: 0, pushSpent: 0, tests: 0, auditSpent: 0, impairTotal: 0 }, log: [] });`);
  v = J(g3, 'maIntegView()');
  expect(v.deals[0].overallPct).toBe(0);
  // 无效桩号排前面不挤掉真桩的推进记录
  const junk = {};
  for (let i = 0; i < 60; i++) junk['junk' + i] = { boost: { people: 8 },
    lastPushDay: 210, impairAccum: 0, lastTestDay: 0, lastImpairDay: 0, tests: 0 };
  junk['acq:ACQD9'] = { boost: { people: 8, supply: 0, brand: 0, system: 0 },
    lastPushDay: 210, impairAccum: 0, lastTestDay: 0, lastImpairDay: 0, tests: 0 };
  put(g3, 'junk341', junk);
  ev(g3, `maIntegRestore({ v: 1, engagedDay: 200, deals: junk341,
    stats: { pushes: 1, pushSpent: 25000, tests: 0, auditSpent: 0, impairTotal: 0 }, log: [] });`);
  expect(J(g3, 'maIntegView()').deals[0].dims[0].boost).toBe(8);
});

/* ---------- mkt-region ---------- */
function freshMkt() {
  const g = createGame();
  load(g, 'org-region-ops.js');
  load(g, 'marketing-ledger-ops.js');
  load(g, 'mkt-region-ops.js');
  ev(g, `GAME.state.money.cash = 2000000;
    GAME.state.stores.list = [
      { id: 1, name: '行无疆·广州1店', city: '广州', status: '营业中' },
      { id: 2, name: '行无疆·深圳1店', city: '深圳', status: '营业中' },
      { id: 3, name: '行无疆·上海1店', city: '上海', status: '营业中' },
      { id: 7, name: '行无疆·停业店', city: '广州', status: '停业' }];`);
  put(g, 'confirm', () => true);
  return g;
}
function fundedMkt(g) {
  expect(J(g, 'mktLedgerSetPool(300000)').ok).toBe(true);
  expect(J(g, `mktLedgerAllocateChannel('offline', 120000)`).ok).toBe(true);
  expect(J(g, `mktLedgerAllocateChannel('ad', 60000)`).ok).toBe(true);
}

test('mkt-region：关着门的店递不了申请、金额对不上批不下且零副作用', () => {
  const g = freshMkt();
  fundedMkt(g);
  const r0 = J(g, `mktRegionApply({ storeId: 7, amount: 20000 })`);
  expect(r0.ok).toBe(false);
  expect(J(g, 'mktRegionView()').apps).toEqual([]);
  const r = J(g, `mktRegionApply({ storeId: 1, amount: 20000 })`);
  expect(r.ok).toBe(true);
  // 坏档把台账金额改小：审批不能照小额放行、真占大额
  ev(g, 'GAME.state.cross.mktregion340.apps[0].amount = 1000;');
  const before = cash(g);
  const d = J(g, `mktRegionDecide('${r.app.id}', { approve: true })`);
  expect(d.ok).toBe(false);
  expect(cash(g)).toBe(before);
  const v = J(g, 'mktRegionView()');
  expect(v.apps[0].status).toBe('待审批'); // 活动账那边没被占桶
  expect(v.regions.find(x => x.id === 'south').grantHeld).toBe(0);
});

test('mkt-region：区域额度已超分时能一截截收回来', () => {
  const g = freshMkt();
  fundedMkt(g); // 渠道桶合计 18 万
  ev(g, `mktRegionRestore({ v: 1, seq: 0,
    regionCaps: { south: 170000, east: 170000 }, apps: [], log: [] });`);
  expect(J(g, 'mktRegionView()').overAllocated).toBe(true);
  const r = J(g, `mktRegionSetQuota('south', 100000)`); // 收一截，合计仍超但在变好
  expect(r.ok).toBe(true);
  const r2 = J(g, `mktRegionSetQuota('east', 80000)`);
  expect(r2.ok).toBe(true);
  expect(J(g, 'mktRegionView()').overAllocated).toBe(false);
  // 变差方向照样拦
  expect(J(g, `mktRegionSetQuota('south', 200000)`).ok).toBe(false);
});

/* ---------- 文案与死按钮总扫 ---------- */
test('九卡文案禁令与按钮绑定：无裸第X天、无实现说法、按钮都有去处', () => {
  const cards = [];
  const go = freshOrg(); cards.push(ev(go, 'orgPageCardHTML()'), ev(go, 'orgDynCardHTML()'),
    ev(go, 'orgLoopCardHTML()'));
  const gmg = createGame();
  load(gmg, 'capital/capital.js'); load(gmg, 'sector-index-ops.js');
  load(gmg, 'sector-invest-ops.js'); load(gmg, 'margin-ops.js');
  ev(gmg, 'capState(); GAME.state.money.cash = 2000000;');
  cards.push(ev(gmg, 'marginCardHTML()'));
  cards.push(ev(freshRival(), 'rivalSent338CardHTML()'));
  const ge = createGame(); load(ge, 'store-equipsafe-ops.js');
  ev(ge, `GAME.state.stores.list = [{ id: 1, name: '行无疆·广州1店', city: '广州',
    kind: '粤菜', status: '营业中', seats: 60, staff: 14, revenue: 9000, health: 62 }];`);
  cards.push(ev(ge, 'equipSafe339CardHTML()'));
  cards.push(ev(freshFounder(), 'founderViewCardHTML()'));
  cards.push(ev(freshMa(), 'maIntegCardHTML()'));
  const gm = freshMkt(); fundedMkt(gm); cards.push(ev(gm, 'mktRegionCardHTML()'));
  for (const html of cards) {
    expect(html).not.toMatch(/第\s*\d+\s*天/);
    for (const bad of ['引擎', '模型', '状态机', 'LLM', '工作台', '口径', '懒种子', '单一出口']) {
      expect(html).not.toContain(bad);
    }
    expect(html).toMatch(/\d{4}年\d{1,2}月\d{1,2}日/);
  }
});
