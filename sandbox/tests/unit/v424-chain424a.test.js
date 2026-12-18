/* twin v4.24 · 门店自助结账机维保怎么传到账上（chain424a.js）：
 * 自助结账机维保占比现算→食材花费对照照真记→每单到手摊算估
 * 算明说→门店毛利→集团现金机会成本→前厅店员/
 * 店长/总部关系，只读现账（现账无自助结账机
 * 台数与单次维保钱就明说暂缺不估）；亲手办自助结账机集中维保
 * 或自助结账机巡检加派（两步确认、只走公司现金 misc 科目一处
 * 出口挂店编号留单号凭证、同店隔三十天、拒绝零副作
 * 用、只记台账快照不改总账流水自助结账机维保安排、未受影响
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
 * 水 ¥200,000、自助结账机维保花费 ¥16,000（自助结账机维保/自助结账机检修费/自助结账机维保费/自助结账机检修费 4 笔）、占比 8% 自助结账机维保花费偏厚，食材花费对照
 * ¥80,000（食材科目 ¥64,000+食材进货 ¥16,000），本月自助结账机退款 ¥3,000，日营收 ¥8,600/240 单，自助结账机集中维保
 * ¥1,200、自助结账机巡检加派 ¥900；北京1店堂食 ¥100,000、
 * 自助结账机检测费 ¥2,000、占比 2% 自助结账机维保花费在记；深圳店没记自助结账机维保；广州旧店没开门；上海店记着自助结账机维保但堂食营收流
 * 水暂缺；无账店自助结账机维保花费偏厚但日营收暂缺。 */
function fresh() {
  const g = createGameWithNewMods();
  load(g, 'ledger.js'); /* 总账在场时 spend 落 journal，与正式拼版一致 */
  load(g, 'chain424a.js');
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
    { day: 212, acct: 'misc', amountC: -700000,
      memo: '自助结账机维保 行无疆·天河店', bizRef: { type: 'store', id: 1 } },
    { day: 213, acct: 'misc', amountC: -500000,
      memo: '自助结账机检修费 行无疆·天河店', bizRef: { type: 'store', id: 1 } },
    { day: 213, acct: 'food', amountC: -250000,
      memo: '自助结账机维保费 行无疆·天河店', bizRef: { type: 'store', id: 1 } },
    { day: 213, acct: 'misc', amountC: -150000,
      memo: '自助结账机检修费 行无疆·天河店', bizRef: { type: 'store', id: 1 } },
    { day: 212, acct: 'rev_store', amountC: 20000000,
      memo: '门店营收 行无疆·天河店', bizRef: { type: 'store', id: 1 } },
    { day: 212, acct: 'food', amountC: -6400000,
      memo: '食材采购', bizRef: { type: 'store', id: 1 } },
    { day: 213, acct: 'misc', amountC: -1600000,
      memo: '食材进货费', bizRef: { type: 'store', id: 1 } },
    { day: 213, acct: 'misc', amountC: 300000,
      memo: '自助结账机退款', bizRef: { type: 'store', id: 1 } },
    { day: 212, acct: 'misc', amountC: -200000,
      memo: '自助结账机检测费 行无疆·北京1店', bizRef: { type: 'store', id: 2 } },
    { day: 212, acct: 'rev_store', amountC: 10000000,
      memo: '门店营收 行无疆·北京1店', bizRef: { type: 'store', id: 2 } },
    { day: 212, acct: 'rev_store', amountC: 9000000,
      memo: '门店营收 行无疆·深圳店', bizRef: { type: 'store', id: 3 } },
    { day: 200, acct: 'misc', amountC: -9990000,
      memo: '上月自助结账机维保', bizRef: { type: 'store', id: 3 } },
    { day: 212, acct: 'misc', amountC: -6000000,
      memo: '自助结账机维保 行无疆·广州旧店', bizRef: { type: 'store', id: 4 } },
    { day: 212, acct: 'misc', amountC: -800000,
      memo: '自助结账机维保 行无疆·上海店', bizRef: { type: 'store', id: 5 } },
    { day: 212, acct: 'misc', amountC: -400000,
      memo: '自助结账机费 行无疆·无账店', bizRef: { type: 'store', id: 6 } },
    { day: 212, acct: 'rev_store', amountC: 5000000,
      memo: '门店营收 行无疆·无账店', bizRef: { type: 'store', id: 6 } }
  ];`);
  return g;
}
const snap = g => J(g, `({ cash: GAME.state.money.cash,
  journal: GAME.state.money.journal, stores: GAME.state.stores.list,
  chain: (GAME.state.cross && GAME.state.cross.chain424a) || null })`);
const hasKey = g => ev(g, '!!(GAME.state.cross && GAME.state.cross.chain424a)');
function adv(g, n) { ev(g, `gDay += ${n}; GAME.state.time.day = gDay;`); }

test('链条读现账：占比食材花费对照每单毛利现金关系，暂缺不估，只看不落键', () => {
  const g = fresh();
  const before = snap(g);
  const v = J(g, 'chain424aView()');
  expect(v.known).toBe(true);
  expect(v.dateTxt).toBe('2026年12月3日');
  expect(v.group.storeCount).toBe(6);
  expect(v.group.heavyCount).toBe(2); // 天河店、无账店
  expect(v.group.payingCount).toBe(1); // 北京1店
  expect(v.group.deductTotal).toBe(19000); // v4.25净额口径
  expect(v.group.monthRevTotal).toBe(350000);
  expect(v.rows[0].name).toBe('行无疆·无账店'); // v4.25净额口径排序
  const v1 = J(g, 'chain424aView(1)');
  expect(v1.sel).toMatchObject({ id: '1', phase: 'heavy',
    phaseName: '自助结账机维保花费偏厚', deductYuan: 13000, deductCount: 4,
    monthRevYuan: 200000, ratePct: 6.5, foodYuan: 80000,
    deductFoodPct: 16.3, refundYuan: 3000, refundCount: 1,
    lastRefundTxt: '2026年12月2日', refundGapDays: 1,
    dailyRevYuan: 8600, orders: 240, ticketYuan: 36,
    perOrderDeductYuan: 2, perOrderNetYuan: 34,
    netProfitYuan: 1200, marginPct: 14, mgr: '陈店长', staff: 20 }); // v4.25净额口径
  expect(v1.chain.map(s => s.key)).toEqual(
    ['rate', 'ticket', 'food', 'margin', 'money', 'opportunity', 'people']);
  const chainText = v1.chain.map(s => s.text).join('');
  expect(chainText).toContain('前厅店员');
    expect(chainText).toContain('店长');
  expect(chainText).toContain('总部');
  expect(chainText).toContain('暂缺'); // 自助结账机台数、单次维保钱没单独记
  expect(chainText).toContain('不重复算');
  expect(chainText).toContain('摊算估算明说');
  expect(v1.steps.prep).toMatchObject(
    { can: true, baseYuan: 900, subYuan: 300, totalYuan: 1200 });
  expect(v1.steps.care).toMatchObject(
    { can: true, baseYuan: 600, subYuan: 300, totalYuan: 900 });
  const v2 = J(g, 'chain424aView(2)');
  expect(v2.sel).toMatchObject({ phase: 'paying', ratePct: 2, deductYuan: 2000 });
  expect(v2.sel.foodYuan).toBeNull(); // 没记食材花费对照，暂缺不编
  expect(v2.chain[2].value).toBe('暂缺');
  expect(v2.steps.prep.totalYuan).toBe(1000);
  expect(v2.steps.care.totalYuan).toBe(700);
  /* 没记自助结账机维保花费、没开门、堂食营收暂缺、日营收暂缺明说，不估 */
  const calm = J(g, 'chain424aView(3)');
  expect(calm.sel.phase).toBe('calm'); // 上月流水不算本月；现账没单独记自助结账机维保花费，明说暂缺不编 // 本月营收流水真记着就能办，特定花费暂缺不编
  expect(calm.sel.missing.join('')).toContain('没单独记');
  expect(calm.sel.deductYuan).toBeNull();
  expect(calm.sel.ratePct).toBeNull();
  expect(calm.sel.canHelp).toBe(true);
  expect(calm.steps.prep.can).toBe(true);
  const closed = J(g, 'chain424aView(4)');
  expect(closed.sel.phase).toBe('closed');
  expect(closed.chain[0].value).toBe('没开门');
  const noRev = J(g, 'chain424aView(5)');
  expect(noRev.sel.phase).toBe('missing');
  expect(noRev.sel.ratePct).toBeNull();
  expect(noRev.missing.join('')).toContain('暂缺');
  expect(noRev.steps.care.can).toBe(false);
  const noDaily = J(g, 'chain424aView(6)');
  expect(noDaily.sel.phase).toBe('heavy');
  expect(noDaily.sel.dailyRevYuan).toBeGreaterThan(0); // 本月营收摊算明说
  expect(noDaily.sel.dailyRevSrc).toBe('本月营收摊算');
  expect(noDaily.steps.prep.can).toBe(true);
  const html = ev(g, 'chain424aCardHTML()');
  expect(html).toContain('min-height:44px');
  expect(html).toContain('data-ch424a-act');
  expect(html).not.toMatch(/引擎|模型|状态机|出口|系数|字段/);
  expect(hasKey(g)).toBe(false);
  expect(snap(g)).toEqual(before);
});

test('亲手二选一：先问一句、确认真扣公司现金一处留单号，冷却防双计', () => {
  const g = fresh();
  const before = snap(g);
  const ask = J(g, `chain424aHelp(1, 'prep')`);
  expect(ask.ok).toBe(false);
  expect(ask.needConfirm).toBe(true);
  expect(ask.totalYuan).toBe(1200);
  expect(ask.msg).toContain('什么都还没变');
  expect(hasKey(g)).toBe(false);
  expect(snap(g)).toEqual(before);
  J(g, `chain424aHelp(1, 'prep')`); /* 先问一句再确认 */
  const r = J(g, `chain424aHelp(1, 'prep', true)`);
  expect(r.ok).toBe(true);
  expect(r.docNo).toBe('ZZ-20261203-001');
  expect(r.totalYuan).toBe(1200);
  expect(r.ratePctBefore).toBe(6.5); // v4.25净额口径
  expect(r.deductYuanBefore).toBe(13000); // v4.25净额口径
  expect(r.dateTxt).toBe('2026年12月3日');
  expect(ev(g, 'GAME.state.money.cash')).toBe(500000 - 1200);
  const journal = J(g, 'GAME.state.money.journal');
  const hit = journal.find(e => String(e.memo || '').includes(r.docNo));
  expect(hit.acct).toBe('misc');
  expect(hit.amountC).toBe(-120000);
  expect(hit.bizRef).toEqual({ type: 'chain424a', id: 1 });
  expect(hit.memo).toContain('自助结账机集中维保');
  expect(J(g, 'GAME.state.stores.list')).toEqual(before.stores);
  /* 亲手办的钱不进本月自助结账机维保花费重复算 */
  expect(J(g, 'chain424aView(1)').sel.deductYuan).toBe(13000); // v4.25净额口径
  J(g, `chain424aHelp(1, 'care')`); /* 先问一句再确认 */
  const again = J(g, `chain424aHelp(1, 'care', true)`);
  expect(again.ok).toBe(false);
  expect(again.msg).toContain('2027年1月2日');
  expect(ev(g, 'GAME.state.money.cash')).toBe(500000 - 1200);
  expect(J(g, 'GAME.state.money.journal')).toHaveLength(journal.length);
  adv(g, 30);
  /* 一个月后新月份自助结账机维保流水记上，隔三十天可办下一回，走统一入口 */
  ev(g, `GAME.state.money.journal.push(
    { day: 243, acct: 'misc', amountC: -1140000,
      memo: '自助结账机维保 行无疆·天河店', bizRef: { type: 'store', id: 1 } },
    { day: 243, acct: 'rev_store', amountC: 19000000,
      memo: '门店营收 行无疆·天河店', bizRef: { type: 'store', id: 1 } });`);
  J(g, `chain424aAct('care', 1)`); /* 先问一句再确认 */
  const r2 = J(g, `chain424aAct('care', 1, true)`);
  expect(r2.ok).toBe(true);
  expect(r2.docNo).toBe('ZH-20270102-002');
  expect(r2.totalYuan).toBe(900);
  expect(r2.deductYuanBefore).toBe(11400);
  expect(r2.ratePctBefore).toBe(6);
});

test('拒绝零副作用：没记自助结账机维保花费、没开门、暂缺、假店、假种类、现金不够、流水不在场、大额核对', () => {
  const g = fresh();
  const before = snap(g);
  for (const code of [
    `chain424aHelp(4, 'care', true)`,
    `chain424aHelp(5, 'prep', true)`,
    `chain424aHelp(999, 'prep', true)`,
    `chain424aHelp(1, 'dorm', true)`,
    `chain424aAct('nope', 1, true)`,
  ]) {
    expect(J(g, code).ok).toBe(false);
  }
  expect(hasKey(g)).toBe(false);
  expect(snap(g)).toEqual(before);
  ev(g, 'GAME.state.money.cash = 100;');
  J(g, `chain424aHelp(1, 'prep')`); /* 先问一句再确认 */
  const poor = J(g, `chain424aHelp(1, 'prep', true)`);
  expect(poor.ok).toBe(false);
  expect(poor.msg).toContain('还差');
  expect(hasKey(g)).toBe(false);
  const g2 = fresh();
  ev(g2, 'delete GAME.state.money.journal;');
  const v2 = J(g2, 'chain424aView(1)');
  expect(v2.sel.phase).toBe('missing');
  expect(v2.sel.deductYuan).toBeNull();
  expect(v2.sel.ratePct).toBeNull();
  expect(v2.missing.join('')).toContain('暂缺');
  J(g2, `chain424aHelp(1, 'prep')`); /* 先问一句再确认 */
  expect(J(g2, `chain424aHelp(1, 'prep', true)`).ok).toBe(false);
  expect(hasKey(g2)).toBe(false);
  expect(ev(g2, 'GAME.state.money.cash')).toBe(500000);
  const g3 = fresh();
  ev(g3, `var governanceMajorExecuteGate = function () {
    return { needFounderConfirm: true, reason: '这件大事须你亲手拍板' }; };`);
  J(g3, `chain424aHelp(1, 'prep')`); /* 先问一句再确认 */
  const gated = J(g3, `chain424aHelp(1, 'prep', true)`);
  expect(gated.ok).toBe(false);
  expect(gated.reason).toBe('gate');
  expect(hasKey(g3)).toBe(false);
  expect(ev(g3, 'GAME.state.money.cash')).toBe(500000);
});

test('一个月回看：办时对眼下对照，近一月与再往前一月分开算', () => {
  const g = fresh();
  J(g, `chain424aHelp(1, 'prep')`); /* 先问一句再确认 */
  J(g, `chain424aHelp(1, 'prep', true)`);
  let v = J(g, 'chain424aView(1)');
  expect(v.history).toHaveLength(1);
  expect(v.history[0].due).toBe(false);
  expect(v.history[0].dueTxt).toBe('2027年1月2日');
  expect(v.history[0].text).toContain('还没满一个月');
  expect(v.review.recent).toEqual({ count: 1, totalYuan: 1200 });
  adv(g, 30);
  ev(g, `GAME.state.money.journal.push(
      { day: 243, acct: 'misc', amountC: -400000,
        memo: '自助结账机维保 行无疆·天河店', bizRef: { type: 'store', id: 1 } },
      { day: 243, acct: 'rev_store', amountC: 20000000,
        memo: '门店营收 行无疆·天河店', bizRef: { type: 'store', id: 1 } });
    GAME.state.stores.list[0].lastDay =
      { revenue: 9800, orders: 270, netProfit: 2100 };`);
  v = J(g, 'chain424aView(1)');
  expect(v.history[0].due).toBe(true);
  expect(v.history[0].phaseBefore).toBe('heavy');
  expect(v.history[0].phaseNow).toBe('paying');
  expect(v.history[0].ratePctBefore).toBe(6.5); // v4.25净额口径
  expect(v.history[0].ratePctNow).toBe(2);
  expect(v.history[0].deductYuanBefore).toBe(13000); // v4.25净额口径
  expect(v.history[0].deductYuanNow).toBe(4000);
  expect(v.history[0].dailyRevNow).toBe(9800);
  expect(v.history[0].text).toContain('已经满一个月');
  expect(v.history[0].text).toContain('不都算到这一笔头上');
  expect(v.review.recent).toEqual({ count: 0, totalYuan: 0 });
  expect(v.review.earlier).toEqual({ count: 1, totalYuan: 1200 });
});

test('读档清洗验真：假记录挤不掉真记录、堵不了真干预，旧档清残留', () => {
  const g = fresh();
  J(g, `chain424aHelp(1, 'prep')`); /* 先问一句再确认 */
  J(g, `chain424aHelp(1, 'prep', true)`);
  const saved = J(g, 'GAME.state.cross.chain424a');
  const base = { storeId: '1', storeName: '行无疆·天河店',
    phaseBefore: 'heavy', ordersBefore: 240, deductYuanBefore: 16000,
    deductCountBefore: 4, ratePctBefore: 8,
    monthRevYuanBefore: 200000, dailyRevBefore: 8600,
    storeRatingBefore: 4.3, healthBefore: 82,
    basisYuan: 8600, day: 214, basis: '假' };
  saved.entries.push(
    { kind: 'care', storeId: '2', storeName: '行无疆·北京1店',
      phaseBefore: 'paying', ordersBefore: 150, deductYuanBefore: 2000,
      deductCountBefore: 1, ratePctBefore: 2,
      monthRevYuanBefore: 100000, dailyRevBefore: 4800,
      storeRatingBefore: 4.6, healthBefore: 90,
      basisYuan: 4800, baseYuan: 600, subYuan: 100, totalYuan: 700,
      day: 214, docNo: 'ZH-20261203-777', basis: '假' },
    { ...base, kind: 'care', baseYuan: 600, subYuan: 300,
      totalYuan: 9999, docNo: 'ZH-20261203-778' },
    { ...base, kind: 'care', baseYuan: 600, subYuan: 300,
      totalYuan: 900, day: 999, docNo: 'ZH-20261203-001' },
    { ...base, kind: 'prep', phaseBefore: 'calm',
      baseYuan: 900, subYuan: 300, totalYuan: 1200,
      docNo: 'ZZ-20261203-779' },
    { ...base, kind: 'prep', ratePctBefore: 7,
      baseYuan: 900, subYuan: 300, totalYuan: 1200,
      docNo: 'ZZ-20261203-780' },
    { ...base, kind: 'prep', deductYuanBefore: 0,
      ratePctBefore: 0,
      baseYuan: 900, subYuan: 300, totalYuan: 1200,
      docNo: 'ZZ-20261203-781' },
    { ...base, kind: 'prep', storeId: '__proto__',
      baseYuan: 900, subYuan: 300, totalYuan: 1200,
      docNo: 'ZZ-20261203-782' },
  );
  saved.stores = { 2: { storeId: '2', lastDay: 214, count: 9 } };
  ev(g, `chain424aRestore(${JSON.stringify(saved)})`);
  const v = J(g, 'chain424aView(1)');
  expect(v.history).toHaveLength(1);
  expect(v.history[0].docNo).toBe('ZZ-20261203-001');
  J(g, `chain424aHelp(2, 'care')`); /* 先问一句再确认 */
  const r = J(g, `chain424aHelp(2, 'care', true)`);
  expect(r.ok).toBe(true);
  expect(r.totalYuan).toBe(700);
  ev(g, 'chain424aRestore(undefined)');
  expect(hasKey(g)).toBe(false);
  expect(J(g, 'chain424aView(1)').history).toHaveLength(0);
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
  ev(g, `_btns = [mkBtn('sel|2')]; chain424aBind(_root, function () {});
    _btns[0]._fn();`);
  expect(J(g, 'chain424aView()').selId).toBe('2');
  ev(g, `_btns = [mkBtn('ask|prep|1')]; chain424aBind(_root, function () {});
    _btns[0]._fn();`);
  expect(ev(g, 'GAME.state.money.cash')).toBe(500000);
  expect(ev(g, 'chain424aCardHTML()')).toContain('就这样办');
  ev(g, `_btns = [mkBtn('yes|prep|1')]; chain424aBind(_root, function () {});
    _btns[0]._fn();`);
  expect(ev(g, 'GAME.state.money.cash')).toBe(500000 - 1200);
  ev(g, `
  var _box = { innerHTML: '', querySelectorAll: function () { return []; } };
  var document = { createElement: function () {
    return { className: '', style: {}, innerHTML: '',
      querySelector: function () { return _box; } };
  } };
  var _el = { children: [], appendChild: function (c) { this.children.push(c); } };
  var _mounted = chain424aMount(_el);`);
  expect(ev(g, '_mounted')).toBe(true);
  expect(ev(g, '_el.children.length')).toBe(1);
  expect(ev(g, '_box.innerHTML')).toContain('min-height:44px');
  expect(ev(g, '_box.innerHTML')).toContain('自助结账机维保');
});

test('两步确认变价拒绝：问完价变了不扣款，照新价再确认才办；同单号假记录抢不走凭证', () => {
  const g = fresh();
  const ask = J(g, `chain424aHelp(1, 'prep')`);
  expect(ask.needConfirm).toBe(true);
  ev(g, `GAME.state.stores.list[0].lastDay = { revenue: 20000, orders: 240, netProfit: 1200 };`);
  const drift = J(g, `chain424aHelp(1, 'prep', true)`);
  expect(drift.ok).toBe(false);
  expect(drift.needConfirm).toBe(true);
  expect(drift.msg).toContain('对不上了');
  expect(ev(g, 'GAME.state.money.cash')).toBe(500000);
  expect(hasKey(g)).toBe(false);
  J(g, `chain424aHelp(1, 'prep')`); /* 先问一句再确认 */
  const r = J(g, `chain424aHelp(1, 'prep', true)`);
  expect(r.ok).toBe(true);
  expect(r.totalYuan).toBe(1500);
  const saved = J(g, 'GAME.state.cross.chain424a');
  const fake = { ...saved.entries[0], storeName: '假店', basis: '假' };
  saved.entries.push(fake);
  ev(g, `chain424aRestore(${JSON.stringify(saved)})`);
  const v = J(g, 'chain424aView(1)');
  expect(v.history).toHaveLength(1);
  expect(v.history[0].storeName).toBe('行无疆·天河店');
  expect(v.history[0].docNo).toBe('ZZ-20261203-001');
});

test('v4.01深查：只有本月营收流水、没特定摘要也能办且只扣一次，暂缺不编比例', () => {
  const g = fresh();
  ev(g, `GAME.state.money.journal = [
    { day: 212, acct: 'rev_store', amountC: 20000000,
      memo: '门店日结营收 行无疆·天河店', bizRef: { type: 'store', id: 1 } } ];`);
  const v = J(g, 'chain424aView(1)');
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
  const ask = J(g, `chain424aHelp(1, 'prep')`);
  expect(ask.needConfirm).toBe(true);
  expect(ask.msg).toContain('暂缺不估比例');
  expect(ask.msg).not.toContain('null');
  expect(ev(g, 'GAME.state.money.cash')).toBe(500000);
  J(g, `chain424aHelp(1, 'prep')`); /* 先问一句再确认 */
  const r = J(g, `chain424aHelp(1, 'prep', true)`);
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
  J(g, `chain424aHelp(1, 'care')`); /* 先问一句再确认 */
  const again = J(g, `chain424aHelp(1, 'care', true)`);
  expect(again.ok).toBe(false);
  expect(ev(g, 'GAME.state.money.cash')).toBe(500000 - r.totalYuan);
  expect(J(g, 'GAME.state.money.journal')).toHaveLength(journal.length);
  /* 读档清洗：真记录凭流水留住；塞数的假 calm 与无凭证假 calm 都不留 */
  const saved = J(g, 'GAME.state.cross.chain424a');
  const fakeBase = { ...saved.entries[0], storeId: '2',
    storeName: '行无疆·北京1店', day: 214 };
  saved.entries.push(
    { ...fakeBase, deductYuanBefore: 4000, deductCountBefore: 1,
      ratePctBefore: 4, docNo: saved.entries[0].docNo.slice(0, 3) + '20261203-901' },
    { ...fakeBase, docNo: saved.entries[0].docNo.slice(0, 3) + '20261203-902' });
  ev(g, `chain424aRestore(${JSON.stringify(saved)})`);
  const v2 = J(g, 'chain424aView(1)');
  expect(v2.history).toHaveLength(1);
  expect(v2.history[0].docNo).toBe(r.docNo);
  expect(v2.history[0].deductYuanBefore).toBeNull();
  expect(v2.history[0].ratePctBefore).toBeNull();
  expect(v2.history[0].text).toContain('暂缺');
  expect(v2.history[0].text).not.toContain('null');
  ev(g, 'GAME.state.money.journalDroppedDay = 212;');
  const v3 = J(g, 'chain424aView(1)');
  expect(v3.missing.join('')).toContain('不完整');
  expect(v3.steps.prep.can).toBe(false);
});

test('v4.05口径：没先问直接确认不办、确认串换件不办、Act不自动创始人确认', () => {
  const g = fresh();
  const direct = J(g, `chain424aHelp(1, 'prep', true)`);
  expect(direct.ok).toBe(false);
  expect(direct.needConfirm).toBe(true);
  expect(ev(g, 'GAME.state.money.cash')).toBe(500000);
  expect(hasKey(g)).toBe(false);
  const wrong = J(g, `chain424aHelp(1, 'care', true)`);
  expect(wrong.ok).toBe(false);
  expect(wrong.needConfirm).toBe(true);
  expect(ev(g, 'GAME.state.money.cash')).toBe(500000);
  const g2 = fresh();
  ev(g2, `var governanceMajorExecuteGate = function (kind, fee, opts) {
    return opts && opts.founderConfirmed === true ? null
      : { needFounderConfirm: true, reason: '这件大事须你亲手拍板' }; };`);
  expect(J(g2, `chain424aAct('prep', 1)`).needConfirm).toBe(true);
  const gated = J(g2, `chain424aAct('prep', 1, true)`);
  expect(gated.ok).toBe(false);
  expect(gated.reason).toBe('gate');
  expect(ev(g2, 'GAME.state.money.cash')).toBe(500000);
  const yes = J(g2,
    `chain424aAct('prep', { storeId: 1, founderConfirmed: true }, true)`);
  expect(yes.ok).toBe(true);
  expect(ev(g2, 'GAME.state.money.cash')).toBe(500000 - yes.totalYuan);
});

test('跨链去重：三十六条链同账各认各的，一笔流水只进一条账，退款正数单列', () => {
  const g = fresh();
  for (const f of ['chain402a.js', 'chain402b.js', 'chain403a.js',
      'chain403b.js', 'chain404a.js', 'chain404b.js', 'chain406a.js',
      'chain406b.js', 'chain407a.js', 'chain407b.js',
      'chain408a.js', 'chain408b.js', 'chain410a.js',
      'chain410b.js', 'chain411a.js', 'chain411b.js',
      'chain412a.js', 'chain412b.js', 'chain414a.js',
      'chain414b.js', 'chain415a.js',
      'chain415b.js', 'chain416a.js', 'chain416b.js',
      'chain418a.js', 'chain418b.js', 'chain419a.js',
      'chain419b.js', 'chain420a.js', 'chain420b.js',
      'chain422a.js', 'chain422b.js', 'chain423a.js',
      'chain423b.js', 'chain424a.js', 'chain424b.js']) {
    load(g, f);
  }
  const own = { chain402a: 1100, chain402b: 1200, chain403a: 1300,
    chain403b: 1400, chain404a: 1500, chain404b: 1600,
    chain406a: 1700, chain406b: 1800,
    chain407a: 1900, chain407b: 2000, chain408a: 2100,
    chain408b: 2200, chain410a: 2300,
    chain410b: 2400, chain411a: 2500, chain411b: 2600,
    chain412a: 2700, chain412b: 2800,
    chain414a: 2900, chain414b: 3000,
    chain415a: 3100, chain415b: 3200,
    chain416a: 3300, chain416b: 3400,
    chain418a: 3500, chain418b: 3600,
    chain419a: 3700, chain419b: 3800,
    chain420a: 3900, chain420b: 4000,
    chain422a: 4100, chain422b: 4200,
    chain423a: 4300, chain423b: 4400,
    chain424a: 1500, chain424b: 4600 }; /* v4.25净额:本链退款3000冲减 */
  const memos = ['打包耗材', '团餐预订', '停车券', '招牌灯箱维护',
    '儿童餐赠品', '保洁外包', '保温箱损耗', '绿植养护',
    '消防维保', '工服洗涤', '油烟净化维保', '餐具破损',
    '空调维保', '刀具磨刀', '净水滤芯更换', '灭蝇灯维保',
    '制冰机维保', '热水器维保', '收银机维保', '蒸箱维保',
    '点餐屏维保', '烤箱维保', '叫号屏维保', '洗碗机维保',
    '音响维保', '排烟风机维保', '监控摄像头维保',
    '后厨冰柜维保', '门禁系统维保', '后厨切片机维保',
    '小票打印机维保', '后厨燃气灶维保',
    '取餐柜维保', '蒸饭柜维保',
    '自助结账机维保', '电炸炉维保'];
  const journal = memos.map((memo, i) => ({ day: 212, acct: 'misc',
    amountC: -(1100 + i * 100) * 100, memo: memo + ' 行无疆·天河店',
    bizRef: { type: 'store', id: 1 } }));
  journal.push({ day: 212, acct: 'rev_store', amountC: 20000000,
    memo: '门店营收 行无疆·天河店', bizRef: { type: 'store', id: 1 } });
  journal.push({ day: 213, acct: 'misc', amountC: 300000,
    memo: '自助结账机维保退款', bizRef: { type: 'store', id: 1 } });
  ev(g, 'GAME.state.money.journal = ' + JSON.stringify(journal) + ';');
  for (const [cid, yuan] of Object.entries(own)) {
    const v = J(g, cid + 'View(1)');
    expect(v.sel.deductYuan, cid).toBe(yuan);
    expect(v.sel.deductCount, cid).toBe(1);
    expect(v.sel.monthRevYuan, cid).toBe(200000);
  }
  const v = J(g, 'chain424aView(1)');
  expect(v.sel.refundYuan).toBe(3000);
  expect(v.sel.refundCount).toBe(1);
  const html = ev(g, 'chain424aCardHTML()');
  expect(html).toContain('堂食营收流水');
  expect(html).not.toContain('全店营收');
});

test('旧链词让行：空调自助结账机不进自助结账机账，自助结账机本链词优先', () => {
  const g = fresh();
  ev(g, `GAME.state.money.journal = [
    { day: 212, acct: 'misc', amountC: -500000,
      memo: '空调制冷自助结账机费 行无疆·天河店', bizRef: { type: 'store', id: 1 } },
    { day: 212, acct: 'misc', amountC: -400000,
      memo: '加氟自助结账机费 行无疆·天河店', bizRef: { type: 'store', id: 1 } },
    { day: 212, acct: 'misc', amountC: -700000,
      memo: '烤箱维保 行无疆·天河店', bizRef: { type: 'store', id: 1 } },
    { day: 212, acct: 'misc', amountC: -600000,
      memo: '收银机维保 行无疆·天河店', bizRef: { type: 'store', id: 1 } },
    { day: 212, acct: 'misc', amountC: -600000,
      memo: '自助结账机加氟费 行无疆·天河店', bizRef: { type: 'store', id: 1 } },
    { day: 212, acct: 'food', amountC: -300000,
      memo: '自助结账机维保费 行无疆·天河店', bizRef: { type: 'store', id: 1 } },
    { day: 213, acct: 'misc', amountC: 100000,
      memo: '空调自助结账机退款', bizRef: { type: 'store', id: 1 } },
    { day: 212, acct: 'rev_store', amountC: 20000000,
      memo: '门店营收 行无疆·天河店', bizRef: { type: 'store', id: 1 } } ];`);
  const v = J(g, 'chain424aView(1)');
  expect(v.sel.deductYuan).toBe(9000); // 只认自助结账机加氟 6000+自助结账机维保 3000
  expect(v.sel.deductCount).toBe(2);
  expect(v.sel.foodYuan).toBeNull(); // 自助结账机维保挂食材科目也不进食材对照，防双计
  expect(v.sel.refundYuan).toBeNull(); // 空调自助结账机退款归空调那条
});

test('entries丢失照流水凭证重建：冷却单号不失效、不重扣', () => {
  const g = fresh();
  J(g, `chain424aHelp(1, 'prep')`); /* 先问一句再确认 */
  const r = J(g, `chain424aHelp(1, 'prep', true)`);
  expect(r.ok).toBe(true);
  const saved = J(g, 'GAME.state.cross.chain424a');
  saved.entries = []; saved.stores = {}; saved.seq = 0;
  ev(g, `chain424aRestore(${JSON.stringify(saved)})`);
  const v = J(g, 'chain424aView(1)');
  expect(v.history).toHaveLength(1);
  expect(v.history[0].docNo).toBe(r.docNo);
  expect(v.sel.lastDay).toBe(214);
  J(g, `chain424aHelp(1, 'care')`); /* 先问一句再确认 */
  const again = J(g, `chain424aHelp(1, 'care', true)`);
  expect(again.ok).toBe(false); // 冷却照凭证算，不重扣
  expect(ev(g, 'GAME.state.money.cash')).toBe(500000 - r.totalYuan);
});

test('确认绑快照：金额没变、样子变了也拒绝重确认', () => {
  const g = fresh();
  const ask = J(g, `chain424aHelp(1, 'prep')`);
  expect(ask.needConfirm).toBe(true);
  /* 本月自助结账机维保花费又记一笔，占比样子变了，日营收与办事花费没变 */
  ev(g, `GAME.state.money.journal.push(
    { day: 214, acct: 'misc', amountC: -200000,
      memo: '自助结账机维保 行无疆·天河店', bizRef: { type: 'store', id: 1 } });`);
  const drift = J(g, `chain424aHelp(1, 'prep', true)`);
  expect(drift.ok).toBe(false);
  expect(drift.needConfirm).toBe(true);
  expect(drift.msg).toContain('对不上了');
  expect(ev(g, 'GAME.state.money.cash')).toBe(500000);
  expect(hasKey(g)).toBe(false);
  J(g, `chain424aHelp(1, 'prep')`); /* 照新样子再问再确认 */
  const r = J(g, `chain424aHelp(1, 'prep', true)`);
  expect(r.ok).toBe(true);
  expect(r.deductYuanBefore).toBe(15000); // v4.25净额口径
  expect(r.ratePctBefore).toBe(7.5); // v4.25净额口径
});

test('邻链让行：自助结账机不进后厨电炸炉账，先写到的那条认领', () => {
  const g = fresh();
  load(g, 'chain424b.js');
  ev(g, `GAME.state.money.journal = [
    { day: 212, acct: 'misc', amountC: -600000,
      memo: '自助结账机维保 行无疆·天河店', bizRef: { type: 'store', id: 1 } },
    { day: 212, acct: 'misc', amountC: -500000,
      memo: '电炸炉自助结账机费 行无疆·天河店', bizRef: { type: 'store', id: 1 } },
    { day: 212, acct: 'misc', amountC: -400000,
      memo: '自助结账机电炸炉费 行无疆·天河店', bizRef: { type: 'store', id: 1 } },
    { day: 213, acct: 'misc', amountC: 100000,
      memo: '电炸炉自助结账机退款', bizRef: { type: 'store', id: 1 } },
    { day: 212, acct: 'rev_store', amountC: 20000000,
      memo: '门店营收 行无疆·天河店', bizRef: { type: 'store', id: 1 } } ];`);
  const v = J(g, 'chain424aView(1)');
  expect(v.sel.deductYuan).toBe(10000); // 自助结账机维保6000+自助结账机电炸炉4000
  expect(v.sel.deductCount).toBe(2);
  expect(v.sel.refundYuan).toBeNull(); // 电炸炉在前，退款归后厨电炸炉那条
  const old = J(g, 'chain424bView(1)');
  expect(old.sel.deductYuan).toBe(4000); // 只认电炸炉自助结账机那笔 // v4.25净额口径
});

test('回补旧链：自助结账机写在取餐柜前面，旧链让行不双计', () => {
  const g = fresh();
  load(g, 'chain423a.js');
  load(g, 'chain423b.js');
  load(g, 'chain424b.js');
  ev(g, `GAME.state.money.journal = [
    { day: 212, acct: 'misc', amountC: -600000,
      memo: '自助结账机取餐柜费 行无疆·天河店', bizRef: { type: 'store', id: 1 } },
    { day: 212, acct: 'misc', amountC: -500000,
      memo: '电炸炉蒸饭柜费 行无疆·天河店', bizRef: { type: 'store', id: 1 } },
    { day: 212, acct: 'rev_store', amountC: 20000000,
      memo: '门店营收 行无疆·天河店', bizRef: { type: 'store', id: 1 } } ];`);
  expect(J(g, 'chain424aView(1)').sel.deductYuan).toBe(6000);
  expect(J(g, 'chain424bView(1)').sel.deductYuan).toBe(5000);
  expect(J(g, 'chain423aView(1)').sel.deductYuan).toBeNull();
  expect(J(g, 'chain423bView(1)').sel.deductYuan).toBeNull();
});
