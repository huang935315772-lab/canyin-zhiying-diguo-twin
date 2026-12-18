/* twin v3.74 · 数据口径统一一步：同名指标写清范围（全国/本市/今日/本年/
 * 有档案门店），真矛盾的读同一本账（全国总数账 / 按城店数 / 财务月账），
 * 不改经营数值本身。用法：npx vitest run tests/unit/v374-caliber.test.js */
import { test, expect } from 'vitest';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createGame, ev, put } from './harness.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const load = (g, f) => runInContext(fs.readFileSync(path.join(SB, f), 'utf8'), g, { filename: f });
const J = (g, code) => JSON.parse(ev(g, `JSON.stringify(${code})`));

test('顶栏大数是全国门店，副标写清本市几家', () => {
  const g = createGame();
  const caps = {};
  put(g, '$', sel => { if (!caps[sel]) caps[sel] = { textContent: '' }; return caps[sel]; });
  ev(g, 'GAME.state.stores.total = 68; GAME.state.stores.gz = 8; updateTopCounters()');
  expect(String(caps['#stStoreCount'].textContent)).toBe('68');
  expect(caps['#stStoreSub'].textContent).toBe('全国门店 · 本市 8 家');
});

test('部门页眉/战略/区域行读同一本账：全国总数与各城店数对得上', () => {
  const g = createGame();
  ev(g, `GAME.state.stores.total = 70; GAME.state.stores.gz = 9;
         GAME.state.stores.byCity = { '深圳': 1, '成都': 0, '上海': 2, '北京': 2, '杭州': 1 };
         DEPTS.forEach(deptCaliberLive);`);
  const ops = J(g, `deptById('ops').kpis`);
  expect(ops[0]).toEqual(['全国直营门店', '70 家']);
  expect(ops[2]).toEqual(['本月巡店完成（全国）', '0 / 70 家']); // v4.25 读巡店台账，没记录就是 0，不留旧 61
  const rows = J(g, `deptById('ops').mods.find(m => m.t === '区域运营').rows`);
  expect(rows[0][1]).toBe('广州 9 家 · 深圳 1 家');
  expect(rows[1][1]).toBe('上海 2 家 · 杭州 1 家');
  expect(rows[2][1]).toBe('北京 2 家');
  expect(rows[3]).toEqual(['华西大区（成都）', '成都 0 家', '']);
  expect(rows[4][0]).toContain('城市未分配'); // v4.33 残差不再冒充其他城市
  const ceo = J(g, `deptById('ceo').mods.find(m => m.t === '战略目标追踪').rows`);
  expect(ceo[0][1]).toBe('全国 70 家 · 70%');
  expect(ceo[1][0]).toBe('本年营收目标 ¥3 亿');
  expect(ceo[1][1]).toBe('本年账目暂无'); // 没账不拿旧数顶替
  const qa = J(g, `deptById('qa').kpis`);
  expect(qa[1]).toEqual(['本月巡检（全国）', '0 / 70 家']); // v4.25 读巡检台账，不留旧 64
});

test('本年营收读财务月账合计，与财务总表同一来源', () => {
  const g = createGame();
  ev(g, `GAME.state.money.journalDaily[214] = { inC: 1500000000, outC: 0,
           byAcct: { rev_store: { inC: 1500000000, outC: 0 } } };
         deptCaliberLive(deptById('ceo'));`);
  const ceo = J(g, `deptById('ceo').mods.find(m => m.t === '战略目标追踪').rows`);
  expect(ceo[1][1]).toBe('本年已入账 ¥0.15 亿 · 5%');
});

test('广州全市卡直营店数现算，商圈竞品家数不动', () => {
  const g = createGame();
  load(g, 'map-tabs.js');
  ev(g, 'GAME.state.stores.gz = 9;');
  expect(J(g, `MAPTABS.tradeFor('广州', '广州全市')`).comp).toBe('广州直营门店 9 家运营中');
  expect(J(g, `MAPTABS.tradeFor('广州', '天河商圈')`).comp).toBe('激烈 · 214 家餐饮');
});

test('城市面板与看板标签写清今日商圈/本市/有档案门店', () => {
  const g = createGame();
  load(g, 'citystats.js'); load(g, 'citypanel-render.js'); load(g, 'databoard.js');
  const rows = ev(g, `cpDistrictRowsHTML(cityDistrictStats(214, '广州'))`);
  expect(rows).toContain('今日商圈客流');
  expect(rows).toContain('今日商圈营收');
  expect(rows).toContain('我方/竞品门店');
  const labels = J(g, `DB_METRICS.map(m => m.label)`);
  expect(labels).toContain('全国门店总数');
  expect(labels).toContain('有档案门店今日营收');
  expect(labels).toContain('有档案门店平均健康');
  expect(labels).not.toContain('门店总数');
  expect(labels).not.toContain('各店今日营收');
});
