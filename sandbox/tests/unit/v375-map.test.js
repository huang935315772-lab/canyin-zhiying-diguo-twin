/* twin v3.75 · 建模+美术：普通建筑纵深再进一档（cityreal.js）
 * 立面图案加密（窗框凹影/防盗网/排水管/阳台板下阴影/玻璃栏板/花槽/
 * 分段招牌板/条纹雨棚/骑楼柱/店内货架/石材竖缝/幕墙层间带）、裙楼
 * 双线读骑楼、招牌分段、屋顶盖按用途分色+抬升四档、行道树五树种
 * 不规则冠。铁律：高度封顶口径（v3.74 HEXC 分段压缩）不破、纯视觉
 * 不落键不改经营数值、不新增图层/数据源/瓦片请求、性能不退化
 * （同图案数同尺寸、同树冠数量上限同顶点数）。
 * 本测从 cityreal.js 源码抽表达式真求值，不复制公式。 */
import { test, expect } from 'vitest';
import { createContext, runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const SRC = fs.readFileSync(
  path.join(SB, '..', '..', 'twin-repo', 'cityreal.js'), 'utf8');

/* 抽 HEXC..treeToneExpr 定义块真求值（lerpC 为色插值工具，测试侧提供） */
function loadExprs() {
  const start = SRC.indexOf('const HEXC =');
  const endMarker = 'const PAL_NIGHT =';
  const end = SRC.indexOf(endMarker);
  expect(start).toBeGreaterThan(0);
  expect(end).toBeGreaterThan(start);
  const block = SRC.slice(start, end);
  const lerpC = (a, b, t) => {
    const pa = [1, 3, 5].map(i => parseInt(a.substr(i, 2), 16));
    const pb = [1, 3, 5].map(i => parseInt(b.substr(i, 2), 16));
    return '#' + pa.map((v, i) => Math.round(v + (pb[i] - v) * t)
      .toString(16).padStart(2, '0')).join('');
  };
  const shadeOf = (hex, f) => hex; // baseRampExpr 仅定义不调用
  const ctx = createContext({ lerpC, shadeOf });
  runInContext(block + '\n;globalThis.__x = { HEXAG, heightVisualNum,'
    + ' roofHeightExpr, roofToneExpr, canopySpec, CANOPY_SPECIES, treeToneExpr };', ctx);
  return ctx.__x;
}
const X = loadExprs();

/* MapLibre 表达式子集求值（与 v374 测同口径，另支持 match/%/id） */
function evalExpr(e, zoom, props) {
  if (typeof e === 'number' || typeof e === 'string') return e;
  const op = e[0];
  if (op === 'get') return props[e[1]] ?? null;
  if (op === 'id') return props.id ?? null;
  if (op === 'coalesce') {
    for (let i = 1; i < e.length; i++) {
      const v = evalExpr(e[i], zoom, props);
      if (v != null) return v;
    }
    return null;
  }
  if (op === 'match') {
    const v = evalExpr(e[1], zoom, props);
    for (let i = 2; i + 1 < e.length; i += 2) {
      const label = e[i];
      const hit = Array.isArray(label) ? label.includes(v) : label === v;
      if (hit) return evalExpr(e[i + 1], zoom, props);
    }
    return evalExpr(e[e.length - 1], zoom, props);
  }
  if (op === 'interpolate') {
    const stops = e.slice(3);
    if (zoom <= stops[0]) return evalExpr(stops[1], zoom, props);
    for (let i = 0; i + 3 < stops.length; i += 2) {
      if (zoom <= stops[i + 2]) {
        const t = (zoom - stops[i]) / (stops[i + 2] - stops[i]);
        const a = evalExpr(stops[i + 1], zoom, props);
        const b = evalExpr(stops[i + 3], zoom, props);
        return a + (b - a) * t;
      }
    }
    return evalExpr(stops[stops.length - 1], zoom, props);
  }
  const vals = e.slice(1).map(v => evalExpr(v, zoom, props));
  if (op === 'min') return Math.min(...vals);
  if (op === 'max') return Math.max(...vals);
  if (op === '+') return vals.reduce((a, b) => a + b, 0);
  if (op === '-') return vals[0] - vals[1];
  if (op === '*') return vals.reduce((a, b) => a * b, 1);
  if (op === '%') return vals[0] % vals[1];
  throw new Error('unsupported op ' + op);
}
const visH = (h, zoom) => evalExpr(X.HEXAG(['get', 'height']), zoom, { height: h });
const HOME_ZOOM = 15.15;

test('高度封顶不破：600m 塔仍 ≤270m、异常高与 620m 同高、低层纵深不变', () => {
  expect(visH(600, HOME_ZOOM)).toBeLessThanOrEqual(270);
  expect(visH(600, HOME_ZOOM)).toBeGreaterThan(200);
  for (const z of [12.2, 13.8, 14.6, 15.15, 16.5]) {
    expect(visH(10000, z)).toBeCloseTo(visH(620, z), 6);
  }
  expect(visH(26, HOME_ZOOM)).toBeCloseTo(26 * 1.636, 0);
  let prev = -1;
  for (let h = 0; h <= 700; h += 7) {
    const v = visH(h, HOME_ZOOM);
    expect(v).toBeGreaterThanOrEqual(prev);
    prev = v;
  }
  // b3 基底仍全走 HEXAG（v374 落点不回退）
  const bases = SRC.match(
    /'fill-extrusion-base': HEXAG\(\['coalesce', \['get', 'min_height'\], 0\]\)/g) || [];
  expect(bases.length).toBe(15);
});

test('屋顶盖抬升四档且同走压缩：坐屋顶、超高层不冲天', () => {
  const roof = (h, id) => evalExpr(X.roofHeightExpr(), HOME_ZOOM, { height: h, id });
  const lifts = [0, 1, 2, 3].map(id => roof(30, id) - visH(30, HOME_ZOOM));
  // 真实抬升 2.2/3.1/2.6/3.8m × zoom15.15 系数≈1.636，四档互不相同
  expect(new Set(lifts.map(v => v.toFixed(2))).size).toBe(4);
  for (const v of lifts) { expect(v).toBeGreaterThan(3); expect(v).toBeLessThan(7); }
  for (const h of [26, 55, 110, 200, 530, 600]) {
    expect(roof(h, 3)).toBeGreaterThan(visH(h, HOME_ZOOM)); // 盖在楼顶之上
    expect(roof(h, 3) - visH(h, HOME_ZOOM)).toBeLessThan(7); // 压缩后增量收小
  }
  expect(roof(600, 3)).toBeLessThanOrEqual(275); // 塔顶盖不破封顶量级
  expect(SRC).toContain("'fill-extrusion-height': roofHeightExpr()");
  expect(SRC).toContain("'fill-extrusion-base': HEXAG(['get', 'height'])");
});

test('屋顶盖按用途分色、树色五档：表达式分支齐全且昼夜可调', () => {
  const roofTone = (kd, id, dk) => evalExpr(X.roofToneExpr(dk), HOME_ZOOM,
    { kind_detail: kd, id });
  const tones = ['residential', 'commercial', 'office', 'hotel', null]
    .map(kd => roofTone(kd, 0, 0));
  expect(new Set(tones).size).toBe(5); // 五类用途色互不相同
  expect(roofTone('office', 0, 1)).not.toBe(roofTone('office', 0, 0)); // 入夜转深
  const treeTones = [0, 1, 2, 3, 4].map(s => evalExpr(X.treeToneExpr(0), HOME_ZOOM, { s }));
  expect(new Set(treeTones).size).toBe(5);
  expect(evalExpr(X.treeToneExpr(1), HOME_ZOOM, { s: 0 })).not.toBe(treeTones[0]);
});

test('五树种树冠规格：冠幅/冠高分档、冠顶恒在 20m 图层封顶内', () => {
  expect(X.CANOPY_SPECIES.length).toBe(5);
  const specs = [0, 1, 2, 3, 4].map(s => X.canopySpec(s));
  expect(new Set(specs.map(sp => sp.r + '/' + sp.h)).size).toBe(5);
  for (const sp of specs) {
    expect(sp.r).toBeGreaterThanOrEqual(7);
    expect(sp.r).toBeLessThanOrEqual(12);
    expect(sp.h + 1.8).toBeLessThanOrEqual(20); // +生成抖动仍 ≤ 图层封顶
    expect(sp.h).toBeGreaterThanOrEqual(10);
  }
  expect(X.canopySpec(7)).toEqual(X.canopySpec(2)); // 越界回绕不崩
  expect(SRC).toContain("properties: { s: hashN(salt, 'tree') % 5 }");
  expect(SRC).toContain("spec = canopySpec(f.properties.s)");
  expect(SRC).toContain("'fill-extrusion-height': ['min', ['get', 'h'], 20]");
  // 树冠数量上限与顶点数不变（性能不退化）
  expect(SRC).toContain('feats.length <= 820 ? feats');
  expect(SRC).toContain('for (let i = 0; i < 6; i++)');
});

test('立面纵深加密落点：各类型图案关键笔触齐全', () => {
  for (const token of [
    '窗框凹影', '防盗网竖杆', '竖向排水管', '窗台绿植', // 城中村
    '阳台板', '玻璃栏板', '阳台花槽绿植', '半幅窗帘', // 住宅
    '分段招牌板', '条纹雨棚', '骑楼柱', '店内暖光货架', // 商业街
    '石材竖向分缝', '窗框进深', // 酒店
    '层间带（spandrel）', '百叶半落', // 幕墙
    '夜间仍读得出楼层板',
  ]) expect(SRC).toContain(token);
  // 图案仍全不透明底（乘法叠加不黑楼）且同尺寸同数量
  expect((SRC.match(/addImage\(/g) || []).length).toBe(17);
  expect(SRC).toContain('c.width = 128; c.height = 128');
  for (const pat of ['facade-village', 'facade-resi', 'facade-comm',
    'facade-hotel', 'facade-office', 'winpatNight']) {
    expect(SRC).toContain("'" + pat + "'");
  }
});

test('裙楼双线读骑楼 + 招牌分段：既有层 paint 升级、无新层', () => {
  expect(SRC).toContain("'line-gap-width': ['interpolate', ['linear'], ['zoom'], 13.8, 1.6, 15, 3.2, 16.5, 5]");
  expect(SRC).toContain("set('b3-podium', 'line-gap-width'");
  expect(SRC).toContain("'line-dasharray': [2.8, 1.1]"); // b3-sign 分段招牌
  // 图层/数据源数量与 v3.74 基线一致（addLayer 37 / addSource 28），
  // 瓦片协议引用不变——不新增瓦片请求
  expect((SRC.match(/addLayer\(/g) || []).length).toBe(37);
  expect((SRC.match(/addSource\(/g) || []).length).toBe(28);
  expect((SRC.match(/pmtiles:\/\//g) || []).length).toBe(2);
});

test('纯视觉不落键：新助手不读不写经营状态', () => {
  const start = SRC.indexOf('// v3.75 普通建筑纵深再进一档');
  const end = SRC.indexOf('const PAL_NIGHT =');
  expect(start).toBeGreaterThan(0);
  const block = SRC.slice(start, end);
  for (const bad of ['GAME', 'SIM', 'localStorage', 'fetch(', 'state.',
    'setItem', 'DynCity', 'stores']) {
    expect(block).not.toContain(bad);
  }
  // 树冠生成只落 s/h 两个视觉属性（既有口径）
  expect(SRC).toContain('properties: { s: f.properties.s, h: spec.h');
});
