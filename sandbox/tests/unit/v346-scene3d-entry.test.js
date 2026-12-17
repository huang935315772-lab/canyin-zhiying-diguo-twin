/* twin v3.46 · 地图建筑入口（scene3d-entry-ops.js）：地图上
 * 三类自家建筑（门店/公司总部/名下房产）标记只读现账派生，
 * 门店读 lat/lng、总部读所在城市、房产读名下资产，读不到
 * 明说暂缺不编坐标；点建筑进门记下地图中心/缩放/选中，出
 * 来回原位；没这栋/房子已卖挂牌/商铺不住人/已在某栋里/没
 * 在屋里喊出来，都拒绝零副作用不落键；存档键 scene3d346
 * 懒种子、坏档清洗（赖在已卖房子里/坐标越界/来访排到明天
 * 以后都清掉）、Restore 防串档；只看卡片开局零变化，文案
 * 只写游戏世界的事。 */
import { test, expect } from 'vitest';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createGame, ev, put } from './harness.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const load = (g, f) => runInContext(fs.readFileSync(path.join(SB, f), 'utf8'), g, { filename: f });
function J(g, code) { return JSON.parse(ev(g, `JSON.stringify(${code})`)); }
function fresh(withEntry = true) {
  const g = createGame();
  load(g, 'patrol-ops.js');        // 总部所在城市现账（hqCity）
  if (withEntry) load(g, 'scene3d-entry-ops.js');
  ev(g, `GAME.state.stores.list = [
    { id: 1, name: '行无疆·广州1店', city: '广州', kind: '粤菜', status: '营业中', lat: 23.129, lng: 113.264 },
    { id: 2, name: '行无疆·深圳1店', city: '深圳', kind: '茶饮', status: '停业', lat: 22.543, lng: 114.057 },
    { id: 3, name: '行无疆·杭州1店', city: '杭州', kind: '烘焙', status: '营业中' }
  ];
  GAME.state.founderLife = { assets: [
    { id: 'seed-home', catalogId: null, kind: 'house', name: '自住房', status: '持有' },
    { id: 'home-flat', catalogId: 'house-flat', kind: 'house', name: '天河大平层', status: '持有', lat: 23.132, lng: 113.322 },
    { id: 'home-shop', catalogId: 'house-shop', kind: 'house', name: '临街商铺', status: '持有' },
    { id: 'home-sold', catalogId: 'house-apartment', kind: 'house', name: '江边两房公寓', status: '已售' },
    { id: 'home-listed', catalogId: 'house-villa', kind: 'house', name: '近郊独栋别墅', status: '出售中' },
    { id: 'seed-car', catalogId: null, kind: 'car', name: '家用车', status: '持有' }
  ] };`);
  return g;
}
const snap = g => J(g, `({ cash: GAME.state.money.cash,
  scene3d346: (GAME.state.cross && GAME.state.cross.scene3d346) || null,
  stores: GAME.state.stores.list,
  founderLife: GAME.state.founderLife || null })`);
const MAP = `{ center: [113.330, 23.133], zoom: 13.2, selected: { kind: 'store', id: 1 } }`;

test('开局零变化：只看标记与卡片不落键不动账', () => {
  const g = fresh();
  const before = snap(g);
  const v = J(g, 'scene3d346View()');
  expect(v.inside).toBeNull();
  expect(v.markers.stores.length).toBe(3);
  const html = ev(g, 'scene3d346CardHTML()');
  expect(html).toContain('点一栋进去看看');
  expect(ev(g, "scene3d346ButtonHTML('store', 1)")).toContain('进店看看');
  expect(ev(g, 'scene3d346Inside()')).toBeNull();
  expect(snap(g)).toEqual(before);
  expect(ev(g, 'GAME.state.cross.scene3d346')).toBeUndefined();
});

test('标记派生读现账：门店坐标真读、总部房产位置暂缺不编坐标', () => {
  const g = fresh();
  const m = J(g, 'scene3d346Markers()');
  expect(J(g, 'scene3d346Markers()')).toEqual(m); // 同一本账每次读数一样
  const gz = m.stores.find(s => s.id === 1);
  expect(gz).toMatchObject({ kind: 'store', lat: 23.129, lng: 113.264, located: true, canEnter: true });
  const sz = m.stores.find(s => s.id === 2);
  expect(sz.canEnter).toBe(false);                // v3.49：停业店门关着，进店入口拦下明说
  expect(sz.label).toContain('没在营业');
  const hz = m.stores.find(s => s.id === 3);      // 没坐标的店明说暂缺
  expect(hz.located).toBe(false);
  expect(hz.lat).toBeNull();
  expect(hz.lng).toBeNull();
  expect(hz.label).toContain('还没标到地图上');
  // 总部：城市读现账（广州），确切坐标现账没有就暂缺、不编
  expect(m.hq).toMatchObject({ kind: 'hq', id: 'hq', city: '广州', located: false, lat: null, lng: null, canEnter: true });
  expect(m.hq.why).toContain('还没标到地图上');
  // 现账哪天有了总部坐标，自动标上
  ev(g, 'GAME.state.hq = { city: "广州", lat: 23.12, lng: 113.32 };');
  expect(J(g, 'scene3d346Markers().hq')).toMatchObject({ located: true, lat: 23.12, lng: 113.32 });
  ev(g, 'delete GAME.state.hq;');
  // 房产：只摆房子不摆车；有坐标标上、没坐标暂缺；商铺/已售/挂牌不能进
  expect(m.homes.map(h => h.id)).toEqual(['seed-home', 'home-flat', 'home-shop', 'home-sold', 'home-listed']);
  expect(m.homes.find(h => h.id === 'seed-home')).toMatchObject({ located: false, lat: null, canEnter: true });
  expect(m.homes.find(h => h.id === 'home-flat')).toMatchObject({ located: true, lat: 23.132, canEnter: true });
  expect(m.homes.find(h => h.id === 'home-shop').canEnter).toBe(false);
  expect(m.homes.find(h => h.id === 'home-shop').why).toContain('不住人');
  expect(m.homes.find(h => h.id === 'home-sold').why).toContain('已经卖出去了');
  expect(m.homes.find(h => h.id === 'home-listed').why).toContain('挂牌出售');
  expect(m.missing).toEqual([]);
  // 整本账读不到时明说暂缺，不摆假标记
  ev(g, 'delete GAME.state.founderLife;');
  const bare = J(g, 'scene3d346Markers()');
  expect(bare.homes).toEqual([]);
  expect(bare.missing.join('')).toContain('名下房产的账还没对上');
  expect(ev(g, 'GAME.state.cross.scene3d346')).toBeUndefined(); // 只看不落键
});

test('进门记原位、出来回原位：中心缩放选中原样交回', () => {
  const g = fresh();
  const cash0 = ev(g, 'GAME.state.money.cash');
  const r = J(g, `scene3d346Enter('store', 1, ${MAP})`);
  expect(r.ok).toBe(true);
  expect(r.msg).toContain('行无疆·广州1店');
  expect(r.msg).toContain('出来时回到地图原处');
  expect(ev(g, 'GAME.state.money.cash')).toBe(cash0); // 进门不扣钱
  const inside = J(g, 'scene3d346Inside()');
  expect(inside).toMatchObject({ kind: 'store', id: 1, name: '行无疆·广州1店' });
  expect(inside.map).toEqual({ center: [113.33, 23.133], zoom: 13.2, selected: { kind: 'store', id: 1 } });
  expect(ev(g, 'scene3d346CardHTML()')).toContain('你正在「行无疆·广州1店」里');
  expect(ev(g, 'scene3d346CardHTML()')).toContain('data-scene3d-exit');
  const out = J(g, 'scene3d346Exit()');
  expect(out.ok).toBe(true);
  expect(out.returnTo).toEqual({ center: [113.33, 23.133], zoom: 13.2, selected: { kind: 'store', id: 1 } });
  expect(ev(g, 'scene3d346Inside()')).toBeNull();
  expect(J(g, 'scene3d346View().lastReturn')).toEqual(out.returnTo);
  expect(J(g, 'scene3d346View().visits[0]')).toMatchObject({ kind: 'store', id: 1 });
  expect(J(g, 'scene3d346View().stats')).toEqual({ store: 1, hq: 0, home: 0 });
  // 总部与房产同样进出；没给地图原位也能进，出来没有原位可回就明说没有
  expect(J(g, "scene3d346Enter('hq', 'hq', null)").ok).toBe(true);
  expect(J(g, 'scene3d346Exit()').returnTo).toBeNull();
  expect(J(g, `scene3d346Enter('home', 'home-flat', { center: [113.322, 23.132], zoom: 15, selected: { kind: 'home', id: 'home-flat' } })`).ok).toBe(true);
  expect(J(g, 'scene3d346Exit()').returnTo.selected).toEqual({ kind: 'home', id: 'home-flat' });
  expect(J(g, 'scene3d346View().stats')).toEqual({ store: 1, hq: 1, home: 1 });
  // 坏的地图原位不挡进门：越界中心清掉、缩放钳回寻常范围
  const r2 = J(g, "scene3d346Enter('store', 3, { center: [999, 999], zoom: 99, selected: { kind: 'evil', id: 1 } })");
  expect(r2.ok).toBe(true);
  expect(J(g, 'scene3d346Exit()').returnTo).toEqual({ center: null, zoom: 20, selected: null });
});

test('拒绝零副作用：假栋/已售挂牌商铺/已在屋里/没在屋里喊出来都不动账不落键', () => {
  const g = fresh();
  const before = snap(g);
  expect(J(g, `scene3d346Enter('store', 99, ${MAP})`).ok).toBe(false);          // 没这家店
  expect(J(g, `scene3d346Enter('home', 'home-sold', ${MAP})`).ok).toBe(false);  // 已卖
  expect(J(g, `scene3d346Enter('home', 'home-listed', ${MAP})`).ok).toBe(false);// 挂牌中
  expect(J(g, `scene3d346Enter('home', 'home-shop', ${MAP})`).ok).toBe(false);  // 商铺不住人
  expect(J(g, `scene3d346Enter('castle', 1, ${MAP})`).ok).toBe(false);          // 假类别
  expect(J(g, `scene3d346Enter('store', '__proto__', ${MAP})`).ok).toBe(false);
  expect(J(g, `scene3d346Enter('hq', 'other', ${MAP})`).ok).toBe(false);
  expect(J(g, 'scene3d346Exit()').ok).toBe(false);                              // 没在屋里
  expect(snap(g)).toEqual(before);
  expect(ev(g, 'GAME.state.cross.scene3d346')).toBeUndefined();
  expect(ev(g, '({}).polluted')).toBeUndefined();
  // 已在某栋里：再进别栋、再进同一栋都拒绝，先出来再说
  expect(J(g, `scene3d346Enter('store', 1, ${MAP})`).ok).toBe(true);
  const insideSnap = snap(g);
  const again = J(g, `scene3d346Enter('hq', 'hq', ${MAP})`);
  expect(again.ok).toBe(false);
  expect(again.msg).toContain('先出来回到地图');
  expect(J(g, `scene3d346Enter('store', 1, ${MAP})`).ok).toBe(false);
  expect(snap(g)).toEqual(insideSnap);
  expect(ev(g, "scene3d346ButtonHTML('hq', 'hq')")).toContain('先从「行无疆·广州1店」出来');
});

test('坏档清洗与旧档兼容：赖在已卖房里/坐标越界/来访排未来都清掉', () => {
  const g = fresh();
  ev(g, `scene3d346Restore(JSON.parse('{"v":9,"seq":1e9,"__proto__":{"polluted":1},"evil":1,' +
    '"inside":{"kind":"home","id":"home-sold","name":"江边两房公寓","day":214,' +
    '"map":{"center":[999,999],"zoom":99,"selected":{"kind":"home","id":"home-sold"}}},' +
    '"lastReturn":{"center":[113.33,23.133],"zoom":1,"selected":{"kind":"__proto__","id":1}},' +
    '"visits":[{"kind":"store","id":1,"name":"行无疆·广州1店","day":214},' +
    '{"kind":"store","id":1,"name":"未来的来访","day":9999},' +
    '{"kind":"castle","id":1,"name":"假来访","day":214}],' +
    '"stats":{"store":1e9,"hq":"坏","home":-5},"log":"坏"}'));`);
  const st = J(g, 'GAME.state.cross.scene3d346');
  expect(st.evil).toBeUndefined();
  expect(st.inside).toBeNull();                       // 房子已卖，不许赖在里面
  expect(st.seq).toBe(1000000);                       // 天文数钳回
  expect(st.lastReturn).toEqual({ center: [113.33, 23.133], zoom: 3, selected: null });
  expect(st.visits.length).toBe(1);                   // 未来/假类别来访清掉
  expect(st.stats).toEqual({ store: 1000000, hq: 0, home: 0 });
  expect(ev(g, '({}).polluted')).toBeUndefined();
  // 真在屋里的存档读回来还在屋里，出来回存档里记的原位
  ev(g, `scene3d346Restore({ v: 1, seq: 2,
    inside: { kind: 'store', id: 1, name: '假名字也以现账为准', day: 214,
      map: { center: [113.33, 23.133], zoom: 13.2, selected: { kind: 'store', id: 1 } } },
    lastReturn: null, visits: [], stats: { store: 2, hq: 0, home: 0 }, log: [] });`);
  expect(J(g, 'scene3d346Inside()')).toMatchObject({ kind: 'store', id: 1, name: '行无疆·广州1店' });
  expect(J(g, 'scene3d346Exit()').returnTo.center).toEqual([113.33, 23.133]);
  ev(g, 'scene3d346Restore(undefined)');              // 旧档没有这一格
  expect(ev(g, 'GAME.state.cross.scene3d346')).toBeUndefined();
  expect(ev(g, 'scene3d346CardHTML()')).toContain('点一栋进去看看');
});

test('Restore 强制覆盖防串档：上一局在屋里不带进这一局', () => {
  const g = fresh();
  expect(J(g, `scene3d346Enter('store', 1, ${MAP})`).ok).toBe(true);
  const saved = J(g, 'GAME.state.cross.scene3d346');
  ev(g, 'scene3d346Restore(undefined)');              // 读了个没有这一格的旧档
  expect(ev(g, 'GAME.state.cross.scene3d346')).toBeUndefined();
  expect(ev(g, 'scene3d346Inside()')).toBeNull();
  ev(g, `scene3d346Restore(JSON.parse(${JSON.stringify(JSON.stringify(saved))}))`);
  expect(J(g, 'scene3d346Inside()')).toMatchObject({ kind: 'store', id: 1 }); // 存档里那栋回来
  // 换一份在总部的存档，广州1店那栋必须被覆盖掉
  ev(g, `scene3d346Restore({ v: 1, seq: 5,
    inside: { kind: 'hq', id: 'hq', name: '行无疆总部', day: 214, map: null },
    lastReturn: null, visits: [], stats: { store: 0, hq: 1, home: 0 }, log: [] });`);
  expect(J(g, 'scene3d346Inside()')).toMatchObject({ kind: 'hq', id: 'hq' });
});

test('卡片文案：三类建筑摆清、暂缺明说、按钮够大带进门记号', () => {
  const g = fresh();
  const html = ev(g, 'scene3d346CardHTML()');
  for (const bad of ['引擎', '模型', '状态机', 'LLM', '中台', '工作台皮肤', '模型口径', '系数', '封顶', '出口', 'AI']) {
    expect(html).not.toContain(bad);
  }
  expect(html).not.toMatch(/第\d+天/);
  for (const word of ['点一栋进去看看', '公司总部', '名下房产', '门店（共 3 家）',
    '行无疆总部', '自住房', '天河大平层', '行无疆·广州1店', '还没标到地图上',
    '进总部看看', '进屋看看', '进店看看', '出来还回到地图原处']) {
    expect(html).toContain(word);
  }
  expect(html).toContain('min-height:44px');
  expect(html).toContain('data-scene3d-enter="store:1"');
  expect(html).toContain('data-scene3d-enter="hq:hq"');
  expect(html).toContain('data-scene3d-enter="home:home-flat"');
  expect(html).toContain('●'); // 已标上地图带形，不只靠颜色
  expect(html).toContain('○'); // 位置暂缺带形
  // 没门店没房产时明说
  ev(g, 'GAME.state.stores.list = []; delete GAME.state.founderLife;');
  const empty = ev(g, 'scene3d346CardHTML()');
  expect(empty).toContain('还没有门店');
  expect(empty).toContain('名下房产的账还没对上');
});
