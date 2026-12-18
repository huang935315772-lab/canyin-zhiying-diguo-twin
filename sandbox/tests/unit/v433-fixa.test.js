/* twin v4.33 修复组A（逻辑）：
 * F1 双计排除表三条正则全部 chain 文件补齐近几版词；
 * F2 ui430/431/432 补回 ui427Hidden、删重复 ui431Hidden；
 * F3 orderbook432 交叉盘/参考价暂缺付前拦截明说；
 * F4 K线 basis 明说开收照撮合先后非时分、不含自己成交；
 * F5 dualview430 流水截断 incomplete 明说、有档案/全国
 *    门店标签分开；kitchen431 瓶颈口径明说只能看全店
 *    单量人手。 */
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
const read = f => fs.readFileSync(path.join(SB, f), 'utf8');

const NEW_WORDS = ['冷藏展示柜', '展示柜', '绞肉机', '肉馅机',
  '搅拌机', '拌馅机', '高峰加派', '工位疏通', '挂单试探',
  '请做市商报价', '咖啡机', '和面机', '压面机',
  '商圈价格应对', '新店选址复核', '集中锁价', '冷链巡检',
  '境外律师架构评估', 'VIE协议合规审查'];

test('F1：全部 chain 文件双计排除表每条长正则都含近几版词', () => {
  const files = fs.readdirSync(SB).filter(f => /^chain.*\.js$/.test(f));
  expect(files.length).toBeGreaterThan(40);
  const bad = [];
  let linesChecked = 0;
  files.forEach(f => {
    read(f).split('\n').forEach((line, i) => {
      if ((line.match(/\|/g) || []).length <= 20) return;
      if (!line.includes('.test(memo)') && !line.includes('memo.search(')) return;
      linesChecked++;
      NEW_WORDS.forEach(w => {
        if (!line.includes(w)) bad.push(`${f}:${i + 1} 缺${w}`);
      });
    });
  });
  expect(linesChecked).toBeGreaterThan(60);
  expect(bad).toEqual([]);
});

test('F1行为：高峰加派/挂单试探写在前头，chain432 搅拌机账让行不双计', () => {
  const g = createGameWithNewMods();
  load(g, 'ledger.js');
  load(g, 'chain432.js');
  ev(g, `
  GAME.state.money.cash = 500000;
  GAME.state.time.day = 214;
  GAME.state.stores.list = [
    { id: 1, name: '行无疆·天河店', city: '广州', zone: '天河',
      kind: '正餐', mgr: '陈店长', status: '营业中', seats: 64,
      staff: 20, rating: 4.3, health: 82, revenue: 8000,
      lastDay: { revenue: 8600, orders: 240, netProfit: 1200 } } ];
  GAME.state.money.journal = [
    { day: 212, acct: 'rev_store', amountC: 20000000,
      memo: '门店营收 行无疆·天河店', bizRef: { type: 'store', id: 1 } },
    { day: 212, acct: 'misc', amountC: -700000,
      memo: '搅拌机维保 行无疆·天河店', bizRef: { type: 'store', id: 1 } },
    { day: 213, acct: 'misc', amountC: -900000,
      memo: '高峰加派顺带看搅拌机 行无疆·天河店', bizRef: { type: 'store', id: 1 } },
    { day: 213, acct: 'misc', amountC: -900000,
      memo: '挂单试探顺带看搅拌机 行无疆·天河店', bizRef: { type: 'store', id: 1 } },
    { day: 213, acct: 'misc', amountC: -900000,
      memo: '工位疏通顺带看搅拌机 行无疆·天河店', bizRef: { type: 'store', id: 1 } },
    { day: 213, acct: 'misc', amountC: -900000,
      memo: '请做市商报价顺带看搅拌机 行无疆·天河店', bizRef: { type: 'store', id: 1 } }
  ];`);
  const v = J(g, 'chain432View(1)');
  expect(v.sel.deductYuan).toBe(7000);
  expect(v.sel.deductCount).toBe(1);
});

test('F2：ui430/431/432 名单补回 ui427Hidden，ui432 无重复 ui431Hidden', () => {
  ['ui430.js', 'ui431.js', 'ui432.js'].forEach(f => {
    const src = read(f);
    expect((src.match(/ui427Hidden/g) || []).length, f).toBe(4);
  });
  const src432 = read('ui432.js');
  expect((src432.match(/ui431Hidden/g) || []).length).toBe(4);
  /* 每份名单里同一档不重复出现（逐行查 HasClass 名单行） */
  ['ui430.js', 'ui431.js', 'ui432.js'].forEach(f => {
    read(f).split('\n').forEach((line, i) => {
      const names = line.match(/ui4\d\dHidden/g) || [];
      expect(new Set(names).size, `${f}:${i + 1}`).toBe(names.length);
    });
  });
});

function obFresh(book) {
  const g = createGameWithNewMods();
  load(g, 'ledger.js');
  load(g, 'orderbook432.js');
  ev(g, `
  GAME.state.time.day = 214; gDay = 214;
  GAME.state.money.cash = 500000;
  GAME.state.money.journal = [];
  sectorInvCompanies = function () { return [
    { sym: '603901.SH', name: '粤陈记', sectorName: '餐饮',
      priceC: ${book.compPriceC}, changePct: 1.2 } ]; };
  orderBookView = function () { return ${JSON.stringify(book.view)}; };
  orderBookSeatOrders = function () { return []; };
  orderBookMatch = function () { return { trades: ${JSON.stringify(book.trades)} }; };`);
  return g;
}
const OB_TRADES = [
  { buySeatName: '私募基金', sellSeatName: '个人大户', priceC: 2855, qty: 1000 },
  { buySeatName: '私募基金', sellSeatName: '量化席位', priceC: 2875, qty: 2000 },
];
function obView(refPriceC, bid, ask) {
  return { ok: true, name: '粤陈记', sectorName: '餐饮',
    refPriceC, changePct: 1.2,
    bids: [{ priceC: bid, qty: 1000, orders: 2, mineQty: 0 }],
    asks: [{ priceC: ask, qty: 1000, orders: 2, mineQty: 0 }],
    trades: [], seats: [] };
}

test('F3：交叉盘（卖一低于买一）付前拦截明说，零副作用', () => {
  const g = obFresh({ compPriceC: 2860, view: obView(2860, 2900, 2850),
    trades: OB_TRADES });
  const v = J(g, `orderbook432View('603901.SH')`);
  expect(v.sel.crossed).toBe(true);
  expect(v.sel.canHelp).toBe(false);
  expect(v.sel.missing.join('')).toContain('交叉');
  expect(v.steps.probe.can).toBe(false);
  expect(v.steps.probe.why).toContain('交叉');
  expect(v.steps.maker.why).toContain('卖一');
  const r = J(g, `orderbook432Help('603901.SH', 'probe')`);
  expect(r.ok).toBe(false);
  expect(r.msg).toContain('交叉');
  expect(ev(g, 'GAME.state.money.cash')).toBe(500000);
  expect(J(g, 'GAME.state.money.journal')).toEqual([]);
});

test('F3：参考价暂缺付前拦截明说，零副作用', () => {
  const g = obFresh({ compPriceC: null, view: obView(null, 2861, 2875),
    trades: OB_TRADES });
  const v = J(g, `orderbook432View('603901.SH')`);
  expect(v.sel.refPriceC).toBeNull();
  expect(v.sel.refMissing).toBe(true);
  expect(v.sel.canHelp).toBe(false);
  expect(v.sel.missing.join('')).toContain('参考价');
  expect(v.steps.probe.can).toBe(false);
  expect(v.steps.probe.why).toContain('参考价暂缺');
  const r = J(g, `orderbook432Help('603901.SH', 'maker')`);
  expect(r.ok).toBe(false);
  expect(r.msg).toContain('参考价暂缺');
  expect(ev(g, 'GAME.state.money.cash')).toBe(500000);
  expect(J(g, 'GAME.state.money.journal')).toEqual([]);
});

test('F4：K线 basis 明说开收照撮合先后非时分、不含自己成交', () => {
  const g = obFresh({ compPriceC: 2860, view: obView(2860, 2861, 2875),
    trades: OB_TRADES });
  const v = J(g, `orderbook432View('603901.SH')`);
  expect(v.kline.openC).toBe(2855);
  expect(v.kline.closeC).toBe(2875);
  expect(v.kline.basis).toContain('撮合先后');
  expect(v.kline.basis).toContain('不是照盘中时分');
  expect(v.kline.basis).toContain('不含你自己挂单的成交');
});

function dvFresh() {
  const g = createGameWithNewMods();
  load(g, 'scene3d-entry-ops.js');
  load(g, 'dualview430.js');
  ev(g, `
  GAME.state.money.cash = 5000000;
  GAME.state.time.day = 214;
  GAME.state.stores.total = 68;
  GAME.state.stores.list = [
    { id: 1, name: '行无疆·广州1店', city: '广州', mgr: '陈店长',
      status: '营业中', lat: 23.12, lng: 113.32, staff: 14,
      rating: 4.6, todayCust: 180,
      lastDay: { revenue: 9200, orders: 320 } },
    { id: 2, name: '行无疆·广州2店', city: '广州',
      status: '营业中', lat: 23.13, lng: 113.33 } ];
  GAME.state.inventory = { items: [['大米', 'kg', 0, 5]], orders: [] };
  GAME.state.money.journal = [
    { day: 212, acct: 'rev_store', amountC: 12000000,
      memo: '门店营收', bizRef: { type: 'store', id: 1 } } ];`);
  return g;
}

test('F5：dualview 流水截断 incomplete 明说，合计不完整不冒充全月', () => {
  const g = dvFresh();
  ev(g, `
  GAME.state.money.journal = Array.from({ length: 20001 }, function (_, i) {
    return { day: 212, acct: 'misc', amountC: -100, memo: '杂项' + i,
      bizRef: { type: 'store', id: 1 } };
  });
  GAME.state.money.journal[0] = { day: 212, acct: 'rev_store',
    amountC: 12000000, memo: '门店营收', bizRef: { type: 'store', id: 1 } };`);
  const r = J(g, 'dual430ManagerReport(1)');
  expect(r.incomplete).toBe(true);
  expect(r.lines.join('')).toContain('不完整');
  expect(r.missing.join('')).toContain('不完整');
  expect(r.answers.biz).toContain('不完整');
  /* 没截断时 incomplete 为假、missing 不添这一条 */
  const g2 = dvFresh();
  const r2 = J(g2, 'dual430ManagerReport(1)');
  expect(r2.incomplete).toBe(false);
  expect(r2.missing.join('')).not.toContain('不完整');
});

test('F5：dualview 卡标签分开有档案门店与全国门店', () => {
  const g = dvFresh();
  const html = ev(g, 'dual430CardHTML()');
  expect(html).toContain('有档案门店共 2 家');
  expect(html).toContain('全国 68 家');
  ev(g, 'GAME.state.stores.total = null;');
  const html2 = ev(g, 'dual430CardHTML()');
  expect(html2).toContain('有档案门店共 2 家');
  expect(html2).toContain('全国门店总数暂缺');
  expect(html2).not.toContain('全国 68 家');
});

test('kitchen431：瓶颈口径明说只能看全店单量人手', () => {
  const g = createGameWithNewMods();
  load(g, 'ledger.js');
  load(g, 'kitchen431.js');
  ev(g, `
  GAME.state.money.cash = 500000;
  GAME.state.time.day = 214;
  GAME.state.stores.list = [
    { id: 1, name: '行无疆·天河店', city: '广州', zone: '天河',
      kind: '正餐', mgr: '陈店长', status: '营业中', staff: 20,
      rating: 4.3, revenue: 8000,
      lastDay: { revenue: 8600, orders: 360 } } ];
  GAME.state.money.journal = [
    { day: 212, acct: 'rev_store', amountC: 20000000,
      memo: '门店营收', bizRef: { type: 'store', id: 1 } } ];`);
  const v = J(g, 'kitchen431View(1)');
  const basisText = v.stations.map(s => s.basis).join('');
  expect(basisText).toContain('只能照全店');
  expect(basisText).toContain('单量');
  expect(basisText).toContain('人手');
  expect(v.text).toContain('只能照全店');
});
