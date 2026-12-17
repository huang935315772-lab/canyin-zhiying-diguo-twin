/* twin v3.48 B路 · 房产外观与楼层（property3d348.js）：
 * 整栋楼一层层叠起来，写字楼幕墙、公寓阳台、商铺门头、
 * 综合体裙楼、别墅露台泳池各有样子；选层逐层高亮带用途
 * 标签，室内外切换默认屋里零变化，进屋装修走既有入口。
 * 纯呈现不另造账：不扣钱、不进存档、账缺明说暂缺。 */
import { test, expect } from 'vitest';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as THREE from 'three';
import { createGame, ev, put } from './harness.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const SRC = fs.readFileSync(path.join(SB, 'property3d348.js'), 'utf8');

function newGame() {
  const g = createGame();
  runInContext(SRC, g, { filename: 'property3d348.js' });
  return g;
}
const json = (g, code) => JSON.parse(ev(g, `JSON.stringify(${code})`));
const specOf = (g, asset, opts) => {
  put(g, '__asset', asset);
  put(g, '__opts', opts);
  return json(g, 'property348Of(__asset, __opts)');
};
const apt = { id: 'a1', kind: 'house', catalogId: 'house-apartment',
  name: '江边两房公寓', city: '广州', status: '持有' };

test('类型差异：公寓阳台/大平层落地玻璃/别墅泳池/商铺门头各有样子', () => {
  const g = newGame();
  const a = specOf(g, apt);
  expect(a.type).toBe('apartment');
  expect(a.floors).toBe(18);
  expect(a.features.balconies).toBe(true);
  expect(a.floorList[2].balconies).toBeGreaterThan(0);
  expect(a.floorList[0].use).toContain('大堂');
  expect(a.floorList[5].use).toBe('住宅');

  const flat = specOf(g, { id: 'f1', kind: 'house',
    catalogId: 'house-flat', name: '天河大平层', status: '持有' });
  expect(flat.type).toBe('flat');
  expect(flat.features.curtainWall).toBe(true);
  expect(flat.features.terraces).toBe(true);
  expect(flat.floorH).toBeGreaterThan(a.floorH);

  const villa = specOf(g, { id: 'v1', kind: 'house',
    catalogId: 'house-villa', name: '近郊独栋别墅', status: '持有' });
  expect(villa.floors).toBe(3);
  expect(villa.wholeBuilding).toBe(true);
  expect(villa.features.pool).toBe(true);
  expect(villa.floorList.every(f => f.isOwn)).toBe(true);
  expect(villa.floorList[2].use).toContain('泳池');

  const shop = specOf(g, { id: 's1', kind: 'house',
    catalogId: 'house-shop', name: '临街商铺', status: '持有' });
  expect(shop.features.shopfront).toBe(true);
  expect(shop.signText).toBe('临街商铺');
  expect(shop.floorList[0].use).toBe('临街商铺');
  expect(shop.canEnter).toBe(false);
  expect(shop.enterWhy).toContain('不住人');
  expect(shop.canView).toBe(true);
});

test('写字楼幕墙与综合体裙楼：塔楼收窄、裙楼用途逐层写清', () => {
  const g = newGame();
  const office = specOf(g, null, { type: 'office', name: '江边写字楼' });
  expect(office.features.curtainWall).toBe(true);
  expect(office.features.canopy).toBe(true);
  expect(office.floors).toBe(24);
  expect(office.floorList[0].use).toContain('大堂');
  expect(office.floorList[10].use).toBe('办公');
  expect(office.totalH).toBeCloseTo(24 * office.floorH, 1);

  const cx = specOf(g, null, { type: 'complex', name: '天河综合体' });
  expect(cx.podiumFloors).toBe(4);
  expect(cx.features.podium).toBe(true);
  expect(cx.features.shopfront).toBe(true);
  expect(cx.floorList[0].inPodium).toBe(true);
  expect(cx.floorList[0].use).toContain('零售');
  expect(cx.floorList[1].use).toBe('餐饮');
  expect(cx.floorList[4].inPodium).toBe(false);
  expect(cx.floorList[4].widthM).toBeLessThan(cx.floorList[0].widthM);
  expect(cx.floorList[4].use).toBe('办公');
  /* 塔楼用途可照规划改成住宅，逐层用途可整表覆盖 */
  const cx2 = specOf(g, null, { type: 'complex', towerUse: '住宅',
    floorUses: { 2: '餐饮 · 火锅街', 9: '办公 · 行无疆分部' } });
  expect(cx2.floorList[5].use).toBe('住宅');
  expect(cx2.floorList[1].use).toBe('餐饮 · 火锅街');
  expect(cx2.floorList[1].useKnown).toBe(true);
  expect(cx2.floorList[8].useKnown).toBe(true);
  expect(cx2.floorList[0].useKnown).toBe(false);
});

test('账缺明说暂缺不编：城市/自家楼层缺了说清，给了照账上', () => {
  const g = newGame();
  const a = specOf(g, { id: 'a9', kind: 'house',
    catalogId: 'house-apartment', name: '江边两房公寓', status: '持有' });
  expect(a.city).toBeNull();
  expect(a.ownFloorKnown).toBe(false);
  expect(a.missing.join('')).toContain('所在城市还没定');
  expect(a.missing.join('')).toContain('自家在哪一层还没记清');
  expect(a.ownFloor).toBeGreaterThan(1);
  expect(a.ownFloor).toBeLessThan(a.floors);
  /* 同一套房每次亮同一层，不乱跳 */
  expect(specOf(g, { id: 'a9', kind: 'house',
    catalogId: 'house-apartment', status: '持有' }).ownFloor)
    .toBe(a.ownFloor);
  const known = specOf(g, { ...apt, floor: 9 });
  expect(known.ownFloor).toBe(9);
  expect(known.ownFloorKnown).toBe(true);
  expect(known.floorList[8].isOwn).toBe(true);
  expect(known.floorList[8].ownLabel).toBe('自家这一层');
  expect(known.missing).toEqual([]);
  /* 坏层数钳回寻常范围，坏楼层不认 */
  expect(specOf(g, apt, { floors: 999 }).floors).toBe(40);
  expect(specOf(g, apt, { floors: 0 }).floors).toBe(1);
  expect(specOf(g, { ...apt, floor: 99 }).ownFloorKnown).toBe(false);
});

test('楼层切换数据面：选哪层哪层强亮、其余压暗、标签写用途', () => {
  const g = newGame();
  put(g, '__spec', specOf(g, { ...apt, floor: 9 }));
  const hl = json(g, 'property348Highlight(__spec, 9)');
  expect(hl.selected).toBe(9);
  const sel = hl.floors.find(f => f.level === 9);
  expect(sel.selected).toBe(true);
  expect(sel.highlight).toBe('strong');
  expect(sel.opacity).toBe(1);
  expect(sel.tag).toContain('9层 · 住宅');
  expect(sel.tag).toContain('自家这一层');
  expect(sel.tagPos.x).toBeGreaterThan(0);
  const other = hl.floors.find(f => f.level === 3);
  expect(other.dim).toBe(true);
  expect(other.opacity).toBeLessThan(1);
  /* 没选层：自家层淡淡亮着，其余不压暗 */
  const none = json(g, 'property348Highlight(__spec, null)');
  expect(none.selected).toBeNull();
  expect(none.floors.find(f => f.level === 9).highlight).toBe('soft');
  expect(none.floors.every(f => !f.dim)).toBe(true);
  /* 选了不存在的层当没选，不报错 */
  expect(json(g, 'property348Highlight(__spec, 999)').selected).toBeNull();
  expect(json(g, 'property348FloorOf(__spec, 2)').useLabel)
    .toBe('2层 · 住宅');
  expect(ev(g, 'property348FloorOf(__spec, "x")')).toBeNull();
});

test('室内外切换：默认屋里零变化，选层站到楼外，Esc 逐级往回', () => {
  const g = newGame();
  put(g, '__spec', specOf(g, { ...apt, floor: 9 }));
  expect(json(g, 'property348ViewOf()'))
    .toEqual({ view: 'interior', floor: null, close: false });
  expect(json(g, 'property348ViewOf({view:"junk",floor:"x"})').view)
    .toBe('interior');
  const next = (cur, act) => {
    put(g, '__cur', cur);
    put(g, '__act', act);
    return json(g, 'property348ViewNext(__cur, __act, __spec)');
  };
  expect(next(null, 'exterior').view).toBe('exterior');
  expect(next({ view: 'exterior' }, 'toggle').view).toBe('interior');
  expect(next({ view: 'interior' }, 'floor:12'))
    .toEqual({ view: 'exterior', floor: 12, close: false });
  expect(next({ view: 'exterior', floor: 18 }, 'floorUp').floor).toBe(18);
  expect(next({ view: 'exterior', floor: 1 }, 'floorDown').floor).toBe(1);
  expect(next({ view: 'exterior' }, 'floorUp').floor).toBe(10);
  expect(next({ view: 'exterior', floor: 9 }, 'escape'))
    .toEqual({ view: 'interior', floor: 9, close: false });
  expect(next({ view: 'interior' }, 'escape').close).toBe(true);
  expect(next({ view: 'exterior', floor: 9 }, 'junk'))
    .toEqual({ view: 'exterior', floor: 9, close: false });
  /* 镜头：楼外比屋里退得远，选层对着那一层 */
  const camIn = json(g, 'property348CamOf({view:"interior"}, __spec)');
  const camOut = json(g,
    'property348CamOf({view:"exterior",floor:9}, __spec)');
  expect(camOut.view).toBe('exterior');
  expect(camOut.radius).toBeGreaterThan(camIn.radius);
  expect(camOut.ty).toBeCloseTo(8.5 * 3, 1);
});

test('进屋衔接：能进打开室内装修，不能进说清原因零副作用', () => {
  const g = newGame();
  /* 室内界面还没拼进来：把该调哪一处交回来，不假装打开 */
  put(g, '__asset', apt);
  ev(g, 'GAME.state.founderLife = { assets: [__asset] }');
  const r1 = json(g, 'property348EnterInterior("a1")');
  expect(r1.ok).toBe(true);
  expect(r1.opened).toBe(false);
  expect(r1.action).toBe('openHomeDecor3D');
  /* 既有入口在场就真打开它 */
  ev(g, 'var __opened = null; var openHomeDecor3D = function (id) { __opened = id; return true; };');
  const r2 = json(g, 'property348EnterInterior("a1")');
  expect(r2.opened).toBe(true);
  expect(ev(g, '__opened')).toBe('a1');
  /* 商铺/已售/挂牌/租赁都拒绝并说清 */
  for (const [asset, word] of [
    [{ id: 's1', kind: 'house', catalogId: 'house-shop',
      name: '临街商铺', status: '持有' }, '不住人'],
    [{ ...apt, id: 'a2', status: '已售' }, '卖出去'],
    [{ ...apt, id: 'a3', status: '出售中' }, '挂牌出售'],
    [{ ...apt, id: 'a4', status: '租赁中' }, '租着用'],
  ]) {
    put(g, '__a', asset);
    ev(g, 'GAME.state.founderLife.assets = [__a]');
    const r = json(g, `property348EnterInterior(${JSON.stringify(asset.id)})`);
    expect(r.ok).toBe(false);
    expect(r.opened).toBe(false);
    expect(r.msg).toContain(word);
  }
  /* 既有校验函数在场时以它为准 */
  ev(g, 'var homeDecorCanDecorate = function () { return { ok: false, reason: "先回资产列表看看。" }; };');
  expect(json(g, 'property348EnterInterior("a1")').msg)
    .toContain('资产列表');
});

test('只呈现不另造账：派生不改资产、不落键、人物封顶采样', () => {
  const g = newGame();
  const before = ev(g, 'JSON.stringify(GAME.state)');
  const asset = { ...apt, floor: 9, valueC: 128000000 };
  const snapshot = JSON.stringify(asset);
  const s = specOf(g, asset, { people: 999 });
  expect(JSON.stringify(asset)).toBe(snapshot);
  expect(ev(g, 'JSON.stringify(GAME.state)')).toBe(before);
  expect(s.people.length).toBe(24);
  expect(s.peopleCap).toBe(24);
  expect(s.people.every(p => p.z > s.frontZ)).toBe(true);
  expect(specOf(g, apt, { people: 0 }).people.length).toBe(0);
  expect(specOf(g, null, { type: 'villa' }).people.length)
    .toBeLessThanOrEqual(24);
});

test('外观实景：逐层楼体/成批窗格阳台幕墙/选中层金边标签', () => {
  const g = newGame();
  put(g, '__THREE', THREE);
  const build = (asset, opts, state) => {
    put(g, '__spec', specOf(g, asset, opts));
    put(g, '__state', state);
    return ev(g, `(() => {
      var grp = property348Build(__THREE, __spec, __state);
      var names = [];
      grp.traverse(n => { if (n.name) names.push(n.name); });
      return { names, stats: grp.userData.property348,
        children: grp.children.length };
    })()`);
  };
  const a = build({ ...apt, floor: 9 }, null,
    { view: 'exterior', floor: 9 });
  expect(a.stats.floors).toBe(18);
  expect(a.names).toContain('property348_floor_9');
  expect(a.names).toContain('property348_floor_18');
  expect(a.names).toContain('property348_highlight_9');
  expect(a.names).toContain('property348_floor_tag');
  expect(a.names).toContain('property348_balconies');
  expect(a.names).toContain('property348_windows');
  expect(a.stats.balconies).toBeGreaterThan(50);
  expect(a.stats.people).toBeLessThanOrEqual(24);
  expect(a.stats.sharedGeometries).toBe(3);
  expect(a.stats.instancedMeshes).toBeGreaterThanOrEqual(5);
  /* 楼再高东西也不逐扇涨：整组件数远小于窗格数 */
  expect(a.stats.meshes).toBeLessThan(a.stats.windows);

  const office = build(null, { type: 'office', name: '江边写字楼',
    signText: '江边中心' }, { view: 'exterior', floor: 12 });
  expect(office.names).toContain('property348_mullions');
  expect(office.names).toContain('property348_canopy');
  expect(office.names).toContain('property348_roof_sign');
  expect(office.stats.mullions).toBeGreaterThan(100);

  const cx = build(null, { type: 'complex', name: '天河综合体' },
    { view: 'exterior', floor: 2 });
  expect(cx.names).toContain('property348_shop_sign');
  expect(cx.names).toContain('property348_shop_window');
  expect(cx.names).toContain('property348_highlight_2');

  const villa = build({ id: 'v1', kind: 'house',
    catalogId: 'house-villa', name: '近郊独栋别墅', status: '持有' },
    null, { view: 'exterior', floor: 3 });
  expect(villa.names).toContain('property348_pool');
  expect(villa.names).toContain('property348_garden');

  /* 收掉实景不报错 */
  expect(ev(g, `(() => {
    var grp = property348Build(__THREE, __spec, __state);
    return property348Dispose(grp);
  })()`)).toBe(true);
});

test('卡片文案：楼层从上往下、用途写清、无架构术语', () => {
  const g = newGame();
  put(g, '__spec', specOf(g, { ...apt, floor: 9 }));
  const inHtml = ev(g, 'property3d348CardHTML(__spec, {view:"interior"})');
  expect(inHtml).toContain('楼外看看');
  expect(inHtml).toContain('进屋装修');
  expect(inHtml).toContain('现在在屋里');
  const outHtml = ev(g,
    'property3d348CardHTML(__spec, {view:"exterior", floor:9})');
  expect(outHtml).toContain('回到屋里');
  expect(outHtml).toContain('data-property348-floor="18"');
  expect(outHtml).toContain('9层 · 住宅 · 自家这一层');
  expect(outHtml.indexOf('18层')).toBeLessThan(outHtml.indexOf('9层'));
  expect(outHtml).toContain('min-height:44px');
  const banned = ['引擎', '状态机', '数据面', '模型口径', '工作台',
    'InstancedMesh', 'Three.js', 'LOD', '渲染管线'];
  for (const w of banned) {
    expect(inHtml).not.toContain(w);
    expect(outHtml).not.toContain(w);
    expect(ev(g, '__spec.desc')).not.toContain(w);
  }
  /* 名字带尖括号清洗干净，不进卡片 */
  put(g, '__junk', specOf(g, { id: 'j1', kind: 'house',
    catalogId: 'house-apartment', name: '<b>江边公寓</b>',
    status: '持有' }));
  expect(ev(g, '__junk.name')).not.toContain('<');
  expect(ev(g, 'property3d348CardHTML(__junk, null)')).not.toContain('<b>江');
});
