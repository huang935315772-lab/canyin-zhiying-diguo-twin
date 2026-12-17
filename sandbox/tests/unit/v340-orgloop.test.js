/* twin v3.40 · 集团组织玩法闭环（org-loop-ops.js）：老板
 * 亲手转组织——待任命岗位从名册真人晋升或外部引进补
 * 上、本季绩效红黄绿与目标档（稳健/进取/冲刺）、经营
 * 会议议题三选一决议管三十天、内部审计问题条数按账面
 * 数整改管三十天；每件真扣钱、各有冷却、拒绝零副作用
 * 不落键、读不到明说暂缺不编人；后果只经部门办事速度
 * 一处与调整/盘点/编制/区域/高管那几截合并封顶正负百
 * 分之五（差额认领二选一），没办过恒零恒等于既有截、
 * 开局恒一；orgloop340 懒种子、读档强制覆盖防串档、
 * 坏数据清洗。 */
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
  load(g, 'org-exec-ops.js');    // 高管那一截（待任命读它）
  load(g, 'org-region-ops.js');  // 区域那一截
  load(g, 'org-staff-ops.js');   // 编制那一截
  load(g, 'org-page-ops.js');    // 盘点那一截
  load(g, 'org-dynamic-ops.js'); // 架构调整那一截
  load(g, 'org-loop-ops.js');
  ev(g, `GAME.state.money.cash = ${cashAmt};`);
  ev(g, 'seedTalent(); seedAppr(); seedCross();');
  return g;
}
function adv(g, n) { ev(g, `gDay += ${n}; GAME.state.time.day = gDay;`); }
const snap = g => J(g, `({ cash: GAME.state.money.cash,
  orgloop340: (GAME.state.cross && GAME.state.cross.orgloop340) || null,
  orgdyn339: (GAME.state.cross && GAME.state.cross.orgdyn339) || null })`);
const view = g => J(g, 'orgLoopView()');

test('开局零变化只看不落键：待任命与绩效摆清、办事恒一、一分不动', () => {
  const g = fresh(265700); // 开局现金原样
  const before = snap(g);
  const v = view(g);
  expect(v.engaged).toBe(false);
  expect(v.execAvailable).toBe(true);
  expect(v.units.length).toBe(12);
  expect(v.vacant.map(u => u.id)).toEqual(['rnd', 'adm']); // 研发与行政待任命
  expect(v.candidates.length).toBeGreaterThan(0); // 名册真人可选
  expect(v.perf.overall).toBeGreaterThan(0);
  expect(v.perf.centers.length).toBe(12);
  expect(v.perfTarget).toBeNull();
  expect(v.meeting).toBeNull();
  expect(v.audit).toBeNull();
  expect(v.findingsPreview.total).toBeGreaterThan(0); // 账面先数得出
  expect(ev(g, 'orgLoopDelta()')).toBe(0); // 没办过恒零
  expect(ev(g, `orgLoopSpeedFactor('ops')`)).toBe(1); // 开局恒一
  expect(ev(g, `orgLoopSpeedClaim('ops')`)).toBe(0);
  expect(J(g, 'orgLoopKpis()').length).toBe(4);
  const html = ev(g, 'orgLoopCardHTML()');
  expect(html).toContain('组织闭环');
  expect(J(g, 'orgLoopTick()')).toEqual({ ended: 0 });
  expect(snap(g)).toEqual(before); // 看卡读数不落任何键、不动钱
  expect(ev(g, 'GAME.state.cross.orgloop340')).toBeUndefined();
});

test('界面：四件事齐全、按钮够大、状态带字带形、文案只写游戏世界', () => {
  const g = fresh();
  const html = ev(g, 'orgLoopCardHTML()');
  for (const s of ['任命补岗', '本季绩效', '经营会议', '内部审计',
    '晋升任命 · 花 ¥8,000', '外部引进 · 花 ¥25,000',
    '定稳健档', '定进取档', '定冲刺档',
    '开会定「降本」', '开会定「拓客」', '开会定「提效」',
    '发起内部审计 · 花 ¥12,000', '▲ ', '● ']) {
    expect(html).toContain(s);
  }
  // 红黄绿带字带形至少出现一档
  expect(html).toMatch(/[●▲■] (绿·达标|黄·留意|红·吃紧)/);
  expect((html.match(/min-height:44px/g) || []).length).toBeGreaterThanOrEqual(10);
  expect(html).toMatch(/\d{4}年\d{1,2}月\d{1,2}日/);
  expect(html).not.toMatch(/第\s*\d+\s*天/);
  for (const bad of ['模型', '系数', '引擎', '状态机', 'LLM', '口径', '工作台皮肤', '单一出口', '差额认领', '懒种子']) {
    expect(html).not.toContain(bad);
  }
  expect(ev(g, 'GAME.state.cross.orgloop340')).toBeUndefined();
});

test('任命晋升：名册真人补岗真扣钱、该单元不再待任命、办事添一截', () => {
  const g = fresh();
  const cand = view(g).candidates[0];
  const r = J(g, `orgLoopAppoint({ centerId: 'rnd', source: 'promote', empName: ${JSON.stringify(cand.name)} })`);
  expect(r.ok).toBe(true);
  expect(r.cost).toBe(8000);
  expect(cash(g)).toBe(500000 - 8000);
  const v = view(g);
  expect(v.engaged).toBe(true);
  expect(v.vacant.map(u => u.id)).toEqual(['adm']);
  const rnd = v.units.find(u => u.id === 'rnd');
  expect(rnd.appointed).toBe(true);
  expect(rnd.leadName).toBe(cand.name);
  expect(rnd.note).toContain('晋升');
  expect(v.log[0].text).toContain(cand.name);
  expect(v.log[0].text).toMatch(/\d{4}年\d{1,2}月\d{1,2}日/);
  expect(ev(g, 'orgLoopDelta()')).toBe(0.0015);
  expect(ev(g, `orgLoopSpeedFactor('ops')`)).toBe(1.0015);
  // 同一人不能再补另一个岗（已不在候选里）
  adv(g, 7);
  const r2 = J(g, `orgLoopAppoint({ centerId: 'adm', source: 'promote', empName: ${JSON.stringify(cand.name)} })`);
  expect(r2.ok).toBe(false);
  expect(r2.reason).toBe('none');
});

test('任命外部引进与冷却：引进真扣钱、七天内再任命被拦、齐了不再待任命', () => {
  const g = fresh();
  const cand = view(g).candidates[0];
  expect(J(g, `orgLoopAppoint({ centerId: 'rnd', source: 'promote', empName: ${JSON.stringify(cand.name)} })`).ok).toBe(true);
  const after = snap(g);
  const rc = J(g, `orgLoopAppoint({ centerId: 'adm', source: 'external', name: '欧阳拓新' })`);
  expect(rc.ok).toBe(false);
  expect(rc.reason).toBe('cooldown');
  expect(rc.msg).toMatch(/\d{4}年\d{1,2}月\d{1,2}日/);
  expect(snap(g)).toEqual(after);
  adv(g, 6); // 还差一天
  expect(J(g, `orgLoopAppoint({ centerId: 'adm', source: 'external', name: '欧阳拓新' })`).reason).toBe('cooldown');
  adv(g, 1); // 满七天
  const r = J(g, `orgLoopAppoint({ centerId: 'adm', source: 'external', name: '欧阳拓新' })`);
  expect(r.ok).toBe(true);
  expect(r.cost).toBe(25000);
  expect(cash(g)).toBe(500000 - 8000 - 25000);
  expect(view(g).vacant).toEqual([]);
  expect(view(g).appointedCount).toBe(2);
  expect(ev(g, 'orgLoopDelta()')).toBe(0.003); // 两位负责人各添一截
  adv(g, 7);
  // 已有人在带再任命被拦
  expect(J(g, `orgLoopAppoint({ centerId: 'adm', source: 'external', name: '另一位人' })`).reason).toBe('state');
  expect(J(g, `orgLoopAppoint({ centerId: 'ops', source: 'external', name: '另一位人' })`).reason).toBe('state');
});

test('任命校验：选错单元、名册没这人、坏名、重名都不动钱不落键', () => {
  const g = fresh();
  const before = snap(g);
  const seated = view(g).units.find(u => !u.vacant).leadName;
  const rosterName = view(g).candidates[0].name;
  const bad = [
    [`orgLoopAppoint({ centerId: '没有这个单元', source: 'external', name: '欧阳拓新' })`, 'none'],
    [`orgLoopAppoint({ centerId: 'rnd', source: 'promote', empName: '名册里没有这个人' })`, 'none'],
    [`orgLoopAppoint({ centerId: 'rnd', source: 'promote', empName: '' })`, 'none'],
    [`orgLoopAppoint({ centerId: 'rnd', source: 'external', name: '' })`, 'name'],
    [`orgLoopAppoint({ centerId: 'rnd', source: 'external', name: '<欧阳拓新>' })`, 'name'],
    [`orgLoopAppoint({ centerId: 'rnd', source: 'external', name: ${JSON.stringify(rosterName)} })`, 'name'],
    [`orgLoopAppoint({ centerId: 'rnd', source: 'external', name: ${JSON.stringify(seated)} })`, 'name'],
  ];
  for (const [code, reason] of bad) {
    const r = J(g, code);
    expect(r.ok).toBe(false);
    expect(r.reason).toBe(reason);
    expect(r.msg).toContain('钱一分没动');
  }
  expect(snap(g)).toEqual(before);
  expect(ev(g, 'GAME.state.cross.orgloop340')).toBeUndefined();
});

test('绩效目标：定档真扣管理费、达标按读数判定、够不着先拖一截', () => {
  const g = fresh();
  const overall = view(g).perf.overall;
  const r = J(g, `orgLoopSetPerfTarget({ tier: 'steady' })`);
  expect(r.ok).toBe(true);
  expect(r.cost).toBe(6000);
  expect(cash(g)).toBe(500000 - 6000);
  expect(r.overall).toBe(overall);
  expect(r.met).toBe(overall >= 85); // 按现有读数判定，不掷骰
  const v = view(g);
  expect(v.perfTarget.label).toBe('稳健');
  expect(v.perfTarget.untilTxt).toMatch(/\d{4}年\d{1,2}月\d{1,2}日/);
  expect(ev(g, 'orgLoopDelta()')).toBe(r.met ? 0.001 : -0.001);
  // 冷却内改档被拦
  expect(J(g, `orgLoopSetPerfTarget({ tier: 'sprint' })`).reason).toBe('cooldown');
  // 把读数压低：冲刺档够不着，办事先慢一截
  const g2 = fresh();
  ev(g2, 'DEPTS.forEach(d => { d.eff = 70; d.used = 95; }); EMP.forEach(e => { e.perf = 70; });');
  expect(view(g2).perf.overall).toBeLessThan(91);
  const r2 = J(g2, `orgLoopSetPerfTarget({ tier: 'sprint' })`);
  expect(r2.ok).toBe(true);
  expect(r2.cost).toBe(15000);
  expect(r2.met).toBe(false);
  expect(ev(g2, 'orgLoopDelta()')).toBe(-0.001);
  expect(view(g2).perfTarget.note).toContain('还差');
  // 读数回升后同一目标自动够着线（活判定）
  ev(g2, 'DEPTS.forEach(d => { d.eff = 96; d.used = 50; }); EMP.forEach(e => { e.perf = 96; });');
  expect(view(g2).perfTarget.met).toBe(true);
  expect(ev(g2, 'orgLoopDelta()')).toBe(0.002);
  // 管九十天，到期提醒一次、好处收回
  adv(g2, 90);
  expect(view(g2).perfTarget).toBeNull();
  expect(ev(g2, 'orgLoopDelta()')).toBe(0);
  expect(J(g2, 'orgLoopTick()')).toEqual({ ended: 1 });
  expect(J(g2, 'orgLoopTick()')).toEqual({ ended: 0 });
  // 档位选错拒绝零副作用
  const g3 = fresh();
  const before3 = snap(g3);
  expect(J(g3, `orgLoopSetPerfTarget({ tier: '飞天' })`).reason).toBe('none');
  expect(snap(g3)).toEqual(before3);
});

test('经营会议：议题三选一真扣钱、决议管三十天、冷却十四天', () => {
  const g = fresh();
  const before = snap(g);
  expect(J(g, `orgLoopHoldMeeting({ topic: '随便聊聊' })`).reason).toBe('none');
  expect(snap(g)).toEqual(before);
  const r = J(g, `orgLoopHoldMeeting({ topic: 'efficiency' })`);
  expect(r.ok).toBe(true);
  expect(r.cost).toBe(8000);
  expect(cash(g)).toBe(500000 - 8000);
  expect(view(g).meeting.label).toBe('提效');
  expect(view(g).meeting.untilTxt).toMatch(/\d{4}年\d{1,2}月\d{1,2}日/);
  expect(ev(g, 'orgLoopDelta()')).toBe(0.0015);
  expect(J(g, `orgLoopHoldMeeting({ topic: 'cost' })`).reason).toBe('cooldown');
  adv(g, 13);
  expect(J(g, `orgLoopHoldMeeting({ topic: 'cost' })`).reason).toBe('cooldown');
  adv(g, 1); // 满十四天可再开，决议换新议题
  expect(J(g, `orgLoopHoldMeeting({ topic: 'cost' })`).ok).toBe(true);
  expect(view(g).meeting.label).toBe('降本');
  expect(ev(g, 'orgLoopDelta()')).toBe(0.001);
  adv(g, 29); // 决议最后一天
  expect(ev(g, 'orgLoopDelta()')).toBe(0.001);
  adv(g, 1); // 决议管满三十天
  expect(view(g).meeting).toBeNull();
  expect(ev(g, 'orgLoopDelta()')).toBe(0);
  expect(J(g, 'orgLoopTick()').ended).toBeGreaterThanOrEqual(1);
  expect(J(g, 'orgLoopTick()')).toEqual({ ended: 0 }); // 重复日界不重复记
});

test('内部审计：问题条数按账面数、真扣钱、整改管三十天、冷却三十天', () => {
  const g = fresh();
  const preview = view(g).findingsPreview;
  // 条数确定性派生：逾期督办与待任命都在账上
  const overdue = preview.items.find(i => i.id === 'overdue');
  const vacant = preview.items.find(i => i.id === 'vacant');
  expect(overdue.count).toBe(2); // seedCross 两件逾期
  expect(vacant.count).toBe(2);
  expect(preview.total).toBe(
    preview.items.reduce((n, i) => n + (i.count || 0), 0));
  const r = J(g, 'orgLoopAudit({})');
  expect(r.ok).toBe(true);
  expect(r.cost).toBe(12000);
  expect(cash(g)).toBe(500000 - 12000);
  expect(r.findings).toBe(preview.total);
  expect(view(g).audit.findings).toBe(preview.total);
  expect(view(g).log[0].text).toContain('查出 ' + preview.total + ' 条问题');
  expect(ev(g, 'orgLoopDelta()')).toBe(0.0012); // 整改跟上添一截
  expect(J(g, 'orgLoopAudit({})').reason).toBe('cooldown');
  adv(g, 29); // 整改最后一天、冷却还差一天
  expect(ev(g, 'orgLoopDelta()')).toBe(0.0012);
  expect(J(g, 'orgLoopAudit({})').reason).toBe('cooldown');
  adv(g, 1); // 整改管满、冷却也满
  expect(view(g).audit).toBeNull();
  expect(ev(g, 'orgLoopDelta()')).toBe(0);
  expect(J(g, 'orgLoopAudit({})').ok).toBe(true);
});

test('四件叠加只经办事速度：合并封顶正负百分之五，差额不双计', () => {
  const g = fresh();
  const cand = view(g).candidates[0];
  expect(J(g, `orgLoopAppoint({ centerId: 'rnd', source: 'promote', empName: ${JSON.stringify(cand.name)} })`).ok).toBe(true);
  expect(J(g, `orgLoopSetPerfTarget({ tier: 'steady' })`).ok).toBe(true);
  expect(J(g, `orgLoopHoldMeeting({ topic: 'efficiency' })`).ok).toBe(true);
  expect(J(g, 'orgLoopAudit({})').ok).toBe(true);
  const delta = ev(g, 'orgLoopDelta()');
  expect(delta).toBeGreaterThan(0);
  expect(delta).toBeLessThanOrEqual(0.01); // 闭环这一截自身封顶
  expect(ev(g, `orgLoopSpeedFactor('ops')`))
    .toBe(Math.round((1 + delta) * 10000) / 10000);
  // 既有那几截已顶到上限：不再往上叠
  ev(g, `orgDynSpeedFactor = () => 1.05;`);
  expect(ev(g, `orgLoopSpeedFactor('ops')`)).toBe(1.05);
  expect(ev(g, `orgLoopSpeedClaim('ops')`)).toBe(0);
  // 既有那几截在下限：闭环这一截照常乘进去
  ev(g, `orgDynSpeedFactor = () => 0.95;`);
  expect(ev(g, `orgLoopSpeedFactor('ops')`))
    .toBe(Math.round(0.95 * (1 + delta) * 10000) / 10000);
  expect(ev(g, `orgLoopSpeedClaim('ops')`))
    .toBe(Math.round((ev(g, `orgLoopSpeedFactor('ops')`) - 0.95) * 10000) / 10000);
  // 真账合并：架构调整加闭环，两截都算、只算一遍
  const g2 = fresh();
  expect(J(g2, `orgDynCreateDept({ name: '团餐事业部', centerId: 'ops', headcount: 5 })`).ok).toBe(true);
  expect(J(g2, `orgLoopHoldMeeting({ topic: 'cost' })`).ok).toBe(true);
  adv(g2, 30); // 磨合过了、决议也到期，闭环这一截回零
  expect(ev(g2, 'orgLoopDelta()')).toBe(0);
  const base = ev(g2, `orgDynSpeedFactor('ops')`);
  expect(base).toBe(1.0015);
  expect(ev(g2, `orgLoopSpeedFactor('ops')`)).toBe(base); // 没办着的恒等于既有截
  expect(ev(g2, `orgLoopSpeedClaim('ops')`)).toBe(0);
});

test('现金不够与大额门：被拦都不动钱不落键，老板确认后才办', () => {
  const g = fresh(5000);
  const before = snap(g);
  const rc = J(g, `orgLoopHoldMeeting({ topic: 'cost' })`);
  expect(rc.ok).toBe(false);
  expect(rc.reason).toBe('cash');
  expect(snap(g)).toEqual(before);
  expect(ev(g, 'GAME.state.cross.orgloop340')).toBeUndefined();
  const g2 = fresh();
  put(g2, 'governanceMajorExecuteGate', (kind, fee, opts) =>
    (opts && opts.founderConfirmed) ? null
      : { needFounderConfirm: true, reason: '这件大事须你亲手拍板' });
  const before2 = snap(g2);
  const rg = J(g2, 'orgLoopAudit({})');
  expect(rg.ok).toBe(false);
  expect(rg.reason).toBe('gate');
  expect(rg.needFounderConfirm).toBe(true);
  expect(snap(g2)).toEqual(before2);
  expect(J(g2, 'orgLoopAudit({ founderConfirmed: true })').ok).toBe(true);
  expect(cash(g2)).toBe(500000 - 12000);
});

test('读不到明说暂缺：高管账不在场不编人、名册不在场晋升被拦', () => {
  const g = createGame();
  load(g, 'org-loop-ops.js'); // 不加载高管账与名册来源
  ev(g, 'GAME.state.money.cash = 500000;');
  const v = view(g);
  expect(v.execAvailable).toBe(false);
  expect(v.vacant).toEqual([]);
  expect(ev(g, 'orgLoopDelta()')).toBe(0);
  expect(ev(g, `orgLoopSpeedFactor('ops')`)).toBe(1);
  const html = ev(g, 'orgLoopCardHTML()');
  expect(html).toContain('高管账暂缺');
  const r = J(g, `orgLoopAppoint({ centerId: 'rnd', source: 'external', name: '欧阳拓新' })`);
  expect(r.ok).toBe(false);
  expect(r.reason).toBe('missing');
  expect(cash(g)).toBe(500000);
  expect(ev(g, 'GAME.state.cross.orgloop340')).toBeUndefined();
  // 高管账在、名册不在：晋升暂缺被拦，外部引进可办
  const g2 = createGame();
  load(g2, 'org-align-ops.js');
  load(g2, 'org-exec-ops.js');
  load(g2, 'org-loop-ops.js');
  ev(g2, 'GAME.state.money.cash = 500000;');
  expect(view(g2).rosterAvailable).toBe(false);
  const rp = J(g2, `orgLoopAppoint({ centerId: 'rnd', source: 'promote', empName: '随便一位' })`);
  expect(rp.ok).toBe(false);
  expect(rp.reason).toBe('missing');
  expect(J(g2, `orgLoopAppoint({ centerId: 'rnd', source: 'external', name: '欧阳拓新' })`).ok).toBe(true);
  expect(view(g2).vacant.map(u => u.id)).toEqual(['adm']);
});

test('坏档清洗与读档强制覆盖：天文数收回界内、旧档删残留、防串档', () => {
  const g = fresh();
  expect(J(g, `orgLoopHoldMeeting({ topic: 'cost' })`).ok).toBe(true);
  ev(g, `orgLoopRestore(JSON.parse('{"v":9,"__proto__":{"x":1},"lastMeetingDay":99999,' +
    '"appointments":{"rnd":{"name":"<欧阳拓新>","source":"external","day":99999},' +
    '"adm":{"name":"坏来源人","source":"天降","day":1},' +
    '"没有这个单元":{"name":"陌生人","source":"external","day":1}},' +
    '"perfTarget":{"tier":"飞天","day":1,"untilDay":999999},' +
    '"meeting":{"topic":"cost","day":1,"untilDay":999999},' +
    '"audit":{"day":1,"untilDay":999999,"findings":1e9},' +
    '"stats":{"appoints":1e9,"spentTotal":1e12},"log":"x","陌生字段":1}'));`);
  const st = J(g, 'GAME.state.cross.orgloop340');
  const today = ev(g, 'GAME.state.time.day');
  expect(st.v).toBe(1);
  expect(st.lastMeetingDay).toBeLessThanOrEqual(today);
  expect(Object.keys(st.appointments)).toEqual(['rnd']); // 坏来源与陌生单元丢掉
  expect(st.appointments.rnd.name).toBe('欧阳拓新'); // 尖角去掉
  expect(st.perfTarget).toBeNull(); // 坏档位丢掉
  expect(st.meeting.untilDay).toBeLessThanOrEqual(today + 29);
  expect(st.audit.untilDay).toBeLessThanOrEqual(today + 29);
  expect(st.audit.findings).toBeLessThanOrEqual(20);
  expect(st.stats.appoints).toBeLessThanOrEqual(100000);
  expect(st.log).toEqual([]);
  expect(st['陌生字段']).toBeUndefined();
  expect(ev(g, '({}).x')).toBeUndefined(); // 原型没被污染
  expect(Math.abs(ev(g, 'orgLoopDelta()'))).toBeLessThanOrEqual(0.01); // 坏档刷不出好处
  expect(view(g).vacant.map(u => u.id)).toEqual(['adm']);
  const html = ev(g, 'orgLoopCardHTML()');
  expect(html).not.toContain('<欧阳拓新>');
  // 旧档没有这一格：残留删掉，回到没办过
  ev(g, 'orgLoopRestore(undefined);');
  expect(ev(g, 'GAME.state.cross.orgloop340')).toBeUndefined();
  expect(ev(g, 'orgLoopDelta()')).toBe(0);
  expect(view(g).engaged).toBe(false);
  expect(view(g).vacant.map(u => u.id)).toEqual(['rnd', 'adm']);
  ev(g, 'orgLoopRestore("坏档");');
  expect(ev(g, 'GAME.state.cross.orgloop340')).toBeUndefined();
  expect(ev(g, 'orgLoopRestore()')).toBeNull();
  // 正常存档读回：任命与决议都在
  const g2 = fresh();
  const cand = view(g2).candidates[0];
  J(g2, `orgLoopAppoint({ centerId: 'rnd', source: 'promote', empName: ${JSON.stringify(cand.name)} })`);
  J(g2, `orgLoopHoldMeeting({ topic: 'customers' })`);
  const saved = J(g2, 'GAME.state.cross.orgloop340');
  ev(g, `orgLoopRestore(${JSON.stringify(saved)});`);
  expect(view(g).vacant.map(u => u.id)).toEqual(['adm']);
  expect(view(g).meeting.label).toBe('拓客');
  expect(view(g).engaged).toBe(true);
});
