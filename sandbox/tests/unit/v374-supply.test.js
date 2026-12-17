/* twin v3.74 · 哪样食材最容易断供（supply374.js）：仓里每
 * 样食材按能供几天排断供风险，供货家数、准时率、在售菜、
 * 在途单逐条写明为什么，暂缺明说不编；亲手提前备一批货
 * 进仓（两步确认、只走公司现金 food 科目一处出口留单号凭
 * 证、仓量真变、同味隔七天、防与门店采购单和中央仓在途
 * 重复订、拒绝零副作用、不造加成）；回看近一个月对照。
 * 只看不落键、读档清洗防假记录挤占。 */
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

/* 游戏日 214 = 2026年12月3日。青菜仓里 30 份量、日耗 20，
 * 能供 1.5 天排第一；五花肉 120/40 能供 3 天排第二，现款
 * 单价 = 19.25 × 1.02 × (1 − 38 × 0.0008) ≈ ¥19.04，备一
 * 周量 280 份量。鸡蛋日耗暂缺、辣椒（干）在售菜用着仓里
 * 没记这行，两味单列看不清。 */
function fresh() {
  const g = createGameWithNewMods();
  load(g, 'ledger.js'); /* 总账在场时 spend 落 journal，与正式拼版一致 */
  load(g, 'supply374.js');
  ev(g, `
  GAME.state.money.cash = 500000;
  GAME.state.money.journal = [];
  GAME.state.dishes = { menu: ['d1', 'd2', 'd3'], library: [
    { id: 'd1', name: '红烧肉饭', recipe: [
      { inv: '五花肉（冷鲜）', qty: 0.3 }, { inv: '大米（东北）', qty: 0.2 } ] },
    { id: 'd2', name: '肉片青菜', recipe: [
      { inv: '五花肉（冷鲜）', qty: 0.2 }, { inv: '青菜（时令）', qty: 0.15 } ] },
    { id: 'd3', name: '辣子鸡', recipe: [
      { inv: '辣椒（干）', qty: 0.05 } ] }
  ] };
  GAME.state.inventory = { items: [
    ['五花肉（冷鲜）', '120', '40', 3, '偏低'],
    ['青菜（时令）', '30', '20', 1.5, '告急'],
    ['大米（东北）', '500', '30', 16.7, '正常'],
    ['鸡蛋', '100 个', '', null, '']
  ], orders: null, candidates: null };
  GAME.state.kitchen = { suppliers: [
    { id: 'sup-meat', name: '白云肉联食品', cat: '肉类', inv: '五花肉（冷鲜）',
      priceIdx: 1.02, onTime: 99, tier: '主力', alt: '顺德食材供应',
      termsDays: 38, rel: 75, qualityScore: 95 },
    { id: 'sup-veg', name: '江南果菜批发', cat: '蔬菜', inv: '青菜（时令）',
      priceIdx: 0.98, onTime: 92, tier: '主力', alt: '',
      termsDays: 38, rel: 75, qualityScore: 93 },
    { id: 'sup-rice', name: '东北粮油', cat: '粮油', inv: '大米（东北）',
      priceIdx: 1, onTime: 98, tier: '主力', alt: '五常大米直供',
      termsDays: 38, rel: 75, qualityScore: 94 }
  ], supply: { deliveries: [
      { id: 'po1', inv: '青菜（时令）', qty: 10, amount: 45, state: '在途' } ],
    payables: [
      { id: 'pay1', amount: 900, state: '待付', note: '青菜（时令） 200 货款' } ] } };
  dishInvUnitPrice = function (inv) {
    return { '五花肉（冷鲜）': 19.25, '青菜（时令）': 4.5,
      '大米（东北）': 3.2, '鸡蛋': 0.8, '辣椒（干）': 12 }[inv] || 0;
  };`);
  return g;
}
const snap = g => J(g, `({ cash: GAME.state.money.cash,
  journal: GAME.state.money.journal,
  inventory: GAME.state.inventory, kitchen: GAME.state.kitchen,
  dishes: GAME.state.dishes, cross: GAME.state.cross || null })`);
const hasKey = g => ev(g, '!!(GAME.state.cross && GAME.state.cross.supply374)');
function adv(g, n) { ev(g, `gDay += ${n}; GAME.state.time.day = gDay;`); }

test('排行读现账：能供几天越少越靠前，理由逐条写明，暂缺单列不编', () => {
  const g = fresh();
  const before = snap(g);
  const v = J(g, 'supply374View()');
  expect(v.known).toBe(true);
  expect(v.dateTxt).toBe('2026年12月3日');
  expect(v.rows.map(r => r.inv)).toEqual(
    ['青菜（时令）', '五花肉（冷鲜）', '大米（东北）']);
  expect(v.rows[0]).toMatchObject({ rank: 1, coverDays: 1.5,
    levelLabel: '告急', dishes: 1, supName: '江南果菜批发',
    onTime: 92, hasAlt: false, flying: 1, flyingQty: 10,
    payableYuan: 900 });
  expect(v.rows[0].reasons.join('')).toContain('断供就在眼前');
  expect(v.rows[0].reasons.join('')).toContain('只靠这一家、没记备选');
  expect(v.rows[0].reasons.join('')).toContain('送货不算准时');
  expect(v.rows[0].reasons.join('')).toContain('1 单在途');
  expect(v.rows[1]).toMatchObject({ rank: 2, coverDays: 3,
    levelLabel: '偏低', dishes: 2, unitPrice: 19.04, hasAlt: true });
  expect(v.rows[1].reasons.join('')).toContain('在售 2 道菜用它');
  expect(v.unknown.map(r => r.inv).sort()).toEqual(['辣椒（干）', '鸡蛋']);
  expect(v.unknown.find(r => r.inv === '鸡蛋').reasons.join(''))
    .toContain('一天用多少暂缺');
  expect(v.unknown.find(r => r.inv === '辣椒（干）').reasons.join(''))
    .toContain('仓里现有量暂缺');
  expect(v.missing.join('')).toContain('没混进排行');
  expect(v.text).toContain('最容易断供的是青菜（时令）');
  expect(v.selInv).toBe('青菜（时令）');
  const html = ev(g, 'supply374CardHTML()');
  expect(html).toContain('▲ 断供风险排行');
  expect(html).toContain('？ 看不清的几味');
  expect(html).toContain('¥ 提前备一批');
  expect(html).toContain('min-height:44px');
  expect(html).toContain('box-sizing:border-box'); // 零重叠加固
  expect(html).toContain('flex-wrap:wrap');
  expect(html).toContain('overflow-wrap:anywhere');
  expect(html).not.toContain('white-space:nowrap');
  expect(hasKey(g)).toBe(false); // 只看不落键
  expect(snap(g)).toEqual(before);
});

test('提前备一批：两步确认、真扣现金记凭证、仓量真变、回看对照', () => {
  const g = fresh();
  const before = snap(g);
  const ask = J(g, `supply374StockUp('五花肉（冷鲜）', 7)`);
  expect(ask.ok).toBe(false);
  expect(ask.needConfirm).toBe(true);
  expect(ask.qty).toBe(280);
  expect(ask.msg).toContain('不添来客也不添营收');
  expect(hasKey(g)).toBe(false); // 先问一句不落键、不动账
  expect(snap(g)).toEqual(before);

  const r = J(g, `supply374StockUp('五花肉（冷鲜）', 7, true)`);
  expect(r.ok).toBe(true);
  expect(r.docNo).toMatch(/^BH-\d{8}-001$/);
  expect(r.goodsYuan).toBe(Math.round(280 * 19.04));
  expect(r.freightYuan).toBe(Math.round(120 + 280 * 0.08));
  expect(r.coldYuan).toBe(60);
  expect(r.totalYuan).toBe(r.goodsYuan + r.freightYuan + r.coldYuan);
  expect(r.coverBefore).toBe(3);
  expect(r.coverAfter).toBe(10);
  expect(r.basis).toContain('白云肉联食品');
  expect(ev(g, 'GAME.state.money.cash')).toBe(500000 - r.totalYuan);
  const journal = J(g, 'GAME.state.money.journal');
  const hit = journal.find(e => String(e.memo || '').includes(r.docNo));
  expect(hit.acct).toBe('food'); // 与中央厨房采购同账一处出口
  expect(hit.amountC).toBe(-r.totalYuan * 100);
  const row = J(g, `GAME.state.inventory.items[0]`);
  expect(row[1]).toBe('400');
  expect(row[3]).toBe(10);
  expect(row[4]).toBe('正常');
  expect(hasKey(g)).toBe(true);

  const v = J(g, `supply374View('五花肉（冷鲜）')`);
  expect(v.sel.coverDays).toBe(10);
  expect(v.sel.stockCount).toBe(1);
  expect(v.review.recent).toEqual({ count: 1, totalYuan: r.totalYuan });
  expect(v.history[0].text).toContain('备时仓里能供约 3 天');
  expect(v.history[0].text).toContain('眼下能供约 10 天');

  // 同一味料七天内再备：整笔不动；别味不受影响
  const mid = snap(g);
  const again = J(g, `supply374StockUp('五花肉（冷鲜）', 7, true)`);
  expect(again.ok).toBe(false);
  expect(again.msg).toContain('之后再备');
  expect(snap(g)).toEqual(mid);
  const other = J(g, `supply374Act('stockup', { inv: '青菜（时令）', days: 7 })`);
  expect(other.needConfirm).toBe(true);

  // 隔满七天可以再备，单号递增
  adv(g, 7);
  const r2 = J(g, `supply374StockUp('五花肉（冷鲜）', 7, true)`);
  expect(r2.ok).toBe(true);
  expect(r2.docNo).toMatch(/-002$/);
});

test('拒绝零副作用：假料、坏档位、现金不够、在途够、门店刚订过、压仓', () => {
  const g = fresh();
  const before = snap(g);
  expect(J(g, `supply374StockUp('不存在的料', 7, true)`).ok).toBe(false);
  expect(J(g, `supply374StockUp('青菜（时令）', 30, true)`).reason).toBe('days');
  expect(J(g, `supply374StockUp('鸡蛋', 7, true)`).msg).toContain('暂缺');
  expect(snap(g)).toEqual(before);
  expect(hasKey(g)).toBe(false);

  // 中央仓在途已经够这一批：别重复订
  ev(g, `GAME.state.kitchen.supply.deliveries[0].qty = 500;`);
  const flying = J(g, `supply374StockUp('青菜（时令）', 7, true)`);
  expect(flying.ok).toBe(false);
  expect(flying.msg).toContain('别重复订');
  ev(g, `GAME.state.kitchen.supply.deliveries[0].qty = 10;`);

  // 门店三天内刚订过这味料：别两边重复订
  ev(g, `GAME.state.cross = GAME.state.cross || {};
    GAME.state.cross.supply356 = { v: 1, seq: 1, orders: [
      { docNo: 'CG-20261202-001', inv: '青菜（时令）', qty: 140, day: 213 } ] };`);
  const dup = J(g, `supply374StockUp('青菜（时令）', 7, true)`);
  expect(dup.ok).toBe(false);
  expect(dup.msg).toContain('两边重复订');
  ev(g, `delete GAME.state.cross.supply356;`);

  // 现金不够：明说差多少，整笔不动
  ev(g, 'GAME.state.money.cash = 100;');
  const poor = J(g, `supply374StockUp('青菜（时令）', 7, true)`);
  expect(poor.ok).toBe(false);
  expect(poor.msg).toContain('还差');
  expect(ev(g, 'GAME.state.money.cash')).toBe(100);
  ev(g, 'GAME.state.money.cash = 500000;');

  // 仓里已经够供很久：再备压仓容易坏，婉拒
  ev(g, `GAME.state.inventory.items[2][1] = '1500';`);
  const plenty = J(g, `supply374StockUp('大米（东北）', 14, true)`);
  expect(plenty.ok).toBe(false);
  expect(plenty.msg).toContain('压太久容易坏');
  expect(hasKey(g)).toBe(false);
  expect(ev(g, 'GAME.state.money.cash')).toBe(500000);
  expect(J(g, 'GAME.state.money.journal')).toEqual([]);
});

test('账不在场明说暂缺：仓里没账不编排行、备货婉拒零副作用', () => {
  const g = fresh();
  ev(g, `GAME.state.inventory = { items: [], orders: null, candidates: null };
    GAME.state.dishes = null; GAME.state.kitchen = null;`);
  const v = J(g, 'supply374View()');
  expect(v.known).toBe(false);
  expect(v.rows).toEqual([]);
  expect(v.text).toContain('不编排行');
  expect(v.missing.join('')).toContain('暂缺');
  const r = J(g, `supply374StockUp('青菜（时令）', 7, true)`);
  expect(r.ok).toBe(false);
  expect(hasKey(g)).toBe(false);
  expect(ev(g, 'GAME.state.money.cash')).toBe(500000);
  const html = ev(g, 'supply374CardHTML()');
  expect(html).toContain('暂缺');
  expect(html).not.toContain('data-sup374-act="ask:');
});

test('读档清洗：假记录挤不掉真记录、冷却现算、旧档清残留', () => {
  const g = fresh();
  const r = J(g, `supply374StockUp('五花肉（冷鲜）', 7, true)`);
  expect(r.ok).toBe(true);
  // 塞假记录：同单号冒充青菜、金额拆分对不平、未来日子、
  // 原型键、多余格子、单独塞的假冷却日子
  ev(g, `
  var saved = JSON.parse(JSON.stringify(GAME.state.cross.supply374));
  var ship = _sup374Freight(140, '青菜（时令）');
  saved.entries.push({
    id: 'x', docNo: ${JSON.stringify(r.docNo)}, kind: 'stockup',
    inv: '青菜（时令）', supId: 'sup-veg', supName: '江南果菜批发',
    qty: 140, days: 7, unitPrice: 4.28,
    goodsYuan: Math.round(140 * 4.28),
    freightYuan: ship.freightYuan, coldYuan: ship.coldYuan,
    totalYuan: Math.round(140 * 4.28) + ship.freightYuan + ship.coldYuan,
    stockBefore: 30, stockAfter: 170, coverBefore: 1.5, coverAfter: 8.5,
    day: GAME.state.time.day, basis: '假的', bonus: 999 });
  saved.entries.push({ kind: 'stockup', inv: '五花肉（冷鲜）',
    docNo: 'BH-20990101-099', day: 99999, qty: 280, days: 7 });
  saved.entries.push({ kind: 'stockup', inv: '__proto__',
    docNo: 'BH-20261203-100', day: GAME.state.time.day, qty: 280, days: 7 });
  saved.items = { '青菜（时令）': { inv: '青菜（时令）',
    lastDay: GAME.state.time.day, count: 99 } };
  saved.seq = 9999999999;
  supply374Restore(saved);`);
  const st = J(g, 'GAME.state.cross.supply374');
  expect(st.entries).toHaveLength(1);
  expect(st.entries[0].docNo).toBe(r.docNo);
  expect(st.entries[0].inv).toBe('五花肉（冷鲜）');
  expect(st.entries[0].verified).toBe(true);
  expect(st.entries[0].bonus).toBeUndefined();
  expect(st.items['青菜（时令）']).toBeUndefined(); // 假冷却不算数
  expect(st.items['五花肉（冷鲜）'].count).toBe(1);
  // 假冷却堵不了真备货
  expect(J(g, `supply374StockUp('青菜（时令）', 7)`).needConfirm).toBe(true);
  // 旧档没有这一格：清残留不串档
  ev(g, 'supply374Restore(undefined);');
  expect(hasKey(g)).toBe(false);
  expect(J(g, 'supply374View()').history).toEqual([]);
});

test('卡片按钮：选料、先问一句、确认备货都走同一入口', () => {
  const g = fresh();
  ev(g, `
  var btns = [];
  function mkBtn(act) {
    var b = { act: act, fn: null,
      getAttribute: function () { return act; },
      addEventListener: function (evName, fn) { b.fn = fn; } };
    btns.push(b); return b;
  }
  var root = { innerHTML: '',
    querySelectorAll: function () { return btns; } };
  mkBtn('sel:' + encodeURIComponent('五花肉（冷鲜）'));
  supply374Bind(root, function () {});
  btns[0].fn();
  btns = [];
  mkBtn('ask:' + encodeURIComponent('五花肉（冷鲜）') + ':7');
  supply374Bind(root, function () {});
  btns[0].fn();`);
  expect(ev(g, '_sup374SelInv')).toBe('五花肉（冷鲜）');
  expect(ev(g, '_sup374Confirm')).toContain('五花肉（冷鲜）:7');
  expect(ev(g, 'GAME.state.money.cash')).toBe(500000); // 还没确认没动钱
  ev(g, `
  btns = [];
  mkBtn('yes:' + encodeURIComponent('五花肉（冷鲜）') + ':7');
  supply374Bind(root, function () {});
  btns[0].fn();`);
  expect(ev(g, 'GAME.state.money.cash')).toBeLessThan(500000);
  expect(hasKey(g)).toBe(true);
  expect(ev(g, '_sup374Msg')).toContain('提前备了五花肉（冷鲜）');
});

test('v3.77回归：影子库存只加增量、验真绑bizRef、在途按到仓日合并判、单价为零预检', () => {
  const g = fresh();
  // 菜品影子库存与仓量本就对不齐：备280只加280，不覆写成仓量400
  ev(g, `DISH_READY = true;
    GAME.state.dishes.stock = { '五花肉（冷鲜）': { qty: 37.5, unit: '', dailyBase: 40 } };
    dishState = function () { return GAME.state.dishes; };`);
  const r = J(g, `supply374StockUp('五花肉（冷鲜）', 7, true)`);
  expect(r.ok).toBe(true);
  expect(ev(g, `GAME.state.dishes.stock['五花肉（冷鲜）'].qty`)).toBe(317.5);
  expect(J(g, 'GAME.state.inventory.items[0]')[1]).toBe('400');

  // 同单号假记录排在前面也抢不到验真：认领绑bizRef的食材
  ev(g, `
  var saved = JSON.parse(JSON.stringify(GAME.state.cross.supply374));
  var ship = _sup374Freight(280, '青菜（时令）');
  saved.entries.unshift({
    docNo: ${JSON.stringify(r.docNo)}, kind: 'stockup',
    inv: '青菜（时令）', supId: 'sup-veg', supName: '江南果菜批发',
    qty: 280, days: 7, unitPrice: 19.04,
    goodsYuan: Math.round(280 * 19.04),
    freightYuan: ship.freightYuan, coldYuan: ship.coldYuan,
    totalYuan: ${r.totalYuan},
    stockBefore: 30, stockAfter: 310, coverBefore: 1.5, coverAfter: 15.5,
    day: GAME.state.time.day, basis: '假的' });
  supply374Restore(saved);`);
  // 假记录金额全对得平、只差食材对不上bizRef，真记录验真保留
  let st = J(g, 'GAME.state.cross.supply374');
  expect(st.entries).toHaveLength(1);
  expect(st.entries[0].inv).toBe('五花肉（冷鲜）');
  expect(st.entries[0].verified).toBe(true);
  // 流水bizRef被改掉/删掉：只剩摘要不算验真
  ev(g, `GAME.state.money.journal.forEach(function (e) { delete e.bizRef; });
    supply374Restore(JSON.parse(JSON.stringify(GAME.state.cross.supply374)));`);
  st = J(g, 'GAME.state.cross.supply374');
  expect(st.entries[0].verified).toBe(false);

  // 在途到仓太晚不堵这一批；见底前到仓够量才拦重复订
  const g2 = fresh();
  ev(g2, `GAME.state.kitchen.supply.deliveries[0].qty = 500;
    GAME.state.kitchen.supply.deliveries[0].arriveDay = GAME.state.time.day + 20;`);
  let v2 = J(g2, `supply374View('青菜（时令）')`);
  expect(v2.sel.flyingSoonQty).toBe(0);
  expect(v2.sel.flyingWindowQty).toBe(500);
  expect(J(g2, `supply374StockUp('青菜（时令）', 7)`).needConfirm).toBe(true);
  ev(g2, `GAME.state.kitchen.supply.deliveries[0].arriveDay = GAME.state.time.day + 1;`);
  expect(J(g2, `supply374StockUp('青菜（时令）', 7, true)`).msg)
    .toContain('别重复订');
  // 单看仓里与这一批不压仓，合上在途压仓也拦
  ev(g2, `GAME.state.inventory.items[1][1] = '500';
    GAME.state.kitchen.supply.deliveries[0].qty = 100;`);
  v2 = J(g2, `supply374View('青菜（时令）')`);
  expect(v2.steps[0].coverAfter).toBe(32);
  expect(v2.steps[0].coverCombined).toBe(37);
  expect(J(g2, `supply374StockUp('青菜（时令）', 7, true)`).msg)
    .toContain('压太久容易坏');

  // 现款单价算出来不到一分：入口预检拦下，不付钱后被清洗丢记录
  const g3 = fresh();
  ev(g3, `GAME.state.kitchen.suppliers[0].priceIdx = 0.5;
    dishInvUnitPrice = function () { return 0.01; };`);
  const zero = J(g3, `supply374StockUp('五花肉（冷鲜）', 7, true)`);
  expect(zero.ok).toBe(false);
  expect(zero.msg).toContain('不到一分钱');
  expect(ev(g3, 'GAME.state.money.cash')).toBe(500000);
  expect(hasKey(g3)).toBe(false);
});
