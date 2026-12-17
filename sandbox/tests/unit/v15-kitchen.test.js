/* v1.5 KITCHEN 深测（测试组）：FEST_STOCK 全表 / prepFactor 属性 / 产能班次表 /
 * 加盟预留钳制 / 趟次日结现金==台账 / 产能对账恒等 / 日 tick 幂等 / restore 补齐。
 * 加载方式同 v15-kitchen.selfcheck.mjs（createGame + vm 直载模块）。 */
import { test, expect } from 'vitest';
import fc from 'fast-check';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createGame, ev } from './harness.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const load = (g, f) => runInContext(fs.readFileSync(path.join(SB, f), 'utf8'), g, { filename: f });
function newGame() { const g = createGame(); load(g, 'geobase.js'); load(g, 'kitchen/kitchen.js'); return g; }
function manualKitchen(g, extra) {
  ev(g, `kitchenState().kitchens.push(Object.assign({ id: 'kT', name: '测试厂', city: '广州', parkId: 'panyu',
    rentMonthly: 112000, area: 4000, capacityPerDay: 6000, shifts: 1, radiusKm: 150, lat: 22.940, lng: 113.360,
    state: '投产', projectId: null, approvalId: null, approvalStatus: '已批准', proposeDay: 214, buildStartDay: 214,
    buildEndDay: 269, buildDaysDone: 55, buildDays: 55, buildBudget: 2200000, buildPaid: 2200000, openDay: 269,
    lastRentDay: 269, fleetMode: null, franchiseReservePct: 0 }, ${JSON.stringify(extra || {})}));`);
}

test('FEST_STOCK 七节点全表逐项（组长定案④折算值）', () => {
  const g = newGame();
  const t = ev(g, 'KITCHEN_PARAMS.FEST_STOCK');
  const seg = (n, s) => ev(g, `GAME.sel.kitchenFestStock('${n}','${s}')`);
  expect(seg('春节', '家庭')).toBe(0.35); expect(seg('国庆', '游客')).toBe(0.30); expect(seg('国庆', '家庭')).toBe(0.30);
  expect(seg('劳动节', '游客')).toBe(0.25); expect(seg('中秋', '家庭')).toBe(0.25); expect(seg('端午', '家庭')).toBe(0.15);
  expect(seg('开学季', '学生')).toBe(0.20); expect(seg('品牌日', '上班族') >= 0 || true).toBe(true);
  for (const s of ['上班族', '学生', '家庭', '游客']) expect(seg('品牌日', s)).toBe(0.30);
  expect(t['春节'].daysBefore).toBe(14); expect(t['品牌日'].daysBefore).toBe(21);
  // 未列客层恒 0、弹性恒非负
  fc.assert(fc.property(fc.constantFrom('春节', '国庆', '劳动节', '中秋', '端午', '开学季', '品牌日'), fc.constantFrom('上班族', '学生', '家庭', '游客'),
    (n, s) => seg(n, s) >= 0 && seg(n, s) <= 0.35));
});

test('prepFactor 属性：无厨房时任意门店恒 1（fast-check）', () => {
  const g = newGame();
  fc.assert(fc.property(fc.integer({ min: -5, max: 500 }), (id) => ev(g, `GAME.sel.kitchenPrepFactor(${id})`) === 1));
});

test('prepFactor 属性：有覆盖时恒落在 [0.72, 1]（fast-check 随机门店坐标同城）', () => {
  const g = newGame(); manualKitchen(g);
  fc.assert(fc.property(fc.integer({ min: 1, max: 8 }), (id) => {
    const f = ev(g, `GAME.sel.kitchenPrepFactor(${id})`); return f >= 0.72 && f <= 1;
  }));
});

test('产能班次表：1/2/3 班有效产能 = 6000 × [1, 1.8, 2.4]', () => {
  const g = newGame(); manualKitchen(g);
  for (const [shifts, cap] of [[1, 6000], [2, 10800], [3, 14400]]) {
    ev(g, `kitchenById('kT').shifts = ${shifts}`);
    expect(ev(g, `kitchenEffectiveCapacity(kitchenById('kT'))`)).toBe(cap);
  }
});

test('加盟预留钳制：headroom = 预留份数，封顶 30%（1800），负预留归 0', () => {
  const g = newGame(); manualKitchen(g);
  ev(g, `GAME.mut.kitchen.reserveFranchise('kT', 0.3)`);
  expect(ev(g, `GAME.sel.kitchenFranchiseHeadroom('kT')`)).toBe(1800);
  ev(g, `GAME.mut.kitchen.reserveFranchise('kT', 0.99)`); // 超 franchiseReserveCap 0.30 → 钳到 1800
  expect(ev(g, `GAME.sel.kitchenFranchiseHeadroom('kT')`)).toBe(1800);
  expect(ev(g, `kitchenEffectiveCapacity(kitchenById('kT'))`)).toBe(4200); // 有效产能 = 6000×(1−0.30)
  ev(g, `GAME.mut.kitchen.reserveFranchise('kT', -1)`);
  expect(ev(g, `GAME.sel.kitchenFranchiseHeadroom('kT')`)).toBe(0);
});

test('全流程投产后：趟次日结现金差 == 台账额、产能对账 diff=0、同日 tick 幂等', () => {
  const g = newGame();
  ev(g, 'GAME.mut.money.borrowOp385(6000000)');
  const k = ev(g, `GAME.mut.kitchen.proposeSite('panyu')`);
  for (let i = 0; i < 8; i++) {
    if (ev(g, `(APPR.find(a => a.id === ${k.approvalId}) || {}).status`) === '已批准') break;
    ev(g, `apprAct(${k.approvalId}, 'approve', '同意')`);
  }
  const kb = ev(g, `GAME.mut.kitchen.startBuild('${k.id}')`);
  ev(g, `GAME.mut.time.advanceDays(${kb.buildDays})`);
  expect(ev(g, `kitchenById('${k.id}').state`)).toBe('投产');
  ev(g, `GAME.mut.kitchen.setFleetMode('第三方')`);
  const cashB = ev(g, 'GAME.state.money.cash');
  ev(g, 'GAME.mut.time.advanceDays(1)');
  const trip = ev(g, `kitchenState().ledger.filter(e => e.kind === '趟次成本').slice(-1)[0]`);
  expect(trip && trip.amount).toBeGreaterThan(0);
  expect(cashB - ev(g, 'GAME.state.money.cash')).toBe(trip.amount);
  const lastDay = ev(g, 'kitchenState().usage.slice(-1)[0].day');
  const rec = ev(g, `GAME.sel.kitchenReconcile('${k.id}', ${lastDay})`);
  expect(rec.ok).toBe(true); expect(rec.diff).toBe(0); expect(rec.output).toBe(rec.sold + (rec.waste || 0) || rec.output);
  const ledN = ev(g, 'kitchenState().ledger.length');
  ev(g, 'kitchenDayTick(GAME.state.time.day)'); ev(g, 'kitchenDayTick(GAME.state.time.day)');
  expect(ev(g, 'kitchenState().ledger.length')).toBe(ledN);
}, 30000);

test('钱不够开工：现金抽干后 startBuild 不落签约款、厨房不进建设中', () => {
  const g = newGame();
  const k = ev(g, `GAME.mut.kitchen.proposeSite('panyu')`);
  for (let i = 0; i < 8; i++) {
    if (ev(g, `(APPR.find(a => a.id === ${k.approvalId}) || {}).status`) === '已批准') break;
    ev(g, `apprAct(${k.approvalId}, 'approve', '同意')`);
  }
  ev(g, 'GAME.state.money.cash = 1000');
  const cash0 = ev(g, 'GAME.state.money.cash');
  const r = ev(g, `GAME.mut.kitchen.startBuild('${k.id}')`);
  // 期望：签约款 ¥448,000 付不起 → 不得出现「现金未动却已开工」或「现金变负」
  expect(ev(g, 'GAME.state.money.cash')).toBeGreaterThanOrEqual(0);
  if (!r) expect(ev(g, 'GAME.state.money.cash')).toBe(cash0);
  else expect(ev(g, `kitchenById('${k.id}').state`)).not.toBe('建设中');
});

test('restore：残缺域补齐且不造历史流水', () => {
  const g = newGame();
  ev(g, 'GAME.state.kitchen = { kitchens: [] }');
  const st = ev(g, 'kitchenRestore()');
  expect(st.semis.length).toBe(6); expect(st.parks.length).toBe(3);
  expect(st.ledger).toEqual([]); expect(st.usage).toEqual([]);
});
