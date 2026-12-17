/* twin v3.80 · 门店食材档案（ingredient380.js）：食材做成
 * 数字化商品档案八类（基础/规格/采购/储存/保质/质量/
 * 食安/经营，暂缺明说不编价不编品牌产地），选店看品种
 * 数/总价值/低库存/临期汇总，品类商品卡（程序化图样），
 * 点开详情看批次先到期先出、过期标红不可用，配方联动
 * 链订单→配方需求→批次扣减→实际成本（采购价涨成本随
 * 变）→低库存预警→门店集团财务只读拆解；亲手干预二选
 * 一临期优先领料或报损登记（两步确认、仓里量真扣一处
 * 出口留单号、现金一分不动防双计、同店同料隔七天、拒
 * 绝零副作用、未受影响店与食材不动）；七天回看。只看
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

/* 游戏日 214 = 2026年12月3日。仓里五味料：五花肉 200
 * 份量日耗 40（保质 3 天，采购单两批：一批已过期、一
 * 批临期），大米还新鲜，青菜偏低，鸡蛋能供 2 天，松露
 * 保质与价格都暂缺。五花肉今日行情 ¥19.25、七天前
 * ¥17.50，涨一成。 */
function fresh() {
  const g = createGameWithNewMods();
  load(g, 'expiry-ops.js'); /* 保质规矩表在场，与正式拼版一致 */
  load(g, 'ingredient380.js');
  ev(g, `
  GAME.state.time.day = 214; GAME.state.time.min = 12 * 60 + 30;
  GAME.state.money.cash = 500000;
  GAME.state.money.journal = [
    { day: 213, acct: 'food', amountC: -1000000, memo: '食材采购',
      bizRef: { type: 'store', id: 1 } },
    { day: 213, acct: 'food', amountC: -500000, memo: '食材采购',
      bizRef: { type: 'store', id: 2 } }
  ];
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
      { inv: '五花肉（冷鲜）', qty: 0.3 }, { inv: '大米（东北）', qty: 0.2 } ] },
    { id: 'd2', name: '肉片青菜', soldToday: 50, recipe: [
      { inv: '五花肉（冷鲜）', qty: 0.2 }, { inv: '青菜（时令）', qty: 0.15 } ] }
  ] };
  GAME.state.inventory = { items: [
    ['五花肉（冷鲜）', '200', '40', 5, '正常'],
    ['大米（东北）', '500', '30', 16.7, '正常'],
    ['青菜（时令）', '30', '10', 3, '偏低'],
    ['鸡蛋', '20', '10', 2, '偏低'],
    ['松露', '50', '5', 10, '正常']
  ], orders: null, candidates: null };
  GAME.state.cross.supply356 = { v: 1, seq: 2, engagedDay: 208, locks: {},
    orders: [
      { docNo: 'CG-20261129-001', storeId: 1, inv: '五花肉（冷鲜）',
        supName: '白云肉联食品', qty: 100, unitPrice: 18.5,
        day: 208, arriveDay: 210 },
      { docNo: 'CG-20261202-002', storeId: 1, inv: '五花肉（冷鲜）',
        supName: '白云肉联食品', qty: 100, unitPrice: 19.04,
        day: 211, arriveDay: 213 },
      { docNo: 'CG-20261205-003', storeId: 1, inv: '五花肉（冷鲜）',
        supName: '白云肉联食品', qty: 100, unitPrice: 19.04,
        day: 214, arriveDay: 216 }
    ] };
  dishInvUnitPrice = function (inv, day) {
    if (inv === '五花肉（冷鲜）') return day <= 207 ? 17.5 : 19.25;
    return { '大米（东北）': 3.2, '青菜（时令）': 4.5,
      '鸡蛋': 5.05 }[inv] || 0;
  };`);
  return g;
}
const snap = g => J(g, `({ cash: GAME.state.money.cash,
  journal: GAME.state.money.journal, inventory: GAME.state.inventory,
  dishes: GAME.state.dishes, stores: GAME.state.stores.list,
  cross: GAME.state.cross || null })`);
const hasKey = g => ev(g, '!!(GAME.state.cross && GAME.state.cross.ingredient380)');
function adv(g, n) { ev(g, `gDay += ${n}; GAME.state.time.day = gDay;`); }

test('汇总与八类档案：品种货值低库存临期，暂缺明说不编', () => {
  const g = fresh();
  const before = snap(g);
  const v = J(g, `ingredient380View(1, '五花肉（冷鲜）')`);
  expect(v.known).toBe(true);
  expect(v.dateTxt).toBe('2026年12月3日');
  expect(v.summary).toMatchObject({ varietyCount: 5,
    totalValueYuan: 3850 + 1600 + 135 + 101, valueMissingCount: 1,
    lowCount: 2, nearBatchCount: 3, expiredBatchCount: 1 });
  /* 临期三批：五花肉过期与临期各一批，青菜仓里一批 */
  const sel = v.sel;
  expect(sel).toMatchObject({ inv: '五花肉（冷鲜）', cat: '肉禽水产',
    storage: '冷藏', stockQty: 200, dailyUse: 40, coverDays: 5,
    price: 19.25, prevPrice: 17.5, shelfDays: 3, shrinkRate: 0.02,
    cycleDays: 3, orderCount: 3 });
  expect(sel.icon.glyph).toBe('五');
  expect(sel.archive.map(s => s.name)).toEqual(
    ['基础', '规格', '采购', '储存', '保质', '质量', '食安', '经营']);
  const archText = sel.archive.map(s =>
    s.rows.map(r => r.join(' ')).join(' ')).join(' ');
  expect(archText).toContain('编码 暂缺');
  expect(archText).toContain('品牌 暂缺');
  expect(archText).toContain('产地 暂缺');
  expect(archText).toContain('生产日期 暂缺');
  expect(archText).toContain('食安报告 暂缺');
  expect(archText).toContain('白云肉联食品');
  expect(archText).toContain('平均约 3 天下一单');
  expect(archText).toContain('在售 2 道菜用它');
  /* 松露价格与保质都暂缺，不编价 */
  const truffle = J(g, `ingredient380View(1, '松露')`).sel;
  expect(truffle.price).toBeNull();
  expect(truffle.shelfDays).toBeNull();
  expect(truffle.missing).toContain('今日价格');
  expect(truffle.missing).toContain('保质天数');
  const html = ev(g, 'ingredient380CardHTML()');
  expect(html).toContain('仓里汇总');
  expect(html).toContain('品种数');
  expect(html).toContain('总价值');
  expect(html).toContain('低库存');
  expect(html).toContain('按品类翻商品卡');
  expect(html).toContain('的档案');
  expect(html).toContain('批次（先到期先出）');
  expect(html).toContain('min-height:44px');
  expect(html).toContain('box-sizing:border-box');
  expect(html).toContain('flex-wrap:wrap');
  expect(html).toContain('overflow-wrap:anywhere');
  expect(html).not.toContain('white-space:nowrap');
  for (const bad of ['引擎', '模型', '状态机', '架构', '接口', '模块',
    'LLM', '工作台皮肤', '模型口径', 'FIFO', 'FEFO']) {
    expect(html).not.toContain(bad);
  }
  expect(hasKey(g)).toBe(false); /* 只看不落键 */
  expect(snap(g)).toEqual(before); /* 开局零变化 */
});

test('批次先到期先出：过期标红不可用，还没到货不算批次', () => {
  const g = fresh();
  const v = J(g, `ingredient380View(1, '五花肉（冷鲜）')`);
  expect(v.sel.batches).toHaveLength(2);
  const [old, near] = v.sel.batches;
  expect(old.docNo).toBe('CG-20261129-001');
  expect(old.status).toBe('expired');
  expect(old.usable).toBe(false);
  expect(old.canUseFirst).toBe(false);
  expect(old.canScrap).toBe(true);
  expect(old.statusTxt).toContain('不能上桌');
  expect(old.atRiskQty).toBe(100);
  expect(near.docNo).toBe('CG-20261202-002');
  expect(near.status).toBe('near');
  expect(near.usable).toBe(true);
  expect(near.canUseFirst).toBe(true);
  expect(v.steps.usefirst).toMatchObject({ can: true, qty: 40,
    batchId: 'sup|CG-20261202-002' }); /* 一次先领一天日耗 */
  expect(v.steps.scrap).toMatchObject({ can: true, qty: 100,
    batchId: 'sup|CG-20261129-001' });
  const html = ev(g, 'ingredient380CardHTML()');
  expect(html).toContain('过期先处置');
  expect(html).toContain('不能上桌');
});

test('配方联动链：订单到财务逐环，采购价涨成本随变', () => {
  const g = fresh();
  const v = J(g, `ingredient380View(1, '五花肉（冷鲜）')`);
  expect(v.chain.map(s => s.key)).toEqual(
    ['order', 'recipe', 'batch', 'cost', 'low', 'finance']);
  const text = v.chain.map(s => s.text).join('');
  expect(text).toContain('150 份带着五花肉（冷鲜）');
  expect(text).toContain('今天这味料大约用掉 40 份量');
  expect(text).toContain('先到期先出');
  expect(text).toContain('过期那批不在扣减之列');
  expect(text).toContain('涨了 10%');
  expect(text).toContain('采购价一动，配方成本跟着动');
  expect(text).toContain('食材出账 1 笔共 ¥10,000');
  expect(text).toContain('同一批货不付两次钱');
  const rice = J(g, `ingredient380View(1, '大米（东北）')`);
  expect(rice.sel.lowStock).toBe(false);
  expect(rice.chain[4].value).toContain('够用');
  const egg = J(g, `ingredient380View(1, '鸡蛋')`);
  expect(egg.sel.lowStock).toBe(true);
  expect(egg.chain[4].text).toContain('快见底了');
});

test('优先领料：两步确认、真扣仓不扣现金、冷却、七天回看', () => {
  const g = fresh();
  const before = snap(g);
  const otherBefore = J(g, `ingredient380View(1, '大米（东北）').sel`);
  const ask = J(g, `ingredient380Help(1, '五花肉（冷鲜）', 'usefirst',
    'sup|CG-20261202-002')`);
  expect(ask.ok).toBe(false);
  expect(ask.needConfirm).toBe(true);
  expect(ask).toMatchObject({ qty: 40, unitPrice: 19.04, valueYuan: 762 });
  expect(ask.msg).toContain('现金一分不动');
  expect(hasKey(g)).toBe(false);
  expect(snap(g)).toEqual(before);

  const r = J(g, `ingredient380Help(1, '五花肉（冷鲜）', '临期优先领料',
    'sup|CG-20261202-002', true)`);
  expect(r.ok).toBe(true);
  expect(r.docNo).toMatch(/^IG-\d{8}-001$/);
  expect(r).toMatchObject({ kind: 'usefirst', qty: 40, valueYuan: 762,
    stockBefore: 200, coverBefore: 5 });
  expect(ev(g, 'GAME.state.money.cash')).toBe(500000); /* 现金不动 */
  expect(J(g, 'GAME.state.money.journal')).toEqual(before.journal);
  const after = J(g, `ingredient380View(1, '五花肉（冷鲜）')`);
  expect(after.sel.stockQty).toBe(160); /* 仓里真扣 */
  expect(after.sel.batches[1].remainQty).toBe(60); /* 这批真扣 */
  expect(J(g, `ingredient380View(1, '大米（东北）').sel`))
    .toEqual(otherBefore); /* 未受影响食材不动 */
  expect(hasKey(g)).toBe(true);

  /* 同店同料七天内报损也不能再办，整笔不动 */
  const mid = snap(g);
  const again = J(g, `ingredient380Act('scrap',
    { storeId: 1, inv: '五花肉（冷鲜）', batchId: 'sup|CG-20261129-001' },
    true)`);
  expect(again.ok).toBe(false);
  expect(again.msg).toContain('之后再办下一回');
  expect(snap(g)).toEqual(mid);

  /* 别的食材不受冷却影响：青菜临期优先领料 */
  const veg = J(g, `ingredient380Help(1, '青菜（时令）', 'usefirst',
    'pool|1|青菜（时令）', true)`);
  expect(veg.ok).toBe(true);
  expect(veg.qty).toBe(10);
  expect(J(g, `ingredient380View(1, '青菜（时令）').sel.stockQty`)).toBe(20);

  adv(g, 7);
  const v = J(g, `ingredient380View(1, '五花肉（冷鲜）')`);
  expect(v.review.earlier.count).toBe(2);
  const hist = v.history.find(e => e.docNo === r.docNo);
  expect(hist.due).toBe(true);
  expect(hist.text).toContain('已经满七天');
  expect(hist.text).toContain('仓里量办时200 份量');
  /* 隔满七天可以再办，单号递增 */
  const r2 = J(g, `ingredient380Help(1, '五花肉（冷鲜）', 'scrap',
    'sup|CG-20261129-001', true)`);
  expect(r2.ok).toBe(true);
  expect(r2.docNo).toMatch(/-003$/);
});

test('报损登记：过期批真扣仓记台账，过期不能领料', () => {
  const g = fresh();
  const before = snap(g);
  const bad = J(g, `ingredient380Help(1, '五花肉（冷鲜）', 'usefirst',
    'sup|CG-20261129-001', true)`);
  expect(bad.ok).toBe(false);
  expect(bad.msg).toContain('已经过期，不能领料上桌');
  expect(snap(g)).toEqual(before);

  const r = J(g, `ingredient380Help(1, '五花肉（冷鲜）', '报损登记',
    'sup|CG-20261129-001', true)`);
  expect(r.ok).toBe(true);
  expect(r).toMatchObject({ kind: 'scrap', qty: 100, unitPrice: 18.5,
    valueYuan: 1850 });
  expect(ev(g, 'GAME.state.money.cash')).toBe(500000);
  const after = J(g, `ingredient380View(1, '五花肉（冷鲜）')`);
  expect(after.sel.stockQty).toBe(100);
  const gone = after.sel.batches.find(b => b.docNo === 'CG-20261129-001');
  expect(gone.remainQty).toBe(0);
  expect(gone.status).toBe('gone');
  expect(after.summary.expiredBatchCount).toBe(0);
});

test('拒绝零副作用：假店假料假批次、还新鲜、保质暂缺、停业店', () => {
  const g = fresh();
  const before = snap(g);
  expect(J(g, `ingredient380Help(99, '五花肉（冷鲜）', 'scrap',
    'sup|CG-20261129-001', true)`).reason).toBe('store');
  expect(J(g, `ingredient380Help(1, '鲍鱼', 'scrap', 'x', true)`).reason)
    .toBe('inv');
  expect(J(g, `ingredient380Help(1, '五花肉（冷鲜）', 'eat',
    'sup|CG-20261129-001', true)`).reason).toBe('kind');
  expect(J(g, `ingredient380Help(1, '五花肉（冷鲜）', 'scrap',
    'sup|不存在', true)`).ok).toBe(false);
  const freshRice = J(g, `ingredient380Help(1, '大米（东北）', 'scrap',
    'pool|1|大米（东北）', true)`);
  expect(freshRice.ok).toBe(false);
  expect(freshRice.msg).toContain('还不到报损的时候');
  const truffle = J(g, `ingredient380Help(1, '松露', 'scrap',
    'pool|1|松露', true)`);
  expect(truffle.ok).toBe(false);
  expect(truffle.msg).toContain('保质多少天暂缺');
  const closed = J(g, `ingredient380Help(3, '青菜（时令）', 'usefirst',
    'pool|3|青菜（时令）', true)`);
  expect(closed.ok).toBe(false);
  expect(closed.msg).toContain('没在营业');
  expect(snap(g)).toEqual(before);
  expect(hasKey(g)).toBe(false);
});

test('读档清洗：假记录挤不掉真记录，旧档清残留', () => {
  const g = fresh();
  const r = J(g, `ingredient380Help(1, '五花肉（冷鲜）', 'usefirst',
    'sup|CG-20261202-002', true)`);
  expect(r.ok).toBe(true);
  const saved = J(g, 'GAME.state.cross.ingredient380');
  const good = saved.entries[0];
  const fakeValue = { ...good, docNo: good.docNo.replace('-001', '-002'),
    valueYuan: 99999 };
  const fakeFuture = { ...good, docNo: 'IG-20270101-003', day: 999 };
  const dup = { ...good };
  const clash = { ...good, docNo: good.docNo.replace('-001', '-004'),
    day: good.day + 1 };
  /* 单号日子对不上 clash 的 day，改成同日不同单号也会被冷却挡 */
  clash.day = good.day;
  ev(g, `ingredient380Restore(${JSON.stringify({
    v: 1, seq: 99, engagedDay: 214,
    recs: { '1|五花肉（冷鲜）': { storeId: '1', inv: '五花肉（冷鲜）',
      lastDay: 214, count: 99 } },
    entries: [fakeValue, fakeFuture, dup, clash, good],
  })})`);
  const st = J(g, 'GAME.state.cross.ingredient380');
  expect(st.entries).toHaveLength(1);
  expect(st.entries[0].docNo).toBe(r.docNo);
  expect(st.recs['1|五花肉（冷鲜）'].count).toBe(1); /* 次数现算 */
  ev(g, 'ingredient380Restore(undefined)');
  expect(hasKey(g)).toBe(false);
});

test('账不在场明说暂缺：没库存没菜单不编品种货值', () => {
  const g = createGameWithNewMods();
  load(g, 'ingredient380.js');
  ev(g, `
  GAME.state.time.day = 214;
  GAME.state.stores.list = [
    { id: 1, name: '行无疆·广州1店', status: '营业中', mgr: '陈小梅' }
  ];
  GAME.state.inventory = { items: null, orders: null, candidates: null };
  GAME.state.dishes = null;
  dishInvUnitPrice = function () { return 0; };`);
  const before = J(g, `({ inventory: GAME.state.inventory,
    cross: GAME.state.cross || null })`);
  const v = J(g, 'ingredient380View(1)');
  expect(v.known).toBe(false);
  expect(v.summary.varietyCount).toBe(0);
  expect(v.summary.totalValueYuan).toBeNull();
  expect(v.text).toContain('暂缺');
  expect(v.missing.join('')).toContain('库存账还没对上');
  const html = ev(g, 'ingredient380CardHTML()');
  expect(html).toContain('暂缺');
  expect(html).not.toContain('¥0');
  expect(J(g, `({ inventory: GAME.state.inventory,
    cross: GAME.state.cross || null })`)).toEqual(before);
});
