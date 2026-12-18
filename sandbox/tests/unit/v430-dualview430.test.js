/* twin v4.30 · 走进店里看看（dualview430.js）阶段五第一步：
 * 总部卡列可进门店；进店全屏场景 WASD 照朝向走动、桌椅
 * 碰撞推出、边界钳制；走近店长按 E 对话，汇报只读现账
 * （本月营收流水/店员/订单/评分/库存快见底），账上没有
 * 明说暂缺不编；指令只记 cross.dual430.log 封顶 30，
 * 不扣钱不动经营账；读档清洗坏条目与未来日子。 */
import { test, expect } from 'vitest';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ev } from './tests/unit/harness.js';
import { createGameWithNewMods } from './tests/unit/newmods-harness.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const load = (g, f) => runInContext(fs.readFileSync(path.join(SB, f), 'utf8'), g, { filename: f });
function J(g, code) { return JSON.parse(ev(g, `JSON.stringify(${code})`)); }

/* 游戏日 214 = 2026年12月3日。1 号店本月营收流水：
 * 12月1日 ¥120,000 + 12月2日 ¥80,000 − 退款 ¥5,000
 * = ¥195,000（2 笔进账）；11月那笔不算本月。 */
function fresh() {
  const g = createGameWithNewMods();
  load(g, 'scene3d-entry-ops.js');
  load(g, 'dualview430.js');
  ev(g, `
  GAME.state.money.cash = 5000000;
  GAME.state.time.day = 214; GAME.state.time.min = 12 * 60;
  GAME.state.stores.list = [
    { id: 1, name: '行无疆·广州1店', city: '广州', zone: '珠江新城',
      kind: '粤菜', mgr: '陈店长', status: '营业中',
      lat: 23.12, lng: 113.32, staff: 14, rating: 4.6, seats: 60,
      todayCust: 180, lastDay: { revenue: 9200, orders: 320, netProfit: 1100 } },
    { id: 2, name: '行无疆·广州2店', city: '广州', zone: '天河',
      kind: '粤菜', status: '营业中', lat: 23.13, lng: 113.33 }
  ];
  GAME.state.inventory = { items: [
    ['牛肉', 'kg', 0, 1], ['大米', 'kg', 0, 5], ['食用油', '桶', 0, 0]
  ], orders: [] };
  GAME.state.money.journal = [
    { day: 210, acct: 'rev_store', amountC: 99900000, memo: '门店营收',
      bizRef: { type: 'store', id: 1 } },
    { day: 212, acct: 'rev_store', amountC: 12000000, memo: '门店营收',
      bizRef: { type: 'store', id: 1 } },
    { day: 213, acct: 'rev_store', amountC: 8000000, memo: '门店营收',
      bizRef: { type: 'store', id: 1 } },
    { day: 213, acct: 'rev_store', amountC: -500000, memo: '顾客退款',
      bizRef: { type: 'store', id: 1 } },
    { day: 213, acct: 'rev_store', amountC: 7000000, memo: '门店营收',
      bizRef: { type: 'store', id: 99 } },
    { day: 213, acct: 'food', amountC: -300000, memo: '食材进货',
      bizRef: { type: 'store', id: 1 } }
  ];`);
  return g;
}
const hasKey = g => ev(g, '!!(GAME.state.cross && GAME.state.cross.dual430)');
const B = '{ minX: 0, minY: 0, maxX: 24, maxY: 16 }';

test('移动照朝向换算：朝北 W 往上、转身朝东 W 往右、横移照右手边', () => {
  const g = fresh();
  /* 速度 4.2/秒，dt 0.5 走 2.1 */
  let p = J(g, `dual430Move({ x: 10, y: 8 }, { w: true }, 0, 0.5, ${B}, [])`);
  expect(p.x).toBeCloseTo(10, 6); expect(p.y).toBeCloseTo(5.9, 6);
  p = J(g, `dual430Move({ x: 10, y: 8 }, { w: true }, Math.PI / 2, 0.5, ${B}, [])`);
  expect(p.x).toBeCloseTo(12.1, 6); expect(p.y).toBeCloseTo(8, 6);
  p = J(g, `dual430Move({ x: 10, y: 8 }, { d: true }, 0, 0.5, ${B}, [])`);
  expect(p.x).toBeCloseTo(12.1, 6); expect(p.y).toBeCloseTo(8, 6);
  /* 朝东时 A 是往北（右手边朝南，左手边朝北） */
  p = J(g, `dual430Move({ x: 10, y: 8 }, { a: true }, Math.PI / 2, 0.5, ${B}, [])`);
  expect(p.x).toBeCloseTo(10, 6); expect(p.y).toBeCloseTo(5.9, 6);
  /* 方向键与数组写法同效；斜走不加速 */
  p = J(g, `dual430Move({ x: 10, y: 8 }, ['up', 'right'], 0, 0.5, ${B}, [])`);
  expect(Math.hypot(p.x - 10, p.y - 8)).toBeCloseTo(2.1, 6);
  /* 没按键、dt 为 0 或坏值：原地不动 */
  expect(J(g, `dual430Move({ x: 10, y: 8 }, {}, 0, 0.5, ${B}, [])`))
    .toMatchObject({ x: 10, y: 8 });
  expect(J(g, `dual430Move({ x: 10, y: 8 }, { w: true }, 0, 0, ${B}, [])`))
    .toMatchObject({ x: 10, y: 8 });
  expect(J(g, `dual430Move({ x: 10, y: 8 }, { w: true }, 0, NaN, ${B}, [])`))
    .toMatchObject({ x: 10, y: 8 });
});

test('碰撞推出与边界钳制：撞桌边停在桌外，走到墙边不出屋', () => {
  const g = fresh();
  const obs = '[{ x: 11, y: 7, w: 2, h: 2 }]';
  /* 往东走进桌子范围，被推回桌西边外（半径 0.35） */
  let p = J(g, `dual430Move({ x: 10.8, y: 8 }, { d: true }, 0, 0.1, ${B}, ${obs})`);
  expect(p.x).toBeCloseTo(11 - 0.35, 6); expect(p.y).toBeCloseTo(8, 6);
  /* 已经贴着桌边再往里挤，也进不去 */
  p = J(g, `dual430Move({ x: 10.65, y: 8 }, { d: true }, 0, 0.5, ${B}, ${obs})`);
  expect(p.x).toBeLessThanOrEqual(11 - 0.35 + 1e-9);
  /* 沿桌边滑过去：朝北走不被桌子挡死 */
  p = J(g, `dual430Move({ x: 10.65, y: 8 }, { w: true }, 0, 0.5, ${B}, ${obs})`);
  expect(p.y).toBeCloseTo(5.9, 6);
  /* 四面墙钳制（含半径） */
  p = J(g, `dual430Move({ x: 0.4, y: 0.4 }, { w: true, a: true }, 0, 1, ${B}, [])`);
  expect(p.x).toBeCloseTo(0.35, 6); expect(p.y).toBeCloseTo(0.35, 6);
  p = J(g, `dual430Move({ x: 23.6, y: 15.6 }, { s: true, d: true }, 0, 1, ${B}, [])`);
  expect(p.x).toBeCloseTo(24 - 0.35, 6); expect(p.y).toBeCloseTo(16 - 0.35, 6);
});

test('走近判定：阈值内算走到跟前，阈值外不算', () => {
  const g = fresh();
  expect(ev(g, 'dual430Near({ x: 0, y: 0 }, { x: 1.6, y: 0 }, 1.6)')).toBe(true);
  expect(ev(g, 'dual430Near({ x: 0, y: 0 }, { x: 1.61, y: 0 }, 1.6)')).toBe(false);
  expect(ev(g, 'dual430Near({ x: 3, y: 4 }, { x: 3, y: 4 }, 0)')).toBe(true);
  expect(ev(g, 'dual430Near(null, { x: 0, y: 0 }, 2)')).toBe(false);
});

test('店长汇报读真账：本月营收流水、店员、昨日订单、评分、库存快见底', () => {
  const g = fresh();
  const before = J(g, `({ cash: GAME.state.money.cash,
    journal: GAME.state.money.journal, stores: GAME.state.stores.list })`);
  const r = J(g, 'dual430ManagerReport(1)');
  expect(r.ok).toBe(true);
  expect(r.storeName).toBe('行无疆·广州1店');
  expect(r.dateTxt).toBe('2026年12月3日');
  expect(r.monthRevYuan).toBe(195000);
  expect(r.revCount).toBe(2);
  expect(r.staff).toBe(14);
  expect(r.orders).toBe(320);
  const text = r.lines.join('');
  expect(text).toContain('¥195,000');
  expect(text).toContain('14');
  expect(text).toContain('320');
  expect(text).toContain('4.6');
  expect(text).toContain('2 样');
  expect(r.missing).toEqual([]);
  expect(r.answers.biz).toContain('¥195,000');
  expect(r.answers.staff).toContain('14');
  expect(r.answers.feedback).toContain('4.6');
  expect(r.situation.length).toBeGreaterThan(0);
  /* 只看不落键、不动账 */
  expect(hasKey(g)).toBe(false);
  expect(J(g, `({ cash: GAME.state.money.cash,
    journal: GAME.state.money.journal, stores: GAME.state.stores.list })`))
    .toEqual(before);
});

test('账暂缺明说不编：没营收流水、没店员数就直说暂缺', () => {
  const g = fresh();
  const r = J(g, 'dual430ManagerReport(2)');
  expect(r.ok).toBe(true);
  expect(r.monthRevYuan).toBeNull();
  expect(r.staff).toBeNull();
  expect(r.orders).toBeNull();
  expect(r.missing.join('')).toContain('本月营收流水');
  expect(r.missing.join('')).toContain('店员人数');
  expect(r.lines.join('')).toContain('暂缺');
  expect(r.lines.join('')).not.toContain('¥');
  expect(r.situation).toContain('暂缺');
  /* 总账整本读不到、门店名单读不到、没这家店：都明说 */
  ev(g, 'GAME.state.money.journal = null;');
  expect(J(g, 'dual430ManagerReport(1)').missing.join('')).toContain('总账流水');
  ev(g, 'GAME.state.stores.list = null;');
  expect(J(g, 'dual430ManagerReport(1)').ok).toBe(false);
  const g2 = fresh();
  expect(J(g2, 'dual430ManagerReport(999)').ok).toBe(false);
  expect(hasKey(g2)).toBe(false);
});

test('指令只记一条：封顶 30、不扣钱不动经营账，坏指令不落键', () => {
  const g = fresh();
  expect(J(g, `dual430LogCommand(999, '请店长盯紧高峰出餐')`).ok).toBe(false);
  expect(J(g, `dual430LogCommand(1, '  ')`).ok).toBe(false);
  expect(hasKey(g)).toBe(false);
  const before = J(g, `({ cash: GAME.state.money.cash,
    journal: GAME.state.money.journal })`);
  const r = J(g, `dual430LogCommand(1, '请店长盯紧高峰出餐')`);
  expect(r.ok).toBe(true);
  expect(r.msg).toContain('记下');
  expect(J(g, 'GAME.state.cross.dual430.log')).toEqual([
    { day: 214, storeId: '1', text: '请店长盯紧高峰出餐' }]);
  for (let i = 0; i < 34; i++) {
    ev(g, `dual430LogCommand(1, '第${i}句交代')`);
  }
  const log = J(g, 'GAME.state.cross.dual430.log');
  expect(log.length).toBe(30);
  expect(log[0].text).toBe('第33句交代');
  expect(J(g, `({ cash: GAME.state.money.cash,
    journal: GAME.state.money.journal })`)).toEqual(before);
});

test('读档清洗：坏条目与未来日子丢弃、封顶，旧档无键清残留', () => {
  const g = fresh();
  ev(g, `dual430LogCommand(1, '请店长盯紧高峰出餐')`);
  const good = Array.from({ length: 40 }, (_, i) =>
    ({ day: 200, storeId: '1', text: '交代' + i }));
  ev(g, `dual430Restore(${JSON.stringify({ v: 1, log: [
    { day: 999, storeId: '1', text: '排到明天的交代' },
    { day: 214, storeId: '__proto__', text: '坏编号' },
    { day: 214, storeId: '1', text: '' },
    '垃圾', null, ...good] })})`);
  const log = J(g, 'GAME.state.cross.dual430.log');
  expect(log.length).toBe(30);
  expect(log[0].text).toBe('交代0');
  expect(log.some(e => e.day > 214)).toBe(false);
  ev(g, 'dual430Restore(undefined)');
  expect(hasKey(g)).toBe(false);
  ev(g, `dual430LogCommand(1, '请店长盯紧高峰出餐'); dual430Restore(null);`);
  expect(hasKey(g)).toBe(false);
});

test('总部卡：列可进门店与总数，按钮够大，没门店明说', () => {
  const g = fresh();
  const html = ev(g, 'dual430CardHTML()');
  expect(html).toContain('走进店里看看');
  expect(html).toContain('data-dual430-enter="store:1"');
  expect(html).toContain('data-dual430-enter="store:2"');
  expect(html).toContain('共 2 家');
  expect(html).toContain('min-height:44px');
  expect(html).not.toMatch(/引擎|模型|状态机|LLM|出口|系数|字段/);
  expect(hasKey(g)).toBe(false);
  ev(g, 'GAME.state.stores.list = [];');
  expect(ev(g, 'dual430CardHTML()')).toContain('还没有门店');
  ev(g, 'GAME.state.stores.list = null;');
  expect(ev(g, 'dual430CardHTML()')).toContain('暂缺');
});
