/* twin v3.48 · 装修图册（assetlib348.js）：店面规格 40/60/80/120㎡、
 * 门头 4 种、家具设备 34 件、墙面地面 8 种四类条目只读引用现账
 * 不复制新账；每家店一份摆法由自家装修数据派生（亲手摆过读
 * store.decor3d、没摆过照开局摆法明说），抄件独立改一家不影响
 * 别家，校验查图册条目与摆法站不站得住；地图只摆招牌轮廓、
 * 点进哪家才摆齐哪家、换店先收起上一家的安排只给数据不真摆
 * 一百家；居民一小步带周边街坊小块只读现成读数不带招客增量；
 * 只看不落键、开局零变化，文案只写游戏世界的事。 */
import { test, expect } from 'vitest';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createGame, ev, put } from './harness.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const load = (g, f) => runInContext(fs.readFileSync(path.join(SB, f), 'utf8'), g, { filename: f });
function J(g, code) { return JSON.parse(ev(g, `JSON.stringify(${code})`)); }

function fresh(withPop = true) {
  const g = createGame();
  load(g, 'storeops/decor3d.js');
  if (withPop) load(g, 'pop-life-ops.js');
  load(g, 'assetlib348.js');
  ev(g, `GAME.state.stores.list = [
    { id: 1, name: '行无疆·广州1店', city: '广州', kind: '粤菜', area: 180,
      status: '营业中', lat: 23.129, lng: 113.264, revenue: 5800 },
    { id: 2, name: '行无疆·深圳1店', city: '深圳', kind: '茶饮', area: 60,
      status: '营业中', lat: 22.543, lng: 114.057, revenue: 3200 },
    { id: 3, name: '行无疆·杭州1店', city: '杭州', kind: '烘焙', area: 328,
      status: '营业中', revenue: 9100 }
  ];`);
  return g;
}
const snap = g => J(g, `({ cash: GAME.state.money.cash,
  crossKeys: Object.keys(GAME.state.cross || {}).sort(),
  stores: GAME.state.stores.list })`);

test('开局零变化：看图册、派生摆法、安排与卡片都不落键不动账', () => {
  const g = fresh();
  const before = snap(g);
  J(g, 'assetlib348Registry()');
  J(g, 'assetlib348Instances()');
  J(g, 'assetlib348LoadPlan({ focusStoreId: 1, fromStoreId: 2 })');
  J(g, 'assetlib348View(1)');
  const html = ev(g, 'assetlib348CardHTML(1)');
  expect(html).toContain('各家店照这本图册挑样子');
  expect(snap(g)).toEqual(before);
  expect(ev(g, 'GAME.state.cross.assetlib348')).toBeUndefined();
  expect(ev(g, 'GAME.state.stores.list[0].decor3d')).toBeUndefined();
});

test('图册四类条目齐全：规格四种、门头四种、家具34件、墙面地面八种', () => {
  const g = fresh();
  const reg = J(g, 'assetlib348Registry()');
  expect(reg.ready).toBe(true);
  expect(reg.missing).toEqual([]);
  expect(reg.counts).toEqual({ building: 4, sign: 4, furniture: 34, material: 8, total: 50 });
  const shells = reg.categories[0].entries;
  expect(shells.map(e => e.areaSqm)).toEqual([40, 60, 80, 120]);
  expect(shells.map(e => e.key)).toEqual([
    'building:shell40', 'building:shell60', 'building:shell80', 'building:shell120']);
  // 店面格数与分档读面积四档现账：40/60/80 落小店、120 落标准店
  expect(shells.map(e => e.tierId)).toEqual(['small', 'small', 'small', 'standard']);
  expect(shells[3]).toMatchObject({ cols: 14, rows: 10 });
  expect(reg.text).toContain('34件家具设备');
  // 条目编号全图册不重
  const keys = reg.categories.flatMap(c => c.entries.map(e => e.key));
  expect(new Set(keys).size).toBe(keys.length);
});

test('图册只读引用现账：造价座位与现账原数一致，改抄件不毒现账', () => {
  const g = fresh();
  const catalog = J(g, 'DECOR3D_CATALOG');
  const reg = J(g, 'assetlib348Registry()');
  const furn = reg.categories[2].entries;
  expect(furn.length).toBe(catalog.length);
  for (const c of catalog) {
    const e = furn.find(x => x.refId === c.id);
    expect(e, c.id).toBeTruthy();
    expect(e.price).toBe(c.price);
    expect(e.seats).toBe(c.seats);
    expect(e.w).toBe(c.w);
    expect(e.name).toBe(c.name);
  }
  const signs = J(g, 'DECOR3D_SIGN_STYLES');
  for (const s of signs) {
    expect(J(g, `assetlib348Entry('sign:${s.id}')`).price).toBe(s.price);
  }
  expect(J(g, "assetlib348Entry('material:wall:greenPanel')").price)
    .toBe(J(g, "DECOR3D_WALL_STYLES.find(s => s.id === 'greenPanel')").price);
  // 改返回的抄件，现账与下一次读数都不变
  ev(g, `var __e = assetlib348Entry('furniture:booth4'); __e.price = 1; __e.name = '改了';`);
  expect(ev(g, "DECOR3D_CATALOG.find(c => c.id === 'booth4').price")).toBe(2400);
  expect(J(g, "assetlib348Entry('furniture:booth4')").price).toBe(2400);
  // 认不出的编号不编条目
  expect(ev(g, "assetlib348Entry('furniture:nope')")).toBeNull();
  expect(ev(g, "assetlib348Entry('__proto__')")).toBeNull();
  expect(ev(g, 'assetlib348Entry(null)')).toBeNull();
});

test('店面规格就近靠档：面积暂缺明说，大店不被缩成小店', () => {
  const g = fresh();
  const t = a => J(g, `assetlib348TemplateForArea(${a})`);
  expect(t(40).areaSqm).toBe(40);
  expect(t(49).areaSqm).toBe(40);
  expect(t(50).areaSqm).toBe(60);
  expect(t(85).areaSqm).toBe(80);
  expect(t(119).areaSqm).toBe(120);
  expect(t(328).areaSqm).toBe(120);
  expect(t(328).fitText).toContain('店堂按它自己的大小摆宽');
  expect(ev(g, 'assetlib348TemplateForArea(20)')).toBeNull();
  expect(ev(g, 'assetlib348TemplateForArea(null)')).toBeNull();
  expect(ev(g, "assetlib348TemplateForArea('大')")).toBeNull();
});

test('每家店一份摆法：没摆过照开局摆法，亲手摆过读自家装修数据', () => {
  const g = fresh();
  const a = J(g, 'assetlib348InstanceOf(1)');
  expect(a).toMatchObject({ storeId: 1, tierId: 'standard', areaSqm: 180, applied: false });
  expect(a.templateKey).toBe('building:shell120');
  expect(a.sourceText).toContain('还没亲手摆过');
  expect(a.itemCount).toBe(ev(g, 'decor3dDefaultLayout(GAME.state.stores.list[0]).length'));
  expect(a.metrics.seats).toBe(49); // 标准店开局摆法座位与现账一致
  expect(a.valid.ok).toBe(true);
  expect(a.sign.id).toBe('brandGlow');
  expect(a.material.wall.id).toBe('warmPlaster');
  // 亲手摆过：换门头墙面、挪一件家具，派生照自家数据走
  ev(g, `var __s = GAME.state.stores.list[1];
    __s.decor3d = { items: [
      { uid: 'u1', id: 'stove', x: 0, z: 0, rot: 0 },
      { uid: 'u2', id: 'table2', x: 0, z: 3, rot: 90 },
      { uid: 'u3', id: 'cashier', x: 7, z: 7, rot: 0 }],
      appliedCost: 30000, style: { wall: 'greenPanel', floor: 'greyStone' },
      sign: 'neonTube' };`);
  const b = J(g, 'assetlib348InstanceOf(2)');
  expect(b).toMatchObject({ applied: true, appliedCost: 30000, itemCount: 3 });
  expect(b.sign).toMatchObject({ id: 'neonTube', name: '霓虹灯管字' });
  expect(b.material.wall.name).toBe('墨绿墙板');
  expect(b.material.floor.name).toBe('浅灰石材');
  expect(b.templateKey).toBe('building:shell60');
  expect(b.sourceText).toContain('亲手摆过');
  // 造价读现账测算，不另算一本
  expect(b.metrics.cost).toBe(ev(g,
    `decor3dMetrics(GAME.state.stores.list[1].decor3d.items,
       GAME.state.stores.list[1],
       { wall: 'greenPanel', floor: 'greyStone' }, 'neonTube').cost`));
  // 表外假店与坏编号不认
  expect(ev(g, 'assetlib348InstanceOf(999)')).toBeNull();
  expect(ev(g, "assetlib348InstanceOf('__proto__')")).toBeNull();
});

test('抄件独立：改一份摆法不动店里真摆法，也不影响别家', () => {
  const g = fresh();
  ev(g, `GAME.state.stores.list[0].decor3d = { items: [
    { uid: 'u1', id: 'booth4', x: 0, z: 3, rot: 0 }], appliedCost: 2400 };`);
  const before = snap(g);
  ev(g, `var __i = assetlib348InstanceOf(1);
    __i.items[0].x = 9; __i.items.push({ id: 'stove', x: 0, z: 0, rot: 0 });
    __i.sign.id = 'metal3d';`);
  expect(snap(g)).toEqual(before);
  const again = J(g, 'assetlib348InstanceOf(1)');
  expect(again.itemCount).toBe(1);
  expect(again.items[0].x).toBe(0);
  expect(again.sign.id).toBe('brandGlow');
  // 两家同规格同摆法对号相同，挪一件对号就变
  ev(g, `GAME.state.stores.list.push(
    { id: 4, name: '行无疆·广州2店', city: '广州', kind: '粤菜', area: 180, status: '营业中' });`);
  const sig1 = ev(g, 'assetlib348InstanceOf(1).signature');
  expect(ev(g, 'assetlib348InstanceOf(4).signature')).not.toBe(sig1); // 一家亲手摆、一家开局摆法
  ev(g, `GAME.state.stores.list[3].decor3d = { items: [
    { uid: 'u9', id: 'booth4', x: 0, z: 3, rot: 0 }], appliedCost: 2400 };`);
  expect(ev(g, 'assetlib348InstanceOf(4).signature')).toBe(sig1); // 照同一套组合摆
});

test('校验一份摆法：齐全的过，图册里没有的与摆出店堂的报毛病', () => {
  const g = fresh();
  const good = J(g, 'assetlib348InstanceOf(1)');
  put(g, '__inst', good);
  const v = J(g, 'assetlib348ValidateInstance(__inst)');
  expect(v.ok).toBe(true);
  expect(v.problems).toEqual([]);
  expect(v.signatureMatches).toBe(true);
  const bad = JSON.parse(JSON.stringify(good));
  bad.sign.id = 'nope';
  bad.material.wall.id = 'nope';
  bad.items = [{ uid: 'x', id: 'booth4', x: 99, z: 0, rot: 0 }];
  bad.itemCount = 5;
  put(g, '__bad', bad);
  const vb = J(g, 'assetlib348ValidateInstance(__bad)');
  expect(vb.ok).toBe(false);
  expect(vb.problems.join('')).toContain('门头招牌在图册里找不到');
  expect(vb.problems.join('')).toContain('墙面在图册里找不到');
  expect(vb.problems.join('')).toContain('件数');
  expect(vb.signatureMatches).toBe(false);
  expect(J(g, 'assetlib348ValidateInstance(null)').ok).toBe(false);
  expect(J(g, "assetlib348ValidateInstance('摆法')").ok).toBe(false);
});

test('一百家店照图册组合：组合样数远少于店数，不一家存一整套', () => {
  const g = fresh();
  ev(g, `GAME.state.stores.list = [];
    for (var i = 1; i <= 100; i++) {
      GAME.state.stores.list.push({ id: i, name: '行无疆·测试' + i + '店',
        city: '广州', kind: '粤菜', area: [60, 80, 180, 260][i % 4],
        status: '营业中', lat: 23.1, lng: 113.2 });
    }`);
  const all = J(g, 'assetlib348Instances()');
  expect(all.storeCount).toBe(100);
  expect(all.distinctCombos).toBeLessThanOrEqual(4); // 四种面积各一套开局摆法
  expect(all.sharedCombos.length).toBe(all.distinctCombos);
  expect(all.sharedCombos[0].count).toBeGreaterThanOrEqual(25);
  expect(all.furnitureKindsUsed).toBeGreaterThan(10);
  expect(all.furnitureKindsUsed).toBeLessThanOrEqual(34);
  expect(all.text).toContain('改一家只改这一家');
  expect(ev(g, 'GAME.state.stores.list[0].decor3d')).toBeUndefined(); // 派生不落键
});

test('地图轮廓与进店摆齐安排：只摆齐一家，换店先收起上一家', () => {
  const g = fresh();
  const plan = J(g, 'assetlib348LoadPlan({ focusStoreId: 1, fromStoreId: 2 })');
  expect(plan.map.length).toBe(3);
  expect(plan.map.every(m => m.level === 'map' && m.show.includes('轮廓'))).toBe(true);
  expect(plan.map.find(m => m.storeId === 1)).toMatchObject({ located: true, lat: 23.129 });
  expect(plan.map.find(m => m.storeId === 3).located).toBe(false); // 没坐标明说，不编
  expect(plan.map.find(m => m.storeId === 3).lat).toBeNull();
  expect(plan.interior.storeId).toBe(1);
  expect(plan.interior.prepare.join('')).toContain('摆齐店堂');
  expect(plan.release.map(r => r.storeId)).toEqual([2]);
  expect(plan.budget.interiorCount).toBe(1);
  expect(plan.budget.itemsPrepared).toBe(plan.interior.itemCount);
  expect(plan.budget.itemsPrepared).toBeLessThan(plan.budget.itemsAcrossStores);
  expect(plan.text).toContain('点进');
  // 不进店时一家都不摆齐；进同一家不收起自己；没这家店明说
  const idle = J(g, 'assetlib348LoadPlan()');
  expect(idle.interior).toBeNull();
  expect(idle.budget.itemsPrepared).toBe(0);
  expect(J(g, 'assetlib348LoadPlan({ focusStoreId: 1, fromStoreId: 1 })').release).toEqual([]);
  const miss = J(g, 'assetlib348LoadPlan({ focusStoreId: 999 })');
  expect(miss.interior).toBeNull();
  expect(miss.problems.join('')).toContain('没找到要进的这家店');
  expect(miss.map.length).toBe(3); // 轮廓照摆
});

test('居民一小步：周边街坊小块只读现成读数，不带招客增量', () => {
  const g = fresh();
  const before = snap(g);
  const card = J(g, 'assetlib348NeighborCard(1)');
  expect(card.known).toBe(true);
  expect(card.topSegmentName).toBeTruthy();
  expect(card.text).toContain('周边街坊');
  expect(card).not.toHaveProperty('bonus');
  expect(card).not.toHaveProperty('trafficFactor');
  expect(snap(g)).toEqual(before);
  // 街坊账没拼进来时明说暂缺，不编街坊
  const g2 = fresh(false);
  const miss = J(g2, 'assetlib348NeighborCard(1)');
  expect(miss.known).toBe(false);
  expect(miss.text).toContain('还看不清');
  expect(J(g, 'assetlib348NeighborCard(999)').known).toBe(false);
});

test('图册现账缺席时明说暂缺不报错，卡片照样摆得出来', () => {
  const g = createGame();
  load(g, 'assetlib348.js'); // 没拼 decor3d
  ev(g, `GAME.state.stores.list = [
    { id: 1, name: '行无疆·广州1店', city: '广州', area: 180, status: '营业中' }];`);
  const reg = J(g, 'assetlib348Registry()');
  expect(reg.ready).toBe(false);
  expect(reg.counts.total).toBe(0);
  expect(reg.missing.join('')).toContain('还没备齐');
  const html = ev(g, 'assetlib348CardHTML(1)');
  expect(html).toContain('各家店照这本图册挑样子');
  expect(html).toContain('还没备齐');
});

test('卡片文案说人话：无架构术语，店名转义', () => {
  const g = fresh();
  ev(g, `GAME.state.stores.list[0].name = '行无疆·<script>店';`);
  const html = ev(g, 'assetlib348CardHTML(1)');
  expect(html).toContain('&lt;script&gt;');
  expect(html).not.toContain('<script>店');
  for (const w of ['资产库', '注册表', '实例化', '动态加载', '模块化', '引擎', '模型口径', '工作台']) {
    expect(html, w).not.toContain(w);
  }
  expect(html).toContain('周边街坊');
  expect(html).toContain('改一家不影响别家');
  // 挂载只往页面上摆卡，不动账
  const before = snap(g);
  ev(g, `var __kids = [];
    var __el = { appendChild: function (c) { __kids.push(c); } };
    assetlib348Mount(__el, 1);`);
  expect(ev(g, '__kids.length')).toBe(1);
  expect(snap(g)).toEqual(before);
});
