/* 物件总册第五步 v3.88 测试：九册复用核对（收齐九册、
 * 重号/错册/同名/精度档查得出、没对上的册明说暂缺不
 * 拿零冒充）、食材赛道专属抽样第二批（与第一批不重
 * 名、统一编号去重、现账已登记的沿用原编号、规划口径
 * 明说非现账、菜单调用缺口只读）、纯看样子不带经营数
 * 值、只读不落键、界面无架构词。 */
import { test, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const SRC = readFileSync(new URL('../../asset388.js', import.meta.url), 'utf8');
const SRC383 = readFileSync(new URL('../../asset383.js', import.meta.url), 'utf8');
const SRC384 = readFileSync(new URL('../../asset384.js', import.meta.url), 'utf8');
const SRC386 = readFileSync(new URL('../../asset386.js', import.meta.url), 'utf8');
const SRC387 = readFileSync(new URL('../../asset387.js', import.meta.url), 'utf8');

function load(fixtures, withPrev) {
  const ctx = { console };
  vm.createContext(ctx);
  if (withPrev) {
    vm.runInContext(SRC383, ctx);
    vm.runInContext(SRC384, ctx);
    vm.runInContext(SRC386, ctx);
    vm.runInContext(SRC387, ctx);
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
        ['豆腐', '1份', '1份', 1, '正常'], // 同名只算一味
      ] },
      dishes: {
        menu: ['d1', 'd2', 'dX'],
        library: [
          { id: 'd1', name: '招牌牛腩煲', recipe: [
            { inv: '牛腩', qty: 2 }, { inv: '番茄', qty: 1 } ] },
          { id: 'd2', name: '拿铁', recipe: [
            { inv: '咖啡豆', qty: 0.2 }, { inv: '牛奶', qty: 1 } ] },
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
  return ctx.asset388Books().find((b) => b.key === key);
}

test('头尾标记 v3.88，源码不写账不落键、不调清洗补种子的入口', () => {
  expect(SRC).toContain('物件总册第五步（sandbox/asset388.js）v3.88');
  expect(SRC).toContain('物件总册第五步结束 v3.88');
  expect(SRC).not.toMatch(/GAME\.state\.[A-Za-z_$][\w$]*\s*=[^=]/);
  expect(SRC).not.toMatch(/localStorage|sessionStorage/);
  expect(SRC).not.toMatch(/ingredient382View\(|ingredient380View\(|decor3dStyleOf\(|decor3dSignOf\(/);
});

test('九册复用核对：九册收齐、编号无重号无错册、复用点得到', () => {
  const ctx = load(fullFixtures(), true);
  const books = ctx.asset388Books();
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
      expect(ctx.asset388IdCheck(e.id, b.key)).toMatchObject({ bookKey: b.key });
      expect(ctx.asset383IdParse(e.id)).toMatchObject({ libKey: b.key });
      // 纯看样子不带经营数值
      expect(e.price).toBeUndefined();
      expect(e.comfort).toBeUndefined();
      expect(e.qty).toBeUndefined();
    });
  });
  const a = ctx.asset388ReuseAudit();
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
  // 复用实证：同一种墙面两家店、同一台灶台两家店摆、
  // 牛奶与豆腐多赛道共用，都是同一编号
  const proofNames = a.reuseProof.map((r) => r.name);
  expect(a.reuseProofCount).toBeGreaterThanOrEqual(proofNames.length);
  expect(ctx.asset388View().dateText).toMatch(/年.*月.*日/);
});

test('复用实证点名：墙面、灶台、多赛道共用的味', () => {
  const ctx = load(fullFixtures(), true);
  // 点名上限之外也算数：照全池核对这几件确实多处取用
  const pool = ctx.asset388Books().flatMap((b) => b.entries);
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
});

test('抽样第二批：36味、每赛道至少三味、与第一批不重名、共用去重', () => {
  const ctx = load(fullFixtures(), true);
  const s = ctx.asset388TrackSample2();
  expect(s.tracks.length).toBe(12);
  expect(s.tracks.map((t) => t.name)).toEqual([
    '火锅', '烧烤', '中餐', '西餐', '日料', '韩餐',
    '咖啡', '甜品', '烘焙', '汉堡炸鸡', '茶饮', '中式快餐']);
  s.tracks.forEach((t) => expect(t.sampleCount).toBeGreaterThanOrEqual(3));
  expect(s.sampleCount).toBe(36);
  expect(s.sharedCount).toBeGreaterThanOrEqual(20);
  expect(s.sharedNames).toContain('豆腐');
  expect(s.sharedNames).toContain('白砂糖');
  // 与第一批不重名、不重号
  const firstNames = ctx.ASSET387_SAMPLE.map((x) => x.name);
  const secondNames = ctx.ASSET388_SAMPLE.map((x) => x.name);
  expect(secondNames.filter((n) => firstNames.includes(n))).toEqual([]);
  expect(new Set(secondNames).size).toBe(36);
  expect(new Set(ctx.ASSET388_SAMPLE.map((x) => x.slug)).size).toBe(36);
  // 规划口径明说非现账、两批合计仍只是抽样
  expect(s.firstBatchCount).toBe(47);
  expect(s.cumulativeCount).toBe(83);
  expect(s.planText).toContain('规划参考，不是现账已经建好的数');
  expect(s.planText).toContain('两批抽样加起来登记了83味');
  expect(s.planText).toContain('不冒充整库建好');
  expect(s.text).toContain('只登记一件、一个编号');
});

test('现账已登记的照抽样编号合并：豆腐番茄不重复登记，食材册共83件', () => {
  const ctx = load(fullFixtures(), true);
  const s = ctx.asset388TrackSample2();
  // 豆腐仓里已登记、番茄菜单真用到，上一册已逐件并进来
  expect(s.mergedCount).toBe(2);
  expect(s.newCount).toBe(34);
  const food = bookOf(ctx, 'food');
  // 第一批47 + 现账另有豆腐番茄2 + 第二批新登记34
  expect(food.registered).toBe(83);
  const tofu = food.entries.filter((e) => e.name === '豆腐');
  expect(tofu.length).toBe(1);
  const tofuSample = s.entries.find((e) => e.name === '豆腐');
  expect(tofuSample.merged).toBe(true);
  expect(tofuSample.id).toBe(tofu[0].id);
  expect(tofuSample.id).toBe('xw-fod-protein-tofu-001');
  expect(tofu[0].sample).toBe(true);
  expect(tofu[0].batch).toBe(2);
  expect(tofuSample.countText).toContain('照抽样编号');
  const tomato = s.entries.find((e) => e.name === '番茄');
  expect(tomato.merged).toBe(true);
  expect(tomato.inStock).toBe(false);
  expect(tomato.called).toBe(true);
  // 第二批新登记的照统一编号，一味一号
  const tuna = food.entries.find((e) => e.name === '金枪鱼');
  expect(tuna.id).toBe('xw-fod-protein-tuna-001');
  expect(tuna.batch).toBe(2);
  expect(food.entries.filter((e) => e.batch === 2).length).toBe(36);
  expect(food.entries.filter((e) => e.batch === 1).length).toBe(47);
});

test('菜单调用缺口只读：调用几味、仓里几味、缺哪几味', () => {
  const ctx = load(fullFixtures(), true);
  const s = ctx.asset388TrackSample2();
  // 菜单调用牛腩番茄咖啡豆牛奶 4 味；仓里牛腩青菜牛奶豆腐 4 味
  expect(s.gap.calledCount).toBe(4);
  expect(s.gap.stockCount).toBe(4);
  expect(s.gap.missingCount).toBe(2);
  expect(s.gap.missingNames).toEqual(['咖啡豆', '番茄']);
  expect(s.gap.text).toContain('缺口只摆出来看，不在这册里补账');
  expect(s.batch2GapNames).toEqual(['番茄']);
  // 没上菜单的松露不算调用、也不进册
  expect(bookOf(ctx, 'food').entries.find((e) => e.name === '松露'))
    .toBeUndefined();
});

test('前面几册全缺：第二批照样在册，其余八册明说暂缺不拿零冒充', () => {
  const ctx = load();
  const a = ctx.asset388ReuseAudit();
  expect(a.missingBooks.length).toBe(8);
  expect(a.partialBooks).toEqual(['食材册']);
  expect(a.clean).toBe(false);
  expect(a.text).toContain('先不报数、也不算核对过');
  expect(a.checkText).toContain('还不能算核对齐');
  expect(bookOf(ctx, 'food').registered).toBeNull();
  expect(bookOf(ctx, 'food').entries.length).toBe(36);
  expect(bookOf(ctx, 'character').registered).toBeNull();
  expect(bookOf(ctx, 'character').countText).toContain('先不报数');
  const s = ctx.asset388TrackSample2();
  expect(s.firstBatchCount).toBeNull();
  expect(s.cumulativeCount).toBeNull();
  expect(s.planText).toContain('两批合计先不报数');
  expect(s.gap).toBeNull();
  expect(s.text).toContain('缺口暂缺，不编数');
  expect(ctx.asset388View().selectedAudit).toBe(true);
  expect(ctx.asset388View('__proto__').selectedAudit).toBe(true);
  expect(ctx.asset388CardHTML('character')).toContain('暂缺');
});

test('核对查得出：重号、错册、同名多件、精度档没写明', () => {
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
  ]);
  const a = ctx.asset388ReuseAudit();
  expect(a.dupCount).toBe(1);
  expect(a.dup[0].id).toBe('xw-chr-staff-store-001');
  expect(a.badCount).toBe(2); // 错册一件 + 重号那件册码也对不上车辆册
  expect(a.sameNameCount).toBe(1);
  expect(a.sameName[0].name).toBe('门店店员');
  expect(a.tierMissingCount).toBe(1);
  expect(a.clean).toBe(false);
  expect(a.checkText).toContain('先别照这册取用');
  const html = ctx.asset388CardHTML('audit');
  expect(html).toContain('同名多件待核对');
  expect(html).toContain('不擅自合并');
});

test('编号校验：九册册码都认，坏样子、错册、重号查得出', () => {
  const ctx = load(fullFixtures(), true);
  expect(ctx.asset388IdCheck('xw-chr-staff-store-001', 'character'))
    .toMatchObject({ cat: 'staff', name: 'store', seq: 1 });
  expect(ctx.asset388IdCheck('xw-vfx-kitchen-steam-001', 'vfx'))
    .toMatchObject({ bookKey: 'vfx' });
  expect(ctx.asset388IdCheck('xw-fod-protein-tofu-001', 'food'))
    .toMatchObject({ cat: 'protein', name: 'tofu' });
  expect(ctx.asset388IdCheck('xw-fod-protein-tofu-001', 'prop')).toBeNull();
  expect(ctx.asset388IdCheck('xw-xxx-staff-store-001')).toBeNull();
  expect(ctx.asset388IdCheck('xw-env-wall-greenpanel-000')).toBeNull();
  expect(ctx.asset388IdCheck('xw-env-Wall-greenpanel-001')).toBeNull();
  expect(ctx.asset388IdCheck('__proto__')).toBeNull();
  expect(ctx.asset388IdCheck(null)).toBeNull();
  const bad = ctx.asset388Validate([
    { id: 'xw-prp-sign-brandglow-001', bookKey: 'prop' },
    { id: 'xw-prp-sign-brandglow-001', bookKey: 'prop' },
    { id: 'xw-prp-sign-brandglow-001', bookKey: 'food' },
    { id: '乱编的号', bookKey: 'environment' },
  ]);
  expect(bad.ok).toBe(false);
  expect(bad.dup).toEqual(['xw-prp-sign-brandglow-001']);
  expect(bad.bad.length).toBe(2);
  const all = ctx.asset388Validate();
  expect(all.ok).toBe(true);
  expect(all.total).toBe(ctx.asset388ReuseAudit().poolCount);
});

test('只看不落键：看卡点页不动现账', () => {
  const fx = fullFixtures();
  const before = JSON.stringify(fx.GAME);
  const ctx = load(fx, true);
  ctx.asset388View('sample2');
  ctx.asset388CardHTML('food');
  ctx.asset388ReuseAudit();
  ctx.asset388TrackSample2();
  const btn = {
    attrs: { 'data-a388-book': 'sample2' },
    getAttribute(k) { return this.attrs[k]; },
    addEventListener(ev, fn) { this.fn = fn; },
  };
  const root = { querySelectorAll: () => [btn], innerHTML: '' };
  let redraws = 0;
  ctx.asset388Bind(root, () => { redraws++; });
  ctx.asset388Bind(root, () => { redraws += 100; }); // 重绑不叠
  btn.fn();
  expect(redraws).toBe(1);
  expect(ctx.asset388View().selectedSample).toBe(true);
  expect(JSON.stringify(fx.GAME)).toBe(before);
  expect(ctx.asset388Mount(null)).toBe(false);
  expect(ctx.asset388Mount({ appendChild() {} })).toBe(false); // 无 document
});

test('卡片文案：核对与第二批展开点名、复用同编号、无架构词、名字转义', () => {
  const fx = fullFixtures();
  fx.GAME.state.stores.list[0].name = '<script>广州1店</script>';
  const ctx = load(fx, true);
  const audit = ctx.asset388CardHTML('audit');
  expect((audit.match(/data-a388-book=/g) || []).length).toBe(11);
  expect(audit).toContain('九册复用核对');
  expect(audit).toContain('人物册');
  expect(audit).toContain('特效册');
  expect(audit).toContain('同一编号');
  expect(audit).toContain('主要精度档');
  const sample = ctx.asset388CardHTML('sample2');
  expect(sample).toContain('十二赛道食材抽样第二批');
  expect(sample).toContain('火锅赛道');
  expect(sample).toContain('中式快餐赛道');
  expect(sample).toContain('豆腐');
  expect(sample).toContain('规划参考，不是现账已经建好的数');
  expect(sample).toContain('菜单用到、仓里还没登记的有2味');
  expect(sample).toContain('沿用原编号');
  const food = ctx.asset388CardHTML('food');
  expect(food).toContain('食材册');
  expect(food).toContain('其余23件照编号在册');
  const env = ctx.asset388CardHTML('environment');
  expect(env).toContain('墨绿墙板');
  expect(env).toContain('&lt;script&gt;');
  expect(env).not.toContain('<script>广州1店');
  [audit, sample, food, env].forEach((h) => {
    expect(h).not.toContain('12800'); // 造价不进纯看样子的卡
    expect(h).not.toMatch(/GLB|LOD|PBR|glTF|实例化|骨骼|贴图|三角面|draw ?call|引擎|模型口径|状态机/i);
    expect(h).toContain('min-height:44px');
  });
});
