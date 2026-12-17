/* v3.06 公司总部 3D 自由装修（A 组）：家具库五分类齐全、价格/
 * 工位/占地为正；总部大小与工位需求随在册员工走，默认摆法
 * 合法不重叠、工位够坐、照默认应用零差额不扰动开局；应用只
 * 收差额、重复应用不重复扣、改便宜不退款，超预算/现金不足
 * 整笔拒绝零副作用；未应用舒适系数恒 1，应用后封顶
 * 0.96–1.06；坏数据清洗、模板存取、存档往返不串档。 */
import { test, expect } from 'vitest';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createGame, ev, put } from './harness.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const SO_SRC = fs.readFileSync(path.join(SB, 'storeops', 'storeops.js'), 'utf8');
const DECOR_SRC = fs.readFileSync(path.join(SB, 'storeops', 'decor3d.js'), 'utf8');
const SAVE_SRC = fs.readFileSync(path.join(SB, 'save.js'), 'utf8');

function newGame() {
  const g = createGame();
  runInContext(SO_SRC, g, { filename: 'storeops.js' });
  runInContext(DECOR_SRC, g, { filename: 'decor3d.js' });
  return g;
}
const cash = g => ev(g, 'GAME.sel.cash()');
const journalLen = g => ev(g, '(GAME.state.money.journal || []).length');

test('家具库五分类齐全，价格与占地为正', () => {
  const g = newGame();
  const cats = ev(g, 'HQDECOR_CATS.map(c=>c.id)');
  expect(cats).toEqual(['work', 'meet', 'receive', 'storage', 'green']);
  const list = ev(g, 'HQDECOR_CATALOG');
  expect(list.length).toBeGreaterThanOrEqual(20);
  for (const c of list) {
    expect(cats).toContain(c.cat);
    expect(c.price).toBeGreaterThan(0);
    expect(c.w).toBeGreaterThan(0);
    expect(c.d).toBeGreaterThan(0);
    expect(c.name.length).toBeGreaterThan(1);
  }
  for (const id of ['hqDesk4', 'hqMeetTable', 'hqBossDesk', 'hqSofa',
    'hqFileCabinet', 'hqPlant', 'hqScreen', 'hqBrandWall', 'hqTeaBar',
    'hqFrontDesk', 'hqTrainTable', 'hqServerRack']) {
    expect(list.some(c => c.id === id)).toBe(true);
  }
});

test('总部大小与工位需求随在册员工走，分区齐全', () => {
  const g = newGame();
  const plan = ev(g, 'hqDecorPlanOf()');
  const staff = ev(g, 'hqDecorStaff()');
  expect(plan.staffNeed).toBe(staff.total);
  expect(plan.staffNeed).toBeGreaterThan(100);
  expect(plan.area).toBeGreaterThan(500);
  expect(plan.zones.map(z => z.id)).toEqual(
    ['boss', 'command', 'meeting', 'training', 'open', 'tea', 'archive', 'reception']);
  /* 花名册人数变化后工位需求跟着变 */
  ev(g, `GAME.state.employees.list = Array.from({length:60},(_,i)=>({id:i+1,dept:'ops',status:'在职'}))`);
  const small = ev(g, 'hqDecorPlanOf()');
  expect(small.staffNeed).toBe(60);
  expect(small.cols * small.rows).toBeLessThan(plan.cols * plan.rows);
});

test('默认摆法合法、工位够坐、照默认应用零差额', () => {
  const g = newGame();
  expect(ev(g, 'hqDecorValidate(hqDecorDefaultLayout()).ok')).toBe(true);
  const m = ev(g, 'hqDecorMetrics(hqDecorDefaultLayout())');
  expect(m.seats).toBeGreaterThanOrEqual(m.staffNeed);
  expect(m.meetCap).toBeGreaterThanOrEqual(24);
  expect(m.cost).toBeLessThanOrEqual(m.budgetLimit);
  expect(m.flow).toBeGreaterThan(70);
  const before = cash(g), jl = journalLen(g);
  expect(ev(g, 'hqDecorFactor()')).toBe(1);
  const r = ev(g, 'hqDecorApply(hqDecorDefaultLayout())');
  expect(r.ok).toBe(true);
  expect(r.charged).toBe(0);
  expect(cash(g)).toBe(before);
  expect(journalLen(g)).toBe(jl);
  expect(ev(g, 'hqDecorFactor()')).toBe(1);
});

test('应用只收差额，重复不重复扣，改便宜不退款', () => {
  const g = newGame();
  ev(g, 'GAME.mut.money.earn(5000000, "总部装修深测注资")');
  /* 默认摆法 + 一面绿植墙（找个空地） */
  const richer = ev(g, `(() => {
    const items = hqDecorDefaultLayout();
    outer: for (let z = 0; z < 17; z++) for (let x = 0; x < 26; x++) {
      const cand = { uid: 'extra1', id: 'hqPlantWall', x, z, rot: 0 };
      if (hqDecorValidate(items.concat([cand])).ok) { items.push(cand); break outer; }
    }
    return items;
  })()`);
  put(g, '__items', richer);
  const before = cash(g);
  const r1 = ev(g, 'hqDecorApply(__items)');
  expect(r1.ok).toBe(true);
  expect(r1.charged).toBe(13600);
  expect(cash(g)).toBe(before - 13600);
  const r2 = ev(g, 'hqDecorApply(__items)');
  expect(r2.charged).toBe(0);
  expect(cash(g)).toBe(before - 13600);
  /* 撤掉绿植墙改便宜：不退款 */
  const r3 = ev(g, 'hqDecorApply(hqDecorDefaultLayout())');
  expect(r3.ok).toBe(true);
  expect(r3.charged).toBe(0);
  expect(cash(g)).toBe(before - 13600);
});

test('超预算与现金不足整笔拒绝零副作用', () => {
  const g = newGame();
  const before = cash(g), jl = journalLen(g);
  /* 塞满老板大班台超预算 */
  const pricey = ev(g, `(() => {
    const items = [];
    for (let z = 0; z < 16; z += 2) for (let x = 0; x < 26; x += 3) {
      items.push({ uid: 'p' + items.length, id: 'hqBossDesk', x, z, rot: 0 });
    }
    return items;
  })()`);
  put(g, '__pricey', pricey);
  const r1 = ev(g, 'hqDecorApply(__pricey)');
  expect(r1.ok).toBe(false);
  expect(r1.reason).toContain('预算');
  expect(cash(g)).toBe(before);
  expect(journalLen(g)).toBe(jl);
  expect(ev(g, 'GAME.state.hqDecor')).toBeUndefined();
  /* 现金不足：默认 + 贵件，差额超过账上现金 */
  ev(g, 'GAME.mut.money.spend(GAME.sel.cash() - 1000, "深测抽走现金")');
  const richer = ev(g, `(() => {
    const items = hqDecorDefaultLayout();
    outer: for (let z = 0; z < 17; z++) for (let x = 0; x < 26; x++) {
      const cand = { uid: 'extra2', id: 'hqPlantWall', x, z, rot: 0 };
      if (hqDecorValidate(items.concat([cand])).ok) { items.push(cand); break outer; }
    }
    return items;
  })()`);
  put(g, '__richer', richer);
  const cashBefore = cash(g);
  const r2 = ev(g, 'hqDecorApply(__richer)');
  expect(r2.ok).toBe(false);
  expect(cash(g)).toBe(cashBefore);
  expect(ev(g, 'GAME.state.hqDecor')).toBeUndefined();
});

test('越界/重叠/未知家具拦下并说清原因', () => {
  const g = newGame();
  put(g, '__bad', [{ uid: 'a', id: 'hqDesk4', x: 99, z: 0, rot: 0 }]);
  expect(ev(g, 'hqDecorValidate(__bad).ok')).toBe(false);
  put(g, '__bad', [
    { uid: 'a', id: 'hqDesk4', x: 0, z: 0, rot: 0 },
    { uid: 'b', id: 'hqDesk4', x: 1, z: 0, rot: 0 },
  ]);
  expect(ev(g, 'hqDecorValidate(__bad).reason')).toContain('叠');
  put(g, '__bad', [{ uid: 'a', id: 'nope', x: 0, z: 0, rot: 0 }]);
  expect(ev(g, 'hqDecorValidate(__bad).ok')).toBe(false);
  put(g, '__bad', [{ uid: 'a', id: 'hqDesk4', x: 0.5, z: 0, rot: 0 }]);
  expect(ev(g, 'hqDecorValidate(__bad).ok')).toBe(false);
});

test('舒适系数封顶，摆得差低于 1、摆得好高于 1', () => {
  const g = newGame();
  ev(g, 'GAME.mut.money.earn(5000000, "注资")');
  /* 空总部：工位全无，系数探底但不破下限 */
  put(g, '__empty', []);
  expect(ev(g, 'hqDecorApply(__empty).ok')).toBe(true);
  const low = ev(g, 'hqDecorFactor()');
  expect(low).toBeGreaterThanOrEqual(0.96);
  expect(low).toBeLessThan(1);
  /* 默认 + 绿植墙/吊灯/照片墙：高于 1 不破上限 */
  const richer = ev(g, `(() => {
    const items = hqDecorDefaultLayout();
    for (const id of ['hqPlantWall','hqPendant','hqArtWall','hqSofa']) {
      outer: for (let z = 0; z < 17; z++) for (let x = 0; x < 26; x++) {
        const cand = { uid: 'x' + items.length, id, x, z, rot: 0 };
        if (hqDecorValidate(items.concat([cand])).ok) { items.push(cand); break outer; }
      }
    }
    return items;
  })()`);
  put(g, '__richer', richer);
  expect(ev(g, 'hqDecorApply(__richer).ok')).toBe(true);
  const high = ev(g, 'hqDecorFactor()');
  expect(high).toBeGreaterThan(1);
  expect(high).toBeLessThanOrEqual(1.06);
  const rep = ev(g, 'hqDecorReport()');
  expect(rep.applied).toBe(true);
  expect(rep.factor).toBe(high);
});

test('坏数据清洗：坏件逐件剔除，整段坏掉回未应用', () => {
  const g = newGame();
  ev(g, `GAME.state.hqDecor = { items: [
    { uid: 'ok1', id: 'hqDesk4', x: 1, z: 4, rot: 0 },
    { uid: 'bad1', id: 'nope', x: 0, z: 0, rot: 0 },
    { uid: 'bad2', id: 'hqDesk4', x: 99, z: 0, rot: 0 },
    { uid: 'bad3', id: 'hqDesk4', x: 1, z: 4, rot: 0 },
    'junk', null,
  ], appliedCost: -50, junkField: 1 }`);
  const d = ev(g, 'hqDecorEnsure()');
  expect(d.items.length).toBe(1);
  expect(d.items[0].id).toBe('hqDesk4');
  expect(d.junkField).toBeUndefined();
  expect(d.appliedCost).toBe(12800);
  ev(g, 'GAME.state.hqDecor = { items: "nope" }');
  expect(ev(g, 'hqDecorEnsure()')).toBeNull();
  expect(ev(g, 'GAME.state.hqDecor')).toBeUndefined();
  expect(ev(g, 'hqDecorFactor()')).toBe(1);
});

test('模板存取与套用走同一笔差额账', () => {
  const g = newGame();
  ev(g, 'GAME.mut.money.earn(5000000, "注资")');
  const r = ev(g, 'hqDecorSaveTemplate("开局样子", hqDecorDefaultLayout())');
  expect(r.ok).toBe(true);
  expect(ev(g, 'GAME.state.hqDecorTemplates.length')).toBe(1);
  const before = cash(g);
  const applied = ev(g, 'hqDecorApplyTemplate(GAME.state.hqDecorTemplates[0])');
  expect(applied.ok).toBe(true);
  expect(applied.charged).toBe(0);
  expect(cash(g)).toBe(before);
});

test('总部里的人：办公/开会/培训/接待齐全且封顶', () => {
  const g = newGame();
  const people = ev(g, 'hqDecorPeoplePlan(hqDecorDefaultLayout())');
  expect(people.length).toBeGreaterThan(20);
  expect(people.length).toBeLessThanOrEqual(44);
  const acts = people.map(p => p.activityName);
  for (const name of ['老板办公', '会议室开会', '培训上课', '工位办公', '前台接待']) {
    expect(acts).toContain(name);
  }
});

test('存档往返：总部摆法随档走，旧档无键不串档', () => {
  const g = newGame();
  runInContext(SAVE_SRC, g, { filename: 'save.js' });
  ev(g, 'hqDecorApply(hqDecorDefaultLayout())');
  ev(g, 'hqDecorSaveTemplate("开局样子", hqDecorDefaultLayout())');
  const payload = ev(g, 'twinSaveBuildPayload ? twinSaveBuildPayload() : null');
  if (payload && payload.game) {
    expect(payload.game.hqDecor).toBeTruthy();
    expect(payload.game.hqDecorTemplates.length).toBe(1);
    /* 换一局恢复：摆法回来 */
    const g2 = newGame();
    runInContext(SAVE_SRC, g2, { filename: 'save.js' });
    put(g2, '__payload', JSON.parse(JSON.stringify(payload)));
    const rr = ev(g2, 'twinSaveRestorePayload(__payload)');
    expect(rr.ok).toBe(true);
    expect(ev(g2, 'GAME.state.hqDecor.items.length')).toBeGreaterThan(20);
    expect(ev(g2, 'GAME.state.hqDecorTemplates.length')).toBe(1);
    /* 旧档（删掉总部键）恢复：清残留不串档 */
    const old = JSON.parse(JSON.stringify(payload));
    delete old.game.hqDecor;
    delete old.game.hqDecorTemplates;
    put(g2, '__old', old);
    expect(ev(g2, 'twinSaveRestorePayload(__old).ok')).toBe(true);
    expect(ev(g2, 'GAME.state.hqDecor')).toBeUndefined();
    expect(ev(g2, 'hqDecorFactor()')).toBe(1);
  }
});
