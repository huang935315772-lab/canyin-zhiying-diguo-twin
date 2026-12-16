/* v3.57 深查回归：水电不退虚构计提、新店不追溯、坏档对账、原型键 */
import { test, expect } from 'vitest';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ev } from './harness.js';
import { createGameWithNewMods } from './newmods-harness.js';
const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const load = (g, f) => runInContext(fs.readFileSync(path.join(SB, f), 'utf8'), g, { filename: f });
function J(g, code) { return JSON.parse(ev(g, `JSON.stringify(${code})`)); }
function fresh() {
  const g = createGameWithNewMods();
  load(g, 'ledger.js'); load(g, 'utility354.js'); load(g, 'cost354.js');
  ev(g, `GAME.state.stores.list=[{id:1,name:'广州1店',city:'广州',kind:'粉面',area:180,health:80,revenue:20000,staff:12,status:'营业中'}];
  GAME.state.money.cash=900000; GAME.state.money.journal=[]; GAME.state.money.openingC=90000000; LEDGER.ensure();`);
  return g;
}
test('账单全额付不造钱：付后现金只减不增', () => {
  const g = fresh();
  ev(g, `utility354Do('start'); gDay+=29; GAME.state.time.day=gDay; utility354Do('issue','1');`);
  const bill = J(g, 'utility354View().bills[0]');
  expect(bill.diffYuan).toBe(bill.totalYuan);
  expect(bill.accruedYuan).toBe(0);
  const before = ev(g, 'GAME.state.money.cash');
  ev(g, `utility354Do('pay','${bill.id}')`);
  expect(ev(g, 'GAME.state.money.cash')).toBe(before - bill.totalYuan);
});
test('新店入列不追溯出账', () => {
  const g = fresh();
  ev(g, `utility354Do('start'); gDay+=100; GAME.state.time.day=gDay;
    GAME.state.stores.list.push({id:9,name:'新店',city:'广州',kind:'粉面',area:180,health:80,revenue:20000,staff:12,status:'营业中'});`);
  const r = J(g, 'utility354Tick()');
  const bills = J(g, 'utility354View().bills');
  expect(bills.filter(b => String(b.storeId) === '9')).toEqual([]);
  expect(r.issued).toBeGreaterThanOrEqual(0);
});
test('坏档 accrued 一亿不退钱、行金额按用量重算', () => {
  const g = fresh();
  ev(g, `utility354Restore({v:1,seq:1,engagedDay:1,stores:{},log:[],stats:{},
    bills:[{id:'util354-1',storeId:1,storeName:'广州1店',periodStartDay:1,periodEndDay:1,
    issuedDay:1,dueDay:9999,status:'unpaid',accruedYuan:100000000,
    lines:[{kind:'water',usage:10,amountYuan:0}]}]});`);
  const b = J(g, 'utility354View().bills[0]');
  expect(b.accruedYuan).toBe(0);
  expect(b.diffYuan).toBe(b.totalYuan);
  expect(b.totalYuan).toBeGreaterThan(0);
  expect(b.totalYuan).toBeLessThan(1000);
});
test('原型键流水不误判成本已知', () => {
  const g = fresh();
  ev(g, `GAME.state.money.journal=[{day:GAME.state.time.day,acct:'__proto__',amountC:-100,bizRef:{type:'store',id:1}}];`);
  const v = J(g, 'cost354View(1)');
  expect(v.store.known).toBe(false);
});
test('ui357 样式含焦点圈与减少动态', () => {
  const g = fresh(); load(g, 'ui-deep-v357.js');
  const css = ev(g, 'UI357_CSS');
  expect(css).toContain('focus-visible');
  expect(css).toContain('prefers-reduced-motion');
  expect(css).toContain('min-width:44px');
});
