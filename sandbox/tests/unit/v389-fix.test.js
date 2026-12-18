/* twin v3.89 全面深查修复回归：六链钳制与单号、清洗
 * 性能上限、食材别名归一与缺口、抽样编号合并、partial
 * 件数暂缺、流水排序与作废、建筑连续区间、界面遮挡
 * 清零与长卡收起真挂载。 */
import { test, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const read = f => fs.readFileSync(path.join(SB, f), 'utf8');
function load(files, fixtures) {
  const ctx = { console };
  vm.createContext(ctx);
  files.forEach(f => vm.runInContext(read(f), ctx, { filename: f }));
  Object.assign(ctx, fixtures || {});
  return ctx;
}
const gameAt = day => ({ GAME: { state: {
  time: { day }, money: { journal: [], cash: 500000 },
  stores: { list: [] }, cross: {},
} } });

test('版本 v3.89，夜市单号改 YS- 且旧 ZX- 记录照认', () => {
  expect(read('save.js')).toMatch(/var TWIN_GAME_VERSION = 'v\d+\.\d+';/);
  const src = read('chain388a.js');
  expect(src).toContain("var docNo = 'YS-'");
  expect(src).toContain('/^(?:YS|ZX)-');
  expect(src).toContain('/(?:YS|ZX)-');
});

test('业务钳制：单份食材钱、停业少卖、占座上限放宽', () => {
  const a = load(['chain386a.js'], gameAt(214));
  expect(a._ch386aUnitCost({ costRate: 3 }, 10000, 214)).toBe(10000);
  const b = load(['chain387a.js'], gameAt(214));
  expect(b._ch387aLostRev('full', 90, 100000000)).toBe(1000000000);
  expect(read('chain387a.js')).toContain('Math.min(90, Math.max(0, reopenDay - today))');
  const c = load(['chain387b.js'], gameAt(214));
  const cost = c._ch387bCost('prep', 134400);
  const entry = { kind: 'prep', storeId: 'S1', storeName: '行无疆·天河店',
    orderId: 'BQ1', guestName: '恒达贸易行政部', totalBefore: 134400,
    guestsBefore: 80, foodBefore: 43008, balanceBefore: 107520,
    occupyBefore: 5000, eventDayBefore: 220,
    baseYuan: cost.baseYuan, subYuan: cost.subYuan,
    totalYuan: cost.totalYuan, day: 214, docNo: 'TC-20261203-001' };
  const cleaned = c._ch387bClean({ entries: [entry] });
  expect(cleaned.entries.length).toBe(1);
  expect(cleaned.entries[0].occupyBefore).toBe(5000);
});

test('水电到期日下界放宽到一年：逾期三百天的账单记录照留', () => {
  const c = load(['chain388b.js'], gameAt(600));
  const cost = c._ch388bCost('leak', 18000);
  const entry = { kind: 'leak', storeId: 'S1', storeName: '行无疆·天河店',
    billId: 'util354-2', totalBefore: 18000,
    elecBefore: 9600, waterBefore: 3480, gasBefore: 3440,
    dueDayBefore: 200,
    baseYuan: cost.baseYuan, subYuan: cost.subYuan,
    totalYuan: cost.totalYuan, day: 500,
    docNo: 'SD-' + c._ch388bYmd(500) + '-001' };
  const cleaned = c._ch388bClean({ entries: [entry] });
  expect(cleaned.entries.length).toBe(1);
  expect(cleaned.entries[0].dueDayBefore).toBe(200);
});

test('清洗性能：每家最近一笔至多留上限四倍，排序键预计算', () => {
  const c = load(['chain387b.js'], gameAt(214));
  const cost = c._ch387bCost('prep', 134400);
  const entries = Array.from({ length: 300 }, (_, i) => ({
    kind: 'prep', storeId: 'S' + i, storeName: '店' + i,
    orderId: 'BQ' + i, guestName: '客', totalBefore: 134400,
    guestsBefore: 80, foodBefore: 43008, balanceBefore: 107520,
    occupyBefore: 67, eventDayBefore: 220,
    baseYuan: cost.baseYuan, subYuan: cost.subYuan,
    totalYuan: cost.totalYuan, day: 214,
    docNo: 'TC-20261203-' + String(i + 1).padStart(3, '0'),
  }));
  const cleaned = c._ch387bClean({ entries });
  expect(cleaned.entries.length).toBe(240);
  expect(cleaned.entries[0]._sortKey).toBeUndefined();
  ['chain386a.js', 'chain386b.js', 'chain387a.js',
   'chain387b.js', 'chain388a.js', 'chain388b.js'].forEach(f => {
    const src = read(f);
    expect(src).toContain('P.entryCap * 4');
    expect(src).toContain('_sortKey = JSON.stringify(e)');
    expect(src).toContain('hitsByDoc');
    expect(src).toContain('keptSet');
  });
});

test('食材别名归一：面粉（高筋）就是高筋面粉，不报假缺口', () => {
  const ctx = load(['asset383.js', 'asset387.js', 'asset388.js'], {
    GAME: { state: {
      time: { day: 215 },
      stores: { list: [] },
      inventory: { items: [
        ['面粉（高筋）', '10', '2', 5, '正常'],
        ['五花肉（冷鲜）', '10', '2', 5, '正常'],
        ['大米（东北）25kg', '10', '2', 5, '正常'],
      ] },
      dishes: { menu: ['d1'], library: [
        { id: 'd1', name: '面点', recipe: [
          { inv: '高筋面粉', qty: 1 },
          { inv: '五花肉', qty: 0.3 },
          { inv: '鸡蛋', qty: 0 },
          { inv: '松露' },
          { inv: '番茄', qty: 1 },
        ] },
      ] },
    } },
  });
  const food = ctx.asset387Books().find(b => b.key === 'food');
  expect(food.entries.filter(e => e.name === '高筋面粉').length).toBe(1);
  expect(food.entries.filter(e => e.name === '五花肉').length).toBe(1);
  const gap = ctx.asset387TrackSample().gap;
  expect(gap.missingNames).not.toContain('高筋面粉');
  expect(gap.missingNames).not.toContain('五花肉');
  expect(gap.missingNames).not.toContain('鸡蛋');
  expect(gap.missingNames).toContain('番茄');
  expect(gap.unresolved).toBe(2);
  expect(gap.text).toContain('没写清味名或用量');
  /* 食材 count 不拿一件冒充数得清 */
  expect(food.entries.every(e => e.count === null)).toBe(true);
  expect(food.knownCount).toBe(0);
});

test('partial 件数暂缺、页签暂缺、副标题动态、包装分开报', () => {
  const ctx = load(['asset387.js'], {});
  const books = ctx.asset387Books();
  books.forEach(b => {
    if (b.status === 'partial') expect(b.registered).toBeNull();
  });
  const html = ctx.asset387CardHTML();
  expect(html).toContain('暂缺');
  expect(html).toContain('还没对上、件数暂缺');
  const sample = ctx.asset387TrackSample();
  expect(sample.packingCount).toBeGreaterThan(0);
  expect(sample.text).toContain('包装消耗');
  expect(sample.text).toContain('不算食材味');
  /* 单赛道不说共用 */
  const food = books.find(b => b.key === 'food');
  const tripe = food.entries.find(e => e.name === '毛肚');
  expect(tripe.desc).toContain('火锅赛道用的');
  expect(tripe.desc).not.toContain('共用');
});

test('建筑面积连续区间：119.5㎡落小店，比小店还小单独报', () => {
  const ctx = load(['asset386.js'], {
    GAME: { state: { time: { day: 215 }, cross: {},
      stores: { list: [
        { id: 's1', name: '甲店', area: 119.5 },
        { id: 's2', name: '乙店', area: 30 },
        { id: 's3', name: '丙店', area: 120 },
        { id: 's4', name: '丁店' },
      ] } } },
    DECOR3D_CATALOG: [],
    DECOR3D_TIERS: [
      { id: 'small', name: '小店', areaMin: 40, areaMax: 119 },
      { id: 'standard', name: '标准店', areaMin: 120, areaMax: 199 },
      { id: 'large', name: '大店', areaMin: 200, areaMax: 319 },
      { id: 'flagship', name: '旗舰店', areaMin: 320, areaMax: Infinity },
    ],
  });
  const bld = ctx.asset386Books().find(b => b.key === 'building');
  expect(bld.entries[0].count).toBe(1);
  expect(bld.entries[0].areaText).toContain('不到120㎡');
  expect(bld.entries[0].note).toContain('比最小一档还小');
  expect(bld.entries[1].count).toBe(1);
  expect(bld.belowSmall).toBe(1);
  expect(bld.noArea).toBe(1);
});

test('流水同日照单号数值排、编号哈希恒定、核对数对不上作废', () => {
  const mk = orders => load(['asset386.js'], {
    GAME: { state: { time: { day: 215 },
      stores: { list: [{ id: 's1', name: '甲店' }] },
      cross: {
        supply356: { orders },
        ingredient382: { entries: [
          { kind: 'check', trackName: '中餐', docNo: 'QD-1',
            calledBefore: 4, missingBefore: 9, day: 214 },
          { kind: 'check', trackName: '火锅', docNo: 'QD-2',
            day: 214 },
        ] },
      } } },
  });
  const orders = [
    { inv: '大米', qty: '25.50', unit: '袋', arriveDay: 214,
      docNo: 'CG-20261203-2', storeId: 's1', supName: '粮油行' },
    { inv: '面粉', qty: 10, unit: '袋', arriveDay: 214,
      docNo: 'CG-20261203-10', storeId: 's1', supName: '粮油行' },
  ];
  const flow = mk(orders).asset386FoodFlow();
  expect(flow.rows[0].docNo).toBe('CG-20261203-10');
  expect(flow.rows[1].qtyText).toBe('25.50');
  expect(flow.rows[1].unit).toBe('袋');
  expect(flow.voidedChecks).toBe(1);
  expect(flow.text).toContain('作废不认');
  expect(flow.text).toContain('卡上留最近');
  const check = flow.rows.find(r => r.kindName === '赛道清单核对');
  expect(check.note).toContain('暂缺');
  const flow2 = mk(orders.slice().reverse()).asset386FoodFlow();
  expect(flow2.rows.map(r => r.id)).toEqual(flow.rows.map(r => r.id));
});

test('界面遮挡清零样式：加载透明、粘顶贴齐、钮高四十四', () => {
  const css = read('ui389.js');
  expect(css).toContain('深查遮挡清零 v3.89');
  expect(css).toContain('#crLoad{background:transparent!important');
  expect(css).toContain('#hqsplit370Bar{top:0!important');
  expect(css).toContain('scroll-margin-top:var(--v382-sticky-h,156px)');
  expect(css).toContain('#uiBackTop{right:16px!important;bottom:224px!important');
  expect(css).toContain('padding-left:4px!important;padding-right:4px!important');
  expect(css).toContain('min-height:44px!important');
  expect(css).toContain('#toast{top:70px!important');
  expect(css).toContain('table.pl');
  expect(css).not.toMatch(/状态机|决策引擎|规则引擎|工作台皮肤|模型口径/);
});

test('长卡收起钮挂进内层卡：外层盒子包 miniCard 也挂得上', () => {
  const src = read('ui386.js');
  expect(src).toContain('_v386EnsureFold(target, card.id)');
  function fakeEl(tag) {
    const el = { tagName: (tag || 'div').toUpperCase(), id: '',
      className: '', textContent: '', children: [], style: {},
      attrs: {}, listeners: {}, parentNode: null, dataset: {},
      offsetHeight: 900, offsetWidth: 800,
      appendChild(c) { c.parentNode = el; el.children.push(c); return c; },
      insertBefore(c, ref) {
        const i = ref ? el.children.indexOf(ref) : -1;
        if (i >= 0) el.children.splice(i, 0, c); else el.children.push(c);
        c.parentNode = el; return c;
      },
      setAttribute(k, v) { el.attrs[k] = v; },
      getAttribute(k) { return k in el.attrs ? el.attrs[k] : null; },
      addEventListener(t, fn) {
        (el.listeners[t] = el.listeners[t] || []).push(fn);
      },
      querySelectorAll(sel) {
        const out = [];
        const walk = n => n.children.forEach(c => {
          const hit = sel[0] === '.'
            ? String(c.className).split(' ').includes(sel.slice(1))
            : String(c.tagName).toLowerCase() === sel.toLowerCase();
          if (hit) out.push(c);
          walk(c);
        });
        walk(el); return out;
      },
      querySelector(sel) { return el.querySelectorAll(sel)[0] || null; },
    };
    Object.defineProperty(el, 'firstChild',
      { get: () => el.children[0] || null });
    Object.defineProperty(el, 'nextSibling', { get: () => {
      if (!el.parentNode) return null;
      const sibs = el.parentNode.children;
      return sibs[sibs.indexOf(el) + 1] || null;
    } });
    return el;
  }
  const head = fakeEl('head');
  const body = fakeEl('div'); body.id = 'sheetBody';
  const bar = fakeEl('div'); bar.id = 'hqsplit370Bar';
  body.appendChild(bar);
  const outer = fakeEl('div'); outer.id = 'chain388aBox';
  const inner = fakeEl('div'); inner.className = 'miniCard glass';
  const h = fakeEl('h4'); h.textContent = '夜市人流';
  const content = fakeEl('div'); content.textContent = '正文'.repeat(50);
  inner.appendChild(h); inner.appendChild(content);
  inner.textContent = '夜市人流' + content.textContent;
  outer.appendChild(inner);
  outer.textContent = inner.textContent;
  body.appendChild(outer);
  const byId = { sheetBody: body, hqsplit370Bar: bar };
  const document = {
    head, createElement: t => fakeEl(t),
    getElementById: id => byId[id] || head.querySelector('#' + id),
    querySelectorAll: () => [],
  };
  const ctx = { console, document, setInterval: () => 0 };
  vm.createContext(ctx);
  vm.runInContext(src, ctx, { filename: 'ui386.js' });
  const btns = inner.querySelectorAll('.v386FoldBtn');
  expect(btns.length).toBe(1);
  expect(btns[0].textContent).toContain('收起这张');
  btns[0].listeners.click.forEach(fn => fn({}));
  expect(String(inner.className)).toContain('v386Folded');
  expect(btns[0].textContent).toContain('展开这张');
});
