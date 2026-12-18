/* twin v4.43 · 员工状态（staff443.js）阶段二一步：
 * 总部卡逐店/逐人摆岗位、技能熟练、班次排班、疲劳与
 * 离职风险，只读现账（各店在岗名单/总部名册/本月工资
 * 流水/近七天离职记数）；每人上了几小时、请假账现账
 * 没有就逐项明说暂缺不编数。人手状态→出餐→营收只摆
 * 现账对照不编因果数。亲手二选一安排轮休/组织培训
 * （两步确认、公司现金 misc 一处出口留单号 LO/PE、隔
 * 三十天、拒绝零副作用）；一个月回看只对照不归因。 */
import { test, expect } from 'vitest';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createGame, ev } from './harness.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const load = (g, f) => runInContext(fs.readFileSync(path.join(SB, f), 'utf8'), g, { filename: f });
function J(g, code) { return JSON.parse(ev(g, `JSON.stringify(${code})`)); }

/* 游戏日 214 = 2026年12月3日。天河店在岗 6 人：3 人累
 * 到要轮休（疲劳 78/85/72）、2 人手艺还没练熟（52/45
 * 分）、1 人满意度 34 分贴着走人线、1 人逐项没记；
 * 北京1店 4 人都还稳；深圳店在岗名单暂缺；旧店装修
 * 中不进合算。昨日天河店等出餐平均 16 分钟、慢单 8
 * 单、离职 1 人。本月堂食营收 ¥300,000、工资流水
 * ¥80,000（组织办事那笔人工科目不算工资）。总部名册
 * 在职 3 人（1 人离职风险高）、离职 1 人。安排轮休
 * 底钱 ¥900+每位累人 ¥120×3=¥1,260；组织培训底钱
 * ¥1,200+每位手生 ¥180×2=¥1,560。 */
function fresh() {
  const g = createGame();
  load(g, 'ledger.js');
  load(g, 'staff443.js');
  ev(g, `
  GAME.state.time.day = 214; gDay = 214;
  GAME.state.money.cash = 500000;
  GAME.state.stores.list = [
    { id: 1, name: '行无疆·天河店', city: '广州', zone: '天河',
      status: '营业中', staff: 6,
      lastDay: { revenue: 8600, orders: 240 } },
    { id: 2, name: '行无疆·北京1店', city: '北京', zone: '三里屯',
      status: '营业中', staff: 4,
      lastDay: { revenue: 4800, orders: 150 } },
    { id: 3, name: '行无疆·深圳店', city: '深圳', zone: '海岸城',
      status: '营业中', staff: 5,
      lastDay: { revenue: 6000, orders: 180 } },
    { id: 4, name: '行无疆·广州旧店', city: '广州', zone: '客村',
      status: '装修中', staff: 10,
      lastDay: { revenue: 3000, orders: 90 } } ];
  GAME.state.sim2 = GAME.state.sim2 || {};
  GAME.state.sim2.emp3 = {
    seeded: true,
    staff: {
      1: [
        { id: 'e1-0', role: 'manager', name: '陈店长', skill: 82,
          fatigue: 40, shift: 'early', satisfaction: 72, state: 'idle' },
        { id: 'e1-1', role: 'chef', name: '厨师 01', skill: 88,
          fatigue: 78, shift: 'late', satisfaction: 58,
          state: 'cooking', dishesDone: 12 },
        { id: 'e1-2', role: 'chef', name: '厨师 02', skill: 52,
          fatigue: 85, shift: 'early', satisfaction: 34, state: 'resting' },
        { id: 'e1-3', role: 'cashier', name: '收银 01', skill: 65,
          fatigue: 30, shift: 'late', satisfaction: 70, state: 'idle' },
        { id: 'e1-4', role: 'server', name: '服务员 01', skill: 45,
          fatigue: 72, shift: 'late', satisfaction: 49,
          state: 'serving', hireDay: 212, salaryYuan: 4500 },
        { id: 'e1-5', role: 'server', name: '服务员 02', state: 'idle' } ],
      2: [
        { id: 'e2-0', role: 'manager', name: '王店长', skill: 85,
          fatigue: 35, shift: 'early', satisfaction: 75, state: 'idle' },
        { id: 'e2-1', role: 'chef', name: '厨师 01', skill: 80,
          fatigue: 45, shift: 'early', satisfaction: 70, state: 'cooking' },
        { id: 'e2-2', role: 'cashier', name: '收银 01', skill: 72,
          fatigue: 28, shift: 'late', satisfaction: 68, state: 'idle' },
        { id: 'e2-3', role: 'server', name: '服务员 01', skill: 70,
          fatigue: 42, shift: 'late', satisfaction: 66, state: 'serving' } ]
    },
    dayStats: { 213: {
      1: { fulfilSumMin: 1600, fulfilN: 100, slowOrders: 8, quits: 1 },
      2: { fulfilSumMin: 900, fulfilN: 100, slowOrders: 0, quits: 0 } } }
  };
  GAME.state.employees.list = [
    { name: '甲', dept: 'ops', pos: '运营经理', status: '在职', risk: '高' },
    { name: '乙', dept: 'fin', pos: '会计', status: '在职', risk: '低' },
    { name: '丙', dept: 'hr', pos: '招聘专员', status: '试用期', risk: '中' },
    { name: '丁', dept: 'ops', pos: '督导', status: '离职', risk: '低' } ];
  GAME.state.money.journal = [
    { day: 212, acct: 'rev_store', amountC: 20000000,
      memo: '门店营收 行无疆·天河店', bizRef: { type: 'store', id: 1 } },
    { day: 212, acct: 'rev_store', amountC: 10000000,
      memo: '门店营收 行无疆·北京1店', bizRef: { type: 'store', id: 2 } },
    { day: 213, acct: 'labor', amountC: -8000000,
      memo: '发薪单据 PAY-2026-12', bizRef: { type: 'payroll', id: 'PAY-2026-12' } },
    { day: 213, acct: 'labor', amountC: -500000,
      memo: '组织办事跑动费', bizRef: { type: 'orgstaff335', id: 'hq' } } ];`);
  return g;
}
const snap = g => J(g, `({ cash: GAME.state.money.cash,
  journal: GAME.state.money.journal, stores: GAME.state.stores.list,
  emp3: GAME.state.sim2.emp3, roster: GAME.state.employees.list,
  s443: (GAME.state.cross && GAME.state.cross.staff443) || null })`);
const hasKey = g => ev(g, '!!(GAME.state.cross && GAME.state.cross.staff443)');
function adv(g, n) { ev(g, `gDay += ${n}; GAME.state.time.day = gDay;`); }

test('逐店逐人读现账：岗位手艺班次疲劳离职风险，工时请假暂缺明说，只看不落键', () => {
  const g = fresh();
  const before = snap(g);
  const v = J(g, 'staff443View()');
  expect(v.known).toBe(true);
  expect(v.dateTxt).toBe('2026年12月3日');
  expect(v.group).toMatchObject({ openCount: 3, peopleStores: 2,
    unknownPeopleStores: 1, peopleTotal: 10, tiredTotal: 3,
    lowSkillTotal: 2, quitRiskTotal: 1, restingTotal: 1,
    wageYuan: 80000, revYuan: 300000, recentQuits: 1,
    rosterActive: 3, rosterLeft: 1, rosterHighRisk: 1 });
  const tianhe = v.rows.find(r => r.id === '1');
  expect(tianhe).toMatchObject({ people: 6, tired: 3, lowSkill: 2,
    quitRisk: 1, early: 2, late: 3, shiftUnknown: 1,
    fulfilAvgMin: 16, slowOrders: 8 });
  const shenzhen = v.rows.find(r => r.id === '3');
  expect(shenzhen.people).toBeNull();
  expect(shenzhen.missing.join('')).toContain('暂缺');
  expect(v.sel.id).toBe('1');
  expect(v.sel.peopleList.length).toBe(6);
  const chef2 = v.sel.peopleList.find(p => p.name === '厨师 02');
  expect(chef2).toMatchObject({ roleName: '厨师', skill: 52,
    fatigue: 85, shiftName: '早班', satisfaction: 34, quitRisk: true });
  expect(chef2.line).toContain('还在练');
  expect(chef2.line).toContain('累透了');
  const blank = v.sel.peopleList.find(p => p.name === '服务员 02');
  expect(blank.skill).toBeNull();
  expect(blank.line).toContain('暂缺');
  expect(v.chain.map(s => s.key)).toEqual(['people', 'serving', 'revenue']);
  const chainText = v.chain.map(s => s.text).join('');
  expect(chainText).toContain('等出餐');
  expect(chainText).toContain('不都算到人手头上');
  expect(v.missing.join('')).toContain('请假');
  expect(v.missing.join('')).toContain('暂缺');
  expect(v.steps.rest).toMatchObject(
    { can: true, baseYuan: 900, subYuan: 360, totalYuan: 1260 });
  expect(v.steps.train).toMatchObject(
    { can: true, baseYuan: 1200, subYuan: 360, totalYuan: 1560 });
  const html = ev(g, 'staff443CardHTML()');
  expect(html).toContain('员工状态');
  expect(html).toContain('安排轮休');
  expect(html).toContain('组织培训');
  expect(html).toContain('厨师 02');
  expect(html).toContain('min-height:44px');
  expect(html).toContain('data-e443-act');
  expect(html).not.toMatch(/引擎|模型|状态机|出口|系数|字段|数据字典|统一ID|ID系统|满意度模型/);
  expect(hasKey(g)).toBe(false);
  expect(snap(g)).toEqual(before);
});

test('账暂缺与人没事都不花钱：名单暂缺、没人累没人手生时两件都办不了', () => {
  const g = fresh();
  ev(g, `GAME.state.stores.list = null;
    GAME.state.sim2.emp3 = null;
    GAME.state.employees.list = null;
    GAME.state.money.journal = null;`);
  const v = J(g, 'staff443View()');
  expect(v.known).toBe(false);
  expect(v.missing.join('')).toContain('暂缺');
  expect(v.steps.rest.can).toBe(false);
  expect(v.steps.train.can).toBe(false);
  expect(J(g, `staff443Help('rest')`).ok).toBe(false);
  expect(J(g, `staff443Help('train', true)`).ok).toBe(false);
  expect(hasKey(g)).toBe(false);
  const g2 = fresh();
  ev(g2, `GAME.state.sim2.emp3.staff[1].forEach(p => {
      p.fatigue = 30; p.skill = 80; p.satisfaction = 72; });`);
  const v2 = J(g2, 'staff443View()');
  expect(v2.group.tiredTotal).toBe(0);
  expect(v2.group.lowSkillTotal).toBe(0);
  expect(v2.steps.rest.can).toBe(false);
  expect(v2.steps.train.can).toBe(false);
  expect(J(g2, `staff443Help('rest')`).msg).toContain('不用');
  expect(hasKey(g2)).toBe(false);
});

test('二选一：先问、样子变了拒绝、确认真扣现金一处留单号，冷却防双计，一个月回看', () => {
  const g = fresh();
  const before = snap(g);
  expect(J(g, `staff443Help('rest', true)`).ok).toBe(false); /* 没先问 */
  const ask = J(g, `staff443Help('rest')`);
  expect(ask.ok).toBe(false);
  expect(ask.needConfirm).toBe(true);
  expect(ask.totalYuan).toBe(1260);
  expect(hasKey(g)).toBe(false);
  expect(snap(g)).toEqual(before);
  ev(g, 'GAME.state.sim2.emp3.staff[1][0].fatigue = 75;');
  const drift = J(g, `staff443Help('rest', true)`);
  expect(drift.ok).toBe(false);
  expect(drift.needConfirm).toBe(true);
  expect(ev(g, 'GAME.state.money.cash')).toBe(500000);
  ev(g, 'GAME.state.sim2.emp3.staff[1][0].fatigue = 40;');
  J(g, `staff443Help('rest')`);
  const r = J(g, `staff443Help('rest', true)`);
  expect(r.ok).toBe(true);
  expect(r.docNo).toBe('LO-20261203-001');
  expect(ev(g, 'GAME.state.money.cash')).toBe(500000 - 1260);
  const journal = J(g, 'GAME.state.money.journal');
  const hit = journal.find(e => String(e.memo || '').includes(r.docNo));
  expect(hit.acct).toBe('misc');
  expect(hit.amountC).toBe(-126000);
  expect(hit.bizRef).toEqual({ type: 'staff443', id: 'hq' });
  expect(hit.memo).toContain('安排轮休');
  /* 干预钱不进工资流水重复算，在岗名单不被这张卡改 */
  expect(J(g, 'staff443View()').group.wageYuan).toBe(80000);
  expect(J(g, 'GAME.state.sim2.emp3.staff[1][1].fatigue')).toBe(78);
  const again = J(g, `staff443Help('train')`);
  expect(again.ok).toBe(false);
  expect(again.msg).toContain('2027年1月2日');
  expect(J(g, `staff443Help('rest', true)`).ok).toBe(false);
  expect(ev(g, 'GAME.state.money.cash')).toBe(500000 - 1260);
  adv(g, 30);
  const v = J(g, 'staff443View()');
  expect(v.review.recent.count).toBe(0);
  expect(v.review.earlier.count).toBe(1);
  expect(v.history[0].due).toBe(true);
  expect(v.history[0].tiredBefore).toBe(3);
  expect(v.history[0].text).toContain('不都算到这一笔头上');
  J(g, `staff443Act('train')`);
  const r2 = J(g, `staff443Act('train', null, true)`);
  expect(r2.ok).toBe(true);
  expect(r2.docNo).toBe('PE-20270102-002');
  expect(r2.totalYuan).toBe(1560);
});

test('大额过重大事项核对：没确认一分不动；现金不够整笔不动', () => {
  const g = fresh();
  ev(g, `governanceMajorExecuteGate = function () {
    return { needFounderConfirm: true, reason: '这件大事须你亲手拍板' }; };`);
  J(g, `staff443Help('train')`);
  const r = J(g, `staff443Help('train', true)`);
  expect(r.ok).toBe(false);
  expect(r.reason).toBe('gate');
  expect(ev(g, 'GAME.state.money.cash')).toBe(500000);
  expect(hasKey(g)).toBe(false);
  const g2 = fresh();
  const before = snap(g2);
  ev(g2, 'GAME.state.money.cash = 100;');
  J(g2, `staff443Help('rest')`);
  expect(J(g2, `staff443Help('rest', true)`).ok).toBe(false);
  ev(g2, 'GAME.state.money.cash = 500000;');
  expect(J(g2, `staff443Help('bogus')`).ok).toBe(false);
  expect(snap(g2)).toEqual(before);
});

test('读档清洗：假记录挤不掉真记录，凭证重建，已退回不复活，旧档清残留', () => {
  const g = fresh();
  J(g, `staff443Help('rest')`);
  const r = J(g, `staff443Help('rest', true)`);
  expect(r.ok).toBe(true);
  const saved = J(g, 'GAME.state.cross.staff443');
  const fake = { ...saved.entries[0], docNo: 'LO-20261203-777', seqNo: 777 };
  ev(g, `staff443Restore(${JSON.stringify({ ...saved,
    entries: [fake, ...saved.entries] })})`);
  const v = J(g, 'staff443View()');
  expect(v.history[0].docNo).toBe('LO-20261203-001');
  expect(v.history.some(e => e.docNo === 'LO-20261203-777')).toBe(false);
  ev(g, `staff443Restore({ v: 1, seq: 0, engagedDay: 214, entries: [] })`);
  expect(J(g, 'staff443View()').history[0].docNo).toBe('LO-20261203-001');
  expect(J(g, `staff443Help('train')`).msg).toContain('2027年1月2日');
  ev(g, `GAME.state.money.journal.push({ day: 214, acct: 'misc',
    amountC: 126000, memo: '办事费退回（单号 LO-20261203-001）',
    bizRef: { type: 'staff443', id: 'hq' } });`);
  ev(g, `staff443Restore({ v: 1, seq: 0, engagedDay: 214, entries: [] })`);
  expect(J(g, 'staff443View()').history.length).toBe(0);
  ev(g, 'staff443Restore(undefined)');
  expect(hasKey(g)).toBe(false);
});
