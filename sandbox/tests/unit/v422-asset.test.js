/* 物件总册第三十步 v4.22：九册复用核对再深一层
 * （324格格内样子说明赛道顺序复核）、食材抽样第二十七批
 * 36味。累计对账：v4.21无新批，前二十六批947件=938味+包装9件，
 * 本批36味无包装，合计983件=974味+包装9件；规划
 * 口径非现账、纯视觉不带经营数值、只读不落键。 */
import { test, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const PREV = ['383','384','386','387','388','390','391','392','394',
  '395','396','398','399','400','402','403','404','406','407','408',
  '410','411','412','414','415','416','418','419','420'];
const SRC = readFileSync(new URL('../../asset422.js', import.meta.url), 'utf8');
const PREV_SRC = PREV.map(n =>
  readFileSync(new URL('../../asset' + n + '.js', import.meta.url), 'utf8'));

function load(withPrev) {
  const ctx = { console };
  vm.createContext(ctx);
  if (withPrev) PREV_SRC.forEach(s => vm.runInContext(s, ctx));
  vm.runInContext(SRC, ctx);
  ctx.GAME = { state: {
    time: { day: 215 },
    stores: { list: [{ id: 's1', name: '行无疆·广州1店', status: '营业中',
      area: 60, decor3d: { items: [{ id: 'stove' }, { id: 'table' }],
        sign: 'brandGlow',
        style: { wall: 'greenPanel', floor: 'oakFloor' } } }] },
    inventory: { items: [['牛腩','38份','6份',6,'正常'],
      ['牛奶','12份','4份',3,'正常']] },
    dishes: { menu: ['d1'], library: [{ id: 'd1', name: '招牌牛腩煲',
      recipe: [{ inv: '牛腩', qty: 2 }, { inv: '番茄', qty: 1 }] }] },
  } };
  ctx.DECOR3D_CATALOG = [
    { id: 'stove', name: '灶台', cat: 'kitchen', price: 12800, comfort: 0.1 },
    { id: 'table', name: '餐桌', cat: 'seats', price: 1200, comfort: 0.2 }];
  ctx.DECOR3D_TIERS = [{ id: 'standard', name: '标准', areaMin: 50, areaMax: 100 }];
  ctx.DECOR3D_WALL_STYLES = [{ id: 'greenPanel', name: '墨绿墙板', price: 12800, comfort: 0.16 }];
  ctx.DECOR3D_FLOOR_STYLES = [{ id: 'oakFloor', name: '原木地板', price: 0, comfort: 0 }];
  ctx.DECOR3D_SIGN_STYLES = [{ id: 'brandGlow', name: '品牌发光字', price: 0, comfort: 0 }];
  return ctx;
}

test('头尾标记 v4.22，只读不落键', () => {
  expect(SRC).toContain('物件总册第三十步（sandbox/asset422.js）v4.22');
  expect(SRC).toContain('物件总册第三十步结束 v4.22');
  expect(SRC).not.toMatch(/GAME\.state\.[A-Za-z_$][\w$]*\s*=[^=]/);
  expect(SRC).not.toMatch(/localStorage|sessionStorage/);
});

test('第二十七批36味：每赛道至少三味、与前二十六批947件不重名不重号', () => {
  const ctx = load(true);
  const s = ctx.asset422TrackSample27();
  expect(s.sampleCount).toBe(36);
  expect(s.packingCount).toBe(0);
  expect(s.tracks.length).toBe(12);
  s.tracks.forEach(t => expect(t.sampleCount).toBeGreaterThanOrEqual(3));
  expect(s.sharedCount).toBe(25);
  const prevLists = ['387','388','390','391','392','394','395','396','398',
    '399','400','402','403','404','406','407','408','410','411','412',
    '414','415','416','418','419','420'].map(n => ctx['ASSET' + n + '_SAMPLE']);
  const prevNames = prevLists.flatMap(l => l.map(x => x.name));
  const prevSlugs = prevLists.flatMap(l => l.map(x => x.slug));
  expect(prevNames.length).toBe(947);
  expect(new Set(prevNames).size).toBe(947);
  expect(ctx.ASSET422_SAMPLE.map(x => x.name)
    .filter(n => prevNames.includes(n))).toEqual([]);
  expect(ctx.ASSET422_SAMPLE.map(x => x.slug)
    .filter(n => prevSlugs.includes(n))).toEqual([]);
  expect(new Set(ctx.ASSET422_SAMPLE.map(x => x.name)).size).toBe(36);
  expect(new Set(ctx.ASSET422_SAMPLE.map(x => x.slug)).size).toBe(36);
});

test('累计对账：947件=938味+包装9件，本批后983件=974味+包装9件', () => {
  const ctx = load(true);
  const s = ctx.asset422TrackSample27();
  expect(s.prevBatchCount).toBe(947);
  expect(s.cumulativeCount).toBe(983);
  expect(s.packingCumulativeCount).toBe(9);
  expect(s.cumulativeFlavorCount).toBe(974);
  expect(s.planText).toContain('规划参考，不是现账已经建好的数');
  expect(s.planText).toContain('二十七批抽样加起来登记了974味典型食材（另包装9件不算味）');
  expect(s.planText).toContain('不冒充整库建好');
  expect(s.mergedCount).toBe(0);
  expect(s.newCount).toBe(36);
  const food = ctx.asset422Books().find(b => b.key === 'food');
  expect(food.registered).toBe(983);
  expect(food.entries.filter(e => e.batch === 27).length).toBe(36);
  expect(food.entries.filter(e => e.batch === 26).length).toBe(36);
  expect(food.entries.filter(e => e.batch === 1).length).toBe(47);
  const ids = food.entries.map(e => e.id);
  expect(new Set(ids).size).toBe(ids.length);
  food.entries.forEach(e => {
    expect(e.idOk).toBe(true);
    expect(e.price).toBeUndefined();
    expect(e.comfort).toBeUndefined();
    expect(e.qty).toBeUndefined();
  });
  // 前一批沿用原编号原批次
  const prev26 = food.entries.filter(e => e.name === '麻辣鸭血旺');
  expect(prev26.length).toBe(1);
  expect(prev26[0].id).toBe('xw-fod-protein-spicyduckbloodcurd-001');
  expect(prev26[0].batch).toBe(26);
});

test('九册核对第三十步：324格、格内样子说明赛道顺序复核', () => {
  const ctx = load(true);
  const a = ctx.asset422ReuseAudit();
  expect(a.missingBooks).toEqual([]);
  expect(a.partialBooks).toEqual([]);
  expect(a.dupCount).toBe(0);
  expect(a.badCount).toBe(0);
  expect(a.sameNameCount).toBe(0);
  expect(a.clean).toBe(true);
  expect(a.foodBatchCounts.batch27).toBe(36);
  expect(a.foodBatchCounts.batch26).toBe(36);
  expect(a.foodBatchCounts.batch25).toBe(36);
  expect(a.foodBatchCounts.sampleNoBatch).toBe(0);
  expect(a.batchTrackCells.length).toBe(324);
  a.batchTrackCells.forEach(c => expect(c.count).toBeGreaterThanOrEqual(3));
  expect(a.refTrackCount).toBe(1925);
  expect(a.cellSeqOneChecked).toBe(1925);
  expect(a.cellSeqOneIssueCount).toBe(0);
  expect(a.cellDescSampleChecked).toBe(1925);
  expect(a.cellDescSampleIssueCount).toBe(0);
  expect(a.cellDescShareChecked).toBe(1925);
  expect(a.cellDescShareIssueCount).toBe(0);
  expect(a.cellDescShareBadTotal).toBe(0);
  expect(a.cellDescSampleBadTotal).toBe(0);
  expect(a.cellDescTrackOrderChecked).toBe(1925);
  expect(a.cellDescTrackOrderIssueCount).toBe(0);
  expect(a.cellDescTrackOrderBadTotal).toBe(0);
  expect(a.cellSeqOneBadTotal).toBe(0);
  expect(a.text).toContain('批次与赛道逐格核对：二十七批乘十二赛道共324格');
  expect(a.text).toContain('格内样子说明赛道顺序复核：三百二十四格里共复核1925味次，格内样子说明赛道顺序都对得上');
  const html = ctx.asset422CardHTML('audit');
  expect(html).toContain('格内样子说明赛道顺序复核：三百二十四格里共复核1925味次');
  expect(html).toContain('min-height:44px');
  expect(html).not.toMatch(/GLB|LOD|PBR|glTF|实例化|引擎|模型口径|状态机/i);
  const sample = ctx.asset422CardHTML('sample27');
  expect(sample).toContain('食材册添新味 · 第二十七批');
  expect(sample).toContain('974味');
});

test('前面几册全缺：累计不虚报、324格补录暂缺明说', () => {
  const ctx = load(false);
  const s = ctx.asset422TrackSample27();
  expect(s.prevBatchCount).toBeNull();
  expect(s.cumulativeCount).toBeNull();
  expect(s.cumulativeFlavorCount).toBeNull();
  expect(s.packingCumulativeCount).toBeNull();
  expect(s.planText).toContain('二十七批合计先不报数');
  expect(s.planText).not.toContain('974味');
  const a = ctx.asset422ReuseAudit();
  expect(a.missingBooks.length).toBe(8);
  expect(a.clean).toBe(false);
  expect(a.batchTrackCells.length).toBe(324);
  expect(a.text).toContain('没对上的册格内样子说明赛道顺序数不到、暂缺');
});

test('现账已登记的第二十七批味照抽样编号合并，不重复登记', () => {
  const ctx = load(false);
  ctx.GAME.state.inventory.items = [['菌菇鸡汤锅底','5份','2份',2,'正常']];
  ctx.GAME.state.dishes = { menu: ['d1'], library: [
    { id: 'd1', name: '菌菇鸡汤锅', recipe: [
      { inv: '菌菇鸡汤锅底', qty: 1 }, { inv: '炭烤牛肋条串', qty: 1 }] }] };
  ctx.asset384Books = () => ([{ key: 'food', entries: [
    { id: 'xw-fod-protein-oldtripe-001', name: '菌菇鸡汤锅底',
      tierName: '近看细致', desc: '仓里建了档的一味。', tracks: [] }] }]);
  const s = ctx.asset422TrackSample27();
  expect(s.mergedCount).toBe(1);
  expect(s.newCount).toBe(35);
  const food = ctx.asset422Books().find(b => b.key === 'food');
  const hit = food.entries.filter(e => e.name === '菌菇鸡汤锅底');
  expect(hit.length).toBe(1);
  expect(hit[0].batch).toBe(27);
  expect(hit[0].id).toMatch(/^xw-fod-seasoning-[a-z]+-001$/);
  expect(s.batch27GapNames).toEqual(['炭烤牛肋条串']);
});
