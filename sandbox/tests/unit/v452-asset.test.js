/* 物件总册第五十三步 v4.52：九册复用核对再深一层
 * （600格格内编号无空格与编号无下划线逐格复核）、食材抽样第五十批
 * 36味。累计对账：前四十九批1775件=1766味+包装9件，
 * 本批36味无包装，合计1811件=1802味+包装9件；规划
 * 口径非现账、纯视觉不带经营数值、只读不落键。 */
import { test, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const PREV = ['383','384','386','387','388','390','391','392','394',
  '395','396','398','399','400','402','403','404','406','407','408',
  '410','411','412','414','415','416','418','419','420','422','423','424','426','427','428','430','431','432','434','435','436','438','439','440','442','443','444','446','447','448','450','451'];
const SRC = readFileSync(new URL('../../asset452.js', import.meta.url), 'utf8');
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

test('头尾标记 v4.52，只读不落键', () => {
  expect(SRC).toContain('物件总册第五十三步（sandbox/asset452.js）v4.52');
  expect(SRC).toContain('物件总册第五十三步结束 v4.52');
  expect(SRC).not.toMatch(/GAME\.state\.[A-Za-z_$][\w$]*\s*=[^=]/);
  expect(SRC).not.toMatch(/localStorage|sessionStorage/);
});

test('第五十批36味：每赛道至少三味、与前四十九批1775件不重名不重号', () => {
  const ctx = load(true);
  const s = ctx.asset452TrackSample50();
  expect(s.sampleCount).toBe(36);
  expect(s.packingCount).toBe(0);
  expect(s.tracks.length).toBe(12);
  s.tracks.forEach(t => expect(t.sampleCount).toBeGreaterThanOrEqual(3));
  expect(s.sharedCount).toBe(24);
  const prevLists = ['387','388','390','391','392','394','395','396','398',
    '399','400','402','403','404','406','407','408','410','411','412',
    '414','415','416','418','419','420','422','423','424','426','427','428','430','431','432','434','435','436','438','439','440','442','443','444','446','447','448','450','451'].map(n => ctx['ASSET' + n + '_SAMPLE']);
  const prevNames = prevLists.flatMap(l => l.map(x => x.name));
  const prevSlugs = prevLists.flatMap(l => l.map(x => x.slug));
  expect(prevNames.length).toBe(1775);
  expect(new Set(prevNames).size).toBe(1775);
  expect(ctx.ASSET452_SAMPLE.map(x => x.name)
    .filter(n => prevNames.includes(n))).toEqual([]);
  expect(ctx.ASSET452_SAMPLE.map(x => x.slug)
    .filter(n => prevSlugs.includes(n))).toEqual([]);
  expect(new Set(ctx.ASSET452_SAMPLE.map(x => x.name)).size).toBe(36);
  expect(new Set(ctx.ASSET452_SAMPLE.map(x => x.slug)).size).toBe(36);
  ctx.ASSET452_SAMPLE.forEach(x => expect(x.slug.length).toBeLessThanOrEqual(24));
});

test('累计对账：1775件=1766味+包装9件，本批后1811件=1802味+包装9件', () => {
  const ctx = load(true);
  const s = ctx.asset452TrackSample50();
  expect(s.prevBatchCount).toBe(1775);
  expect(s.cumulativeCount).toBe(1811);
  expect(s.packingCumulativeCount).toBe(9);
  expect(s.cumulativeFlavorCount).toBe(1802);
  expect(s.planText).toContain('规划参考，不是现账已经建好的数');
  expect(s.planText).toContain('五十批抽样加起来登记了1802味典型食材（另包装9件不算味）');
  expect(s.planText).toContain('不冒充整库建好');
  expect(s.mergedCount).toBe(0);
  expect(s.newCount).toBe(36);
  const food = ctx.asset452Books().find(b => b.key === 'food');
  expect(food.registered).toBe(1811);
  expect(food.entries.filter(e => e.batch === 49).length).toBe(36);
  expect(food.entries.filter(e => e.batch === 48).length).toBe(36);
  expect(food.entries.filter(e => e.batch === 47).length).toBe(36);
  expect(food.entries.filter(e => e.batch === 46).length).toBe(36);
  expect(food.entries.filter(e => e.batch === 45).length).toBe(36);
  expect(food.entries.filter(e => e.batch === 44).length).toBe(36);
  expect(food.entries.filter(e => e.batch === 43).length).toBe(36);
  expect(food.entries.filter(e => e.batch === 42).length).toBe(36);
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

test('九册核对第五十三步：600格、格内编号无空格与编号无下划线逐格复核', () => {
  const ctx = load(true);
  const a = ctx.asset452ReuseAudit();
  expect(a.missingBooks).toEqual([]);
  expect(a.partialBooks).toEqual([]);
  expect(a.dupCount).toBe(0);
  expect(a.badCount).toBe(0);
  expect(a.sameNameCount).toBe(0);
  expect(a.clean).toBe(true);
  expect(a.foodBatchCounts.batch50).toBe(36);
  expect(a.foodBatchCounts.batch49).toBe(36);
  expect(a.foodBatchCounts.batch48).toBe(36);
  expect(a.foodBatchCounts.batch47).toBe(36);
  expect(a.foodBatchCounts.batch46).toBe(36);
  expect(a.foodBatchCounts.batch45).toBe(36);
  expect(a.foodBatchCounts.batch44).toBe(36);
  expect(a.foodBatchCounts.batch43).toBe(36);
  expect(a.foodBatchCounts.batch42).toBe(36);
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
  expect(a.batchTrackCells.length).toBe(600);
  a.batchTrackCells.forEach(c => expect(c.count).toBeGreaterThanOrEqual(3));
  expect(a.refTrackCount).toBe(3321);
  expect(a.cellDescWholeChecked).toBe(3321);
  expect(a.cellDescWholeIssueCount).toBe(0);
  expect(a.cellDescLenChecked).toBe(3321);
  expect(a.cellSlugLenChecked).toBe(3321);
  expect(a.cellNameLenChecked).toBe(3321);
  expect(a.cellNameLenIssueCount).toBe(0);
  expect(a.cellTrackCountChecked).toBe(3321);
  expect(a.cellTrackCountIssueCount).toBe(0);
  expect(a.cellTrackCountBadTotal).toBe(0);
  expect(a.cellIdSegChecked).toBe(3321);
  expect(a.cellIdSegIssueCount).toBe(0);
  expect(a.cellIdSegBadTotal).toBe(0);
  expect(a.cellIdHeadChecked).toBe(3321);
  expect(a.cellIdHeadIssueCount).toBe(0);
  expect(a.cellIdHeadBadTotal).toBe(0);
  expect(a.cellSeqLenChecked).toBe(3321);
  expect(a.cellSeqLenIssueCount).toBe(0);
  expect(a.cellSeqLenBadTotal).toBe(0);
  expect(a.cellSlugCaseChecked).toBe(3321);
  expect(a.cellSlugCaseIssueCount).toBe(0);
  expect(a.cellSlugCaseBadTotal).toBe(0);
  expect(a.cellCatCaseChecked).toBe(3321);
  expect(a.cellCatCaseIssueCount).toBe(0);
  expect(a.cellCatCaseBadTotal).toBe(0);
  expect(a.cellCodeCaseChecked).toBe(3321);
  expect(a.cellCodeCaseIssueCount).toBe(0);
  expect(a.cellCodeCaseBadTotal).toBe(0);
  expect(a.cellCodeLenChecked).toBe(3321);
  expect(a.cellCodeLenIssueCount).toBe(0);
  expect(a.cellCodeLenBadTotal).toBe(0);
  expect(a.cellCatLenChecked).toBe(3321);
  expect(a.cellCatLenIssueCount).toBe(0);
  expect(a.cellCatLenBadTotal).toBe(0);
  expect(a.cellHeadLenChecked).toBe(3321);
  expect(a.cellHeadLenIssueCount).toBe(0);
  expect(a.cellHeadLenBadTotal).toBe(0);
  expect(a.cellNameLenBadTotal).toBe(0);
  expect(a.cellSlugLenIssueCount).toBe(0);
  expect(a.cellSlugLenBadTotal).toBe(0);
  expect(a.cellDescLenIssueCount).toBe(0);
  expect(a.cellDescLenBadTotal).toBe(0);
  expect(a.text).toContain('批次与赛道逐格核对：五十批乘十二赛道共600格');
  expect(a.text).toContain('格内编号连字符段数复核：六百格里共复核3321味次，格内编号连字符段数都对得上');
  expect(a.text).toContain('格内编号首段记号复核：六百格里共复核3321味次，格内编号首段记号都对得上');
  const html = ctx.asset452CardHTML('audit');
  expect(html).toContain('格内编号连字符段数复核：六百格里共复核3321味次');
  expect(html).toContain('格内编号首段记号复核：六百格里共复核3321味次');
  expect(a.text).toContain('格内编号末段序号位数复核：六百格里共复核3321味次，格内编号末段序号位数都对得上');
  expect(html).toContain('格内编号末段序号位数复核：六百格里共复核3321味次');
  expect(a.text).toContain('格内编号名段小写字母复核：六百格里共复核3321味次，格内编号名段小写字母都对得上');
  expect(html).toContain('格内编号名段小写字母复核：六百格里共复核3321味次');
  expect(a.text).toContain('格内编号类段小写字母复核：六百格里共复核3321味次，格内编号类段小写字母都对得上');
  expect(html).toContain('格内编号类段小写字母复核：六百格里共复核3321味次');
  expect(a.text).toContain('格内编号册码段小写字母复核：六百格里共复核3321味次，格内编号册码段小写字母都对得上');
  expect(html).toContain('格内编号册码段小写字母复核：六百格里共复核3321味次');
  expect(a.text).toContain('格内编号册码段长度复核：六百格里共复核3321味次，格内编号册码段长度都对得上');
  expect(html).toContain('格内编号册码段长度复核：六百格里共复核3321味次');
  expect(a.text).toContain('格内编号类段长度复核：六百格里共复核3321味次，格内编号类段长度都对得上');
  expect(html).toContain('格内编号类段长度复核：六百格里共复核3321味次');
  expect(a.text).toContain('格内编号首段长度复核：六百格里共复核3321味次，格内编号首段长度都对得上');
  expect(html).toContain('格内编号首段长度复核：六百格里共复核3321味次');
  expect(a.cellIdGapChecked).toBe(3321);
  expect(a.cellIdGapIssueCount).toBe(0);
  expect(a.cellIdGapBadTotal).toBe(0);
  expect(a.cellIdCaseChecked).toBe(3321);
  expect(a.cellIdCaseIssueCount).toBe(0);
  expect(a.cellIdCaseBadTotal).toBe(0);
  expect(a.text).toContain('格内编号段间无空段复核：六百格里共复核3321味次，格内编号段间无空段都对得上');
  expect(a.text).toContain('格内编号全段小写复核：六百格里共复核3321味次，格内编号全段小写都对得上');
  expect(html).toContain('格内编号段间无空段复核：六百格里共复核3321味次');
  expect(html).toContain('格内编号全段小写复核：六百格里共复核3321味次');
  expect(a.cellIdTailDigitChecked).toBe(3321);
  expect(a.cellIdTailDigitIssueCount).toBe(0);
  expect(a.cellIdTailDigitBadTotal).toBe(0);
  expect(a.cellIdHeadAlphaChecked).toBe(3321);
  expect(a.cellIdHeadAlphaIssueCount).toBe(0);
  expect(a.cellIdHeadAlphaBadTotal).toBe(0);
  expect(a.text).toContain('格内编号末段纯数字复核：六百格里共复核3321味次，格内编号末段纯数字都对得上');
  expect(a.text).toContain('格内编号首段纯小写字母复核：六百格里共复核3321味次，格内编号首段纯小写字母都对得上');
  expect(html).toContain('格内编号末段纯数字复核：六百格里共复核3321味次');
  expect(html).toContain('格内编号首段纯小写字母复核：六百格里共复核3321味次');
  expect(a.cellIdHyphenChecked).toBe(3321);
  expect(a.cellIdHyphenIssueCount).toBe(0);
  expect(a.cellIdHyphenBadTotal).toBe(0);
  expect(a.cellIdCharsetChecked).toBe(3321);
  expect(a.cellIdCharsetIssueCount).toBe(0);
  expect(a.cellIdCharsetBadTotal).toBe(0);
  expect(a.text).toContain('格内编号连字符个数复核：六百格里共复核3321味次，格内编号连字符个数都对得上');
  expect(a.text).toContain('格内编号字符复核：六百格里共复核3321味次，格内编号字符都对得上');
  expect(html).toContain('格内编号连字符个数复核：六百格里共复核3321味次');
  expect(html).toContain('格内编号字符复核：六百格里共复核3321味次');
  expect(a.cellIdEdgeChecked).toBe(3321);
  expect(a.cellIdEdgeIssueCount).toBe(0);
  expect(a.cellIdEdgeBadTotal).toBe(0);
  expect(a.cellIdDoubleChecked).toBe(3321);
  expect(a.cellIdDoubleIssueCount).toBe(0);
  expect(a.cellIdDoubleBadTotal).toBe(0);
  expect(a.text).toContain('格内编号首尾无连字符复核：六百格里共复核3321味次，格内编号首尾无连字符都对得上');
  expect(a.text).toContain('格内编号无连续连字符复核：六百格里共复核3321味次，格内编号无连续连字符都对得上');
  expect(html).toContain('格内编号首尾无连字符复核：六百格里共复核3321味次');
  expect(html).toContain('格内编号无连续连字符复核：六百格里共复核3321味次');
  expect(a.cellIdSpaceChecked).toBe(3321);
  expect(a.cellIdSpaceIssueCount).toBe(0);
  expect(a.cellIdSpaceBadTotal).toBe(0);
  expect(a.cellIdUnderChecked).toBe(3321);
  expect(a.cellIdUnderIssueCount).toBe(0);
  expect(a.cellIdUnderBadTotal).toBe(0);
  expect(a.text).toContain('格内编号无空格复核：六百格里共复核3321味次，格内编号无空格都对得上');
  expect(a.text).toContain('格内编号无下划线复核：六百格里共复核3321味次，格内编号无下划线都对得上');
  expect(html).toContain('格内编号无空格复核：六百格里共复核3321味次');
  expect(html).toContain('格内编号无下划线复核：六百格里共复核3321味次');
  expect(html).toContain('min-height:44px');
  expect(html).not.toMatch(/GLB|LOD|PBR|glTF|实例化|引擎|模型口径|状态机/i);
  const sample = ctx.asset452CardHTML('sample50');
  expect(sample).toContain('食材册添新味 · 第五十批');
  expect(sample).toContain('1802味');
});

test('前面几册全缺：累计不虚报、600格编号无空格暂缺明说', () => {
  const ctx = load(false);
  const s = ctx.asset452TrackSample50();
  expect(s.prevBatchCount).toBeNull();
  expect(s.cumulativeCount).toBeNull();
  expect(s.cumulativeFlavorCount).toBeNull();
  expect(s.packingCumulativeCount).toBeNull();
  expect(s.planText).toContain('五十批合计先不报数');
  expect(s.planText).not.toContain('1802味');
  const a = ctx.asset452ReuseAudit();
  expect(a.missingBooks.length).toBe(8);
  expect(a.clean).toBe(false);
  expect(a.batchTrackCells.length).toBe(600);
  expect(a.text).toContain('没对上的册格内编号末段序号位数数不到、暂缺');
  expect(a.text).toContain('没对上的册格内编号名段小写字母数不到、暂缺');
  expect(a.text).toContain('没对上的册格内编号类段小写字母数不到、暂缺');
  expect(a.text).toContain('没对上的册格内编号册码段小写字母数不到、暂缺');
  expect(a.text).toContain('没对上的册格内编号册码段长度数不到、暂缺');
  expect(a.text).toContain('没对上的册格内编号类段长度数不到、暂缺');
  expect(a.text).toContain('没对上的册格内编号首段长度数不到、暂缺');
  expect(a.text).toContain('没对上的册格内编号段间无空段数不到、暂缺');
  expect(a.text).toContain('没对上的册格内编号全段小写数不到、暂缺');
  expect(a.text).toContain('没对上的册格内编号末段纯数字数不到、暂缺');
  expect(a.text).toContain('没对上的册格内编号首段纯小写字母数不到、暂缺');
  expect(a.text).toContain('没对上的册格内编号连字符个数数不到、暂缺');
  expect(a.text).toContain('没对上的册格内编号字符数不到、暂缺');
  expect(a.text).toContain('没对上的册格内编号首尾无连字符数不到、暂缺');
  expect(a.text).toContain('没对上的册格内编号无连续连字符数不到、暂缺');
  expect(a.text).toContain('没对上的册格内编号无空格数不到、暂缺');
  expect(a.text).toContain('没对上的册格内编号无下划线数不到、暂缺');
});

test('现账已登记的第五十批味照抽样编号合并，不重复登记', () => {
  const ctx = load(false);
  ctx.GAME.state.inventory.items = [['酸菜白肉锅底盘','5份','2份',2,'正常']];
  ctx.GAME.state.dishes = { menu: ['d1'], library: [
    { id: 'd1', name: '酸菜白肉锅', recipe: [
      { inv: '酸菜白肉锅底盘', qty: 1 }, { inv: '现切牛板腱盘', qty: 1 }] }] };
  ctx.asset384Books = () => ([{ key: 'food', entries: [
    { id: 'xw-fod-protein-oldblade-001', name: '酸菜白肉锅底盘',
      tierName: '近看细致', desc: '仓里建了档的一味。', tracks: [] }] }]);
  const s = ctx.asset452TrackSample50();
  expect(s.mergedCount).toBe(1);
  expect(s.newCount).toBe(35);
  const food = ctx.asset452Books().find(b => b.key === 'food');
  const hit = food.entries.filter(e => e.name === '酸菜白肉锅底盘');
  expect(hit.length).toBe(1);
  expect(hit[0].batch).toBe(50);
  expect(hit[0].id).toBe('xw-fod-seasoning-sourcabbageporkbase-001');
  expect(s.batch50GapNames).toEqual(['现切牛板腱盘']);
});
