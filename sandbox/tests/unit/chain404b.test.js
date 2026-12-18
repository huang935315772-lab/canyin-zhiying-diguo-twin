/* twin v4.04 · 门店保洁外包怎么传到账上（chain404b.js）：
 * 保洁花费÷营收现算→食材花费对照防双计→保洁退款单列→
 * 每单到手摊算估算明说→门店毛利→集团现金机会成本→
 * 保洁公司/店长/客人/总部运营关系，只读现账（现账无保
 * 洁人数与单次保洁钱就明说暂缺不估）；亲手办保洁巡检加派
 * 或保洁用品集中补仓（两步确认、只走公司现金 misc 科目一处
 * 出口挂店编号留单号凭证、同店隔三十天、拒绝零副作
 * 用、只记台账快照不改总账流水与保洁安排、未受影响
 * 店不动）；一个月回看对照。只看不落键、读档清洗防假
 * 记录挤占。 */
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

/* 游戏日 214 = 2026年12月3日。天河店本月堂食营收流
 * 水 ¥200,000、保洁外包花费 ¥12,000（保洁外包/清洁外包/保洁费/门店保洁 4 笔）、占比 6% 保洁外包花费偏厚，食材对照
 * ¥80,000（食材科目 ¥64,000+食材进货 ¥16,000），本月保
 * 洁退款 ¥1,500，日营收 ¥8,600/240 单，保洁巡检加派
 * ¥1,100、保洁用品集中补仓 ¥1,600；北京1店全店 ¥100,000、
 * 保洁外包 ¥3,000、占比 3% 保洁外包花费在记（另有招牌
 * 灯箱维护与清洁用品采购流水不进保洁账）；深圳店没记保
 * 洁外包；广州旧店没开门；上海店记着保洁外包但堂食营收流
 * 水暂缺；无账店保洁外包花费偏厚但日营收暂缺。 */
function fresh() {
  const g = createGameWithNewMods();
  load(g, 'ledger.js'); /* 总账在场时 spend 落 journal，与正式拼版一致 */
  load(g, 'chain404b.js');
  ev(g, `
  GAME.state.money.cash = 500000;
  GAME.state.time.day = 214; GAME.state.time.min = 12 * 60 + 30;
  GAME.state.stores.list = [
    { id: 1, name: '行无疆·天河店', city: '广州', zone: '天河',
      kind: '正餐', mgr: '陈店长', status: '营业中', seats: 64,
      staff: 20, rating: 4.3, health: 82, revenue: 8000,
      lastDay: { revenue: 8600, orders: 240, netProfit: 1200 } },
    { id: 2, name: '行无疆·北京1店', city: '北京', zone: '三里屯',
      kind: '正餐', mgr: '王店长', status: '营业中', seats: 72,
      staff: 16, rating: 4.6, health: 90, revenue: 5000,
      lastDay: { revenue: 4800, orders: 150, netProfit: 500 } },
    { id: 3, name: '行无疆·深圳店', city: '深圳', zone: '海岸城',
      kind: '快餐', mgr: '李店长', status: '营业中', seats: 48,
      staff: 12, rating: 4.5, health: 88, revenue: 6200,
      lastDay: { revenue: 6000, orders: 180, netProfit: 900 } },
    { id: 4, name: '行无疆·广州旧店', city: '广州', zone: '客村',
      kind: '正餐', mgr: '赵店长', status: '装修中', seats: 56,
      staff: 10, rating: 4.2, health: 80, revenue: 0,
      lastDay: { revenue: 3000, orders: 90, netProfit: 200 } },
    { id: 5, name: '行无疆·上海店', city: '上海', zone: '静安寺',
      kind: '正餐', mgr: '刘店长', status: '营业中', seats: 60,
      staff: 14, rating: 4.4, health: 85, revenue: 5200,
      lastDay: { revenue: 5000, orders: 160, netProfit: 700 } },
    { id: 6, name: '行无疆·无账店', city: '广州', zone: '天河',
      kind: '正餐', mgr: '周店长', status: '营业中', seats: 50,
      staff: 18, rating: 0, health: 75, revenue: 0,
      lastDay: { revenue: 0, orders: 0 } }
  ];
  GAME.state.money.journal = [
    { day: 212, acct: 'misc', amountC: -500000,
      memo: '保洁外包 行无疆·天河店', bizRef: { type: 'store', id: 1 } },
    { day: 213, acct: 'misc', amountC: -300000,
      memo: '清洁外包 行无疆·天河店', bizRef: { type: 'store', id: 1 } },
    { day: 213, acct: 'labor', amountC: -200000,
      memo: '保洁外包 行无疆·天河店', bizRef: { type: 'store', id: 1 } },
    { day: 213, acct: 'misc', amountC: -200000,
      memo: '清洁外包 行无疆·天河店', bizRef: { type: 'store', id: 1 } },
    { day: 212, acct: 'rev_store', amountC: 20000000,
      memo: '门店营收 行无疆·天河店', bizRef: { type: 'store', id: 1 } },
    { day: 212, acct: 'food', amountC: -6400000,
      memo: '食材', bizRef: { type: 'store', id: 1 } },
    { day: 213, acct: 'misc', amountC: -1600000,
      memo: '食材进货费', bizRef: { type: 'store', id: 1 } },
    { day: 213, acct: 'misc', amountC: 150000,
      memo: '保洁退款', bizRef: { type: 'store', id: 1 } },
    { day: 212, acct: 'misc', amountC: -300000,
      memo: '保洁外包 行无疆·北京1店', bizRef: { type: 'store', id: 2 } },
    { day: 212, acct: 'rev_store', amountC: 10000000,
      memo: '门店营收 行无疆·北京1店', bizRef: { type: 'store', id: 2 } },
    { day: 212, acct: 'misc', amountC: -999000,
      memo: '招牌灯箱维护 行无疆·北京1店', bizRef: { type: 'store', id: 2 } },
    { day: 212, acct: 'misc', amountC: -888000,
      memo: '清洁用品采购 行无疆·北京1店', bizRef: { type: 'store', id: 2 } },
    { day: 212, acct: 'rev_store', amountC: 9000000,
      memo: '门店营收 行无疆·深圳店', bizRef: { type: 'store', id: 3 } },
    { day: 200, acct: 'misc', amountC: -9990000,
      memo: '上月保洁外包', bizRef: { type: 'store', id: 3 } },
    { day: 212, acct: 'misc', amountC: -6000000,
      memo: '保洁外包 行无疆·广州旧店', bizRef: { type: 'store', id: 4 } },
    { day: 212, acct: 'misc', amountC: -800000,
      memo: '保洁外包 行无疆·上海店', bizRef: { type: 'store', id: 5 } },
    { day: 212, acct: 'misc', amountC: -300000,
      memo: '保洁外包 行无疆·无账店', bizRef: { type: 'store', id: 6 } },
    { day: 212, acct: 'rev_store', amountC: 5000000,
      memo: '门店营收 行无疆·无账店', bizRef: { type: 'store', id: 6 } }
  ];`);
  return g;
}
const snap = g => J(g, `({ cash: GAME.state.money.cash,
  journal: GAME.state.money.journal, stores: GAME.state.stores.list,
  chain: (GAME.state.cross && GAME.state.cross.chain404b) || null })`);
const hasKey = g => ev(g, '!!(GAME.state.cross && GAME.state.cross.chain404b)');
function adv(g, n) { ev(g, `gDay += ${n}; GAME.state.time.day = gDay;`); }

test('链条读现账：占比食材花费对照每单毛利现金关系，暂缺不估，只看不落键', () => {
  const g = fresh();
  const before = snap(g);
  const v = J(g, 'chain404bView()');
  expect(v.known).toBe(true);
  expect(v.dateTxt).toBe('2026年12月3日');
  expect(v.group.storeCount).toBe(6);
  expect(v.group.heavyCount).toBe(2); // 天河店、无账店
  expect(v.group.payingCount).toBe(1); // 北京1店
  expect(v.group.deductTotal).toBe(16500); // v4.25净额口径
  expect(v.group.monthRevTotal).toBe(350000);
  expect(v.rows[0].name).toBe('行无疆·无账店'); // v4.25净额口径排序
  const v1 = J(g, 'chain404bView(1)');
  expect(v1.sel).toMatchObject({ id: '1', phase: 'heavy',
    phaseName: '保洁外包花费偏厚', deductYuan: 10500, deductCount: 4,
    monthRevYuan: 200000, ratePct: 5.3, foodYuan: 80000,
    deductFoodPct: 13.1, refundYuan: 1500, refundCount: 1,
    lastRefundTxt: '2026年12月2日', refundGapDays: 1,
    dailyRevYuan: 8600, orders: 240, ticketYuan: 36,
    perOrderDeductYuan: 2, perOrderNetYuan: 34,
    netProfitYuan: 1200, marginPct: 14, mgr: '陈店长', staff: 20 }); // v4.25净额口径
  expect(v1.chain.map(s => s.key)).toEqual(
    ['rate', 'ticket', 'food', 'margin', 'money', 'opportunity', 'people']);
  const chainText = v1.chain.map(s => s.text).join('');
  expect(chainText).toContain('保洁公司');
  expect(chainText).toContain('客人');
  expect(chainText).toContain('店长');
  expect(chainText).toContain('总部运营');
  expect(chainText).toContain('暂缺'); // 保洁块数、单块维修钱没单独记
  expect(chainText).toContain('不重复算');
  expect(chainText).toContain('摊算估算明说');
  expect(v1.steps.prep).toMatchObject(
    { can: true, baseYuan: 800, subYuan: 300, totalYuan: 1100 });
  expect(v1.steps.care).toMatchObject(
    { can: true, baseYuan: 1200, subYuan: 400, totalYuan: 1600 });
  const v2 = J(g, 'chain404bView(2)');
  expect(v2.sel).toMatchObject({ phase: 'paying', ratePct: 3, deductYuan: 3000 });
  expect(v2.sel.foodYuan).toBeNull(); // 没记食材对照，暂缺不编
  expect(v2.chain[2].value).toBe('暂缺');
  expect(v2.steps.prep.totalYuan).toBe(1000);
  expect(v2.steps.care.totalYuan).toBe(1400);
  /* 没记保洁外包花费、没开门、堂食营收暂缺、日营收暂缺明说，不估 */
  const calm = J(g, 'chain404bView(3)');
  expect(calm.sel.phase).toBe('calm'); // 上月流水不算本月；现账没单独记保洁外包花费，明说暂缺不编 // 本月营收流水真记着就能办，特定花费暂缺不编
  expect(calm.sel.missing.join('')).toContain('没单独记');
  expect(calm.sel.deductYuan).toBeNull();
  expect(calm.sel.ratePct).toBeNull();
  expect(calm.sel.canHelp).toBe(true);
  expect(calm.steps.prep.can).toBe(true);
  const closed = J(g, 'chain404bView(4)');
  expect(closed.sel.phase).toBe('closed');
  expect(closed.chain[0].value).toBe('没开门');
  const noRev = J(g, 'chain404bView(5)');
  expect(noRev.sel.phase).toBe('missing');
  expect(noRev.sel.ratePct).toBeNull();
  expect(noRev.missing.join('')).toContain('暂缺');
  expect(noRev.steps.care.can).toBe(false);
  const noDaily = J(g, 'chain404bView(6)');
  expect(noDaily.sel.phase).toBe('heavy');
  expect(noDaily.sel.dailyRevYuan).toBeGreaterThan(0); // 本月营收摊算明说
  expect(noDaily.sel.dailyRevSrc).toBe('本月营收摊算');
  expect(noDaily.steps.prep.can).toBe(true);
  const html = ev(g, 'chain404bCardHTML()');
  expect(html).toContain('min-height:44px');
  expect(html).toContain('data-ch404b-act');
  expect(html).not.toMatch(/引擎|模型|状态机|出口|系数|字段/);
  expect(hasKey(g)).toBe(false);
  expect(snap(g)).toEqual(before);
});

test('亲手二选一：先问一句、确认真扣公司现金一处留单号，冷却防双计', () => {
  const g = fresh();
  const before = snap(g);
  const ask = J(g, `chain404bHelp(1, 'prep')`);
  expect(ask.ok).toBe(false);
  expect(ask.needConfirm).toBe(true);
  expect(ask.totalYuan).toBe(1100);
  expect(ask.msg).toContain('什么都还没变');
  expect(hasKey(g)).toBe(false);
  expect(snap(g)).toEqual(before);
  J(g, `chain404bHelp(1, 'prep')`); /* 先问一句再确认 */
  const r = J(g, `chain404bHelp(1, 'prep', true)`);
  expect(r.ok).toBe(true);
  expect(r.docNo).toBe('BJ-20261203-001');
  expect(r.totalYuan).toBe(1100);
  expect(r.ratePctBefore).toBe(5.3); // v4.25净额口径
  expect(r.deductYuanBefore).toBe(10500); // v4.25净额口径
  expect(r.dateTxt).toBe('2026年12月3日');
  expect(ev(g, 'GAME.state.money.cash')).toBe(500000 - 1100);
  const journal = J(g, 'GAME.state.money.journal');
  const hit = journal.find(e => String(e.memo || '').includes(r.docNo));
  expect(hit.acct).toBe('misc');
  expect(hit.amountC).toBe(-110000);
  expect(hit.bizRef).toEqual({ type: 'chain404b', id: 1 });
  expect(hit.memo).toContain('保洁巡检加派');
  expect(J(g, 'GAME.state.stores.list')).toEqual(before.stores);
  /* 亲手办的钱不进本月保洁外包花费重复算 */
  expect(J(g, 'chain404bView(1)').sel.deductYuan).toBe(10500); // v4.25净额口径
  J(g, `chain404bHelp(1, 'care')`); /* 先问一句再确认 */
  const again = J(g, `chain404bHelp(1, 'care', true)`);
  expect(again.ok).toBe(false);
  expect(again.msg).toContain('2027年1月2日');
  expect(ev(g, 'GAME.state.money.cash')).toBe(500000 - 1100);
  expect(J(g, 'GAME.state.money.journal')).toHaveLength(journal.length);
  adv(g, 30);
  /* 一个月后新月份保洁外包流水记上，隔三十天可办下一回，走统一入口 */
  ev(g, `GAME.state.money.journal.push(
    { day: 243, acct: 'misc', amountC: -760000,
      memo: '保洁外包 行无疆·天河店', bizRef: { type: 'store', id: 1 } },
    { day: 243, acct: 'rev_store', amountC: 19000000,
      memo: '门店营收 行无疆·天河店', bizRef: { type: 'store', id: 1 } });`);
  J(g, `chain404bAct('care', 1)`); /* 先问一句再确认 */
  const r2 = J(g, `chain404bAct('care', 1, true)`);
  expect(r2.ok).toBe(true);
  expect(r2.docNo).toBe('YP-20270102-002');
  expect(r2.totalYuan).toBe(1600);
  expect(r2.deductYuanBefore).toBe(7600);
  expect(r2.ratePctBefore).toBe(4);
});

test('拒绝零副作用：没记保洁外包花费、没开门、暂缺、假店、假种类、现金不够、流水不在场、大额核对', () => {
  const g = fresh();
  const before = snap(g);
  for (const code of [
    `chain404bHelp(4, 'care', true)`,
    `chain404bHelp(5, 'prep', true)`,
    `chain404bHelp(999, 'prep', true)`,
    `chain404bHelp(1, 'dorm', true)`,
    `chain404bAct('nope', 1, true)`,
  ]) {
    expect(J(g, code).ok).toBe(false);
  }
  expect(hasKey(g)).toBe(false);
  expect(snap(g)).toEqual(before);
  ev(g, 'GAME.state.money.cash = 100;');
  J(g, `chain404bHelp(1, 'prep')`); /* 先问一句再确认 */
  const poor = J(g, `chain404bHelp(1, 'prep', true)`);
  expect(poor.ok).toBe(false);
  expect(poor.msg).toContain('还差');
  expect(hasKey(g)).toBe(false);
  const g2 = fresh();
  ev(g2, 'delete GAME.state.money.journal;');
  const v2 = J(g2, 'chain404bView(1)');
  expect(v2.sel.phase).toBe('missing');
  expect(v2.sel.deductYuan).toBeNull();
  expect(v2.sel.ratePct).toBeNull();
  expect(v2.missing.join('')).toContain('暂缺');
  J(g2, `chain404bHelp(1, 'prep')`); /* 先问一句再确认 */
  expect(J(g2, `chain404bHelp(1, 'prep', true)`).ok).toBe(false);
  expect(hasKey(g2)).toBe(false);
  expect(ev(g2, 'GAME.state.money.cash')).toBe(500000);
  const g3 = fresh();
  ev(g3, `var governanceMajorExecuteGate = function () {
    return { needFounderConfirm: true, reason: '这件大事须你亲手拍板' }; };`);
  J(g3, `chain404bHelp(1, 'prep')`); /* 先问一句再确认 */
  const gated = J(g3, `chain404bHelp(1, 'prep', true)`);
  expect(gated.ok).toBe(false);
  expect(gated.reason).toBe('gate');
  expect(hasKey(g3)).toBe(false);
  expect(ev(g3, 'GAME.state.money.cash')).toBe(500000);
});

test('一个月回看：办时对眼下对照，近一月与再往前一月分开算', () => {
  const g = fresh();
  J(g, `chain404bHelp(1, 'prep')`); /* 先问一句再确认 */
  J(g, `chain404bHelp(1, 'prep', true)`);
  let v = J(g, 'chain404bView(1)');
  expect(v.history).toHaveLength(1);
  expect(v.history[0].due).toBe(false);
  expect(v.history[0].dueTxt).toBe('2027年1月2日');
  expect(v.history[0].text).toContain('还没满一个月');
  expect(v.review.recent).toEqual({ count: 1, totalYuan: 1100 });
  adv(g, 30);
  ev(g, `GAME.state.money.journal.push(
      { day: 243, acct: 'misc', amountC: -800000,
        memo: '保洁外包 行无疆·天河店', bizRef: { type: 'store', id: 1 } },
      { day: 243, acct: 'rev_store', amountC: 20000000,
        memo: '门店营收 行无疆·天河店', bizRef: { type: 'store', id: 1 } });
    GAME.state.stores.list[0].lastDay =
      { revenue: 9800, orders: 270, netProfit: 2100 };`);
  v = J(g, 'chain404bView(1)');
  expect(v.history[0].due).toBe(true);
  expect(v.history[0].phaseBefore).toBe('heavy');
  expect(v.history[0].phaseNow).toBe('paying');
  expect(v.history[0].ratePctBefore).toBe(5.3); // v4.25净额口径
  expect(v.history[0].ratePctNow).toBe(4);
  expect(v.history[0].deductYuanBefore).toBe(10500); // v4.25净额口径
  expect(v.history[0].deductYuanNow).toBe(8000);
  expect(v.history[0].dailyRevNow).toBe(9800);
  expect(v.history[0].text).toContain('已经满一个月');
  expect(v.history[0].text).toContain('不都算到这一笔头上');
  expect(v.review.recent).toEqual({ count: 0, totalYuan: 0 });
  expect(v.review.earlier).toEqual({ count: 1, totalYuan: 1100 });
});

test('读档清洗验真：假记录挤不掉真记录、堵不了真干预，旧档清残留', () => {
  const g = fresh();
  J(g, `chain404bHelp(1, 'prep')`); /* 先问一句再确认 */
  J(g, `chain404bHelp(1, 'prep', true)`);
  const saved = J(g, 'GAME.state.cross.chain404b');
  const base = { storeId: '1', storeName: '行无疆·天河店',
    phaseBefore: 'heavy', ordersBefore: 240, deductYuanBefore: 12000,
    deductCountBefore: 4, ratePctBefore: 6,
    monthRevYuanBefore: 200000, dailyRevBefore: 8600,
    storeRatingBefore: 4.3, healthBefore: 82,
    basisYuan: 8600, day: 214, basis: '假' };
  saved.entries.push(
    { kind: 'care', storeId: '2', storeName: '行无疆·北京1店',
      phaseBefore: 'paying', ordersBefore: 150, deductYuanBefore: 3000,
      deductCountBefore: 1, ratePctBefore: 3,
      monthRevYuanBefore: 100000, dailyRevBefore: 4800,
      storeRatingBefore: 4.6, healthBefore: 90,
      basisYuan: 4800, baseYuan: 1200, subYuan: 200, totalYuan: 1400,
      day: 214, docNo: 'YP-20261203-777', basis: '假' },
    { ...base, kind: 'care', baseYuan: 1200, subYuan: 400,
      totalYuan: 9999, docNo: 'YP-20261203-778' },
    { ...base, kind: 'care', baseYuan: 1200, subYuan: 400,
      totalYuan: 1600, day: 999, docNo: 'YP-20261203-001' },
    { ...base, kind: 'prep', phaseBefore: 'calm',
      baseYuan: 800, subYuan: 300, totalYuan: 1100,
      docNo: 'BJ-20261203-779' },
    { ...base, kind: 'prep', ratePctBefore: 5,
      baseYuan: 800, subYuan: 300, totalYuan: 1100,
      docNo: 'BJ-20261203-780' },
    { ...base, kind: 'prep', deductYuanBefore: 0,
      ratePctBefore: 0,
      baseYuan: 800, subYuan: 300, totalYuan: 1100,
      docNo: 'BJ-20261203-781' },
    { ...base, kind: 'prep', storeId: '__proto__',
      baseYuan: 800, subYuan: 300, totalYuan: 1100,
      docNo: 'BJ-20261203-782' },
  );
  saved.stores = { 2: { storeId: '2', lastDay: 214, count: 9 } };
  ev(g, `chain404bRestore(${JSON.stringify(saved)})`);
  const v = J(g, 'chain404bView(1)');
  expect(v.history).toHaveLength(1);
  expect(v.history[0].docNo).toBe('BJ-20261203-001');
  J(g, `chain404bHelp(2, 'care')`); /* 先问一句再确认 */
  const r = J(g, `chain404bHelp(2, 'care', true)`);
  expect(r.ok).toBe(true);
  expect(r.totalYuan).toBe(1400);
  ev(g, 'chain404bRestore(undefined)');
  expect(hasKey(g)).toBe(false);
  expect(J(g, 'chain404bView(1)').history).toHaveLength(0);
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
  `);
  ev(g, `_btns = [mkBtn('sel|2')]; chain404bBind(_root, function () {});
    _btns[0]._fn();`);
  expect(J(g, 'chain404bView()').selId).toBe('2');
  ev(g, `_btns = [mkBtn('ask|prep|1')]; chain404bBind(_root, function () {});
    _btns[0]._fn();`);
  expect(ev(g, 'GAME.state.money.cash')).toBe(500000);
  expect(ev(g, 'chain404bCardHTML()')).toContain('就这样办');
  ev(g, `_btns = [mkBtn('yes|prep|1')]; chain404bBind(_root, function () {});
    _btns[0]._fn();`);
  expect(ev(g, 'GAME.state.money.cash')).toBe(500000 - 1100);
  ev(g, `
  var _box = { innerHTML: '', querySelectorAll: function () { return []; } };
  var document = { createElement: function () {
    return { className: '', style: {}, innerHTML: '',
      querySelector: function () { return _box; } };
  } };
  var _el = { children: [], appendChild: function (c) { this.children.push(c); } };
  var _mounted = chain404bMount(_el);`);
  expect(ev(g, '_mounted')).toBe(true);
  expect(ev(g, '_el.children.length')).toBe(1);
  expect(ev(g, '_box.innerHTML')).toContain('min-height:44px');
  expect(ev(g, '_box.innerHTML')).toContain('保洁外包');
});

test('两步确认变价拒绝：问完价变了不扣款，照新价再确认才办；同单号假记录抢不走凭证', () => {
  const g = fresh();
  const ask = J(g, `chain404bHelp(1, 'prep')`);
  expect(ask.needConfirm).toBe(true);
  ev(g, `GAME.state.stores.list[0].lastDay = { revenue: 20000, orders: 240, netProfit: 1200 };`);
  const drift = J(g, `chain404bHelp(1, 'prep', true)`);
  expect(drift.ok).toBe(false);
  expect(drift.needConfirm).toBe(true);
  expect(drift.msg).toContain('对不上了');
  expect(ev(g, 'GAME.state.money.cash')).toBe(500000);
  expect(hasKey(g)).toBe(false);
  J(g, `chain404bHelp(1, 'prep')`); /* 先问一句再确认 */
  const r = J(g, `chain404bHelp(1, 'prep', true)`);
  expect(r.ok).toBe(true);
  expect(r.totalYuan).toBe(1600);
  const saved = J(g, 'GAME.state.cross.chain404b');
  const fake = { ...saved.entries[0], storeName: '假店', basis: '假' };
  saved.entries.push(fake);
  ev(g, `chain404bRestore(${JSON.stringify(saved)})`);
  const v = J(g, 'chain404bView(1)');
  expect(v.history).toHaveLength(1);
  expect(v.history[0].storeName).toBe('行无疆·天河店');
  expect(v.history[0].docNo).toBe('BJ-20261203-001');
});

test('v4.04深查：只有本月营收流水、没特定摘要也能办且只扣一次，暂缺不编比例', () => {
  const g = fresh();
  ev(g, `GAME.state.money.journal = [
    { day: 212, acct: 'rev_store', amountC: 20000000,
      memo: '门店日结营收 行无疆·天河店', bizRef: { type: 'store', id: 1 } } ];`);
  const v = J(g, 'chain404bView(1)');
  expect(v.sel.phase).toBe('calm');
  expect(v.sel.canHelp).toBe(true);
  expect(v.sel.deductYuan).toBeNull();
  expect(v.sel.deductCount).toBeNull();
  expect(v.sel.ratePct).toBeNull();
  expect(v.sel.monthRevYuan).toBe(200000);
  expect(v.sel.missing.join('')).toContain('没单独记');
  expect(v.steps.prep.can).toBe(true);
  expect(v.chain.map(x => x.text).join('')).toContain('暂缺不估比例');
  expect(v.chain.map(x => x.text).join('')).not.toContain('null');
  const ask = J(g, `chain404bHelp(1, 'prep')`);
  expect(ask.needConfirm).toBe(true);
  expect(ask.msg).toContain('暂缺不估比例');
  expect(ask.msg).not.toContain('null');
  expect(ev(g, 'GAME.state.money.cash')).toBe(500000);
  J(g, `chain404bHelp(1, 'prep')`); /* 先问一句再确认 */
  const r = J(g, `chain404bHelp(1, 'prep', true)`);
  expect(r.ok).toBe(true);
  expect(r.phaseBefore).toBe('calm');
  expect(r.deductYuanBefore).toBeNull();
  expect(r.ratePctBefore).toBeNull();
  expect(ev(g, 'GAME.state.money.cash')).toBe(500000 - r.totalYuan);
  const journal = J(g, 'GAME.state.money.journal');
  const hits = journal.filter(e => String(e.memo || '').includes(r.docNo));
  expect(hits).toHaveLength(1);
  expect(hits[0].memo).toContain('本月营收200000元');
  expect(hits[0].memo).not.toContain('占比');
  expect(hits[0].memo).not.toContain('null');
  /* 冷却不放松：同店再办不扣第二次 */
  J(g, `chain404bHelp(1, 'care')`); /* 先问一句再确认 */
  const again = J(g, `chain404bHelp(1, 'care', true)`);
  expect(again.ok).toBe(false);
  expect(ev(g, 'GAME.state.money.cash')).toBe(500000 - r.totalYuan);
  expect(J(g, 'GAME.state.money.journal')).toHaveLength(journal.length);
  /* 读档清洗：真记录凭流水留住；塞数的假 calm 与无凭证假 calm 都不留 */
  const saved = J(g, 'GAME.state.cross.chain404b');
  const fakeBase = { ...saved.entries[0], storeId: '2',
    storeName: '行无疆·北京1店', day: 214 };
  saved.entries.push(
    { ...fakeBase, deductYuanBefore: 3000, deductCountBefore: 1,
      ratePctBefore: 3, docNo: saved.entries[0].docNo.slice(0, 3) + '20261203-901' },
    { ...fakeBase, docNo: saved.entries[0].docNo.slice(0, 3) + '20261203-902' });
  ev(g, `chain404bRestore(${JSON.stringify(saved)})`);
  const v2 = J(g, 'chain404bView(1)');
  expect(v2.history).toHaveLength(1);
  expect(v2.history[0].docNo).toBe(r.docNo);
  expect(v2.history[0].deductYuanBefore).toBeNull();
  expect(v2.history[0].ratePctBefore).toBeNull();
  expect(v2.history[0].text).toContain('暂缺');
  expect(v2.history[0].text).not.toContain('null');
  ev(g, 'GAME.state.money.journalDroppedDay = 212;');
  const v3 = J(g, 'chain404bView(1)');
  expect(v3.missing.join('')).toContain('不完整');
  expect(v3.steps.prep.can).toBe(false);
});
