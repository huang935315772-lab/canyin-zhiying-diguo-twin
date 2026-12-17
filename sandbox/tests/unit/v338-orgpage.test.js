/* twin v3.38 A组 · 集团组织管理页（org-page-ops.js）：总部
 * 总览一张卡十板块页签（架构/名册/高管团队/部门/区域/
 * 人事审批/绩效/组织成本/企业决策/组织分析），全部只读
 * 现有账（中心归位十二单元、高管、六大区、编制成本、
 * 名册与审批真实数据），读不到明说暂缺不编人、不另记
 * 账不双计、只看不落键；组织分析给管理跨度/层级/人效
 * 折算读数；老板发起组织盘点真扣钱、九十天冷却、拒绝
 * 零副作用，后果只经部门办事速度一处与高管/区域/编制
 * 那几截合并封顶正负百分之五（差额认领二选一），没盘
 * 过恒零、开局恒一；orgpage338 懒种子、读档强制覆盖
 * 防串档、坏数据清洗。 */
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
const TABS = ['架构', '名册', '高管团队', '部门', '区域', '人事审批', '绩效', '组织成本', '企业决策', '组织分析'];
function fresh(cashAmt = 500000, seed = true) {
  const g = createGame(); // harness 已加载 store→hq→wb→talent→expand→appr→cross→proj→life
  load(g, 'org-align-ops.js');  // 十二单元归位
  load(g, 'org-exec-ops.js');   // 高管那一截
  load(g, 'org-region-ops.js'); // 区域那一截
  load(g, 'org-staff-ops.js');  // 编制那一截（合并口径照它）
  load(g, 'org-page-ops.js');
  ev(g, `GAME.state.money.cash = ${cashAmt};`);
  if (seed) ev(g, 'seedTalent(); seedAppr();'); // 名册与审批已摆出来
  return g;
}
function adv(g, n) { ev(g, `gDay += ${n}; GAME.state.time.day = gDay;`); }
const snap = g => J(g, `({ cash: GAME.state.money.cash,
  orgpage338: (GAME.state.cross && GAME.state.cross.orgpage338) || null,
  orgalign328: (GAME.state.cross && GAME.state.cross.orgalign328) || null,
  orgexec330: (GAME.state.cross && GAME.state.cross.orgexec330) || null,
  orgregion332: (GAME.state.cross && GAME.state.cross.orgregion332) || null,
  orgstaff335: (GAME.state.cross && GAME.state.cross.orgstaff335) || null })`);
const view = g => J(g, 'orgPageView()');

test('开局零变化只看不落键：十板块读数、办事恒一、一分不动', () => {
  const g = fresh(265700); // 开局现金原样
  const before = snap(g);
  const v = view(g);
  expect(v.engaged).toBe(false);
  expect(v.tabs.map(t => t.label)).toEqual(TABS);
  expect(Object.keys(v.sections)).toEqual(
    ['arch', 'roster', 'exec', 'dept', 'region', 'appr', 'perf', 'cost', 'decision', 'analysis']);
  expect(v.audit.canAudit).toBe(true);
  expect(v.audit.active).toBe(false);
  expect(v.stats).toEqual({ audits: 0, spentTotal: 0 });
  expect(ev(g, 'orgPageDelta()')).toBe(0); // 没盘过恒零
  expect(ev(g, `orgPageSpeedFactor('ops')`)).toBe(1); // 开局恒一
  expect(ev(g, `orgPageSpeedFactor('fin')`)).toBe(1);
  expect(ev(g, `orgPageSpeedClaim('ops')`)).toBe(0);
  expect(J(g, 'orgPageKpis()').length).toBe(4);
  const html = ev(g, 'orgPageCardHTML()');
  expect(html).toContain('集团组织管理');
  expect(snap(g)).toEqual(before); // 看卡读数不落任何键、不动钱
  expect(ev(g, 'GAME.state.cross.orgpage338')).toBeUndefined();
});

test('十板块渲染：页签与面板齐全、按钮够大、状态带字带形、文案只写游戏世界', () => {
  const g = fresh();
  const html = ev(g, 'orgPageCardHTML()');
  for (const label of TABS) {
    expect(html).toMatch(new RegExp('>(● )?' + label + '</button>')); // 页签，选中那个带●
    expect(html).toContain('aria-label="' + label + '"'); // 面板
  }
  expect(html).toContain('● 架构</button>'); // 选中页签带形带字
  expect((html.match(/role="tab"/g) || []).length).toBe(10);
  expect((html.match(/role="tabpanel"/g) || []).length).toBe(10);
  expect((html.match(/aria-selected="true"/g) || []).length).toBe(1);
  // 十个页签加盘点按钮，个个不小于四十四像素
  expect((html.match(/min-height:44px/g) || []).length).toBeGreaterThanOrEqual(11);
  expect(html).toContain('发起组织盘点 · 花 ¥15,000');
  // 状态带字带形，不只靠颜色
  expect(html).toContain('● '); // 在任/在
  expect(html).toContain('▲ '); // 待任命/待审批
  expect(html).toContain('待任命');
  // 日期年月日，不用裸天数
  expect(html).toMatch(/\d{4}年\d{1,2}月\d{1,2}日/);
  expect(html).not.toMatch(/第\s*\d+\s*天/);
  // 界面文案禁实现词
  for (const bad of ['模型', '系数', '引擎', '状态机', 'LLM', '口径', '工作台皮肤', '单一出口', '差额认领', '懒种子']) {
    expect(html).not.toContain(bad);
  }
  // 切页签只记在眼前：选中态跟着走，不落键
  expect(J(g, `orgPageSelectTab('analysis')`)).toEqual({ ok: true, tab: 'analysis' });
  const html2 = ev(g, 'orgPageCardHTML()');
  expect(html2).toContain('● 组织分析</button>');
  expect(html2).toContain('orgpage-panel-analysis">');
  expect(html2).toContain('orgpage-panel-arch" style="display:none"');
  expect(J(g, `orgPageSelectTab('乱写')`).ok).toBe(false);
  expect(ev(g, 'orgPageCardHTML()')).toContain('● 组织分析</button>'); // 点错不改
  expect(ev(g, 'GAME.state.cross.orgpage338')).toBeUndefined();
});

test('十板块只读真实账：十二单元、高管、六大区、名册、审批、成本对得上原账', () => {
  const g = fresh();
  const v = view(g);
  const s = v.sections;
  // 架构/部门：十二个单元，编制预算与归位账一致
  expect(s.arch.centers).toBe(12);
  expect(s.dept.centers.length).toBe(12);
  expect(s.dept.totalHc).toBe(ev(g, 'orgAlignView().totalHc'));
  expect(s.dept.totalBudgetWan).toBe(ev(g, 'orgAlignView().totalBudgetWan'));
  // 高管：十位在任、产品研发与行政管理待任命，不编人
  expect(s.exec.execs.length).toBe(12);
  expect(s.exec.seated).toBe(10);
  expect(s.exec.vacantNames).toEqual(['产品研发中心', '行政管理中心']);
  // 区域：六大区，门店分布与区域账一致
  expect(s.region.regions.length).toBe(6);
  expect(s.region.totals.storeTotal).toBe(ev(g, 'orgRegionView().totals.storeTotal'));
  // 名册：人数与真实名册在岗数一致
  const rosterN = ev(g, `EMP.filter(e => e.status === '在职' || e.status === '试用期').length`);
  expect(s.roster.available).toBe(true);
  expect(s.roster.rosterHeadcount).toBe(rosterN);
  expect(s.roster.byDept.reduce((n, c) => n + c.headcount, 0)).toBe(rosterN);
  expect(s.roster.sample.length).toBeGreaterThan(0);
  expect(s.roster.sample[0].name).toBe(ev(g, 'EMP[0].name'));
  // 人事审批：待批数与审批账一致，人事单单独数
  expect(s.appr.available).toBe(true);
  expect(s.appr.pending).toBe(ev(g, `APPR.filter(a => a.status === '待审批').length`));
  expect(s.appr.pendingHr).toBe(ev(g, `APPR.filter(a => a.status === '待审批' &&
    (['招聘申请', '薪资调整', '组织调整'].includes(a.type) || a.dept === '人力资源中心')).length`));
  expect(s.appr.pendingHr).toBeGreaterThan(0);
  // 绩效：平均分与名册本人那一行一致
  const perfAvg = ev(g, `Math.round(EMP.reduce((n, e) => n + e.perf, 0) / EMP.length * 10) / 10`);
  expect(s.perf.available).toBe(true);
  expect(s.perf.avg).toBe(perfAvg);
  expect(s.perf.high + s.perf.mid + s.perf.low).toBe(s.perf.counted);
  // 组织成本：与编制账同一总数，区域那截只单列不另加（不双计）
  const staff = J(g, 'orgStaffView()');
  expect(s.cost.staff.cost.total).toBe(staff.cost.total);
  expect(s.cost.regionCostTotal).toBe(ev(g, 'orgRegionView().totals.costTotal'));
  expect(s.cost.note).toContain('不再加进总数');
  // 企业决策：董事会没立就明说，待批重大事项对得上审批账
  expect(s.decision.boardEstablished).toBe(false);
  expect(s.decision.pendingMajor).toBe(ev(g, `APPR.filter(a => a.status === '待审批' &&
    (a.type === '重大投资' || a.type === '组织调整')).length`));
  // 反复读不落键、不动钱、不替别家账落键
  view(g); ev(g, 'orgPageCardHTML()');
  expect(snap(g).orgpage338).toBeNull();
  expect(snap(g).orgstaff335).toBeNull();
  expect(cash(g)).toBe(500000);
});

test('组织分析：管理跨度、层级、人效按眼下账面折算，营收读不到明说暂缺', () => {
  const g = fresh();
  const a = view(g).sections.analysis;
  const managers = ev(g, `EMP.filter(e => ['总监','副总监','办公室副主任','经理','主管'].includes(e.level)).length`);
  const rosterN = ev(g, 'EMP.length');
  expect(a.managers).toBe(managers);
  expect(a.span).toBe(Math.round((rosterN - managers) / managers * 10) / 10);
  expect(a.layersTotal).toBe(8);
  expect(a.layers.map(l => l.name)).toEqual(
    ['股东会', '董事会', '董事长与 CEO', '总裁办公室与各中心', '区域事业部', '城市经理', '督导', '店长与门店']);
  expect(a.layersPresent).toBe(a.layers.filter(l => l.present).length);
  expect(a.layers[1].present).toBe(false); // 董事会还没立，如实空着
  expect(a.stores).toBe(68);
  expect(a.effective).toBe(rosterN);
  expect(a.efficiency.hqPerStore).toBe(Math.round(rosterN / 68 * 10) / 10);
  expect(a.efficiency.costPerStore)
    .toBe(Math.round(ev(g, 'orgStaffView().cost.total') / 68));
  expect(a.efficiency.revenuePerHq).toBeNull(); // 本月营收账读不到，不编
  expect(ev(g, `orgPageCardHTML('analysis')`)).toContain('本月营收账暂缺');
  expect(a.vacantRatePct).toBe(16.7);
  // 营收账读得到时摊到人（只读折算，不进账）
  ev(g, `finMonthPL = () => ({ revC: 2030000000, days: 30 });`);
  const a2 = view(g).sections.analysis;
  expect(a2.efficiency.monthRevenue).toBe(20300000);
  expect(a2.efficiency.revenuePerHq).toBe(Math.round(20300000 / rosterN));
  expect(a2.efficiency.costSharePct)
    .toBe(Math.round(ev(g, 'orgStaffView().cost.total') / 20300000 * 1000) / 10);
  expect(ev(g, 'GAME.state.cross.orgpage338')).toBeUndefined();
});

test('读不到明说暂缺不编人：名册审批没摆出来时不替它们摆', () => {
  const g = fresh(500000, false); // 不 seedTalent、不 seedAppr
  const v = view(g);
  expect(v.sections.roster.available).toBe(false);
  expect(v.sections.roster.rosterMissing).toBe(true);
  expect(v.sections.roster.sample).toEqual([]);
  expect(v.sections.roster.note).toContain('暂缺');
  expect(v.sections.perf.available).toBe(false);
  expect(v.sections.perf.avg).toBeNull();
  expect(v.sections.appr.available).toBe(false);
  expect(v.sections.appr.pending).toBeNull();
  expect(v.sections.analysis.span).toBeNull();
  const html = ev(g, 'orgPageCardHTML()');
  expect(html).toContain('人事审批暂缺');
  expect(html).toContain('绩效暂缺');
  // 只看不替别家摆账：名册与审批仍没摆出来，自己也不落键
  expect(ev(g, 'EMP')).toBeNull();
  expect(ev(g, 'APPR')).toBeNull();
  expect(ev(g, 'GAME.state.cross.orgpage338')).toBeUndefined();
  expect(cash(g)).toBe(500000);
});

test('发起组织盘点：真扣钱、家底记进台账、六十天办事约快百分之零点六', () => {
  const g = fresh();
  const r = J(g, 'orgPageAudit()');
  expect(r.ok).toBe(true);
  expect(r.cost).toBe(15000);
  expect(cash(g)).toBe(500000 - 15000);
  expect(r.findings.vacantCenters).toEqual(['产品研发中心', '行政管理中心']);
  expect(r.findings.staffingStatus).toBe('冗余'); // 68 家店总部 203 人
  expect(r.findings.redundant).toBe(121);
  expect(r.findings.headcount).toBe(203);
  expect(r.findings.stores).toBe(68);
  expect(r.findings.pendingHr).toBe(view(g).sections.appr.pendingHr);
  expect(r.untilTxt).toMatch(/\d{4}年\d{1,2}月\d{1,2}日/);
  expect(ev(g, 'orgPageDelta()')).toBe(0.006);
  expect(ev(g, `orgPageSpeedFactor('ops')`)).toBe(1.006);
  expect(ev(g, `orgPageSpeedFactor('fin')`)).toBe(1.006); // 利索所有中心
  expect(ev(g, `orgPageSpeedClaim('ops')`)).toBe(0.006);
  const v = view(g);
  expect(v.engaged).toBe(true);
  expect(v.audit.active).toBe(true);
  expect(v.audit.canAudit).toBe(false);
  expect(v.audit.daysLeft).toBe(59);
  expect(v.stats).toEqual({ audits: 1, spentTotal: 15000 });
  expect(v.log[0].text).toContain('组织盘点');
  expect(v.log[0].text).toContain('产品研发中心');
  const html = ev(g, 'orgPageCardHTML()');
  expect(html).toContain('组织盘点管着');
  expect(html).toContain('上次盘清的家底');
  expect(html).toContain('disabled'); // 冷却中按钮禁用并写明日子
});

test('盘点冷却与拒绝零副作用：九十天内再盘、现金不够、家底读不到都不动钱不落键', () => {
  const g = fresh();
  expect(J(g, 'orgPageAudit()').ok).toBe(true);
  const after = snap(g);
  const r2 = J(g, 'orgPageAudit()');
  expect(r2.ok).toBe(false);
  expect(r2.reason).toBe('cooldown');
  expect(r2.msg).toContain('钱一分没动');
  expect(r2.msg).toMatch(/\d{4}年\d{1,2}月\d{1,2}日/);
  expect(snap(g)).toEqual(after);
  adv(g, 89); // 还差一天
  expect(J(g, 'orgPageAudit()').reason).toBe('cooldown');
  expect(cash(g)).toBe(500000 - 15000);
  // 现金不够
  const g2 = fresh(10000);
  const before2 = snap(g2);
  const rc = J(g2, 'orgPageAudit()');
  expect(rc.ok).toBe(false);
  expect(rc.reason).toBe('cash');
  expect(snap(g2)).toEqual(before2);
  expect(ev(g2, 'GAME.state.cross.orgpage338')).toBeUndefined();
  // 家底读不到（负责人与总部人数都读不到）
  const g3 = fresh();
  ev(g3, `orgExecView = () => ({ execs: [] });
    orgStaffView = () => ({ effective: null, stores: null, status: '暂缺', cost: null, centers: [] });`);
  const ru = J(g3, 'orgPageAudit()');
  expect(ru.ok).toBe(false);
  expect(ru.reason).toBe('unknown');
  expect(cash(g3)).toBe(500000);
  expect(ev(g3, 'GAME.state.cross.orgpage338')).toBeUndefined();
});

test('大额门：被拦一分不动，老板亲手确认后才办', () => {
  const g = fresh();
  put(g, 'governanceMajorExecuteGate', (kind, fee, opts) =>
    (opts && opts.founderConfirmed) ? null
      : { needFounderConfirm: true, reason: '这件大事须你亲手拍板' });
  const before = snap(g);
  const r = J(g, 'orgPageAudit()');
  expect(r.ok).toBe(false);
  expect(r.reason).toBe('gate');
  expect(r.needFounderConfirm).toBe(true);
  expect(snap(g)).toEqual(before);
  const r2 = J(g, 'orgPageAudit({ founderConfirmed: true })');
  expect(r2.ok).toBe(true);
  expect(cash(g)).toBe(500000 - 15000);
});

test('合并封顶：盘点这一截与既有那几截合并压在正负百分之五，差额认领不双计', () => {
  const g = fresh();
  // 既有那几截已顶到上限：盘点不再往上叠
  ev(g, `orgStaffSpeedFactor = () => 1.05;`);
  expect(ev(g, `orgPageSpeedFactor('ops')`)).toBe(1.05); // 没盘过等于既有那截
  expect(ev(g, `orgPageSpeedClaim('ops')`)).toBe(0);
  expect(J(g, 'orgPageAudit()').ok).toBe(true);
  expect(ev(g, `orgPageSpeedFactor('ops')`)).toBe(1.05); // 合并封顶
  expect(ev(g, `orgPageSpeedClaim('ops')`)).toBe(0); // 差额为零，不双计
  // 既有那几截在下限：盘点这一截照常乘进去，差额即合并后减既有
  ev(g, `orgStaffSpeedFactor = () => 0.95;`);
  expect(ev(g, `orgPageSpeedFactor('ops')`)).toBe(0.9557);
  expect(ev(g, `orgPageSpeedClaim('ops')`)).toBe(0.0057);
  // 真账合并：既有那截读编制账，盘点后等于既有乘一点零零六封顶
  const g2 = fresh();
  ev(g2, `orgExecTrain('ops');`); // 高管那截先动起来（真扣钱真培训）
  adv(g2, 7);
  const base = ev(g2, `orgStaffSpeedFactor('ops')`);
  expect(base).toBeGreaterThan(1);
  expect(ev(g2, `orgPageSpeedFactor('ops')`)).toBe(base); // 没盘过恒等于既有
  expect(J(g2, 'orgPageAudit()').ok).toBe(true);
  const merged = Math.min(1.05, Math.round(base * 1.006 * 10000) / 10000);
  expect(ev(g2, `orgPageSpeedFactor('ops')`)).toBe(merged);
  expect(ev(g2, `orgPageSpeedClaim('ops')`))
    .toBe(Math.round((merged - base) * 10000) / 10000);
});

test('盘点到期：六十天后回到如常，日界提醒一次，九十天后可再盘', () => {
  const g = fresh();
  expect(J(g, 'orgPageTick()')).toEqual({ ended: 0 }); // 没盘过不落键
  expect(ev(g, 'GAME.state.cross.orgpage338')).toBeUndefined();
  expect(J(g, 'orgPageAudit()').ok).toBe(true);
  adv(g, 59); // 管到最后一天
  expect(ev(g, 'orgPageDelta()')).toBe(0.006);
  expect(J(g, 'orgPageTick()')).toEqual({ ended: 0 });
  adv(g, 1); // 到期
  expect(ev(g, 'orgPageDelta()')).toBe(0);
  expect(ev(g, `orgPageSpeedFactor('ops')`)).toBe(1);
  expect(J(g, 'orgPageTick()')).toEqual({ ended: 1 });
  expect(J(g, 'orgPageTick()')).toEqual({ ended: 0 }); // 重复日界不重复记
  expect(view(g).log[0].text).toContain('到期');
  adv(g, 30); // 满九十天
  const r = J(g, 'orgPageAudit()');
  expect(r.ok).toBe(true);
  expect(cash(g)).toBe(500000 - 30000);
  expect(view(g).stats.audits).toBe(2);
});

test('坏档清洗与读档强制覆盖：天文数收回界内、旧档删残留、防串档', () => {
  const g = fresh();
  expect(J(g, 'orgPageAudit()').ok).toBe(true);
  // 坏档：原型键、未来日子、超长台账、天文统计
  ev(g, `orgPageRestore(JSON.parse('{"v":9,"__proto__":{"x":1},"lastAuditDay":99999,' +
    '"audit":{"startDay":99999,"untilDay":999999,"cost":1e12,"notified":"yes",' +
    '"findings":{"vacantCenters":["产品研发中心",123,"' + '长'.repeat(50) + '"],' +
    '"tightRegions":"华南","staffingStatus":"吃紧","gap":1e9,"redundant":-5,' +
    '"pendingHr":1e9,"headcount":-1,"stores":1e9}},' +
    '"stats":{"audits":1e9,"spentTotal":1e12},"log":"x","陌生字段":1}'));`);
  const st = J(g, 'GAME.state.cross.orgpage338');
  const today = ev(g, 'GAME.state.time.day');
  expect(st.v).toBe(1);
  expect(st.lastAuditDay).toBeLessThanOrEqual(today);
  expect(st.audit.startDay).toBeLessThanOrEqual(today);
  expect(st.audit.untilDay - st.audit.startDay).toBeLessThanOrEqual(59);
  expect(st.audit.untilDay).toBeLessThanOrEqual(today + 59);
  expect(st.audit.cost).toBeLessThanOrEqual(1000000);
  expect(st.audit.findings.vacantCenters.length).toBe(2);
  expect(st.audit.findings.vacantCenters[1].length).toBe(20);
  expect(st.audit.findings.tightRegions).toEqual([]);
  expect(st.audit.findings.gap).toBeLessThanOrEqual(100000);
  expect(st.audit.findings.redundant).toBe(0);
  expect(st.stats.audits).toBeLessThanOrEqual(100000);
  expect(st.log).toEqual([]);
  expect(st['陌生字段']).toBeUndefined();
  expect(ev(g, '({}).x')).toBeUndefined(); // 原型没被污染
  expect(ev(g, 'orgPageDelta()')).toBeLessThanOrEqual(0.006); // 坏档刷不出好处
  // 旧档没有这一格：残留删掉，回到没盘过
  ev(g, 'orgPageRestore(undefined);');
  expect(ev(g, 'GAME.state.cross.orgpage338')).toBeUndefined();
  expect(ev(g, 'orgPageDelta()')).toBe(0);
  expect(view(g).engaged).toBe(false);
  // 坏类型同样删残留；无参只看不改
  ev(g, 'orgPageRestore("坏档");');
  expect(ev(g, 'GAME.state.cross.orgpage338')).toBeUndefined();
  expect(ev(g, 'orgPageRestore()')).toBeNull();
  // 正常存档读回：盘点状态与家底都在，页签回到架构防串档
  const g2 = fresh();
  J(g2, 'orgPageAudit()');
  const saved = J(g2, 'GAME.state.cross.orgpage338');
  ev(g, `orgPageSelectTab('perf'); orgPageRestore(${JSON.stringify(saved)});`);
  expect(view(g).audit.active).toBe(true);
  expect(view(g).audit.findings.vacantCenters).toEqual(['产品研发中心', '行政管理中心']);
  expect(ev(g, 'orgPageCardHTML()')).toContain('● 架构</button>');
});
