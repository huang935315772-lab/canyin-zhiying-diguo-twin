/* twin v4.37 全面深查回归：组合摘要双计、批次剩量封顶、
 * 口径冒充（堂食/有档案/报人数分母）、对方暂缺、空表暂缺。 */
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
function base() {
  const g = createGameWithNewMods();
  load(g, 'ledger.js');
  ev(g, `
  GAME.state.money.cash = 5000000;
  GAME.state.time.day = 214; GAME.state.time.min = 750;
  GAME.state.stores.total = 68;
  GAME.state.stores.list = [
    { id: 1, name: '行无疆·天河店', city: '广州', status: '营业中',
      staff: 14, rating: 4.6, lastDay: { orders: 320, revenue: 8600 } },
    { id: 2, name: '行无疆·北京1店', city: '北京', status: '营业中',
      rating: 4.2, lastDay: { orders: 200, revenue: 4800 } }
  ];
  GAME.state.money.journalDroppedDay = 0;`);
  return g;
}

test('组合摘要不双计：洗菜机顺带门封条只算洗菜机，冷机组顺带拌馅机不算搅拌机', () => {
  const g = base();
  load(g, 'chain435.js'); load(g, 'chain436.js'); load(g, 'chain432.js');
  ev(g, `GAME.state.money.journal = [
    { day: 213, acct: 'misc', amountC: -500000,
      memo: '洗菜机维保顺带换门封条', bizRef: { type: 'store', id: 1 } },
    { day: 213, acct: 'misc', amountC: -300000,
      memo: '冷机组维保顺带拌馅机检修', bizRef: { type: 'store', id: 1 } },
    { day: 213, acct: 'misc', amountC: -200000,
      memo: '临期食材先用调拨', bizRef: { type: 'store', id: 1 } },
    { day: 212, acct: 'rev_store', amountC: 20000000,
      memo: '门店营收', bizRef: { type: 'store', id: 1 } }
  ];`);
  expect(J(g, 'chain436View(1)').sel.deductYuan).toBe(5000);
  expect(J(g, 'chain435View(1)').sel.deductYuan || 0).toBe(0);
  expect(J(g, 'chain432View(1)').sel.deductYuan || 0).toBe(0);
  /* 临期调拨不是食材对照 */
  expect(J(g, 'chain436View(1)').sel.foodYuan || 0).toBe(0);
});

test('批次剩量照仓里现有量封顶分摊，采购价缺失标注，店名带出', () => {
  const g = base();
  load(g, 'batch436.js');
  ev(g, `
  GAME.state.inventory.items = [
    ['五花肉（冷鲜）', '120 斤', '30 斤', 4, '正常'],
    ['鸡蛋', '300 个', '40 个', 7.5, '正常']
  ];
  GAME.state.cross = GAME.state.cross || {};
  GAME.state.cross.supply356 = { v: 1, orders: [
    { docNo: 'CG-1', storeId: 1, inv: '五花肉（冷鲜）', supName: '广州鲜供',
      qty: 100, unitPrice: 17.5, day: 209, arriveDay: 211 },
    { docNo: 'CG-2', storeId: 1, inv: '五花肉（冷鲜）', supName: '广州鲜供',
      qty: 80, unitPrice: 18, day: 211, arriveDay: 213 },
    { docNo: 'CG-3', storeId: 2, inv: '鸡蛋', supName: '城南蛋行',
      qty: 400, unitPrice: 0, day: 203, arriveDay: 205 }
  ] };
  GAME.state.dishes = { stockUse: { '五花肉（冷鲜）': 25 } };
  GAME.state.money.journal = [];`);
  const v = J(g, 'batch436View()');
  const pork = v.rows.find(r => r.inv === '五花肉（冷鲜）');
  const remainSum = pork.batches.reduce((a, b) => a + b.remainQty, 0);
  expect(remainSum).toBeLessThanOrEqual(120);
  expect(pork.batches[0].storeTxt).toContain('天河店');
  const egg = v.rows.find(r => r.inv === '鸡蛋');
  expect(egg.batches[0].remainQty).toBeLessThanOrEqual(300);
  expect(egg.batches[0].priceTxt).toContain('不是采购价');
  expect(pork.use.txt).toContain('昨日配方耗用');
  expect(pork.use.txt).not.toContain('实际比标准');
});

test('总部汇报口径：堂食、有档案、报人数分母、空库存暂缺', () => {
  const g = base();
  load(g, 'scene3d-entry-ops.js'); load(g, 'hqwalk434.js');
  ev(g, `
  GAME.state.employees = { list: [{ id: 'e1', status: '在职' }] };
  GAME.state.inventory = { items: [], orders: [] };
  GAME.state.money.journal = [
    { day: 213, acct: 'rev_store', amountC: 12000000, memo: '门店营收',
      bizRef: { type: 'store', id: 1 } }
  ];`);
  const fin = J(g, "hq434Report('fin')");
  expect(fin.lines.join('')).toContain('堂食营收流水');
  expect(fin.lines.join('')).toContain('有档案的营业中 2 家');
  const ops = J(g, "hq434Report('ops')");
  expect(ops.answers.orders).toContain('有档案的店');
  expect(ops.answers.orders).toContain('2 家店报了单量');
  expect(ops.lines.join('')).toContain('库存暂缺');
  const hr = J(g, "hq434Report('hr')");
  /* 只有 1 家报了 14 人，均值分母是 1 不是营业中 2 家 */
  expect(hr.answers.storeStaff).toContain('平均每家约 14 人');
});

test('流水对方认不出明说暂缺，店名不覆盖借款归属，同店流水不称上下游', () => {
  const g = base();
  load(g, 'trace435.js');
  ev(g, `GAME.state.money.journal = [
    { day: 213, acct: 'tax', amountC: -100000, memo: '缴纳税费',
      bizRef: { type: 'tax', id: 't1' } },
    { day: 213, acct: 'loan', amountC: 5000000,
      memo: '银行放款 行无疆·天河店', bizRef: { type: 'loan', id: 'L1' } },
    { day: 212, acct: 'rev_store', amountC: 1000000, memo: '门店营收',
      bizRef: { type: 'store', id: 1 } },
    { day: 213, acct: 'misc', amountC: -50000, memo: '门店杂费',
      bizRef: { type: 'store', id: 1 } }
  ];`);
  const v = J(g, 'trace435View()');
  const tax = v.rows.find(r => r.memo === '缴纳税费');
  expect(tax.who).toContain('暂缺');
  expect(tax.chainTxt).not.toContain('→ 总部');
  const loan = v.rows.find(r => r.memo.includes('银行放款'));
  expect(loan.who).toBe('银行借款那头');
  const html = ev(g, 'trace435CardHTML()');
  expect(html).not.toContain('上游关联');
  expect(html).not.toContain('亲手干预');
});
