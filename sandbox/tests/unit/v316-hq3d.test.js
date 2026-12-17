/* v3.16 公司总部 3D 质感一档（A 组建模+美术）：工位桌面收窄、
 * 隔板改矮磨砂玻璃、走道铺浅灰毯面留呼吸感；墨绿只压品牌
 * 形象墙与后墙品牌带，沙发椅子前台走暖白原木浅灰；幕墙更
 * 透、后墙玻璃带抬高、隔断降低、楼群三层错落；日光收柔、
 * 阴影更软。纯视觉：开局造价工位动线预算逐项不变，人数
 * 封顶不变，清晰度封顶只降不升，关掉整层释放。 */
import { test, expect } from 'vitest';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createGame, ev } from './harness.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const DECOR_SRC = fs.readFileSync(path.join(SB, 'storeops', 'decor3d.js'), 'utf8');
const HQ_SRC = DECOR_SRC.slice(DECOR_SRC.indexOf('公司总部 3D 自由装修'));

function newGame() {
  const g = createGame();
  runInContext(fs.readFileSync(path.join(SB, 'storeops', 'storeops.js'), 'utf8'), g,
    { filename: 'storeops.js' });
  runInContext(DECOR_SRC, g, { filename: 'decor3d.js' });
  return g;
}

test('开局逐项不变：造价工位动线预算舒适都和上一档一样', () => {
  const g = newGame();
  const m = ev(g, 'hqDecorMetrics(hqDecorDefaultLayout())');
  expect(m.cost).toBe(1214000);
  expect(m.seats).toBe(219);
  expect(m.staffNeed).toBe(219);
  expect(m.meetCap).toBe(60);
  expect(m.flow).toBe(94);
  expect(m.comfort).toBe(4.66);
  expect(m.budgetLimit).toBe(1310000);
  expect(m.area).toBe(1428);
  expect(ev(g, 'hqDecorDefaultLayout().length')).toBe(110);
  expect(ev(g, 'hqDecorValidate(hqDecorDefaultLayout()).ok')).toBe(true);
  const cash = ev(g, 'GAME.sel.cash()');
  expect(ev(g, 'GAME.state.hqDecor')).toBeUndefined();
  const r = ev(g, 'hqDecorApply(hqDecorDefaultLayout())');
  expect(r.ok).toBe(true);
  expect(r.charged).toBe(0);
  expect(ev(g, 'GAME.sel.cash()')).toBe(cash);
  expect(ev(g, 'hqDecorFactor()')).toBe(1);
});

test('工位留呼吸感：桌面收窄、隔板矮而透、走道有毯面', () => {
  const g = newGame();
  const v = ev(g, '_hqVisual');
  expect(v.deskW).toBeLessThan(1.82);
  expect(v.desk2W).toBeLessThan(0.92);
  expect(v.deskDepth).toBeLessThan(0.88);
  expect(v.dividerH).toBeLessThan(0.27);
  expect(v.meetW).toBeLessThan(3.7);
  expect(v.meetDepth).toBeLessThan(1.7);
  /* 桌面仍够两个人面对面坐，收窄不是缩水 */
  expect(v.deskW).toBeGreaterThan(1.4);
  expect(v.deskDepth).toBeGreaterThan(0.6);
  for (const mark of ['P.frost', '工区走道毯', 'runnerM',
    '桌面收窄、隔板改矮磨砂玻璃']) {
    expect(HQ_SRC).toContain(mark);
  }
});

test('去绿：墨绿只剩品牌墙与后墙品牌带两处', () => {
  expect((HQ_SRC.match(/P\.greenDeep/g) || []).length).toBe(2);
  expect(HQ_SRC).not.toContain('P.green,');
  expect(HQ_SRC).not.toContain('P.greenSoft');
  expect(HQ_SRC).not.toContain('0x22785a');
  expect(HQ_SRC).not.toContain('0x3cb179');
  for (const mark of ['fabricSofa', 'P.leather', 'P.fabricGrey',
    '墨绿只压在', '整层唯一的整面绿']) {
    expect(HQ_SRC).toContain(mark);
  }
  /* 品牌样子还在：形象墙与品牌带仍是墨绿底黄铜字 */
  expect(HQ_SRC).toContain("'#155c3d', '#f2d492'");
});

test('通透与柔光：幕墙隔断更透、日光收柔、阴影更软', () => {
  const g = newGame();
  const v = ev(g, '_hqVisual');
  expect(v.glassOpacity).toBeLessThan(0.15);
  expect(v.partitionOpacity).toBeLessThan(0.3);
  expect(v.sheenOpacity).toBeLessThan(0.13);
  expect(v.partitionH).toBeLessThan(2.3);
  expect(v.backWallH).toBeLessThan(2.15);
  expect(v.sun).toBeLessThan(2.35);
  expect(v.exposure).toBeLessThan(1.22);
  expect(v.shadowRadius).toBeGreaterThan(4);
  expect(v.hemi).toBeGreaterThan(1.18);
  for (const mark of ['后墙实墙只到腰高', '三层楼群',
    '屋顶水箱与天线', '斜射在玻璃上的天光反光带',
    '_hqSkyTexture', '_hqStreetTexture', '_hqFloorTexture']) {
    expect(HQ_SRC).toContain(mark);
  }
  expect(HQ_SRC).not.toMatch(/hq-3d-standard|reference\//);
});

test('性能只降不升：清晰度封顶下调、楼群与叶团减量', () => {
  const g = newGame();
  expect(ev(g, '_hqVisual.pixelCap')).toBeLessThanOrEqual(1.5);
  expect(HQ_SRC).toContain('只降不升');
  expect(HQ_SRC).toContain('pixelNow');
  /* 远中近三层楼群各减一两栋，抵走道毯面的几片面 */
  expect(HQ_SRC).toContain('for (ti = 0; ti < 9; ti++)');
  expect(HQ_SRC).toContain('for (ti = 0; ti < 8; ti++)');
  expect(HQ_SRC).toContain('for (ti = 0; ti < 6; ti++)');
  expect(HQ_SRC).toContain('for (i = 0; i < 12; i++)');
  expect(HQ_SRC).toContain('Math.floor(w / 0.34)');
  /* 关闭释放整层：帧、表、观察器、画布都收掉 */
  for (const mark of ['cancelAnimationFrame', 'clearTimeout',
    'ro.disconnect', 'disposeObj(room)', 'forceContextLoss',
    'sun.shadow.map.dispose']) {
    expect(HQ_SRC).toContain(mark);
  }
});

test('人物密度与走动自然：封顶不变、步速收窄、路线不穿家具', () => {
  const g = newGame();
  const plan = ev(g, 'hqDecorPlanOf()');
  const items = ev(g, 'hqDecorDefaultLayout()');
  const occ = new Set();
  const foot = { hqDesk4: [2, 1], hqDesk2: [1, 1], hqBossDesk: [3, 2] };
  for (const it of items) {
    const c = ev(g, `HQDECOR_CATALOG.find(x=>x.id==='${it.id}')`);
    const rot = ((it.rot || 0) % 360 + 360) % 360;
    const w = (rot === 90 || rot === 270) ? c.d : c.w;
    const d = (rot === 90 || rot === 270) ? c.w : c.d;
    for (let dz = 0; dz < d; dz++) for (let dx = 0; dx < w; dx++) {
      occ.add((it.x + dx) + ',' + (it.z + dz));
    }
  }
  expect(foot.hqDesk4).toEqual([2, 1]);
  for (const shift of ['arrive', 'meeting', 'lunch', 'focus', 'training', 'evening']) {
    const people = ev(g,
      `hqDecorPeoplePlan(hqDecorDefaultLayout(), hqDecorPlanOf(), '${shift}')`);
    expect(people.length).toBeLessThanOrEqual(44);
    expect(people.length).toBeGreaterThan(20);
    const walkers = people.filter(p => p.route);
    expect(walkers.length).toBeGreaterThanOrEqual(3);
    for (const w of walkers) {
      expect(w.speed).toBeGreaterThanOrEqual(0.78);
      expect(w.speed).toBeLessThanOrEqual(0.94);
      for (const cell of w.route) {
        const cx = Math.round(cell.x + plan.cols / 2 - 0.5);
        const cz = Math.round(cell.z + plan.rows / 2 - 0.5);
        expect(cx).toBeGreaterThanOrEqual(0);
        expect(cx).toBeLessThan(plan.cols);
        expect(cz).toBeGreaterThanOrEqual(0);
        expect(cz).toBeLessThan(plan.rows);
        expect(occ.has(cx + ',' + cz)).toBe(false);
      }
    }
    const again = ev(g,
      `hqDecorPeoplePlan(hqDecorDefaultLayout(), hqDecorPlanOf(), '${shift}')`);
    expect(JSON.stringify(again)).toBe(JSON.stringify(people));
  }
  expect(HQ_SRC).toContain('转弯慢慢带过去');
  expect(ev(g, 'GAME.state.hqDecor')).toBeUndefined();
});

test('界面文案只写总部里的事', () => {
  const g = newGame();
  const words = ev(g, 'hqDecorPlanOf().zones.map(z=>z.name+z.desc).join(" ")') +
    ev(g, 'HQDECOR_CATALOG.map(c=>c.name+c.desc).join(" ")');
  expect(words).not.toMatch(/状态机|决策引擎|模型口径|工作台皮肤|渲染引擎|寻路算法|第\d+天/);
  expect(words).toContain('指挥大屏区');
});
