/* twin v3.25 全面深查 A 组：v3.22–v3.24 新系统审计回归。
 * 提成租约 / 工伤险 / 私域团购 / 临期去化 / 跨店支援 /
 * 晨间简报 / 设备维保 / 宴会预订 / 现金日历：
 * 大额门聚合、拒绝零副作用、坏档钳回、跳天一致、防重复入账。 */
import { test, expect } from 'vitest';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createGame, ev } from './harness.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const load = (g, f) => runInContext(fs.readFileSync(path.join(SB, f), 'utf8'), g, { filename: f });
function J(g, code) { return JSON.parse(ev(g, `JSON.stringify(${code})`)); }
const cash = g => ev(g, 'GAME.state.money.cash');
const TODAY = 214;
function fresh(cashAmt = 900000) {
  const g = createGame();
  for (const f of ['rent-ops.js', 'insure-ops.js', 'groupbuy-ops.js', 'expiry-ops.js',
    'peak-ops.js', 'morning-brief.js', 'equip-ops.js', 'banquet-ops.js', 'cashcal-ui.js']) load(g, f);
  ev(g, `gDay = ${TODAY}; if (GAME.state.time) GAME.state.time.day = ${TODAY};
    GAME.state.stores.list = [
      { id: 1, name: '行无疆·广州1店', city: '广州', area: 200, seats: 120, staff: 18,
        health: 90, rating: 4.6, revenue: 9000, revTotal: 1000000, status: '营业中' },
      { id: 2, name: '行无疆·客村店', city: '广州', area: 250, seats: 60, staff: 12,
        health: 88, rating: 4.4, revenue: 4000, revTotal: 500000, status: '营业中' }
    ];
    GAME.state.money.cash = ${cashAmt};
    GAME.state.money.journal = [];
    GAME.state.employees.list = [{ status: '在职' }, { status: '在职' }];
    GAME.state.inventory.items = [
      ['五花肉（冷鲜）', '1,240 斤', '186 斤', 6.7, '正常']
    ];
    GAME.state.dishes = { library: [
        { id: 'd1', name: '现炒回锅肉饭', cat: '家常菜', price: 100 }
      ], menu: ['d1'], combo: { combos: [] } };
    globalThis.membEnroll = function () { return true; };`);
  return g;
}
function adv(g, n) {
  ev(g, `gDay += ${n}; if (GAME.state.time) GAME.state.time.day = gDay;`);
}

test('提成租约：提前改约违约金并入大额门聚合，被拦一分不动', () => {
  const g = fresh();
  expect(J(g, "rentOpsNegotiate(1, 'baseShare', {})").ok).toBe(true);
  adv(g, 5);
  expect(J(g, 'rentOpsTick()').signed).toBe(1);
  adv(g, 100); // 过 90 天冷却、合同未到期，提前改要付违约金
  J(g, 'rentOpsTick()'); // 先把对账差额结掉，再看谈判这一笔
  const q = J(g, "rentOpsQuote(1, 'pureShare')");
  expect(q.can).toBe(true);
  expect(q.earlyFee).toBeGreaterThan(0);
  ev(g, `globalThis.__gateFee = null;
    governanceMajorExecuteGate = function (kind, fee, opts) {
      globalThis.__gateFee = fee;
      return { needFounderConfirm: true, reason: '这件大事须你亲手拍板' };
    };`);
  const before = cash(g);
  const r = J(g, "rentOpsNegotiate(1, 'pureShare', {})");
  expect(r.ok).toBe(false);
  expect(r.reason).toBe('gate');
  // 门要看的是整笔承诺：谈判费 + 谈成后要付的违约金，不能只看谈判费
  expect(ev(g, 'globalThis.__gateFee')).toBe(q.fee + q.earlyFee);
  expect(cash(g)).toBe(before);
});

test('提成租约：违约金付不出留单重试，办结计数不重复涨', () => {
  const g = fresh(10);
  ev(g, `rentOpsRestore({ v: 1, seq: 1, contracts: {}, talks: [
      { id: 'ro-1', storeId: '1', mode: 'pureShare', fee: 5000, earlyFee: 100000,
        score: 90, fixedMonthly: 24000, startDay: ${TODAY - 7}, dueDay: ${TODAY} }
    ], failUntil: {}, lastSwitch: {},
    stats: { talksDone: 0, signed: 0, broken: 0, settled: 0, adjTotal: 0, checks: 0 }, log: [] });`);
  J(g, 'rentOpsTick()');
  J(g, 'rentOpsTick()');
  const st = J(g, 'GAME.state.cross.rentops');
  expect(st.talks.length).toBe(1); // 没付出去，单子留着
  expect(st.stats.talksDone).toBe(0); // 重试不重复计数
  ev(g, 'GAME.state.money.cash = 900000;');
  expect(J(g, 'rentOpsTick()').signed).toBe(1);
  expect(J(g, 'GAME.state.cross.rentops.stats.talksDone')).toBe(1);
});

test('提成租约坏档：提成率零、合同期天文数钳回界内', () => {
  const g = fresh();
  ev(g, `rentOpsRestore({ v: 1, seq: 0, contracts: { '1': {
      storeId: '1', mode: 'pureShare', fixedMonthly: 24000, baseMonthly: 0, rate: 0,
      startDay: ${TODAY - 10}, endDay: 100000, cycleStartDay: ${TODAY - 10},
      revBase: 1000000, lastCheckDay: 100000 } },
    talks: [], failUntil: {}, lastSwitch: {}, stats: {}, log: [] });`);
  const c = J(g, "GAME.state.cross.rentops.contracts['1']");
  expect(c.rate).toBeGreaterThanOrEqual(0.09); // 纯提成不许零提成白退租金
  expect(c.endDay).toBeLessThanOrEqual(c.startDay + 360);
  expect(c.lastCheckDay).toBeLessThanOrEqual(TODAY);
});

test('工伤险坏档：赔款按档位复算、金额按伤情封顶、保费与培训期限钳回', () => {
  const g = fresh();
  ev(g, `insureOpsRestore({ v: 1, seq: 1, tier: 'full', lastChangeDay: ${TODAY},
    nextPremiumDay: ${TODAY + 366}, lastRiskDay: ${TODAY},
    claims: [{ id: 'io-1', storeId: 1, storeName: '行无疆·广州1店', role: 'cut', sev: 1,
      eventDay: ${TODAY}, desc: '划伤', medical: 3000, wageLoss: 1000000, legal: 1000000,
      total: 2003000, tierAtEvent: 'basic', expectedPayout: 80000, status: 'reviewing',
      reportDay: ${TODAY}, dueDay: ${TODAY + 366}, payout: 0,
      restUntilDay: ${TODAY + 180}, returned: false, overdueLogged: false }],
    trainJobs: [], trainings: { '1': { lastDay: ${TODAY}, protectUntilDay: ${TODAY + 366}, count: 1 } },
    stats: {}, log: [] });`);
  const v = J(g, 'insureOpsView()');
  const c = v.claims[0];
  expect(c.wageLoss).toBeLessThanOrEqual(9 * 180); // 轻伤休养至多 9 天
  expect(c.legal).toBe(0); // 轻伤没有法律费用那截
  expect(c.expectedPayout).toBe(700); // 基础档只保医药：(3000-2000)×70%
  expect(c.dueDay).toBeLessThanOrEqual(TODAY + 5);
  expect(c.restUntilDay).toBeLessThanOrEqual(TODAY + 9);
  expect(v.nextPremiumDay).toBeLessThanOrEqual(TODAY + 30); // 不许一年免保费
  expect(v.stores.find(s => s.storeId === 1).trainedUntil).toBeLessThanOrEqual(TODAY + 90);
});

test('团购：同团长排期中的团也算档期，歇够天数才能再开下一场', () => {
  const g = fresh();
  expect(J(g, "groupbuyOpsSign('wangjie', {})").ok).toBe(true);
  const pkg = J(g, 'groupbuyOpsPackages()')[0];
  const r1 = J(g, `groupbuyOpsOpen('wangjie', ${JSON.stringify(pkg.id)}, { days: 3, startOffset: 1 })`);
  expect(r1.ok).toBe(true); // 明天起连开 3 天
  const before = cash(g);
  // 上一场还没办完、更没结算，紧接着排下一场是绕档期
  const r2 = J(g, `groupbuyOpsOpen('wangjie', ${JSON.stringify(pkg.id)}, { days: 3, startOffset: 5 })`);
  expect(r2.ok).toBe(false);
  expect(cash(g)).toBe(before);
  expect(J(g, 'groupbuyOpsView()').campaigns.length).toBe(1);
});

test('团购：没办完的团不许提前结算，套餐价封顶、坏档核销钳回', () => {
  const g = fresh();
  ev(g, `GAME.state.dishes.library[0].price = 100000;`);
  expect(J(g, 'groupbuyOpsPackages()')[0].price).toBeLessThanOrEqual(500);
  ev(g, `groupbuyOpsRestore({ v: 1, seq: 1,
    leaders: { wangjie: { signed: true, signedDay: ${TODAY}, untilDay: 100000,
      cooldownUntil: null, relation: 50, campaigns: 0, totalRedeemed: 0,
      totalCommission: 0, totalMembers: 0, lastEndDay: null } },
    campaigns: [{ id: 'gb-1', leaderId: 'wangjie', packageId: 'dish:d1',
      packageName: '团购券', packageCat: '家常菜', price: 500, rate: 0.25,
      days: 7, startDay: ${TODAY + 1}, endDay: ${TODAY + 7}, status: '待结算',
      traffic: 0.05, expectedRedeem: 700000,
      daily: [{ day: ${TODAY + 1}, redeemed: 100000, prepFactor: 1, note: '' }],
      redeemed: 100000, commission: 0, members: 0, memberCredited: false,
      settledDay: null, prepNote: '', createdDay: ${TODAY} }],
    stats: {}, log: [] });`);
  const v = J(g, 'groupbuyOpsView()');
  expect(v.leaders.find(l => l.id === 'wangjie').untilDay).toBeLessThanOrEqual(TODAY + 89);
  expect(v.campaigns[0].redeemed).toBeLessThanOrEqual(200); // 一天核销不许天文数
  const before = cash(g);
  const r = J(g, "groupbuyOpsSettle('gb-1', {})");
  expect(r.ok).toBe(false); // 团还没办完，佣金与会员都不许先结
  expect(cash(g)).toBe(before);
});

test('临期去化坏档：负数库存不摆批、未来日期不锁死批次与特价', () => {
  const g = fresh();
  ev(g, `GAME.state.inventory.items = [
      ['五花肉（冷鲜）', '-1,240 斤', '186 斤', 6.7, '正常'] ];`);
  expect(J(g, 'expiryOpsView()').batches.length).toBe(0);
  ev(g, `GAME.state.inventory.items = [
      ['五花肉（冷鲜）', '1,240 斤', '186 斤', 6.7, '正常'] ];
    expiryOpsRestore({ v: 1, seq: 0, engagedDay: 100000, handled: {},
      specials: [{ storeId: '1', inv: '五花肉（冷鲜）', fromDay: ${TODAY},
        untilDay: ${TODAY + 7}, bonus: 0.04 }],
      lastSpecial: { '1': 100000 }, lastStaff: { '1': 100000 },
      warned: {}, stats: {}, log: [] });`);
  const v = J(g, 'expiryOpsView()');
  expect(v.batches.length).toBe(1); // 开始管的日子不许写到未来把批次锁没
  expect(ev(g, `expiryOpsTrafficBonus(1, ${TODAY + 3})`)).toBe(0); // 特价只卖到明日
  const q = J(g, `expiryOpsQuote(${JSON.stringify(v.batches[0].id)}, 'special')`);
  expect(q.can).toBe(true); // 上次特价日不许写到未来长期封死
});

test('跨店支援坏档：疲劳按档位复算、休整期限钳回', () => {
  const g = fresh();
  ev(g, `peakOpsRestore({ v: 1, seq: 1, lastTickDay: ${TODAY},
    teams: [{ id: 'pk-1', tier: 'small', heads: 3, donorId: 2, donorName: '客村店',
      targetId: 1, targetName: '广州1店', crossCity: false, days: 3,
      startDay: ${TODAY + 1}, endDay: ${TODAY + 4}, subsidy: 1080, transport: 270,
      cost: 1350, fatiguePerDay: 30, fatigue: 0, departedLogged: false,
      returned: false, fatigueApplied: false, restUntilDay: null }],
    cooldowns: { '2': { untilDay: ${TODAY + 30}, fatigue: 60 } },
    stats: {}, log: [] });`);
  const st = J(g, 'GAME.state.cross.peakops');
  expect(st.teams[0].fatiguePerDay).toBe(9); // 小队同城每天疲劳按档位算
  expect(st.cooldowns['2'].untilDay).toBeLessThanOrEqual(TODAY + 10);
});

test('晨间简报坏数据：负数应付、已注销证照、坏昨日账不摆假数', () => {
  const g = fresh();
  ev(g, `GAME.state.scfinance = { notes: [], payTerms: { entries: [
      { supName: '坏账供应商', amount: -50000, penaltyOwed: 0, dueDay: ${TODAY - 1}, status: '逾期' } ] } };
    GAME.state.cross.law = { licenses: [
      { storeName: '行无疆·广州1店', type: 'food', expiryDay: ${TODAY - 3}, status: '已注销' } ] };
    GAME.state.money.journalDaily = { ${TODAY - 1}: { byAcct: {
      rev_store: { inC: '坏', outC: 0 } } } };
    GAME.state.approvals = { list: [] };`);
  const v = J(g, 'morningBriefView()');
  expect(v.items.some(i => i.kind === 'payable')).toBe(false);
  expect(v.items.some(i => i.kind === 'license')).toBe(false);
  expect(v.yesterday === null || Number.isFinite(v.yesterday.rev)).toBe(true);
});

test('设备维保：节能省回不超当下水电，办下一轮先懒结算上一轮', () => {
  const g = fresh();
  const r = J(g, "equipOpsDo(1, 'retrofit', {})");
  expect(r.ok).toBe(true);
  ev(g, 'GAME.state.stores.list[0].revenue = 0;'); // 店还开着但没生意、没水电可省
  adv(g, 10);
  expect(J(g, 'equipOpsTick()').savedCredited).toBe(0);

  const g2 = fresh();
  expect(J(g2, "equipOpsDo(1, 'retrofit', {})").ok).toBe(true);
  adv(g2, 400); // 早已省满封顶，只是没人打开过设备卡懒结算
  const r2 = J(g2, "equipOpsDo(1, 'retrofit', {})");
  expect(r2.ok).toBe(true); // 办之前先把上一轮结清，不许误拦
});

test('设备维保坏档：未来锚点与旧结算日不许凭空省回', () => {
  const g = fresh();
  ev(g, `equipOpsRestore({ v: 1, seq: 0, engagedDay: 100000, stores: { '1': {
      health: 98, healthDay: 100000, lastCareDay: 100000, overhaul: null,
      retrofit: { day: ${TODAY}, cost: 9400, dailySave: 106, capTotal: 15040,
        savedTotal: 0, lastSettleDay: 0, paybackDays: 89, paybackLogged: 0, done: 0 },
      faultWarned: 0 } }, stats: {}, log: [] });`);
  expect(J(g, 'equipOpsTick()').savedCredited).toBe(0);
  const st = J(g, 'GAME.state.cross.equipops');
  expect(st.engagedDay).toBeLessThanOrEqual(TODAY);
  expect(st.stores['1'].healthDay).toBeLessThanOrEqual(TODAY);
  expect(st.stores['1'].lastCareDay).toBeLessThanOrEqual(TODAY);
});

test('宴会：取消过的询单不许重接吞定金，界面不摆客人取消按钮', () => {
  const g = fresh();
  const q = J(g, 'banquetOpsView()').inquiries[0];
  const r = J(g, `banquetOpsAccept(${JSON.stringify(q.id)}, { eventDay: ${TODAY + 2} })`);
  expect(r.ok).toBe(true);
  expect(ev(g, 'banquetOpsHTML()')).toContain('data-bqo-cancel-boss=');
  const c = J(g, `banquetOpsCancel(${JSON.stringify(r.id)}, { by: 'customer' })`);
  expect(c.ok).toBe(true);
  expect(c.refund).toBe(0); // 提前不到 3 天定金不退
  const before = cash(g);
  const again = J(g, `banquetOpsAccept(${JSON.stringify(q.id)}, { eventDay: ${TODAY + 2} })`);
  expect(again.ok).toBe(false); // 客人已经走了，同一张询单不许再收一遍定金
  expect(cash(g)).toBe(before);
  expect(J(g, 'banquetOpsView()').inquiries.some(x => x.id === q.id)).toBe(false);
  const html = ev(g, 'banquetOpsHTML()');
  expect(html).not.toContain('data-bqo-cancel-customer'); // 客人取消不是老板能点的
});

test('宴会坏档：合同额按桌数人均复算，不认存档里写的总数', () => {
  const g = fresh();
  ev(g, `banquetOpsRestore({ v: 1, seq: 1, lastTickDay: ${TODAY},
    bookings: [{ id: 'bqo-1', inquiryId: '', storeId: 1, storeName: '行无疆·广州1店',
      kind: 'wedding', guestName: '客人', tables: 60, guests: 600, perGuest: 2000,
      total: 99999999, deposit: 360000, balance: 840000, foodCost: 384000,
      laborCost: 18000, bookDay: ${TODAY}, eventDay: ${TODAY + 3}, status: 'booked',
      balancePaid: false, foodPaid: false, laborPaid: false, settledDay: null,
      settleWarned: false, cancelBy: null, refund: 0, penalty: 0, impulseApplied: false }],
    declined: [], stats: {}, log: [] });`);
  const b = J(g, 'banquetOpsView()').bookings[0];
  expect(b.guests).toBe(b.tables * 10);
  expect(b.total).toBe(b.guests * b.perGuest); // 不认存档里写的九千多万
  expect(b.deposit + b.balance).toBe(b.total);
});

test('现金日历：周期对账在窗口内逐期摆，合计不被摆件上限截断', () => {
  const g = fresh();
  ev(g, `GAME.state.cross.rentops = { contracts: { '1': { storeId: '1',
      mode: 'baseShare', fixedMonthly: 24000, baseMonthly: 16800, rate: 0.06,
      startDay: ${TODAY - 65}, cycleStartDay: ${TODAY - 35}, endDay: ${TODAY + 295} } } };`);
  const rentchecks = J(g, 'cashCalView(null)').items.filter(i => i.kind === 'rentcheck');
  expect(rentchecks.map(i => i.dueDay)).toEqual([TODAY - 5, TODAY + 25]);
  ev(g, `GAME.state.scfinance = { notes: [], payTerms: { entries:
      Array.from({ length: 250 }, (_, i) => ({ supName: '供应商' + i, amount: 100,
        penaltyOwed: 0, dueDay: ${TODAY + 1}, status: '待付' })) } };`);
  const v = J(g, 'cashCalView(null)');
  expect(v.items.length).toBeLessThanOrEqual(200); // 摆件有上限
  expect(v.knownCount).toBe(250); // 但合计认全部真账
  expect(v.totalKnown).toBe(25000);
});

test('宴会：客人取消由客人自己定日子，tick 按规矩退定金只退一次', () => {
  const g = fresh();
  let q = null, h = 0;
  for (let i = 0; i < 60 && !q; i++) {
    const inqs = J(g, 'banquetOpsView()').inquiries;
    for (const cand of inqs) {
      const hh = ev(g, `_bqoHash(${JSON.stringify(cand.id + '|cancel')})`);
      if (hh % 100 < 8) { q = cand; h = hh; break; }
    }
    if (!q) adv(g, 1);
  }
  expect(q).not.toBeNull();
  const today = J(g, 'banquetOpsView()').today;
  const r = J(g, `banquetOpsAccept(${JSON.stringify(q.id)}, { eventDay: ${today + 20} })`);
  expect(r.ok).toBe(true);
  const cancelDay = today + 1 + (h % 19);
  adv(g, cancelDay - today);
  const before = cash(g);
  J(g, 'banquetOpsTick()');
  const b = J(g, 'banquetOpsView()').bookings.find(x => x.id === r.id);
  expect(b.status).toBe('cancelled');
  expect(b.cancelBy).toBe('customer');
  const daysBefore = today + 20 - cancelDay;
  const refund = daysBefore >= 7 ? q.deposit
    : daysBefore >= 3 ? Math.round(q.deposit / 2) : 0;
  expect(b.refund).toBe(refund);
  expect(cash(g)).toBe(before - refund);
  J(g, 'banquetOpsTick()');
  expect(cash(g)).toBe(before - refund); // 不重复退
});
