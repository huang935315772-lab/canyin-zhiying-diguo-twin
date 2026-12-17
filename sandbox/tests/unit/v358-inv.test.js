/* twin v3.58 · 门店库存与损耗（inv358.js）：选店看主要食材
 * 批次、保质期临期预警、先进先出、亲手盘点对账面实盘、
 * 加工损耗率、临期过期批次亲手报废；盘亏报废只记损耗台
 * 账与凭证、不扣现金（食材钱采购时已付、日结已有出口，
 * 防双计），仓里现有量真扣真改；拒绝零副作用，只看不落
 * 键、开局零变化。 */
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

/* 游戏日 214。五花肉仓里 200 份量、日耗 40、保质 3 天，
 * 保质期内卖得完 120，临期量 80；行情价 ¥19.25。 */
function fresh() {
  const g = createGameWithNewMods();
  load(g, 'inv358.js');
  ev(g, `
  GAME.state.stores.list = [
    { id: 1, name: '行无疆·广州1店', city: '广州', kind: '快餐',
      area: 150, seats: 60, staff: 12, status: '营业中', revenue: 9900 },
    { id: 2, name: '行无疆·深圳1店', city: '深圳', kind: '烘焙',
      area: 80, seats: 24, staff: 6, status: '营业中', revenue: 0 }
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
    ['五花肉（冷鲜）', '200', '40', 5, '正常'],
    ['大米（东北）', '500', '30', 16.7, '正常'],
    ['青菜（时令）', '30', '10', 3, '偏低']
  ], orders: null, candidates: null };
  dishInvUnitPrice = function (inv) {
    return { '五花肉（冷鲜）': 19.25, '大米（东北）': 3.2, '青菜（时令）': 4.5 }[inv] || 0;
  };`);
  return g;
}
const snap = g => J(g, `({ cash: GAME.state.money.cash,
  journal: GAME.state.money.journal, inventory: GAME.state.inventory,
  dishes: GAME.state.dishes, cross: GAME.state.cross || null })`);

test('主要食材与批次：临期判定、保质期、加工损耗率、卡面明说只记台账', () => {
  const g = fresh();
  const v = J(g, `inv358View(1)`);
  expect(v.known).toBe(true);
  expect(v.selInv).toBe('五花肉（冷鲜）');
  expect(v.bookQty).toBe(200);
  expect(v.dailyUse).toBe(40);
  expect(v.coverDays).toBe(5);
  expect(v.shelfDays).toBe(3);
  expect(v.shrinkRate).toBe(0.02);
  expect(v.shrinkTxt).toContain('2%');
  expect(v.batches).toHaveLength(1);
  const b = v.batches[0];
  expect(b.src).toBe('pool');
  expect(b.atRiskQty).toBe(80);
  expect(b.status).toBe('near');
  expect(b.statusTxt).toContain('▲');
  expect(b.canScrap).toBe(true);
  expect(b.atRiskValueYuan).toBe(Math.round(80 * 19.25));
  const rice = J(g, `inv358View(1, '大米（东北）')`);
  expect(rice.batches[0].status).toBe('ok');
  expect(rice.batches[0].atRiskQty).toBe(0);
  expect(rice.batches[0].canScrap).toBe(false);
  const html = ev(g, `inv358CardHTML(1)`);
  expect(html).toContain('先进先出');
  expect(html).toContain('只记损耗台账');
  expect(html).toContain('现金一分不动');
  expect(html).toContain('亲手报废');
  expect(html).toContain('亲手盘点');
  expect(html).toContain('min-height:44px');
});

test('只看不落键、开局零变化：看卡选店选料都不动账', () => {
  const g = fresh();
  const before = snap(g);
  ev(g, `inv358CardHTML(1); inv358View(2, '青菜（时令）');
    _inv358SelStore = 2; _inv358SelInv = '大米（东北）'; inv358CardHTML()`);
  expect(snap(g)).toEqual(before);
  expect(ev(g, `!!(GAME.state.cross && GAME.state.cross.inv358)`)).toBe(false);
});

test('先进先出：采购单批次按到货日子排，过期批先出且整批临期', () => {
  const g = fresh();
  ev(g, `
  GAME.state.inventory.items[0] = ['五花肉（冷鲜）', '200', '100', 2, '偏低'];
  GAME.state.cross.supply356 = { v: 1, seq: 2, engagedDay: 210, locks: {}, orders: [
    { docNo: 'CG-20261202-002', storeId: 1, inv: '五花肉（冷鲜）',
      supName: '白云肉联食品', qty: 100, unitPrice: 19.04, day: 211, arriveDay: 213 },
    { docNo: 'CG-20261129-001', storeId: 1, inv: '五花肉（冷鲜）',
      supName: '白云肉联食品', qty: 100, unitPrice: 18.5, day: 208, arriveDay: 210 },
    { docNo: 'CG-20261205-003', storeId: 1, inv: '五花肉（冷鲜）',
      supName: '白云肉联食品', qty: 100, unitPrice: 19.04, day: 214, arriveDay: 216 }
  ] };`);
  const v = J(g, `inv358View(1)`);
  /* 还没到货那单不算仓里批次 */
  expect(v.batches).toHaveLength(2);
  expect(v.batches[0].docNo).toBe('CG-20261129-001');
  expect(v.batches[0].fifoTxt).toContain('先出');
  expect(v.batches[0].status).toBe('expired');
  expect(v.batches[0].statusTxt).toContain('✕');
  expect(v.batches[0].atRiskQty).toBe(100);
  expect(v.batches[1].docNo).toBe('CG-20261202-002');
  expect(v.batches[1].status).toBe('ok');
  expect(v.batches[1].canScrap).toBe(false);
  /* 还新鲜的批次不许报废，零副作用 */
  const before = snap(g);
  const r = J(g, `inv358Scrap(1, '五花肉（冷鲜）', 'sup|CG-20261202-002')`);
  expect(r.ok).toBe(false);
  expect(r.reason).toBe('fresh');
  expect(snap(g)).toEqual(before);
});

test('盘点：账面实盘差异真改账面、盘亏只记台账不扣现金', () => {
  const g = fresh();
  const r = J(g, `inv358Count(1, '五花肉（冷鲜）', 185)`);
  expect(r.ok).toBe(true);
  expect(r.bookQty).toBe(200);
  expect(r.actualQty).toBe(185);
  expect(r.diffQty).toBe(-15);
  expect(r.lossQty).toBe(15);
  expect(r.valueYuan).toBe(Math.round(15 * 19.25));
  expect(r.docNo).toMatch(/^PD-\d{8}-001$/);
  expect(r.basis).toContain('只记损耗台账');
  expect(ev(g, `GAME.state.money.cash`)).toBe(500000);
  expect(J(g, `GAME.state.money.journal`)).toEqual([]);
  expect(J(g, `inv358View(1)`).bookQty).toBe(185);
  expect(J(g, `inv358View(1)`).lastCount.diffQty).toBe(-15);
  /* 今天已经盘过，再盘拒绝零副作用 */
  const before = snap(g);
  const again = J(g, `inv358Count(1, '五花肉（冷鲜）', 180)`);
  expect(again.ok).toBe(false);
  expect(again.reason).toBe('counted');
  expect(snap(g)).toEqual(before);
});

test('报废临期批：仓里真扣、只记凭证不扣现金、重复报废拒绝零副作用', () => {
  const g = fresh();
  const v = J(g, `inv358View(1)`);
  const batchId = v.batches[0].id;
  const r = J(g, `inv358Scrap(1, '五花肉（冷鲜）', ${JSON.stringify(batchId)})`);
  expect(r.ok).toBe(true);
  expect(r.qty).toBe(80);
  expect(r.deductQty).toBe(80);
  expect(r.valueYuan).toBe(Math.round(80 * 19.25));
  expect(r.docNo).toMatch(/^BS-\d{8}-001$/);
  expect(r.basis).toContain('现金一分不动');
  expect(ev(g, `GAME.state.money.cash`)).toBe(500000);
  expect(J(g, `GAME.state.money.journal`)).toEqual([]);
  const after = J(g, `inv358View(1)`);
  expect(after.bookQty).toBe(120);
  expect(after.batches[0].atRiskQty).toBe(0);
  expect(after.batches[0].canScrap).toBe(false);
  expect(after.lossQty).toBe(80);
  expect(after.entries[0].kind).toBe('scrap');
  const before = snap(g);
  const again = J(g, `inv358Scrap(1, '五花肉（冷鲜）', ${JSON.stringify(batchId)})`);
  expect(again.ok).toBe(false);
  expect(snap(g)).toEqual(before);
});

test('拒绝零副作用：假店、假料、假批次、实盘负数与离谱数', () => {
  const g = fresh();
  const before = snap(g);
  expect(J(g, `inv358Count(999, '五花肉（冷鲜）', 100)`).reason).toBe('store');
  expect(J(g, `inv358Scrap(999, '五花肉（冷鲜）', 'pool|999|五花肉（冷鲜）')`).reason).toBe('store');
  expect(J(g, `inv358Count(1, '松露', 10)`).reason).toBe('inv');
  expect(J(g, `inv358Scrap(1, '五花肉（冷鲜）', 'sup|CG-00000000-999')`).reason).toBe('batch');
  expect(J(g, `inv358Scrap(1, '五花肉（冷鲜）', '__proto__')`).reason).toBe('batch');
  expect(J(g, `inv358Count(1, '五花肉（冷鲜）', -5)`).reason).toBe('qty');
  expect(J(g, `inv358Count(1, '五花肉（冷鲜）', 99999)`).reason).toBe('qty');
  expect(snap(g)).toEqual(before);
  expect(ev(g, `!!(GAME.state.cross && GAME.state.cross.inv358)`)).toBe(false);
});

test('读不到明说暂缺不编：菜单缺、库存账缺、保质期缺不许报废', () => {
  const g = fresh();
  ev(g, `GAME.state.dishes = null;`);
  const v1 = J(g, `inv358View(1)`);
  expect(v1.known).toBe(false);
  expect(v1.missing.join('')).toContain('暂缺');
  const g2 = fresh();
  ev(g2, `
  GAME.state.dishes.library[0].recipe.push({ inv: '松露', qty: 0.5 });
  GAME.state.inventory.items.push(['松露', '50', '5', 10, '正常']);`);
  const v2 = J(g2, `inv358View(1, '松露')`);
  expect(v2.shelfDays).toBe(null);
  expect(v2.missing.join('')).toContain('保质多少天暂缺');
  expect(v2.batches[0].status).toBe('unknown');
  const before = snap(g2);
  const r = J(g2, `inv358Scrap(1, '松露', ${JSON.stringify(v2.batches[0].id)})`);
  expect(r.ok).toBe(false);
  expect(r.reason).toBe('shelf');
  expect(snap(g2)).toEqual(before);
});

test('读档清洗：白名单、原型键丢弃、货值重算、旧档清残留', () => {
  const g = fresh();
  ev(g, `inv358Count(1, '五花肉（冷鲜）', 190);`);
  expect(ev(g, `!!GAME.state.cross.inv358`)).toBe(true);
  ev(g, `inv358Restore({
    v: 9, seq: 5, engagedDay: 99999, evil: 'x',
    entries: [
      { docNo: 'BS-20261203-005', kind: 'scrap', storeId: 1,
        storeName: '行无疆·广州1店', inv: '五花肉（冷鲜）',
        batchId: 'pool|1|五花肉（冷鲜）', qty: 10, diffQty: -10,
        unitPrice: 20, valueYuan: 999999, day: 99999, basis: '报废',
        __proto__: { polluted: 1 }, extra: 'drop' },
      { docNo: 'BS-20261203-006', kind: 'scrap', storeId: '__proto__',
        inv: '五花肉（冷鲜）', qty: 10, unitPrice: 20, day: 214 },
      { docNo: 'XX-1', kind: 'hack', storeId: 1, inv: '五花肉（冷鲜）',
        qty: 10, unitPrice: 20, day: 214 }
    ] });`);
  const st = J(g, `GAME.state.cross.inv358`);
  expect(st.v).toBe(1);
  expect(st.evil).toBeUndefined();
  expect(st.entries).toHaveLength(1);
  expect(st.entries[0].valueYuan).toBe(200);
  expect(st.entries[0].extra).toBeUndefined();
  expect(st.entries[0].day).toBeLessThanOrEqual(214);
  expect(ev(g, `({}).polluted`)).toBeUndefined();
  /* 旧档没有这一格：清残留不串档 */
  ev(g, `inv358Restore(undefined);`);
  expect(ev(g, `!!(GAME.state.cross && GAME.state.cross.inv358)`)).toBe(false);
});

test('回归：共用仓换店同日不能再盘，影子库存只照增减走', () => {
  const g = fresh();
  ev(g, `GAME.state.__dish = { stock: { '五花肉（冷鲜）': { qty: 55 } } };
    DISH_READY = true;
    dishState = function () { return GAME.state.__dish; };`);
  const r = J(g, `inv358Count(1, '五花肉（冷鲜）', 185)`);
  expect(r.ok).toBe(true);
  /* 菜品那边同步的那份只减盘亏的 15，不被库存账覆写 */
  expect(ev(g, `GAME.state.__dish.stock['五花肉（冷鲜）'].qty`)).toBe(40);
  const before = snap(g);
  const again = J(g, `inv358Count(2, '五花肉（冷鲜）', 185)`);
  expect(again.ok).toBe(false);
  expect(again.reason).toBe('counted');
  expect(snap(g)).toEqual(before);
});

test('回归：过期批不占先进先出的队，假凭证报废不了真批次', () => {
  const g = fresh();
  ev(g, `GAME.state.cross.supply356 = { v: 1, seq: 2,
    engagedDay: 210, locks: {}, orders: [
    { docNo: 'CG-20261129-001', storeId: 1, inv: '五花肉（冷鲜）',
      supName: '白云肉联食品', qty: 100, unitPrice: 18.5,
      day: 208, arriveDay: 210 },
    { docNo: 'CG-20261202-002', storeId: 1, inv: '五花肉（冷鲜）',
      supName: '白云肉联食品', qty: 100, unitPrice: 19.04,
      day: 211, arriveDay: 213 } ] };`);
  let v = J(g, `inv358View(1, '五花肉（冷鲜）')`);
  const near = v.batches.find(b => b.id === 'sup|CG-20261202-002');
  expect(near.atRiskQty).toBe(40); /* 不被过期批顶到整批 */
  /* 单塞一条假报废凭证、小账是空的：报废不了过期批 */
  ev(g, `inv358Restore(${JSON.stringify({
    v: 1, seq: 1, engagedDay: 214, counts: {}, scrapped: {},
    entries: [{ docNo: 'BS-20261203-001', kind: 'scrap', storeId: 1,
      storeName: '行无疆·广州1店', inv: '五花肉（冷鲜）',
      batchId: 'sup|CG-20261129-001', batchTxt: '', bookQty: 200,
      actualQty: 100, qty: 100, diffQty: -100, unitPrice: 18.5,
      valueYuan: 1850, day: 214, basis: '' }] })})`);
  v = J(g, `inv358View(1, '五花肉（冷鲜）')`);
  const expired = v.batches.find(b => b.id === 'sup|CG-20261129-001');
  expect(expired.status).toBe('expired');
  expect(expired.remainQty).toBe(100);
  expect(expired.canScrap).toBe(true);
});
