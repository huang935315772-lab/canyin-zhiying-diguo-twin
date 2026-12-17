/* v2.98 3D 装修深化深测（建模组+界面组）：摆法模板一并记下
 * 保存那一刻的墙面地面风格，套用时摆法与墙面地面一起换到
 * 预览、模板卡显示风格名字与材质小样；真正应用时家具与风格
 * 造价合并按差额真扣现金，超预算/现金不足整笔拒绝零副作用；
 * 没记风格的旧模板按开局样子套用、风格造价为 0 不扰动，默认
 * 风格模板不另存字段；模板上限 12 套、撤销重做、各店独立、
 * 舒适度进来客系数封顶 0.92–1.10 口径不变；存档 format 仍为
 * 1，假风格键/原型键/超长字段清洗干净。 */
import { test, expect } from 'vitest';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createGame, ev, put } from './harness.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const SO_SRC = fs.readFileSync(path.join(SB, 'storeops', 'storeops.js'), 'utf8');
const DECOR_SRC = fs.readFileSync(path.join(SB, 'storeops', 'decor3d.js'), 'utf8');
const SAVE_SRC = fs.readFileSync(path.join(SB, 'save.js'), 'utf8')
  .split('/* v2.5：以下启动尾行')[0];

function newGame() {
  const g = createGame();
  runInContext(SO_SRC, g, { filename: 'storeops.js' });
  runInContext(DECOR_SRC, g, { filename: 'decor3d.js' });
  ev(g, `GAME.state.stores.list = [
    { id: 1, name: '行无疆·广州1店', city: '广州', area: 180, seats: 48,
      status: '营业中', rating: 4.5, revenue: 5800 },
    { id: 2, name: '行无疆·深圳1店', city: '深圳', area: 140, seats: 40,
      status: '营业中', rating: 4.4, revenue: 4600 },
  ];`);
  return g;
}
const defaultItems = g => ev(g, 'decor3dDefaultLayout(GAME.state.stores.list[0])');
const cash = g => ev(g, 'GAME.sel.cash()');
const json = (g, code) => JSON.parse(ev(g, `JSON.stringify(${code})`));
const templates = g => json(g, 'GAME.state.decorTemplates || null');
const savedDecor = (g, idx = 0) => json(g, `GAME.state.stores.list[${idx}].decor3d || null`);
const saveTpl = (g, name, items, style) => {
  put(g, '__items', items); put(g, '__style', style); put(g, '__name', name);
  return ev(g, 'decor3dSaveTemplate(__name, __items, __style)');
};
const applyTpl = (g, tpl, idx = 0) => {
  put(g, '__tpl', tpl);
  return ev(g, `decor3dApplyTemplate(GAME.state.stores.list[${idx}], __tpl)`);
};
const PREMIUM = { wall: 'greenPanel', floor: 'checkerTile' };
const PREMIUM_COST = 12800 + 15800;

test('保存带风格：模板记下墙面地面，套到另一家店同副样子、各店独立', () => {
  const g = newGame();
  ev(g, 'GAME.mut.money.earn(10000000, "v298注资")');
  const items = defaultItems(g);
  const r = saveTpl(g, '  墨绿拼砖店  ', items, PREMIUM);
  expect(r.ok).toBe(true);
  expect(r.name).toBe('墨绿拼砖店');
  expect(r.style).toEqual(PREMIUM);
  const tpls = templates(g);
  expect(tpls).toHaveLength(1);
  expect(tpls[0].style).toEqual(PREMIUM);
  expect(Object.keys(tpls[0]).sort()).toEqual(['items', 'name', 'savedDay', 'style']);
  // 存完改源摆法/源风格，模板里记下的不动
  items[0].x = 13;
  PREMIUM.wall = 'woodSlat';
  expect(templates(g)[0].items[0].x).not.toBe(13);
  expect(templates(g)[0].style.wall).toBe('greenPanel');
  PREMIUM.wall = 'greenPanel';
  // 清洗往返风格还在，认风格走同一出口
  ev(g, '_d3Templates()');
  expect(templates(g)[0].style).toEqual(PREMIUM);
  put(g, '__tpl', templates(g)[0]);
  expect(ev(g, 'decor3dTemplateStyle(__tpl)')).toEqual(PREMIUM);

  // 套用到深圳店：家具 + 风格造价合并一次真扣，广州店不受影响
  const cash0 = cash(g);
  const applied = applyTpl(g, templates(g)[0], 1);
  expect(applied.ok).toBe(true);
  expect(applied.charged).toBe(118800 + PREMIUM_COST);
  expect(cash(g)).toBe(cash0 - applied.charged);
  expect(applied.metrics.furnitureCost).toBe(118800);
  expect(applied.metrics.styleCost).toBe(PREMIUM_COST);
  expect(savedDecor(g, 1).style).toEqual(PREMIUM);
  expect(savedDecor(g, 0)).toBeNull();
  expect(ev(g, 'decor3dTrafficFactor(GAME.state.stores.list[0])')).toBe(1);
  // 舒适度顺来客系数同一出口，封顶不突破
  const tf = ev(g, 'decor3dTrafficFactor(GAME.state.stores.list[1])');
  expect(Math.abs(tf - applied.metrics.trafficFactor)).toBeLessThanOrEqual(0.0001);
  expect(tf).toBeGreaterThan(1);
  expect(tf).toBeLessThanOrEqual(1.10);
  expect(tf).toBeGreaterThanOrEqual(0.92);
});

test('旧模板兼容与默认零变化：没记风格按开局样子，零增量不扰动', () => {
  const g = newGame();
  ev(g, 'GAME.mut.money.earn(10000000, "v298注资")');
  const items = defaultItems(g);
  put(g, '__items', items);
  ev(g, 'GAME.state.decorTemplates = [{ name: "旧摆法", items: __items, savedDay: 200 }]');
  ev(g, '_d3Templates()');
  const old = templates(g)[0];
  // 清洗后仍不另加风格字段，存档形状与从前一模一样
  expect(Object.keys(old).sort()).toEqual(['items', 'name', 'savedDay']);
  put(g, '__tpl', old);
  expect(ev(g, 'decor3dTemplateStyle(__tpl)'))
    .toEqual({ wall: 'warmPlaster', floor: 'oakFloor' });

  // 套旧模板只收家具钱，风格造价 0，店里不另存风格字段
  const cash0 = cash(g);
  const r = applyTpl(g, old, 0);
  expect(r.ok).toBe(true);
  expect(r.charged).toBe(118800);
  expect(r.metrics.styleCost).toBe(0);
  expect(r.metrics.comfort).toBe(4.68);
  expect(cash(g)).toBe(cash0 - 118800);
  expect(Object.keys(savedDecor(g)).sort())
    .toEqual(['appliedCost', 'appliedDay', 'items', 'metrics']);

  // 先换上贵风格，再套旧模板：回到开局样子且零增量、不退不收
  expect(applyTpl(g, { name: '贵', items, style: PREMIUM }, 0).charged).toBe(PREMIUM_COST);
  expect(savedDecor(g).style).toEqual(PREMIUM);
  const cash1 = cash(g);
  const back = applyTpl(g, old, 0);
  expect(back.ok).toBe(true);
  expect(back.charged).toBe(0);
  expect(cash(g)).toBe(cash1);
  expect(savedDecor(g).style).toBeUndefined();

  // 新存的默认风格模板同样不另存字段，套用认开局样子
  const saved = saveTpl(g, '开局样子', items, { wall: 'warmPlaster', floor: 'oakFloor' });
  expect(saved.ok).toBe(true);
  const dft = templates(g).find(t => t.name === '开局样子');
  expect(dft.style).toBeUndefined();
  put(g, '__tpl', dft);
  expect(ev(g, 'decor3dTemplateStyle(__tpl)'))
    .toEqual({ wall: 'warmPlaster', floor: 'oakFloor' });
});

test('差额合并真扣：家具与风格一起算，超预算/现金不足整笔拒绝零副作用', () => {
  const g = newGame();
  ev(g, 'GAME.mut.money.earn(10000000, "v298注资")');
  const items = defaultItems(g);
  // 广州店先按开局样子应用，付过家具钱
  expect(applyTpl(g, { name: '旧', items }, 0).charged).toBe(118800);
  // 同摆法换贵风格模板：只补风格差额
  const cash0 = cash(g);
  const r1 = applyTpl(g, { name: '贵', items, style: PREMIUM }, 0);
  expect(r1.ok).toBe(true);
  expect(r1.charged).toBe(PREMIUM_COST);
  expect(cash(g)).toBe(cash0 - PREMIUM_COST);

  // 家具也加件 + 更贵风格：差额 = 新整店造价 − 已付，合并一笔扣
  const bigger = ev(g, `(() => {
    const base = decor3dDefaultLayout(null);
    for (let z = 0; z < 10; z++) for (let x = 0; x < 14; x++) {
      const trial = base.concat([{ uid: 'extra', id: 'plant', x, z, rot: 0 }]);
      if (decor3dValidate(trial).ok) return trial;
    }
    return base;
  })()`);
  const prevCost = savedDecor(g).appliedCost;
  const cash1 = cash(g);
  const r2 = applyTpl(g, { name: '更大更贵', items: bigger, style: { wall: 'woodSlat', floor: 'greyStone' } }, 0);
  expect(r2.ok).toBe(true);
  expect(r2.metrics.cost).toBe(r2.metrics.furnitureCost + r2.metrics.styleCost);
  expect(r2.charged).toBe(r2.metrics.cost - prevCost);
  expect(r2.charged).toBeGreaterThan(r2.metrics.styleCost - PREMIUM_COST);
  expect(cash(g)).toBe(cash1 - r2.charged);

  // 现金不足补差额：整笔拒绝，钱、店、模板都不动
  const before = savedDecor(g);
  const tplsBefore = templates(g);
  ev(g, 'GAME.state.money.cash = 1000');
  const rCash = applyTpl(g, { name: '更贵', items: bigger, style: { wall: 'brandBrick', floor: 'greyStone' } }, 0);
  // 造价比已付低时本就不收钱；这里先把已付压低模拟要补差额的情形
  if (rCash.ok) {
    ev(g, 'GAME.state.stores.list[0].decor3d.appliedCost = 0');
    const before2 = savedDecor(g);
    const rCash2 = applyTpl(g, { name: '更贵', items: bigger, style: { wall: 'brandBrick', floor: 'greyStone' } }, 0);
    expect(rCash2.ok).toBe(false);
    expect(rCash2.reason).toContain('现金');
    expect(cash(g)).toBe(1000);
    expect(savedDecor(g)).toEqual(before2);
  } else {
    expect(rCash.reason).toContain('现金');
    expect(cash(g)).toBe(1000);
    expect(savedDecor(g)).toEqual(before);
  }
  expect(templates(g)).toEqual(tplsBefore);
  ev(g, 'GAME.mut.money.earn(10000000, "v298再注资")');

  // 小店预算装不下默认摆法 + 最贵风格模板：整笔拒绝零副作用
  ev(g, 'GAME.state.stores.list.push({ id: 3, name: "行无疆·小店", area: 1, status: "营业中" })');
  const cash2 = cash(g);
  const rBudget = applyTpl(g, { name: '最贵', items, style: { wall: 'woodSlat', floor: 'greyStone' } }, 2);
  expect(rBudget.ok).toBe(false);
  expect(rBudget.reason).toContain('预算');
  expect(cash(g)).toBe(cash2);
  expect(savedDecor(g, 2)).toBeNull();
  // 同一家小店套旧模板（开局样子）装得下，只收家具钱
  expect(applyTpl(g, { name: '旧', items }, 2).charged).toBe(118800);

  // 坏模板/认不出的风格存不进去，已存模板不动
  const n0 = (templates(g) || []).length;
  expect(saveTpl(g, '假风格', items, { wall: 'nope', floor: 'oakFloor' }).ok).toBe(false);
  expect(saveTpl(g, '坏摆法', [{ uid: 'x', id: 'nope', x: 0, z: 0, rot: 0 }], PREMIUM).ok).toBe(false);
  expect(applyTpl(g, null, 0).ok).toBe(false);
  expect(applyTpl(g, { name: '没摆法' }, 0).ok).toBe(false);
  expect((templates(g) || []).length).toBe(n0);
});

test('模板上限 12 套不变，存满拒绝且不挤掉旧模板', () => {
  const g = newGame();
  for (let i = 0; i < 12; i++) {
    const r = saveTpl(g, '模板' + i, [], i % 2 ? PREMIUM : null);
    expect(r.ok, '第 ' + i + ' 套').toBe(true);
  }
  expect(templates(g)).toHaveLength(12);
  expect(templates(g)[1].style).toEqual(PREMIUM);
  expect(templates(g)[0].style).toBeUndefined();
  const r13 = saveTpl(g, '第十三套', [], PREMIUM);
  expect(r13.ok).toBe(false);
  expect(r13.reason).toContain('12');
  expect(templates(g)).toHaveLength(12);
  expect(templates(g)[0].name).toBe('模板0');
});

test('坏数据清洗：假风格键/原型键/超长字段/杂字段都洗干净', () => {
  const g = newGame();
  ev(g, 'GAME.mut.money.earn(10000000, "v298注资")');
  const items = defaultItems(g);
  put(g, '__items', items);
  ev(g, `GAME.state.decorTemplates = JSON.parse(JSON.stringify([
    { name: '假墙面真地面', items: __items, savedDay: 1,
      style: { wall: 'nope', floor: 'checkerTile', junk: 'x' } },
    { name: '全假', items: __items, savedDay: 1, style: { wall: '__proto__', floor: 'constructor' } },
    { name: '风格是串', items: __items, savedDay: 1, style: 'greenPanel' },
    { name: '只记墙面', items: __items, savedDay: 1, style: { wall: 'woodSlat' } },
    { name: '明写默认', items: __items, savedDay: 1, style: { wall: 'warmPlaster', floor: 'oakFloor' } },
  ]));`);
  // 原型键与超长字段单独塞（JSON 往返造不出自有 __proto__ 键时用 parse）
  ev(g, `GAME.state.decorTemplates.push(JSON.parse(
    '{"name":"' + '长'.repeat(500) + '","items":' + JSON.stringify(__items) +
    ',"savedDay":999999,"junk":"' + '杂'.repeat(500) + '",' +
    '"__proto__":{"polluted":1},' +
    '"style":{"__proto__":{"polluted":1},"wall":"' + '假'.repeat(500) + '","floor":"darkWood"}}'));`);
  ev(g, '_d3Templates()');
  const tpls = templates(g);
  expect(tpls).toHaveLength(6);
  expect(tpls[0].style).toEqual({ wall: 'warmPlaster', floor: 'checkerTile' });
  expect(tpls[1].style).toBeUndefined();
  expect(tpls[2].style).toBeUndefined();
  expect(tpls[3].style).toEqual({ wall: 'woodSlat', floor: 'oakFloor' });
  expect(tpls[4].style).toBeUndefined();
  expect(tpls[5].name).toHaveLength(24);
  expect(tpls[5].savedDay).toBe(36500);
  expect(tpls[5].style).toEqual({ wall: 'warmPlaster', floor: 'darkWood' });
  for (const t of tpls) {
    expect(Object.keys(t).sort()).toEqual(
      t.style ? ['items', 'name', 'savedDay', 'style'] : ['items', 'name', 'savedDay']);
    if (t.style) expect(Object.keys(t.style).sort()).toEqual(['floor', 'wall']);
  }
  expect({}.polluted).toBeUndefined();
  expect(ev(g, '({}).polluted')).toBeUndefined();

  // 没经清洗直接套假风格模板：认不出的那一面回开局样子，只收认得出的
  const r = applyTpl(g, { name: '假墙面', items, style: { wall: 'nope', floor: 'checkerTile' } }, 0);
  expect(r.ok).toBe(true);
  expect(r.charged).toBe(118800 + 15800);
  expect(savedDecor(g).style).toEqual({ wall: 'warmPlaster', floor: 'checkerTile' });
});

test('存档往返：风格随档走、旧模板不长字段、坏风格写盘前洗净，format 仍为 1', () => {
  const g = createGame();
  runInContext(fs.readFileSync(path.join(SB, 'sim.js'), 'utf8'), g, { filename: 'sim.js' });
  runInContext(fs.readFileSync(path.join(SB, 'twinsave.js'), 'utf8'), g, { filename: 'twinsave.js' });
  runInContext(SAVE_SRC, g, { filename: 'save.js' });
  const payload = JSON.parse(ev(g, 'JSON.stringify(twinSaveBuildPayload())'));
  expect(payload.format).toBe(1);
  payload.game.decorTemplates = [
    { name: '墨绿拼砖', items: [], savedDay: 210, style: { wall: 'greenPanel', floor: 'checkerTile' } },
    { name: '旧模板', items: [], savedDay: 100 },
    { name: '假风格', items: [], style: { wall: 'nope', floor: 'darkWood', junk: 1 }, extra: 'x' },
    JSON.parse('{"name":"' + '长'.repeat(300) + '","items":[],"__proto__":{"polluted":1},' +
      '"style":{"wall":"__proto__","floor":"' + '假'.repeat(300) + '"}}'),
  ];
  put(g, '__p', JSON.stringify(payload));
  expect(ev(g, 'twinSaveRestorePayload(JSON.parse(__p))').ok).toBe(true);
  const tpls = json(g, 'GAME.state.decorTemplates || null');
  expect(tpls).toHaveLength(4);
  expect(tpls[0].style).toEqual(PREMIUM);
  expect(Object.keys(tpls[1]).sort()).toEqual(['items', 'name', 'savedDay']);
  expect(tpls[2].style).toEqual({ wall: 'warmPlaster', floor: 'darkWood' });
  expect(tpls[2].extra).toBeUndefined();
  expect(tpls[3].name).toHaveLength(24);
  expect(tpls[3].style).toBeUndefined();
  expect({}.polluted).toBeUndefined();
  // 恢复后再构建写盘：清洗结果稳定，风格还在，旧模板仍无风格字段
  const again = JSON.parse(ev(g, 'JSON.stringify(twinSaveBuildPayload())'));
  expect(again.format).toBe(1);
  expect(again.game.decorTemplates).toEqual(tpls);
  // 活状态被写坏时构建侧同洗，毒档不自续
  ev(g, `GAME.state.decorTemplates = [
    { name: '毒', items: [], style: { wall: 'nope', floor: 'nope' }, junk: 'x' }];`);
  const built = JSON.parse(ev(g, 'JSON.stringify(twinSaveBuildPayload())'));
  expect(built.game.decorTemplates).toEqual([{ name: '毒', items: [] }]);
});

test('界面接线：模板卡小样与风格名、套用换预览、保存带风格、撤销退风格', () => {
  for (const needle of [
    'd3-tplsw', 'd3-tplmeta', 'decor3dTemplateStyle(t)',
    'wall.swatch', 'floor.swatch', '墙面地面不另收费',
    'S.style = decor3dTemplateStyle(t)', 'sceneApi.setStyle(S.style)',
    'decor3dSaveTemplate(name, S.items, S.style, S.sign)',
    'pushUndo()', 'restoreSnapshot',
    'JSON.stringify({ items: S.items, style: S.style, sign: S.sign })',
    'decor3dApply(S.store, S.items, S.style, S.sign)',
    '套用时摆法、墙面地面与门头招牌一起换过来先看',
  ]) {
    expect(DECOR_SRC, '缺接线 ' + needle).toContain(needle);
  }
  for (const banned of ['引擎', '状态机', '模型口径', '工作台皮肤', 'LLM', '内部模型']) {
    expect(DECOR_SRC.includes(banned), '出现禁词 ' + banned).toBe(false);
  }
  expect(/第\s*\d+\s*天/.test(DECOR_SRC), '裸第X天').toBe(false);
});
