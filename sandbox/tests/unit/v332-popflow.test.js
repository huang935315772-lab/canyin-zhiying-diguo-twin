/* twin v3.32 A组 · 周边人流（pop-flow-ops.js）：中距居民按去向
 * （上班/上学/购物逛街/就医办事/休闲娱乐/回家）、来法（步行/
 * 地铁公交/开车/骑行）、时段潮汐（早高峰/午市/晚高峰/夜宵，
 * 周末与工作日不同）流动，每家店摆清构成与业态契合；人流平日
 * 本来就在来客里只摆数，老板亲手开通一档时段引流真扣钱管
 * 14 天才多引一小截（封顶 1.5 个百分点），没开通恒 0；来客
 * 只经 popFlowCombinedTrafficFactor 一处出口，含结伴那一截，
 * 共用 0.94–1.06 总封顶。 */
import { test, expect } from 'vitest';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createGame, ev } from './harness.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const load = (g, f) => runInContext(fs.readFileSync(path.join(SB, f), 'utf8'), g, { filename: f });
function J(g, code) { return JSON.parse(ev(g, `JSON.stringify(${code})`)); }
const cash = g => ev(g, 'GAME.state.money.cash');
function fresh(cashAmt = 500000, withProfile = true) {
  const g = createGame(); // harness 已加载 store→hq→wb→talent→expand→appr→cross→proj→life
  if (withProfile) {
    load(g, 'pop-ops.js');        // 街坊画像 popProfileOf
    load(g, 'pop-env-ops.js');    // 环境那一截
    load(g, 'pop-social-ops.js'); // 结伴那一截，combined 内部含它
  }
  load(g, 'pop-flow-ops.js');
  /* 第 214 天是周四：陆家嘴快餐店上班族多、客村粤菜店家庭多、
   * 大学城火锅店学生年轻人多、深圳店关着门。 */
  ev(g, `GAME.state.stores.list = [
    { id: 1, name: '行无疆·上海1店', city: '上海', zone: '陆家嘴', kind: '快餐', status: '营业中', seats: 60, staff: 14, revenue: 9000 },
    { id: 2, name: '行无疆·广州1店', city: '广州', zone: '客村', kind: '粤菜', status: '营业中', seats: 90, staff: 16, revenue: 8000 },
    { id: 3, name: '行无疆·杭州1店', city: '杭州', zone: '下沙大学城', kind: '火锅', status: '营业中', seats: 80, staff: 15, revenue: 7000 },
    { id: 4, name: '行无疆·深圳1店', city: '深圳', zone: '海岸城', kind: '粤菜', status: '已关店', seats: 60, staff: 10, revenue: 0 }
  ];
  GAME.state.money.cash = ${cashAmt};`);
  return g;
}
function adv(g, n) { ev(g, `gDay += ${n};`); }
function snap(g) {
  return J(g, `({ cash: GAME.state.money.cash,
    popflow332: (GAME.state.cross && GAME.state.cross.popflow332) || null })`);
}
const sum = arr => Math.round(arr.reduce((a, x) => a + x.share, 0) * 1000) / 1000;

test('构成占比和为一：六去向、四来法、四时段齐全且确定性', () => {
  const g = fresh();
  const r = J(g, 'popFlowOf(1)');
  expect(J(g, 'popFlowOf(1)')).toEqual(r); // 同一天同一家店，每次一样
  expect(r.dests.map(d => d.name)).toEqual(['上班', '上学', '购物逛街', '就医办事', '休闲娱乐', '回家']);
  expect(r.modes.map(m => m.name)).toEqual(['步行', '地铁公交', '开车', '骑行']);
  expect(r.periods.map(p => p.name)).toEqual(['早高峰', '午市', '晚高峰', '夜宵']);
  expect(sum(r.dests)).toBe(1);
  expect(sum(r.modes)).toBe(1);
  expect(sum(r.periods)).toBe(1);
  for (const d of [...r.dests, ...r.modes, ...r.periods]) {
    expect(d.share).toBeGreaterThanOrEqual(0);
    expect(d.share).toBeLessThanOrEqual(1);
  }
  for (const p of r.periods) {
    expect(p.strength).toBeGreaterThanOrEqual(5);
    expect(p.strength).toBeLessThanOrEqual(100);
    expect(p.fit).toBeGreaterThan(0);
  }
  expect(r.rough).toBe(false); // 画像在场读画像
  expect(r.topDest).toBe('work'); // 陆家嘴工作日多半是去上班的
  // 不同街坊构成不同：大学城上学占比明显高于陆家嘴
  const campus = J(g, 'popFlowOf(3)');
  const schoolOf = x => x.dests.find(d => d.id === 'school').share;
  expect(schoolOf(campus)).toBeGreaterThan(schoolOf(r) + 0.1);
  expect(sum(campus.dests)).toBe(1);
  expect(sum(campus.modes)).toBe(1);
});

test('画像不在场明说粗估：只拼本文件也能摆构成', () => {
  const g = fresh(500000, false);
  const r = J(g, 'popFlowOf(1)');
  expect(r.rough).toBe(true);
  expect(sum(r.dests)).toBe(1);
  expect(sum(r.modes)).toBe(1);
  const html = ev(g, 'popFlowCardHTML()');
  expect(html).toContain('街坊构成粗估');
  expect(ev(g, 'popFlowCombinedTrafficFactor(1)')).toBe(1); // 前面几截不在场退到 1
});

test('时段潮汐差异：周末上班上学散、逛街休闲旺、早高峰塌', () => {
  const g = fresh();
  const thu = J(g, 'popFlowOf(1, 214)'); // 周四
  const sat = J(g, 'popFlowOf(1, 216)'); // 周六
  const share = (r, kind, id) => r[kind].find(x => x.id === id).share;
  expect(share(sat, 'dests', 'work')).toBeLessThan(share(thu, 'dests', 'work') * 0.6);
  expect(share(sat, 'dests', 'shopping')).toBeGreaterThan(share(thu, 'dests', 'shopping'));
  expect(share(sat, 'dests', 'leisure')).toBeGreaterThan(share(thu, 'dests', 'leisure'));
  expect(share(sat, 'periods', 'morning')).toBeLessThan(share(thu, 'periods', 'morning'));
  expect(share(sat, 'periods', 'evening')).toBeGreaterThan(share(thu, 'periods', 'evening'));
  expect(sat.dayName).toBe('周末');
  expect(thu.dayName).toBe('工作日');
  // 午市接驳的增量随日子走：写字楼店周末引得比工作日少
  expect(J(g, 'popFlowOpenDo(1, "lunch")').ok).toBe(true);
  expect(ev(g, 'popFlowTrafficDelta(1, 216)')).toBeLessThan(ev(g, 'popFlowTrafficDelta(1, 214)'));
});

test('业态契合：快餐合午市、火锅合晚市夜宵、烘焙合早高峰', () => {
  const g = fresh();
  const fit = (id, slot) => J(g, `popFlowOf(${id})`).periods.find(p => p.id === slot).fit;
  expect(fit(1, 'lunch')).toBeGreaterThan(fit(3, 'lunch'));   // 快餐午市 > 火锅午市
  expect(fit(3, 'evening')).toBeGreaterThan(fit(1, 'evening')); // 火锅晚市 > 快餐晚市
  expect(fit(3, 'night')).toBeGreaterThan(fit(2, 'night'));
  expect(['evening', 'night']).toContain(J(g, 'popFlowOf(3)').bestSlot);
  ev(g, `GAME.state.stores.list[1].kind = '烘焙';`);
  expect(fit(2, 'morning')).toBeGreaterThan(fit(1, 'morning'));
  const q = J(g, 'popFlowQuote(1)');
  expect(q.options.map(o => o.slot)).toEqual(['morning', 'lunch', 'evening', 'night']);
  expect(q.recommended).toBe(q.options.slice().sort((a, b) => b.trafficGainPct - a.trafficGainPct)[0].slot);
});

test('开局增量恒零：只看不落键不动账，来客恒一', () => {
  const g = fresh();
  const before = snap(g);
  J(g, 'popFlowOf(1)');
  J(g, 'popFlowView()');
  J(g, 'popFlowQuote(1)');
  J(g, 'popFlowKpis()');
  J(g, 'popFlowEffect()');
  expect(ev(g, 'popFlowCardHTML()')).toContain('周边人流');
  expect(J(g, 'popFlowTick()')).toEqual({ programsExpired: 0 });
  for (const id of [1, 2, 3, 4]) {
    expect(ev(g, `popFlowTrafficDelta(${id})`)).toBe(0);
    expect(ev(g, `popFlowCombinedTrafficFactor(${id})`)).toBe(1);
  }
  expect(snap(g)).toEqual(before);
  expect(ev(g, 'GAME.state.cross.popflow332')).toBeUndefined();
});

test('开通真扣钱管十四天：增量为正且封顶一点五个百分点', () => {
  const g = fresh();
  const q = J(g, 'popFlowQuote(1, "lunch")');
  expect(q.cost).toBe(740); // (500 + 60 座 × 4) × 1.0
  expect(q.days).toBe(14);
  expect(snap(g).popflow332).toBeNull(); // 报价纯读不落键
  const r = J(g, 'popFlowOpenDo(1, "lunch")');
  expect(r.ok).toBe(true);
  expect(r.cost).toBe(740);
  expect(cash(g)).toBe(500000 - 740);
  expect(r.untilDay).toBe(214 + 13);
  expect(r.msg).toContain('午市接驳引流');
  expect(r.msg).toMatch(/\d{4}年\d{1,2}月\d{1,2}日/);
  const delta = ev(g, 'popFlowTrafficDelta(1)');
  expect(delta).toBeGreaterThan(0);
  expect(delta).toBeLessThanOrEqual(0.015);
  expect(ev(g, 'popFlowCombinedTrafficFactor(1)')).toBeCloseTo(1 + delta, 4);
  expect(ev(g, 'popFlowTrafficDelta(2)')).toBe(0); // 只引这一家
  // 管期内每一天、每一档增量都不超封顶
  for (let d = 214; d <= 227; d++) {
    expect(ev(g, `popFlowTrafficDelta(1, ${d})`)).toBeLessThanOrEqual(0.015);
    expect(ev(g, `popFlowTrafficDelta(1, ${d})`)).toBeGreaterThanOrEqual(0);
  }
  adv(g, 14); // 到期后增量回落
  expect(ev(g, 'popFlowTrafficDelta(1)')).toBe(0);
  expect(J(g, 'popFlowTick()')).toEqual({ programsExpired: 1 });
  expect(J(g, 'popFlowTick()')).toEqual({ programsExpired: 0 }); // 重复日界不重复记
});

test('共用封顶不超一点零六：前面几截已顶满时引流不再叠', () => {
  const g = fresh();
  expect(J(g, 'popFlowOpenDo(1, "evening")').ok).toBe(true);
  expect(ev(g, 'popFlowTrafficDelta(1)')).toBeGreaterThan(0);
  ev(g, 'popSocialCombinedTrafficFactor = function () { return 1.06; };');
  expect(ev(g, 'popFlowCombinedTrafficFactor(1)')).toBe(1.06);
  ev(g, 'popSocialCombinedTrafficFactor = function () { return 1.05; };');
  const f = ev(g, 'popFlowCombinedTrafficFactor(1)');
  expect(f).toBeGreaterThan(1.05);
  expect(f).toBeLessThanOrEqual(1.06);
  ev(g, 'popSocialCombinedTrafficFactor = function () { return 0.90; };');
  expect(ev(g, 'popFlowCombinedTrafficFactor(1)')).toBeGreaterThanOrEqual(0.94);
  // 关店恒 1、坏输入恒 1
  expect(ev(g, 'popFlowCombinedTrafficFactor(4)')).toBe(1);
  expect(ev(g, 'popFlowCombinedTrafficFactor("__proto__")')).toBe(1);
  expect(ev(g, 'popFlowOf(4)')).toBeNull();
  expect(ev(g, 'popFlowOf(99)')).toBeNull();
});

test('冷却防刷：正开通着拒绝重复花钱，临到期可续可换档', () => {
  const g = fresh();
  expect(J(g, 'popFlowOpenDo(1, "lunch")').ok).toBe(true);
  const after = snap(g);
  const again = J(g, 'popFlowOpenDo(1, "evening")');
  expect(again.ok).toBe(false);
  expect(again.msg).toContain('别重复花钱');
  expect(snap(g)).toEqual(after);
  adv(g, 11); // 225，管到 227，还剩 2 天可换档
  const swap = J(g, 'popFlowOpenDo(1, "evening")');
  expect(swap.ok).toBe(true);
  expect(swap.untilDay).toBe(238); /* v3.33:换档从换档日起管14天 */
  expect(cash(g)).toBe(500000 - 740 - swap.cost);
  expect(J(g, 'popFlowOf(1)').prog.slot).toBe('evening');
});

test('拒绝零副作用：关店/没这家店/坏档位/现金不够/大额门没确认', () => {
  const g = fresh();
  const before = snap(g);
  expect(J(g, 'popFlowOpenDo(4, "lunch")').ok).toBe(false);       // 已关店
  expect(J(g, 'popFlowOpenDo(99, "lunch")').ok).toBe(false);      // 没这家店
  expect(J(g, 'popFlowOpenDo(1, "midnight")').ok).toBe(false);    // 没这一档
  expect(J(g, 'popFlowOpenDo("__proto__", "lunch")').ok).toBe(false);
  expect(J(g, 'popFlowOpenDo(1, "__proto__")').ok).toBe(false);
  expect(snap(g)).toEqual(before);
  expect(ev(g, 'GAME.state.cross.popflow332')).toBeUndefined();

  const poor = fresh(100);
  const poorBefore = snap(poor);
  const r = J(poor, 'popFlowOpenDo(1, "lunch")'); // 要 ¥740，现金只有 100
  expect(r.ok).toBe(false);
  expect(r.reason).toBe('cash');
  expect(snap(poor)).toEqual(poorBefore);
  expect(ev(poor, 'GAME.state.cross.popflow332')).toBeUndefined();

  const gated = fresh();
  ev(gated, `governanceMajorExecuteGate = function () {
    return { needFounderConfirm: true, reason: '这件大事须你亲手拍板' }; };`);
  const gatedBefore = snap(gated);
  const gr = J(gated, 'popFlowOpenDo(1, "lunch")');
  expect(gr.ok).toBe(false);
  expect(gr.needFounderConfirm).toBe(true);
  expect(snap(gated)).toEqual(gatedBefore);
  expect(ev(gated, 'GAME.state.cross.popflow332')).toBeUndefined();
});

test('坏档清洗与旧档兼容：原型键/假档位/天文数收回界内', () => {
  const g = fresh();
  ev(g, `popFlowRestore(JSON.parse('{"v":9,"seq":1e9,"programs":{' +
    '"1":{"slot":"lunch","startDay":214,"untilDay":99999,"cost":1e9,"fit":9},' +
    '"2":{"slot":"midnight","startDay":214,"untilDay":220},' +
    '"__proto__":{"slot":"lunch","startDay":214,"untilDay":220}},' +
    '"stats":{"launches":1e9,"costTotal":1e12},"log":"坏"}'));`);
  const st = J(g, 'GAME.state.cross.popflow332');
  expect(Object.keys(st.programs)).toEqual(['1']); // 假档位与原型键丢掉
  expect(st.programs['1'].untilDay).toBe(214 + 14 + 3); // 管期钳回界内
  expect(st.programs['1'].fit).toBe(1);
  expect(st.programs['1'].cost).toBe(100000);
  expect(ev(g, '({}).polluted')).toBeUndefined();
  expect(ev(g, 'popFlowTrafficDelta(1)')).toBeLessThanOrEqual(0.015);
  ev(g, 'popFlowRestore(undefined)'); // 旧档没有这一格
  expect(ev(g, 'GAME.state.cross.popflow332')).toBeUndefined();
  expect(ev(g, 'popFlowTrafficDelta(1)')).toBe(0);
  expect(ev(g, 'popFlowCombinedTrafficFactor(1)')).toBe(1);
  expect(ev(g, 'popFlowCardHTML()')).toContain('周边人流');
});

test('文案只写游戏世界的事：去向来法时段齐全、按钮够大、日期写年月日', () => {
  const g = fresh();
  const html = ev(g, 'popFlowCardHTML()');
  for (const bad of ['引擎', '模型', '状态机', 'LLM', '中台', '工作台皮肤', '模型口径', '系数', '封顶', 'AI', 'LOD']) {
    expect(html).not.toContain(bad);
  }
  expect(html).not.toMatch(/第\d+天/);
  for (const word of ['上班', '上学', '购物逛街', '就医办事', '休闲娱乐', '回家',
    '步行', '地铁公交', '开车', '骑行', '早高峰', '午市', '晚高峰', '夜宵',
    '午市接驳引流', '晚市商圈联动引流', '行无疆·上海1店']) {
    expect(html).toContain(word);
  }
  expect(html).toContain('min-height:44px');
  expect(html).toContain('data-popflow-open');
  // 开通后的回执与卡片也只说游戏世界的事、日期写年月日
  const r = J(g, 'popFlowOpenDo(2, "evening")');
  expect(r.ok).toBe(true);
  expect(r.msg).not.toMatch(/第\d+天/);
  const after = ev(g, 'popFlowCardHTML()');
  expect(after).toContain('正开通着晚市商圈联动引流');
  expect(after).toMatch(/\d{4}年\d{1,2}月\d{1,2}日/);
  expect(after).not.toMatch(/第\d+天/);
});

test('一屏读数与成效：开通后名单认得出，关店不进名单', () => {
  const g = fresh();
  expect(J(g, 'popFlowOpenDo(3, "night")').ok).toBe(true);
  const v = J(g, 'popFlowView()');
  expect(v.stores.map(s => s.storeId).sort()).toEqual([1, 2, 3]);
  expect(v.runningCount).toBe(1);
  expect(v.stats.launches).toBe(1);
  expect(v.stats.costTotal).toBeGreaterThan(0);
  const eff = J(g, 'popFlowEffect()');
  expect(eff.running).toBe(1);
  expect(eff.byStore['3'].slot).toBe('night');
  expect(eff.byStore['3'].trafficDelta).toBeGreaterThan(0);
  expect(eff.byStore['3'].trafficDelta).toBeLessThanOrEqual(0.015);
  expect(J(g, 'popFlowKpis()').length).toBe(4);
});
