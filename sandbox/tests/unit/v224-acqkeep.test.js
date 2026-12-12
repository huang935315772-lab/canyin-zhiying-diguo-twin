/* v2.24 集成接线：收购留牌真实游玩路径（转让市场→尽调→报价→签约→
 * 留牌经营→进多品牌矩阵→定负责人→接手满 30 天→复制开店），以及
 * 牌子满员 / 交割款付不出时零副作用、关差店后外卖与配送孤儿清理。 */
import { test, expect } from 'vitest';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createGame, ev } from './harness.js';
import { createGameWithNewMods } from './newmods-harness.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const ACQ_SRC = fs.readFileSync(path.join(SB, 'acquire', 'acquire.js'), 'utf8');
const BRANDS_SRC = fs.readFileSync(path.join(SB, 'brands', 'brands.js'), 'utf8');
function acqGame(cash = 20000000) {
  const g = createGameWithNewMods();
  runInContext(ACQ_SRC, g, { filename: 'acquire.js' });
  runInContext(BRANDS_SRC, g, { filename: 'brands.js' });
  ev(g, 'seedTalent()');
  ev(g, `GAME.state.money.cash = ${cash}`);
  return g;
}
/* 挑一家 2 店、口碑不差的标的走完尽调→报价→签约，停在待并店 */
function signOneDeal(g) {
  const tid = ev(g, `(function(){ var m = acqState().market.filter(t => t.storeCount === 2).sort((a,b) => b.repEst - a.repEst); return (m[0] || acqState().market[0]).id; })()`);
  const dd = ev(g, `GAME.mut.acquire.startDD('${tid}')`);
  if (!dd.ok) throw new Error('DD failed: ' + JSON.stringify(dd));
  ev(g, `GAME.mut.time.advanceDays(${dd.doneDay} - GAME.state.time.day)`);
  const deal = ev(g, `acqOpenDealFor('${tid}')`);
  const offer = ev(g, `(function(){ var t = acqTargetById('${tid}'); var d = acqOpenDealFor('${tid}'); return t.askC - (d.ddKnownFixC || 0); })()`);
  const off = ev(g, `GAME.mut.acquire.makeOffer('${tid}', ${offer})`);
  if (!off.ok) throw new Error('offer failed: ' + JSON.stringify(off));
  ev(g, `GAME.mut.acquire.acceptDeal('${deal.id}')`);
  const sign = ev(g, `GAME.mut.acquire.signDeal('${deal.id}')`);
  if (!sign.ok) throw new Error('sign failed: ' + JSON.stringify(sign));
  return { tid, dealId: deal.id, priceC: offer, depositC: sign.depositC };
}

test('留牌全链：原招牌进矩阵、门店挂品牌、口碑零损耗、不付翻牌钱、对账恒等', () => {
  const g = acqGame();
  const { dealId, priceC, depositC } = signOneDeal(g);
  const cash0 = ev(g, 'GAME.state.money.cash');
  const stores0 = ev(g, 'GAME.state.stores.list.length');
  const r = ev(g, `GAME.mut.acquire.chooseIntegMode('${dealId}', 'keep')`);
  expect(r.ok).toBe(true);
  expect(r.mode).toBe('keep');
  expect(r.brand.source).toBe('acquired');
  expect(r.brand.stage).toBe('replicate');
  expect(r.brand.name).not.toMatch(/家店/); // 市场展示后缀不进招牌
  expect(r.storeIds).toHaveLength(2);
  expect(ev(g, 'GAME.state.stores.list.length')).toBe(stores0 + 2);
  // 只付交割余款，没有翻牌装修钱
  expect(ev(g, 'GAME.state.money.cash')).toBe(cash0 - (priceC - depositC) / 100);
  const rec = ev(g, `GAME.sel.acqReconcile('${dealId}')`);
  expect(rec.ok).toBe(true); expect(rec.diffC).toBe(0);
  // 门店挂品牌、牌子名下清单与 holding 一致
  const bid = r.brand.id;
  expect(ev(g, `GAME.sel.brandStores('${bid}').length`)).toBe(2);
  for (const sid of r.storeIds) {
    const s = ev(g, `GAME.sel.storeById(${sid})`);
    expect(s.brandId).toBe(bid);
    expect(s.name.startsWith(r.brand.name + '·')).toBe(true);
    expect(s.status).toBe('营业中');
  }
  const holding = ev(g, `acqState().holdings.find(h => h.dealId === '${dealId}')`);
  expect(holding.mode).toBe('keep');
  expect(holding.brandId).toBe(bid);
  expect(holding.integEndDay - holding.integStartDay).toBe(90);
  expect(holding.brandHandover.storeIds).toEqual(r.storeIds);
  expect(ev(g, `GAME.sel.brandById('${bid}').storeIds`)).toEqual(r.storeIds);
  // 口碑零迁移损耗：逐店逐层 = 原推估口碑原值
  for (const sid of r.storeIds) {
    const ri = holding.repInit[sid];
    for (const sg of ['office', 'student', 'family', 'tourist']) expect(ri.rep[sg]).toBe(ri.baseRep);
  }
}, 30000);

test('留牌后复制开店可达：定负责人→接手满30天→选址再开一家并入经营', () => {
  const g = acqGame();
  const { dealId } = signOneDeal(g);
  const r = ev(g, `GAME.mut.acquire.chooseIntegMode('${dealId}', 'keep')`);
  expect(r.ok).toBe(true);
  const bid = r.brand.id;
  // 负责人没定先拦
  expect(ev(g, `GAME.sel.brandCopyGate('${bid}').ok`)).toBe(false);
  const hid = ev(g, `GAME.mut.brands.headCandidates(20, '${bid}')[0].id`);
  expect(ev(g, `GAME.mut.brands.setHead('${bid}', ${hid}).ok`)).toBe(true);
  const gate0 = ev(g, `GAME.sel.brandCopyGate('${bid}')`);
  expect(gate0.ok).toBe(false);
  expect(gate0.daysLeft).toBe(30);
  ev(g, 'GAME.mut.time.advanceDays(30)');
  const gate = ev(g, `GAME.sel.brandCopyGate('${bid}')`);
  expect(gate.ok).toBe(true);
  const site = ev(g, `GAME.sel.brandCopySites('${bid}')[0]`);
  const total0 = ev(g, 'GAME.state.stores.total');
  const opened = ev(g, `GAME.mut.brands.openCopyStore('${bid}', '${site.siteId}')`);
  expect(opened.ok).toBe(true);
  expect(opened.store.brandId).toBe(bid);
  expect(opened.store.name.startsWith(r.brand.name + '·')).toBe(true);
  expect(ev(g, 'GAME.state.stores.total')).toBe(total0 + 1);
  expect(ev(g, `GAME.sel.brandStoreCount('${bid}')`)).toBe(3);
}, 60000);

test('牌子满员留牌被拒零副作用，改走换牌仍可交割', () => {
  const g = acqGame();
  for (let i = 0; i < 4; i++) {
    const a = ev(g, `GAME.mut.brands.acceptHandover({ brandId: 'fill${i}', name: '占位牌${i}', kind: '茶饮', storeCount: 1, recentPL: 1, keyPeople: [], storeIds: [] })`);
    expect(a.ok).toBe(true);
  }
  const { dealId } = signOneDeal(g);
  const cash0 = ev(g, 'GAME.state.money.cash');
  const stores0 = ev(g, 'GAME.state.stores.list.length');
  const r = ev(g, `GAME.mut.acquire.chooseIntegMode('${dealId}', 'keep')`);
  expect(r.ok).toBe(false);
  expect(r.reason).toContain('满');
  expect(ev(g, 'GAME.state.money.cash')).toBe(cash0);
  expect(ev(g, 'GAME.state.stores.list.length')).toBe(stores0);
  expect(ev(g, 'acqState().holdings.length')).toBe(0);
  const rb = ev(g, `GAME.mut.acquire.chooseIntegMode('${dealId}', 'rebrand')`);
  expect(rb.ok).toBe(true);
}, 30000);

test('交割款付不出：刚接纳的牌子撤下不留残、钱一分不动，补钱后可重试留牌', () => {
  const g = acqGame();
  const { dealId } = signOneDeal(g);
  const brands0 = ev(g, 'GAME.sel.brandList().length');
  ev(g, 'GAME.state.money.cash = 10');
  const r = ev(g, `GAME.mut.acquire.chooseIntegMode('${dealId}', 'keep')`);
  expect(r.ok).toBe(false);
  expect(ev(g, 'GAME.state.money.cash')).toBe(10);
  expect(ev(g, 'GAME.sel.brandList().length')).toBe(brands0);
  expect(ev(g, 'acqState().holdings.length')).toBe(0);
  ev(g, 'GAME.state.money.cash = 20000000');
  const r2 = ev(g, `GAME.mut.acquire.chooseIntegMode('${dealId}', 'keep')`);
  expect(r2.ok).toBe(true);
  expect(ev(g, `GAME.sel.brandStores('${r2.brand.id}').length`)).toBe(2);
}, 30000);

test('关差店孤儿清理：外卖店面下线、配送骑手转店、范围撤下、在途单取消', () => {
  const g = createGame();
  runInContext(BRANDS_SRC, g, { filename: 'brands.js' });
  ev(g, 'seedTalent()');
  ev(g, `GAME.state.money.cash = 5000000;
    GAME.state.stores.total = 68; GAME.state.stores.gz = 8;
    GAME.state.stores.byCity = { '深圳': 1, '成都': 0, '上海': 2, '北京': 2, '杭州': 1 };
    GAME.state.stores.list = [
      { id: 101, name: '老广记·海岸城店', city: '深圳', zone: '海岸城', kind: '粤菜', revenue: 6100, profit: 600, health: 84, rating: 4.4, staff: 10, seats: 60, area: 150, mgr: '', status: '营业中' },
      { id: 102, name: '老广记·福田中心店', city: '深圳', zone: '福田中心', kind: '粤菜', revenue: 5800, profit: -900, health: 40, rating: 3.2, staff: 9, seats: 54, area: 140, mgr: '', status: '营业中' }
    ];`);
  const acc = ev(g, `GAME.mut.brands.acceptHandover({ brandId: 'acq-lgj2', name: '老广记', kind: '粤菜', storeCount: 2, recentPL: 1, keyPeople: [], storeIds: [101, 102] })`);
  expect(acc.ok).toBe(true);
  const hid = ev(g, `GAME.mut.brands.headCandidates(20, 'acq-lgj2')[0].id`);
  expect(ev(g, `GAME.mut.brands.setHead('acq-lgj2', ${hid}).ok`)).toBe(true);
  ev(g, `GAME.state.platforms = { storefronts: [
      { storeId: 102, platformId: 'meituan', status: '营业中' },
      { storeId: 101, platformId: 'meituan', status: '营业中' } ] };
    GAME.state.delivery = {
      orders: [ { id: 'D1', storeId: 102, state: 'cooking' }, { id: 'D2', storeId: 101, state: 'cooking' }, { id: 'D3', storeId: 102, state: 'signed' } ],
      riders: [ { id: 'r1', provider: 'self', storeId: 102 }, { id: 'r2', provider: 'sf', storeId: null } ],
      zones: [ { storeId: 102 }, { storeId: 101 } ],
      _foodByStore: { 102: 500, 101: 300 } };
    var __cancelled = [];
    delivCancelOrder = function (id, reason) { __cancelled.push([id, reason]);
      var o = GAME.state.delivery.orders.find(x => x.id === id); if (o) o.state = 'cancelled'; return true; };`);
  const r = ev(g, `GAME.mut.brands.closeStore('acq-lgj2', 102)`);
  expect(r.ok).toBe(true);
  expect(ev(g, 'GAME.state.platforms.storefronts[0].status')).toBe('已关店');
  expect(ev(g, 'GAME.state.platforms.storefronts[1].status')).toBe('营业中');
  expect(ev(g, '__cancelled')).toEqual([['D1', 'refused']]); // 只取消在途单，已签收历史不动
  expect(ev(g, 'GAME.state.delivery.riders[0].storeId')).toBe(101);
  expect(ev(g, 'GAME.state.delivery.zones.map(z => z.storeId)')).toEqual([101]);
  expect(ev(g, 'GAME.state.delivery._foodByStore[102]')).toBeUndefined();
  expect(ev(g, 'GAME.state.delivery._foodByStore[101]')).toBe(300);
}, 30000);
