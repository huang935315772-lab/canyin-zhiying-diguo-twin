/* twin v3.54 · 门店成本结构骨架（cost354.js）：单店读总账流水
 * 里挂店号的科目，收入 − 变动（食材/水电）− 固定半固定（租
 * 金/人工）− 期间（退款/税费）= 经营利润逐分成立；押金买铺
 * 借款利息不进经营利润；没认到的科目明说暂缺不摆零；水电账
 * 单只对照不另加（防双计）；公司层认 finMonthPL 拆分且与净
 * 利润逐分对上才摆；只看不落键不动账。 */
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

/* 游戏日 214 = 2026年12月3日；流水都记在 2026-12，金额分。 */
function fresh() {
  const g = createGameWithNewMods();
  load(g, 'cost354.js');
  ev(g, `GAME.state.stores.list = [
    { id: 1, name: '行无疆·广州1店', city: '广州', zone: '天河', status: '营业中' },
    { id: 2, name: '行无疆·深圳1店', city: '深圳', zone: '南山', status: '营业中' }
  ];
  GAME.state.money.cash = 500000;
  GAME.state.money.journal = [
    { day: 212, acct: 'rev_store', amountC: 10000000, bizRef: { type: 'store', id: 1 } },
    { day: 213, acct: 'rev_dlv', amountC: 2000000, bizRef: { type: 'store', id: 1 } },
    { day: 212, acct: 'food', amountC: -3800000, bizRef: { type: 'store', id: 1 } },
    { day: 213, acct: 'util', amountC: -720000, bizRef: { type: 'store', id: 1 } },
    { day: 212, acct: 'rent', amountC: -900000, bizRef: { type: 'store', id: 1 } },
    { day: 213, acct: 'labor', amountC: -1500000, bizRef: { type: 'store', id: 1 } },
    { day: 214, acct: 'refund', amountC: -30000, bizRef: { type: 'store', id: 1 } },
    { day: 214, acct: 'tax', amountC: -200000, bizRef: { type: 'store', id: 1 } },
    { day: 214, acct: 'misc', amountC: 5000000, bizRef: { type: 'store', id: 1 } },
    { day: 214, acct: 'capex', amountC: -8000000, bizRef: { type: 'store', id: 1 } },
    { day: 214, acct: 'rev_store', amountC: 9999999, bizRef: { type: 'store', id: 2 } },
    { day: 180, acct: 'rev_store', amountC: 7777777, bizRef: { type: 'store', id: 1 } }
  ];`);
  return g;
}
const snap = g => J(g, `({ cash: GAME.state.money.cash,
  journal: GAME.state.money.journal, stores: GAME.state.stores.list,
  cross: GAME.state.cross || null })`);

test('单店公式逐分成立：收入−变动−固定半固定−期间=经营利润，别店别月不串', () => {
  const g = fresh();
  const v = J(g, `cost354StoreView(1, { ym: '2026-12' })`);
  expect(v.known).toBe(true);
  expect(v.revC).toBe(12000000);
  expect(v.variable.totalC).toBe(4520000); // 食材 380万分 + 水电 72万分
  expect(v.fixed.totalC).toBe(2400000);    // 租金 90万分 + 人工 150万分
  expect(v.period.totalC).toBe(230000);    // 退款 3万分 + 税费 20万分
  expect(v.profitC).toBe(12000000 - 4520000 - 2400000 - 230000);
  expect(v.profitPct).toBe(40.4);
  expect(v.entries).toBe(8);
  expect(v.coverTxt).toContain('2026年12月1日');
  expect(v.missing).toEqual(['包装', '支付手续费', '设备折旧', '网络费']);
});

test('押金买铺类流水不进经营利润，只报笔数与金额', () => {
  const g = fresh();
  const v = J(g, `cost354StoreView(1, { ym: '2026-12' })`);
  expect(v.excluded).toEqual({ n: 2, amtC: -3000000 });
  const html = ev(g, `cost354CardHTML(1)`);
  expect(html).toContain('不是本月经营成本，没算进经营利润');
});

test('没认到的科目明说暂缺不摆零；整月无流水整卡暂缺不编数', () => {
  const g = fresh();
  ev(g, `GAME.state.money.journal = GAME.state.money.journal.filter(
    e => e.acct !== 'util' && e.acct !== 'labor')`);
  const v = J(g, `cost354StoreView(1, { ym: '2026-12' })`);
  expect(v.variable.rows.find(r => r.acct === 'util').amtC).toBeNull();
  expect(v.fixed.rows.find(r => r.acct === 'labor').amtC).toBeNull();
  expect(ev(g, `cost354CardHTML(1)`)).toContain('暂缺');
  const empty = J(g, `cost354StoreView(2, { ym: '2026-11' })`);
  expect(empty.known).toBe(false);
  expect(empty.note).toContain('暂缺');
});

test('水电账单只对照不另加：挂上账单利润一分不变', () => {
  const g = fresh();
  const before = J(g, `cost354StoreView(1, { ym: '2026-12' })`);
  expect(before.bill.has).toBe(false);
  ev(g, `window.__utility354Bill = function () {
    return { total: 7200, status: 'unpaid',
      items: { electric: { amount: 5000 }, water: { amount: 2200 } } };
  };`);
  const after = J(g, `cost354StoreView(1, { ym: '2026-12' })`);
  expect(after.bill.has).toBe(true);
  expect(after.bill.totalC).toBe(720000);
  expect(after.profitC).toBe(before.profitC);
  expect(after.variable.totalC).toBe(before.variable.totalC);
  expect(ev(g, `cost354CardHTML(1)`)).toContain('不另加一遍');
});

test('公司层认当月损益拆分：分类归位且与净利润逐分对上才摆', () => {
  const g = fresh();
  ev(g, `finMonthPL = function () { return { ym: '2026-12', partial: false,
    revC: 20000000, netC: 6000000, rows: [
      { key: 'food', label: '食材成本', amtC: 7600000 },
      { key: 'labor', label: '人力成本', amtC: 3000000 },
      { key: 'rent', label: '租金物业', amtC: 1800000 },
      { key: 'util', label: '水电燃气', amtC: 1200000 },
      { key: 'other', label: '其他运营', amtC: 300000 },
      { key: 'tax', label: '税费', amtC: 100000 } ] }; };`);
  const v = J(g, `cost354CompanyView({ ym: '2026-12' })`);
  expect(v.known).toBe(true);
  expect(v.variable.totalC).toBe(7600000 + 1200000 + 300000);
  expect(v.fixed.totalC).toBe(1800000 + 3000000);
  expect(v.period.totalC).toBe(100000);
  expect(v.profitC).toBe(6000000);
});

test('公司账只有汇总或对不上：明说暂缺，不编拆分', () => {
  const g = fresh();
  ev(g, `finMonthPL = function () { return { ym: '2026-12', partial: true,
    revC: 20000000, netC: 6000000 }; };`);
  const partial = J(g, `cost354CompanyView({ ym: '2026-12' })`);
  expect(partial.known).toBe(false);
  expect(partial.note).toContain('暂缺');
  ev(g, `finMonthPL = function () { return { ym: '2026-12', partial: false,
    revC: 20000000, netC: 1, rows: [
      { key: 'food', label: '食材成本', amtC: 100 } ] }; };`);
  const bad = J(g, `cost354CompanyView({ ym: '2026-12' })`);
  expect(bad.known).toBe(false);
  expect(bad.note).toContain('对不上');
});

test('只看不落键不动账：看卡、切店都不改现金流水门店', () => {
  const g = fresh();
  const before = snap(g);
  const html = ev(g, `cost354CardHTML(1)`);
  expect(html).toContain('门店成本结构');
  expect(html).toContain('经营利润');
  expect(html).toContain('包装、支付手续费、设备折旧、网络费');
  expect(html).toContain('min-height:44px');
  expect(html).not.toMatch(/引擎|模型|状态机|LLM|工作台皮肤/);
  J(g, `cost354View(2)`);
  expect(snap(g)).toEqual(before);
  expect(ev(g, `!!(GAME.state.cross && GAME.state.cross.cost354)`)).toBe(false);
});
