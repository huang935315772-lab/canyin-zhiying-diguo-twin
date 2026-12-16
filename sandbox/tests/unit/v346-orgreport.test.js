/* twin v3.46 · 汇报协作与跨中心晨会（org-report-ops.js）：
 * 十二单元周报/月报谁牵头、按什么节奏、下一期哪天交
 * 与上报及时率只读现账派生（高管账、闭环补岗、各中
 * 心原账、督办账），账缺明说暂缺不编；老板亲手定汇
 * 报节奏档（三档）或召集跨中心晨会真扣钱，各管三十
 * 天、各有三十天间隔，拒绝零副作用不落键；后果只经
 * 部门办事速度一处与协调梯队/钱账/闭环/调整/盘点/
 * 编制/区域/高管那几截合并封顶正负百分之五（差额认
 * 领二选一），自身截封顶正负百分之零点六，没办过恒
 * 零恒等于既有截、开局恒一；orgreport346 懒种子、
 * 读档强制覆盖防串档、坏数据清洗。 */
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
  load(g, 'org-align-ops.js');   // 十二单元归位
  load(g, 'org-exec-ops.js');    // 谁牵头读它
  load(g, 'org-region-ops.js');  // 区域那一截
  load(g, 'org-staff-ops.js');   // 编制那一截
  load(g, 'org-page-ops.js');    // 盘点那一截
  load(g, 'org-dynamic-ops.js'); // 架构调整那一截
  load(g, 'org-loop-ops.js');    // 组织闭环那一截（补岗也读它）
  load(g, 'fin-ledger-ops.js');  // 集团钱账那一截
  load(g, 'org-people-ops.js');  // 协调与人才梯队那一截（链首）
  load(g, 'org-report-ops.js');
  ev(g, `GAME.state.money.cash = ${cashAmt};`);
  ev(g, 'seedTalent(); seedAppr(); seedCross();');
  return g;
}
function adv(g, n) { ev(g, `gDay += ${n}; GAME.state.time.day = gDay;`); }
const snap = g => J(g, `({ cash: GAME.state.money.cash,
  orgreport346: (GAME.state.cross && GAME.state.cross.orgreport346) || null })`);
const view = g => J(g, 'orgReportView()');

test('开局零变化只看不落键：十二单元牵头与及时率摆清、办事恒一、一分不动', () => {
  const g = fresh(265700); // 开局现金原样
  const before = snap(g);
  const v = view(g);
  expect(v.engaged).toBe(false);
  expect(v.dateTxt).toBe('2026年12月3日');
  expect(v.units.length).toBe(12);
  expect(v.leadReady.ready).toBe(10);
  expect(v.leadReady.total).toBe(12);
  expect(v.leadReady.vacantNames).toEqual(['产品研发中心', '行政管理中心']);
  const rnd = v.units.find(u => u.id === 'rnd');
  expect(rnd.vacant).toBe(true);
  expect(rnd.band.label).toBe('■ 红·没人牵头');
  expect(rnd.note).toContain('没人牵头交');
  expect(rnd.eff).toBeNull(); // 无独立班底，读数暂缺不编
  const fin = v.units.find(u => u.id === 'fin');
  expect(fin.leadName).toBe('郑会计');
  expect(fin.eff).toBe(95);
  expect(fin.rate).toBeNull(); // 没有到期事项不拿没到期充准时
  // 督办账：供应链、信息技术各 1 件拖过期限，质量安全那件归不到十二单元
  expect(v.timely.due).toBe(2);
  expect(v.timely.late).toBe(2);
  expect(v.timely.rate).toBe(0);
  expect(v.timely.unmappedDue).toBe(1);
  expect(v.timelyBand.label).toBe('■ 红·拖得多');
  expect(v.rhythm.weeklyDueTxt).toBe('2026年12月4日'); // 周五交周报
  expect(v.rhythm.monthlyDueTxt).toBe('2026年12月5日'); // 每月五日交月报
  expect(v.cadence).toBeNull();
  expect(v.morning).toBeNull();
  expect(ev(g, 'orgReportDelta()')).toBe(0); // 没办过恒零，及时率低也不先拖慢
  expect(ev(g, `orgReportSpeedFactor('ops')`)).toBe(1); // 开局恒一
  expect(ev(g, `orgReportSpeedClaim('ops')`)).toBe(0);
  expect(J(g, 'orgReportKpis()').length).toBe(4);
  const html = ev(g, 'orgReportCardHTML()');
  expect(html).toContain('汇报协作与跨中心晨会');
  expect(J(g, 'orgReportTick()')).toEqual({ ended: 0 });
  expect(snap(g)).toEqual(before); // 看卡读数不落任何键、不动钱
  expect(ev(g, 'GAME.state.cross.orgreport346')).toBeUndefined();
});

test('界面：两件事齐全、按钮够大、状态带字带形、文案只写游戏世界', () => {
  const g = fresh();
  const html = ev(g, 'orgReportCardHTML()');
  for (const s of ['十二单元周报月报', '定汇报节奏', '跨中心晨会',
    '召集跨中心晨会 · 花 ¥8,000', '每月一报 · 花 ¥4,000',
    '每周一报加月报 · 花 ¥7,000', '每日晨报加周报月报 · 花 ¥12,000',
    '■ 红·没人牵头', '■ 红·拖得多', '上报及时率 0%',
    '下一期周报2026年12月4日交', '月报2026年12月5日交',
    'orgreport-card', 'orgreport-btn',
    'data-orgreport-cadence', 'data-orgreport-morning']) {
    expect(html).toContain(s);
  }
  expect((html.match(/min-height:44px/g) || []).length).toBeGreaterThanOrEqual(3);
  expect(html).toMatch(/\d{4}年\d{1,2}月\d{1,2}日/);
  expect(html).not.toMatch(/第\s*\d+\s*天/);
  for (const bad of ['模型', '系数', '引擎', '状态机', 'LLM', '口径', '工作台皮肤',
    '单一出口', '差额认领', '懒种子', '残差', '指纹', '封顶', '架构']) {
    expect(html).not.toContain(bad);
  }
  expect(ev(g, 'GAME.state.cross.orgreport346')).toBeUndefined();
});

test('派生确定性与节奏日子：同一本账算两遍一样、周五与每月五日往后数对', () => {
  const g = fresh();
  const v1 = view(g), v2 = view(g);
  expect(v2.units).toEqual(v1.units);
  expect(v2.timely).toEqual(v1.timely);
  adv(g, 1); // 2026年12月4日周五，周报今天交
  expect(view(g).rhythm.weeklyDueTxt).toBe('2026年12月4日');
  expect(view(g).rhythm.weeklyInDays).toBe(0);
  adv(g, 1); // 12月5日，月报今天交；下期周报12月11日
  const v = view(g);
  expect(v.rhythm.monthlyDueTxt).toBe('2026年12月5日');
  expect(v.rhythm.weeklyDueTxt).toBe('2026年12月11日');
  adv(g, 1); // 下期月报明年1月5日
  expect(view(g).rhythm.monthlyDueTxt).toBe('2027年1月5日');
});

test('及时率按督办账走：办结与今天到期算没拖、拖过期限才算拖、归不到的不硬塞', () => {
  const g = fresh();
  const today = ev(g, 'GAME.state.time.day');
  ev(g, `XTASK = [
    { name: '甲', dept: '财务管理中心', owner: '刘芳', due: ${today - 3}, pr: 100 },
    { name: '乙', dept: '财务管理中心', owner: '刘芳', due: ${today}, pr: 50 },
    { name: '丙', dept: '财务管理中心', owner: '刘芳', due: ${today - 1}, pr: 40 },
    { name: '丁', dept: '运营管理中心', owner: '陈志强', due: ${today + 2}, pr: 10 },
    { name: '戊', dept: '质量安全中心', owner: '孙丽', due: ${today - 2}, pr: 10 },
  ];`);
  const v = view(g);
  const fin = v.units.find(u => u.id === 'fin');
  expect(fin.due).toBe(3);
  expect(fin.late).toBe(1);
  expect(fin.rate).toBe(66.7);
  expect(fin.band.label).toBe('■ 红·拖得多');
  const ops = v.units.find(u => u.id === 'ops');
  expect(ops.due).toBe(0); // 还没到期不算
  expect(ops.rate).toBeNull();
  expect(v.timely.due).toBe(3);
  expect(v.timely.unmappedDue).toBe(1);
  // 全办结：及时率满格
  ev(g, `XTASK.forEach(t => { t.pr = 100; });`);
  expect(view(g).timely.rate).toBe(100);
  expect(view(g).timelyBand.label).toBe('● 绿·准时');
  expect(ev(g, 'GAME.state.cross.orgreport346')).toBeUndefined();
});

test('闭环补岗后牵头到位：任命了人就不再算没人牵头', () => {
  const g = fresh();
  const cand = J(g, 'orgLoopView()').candidates[0];
  expect(J(g, `orgLoopAppoint({ centerId: 'rnd', source: 'promote', empName: ${JSON.stringify(cand.name)} })`).ok).toBe(true);
  const v = view(g);
  expect(v.leadReady.ready).toBe(11);
  expect(v.leadReady.vacantNames).toEqual(['行政管理中心']);
  const rnd = v.units.find(u => u.id === 'rnd');
  expect(rnd.vacant).toBe(false);
  expect(rnd.leadName).toBe(cand.name);
  expect(rnd.note).toContain('牵头');
  expect(rnd.note).not.toContain('没人牵头');
});

test('定汇报节奏：真扣钱管三十天、间隔三十天、档位好处分档', () => {
  const g = fresh();
  const r = J(g, `orgReportSetCadence({ tier: 'weekly' })`);
  expect(r.ok).toBe(true);
  expect(r.cost).toBe(7000);
  expect(r.ready).toBe(10);
  expect(cash(g)).toBe(500000 - 7000);
  const v = view(g);
  expect(v.engaged).toBe(true);
  expect(v.cadence.label).toBe('每周一报加月报');
  expect(v.cadence.untilTxt).toMatch(/\d{4}年\d{1,2}月\d{1,2}日/);
  expect(v.log[0].text).toContain('汇报节奏定成');
  expect(v.log[0].text).toMatch(/\d{4}年\d{1,2}月\d{1,2}日/);
  expect(ev(g, 'orgReportDelta()')).toBe(0.002);
  expect(ev(g, `orgReportSpeedFactor('ops')`)).toBe(1.002);
  const after = snap(g);
  const rc = J(g, `orgReportSetCadence({ tier: 'daily' })`);
  expect(rc.ok).toBe(false);
  expect(rc.reason).toBe('cooldown');
  expect(rc.msg).toMatch(/\d{4}年\d{1,2}月\d{1,2}日/);
  expect(snap(g)).toEqual(after);
  adv(g, 29); // 节奏最后一天、间隔还差一天
  expect(ev(g, 'orgReportDelta()')).toBe(0.002);
  expect(J(g, `orgReportSetCadence({ tier: 'daily' })`).reason).toBe('cooldown');
  adv(g, 1); // 管满三十天
  expect(view(g).cadence).toBeNull();
  expect(ev(g, 'orgReportDelta()')).toBe(0);
  expect(J(g, 'orgReportTick()')).toEqual({ ended: 1 });
  expect(J(g, 'orgReportTick()')).toEqual({ ended: 0 }); // 重复日界不重复记
  const r2 = J(g, `orgReportSetCadence({ tier: 'daily' })`);
  expect(r2.ok).toBe(true);
  expect(r2.cost).toBe(12000);
  expect(ev(g, 'orgReportDelta()')).toBe(0.003);
  // 每月一报档最省、好处最小
  const g2 = fresh();
  expect(J(g2, `orgReportSetCadence({ tier: 'monthly' })`).cost).toBe(4000);
  expect(ev(g2, 'orgReportDelta()')).toBe(0.001);
  expect(view(g2).units[0].note).toContain('每月五日交月报');
});

test('节奏校验：档位没选对不动钱不落键；没人牵头先补人', () => {
  const g = fresh();
  const before = snap(g);
  for (const code of [`orgReportSetCadence({})`,
    `orgReportSetCadence({ tier: '每小时一报' })`,
    `orgReportSetCadence({ tier: 3 })`]) {
    const r = J(g, code);
    expect(r.ok).toBe(false);
    expect(r.reason).toBe('none');
    expect(r.msg).toContain('钱一分没动');
  }
  expect(snap(g)).toEqual(before);
  expect(ev(g, 'GAME.state.cross.orgreport346')).toBeUndefined();
  // 十二个单元全空着：定了也没人交
  const g2 = fresh();
  ev(g2, `orgExecList = () => ${JSON.stringify(
    ['president', 'fin', 'hr', 'ops', 'scm', 'mkt', 'rnd', 'it', 'invest', 'law', 'aud', 'adm']
      .map(id => ({ centerId: id, name: null, vacant: true, style: null })))};`);
  expect(view(g2).leadReady.ready).toBe(0);
  const r2 = J(g2, `orgReportSetCadence({ tier: 'weekly' })`);
  expect(r2.ok).toBe(false);
  expect(r2.reason).toBe('state');
  expect(r2.msg).toContain('先任命了负责人');
  expect(cash(g2)).toBe(500000);
  expect(ev(g2, 'GAME.state.cross.orgreport346')).toBeUndefined();
});

test('跨中心晨会：真扣钱管三十天、到会与空着的记清、间隔三十天', () => {
  const g = fresh();
  const r = J(g, 'orgReportMorning({})');
  expect(r.ok).toBe(true);
  expect(r.cost).toBe(8000);
  expect(r.attendees).toBe(10);
  expect(r.vacant).toBe(2);
  expect(cash(g)).toBe(500000 - 8000);
  const v = view(g);
  expect(v.morning.untilTxt).toMatch(/\d{4}年\d{1,2}月\d{1,2}日/);
  expect(v.morning.note).toContain('请了 10 个中心');
  expect(v.log[0].text).toContain('跨中心晨会');
  expect(v.log[0].text).toContain('王建国');
  expect(ev(g, 'orgReportDelta()')).toBe(0.003);
  expect(ev(g, `orgReportSpeedFactor('ops')`)).toBe(1.003);
  const after = snap(g);
  const rc = J(g, 'orgReportMorning({})');
  expect(rc.ok).toBe(false);
  expect(rc.reason).toBe('cooldown');
  expect(snap(g)).toEqual(after);
  adv(g, 29);
  expect(ev(g, 'orgReportDelta()')).toBe(0.003);
  expect(J(g, 'orgReportMorning({})').reason).toBe('cooldown');
  adv(g, 1);
  expect(view(g).morning).toBeNull();
  expect(ev(g, 'orgReportDelta()')).toBe(0);
  expect(J(g, 'orgReportTick()')).toEqual({ ended: 1 });
  expect(J(g, 'orgReportTick()')).toEqual({ ended: 0 });
  expect(J(g, 'orgReportMorning({})').ok).toBe(true);
  expect(view(g).stats.mornings).toBe(2);
  expect(view(g).stats.spentTotal).toBe(16000);
});

test('晨会校验：凑不齐两个中心不开、不动钱不落键', () => {
  const g = fresh();
  ev(g, `orgExecList = () => ${JSON.stringify(
    ['president', 'fin', 'hr', 'ops', 'scm', 'mkt', 'rnd', 'it', 'invest', 'law', 'aud', 'adm']
      .map((id, i) => ({ centerId: id, name: i === 0 ? '林静姝' : null, vacant: i !== 0, style: null })))};`);
  expect(view(g).leadReady.ready).toBe(1);
  const before = snap(g);
  const r = J(g, 'orgReportMorning({})');
  expect(r.ok).toBe(false);
  expect(r.reason).toBe('state');
  expect(r.msg).toContain('凑不齐两个中心');
  expect(snap(g)).toEqual(before);
  expect(ev(g, 'GAME.state.cross.orgreport346')).toBeUndefined();
});

test('两件叠加只经办事速度：自身截封顶百分之零点六，合并封顶正负百分之五', () => {
  const g = fresh();
  expect(J(g, `orgReportSetCadence({ tier: 'daily' })`).ok).toBe(true);
  expect(J(g, 'orgReportMorning({})').ok).toBe(true);
  expect(ev(g, 'orgReportDelta()')).toBe(0.006); // 两件各0.3%，自身截到顶
  expect(ev(g, `orgReportSpeedFactor('ops')`)).toBe(1.006);
  expect(ev(g, `orgReportSpeedClaim('ops')`)).toBe(0.006);
  // 既有那几截已顶到上限：不再往上叠，差额为零不双计
  ev(g, `orgPeopleSpeedFactor = () => 1.05;`);
  expect(ev(g, `orgReportSpeedFactor('ops')`)).toBe(1.05);
  expect(ev(g, `orgReportSpeedClaim('ops')`)).toBe(0);
  // 既有那几截在下限：这一截照常乘进去
  ev(g, `orgPeopleSpeedFactor = () => 0.95;`);
  expect(ev(g, `orgReportSpeedFactor('ops')`))
    .toBe(Math.round(0.95 * 1.006 * 10000) / 10000);
  expect(ev(g, `orgReportSpeedClaim('ops')`))
    .toBe(Math.round((ev(g, `orgReportSpeedFactor('ops')`) - 0.95) * 10000) / 10000);
  // 真账合并：协调会加晨会，两截都算、只算一遍
  const g2 = fresh();
  expect(J(g2, 'orgPeopleCoordinate({})').ok).toBe(true);
  expect(ev(g2, 'orgReportDelta()')).toBe(0);
  expect(ev(g2, `orgReportSpeedFactor('ops')`))
    .toBe(ev(g2, `orgPeopleSpeedFactor('ops')`)); // 没办过恒等于既有截
  expect(J(g2, 'orgReportMorning({})').ok).toBe(true);
  expect(ev(g2, `orgReportSpeedFactor('ops')`))
    .toBe(Math.round(ev(g2, `orgPeopleSpeedFactor('ops')`) * 1.003 * 10000) / 10000);
});

test('现金不够与大额门：被拦都不动钱不落键，老板确认后才办', () => {
  const g = fresh(3000);
  const before = snap(g);
  const rc = J(g, `orgReportSetCadence({ tier: 'monthly' })`);
  expect(rc.ok).toBe(false);
  expect(rc.reason).toBe('cash');
  expect(J(g, 'orgReportMorning({})').reason).toBe('cash');
  expect(snap(g)).toEqual(before);
  expect(ev(g, 'GAME.state.cross.orgreport346')).toBeUndefined();
  const g2 = fresh();
  put(g2, 'governanceMajorExecuteGate', (kind, fee, opts) =>
    (opts && opts.founderConfirmed) ? null
      : { needFounderConfirm: true, reason: '这件大事须你亲手拍板' });
  const before2 = snap(g2);
  const rg = J(g2, 'orgReportMorning({})');
  expect(rg.ok).toBe(false);
  expect(rg.reason).toBe('gate');
  expect(rg.needFounderConfirm).toBe(true);
  expect(snap(g2)).toEqual(before2);
  expect(J(g2, 'orgReportMorning({ founderConfirmed: true })').ok).toBe(true);
  expect(cash(g2)).toBe(500000 - 8000);
});

test('读不到明说暂缺：高管账与督办账不在场不编、两件事都被拦', () => {
  const g = createGame();
  load(g, 'org-report-ops.js'); // 不加载高管账与督办账来源（seedCross 未跑）
  ev(g, 'GAME.state.money.cash = 500000;');
  const v = view(g);
  expect(v.execAvailable).toBe(false);
  expect(v.leadReady.ready).toBeNull();
  expect(v.units[0].leadName).toBeNull();
  expect(v.units[0].note).toContain('谁牵头还没定');
  expect(ev(g, 'orgReportDelta()')).toBe(0);
  expect(ev(g, `orgReportSpeedFactor('ops')`)).toBe(1);
  const html = ev(g, 'orgReportCardHTML()');
  expect(html).toContain('谁牵头还没定');
  const r1 = J(g, `orgReportSetCadence({ tier: 'weekly' })`);
  expect(r1.ok).toBe(false);
  expect(r1.reason).toBe('missing');
  const r2 = J(g, 'orgReportMorning({})');
  expect(r2.ok).toBe(false);
  expect(r2.reason).toBe('missing');
  expect(cash(g)).toBe(500000);
  expect(ev(g, 'GAME.state.cross.orgreport346')).toBeUndefined();
  // 督办账单独读不到：及时率暂缺，节奏照样能定（牵头看得清）
  const g2 = fresh();
  ev(g2, `XTASK = '坏账';`);
  const v2 = view(g2);
  expect(v2.taskAvailable).toBe(false);
  expect(v2.timely.rate).toBeNull();
  expect(v2.missing).toContain('督办账');
  expect(ev(g2, 'orgReportCardHTML()')).toContain('上报及时率还看不清');
  expect(J(g2, `orgReportSetCadence({ tier: 'weekly' })`).ok).toBe(true);
});

test('坏档清洗与读档强制覆盖：天文数收回界内、旧档删残留、防串档', () => {
  const g = fresh();
  expect(J(g, 'orgReportMorning({})').ok).toBe(true);
  ev(g, `orgReportRestore(JSON.parse('{"v":9,"__proto__":{"x":1},"lastMorningDay":99999,' +
    '"cadence":{"tier":"每小时一报","day":1,"untilDay":999999},' +
    '"morning":{"day":1,"untilDay":999999,"attendees":1e9,"vacant":1e9},' +
    '"stats":{"mornings":1e9,"spentTotal":1e12},"log":"x","陌生字段":1}'));`);
  const st = J(g, 'GAME.state.cross.orgreport346');
  const today = ev(g, 'GAME.state.time.day');
  expect(st.v).toBe(1);
  expect(st.lastMorningDay).toBeLessThanOrEqual(today);
  expect(st.cadence).toBeNull(); // 没有这一档，丢掉
  expect(st.morning.untilDay).toBeLessThanOrEqual(today + 29);
  expect(st.morning.attendees).toBeLessThanOrEqual(12);
  expect(st.stats.mornings).toBeLessThanOrEqual(100000);
  expect(st.log).toEqual([]);
  expect(st['陌生字段']).toBeUndefined();
  expect(ev(g, '({}).x')).toBeUndefined(); // 原型没被污染
  expect(Math.abs(ev(g, 'orgReportDelta()'))).toBeLessThanOrEqual(0.006); // 坏档刷不出好处
  // 没真花过钱自报一轮：不给好处
  ev(g, `orgReportRestore({ cadence: { tier: 'daily', day: ${today}, untilDay: ${today + 29}, cost: 0 },
    morning: { day: ${today}, untilDay: ${today + 29}, cost: 1, attendees: 12 } });`);
  expect(J(g, 'GAME.state.cross.orgreport346').cadence).toBeNull();
  expect(J(g, 'GAME.state.cross.orgreport346').morning).toBeNull();
  expect(ev(g, 'orgReportDelta()')).toBe(0);
  // 旧档没有这一格：残留删掉，回到没办过
  ev(g, 'orgReportRestore(undefined);');
  expect(ev(g, 'GAME.state.cross.orgreport346')).toBeUndefined();
  expect(view(g).engaged).toBe(false);
  ev(g, 'orgReportRestore("坏档");');
  expect(ev(g, 'GAME.state.cross.orgreport346')).toBeUndefined();
  expect(ev(g, 'orgReportRestore()')).toBeNull();
  // 正常存档读回：节奏与晨会都在
  const g2 = fresh();
  J(g2, `orgReportSetCadence({ tier: 'daily' })`);
  J(g2, 'orgReportMorning({})');
  const saved = J(g2, 'GAME.state.cross.orgreport346');
  ev(g, `orgReportRestore(${JSON.stringify(saved)});`);
  expect(view(g).cadence.label).toBe('每日晨报加周报月报');
  expect(view(g).morning.attendees).toBe(10);
  expect(view(g).engaged).toBe(true);
  expect(ev(g, 'orgReportDelta()')).toBe(0.006);
});

test('台账与统计：两件办完花销记清、卡上带年月日与到期话', () => {
  const g = fresh();
  J(g, `orgReportSetCadence({ tier: 'weekly' })`);
  J(g, 'orgReportMorning({})');
  const v = view(g);
  expect(v.stats).toEqual({ cadences: 1, mornings: 1, spentTotal: 15000 });
  expect(v.log.length).toBe(2);
  expect(v.log[0].text).toContain('¥8,000');
  expect(v.log[1].text).toContain('¥7,000');
  expect(v.log[1].text).toContain('每周一报加月报');
  const html = ev(g, 'orgReportCardHTML()');
  expect(html).toContain('管到');
  expect(html).toContain('约快 0.5%'); // 周报档0.2%+晨会0.3%
  expect(html).toMatch(/汇报节奏刚办过，\d{4}年\d{1,2}月\d{1,2}日之后再办/);
  expect(html).toMatch(/跨中心晨会刚办过，\d{4}年\d{1,2}月\d{1,2}日之后再办/);
  // 只看卡不改账
  const before = snap(g);
  ev(g, 'orgReportCardHTML()');
  expect(snap(g)).toEqual(before);
});
