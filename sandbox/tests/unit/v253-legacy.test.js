/* twin v2.53 · D 组遗留收尾：
 * ① 成就与大目标不依赖引导开始：guideV253Tick 日界照常结算
 *    （解锁进企业档案、达成发奖只发一次），八步仍须亲手开始；
 *    口径：开局已满足的成就照常解锁留档（无奖金、不动现金），
 *    开局已够格的大目标照常发奖一次并明示（与亲手点开始时
 *    当场发奖同一口径），默认开局够不着大目标、现金零变化。
 * ② 月报自动刷新：账目后来补齐/变化，日界或再点补报告时重算
 *    刷新同一份并标记已更新/账目截至日，不新增份数、不动现金；
 *    关键数没变不刷新，月末门店/现金定格不漂移，读不到不冲掉
 *    已记下的数。加载方式同 v252（createGame + vm 直载）。 */
import { test, expect } from 'vitest';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createGame, ev } from './harness.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const load = (g, f) => runInContext(fs.readFileSync(path.join(SB, f), 'utf8'), g, { filename: f });
const J = (g, code) => JSON.parse(ev(g, `JSON.stringify(${code})`));

function newGuideGame(storeCount = 8, revenue = 6000) {
  const g = createGame();
  load(g, 'history/history.js');
  load(g, 'guide.js');
  ev(g, `GAME.state.stores.list = Array.from({ length: ${storeCount} }, (_, i) => ({
    id: i + 1, name: '行无疆·店' + (i + 1), city: '广州', health: 80,
    revenue: ${revenue}, rating: 4.5, staff: 12 }));
  GAME.state.stores.total = ${storeCount};
  GAME.state.money.cash = 1000000;
  GAME.state.employees.list = Array.from({ length: 40 }, (_, i) => ({ name: '员工' + (i + 1) }));`);
  return g;
}
const cash = g => ev(g, 'GAME.state.money.cash');
const setRep = (g, score) => ev(g, `GAME.state.customers = { mix: {}, rep: {
  1: { office: ${score}, student: ${score}, family: ${score}, tourist: ${score} } } };`);

test('未开始引导：日界成就照常解锁进企业档案且不重复，八步不替玩家开始', () => {
  const g = newGuideGame(8, 6000); // 8 店、单月折算 144 万，开局已满足首店/破百万
  ev(g, `PLANS.push({ id: 1, city: '深圳', count: 2, status: 'active' });
    GAME.state.abtest = { brand: { promos: [{ id: 'p1', name: '开业酬宾' }] } };`);
  const tick = J(g, 'guideV253Tick(215)');
  expect(tick.changed).toBe(true);
  const ov = J(g, 'guideOverview()');
  expect(ov.started).toBe(false); // 八步还没亲手开始
  expect(ov.settled).toBe(true); // 成就/大目标已经在记了
  expect(ov.doneCount).toBe(0); // 立项/促销不自动记步
  const unlocked = ov.achievements.filter(a => a.unlocked).map(a => a.id);
  expect(unlocked).toEqual(expect.arrayContaining(
    ['first-store', 'rev-1m', 'expand-first', 'promo-first']));
  expect(ov.achievements.find(a => a.id === 'first-store').baseline).toBe(true);
  expect(cash(g)).toBe(1000000); // 成就无奖金，默认开局现金零变化
  // 界面没开始也能看见进度与开始按钮
  const html = ev(g, 'guideHTML()');
  expect(html).toContain('开始走这八步');
  expect(html).toContain('成就墙');
  expect(html).toContain('不用等这八步');
  expect(html).toContain('开局时已经做到');
  // 企业档案只进一份，重复 tick / 查一查不重复解锁、不重复留档
  const histCount = () => ev(g,
    '(GAME.state.history.decisions || []).filter(d => d.title === "达成成就：第一家店").length');
  expect(histCount()).toBe(1);
  const archCount = ov.archive.length;
  expect(J(g, 'guideV253Tick(215)').changed).toBe(false);
  ev(g, 'guideV253Tick(216); guideCheckNow();');
  expect(J(g, 'guideOverview()').archive.length).toBe(archCount);
  expect(histCount()).toBe(1);
  expect(cash(g)).toBe(1000000);
  // 亲手开始后八步照常走，成就不再重复
  ev(g, 'guideStart()');
  expect(J(g, 'guideOverview()').started).toBe(true);
  expect(histCount()).toBe(1);
});

test('未开始引导：大目标奖金只发一次，开局已够格明示照常发', () => {
  const g = newGuideGame(12, 6000); // 12 店、单月折算 216 万
  setRep(g, 75);
  expect(J(g, 'guideOverview()').stages.find(s => s.id === 'stand').paid).toBe(false);
  const tick = J(g, 'guideV253Tick(215)');
  expect(tick.changed).toBe(true);
  expect(cash(g)).toBe(1050000); // 站稳脚跟 5 万真进账，没点开始也发
  let ov = J(g, 'guideOverview()');
  expect(ov.started).toBe(false);
  const stand = ov.stages.find(s => s.id === 'stand');
  expect(stand.paid).toBe(true);
  expect(stand.baselinePaid).toBe(true); // 开局已够格，明示标记
  expect(ov.archive.some(e => e.title === '达成大目标：站稳脚跟' &&
    e.detail.includes('开局时已经够格'))).toBe(true);
  expect(ev(g, 'guideHTML()')).toContain('已达成，奖励进账了（开局时已经够格）');
  // 重复 tick、查一查、再亲手开始，都不重发
  ev(g, 'guideV253Tick(216); guideCheckNow(); guideStart(); guideV253Tick(217);');
  expect(cash(g)).toBe(1050000);
  ov = J(g, 'guideOverview()');
  expect(ov.archive.filter(e => e.title === '达成大目标：站稳脚跟').length).toBe(1);
});

test('默认开局现金零变化，后来跨过门槛才发奖且不是开局标记', () => {
  const g = newGuideGame(8, 6000);
  setRep(g, 75); // 口碑够，门店差 4 家
  ev(g, 'guideV253Tick(215)');
  expect(cash(g)).toBe(1000000);
  expect(J(g, 'guideOverview()').stages.find(s => s.id === 'stand').paid).toBe(false);
  // 开到 12 家后下一次日界发奖，只发一次
  ev(g, `GAME.state.stores.list = Array.from({ length: 12 }, (_, i) => ({
    id: i + 1, name: '行无疆·店' + (i + 1), city: '广州', health: 80,
    revenue: 6000, rating: 4.5, staff: 12 }));
  GAME.state.stores.total = 12;`);
  ev(g, 'guideV253Tick(216)');
  expect(cash(g)).toBe(1050000);
  const ov = J(g, 'guideOverview()');
  expect(ov.stages.find(s => s.id === 'stand').baselinePaid).toBe(false);
  expect(ov.achievements.find(a => a.id === 'stores-10').unlocked).toBe(true);
  expect(ov.achievements.find(a => a.id === 'stores-10').baseline).toBe(false);
  ev(g, 'guideV253Tick(217)');
  expect(cash(g)).toBe(1050000);
});

test('未开始引导口碑暂无不误发，口碑记下来后日界补发只一次', () => {
  const g = newGuideGame(12, 6000);
  ev(g, 'GAME.state.customers = null;');
  ev(g, 'guideV253Tick(215)');
  expect(cash(g)).toBe(1000000);
  expect(ev(g, 'guideHTML()')).toContain('口碑 暂无');
  setRep(g, 80);
  ev(g, 'guideV253Tick(216)');
  expect(cash(g)).toBe(1050000);
  ev(g, 'guideV253Tick(217)');
  expect(cash(g)).toBe(1050000);
});

test('旧档懒补齐防串档：老进度不打回未开始，已发奖励不重发', () => {
  const g = newGuideGame(12, 6000);
  setRep(g, 75);
  ev(g, `GAME.state.guide = {
    startedDay: 214, skipped: false, doneSteps: ['city'],
    chainRewardPaid: false, chainRewardDay: null,
    stagesPaid: { stand: 214 },
    achievements: { 'first-store': { day: 214, date: '2026年12月3日' } },
    archive: [], lastDay: 214, seq: 0, log: [] };`);
  expect(ev(g, 'guideRestore()')).toBe(true);
  const st = J(g, 'GAME.state.guide');
  expect(st.chainStarted).toBe(true); // 旧口径落键即动过手
  expect(st.baselinePending).toBe(false); // 不追溯改标
  expect(st.startedDay).toBe(214);
  expect(J(g, 'guideOverview()').started).toBe(true);
  ev(g, 'guideV253Tick(215)');
  expect(cash(g)).toBe(1000000); // stand 已发过，不重发
  // 日界落键的未开始状态读档后仍是未开始，不被懒补齐误判
  const g2 = newGuideGame(8, 6000);
  ev(g2, 'guideV253Tick(215)');
  expect(ev(g2, 'guideRestore()')).toBe(true);
  expect(J(g2, 'guideOverview()').started).toBe(false);
  expect(J(g2, 'GAME.state.guide').chainStarted).toBe(false);
});

/* ---------------- 月报自动刷新 ---------------- */
function newReportGame() {
  const g = createGame(); // 开局第 214 天 = 2026-12-03，上月为 2026-11
  load(g, 'monthreport.js');
  return g;
}
const snap = (ym, rev, food, labor, rent, util, other, tax) => `{
  ym: '${ym}', closedDay: 200, days: ${ym.endsWith('-02') ? 28 : 30}, source: 'live',
  group: { revC: ${rev * 100}, foodC: ${food * 100}, rentC: ${rent * 100},
    laborStoreC: ${labor * 100}, laborHqC: 0, utilC: ${util * 100},
    delivCostC: ${other * 100}, taxPaidC: ${tax * 100} }, perStore: [], cohorts: [] }`;
function seedMonths(g) {
  ev(g, `GAME.state.valuation = { finHistory: [
    ${snap('2026-10', 900000, 342000, 180000, 90000, 54000, 27000, 18000)},
    ${snap('2026-11', 1000000, 380000, 200000, 100000, 60000, 30000, 20000)}
  ], finBudget: null };
  GAME.state.history = { monthly: [
    { day: 165, cashYuan: 1000000, stores: 8 },
    { day: 196, cashYuan: 1250000, stores: 10 }
  ] };`);
}

test('月报账目补齐后日界刷新同一份：只有一份、不动现金、标记已更新', () => {
  const g = newReportGame();
  ev(g, 'GAME.state.money.cash = 1234567');
  const first = J(g, 'monthreportGeneratePrev()'); // 先出报告时账还没留全
  expect(first.report.revYuan).toBeNull();
  expect(first.report.refreshCount).toBe(0);
  seedMonths(g); // 月账后来补齐
  const tick = J(g, 'monthreportV253Tick(215)');
  expect(tick.changed).toBe(true);
  expect(tick.refreshed).toEqual(['2026-11']);
  expect(ev(g, 'GAME.state.monthreport.reports.length')).toBe(1);
  const r = J(g, 'GAME.state.monthreport.reports[0]');
  expect(r.revYuan).toBe(1000000);
  expect(r.profitYuan).toBe(210000);
  expect(r.refreshCount).toBe(1);
  expect(r.refreshedDay).toBe(215);
  expect(r.dataThroughDay).toBe(211); // 2026-11-30
  expect(r.dataThroughDate).toBe('2026年11月30日');
  expect(r.generatedDay).toBe(214); // 生成日保留，不冒充新报告
  expect(ev(g, 'GAME.state.money.cash')).toBe(1234567);
  const html = ev(g, 'monthreportHTML()');
  expect(html).toContain('已经更新过');
  expect(html).toContain('账目截至2026年11月30日');
  expect(html).toContain('¥1,000,000');
  // 数据没再变：后续日界不无谓刷新
  const logLen = ev(g, 'GAME.state.monthreport.log.length');
  expect(J(g, 'monthreportV253Tick(216)').changed).toBe(false);
  expect(J(g, 'GAME.state.monthreport.reports[0]').refreshCount).toBe(1);
  expect(ev(g, 'GAME.state.monthreport.log.length')).toBe(logLen);
});

test('月报数据不变不刷新：亲手刷新与再点补报告都原样返回', () => {
  const g = newReportGame();
  seedMonths(g);
  ev(g, 'GAME.state.money.cash = 1234567');
  ev(g, 'monthreportGeneratePrev()');
  const seq = ev(g, 'GAME.state.monthreport.seq');
  const logLen = ev(g, 'GAME.state.monthreport.log.length');
  const rf = J(g, `monthreportRefresh('2026-11', 215)`);
  expect(rf.ok).toBe(true);
  expect(rf.refreshed).toBe(false);
  const again = J(g, 'monthreportGeneratePrev()');
  expect(again.already).toBe(true);
  expect(again.refreshed).toBe(false);
  expect(J(g, 'monthreportV253Tick(215)').changed).toBe(false);
  expect(ev(g, 'GAME.state.monthreport.reports.length')).toBe(1);
  expect(ev(g, 'GAME.state.monthreport.seq')).toBe(seq);
  expect(ev(g, 'GAME.state.monthreport.log.length')).toBe(logLen);
  expect(ev(g, 'GAME.state.money.cash')).toBe(1234567);
  expect(ev(g, 'monthreportHTML()')).not.toContain('已经更新过');
});

test('再点补报告时账已变化则刷新同一份，第二次不再刷', () => {
  const g = newReportGame();
  ev(g, `GAME.state.valuation = { finHistory: [
    ${snap('2026-11', 600000, 228000, 120000, 80000, 36000, 18000, 18000)}
  ], finBudget: null };`);
  expect(J(g, 'monthreportGeneratePrev()').report.revYuan).toBe(600000);
  seedMonths(g); // 11 月账更正补齐到 100 万
  const again = J(g, 'monthreportGeneratePrev()');
  expect(again.already).toBe(true);
  expect(again.refreshed).toBe(true);
  expect(again.report.revYuan).toBe(1000000);
  expect(again.report.refreshCount).toBe(1);
  expect(ev(g, 'GAME.state.monthreport.reports.length')).toBe(1);
  expect(J(g, 'monthreportGeneratePrev()').refreshed).toBe(false);
});

test('月末门店现金定格不漂移，账读不到不把有数刷成暂无', () => {
  const g = newReportGame();
  seedMonths(g);
  ev(g, 'monthreportGeneratePrev()');
  // 眼下门店/现金变了、月度留存没了：月末数仍是报告里记下的那份
  ev(g, `GAME.state.stores.total = 99; GAME.state.money.cash = 999;
    GAME.state.history = { monthly: [] };`);
  expect(J(g, `monthreportRefresh('2026-11', 215)`).refreshed).toBe(false);
  let r = J(g, 'GAME.state.monthreport.reports[0]');
  expect(r.storesEnd).toBe(10);
  expect(r.cashEndYuan).toBe(1250000);
  // 月账后来读不到了：不冲掉已记下的营收利润
  ev(g, 'GAME.state.valuation = { finHistory: [], finBudget: null };');
  expect(J(g, `monthreportRefresh('2026-11', 216)`).refreshed).toBe(false);
  r = J(g, 'GAME.state.monthreport.reports[0]');
  expect(r.revYuan).toBe(1000000);
  expect(r.profitYuan).toBe(210000);
  expect(r.refreshCount).toBe(0);
});

test('旧月报懒补齐刷新标记，补齐后照常刷新；文案无禁用词', () => {
  const g = newReportGame();
  ev(g, `GAME.state.monthreport = {
    reports: [{ ym: '2026-11', revYuan: null, profitYuan: null, costs: [],
      mom: { revPct: null, profitPct: null }, yoy: { revPct: null, profitPct: null },
      budget: { hasBudget: false, rows: [], note: '' }, comment: '', note: '',
      source: 'auto', generatedDay: 212 }],
    lastDay: 214, seq: 1, log: [] };`);
  expect(ev(g, 'monthreportRestore()')).toBe(true);
  let r = J(g, 'GAME.state.monthreport.reports[0]');
  expect(r.refreshCount).toBe(0);
  expect(r.refreshedDay).toBeNull();
  seedMonths(g);
  const tick = J(g, 'monthreportV253Tick(215)');
  expect(tick.refreshed).toEqual(['2026-11']);
  r = J(g, 'GAME.state.monthreport.reports[0]');
  expect(r.revYuan).toBe(1000000);
  expect(r.refreshCount).toBe(1);
  expect(r.source).toBe('auto');
  expect(r.generatedDay).toBe(212);

  const banned = ['架构', '引擎', '模型口径', '内部模型', '指挥中心', '工作台皮肤',
    '三层架构', 'GOAP', 'Utility', 'LLM', '状态机', '决策引擎', '规则引擎',
    '算法', '权重', '系数', '模拟', '口径', '指标', '看板', '驾驶舱', '中台',
    '数字化', '数据治理', '归因', '对标', '系统', 'Agent', 'AI', 'ESG'];
  const gg = newGuideGame(12, 6000);
  setRep(gg, 75);
  ev(gg, 'guideV253Tick(215)');
  for (const html of [ev(gg, 'guideHTML()'), ev(g, 'monthreportHTML()')]) {
    for (const w of banned) expect(html, '禁词：' + w).not.toContain(w);
  }
  expect(ev(gg, 'typeof GAME.mut.guide.tick')).toBe('function');
  expect(ev(g, 'typeof GAME.mut.monthreport.refresh')).toBe('function');
});
