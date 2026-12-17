/* 物件总册第二步 v3.84 测试：人物/车辆/特效三册开册登记、
 * 照现账数、数不到明说暂缺、编号校验、复用同编号、只读
 * 不落键、界面无架构词。 */
import { test, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const SRC = readFileSync(new URL('../../asset384.js', import.meta.url), 'utf8');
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
      stores: { list: [
        { id: 's1', name: '行无疆·广州1店', status: '营业中', staff: 18 },
        { id: 's2', name: '行无疆·广州2店', status: '营业中', staff: 12 },
        { id: 's3', name: '筹备店', status: '筹备中' },
      ] },
      employees: { list: [
        { name: '林静姝', pos: '董事会秘书', dept: 'ceo' },
        { name: '周建军', pos: '配送总监', dept: 'dlv' },
        { name: '于志刚', pos: '骑手队长', dept: 'dlv' },
        null, { pos: '没名字的' },
      ] },
      delivery: { riders: [
        { id: 'r1', name: '阿强', provider: 'self' },
        { id: 'r2', name: '阿珍', provider: 'self' },
        { id: 'r3', name: '老吴·sf', provider: 'sf' },
      ] },
      kitchen: { fleet: { mode: '混合', vehicles: [
        { id: 'truck1' }, { id: 'truck2' }, { name: '没编号的' },
      ] } },
      founderLife: { assets: [
        { id: 'seed-car', kind: 'car', name: '家用车', status: '持有' },
        { id: 'c2', kind: 'car', name: '商务七座车', status: '出售中' },
        { id: 'c3', kind: 'car', name: '卖掉的车', status: '已售' },
        { id: 'h1', kind: 'house', name: '自住房', status: '持有' },
      ] },
      eco: { dyn242: { v244: { light: { mode: 'auto' } } } },
    } },
    social350People: () => ({
      known: true, storeName: '行无疆·广州1店',
      people: [
        { name: '陈小梅', kindName: '上班族' },
        { name: '林建国', kindName: '退休街坊' },
      ],
    }),
    DECOR3D_PEAK: { detailCaps: { steam: 14, flames: 6 } },
    DECOR3D_MOODS: [
      { id: 'morning', name: '清晨' }, { id: 'lunch', name: '午市' },
      { id: 'dusk', name: '黄昏' }, { id: 'night', name: '夜宵' },
    ],
    DynCity: { WX_OPS: { sun: {}, rain: {}, storm: {}, bogus: {} } },
  };
}
function entryOf(ctx, bookKey, id) {
  const book = ctx.asset384Books().find((b) => b.key === bookKey);
  return book.entries.find((e) => e.id === id);
}

test('头尾标记 v3.84，源码不写账不落键、不调补种子的入口', () => {
  expect(SRC).toContain('物件总册第二步（sandbox/asset384.js）v3.84');
  expect(SRC).toContain('物件总册第二步结束 v3.84');
  expect(SRC).not.toMatch(/GAME\.state\.[A-Za-z_$][\w$]*\s*=[^=]/);
  expect(SRC).not.toMatch(/localStorage|sessionStorage/);
  expect(SRC).not.toMatch(/delivState\(|kitchenState\(|dynState\(|capState\(/);
});

test('三册开册：每册六件、编号唯一校验过、精度档合法', () => {
  const ctx = load();
  expect(ctx.ASSET384_BOOKS.map((b) => b.key))
    .toEqual(['character', 'vehicle', 'vfx']);
  expect(ctx.ASSET384_BOOKS.map((b) => b.name))
    .toEqual(['人物册', '车辆册', '特效册']);
  ctx.ASSET384_BOOKS.forEach((b) => {
    expect(b.entries.length).toBe(6);
    expect(['近看细致', '中景清楚', '远看简洁']).toContain(b.tierName);
    b.entries.forEach((e) => {
      expect(['近看细致', '中景清楚', '远看简洁']).toContain(e.tierName);
      expect(e.reuse).toContain('同一编号');
      expect(ctx.asset384IdCheck(e.id, b.key)).toMatchObject({ bookKey: b.key });
    });
  });
  expect(ctx.asset384Validate()).toEqual(
    { ok: true, total: 18, bad: [], dup: [] });
  const v = ctx.asset384View();
  expect(v.registered).toBe(18);
  expect(v.checkText).toContain('没有重号');
});

test('编号校验：坏样子、错册、重号一律查得出', () => {
  const ctx = load();
  expect(ctx.asset384IdCheck('xw-chr-staff-store-001', 'character'))
    .toMatchObject({ cat: 'staff', name: 'store', seq: 1 });
  expect(ctx.asset384IdCheck('xw-chr-staff-store-001', 'vehicle')).toBeNull();
  expect(ctx.asset384IdCheck('xw-fur-seat-booth4-001')).toBeNull(); // 不是这三册
  expect(ctx.asset384IdCheck('xw-chr-staff-store-000')).toBeNull();
  expect(ctx.asset384IdCheck('XW-CHR-STAFF-STORE-001')).toBeNull();
  expect(ctx.asset384IdCheck('xw-chr-Staff-store-001')).toBeNull();
  expect(ctx.asset384IdCheck('__proto__')).toBeNull();
  expect(ctx.asset384IdCheck(null)).toBeNull();
  const bad = ctx.asset384Validate([
    { id: 'xw-veh-rider-bike-001', bookKey: 'vehicle' },
    { id: 'xw-veh-rider-bike-001', bookKey: 'vehicle' },
    { id: 'xw-veh-rider-bike-001', bookKey: 'character' },
    { id: '乱编的号', bookKey: 'vfx' },
  ]);
  expect(bad.ok).toBe(false);
  expect(bad.dup).toEqual(['xw-veh-rider-bike-001']);
  expect(bad.bad.length).toBe(2);
});

test('与总册编号认法对得上：18 件逐个过 asset383 的认法', () => {
  const ctx = load(null, true);
  ctx.ASSET384_BOOKS.forEach((b) => {
    b.entries.forEach((e) => {
      expect(ctx.asset383IdParse(e.id)).toMatchObject({ libKey: b.key });
      expect(ctx.asset384IdCheck(e.id, b.key)).not.toBeNull();
    });
  });
});

test('现账全缺：登记照样 18 件，眼下多少全明说暂缺不编', () => {
  const ctx = load();
  const v = ctx.asset384View();
  expect(v.registered).toBe(18);
  expect(v.knownCount).toBe(0);
  v.books.forEach((b) => {
    b.entries.forEach((e) => {
      expect(e.count).toBeNull();
      expect(e.status).toBe('missing');
      expect(e.countText).toMatch(/暂缺|先不报数/);
    });
  });
  expect(v.text).toContain('明说暂缺');
  expect(ctx.asset384CardHTML()).toContain('暂缺');
  expect(v.selected.key).toBe('character');
  expect(ctx.asset384View('__proto__').selected.key).toBe('character');
});

test('照现账数：员工街坊骑手车辆时段天气逐件对平', () => {
  const ctx = load(fullFixtures());
  expect(entryOf(ctx, 'character', 'xw-chr-staff-store-001').count).toBe(30);
  expect(entryOf(ctx, 'character', 'xw-chr-staff-store-001').note)
    .toContain('还有1家店没记店员数');
  expect(entryOf(ctx, 'character', 'xw-chr-staff-hq-001').count).toBe(3);
  expect(entryOf(ctx, 'character', 'xw-chr-staff-hq-001').examples[0])
    .toContain('林静姝');
  expect(entryOf(ctx, 'character', 'xw-chr-resident-neighbor-001').count).toBe(2);
  expect(entryOf(ctx, 'character', 'xw-chr-resident-neighbor-001').examples)
    .toContain('陈小梅·上班族');
  expect(entryOf(ctx, 'character', 'xw-chr-rider-self-001').count).toBe(2);
  expect(entryOf(ctx, 'character', 'xw-chr-rider-third-001').count).toBe(1);
  // 客人没有名册，账再全也明说暂缺
  const guest = entryOf(ctx, 'character', 'xw-chr-guest-diner-001');
  expect(guest.count).toBeNull();
  expect(guest.countText).toContain('暂缺不编');

  expect(entryOf(ctx, 'vehicle', 'xw-veh-delivery-coldtruck-001').count).toBe(2);
  expect(entryOf(ctx, 'vehicle', 'xw-veh-delivery-coldtruck-001').note)
    .toContain('自家车和外面的车一起跑');
  expect(entryOf(ctx, 'vehicle', 'xw-veh-founder-car-001').count).toBe(2);
  ['xw-veh-delivery-thirdtruck-001', 'xw-veh-rider-bike-001',
   'xw-veh-street-car-001', 'xw-veh-street-bus-001'].forEach((id) => {
    const e = entryOf(ctx, 'vehicle', id);
    expect(e.count).toBeNull();
    expect(e.countText).toContain('暂缺不编');
  });

  const steam = entryOf(ctx, 'vfx', 'xw-vfx-kitchen-steam-001');
  expect(steam.count).toBeNull(); // 上限不是眼下死数
  expect(steam.status).toBe('described');
  expect(steam.countText).toContain('至多冒14团');
  expect(entryOf(ctx, 'vfx', 'xw-vfx-kitchen-flame-001').countText)
    .toContain('至多有6处');
  expect(entryOf(ctx, 'vfx', 'xw-vfx-light-mood-001').count).toBe(4);
  expect(entryOf(ctx, 'vfx', 'xw-vfx-light-mood-001').examples)
    .toEqual(['清晨', '午市', '黄昏', '夜宵']);
  expect(entryOf(ctx, 'vfx', 'xw-vfx-weather-sky-001').count).toBe(3);
  const night = entryOf(ctx, 'vfx', 'xw-vfx-light-nightshow-001');
  expect(night.count).toBeNull();
  expect(night.countText).toContain('节日期间自动开');
  expect(entryOf(ctx, 'vfx', 'xw-vfx-rain-puddle-001').count).toBeNull();

  const v = ctx.asset384View('vehicle');
  expect(v.selected.key).toBe('vehicle');
  expect(v.knownCount).toBe(5 + 2 + 2); // 人物 5 + 车辆 2 + 特效 2
});

test('街坊退回店门口街坊册；认不全不编人', () => {
  const fx = fullFixtures();
  delete fx.social350People;
  fx.popNearRosterOf = (id) => (id === 's1'
    ? { people: [{ name: '黄玉兰', kindName: '带娃的街坊' }] } : null);
  const ctx = load(fx);
  const e = entryOf(ctx, 'character', 'xw-chr-resident-neighbor-001');
  expect(e.count).toBe(1);
  expect(e.examples).toEqual(['黄玉兰·带娃的街坊']);

  const ctx2 = load({
    GAME: fx.GAME,
    social350People: () => ({ known: false, people: [] }),
  });
  expect(entryOf(ctx2, 'character', 'xw-chr-resident-neighbor-001').count)
    .toBeNull();
});

test('零与暂缺分清：账在没东西是零，账不在是暂缺', () => {
  const ctx = load({ GAME: { state: {
    stores: { list: [{ id: 's1', name: '新店', staff: 0 }] },
    employees: { list: [] },
    delivery: { riders: [] },
    kitchen: { fleet: { mode: '第三方', vehicles: [] } },
    founderLife: { assets: [] },
  } } });
  expect(entryOf(ctx, 'character', 'xw-chr-staff-store-001').count).toBe(0);
  expect(entryOf(ctx, 'character', 'xw-chr-staff-hq-001').count).toBe(0);
  expect(entryOf(ctx, 'character', 'xw-chr-rider-self-001').count).toBe(0);
  const truck = entryOf(ctx, 'vehicle', 'xw-veh-delivery-coldtruck-001');
  expect(truck.count).toBe(0);
  expect(truck.note).toContain('靠外面的车队跑');
  expect(entryOf(ctx, 'vehicle', 'xw-veh-founder-car-001').count).toBe(0);

  // 店员数一家都没记：暂缺，不拿零冒充
  const ctx2 = load({ GAME: { state: {
    stores: { list: [{ id: 's1', name: '新店' }] },
    employees: { list: null },
  } } });
  expect(entryOf(ctx2, 'character', 'xw-chr-staff-store-001').count).toBeNull();
  expect(entryOf(ctx2, 'character', 'xw-chr-staff-hq-001').count).toBeNull();
});

test('真实装修图册：蒸汽上限 14、灶火上限 6、时段四档', () => {
  const decor = readFileSync(
    new URL('../../storeops/decor3d.js', import.meta.url), 'utf8');
  const caps = decor.match(/detailCaps:\s*\{([^}]*)\}/)[1];
  const steam = Number(caps.match(/steam:\s*(\d+)/)[1]);
  const flames = Number(caps.match(/flames:\s*(\d+)/)[1]);
  expect(steam).toBe(14);
  expect(flames).toBe(6);
  const moodBlock = decor.split('var DECOR3D_MOODS = [')[1]
    .split('var _d3MoodById')[0];
  const moods = [...moodBlock.matchAll(/\{\s*id:\s*'([^']+)',\s*name:\s*'([^']+)'/g)]
    .map((m) => ({ id: m[1], name: m[2] }));
  expect(moods.map((m) => m.name)).toEqual(['清晨', '午市', '黄昏', '夜宵']);
  const ctx = load({
    DECOR3D_PEAK: { detailCaps: { steam, flames } },
    DECOR3D_MOODS: moods,
  });
  expect(entryOf(ctx, 'vfx', 'xw-vfx-kitchen-steam-001').countText)
    .toContain('至多冒14团');
  expect(entryOf(ctx, 'vfx', 'xw-vfx-light-mood-001').count).toBe(4);
});

test('只看不落键：看卡点册不动现账', () => {
  const fx = fullFixtures();
  const before = JSON.stringify(fx.GAME);
  const ctx = load(fx);
  ctx.asset384View('vfx');
  ctx.asset384CardHTML('vehicle');
  const btn = {
    attrs: { 'data-a384-book': 'vehicle' },
    getAttribute(k) { return this.attrs[k]; },
    addEventListener(ev, fn) { this.fn = fn; },
  };
  const root = { querySelectorAll: () => [btn], innerHTML: '' };
  let redraws = 0;
  ctx.asset384Bind(root, () => { redraws++; });
  ctx.asset384Bind(root, () => { redraws += 100; }); // 重绑不叠
  btn.fn();
  expect(redraws).toBe(1);
  expect(ctx.asset384View().selected.key).toBe('vehicle');
  expect(JSON.stringify(fx.GAME)).toBe(before);
  expect(ctx.asset384Mount(null)).toBe(false);
  expect(ctx.asset384Mount({ appendChild() {} })).toBe(false); // 无 document
});

test('卡片文案：三册展开点名、复用同编号、无架构词、名字转义', () => {
  const fx = fullFixtures();
  fx.GAME.state.employees.list[0].name = '<script>林静姝</script>';
  const ctx = load(fx);
  const html = ctx.asset384CardHTML('character');
  expect((html.match(/data-a384-book=/g) || []).length).toBe(3);
  expect(html).toContain('人物册');
  expect(html).toContain('门店店员');
  expect(html).toContain('xw-chr-staff-store-001');
  expect(html).toContain('眼下账上有30人');
  expect(html).toContain('换围裙颜色');
  expect(html).toContain('同一编号');
  expect(html).toContain('&lt;script&gt;');
  expect(html).not.toContain('<script>林静姝');
  const veh = ctx.asset384CardHTML('vehicle');
  expect(veh).toContain('自有冷藏车');
  expect(veh).toContain('暂缺不编');
  const vfx = ctx.asset384CardHTML('vfx');
  expect(vfx).toContain('后厨蒸汽');
  expect(vfx).toContain('近看细致');
  [html, veh, vfx].forEach((h) => {
    expect(h).not.toMatch(/GLB|LOD|PBR|glTF|实例化|骨骼|贴图|三角面|draw ?call|引擎|模型口径|状态机/i);
  });
});
