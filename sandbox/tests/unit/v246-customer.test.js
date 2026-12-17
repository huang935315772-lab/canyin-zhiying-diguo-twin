/* twin v2.46 · 顾客深化二期：常客样子与对客活动 / 投诉跟到底 / 体验官
 * （sandbox/customer/customers.js deep 域 + cust2.js 每类客人结账拆分
 * + cust2-ui.js 常客样子一行）。日推进入口 custDeepDayTick(day)，
 * 本文件直接调用它（日界接线由集成组做）。 */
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

function fresh() {
  const g = createGame();
  load(g, 'customer/cust2-ui.js');
  load(g, 'customer/customers.js');
  load(g, 'member/member.js');
  load(g, 'customer/cust2.js');
  ev(g, `GAME.state.stores.list = [
    { id: 1, name: '行无疆·广州1店', city: '广州', zone: '珠江新城', kind: '粤菜', lat: 23.117, lng: 113.325, health: 90, rating: 4.4, seats: 80, staff: 16, status: '营业中' },
    { id: 2, name: '行无疆·客村店', city: '广州', zone: '客村商圈', kind: '快餐', lat: 23.095, lng: 113.317, health: 88, rating: 4.2, seats: 60, staff: 12, status: '营业中' }
  ];
  GAME.state.money.cash = 2000000;
  custState();`);
  return g;
}

test('默认零变化：没办活动没招体验官时，日推进不扣钱、不发冲击', () => {
  const g = fresh();
  const before = cash(g);
  ev(g, 'custDeepDayTick(214); custDeepDayTick(215); custDeepDayTick(215);');
  expect(cash(g)).toBe(before);
  expect(J(g, 'GAME.state.customers.deep.campaigns')).toEqual([]);
  expect(J(g, 'GAME.state.customers.deep.tasters')).toEqual([]);
  expect(ev(g, 'GAME.state.customers.pending.length')).toBe(0);
  expect(ev(g, 'custSegCampaignTargetAdj(GAME.state.stores.list[0], "office")')).toBe(0);
});

test('常客样子：频次、每单花多少、堂食外卖占比都读近一周真实结账', () => {
  const g = fresh();
  ev(g, `GAME.state.sim2 = { cust: { dayStats: { 214: { 1: {
    arrivedBySeg: { office: 120, student: 20, family: 40, tourist: 10 },
    paidBySeg: { office: 100, student: 15, family: 35, tourist: 8 },
    revCBySeg: { office: 650000, student: 45000, family: 280000, tourist: 72000 },
    channelBySeg: { office: { dine: 55, deliv: 40, takeaway: 5 } },
    arrived: 190, paid: 158, lost: 5 } } } } };`);
  const prof = J(g, 'custSegProfile(1)');
  const office = prof.rows.find(r => r.seg === 'office');
  expect(office.paid7).toBe(100);
  expect(office.perDay).toBe(100);
  expect(office.ticket).toBe(65);
  expect(office.channel).toEqual({ dine: 55, deliv: 40, takeaway: 5 });
  expect(office.pref).toContain('出餐快');
  expect(office.share).toBeGreaterThan(0.4);
  // cust2 同一笔结账拆到这类客人身上，与总数同源
  ev(g, `globalThis.SIM = { _sim2: function () { return GAME.state.sim2; } }; _cust2NotePaid(214, 1, 'office', 6800, 'deliv')`);
  const ds = J(g, '_cust2DayStat(214, 1)');
  expect(ds.revCBySeg.office).toBe(650000 + 6800);
  expect(ds.channelBySeg.office.deliv).toBe(41);
  expect(ds.revC).toBe(6800); // 总数只记这一笔，拆分与总数同源
});

test('对客活动：真扣钱、印象只涨这类客人、会员那份不动，重复办与现金不够都拒', () => {
  const g = fresh();
  expect(ev(g, 'custApplyCampaign()')).toBe(false); // 无参旧守卫
  const shareBefore = ev(g, `GAME.sel.memberShare(1, 'office')`);
  const before = cash(g);
  const r = J(g, `custApplyCampaign(1, 'office')`);
  expect(r.ok).toBe(true);
  expect(r.cost).toBe(80 * 80);
  expect(cash(g)).toBe(before - r.cost);
  const pend = J(g, `GAME.state.customers.pending.filter(p => p.kind === 'segCampaign')`);
  expect(pend).toHaveLength(1);
  expect(pend[0].seg).toBe('office');
  expect(pend[0].delta).toBeCloseTo(2.5, 5);
  expect(ev(g, 'custSegCampaignTargetAdj(GAME.state.stores.list[0], "office")')).toBe(2);
  expect(ev(g, 'custSegCampaignTargetAdj(GAME.state.stores.list[0], "student")')).toBe(0);
  expect(ev(g, `GAME.sel.memberShare(1, 'office')`)).toBe(shareBefore);
  expect(J(g, `custApplyCampaign(1, 'office')`).ok).toBe(false);
  ev(g, 'GAME.state.money.cash = 10');
  expect(J(g, `custApplyCampaign(1, 'student')`).ok).toBe(false);
  expect(ev(g, `custSegCampaignOf(1, 'student')`)).toBe(null);
});

test('对客活动到期收尾，隔一周才能再办一轮', () => {
  const g = fresh();
  const r = J(g, `custApplyCampaign(1, 'family')`);
  ev(g, 'custDeepDayTick(214)');
  ev(g, `custDeepDayTick(${r.endDay + 1})`);
  expect(ev(g, `GAME.state.customers.deep.campaigns[0].status`)).toBe('已结束');
  expect(ev(g, 'custSegCampaignTargetAdj(GAME.state.stores.list[0], "family")')).toBe(0);
  // 游戏内日子还停在 214，冷却按活动结束日算时先把日子拨到结束次日
  ev(g, `GAME.state.time.day = ${r.endDay + 1}`);
  expect(J(g, `custApplyCampaign(1, 'family')`).ok).toBe(false);
  ev(g, `GAME.state.time.day = ${r.endDay + 7}`);
  expect(J(g, `custApplyCampaign(1, 'family')`).ok).toBe(true);
});

test('投诉分要紧程度定期限，补偿真扣且只回补出事那类客人', () => {
  const g = fresh();
  const c1 = J(g, `custAddComplaint(1, 'family', '食安投诉', 214)`);
  const c2 = J(g, `custAddComplaint(1, 'office', '差评', 214)`);
  expect(c1.grade).toBe(3); expect(c1.dueDay).toBe(215);
  expect(c2.grade).toBe(1); expect(c2.dueDay).toBe(217);
  const before = cash(g);
  const r = J(g, `custComplaintCompensate('${c1.id}')`);
  expect(r.ok).toBe(true); expect(r.amount).toBe(200);
  expect(cash(g)).toBe(before - 200);
  const after = J(g, `GAME.state.customers.complaints.find(c => c.id === '${c1.id}')`);
  expect(after.handled).toBe(true);
  expect(after.followup).toBe('待回访');
  expect(after.followupDue).toBe(216);
  const pend = J(g, `GAME.state.customers.pending.filter(p => p.kind === 'complaintComp')`);
  expect(pend).toHaveLength(1);
  expect(pend[0].seg).toBe('family');
  expect(J(g, `custComplaintCompensate('${c1.id}')`).ok).toBe(false); // 不重复补
  expect(cash(g)).toBe(before - 200);
});

test('回访确认：满意才算完，不满意重新打开并换更高一层盯着', () => {
  const g = fresh();
  const c1 = J(g, `custAddComplaint(1, 'office', '差评', 214)`);
  const c2 = J(g, `custAddComplaint(1, 'student', '配送差评', 214)`);
  ev(g, `custHandleComplaint('${c1.id}', 'reply'); custHandleComplaint('${c2.id}', 'coupon');`);
  expect(J(g, `custComplaintFollowup('${c1.id}', true)`).ok).toBe(true);
  expect(ev(g, `GAME.state.customers.complaints.find(c => c.id === '${c1.id}').followup`)).toBe('已确认满意');
  const r = J(g, `custComplaintFollowup('${c2.id}', false)`);
  expect(r.ok).toBe(true); expect(r.stage).toBe(1);
  const after = J(g, `GAME.state.customers.complaints.find(c => c.id === '${c2.id}')`);
  expect(after.handled).toBe(false);
  expect(after.followup).toBe('客人仍不满意');
  const pend = J(g, `GAME.state.customers.pending.filter(p => p.kind === 'complaintReopen')`);
  expect(pend).toHaveLength(1);
  expect(pend[0].delta).toBeLessThan(0);
});

test('投诉拖过期限：换人盯着并留待办，拖得更久印象再跌一截（只跌一次）', () => {
  const g = fresh();
  const c = J(g, `custAddComplaint(1, 'family', '卫生投诉', 214)`); // 要紧，期限 216
  ev(g, 'custDeepDayTick(214); custDeepDayTick(217);');
  let after = J(g, `GAME.state.customers.complaints.find(x => x.id === '${c.id}')`);
  expect(after.stage).toBe(1);
  expect(ev(g, `GAME.state.customers.pending.filter(p => p.kind === 'complaintOverdue').length`)).toBe(0);
  ev(g, 'custDeepDayTick(219); custDeepDayTick(220);');
  after = J(g, `GAME.state.customers.complaints.find(x => x.id === '${c.id}')`);
  expect(after.deepImpulse).toBe(true);
  const pend = J(g, `GAME.state.customers.pending.filter(p => p.kind === 'complaintOverdue')`);
  expect(pend).toHaveLength(1);
  expect(pend[0].seg).toBe('family');
  expect(pend[0].delta).toBeLessThan(0);
});

test('同一种毛病近两周犯了三次，单独拎出来提醒', () => {
  const g = fresh();
  ev(g, `custAddComplaint(1, 'office', '出餐慢', 212);
         custAddComplaint(1, 'student', '出餐慢', 213);
         custAddComplaint(1, 'family', '出餐慢', 214);
         custAddComplaint(2, 'office', '出餐慢', 214);`);
  const warns = J(g, 'custComplaintRepeatWarnings()');
  expect(warns).toHaveLength(1);
  expect(warns[0].storeId).toBe(1);
  expect(warns[0].count).toBe(3);
  expect(ev(g, 'custDeepHTML()')).toContain('已经 3 次了');
});

test('体验官：从常客里请、补贴真扣、按周来吃写感受、挑出毛病留整改', () => {
  const g = fresh();
  ev(g, 'GAME.state.stores.list[0].health = 40'); // 环境卫生明显不行，报告必挑毛病
  const before = cash(g);
  const r = J(g, `custTasterRecruit(1, 'office')`);
  expect(r.ok).toBe(true);
  expect(cash(g)).toBe(before - 200);
  ev(g, 'custDeepDayTick(214)');
  const c0 = cash(g);
  ev(g, `custDeepDayTick(${r.nextVisitDay})`);
  expect(c0 - cash(g)).toBe(80); // 来吃这一趟的餐费补贴
  const td = J(g, 'custTasterData()');
  expect(td.tasters[0].visits).toBe(1);
  expect(td.tasters[0].subsidyTotal).toBe(280);
  expect(td.reports).toHaveLength(1);
  expect(td.reports[0].scores['环境卫生']).toBeLessThan(65);
  expect(td.fixes).toHaveLength(1);
  expect(td.fixes[0].status).toBe('待整改');
  // 照着改：真扣钱，改完这类客人印象回补
  const c1 = cash(g);
  const fr = J(g, `custTasterFix('${td.fixes[0].id}')`);
  expect(fr.ok).toBe(true);
  expect(cash(g)).toBe(c1 - fr.cost);
  expect(ev(g, `GAME.state.customers.pending.filter(p => p.kind === 'tasterFix').length`)).toBe(1);
  expect(J(g, `custTasterFix('${td.fixes[0].id}')`).ok).toBe(false);
});

test('整改拖过期限印象跌一截；旧档懒补齐；面板文案只写店里的事', () => {
  const g = fresh();
  ev(g, 'GAME.state.stores.list[0].health = 40');
  const r = J(g, `custTasterRecruit(1, 'family')`);
  ev(g, `custDeepDayTick(214); custDeepDayTick(${r.nextVisitDay});`);
  const fix = J(g, 'custTasterData().fixes[0]');
  ev(g, `custDeepDayTick(${fix.dueDay + 1}); custDeepDayTick(${fix.dueDay + 2});`);
  const pend = J(g, `GAME.state.customers.pending.filter(p => p.kind === 'tasterFixOverdue')`);
  expect(pend).toHaveLength(1);
  expect(pend[0].delta).toBeLessThan(0);
  // 旧档：没有 deep、投诉没有要紧程度字段，读到即补齐不造历史
  ev(g, `delete GAME.state.customers.deep;
         GAME.state.customers.complaints = [{ id: 'C9', day: 214, storeId: 1, seg: 'office', kind: '卫生投诉', handled: false, handledDay: 0, escalated: false, ref: '' }];
         custState();`);
  expect(J(g, 'GAME.state.customers.deep.tasters')).toEqual([]);
  const html = ev(g, 'custMatrixHTML() + custComplaintsHTML()');
  expect(html).toContain('常来的都是谁');
  expect(html).toContain('体验官');
  expect(html).toContain('这事要紧');
  expect(html).toContain('约好 2026年12月5日 前跟进');
  for (const banned of ['客层', '系数', '模型', '状态机', '决策引擎', '规则引擎', 'LLM', '闭环', '分级']) {
    expect(html).not.toContain(banned);
  }
  expect(ev(g, 'CUST2UI.segProfileHTML(GAME.state.stores.list[0])')).toContain('常客样子');
});
