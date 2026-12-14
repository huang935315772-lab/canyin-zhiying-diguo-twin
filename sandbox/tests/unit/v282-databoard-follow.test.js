/* twin v2.82 · 经营总览异动派人盯着改（sandbox/databoard.js）。
 * 此前「最近账目哪里不对劲」只报数、没法动手。本版：坏异动（开支涨 /
 * 收入跌，房租税费利息置办家当除外）可亲手派人盯一周，真花钱；
 * 一周后按真实账本复算这项有没有往平日回落——回落过半店员顺气
 * （满意度 +1，封顶 98），回落一截不动，没改出样子白忙一周
 * （满意度 -1，下限 5）；账没记够不乱判。满意度再进既有来客 /
 * 留人那条链，本文件不另算钱、不另补营收，防双计。
 * 不派零副作用；预检只读不落键；现金不够整笔拒绝；同项同时只派
 * 一趟、全公司至多两趟、结完 21 天内不再派同一项；跳天与逐日一致；
 * 旧档残缺记录清洗封顶。加载同 v247-data。 */
import { test, expect } from 'vitest';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createGame, ev } from './harness.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const load = (g, f) => runInContext(fs.readFileSync(path.join(SB, f), 'utf8'), g, { filename: f });
const J = (g, code) => JSON.parse(ev(g, `JSON.stringify(${code})`));
const cash = g => ev(g, 'GAME.sel.cash()');

function newGame() {
  const g = createGame();
  load(g, 'databoard.js');
  ev(g, `GAME.state.stores.list = [
    { id: 1, name: '行无疆·广州1店', city: '广州', health: 88, revenue: 9000, seats: 60, rating: 4.6 },
    { id: 2, name: '行无疆·广州2店', city: '广州', health: 72, revenue: 7000, seats: 50, rating: 4.3 },
  ];
  GAME.state.sim2.emp3 = { staff: { 1: [
      { id: 'e1', satisfaction: 72 }, { id: 'e2', satisfaction: 97.6 },
      { id: 'e3' } ],
    2: [ { id: 'e4', satisfaction: 6 } ] } };
  GAME.mut.money.earn(1000000, 'v282注资');`);
  return g;
}
/* 记账：fromDay 起 days 天，每天营收 rev、食材 food、房租 rent（元）。 */
function journal(g, fromDay, days, rev, food, rent = 0) {
  ev(g, `for (var d = ${fromDay}; d < ${fromDay + days}; d++) {
    GAME.state.money.journalDaily[d] = { inC: ${rev * 100}, outC: ${(food + rent) * 100}, byAcct: {
      rev_store: { inC: ${rev * 100}, outC: 0 },
      food: { inC: 0, outC: ${food * 100} },
      rent: { inC: 0, outC: ${rent * 100} } } };
  }`);
}
/* 平日食材 ¥10,000/天，第 214 天涨到 ¥16,000（+60%，多出 ¥6,000）。 */
function foodAnomalyGame() {
  const g = newGame();
  journal(g, 207, 7, 40000, 10000);
  journal(g, 214, 1, 40000, 16000);
  return g;
}
const sats = g => J(g, 'GAME.state.sim2.emp3.staff[1].map(e => e.satisfaction == null ? null : e.satisfaction)')
  .concat(J(g, 'GAME.state.sim2.emp3.staff[2].map(e => e.satisfaction)'));

test('预检只读 + 开局零变化：报价写清花费与日子，看板渲染不落键不动钱', () => {
  const g = foodAnomalyGame();
  const cash0 = cash(g);
  const p = J(g, "dbAnomFollowPlan('food')");
  expect(p.ok).toBe(true);
  expect(p.cost).toBe(4300);            // 4000 + 多出 6000 的 5%
  expect(p.days).toBe(7);
  expect(p.settleDay).toBe(221);
  expect(p.label).toBe('食材开支');
  expect(p.note).toContain('派人盯着改一周');
  expect(p.note).toContain('不派也行');
  const html = ev(g, 'dbBoardHTML()');
  expect(html).toContain('data-db-follow="food"');
  expect(html).toContain('派人盯着改一周');
  expect(ev(g, 'GAME.state.databoard')).toBeUndefined();
  expect(cash(g)).toBe(cash0);
  expect(sats(g)).toEqual([72, 97.6, null, 6]);
  expect(ev(g, 'typeof GAME.mut.databoard.followAnomaly')).toBe('function');
  expect(ev(g, 'typeof GAME.mut.databoard.followPlan')).toBe('function');
});

test('没异动 / 好异动 / 房租这类派不了：拒绝且零副作用', () => {
  const g = newGame();
  journal(g, 207, 7, 40000, 10000, 5000);
  journal(g, 214, 1, 52000, 10000, 9000); // 营收涨（好事）、房租涨（派不了）
  const cash0 = cash(g);
  for (const acct of ['rev_store', 'rent', 'food', '不存在', '__proto__']) {
    const r = J(g, `dbAnomFollowStart(${JSON.stringify(acct)})`);
    expect(r.ok, acct).toBe(false);
    expect(r.reason.length, acct).toBeGreaterThan(0);
  }
  expect(cash(g)).toBe(cash0);
  expect(ev(g, 'GAME.state.databoard')).toBeUndefined();
  expect(ev(g, 'dbBoardHTML()')).not.toContain('data-db-follow');
});

test('现金不够整笔拒绝：原因写清余额与所需，不落键', () => {
  const g = foodAnomalyGame();
  ev(g, 'GAME.state.money.cash = 4000');
  const r = J(g, "dbAnomFollowStart('food')");
  expect(r.ok).toBe(false);
  expect(r.reason).toContain('¥4,000');
  expect(r.reason).toContain('¥4,300');
  expect(cash(g)).toBe(4000);
  expect(ev(g, 'GAME.state.databoard')).toBeUndefined();
});

test('派成真扣钱：一周后食材回落过半，店员满意度 +1 封顶，只结一次', () => {
  const g = foodAnomalyGame();
  const cash0 = cash(g);
  const r = J(g, "GAME.mut.databoard.followAnomaly('food')");
  expect(r.ok).toBe(true);
  expect(r.note).toContain('盯着改');
  expect(cash(g)).toBe(cash0 - 4300);
  // 同一项连点拒绝，不重复扣
  expect(J(g, "dbAnomFollowStart('food')").ok).toBe(false);
  expect(cash(g)).toBe(cash0 - 4300);
  expect(ev(g, 'dbBoardHTML()')).toContain('正盯着改');
  // 一周里食材回落到 ¥11,000/天（多出的 6000 只剩 1000，回落过半）
  journal(g, 215, 7, 40000, 11000);
  ev(g, 'GAME.state.time.day = 220; dbAnomFollowTick(220);');
  expect(sats(g)).toEqual([72, 97.6, null, 6]); // 没到期不动人
  ev(g, 'GAME.state.time.day = 221; dbAnomFollowTick(221);');
  expect(sats(g)).toEqual([73, 98, null, 7]);   // +1，97.6 封顶 98，没记满意度的人不动
  expect(cash(g)).toBe(cash0 - 4300);           // 回落的钱已在少花的账里，不再补一笔
  const hist = J(g, 'GAME.state.databoard.follow.history');
  expect(hist.length).toBe(1);
  expect(hist[0].outcome).toBe('改出样子');
  expect(hist[0].satDelta).toBe(1);
  expect(hist[0].followAvgYuan).toBe(11000);
  // 重复推进不重复结
  ev(g, 'dbAnomFollowTick(221); dbAnomFollowTick(240);');
  expect(sats(g)).toEqual([73, 98, null, 7]);
  expect(J(g, 'GAME.state.databoard.follow.history').length).toBe(1);
});

test('没改出样子白忙一周满意度 -1；回落一截不动；跳天与逐日一致', () => {
  const setup = foodAfter => {
    const g = foodAnomalyGame();
    expect(J(g, "dbAnomFollowStart('food')").ok).toBe(true);
    journal(g, 215, 7, 40000, foodAfter);
    return g;
  };
  const stuck = setup(16000);                    // 一分没回落
  ev(stuck, 'GAME.state.time.day = 221; dbAnomFollowTick(221);');
  expect(sats(stuck)).toEqual([71, 96.6, null, 5]); // -1，下限 5
  expect(J(stuck, 'GAME.state.databoard.follow.history')[0].outcome).toBe('没改出样子');

  const partial = setup(14000);                  // 多出 6000 剩 4000，回落三分之一
  ev(partial, 'GAME.state.time.day = 221; dbAnomFollowTick(221);');
  expect(sats(partial)).toEqual([72, 97.6, null, 6]);
  expect(J(partial, 'GAME.state.databoard.follow.history')[0].outcome).toBe('改了一点');

  const daily = setup(11000), jump = setup(11000);
  for (let d = 215; d <= 240; d++) ev(daily, `GAME.state.time.day = ${d}; dbAnomFollowTick(${d});`);
  ev(jump, 'GAME.state.time.day = 240; dbAnomFollowTick(240);');
  expect(sats(jump)).toEqual(sats(daily));
  expect(J(jump, 'GAME.state.databoard.follow.history'))
    .toEqual(J(daily, 'GAME.state.databoard.follow.history'));
});

test('收入跌也能派：营收一周后爬回平日附近，同样算改出样子', () => {
  const g = newGame();
  journal(g, 207, 7, 40000, 10000);
  journal(g, 214, 1, 28000, 10000);              // 营收跌 30%
  const p = J(g, "dbAnomFollowPlan('rev_store')");
  expect(p.ok).toBe(true);
  expect(p.cost).toBe(4600);                     // 4000 + 少了 12000 的 5%
  expect(J(g, "dbAnomFollowStart('rev_store')").ok).toBe(true);
  journal(g, 215, 7, 39000, 10000);
  ev(g, 'GAME.state.time.day = 221; dbAnomFollowTick(221);');
  expect(sats(g)).toEqual([73, 98, null, 7]);
  expect(J(g, 'GAME.state.databoard.follow.history')[0].outcome).toBe('改出样子');
});

test('账没记够不乱判：到期先等，满 14 天还不够就收尾不动人', () => {
  const g = foodAnomalyGame();
  expect(J(g, "dbAnomFollowStart('food')").ok).toBe(true);
  journal(g, 215, 2, 40000, 11000);              // 一周里只记了 2 天账
  ev(g, 'GAME.state.time.day = 221; dbAnomFollowTick(221);');
  expect(J(g, 'Object.keys(GAME.state.databoard.follow.active)')).toEqual(['food']);
  expect(sats(g)).toEqual([72, 97.6, null, 6]);
  ev(g, 'GAME.state.time.day = 228; dbAnomFollowTick(228);');
  expect(J(g, 'Object.keys(GAME.state.databoard.follow.active)')).toEqual([]);
  expect(sats(g)).toEqual([72, 97.6, null, 6]);
  expect(J(g, 'GAME.state.databoard.follow.history')[0].outcome).toBe('账没记够');
});

test('全公司至多两趟 + 结完 21 天内不再派同一项', () => {
  const g = newGame();
  // 食材、营收、房租都异动（房租派不了），再加水电异动凑第三趟
  ev(g, `for (var d = 207; d < 214; d++) {
    GAME.state.money.journalDaily[d] = { inC: 4000000, outC: 1500000, byAcct: {
      rev_store: { inC: 4000000, outC: 0 }, food: { inC: 0, outC: 1000000 },
      util: { inC: 0, outC: 200000 }, refund: { inC: 0, outC: 100000 } } };
  }
  GAME.state.money.journalDaily[214] = { inC: 2800000, outC: 2900000, byAcct: {
    rev_store: { inC: 2800000, outC: 0 }, food: { inC: 0, outC: 1600000 },
    util: { inC: 0, outC: 500000 }, refund: { inC: 0, outC: 400000 } } };`);
  expect(J(g, "dbAnomFollowStart('food')").ok).toBe(true);
  expect(J(g, "dbAnomFollowStart('util')").ok).toBe(true);
  const third = J(g, "dbAnomFollowStart('refund')");
  expect(third.ok).toBe(false);
  expect(third.reason).toContain('两趟');
  // 结完食材这一趟后 21 天内不再派食材
  journal(g, 215, 7, 40000, 11000);
  ev(g, 'GAME.state.time.day = 221; dbAnomFollowTick(221);');
  journal(g, 235, 7, 40000, 10000);
  journal(g, 242, 1, 40000, 16000);
  ev(g, 'GAME.state.time.day = 241;');
  // 第 241 天账面异动以 242 天为准还没发生，先把日子与账对齐再验冷却
  ev(g, 'GAME.state.time.day = 242;');
  expect(J(g, "dbAnomFollowPlan('food')").ok).toBe(true); // 221+21=242，冷却满
  ev(g, 'GAME.state.databoard.follow.lastSettle.food = 230;');
  const cd = J(g, "dbAnomFollowPlan('food')");
  expect(cd.ok).toBe(false);
  expect(cd.reason).toContain('刚盯过');
});

test('旧档残缺记录清洗：坏数封顶、假异动丢弃、恢复默认排法不误删跟进账', () => {
  const g = foodAnomalyGame();
  ev(g, `GAME.state.databoard = { follow: { seq: NaN,
    active: { food: { acct: 'food', label: '食材开支', income: false,
        startDay: 214, settleDay: 99999, cost: 999999999,
        baselineAvgC: 1000000, anomalyC: 1600000, excessC: 600000 },
      rent: { acct: 'rent', startDay: 214, excessC: 100 },
      junk: null },
    history: [null, { acct: 'food', outcome: '改出样子', satDelta: 99 }],
    lastSettle: { food: 'x', util: 200 } } };
  dbRestore();`);
  const f = J(g, 'GAME.state.databoard.follow');
  expect(Object.keys(f.active)).toEqual(['food']);
  expect(f.active.food.settleDay).toBe(221);     // 按开始日复算，不认改坏的
  expect(f.active.food.cost).toBeLessThanOrEqual(12000);
  expect(f.history.length).toBe(1);
  expect(f.history[0].satDelta).toBeLessThanOrEqual(1);
  expect(f.lastSettle).toEqual({ util: 200 });
  expect(Number.isFinite(f.seq)).toBe(true);
  // 恢复默认排法只清布局，跟进账留着
  ev(g, "GAME.mut.databoard.setLayout(['cash']); GAME.mut.databoard.reset();");
  expect(ev(g, 'GAME.state.databoard.follow')).toBeTruthy();
  // 清洗后的记录照常结算一次
  journal(g, 215, 7, 40000, 11000);
  ev(g, 'GAME.state.time.day = 221; dbAnomFollowTick(221);');
  expect(sats(g)).toEqual([73, 98, null, 7]);
});

test('界面接线与文案：总览按钮有宿主绑定、日界有推进、新文案无架构词', () => {
  const hq = fs.readFileSync(path.join(SB, 'hq.js'), 'utf8');
  expect(hq).toContain('data-db-follow');
  expect(hq).toContain('followAnomaly');
  const sim = fs.readFileSync(path.join(SB, 'sim.js'), 'utf8');
  expect(sim).toContain('dbAnomFollowTick(day)');
  const g = foodAnomalyGame();
  const html = ev(g, 'dbBoardHTML()');
  const seg = html.slice(html.indexOf('最近账目哪里不对劲'));
  for (const w of ['系数', '引擎', '模型', '钩子', '工作台', '中台']) {
    expect(seg, w).not.toContain(w);
  }
  expect(seg).toContain('约');
});
