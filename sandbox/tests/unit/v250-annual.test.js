/* twin v2.50 · 年度经营大会（sandbox/annual.js）。
 * 筹备三档真扣 / 取消按剩余天数退费 / 年终总结读真实账目暂无不编数 /
 * 表彰按真实绩效奖金真扣 / 来年目标宣誓与复盘 / 员工晚会真扣 /
 * 纪要进企业档案（histRecord）与本域 archive / 士气口碑单一出口封顶：
 * 默认开局零变化、只读不落键、旧档自愈、tick 幂等。
 * 加载方式同 v249-digital.test.js（createGame + vm 直载模块）；
 * 纪要与年度账目要读 history/history.js，先载它再载 annual.js。 */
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
  const g = createGame();
  load(g, 'history/history.js');
  load(g, 'annual.js');
  ev(g, `GAME.state.stores.list = [
    { id: 1, name: '行无疆·广州1店', city: '广州', health: 88, revenue: 9000, profit: 900, mgr: '马俊杰' },
    { id: 2, name: '行无疆·广州2店', city: '广州', health: 72, revenue: 7000, profit: 1500, mgr: '罗美玲' },
    { id: 3, name: '行无疆·广州3店', city: '广州', health: 55, revenue: 3000, profit: -200, mgr: '胡文斌' },
    { id: 4, name: '行无疆·深圳1店', city: '深圳', health: 86, revenue: 6000, profit: 400, mgr: '朱晓燕' }
  ];
  GAME.state.employees.list = [
    { id: 1, name: '马俊杰', pos: '店长', perf: 92 },
    { id: 2, name: '罗美玲', pos: '店长', perf: 88 },
    { id: 3, name: '胡文斌', pos: '店长', perf: 75 },
    { id: 4, name: '朱晓燕', pos: '店长', perf: 81 },
    { id: 5, name: '路人甲', pos: '服务员', perf: 99 }
  ];
  GAME.state.money.cash = 2000000;`);
  return g;
}
/* 记几天总账：营收 revYuan/天，食材+人工+房租 outYuan/天 */
function journal(g, fromDay, days, revYuan, outYuan) {
  ev(g, `for (var d = ${fromDay}; d < ${fromDay + days}; d++) {
    GAME.state.money.journalDaily[d] = { inC: ${revYuan * 100}, outC: ${outYuan * 100}, byAcct: {
      rev_store: { inC: ${revYuan * 100}, outC: 0 },
      food: { inC: 0, outC: ${Math.round(outYuan * 0.5) * 100} },
      labor: { inC: 0, outC: ${Math.round(outYuan * 0.4) * 100} },
      rent: { inC: 0, outC: ${Math.round(outYuan * 0.1) * 100} } } };
  }`);
}
function advance(g, day) {
  ev(g, `GAME.state.time.day = ${day};`);
  return J(g, `annualV250Tick(${day})`);
}
/* 筹备常规档并推进到可以开会（第 214 天筹备，14 天后第 228 天召开） */
function readyMeeting(g) {
  const r = J(g, `GAME.mut.annual.prepare('standard')`);
  expect(r.ok).toBe(true);
  advance(g, 228);
  return r;
}

test('开局零变化：只读与渲染都不落键、不动现金，tick 空转', () => {
  const g = newGame();
  const cash0 = ev(g, 'GAME.state.money.cash');
  const ov = J(g, 'GAME.sel.annualOverview()');
  expect(ov.started).toBe(false);
  expect(ov.year).toBe(2026);
  expect(ov.canPrepare).toBe(true);
  expect(ov.current).toBeNull();
  expect(ov.scales.map(s => s.id)).toEqual(['simple', 'standard', 'grand']);
  expect(J(g, 'GAME.sel.annualEffect()')).toEqual(
    { morale: 0, reputation: 0, active: false, untilDay: null, source: '' });
  expect(J(g, 'annualV250Tick(215)').changed).toBe(false);
  const html = ev(g, 'annualHTML()');
  expect(html).toContain('年度经营大会');
  expect(html).toContain('筹备简办大会');
  expect(ev(g, 'GAME.state.annual')).toBeUndefined(); // 读不落键
  expect(ev(g, 'GAME.state.money.cash')).toBe(cash0);
});

test('筹备：选规模预算真扣、记筹备期，重复筹备拦下', () => {
  const g = newGame();
  const r = J(g, `GAME.mut.annual.prepare('standard')`);
  expect(r).toEqual({ ok: true, id: 'annual-1', year: 2026, scaleId: 'standard',
    budget: 80000, holdDay: 228, prepDays: 14 }); // 第 214 天 + 14 天筹备
  expect(ev(g, 'GAME.state.money.cash')).toBe(2000000 - 80000);
  expect(J(g, `GAME.mut.annual.prepare('simple')`).ok).toBe(false);
  expect(J(g, `GAME.mut.annual.prepare('不存在')`).ok).toBe(false);
  expect(ev(g, 'GAME.state.money.cash')).toBe(2000000 - 80000);
  // 筹备没到期不能召开
  expect(J(g, 'GAME.mut.annual.hold()').reason).toContain('还在筹备中');
  const ov = J(g, 'GAME.sel.annualOverview()');
  expect(ov.current.state).toBe('preparing');
  expect(ov.current.daysLeft).toBe(14);
  expect(ov.canPrepare).toBe(false);
});

test('取消筹备：按剩余天数退费，已花掉的不退', () => {
  const g = newGame();
  J(g, `GAME.mut.annual.prepare('standard')`); // 预算 ¥80,000，筹备 14 天
  advance(g, 221); // 过了 7 天，还剩 7 天
  const r = J(g, 'GAME.mut.annual.cancel()');
  expect(r).toEqual({ ok: true, year: 2026, refund: 40000, spent: 40000 });
  expect(ev(g, 'GAME.state.money.cash')).toBe(2000000 - 40000);
  expect(J(g, 'GAME.sel.annualOverview()').current).toBeNull();
  expect(J(g, 'GAME.mut.annual.cancel()').ok).toBe(false); // 没得取消了
  // 当天取消全额退回
  const g2 = newGame();
  J(g2, `GAME.mut.annual.prepare('simple')`);
  expect(J(g2, 'GAME.mut.annual.cancel()').refund).toBe(30000);
  expect(ev(g2, 'GAME.state.money.cash')).toBe(2000000);
});

test('现金不够筹备：拒绝且零副作用（不落键、不动现金）', () => {
  const g = newGame();
  ev(g, 'GAME.state.money.cash = 100000;');
  const r = J(g, `GAME.mut.annual.prepare('grand')`); // 盛大要 ¥200,000
  expect(r.ok).toBe(false);
  expect(r.reason).toContain('账上现金不够');
  expect(ev(g, 'GAME.state.money.cash')).toBe(100000);
  expect(ev(g, 'GAME.state.annual')).toBeUndefined();
});

test('召开：年终总结读真实账目，表彰按绩效选人、奖金真扣，纪要进企业档案', () => {
  const g = newGame();
  journal(g, 200, 14, 20000, 14600); // 2026 年记了 14 天：营收 ¥280,000
  readyMeeting(g);
  const r = J(g, 'GAME.mut.annual.hold()');
  expect(r.ok).toBe(true);
  expect(r.summary.year).toBe(2026);
  expect(r.summary.revYuan).toBe(280000);
  expect(r.summary.profitYuan).toBeLessThan(280000);
  expect(r.summary.storesNow).toBe(68);
  expect(r.summary.text).toContain('2026 年营收 ¥280,000');
  // 常规档表彰 5 个：绩效前三的店长（服务员 99 分不算）+ 利润前二的门店
  expect(r.awards.map(a => a.name)).toEqual(
    ['马俊杰', '罗美玲', '朱晓燕', '行无疆·广州2店', '行无疆·广州1店']);
  expect(r.awards[0].text).toContain('绩效 92 分');
  expect(r.totalBonus).toBe(5 * 10000);
  expect(ev(g, 'GAME.state.money.cash')).toBe(2000000 - 80000 - 50000);
  // 纪要：本域 archive 与企业档案（histRecord）各有一份
  expect(r.inHistory).toBe(true);
  const ov = J(g, 'GAME.sel.annualOverview()');
  expect(ov.archive[0].title).toBe('2026 年年度经营大会召开');
  expect(ov.archive[0].inHistory).toBe(true);
  const hist = J(g, 'GAME.state.history.decisions');
  expect(hist.some(d => d.title === '2026 年年度经营大会召开' && d.kind === '荣誉')).toBe(true);
  expect(ov.heldThisYear).toBe(true);
  // 一年只开一场；到明年又能筹备
  expect(J(g, `GAME.mut.annual.prepare('simple')`).ok).toBe(false);
  advance(g, 243); // 2027-01-01
  expect(J(g, `GAME.mut.annual.prepare('simple')`).ok).toBe(true);
});

test('召开时现金不够发奖金：整场不开、零副作用；可只开会不颁奖', () => {
  const g = newGame();
  readyMeeting(g);
  ev(g, 'GAME.state.money.cash = 10000;'); // 奖金共要 ¥50,000
  const r = J(g, 'GAME.mut.annual.hold()');
  expect(r.ok).toBe(false);
  expect(r.reason).toContain('现金不够发奖金');
  expect(ev(g, 'GAME.state.money.cash')).toBe(10000);
  expect(J(g, 'GAME.sel.annualOverview()').current.state).toBe('ready'); // 还在等召开
  expect(J(g, 'GAME.sel.annualOverview()').past).toEqual([]);
  const r2 = J(g, 'GAME.mut.annual.hold({awards:false})');
  expect(r2.ok).toBe(true);
  expect(r2.totalBonus).toBe(0);
  expect(ev(g, 'GAME.state.money.cash')).toBe(10000);
});

test('年终总结读不到账目标暂无不编数；没人选时不硬凑表彰', () => {
  const g = newGame();
  const s = J(g, 'GAME.sel.annualSummary(2030)');
  expect(s.revYuan).toBeNull();
  expect(s.profitYuan).toBeNull();
  expect(s.text).toContain('暂无');
  ev(g, 'GAME.state.stores.list = []; GAME.state.employees.list = [];');
  const cand = J(g, `GAME.sel.annualAwardCandidates('grand')`);
  expect(cand.awards).toEqual([]);
  expect(cand.totalBonus).toBe(0);
  expect(ev(g, 'GAME.state.annual')).toBeUndefined(); // 只读不落键
});

test('来年目标宣誓：会后定目标，次年过完日界复盘达成，士气口碑走单一出口', () => {
  const g = newGame();
  journal(g, 200, 14, 20000, 14600);
  // 没开会不能定目标
  expect(J(g, 'GAME.mut.annual.setGoal(400000, 68)').ok).toBe(false);
  readyMeeting(g);
  J(g, 'GAME.mut.annual.hold()');
  const r = J(g, 'GAME.mut.annual.setGoal(400000, 68)');
  expect(r.ok).toBe(true);
  expect(r.goal.forYear).toBe(2027);
  expect(r.goal.revenueTarget).toBe(400000);
  expect(r.goal.storeTarget).toBe(68);
  expect(J(g, 'GAME.mut.annual.setGoal(1, 1)').ok).toBe(false); // 定了不改
  expect(J(g, 'GAME.sel.annualGoals()').length).toBe(1);
  // 目标也进了企业档案
  expect(J(g, 'GAME.state.history.decisions')
    .some(d => d.title === '定下 2027 年经营目标' && d.kind === '战略')).toBe(true);
  // 2027 年营收记了 14 天 × ¥30,000 = ¥420,000，门店 68 家，两样都达成
  journal(g, 243, 14, 30000, 20000);
  const t = advance(g, 608); // 2028-01-01，2027 年过完
  expect(t.reviews.length).toBe(1);
  expect(t.reviews[0].verdict).toBe('达成');
  expect(t.reviews[0].text).toContain('实际 ¥420,000');
  const eff = J(g, 'GAME.sel.annualEffect()');
  expect(eff.morale).toBe(3);
  expect(eff.reputation).toBe(2);
  expect(eff.active).toBe(true);
  // 复盘只结算一次
  expect(advance(g, 609).reviews).toEqual([]);
  expect(J(g, 'GAME.sel.annualGoals()')[0].verdict).toBe('达成');
});

test('目标未达成：复盘如实判定，士气口碑受影响但封顶不叠过头', () => {
  const g = newGame();
  readyMeeting(g);
  J(g, 'GAME.mut.annual.hold()');
  J(g, 'GAME.mut.annual.setGoal(999999999, 999)');
  journal(g, 243, 14, 30000, 20000);
  const t = advance(g, 608);
  expect(t.reviews[0].verdict).toBe('未达成');
  const eff = J(g, 'annualEffect()');
  expect(eff.morale).toBe(-2);
  expect(eff.reputation).toBe(-1);
  // 影响过期归零
  advance(g, 608 + 181);
  expect(J(g, 'annualEffect()').active).toBe(false);
});

test('员工晚会：费用真扣、士气走单一出口封顶，重复办拦下', () => {
  const g = newGame();
  expect(J(g, 'GAME.mut.annual.party()').ok).toBe(false); // 没开会先不能办
  readyMeeting(g);
  J(g, 'GAME.mut.annual.hold()');
  const cash0 = ev(g, 'GAME.state.money.cash');
  const r = J(g, 'GAME.mut.annual.party()'); // 常规档晚会 ¥50,000
  expect(r.ok).toBe(true);
  expect(r.cost).toBe(50000);
  expect(ev(g, 'GAME.state.money.cash')).toBe(cash0 - 50000);
  expect(J(g, 'annualEffect()').morale).toBe(3);
  expect(J(g, 'GAME.mut.annual.party()').ok).toBe(false);
  expect(ev(g, 'GAME.state.money.cash')).toBe(cash0 - 50000);
  // 士气封顶 +5：已有 +4 再办晚会 +3 也只到 +5
  const g2 = newGame();
  readyMeeting(g2);
  J(g2, 'GAME.mut.annual.hold()');
  ev(g2, `GAME.state.annual.effect = { morale: 4, reputation: 3, untilDay: 9999, source: '此前' };`);
  J(g2, 'GAME.mut.annual.party()');
  expect(J(g2, 'annualEffect()').morale).toBe(5);
  expect(J(g2, 'annualEffect()').reputation).toBe(3);
  // 现金不够办晚会：拒绝零副作用
  const g3 = newGame();
  readyMeeting(g3);
  J(g3, 'GAME.mut.annual.hold()');
  ev(g3, 'GAME.state.money.cash = 100;');
  expect(J(g3, 'GAME.mut.annual.party()').ok).toBe(false);
  expect(ev(g3, 'GAME.state.money.cash')).toBe(100);
  expect(J(g3, 'GAME.sel.annualOverview()').lastMeeting.partyDone).toBe(false);
});

test('tick：筹备到期提醒可以开会，同一天重复 tick 幂等', () => {
  const g = newGame();
  J(g, `GAME.mut.annual.prepare('simple')`); // 筹备 7 天，第 221 天到期
  expect(advance(g, 220).events).toEqual([]);
  const t = advance(g, 221);
  expect(t.events.join('')).toContain('筹备好了，可以召开了');
  expect(J(g, 'GAME.sel.annualOverview()').current.state).toBe('ready');
  const cash0 = ev(g, 'GAME.state.money.cash');
  expect(J(g, 'annualV250Tick(221)').changed).toBe(false);
  expect(J(g, 'annualV250Tick(220)').changed).toBe(false);
  expect(ev(g, 'GAME.state.money.cash')).toBe(cash0);
  // 跨多天一次补齐也不重复提醒
  expect(advance(g, 230).events).toEqual([]);
});

test('持久化：状态整体克隆往返保得住，旧档无键/残缺字段自愈', () => {
  const g = newGame();
  readyMeeting(g);
  J(g, 'GAME.mut.annual.hold()');
  J(g, 'GAME.mut.annual.setGoal(400000, 70)');
  const saved = J(g, 'GAME.state.annual'); // 模拟存档整体克隆
  expect(saved.past.length).toBe(1);
  expect(saved.goals.length).toBe(1);
  const g2 = newGame();
  ev(g2, `GAME.state.annual = ${JSON.stringify(saved)}; annualRestore();`);
  expect(J(g2, 'GAME.sel.annualOverview()').lastMeeting.year).toBe(2026);
  expect(J(g2, 'GAME.sel.annualGoals()')[0].storeTarget).toBe(70);
  // 旧档没有这个键：照常读、开局样子
  const g3 = newGame();
  expect(ev(g3, 'annualRestore()')).toBe(false);
  expect(J(g3, 'GAME.sel.annualOverview()').started).toBe(false);
  // 残缺字段：坏筹备清掉，坏记录清掉，影响钳回封顶内
  ev(g3, `GAME.state.annual = { current: { scaleId: '已下线', year: 2026, holdDay: 300, prepStartDay: 290, budget: 100, state: 'preparing' },
    past: [{ year: 2025, heldDay: 100 }, { year: '坏了' }, null],
    goals: [{ forYear: 2027, revenueTarget: 1000 }, { forYear: 2028 }],
    archive: [{ title: '留下的' }, { detail: '没标题' }, null],
    effect: { morale: 99, reputation: -99, untilDay: 9999 }, lastDay: '坏了' }; annualRestore();`);
  const a = J(g3, 'GAME.state.annual');
  expect(a.current).toBeNull();
  expect(a.past.length).toBe(1);
  expect(a.goals.length).toBe(1);
  expect(a.archive.length).toBe(1);
  expect(a.effect.morale).toBe(5);
  expect(a.effect.reputation).toBe(-2);
  ev(g3, `GAME.state.annual = '坏了'; annualRestore();`);
  expect(ev(g3, 'GAME.state.annual')).toBeUndefined();
});

test('界面：入口齐全，文案只写游戏世界的事、无禁用词', () => {
  const g = newGame();
  journal(g, 200, 14, 20000, 14600);
  let html = ev(g, 'annualHTML()');
  for (const s of ['年度经营大会', '筹备简办大会 ¥30,000', '筹备常规大会 ¥80,000',
    '筹备盛大大会 ¥200,000', 'data-an-act="prepare:simple"',
    'data-an-act="prepare:grand"', '表彰最多 8 个', '还没有开过年度大会']) {
    expect(html, '缺入口：' + s).toContain(s);
  }
  readyMeeting(g);
  html = ev(g, 'annualHTML()');
  for (const s of ['已经筹备好了', '召开大会并颁奖', '只开会不颁奖', '取消筹备',
    'data-an-act="hold"', 'data-an-act="cancel"', '优秀店长 马俊杰',
    '奖金共 ¥50,000']) {
    expect(html, '缺入口：' + s).toContain(s);
  }
  J(g, 'GAME.mut.annual.hold()');
  html = ev(g, 'annualHTML()');
  for (const s of ['2026 年大会纪要', '宣誓定目标', 'id="anGoalRev"', 'id="anGoalStores"',
    'data-an-act="goal"', '办员工晚会 ¥50,000', 'data-an-act="party"',
    '大会留下的记录', 'min-height:44px']) {
    expect(html, '缺入口：' + s).toContain(s);
  }
  J(g, 'GAME.mut.annual.setGoal(400000, 70)');
  J(g, 'GAME.mut.annual.party()');
  html = ev(g, 'annualHTML()');
  expect(html).toContain('2027 年：营收 ¥400,000，门店达到 70 家');
  expect(html).toContain('员工晚会办过了');
  for (const w of ['AI', '数据中台', '中台', '数字化', '算法', '模型', '状态机', '决策引擎',
    '指挥中心', '工作台皮肤', '权重', '系数', '模拟', 'Agent', '归因', '对标', '指标',
    '看板', '口径', '数据治理', '驾驶舱', '系统', '接口', '函数']) {
    expect(html, '禁词：' + w).not.toContain(w);
  }
});
