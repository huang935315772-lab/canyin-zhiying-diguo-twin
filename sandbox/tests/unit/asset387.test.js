/* 物件总册第四步 v3.87 测试：食材/环境/道具三册逐件登
 * 记、照现账数、数不到明说暂缺、十二赛道食材抽样实体
 * 登记统一编号去重、规划口径明说非现账、门店菜单调用
 * 缺口只读、编号校验、复用同编号、纯看样子不带经营数
 * 值、只读不落键、界面无架构词。 */
import { test, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const SRC = readFileSync(new URL('../../asset387.js', import.meta.url), 'utf8');
const SRC383 = readFileSync(new URL('../../asset383.js', import.meta.url), 'utf8');

function load(fixtures, with383) {
  const ctx = { console };
  vm.createContext(ctx);
  if (with383) vm.runInContext(SRC383, ctx);
  vm.runInContext(SRC, ctx);
  Object.assign(ctx, fixtures || {});
  return ctx;
}
function fullFixtures() {
  return {
    GAME: { state: {
      time: { day: 214 },
      stores: { list: [
        { id: 's1', name: '行无疆·广州1店', status: '营业中',
          decor3d: { items: [], sign: 'brandGlow',
            style: { wall: 'greenPanel', floor: 'oakFloor' } } },
        { id: 's2', name: '行无疆·广州2店', status: '营业中',
          decor3d: { items: [], sign: 'neonTube',
            style: { wall: 'greenPanel', floor: 'greyStone' } } },
        { id: 's3', name: '筹备店', status: '筹备中' },
      ] },
      inventory: { items: [
        ['牛腩', '38份', '6份', 6, '正常'],
        ['青菜', '20份', '8份', 2, '偏低'],
        ['牛奶', '12份', '4份', 3, '正常'],
        { name: '神秘调料', qty: 5 },
        ['牛腩', '1份', '1份', 1, '正常'], // 同名只算一味
      ] },
      dishes: {
        menu: ['d1', 'd2', 'dX'],
        library: [
          { id: 'd1', name: '招牌牛腩煲', recipe: [
            { inv: '牛腩', qty: 2 }, { inv: '青菜', qty: 1 },
            { inv: '生抽', qty: 0.1 } ] },
          { id: 'd2', name: '拿铁', recipe: [
            { inv: '咖啡豆', qty: 0.2 }, { inv: '牛奶', qty: 1 } ] },
          { id: 'd3', name: '没上菜单的菜', recipe: [
            { inv: '松露', qty: 1 } ] },
        ],
      },
    } },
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
  return ctx.asset387Books().find((b) => b.key === key);
}
function entryOf(ctx, bookKey, id) {
  return bookOf(ctx, bookKey).entries.find((e) => e.id === id);
}
function foodByName(ctx, name) {
  return bookOf(ctx, 'food').entries.find((e) => e.name === name);
}

test('头尾标记 v3.87，源码不写账不落键、不调清洗补种子的入口', () => {
  expect(SRC).toContain('物件总册第四步（sandbox/asset387.js）v3.87');
  expect(SRC).toContain('物件总册第四步结束 v3.87');
  expect(SRC).not.toMatch(/GAME\.state\.[A-Za-z_$][\w$]*\s*=[^=]/);
  expect(SRC).not.toMatch(/localStorage|sessionStorage/);
  expect(SRC).not.toMatch(/ingredient382View\(|ingredient380View\(|decor3dStyleOf\(|decor3dSignOf\(/);
});

test('剩余三册逐件登记：食材抽样47味、环境道具照图册加先登记的样子', () => {
  const ctx = load(fullFixtures());
  expect(ctx.ASSET387_BOOKS.map((b) => b.key))
    .toEqual(['food', 'environment', 'prop']);
  // 食材：抽样 47 + 现账另有神秘调料 1（牛腩青菜牛奶生抽咖啡豆已在抽样里）
  expect(bookOf(ctx, 'food').sampleCount).toBe(47);
  expect(bookOf(ctx, 'food').extraCount).toBe(1);
  expect(bookOf(ctx, 'food').registered).toBe(48);
  // 环境：墙2+地2+街面4；道具：招牌2+手边小件5
  expect(bookOf(ctx, 'environment').registered).toBe(8);
  expect(bookOf(ctx, 'prop').registered).toBe(7);
  expect(entryOf(ctx, 'environment', 'xw-env-wall-greenpanel-001').name)
    .toBe('墨绿墙板');
  expect(entryOf(ctx, 'environment', 'xw-env-floor-oakfloor-001').catName)
    .toBe('地面');
  expect(entryOf(ctx, 'environment', 'xw-env-street-tree-001').name)
    .toBe('行道树');
  expect(entryOf(ctx, 'prop', 'xw-prp-sign-brandglow-001').name)
    .toBe('品牌发光字');
  expect(entryOf(ctx, 'prop', 'xw-prp-table-tray-001').name).toBe('托盘');
  ctx.asset387Books().forEach((b) => {
    expect(['近看细致', '中景清楚', '远看简洁']).toContain(b.tierName);
    expect(b.reuse).toContain('同一编号');
    b.entries.forEach((e) => {
      expect(e.idOk).toBe(true);
      expect(ctx.asset387IdCheck(e.id, b.key)).toMatchObject({ bookKey: b.key });
      // 纯看样子不带经营数值
      expect(e.price).toBeUndefined();
      expect(e.comfort).toBeUndefined();
      expect(e.qty).toBeUndefined();
    });
  });
  const v = ctx.asset387View();
  expect(v.registered).toBe(63);
  expect(v.check).toEqual({ ok: true, total: 63, bad: [], dup: [] });
  expect(v.checkText).toContain('没有重号');
  expect(v.dateText).toMatch(/年.*月.*日/);
});

test('照现账数：墙面地面招牌照已保存装修数，街面小件暂缺不编', () => {
  const ctx = load(fullFixtures());
  const wall = entryOf(ctx, 'environment', 'xw-env-wall-greenpanel-001');
  expect(wall.count).toBe(2);
  expect(wall.examples).toEqual(['行无疆·广州1店', '行无疆·广州2店']);
  expect(wall.note).toContain('没选过的店不硬安开局样子');
  expect(entryOf(ctx, 'environment', 'xw-env-wall-warmplaster-001').count).toBe(0);
  expect(entryOf(ctx, 'environment', 'xw-env-floor-oakfloor-001').count).toBe(1);
  expect(entryOf(ctx, 'prop', 'xw-prp-sign-neontube-001').count).toBe(1);
  const tree = entryOf(ctx, 'environment', 'xw-env-street-tree-001');
  expect(tree.count).toBeNull();
  expect(tree.countText).toContain('暂缺不编');
  expect(entryOf(ctx, 'prop', 'xw-prp-table-tableware-001').count).toBeNull();
});

test('十二赛道抽样：每赛道至少四味、共用去重只登记一件', () => {
  const ctx = load(fullFixtures());
  const s = ctx.asset387TrackSample();
  expect(s.tracks.length).toBe(12);
  expect(s.tracks.map((t) => t.name)).toEqual([
    '火锅', '烧烤', '中餐', '西餐', '日料', '韩餐',
    '咖啡', '甜品', '烘焙', '汉堡炸鸡', '茶饮', '中式快餐']);
  s.tracks.forEach((t) => expect(t.sampleCount).toBeGreaterThanOrEqual(4));
  expect(s.sampleCount).toBe(47);
  expect(s.sharedCount).toBe(12);
  expect(s.sharedNames).toContain('牛奶');
  expect(s.sharedNames).toContain('黄油');
  // 牛奶五条赛道共用，食材册里只有一件、一个编号
  const milks = bookOf(ctx, 'food').entries.filter((e) => e.name === '牛奶');
  expect(milks.length).toBe(1);
  expect(milks[0].id).toBe('xw-fod-drink-milk-001');
  expect(milks[0].tracks).toEqual(['咖啡', '甜品', '烘焙', '茶饮', '西餐']);
  expect(foodByName(ctx, '毛肚').tracks).toEqual(['火锅']);
  expect(foodByName(ctx, '三文鱼').id).toBe('xw-fod-protein-salmon-001');
  // 规划口径明说非现账、抽样不冒充整库
  expect(s.planText).toContain('规划参考，不是现账已经建好的数');
  expect(s.planText).toContain('不冒充整库建好');
  expect(s.text).toContain('只登记一件、一个编号');
});

test('菜单调用缺口只读：调用几味、仓里几味、缺哪几味', () => {
  const ctx = load(fullFixtures());
  const s = ctx.asset387TrackSample();
  // 菜单调用牛腩青菜生抽咖啡豆牛奶 5 味；仓里牛腩青菜牛奶神秘调料 4 味
  expect(s.gap.calledCount).toBe(5);
  expect(s.gap.stockCount).toBe(4);
  expect(s.gap.missingCount).toBe(2);
  expect(s.gap.missingNames).toEqual(['咖啡豆', '生抽']);
  expect(s.gap.text).toContain('缺口只摆出来看，不在这册里补账');
  // 没上菜单的松露不算调用
  expect(foodByName(ctx, '松露')).toBeUndefined();
  const soy = foodByName(ctx, '生抽');
  expect(soy.inStock).toBe(false);
  expect(soy.called).toBe(true);
  expect(soy.countText).toContain('这味是缺口');
  expect(soy.examples).toEqual(['招牌牛腩煲']);
  const beef = foodByName(ctx, '牛腩');
  expect(beef.inStock).toBe(true);
  expect(beef.called).toBe(true);
  // 现账另有的味照名字编稳定编号，同名同号
  const extra = foodByName(ctx, '神秘调料');
  expect(extra.sample).toBe(false);
  expect(extra.id).toMatch(/^xw-fod-seasoning-n[0-9a-z]+-001$/);
  const ctx2 = load(fullFixtures());
  expect(foodByName(ctx2, '神秘调料').id).toBe(extra.id);
});

test('现账全缺：抽样与先登记的样子照样在册，数与缺口明说暂缺', () => {
  const ctx = load();
  const v = ctx.asset387View();
  expect(bookOf(ctx, 'food').registered).toBeNull();
  expect(bookOf(ctx, 'food').entries.length).toBe(47);
  expect(bookOf(ctx, 'food').knownCount).toBe(0);
  expect(bookOf(ctx, 'food').countText).toContain('先不报数');
  expect(foodByName(ctx, '牛奶').inStock).toBeNull();
  expect(foodByName(ctx, '牛奶').countText).toContain('暂缺');
  expect(bookOf(ctx, 'environment').status).toBe('partial');
  expect(bookOf(ctx, 'environment').registered).toBeNull();
  expect(bookOf(ctx, 'environment').entries.length).toBe(4);
  expect(bookOf(ctx, 'environment').countText).toContain('先不报数');
  expect(bookOf(ctx, 'prop').status).toBe('partial');
  expect(bookOf(ctx, 'prop').registered).toBeNull();
  expect(bookOf(ctx, 'prop').entries.length).toBe(5);
  expect(v.sample.gap).toBeNull();
  expect(v.sample.text).toContain('缺口暂缺，不编数');
  expect(v.selected.key).toBe('food');
  expect(ctx.asset387View('__proto__').selected.key).toBe('food');
  expect(ctx.asset387CardHTML('environment')).toContain('暂缺');
});

test('图册在装修不在：件照样登记，眼下几家在用暂缺', () => {
  const fx = fullFixtures();
  fx.GAME.state.stores.list.forEach((s) => { delete s.decor3d; });
  const ctx = load(fx);
  const wall = entryOf(ctx, 'environment', 'xw-env-wall-greenpanel-001');
  expect(wall.count).toBeNull();
  expect(wall.countText).toContain('暂缺');
  expect(entryOf(ctx, 'prop', 'xw-prp-sign-brandglow-001').count).toBeNull();
});

test('编号校验：坏样子、错册、重号查得出；与总册认法对得上', () => {
  const ctx = load(fullFixtures(), true);
  expect(ctx.asset387IdCheck('xw-fod-drink-milk-001', 'food'))
    .toMatchObject({ cat: 'drink', name: 'milk', seq: 1 });
  expect(ctx.asset387IdCheck('xw-fod-drink-milk-001', 'prop')).toBeNull();
  expect(ctx.asset387IdCheck('xw-chr-staff-store-001')).toBeNull();
  expect(ctx.asset387IdCheck('xw-env-wall-greenpanel-000')).toBeNull();
  expect(ctx.asset387IdCheck('xw-env-Wall-greenpanel-001')).toBeNull();
  expect(ctx.asset387IdCheck('__proto__')).toBeNull();
  expect(ctx.asset387IdCheck(null)).toBeNull();
  const bad = ctx.asset387Validate([
    { id: 'xw-prp-sign-brandglow-001', bookKey: 'prop' },
    { id: 'xw-prp-sign-brandglow-001', bookKey: 'prop' },
    { id: 'xw-prp-sign-brandglow-001', bookKey: 'food' },
    { id: '乱编的号', bookKey: 'environment' },
  ]);
  expect(bad.ok).toBe(false);
  expect(bad.dup).toEqual(['xw-prp-sign-brandglow-001']);
  expect(bad.bad.length).toBe(2);
  ctx.asset387Books().forEach((b) => {
    b.entries.forEach((e) => {
      expect(ctx.asset383IdParse(e.id)).toMatchObject({ libKey: b.key });
    });
  });
});

test('真实装修图册：墙4地4招牌4，环境12件道具9件逐件登记', () => {
  const decor = readFileSync(
    new URL('../../storeops/decor3d.js', import.meta.url), 'utf8');
  const grab = (varName, nextVar) => {
    const block = decor.split('var ' + varName + ' = [')[1].split(nextVar)[0];
    return [...block.matchAll(/\{\s*id:\s*'([^']+)',\s*name:\s*'([^']+)'/g)]
      .map((m) => ({ id: m[1], name: m[2] }));
  };
  const walls = grab('DECOR3D_WALL_STYLES', 'var DECOR3D_FLOOR_STYLES');
  const floors = grab('DECOR3D_FLOOR_STYLES', 'var DECOR3D_DEFAULT_STYLE');
  const signs = grab('DECOR3D_SIGN_STYLES', 'var DECOR3D_DEFAULT_SIGN');
  expect(walls.length).toBe(4);
  expect(floors.length).toBe(4);
  expect(signs.length).toBe(4);
  const ctx = load({
    DECOR3D_WALL_STYLES: walls, DECOR3D_FLOOR_STYLES: floors,
    DECOR3D_SIGN_STYLES: signs,
  }, true);
  expect(bookOf(ctx, 'environment').registered).toBe(12);
  expect(bookOf(ctx, 'prop').registered).toBe(9);
  expect(bookOf(ctx, 'food').registered).toBeNull();
  expect(bookOf(ctx, 'food').entries.length).toBe(47);
  const v = ctx.asset387View();
  expect(v.registered).toBe(21);
  expect(v.check).toEqual({ ok: true, total: 68, bad: [], dup: [] });
  v.books.forEach((b) => {
    b.entries.forEach((e) => {
      expect(ctx.asset383IdParse(e.id)).toMatchObject({ libKey: b.key });
    });
  });
});

test('只看不落键：看卡点册不动现账', () => {
  const fx = fullFixtures();
  const before = JSON.stringify(fx.GAME);
  const ctx = load(fx);
  ctx.asset387View('tracksample');
  ctx.asset387CardHTML('prop');
  ctx.asset387TrackSample();
  const btn = {
    attrs: { 'data-a387-book': 'tracksample' },
    getAttribute(k) { return this.attrs[k]; },
    addEventListener(ev, fn) { this.fn = fn; },
  };
  const root = { querySelectorAll: () => [btn], innerHTML: '' };
  let redraws = 0;
  ctx.asset387Bind(root, () => { redraws++; });
  ctx.asset387Bind(root, () => { redraws += 100; }); // 重绑不叠
  btn.fn();
  expect(redraws).toBe(1);
  expect(ctx.asset387View().selectedSample).toBe(true);
  expect(JSON.stringify(fx.GAME)).toBe(before);
  expect(ctx.asset387Mount(null)).toBe(false);
  expect(ctx.asset387Mount({ appendChild() {} })).toBe(false); // 无 document
});

test('卡片文案：三册与抽样展开点名、复用同编号、无架构词、名字转义', () => {
  const fx = fullFixtures();
  fx.GAME.state.stores.list[0].name = '<script>广州1店</script>';
  const ctx = load(fx);
  const html = ctx.asset387CardHTML('food');
  expect((html.match(/data-a387-book=/g) || []).length).toBe(4);
  expect(html).toContain('食材册');
  expect(html).toContain('毛肚');
  expect(html).toContain('xw-fod-protein-tripe-001');
  expect(html).toContain('同一编号');
  expect(html).toContain('这味是缺口');
  const env = ctx.asset387CardHTML('environment');
  expect(env).toContain('墨绿墙板');
  expect(env).toContain('行道树');
  expect(env).toContain('&lt;script&gt;');
  expect(env).not.toContain('<script>广州1店');
  expect(env).not.toContain('12800'); // 造价不进纯看样子的卡
  const sample = ctx.asset387CardHTML('tracksample');
  expect(sample).toContain('十二赛道食材抽样');
  expect(sample).toContain('火锅赛道');
  expect(sample).toContain('中式快餐赛道');
  expect(sample).toContain('规划参考，不是现账已经建好的数');
  expect(sample).toContain('菜单用到、仓里还没登记的有2味');
  [html, env, sample].forEach((h) => {
    expect(h).not.toMatch(/GLB|LOD|PBR|glTF|实例化|骨骼|贴图|三角面|draw ?call|引擎|模型口径|状态机/i);
    expect(h).toContain('min-height:44px');
  });
});
