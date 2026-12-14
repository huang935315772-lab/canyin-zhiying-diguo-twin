/* twin v2.63 · 决议首年双口径：
 * 首年实际是这一年全年账目（含立决议之前月份），对总目标
 * 合计仍按全年数算（与 v2.62 一致、零行为变化）；另把立
 * 决议所在月起的后段单独摆出与全年数并列，只作参考、不
 * 另加进合计。定案按月切，立决议那个月整月算在后段。
 * 分段账沿用月账 → 每日总账 → 每日营业留存，读不到标暂无；
 * 门店与口碑不拆首年；没办峰会零变化不落键。 */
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
/* 月账样本：2026 年 1—9 月每月营收 400万/利润 40万，
 * 10—12 月每月营收 600万/利润 60万（全年营收 5400万、
 * 利润 540万）；2027 年 1—3 月每月营收 600万/利润 60万。 */
function injectMonthly(g) {
  ev(g, `finLedgerMonths = function (year) {
    var rows = [];
    function row(y, m, revYuan, netYuan) {
      rows.push({ ym: y + '-' + (m < 10 ? '0' : '') + m, m: m,
        revC: revYuan * 100, netC: netYuan * 100, days: 30 });
    }
    if (year === 2026) {
      for (var m = 1; m <= 9; m++) row(2026, m, 4000000, 400000);
      for (var m2 = 10; m2 <= 12; m2++) row(2026, m2, 6000000, 600000);
    }
    if (year === 2027) {
      for (var m3 = 1; m3 <= 3; m3++) row(2027, m3, 6000000, 600000);
    }
    return rows;
  };
  GAME.state.stores.total = 68;`);
}

test('零变化：没办峰会不落键，首年双口径只读现算', () => {
  const g = newGame();
  expect(ev(g, 'summitResolutionFirstYear("res-9")')).toBeNull();
  expect(ev(g, 'GAME.sel.summitResolutionFirstYear("res-9")')).toBeNull();
  const html = ev(g, 'summitHTML()');
  expect(html).not.toContain('立下之后');
  expect(J(g, 'summitV260Tick(500)').changed).toBe(false);
  expect(ev(g, 'GAME.state.summit')).toBeUndefined();
  expect(cash(g)).toBe(5000000);
});

test('首年双口径对平：10 月立营收决议，全年与后段并列，合计仍按全年', () => {
  const g = newGame();
  injectMonthly(g);
  ev(g, 'GAME.state.time.day = 165;'); // 2026 年 10 月 15 日
  const id = J(g, `GAME.mut.summit.addResolution({ title: '营收冲到九千万',
    metric: 'rev', target: 90000000, dueInDays: 360, ownerId: 'dept:fin' })`).resolution.id;
  ev(g, 'GAME.state.time.day = 165 + 180;'); // 跨到 2027 年
  const prog = J(g, `summitTrackProgress('${id}')`);
  // 合计与 v2.62 一致：2026 全年 5400万 + 2027 年 1800万，
  // 不是后段 1800万 + 2027 年 1800万
  expect(prog.actuals.revYuan).toBe(72000000);
  expect(prog.done).toBeCloseTo(0.8, 3);
  expect(prog.segments.map(s => [s.year, s.actual]))
    .toEqual([[2026, 54000000], [2027, 18000000]]);
  const fy = prog.firstYear;
  expect(fy).toMatchObject({ year: 2026, startMonth: 10, startYm: '2026-10',
    target: 90000000, fullActual: 54000000, fullDone: 0.6,
    preActual: 36000000, postActual: 18000000, postDone: 0.2,
    preCount: 9, postCount: 3, targetBasis: 'fullYear' });
  // 前后两段加起来与全年数对平
  expect(fy.preActual + fy.postActual).toBe(fy.fullActual);
  expect(fy.text).toContain('2026 年全年营收实际 ¥54,000,000（立决议之前月份也算在内），占总目标 60%，对总目标按这个全年数算');
  expect(fy.text).toContain('只看立下之后（10 月起）营收 ¥18,000,000，占总目标 20%，摆出来参考，不再加进合计');
  expect(fy.text).toContain('立下之前（1—9 月）营收 ¥36,000,000');
  expect(fy.text).toContain('立决议的那个月整月算在立下之后这一段里');
  // 独立入口、逐年分段首段、进度里是同一份
  expect(J(g, `GAME.sel.summitResolutionFirstYear('${id}')`)).toEqual(fy);
  expect(prog.segments[0].firstYear).toEqual(fy);
  expect(prog.segments[1].firstYear).toBeUndefined();
  expect(prog.text).toContain('只看立下之后（10 月起）营收 ¥18,000,000');
  // 界面主卡与逐年明细都摆双口径
  const html = ev(g, 'summitHTML()');
  expect(html).toContain('对总目标按这个全年数算');
  expect(html).toContain('只看立下之后（10 月起）营收 ¥18,000,000');
});

test('利润决议同样双口径：跨年合计仍按全年，后段只参考', () => {
  const g = newGame();
  injectMonthly(g);
  ev(g, 'GAME.state.time.day = 191;'); // 2026 年 11 月 10 日
  const id = J(g, `GAME.mut.summit.addResolution({ title: '利润做到九百万',
    metric: 'profit', target: 9000000, dueInDays: 720, ownerId: 'dept:fin' })`).resolution.id;
  ev(g, 'GAME.state.time.day = 191 + 180;');
  const prog = J(g, `summitTrackProgress('${id}')`);
  // 2026 全年利润 540万 + 2027 年 180万
  expect(prog.actuals.profitYuan).toBe(7200000);
  const fy = prog.firstYear;
  // 立下之前 1—10 月：9×40万 + 60万；后段 11—12 月：2×60万
  expect(fy).toMatchObject({ startMonth: 11, fullActual: 5400000,
    preActual: 4200000, postActual: 1200000, postDone: 0.133 });
  expect(fy.preActual + fy.postActual).toBe(fy.fullActual);
  expect(fy.text).toContain('只看立下之后（11 月起）利润 ¥1,200,000');
  expect(prog.segments.map(s => s.year)).toEqual([2026, 2027, 2028]);
  expect(prog.segments[2].actual).toBeNull();
});

test('账读不到标暂无：全年与前后段都不编数，不下判定', () => {
  const g = newGame();
  ev(g, `finLedgerMonths = function () { return []; };
    GAME.state.stores.total = 68;`);
  ev(g, 'GAME.state.time.day = 165;');
  const id = J(g, `GAME.mut.summit.addResolution({ title: '营收冲到九千万',
    metric: 'rev', target: 90000000, dueInDays: 360, ownerId: 'dept:fin' })`).resolution.id;
  ev(g, 'GAME.state.time.day = 165 + 180;');
  const prog = J(g, `summitTrackProgress('${id}')`);
  expect(prog.firstYear).toMatchObject({ fullActual: null, fullDone: null,
    preActual: null, postActual: null, postDone: null });
  expect(prog.firstYear.text).toContain('全年营收实际 暂无');
  expect(prog.firstYear.text).toContain('只看立下之后（10 月起）营收 暂无');
  expect(prog.actuals.revYuan).toBeNull();
  expect(prog.band).toBe('账目暂无');
  expect(ev(g, 'summitHTML()')).toContain('只看立下之后（10 月起）营收 暂无');
});

test('只有立下之前月份账：后段标暂无，合计仍是全年数', () => {
  const g = newGame();
  ev(g, `finLedgerMonths = function (year) {
      if (year !== 2026) return [];
      var rows = [];
      for (var m = 1; m <= 9; m++) rows.push({ ym: '2026-0' + m, m: m,
        revC: 400000000, netC: 40000000, days: 30 });
      return rows;
    };
    GAME.state.stores.total = 68;`);
  ev(g, 'GAME.state.time.day = 165;');
  const id = J(g, `GAME.mut.summit.addResolution({ title: '营收冲到九千万',
    metric: 'rev', target: 90000000, dueInDays: 360, ownerId: 'dept:fin' })`).resolution.id;
  const prog = J(g, `summitTrackProgress('${id}')`);
  expect(prog.firstYear).toMatchObject({ fullActual: 36000000,
    preActual: 36000000, postActual: null, preCount: 9, postCount: 0 });
  expect(prog.firstYear.text).toContain('只看立下之后（10 月起）营收 暂无');
  expect(prog.firstYear.note).toContain('立下之后留了 0 个月账');
  // 合计不因后段暂无而清零，仍按全年数对目标
  expect(prog.actuals.revYuan).toBe(36000000);
});

test('只有立下之后月份账：之前段标暂无，不拿后段冒充全年', () => {
  const g = newGame();
  ev(g, `finLedgerMonths = function (year) {
      if (year !== 2026) return [];
      return [10, 11, 12].map(function (m) {
        return { ym: '2026-' + m, m: m, revC: 600000000,
          netC: 60000000, days: 30 };
      });
    };
    GAME.state.stores.total = 68;`);
  ev(g, 'GAME.state.time.day = 165;');
  const id = J(g, `GAME.mut.summit.addResolution({ title: '营收冲到九千万',
    metric: 'rev', target: 90000000, dueInDays: 360, ownerId: 'dept:fin' })`).resolution.id;
  const prog = J(g, `summitTrackProgress('${id}')`);
  expect(prog.firstYear).toMatchObject({ fullActual: 18000000,
    preActual: null, postActual: 18000000, preCount: 0, postCount: 3 });
  expect(prog.firstYear.text).toContain('立下之前（1—9 月）营收 暂无');
  expect(prog.actuals.revYuan).toBe(18000000);
});

test('一月立决议：全年都在后段，之前段为零且对平', () => {
  const g = newGame();
  injectMonthly(g);
  ev(g, 'GAME.state.time.day = 252;'); // 2027 年 1 月 10 日
  const id = J(g, `GAME.mut.summit.addResolution({ title: '营收冲到九千万',
    metric: 'rev', target: 90000000, dueInDays: 360, ownerId: 'dept:fin' })`).resolution.id;
  ev(g, 'GAME.state.time.day = 252 + 90;');
  const prog = J(g, `summitTrackProgress('${id}')`);
  expect(prog.firstYear).toMatchObject({ year: 2027, startMonth: 1,
    fullActual: 18000000, preActual: 0, postActual: 18000000 });
  expect(prog.firstYear.preActual + prog.firstYear.postActual)
    .toBe(prog.firstYear.fullActual);
  expect(prog.firstYear.text).toContain('决议一开年就立下了');
  expect(prog.actuals.revYuan).toBe(18000000);
});

test('单年决议界面也摆双口径，不等跨年', () => {
  const g = newGame();
  injectMonthly(g);
  ev(g, 'GAME.state.time.day = 165;');
  const id = J(g, `GAME.mut.summit.addResolution({ title: '年底营收冲一冲',
    metric: 'rev', target: 90000000, dueInDays: 60, ownerId: 'dept:fin' })`).resolution.id;
  const prog = J(g, `summitTrackProgress('${id}')`);
  expect(prog.segments.length).toBe(1);
  expect(prog.firstYear).toMatchObject({ fullActual: 54000000,
    postActual: 18000000 });
  expect(prog.text).toContain('2026 年这一年到眼下营收实际 ¥54,000,000');
  const html = ev(g, 'summitHTML()');
  expect(html).toContain('只看立下之后（10 月起）营收 ¥18,000,000');
  expect(html).not.toContain('逐年看看这条决议的账');
});

test('月账读不到退到每日总账与每日营业留存分段', () => {
  const g = newGame();
  ev(g, `finLedgerMonths = function () { return []; };
    GAME.state.stores.total = 68;
    GAME.state.money.journalDaily = {
      135: { inC: 100000000, outC: 90000000,
        byAcct: { rev_store: { inC: 100000000 } } },
      170: { inC: 200000000, outC: 180000000,
        byAcct: { rev_store: { inC: 200000000 } } } };`);
  ev(g, 'GAME.state.time.day = 165;'); // 10 月 15 日立决议
  const id = J(g, `GAME.mut.summit.addResolution({ title: '营收冲到三百万',
    metric: 'rev', target: 3000000, dueInDays: 360, ownerId: 'dept:fin' })`).resolution.id;
  const fy = J(g, `summitResolutionFirstYear('${id}')`);
  // 9 月 15 日（第 135 天）100万在之前段，10 月 20 日 200万在后段
  expect(fy).toMatchObject({ fullActual: 3000000, preActual: 1000000,
    postActual: 2000000, preCount: 1, postCount: 1, countUnit: '天' });
  expect(fy.preActual + fy.postActual).toBe(fy.fullActual);

  const g2 = newGame();
  ev(g2, `finLedgerMonths = function () { return []; };
    GAME.state.stores.total = 68;
    SIM = { cashHistory: [
      { day: 135, rev: 1000000, profit: 100000 },
      { day: 170, rev: 2000000, profit: 200000 } ] };`);
  ev(g2, 'GAME.state.time.day = 165;');
  const id2 = J(g2, `GAME.mut.summit.addResolution({ title: '利润做到三十万',
    metric: 'profit', target: 300000, dueInDays: 360, ownerId: 'dept:fin' })`).resolution.id;
  const fy2 = J(g2, `summitResolutionFirstYear('${id2}')`);
  expect(fy2).toMatchObject({ fullActual: 300000, preActual: 100000,
    postActual: 200000, countUnit: '天' });
  expect(fy2.preActual + fy2.postActual).toBe(fy2.fullActual);
});

test('门店与口碑决议不拆首年，界面无禁词，入口可达', () => {
  const g = newGame();
  injectMonthly(g);
  ev(g, `GAME.state.customers = { rep: { 1: { '上班族': 80 } } };`);
  const sid = J(g, `GAME.mut.summit.addResolution({ title: '门店冲到 90 家',
    metric: 'stores', target: 90, dueInDays: 360, ownerId: 'dept:ops' })`).resolution.id;
  const rid = J(g, `GAME.mut.summit.addResolution({ title: '口碑做回 80 分',
    metric: 'reputation', target: 80, dueInDays: 360, ownerId: 'dept:str' })`).resolution.id;
  const ridRev = J(g, `GAME.mut.summit.addResolution({ title: '营收冲到九千万',
    metric: 'rev', target: 90000000, dueInDays: 360, ownerId: 'dept:fin' })`).resolution.id;
  expect(ev(g, `summitResolutionFirstYear('${sid}')`)).toBeNull();
  expect(ev(g, `summitResolutionFirstYear('${rid}')`)).toBeNull();
  expect(J(g, `summitTrackProgress('${sid}')`).firstYear).toBeNull();
  expect(J(g, `summitTrackProgress('${ridRev}')`).firstYear).not.toBeNull();
  const html = ev(g, 'summitHTML()');
  const banned = ['架构', '引擎', '模型口径', '内部模型', '指挥中心', '工作台皮肤',
    '三层架构', 'GOAP', 'Utility', 'LLM', '状态机', '决策引擎', '规则引擎',
    '算法', '权重', '系数', '模拟', '口径', '指标', '看板', '驾驶舱', '中台',
    '数字化', '数据治理', '归因', '对标', '系统', 'Agent', 'AI', 'ESG'];
  for (const w of banned) expect(html, '禁词：' + w).not.toContain(w);
  expect(html).toContain('只看立下之后');
  expect(ev(g, 'typeof GAME.sel.summitResolutionFirstYear')).toBe('function');
  expect(ev(g, 'typeof summitResolutionFirstYear')).toBe('function');
});

test('旧档决议首年双口径照常，只读现算不往存档里加键', () => {
  const g = newGame();
  injectMonthly(g);
  ev(g, `GAME.state.summit = {
    reviews: [], plan: null, brandAudits: [],
    tracking: { owners: {},
      resolutions: [{ id: 'res-1', title: '营收冲到九千万', metric: 'rev',
        target: 90000000, createdDay: 165, dueDay: 525, status: '推进中' }],
      checkpoints: [], assessments: [], disposals: [], adjustments: [] } };
    GAME.state.time.day = 345;`);
  expect(ev(g, 'summitRestore()')).toBe(true);
  const before = ev(g, 'JSON.stringify(GAME.state.summit.tracking.resolutions)');
  const prog = J(g, `summitTrackProgress('res-1')`);
  expect(prog.actuals.revYuan).toBe(72000000);
  expect(prog.firstYear).toMatchObject({ fullActual: 54000000,
    preActual: 36000000, postActual: 18000000 });
  ev(g, 'summitHTML()');
  // 渲染与现算不往决议记录里塞新字段，存档格式不变
  expect(ev(g, 'JSON.stringify(GAME.state.summit.tracking.resolutions)'))
    .toBe(before);
});
