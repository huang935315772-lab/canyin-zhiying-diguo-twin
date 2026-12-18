/* v4.25 业务链修复回归：P2-1 截断/超限 incomplete 明说 /
 * P2-2 退款净额冲减 deduct·food·monthRev（含 refund 科目与
 * 冲销词，退款出账进花费）/ P2-3 incomplete 不封死 calm 店 /
 * P2-4 review 聚合计数防 entryCap 丢 / P3-6 cap 抬升一致与
 * rate<0.1% 显示。 */
import { test, expect } from 'vitest';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ev } from './harness.js';
import { createGameWithNewMods } from './newmods-harness.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const load = (g, f) => runInContext(fs.readFileSync(path.join(SB, f), 'utf8'), g, { filename: f });
const J = (g, code) => JSON.parse(ev(g, `JSON.stringify(${code})`));
function fresh(journal, extra = ['chain424a.js']) {
  const g = createGameWithNewMods();
  load(g, 'ledger.js');
  for (const f of extra) load(g, f);
  ev(g, `GAME.state.money.cash = 5000000;
    GAME.state.time.day = 214; gDay = 214;
    GAME.state.stores.list = [{ id: 1, name: '行无疆·天河店', status: '营业中',
      rating: 4.3, health: 82, revenue: 8000,
      lastDay: { revenue: 8600, orders: 240, netProfit: 1200 } }];
    GAME.state.money.journal = ${JSON.stringify(journal)};`);
  return g;
}
const rev = { day: 212, acct: 'rev_store', amountC: 20000000,
  memo: '门店营收', bizRef: { type: 'store', id: 1 } };
const je = (memo, amountC, acct = 'misc') =>
  ({ day: 213, acct, amountC, memo, bizRef: { type: 'store', id: 1 } });

test('P2-1 流水截断置 incomplete 并明说，照半截账不办 heavy', () => {
  const g = fresh([]);
  ev(g, `GAME.state.money.journal = [];
    for (let i = 0; i < 20000; i++) GAME.state.money.journal.push(
      { day: 213, acct: 'misc', amountC: -100, memo: '杂项',
        bizRef: { type: 'store', id: 99 } });
    GAME.state.money.journal.push(${JSON.stringify(rev)},
      ${JSON.stringify(je('自助结账机维保', -1600000))});`);
  const v = J(g, 'chain424aView(1)');
  expect(v.sel.incomplete).toBe(true);
  expect(v.missing.join('') + v.sel.missing.join('')).toMatch(/截断|没读完/);
  expect(v.steps.prep.can).toBe(false);
});

test('P2-1 单笔超限置 incomplete 并明说，不静默丢', () => {
  const g = fresh([rev, je('自助结账机维保', -1600000),
    je('自助结账机维保大额', -2000000000000)]);
  const v = J(g, 'chain424aView(1)');
  expect(v.sel.incomplete).toBe(true);
  expect(v.missing.join('') + v.sel.missing.join('')).toMatch(/超限|过大|没读完/);
  expect(v.steps.prep.can).toBe(false);
});

test('P2-2 退款净额冲减 deduct/food/monthRev（refund 科目+冲销词）', () => {
  const g = fresh([rev,
    je('自助结账机维保', -1600000),
    je('自助结账机退款', 300000),
    je('食材进货', -8000000, 'food'),
    je('食材退款', 1000000, 'food'),
    je('门店营收冲销', -2000000, 'rev_store'),
    je('顾客退款', -500000, 'refund')]);
  const sel = J(g, 'chain424aView(1)').sel;
  expect(sel.deductYuan).toBe(13000);
  expect(sel.refundYuan).toBe(3000);
  expect(sel.foodYuan).toBe(70000);
  expect(sel.monthRevYuan).toBe(175000);
  expect(sel.ratePct).toBe(7.4);
});

test('P2-2 冲销进账冲减花费、负额退款不进花费且不双计营收', () => {
  let g = fresh([rev, je('自助结账机维保', -1600000),
    je('自助结账机维保冲销', 100000),
    je('食材进货', -8000000, 'food'),
    je('食材进货冲销', 1000000, 'misc')]);
  let sel = J(g, 'chain424aView(1)').sel;
  expect(sel.deductYuan).toBe(15000);
  expect(sel.foodYuan).toBe(70000);
  g = fresh([rev, je('自助结账机维保', -1600000),
    je('自助结账机退款', -200000, 'refund'),
    je('食材进货', -8000000, 'food'),
    je('食材退款', -400000, 'refund')]);
  sel = J(g, 'chain424aView(1)').sel;
  expect(sel.deductYuan).toBe(16000); // v4.29负额退款不进花费
  expect(sel.foodYuan).toBe(80000);
  expect(sel.monthRevYuan).toBe(200000);
});

test('P2-2 花费全额退回净额归零转 calm，不恒死', () => {
  const g = fresh([rev, je('自助结账机维保', -300000),
    je('自助结账机退款', 300000)]);
  const v = J(g, 'chain424aView(1)');
  expect(v.sel.phase).toBe('calm');
  expect(v.sel.deductYuan).toBeNull();
  expect(v.sel.refundYuan).toBe(3000);
  expect(v.steps.prep.can).toBe(true);
});

test('P2-3 incomplete 不整月封死 calm 店，heavy 仍不办', () => {
  let g = fresh([rev]);
  ev(g, 'GAME.state.money.journalDroppedDay = 212;');
  let v = J(g, 'chain424aView(1)');
  expect(v.sel.incomplete).toBe(true);
  expect(v.sel.phase).toBe('calm');
  expect(v.sel.canHelp).toBe(true);
  expect(v.steps.prep.can).toBe(true);
  expect(J(g, `chain424aHelp(1,'prep')`).needConfirm).toBe(true);
  const r = J(g, `chain424aHelp(1,'prep',true)`);
  expect(r.ok).toBe(true);
  expect(ev(g, 'GAME.state.money.cash')).toBeLessThan(5000000);
  g = fresh([rev, je('自助结账机维保', -1600000)]);
  ev(g, 'GAME.state.money.journalDroppedDay = 212;');
  v = J(g, 'chain424aView(1)');
  expect(v.sel.phase).toBe('heavy');
  expect(v.steps.prep.can).toBe(false);
  expect(v.steps.prep.why).toContain('半截账');
});

test('P2-4 review 聚合计数防 entryCap 丢，截断落档后仍数全', () => {
  const g = fresh([rev]);
  ev(g, `GAME.state.money.journalDroppedDay = 214;
    GAME.state.cross.chain424a = { v: 1, seq: 200, engagedDay: 214,
      stores: {}, entries: [] };
    for (let i = 1; i <= 100; i++) {
      for (const [day, ymd, seq] of [[214, '20261203', i],
          [184, '20261103', 100 + i]]) {
        GAME.state.cross.chain424a.entries.push({
          kind: 'prep', storeId: String(i), storeName: '店' + i,
          phaseBefore: 'calm', deductYuanBefore: null,
          deductCountBefore: null, ratePctBefore: null,
          monthRevYuanBefore: 200000, dailyRevBefore: 8600,
          ordersBefore: 240, basisYuan: 8600,
          baseYuan: 900, subYuan: 300, totalYuan: 1200,
          day: day, basis: '',
          docNo: 'ZZ-' + ymd + '-' + String(seq).padStart(3, '0') });
      }
    }`);
  let v = J(g, 'chain424aView(1)');
  expect(v.history.length).toBeLessThan(200);
  expect(v.review.recent.count).toBe(100);
  expect(v.review.earlier.count).toBe(100);
  expect(v.review.earlier.totalYuan).toBe(120000);
  /* 清洗落档（entries 已截断、聚合留存）后再看，计数不缩水 */
  ev(g, 'chain424aRestore(GAME.state.cross.chain424a);');
  v = J(g, 'chain424aView(1)');
  expect(v.review.recent.count).toBe(100);
  expect(v.review.earlier.count).toBe(100);
  expect(v.review.earlier.totalYuan).toBe(120000);
});

test('P2-4 旧链 review 聚合计数同样不丢（383a）', () => {
  const g = fresh([], ['chain383a.js']);
  ev(g, `GAME.state.money.journalDroppedDay = 214;
    GAME.state.cross.chain383a = { v: 1, seq: 3, engagedDay: 214,
      stores: {}, entries: [],
      agg: [
        { docNo: 'WX-20261203-001', day: 214, totalYuan: 1000 },
        { docNo: 'WX-20261203-002', day: 213, totalYuan: 2000 },
        { docNo: 'WX-20261203-003', day: 100, totalYuan: 4000 }] };`);
  const v = J(g, 'chain383aView(1)');
  expect(v.review.recent.count).toBe(2);
  expect(v.review.recent.totalYuan).toBe(3000);
});

test('P3-6 cap 抬升一致：大额营收/花费照读照办照留档', () => {
  const g = fresh([
    je('门店营收', 9000000000, 'rev_store'),
    je('自助结账机维保', -450000000)]);
  const v = J(g, 'chain424aView(1)');
  expect(v.sel.monthRevYuan).toBe(90000000);
  expect(v.sel.deductYuan).toBe(4500000);
  expect(v.sel.ratePct).toBe(5);
  expect(v.sel.incomplete).toBe(false);
  expect(v.steps.prep.can).toBe(true);
  J(g, `chain424aHelp(1,'prep')`);
  expect(J(g, `chain424aHelp(1,'prep',true)`).ok).toBe(true);
  expect(J(g, 'chain424aView(1)').history).toHaveLength(1);
});

test('P3-6 rate<0.1% 显示 <0.1% 不摆 0%', () => {
  const g = fresh([rev, je('自助结账机维保', -4000)]);
  const v = J(g, 'chain424aView(1)');
  expect(v.sel.phase).toBe('paying');
  expect(v.sel.ratePct).toBe(0);
  expect(v.sel.rateTxt).toBe('<0.1%');
  const txt = v.chain.map(s => s.text + s.value).join('') + v.text;
  expect(txt).toContain('<0.1%');
  expect(txt).not.toContain('约 0%');
});

test('抽样同病：418a 退款净额、410a incomplete calm、394b 营收冲销', () => {
  let g = fresh([rev, je('音响维保', -1600000), je('音响退款', 300000)],
    ['chain418a.js']);
  expect(J(g, 'chain418aView(1)').sel.deductYuan).toBe(13000);
  g = fresh([rev], ['chain410a.js']);
  ev(g, 'GAME.state.money.journalDroppedDay = 212;');
  expect(J(g, 'chain410aView(1)').steps.prep.can).toBe(true);
  g = fresh([rev, je('门店营收冲销', -2000000, 'rev_store'),
    je('顾客退款', -500000, 'refund')], ['chain394b.js']);
  expect(J(g, 'chain394bView(1)').sel.monthRevYuan).toBe(175000);
});
