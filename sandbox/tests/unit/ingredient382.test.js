/* twin v3.82 · 集团食材主库（ingredient382.js）：集团通用
 * 库加十二赛道专属库目录，通用六类现账，单店 80–120 与
 * 主库 1500–3000 明说规划参考不是行业标准，门店按在售
 * 菜单调用只读现账不编价，点一味看五层级（基础品种→
 * 具体规格→采购规格→库存批次→加工配方净料率推算）；
 * 亲手干预一件赛道食材清单核对（两步确认、工时费真扣
 * 公司现金一处留单号、不扣仓量防双计、同店同赛道隔七
 * 天、拒绝零副作用、未受影响店不动）；七天回看。只看
 * 不落键、读档清洗防假记录。 */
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

/* 游戏日 214 = 2026年12月3日。广州1店粤菜对上中餐赛道，
 * 深圳1店茶饮对上茶饮赛道，旧店停业。菜单调用五味
 * （五花肉/大米/青菜/鸡蛋/松露），仓里登记五味（五花
 * 肉/大米/青菜/鸡蛋/打包餐盒），松露菜单用到仓里没登
 * 记，打包餐盒仓里有菜单没用上，并集六味。五花肉行情
 * ¥19.25、平日损耗 2%，净料率推算 98%。 */
function fresh() {
  const g = createGameWithNewMods();
  load(g, 'ledger.js'); /* 总账在场时 spend 落 journal，与正式拼版一致 */
  load(g, 'ingredient382.js');
  ev(g, `
  GAME.state.time.day = 214; GAME.state.time.min = 12 * 60 + 30;
  GAME.state.money.cash = 500000;
  GAME.state.stores.list = [
    { id: 1, name: '行无疆·广州1店', city: '广州', kind: '粤菜',
      status: '营业中', area: 180, mgr: '陈小梅', revenue: 9000 },
    { id: 2, name: '行无疆·深圳1店', city: '深圳', kind: '茶饮',
      status: '营业中', area: 100, mgr: '王芳', revenue: 5000 },
    { id: 3, name: '行无疆·旧店', city: '北京', kind: '快餐',
      status: '停业', area: 120, mgr: '刘洋', revenue: 0 }
  ];
  GAME.state.dishes = { menu: ['d1', 'd2'], library: [
    { id: 'd1', name: '红烧肉饭', soldToday: 100, recipe: [
      { inv: '五花肉（冷鲜）', qty: 0.3 }, { inv: '大米（东北）', qty: 0.2 },
      { inv: '鸡蛋', qty: 0.1 } ] },
    { id: 'd2', name: '肉片青菜', soldToday: 50, recipe: [
      { inv: '五花肉（冷鲜）', qty: 0.2 }, { inv: '青菜（时令）', qty: 0.15 },
      { inv: '松露', qty: 0.02 } ] }
  ] };
  GAME.state.inventory = { items: [
    ['五花肉（冷鲜）', '200', '40', 5, '正常'],
    ['大米（东北）', '500', '30', 16.7, '正常'],
    ['青菜（时令）', '30', '10', 3, '偏低'],
    ['鸡蛋', '20', '10', 2, '偏低'],
    ['打包餐盒', '800', '60', 13.3, '正常']
  ], orders: null, candidates: null };
  GAME.state.cross.supply356 = { v: 1, seq: 1, engagedDay: 211, locks: {},
    orders: [
      { docNo: 'CG-20261202-002', storeId: 1, inv: '五花肉（冷鲜）',
        supName: '白云肉联食品', qty: 100, unitPrice: 19.04,
        day: 211, arriveDay: 213 }
    ] };
  dishInvUnitPrice = function (inv) {
    return { '五花肉（冷鲜）': 19.25, '大米（东北）': 3.2,
      '青菜（时令）': 4.5, '鸡蛋': 5.05 }[inv] || 0;
  };`);
  return g;
}
const snap = g => J(g, `({ cash: GAME.state.money.cash,
  journal: GAME.state.money.journal, inventory: GAME.state.inventory,
  dishes: GAME.state.dishes, stores: GAME.state.stores.list,
  cross: GAME.state.cross || null })`);
const hasKey = g => ev(g, '!!(GAME.state.cross && GAME.state.cross.ingredient382)');
function adv(g, n) { ev(g, `gDay += ${n}; GAME.state.time.day = gDay;`); }

test('十二赛道与规划口径：规划参考明说，现账建档照实算', () => {
  const g = fresh();
  const before = snap(g);
  const v = J(g, `ingredient382View(1)`);
  expect(v.known).toBe(true);
  expect(v.dateTxt).toBe('2026年12月3日');
  expect(v.tracks.map(t => t.name)).toEqual(['火锅', '烧烤', '中餐',
    '西餐', '日料', '韩餐', '咖啡', '甜品', '烘焙', '汉堡炸鸡',
    '茶饮', '中式快餐']);
  expect(v.storeTrack).toEqual({ key: 'chinese', name: '中餐' });
  expect(v.track.name).toBe('中餐'); /* 业态自动对上 */
  expect(v.track.isStoreKind).toBe(true);
  expect(J(g, `ingredient382View(2).track.name`)).toBe('茶饮');
  expect(v.summary).toMatchObject({ builtCount: 6, calledCount: 5,
    stockCount: 5, bothCount: 4, missingCount: 1, notCalledCount: 1,
    dishCount: 2 });
  expect(v.summary.missingNames).toEqual(['松露']);
  expect(v.plan).toMatchObject({ mainLow: 1500, mainHigh: 3000,
    builtCount: 6, gapToMainLow: 1494, storeLow: 80, storeHigh: 120,
    calledCount: 5, gapToStoreLow: 75, overStoreHigh: 0 });
  expect(v.plan.mainParts).toEqual([
    { name: '通用食材', low: 400, high: 600 },
    { name: '赛道专属', low: 800, high: 1600 },
    { name: '调味半成品', low: 200, high: 400 },
    { name: '饮品烘焙', low: 100, high: 400 }]);
  expect(v.plan.storeParts).toEqual([
    { name: '核心食材', low: 40, high: 60 },
    { name: '调味辅助', low: 15, high: 25 },
    { name: '饮品原料', low: 10, high: 20 },
    { name: '包装耗材', low: 10, high: 15 }]);
  expect(v.plan.note).toContain('规划参考');
  expect(v.plan.note).toContain('不是行业标准');
  const cats = Object.fromEntries(v.generalCats.map(c => [c.name, c]));
  expect(Object.keys(cats)).toContain('肉类蛋白');
  expect(cats['肉类蛋白'].builtCount).toBe(2); /* 五花肉、鸡蛋 */
  expect(cats['蔬菜菌菇'].builtCount).toBe(1);
  expect(cats['面食主食'].builtCount).toBe(1);
  expect(cats['包装消耗'].builtCount).toBe(1);
  expect(cats['待归类'].builtCount).toBe(1); /* 松露不硬塞 */
  expect(v.chain.map(s => s.key)).toEqual(
    ['track', 'library', 'call', 'gap', 'check']);
  const chainText = v.chain.map(s => s.text).join('');
  expect(chainText).toContain('规划参考，不是行业标准');
  expect(chainText).toContain('只建一份档案');
  expect(chainText).toContain('松露');
  expect(chainText).toContain('同一笔钱不付两遍');
  const html = ev(g, 'ingredient382CardHTML()');
  expect(html).toContain('十二赛道目录');
  expect(html).toContain('汉堡炸鸡');
  expect(html).toContain('规划盘子（规划参考）');
  expect(html).toContain('通用库六类（现账）');
  expect(html).toContain('按菜单调用');
  expect(html).toContain('点一味看五层级');
  expect(html).toContain('min-height:44px');
  expect(html).toContain('box-sizing:border-box');
  expect(html).toContain('flex-wrap:wrap');
  expect(html).toContain('overflow-wrap:anywhere');
  expect(html).not.toContain('white-space:nowrap');
  for (const bad of ['引擎', '模型', '状态机', '架构', '接口', '模块',
    'LLM', '工作台皮肤', '模型口径', 'FIFO', 'FEFO', 'SKU']) {
    expect(html).not.toContain(bad);
  }
  expect(hasKey(g)).toBe(false); /* 只看不落键 */
  expect(snap(g)).toEqual(before); /* 开局零变化 */
});

test('五层级：品种规格采购批次加工净料率，暂缺明说不编价', () => {
  const g = fresh();
  const v = J(g, `ingredient382View(1, '火锅', '五花肉（冷鲜）')`);
  expect(v.track.name).toBe('火锅'); /* 可选别的赛道看目录 */
  expect(v.track.isStoreKind).toBe(false);
  const sel = v.sel;
  expect(sel).toMatchObject({ inv: '五花肉（冷鲜）',
    generalCat: '肉类蛋白', called: true, stockQty: 200,
    dailyUse: 40, coverDays: 5, price: 19.25, shrinkRate: 0.02,
    netRatePct: 98, batchCount: 1, lastArriveTxt: '2026年12月2日' });
  expect(sel.layers.map(s => s.name)).toEqual([
    '一、基础食材（品种）', '二、具体规格（部位、等级、形态）',
    '三、采购规格（供应商、品牌、包装）', '四、库存批次（到货先后）',
    '五、加工与配方（净料率、边角料）']);
  const text = sel.layers.map(s =>
    s.rows.map(r => r.join(' ')).join(' ')).join(' ');
  expect(text).toContain('只建一份档案');
  expect(text).toContain('名称里记的形态：冷鲜');
  expect(text).toContain('等级 暂缺');
  expect(text).toContain('白云肉联食品');
  expect(text).toContain('品牌与包装 暂缺');
  expect(text).toContain('采购编号 暂缺');
  expect(text).toContain('CG-20261202-002');
  expect(text).toContain('净料率 约 98%');
  expect(text).toContain('照平日损耗率推算');
  expect(text).toContain('边角料去向 暂缺');
  /* 松露价与损耗都暂缺，净料率不编、仓里没登记明说 */
  const truffle = J(g, `ingredient382View(1, 'chinese', '松露')`).sel;
  expect(truffle.price).toBeNull();
  expect(truffle.shrinkRate).toBeNull();
  expect(truffle.netRatePct).toBeNull();
  expect(truffle.stockQty).toBeNull();
  const tText = truffle.layers.map(s =>
    s.rows.map(r => r.join(' ')).join(' ')).join(' ');
  expect(tText).toContain('今日价格 暂缺');
  expect(tText).toContain('净料率 暂缺');
  expect(tText).toContain('仓里现有量 暂缺');
});

test('清单核对：两步确认、真扣现金一处不扣仓、冷却、七天回看', () => {
  const g = fresh();
  const before = snap(g);
  const ask = J(g, `ingredient382Check(1, 'chinese')`);
  expect(ask.ok).toBe(false);
  expect(ask.needConfirm).toBe(true);
  /* 工时费 120 + 8×5 味 = 160 */
  expect(ask).toMatchObject({ feeYuan: 160, calledCount: 5,
    missingCount: 1 });
  expect(ask.msg).toContain('真扣公司现金一处');
  expect(hasKey(g)).toBe(false);
  expect(snap(g)).toEqual(before);

  const r = J(g, `ingredient382Check(1, '中餐', true)`);
  expect(r.ok).toBe(true);
  expect(r.docNo).toMatch(/^QD-\d{8}-001$/);
  expect(r).toMatchObject({ kind: 'check', feeYuan: 160,
    calledBefore: 5, stockBefore: 5, missingBefore: 1,
    cashBefore: 500000 });
  expect(ev(g, 'GAME.state.money.cash')).toBe(500000 - 160);
  expect(J(g, 'GAME.state.inventory')).toEqual(before.inventory);
  expect(J(g, 'GAME.state.dishes')).toEqual(before.dishes);
  expect(J(g, 'GAME.state.stores.list')).toEqual(before.stores);
  const journal = J(g, 'GAME.state.money.journal');
  const hit = journal.find(e => String(e.memo || '').includes(r.docNo));
  expect(hit).toBeTruthy();
  expect(hit.amountC).toBe(-16000);
  expect(hit.bizRef).toEqual({ type: 'ingredient382', id: '1|chinese' });
  expect(hasKey(g)).toBe(true);

  /* 同店同赛道七天内再核对被拒，整笔不动 */
  const mid = snap(g);
  const again = J(g, `ingredient382Act('check',
    { storeId: 1, track: 'chinese' }, true)`);
  expect(again.ok).toBe(false);
  expect(again.msg).toContain('之后再核对下一回');
  expect(snap(g)).toEqual(mid);

  /* 换赛道不受冷却影响，换店也不受影响 */
  const other = J(g, `ingredient382Check(1, 'hotpot', true)`);
  expect(other.ok).toBe(true);
  expect(other.docNo).toMatch(/-002$/);
  const otherStore = J(g, `ingredient382Check(2, 'tea', true)`);
  expect(otherStore.ok).toBe(true);
  expect(ev(g, 'GAME.state.money.cash')).toBe(500000 - 160 * 3);

  adv(g, 7);
  const v = J(g, `ingredient382View(1, 'chinese')`);
  expect(v.review.earlier.count).toBe(3);
  const hist = v.history.find(e => e.docNo === r.docNo);
  expect(hist.due).toBe(true);
  expect(hist.text).toContain('已经满七天');
  expect(hist.text).toContain('核对时菜单调用 5 味');
  /* 隔满七天可以再核对，单号递增 */
  const r2 = J(g, `ingredient382Check(1, 'chinese', true)`);
  expect(r2.ok).toBe(true);
  expect(r2.docNo).toMatch(/-004$/);
});

test('拒绝零副作用：假店假赛道、停业店、现金不够、菜单没调用', () => {
  const g = fresh();
  const before = snap(g);
  expect(J(g, `ingredient382Check(99, 'chinese', true)`).reason)
    .toBe('store');
  expect(J(g, `ingredient382Check(1, '不存在的赛道', true)`).reason)
    .toBe('track');
  expect(J(g, `ingredient382Act('eat', { storeId: 1 }, true)`).reason)
    .toBe('act');
  const closed = J(g, `ingredient382Check(3, 'fastfood', true)`);
  expect(closed.ok).toBe(false);
  expect(closed.msg).toContain('没在营业');
  ev(g, 'GAME.state.money.cash = 100;');
  const poor = J(g, `ingredient382Check(1, 'chinese', true)`);
  expect(poor.ok).toBe(false);
  expect(poor.msg).toContain('还差');
  ev(g, 'GAME.state.money.cash = 500000; GAME.state.dishes = null;');
  const noMenu = J(g, `ingredient382Check(1, 'chinese', true)`);
  expect(noMenu.ok).toBe(false);
  expect(noMenu.msg).toContain('无从核对');
  ev(g, `GAME.state.dishes = ${JSON.stringify(before.dishes)};`);
  expect(snap(g)).toEqual(before);
  expect(hasKey(g)).toBe(false);
});

test('读档清洗：假记录挤不掉真记录，旧档清残留', () => {
  const g = fresh();
  const r = J(g, `ingredient382Check(1, 'chinese', true)`);
  expect(r.ok).toBe(true);
  const saved = J(g, 'GAME.state.cross.ingredient382');
  const good = saved.entries[0];
  const fakeFee = { ...good, docNo: good.docNo.replace('-001', '-002'),
    feeYuan: 99999 };
  const fakeFuture = { ...good, docNo: 'QD-20270101-003', day: 999 };
  const fakeTrack = { ...good, docNo: good.docNo.replace('-001', '-004'),
    trackKey: '不存在' };
  const dup = { ...good };
  const clash = { ...good, docNo: good.docNo.replace('-001', '-005') };
  ev(g, `ingredient382Restore(${JSON.stringify({
    v: 1, seq: 99, engagedDay: 214,
    recs: { '1|chinese': { storeId: '1', trackKey: 'chinese',
      lastDay: 214, count: 99 } },
    entries: [fakeFee, fakeFuture, fakeTrack, dup, clash, good],
  })})`);
  const st = J(g, 'GAME.state.cross.ingredient382');
  expect(st.entries).toHaveLength(1);
  expect(st.entries[0].docNo).toBe(r.docNo);
  expect(st.recs['1|chinese'].count).toBe(1); /* 次数现算 */
  ev(g, 'ingredient382Restore(undefined)');
  expect(hasKey(g)).toBe(false);
});

test('账不在场明说暂缺：没库存没菜单不编品种，核对办不了', () => {
  const g = createGameWithNewMods();
  load(g, 'ingredient382.js');
  ev(g, `
  GAME.state.time.day = 214;
  GAME.state.money.cash = 500000;
  GAME.state.stores.list = [
    { id: 1, name: '行无疆·广州1店', kind: '粤菜', status: '营业中',
      mgr: '陈小梅' }
  ];
  GAME.state.inventory = { items: null, orders: null, candidates: null };
  GAME.state.dishes = null;
  dishInvUnitPrice = function () { return 0; };`);
  const before = J(g, `({ inventory: GAME.state.inventory,
    cash: GAME.state.money.cash, cross: GAME.state.cross || null })`);
  const v = J(g, 'ingredient382View(1)');
  expect(v.known).toBe(false);
  expect(v.summary.builtCount).toBe(0);
  expect(v.summary.calledCount).toBe(0);
  expect(v.text).toContain('暂缺');
  expect(v.missing.join('')).toContain('库存账还没对上');
  expect(v.step.can).toBe(false);
  const html = ev(g, 'ingredient382CardHTML()');
  expect(html).toContain('暂缺');
  expect(html).toContain('十二赛道目录');
  expect(J(g, `ingredient382Check(1, 'chinese', true)`).ok).toBe(false);
  expect(J(g, `({ inventory: GAME.state.inventory,
    cash: GAME.state.money.cash, cross: GAME.state.cross || null })`))
    .toEqual(before);
});

test('回归：流水覆盖内假记录全清，只留流水对得上的真记录（v3.85）', () => {
  const g = fresh();
  const r = J(g, `ingredient382Check(1, 'chinese', true)`);
  expect(r.ok).toBe(true);
  /* 同单号塞一条假记录（调用味数与工时费自洽但流水对
   * 不上）：真记录凭流水留，假的被去重挤掉 */
  const saved = J(g, 'GAME.state.cross.ingredient382');
  const good = saved.entries[0];
  const fakeSameDoc = { ...good, calledBefore: 10, missingBefore: 0,
    feeYuan: 200, cashBefore: 500000 };
  const entries = [fakeSameDoc, good];
  /* 九十家店假记录堆满台账，流水覆盖内一律不留、不设冷却 */
  for (let i = 0; i < 90; i++) {
    entries.push({ kind: 'check', storeId: String(100 + i),
      storeName: '门店', trackKey: 'hotpot', calledBefore: 5,
      stockBefore: 5, missingBefore: 1, feeYuan: 160,
      cashBefore: 500000, day: 214, basis: '',
      docNo: 'QD-20261203-' + String(100 + i) });
  }
  ev(g, `ingredient382Restore(${JSON.stringify({
    v: 1, seq: 999, engagedDay: 214, entries })})`);
  const st = J(g, 'GAME.state.cross.ingredient382');
  expect(st.entries.length).toBe(1); /* 假记录全清，只剩真核对一笔 */
  const kept = st.entries.find(e => e.docNo === r.docNo);
  expect(kept.calledBefore).toBe(5); /* 留的是流水对得上的真记录 */
  expect(st.recs['1|chinese'].lastDay).toBe(214);
});
