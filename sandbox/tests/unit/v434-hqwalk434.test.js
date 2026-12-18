/* twin v4.34 · 走进总部看看（hqwalk434.js）阶段五总部进屋第一步：
 * 总部卡一键进总部全屏场景（大堂/财务/人力/运营/供应链/
 * 会议室），WASD 照朝向走动、桌椅墙面碰撞推出、边界钳制；
 * 走近财务经理/运营总监/人力经理按 E 对话，汇报只读现账
 * （现金/本月营收流水/门店数/员工数/单量评分/库存），账上
 * 没有明说暂缺不编；指令只记 cross.hq434.log 封顶 30，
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

/* 游戏日 214 = 2026年12月3日。本月营收流水：
 * 1 号店 ¥120,000 + ¥80,000 − 退款 ¥5,000，2 号店 ¥60,000，
 * 合计 ¥255,000（3 笔进账）；11月那笔不算本月。 */
function fresh() {
  const g = createGameWithNewMods();
  load(g, 'scene3d-entry-ops.js');
  load(g, 'hqwalk434.js');
  ev(g, `
  GAME.state.money.cash = 5000000;
  GAME.state.time.day = 214; GAME.state.time.min = 12 * 60;
  GAME.state.stores.total = 68;
  GAME.state.stores.list = [
    { id: 1, name: '行无疆·广州1店', city: '广州', status: '营业中',
      staff: 14, rating: 4.6, lastDay: { orders: 320 } },
    { id: 2, name: '行无疆·广州2店', city: '广州', status: '营业中',
      staff: 10, rating: 4.2, lastDay: { orders: 200 } }
  ];
  GAME.state.employees = { list: Array.from({ length: 30 }, function (_, i) {
    return { id: 'e' + i, dept: 'ops', status: '在职' };
  }).concat([{ id: 'gone', dept: 'ops', status: '离职' }]) };
  GAME.state.inventory = { items: [
    ['牛肉', 'kg', 0, 1], ['大米', 'kg', 0, 5], ['食用油', '桶', 0, 0]
  ], orders: [] };
  GAME.state.money.journalDroppedDay = 0;
  GAME.state.money.journal = [
    { day: 210, acct: 'rev_store', amountC: 99900000, memo: '门店营收',
      bizRef: { type: 'store', id: 1 } },
    { day: 212, acct: 'rev_store', amountC: 12000000, memo: '门店营收',
      bizRef: { type: 'store', id: 1 } },
    { day: 213, acct: 'rev_store', amountC: 8000000, memo: '门店营收',
      bizRef: { type: 'store', id: 1 } },
    { day: 213, acct: 'rev_store', amountC: -500000, memo: '顾客退款',
      bizRef: { type: 'store', id: 1 } },
    { day: 213, acct: 'rev_store', amountC: 6000000, memo: '门店营收',
      bizRef: { type: 'store', id: 2 } },
    { day: 213, acct: 'food', amountC: -300000, memo: '食材进货',
      bizRef: { type: 'store', id: 1 } }
  ];`);
  return g;
}
const hasKey = g => ev(g, '!!(GAME.state.cross && GAME.state.cross.hq434)');
const B = '{ minX: 0, minY: 0, maxX: 32, maxY: 20 }';

test('移动照朝向换算：朝北 W 往上、转身朝东 W 往右、横移照右手边', () => {
  const g = fresh();
  let p = J(g, `hq434Move({ x: 16, y: 10 }, { w: true }, 0, 0.5, ${B}, [])`);
  expect(p.x).toBeCloseTo(16, 6); expect(p.y).toBeCloseTo(7.9, 6);
  p = J(g, `hq434Move({ x: 16, y: 10 }, { w: true }, Math.PI / 2, 0.5, ${B}, [])`);
  expect(p.x).toBeCloseTo(18.1, 6); expect(p.y).toBeCloseTo(10, 6);
  p = J(g, `hq434Move({ x: 16, y: 10 }, { a: true }, Math.PI / 2, 0.5, ${B}, [])`);
  expect(p.x).toBeCloseTo(16, 6); expect(p.y).toBeCloseTo(7.9, 6);
  p = J(g, `hq434Move({ x: 16, y: 10 }, ['up', 'right'], 0, 0.5, ${B}, [])`);
  expect(Math.hypot(p.x - 16, p.y - 10)).toBeCloseTo(2.1, 6);
  expect(J(g, `hq434Move({ x: 16, y: 10 }, {}, 0, 0.5, ${B}, [])`))
    .toMatchObject({ x: 16, y: 10 });
  expect(J(g, `hq434Move({ x: 16, y: 10 }, { w: true }, 0, NaN, ${B}, [])`))
    .toMatchObject({ x: 16, y: 10 });
});

test('碰撞推出与边界钳制：撞桌边墙边停在外头，走到屋边不出屋', () => {
  const g = fresh();
  const obs = '[{ x: 17, y: 9, w: 2, h: 2 }]';
  let p = J(g, `hq434Move({ x: 16.8, y: 10 }, { d: true }, 0, 0.1, ${B}, ${obs})`);
  expect(p.x).toBeCloseTo(17 - 0.35, 6); expect(p.y).toBeCloseTo(10, 6);
  p = J(g, `hq434Move({ x: 16.65, y: 10 }, { d: true }, 0, 0.5, ${B}, ${obs})`);
  expect(p.x).toBeLessThanOrEqual(17 - 0.35 + 1e-9);
  p = J(g, `hq434Move({ x: 0.4, y: 0.4 }, { w: true, a: true }, 0, 1, ${B}, [])`);
  expect(p.x).toBeCloseTo(0.35, 6); expect(p.y).toBeCloseTo(0.35, 6);
  p = J(g, `hq434Move({ x: 31.6, y: 19.6 }, { s: true, d: true }, 0, 1, ${B}, [])`);
  expect(p.x).toBeCloseTo(32 - 0.35, 6); expect(p.y).toBeCloseTo(20 - 0.35, 6);
});

test('走近判定与总部布局：六个区域、三位负责人、桌椅墙面挡路', () => {
  const g = fresh();
  expect(ev(g, 'hq434Near({ x: 0, y: 0 }, { x: 1.6, y: 0 }, 1.6)')).toBe(true);
  expect(ev(g, 'hq434Near({ x: 0, y: 0 }, { x: 1.61, y: 0 }, 1.6)')).toBe(false);
  expect(ev(g, 'hq434Near(null, { x: 0, y: 0 }, 2)')).toBe(false);
  const lay = J(g, 'hq434Layout()');
  const zoneNames = lay.zones.map(z => z.name);
  for (const n of ['大堂', '财务', '人力', '运营', '供应链', '会议室']) {
    expect(zoneNames.join('')).toContain(n);
  }
  const talk = lay.npcs.filter(n => n.talk);
  expect(talk.map(n => n.role).sort()).toEqual(['fin', 'hr', 'ops']);
  expect(lay.obstacles.length).toBeGreaterThan(10);
  /* 起点与三位负责人都不站在桌椅墙面里头，玩家走得到跟前 */
  const inside = (pt, pad) => lay.obstacles.some(o =>
    pt.x > o.x - pad && pt.x < o.x + o.w + pad &&
    pt.y > o.y - pad && pt.y < o.y + o.h + pad);
  expect(inside(lay.start, 0.35)).toBe(false);
  for (const n of talk) expect(inside(n, 0)).toBe(false);
});

test('财务经理汇报读真账：现金、本月营收流水、门店数，只看不动账', () => {
  const g = fresh();
  const before = J(g, `({ cash: GAME.state.money.cash,
    journal: GAME.state.money.journal, stores: GAME.state.stores.list })`);
  const r = J(g, `hq434Report('fin')`);
  expect(r.ok).toBe(true);
  expect(r.title).toBe('财务经理');
  expect(r.name.length).toBeGreaterThan(0);
  expect(r.dateTxt).toBe('2026年12月3日');
  expect(r.cashYuan).toBe(5000000);
  expect(r.monthRevYuan).toBe(255000);
  expect(r.revCount).toBe(3);
  expect(r.storesTotal).toBe(68);
  const text = r.lines.join('');
  expect(text).toContain('¥5,000,000');
  expect(text).toContain('¥255,000');
  expect(text).toContain('68');
  expect(r.missing).toEqual([]);
  expect(Object.values(r.answers).join('')).toContain('¥5,000,000');
  expect(r.situation.length).toBeGreaterThan(0);
  expect(r.command).toContain('财务');
  expect(hasKey(g)).toBe(false);
  expect(J(g, `({ cash: GAME.state.money.cash,
    journal: GAME.state.money.journal, stores: GAME.state.stores.list })`))
    .toEqual(before);
});

test('运营总监汇报读真账：门店、昨日单量、评分、库存快见底', () => {
  const g = fresh();
  const r = J(g, `hq434Report('ops')`);
  expect(r.ok).toBe(true);
  expect(r.title).toBe('运营总监');
  expect(r.storesTotal).toBe(68);
  expect(r.storesListed).toBe(2);
  expect(r.storesOpen).toBe(2);
  expect(r.ordersYesterday).toBe(520);
  expect(r.ratingAvg).toBe(4.4);
  expect(r.lowStock).toBe(2);
  const text = r.lines.join('');
  expect(text).toContain('68');
  expect(text).toContain('520');
  expect(text).toContain('4.4');
  expect(text).toContain('2 样');
  expect(r.missing).toEqual([]);
  expect(r.command).toContain('运营');
  expect(hasKey(g)).toBe(false);
});

test('人力经理汇报读真账：名册在职、门店店员，只看不动账', () => {
  const g = fresh();
  const r = J(g, `hq434Report('hr')`);
  expect(r.ok).toBe(true);
  expect(r.title).toBe('人力经理');
  expect(r.staffRoster).toBe(30);
  expect(r.storeStaff).toBe(24);
  const text = r.lines.join('');
  expect(text).toContain('30');
  expect(text).toContain('24');
  expect(r.missing).toEqual([]);
  expect(r.command).toContain('人力');
  expect(hasKey(g)).toBe(false);
});

test('账暂缺明说不编：现金流水门店名册都读不到就直说暂缺', () => {
  const g = fresh();
  ev(g, `
  GAME.state.money.cash = '读不到';
  GAME.state.money.journal = null;
  GAME.state.stores.total = null;
  GAME.state.stores.list = null;
  GAME.state.employees = null;
  GAME.state.inventory = null;`);
  const fin = J(g, `hq434Report('fin')`);
  expect(fin.cashYuan).toBeNull();
  expect(fin.monthRevYuan).toBeNull();
  expect(fin.lines.join('')).toContain('暂缺');
  expect(fin.lines.join('')).not.toContain('¥');
  expect(fin.situation).toContain('暂缺');
  const ops = J(g, `hq434Report('ops')`);
  expect(ops.storesTotal).toBeNull();
  expect(ops.ordersYesterday).toBeNull();
  expect(ops.lines.join('')).toContain('暂缺');
  const hr = J(g, `hq434Report('hr')`);
  expect(hr.staffRoster).toBeNull();
  expect(hr.storeStaff).toBeNull();
  expect(hr.lines.join('')).toContain('暂缺');
  expect(J(g, `hq434Report('boss')`).ok).toBe(false);
  expect(hasKey(g)).toBe(false);
});

test('指令只记一条：封顶 30、不扣钱不动经营账，坏指令不落键', () => {
  const g = fresh();
  expect(J(g, `hq434LogCommand('boss', '请财务把账对细了')`).ok).toBe(false);
  expect(J(g, `hq434LogCommand('fin', '  ')`).ok).toBe(false);
  expect(hasKey(g)).toBe(false);
  const before = J(g, `({ cash: GAME.state.money.cash,
    journal: GAME.state.money.journal })`);
  const r = J(g, `hq434LogCommand('fin', '请财务把本月账目对细了再报我')`);
  expect(r.ok).toBe(true);
  expect(r.msg).toContain('记下');
  expect(J(g, 'GAME.state.cross.hq434.log')).toEqual([
    { day: 214, role: 'fin', text: '请财务把本月账目对细了再报我' }]);
  for (let i = 0; i < 34; i++) {
    ev(g, `hq434LogCommand('ops', '第${i}句交代')`);
  }
  const log = J(g, 'GAME.state.cross.hq434.log');
  expect(log.length).toBe(30);
  expect(log[0].text).toBe('第33句交代');
  expect(J(g, `({ cash: GAME.state.money.cash,
    journal: GAME.state.money.journal })`)).toEqual(before);
});

test('读档清洗：坏条目与未来日子丢弃、封顶，旧档无键清残留', () => {
  const g = fresh();
  ev(g, `hq434LogCommand('fin', '请财务把本月账目对细了再报我')`);
  const good = Array.from({ length: 40 }, (_, i) =>
    ({ day: 200, role: 'ops', text: '交代' + i }));
  ev(g, `hq434Restore(${JSON.stringify({ v: 1, log: [
    { day: 999, role: 'fin', text: '排到明天的交代' },
    { day: 214, role: '__proto__', text: '坏身份' },
    { day: 214, role: 'fin', text: '' },
    '垃圾', null, ...good] })})`);
  const log = J(g, 'GAME.state.cross.hq434.log');
  expect(log.length).toBe(30);
  expect(log[0].text).toBe('交代0');
  expect(log.some(e => e.day > 214)).toBe(false);
  ev(g, 'hq434Restore(undefined)');
  expect(hasKey(g)).toBe(false);
  ev(g, `hq434LogCommand('hr', '请人力把缺人的店排个先后'); hq434Restore(null);`);
  expect(hasKey(g)).toBe(false);
});

test('总部卡：走进总部看看、按钮够大、摆真数，账暂缺也明说', () => {
  const g = fresh();
  const html = ev(g, 'hq434CardHTML()');
  expect(html).toContain('走进总部看看');
  expect(html).toContain('data-hq434-enter="hq"');
  expect(html).toContain('68');
  expect(html).toContain('min-height:44px');
  expect(html).not.toMatch(/引擎|模型|状态机|LLM|出口|系数|字段/);
  expect(hasKey(g)).toBe(false);
  ev(g, 'GAME.state.stores.total = null; GAME.state.stores.list = null;');
  const html2 = ev(g, 'hq434CardHTML()');
  expect(html2).toContain('暂缺');
  expect(html2).toContain('data-hq434-enter="hq"');
});
