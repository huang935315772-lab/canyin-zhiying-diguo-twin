/* twin v3.80 · 地图默认渲染（用户 2026-12-17 定「把地图渲染去掉，
 * 看着一大片怪怪的」）：建筑挤出/3D 建筑层默认关，主界面回干净平面
 * 城市图（道路/河流/地名/门店图钉/商圈/交通保留）；「立体建筑」开关
 * 默认关、文案带开/关状态，玩家主动点开才显示挤出层并倾斜视角；
 * 开局自动打开建筑层的逻辑（v3.74）反转为按开关当前状态落层。
 * 纯视觉，不改经营数值、不改存档格式。
 * 本测读 twin-repo/cityreal.js 真源码 + 抽 apply3D 真求值，不复制逻辑。 */
import { test, expect } from 'vitest';
import { createContext, runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const SRC = fs.readFileSync(
  path.join(SB, '..', '..', 'twin-repo', 'cityreal.js'), 'utf8');
const SUITE = fs.readFileSync(path.join(SB, 'suite.js'), 'utf8');

const EXTRUSION_IDS = ['b3-shadow', 'b3-base', 'b3-base2', 'b3-base3',
  'b3-base-hi', 'b3-resi', 'b3-resi2', 'b3-resi3', 'b3-hotel', 'b3-comm',
  'b3-comm2', 'b3-comm3', 'b3-office', 'b3-office2', 'b3-office3',
  'b3-landmark', 'b3-skyline-halo', 'b3-podium', 'b3-roof', 'b3-sign',
  'blockmass', 'skyline', 'reflect', 'crowns', 'bridges', 'tree-canopy'];

/* 抽 apply3D 真函数在 vm 里跑：桩 map 记录每层 visibility 与镜头动作 */
function runApply3D(d3, keepCam) {
  const start = SRC.indexOf('function apply3D');
  const end = SRC.indexOf('function addPin', start);
  expect(start).toBeGreaterThan(0);
  expect(end).toBeGreaterThan(start);
  const vis = {};
  const calls = { ease: [], landmarks: [] };
  const ctx = createContext({
    layers: { d3 },
    map: {
      getLayer: () => true,
      setLayoutProperty: (id, prop, v) => { vis[id] = v; },
      easeTo: o => calls.ease.push(o),
    },
    syncBlockNote: () => {},
    homeView: () => ({ pitch: 65, bearing: -18 }),
    window: { LANDMARKS: { setVisible: v => calls.landmarks.push(v) } },
  });
  runInContext(SRC.slice(start, end) + '\n;apply3D(' + !!keepCam + ');', ctx);
  return { vis, calls };
}

test('默认关：layers.d3=false，开关芯片默认关且文案/aria 状态清楚', () => {
  expect(SRC).toContain('d3: false');
  expect(SRC).not.toContain('d3: true');
  expect(SRC).toContain(
    '<button class="crchip" data-l="d3" aria-pressed="false">立体建筑：关</button>');
  expect(SRC).not.toContain('class="crchip on" data-l="d3"');
  // 点开/关时文案与 aria 同步切换
  expect(SRC).toContain("ch.textContent = layers.d3 ? '立体建筑：开' : '立体建筑：关'");
  expect(SRC).toContain("ch.setAttribute('aria-pressed', layers.d3 ? 'true' : 'false')");
  // 设置页同一开关默认关，不与地图状态矛盾
  expect(SUITE).toContain(
    "['🏙', '3D 立体建筑', '默认关 · 地图上点「立体建筑」打开', false]");
});

test('开局不自动打开：v3.74 自动打开逻辑已反转为按开关状态落层', () => {
  expect(SRC).not.toContain('if (setupDone && layers.d3) apply3D()');
  expect(SRC).not.toContain('if (layers.d3) apply3D()');
  expect(SRC).toContain('if (setupDone) apply3D(true);');
  expect(SRC).toContain('setTimeout(() => { apply3D(true); }, 700);');
  // 地标模型 attach/切城后随开关，默认关不留孤柱
  expect(SRC).toContain('window.LANDMARKS.setVisible(layers.d3)');
});

test('开局俯视平面：立体关时 initPitch/initBearing 归零，不吃旧倾斜参数', () => {
  expect(SRC).toContain('const initPitch = layers.d3 ?');
  expect(SRC).toContain('const initBearing = layers.d3 ?');
  expect(SRC).toMatch(/const initPitch = layers\.d3 \?[\s\S]{0,220}? : 0;/);
  expect(SRC).toMatch(/const initBearing = layers\.d3 \?[\s\S]{0,220}? : 0;/);
  // 区县/商圈/门店/提醒飞图与视角预设在立体关时都不倾斜
  expect(SRC).toContain('pitch: layers.d3 ? hv.pitch : 0');
  expect(SRC).toContain('pitch: layers.d3 ? 60 : 0');
  expect(SRC).not.toContain('pitch: 60, bearing: -18');
});

test('apply3D 真求值：默认关时全部挤出层 none、平面足迹 visible、镜头俯视', () => {
  const { vis, calls } = runApply3D(false, false);
  for (const id of EXTRUSION_IDS) expect(vis[id], id).toBe('none');
  expect(vis.buildings).toBe('visible'); // 平面楼体足迹保留
  expect(calls.landmarks).toEqual([false]);
  expect(calls.ease).toEqual([{ pitch: 0, bearing: 0, duration: 900 }]);
});

test('apply3D 真求值：玩家主动点开才显示挤出层并倾斜，关回平面', () => {
  const on = runApply3D(true, false);
  for (const id of EXTRUSION_IDS) expect(on.vis[id], id).toBe('visible');
  expect(on.vis.buildings).toBe('none'); // 立体开时平面足迹让位，不叠黄块
  expect(on.calls.landmarks).toEqual([true]);
  expect(on.calls.ease).toEqual([{ pitch: 65, bearing: -18, duration: 900 }]);
  // 开局落层 keepCam 不抢镜头（默认关、主动开两种状态都不 ease）
  expect(runApply3D(false, true).calls.ease).toEqual([]);
  expect(runApply3D(true, true).calls.ease).toEqual([]);
});

test('挤出层建层初始即隐藏：样式内 b3 层 visibility none，迟到层随开关', () => {
  const styleB3 = SRC.match(/id: 'b3-[a-z0-9-]+'[^}]*?layout: \{ visibility: 'none'/g) || [];
  expect(styleB3.length).toBeGreaterThanOrEqual(20);
  for (const id of ['blockmass', 'skyline', 'reflect', 'tree-canopy', 'crowns', 'bridges']) {
    const i = SRC.indexOf("id: '" + id + "'");
    expect(i, id).toBeGreaterThan(0);
    expect(SRC.slice(i, i + 400), id)
      .toContain("visibility: layers.d3 ? 'visible' : 'none'");
  }
});

test('平面城市图保留：道路/河流/地名/商圈/交通层都在，足迹不再黄成一片', () => {
  for (const id of ['water', 'roads-highway', 'roads-major', 'labels-places',
    'labels-roads', 'buildings', 'trade-fill', 'heat', 'traffic-flow',
    'congestion', 'labels-pois']) {
    expect(SRC, id).toContain("id: '" + id + "'");
  }
  // 白天平面足迹由黄褐 #B7A67F 调淡为中性浅灰米，清晨/黄昏同步调淡
  expect(SRC).not.toContain("building: '#B7A67F'");
  expect(SRC).toContain("building: '#C9C2AE'");
  expect(SRC).not.toContain("building: '#D9C6A6'");
  expect(SRC).not.toContain("building: '#D3B992'");
  // state 暴露 d3 供验收核对默认关
  expect(SRC).toContain('d3: !!layers.d3');
});
