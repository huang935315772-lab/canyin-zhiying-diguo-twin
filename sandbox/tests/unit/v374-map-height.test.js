/* twin v3.74 · 地图建筑巨柱修复（cityreal.js 高度表达式）：
 * 成因：旧式 min(h,360)×夸张系数在默认视角（广州 zoom15.15/pitch65，
 * 系数≈1.64）把广州塔 600m / 东塔 530m 的 building_part 分段顶到
 * ≈589m 视觉高成冲天灰柱；且各 b3 层基底用原始 min_height（583.5/454
 * 等，未封顶未夸张），与楼顶不在同一尺度，分段柱体错位拉长。
 * 修复：分段压缩 HEXC（55m 以下原样、55–140m 计 45%、140–620m 计
 * 14%、620m 硬封顶），楼顶/基底/塔冠/屋顶盖同走 HEXAG；skyline/
 * 桥梁/blockmass/树冠表达式再封顶。纯视觉，不改经营数值。
 * 本测从 cityreal.js 源码抽出表达式定义真求值断言，不复制公式。 */
import { test, expect } from 'vitest';
import { createContext, runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const CITYREAL_SRC = fs.readFileSync(
  path.join(SB, '..', '..', 'twin-repo', 'cityreal.js'), 'utf8');

/* 抽出 HEXC..BRH 定义块在 vm 里求值，拿到与线上完全相同的表达式生成器 */
function loadExprs() {
  const start = CITYREAL_SRC.indexOf('const HEXC =');
  const endMarker = "const BRH =";
  const endLine = CITYREAL_SRC.indexOf('\n', CITYREAL_SRC.indexOf(endMarker));
  expect(start).toBeGreaterThan(0);
  expect(endLine).toBeGreaterThan(start);
  const block = CITYREAL_SRC.slice(start, endLine);
  const ctx = createContext({});
  runInContext(block + '\n;globalThis.__x = { HEXC, HEXAG, HEXAGP, SKYH, BRH, heightVisualNum };', ctx);
  return ctx.__x;
}
const X = loadExprs();

/* MapLibre 表达式子集求值：interpolate(linear)/min/max/+/-/* /get/coalesce */
function evalExpr(e, zoom, props) {
  if (typeof e === 'number') return e;
  const op = e[0];
  if (op === 'get') return props[e[1]] ?? null;
  if (op === 'coalesce') {
    for (let i = 1; i < e.length; i++) {
      const v = evalExpr(e[i], zoom, props);
      if (v != null) return v;
    }
    return null;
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
  throw new Error('unsupported op ' + op);
}
const visH = (h, zoom) => evalExpr(X.HEXAG(['get', 'height']), zoom, { height: h });
const HOME_ZOOM = 15.15; // 广州回家视角

test('默认视角超高层不再冲天：600m 塔视觉高 ≤270m（旧式 ≈589m）', () => {
  expect(visH(600, HOME_ZOOM)).toBeLessThanOrEqual(270);
  expect(visH(600, HOME_ZOOM)).toBeGreaterThan(200); // 仍是全城最高，不压没
  expect(visH(530, HOME_ZOOM)).toBeLessThanOrEqual(255);
  expect(visH(440, HOME_ZOOM)).toBeLessThanOrEqual(235);
  expect(visH(600, HOME_ZOOM)).toBeLessThan(360 * 1.64 * 0.5); // 不到旧式一半
});

test('低层纵深不变：55m 以下与旧式同系数', () => {
  // zoom15.15 系数 = 1.85 + (1.5-1.85)*(15.15-14.6)/0.9 ≈ 1.636
  expect(visH(26, HOME_ZOOM)).toBeCloseTo(26 * 1.636, 0);
  expect(visH(55, HOME_ZOOM)).toBeCloseTo(55 * 1.636, 0);
  expect(visH(30, 13.8)).toBeCloseTo(30 * 2.15, 5);
});

test('中高层压缩但保序：110m 仍明显高于低层、低于超高层', () => {
  expect(visH(110, HOME_ZOOM)).toBeGreaterThan(visH(55, HOME_ZOOM) * 1.3);
  expect(visH(110, HOME_ZOOM)).toBeLessThan(150);
  expect(visH(200, HOME_ZOOM)).toBeGreaterThan(visH(110, HOME_ZOOM));
  expect(visH(200, HOME_ZOOM)).toBeLessThan(185);
});

test('全缩放段硬封顶：异常高度（10000m）与 620m 同高，各 zoom 有上限', () => {
  for (const z of [12.2, 13, 13.8, 14.6, 15.15, 15.5, 16.5]) {
    expect(visH(10000, z)).toBeCloseTo(visH(620, z), 6);
  }
  expect(visH(10000, 12.2)).toBeLessThanOrEqual(550); // 最远段系数 3.4
  expect(visH(10000, 14.6)).toBeLessThanOrEqual(300);
  expect(visH(10000, HOME_ZOOM)).toBeLessThanOrEqual(275);
  expect(visH(-50, HOME_ZOOM)).toBe(0); // 负高度不倒挤
});

test('高度单调不减：0–700m 逐段不回落（分段建筑不倒挂）', () => {
  let prev = -1;
  for (let h = 0; h <= 700; h += 7) {
    const v = visH(h, HOME_ZOOM);
    expect(v).toBeGreaterThanOrEqual(prev);
    prev = v;
  }
});

test('building_part 基底与楼顶同尺度：塔尖分段不再错位拉长', () => {
  const base = mh => evalExpr(X.HEXAG(['coalesce', ['get', 'min_height'], 0]),
    HOME_ZOOM, { min_height: mh });
  // 广州塔顶段 height600/min_height583.5：旧式基底 583.5 vs 楼顶 589，
  // 中段 height600/min_height454 旧式拉出 135m 悬空柱；新式厚度都收小
  expect(visH(600, HOME_ZOOM) - base(583.5)).toBeLessThanOrEqual(5);
  expect(visH(600, HOME_ZOOM) - base(454)).toBeLessThanOrEqual(40);
  expect(base(583.5)).toBeLessThanOrEqual(visH(600, HOME_ZOOM));
  // 普通分段 height200/min_height150：厚度按压缩后差值，不放大
  expect(visH(200, HOME_ZOOM) - base(150)).toBeLessThan(20);
  expect(base(null)).toBe(0);
});

test('塔冠与楼体同一变换：HEXAGP 与 HEXAG 等值（冠坐屋顶不悬空）', () => {
  for (const v of [60, 110, 200, 530, 602.2]) {
    const crown = evalExpr(X.HEXAGP('top'), HOME_ZOOM, { top: v });
    expect(crown).toBeCloseTo(visH(v, HOME_ZOOM), 6);
  }
});

test('skyline/桥梁表达式封顶：异常 h/top 不放大', () => {
  expect(evalExpr(X.SKYH, 11.8, { h: 10000 })).toBeCloseTo(110 * 1.9, 6);
  expect(evalExpr(X.SKYH, 14.6, { h: 105 })).toBeCloseTo(105 * 1.35, 6);
  expect(evalExpr(X.BRH('top'), 12.3, { top: 10000 })).toBeCloseTo(90 * 1.55, 6);
  expect(evalExpr(X.BRH('top'), 15.5, { top: 72 })).toBeCloseTo(72 * 1.05, 6);
});

test('源码落点：b3 基底全走 HEXAG、无原始 min_height 基底残留', () => {
  expect(CITYREAL_SRC).not.toContain(
    "'fill-extrusion-base': ['coalesce', ['get', 'min_height'], 0]");
  const bases = CITYREAL_SRC.match(
    /'fill-extrusion-base': HEXAG\(\['coalesce', \['get', 'min_height'\], 0\]\)/g) || [];
  expect(bases.length).toBe(15); // base/base-hi/resi×3/hotel/comm×3/office×3/landmark 等
  expect(CITYREAL_SRC).toContain("'fill-extrusion-height': ['min', ['get', 'h'], 90]"); // blockmass
  expect(CITYREAL_SRC).toContain("'fill-extrusion-height': ['min', ['get', 'h'], 20]"); // tree-canopy
  expect(CITYREAL_SRC).not.toContain("['min', h, 360]"); // 旧封顶式已除
  expect(CITYREAL_SRC).not.toContain("['min', ['get', p], 380]");
});

test('数值版 heightVisualNum 与表达式同口径（地标模型共用压缩）', () => {
  for (const z of [12.2, 13.8, 14.6, 15.15, 16.5]) {
    for (const h of [26, 55, 110, 200, 439, 530, 600]) {
      expect(X.heightVisualNum(h, z)).toBeCloseTo(visH(h, z), 6);
    }
  }
  // 东塔模型 530m：scaleY = 242/530 ≈ 0.46，不再按真实高×1.15 冲天
  expect(X.heightVisualNum(530, HOME_ZOOM) / 530).toBeLessThan(0.5);
  expect(X.heightVisualNum(530, HOME_ZOOM) / 530).toBeGreaterThan(0.4);
  expect(CITYREAL_SRC).toContain('landmarkScaleY(h, zoom)');
  expect(CITYREAL_SRC).toContain('heightVisual(h, zoom)');
});

test('开局按立体开关落层（v3.80 反转 v3.74 自动打开）：setup 收尾 apply3D(true)', () => {
  // v3.80 用户定地图渲染默认去掉：立体建筑默认关，setup 收尾按开关
  // 当前状态落层（默认关压住挤出层），不再开局自动打开
  expect(CITYREAL_SRC).toContain('if (setupDone) apply3D(true);');
  expect(CITYREAL_SRC).not.toContain('if (setupDone && layers.d3) apply3D();');
  expect(CITYREAL_SRC).toContain('d3: false');
});
