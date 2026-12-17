/* 物件总册 v3.83 测试：九册登记表、编号规矩、精度三档、
 * 只读不落键、缺账明说暂缺、界面无架构词。 */
import { test, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const SRC = readFileSync(new URL('../../asset383.js', import.meta.url), 'utf8');

function load(fixtures) {
  const ctx = { console };
  vm.createContext(ctx);
  vm.runInContext(SRC, ctx);
  Object.assign(ctx, fixtures || {});
  return ctx;
}
function catalogFixture() {
  return [
    { id: 'stove', cat: 'kitchen', name: '商用猛火灶台' },
    { id: 'fridge', cat: 'kitchen', name: '双门冷藏柜' },
    { id: 'cashier', cat: 'counter', name: '智能收银主吧台' },
    { id: 'booth4', cat: 'seats', name: '原木四人卡座' },
    { id: 'plant', cat: 'green', name: '落地绿植' },
    { id: 'pendant', cat: 'light', name: '吊灯' },
    { id: 'outdoorSet', cat: 'storefront', name: '外摆餐桌椅' },
    { cat: 'seats', name: '没编号的不登记' },
    null,
  ];
}
function fullFixtures() {
  return {
    DECOR3D_CATALOG: catalogFixture(),
    DECOR3D_TIERS: [
      { id: 'small', name: '小店' }, { id: 'standard', name: '标准店' },
      { id: 'large', name: '大店' }, { id: 'flagship', name: '旗舰店' },
    ],
    DECOR3D_WALL_STYLES: [{ id: 'warmPlaster', name: '暖白抹灰' }, { id: 'greenPanel', name: '墨绿墙板' }],
    DECOR3D_FLOOR_STYLES: [{ id: 'oakFloor', name: '原木地板' }],
    DECOR3D_SIGN_STYLES: [{ id: 'brandGlow', name: '品牌发光字' }],
    GAME: { state: { inventory: { items: [
      ['牛腩', '10kg', '1kg'], ['牛腩', '5kg', '1kg'],
      { name: '生菜', qty: 3 }, { name: '  ' }, [''],
    ] } } },
  };
}

test('头尾标记 v3.83，源码不写账不落键', () => {
  expect(SRC).toContain('物件总册（sandbox/asset383.js）v3.83');
  expect(SRC).toContain('物件总册结束 v3.83');
  expect(SRC).not.toMatch(/GAME\.state\.[A-Za-z_$][\w$]*\s*=[^=]/);
  expect(SRC).not.toMatch(/localStorage|sessionStorage/);
});

test('九册齐全：册码唯一、精度档合法', () => {
  const ctx = load();
  const libs = ctx.ASSET383_LIBRARIES;
  expect(libs.map((l) => l.key)).toEqual([
    'character', 'food', 'equipment', 'furniture', 'vehicle',
    'building', 'environment', 'prop', 'vfx',
  ]);
  expect(libs.map((l) => l.name)).toEqual([
    '人物册', '食材册', '设备册', '家具册', '车辆册',
    '建筑册', '环境册', '道具册', '特效册',
  ]);
  expect(new Set(libs.map((l) => l.code)).size).toBe(9);
  const tierIds = ctx.ASSET383_TIERS.map((t) => t.id);
  expect(tierIds).toEqual(['near', 'mid', 'far']);
  libs.forEach((l) => expect(tierIds).toContain(l.tier));
});

test('统一标准常量：编号样例合规、三档工夫递减、预算为正', () => {
  const ctx = load();
  const std = ctx.ASSET383_STANDARD;
  expect(new RegExp(std.idRule.pattern).test(std.idRule.example)).toBe(true);
  expect(std.lod.near.maxTriangles).toBeGreaterThan(std.lod.mid.maxTriangles);
  expect(std.lod.mid.maxTriangles).toBeGreaterThan(std.lod.far.maxTriangles);
  expect(std.glb.textureMaxPx.near).toBeGreaterThan(std.glb.textureMaxPx.far);
  expect(std.budget.maxDrawCallsPerScreen).toBeGreaterThan(0);
  expect(std.budget.maxTrianglesPerScreen).toBeGreaterThan(0);
  expect(std.material.maxPerAsset).toBeGreaterThan(0);
  expect(std.reuse.singleSource).toBe(true);
});

test('编号编认往返，坏编号一律不认', () => {
  const ctx = load();
  expect(ctx.asset383IdOf('furniture', 'seat', 'booth4', 1))
    .toBe('xw-fur-seat-booth4-001');
  expect(ctx.asset383IdOf('character', 'staff', 'chef', 999))
    .toBe('xw-chr-staff-chef-999');
  expect(ctx.asset383IdParse('xw-fur-seat-booth4-001')).toMatchObject({
    libKey: 'furniture', libName: '家具册', cat: 'seat', name: 'booth4', seq: 1,
  });
  // 编不出的
  expect(ctx.asset383IdOf('nope', 'seat', 'booth4', 1)).toBeNull();
  expect(ctx.asset383IdOf('furniture', 'Seat', 'booth4', 1)).toBeNull();
  expect(ctx.asset383IdOf('furniture', 'seat', 'brandGlow', 1)).toBeNull();
  expect(ctx.asset383IdOf('furniture', 'seat', 'booth4', 0)).toBeNull();
  expect(ctx.asset383IdOf('furniture', 'seat', 'booth4', 1000)).toBeNull();
  expect(ctx.asset383IdOf('furniture', 'seat', 'booth4', 1.5)).toBeNull();
  expect(ctx.asset383IdOf('furniture', 'seat', 'booth4', '1')).toBeNull();
  // 认不出的
  expect(ctx.asset383IdParse('xw-fur-seat-booth4-000')).toBeNull();
  expect(ctx.asset383IdParse('xw-xxx-seat-booth4-001')).toBeNull();
  expect(ctx.asset383IdParse('XW-FUR-SEAT-BOOTH4-001')).toBeNull();
  expect(ctx.asset383IdParse('__proto__')).toBeNull();
  expect(ctx.asset383IdParse(null)).toBeNull();
  expect(ctx.asset383IdParse('xw-fur-seat-booth4-1')).toBeNull();
});

test('现账全缺：该暂缺的暂缺、没开册的是零，不编数', () => {
  const ctx = load();
  const v = ctx.asset383View();
  const byKey = Object.fromEntries(v.libraries.map((l) => [l.key, l]));
  ['food', 'equipment', 'furniture', 'building', 'environment', 'prop']
    .forEach((k) => {
      expect(byKey[k].status).toBe('missing');
      expect(byKey[k].count).toBeNull();
    });
  ['character', 'vehicle', 'vfx'].forEach((k) => {
    expect(byKey[k].status).toBe('empty');
    expect(byKey[k].count).toBe(0);
  });
  expect(v.total).toBe(0);
  expect(v.text).toContain('还没开册');
  expect(v.text).toContain('先不报数');
  expect(ctx.asset383CardHTML()).toContain('暂缺');
});

test('照现账登记：设备家具分册、食材去重、总数与三档对平', () => {
  const ctx = load(fullFixtures());
  const v = ctx.asset383View();
  const byKey = Object.fromEntries(v.libraries.map((l) => [l.key, l]));
  expect(byKey.equipment.count).toBe(3);   // 后厨 2 + 收银吧台 1
  expect(byKey.furniture.count).toBe(4);   // 桌椅/绿植/灯光/外摆
  expect(byKey.food.count).toBe(2);        // 牛腩去重 + 生菜
  expect(byKey.building.count).toBe(4);
  expect(byKey.environment.count).toBe(3); // 墙 2 + 地 1
  expect(byKey.prop.count).toBe(1);
  expect(v.total).toBe(3 + 4 + 2 + 4 + 3 + 1);
  expect(v.missing).toEqual([]);
  expect(v.empty).toEqual(['人物册', '车辆册', '特效册']);
  const tierSum = v.tiers.reduce((n, t) => n + t.count, 0);
  expect(tierSum).toBe(v.total);
  expect(v.tiers.find((t) => t.id === 'mid').count).toBe(4); // 建筑册
  expect(v.tiers.find((t) => t.id === 'far').count).toBe(0);
  // 默认细看第一册已登记的（食材册），点名选册与坏选册回退
  expect(v.selected.key).toBe('food');
  expect(ctx.asset383View('equipment').selected.key).toBe('equipment');
  expect(ctx.asset383View('__proto__').selected.key).toBe('food');
});

test('装修图册登记在时建筑/环境/道具照它数', () => {
  const ctx = load({
    assetlib348Registry: () => ({
      counts: { building: 4, sign: 4, furniture: 34, material: 8, total: 50 },
    }),
  });
  const byKey = Object.fromEntries(
    ctx.asset383Libraries().map((l) => [l.key, l]));
  expect(byKey.building.count).toBe(4);
  expect(byKey.environment.count).toBe(8);
  expect(byKey.prop.count).toBe(4);
  expect(byKey.equipment.status).toBe('missing'); // 清单不在仍明说
});

test('真实图册分册数：设备 11、家具 23，合 34 件', () => {
  const decor = readFileSync(
    new URL('../../storeops/decor3d.js', import.meta.url), 'utf8');
  const block = decor.split('var DECOR3D_CATALOG = [')[1]
    .split('var DECOR3D_CATS')[0];
  const rows = [...block.matchAll(/\{\s*id:\s*'([^']+)',\s*cat:\s*'([^']+)'/g)]
    .map((m) => ({ id: m[1], cat: m[2], name: m[1] }));
  expect(rows.length).toBe(34);
  const ctx = load({ DECOR3D_CATALOG: rows });
  const byKey = Object.fromEntries(
    ctx.asset383Libraries().map((l) => [l.key, l]));
  expect(byKey.equipment.count).toBe(11);
  expect(byKey.furniture.count).toBe(23);
});

test('只看不落键：看卡点册不动现账', () => {
  const fx = fullFixtures();
  const before = JSON.stringify(fx.GAME);
  const ctx = load(fx);
  ctx.asset383View('furniture');
  ctx.asset383CardHTML('equipment');
  const btn = {
    attrs: { 'data-a383-lib': 'vehicle' },
    getAttribute(k) { return this.attrs[k]; },
    addEventListener(ev, fn) { this.fn = fn; },
  };
  const root = { querySelectorAll: () => [btn], innerHTML: '' };
  let redraws = 0;
  ctx.asset383Bind(root, () => { redraws++; });
  ctx.asset383Bind(root, () => { redraws += 100; }); // 重绑不叠
  btn.fn();
  expect(redraws).toBe(1);
  expect(ctx.asset383View().selected.key).toBe('vehicle');
  expect(JSON.stringify(fx.GAME)).toBe(before);
  expect(ctx.asset383Mount(null)).toBe(false);
  expect(ctx.asset383Mount({ appendChild() {} })).toBe(false); // 无 document
});

test('卡片文案：游戏世界说法，无架构词，名字转义', () => {
  const fx = fullFixtures();
  fx.DECOR3D_CATALOG[0].name = '<script>灶台</script>';
  const ctx = load(fx);
  const html = ctx.asset383CardHTML('equipment');
  expect(html).toContain('设备册');
  expect(html).toContain('近看细致');
  expect(html).toContain('中景清楚');
  expect(html).toContain('远看简洁');
  expect((html.match(/data-a383-lib=/g) || []).length).toBe(9);
  expect(html).toContain('&lt;script&gt;');
  expect(html).not.toContain('<script>灶台');
  expect(html).not.toMatch(/GLB|LOD|PBR|glTF|实例化|骨骼|贴图|三角面|draw ?call|引擎|模型口径/i);
});
