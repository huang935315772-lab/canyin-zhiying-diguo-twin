/* twin v3.60 · 这件事怎么传到店里（causal360.js）：食材
 * 行情涨跌一步步传到报价、这家店、下一张采购单货款，
 * 只读 supply356 现账拆解不另造系数不双计；老板亲手提
 * 前锁价经采购单现有出口真下单，台账记干预与回看日子，
 * 结果只对照不另结钱；拒绝零副作用，只看不落键。 */
import { test, expect } from 'vitest';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ev } from './harness.js';
import { createGameWithNewMods } from './newmods-harness.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const load = (g, f) => runInContext(fs.readFileSync(path.join(SB, f), 'utf8'), g, { filename: f });
function J(g, code) { return JSON.parse(ev(g, `JSON.stringify(${code})`)); }

/* 游戏日 214 = 2026年12月3日。五花肉行情七天前 ¥17.50、
 * 今天 ¥19.25（涨一成），三天后涨到 ¥22；1店日营收
 * ¥9,900、在售两道菜用五花肉、日耗 40 份量、一周量
 * 280。现供白云肉联现款单价 ¥19.04、锁价 ¥19.12。 */
function fresh(withSupply = true) {
  const g = createGameWithNewMods();
  load(g, 'ledger.js'); /* 总账在场时 spend 落 journal，与正式拼版一致 */
  if (withSupply) load(g, 'supply356.js');
  load(g, 'causal360.js');
  ev(g, `
  GAME.state.stores.list = [
    { id: 1, name: '行无疆·广州1店', city: '广州', zone: '天河', kind: '快餐',
      area: 150, seats: 60, staff: 12, status: '营业中', revenue: 9900, todayCust: 300 },
    { id: 2, name: '行无疆·深圳1店', city: '深圳', zone: '南山', kind: '烘焙',
      area: 80, seats: 24, staff: 6, status: '营业中', revenue: 4200, todayCust: 120 }
  ];
  GAME.state.money.cash = 500000;
  GAME.state.money.journal = [];
  GAME.state.dishes = { menu: ['d1', 'd2'], library: [
    { id: 'd1', name: '红烧肉饭', recipe: [
      { inv: '五花肉（冷鲜）', qty: 0.3 }, { inv: '大米（东北）', qty: 0.2 } ] },
    { id: 'd2', name: '肉片青菜', recipe: [
      { inv: '五花肉（冷鲜）', qty: 0.2 }, { inv: '青菜（时令）', qty: 0.15 } ] }
  ] };
  GAME.state.inventory = { items: [
    ['五花肉（冷鲜）', '120', '40', 3, '偏低'],
    ['大米（东北）', '500', '30', 16.7, '正常']
  ], orders: null, candidates: null };
  GAME.state.kitchen = { suppliers: [
    { id: 'sup-meat', name: '白云肉联食品', cat: '肉类', inv: '五花肉（冷鲜）',
      priceIdx: 1.02, onTime: 99, tier: '主力', alt: '顺德食材供应',
      termsDays: 38, rel: 75, qualityScore: 95 },
    { id: 'sup-veg', name: '江南果菜批发', cat: '蔬菜', inv: '青菜（时令）',
      priceIdx: 0.98, onTime: 97, tier: '主力', alt: '江南果菜',
      termsDays: 38, rel: 75, qualityScore: 93 }
  ], supply: { deliveries: [], payables: [] } };
  dishInvUnitPrice = function (inv, day) {
    var d = (day == null ? GAME.state.time.day : day);
    if (inv === '五花肉（冷鲜）') return d < 214 ? 17.5 : (d < 217 ? 19.25 : 22);
    return { '大米（东北）': 3.2, '青菜（时令）': 4.5 }[inv] || 0;
  };`);
  return g;
}
const snap = g => J(g, `({ cash: GAME.state.money.cash,
  journal: GAME.state.money.journal, stores: GAME.state.stores.list,
  kitchen: GAME.state.kitchen, dishes: GAME.state.dishes,
  cross: GAME.state.cross || null })`);

test('一条链摆清：源头行情→报价→这家店→哪笔账→插手处，钱只拆不扣', () => {
  const g = fresh();
  const v = J(g, `causal360View(1)`);
  expect(v.known).toBe(true);
  expect(v.selInv).toBe('五花肉（冷鲜）');
  expect(v.chain.map(c => c.step)).toEqual(
    ['源头', '传到报价', '传到这家店', '落到哪笔账', '你能插手']);
  expect(v.chain[0].levelTxt).toContain('▲');
  expect(v.chain[0].text).toContain('2026年11月26日');
  expect(v.chain[0].text).toContain('¥17.50');
  expect(v.chain[0].text).toContain('¥19.25');
  expect(v.chain[0].text).toContain('涨了 10%');
  expect(v.chain[2].text).toContain('行无疆·广州1店在售 2 道菜');
  expect(v.chain[2].text).toContain('一天约用 40 份量');
  /* 价差 ¥1.75 × 一周量 280 = 多花 ¥490；× 日耗 40 = 一天 ¥70，
   * 占日营收 ¥9,900 约 0.7%——全是现账数字加减乘除 */
  expect(v.impact.perUnitYuan).toBe(1.75);
  expect(v.impact.weekYuan).toBe(490);
  expect(v.impact.dailyYuan).toBe(70);
  expect(v.impact.revenueYuan).toBe(9900);
  expect(v.impact.revenueSharePct).toBe(0.7);
  expect(v.impact.text).toContain('多花 ¥490');
  expect(v.impact.text).toContain('还没下单就没扣钱');
  expect(v.cheapest).toBeTruthy();
  const quotes = J(g, `supply356View(1).quotes`);
  expect(v.cheapest.lockUnitPrice).toBe(
    Math.min(...quotes.map(q => q.lockUnitPrice)));
  expect(v.canLock).toBe(true);
  expect(v.text).toContain('多花 ¥490');
  const html = ev(g, `causal360CardHTML(1)`);
  expect(html).toContain('怎么传到店里');
  expect(html).toContain('亲手提前锁价');
  expect(html).toContain('min-height:44px');
  expect(html).toContain('rgba(16,37,30,.96)'); /* 深玻璃 */
  expect(html).toContain('#fbf6ea'); /* 暖象牙 */
  expect(html).toContain('#b08d3e'); /* 黄铜金 */
  for (const bad of ['引擎', '事件队列', '状态机', '模型', 'LLM']) {
    expect(html).not.toContain(bad);
  }
  expect(ev(g, `typeof causal360Mount`)).toBe('function');
  expect(ev(g, `typeof causal360Bind`)).toBe('function');
});

test('只看不落键、开局零变化：看卡选店选料都不动账', () => {
  const g = fresh();
  const before = snap(g);
  ev(g, `causal360CardHTML(1); causal360View(2);
    causal360View(1, '大米（东北）');
    _causal360SelStore = 2; _causal360SelInv = '大米（东北）';
    _causal360QtyMult = 2; causal360CardHTML()`);
  expect(snap(g)).toEqual(before);
  expect(ev(g, `!!(GAME.state.cross && GAME.state.cross.causal360)`)).toBe(false);
  expect(ev(g, `!!(GAME.state.cross && GAME.state.cross.supply356)`)).toBe(false);
});

test('亲手提前锁价：经采购单真下单扣钱、台账记干预与回看日、结果只对照', () => {
  const g = fresh();
  const r = J(g, `causal360Lock(1, {})`);
  expect(r.ok).toBe(true);
  expect(r.docNo).toMatch(/^ZJ-\d{8}-001$/);
  expect(r.orderDocNo).toMatch(/^CG-\d{8}-001$/);
  expect(r.qty).toBe(280);
  expect(r.prevPrice).toBe(17.5);
  expect(r.marketPrice).toBe(19.25);
  expect(r.changePct).toBe(10);
  expect(r.reviewDay).toBe(214 + 30);
  expect(r.reviewTxt).toBe('2027年1月2日');
  expect(r.basis).toContain('多花 ¥490');
  expect(r.basis).toContain('老板亲手提前锁价');
  /* 钱只在采购单那一笔出，挂这家店号 */
  expect(ev(g, `GAME.state.money.cash`)).toBe(500000 - r.totalYuan);
  const journal = J(g, `GAME.state.money.journal`);
  const entry = journal.find(e => e.memo && e.memo.includes(r.orderDocNo));
  expect(entry.amountC).toBe(-r.totalYuan * 100);
  expect(entry.bizRef).toEqual({ type: 'store', id: 1 });
  /* 锁价真在采购单账上生效，本卡台账记了这一笔 */
  expect(J(g, `supply356View(1).lock`).unitPrice).toBe(r.unitPrice);
  const v = J(g, `causal360View(1)`);
  expect(v.entries).toHaveLength(1);
  expect(v.entries[0].docNo).toBe(r.docNo);
  expect(v.entries[0].dateTxt).toBe('2026年12月3日');
  expect(v.canLock).toBe(false);
  expect(v.whyNot).toContain('已经跟');
  /* 三天后行情涨到 ¥22：回看只对照省多少，不另结钱 */
  ev(g, `GAME.state.time.day = 217;`);
  const cashBefore = ev(g, `GAME.state.money.cash`);
  const v2 = J(g, `causal360View(1)`);
  const diff = Math.round((22 - r.unitPrice) * 100) / 100;
  expect(v2.entries[0].diffYuan).toBe(Math.round(diff * 280));
  expect(v2.entries[0].outcomeTxt).toContain('还在锁价期里');
  expect(v2.entries[0].outcomeTxt).toContain('不另结一笔钱');
  expect(ev(g, `GAME.state.money.cash`)).toBe(cashBefore);
  const html = ev(g, `causal360CardHTML(1)`);
  expect(html).toContain('这家店插过手的事');
  expect(html).toContain(r.docNo);
});

test('已经锁着再锁拒绝零副作用；指定报价与两周量照办', () => {
  const g = fresh();
  const r = J(g, `causal360Lock(1, { quoteId: 'sup-meat', qty: 560 })`);
  expect(r.ok).toBe(true);
  expect(r.supName).toBe('白云肉联食品');
  expect(r.qty).toBe(560);
  expect(r.unitPrice).toBe(19.12);
  const before = snap(g);
  const again = J(g, `causal360Lock(1, {})`);
  expect(again.ok).toBe(false);
  expect(again.reason).toBe('locked');
  expect(snap(g)).toEqual(before);
});

test('大额没确认不动、确认后办成：拒绝不落本卡台账', () => {
  const g = fresh();
  const before = snap(g);
  const no = J(g, `causal360Lock(1, { qty: 2000 })`);
  expect(no.ok).toBe(false);
  expect(no.reason).toBe('confirm');
  expect(no.needConfirm).toBe(true);
  expect(snap(g)).toEqual(before);
  expect(ev(g, `!!(GAME.state.cross && GAME.state.cross.causal360)`)).toBe(false);
  const r = J(g, `causal360Lock(1, { qty: 2000, confirm: true,
    founderConfirmed: true })`);
  expect(r.ok).toBe(true);
  expect(ev(g, `GAME.state.money.cash`)).toBe(500000 - r.totalYuan);
});

test('拒绝零副作用：假店、假料、假报价、订量不正、现金不够', () => {
  const g = fresh();
  const before = snap(g);
  expect(J(g, `causal360Lock(999, {})`).reason).toBe('store');
  expect(J(g, `causal360Lock('__proto__', {})`).reason).toBe('store');
  expect(J(g, `causal360Lock(1, { inv: '不存在的料' })`).reason).toBe('inv');
  expect(J(g, `causal360Lock(1, { quoteId: 'sup-nope' })`).reason).toBe('quote');
  expect(J(g, `causal360Lock(1, { qty: -5 })`).reason).toBe('qty');
  expect(snap(g)).toEqual(before);
  ev(g, `GAME.state.money.cash = 100;`);
  const poor = snap(g);
  expect(J(g, `causal360Lock(1, {})`).reason).toBe('cash');
  expect(snap(g)).toEqual(poor);
  expect(ev(g, `!!(GAME.state.cross && GAME.state.cross.causal360)`)).toBe(false);
  expect(ev(g, `!!(GAME.state.cross && GAME.state.cross.supply356)`)).toBe(false);
});

test('读不到明说暂缺不编：采购单账不在场、菜单对不上都不干预', () => {
  const g = fresh(false);
  const v = J(g, `causal360View(1)`);
  expect(v.known).toBe(false);
  expect(v.chain).toEqual([]);
  expect(v.missing.join('')).toContain('暂缺');
  const before = snap(g);
  expect(J(g, `causal360Lock(1, {})`).reason).toBe('missing');
  expect(snap(g)).toEqual(before);
  const g2 = fresh();
  ev(g2, `GAME.state.dishes = { menu: [], library: [] };`);
  const v2 = J(g2, `causal360View(1)`);
  expect(v2.known).toBe(false);
  expect(v2.missing.join('')).toContain('暂缺');
  expect(J(g2, `causal360Lock(1, {})`).ok).toBe(false);
  expect(ev(g2, `!!(GAME.state.cross && GAME.state.cross.causal360)`)).toBe(false);
});

test('行情跌了照实说少花：方向带字带形不只靠颜色', () => {
  const g = fresh();
  ev(g, `dishInvUnitPrice = function (inv, day) {
    var d = (day == null ? GAME.state.time.day : day);
    if (inv === '五花肉（冷鲜）') return d < 214 ? 17.5 : 15.75;
    return { '大米（东北）': 3.2, '青菜（时令）': 4.5 }[inv] || 0;
  };`);
  const v = J(g, `causal360View(1)`);
  expect(v.chain[0].levelTxt).toContain('▼');
  expect(v.impact.perUnitYuan).toBe(-1.75);
  expect(v.impact.weekYuan).toBe(-490);
  expect(v.impact.text).toContain('少花 ¥490');
  expect(v.text).toContain('少花 ¥490');
});

test('读档清洗：白名单、原型键丢弃、未来日子收回、旧档清残留', () => {
  const g = fresh();
  ev(g, `causal360Lock(1, {});`);
  expect(ev(g, `!!GAME.state.cross.causal360`)).toBe(true);
  ev(g, `causal360Restore({
    v: 9, seq: 5, engagedDay: 99999, evil: 'x',
    entries: [
      { docNo: 'ZJ-20261203-005', kind: 'lock', storeId: 1,
        storeName: '行无疆·广州1店', inv: '五花肉（冷鲜）',
        supId: 'sup-meat', supName: '白云肉联食品', qty: 280,
        unitPrice: 19.12, marketPrice: 19.25, prevPrice: 17.5,
        changePct: 10, orderDocNo: 'CG-20261203-001',
        totalYuan: 5450, day: 99999, reviewDay: 99999,
        basis: '提前锁价', extra: 'drop' },
      { docNo: 'ZJ-20261203-006', kind: 'hack', storeId: 1,
        inv: '五花肉（冷鲜）', supName: 'x', qty: 1, unitPrice: 1, day: 214 },
      { docNo: 'XX-1', kind: 'lock', storeId: '__proto__',
        inv: '五花肉（冷鲜）', supName: 'x', qty: 1, unitPrice: 1, day: 214 }
    ] });`);
  const st = J(g, `GAME.state.cross.causal360`);
  expect(st.v).toBe(1);
  expect(st.evil).toBeUndefined();
  expect(st.entries).toHaveLength(1);
  expect(st.entries[0].extra).toBeUndefined();
  expect(st.entries[0].day).toBeLessThanOrEqual(214);
  expect(st.entries[0].reviewDay)
    .toBeLessThanOrEqual(st.entries[0].day + 30);
  expect(ev(g, `({}).polluted`)).toBeUndefined();
  ev(g, `causal360Restore(undefined);`);
  expect(ev(g, `!!(GAME.state.cross && GAME.state.cross.causal360)`)).toBe(false);
});
