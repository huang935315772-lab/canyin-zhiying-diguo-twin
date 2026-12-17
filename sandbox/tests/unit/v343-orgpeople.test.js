/* twin v3.43 · 部门协调与人才梯队（org-people-ops.js）：
 * 十二中心两两磨合按高管风格差异、空岗、区域吃紧确
 * 定性派生并摆最紧的几对与缘由，读不到明说暂缺不编；
 * 老板亲手召集协调会真扣 ¥10,000、默契管三十天；人
 * 才梯队储备店长与中心骨干读名册派生只读、评厚度，
 * 老板亲手办培养计划真扣 ¥20,000、管六十天；各有冷
 * 却、拒绝零副作用不落键；后果只经部门办事速度一处
 * 与钱账/闭环/调整/盘点/编制/区域/高管那几截合并封
 * 顶正负百分之五（差额认领二选一），自身截封顶正负
 * 百分之零点八，没办过恒零恒等于既有截、开局恒一；
 * orgpeople343 懒种子、读档强制覆盖防串档、坏数据清
 * 洗。 */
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
  load(g, 'org-exec-ops.js');    // 高管风格与空岗读它
  load(g, 'org-region-ops.js');  // 区域吃紧读它
  load(g, 'org-staff-ops.js');   // 编制那一截
  load(g, 'org-page-ops.js');    // 盘点那一截
  load(g, 'org-dynamic-ops.js'); // 架构调整那一截
  load(g, 'org-loop-ops.js');    // 组织闭环那一截（补岗也读它）
  load(g, 'fin-ledger-ops.js');  // 集团钱账那一截（链首）
  load(g, 'org-people-ops.js');
  ev(g, `GAME.state.money.cash = ${cashAmt};`);
  ev(g, 'seedTalent(); seedAppr(); seedCross();');
  return g;
}
function adv(g, n) { ev(g, `gDay += ${n}; GAME.state.time.day = gDay;`); }
const snap = g => J(g, `({ cash: GAME.state.money.cash,
  orgpeople343: (GAME.state.cross && GAME.state.cross.orgpeople343) || null })`);
const view = g => J(g, 'orgPeopleView()');

test('开局零变化只看不落键：最紧的对子与梯队摆清、办事恒一、一分不动', () => {
  const g = fresh(265700); // 开局现金原样
  const before = snap(g);
  const v = view(g);
  expect(v.engaged).toBe(false);
  expect(v.friction.available).toBe(true);
  expect(v.friction.pairs.length).toBe(5); // 摆最紧的五对
  expect(v.friction.pairs[0].a).toBe('rnd'); // 研发与行政两边都空着最紧
  expect(v.friction.pairs[0].b).toBe('adm');
  expect(v.friction.pairs[0].score).toBe(44);
  expect(v.friction.pairs[0].band.label).toBe('■ 红·很紧');
  expect(v.friction.pairs[0].note).toContain('两边负责人都还空着');
  expect(v.friction.tightCount).toBeGreaterThan(0);
  expect(v.bench.available).toBe(true);
  expect(v.bench.reserve).toBe(16); // 区域经理3+运营督导7+店长教练6
  expect(v.bench.core).toBe(41); // 副总监13+办公室副主任1+经理21+主管6
  expect(v.bench.covered).toBe(10);
  expect(v.bench.coverTotal).toBe(10);
  expect(v.bench.rating.label).toBe('● 绿·厚实');
  expect(v.coord).toBeNull();
  expect(v.train).toBeNull();
  expect(ev(g, 'orgPeopleDelta()')).toBe(0); // 没办过恒零
  expect(ev(g, `orgPeopleSpeedFactor('ops')`)).toBe(1); // 开局恒一
  expect(ev(g, `orgPeopleSpeedClaim('ops')`)).toBe(0);
  expect(J(g, 'orgPeopleKpis()').length).toBe(4);
  const html = ev(g, 'orgPeopleCardHTML()');
  expect(html).toContain('部门协调与人才梯队');
  expect(J(g, 'orgPeopleTick()')).toEqual({ ended: 0 });
  expect(snap(g)).toEqual(before); // 看卡读数不落任何键、不动钱
  expect(ev(g, 'GAME.state.cross.orgpeople343')).toBeUndefined();
});

test('界面：两件事齐全、按钮够大、状态带字带形、文案只写游戏世界', () => {
  const g = fresh();
  const html = ev(g, 'orgPeopleCardHTML()');
  for (const s of ['部门间磨合', '人才梯队',
    '召集协调会 · 花 ¥10,000', '办培养计划 · 花 ¥20,000',
    '储备店长 16 人', '中心骨干 41 人',
    '■ 红·很紧', '▲ 黄·有点紧', '● 绿·厚实',
    'orgpeople-card', 'orgpeople-btn', 'data-orgpeople-coord', 'data-orgpeople-train']) {
    expect(html).toContain(s);
  }
  expect((html.match(/min-height:44px/g) || []).length).toBeGreaterThanOrEqual(3);
  expect(html).toMatch(/\d{4}年\d{1,2}月\d{1,2}日/);
  expect(html).not.toMatch(/第\s*\d+\s*天/);
  for (const bad of ['模型', '系数', '引擎', '状态机', 'LLM', '口径', '工作台皮肤',
    '单一出口', '差额认领', '懒种子', '残差', '指纹', '封顶', '架构']) {
    expect(html).not.toContain(bad);
  }
  expect(ev(g, 'GAME.state.cross.orgpeople343')).toBeUndefined();
});

test('磨合派生确定性：风格差两档比差一档紧、空岗单列、同一本账算两遍一样', () => {
  const g = fresh();
  const v1 = view(g), v2 = view(g);
  expect(v2.friction).toEqual(v1.friction); // 确定性，不掷骰
  const pairs = v1.friction.pairs;
  const stylePair = pairs.find(p => p.score === 30); // 保守×激进
  expect(stylePair).toBeTruthy();
  expect(stylePair.reasons.join('')).toContain('步子迈不到一块');
  // 自选一对差一档的（法务稳健 × 财务保守）只够摆出来、算还顺
  const r = J(g, `orgPeopleCoordinate({ pairA: 'law', pairB: 'fin' })`);
  expect(r.ok).toBe(true); // 差一档也谈得，默契照样管
  expect(r.score).toBe(12);
  // 空岗对子缘由写明没人拍板
  const g2 = fresh();
  const vacantPair = view(g2).friction.pairs.find(p => p.aVacant && p.bVacant);
  expect(vacantPair.note).toContain('没人拍板');
  // 两边都空着的对子请不来人谈，拒绝零副作用
  const before2 = snap(g2);
  const rv = J(g2, `orgPeopleCoordinate({ pairA: 'rnd', pairB: 'adm' })`);
  expect(rv.ok).toBe(false);
  expect(rv.reason).toBe('state');
  expect(rv.msg).toContain('先任命了人');
  expect(snap(g2)).toEqual(before2);
});

test('区域吃紧压到运营：吃紧时与运营对接的对子更紧、缘由写明', () => {
  const g = fresh();
  const calm = view(g).friction.pairs.find(p => p.a === 'fin' && p.b === 'ops');
  expect(calm.score).toBe(30); // 只有风格差
  ev(g, `orgRegionView = () => ({ totals: { tightRegions: ['华南'] } });`);
  const v = view(g);
  expect(v.friction.tightRegions).toEqual(['华南']);
  const opsPairs = v.friction.pairs.filter(p => p.a === 'ops' || p.b === 'ops');
  expect(opsPairs.length).toBeGreaterThan(0);
  expect(opsPairs[0].score).toBe(48); // 风格差30+区域吃紧18
  expect(opsPairs[0].note).toContain('区域督导吃紧');
  // 区域账读不到：明说暂缺、不硬算
  ev(g, `orgRegionView = () => { throw new Error('x'); };`);
  const v2 = view(g);
  expect(v2.friction.regionKnown).toBe(false);
  expect(v2.friction.missing).toContain('区域督导吃紧与否');
  expect(ev(g, 'orgPeopleCardHTML()')).toContain('暂缺');
  expect(ev(g, 'GAME.state.cross.orgpeople343')).toBeUndefined();
});

test('闭环补岗后空岗别扭消失：任命了人就不再算空着', () => {
  const g = fresh();
  const cand = J(g, 'orgLoopView()').candidates[0];
  expect(J(g, `orgLoopAppoint({ centerId: 'rnd', source: 'promote', empName: ${JSON.stringify(cand.name)} })`).ok).toBe(true);
  const v = view(g);
  const bothVacant = v.friction.pairs.filter(p => p.aVacant && p.bVacant);
  expect(bothVacant).toEqual([]); // 研发有人了，不再两边都空
  const rndPairs = v.friction.pairs.filter(p => p.a === 'rnd' || p.b === 'rnd');
  for (const p of rndPairs) {
    expect(p.note).not.toContain('产品研发中心负责人还空着');
  }
});

test('协调会：默认请最紧可谈的一对、真扣钱、默契管三十天、冷却三十天', () => {
  const g = fresh();
  const r = J(g, 'orgPeopleCoordinate({})');
  expect(r.ok).toBe(true);
  expect(r.cost).toBe(10000);
  expect(r.pairA).toBe('fin'); // 两边都空的那对跳过，请财务×投资
  expect(r.pairB).toBe('invest');
  expect(cash(g)).toBe(500000 - 10000);
  const v = view(g);
  expect(v.engaged).toBe(true);
  expect(v.coord.aName).toBe('财务管理中心');
  expect(v.coord.untilTxt).toMatch(/\d{4}年\d{1,2}月\d{1,2}日/);
  expect(v.log[0].text).toContain('召集协调会');
  expect(v.log[0].text).toMatch(/\d{4}年\d{1,2}月\d{1,2}日/);
  expect(ev(g, 'orgPeopleDelta()')).toBe(0.004);
  expect(ev(g, `orgPeopleSpeedFactor('ops')`)).toBe(1.004);
  const after = snap(g);
  const rc = J(g, 'orgPeopleCoordinate({})');
  expect(rc.ok).toBe(false);
  expect(rc.reason).toBe('cooldown');
  expect(rc.msg).toMatch(/\d{4}年\d{1,2}月\d{1,2}日/);
  expect(snap(g)).toEqual(after);
  adv(g, 29); // 默契最后一天、冷却还差一天
  expect(ev(g, 'orgPeopleDelta()')).toBe(0.004);
  expect(J(g, 'orgPeopleCoordinate({})').reason).toBe('cooldown');
  adv(g, 1); // 默契管满、冷却也满
  expect(view(g).coord).toBeNull();
  expect(ev(g, 'orgPeopleDelta()')).toBe(0);
  expect(J(g, 'orgPeopleTick()')).toEqual({ ended: 1 });
  expect(J(g, 'orgPeopleTick()')).toEqual({ ended: 0 }); // 重复日界不重复记
  expect(J(g, 'orgPeopleCoordinate({})').ok).toBe(true);
});

test('协调校验：选错对子、还顺的对子都不动钱不落键；各中心都顺时不花钱', () => {
  const g = fresh();
  const before = snap(g);
  const bad = [
    [`orgPeopleCoordinate({ pairA: '没有这个中心', pairB: 'ops' })`, 'none'],
    [`orgPeopleCoordinate({ pairA: 'ops', pairB: 'ops' })`, 'none'],
    [`orgPeopleCoordinate({ pairA: 'ops' })`, 'none'],
    // 财务×人力同为保守、都有人、区域不紧：还顺
    [`orgPeopleCoordinate({ pairA: 'fin', pairB: 'hr' })`, 'state'],
  ];
  for (const [code, reason] of bad) {
    const r = J(g, code);
    expect(r.ok).toBe(false);
    expect(r.reason).toBe(reason);
    expect(r.msg).toContain('钱一分没动');
  }
  expect(snap(g)).toEqual(before);
  expect(ev(g, 'GAME.state.cross.orgpeople343')).toBeUndefined();
  // 全员稳健、无空岗、区域从容：没有谈不拢的对子
  const g2 = fresh();
  ev(g2, `orgExecList = () => ${JSON.stringify(
    ['president', 'fin', 'hr', 'ops', 'scm', 'mkt', 'rnd', 'it', 'invest', 'law', 'aud', 'adm']
      .map(id => ({ centerId: id, name: '负责人', vacant: false, style: 'steady', styleLabel: '稳健' })))};`);
  expect(view(g2).friction.pairs).toEqual([]);
  expect(view(g2).friction.tightCount).toBe(0);
  expect(ev(g2, 'orgPeopleCardHTML()')).toContain('● 绿·还顺');
  const r2 = J(g2, 'orgPeopleCoordinate({})');
  expect(r2.ok).toBe(false);
  expect(r2.reason).toBe('state');
  expect(cash(g2)).toBe(500000);
  expect(ev(g2, 'GAME.state.cross.orgpeople343')).toBeUndefined();
});

test('培养计划：真扣钱管六十天、人数按名册记、冷却六十天', () => {
  const g = fresh();
  const r = J(g, 'orgPeopleTrain({})');
  expect(r.ok).toBe(true);
  expect(r.cost).toBe(20000);
  expect(r.reserve).toBe(16);
  expect(r.core).toBe(41);
  expect(r.rating).toBe('green');
  expect(cash(g)).toBe(500000 - 20000);
  const v = view(g);
  expect(v.train.untilTxt).toMatch(/\d{4}年\d{1,2}月\d{1,2}日/);
  expect(v.log[0].text).toContain('培养计划');
  expect(ev(g, 'orgPeopleDelta()')).toBe(0.004);
  expect(J(g, 'orgPeopleTrain({})').reason).toBe('cooldown');
  adv(g, 59); // 培养最后一天、冷却还差一天
  expect(ev(g, 'orgPeopleDelta()')).toBe(0.004);
  expect(J(g, 'orgPeopleTrain({})').reason).toBe('cooldown');
  adv(g, 1); // 管满六十天
  expect(view(g).train).toBeNull();
  expect(ev(g, 'orgPeopleDelta()')).toBe(0);
  expect(J(g, 'orgPeopleTick()')).toEqual({ ended: 1 });
  expect(J(g, 'orgPeopleTick()')).toEqual({ ended: 0 });
  expect(J(g, 'orgPeopleTrain({})').ok).toBe(true);
  expect(view(g).stats.trains).toBe(2);
  expect(view(g).stats.spentTotal).toBe(40000);
});

test('梯队只读派生：名册变人数跟着变、单薄时评级降、没人可培养被拦', () => {
  const g = fresh();
  // 储备店长走掉大半、骨干也走掉大半：评级跟着降
  ev(g, `EMP = EMP.filter((e, i) => i % 6 === 0);`);
  const v = view(g);
  expect(v.bench.reserve).toBeLessThan(16);
  expect(v.bench.core).toBeLessThan(41);
  expect(v.bench.rating.id).not.toBe('green');
  expect(v.bench.note).toContain('储备店长 ' + v.bench.reserve + ' 人');
  // 名册只剩普通员工：没人可培养
  const g2 = fresh();
  ev(g2, `EMP = EMP.filter(e => e.level === '初级' && e.dept !== 'ops');`);
  expect(view(g2).bench.reserve).toBe(0);
  expect(view(g2).bench.core).toBe(0);
  expect(view(g2).bench.rating.label).toBe('■ 红·单薄');
  const before2 = snap(g2);
  const r = J(g2, 'orgPeopleTrain({})');
  expect(r.ok).toBe(false);
  expect(r.reason).toBe('state');
  expect(snap(g2)).toEqual(before2);
  expect(ev(g2, 'GAME.state.cross.orgpeople343')).toBeUndefined();
});

test('两件叠加只经办事速度：自身截封顶百分之零点八，合并封顶正负百分之五', () => {
  const g = fresh();
  expect(J(g, 'orgPeopleCoordinate({})').ok).toBe(true);
  expect(J(g, 'orgPeopleTrain({})').ok).toBe(true);
  expect(ev(g, 'orgPeopleDelta()')).toBe(0.008); // 两件各0.4%，自身截到顶
  expect(ev(g, `orgPeopleSpeedFactor('ops')`)).toBe(1.008);
  expect(ev(g, `orgPeopleSpeedClaim('ops')`)).toBe(0.008);
  // 既有那几截已顶到上限：不再往上叠，差额为零不双计
  ev(g, `finLedger342SpeedFactor = () => 1.05;`);
  expect(ev(g, `orgPeopleSpeedFactor('ops')`)).toBe(1.05);
  expect(ev(g, `orgPeopleSpeedClaim('ops')`)).toBe(0);
  // 既有那几截在下限：这一截照常乘进去
  ev(g, `finLedger342SpeedFactor = () => 0.95;`);
  expect(ev(g, `orgPeopleSpeedFactor('ops')`))
    .toBe(Math.round(0.95 * 1.008 * 10000) / 10000);
  expect(ev(g, `orgPeopleSpeedClaim('ops')`))
    .toBe(Math.round((ev(g, `orgPeopleSpeedFactor('ops')`) - 0.95) * 10000) / 10000);
  // 真账合并：闭环会议加协调，两截都算、只算一遍
  const g2 = fresh();
  expect(J(g2, `orgLoopHoldMeeting({ topic: 'cost' })`).ok).toBe(true);
  expect(ev(g2, 'orgPeopleDelta()')).toBe(0);
  expect(ev(g2, `orgPeopleSpeedFactor('ops')`))
    .toBe(ev(g2, `finLedger342SpeedFactor('ops')`)); // 没办过恒等于既有截
  expect(J(g2, 'orgPeopleCoordinate({})').ok).toBe(true);
  expect(ev(g2, `orgPeopleSpeedFactor('ops')`))
    .toBe(Math.round(ev(g2, `finLedger342SpeedFactor('ops')`) * 1.004 * 10000) / 10000);
});

test('现金不够与大额门：被拦都不动钱不落键，老板确认后才办', () => {
  const g = fresh(5000);
  const before = snap(g);
  const rc = J(g, 'orgPeopleCoordinate({})');
  expect(rc.ok).toBe(false);
  expect(rc.reason).toBe('cash');
  expect(J(g, 'orgPeopleTrain({})').reason).toBe('cash');
  expect(snap(g)).toEqual(before);
  expect(ev(g, 'GAME.state.cross.orgpeople343')).toBeUndefined();
  const g2 = fresh();
  put(g2, 'governanceMajorExecuteGate', (kind, fee, opts) =>
    (opts && opts.founderConfirmed) ? null
      : { needFounderConfirm: true, reason: '这件大事须你亲手拍板' });
  const before2 = snap(g2);
  const rg = J(g2, 'orgPeopleTrain({})');
  expect(rg.ok).toBe(false);
  expect(rg.reason).toBe('gate');
  expect(rg.needFounderConfirm).toBe(true);
  expect(snap(g2)).toEqual(before2);
  expect(J(g2, 'orgPeopleTrain({ founderConfirmed: true })').ok).toBe(true);
  expect(cash(g2)).toBe(500000 - 20000);
});

test('读不到明说暂缺：高管账与名册不在场不编、两件事都被拦', () => {
  const g = createGame();
  load(g, 'org-people-ops.js'); // 不加载高管账、区域账与名册来源
  ev(g, 'GAME.state.money.cash = 500000;');
  const v = view(g);
  expect(v.friction.available).toBe(false);
  expect(v.friction.pairs).toEqual([]);
  expect(v.bench.available).toBe(false);
  expect(v.bench.reserve).toBeNull();
  expect(ev(g, 'orgPeopleDelta()')).toBe(0);
  expect(ev(g, `orgPeopleSpeedFactor('ops')`)).toBe(1);
  const html = ev(g, 'orgPeopleCardHTML()');
  expect(html).toContain('高管账暂缺');
  expect(html).toContain('暂缺');
  const r1 = J(g, 'orgPeopleCoordinate({})');
  expect(r1.ok).toBe(false);
  expect(r1.reason).toBe('missing');
  const r2 = J(g, 'orgPeopleTrain({})');
  expect(r2.ok).toBe(false);
  expect(r2.reason).toBe('missing');
  expect(cash(g)).toBe(500000);
  expect(ev(g, 'GAME.state.cross.orgpeople343')).toBeUndefined();
});

test('坏档清洗与读档强制覆盖：天文数收回界内、旧档删残留、防串档', () => {
  const g = fresh();
  expect(J(g, 'orgPeopleCoordinate({})').ok).toBe(true);
  ev(g, `orgPeopleRestore(JSON.parse('{"v":9,"__proto__":{"x":1},"lastCoordDay":99999,' +
    '"coord":{"pairA":"fin","pairB":"fin","day":1,"untilDay":999999},' +
    '"train":{"day":1,"untilDay":999999,"reserve":1e9,"core":1e9},' +
    '"stats":{"coords":1e9,"spentTotal":1e12},"log":"x","陌生字段":1}'));`);
  const st = J(g, 'GAME.state.cross.orgpeople343');
  const today = ev(g, 'GAME.state.time.day');
  expect(st.v).toBe(1);
  expect(st.lastCoordDay).toBeLessThanOrEqual(today);
  expect(st.coord).toBeNull(); // 同一个中心跟自己谈，丢掉
  expect(st.train.untilDay).toBeLessThanOrEqual(today + 59);
  expect(st.train.reserve).toBeLessThanOrEqual(100000);
  expect(st.stats.coords).toBeLessThanOrEqual(100000);
  expect(st.log).toEqual([]);
  expect(st['陌生字段']).toBeUndefined();
  expect(ev(g, '({}).x')).toBeUndefined(); // 原型没被污染
  expect(Math.abs(ev(g, 'orgPeopleDelta()'))).toBeLessThanOrEqual(0.008); // 坏档刷不出好处
  // 陌生对子同样丢掉
  ev(g, `orgPeopleRestore({ coord: { pairA: 'fin', pairB: '没有这个中心', day: ${today}, untilDay: ${today + 29} } });`);
  expect(J(g, 'GAME.state.cross.orgpeople343').coord).toBeNull();
  // 旧档没有这一格：残留删掉，回到没办过
  ev(g, 'orgPeopleRestore(undefined);');
  expect(ev(g, 'GAME.state.cross.orgpeople343')).toBeUndefined();
  expect(ev(g, 'orgPeopleDelta()')).toBe(0);
  expect(view(g).engaged).toBe(false);
  ev(g, 'orgPeopleRestore("坏档");');
  expect(ev(g, 'GAME.state.cross.orgpeople343')).toBeUndefined();
  expect(ev(g, 'orgPeopleRestore()')).toBeNull();
  // 正常存档读回：默契与培养都在
  const g2 = fresh();
  J(g2, 'orgPeopleCoordinate({})');
  J(g2, 'orgPeopleTrain({})');
  const saved = J(g2, 'GAME.state.cross.orgpeople343');
  ev(g, `orgPeopleRestore(${JSON.stringify(saved)});`);
  expect(view(g).coord.aName).toBe('财务管理中心');
  expect(view(g).train.reserve).toBe(16);
  expect(view(g).engaged).toBe(true);
  expect(ev(g, 'orgPeopleDelta()')).toBe(0.008);
});

test('台账与统计：两件办完花销记清、卡上带年月日与到期话', () => {
  const g = fresh();
  J(g, 'orgPeopleCoordinate({ pairA: "fin", pairB: "ops" })');
  J(g, 'orgPeopleTrain({})');
  const v = view(g);
  expect(v.stats).toEqual({ coords: 1, trains: 1, spentTotal: 30000 });
  expect(v.log.length).toBe(2);
  expect(v.log[0].text).toContain('¥20,000');
  expect(v.log[1].text).toContain('¥10,000');
  expect(v.log[1].text).toContain('财务管理中心');
  expect(v.log[1].text).toContain('运营管理中心');
  const html = ev(g, 'orgPeopleCardHTML()');
  expect(html).toContain('默契管到');
  expect(html).toContain('培养计划管到');
  expect(html).toContain('约快 0.8%');
  expect(html).toMatch(/协调会刚办过，\d{4}年\d{1,2}月\d{1,2}日之后再办/);
  // 只看卡不改账
  const before = snap(g);
  ev(g, 'orgPeopleCardHTML()');
  expect(snap(g)).toEqual(before);
});
