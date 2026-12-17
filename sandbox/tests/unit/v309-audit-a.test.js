/* v3.09 深查 A 组（总部3D+房产3D）：总部改便宜再摆回来不重复
 * 收费、假已付形状不白送、重复 uid 清洗、模板不因楼面变小被
 * 删、原型部门名计数、落档失败退钱；房产超整套造价上限拒绝、
 * 已付造价不被封顶砍掉、原型档位键不绕清洗、重复 uid、原型
 * 资产 id 拒绝、记账失败整笔回滚、已售房预览不算分；存档总部
 * 条目白名单。 */
import { test, expect } from 'vitest';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createGame, ev, put } from './harness.js';
import { createGameWithNewMods } from './newmods-harness.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const load = (g, rel) => runInContext(
  fs.readFileSync(path.join(SB, rel), 'utf8'), g, { filename: rel });
const J = (g, code) => JSON.parse(ev(g, `JSON.stringify(${code})`));

function hqGame() {
  const g = createGame();
  load(g, 'storeops/storeops.js');
  load(g, 'storeops/decor3d.js');
  ev(g, 'GAME.mut.money.earn(5000000, "深查注资")');
  return g;
}
const cash = g => ev(g, 'GAME.sel.cash()');
/* 默认摆法 + 一面绿植墙（找空地） */
function hqRicher(g) {
  return ev(g, `(() => {
    const plan = hqDecorPlanOf();
    const items = hqDecorDefaultLayout(plan);
    outer: for (let z = 0; z < plan.rows; z++)
      for (let x = 0; x < plan.cols; x++) {
        const cand = { uid: 'extra1', id: 'hqPlantWall', x, z, rot: 0 };
        if (hqDecorValidate(items.concat([cand]), plan).ok) {
          items.push(cand); break outer;
        }
      }
    return items;
  })()`);
}

function homeGame() {
  const g = createGameWithNewMods();
  load(g, 'founder/founder.js');
  load(g, 'founder/founder2.js');
  load(g, 'founder/home3d.js');
  ev(g, 'GAME.state.money.cash = 5000000;');
  ev(g, 'capState().accounts.founder.bankC = 2000000000;'); // 个人 ¥2000 万
  return g;
}
const bankYuan = g => ev(g, 'Math.floor(_fdrBankC() / 100)');
function addHouse(g, catalogId, status = '持有') {
  return ev(g, `(() => {
    const st = fdrState(true);
    const item = _fdrCatalogOf(${JSON.stringify(catalogId)});
    const a = _fdrNewAsset(st, item, _fdrDay(), _fdrC(item.priceYuan), '');
    a.status = ${JSON.stringify(status)};
    st.assets.push(a);
    return a.id;
  })()`);
}

test('总部改便宜不退款、再摆回来不重复收费', () => {
  const g = hqGame();
  put(g, '__richer', hqRicher(g));
  const before = cash(g);
  const r1 = ev(g, 'hqDecorApply(__richer)');
  expect(r1.ok).toBe(true);
  expect(r1.charged).toBe(13600);
  const r2 = ev(g, 'hqDecorApply(hqDecorDefaultLayout())');
  expect(r2.charged).toBe(0);
  /* 已付造价不回落 */
  expect(ev(g, 'GAME.state.hqDecor.appliedCost')).toBe(r1.metrics.cost);
  const r3 = ev(g, 'hqDecorApply(__richer)');
  expect(r3.ok).toBe(true);
  expect(r3.charged).toBe(0);
  expect(cash(g)).toBe(before - 13600);
});

test('总部假已付形状（只有 appliedCost 没摆法）不白送差额', () => {
  const g = hqGame();
  put(g, '__richer', hqRicher(g));
  ev(g, 'GAME.state.hqDecor = { appliedCost: 99999999 };');
  const before = cash(g);
  const r = ev(g, 'hqDecorApply(__richer)');
  expect(r.ok).toBe(true);
  expect(r.charged).toBe(13600);
  expect(cash(g)).toBe(before - 13600);
});

test('总部应用后 uid 不重复（旋转拆除不误伤）', () => {
  const g = hqGame();
  const items = ev(g, `hqDecorDefaultLayout().map(it => ({ ...it, uid: 'same' }))`);
  put(g, '__items', items);
  const r = ev(g, 'hqDecorApply(__items)');
  expect(r.ok).toBe(true);
  const uids = ev(g, 'GAME.state.hqDecor.items.map(it => String(it.uid))');
  expect(new Set(uids).size).toBe(uids.length);
});

test('总部模板不因当前楼面变小被读时删掉', () => {
  const g = hqGame();
  /* 当前总部装不下 x=30 的件（集团总部才装得下），模板先留着 */
  ev(g, `GAME.state.hqDecorTemplates = [{ name: '大总部摆法', savedDay: 214,
    items: [{ uid: 'a', id: 'hqPlant', x: 30, z: 18, rot: 0 }] }];`);
  expect(ev(g, 'hqDecorPlanOf().cols')).toBeLessThan(31);
  const tpls = J(g, '_hqTemplates()');
  expect(tpls.length).toBe(1);
  expect(tpls[0].name).toBe('大总部摆法');
  /* 套用到当前总部仍被拦下、不花钱 */
  const before = cash(g);
  const r = ev(g, 'hqDecorApplyTemplate(_hqTemplates()[0])');
  expect(r.ok).toBe(false);
  expect(cash(g)).toBe(before);
});

test('总部花名册原型部门名照常计数不污染', () => {
  const g = hqGame();
  ev(g, `GAME.state.employees.list = [
    { id: 1, dept: '__proto__', status: '在职' },
    { id: 2, dept: '__proto__', status: '在职' },
    { id: 3, dept: 'constructor', status: '在职' }];`);
  const staff = ev(g, 'hqDecorStaff()');
  expect(staff.total).toBe(3);
  expect(staff.byDept['__proto__']).toBe(2);
  expect(staff.byDept['constructor']).toBe(1);
  expect(ev(g, '({}).polluted')).toBeUndefined();
});

test('总部扣款后摆法落不下来整笔退钱', () => {
  const g = hqGame();
  put(g, '__richer', hqRicher(g));
  ev(g, `Object.defineProperty(GAME.state, 'hqDecor', {
    configurable: true,
    get() { return undefined; },
    set() { throw new Error('落不下来'); } });`);
  const before = cash(g);
  const r = ev(g, 'hqDecorApply(__richer)');
  expect(r.ok).toBe(false);
  expect(cash(g)).toBe(before);
});

test('房产整套造价超上限整笔拒绝零副作用', () => {
  const g = homeGame();
  const villa = addHouse(g, 'house-villa');
  /* 60 件雕塑 = ¥528 万，超过整套造价上限 ¥500 万 */
  const items = ev(g, `(() => {
    const out = [];
    for (let i = 0; i < 60; i++) {
      out.push({ uid: 's' + i, id: 'hdSculpture',
        x: i % 28, z: Math.floor(i / 28), rot: 0 });
    }
    return out;
  })()`);
  put(g, '__items', items);
  const bank0 = bankYuan(g), cash0 = ev(g, 'GAME.state.money.cash');
  const r = J(g, `homeDecorApply(${JSON.stringify(villa)}, __items)`);
  expect(r.ok).toBe(false);
  expect(r.reason).toContain('造价');
  expect(bankYuan(g)).toBe(bank0);
  expect(ev(g, 'GAME.state.money.cash')).toBe(cash0);
  expect(ev(g, 'GAME.state.homeDecor')).toBeUndefined();
});

test('房产已付造价高于上限时清洗不砍掉（不重复收费）', () => {
  const g = homeGame();
  const villa = addHouse(g, 'house-villa');
  /* 旧档已应用的贵摆法：造价 ¥528 万、已付 ¥528 万 */
  ev(g, `(() => {
    const items = [];
    for (let i = 0; i < 60; i++) {
      items.push({ uid: 's' + i, id: 'hdSculpture',
        x: i % 28, z: Math.floor(i / 28), rot: 0 });
    }
    GAME.state.homeDecor = { ${JSON.stringify(villa)}: {
      items, paidCost: 5280000, appliedDay: 214 } };
  })()`);
  const cleaned = J(g, 'homeDecorEnsure()');
  expect(cleaned[villa].paidCost).toBe(5280000);
});

test('房产原型档位键不绕过模板清洗', () => {
  const g = homeGame();
  expect(ev(g, `_homePlanOfTier('__proto__')`)).toBeNull();
  expect(ev(g, `_homePlanOfTier('constructor')`)).toBeNull();
  /* 模板档位是原型键、家具摆在别墅外面：清洗后不留这套 */
  ev(g, `GAME.state.homeDecorTemplates = [{ name: '坏模板', tierId: '__proto__',
    savedDay: 214,
    items: [{ uid: 'a', id: 'hdSofaL', x: 999, z: 999, rot: 0 }] }];`);
  expect(J(g, '_homeTemplates()').length).toBe(0);
});

test('房产应用后 uid 不重复', () => {
  const g = homeGame();
  const items = ev(g, `homeDecorDefaultLayout(homeDecorPlanOf('seed-home'))
    .map(it => ({ ...it, uid: 'same' }))`);
  put(g, '__items', items);
  const r = J(g, `homeDecorApply('seed-home', __items)`);
  expect(r.ok).toBe(true);
  const uids = ev(g,
    `GAME.state.homeDecor['seed-home'].items.map(it => String(it.uid))`);
  expect(new Set(uids).size).toBe(uids.length);
});

test('房产原型资产 id 拒绝装修不扣钱', () => {
  const g = homeGame();
  ev(g, `fdrState(true).assets.push({ id: '__proto__', kind: 'house',
    catalogId: 'house-flat', name: '假房子', status: '持有', valueC: 100 });`);
  const bank0 = bankYuan(g);
  expect(ev(g, `homeDecorCanDecorate('__proto__').ok`)).toBe(false);
  const r = J(g, `homeDecorApply('__proto__',
    homeDecorDefaultLayout(_homePlanOfTier('flat')))`);
  expect(r.ok).toBe(false);
  expect(bankYuan(g)).toBe(bank0);
  expect(ev(g, '({}).polluted')).toBeUndefined();
});

test('房产记账失败整笔回滚（钱退回、摆法不留）', () => {
  const g = homeGame();
  const richer = ev(g, `(() => {
    const plan = homeDecorPlanOf('seed-home');
    const items = homeDecorDefaultLayout(plan);
    outer: for (let z = 0; z < plan.rows; z++)
      for (let x = 0; x < plan.cols; x++) {
        const cand = { uid: 'extra', id: 'hdPiano', x, z, rot: 0 };
        if (homeDecorValidate(items.concat([cand]), plan).ok) {
          items.push(cand); break outer;
        }
      }
    return items;
  })()`);
  put(g, '__richer', richer);
  ev(g, `_fdrLedger = function () { throw new Error('记账失败'); };`);
  const bank0 = bankYuan(g);
  const r = J(g, `homeDecorApply('seed-home', __richer)`);
  expect(r.ok).toBe(false);
  expect(bankYuan(g)).toBe(bank0);
  expect(ev(g, 'GAME.state.homeDecor')).toBeUndefined();
});

test('房产已售房与坏摆法预览不算生活品质分', () => {
  const g = homeGame();
  const sold = addHouse(g, 'house-villa', '已售');
  const rich = ev(g, `(() => {
    const plan = _homePlanOfTier('villa');
    return homeDecorDefaultLayout(plan).concat([
      { uid: 'x1', id: 'hdPiano', x: 25, z: 12, rot: 0 }]);
  })()`);
  put(g, '__rich', rich);
  expect(ev(g, `homeDecorBonusPreview(${JSON.stringify(sold)}, __rich)`))
    .toBe(ev(g, 'homeDecorQualityBonus()'));
  /* 重叠坏摆法预览回当前分，不按残件算 */
  const overlap = [
    { uid: 'a', id: 'hdPiano', x: 0, z: 0, rot: 0 },
    { uid: 'b', id: 'hdPiano', x: 0, z: 0, rot: 0 },
  ];
  put(g, '__overlap', overlap);
  expect(ev(g, `homeDecorBonusPreview('seed-home', __overlap)`))
    .toBe(ev(g, 'homeDecorQualityBonus()'));
});

test('存档总部条目白名单（杂字段与天价指标不进档）', () => {
  const g = hqGame();
  load(g, 'save.js');
  const clean = J(g, `_saveCleanHqDecor({
    items: [{ uid: 'a', id: 'hqPlant', x: 1, z: 2, rot: 0,
      evil: 'x'.repeat(100000) }],
    appliedCost: 1200, appliedDay: 214,
    metrics: { cost: 1200, evil: 'y'.repeat(100000) },
    junk: 'z'.repeat(100000) })`);
  expect(clean.items[0].evil).toBeUndefined();
  expect(clean.items[0].id).toBe('hqPlant');
  expect(clean.junk).toBeUndefined();
  expect(!clean.metrics || clean.metrics.evil === undefined).toBe(true);
  const tpl = J(g, `_saveCleanHqDecorTemplates([{ name: '摆法', savedDay: 214,
    items: [{ uid: 'a', id: 'hqPlant', x: 1, z: 2, rot: 0,
      evil: 'x'.repeat(100000) }] }])`);
  expect(tpl[0].items[0].evil).toBeUndefined();
});
