/* twin v3.92 · 停水停电怎么传到账上（chain392a.js）：
 * 停水停电从哪来→来客还剩→约少来客少卖→损失与理赔
 * →传到门店与集团账→现金摆哪头→客人/物业供电/邻店/
 * 店长/总部运营关系，只读现账；亲手办临时发电供水或
 * 食材转存邻店（两步确认、只走公司现金 misc 科目一
 * 处出口挂店编号留单号凭证、同店隔三十天、拒绝零副
 * 作用、只记台账快照不改恢复日子与出事账、未受影响
 * 店不动）；一个月回看对照。只看不落键、读档清洗防
 * 假记录挤占。 */
import { test, expect } from 'vitest';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ev } from './tests/unit/harness.js';
import { createGameWithNewMods } from './tests/unit/newmods-harness.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const load = (g, f) => runInContext(fs.readFileSync(path.join(SB, f), 'utf8'), g, { filename: f });
function J(g, code) { return JSON.parse(ev(g, `JSON.stringify(${code})`)); }

/* 游戏日 214 = 2026年12月3日。天河店第 213 天停水停
 * 电、预计第 215 天恢复还剩 1 天，来客约剩 15%，平常
 * 日营收 ¥8,600、昨日被压到 ¥1,290 / 36 单，一天约少
 * 来 204 位客人、约少卖 ¥7,310，损失一共 ¥25,760，
 * 理赔已赔 ¥8,000、待审 1 笔 ¥9,000，临时发电供水
 * ¥2,500、食材转存邻店 ¥1,300；北京1店当天断电来客
 * 约剩 30%、约少卖 ¥3,360；深圳店水电正常；广州旧店
 * 没开门；上海店刚恢复水电；无账店正在停电但日营收
 * 暂缺。 */
function fresh() {
  const g = createGameWithNewMods();
  load(g, 'ledger.js'); /* 总账在场时 spend 落 journal，与正式拼版一致 */
  load(g, 'chain392a.js');
  ev(g, `
  GAME.state.money.cash = 500000;
  GAME.state.money.journal = [];
  GAME.state.time.day = 214; GAME.state.time.min = 12 * 60 + 30;
  GAME.state.stores.list = [
    { id: 1, name: '行无疆·天河店', city: '广州', zone: '天河',
      kind: '正餐', mgr: '陈店长', status: '营业中', seats: 64,
      rating: 4.3, health: 82, revenue: 900,
      lastDay: { revenue: 1290, orders: 36, netProfit: -4000 } },
    { id: 2, name: '行无疆·北京1店', city: '北京', zone: '三里屯',
      kind: '正餐', mgr: '王店长', status: '营业中', seats: 72,
      rating: 4.6, health: 90, revenue: 1000,
      lastDay: { revenue: 1440, orders: 45, netProfit: -2000 } },
    { id: 3, name: '行无疆·深圳店', city: '深圳', zone: '海岸城',
      kind: '快餐', mgr: '李店长', status: '营业中', seats: 48,
      rating: 4.5, health: 88, revenue: 6200,
      lastDay: { revenue: 6000, orders: 180, netProfit: 900 } },
    { id: 4, name: '行无疆·广州旧店', city: '广州', zone: '客村',
      kind: '正餐', mgr: '赵店长', status: '装修中', seats: 56,
      rating: 4.2, health: 80, revenue: 0,
      lastDay: { revenue: 3000, orders: 90, netProfit: 200 } },
    { id: 5, name: '行无疆·上海店', city: '上海', zone: '静安寺',
      kind: '正餐', mgr: '刘店长', status: '营业中', seats: 60,
      rating: 4.4, health: 85, revenue: 5200,
      lastDay: { revenue: 5000, orders: 160, netProfit: 700 } },
    { id: 6, name: '行无疆·无账店', city: '广州', zone: '天河',
      kind: '正餐', mgr: '周店长', status: '营业中', seats: 50,
      rating: 0, health: 75, revenue: 0,
      lastDay: { revenue: 0, orders: 0 } }
  ];
  GAME.state.riskmgmt = { policies: {}, drills: {}, log: [],
    lastDay: 214, lastTickDay: 214, seq: 9,
    incidents: [
      { id: 'INC-213-utility-aa', type: 'utility', label: '停水停电',
        storeKey: 'id1', storeName: '行无疆·天河店', city: '广州',
        day: 213, affectedDays: 2, untilDay: 215, trafficFactor: 0.15,
        propertyLossYuan: 12000, interruptionLossYuan: 13760,
        totalLossYuan: 25760, paidYuan: 20000, arrearsYuan: 5760,
        arrearsLeftYuan: 5760, dailyRevenueYuan: 8600,
        claimEventIds: ['INC-213-utility-aa-property',
          'INC-213-utility-aa-interruption'] },
      { id: 'INC-214-utility-bb', type: 'utility', label: '停水停电',
        storeKey: 'id2', storeName: '行无疆·北京1店', city: '北京',
        day: 214, affectedDays: 1, untilDay: 215, trafficFactor: 0.3,
        propertyLossYuan: 6000, interruptionLossYuan: 3840,
        totalLossYuan: 9840, paidYuan: 9840, arrearsYuan: 0,
        arrearsLeftYuan: 0, dailyRevenueYuan: 4800,
        claimEventIds: ['INC-214-utility-bb-property'] },
      { id: 'INC-210-utility-cc', type: 'utility', label: '停水停电',
        storeKey: 'id5', storeName: '行无疆·上海店', city: '上海',
        day: 210, affectedDays: 2, untilDay: 212, trafficFactor: 0.2,
        propertyLossYuan: 8000, interruptionLossYuan: 8000,
        totalLossYuan: 16000, paidYuan: 16000, arrearsYuan: 0,
        arrearsLeftYuan: 0, dailyRevenueYuan: 5000,
        claimEventIds: [] },
      { id: 'INC-214-utility-dd', type: 'utility', label: '停水停电',
        storeKey: 'id6', storeName: '行无疆·无账店', city: '广州',
        day: 214, affectedDays: 2, untilDay: 216, trafficFactor: 0.1,
        propertyLossYuan: 5000, interruptionLossYuan: 4000,
        totalLossYuan: 9000, paidYuan: 0, arrearsYuan: 9000,
        arrearsLeftYuan: 9000, claimEventIds: [] },
      { id: 'INC-213-fire-ee', type: 'fire', label: '火灾',
        storeKey: 'id3', storeName: '行无疆·深圳店', city: '深圳',
        day: 213, affectedDays: 5, untilDay: 218, trafficFactor: 0.05,
        propertyLossYuan: 90000, interruptionLossYuan: 30000,
        totalLossYuan: 120000, paidYuan: 0, arrearsYuan: 120000,
        arrearsLeftYuan: 120000, dailyRevenueYuan: 6000,
        claimEventIds: [] }
    ],
    claims: [
      { eventId: 'INC-213-utility-aa-property', kind: 'property',
        eventKind: '设备损坏', status: '待审', lossYuan: 12000,
        payoutYuan: 9000, day: 213, dueDay: 220 },
      { eventId: 'INC-213-utility-aa-interruption',
        kind: 'interruption', eventKind: '停业', status: '已赔',
        lossYuan: 13760, payoutYuan: 8000, day: 213, paidDay: 213 },
      { eventId: 'INC-214-utility-bb-property', kind: 'property',
        eventKind: '设备损坏', status: '已赔', lossYuan: 6000,
        payoutYuan: 5000, day: 214, paidDay: 214 }
    ],
    incidentArrears: [] };`);
  return g;
}
const snap = g => J(g, `({ cash: GAME.state.money.cash,
  journal: GAME.state.money.journal, stores: GAME.state.stores.list,
  riskmgmt: GAME.state.riskmgmt || null,
  cross: GAME.state.cross || null })`);
const hasKey = g => ev(g, '!!(GAME.state.cross && GAME.state.cross.chain392a)');
function adv(g, n) { ev(g, `gDay += ${n}; GAME.state.time.day = gDay;`); }

test('链条读现账：断电来客少卖损失理赔集团账现金关系，暂缺不编，只看不落键', () => {
  const g = fresh();
  const before = snap(g);
  const v = J(g, 'chain392aView()');
  expect(v.known).toBe(true);
  expect(v.dateTxt).toBe('2026年12月3日');
  expect(v.group.storeCount).toBe(6);
  expect(v.group.outageCount).toBe(3); // 天河、北京1、无账（火灾不算这条）
  expect(v.group.recentCount).toBe(1); // 上海店
  expect(v.group.estLostTotal).toBe(10670);
  expect(v.group.lostGuestsTotal).toBe(309);
  expect(v.group.totalLossTotal).toBe(44600);
  expect(v.rows[0].name).toBe('行无疆·天河店');
  const v1 = J(g, 'chain392aView(1)');
  expect(v1.sel).toMatchObject({ id: '1', phase: 'outage',
    phaseName: '停水停电中', trafficFactor: 0.15, trafficPct: 15,
    lostPct: 85, incidentDay: 213, untilDay: 215, remainDays: 1,
    propertyLossYuan: 12000, interruptionLossYuan: 13760,
    totalLossYuan: 25760, paidLossYuan: 20000, arrearsLeftYuan: 5760,
    claimPaidYuan: 8000, claimPendingYuan: 9000, claimPendingCount: 1,
    basisRevYuan: 8600, lostGuestsDay: 204, estLostRevYuan: 7310,
    mgr: '陈店长' });
  expect(v1.chain.map(s => s.key)).toEqual(
    ['outage', 'guests', 'lost', 'claims', 'money', 'opportunity', 'people']);
  const chainText = v1.chain.map(s => s.text).join('');
  expect(chainText).toContain('客人');
  expect(chainText).toContain('物业供电');
  expect(chainText).toContain('邻店');
  expect(chainText).toContain('店长');
  expect(chainText).toContain('总部运营');
  expect(chainText).toContain('估算');
  expect(chainText).toContain('不重复');
  expect(chainText).toContain('2026年12月4日');
  expect(v1.steps.generator).toMatchObject(
    { can: true, baseYuan: 1800, subYuan: 700, totalYuan: 2500 });
  expect(v1.steps.transfer).toMatchObject(
    { can: true, baseYuan: 900, subYuan: 400, totalYuan: 1300 });
  const v2 = J(g, 'chain392aView(2)');
  expect(v2.sel).toMatchObject({ phase: 'outage', trafficPct: 30,
    lostGuestsDay: 105, estLostRevYuan: 3360 });
  expect(v2.steps.transfer.totalYuan).toBe(1100);
  /* 水电正常、没开门、刚恢复、日营收暂缺明说，不编 */
  const calm = J(g, 'chain392aView(3)');
  expect(calm.sel.phase).toBe('calm');
  expect(calm.sel.trafficPct).toBeNull();
  expect(calm.steps.transfer.can).toBe(false);
  const closed = J(g, 'chain392aView(4)');
  expect(closed.sel.phase).toBe('closed');
  expect(closed.chain[0].value).toBe('没开门');
  const recent = J(g, 'chain392aView(5)');
  expect(recent.sel.phase).toBe('recent');
  expect(recent.steps.generator.can).toBe(false);
  const noRev = J(g, 'chain392aView(6)');
  expect(noRev.sel.phase).toBe('outage');
  expect(noRev.sel.basisRevYuan).toBeNull();
  expect(noRev.sel.estLostRevYuan).toBeNull();
  expect(noRev.steps.generator.can).toBe(false);
  /* 只看卡也不落键、不动任何现账 */
  const html = ev(g, 'chain392aCardHTML()');
  expect(html).toContain('min-height:44px');
  expect(html).toContain('data-ch392a-act');
  expect(html).not.toMatch(/引擎|模型|状态机|出口|系数/);
  expect(hasKey(g)).toBe(false);
  expect(snap(g)).toEqual(before);
});

test('亲手二选一：先问一句、确认真扣公司现金一处留单号，冷却防双计', () => {
  const g = fresh();
  const before = snap(g);
  const ask = J(g, `chain392aHelp(1, 'transfer')`);
  expect(ask.ok).toBe(false);
  expect(ask.needConfirm).toBe(true);
  expect(ask.totalYuan).toBe(1300);
  expect(ask.msg).toContain('什么都还没变');
  expect(hasKey(g)).toBe(false);
  expect(snap(g)).toEqual(before);
  const r = J(g, `chain392aHelp(1, 'transfer', true)`);
  expect(r.ok).toBe(true);
  expect(r.docNo).toBe('ZC-20261203-001');
  expect(r.totalYuan).toBe(1300);
  expect(r.trafficPctBefore).toBe(15);
  expect(r.remainDaysBefore).toBe(1);
  expect(r.estLostRevBefore).toBe(7310);
  expect(r.dateTxt).toBe('2026年12月3日');
  expect(ev(g, 'GAME.state.money.cash')).toBe(500000 - 1300);
  const journal = J(g, 'GAME.state.money.journal');
  const hit = journal.find(e => String(e.memo || '').includes(r.docNo));
  expect(hit.acct).toBe('misc');
  expect(hit.amountC).toBe(-130000);
  expect(hit.bizRef).toEqual({ type: 'chain392a', id: 1 });
  expect(hit.memo).toContain('食材转存邻店');
  /* 只记干预：门店、出事账一分一毫不动 */
  expect(J(g, 'GAME.state.stores.list')).toEqual(before.stores);
  expect(J(g, 'GAME.state.riskmgmt')).toEqual(before.riskmgmt);
  /* 同店冷却：另一件也办不了，钱不动 */
  const again = J(g, `chain392aHelp(1, 'generator', true)`);
  expect(again.ok).toBe(false);
  expect(again.msg).toContain('2027年1月2日');
  expect(ev(g, 'GAME.state.money.cash')).toBe(500000 - 1300);
  expect(J(g, 'GAME.state.money.journal')).toHaveLength(journal.length);
  /* 隔三十天又断电，可办下一回，走统一动作入口 */
  adv(g, 30);
  ev(g, `GAME.state.riskmgmt.incidents.push(
    { id: 'INC-244-utility-ff', type: 'utility', label: '停水停电',
      storeKey: 'id1', storeName: '行无疆·天河店', city: '广州',
      day: 244, affectedDays: 2, untilDay: 246, trafficFactor: 0.2,
      propertyLossYuan: 9000, interruptionLossYuan: 13760,
      totalLossYuan: 22760, paidYuan: 22760, arrearsYuan: 0,
      arrearsLeftYuan: 0, dailyRevenueYuan: 8600, claimEventIds: [] });`);
  const r2 = J(g, `chain392aAct('generator', 1, true)`);
  expect(r2.ok).toBe(true);
  expect(r2.docNo).toBe('FD-20270102-002');
  expect(r2.totalYuan).toBe(2500);
});

test('拒绝零副作用：水电正常、没开门、刚恢复、暂缺、假店、假种类、现金不够、事故账不在场与坏账、大额核对', () => {
  const g = fresh();
  const before = snap(g);
  for (const code of [
    `chain392aHelp(3, 'transfer', true)`,
    `chain392aHelp(4, 'generator', true)`,
    `chain392aHelp(5, 'transfer', true)`,
    `chain392aHelp(6, 'generator', true)`,
    `chain392aHelp(999, 'transfer', true)`,
    `chain392aHelp(1, 'night', true)`,
    `chain392aAct('nope', 1, true)`,
  ]) {
    expect(J(g, code).ok).toBe(false);
  }
  expect(hasKey(g)).toBe(false);
  expect(snap(g)).toEqual(before);
  ev(g, 'GAME.state.money.cash = 100;');
  const poor = J(g, `chain392aHelp(1, 'transfer', true)`);
  expect(poor.ok).toBe(false);
  expect(poor.msg).toContain('还差');
  expect(hasKey(g)).toBe(false);
  expect(ev(g, 'GAME.state.money.journal.length')).toBe(0);
  /* 出事账还没落键：没登记过停水停电，水电正常明说，干预婉拒零副作用 */
  const g2 = fresh();
  ev(g2, 'delete GAME.state.riskmgmt;');
  const v2 = J(g2, 'chain392aView(1)');
  expect(v2.sel.phase).toBe('calm');
  expect(v2.sel.trafficPct).toBeNull();
  expect(v2.missing.join('')).toContain('没有正在停水停电');
  expect(J(g2, `chain392aHelp(1, 'transfer', true)`).ok).toBe(false);
  expect(hasKey(g2)).toBe(false);
  expect(ev(g2, 'GAME.state.money.cash')).toBe(500000);
  /* 出事账摆得不成样子：事故账暂缺明说，干预婉拒零副作用 */
  const g3 = fresh();
  ev(g3, 'GAME.state.riskmgmt.incidents = "坏账";');
  const v3 = J(g3, 'chain392aView(1)');
  expect(v3.sel.phase).toBe('missing');
  expect(v3.sel.trafficPct).toBeNull();
  expect(v3.missing.join('')).toContain('暂缺');
  expect(J(g3, `chain392aHelp(1, 'generator', true)`).ok).toBe(false);
  expect(hasKey(g3)).toBe(false);
  expect(ev(g3, 'GAME.state.money.cash')).toBe(500000);
  /* 大额核对没确认：一分钱不动、不落键 */
  const g4 = fresh();
  ev(g4, `var governanceMajorExecuteGate = function () {
    return { needFounderConfirm: true, reason: '这件大事须你亲手拍板' }; };`);
  const gated = J(g4, `chain392aHelp(1, 'transfer', true)`);
  expect(gated.ok).toBe(false);
  expect(gated.reason).toBe('gate');
  expect(hasKey(g4)).toBe(false);
  expect(ev(g4, 'GAME.state.money.cash')).toBe(500000);
});

test('一个月回看：办时对眼下对照，近一月与再往前一月分开算', () => {
  const g = fresh();
  J(g, `chain392aHelp(1, 'transfer', true)`);
  let v = J(g, 'chain392aView(1)');
  expect(v.history).toHaveLength(1);
  expect(v.history[0].due).toBe(false);
  expect(v.history[0].dueTxt).toBe('2027年1月2日');
  expect(v.history[0].text).toContain('还没满一个月');
  expect(v.review.recent).toEqual({ count: 1, totalYuan: 1300 });
  adv(g, 30);
  /* 一个月后水电早恢复、理赔赔清了、营收变了 */
  ev(g, `GAME.state.riskmgmt.claims[0].status = '已赔';
    GAME.state.stores.list[0].lastDay =
      { revenue: 9800, orders: 270, netProfit: 2100 };`);
  v = J(g, 'chain392aView(1)');
  expect(v.history[0].due).toBe(true);
  expect(v.history[0].phaseBefore).toBe('outage');
  expect(v.history[0].phaseNow).toBe('calm');
  expect(v.history[0].trafficPctBefore).toBe(15);
  expect(v.history[0].trafficPctNow).toBeNull();
  expect(v.history[0].remainDaysBefore).toBe(1);
  expect(v.history[0].remainDaysNow).toBeNull();
  expect(v.history[0].totalLossBefore).toBe(25760);
  expect(v.history[0].dailyRevNow).toBe(9800);
  expect(v.history[0].text).toContain('已经满一个月');
  expect(v.history[0].text).toContain('不都算到这一笔头上');
  expect(v.review.recent).toEqual({ count: 0, totalYuan: 0 });
  expect(v.review.earlier).toEqual({ count: 1, totalYuan: 1300 });
});

test('读档清洗验真：假记录挤不掉真记录、堵不了真干预，旧档清残留', () => {
  const g = fresh();
  J(g, `chain392aHelp(1, 'transfer', true)`);
  const saved = J(g, 'GAME.state.cross.chain392a');
  const base = { storeId: '1', storeName: '行无疆·天河店',
    phaseBefore: 'outage', trafficFactorBefore: 0.15,
    trafficPctBefore: 15, lostPctBefore: 85,
    incidentIdBefore: 'INC-213-utility-aa', incidentDayBefore: 213,
    untilDayBefore: 215, affectedDaysBefore: 2, remainDaysBefore: 1,
    propertyLossBefore: 12000, interruptionLossBefore: 13760,
    totalLossBefore: 25760, paidLossBefore: 20000,
    arrearsLeftBefore: 5760, claimPaidBefore: 8000,
    claimPendingBefore: 9000, claimPendingCountBefore: 1,
    dailyOrdersBefore: 36, lostGuestsDayBefore: 204,
    estLostRevBefore: 7310, dailyRevBefore: 1290, basisRevBefore: 8600,
    storeRatingBefore: 4.3, healthBefore: 82,
    basisYuan: 8600, day: 214, basis: '假' };
  saved.entries.push(
    /* 无流水凭证的近记录，想堵北京店 */
    { kind: 'transfer', storeId: '2', storeName: '行无疆·北京1店',
      phaseBefore: 'outage', trafficFactorBefore: 0.3,
      trafficPctBefore: 30, lostPctBefore: 70,
      incidentIdBefore: 'INC-214-utility-bb', incidentDayBefore: 214,
      untilDayBefore: 215, affectedDaysBefore: 1, remainDaysBefore: 1,
      propertyLossBefore: 6000, interruptionLossBefore: 3840,
      totalLossBefore: 9840, paidLossBefore: 9840, arrearsLeftBefore: 0,
      claimPaidBefore: 5000, claimPendingBefore: 0,
      claimPendingCountBefore: 0, dailyOrdersBefore: 45,
      lostGuestsDayBefore: 105, estLostRevBefore: 3360,
      dailyRevBefore: 1440, basisRevBefore: 4800,
      storeRatingBefore: 4.6, healthBefore: 90,
      basisYuan: 4800, baseYuan: 900, subYuan: 200, totalYuan: 1100,
      day: 214, docNo: 'ZC-20261203-777', basis: '假' },
    { ...base, kind: 'generator', baseYuan: 1800, subYuan: 700,
      totalYuan: 9999, docNo: 'FD-20261203-778' },
    { ...base, kind: 'generator', baseYuan: 1800, subYuan: 700,
      totalYuan: 2500, day: 999, docNo: 'FD-20261203-001' },
    { ...base, kind: 'transfer', phaseBefore: 'calm',
      baseYuan: 900, subYuan: 400, totalYuan: 1300,
      docNo: 'ZC-20261203-779' },
    { ...base, kind: 'transfer', trafficFactorBefore: 1,
      trafficPctBefore: 100, lostPctBefore: 0, lostGuestsDayBefore: 0,
      estLostRevBefore: 0, baseYuan: 900, subYuan: 400, totalYuan: 1300,
      docNo: 'ZC-20261203-780' },
    { ...base, kind: 'transfer', estLostRevBefore: 9999,
      baseYuan: 900, subYuan: 400, totalYuan: 1300,
      docNo: 'ZC-20261203-781' },
    { ...base, kind: 'transfer', remainDaysBefore: 9,
      baseYuan: 900, subYuan: 400, totalYuan: 1300,
      docNo: 'ZC-20261203-782' },
    { ...base, kind: 'transfer', totalLossBefore: 99999,
      baseYuan: 900, subYuan: 400, totalYuan: 1300,
      docNo: 'ZC-20261203-783' },
    { ...base, kind: 'transfer', storeId: '__proto__',
      baseYuan: 900, subYuan: 400, totalYuan: 1300,
      docNo: 'ZC-20261203-784' },
  );
  saved.stores = { 2: { storeId: '2', lastDay: 214, count: 9 } };
  ev(g, `chain392aRestore(${JSON.stringify(saved)})`);
  const v = J(g, 'chain392aView(1)');
  expect(v.history).toHaveLength(1);
  expect(v.history[0].docNo).toBe('ZC-20261203-001');
  const r = J(g, `chain392aHelp(2, 'transfer', true)`);
  expect(r.ok).toBe(true);
  expect(r.totalYuan).toBe(1100);
  ev(g, 'chain392aRestore(undefined)');
  expect(hasKey(g)).toBe(false);
  expect(J(g, 'chain392aView(1)').history).toHaveLength(0);
});

test('卡片按钮与挂载：选店、先问、确认、再想想都走得通，按钮不小于44px', () => {
  const g = fresh();
  ev(g, `
  var _btns = [];
  function mkBtn(act) {
    var b = { _act: act, _fn: null,
      getAttribute: function () { return this._act; },
      addEventListener: function (evName, fn) { this._fn = fn; } };
    _btns.push(b); return b;
  }
  var _root = { innerHTML: '',
    querySelectorAll: function () { return _btns; } };
  chain392aBind(_root, function () {});
  `);
  /* 选店按钮 */
  ev(g, `_btns = [mkBtn('sel|2')]; chain392aBind(_root, function () {});
    _btns[0]._fn();`);
  expect(J(g, 'chain392aView()').selId).toBe('2');
  /* 先问一句再确认真办 */
  ev(g, `_btns = [mkBtn('ask|transfer|1')]; chain392aBind(_root, function () {});
    _btns[0]._fn();`);
  expect(ev(g, 'GAME.state.money.cash')).toBe(500000);
  expect(ev(g, 'chain392aCardHTML()')).toContain('就这样办');
  ev(g, `_btns = [mkBtn('yes|transfer|1')]; chain392aBind(_root, function () {});
    _btns[0]._fn();`);
  expect(ev(g, 'GAME.state.money.cash')).toBe(500000 - 1300);
  /* 挂载到总部容器 */
  ev(g, `
  var _box = { innerHTML: '', querySelectorAll: function () { return []; } };
  var document = { createElement: function () {
    return { className: '', style: {}, innerHTML: '',
      querySelector: function () { return _box; } };
  } };
  var _el = { children: [], appendChild: function (c) { this.children.push(c); } };
  var _mounted = chain392aMount(_el);`);
  expect(ev(g, '_mounted')).toBe(true);
  expect(ev(g, '_el.children.length')).toBe(1);
  expect(ev(g, '_box.innerHTML')).toContain('min-height:44px');
  expect(ev(g, '_box.innerHTML')).toContain('停水停电');
});
