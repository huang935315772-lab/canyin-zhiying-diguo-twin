/* twin v2.62 · 决议跨年分段与战略追踪自动提醒：
 * 决议营收/利润按年分段读真实账目合起来对总目标，逐年
 * 列示总目标/这一年实际/占总目标多少，读不到的年份标暂无；
 * 规划未来年份提前看目标、责任人、距那一年多少天与家底
 * 差距，不判定不发奖金不记考核；季度节点到期前/到期时/
 * 逾期在卡片与日界提醒，只提醒不自动追踪不扣钱；
 * 没办峰会零变化不落键。 */
import { test, expect } from 'vitest';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createGame, ev } from './harness.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const load = (g, f) => runInContext(fs.readFileSync(path.join(SB, f), 'utf8'), g, { filename: f });
const J = (g, code) => JSON.parse(ev(g, `JSON.stringify(${code})`));
const cash = g => ev(g, 'GAME.state.money.cash');

function newGame(cashYuan = 5000000) {
  const g = createGame();
  load(g, 'summit.js');
  ev(g, `GAME.state.money.cash = ${cashYuan};`);
  return g;
}
/* 账目样本同 v261：2026 年营收 6000万/利润 600万；
 * 2027 年初两月营收 1800万/利润 180万；口碑均分 75；门店 68 家。 */
function injectBooks(g) {
  ev(g, `finLedgerMonths = function (year) {
    if (year === 2026) return [{ ym: '2026-12', revC: 6000000000, netC: 600000000, days: 365 }];
    if (year === 2027) return [{ ym: '2027-02', revC: 1800000000, netC: 180000000, days: 59 }];
    return [];
  };
  GAME.state.customers = { rep: {
    1: { '上班族': 80, '学生': 70 }, 2: { '上班族': 90, '家庭': 60 } } };
  GAME.state.stores.total = 68;`);
}

test('零变化：没办峰会不落键，分段/提前看/提醒只读现算', () => {
  const g = newGame();
  expect(J(g, 'summitTrackReminders()')).toEqual([]);
  expect(J(g, 'summitTrackReminders(500)')).toEqual([]);
  expect(ev(g, 'summitResolutionYearSegments("res-9")')).toBeNull();
  expect(J(g, 'summitPlanYearPreview(2028)').ok).toBe(false);
  expect(J(g, 'summitPlanYearPreview("plan-2028")').ok).toBe(false);
  const ov = J(g, 'summitOverview()');
  expect(ov.tracking.reminders).toEqual([]);
  const html = ev(g, 'summitHTML()');
  expect(html).not.toContain('该追踪了');
  expect(html).not.toContain('提前看看');
  expect(J(g, 'summitV260Tick(500)').changed).toBe(false);
  expect(ev(g, 'GAME.state.summit')).toBeUndefined();
  expect(cash(g)).toBe(5000000);
});

test('决议跨年分段：营收逐年相加对总目标，不再跨年清零', () => {
  const g = newGame();
  injectBooks(g);
  // 第 214 天（2026 年 12 月）立决议，360 天了结，跨到 2027 年
  const id = J(g, `GAME.mut.summit.addResolution({ title: '营收冲到九千万',
    metric: 'rev', target: 90000000, dueInDays: 360, ownerId: 'dept:fin' })`).resolution.id;
  ev(g, 'GAME.state.time.day = 214 + 90;'); // 2027 年 3 月初
  const prog = J(g, `summitTrackProgress('${id}')`);
  // 实际是 2026 年 6000万 + 2027 年 1800万，不再只剩今年的 1800万
  expect(prog.actuals.revYuan).toBe(78000000);
  expect(prog.done).toBeCloseTo(0.867, 3);
  expect(prog.expected).toBe(0.25);
  expect(prog.band).toBe('正常');
  expect(prog.segments.map(s => [s.year, s.state, s.target, s.actual, s.done]))
    .toEqual([
      [2026, '已过完', 90000000, 60000000, 0.667],
      [2027, '今年', 90000000, 18000000, 0.2]]);
  expect(prog.text).toContain('营收目标 ¥90,000,000，实际 ¥78,000,000');
  expect(prog.text).toContain('逐年看：2026 年：总目标 ¥90,000,000，这一年实际 ¥60,000,000，占总目标 67%');
  expect(prog.text).toContain('2027 年：总目标 ¥90,000,000，这一年实际 ¥18,000,000，占总目标 20%');
  // 独立入口与进度里是同一份分段
  expect(J(g, `GAME.sel.summitResolutionYearSegments('${id}')`)).toEqual(prog.segments);
  // 界面逐年列示
  const html = ev(g, 'summitHTML()');
  expect(html).toContain('逐年看看这条决议的账');
  expect(html).toContain('2026 年：总目标 ¥90,000,000，这一年实际 ¥60,000,000，占总目标 67%');
});

test('决议跨年分段：利润同样逐年相加，还没到的年份标暂无不挡对账', () => {
  const g = newGame();
  injectBooks(g);
  const id = J(g, `GAME.mut.summit.addResolution({ title: '利润做到九百万',
    metric: 'profit', target: 9000000, dueInDays: 720, ownerId: 'dept:fin' })`).resolution.id;
  ev(g, 'GAME.state.time.day = 214 + 90;');
  const prog = J(g, `summitTrackProgress('${id}')`);
  expect(prog.actuals.profitYuan).toBe(7800000); // 600万 + 180万
  expect(prog.segments.map(s => s.year)).toEqual([2026, 2027, 2028]);
  expect(prog.segments[2]).toMatchObject({ state: '还没到', actual: null, done: null });
  expect(prog.segments[2].text).toContain('这一年实际 暂无');
  expect(prog.done).toBeCloseTo(0.867, 3);
});

test('决议跨年分段：走过的年份有一年账读不到，合计标暂无不判定', () => {
  const g = newGame();
  // 只有 2027 年账，2026 年读不到
  ev(g, `finLedgerMonths = function (year) {
      return year === 2027 ? [{ ym: '2027-02', revC: 1800000000, netC: 180000000, days: 59 }] : []; };
    GAME.state.stores.total = 68;`);
  const id = J(g, `GAME.mut.summit.addResolution({ title: '营收冲到九千万',
    metric: 'rev', target: 90000000, dueInDays: 360, ownerId: 'dept:fin' })`).resolution.id;
  ev(g, 'GAME.state.time.day = 214 + 90;');
  const prog = J(g, `summitTrackProgress('${id}')`);
  expect(prog.segments[0]).toMatchObject({ year: 2026, actual: null, done: null });
  expect(prog.segments[0].text).toContain('这一年实际 暂无');
  expect(prog.segments[1].actual).toBe(18000000);
  // 不拿 2027 年的数冒充全部：合计暂无、账目暂无、不下判定
  expect(prog.actuals.revYuan).toBeNull();
  expect(prog).toMatchObject({ done: null, band: '账目暂无', quarterDue: true });
  const before = cash(g);
  const no = J(g, `GAME.mut.summit.runQuarterCheck('${id}')`);
  expect(no.ok).toBe(false);
  expect(no.reason).toContain('暂无');
  expect(J(g, 'summitTrackingOverview()').checkpoints).toEqual([]);
  expect(J(g, 'summitTrackingOverview()').assessments).toEqual([]);
  expect(cash(g)).toBe(before);
});

test('决议分段：门店逐年看年末留存与眼下数，不相加；口碑往年标暂无', () => {
  const g = newGame();
  injectBooks(g);
  ev(g, `GAME.state.history = { yearly: [{ year: 2026, storesEnd: 60 }] };`);
  const sid = J(g, `GAME.mut.summit.addResolution({ title: '门店冲到 90 家',
    metric: 'stores', target: 90, dueInDays: 360, ownerId: 'dept:ops' })`).resolution.id;
  const rid = J(g, `GAME.mut.summit.addResolution({ title: '口碑做回 80 分',
    metric: 'reputation', target: 80, dueInDays: 360, ownerId: 'dept:str' })`).resolution.id;
  ev(g, 'GAME.state.time.day = 214 + 90;');
  const sp = J(g, `summitTrackProgress('${sid}')`);
  expect(sp.segments.map(s => [s.year, s.actual])).toEqual([[2026, 60], [2027, 68]]);
  expect(sp.actuals.stores).toBe(68); // 眼下数，不是 60+68
  expect(sp.segments[0].text).toContain('年末门店 60 家');
  const rp = J(g, `summitTrackProgress('${rid}')`);
  expect(rp.segments.map(s => [s.year, s.actual])).toEqual([[2026, null], [2027, 75]]);
  expect(rp.segments[0].note).toContain('往年口碑没有留档');
  expect(rp.actuals.reputation).toBe(75);
});

test('规划未来年份提前看：目标/责任人/天数/家底差距，不判定不发奖金不记考核', () => {
  const g = newGame();
  injectBooks(g);
  // 家底营收 6000万、门店 68 家：2027 年 7000万/78家，2028 年 8000万/88家
  J(g, 'GAME.mut.summit.setPlan({ revYuan: 90000000, stores: 98 })');
  J(g, `GAME.mut.summit.assignTrackOwner('plan-2028', 'dept:ops')`);
  const before = cash(g);
  const pv = J(g, `GAME.sel.summitPlanYearPreview('plan-2028')`);
  expect(pv.ok).toBe(true);
  expect(pv).toMatchObject({ preview: true, year: 2028, band: null, verdict: null });
  expect(pv.targets).toMatchObject({ revYuan: 80000000, stores: 88 });
  expect(pv.owner.name).toBe('王建国');
  expect(pv.daysUntilYearStart).toBe(394); // 第 214 天距 2028 年元旦
  expect(pv.current).toMatchObject({ revYuan: 60000000, stores: 68, baseYear: 2026 });
  expect(pv.gaps).toMatchObject({ revYuan: 20000000, stores: 20 });
  expect(pv.text).toContain('营收目标 ¥80,000,000，眼下家底 ¥60,000,000，还差 ¥20,000,000');
  expect(pv.text).toContain('门店目标 88 家，眼下家底 68 家，还差 20 家');
  expect(pv.text).toContain('距 2028 年还有 394 天');
  expect(pv.text).toContain('不下达成判定、不发奖金、不记考核');
  // 按年份打开是同一份
  expect(J(g, 'summitPlanYearPreview(2028)').text).toBe(pv.text);
  // 进度入口对未来年份只提前看，不给判定、不算到节点
  const prog = J(g, `summitTrackProgress('plan-2028')`);
  expect(prog).toMatchObject({ band: '还没到', done: null, dev: null, quarterDue: false });
  expect(prog.preview.text).toBe(pv.text);
  expect(prog.reminder).toBeNull();
  // 提前看与误追踪都不落考核、不动现金
  expect(J(g, `GAME.mut.summit.runQuarterCheck('plan-2028')`).ok).toBe(false);
  const tr = J(g, 'summitTrackingOverview()');
  expect(tr.checkpoints).toEqual([]);
  expect(tr.assessments).toEqual([]);
  expect(tr.reminders).toEqual([]);
  expect(cash(g)).toBe(before);
  // 界面能打开提前看，且没有给未来年份摆追踪按钮
  const html = ev(g, 'summitHTML()');
  expect(html).toContain('提前看看这一年离目标还差多少');
  expect(html).toContain('距 2028 年还有 394 天');
  expect(html).not.toContain('追踪这一季');
  // 到了那一年就不再提前看，按季追踪
  ev(g, 'GAME.state.time.day = 214 + 90;'); // 2027 年
  expect(J(g, `summitPlanYearPreview('plan-2027')`).ok).toBe(false);
  expect(J(g, `summitPlanYearPreview('plan-2027')`).reason).toContain('已经到了');
  expect(J(g, `summitPlanYearPreview('plan-2028')`).daysUntilYearStart).toBe(304);
});

test('规划提前看：家底读不到标暂无，家底已超过目标明说', () => {
  const g = newGame();
  // 家底读不到按三等分：2028 年营收目标 6000万
  J(g, 'GAME.mut.summit.setPlan({ revYuan: 90000000 })');
  const pv = J(g, `summitPlanYearPreview('plan-2028')`);
  expect(pv.current.revYuan).toBeNull();
  expect(pv.gaps.revYuan).toBeNull();
  expect(pv.text).toContain('眼下家底 暂无，还差多少暂无');
  expect(pv.owner).toBeNull();
  expect(pv.text).toContain('责任人暂无');
  // 家底后来涨过目标：明说已超过，不写负的还差
  ev(g, `finLedgerMonths = function (year) {
    return year === 2026 ? [{ ym: '2026-12', revC: 7000000000, netC: 0, days: 365 }] : []; };`);
  const pv2 = J(g, `summitPlanYearPreview('plan-2028')`);
  expect(pv2.gaps.revYuan).toBe(-10000000);
  expect(pv2.text).toContain('已超过目标 ¥10,000,000');
});

test('自动提醒：到期前 14 天、到期当天、逾期逐段提醒，只提醒不追踪不扣钱', () => {
  const g = newGame();
  injectBooks(g);
  const id = J(g, `GAME.mut.summit.addResolution({ title: '门店冲到 90 家',
    metric: 'stores', target: 90, dueInDays: 360, ownerId: 'dept:ops' })`).resolution.id;
  const before = cash(g);
  // 节点在第 304 天：还差 15 天不提醒，还差 14 天开始提醒
  expect(J(g, 'summitTrackReminders(289)')).toEqual([]);
  const soon = J(g, 'GAME.sel.summitTrackReminders(290)');
  expect(soon.length).toBe(1);
  expect(soon[0]).toMatchObject({ itemId: id, state: '快到了', daysUntil: 14,
    overdueDays: 0, nextDueDay: 304, quarterNo: 1 });
  expect(soon[0].text).toContain('再过 14 天到季度追踪的日子了');
  expect(soon[0].text).toContain('王建国');
  // 日界提醒走既有通道，幂等，不自动追踪、不扣钱
  expect(J(g, 'summitV260Tick(290)').changed).toBe(true);
  let log = J(g, 'summitOverview()').log.map(e => e.text).join('\n');
  expect(log).toContain('再过 14 天到季度追踪的日子了');
  expect(J(g, 'summitV260Tick(290)').changed).toBe(false);
  // 到期当天再提醒一次
  const due = J(g, 'summitTrackReminders(304)');
  expect(due[0]).toMatchObject({ state: '到日子了', daysUntil: 0, overdueDays: 0 });
  expect(J(g, 'summitV260Tick(304)').changed).toBe(true);
  log = J(g, 'summitOverview()').log.map(e => e.text).join('\n');
  expect(log).toContain('今天到季度追踪的日子了');
  expect(J(g, 'summitV260Tick(304)').changed).toBe(false);
  // 逾期 29 天不再刷屏，拖满 30 天再提醒并说清逾期天数
  expect(J(g, 'summitTrackReminders(333)')[0])
    .toMatchObject({ state: '逾期了', overdueDays: 29 });
  expect(J(g, 'summitV260Tick(333)').changed).toBe(false);
  expect(J(g, 'summitV260Tick(334)').changed).toBe(true);
  log = J(g, 'summitOverview()').log.map(e => e.text).join('\n');
  expect(log).toContain('已经逾期 30 天');
  expect(J(g, 'summitV260Tick(334)').changed).toBe(false);
  // 全程只提醒：没有自动落档、没有考核、现金没动
  const tr = J(g, 'summitTrackingOverview()');
  expect(tr.checkpoints).toEqual([]);
  expect(tr.assessments).toEqual([]);
  expect(cash(g)).toBe(before);
  // 卡片上也摆着提醒与逾期天数
  ev(g, 'GAME.state.time.day = 334;');
  const html = ev(g, 'summitHTML()');
  expect(html).toContain('该追踪了');
  expect(html).toContain('已经逾期 30 天');
  expect(html).toContain('追踪这一季');
  // 亲手追踪后这一季的提醒收掉，下一季节点顺延
  expect(J(g, `GAME.mut.summit.runQuarterCheck('${id}')`).ok).toBe(true);
  expect(J(g, 'summitTrackReminders()')).toEqual([]);
  expect(J(g, `summitTrackProgress('${id}')`).nextDueDay).toBe(394);
});

test('自动提醒：规划只提醒到了年份的那条，未来年份不催追踪', () => {
  const g = newGame();
  injectBooks(g);
  J(g, 'GAME.mut.summit.setPlan({ revYuan: 90000000, stores: 98 })');
  J(g, `GAME.mut.summit.assignTrackOwner('plan-2027', 'dept:ops')`);
  const soon = J(g, 'summitTrackReminders(290)');
  expect(soon.map(r => r.itemId)).toEqual(['plan-2027']);
  expect(soon[0].text).toContain('2027 年三年规划目标');
  const due = J(g, 'summitTrackReminders(304)');
  expect(due.map(r => r.itemId)).toEqual(['plan-2027']);
  expect(due[0].overdueDays).toBe(0);
  const overdue = J(g, 'summitTrackReminders(320)');
  expect(overdue.map(r => [r.itemId, r.overdueDays])).toEqual([['plan-2027', 16]]);
  // tick 一步跨到逾期：提醒里直接说清逾期天数
  const before = cash(g);
  expect(J(g, 'summitV260Tick(320)').changed).toBe(true);
  const log = J(g, 'summitOverview()').log.map(e => e.text).join('\n');
  expect(log).toContain('到季度追踪的日子了，已经逾期 16 天');
  expect(J(g, 'summitTrackingOverview()').checkpoints).toEqual([]);
  expect(cash(g)).toBe(before);
});

test('旧档懒补齐：旧决议跨年分段与提醒照常，不串档', () => {
  const g = newGame();
  injectBooks(g);
  ev(g, `GAME.state.summit = {
    reviews: [], plan: null, brandAudits: [],
    tracking: { owners: { 'res-1': { id: 'dept:fin', name: '郑会计',
        deptId: 'fin', deptName: '财务管理中心', role: '财务管理中心负责人' } },
      resolutions: [{ id: 'res-1', title: '营收冲到九千万', metric: 'rev',
        target: 90000000, createdDay: 214, dueDay: 574, status: '推进中' }],
      checkpoints: [], assessments: [], disposals: [], adjustments: [] } };
    GAME.state.time.day = 304;`);
  expect(ev(g, 'summitRestore()')).toBe(true);
  const prog = J(g, `summitTrackProgress('res-1')`);
  expect(prog.actuals.revYuan).toBe(78000000);
  expect(prog.segments.map(s => s.year)).toEqual([2026, 2027]);
  expect(J(g, 'summitTrackReminders()').map(r => r.itemId)).toEqual(['res-1']);
  expect(J(g, 'summitOverview()').reviews).toEqual([]);
});

test('界面：分段/提前看/提醒齐全，无禁词，入口可达', () => {
  const g = newGame();
  injectBooks(g);
  J(g, 'GAME.mut.summit.setPlan({ revYuan: 90000000, stores: 98 })');
  J(g, `GAME.mut.summit.addResolution({ title: '营收冲到九千万', metric: 'rev',
    target: 90000000, dueInDays: 360, ownerId: 'dept:fin' })`);
  ev(g, 'GAME.state.time.day = 304;');
  const html = ev(g, 'summitHTML()');
  const banned = ['架构', '引擎', '模型口径', '内部模型', '指挥中心', '工作台皮肤',
    '三层架构', 'GOAP', 'Utility', 'LLM', '状态机', '决策引擎', '规则引擎',
    '算法', '权重', '系数', '模拟', '口径', '指标', '看板', '驾驶舱', '中台',
    '数字化', '数据治理', '归因', '对标', '系统', 'Agent', 'AI', 'ESG'];
  for (const w of banned) expect(html, '禁词：' + w).not.toContain(w);
  expect(html).toContain('该追踪了');
  expect(html).toContain('逐年看看这条决议的账');
  expect(html).toContain('提前看看这一年离目标还差多少');
  for (const fn of ['summitResolutionYearSegments', 'summitPlanYearPreview',
      'summitTrackReminders']) {
    expect(ev(g, `typeof GAME.sel.${fn}`), fn).toBe('function');
    expect(ev(g, `typeof ${fn}`), fn).toBe('function');
  }
});
