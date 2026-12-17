/* v2.83 系统组 B 遗留收尾两项：
 * ① 中央厨房展示读口孤儿挂界面——节日备货 / 出货对账此前没露面，
 *    排产留痕（kitchenV246Overview 的 prodRecords）与定期审核到期
 *    自动派人还是只提醒（kitchenQualityOverview 的 autoAudit）是总览口
 *    里唯一没露面的部分，其余（排产/温控/分级、审核细账/星级/追溯）
 *    已在各页摆着不重复；半成品目录已露面，改走 kitchenSemis 读口。
 * ② 企业档案 histMonthDrill 挂界面——历年的账逐月给「看细账」入口，
 *    点开逐科目看，缺的标暂缺不编。
 * 全部只读：渲染不动现金、不动账目状态；空态说人话。 */
import { test, expect } from 'vitest';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createGame, ev, put } from './harness.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const load = (g, f) => runInContext(fs.readFileSync(path.join(SB, f), 'utf8'), g, { filename: f });
const src = f => fs.readFileSync(path.join(SB, f), 'utf8');
const fakeBody = () => ({ innerHTML: '', querySelectorAll: () => [] });

function kitchenGame() {
  const g = createGame(); load(g, 'geobase.js'); load(g, 'kitchen/kitchen.js');
  return g;
}
function manualKitchen(g) {
  ev(g, `kitchenState().kitchens.push({ id: 'kT', name: '番禺中央厨房', city: '广州', parkId: 'panyu',
    park: '广州番禺食品产业园', rentMonthly: 112000, area: 4000, capacityPerDay: 1000, shifts: 1, radiusKm: 150,
    lat: 22.940, lng: 113.360, state: '投产', projectId: null, approvalId: null, approvalStatus: '已批准',
    proposeDay: 214, buildStartDay: 214, buildEndDay: 214, buildDaysDone: 55, buildDays: 55,
    buildBudget: 2200000, buildPaid: 2200000, openDay: 214, lastRentDay: 214, fleetMode: null, franchiseReservePct: 0 })`);
}

test('中央厨房：没厂时对账与产能卡说人话，节日备货真数上屏', () => {
  const g = kitchenGame();
  const body = fakeBody(); put(g, '__body', body);
  ev(g, 'kitchenTabPlants(__body, null, null, null)');
  expect(body.innerHTML).toContain('出货对得上账吗');
  expect(body.innerHTML).toContain('还没有中央厨房，没有出货的账可对');
  expect(body.innerHTML).toContain('产能不够的那几天');
  expect(body.innerHTML).toContain('还没有厂投产，谈不上产能够不够');
  // 节日备货走 kitchenFestStock：春节家庭 +35% 提前 14 天，品牌日全层 +30%
  expect(body.innerHTML).toContain('过节前多备多少货');
  expect(body.innerHTML).toContain('春节');
  expect(body.innerHTML).toContain('提前 14 天备货，家庭客人多备 35%');
  expect(body.innerHTML).toContain('各路客人都多备 30%');
  expect(ev(g, "GAME.sel.kitchenFestStock('春节', '家庭')")).toBe(0.35);
  // 备货打算排空时也有空态
  ev(g, 'KITCHEN_PARAMS.FEST_STOCK = {}');
  expect(ev(g, 'kitchenFestStockHtml()')).toContain('还没排过节备货的打算');
});

test('中央厨房：出货对账与产能不够留痕摆真数，半成品走读口', () => {
  const g = kitchenGame();
  manualKitchen(g);
  ev(g, `kitchenState().usage.push({ day: 213, kitchenId: 'kT', demand: 800, output: 780, waste: 10, capacity: 1000, stockout: 0 });
    kitchenState().usage.push({ day: 214, kitchenId: 'kT', demand: 900, output: 850, waste: 30, capacity: 1000, stockout: 0 });
    GAME.sel.kitchenV246Overview();
    kitchenState().v246.prodRecords.push({ day: 214, kitchenId: 'kT', mode: '均衡', demand: 1200, capacity: 1000,
      shortfall: 200, selfMade: 200, selfMakeCost: 900, stores: [] });`);
  const body = fakeBody(); put(g, '__body', body);
  ev(g, 'kitchenTabPlants(__body, null, null, null)');
  // 对账只摆最近一次出货：850 = 820 + 30
  expect(body.innerHTML).toContain('出了 850 份，卖到店里 820 份，报废 30 份，对得上');
  expect(body.innerHTML).not.toContain('出了 780 份');
  // 产能留痕：缺口与自制补缺的真钱
  expect(body.innerHTML).toContain('订了 1200 份，能出 1000 份，差 200 份，门店自己补了 200 份，多花 ¥900');
  // 半成品目录走 kitchenSemis 读口上屏
  const semis = fakeBody(); put(g, '__semis', semis);
  ev(g, 'kitchenTabSemis(__semis)');
  expect(semis.innerHTML).toContain('净菜包·时蔬');
  expect(src('kitchen/kitchen.js')).toMatch(/function kitchenTabSemis\(body\) \{\s*var semis = kitchenSemis\(\);/);
});

test('中央厨房：供应商审核眼下怎样——自动派人还是只提醒、整改暂停家数', () => {
  const g = kitchenGame();
  const body = fakeBody(); put(g, '__body', body);
  ev(g, 'kitchenTabSupply(__body, null, null, null)');
  expect(body.innerHTML).toContain('供应商审核眼下怎样');
  expect(body.innerHTML).toContain('只提醒你，派不派人你说了算');
  expect(body.innerHTML).toContain('没有供应商在整改，也没有暂停供货的');
  ev(g, 'GAME.mut.kitchen.setSupplierAuditAuto(true)');
  ev(g, 'kitchenTabSupply(__body, null, null, null)');
  expect(body.innerHTML).toContain('自动派人去厂里查，费用照实扣');
});

test('中央厨房：新挂的卡只读——反复渲染现金与账目一字不动', () => {
  const g = kitchenGame();
  manualKitchen(g);
  ev(g, `kitchenState().usage.push({ day: 214, kitchenId: 'kT', demand: 900, output: 850, waste: 30, capacity: 1000, stockout: 0 });`);
  const body = fakeBody(); put(g, '__body', body);
  const renderAll = () => ev(g, `kitchenTabPlants(__body, null, null, null);
    kitchenTabSupply(__body, null, null, null); kitchenTabSemis(__body);
    kitchenFestStockHtml() + kitchenReconcileHtml() + kitchenProdRecordsHtml() + kitchenQualitySummaryHtml()`);
  renderAll(); // 先热身：懒补齐的空字段一次补完
  const cash0 = ev(g, 'GAME.state.money.cash');
  const snap0 = ev(g, 'JSON.stringify(GAME.state.kitchen)');
  const html = renderAll();
  renderAll();
  expect(ev(g, 'GAME.state.money.cash')).toBe(cash0);
  expect(ev(g, 'JSON.stringify(GAME.state.kitchen)')).toBe(snap0);
  for (const w of ['模型', '引擎', '工作台', '口径']) expect(html).not.toContain(w);
});

function historyGame() {
  const g = createGame(); load(g, 'history/history.js');
  ev(g, `gDay = 300;
    finLedgerMonths = function (year) {
      if (year !== 2027) return [];
      return [
        { ym: '2027-01', y: 2027, m: 1, days: 31, revC: 10000000, foodC: 3000000, laborC: 2500000, rentC: 1200000, utilC: 300000, otherC: 200000, opsC: 400000, taxC: 400000, netC: 2000000, source: 'journal' },
        { ym: '2027-02', y: 2027, m: 2, days: 28, revC: 12000000, foodC: 3600000, laborC: 2600000, rentC: 1200000, otherC: 180000, opsC: 400000, netC: 4020000, source: 'journal' },
      ];
    };`);
  return g;
}

test('企业档案：逐月细账入口在，点开逐科目看，缺科目标暂缺', () => {
  const g = historyGame();
  const cash0 = ev(g, 'GAME.state.money.cash');
  let clicked = null;
  const btn = { dataset: { histmonth: '2027:1' },
    addEventListener(t, fn) { if (t === 'click') clicked = fn; } };
  const B = { innerHTML: '', querySelectorAll: sel => sel === '[data-histmonth]' ? [btn] : [] };
  put(g, '__B', B);
  ev(g, 'histArchiveHome(__B)');
  expect(B.innerHTML).toContain('data-histmonth="2027:1"');
  expect(B.innerHTML).toContain('看1月细账');
  expect(B.innerHTML).toContain('点上面某个月，能把那个月的细账一项一项看清');
  expect(clicked).toBeTypeOf('function');
  clicked(); // 真点入口：细账展开
  expect(B.innerHTML).toContain('2027 年 1 月细账');
  expect(B.innerHTML).toContain('食材成本');
  expect(B.innerHTML).toContain('¥30,000');
  expect(B.innerHTML).toContain('这个月记了 31 天的账');
  // 2 月没留水电与税费：标暂缺，不编数
  const feb = JSON.parse(ev(g, 'JSON.stringify(histMonthDrillPick(2027, 2))'));
  expect(feb.found).toBe(true);
  expect(B.innerHTML).toContain('2027 年 2 月细账');
  expect(B.innerHTML).toMatch(/水电杂费<\/span><b>暂缺<\/b>/);
  expect(B.innerHTML).toMatch(/税费<\/span><b>暂缺<\/b>/);
  // 只读：看细账不落键、不动现金
  expect(ev(g, 'GAME.state.history')).toBeUndefined();
  expect(ev(g, 'GAME.state.money.cash')).toBe(cash0);
});

test('企业档案：没留全的月份标暂缺，档案页空态照旧说人话', () => {
  const g = historyGame();
  const html = ev(g, 'histMonthDrillHtml(2027, 9)');
  expect(html).toContain('2027 年 9 月细账');
  expect(html).toContain('这个月的账没有留全');
  expect(html).toContain('暂缺，不拿别的月份顶');
  expect(html).not.toContain('¥0');
  // 一年账都没有时档案页空态不变
  const g2 = createGame(); load(g2, 'history/history.js');
  ev(g2, 'gDay = 214; finLedgerMonths = function () { return []; };');
  const B = fakeBody(); put(g2, '__B', B);
  ev(g2, 'histArchiveHome(__B)');
  expect(B.innerHTML).toContain('还没有留全的年份账目');
  expect(B.innerHTML).not.toContain('data-histmonth');
  expect(ev(g2, 'GAME.state.history')).toBeUndefined();
});
