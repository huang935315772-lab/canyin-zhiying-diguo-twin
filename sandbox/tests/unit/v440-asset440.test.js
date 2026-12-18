/* 物件总册第四十四步 v4.40：九册复用核对再深一层
 * （492格格内编号名段小写字母与类段小写字母逐格复核）、食材抽样第四十一批
 * 36味。累计对账：前四十批1451件=1442味+包装9件，
 * 本批36味无包装，合计1487件=1478味+包装9件；规划
 * 口径非现账、纯视觉不带经营数值、只读不落键。 */
import { test, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const PREV = ['383','384','386','387','388','390','391','392','394',
  '395','396','398','399','400','402','403','404','406','407','408',
  '410','411','412','414','415','416','418','419','420','422','423','424','426','427','428','430','431','432','434','435','436','438','439'];
const SRC = readFileSync(new URL('../../asset440.js', import.meta.url), 'utf8');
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

test('头尾标记 v4.40，只读不落键', () => {
  expect(SRC).toContain('物件总册第四十四步（sandbox/asset440.js）v4.40');
  expect(SRC).toContain('物件总册第四十四步结束 v4.40');
  expect(SRC).not.toMatch(/GAME\.state\.[A-Za-z_$][\w$]*\s*=[^=]/);
  expect(SRC).not.toMatch(/localStorage|sessionStorage/);
});

test('第四十一批36味：每赛道至少三味、与前四十批1451件不重名不重号', () => {
  const ctx = load(true);
  const s = ctx.asset440TrackSample41();
  expect(s.sampleCount).toBe(36);
  expect(s.packingCount).toBe(0);
  expect(s.tracks.length).toBe(12);
  s.tracks.forEach(t => expect(t.sampleCount).toBeGreaterThanOrEqual(3));
  expect(s.sharedCount).toBe(24);
  const prevLists = ['387','388','390','391','392','394','395','396','398',
    '399','400','402','403','404','406','407','408','410','411','412',
    '414','415','416','418','419','420','422','423','424','426','427','428','430','431','432','434','435','436','438','439'].map(n => ctx['ASSET' + n + '_SAMPLE']);
  const prevNames = prevLists.flatMap(l => l.map(x => x.name));
  const prevSlugs = prevLists.flatMap(l => l.map(x => x.slug));
  expect(prevNames.length).toBe(1451);
  expect(new Set(prevNames).size).toBe(1451);
  expect(ctx.ASSET440_SAMPLE.map(x => x.name)
    .filter(n => prevNames.includes(n))).toEqual([]);
  expect(ctx.ASSET440_SAMPLE.map(x => x.slug)
    .filter(n => prevSlugs.includes(n))).toEqual([]);
  expect(new Set(ctx.ASSET440_SAMPLE.map(x => x.name)).size).toBe(36);
  expect(new Set(ctx.ASSET440_SAMPLE.map(x => x.slug)).size).toBe(36);
  ctx.ASSET440_SAMPLE.forEach(x => expect(x.slug.length).toBeLessThanOrEqual(24));
});

test('累计对账：1451件=1442味+包装9件，本批后1487件=1478味+包装9件', () => {
  const ctx = load(true);
  const s = ctx.asset440TrackSample41();
  expect(s.prevBatchCount).toBe(1451);
  expect(s.cumulativeCount).toBe(1487);
  expect(s.packingCumulativeCount).toBe(9);
  expect(s.cumulativeFlavorCount).toBe(1478);
  expect(s.planText).toContain('规划参考，不是现账已经建好的数');
  expect(s.planText).toContain('四十一批抽样加起来登记了1478味典型食材（另包装9件不算味）');
  expect(s.planText).toContain('不冒充整库建好');
  expect(s.mergedCount).toBe(0);
  expect(s.newCount).toBe(36);
  const food = ctx.asset440Books().find(b => b.key === 'food');
  expect(food.registered).toBe(1487);
  expect(food.entries.filter(e => e.batch === 41).length).toBe(36);
  expect(food.entries.filter(e => e.batch === 40).length).toBe(36);
  expect(food.entries.filter(e => e.batch === 39).length).toBe(36);
  expect(food.entries.filter(e => e.batch === 38).length).toBe(36);
  expect(food.entries.filter(e => e.batch === 37).length).toBe(36);
  expect(food.entries.filter(e => e.batch === 36).length).toBe(36);
  expect(food.entries.filter(e => e.batch === 35).length).toBe(36);
  expect(food.entries.filter(e => e.batch === 34).length).toBe(36);
  expect(food.entries.filter(e => e.batch === 33).length).toBe(36);
  expect(food.entries.filter(e => e.batch === 32).length).toBe(36);
  expect(food.entries.filter(e => e.batch === 31).length).toBe(36);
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
  const prev31 = food.entries.filter(e => e.name === '藤椒牛油火锅汤底');
  expect(prev31.length).toBe(1);
  expect(prev31[0].id).toBe('xw-fod-seasoning-rattanpepperhotpotbase-001');
  expect(prev31[0].batch).toBe(31);
});

test('九册核对第四十四步：492格、格内编号名段小写字母与类段小写字母逐格复核', () => {
  const ctx = load(true);
  const a = ctx.asset440ReuseAudit();
  expect(a.missingBooks).toEqual([]);
  expect(a.partialBooks).toEqual([]);
  expect(a.dupCount).toBe(0);
  expect(a.badCount).toBe(0);
  expect(a.sameNameCount).toBe(0);
  expect(a.clean).toBe(true);
  expect(a.foodBatchCounts.batch41).toBe(36);
  expect(a.foodBatchCounts.batch40).toBe(36);
  expect(a.foodBatchCounts.batch39).toBe(36);
  expect(a.foodBatchCounts.batch38).toBe(36);
  expect(a.foodBatchCounts.batch37).toBe(36);
  expect(a.foodBatchCounts.batch36).toBe(36);
  expect(a.foodBatchCounts.batch35).toBe(36);
  expect(a.foodBatchCounts.batch34).toBe(36);
  expect(a.foodBatchCounts.batch33).toBe(36);
  expect(a.foodBatchCounts.batch32).toBe(36);
  expect(a.foodBatchCounts.batch31).toBe(36);
  expect(a.foodBatchCounts.batch30).toBe(36);
  expect(a.foodBatchCounts.sampleNoBatch).toBe(0);
  expect(a.batchTrackCells.length).toBe(492);
  a.batchTrackCells.forEach(c => expect(c.count).toBeGreaterThanOrEqual(3));
  expect(a.refTrackCount).toBe(2781);
  expect(a.cellDescWholeChecked).toBe(2781);
  expect(a.cellDescWholeIssueCount).toBe(0);
  expect(a.cellDescLenChecked).toBe(2781);
  expect(a.cellSlugLenChecked).toBe(2781);
  expect(a.cellNameLenChecked).toBe(2781);
  expect(a.cellNameLenIssueCount).toBe(0);
  expect(a.cellTrackCountChecked).toBe(2781);
  expect(a.cellTrackCountIssueCount).toBe(0);
  expect(a.cellTrackCountBadTotal).toBe(0);
  expect(a.cellIdSegChecked).toBe(2781);
  expect(a.cellIdSegIssueCount).toBe(0);
  expect(a.cellIdSegBadTotal).toBe(0);
  expect(a.cellIdHeadChecked).toBe(2781);
  expect(a.cellIdHeadIssueCount).toBe(0);
  expect(a.cellIdHeadBadTotal).toBe(0);
  expect(a.cellSeqLenChecked).toBe(2781);
  expect(a.cellSeqLenIssueCount).toBe(0);
  expect(a.cellSeqLenBadTotal).toBe(0);
  expect(a.cellSlugCaseChecked).toBe(2781);
  expect(a.cellSlugCaseIssueCount).toBe(0);
  expect(a.cellSlugCaseBadTotal).toBe(0);
  expect(a.cellCatCaseChecked).toBe(2781);
  expect(a.cellCatCaseIssueCount).toBe(0);
  expect(a.cellCatCaseBadTotal).toBe(0);
  expect(a.cellNameLenBadTotal).toBe(0);
  expect(a.cellSlugLenIssueCount).toBe(0);
  expect(a.cellSlugLenBadTotal).toBe(0);
  expect(a.cellDescLenIssueCount).toBe(0);
  expect(a.cellDescLenBadTotal).toBe(0);
  expect(a.text).toContain('批次与赛道逐格核对：四十一批乘十二赛道共492格');
  expect(a.text).toContain('格内编号连字符段数复核：四百九十二格里共复核2781味次，格内编号连字符段数都对得上');
  expect(a.text).toContain('格内编号首段记号复核：四百九十二格里共复核2781味次，格内编号首段记号都对得上');
  const html = ctx.asset440CardHTML('audit');
  expect(html).toContain('格内编号连字符段数复核：四百九十二格里共复核2781味次');
  expect(html).toContain('格内编号首段记号复核：四百九十二格里共复核2781味次');
  expect(a.text).toContain('格内编号末段序号位数复核：四百九十二格里共复核2781味次，格内编号末段序号位数都对得上');
  expect(html).toContain('格内编号末段序号位数复核：四百九十二格里共复核2781味次');
  expect(a.text).toContain('格内编号名段小写字母复核：四百九十二格里共复核2781味次，格内编号名段小写字母都对得上');
  expect(html).toContain('格内编号名段小写字母复核：四百九十二格里共复核2781味次');
  expect(a.text).toContain('格内编号类段小写字母复核：四百九十二格里共复核2781味次，格内编号类段小写字母都对得上');
  expect(html).toContain('格内编号类段小写字母复核：四百九十二格里共复核2781味次');
  expect(html).toContain('min-height:44px');
  expect(html).not.toMatch(/GLB|LOD|PBR|glTF|实例化|引擎|模型口径|状态机/i);
  const sample = ctx.asset440CardHTML('sample41');
  expect(sample).toContain('食材册添新味 · 第四十一批');
  expect(sample).toContain('1478味');
});

test('前面几册全缺：累计不虚报、492格编号类段小写字母暂缺明说', () => {
  const ctx = load(false);
  const s = ctx.asset440TrackSample41();
  expect(s.prevBatchCount).toBeNull();
  expect(s.cumulativeCount).toBeNull();
  expect(s.cumulativeFlavorCount).toBeNull();
  expect(s.packingCumulativeCount).toBeNull();
  expect(s.planText).toContain('四十一批合计先不报数');
  expect(s.planText).not.toContain('1478味');
  const a = ctx.asset440ReuseAudit();
  expect(a.missingBooks.length).toBe(8);
  expect(a.clean).toBe(false);
  expect(a.batchTrackCells.length).toBe(492);
  expect(a.text).toContain('没对上的册格内编号末段序号位数数不到、暂缺');
  expect(a.text).toContain('没对上的册格内编号名段小写字母数不到、暂缺');
  expect(a.text).toContain('没对上的册格内编号类段小写字母数不到、暂缺');
});

test('现账已登记的第四十一批味照抽样编号合并，不重复登记', () => {
  const ctx = load(false);
  ctx.GAME.state.inventory.items = [['胡椒猪肚火锅底','5份','2份',2,'正常']];
  ctx.GAME.state.dishes = { menu: ['d1'], library: [
    { id: 'd1', name: '酸菜白肉锅', recipe: [
      { inv: '胡椒猪肚火锅底', qty: 1 }, { inv: '潮汕牛肉丸拼盘', qty: 1 }] }] };
  ctx.asset384Books = () => ([{ key: 'food', entries: [
    { id: 'xw-fod-protein-oldblade-001', name: '胡椒猪肚火锅底',
      tierName: '近看细致', desc: '仓里建了档的一味。', tracks: [] }] }]);
  const s = ctx.asset440TrackSample41();
  expect(s.mergedCount).toBe(1);
  expect(s.newCount).toBe(35);
  const food = ctx.asset440Books().find(b => b.key === 'food');
  const hit = food.entries.filter(e => e.name === '胡椒猪肚火锅底');
  expect(hit.length).toBe(1);
  expect(hit[0].batch).toBe(41);
  expect(hit[0].id).toBe('xw-fod-seasoning-pepperporktripepot-001');
  expect(s.batch41GapNames).toEqual(['潮汕牛肉丸拼盘']);
});
