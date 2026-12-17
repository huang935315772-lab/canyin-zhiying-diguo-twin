/* twin v3.86 · 新菜上架怎么传到账上（chain386a.js）：
 * 上架几天→卖了多少→每份挣多少→客人打分→传到门店
 * 与集团账→机会成本→产品研发/店长后厨/客人/老板关
 * 系，只读现账；亲手办上架推一把或后厨备稳（两步确
 * 认、只走公司现金 misc 科目一处出口挂菜编号留单号
 * 凭证、同菜隔三十天、拒绝零副作用、只记台账快照不
 * 改售价与销量、未受影响菜不动）；一个月回看对照。
 * 只看不落键、读档清洗防假记录挤占。 */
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

/* 游戏日 214 = 2026年12月3日。金汤肥牛上架 5 天（刚
 * 上架）、售价 ¥36、食材钱占三成半、日均卖 110 份、
 * 一天营收 ¥3,960、一天毛利 ¥2,574、打分 4.6，上架
 * 推一把 ¥2,200、后厨备稳 ¥1,400；藤椒鸡上架 20 天、
 * 日均 60 份；老招牌上架 90 天不花这笔钱；新汤上架
 * 2 天还没卖出份数、打分暂缺，照一天先备三十份估花
 * 费；无价菜售价暂缺；下架菜不在菜单上。营业店 2 家。 */
function fresh() {
  const g = createGameWithNewMods();
  load(g, 'ledger.js'); /* 总账在场时 spend 落 journal，与正式拼版一致 */
  load(g, 'chain386a.js');
  ev(g, `
  GAME.state.money.cash = 500000;
  GAME.state.money.journal = [];
  GAME.state.time.day = 214; GAME.state.time.min = 12 * 60 + 30;
  GAME.state.stores.list = [
    { id: 1, name: '行无疆·广州1店', city: '广州', status: '营业中',
      revenue: 9000, lastDay: { revenue: 8600, orders: 240, netProfit: 1200 } },
    { id: 2, name: '行无疆·客村店', city: '广州', status: '营业中',
      revenue: 5000, lastDay: { revenue: 4800, orders: 150, netProfit: 500 } },
    { id: 3, name: '行无疆·旧店', city: '北京', status: '停业',
      revenue: 0, lastDay: { revenue: 3000, orders: 90 } }
  ];
  GAME.state.dishes = {
    library: [
      { id: 'dish1', name: '金汤肥牛', cat: '热菜', stage: '新品',
        price: 36, recipe: [], costRate: 0.35, onDay: 209,
        soldToday: 115, soldTotal: 540, rating: 4.6, ratingCnt: 80,
        hist: [{ sold: 100 }, { sold: 120 }, { sold: 110 }] },
      { id: 'dish2', name: '藤椒鸡', cat: '凉菜', stage: '稳定',
        price: 28, recipe: [], costRate: 0.40, onDay: 194,
        soldToday: 60, soldTotal: 1300, rating: 4.2, ratingCnt: 30,
        hist: [] },
      { id: 'dish3', name: '老招牌回锅肉', cat: '热菜', stage: '稳定',
        price: 32, recipe: [], costRate: 0.38, onDay: 124,
        soldToday: 500, soldTotal: 40000, rating: 4.4, ratingCnt: 900,
        hist: [] },
      { id: 'dish4', name: '新汤', cat: '汤品', stage: '新品',
        price: 24, recipe: [], costRate: 0.38, onDay: 212,
        soldToday: 0, soldTotal: 0, rating: 0, ratingCnt: 0,
        hist: [] },
      { id: 'dish5', name: '无价菜', cat: '热菜', stage: '新品',
        price: 0, recipe: [], costRate: 0, onDay: 211,
        soldToday: 10, soldTotal: 30, rating: 0, ratingCnt: 0,
        hist: [] },
      { id: 'dish6', name: '下架菜', cat: '热菜', stage: '已下架',
        price: 30, recipe: [], costRate: 0.35, onDay: 210,
        soldToday: 0, soldTotal: 100, rating: 3.9, ratingCnt: 20,
        hist: [] }
    ],
    menu: ['dish3', 'dish1', 'dish2', 'dish4', 'dish5'],
    menuVer: 7
  };`);
  return g;
}
const snap = g => J(g, `({ cash: GAME.state.money.cash,
  journal: GAME.state.money.journal, stores: GAME.state.stores.list,
  dishes: GAME.state.dishes, cross: GAME.state.cross || null })`);
const hasKey = g => ev(g, '!!(GAME.state.cross && GAME.state.cross.chain386a)');
function adv(g, n) { ev(g, `gDay += ${n}; GAME.state.time.day = gDay;`); }

test('链条读现账：上架销量毛利打分集团账机会成本关系，暂缺不编，只看不落键', () => {
  const g = fresh();
  const before = snap(g);
  const v = J(g, 'chain386aView()');
  expect(v.known).toBe(true);
  expect(v.dateTxt).toBe('2026年12月3日');
  expect(v.group.menuCount).toBe(5);
  expect(v.group.newCount).toBe(4); // 金汤肥牛、藤椒鸡、新汤、无价菜
  expect(v.group.openCount).toBe(2);
  expect(v.rows[0].name).toBe('新汤'); // 上架最新排最前
  expect(v.allRows[v.allRows.length - 1].name).toBe('老招牌回锅肉');
  const sel = J(g, `chain386aView('dish1')`).sel;
  expect(sel).toMatchObject({ dishId: 'dish1', ageDays: 5,
    stageName: '刚上架', price: 36, unitCost: 12.6, unitMargin: 23.4,
    marginRate: 65, avgSold: 110, dayRevYuan: 3960,
    dayMarginYuan: 2574, rating: 4.6, ratingCnt: 80 });
  const v1 = J(g, `chain386aView('dish1')`);
  expect(v1.chain.map(s => s.key)).toEqual(
    ['launch', 'sales', 'margin', 'rating', 'money', 'opportunity', 'people']);
  const chainText = v1.chain.map(s => s.text).join('');
  expect(chainText).toContain('产品研发');
  expect(chainText).toContain('店长');
  expect(chainText).toContain('后厨');
  expect(chainText).toContain('客人');
  expect(chainText).toContain('估算');
  expect(chainText).toContain('2026年11月28日'); // 上架日子年月日
  expect(v1.steps.push).toMatchObject(
    { can: true, baseYuan: 1800, subYuan: 400, totalYuan: 2200 });
  expect(v1.steps.prep).toMatchObject(
    { can: true, baseYuan: 1200, subYuan: 200, totalYuan: 1400 });
  /* 还没卖出份数：打分暂缺不编，花费照一天先备三十份估 */
  const soup = J(g, `chain386aView('dish4')`);
  expect(soup.sel.avgSold).toBe(0);
  expect(soup.sel.rating).toBeNull();
  expect(soup.chain[3].value).toBe('暂缺');
  expect(soup.steps.push).toMatchObject(
    { can: true, baseYuan: 1800, subYuan: 100, totalYuan: 1900 });
  /* 售价暂缺明说，不编 */
  const noPrice = J(g, `chain386aView('dish5')`);
  expect(noPrice.sel.price).toBeNull();
  expect(noPrice.missing.join('')).toContain('暂缺');
  expect(noPrice.steps.push.can).toBe(false);
  /* 只看卡也不落键、不动任何现账（含菜品与门店原格） */
  const html = ev(g, 'chain386aCardHTML()');
  expect(html).toContain('min-height:44px');
  expect(html).toContain('data-ch386a-act');
  expect(html).not.toMatch(/引擎|模型|状态机|出口|系数/);
  expect(hasKey(g)).toBe(false);
  expect(snap(g)).toEqual(before);
});

test('亲手二选一：先问一句、确认真扣公司现金一处留单号，冷却防双计', () => {
  const g = fresh();
  const before = snap(g);
  const ask = J(g, `chain386aHelp('dish1', 'push')`);
  expect(ask.ok).toBe(false);
  expect(ask.needConfirm).toBe(true);
  expect(ask.totalYuan).toBe(2200);
  expect(ask.msg).toContain('什么都还没变');
  expect(hasKey(g)).toBe(false);
  expect(snap(g)).toEqual(before);
  const r = J(g, `chain386aHelp('dish1', 'push', true)`);
  expect(r.ok).toBe(true);
  expect(r.docNo).toBe('ND-20261203-001');
  expect(r.totalYuan).toBe(2200);
  expect(r.ageDaysBefore).toBe(5);
  expect(r.dayMarginBefore).toBe(2574);
  expect(r.dateTxt).toBe('2026年12月3日');
  expect(ev(g, 'GAME.state.money.cash')).toBe(500000 - 2200);
  const journal = J(g, 'GAME.state.money.journal');
  const hit = journal.find(e => String(e.memo || '').includes(r.docNo));
  expect(hit.acct).toBe('misc');
  expect(hit.amountC).toBe(-220000);
  expect(hit.bizRef).toEqual({ type: 'chain386a', id: 'dish1' });
  expect(hit.memo).toContain('上架推一把');
  /* 只记干预：菜品与门店现账一分一毫不动，未选菜不动 */
  expect(J(g, 'GAME.state.dishes')).toEqual(before.dishes);
  expect(J(g, 'GAME.state.stores.list')).toEqual(before.stores);
  /* 同菜冷却：另一件也办不了，钱不动 */
  const again = J(g, `chain386aHelp('dish1', 'prep', true)`);
  expect(again.ok).toBe(false);
  expect(again.msg).toContain('2027年1月2日');
  expect(ev(g, 'GAME.state.money.cash')).toBe(500000 - 2200);
  expect(J(g, 'GAME.state.money.journal')).toHaveLength(journal.length);
  /* 隔三十天可办下一回（上架 35 天仍在一个半月内），走统一动作入口 */
  adv(g, 30);
  const r2 = J(g, `chain386aAct('prep', 'dish1', true)`);
  expect(r2.ok).toBe(true);
  expect(r2.docNo).toBe('ND-20270102-002');
  expect(r2.totalYuan).toBe(1400);
  const hit2 = J(g, 'GAME.state.money.journal')
    .find(e => String(e.memo || '').includes(r2.docNo));
  expect(hit2.amountC).toBe(-140000);
});

test('拒绝零副作用：上架已久、售价暂缺、不在菜单、假菜、假种类、现金不够', () => {
  const g = fresh();
  const before = snap(g);
  for (const code of [
    `chain386aHelp('dish3', 'push', true)`,   // 上架 90 天，白花钱
    `chain386aHelp('dish5', 'prep', true)`,   // 售价暂缺
    `chain386aHelp('dish6', 'push', true)`,   // 不在菜单上
    `chain386aHelp('dish999', 'push', true)`, // 假菜
    `chain386aHelp('dish1', 'launch', true)`, // 假种类（真上架走菜品）
    `chain386aAct('nope', 'dish1', true)`,
  ]) {
    const r = J(g, code);
    expect(r.ok).toBe(false);
  }
  expect(hasKey(g)).toBe(false);
  expect(snap(g)).toEqual(before);
  ev(g, 'GAME.state.money.cash = 100;');
  const poor = J(g, `chain386aHelp('dish1', 'push', true)`);
  expect(poor.ok).toBe(false);
  expect(poor.msg).toContain('还差');
  expect(hasKey(g)).toBe(false);
  expect(ev(g, 'GAME.state.money.journal.length')).toBe(0);
});

test('一个月回看：办时对眼下对照，近一月与再往前一月分开算', () => {
  const g = fresh();
  J(g, `chain386aHelp('dish1', 'push', true)`);
  let v = J(g, `chain386aView('dish1')`);
  expect(v.history).toHaveLength(1);
  expect(v.history[0].due).toBe(false);
  expect(v.history[0].dueTxt).toBe('2027年1月2日');
  expect(v.history[0].text).toContain('还没满一个月');
  expect(v.review.recent).toEqual({ count: 1, totalYuan: 2200 });
  adv(g, 30);
  /* 这道菜真卖起来的情形：销量与打分回升，回看照实摆 */
  ev(g, `var d = GAME.state.dishes.library[0];
    d.stage = '爆款'; d.soldToday = 220; d.rating = 4.8;
    d.hist = [{ sold: 200 }, { sold: 210 }, { sold: 220 }];`);
  v = J(g, `chain386aView('dish1')`);
  expect(v.history[0].due).toBe(true);
  expect(v.history[0].avgSoldBefore).toBe(110);
  expect(v.history[0].avgSoldNow).toBe(210);
  expect(v.history[0].dayMarginBefore).toBe(2574);
  expect(v.history[0].dayMarginNow).toBeGreaterThan(2574);
  expect(v.history[0].text).toContain('已经满一个月');
  expect(v.history[0].text).toContain('不都算到这一笔头上');
  expect(v.review.recent).toEqual({ count: 0, totalYuan: 0 });
  expect(v.review.earlier).toEqual({ count: 1, totalYuan: 2200 });
});

test('读档清洗验真：假记录挤不掉真记录、堵不了真干预，旧档清残留', () => {
  const g = fresh();
  J(g, `chain386aHelp('dish1', 'push', true)`);
  const saved = J(g, 'GAME.state.cross.chain386a');
  /* 塞假记录：无流水凭证的近记录（想堵藤椒鸡）、花费对
   * 不上、日子在往后重复单号、上架已久还花钱、原型键
   * 菜编号 */
  saved.entries.push(
    { kind: 'push', dishId: 'dish2', dishName: '藤椒鸡',
      ageDaysBefore: 20, stageBefore: '稳定', priceBefore: 28,
      unitCostBefore: 11.2, avgSoldBefore: 60, dayRevBefore: 1680,
      dayMarginBefore: 1008, ratingBefore: 4.2, menuCountBefore: 5,
      basisYuan: 1680, baseYuan: 1800, subYuan: 200, totalYuan: 2000,
      day: 214, docNo: 'ND-20261203-777', basis: '假' },
    { kind: 'prep', dishId: 'dish1', dishName: '金汤肥牛',
      ageDaysBefore: 5, stageBefore: '新品', priceBefore: 36,
      unitCostBefore: 12.6, avgSoldBefore: 110, dayRevBefore: 3960,
      dayMarginBefore: 2574, ratingBefore: 4.6, menuCountBefore: 5,
      basisYuan: 3960, baseYuan: 1200, subYuan: 200, totalYuan: 9999,
      day: 214, docNo: 'ND-20261203-778', basis: '假花费' },
    { kind: 'prep', dishId: 'dish1', dishName: '金汤肥牛',
      ageDaysBefore: 5, stageBefore: '新品', priceBefore: 36,
      unitCostBefore: 12.6, avgSoldBefore: 110, dayRevBefore: 3960,
      dayMarginBefore: 2574, ratingBefore: 4.6, menuCountBefore: 5,
      basisYuan: 3960, baseYuan: 1200, subYuan: 200, totalYuan: 1400,
      day: 999, docNo: 'ND-20261203-001', basis: '假日子重复单号' },
    { kind: 'push', dishId: 'dish3', dishName: '老招牌回锅肉',
      ageDaysBefore: 90, stageBefore: '稳定', priceBefore: 32,
      unitCostBefore: 12.16, avgSoldBefore: 500, dayRevBefore: 16000,
      dayMarginBefore: 9920, ratingBefore: 4.4, menuCountBefore: 5,
      basisYuan: 16000, baseYuan: 1800, subYuan: 1600, totalYuan: 3400,
      day: 214, docNo: 'ND-20261203-779', basis: '上架已久还花钱' },
    { kind: 'push', dishId: '__proto__', dishName: '假菜',
      ageDaysBefore: 3, stageBefore: '新品', priceBefore: 30,
      unitCostBefore: 10.5, avgSoldBefore: 50, dayRevBefore: 1500,
      dayMarginBefore: 975, ratingBefore: 4.0, menuCountBefore: 5,
      basisYuan: 1500, baseYuan: 1800, subYuan: 200, totalYuan: 2000,
      day: 214, docNo: 'ND-20261203-780', basis: '假' },
  );
  saved.dishes = { dish2: { dishId: 'dish2', lastDay: 214, count: 9 } };
  ev(g, `chain386aRestore(${JSON.stringify(saved)})`);
  const v = J(g, `chain386aView('dish1')`);
  expect(v.history).toHaveLength(1);
  expect(v.history[0].docNo).toBe('ND-20261203-001');
  /* 假冷却不算数：藤椒鸡照样能办 */
  const r = J(g, `chain386aHelp('dish2', 'push', true)`);
  expect(r.ok).toBe(true);
  expect(r.totalYuan).toBe(2000);
  /* 旧档传 undefined 清残留，不串档 */
  ev(g, 'chain386aRestore(undefined)');
  expect(hasKey(g)).toBe(false);
  expect(J(g, `chain386aView('dish1')`).history).toHaveLength(0);
});
