/* twin v3.55 · 单位经济八指标（unitecon355.js）：本月挂店号流
 * 水现算八个数——每份食材、每单包装（现账没单列明说暂缺）、
 * 每客水电、每小时人工、每平方米营收、每日盈亏平衡单量、
 * 单店投资回收期、边际贡献率；单量按最近结算日客单价估算
 * 并明说，水电账面优先、没账面才计量估算（防双计），人工
 * 没挂店号流水按人头日薪折算；全店对比带面积地段装修设备
 * 路数；只看不落键不动账。 */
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
const byKey = v => Object.fromEntries(v.metrics.map(m => [m.key, m]));

/* 游戏日 214 = 2026年12月3日；流水记在 2026-12 前十天
 * （游戏日 212 起十天跨到 12 月，取 ym 2026-12 的部分）：
 * 实际用 212..214 三天里铺满十笔营收不方便，改用 opts.ym
 * 指定月份、流水全记 212-214，覆盖天数按有营收的天数算。
 * 为让折算数好核对，营收只记在 212、213 两天，覆盖 2 天，
 * 金额按两天量：营收 ¥19,800、食材 ¥7,524、水电 ¥1,188、
 * 租金 ¥1,200、退款 ¥60、税费 ¥200；人工没挂店号流水，
 * 按店员 12 人 × ¥150 × 2 天折算 ¥3,600。客单价 ¥33
 * （日营收 9900 ÷ 结账 300），估算单量 600 单。 */
function fresh() {
  const g = createGameWithNewMods();
  load(g, 'unitecon355.js');
  ev(g, `SIM = { LABOR_PER_DAY: 150, RENT_PER_SQM: 120 };
  GAME.state.stores.list = [
    { id: 1, name: '行无疆·广州1店', city: '广州', zone: '天河', kind: '快餐',
      area: 150, seats: 60, staff: 12, status: '营业中',
      revenue: 9900, todayCust: 300,
      design: { position: 'casual', style: 'warm', kitchenGear: 'standard', cost: 86000 } },
    { id: 2, name: '行无疆·深圳1店', city: '深圳', zone: '南山', kind: '烘焙',
      area: 80, seats: 24, staff: 6, status: '营业中',
      revenue: 0, todayCust: 0,
      design: { position: 'premium', style: 'luxury', kitchenGear: 'smart', cost: 200000 } }
  ];
  GAME.state.money.cash = 500000;
  GAME.state.money.journal = [
    { day: 212, acct: 'rev_store', amountC: 990000, bizRef: { type: 'store', id: 1 } },
    { day: 213, acct: 'rev_store', amountC: 990000, bizRef: { type: 'store', id: 1 } },
    { day: 212, acct: 'food', amountC: -752400, bizRef: { type: 'store', id: 1 } },
    { day: 213, acct: 'util', amountC: -118800, bizRef: { type: 'store', id: 1 } },
    { day: 212, acct: 'rent', amountC: -120000, bizRef: { type: 'store', id: 1 } },
    { day: 213, acct: 'refund', amountC: -6000, bizRef: { type: 'store', id: 1 } },
    { day: 213, acct: 'tax', amountC: -20000, bizRef: { type: 'store', id: 1 } },
    { day: 213, acct: 'misc', amountC: 5000000, bizRef: { type: 'store', id: 1 } },
    { day: 213, acct: 'rev_store', amountC: 9999999, bizRef: { type: 'store', id: 2 } }
  ];`);
  return g;
}
const snap = g => J(g, `({ cash: GAME.state.money.cash,
  journal: GAME.state.money.journal, stores: GAME.state.stores.list,
  cross: GAME.state.cross || null })`);

test('八个数逐个对得上：食材/水电/人工/坪效/平衡/回收/贡献率', () => {
  const g = fresh();
  const v = J(g, `unitecon355StoreView(1, { ym: '2026-12' })`);
  const m = byKey(v);
  expect(v.days).toBe(2);
  expect(v.revC).toBe(1980000);
  expect(v.ticketC).toBe(3300);
  expect(v.orders).toBe(600);
  expect(m.foodPerServing.valueC).toBe(1254);        // 752400 ÷ 600
  expect(m.foodPerServing.basis).toContain('一单按一份主菜粗算');
  expect(m.utilPerGuest.valueC).toBe(198);           // 118800 ÷ 600
  expect(m.utilPerGuest.src).toBe('账面');
  expect(m.laborPerHour.valueC).toBe(12000);         // 360000 ÷ 2 ÷ 15
  expect(m.laborPerHour.src).toBe('折算');
  expect(m.laborPerHour.basis).toContain('店员 12 人');
  expect(m.revPerSqm.valueC).toBe(13200);            // 1980000 ÷ 150
  // 固定/天 = (120000+360000)/2 = 240000；每单剩 (1980000-752400-118800-6000)/600 = 1838
  expect(m.breakEvenOrders.value).toBe(Math.ceil(240000 / 1838));
  // 利润 = 1980000-752400-118800-120000-360000-6000-20000 = 602800
  expect(v.profitC).toBe(602800);
  // 整月折算 602800/2*30 = 9042000 分；投入 PER_STORE ¥116,000
  expect(m.paybackMonths.value).toBe(+(11600000 / 9042000).toFixed(1));
  expect(m.paybackMonths.basis).toContain('实际花了多少现账没单列');
  expect(m.paybackMonths.basis).toContain('最近一次装修花了');
  expect(m.contribPct.value).toBe(+((1980000 - 752400 - 118800 - 6000) / 1980000 * 100).toFixed(1));
  expect(m.contribPct.basis).toContain('包装没单列、没扣');
});

test('包装现账没单列：明说暂缺不估，边际贡献也不假装扣过', () => {
  const g = fresh();
  const m = byKey(J(g, `unitecon355StoreView(1, { ym: '2026-12' })`));
  expect(m.packPerOrder.valueC).toBeNull();
  expect(m.packPerOrder.src).toBe('暂缺');
  expect(m.packPerOrder.basis).toContain('不按比例估');
  expect(ev(g, `unitecon355CardHTML(1)`)).toContain('每单包装成本');
});

test('水电账面没数才计量估算并标明；账面有数绝不叠加估算', () => {
  const g = fresh();
  ev(g, `utility354Estimate = function (s, days) { return { totalYuan: 594 * days }; };`);
  const withBook = byKey(J(g, `unitecon355StoreView(1, { ym: '2026-12' })`));
  expect(withBook.utilPerGuest.src).toBe('账面');
  expect(withBook.utilPerGuest.valueC).toBe(198);
  ev(g, `GAME.state.money.journal = GAME.state.money.journal.filter(e => e.acct !== 'util')`);
  const est = byKey(J(g, `unitecon355StoreView(1, { ym: '2026-12' })`));
  expect(est.utilPerGuest.src).toBe('估算');
  expect(est.utilPerGuest.valueC).toBe(198); // 594×2 天 = ¥1,188 ÷ 600
  expect(est.utilPerGuest.basis).toContain('缴付进账后改认账面');
});

test('菜单读得到时摆在售菜平均每份配方成本作对照，只读不补种子', () => {
  const g = fresh();
  ev(g, `GAME.state.dishes = { menu: ['d1', 'd2'], library: [
      { id: 'd1', recipe: [{ inv: '米', qty: 1 }] },
      { id: 'd2', recipe: [{ inv: '面', qty: 1 }] } ] };
    dishUnitCost = function (d) { return d.id === 'd1' ? 11 : 12; };`);
  const m = byKey(J(g, `unitecon355StoreView(1, { ym: '2026-12' })`));
  expect(m.foodPerServing.basis).toContain('在售 2 道菜平均每份配方成本 ¥11.50');
});

test('没流水没客单价的店：八个数暂缺不编，对比表带样子', () => {
  const g = fresh();
  const v = J(g, `unitecon355StoreView(2, { ym: '2026-11' })`);
  const m = byKey(v);
  expect(v.known).toBe(false);
  expect(m.foodPerServing.valueC).toBeNull();
  expect(m.revPerSqm.valueC).toBeNull();
  expect(m.breakEvenOrders.value).toBeNull();
  expect(m.paybackMonths.value).toBeNull();
  expect(m.contribPct.value).toBeNull();
  ev(g, `_ue355Mode = 'all'`);
  const html = ev(g, `unitecon355CardHTML(1)`);
  expect(html).toContain('全店对比');
  expect(html).toContain('行无疆·广州1店');
  expect(html).toContain('150 平方米');
  expect(html).toContain('正餐家常');
  expect(html).toContain('行无疆·深圳1店');
  expect(html).toContain('高端精致');
  expect(html).toContain('智能厨房');
  expect(html).toContain('暂缺');
});

test('本月没赚钱：回收期明说算不出来，不摆负数月份', () => {
  const g = fresh();
  ev(g, `GAME.state.money.journal.push(
    { day: 213, acct: 'food', amountC: -3000000, bizRef: { type: 'store', id: 1 } })`);
  const m = byKey(J(g, `unitecon355StoreView(1, { ym: '2026-12' })`));
  expect(m.paybackMonths.value).toBeNull();
  expect(m.paybackMonths.basis).toContain('还没赚钱，回收期算不出来');
  expect(m.breakEvenOrders.value).toBeNull();
  expect(m.breakEvenOrders.basis).toContain('卖得越多亏得越多');
});

test('只看不落键不动账：看卡、切店、切对比都不改现金流水门店', () => {
  const g = fresh();
  const before = snap(g);
  const html = ev(g, `unitecon355CardHTML(1)`);
  expect(html).toContain('一单的账');
  expect(html).toContain('min-height:44px');
  expect(html).not.toContain('只看账');
  expect(html).not.toMatch(/引擎|模型|状态机|LLM|工作台皮肤|口径/);
  J(g, `unitecon355View(2)`);
  ev(g, `_ue355Mode = 'all'; unitecon355CardHTML(2)`);
  expect(snap(g)).toEqual(before);
  expect(ev(g, `!!(GAME.state.cross && GAME.state.cross.unitecon355)`)).toBe(false);
});
