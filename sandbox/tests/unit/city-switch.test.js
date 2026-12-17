/* 切城全量扫尾 v2.4：顶栏「本市 N 家」跟随城市、顶部区县 tabs 跟随城市、
 * 切城后顶栏与 tabs 联动刷新、citystats 口径与新 selector 一致。
 * 口径（生产种子 8 家老店 + 1 家成都店夹具）：广州 8 家（2 详细 + 6 聚合，旧口径）、
 * 深圳 1 / 上海 2 / 北京 2 / 杭州 1（详细档案现数）、成都夹具 1 家（春熙路）。
 * 用法：npx vitest run tests/unit/city-switch.test.js */
import { test, expect } from 'vitest';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createGame, ev, put } from './harness.js';

const DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const SIM_SRC = fs.readFileSync(path.join(DIR, 'sim.js'), 'utf8');
const CITY_SRC = fs.readFileSync(path.join(DIR, 'citystats.js'), 'utf8');
const TABS_SRC = fs.readFileSync(path.join(DIR, 'map-tabs.js'), 'utf8');
const MAP_SRC = fs.readFileSync(path.join(DIR, 'delivery-map.js'), 'utf8');

/* 8 家老店（生产种子同款 city/zone/lat/lng；广州 gz=8 是旧口径，list 里只有 2 家广州详细店） */
const STORES_8 = `GAME.state.stores.list = [
  { id: 1, name: '行无疆·上海1店', city: '上海', zone: '交通枢纽', kind: '粉面', rating: 4.4, lat: 31.204, lng: 121.4263, staff: 9, revenue: 11614, profit: 1715, health: 88 },
  { id: 2, name: '行无疆·北京1店', city: '北京', zone: '大学城', kind: '快餐', rating: 3.6, lat: 39.991, lng: 116.352, staff: 28, revenue: 22922, profit: 3236, health: 75 },
  { id: 3, name: '行无疆·广州1店', city: '广州', zone: '写字楼区域', kind: '米线', rating: 4.3, lat: 23.125, lng: 113.319, staff: 15, revenue: 7182, profit: 231, health: 88 },
  { id: 4, name: '行无疆·深圳1店', city: '深圳', zone: '居民区', kind: '茶饮', rating: 4.2, lat: 22.518, lng: 113.937, staff: 24, revenue: 6208, profit: 304, health: 85 },
  { id: 5, name: '行无疆·杭州1店', city: '杭州', zone: '写字楼区域', kind: '烧烤', rating: 3.8, lat: 30.252, lng: 120.213, staff: 7, revenue: 16626, profit: 1896, health: 82 },
  { id: 6, name: '行无疆·上海2店', city: '上海', zone: '居民区', kind: '面馆', rating: 4.5, lat: 31.2009, lng: 121.4745, staff: 16, revenue: 21593, profit: -510, health: 78 },
  { id: 7, name: '行无疆·北京2店', city: '北京', zone: '交通枢纽', kind: '烘焙', rating: 4.7, lat: 39.863, lng: 116.378, staff: 13, revenue: 3790, profit: 75, health: 92, status: '装修中' },
  { id: 8, name: '行无疆·广州2店', city: '广州', zone: '交通枢纽', kind: '酒馆', rating: 4.9, lat: 22.989, lng: 113.27, staff: 26, revenue: 7251, profit: 1155, health: 90 }
]; GAME.state.stores.gz = 8; GAME.state.stores.total = 68; GAME.mut.stores.rebuildByCity();`;
/* 9 家：8 家老店 + 1 家成都店（春熙路，锦江区；生产目前成都 0 家，夹具用来测切城） */
const STORES_9 = STORES_8.replace('GAME.state.stores.total = 68;', `GAME.state.stores.list.push({ id: 9, name: '行无疆·成都1店', city: '成都', zone: '春熙路', kind: '火锅', rating: 4.5, lat: 30.660, lng: 104.066, staff: 10, revenue: 5000, profit: 500, health: 85 }); GAME.state.stores.total = 69;`);

/* ---- 迷你假 DOM（只够 tabs 渲染/点击/筛图钉用） ---- */
function fakeEl(tag) {
  const el = {
    tag, children: [], textContent: '', _html: '', style: {}, dataset: {},
    _cls: new Set(),
    classList: {
      add(c) { el._cls.add(c); },
      remove(c) { el._cls.delete(c); },
      toggle(c, f) { if (f === undefined) { if (el._cls.has(c)) el._cls.delete(c); else el._cls.add(c); } else if (f) el._cls.add(c); else el._cls.delete(c); },
      contains(c) { return el._cls.has(c); },
    },
    _handlers: {},
    addEventListener(t, fn) { (el._handlers[t] = el._handlers[t] || []).push(fn); },
    click() { (el._handlers.click || []).forEach(fn => fn()); },
    appendChild(c) { el.children.push(c); return c; },
    querySelector(sel) {
      if (sel === '.lb') return el.children.find(c => c._lb) || null;
      return null;
    },
    querySelectorAll(sel) {
      if (sel === 'button') return el.children.filter(c => c.tag === 'button');
      return [];
    },
  };
  Object.defineProperty(el, 'className', {
    get() { return [...el._cls].join(' '); },
    set(v) { el._cls = new Set(String(v || '').split(/\s+/).filter(Boolean)); },
  });
  Object.defineProperty(el, 'innerHTML', {
    get() { return el._html; },
    set(v) { el._html = v; if (v === '') el.children = []; },
  });
  return el;
}
function pinEl(label, kind) {
  const pin = fakeEl('div');
  pin.className = 'cr-pin' + (kind ? ' ' + kind : '');
  const lb = fakeEl('span'); lb._lb = true; lb.textContent = label;
  pin.appendChild(lb);
  return pin;
}

function gameWithTabs() {
  const g = createGame();
  runInContext(CITY_SRC, g, { filename: 'citystats.js' });
  runInContext(TABS_SRC, g, { filename: 'map-tabs.js' });
  return g;
}
function gameWithMap() {
  const g = gameWithTabs();
  runInContext(MAP_SRC, g, { filename: 'delivery-map.js' });
  return g;
}

test('按城市计店数：8 家老店口径（广州 8 / 深圳 1 / 上海 2 / 北京 2 / 杭州 1 / 成都 0）', () => {
  const g = createGame();
  ev(g, STORES_8);
  expect(ev(g, `GAME.sel.ourStoreCountByCity('广州')`)).toBe(8); // 广州走 gz（2 详细 + 6 聚合，旧口径不动）
  expect(ev(g, `GAME.sel.ourStoreCountByCity('深圳')`)).toBe(1);
  expect(ev(g, `GAME.sel.ourStoreCountByCity('上海')`)).toBe(2);
  expect(ev(g, `GAME.sel.ourStoreCountByCity('北京')`)).toBe(2);
  expect(ev(g, `GAME.sel.ourStoreCountByCity('杭州')`)).toBe(1);
  expect(ev(g, `GAME.sel.ourStoreCountByCity('成都')`)).toBe(0); // 生产目前成都 0 家，不编数
  expect(ev(g, `GAME.sel.ourStoreCountByCity('佛山')`)).toBe(0); // 未知城市现数 0，不回退广州
  expect(ev(g, `GAME.state.stores.byCity`)).toEqual({ '深圳': 1, '成都': 0, '上海': 2, '北京': 2, '杭州': 1 });
  expect(ev(g, `GAME.sel.ourStoreCounts()`)).toEqual({ '广州': 8, '深圳': 1, '成都': 0, '上海': 2, '北京': 2, '杭州': 1 });
  // gz 旧口径本身不动
  expect(ev(g, 'GAME_GZ_STORES')).toBe(8);
  expect(ev(g, `GAME.sel.gzStoreCount()`)).toBe(8);
});

test('顶栏「本市 N 家」跟随当前城市（DeliveryMap 桩）', () => {
  const g = createGame();
  ev(g, STORES_9);
  const caps = {};
  put(g, '$', sel => { if (!caps[sel]) caps[sel] = { textContent: '' }; return caps[sel]; });
  put(g, 'DeliveryMap', { city: () => '广州' });
  ev(g, 'updateTopCounters()');
  expect(caps['#stStoreSub'].textContent).toBe('全国门店 · 本市 8 家');
  put(g, 'DeliveryMap', { city: () => '深圳' });
  ev(g, 'updateTopCounters()');
  expect(caps['#stStoreSub'].textContent).toBe('全国门店 · 本市 1 家');
  put(g, 'DeliveryMap', { city: () => '成都' });
  ev(g, 'updateTopCounters()');
  expect(caps['#stStoreSub'].textContent).toBe('全国门店 · 本市 1 家'); // 夹具：STORES_9 的成都 1 家（生产成都 0 家）
  put(g, 'DeliveryMap', { city: () => '上海' });
  ev(g, 'updateTopCounters()');
  expect(caps['#stStoreSub'].textContent).toBe('全国门店 · 本市 2 家');
  // 无 DeliveryMap 时回退广州（老行为，不抛错）
  ev(g, `DeliveryMap = undefined;`);
  ev(g, 'updateTopCounters()');
  expect(caps['#stStoreSub'].textContent).toBe('全国门店 · 本市 8 家');
});

test('tabsFor：三城各五区 + 全市/更多；深圳/成都无商圈卡片数据', () => {
  const g = gameWithTabs();
  expect(ev(g, `MAPTABS.tabsFor('广州').map(t => t.label)`)).toEqual(['全市', '天河区', '越秀区', '海珠区', '白云区', '番禺区', '更多 ▾']);
  expect(ev(g, `MAPTABS.tabsFor('深圳').map(t => t.label)`)).toEqual(['全市', '福田区', '南山区', '罗湖区', '宝安区', '龙岗区', '更多 ▾']);
  expect(ev(g, `MAPTABS.tabsFor('成都').map(t => t.label)`)).toEqual(['全市', '锦江区', '武侯区', '青羊区', '成华区', '成都高新区', '更多 ▾']);
  // 福田中心是唯一核实过的区中心；其余区飞市中心，不编坐标
  expect(ev(g, `MAPTABS.tabsFor('深圳').find(t => t.id === 'futian').center`)).toEqual([114.057, 22.543]);
  expect(ev(g, `MAPTABS.tabsFor('深圳').find(t => t.id === 'nanshan').center`)).toEqual([114.057, 22.543]);
  expect(ev(g, `MAPTABS.tabsFor('成都').find(t => t.id === 'jinjiang').center`)).toEqual([104.066, 30.66]);
  // 广州四区旧缩放不动
  expect(ev(g, `MAPTABS.tabsFor('广州').find(t => t.id === 'tianhe').zoom`)).toBe(13.2);
  expect(ev(g, `MAPTABS.tabsFor('广州').find(t => t.id === 'yuexiu').zoom`)).toBe(13.4);
  // 商圈卡片：广州有真实数，深圳/成都一律 null（调用方隐藏卡片）
  expect(ev(g, `MAPTABS.tradeFor('广州', '天河商圈')`)).toEqual({ flow: '12.8 万/日', spend: '¥128/人', grade: 'S 级', comp: '激烈 · 214 家餐饮', hot: true });
  expect(ev(g, `MAPTABS.tradeFor('广州', '大学城商圈').flow`)).toBe('4.6 万/日');
  expect(ev(g, `MAPTABS.tradeFor('深圳', '福田中心商圈')`)).toBeNull();
  expect(ev(g, `MAPTABS.tradeFor('成都', '春熙路商圈')`)).toBeNull();
  // v2.43 上海/杭州商圈表补齐（游戏内商圈口径），页签随之展开
  expect(ev(g, `MAPTABS.tabsFor('上海').map(t => t.label)`)).toEqual(['全市', '陆家嘴', '静安寺', '五角场', '徐家汇', '虹桥', '闵行', '更多 ▾']);
  expect(ev(g, `MAPTABS.tabsFor('杭州').map(t => t.label)`)).toEqual(['全市', '湖滨', '滨江', '西湖', '下沙', '更多 ▾']);
});

test('filterPins：按区筛图钉；落不到区的店只在全市出现；对手图钉不动', () => {
  const g = gameWithTabs();
  ev(g, `GAME.state.stores.list = [
    { id: 4, name: '行无疆·深圳1店', city: '深圳', zone: '居民区', lat: 22.518, lng: 113.937 },
    { id: 10, name: '行无疆·深圳福田店', city: '深圳', zone: '福田中心', lat: 22.543, lng: 114.057 }
  ]; GAME.mut.stores.rebuildByCity();`);
  const pins = [pinEl('行无疆·深圳1店'), pinEl('行无疆·深圳福田店'), pinEl('粤陈记·海岸城店', 'rival')];
  put(g, 'document', { getElementById: () => null, createElement: t => fakeEl(t), querySelectorAll: sel => (sel === '.cr-pin' ? pins : []), querySelector: () => null });
  // 全市：两家我方店都显，对手图钉不计入
  expect(ev(g, `MAPTABS.filterPins('all', '深圳')`)).toEqual({ shown: 2, total: 2 });
  // 福田区：只有福田中心店；居民区店落不到任何区（不硬凑），不显示
  expect(ev(g, `MAPTABS.filterPins('futian', '深圳')`)).toEqual({ shown: 1, total: 2 });
  expect(pins[0].style.display).toBe('none');
  expect(pins[1].style.display).toBe('');
  // 南山区：两家都不在南山区
  expect(ev(g, `MAPTABS.filterPins('nanshan', '深圳')`)).toEqual({ shown: 0, total: 2 });
  // 对手图钉始终不动（从未被触碰，display 保持未设置）
  expect(pins[2].style.display).toBeUndefined();
  // 回到全市：全部恢复显示
  expect(ev(g, `MAPTABS.filterPins('all', '深圳')`)).toEqual({ shown: 2, total: 2 });
  expect(pins[0].style.display).toBe('');
});

test('render：切城重渲染 tabs；点 tab 飞到该区、填商圈卡片、按区筛图钉', () => {
  const g = gameWithTabs();
  ev(g, STORES_9);
  const host = fakeEl('div');
  const tradeCard = fakeEl('div');
  const flyCalls = [];
  put(g, 'CITYREAL', { flyTo: (lng, lat, z, pitch) => { flyCalls.push([lng, lat, z, pitch]); } });
  const pins = [pinEl('行无疆·广州1店'), pinEl('行无疆·广州2店')];
  put(g, 'document', {
    getElementById: id => (id === 'districts' ? host : id === 'tradeCard' ? tradeCard : null),
    createElement: t => fakeEl(t),
    querySelectorAll: sel => (sel === '.cr-pin' ? pins : []),
    querySelector: () => null,
  });
  ev(g, `MAPTABS.render('广州')`);
  expect(host.children.map(b => b.textContent)).toEqual(['全市', '天河区', '越秀区', '海珠区', '白云区', '番禺区', '更多 ▾']);
  expect(host.children[0].classList.contains('on')).toBe(true);
  // 点天河区：飞到天河中心，商圈卡片显示，广州1店（就近天河）显、广州2店（就近番禺）藏
  host.children[1].click();
  expect(flyCalls[0]).toEqual([113.325, 23.135, 13.2, 52]);
  expect(tradeCard.style.display).toBe('block');
  expect(host.children[1].classList.contains('on')).toBe(true);
  expect(host.children[0].classList.contains('on')).toBe(false);
  expect(pins[0].style.display).toBe('');
  expect(pins[1].style.display).toBe('none');
  // 点番禺区：飞到番禺中心，两家反过来
  host.children[5].click();
  expect(flyCalls[1]).toEqual([113.36, 22.95, 12.4, 52]);
  expect(pins[0].style.display).toBe('none');
  expect(pins[1].style.display).toBe('');
  // 切到成都重渲染：五区全换，点锦江区飞市中心、商圈卡片隐藏（无数据）
  ev(g, `MAPTABS.render('成都')`);
  expect(host.children.map(b => b.textContent)).toEqual(['全市', '锦江区', '武侯区', '青羊区', '成华区', '成都高新区', '更多 ▾']);
  expect(host.children[0].classList.contains('on')).toBe(true);
  host.children[1].click();
  expect(flyCalls[2]).toEqual([104.066, 30.66, 13.2, 52]);
  expect(tradeCard.style.display).toBe('none');
});

test('switchCity：切城后顶栏与 tabs 跟着换（无地图也刷新）', () => {
  const g = gameWithMap();
  ev(g, STORES_9);
  const host = fakeEl('div');
  const tradeCard = fakeEl('div');
  const caps = {};
  put(g, '$', sel => { if (!caps[sel]) caps[sel] = { textContent: '' }; return caps[sel]; });
  put(g, 'document', {
    getElementById: id => (id === 'districts' ? host : id === 'tradeCard' ? tradeCard : null),
    createElement: t => fakeEl(t),
    querySelectorAll: () => [],
    querySelector: () => null,
  });
  expect(ev(g, `DeliveryMap.switchCity('深圳')`)).toBe(false); // 无 CITYREAL，地图换不了，但顶栏与 tabs 已刷新
  expect(ev(g, `DeliveryMap.city()`)).toBe('深圳');
  expect(caps['#stStoreSub'].textContent).toBe('全国门店 · 本市 1 家');
  expect(host.children.map(b => b.textContent)).toEqual(['全市', '福田区', '南山区', '罗湖区', '宝安区', '龙岗区', '更多 ▾']);
  expect(tradeCard.style.display).toBe('none');
  ev(g, `DeliveryMap.switchCity('成都')`);
  expect(ev(g, `DeliveryMap.city()`)).toBe('成都');
  expect(caps['#stStoreSub'].textContent).toBe('全国门店 · 本市 1 家');
  expect(host.children.map(b => b.textContent)).toEqual(['全市', '锦江区', '武侯区', '青羊区', '成华区', '成都高新区', '更多 ▾']);
  ev(g, `DeliveryMap.switchCity('广州')`);
  expect(ev(g, `DeliveryMap.city()`)).toBe('广州');
  expect(caps['#stStoreSub'].textContent).toBe('全国门店 · 本市 8 家');
  expect(host.children.map(b => b.textContent)).toEqual(['全市', '天河区', '越秀区', '海珠区', '白云区', '番禺区', '更多 ▾']);
});

test('citystats 口径一致：cityPanelValues 各城 cityStores 与新 selector 同数', () => {
  const g = createGame();
  runInContext(SIM_SRC, g, { filename: 'sim.js' });
  ev(g, 'SIM_V1_FALLBACK = true;');
  runInContext(CITY_SRC, g, { filename: 'citystats.js' });
  ev(g, STORES_9);
  expect(ev(g, `cityPanelValues(214, 630, '广州').cityStores`)).toBe(8);
  expect(ev(g, `cityPanelValues(214, 630, '深圳').cityStores`)).toBe(1);
  expect(ev(g, `cityPanelValues(214, 630, '成都').cityStores`)).toBe(1); // 夹具：STORES_9 的成都 1 家（生产 0 家）
  expect(ev(g, `cityPanelValues(214, 630, '成都').districts.find(d => d.id === 'jinjiang').ourStores`)).toBe(1);
  expect(ev(g, `CITYSTATS.ourStores('成都')`)).toBe(1);
  expect(ev(g, `CITYSTATS.ourStores('广州')`)).toBe(8);
});
