/* twin v3.52 · 机构摆上地图（govmap352.js）：政府监管第一步
 * 的地图一半。四类机构（市场监管橙/税务紫/劳动监察青/消防
 * 救援红）圆点上图、简称分级显（市级 11.5/基层 13.5），点
 * 开看管辖、监管门店、待处理、检查计划与相关记录，面板只
 * 有关闭钮、没有任命调配改计划控预算的按钮；没坐标跳过并
 * 明说计数，机构名单读不到明说还没摆上不编，假机构拒绝；
 * 四类开关钮按类筛图层。A 组 gov352.js 并行开发，这里自己
 * stub gov352Agencies / gov352View。 */
import { test, expect } from 'vitest';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ev } from './harness.js';
import { createGameWithNewMods } from './newmods-harness.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const load = (g, f) => runInContext(fs.readFileSync(path.join(SB, f), 'utf8'), g, { filename: f });
function J(g, code) { return JSON.parse(ev(g, `JSON.stringify(${code})`)); }

const AGENCIES = [
  { id: 'gz-market', name: '广州市市场监督管理局', cat: 'market', level: '市级',
    city: '广州', jurisdiction: '广州市全市', stores: ['行无疆·广州1店', '行无疆·广州2店'],
    backlog: 3, plan: '下月起全市餐饮食品安全专项检查', lng: 113.264, lat: 23.129 },
  { id: 'th-market', name: '天河区市场监督管理局', cat: 'market', level: '区级',
    city: '广州', jurisdiction: '天河区', stores: 1, backlog: 1,
    plan: '本周抽查天河商圈后厨', lng: 113.361, lat: 23.124 },
  { id: 'gz-tax', name: '国家税务总局广州市税务局', cat: 'tax', level: '市级',
    city: '广州', jurisdiction: '广州市全市', stores: 2, backlog: 0,
    plan: '', lng: 113.270, lat: 23.118 },
  { id: 'gz-labor', name: '广州市人力资源和社会保障局', cat: 'labor', level: '市级',
    city: '广州', jurisdiction: '广州市全市', stores: 2, backlog: 2,
    plan: '下季度核查餐饮业社保缴纳', lng: 113.258, lat: 23.140 },
  { id: 'gz-fire', name: '广州市消防救援支队', cat: 'fire', level: '市级',
    city: '广州', jurisdiction: '广州市全市', stores: 2, backlog: 1,
    plan: '入夏前排查后厨燃气', lng: null, lat: null },
];

function fresh(withAgencies = true) {
  const g = createGameWithNewMods();
  load(g, 'govmap352.js');
  if (withAgencies) {
    ev(g, `gov352Agencies = function () { return ${JSON.stringify(AGENCIES)}; };
      gov352View = function () { return { cases: [
        { agencyId: 'gz-market', day: 210, title: '食品安全日常检查',
          storeName: '行无疆·广州1店', status: '已办结', result: '无违法' },
        { agencyId: 'gz-tax', day: 205, title: '发票使用提醒',
          storeName: '行无疆·广州2店', status: '已办结' },
        { agencyId: 'someone-else', day: 209, title: '与本机构无关的一条' }
      ] }; };`);
  }
  return g;
}
/* 假地图：记下建了什么源、什么层、筛了什么、绑了什么点击 */
function fakeMap(g) {
  ev(g, `var __src = {}, __layers = {}, __filters = {}, __handlers = {};
    var __map = {
      isStyleLoaded: function () { return true; },
      getSource: function (id) { return __src[id] || null; },
      addSource: function (id, def) {
        __src[id] = { def: def, data: def.data,
          setData: function (d) { this.data = d; } };
      },
      getLayer: function (id) { return __layers[id] || null; },
      addLayer: function (def) { __layers[def.id] = def; },
      setFilter: function (id, f) { __filters[id] = f; },
      on: function (evName, layer, fn) { __handlers[evName + ':' + layer] = fn; },
      getCanvas: function () { return { style: {} }; },
      getContainer: function () { return null; }
    };`);
}

test('GeoJSON 派生：四类配色带字、简称收短、级别分档', () => {
  const g = fresh();
  const gj = J(g, 'govmap352GeoJSON()');
  expect(gj.type).toBe('FeatureCollection');
  expect(gj.known).toBe(true);
  expect(gj.total).toBe(5);
  expect(gj.shown).toBe(4);
  const byId = Object.fromEntries(gj.features.map(f => [f.properties.id, f]));
  expect(byId['gz-market'].geometry).toEqual(
    { type: 'Point', coordinates: [113.264, 23.129] });
  expect(byId['gz-market'].properties).toMatchObject(
    { cat: 'market', level: '市级', tier: 'city', color: '#E8890C', mark: '监' });
  expect(byId['gz-market'].properties.short).toBe('市场监管局');
  expect(byId['th-market'].properties.tier).toBe('local');
  expect(byId['gz-tax'].properties).toMatchObject(
    { cat: 'tax', color: '#7C5CBF', mark: '税' });
  expect(byId['gz-labor'].properties).toMatchObject(
    { cat: 'labor', color: '#1F9E9A', mark: '劳', short: '人社局' });
  // 纯函数：直接给名单也算，不依赖机构账
  const pure = J(g, `govmap352GeoJSON([{ id: 'x1', name: '某市消防救援支队',
    cat: 'fire', level: '市级', city: '某', lng: 1, lat: 2 }])`);
  expect(pure.features[0].properties).toMatchObject(
    { color: '#D64533', mark: '消', short: '消防支队' });
});

test('无坐标跳过并计数明说，假机构不上图', () => {
  const g = fresh();
  const gj = J(g, 'govmap352GeoJSON()');
  expect(gj.skipped).toBe(1);          // 消防支队没坐标
  expect(gj.noCoord).toBe(1);
  expect(gj.features.map(f => f.properties.id)).not.toContain('gz-fire');
  expect(gj.note).toContain('1 家机构还没摸清确切位置');
  // 假机构：没名字、类别不对、原型键，一律跳过计数
  const bad = J(g, `govmap352GeoJSON([
    { id: 'a', cat: 'market', lng: 1, lat: 2 },
    { id: 'b', name: '城管局', cat: 'citymgmt', lng: 1, lat: 2 },
    { id: '__proto__', name: '假衙门', cat: 'tax', lng: 1, lat: 2 },
    null,
    { id: 'c', name: '真税务局', cat: 'tax', level: '市级', lng: 1, lat: 2 }
  ])`);
  expect(bad.shown).toBe(1);
  expect(bad.skipped).toBe(4);
  expect({}.polluted).toBeUndefined();
});

test('机构名单读不到：明说还没摆上，不编机构不编记录', () => {
  const g = fresh(false);
  const gj = J(g, 'govmap352GeoJSON()');
  expect(gj.known).toBe(false);
  expect(gj.features).toEqual([]);
  expect(gj.note).toContain('机构还没摆上地图');
  const html = ev(g, `govmap352PanelHTML('gz-market')`);
  expect(html).toContain('机构还没摆上地图');
  expect(html).not.toContain('市场监督管理局');
  const chips = ev(g, 'govmap352ChipsHTML()');
  expect(chips).toContain('机构还没摆上地图');
  // 名单函数抛错同样明说
  ev(g, 'gov352Agencies = function () { throw new Error("x"); };');
  expect(J(g, 'govmap352GeoJSON()').known).toBe(false);
});

test('面板含关键字段与相关记录，日期年月日，无管理按钮文案', () => {
  const g = fresh();
  const html = ev(g, `govmap352PanelHTML('gz-market')`);
  expect(html).toContain('广州市市场监督管理局');
  expect(html).toContain('市场监管 · 市级 · 广州');
  expect(html).toContain('管辖范围');
  expect(html).toContain('广州市全市');
  expect(html).toContain('监管门店');
  expect(html).toContain('行无疆 2 家店');
  expect(html).toContain('行无疆·广州1店');
  expect(html).toContain('待处理');
  expect(html).toContain('3 件');
  expect(html).toContain('检查计划');
  expect(html).toContain('下月起全市餐饮食品安全专项检查');
  expect(html).toContain('食品安全日常检查');
  expect(html).toContain('已办结');
  expect(html).not.toContain('发票使用提醒');       // 别的机构的记录不串
  expect(html).not.toContain('与本机构无关的一条');
  expect(html).toMatch(/\d{4}年\d{1,2}月\d{1,2}日/);
  expect(html).toContain('data-gov352-close');
  expect(html).toContain('min-height:44px');
  // 只有关闭钮：没有任命/调配/改计划/控预算之类的管理按钮
  expect((html.match(/<button/g) || []).length).toBe(1);
  for (const w of ['任命', '调配', '改计划', '控预算', '预算', '局长',
    '引擎', '模型', '状态机', '工作台', '模块']) {
    expect(html, w).not.toContain(w);
  }
  // 没记录的机构明说暂无；记录读不到明说看不到，不编
  expect(ev(g, `govmap352PanelHTML('gz-labor')`)).toContain('暂无与行无疆相关的');
  ev(g, 'gov352View = undefined;');
  expect(ev(g, `govmap352PanelHTML('gz-market')`)).toContain('还没整理出来');
});

test('假机构拒绝：查无此家明说，原型键不中招', () => {
  const g = fresh();
  for (const id of ['nope', '__proto__', 'constructor', '']) {
    const html = ev(g, `govmap352PanelHTML('${id}')`);
    expect(html).toContain('没找到这家机构');
    expect(html).not.toContain('管辖范围');
  }
  expect({}.polluted).toBeUndefined();
});

test('图层接上假地图：源、圆点、字、两档简称、点击开面板', () => {
  const g = fresh();
  fakeMap(g);
  expect(ev(g, 'govmap352Attach(__map)')).toBe(true);
  expect(ev(g, `!!__src['gov352-poi']`)).toBe(true);
  expect(J(g, `__src['gov352-poi'].data.features.length`)).toBe(4);
  const dot = J(g, `__layers['gov352-poi-dot']`);
  expect(dot.type).toBe('circle');
  expect(dot.paint['circle-color']).toEqual(['get', 'color']);
  expect(dot.paint['circle-stroke-color']).toBe('#FFFFFF');
  expect(JSON.stringify(dot.paint['circle-radius'])).toContain('interpolate');
  expect(J(g, `__layers['gov352-poi-label-city'].minzoom`)).toBe(11.5);
  expect(J(g, `__layers['gov352-poi-label-local'].minzoom`)).toBe(13.5);
  expect(J(g, `__layers['gov352-poi-label-city'].layout['text-field']`))
    .toEqual(['get', 'short']);
  expect(ev(g, `typeof __handlers['click:gov352-poi-dot']`)).toBe('function');
  // 点圆点打开面板浮层（假 DOM 记下挂了什么）
  ev(g, `var __kids = [];
    document.body = { appendChild: function (c) { __kids.push(c); } };
    var __origCreate = document.createElement;
    document.createElement = function () {
      return { id: '', style: {}, innerHTML: '',
        setAttribute: function () {},
        querySelector: function () { return null; } };
    };
    __handlers['click:gov352-poi-dot'](
      { features: [{ properties: { id: 'gz-tax' } }] });
    document.createElement = __origCreate;`);
  expect(ev(g, '__kids.length')).toBe(1);
  expect(ev(g, '__kids[0].innerHTML')).toContain('国家税务总局广州市税务局');
  // 重复 attach 不重复绑点击、不重复建层
  expect(ev(g, 'govmap352Attach(__map)')).toBe(true);
  expect(ev(g, 'Object.keys(__layers).length')).toBe(4);
});

test('开关状态：按类筛、假类别拒绝、总开关、开关钮绑得上', () => {
  const g = fresh();
  fakeMap(g);
  ev(g, 'govmap352Attach(__map)');
  expect(J(g, 'govmap352Visible()')).toEqual(
    { market: true, tax: true, labor: true, fire: true });
  expect(ev(g, `govmap352SetVisible('tax', false)`)).toBe(true);
  expect(J(g, 'govmap352Visible()').tax).toBe(false);
  const f = J(g, `__filters['gov352-poi-dot']`);
  expect(JSON.stringify(f)).toContain('market');
  expect(JSON.stringify(f)).not.toContain('"tax"');
  // 简称层筛选同时带级别档与类别
  expect(JSON.stringify(J(g, `__filters['gov352-poi-label-city']`)))
    .toContain('"city"');
  // 假类别拒绝，状态不动
  expect(ev(g, `govmap352SetVisible('police', false)`)).toBe(false);
  expect(ev(g, `govmap352SetVisible('__proto__', false)`)).toBe(false);
  expect(J(g, 'govmap352Visible()')).toEqual(
    { market: true, tax: false, labor: true, fire: true });
  // 总开关：全关再全开
  expect(J(g, 'govmap352ToggleAll(false)')).toEqual(
    { market: false, tax: false, labor: false, fire: false });
  expect(JSON.stringify(J(g, `__filters['gov352-poi-dot']`))).toContain('__none__');
  expect(J(g, 'govmap352ToggleAll()')).toEqual(
    { market: true, tax: true, labor: true, fire: true });
  // 开关钮 HTML：四类、aria-pressed、够大、带家数
  const chips = ev(g, 'govmap352ChipsHTML()');
  for (const name of ['市场监管', '税务', '劳动监察', '消防救援']) {
    expect(chips).toContain(name);
  }
  expect((chips.match(/data-gov352-cat=/g) || []).length).toBe(4);
  expect(chips).toContain('aria-pressed="true"');
  expect(chips).toContain('min-height:44px');
  expect(chips).toContain('市场监管 · 2 家');
  expect(chips).toContain('消防救援 · 0 家'); // 没坐标不上图，家数照实
  // 绑开关钮：点一下关掉税务，aria 跟着翻
  ev(g, `var __chipHandlers = {}, __pressed = {};
    function __chip(cat) {
      return { getAttribute: function () { return cat; },
        setAttribute: function (k, v) { __pressed[cat] = v; },
        addEventListener: function (evName, fn) { __chipHandlers[cat] = fn; } };
    }
    var __root = { querySelectorAll: function () {
      return [__chip('market'), __chip('tax'), __chip('labor'), __chip('fire')];
    } };
    var __redraws = 0;
    govmap352BindChips(__root, function () { __redraws++; });`);
  ev(g, '__chipHandlers.tax();');
  expect(J(g, 'govmap352Visible()').tax).toBe(false);
  expect(ev(g, '__pressed.tax')).toBe('false');
  expect(ev(g, '__redraws')).toBe(1);
  ev(g, '__chipHandlers.tax();');
  expect(J(g, 'govmap352Visible()').tax).toBe(true);
});
