/* v4.18 工人C 合理性遗留：历史营收（v4.19 改冻结，见下）、员工KPI现算、
 * 市场份额同口径、现金安全天数按日均支出。 */
import { test, expect } from 'vitest';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createGame, ev } from './harness.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const load = (g, f) => runInContext(fs.readFileSync(path.join(SB, f), 'utf8'), g, { filename: f });
const J = (g, code) => JSON.parse(ev(g, `JSON.stringify(${code})`));

test('历史营收：v4.19 冻结定死，扩店/店均涨跌不回溯改历史，标签写现店数', () => {
  const g = createGame();
  load(g, 'ui-deep-v377.js');
  ev(g, `BIZ.storesX = []; GAME.state.stores.total = 68;`);
  expect(ev(g, 'v377OpeningHistYuan()')).toBe(0); // 没数据不编、也不冻结
  ev(g, `BIZ.storesX = [{revenue:10000},{revenue:10000}];`);
  const a = ev(g, 'v377OpeningHistYuan()');
  expect(a).toBe(10000 * 68 * 213);
  ev(g, `GAME.state.stores.total = 80; BIZ.storesX = [{revenue:12000}];`);
  expect(ev(g, 'v377OpeningHistYuan()')).toBe(a); // 扩店不造历史营收
  ev(g, `BIZ.storesX = [{revenue:5000}]; GAME.state.stores.total = 70;`);
  expect(ev(g, 'v377OpeningHistYuan()')).toBe(a); // 店均跌也不回落
  expect(ev(g, 'v377CumLabel(80)')).toContain('80');
  expect(ev(g, 'v377CumLabel(80)')).toContain('接管前');
});

test('员工KPI现算：流失率/编制满足率/储备店长读名册与流水', () => {
  const g = createGame();
  const v = J(g, `hrKpiLiveValues(
    [{pos:'区域经理'},{pos:'运营督导'},{pos:'专员'},{pos:'店长教练'}],
    [{day:210,kind:'离职'},{day:180,kind:'离职'},{day:212,kind:'入职'}],
    8, 214)`);
  expect(v.headcount).toBe(4);
  expect(v.leavers30).toBe(1); // 只算近30天
  expect(v.churnPct).toBeCloseTo(20, 5); // 1/(4+1)
  expect(v.fillPct).toBe(50); // 4/8
  expect(v.reserve).toBe(3);
  ev(g, `EMP = [{id:1,dept:'ops',pos:'区域经理',status:'在职'},
               {id:2,dept:'hr',pos:'专员',status:'在职'}];
         XFLOWS = [{day:213,kind:'离职',text:'x'}];`);
  ev(g, `deptCaliberLive(deptById('hr'))`);
  const kpis = J(g, `deptById('hr').kpis`);
  const byLabel = Object.fromEntries(kpis);
  expect(byLabel['月度流失率']).toContain('33.3%');
  expect(byLabel['储备店长']).toBe('1 人');
  expect(byLabel['编制满足率']).not.toBe('94%');
});

test('市场份额：无参调用读当下时刻，分子分母同为今日开门至今', () => {
  const g = createGame();
  load(g, 'citystats.js');
  ev(g, `GAME.state.stores.total = 68; GAME.state.stores.gz = 8;
    GAME.state.stores.list = [
      {id:1,city:'广州',revenue:0,todayRev:3000},
      {id:2,city:'广州',revenue:0,todayRev:3000},
      {id:3,city:'上海',revenue:0,todayRev:6000}];
    GAME.state.time.day = 214; GAME.state.time.min = 630;`);
  const share = ev(g, `cityOurShare(undefined, undefined, '广州')`);
  const soFar = ev(g, `cityMarketDaySoFar(214, 630, '广州')`);
  const our = ev(g, `cityOurRevenue('广州')`);
  expect(share).toBeCloseTo(our / soFar, 10);
  expect(share).toBeGreaterThan(0);
  expect(share).toBeLessThan(1);
  expect(ev(g, 'cityShareCaliberText()')).toContain('开门至今');
  const panel = fs.readFileSync(path.join(SB, 'citypanel-render.js'), 'utf8');
  expect(panel).toContain('占全市份额（今日开门至今）');
});

test('现金安全天数：按近30天账目日均支出算，无账才回退并标注', () => {
  const g = createGame();
  ev(g, `GAME.state.money.journalDaily = {
      212:{inC:0,outC:30000000,byAcct:{}},
      213:{inC:0,outC:50000000,byAcct:{}},
      180:{inC:0,outC:999000000,byAcct:{}} };
    GAME.state.time.day = 214;`);
  const spend = J(g, 'hqDailySpendYuan()');
  expect(spend.days).toBe(2); // 180天在30天窗外
  expect(spend.dailyYuan).toBe(400000); // (30万+50万)/2
  expect(J(g, 'hqCashSafeDays(1200000, 400000)')).toBe(3);
  expect(J(g, 'hqCashSafeDays(-100, 400000)')).toBe(0);
  expect(J(g, 'hqCashSafeDays(1200000, 0)')).toBeNull();
  const hq = fs.readFileSync(path.join(SB, 'hq.js'), 'utf8');
  expect(hq).toContain('日均支出');
  expect(hq).not.toContain('totalCost * 0.35');
});
