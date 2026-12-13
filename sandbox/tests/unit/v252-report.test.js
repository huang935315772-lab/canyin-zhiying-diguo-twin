/* twin v2.52 · 报表深化（C 组）：月度经营分析报告。
 * 月账造数走真实 finLedgerMonths（valuation.finHistory 快照，整数分），
 * 预算造数走真实结构（valuation.finBudget.budget.months，整数分）；
 * 无账标暂无不编数、环比同比缺基数暂无、红绿灯三色、无预算如实说、
 * 跨月 tick 只生成一次、渲染不落键不动钱、Restore 自愈、文案无禁用词。
 * 加载方式同 v251（createGame + vm 直载模块）。 */
import { test, expect } from 'vitest';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createGame, ev } from './harness.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const load = (g, f) => runInContext(fs.readFileSync(path.join(SB, f), 'utf8'), g, { filename: f });
const J = (g, code) => JSON.parse(ev(g, `JSON.stringify(${code})`));

function newGame() {
  const g = createGame(); // 开局第 214 天 = 2026-12-03，上月为 2026-11
  load(g, 'monthreport.js');
  return g;
}
/* 月账快照造数（元入参，落整数分）：rev/food/labor/rent/util/other/tax */
const snap = (ym, rev, food, labor, rent, util, other, tax) => `{
  ym: '${ym}', closedDay: 200, days: ${ym.endsWith('-02') ? 28 : 30}, source: 'live',
  group: { revC: ${rev * 100}, foodC: ${food * 100}, rentC: ${rent * 100},
    laborStoreC: ${labor * 100}, laborHqC: 0, utilC: ${util * 100},
    delivCostC: ${other * 100}, taxPaidC: ${tax * 100} }, perStore: [], cohorts: [] }`;
function seedMonths(g) {
  ev(g, `GAME.state.valuation = { finHistory: [
    ${snap('2025-11', 800000, 304000, 160000, 80000, 48000, 24000, 16000)},
    ${snap('2026-10', 900000, 342000, 180000, 90000, 54000, 27000, 18000)},
    ${snap('2026-11', 1000000, 380000, 200000, 100000, 60000, 30000, 20000)}
  ], finBudget: null };
  GAME.state.history = { monthly: [
    { day: 165, cashYuan: 1000000, stores: 8 },
    { day: 196, cashYuan: 1250000, stores: 10 }
  ] };`);
}

test('无账时营收利润成本全暂无不编数，变化无对照也暂无', () => {
  const g = newGame();
  const built = J(g, `monthreportBuild('2026-11')`);
  expect(built.revYuan).toBeNull();
  expect(built.profitYuan).toBeNull();
  expect(built.costs).toEqual([]);
  expect(built.costTotalYuan).toBeNull();
  expect(built.mom.revPct).toBeNull();
  expect(built.yoy.profitPct).toBeNull();
  expect(built.storesDelta).toBeNull(); // 眼下门店数是真数，变化没对照不编
  expect(built.cashDeltaYuan).toBeNull();
  expect(built.comment).toContain('账还没留全');
  ev(g, 'monthreportGeneratePrev()');
  const html = ev(g, 'monthreportHTML()');
  expect(html).toContain('2026年11月经营报告');
  expect(html).toContain('<span>营收</span><b>暂无</b>');
  expect(html).toContain('<span>成本大项</span><b>暂无</b>');
  expect(html).toContain('<span>利润</span><b>暂无</b>');
  expect(html).toContain('比上个月</span><b>营收 暂无 · 利润 暂无</b>');
  expect(html).toContain('比去年同月</span><b>营收 暂无 · 利润 暂无</b>');
});

test('造月账后报告数字对得上：营收、成本大项、利润、门店与现金变化', () => {
  const g = newGame();
  seedMonths(g);
  const r = J(g, 'monthreportGeneratePrev().report');
  expect(r.ym).toBe('2026-11');
  expect(r.revYuan).toBe(1000000);
  expect(r.profitYuan).toBe(210000); // 100万 − 花销合计 79万
  expect(r.costTotalYuan).toBe(790000);
  expect(r.costs).toEqual([
    { key: 'food', label: '食材', amountYuan: 380000 },
    { key: 'labor', label: '人工', amountYuan: 200000 },
    { key: 'rent', label: '租金', amountYuan: 100000 },
    { key: 'util', label: '水电燃气', amountYuan: 60000 },
    { key: 'other', label: '其他运营', amountYuan: 30000 },
    { key: 'tax', label: '税费', amountYuan: 20000 },
  ]);
  expect(r.storesEnd).toBe(10);
  expect(r.storesDelta).toBe(2);
  expect(r.cashEndYuan).toBe(1250000);
  expect(r.cashDeltaYuan).toBe(250000);
  const html = ev(g, 'monthreportHTML()');
  expect(html).toContain('¥1,000,000');
  expect(html).toContain('比上个月多 2 家');
  expect(html).toContain('生意明显热闹起来');
  expect(html).not.toContain('外卖帮了大忙'); // 没有外卖进账依据，不下这话
});

test('环比同比涨跌百分比算得对', () => {
  const g = newGame();
  seedMonths(g);
  const r = J(g, `monthreportBuild('2026-11')`);
  expect(r.mom.revPct).toBe(11.1);    // 90万 → 100万
  expect(r.mom.profitPct).toBe(11.1); // 18.9万 → 21万
  expect(r.yoy.revPct).toBe(25);      // 去年同月 80万 → 100万
  expect(r.yoy.profitPct).toBe(25);   // 16.8万 → 21万
  ev(g, 'monthreportGeneratePrev()');
  const html = ev(g, 'monthreportHTML()');
  expect(html).toContain('营收 +11.1% · 利润 +11.1%');
  expect(html).toContain('营收 +25.0% · 利润 +25.0%');
});

test('基数缺失或为零时环比同比标暂无，不除零', () => {
  const g = newGame();
  ev(g, `GAME.state.valuation = { finHistory: [
    ${snap('2026-10', 500000, 200000, 120000, 80000, 40000, 30000, 30000)},
    ${snap('2026-11', 600000, 228000, 120000, 80000, 36000, 18000, 18000)}
  ] };`); // 10 月利润恰为 0，去年同月无账
  const r = J(g, `monthreportBuild('2026-11')`);
  expect(r.mom.revPct).toBe(20);
  expect(r.mom.profitPct).toBeNull(); // 基数 0
  expect(r.yoy.revPct).toBeNull();    // 基数缺失
  expect(r.yoy.profitPct).toBeNull();
  expect(JSON.stringify(r)).not.toContain('Infinity');
  expect(JSON.stringify(r)).not.toContain('NaN');
});

test('预算红绿灯三色判定，90% 绿、100% 黄、超了红', () => {
  const g = newGame();
  seedMonths(g);
  ev(g, `GAME.state.valuation.finBudget = { budget: { months: [{
    ym: '2026-11', revC: 100000000, foodC: 47500000, laborC: 21000000,
    rentC: 9000000, utilC: 6666667, otherC: 3000000, taxC: 1000000, netC: 0
  }] }, actuals: {} };`);
  const b = J(g, `monthreportBudget('2026-11')`);
  expect(b.hasBudget).toBe(true);
  const byKey = Object.fromEntries(b.rows.map(x => [x.key, x]));
  expect(byKey.food.ratePct).toBe(80);        // 38万 / 47.5万
  expect(byKey.food.light).toBe('green');
  expect(byKey.labor.ratePct).toBe(95.2);     // 20万 / 21万
  expect(byKey.labor.light).toBe('yellow');
  expect(byKey.rent.ratePct).toBe(111.1);     // 10万 / 9万
  expect(byKey.rent.light).toBe('red');
  expect(byKey.util.ratePct).toBe(90);        // 边界：恰 90% 绿
  expect(byKey.util.light).toBe('green');
  expect(byKey.other.ratePct).toBe(100);      // 边界：恰 100% 黄
  expect(byKey.other.light).toBe('yellow');
  expect(byKey.tax.light).toBe('red');        // 2万 / 1万
  ev(g, 'monthreportGeneratePrev()');
  const html = ev(g, 'monthreportHTML()');
  expect(html).toContain('绿灯 · 花得稳');
  expect(html).toContain('黄灯 · 接近定下的数');
  expect(html).toContain('红灯 · 超过定下的数');
  expect(html).toContain('花了定下数目的 111.1%');
});

test('没下达预算时如实说还没定预算，并给出去哪儿下达', () => {
  const g = newGame();
  seedMonths(g); // finBudget 为 null
  const b = J(g, `monthreportBudget('2026-11')`);
  expect(b.hasBudget).toBe(false);
  expect(b.rows).toEqual([]);
  expect(b.note).toContain('还没定预算');
  expect(b.note).toContain('预算与资金池');
  const html = ev(g, 'monthreportHTML()'); // 没生成报告也能看这一卡（只读）
  expect(html).toContain('还没定预算');
  expect(html).not.toContain('绿灯');
  expect(ev(g, 'GAME.state.monthreport')).toBeUndefined();
  // 预算下达了但该月不在预算期里，同样如实说
  ev(g, `GAME.state.valuation.finBudget = { budget: { months: [{ ym: '2026-12', foodC: 1 }] }, actuals: {} };`);
  const b2 = J(g, `monthreportBudget('2026-11')`);
  expect(b2.hasBudget).toBe(true);
  expect(b2.rows).toEqual([]);
  expect(b2.note).toContain('不在已下达的预算里');
});

test('跨月 tick 只生成上月一份且幂等，日子倒退不重复', () => {
  const g = newGame();
  seedMonths(g);
  ev(g, 'GAME.state.time.day = 211'); // 2026-11-30
  let r = J(g, 'monthreportV252Tick(211)');
  expect(r.changed).toBe(true);
  expect(r.ym).toBe('2026-10');
  r = J(g, 'monthreportV252Tick(211)');
  expect(r.changed).toBe(false);
  ev(g, 'GAME.state.time.day = 212'); // 2026-12-01，跨月
  r = J(g, 'monthreportV252Tick(212)');
  expect(r.changed).toBe(true);
  expect(r.ym).toBe('2026-11');
  expect(r.report.source).toBe('auto');
  expect(r.report.revYuan).toBe(1000000);
  r = J(g, 'monthreportV252Tick(213)');
  expect(r.changed).toBe(false);
  r = J(g, 'monthreportV252Tick(214)');
  expect(r.changed).toBe(false);
  r = J(g, 'monthreportV252Tick(200)'); // 日子倒退
  expect(r.changed).toBe(false);
  expect(ev(g, 'GAME.state.monthreport.reports.length')).toBe(2);
});

test('玩家亲手补一份上月报告，重复点不重复留档', () => {
  const g = newGame();
  seedMonths(g);
  let html = ev(g, 'monthreportHTML()');
  expect(html).toContain('onclick="monthreportGeneratePrev()"');
  expect(html).toContain('补一份上月报告');
  const first = J(g, 'monthreportGeneratePrev()');
  expect(first.ok).toBe(true);
  expect(first.already).toBe(false);
  expect(first.report.source).toBe('manual');
  const second = J(g, 'monthreportGeneratePrev()');
  expect(second.ok).toBe(true);
  expect(second.already).toBe(true);
  expect(ev(g, 'GAME.state.monthreport.reports.length')).toBe(1);
  html = ev(g, 'monthreportHTML()');
  expect(html).toContain('上月报告已经留好了');
});

test('渲染与现算不落键、不动钱；生成报告也不动钱', () => {
  const g = newGame();
  seedMonths(g);
  ev(g, 'GAME.state.money.cash = 1234567');
  ev(g, 'monthreportHTML(); monthreportOverview(); monthreportBuild("2026-11"); monthreportBudget("2026-11")');
  expect(ev(g, 'GAME.state.monthreport')).toBeUndefined();
  expect(ev(g, 'GAME.state.money.cash')).toBe(1234567);
  ev(g, 'monthreportGeneratePrev()');
  expect(ev(g, 'GAME.state.money.cash')).toBe(1234567);
  ev(g, 'monthreportHTML()');
  expect(ev(g, 'GAME.state.money.cash')).toBe(1234567);
});

test('报告留档封顶 24 份，最新在前、更早折叠', () => {
  const g = newGame();
  ev(g, `(function () {
    var ym = '2023-01';
    for (var i = 0; i < 26; i++) { monthreportGenerate(ym, 'manual', 214); ym = _mrYmAdd(ym, 1); }
  })()`);
  const reports = J(g, 'GAME.state.monthreport.reports.map(r => r.ym)');
  expect(reports.length).toBe(24);
  expect(reports[0]).toBe('2025-02');
  expect(reports[23]).toBe('2023-03');
  const html = ev(g, 'monthreportHTML()');
  expect(html).toContain('更早的月度报告（23 份，点开看，再点收起）');
  expect(html).toContain('<details');
});

test('monthreportRestore 自愈残缺与重复，合法报告保留', () => {
  const g = newGame();
  ev(g, `GAME.state.monthreport = {
    reports: [
      { ym: '2026-11', revYuan: 1000000, profitYuan: '坏了', costs: '坏了',
        mom: null, yoy: { revPct: 25 }, budget: null, comment: 42 },
      { ym: '2026-11', revYuan: 1 },
      { ym: '不是月份', revYuan: 1 },
      null,
      { ym: '2026-10', revYuan: 900000, profitYuan: 189000, costs: [] }
    ],
    lastDay: '坏了', seq: '坏了', log: '坏了' };`);
  expect(ev(g, 'monthreportRestore()')).toBe(true);
  const m = J(g, 'GAME.state.monthreport');
  expect(m.reports.map(r => r.ym)).toEqual(['2026-11', '2026-10']);
  expect(m.reports[0].revYuan).toBe(1000000);
  expect(m.reports[0].profitYuan).toBeNull();
  expect(m.reports[0].costs).toEqual([]);
  expect(m.reports[0].mom.revPct).toBeNull();
  expect(m.reports[0].yoy.revPct).toBe(25);
  expect(m.reports[0].comment).toBe('');
  expect(m.seq).toBe(2);
  expect(m.log).toEqual([]);
  expect(ev(g, 'monthreportHTML()')).toContain('2026年11月经营报告');
  // 整个键坏掉就清掉；没这个键什么都不做
  ev(g, `GAME.state.monthreport = '坏了'`);
  expect(ev(g, 'monthreportRestore()')).toBe(true);
  expect(ev(g, 'GAME.state.monthreport')).toBeUndefined();
  expect(ev(g, 'monthreportRestore()')).toBe(false);
  expect(ev(g, 'GAME.state.monthreport')).toBeUndefined();
});

test('每日总账读得到时按总账汇总，外卖点评有进账依据才说', () => {
  const g = newGame();
  ev(g, `GAME.state.money.journalDaily = {
    190: { inC: 80000000, outC: 60000000, byAcct: {
      rev_store: { inC: 50000000, outC: 0 }, rev_dlv: { inC: 30000000, outC: 0 },
      food: { inC: 0, outC: 30000000 }, labor: { inC: 0, outC: 15000000 },
      rent: { inC: 0, outC: 8000000 }, util: { inC: 0, outC: 4000000 },
      misc: { inC: 0, outC: 1000000 }, tax: { inC: 0, outC: 2000000 } } }
  };`);
  const r = J(g, `monthreportBuild('2026-11')`);
  expect(r.revYuan).toBe(800000);
  expect(r.profitYuan).toBe(200000);
  expect(r.dlvRevYuan).toBe(300000);
  expect(r.cashDeltaYuan).toBe(200000); // 总账当月净进出
  expect(r.comment).toContain('外卖帮了大忙');
  expect(r.comment).toContain('约 38%');
});

test('只有每日营业留存时营收利润照读，成本大项暂无不编', () => {
  const g = newGame();
  ev(g, `SIM = { cashHistory: [
    { day: 190, rev: 100000, profit: 20000, cash: 500000 },
    { day: 200, rev: 120000, profit: 30000, cash: 550000 }
  ] };`);
  const r = J(g, `monthreportBuild('2026-11')`);
  expect(r.revYuan).toBe(220000);
  expect(r.profitYuan).toBe(50000);
  expect(r.costs).toEqual([]);
  expect(r.costTotalYuan).toBeNull();
  expect(r.cashEndYuan).toBe(550000);
  expect(r.note).toContain('成本大项没有留全');
});

test('文案无禁用词（空态与有账有预算两态）', () => {
  const banned = ['ESG', 'AI', '中台', '数字化', '算法', '模型', '状态机', '决策引擎',
    '规则引擎', '指挥中心', '工作台皮肤', '权重', '系数', '模拟', 'Agent', '归因',
    '对标', '指标', '看板', '口径', '数据治理', '驾驶舱', '系统', '社会责任',
    '三层架构', 'GOAP', 'Utility', 'LLM', '内部模型', '模型口径'];
  const g1 = newGame();
  let html = ev(g1, 'monthreportHTML()');
  for (const w of banned) expect(html, '空态禁词：' + w).not.toContain(w);
  const g2 = newGame();
  seedMonths(g2);
  ev(g2, `GAME.state.valuation.finBudget = { budget: { months: [{
    ym: '2026-11', revC: 100000000, foodC: 47500000, laborC: 21000000,
    rentC: 9000000, utilC: 6666667, otherC: 3000000, taxC: 1000000, netC: 0
  }] }, actuals: {} };
  monthreportGeneratePrev(); monthreportGenerate('2026-10', 'manual', 214);`);
  html = ev(g2, 'monthreportHTML()');
  expect(html.length).toBeGreaterThan(500);
  for (const w of banned) expect(html, '有账态禁词：' + w).not.toContain(w);
});
