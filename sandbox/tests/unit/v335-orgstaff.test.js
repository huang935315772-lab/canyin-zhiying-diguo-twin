/* twin v3.35 · 总部编制与组织成本（org-staff-ops.js）：应有
 * 编制随真实门店数分档插值（1-10 店 10-20 人、300-500 店
 * 150-250 人一带），现有总部人数读真实名册，缺口/冗余摆
 * 明，组织成本（工资奖金社保管理费）只读原账派生不另记
 * 账；编制吃紧拖各中心办事、达标恒如常，后果只经办事速
 * 度一处与高管/区域那截合并封顶正负百分之五（差额认领
 * 二选一），开局恒一；老板扩编招聘一批专员或冻结编制，
 * 真扣钱、冷却、拒绝零副作用。 */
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
  load(g, 'org-exec-ops.js');    // 高管那一截先拼入
  load(g, 'org-region-ops.js');  // 区域那一截再拼入，编制与它合并
  load(g, 'org-staff-ops.js');
  ev(g, `GAME.state.money.cash = ${cashAmt};
  seedTalent(); // 总部名册已摆出来（与打开总部页同一口径）`);
  return g;
}
function adv(g, n) { ev(g, `gDay += ${n};`); }
function snap(g) {
  return J(g, `({ cash: GAME.state.money.cash,
    orgstaff335: (GAME.state.cross && GAME.state.cross.orgstaff335) || null })`);
}
const view = g => J(g, 'orgStaffView()');

test('应有编制分档插值：1-10店10-20人、300-500店150-250人一带、单调不回头', () => {
  const g = fresh();
  const band = n => J(g, `orgStaffBandFor(${n})`);
  expect(band(1)).toMatchObject({ low: 10, high: 20 });
  expect(band(10)).toMatchObject({ low: 10, high: 20 });
  expect(band(30)).toMatchObject({ low: 25, high: 45 });
  expect(band(60)).toMatchObject({ low: 45, high: 75 });
  expect(band(100)).toMatchObject({ low: 70, high: 110 });
  expect(band(200)).toMatchObject({ low: 110, high: 160 });
  expect(band(300)).toMatchObject({ low: 150, high: 210 });
  expect(band(500)).toMatchObject({ low: 190, high: 250 });
  // 锚点之间插值：68 家店落在 60 与 100 两档之间
  expect(band(68)).toMatchObject({ low: 50, high: 82 });
  // 超过五百家按最后一档势头往上延
  expect(band(800)).toMatchObject({ low: 250, high: 310 });
  expect(band(0)).toMatchObject({ low: 10, high: 20 });
  expect(ev(g, 'orgStaffBandFor(null)')).toBeNull();
  let prevLow = 0, prevHigh = 0;
  for (const n of [1, 5, 10, 20, 30, 45, 60, 80, 100, 150, 200, 250, 300, 400, 500, 700, 1000]) {
    const b = band(n);
    expect(b.low).toBeGreaterThanOrEqual(prevLow);
    expect(b.high).toBeGreaterThanOrEqual(prevHigh);
    expect(b.high).toBeGreaterThan(b.low);
    prevLow = b.low; prevHigh = b.high;
  }
});

test('开局读数：68家店总部203人冗余、办事恒一、不落键', () => {
  const g = fresh();
  const v = view(g);
  expect(v.stores).toBe(68); // 门店总数账为准，不被样本名册低估
  expect(v.band).toMatchObject({ low: 50, high: 82 });
  expect(v.rosterHeadcount).toBe(203); // 真实名册在岗人数
  expect(v.effective).toBe(203);
  expect(v.status).toBe('冗余');
  expect(v.gap).toBe(0);
  expect(v.redundant).toBe(121);
  expect(v.canFreeze).toBe(true);
  expect(v.canHire).toBe(false);
  expect(ev(g, 'orgStaffDelta()')).toBe(0);
  expect(ev(g, `orgStaffSpeedFactor('ops')`)).toBe(1); // 开局恒一
  expect(ev(g, `orgStaffSpeedFactor('fin')`)).toBe(1);
  expect(ev(g, `orgStaffSpeedClaim('ops')`)).toBe(0);
  expect(ev(g, 'GAME.state.cross.orgstaff335')).toBeUndefined();
});

test('组织成本只读原账派生：工资奖金社保管理费，不另记账', () => {
  const g = fresh();
  const v = view(g);
  const salary = ev(g, 'EMP.reduce((n, e) => n + e.salary, 0)');
  expect(v.cost.salary).toBe(salary);
  expect(v.cost.bonus).toBe(Math.round(salary * 0.15));
  expect(v.cost.social).toBe(Math.round(salary * 0.32));
  expect(v.cost.mgmt).toBe(Math.round(salary * 0.10));
  expect(v.cost.total).toBe(v.cost.salary + v.cost.bonus + v.cost.social + v.cost.mgmt);
  expect(v.cost.rough).toBe(false);
  // 各中心人数与名册对账
  expect(v.centers.reduce((n, c) => n + c.headcount, 0)).toBe(203);
  expect(v.centers[0]).toMatchObject({ id: 'ops', headcount: 43 });
  // 只看成本不动账
  const before = snap(g);
  view(g); ev(g, 'orgStaffCardHTML()'); J(g, 'orgStaffKpis()');
  expect(snap(g)).toEqual(before);
});

test('只看不落键：看卡、读快照、算办事快慢、日界都不动账', () => {
  const g = fresh();
  const before = snap(g);
  view(g);
  ev(g, 'orgStaffCardHTML()');
  expect(J(g, 'orgStaffTick()')).toEqual({ ended: 0 });
  expect(ev(g, `orgStaffSpeedFactor('ops')`)).toBe(1);
  expect(ev(g, `orgStaffSpeedClaim('ops')`)).toBe(0);
  expect(snap(g)).toEqual(before);
  expect(ev(g, 'GAME.state.cross.orgstaff335')).toBeUndefined();
});

test('编制吃紧拖办事：缺口越大拖得越明显，至多约慢百分之二', () => {
  const g = fresh();
  ev(g, 'GAME.state.stores.total = 800;'); // 应有 250 至 310 人，眼下 203
  const v = view(g);
  expect(v.status).toBe('吃紧');
  expect(v.gap).toBe(47);
  expect(ev(g, 'orgStaffDelta()')).toBe(-0.0075); // 47/250×4% 约慢 0.75%
  expect(ev(g, `orgStaffSpeedFactor('ops')`)).toBe(0.9925);
  expect(ev(g, `orgStaffSpeedFactor('fin')`)).toBe(0.9925); // 拖所有中心
  // 缺口极大也至多慢百分之二
  ev(g, 'GAME.state.stores.total = 5000;');
  expect(ev(g, 'orgStaffDelta()')).toBe(-0.02);
  expect(ev(g, `orgStaffSpeedFactor('ops')`)).toBe(0.98);
  expect(ev(g, 'GAME.state.cross.orgstaff335')).toBeUndefined(); // 算快慢不落键
});

test('扩编招聘真扣钱补缺口：拖累随缺口收窄、补满回到如常', () => {
  const g = fresh();
  ev(g, 'GAME.state.stores.total = 800;');
  const r = J(g, 'orgStaffHireBatch()');
  expect(r.ok).toBe(true);
  expect(r.batch).toBe(10); // 一批至多十人
  expect(r.cost).toBe(60000); // 每人六千招聘与入职费
  expect(cash(g)).toBe(500000 - 60000);
  expect(r.msg).toContain('新招 10 名专员');
  expect(r.msg).toMatch(/\d{4}年\d{1,2}月\d{1,2}日/);
  expect(view(g).effective).toBe(213);
  expect(view(g).gap).toBe(37);
  expect(ev(g, `orgStaffSpeedFactor('ops')`)).toBe(0.9941); // 拖累减轻
  // 缺口小于一批时缺多少招多少、不超编，补满即达标恒一
  const g2 = fresh();
  ev(g2, 'GAME.state.stores.total = 610;'); // 应有下限 212，缺 9 人
  expect(view(g2).gap).toBe(9);
  const r2 = J(g2, 'orgStaffHireBatch()');
  expect(r2).toMatchObject({ ok: true, batch: 9, cost: 54000, gapAfter: 0, status: '达标' });
  expect(ev(g2, `orgStaffSpeedFactor('ops')`)).toBe(1);
  expect(r2.msg).toContain('编制补齐');
});

test('冻结编制真扣钱瘦身：九十天离职不补、期间不扩编、到期解冻', () => {
  const g = fresh(); // 开局冗余 121 人
  const r = J(g, 'orgStaffFreeze()');
  expect(r.ok).toBe(true);
  expect(r.cost).toBe(8000);
  expect(cash(g)).toBe(500000 - 8000);
  expect(r.msg).toContain('冻结总部编制');
  expect(r.msg).toMatch(/\d{4}年\d{1,2}月\d{1,2}日/);
  expect(view(g).freeze.active).toBe(true);
  expect(ev(g, `orgStaffSpeedFactor('ops')`)).toBe(1); // 冻结本身不拖办事
  adv(g, 7); // 过了老板冷却，冻结中仍不许扩编
  const before = snap(g);
  const hire = J(g, 'orgStaffHireBatch()');
  expect(hire.ok).toBe(false);
  expect(hire.reason).toBe('frozen');
  expect(J(g, 'orgStaffFreeze()').reason).toBe('frozen'); // 不重复冻结
  expect(snap(g)).toEqual(before);
  adv(g, 23); // 冻结满三十天：约每十天自然少一人
  expect(view(g).trimmed).toBe(3);
  expect(view(g).effective).toBe(200);
  adv(g, 60); // 冻结到期：九十天共减八人，减掉的不自动补回
  expect(view(g).freeze.active).toBe(false);
  expect(view(g).trimmed).toBe(8);
  expect(view(g).effective).toBe(195);
  expect(J(g, 'orgStaffTick()')).toEqual({ ended: 1 });
  expect(J(g, 'orgStaffTick()')).toEqual({ ended: 0 }); // 重复日界不重复记
  // 组织成本随人数往下走（派生摆数）
  expect(view(g).cost.total).toBeLessThan(3953888);
});

test('合并封顶不超1.05不破0.95：与高管区域那截合并、差额认领对得上', () => {
  const g = fresh();
  ev(g, 'GAME.state.stores.total = 800;'); // 编制这一截约慢 0.75%
  // 高管培训过：运营办事快百分之一，合并后只剩编制拖的那一截
  ev(g, `orgExecRestore({ v: 1, lastActionDay: null,
    execs: { ops: { style: 'steady', baseStyle: 'steady', mgmtBonus: 4,
      styleCount: 0, trainCount: 2, lastStyleDay: null, lastTrainDay: null, status: '在职' } },
    stats: { styleChanges: 0, trainings: 2, spentTotal: 24000 }, log: [] });`);
  expect(ev(g, `orgRegionCombinedSpeedFactor('ops')`)).toBe(1.01);
  expect(ev(g, `orgStaffSpeedFactor('ops')`)).toBe(1.0024); // 1.01×0.9925
  // 差额认领：原调用加上差额等于合并出口，两条路只走一条
  const base = ev(g, `orgRegionCombinedSpeedFactor('ops')`);
  const claim = ev(g, `orgStaffSpeedClaim('ops')`);
  expect(Math.round((base + claim) * 10000) / 10000).toBe(ev(g, `orgStaffSpeedFactor('ops')`));
  expect(claim).toBeLessThan(0);
  // 编制达标时恒等于既有那一截，差额为零
  ev(g, 'GAME.state.stores.total = 68;');
  expect(ev(g, `orgStaffSpeedFactor('ops')`)).toBe(1.01);
  expect(ev(g, `orgStaffSpeedClaim('ops')`)).toBe(0);
  // 既有那一截再离谱也压在界内
  ev(g, 'GAME.state.stores.total = 800;');
  ev(g, 'orgRegionCombinedSpeedFactor = () => 1.2;');
  expect(ev(g, `orgStaffSpeedFactor('ops')`)).toBe(1.05);
  ev(g, 'orgRegionCombinedSpeedFactor = () => 0.8;');
  expect(ev(g, `orgStaffSpeedFactor('ops')`)).toBe(0.95);
});

test('冷却防刷：办完一件七天内不再办下一件', () => {
  const g = fresh();
  ev(g, 'GAME.state.stores.total = 800;');
  expect(J(g, 'orgStaffHireBatch()').ok).toBe(true);
  const before = snap(g);
  const again = J(g, 'orgStaffHireBatch()');
  expect(again.ok).toBe(false);
  expect(again.reason).toBe('cooldown');
  expect(J(g, 'orgStaffFreeze()').reason).toBe('cooldown');
  expect(snap(g)).toEqual(before);
  adv(g, 7); // 冷却过了，还缺人可以再招一批
  expect(J(g, 'orgStaffHireBatch()').ok).toBe(true);
  expect(view(g).hired).toBe(20);
});

test('拒绝零副作用：不吃紧扩编/不冗余冻结/现金不够/大额门都不动账不落键', () => {
  const g = fresh(); // 开局冗余
  const before = snap(g);
  expect(J(g, 'orgStaffHireBatch()').reason).toBe('notTight');
  expect(snap(g)).toEqual(before);
  expect(ev(g, 'GAME.state.cross.orgstaff335')).toBeUndefined();

  const tight = fresh();
  ev(tight, 'GAME.state.stores.total = 800;');
  const tightBefore = snap(tight);
  expect(J(tight, 'orgStaffFreeze()').reason).toBe('notRedundant');
  expect(snap(tight)).toEqual(tightBefore);
  expect(ev(tight, 'GAME.state.cross.orgstaff335')).toBeUndefined();

  const poor = fresh(1000);
  ev(poor, 'GAME.state.stores.total = 800;');
  const poorBefore = snap(poor);
  const r = J(poor, 'orgStaffHireBatch()');
  expect(r.ok).toBe(false);
  expect(r.reason).toBe('cash');
  expect(snap(poor)).toEqual(poorBefore);
  expect(ev(poor, 'GAME.state.cross.orgstaff335')).toBeUndefined();

  const gated = fresh();
  ev(gated, `governanceMajorExecuteGate = () => ({ needFounderConfirm: true, reason: '这件大事须你亲手拍板' });`);
  const gatedBefore = snap(gated);
  const gr = J(gated, 'orgStaffFreeze()');
  expect(gr.ok).toBe(false);
  expect(gr.reason).toBe('gate');
  expect(gr.needFounderConfirm).toBe(true);
  expect(snap(gated)).toEqual(gatedBefore);
  expect(ev(gated, 'GAME.state.cross.orgstaff335')).toBeUndefined();
});

test('坏档清洗与旧档兼容：原型键/天文数/冻结拖到天荒地老收回界内', () => {
  const g = fresh();
  ev(g, `orgStaffRestore(JSON.parse('{"v":9,"lastActionDay":99999,"hired":1e9,' +
    '"trimmedBase":1e9,"__proto__":{"polluted":1},"mars":1,' +
    '"freeze":{"startDay":214,"untilDay":99999,"trimCap":1e9,"cost":1e9},' +
    '"stats":{"hires":1e9,"freezes":1e9,"spentTotal":1e12},"log":"坏"}'));`);
  const st = J(g, 'GAME.state.cross.orgstaff335');
  expect(st.hired).toBe(500);
  expect(st.trimmedBase).toBe(500);
  expect(st.freeze.untilDay).toBe(214 + 89); // 一次冻结至多九十天
  expect(st.freeze.trimCap).toBe(500);
  expect(st.lastActionDay).toBeLessThanOrEqual(214);
  expect(st.log).toEqual([]);
  expect(ev(g, '({}).polluted')).toBeUndefined();
  expect(ev(g, `orgStaffSpeedFactor('ops')`)).toBeLessThanOrEqual(1.05);
  ev(g, 'orgStaffRestore(undefined)'); // 旧档没有这一格
  expect(ev(g, 'GAME.state.cross.orgstaff335')).toBeUndefined();
  expect(ev(g, `orgStaffSpeedFactor('ops')`)).toBe(1);
  expect(ev(g, 'orgStaffCardHTML()')).toContain('总部编制');
});

test('门店数读不到明说暂缺：不编门店数、不招人不冻结、办事如常', () => {
  const g = fresh();
  ev(g, `GAME.state.stores.list = []; GAME.state.stores.gz = undefined;
    GAME.state.stores.byCity = null; GAME.state.stores.total = undefined;`);
  const v = view(g);
  expect(v.stores).toBeNull();
  expect(v.band).toBeNull();
  expect(v.status).toBe('暂缺');
  expect(v.note).toContain('门店数暂缺');
  expect(ev(g, `orgStaffSpeedFactor('ops')`)).toBe(1);
  const before = snap(g);
  expect(J(g, 'orgStaffHireBatch()').reason).toBe('unknown');
  expect(J(g, 'orgStaffFreeze()').reason).toBe('unknown');
  expect(snap(g)).toEqual(before);
  expect(ev(g, 'GAME.state.cross.orgstaff335')).toBeUndefined();
  // 分布账可读时按账算门店数（广州数与各城市数不双计）
  ev(g, `GAME.state.stores.gz = 8;
    GAME.state.stores.byCity = { '广州': 8, '深圳': 1, '上海': 2, '北京': 2, '杭州': 1 };`);
  expect(view(g).stores).toBe(14);
});

test('名册还没摆出来：人数读岗位编制账、工资粗估明说', () => {
  const g = fresh();
  ev(g, 'EMP = null;');
  const v = view(g);
  expect(v.rosterMissing).toBe(true);
  expect(v.rosterHeadcount).toBe(203); // 岗位编制账在岗数与名册同一口径
  expect(v.cost.rough).toBe(true);
  expect(v.note).toContain('名册还没摆出来');
  expect(v.centers.reduce((n, c) => n + c.headcount, 0)).toBe(203);
});

test('文案只写游戏世界的事：编制缺口成本齐全、按钮够大、日期写年月日', () => {
  const g = fresh();
  const html = ev(g, 'orgStaffCardHTML()');
  for (const bad of ['引擎', '模型', '状态机', 'LLM', '中台', '工作台皮肤', '模型口径', '系数', '封顶', 'AI']) {
    expect(html).not.toContain(bad);
  }
  expect(html).not.toMatch(/第\d+天/);
  for (const name of ['总部编制', '门店 68 家', '应有 50 至 82 人', '冗余',
    '组织成本', '工资', '奖金', '社保公积金', '管理费', '冻结编制', '扩编招聘']) {
    expect(html).toContain(name);
  }
  expect(html).toContain('min-height:44px');
  expect(html).toContain('data-orgstaff-freeze="1"');
  // 吃紧时扩编按钮摆出来
  ev(g, 'GAME.state.stores.total = 800;');
  const tightHtml = ev(g, 'orgStaffCardHTML()');
  expect(tightHtml).toContain('data-orgstaff-hire="1"');
  expect(tightHtml).toContain('吃紧');
  expect(tightHtml).toContain('缺 47 人');
  // 办完后的回执也只说游戏世界的事，日期写年月日
  J(g, 'orgStaffHireBatch()');
  const after = ev(g, 'orgStaffCardHTML()');
  expect(after).toContain('新招 10 名专员');
  expect(after).toMatch(/\d{4}年\d{1,2}月\d{1,2}日/);
  expect(after).not.toMatch(/第\d+天/);
});
