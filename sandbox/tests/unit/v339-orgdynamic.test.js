/* twin v3.39 · 集团组织动态调整（org-dynamic-ops.js）：老板
 * 亲手动架构——新设部门（选挂靠中心、名字校验、编制人
 * 数、真扣设立费）、合并两个自建部门或下属职能、成立或
 * 撤销六大区区域事业部、调整汇报关系；每件真扣钱、十
 * 四天冷却、拒绝零副作用不落键；后果只经部门办事速度
 * 一处与盘点/编制/区域/高管那几截合并封顶正负百分之
 * 五（差额认领二选一），磨合三十天先慢一截、没店大区
 * 先挂牌空转拖一点，没动过恒零、开局恒一；orgdyn339
 * 懒种子、读档强制覆盖防串档、坏数据清洗。 */
import { test, expect } from 'vitest';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createGame, ev, put } from './harness.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const load = (g, f) => runInContext(fs.readFileSync(path.join(SB, f), 'utf8'), g, { filename: f });
function J(g, code) { return JSON.parse(ev(g, `JSON.stringify(${code})`)); }
const cash = g => ev(g, 'GAME.state.money.cash');
function fresh(cashAmt = 500000) {
  const g = createGame(); // harness 已加载 store→hq→wb→talent→expand→appr→cross→proj→life
  load(g, 'org-align-ops.js');  // 十二单元归位
  load(g, 'org-exec-ops.js');   // 高管那一截
  load(g, 'org-region-ops.js'); // 区域那一截
  load(g, 'org-staff-ops.js');  // 编制那一截
  load(g, 'org-page-ops.js');   // 盘点那一截（合并口径照它）
  load(g, 'org-dynamic-ops.js');
  ev(g, `GAME.state.money.cash = ${cashAmt};`);
  ev(g, 'seedTalent(); seedAppr();');
  return g;
}
function adv(g, n) { ev(g, `gDay += ${n}; GAME.state.time.day = gDay;`); }
const snap = g => J(g, `({ cash: GAME.state.money.cash,
  orgdyn339: (GAME.state.cross && GAME.state.cross.orgdyn339) || null,
  orgpage338: (GAME.state.cross && GAME.state.cross.orgpage338) || null })`);
const view = g => J(g, 'orgDynView()');

test('开局零变化只看不落键：摊子与六大区摆清、办事恒一、一分不动', () => {
  const g = fresh(265700); // 开局现金原样
  const before = snap(g);
  const v = view(g);
  expect(v.engaged).toBe(false);
  expect(v.centers.length).toBe(12);
  expect(v.depts).toEqual([]);
  expect(v.subs.map(u => u.name)).toEqual(['配送管理', '客户服务', '质量安全']);
  expect(v.subs.map(u => u.centerName))
    .toEqual(['供应链管理中心', '市场营销中心', '法务与风控中心']);
  expect(v.regions.map(r => r.name)).toEqual(['华南', '华东', '华北', '华中', '西南', '西北']);
  expect(v.establishedRegions).toBe(0);
  expect(v.canAct).toBe(true);
  expect(v.stats).toEqual({ actions: 0, spentTotal: 0 });
  expect(ev(g, 'orgDynDelta()')).toBe(0); // 没动过恒零
  expect(ev(g, `orgDynSpeedFactor('ops')`)).toBe(1); // 开局恒一
  expect(ev(g, `orgDynSpeedClaim('ops')`)).toBe(0);
  expect(J(g, 'orgDynKpis()').length).toBe(4);
  const html = ev(g, 'orgDynCardHTML()');
  expect(html).toContain('组织调整');
  expect(snap(g)).toEqual(before); // 看卡读数不落任何键、不动钱
  expect(ev(g, 'GAME.state.cross.orgdyn339')).toBeUndefined();
});

test('界面：四件调整齐全、按钮够大、状态带字带形、文案只写游戏世界', () => {
  const g = fresh();
  const html = ev(g, 'orgDynCardHTML()');
  expect(html).toContain('新设部门');
  expect(html).toContain('合并两摊');
  expect(html).toContain('区域事业部');
  expect(html).toContain('调整汇报关系');
  for (const name of ['华南', '华东', '华北', '华中', '西南', '西北']) {
    expect(html).toContain('成立' + name + '事业部 · 花 ¥30,000');
  }
  expect(html).toContain('配送管理');
  expect(html).toContain('● ');
  expect(html).toContain('○ ');
  // 六个事业部按钮加新设、合并、汇报，个个不小于四十四像素（输入框与下拉同样）
  expect((html.match(/min-height:44px/g) || []).length).toBeGreaterThanOrEqual(9);
  expect(html).toMatch(/\d{4}年\d{1,2}月\d{1,2}日/);
  expect(html).not.toMatch(/第\s*\d+\s*天/);
  for (const bad of ['模型', '系数', '引擎', '状态机', 'LLM', '口径', '工作台皮肤', '单一出口', '差额认领', '懒种子']) {
    expect(html).not.toContain(bad);
  }
  expect(ev(g, 'GAME.state.cross.orgdyn339')).toBeUndefined();
});

test('新设部门：真扣设立费、挂靠与编制记账、磨合先慢后快', () => {
  const g = fresh();
  const r = J(g, `orgDynCreateDept({ name: '团餐事业部', centerId: 'ops', headcount: 8 })`);
  expect(r.ok).toBe(true);
  expect(r.cost).toBe(20000 + 8 * 2000);
  expect(cash(g)).toBe(500000 - 36000);
  const v = view(g);
  expect(v.engaged).toBe(true);
  expect(v.depts.length).toBe(1);
  expect(v.depts[0].name).toBe('团餐事业部');
  expect(v.depts[0].centerName).toBe('运营管理中心');
  expect(v.depts[0].headcount).toBe(8);
  expect(v.settling.active).toBe(true);
  expect(v.canAct).toBe(false);
  expect(v.log[0].text).toContain('团餐事业部');
  expect(v.log[0].text).toMatch(/\d{4}年\d{1,2}月\d{1,2}日/);
  // 磨合三十天：专事专办的好处先被磨合盖住，办事约慢
  expect(ev(g, 'orgDynDelta()')).toBe(-0.0025); // 0.0015 - 0.004
  expect(ev(g, `orgDynSpeedFactor('ops')`)).toBe(0.9975);
  expect(ev(g, `orgDynSpeedClaim('ops')`)).toBe(-0.0025);
  adv(g, 29); // 磨合最后一天
  expect(ev(g, 'orgDynDelta()')).toBe(-0.0025);
  adv(g, 1); // 磨合过了
  expect(ev(g, 'orgDynDelta()')).toBe(0.0015);
  expect(ev(g, `orgDynSpeedFactor('fin')`)).toBe(1.0015); // 利索所有中心
  expect(J(g, 'orgDynTick()')).toEqual({ ended: 1 });
  expect(J(g, 'orgDynTick()')).toEqual({ ended: 0 }); // 重复日界不重复记
  expect(view(g).log[0].text).toContain('磨合期过了');
});

test('新设部门校验：重名、坏名、编制不对、挂靠不对、满八个都不动钱不落键', () => {
  const g = fresh();
  const before = snap(g);
  const bad = [
    [`orgDynCreateDept({ name: '', centerId: 'ops', headcount: 5 })`, 'name'],
    [`orgDynCreateDept({ name: '团', centerId: 'ops', headcount: 5 })`, 'name'],
    [`orgDynCreateDept({ name: '<团餐部>', centerId: 'ops', headcount: 5 })`, 'name'],
    [`orgDynCreateDept({ name: '财务管理中心', centerId: 'ops', headcount: 5 })`, 'name'],
    [`orgDynCreateDept({ name: '配送管理', centerId: 'ops', headcount: 5 })`, 'name'],
    [`orgDynCreateDept({ name: '团餐事业部', centerId: '没有这个中心', headcount: 5 })`, 'none'],
    [`orgDynCreateDept({ name: '团餐事业部', centerId: 'ops', headcount: 0 })`, 'headcount'],
    [`orgDynCreateDept({ name: '团餐事业部', centerId: 'ops', headcount: 31 })`, 'headcount'],
    [`orgDynCreateDept({ name: '团餐事业部', centerId: 'ops', headcount: 2.5 })`, 'headcount'],
  ];
  for (const [code, reason] of bad) {
    const r = J(g, code);
    expect(r.ok).toBe(false);
    expect(r.reason).toBe(reason);
    expect(r.msg).toContain('钱一分没动');
  }
  expect(snap(g)).toEqual(before);
  expect(ev(g, 'GAME.state.cross.orgdyn339')).toBeUndefined();
  // 已有八个自建部门（读档摆入）再设被拦
  const depts = Array.from({ length: 8 }, (_, i) => ({
    id: 'dept-' + (i + 1), name: '自建部' + (i + 1), centerId: 'ops',
    headcount: 3, createdDay: 200, mergedFrom: [],
  }));
  ev(g, `orgDynRestore(${JSON.stringify({ v: 1, nextSeq: 9, depts })})`);
  const r = J(g, `orgDynCreateDept({ name: '第九个部', centerId: 'ops', headcount: 3 })`);
  expect(r.ok).toBe(false);
  expect(r.reason).toBe('cap');
  expect(cash(g)).toBe(500000);
});

test('冷却与现金与大额门：十四天内再办、现金不够、被拦都不动钱', () => {
  const g = fresh();
  expect(J(g, `orgDynCreateDept({ name: '团餐事业部', centerId: 'ops', headcount: 5 })`).ok).toBe(true);
  const after = snap(g);
  const r2 = J(g, `orgDynReportTo({ unitId: 'sub-cs', centerId: 'ops' })`);
  expect(r2.ok).toBe(false);
  expect(r2.reason).toBe('cooldown');
  expect(r2.msg).toMatch(/\d{4}年\d{1,2}月\d{1,2}日/);
  expect(snap(g)).toEqual(after);
  adv(g, 13); // 还差一天
  expect(J(g, `orgDynReportTo({ unitId: 'sub-cs', centerId: 'ops' })`).reason).toBe('cooldown');
  adv(g, 1); // 满十四天
  expect(J(g, `orgDynReportTo({ unitId: 'sub-cs', centerId: 'ops' })`).ok).toBe(true);
  // 现金不够
  const g2 = fresh(10000);
  const before2 = snap(g2);
  const rc = J(g2, `orgDynRegionBu({ regionId: 'south', action: 'establish' })`);
  expect(rc.ok).toBe(false);
  expect(rc.reason).toBe('cash');
  expect(snap(g2)).toEqual(before2);
  expect(ev(g2, 'GAME.state.cross.orgdyn339')).toBeUndefined();
  // 大额门被拦，老板亲手确认后才办
  const g3 = fresh();
  put(g3, 'governanceMajorExecuteGate', (kind, fee, opts) =>
    (opts && opts.founderConfirmed) ? null
      : { needFounderConfirm: true, reason: '这件大事须你亲手拍板' });
  const before3 = snap(g3);
  const rg = J(g3, `orgDynCreateDept({ name: '团餐事业部', centerId: 'ops', headcount: 5 })`);
  expect(rg.ok).toBe(false);
  expect(rg.reason).toBe('gate');
  expect(rg.needFounderConfirm).toBe(true);
  expect(snap(g3)).toEqual(before3);
  expect(J(g3, `orgDynCreateDept({ name: '团餐事业部', centerId: 'ops', headcount: 5, founderConfirmed: true })`).ok).toBe(true);
  expect(cash(g3)).toBe(500000 - 30000);
});

test('合并两摊：下属职能并进自建部门、自建并自建、选错拒绝', () => {
  const g = fresh();
  const before = snap(g);
  expect(J(g, `orgDynMergeUnits({ fromId: 'sub-dlv', intoId: 'sub-dlv' })`).reason).toBe('none');
  expect(J(g, `orgDynMergeUnits({ fromId: '不存在', intoId: 'sub-cs' })`).reason).toBe('none');
  expect(snap(g)).toEqual(before);
  expect(J(g, `orgDynCreateDept({ name: '团餐事业部', centerId: 'ops', headcount: 8 })`).ok).toBe(true);
  const deptId = view(g).depts[0].id;
  adv(g, 14);
  const r = J(g, `orgDynMergeUnits({ fromId: 'sub-dlv', intoId: '${deptId}' })`);
  expect(r.ok).toBe(true);
  expect(r.cost).toBe(12000);
  const v = view(g);
  expect(v.subs.map(u => u.name)).toEqual(['客户服务', '质量安全']); // 配送管理撤摊
  expect(v.depts[0].mergedFrom).toEqual(['配送管理']);
  expect(v.merges).toBe(1); // 只算一摊，不双计
  adv(g, 30); // 磨合过了：自建一个加并掉一摊
  expect(ev(g, 'orgDynDelta()')).toBe(0.0035); // 0.0015 + 0.002
  // 再设一个自建部门并进团餐事业部，编制并拢
  expect(J(g, `orgDynCreateDept({ name: '夜宵事业部', centerId: 'mkt', headcount: 4 })`).ok).toBe(true);
  const dept2 = view(g).depts.find(d => d.name === '夜宵事业部');
  adv(g, 14);
  expect(J(g, `orgDynMergeUnits({ fromId: '${dept2.id}', intoId: '${deptId}' })`).ok).toBe(true);
  const v2 = view(g);
  expect(v2.depts.length).toBe(1);
  expect(v2.depts[0].headcount).toBe(12); // 8 + 4
  expect(v2.depts[0].mergedFrom).toEqual(['配送管理', '夜宵事业部']);
  expect(v2.merges).toBe(2);
});

test('区域事业部：有店大区成立得好处、没店先挂牌空转、撤销与重复拒绝', () => {
  const g = fresh();
  const regions = view(g).regions;
  const withStores = regions.find(r => r.storeCount > 0);
  const noStores = regions.find(r => r.storeCount === 0);
  expect(withStores).toBeTruthy();
  expect(noStores).toBeTruthy();
  // 没成立就撤销、乱选大区：拒绝零副作用
  const before = snap(g);
  expect(J(g, `orgDynRegionBu({ regionId: '${withStores.id}', action: 'dissolve' })`).reason).toBe('state');
  expect(J(g, `orgDynRegionBu({ regionId: '华东以东', action: 'establish' })`).reason).toBe('none');
  expect(snap(g)).toEqual(before);
  // 有店大区成立：真扣钱，磨合后办事约快
  const r = J(g, `orgDynRegionBu({ regionId: '${withStores.id}', action: 'establish' })`);
  expect(r.ok).toBe(true);
  expect(r.cost).toBe(30000);
  expect(cash(g)).toBe(500000 - 30000);
  expect(view(g).regions.find(x => x.id === withStores.id).established).toBe(true);
  adv(g, 14);
  // 重复成立被拦
  expect(J(g, `orgDynRegionBu({ regionId: '${withStores.id}', action: 'establish' })`).reason).toBe('state');
  adv(g, 16); // 磨合过了
  expect(ev(g, 'orgDynDelta()')).toBe(0.0015);
  // 没店大区先挂牌：班子空转，磨合后仍拖一点
  expect(J(g, `orgDynRegionBu({ regionId: '${noStores.id}', action: 'establish' })`).ok).toBe(true);
  const idle = view(g).regions.find(x => x.id === noStores.id);
  expect(idle.idle).toBe(true);
  expect(idle.note).toContain('空转');
  adv(g, 30);
  expect(ev(g, 'orgDynDelta()')).toBe(0.0005); // 0.0015 - 0.001
  // 撤销空转的事业部：真扣钱，拖累去掉
  const rd = J(g, `orgDynRegionBu({ regionId: '${noStores.id}', action: 'dissolve' })`);
  expect(rd.ok).toBe(true);
  expect(rd.cost).toBe(10000);
  adv(g, 30);
  expect(ev(g, 'orgDynDelta()')).toBe(0.0015);
  expect(view(g).establishedRegions).toBe(1);
});

test('调整汇报关系：改挂记账、改回原中心、原地改挂拒绝', () => {
  const g = fresh();
  const before = snap(g);
  expect(J(g, `orgDynReportTo({ unitId: 'sub-qa', centerId: 'law' })`).reason).toBe('state');
  expect(J(g, `orgDynReportTo({ unitId: '不存在', centerId: 'ops' })`).reason).toBe('none');
  expect(J(g, `orgDynReportTo({ unitId: 'sub-qa', centerId: '不存在' })`).reason).toBe('none');
  expect(snap(g)).toEqual(before);
  const r = J(g, `orgDynReportTo({ unitId: 'sub-qa', centerId: 'ops' })`);
  expect(r.ok).toBe(true);
  expect(r.cost).toBe(6000);
  const qa = view(g).subs.find(u => u.id === 'sub-qa');
  expect(qa.centerName).toBe('运营管理中心');
  expect(qa.moved).toBe(true);
  expect(view(g).movedReports).toBe(1);
  adv(g, 30); // 磨合过了，汇报理顺添一点
  expect(ev(g, 'orgDynDelta()')).toBe(0.0005);
  // 改回原中心：不再算改挂
  expect(J(g, `orgDynReportTo({ unitId: 'sub-qa', centerId: 'law' })`).ok).toBe(true);
  expect(view(g).movedReports).toBe(0);
  adv(g, 30);
  expect(ev(g, 'orgDynDelta()')).toBe(0);
});

test('合并封顶：调整这一截与既有那几截合并压在正负百分之五，差额不双计', () => {
  const g = fresh();
  expect(J(g, `orgDynCreateDept({ name: '团餐事业部', centerId: 'ops', headcount: 5 })`).ok).toBe(true);
  adv(g, 30); // 磨合过了，调整这一截为正
  // 既有那几截已顶到上限：不再往上叠
  ev(g, `orgPageSpeedFactor = () => 1.05;`);
  expect(ev(g, `orgDynSpeedFactor('ops')`)).toBe(1.05);
  expect(ev(g, `orgDynSpeedClaim('ops')`)).toBe(0);
  // 既有那几截在下限：调整这一截照常乘进去
  ev(g, `orgPageSpeedFactor = () => 0.95;`);
  expect(ev(g, `orgDynSpeedFactor('ops')`)).toBe(0.9514); // 0.95 * 1.0015
  expect(ev(g, `orgDynSpeedClaim('ops')`)).toBe(0.0014);
  // 真账合并：盘点加调整，两截都算、只算一遍
  const g2 = fresh();
  expect(J(g2, 'orgPageAudit()').ok).toBe(true); // 盘点约快百分之零点六
  expect(J(g2, `orgDynCreateDept({ name: '团餐事业部', centerId: 'ops', headcount: 5 })`).ok).toBe(true);
  adv(g2, 30); // 盘点还管着，磨合过了
  const base = ev(g2, `orgPageSpeedFactor('ops')`);
  expect(base).toBe(1.006);
  expect(ev(g2, `orgDynSpeedFactor('ops')`))
    .toBe(Math.round(base * 1.0015 * 10000) / 10000);
  expect(ev(g2, `orgDynSpeedClaim('ops')`))
    .toBe(Math.round((ev(g2, `orgDynSpeedFactor('ops')`) - base) * 10000) / 10000);
});

test('坏档清洗与读档强制覆盖：天文数收回界内、旧档删残留、防串档', () => {
  const g = fresh();
  expect(J(g, `orgDynCreateDept({ name: '团餐事业部', centerId: 'ops', headcount: 5 })`).ok).toBe(true);
  ev(g, `orgDynRestore(JSON.parse('{"v":9,"__proto__":{"x":1},"lastActionDay":99999,' +
    '"settleUntilDay":999999,"nextSeq":1e12,' +
    '"depts":[{"id":"dept-1","name":"<团餐部>","centerId":"ops","headcount":1e9,' +
    '"createdDay":99999,"mergedFrom":["配送管理",123]},' +
    '{"id":"乱编号","name":"坏部门","centerId":"ops","headcount":3},' +
    '{"id":"dept-2","name":"坏挂靠部","centerId":"不存在","headcount":3}],' +
    '"mergedAway":{"sub-dlv":"dept-1","__proto__":"dept-1","乱键":"dept-1"},' +
    '"regions":{"south":{"established":1,"day":99999},"华东以东":{"established":1}},' +
    '"reports":{"sub-qa":"ops","乱键":"ops","sub-cs":"不存在"},' +
    '"stats":{"actions":1e9,"spentTotal":1e12},"log":"x","陌生字段":1}'));`);
  const st = J(g, 'GAME.state.cross.orgdyn339');
  const today = ev(g, 'GAME.state.time.day');
  expect(st.v).toBe(1);
  expect(st.lastActionDay).toBeLessThanOrEqual(today);
  expect(st.settleUntilDay).toBeLessThanOrEqual(today + 29);
  expect(st.depts.length).toBe(1); // 坏编号与坏挂靠的部门丢掉
  expect(st.depts[0].name).toBe('团餐部'); // 尖角去掉
  expect(st.depts[0].headcount).toBeLessThanOrEqual(60);
  expect(st.depts[0].mergedFrom).toEqual(['配送管理']);
  expect(Object.keys(st.mergedAway)).toEqual(['sub-dlv']);
  expect(Object.keys(st.regions)).toEqual(['south']);
  expect(st.reports).toEqual({ 'sub-qa': 'ops' });
  expect(st.stats.actions).toBeLessThanOrEqual(100000);
  expect(st.log).toEqual([]);
  expect(st['陌生字段']).toBeUndefined();
  expect(ev(g, '({}).x')).toBeUndefined(); // 原型没被污染
  expect(Math.abs(ev(g, 'orgDynDelta()'))).toBeLessThanOrEqual(0.01); // 坏档刷不出好处
  const html = ev(g, 'orgDynCardHTML()');
  expect(html).not.toContain('<团餐部>');
  // 旧档没有这一格：残留删掉，回到没动过
  ev(g, 'orgDynRestore(undefined);');
  expect(ev(g, 'GAME.state.cross.orgdyn339')).toBeUndefined();
  expect(ev(g, 'orgDynDelta()')).toBe(0);
  expect(view(g).engaged).toBe(false);
  ev(g, 'orgDynRestore("坏档");');
  expect(ev(g, 'GAME.state.cross.orgdyn339')).toBeUndefined();
  expect(ev(g, 'orgDynRestore()')).toBeNull();
  // 正常存档读回：部门与事业部都在
  const g2 = fresh();
  J(g2, `orgDynCreateDept({ name: '团餐事业部', centerId: 'ops', headcount: 5 })`);
  const saved = J(g2, 'GAME.state.cross.orgdyn339');
  ev(g, `orgDynRestore(${JSON.stringify(saved)});`);
  expect(view(g).depts[0].name).toBe('团餐事业部');
  expect(view(g).engaged).toBe(true);
});
