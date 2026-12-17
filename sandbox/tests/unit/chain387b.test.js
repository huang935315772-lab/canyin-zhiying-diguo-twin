/* twin v3.87 · 团餐大单怎么传到账上（chain387b.js）：
 * 企业客户下单→后厨座位挤占堂食→食材批量备货损耗→
 * 定金尾款回款账期→毛利现金机会成本，关系链企业客
 * 户-店长后厨-供应商-总部财务，只读现账暂缺明说（不
 * 调宴会团餐入口补种子清洗懒结算）；亲手后厨加开备
 * 餐台或企业客户专人跟单（两步确认、只走公司现金
 * misc 科目一处出口挂门店编号留单号凭证、同店隔三
 * 十天、拒绝零副作用、只记台账快照不改合同额桌数定
 * 金尾款不替缴尾款、未受影响大单不动）；一个月回看
 * 对照。只看不落键、读档清洗防假记录挤占。 */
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

/* 游戏日 214 = 2026年12月3日。恒达贸易行政部在天河
 * 店订公司团餐 8 桌 80 人、人均 ¥168、合同额
 * ¥134,400，定金 ¥26,880、尾款 ¥107,520，食材钱
 * ¥43,008、加班人工 ¥2,400、毛利 ¥88,992，
 * 2026年12月9日办，天河店 120 座占座约 67%；明州科
 * 技行政部在客村店 4 桌 40 人、合同额 ¥67,200，
 * 2026年12月6日办，客村店 80 座占座 50%。备餐台底
 * 钱 ¥1,500 + 跑动 ¥2,700 = ¥4,200，专人跟单
 * ¥1,200 + ¥2,000 = ¥3,200（恒达单）；明州单跟单
 * ¥1,200 + ¥1,000 = ¥2,200。 */
function fresh() {
  const g = createGameWithNewMods();
  load(g, 'ledger.js'); /* 总账在场时 spend 落 journal，与正式拼版一致 */
  load(g, 'chain387b.js');
  ev(g, `
  GAME.state.money.cash = 500000;
  GAME.state.time.day = 214; GAME.state.time.min = 12 * 60 + 30;
  GAME.state.stores.list = [
    { id: 'S1', name: '行无疆·天河店', city: '广州', status: '营业中',
      seats: 120, revenue: 9000, health: 80 },
    { id: 'S2', name: '行无疆·客村店', city: '广州', status: '营业中',
      seats: 80, revenue: 5000, health: 75 },
    { id: 'S3', name: '行无疆·旧店', city: '北京', status: '停业',
      seats: 60, revenue: 0, health: 50 }
  ];
  GAME.state.cross = GAME.state.cross || {};
  GAME.state.cross.banquetops = {
    v: 1, seq: 3, bookings: [
      { id: 'BQ1', storeId: 'S1', storeName: '行无疆·天河店',
        kind: 'company', guestName: '恒达贸易行政部',
        tables: 8, guests: 80, perGuest: 168,
        total: 134400, deposit: 26880, balance: 107520,
        foodCost: 43008, laborCost: 2400,
        bookDay: 210, eventDay: 220, status: 'booked',
        balancePaid: false, foodPaid: false, laborPaid: false,
        settledDay: null },
      { id: 'BQ2', storeId: 'S2', storeName: '行无疆·客村店',
        kind: 'company', guestName: '明州科技行政部',
        tables: 4, guests: 40, perGuest: 168,
        total: 67200, deposit: 13440, balance: 53760,
        foodCost: 21504, laborCost: 1200,
        bookDay: 211, eventDay: 217, status: 'booked',
        balancePaid: false, foodPaid: false, laborPaid: false,
        settledDay: null },
      { id: 'BQ3', storeId: 'S1', storeName: '行无疆·天河店',
        kind: 'wedding', guestName: '陈先生',
        tables: 10, guests: 100, perGuest: 268,
        total: 268000, deposit: 80400, balance: 187600,
        foodCost: 85760, laborCost: 3000,
        bookDay: 190, eventDay: 200, status: 'done',
        balancePaid: true, foodPaid: true, laborPaid: true,
        settledDay: 200 }
    ],
    declined: [], log: [],
    stats: { depositIn: 120720, balanceIn: 187600,
      foodCost: 85760, laborCost: 3000 }
  };
  GAME.state.storeops = { banquet: { seq: 1,
    active: { S1: { id: 'legacy1', storeId: 'S1', tier: 'half',
      bookDay: 213, eventDay: 225, guests: 30, revenue: 5040,
      cost: 3500, walkin: 0.92, cancelled: false } },
    lastBook: { S1: 213 }, history: [] } };`);
  return g;
}
const snap = g => J(g, `({ cash: GAME.state.money.cash,
  journal: GAME.state.money.journal,
  banquetops: (GAME.state.cross && GAME.state.cross.banquetops) || null,
  storeops: GAME.state.storeops || null,
  stores: GAME.state.stores.list,
  cross: GAME.state.cross || null })`);
const hasKey = g => ev(g, '!!(GAME.state.cross && GAME.state.cross.chain387b)');
function adv(g, n) { ev(g, `gDay += ${n}; GAME.state.time.day = gDay;`); }

test('链条读现账：大单后厨食材账期毛利现金，暂缺不编', () => {
  const g = fresh();
  const before = snap(g);
  const v = J(g, `chain387bView('BQ1')`);
  expect(v.known).toBe(true);
  expect(v.dateTxt).toBe('2026年12月3日');
  expect(v.rows[0].id).toBe('BQ2'); // 最近要办的排最前
  const sel = v.sel;
  expect(sel).toMatchObject({ id: 'BQ1', guestName: '恒达贸易行政部',
    kindName: '公司团餐', tables: 8, guests: 80, perGuest: 168,
    total: 134400, deposit: 26880, balance: 107520,
    foodCost: 43008, laborCost: 2400, net: 88992,
    eventDay: 220, status: 'booked', seats: 120, occupyPct: 67 });
  expect(v.group).toMatchObject({ orderCount: 3, upcomingCount: 2,
    upcomingTotalYuan: 201600, balanceYuan: 161280,
    doneCount: 1, companyCount: 2 });
  expect(v.chain.map(s => s.key)).toEqual(
    ['order', 'kitchen', 'supply', 'receivable', 'margin', 'people']);
  const chainText = v.chain.map(s => s.text).join('');
  expect(chainText).toContain('恒达贸易行政部在行无疆·天河店订了公司团餐');
  expect(chainText).toContain('合同额 ¥134,400');
  expect(chainText).toContain('2026年12月9日办');
  expect(chainText).toContain('一单就占了约 67%');
  expect(chainText).toContain('大单挤占堂食的代价');
  expect(chainText).toContain('另有一单包场订在2026年12月14日');
  expect(chainText).toContain('食材钱约 ¥43,008');
  expect(chainText).toContain('批量采购的到手价没单列到单上');
  expect(chainText).toContain('定金 ¥26,880接单时先入公司现金');
  expect(chainText).toContain('尾款 ¥107,520');
  expect(chainText).toContain('团餐应收还没单列账');
  expect(chainText).toContain('毛利约 ¥88,992');
  expect(chainText).toContain('后厨加开备餐台眼下要花 ¥4,200');
  expect(chainText).toContain('企业客户专人跟单花 ¥3,200');
  expect(chainText).toContain('供应商按批量备货送食材');
  expect(chainText).toContain('总部财务盯定金尾款');
  expect(v.steps.prep).toMatchObject({ baseYuan: 1500,
    subYuan: 2700, totalYuan: 4200, can: true });
  expect(v.steps.follow).toMatchObject({ baseYuan: 1200,
    subYuan: 2000, totalYuan: 3200, can: true });
  const html = ev(g, 'chain387bCardHTML()');
  expect(html).toContain('▲ 哪一单大单最近要办');
  expect(html).toContain('¥ 后厨加开备餐台');
  expect(html).toContain('¥ 企业客户专人跟单');
  expect(html).toContain('min-height:44px');
  expect(html).toContain('box-sizing:border-box');
  expect(html).toContain('flex-wrap:wrap');
  expect(html).toContain('overflow-wrap:anywhere');
  expect(html).not.toContain('white-space:nowrap');
  for (const bad of ['引擎', '模型', '状态机', 'LLM', '工作台', '指挥中心', '模型口径']) {
    expect(html).not.toContain(bad);
  }
  expect(hasKey(g)).toBe(false); // 只看不落键
  expect(snap(g)).toEqual(before); // 开局零变化、不替宴会团餐账落键清洗
});

test('现账暂缺明说：团餐账读不到不编，座位暂缺不冒充，办完单婉拒', () => {
  const g = fresh();
  ev(g, `GAME.state.cross.banquetops = null;`);
  const v = J(g, `chain387bView()`);
  expect(v.known).toBe(false);
  expect(v.sel).toBeNull();
  expect(v.text).toContain('宴会团餐的账还没对上');
  expect(v.missing.join('')).toContain('暂缺');
  const before = snap(g);
  const r = J(g, `chain387bHelp('BQ1', 'prep', true)`);
  expect(r.ok).toBe(false);
  expect(snap(g)).toEqual(before);
  expect(hasKey(g)).toBe(false);

  // 座位数没登记：占座暂缺不拿寻常座位数冒充；办完的单婉拒
  const g2 = fresh();
  ev(g2, `delete GAME.state.stores.list[1].seats;`);
  const v2 = J(g2, `chain387bView('BQ2')`);
  expect(v2.sel.seats).toBeNull();
  expect(v2.sel.occupyPct).toBeNull();
  expect(v2.chain[1].text).toContain('座位数暂缺');
  expect(v2.missing.join('')).toContain('座位数');
  expect(v2.steps.follow.can).toBe(true);
  const before2 = snap(g2);
  const r2 = J(g2, `chain387bHelp('BQ3', 'prep', true)`);
  expect(r2.ok).toBe(false);
  expect(r2.msg).toContain('已经办完了');
  expect(snap(g2)).toEqual(before2);
  expect(hasKey(g2)).toBe(false);
});

test('亲手干预：两步确认、真扣现金记凭证、不改现账、别单不动、一月回看', () => {
  const g = fresh();
  const before = snap(g);
  const otherBefore = J(g, `chain387bView('BQ2').sel`);
  const ask = J(g, `chain387bHelp('BQ1', 'prep')`);
  expect(ask.ok).toBe(false);
  expect(ask.needConfirm).toBe(true);
  expect(ask.totalYuan).toBe(4200);
  expect(ask.msg).toContain('不改合同额与桌数');
  expect(ask.msg).toContain('不替企业客户缴尾款');
  expect(hasKey(g)).toBe(false); // 先问一句不落键、不动账
  expect(snap(g)).toEqual(before);

  const r = J(g, `chain387bHelp('BQ1', '后厨加开备餐台', true)`);
  expect(r.ok).toBe(true);
  expect(r.docNo).toMatch(/^TC-\d{8}-001$/);
  expect(r).toMatchObject({ kind: 'prep', orderId: 'BQ1', storeId: 'S1',
    totalBefore: 134400, guestsBefore: 80, foodBefore: 43008,
    balanceBefore: 107520, occupyBefore: 67, eventDayBefore: 220,
    baseYuan: 1500, subYuan: 2700, totalYuan: 4200 });
  expect(ev(g, 'GAME.state.money.cash')).toBe(500000 - 4200);
  const journal = J(g, 'GAME.state.money.journal');
  const hit = journal.find(e => String(e.memo || '').includes(r.docNo));
  expect(hit.acct).toBe('misc'); // 公司现金一处出口
  expect(hit.amountC).toBe(-4200 * 100);
  expect(String(hit.bizRef.id)).toBe('S1'); // 挂门店编号
  expect(hit.bizRef.type).toBe('chain387b');
  expect(J(g, 'GAME.state.cross.banquetops')).toEqual(before.banquetops);
  const otherAfter = J(g, `chain387bView('BQ2').sel`);
  expect(otherAfter).toEqual(otherBefore); // 未受影响大单不动
  expect(hasKey(g)).toBe(true);

  // 同一家店三十天内两件都不能再办：整笔不动
  const mid = snap(g);
  const again = J(g, `chain387bHelp('BQ1', 'follow', true)`);
  expect(again.ok).toBe(false);
  expect(again.msg).toContain('之后再办下一回');
  expect(snap(g)).toEqual(mid);

  // 别店不受这家冷却影响：明州单专人跟单照合同额算费
  const follow = J(g, `chain387bAct('follow', 'BQ2', true)`);
  expect(follow.ok).toBe(true);
  expect(follow.docNo).toMatch(/-002$/);
  expect(follow).toMatchObject({ totalBefore: 67200, guestsBefore: 40,
    foodBefore: 21504, balanceBefore: 53760, occupyBefore: 50,
    baseYuan: 1200, subYuan: 1000, totalYuan: 2200 });

  // 满一个月回看：办时与眼下对照、近一月对再往前一月
  adv(g, 30);
  const v = J(g, `chain387bView('BQ1')`);
  expect(v.review.recent.count).toBe(0);
  expect(v.review.earlier).toEqual({ count: 2, totalYuan: 6400 });
  const hist = v.history.find(e => e.docNo === r.docNo);
  expect(hist.due).toBe(true);
  expect(hist.text).toContain('已经满一个月');
  expect(hist.text).toContain('合同额办时¥134,400、眼下¥134,400');
  expect(hist.text).toContain('尾款办时¥107,520、眼下¥107,520（还没结清）');
});

test('现金不够与假单拒绝零副作用；读档清洗假记录挤不掉真记录', () => {
  const g = fresh();
  ev(g, 'GAME.state.money.cash = 1000;');
  const poor = snap(g);
  const r1 = J(g, `chain387bHelp('BQ1', 'prep', true)`);
  expect(r1.ok).toBe(false);
  expect(r1.msg).toContain('还差');
  const r2 = J(g, `chain387bHelp('BQ999', 'prep', true)`);
  expect(r2.ok).toBe(false);
  expect(snap(g)).toEqual(poor);
  expect(hasKey(g)).toBe(false);

  ev(g, 'GAME.state.money.cash = 500000;');
  const real = J(g, `chain387bHelp('BQ1', 'prep', true)`);
  expect(real.ok).toBe(true);
  const saved = J(g, 'GAME.state.cross.chain387b');
  // 塞假记录：同单号换店换种类、占座越界、花费对不上、未来日子、假上回日子
  saved.entries.push(
    { kind: 'follow', storeId: 'S2', storeName: '行无疆·客村店',
      orderId: 'BQ2', guestName: '明州科技行政部',
      totalBefore: 134400, guestsBefore: 40, foodBefore: 21504,
      balanceBefore: 53760, occupyBefore: 50, eventDayBefore: 217,
      baseYuan: 1200, subYuan: 2000, totalYuan: 3200,
      day: 214, docNo: real.docNo },
    { kind: 'prep', storeId: 'S1', storeName: '行无疆·天河店',
      orderId: 'BQ1', guestName: '恒达贸易行政部',
      totalBefore: 134400, guestsBefore: 80, foodBefore: 43008,
      balanceBefore: 107520, occupyBefore: 5000, eventDayBefore: 220,
      baseYuan: 1500, subYuan: 2700, totalYuan: 4200,
      day: 214, docNo: 'TC-20261203-777' },
    { kind: 'prep', storeId: 'S1', storeName: '行无疆·天河店',
      orderId: 'BQ1', guestName: '恒达贸易行政部',
      totalBefore: 134400, guestsBefore: 80, foodBefore: 43008,
      balanceBefore: 107520, occupyBefore: 67, eventDayBefore: 220,
      baseYuan: 1500, subYuan: 9999, totalYuan: 11499,
      day: 214, docNo: 'TC-20261203-778' },
    { kind: 'prep', storeId: 'S1', storeName: '行无疆·天河店',
      orderId: 'BQ1', guestName: '恒达贸易行政部',
      totalBefore: 134400, guestsBefore: 80, foodBefore: 43008,
      balanceBefore: 107520, occupyBefore: 67, eventDayBefore: 220,
      baseYuan: 1500, subYuan: 2700, totalYuan: 4200,
      day: 999, docNo: 'TC-20261203-779' });
  saved.stores = { S1: { storeId: 'S1', lastDay: 214, count: 99 },
    S2: { storeId: 'S2', lastDay: 214, count: 5 } };
  ev(g, `chain387bRestore(${JSON.stringify(saved)})`);
  const v = J(g, `chain387bView('BQ1')`);
  expect(v.history).toHaveLength(1);
  expect(v.history[0].docNo).toBe(real.docNo);
  expect(v.sel.helpCount).toBe(1);
  // 假上回日子堵不了客村店真干预
  const follow = J(g, `chain387bAct('follow', 'BQ2', true)`);
  expect(follow.ok).toBe(true);
  // 旧档传 undefined 清残留
  ev(g, 'chain387bRestore(undefined)');
  expect(hasKey(g)).toBe(false);
});
