/* twin v2.63 · 接班人正式任命（组 2）：
 * 定级「可接班」才可任命副董事长 / 联席 CEO（二选一、只任命一人），
 * 交接仪式真花个人钱真耗时、期满正式在任并留档；未达门槛明示拒绝
 * 零副作用；重复任命拒绝，撤销收文书费且隔 90 天才能再任命；
 * 退居二线默认关零变化，开启只抬精力回落底线并封顶，可恢复亲政。
 * 全部费用只扣个人账，公司现金一分不动；旧档懒补齐、防串档。 */
import { test, expect } from 'vitest';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ev } from './harness.js';
import { createGameWithNewMods } from './newmods-harness.js';

const SANDBOX = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');

function fresh(companyCash = 1000000) {
  const g = createGameWithNewMods();
  runInContext(fs.readFileSync(path.join(SANDBOX, 'founder/founder.js'), 'utf8'), g, { filename: 'founder/founder.js' });
  runInContext(fs.readFileSync(path.join(SANDBOX, 'founder/founder2.js'), 'utf8'), g, { filename: 'founder/founder2.js' });
  runInContext(fs.readFileSync(path.join(SANDBOX, 'founder/founder-ui.js'), 'utf8'), g, { filename: 'founder/founder-ui.js' });
  ev(g, `GAME.state.money.cash = ${companyCash};`);
  return g;
}
const J = (g, code) => JSON.parse(ev(g, `JSON.stringify(${code})`));
const cash = g => ev(g, 'GAME.state.money.cash');
const bank = g => J(g, 'fdrOverview()').bankYuan;
const succ = g => J(g, 'fdr2SuccessionOverview()');
const day = g => ev(g, 'GAME.state.time.day');
const setDay = (g, d) => ev(g, `GAME.state.time.day = ${d};`);

/* 直接种一位已定级的培养候选人（孩子小满），其余传承账为空 */
function seedCandidate(g, grade = '可接班', extraSucc = '') {
  ev(g, `GAME.state.founderLife = {
    seq: 0, assets: [], debts: [], ledger: [], related: [], relatedWarnings: [],
    taxHist: [], bonusYears: {}, reputationHit: 0, lastTickDay: null, lastMonthlyKey: '',
    legacy: { will: null, gifts: [], trust: null, familyEquityPct: 0,
      succession: {
        plan: { startedDay: 100, planB: null, candidates: [
          { id: 'child-1', kind: 'child', refId: 'child-1', name: '小满', enrolledDay: 100,
            rotations: [], assessments: [{ day: 120, score: 88, grade: ${JSON.stringify(grade)} }],
            grade: ${JSON.stringify(grade)}, lastAssessDay: 120 } ] },
        charterExec: [], charterReviews: [], allocTarget: null, rebalanceHist: [],
        pilots: [], boardEvals: [], familyMeetings: [] ${extraSucc} } }
  };`);
}
function appointAndSettle(g, roleId = 'vice-chair') {
  const r = J(g, `fdr2AppointSuccessor("child-1", ${JSON.stringify(roleId)})`);
  expect(r.ok).toBe(true);
  setDay(g, r.effectiveDay);
  expect(succ(g).appointment.status).toBe('在任');
  return r;
}

test('默认开局零变化：没任命、退居二线关，查看不落键不动账，入口已挂上', () => {
  const g = fresh();
  const o = succ(g);
  expect(o.appointment).toBeNull();
  expect(o.appointmentHist).toEqual([]);
  expect(o.backstage).toMatchObject({ on: false, canToggle: false, energyFloor: 55 });
  expect(o.appointmentRoles.map(r => r.name)).toEqual(['副董事长', '联席 CEO']);
  const html = ev(g, 'fdr2SuccessionHTML()');
  expect(html).toContain('正式任命');
  expect(html).toContain('还没有人定级到「可接班」');
  expect(ev(g, 'GAME.state.founderLife')).toBeUndefined();
  expect(cash(g)).toBe(1000000);
  expect(bank(g)).toBe(1500000);
  expect(ev(g, 'typeof GAME.mut.founder.appointSuccessor')).toBe('function');
  expect(ev(g, 'typeof GAME.mut.founder.revokeSuccessorAppointment')).toBe('function');
  expect(ev(g, 'typeof GAME.mut.founder.setFounderBackstage')).toBe('function');
  expect(ev(g, 'FDRUI_READY')).toBe(true);
});

test('未达「可接班」明示拒绝零副作用；没人在任不能退居二线', () => {
  const g = fresh();
  seedCandidate(g, '接班梯队');
  const bankBefore = bank(g);
  const r = J(g, 'fdr2AppointSuccessor("child-1", "vice-chair")');
  expect(r.ok).toBe(false);
  expect(r.reason).toContain('还没到「可接班」');
  const badRole = J(g, 'fdr2AppointSuccessor("child-1", "chairman")');
  expect(badRole.ok).toBe(false);
  expect(badRole.reason).toContain('副董事长和联席 CEO');
  const bs = J(g, 'fdr2SetFounderBackstage(true)');
  expect(bs.ok).toBe(false);
  expect(bs.reason).toContain('还没有人正式任命在任');
  const o = succ(g);
  expect(o.appointment).toBeNull();
  expect(o.appointmentHist).toEqual([]);
  expect(o.backstage.on).toBe(false);
  expect(bank(g)).toBe(bankBefore);
  expect(cash(g)).toBe(1000000);
  expect(ev(g, 'GAME.state.founderLife.ledger.length')).toBe(0);
});

test('任命副董事长：仪式真扣个人账真耗时，期满懒结算在任并留档进档案', () => {
  const g = fresh();
  seedCandidate(g);
  ev(g, 'histRecords = []; histRecord = function (k, t, d, a) { histRecords.push({ k: k, t: t, d: d, a: a }); };');
  const bankBefore = bank(g);
  const today = day(g);
  const r = J(g, 'GAME.mut.founder.appointSuccessor("child-1", "vice-chair")');
  expect(r).toMatchObject({ ok: true, roleName: '副董事长', status: '交接中', feeYuan: 80000, ceremonyDays: 14, effectiveDay: today + 14 });
  expect(bank(g)).toBe(bankBefore - 80000);
  expect(cash(g)).toBe(1000000);
  expect(succ(g).appointment).toMatchObject({ candidateName: '小满', status: '交接中', daysLeft: 14 });
  // 交接中重复任命（换职也不行）、退居二线都拒绝，不再扣钱
  const again = J(g, 'fdr2AppointSuccessor("child-1", "co-ceo")');
  expect(again.ok).toBe(false);
  expect(again.reason).toContain('正在办出任副董事长的交接');
  expect(J(g, 'fdr2SetFounderBackstage(true)').ok).toBe(false);
  expect(bank(g)).toBe(bankBefore - 80000);
  // 还没到期看总览不提前在任；到期只看总览就交接完成，重复看不重复记
  setDay(g, r.effectiveDay - 1);
  expect(succ(g).appointment.status).toBe('交接中');
  setDay(g, r.effectiveDay);
  const o = succ(g);
  expect(o.appointment).toMatchObject({ status: '在任', completedDay: r.effectiveDay, daysLeft: 0 });
  expect(o.backstage.canToggle).toBe(true);
  succ(g);
  ev(g, 'fdr2SuccessionHTML()');
  const hist = succ(g).appointmentHist;
  expect(hist.map(e => e.action)).toEqual(['任命', '交接完成']);
  expect(bank(g)).toBe(bankBefore - 80000); // 交接完成不再扣钱
  expect(cash(g)).toBe(1000000);
  const records = J(g, 'histRecords');
  expect(records.map(x => x.t)).toEqual(['任命小满出任副董事长', '小满正式出任副董事长']);
  const html = ev(g, 'fdr2SuccessionHTML()');
  expect(html).toContain('已经正式出任副董事长');
  expect(html).toContain('data-fdr-act="succ-backstage-on"');
  expect(html).toContain('data-fdr-act="succ-revoke-appointment"');
});

test('联席 CEO 门槛与价码：个人账户不够拒绝零副作用，够了仪式 12 万 / 21 天', () => {
  const g = fresh();
  seedCandidate(g);
  ev(g, 'capState().accounts.founder.bankC = 10000000;'); // 个人账户只剩 ¥100,000
  const short = J(g, 'fdr2AppointSuccessor("child-1", "co-ceo")');
  expect(short.ok).toBe(false);
  expect(short.reason).toContain('个人账户余额不够');
  expect(succ(g).appointment).toBeNull();
  expect(bank(g)).toBe(100000);
  expect(cash(g)).toBe(1000000);
  ev(g, 'capState().accounts.founder.bankC = 150000000;');
  const today = day(g);
  const r = J(g, 'fdr2AppointSuccessor("child-1", "co-ceo")');
  expect(r).toMatchObject({ ok: true, roleName: '联席 CEO', feeYuan: 120000, ceremonyDays: 21, effectiveDay: today + 21 });
  expect(bank(g)).toBe(1500000 - 120000);
  expect(cash(g)).toBe(1000000);
  const html = ev(g, 'fdr2SuccessionHTML()');
  expect(html).toContain('正在办出任联席 CEO的权力交接');
});

test('退居二线开关：只抬精力回落底线封顶 70，恢复亲政后照常回落，不动两本账', () => {
  const g = fresh();
  seedCandidate(g);
  appointAndSettle(g);
  const bankBefore = bank(g);
  const on = J(g, 'GAME.mut.founder.setFounderBackstage(true)');
  expect(on).toMatchObject({ ok: true, on: true, energyFloor: 70 });
  expect(J(g, 'fdr2SetFounderBackstage(true)').ok).toBe(false); // 重复开拒绝
  expect(succ(g).backstage.note).toContain('日常决策由小满代行');
  // 精力 60，退居二线 30 天后养回底线 70 封顶（亲政只会回落到 55）
  ev(g, `GAME.state.founderLife.life.energy = 60; GAME.state.founderLife.life.lastTickDay = ${day(g)};`);
  J(g, `fdr2Tick(${day(g) + 30})`);
  setDay(g, day(g) + 30);
  expect(ev(g, 'GAME.state.founderLife.life.energy')).toBe(70);
  const off = J(g, 'fdr2SetFounderBackstage(false)');
  expect(off).toMatchObject({ ok: true, on: false, energyFloor: 55 });
  ev(g, `GAME.state.founderLife.life.lastTickDay = ${day(g)};`);
  J(g, `fdr2Tick(${day(g) + 30})`);
  setDay(g, day(g) + 30);
  expect(ev(g, 'GAME.state.founderLife.life.energy')).toBe(55);
  expect(succ(g).appointmentHist.map(e => e.action)).toEqual(['任命', '交接完成', '退居二线', '恢复亲政']);
  expect(bank(g)).toBe(bankBefore); // 开关本身不收费
  expect(cash(g)).toBe(1000000);
});

test('撤销任命：收文书费、退居二线随之关、隔 90 天才能再任命', () => {
  const g = fresh();
  seedCandidate(g);
  expect(J(g, 'fdr2RevokeSuccessorAppointment()').ok).toBe(false); // 没任命无从撤销
  appointAndSettle(g);
  J(g, 'fdr2SetFounderBackstage(true)');
  const bankBefore = bank(g);
  const today = day(g);
  const r = J(g, 'GAME.mut.founder.revokeSuccessorAppointment()');
  expect(r).toMatchObject({ ok: true, feeYuan: 20000, wasStatus: '在任', backstageOff: true, nextAppointDay: today + 90 });
  expect(bank(g)).toBe(bankBefore - 20000);
  expect(cash(g)).toBe(1000000);
  const o = succ(g);
  expect(o.appointment).toBeNull();
  expect(o.backstage.on).toBe(false);
  const early = J(g, 'fdr2AppointSuccessor("child-1", "co-ceo")');
  expect(early.ok).toBe(false);
  expect(early.reason).toContain('隔满 90 天再任命');
  expect(bank(g)).toBe(bankBefore - 20000);
  setDay(g, today + 90);
  const again = J(g, 'fdr2AppointSuccessor("child-1", "co-ceo")');
  expect(again).toMatchObject({ ok: true, roleName: '联席 CEO', feeYuan: 120000 });
  expect(cash(g)).toBe(1000000);
});

test('旧档懒补齐与防串档：无任命字段补空、写坏的丢弃、在任+退居二线原样保留', () => {
  // 旧档（v2.62 形状，没有 appointment/backstage）查看不报错、默认关
  const g = fresh();
  seedCandidate(g);
  const o = succ(g);
  expect(o.appointment).toBeNull();
  expect(o.backstage).toMatchObject({ on: false, energyFloor: 55 });
  // 写坏的任命（职位不存在）+ 退居二线开着：整条丢弃、开关回关，不串档
  seedCandidate(g, '可接班', `, appointment: { candidateId: 'child-1', candidateName: '小满', roleId: 'chairman', status: '在任', appointedDay: 150, effectiveDay: 164 },
    backstage: { on: true, sinceDay: 165 }, appointmentHist: '坏了', lastRevokeDay: '坏了'`);
  const o2 = succ(g);
  expect(o2.appointment).toBeNull();
  expect(o2.backstage.on).toBe(false);
  expect(o2.appointmentHist).toEqual([]);
  // 真任命存档往返：序列化后塞进新局，任命与退居二线原样回来
  const g2 = fresh();
  seedCandidate(g2);
  appointAndSettle(g2, 'co-ceo');
  J(g2, 'fdr2SetFounderBackstage(true)');
  const saved = ev(g2, 'JSON.stringify(GAME.state.founderLife)');
  const g3 = fresh();
  ev(g3, `GAME.state.founderLife = ${saved};`);
  const o3 = succ(g3);
  expect(o3.appointment).toMatchObject({ candidateName: '小满', roleName: '联席 CEO', status: '在任' });
  expect(o3.backstage).toMatchObject({ on: true, energyFloor: 70 });
  expect(o3.appointmentHist.map(e => e.action)).toEqual(['任命', '交接完成', '退居二线']);
});

test('财富传承页按钮：够格者两个职位都可点，文案只写游戏世界的事', () => {
  const g = fresh();
  seedCandidate(g);
  const html = ev(g, 'fdr2SuccessionHTML()');
  expect(html).toContain('小满 · 可接班');
  expect(html).toContain('data-fdr-act="succ-appoint"');
  expect(html).toContain('data-fdr-role="vice-chair"');
  expect(html).toContain('data-fdr-role="co-ceo"');
  expect(html).toContain('任命副董事长');
  expect(html).toContain('任命联席 CEO');
  expect(html).not.toMatch(/状态机|决策引擎|规则引擎|模型口径|工作台皮肤|LLM|GOAP/);
});
