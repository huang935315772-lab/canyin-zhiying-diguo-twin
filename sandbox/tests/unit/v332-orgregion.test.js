/* twin v3.32 · 区域事业部三级（org-region-ops.js）：六大区按
 * 门店真实城市归区，区域总经理/城市经理/督导三级岗读真实
 * 名册、无人待任命不编人，管理跨度过大标吃紧，区域编制与
 * 组织成本只读原账派生；老板增派督导（真扣钱管三十天）或
 * 任命区域经理（店长教练晋升、真扣钱），后果只经部门办事
 * 速度一处与高管那一截合并封顶正负百分之五，没办过恒等于
 * 既有系数，拒绝零副作用。 */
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
function fresh(cashAmt = 500000) {
  const g = createGame(); // harness 已加载 store→hq→wb→talent→expand→appr→cross→proj→life
  load(g, 'org-align-ops.js');   // 中心归位先拼入，六区门店数与它对账
  load(g, 'org-exec-ops.js');    // 高管那一截先拼入，区域与它合并
  load(g, 'org-region-ops.js');
  /* 华南 30 家、华东 15 家、华北 8 家、华中 6 家、西南 4 家、
   * 西北没店，另有拉萨 2 家还没归进六大区。名册区域经理
   * 3 人、运营督导 7 人（岗位编制账与花名册同一口径）。 */
  ev(g, `GAME.state.stores.list = [];
  GAME.state.stores.total = 65;
  const add = (city, n) => { for (let i = 0; i < n; i++)
    GAME.state.stores.list.push({ id: GAME.state.stores.list.length + 1,
      name: '行无疆·' + city + (i + 1) + '店', city, status: '营业中', seats: 60, staff: 12 }); };
  add('广州', 20); add('深圳', 10); add('上海', 10); add('杭州', 5);
  add('北京', 8); add('武汉', 6); add('成都', 4); add('拉萨', 2);
  GAME.state.money.cash = ${cashAmt};
  seedTalent(); // 总部名册已摆出来（与打开总部页同一口径）`);
  return g;
}
function adv(g, n) { ev(g, `gDay += ${n};`); }
function snap(g) {
  return J(g, `({ cash: GAME.state.money.cash,
    orgregion332: (GAME.state.cross && GAME.state.cross.orgregion332) || null })`);
}
const region = (g, id) => J(g, `orgRegionOf('${id}')`);

test('六区归类与门店数对账：按真实城市归区，未归区单列不硬分', () => {
  const g = fresh();
  const v = J(g, 'orgRegionView()');
  expect(v.regions.map(r => r.name)).toEqual(['华南', '华东', '华北', '华中', '西南', '西北']);
  expect(v.regions.map(r => r.storeCount)).toEqual([30, 15, 8, 6, 4, 0]);
  expect(v.regions[0].cities).toEqual([{ city: '广州', stores: 20 }, { city: '深圳', stores: 10 }]);
  expect(v.totals.assignedStores).toBe(63);
  expect(v.totals.unassigned).toEqual([{ city: '拉萨', stores: 2 }]);
  expect(v.totals.unassignedCount).toBe(2);
  expect(v.totals.countedStores).toBe(65);
  expect(v.note).toContain('拉萨 2 家');
  // 与中心归位（v3.28）同一本账对得上
  const aligned = J(g, 'orgAlignRegions().regions.map(r => r.storeCount)');
  expect(aligned).toEqual([30, 15, 8, 6, 4, 0]);
  expect(region(g, 'northwest').opened).toBe(false);
  expect(region(g, 'northwest').note).toContain('未开拓');
});

test('三级岗读真实名册：区域经理对位带区、督导按门店摊开、无人待任命', () => {
  const g = fresh();
  const v = J(g, 'orgRegionView()');
  const mgrPool = J(g, `EMP.filter(e => e.dept === 'ops' && e.slot === '区域经理').map(e => e.name)`);
  const supPool = J(g, `EMP.filter(e => e.dept === 'ops' && e.slot === '运营督导').map(e => e.name)`);
  expect(mgrPool.length).toBe(3);
  expect(supPool.length).toBe(7);
  expect(v.pool.regionManagers).toEqual(mgrPool);
  expect(v.pool.supervisors).toEqual(supPool);
  // 华南/华东/华北有人带，华中/西南待任命，西北未开拓不编人
  expect(v.regions.slice(0, 3).map(r => r.manager.name)).toEqual(mgrPool);
  expect(v.regions.slice(0, 3).map(r => r.manager.status)).toEqual(['在岗', '在岗', '在岗']);
  expect(region(g, 'central').manager.status).toBe('待任命');
  expect(region(g, 'central').manager.name).toBeNull();
  expect(region(g, 'southwest').manager.status).toBe('待任命');
  expect(region(g, 'northwest').manager.status).toBe('未开拓');
  expect(region(g, 'northwest').manager.name).toBeNull();
  // 城市经理名册无此岗：有店城市待任命，不编人
  expect(region(g, 'south').cityManagers).toMatchObject({ quota: 2, onDuty: 0, status: '待任命' });
  expect(region(g, 'south').cityManagers.names).toEqual([]);
  // 督导按门店多少摊开：华南3 华东2 华北1 华中1 西南0，名单都是名册真人
  expect(v.regions.map(r => r.supervisors.allocated)).toEqual([3, 2, 1, 1, 0, 0]);
  const named = v.regions.flatMap(r => r.supervisors.names || []);
  expect(named.length).toBe(7);
  expect(named.slice().sort()).toEqual(supPool.slice().sort());
});

test('管理跨度吃紧判定：一名督导管超过八家吃紧、没督导也吃紧', () => {
  const g = fresh();
  expect(region(g, 'south').supervisors).toMatchObject(
    { onDuty: 3, span: 10, tight: true, tightLevel: '吃紧' });
  expect(region(g, 'east').supervisors).toMatchObject(
    { onDuty: 2, span: 7.5, tight: false, tightLevel: '从容' });
  expect(region(g, 'north').supervisors.span).toBe(8); // 正好八家不算吃紧
  expect(region(g, 'north').supervisors.tight).toBe(false);
  expect(region(g, 'southwest').supervisors).toMatchObject(
    { onDuty: 0, span: null, tight: true, tightLevel: '很吃紧' });
  expect(region(g, 'south').canDispatch).toBe(true);
  expect(region(g, 'east').canDispatch).toBe(false);
  expect(J(g, 'orgRegionView()').totals.tightRegions).toEqual(['华南', '西南']);
});

test('区域编制与组织成本只读原账派生：工资加社保加管理费，不另记账', () => {
  const g = fresh();
  const v = J(g, 'orgRegionView()');
  const south = region(g, 'south');
  // 编制 = 区域总经理1 + 城市经理2 + 督导 ceil(30/8)=4
  expect(south.staffing).toEqual({ quota: 7, onDuty: 4 }); // 在岗 经理1+督导3
  // 工资 = 华南经理 + 摊到华南三名督导在名册上的月薪合计
  const expectSalary = ev(g, `(() => {
    const mgr = EMP.filter(e => e.dept === 'ops' && e.slot === '区域经理')[0];
    const sups = EMP.filter(e => e.dept === 'ops' && e.slot === '运营督导').slice(0, 3);
    return mgr.salary + sups.reduce((n, e) => n + e.salary, 0);
  })()`);
  expect(south.cost.salary).toBe(expectSalary);
  expect(south.cost.social).toBe(Math.round(expectSalary * 0.32));
  expect(south.cost.mgmt).toBe(Math.round(expectSalary * 0.10));
  expect(south.cost.total).toBe(south.cost.salary + south.cost.social + south.cost.mgmt);
  expect(south.cost.rough).toBe(false);
  expect(v.totals.costTotal).toBe(v.regions.reduce((n, r) => n + r.cost.total, 0));
  expect(region(g, 'northwest').cost.total).toBe(0);
});

test('只看不落键：看卡、读快照、算办事快慢都不动账不落键', () => {
  const g = fresh();
  const before = snap(g);
  J(g, 'orgRegionView()');
  ev(g, 'orgRegionCardHTML()');
  expect(J(g, 'orgRegionTick()')).toEqual({ ended: 0 });
  expect(ev(g, `orgRegionCombinedSpeedFactor('ops')`)).toBe(1);
  expect(snap(g)).toEqual(before);
  expect(ev(g, 'GAME.state.cross.orgregion332')).toBeUndefined();
});

test('没增派没任命恒等于既有系数：高管那一截原样透传', () => {
  const g = fresh();
  expect(ev(g, `orgRegionCombinedSpeedFactor('ops')`)).toBe(1);
  expect(ev(g, `orgRegionCombinedSpeedFactor('fin')`)).toBe(1);
  // 高管培训过：运营办事快一截，区域没动就恒等于那一截
  ev(g, `orgExecRestore({ v: 1, lastActionDay: null,
    execs: { ops: { style: 'steady', baseStyle: 'steady', mgmtBonus: 4,
      styleCount: 0, trainCount: 2, lastStyleDay: null, lastTrainDay: null, status: '在职' } },
    stats: { styleChanges: 0, trainings: 2, spentTotal: 24000 }, log: [] });`);
  const execF = ev(g, `orgExecSpeedFactor('ops')`);
  expect(execF).toBe(1.01);
  expect(ev(g, `orgRegionCombinedSpeedFactor('ops')`)).toBe(execF);
  expect(ev(g, `orgRegionCombinedSpeedFactor('fin')`)).toBe(ev(g, `orgExecSpeedFactor('fin')`));
  expect(ev(g, 'GAME.state.cross.orgregion332')).toBeUndefined();
});

test('增派督导真扣钱管三十天：跨度降下来、办事快一截、到期回落', () => {
  const g = fresh();
  const r = J(g, `orgRegionDispatchSupervisor('south')`);
  expect(r.ok).toBe(true);
  expect(r.cost).toBe(15000);
  expect(cash(g)).toBe(500000 - 15000);
  expect(r.msg).toContain('增派了一名督导');
  expect(r.msg).toMatch(/\d{4}年\d{1,2}月\d{1,2}日/);
  expect(r.span).toBe(7.5); // 30 家 ÷ 4 名督导
  expect(region(g, 'south').supervisors.tight).toBe(false);
  expect(region(g, 'south').supervisors.extraActive).toBe(true);
  expect(ev(g, 'orgRegionGain()')).toBe(0.008);
  expect(ev(g, `orgRegionCombinedSpeedFactor('ops')`)).toBe(1.008);
  expect(ev(g, `orgRegionCombinedSpeedFactor('fin')`)).toBe(1); // 只利索运营一处
  adv(g, 29); // 管到第三十天仍在岗
  expect(ev(g, `orgRegionCombinedSpeedFactor('ops')`)).toBe(1.008);
  adv(g, 1); // 到期撤下
  expect(ev(g, `orgRegionCombinedSpeedFactor('ops')`)).toBe(1);
  expect(J(g, 'orgRegionTick()')).toEqual({ ended: 1 });
  expect(J(g, 'orgRegionTick()')).toEqual({ ended: 0 }); // 重复日界不重复记
  expect(region(g, 'south').supervisors.tight).toBe(true); // 又吃紧了
});

test('任命区域经理：店长教练晋升真人真名、真扣钱、长期带区', () => {
  const g = fresh();
  const topCoach = J(g, `EMP.filter(e => e.dept === 'ops' && e.slot === '店长教练' && e.status === '在职')
    .sort((a, b) => b.perf - a.perf)[0].name`);
  const r = J(g, `orgRegionAppointManager('central')`);
  expect(r.ok).toBe(true);
  expect(r.name).toBe(topCoach);
  expect(r.cost).toBe(18000);
  expect(cash(g)).toBe(500000 - 18000);
  expect(r.msg).toContain('晋升为华中区域总经理');
  const central = region(g, 'central');
  expect(central.manager).toMatchObject({ name: topCoach, status: '已任命', appointed: true });
  expect(ev(g, 'orgRegionGain()')).toBe(0.006);
  expect(ev(g, `orgRegionCombinedSpeedFactor('ops')`)).toBe(1.006);
  // 任命钉住：门店再多，华中经理还是他，区域经理对位不串
  adv(g, 60);
  expect(region(g, 'central').manager.name).toBe(topCoach);
  expect(ev(g, `orgRegionCombinedSpeedFactor('ops')`)).toBe(1.006);
  // 已有人带再任命拒绝、零副作用
  const before = snap(g);
  expect(J(g, `orgRegionAppointManager('central')`).ok).toBe(false);
  expect(J(g, `orgRegionAppointManager('south')`).ok).toBe(false);
  expect(snap(g)).toEqual(before);
});

test('合并封顶不超 1.05、下限不破 0.95：区域与高管合起来压界内', () => {
  const g = fresh();
  // 高管那一截先顶到 +3%
  ev(g, `orgExecRestore({ v: 1, lastActionDay: null,
    execs: { ops: { style: 'aggressive', baseStyle: 'conservative', mgmtBonus: 10,
      styleCount: 2, trainCount: 5, lastStyleDay: null, lastTrainDay: null, status: '在职' } },
    stats: { styleChanges: 2, trainings: 5, spentTotal: 66000 }, log: [] });`);
  expect(ev(g, `orgExecSpeedFactor('ops')`)).toBe(1.03);
  // 两区增派 + 两区任命：区域那一截 0.8+0.8+0.6+0.6 封顶 2%
  expect(J(g, `orgRegionDispatchSupervisor('south')`).ok).toBe(true);
  adv(g, 7);
  expect(J(g, `orgRegionDispatchSupervisor('southwest')`).ok).toBe(true);
  adv(g, 7);
  expect(J(g, `orgRegionAppointManager('central')`).ok).toBe(true);
  adv(g, 7);
  expect(J(g, `orgRegionAppointManager('southwest')`).ok).toBe(true);
  expect(ev(g, 'orgRegionGain()')).toBe(0.02);
  expect(ev(g, `orgRegionCombinedSpeedFactor('ops')`)).toBe(1.05); // 1.03×1.02 压回 1.05
  // 既有系数再离谱也压在界内
  ev(g, `orgExecSpeedFactor = () => 1.2;`);
  expect(ev(g, `orgRegionCombinedSpeedFactor('ops')`)).toBe(1.05);
  ev(g, `orgExecSpeedFactor = () => 0.8;`);
  expect(ev(g, `orgRegionCombinedSpeedFactor('ops')`)).toBe(0.95);
  expect(ev(g, `orgRegionCombinedSpeedFactor('fin')`)).toBe(0.95);
});

test('冷却防刷：办完一件七天内不再办下一件，增派中不重复花钱', () => {
  const g = fresh();
  expect(J(g, `orgRegionDispatchSupervisor('south')`).ok).toBe(true);
  const before = snap(g);
  const again = J(g, `orgRegionDispatchSupervisor('southwest')`);
  expect(again.ok).toBe(false);
  expect(again.reason).toBe('cooldown');
  expect(J(g, `orgRegionAppointManager('central')`).reason).toBe('cooldown');
  expect(snap(g)).toEqual(before);
  adv(g, 7); // 冷却过了，西南还吃紧可以增派
  expect(J(g, `orgRegionDispatchSupervisor('southwest')`).ok).toBe(true);
  adv(g, 7);
  // 华南增派还在岗且已不吃紧：重复增派拒绝
  const before2 = snap(g);
  expect(J(g, `orgRegionDispatchSupervisor('south')`).ok).toBe(false);
  expect(snap(g)).toEqual(before2);
});

test('拒绝零副作用：不吃紧/未开拓/坏区/现金不够/大额门都不动账不落键', () => {
  const g = fresh();
  const before = snap(g);
  expect(J(g, `orgRegionDispatchSupervisor('east')`).reason).toBe('notTight');
  expect(J(g, `orgRegionDispatchSupervisor('northwest')`).reason).toBe('unopened');
  expect(J(g, `orgRegionAppointManager('northwest')`).reason).toBe('unopened');
  expect(J(g, `orgRegionDispatchSupervisor('__proto__')`).ok).toBe(false);
  expect(J(g, `orgRegionAppointManager('mars')`).ok).toBe(false);
  expect(snap(g)).toEqual(before);
  expect(ev(g, 'GAME.state.cross.orgregion332')).toBeUndefined();

  const poor = fresh(1000);
  const poorBefore = snap(poor);
  const r = J(poor, `orgRegionDispatchSupervisor('south')`);
  expect(r.ok).toBe(false);
  expect(r.reason).toBe('cash');
  expect(snap(poor)).toEqual(poorBefore);
  expect(ev(poor, 'GAME.state.cross.orgregion332')).toBeUndefined();

  const gated = fresh();
  ev(gated, `governanceMajorExecuteGate = () => ({ needFounderConfirm: true, reason: '这件大事须你亲手拍板' });`);
  const gatedBefore = snap(gated);
  const gr = J(gated, `orgRegionDispatchSupervisor('south')`);
  expect(gr.ok).toBe(false);
  expect(gr.reason).toBe('gate');
  expect(gr.needFounderConfirm).toBe(true);
  expect(snap(gated)).toEqual(gatedBefore);
  expect(ev(gated, 'GAME.state.cross.orgregion332')).toBeUndefined();
});

test('坏档清洗与旧档兼容：原型键/陌生区/天文数收回界内', () => {
  const g = fresh();
  ev(g, `orgRegionRestore(JSON.parse('{"v":9,"lastActionDay":99999,"regions":{' +
    '"__proto__":{"appointed":{"name":"坏人","fromSlot":"店长教练","day":1}},' +
    '"mars":{"extraStartDay":214,"extraUntilDay":99999},' +
    '"south":{"extraStartDay":214,"extraUntilDay":99999,"extraCost":1e9,' +
    '"appointed":{"name":"冒充者","fromSlot":"区域经理","day":214}},' +
    '"central":{"appointed":{"name":"' + '长'.repeat(50) + '","fromSlot":"店长教练","day":214,"cost":1e9}}},' +
    '"stats":{"dispatches":1e9,"appointments":1e9,"spentTotal":1e12},"log":"坏"}'));`);
  const st = J(g, 'GAME.state.cross.orgregion332');
  expect(Object.keys(st.regions).sort()).toEqual(['central', 'south']);
  expect(st.regions.south.extraUntilDay).toBe(214 + 35); // 管到天荒地老收回界内
  expect(st.regions.south.appointed).toBeNull(); // 不是店长教练晋升的不认
  expect(st.regions.central.appointed.name.length).toBe(20);
  expect(st.lastActionDay).toBeLessThanOrEqual(214);
  expect(ev(g, '({}).polluted')).toBeUndefined();
  expect(ev(g, 'orgRegionGain()')).toBeLessThanOrEqual(0.02);
  ev(g, 'orgRegionRestore(undefined)'); // 旧档没有这一格
  expect(ev(g, 'GAME.state.cross.orgregion332')).toBeUndefined();
  expect(ev(g, `orgRegionCombinedSpeedFactor('ops')`)).toBe(1);
  expect(ev(g, 'orgRegionCardHTML()')).toContain('区域事业部');
});

test('门店分布读不到明说暂缺：不编门店数、不派人；分布账可读时按账归区', () => {
  const g = fresh();
  ev(g, `GAME.state.stores.list = []; GAME.state.stores.gz = undefined;
    GAME.state.stores.byCity = null; GAME.state.stores.total = 68;`);
  const v = J(g, 'orgRegionView()');
  expect(v.regions.map(r => r.storeCount)).toEqual([null, null, null, null, null, null]);
  expect(v.note).toContain('门店分布暂缺');
  const before = snap(g);
  expect(J(g, `orgRegionDispatchSupervisor('south')`).ok).toBe(false);
  expect(J(g, `orgRegionAppointManager('south')`).ok).toBe(false);
  expect(snap(g)).toEqual(before);
  // 名册还没摆出来时读城市分布账（与中心归位同一口径）
  ev(g, `GAME.state.stores.gz = 8;
    GAME.state.stores.byCity = { '深圳': 1, '上海': 2, '北京': 2, '杭州': 1, '成都': 0 };`);
  const v2 = J(g, 'orgRegionView()');
  expect(v2.regions.map(r => r.storeCount)).toEqual([9, 3, 2, 0, 0, 0]);
  expect(v2.note).toContain('能对上城市的 14 家');
});

test('名册还没摆出来：人数读岗位编制账、姓名暂缺、任命挑不出人拒绝', () => {
  const g = fresh();
  ev(g, `EMP = null;`);
  const v = J(g, 'orgRegionView()');
  expect(v.pool.rosterMissing).toBe(true);
  expect(v.pool.regionManagerOnDuty).toBe(3);
  expect(v.pool.supervisorOnDuty).toBe(7);
  expect(region(g, 'south').manager).toMatchObject({ name: null, status: '在岗' });
  expect(region(g, 'south').manager.note).toContain('姓名暂缺');
  expect(region(g, 'south').supervisors.names).toBeNull();
  expect(region(g, 'south').cost.rough).toBe(true); // 工资按薪资带中位粗估
  expect(region(g, 'central').manager.status).toBe('待任命');
  const before = snap(g);
  const r = J(g, `orgRegionAppointManager('central')`);
  expect(r.ok).toBe(false);
  expect(r.reason).toBe('noCandidate');
  expect(snap(g)).toEqual(before);
});

test('文案只写游戏世界的事：六区三级岗齐全、按钮够大、日期写年月日', () => {
  const g = fresh();
  const html = ev(g, 'orgRegionCardHTML()');
  for (const bad of ['引擎', '模型', '状态机', 'LLM', '中台', '工作台皮肤', '模型口径', '系数', '封顶', 'AI']) {
    expect(html).not.toContain(bad);
  }
  expect(html).not.toMatch(/第\d+天/);
  for (const name of ['华南', '华东', '华北', '华中', '西南', '西北',
    '区域总经理', '城市经理', '督导', '吃紧', '待任命', '未开拓', '增派督导', '任命区域经理']) {
    expect(html).toContain(name);
  }
  expect(html).toContain('min-height:44px');
  expect(html).toContain('data-orgregion-dispatch="south"');
  expect(html).toContain('data-orgregion-appoint="central"');
  // 增派后的回执也只说游戏世界的事，日期写年月日
  J(g, `orgRegionDispatchSupervisor('south')`);
  const after = ev(g, 'orgRegionCardHTML()');
  expect(after).toContain('增派了一名督导');
  expect(after).toMatch(/\d{4}年\d{1,2}月\d{1,2}日/);
  expect(after).not.toMatch(/第\d+天/);
});
