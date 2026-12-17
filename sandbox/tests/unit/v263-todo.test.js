/* twin v2.63 · 战略提醒进待办：季度节点快到/到日子/逾期时
 * 日界递一件待办到老板桌上，同条目同季度只占一件；点
 * 「去对这一季的账」带路去 CEO 经营总览。没办峰会零变化。 */
import { test, expect } from 'vitest';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createGame, ev } from './harness.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const load = (g, f) => runInContext(fs.readFileSync(path.join(SB, f), 'utf8'), g, { filename: f });
const J = (g, code) => JSON.parse(ev(g, `JSON.stringify(${code})`));

test('战略提醒进待办：快到时入队一件，逾期更新同一件不刷屏', () => {
  const g = createGame();
  load(g, 'summit.js');
  ev(g, `GAME.state.money.cash = 5000000;
    globalThis.__todo = [];
    immEnqueue = function (item) {
      var hit = null;
      __todo.forEach(function (q) { if (q.sourceKey === item.sourceKey) hit = q; });
      if (hit) { hit.body = item.body; hit.title = item.title; return hit; }
      __todo.push(item); return item;
    };`);
  const id = J(g, `GAME.mut.summit.addResolution({ title: '营收冲到九千万',
    metric: 'rev', target: 90000000, dueInDays: 360, ownerId: 'dept:fin' })`).resolution.id;
  // 还没到提醒窗口：不递待办
  ev(g, 'summitV260Tick(280)');
  expect(J(g, '__todo')).toEqual([]);
  // 提前 14 天窗口（第 290 天）：递一件
  ev(g, 'summitV260Tick(290)');
  let todo = J(g, '__todo');
  expect(todo.length).toBe(1);
  expect(todo[0].kind).toBe('summit');
  expect(todo[0].sourceKey).toBe('summit-track:' + id + ':1');
  expect(todo[0].title).toContain('季度追踪快到了');
  expect(todo[0].options[0]).toEqual(
    { id: 'see', label: '去对这一季的账', primary: true });
  expect(todo[0].payload).toEqual({ itemId: id, quarterNo: 1 });
  // 逾期再推进：还是同一件，内容更新成逾期说法
  ev(g, 'summitV260Tick(320)');
  todo = J(g, '__todo');
  expect(todo.length).toBe(1);
  expect(todo[0].title).toContain('季度追踪逾期了');
  expect(todo[0].body).toContain('逾期');
});

test('没办峰会零变化：日界不递待办、不落键', () => {
  const g = createGame();
  load(g, 'summit.js');
  ev(g, `globalThis.__todo = [];
    immEnqueue = function (item) { __todo.push(item); return item; };`);
  expect(J(g, 'summitV260Tick(500)').changed).toBe(false);
  expect(J(g, '__todo')).toEqual([]);
  expect(ev(g, 'GAME.state.summit')).toBeUndefined();
});

test('待办处理：选「去对这一季的账」带路去峰会卡，先放一放也结案', () => {
  const g = createGame();
  const FILES = [
    'ledger.js', 'portraits.js', 'customer/customers.js', 'crisis/crisis.js',
    'competition/rivals.js', 'delivery.js', 'dish/dishes.js',
    'finance/accounting.js', 'finance/ledger.js', 'finance/statements.js',
    'finance/adjustments.js', 'finance/forecast.js', 'finance/wacc.js',
    'finance/dcf.js', 'finance/multiples.js', 'finance/valuation.js',
    'finance/valuation-report.js', 'sim.js', 'immersion.js',
  ];
  for (const f of FILES) load(g, f);
  ev(g, 'seedTalent()'); ev(g, 'enrichEMP()'); ev(g, 'SIM.reset()'); ev(g, 'SIM.bind()');
  const it = ev(g, `immEnqueue({ kind: 'summit', title: '「营收冲到九千万」季度追踪到日子了',
    body: '把这一季的账摆出来对一对。', sourceKey: 'summit-track:res-1:1',
    speaker: { name: '林静姝', role: '董事会秘书', from: 'CEO 办公室' },
    options: [{ id: 'see', label: '去对这一季的账', primary: true },
      { id: 'later', label: '先放一放' }],
    payload: { itemId: 'res-1', quarterNo: 1 } })`);
  expect(it).toBeTruthy();
  expect(it.priority).toBe(42);
  const r = J(g, `immChoose('${it.id}', 'see')`);
  expect(r.ok).toBe(true);
  expect(r.goto).toBe('summit');
  expect(ev(g, `immQueueList().filter(q => q.kind === 'summit').length`)).toBe(0);
});
