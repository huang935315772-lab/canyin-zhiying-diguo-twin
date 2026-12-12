/* twin v2.23 · 会员二期深测：沉睡召回 + 店群运营（sandbox/member/member.js）。
 * 沉睡池按等级人数盘出（90 天沉睡 / 180 天流失）、召回真扣触达+券预提、
 * 14 天窗口结算回店消费进现金与会员账、冷却/批次锁定/边际递减；
 * 店群按城市分组，三件事真花钱、后果进各店账与口碑 campaign 口。
 * 加载方式同 v219-member.test.js（customers + member 手工加载）。 */
import { test, expect } from 'vitest';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createGame, ev, put } from './harness.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const CUST_SRC = fs.readFileSync(path.join(SB, 'customer', 'customers.js'), 'utf8');
const MEMB_SRC = fs.readFileSync(path.join(SB, 'member', 'member.js'), 'utf8');
function newGame() {
  const g = createGame();
  runInContext(CUST_SRC, g, { filename: 'customers.js' });
  ev(g, 'custState()');
  runInContext(MEMB_SRC, g, { filename: 'member.js' });
  ev(g, 'memberState()');
  return g;
}
function richGame() {
  const g = newGame();
  ev(g, `GAME.state.stores.list = [
    { id: 1, name: '行无疆·广州1店', city: '广州', zone: '珠江新城', kind: '粤菜', health: 88, revenue: 9000, seats: 80 },
    { id: 2, name: '行无疆·客村店', city: '广州', zone: '客村商圈', kind: '快餐', health: 86, revenue: 7000, seats: 60 },
    { id: 3, name: '行无疆·深圳1店', city: '深圳', zone: '海岸城', kind: '粤菜', health: 87, revenue: 8000, seats: 70 }
  ]; GAME.mut.money.earn(10000000, '会员二期深测注资');`);
  return g;
}
function J(g, code) { return JSON.parse(ev(g, `JSON.stringify(${code})`)); }
function snap(g) {
  return ev(g, 'JSON.stringify({ m: GAME.state.member, cash: GAME.state.money.cash, pend: GAME.state.customers.pending })');
}

test('沉睡池盘点：按等级人数盘出、等级越高沉睡越少、流失单列、总数不变', () => {
  const g = richGame();
  const bands = J(g, 'GAME.sel.memberSleepBands()');
  expect(bands.recallable).toBeGreaterThan(9000);
  expect(bands.recallable).toBeLessThan(13000); // 约 12.4 万会员的一成不到能请回来
  expect(bands.lost).toBeGreaterThan(3000);
  expect(bands.byTier.normal).toBeGreaterThan(bands.byTier.silver);
  expect(bands.byTier.silver).toBeGreaterThan(bands.byTier.gold);
  expect(bands.byTier.gold).toBeGreaterThan(bands.byTier.black);
  expect(ev(g, 'GAME.sel.sleepCount()')).toBe(bands.recallable);
  expect(ev(g, 'GAME.sel.memberTotal()')).toBe(124380); // 沉睡是子集，不增减总数
  expect(ev(g, 'memberState().sleep.length')).toBe(16); // 4 客层 × 4 等级
  expect(ev(g, 'membReconcile().ok')).toBe(true);
});

test('旧档自愈：无 recall/sleep 字段盘出沉睡池；已有批次只修字段不重盘', () => {
  const g = richGame();
  ev(g, `(function(){ var c = JSON.parse(JSON.stringify(GAME.state.member));
    delete c.recall; delete c.recallCampaigns; delete c.communityGroups; c.sleep = [];
    GAME.state.member = c; memberRestore(); })()`);
  expect(ev(g, 'GAME.sel.sleepCount()')).toBeGreaterThan(9000);
  // 已有批次（哪怕人数被改过）不重盘，缺字段补齐
  ev(g, `(function(){ var c = JSON.parse(JSON.stringify(GAME.state.member));
    delete c.recall; c.sleep = [{ seg: 'office', tier: 'gold', count: 321 }];
    GAME.state.member = c; memberRestore(); })()`);
  expect(ev(g, 'GAME.sel.sleepCount()')).toBe(321);
  expect(ev(g, 'memberState().sleep[0].id')).toBe('office|gold');
  expect(ev(g, 'memberState().sleep[0].lastRecallDay')).toBe(-10000);
  expect(J(g, 'membRecallPlan("gold")').targeted).toBe(321);
});

test('召回计划与预检只读、确认文案写清人数金额天数', () => {
  const g = richGame();
  const before = snap(g);
  const plan = J(g, 'membRecallPlan("silver")');
  expect(plan.targeted).toBeGreaterThan(2000);
  expect(plan.targeted).toBeLessThanOrEqual(4000);
  expect(plan.returned).toBeGreaterThan(100);
  expect(plan.upfront).toBe(plan.touch + plan.coupon); // 触达 + 只按回来的人算的券
  expect(plan.touch).toBe(Math.round(plan.targeted * 0.8));
  expect(plan.rows.every(r => r.tier !== 'normal')).toBe(true);
  expect(J(g, 'membRecallPreview("silver")').ok).toBe(true);
  const txt = ev(g, 'membRecallConfirmText("silver")');
  expect(txt).toContain(plan.targeted.toLocaleString());
  expect(txt).toContain('14 天');
  expect(snap(g)).toBe(before); // 预检零副作用
  // 全部档封顶 4,000 人且等级高的先找
  const all = J(g, 'membRecallPlan("all")');
  expect(all.targeted).toBe(4000);
  expect(all.rows[0].tier).toBe('black');
});

test('召回真办：扣触达与券、窗口内不能提前结、到期结算回店消费进账', () => {
  const g = richGame();
  const plan = J(g, 'membRecallPlan("silver")');
  const cash0 = ev(g, 'GAME.sel.cash()');
  const sleep0 = ev(g, 'GAME.sel.sleepCount()');
  const growth0 = ev(g, 'memberState().growth.issuedTotal');
  const r = J(g, 'GAME.mut.member.recallStart("silver")');
  expect(r.ok).toBe(true);
  expect(ev(g, 'GAME.sel.cash()')).toBe(cash0 - plan.upfront);
  expect(ev(g, 'memberState().recall.runs')).toBe(1);
  // 窗口没走完提前结算被拒且零副作用
  const mid = snap(g);
  const early = J(g, `GAME.mut.member.recallSettle("${r.campaignId}")`);
  expect(early.ok).toBe(false); expect(early.reason).toContain('还没到期');
  expect(snap(g)).toBe(mid);
  // 到期结算：回来的人离开沉睡池、消费进现金、食材出账、成长积分记账
  ev(g, 'GAME.state.time.day += 14');
  const cash1 = ev(g, 'GAME.sel.cash()');
  const s = J(g, `GAME.mut.member.recallSettle("${r.campaignId}")`);
  expect(s.ok).toBe(true);
  expect(ev(g, 'GAME.sel.cash()')).toBe(cash1 + plan.spend - plan.food);
  expect(ev(g, 'GAME.sel.sleepCount()')).toBe(sleep0 - plan.returned);
  expect(ev(g, 'memberState().recall.returnedTotal')).toBe(plan.returned);
  expect(ev(g, 'memberState().growth.issuedTotal')).toBeGreaterThan(growth0);
  expect(ev(g, 'memberState().points.issued')).toBeGreaterThan(0);
  expect(ev(g, 'membReconcile().ok')).toBe(true);
  // 重复结算被拒
  expect(J(g, `GAME.mut.member.recallSettle("${r.campaignId}")`).ok).toBe(false);
});

test('召回窗口到期随日推进自动结算', () => {
  const g = richGame();
  const r = J(g, 'GAME.mut.member.recallStart("gold")');
  expect(r.ok).toBe(true);
  ev(g, 'GAME.mut.time.advanceDays(14)');
  expect(ev(g, `memberState().recallCampaigns.filter(function(c){ return c.id === "${r.campaignId}"; })[0].state`)).toBe('settled');
  expect(ev(g, 'memberState().recall.returnedTotal')).toBeGreaterThan(0);
});

test('冷却、批次锁定与边际递减：同一批人短期不反复找、再找响应打折', () => {
  const g = richGame();
  const plan1 = J(g, 'membRecallPlan("silver")');
  expect(J(g, 'GAME.mut.member.recallStart("silver")').ok).toBe(true);
  // 全网冷却内再办被拒零副作用
  const before = snap(g);
  const again = J(g, 'GAME.mut.member.recallStart("all")');
  expect(again.ok).toBe(false); expect(again.reason).toContain('歇');
  expect(snap(g)).toBe(before);
  // 歇满 10 天：银卡以上批次还在 45 天锁定里，全部档只能找注册会员
  ev(g, 'GAME.state.time.day += 11');
  const planAll = J(g, 'membRecallPlan("all")');
  expect(planAll.targeted).toBeGreaterThan(0);
  expect(planAll.rows.every(r => r.tier === 'normal')).toBe(true);
  expect(planAll.locked).toBeGreaterThan(2000);
  expect(J(g, 'membRecallPreview("silver")').ok).toBe(false);
  expect(J(g, 'membRecallPreview("silver")').reason).toContain('刚被找过');
  // 锁定过期后同一批人再找：响应明显低于第一期（六五折递减）
  ev(g, 'GAME.state.time.day += 35');
  const plan2 = J(g, 'membRecallPlan("silver")');
  expect(plan2.targeted).toBe(plan1.targeted);
  expect(plan2.returned).toBeLessThan(plan1.returned * 0.75);
  expect(plan2.returned).toBeGreaterThan(0);
});

test('召回非法与现金不足拒绝且零副作用；没人可找时说明原因', () => {
  const g = richGame();
  const before = snap(g);
  expect(J(g, 'GAME.mut.member.recallStart("乱来")').ok).toBe(false);
  expect(J(g, 'GAME.mut.member.recallSettle("recall-999")').ok).toBe(false);
  expect(snap(g)).toBe(before);
  ev(g, 'GAME.state.money.cash = 100');
  const poor = J(g, 'GAME.mut.member.recallStart("silver")');
  expect(poor.ok).toBe(false); expect(poor.reason).toContain('现金');
  expect(ev(g, 'memberState().recall.runs')).toBe(0);
  // 沉睡池清空：明示没人可找
  const g2 = richGame();
  ev(g2, 'memberState().sleep.forEach(function(b){ b.count = 0; });');
  const none = J(g2, 'GAME.mut.member.recallStart("all")');
  expect(none.ok).toBe(false); expect(none.reason).toContain('没有久没来');
});

test('沉睡池逐日演化：有人新沉下去、有人睡满转流失、池子不爆不空', () => {
  const g = richGame();
  const bands0 = J(g, 'GAME.sel.memberSleepBands()');
  ev(g, 'memberDayTick(GAME.state.time.day + 30)');
  const bands1 = J(g, 'GAME.sel.memberSleepBands()');
  expect(bands1.lost).toBeGreaterThan(bands0.lost); // 逐日转流失
  expect(bands1.recallable).toBeGreaterThan(bands0.recallable * 0.7);
  expect(bands1.recallable).toBeLessThan(bands0.recallable * 1.3); // 大体稳住
  expect(ev(g, 'GAME.sel.memberTotal()')).toBe(124380);
});

test('店群按城市分组：计划只读、确认文案写清店名与金额', () => {
  const g = richGame();
  const groups = J(g, 'GAME.sel.memberStoreGroups()');
  expect(groups.length).toBe(2);
  expect(groups[0].city).toBe('广州'); expect(groups[0].stores.length).toBe(2);
  expect(groups[0].members).toBeGreaterThan(groups[1].members); // 营收占比分会员
  const before = snap(g);
  const plan = J(g, 'membCommunityPlan("广州", "chain")');
  expect(plan.storeCount).toBe(2);
  expect(plan.cost).toBe(3000); // ¥1,500/店 × 2 店
  expect(plan.spend).toBeGreaterThan(0);
  expect(J(g, 'membCommunityPreview("广州", "chain")').ok).toBe(true);
  const txt = ev(g, 'membCommunityConfirmText("广州", "chain")');
  expect(txt).toContain('行无疆·广州1店');
  expect(txt).toContain('行无疆·客村店');
  expect(txt).toContain('¥3,000');
  expect(snap(g)).toBe(before);
  // 用店 id 也能找到它所在的店群（旧签名兼容）
  expect(J(g, 'membCommunityPlan(3, "chain")').city).toBe('深圳');
});

test('接龙订餐真办：现金净账、新会员、各店账、口碑冲击、冷却', () => {
  const g = richGame();
  const plan = J(g, 'membCommunityPlan("广州", "chain")');
  const cash0 = ev(g, 'GAME.sel.cash()');
  const total0 = ev(g, 'GAME.sel.memberTotal()');
  const r = J(g, 'GAME.mut.member.communityAction("广州", "chain")');
  expect(r.ok).toBe(true);
  expect(ev(g, 'GAME.sel.cash()')).toBe(cash0 - plan.cost + plan.spend - plan.food);
  expect(ev(g, 'GAME.sel.memberTotal()')).toBe(total0 + plan.enroll);
  const rec1 = J(g, 'memberState().community[1]');
  const rec3 = J(g, 'memberState().community[3] || null');
  expect(rec1.runs).toBe(1);
  expect(rec1.costYuan).toBe(1500);
  expect(rec1.revYuan).toBe(Math.round(plan.spend / 2));
  expect(rec1.activity).toBeGreaterThan(55); // 群热闹了
  expect(rec3).toBeNull(); // 深圳店不受影响
  const pend = J(g, 'GAME.state.customers.pending.filter(function(p){ return p.kind === "campaign"; })');
  expect(pend.length).toBe(2); // 广州两家店各一条上班族冲击
  expect(pend.every(p => p.seg === 'office' && p.delta > 0)).toBe(true);
  expect(ev(g, 'membReconcile().ok')).toBe(true);
  // 冷却内重办被拒零副作用
  const before = snap(g);
  const again = J(g, 'GAME.mut.member.communityAction("广州", "chain")');
  expect(again.ok).toBe(false); expect(again.reason).toContain('歇');
  expect(snap(g)).toBe(before);
  // 深圳店群不受广州冷却影响
  expect(J(g, 'GAME.mut.member.communityAction("深圳", "chain")').ok).toBe(true);
});

test('群专享价：让利进会员让利账、家庭客冲击；新品预告只花钱拉人气', () => {
  const g = richGame();
  const plan = J(g, 'membCommunityPlan("深圳", "groupPrice")');
  expect(plan.cost).toBe(5000);
  expect(plan.concession).toBeGreaterThan(0);
  const conc0 = ev(g, 'memberState().concession.totalYuan');
  const cash0 = ev(g, 'GAME.sel.cash()');
  expect(J(g, 'GAME.mut.member.communityAction("深圳", "groupPrice")').ok).toBe(true);
  expect(ev(g, 'GAME.sel.cash()')).toBe(cash0 - plan.cost + plan.spend - plan.food);
  // 让利账至少记下专享价让利（另含等级折扣让利，只多不少），对账恒等不破
  expect(ev(g, 'memberState().concession.totalYuan')).toBeGreaterThanOrEqual(conc0 + plan.concession);
  expect(ev(g, 'membReconcile().ok')).toBe(true);
  const pend = J(g, 'GAME.state.customers.pending.filter(function(p){ return p.kind === "campaign" && p.storeId === 3; })');
  expect(pend.length).toBe(1); expect(pend[0].seg).toBe('family');
  // 新品预告：无回店消费，学生/游客冲击，新会员最多
  const g2 = richGame();
  const pv = J(g2, 'membCommunityPlan("广州", "preview")');
  expect(pv.spend).toBe(0);
  expect(pv.enroll).toBeGreaterThan(J(g2, 'membCommunityPlan("广州", "chain")').enroll);
  const cash2 = ev(g2, 'GAME.sel.cash()');
  expect(J(g2, 'GAME.mut.member.communityAction("广州", "preview")').ok).toBe(true);
  expect(ev(g2, 'GAME.sel.cash()')).toBe(cash2 - pv.cost);
  const segs = J(g2, 'GAME.state.customers.pending.filter(function(p){ return p.kind === "campaign"; }).map(function(p){ return p.seg; })');
  expect(segs).toContain('student'); expect(segs).toContain('tourist');
});

test('店群冷清效果减半、重办递减、非法与现金不足拒绝', () => {
  const g = richGame();
  const warm = J(g, 'membCommunityPlan("广州", "chain")');
  ev(g, 'memberState().communityGroups["广州"] = { activity: 20, lastDay: -10000, runs: 0, kindLastDay: {} };');
  const cold = J(g, 'membCommunityPlan("广州", "chain")');
  expect(cold.spend).toBeLessThan(warm.spend * 0.75);
  expect(cold.enroll).toBeLessThan(warm.enroll);
  // 办过一次、歇满冷却但未满 30 天：效果打折
  const g2 = richGame();
  expect(J(g2, 'GAME.mut.member.communityAction("广州", "chain")').ok).toBe(true);
  ev(g2, 'GAME.state.time.day += 4');
  const repeat = J(g2, 'membCommunityPlan("广州", "chain")');
  expect(repeat.factor).toBeLessThan(warm.factor);
  // 非法 / 没店 / 现金不足
  const before = snap(g2);
  expect(J(g2, 'GAME.mut.member.communityAction("广州", "乱来")').ok).toBe(false);
  expect(J(g2, 'GAME.mut.member.communityAction("火星", "chain")').ok).toBe(false);
  expect(snap(g2)).toBe(before);
  ev(g2, 'GAME.state.money.cash = 100');
  const poor = J(g2, 'GAME.mut.member.communityAction("深圳", "groupPrice")');
  expect(poor.ok).toBe(false); expect(poor.reason).toContain('现金');
  const g3 = newGame();
  ev(g3, 'GAME.state.stores.list = [];');
  expect(J(g3, 'GAME.mut.member.communityAction("广州", "chain")').reason).toContain('还没有门店');
});

test('存档往返：召回期与店群账随 member 域走，读档后照常结算与办活动', () => {
  const g = richGame();
  const r = J(g, 'GAME.mut.member.recallStart("gold")');
  expect(r.ok).toBe(true);
  expect(J(g, 'GAME.mut.member.communityAction("广州", "chain")').ok).toBe(true);
  ev(g, 'GAME.state.member = JSON.parse(JSON.stringify(GAME.state.member)); memberRestore();');
  expect(ev(g, 'memberState().recallCampaigns.length')).toBe(1);
  expect(ev(g, 'memberState().community[1].runs')).toBe(1);
  ev(g, 'GAME.state.time.day += 14');
  expect(J(g, `GAME.mut.member.recallSettle("${r.campaignId}")`).ok).toBe(true);
  expect(J(g, 'GAME.mut.member.communityAction("深圳", "preview")').ok).toBe(true);
});

test('界面：召回与店群入口齐全、按钮够大、文案无禁词、取消零副作用', () => {
  const g = richGame();
  put(g, '__el', { innerHTML: '', querySelectorAll: () => [] });
  ev(g, 'memberCenterHome(__el)');
  const html = g.__el.innerHTML;
  for (const scope of ['gold', 'silver', 'all']) expect(html).toContain(`data-memb-recall="${scope}"`);
  for (const kind of ['preview', 'groupPrice', 'chain']) expect(html).toContain(`data-memb-group-act="${kind}"`);
  expect(html).toContain('data-memb-group-city');
  expect(html).toContain('久没来的老会员');
  expect(html).toContain('各店的会员群');
  expect(html).toContain('min-height:44px');
  for (const w of ['状态机', '权重', '系数', '模型口径', '指挥中心', '工作台皮肤', 'Agent', '模拟', '效用', '客层', '系统', '二期开放']) {
    expect(html, '禁词：' + w).not.toContain(w);
  }
  // 点召回但取消确认：零副作用
  const before = snap(g);
  ev(g, `window.confirm = function(){ return false; };
    var __btn = { dataset: { membRecall: 'gold' }, addEventListener: function(ev2, fn){ __btn.fn = fn; } };
    var __el2 = { innerHTML: '', querySelectorAll: function(sel){ return sel === '[data-memb-recall]' ? [__btn] : []; } };
    memberCenterHome(__el2); __btn.fn();`);
  expect(snap(g)).toBe(before);
  // 确认后点击真办并重画
  ev(g, `window.confirm = function(){ return true; }; __btn.fn();`);
  expect(ev(g, 'memberState().recall.runs')).toBe(1);
});
