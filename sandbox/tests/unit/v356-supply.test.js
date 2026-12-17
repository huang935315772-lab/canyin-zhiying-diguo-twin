/* twin v3.56 · 门店采购单（supply356.js）：选店看主要食材
 * 行情涨跌、两三家报价比价、亲手现款下单或签三十天锁价；
 * 真扣公司现金只经 food 科目挂店号一处，凭证记单号依据
 * 拆分，锁价只经本卡下单价兑现不叠改菜品食材钱；拒绝零
 * 副作用，只看不落键、开局零变化。 */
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
 * 今天 ¥19.25（涨一成），锁价后涨到 ¥22；其余料常价。
 * 在售两道菜：五花肉用量最凶排第一，库存账日耗 40 份量，
 * 一周量 280。现供白云肉联价格指数 1.02、账期 38 天，
 * 现款单价 = 19.25 × 1.02 × (1 − 38 × 0.0008) ≈ ¥19.04。 */
function fresh() {
  const g = createGameWithNewMods();
  load(g, 'ledger.js'); /* 总账在场时 spend 落 journal，与正式拼版一致 */
  load(g, 'supply356.js');
  ev(g, `
  GAME.state.stores.list = [
    { id: 1, name: '行无疆·广州1店', city: '广州', zone: '天河', kind: '快餐',
      area: 150, seats: 60, staff: 12, status: '营业中', revenue: 9900, todayCust: 300 },
    { id: 2, name: '行无疆·深圳1店', city: '深圳', zone: '南山', kind: '烘焙',
      area: 80, seats: 24, staff: 6, status: '营业中', revenue: 0, todayCust: 0 }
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
  ], supply: { deliveries: [
      { id: 'po1', inv: '五花肉（冷鲜）', qty: 100, amount: 1900, state: '在途' } ],
    payables: [
      { id: 'pay1', amount: 1900, state: '待付', note: '五花肉（冷鲜） 100 货款' } ] } };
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

test('主要食材读配方排序、行情涨跌明说、报价三家拆运费冷链', () => {
  const g = fresh();
  const v = J(g, `supply356View(1)`);
  expect(v.known).toBe(true);
  expect(v.selInv).toBe('五花肉（冷鲜）');
  expect(v.mainInv[0].price).toBe(19.25);
  expect(v.mainInv[0].prevPrice).toBe(17.5);
  expect(v.mainInv[0].changePct).toBe(10);
  expect(v.mainInv[0].changeTxt).toContain('▲');
  expect(v.mainInv[0].dailyUse).toBe(40);
  expect(v.suggestedQty).toBe(280);
  expect(v.centralNote).toContain('在途');
  expect(v.centralNote).toContain('别和那批重复订');
  expect(v.quotes).toHaveLength(3);
  expect(v.quotes.map(q => q.name)).toContain('白云肉联食品');
  expect(v.quotes.map(q => q.name)).toContain('顺德食材供应');
  const q0 = v.quotes[0];
  expect(q0.unitPrice).toBe(19.04);
  expect(q0.termsDays).toBe(38);
  expect(q0.minQty).toBe(50);
  expect(q0.quality).toBe(95);
  const html = ev(g, `supply356CardHTML(1)`);
  expect(html).toContain('报价对比');
  expect(html).toContain('运费');
  expect(html).toContain('冷链费');
  expect(html).toContain('签三十天锁价');
  expect(html).toContain('min-height:44px');
});

test('只看不落键、开局零变化：看卡比价选店选料都不动账', () => {
  const g = fresh();
  const before = snap(g);
  ev(g, `supply356CardHTML(1); supply356View(2, '青菜（时令）');
    _sup356SelStore = 2; _sup356SelInv = '大米（东北）'; _sup356QtyMult = 2;
    supply356CardHTML()`);
  expect(snap(g)).toEqual(before);
  expect(ev(g, `!!(GAME.state.cross && GAME.state.cross.supply356)`)).toBe(false);
});

test('下单真扣现金记凭证：food 科目挂店号、拆分对平、单号依据齐', () => {
  const g = fresh();
  const r = J(g, `supply356Order(1, '五花肉（冷鲜）', 'sup-meat', { qty: 280 })`);
  expect(r.ok).toBe(true);
  expect(r.goodsYuan).toBe(Math.round(280 * 19.04));
  expect(r.freightYuan).toBe(Math.round(120 + 280 * 0.08));
  expect(r.coldYuan).toBe(60);
  expect(r.totalYuan).toBe(r.goodsYuan + r.freightYuan + r.coldYuan);
  expect(r.docNo).toMatch(/^CG-\d{8}-001$/);
  expect(r.basis).toContain('白云肉联食品');
  expect(r.basis).toContain('现款付清');
  expect(ev(g, `GAME.state.money.cash`)).toBe(500000 - r.totalYuan);
  const journal = J(g, `GAME.state.money.journal`);
  const entry = journal.find(e => e.acct === 'capex');
  expect(entry).toBeTruthy();
  expect(entry.amountC).toBe(-r.totalYuan * 100);
  expect(entry.bizRef).toEqual({ type: 'store', id: 1 });
  const v = J(g, `supply356View(1)`);
  expect(v.orders).toHaveLength(1);
  expect(v.orders[0].docNo).toBe(r.docNo);
  expect(v.cooldownLeft).toBe(3);
});

test('拒绝零副作用：假店、假料、假报价、没到起订、现金不够', () => {
  const g = fresh();
  const before = snap(g);
  expect(J(g, `supply356Order(999, '五花肉（冷鲜）', 'sup-meat', {})`).reason).toBe('store');
  expect(J(g, `supply356Order(1, '不存在的料', 'sup-meat', {})`).reason).toBe('inv');
  expect(J(g, `supply356Order(1, '五花肉（冷鲜）', 'sup-nope', {})`).reason).toBe('quote');
  expect(J(g, `supply356Order(1, '五花肉（冷鲜）', 'sup-meat', { qty: 10 })`).reason).toBe('minqty');
  expect(snap(g)).toEqual(before);
  ev(g, `GAME.state.money.cash = 1000`);
  const poor = snap(g);
  const r = J(g, `supply356Order(1, '五花肉（冷鲜）', 'sup-meat', { qty: 280 })`);
  expect(r.ok).toBe(false);
  expect(r.reason).toBe('cash');
  expect(snap(g)).toEqual(poor);
});

test('大额确认门：没确认不动钱，确认后才下单', () => {
  const g = fresh();
  const before = snap(g);
  const r = J(g, `supply356Order(1, '五花肉（冷鲜）', 'sup-meat', { qty: 2000 })`);
  expect(r.ok).toBe(false);
  expect(r.reason).toBe('confirm');
  expect(r.needConfirm).toBe(true);
  expect(r.cost).toBeGreaterThanOrEqual(20000);
  expect(snap(g)).toEqual(before);
  const ok = J(g, `supply356Order(1, '五花肉（冷鲜）', 'sup-meat',
    { qty: 2000, confirm: true })`);
  expect(ok.ok).toBe(true);
  expect(ev(g, `GAME.state.money.cash`)).toBe(500000 - ok.totalYuan);
});

test('冷却与锁价：三天内不重复订，锁价期内涨价也按锁住的价', () => {
  const g = fresh();
  const r = J(g, `supply356Order(1, '五花肉（冷鲜）', 'sup-meat',
    { qty: 280, lockDays: 30 })`);
  expect(r.ok).toBe(true);
  expect(r.unitPrice).toBe(19.12); // 19.04 × 1.004
  expect(r.lockEndTxt).toContain('年');
  const afterLock = snap(g);
  const again = J(g, `supply356Order(1, '五花肉（冷鲜）', 'sup-meat', { qty: 100 })`);
  expect(again.ok).toBe(false);
  expect(again.reason).toBe('cooldown');
  expect(snap(g)).toEqual(afterLock);
  /* 三天后行情涨到 ¥22，锁价那家仍按 ¥19.12 成交 */
  ev(g, `GAME.state.time.day += 3`);
  const v = J(g, `supply356View(1)`);
  expect(v.lock).toBeTruthy();
  expect(v.lock.unitPrice).toBe(19.12);
  expect(v.lock.expectTxt).toContain('● 锁价中');
  expect(v.lock.expectTxt).toContain('预计少花');
  const r2 = J(g, `supply356Order(1, '五花肉（冷鲜）', 'sup-meat', { qty: 100 })`);
  expect(r2.ok).toBe(true);
  expect(r2.unitPrice).toBe(19.12);
  expect(r2.marketPrice).toBe(22);
  /* 锁价没到期再签新的被拦（先过冷却） */
  ev(g, `GAME.state.time.day += 3`);
  const relock = J(g, `supply356Order(1, '五花肉（冷鲜）', 'alt-sup-meat',
    { qty: 100, lockDays: 30 })`);
  expect(relock.ok).toBe(false);
  expect(relock.reason).toBe('locked');
});

test('菜单读不到明说暂缺不编食材，假店视图不冒充别家', () => {
  const g = fresh();
  ev(g, `delete GAME.state.dishes`);
  const v = J(g, `supply356View(1)`);
  expect(v.known).toBe(false);
  expect(v.mainInv).toHaveLength(0);
  expect(v.missing.join('')).toContain('暂缺');
  const fake = J(g, `supply356View(999)`);
  expect(fake.known).toBe(false);
  expect(fake.store).toBeNull();
  expect(ev(g, `!!(GAME.state.cross && GAME.state.cross.supply356)`)).toBe(false);
});

test('Restore 清洗：原型键、多余格子、假总额、未来锁价都收回界内', () => {
  const g = fresh();
  const dirty = JSON.stringify({
    v: 9, seq: 5, engagedDay: 99999, evil: 'x',
    orders: [
      { id: 'a', docNo: 'CG-20261203-001', storeId: 1, storeName: '行无疆·广州1店',
        inv: '五花肉（冷鲜）', supId: 'sup-meat', supName: '白云肉联食品',
        qty: 100, unitPrice: 19.12, marketPrice: 19.25, goodsYuan: 1912,
        freightYuan: 128, coldYuan: 60, totalYuan: 99999999,
        termsDays: 38, quality: 95, day: 214, arriveDay: 216,
        lockDays: 30, lockEndDay: 244, basis: '依据', hack: true },
      { docNo: 'CG-20261203-001', storeId: 1, inv: '五花肉（冷鲜）',
        supName: '重复单', qty: 10, unitPrice: 1, day: 214 },
      { docNo: '', storeId: 1, inv: 'x', supName: 'y', qty: 10, unitPrice: 1 }
    ],
    locks: JSON.parse('{"__proto__":{"polluted":true},' +
      '"1|五花肉（冷鲜）":{"unitPrice":0.01,"endDay":99999}}'),
  });
  ev(g, `supply356Restore(${dirty})`);
  const st = J(g, `GAME.state.cross.supply356`);
  expect(st.evil).toBeUndefined();
  expect(st.orders).toHaveLength(1);
  expect(st.orders[0].totalYuan).toBe(1912 + 128 + 60);
  expect(st.orders[0].hack).toBeUndefined();
  expect(st.engagedDay).toBeLessThanOrEqual(214);
  const lock = st.locks['1|五花肉（冷鲜）'];
  expect(lock.unitPrice).toBe(19.12); // 按单据重建，不认存档里写的低价
  expect(lock.endDay).toBe(244);
  expect(ev(g, `({}).polluted`)).toBeUndefined();
  expect(ev(g, `Object.getPrototypeOf(GAME.state.cross.supply356.locks)`)).toBeNull();
  /* 旧档传 undefined 清残留，不串档 */
  ev(g, `supply356Restore(undefined)`);
  expect(ev(g, `!!(GAME.state.cross && GAME.state.cross.supply356)`)).toBe(false);
});

test('文案禁词：卡上只写游戏世界的事，日期年月日', () => {
  const g = fresh();
  ev(g, `supply356Order(1, '五花肉（冷鲜）', 'sup-meat',
    { qty: 280, lockDays: 30 })`);
  const html = ev(g, `supply356CardHTML(1)`);
  expect(html).not.toMatch(/引擎|模型|状态机|LLM|工作台皮肤|口径|模块|系数|通道/);
  expect(html).toContain('2026年');
  expect(html).toContain('● 锁价中');
  expect(html).toContain('✓ 下单了');
});
