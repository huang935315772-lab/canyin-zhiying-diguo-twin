/* 物件总册第二十六步 v4.16 测试：九册复用核对深化一小步
 * （收齐九册、重号/错册/同名分清同册与跨册/样子细致程度/
 * 样子说明待补/食材批次账查得出、账上点得到与只登记
 * 样子按册分开报、样子说明缺口按册列、复用实证分多
 * 赛道共用与多处取用两类、册间引用完整性（赛道引用
 * 对不上/抽样没写赛道/跨册引用组）、编号连续性缺口
 * 按册列清单、没对上的册明说暂缺不拿零
 * 冒充）、食材赛道专属抽样第二十三批（与前二十二批八百零三
 * 味不重名、统一
 * 编号去重、现账已登记的沿用原编号、规划口径明说非
 * 现账、菜单调用缺口只读）、纯看样子不带经营数值、
 * 只读不落键、界面无架构词。 */
import { test, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const SRC = readFileSync(new URL('../../asset416.js', import.meta.url), 'utf8');
const SRC412 = readFileSync(new URL('../../asset412.js', import.meta.url), 'utf8');
const SRC414 = readFileSync(new URL('../../asset414.js', import.meta.url), 'utf8');
const SRC415 = readFileSync(new URL('../../asset415.js', import.meta.url), 'utf8');
const SRC411 = readFileSync(new URL('../../asset411.js', import.meta.url), 'utf8');
const SRC410 = readFileSync(new URL('../../asset410.js', import.meta.url), 'utf8');
const SRC408 = readFileSync(new URL('../../asset408.js', import.meta.url), 'utf8');
const SRC406 = readFileSync(new URL('../../asset406.js', import.meta.url), 'utf8');
const SRC407 = readFileSync(new URL('../../asset407.js', import.meta.url), 'utf8');
const SRC404 = readFileSync(new URL('../../asset404.js', import.meta.url), 'utf8');
const SRC383 = readFileSync(new URL('../../asset383.js', import.meta.url), 'utf8');
const SRC384 = readFileSync(new URL('../../asset384.js', import.meta.url), 'utf8');
const SRC386 = readFileSync(new URL('../../asset386.js', import.meta.url), 'utf8');
const SRC387 = readFileSync(new URL('../../asset387.js', import.meta.url), 'utf8');
const SRC388 = readFileSync(new URL('../../asset388.js', import.meta.url), 'utf8');
const SRC390 = readFileSync(new URL('../../asset390.js', import.meta.url), 'utf8');
const SRC391 = readFileSync(new URL('../../asset391.js', import.meta.url), 'utf8');
const SRC392 = readFileSync(new URL('../../asset392.js', import.meta.url), 'utf8');
const SRC394 = readFileSync(new URL('../../asset394.js', import.meta.url), 'utf8');
const SRC395 = readFileSync(new URL('../../asset395.js', import.meta.url), 'utf8');
const SRC396 = readFileSync(new URL('../../asset396.js', import.meta.url), 'utf8');
const SRC398 = readFileSync(new URL('../../asset398.js', import.meta.url), 'utf8');
const SRC399 = readFileSync(new URL('../../asset399.js', import.meta.url), 'utf8');
const SRC400 = readFileSync(new URL('../../asset400.js', import.meta.url), 'utf8');
const SRC402 = readFileSync(new URL('../../asset402.js', import.meta.url), 'utf8');
const SRC403 = readFileSync(new URL('../../asset403.js', import.meta.url), 'utf8');

function load(fixtures, withPrev) {
  const ctx = { console };
  vm.createContext(ctx);
  if (withPrev) {
    vm.runInContext(SRC383, ctx);
    vm.runInContext(SRC384, ctx);
    vm.runInContext(SRC386, ctx);
    vm.runInContext(SRC387, ctx);
    vm.runInContext(SRC388, ctx);
    vm.runInContext(SRC390, ctx);
    vm.runInContext(SRC391, ctx);
    vm.runInContext(SRC392, ctx);
    vm.runInContext(SRC394, ctx);
    vm.runInContext(SRC395, ctx);
    vm.runInContext(SRC396, ctx);
    vm.runInContext(SRC398, ctx);
    vm.runInContext(SRC399, ctx);
    vm.runInContext(SRC400, ctx);
    vm.runInContext(SRC402, ctx);
    vm.runInContext(SRC403, ctx);
    vm.runInContext(SRC404, ctx);
    vm.runInContext(SRC406, ctx);
    vm.runInContext(SRC407, ctx);
    vm.runInContext(SRC408, ctx);
    vm.runInContext(SRC410, ctx);
    vm.runInContext(SRC411, ctx);
    vm.runInContext(SRC412, ctx);
    vm.runInContext(SRC414, ctx);
    vm.runInContext(SRC415, ctx);
  }
  vm.runInContext(SRC, ctx);
  Object.assign(ctx, fixtures || {});
  return ctx;
}
function fullFixtures() {
  return {
    GAME: { state: {
      time: { day: 215 },
      stores: { list: [
        { id: 's1', name: '行无疆·广州1店', status: '营业中', area: 60,
          decor3d: { items: [{ id: 'stove' }, { id: 'table' }],
            sign: 'brandGlow',
            style: { wall: 'greenPanel', floor: 'oakFloor' } } },
        { id: 's2', name: '行无疆·广州2店', status: '营业中', area: 60,
          decor3d: { items: [{ id: 'stove' }], sign: 'neonTube',
            style: { wall: 'greenPanel', floor: 'greyStone' } } },
        { id: 's3', name: '筹备店', status: '筹备中' },
      ] },
      inventory: { items: [
        ['牛腩', '38份', '6份', 6, '正常'],
        ['青菜', '20份', '8份', 2, '偏低'],
        ['牛奶', '12份', '4份', 3, '正常'],
        ['豆腐', '10份', '3份', 2, '正常'],
        ['木耳', '8份', '2份', 2, '正常'],
        ['木耳', '1份', '1份', 1, '正常'], // 同名只算一味
        ['香菜', '5份', '2份', 2, '正常'],
        ['冬瓜', '9份', '3份', 3, '正常'],
        ['白菜', '7份', '2份', 2, '正常'],
      ] },
      dishes: {
        menu: ['d1', 'd2', 'd4', 'dX'],
        library: [
          { id: 'd1', name: '招牌牛腩煲', recipe: [
            { inv: '牛腩', qty: 2 }, { inv: '番茄', qty: 1 },
            { inv: '金针菇', qty: 1 } ] },
          { id: 'd2', name: '拿铁', recipe: [
            { inv: '咖啡豆', qty: 0.2 }, { inv: '牛奶', qty: 1 } ] },
          { id: 'd4', name: '白桃乌龙', recipe: [
            { inv: '白桃', qty: 1 }, { inv: '乌龙茶', qty: 0.1 },
            { inv: '凉皮', qty: 1 } ] },
          { id: 'd3', name: '没上菜单的菜', recipe: [
            { inv: '松露', qty: 1 } ] },
        ],
      },
    } },
    DECOR3D_CATALOG: [
      { id: 'stove', name: '灶台', cat: 'kitchen', price: 12800, comfort: 0.1 },
      { id: 'fridge', name: '冷柜', cat: 'kitchen', price: 9800, comfort: 0.1 },
      { id: 'table', name: '餐桌', cat: 'seats', price: 1200, comfort: 0.2 },
      { id: 'booth', name: '卡座', cat: 'seats', price: 3600, comfort: 0.3 },
    ],
    DECOR3D_TIERS: [
      { id: 'small', name: '小型', areaMin: 0, areaMax: 50 },
      { id: 'standard', name: '标准', areaMin: 50, areaMax: 100 },
    ],
    DECOR3D_WALL_STYLES: [
      { id: 'warmPlaster', name: '暖白抹灰', price: 0, comfort: 0 },
      { id: 'greenPanel', name: '墨绿墙板', price: 12800, comfort: 0.16 },
    ],
    DECOR3D_FLOOR_STYLES: [
      { id: 'oakFloor', name: '原木地板', price: 0, comfort: 0 },
      { id: 'greyStone', name: '浅灰石材', price: 18800, comfort: 0.2 },
    ],
    DECOR3D_SIGN_STYLES: [
      { id: 'brandGlow', name: '品牌发光字', price: 0, comfort: 0 },
      { id: 'neonTube', name: '霓虹灯管字', price: 12800, comfort: 0.13 },
    ],
  };
}
function bookOf(ctx, key) {
  return ctx.asset416Books().find((b) => b.key === key);
}

test('头尾标记 v4.16，源码不写账不落键、不调清洗补种子的入口', () => {
  expect(SRC).toContain('物件总册第二十六步（sandbox/asset416.js）v4.16');
  expect(SRC).toContain('物件总册第二十六步结束 v4.16');
  expect(SRC).not.toMatch(/GAME\.state\.[A-Za-z_$][\w$]*\s*=[^=]/);
  expect(SRC).not.toMatch(/localStorage|sessionStorage/);
  expect(SRC).not.toMatch(/ingredient382View\(|ingredient380View\(|decor3dStyleOf\(|decor3dSignOf\(/);
});

test('九册复用核对：九册收齐、编号无重号无错册、复用点得到', () => {
  const ctx = load(fullFixtures(), true);
  const books = ctx.asset416Books();
  expect(books.map((b) => b.key)).toEqual([
    'character', 'food', 'equipment', 'furniture', 'vehicle',
    'building', 'environment', 'prop', 'vfx']);
  expect(books.map((b) => b.name)).toEqual([
    '人物册', '食材册', '设备册', '家具册', '车辆册',
    '建筑册', '环境册', '道具册', '特效册']);
  books.forEach((b) => {
    expect(b.registered).toBe(b.entries.length);
    expect(b.registered).toBeGreaterThan(0);
    b.entries.forEach((e) => {
      expect(e.idOk).toBe(true);
      expect(ctx.asset416IdCheck(e.id, b.key)).toMatchObject({ bookKey: b.key });
      expect(ctx.asset383IdParse(e.id)).toMatchObject({ libKey: b.key });
      // 纯看样子不带经营数值
      expect(e.price).toBeUndefined();
      expect(e.comfort).toBeUndefined();
      expect(e.qty).toBeUndefined();
    });
  });
  const a = ctx.asset416ReuseAudit();
  expect(a.missingBooks).toEqual([]);
  expect(a.partialBooks).toEqual([]);
  expect(a.dupCount).toBe(0);
  expect(a.badCount).toBe(0);
  expect(a.sameNameCount).toBe(0);
  expect(a.tierMissingCount).toBe(0);
  expect(a.clean).toBe(true);
  expect(a.registered).toBe(books.reduce((s, b) => s + b.registered, 0));
  expect(a.checkText).toContain('没有重号');
  expect(a.checkText).toContain('册子都对齐了');
  const tierSum = Object.values(a.tierCounts).reduce((s, n) => s + n, 0);
  expect(tierSum).toBe(a.poolCount);
  // 深化一小步：食材二十三批批次账、账上点得到与只登记样子
  // 按册分开报、样子说明缺口按册列、复用实证分两类
  expect(a.foodBatchCounts).toEqual(
    { batch1: 47, batch2: 36, batch3: 36, batch4: 36, batch5: 36, batch6: 36, batch7: 36, batch8: 36, batch9: 36, batch10: 36, batch11: 36, batch12: 36, batch13: 36, batch14: 36, batch15: 36, batch16: 36, batch17: 36, batch18: 36, batch19: 36, batch20: 36, batch21: 36, batch22: 36, batch23: 36, sampleNoBatch: 0 });
  expect(a.pointedByBook.length).toBe(9);
  a.pointedByBook.forEach((r) => {
    const b = books.find((x) => x.key === r.key);
    expect(r.pointedCount + r.shapeOnlyCount).toBe(b.entries.length);
  });
  expect(a.pointedByBook.reduce((n, r) => n + r.pointedCount, 0))
    .toBe(a.pointedCount);
  expect(a.descGapsByBook.reduce((n, r) => n + r.gapCount, 0))
    .toBe(a.descMissingCount);
  expect(a.reuseTrackCount).toBeGreaterThanOrEqual(543);
  expect(a.reusePlaceCount).toBeGreaterThan(0);
  expect(a.text).toContain('复用实证分两类');
  expect(a.pointedCount + a.shapeOnlyCount).toBe(a.poolCount);
  expect(a.pointedCount).toBeGreaterThan(0);
  expect(a.text).toContain('只登记样子不算毛病、也不冒充账上在用');
  expect(a.text).toContain('食材抽样第一批47味、第二批36味、第三批36味、第四批36味、第五批36味、第六批36味、第七批36味、第八批36味、第九批36味、第十批36味、第十一批36味、第十二批36味、第十三批36味、第十四批36味、第十五批36味、第十六批36味、第十七批36味、第十八批36味、第十九批36味、第二十批36味、第二十一批36味、第二十二批36味、第二十三批36味');
  // 深化一层：册间引用完整性与编号连续性缺口清单
  expect(a.refTrackCount).toBe(1684);
  expect(a.refDanglingCount).toBe(0);
  expect(a.sampleNoTrackCount).toBe(0);
  expect(a.refCrossBookCount).toBe(0);
  expect(a.seqGapTotal).toBe(0);
  expect(a.seqGapGroupCount).toBe(0);
  expect(a.seqGapsByBook).toEqual([]);
  expect(a.text).toContain('册间引用核对：食材写明赛道引用1684处，都对得上十二赛道');
  expect(a.text).toContain('编号连续性：已摆出的件同一编号前段下序号从001起无缺号');
  expect(a.tierGapTotal).toBe(0);
  expect(a.tierGapsByBook).toEqual([]);
  expect(a.idCrossBookCount).toBe(0);
  expect(a.descMissingCount).toBeGreaterThan(0);
  expect(a.checkText).toContain('样子说明还没写明，摆出来待补，不挡照编号取用');
  // 复用实证：同一种墙面两家店、同一台灶台两家店摆、
  // 牛奶与豆腐多赛道共用，都是同一编号
  const proofNames = a.reuseProof.map((r) => r.name);
  expect(a.reuseProofCount).toBeGreaterThanOrEqual(proofNames.length);
  expect(ctx.asset416View().dateText).toMatch(/年.*月.*日/);
});

test('复用实证点名：墙面、灶台、多赛道共用的味', () => {
  const ctx = load(fullFixtures(), true);
  // 点名上限之外也算数：照全池核对这几件确实多处取用
  const pool = ctx.asset416Books().flatMap((b) => b.entries);
  const wall = pool.find((e) => e.name === '墨绿墙板');
  expect(wall.count).toBe(2);
  expect(wall.examples).toEqual(['行无疆·广州1店', '行无疆·广州2店']);
  const stove = pool.find((e) => e.name === '灶台');
  expect(stove.count).toBe(2);
  expect(pool.filter((e) => e.name === '牛奶').length).toBe(1);
  expect(pool.find((e) => e.name === '牛奶').tracks.length).toBeGreaterThan(1);
  expect(pool.filter((e) => e.name === '豆腐').length).toBe(1);
  expect(pool.find((e) => e.name === '豆腐').tracks)
    .toEqual(['火锅', '中餐', '中式快餐']);
  expect(pool.filter((e) => e.name === '木耳').length).toBe(1);
  expect(pool.find((e) => e.name === '木耳').tracks)
    .toEqual(['中餐', '火锅', '中式快餐']);
  expect(pool.filter((e) => e.name === '金针菇').length).toBe(1);
  expect(pool.find((e) => e.name === '金针菇').tracks)
    .toEqual(['烧烤', '火锅', '中餐']);
  expect(pool.filter((e) => e.name === '香菜').length).toBe(1);
  expect(pool.find((e) => e.name === '香菜').tracks)
    .toEqual(['火锅', '中餐', '烧烤']);
  expect(pool.filter((e) => e.name === '白桃').length).toBe(1);
  expect(pool.find((e) => e.name === '白桃').tracks)
    .toEqual(['茶饮', '甜品']);
  expect(pool.filter((e) => e.name === '海带结').length).toBe(1);
  expect(pool.find((e) => e.name === '海带结').tracks)
    .toEqual(['火锅', '中餐', '烧烤']);
  expect(pool.filter((e) => e.name === '冬瓜').length).toBe(1);
  expect(pool.find((e) => e.name === '冬瓜').tracks)
    .toEqual(['中餐', '火锅', '中式快餐']);
  expect(pool.filter((e) => e.name === '石榴').length).toBe(1);
  expect(pool.find((e) => e.name === '石榴').tracks)
    .toEqual(['茶饮', '甜品']);
});

test('抽样第二十三批：36味、每赛道至少三味、与前二十二批803味不重名、共用去重', () => {
  const ctx = load(fullFixtures(), true);
  const s = ctx.asset416TrackSample23();
  expect(s.tracks.length).toBe(12);
  expect(s.tracks.map((t) => t.name)).toEqual([
    '火锅', '烧烤', '中餐', '西餐', '日料', '韩餐',
    '咖啡', '甜品', '烘焙', '汉堡炸鸡', '茶饮', '中式快餐']);
  s.tracks.forEach((t) => expect(t.sampleCount).toBeGreaterThanOrEqual(3));
  expect(s.sampleCount).toBe(36);
  expect(s.sharedCount).toBeGreaterThanOrEqual(20);
  expect(s.sharedNames).toContain('盐煎肉');
  expect(s.sharedNames).toContain('盐煎肉饭');
  expect(s.sharedCount).toBe(26);
  expect(s.packingCount).toBe(0); // 第二十三批无包装消耗
  // 与前二十二批八百零三味不重名、不重号
  const prevNames = ctx.ASSET387_SAMPLE.concat(
    ctx.ASSET388_SAMPLE, ctx.ASSET390_SAMPLE, ctx.ASSET391_SAMPLE,
    ctx.ASSET392_SAMPLE, ctx.ASSET394_SAMPLE, ctx.ASSET395_SAMPLE, ctx.ASSET396_SAMPLE, ctx.ASSET398_SAMPLE, ctx.ASSET399_SAMPLE, ctx.ASSET400_SAMPLE, ctx.ASSET402_SAMPLE, ctx.ASSET403_SAMPLE, ctx.ASSET404_SAMPLE, ctx.ASSET406_SAMPLE, ctx.ASSET407_SAMPLE, ctx.ASSET408_SAMPLE, ctx.ASSET410_SAMPLE, ctx.ASSET411_SAMPLE, ctx.ASSET412_SAMPLE, ctx.ASSET414_SAMPLE, ctx.ASSET415_SAMPLE)
    .map((x) => x.name);
  expect(prevNames.length).toBe(803);
  const twentyFirstNames = ctx.ASSET416_SAMPLE.map((x) => x.name);
  expect(twentyFirstNames.filter((n) => prevNames.includes(n))).toEqual([]);
  const prevSlugs = ctx.ASSET387_SAMPLE.concat(
    ctx.ASSET388_SAMPLE, ctx.ASSET390_SAMPLE, ctx.ASSET391_SAMPLE,
    ctx.ASSET392_SAMPLE, ctx.ASSET394_SAMPLE, ctx.ASSET395_SAMPLE, ctx.ASSET396_SAMPLE, ctx.ASSET398_SAMPLE, ctx.ASSET399_SAMPLE, ctx.ASSET400_SAMPLE, ctx.ASSET402_SAMPLE, ctx.ASSET403_SAMPLE, ctx.ASSET404_SAMPLE, ctx.ASSET406_SAMPLE, ctx.ASSET407_SAMPLE, ctx.ASSET408_SAMPLE, ctx.ASSET410_SAMPLE, ctx.ASSET411_SAMPLE, ctx.ASSET412_SAMPLE, ctx.ASSET414_SAMPLE, ctx.ASSET415_SAMPLE)
    .map((x) => x.slug);
  expect(ctx.ASSET416_SAMPLE.map((x) => x.slug)
    .filter((n) => prevSlugs.includes(n))).toEqual([]);
  expect(new Set(twentyFirstNames).size).toBe(36);
  expect(new Set(ctx.ASSET416_SAMPLE.map((x) => x.slug)).size).toBe(36);
  // 规划口径明说非现账、二十三批合计仍只是抽样
  expect(s.prevBatchCount).toBe(803);
  expect(s.cumulativeCount).toBe(839);
  expect(s.planText).toContain('规划参考，不是现账已经建好的数');
  expect(s.planText).toContain('二十三批抽样加起来登记了839味');
  expect(s.planText).toContain('不冒充整库建好');
  expect(s.text).toContain('只登记一件、一个编号');
});

test('第二十三批新登记照统一编号：食材册共839件，前二十二批沿用原编号', () => {
  const ctx = load(fullFixtures(), true);
  const s = ctx.asset416TrackSample23();
  // 第二十三批36味现账与前二十二批都没登记过，全部新登记
  expect(s.mergedCount).toBe(0);
  expect(s.newCount).toBe(36);
  const food = bookOf(ctx, 'food');
  expect(food.registered).toBe(839);
  const marrow = food.entries.filter((e) => e.name === '耙鸡脚');
  expect(marrow.length).toBe(1);
  expect(marrow[0].id).toBe('xw-fod-protein-pachickenfeet-001');
  expect(marrow[0].sample).toBe(true);
  expect(marrow[0].batch).toBe(20);
  expect(marrow[0].tracks).toEqual(['火锅', '中餐']);
  // 第十九批沿用原编号、原批次，不被第二十三批改号
  const prev19 = food.entries.filter((e) => e.name === '藤椒牛肉');
  expect(prev19.length).toBe(1);
  expect(prev19[0].id).toBe('xw-fod-protein-rattanpepperbeef-001');
  expect(prev19[0].batch).toBe(19);
  // 第十八批沿用原编号、原批次，不被第二十三批改号
  const prev18 = food.entries.filter((e) => e.name === '泡椒牛肉');
  expect(prev18.length).toBe(1);
  expect(prev18[0].id).toBe('xw-fod-protein-pickledpepperbeef-001');
  expect(prev18[0].batch).toBe(18);
  // 第十七批沿用原编号、原批次，不被第二十三批改号
  const prev17 = food.entries.filter((e) => e.name === '牛肉丸');
  expect(prev17.length).toBe(1);
  expect(prev17[0].id).toBe('xw-fod-protein-beefmeatball-001');
  expect(prev17[0].batch).toBe(17);
  // 第十六批沿用原编号、原批次，不被第二十三批改号
  const prev16 = food.entries.filter((e) => e.name === '牛蛙');
  expect(prev16.length).toBe(1);
  expect(prev16[0].id).toBe('xw-fod-protein-bullfrog-001');
  expect(prev16[0].batch).toBe(16);
  // 第十五批沿用原编号、原批次，不被第二十三批改号
  const prev15 = food.entries.filter((e) => e.name === '牛杂');
  expect(prev15.length).toBe(1);
  expect(prev15[0].id).toBe('xw-fod-protein-beefoffal-001');
  expect(prev15[0].batch).toBe(15);
  // 第十四批沿用原编号、原批次，不被第二十三批改号
  const prev14 = food.entries.filter((e) => e.name === '牛骨髓');
  expect(prev14.length).toBe(1);
  expect(prev14[0].id).toBe('xw-fod-protein-beefmarrow-001');
  expect(prev14[0].batch).toBe(14);
  // 第十三批沿用原编号、原批次，不被第二十三批改号
  const lotus = food.entries.filter((e) => e.name === '莲藕');
  expect(lotus.length).toBe(1);
  expect(lotus[0].id).toBe('xw-fod-veg-freshlotusroot-001');
  expect(lotus[0].batch).toBe(13);
  // 第十二批沿用原编号、原批次，不被第二十三批改号
  const tender = food.entries.filter((e) => e.name === '嫩牛肉');
  expect(tender.length).toBe(1);
  expect(tender[0].id).toBe('xw-fod-protein-tenderbeef-001');
  expect(tender[0].batch).toBe(12);
  // 前几批沿用原编号、原批次，不被第二十三批改号
  const quail = food.entries.filter((e) => e.name === '鹌鹑蛋');
  expect(quail.length).toBe(1);
  expect(quail[0].id).toBe('xw-fod-protein-quaileggs-001');
  expect(quail[0].batch).toBe(11);
  const sprout = food.entries.filter((e) => e.name === '莴笋');
  expect(sprout.length).toBe(1);
  expect(sprout[0].id).toBe('xw-fod-veg-celtuce-001');
  expect(sprout[0].batch).toBe(9);
  const roll = food.entries.find((e) => e.name === '午餐肉');
  expect(roll.id).toBe('xw-fod-protein-luncheonmeat-001');
  expect(roll.batch).toBe(7);
  expect(food.entries.filter((e) => e.batch === 21).length).toBe(36);
  expect(food.entries.filter((e) => e.batch === 23).length).toBe(36);
  expect(food.entries.filter((e) => e.batch === 22).length).toBe(36);
  const prev22 = food.entries.filter((e) => e.name === '梅菜扣肉');
  expect(prev22.length).toBe(1);
  expect(prev22[0].id).toBe('xw-fod-protein-preservedporkbelly-001');
  expect(prev22[0].batch).toBe(22);
  expect(food.entries.filter((e) => e.batch === 21).length).toBe(36);
  const prev21 = food.entries.filter((e) => e.name === '耙牛肉');
  expect(prev21.length).toBe(1);
  expect(prev21[0].id).toBe('xw-fod-protein-braisedbeef-001');
  expect(prev21[0].batch).toBe(21);
  expect(food.entries.filter((e) => e.batch === 20).length).toBe(36);
  expect(food.entries.filter((e) => e.batch === 19).length).toBe(36);
  expect(food.entries.filter((e) => e.batch === 18).length).toBe(36);
  expect(food.entries.filter((e) => e.batch === 17).length).toBe(36);
  expect(food.entries.filter((e) => e.batch === 16).length).toBe(36);
  expect(food.entries.filter((e) => e.batch === 15).length).toBe(36);
  expect(food.entries.filter((e) => e.batch === 14).length).toBe(36);
  expect(food.entries.filter((e) => e.batch === 13).length).toBe(36);
  expect(food.entries.filter((e) => e.batch === 12).length).toBe(36);
  expect(food.entries.filter((e) => e.batch === 11).length).toBe(36);
  expect(food.entries.filter((e) => e.batch === 10).length).toBe(36);
  expect(food.entries.filter((e) => e.batch === 9).length).toBe(36);
  expect(food.entries.filter((e) => e.batch === 8).length).toBe(36);
  expect(food.entries.filter((e) => e.batch === 7).length).toBe(36);
  expect(food.entries.filter((e) => e.batch === 6).length).toBe(36);
  expect(food.entries.filter((e) => e.batch === 5).length).toBe(36);
  expect(food.entries.filter((e) => e.batch === 4).length).toBe(36);
  expect(food.entries.filter((e) => e.batch === 3).length).toBe(36);
  expect(food.entries.filter((e) => e.batch === 2).length).toBe(36);
  expect(food.entries.filter((e) => e.batch === 1).length).toBe(47);
  // 二十三批统一编号零重复
  const ids = food.entries.map((e) => e.id);
  expect(new Set(ids).size).toBe(ids.length);
});

test('现账已登记的第二十三批味照抽样编号合并，不重复登记', () => {
  const ctx = load();
  ctx.GAME = { state: { time: { day: 215 },
    inventory: { items: [['盐煎肉', '5份', '2份', 2, '正常']] },
    dishes: { menu: ['d1'], library: [
      { id: 'd1', name: '盐煎肉麻辣郡肝汤', recipe: [
        { inv: '盐煎肉', qty: 1 }, { inv: '麻辣郡肝', qty: 1 } ] } ] } } };
  ctx.asset384Books = () => ([
    { key: 'food', entries: [
      { id: 'xw-fod-protein-saltfriedold-001', name: '盐煎肉',
        tierName: '近看细致', desc: '仓里建了档的一味。', tracks: [] },
    ] },
  ]);
  const s = ctx.asset416TrackSample23();
  expect(s.mergedCount).toBe(1);
  expect(s.newCount).toBe(35);
  const food = bookOf(ctx, 'food');
  const yam = food.entries.filter((e) => e.name === '盐煎肉');
  expect(yam.length).toBe(1);
  expect(yam[0].id).toBe('xw-fod-protein-saltfriedpork-001');
  expect(yam[0].batch).toBe(23);
  const entry = s.entries.find((e) => e.name === '盐煎肉');
  expect(entry.merged).toBe(true);
  expect(entry.countText).toContain('照抽样编号');
  // 麻辣郡肝菜单用到、仓里还没登记，缺口只读摆出来
  expect(s.batch23GapNames).toEqual(['麻辣郡肝']);
  expect(s.gap.missingNames).toEqual(['麻辣郡肝']);
});

test('菜单调用缺口只读：调用几味、仓里几味、缺哪几味', () => {
  const ctx = load(fullFixtures(), true);
  const s = ctx.asset416TrackSample23();
  // 菜单调用牛腩番茄金针菇咖啡豆牛奶白桃乌龙茶凉皮 8 味；
  // 仓里牛腩青菜牛奶豆腐木耳香菜冬瓜白菜 8 味
  expect(s.gap.calledCount).toBe(8);
  expect(s.gap.stockCount).toBe(8);
  expect(s.gap.missingCount).toBe(6);
  expect(s.gap.missingNames).toEqual(['乌龙茶', '凉皮', '咖啡豆', '番茄', '白桃', '金针菇']);
  expect(s.gap.text).toContain('缺口只摆出来看，不在这册里补账');
  expect(s.batch23GapNames).toEqual([]);
  // 没上菜单的松露不算调用、也不进册
  expect(bookOf(ctx, 'food').entries.find((e) => e.name === '松露'))
    .toBeUndefined();
});

test('前面几册全缺：第二十三批照样在册，其余八册明说暂缺不拿零冒充', () => {
  const ctx = load();
  const a = ctx.asset416ReuseAudit();
  expect(a.missingBooks.length).toBe(8);
  expect(a.partialBooks).toEqual(['食材册']);
  expect(a.clean).toBe(false);
  expect(a.text).toContain('先不报数、也不算核对过');
  expect(a.text).toContain('没对上的册引用数不到');
  expect(a.text).toContain('没对上的册缺号数不到、暂缺');
  expect(ctx.asset416CardHTML('audit')).toContain('没对上的册缺号数不到、暂缺');
  expect(a.checkText).toContain('还不能算核对齐');
  expect(bookOf(ctx, 'food').registered).toBeNull();
  expect(bookOf(ctx, 'food').entries.length).toBe(36);
  expect(bookOf(ctx, 'character').registered).toBeNull();
  expect(bookOf(ctx, 'character').countText).toContain('先不报数');
  const s = ctx.asset416TrackSample23();
  expect(s.prevBatchCount).toBeNull();
  expect(s.cumulativeCount).toBeNull();
  expect(s.planText).toContain('二十三批合计先不报数');
  // 食材册没对上不报已登记：累计味数先不报数，不拿第二十三批冒充全册
  expect(s.cumulativeCount).toBeNull();
  expect(s.planText).not.toContain('登记了839味');
  expect(a.batchTrackRefillCount).toBe(264);
  expect(a.batchTrackRefillNeed).toBe(792);
  expect(a.text).toContain('没对上的册补录数不到、暂缺');
  expect(a.text).toContain('没对上的册格内编号数不到、暂缺');
  expect(s.gap).toBeNull();
  expect(s.text).toContain('缺口暂缺，不编数');
  expect(ctx.asset416View().selectedAudit).toBe(true);
  expect(ctx.asset416View('__proto__').selectedAudit).toBe(true);
  expect(ctx.asset416CardHTML('character')).toContain('暂缺');
});

test('核对查得出：重号、错册、同名分同册跨册、样子细致程度批次、引用与缺号', () => {
  const ctx = load();
  ctx.asset384Books = () => ([
    { key: 'character', entries: [
      { id: 'xw-chr-staff-store-001', name: '门店店员', tierName: '近看细致' },
      { id: 'xw-chr-staff-hq-001', name: '门店店员', tierName: '近看细致' },
      { id: 'xw-veh-street-car-001', name: '错册的件', tierName: '近看细致' },
      { id: 'xw-chr-guest-diner-001', name: '没写样子细致程度的件', tierName: '' },
      { id: 'xw-chr-staff-store-003', name: '门店店长', tierName: '近看细致' },
    ] },
    { key: 'vehicle', entries: [
      { id: 'xw-chr-staff-store-001', name: '重号的件', tierName: '中景清楚' },
    ] },
    { key: 'prop', entries: [
      { id: 'xw-prp-sign-store-001', name: '门店店员', tierName: '近看细致',
        desc: '招牌上的人像。' },
    ] },
    { key: 'food', entries: [
      { id: 'xw-fod-veg-truffle-001', name: '松露', tierName: '近看细致',
        sample: true, batch: 0, desc: '抽样登记的一味。',
        tracks: ['册上没有的赛道'] },
      { id: 'xw-fod-veg-notrack-001', name: '没写赛道的一味',
        tierName: '近看细致', sample: true, batch: 6,
        desc: '抽样登记的一味。', tracks: [] },
    ] },
  ]);
  const a = ctx.asset416ReuseAudit();
  expect(a.dupCount).toBe(1);
  expect(a.dup[0].id).toBe('xw-chr-staff-store-001');
  expect(a.badCount).toBe(2); // 错册一件 + 重号那件册码也对不上车辆册
  expect(a.sameNameCount).toBe(1);
  expect(a.sameName[0].name).toBe('门店店员');
  expect(a.sameName[0].sameBook).toBe(true);
  expect(a.sameName[0].crossBook).toBe(true);
  expect(a.sameName[0].kindText).toBe('同一册里有重复、又跨了册');
  expect(a.sameNameSameBookCount).toBe(1);
  expect(a.sameNameCrossBookCount).toBe(1);
  expect(a.tierMissingCount).toBe(1);
  expect(a.idCrossBookCount).toBe(1);
  expect(a.idCrossBook[0].books).toEqual(['人物册', '车辆册']);
  expect(a.segmentConflictCount).toBe(1);
  expect(a.segmentConflicts[0].segment).toBe('store');
  expect(a.segmentConflicts[0].books).toEqual(['人物册', '车辆册', '道具册']);
  expect(a.tierGapTotal).toBe(1);
  expect(a.tierGapsByBook).toEqual([
    { key: 'character', name: '人物册', gapCount: 1, names: ['没写样子细致程度的件'] }]);
  expect(a.foodBatchCounts.sampleNoBatch).toBe(1);
  // 册间引用：写了册上没有的赛道、抽样件没写赛道都查得出
  expect(a.refDanglingCount).toBe(1);
  expect(a.refDangling[0]).toMatchObject({ name: '松露', track: '册上没有的赛道' });
  expect(a.sampleNoTrackCount).toBe(1);
  expect(a.sampleNoTrack[0].name).toBe('没写赛道的一味');
  expect(a.refCrossBookCount).toBe(1);
  // 编号连续性：store 前段在册 001、003，缺 002，按册列
  expect(a.seqGapTotal).toBe(1);
  expect(a.seqGapGroupCount).toBe(1);
  expect(a.seqGaps[0]).toMatchObject({
    prefix: 'xw-chr-staff-store', bookName: '人物册',
    present: ['001', '003'], missing: ['002'] });
  expect(a.seqGapsByBook).toEqual([
    { key: 'character', name: '人物册', groupCount: 1, gapCount: 1,
      names: ['门店店员'] }]);
  expect(a.pointedByBook.find((r) => r.key === 'character'))
    .toEqual({ key: 'character', name: '人物册', pointedCount: 0, shapeOnlyCount: 5 });
  expect(a.descGapsByBook.find((r) => r.key === 'character').gapCount).toBe(5);
  expect(a.reuseTrackCount).toBeGreaterThan(0);
  expect(a.descMissingCount).toBeGreaterThan(0);
  expect(a.clean).toBe(false);
  expect(a.checkText).toContain('先别照这册取用');
  const html = ctx.asset416CardHTML('audit');
  expect(html).toContain('同名多件待核对');
  expect(html).toContain('同一册里有重复、又跨了册');
  expect(html).toContain('不擅自合并');
  expect(html).toContain('批次还没写明');
  expect(html).toContain('编号末段同名却分属不同册的1组');
  expect(html).toContain('样子细致程度缺口清单共1件');
  expect(html).toContain('人物册缺1件（没写样子细致程度的件）');
  expect(html).toContain('跨册冲突1个');
  expect(html).toContain('账上点得到与只登记样子按册列');
  expect(html).toContain('复用实证分两类');
  expect(html).toContain('样子说明缺口按册列');
  expect(html).toContain('册间引用核对');
  expect(html).toContain('写的是册上没有的赛道');
  expect(html).toContain('松露写了「册上没有的赛道」');
  expect(html).toContain('抽样食材没写赛道');
  expect(html).toContain('编号连续性缺口清单共1个序号、1组');
  expect(html).toContain('人物册缺1个（门店店员）');
  expect(html).toContain('缺002');
  expect(html).toContain('不擅自补号');
});

test('编号校验：九册册码都认，坏样子、错册、重号查得出', () => {
  const ctx = load(fullFixtures(), true);
  expect(ctx.asset416IdCheck('xw-chr-staff-store-001', 'character'))
    .toMatchObject({ cat: 'staff', name: 'store', seq: 1 });
  expect(ctx.asset416IdCheck('xw-vfx-kitchen-steam-001', 'vfx'))
    .toMatchObject({ bookKey: 'vfx' });
  expect(ctx.asset416IdCheck('xw-fod-protein-tofu-001', 'food'))
    .toMatchObject({ cat: 'protein', name: 'tofu' });
  expect(ctx.asset416IdCheck('xw-fod-protein-tofu-001', 'prop')).toBeNull();
  expect(ctx.asset416IdCheck('xw-xxx-staff-store-001')).toBeNull();
  expect(ctx.asset416IdCheck('xw-env-wall-greenpanel-000')).toBeNull();
  expect(ctx.asset416IdCheck('xw-env-Wall-greenpanel-001')).toBeNull();
  expect(ctx.asset416IdCheck('__proto__')).toBeNull();
  expect(ctx.asset416IdCheck(null)).toBeNull();
  const bad = ctx.asset416Validate([
    { id: 'xw-prp-sign-brandglow-001', bookKey: 'prop' },
    { id: 'xw-prp-sign-brandglow-001', bookKey: 'prop' },
    { id: 'xw-prp-sign-brandglow-001', bookKey: 'food' },
    { id: '乱编的号', bookKey: 'environment' },
  ]);
  expect(bad.ok).toBe(false);
  expect(bad.dup).toEqual(['xw-prp-sign-brandglow-001']);
  expect(bad.bad.length).toBe(2);
  const all = ctx.asset416Validate();
  expect(all.ok).toBe(true);
  expect(all.total).toBe(ctx.asset416ReuseAudit().poolCount);
});

test('只看不落键：看卡点页不动现账', () => {
  const fx = fullFixtures();
  const before = JSON.stringify(fx.GAME);
  const ctx = load(fx, true);
  ctx.asset416View('sample23');
  ctx.asset416CardHTML('food');
  ctx.asset416ReuseAudit();
  ctx.asset416TrackSample23();
  const btn = {
    attrs: { 'data-a416-book': 'sample23' },
    getAttribute(k) { return this.attrs[k]; },
    addEventListener(ev, fn) { this.fn = fn; },
  };
  const root = { querySelectorAll: () => [btn], innerHTML: '' };
  let redraws = 0;
  ctx.asset416Bind(root, () => { redraws++; });
  ctx.asset416Bind(root, () => { redraws += 100; }); // 重绑不叠
  btn.fn();
  expect(redraws).toBe(1);
  expect(ctx.asset416View().selectedSample).toBe(true);
  expect(JSON.stringify(fx.GAME)).toBe(before);
  expect(ctx.asset416Mount(null)).toBe(false);
  expect(ctx.asset416Mount({ appendChild() {} })).toBe(false); // 无 document
});

test('卡片文案：核对与第二十三批展开点名、复用同编号、无架构词、名字转义', () => {
  const fx = fullFixtures();
  fx.GAME.state.stores.list[0].name = '<script>广州1店</script>';
  const ctx = load(fx, true);
  const audit = ctx.asset416CardHTML('audit');
  expect((audit.match(/data-a416-book=/g) || []).length).toBe(11);
  expect(audit).toContain('册子对一对');
  expect(audit).not.toContain('九册复用核对');
  expect(audit).toContain('人物册');
  expect(audit).toContain('特效册');
  expect(audit).toContain('同一编号');
  expect(audit).toContain('主要样子细致程度');
  expect(audit).toContain('账上点得到例子的');
  expect(audit).toContain('食材抽样第一批47味、第二批36味、第三批36味、第四批36味、第五批36味、第六批36味、第七批36味、第八批36味、第九批36味、第十批36味、第十一批36味、第十二批36味、第十三批36味、第十四批36味、第十五批36味、第十六批36味、第十七批36味、第十八批36味、第十九批36味、第二十批36味、第二十一批36味、第二十二批36味、第二十三批36味');
  expect(audit).toContain('册间引用核对：食材写明赛道引用1684处，都对得上十二赛道');
  expect(audit).toContain('编号连续性：已摆出的件同一编号前段下序号从001起无缺号');
  expect(audit).toContain('账上点得到与只登记样子按册列');
  expect(audit).toContain('复用实证分两类');
  expect(audit).toContain('样子说明还没写明的');
  const sample = ctx.asset416CardHTML('sample23');
  expect(sample).toContain('食材册添新味 · 第二十三批');
  expect(sample).not.toContain('抽样登记');
  expect(sample).toContain('火锅赛道');
  expect(sample).toContain('中式快餐赛道');
  expect(sample).toContain('盐煎肉');
  expect(sample).toContain('规划参考，不是现账已经建好的数');
  expect(sample).toContain('菜单用到、仓里还没登记的有6味');
  const food = ctx.asset416CardHTML('food');
  expect(food).toContain('食材册');
  expect(food).toContain('其余779件照编号在册');
  const env = ctx.asset416CardHTML('environment');
  expect(env).toContain('墨绿墙板');
  expect(env).toContain('&lt;script&gt;');
  expect(env).not.toContain('<script>广州1店');
  [audit, sample, food, env].forEach((h) => {
    expect(h).not.toContain('12800'); // 造价不进纯看样子的卡
    expect(h).not.toMatch(/GLB|LOD|PBR|glTF|实例化|骨骼|贴图|三角面|draw ?call|引擎|模型口径|状态机/i);
    expect(h).toContain('min-height:44px');
  });
});

test('引用对不上挡核对齐、编号缺号只摆出来不挡', () => {
  const nineBooks = (foodTracks, extraChar) => ([
    { key: 'character', entries: [
      { id: 'xw-chr-staff-store-001', name: '门店店员',
        tierName: '近看细致', desc: '店里干活的人。' },
    ].concat(extraChar || []) },
    { key: 'food', entries: [
      { id: 'xw-fod-veg-kelp-001', name: '海带', tierName: '近看细致',
        sample: true, batch: 6, desc: '抽样登记的一味。',
        tracks: foodTracks },
    ] },
    { key: 'equipment', entries: [
      { id: 'xw-eqp-kitchen-stove-001', name: '灶台',
        tierName: '近看细致', desc: '后厨的灶台。' } ] },
    { key: 'furniture', entries: [
      { id: 'xw-fur-seats-table-001', name: '餐桌',
        tierName: '近看细致', desc: '店堂里的餐桌。' } ] },
    { key: 'vehicle', entries: [
      { id: 'xw-veh-street-car-001', name: '小汽车',
        tierName: '中景清楚', desc: '街上跑的小汽车。' } ] },
    { key: 'building', entries: [
      { id: 'xw-bld-store-standard-001', name: '标准店面',
        tierName: '中景清楚', desc: '一档店面。' } ] },
    { key: 'environment', entries: [
      { id: 'xw-env-wall-green-001', name: '墨绿墙板',
        tierName: '近看细致', desc: '店里的墙面。' } ] },
    { key: 'prop', entries: [
      { id: 'xw-prp-sign-brand-001', name: '品牌招牌',
        tierName: '近看细致', desc: '门头招牌。' } ] },
    { key: 'vfx', entries: [
      { id: 'xw-vfx-kitchen-steam-001', name: '蒸汽',
        tierName: '近看细致', desc: '出锅的蒸汽。' } ] },
  ]);
  const game = { state: { time: { day: 215 },
    inventory: { items: [] },
    dishes: { menu: [], library: [] } } };
  // 赛道引用写的是册上没有的赛道：九册齐了也不能算核对齐
  const bad = load();
  bad.GAME = game;
  bad.asset384Books = () => nineBooks(['册上没有的赛道']);
  const ab = bad.asset416ReuseAudit();
  expect(ab.missingBooks).toEqual([]);
  expect(ab.partialBooks).toEqual([]);
  expect(ab.refDanglingCount).toBe(1);
  expect(ab.clean).toBe(false);
  expect(ab.checkText).toContain('赛道引用写的是册上没有的赛道');
  expect(ab.checkText).not.toContain('册子都对齐了');
  // 编号缺号可能是退下的件：摆出来核对，不挡照编号取用
  const gap = load();
  gap.GAME = game;
  gap.asset384Books = () => nineBooks(['火锅'], [
    { id: 'xw-chr-staff-store-003', name: '门店店长',
      tierName: '近看细致', desc: '店里管事的人。' } ]);
  const ag = gap.asset416ReuseAudit();
  expect(ag.seqGapTotal).toBe(1);
  expect(ag.seqGaps[0].missing).toEqual(['002']);
  // v4.13深查：缺格未齐不再报册子都对齐（编号缺号本身仍只摆出来）
  expect(ag.clean).toBe(false);
  expect(ag.batchTrackMissingCount).toBeGreaterThan(0);
  expect(ag.checkText).toContain('编号缺号1个摆出来核对');
  expect(ag.checkText).toContain('不擅自补号');
});

test('第二十六步再深一层：二百七十六格补录、格内编号与同名、逐批赛道覆盖、格内样子说明、格内赛道清单、格内名称写法、格内编号序号连续性、格内复用说法、格内样子说明批次说法、格内样子说明典型食材说法', () => {
  const ctx = load(fullFixtures(), true);
  const a = ctx.asset416ReuseAudit();
  expect(a.batchTrackCells.length).toBe(276);
  expect(a.batchTrackMissingCount).toBe(0);
  a.batchTrackCells.forEach((c) => expect(c.count).toBeGreaterThanOrEqual(3));
  // 每格至少三味：补录清单为空，格内编号复核无对不上的
  expect(a.batchTrackRefillCount).toBe(0);
  expect(a.batchTrackRefillNeed).toBe(0);
  expect(a.cellIdIssueCount).toBe(0);
  expect(a.cellIdChecked).toBe(1684);
  expect(a.text).toContain('批次与赛道逐格核对：二十三批乘十二赛道共276格');
  expect(a.text).toContain('缺格补录清单：二百七十六格每格都登记了至少三味，没有要补录的格');
  expect(a.text).toContain('格内编号连续性复核：二百七十六格里共复核1684味次');
  expect(a.text).toContain('同一编号前段序号在格内无断号');
  expect(a.batchCoverage.length).toBe(23);
  a.batchCoverage.forEach((r) => {
    expect(r.trackCount).toBe(12);
    expect(r.missingTracks).toEqual([]);
  });
  expect(a.batchCoverageGapCount).toBe(0);
  expect(a.cellNameIssueCount).toBe(0);
  expect(a.cellNameChecked).toBe(1684);
  expect(a.text).toContain('逐批赛道覆盖：二十三批里每批十二赛道都登记了食材');
  expect(a.text).toContain('格内同名复核：二百七十六格里共复核1684味次，格内没有同名多件');
  expect(a.cellTailIssueCount).toBe(0);
  expect(a.cellTailChecked).toBe(1684);
  expect(a.text).toContain('格内编号末段同名复核：二百七十六格里共复核1684味次，格内没有编号末段同名多件');
  expect(a.cellCatIssueCount).toBe(0);
  expect(a.cellCatChecked).toBe(1684);
  expect(a.text).toContain('格内编号类段与册上类名复核：二百七十六格里共复核1684味次，格内没有类名与编号对不上的');
  expect(a.cellUnitIssueCount).toBe(0);
  expect(a.cellUnitChecked).toBe(1684);
  expect(a.text).toContain('格内登记单位复核：二百七十六格里共复核1684味次，格内单位都照「味」登记');
  expect(a.cellTierIssueCount).toBe(0);
  expect(a.cellTierChecked).toBe(1684);
  expect(a.text).toContain('格内样子细致程度复核：二百七十六格里共复核1684味次，格内样子细致程度都照近看细致登记');
  expect(a.cellDescIssueCount).toBe(0);
  expect(a.cellDescChecked).toBe(1684);
  expect(a.text).toContain('格内样子说明复核：二百七十六格里共复核1684味次，格内样子说明都写明了');
  expect(a.cellTrackIssueCount).toBe(0);
  expect(a.cellTrackChecked).toBe(1684);
  expect(a.text).toContain('格内赛道清单复核：二百七十六格里共复核1684味次，格内赛道清单都对得上');
  expect(a.cellNameFormIssueCount).toBe(0);
  expect(a.cellNameFormChecked).toBe(1684);
  expect(a.text).toContain('格内名称写法复核：二百七十六格里共复核1684味次，格内名称都照本名登记');
  expect(a.cellSeqGapIssueCount).toBe(0);
  expect(a.cellSeqGapChecked).toBe(1684);
  expect(a.cellSeqGapTotal).toBe(0);
  expect(a.text).toContain('格内编号序号连续性复核：二百七十六格里共复核1684味次，格内同一编号前段下序号从001起无缺号');
  expect(a.cellCodeIssueCount).toBe(0);
  expect(a.cellCodeChecked).toBe(1684);
  expect(a.cellCodeBadTotal).toBe(0);
  expect(a.text).toContain('格内编号册码段复核：二百七十六格里共复核1684味次，格内编号册码段都是食材册码');
  expect(a.cellSlugIssueCount).toBe(0);
  expect(a.cellSlugChecked).toBe(1684);
  expect(a.cellSlugBadTotal).toBe(0);
  expect(a.text).toContain('格内编号名段复核：二百七十六格里共复核1684味次，格内编号名段都与册上名对得上');
  expect(a.cellReuseIssueCount).toBe(0);
  expect(a.cellReuseChecked).toBe(1684);
  expect(a.cellReuseBadTotal).toBe(0);
  expect(a.text).toContain('格内复用说法复核：二百七十六格里共复核1684味次，格内复用说法都写明只登记一件、同一编号');
  expect(a.cellBatchDescIssueCount).toBe(0);
  expect(a.cellBatchDescChecked).toBe(1684);
  expect(a.cellBatchDescBadTotal).toBe(0);
  expect(a.text).toContain('格内样子说明批次说法复核：二百七十六格里共复核1684味次，格内样子说明批次都与登记批次对得上');
  const html = ctx.asset416CardHTML('audit');
  expect(html).toContain('缺格补录清单');
  expect(html).toContain('格内编号连续性复核');
  expect(html).toContain('逐批赛道覆盖');
  expect(html).toContain('第23批覆盖12条赛道');
  expect(html).toContain('格内同名复核');
  expect(html).toContain('格内登记单位复核');
  expect(html).toContain('格内样子细致程度复核');
  expect(html).toContain('格内样子说明复核');
  expect(html).toContain('格内赛道清单复核');
  expect(html).toContain('格内名称写法复核');
  expect(html).toContain('格内编号序号连续性复核');
  expect(html).toContain('格内编号册码段复核');
  expect(html).toContain('格内编号名段复核');
  expect(html).toContain('格内复用说法复核');
  expect(html).toContain('格内样子说明批次说法复核');
  expect(a.cellDescKindIssueCount).toBe(0);
  expect(a.cellDescKindChecked).toBe(1684);
  expect(a.cellDescKindBadTotal).toBe(0);
  expect(a.text).toContain('格内样子说明典型食材说法复核：二百七十六格里共复核1684味次，格内样子说明都写明典型食材');
  expect(html).toContain('格内样子说明典型食材说法复核');
  expect(a.cellDescTrackIssueCount).toBe(0);
  expect(a.cellDescTrackChecked).toBe(1684);
  expect(a.cellDescTrackBadTotal).toBe(0);
  expect(a.text).toContain('格内样子说明赛道说法复核：二百七十六格里共复核1684味次，格内样子说明都写明哪几条赛道共用或哪条赛道用');
  expect(html).toContain('格内样子说明赛道说法复核');
  // 没对上时缺格、补录、格内编号都数不到，明说暂缺
  const bare = load();
  const a2 = bare.asset416ReuseAudit();
  expect(a2.batchTrackCells.length).toBe(276);
  expect(a2.batchTrackMissingCount).toBe(264);
  expect(a2.batchTrackRefillCount).toBe(264);
  expect(a2.batchTrackRefillNeed).toBe(792);
  expect(a2.cellIdChecked).toBe(62);
  expect(a2.text).toContain('逐格数不到');
  expect(a2.text).toContain('补录数不到、暂缺');
  expect(a2.text).toContain('格内编号数不到、暂缺');
  expect(a2.batchCoverageGapCount).toBe(22);
  expect(a2.batchCoverage[22]).toEqual(
    { batch: 23, trackCount: 12, missingTracks: [] });
  expect(a2.cellNameChecked).toBe(62);
  expect(a2.text).toContain('没对上的册覆盖数不到、暂缺');
  expect(a2.text).toContain('没对上的册格内同名数不到、暂缺');
  expect(a2.cellTailChecked).toBe(62);
  expect(a2.text).toContain('没对上的册格内末段同名数不到、暂缺');
  expect(a2.cellCatChecked).toBe(62);
  expect(a2.text).toContain('没对上的册格内类名数不到、暂缺');
  expect(a2.cellUnitChecked).toBe(62);
  expect(a2.text).toContain('没对上的册格内单位数不到、暂缺');
  expect(a2.cellTierChecked).toBe(62);
  expect(a2.text).toContain('没对上的册格内样子细致程度数不到、暂缺');
  expect(a2.cellDescChecked).toBe(62);
  expect(a2.text).toContain('没对上的册格内样子说明数不到、暂缺');
  expect(a2.cellTrackChecked).toBe(62);
  expect(a2.text).toContain('没对上的册格内赛道清单数不到、暂缺');
  expect(a2.cellNameFormChecked).toBe(62);
  expect(a2.text).toContain('没对上的册格内名称写法数不到、暂缺');
  expect(a2.cellSeqGapChecked).toBe(62);
  expect(a2.text).toContain('没对上的册格内序号连续性数不到、暂缺');
  expect(a2.cellSlugChecked).toBe(62);
  expect(a2.text).toContain('没对上的册格内名段数不到、暂缺');
  expect(a2.cellReuseChecked).toBe(62);
  expect(a2.text).toContain('没对上的册格内复用说法数不到、暂缺');
  expect(a2.cellBatchDescChecked).toBe(62);
  expect(a2.text).toContain('没对上的册格内样子说明批次说法数不到、暂缺');
  expect(a2.cellDescKindChecked).toBe(62);
  expect(a2.text).toContain('没对上的册格内样子说明典型食材说法数不到、暂缺');
  expect(a2.cellDescTrackChecked).toBe(62);
  expect(a2.text).toContain('没对上的册格内样子说明赛道说法数不到、暂缺');
  expect(bare.asset416CardHTML('audit')).toContain('只摆出来待补、不擅自登记');
});

test('补录清单与格内编号查得出：不足三味差几味、重号断号暂缺', () => {
  const ctx = load();
  ctx.GAME = { state: { time: { day: 215 },
    inventory: { items: [] }, dishes: { menu: [], library: [] } } };
  ctx.asset384Books = () => ([
    { key: 'food', entries: [
      { id: 'xw-fod-veg-kelp-003', name: '海带丝', tierName: '中景清楚',
        catName: '肉类蛋白', unit: '份', unit: '份', reuse: '各赛道各登记一件。',
        sample: true, batch: 7, desc: '', tracks: ['火锅', '火锅', '册上没有的赛道'] },
      { id: 'xw-fod-veg-kelp-003', name: '海带丝', tierName: '中景清楚',
        catName: '肉类蛋白', unit: '份', unit: '份', reuse: '各赛道各登记一件。',
        sample: true, batch: 7, desc: '抽样登记的一味。', tracks: ['火锅'] },
      { name: '没编号的一味', tierName: '近看细致', unit: '味',
        sample: true, batch: 7, desc: '抽样登记的一味。', tracks: ['火锅'] },
      { id: 'xw-fod-protein-wrongslug-001', name: '麻辣郡肝', tierName: '近看细致',
        catName: '肉类蛋白', unit: '味',
        sample: true, batch: 18, desc: '抽样登记的一味。', tracks: ['火锅'] },
      { id: 'xw-fod-veg-seaweed-001', name: '海带（散装）', tierName: '近看细致',
        catName: '蔬菜菌菇', unit: '味',
        sample: true, batch: 7, desc: '抽样登记的一味。', tracks: ['火锅'] },
    ] },
  ]);
  const a = ctx.asset416ReuseAudit();
  const refill = a.batchTrackRefill.find(
    (r) => r.batch === 1 && r.track === '火锅');
  expect(refill).toEqual({ batch: 1, track: '火锅', count: 0, need: 3 });
  const issue = a.cellIdIssues.find(
    (r) => r.batch === 7 && r.track === '火锅');
  expect(issue.count).toBe(4);
  expect(issue.dupIdCount).toBe(1);
  expect(issue.missingIdCount).toBe(1);
  expect(issue.seqBreakNames).toContain('海带丝');
  const nameIssue = a.cellNameIssues.find(
    (r) => r.batch === 7 && r.track === '火锅');
  expect(nameIssue.dupNames).toEqual(['海带丝']);
  const catIssue = a.cellCatIssues.find(
    (r) => r.batch === 7 && r.track === '火锅');
  expect(catIssue.badCatNames).toEqual(['海带丝']);
  expect(a.text).toContain('格有类名与编号对不上的');
  const unitIssue = a.cellUnitIssues.find(
    (r) => r.batch === 7 && r.track === '火锅');
  expect(unitIssue.badUnitNames).toEqual(['海带丝']);
  expect(a.text).toContain('格有单位不是「味」的');
  const tierIssue = a.cellTierIssues.find(
    (r) => r.batch === 7 && r.track === '火锅');
  expect(tierIssue.badTierNames).toEqual(['海带丝']);
  expect(a.text).toContain('格有样子细致程度没写明或不是近看细致的');
  const descIssue = a.cellDescIssues.find(
    (r) => r.batch === 7 && r.track === '火锅');
  expect(descIssue.badDescNames).toEqual(['海带丝']);
  expect(a.text).toContain('格有样子说明没写明的');
  const trackIssue = a.cellTrackIssues.find(
    (r) => r.batch === 7 && r.track === '火锅');
  expect(trackIssue.badTrackNames).toEqual(['海带丝']);
  expect(a.text).toContain('格有赛道清单对不上的');
  const nameFormIssue = a.cellNameFormIssues.find(
    (r) => r.batch === 7 && r.track === '火锅');
  expect(nameFormIssue.badNameFormNames).toEqual(['海带（散装）']);
  expect(a.text).toContain('格有名称带规格或包装后缀的');
  const seqGapIssue = a.cellSeqGapIssues.find(
    (r) => r.batch === 7 && r.track === '火锅');
  expect(seqGapIssue.gapNames).toEqual(['海带丝']);
  expect(seqGapIssue.gaps[0].present).toEqual(['003']);
  expect(seqGapIssue.gaps[0].missing).toEqual(['001', '002']);
  expect(a.text).toContain('格有编号序号缺号的');
  const slugIssue = a.cellSlugIssues.find(
    (r) => r.batch === 18 && r.track === '火锅');
  expect(slugIssue.badSlugNames).toEqual(['麻辣郡肝']);
  expect(a.text).toContain('格有编号名段与册上名对不上');
  const reuseIssue = a.cellReuseIssues.find(
    (r) => r.batch === 7 && r.track === '火锅');
  expect(reuseIssue.badReuseNames).toEqual(['海带丝']);
  expect(a.text).toContain('格有复用说法没写明只登记一件同一编号的');
  const batchDescIssue = a.cellBatchDescIssues.find(
    (r) => r.batch === 7 && r.track === '火锅');
  expect(batchDescIssue.badBatchDescNames).toEqual(['海带丝', '没编号的一味', '海带（散装）']);
  expect(a.text).toContain('格有样子说明批次与登记批次对不上的');
  const descKindIssue = a.cellDescKindIssues.find(
    (r) => r.batch === 7 && r.track === '火锅');
  expect(descKindIssue.badDescKindNames).toEqual(['海带丝', '没编号的一味', '海带（散装）']);
  expect(a.text).toContain('格有样子说明没写明典型食材的');
  const descTrackIssue = a.cellDescTrackIssues.find(
    (r) => r.batch === 7 && r.track === '火锅');
  expect(descTrackIssue.badDescTrackNames).toEqual(['海带丝', '没编号的一味', '海带（散装）']);
  expect(a.text).toContain('格有样子说明赛道说法对不上的');
  expect(a.batchCoverage[6].missingTracks).toContain('烧烤');
  expect(a.text).toContain('缺格补录清单');
  expect(a.text).toContain('格编号有对不上的');
  expect(a.text).toContain('格有同名多件');
  const html = ctx.asset416CardHTML('audit');
  expect(html).toContain('第1批火锅赛道现有0味、差3味');
  expect(html).toContain('序号断号');
  expect(html).toContain('不擅自登记');
  expect(html).toContain('格内同名复核');
  expect(html).toContain('同名（海带丝）');
  expect(html).toContain('逐批赛道覆盖');
  expect(html).toContain('格内编号类段与册上类名复核');
  expect(html).toContain('类名对不上（海带丝）');
  expect(html).toContain('不擅自改名改号');
  expect(html).toContain('格内登记单位复核');
  expect(html).toContain('单位对不上（海带丝）');
  expect(html).toContain('不擅自改单位');
  expect(html).toContain('格内样子细致程度复核');
  expect(html).toContain('样子细致程度对不上（海带丝）');
  expect(html).toContain('不擅自改样子细致程度');
  expect(html).toContain('格内样子说明复核');
  expect(html).toContain('样子说明没写明（海带丝）');
  expect(html).toContain('不擅自补写');
  expect(html).toContain('格内赛道清单复核');
  expect(html).toContain('赛道清单对不上（海带丝）');
  expect(html).toContain('不擅自改赛道清单');
  expect(html).toContain('格内名称写法复核');
  expect(html).toContain('名称写法对不上（海带（散装））');
  expect(html).toContain('不擅自改名');
  expect(html).toContain('格内编号序号连续性复核');
  expect(html).toContain('格内编号册码段复核');
  expect(html).toContain('格内编号名段复核');
  expect(html).toContain('名段对不上（麻辣郡肝）');
  expect(html).toContain('格内复用说法复核');
  expect(html).toContain('复用说法没写明（海带丝）');
  expect(html).toContain('格内样子说明批次说法复核');
  expect(html).toContain('样子说明批次对不上（海带丝、没编号的一味、海带（散装））');
  expect(html).toContain('不擅自改说明');
  expect(html).toContain('格内样子说明典型食材说法复核');
  expect(html).toContain('样子说明典型食材说法对不上（海带丝、没编号的一味、海带（散装））');
  expect(html).toContain('格内样子说明赛道说法复核');
  expect(html).toContain('样子说明赛道说法对不上（海带丝、没编号的一味、海带（散装））');
  expect(html).toContain('不擅自改说法');
  expect(html).toContain('序号缺号（海带丝缺001、002）');
  expect(html).toContain('不擅自补号');
});

test('v4.16审计性能：单卡渲染毫秒级，重复渲染走缓存不重复收集', () => {
  const ctx = load(fullFixtures(), true);
  const t0 = Date.now();
  const html1 = ctx.asset416CardHTML('audit');
  const firstMs = Date.now() - t0;
  const t1 = Date.now();
  const html2 = ctx.asset416CardHTML('audit');
  const secondMs = Date.now() - t1;
  const t2 = Date.now();
  ctx.asset416View();
  ctx.asset416Books();
  ctx.asset416ReuseAudit();
  const burstMs = Date.now() - t2;
  expect(html2).toBe(html1);
  expect(firstMs).toBeLessThan(2000);
  expect(secondMs).toBeLessThan(500);
  expect(burstMs).toBeLessThan(500);
});
