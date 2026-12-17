/* twin v3.28 系统组 · 集团组织中心归位（org-align-ops.js）：
 * 现有 14 大中心归位到总裁办公室与各中心共十二个单元，
 * 质量/客服/配送降为下属职能，战略数据三摊分挂，产品
 * 研发独立、行政新设（负责人编制预算暂缺不编）；账不
 * 搬家只读原账，计入 + 分挂 = 原总账不丢不双计；股东会
 * 持股读真账、读不到明说暂缺；董事长管治理、CEO 管
 * 经营分工摆清；只看不落键，点选才记，Restore 清洗。 */
import { test, expect } from 'vitest';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createGame, ev } from './harness.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const load = (g, f) => runInContext(fs.readFileSync(path.join(SB, f), 'utf8'), g, { filename: f });
function J(g, code) { return JSON.parse(ev(g, `JSON.stringify(${code})`)); }
function fresh() {
  const g = createGame();
  load(g, 'org-align-ops.js');
  return g;
}

test('映射完整不丢中心：14 个现有中心个个有归处，计入加分挂等于原总账', () => {
  const g = fresh();
  const m = J(g, 'orgAlignMapping()');
  expect(m.centers.length).toBe(12); // 总裁办公室 + 各中心共十二个单元
  expect(m.centers[0].name).toBe('总裁办公室');
  expect(m.deptCount).toBe(14);
  const deptIds = J(g, 'DEPTS.map(d => d.id)');
  const placed = m.legacy.map(x => x.deptId).concat(m.sharedOnly.map(x => x.deptId));
  expect(placed.slice().sort()).toEqual(deptIds.slice().sort()); // 不丢、也不重复摆
  expect(new Set(placed).size).toBe(14);
  // 账不搬家不双计：计入的编制预算 + 分挂的 = 现有中心原总账
  expect(m.countedHc + m.sharedHc).toBe(m.totalHc);
  expect(m.countedBudgetWan + m.sharedBudgetWan).toBe(m.totalBudgetWan);
  const byId = Object.fromEntries(m.centers.map(c => [c.id, c]));
  const legacyOf = id => m.legacy.find(x => x.deptId === id);
  expect(legacyOf('ceo')).toMatchObject({ centerId: 'president', role: 'primary' });
  expect(legacyOf('exp')).toMatchObject({ centerId: 'invest', role: 'primary' }); // 拓展建设→投资发展
  expect(legacyOf('dlv')).toMatchObject({ centerId: 'scm', role: 'sub' }); // 配送降为供应链下属职能
  expect(legacyOf('cs')).toMatchObject({ centerId: 'mkt', role: 'sub' }); // 客服降为市场营销下属职能
  expect(legacyOf('qa')).toMatchObject({ centerId: 'law', role: 'sub' }); // 质量降为法务风控下属职能
  expect(m.sharedOnly.map(x => x.deptId)).toEqual(['str']); // 战略数据分挂三处不计入
  expect(byId.president.shared.map(s => s.fn)).toContain('目标追踪');
  expect(byId.it.shared.map(s => s.fn)).toContain('数据平台');
  expect(byId.invest.shared.map(s => s.fn)).toContain('并购与新城市评估');
  expect(byId.aud.directToBoard).toBe(true); // 审计监察直报董事会
  // 负责人/编制/预算读原账：供应链含配送一并摆，数字对得上原中心
  const scm = J(g, "DEPTS.find(d => d.id === 'scm')"), dlv = J(g, "DEPTS.find(d => d.id === 'dlv')");
  expect(byId.scm.lead).toBe(scm.lead);
  expect(byId.scm.hc).toBe(scm.hc + dlv.hc);
  expect(byId.scm.budgetWan).toBe(scm.budget + dlv.budget);
  // 产品研发独立、行政新设：尚无独立账，明说暂缺不编人编数
  expect(byId.rnd.lead).toBeNull();
  expect(byId.rnd.hc).toBeNull();
  expect(byId.rnd.budgetWan).toBeNull();
  expect(byId.rnd.staffNote).toContain('暂缺');
  expect(byId.adm.lead).toBeNull();
  expect(byId.adm.hc).toBeNull();
  expect(byId.adm.staffNote).toContain('暂缺');
});

test('新设部门不丢：拆分出来的部门暂挂总裁办公室，编制照样计入总账', () => {
  const g = fresh();
  ev(g, "DEPTS.push({ id: 'newdept328', name: '新设部门', lead: '某人 · 总监', hc: 5, budget: 30, used: 10, eff: 90 });");
  const m = J(g, 'orgAlignMapping()');
  const placed = m.legacy.map(x => x.deptId).concat(m.sharedOnly.map(x => x.deptId));
  expect(placed).toContain('newdept328');
  expect(m.legacy.find(x => x.deptId === 'newdept328')).toMatchObject({ centerId: 'president', role: 'sub' });
  expect(m.countedHc + m.sharedHc).toBe(m.totalHc);
  expect(m.countedBudgetWan + m.sharedBudgetWan).toBe(m.totalBudgetWan);
  ev(g, 'DEPTS.pop();');
  expect(J(g, 'orgAlignMapping()').deptCount).toBe(14);
});

test('股东会常设读数：持股读不到明说暂缺不编，读得到摆真账与董事会席位', () => {
  const g = fresh();
  const empty = J(g, 'orgAlignShareholders()');
  expect(empty.available).toBe(false); // 开局资本账还没建，持股暂缺
  expect(empty.holders).toEqual([]);
  expect(empty.totalPct).toBeNull();
  expect(empty.note).toContain('暂缺');
  expect(empty.duties).toEqual(['选举董事', '决定利润分配', '批准重大事项']);
  expect(empty.board.established).toBe(false);
  expect(empty.board.note).toContain('还没立起来');
  ev(g, `GAME.state.capital = { equityStruct: { founderPct: 62.5, investorPct: 20,
    platformPct: 10, optionPoolPct: 7.5, familyPct: 0, founderName: '坏' } };
    GAME.state.governance = { board: { seats: [
      { type: 'founder', name: '创始人' },
      { type: 'independent', name: '独立董事甲' },
      { type: 'investor', vacant: true } ],
      termEndDay: 400, nextMeetingDay: 230 } };`);
  const sh = J(g, 'orgAlignShareholders()');
  expect(sh.available).toBe(true);
  expect(sh.holders).toEqual([
    { key: 'founder', label: '创始人', pct: 62.5 },
    { key: 'platform', label: '员工持股平台', pct: 10 },
    { key: 'investor', label: '早期投资人', pct: 20 },
    { key: 'optionPool', label: '期权池', pct: 7.5 },
  ]);
  expect(sh.totalPct).toBe(100);
  expect(sh.board.established).toBe(true);
  expect(sh.board.seats.map(s => s.label)).toEqual(['创始人', '独立董事', '投资人代表']);
  expect(sh.board.seats[2].vacant).toBe(true);
  expect(sh.board.termEndTxt).toMatch(/^\d{4}年\d{1,2}月\d{1,2}日$/);
  expect(sh.board.nextMeetingTxt).toMatch(/^\d{4}年\d{1,2}月\d{1,2}日$/);
  const html = ev(g, 'orgAlignCardHTML()');
  expect(html).toContain('创始人 62.5%');
  expect(html).toContain('席位空着');
  expect(html).toContain('到期开股东会改选');
});

test('董事长与 CEO 分工：治理与经营摆清，大事上董事会、日常 CEO 拍板', () => {
  const g = fresh();
  const r = J(g, 'orgAlignRoles()');
  expect(r.samePerson).toBe(true);
  expect(r.samePersonNote).toContain('董事长兼 CEO');
  expect(r.chairman.title).toContain('管治理');
  expect(r.ceo.title).toContain('管经营');
  expect(r.chairman.duties.join('')).toContain('高管任免');
  expect(r.ceo.duties.join('')).toContain('预算内日常经营自己拍板');
  expect(r.boundaryNote).toContain('上董事会');
  expect(r.boundaryNote).toContain('CEO 拍板');
  // 治理那边的账在场时，大事金额线读真数摆出来
  load(g, 'governance.js');
  const r2 = J(g, 'orgAlignRoles()');
  expect(r2.boundaryNote).toMatch(/投资满 ¥[\d,]+ 的大事先上董事会/);
});

test('只看不落键：快照与卡片不落键不动钱，点选才记，点错零副作用', () => {
  const g = fresh();
  const cash0 = ev(g, 'GAME.state.money.cash');
  const v = J(g, 'orgAlignSnapshot()');
  expect(v.engaged).toBe(false);
  expect(v.selectedCenterId).toBe('president');
  expect(J(g, 'orgAlignKpis()').length).toBe(4);
  const html = ev(g, 'orgAlignCardHTML()');
  expect(html).toContain('集团组织');
  expect(ev(g, 'GAME.state.cross.orgalign328')).toBeUndefined(); // 只看不落键
  expect(ev(g, 'GAME.state.money.cash')).toBe(cash0);
  expect(J(g, "orgAlignSelect('不存在的中心')").ok).toBe(false);
  expect(ev(g, 'GAME.state.cross.orgalign328')).toBeUndefined(); // 点错零副作用
  expect(J(g, "orgAlignSelect('scm')")).toEqual({ ok: true, selectedCenterId: 'scm' });
  expect(J(g, 'GAME.state.cross.orgalign328').selectedCenterId).toBe('scm');
  const html2 = ev(g, 'orgAlignCardHTML()');
  expect(html2).toContain('供应链管理中心 · 下属职能');
  expect(html2).toContain('配送管理中心');
  expect(ev(g, 'GAME.state.money.cash')).toBe(cash0); // 点选不花钱
});

test('Restore 清洗：旧档删残留，坏值洗成没点选过，原型键不污染', () => {
  const g = fresh();
  J(g, "orgAlignSelect('mkt')");
  ev(g, 'orgAlignRestore(undefined)'); // 旧档没有这一格
  expect(ev(g, 'GAME.state.cross.orgalign328')).toBeUndefined();
  expect(J(g, 'orgAlignSnapshot()').selectedCenterId).toBe('president');
  ev(g, `orgAlignRestore(JSON.parse('{"v":9,"selectedCenterId":"__proto__",' +
    '"updatedDay":1e9,"__proto__":{"polluted":1},"junk":[1,2]}'));`);
  const cleaned = J(g, 'GAME.state.cross.orgalign328');
  expect(cleaned).toEqual({ v: 1, selectedCenterId: null, updatedDay: 100000 }); // v3.29：天文日子收回界内
  expect(ev(g, '({}).polluted')).toBeUndefined();
  expect(J(g, 'orgAlignSnapshot()').selectedCenterId).toBe('president');
  ev(g, "orgAlignRestore({ v: 1, selectedCenterId: 'law', updatedDay: 214.9 });");
  expect(J(g, 'GAME.state.cross.orgalign328')).toEqual({ v: 1, selectedCenterId: 'law', updatedDay: 214 });
  expect(ev(g, 'orgAlignCardHTML()')).toContain('法务与风控中心 · 下属职能');
  ev(g, "orgAlignRestore('坏档');");
  expect(ev(g, 'GAME.state.cross.orgalign328')).toBeUndefined();
});

test('区域与门店：六大区摆清，有店报城市家数，无店明说未开拓不硬分', () => {
  const g = fresh();
  const rg = J(g, 'orgAlignRegions()');
  expect(rg.regions.map(r => r.name)).toEqual(['华南', '华东', '华北', '华中', '西南', '西北']);
  const byName = Object.fromEntries(rg.regions.map(r => [r.name, r]));
  expect(byName['华南'].opened).toBe(true);
  expect(byName['华南'].cities.join('')).toContain('广州');
  expect(byName['华中'].opened).toBe(false);
  expect(byName['西北'].opened).toBe(false);
  expect(rg.storeTotal).toBe(ev(g, 'GAME.state.stores.total'));
  expect(rg.note).toContain('暂缺'); // 对不上城市的门店不硬分到各区
});

test('文案只写游戏世界的事：层级线摆清，无实现说法与裸天数', () => {
  const g = fresh();
  const html = ev(g, 'orgAlignCardHTML()') + ev(g, "orgAlignCardHTML('rnd')") +
    ev(g, "orgAlignCardHTML('adm')") + ev(g, "orgAlignCardHTML('aud')");
  for (const bad of ['引擎', '模型', '状态机', 'LLM', '模拟', '中台', '工作台皮肤',
    '模型口径', '系数', '传导', 'AI', '映射', '口径', '懒种子', '落键']) {
    expect(html).not.toContain(bad);
  }
  expect(html).not.toMatch(/第\s*\d+\s*天/);
  for (const label of ['股东会', '董事会', '董事长 · 管治理', 'CEO · 管经营',
    '总裁办公室与各中心', '区域事业部', '门店', '未开拓', '直报董事会',
    '产品研发中心', '行政管理中心', '负责人暂缺', '持股账暂缺',
    '董事会还没立起来', '下属职能']) {
    expect(html).toContain(label);
  }
  // 点中心看下属职能：按钮带中心标识，挂载能摆上图
  expect(html).toContain('data-oa-center="scm"');
  ev(g, `var _oaEl = { firstChild: null, child: null,
    insertBefore: function (c) { this.child = c; } };
    orgAlignMount(_oaEl);`);
  expect(ev(g, '!!_oaEl.child')).toBe(true);
});
