/* v2.22 排班培训接真实排班：门店员工个体 shift（early 早班 / late 晚班）、
 * 分配均衡、旧档补齐幂等、emp3ShiftCounts 与逐人计数一致、缺口真实差值、
 * talent 左卡渲染真实数且不再含估算公式结果、emp3 未就绪时人话空态。
 * 班次规则：店长计早班；其余先补全店人数少的一边，平局补同岗位少的一边，
 * 再平局取早班。 */
import { test, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createGame, ev, put } from './harness.js';
import { createEmp3World } from './sim2-shadow.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const J = (g, code) => JSON.parse(ev(g, `JSON.stringify(${code})`));
const staffOf = (g, id) => J(g, `GAME.state.sim2.emp3.staff[${id}]`);
const shiftMap = list => Object.fromEntries(list.map(e => [e.id, e.shift]));

function roleDiffs(list) {
  const by = {};
  for (const e of list) {
    by[e.role] = by[e.role] || { early: 0, late: 0 };
    by[e.role][e.shift]++;
  }
  return by;
}

test('新个体生成即有班次：店长早班、全店与各岗位早晚差 ≤1、汇总与逐人计数一致', () => {
  const g = createEmp3World(42);
  for (const id of [1, 2, 3]) {
    const list = staffOf(g, id);
    expect(list.length).toBe(10);
    for (const e of list) expect(['early', 'late']).toContain(e.shift);
    expect(list.find(e => e.role === 'manager').shift).toBe('early');
    const early = list.filter(e => e.shift === 'early').length;
    const late = list.filter(e => e.shift === 'late').length;
    expect(Math.abs(early - late)).toBeLessThanOrEqual(1);
    for (const r of Object.values(roleDiffs(list))) {
      expect(Math.abs(r.early - r.late)).toBeLessThanOrEqual(1);
    }
    const c = J(g, `emp3ShiftCounts(${id})`);
    expect(c).toEqual({ storeId: id, early, late, total: 10, target: 10, gap: 0 });
    expect(J(g, `EMP3.shiftCounts(${id})`)).toEqual(c);
  }
});

test('各种编制下都均衡：staff 4–16 全店早晚差 ≤1 且人数配齐', () => {
  const g = createEmp3World(7);
  for (let staff = 4; staff <= 16; staff++) {
    const id = 100 + staff;
    ev(g, `(() => {
      const s = { id: ${id}, name: '测试店${staff}', city: '广州', staff: ${staff}, health: 80, status: '营业中' };
      GAME.state.stores.list.push(s);
      emp3EnsureStore(s);
    })()`);
    const list = staffOf(g, id);
    expect(list.length).toBe(staff);
    const c = J(g, `emp3ShiftCounts(${id})`);
    expect(c.early + c.late).toBe(staff);
    expect(Math.abs(c.early - c.late)).toBeLessThanOrEqual(1);
    expect(c.gap).toBe(0);
    expect(list.find(e => e.role === 'manager').shift).toBe('early');
  }
});

test('旧档整店缺 shift：补齐结果与新生成逐人相同，重复补齐幂等', () => {
  const g = createEmp3World(42);
  const before = shiftMap(staffOf(g, 1));
  ev(g, `GAME.state.sim2.emp3.staff[1].forEach(e => { delete e.shift; })`);
  ev(g, `emp3EnsureStore(GAME.state.stores.list.find(s => s.id === 1))`);
  expect(shiftMap(staffOf(g, 1))).toEqual(before);
  const once = JSON.stringify(staffOf(g, 1));
  ev(g, `emp3EnsureStore(GAME.state.stores.list.find(s => s.id === 1))`);
  ev(g, `emp3Ensure()`);
  expect(JSON.stringify(staffOf(g, 1))).toBe(once);
});

test('旧档部分缺 shift：已有分配不打乱，缺的补齐且幂等；非法值按缺失重排', () => {
  const g = createEmp3World(42);
  ev(g, `(() => {
    const list = GAME.state.sim2.emp3.staff[2];
    list.forEach(e => {
      if (e.role === 'chef') e.shift = 'late';       // 已有分配：厨师全晚班
      else if (e.role === 'manager') e.shift = 'late'; // 店长已有晚班也不动
      else delete e.shift;
    });
    list.find(e => e.role === 'server').shift = '夜班'; // 非法值
  })()`);
  ev(g, `emp3EnsureStore(GAME.state.stores.list.find(s => s.id === 2))`);
  const list = staffOf(g, 2);
  for (const e of list) {
    expect(['early', 'late']).toContain(e.shift);
    if (e.role === 'chef' || e.role === 'manager') expect(e.shift).toBe('late');
  }
  const once = JSON.stringify(list);
  ev(g, `emp3EnsureStore(GAME.state.stores.list.find(s => s.id === 2))`);
  expect(JSON.stringify(staffOf(g, 2))).toBe(once);
});

test('缺口是真实差值：少人报缺口、超编记 0、未生成返回 null', () => {
  const g = createEmp3World(42);
  // 3 名服务员离职未补：实际 7 人、目标 10 人 → 缺 3 人
  ev(g, `(() => {
    const list = GAME.state.sim2.emp3.staff[1];
    let removed = 0;
    for (let i = list.length - 1; i >= 0 && removed < 3; i--) {
      if (list[i].role === 'server') { list.splice(i, 1); removed++; }
    }
  })()`);
  let c = J(g, `emp3ShiftCounts(1)`);
  const list = staffOf(g, 1);
  expect(c.total).toBe(7);
  expect(c.target).toBe(10);
  expect(c.gap).toBe(3);
  expect(c.early).toBe(list.filter(e => e.shift === 'early').length);
  expect(c.late).toBe(list.filter(e => e.shift === 'late').length);
  // 编制下调到 5 人、实际 7 人：超编，缺口 0 不报负数
  ev(g, `GAME.state.stores.list.find(s => s.id === 1).staff = 5`);
  c = J(g, `emp3ShiftCounts(1)`);
  expect(c.target).toBe(5);
  expect(c.gap).toBe(0);
  // 还没生成个体的店：null，调用方显示空态
  expect(ev(g, `emp3ShiftCounts(9999)`)).toBeNull();
});

test('班次随存档持久化：sim2 整体 JSON 往返后逐人不变', () => {
  const g = createEmp3World(42);
  const before = shiftMap(staffOf(g, 3));
  ev(g, `GAME.state.sim2 = JSON.parse(JSON.stringify(GAME.state.sim2))`);
  expect(shiftMap(staffOf(g, 3))).toEqual(before);
  const c = J(g, `emp3ShiftCounts(3)`);
  expect(c.early + c.late).toBe(10);
});

function renderSchedule(g) {
  put(g, 'setTabs', () => {});
  put(g, 'portraitImg', () => '');
  ev(g, `globalThis.__B = { innerHTML: '', querySelectorAll: () => [], querySelector: () => null };`);
  ev(g, `secHR(__B, '排班培训')`);
  return ev(g, '__B.innerHTML');
}

test('左卡渲染真实班次：三店各早 5 晚 5 人齐了，不再有估算公式的结果', () => {
  const g = createEmp3World(42);
  ev(g, 'seedTalent(); enrichEMP()');
  const html = renderSchedule(g);
  const left = html.split('培训课程')[0];
  expect(left).toContain('本周排班概览（门店）');
  // 旧估算公式三店会是 早5晚6 / 早6晚7缺2 / 早7晚8，真实排班三店都是 5/5
  expect(left).not.toContain('缺 2 人');
  expect(left).not.toContain('>6 人</td>');
  expect(left).not.toContain('>7 人</td>');
  expect(left).not.toContain('>8 人</td>');
  expect((left.match(/>5 人<\/td>/g) || []).length).toBe(6); // 3 店 ×（早+晚）
  expect((left.match(/人齐了/g) || []).length).toBe(3);
  expect(left).not.toContain('排班还没排出来');
  // 培训四课区域保持原样
  expect(html).toContain('培训课程');
  expect(html).toContain('data-course="food"');
});

test('左卡缺口渲染真实差值（个体未补齐时报缺几人）', () => {
  const g = createEmp3World(42);
  ev(g, 'seedTalent(); enrichEMP()');
  ev(g, `(() => {
    const list = GAME.state.sim2.emp3.staff[1];
    let removed = 0;
    for (let i = list.length - 1; i >= 0 && removed < 2; i--) {
      if (list[i].role === 'server') { list.splice(i, 1); removed++; }
    }
    globalThis.__ensureOrig = emp3EnsureStore;
    emp3EnsureStore = () => null; // 模拟本轮还没补人，只看汇总渲染
  })()`);
  try {
    const left = renderSchedule(g).split('培训课程')[0];
    expect(left).toContain('缺 2 人'); // 目标 10 − 实际 8，真实差值
  } finally {
    ev(g, `emp3EnsureStore = globalThis.__ensureOrig`);
  }
});

test('emp3 未就绪时左卡显示人话空态，绝不回退估算', () => {
  const g = createGame(); // harness 不加载 emp3.js
  ev(g, 'seedTalent(); enrichEMP()');
  expect(ev(g, `typeof emp3ShiftCounts`)).toBe('undefined');
  const left = renderSchedule(g).split('培训课程')[0];
  expect(left).toContain('排班还没排出来');
  expect(left).not.toContain('缺 2 人');
  expect(left).not.toContain('>5 人</td>');
});

test('源码自查：talent/suite 左卡已无估算公式，改读 emp3ShiftCounts', () => {
  for (const f of ['talent.js', 'suite.js']) {
    const src = fs.readFileSync(path.join(SB, f), 'utf8');
    expect(src).not.toContain('5 + i % 4');
    expect(src).not.toContain('6 + i % 5');
    expect(src).not.toContain("i === 1 ? '缺 2 人'");
    expect(src).toContain('emp3ShiftCounts(s.id)');
    expect(src).toContain('排班还没排出来');
  }
});
