/* v2.99 3D 装修昼夜灯光氛围深测（建模组+美术组）：清晨/午市/
 * 黄昏/夜宵四档只换店堂光影与坐客排队的人气样子，默认午市与
 * 现状逐项一致；坏参数清洗回午市或钳进合理范围；切换不改座位/
 * 动线/来客系数/造价、不扣钱、不进存档，旧档零变化。 */
import { test, expect } from 'vitest';
import { createContext, runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as THREE from 'three';
import { createGame, ev, put } from './harness.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const SO_SRC = fs.readFileSync(path.join(SB, 'storeops', 'storeops.js'), 'utf8');
const DECOR_SRC = fs.readFileSync(path.join(SB, 'storeops', 'decor3d.js'), 'utf8');
const MODELS_SRC = fs.readFileSync(path.join(SB, 'storeops', 'decor3d-models.js'), 'utf8');

function newGame() {
  const g = createGame();
  runInContext(SO_SRC, g, { filename: 'storeops.js' });
  runInContext(DECOR_SRC, g, { filename: 'decor3d.js' });
  ev(g, `GAME.state.stores.list = [
    { id: 1, name: '行无疆·广州1店', city: '广州', area: 180, seats: 48,
      status: '营业中', rating: 4.5, revenue: 5800 },
  ];`);
  return g;
}
const json = (g, code) => JSON.parse(ev(g, `JSON.stringify(${code})`));
const moodOf = (g, input) => { put(g, '__moodIn', input); return json(g, 'decor3dMoodOf(__moodIn)'); };

const NUM_FIELDS = ['exposure', 'envIntensity', 'hemiIntensity', 'sunIntensity',
  'fillIntensity', 'warmIntensity', 'pendantIntensity', 'vignette',
  'neonBoost', 'bulbBoost', 'glowBoost', 'glassMix', 'sitRatio'];
const COLOR_FIELDS = ['hemiSky', 'hemiGround', 'sunColor', 'fillColor',
  'warmColor', 'pendantColor', 'bg', 'stageTop', 'stageBottom', 'glassTint'];

test('四档参数表完整且互不相同：清晨/午市/黄昏/夜宵各有自己的光', () => {
  const g = newGame();
  const moods = json(g, 'DECOR3D_MOODS');
  expect(moods.map(m => m.id)).toEqual(['morning', 'lunch', 'dusk', 'night']);
  expect(moods.map(m => m.name)).toEqual(['清晨', '午市', '黄昏', '夜宵']);
  for (const m of moods) {
    expect(m.desc.length).toBeGreaterThan(8);
    for (const k of NUM_FIELDS) {
      expect(Number.isFinite(m[k]), `${m.id}.${k}`).toBe(true);
      expect(m[k], `${m.id}.${k}`).toBeGreaterThanOrEqual(0);
    }
    for (const k of COLOR_FIELDS) {
      expect(Number.isInteger(m[k]), `${m.id}.${k}`).toBe(true);
      expect(m[k]).toBeGreaterThanOrEqual(0);
      expect(m[k]).toBeLessThanOrEqual(0xffffff);
    }
    expect(m.sunPos).toHaveLength(3);
    expect(m.sunPos.every(Number.isFinite)).toBe(true);
    expect(m.vignette).toBeLessThanOrEqual(0.85);
    expect(Number.isInteger(m.queue)).toBe(true);
  }
  // 任意两档在关键光影上都不一样，不是换个名字
  for (let i = 0; i < moods.length; i++) {
    for (let j = i + 1; j < moods.length; j++) {
      const a = moods[i], b = moods[j];
      const differs = ['sunIntensity', 'sunColor', 'bg', 'neonBoost', 'vignette',
        'warmIntensity', 'hemiIntensity'].some(k => a[k] !== b[k])
        && JSON.stringify(a.sunPos) !== JSON.stringify(b.sunPos);
      expect(differs, `${a.id} vs ${b.id}`).toBe(true);
    }
  }
  const byId = Object.fromEntries(moods.map(m => [m.id, m]));
  // 夜宵招牌最亮、暗角最重、吊灯最暖；清晨主光最斜（位置最低）
  expect(byId.night.neonBoost).toBeGreaterThan(byId.dusk.neonBoost);
  expect(byId.dusk.neonBoost).toBeGreaterThan(byId.lunch.neonBoost);
  expect(byId.lunch.neonBoost).toBeGreaterThan(byId.morning.neonBoost);
  expect(byId.night.vignette).toBeGreaterThan(byId.dusk.vignette);
  expect(byId.night.pendantIntensity).toBeGreaterThan(byId.lunch.pendantIntensity);
  expect(byId.morning.sunPos[1]).toBeLessThan(byId.lunch.sunPos[1]);
  expect(byId.night.sunIntensity).toBeLessThan(byId.morning.sunIntensity);
});

test('默认午市与现状逐项一致：进来零变化', () => {
  const g = newGame();
  expect(ev(g, 'DECOR3D_DEFAULT_MOOD')).toBe('lunch');
  const art = json(g, 'DECOR3D_ART');
  for (const input of [undefined, null, 'lunch']) {
    const m = moodOf(g, input);
    expect(m.id).toBe('lunch');
    expect(m.exposure).toBe(art.exposure);
    expect(m.envIntensity).toBe(art.envIntensity);
    expect(m.hemiIntensity).toBe(art.hemiIntensity);
    expect(m.sunIntensity).toBe(art.sunIntensity);
    expect(m.warmIntensity).toBe(art.warmIntensity);
    expect(m.pendantIntensity).toBe(art.pendantIntensity);
    // 场景原有写死值：半球光/主光/补光/暖光/吊灯色、主光位置、底色、暗角
    expect(m.hemiSky).toBe(0xfff2dd);
    expect(m.hemiGround).toBe(0x2a4a66);
    expect(m.sunColor).toBe(0xffe3b8);
    expect(m.sunPos).toEqual([10, 16, 7]);
    expect(m.fillColor).toBe(0xbfe3ff);
    expect(m.fillIntensity).toBe(0.5);
    expect(m.warmColor).toBe(0xffc98a);
    expect(m.pendantColor).toBe(0xffbe78);
    expect(m.bg).toBe(0x0d2240);
    expect(m.stageTop).toBe(0x123152);
    expect(m.stageBottom).toBe(0x081426);
    expect(m.vignette).toBe(0.42);
    expect(m.neonBoost).toBe(1);
    expect(m.bulbBoost).toBe(1);
    expect(m.glowBoost).toBe(1);
    expect(m.glassMix).toBe(0);
    expect(m.sitRatio).toBe(1);
    expect(m.queue).toBe(1);
    expect(m.door).toBe(1);
  }
  // 人物样子：不给时段与给午市一模一样
  const items = json(g, 'decor3dDefaultLayout(GAME.state.stores.list[0])');
  put(g, '__items', items);
  expect(json(g, 'decor3dPeoplePlan(__items)'))
    .toEqual(json(g, "decor3dPeoplePlan(__items, 'lunch')"));
});

test('坏参数清洗：认不出回午市，超界钳住，坏数回原值，不污染参数表', () => {
  const g = newGame();
  for (const bad of [42, true, [], {}, '__proto__', 'constructor', 'LUNCH', '']) {
    expect(moodOf(g, bad).id, JSON.stringify(bad)).toBe('lunch');
  }
  const m = moodOf(g, {
    id: 'night', exposure: 99, vignette: -3, neonBoost: NaN,
    sunIntensity: Infinity, warmIntensity: '亮', bg: -1, sunColor: 1.5,
    hemiSky: 0x1000000, fillColor: 'red', glassTint: 0x123456,
    sunPos: [999, -50, 'x'], queue: 99, door: 5, sitRatio: 9, evil: 1,
  });
  expect(m.id).toBe('night');
  expect(m.exposure).toBe(1.6);
  expect(m.vignette).toBe(0);
  expect(m.neonBoost).toBe(2.4);       // NaN 回夜宵原值
  expect(m.sunIntensity).toBe(0.45);   // Infinity 回原值
  expect(m.warmIntensity).toBe(15);    // 字符串回原值
  expect(m.bg).toBe(0x060f22);
  expect(m.sunColor).toBe(0x9fc4e8);
  expect(m.hemiSky).toBe(0x9db8dd);
  expect(m.fillColor).toBe(0x6f93bb);
  expect(m.glassTint).toBe(0x123456);  // 合法颜色保留
  expect(m.sunPos).toEqual([-7, 14, -4]); // 含坏数的整组回原值
  expect(m.queue).toBe(3);
  expect(m.door).toBe(1);
  expect(m.sitRatio).toBe(1.6);
  expect('evil' in m).toBe(false);
  const clamped = moodOf(g, { id: 'dusk', sunPos: [999, 0, -999], queue: 1.6 });
  expect(clamped.sunPos).toEqual([30, 1, -30]);
  expect(clamped.queue).toBe(2);
  // 返回的是副本：改它不影响参数表与下一次取值
  const copy = moodOf(g, 'night');
  copy.sunPos[0] = 12345;
  copy.neonBoost = 0;
  expect(moodOf(g, 'night').sunPos[0]).toBe(-7);
  expect(moodOf(g, 'night').neonBoost).toBe(2.4);
  expect(json(g, 'DECOR3D_MOODS')[3].neonBoost).toBe(2.4);
});

test('切换时段不改经营口径：座位/动线/来客系数/造价/现金/存档全不动', () => {
  const g = newGame();
  ev(g, 'GAME.mut.money.earn(10000000, "v299注资")');
  const items = json(g, 'decor3dDefaultLayout(GAME.state.stores.list[0])');
  put(g, '__items', items);
  const applied = json(g, 'decor3dApply(GAME.state.stores.list[0], __items)');
  expect(applied.ok).toBe(true);
  const cash0 = ev(g, 'GAME.sel.cash()');
  const metrics0 = json(g, 'decor3dMetrics(__items, GAME.state.stores.list[0])');
  const traffic0 = ev(g, 'decor3dTrafficFactor(GAME.state.stores.list[0])');
  const saved0 = json(g, 'GAME.state.stores.list[0].decor3d');

  for (const id of ['morning', 'dusk', 'night', 'lunch', '坏档', null]) {
    put(g, '__id', id);
    ev(g, 'decor3dMoodOf(__id)');
    json(g, 'decor3dPeoplePlan(__items, __id)');
    expect(json(g, 'decor3dMetrics(__items, GAME.state.stores.list[0])')).toEqual(metrics0);
    expect(ev(g, 'decor3dTrafficFactor(GAME.state.stores.list[0])')).toBe(traffic0);
    expect(ev(g, 'GAME.sel.cash()')).toBe(cash0);
    expect(json(g, 'GAME.state.stores.list[0].decor3d')).toEqual(saved0);
  }
  // 时段不进存档：门店装修记录里没有时段字段
  expect(Object.keys(saved0)).not.toContain('mood');
  expect(JSON.stringify(saved0)).not.toContain('night');
  expect(metrics0.seats).toBeGreaterThan(0);
  expect(metrics0.trafficFactor).toBeGreaterThanOrEqual(0.92);
  expect(metrics0.trafficFactor).toBeLessThanOrEqual(1.10);
});

test('人物活动感随时段略调：清晨坐客少、夜宵排队多，人数上限不变', () => {
  const g = newGame();
  const items = json(g, 'decor3dDefaultLayout(GAME.state.stores.list[0])');
  put(g, '__items', items);
  const plan = id => { put(g, '__id', id); return json(g, 'decor3dPeoplePlan(__items, __id)'); };
  const sit = p => p.filter(x => x.role === 'customer' && x.pose === 'sit').length;
  const standCust = p => p.filter(x => x.role === 'customer' && x.pose === 'stand').length;
  const morning = plan('morning'), lunch = plan('lunch');
  const dusk = plan('dusk'), night = plan('night');
  expect(sit(morning)).toBeLessThan(sit(lunch));
  expect(standCust(night)).toBeGreaterThan(standCust(lunch));
  expect(standCust(morning)).toBeLessThanOrEqual(standCust(lunch));
  for (const p of [morning, lunch, dusk, night]) {
    expect(p.length).toBeLessThanOrEqual(15);
    expect(p.filter(x => x.role === 'customer').length).toBeLessThanOrEqual(10);
    // 当班店员封顶 5 位，另有端托盘的一位（现状口径）
    expect(p.filter(x => x.role === 'staff' && x.hold !== 'tray').length)
      .toBeLessThanOrEqual(5);
  }
  // 店员当班样子不随时段变
  const staff = p => p.filter(x => x.role === 'staff');
  expect(staff(night)).toEqual(staff(lunch));
  expect(staff(morning)).toEqual(staff(lunch));
});

test('建模记号齐全：招牌/灯泡/光晕/光池/玻璃高光/玻璃原色，午市原样', () => {
  const grad = { addColorStop() {} };
  const sandbox = {
    console, window: {},
    document: {
      createElement: () => ({
        width: 0, height: 0,
        getContext: () => new Proxy({}, {
          get: (t, k) => (k === 'createRadialGradient' ? () => grad : () => {}),
          set: () => true,
        }),
      }),
    },
  };
  createContext(sandbox);
  runInContext(MODELS_SRC, sandbox, { filename: 'decor3d-models.js' });
  const M = sandbox.Decor3DModels;
  const mats = new Set();
  const collect = o => o.traverse(x => {
    if (x.material) (Array.isArray(x.material) ? x.material : [x.material])
      .forEach(m => mats.add(m));
  });
  collect(M.build(THREE, { id: 'neon', w: 2, d: 1 }));
  collect(M.build(THREE, { id: 'pendant', w: 1, d: 1 }));
  collect(M.buildRoom(THREE, { cols: 14, rows: 10 }));
  const tagged = [...mats].filter(m => m.userData && m.userData.d3Glow);
  const kinds = new Set(tagged.map(m => m.userData.d3Glow));
  for (const k of ['neon', 'bulb', 'halo', 'pool', 'streak']) {
    expect(kinds.has(k), k).toBe(true);
  }
  // 记下的原亮度就是材质现在的亮度（午市倍率 1 不动样子）
  for (const m of tagged) {
    const cur = typeof m.emissiveIntensity === 'number' ? m.emissiveIntensity : m.opacity;
    expect(cur).toBeCloseTo(m.userData.d3GlowBase, 6);
  }
  const glass = [...mats].filter(m => m.userData
    && typeof m.userData.d3GlassBase === 'number');
  expect(glass.length).toBeGreaterThan(0);
  for (const m of glass) expect(m.color.getHex()).toBe(m.userData.d3GlassBase);
});

test('界面文案只写店里的事：时段钮与说明无实现词', () => {
  const g = newGame();
  const moods = json(g, 'DECOR3D_MOODS');
  const visible = moods.map(m => m.name + m.desc).join('')
    + '看看店里这时候的样子只是看看这时候的样子，摆法和价钱都不动。';
  for (const banned of ['引擎', '模型', '状态机', 'LLM', '口径', '工作台皮肤',
    '参数', '倍率', '材质', '渲染', '存档', '系数']) {
    expect(visible).not.toContain(banned);
  }
  // 切换钮带选中态（高亮 class + aria-pressed），默认午市
  expect(DECOR_SRC).toContain('data-mood');
  expect(DECOR_SRC).toContain('aria-pressed');
  expect(DECOR_SRC).toContain('d3-moodbtn');
  expect(DECOR_SRC).toContain('mood: DECOR3D_DEFAULT_MOOD');
});
