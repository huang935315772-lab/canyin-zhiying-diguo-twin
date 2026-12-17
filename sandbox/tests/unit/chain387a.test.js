/* twin v3.87 · 装修停业怎么传到账上（chain387a.js）：
 * 关门停业几天→停业期少卖多少→装修投入与折旧→重开
 * 后客流口碑→传到门店与集团账→现金摆哪头→店长/施
 * 工队/老客/总部运营关系，只读现账；亲手办重开招呼
 * 老客或施工盯场验收（两步确认、只走公司现金 misc
 * 科目一处出口挂店编号留单号凭证、同店隔三十天、拒
 * 绝零副作用、只记台账快照不改施工与营收、未受影响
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

/* 游戏日 214 = 2026年12月3日。广州1店关门装修：停业
 * 10 天、还剩 4 天、投入 ¥68,000、日营收 ¥8,600、少
 * 卖约 ¥86,000、月摊折旧约 ¥1,133，重开招呼老客
 * ¥2,900、施工盯场验收 ¥4,000；客村店半停业施工 15
 * 天、投入 ¥52,000、少卖约 ¥32,400；北京1店重开 14
 * 天、投入 ¥76,000；旧店重开已久不花这笔钱；新店没
 * 在装修；无账店投入与日营收暂缺。 */
function fresh() {
  const g = createGameWithNewMods();
  load(g, 'ledger.js'); /* 总账在场时 spend 落 journal，与正式拼版一致 */
  load(g, 'chain387a.js');
  ev(g, `
  GAME.state.money.cash = 500000;
  GAME.state.money.journal = [];
  GAME.state.time.day = 214; GAME.state.time.min = 12 * 60 + 30;
  GAME.state.stores.list = [
    { id: 1, name: '行无疆·广州1店', city: '广州', kind: '正餐',
      mgr: '陈店长', status: '装修中', area: 180, seats: 64,
      rating: 4.3, health: 82, revenue: 0,
      lastDay: { revenue: 8600, orders: 240, netProfit: 1200 },
      reno: { status: '施工中', startDay: 208, endDay: 217,
        reopenDay: 218, cost: 68000, ratingBefore: 4.1,
        healthBefore: 70 } },
    { id: 2, name: '行无疆·客村店', city: '广州', kind: '快餐',
      mgr: '李店长', status: '营业中', area: 120, seats: 48,
      rating: 4.5, health: 88, revenue: 5000,
      lastDay: { revenue: 4800, orders: 150, netProfit: 500 },
      designProject: { mode: 'half', status: '施工中',
        startDay: 210, endDay: 224, reopenDay: 225, cost: 52000 } },
    { id: 3, name: '行无疆·北京1店', city: '北京', kind: '正餐',
      mgr: '王店长', status: '营业中', area: 200, seats: 72,
      rating: 4.6, health: 90, revenue: 9500,
      lastDay: { revenue: 9200, orders: 260, netProfit: 1800 },
      reno: { status: '已完工', startDay: 190, endDay: 199,
        reopenDay: 200, doneDay: 200, lastDoneDay: 200,
        cost: 76000 } },
    { id: 4, name: '行无疆·旧店', city: '北京', kind: '正餐',
      mgr: '赵店长', status: '营业中', area: 160, seats: 56,
      rating: 4.2, health: 80, revenue: 3200,
      lastDay: { revenue: 3000, orders: 90, netProfit: 200 },
      reno: { status: '已完工', startDay: 90, endDay: 99,
        reopenDay: 100, doneDay: 100, lastDoneDay: 100,
        cost: 60000 } },
    { id: 5, name: '行无疆·新店', city: '广州', kind: '烘焙',
      mgr: '刘店长', status: '营业中', area: 90, seats: 30,
      rating: 4.4, health: 92, revenue: 6200,
      lastDay: { revenue: 6000, orders: 180, netProfit: 900 } },
    { id: 6, name: '行无疆·无账店', city: '广州', kind: '正餐',
      mgr: '周店长', status: '装修中', area: 140, seats: 50,
      rating: 0, health: 75, revenue: 0,
      lastDay: { revenue: 0, orders: 0 },
      reno: { status: '施工中', startDay: 212, endDay: 221,
        reopenDay: 222, cost: 0 } }
  ];`);
  return g;
}
const snap = g => J(g, `({ cash: GAME.state.money.cash,
  journal: GAME.state.money.journal, stores: GAME.state.stores.list,
  cross: GAME.state.cross || null })`);
const hasKey = g => ev(g, '!!(GAME.state.cross && GAME.state.cross.chain387a)');
function adv(g, n) { ev(g, `gDay += ${n}; GAME.state.time.day = gDay;`); }

test('链条读现账：停业少卖投入折旧重开口碑集团账现金关系，暂缺不编，只看不落键', () => {
  const g = fresh();
  const before = snap(g);
  const v = J(g, 'chain387aView()');
  expect(v.known).toBe(true);
  expect(v.dateTxt).toBe('2026年12月3日');
  expect(v.group.storeCount).toBe(6);
  expect(v.group.constructingCount).toBe(3); // 广州1店、客村店、无账店
  expect(v.group.reopenedCount).toBe(1); // 北京1店
  expect(v.group.renoCostTotal).toBe(68000 + 52000 + 76000);
  expect(v.group.lostRevTotal).toBe(86000 + 32400 + 92000);
  expect(v.rows[0].name).toBe('行无疆·广州1店'); // 施工中越快重开越靠前
  const sel = J(g, `chain387aView(1)`).sel;
  expect(sel).toMatchObject({ id: '1', phase: 'full',
    phaseName: '关门装修', closeDays: 10, remainDays: 4,
    renoCostYuan: 68000, dailyRevYuan: 8600,
    lostRevYuan: 86000, monthlyDeprYuan: 1133,
    rating: 4.3, mgr: '陈店长' });
  const v1 = J(g, `chain387aView(1)`);
  expect(v1.chain.map(s => s.key)).toEqual(
    ['close', 'lost', 'depr', 'reopen', 'money', 'opportunity', 'people']);
  const chainText = v1.chain.map(s => s.text).join('');
  expect(chainText).toContain('店长');
  expect(chainText).toContain('施工队');
  expect(chainText).toContain('老客');
  expect(chainText).toContain('总部运营');
  expect(chainText).toContain('折旧');
  expect(chainText).toContain('估算');
  expect(chainText).toContain('2026年12月7日'); // 重开日子年月日
  expect(v1.steps.care).toMatchObject(
    { can: true, baseYuan: 1500, subYuan: 1400, totalYuan: 2900 });
  expect(v1.steps.crew).toMatchObject(
    { can: true, baseYuan: 2000, subYuan: 2000, totalYuan: 4000 });
  /* 半停业：来客少一截，少卖照四成半算 */
  const half = J(g, `chain387aView(2)`);
  expect(half.sel).toMatchObject({ phase: 'half', closeDays: 15,
    remainDays: 11, lostRevYuan: 32400 });
  expect(half.steps.care.totalYuan).toBe(2500);
  /* 刚重开：头一个月招客，折旧已经开始摊 */
  const reopened = J(g, `chain387aView(3)`);
  expect(reopened.sel).toMatchObject({ phase: 'reopened',
    sinceReopen: 14, inBoost: true, lostRevYuan: 92000,
    monthlyDeprYuan: 1267, accumDeprYuan: 0, bookYuan: 76000 });
  expect(reopened.steps.care.can).toBe(true);
  /* 没在装修与投入暂缺明说，不编 */
  const none = J(g, `chain387aView(5)`);
  expect(none.sel.phase).toBe('none');
  expect(none.chain[0].value).toBe('暂缺');
  expect(none.steps.care.can).toBe(false);
  const noBook = J(g, `chain387aView(6)`);
  expect(noBook.sel.renoCostYuan).toBeNull();
  expect(noBook.sel.dailyRevYuan).toBeNull();
  expect(noBook.missing.join('')).toContain('暂缺');
  expect(noBook.steps.crew.can).toBe(false);
  /* 只看卡也不落键、不动任何现账（含门店原格） */
  const html = ev(g, 'chain387aCardHTML()');
  expect(html).toContain('min-height:44px');
  expect(html).toContain('data-ch387a-act');
  expect(html).not.toMatch(/引擎|模型|状态机|出口|系数/);
  expect(hasKey(g)).toBe(false);
  expect(snap(g)).toEqual(before);
});

test('亲手二选一：先问一句、确认真扣公司现金一处留单号，冷却防双计', () => {
  const g = fresh();
  const before = snap(g);
  const ask = J(g, `chain387aHelp(1, 'care')`);
  expect(ask.ok).toBe(false);
  expect(ask.needConfirm).toBe(true);
  expect(ask.totalYuan).toBe(2900);
  expect(ask.msg).toContain('什么都还没变');
  expect(hasKey(g)).toBe(false);
  expect(snap(g)).toEqual(before);
  const r = J(g, `chain387aHelp(1, 'care', true)`);
  expect(r.ok).toBe(true);
  expect(r.docNo).toBe('ZX-20261203-001');
  expect(r.totalYuan).toBe(2900);
  expect(r.closeDaysBefore).toBe(10);
  expect(r.lostRevBefore).toBe(86000);
  expect(r.dateTxt).toBe('2026年12月3日');
  expect(ev(g, 'GAME.state.money.cash')).toBe(500000 - 2900);
  const journal = J(g, 'GAME.state.money.journal');
  const hit = journal.find(e => String(e.memo || '').includes(r.docNo));
  expect(hit.acct).toBe('misc');
  expect(hit.amountC).toBe(-290000);
  expect(hit.bizRef).toEqual({ type: 'chain387a', id: 1 });
  expect(hit.memo).toContain('重开招呼老客');
  /* 只记干预：门店现账一分一毫不动，未选店不动 */
  expect(J(g, 'GAME.state.stores.list')).toEqual(before.stores);
  /* 同店冷却：另一件也办不了，钱不动 */
  const again = J(g, `chain387aHelp(1, 'crew', true)`);
  expect(again.ok).toBe(false);
  expect(again.msg).toContain('2027年1月2日');
  expect(ev(g, 'GAME.state.money.cash')).toBe(500000 - 2900);
  expect(J(g, 'GAME.state.money.journal')).toHaveLength(journal.length);
  /* 隔三十天可办下一回（重开 26 天仍在一个半月内），
   * 走统一动作入口 */
  adv(g, 30);
  const r2 = J(g, `chain387aAct('crew', 1, true)`);
  expect(r2.ok).toBe(true);
  expect(r2.docNo).toBe('ZX-20270102-002');
  expect(r2.phaseBefore).toBe('reopened');
  expect(r2.totalYuan).toBe(4000);
  const hit2 = J(g, 'GAME.state.money.journal')
    .find(e => String(e.memo || '').includes(r2.docNo));
  expect(hit2.amountC).toBe(-400000);
});

test('拒绝零副作用：重开已久、没在装修、投入暂缺、假店、假种类、现金不够', () => {
  const g = fresh();
  const before = snap(g);
  for (const code of [
    `chain387aHelp(4, 'care', true)`,    // 重开已久，白花钱
    `chain387aHelp(5, 'crew', true)`,    // 没在装修
    `chain387aHelp(6, 'care', true)`,    // 投入与日营收暂缺
    `chain387aHelp(999, 'care', true)`,  // 假店
    `chain387aHelp(1, 'reno', true)`,    // 假种类（真装修走门店）
    `chain387aAct('nope', 1, true)`,
  ]) {
    const r = J(g, code);
    expect(r.ok).toBe(false);
  }
  expect(hasKey(g)).toBe(false);
  expect(snap(g)).toEqual(before);
  ev(g, 'GAME.state.money.cash = 100;');
  const poor = J(g, `chain387aHelp(1, 'care', true)`);
  expect(poor.ok).toBe(false);
  expect(poor.msg).toContain('还差');
  expect(hasKey(g)).toBe(false);
  expect(ev(g, 'GAME.state.money.journal.length')).toBe(0);
});

test('一个月回看：办时对眼下对照，近一月与再往前一月分开算', () => {
  const g = fresh();
  J(g, `chain387aHelp(1, 'care', true)`);
  let v = J(g, `chain387aView(1)`);
  expect(v.history).toHaveLength(1);
  expect(v.history[0].due).toBe(false);
  expect(v.history[0].dueTxt).toBe('2027年1月2日');
  expect(v.history[0].text).toContain('还没满一个月');
  expect(v.review.recent).toEqual({ count: 1, totalYuan: 2900 });
  adv(g, 30);
  /* 这家店真重开卖起来的情形：营收与评分回升，回看照实摆 */
  ev(g, `var s = GAME.state.stores.list[0];
    s.status = '营业中'; s.rating = 4.7; s.health = 94;
    s.reno = { status: '已完工', startDay: 208, endDay: 217,
      reopenDay: 218, doneDay: 218, lastDoneDay: 218, cost: 68000 };
    s.lastDay = { revenue: 9800, orders: 270, netProfit: 2100 };`);
  v = J(g, `chain387aView(1)`);
  expect(v.history[0].due).toBe(true);
  expect(v.history[0].phaseBefore).toBe('full');
  expect(v.history[0].phaseNow).toBe('reopened');
  expect(v.history[0].dailyRevBefore).toBe(8600);
  expect(v.history[0].dailyRevNow).toBe(9800);
  expect(v.history[0].ratingNow).toBe(4.7);
  expect(v.history[0].text).toContain('已经满一个月');
  expect(v.history[0].text).toContain('不都算到这一笔头上');
  expect(v.review.recent).toEqual({ count: 0, totalYuan: 0 });
  expect(v.review.earlier).toEqual({ count: 1, totalYuan: 2900 });
});

test('读档清洗验真：假记录挤不掉真记录、堵不了真干预，旧档清残留', () => {
  const g = fresh();
  J(g, `chain387aHelp(1, 'care', true)`);
  const saved = J(g, 'GAME.state.cross.chain387a');
  /* 塞假记录：无流水凭证的近记录（想堵客村店）、花费对
   * 不上、日子在往后重复单号、重开已久还花钱、少卖对
   * 不上、原型键店编号 */
  saved.entries.push(
    { kind: 'care', storeId: '2', storeName: '行无疆·客村店',
      phaseBefore: 'half', modeBefore: 'half', closeDaysBefore: 15,
      remainDaysBefore: 11, reopenDayBefore: 225,
      renoCostBefore: 52000, dailyRevBefore: 4800,
      lostRevBefore: 32400, ratingBefore: 4.5, healthBefore: 88,
      seatsBefore: 48, basisYuan: 52000, baseYuan: 1500,
      subYuan: 1000, totalYuan: 2500,
      day: 214, docNo: 'ZX-20261203-777', basis: '假' },
    { kind: 'crew', storeId: '1', storeName: '行无疆·广州1店',
      phaseBefore: 'full', modeBefore: 'full', closeDaysBefore: 10,
      remainDaysBefore: 4, reopenDayBefore: 218,
      renoCostBefore: 68000, dailyRevBefore: 8600,
      lostRevBefore: 86000, ratingBefore: 4.3, healthBefore: 82,
      seatsBefore: 64, basisYuan: 68000, baseYuan: 2000,
      subYuan: 2000, totalYuan: 9999,
      day: 214, docNo: 'ZX-20261203-778', basis: '假花费' },
    { kind: 'crew', storeId: '1', storeName: '行无疆·广州1店',
      phaseBefore: 'full', modeBefore: 'full', closeDaysBefore: 10,
      remainDaysBefore: 4, reopenDayBefore: 218,
      renoCostBefore: 68000, dailyRevBefore: 8600,
      lostRevBefore: 86000, ratingBefore: 4.3, healthBefore: 82,
      seatsBefore: 64, basisYuan: 68000, baseYuan: 2000,
      subYuan: 2000, totalYuan: 4000,
      day: 999, docNo: 'ZX-20261203-001', basis: '假日子重复单号' },
    { kind: 'care', storeId: '4', storeName: '行无疆·旧店',
      phaseBefore: 'reopened', modeBefore: 'full', closeDaysBefore: 10,
      remainDaysBefore: null, reopenDayBefore: 100,
      renoCostBefore: 60000, dailyRevBefore: 3000,
      lostRevBefore: 30000, ratingBefore: 4.2, healthBefore: 80,
      seatsBefore: 56, basisYuan: 60000, baseYuan: 1500,
      subYuan: 1200, totalYuan: 2700,
      day: 214, docNo: 'ZX-20261203-779', basis: '重开已久还花钱' },
    { kind: 'care', storeId: '3', storeName: '行无疆·北京1店',
      phaseBefore: 'reopened', modeBefore: 'full', closeDaysBefore: 10,
      remainDaysBefore: null, reopenDayBefore: 200,
      renoCostBefore: 76000, dailyRevBefore: 9200,
      lostRevBefore: 99999, ratingBefore: 4.6, healthBefore: 90,
      seatsBefore: 72, basisYuan: 76000, baseYuan: 1500,
      subYuan: 1500, totalYuan: 3000,
      day: 214, docNo: 'ZX-20261203-780', basis: '少卖对不上' },
    { kind: 'care', storeId: '__proto__', storeName: '假店',
      phaseBefore: 'full', modeBefore: 'full', closeDaysBefore: 10,
      remainDaysBefore: 4, reopenDayBefore: 218,
      renoCostBefore: 68000, dailyRevBefore: 8600,
      lostRevBefore: 86000, ratingBefore: 4.3, healthBefore: 82,
      seatsBefore: 64, basisYuan: 68000, baseYuan: 1500,
      subYuan: 1400, totalYuan: 2900,
      day: 214, docNo: 'ZX-20261203-781', basis: '假' },
  );
  saved.stores = { 2: { storeId: '2', lastDay: 214, count: 9 } };
  ev(g, `chain387aRestore(${JSON.stringify(saved)})`);
  const v = J(g, `chain387aView(1)`);
  expect(v.history).toHaveLength(1);
  expect(v.history[0].docNo).toBe('ZX-20261203-001');
  /* 假冷却不算数：客村店照样能办 */
  const r = J(g, `chain387aHelp(2, 'care', true)`);
  expect(r.ok).toBe(true);
  expect(r.totalYuan).toBe(2500);
  /* 旧档传 undefined 清残留，不串档 */
  ev(g, 'chain387aRestore(undefined)');
  expect(hasKey(g)).toBe(false);
  expect(J(g, `chain387aView(1)`).history).toHaveLength(0);
});
