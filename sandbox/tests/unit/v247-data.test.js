/* twin v2.47 · 数据深化（sandbox/databoard.js）。
 * 自定义看板（挑数/排序/存布局）/ 异动说明（账目涨跌 + 依据数字）/
 * 门店比一比（同城/同业态/规模相近）：只读现算、不编数、没数据标暂无；
 * 没挑过布局开局零变化（读不落键），挑过才存，旧档无键照常读。
 * 加载方式同 v245-finance.test.js（createGame + vm 直载模块）。 */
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
  load(g, 'databoard.js');
  ev(g, `GAME.state.stores.list = [
    { id: 1, name: '行无疆·广州1店', city: '广州', kind: '粉面', area: 120, seats: 60, health: 88, revenue: 9000, profit: 900, rating: 4.6, mgr: '马俊杰', staff: 12 },
    { id: 2, name: '行无疆·广州2店', city: '广州', kind: '粉面', area: 110, seats: 50, health: 72, revenue: 7000, profit: 500, rating: 4.3, mgr: '罗美玲', staff: 11 },
    { id: 3, name: '行无疆·广州3店', city: '广州', kind: '快餐', area: 130, seats: 70, health: 55, revenue: 3000, profit: -200, rating: 3.9, mgr: '胡文斌', staff: 13 },
    { id: 4, name: '行无疆·深圳1店', city: '深圳', kind: '粉面', area: 115, seats: 55, health: 86, revenue: 6000, profit: 400, rating: 4.4, mgr: '朱晓燕', staff: 12 },
    { id: 5, name: '行无疆·北京1店', city: '北京', kind: '烘焙', area: 300, seats: 120, health: 90, revenue: 15000, profit: 2000, rating: 4.8, mgr: '赵明轩', staff: 20 }
  ];`);
  return g;
}
/* 记 N 天账：每天门店营收 revYuan、食材 foodYuan，其余科目不记（=0）。 */
function journal(g, fromDay, days, revYuan, foodYuan) {
  ev(g, `for (var d = ${fromDay}; d < ${fromDay + days}; d++) {
    GAME.state.money.journalDaily[d] = { inC: ${revYuan * 100}, outC: ${foodYuan * 100}, byAcct: {
      rev_store: { inC: ${revYuan * 100}, outC: 0 }, food: { inC: 0, outC: ${foodYuan * 100} } } };
  }`);
}

test('开局零变化：没挑过布局时读数/渲染都不落键、不动现金', () => {
  const g = newGame();
  const cash0 = ev(g, 'GAME.state.money.cash');
  const board = J(g, 'GAME.sel.dbBoard()');
  expect(board.custom).toBe(false);
  expect(board.cards.map(c => c.id)).toEqual(['cash', 'revToday', 'storeCount', 'avgHealth', 'pendingAppr', 'cashDays']);
  expect(board.cards[0].text).toBe('¥12,665,700');
  expect(board.cards[1].value).toBe(40000); // 9000+7000+3000+6000+15000
  expect(board.cards[1].note).toContain('5 家有档案的门店');
  expect(board.cards[3].value).toBe(78); // (88+72+55+86+90)/5=78.2
  expect(board.cards[5].text).toBe('暂无'); // 账目还没记，不编现金能撑几天
  J(g, 'GAME.sel.dbAnomalies()');
  J(g, 'GAME.sel.dbBenchmark()');
  const html = ev(g, 'dbBoardHTML()');
  expect(html).toContain('经营总览');
  expect(html).toContain('现在是默认排法');
  expect(ev(g, 'GAME.state.databoard')).toBeUndefined(); // 读不落键
  expect(ev(g, 'GAME.state.money.cash')).toBe(cash0);
});

test('没数据如实标暂无：空门店/无配送/无花名册都不编数', () => {
  const g = newGame();
  ev(g, 'GAME.state.stores.list = []; GAME.state.employees.list = null; GAME.state.inventory.items = null;');
  for (const id of ['revToday', 'profitToday', 'avgHealth', 'staffHQ', 'lowStock', 'delivToday', 'repurchase', 'rev7']) {
    const r = J(g, `dbMetricRead('${id}')`);
    expect(r.value, id).toBeNull();
    expect(r.text, id).toBe('暂无');
  }
  const bench = J(g, 'dbBenchmark()');
  expect(bench.ready).toBe(false);
  expect(bench.note).toContain('还没有门店档案');
  expect(ev(g, 'dbBoardHTML()')).toContain('暂无');
  expect(ev(g, 'GAME.state.databoard')).toBeUndefined();
});

test('挑数与排序真存下：开关/挪位/上限/至少留一个/恢复默认', () => {
  const g = newGame();
  expect(J(g, `GAME.mut.databoard.toggle('loan')`).ok).toBe(true);
  expect(J(g, 'dbLayout()').ids).toEqual(['cash', 'revToday', 'storeCount', 'avgHealth', 'pendingAppr', 'cashDays', 'loan']);
  expect(J(g, 'dbLayout()').custom).toBe(true);
  expect(ev(g, 'GAME.state.databoard.savedDay')).toBe(214);
  expect(J(g, `GAME.mut.databoard.toggle('cash')`).ok).toBe(true);
  expect(J(g, 'dbLayout()').ids[0]).toBe('revToday');
  expect(J(g, `GAME.mut.databoard.move('loan', -1)`).ok).toBe(true);
  expect(J(g, 'dbLayout()').ids.at(-2)).toBe('loan');
  expect(J(g, `GAME.mut.databoard.move('revToday', -1)`).ok).toBe(false); // 已到头
  expect(J(g, `GAME.mut.databoard.toggle('不存在')`).ok).toBe(false);
  // 至少留一个
  ev(g, `GAME.mut.databoard.setLayout(['cash'])`);
  expect(J(g, `GAME.mut.databoard.toggle('cash')`).ok).toBe(false);
  expect(J(g, 'dbLayout()').ids).toEqual(['cash']);
  // 上限 12 个、非法与重复 id 被清掉
  const all = J(g, 'DB_METRICS.map(function(m){return m.id;})');
  expect(all.length).toBeGreaterThan(12);
  const r = J(g, `GAME.mut.databoard.setLayout(${JSON.stringify([...all, 'cash', '不存在'])})`);
  expect(r.ok).toBe(true);
  expect(r.ids.length).toBe(12);
  expect(new Set(r.ids).size).toBe(12);
  expect(J(g, `GAME.mut.databoard.toggle('${all[13]}')`).ok).toBe(false); // 满了加不进
  // 恢复默认：布局键清掉、回默认排法
  expect(J(g, 'GAME.mut.databoard.reset()').ok).toBe(true);
  expect(J(g, 'dbLayout()').custom).toBe(false);
  expect(ev(g, 'GAME.state.databoard')).toBeUndefined();
});

test('布局持久化：存档克隆往返保得住，旧档无键/残缺字段自愈', () => {
  const g = newGame();
  ev(g, `GAME.mut.databoard.setLayout(['loan', 'revToday', 'avgHealth']);
         GAME.mut.databoard.setBenchStore(4);`);
  const saved = J(g, 'GAME.state.databoard'); // 模拟存档整体克隆
  expect(saved).toEqual({ layout: ['loan', 'revToday', 'avgHealth'], savedDay: 214, benchStoreId: 4 });
  // 读档到新局（save.js 白名单一行 + dbRestore 的等效动作）
  const g2 = newGame();
  ev(g2, `GAME.state.databoard = ${JSON.stringify(saved)}; dbRestore();`);
  expect(J(g2, 'dbLayout()').ids).toEqual(['loan', 'revToday', 'avgHealth']);
  expect(J(g2, 'dbBenchmark()').store.id).toBe(4); // 记住上次比的是哪家
  expect(ev(g2, 'dbBoardHTML()')).toContain('这是你挑的排法');
  // 旧档没有这个键：照常读、默认排法
  const g3 = newGame();
  expect(ev(g3, 'dbRestore()')).toBe(false);
  expect(J(g3, 'dbLayout()').custom).toBe(false);
  // 残缺/过期字段：非法 id 清掉、不存在的门店清掉、全坏则整键清掉
  ev(g3, `GAME.state.databoard = { layout: ['cash', '已下线', 'cash', 42], benchStoreId: 999 }; dbRestore();`);
  expect(J(g3, 'GAME.state.databoard')).toEqual({ layout: ['cash'] });
  ev(g3, `GAME.state.databoard = '坏了'; dbRestore();`);
  expect(ev(g3, 'GAME.state.databoard')).toBeUndefined();
  expect(J(g3, 'dbLayout()').custom).toBe(false);
});

test('异动说明：营收跌、食材涨都报，依据数字对得上', () => {
  const g = newGame();
  journal(g, 200, 7, 20000, 7600);          // 此前 7 天日均：营收 2 万、食材 7600（38%）
  journal(g, 207, 1, 12000, 10000);          // 最近一天：营收跌 40%、食材涨约 32%（占营收 83%）
  ev(g, `GAME.state.rivals = { pressure: { '1': { factor: 0.8, day: 207 }, '2': { factor: 0.99, day: 207 } } };`);
  const anom = J(g, 'GAME.sel.dbAnomalies()');
  expect(anom.ready).toBe(true);
  expect(anom.day).toBe(207);
  expect(anom.priorDays).toBe(7);
  const rev = anom.account.find(a => a.acct === 'rev_store');
  expect(rev.deltaPct).toBe(-40);
  expect(rev.latestC).toBe(1200000);
  expect(rev.avgC).toBe(2000000);
  expect(rev.good).toBe(false);
  expect(rev.verdict).toContain('跌了约 40%');
  expect(rev.verdict).toContain('¥12,000');
  expect(rev.verdict).toContain('¥20,000');
  // 依据：广州3店健康 55 分 + 广州1店被对手分走约 20% 客人
  expect(rev.reasons.join('；')).toContain('行无疆·广州3店 55 分');
  expect(rev.reasons.join('；')).toContain('行无疆·广州1店');
  expect(rev.reasons.join('；')).toContain('20%');
  const food = anom.account.find(a => a.acct === 'food');
  expect(food.deltaPct).toBe(32); // (10000-7600)/7600=31.6%
  expect(food.reasons.join('；')).toContain('食材占营收从平日约 38% 变到 83%');
  // 门店异动：广州3店营收 3000，只有同城中间那家（7000）的 43%，且健康 55
  const storeAnom = anom.stores.find(s => s.storeId === 3);
  expect(storeAnom.text).toContain('¥3,000');
  expect(storeAnom.text).toContain('43%');
  expect(storeAnom.text).toContain('健康只有 55 分');
  // 现金能撑几天：账上只记了营收与食材，进比出多，如实说现金在涨
  // 近 7 天（201–207）日均净进 = (12400×6 + 2000)/7 = ¥10,914
  const cd = J(g, `dbMetricRead('cashDays')`);
  expect(cd.text).toBe('现金在涨');
  expect(cd.note).toContain('¥10,914');
  // 渲染带异动与依据
  const html = ev(g, 'dbBoardHTML()');
  expect(html).toContain('最近账目哪里不对劲');
  expect(html).toContain('跌了约 40%');
});

test('异动说明：账目平稳不嚷嚷，记录不够直说暂无', () => {
  const g = newGame();
  let anom = J(g, 'dbAnomalies()');
  expect(anom.ready).toBe(false);
  expect(anom.note).toContain('记满 4 天');
  journal(g, 200, 8, 20000, 7600); // 天天一样
  anom = J(g, 'dbAnomalies()');
  expect(anom.ready).toBe(true);
  expect(anom.account).toEqual([]);
  expect(anom.note).toContain('没有涨跌特别大的项');
  // 小涨跌（5%）不报；新冒出的大额开支要报
  journal(g, 208, 1, 21000, 7600);
  ev(g, `GAME.state.money.journalDaily[208].byAcct.capex = { inC: 0, outC: 800000 };
         GAME.state.money.journalDaily[208].outC += 800000;`);
  anom = J(g, 'dbAnomalies()');
  expect(anom.account.map(a => a.acct)).toEqual(['capex']);
  expect(anom.account[0].isNew).toBe(true);
  expect(anom.account[0].verdict).toContain('新冒出来 ¥8,000');
  // 现金在烧时算得出天数：日均净出 ¥4,000，现金 ¥12,665,700 → 3166 天
  const g2 = newGame();
  journal(g2, 200, 3, 5000, 9000);
  const cd = J(g2, `dbMetricRead('cashDays')`);
  expect(cd.value).toBe(3166);
  expect(cd.text).toBe('3166 天');
});

test('门店比一比：同城/同业态/规模相近名次与差距手算一致', () => {
  const g = newGame();
  const bench = J(g, 'GAME.sel.dbBenchmark(1)'); // 广州1店：营收 9000、健康 88
  expect(bench.ready).toBe(true);
  expect(bench.store.name).toBe('行无疆·广州1店');
  const city = bench.groups.find(x => x.key === 'city');
  expect(city.peerCount).toBe(2); // 广州2店、广州3店
  const cityRev = city.rows.find(r => r.key === 'revenue');
  expect(cityRev.median).toBe(5000); // (7000+3000)/2
  expect(cityRev.rank).toBe(1);
  expect(cityRev.of).toBe(3);
  expect(cityRev.gapPct).toBe(80); // (9000-5000)/5000
  expect(cityRev.text).toContain('排第 1 / 3');
  const kind = bench.groups.find(x => x.key === 'kind');
  expect(kind.peerCount).toBe(2); // 广州2店、深圳1店（同做粉面）
  expect(kind.label).toContain('同做粉面');
  const kindRev = kind.rows.find(r => r.key === 'revenue');
  expect(kindRev.median).toBe(6500); // (7000+6000)/2
  expect(kindRev.gapPct).toBe(38); // (9000-6500)/6500=38.5→38
  const size = bench.groups.find(x => x.key === 'size');
  expect(size.peerCount).toBe(3); // 110/130/115㎡ 在 120 的 0.6–1.6 倍内，300㎡ 不算
  const seat = size.rows.find(r => r.key === 'revPerSeat');
  expect(seat.mine).toBe(150); // 9000/60 座
  // 北京1店：同城、同业态都无可比，规模也无可比，如实标暂无
  const bj = J(g, 'dbBenchmark(5)');
  for (const grp of bj.groups) {
    expect(grp.peerCount, grp.key).toBe(0);
    expect(grp.note, grp.key).toContain('暂无可比');
  }
  // 不存在的 id 回退到第一家，不报错
  expect(J(g, 'dbBenchmark(999)').store.id).toBe(1);
});

test('界面：入口与按钮齐全，文案无禁用词', () => {
  const g = newGame();
  journal(g, 200, 7, 20000, 7600);
  journal(g, 207, 1, 12000, 10000);
  ev(g, `GAME.mut.databoard.toggle('loan'); GAME.mut.databoard.setBenchStore(2);`);
  const html = ev(g, 'dbBoardHTML()');
  for (const s of ['经营总览', '想看哪些数，自己挑', '恢复默认排法', '最近账目哪里不对劲',
    '跟同类店比一比', '同在广州的店', '同做粉面的店', '规模相近的店',
    'data-db-toggle="loan"', 'data-db-reset="1"', 'data-db-bench="2"', 'min-height:44px']) {
    expect(html, '缺入口：' + s).toContain(s);
  }
  for (const w of ['状态机', '模型口径', '内部模型', '决策引擎', '指挥中心', '工作台皮肤',
    '权重', '系数', '模拟', 'Agent', '触发条件', '口径', '驾驶舱', '看板', '归因', '对标', '指标']) {
    expect(html, '禁词：' + w).not.toContain(w);
  }
});
