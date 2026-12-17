/* 物件总册第八步 v3.92 测试：九册复用核对深化一小步
 * （收齐九册、重号/错册/同名分清同册与跨册/精度档/
 * 样子说明待补/食材批次账查得出、账上点得到与只登记
 * 样子按册分开报、样子说明缺口按册列、复用实证分多
 * 赛道共用与多处取用两类、没对上的册明说暂缺不拿零
 * 冒充）、食材赛道专属抽样第五批（与前四批一百五十五
 * 味不重名、统一
 * 编号去重、现账已登记的沿用原编号、规划口径明说非
 * 现账、菜单调用缺口只读）、纯看样子不带经营数值、
 * 只读不落键、界面无架构词。 */
import { test, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const SRC = readFileSync(new URL('../../asset392.js', import.meta.url), 'utf8');
const SRC383 = readFileSync(new URL('../../asset383.js', import.meta.url), 'utf8');
const SRC384 = readFileSync(new URL('../../asset384.js', import.meta.url), 'utf8');
const SRC386 = readFileSync(new URL('../../asset386.js', import.meta.url), 'utf8');
const SRC387 = readFileSync(new URL('../../asset387.js', import.meta.url), 'utf8');
const SRC388 = readFileSync(new URL('../../asset388.js', import.meta.url), 'utf8');
const SRC390 = readFileSync(new URL('../../asset390.js', import.meta.url), 'utf8');
const SRC391 = readFileSync(new URL('../../asset391.js', import.meta.url), 'utf8');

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
            { inv: '白桃', qty: 1 }, { inv: '乌龙茶', qty: 0.1 } ] },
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
  return ctx.asset392Books().find((b) => b.key === key);
}

test('头尾标记 v3.92，源码不写账不落键、不调清洗补种子的入口', () => {
  expect(SRC).toContain('物件总册第八步（sandbox/asset392.js）v3.92');
  expect(SRC).toContain('物件总册第八步结束 v3.92');
  expect(SRC).not.toMatch(/GAME\.state\.[A-Za-z_$][\w$]*\s*=[^=]/);
  expect(SRC).not.toMatch(/localStorage|sessionStorage/);
  expect(SRC).not.toMatch(/ingredient382View\(|ingredient380View\(|decor3dStyleOf\(|decor3dSignOf\(/);
});

test('九册复用核对：九册收齐、编号无重号无错册、复用点得到', () => {
  const ctx = load(fullFixtures(), true);
  const books = ctx.asset392Books();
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
      expect(ctx.asset392IdCheck(e.id, b.key)).toMatchObject({ bookKey: b.key });
      expect(ctx.asset383IdParse(e.id)).toMatchObject({ libKey: b.key });
      // 纯看样子不带经营数值
      expect(e.price).toBeUndefined();
      expect(e.comfort).toBeUndefined();
      expect(e.qty).toBeUndefined();
    });
  });
  const a = ctx.asset392ReuseAudit();
  expect(a.missingBooks).toEqual([]);
  expect(a.partialBooks).toEqual([]);
  expect(a.dupCount).toBe(0);
  expect(a.badCount).toBe(0);
  expect(a.sameNameCount).toBe(0);
  expect(a.tierMissingCount).toBe(0);
  expect(a.clean).toBe(true);
  expect(a.registered).toBe(books.reduce((s, b) => s + b.registered, 0));
  expect(a.checkText).toContain('没有重号');
  expect(a.checkText).toContain('九册复用核对齐了');
  const tierSum = Object.values(a.tierCounts).reduce((s, n) => s + n, 0);
  expect(tierSum).toBe(a.poolCount);
  // 深化一小步：食材五批批次账、账上点得到与只登记样子
  // 按册分开报、样子说明缺口按册列、复用实证分两类
  expect(a.foodBatchCounts).toEqual(
    { batch1: 47, batch2: 36, batch3: 36, batch4: 36, batch5: 36, sampleNoBatch: 0 });
  expect(a.pointedByBook.length).toBe(9);
  a.pointedByBook.forEach((r) => {
    const b = books.find((x) => x.key === r.key);
    expect(r.pointedCount + r.shapeOnlyCount).toBe(b.entries.length);
  });
  expect(a.pointedByBook.reduce((n, r) => n + r.pointedCount, 0))
    .toBe(a.pointedCount);
  expect(a.descGapsByBook.reduce((n, r) => n + r.gapCount, 0))
    .toBe(a.descMissingCount);
  expect(a.reuseTrackCount).toBeGreaterThanOrEqual(100);
  expect(a.reusePlaceCount).toBeGreaterThan(0);
  expect(a.text).toContain('复用实证分两类');
  expect(a.pointedCount + a.shapeOnlyCount).toBe(a.poolCount);
  expect(a.pointedCount).toBeGreaterThan(0);
  expect(a.text).toContain('只登记样子不算毛病、也不冒充账上在用');
  expect(a.text).toContain('食材抽样第一批47味、第二批36味、第三批36味、第四批36味、第五批36味');
  expect(a.tierGapTotal).toBe(0);
  expect(a.tierGapsByBook).toEqual([]);
  expect(a.idCrossBookCount).toBe(0);
  expect(a.descMissingCount).toBeGreaterThan(0);
  expect(a.checkText).toContain('样子说明还没写明，摆出来待补，不挡照编号取用');
  // 复用实证：同一种墙面两家店、同一台灶台两家店摆、
  // 牛奶与豆腐多赛道共用，都是同一编号
  const proofNames = a.reuseProof.map((r) => r.name);
  expect(a.reuseProofCount).toBeGreaterThanOrEqual(proofNames.length);
  expect(ctx.asset392View().dateText).toMatch(/年.*月.*日/);
});

test('复用实证点名：墙面、灶台、多赛道共用的味', () => {
  const ctx = load(fullFixtures(), true);
  // 点名上限之外也算数：照全池核对这几件确实多处取用
  const pool = ctx.asset392Books().flatMap((b) => b.entries);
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
});

test('抽样第五批：36味、每赛道至少三味、与前四批155味不重名、共用去重', () => {
  const ctx = load(fullFixtures(), true);
  const s = ctx.asset392TrackSample5();
  expect(s.tracks.length).toBe(12);
  expect(s.tracks.map((t) => t.name)).toEqual([
    '火锅', '烧烤', '中餐', '西餐', '日料', '韩餐',
    '咖啡', '甜品', '烘焙', '汉堡炸鸡', '茶饮', '中式快餐']);
  s.tracks.forEach((t) => expect(t.sampleCount).toBeGreaterThanOrEqual(3));
  expect(s.sampleCount).toBe(36);
  expect(s.sharedCount).toBeGreaterThanOrEqual(20);
  expect(s.sharedNames).toContain('香菜');
  expect(s.sharedNames).toContain('咖啡杯套');
  expect(s.packingCount).toBe(1); // 咖啡杯套另算、不算食材味
  // 与前四批一百五十五味不重名、不重号
  const prevNames = ctx.ASSET387_SAMPLE.concat(
    ctx.ASSET388_SAMPLE, ctx.ASSET390_SAMPLE, ctx.ASSET391_SAMPLE)
    .map((x) => x.name);
  expect(prevNames.length).toBe(155);
  const fifthNames = ctx.ASSET392_SAMPLE.map((x) => x.name);
  expect(fifthNames.filter((n) => prevNames.includes(n))).toEqual([]);
  const prevSlugs = ctx.ASSET387_SAMPLE.concat(
    ctx.ASSET388_SAMPLE, ctx.ASSET390_SAMPLE, ctx.ASSET391_SAMPLE)
    .map((x) => x.slug);
  expect(ctx.ASSET392_SAMPLE.map((x) => x.slug)
    .filter((n) => prevSlugs.includes(n))).toEqual([]);
  expect(new Set(fifthNames).size).toBe(36);
  expect(new Set(ctx.ASSET392_SAMPLE.map((x) => x.slug)).size).toBe(36);
  // 规划口径明说非现账、五批合计仍只是抽样
  expect(s.prevBatchCount).toBe(155);
  expect(s.cumulativeCount).toBe(191);
  expect(s.planText).toContain('规划参考，不是现账已经建好的数');
  expect(s.planText).toContain('五批抽样加起来登记了191味');
  expect(s.planText).toContain('不冒充整库建好');
  expect(s.text).toContain('只登记一件、一个编号');
});

test('现账已登记的照抽样编号合并：香菜白桃不重复登记，食材册共191件', () => {
  const ctx = load(fullFixtures(), true);
  const s = ctx.asset392TrackSample5();
  // 香菜仓里已登记、白桃菜单真用到，上一轮已逐件并进来
  expect(s.mergedCount).toBe(2);
  expect(s.newCount).toBe(34);
  const food = bookOf(ctx, 'food');
  // 前四批155 + 现账另有香菜白桃2 + 第五批新登记34
  expect(food.registered).toBe(191);
  const coriander = food.entries.filter((e) => e.name === '香菜');
  expect(coriander.length).toBe(1);
  const corianderSample = s.entries.find((e) => e.name === '香菜');
  expect(corianderSample.merged).toBe(true);
  expect(corianderSample.id).toBe(coriander[0].id);
  expect(corianderSample.id).toBe('xw-fod-veg-coriander-001');
  expect(coriander[0].sample).toBe(true);
  expect(coriander[0].batch).toBe(5);
  expect(corianderSample.countText).toContain('照抽样编号');
  const peach = s.entries.find((e) => e.name === '白桃');
  expect(peach.merged).toBe(true);
  expect(peach.inStock).toBe(false);
  expect(peach.called).toBe(true);
  // 第五批新登记的照统一编号，一味一号
  const brain = food.entries.find((e) => e.name === '猪脑花');
  expect(brain.id).toBe('xw-fod-protein-pigbrain-001');
  expect(brain.batch).toBe(5);
  expect(food.entries.filter((e) => e.batch === 5).length).toBe(36);
  expect(food.entries.filter((e) => e.batch === 4).length).toBe(36);
  expect(food.entries.filter((e) => e.batch === 3).length).toBe(36);
  expect(food.entries.filter((e) => e.batch === 2).length).toBe(36);
  expect(food.entries.filter((e) => e.batch === 1).length).toBe(47);
});

test('菜单调用缺口只读：调用几味、仓里几味、缺哪几味', () => {
  const ctx = load(fullFixtures(), true);
  const s = ctx.asset392TrackSample5();
  // 菜单调用牛腩番茄金针菇咖啡豆牛奶白桃乌龙茶 7 味；
  // 仓里牛腩青菜牛奶豆腐木耳香菜 6 味
  expect(s.gap.calledCount).toBe(7);
  expect(s.gap.stockCount).toBe(6);
  expect(s.gap.missingCount).toBe(5);
  expect(s.gap.missingNames).toEqual(['乌龙茶', '咖啡豆', '番茄', '白桃', '金针菇']);
  expect(s.gap.text).toContain('缺口只摆出来看，不在这册里补账');
  expect(s.batch5GapNames).toEqual(['白桃']);
  // 没上菜单的松露不算调用、也不进册
  expect(bookOf(ctx, 'food').entries.find((e) => e.name === '松露'))
    .toBeUndefined();
});

test('前面几册全缺：第五批照样在册，其余八册明说暂缺不拿零冒充', () => {
  const ctx = load();
  const a = ctx.asset392ReuseAudit();
  expect(a.missingBooks.length).toBe(8);
  expect(a.partialBooks).toEqual(['食材册']);
  expect(a.clean).toBe(false);
  expect(a.text).toContain('先不报数、也不算核对过');
  expect(a.checkText).toContain('还不能算核对齐');
  expect(bookOf(ctx, 'food').registered).toBeNull();
  expect(bookOf(ctx, 'food').entries.length).toBe(36);
  expect(bookOf(ctx, 'character').registered).toBeNull();
  expect(bookOf(ctx, 'character').countText).toContain('先不报数');
  const s = ctx.asset392TrackSample5();
  expect(s.prevBatchCount).toBeNull();
  expect(s.cumulativeCount).toBeNull();
  expect(s.planText).toContain('五批合计先不报数');
  expect(s.gap).toBeNull();
  expect(s.text).toContain('缺口暂缺，不编数');
  expect(ctx.asset392View().selectedAudit).toBe(true);
  expect(ctx.asset392View('__proto__').selectedAudit).toBe(true);
  expect(ctx.asset392CardHTML('character')).toContain('暂缺');
});

test('核对查得出：重号、错册、同名分同册跨册、精度档与批次没写明', () => {
  const ctx = load();
  ctx.asset384Books = () => ([
    { key: 'character', entries: [
      { id: 'xw-chr-staff-store-001', name: '门店店员', tierName: '近看细致' },
      { id: 'xw-chr-staff-hq-001', name: '门店店员', tierName: '近看细致' },
      { id: 'xw-veh-street-car-001', name: '错册的件', tierName: '近看细致' },
      { id: 'xw-chr-guest-diner-001', name: '没写精度档的件', tierName: '' },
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
        sample: true, batch: 0, desc: '抽样登记的一味。' },
    ] },
  ]);
  const a = ctx.asset392ReuseAudit();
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
    { key: 'character', name: '人物册', gapCount: 1, names: ['没写精度档的件'] }]);
  expect(a.foodBatchCounts.sampleNoBatch).toBe(1);
  expect(a.pointedByBook.find((r) => r.key === 'character'))
    .toEqual({ key: 'character', name: '人物册', pointedCount: 0, shapeOnlyCount: 4 });
  expect(a.descGapsByBook.find((r) => r.key === 'character').gapCount).toBe(4);
  expect(a.reuseTrackCount).toBeGreaterThan(0);
  expect(a.descMissingCount).toBeGreaterThan(0);
  expect(a.clean).toBe(false);
  expect(a.checkText).toContain('先别照这册取用');
  const html = ctx.asset392CardHTML('audit');
  expect(html).toContain('同名多件待核对');
  expect(html).toContain('同一册里有重复、又跨了册');
  expect(html).toContain('不擅自合并');
  expect(html).toContain('批次还没写明');
  expect(html).toContain('编号末段同名却分属不同册的1组');
  expect(html).toContain('精度档缺口清单共1件');
  expect(html).toContain('人物册缺1件（没写精度档的件）');
  expect(html).toContain('跨册冲突1个');
  expect(html).toContain('账上点得到与只登记样子按册列');
  expect(html).toContain('复用实证分两类');
  expect(html).toContain('样子说明缺口按册列');
});

test('编号校验：九册册码都认，坏样子、错册、重号查得出', () => {
  const ctx = load(fullFixtures(), true);
  expect(ctx.asset392IdCheck('xw-chr-staff-store-001', 'character'))
    .toMatchObject({ cat: 'staff', name: 'store', seq: 1 });
  expect(ctx.asset392IdCheck('xw-vfx-kitchen-steam-001', 'vfx'))
    .toMatchObject({ bookKey: 'vfx' });
  expect(ctx.asset392IdCheck('xw-fod-protein-tofu-001', 'food'))
    .toMatchObject({ cat: 'protein', name: 'tofu' });
  expect(ctx.asset392IdCheck('xw-fod-protein-tofu-001', 'prop')).toBeNull();
  expect(ctx.asset392IdCheck('xw-xxx-staff-store-001')).toBeNull();
  expect(ctx.asset392IdCheck('xw-env-wall-greenpanel-000')).toBeNull();
  expect(ctx.asset392IdCheck('xw-env-Wall-greenpanel-001')).toBeNull();
  expect(ctx.asset392IdCheck('__proto__')).toBeNull();
  expect(ctx.asset392IdCheck(null)).toBeNull();
  const bad = ctx.asset392Validate([
    { id: 'xw-prp-sign-brandglow-001', bookKey: 'prop' },
    { id: 'xw-prp-sign-brandglow-001', bookKey: 'prop' },
    { id: 'xw-prp-sign-brandglow-001', bookKey: 'food' },
    { id: '乱编的号', bookKey: 'environment' },
  ]);
  expect(bad.ok).toBe(false);
  expect(bad.dup).toEqual(['xw-prp-sign-brandglow-001']);
  expect(bad.bad.length).toBe(2);
  const all = ctx.asset392Validate();
  expect(all.ok).toBe(true);
  expect(all.total).toBe(ctx.asset392ReuseAudit().poolCount);
});

test('只看不落键：看卡点页不动现账', () => {
  const fx = fullFixtures();
  const before = JSON.stringify(fx.GAME);
  const ctx = load(fx, true);
  ctx.asset392View('sample5');
  ctx.asset392CardHTML('food');
  ctx.asset392ReuseAudit();
  ctx.asset392TrackSample5();
  const btn = {
    attrs: { 'data-a392-book': 'sample5' },
    getAttribute(k) { return this.attrs[k]; },
    addEventListener(ev, fn) { this.fn = fn; },
  };
  const root = { querySelectorAll: () => [btn], innerHTML: '' };
  let redraws = 0;
  ctx.asset392Bind(root, () => { redraws++; });
  ctx.asset392Bind(root, () => { redraws += 100; }); // 重绑不叠
  btn.fn();
  expect(redraws).toBe(1);
  expect(ctx.asset392View().selectedSample).toBe(true);
  expect(JSON.stringify(fx.GAME)).toBe(before);
  expect(ctx.asset392Mount(null)).toBe(false);
  expect(ctx.asset392Mount({ appendChild() {} })).toBe(false); // 无 document
});

test('卡片文案：核对与第五批展开点名、复用同编号、无架构词、名字转义', () => {
  const fx = fullFixtures();
  fx.GAME.state.stores.list[0].name = '<script>广州1店</script>';
  const ctx = load(fx, true);
  const audit = ctx.asset392CardHTML('audit');
  expect((audit.match(/data-a392-book=/g) || []).length).toBe(11);
  expect(audit).toContain('九册复用核对');
  expect(audit).toContain('人物册');
  expect(audit).toContain('特效册');
  expect(audit).toContain('同一编号');
  expect(audit).toContain('主要精度档');
  expect(audit).toContain('账上点得到例子的');
  expect(audit).toContain('食材抽样第一批47味、第二批36味、第三批36味、第四批36味、第五批36味');
  expect(audit).toContain('账上点得到与只登记样子按册列');
  expect(audit).toContain('复用实证分两类');
  expect(audit).toContain('样子说明还没写明的');
  const sample = ctx.asset392CardHTML('sample5');
  expect(sample).toContain('十二赛道食材抽样第五批');
  expect(sample).toContain('火锅赛道');
  expect(sample).toContain('中式快餐赛道');
  expect(sample).toContain('香菜');
  expect(sample).toContain('规划参考，不是现账已经建好的数');
  expect(sample).toContain('菜单用到、仓里还没登记的有5味');
  expect(sample).toContain('沿用原编号');
  const food = ctx.asset392CardHTML('food');
  expect(food).toContain('食材册');
  expect(food).toContain('其余131件照编号在册');
  const env = ctx.asset392CardHTML('environment');
  expect(env).toContain('墨绿墙板');
  expect(env).toContain('&lt;script&gt;');
  expect(env).not.toContain('<script>广州1店');
  [audit, sample, food, env].forEach((h) => {
    expect(h).not.toContain('12800'); // 造价不进纯看样子的卡
    expect(h).not.toMatch(/GLB|LOD|PBR|glTF|实例化|骨骼|贴图|三角面|draw ?call|引擎|模型口径|状态机/i);
    expect(h).toContain('min-height:44px');
  });
});
