/* twin v3.61 全面深查回归：v3.58–v3.60 新模块
 * （inv358 库存损耗 / equip359 设备资产 / personal359
 * 房车 / compliance360 合规风险 / causal360 因果链）
 * 深查修复组。逐条锁住：盘盈造货封顶、报废串料、凭证
 * 截断绕冷却与重复报废、仓里批次剩量双扣、报废量与真
 * 扣量对平、设备原值注入套现、房车估值天文数与台账记
 * 满先扣钱、证照到期日写坏、锁价订量与单价封顶。 */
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

/* 游戏日 214。五花肉仓里 200、日耗 40、保质 3 天临期 80；
 * 面粉不在主要食材前四味里。 */
function freshInv() {
  const g = createGameWithNewMods();
  load(g, 'inv358.js');
  ev(g, `
  GAME.state.stores.list = [
    { id: 1, name: '行无疆·广州1店', city: '广州', kind: '快餐',
      area: 150, seats: 60, status: '营业中', revenue: 9900 } ];
  GAME.state.money.cash = 500000;
  GAME.state.money.journal = [];
  GAME.state.dishes = { menu: ['d1'], library: [
    { id: 'd1', name: '红烧肉饭', recipe: [
      { inv: '五花肉（冷鲜）', qty: 0.5 }, { inv: '大米（东北）', qty: 0.2 },
      { inv: '青菜（时令）', qty: 0.1 }, { inv: '鸡蛋', qty: 0.1 },
      { inv: '面粉（高筋）', qty: 0.05 } ] } ] };
  GAME.state.inventory = { items: [
    ['五花肉（冷鲜）', '200', '40', 5, '正常'],
    ['大米（东北）', '500', '30', 16.7, '正常'],
    ['青菜（时令）', '30', '10', 3, '偏低'],
    ['鸡蛋', '100', '10', 10, '正常'],
    ['面粉（高筋）', '1000', '5', 200, '正常'] ],
    orders: null, candidates: null };
  dishInvUnitPrice = function (inv) {
    return { '五花肉（冷鲜）': 19.25, '大米（东北）': 3.2,
      '青菜（时令）': 4.5, '鸡蛋': 6, '面粉（高筋）': 2 }[inv] || 0;
  };`);
  return g;
}
const floodInvEntries = g => ev(g, `
  for (let i = 0; i < 85; i++) {
    GAME.state.cross.inv358.entries.unshift({
      id: 'x' + i, docNo: 'PD-20261202-' + String(100 + i), kind: 'count',
      storeId: 1, storeName: 'x', inv: '大米（东北）', batchId: '',
      batchTxt: '', bookQty: 1, actualQty: 1, qty: 0, diffQty: 0,
      unitPrice: 1, valueYuan: 0, day: 214, basis: 'x' });
  }
  inv358View(1);`);

test('inv358 盘盈封顶：实盘最多多一天日耗，不能天天盘满仓', () => {
  const g = freshInv();
  /* 青菜账面 30、日耗 10：盘到 1030 是凭空添货，整笔拒绝 */
  const bad = J(g, `inv358Count(1, '青菜（时令）', 1030)`);
  expect(bad.ok).toBe(false);
  expect(bad.reason).toBe('qty');
  expect(ev(g, `GAME.state.inventory.items[2][1]`)).toBe('30');
  expect(ev(g, `!!(GAME.state.cross && GAME.state.cross.inv358)`)).toBe(false);
  /* 多一天日耗以内的盘盈照常办 */
  const ok = J(g, `inv358Count(1, '青菜（时令）', 40)`);
  expect(ok.ok).toBe(true);
  expect(ok.diffQty).toBe(10);
  /* 次日再盘也只能再多一天日耗，不翻倍 */
  ev(g, `GAME.state.time.day = 215; gDay = 215;`);
  expect(J(g, `inv358Count(1, '青菜（时令）', 2060)`).ok).toBe(false);
  expect(J(g, `inv358Count(1, '青菜（时令）', 50)`).ok).toBe(true);
});

test('inv358 报废不串料：不在主要食材前几味的料借不到别的批次', () => {
  const g = freshInv();
  expect(J(g, `inv358View(1).mainInv`).map(x => x.inv))
    .not.toContain('面粉（高筋）');
  const before = ev(g, `JSON.stringify(GAME.state.inventory.items)`);
  const r = J(g, `inv358Scrap(1, '面粉（高筋）', 'pool|1|五花肉（冷鲜）')`);
  expect(r.ok).toBe(false);
  expect(r.reason).toBe('batch');
  expect(ev(g, `JSON.stringify(GAME.state.inventory.items)`)).toBe(before);
  expect(ev(g, `!!(GAME.state.cross && GAME.state.cross.inv358)`)).toBe(false);
});

test('inv358 凭证截断不绕冷却：旧凭证被挤掉同日仍不能重盘', () => {
  const g = freshInv();
  expect(J(g, `inv358Count(1, '五花肉（冷鲜）', 190)`).ok).toBe(true);
  floodInvEntries(g);
  expect(ev(g, `GAME.state.cross.inv358.entries.length`)).toBe(80);
  const again = J(g, `inv358Count(1, '五花肉（冷鲜）', 180)`);
  expect(again.ok).toBe(false);
  expect(again.reason).toBe('counted');
  expect(ev(g, `GAME.state.inventory.items[0][1]`)).toBe('190');
});

test('inv358 采购单批次报废后凭证被挤掉也不能再报废一遍', () => {
  const g = freshInv();
  ev(g, `
  GAME.state.cross.supply356 = { v: 1, seq: 1, engagedDay: 210, locks: {},
    orders: [ { docNo: 'CG-20261129-001', storeId: 1, inv: '五花肉（冷鲜）',
      supName: '白云肉联食品', qty: 100, unitPrice: 18.5,
      day: 208, arriveDay: 210 } ] };`);
  const r = J(g, `inv358Scrap(1, '五花肉（冷鲜）', 'sup|CG-20261129-001')`);
  expect(r.ok).toBe(true);
  expect(r.qty).toBe(100);
  expect(ev(g, `GAME.state.inventory.items[0][1]`)).toBe('100');
  /* 仓里补回货、凭证被新凭证挤掉，这批仍是处置完的 */
  ev(g, `GAME.state.inventory.items[0][1] = '200';`);
  floodInvEntries(g);
  expect(ev(g, `GAME.state.cross.inv358.entries.some(e => e.kind === 'scrap')`))
    .toBe(false);
  const batch = J(g, `inv358View(1).batches[0]`);
  expect(batch.remainQty).toBe(0);
  expect(batch.canScrap).toBe(false);
  expect(J(g, `inv358Scrap(1, '五花肉（冷鲜）', 'sup|CG-20261129-001')`).ok)
    .toBe(false);
  expect(ev(g, `GAME.state.inventory.items[0][1]`)).toBe('200');
});

test('inv358 仓里批次剩量不双扣：报废真扣后剩量就是仓里现有量', () => {
  const g = freshInv();
  const r = J(g, `inv358Scrap(1, '五花肉（冷鲜）', 'pool|1|五花肉（冷鲜）')`);
  expect(r.ok).toBe(true);
  expect(r.qty).toBe(80);
  const batch = J(g, `inv358View(1).batches[0]`);
  expect(batch.qty).toBe(120);
  expect(batch.remainQty).toBe(120);
  expect(batch.atRiskQty).toBe(0);
  expect(batch.canScrap).toBe(false);
});

test('inv358 报废量与真扣量对平：临期量多于仓里现有量只记真扣的', () => {
  const g = freshInv();
  ev(g, `
  GAME.state.inventory.items[0] = ['五花肉（冷鲜）', '30', '40', 1, '告急'];
  GAME.state.cross.supply356 = { v: 1, seq: 1, engagedDay: 210, locks: {},
    orders: [ { docNo: 'CG-20261129-001', storeId: 1, inv: '五花肉（冷鲜）',
      supName: '白云肉联食品', qty: 100, unitPrice: 19,
      day: 208, arriveDay: 210 } ] };`);
  const r = J(g, `inv358Scrap(1, '五花肉（冷鲜）', 'sup|CG-20261129-001')`);
  expect(r.ok).toBe(true);
  expect(r.batchQty).toBe(100);
  expect(r.qty).toBe(30);
  expect(r.deductQty).toBe(30);
  expect(r.valueYuan).toBe(30 * 19);
  expect(r.basis).toContain('不重复记损耗');
  expect(ev(g, `GAME.state.inventory.items[0][1]`)).toBe('0');
  /* 整批已处置，仓里补回货也不能拿这批再报废 */
  ev(g, `GAME.state.inventory.items[0][1] = '200';`);
  expect(J(g, `inv358View(1).batches[0].canScrap`)).toBe(false);
});

test('inv358 坏档清洗：店号对象、远古到货日、天文库存量都收回界内', () => {
  const g = freshInv();
  ev(g, `
  GAME.state.inventory.items[0] = ['五花肉（冷鲜）', '999999999999', '40', 5, '正常'];
  GAME.state.cross.supply356 = { orders: [
    { docNo: 'CG-1', storeId: 1, inv: '五花肉（冷鲜）', supName: 'x',
      qty: 100, unitPrice: 19, arriveDay: -1000000000 } ] };
  inv358Restore({ v: 1, seq: 1, engagedDay: 214, entries: [
    { docNo: 'PD-20261203-001', kind: 'count', storeId: { a: 1 },
      inv: '五花肉（冷鲜）', qty: 1, unitPrice: 1, day: 214 },
    { docNo: 'PD-20261203-002', kind: 'count', storeId: '__proto__',
      inv: '五花肉（冷鲜）', qty: 1, unitPrice: 1, day: 214 } ],
    counts: { '__proto__': 214, '1|五花肉（冷鲜）': 999999 },
    scrapped: { '__proto__': 50 } });`);
  const v = J(g, `inv358View(1)`);
  expect(v.bookQty).toBe(1000000);
  expect(v.batches[0].inTxt).not.toContain('NaN');
  expect(v.batches[0].daysLeft).toBeGreaterThan(-3650);
  expect(ev(g, `GAME.state.cross.inv358.entries.length`)).toBe(0);
  expect(ev(g, `({}).polluted`)).toBeUndefined();
  expect(ev(g, `GAME.state.cross.inv358.counts['1|五花肉（冷鲜）']`)).toBe(214);
});

test('equip359 设备原值注入套现封顶：坏档大原值报废残值有上限', () => {
  const g = createGameWithNewMods();
  load(g, 'ledger.js');
  load(g, 'store-equipsafe-ops.js');
  load(g, 'equip359.js');
  ev(g, `
  GAME.state.stores.list = [
    { id: 1, name: '行无疆·广州1店', city: '广州', kind: '快餐',
      area: 150, seats: 60, status: '营业中', revenue: 9900,
      health: 55, rating: 4.2 } ];
  GAME.state.money.cash = 500000;
  GAME.state.money.journal = [];
  equip359Restore({ v: 1, seq: 0, engagedDay: 214, entries: [], assets: {
    '1|冷藏柜': { storeId: 1, name: '冷藏柜', installDay: -10000,
      originalYuan: 5000000, originalSrc: 'paid', lifeYears: 1,
      status: 'active', boost: 0, boostDay: 0, lastMaintainDay: 0,
      lastRepairDay: 0, lastReplaceDay: 0, scrapDay: 0, gen: 0 },
    x: { storeId: { a: 1 }, name: '灶台', installDay: 0,
      originalYuan: 1000, lifeYears: 8, status: 'active' } } });`);
  const item = J(g, `equip359View(1).items[0]`);
  expect(item.originalYuan).toBe(100000);
  expect(item.scrapRecoveryYuan).toBe(5000);
  expect(item.usedYears).toBeLessThanOrEqual(15);
  expect(ev(g, `Object.keys(GAME.state.cross.equip359.assets)`))
    .toEqual(['1|冷藏柜']);
  const r = J(g, `equip359Scrap(1, '冷藏柜')`);
  expect(r.ok).toBe(true);
  expect(r.recoveryYuan).toBe(5000);
  expect(ev(g, `GAME.state.money.cash`)).toBe(505000);
});

test('personal359 估值天文数封顶、买入日写坏不摆、要价有上限', () => {
  const g = createGameWithNewMods();
  load(g, 'founder/founder.js');
  load(g, 'personal355.js');
  load(g, 'personal359.js');
  ev(g, `
  GAME.state.money.cash = 500000;
  var fl = fdrState(true);
  fl.assets.push({ id: 'car-x', kind: 'car', name: '车X',
    buyDay: 1000000000, buyPriceC: 1e15, valueC: 1e15,
    monthCostC: -500, status: '持有', driftAnnual: -100, rentC: 0 });
  fl.assets.push({ id: 'house-x', kind: 'house', name: '房X',
    buyDay: -5, buyPriceC: -1, valueC: 1e15, monthCostC: 90000,
    status: '持有', driftAnnual: 0, rentC: 0 });
  fl.ledger.push({ day: 214, kind: 'rent', amountC: 1e15, note: 'x' });`);
  const v = J(g, `personal359View()`);
  const car = v.cars.find(c => c.id === 'car-x');
  expect(car.valueYuan).toBe(2000000000);
  expect(car.buyDateTxt).toBe('');
  expect(car.depreciationMonthlyYuan)
    .toBe(Math.round(2000000000 * 0.5 / 12));
  expect(car.serviceQuoteYuan).toBe(8000);
  const house = v.houses.find(h => h.id === 'house-x');
  expect(house.askRentYuan).toBe(5000000);
  expect(house.buyDateTxt).toBe('');
  expect(v.rentInThisMonthYuan).toBe(1000000000);
  expect(ev(g, `GAME.state.money.cash`)).toBe(500000);
});

test('personal359 台账记满整笔拒绝：挂牌不假成功、保养不先扣钱', () => {
  const g = createGameWithNewMods();
  load(g, 'founder/founder.js');
  load(g, 'personal355.js');
  load(g, 'personal359.js');
  ev(g, `
  GAME.state.money.cash = 500000;
  var fl = fdrState(true);
  fl.assets.push({ id: 'house-x', kind: 'house', name: '房X', buyDay: 100,
    buyPriceC: 128000000, valueC: 128000000, monthCostC: 90000,
    status: '持有', driftAnnual: 0, rentC: 0 });
  GAME.state.cross.personal359 = { v: 1, seq: 0, engagedDay: 214,
    listings: {}, services: {}, history: [],
    stats: { listed: 0, unlisted: 0, serviced: 0, serviceCostTotal: 0 } };
  for (let i = 0; i < 128; i++) {
    GAME.state.cross.personal359.listings['fake-' + i] =
      { askRentYuan: 1000, listDay: 200 };
    GAME.state.cross.personal359.services['fake-' + i] =
      { lastDay: 100, costYuan: 600, count: 1 };
  }`);
  const bank0 = ev(g, `_fdrBankC()`);
  const list = J(g, `personal359ListRent('house-x')`);
  expect(list.ok).toBe(false);
  expect(list.reason).toBe('cap');
  expect(ev(g, `!!GAME.state.cross.personal359.listings['house-x']`))
    .toBe(false);
  const svc = J(g, `personal359ServiceCar('seed-car')`);
  expect(svc.ok).toBe(false);
  expect(svc.reason).toBe('cap');
  expect(ev(g, `_fdrBankC()`)).toBe(bank0);
  expect(ev(g, `GAME.state.money.cash`)).toBe(500000);
});

test('compliance360 证照到期日与风险分封顶、超长事项截断', () => {
  const g = createGameWithNewMods();
  load(g, 'ledger.js');
  load(g, 'compliance360.js');
  ev(g, `
  GAME.state.stores.list = [
    { id: 1, name: '行无疆·广州1店', city: '广州', kind: '快餐',
      area: 150, seats: 60, status: '营业中', revenue: 9900,
      health: 55, rating: 4.2 } ];
  GAME.state.money.cash = 500000;
  GAME.state.money.journal = [];
  GAME.state.cross.law = { licenses: [
    { type: 'food', storeId: 1, expiryDay: 1000000000,
      status: '有效', fineDue: 0 } ] };
  equipSafe339View = function () {
    return { risks: [ { key: 'temp', name: '冷藏温度', known: true,
        level: 2, text: 'x'.repeat(100000) } ],
      riskScore: 1e9, riskLevelName: '高', riskKnownCount: 1 };
  };`);
  const v = J(g, `compliance360View(1)`);
  expect(v.licenses[0].expiryTxt).not.toContain('NaN');
  expect(v.licenses[0].daysLeft).toBe(3650);
  expect(v.riskScore).toBe(100);
  expect(v.foodRisks[0].text.length).toBe(300);
  /* 冷却照常：办一回后同日再办拒绝、零副作用 */
  expect(J(g, `compliance360FoodTest(1)`).ok).toBe(true);
  const cash = ev(g, `GAME.state.money.cash`);
  const again = J(g, `compliance360FoodTest(1)`);
  expect(again.ok).toBe(false);
  expect(again.reason).toBe('cooldown');
  expect(ev(g, `GAME.state.money.cash`)).toBe(cash);
});

test('causal360 锁价订量封顶、坏档单价与总价封顶、拒绝不落键', () => {
  const g = createGameWithNewMods();
  load(g, 'ledger.js');
  load(g, 'supply356.js');
  load(g, 'causal360.js');
  ev(g, `
  GAME.state.stores.list = [
    { id: 1, name: '行无疆·广州1店', city: '广州', kind: '快餐',
      area: 150, seats: 60, status: '营业中', revenue: 9900 } ];
  GAME.state.money.cash = 50000000;
  GAME.state.money.journal = [];
  GAME.state.dishes = { menu: ['d1'], library: [
    { id: 'd1', name: '红烧肉饭',
      recipe: [ { inv: '五花肉（冷鲜）', qty: 0.3 } ] } ] };
  GAME.state.inventory = { items: [
    ['五花肉（冷鲜）', '120', '40', 3, '偏低'] ],
    orders: null, candidates: null };
  GAME.state.kitchen = { suppliers: [
    { id: 'sup-meat', name: '白云肉联食品', cat: '肉类',
      inv: '五花肉（冷鲜）', priceIdx: 1.02, onTime: 99, tier: '主力',
      termsDays: 38, rel: 75, qualityScore: 95 } ],
    supply: { deliveries: [], payables: [] } };
  dishInvUnitPrice = function () { return 19.25; };`);
  const huge = J(g,
    `causal360Lock(1, { qty: 1000000000, confirm: true, founderConfirmed: true })`);
  expect(huge.ok).toBe(false);
  expect(huge.reason).toBe('maxqty');
  expect(ev(g, `GAME.state.money.cash`)).toBe(50000000);
  expect(ev(g, `!!(GAME.state.cross && GAME.state.cross.causal360)`))
    .toBe(false);
  expect(J(g, `causal360Lock(1, { qty: 'abc' })`).reason).toBe('qty');
  expect(J(g, `causal360Lock(1, { quoteId: '__proto__' })`).reason)
    .toBe('quote');
  /* 坏档台账单价总价收回界内、店号对象不认 */
  ev(g, `
  causal360Restore({ v: 1, seq: 2, engagedDay: 214, entries: [
    { docNo: 'ZJ-20261203-001', kind: 'lock', storeId: 1,
      storeName: '广州1店', inv: '五花肉（冷鲜）', supName: '白云肉联食品',
      qty: 999999, unitPrice: 1e9, marketPrice: 1e9, prevPrice: 1e9,
      totalYuan: 1e12, day: 214, reviewDay: 999999, basis: 'x' },
    { docNo: 'ZJ-20261203-002', kind: 'lock', storeId: { a: 1 },
      inv: '五花肉（冷鲜）', supName: 'x', qty: 10, unitPrice: 10,
      day: 214, reviewDay: 244, basis: 'x' } ] });`);
  const entries = J(g, `causal360View(1).entries`);
  expect(entries).toHaveLength(1);
  expect(entries[0].qty).toBe(20000);
  expect(entries[0].unitPrice).toBe(10000);
  expect(entries[0].totalYuan).toBe(10000000);
  expect(entries[0].reviewTxt).not.toContain('NaN');
});
