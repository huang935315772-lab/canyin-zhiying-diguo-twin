/* v2.93 全面深查 C 组（地图+全域）修复回归：
 * C1 存档：摆法模板 decorTemplates 只登记已知键、恢复从不读——
 *    新会话读档模板丢失、同会话读旧档上一局模板串档；恢复须以
 *    存档为准（有则恢复并清洗封顶 12 套，无则清残留）；
 * C2 地图：树冠上限 650 只取前 650 棵，近景档公园边树永远没
 *    树冠；须在全部树位里均匀取。立体建筑关掉时树冠挤出层
 *    须跟着关（apply3D 名单 + 建层初始可见性 + 全国档回城）；
 * C3 地图坏数据：flyTo/viewPreset/open 对坏坐标/坏名字/未知城市
 *    不飞、不抛、不先改状态再失败；
 * C4 五动态坏档：街区走势/轨迹/天气应对的坏条目不崩、不出
 *    NaN/undefined，__proto__ 街区名不串原型；按日记账的
 *    settled/charged/wxPrep 老键有界回收，不随天数线性涨档；
 * C5 文案：地图加载话术不上屏「瓦片/底图样式」，时钟走年月日
 *    不裸天数，配送页不说「图层接线」；
 * 干净面锁：视角预设两钮与绑定、listed/decor 新钮 id 与绑定、
 *    导出公式注入清洗、已知键与恢复清单对齐。 */
import { test, expect } from 'vitest';
import { createContext, runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createGame, ev, put } from './harness.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const REPO = path.resolve(SB, '..', '..', 'twin-repo');
const read = p => fs.readFileSync(p, 'utf8');
const SAVE_SRC = read(path.join(SB, 'save.js')).split('/* v2.5：以下启动尾行')[0];
const DYN_SRC = read(path.join(SB, 'dyncity.js'));
const MAPTABS_SRC = read(path.join(SB, 'map-tabs.js'));
const CITYREAL = read(path.join(REPO, 'cityreal.js'));
const TWIN_HTML = read(path.join(REPO, 'twin.html'));

/* ---------- C1 存档：decorTemplates 恢复 ---------- */

function saveGame() {
  const g = createGame();
  runInContext(read(path.join(SB, 'sim.js')), g, { filename: 'sim.js' });
  runInContext(read(path.join(SB, 'twinsave.js')), g, { filename: 'twinsave.js' });
  runInContext(SAVE_SRC, g, { filename: 'save.js' });
  return g;
}

test('C1：摆法模板随档恢复、旧档无模板清残留、坏条目清洗封顶', () => {
  const g = saveGame();
  const payload = JSON.parse(ev(g, 'JSON.stringify(twinSaveBuildPayload())'));
  payload.game.decorTemplates = [
    { name: '靠窗卡座', items: [{ id: 'booth4', x: 1, y: 2, rot: 0 }] },
    { name: '吧台夜档', items: [] },
    '坏条目', null, 42, { items: '不是数组' },
  ];
  for (let i = 0; i < 20; i++) payload.game.decorTemplates.push({ name: '模板' + i, items: [] });
  put(g, '__p', JSON.stringify(payload));
  const r = ev(g, 'twinSaveRestorePayload(JSON.parse(__p))');
  expect(r.ok).toBe(true);
  const tpls = JSON.parse(ev(g, 'JSON.stringify(GAME.state.decorTemplates || null)'));
  expect(Array.isArray(tpls)).toBe(true);
  expect(tpls.length).toBeLessThanOrEqual(12);
  expect(tpls[0].name).toBe('靠窗卡座');
  expect(tpls[1].name).toBe('吧台夜档');
  expect(tpls.every(t => t && typeof t === 'object' && Array.isArray(t.items))).toBe(true);
  // 往返：恢复后再构建，模板还在档里
  const again = JSON.parse(ev(g, 'JSON.stringify(twinSaveBuildPayload())'));
  expect(again.game.decorTemplates.length).toBe(tpls.length);
  expect(again.game.decorTemplates[0].name).toBe('靠窗卡座');
  // 极旧档没有这个键：上一局模板不串过来
  const old = JSON.parse(JSON.stringify(payload));
  delete old.game.decorTemplates;
  put(g, '__p', JSON.stringify(old));
  expect(ev(g, 'twinSaveRestorePayload(JSON.parse(__p))').ok).toBe(true);
  expect(ev(g, 'GAME.state.decorTemplates')).toBeUndefined();
  // 整键写坏（不是数组）：清掉并标 partial，不崩、不留毒
  const bad = JSON.parse(JSON.stringify(payload));
  bad.game.decorTemplates = { name: '不是数组' };
  ev(g, 'GAME.state.decorTemplates = [{ name: "上一局", items: [] }]');
  put(g, '__p', JSON.stringify(bad));
  const rb = ev(g, 'twinSaveRestorePayload(JSON.parse(__p))');
  expect(rb.ok).toBe(true);
  expect(ev(g, 'GAME.state.decorTemplates')).toBeUndefined();
  expect(rb.partialReasons).toContain('domain:decorTemplates');
});

test('C1b：已知顶层键与恢复处理对齐（无只登记不恢复的键）', () => {
  const src = read(path.join(SB, 'save.js'));
  const known = [...src.match(/_SAVE_KNOWN_KEYS = \[([\s\S]*?)\];/)[1].matchAll(/'(\w+)'/g)].map(m => m[1]);
  const restore = src.slice(src.indexOf('function twinSaveRestorePayload'));
  const twinKeys = ['employees', 'depts', 'approvals', 'projects', 'plans', 'cross', 'eco'];
  for (const k of known) {
    if (twinKeys.includes(k)) continue; // 企业 7 域走 twin 快照恢复
    expect(restore.includes('g.' + k) || restore.includes("'" + k + "'"), k).toBe(true);
  }
});

/* ---------- C2/C3/C5 地图渲染（cityreal 静态锁 + 行为面） ---------- */

test('C2：树冠在全部树位均匀取 650，立体开关管住树冠层', () => {
  // 不再只取前 650（公园树排在路边树之后，近景档永远轮不到）
  expect(CITYREAL).not.toContain('feats.slice(0, 650)');
  expect(CITYREAL).toMatch(/canopy/i);
  // apply3D 名单含 tree-canopy；建层初始可见性随 d3 开关；
  // 全国档回城市档时树冠随 d3，不强行打开玩家关掉的立体
  const apply3d = CITYREAL.slice(CITYREAL.indexOf('function apply3D'), CITYREAL.indexOf('function addPin'));
  expect(apply3d).toContain("'tree-canopy'");
  const canopyLayer = CITYREAL.slice(CITYREAL.indexOf("id: 'tree-canopy'"));
  expect(canopyLayer.slice(0, 400)).toContain("visibility: layers.d3 ? 'visible' : 'none'");
  expect(CITYREAL).toContain("id === 'tree-canopy'");
  // 体量/树冠上限数字不回退：体量 620、树冠 650、树位分级 700/1150（v3.59 绿化加密）
  expect(CITYREAL).toContain('feats.length >= 620');
  expect(CITYREAL).toMatch(/650/);
  expect(CITYREAL).toContain('lastTreeBand === 1 ? 700 : 1150');
  // 坏坐标树位不进图（NaN 坐标会毒掉整层数据）
  const greenery = CITYREAL.slice(CITYREAL.indexOf('function buildGreenery'), CITYREAL.indexOf('function trafficLevel'));
  expect(greenery).toMatch(/isFinite\(lng\)/);
});

test('C3：flyTo/viewPreset/open 坏数据不飞不抛不先改状态', () => {
  const api = CITYREAL.slice(CITYREAL.indexOf('window.CITYREAL'));
  const fly = api.slice(api.indexOf('flyTo('), api.indexOf('viewPreset('));
  expect(fly).toMatch(/isFinite\(lng\)/);
  expect(fly).toMatch(/return false/);
  const preset = api.slice(api.indexOf('viewPreset('), api.indexOf('state()'));
  // 先认名字再动地图；中心坏了不飞
  expect(preset.indexOf("name !== 'aerial'")).toBeGreaterThan(-1);
  expect(preset.indexOf("name !== 'aerial'")).toBeLessThan(preset.indexOf('map.flyTo'));
  expect(preset).toMatch(/isFinite\(c\[0\]\)/);
  // 未知城市 open 在改 cfg/标题之前就拒绝
  const openCity = CITYREAL.slice(CITYREAL.indexOf('function openCity'));
  const guard = openCity.indexOf('if (!c || !CITIES[c.city])');
  expect(guard).toBeGreaterThan(-1);
  expect(guard).toBeLessThan(openCity.indexOf('cfg = c'));
  // 视角预设两钮登记：壳里有钮、有绑定，cityreal 有同名预设
  expect(TWIN_HTML).toContain('data-ml="aerial"');
  expect(TWIN_HTML).toContain('data-ml="street"');
  expect(TWIN_HTML).toContain('CITYREAL.viewPreset(ml)');
  expect(CITYREAL).toContain("name === 'aerial'");
  expect(CITYREAL).toContain("name === 'street'");
});

test('C5：地图文案不上屏实现词，时钟走年月日', () => {
  const noComments = CITYREAL.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
  expect(noComments).not.toContain('地图瓦片');
  expect(noComments).not.toContain('底图样式');
  expect(noComments).not.toContain('正在准备底图');
  expect(noComments).not.toMatch(/第 \$\{day\} 天/);
  expect(noComments).toMatch(/curDate\.y.*年.*curDate\.m.*月.*curDate\.d.*日/);
  const dlv = read(path.join(SB, 'delivery-center.js'));
  expect(dlv).not.toContain('图层接线');
  expect(dlv).not.toContain('图层已接上');
  expect(dlv).not.toContain('配送图层正在');
});

/* ---------- C4 五动态坏档 ---------- */

function dynGame(state) {
  const ctx = { console };
  ctx.window = ctx;
  ctx.GAME = {
    state: Object.assign({
      time: { day: 300, min: 630 },
      money: { cash: 100000 },
      stores: { list: [{ id: 1, name: '广州1店', city: '广州', zone: '天河', status: '营业中', revenue: 9000 }] },
      eco: {},
    }, state || {}),
    sel: { day: () => 300, cash: () => 100000 },
    mut: { money: { spend: () => true } },
    on: () => {},
  };
  createContext(ctx);
  runInContext(DYN_SRC, ctx, { filename: 'dyncity.js' });
  return ctx;
}
const dev = (g, code) => runInContext(code, g);

test('C4：五动态坏条目不崩不出 NaN/undefined，原型键不串', () => {
  const g = dynGame();
  dev(g, `GAME.state.eco.dyn242 = {
    streetHist: { '广州·天河': [{day:299,score:60},{day:300,score:'坏'},{score:70},null,'x'],
                  '坏区': '不是数组' },
    traj: [{id:'a', pts:'坏'}, {id:'b', pts:[[113.3,23.1]]}, null, {id:'c', pts:[[113.3,23.1],[113.31,23.11]], actualMin:20}],
    wxPrep: { '301': '坏', '302': { actions: '坏', spent: '很多' } },
    wxLog: [{ name: '暴雨', charged: '坏', avoided: '坏' }],
    settled: {}, v244: { light: { mode: '坏档位', charged: {}, log: [] }, fest: { decor: {}, log: [] } },
  }`);
  expect(() => dev(g, 'DynCity.prosperityHTML()')).not.toThrow();
  expect(dev(g, 'DynCity.prosperityHTML()')).not.toMatch(/NaN|undefined/);
  expect(dev(g, 'DynCity.trajReplay("a", 0.5)')).toBeNull();
  expect(dev(g, 'DynCity.trajReplay("c", 0.5).point[0]')).toBeCloseTo(113.305, 3);
  expect(() => dev(g, 'DynCity.dynPanelHTML({ hour: 12 })')).not.toThrow();
  expect(dev(g, 'DynCity.dynPanelHTML({ hour: 12 })')).not.toMatch(/NaN|undefined/);
  // 坏天气名/坏单量进总览：回退今天天气、单量归零，不出 undefined
  const ov = dev(g, 'DynCity.dynOverview({ hour: 12, weather: "冰雹", orders: "很多" })');
  expect(JSON.stringify(ov)).not.toMatch(/undefined|NaN/);
  expect(ov.orders).toBe(0);
  // __proto__ 街区名：不抛、不改原型、正经街区照记
  expect(() => dev(g, `DynCity.recordProsperity(300, JSON.parse('{"__proto__":80,"广州·天河":66}'))`)).not.toThrow();
  expect(dev(g, 'Object.prototype.score')).toBeUndefined();
  expect(dev(g, 'DynCity.prosperitySeries("广州·天河").slice(-1)[0].score')).toBe(66);
  // 天气应对坏记录：不抛，系数回 1、已花归零
  const f = dev(g, 'DynCity.wxPrepFactors(302)');
  expect(f.lossMul).toBe(1);
  expect(f.spent).toBe(0);
});

test('C4b：按日记账老键有界回收，近账不误删', () => {
  const g = dynGame();
  dev(g, `GAME.state.eco.dyn242 = {
    settled: {}, wxPrep: {}, wxLog: [], traj: [], streetHist: {},
    v244: { light: { mode: 'off', charged: {}, log: [] }, fest: { decor: {}, log: [] } },
  };
  for (let d = 1; d <= 299; d++) {
    GAME.state.eco.dyn242.settled[String(d)] = { day: d, charged: 0 };
    GAME.state.eco.dyn242.v244.light.charged[String(d)] = { day: d, charged: 0 };
    GAME.state.eco.dyn242.wxPrep[String(d)] = { forDay: d, actions: {}, spent: 0 };
  }`);
  dev(g, 'DynCity.dynDayTick(300)');
  const counts = dev(g, `({
    settled: Object.keys(GAME.state.eco.dyn242.settled).length,
    charged: Object.keys(GAME.state.eco.dyn242.v244.light.charged).length,
    wxPrep: Object.keys(GAME.state.eco.dyn242.wxPrep).length,
    recentSettled: !!GAME.state.eco.dyn242.settled['299'],
    recentCharged: !!GAME.state.eco.dyn242.v244.light.charged['299'],
  })`);
  // 保留窗与日汇总同口径（400 天）：300 天的账全在窗内不该误删——
  // 本用例先锁「不误删近账」；超窗回收在下面 900 天场景验。
  expect(counts.recentSettled).toBe(true);
  expect(counts.recentCharged).toBe(true);
  const g2 = dynGame();
  dev(g2, `GAME.state.time.day = 900; GAME.sel.day = () => 900;
  GAME.state.eco.dyn242 = {
    settled: {}, wxPrep: {}, wxLog: [], traj: [], streetHist: {}, lastDay: 899,
    v244: { light: { mode: 'off', charged: {}, log: [] }, fest: { decor: {}, log: [] } },
  };
  for (let d = 1; d <= 899; d++) {
    GAME.state.eco.dyn242.settled[String(d)] = { day: d, charged: 0 };
    GAME.state.eco.dyn242.v244.light.charged[String(d)] = { day: d, charged: 0 };
    GAME.state.eco.dyn242.wxPrep[String(d)] = { forDay: d, actions: {}, spent: 0 };
  }`);
  dev(g2, 'DynCity.dynDayTick(900)');
  const c2 = dev(g2, `({
    settled: Object.keys(GAME.state.eco.dyn242.settled).length,
    charged: Object.keys(GAME.state.eco.dyn242.v244.light.charged).length,
    wxPrep: Object.keys(GAME.state.eco.dyn242.wxPrep).length,
    recent: !!GAME.state.eco.dyn242.settled['899'],
  })`);
  expect(c2.settled).toBeLessThanOrEqual(402);
  expect(c2.charged).toBeLessThanOrEqual(402);
  expect(c2.wxPrep).toBeLessThanOrEqual(10);
  expect(c2.recent).toBe(true);
});

/* ---------- map-tabs 坏数据 ---------- */

test('map-tabs：区县坏中心回市中心，商圈卡不编数', () => {
  const ctx = { console };
  ctx.window = ctx;
  ctx.CITY_DISTRICTS_BY_CITY = {
    '广州': [
      { id: 'tianhe', name: '天河区', center: [113.335, 23.131], trade: '天河商圈' },
      { id: 'bad1', name: '坏区一', center: '不是坐标' },
      { id: 'bad2', name: '坏区二', center: [NaN, 23.1] },
      { id: 'bad3', name: '坏区三', center: [999, 999] },
      null, '坏条目',
    ],
  };
  createContext(ctx);
  runInContext(MAPTABS_SRC, ctx, { filename: 'map-tabs.js' });
  const tabs = dev(ctx, 'MAPTABS.tabsFor("广州")');
  for (const t of tabs) {
    expect(isFinite(t.center[0]) && isFinite(t.center[1])).toBe(true);
    expect(Math.abs(t.center[0])).toBeLessThanOrEqual(180);
    expect(Math.abs(t.center[1])).toBeLessThanOrEqual(90);
  }
  expect(dev(ctx, 'MAPTABS.tradeFor("深圳", "天河商圈")')).toBeNull();
  expect(dev(ctx, 'MAPTABS.tabsFor("不存在的城")[0].label')).toBe('全市');
});

/* ---------- 干净面锁：新钮登记 / 导出注入 ---------- */

test('干净面：listed/decor 新钮 id 与绑定齐全，无占位词', () => {
  const listed = read(path.join(SB, 'capital', 'listed-ui.js'));
  for (const id of ['lstGoListed', 'lstReduceBtn', 'lstCreditBtn', 'lstPledgeBtn']) {
    expect(listed).toContain('id="' + id + '"');
    expect(listed).toContain("'#" + id + "'");
  }
  expect(listed).toContain('[data-lstperiod]');
  const decor = read(path.join(SB, 'storeops', 'decor3d.js'));
  for (const act of ['iso', 'top', 'heat', 'snap', 'roam', 'close', 'undo', 'redo', 'template', 'apply']) {
    expect(decor).toContain('data-act="' + act + '"');
  }
  expect(decor).toContain("querySelectorAll('[data-act]')");
  for (const src of [listed, decor, CITYREAL]) {
    expect(src).not.toMatch(/敬请期待|即将推出|功能开发中/);
  }
});

test('干净面：导出格公式注入清洗（含前导空白/BOM/全角空格）', () => {
  const g = createGame();
  runInContext(read(path.join(SB, 'governance.js')), g, { filename: 'governance.js' });
  for (const bad of ['=1+1', ' =1+1', '\t@SUM(A1)', '　+1', '﻿-2', '|calc', '%x']) {
    put(g, '__s', bad);
    expect(ev(g, '_gvCsvCell(__s)').startsWith("'")).toBe(true);
  }
  put(g, '__s', '正常说明');
  expect(ev(g, '_gvCsvCell(__s)')).toBe('正常说明');
  expect(ev(g, '_gvCsvCell(-5)')).toBe('-5'); // 数字本身照旧
  expect(ev(g, '_gvCsvCell(\'a,"b"\')')).toBe('"a,""b"""');
});
